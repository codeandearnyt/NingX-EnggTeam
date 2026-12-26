# Pre-Ship 60 FPS Verification Checklist

Run through this checklist before delivering any website or web app.

## 1. Automated Static Audit (Required)

Run the bundled auditor:

```bash
python3 scripts/audit_60fps.py <target-file-or-directory>
```

Hard failure conditions (must be 0 `ERROR` findings):
- Zero `transition: all` or layout-property transitions (`width`, `height`, `top`, `left`, `margin`, `padding`) on animated elements.
- Zero `filter: blur(...)` or `clip-path` animated on scroll transitions.
- Zero `getBoundingClientRect()`, `offsetTop`, `offsetHeight`, or `scrollHeight` calls inside `scroll` event handlers.
- Zero non-passive `window.addEventListener('scroll', ...)` listeners.
- Zero global `* { will-change: ... }` rules.

## 2. Visual & Interactive Verification

- **Bidirectional scroll test**: Scroll rapidly from top to bottom and back to top. Every `[data-motion]` element must appear cleanly entering the viewport and exit cleanly leaving the viewport without getting stuck invisible (`opacity: 0`).
- **Gradient text check**: Inspect any heading with `-webkit-background-clip: text` and split-word animations to confirm 100% of words are visible (no invisible Chromium text bug).
- **Live FPS check**: During rapid scrolling, page switching, and hover interactions, the live FPS counter must hold **>= 55-60 FPS** on desktop and **>= 50 FPS** on throttled/mid-range devices.
- **Off-screen canvas check**: Switch away from any page or scroll past any `<canvas>` animation and confirm its `requestAnimationFrame` loop pauses cleanly.
- **Reduced-motion check**: Toggle OS/DevTools `prefers-reduced-motion: reduce` and confirm all content remains immediately readable with zero stuck hidden elements.

## 3. Chrome DevTools Quick Profiling

1. Open DevTools -> **Performance** -> click Record -> scroll vigorously for 4 seconds -> Stop.
2. Verify the **Frames** lane shows solid green bars (~16.6ms or faster) with zero red dropped-frame triangles.
3. Verify the **Main** thread has zero purple **Recalculate Style / Layout** spikes during scroll (only tiny green compositor frames).
4. Open DevTools -> **Rendering** -> enable **Paint flashing**. While scrolling, cards and text should NOT flash green continuously (only newly entering or hovered layers should paint).
