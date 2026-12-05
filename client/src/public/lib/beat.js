export const BPM = 128;
export const BEAT = 60 / BPM;
export const beats = (n) => n * BEAT;
export const beatsMs = (n) => Math.round(n * BEAT * 1000);

export const EASE = {
  pop: 'back.out(2)',
  out: 'power3.out',
  inOut: 'power2.inOut',
  in: 'power2.in',
};
