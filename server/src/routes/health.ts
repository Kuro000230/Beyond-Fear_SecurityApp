import { Router } from 'express';
import type { Db } from '../db';
import { ApiError } from '../middleware/errors';

export function healthRoutes(db: Db) {
  const router = Router();
  router.get('/health', async (_req, res) => {
    try {
      // Reads a real table, so this also fails when the tables were never created.
      await db.user.findFirst({ select: { id: true } });
    } catch (error) {
      console.error('Database check failed:', error);
      throw new ApiError(503, 'database_unavailable', 'The database is not ready.');
    }
    res.json({ ok: true });
  });
  return router;
}
