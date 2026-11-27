/**
 * 01-awakening.mjs — 0.0 → 6.0
 * 暗闇から粒子、モノグラム、タグライン。
 *
 * Shot intent: the room is dark and something is being switched on. The
 * monogram assembles from three strokes that lock together — engineering, not
 * magic. Nothing else moves. The tagline arrives only after the mark is
 * complete, so the eye has one hero at a time.
 */

import { seg, out, into, mix, stagger, clamp01, window_ } from "../engine/easing.mjs";
import { cascade, splitWords, trackIn, maskReveal } from "../engine/typography.mjs";

export const S01 = {
  id: "01-awakening",
  start: 0.0,
  end: 6.0,

  build(root) {
    root.innerHTML = `
      <div class="s1-wrap">
        <svg class="s1-mark" viewBox="0 0 132 132" width="300" height="300">
          <rect class="s1-tile" x="1" y="1" width="130" height="130" rx="30"
                fill="none" stroke="var(--aqua-28)" stroke-width="1.5" />
          <g class="s1-n" stroke="var(--aqua)" stroke-width="7"
             stroke-linecap="butt" stroke-linejoin="miter"
             stroke-miterlimit="4" fill="none">
            <path class="s1-npath" d="M40 96 L40 36 L92 96 L92 36" />
          </g>
          <circle class="s1-dot" cx="92" cy="36" r="4.5" fill="var(--white)" />
        </svg>

        <div class="s1-word display">NingX</div>
        <div class="s1-tag eyebrow">Engineering beyond defaults</div>
        <div class="s1-rule"></div>
      </div>
    `;

    const q = (s) => root.querySelector(s);
    this.el = {
      wrap: q(".s1-wrap"),
      tile: q(".s1-tile"),
      n: q(".s1-npath"),
      dot: q(".s1-dot"),
      word: q(".s1-word"),
      tag: q(".s1-tag"),
      rule: q(".s1-rule"),
      mark: q(".s1-mark"),
    };

    // One path, one length. The N is drawn in a single pass so the joins are
    // real joins — three separate strokes leave square-cap spikes at the
    // corners that read as a rendering fault. （3本に分けると角に棘が出る）
    this.len = this.el.n.getTotalLength();
    this.el.n.style.strokeDasharray = String(this.len);
    this.el.n.style.strokeDashoffset = String(this.len);

    this.words = splitWords(this.el.word);
  },

  draw(t, local, root) {
    const e = this.el;

    // ── the room comes up（照明が上がる） ──
    // 0.05 → 1.3 : exposure from nothing to a lit stage. The ramp is short
    // because a brand film cannot spend its first second on black.
    // （最初の1秒を黒で使わない）
    const lit = out(seg(local, 0.05, 1.3));
    e.wrap.style.opacity = String(mix(0, 1, lit));

    // ── monogram assembly（モノグラムの組み立て） ──
    // The pen draws the N in one pass, 0.55 → 1.6. A single continuous stroke
    // reads as a glyph being written rather than three parts fading together.
    // （一筆で N を描く）
    const drawP = out(seg(local, 0.55, 1.6));
    e.n.style.strokeDashoffset = String(this.len * (1 - drawP));

    // Tile draws in around the mark, clockwise, just behind the strokes.
    const tileP = out(seg(local, 0.45, 1.35));
    e.tile.style.strokeDasharray = "520";
    e.tile.style.strokeDashoffset = String(520 * (1 - tileP));
    e.tile.style.opacity = String(0.25 + tileP * 0.75);

    // The terminal dot lands exactly where the pen stops, at 1.6.
    const dotP = seg(local, 1.56, 1.82);
    e.dot.style.opacity = String(dotP > 0 ? 1 : 0);
    e.dot.style.transformOrigin = "92px 36px";
    e.dot.style.transform = `scale(${mix(0.2, 1, out(dotP)).toFixed(3)})`;

    // Mark holds its position; only a 2% settle so it feels placed.
    const settle = out(seg(local, 0.55, 1.8));
    e.mark.style.transform = `scale(${mix(0.94, 1, settle).toFixed(4)})`;
    e.mark.style.filter =
      `drop-shadow(0 0 ${mix(0, 16, settle).toFixed(1)}px rgba(34,211,238,${(0.2 * settle).toFixed(3)})) ` +
      `drop-shadow(0 0 ${mix(0, 54, settle).toFixed(1)}px rgba(34,211,238,${(0.13 * settle).toFixed(3)}))`;

    // ── wordmark（ワードマーク） ──
    cascade(this.words, local, 2.02, { gap: 0.05, dur: 0.34, travel: 12 });

    // ── tagline（タグライン） ──
    const tagP = seg(local, 2.72, 3.26);
    e.tag.style.opacity = out(tagP).toFixed(3);
    trackIn(e.tag, tagP, 9, 4.2);

    // ── closing rule（締めの罫線） ──
    // A single hairline grows under the tagline and carries the cut.
    const ruleP = out(seg(local, 3.55, 4.2));
    e.rule.style.transform = `scaleX(${ruleP.toFixed(4)})`;
    e.rule.style.opacity = String(0.55 * ruleP);

    // ── hold（保持） ──
    // No self-exit: the light sweep is the handoff. A scene that dims itself
    // first leaves a dead frame for the transition to cross. （自己退出なし）
    e.wrap.style.transform = "translate3d(0,0,0)";
  },
};
