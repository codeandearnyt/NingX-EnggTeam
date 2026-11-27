/**
 * 07-brand-signature.mjs — 47.0 → 55.0
 * 暗闇に戻り、モノグラム、2行の声明、署名。
 *
 * Shot intent: the film exhales. After eight seconds of a locked grid, the
 * frame goes quiet — one mark, two lines, one name. Nothing is centred by
 * accident: the mark sits above the statement, the statement sits above the
 * signature, and the GitHub chip is the only interactive-looking object.
 */

import { seg, out, into, mix, clamp01 } from "../engine/easing.mjs";
import { maskReveal } from "../engine/typography.mjs";
import { BRAND } from "../data.mjs";
import { GITHUB_PATH } from "../../github.mjs";

export const S07 = {
  id: "07-brand-signature",
  start: 47.0,
  end: 55.0,

  build(root) {
    root.innerHTML = `
      <div class="s7-wrap">
        <svg class="s7-mark" viewBox="0 0 132 132" width="220" height="220">
          <rect class="s7-tile" x="1" y="1" width="130" height="130" rx="30"
                fill="none" stroke="var(--aqua-28)" stroke-width="1.5" />
          <g class="s7-n" stroke="var(--aqua)" stroke-width="7"
             stroke-linecap="butt" stroke-linejoin="miter"
             stroke-miterlimit="4" fill="none">
            <path class="s7-npath" d="M40 96 L40 36 L92 96 L92 36" />
          </g>
          <circle class="s7-dot" cx="92" cy="36" r="4.5" fill="var(--white)" />
        </svg>

        <div class="s7-name">NingX-EnggTeam</div>

        <div class="s7-line l1">BUILD WITH INTENTION.</div>
        <div class="s7-line l2">SHIP WITH CONFIDENCE.</div>

        <div class="s7-rule"></div>

        <div class="s7-by mono">Made by ${BRAND.author}</div>

        <div class="s7-gh">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="${GITHUB_PATH}" fill="currentColor" />
          </svg>
          <span>${BRAND.repo}</span>
        </div>
      </div>
    `;

    const q = (s) => root.querySelector(s);
    this.el = {
      wrap: q(".s7-wrap"),
      mark: q(".s7-mark"),
      tile: q(".s7-tile"),
      n: q(".s7-npath"),
      dot: q(".s7-dot"),
      name: q(".s7-name"),
      line1: q(".s7-line.l1"),
      line2: q(".s7-line.l2"),
      rule: q(".s7-rule"),
      by: q(".s7-by"),
      gh: q(".s7-gh"),
    };

    // Same single-pass draw as the opener — one path, real joins.
    // （01 と同じ一筆描き）
    this.len = this.el.n.getTotalLength();
    this.el.n.style.strokeDasharray = String(this.len);
    this.el.n.style.strokeDashoffset = String(this.len);
  },

  draw(t, local) {
    const e = this.el;

    // ── mark（マーク） ──
    // Same assembly as the opening, faster. A film that opens and closes on
    // the identical gesture reads as authored.
    const drawP = out(seg(local, 0.5, 1.5));
    e.n.style.strokeDashoffset = String(this.len * (1 - drawP));

    const tp = out(seg(local, 0.42, 1.15));
    e.tile.style.strokeDasharray = "520";
    e.tile.style.strokeDashoffset = String(520 * (1 - tp));
    e.tile.style.opacity = String(0.3 + tp * 0.7);

    const dp = seg(local, 1.46, 1.7);
    e.dot.style.opacity = dp > 0 ? "1" : "0";
    e.dot.style.transformOrigin = "92px 36px";
    e.dot.style.transform = `scale(${mix(0.2, 1, out(dp)).toFixed(3)})`;

    const ms = out(seg(local, 0.45, 1.6));
    e.mark.style.transform = `scale(${mix(0.94, 1, ms).toFixed(4)})`;
    e.mark.style.filter =
      `drop-shadow(0 0 ${mix(0, 14, ms).toFixed(1)}px rgba(34,211,238,${(0.2 * ms).toFixed(3)})) ` +
      `drop-shadow(0 0 ${mix(0, 46, ms).toFixed(1)}px rgba(34,211,238,${(0.12 * ms).toFixed(3)}))`;

    // ── name（名前） ──
    const np = out(seg(local, 1.55, 2.05));
    e.name.style.opacity = np.toFixed(3);
    e.name.style.transform = `translate3d(0,${mix(12, 0, np).toFixed(2)}px,0)`;
    e.name.style.letterSpacing = mix(5, -2.6, np).toFixed(2) + "px";

    // ── statements（声明） ──
    // Mask reveal, not a fade: the line is uncovered left to right at a
    // constant rate, which reads as authority rather than atmosphere.
    maskReveal(e.line1, seg(local, 2.3, 3.0), "left");
    maskReveal(e.line2, seg(local, 2.75, 3.45), "left");

    // ── rule（罫線） ──
    const rp = out(seg(local, 3.5, 4.1));
    e.rule.style.transform = `scaleX(${rp.toFixed(4)})`;
    e.rule.style.opacity = String(0.4 * rp);

    // ── signature（署名） ──
    const bp = out(seg(local, 3.72, 4.2));
    e.by.style.opacity = bp.toFixed(3);
    e.by.style.transform = `translate3d(0,${mix(8, 0, bp).toFixed(2)}px,0)`;

    const gp = out(seg(local, 4.25, 4.8));
    e.gh.style.opacity = gp.toFixed(3);
    e.gh.style.transform = `translate3d(0,${mix(10, 0, gp).toFixed(2)}px,0) scale(${mix(
      0.97,
      1,
      gp,
    ).toFixed(4)})`;

    // ── exit（暗転） ──
    // The only full fade in the film. It ends where it started: black.
    const ex = into(seg(local, 7.35, 8.0));
    e.wrap.style.opacity = String(1 - ex);
    e.wrap.style.transform = `scale(${(1 - 0.012 * ex).toFixed(4)})`;
  },
};
