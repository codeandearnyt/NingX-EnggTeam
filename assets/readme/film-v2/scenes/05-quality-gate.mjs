/**
 * 05-quality-gate.mjs — 30.0 → 39.0
 * 30個のチェックが順に走り、1つ落ちて、直って、SHIP になる。
 *
 * Shot intent: this is the scene that has to feel mechanical. No camera move,
 * no drift, no bloom — a locked frame with thirty discrete state changes. The
 * one deliberate failure is the point of the scene: the gate catches it,
 * blocks the ship, and only clears when it re-runs. A gate that has never
 * failed anything is decoration.
 */

import { seg, out, into, mix, clamp01 } from "../engine/easing.mjs";
import { GATE, GATE_COUNT } from "../data.mjs";

/** Flat run order, so a single index drives both timing and state. */
const FLAT = [];
GATE.forEach((g, gi) =>
  g.checks.forEach((id) => FLAT.push({ id, gi, cat: g.label })),
);

/** C3 is the one that fails first. Everything else passes on the first run. */
const FAIL_IDX = FLAT.findIndex((c) => c.id === "C3");

const T_FIRST = 1.05;
const T_STEP = 0.152;
const T_FAIL_AT = T_FIRST + FAIL_IDX * T_STEP;
const T_RECHECK = 5.92;
const T_VERDICT = 6.55;

export const S05 = {
  id: "05-quality-gate",
  start: 30.0,
  end: 39.0,

  build(root) {
    const cols = GATE.map(
      (g, gi) => `
      <div class="s5-col" data-g="${gi}">
        <div class="s5-ch">
          <b>${g.label}</b><s>${g.checks.length}</s>
        </div>
        ${g.checks
          .map(
            (id) => `
          <div class="s5-chk" data-id="${id}">
            <i class="s5-box"></i>
            <span class="s5-id">${id}</span>
            <em class="s5-st"></em>
          </div>`,
          )
          .join("")}
      </div>`,
    ).join("");

    root.innerHTML = `
      <div class="s5-head">
        <div class="eyebrow">The quality gate</div>
        <h2>Quality is enforced.<br>Not assumed.</h2>
      </div>

      <div class="s5-grid">${cols}</div>

      <div class="s5-spec mono">WCAG 2.2 AA · CORE WEB VITALS · 320 → 1440</div>

      <div class="s5-verdict">
        <div class="s5-vl">
          <div class="s5-vk mono">GATE · 8 CATEGORIES · ${GATE_COUNT} CHECKS</div>
          <div class="s5-vn"><b class="s5-pass">00</b><s>/ ${GATE_COUNT}</s></div>
        </div>
        <div class="s5-vstate mono">RUNNING</div>
        <div class="s5-stamp"><b>SHIP</b><s>0 FAIL</s></div>
      </div>
    `;

    const q = (s) => root.querySelector(s);
    this.el = {
      head: q(".s5-head"),
      cols: [...root.querySelectorAll(".s5-col")],
      chks: [...root.querySelectorAll(".s5-chk")],
      spec: q(".s5-spec"),
      verdict: q(".s5-verdict"),
      pass: q(".s5-pass"),
      state: q(".s5-vstate"),
      stamp: q(".s5-stamp"),
      grid: q(".s5-grid"),
    };
  },

  draw(t, local) {
    const e = this.el;

    // ── head（見出し） ──
    const hp = out(seg(local, 0.15, 0.6));
    e.head.style.opacity = hp.toFixed(3);
    e.head.style.transform = `translate3d(0,${mix(-14, 0, hp).toFixed(2)}px,0)`;

    // ── columns（列） ──
    e.cols.forEach((c, i) => {
      const p = out(seg(local, 0.4 + i * 0.05, 0.75 + i * 0.05));
      c.style.opacity = p.toFixed(3);
      c.style.transform = `translate3d(0,${mix(12, 0, p).toFixed(2)}px,0)`;
    });

    // ── checks（チェック） ──
    let passed = 0;
    e.chks.forEach((el, i) => {
      const at = T_FIRST + i * T_STEP;
      const isFail = i === FAIL_IDX;

      let state = "idle";
      if (local >= at) state = "pass";

      // The failure lands, holds for a beat, and stays red until the recheck.
      if (isFail) {
        if (local >= at && local < T_RECHECK) state = "fail";
        if (local >= T_RECHECK + 0.1) state = "pass";
      }

      if (state === "pass") passed++;

      // Pop: 0 → 1.06 → 1 over 0.26s, only at the moment of change.
      const popT = state === "pass" && isFail ? T_RECHECK + 0.1 : at;
      const pop = local >= popT ? Math.sin(Math.PI * clamp01((local - popT) / 0.26)) : 0;

      el.dataset.s = state;
      el.style.opacity = local >= at - 0.06 ? "1" : "0.42";
      el.style.transform = `scale(${(1 + pop * 0.055).toFixed(4)})`;
      const st = el.querySelector(".s5-st");
      st.textContent = state === "pass" ? "PASS" : state === "fail" ? "FAIL" : "";
    });

    // ── annotation（注記） ──
    // One spec line, not three pills. A row of bordered chips reads as buttons
    // and pulls the eye off the gate. （仕様は一行で）
    const spc = out(seg(local, 3.15, 3.6));
    e.spec.style.opacity = (spc * 0.8).toFixed(3);
    e.spec.style.transform = `translate3d(0,${mix(8, 0, spc).toFixed(2)}px,0)`;

    // ── verdict（判定） ──
    const vp = out(seg(local, 0.55, 1.0));
    e.verdict.style.opacity = vp.toFixed(3);
    e.verdict.style.transform = `translate3d(0,${mix(14, 0, vp).toFixed(2)}px,0)`;

    const blocked = local >= T_FAIL_AT && local < T_RECHECK + 0.1;
    const cleared = local >= T_VERDICT;

    e.pass.textContent = String(passed).padStart(2, "0");
    e.pass.style.color = blocked ? "var(--fail)" : "var(--white)";
    e.state.textContent = cleared
      ? "SHIP · 0 FAIL"
      : blocked
        ? "1 FAIL · BLOCKED"
        : "RUNNING";
    e.state.style.color = cleared
      ? "var(--pass)"
      : blocked
        ? "var(--fail)"
        : "var(--white-64)";

    // Stamp lands with weight: 1.24 → 1, no bounce.
    const sp = out(seg(local, T_VERDICT, T_VERDICT + 0.34));
    e.stamp.style.opacity = sp.toFixed(3);
    e.stamp.style.transform = `scale(${mix(1.22, 1, sp).toFixed(4)}) rotate(${mix(-5, -2.5, sp).toFixed(2)}deg)`;

    // ── hold（保持） ──
    // The whip pulls the frame down; the gate stays locked until it does. （保持）
    e.grid.style.transform = "translate3d(0,0,0)";
    e.grid.style.opacity = "1";
    e.verdict.style.opacity = vp.toFixed(3);
    e.head.style.opacity = hp.toFixed(3);
  },
};
