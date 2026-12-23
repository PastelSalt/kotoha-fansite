// Read-only verification script for the live Neon PostgreSQL database.
// Checks all required tables, sequence, trigger function, owner index, and row counts.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPool } from './_db.js';

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = path.join(rootDir, '.env.local');
if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  try { process.loadEnvFile(envPath); } catch { /* ignore */ }
}

const EXPECTED_TABLES = [
  'admin_users',
  'admin_sessions',
  'login_attempts',
  'videos',
  'news',
  'achievements',
  'discography_items',
  'gallery_images',
  'archived_content',
  'activity_log',
  'analytics_events',
  'analytics_daily',
  'analytics_salts',
  'analytics_daily_breakdown',
];

const pool = openPool();
let exitCode = 0;

try {
  const { rows: tableRows } = await pool.query(
    `select table_name from information_schema.tables where table_schema = 'public'`,
  );
  const foundTables = new Set(tableRows.map((r) => r.table_name));
  const missingTables = EXPECTED_TABLES.filter((t) => !foundTables.has(t));

  const { rows: seqRows } = await pool.query(
    `select 1 from pg_sequences where schemaname = 'public' and sequencename = 'admin_number_seq'`,
  );
  const { rows: fnRows } = await pool.query(
    `select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = 'set_updated_at'`,
  );
  const { rows: idxRows } = await pool.query(
    `select 1 from pg_indexes where schemaname = 'public' and indexname = 'admin_users_single_owner'`,
  );

  const counts = {};
  for (const t of EXPECTED_TABLES) {
    if (!foundTables.has(t)) continue;
    const { rows } = await pool.query(`select count(*)::int as c from ${t}`);
    counts[t] = rows[0].c;
  }

  const report = {
    ok: missingTables.length === 0 && seqRows.length > 0 && fnRows.length > 0 && idxRows.length > 0,
    missingTables,
    hasSequenceAdminNumberSeq: seqRows.length > 0,
    hasFunctionSetUpdatedAt: fnRows.length > 0,
    hasSingleOwnerIndex: idxRows.length > 0,
    counts,
  };
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) exitCode = 1;
} finally {
  await pool.end();
}

process.exit(exitCode);
