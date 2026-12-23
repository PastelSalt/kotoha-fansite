import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { db } from './helpers/setup.js';

const { trackRouter } = await import('../server/routes/track.js');
const { visitorHash } = await import('../lib/analytics.js');

const server = express().use('/api/track', trackRouter).listen(0);
after(() => server.close());

const ua = (version) => `Mozilla/5.0 (Windows NT 10.0) Chrome/${version}.0 Safari/537.36`;

/** Sends one beacon carrying `count` page views. */
async function send(ip, userAgent, count) {
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/track`, {
    method: 'POST',
    headers: { 'user-agent': userAgent, 'x-forwarded-for': ip, 'content-type': 'text/plain' },
    body: JSON.stringify({ v: 'visit-0001', e: Array.from({ length: count }, () => ({ t: 'page_view' })) }),
  });
  assert.equal(res.status, 204);
}

const stored = async () => (await db.query('select count(*)::int as n from analytics_events')).rows[0].n;

test('a stored beacon carries the visitor’s hash for today', async () => {
  await send('203.0.113.9', ua(130), 1);
  const { rows } = await db.query('select visitor_hash from analytics_events');
  assert.deepEqual(rows.map((r) => r.visitor_hash), [await visitorHash('203.0.113.9', ua(130))]);
});

test('changing the User-Agent does not reset an address’s limit', async () => {
  const before = await stored();
  for (let i = 0; i < 4; i++) await send('203.0.113.1', ua(100 + i), 50);   // 200 events: the whole allowance
  assert.equal(await stored(), before + 200);
  await send('203.0.113.1', ua(150), 50);
  assert.equal(await stored(), before + 200);
});

test('another address has its own limit', async () => {
  const before = await stored();
  await send('203.0.113.2', ua(100), 50);
  assert.equal(await stored(), before + 50);
});
