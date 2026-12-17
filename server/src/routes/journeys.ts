import { Router } from 'express';
import { z } from 'zod';
import { isDuplicate, type Db } from '../db';
import { idFrom, locationInput, measuredAt } from '../lib/input';
import { signedIn } from '../middleware/auth';
import { ApiError } from '../middleware/errors';

/** How much of the way a contact sees on the map. At one point every 30 seconds, about 100 minutes. */
const PATH_LENGTH = 200;

const journeyInput = z.object({
  id: z.uuid(),
  destination: z
    .string({ error: 'Enter where you are going.' })
    .trim()
    .min(1, 'Enter where you are going.')
    .max(80, 'That is too long.'),
  contactIds: z.array(z.uuid()).min(1, 'Choose at least one contact.').max(50),
  location: locationInput.nullable(),
});

/** More than one when the phone had no signal for a while. */
const pointsInput = z.object({ points: z.array(locationInput).min(1).max(100) });

const toPoint = ({ ageSeconds, ...place }: z.infer<typeof locationInput>) => ({
  ...place,
  recordedAt: measuredAt(ageSeconds),
});

type PointRow = { lat: number; lng: number; accuracy: number | null; recordedAt: Date };

const toLocation = (point?: PointRow) =>
  point ? { lat: point.lat, lng: point.lng, accuracy: point.accuracy, at: point.recordedAt } : null;

const lastPoints = (take: number) => ({ points: { orderBy: { recordedAt: 'desc' }, take } }) as const;

/** Only contacts who can really see the journey now. */
const forOwner = {
  ...lastPoints(1),
  contacts: {
    where: { contact: { linkedUserId: { not: null } } },
    select: { contact: { select: { id: true, name: true } } },
    orderBy: { contact: { name: 'asc' } },
  },
} as const;

type JourneyRow = {
  id: string;
  destination: string;
  startedAt: Date;
  endedAt: Date | null;
  points: PointRow[];
  contacts: { contact: { id: string; name: string } }[];
};

const toJourney = ({ id, destination, startedAt, endedAt, points, contacts }: JourneyRow) => ({
  id,
  destination,
  startedAt,
  endedAt,
  location: toLocation(points[0]),
  contacts: contacts.map(({ contact }) => contact),
});

const notFound = () => new ApiError(404, 'not_found', 'This journey has ended.');

export function journeyRoutes(db: Db) {
  const router = Router();

  const findOwn = async (id: string, userId: string) => {
    const journey = await db.journey.findFirst({ where: { id, userId }, include: forOwner });
    if (!journey) throw notFound();
    return toJourney(journey);
  };

  /** The phone makes the id, so starting the same journey again after lost signal gives back the first one. */
  router.post('/journeys', async (req, res) => {
    const { userId } = signedIn(res);
    const { id, destination, location, ...input } = journeyInput.parse(req.body);
    const contactIds = [...new Set(input.contactIds)];
    const usable = await db.trustedContact.count({
      where: { id: { in: contactIds }, ownerId: userId, linkedUserId: { not: null } },
    });
    if (usable !== contactIds.length) {
      throw new ApiError(400, 'contact_not_connected', 'One of these contacts is no longer connected. Choose again.');
    }
    try {
      const journey = await db.journey.create({
        data: {
          id,
          userId,
          openForUserId: userId,
          destination,
          contacts: { create: contactIds.map((contactId) => ({ contactId })) },
          ...(location ? { points: { create: toPoint(location) } } : {}),
        },
        include: forOwner,
      });
      res.status(201).json(toJourney(journey));
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      if (!(await db.journey.findFirst({ where: { id, userId } }))) {
        throw new ApiError(409, 'journey_open', 'You already have a journey on. Stop it first.');
      }
      res.json(await findOwn(id, userId));
    }
  });

  router.get('/journeys/current', async (_req, res) => {
    const journey = await db.journey.findFirst({
      where: { openForUserId: signedIn(res).userId },
      include: forOwner,
    });
    res.json({ journey: journey && toJourney(journey) });
  });

  /** Saved only while the journey is on. The answer tells the phone when it has ended. */
  router.post('/journeys/:id/locations', async (req, res) => {
    const id = idFrom(req.params.id);
    const { userId } = signedIn(res);
    const { points } = pointsInput.parse(req.body);
    const open = await db.journey.findFirst({ where: { id, openForUserId: userId }, select: { id: true } });
    if (open) {
      await db.locationPoint.createMany({
        data: points.map((point) => ({ ...toPoint(point), journeyId: id })),
        skipDuplicates: true,
      });
    }
    res.json(await findOwn(id, userId));
  });

  router.post('/journeys/:id/stop', async (req, res) => {
    const id = idFrom(req.params.id);
    const { userId } = signedIn(res);
    await db.journey.updateMany({
      where: { id, openForUserId: userId },
      data: { openForUserId: null, endedAt: new Date() },
    });
    res.json(await findOwn(id, userId));
  });

  /** Open to the contacts she chose, only while it is on, and only while they are still her contact. */
  const sharedWith = (userId: string) => ({
    openForUserId: { not: null },
    contacts: { some: { contact: { linkedUserId: userId } } },
  });
  const from = { user: { select: { name: true, phone: true } } } as const;

  router.get('/shared/journeys', async (_req, res) => {
    const journeys = await db.journey.findMany({
      where: sharedWith(signedIn(res).userId),
      include: { ...lastPoints(1), ...from },
      orderBy: { startedAt: 'desc' },
    });
    res.json({
      journeys: journeys.map(({ id, destination, startedAt, points, user }) => ({
        id,
        destination,
        startedAt,
        from: user,
        location: toLocation(points[0]),
      })),
    });
  });

  router.get('/shared/journeys/:id', async (req, res) => {
    const journey = await db.journey.findFirst({
      where: { id: idFrom(req.params.id), ...sharedWith(signedIn(res).userId) },
      include: { ...lastPoints(PATH_LENGTH), ...from },
    });
    if (!journey) throw notFound();
    const { id, destination, startedAt, points, user } = journey;
    res.json({
      id,
      destination,
      startedAt,
      from: user,
      location: toLocation(points[0]),
      path: points.map(({ lat, lng }) => ({ lat, lng })).reverse(),
    });
  });

  return router;
}
