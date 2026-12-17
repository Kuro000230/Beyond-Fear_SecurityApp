import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import type { Db } from '../src/db';
import { startLocalDb } from '../src/local-db';
import { addContact, PASSWORD, person as register, type Person } from './people';

let local: Awaited<ReturnType<typeof startLocalDb>>;
let db: Db;
let app: Express;

before(async () => {
  local = await startLocalDb();
  db = local.db;
});
beforeEach(() => {
  app = createApp(db);
});
after(() => local.stop());

const person = (name: string) => register(app, name);

test('registering signs you in and never returns or stores the password', async () => {
  const maya = await person('Maya');
  const me = await maya.get('/me');
  assert.deepEqual(me.body, { id: maya.id, name: 'Maya', email: maya.email, phone: '+447700900123' });
  const row = await db.user.findUniqueOrThrow({ where: { id: maya.id }, include: { sessions: true } });
  assert.match(row.passwordHash, /^scrypt\$/);
  assert.ok(!JSON.stringify(row).includes(PASSWORD) && !JSON.stringify(row).includes(maya.token));
});

test('register explains bad input', async () => {
  const good = { name: 'Maya', email: 'a@example.test', phone: '+447700900123', password: PASSWORD };
  const cases = [
    [{ name: '   ' }, /name/],
    [{ email: 'nope' }, /email/],
    [{ phone: '07700900123' }, /country code/],
    [{ password: 'short' }, /8 characters/],
    [{ password: undefined }, /password/],
  ] as const;
  for (const [change, message] of cases) {
    const res = await request(app).post('/auth/register').send({ ...good, ...change });
    assert.equal(res.status, 400);
    assert.match(res.body.error.message, message);
  }
  assert.equal((await request(app).post('/auth/register')).status, 400);
});

test('one account per email, whatever the capitals', async () => {
  const maya = await person('Maya');
  const again = { name: 'X', email: ` ${maya.email.toUpperCase()} `, phone: '+447700900123', password: PASSWORD };
  const res = await request(app).post('/auth/register').send(again);
  assert.equal(res.status, 409);
});

test('login works, and gives the same answer for a wrong email and a wrong password', async () => {
  const maya = await person('Maya');
  const login = (email: string, password: string) => request(app).post('/auth/login').send({ email, password });
  const ok = await login(maya.email.toUpperCase(), PASSWORD);
  assert.equal(ok.status, 200);
  assert.deepEqual(Object.keys(ok.body.user).sort(), ['email', 'id', 'name', 'phone']);
  const wrongPassword = await login(maya.email, 'not the password');
  const wrongEmail = await login('nobody@example.test', PASSWORD);
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(wrongPassword.body, wrongEmail.body);
});

test('password guessing is blocked, but normal logins are not counted', async () => {
  const maya = await person('Maya');
  const login = (password: string) => request(app).post('/auth/login').send({ email: maya.email, password });
  for (let i = 0; i < 12; i++) assert.equal((await login(PASSWORD)).status, 200);
  for (let i = 0; i < 10; i++) assert.equal((await login('wrong')).status, 401);
  const blocked = await login('wrong');
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error.code, 'too_many_tries');
});

test('logging out ends that session only', async () => {
  const maya = await person('Maya');
  const second = await request(app).post('/auth/login').send({ email: maya.email, password: PASSWORD });
  assert.equal((await maya.post('/auth/logout')).status, 200);
  assert.equal((await maya.get('/me')).status, 401);
  const other = await request(app).get('/me').set('authorization', `Bearer ${second.body.token}`);
  assert.equal(other.status, 200);
});

test('missing, invented and expired sign-ins are refused', async () => {
  const maya = await person('Maya');
  const me = (header?: string) => {
    const req = request(app).get('/me');
    return header ? req.set('authorization', header) : req;
  };
  assert.equal((await me()).status, 401);
  assert.equal((await me('Bearer nope')).status, 401);
  assert.equal((await me(`Bearer ${'a'.repeat(43)}`)).status, 401);
  await db.session.updateMany({ where: { userId: maya.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await maya.get('/me')).status, 401);
});

test('the profile can change name and phone, and nothing else', async () => {
  const maya = await person('Maya');
  const res = await maya.patch('/me', { name: ' Maya K ', phone: '+44 (7700) 900-999', email: 'stolen@example.test', id: randomUUID() });
  assert.deepEqual(res.body, { id: maya.id, name: 'Maya K', email: maya.email, phone: '+447700900999' });
});

test('contacts can be added, edited and deleted', async () => {
  const maya = await person('Maya');
  const mum = await addContact(maya);
  assert.equal((await maya.post('/contacts', { name: 'Mum again', phone: '+44 7700 900200' })).status, 409);
  const edited = await maya.patch(`/contacts/${mum.id}`, { name: 'Mother' });
  assert.deepEqual(edited.body, { id: mum.id, name: 'Mother', phone: '+447700900200', receivesSos: true, linked: false });
  const aunt = await addContact(maya, 'Aunt', '+447700900201');
  assert.equal((await maya.patch(`/contacts/${aunt.id}`, { phone: '+447700900200' })).status, 409);
  assert.equal((await maya.delete(`/contacts/${mum.id}`)).status, 200);
  assert.equal((await maya.delete(`/contacts/${mum.id}`)).status, 200);
  const list = await maya.get('/contacts');
  assert.deepEqual(list.body.contacts.map((c: { name: string }) => c.name), ['Aunt']);
});

test("nobody can see, change, delete or invite someone else's contact", async () => {
  const maya = await person('Maya');
  const stranger = await person('Stranger');
  const mum = await addContact(maya);
  assert.deepEqual((await stranger.get('/contacts')).body, { contacts: [], trustedBy: [] });
  assert.equal((await stranger.patch(`/contacts/${mum.id}`, { phone: '+447700900666' })).status, 404);
  assert.equal((await stranger.post(`/contacts/${mum.id}/invite`)).status, 404);
  await stranger.delete(`/contacts/${mum.id}`);
  const [still] = (await maya.get('/contacts')).body.contacts;
  assert.deepEqual(still, { id: mum.id, name: 'Mum', phone: '+447700900200', receivesSos: true, linked: false });
  assert.equal((await stranger.patch('/contacts/not-an-id', { name: 'x' })).status, 404);
});

test('a contact is connected only after entering the code in their own account', async () => {
  const maya = await person('Maya');
  const mum = await person('Mum');
  const contact = await addContact(maya);
  const { code } = (await maya.post(`/contacts/${contact.id}/invite`)).body;
  assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.ok(!JSON.stringify(await db.trustedContact.findMany()).includes(code));
  assert.equal((await maya.get('/contacts')).body.contacts[0].linked, false);

  const accepted = await mum.post('/invites/accept', { code: ` ${code.toLowerCase().replace('-', ' ')} ` });
  assert.deepEqual(accepted.body, { name: 'Maya' });

  const mayaSees = await maya.get('/contacts');
  assert.equal(mayaSees.body.contacts[0].linked, true);
  assert.ok(!mayaSees.text.includes(mum.id));
  assert.deepEqual((await mum.get('/contacts')).body.trustedBy, [{ id: contact.id, name: 'Maya' }]);
  assert.equal((await maya.post(`/contacts/${contact.id}/invite`)).status, 409);
});

test('a code works once, expires, is replaced by a newer one, and is not for yourself', async () => {
  const maya = await person('Maya');
  const mum = await person('Mum');
  const thief = await person('Thief');
  const contact = await addContact(maya);
  const invite = async () => (await maya.post(`/contacts/${contact.id}/invite`)).body.code as string;

  const old = await invite();
  const replaced = await invite();
  assert.equal((await thief.post('/invites/accept', { code: old })).status, 400);
  assert.equal((await maya.post('/invites/accept', { code: replaced })).body.error.code, 'own_code');

  await db.trustedContact.update({ where: { id: contact.id }, data: { inviteExpiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await mum.post('/invites/accept', { code: replaced })).status, 400);

  const fresh = await invite();
  const both = await Promise.all([mum.post('/invites/accept', { code: fresh }), thief.post('/invites/accept', { code: fresh })]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 400]);
});

test('the same person cannot be connected twice by one user', async () => {
  const maya = await person('Maya');
  const mum = await person('Mum');
  const codes = [];
  for (const phone of ['+447700900201', '+447700900202']) {
    const contact = await addContact(maya, 'Mum', phone);
    codes.push((await maya.post(`/contacts/${contact.id}/invite`)).body.code);
  }
  assert.equal((await mum.post('/invites/accept', { code: codes[0] })).status, 200);
  const second = await mum.post('/invites/accept', { code: codes[1] });
  assert.equal(second.status, 409);
  assert.match(second.body.error.message, /Maya/);
});

test('guessing invite codes is blocked', async () => {
  const thief = await person('Thief');
  for (let i = 0; i < 10; i++) assert.equal((await thief.post('/invites/accept', { code: `AAAA-AAA${i}` })).status, 400);
  assert.equal((await thief.post('/invites/accept', { code: 'AAAA-AAAA' })).status, 429);
});
