# Browser Rendering Pipeline & 60 FPS Frame Budget

## 1. The Frame Budget Math

| Display Refresh Rate | Total Frame Time | Safe JS + Style Budget |
| --- | --- | --- |
| 60 Hz (standard) | 16.67 ms | <= 10.0 ms |
| 90 Hz (mid-range mobile) | 11.11 ms | <= 6.5 ms |
| 120 Hz (ProMotion / flagship) | 8.33 ms | <= 4.5 ms |

If any single frame exceeds 16.67 ms, the browser misses the VSync deadline and repeats the previous frame (stutter/jank). Keeping frame work under 8 ms guarantees a locked 60 FPS floor on older devices and 120 FPS headroom on modern screens.

## 2. The 5-Stage Pixel Pipeline

```text
JS -> Style -> Layout (Reflow) -> Paint (Rasterize) -> Composite (GPU)
```

Every CSS property triggers a different entry point in this pipeline:

- **Composite-only (FASTEST - Target 100% of animations here)**:
  - `transform` (`translate3d`, `scale`, `scaleX`, `scaleY`, `rotate`, `rotateX`, `rotateY`)
  - `opacity`
  - Skips Layout AND Paint completely. Executed on the GPU compositor thread even when the main thread is busy.

- **Paint-triggering (AVOID in animations & scroll)**:
  - `background-color`, `color`, `border-color`, `box-shadow`, `filter`, `backdrop-filter`, `clip-path`, `mask-image`
  - Forces the CPU/GPU to re-rasterize pixels every frame.
  - **Fast replacement for `box-shadow` animation**: Put the final `box-shadow` on a `::after` pseudo-element with `opacity: 0` and transition `opacity: 1` on hover.
  - **Fast replacement for `filter: blur()` reveal**: Use `opacity: 0` + `transform: translate3d(0, 28px, 0) scale(0.97)` transitioning to `opacity: 1; transform: translate3d(0, 0, 0) scale(1)`.

- **Layout-triggering (NEVER animate)**:
  - `top`, `left`, `right`, `bottom`, `width`, `height`, `min-height`, `margin`, `padding`, `font-size`, `border-width`, `gap`
  - Forces full geometry recalculation across siblings and parents (Layout Thrashing).

## 3. Why `backdrop-filter` Kills Scroll FPS

`backdrop-filter: blur(20px)` requires the GPU to read back the pixels behind the element, apply a multi-pass blur shader, and re-composite every single time anything scrolls behind it.

- **Allowed**: 1 fixed navbar (`height <= 72px`) and 1 modal `::backdrop` (when page scrolling is paused).
- **Forbidden**: Product cards, feature tiles, pricing grids, testimonials, or full-bleed background panels.
- **Visual alternative that looks identical at 60 FPS**:
  ```css
  .glass-card-60fps {
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.025));
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 18px 40px rgba(0, 0, 0, 0.35);
    contain: layout style paint;
  }
  ```

## 4. Static-Gradient Aurora Backdrop Pattern

Never animate `filter: blur(80px)` blobs on a full-screen background. Instead, draw soft `radial-gradient` layers inside a `position: fixed; inset: 0; contain: strict;` container and crossfade only their `opacity` when switching sections:

```css
.aurora-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  contain: strict;
}
.aurora-layer {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: opacity;
}
.aurora-layer.is-active {
  opacity: 1;
}
```

## 5. CSS Containment & Layer Budgeting

- `contain: strict` on fixed full-screen decorative backdrops (completely isolates layout, style, paint, and size).
- `contain: layout style` on top-level `<section>` elements.
- `contain: layout style paint` on independent cards, tiles, and list items.
- **Layer budget**: Keep promoted GPU layers (`will-change: transform`) under ~25 simultaneously visible elements. Never set `* { will-change: transform; }`. Prefer adding `will-change` only to elements that actively animate (hero stage, scroll progress bar, kinetic word spans, active hover card).
