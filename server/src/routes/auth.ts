import { Router } from 'express';
import { z } from 'zod';
import { isDuplicate, type Db } from '../db';
import { emailAddress, personName, phoneNumber } from '../lib/input';
import { hashPassword, newSessionToken, passwordMatches, sha256 } from '../lib/secrets';
import { signedIn } from '../middleware/auth';
import { ApiError } from '../middleware/errors';
import type { createLimits } from '../middleware/limits';

// Long, so nobody finds themselves logged out in an emergency.
const SESSION_DAYS = 90;

const registerInput = z.object({
  name: personName,
  email: emailAddress,
  phone: phoneNumber,
  password: z
    .string({ error: 'Choose a password.' })
    .min(8, 'Use at least 8 characters for your password.')
    .max(128, 'That password is too long.'),
});

const loginInput = z.object({
  email: z.string({ error: 'Enter your email address.' }).trim().toLowerCase().max(254),
  password: z.string({ error: 'Enter your password.' }).max(128),
});

const profileInput = z.object({ name: personName, phone: phoneNumber }).partial();

const publicUser = { id: true, name: true, email: true, phone: true } as const;

function newSession() {
  const token = newSessionToken();
  return { token, row: { tokenHash: sha256(token), expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) } };
}

/** Routes that work without being signed in. */
export function accountRoutes(db: Db, limits: ReturnType<typeof createLimits>) {
  const router = Router();

  router.post('/auth/register', limits.register, async (req, res) => {
    const { password, ...details } = registerInput.parse(req.body);
    const session = newSession();
    try {
      const user = await db.user.create({
        data: { ...details, passwordHash: await hashPassword(password), sessions: { create: session.row } },
        select: publicUser,
      });
      res.status(201).json({ token: session.token, user });
    } catch (error) {
      if (isDuplicate(error)) throw new ApiError(409, 'email_taken', 'There is already an account with this email. Sign in instead.');
      throw error;
    }
  });

  router.post('/auth/login', limits.login, async (req, res) => {
    const { email, password } = loginInput.parse(req.body);
    const found = await db.user.findUnique({ where: { email }, select: { ...publicUser, passwordHash: true } });
    if (!(await passwordMatches(password, found?.passwordHash)) || !found) {
      throw new ApiError(401, 'wrong_login', 'The email or password is not right.');
    }
    const session = newSession();
    await db.session.deleteMany({ where: { userId: found.id, expiresAt: { lte: new Date() } } });
    await db.session.create({ data: { ...session.row, userId: found.id } });
    const { passwordHash: _, ...user } = found;
    res.json({ token: session.token, user });
  });

  return router;
}

/** Routes for the signed-in user's own account. */
export function profileRoutes(db: Db) {
  const router = Router();

  router.post('/auth/logout', async (_req, res) => {
    await db.session.deleteMany({ where: { id: signedIn(res).id } });
    res.json({ ok: true });
  });

  router.get('/me', async (_req, res) => {
    res.json(await db.user.findUniqueOrThrow({ where: { id: signedIn(res).userId }, select: publicUser }));
  });

  router.patch('/me', async (req, res) => {
    const data = profileInput.parse(req.body);
    res.json(await db.user.update({ where: { id: signedIn(res).userId }, data, select: publicUser }));
  });

  return router;
}
