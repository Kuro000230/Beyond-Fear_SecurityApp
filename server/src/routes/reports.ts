import { Router } from 'express';
import { z } from 'zod';
import { isDuplicate, type Db } from '../db';
import { idFrom, latitude, longitude } from '../lib/input';
import { signedIn } from '../middleware/auth';
import { ApiError } from '../middleware/errors';
import type { createLimits } from '../middleware/limits';

const NEARBY_KM = 5;
const KM_PER_DEGREE = 111;
const MAX_REPORTS = 100;
/** This many different people hide a report. */
const FLAGS_TO_HIDE = 3;

const placeInput = z.object({ lat: z.coerce.number().pipe(latitude), lng: z.coerce.number().pipe(longitude) });

const reportInput = z.object({
  id: z.uuid(),
  category: z.enum(['POOR_LIGHTING', 'HARASSMENT', 'SUSPICIOUS_ACTIVITY', 'UNSAFE_STREET'], {
    error: 'Choose what the problem is.',
  }),
  note: z.string().trim().max(300, 'That is too long.').nullable(),
  lat: latitude,
  lng: longitude,
});

type ReportRow = {
  id: string;
  authorId: string;
  category: string;
  note: string | null;
  lat: number;
  lng: number;
  createdAt: Date;
  flags: unknown[];
};

/** Never says who wrote it, only whether it was the person asking. */
const toReport = ({ id, authorId, category, note, lat, lng, createdAt, flags }: ReportRow, userId: string) => ({
  id,
  category,
  note,
  lat,
  lng,
  createdAt,
  mine: authorId === userId,
  flagged: flags.length > 0,
});

const notFound = () => new ApiError(404, 'not_found', 'This report no longer exists.');

export function reportRoutes(db: Db, limits: ReturnType<typeof createLimits>) {
  const router = Router();
  const ownFlag = (userId: string) => ({ flags: { where: { userId }, select: { userId: true } } });

  router.get('/reports', async (req, res) => {
    const { userId } = signedIn(res);
    const { lat, lng } = placeInput.parse(req.query);
    const up = NEARBY_KM / KM_PER_DEGREE;
    // A degree of longitude gets shorter away from the equator.
    const across = up / Math.max(0.01, Math.cos((lat * Math.PI) / 180));
    const reports = await db.safetyReport.findMany({
      where: {
        hiddenAt: null,
        lat: { gte: lat - up, lte: lat + up },
        lng: { gte: lng - across, lte: lng + across },
      },
      include: ownFlag(userId),
      orderBy: { createdAt: 'desc' },
      take: MAX_REPORTS,
    });
    res.json({ reports: reports.map((report) => toReport(report, userId)) });
  });

  /** The phone makes the id, so sending the same report again after lost signal never adds a second one. */
  router.post('/reports', limits.report, async (req, res) => {
    const { userId } = signedIn(res);
    const { note, ...data } = reportInput.parse(req.body);
    try {
      const report = await db.safetyReport.create({ data: { ...data, note: note || null, authorId: userId } });
      res.status(201).json(toReport({ ...report, flags: [] }, userId));
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      const own = await db.safetyReport.findFirst({ where: { id: data.id, authorId: userId }, include: ownFlag(userId) });
      if (!own) throw notFound();
      res.json(toReport(own, userId));
    }
  });

  router.delete('/reports/:id', async (req, res) => {
    await db.safetyReport.deleteMany({ where: { id: idFrom(req.params.id), authorId: signedIn(res).userId } });
    // Also fine when it was already gone, so a retry after lost signal succeeds.
    res.json({ ok: true });
  });

  router.post('/reports/:id/flag', limits.report, async (req, res) => {
    const { userId } = signedIn(res);
    const reportId = idFrom(req.params.id);
    const report = await db.safetyReport.findFirst({ where: { id: reportId, hiddenAt: null } });
    if (!report) throw notFound();
    if (report.authorId === userId) throw new ApiError(400, 'own_report', 'This is your own report. You can delete it.');
    await db.reportFlag.createMany({ data: { reportId, userId }, skipDuplicates: true });
    // Counted after saving, so when several people flag at the same moment the last one still hides it.
    if ((await db.reportFlag.count({ where: { reportId } })) >= FLAGS_TO_HIDE) {
      await db.safetyReport.updateMany({ where: { id: reportId, hiddenAt: null }, data: { hiddenAt: new Date() } });
    }
    res.json({ ok: true });
  });

  return router;
}
