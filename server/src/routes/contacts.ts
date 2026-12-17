import { Router } from 'express';
import { z } from 'zod';
import { isDuplicate, type Db } from '../db';
import { idFrom, personName, phoneNumber } from '../lib/input';
import { hashInviteCode, newInviteCode } from '../lib/secrets';
import { signedIn } from '../middleware/auth';
import { ApiError } from '../middleware/errors';
import type { createLimits } from '../middleware/limits';

const INVITE_HOURS = 24;

const contactInput = z.object({ name: personName, phone: phoneNumber });
const contactChanges = contactInput.partial().extend({ receivesSos: z.boolean().optional() });
const inviteInput = z.object({ code: z.string({ error: 'Enter the code.' }).min(1, 'Enter the code.').max(40) });

const notFound = () => new ApiError(404, 'not_found', 'This contact no longer exists.');
const samePhone = () => new ApiError(409, 'contact_exists', 'You already have a contact with this phone number.');

type ContactRow = { id: string; name: string; phone: string; receivesSos: boolean; linkedUserId: string | null };

/** linkedUserId stays on the server. The app only needs to know whether there is one. */
const toContact = ({ id, name, phone, receivesSos, linkedUserId }: ContactRow) => ({
  id,
  name,
  phone,
  receivesSos,
  linked: linkedUserId !== null,
});

export function contactRoutes(db: Db, limits: ReturnType<typeof createLimits>) {
  const router = Router();

  router.get('/contacts', async (_req, res) => {
    const { userId } = signedIn(res);
    const [contacts, trustedBy] = await Promise.all([
      db.trustedContact.findMany({ where: { ownerId: userId }, orderBy: { createdAt: 'asc' } }),
      db.trustedContact.findMany({
        where: { linkedUserId: userId },
        select: { id: true, owner: { select: { name: true } } },
        orderBy: { createdAt: 'asc' },
      }),
    ]);
    res.json({
      contacts: contacts.map(toContact),
      trustedBy: trustedBy.map(({ id, owner }) => ({ id, name: owner.name })),
    });
  });

  router.post('/contacts', async (req, res) => {
    const data = contactInput.parse(req.body);
    try {
      const contact = await db.trustedContact.create({ data: { ...data, ownerId: signedIn(res).userId } });
      res.status(201).json(toContact(contact));
    } catch (error) {
      throw isDuplicate(error) ? samePhone() : error;
    }
  });

  router.patch('/contacts/:id', async (req, res) => {
    const where = { id: idFrom(req.params.id), ownerId: signedIn(res).userId };
    const data = contactChanges.parse(req.body);
    try {
      const [contact] = await db.trustedContact.updateManyAndReturn({ where, data });
      if (!contact) throw notFound();
      res.json(toContact(contact));
    } catch (error) {
      throw isDuplicate(error) ? samePhone() : error;
    }
  });

  router.delete('/contacts/:id', async (req, res) => {
    await db.trustedContact.deleteMany({ where: { id: idFrom(req.params.id), ownerId: signedIn(res).userId } });
    // Also fine when it was already gone, so a retry after lost signal succeeds.
    res.json({ ok: true });
  });

  /** A new code replaces the old one. The code is shown once and stored only as a hash. */
  router.post('/contacts/:id/invite', async (req, res) => {
    const where = { id: idFrom(req.params.id), ownerId: signedIn(res).userId };
    const code = newInviteCode();
    const expiresAt = new Date(Date.now() + INVITE_HOURS * 3_600_000);
    const { count } = await db.trustedContact.updateMany({
      where: { ...where, linkedUserId: null },
      data: { inviteCodeHash: hashInviteCode(code), inviteExpiresAt: expiresAt },
    });
    if (count === 0) {
      if (await db.trustedContact.findFirst({ where })) {
        throw new ApiError(409, 'already_linked', 'This contact is already connected.');
      }
      throw notFound();
    }
    res.status(201).json({ code, expiresAt });
  });

  /** The invited person enters the code in their own account, which is how they agree. */
  router.post('/invites/accept', limits.acceptInvite, async (req, res) => {
    const { userId } = signedIn(res);
    const inviteCodeHash = hashInviteCode(inviteInput.parse(req.body).code);
    const usable = { inviteCodeHash, inviteExpiresAt: { gt: new Date() }, linkedUserId: null };
    const wrongCode = () => new ApiError(400, 'wrong_code', 'This code is wrong or has expired. Ask for a new one.');

    const invite = await db.trustedContact.findFirst({ where: usable, include: { owner: { select: { name: true } } } });
    if (!invite) throw wrongCode();
    if (invite.ownerId === userId) {
      throw new ApiError(400, 'own_code', 'This is your own code. Send it to the person you want to add.');
    }
    try {
      // Checks the code again while saving, so two people can't both use it.
      const { count } = await db.trustedContact.updateMany({
        where: { ...usable, id: invite.id },
        data: { linkedUserId: userId, inviteCodeHash: null, inviteExpiresAt: null },
      });
      if (count === 0) throw wrongCode();
    } catch (error) {
      if (isDuplicate(error)) {
        throw new ApiError(409, 'already_linked', `You are already connected to ${invite.owner.name}.`);
      }
      throw error;
    }
    res.json({ name: invite.owner.name });
  });

  return router;
}
