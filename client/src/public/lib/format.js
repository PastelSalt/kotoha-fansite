const jstDate = (ms = Date.now()) => new Date(ms + 9 * 3600e3);
export const todayJst = () => jstDate().toISOString().slice(0, 10);

export const formatDate = (iso) => (iso ? iso.slice(0, 10).replaceAll('-', '.') : '');
export const ytThumb = (id, q = 'hqdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;

export function cloudinaryUrl(url, width) {
  return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

export function daysUntil(day) {
  const base = Date.parse(`${todayJst()}T00:00:00+09:00`);
  return Math.round((Date.parse(`${day}T00:00:00+09:00`) - base) / 864e5);
}

export const upcomingRelease = (releases) =>
  releases
    .filter((r) => r.releasedOn > todayJst())
    .sort((a, b) => a.releasedOn.localeCompare(b.releasedOn))[0] || null;

export const isRecent = (postedOn, days = 45) => daysUntil(postedOn) >= -days;
