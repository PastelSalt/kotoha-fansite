import { isCalm } from './motionPrefs.js';

const NS = 'http://www.w3.org/2000/svg';
const SPRITE = '/assets/svg/v2-sprite.svg';

function seasonalShapes() {
  const jstMonth = new Date(Date.now() + 9 * 3600e3).getUTCMonth() + 1;
  if (jstMonth === 3 || jstMonth === 4) {
    // Spring sakura + clover
    return [
      ['spark', { '--c1': '#ffd6e6', '--c2': '#ef5f8d' }],
      ['heart', { '--c1': '#ff92b6' }],
      ['spark', { '--c1': '#fff2b3', '--c2': '#e0a92e' }],
      ['cl-leaf', { '--c1': '#5ea73a', '--c2': '#8fd16b', '--c3': '#dcf3c9', '--c4': '#2f7a1f' }],
    ];
  }
  if (jstMonth >= 9 && jstMonth <= 11) {
    // Autumn warm amber + clover
    return [
      ['spark', { '--c1': '#ffe4b5', '--c2': '#d97724' }],
      ['spark', { '--c1': '#ffd0de', '--c2': '#ef5f8d' }],
      ['cl-leaf', { '--c1': '#e0a92e', '--c2': '#f7d56f', '--c3': '#fff4cc', '--c4': '#946312' }],
      ['cl-leaf', { '--c1': '#5ea73a', '--c2': '#8fd16b', '--c3': '#dcf3c9', '--c4': '#2f7a1f' }],
    ];
  }
  if (jstMonth === 12 || jstMonth <= 2) {
    // Winter frost sky + soft gold
    return [
      ['spark', { '--c1': '#ffffff', '--c2': '#7cc3ea' }],
      ['spark', { '--c1': '#ffd0de', '--c2': '#ef5f8d' }],
      ['spark', { '--c1': '#fff2b3', '--c2': '#e0a92e' }],
      ['cl-leaf', { '--c1': '#5ea73a', '--c2': '#8fd16b', '--c3': '#dcf3c9', '--c4': '#2f7a1f' }],
    ];
  }
  // Summer clover & sparkles
  return [
    ['spark', { '--c1': '#fff2b3', '--c2': '#e0a92e' }],
    ['spark', { '--c1': '#ffd0de', '--c2': '#ef5f8d' }],
    ['spark', { '--c1': '#ffffff', '--c2': '#a98be6' }],
    ['heart', { '--c1': '#ef5f8d' }],
    ['cl-leaf', { '--c1': '#5ea73a', '--c2': '#8fd16b', '--c3': '#dcf3c9', '--c4': '#2f7a1f' }],
    ['cl-leaf', { '--c1': '#ec6a95', '--c2': '#ffa5c2', '--c3': '#ffe3ec', '--c4': '#b8325f' }],
  ];
}

export function startSparkles({ perShape = 4, every = 42 } = {}) {
  if (!matchMedia('(pointer: fine)').matches) return () => {};
  const shapes = seasonalShapes();
  const layer = document.createElement('div');
  layer.className = 'sparkle-layer';
  layer.setAttribute('aria-hidden', 'true');
  const pools = shapes.map(([symbol, colours]) => ({
    symbol,
    next: 0,
    items: Array.from({ length: perShape }, () => {
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('class', 'sparkle');
      for (const [k, v] of Object.entries(colours)) s.style.setProperty(k, v);
      const use = document.createElementNS(NS, 'use');
      use.setAttribute('href', `${SPRITE}#${symbol}`);
      s.append(use);
      layer.append(s);
      return s;
    }),
  }));
  document.body.append(layer);
  let lastSpawn = 0;

  const onMove = (e) => {
    if (e.pointerType !== 'mouse' || isCalm()) return;
    const now = performance.now();
    if (now - lastSpawn < every) return;
    lastSpawn = now;
    const pool = pools[Math.floor(Math.random() * pools.length)];
    const s = pool.items[pool.next];
    pool.next = (pool.next + 1) % pool.items.length;
    const size = pool.symbol === 'cl-leaf' ? 12 + Math.random() * 6 : 10 + Math.random() * 8;
    const x = e.clientX - size / 2;
    const y = e.clientY - size / 2;
    const dx = (Math.random() - 0.5) * 36;
    const dy = 12 + Math.random() * 28;
    s.style.width = `${size}px`;
    s.style.height = `${size}px`;
    s.animate([
      { opacity: 0.95, transform: `translate(${x}px, ${y}px) scale(1) rotate(0deg)` },
      { opacity: 0, transform: `translate(${x + dx}px, ${y + dy}px) scale(0.3) rotate(${dx * 5}deg)` },
    ], { duration: 780, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  return () => {
    window.removeEventListener('pointermove', onMove);
    layer.remove();
  };
}
