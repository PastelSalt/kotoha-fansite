import gsap from 'gsap';
import confetti from 'canvas-confetti';
import { isCalm } from './motionPrefs.js';
import { beats } from './beat.js';
import { popLetters } from './text.js';

let cloverShape = null;

export function confettiBurst(originEl) {
  if (isCalm()) return;
  try { cloverShape ??= confetti.shapeFromText({ text: '🍀', scalar: 2 }); } catch { cloverShape = null; }
  let origin = { x: 0.5, y: 0.45 };
  if (originEl) {
    const r = originEl.getBoundingClientRect();
    origin = { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight };
  }
  confetti({
    particleCount: 60,
    spread: 75,
    startVelocity: 38,
    origin,
    ticks: 220,
    scalar: 1.2,
    colors: ['#63a23d', '#9bd86c', '#fe9fb9', '#ffffff', '#ffd166'],
    shapes: cloverShape ? [cloverShape, 'circle'] : ['circle', 'square'],
    disableForReducedMotion: true,
  });
}

export function getJstSpecialDay() {
  const jst = new Date(Date.now() + 9 * 3600 * 1000);
  const md = `${jst.getUTCMonth() + 1}-${jst.getUTCDate()}`;
  if (md === '6-10') return 'birthday';
  if (md === '7-8') return 'anniversary';
  return null;
}

export function celebrateSpecialDays() {
  if (getJstSpecialDay()) {
    confettiBurst();
    setTimeout(() => confettiBurst(), 700);
  }
}

export function goldenCloverReward() {
  if (isCalm()) return;
  confetti({
    particleCount: 90,
    spread: 100,
    startVelocity: 42,
    origin: { x: 0.5, y: 0.6 },
    colors: ['#ffd166', '#63a23d', '#9bd86c', '#fe9fb9', '#ffffff'],
    disableForReducedMotion: true,
  });
}

export function boing(target) {
  if (!target?.animate || isCalm()) return;
  target.animate(
    [
      { scale: 1, rotate: '0deg' },
      { scale: 1.08, rotate: '-3deg', offset: 0.35 },
      { scale: 0.97, rotate: '2deg', offset: 0.7 },
      { scale: 1, rotate: '0deg' },
    ],
    { duration: 650, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  );
}

export function homeIntro() {
  if (isCalm()) return;
  const clear = { clearProps: 'transform,opacity,visibility' };
  gsap.from('.site-nav', { y: -80, opacity: 0, duration: beats(1.2), ease: 'power3.out', ...clear });
  gsap.from('.home-comp__left', { x: -80, opacity: 0, duration: beats(1.6), ease: 'power3.out', ...clear });
  gsap.from('.home-comp__right', { x: 80, opacity: 0, duration: beats(1.6), delay: beats(0.25), ease: 'power3.out', ...clear });
  if (document.querySelector('.home-badge')) {
    gsap.from('.home-badge', { scale: 0, rotation: -140, duration: beats(1.6), delay: beats(1), ease: 'back.out(1.8)', ...clear });
  }
  gsap.from('.scene--home > .marquee', { yPercent: 160, duration: beats(1.2), delay: beats(0.8), ease: 'power3.out', ...clear });
}

export function popTitlesOnArrival() {
  const seen = new WeakSet();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting || seen.has(e.target) || isCalm()) return;
      seen.add(e.target);
      popLetters(e.target.querySelector('[data-title-text]') || e.target, { stagger: 0.035 });
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('.scene .sec-title__en').forEach((h) => io.observe(h));
  return () => io.disconnect();
}
