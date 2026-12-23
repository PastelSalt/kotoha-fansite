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

export function isStreamDayJst(now = Date.now()) {
  const jst = new Date(now + 9 * 3600e3);
  return STREAM_DAYS.includes(jst.getUTCDay());
}

export function buildStreamIcs(startMs) {
  const fmt = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kotoha Fan Site//Stream Reminder//EN',
    'BEGIN:VEVENT',
    `UID:kotoha-stream-${startMs}@kotoha-fansite`,
    `DTSTAMP:${fmt(Date.now())}`,
    `DTSTART:${fmt(startMs)}`,
    `DTEND:${fmt(startMs + LIVE_MS)}`,
    'SUMMARY:Kotoha Regular Stream (21:00 JST)',
    'DESCRIPTION:TwitCasting / Twitch stream by Kotoha (HaKoniwalily)',
    'URL:https://twitcasting.tv/kotoha_ktnh',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export const pad2 = (n) => String(n).padStart(2, '0');
