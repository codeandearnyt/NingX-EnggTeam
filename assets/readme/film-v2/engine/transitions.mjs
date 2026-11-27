/**
 * transitions.mjs — how shots connect.
 * シーンの繋ぎ。全シーンで同じものは使わない。
 *
 * Direction rule: a transition is a physical event, never a dissolve between
 * two equal frames. Each of the seven scenes hands off with a different
 * mechanism, so the film has an edit rather than a slideshow.
 * （トランジションは物理的な出来事。単なるフェードではない）
 *
 * Every function returns {opacity, transform, clip, extra} for the outgoing
 * and incoming scene at a given 0..1 progress.
 */

import { clamp01, mix, out, into, pulse } from "./easing.mjs";

/**
 * light-sweep — a bright band travels across the frame and carries the cut.
 * Used 01 → 02.
 */
export function lightSweep(p) {
  const q = clamp01(p);
  const edge = mix(-0.25, 1.25, q);
  return {
    // A soft vertical band, 34% wide, crossing left to right.
    overlay: {
      // The band is light, not paint: a narrow core with aqua falloff. Blowing
      // it to opaque white made the cut read as a wipe. （白飛びを抑える）
      opacity: Math.sin(Math.PI * q) * 0.72,
      background:
        `linear-gradient(90deg,` +
        `rgba(34,211,238,0) ${((edge - 0.34) * 100).toFixed(1)}%,` +
        `rgba(34,211,238,0.16) ${(edge * 100).toFixed(1)}%,` +
        `rgba(169,216,248,0.52) ${((edge + 0.02) * 100).toFixed(1)}%,` +
        `rgba(34,211,238,0.16) ${((edge + 0.06) * 100).toFixed(1)}%,` +
        `rgba(34,211,238,0) ${((edge + 0.4) * 100).toFixed(1)}%)`,
    },
    outOpacity: 1 - out(clamp01(q * 1.6)),
    inOpacity: out(clamp01((q - 0.35) * 1.8)),
  };
}

/**
 * curtain-up — the frame is pushed upward by a rising panel edge.
 * Used 02 → 03. Reads as a page being lifted.
 */
export function curtainUp(p) {
  const q = clamp01(p);
  // The panel rises from below, fills the frame at the midpoint (hiding the
  // scene swap), then keeps going and clears the top. A 1080-tall panel
  // travelling 1080 → −1080 covers the whole frame exactly at q = 0.5.
  // The lift is compressed into the back 60% so the frame is open again
  // before the handoff is over. （中央で覆い、後半で素早く抜ける）
  const y =
    q < 0.5
      ? mix(1080, 0, into(q * 2))
      : mix(0, -1080, out(clamp01((q - 0.5) * 2.2)));
  return {
    overlay: {
      opacity: 1,
      transform: `translate3d(0,${y.toFixed(1)}px,0)`,
      background: "linear-gradient(180deg,#0d2740 0%,#06111c 100%)",
      // A lit leading edge: the panel reads as a moving object, not a slab.
      // （上端に光の縁）
      borderTop: "1px solid rgba(169,216,248,0.5)",
      boxShadow: "inset 0 1px 0 rgba(169,216,248,0.22), 0 -22px 60px rgba(34,211,238,0.10)",
    },
    outOpacity: q < 0.5 ? 1 : 0,
    inOpacity: q < 0.5 ? 0 : 1,
  };
}

/**
 * match-cut — the outgoing hero element and the incoming hero element occupy
 * the same optical position. No overlay at all: the cut itself is the edit.
 * Used 03 → 04. The grid's last frame and the diagram's first frame are
 * deliberately composed to line up.
 */
export function matchCut(p) {
  const q = clamp01(p);
  // A hard cut, not a dip to black. Two scenes fading through nothing is a
  // dissolve wearing a hat; the edit IS the handoff. （完全なカット）
  return {
    overlay: { opacity: 0 },
    outOpacity: q < 0.5 ? 1 : 0,
    inOpacity: q < 0.5 ? 0 : 1,
  };
}

/**
 * iris — a circular aperture closes on the hero, then opens on the next scene.
 * Used 04 → 05, into the gate. The one "wow" of the film.
 */
export function iris(p) {
  const q = clamp01(p);
  // Close to a small hole by 45%, hold, then open.
  const r = q < 0.5 ? mix(120, 6, out(q * 2)) : mix(6, 120, out((q - 0.5) * 2));
  const px = (r * 9).toFixed(1);
  return {
    overlay: {
      opacity: 1,
      background: "#030b13",
      // Mask only. A clipPath here would keep the disc while the mask removes
      // it, and the two cancel out — the panel must cover everything OUTSIDE
      // the aperture. （クリップとマスクは併用しない）
      webkitMaskImage: `radial-gradient(circle ${px}px at 50% 50%, transparent 98.5%, #000 100%)`,
      maskImage: `radial-gradient(circle ${px}px at 50% 50%, transparent 98.5%, #000 100%)`,
    },
    // The aperture hides the swap: one scene at a time, changed while the
    // hole is small. （穴が小さいうちに入れ替える）
    outOpacity: q < 0.5 ? 1 : 0,
    inOpacity: q < 0.5 ? 0 : 1,
  };
}

/**
 * whip-down — the whole frame is yanked down and snaps back, as if the camera
 * followed a falling element. Used 05 → 06, into the terminal.
 */
export function whipDown(p) {
  const q = clamp01(p);
  // Down, then back: the return leg must be the inverse of the fall, or the
  // new scene never arrives. （戻りは行きの逆）
  const e = q < 0.5 ? into(q * 2) : 1 - out((q - 0.5) * 2);
  const y = mix(0, 1180, e);
  return {
    overlay: {
      opacity: 0.85 * pulse(q),
      background:
        "linear-gradient(180deg, rgba(34,211,238,0.14) 0%, rgba(6,17,28,0) 40%, rgba(6,17,28,0) 60%, rgba(34,211,238,0.1) 100%)",
    },
    stageY: y,
    // At the bottom of the whip the frame is empty, so that is where the
    // scenes change. （振り切った瞬間に入れ替え）
    outOpacity: q < 0.5 ? 1 : 0,
    inOpacity: q < 0.5 ? 0 : 1,
  };
}

/**
 * fade-down — the only true fade in the film, reserved for entering the
 * signature. Everything else is a physical move, so this one lands as quiet.
 * Used 06 → 07.
 */
export function fadeDown(p) {
  const q = clamp01(p);
  return {
    overlay: { opacity: 0 },
    // Cross through black, not through each other: the two scenes never share
    // the frame. （黒を挟む）
    outOpacity: 1 - clamp01(q * 2),
    inOpacity: clamp01((q - 0.5) * 2),
  };
}

export const TRANSITIONS = {
  "light-sweep": lightSweep,
  "curtain-up": curtainUp,
  "match-cut": matchCut,
  iris,
  "whip-down": whipDown,
  "fade-down": fadeDown,
  black: () => ({ overlay: { opacity: 0 }, outOpacity: 1, inOpacity: 0 }),
};

/**
 * How long a handoff lasts. Long enough to read as an event, short enough to
 * never delay the next idea. （繋ぎは 0.6 秒）
 */
export const TRANSITION_DUR = 0.62;

/** Progress through the handoff centred on a scene boundary. */
export function transitionAt(t, boundary) {
  const half = TRANSITION_DUR / 2;
  return {
    p: clamp01((t - (boundary - half)) / TRANSITION_DUR),
    active: Math.abs(t - boundary) < half,
  };
}
