# GitHub Copilot Instructions - 60 FPS Web Motion Standard

**MANDATORY TRIGGER KEYWORD**: Whenever the user prompt contains `60fps`, `60 fps`, or `build in 60fps` (case-insensitive), you MUST activate and enforce every rule below without exception.

All frontend code (HTML, CSS, JS, TypeScript, React, Next.js, Vue, Svelte, Tailwind, Canvas) must target a locked **60 FPS+** frame rate (never dropping below 50 FPS):

- **GPU Compositor Only**: Animate strictly `transform` (`translate3d`, `scale`, `scaleX`, `rotate`) and `opacity`. Never animate layout properties (`top`, `left`, `width`, `height`, `margin`, `padding`) or paint-heavy properties (`filter: blur()`, `clip-path`) during scroll or hover. Avoid `transition: all` / `transition-all`.
- **No Scrolling `backdrop-filter`**: Restrict `backdrop-filter` to small fixed overlays (navbar, modal backdrop). Style scrolling glass cards with translucent gradients and 1px specular borders.
- **Off-Main-Thread Scroll Engine**: Use `IntersectionObserver` (without `unobserve` for bidirectional appear/disappear animations) to set `data-motion-state="in" | "above" | "below"`. Never call `getBoundingClientRect()` inside scroll handlers.
- **Passive rAF Scroll**: Use at most one `{ passive: true }` scroll listener throttled with `requestAnimationFrame`.
- **Containment**: Apply `contain: strict` on fixed backdrops, `contain: layout style` on sections, and `contain: layout style paint` on cards.
- **Zero Scroll Re-Renders**: Mutate DOM refs / CSS variables instead of updating framework state on scroll or pointermove.
- **Verify**: Run `python3 scripts/audit_60fps.py <path>` and fix any `ERROR` findings.
