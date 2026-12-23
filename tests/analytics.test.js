import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from './helpers/setup.js';

const { visitorHash, rollupIfStale, jstDay } = await import('../lib/analytics.js');
// A second copy of the module has its own memory, like another serverless instance.
const instance = (name) => import(`../lib/analytics.js?instance=${name}`);

const IP = '203.0.113.7';
const UA = 'Mozilla/5.0 (Windows NT 10.0) Chrome/130.0 Safari/537.36';

const saltDays = async () =>
  (await db.query(`select to_char(day, 'YYYY-MM-DD') as day from analytics_salts order by day`)).rows.map((r) => r.day);

test('every instance gives a visitor the same hash all day, from a salt kept in the database', async () => {
  const mine = await visitorHash(IP, UA, '2030-01-01');
  const theirs = await (await instance('same-day')).visitorHash(IP, UA, '2030-01-01');
  assert.match(mine, /^[0-9a-f]{32}$/);
  assert.equal(theirs, mine);
  assert.deepEqual(await saltDays(), ['2030-01-01']);
});

test('the same visitor gets a different hash the next day', async () => {
  const first = await visitorHash(IP, UA, '2030-02-01');
  const second = await visitorHash(IP, UA, '2030-02-02');
  assert.notEqual(second, first);
});

test('once a new day starts, the old salt is gone and the old hash cannot be reproduced', async () => {
  const old = await visitorHash(IP, UA, '2030-03-01');
  await visitorHash(IP, UA, '2030-03-02');
  assert.deepEqual(await saltDays(), ['2030-03-02']);
  const retried = await (await instance('after')).visitorHash(IP, UA, '2030-03-01');
  assert.notEqual(retried, old);
});

test('a request still finishing for yesterday leaves today’s salt alone', async () => {
  const today = await visitorHash(IP, UA, '2030-04-02');
  await (await instance('late')).visitorHash(IP, UA, '2030-04-01');
  assert.equal(await (await instance('check')).visitorHash(IP, UA, '2030-04-02'), today);
});

test('roll-up deletes old salts even when no new visitor has arrived', async () => {
  await db.query(`insert into analytics_salts (day, salt) values ('2020-01-01', repeat('a', 64))`);
  await rollupIfStale({ force: true });
  assert.deepEqual((await saltDays()).filter((day) => day < jstDay()), []);
});
