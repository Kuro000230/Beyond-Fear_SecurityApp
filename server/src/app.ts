import express from 'express';
import type { Db } from './db';
import { handleErrors, notFound } from './middleware/errors';
import { healthRoutes } from './routes/health';

export function createApp(db: Db) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '50kb' }));

  app.use(healthRoutes(db));

  app.use(notFound);
  app.use(handleErrors);
  return app;
}
