// Visit statistics and admin clean-up. In-memory Postgres; nothing real is touched.  npm test
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

process.env.VERCEL_ENV = 'production';

let run;
let telemoe;
let forTeleMoe;

before(async () => {
  const db = new PGlite();
  const dir = new URL('../db/migrations/', import.meta.url);
  for (const file of (await readdir(dir)).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'));
  run = async (text, params = []) => (await db.query(text, params)).rows;
  // the same two call shapes as the Neon client in lib/db.js
  const sql = (strings, ...values) =>
    run(strings.reduce((all, part, i) => all + part + (i < values.length ? `$${i + 1}` : ''), ''), values);
  sql.query = run;
  globalThis.__hfDevDb = sql;
  ({ telemoe } = await import('../lib/telemoe.js'));
  ({ forTeleMoe } = await import('../public/js/public/telemoe-events.js'));
});

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36';
const SITE = 'https://kotoha.example';

function beacon(events, headers = {}) {
  return telemoe.handle(new Request(`${SITE}/api/t`, {
    method: 'POST',
    headers: { host: 'kotoha.example', origin: SITE, 'user-agent': UA, 'x-forwarded-for': '192.0.2.7', ...headers },
    body: JSON.stringify({ v: 1, sdk: 'browser/0.1.0', session: '0123456789abcdef0123456789abcdef', context: {}, events }),
  }));
}

test('every event the page reports is accepted, with its value and time', async () => {
  const old = [
    ['language_switch', { l: 'ja' }, { to: 'ja' }, null],
    ['video_play', { id: 3, tg: 'abcDEF123_-' }, { video: '3' }, null],
    ['video_play', { tg: 'abcDEF123_-' }, { video: 'abcDEF123_-' }, null],
    ['outbound_click', { ct: 'social', tg: 'youtube' }, { target: 'youtube' }, null],
    ['news_link_click', { ct: 'news', id: 4, tg: 'news.link' }, { news: '4' }, null],
    ['gallery_open', { ct: 'gallery', id: 5 }, { image: '5' }, null],
    ['gallery_credit_click', { ct: 'gallery' }, null, null],
    ['loader_timing', { ms: 1200 }, null, 1200],
    ['section_dwell', { s: 'home', ms: 4000 }, { section: 'home' }, 4000],
  ];
  const events = old.map(([type, data]) => {
    const [name, props, extra] = forTeleMoe(type, data);
    return { name, props, ms: extra?.ms, location: '/', ago_ms: 0 };
  });
  const response = await beacon(events);
  assert.equal(response.headers.get('x-telemoe'), `ok:${old.length}`);
  const rows = await run('select name, props, duration_ms from telemoe_events order by id');
  assert.deepEqual(
    rows.map((r) => [r.name, r.props, r.duration_ms]),
    old.map(([type, , props, ms]) => [type === 'section_dwell' ? 'section_time' : type, props, ms]),
  );
  assert.equal(forTeleMoe('page_view', {}), null); // counted by view(), not as an event
});

test('visitors are counted by a daily hash, and admins are not counted', async () => {
  await beacon([{ name: 'view', location: '/', ago_ms: 0 }]);
  const [{ visitor }] = await run(`select visitor from telemoe_events where name = 'view'`);
  assert.match(visitor, /^[0-9a-f]{32}$/);
  const response = await beacon([{ name: 'view', location: '/', ago_ms: 0 }], { cookie: 'a=1; __Host-kf_session=x' });
  assert.equal(response.headers.get('x-telemoe'), 'dropped:excluded');
});

test('only a signed-in admin reads the statistics', async () => {
  const stats = (cookie) => telemoe.handle(new Request(`${SITE}/api/t?stats&days=7`, { headers: { 'x-forwarded-proto': 'https', ...(cookie ? { cookie } : {}) } }));
  assert.equal((await stats()).status, 403);
  assert.equal((await stats('__Host-kf_session=wrong')).status, 403);

  const [user] = await run(`insert into admin_users (username, role, admin_number, password_hash, must_change_password)
    values ('tester', 'admin', 2, 'x', false) returning id`);
  await run(`insert into admin_sessions (admin_user_id, token_hash, expires_at) values ($1, $2, now() + interval '1 day')`,
    [user.id, createHash('sha256').update('good-token').digest('hex')]);
  const response = await stats('__Host-kf_session=good-token');
  assert.equal(response.status, 200);
  assert.equal((await response.json()).totals.views, 1);

  await run('update admin_users set must_change_password = true where id = $1', [user.id]);
  assert.equal((await stats('__Host-kf_session=good-token')).status, 403);
});

test('sign-in records and old raw visits past their time are cleared, newer ones kept', async () => {
  const { pruneAdminRecords } = await import('../lib/housekeeping.js');
  const [user] = await run(`select id from admin_users where username = 'tester'`);
  await run(`insert into admin_sessions (admin_user_id, token_hash, expires_at) values ($1, 'old', now() - interval '31 days')`, [user.id]);
  await run(`insert into login_attempts (username_attempted, ip_hash, succeeded, attempted_at)
    values ('a', 'h', false, now() - interval '31 days'), ('b', 'h', false, now())`);
  await run(`insert into analytics_events (occurred_at, event_type, visit_id, visitor_hash, target)
    values (now() - interval '91 days', 'page_view', 'visit-old', 'h', 'old'),
           (now(), 'page_view', 'visit-new', 'h', 'new')`);
  await pruneAdminRecords();
  assert.deepEqual((await run('select target from analytics_events')).map((r) => r.target), ['new']);
  const sessions = await run('select token_hash from admin_sessions');
  assert.equal(sessions.length, 1);
  assert.notEqual(sessions[0].token_hash, 'old');
  assert.deepEqual((await run('select username_attempted from login_attempts')).map((r) => r.username_attempted), ['b']);
});
