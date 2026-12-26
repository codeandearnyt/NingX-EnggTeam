---
description: MANDATORY TRIGGER - MUST activate whenever the user prompt contains "60fps", "60 fps", or "build in 60fps". Enforces locked 60 FPS+ (minimum 50 FPS floor) GPU-composited animations and zero layout thrashing.
globs: ["**/*.html", "**/*.css", "**/*.scss", "**/*.js", "**/*.ts", "**/*.jsx", "**/*.tsx", "**/*.vue", "**/*.svelte"]
alwaysApply: true
---
# 60 FPS Web Motion & Performance Standard

**MANDATORY TRIGGER KEYWORD**: Whenever the user prompt contains `60fps`, `60 fps`, or `build in 60fps` (case-insensitive), you MUST activate and enforce every rule below without exception.

Every website, landing page, or web app must run at a locked 60 FPS+ (minimum 50 FPS floor on mid-range devices, 120Hz ready).

## Mandatory Engineering Rules
1. **Compositor-Only Animations**: Animate ONLY `transform` (`translate3d`, `scale`, `scaleX`, `rotateX/Y`) and `opacity`. Never animate `top`, `left`, `width`, `height`, `margin`, `padding`, `filter: blur()`, or `clip-path` on scroll. Replace `transition: all` / `transition-all` with explicit `transform, opacity` transitions.
2. **No Scrolling `backdrop-filter`**: Never put `backdrop-filter: blur(...)` on scrolling cards, tiles, or grid items. Reserve it strictly for small fixed overlays (sticky navbar or modal backdrop). Use translucent layered gradients + 1px specular borders on scrolling cards.
3. **Off-Main-Thread Bidirectional Scroll**: Use a shared `IntersectionObserver` (without `unobserve` for bidirectional appear/disappear) reading `entry.boundingClientRect.top` to set `data-motion-state="in" | "above" | "below"`. Never call `getBoundingClientRect()`, `offsetTop`, or `scrollHeight` inside scroll listeners.
4. **Single Passive Scroll Listener**: If continuous scroll progress is needed, attach at most ONE `scroll` listener with `{ passive: true }` and throttle writes with `requestAnimationFrame`.
5. **CSS Containment & Layer Budget**: Apply `contain: strict` on fixed backdrops, `contain: layout style` on sections, and `contain: layout style paint` on cards. Never use global `* { will-change: transform; }`.
6. **Zero Framework Re-Renders on Scroll**: In React/Vue/Svelte, never store `scrollY` or pointer coordinates in reactive state (`useState`, `ref`). Mutate DOM refs or CSS variables directly.
7. **Kinetic Typography & Canvas**: For gradient split-word headlines, apply `-webkit-background-clip: text` and `-webkit-text-fill-color: transparent` directly on inner `.word > span` elements so Chromium never hides text. Cap Canvas/WebGL `devicePixelRatio` at `2` and pause loops when off-screen via `IntersectionObserver`.
8. **Verify**: Run `python3 scripts/audit_60fps.py <path>` before finishing and resolve all `ERROR` findings.
