/**
 * easing.mjs — the film's whole motion vocabulary.
 * モーションの語彙はここだけ。これ以外のイージングを使わない。
 *
 * Direction lock (Premium / calm-sharp):
 *   signature out : 1-(1-x)^5   — long decelerate, soft landing
 *   signature in  : x^3         — exits leave without lingering
 *   no overshoot anywhere. Nothing bounces. （オーバーシュート禁止）
 *
 * Every scene calls these. If a curve is not in this file, the move is wrong.
 */

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Normalise t into 0..1 across a window. The only time primitive. */
export const seg = (t, a, b) => clamp01((t - a) / (b - a));

/** Linear interpolate. Distances, opacities, scales. */
export const mix = (a, b, p) => a + (b - a) * p;

/** Signature entrance. Use for ~90% of everything that arrives. */
export const out = (x) => 1 - Math.pow(1 - x, 5);

/** Signature exit. Use for anything leaving frame. */
export const into = (x) => x * x * x;

/** Symmetric, for camera moves that both start and stop. */
export const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Slow drift with no perceptible start or stop — ambient only. */
export const sine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);

/**
 * Shutter-style fade: rises fast, holds, falls late.
 * Used for light sweeps and flashes, never for content.
 */
export const pulse = (x) => Math.sin(Math.PI * clamp01(x));

/**
 * Stagger helper: element i of n starts `gap` after the previous.
 * Returns its own 0..1 progress. （段階的な出現）
 */
export const stagger = (t, start, i, gap, dur) => seg(t, start + i * gap, start + i * gap + dur);

/**
 * A move that arrives, holds, then leaves inside one scene.
 * `in` and `out` are absolute times, `hold` is implicit between them.
 */
export function window_(t, a, b, c, d) {
  if (t < a || t > d) return 0;
  if (t < b) return out(seg(t, a, b));
  if (t > c) return 1 - into(seg(t, c, d));
  return 1;
}

/** Deterministic PRNG. Same seed, same film, every render. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 1D value noise, seeded. For drift that must not repeat. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const h = (n) => {
    const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  return mix(h(i), h(i + 1), f * f * (3 - 2 * f));
}
