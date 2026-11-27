export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
/** H28: an angle wrapped to (-PI, PI] with no loop (a NaN or infinite angle gives NaN instead of hanging the frame). */
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function weightedIndex(weights, r = Math.random) {
  const total = weights.reduce((a, b) => a + b, 0);
  let t = r() * total;
  for (let i = 0; i < weights.length; i++) { t -= weights[i]; if (t <= 0) return i; }
  return weights.length - 1;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * H45: run fn after ms, exactly once: when the timer fires (if still(), e.g. the same activity is running) or when flushOnce(list) runs first.
 * Used for rewards revealed one by one: the clear is saved at once, so a reward still waiting when the activity ends is given then, not lost.
 */
export function laterOnce(list, fn, ms, still = () => true) {
  const r = { fn, done: false };
  list.push(r);
  setTimeout(() => { if (!r.done && still()) { r.done = true; fn(); } }, ms);
  return r;
}
export function flushOnce(list) {
  for (const r of list || []) if (!r.done) { r.done = true; r.fn(); }
}
