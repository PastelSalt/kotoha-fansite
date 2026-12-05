import { currentLang } from '../../shared/i18n.jsx';

const ENDPOINT = '/api/track';
const visitId = crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
const queue = [];

function device() {
  if (!matchMedia('(pointer: coarse)').matches) return 'desktop';
  return Math.min(screen.width, screen.height) < 600 ? 'mobile' : 'tablet';
}

function referrerHost() {
  try {
    const host = document.referrer ? new URL(document.referrer).hostname : '';
    return host && host !== location.hostname ? host : '';
  } catch { return ''; }
}

let section = null;
let since = 0;
let counting = false;
const dwell = {};

function closeStretch() {
  if (section && since) dwell[section] = (dwell[section] || 0) + (performance.now() - since);
  since = counting && section && document.visibilityState === 'visible' ? performance.now() : 0;
}

export function setSection(name) {
  closeStretch();
  section = name;
  since = counting && section && document.visibilityState === 'visible' ? performance.now() : 0;
}

export function startDwell() {
  counting = true;
  since = section && document.visibilityState === 'visible' ? performance.now() : 0;
}

export function track(type, data = {}) {
  queue.push({ t: type, ...data });
  if (queue.length >= 25) flush();
}

export function flush() {
  closeStretch();
  for (const [s, ms] of Object.entries(dwell)) {
    if (ms >= 500) queue.push({ t: 'section_dwell', s, ms: Math.round(ms) });
    delete dwell[s];
  }
  if (!queue.length) return;
  const body = JSON.stringify({ v: visitId, d: device(), l: currentLang(), r: referrerHost(), e: queue.splice(0) });
  try {
    if (navigator.sendBeacon?.(ENDPOINT, body)) return;
  } catch { /* fall through */ }
  fetch(ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => {});
}

export function initTracking() {
  const onVis = () => {
    if (document.visibilityState === 'hidden') flush();
    else since = counting && section ? performance.now() : 0;
  };
  const onClick = (e) => {
    const n = e.target.closest?.('[data-track]');
    if (!n) return;
    const { track: type, trackId, trackTarget, trackType } = n.dataset;
    track(type, {
      ...(trackId ? { id: Number(trackId) } : {}),
      ...(trackTarget ? { tg: trackTarget } : {}),
      ...(trackType ? { ct: trackType } : {}),
    });
  };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', flush);
  document.addEventListener('click', onClick, true);
  return () => {
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', flush);
    document.removeEventListener('click', onClick, true);
  };
}
