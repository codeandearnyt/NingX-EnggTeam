/* ==========================================================================
   Sixty FPS Web Motion - Zero-Dependency JS Motion & Performance Engine
   - Bidirectional IntersectionObserver (never unobserves, zero scroll reflow)
   - Kinetic word splitter preserving nested elements
   - Single passive rAF scroll listener for progress bar & navbar
   - Cached-rect GPU 3D card tilt (desktop fine pointer only)
   - Lightweight live FPS monitor
   ========================================================================== */

(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(pointer: fine)');

  // 1. Split headlines into masked GPU-animated word spans
  function initWordSplits() {
    document.querySelectorAll('[data-split-words]').forEach((el) => {
      if (el.dataset.wordsReady === '1') return;
      el.dataset.wordsReady = '1';
      let wordIndex = 0;

      function wrapNode(node) {
        if (node.nodeType === Node.TEXT_NODE) {
          const parts = node.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              const outer = document.createElement('span');
              outer.className = 'word';
              const inner = document.createElement('span');
              inner.style.setProperty('--wi', String(wordIndex++));
              inner.textContent = part;
              outer.appendChild(inner);
              frag.appendChild(outer);
            }
          });
          node.parentNode.replaceChild(frag, node);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          Array.from(node.childNodes).forEach(wrapNode);
        }
      }

      Array.from(el.childNodes).forEach(wrapNode);
    });
  }

  // 2. Bidirectional IntersectionObserver (appear on enter, disappear on exit)
  function initBidirectionalMotion() {
    const targets = document.querySelectorAll('[data-motion], [data-split-words]');
    if (!targets.length) return;

    if (reduceMotion.matches || !('IntersectionObserver' in window)) {
      targets.forEach((el) => { el.dataset.motionState = 'in'; });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const el = entry.target;
          if (entry.isIntersecting) {
            el.dataset.motionState = 'in';
          } else {
            el.dataset.motionState = entry.boundingClientRect.top < 0 ? 'above' : 'below';
          }
        }
      },
      { threshold: [0, 0.06], rootMargin: '-3% 0px -5% 0px' }
    );

    targets.forEach((el) => observer.observe(el));
  }

  // 3. Single passive rAF scroll listener (progress bar + navbar state)
  function initScrollProgress() {
    const bar = document.querySelector('.scroll-progress-bar');
    const nav = document.querySelector('[data-scroll-nav]');
    if (!bar && !nav) return;

    let ticking = false;
    function update() {
      const scrollY = window.scrollY || 0;
      if (bar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
      if (nav) {
        nav.classList.toggle('is-scrolled', scrollY > 24);
      }
      ticking = false;
    }

    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  }

  // 4. Cached-rect GPU 3D tilt (never reads layout during scroll)
  function initTiltCards() {
    if (!finePointer.matches || reduceMotion.matches) return;
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      let rect = null;
      let rafId = 0;
      let lastX = 0;
      let lastY = 0;

      card.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        rect = card.getBoundingClientRect();
      });

      card.addEventListener('pointermove', (e) => {
        if (!rect || e.pointerType !== 'mouse') return;
        lastX = e.clientX;
        lastY = e.clientY;
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
          const nx = (lastX - rect.left) / rect.width - 0.5;
          const ny = (lastY - rect.top) / rect.height - 0.5;
          const rx = (-ny * 7).toFixed(2);
          const ry = (nx * 7).toFixed(2);
          card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(0, -4px, 0)`;
          rafId = 0;
        });
      });

      card.addEventListener('pointerleave', () => {
        rect = null;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        card.style.transform = '';
      });
    });
  }

  // 5. Optional live FPS monitor (bind to any element with [data-fps-readout])
  function initFpsMonitor() {
    const out = document.querySelector('[data-fps-readout]');
    if (!out) return;
    let frames = 0;
    let last = performance.now();

    function tick(now) {
      frames++;
      if (now - last >= 500) {
        const fps = Math.round((frames * 1000) / (now - last));
        out.textContent = fps + ' FPS';
        frames = 0;
        last = now;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function boot() {
    initWordSplits();
    initBidirectionalMotion();
    initScrollProgress();
    initTiltCards();
    initFpsMonitor();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
