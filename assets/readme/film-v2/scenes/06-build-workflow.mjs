/**
 * 06-build-workflow.mjs — 39.0 → 47.0
 * ターミナルで /build-page を打ち、右でページが組み上がる。
 *
 * Shot intent: the command and the result in the same frame, because that is
 * the actual product — you type a thing and a designed page appears. The
 * terminal is the left half of the idea, the browser the right half, and the
 * four stage pips at the bottom tie them to one pipeline.
 */

import { seg, out, into, mix, clamp01 } from "../engine/easing.mjs";
import { TERMINAL, PIPELINE } from "../data.mjs";
import { typeOn, caret } from "../engine/typography.mjs";

const T_TYPE = 0.75; // prompt starts typing
const T_TYPE_DUR = 1.15;

export const S06 = {
  id: "06-build-workflow",
  start: 39.0,
  end: 47.0,

  build(root) {
    const lines = TERMINAL.filter((l) => l.kind !== "prompt")
      .map(
        (l, i) => `
        <div class="s6-line ${l.kind}" data-i="${i}">
          <s>${l.kind === "ok" ? "✓" : "·"}</s><span>${l.text}</span>
        </div>`,
      )
      .join("");

    const pips = PIPELINE.map(
      (p, i) => `
      <div class="s6-pip" data-i="${i}">
        <b>${p.key}</b>
        <s>${p.cmd}</s>
      </div>`,
    ).join("");

    root.innerHTML = `
      <div class="s6-head">
        <div class="eyebrow">The build workflow</div>
        <h2>One command.<br>Four stages.</h2>
      </div>

      <div class="s6-term">
        <div class="s6-bar">
          <span class="s6-path mono">~/ningx</span>
          <span class="s6-title mono">zsh</span>
        </div>
        <div class="s6-body mono">
          <div class="s6-prompt">
            <s>❯</s><span class="s6-cmd">${TERMINAL[0].text}</span><i class="s6-caret"></i>
          </div>
          <div class="s6-out">${lines}</div>
        </div>
      </div>

      <div class="s6-browser">
        <div class="s6-chrome">
          <span class="s6-url mono">ningx.local/marketing</span>
        </div>
        <div class="s6-page">
          <div class="s6-nav">
            <b>NingX</b>
            <span>Work</span><span>System</span><span>Team</span>
            <em>Start</em>
          </div>
          <div class="s6-hero">
            <div class="s6-h1">Design is a<br>decision.</div>
            <div class="s6-sub">Every scale, every radius, every line of copy — chosen, not defaulted.</div>
            <div class="s6-cta">Read the system</div>
          </div>
          <div class="s6-cards">
            <div class="s6-card">
              <i><svg viewBox="0 0 24 24" width="24" height="24" fill="none"
                      stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
                <path d="M5 8h14M5 12h14M5 16h9"/>
              </svg></i><b>Tokens</b><span>one source</span>
            </div>
            <div class="s6-card">
              <i><svg viewBox="0 0 24 24" width="24" height="24" fill="none"
                      stroke="currentColor" stroke-width="1.6">
                <rect x="5" y="5" width="6" height="6" rx="1"/>
                <rect x="13" y="5" width="6" height="6" rx="1"/>
                <rect x="5" y="13" width="6" height="6" rx="1"/>
                <rect x="13" y="13" width="6" height="6" rx="1"/>
              </svg></i><b>Layout</b><span>320 → 2560</span>
            </div>
            <div class="s6-card">
              <i><svg viewBox="0 0 24 24" width="24" height="24" fill="none"
                      stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                      stroke-linejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5"/>
              </svg></i><b>Audit</b><span>30 checks</span>
            </div>
          </div>
          <div class="s6-metrics mono">
            <span>LCP <b>0.9s</b></span>
            <span>INP <b>48ms</b></span>
            <span>CLS <b>0.00</b></span>
          </div>
        </div>
      </div>

      <div class="s6-pipes">
        <span class="s6-rail"></span>
        <span class="s6-fill"></span>
        ${pips}
      </div>

      <div class="s6-foot mono">12 agents · 7 skills · 30 checks · one command</div>
    `;

    const q = (s) => root.querySelector(s);
    this.el = {
      head: q(".s6-head"),
      term: q(".s6-term"),
      cmd: q(".s6-cmd"),
      caret: q(".s6-caret"),
      out: [...root.querySelectorAll(".s6-line")],
      browser: q(".s6-browser"),
      nav: q(".s6-nav"),
      hero: q(".s6-hero"),
      h1: q(".s6-h1"),
      sub: q(".s6-sub"),
      cta: q(".s6-cta"),
      cards: [...root.querySelectorAll(".s6-card")],
      metrics: q(".s6-metrics"),
      pipes: q(".s6-pipes"),
      pips: [...root.querySelectorAll(".s6-pip")],
      fill: q(".s6-fill"),
      foot: q(".s6-foot"),
    };
    this.el.cmd.style.clipPath = "inset(0 100% 0 0)";
  },

  draw(t, local) {
    const e = this.el;

    // ── head（見出し） ──
    const hp = out(seg(local, 0.1, 0.55));
    e.head.style.opacity = hp.toFixed(3);
    e.head.style.transform = `translate3d(0,${mix(-12, 0, hp).toFixed(2)}px,0)`;

    // ── terminal（端末） ──
    const tp = out(seg(local, 0.35, 0.85));
    e.term.style.opacity = tp.toFixed(3);
    e.term.style.transform = `translate3d(${mix(-24, 0, tp).toFixed(2)}px,0,0)`;

    // Prompt types by width, so the line never reflows mid-keystroke.
    typeOn(e.cmd, seg(local, T_TYPE, T_TYPE + T_TYPE_DUR));

    // Caret is a function of t: on 0.42s, off 0.16s. No timers.
    const typing = local > T_TYPE && local < T_TYPE + T_TYPE_DUR + 0.15;
    caret(e.caret, t, 1.55);
    e.caret.style.opacity = typing ? "1" : e.caret.style.opacity;

    // ── output（出力） ──
    // Each line lands 0.28s after the last, from the data table, so the
    // transcript and the sound cue sheet cannot drift.
    e.out.forEach((el, i) => {
      const at = 2.05 + i * 0.28;
      const p = out(seg(local, at, at + 0.3));
      el.style.opacity = p.toFixed(3);
      el.style.transform = `translate3d(${mix(-8, 0, p).toFixed(2)}px,0,0)`;
    });

    // ── browser（ブラウザ） ──
    const bp = out(seg(local, 3.15, 3.7));
    e.browser.style.opacity = bp.toFixed(3);
    e.browser.style.transform = `translate3d(${mix(30, 0, bp).toFixed(2)}px,0,0) scale(${mix(
      0.975,
      1,
      bp,
    ).toFixed(4)})`;

    // ── page assembly（ページの組み上げ） ──
    // Stage 1 Direction: structure and the headline.
    const np = out(seg(local, 3.4, 3.85));
    e.nav.style.opacity = np.toFixed(3);
    e.nav.style.transform = `translate3d(0,${mix(-8, 0, np).toFixed(2)}px,0)`;

    const h1p = out(seg(local, 3.55, 4.05));
    e.h1.style.opacity = h1p.toFixed(3);
    e.h1.style.transform = `translate3d(0,${mix(14, 0, h1p).toFixed(2)}px,0)`;

    // Stage 2 Build: copy, CTA, cards.
    const sp = out(seg(local, 4.15, 4.6));
    e.sub.style.opacity = sp.toFixed(3);
    e.sub.style.transform = `translate3d(0,${mix(10, 0, sp).toFixed(2)}px,0)`;

    const cp = out(seg(local, 4.4, 4.85));
    e.cta.style.opacity = cp.toFixed(3);
    e.cta.style.transform = `translate3d(0,${mix(8, 0, cp).toFixed(2)}px,0) scale(${mix(0.97, 1, cp).toFixed(4)})`;

    e.cards.forEach((el, i) => {
      const at = 4.7 + i * 0.16;
      const p = out(seg(local, at, at + 0.38));
      el.style.opacity = p.toFixed(3);
      el.style.transform = `translate3d(0,${mix(16, 0, p).toFixed(2)}px,0)`;
    });

    // Stage 3 Audit + Stage 4 Metrics.
    const mp = out(seg(local, 6.2, 6.7));
    e.metrics.style.opacity = mp.toFixed(3);
    e.metrics.style.transform = `translate3d(0,${mix(10, 0, mp).toFixed(2)}px,0)`;

    // ── pips（工程） ──
    const pp = out(seg(local, 0.7, 1.1));
    e.pipes.style.opacity = pp.toFixed(3);

    const AT = [0.95, 3.3, 5.15, 6.25];
    let done = 0;
    e.pips.forEach((el, i) => {
      const at = AT[i];
      const p = out(seg(local, at, at + 0.4));
      done += p;
      el.classList.toggle("on", p > 0.55);
      el.style.transform = `translate3d(0,${mix(6, 0, p).toFixed(2)}px,0)`;
      el.style.opacity = String(mix(0.42, 1, p));
    });

    // One rail, one fill: the four stages share a single progress track so
    // the shot reads as a pipeline instead of four disconnected labels.
    // （4段は1本の進捗レールを共有する）
    e.fill.style.transform = `scaleY(${(done / e.pips.length).toFixed(3)})`;

    // ── foot（脚注） ──
    const fp = out(seg(local, 5.4, 5.9));
    e.foot.style.opacity = fp.toFixed(3);
    e.foot.style.letterSpacing = mix(3.4, 2.2, fp).toFixed(2) + "px";

    // ── hold（保持） ──
    // The fade-down is the handoff; the panels stay put. （保持）
    e.term.style.transform = "translate3d(0,0,0)";
    e.term.style.opacity = tp.toFixed(3);
    e.browser.style.transform = "translate3d(0,0,0) scale(1)";
    e.browser.style.opacity = bp.toFixed(3);
    e.head.style.opacity = hp.toFixed(3);
    e.pipes.style.opacity = pp.toFixed(3);
    e.foot.style.opacity = fp.toFixed(3);
  },
};
