import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';

export const PASSWORD = 'correct horse battery';

/** Registers a new user and returns helpers that make requests as them. */
export async function person(app: Express, name: string) {
  const email = `${name}-${randomUUID()}@example.test`.toLowerCase();
  const res = await request(app).post('/auth/register').send({ name, email, phone: '+44 7700 900123', password: PASSWORD });
  assert.equal(res.status, 201, res.text);
  const token: string = res.body.token;
  const call = (method: 'get' | 'post' | 'patch' | 'delete') => (path: string, body?: object) =>
    request(app)[method](path).set('authorization', `Bearer ${token}`).send(body);
  return { email, token, id: res.body.user.id as string, get: call('get'), post: call('post'), patch: call('patch'), delete: call('delete') };
}
export type Person = Awaited<ReturnType<typeof person>>;

export async function addContact(owner: Person, name = 'Mum', phone = '+447700900200') {
  const res = await owner.post('/contacts', { name, phone });
  assert.equal(res.status, 201, res.text);
  return res.body as { id: string };
}

/** Adds a contact who accepts the invite, so they are connected in the app. */
export async function connect(owner: Person, helper: Person, name: string, phone: string) {
  const contact = await addContact(owner, name, phone);
  const invite = await owner.post(`/contacts/${contact.id}/invite`);
  const accepted = await helper.post('/invites/accept', { code: invite.body.code });
  assert.equal(accepted.status, 200, accepted.text);
  return contact;
}
