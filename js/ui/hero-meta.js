/* js/ui/hero-meta.js · connected: js/main.js, index.html (#heroClock, #heroScrollIndex, #heroProgressFill)
   code type: ui module · exports: initHeroMeta
   purpose: hero edge micro-metadata — live local clock + scroll index (00 / 04)
   with a 1px progress rail. Section offsets + doc height are CACHED on (debounced)
   resize; scroll only reads window.scrollY and writes text/transform (no reflow).
   · last edit 2026-12-29 */

const SECTIONS = ['home', 'stats', 'work', 'about', 'contact'];

export function initHeroMeta({ showToast = () => { } } = {}) {
  const clockEl = document.getElementById('heroClock');
  const indexEl = document.getElementById('heroScrollIndex');
  const fillEl = document.getElementById('heroProgressFill');
  if (!clockEl && !indexEl) return { destroy() { } };

  /* ---- live local time (HH:MM:SS LOCAL) ---- */
  let clockTimer = 0;
  const tickClock = () => {
    if (!clockEl) return;
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    clockEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} LOCAL`;
  };
  if (clockEl) {
    tickClock();
    clockTimer = window.setInterval(tickClock, 1000);
  }

  /* ---- cached layout metrics — never read inside scroll/rAF ---- */
  let vh = window.innerHeight;
  let docMax = 1;
  // [{ top, bottom }] in page space, one per section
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
  };

  /* ---- scroll index: 00 / 04 → 04 / 04 as the active section changes ---- */
  let raf = 0;
  let lastActive = -1;
  const update = () => {
    raf = 0;
    const y = window.scrollY;
    const probeTop = y + vh * 0.45;
    const probeBottom = y + vh * 0.1;

    let active = 0;
    bands.forEach((b, i) => {
      if (!b) return;
      if (b.top <= probeTop && b.bottom > probeBottom) active = i;
    });

    if (indexEl && active !== lastActive) {
      lastActive = active;
      indexEl.textContent = `${String(active).padStart(2, '0')} / 04`;
    }

    if (fillEl) {
      fillEl.style.transform = `scaleX(${Math.min(1, Math.max(0, y / docMax)).toFixed(4)})`;
    }
  };

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };

  let resizeT = 0;
  const onResize = () => {
    window.clearTimeout(resizeT);
    resizeT = window.setTimeout(() => {
      measure();
      onScroll();
    }, 150);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  measure();
  update();

  return {
    destroy() {
      window.clearInterval(clockTimer);
      window.clearTimeout(resizeT);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (raf) cancelAnimationFrame(raf);
    },
  };
}