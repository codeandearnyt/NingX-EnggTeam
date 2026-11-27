/**
 * camera.mjs — cinematic camera language.
 * カメラの動き。シーンごとに一つの型だけ使う。
 *
 * The camera is one transform on #stage. Each scene names a pose in the
 * timeline and this module turns that name into numbers. No scene hand-rolls
 * a transform, which is what keeps the moves feeling like one operator shot
 * them. （全シーン同じカメラ関数を通す）
 *
 * Poses are deliberately small: a brand film that zooms 40% reads as a
 * slideshow. 2–6% over eight seconds reads as a real lens.
 */

import { inOut, out, mix, seg, sine } from "./easing.mjs";

/** Scale is the only thing that should ever be large. Keep under 1.08. */
const POSES = {
  // Opens from black and creeps in. The only shot allowed to start tight.
  "push-in": (p) => ({ x: 0, y: 0, scale: mix(1.0, 1.045, out(p)) }),

  // Reveals the network: starts tight on the hub, pulls back to show the ring.
  "pull-back": (p) => ({ x: 0, y: 0, scale: mix(1.055, 1.0, out(p)) }),

  // Design catalogue drifts sideways so the grid feels like a dolly, not a pan.
  "lateral-drift": (p) => ({ x: mix(38, -38, inOut(p)), y: mix(6, -6, inOut(p)), scale: 1.012 }),

  // Craft: a slow, almost imperceptible push. Holds the diagram still.
  "slow-push": (p) => ({ x: 0, y: mix(10, -10, inOut(p)), scale: mix(1.0, 1.03, inOut(p)) }),

  // Gate: locked. A camera move here would undercut the point.
  locked: () => ({ x: 0, y: 0, scale: 1.0 }),

  // Signature: settle, then a last 2% push on the monogram.
  hold: (p) => ({ x: 0, y: 0, scale: mix(1.0, 1.022, sine(p)) }),
};

/**
 * @param {string} pose  name from the timeline
 * @param {number} p     0..1 progress through the scene
 * @param {number} t     absolute time, for ambient drift
 * @returns {{x:number,y:number,scale:number}}
 */
export function camera(pose, p, t) {
  const fn = POSES[pose] || POSES.locked;
  const c = fn(p);
  // A hand-held breath at 0.06Hz. Small enough to feel alive, not shaky.
  // （三脚ではなく、手で持っている程度の揺れ）
  c.x += Math.sin(t * 0.37) * 0.9;
  c.y += Math.cos(t * 0.29) * 0.7;
  return c;
}

/**
 * Parallax offset for a layer at depth `z` (0 = far, 1 = near).
 * Near layers move more against the camera, which is what creates the 2.5D
 * read without any real 3D. （奥行きによる視差）
 */
export function parallax(cam, z, t) {
  const k = (z - 0.5) * 2; // -1 .. 1
  return {
    x: -cam.x * k * 0.55 + Math.sin(t * 0.21 + z * 4) * 1.6 * z,
    y: -cam.y * k * 0.55 + Math.cos(t * 0.17 + z * 3) * 1.2 * z,
    scale: 1 + (cam.scale - 1) * (1 + k * 0.22),
  };
}

/** Compose a transform string once so every scene emits identical CSS. */
export function pose({ x, y, scale }) {
  return `translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,0) scale(${scale.toFixed(5)})`;
}

/**
 * Focus transition: blur + opacity as a function of distance from a focal
 * plane. Used once per scene at most, when attention must move.
 */
export function focus(dist, strength = 1) {
  const d = Math.min(1, Math.abs(dist));
  return {
    blur: (d * 7 * strength).toFixed(2) + "px",
    opacity: (1 - d * 0.55 * strength).toFixed(3),
  };
}
