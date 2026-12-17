import { Router } from 'express';
import { z } from 'zod';
import { isDuplicate, type Db } from '../db';
import { idFrom, locationInput, measuredAt } from '../lib/input';
import { signedIn } from '../middleware/auth';
import { ApiError } from '../middleware/errors';

const HISTORY_LENGTH = 50;
/** How long a contact still sees that someone's SOS has ended. */
const ENDED_HOURS = 12;

/** An alert goes out even when its location is unusable. A better one can follow. */
const sosInput = z.object({ id: z.uuid(), location: locationInput.nullable().catch(null) });

const toColumns = ({ lat, lng, accuracy, ageSeconds }: z.infer<typeof locationInput>) => ({
  lat,
  lng,
  accuracy,
  locationAt: measuredAt(ageSeconds),
});

type LocationRow = { lat: number | null; lng: number | null; accuracy: number | null; locationAt: Date | null };

const toLocation = ({ lat, lng, accuracy, locationAt }: LocationRow) =>
  lat === null || lng === null || locationAt === null ? null : { lat, lng, accuracy, at: locationAt };

const withRecipients = { recipients: { orderBy: { name: 'asc' } } } as const;

type SosRow = LocationRow & {
  id: string;
  status: string;
  createdAt: Date;
  resolvedAt: Date | null;
  recipients: {
    id: string;
    name: string;
    phone: string;
    alertedUserId: string | null;
    smsOpenedAt: Date | null;
    seenAt: Date | null;
  }[];
};

/** What the sender sees. Account ids stay on the server. */
const toSos = (sos: SosRow) => ({
  id: sos.id,
  active: sos.status === 'ACTIVE',
  createdAt: sos.createdAt,
  resolvedAt: sos.resolvedAt,
  location: toLocation(sos),
  recipients: sos.recipients.map(({ id, name, phone, alertedUserId, smsOpenedAt, seenAt }) => ({
    id,
    name,
    phone,
    inApp: alertedUserId !== null,
    smsOpenedAt,
    seenAt,
  })),
});

const notFound = () => new ApiError(404, 'not_found', 'This alert no longer exists.');

export function sosRoutes(db: Db) {
  const router = Router();

  const findOwn = async (id: string, userId: string) => {
    const sos = await db.sosAlert.findFirst({ where: { id, userId }, include: withRecipients });
    if (!sos) throw notFound();
    return toSos(sos);
  };

  /**
   * The phone makes the id, so sending the same SOS again after lost signal gives
   * back the first one and never alerts people twice.
   */
  router.post('/sos', async (req, res) => {
    const { userId } = signedIn(res);
    const { id, location } = sosInput.parse(req.body);
    const contacts = await db.trustedContact.findMany({ where: { ownerId: userId, receivesSos: true } });
    try {
      const sos = await db.sosAlert.create({
        data: {
          id,
          userId,
          ...(location ? toColumns(location) : {}),
          recipients: {
            create: contacts.map((contact) => ({
              contactId: contact.id,
              alertedUserId: contact.linkedUserId,
              name: contact.name,
              phone: contact.phone,
            })),
          },
        },
        include: withRecipients,
      });
      res.status(201).json(toSos(sos));
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      res.json(await findOwn(id, userId));
    }
  });

  router.get('/sos', async (_req, res) => {
    const alerts = await db.sosAlert.findMany({
      where: { userId: signedIn(res).userId },
      include: withRecipients,
      orderBy: { createdAt: 'desc' },
      take: HISTORY_LENGTH,
    });
    res.json({ alerts: alerts.map(toSos) });
  });

  /** Only while the SOS is active, and never replaces a newer reading with an older one. */
  router.post('/sos/:id/location', async (req, res) => {
    const id = idFrom(req.params.id);
    const { userId } = signedIn(res);
    const columns = toColumns(locationInput.parse(req.body));
    await db.sosAlert.updateMany({
      where: { id, userId, status: 'ACTIVE', OR: [{ locationAt: null }, { locationAt: { lt: columns.locationAt } }] },
      data: columns,
    });
    res.json(await findOwn(id, userId));
  });

  /** The SMS screen was opened. Nobody can know from here whether she pressed send. */
  router.post('/sos/:id/sms-opened', async (req, res) => {
    const id = idFrom(req.params.id);
    const { userId } = signedIn(res);
    await db.sosRecipient.updateMany({
      where: { sosId: id, sos: { userId }, smsOpenedAt: null },
      data: { smsOpenedAt: new Date() },
    });
    res.json(await findOwn(id, userId));
  });

  /** "I'm safe" is about the person, so it ends every SOS they still have open. */
  router.post('/sos/:id/resolve', async (req, res) => {
    const id = idFrom(req.params.id);
    const { userId } = signedIn(res);
    await findOwn(id, userId);
    await db.sosAlert.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'RESOLVED', resolvedAt: new Date() },
    });
    res.json(await findOwn(id, userId));
  });

  /**
   * An alert is open only to the accounts it was sent to, and only while the
   * sender still has them as a contact. Deleting a contact ends their access.
   */
  const sentTo = (userId: string) => ({ alertedUserId: userId, contact: { linkedUserId: userId } });

  router.get('/shared/sos', async (_req, res) => {
    const { userId } = signedIn(res);
    const recipients = await db.sosRecipient.findMany({
      where: {
        ...sentTo(userId),
        sos: {
          OR: [{ status: 'ACTIVE' }, { resolvedAt: { gt: new Date(Date.now() - ENDED_HOURS * 3_600_000) } }],
        },
      },
      include: { sos: { include: { user: { select: { name: true, phone: true } } } } },
      orderBy: { sos: { createdAt: 'desc' } },
    });
    res.json({
      alerts: recipients.map(({ sos, seenAt }) => ({
        id: sos.id,
        active: sos.status === 'ACTIVE',
        createdAt: sos.createdAt,
        resolvedAt: sos.resolvedAt,
        seenAt,
        from: sos.user,
        // Once they are safe, where they were is nobody else's business.
        location: sos.status === 'ACTIVE' ? toLocation(sos) : null,
      })),
    });
  });

  router.post('/sos/:id/seen', async (req, res) => {
    const mine = { ...sentTo(signedIn(res).userId), sosId: idFrom(req.params.id) };
    const { count } = await db.sosRecipient.updateMany({ where: { ...mine, seenAt: null }, data: { seenAt: new Date() } });
    if (count === 0 && !(await db.sosRecipient.findFirst({ where: mine }))) throw notFound();
    res.json({ ok: true });
  });

  return router;
}
