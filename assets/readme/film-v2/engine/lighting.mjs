/**
 * lighting.mjs — the film's key light.
 * 照明。一つの光源を全シーンで共有する。
 *
 * Every scene is lit by the same rig: one cool key from upper-left, one aqua
 * fill from lower-right, and a very slow moving bloom. Because the rig is
 * shared, cuts feel like the same room, not seven different videos.
 * （同じ照明を全シーンで使うので、カットしても同じ空間に見える）
 */

import { mix, sine, clamp01, noise1 } from "./easing.mjs";

const TAU = Math.PI * 2;

/**
 * Paint the base plate: ink, a deep-blue horizon, and two soft lights.
 * Drawn on the scene's own canvas so each scene can differ in intensity
 * without touching the CSS.
 */
export function plate(ctx, t, opt = {}) {
  // Dot access, not destructuring: Chrome returns undefined for `{width}` off a
  // canvas element in this build, and a NaN reaches createLinearGradient.
  // （このビルドでは分割代入で width が取れない）
  const w = ctx.canvas.width || 1920;
  const h = ctx.canvas.height || 1080;
  const {
    intensity = 1,
    horizon = 0.52,
    keyX = 0.22,
    fillX = 0.82,
    warmth = 0,
  } = opt;

  ctx.clearRect(0, 0, w, h);

  // ── base（下地） ──
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#050e18");
  base.addColorStop(horizon, "#071523");
  base.addColorStop(1, "#04101a");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // ── key light（キーライト） ──
  // Breathes at 0.05Hz. Slow enough to be felt, not seen.
  const kb = 1 + Math.sin(t * 0.31) * 0.06;
  const kx = w * keyX + Math.sin(t * 0.13) * w * 0.02;
  const ky = h * 0.34 + Math.cos(t * 0.11) * h * 0.02;
  const kr = w * 0.46 * kb;
  const key = ctx.createRadialGradient(kx, ky, 0, kx, ky, kr);
  key.addColorStop(0, `rgba(90,167,233,${0.15 * intensity})`);
  key.addColorStop(0.45, `rgba(34,211,238,${0.05 * intensity})`);
  key.addColorStop(1, "rgba(34,211,238,0)");
  ctx.fillStyle = key;
  ctx.fillRect(0, 0, w, h);

  // ── fill light（フィル） ──
  const fx = w * fillX + Math.cos(t * 0.09) * w * 0.015;
  const fy = h * 0.78;
  const fill = ctx.createRadialGradient(fx, fy, 0, fx, fy, w * 0.38);
  fill.addColorStop(0, `rgba(169,216,248,${0.075 * intensity})`);
  fill.addColorStop(1, "rgba(169,216,248,0)");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);

  // ── optional warmth ──
  // Only the end card uses it, to keep the signature from feeling cold.
  if (warmth > 0) {
    const wx = w * 0.5;
    const wy = h * 0.62;
    const warm = ctx.createRadialGradient(wx, wy, 0, wx, wy, w * 0.5);
    warm.addColorStop(0, `rgba(34,211,238,${0.1 * warmth})`);
    warm.addColorStop(1, "rgba(34,211,238,0)");
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);
  }
}

/**
 * A soft bloom sprite used when something must look lit rather than drawn.
 * Returns nothing — it paints. Called by the monogram and the gate.
 */
export function bloom(ctx, x, y, r, color = "34,211,238", a = 0.35) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${a})`);
  g.addColorStop(0.4, `rgba(${color},${a * 0.32})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/**
 * Technical grid. Two scales, fading with distance from centre, so the
 * background reads as a drawing surface without becoming wallpaper.
 */
export function grid(ctx, t, opt = {}) {
  // Dot access, not destructuring: Chrome returns undefined for `{width}` off a
  // canvas element in this build, and a NaN reaches createLinearGradient.
  // （このビルドでは分割代入で width が取れない）
  const w = ctx.canvas.width || 1920;
  const h = ctx.canvas.height || 1080;
  const { cell = 64, alpha = 0.05, drift = 0 } = opt;

  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(169,216,248,${alpha})`;

  const ox = (t * drift) % cell;
  for (let x = -cell + ox; x < w + cell; x += cell) {
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, 0);
    ctx.lineTo(Math.round(x) + 0.5, h);
    ctx.stroke();
  }
  for (let y = 0; y < h + cell; y += cell) {
    ctx.beginPath();
    ctx.moveTo(0, Math.round(y) + 0.5);
    ctx.lineTo(w, Math.round(y) + 0.5);
    ctx.stroke();
  }

  // Vignette the grid so the centre stays readable.
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.15, w / 2, h * 0.5, h * 0.95);
  g.addColorStop(0, "rgba(6,17,28,0)");
  g.addColorStop(1, "rgba(6,17,28,0.92)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Film grain. Seeded by frame index so it never repeats and never drifts.
 * Cheap: 1px noise into a small canvas, scaled up with smoothing off.
 */
export function grain(ctx, t, w, h, strength = 1) {
  const n = 220;
  const img = ctx.createImageData(n, n);
  const d = img.data;
  const base = Math.floor(t * 60);
  for (let i = 0; i < n * n; i++) {
    // Hash, not random: identical for identical t.
    let s = (i * 2654435761 + base * 40503) >>> 0;
    s ^= s >>> 13;
    s = Math.imul(s, 1274126177) >>> 0;
    const v = 128 + ((s >>> 24) - 128) * 0.5;
    d[i * 4] = v;
    d[i * 4 + 1] = v;
    d[i * 4 + 2] = v;
    d[i * 4 + 3] = 255 * strength;
  }
  ctx.putImageData(img, 0, 0);
}

/** Master lighting envelope: how bright the room is at time t. */
export function exposure(t, a = 0, b = 6, floor = 0.28) {
  return mix(floor, 1, sine(clamp01((t - a) / (b - a))));
}

export { noise1 };
