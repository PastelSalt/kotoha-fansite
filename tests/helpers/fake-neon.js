// Stands in for @neondatabase/serverless in tests: the same call shapes, backed by an in-memory Postgres
// (PGlite) loaded with db/migrations.
import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

export const db = new PGlite();

const dir = new URL('../../db/migrations/', import.meta.url);
for (const file of (await readdir(dir)).filter((name) => name.endsWith('.sql')).sort()) {
  await db.exec(await readFile(new URL(file, dir), 'utf8'));
}

// Like Neon's, a query does nothing until awaited, so it can be handed to transaction() instead.
function lazy(text, params) {
  const run = async (on = db) => (await on.query(text, params)).rows;
  return { run, then: (ok, fail) => run().then(ok, fail), catch: (fail) => run().catch(fail) };
}

function client(strings, ...values) {
  return lazy(strings.reduce((text, part, i) => `${text}$${i}${part}`), values);
}
client.query = (text, params = []) => lazy(text, params);
client.transaction = (queries) => db.transaction(async (tx) => {
  const results = [];
  for (const query of queries) results.push(await query.run(tx));
  return results;
});

export const neon = () => client;
export const neonConfig = {};
