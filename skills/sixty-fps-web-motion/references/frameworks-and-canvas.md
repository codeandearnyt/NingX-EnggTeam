# Framework & Canvas 60 FPS Patterns

## 1. React & Next.js

- **Never put scroll or pointer coordinates in `useState`**: Calling `setScrollY(window.scrollY)` re-renders the React component tree 60 times per second. Instead, hold a `useRef` to the DOM node and mutate `ref.current.style.transform` or `ref.current.dataset.motionState` directly inside an `IntersectionObserver` or passive `requestAnimationFrame` callback.
- **Avoid animating layout with CSS-in-JS runtime styles**: Use static CSS classes or CSS custom properties (`--p`, `--rx`, `--ry`) updated on refs.
- **Memoize heavy lists and virtualize long feeds**: Any list with > 100 rows should use windowing/virtualization (`@tanstack/react-virtual` or `content-visibility: auto; contain-intrinsic-size: 0 320px;`).
- **Framer Motion / Motion library rules**: Only animate `x`, `y`, `scale`, `rotate`, and `opacity`. Avoid `layout` animations on huge grids during scroll; reserve `layoutId` for small tab pills and isolated shared-element transitions.

## 2. Vue 3 & Svelte

- **Vue 3**: Never bind `:style="{ transform: ... }"` to a reactive `ref` updated on every scroll or mousemove pixel. Use template refs + direct DOM mutation inside `onMounted`, and clean up observers/listeners in `onUnmounted`.
- **Svelte**: Use `use:motionReveal` actions backed by a module-level singleton `IntersectionObserver` so 200 elements share 1 observer instead of spawning 200 observers.

## 3. Tailwind CSS

- Prefer `transition-transform`, `transition-opacity`, or `transition-[transform,opacity]` over `transition-all`. `transition-all` forces the browser to check and interpolate every animatable property, including layout properties.
- Never put `backdrop-blur-md` or `backdrop-blur-xl` inside `.map()` card grids. Keep `backdrop-blur` strictly on the sticky header or modal overlay.
- Use `transform-gpu` (`transform: translate3d(...)`) on elements that smoothly translate or scale.

## 4. HTML5 Canvas 2D & WebGL / Three.js

- **Cap devicePixelRatio**: `const dpr = Math.min(window.devicePixelRatio || 1, 2);`. Rendering a full-screen canvas at `dpr = 3` pushes 2.25x more pixels than `dpr = 2` for virtually zero visible sharpness gain.
- **Pause off-screen canvases**: Attach an `IntersectionObserver` to every `<canvas>` and cancel its `requestAnimationFrame` loop whenever `entry.isIntersecting === false` (or `document.hidden === true`).
- **Zero allocations in the render loop**: Never create `new THREE.Vector3()`, `new Float32Array()`, or new gradients inside `requestAnimationFrame`. Pre-allocate buffers and objects once during setup.
- **Batch draw calls**: In Three.js, use `InstancedMesh` for repeated geometry, disable unused shadows, and set `antialias: true` only when pixel count allows 60 FPS (or disable on high-DPR mobile screens).
- **Canvas 2D**: Avoid `ctx.shadowBlur` inside per-frame loops (extremely slow on CPU canvas); pre-render glowing sprites to an offscreen canvas once and blit with `ctx.drawImage()`.
