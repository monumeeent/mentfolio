/* js/motion/signature-rail.js · connected: js/main.js, css/hero-stage.css, index.html (#heroSignature, #heroRail)
   code type: motion module · exports: initSignatureRail
   purpose: signature → hairline-rail morph. At scroll 0 the real assets/svg/signature.svg sits
   centred over the portrait; scrolling unspools its tail into a 1px vertical coordinate rail on
   the right edge. Scroll only writes transform/stroke-dashoffset (GPU-composited), geometry is
   measured ONCE per layout (debounced resize), loop pauses offscreen/hidden, reduced-motion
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

/**
 * @param {{
 *   sigEl: HTMLElement | null,
 *   stage: HTMLElement | null,
 *   railEl?: HTMLElement | null,
 *   onProgress?: (p: number) => void
 * }} opts
 */
export function initSignatureRail({ sigEl = null, stage = null, railEl = null, onProgress = null } = {}) {
  const fallback = { ready: false, setProgress() { }, dispose() { } };
  if (!sigEl || !stage) return fallback;

  const rail = railEl || document.getElementById('heroRail');
  let disposed = false;
  let raf = 0;
  let visible = true;
  let tabVisible = !document.hidden;
  let progress = 0;
  let target = 0;
  let started = false;

  /* ---- cached layout metrics — NEVER read inside rAF/scroll ---- */
  let stageH = 1;
  let stageW = 1;
  let heroTop = 0;
  let docMax = 1;
  let railY0 = 0;
  let railY1 = 0;
  let railLen = 0;
  let sigWidth = 1;
  let sigHeight = 1;

  const measure = () => {
    if (disposed) return;
    const s = stage.getBoundingClientRect();
    stageW = Math.max(1, s.width);
    stageH = Math.max(1, s.height);
    heroTop = s.top + window.scrollY;
    docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    // Signature is centred over the portrait; the rail begins at the tail's exit
    // on the right edge of the stage and runs to the stage bottom.
    const sigRect = sigEl.getBoundingClientRect();
    sigWidth = Math.max(1, sigRect.width);
    sigHeight = Math.max(1, sigRect.height);

    if (rail) {
      const rr = rail.getBoundingClientRect();
      railY0 = rr.top - s.top + window.scrollY;
      railY1 = railY0 + rr.height;
      railLen = Math.max(1, rr.height);
    }
  };

  /* ---- write one state (GPU-composited only: transform + stroke-dashoffset) ---- */
  const apply = () => {
    if (disposed) return;
    const p = progress;

    // Signature drops slightly + shrinks a touch as the rail takes over (transform only)
    const lift = p * stageH * 0.06;
    sigEl.style.setProperty('--rail-p', p.toFixed(4));
    sigEl.style.transform = `translate3d(calc(-50% + var(--sig-drift-x, 0px)), calc(-50% + var(--sig-drift-y, 0px) - ${lift.toFixed(1)}px), 0) scale(${(1 - p * 0.06).toFixed(4)})`;
    sigEl.style.opacity = String(Math.max(0, 1 - p * 0.35));

    // Rail unspools from the tail downward → 1px hairline (stroke-dashoffset only)
    const live = rail?.querySelector('.rail-live');
    if (live) {
      const offset = railLen * (1 - p);
      live.setAttribute('stroke-dashoffset', String(offset));
    }
    if (rail) {
      rail.style.opacity = String(Math.max(0, 0.25 + p * 0.75));
    }
    void sigHeight;
    void sigWidth;
    void heroTop;
    void docMax;
    void railY0;
    void railY1;
    if (onProgress) onProgress(p);
  };

  /* ---- rAF loop, one tick per frame, paused when offscreen/hidden ---- */
  const tick = () => {
    raf = 0;
    if (disposed) return;
    // Critically-damped lerp toward the scroll-derived target — reversible + idempotent.
    if (Math.abs(target - progress) > 0.0005) {
      progress += (target - progress) * 0.18;
    } else {
      progress = target;
    }
    apply();
    if (visible && tabVisible && Math.abs(target - progress) > 0.0005) {
      raf = requestAnimationFrame(tick);
    }
  };

  const schedule = () => {
    if (disposed || raf) return;
    if (!visible || !tabVisible) return;
    raf = requestAnimationFrame(tick);
  };

  /* ---- scroll: ONE read (window.scrollY), no layout reads, passive ---- */
  const onScroll = () => {
    target = Math.min(1, Math.max(0, (window.scrollY - heroTop) / Math.max(1, stageH)));
    if (reducedMotion()) {
      progress = target;
      apply();
      return;
    }
    schedule();
  };

  /* ---- reduced motion: static signature + rail, zero animation loop ---- */
  const rm = reducedMotion();

  const buildRail = () => {
    if (!rail) return;
    const railX = stageW - 1; // right edge, 1px hairline
    rail.setAttribute('viewBox', `0 0 ${Math.max(1, stageW)} ${Math.max(1, stageH)}`);
    rail.setAttribute('preserveAspectRatio', 'none');
    const live = rail.querySelector('.rail-live');
    const track = rail.querySelector('.rail-track');
    const d = `M ${railX.toFixed(1)} 0 L ${railX.toFixed(1)} ${stageH.toFixed(1)}`;
    track?.setAttribute('d', d);
    live?.setAttribute('d', d);
    const len = live ? live.getTotalLength() : stageH;
    if (live) {
      live.setAttribute('stroke-dasharray', `${len} ${len + 1}`);
      live.setAttribute('stroke-dashoffset', String(len));
    }
    railLen = len;
  };

  const resize = () => {
    measure();
    buildRail();
    onScroll();
    apply();
  };

  const init = async () => {
    const svg = await loadSignature();
    if (disposed) return;
    if (svg) {
      sigEl.textContent = '';
      sigEl.appendChild(svg);
      sigEl.classList.add('sig-morph');
    }
    measure();
    buildRail();
    sigEl.classList.add('is-ready');
    started = true;

    if (rm) {
      // Static: signature fully drawn at scroll 0; rail drawn to current scroll.
      target = Math.min(1, Math.max(0, (window.scrollY - heroTop) / Math.max(1, stageH)));
      progress = target;
      apply();
    } else {
      target = Math.min(1, Math.max(0, (window.scrollY - heroTop) / Math.max(1, stageH)));
      progress = target;
      apply();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    const onResize = debounce(resize, 150);
    window.addEventListener('resize', onResize, { passive: true });
    cleanupResize = () => window.removeEventListener('resize', onResize);

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(debounce(resize, 120));
      ro.observe(stage);
      cleanupRo = () => ro.disconnect();
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          visible = en.isIntersecting;
          if (visible) schedule();
        });
      }, { threshold: 0.01 });
      io.observe(stage);
      cleanupIo = () => io.disconnect();
    }

    const onVis = () => {
      tabVisible = !document.hidden;
      if (tabVisible) schedule();
    };
    document.addEventListener('visibilitychange', onVis);
    cleanupVis = () => document.removeEventListener('visibilitychange', onVis);
  };

  let cleanupRo = null;
  let cleanupIo = null;
  let cleanupVis = null;
  let cleanupResize = null;

  init();

  return {
    get ready() { return started; },
    /** scroll progress 0 → 1 (used by hero-meta / tests) */
    setProgress(p) {
      target = Math.min(1, Math.max(0, p));
      if (rm) { progress = target; apply(); return; }
      schedule();
    },
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      cleanupRo?.(); cleanupIo?.(); cleanupVis?.(); cleanupResize?.();
    },
  };
}

function debounce(fn, ms) {
  let t = 0;
  return (...args) => {
    window.clearTimeout(t);
    t = window.setTimeout(() => fn(...args), ms);
  };
}