import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import type { Db } from '../src/db';
import { forgetOldJourneys } from '../src/lib/cleanup';
import { startLocalDb } from '../src/local-db';
import { addContact, connect, person as register, type Person } from './people';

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
const here = { lat: 16.8, lng: 96.15, accuracy: 12, ageSeconds: 5 };
const HOUR = 3_600_000;

const start = (owner: Person, contactIds: string[], changes: object = {}) =>
  owner.post('/journeys', { id: randomUUID(), destination: 'Home', contactIds, location: here, ...changes });
const sharedWith = async (helper: Person) => (await helper.get('/shared/journeys')).body.journeys;

/** Maya, with Nina and Zoe connected in the app and Mum reachable only by phone. */
async function family() {
  const [maya, nina, zoe] = [await person('Maya'), await person('Nina'), await person('Zoe')];
  const ninaContact = await connect(maya, nina, 'Nina', '+447700900201');
  const zoeContact = await connect(maya, zoe, 'Zoe', '+447700900203');
  const mum = await addContact(maya, 'Mum', '+447700900202');
  return { maya, nina, zoe, ninaContact, zoeContact, mum };
}

test('only the chosen contact sees the journey, with the newest location and the way there', async () => {
  const { maya, nina, zoe, ninaContact } = await family();
  const stranger = await person('Stranger');
  const started = await start(maya, [ninaContact.id], { location: { ...here, ageSeconds: 60 } });
  assert.equal(started.status, 201, started.text);
  const { id } = started.body;
  assert.deepEqual(started.body.contacts, [{ id: ninaContact.id, name: 'Nina' }]);

  const sent = await maya.post(`/journeys/${id}/locations`, { points: [{ ...here, lat: 16.81, ageSeconds: 30 }, { ...here, lat: 16.82 }] });
  assert.equal(sent.status, 200, sent.text);
  assert.equal(sent.body.location.lat, 16.82);

  const [shared] = await sharedWith(nina);
  assert.equal(shared.id, id);
  assert.equal(shared.location.lat, 16.82);
  assert.deepEqual(shared.from, { name: 'Maya', phone: '+447700900123' });
  const detail = await nina.get(`/shared/journeys/${id}`);
  assert.deepEqual(detail.body.path.map((p: { lat: number }) => p.lat), [16.8, 16.81, 16.82]);

  for (const other of [zoe, stranger, maya]) {
    assert.deepEqual(await sharedWith(other), []);
    assert.equal((await other.get(`/shared/journeys/${id}`)).status, 404);
  }
  assert.equal((await request(app).get('/shared/journeys')).status, 401);
  assert.equal((await request(app).get(`/shared/journeys/${id}`)).status, 401);
});

test('nobody else can add to a journey, stop it or see it as their own', async () => {
  const { maya, nina, ninaContact } = await family();
  const stranger = await person('Stranger');
  const { id } = (await start(maya, [ninaContact.id])).body;
  for (const other of [nina, stranger]) {
    assert.equal((await other.post(`/journeys/${id}/locations`, { points: [here] })).status, 404);
    assert.equal((await other.post(`/journeys/${id}/stop`)).status, 404);
    assert.equal((await other.get('/journeys/current')).body.journey, null);
  }
  assert.equal((await maya.get('/journeys/current')).body.journey.id, id);
});

test('stopping ends the sharing at once, and later locations are not saved', async () => {
  const { maya, nina, ninaContact } = await family();
  const { id } = (await start(maya, [ninaContact.id])).body;
  const stopped = await maya.post(`/journeys/${id}/stop`);
  assert.ok(stopped.body.endedAt);
  assert.equal((await maya.post(`/journeys/${id}/stop`)).body.endedAt, stopped.body.endedAt);
  assert.deepEqual(await sharedWith(nina), []);
  assert.equal((await nina.get(`/shared/journeys/${id}`)).status, 404);
  const late = await maya.post(`/journeys/${id}/locations`, { points: [here] });
  assert.ok(late.body.endedAt);
  assert.equal(await db.locationPoint.count({ where: { journeyId: id } }), 1);
  assert.equal((await maya.get('/journeys/current')).body.journey, null);
  assert.equal((await start(maya, [ninaContact.id])).status, 201);
});

test('deleting a contact cuts off their access in the middle of a journey', async () => {
  const { maya, nina, zoe, ninaContact, zoeContact } = await family();
  const { id } = (await start(maya, [ninaContact.id, zoeContact.id])).body;
  await maya.delete(`/contacts/${ninaContact.id}`);
  assert.deepEqual(await sharedWith(nina), []);
  assert.equal((await nina.get(`/shared/journeys/${id}`)).status, 404);
  assert.equal((await sharedWith(zoe)).length, 1);
  assert.deepEqual((await maya.get('/journeys/current')).body.journey.contacts.map((c: { name: string }) => c.name), ['Zoe']);
});

test('only connected contacts of her own can be chosen', async () => {
  const { maya, nina, ninaContact, mum } = await family();
  const other = await family();
  assert.equal((await start(maya, [mum.id])).body.error.code, 'contact_not_connected');
  assert.equal((await start(maya, [ninaContact.id, other.ninaContact.id])).body.error.code, 'contact_not_connected');
  assert.equal((await start(maya, [])).status, 400);
  assert.equal((await start(maya, [ninaContact.id], { destination: '  ' })).status, 400);
  assert.equal((await start(maya, [ninaContact.id], { location: { ...here, lat: 91 } })).status, 400);
  assert.deepEqual(await sharedWith(nina), []);
});

test('starting again after lost signal keeps one journey, and a second one is refused', async () => {
  const { maya, nina, ninaContact } = await family();
  const id = randomUUID();
  assert.equal((await start(maya, [ninaContact.id], { id })).status, 201);
  const again = await start(maya, [ninaContact.id], { id });
  assert.equal(again.status, 200);
  assert.equal(again.body.id, id);
  assert.equal((await start(maya, [ninaContact.id])).body.error.code, 'journey_open');
  assert.equal((await sharedWith(nina)).length, 1);
  // Someone else's id never opens their journey.
  const other = await family();
  const stolen = await start(other.maya, [other.ninaContact.id], { id });
  assert.equal(stolen.status, 409);
});

test('a journey works before the phone has found its location', async () => {
  const { maya, nina, ninaContact } = await family();
  const started = await start(maya, [ninaContact.id], { location: null });
  assert.equal(started.body.location, null);
  const detail = await nina.get(`/shared/journeys/${started.body.id}`);
  assert.equal(detail.body.location, null);
  assert.deepEqual(detail.body.path, []);
});

test('places are deleted a day after the end, and a forgotten journey ends by itself', async () => {
  const { maya, nina, ninaContact } = await family();
  const { id } = (await start(maya, [ninaContact.id])).body;
  const points = () => db.locationPoint.count({ where: { journeyId: id } });

  await forgetOldJourneys(db, new Date(Date.now() + 23 * HOUR));
  assert.equal((await sharedWith(nina)).length, 1);
  const nextDay = Date.now() + 25 * HOUR;
  await forgetOldJourneys(db, new Date(nextDay));
  assert.deepEqual(await sharedWith(nina), []);
  assert.equal(await points(), 1);
  await forgetOldJourneys(db, new Date(nextDay + 25 * HOUR));
  assert.equal(await points(), 0);
});
