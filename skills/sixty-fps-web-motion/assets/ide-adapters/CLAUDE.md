# 60 FPS Web Motion & Performance Rules (Claude Code)

**MANDATORY TRIGGER KEYWORD**: Whenever the user prompt contains `60fps`, `60 fps`, or `build in 60fps` (case-insensitive), you MUST activate and enforce every rule below without exception.

Whenever creating, animating, or optimizing any frontend (HTML, CSS, JS, React, Next.js, Vue, Svelte, Tailwind, Canvas, Three.js), enforce a locked **60 FPS+ target (50 FPS hard floor, 120Hz ready)**:

- **Compositor-only motion**: Animate exclusively `transform` (`translate3d`, `scale`, `scaleX`, `rotate`) and `opacity`. Never animate layout properties (`top`, `left`, `width`, `height`, `margin`, `padding`) or paint-heavy properties (`filter: blur()`, `clip-path`, `box-shadow` spread) on scroll. Avoid `transition: all` / `transition-all`.
- **Zero `backdrop-filter` on scrolling cards**: Only allow `backdrop-filter` on fixed navbar or modal backdrops. Use layered gradients + crisp 1px borders for glass cards.
- **Bidirectional `IntersectionObserver` scroll engine**: Drive appear and disappear transitions via one shared `IntersectionObserver` (do not `unobserve` bidirectional elements) setting `data-motion-state="in" | "above" | "below"` from `entry.boundingClientRect.top`. Never call `getBoundingClientRect()` inside scroll loops.
- **At most 1 passive rAF scroll listener**: Any continuous progress bar or sticky nav check must use `{ passive: true }` and a `requestAnimationFrame` guard.
- **Containment & media**: Use `contain: strict` on fixed aurora backdrops, `contain: layout style` on sections, and `contain: layout style paint` on cards. Set explicit `width`/`height` or `aspect-ratio` on images, `font-display: swap` on fonts, and respect `prefers-reduced-motion: reduce`.
- **Zero scroll re-renders**: In React/Vue/Svelte, update refs or CSS custom properties instead of calling `setState` on scroll/pointermove. Cap Canvas/Three.js `dpr` at `2` and pause when off-screen.
- **Verify**: Run `python3 scripts/audit_60fps.py <target>` and fix every `ERROR` before completing the task.
