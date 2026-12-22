// Old sign-in records are cleared after 30 days, and the earlier tracker's raw visits (no longer written) after the
// 90 days they were promised. Runs when an admin opens the dashboard, so no cron is needed.
import { sql } from './db.js';

export async function pruneAdminRecords() {
  const s = sql();
  await s`delete from admin_sessions where expires_at < now() - interval '30 days' or revoked_at < now() - interval '30 days'`;
  await s`delete from login_attempts where attempted_at < now() - interval '30 days'`;
  await s`delete from analytics_events where occurred_at < now() - interval '90 days'`;
}
