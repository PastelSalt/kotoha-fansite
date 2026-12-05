const STREAM_DAYS = [2, 5];
const START_UTC_HOUR = 12;
const LIVE_MS = 2 * 60 * 60 * 1000;

export function nextStream(now = Date.now()) {
  const d = new Date(now);
  for (let i = -1; i < 9; i++) {
    const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + i, START_UTC_HOUR);
    if (!STREAM_DAYS.includes(new Date(start).getUTCDay())) continue;
    if (now < start) return { start, live: false };
    if (now < start + LIVE_MS) return { start, live: true };
  }
  return null;
}

export const pad2 = (n) => String(n).padStart(2, '0');
