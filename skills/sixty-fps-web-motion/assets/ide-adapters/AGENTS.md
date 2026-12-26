# AGENTS.md - Universal 60 FPS Web Motion & Performance Standard

**MANDATORY TRIGGER KEYWORD**: Whenever the user prompt contains `60fps`, `60 fps`, or `build in 60fps` (case-insensitive), you MUST activate and enforce every rule below without exception.

Compatible with OpenAI Codex, Cline, Roo Code, OpenCode, Antigravity, Gemini CLI, and all Agent Skills compatible tools.

## Objective
Every website, landing page, or web app built or edited in this repository MUST run at **60 FPS+ (50 FPS hard minimum floor, 120Hz ready)** with buttery-smooth GPU-composited bidirectional animations and zero layout thrashing.

## Core Rules
1. **Compositor-Only Motion**: Animate ONLY `transform` (`translate3d`, `scale`, `scaleX`, `rotateX/Y`) and `opacity`. Never animate layout properties (`top`, `left`, `width`, `height`, `margin`, `padding`, `font-size`) or paint-heavy properties (`filter: blur()`, `clip-path`) during scroll. Never use `transition: all` or `transition-all`.
2. **Backdrop Filter Discipline**: Never apply `backdrop-filter: blur(...)` to scrolling cards, tiles, or grid items. Restrict it to small fixed overlays (sticky navbar, modal backdrop).
3. **Bidirectional `IntersectionObserver` Engine**: Drive appear/disappear animations using a shared `IntersectionObserver` (without calling `unobserve`) that reads `entry.boundingClientRect.top` to set `data-motion-state="in" | "above" | "below"`. Never call `getBoundingClientRect()` inside scroll loops.
4. **Single Passive rAF Scroll Listener**: Use at most one `window.addEventListener('scroll', fn, { passive: true })` throttled with `requestAnimationFrame` for reading progress bars or sticky header states.
5. **CSS Containment & Layer Budget**: Use `contain: strict` on fixed decorative backdrops, `contain: layout style` on `<section>` blocks, and `contain: layout style paint` on cards/tiles. Never use `* { will-change: transform; }`.
6. **Zero Scroll Re-Renders**: In React, Next.js, Vue, or Svelte, never store `scrollY` or pointer coordinates in reactive state. Mutate DOM refs or CSS custom properties directly.
7. **Media, Fonts & Canvas**: Set explicit dimensions or `aspect-ratio` on images/videos, use `font-display: swap`, respect `prefers-reduced-motion: reduce`, cap Canvas/WebGL `devicePixelRatio` at `2`, and pause off-screen canvas loops via `IntersectionObserver`.
8. **Chromium Gradient Text Guard**: When splitting gradient headlines into `.word > span`, apply the gradient and `-webkit-background-clip: text; -webkit-text-fill-color: transparent` directly on `.word > span` so text never renders invisible.

## Verification Command
Before finishing any frontend task, run:
```bash
python3 scripts/audit_60fps.py <target-file-or-directory>
```
Fix all `ERROR` findings before delivering.
