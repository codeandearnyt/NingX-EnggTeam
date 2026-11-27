/**
 * particles.mjs — procedural dust, drawn analytically.
 * 粒子は毎フレーム計算し直す。状態を積み上げない。
 *
 * Nothing here accumulates. A particle's position at time t is a closed-form
 * function of t and its own seed, so seeking backwards renders the same frame
 * as playing forwards. （状態を持たないのでシークが壊れない）
 */

import { rng, noise1, mix, clamp01 } from "./easing.mjs";

const TAU = Math.PI * 2;

export class Dust {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {number} count
   * @param {{seed?:number, color?:string, spread?:number, size?:[number,number]}} opt
   */
  constructor(canvas, count, opt = {}) {
    this.c = canvas;
    this.ctx = canvas.getContext("2d");
    this.count = count;
    this.color = opt.color || "169,216,248";
    this.spread = opt.spread ?? 1;
    this.size = opt.size || [0.6, 2.1];

    const r = rng(opt.seed ?? 20260101);
    this.p = [];
    for (let i = 0; i < count; i++) {
      this.p.push({
        x: r(),
        y: r(),
        z: 0.25 + r() * 0.75, // depth: drives size, speed and alpha
        ph: r() * TAU,
        sp: 0.05 + r() * 0.16,
        amp: 6 + r() * 34,
        tw: 0.4 + r() * 2.2, // twinkle rate
        to: r() * TAU,
      });
    }
  }

  /** Resize the backing store. Called once after the DPR is known. */
  resize(w, h, dpr) {
    this.c.width = Math.round(w * dpr);
    this.c.height = Math.round(h * dpr);
    this.c.style.width = w + "px";
    this.c.style.height = h + "px";
    this.w = w;
    this.h = h;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * @param {number} t   absolute film time
   * @param {number} a   master alpha 0..1 (scene in/out)
   * @param {number} drift  extra vertical travel, px per second
   */
  draw(t, a = 1, drift = 0) {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    if (a <= 0.001) return;

    for (const q of this.p) {
      const d = q.z;
      // Analytic drift: no integration, no state.
      const y =
        ((q.y + (t * q.sp * 0.035 + drift * d * 0.00002)) % 1.2) - 0.1;
      const x =
        (q.x + Math.sin(t * q.sp + q.ph) * (q.amp / w) * this.spread) % 1;
      const tw = 0.55 + 0.45 * Math.sin(t * q.tw + q.to);
      const alpha = a * tw * (0.16 + d * 0.62);
      const rad = mix(this.size[0], this.size[1], d);

      ctx.beginPath();
      ctx.fillStyle = `rgba(${this.color},${alpha.toFixed(3)})`;
      ctx.arc(x * w, y * h, rad, 0, TAU);
      ctx.fill();

      // Near particles get a soft halo so the field has depth, not just dots.
      if (d > 0.82) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(${this.color},${(alpha * 0.14).toFixed(3)})`;
        ctx.arc(x * w, y * h, rad * 5.5, 0, TAU);
        ctx.fill();
      }
    }
  }
}

/**
 * A single travelling light shaft. Cheap fake volumetrics: a rotated linear
 * gradient with a soft falloff, drifting slowly. No shader needed.
 */
export function shaft(ctx, t, opt) {
  const {
    x = 0.3,
    w = 220,
    h = 1400,
    angle = -18,
    alpha = 0.05,
    speed = 0.04,
    color = "34,211,238",
  } = opt || {};
  const px = x * ctx.canvas.width + Math.sin(t * speed * TAU) * 90;
  ctx.save();
  ctx.translate(px, -120);
  ctx.rotate((angle * Math.PI) / 180);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `rgba(${color},0)`);
  g.addColorStop(0.35, `rgba(${color},${alpha})`);
  g.addColorStop(0.7, `rgba(${color},${alpha * 0.5})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;

  // The beam is painted as strips with a sine falloff, because a single
  // fillRect leaves a hard edge that reads as a seam in the wall.
  // （矩形一枚だと縁が硬くて壁の継ぎ目に見える）
  const N = 28;
  const sw = w / N;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N;
    ctx.globalAlpha = Math.sin(Math.PI * u) ** 1.7;
    ctx.fillRect(-w / 2 + i * sw, 0, sw + 1, h);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/**
 * Exponential fade curve for anything that must decay naturally.
 * Used by the gate's pass/fail flashes and the end-card bloom.
 */
export const decay = (dt, k = 3.2) => (dt <= 0 ? 0 : Math.exp(-dt * k));

/** Normalised flicker for a light that is not quite steady. */
export const flicker = (t, seed = 0) => mix(0.86, 1, noise1(t * 2.4, seed));
