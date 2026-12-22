// Visit statistics through TeleMoe, served by this site (api/t.js). No cookies are set.
import { forTeleMoe } from './telemoe-events.js';

let telemoe = null;
const early = [];       // calls made while TeleMoe is still loading

function send(call) {
  if (telemoe) call(telemoe);
  else if (early.length < 100) early.push(call);
}

function loadTeleMoe() {
  // If it cannot load, the page carries on without statistics.
  import('/api/t')
    .then(({ init }) => {
      telemoe = init({ endpoint: '/api/t', location: () => '/' });
      early.splice(0).forEach((call) => call(telemoe));
    })
    .catch(() => {});
}

// ---------------------------------------------------------------- section dwell time
let section = null;
let since = 0;          // performance.now() when the current stretch started; 0 = not counting
let counting = false;   // starts once the loader is gone
const dwell = {};

function closeStretch() {
  if (section && since) dwell[section] = (dwell[section] || 0) + (performance.now() - since);
  since = counting && section && document.visibilityState === 'visible' ? performance.now() : 0;
}

/** The section in view changed. */
export function setSection(name) {
  closeStretch();
  section = name;
  since = counting && document.visibilityState === 'visible' ? performance.now() : 0;
}

/** Begin measuring dwell time (called after the loader hides). */
export function startDwell() {
  counting = true;
  since = section && document.visibilityState === 'visible' ? performance.now() : 0;
}

// ---------------------------------------------------------------- sending
export function track(type, data = {}) {
  if (type === 'page_view') return send((t) => t.view());
  const event = forTeleMoe(type, data);
  if (event) send((t) => t.track(...event));
}

/** Reports the time spent in each section since the last call. */
export function flush() {
  closeStretch();
  for (const [s, ms] of Object.entries(dwell)) {
    if (ms >= 500) track('section_dwell', { s, ms: Math.round(ms) });
    delete dwell[s];
  }
}

/** Wires page-lifecycle flushing and click tracking for elements with data-track attributes. */
export function initTracking() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
    else since = counting && section ? performance.now() : 0;
  });
  window.addEventListener('pagehide', flush);
  // Capture phase: runs before handlers that replace the clicked element (e.g. the video facade).
  document.addEventListener('click', (e) => {
    const n = e.target.closest?.('[data-track]');
    if (!n) return;
    const { track: type, trackId, trackTarget, trackType } = n.dataset;
    track(type, {
      ...(trackId ? { id: Number(trackId) } : {}),
      ...(trackTarget ? { tg: trackTarget } : {}),
      ...(trackType ? { ct: trackType } : {}),
    });
  }, true);
  // Last, so that on leaving the page the listeners above report first and TeleMoe's send afterwards.
  loadTeleMoe();
}
