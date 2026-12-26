# Bidirectional Scroll & Kinetic Motion Engine

## 1. Bidirectional Appear & Disappear via `IntersectionObserver`

Classic scroll-animation libraries either poll `window.scrollY` + `getBoundingClientRect()` on every scroll tick (causing layout thrashing) or call `observer.unobserve(el)` after the first reveal (preventing disappear effects).

The 60 FPS bidirectional pattern:

1. Attach `data-motion="fade-up" | "scale" | "slide-left" | "slide-right" | "clip-words"` to any element.
2. Observe all `[data-motion]` elements with ONE shared `IntersectionObserver` (`threshold: [0, 0.08]`, `rootMargin: "-4% 0px -6% 0px"`).
3. **Never unobserve.** Inside the callback:
   - If `entry.isIntersecting` -> set `el.dataset.motionState = "in"`.
   - Else if `entry.boundingClientRect.top < 0` -> set `el.dataset.motionState = "above"` (element scrolled past top).
   - Else -> set `el.dataset.motionState = "below"` (element is below viewport).
4. CSS drives the smooth entry AND exit using pure GPU `transform` + `opacity`:
   - `below` -> shifted down (`translate3d(0, 32px, 0)`), `opacity: 0`
   - `in` -> resting (`translate3d(0, 0, 0)`), `opacity: 1`
   - `above` -> shifted slightly up (`translate3d(0, -24px, 0)`), `opacity: 0`

Why this runs at 60-120 FPS:
- `IntersectionObserver` runs asynchronously off the main scroll thread.
- `entry.boundingClientRect` is pre-computed by the browser during intersection calculation, causing **zero** forced synchronous layout.
- CSS transitions execute entirely on the GPU compositor.

## 2. Kinetic Typography (Word & Line Mask Reveals)

Split headline words once at page init into masked inline-block spans:

```html
<span class="word"><span style="--wi:0">Pro</span></span>
<span class="word"><span style="--wi:1">further.</span></span>
```

```css
.word {
  display: inline-block;
  overflow: hidden;
  vertical-align: bottom;
  padding-bottom: 0.08em;
  margin-bottom: -0.08em;
}
.word > span {
  display: inline-block;
  transform: translate3d(0, 112%, 0) rotateX(-18deg);
  opacity: 0;
  transition: transform 0.72s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.55s ease;
  transition-delay: calc(var(--wi, 0) * 42ms);
  will-change: transform, opacity;
}
[data-motion-state="in"] .word > span {
  transform: translate3d(0, 0, 0) rotateX(0deg);
  opacity: 1;
}
[data-motion-state="above"] .word > span {
  transform: translate3d(0, -108%, 0);
  opacity: 0;
  transition-delay: 0ms;
}
```

### Critical Chromium Gradient-Text Rule
If a headline uses `background-clip: text`, ALWAYS apply the gradient and `-webkit-text-fill-color: transparent` directly on `.gradient-heading .word > span` (not only on the parent). Otherwise Chromium clips the background to the parent box while rendering the `inline-block` children invisible.

## 3. Single Passive rAF Scroll Listener

If you need a scroll progress bar or sticky navbar state, never attach multiple scroll listeners. Use one listener with `{ passive: true }` and a `ticking` rAF guard:

```js
let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.transform = `scaleX(${progress})`;
    navbar.classList.toggle('is-scrolled', window.scrollY > 24);
    ticking = false;
  });
}, { passive: true });
```

## 4. Cached-Rect GPU 3D Card Tilt

Never call `getBoundingClientRect()` inside `pointermove` without caching, or on touch devices:

- Guard with `window.matchMedia('(pointer: fine)').matches`.
- Read `rect = el.getBoundingClientRect()` ONCE on `pointerenter`.
- On `pointermove`, schedule one `requestAnimationFrame` to write `transform: perspective(900px) rotateX(...) rotateY(...) translate3d(0, -4px, 0)`.
- Clear transform on `pointerleave`.

## 5. Motion Accessibility (`prefers-reduced-motion`)

Always honor user motion preferences at the CSS level:

```css
@media (prefers-reduced-motion: reduce) {
  [data-motion], .word > span {
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
    transform: none !important;
  }
}
```
