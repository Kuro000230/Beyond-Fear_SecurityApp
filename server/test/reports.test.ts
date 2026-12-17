import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import type { Db } from '../src/db';
import { startLocalDb } from '../src/local-db';
import { person as register, type Person } from './people';

let local: Awaited<ReturnType<typeof startLocalDb>>;
let db: Db;
let app: Express;

before(async () => {
  local = await startLocalDb();
  db = local.db;
});
beforeEach(async () => {
  app = createApp(db);
  await db.safetyReport.deleteMany();
});
after(() => local.stop());

const person = (name: string) => register(app, name);
const place = { lat: 16.8, lng: 96.15 };

const report = (author: Person, changes: object = {}) =>
  author.post('/reports', { id: randomUUID(), category: 'POOR_LIGHTING', note: 'Two lights are out.', ...place, ...changes });
const near = async (reader: Person, { lat, lng } = place) => {
  const res = await reader.get(`/reports?lat=${lat}&lng=${lng}`);
  assert.equal(res.status, 200, res.text);
  return res.body.reports;
};

test('others nearby see a report, and never who wrote it', async () => {
  const [maya, nina] = [await person('Maya'), await person('Nina')];
  const added = await report(maya);
  assert.equal(added.status, 201, added.text);
  const [seen] = await near(nina);
  assert.deepEqual(Object.keys(seen).sort(), ['category', 'createdAt', 'flagged', 'id', 'lat', 'lng', 'mine', 'note']);
  assert.equal(seen.mine, false);
  const [own] = await near(maya);
  assert.equal(own.mine, true);
  for (const text of [JSON.stringify(seen), JSON.stringify(own)]) {
    assert.ok(!text.includes(maya.id) && !text.includes('Maya') && !text.includes(maya.email));
  }
});

test('only reports within about 5 km are shown, also far from the equator', async () => {
  const maya = await person('Maya');
  await report(maya);
  await report(maya, { lat: 60, lng: 25 });
  assert.equal((await near(maya, { lat: 16.83, lng: 96.17 })).length, 1);
  assert.equal((await near(maya, { lat: 16.9, lng: 96.15 })).length, 0);
  // 4 km to the side at 60 degrees north, where that is 0.072 degrees.
  assert.equal((await near(maya, { lat: 60, lng: 25.072 })).length, 1);
});

test('three different people hide a report, and one person cannot do it alone', async () => {
  const [maya, ...others] = [await person('Maya'), await person('A'), await person('B'), await person('C')];
  const { id } = (await report(maya)).body;
  const [a, b, c] = others as [Person, Person, Person];
  for (let i = 0; i < 4; i++) assert.equal((await a.post(`/reports/${id}/flag`)).status, 200);
  assert.equal((await near(a))[0].flagged, true);
  assert.equal((await near(b))[0].flagged, false);
  await b.post(`/reports/${id}/flag`);
  assert.equal((await near(maya)).length, 1);
  await c.post(`/reports/${id}/flag`);
  for (const reader of [maya, a, b, c]) assert.deepEqual(await near(reader), []);
  assert.equal((await b.post(`/reports/${id}/flag`)).status, 404);
});

test('three flags at the same moment still hide it', async () => {
  const [maya, a, b, c] = [await person('Maya'), await person('A'), await person('B'), await person('C')];
  const { id } = (await report(maya)).body;
  await Promise.all([a, b, c].map((other) => other.post(`/reports/${id}/flag`)));
  assert.deepEqual(await near(maya), []);
});

test('only the author can delete a report, and nobody flags their own', async () => {
  const [maya, nina] = [await person('Maya'), await person('Nina')];
  const { id } = (await report(maya)).body;
  assert.equal((await maya.post(`/reports/${id}/flag`)).body.error.code, 'own_report');
  await nina.delete(`/reports/${id}`);
  assert.equal((await near(nina)).length, 1);
  assert.equal((await maya.delete(`/reports/${id}`)).status, 200);
  assert.equal((await maya.delete(`/reports/${id}`)).status, 200);
  assert.deepEqual(await near(nina), []);
});

test('sending the same report again keeps one, and nobody can take over its id', async () => {
  const [maya, nina] = [await person('Maya'), await person('Nina')];
  const id = randomUUID();
  assert.equal((await report(maya, { id })).status, 201);
  assert.equal((await report(maya, { id })).status, 200);
  assert.equal((await report(nina, { id })).status, 404);
  assert.equal((await near(maya)).length, 1);
});

test('wrong input, missing places and signed-out readers are refused', async () => {
  const maya = await person('Maya');
  for (const changes of [{ category: 'OTHER' }, { lat: 91 }, { lng: -181 }, { note: 'x'.repeat(301) }, { id: 'abc' }]) {
    assert.equal((await report(maya, changes)).status, 400);
  }
  for (const query of ['', '?lat=16.8', '?lat=abc&lng=1', '?lat=95&lng=1']) {
    assert.equal((await maya.get(`/reports${query}`)).status, 400);
  }
  assert.equal((await maya.post('/reports/abc/flag')).status, 404);
  assert.equal((await request(app).get('/reports?lat=1&lng=1')).status, 401);
  assert.equal((await report(maya, { note: '   ' })).body.note, null);
});

test('one person cannot fill the map', async () => {
  const [maya, nina] = [await person('Maya'), await person('Nina')];
  for (let i = 0; i < 20; i++) assert.equal((await report(maya)).status, 201);
  assert.equal((await report(maya)).status, 429);
  assert.equal((await report(nina)).status, 201);
});
