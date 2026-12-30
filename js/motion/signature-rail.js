/* js/motion/signature-rail.js · connected: js/main.js, css/hero-stage.css, index.html (#heroSignature, #heroRail)
   code type: motion module · exports: initSignatureRail
   purpose: signature → hairline-rail morph. At scroll 0 the real assets/svg/signature.svg sits
   centred over the portrait; scrolling unspools its tail into a 1px vertical coordinate rail on
   the right edge. Scroll writes transform/stroke-dashoffset only (GPU-composited), geometry is
   measured ONCE per layout (rAF-debounced resize), loop pauses offscreen/hidden, reduced-motion
   renders a static signature + rail with no animation loop. · last edit 2026-12-29 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The signature.svg viewBox is 1469x672; keep its real geometry (no placeholder paths). */
const DEFAULT_VB = { w: 1469, h: 672 };

/** Inline assets/svg/signature.svg as-is (same path + viewBox), white ink via currentColor. */
async function loadSignature() {
  try {
    const res = await fetch('assets/svg/signature.svg');
    if (!res.ok) return null;
    const raw = await res.text();
    const doc = new DOMParser().parseFromString(raw, 'image/svg+xml');
    const src = doc.querySelector('svg');
    const srcPath = src?.querySelector('path');
    if (!src || !srcPath) return null;

    const vb = (src.getAttribute('viewBox') || `0 0 ${DEFAULT_VB.w} ${DEFAULT_VB.h}`).split(/[\s,]+/).map(Number);
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `${vb[0]} ${vb[1]} ${vb[2]} ${vb[3]}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('data-morph-sig', 'true');

    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', srcPath.getAttribute('d'));
    path.setAttribute('fill', 'currentColor');
    path.setAttribute('fill-rule', 'evenodd');
    path.setAttribute('class', 'sig-morph-path');
    svg.appendChild(path);
    return svg;
  } catch {
    return null;
  }
}

/* Module-level guard: initSignatureRail must only observe the DOM once per page,
   even if callers re-invoke it (prevents duplicate rAF loops / listeners). */
let initialized = false;

/**
 * @param {{
 *   sigEl: HTMLElement | null,
 *   stage: HTMLElement | null,
 *   railEl?: HTMLElement | null,
 *   onProgress?: (p: number) => void
 * }} opts
 */
export function initSignatureRail({ sigEl = null, stage = null, railEl = null, onProgress = null } = {}) {
  const noop = { ready: false, setProgress() { }, dispose() { } };
  if (!sigEl || !stage || initialized) return noop;
  initialized = true;

  const rail = railEl || document.getElementById('heroRail');
  const track = rail?.querySelector('.rail-track') || null;
  const halo = rail?.querySelector('.rail-halo') || null;
  const live = rail?.querySelector('.rail-live') || null;

  let disposed = false;
  let raf = 0;
  let visible = true;
  let tabVisible = !document.hidden;
  let progress = 0;
  let target = 0;
  let started = false;

  /* ---- cached metrics — NEVER read inside rAF/scroll ---- */
  let stageH = 1;
  let stageW = 1;
  let heroTop = 0;
  let railLen = 1;
  let railX = 1;
  let railD = '';
  // Last written values — dirty-check so we only touch the DOM when it changes.
  let lastSigTransform = '';
  let lastSigOpacity = -1;
  let lastLiveOffset = -1;
  let lastLiveOpacity = -1;

  /* One layout read pass. Called on init + rAF-debounced resize only. */
  const measure = () => {
    if (disposed) return;
    const s = stage.getBoundingClientRect();
    stageW = Math.max(1, s.width);
    stageH = Math.max(1, s.height);
    heroTop = s.top + window.scrollY;

    // Rail sits just inside the right edge (inside the gutter → never sub-pixel clipped)
    const offset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rail-edge-offset')) || 10;
    railX = Math.max(1, stageW - offset);
    railLen = Math.max(1, stageH);

    if (rail) {
      rail.setAttribute('viewBox', `0 0 ${stageW.toFixed(0)} ${stageH.toFixed(0)}`);
      rail.setAttribute('preserveAspectRatio', 'none');
      railD = `M ${railX.toFixed(1)} 0 L ${railX.toFixed(1)} ${stageH.toFixed(1)}`;
      track?.setAttribute('d', railD);
      halo?.setAttribute('d', railD);
      live?.setAttribute('d', railD);
      if (live) {
        // Path is a straight vertical line → its length IS stageH. No getTotalLength().
        live.setAttribute('stroke-dasharray', `${railLen} ${railLen + 1}`);
        live.setAttribute('stroke-dashoffset', String(railLen));
        lastLiveOffset = railLen;
      }
    }
  };

  /* ---- split-plane telemetry: push project tint + rail target into CSS vars ----
     Writes ONLY CSS custom properties on the stage (compositor-friendly, no
     layout reads). The CSS transitions take care of the visual change:
       --prism-tint / --prism-tint-mix → hero grid wash
       --rail-progress-target         → .rail-live stroke
     State class `is-telemetry` toggles the active stroke. */
  let lastTint = '';
  let lastTarget = '';
  const setTarget = (t) => {
    if (disposed) return;
    const tint = t?.tint || '';
    const railTarget = t?.railTarget || '';
    if (tint !== lastTint) {
      lastTint = tint;
      if (tint) {
        stage.style.setProperty('--prism-tint', tint);
        stage.style.setProperty('--prism-tint-mix', '18%');
      } else {
        stage.style.removeProperty('--prism-tint');
        stage.style.removeProperty('--prism-tint-mix');
      }
    }
    if (railTarget !== lastTarget) {
      lastTarget = railTarget;
      if (railTarget) {
        stage.style.setProperty('--rail-progress-target', railTarget);
      } else {
        stage.style.removeProperty('--rail-progress-target');
      }
    }
    stage.classList.toggle('is-telemetry', !!t);
  };
  const resetTarget = () => setTarget(null);

  /* ---- render state (GPU-composited only: transform, opacity, dashoffset) ---- */
  const apply = () => {
    if (disposed) return;
    const p = progress;

    // Static geometry is written once in measure(); only touch the rail when it
    // actually changed (defensive: if a resize landed before measure ran).
    if (rail && railD && (track?.getAttribute('d') || '') !== railD) {
      track?.setAttribute('d', railD);
      halo?.setAttribute('d', railD);
      live?.setAttribute('d', railD);
    }

    const lift = p * stageH * 0.06;
    const tf = `translate3d(calc(-50% + var(--sig-drift-x, 0px)), calc(-50% + var(--sig-drift-y, 0px) + var(--sig-lift-y, 0px) - ${lift.toFixed(1)}px), 0) scale(${(1 - p * 0.06).toFixed(4)})`;
    if (tf !== lastSigTransform) {
      lastSigTransform = tf;
      sigEl.style.transform = tf;
    }

    const sop = Math.max(0, 1 - p * 0.35);
    if (Math.abs(sop - lastSigOpacity) > 0.002) {
      lastSigOpacity = sop;
      sigEl.style.opacity = String(sop);
    }

    if (live) {
      const offset = railLen * (1 - p);
      if (Math.abs(offset - lastLiveOffset) > 0.05) {
        lastLiveOffset = offset;
        live.setAttribute('stroke-dashoffset', String(offset));
      }
      const lop = 0.35 + p * 0.65;
      if (Math.abs(lop - lastLiveOpacity) > 0.002) {
        lastLiveOpacity = lop;
        live.style.opacity = String(lop);
      }
    }
    if (onProgress) onProgress(p);
  };

  /* ---- rAF loop, one tick per frame, paused when offscreen/hidden ---- */
  const tick = () => {
    raf = 0;
    if (disposed) return;
    if (Math.abs(target - progress) > 0.0005) {
      progress += (target - progress) * 0.18;
    } else {
      progress = target;
    }
    if (visible) apply();
    if (visible && tabVisible && Math.abs(target - progress) > 0.0005) {
      raf = requestAnimationFrame(tick);
    }
  };

  const schedule = () => {
    if (disposed || raf) return;
    if (!visible || !tabVisible) return;
    raf = requestAnimationFrame(tick);
  };

  const readTarget = () => Math.min(1, Math.max(0, (window.scrollY - heroTop) / Math.max(1, stageH)));

  let rm = reducedMotion();

  const onScroll = () => {
    target = readTarget();
    if (rm) {
      progress = target;
      if (visible) apply();
      return;
    }
    schedule();
  };

  /* resize: debounce to a single rAF → one measure + apply, never in the listener */
  let resizePending = false;
  const resize = () => {
    if (resizePending || disposed) return;
    resizePending = true;
    requestAnimationFrame(() => {
      resizePending = false;
      measure();
      target = readTarget();
      progress = target;
      apply();
    });
  };

  const cleanup = [];

  const init = async () => {
    if (rm) {
      // Static: build once, apply once, no scroll listener beyond a static sync.
      const svg = await loadSignature();
      if (disposed) return;
      if (svg) { sigEl.textContent = ''; sigEl.appendChild(svg); sigEl.classList.add('sig-morph'); }
      measure();
      target = readTarget();
      progress = target;
      apply();
      sigEl.classList.add('is-ready');
      started = true;
      window.addEventListener('scroll', onScroll, { passive: true });
      cleanup.push(() => window.removeEventListener('scroll', onScroll));
      window.addEventListener('resize', resize, { passive: true });
      cleanup.push(() => window.removeEventListener('resize', resize));
      return;
    }

    const svg = await loadSignature();
    if (disposed) return;
    if (svg) {
      sigEl.textContent = '';
      sigEl.appendChild(svg);
      sigEl.classList.add('sig-morph');
    }
    measure();
    target = readTarget();
    progress = target;
    apply();
    sigEl.classList.add('is-ready');
    started = true;

    window.addEventListener('scroll', onScroll, { passive: true });
    cleanup.push(() => window.removeEventListener('scroll', onScroll));

    window.addEventListener('resize', resize, { passive: true });
    cleanup.push(() => window.removeEventListener('resize', resize));

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(resize);
      ro.observe(stage);
      cleanup.push(() => ro.disconnect());
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          visible = en.isIntersecting;
          if (visible) schedule();
        });
      }, { threshold: 0.01 });
      io.observe(stage);
      cleanup.push(() => io.disconnect());
    }

    const onVis = () => {
      tabVisible = !document.hidden;
      if (tabVisible) schedule();
    };
    document.addEventListener('visibilitychange', onVis);
    cleanup.push(() => document.removeEventListener('visibilitychange', onVis));

    /* Media query: flips rm (and the rAF path) without re-reading matchMedia on
       every scroll event. */
    if ('matchMedia' in window) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onMq = (ev) => { rm = ev.matches; if (rm) { progress = target; if (visible) apply(); } };
      if ('addEventListener' in mq) {
        mq.addEventListener('change', onMq);
        cleanup.push(() => mq.removeEventListener('change', onMq));
      }
    }
  };

  init();

  return {
    get ready() { return started; },
    setProgress(p) {
      target = Math.min(1, Math.max(0, p));
      if (rm) { progress = target; apply(); return; }
      schedule();
    },
    setTarget,
    resetTarget,
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      cleanup.forEach((fn) => fn());
      initialized = false;
    },
  };
}