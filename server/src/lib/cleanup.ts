import type { Db } from '../db';

const DAY_MS = 24 * 3_600_000;

/**
 * Nobody's way home should stay stored. A journey someone forgot to stop ends
 * after a day, and the places of a journey are deleted a day after it ends.
 */
export async function forgetOldJourneys(db: Db, now = new Date()) {
  const dayAgo = new Date(now.getTime() - DAY_MS);
  await db.journey.updateMany({
    where: { openForUserId: { not: null }, startedAt: { lt: dayAgo } },
    data: { openForUserId: null, endedAt: now },
  });
  await db.locationPoint.deleteMany({ where: { journey: { endedAt: { lt: dayAgo } } } });
}
