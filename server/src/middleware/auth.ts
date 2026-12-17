import type { RequestHandler, Response } from 'express';
import type { Db } from '../db';
import { sha256 } from '../lib/secrets';
import { ApiError } from './errors';

/** Blocks everyone without a valid session. Every route after this one needs a signed-in user. */
export function requireUser(db: Db): RequestHandler {
  return async (req, res, next) => {
    const token = /^Bearer ([\w-]{43})$/.exec(req.headers.authorization ?? '')?.[1];
    const session =
      token &&
      (await db.session.findFirst({
        where: { tokenHash: sha256(token), expiresAt: { gt: new Date() } },
        select: { id: true, userId: true },
      }));
    if (!session) throw new ApiError(401, 'signed_out', 'Please sign in again.');
    res.locals.session = session;
    next();
  };
}

/** The signed-in user. Only for routes after requireUser. */
export function signedIn(res: Response): { id: string; userId: string } {
  if (!res.locals.session) throw new Error('This route is missing requireUser');
  return res.locals.session;
}
