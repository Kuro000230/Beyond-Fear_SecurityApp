import { ipKeyGenerator, rateLimit, type Options } from 'express-rate-limit';
import { ApiError } from './errors';

const MINUTE = 60_000;

const limit = (options: Partial<Options>) =>
  rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: () => {
      throw new ApiError(429, 'too_many_tries', 'Too many tries. Please wait a few minutes and try again.');
    },
    ...options,
  });

/** Counted per user, not per network, because people at one school or office share a network. */
const perUser: Partial<Options> = {
  keyGenerator: (req, res) => res.locals.session?.userId ?? ipKeyGenerator(req.ip ?? ''),
};

/** Made fresh for each app, so tests don't share counts. */
export const createLimits = () => ({
  /** Counts only failed logins, so normal use is never blocked. */
  login: limit({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true }),
  register: limit({ windowMs: 60 * MINUTE, limit: 20 }),
  /** Stops someone guessing invite codes. */
  acceptInvite: limit({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true, ...perUser }),
  /** Stops one person filling the map, or flagging everything on it. */
  report: limit({ windowMs: 60 * MINUTE, limit: 20, ...perUser }),
});
