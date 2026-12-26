---
name: sixty-fps-web-motion
description: MANDATORY KEYWORD TRIGGER - activate this skill immediately whenever the user prompt contains any of these keywords, their plurals, or derivative forms (case-insensitive) - 60fps, 60 fps, 60-fps, 60fps website, build in 60fps, jank, janky, janky scroll, layout thrashing, dropped frames, frame drops, frame drop, animation performance, scroll performance, smooth animation, smooth animations, buttery smooth animation, gpu compositing, sixty fps, fps, janky animation, layout thrash, frame rate, frame pacing, smooth scroll, smooth scrolling, buttery smooth, gpu acceleration, laggy animation, laggy scroll, choppy scroll, choppy animation, stutter, stuttering, lag, performance animation, motion performance, 60 hz, 120hz, 120 hz, will-change, compositor Engineers and optimizes websites, landing pages, portfolios, dashboards, and web apps to run at a locked 60 FPS minimum (never dipping below 50 FPS, 120Hz ready) with GPU-composited bidirectional appear and disappear animations, kinetic typography, and zero layout thrashing.
metadata:
  origin: ningx
  layer: craft
---
# Sixty FPS Web Motion

Build and optimize web interfaces that stay locked at 60 FPS or higher (never dropping below a 50 FPS floor on mid-range hardware) while delivering rich bidirectional appear/disappear animations, kinetic typography, and fluid micro-interactions.

All paths in this skill are relative to `skills/sixty-fps-web-motion/`.

## When to Use

- **Primary Keyword Trigger (Mandatory)**: Whenever the user prompt contains `60fps`, `60 fps`, or `build in 60fps` (e.g., "build in 60fps", "make this 60fps", "60fps website"), this skill MUST be activated immediately.
- Building a new website, landing page, product showcase, portfolio, or interactive web app with animations.
- Upgrading or refactoring an existing frontend that feels laggy, janky, or drops frames while scrolling.
- Adding scroll-triggered appear and disappear effects for text, images, cards, or full sections.
- Reviewing or auditing HTML, CSS, JS, React, Vue, Svelte, or Canvas code for rendering bottlenecks.

## Core Performance Budget

Every frame on a 60Hz display has **16.67 ms** total budget (and **8.33 ms** on 120Hz displays). After browser overhead, your CSS and JavaScript have roughly **10 ms** to finish work. Exceeding this causes dropped frames. The only reliable way to stay under budget during scroll and animation is to keep animation work on the **GPU compositor thread** and keep the **main thread idle**.

## Workflow

Follow these steps in order whenever creating or optimizing a web project.

### Step 1: Lock All Motion to Compositor-Only Properties

Animate ONLY properties that bypass Layout and Paint and execute directly on the GPU compositor:

- `transform` (`translate3d`, `scale`, `scaleX`, `scaleY`, `rotate`, `rotateX`, `rotateY`)
- `opacity`

Never animate layout or paint-heavy properties on scroll or hover:

- Do NOT animate `top`, `left`, `right`, `bottom`, `width`, `height`, `margin`, `padding`, `font-size`, or `border-radius` (triggers Layout + Paint every frame).
- Do NOT animate `filter: blur()` or `clip-path` during scroll transitions (forces expensive per-frame rasterization). Replace blur fades with `opacity` + `translate3d` + subtle `scale(0.96 -> 1)`.
- Do NOT apply `backdrop-filter: blur(...)` to scrolling cards, list items, or large containers. Reserve `backdrop-filter` strictly for small, fixed overlays such as a sticky top navbar or a modal backdrop, and use solid semi-opaque surfaces with subtle borders and gradients on scrolling cards instead.
- Do NOT animate large `box-shadow` spreads on hover or scroll. Instead, place a pseudo-element (`::after`) with the target shadow pre-rendered and animate only its `opacity`.

### Step 2: Drive Bidirectional Scroll Motion Off the Main Thread

For animations that appear when entering the viewport and disappear cleanly when leaving (scrolling both up and down), use `IntersectionObserver` instead of scroll event math:

- Create a single shared `IntersectionObserver` with `threshold` and `rootMargin` tuning.
- Never call `observer.unobserve(el)` on bidirectional elements. Instead, read `entry.boundingClientRect.top` (provided free by the browser with zero forced reflow) to set `data-motion-state="in" | "above" | "below"`.
- Let CSS transition between `[data-motion-state="below"]`, `[data-motion-state="in"]`, and `[data-motion-state="above"]` using `transform: translate3d(...)` and `opacity`.
- Use separate `IntersectionObserver` instances for section-level ambient background crossfades, animated number counters, and sticky step indicators.

See `references/scroll-and-motion-engine.md` and `assets/motion-engine.js` for the drop-in implementation.

### Step 3: Eliminate Layout Thrashing and Scroll-Loop Reflows

Never force synchronous layout inside scroll or animation loops:

- Never call `getBoundingClientRect()`, `offsetTop`, `offsetHeight`, `scrollHeight`, or `getComputedStyle()` inside a `scroll` listener or `requestAnimationFrame` loop.
- If a feature truly needs continuous scroll progress (such as a top reading progress bar or navbar scrolled class), register at most ONE `window.addEventListener('scroll', handler, { passive: true })`, throttle updates with a single `requestAnimationFrame` flag, and update only `transform: scaleX(...)` or toggle a class.
- For mouse-follow 3D card tilt, cache `el.getBoundingClientRect()` once on `pointerenter`, update CSS custom properties (`--rx`, `--ry`) inside `requestAnimationFrame` on `pointermove`, and reset on `pointerleave`.
- In React, Vue, or Svelte, never store `scrollY` or pointer coordinates in reactive component state (`useState`, `ref`). Mutate DOM `style.setProperty(...)` or `data-*` attributes directly via refs so scrolling triggers zero component re-renders.

See `references/frameworks-and-canvas.md` for React, Vue, Svelte, Tailwind, and Canvas/Three.js patterns.

### Step 4: Isolate Subtrees with CSS Containment and Smart Layering

Prevent a repaint in one card or background glow from invalidating the entire document:

- Apply `contain: strict` to fixed full-screen decorative backdrops (like static radial-gradient auroras).
- Apply `contain: layout style` to major page `<section>` blocks.
- Apply `contain: layout style paint` to self-contained cards, tiles, and grid items.
- Use `will-change: transform, opacity` selectively on actively animating elements (such as kinetic text spans, progress bars, and hero stages). Never apply `will-change: transform` globally (`* { will-change: transform; }`) because excessive GPU layers exhaust VRAM and tank frame rates on mobile devices.
- For ambient glows and auroras, layer static CSS `radial-gradient` divs and crossfade only their `opacity` instead of animating live blurred blobs.

See `references/rendering-pipeline.md` for layer budgeting and containment details.

### Step 5: Optimize Typography, Media, and Assets

Keep first paint and rapid scrolling free of decode or layout stalls:

- Use `font-display: swap` on web fonts and preload critical font files when self-hosted.
- Always set explicit `width` and `height` (or CSS `aspect-ratio`) on every `<img>` and `<video>` to eliminate Cumulative Layout Shift (CLS).
- Prefer modern compressed formats (`webp` or `avif`), set `decoding="async"` on below-the-fold images, and use `loading="lazy"` on off-screen media while keeping hero images eager (`fetchpriority="high"`).
- For kinetic word or line reveals, wrap words in `<span class="word"><span>...</span></span>` with `overflow: hidden` on the outer mask and animate `transform: translate3d(0, 110%, 0)` on the inner span. If using gradient clipped text (`-webkit-background-clip: text`), apply the gradient directly to the inner animated span (`.word > span`) so Chromium never renders the text invisible.
- Respect `prefers-reduced-motion: reduce` by disabling travel distances and using instant or gentle opacity transitions.

### Step 6: Verify 60 FPS Before Shipping

Never assume code is 60 FPS without verification:

1. Run the bundled static auditor against the project directory or target HTML/CSS/JS files:

```bash
python3 skills/sixty-fps-web-motion/scripts/audit_60fps.py <path-to-project-or-file>
```

2. Fix every `ERROR` (guaranteed frame-drop causes like `getBoundingClientRect()` inside scroll loops, live `filter: blur()` transitions, or layout-property animations) and review every `WARNING`.
3. Optionally include the lightweight live FPS monitor pill from `assets/motion-engine.js` during development (or toggleable in production) to verify real frame pacing at 60 FPS+ during rapid scrolling and interactions.
4. Walk through `references/audit-checklist.md` to confirm zero console errors, zero invisible gradient text, and smooth bidirectional scrolling.

## Bundled Resources

- `references/rendering-pipeline.md` - Frame budget math, GPU compositor rules, containment, and layer budgeting.
- `references/scroll-and-motion-engine.md` - Bidirectional `IntersectionObserver` engine, kinetic typography splits, and FLIP animations.
- `references/frameworks-and-canvas.md` - Zero-rerender patterns for React, Next.js, Vue, Svelte, Tailwind, Canvas 2D, and Three.js.
- `references/audit-checklist.md` - Pre-ship 60 FPS verification checklist and DevTools profiling steps.
- `assets/motion-engine.css` - Drop-in GPU-composited CSS motion library with tokens, containment, and reduced-motion support.
- `assets/motion-engine.js` - Drop-in zero-dependency JS engine with bidirectional observers, passive scroll progress, cached-rect 3D tilt, and live FPS pill.
- `assets/ide-adapters/` - Ready-to-drop rule files for Cursor, Claude Code, Windsurf, GitHub Copilot, and universal `AGENTS.md`.
- `scripts/audit_60fps.py` - Automated static performance auditor for HTML, CSS, JS, JSX, TSX, Vue, and Svelte files.

## Gotchas

- **Invisible gradient text on split words**: Applying `-webkit-background-clip: text; color: transparent` on a parent heading while wrapping child words in `inline-block` spans hides the text in Chromium. Always apply the gradient and `-webkit-text-fill-color: transparent` on the inner `.word > span` as well.
- **Unobserving breaks disappear animations**: Standard scroll-reveal snippets call `observer.unobserve(el)` after the first reveal. Omit `unobserve` when the user wants elements to animate out cleanly on scroll away and animate back in on scroll return.
- **Overusing `will-change`**: Putting `will-change: transform` on hundreds of static elements increases GPU memory usage and slows down compositing. Limit it to actively moving elements or apply it only during interaction.
- **Backdrop blur on large grids**: Stacking `backdrop-filter: blur(20px)` on 10+ visible cards forces the GPU to re-blur the backdrop on every scroll tick, dropping 60 FPS to 20-35 FPS on laptops and phones. Use opaque or translucent layered surfaces with subtle 1px specular borders instead.
