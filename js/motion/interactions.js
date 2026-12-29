/* js/motion/interactions.js · connected: js/main.js, css/components.css, css/motion.css, all pages
   code type: interaction module · exports: initMagneticButtons, initSpotlights, initReveal, animateCounters, flipSort, shimmer, initExpandableCards, initThemeToggle
   purpose: magnetic buttons, spotlight cards, reveal/counters, FLIP sorting helpers · last edit 2026-12-27 */

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==========================================================================
   1. MAGNETIC BUTTONS — pointer pull with spring return
   ========================================================================== */
export function initMagneticButtons(root = document) {
  if (reducedMotion()) return;
  const buttons = root.querySelectorAll('.mag-btn, .btn--primary, .btn--ghost');
  const STRENGTH = 0.16;
  const MAX = 10;

  buttons.forEach((btn) => {
    let raf = 0;
    let tx = 0;
    let ty = 0;

    const apply = () => {
      raf = 0;
      btn.style.setProperty('--mag-x', `${tx.toFixed(1)}px`);
      btn.style.setProperty('--mag-y', `${ty.toFixed(1)}px`);
    };

    const onMove = (e) => {
      const r = btn.getBoundingClientRect();
      let dx = (e.clientX - (r.left + r.width / 2)) * STRENGTH;
      let dy = (e.clientY - (r.top + r.height / 2)) * STRENGTH;
      tx = Math.max(-MAX, Math.min(MAX, dx));
      ty = Math.max(-MAX, Math.min(MAX, dy));
      if (!raf) raf = requestAnimationFrame(apply);
    };

    const onLeave = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      tx = 0;
      ty = 0;
      btn.style.setProperty('--mag-x', '0px');
      btn.style.setProperty('--mag-y', '0px');
    };

    btn.addEventListener('pointermove', onMove, { passive: true });
    btn.addEventListener('pointerleave', onLeave);
    btn.addEventListener('blur', onLeave);
  });
}

/* ==========================================================================
   2. POINTER SPOTLIGHT — sets --mx / --my on .glass-card surfaces
   ========================================================================== */
export function initSpotlights(root = document) {
  const cards = root.querySelectorAll('.glass-card');
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
      card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
    }, { passive: true });
  });
}

/* ==========================================================================
   3. SCROLL REVEAL + COUNTERS
   ========================================================================== */
export function animateCounters(scope) {
  const counters = scope.querySelectorAll('.counter');
  const rm = reducedMotion();
  counters.forEach((el) => {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = Number(el.dataset.target || 0);
    const suffix = el.dataset.suffix || '';
    const duration = rm ? 0 : 1100;
    const start = performance.now();
    if (!duration) {
      el.textContent = `${target}${suffix}`;
      return;
    }
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

export function initReveal(root = document) {
  const targets = root.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((t) => t.classList.add('in'));
    targets.forEach((t) => animateCounters(t));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        animateCounters(entry.target);
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.14, rootMargin: '0px 0px -8% 0px' }
  );
  targets.forEach((t) => io.observe(t));
}

/* ==========================================================================
   4. FLIP SORT — animate reordering of a list/grid with the FLIP technique
   ========================================================================== */
export function flipSort(container, mutate) {
  const first = new Map();
  const children = Array.from(container.children);
  children.forEach((el) => first.set(el, el.getBoundingClientRect()));

  mutate();

  const after = Array.from(container.children);
  if (reducedMotion()) return;
  after.forEach((el) => {
    const a = first.get(el);
    if (!a) return;
    const b = el.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    el.classList.add('is-flipping');
    el.style.setProperty('--flip-x', `${dx}px`);
    el.style.setProperty('--flip-y', `${dy}px`);
    requestAnimationFrame(() => {
      el.style.setProperty('--flip-x', '0px');
      el.style.setProperty('--flip-y', '0px');
    });
    window.setTimeout(() => {
      el.classList.remove('is-flipping');
    }, 480);
  });
}

/* ==========================================================================
   5. SKELETON HANDOFF — briefly shimmer a container after a data swap
   ========================================================================== */
export function shimmer(container) {
  if (reducedMotion()) return;
  container.classList.add('skeleton-pulse');
  window.setTimeout(() => container.classList.remove('skeleton-pulse'), 420);
}

/* ==========================================================================
   6. EXPANDING CARDS — keyboard/click toggle (non-modal)
   ========================================================================== */
export function initExpandableCards(root = document) {
  root.querySelectorAll('[data-expandable]').forEach((card) => {
    const toggle = card.querySelector('[data-expand-toggle]');
    if (!toggle) return;
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const expanded = card.classList.toggle('is-expanded');
      toggle.setAttribute('aria-expanded', String(expanded));
    });
  });
}

/* ==========================================================================
   7. THEME SQUASH — persistence + CSS hook
   ========================================================================== */
export function initThemeToggle() {
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');
  const stored = (() => {
    try {
      return window.localStorage.getItem('ment-theme');
    } catch {
      return null;
    }
  })();
  if (stored === 'light' || stored === 'dark') root.dataset.theme = stored;

  const setTheme = (next) => {
    root.dataset.theme = next;
    try {
      window.localStorage.setItem('ment-theme', next);
    } catch {
      /* storage blocked — session only */
    }
    document.dispatchEvent(new CustomEvent('ment:theme', { detail: next }));
  };

  const toggleTheme = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

  toggle?.addEventListener('click', toggleTheme);
  return { setTheme, toggleTheme };
}
