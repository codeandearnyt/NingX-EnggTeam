/**
 * player.mjs — mounts the film and exposes one function: seek(t).
 * フィルムを組み立て、seek(t) だけを公開する。
 *
 * The page is inert without seek(). There is no rAF loop during capture, no
 * CSS animation, no Date.now() inside the frame. Every pixel at time t is
 * produced by the same call, so a re-render months from now is identical.
 * （キャプチャ中はループを回さない。t の純関数）
 */

import { SCENES, DUR, sceneAt } from "./timeline.mjs";
import { camera, pose } from "./engine/camera.mjs";
import { clamp01, mix } from "./engine/easing.mjs";
import { plate, grid } from "./engine/lighting.mjs";
import { Dust, shaft } from "./engine/particles.mjs";
import { TRANSITIONS, TRANSITION_DUR } from "./engine/transitions.mjs";

import { S01 } from "./scenes/01-awakening.mjs";
import { S02 } from "./scenes/02-team.mjs";
import { S03 } from "./scenes/03-design-intelligence.mjs";
import { S04 } from "./scenes/04-engineering-craft.mjs";
import { S05 } from "./scenes/05-quality-gate.mjs";
import { S06 } from "./scenes/06-build-workflow.mjs";
import { S07 } from "./scenes/07-brand-signature.mjs";

const MODULES = [S01, S02, S03, S04, S05, S06, S07];

/**
 * Per-scene lighting. One rig, seven exposures — this is what makes a cut feel
 * like the same room rather than a different video. （照明は共通、露出だけ違う）
 */
const LOOK = {
  "01-awakening": { intensity: 0.62, horizon: 0.5, keyX: 0.34, fillX: 0.72, dust: 1.0, shaft: 1 },
  "02-team": { intensity: 1.0, horizon: 0.54, keyX: 0.22, fillX: 0.84, dust: 0.62, shaft: 0.4 },
  "03-design-intelligence": { intensity: 0.86, horizon: 0.56, keyX: 0.16, fillX: 0.9, dust: 0.34, shaft: 0.25 },
  "04-engineering-craft": { intensity: 0.78, horizon: 0.52, keyX: 0.7, fillX: 0.2, dust: 0.3, shaft: 0.3 },
  "05-quality-gate": { intensity: 0.66, horizon: 0.5, keyX: 0.5, fillX: 0.5, dust: 0.22, shaft: 0 },
  "06-build-workflow": { intensity: 0.94, horizon: 0.55, keyX: 0.25, fillX: 0.8, dust: 0.3, shaft: 0.35 },
  "07-brand-signature": { intensity: 0.58, horizon: 0.46, keyX: 0.5, fillX: 0.5, dust: 0.7, shaft: 0.6, warmth: 1 },
};

const $ = (id) => document.getElementById(id);

/** Seeded noise tile. Four of them, cycled per frame. */
function grainTiles(n = 4, size = 512) {
  const tiles = [];
  for (let k = 0; k < n; k++) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(size, size);
    const d = img.data;
    let s = (0x9e3779b9 * (k + 1)) >>> 0;
    for (let i = 0; i < size * size; i++) {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      const v = 128 + ((s & 255) - 128) * 0.62;
      d[i * 4] = v;
      d[i * 4 + 1] = v;
      d[i * 4 + 2] = v;
      d[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    tiles.push(c);
  }
  return tiles;
}

export async function mount() {
  const film = $("film");
  const stage = $("stage");
  const overlay = $("overlay");
  const bg = $("bg");
  const dustC = $("dust");
  const grainC = $("grain");

  const W = 1920;
  const H = 1080;

  // ── scenes（シーン） ──
  const nodes = [];
  for (let i = 0; i < MODULES.length; i++) {
    const mod = MODULES[i];
    const el = document.createElement("div");
    el.className = "scene";
    el.dataset.id = mod.id;
    stage.appendChild(el);
    mod.build(el);
    nodes.push({ mod, el });
  }

  // ── canvases（キャンバス） ──
  for (const c of [bg, dustC]) {
    c.width = W;
    c.height = H;
    c.style.width = W + "px";
    c.style.height = H + "px";
  }
  const bgx = bg.getContext("2d");
  const dust = new Dust(dustC, 170, { seed: 0x4e696e67, color: "169,216,248" });
  dust.resize(W, H, 1);

  const tiles = grainTiles(4, 512);
  grainC.width = 512;
  grainC.height = 512;
  grainC.style.width = W + "px";
  grainC.style.height = H + "px";
  const gx = grainC.getContext("2d");

  const params = new URLSearchParams(location.search);
  const still = params.get("t");

  // ── the frame function（フレーム関数） ──
  function seek(tIn) {
    const t = Math.max(0, Math.min(DUR, tIn));
    const sc = sceneAt(t);

    // Boundary handoff, if we are inside one.
    let boundary = null;
    for (const s of SCENES) {
      if (Math.abs(t - s.start) < TRANSITION_DUR / 2 && s.start > 0) {
        boundary = s;
        break;
      }
    }
    const tp = boundary
      ? clamp01((t - (boundary.start - TRANSITION_DUR / 2)) / TRANSITION_DUR)
      : 0;
    const fn = boundary ? TRANSITIONS[boundary.transitionIn] : null;
    const tr = fn ? fn(tp) : null;

    const idx = SCENES.indexOf(sc);
    // Which two scenes the handoff is between. Before the boundary the active
    // scene is the outgoing one; after it, the incoming one. Assuming "idx - 1"
    // rendered the scene *before* the outgoing one at full opacity, which is
    // how a retired end-card kept ghosting into the next cut.
    // （境界の前後で出る側と入る側が入れ替わる）
    const inIdx = boundary ? (t < boundary.start ? idx + 1 : idx) : -1;
    const outIdx = boundary ? (t < boundary.start ? idx : idx - 1) : -1;
    const live = new Set([idx, inIdx, outIdx].filter((i) => i >= 0 && i < SCENES.length));

    // ── visibility + camera（表示とカメラ） ──
    nodes.forEach((n, i) => {
      const isLive = live.has(i);
      let o = i === idx ? 1 : 0;

      if (tr) {
        o = 0;
        if (i === inIdx) o = tr.inOpacity ?? 1;
        if (i === outIdx) o = tr.outOpacity ?? 1;
      }

      n.el.classList.toggle("on", isLive);
      n.el.style.opacity = o.toFixed(4);

      if (isLive) {
        const s = SCENES[i];
        const p = clamp01((t - s.start) / (s.end - s.start));
        const cam = camera(s.camera, p, t);
        n.el.style.transform = pose(cam);
      }
    });

    // ── draw the visible scene(s)（可視シーンの描画） ──
    // Each scene's clock starts `lead` seconds before its cut (see timeline.mjs)
    // so the handoff lands on a composed frame. The cue sheet is shifted by the
    // same number, so sound still lands on the picture. （プリロール）
    const drawOne = (i) => {
      const s = SCENES[i];
      const span = s.end - s.start;
      const local = Math.max(0, Math.min(span, t - s.start + (s.lead || 0)));
      nodes[i].mod.draw(t, local, nodes[i].el);
    };
    for (const i of live) drawOne(i);

    // ── background plate（背景） ──
    const look = LOOK[sc.id] || LOOK["05-quality-gate"];
    plate(bgx, t, look);
    if (sc.id === "04-engineering-craft") {
      grid(bgx, t, { cell: 64, alpha: 0.045, drift: 0 });
    }
    if (look.shaft > 0) {
      shaft(bgx, t, {
        x: 0.18,
        w: 260,
        h: 1500,
        angle: -16,
        alpha: 0.035 * look.shaft,
        speed: 0.03,
      });
    }

    // ── dust（粒子） ──
    // Scene 1 ramps its field up from nothing; everything else holds a level.
    let da = look.dust;
    if (sc.id === "01-awakening") {
      da = mix(0, 1, clamp01((t - 0.2) / 2.2)) * look.dust;
    }
    dust.draw(t, da, 0);

    // ── grain（粒子ノイズ） ──
    const gi = Math.floor(t * 60) % tiles.length;
    gx.clearRect(0, 0, 512, 512);
    gx.globalCompositeOperation = "source-over";
    gx.drawImage(tiles[gi], 0, 0);
    grainC.style.opacity = "0.05";

    // ── transition overlay（繋ぎ） ──
    if (tr && tr.overlay) {
      const o = tr.overlay;
      overlay.style.opacity = String(o.opacity ?? 1);
      overlay.style.background = o.background ?? "transparent";
      overlay.style.transform = o.transform ?? "none";
      overlay.style.clipPath = o.clipPath ?? "none";
      overlay.style.maskImage = o.maskImage ?? "none";
      overlay.style.webkitMaskImage = o.webkitMaskImage ?? "none";
      overlay.style.boxShadow = o.boxShadow ?? "none";
    } else {
      overlay.style.opacity = "0";
      overlay.style.background = "transparent";
      overlay.style.transform = "none";
      overlay.style.clipPath = "none";
      overlay.style.maskImage = "none";
      overlay.style.webkitMaskImage = "none";
      overlay.style.boxShadow = "none";
    }

    // Whip-down moves the whole stage, so the cut has weight.
    stage.style.transform = tr && tr.stageY ? `translate3d(0,${tr.stageY.toFixed(2)}px,0)` : "none";
  }

  window.seek = seek;
  window.__DUR = DUR;
  window.__SCENES = SCENES;

  // Fonts first, then the first frame. No FOUT can land mid-render.
  if (document.fonts && document.fonts.ready) await document.fonts.ready;

  if (still !== null) {
    seek(parseFloat(still) || 0);
  } else if (params.get("render") === "1") {
    seek(0);
  } else {
    const start = performance.now();
    const tick = (now) => {
      seek(((now - start) / 1000) % DUR);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  window.__ready = true;
}

mount().catch((err) => {
  document.body.innerHTML =
    '<pre style="color:#fb7185;font:13px monospace;padding:40px">' +
    String(err && err.stack ? err.stack : err) +
    "</pre>";
  window.__error = String(err && err.message ? err.message : err);
  window.__stack = String(err && err.stack ? err.stack : "");
});
