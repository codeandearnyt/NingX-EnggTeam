/**
 * 02-team.mjs — 6.0 → 14.0
 * 12の役割が順に点灯し、ハブと同期する。
 *
 * Shot intent: this is an org chart that is alive. The camera starts tight on
 * the hub and pulls back as the ring fills, so the viewer discovers the scale
 * at the same moment the last role lights. Individual activation timing is the
 * whole idea — a simultaneous fade would read as a diagram, not a team.
 */

import { seg, out, into, mix, stagger, clamp01 } from "../engine/easing.mjs";
import { ROLES } from "../data.mjs";

const CX = 1030;
const CY = 548;
const R_A = 300;
const R_B = 430;
const NODE_W = 246;
const NODE_H = 58;
const HUB_R = 120;
/**
 * Distance from a node's centre to its own box edge along the spoke angle.
 * A box is not a circle, so the stop point has to be solved per angle —
 * subtracting a fixed radius leaves spokes hanging in empty space.
 * （箱は円ではないので、角度ごとに縁までの距離を出す）
 */
const edgeAt = (a) => {
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const dx = c > 1e-6 ? NODE_W / 2 / c : Infinity;
  const dy = s > 1e-6 ? NODE_H / 2 / s : Infinity;
  return Math.min(dx, dy) + 4;
};

/** Twelve nodes on a rosette: alternate radius, 30° apart, first at top. */
const NODES = ROLES.map((r, i) => {
  const a = ((-90 + i * 30) * Math.PI) / 180;
  const rad = i % 2 === 0 ? R_A : R_B;
  return {
    ...r,
    i,
    a,
    rad,
    x: CX + Math.cos(a) * rad,
    y: CY + Math.sin(a) * rad,
  };
});

export const S02 = {
  id: "02-team",
  start: 6.0,
  end: 14.0,

  build(root) {
    const lines = NODES.map(
      (n) =>
        `<line x1="${(CX + Math.cos(n.a) * HUB_R).toFixed(1)}" y1="${(
          CY + Math.sin(n.a) * HUB_R
        ).toFixed(1)}" x2="${(CX + Math.cos(n.a) * (n.rad - edgeAt(n.a))).toFixed(1)}" y2="${(
          CY + Math.sin(n.a) * (n.rad - edgeAt(n.a))
        ).toFixed(1)}" stroke="var(--aqua-28)" stroke-width="1.2" />`,
    ).join("");

    root.innerHTML = `
      <div class="s2-ring">
        <svg class="s2-lines" viewBox="0 0 1920 1080" width="1920" height="1080">
          <circle cx="${CX}" cy="${CY}" r="${R_A}" fill="none"
                  stroke="var(--white-06)" stroke-width="1" stroke-dasharray="3 9" />
          <circle cx="${CX}" cy="${CY}" r="${R_B}" fill="none"
                  stroke="var(--white-06)" stroke-width="1" stroke-dasharray="3 9" />
          ${lines}
        </svg>

        <div class="s2-hub">
          <div class="s2-num">12</div>
          <div class="s2-lab">roles</div>
        </div>

        <div class="s2-nodes"></div>
      </div>

      <div class="s2-head">
        <div class="eyebrow">The engineering team</div>
        <h2>Twelve roles.<br>One standard.</h2>
      </div>

      <div class="s2-foot mono">12 SPECIALIZED ENGINEERING ROLES</div>
    `;

    const q = (s) => root.querySelector(s);
    const host = q(".s2-nodes");

    host.innerHTML = NODES.map(
      (n) => `
      <div class="s2-node" data-i="${n.i}" style="
        left:${n.x.toFixed(1)}px;top:${n.y.toFixed(1)}px;
        width:${NODE_W}px;height:${NODE_H}px;margin:${-NODE_H / 2}px 0 0 ${-NODE_W / 2}px;">
        <i class="s2-led"></i>
        <b>${n.key}</b>
        <span>${n.scope}</span>
      </div>`,
    ).join("");

    this.el = {
      lines: [...root.querySelectorAll(".s2-lines line")],
      nodes: [...host.children],
      hub: q(".s2-hub"),
      num: q(".s2-num"),
      head: q(".s2-head"),
      foot: q(".s2-foot"),
      svg: q(".s2-lines"),
      ring: q(".s2-ring"),
    };
    this.pulse = [];
  },

  draw(t, local) {
    const e = this.el;

    // ── hub（中心） ──
    // Lands at 0.55 with a hard settle; it is the anchor for everything else.
    const hubP = out(seg(local, 0.5, 0.95));
    e.hub.style.opacity = hubP.toFixed(3);
    e.hub.style.transform = `scale(${mix(0.82, 1, hubP).toFixed(4)})`;

    // ── nodes（ノード） ──
    // 12 nodes, 0.235s apart starting at 1.0. The last one lands at 3.6,
    // which leaves 0.8s of stillness before coordination begins.
    e.nodes.forEach((el, i) => {
      const at = 1.0 + i * 0.235;
      const p = out(seg(local, at, at + 0.42));
      el.style.opacity = p.toFixed(3);
      el.style.transform = `translate3d(${mix(-14, 0, p).toFixed(2)}px,0,0) scale(${mix(
        0.96,
        1,
        p,
      ).toFixed(4)})`;

      // The LED is the only thing that is "on" — a status light, not a glow.
      const led = el.querySelector(".s2-led");
      const on = seg(local, at + 0.18, at + 0.4);
      led.style.opacity = String(mix(0.2, 1, on));
      led.style.boxShadow = on > 0.5 ? "0 0 10px rgba(52,211,153,0.9)" : "none";
      led.style.background = on > 0.5 ? "var(--pass)" : "var(--white-40)";
    });

    // ── connectors（接続線） ──
    // Drawn with the node they belong to, 60% of the node's travel.
    e.lines.forEach((ln, i) => {
      const at = 1.0 + i * 0.235;
      const p = out(seg(local, at - 0.12, at + 0.3));
      ln.style.opacity = String(0.78 * p);
      ln.style.stroke = p > 0.7 ? "var(--aqua-28)" : "var(--white-06)";
    });

    // ── coordination（同期） ──
    // From 4.1 the hub emits a pulse down each spoke, 70ms apart. This is the
    // only motion in the scene after the ring is full, so it reads as a
    // system doing something, not as decoration.
    if (!this.dots) {
      this.dots = NODES.map((n) => {
        const d = document.createElement("div");
        d.className = "s2-dot";
        d.style.cssText = `left:${(CX + Math.cos(n.a) * HUB_R).toFixed(1)}px;top:${(
          CY + Math.sin(n.a) * HUB_R
        ).toFixed(1)}px;`;
        this.el.ring.appendChild(d);
        return d;
      });
    }
    NODES.forEach((n, i) => {
      const at = 4.15 + i * 0.07;
      const p = seg(local, at, at + 0.62);
      const d = this.dots[i];
      if (p <= 0 || p >= 1) {
        d.style.opacity = "0";
        return;
      }
      const dist = n.rad - edgeAt(n.a) - HUB_R;
      d.style.opacity = String(Math.sin(Math.PI * p) * 0.95);
      d.style.transform = `translate3d(${(Math.cos(n.a) * dist * p).toFixed(1)}px,${(
        Math.sin(n.a) * dist * p
      ).toFixed(1)}px,0)`;
    });

    // ── copy（コピー） ──
    const headP = out(seg(local, 0.85, 1.35));
    e.head.style.opacity = headP.toFixed(3);
    e.head.style.transform = `translate3d(0,${mix(-18, 0, headP).toFixed(2)}px,0)`;

    const footP = out(seg(local, 6.1, 6.7));
    e.foot.style.opacity = footP.toFixed(3);
    e.foot.style.letterSpacing = mix(7, 5.2, footP).toFixed(2) + "px";

    // ── hold（保持） ──
    // The curtain lifts; the ring stays whole until it does. （保持）
    this.el.ring.style.transform = "scale(1)";
    this.el.ring.style.opacity = "1";
  },
};
