/**
 * typography.mjs — kinetic type and number motion.
 * タイポグラフィの動かし方。文字は主役なので、動きは最小限。
 *
 * Rule: type never bounces, never rotates, never scales past 1.04. It arrives
 * by moving a few pixels and resolving its opacity — the way a title resolves
 * on a real edit. （文字は跳ねない。数ピクセル動いて、解像する）
 */

import { clamp01, mix, out, seg, stagger, into } from "./easing.mjs";

/**
 * Split an element's text into word spans, preserving spacing.
 * Done once at build time — never per frame.
 */
export function splitWords(el) {
  const text = el.textContent.trim();
  const parts = text.split(/(\s+)/);
  el.textContent = "";
  const words = [];
  for (const part of parts) {
    if (!part) continue;
    if (/^\s+$/.test(part)) {
      el.appendChild(document.createTextNode(part));
      continue;
    }
    const span = document.createElement("span");
    span.textContent = part;
    span.style.display = "inline-block";
    span.style.willChange = "transform, opacity";
    el.appendChild(span);
    words.push(span);
  }
  return words;
}

/**
 * Per-word cascade. 60ms stagger, 0.36s each, 10px travel.
 * The same rhythm is used for every text reveal in the film.
 */
export function cascade(words, t, start, opt = {}) {
  const { gap = 0.06, dur = 0.36, travel = 10 } = opt;
  words.forEach((w, i) => {
    const p = stagger(t, start, i, gap, dur);
    w.style.opacity = p.toFixed(3);
    w.style.transform = `translate3d(0,${mix(travel, 0, p).toFixed(2)}px,0)`;
  });
}

/**
 * Mask reveal: a clip-path wipe in a chosen direction.
 * Used for the big statements — the line arrives, it does not fade in.
 */
export function maskReveal(el, p, dir = "left") {
  const q = clamp01(p);
  const e = out(q);
  const inset = (1 - e) * 100;
  el.style.clipPath =
    dir === "left"
      ? `inset(0 ${inset.toFixed(2)}% 0 0)`
      : dir === "right"
        ? `inset(0 0 0 ${inset.toFixed(2)}%)`
        : dir === "up"
          ? `inset(${inset.toFixed(2)}% 0 0 0)`
          : `inset(0 0 ${inset.toFixed(2)}% 0)`;
  el.style.willChange = "clip-path";
}

/** Letter-spacing settle. Expensive; use on one line per scene at most. */
export function trackIn(el, p, from = 14, to = 4.2) {
  el.style.letterSpacing = mix(from, to, out(clamp01(p))).toFixed(2) + "px";
}

/** Opacity + small vertical resolve. The default for any non-hero element. */
export function resolve(el, p, travel = 12, axis = "y") {
  const q = out(clamp01(p));
  el.style.opacity = q.toFixed(3);
  el.style.transform =
    axis === "y"
      ? `translate3d(0,${mix(travel, 0, q).toFixed(2)}px,0)`
      : `translate3d(${mix(travel, 0, q).toFixed(2)}px,0,0)`;
}

/** Exit: leaves downward and dims. Never both at once with an entrance. */
export function dismiss(el, p, travel = 18) {
  const q = into(clamp01(p));
  el.style.opacity = (1 - q).toFixed(3);
  el.style.transform = `translate3d(0,${(q * travel).toFixed(2)}px,0)`;
}

/** Scale-settle for panels and diagrams. Max 1.04 — never a "pop". */
export function settle(el, p, from = 0.97) {
  const q = out(clamp01(p));
  el.style.opacity = q.toFixed(3);
  el.style.transform = `scale(${mix(from, 1, q).toFixed(4)})`;
}

/**
 * Number ticker. Counts to `to` over `dur`, easing out so it decelerates as it
 * lands. Used for the 12 / 24 / 7 / 8 / 30 counts.
 */
export function countUp(el, t, start, dur, to, pad = 0) {
  const p = out(seg(t, start, start + dur));
  const v = Math.round(mix(0, to, p));
  el.textContent = pad ? String(v).padStart(pad, "0") : String(v);
  return p;
}

/** A caret that blinks at a fixed rate. Deterministic — a function of t. */
export function caret(el, t, rate = 1.9) {
  el.style.opacity = Math.sin(t * rate * Math.PI) > 0 ? "1" : "0";
}

/**
 * Typewriter that reveals characters by width, not by string slicing.
 * Slicing changes layout; clipping does not. （幅で出すので行が動かない）
 */
export function typeOn(el, p) {
  const q = clamp01(p);
  el.style.clipPath = `inset(0 ${(100 - q * 100).toFixed(2)}% 0 0)`;
}
