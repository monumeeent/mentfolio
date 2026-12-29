/* js/ui/hero-meta.js · connected: js/main.js, index.html (#heroClock, #heroScrollIndex, #heroProgressFill)
   code type: ui module · exports: initHeroMeta
   purpose: hero edge micro-metadata — live local clock + scroll index (00 / 04)
   with a 1px progress rail; scroll updates are rAF-throttled and idempotent · last edit 2026-12-29 */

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

  /* ---- scroll index: 00 / 04 → 04 / 04 as the active section changes ---- */
  let raf = 0;
  const update = () => {
    raf = 0;
    const y = window.scrollY;
    const vh = window.innerHeight;

    // Find the section currently under the top third of the viewport
    let active = 0;
    SECTIONS.forEach((id, i) => {
      const el = document.getElementById(id);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top <= vh * 0.45 && r.bottom > vh * 0.1) active = i;
    });

    if (indexEl) {
      indexEl.textContent = `${String(active).padStart(2, '0')} / 04`;
    }

    if (fillEl) {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - vh);
      fillEl.style.transform = `scaleX(${Math.min(1, Math.max(0, y / max)).toFixed(4)})`;
    }
  };

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  return {
    destroy() {
      window.clearInterval(clockTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    },
  };
}