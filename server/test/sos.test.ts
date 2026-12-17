import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import type { Db } from '../src/db';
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

async function sendSos(sender: Person, location: object | null = here, id: string = randomUUID()) {
  const res = await sender.post('/sos', { id, location });
  assert.ok(res.status === 200 || res.status === 201, res.text);
  return res;
}
const alertsFor = async (helper: Person) => (await helper.get('/shared/sos')).body.alerts;

/** Maya, with Nina connected in the app and Mum reachable only by phone. */
async function family() {
  const [maya, nina] = [await person('Maya'), await person('Nina')];
  const contact = await connect(maya, nina, 'Nina', '+447700900201');
  await addContact(maya, 'Mum', '+447700900202');
  return { maya, nina, contact };
}

test('an SOS reaches connected contacts with the location, and nobody else', async () => {
  const { maya, nina } = await family();
  const stranger = await person('Stranger');
  const sos = await sendSos(maya);
  assert.equal(sos.status, 201);
  assert.equal(sos.body.active, true);
  assert.deepEqual(
    sos.body.recipients.map((r: { name: string; inApp: boolean }) => [r.name, r.inApp]),
    [['Mum', false], ['Nina', true]],
  );
  const [alert] = await alertsFor(nina);
  assert.equal(alert.id, sos.body.id);
  assert.deepEqual(alert.from, { name: 'Maya', phone: '+447700900123' });
  assert.equal(alert.location.lat, here.lat);
  assert.deepEqual(await alertsFor(stranger), []);
  assert.deepEqual(await alertsFor(maya), []);
  assert.deepEqual((await stranger.get('/sos')).body.alerts, []);
  assert.equal((await request(app).get('/shared/sos')).status, 401);
});

test('strangers and contacts cannot change someone else\'s SOS', async () => {
  const { maya, nina } = await family();
  const stranger = await person('Stranger');
  const { id } = (await sendSos(maya)).body;
  for (const other of [stranger, nina]) {
    assert.equal((await other.post(`/sos/${id}/location`, here)).status, 404);
    assert.equal((await other.post(`/sos/${id}/resolve`)).status, 404);
    assert.equal((await other.post(`/sos/${id}/sms-opened`)).status, 404);
    assert.equal((await other.post('/sos', { id, location: null })).status, 404);
  }
  assert.equal((await stranger.post(`/sos/${id}/seen`)).status, 404);
  assert.equal((await maya.post(`/sos/${id}/seen`)).status, 404);
  const [mine] = (await maya.get('/sos')).body.alerts;
  assert.equal(mine.active, true);
  assert.ok(mine.recipients.every((r: { seenAt: unknown; smsOpenedAt: unknown }) => !r.seenAt && !r.smsOpenedAt));
});

test('sending the same SOS again stays one alert, even at the same moment', async () => {
  const { maya, nina } = await family();
  const id = randomUUID();
  await Promise.all([sendSos(maya, here, id), sendSos(maya, here, id), sendSos(maya, null, id)]);
  const again = await sendSos(maya, null, id);
  assert.equal(again.status, 200);
  assert.equal(again.body.recipients.length, 2);
  assert.equal((await alertsFor(nina)).length, 1);
});

test('an SOS without a location is still sent, and the location can follow', async () => {
  const { maya, nina } = await family();
  const { id, location } = (await sendSos(maya, null)).body;
  assert.equal(location, null);
  assert.equal((await alertsFor(nina))[0].location, null);
  await maya.post(`/sos/${id}/location`, here);
  assert.equal((await alertsFor(nina))[0].location.lat, here.lat);
  // An older reading that arrives late must not replace a newer one.
  await maya.post(`/sos/${id}/location`, { ...here, lat: 1, ageSeconds: 600 });
  assert.equal((await alertsFor(nina))[0].location.lat, here.lat);
  await maya.post(`/sos/${id}/location`, { ...here, lat: 17, ageSeconds: 0 });
  assert.equal((await alertsFor(nina))[0].location.lat, 17);
});

test('"seen" is shown to the sender, and keeps its first time', async () => {
  const { maya, nina } = await family();
  const { id } = (await sendSos(maya)).body;
  const seen = async () =>
    (await maya.get('/sos')).body.alerts[0].recipients.find((r: { name: string }) => r.name === 'Nina').seenAt;
  assert.equal(await seen(), null);
  assert.equal((await nina.post(`/sos/${id}/seen`)).status, 200);
  const first = await seen();
  assert.ok(first);
  assert.equal((await nina.post(`/sos/${id}/seen`)).status, 200);
  assert.equal(await seen(), first);
});

test('an unusable location never stops an SOS', async () => {
  const { maya, nina } = await family();
  for (const changes of [{ accuracy: -1 }, { lat: 91 }, { ageSeconds: 9_999_999 }]) {
    const { location } = (await sendSos(maya, { ...here, ...changes })).body;
    assert.equal(location, null);
  }
  assert.equal((await alertsFor(nina)).length, 3);
});

test('"I\'m safe" tells contacts, hides the location and stops updates', async () => {
  const { maya, nina } = await family();
  const { id } = (await sendSos(maya)).body;
  const done = await maya.post(`/sos/${id}/resolve`);
  assert.equal(done.body.active, false);
  assert.ok(done.body.resolvedAt);
  const [alert] = await alertsFor(nina);
  assert.equal(alert.active, false);
  assert.equal(alert.location, null);
  const late = await maya.post(`/sos/${id}/location`, { ...here, lat: 2, ageSeconds: 0 });
  assert.equal(late.body.location.lat, here.lat);
  assert.equal((await maya.post(`/sos/${id}/resolve`)).body.resolvedAt, done.body.resolvedAt);
  await db.sosAlert.update({ where: { id }, data: { resolvedAt: new Date(Date.now() - 13 * 3_600_000) } });
  assert.deepEqual(await alertsFor(nina), []);
});

test('deleting a contact ends their access, and the history keeps their name', async () => {
  const { maya, nina, contact } = await family();
  const { id } = (await sendSos(maya)).body;
  await maya.delete(`/contacts/${contact.id}`);
  assert.deepEqual(await alertsFor(nina), []);
  assert.equal((await nina.post(`/sos/${id}/seen`)).status, 404);
  const [mine] = (await maya.get('/sos')).body.alerts;
  assert.deepEqual(mine.recipients.map((r: { name: string }) => r.name), ['Mum', 'Nina']);
});

test('a contact with SOS alerts switched off is left out', async () => {
  const { maya, nina, contact } = await family();
  const off = await maya.patch(`/contacts/${contact.id}`, { receivesSos: false });
  assert.equal(off.body.receivesSos, false);
  assert.equal(off.body.name, 'Nina');
  const sos = await sendSos(maya);
  assert.deepEqual(sos.body.recipients.map((r: { name: string }) => r.name), ['Mum']);
  assert.deepEqual(await alertsFor(nina), []);
});

test('someone who connects later does not see an earlier SOS', async () => {
  const [maya, nina] = [await person('Maya'), await person('Nina')];
  const contact = await addContact(maya, 'Nina');
  await sendSos(maya);
  const { code } = (await maya.post(`/contacts/${contact.id}/invite`)).body;
  assert.equal((await nina.post('/invites/accept', { code })).status, 200);
  assert.deepEqual(await alertsFor(nina), []);
  assert.equal((await maya.get('/sos')).body.alerts[0].recipients[0].inApp, false);
});

test('opening the SMS is recorded, and wrong input is refused', async () => {
  const { maya } = await family();
  const { id } = (await sendSos(maya)).body;
  const opened = await maya.post(`/sos/${id}/sms-opened`);
  assert.ok(opened.body.recipients.every((r: { smsOpenedAt: string | null }) => r.smsOpenedAt));
  for (const body of [{}, { id: 'x', location: null }]) {
    assert.equal((await maya.post('/sos', body)).status, 400);
  }
  assert.equal((await maya.post('/sos/not-an-id/resolve')).status, 404);
});
