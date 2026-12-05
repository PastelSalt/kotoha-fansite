import { isCalm, onMotionChange } from './motionPrefs.js';
import { onScrollVelocity } from './scrollLife.js';

export function startMarquee(el, { speed = 36 } = {}) {
  if (!el) return () => {};
  const track = el.querySelector('.marquee__track');
  const first = track?.firstElementChild;
  if (!track || !first || !track.animate) return () => {};
  let anim = null;
  let width = 0;
  let dir = 1;
  let rate = 1;
  let visible = false;

  // Finite high iteration count avoids Chromium's InvalidStateError when pausing/playing with negative playbackRate.
  const HEADROOM = 1000;
  const TOTAL_LOOPS = HEADROOM * 2;

  const clampTime = () => {
    if (!anim) return;
    const d = anim.effect?.getTiming().duration;
    if (!d) return;
    const min = d;
    const max = (TOTAL_LOOPS - 1) * d;
    if (typeof anim.currentTime !== 'number' || anim.currentTime <= min || anim.currentTime >= max) {
      const offset = typeof anim.currentTime === 'number' ? ((anim.currentTime % d) + d) % d : 0;
      anim.currentTime = HEADROOM * d + offset;
    }
  };

  const sync = () => {
    if (!anim) return;
    try {
      if (visible && !isCalm()) {
        if (anim.playState !== 'running') {
          clampTime();
          anim.play();
        }
      } else if (anim.playState === 'running') {
        clampTime();
        anim.pause();
      }
    } catch { /* ignore Web Animations edge state */ }
  };

  const build = () => {
    const w = first.getBoundingClientRect().width;
    if (!w || w === width) return;
    const d = anim?.effect?.getTiming().duration;
    const progress = anim && typeof anim.currentTime === 'number' && d ? (((anim.currentTime % d) + d) % d) / d : 0;
    anim?.cancel();
    width = w;
    const duration = (w / speed) * 1000;
    anim = track.animate(
      [{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(${-w}px, 0, 0)` }],
      { duration, iterations: TOTAL_LOOPS },
    );
    anim.currentTime = (HEADROOM + progress) * duration;
    anim.playbackRate = rate;
    sync();
  };

  const unsubVel = onScrollVelocity((v) => {
    if (!anim || !visible || isCalm()) return;
    clampTime();
    if (Math.abs(v) > 0.05) dir = v > 0 ? 1 : -1;
    const next = dir * (1 + Math.min(7, Math.abs(v) * 2.4));
    try {
      if (Math.abs(next - rate) > Math.max(0.02, Math.abs(rate) * 0.03)) {
        rate = next;
        anim.updatePlaybackRate(rate);
      } else if (v === 0 && rate !== dir) {
        rate = dir;
        anim.updatePlaybackRate(rate);
      }
    } catch { /* ignore */ }
  });

  const ro = new ResizeObserver(build);
  ro.observe(first);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
  io.observe(el);
  const unsubMotion = onMotionChange((mode) => {
    if (mode === 'calm') { anim?.cancel(); anim = null; width = 0; }
    else build();
  });

  return () => {
    ro.disconnect();
    io.disconnect();
    unsubVel();
    unsubMotion();
    anim?.cancel();
  };
}
