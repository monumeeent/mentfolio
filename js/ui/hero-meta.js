/* js/ui/hero-meta.js · connected: js/main.js, index.html (#heroClock, #heroScrollIndex, #heroProgressFill)
   code type: ui module · exports: initHeroMeta
   purpose: hero edge micro-metadata — live local clock + scroll index (00 / 04)
   with a 1px progress rail. Section offsets + doc height are CACHED on rAF-debounced
   resize; the scroll/rAF tick reads ONLY window.scrollY and dirty-checks every write
   (clock string, index string, transform) so a steady frame writes nothing.
   Pauses when the tab is hidden. · last edit 2026-12-29 */

const SECTIONS = ['home', 'stats', 'work', 'about', 'contact'];

export function initHeroMeta({ showToast = () => { } } = {}) {
  const clockEl = document.getElementById('heroClock');
  const indexEl = document.getElementById('heroScrollIndex');
  const fillEl = document.getElementById('heroProgressFill');
  if (!clockEl && !indexEl) return { destroy() { } };

  /* ---- live local time (HH:MM:SS LOCAL), dirty-checked ---- */
  let clockTimer = 0;
  let lastClock = '';
  const tickClock = () => {
    if (!clockEl || document.hidden) return;
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const s = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} LOCAL`;
    if (s !== lastClock) {
      lastClock = s;
      clockEl.textContent = s;
    }
  };
  if (clockEl) {
    tickClock();
    clockTimer = window.setInterval(tickClock, 1000);
  }

  /* ---- cached layout metrics — NEVER read inside the scroll/rAF tick ---- */
  let vh = window.innerHeight;
  let docMax = 1;
  let bands = [];

  const measure = () => {
    vh = window.innerHeight;
    docMax = Math.max(1, document.documentElement.scrollHeight - vh);
    const y = window.scrollY;
    bands = SECTIONS.map((id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: r.top + y, bottom: r.bottom + y };
    });
    // Force the next tick to re-evaluate against the new geometry.
    lastActive = -1;
    lastFill = -1;
  };

  /* ---- scroll tick: one scrollY read, dirty-checked writes only ---- */
  let raf = 0;
  let lastActive = -1;
  let lastFill = -1;
  const update = () => {
    raf = 0;
    if (document.hidden) return;

    const y = window.scrollY;
    const probeTop = y + vh * 0.45;
    const probeBottom = y + vh * 0.1;

    let active = 0;
    for (let i = 0; i < bands.length; i += 1) {
      const b = bands[i];
      if (!b) continue;
      if (b.top <= probeTop && b.bottom > probeBottom) active = i;
    }

    if (indexEl && active !== lastActive) {
      lastActive = active;
      indexEl.textContent = `${String(active).padStart(2, '0')} / 04`;
    }

    if (fillEl) {
      const fill = Math.min(1, Math.max(0, y / docMax));
      if (Math.abs(fill - lastFill) > 0.0005) {
        lastFill = fill;
        fillEl.style.transform = `scaleX(${fill.toFixed(4)})`;
      }
    }
  };

  const onScroll = () => {
    if (!raf && !document.hidden) raf = requestAnimationFrame(update);
  };

  /* resize: debounce to ONE rAF; measure (reads) then tick (writes) */
  let resizePending = false;
  const onResize = () => {
    if (resizePending) return;
    resizePending = true;
    requestAnimationFrame(() => {
      resizePending = false;
      measure();
      if (!raf && !document.hidden) raf = requestAnimationFrame(update);
    });
  };

  const onVis = () => {
    if (document.hidden) {
      window.clearInterval(clockTimer);
      clockTimer = 0;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    } else {
      if (clockEl && !clockTimer) clockTimer = window.setInterval(tickClock, 1000);
      tickClock();
      if (!raf) raf = requestAnimationFrame(update);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  measure();
  update();

  return {
    destroy() {
      window.clearInterval(clockTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      if (raf) cancelAnimationFrame(raf);
    },
  };
}