import gsap from 'gsap';
import SplitText from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

export function waveText(el, text = el?.textContent || '') {
  if (!el) return;
  const sr = document.createElement('span');
  sr.className = 'visually-hidden';
  sr.textContent = text;
  const wave = document.createElement('span');
  wave.className = 'wave';
  wave.setAttribute('aria-hidden', 'true');
  Array.from(text).forEach((ch, i) => {
    const s = document.createElement('span');
    s.textContent = ch;
    s.style.setProperty('--i', i);
    wave.append(s);
  });
  el.replaceChildren(sr, wave);
}

export function popLetters(el, { stagger = 0.03, delay = 0 } = {}) {
  if (!el || !SplitText) return null;
  const split = new SplitText(el, { type: 'chars', aria: 'auto' });
  return gsap.from(split.chars, {
    yPercent: 70,
    opacity: 0,
    rotation: () => gsap.utils.random(-14, 14),
    scale: 0.6,
    duration: 0.5,
    ease: 'back.out(2.4)',
    stagger,
    delay,
    onComplete: () => split.revert(),
  });
}
