import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app';
import { connect, type Db } from '../src/db';
import { startLocalDb } from '../src/local-db';

let local: Awaited<ReturnType<typeof startLocalDb>>;
let db: Db;

before(async () => {
  local = await startLocalDb();
  db = local.db;
});
after(() => local.stop());

const newUser = (name: string) =>
  db.user.create({ data: { name, email: `${randomUUID()}@example.test`, phone: '+447700900123', passwordHash: 'x' } });

test('health says ok when the database works', async () => {
  const res = await request(createApp(db)).get('/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});

test('health fails, without leaking details, when the database is unreachable', async (t) => {
  t.mock.method(console, 'error', () => {});
  const broken = connect('postgres://someone:secret-password@127.0.0.1:1/none');
  const res = await request(createApp(broken)).get('/health');
  assert.equal(res.status, 503);
  assert.equal(res.body.error.code, 'database_unavailable');
  assert.ok(!res.text.includes('secret-password') && !res.text.includes('127.0.0.1'));
  await broken.$disconnect();
});

test('unknown pages and broken JSON give a clean error', async () => {
  const app = createApp(db);
  // Signed-out visitors can't even learn which pages exist.
  assert.equal((await request(app).get('/nothing-here')).status, 401);
  const broken = await request(app).post('/health').set('content-type', 'application/json').send('{oops');
  assert.equal(broken.status, 400);
  assert.equal(broken.body.error.code, 'invalid_input');
  const large = await request(app).post('/health').send({ text: 'x'.repeat(60_000) });
  assert.equal(large.status, 413);
});

test('a user can have only one open journey', async () => {
  const user = await newUser('Maya');
  const open = () => db.journey.create({ data: { userId: user.id, openForUserId: user.id, destination: 'Home' } });
  const first = await open();
  await assert.rejects(open(), { code: 'P2002' });
  await db.journey.update({ where: { id: first.id }, data: { openForUserId: null, endedAt: new Date() } });
  await open();
});

test('SOS history survives when a contact is deleted', async () => {
  const user = await newUser('Maya');
  const contact = await db.trustedContact.create({ data: { ownerId: user.id, name: 'Mum', phone: '+447700900124' } });
  const sos = await db.sosAlert.create({
    data: {
      id: randomUUID(),
      userId: user.id,
      recipients: { create: { contactId: contact.id, name: contact.name, phone: contact.phone } },
    },
  });
  await db.trustedContact.delete({ where: { id: contact.id } });
  const [recipient] = await db.sosRecipient.findMany({ where: { sosId: sos.id } });
  assert.equal(recipient?.name, 'Mum');
  assert.equal(recipient?.contactId, null);
});

test('deleting a user removes their data', async () => {
  const user = await newUser('Maya');
  const journey = await db.journey.create({
    data: {
      userId: user.id,
      destination: 'Home',
      points: { create: { lat: 1, lng: 2, recordedAt: new Date() } },
    },
  });
  await db.user.delete({ where: { id: user.id } });
  assert.equal(await db.locationPoint.count({ where: { journeyId: journey.id } }), 0);
});
