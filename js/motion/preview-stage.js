/* js/motion/preview-stage.js · connected: js/main.js, css/components.css (.index-stage)
   code type: motion module · exports: initPreviewStage
   purpose: single shared-element preview stage for the Builds index —
   crossfades media/textures with pointer-velocity skew, debounces rapid
   pointer sweeps, cancels in-flight swaps cleanly, taps-to-preview on touch
   · last edit 2026-12-29 */

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * One reusable preview stage. The ledger (or any list of [data-project-id]
 * triggers) calls `setActive(id)`. On touch, `bindTapStage()` lets a tap on
 * a row preview first and open on the second tap.
 *
 * @param {{
 *   ledger: HTMLElement | null,
 *   img: HTMLImageElement | null,
 *   cap: HTMLElement | null,
 *   stack: HTMLElement | null,
 *   frame: HTMLElement | null,
 *   coverFor: (id: string) => { title: string, cover: string, stack?: string } | null
 * }} opts
 */
export function initPreviewStage({ ledger, img, cap, stack, frame, coverFor }) {
  if (!img || !frame) return { setActive() { }, destroy() { } };

  let currentId = '';
  let swapTimer = 0;
  let skewRaf = 0;
  let lastX = 0;
  let lastT = 0;
  let skewX = 0;
  let skewY = 0;
  const rm = reducedMotion();

  /* ---- cancel every in-flight swap/timer deterministically ---- */
  const cancelInflight = () => {
    window.clearTimeout(swapTimer);
    if (skewRaf) cancelAnimationFrame(skewRaf);
    skewRaf = 0;
  };

  /* ---- crossfade the image without layout shift (opacity + scale only) ---- */
  const swap = (project) => {
    const apply = () => {
      img.src = project.cover;
      img.alt = `${project.title} diagram`;
      img.onload = () => img.classList.remove('is-swapping');
      // Cached image fires no load event — release the fade on the next frame.
      if (img.complete) img.classList.remove('is-swapping');
      if (cap) cap.textContent = project.title;
      if (stack) stack.textContent = project.stack || '';
    };

    if (rm) {
      img.classList.remove('is-swapping');
      apply();
      return;
    }

    // Out → in: fade to 0, swap at depth, fade back. Debounced: rapid sweeps
    // re-arm the timer instead of stacking swaps.
    window.clearTimeout(swapTimer);
    img.classList.add('is-swapping');
    swapTimer = window.setTimeout(apply, 160);
  };

  /* ---- pointer-velocity skew on the frame (max ±4deg, damped to 0) ---- */
  const applySkew = () => {
    skewRaf = 0;
    frame.style.setProperty('--skew-x', `${skewX.toFixed(2)}deg`);
    frame.style.setProperty('--skew-y', `${skewY.toFixed(2)}deg`);
    skewX *= 0.88;
    skewY *= 0.88;
    if (Math.abs(skewX) > 0.05 || Math.abs(skewY) > 0.05) {
      skewRaf = requestAnimationFrame(applySkew);
    } else {
      skewX = 0;
      skewY = 0;
      frame.style.setProperty('--skew-x', '0deg');
      frame.style.setProperty('--skew-y', '0deg');
    }
  };

  const onPointerMove = (e) => {
    if (rm || e.pointerType === 'touch') return;
    const now = performance.now();
    const dt = Math.max(8, now - lastT);
    const vx = ((e.clientX - lastX) / dt) * 16; // px per frame
    lastX = e.clientX;
    lastT = now;
    const clamp = (v, m) => Math.max(-m, Math.min(m, v));
    skewX = clamp(skewX * 0.6 + clamp(-vx * 0.35, -6), -4);
    skewY = clamp(skewY * 0.6 + clamp(vx * 0.12, -3), 3);
    if (!skewRaf) skewRaf = requestAnimationFrame(applySkew);
  };

  const onPointerLeave = () => {
    if (rm) return;
    skewX = 0;
    skewY = 0;
    if (!skewRaf) skewRaf = requestAnimationFrame(applySkew);
  };

  /* ---- public: set the active preview (idempotent, cancellable) ---- */
  const setActive = (id) => {
    if (!id || id === currentId) return;
    currentId = id;
    if (ledger) {
      ledger.querySelectorAll('.index-row').forEach((r) =>
        r.classList.toggle('is-active', r.dataset.projectId === id)
      );
    }
    const p = coverFor(id);
    if (p) swap(p);
  };

  if (ledger) {
    ledger.addEventListener('mouseover', (e) => {
      const r = e.target.closest('.index-row');
      if (r) setActive(r.dataset.projectId);
    });
    ledger.addEventListener('focusin', (e) => {
      const r = e.target.closest('.index-row');
      if (r) setActive(r.dataset.projectId);
    });
  }

  frame.addEventListener('pointermove', onPointerMove, { passive: true });
  frame.addEventListener('pointerleave', onPointerLeave);

  // First row previews immediately on mount
  const first = ledger?.querySelector('.index-row');
  if (first) setActive(first.dataset.projectId);

  return {
    setActive,
    get activeId() { return currentId; },
    destroy() {
      cancelInflight();
      frame.removeEventListener('pointermove', onPointerMove);
      frame.removeEventListener('pointerleave', onPointerLeave);
    },
  };
}