/* js/ui/navbar.js · connected: js/main.js, css/navbar.css, index.html, projects.html
   code type: ui module · exports: initNavbar
   purpose: floating pill (shrink on scroll), gliding tab, drawer, command palette, search unroll, swipe gestures · last edit 2026-12-27 */

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * @param {{ onSearch?: (query: string) => void, onReplaySignature?: () => void, toggleTheme?: () => void }} hooks
 */
export function initNavbar({ onSearch = null, onReplaySignature = null, toggleTheme = null } = {}) {
  const shell = document.getElementById('navShell');
  const tabs = Array.from(document.querySelectorAll('.nav-tab'));
  const indicator = document.getElementById('navIndicator');
  const navDrawer = document.getElementById('mobileDrawer');
  const menuTrigger = document.getElementById('menuTrigger');
  const scrim = document.getElementById('drawerBackdrop');
  const cmdModal = document.getElementById('cmdModal');
  const cmdTrigger = document.getElementById('cmdBtn');
  const navSearch = document.getElementById('navSearch');
  const searchToggle = document.getElementById('navSearchToggle');
  const searchInput = document.getElementById('navSearchInput');
  const searchCount = document.getElementById('searchCount');
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  const toastUndo = document.getElementById('toastUndo');
  const page = document.body.dataset.page || 'home';

  /* ------------------------------------------------------------------------
     1. Floating pill — shrink on scroll, collapse title
     ------------------------------------------------------------------------ */
  // Cache the hero height OUTSIDE scroll/rAF — reading offsetHeight per frame
  // forces a reflow on every scroll event. Re-measured on resize via a single
  // rAF (reads & writes separated; no synchronous layout work in the listener).
  const heroEl = document.getElementById('home');
  let heroH = heroEl ? heroEl.offsetHeight : window.innerHeight;
  let scrollQueued = false;
  let lastScrolled = null;
  let lastPastCta = null;
  let heroResizePending = false;
  const remeasureHero = () => {
    if (heroResizePending) return;
    heroResizePending = true;
    requestAnimationFrame(() => {
      heroResizePending = false;
      if (!heroEl) return;
      const next = heroEl.offsetHeight;
      if (next !== heroH) {
        heroH = next;
        // Re-evaluate the CTA collapse class once on the new height.
        const pastCta = window.scrollY > heroH * 0.15;
        if (pastCta !== lastPastCta) {
          lastPastCta = pastCta;
          document.body.classList.toggle('is-past-hero-cta', pastCta);
        }
      }
    });
  };
  window.addEventListener('resize', remeasureHero, { passive: true });

  const onScroll = () => {
    if (scrollQueued || document.hidden) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      if (document.hidden) return;
      const y = window.scrollY;
      const scrolled = y > 24;
      if (scrolled !== lastScrolled) {
        lastScrolled = scrolled;
        shell?.classList.toggle('is-scrolled', scrolled);
      }
      // Rule 3: past 15% of the hero the Explore Work pill collapses to a cue.
      const pastCta = y > heroH * 0.15;
      if (pastCta !== lastPastCta) {
        lastPastCta = pastCta;
        document.body.classList.toggle('is-past-hero-cta', pastCta);
      }
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) onScroll();
  });
  onScroll();

  /* ------------------------------------------------------------------------
     2. Gliding tab indicator
     ------------------------------------------------------------------------ */
  const moveIndicator = (tab) => {
    if (!indicator || !tab) return;
    const parent = tab.parentElement.getBoundingClientRect();
    const rect = tab.getBoundingClientRect();
    indicator.style.setProperty('--ind-w', `${rect.width}px`);
    indicator.style.setProperty('--ind-x', `${rect.left - parent.left}px`);
    indicator.classList.remove('is-hidden');
  };

  const setActiveTab = (key) => {
    tabs.forEach((t) => {
      const on = t.dataset.tab === key;
      t.classList.toggle('is-active', on);
      if (on) t.setAttribute('aria-current', 'true');
      else t.removeAttribute('aria-current');
    });
    const active = tabs.find((t) => t.dataset.tab === key);
    if (active) moveIndicator(active);
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => setActiveTab(tab.dataset.tab));
  });

  // Mark the tab matching this page (nav uses data-tab="home" for index and "work" for projects.html)
  const initial = tabs.find((t) => t.classList.contains('is-active')) || tabs[0];
  // On projects.html there is no section spy — keep the Work tab lit.
  if (page === 'projects') setActiveTab('work');
  if (initial) setActiveTab(initial.dataset.tab);
  // Resize → re-measure the active tab inside ONE rAF (never synchronously in the
  // resize listener — that forces layout on every resize event).
  let indResizePending = false;
  window.addEventListener('resize', () => {
    if (indResizePending) return;
    indResizePending = true;
    requestAnimationFrame(() => {
      indResizePending = false;
      const active = tabs.find((t) => t.classList.contains('is-active'));
      if (active) moveIndicator(active);
    });
  }, { passive: true });

  // Section spy on index.html: highlight nav tab as sections scroll through view
  if (page === 'home' && 'IntersectionObserver' in window) {
    const map = { home: 'home', stats: 'work', work: 'work', about: 'about', contact: 'contact' };
    const sections = Object.keys(map)
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          setActiveTab(map[entry.target.id] || 'home');
        });
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* ------------------------------------------------------------------------
     3. Overlay helpers — drawer, scrim, command palette
     ------------------------------------------------------------------------ */
  let lastFocus = null;

  const closeOverlays = () => {
    const wasOpen = navDrawer?.classList.contains('is-open') || cmdModal?.classList.contains('is-open');
    navDrawer?.classList.remove('is-open');
    scrim?.classList.remove('is-open');
    cmdModal?.classList.remove('is-open');
    menuTrigger?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
    if (wasOpen && lastFocus) lastFocus.focus?.();
  };

  const openNavDrawer = () => {
    lastFocus = document.activeElement;
    navDrawer?.classList.add('is-open');
    scrim?.classList.add('is-open');
    menuTrigger?.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-locked');
    navDrawer?.querySelector('a, button')?.focus();
  };

  menuTrigger?.addEventListener('click', () => {
    if (navDrawer?.classList.contains('is-open')) closeOverlays();
    else openNavDrawer();
  });

  document.getElementById('closeMobileDrawer')?.addEventListener('click', closeOverlays);
  navDrawer?.querySelectorAll('.drawer__link').forEach((a) => a.addEventListener('click', closeOverlays));
  scrim?.addEventListener('click', closeOverlays);

  /* Drawer edge swipe-back: drag right past 70px to dismiss */
  if (navDrawer) {
    let startX = 0;
    let startY = 0;
    let tracking = false;
    navDrawer.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      tracking = true;
    }, { passive: true });
    navDrawer.addEventListener('touchmove', (e) => {
      if (!tracking) return;
      const t = e.touches[0];
      const dx = t.clientX - startX;
      const dy = Math.abs(t.clientY - startY);
      if (dx > 70 && dy < 60) {
        tracking = false;
        closeOverlays();
      }
    }, { passive: true });
    navDrawer.addEventListener('touchend', () => { tracking = false; }, { passive: true });
  }

  /* Swipe left/right between pages (home ↔ projects) */
  let swipeStart = null;
  document.addEventListener('touchstart', (e) => {
    if (e.target.closest('.tray-chip, .search-unroll, .drawer, .cmd-modal, input, textarea')) {
      swipeStart = null;
      return;
    }
    const t = e.touches[0];
    swipeStart = { x: t.clientX, y: t.clientY, time: performance.now() };
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (!swipeStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - swipeStart.x;
    const dy = t.clientY - swipeStart.y;
    const dt = performance.now() - swipeStart.time;
    swipeStart = null;
    if (dt > 500 || Math.abs(dx) < 90 || Math.abs(dy) > 60) return;
    if (dx < 0 && page === 'home') window.location.href = 'projects.html';
    if (dx > 0 && page === 'projects') window.location.href = 'index.html';
  }, { passive: true });

  /* ------------------------------------------------------------------------
     4. Command palette (Cmd/Ctrl+K, hold trigger, G-prefixed shortcuts)
     ------------------------------------------------------------------------ */
  const openCmd = () => {
    lastFocus = document.activeElement;
    closeOverlays();
    cmdModal?.classList.add('is-open');
    scrim?.classList.add('is-open');
    document.body.classList.add('is-locked');
    cmdModal?.querySelector('.cmd-item')?.focus();
  };

  const toggleCmd = () => {
    if (cmdModal?.classList.contains('is-open')) closeOverlays();
    else openCmd();
  };

  cmdTrigger?.addEventListener('click', toggleCmd);
  document.getElementById('closeCmd')?.addEventListener('click', closeOverlays);
  // Hold trigger on the command button (pointerdown ≥ 350ms opens palette)
  if (cmdTrigger) {
    let holdTimer = 0;
    cmdTrigger.addEventListener('pointerdown', () => {
      holdTimer = window.setTimeout(openCmd, 350);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) =>
      cmdTrigger.addEventListener(ev, () => window.clearTimeout(holdTimer))
    );
  }

  cmdModal?.addEventListener('click', (e) => {
    if (e.target === cmdModal) closeOverlays();
  });

  const runAction = (action) => {
    closeOverlays();
    const smooth = reducedMotion() ? 'auto' : 'smooth';
    if (action === 'top') window.scrollTo({ top: 0, behavior: smooth });
    if (action === 'work') {
      if (page === 'projects') document.getElementById('projectGrid')?.scrollIntoView({ behavior: smooth });
      else document.getElementById('work')?.scrollIntoView({ behavior: smooth });
    }
    if (action === 'projects') {
      if (page === 'projects') document.getElementById('projectGrid')?.scrollIntoView({ behavior: smooth });
      else window.location.href = 'projects.html';
    }
    if (action === 'theme') toggleTheme?.();
    if (action === 'replay') onReplaySignature?.();
    if (action === 'search') searchToggle?.click();
  };

  cmdModal?.querySelectorAll('.cmd-item').forEach((btn) => {
    btn.addEventListener('click', () => runAction(btn.dataset.action));
  });

  let gPressed = 0;
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      toggleCmd();
      return;
    }
    if (e.key === 'Escape') {
      closeOverlays();
      navSearch?.classList.remove('is-open');
      searchToggle?.setAttribute('aria-expanded', 'false');
      searchInput?.blur();
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key.toLowerCase() === 'g') {
      gPressed = performance.now();
      return;
    }
    if (performance.now() - gPressed < 900) {
      const k = e.key.toLowerCase();
      if (k === 'h') { window.location.href = 'index.html'; gPressed = 0; }
      if (k === 'w' || k === 'p') { window.location.href = 'projects.html'; gPressed = 0; }
      if (k === 'c') { document.getElementById('contact')?.scrollIntoView(); gPressed = 0; }
      return;
    }
    if (e.key.toLowerCase() === 't') { toggleTheme?.(); }
    if (e.key.toLowerCase() === 'r') { onReplaySignature?.(); }
    if (e.key === '/') { e.preventDefault(); setSearchOpen(true); }
  });

  /* ------------------------------------------------------------------------
     5. Nav search — the ONE search control, expanding inline in the pill row
     ------------------------------------------------------------------------ */
  searchToggle?.setAttribute('aria-expanded', 'false');

  const setSearchOpen = (open) => {
    navSearch?.classList.toggle('is-open', open);
    searchToggle?.setAttribute('aria-expanded', String(open));
    if (open) window.setTimeout(() => searchInput?.focus(), 120);
    else if (searchInput) searchInput.blur();
  };

  const toggleSearch = () => setSearchOpen(!navSearch?.classList.contains('is-open'));

  searchToggle?.addEventListener('click', toggleSearch);

  // Escape / outside click collapses the inline search
  document.addEventListener('pointerdown', (e) => {
    if (!navSearch?.classList.contains('is-open')) return;
    if (!navSearch.contains(e.target)) setSearchOpen(false);
  });

  let searchTimer = 0;
  searchInput?.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => onSearch?.(searchInput.value), 110);
  });

  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setSearchOpen(false);
      document.getElementById('work')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  });

  /* ------------------------------------------------------------------------
     6. Toast + animated undo
     ------------------------------------------------------------------------ */
  let toastTimer = 0;
  const hideToast = () => toast?.classList.remove('is-open');
  const showToast = (message, onUndo = null) => {
    if (!toast || !toastMsg) return;
    toastMsg.textContent = message;
    toast.classList.add('is-open');
    toastUndo.hidden = !onUndo;
    toastUndo.onclick = () => {
      onUndo?.();
      hideToast();
    };
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(hideToast, 4200);
  };

  return {
    showToast,
    hideToast,
    setSearchCount(text) {
      if (searchCount) searchCount.textContent = text;
    },
    closeOverlays,
    setActiveTab,
  };
}
