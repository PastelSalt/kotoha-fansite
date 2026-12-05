import { useEffect, useState } from 'react';

const KEY = 'kf_motion';
const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
const listeners = new Set();

function readOff() {
  try { return localStorage.getItem(KEY) === 'off'; } catch { return false; }
}
let userOff = readOff();

export const deviceReduces = () => reduceQuery.matches;
export const motionMode = () => (deviceReduces() || userOff ? 'calm' : 'full');
export const isCalm = () => motionMode() === 'calm';

function apply() {
  const mode = motionMode();
  document.documentElement.dataset.motion = mode;
  listeners.forEach((cb) => cb(mode));
}

export function onMotionChange(cb) {
  listeners.add(cb);
  cb(motionMode());
  return () => listeners.delete(cb);
}

export function setMotionOff(off) {
  userOff = off;
  try {
    if (off) localStorage.setItem(KEY, 'off');
    else localStorage.removeItem(KEY);
  } catch { /* storage blocked */ }
  apply();
}

export function toggleMotion() {
  setMotionOff(!userOff);
}

export function useMotionMode() {
  const [mode, setMode] = useState(motionMode);
  useEffect(() => onMotionChange(setMode), []);
  return {
    mode,
    isFull: mode === 'full',
    deviceReduces: deviceReduces(),
    toggle: toggleMotion,
  };
}

reduceQuery.addEventListener('change', apply);
apply();
