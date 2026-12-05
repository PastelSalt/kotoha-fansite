import { t } from '../../shared/i18n.jsx';
import { mountSpinner } from './spinner.js';
import { waveText } from './text.js';
import { isCalm } from './motionPrefs.js';

const MIN_MS = 3000;
const SOFT_MS = 6000;
const CAP_MS = 10000;
const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

let spinner = null;
let factTimer = 0;

export function showLoaderArt() {
  spinner = mountSpinner(document.getElementById('loader-spinner'));
}

export function showLoaderText() {
  const loader = document.getElementById('loader');
  if (loader) {
    const label = t('a11y.loading');
    if (label !== 'a11y.loading') loader.setAttribute('aria-label', label);
  }
  const credit = document.getElementById('loader-credit');
  if (credit) {
    const creditText = t('loader.credit');
    if (creditText !== 'loader.credit') credit.textContent = creditText;
  }
  const text = document.getElementById('loader-text');
  if (!text) return;
  const loadingText = t('loader.loading');
  if (loadingText !== 'loader.loading') waveText(text, loadingText);
  const pills = t('about.pills');
  const fact = document.getElementById('loader-fact');
  clearInterval(factTimer);
  if (!Array.isArray(pills) || !pills.length || !fact) return;
  let i = Math.floor(Math.random() * pills.length);
  const show = () => {
    const p = pills[i++ % pills.length];
    fact.textContent = `${t('loader.didYouKnow')} ${p.label}: ${p.value}`;
  };
  show();
  factTimer = setInterval(show, 2800);
}

export async function waitForAssets({ tier1, tier2 }) {
  const start = performance.now();
  const elapsed = () => performance.now() - start;
  const total = tier1.length + tier2.length;
  let finished = 0;
  const run = (tasks) => Promise.allSettled(tasks.map((fn) => Promise.resolve().then(fn).finally(() => {
    finished += 1;
    spinner?.setProgress(finished / total);
  })));
  const t1 = run(tier1);
  const t2 = t1.then(() => run(tier2));
  await Promise.race([
    (async () => {
      await t1;
      await Promise.race([t2, sleep(SOFT_MS - elapsed())]);
    })(),
    sleep(CAP_MS),
  ]);
  await sleep(MIN_MS - elapsed());
  return Math.round(elapsed());
}

export async function hideLoader() {
  const loader = document.getElementById('loader');
  if (!loader) return;
  clearInterval(factTimer);
  spinner?.complete();
  const host = document.getElementById('loader-spinner');
  const calm = isCalm();
  const supportsIris = !!(window.CSS && CSS.registerProperty) && CSS.supports('mask-image', 'radial-gradient(circle, #000, #0000)');
  if (!calm && host) {
    host.classList.add('is-whoosh');
    await sleep(520);
    if (supportsIris) {
      const box = loader.getBoundingClientRect();
      const s = host.getBoundingClientRect();
      loader.style.setProperty('--iris-x', `${s.left + s.width / 2 - box.left}px`);
      loader.style.setProperty('--iris-y', `${s.top + s.height / 2 - box.top}px`);
    }
  }
  if (calm || !supportsIris) loader.classList.add('fade-out');
  loader.classList.add('is-open');
  await sleep(calm ? 320 : supportsIris ? 950 : 560);
  loader.classList.add('is-done');
  loader.setAttribute('aria-busy', 'false');
  setTimeout(() => loader.remove(), 60);
}

export function forceHideLoader() {
  clearInterval(factTimer);
  document.getElementById('loader')?.classList.add('is-done');
}
