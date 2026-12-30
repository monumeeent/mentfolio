/* js/motion/prism-grid.js · connected: js/main.js, css/tokens.css, css/hero-stage.css, index.html (#heroPrismGrid)
   code type: motion module · exports: initPrismGrid
   purpose: vanilla Prism Grid background — Originkit preset defaults (boxSize 20, borderWidth 10,
   borderColor #14141433, colors ["#FFFFFF"], fadeMs 1000). Static grid is pre-rendered once onto an
   offscreen canvas (gridLayer) on init/resize; lit cells fade out inside a Map and are composited
   UNDER gridLayer. DPR clamped to 1.5, paused on IntersectionObserver / visibilitychange, rAF stops
   when no active cells remain, honors prefers-reduced-motion, caches host DOMRect outside pointermove,
   coalesces resize into one rAF, returns a clean dispose() handle. Zero watermark, zero DOM bloat.
   · last edit 2026-12-30 */

const DEFAULTS = {
  boxSize: 20,
  borderWidth: 10,
  borderColor: '#14141433',
  colors: ['#FFFFFF'],
  fadeMs: 1000,
};

const DPR_CAP = 1.5;

/* token → fallback, so css/tokens.css stays the single source of truth for the
   Prism Grid look while the canvas still draws sane Originkit defaults if a
   custom property is missing. */
const readTokens = () => {
  let cs;
  try {
    cs = getComputedStyle(document.documentElement);
  } catch {
    cs = null;
  }
  const str = (name, fallback) => {
    const v = cs ? cs.getPropertyValue(name).trim() : '';
    return v || fallback;
  };
  const px = (name, fallback) => {
    const n = parseFloat(str(name, ''));
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  return {
    bg: str('--prism-bg', 'transparent'),
    boxMobile: px('--prism-box-mobile', 28),
    boxDesktop: px('--prism-box-desktop', DEFAULTS.boxSize),
    boxSize: px('--prism-box-desktop', DEFAULTS.boxSize),
    borderWidth: px('--prism-border-width', DEFAULTS.borderWidth),
    borderColor: str('--prism-border-color', DEFAULTS.borderColor),
    cellColor: str('--prism-cell-color', DEFAULTS.colors[0]),
    fadeMs: px('--prism-fade-ms', DEFAULTS.fadeMs),
  };
};

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/**
 * @param {{
 *   canvas?: HTMLCanvasElement | null,
 *   host?: HTMLElement | null,
 *   options?: { boxSize?: number, borderWidth?: number, borderColor?: string, colors?: string[], fadeMs?: number }
 * }} opts
 */
export function initPrismGrid({ canvas = null, host = null, options = {} } = {}) {
  const noop = { ready: false, dispose() { } };

  const el = canvas || document.getElementById('heroPrismGrid');
  if (!el) return noop;

  const ctx = el.getContext('2d', { alpha: true, desynchronized: true });
  if (!ctx) return noop;

  const TOKENS = readTokens();
  const opts0 = options || {};
  // Look tokens: re-read on theme change so the grid follows dark ⇄ light.
  // (Options passed explicitly by the caller always win over tokens.)
  let boxSize = Math.max(4, opts0.boxSize ?? TOKENS.boxSize);
  let borderWidth = Math.max(0, opts0.borderWidth ?? TOKENS.borderWidth);
  let borderColor = opts0.borderColor ?? TOKENS.borderColor;
  let colors = opts0.colors && opts0.colors.length ? opts0.colors : [TOKENS.cellColor];
  let cellColor = colors[0];
  const fadeMs = Math.max(50, opts0.fadeMs ?? TOKENS.fadeMs);
  let bg = opts0.bg ?? TOKENS.bg;

  const target = host || el.parentElement || el;

  /* ---- shared state ---- */
  let disposed = false;
  let dpr = 1;
  let width = 0; // CSS px
  let height = 0; // CSS px
  let cols = 0;
  let rows = 0;
  let raf = 0;
  let resizeRaf = 0;
  let dirty = false;
  let inView = true;
  let tabVisible = !document.hidden;

  // Cached host rect — refreshed ONLY on init/resize, NEVER inside pointermove or
  // scroll. `layoutTop` is the document-space top; scroll just derives the viewport
  // top with arithmetic (window.scrollY, no layout read → no forced reflow).
  let rect = { left: 0, top: 0, width: 0, height: 0 };
  let layoutTop = 0;
  const syncScroll = () => {
    if (disposed) return;
    rect.top = layoutTop - window.scrollY;
  };

  // Offscreen static grid layer (the faint border lines + background).
  const gridLayer = document.createElement('canvas');
  const gctx = gridLayer.getContext('2d');

  // Active lit cells: key = cell index (row * cols + col) → { col, row, t0, color }
  const lit = new Map();

  /* ---- geometry helpers ----
     Each cell is a boxSize square: a border frame of borderWidth on every side
     with an inner lit square of (boxSize - borderWidth * 2)². The pointer ->
     cell mapping lives in lightCellAt() below. */

  /* ---- pre-render the static grid onto gridLayer ---- */
  const paintGridLayer = () => {
    if (!gctx) return;
    gctx.setTransform(1, 0, 0, 1, 0, 0);
    gctx.clearRect(0, 0, gridLayer.width, gridLayer.height);
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // background (transparent by default so the stage #000 / light bg shows through)
    if (bg && bg !== 'transparent') {
      gctx.fillStyle = bg;
      gctx.fillRect(0, 0, width, height);
    }

    // uniform border lattice: every cell is a square frame; the inner area is
    // left transparent so lit cells composite from the cell layer underneath.
    gctx.strokeStyle = borderColor;
    gctx.lineWidth = 1;
    gctx.beginPath();
    for (let c = 0; c <= cols; c += 1) {
      const x = Math.round(c * boxSize) + 0.5;
      gctx.moveTo(x, 0);
      gctx.lineTo(x, height);
    }
    for (let r = 0; r <= rows; r += 1) {
      const y = Math.round(r * boxSize) + 0.5;
      gctx.moveTo(0, y);
      gctx.lineTo(width, y);
    }
    gctx.stroke();
  };

  /* ---- resize + rebuild ---- */
  const rebuild = () => {
    if (disposed) return;
    const r = target.getBoundingClientRect();
    const w = Math.max(0, Math.round(r.width || target.clientWidth || 0));
    const h = Math.max(0, Math.round(r.height || target.clientHeight || 0));
    rect = { left: r.left, top: r.top, width: w, height: h };
    layoutTop = r.top + window.scrollY;

    if (!w || !h) {
      width = 0;
      height = 0;
      cols = 0;
      rows = 0;
      lit.clear();
      return;
    }

    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    width = w;
    height = h;

    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    el.style.width = '100%';
    el.style.height = '100%';

    gridLayer.width = el.width;
    gridLayer.height = el.height;

    // A key is row * cols + col, so a column-count change re-indexes every cell →
    // drop stale entries (cells that no longer map to their original square).
    if (Math.ceil(width / boxSize) !== cols) lit.clear();
    cols = Math.ceil(width / boxSize);
    rows = Math.ceil(height / boxSize);

    paintGridLayer();
    dirty = true;
    render();
  };

  /* ---- compositor: lit cells (fading) UNDER the static gridLayer ---- */
  const render = () => {
    if (disposed || !width || !height) {
      dirty = false;
      return;
    }
    dirty = false;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (lit.size) {
      const now = performance.now();
      const cellSize = Math.max(1, boxSize - borderWidth * 2);

      for (const [key, cell] of lit) {
        const age = now - cell.t0;
        const p = age / fadeMs;
        if (p >= 1) {
          lit.delete(key);
          continue;
        }
        const alpha = 1 - p * p; // ease-out fade
        if (alpha <= 0.001) {
          lit.delete(key);
          continue;
        }
        const rx = cell.col * boxSize + borderWidth;
        const ry = cell.row * boxSize + borderWidth;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = cell.color;
        ctx.fillRect(rx, ry, cellSize, cellSize);
      }
      ctx.globalAlpha = 1;
    }

    // Static grid (border lattice) on top of the lit cells.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(gridLayer, 0, 0);
  };

  /* ---- rAF loop — stops itself when no active cells remain ---- */
  const tick = () => {
    raf = 0;
    if (disposed) return;
    if (!inView || !tabVisible) {
      dirty = true;
      return;
    }
    render();
    if (lit.size > 0) {
      raf = requestAnimationFrame(tick);
    }
  };

  const schedule = () => {
    if (disposed) return;
    if (!inView || !tabVisible) {
      dirty = true;
      return;
    }
    if (raf) return;
    raf = requestAnimationFrame(tick);
  };

  /* ---- pointer → light the cell under the cursor ---- */
  const lightCellAt = (clientX, clientY) => {
    if (disposed || !rect.width || !rect.height) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

    // The pointer sits on a border line between cells → light the nearest cell.
    const col = Math.floor(x / boxSize);
    const row = Math.floor(y / boxSize);
    if (col < 0 || row < 0 || col >= cols || row >= rows) return;

    const key = row * cols + col;
    lit.set(key, {
      col,
      row,
      t0: performance.now(),
      color: colors[(col + row) % colors.length] || colors[0],
    });
    dirty = true;
    schedule();
  };

  /* ---- events ---- */
  const onPointerMove = (e) => {
    if (reducedMotion()) return;
    if (e.pointerType === 'touch') return;
    lightCellAt(e.clientX, e.clientY);
  };

  // Responsive boxSize: mobile token (28px) on narrow viewports, desktop (20px)
  // otherwise. Only recompute when the media-query result actually flips, so a
  // normal resize never re-tokenises; the rebuild then re-indexes the lattice.
  let boxMobile = TOKENS.boxMobile;
  let boxDesktop = TOKENS.boxDesktop;
  const mqMobile = 'matchMedia' in window ? window.matchMedia('(max-width: 768px)') : null;
  let isMobile = mqMobile ? mqMobile.matches : false;
  const pickBoxSize = () => {
    if (opts0.boxSize != null) return;
    boxSize = Math.max(4, isMobile ? boxMobile : boxDesktop);
  };
  pickBoxSize();

  // Coalesce every resize into a single rAF; switches box size when the
  // viewport crosses the mobile breakpoint.
  const onResize = () => {
    if (disposed || resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      const nextMobile = mqMobile ? mqMobile.matches : false;
      if (nextMobile !== isMobile) {
        isMobile = nextMobile;
        pickBoxSize();
      }
      rebuild();
    });
  };

  // Scroll only moves the cached stage rect (arithmetic; no layout read, no
  // reflow, no grid rebuild in the scroll listener or rAF).
  const onScroll = () => {
    syncScroll();
  };

  const onVisibility = () => {
    tabVisible = !document.hidden;
    if (tabVisible) {
      if (dirty) schedule();
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  /* ---- observers ---- */
  let io = null;
  let ro = null;

  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          inView = en.isIntersecting;
          if (inView) {
            if (dirty) schedule();
          } else if (raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        });
      },
      { threshold: 0.01 }
    );
    io.observe(target);
  }

  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(onResize);
    ro.observe(target);
  }

  /* ---- theme refresh: re-read CSS tokens, repaint the static lattice ---- */
  const refreshTheme = () => {
    if (disposed) return;
    // Always re-read the CSS tokens — options passed by callers win per-key.
    const t = readTokens();
    borderColor = opts0.borderColor ?? t.borderColor;
    boxMobile = t.boxMobile;
    boxDesktop = t.boxDesktop;
    boxSize = opts0.boxSize != null ? Math.max(4, opts0.boxSize) : Math.max(4, isMobile ? boxMobile : boxDesktop);
    borderWidth = Math.max(0, opts0.borderWidth ?? t.borderWidth);
    cellColor = opts0.colors?.[0] ?? t.cellColor;
    colors = opts0.colors && opts0.colors.length ? opts0.colors : [cellColor];
    bg = opts0.bg ?? t.bg;
    paintGridLayer();
    // Lit cells keep their colour; only the lattice beneath them changed.
    dirty = true;
    render();
  };

  // Media-query change (viewport crosses the mobile breakpoint) → same debounced
  // single-rAF path as resize; box size re-picked there.
  const onMqChange = () => onResize();
  if (mqMobile) {
    if ('addEventListener' in mqMobile) mqMobile.addEventListener('change', onMqChange);
  }

  // Pointer listeners on the window (canvas has pointer-events: none and sits
  // under the portrait/signature, so the stage itself would never receive them).
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  // First paint.
  rebuild();

  return {
    get ready() { return true; },
    get cellCount() { return cols * rows; },
    get boxSize() { return boxSize; },
    refreshTheme,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      raf = 0;
      resizeRaf = 0;
      io?.disconnect();
      ro?.disconnect();
      mqMobile?.removeEventListener?.('change', onMqChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      lit.clear();
      // Release backing store.
      el.width = 0;
      el.height = 0;
      gridLayer.width = 0;
      gridLayer.height = 0;
    },
  };
}