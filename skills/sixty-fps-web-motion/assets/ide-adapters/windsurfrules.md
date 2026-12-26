# Windsurf Rules - 60 FPS Web Motion & Performance

**MANDATORY TRIGGER KEYWORD**: Whenever the user prompt contains `60fps`, `60 fps`, or `build in 60fps` (case-insensitive), you MUST activate and enforce every rule below without exception.

For every website, landing page, or web app in this workspace, guarantee a minimum 50-60+ FPS experience (120Hz ready):

1. Animate ONLY `transform` (`translate3d`, `scale`, `rotate`) and `opacity`. Never animate `width`, `height`, `top`, `left`, `margin`, `padding`, `filter: blur()`, or `clip-path` on scroll. Never use `transition: all` or `transition-all`.
2. Never place `backdrop-filter: blur(...)` on scrolling cards or tiles. Use it only on fixed navbars or modal backdrops.
3. Drive bidirectional appear/disappear scroll animations with `IntersectionObserver` (never unobserving, reading `entry.boundingClientRect.top` to toggle `data-motion-state="in" | "above" | "below"`). Never read `getBoundingClientRect()` inside a scroll event.
4. Limit continuous scroll tracking to a single `{ passive: true }` listener throttled via `requestAnimationFrame`.
5. Isolate rendering with `contain: strict` on fixed decorative layers, `contain: layout style` on sections, and `contain: layout style paint` on cards. Never use `* { will-change: transform; }`.
6. Never store `scrollY` or mouse coordinates in React/Vue/Svelte state; mutate DOM refs or CSS variables directly.
7. Cap Canvas/Three.js `devicePixelRatio` at `2` and pause render loops when off-screen.
8. Always run `python3 scripts/audit_60fps.py <path>` before delivering changes.
