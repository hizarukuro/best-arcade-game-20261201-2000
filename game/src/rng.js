// rng.js — a tiny seeded random number generator (mulberry32).
// The whole sea runs on one of these so a screenshot scene with a fixed seed
// always plays out the same way, frame for frame.

export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random float in [min, max). */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Random integer in [min, max]. */
export function rangeInt(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

/** -1 or 1, like a coin flip for which edge of the sea something enters from. */
export function coinSign(rng) {
  return rng() < 0.5 ? -1 : 1;
}
