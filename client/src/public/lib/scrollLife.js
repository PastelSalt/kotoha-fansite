import { isCalm, onMotionChange } from './motionPrefs.js';

const MAX_LEAN = 2;
const MAX_SPEED = 8;
const QUIET_MS = 150;
const listeners = new Set();
const visible = new Set();
let lastY = window.scrollY;
let lastT = 0;
let lastEvent = 0;
let velocity = 0;
let lean = 0;
let written = 0;
let raf = 0;

export const scrollVelocity = () => velocity;

export function onScrollVelocity(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function writeLean(value) {
  const v = value.toFixed(3);
  visible.forEach((el) => {
    if (el.isConnected) el.style.setProperty('--lean', v);
    else visible.delete(el);
  });
  written = value;
}

function frame(t) {
  const y = window.scrollY;
  const dt = Math.max(8, t - lastT);
  const instant = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, (y - lastY) / dt));
  lastY = y;
  lastT = t;
  velocity += (instant - velocity) * 0.25;
  const calm = isCalm();
  if (!calm) lean += (Math.max(-MAX_LEAN, Math.min(MAX_LEAN, velocity * 1.4)) - lean) * 0.12;
  const settled = t - lastEvent > QUIET_MS && Math.abs(lean) < 0.01 && Math.abs(velocity) < 0.003;
  if (settled) { velocity = 0; lean = 0; }
  if (!calm && (settled ? written !== 0 : Math.abs(lean - written) > 0.004)) writeLean(lean);
  listeners.forEach((cb) => cb(velocity));
  raf = settled ? 0 : requestAnimationFrame(frame);
}

function wake() {
  lastEvent = performance.now();
  if (raf) return;
  lastT = lastEvent - 16;
  raf = requestAnimationFrame(frame);
}

const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { visible.add(e.target); e.target.style.setProperty('--lean', written.toFixed(3)); }
  else { visible.delete(e.target); e.target.style.removeProperty('--lean'); }
}));

function watchLean(root) {
  if (root.nodeType !== 1) return;
  if (root.classList.contains('lean')) io.observe(root);
  root.querySelectorAll('.lean').forEach((el) => io.observe(el));
}

let started = false;
export function startScrollLife() {
  if (started) return;
  started = true;
  watchLean(document.body);
  new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach(watchLean)))
    .observe(document.body, { childList: true, subtree: true });
  window.addEventListener('scroll', wake, { passive: true });
  onMotionChange((mode) => {
    if (mode === 'calm') { lean = 0; writeLean(0); }
  });
}

let maxScroll = -1;
const forgetMax = () => { maxScroll = -1; };
new ResizeObserver(forgetMax).observe(document.documentElement);
window.addEventListener('resize', forgetMax);

export function pageProgress() {
  if (maxScroll < 0) maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  return maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
}
