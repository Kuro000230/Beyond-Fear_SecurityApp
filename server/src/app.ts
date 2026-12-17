import express from 'express';
import type { Db } from './db';
import { requireUser } from './middleware/auth';
import { handleErrors, notFound } from './middleware/errors';
import { createLimits } from './middleware/limits';
import { accountRoutes, profileRoutes } from './routes/auth';
import { contactRoutes } from './routes/contacts';
import { healthRoutes } from './routes/health';
import { journeyRoutes } from './routes/journeys';
import { reportRoutes } from './routes/reports';
import { sosRoutes } from './routes/sos';

export function createApp(db: Db) {
  const app = express();
  const limits = createLimits();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '50kb' }));

  app.use(healthRoutes(db));
  app.use(accountRoutes(db, limits));

  // Everything below needs a signed-in user, including routes added later.
  app.use(requireUser(db));
  app.use(profileRoutes(db));
  app.use(contactRoutes(db, limits));
  app.use(sosRoutes(db));
  app.use(journeyRoutes(db));
  app.use(reportRoutes(db, limits));

  app.use(notFound);
  app.use(handleErrors);
  return app;
}
