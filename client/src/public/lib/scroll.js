import { isCalm } from './motionPrefs.js';

export function scrollToEl(target, { immediate = false } = {}) {
  if (!target) return;
  target.scrollIntoView({ behavior: immediate || isCalm() ? 'instant' : 'smooth', block: 'start' });
  if (target.id) history.replaceState(null, '', `${location.pathname}${location.search}#${target.id}`);
}

export function initScroll() {
  const onClick = (ev) => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    ev.preventDefault();
    scrollToEl(target);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}

export function lockScroll() { document.documentElement.classList.add('scroll-locked'); }
export function unlockScroll() { document.documentElement.classList.remove('scroll-locked'); }
