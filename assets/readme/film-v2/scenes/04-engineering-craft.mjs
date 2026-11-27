/**
 * 04-engineering-craft.mjs — 22.0 → 30.0
 * 7つのスキルと8つのルールファイルを、積層図として見せる。
 *
 * Shot intent: craft is a stack, not a list. The left column names the seven
 * skills as an index; the right side builds eight rule plates in axonometric
 * projection, one per beat, so "eight rules" is something you watch assemble
 * rather than a number you read. The camera pushes 3% — barely there.
 */

import { seg, out, into, mix, stagger, clamp01 } from "../engine/easing.mjs";
import { SKILLS, RULES } from "../data.mjs";

const W = 460;
const H = 48;
const SK = 68;
const SK2 = 32;
const PITCH = 60;
const X0 = 1030;
const Y0 = 716;

export const S04 = {
  id: "04-engineering-craft",
  start: 22.0,
  end: 30.0,

  build(root) {
    const plates = RULES.map((path, i) => {
      const y = Y0 - i * PITCH;
      const x = X0;
      const top = i === RULES.length - 1;
      // Only the top slab shows its upper surface; every slab below is
      // covered by the one above it. Drawing a top face on all eight leaves
      // a bright wedge at each left corner that reads as a tear.
      // （上面は一番上だけ。全部に描くと左角に明るい楔が出て破れに見える）
      const sideH = top ? H : PITCH;
      return `
        <g class="s4-plate" data-i="${i}">
          ${top
            ? `<polygon class="s4-top"
            points="${x},${y} ${x + SK},${y - SK2} ${x + W + SK},${y - SK2} ${x + W},${y}" />`
            : ""}
          <polygon class="s4-side"
            points="${x + W},${y} ${x + W + SK},${y - SK2} ${x + W + SK},${y - SK2 + sideH} ${x + W},${y + sideH}" />
          <rect class="s4-face" x="${x}" y="${y}" width="${W}" height="${H}" />
          <text class="s4-path" x="${x + 20}" y="${y + 33}">${path}</text>
          <circle class="s4-led" cx="${x + W - 22}" cy="${y + 27}" r="3.5" />
        </g>`;
    }).join("");

    const skills = SKILLS.map(
      (s, i) => `
        <div class="s4-skill" data-i="${i}">
          <s>${String(i + 1).padStart(2, "0")}</s>
          <b>${s.key}</b>
          <em>${s.note}</em>
        </div>`,
    ).join("");

    root.innerHTML = `
      <div class="s4-left">
        <div class="eyebrow">Engineering craft</div>
        <h2>Seven skills.<br>Eight rules.</h2>
        <div class="s4-cap mono">CRAFT · STRUCTURE · CONSISTENCY</div>
        <div class="s4-skills">${skills}</div>
      </div>

      <div class="s4-right">
        <div class="s4-rt eyebrow">rules / always loaded</div>
        <svg class="s4-iso" viewBox="0 0 1920 1080" width="1920" height="1080">
          <g class="s4-stack">${plates}</g>
        </svg>
      </div>

      <div class="s4-foot mono">8 rule files · 7 skills · one standard</div>
    `;

    const q = (s) => root.querySelector(s);
    this.el = {
      left: q(".s4-left"),
      skills: [...root.querySelectorAll(".s4-skill")],
      plates: [...root.querySelectorAll(".s4-plate")],
      stack: q(".s4-stack"),
      rt: q(".s4-rt"),
      foot: q(".s4-foot"),
      iso: q(".s4-iso"),
    };
  },

  draw(t, local) {
    const e = this.el;

    // ── head（見出し） ──
    const hp = out(seg(local, 0.2, 0.7));
    e.left.style.opacity = hp.toFixed(3);
    e.left.style.transform = `translate3d(${mix(-18, 0, hp).toFixed(2)}px,0,0)`;

    // ── skill index（スキル一覧） ──
    // 70ms apart. The number, the name, the note — three parts of one row, so
    // they resolve together and the eye reads a table, not a stream.
    e.skills.forEach((el, i) => {
      const p = out(stagger(local, 0.62, i, 0.07, 0.4));
      el.style.opacity = p.toFixed(3);
      el.style.transform = `translate3d(${mix(-10, 0, p).toFixed(2)}px,0,0)`;
      el.classList.toggle("on", local > 1.9 + i * 0.72 && local < 2.5 + i * 0.72);
    });

    // ── rule stack（ルールの積層） ──
    // Plates rise from the bottom up, 0.30s apart, starting at 0.55 so the
    // stack is already under construction on the first frame after the cut.
    // （カット直後から積み上がる）
    e.plates.forEach((g, i) => {
      const at = 0.55 + i * 0.3;
      const p = out(seg(local, at, at + 0.46));
      g.style.opacity = p.toFixed(3);
      g.style.transform = `translate3d(0,${mix(26, 0, p).toFixed(2)}px,0)`;
      g.classList.toggle("lit", p > 0.92);
    });

    // The stack tilts a touch as it completes, like a model settling.
    const tilt = out(seg(local, 1.0, 4.4));
    e.stack.style.transformOrigin = `${X0 + W / 2}px ${Y0 + H / 2}px`;
    e.stack.style.transform = `rotate(${mix(-1.6, 0, tilt).toFixed(3)}deg)`;

    const rp = out(seg(local, 0.9, 1.3));
    e.rt.style.opacity = rp.toFixed(3);
    e.rt.style.transform = `translate3d(0,${mix(-10, 0, rp).toFixed(2)}px,0)`;

    // ── foot（脚注） ──
    const fp = out(seg(local, 4.5, 5.0));
    e.foot.style.opacity = fp.toFixed(3);
    e.foot.style.letterSpacing = mix(3.4, 2.2, fp).toFixed(2) + "px";

    // ── hold（保持） ──
    // The iris closes on a full frame. No self-exit. （保持）
    e.left.style.transform = "translate3d(0,0,0)";
    e.left.style.opacity = hp.toFixed(3);
    e.stack.style.transform = "translate3d(0,0,0) rotate(0deg)";
    e.stack.style.opacity = "1";
    e.rt.style.opacity = rp.toFixed(3);
    e.foot.style.opacity = fp.toFixed(3);
  },
};
