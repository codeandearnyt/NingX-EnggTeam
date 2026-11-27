/**
 * 03-design-intelligence.mjs — 14.0 → 22.0
 * 24のUIタイプと、その実例が切り替わる。
 *
 * Shot intent: the catalogue is the product, so the film shows compositions,
 * not a list of words. One specimen panel morphs through four genuinely
 * different layout systems — swiss grid, editorial, bento, layered dark —
 * while all twenty-four names stay on screen and the active one tracks.
 * The camera drifts laterally so the grid feels like a dolly past a wall.
 */

import { seg, out, into, mix, clamp01, inOut } from "../engine/easing.mjs";
import { UI_TYPES } from "../data.mjs";

const SPECS = [
  { key: "05-swiss-grid", cls: "a" },
  { key: "06-editorial-typographic", cls: "b" },
  { key: "10-bento-grid", cls: "c" },
  { key: "12-layered-dark", cls: "d" },
];

export const S03 = {
  id: "03-design-intelligence",
  start: 14.0,
  end: 22.0,

  build(root) {
    const names = UI_TYPES.map(
      (n, i) => `<div class="s3-name" data-i="${i}"><s>${String(i + 1).padStart(2, "0")}</s>${n.replace(
        /^\d\d-/,
        "",
      )}</div>`,
    ).join("");

    root.innerHTML = `
      <div class="s3-head">
        <div class="eyebrow">Design intelligence</div>
        <h2>Twenty-four types.<br>Every one named.</h2>
      </div>

      <div class="s3-spec">
        <div class="s3-panel a">
          <div class="a-rule r1"></div><div class="a-rule r2"></div>
          <div class="a-num">24</div>
          <div class="a-cap mono">one system · one scale</div>
          <div class="a-bar b1"></div><div class="a-bar b2"></div><div class="a-bar b3"></div>
        </div>

        <div class="s3-panel b">
          <div class="b-kicker mono">editorial</div>
          <div class="b-head">Design is<br>a decision.</div>
          <div class="b-col">
            <i></i><i></i><i></i><i></i><i></i>
          </div>
          <div class="b-col c2">
            <i></i><i></i><i></i>
          </div>
        </div>

        <div class="s3-panel c">
          <div class="c-t t1">
            <div class="c-dots">${Array.from({ length: 12 }, () => "<i></i>").join("")}</div>
            <b>12</b><span>agents</span>
          </div>
          <div class="c-t t2"><b>24</b><span>types</span></div>
          <div class="c-t t3"><b>7</b><span>skills</span></div>
          <div class="c-t t4"><b>8</b><span>rules</span></div>
          <div class="c-t t5"><b>30</b><span>checks</span></div>
        </div>

        <div class="s3-panel d">
          <div class="d-l l1"></div>
          <div class="d-l l2"></div>
          <div class="d-l l3">
            <b>layered dark</b><span>depth without noise</span>
          </div>
        </div>
      </div>

      <div class="s3-list">${names}</div>
      <div class="s3-count mono">24 / 24</div>
    `;

    const q = (s) => root.querySelector(s);
    this.el = {
      head: q(".s3-head"),
      panels: [...root.querySelectorAll(".s3-panel")],
      names: [...root.querySelectorAll(".s3-name")],
      count: q(".s3-count"),
      spec: q(".s3-spec"),
    };
  },

  draw(t, local) {
    const e = this.el;

    // ── head（見出し） ──
    const hp = out(seg(local, 0.35, 0.85));
    e.head.style.opacity = hp.toFixed(3);
    e.head.style.transform = `translate3d(0,${mix(-16, 0, hp).toFixed(2)}px,0)`;

    // Four compositions, 1.85s each — the cycle spans the whole scene, so the
    // specimen is never absent at the cut. A cross-cut, not a dissolve: each
    // panel is fully opaque for most of its slot, so the change reads as an
    // edit. （4枚で場面全体を覆う）
    // ── specimen cycle（作例の切り替え） ──
    const SLOT = 1.85;
    const at = 0.62;
    e.panels.forEach((p, i) => {
      const a = at + i * SLOT;
      const b = a + SLOT;
      let o = 0;
      let sc = 1;
      if (local >= a - 0.12 && local < b + 0.12) {
        const inP = out(seg(local, a - 0.12, a + 0.22));
        const outP = into(seg(local, b - 0.12, b + 0.12));
        o = inP * (1 - outP);
        sc = mix(0.985, 1, inP) * mix(1, 1.015, outP);
      }
      p.style.opacity = o.toFixed(3);
      p.style.transform = `scale(${sc.toFixed(4)})`;
    });

    // ── names（名前リスト） ──
    // All 24 resolve in a 2-column cascade over 0.9s, then the active row
    // lights as its specimen appears.
    const active = Math.min(3, Math.max(0, Math.floor((local - at) / SLOT)));
    e.names.forEach((n, i) => {
      const p = out(seg(local, 0.7 + i * 0.028, 0.95 + i * 0.028));
      n.style.opacity = (0.22 + 0.78 * p).toFixed(3);

      const spec = SPECS[active];
      const on = spec && UI_TYPES[i] === spec.key;
      n.style.color = on ? "var(--aqua)" : "var(--white-64)";
      n.style.transform = `translate3d(${on ? 6 : 0}px,0,0)`;
      const s = n.querySelector("s");
      s.style.color = on ? "var(--aqua)" : "var(--white-40)";
    });

    // ── counter（カウンタ） ──
    // Ticks 01 → 24 across the cycle, then holds at 24 / 24.
    const cp = seg(local, 0.9, 7.4);
    const shown = Math.max(1, Math.round(mix(1, 24, inOut(cp))));
    e.count.textContent = `${String(shown).padStart(2, "0")} / 24`;
    e.count.style.opacity = out(seg(local, 0.9, 1.3)).toFixed(3);

    // ── hold（保持） ──
    // No self-exit. The handoff is a hard cut into the craft diagram, so the
    // composition must still be full at the boundary — a scene that empties
    // itself first turns a cut into a fade. （退出はしない）
    const drift = -18 * clamp01(local / 8);
    e.spec.style.transform = `translate3d(${drift.toFixed(1)}px,0,0)`;
  },
};
