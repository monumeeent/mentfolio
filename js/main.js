/* js/main.js · connected: all js/motion/*, js/ui/*, js/data/projects.js, index.html, projects.html
   code type: entry module · exports: boot (implicit side effect on DOMContentLoaded)
   purpose: page bootstrapper — theme, low-power flag, project grids, drawer, filters, wiring · last edit 2026-12-27 */

import { PROJECTS, PROFILE, CATEGORIES, INDEX_SLIPS, filterProjects, getProject, projectTelemetry } from './data/projects.js';
/* CATEGORIES is exported for consumers that build filter bars dynamically. */
import { initSignatureRope } from './motion/signature-rope.js';
import { initAmbientCanvas, detectLowPower } from './motion/ambient-canvas.js';
import { initPreviewStage } from './motion/preview-stage.js';
import { initSignatureRail } from './motion/signature-rail.js';
import { initPrismGrid } from './motion/prism-grid.js';
import { initHeroMeta } from './ui/hero-meta.js';
import {
  initMagneticButtons,
  initSpotlights,
  initReveal,
  initThemeToggle,
  flipSort,
  shimmer,
} from './motion/interactions.js';
import { initNavbar } from './ui/navbar.js';
import { initHeroOrbit } from './ui/hero-orbit.js';
import { initFocusTray } from './ui/focus-tray.js';
import { initContactForm } from './ui/contact-form.js';
import { initCardMotifs } from './ui/card-motifs.js';
import { initSignalExit } from './ui/signal-exit.js';

const page = document.body.dataset.page || 'home';
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==========================================================================
   1. LOW-POWER FLAG — set before first paint where possible
   ========================================================================== */
const lowPower = detectLowPower();
if (lowPower) document.documentElement.classList.add('low-power');

/* ==========================================================================
   2. PROJECT GRID RENDERING (index featured + projects.html full index)
   ========================================================================== */
function createProjectCard(project, { lead = false } = {}) {
  const card = document.createElement('article');
  card.className = `glass-card project-card ${lead ? 'project-card--lead' : (project.span || 'span-6')} is-entering`;
  card.dataset.projectId = project.id;
  card.dataset.category = project.category;
  card.dataset.motif = project.id;
  card.dataset.tilt = 'true';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `${project.title} — ${project.tag}. Open details.`);

  const cover = document.createElement('div');
  cover.className = 'project-card__cover';
  const img = document.createElement('img');
  img.src = project.cover;
  img.alt = `${project.title} preview`;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.width = 800;
  img.height = 500;
  cover.appendChild(img);

  const body = document.createElement('div');
  body.className = 'project-card__body';

  const meta = document.createElement('div');
  meta.className = 'project-card__meta';
  const tag = document.createElement('span');
  tag.className = 'kicker';
  tag.textContent = project.tag;
  const year = document.createElement('span');
  year.className = 'kicker';
  year.textContent = project.year;
  meta.append(tag, year);

  const title = document.createElement('h3');
  title.className = 'project-card__title';
  title.textContent = project.title;

  const desc = document.createElement('p');
  desc.className = 'project-card__desc';
  desc.textContent = project.description;

  body.append(meta, title, desc);

  const foot = document.createElement('div');
  foot.className = 'project-card__foot';
  const stack = document.createElement('span');
  stack.textContent = project.stack;
  const open = document.createElement('span');
  open.textContent = 'Open →';
  foot.append(stack, open);

  card.append(cover, body, foot);
  return card;
}

function mountGrid(gridEl, list) {
  gridEl.textContent = '';

  // Full index (projects.html): MENT leads as a 12-col slot; the rest keep
  // their editorial 7/5 and 6/6 rhythm so the grid never reads as rigid 2x3.
  const leadId = 'ment';
  const hasLead = list.some((p) => p.id === leadId);

  list.forEach((project) => {
    const lead = hasLead && project.id === leadId;
    gridEl.appendChild(createProjectCard(project, { lead }));
  });

  window.setTimeout(() => {
    gridEl.querySelectorAll('.is-entering').forEach((el) => el.classList.remove('is-entering'));
  }, 520);
}

/* ==========================================================================
   2b. ZERO-BOX INDEX LEDGER + ONE STICKY RIGHT-COLUMN STAGE (home)
   Typographic rows (no card boxes) whose active/hovered row projects its
   diagram into a single sticky stage. The queue strip reorders rows in place.
   ========================================================================== */
function createIndexRow(project, pos) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'index-row is-entering';
  row.dataset.projectId = project.id;
  row.dataset.category = project.category;
  row.dataset.lowram = String(!!project.lowRam);
  row.dataset.static = String(!!project.zeroCostStatic);
  // Native <button> keeps its implicit button role (listitem on a button is invalid ARIA);
  // the ledger itself is a role=list of rows, so wrap semantics stay intact.
  row.setAttribute('aria-label', `${project.title} — ${project.tag}. ${project.short}. Open case study.`);

  const idx = document.createElement('span');
  idx.className = 'index-row__idx';
  idx.textContent = String(pos).padStart(2, '0');

  const title = document.createElement('span');
  title.className = 'index-row__title';
  title.textContent = project.title;

  const thesis = document.createElement('span');
  thesis.className = 'index-row__thesis';
  thesis.textContent = project.short;

  const stack = document.createElement('span');
  stack.className = 'index-row__stack';
  stack.textContent = project.stack;

  const year = document.createElement('span');
  year.className = 'index-row__year';
  year.textContent = project.year;

  const open = document.createElement('span');
  open.className = 'index-row__open';
  open.textContent = 'Open';

  row.append(idx, title, thesis, stack, year, open);
  return row;
}

function mountLedger(ledgerEl, list) {
  ledgerEl.textContent = '';
  list.forEach((project, i) => ledgerEl.appendChild(createIndexRow(project, i + 1)));
  window.setTimeout(() => {
    ledgerEl.querySelectorAll('.is-entering').forEach((el) => el.classList.remove('is-entering'));
  }, 520);
}

function initIndexStage() {
  const ledger = document.getElementById('indexLedger');
  const img = document.getElementById('indexStageImg');
  const cap = document.getElementById('indexStageCap');
  const stack = document.getElementById('indexStageStack');
  const frame = document.getElementById('indexStageFrame');
  if (!ledger || !img) return { setActive() {} };

  // Shared-element preview controller: crossfade + pointer-velocity skew,
  // debounced sweeps, cancellable swaps (see js/motion/preview-stage.js).
  return initPreviewStage({
    ledger,
    img,
    cap,
    stack,
    frame,
    coverFor: (id) => {
      const p = getProject(id);
      return p ? { title: p.title, cover: p.cover, stack: p.stack } : null;
    },
  });
}

/* ---- keyboard ledger navigation: ArrowUp / ArrowDown move, Enter opens ---- */
function initLedgerKeyboard({ onOpen }) {
  const ledger = document.getElementById('indexLedger');
  if (!ledger) return;
  ledger.addEventListener('keydown', (e) => {
    const rows = Array.from(ledger.querySelectorAll('.index-row'));
    const i = rows.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      rows[(i + 1 + rows.length) % rows.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      rows[(i - 1 + rows.length) % rows.length]?.focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      const row = e.target.closest?.('.index-row');
      if (!row) return;
      e.preventDefault();
      onOpen?.(getProject(row.dataset.projectId));
    }
  });
}

/* ==========================================================================
   3. PROJECT DETAIL DRAWER
   ========================================================================== */
function initProjectDrawer() {
  const drawer = document.getElementById('projectDrawer');
  const scrim = document.getElementById('drawerBackdrop');
  const closeBtn = document.getElementById('closeDrawer');
  if (!drawer) return { open() { }, close() { } };

  let lastFocus = null;

  const open = (project) => {
    if (!project) return;
    lastFocus = document.activeElement;

    const tag = drawer.querySelector('#drawerTag');
    const title = drawer.querySelector('#drawerTitle');
    const desc = drawer.querySelector('#drawerDesc');
    const cover = drawer.querySelector('#drawerCover');
    const coverImg = drawer.querySelector('#drawerCoverImg');
    const meta = drawer.querySelector('#drawerMeta');
    const actions = drawer.querySelector('#drawerActions');

    if (tag) tag.textContent = `${project.tag} · ${project.year}`;
    if (title) title.textContent = project.title;
    if (desc) desc.textContent = project.description;

    if (cover && coverImg) {
      if (project.cover) {
        coverImg.src = project.cover;
        coverImg.alt = `${project.title} preview`;
        cover.hidden = false;
      } else {
        cover.hidden = true;
      }
    }

    if (meta) {
      meta.textContent = '';
      const rows = [
        ['Stack', project.stack],
        ['Year', project.year],
        ['Status', project.status || 'Live'],
        ['Category', project.category],
        ['Maker', PROFILE.handle],
      ];
      rows.forEach(([k, v]) => {
        const row = document.createElement('div');
        row.className = 'detail__meta-row';
        const key = document.createElement('span');
        key.textContent = k;
        const val = document.createElement('span');
        val.textContent = v;
        row.append(key, val);
        meta.appendChild(row);
      });
    }

    if (actions) {
      actions.textContent = '';
      (project.links || []).forEach((link) => {
        const a = document.createElement('a');
        a.className = 'btn btn--ghost btn--sm';
        a.href = link.url;
        if (!link.url.startsWith('#')) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        a.textContent = link.label;
        actions.appendChild(a);
      });
      const contact = document.createElement('a');
      contact.className = 'btn btn--primary btn--sm';
      contact.href = '#contact';
      contact.textContent = 'Ask about this →';
      contact.addEventListener('click', close);
      actions.appendChild(contact);
    }

    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    scrim?.classList.add('is-open');
    document.body.classList.add('is-locked');
    closeBtn?.focus();

    // Deep-link support: ?project=id
    const url = new URL(window.location.href);
    url.searchParams.set('project', project.id);
    window.history.replaceState({}, '', url);
  };

  const close = () => {
    if (!drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    scrim?.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    const url = new URL(window.location.href);
    if (url.searchParams.has('project')) {
      url.searchParams.delete('project');
      window.history.replaceState({}, '', url);
    }
    // Return focus BEFORE hiding from AT (aria-hidden on a focused subtree
    // is an a11y violation).
    lastFocus?.focus?.();
    drawer.setAttribute('aria-hidden', 'true');
  };

  closeBtn?.addEventListener('click', close);
  scrim?.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  // Simple focus trap inside the drawer
  drawer.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusables = drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  // Delegated card activation (click + keyboard)
  document.addEventListener('click', (e) => {
    const card = e.target.closest('[data-project-id]');
    if (!card || e.target.closest('.tray-chip')) return;
    open(getProject(card.dataset.projectId));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest?.('.project-card');
    if (!card) return;
    e.preventDefault();
    open(getProject(card.dataset.projectId));
  });

  return { open, close };
}

/* ==========================================================================
   4. FILTER + SEARCH STATE (index.html featured grid / projects.html full)
   ========================================================================== */
function initProjectGrids() {
  const grid = document.getElementById('projectGrid');
  const isFullPage = page === 'projects';
  const ledger = document.getElementById('indexLedger');
  const useLedger = !isFullPage && !!ledger; // home → zero-box index
  if (!grid && !useLedger) return { setQuery() { }, setCategory() { } };

  const list = isFullPage ? PROJECTS.slice() : PROJECTS.slice(0, 6);
  const fullList = PROJECTS.slice();

  let state = { category: 'all', query: '' };
  const emptyState = document.getElementById('gridEmpty');
  const countEl = document.getElementById('searchCount');
  const total = isFullPage ? fullList.length : list.length;

  // Home ledger holds an editable reading order; the queue strip reorders it.
  let homeOrder = list.map((p) => p.id);
  const stageCtl = useLedger ? initIndexStage() : null;

  const visibleHome = () => {
    let filtered = list.filter((p) => {
      const matchCat = state.category === 'all' || p.category === state.category;
      if (!matchCat) return false;
      const q = state.query.trim().toLowerCase();
      if (!q) return true;
      return [p.title, p.tag, p.short, p.description, p.stack, p.category]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
    filtered.sort((a, b) => homeOrder.indexOf(a.id) - homeOrder.indexOf(b.id));
    return filtered;
  };

  const render = () => {
    if (useLedger) {
      const rows = visibleHome();
      if (countEl) countEl.textContent = `${rows.length} / ${total} shown`;
      if (!rows.length) {
        ledger.textContent = '';
        if (emptyState) emptyState.hidden = false;
        return;
      }
      if (emptyState) emptyState.hidden = true;
      mountLedger(ledger, rows);
      const first = ledger.querySelector('.index-row');
      if (stageCtl && first) stageCtl.setActive(first.dataset.projectId);
      return;
    }

    // Full index (projects.html): editorial card grid with MENT leading.
    let filtered = filterProjects(state).filter((p) => list.some((item) => item.id === p.id));
    const lead = filtered.find((p) => p.id === 'ment');
    if (lead) filtered = [lead, ...filtered.filter((p) => p.id !== 'ment')];
    if (countEl) countEl.textContent = `${filtered.length} / ${total} shown`;
    if (!filtered.length) {
      grid.textContent = '';
      if (emptyState) emptyState.hidden = false;
      return;
    }
    if (emptyState) emptyState.hidden = true;
    mountGrid(grid, filtered);
  };

  render();

  /* Filter buttons */
  const filterBar = document.getElementById('filterBar');
  if (filterBar) {
    // Build buttons from CATEGORIES so the data module stays the single source of truth
    filterBar.textContent = '';
    CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-btn';
      btn.dataset.filter = cat.id;
      btn.setAttribute('aria-pressed', String(cat.id === 'all'));
      btn.textContent = cat.label;
      filterBar.appendChild(btn);
    });
  }
  filterBar?.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBar.querySelectorAll('.filter-btn').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      state.category = btn.dataset.filter;
      if (isFullPage) flipSort(grid, render);
      else {
        shimmer(grid || ledger);
        render();
      }
    });
  });

  /* Sort (projects.html only): newest / name / category */
  const sortSelect = document.getElementById('sortSelect');
  const applySort = (mode) => {
    // Reorder both the displayed list and the source data so chips/index stay in sync
    const sorter = (a, b) => {
      if (mode === 'name') return a.title.localeCompare(b.title);
      if (mode === 'category') return a.category.localeCompare(b.category) || a.title.localeCompare(b.title);
      return Number(b.year) - Number(a.year);
    };
    list.sort(sorter);
    if (isFullPage) fullList.sort(sorter);
  };

  sortSelect?.addEventListener('change', () => {
    applySort(sortSelect.value);
    flipSort(grid, render);
  });

  return {
    setQuery(q) {
      state.query = q || '';
      render();
      return useLedger ? visibleHome().length : filterProjects(state).length;
    },
    setCategory(cat) {
      state.category = cat || 'all';
      render();
    },
    // Queue strip (home): reorder the ledger in place by the given id order
    setOrder(orderedIds) {
      if (!useLedger) return;
      homeOrder = orderedIds;
      render();
    },
    getOrder: () => (useLedger ? homeOrder.slice() : []),
    getState: () => ({ ...state }),
  };
}

/* ==========================================================================
   5. STATIC COPY FILL (index slips, year, email) — keeps HTML lean
   ========================================================================== */
function fillStaticCopy() {
  renderIndexSlips();

  // Year stamp
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  // Email links — only real <a> elements; containers (e.g. the .signal-exit
  // footer) also carry data-email and must never have their children wiped.
  document.querySelectorAll('a[data-email]').forEach((el) => {
    el.href = `mailto:${PROFILE.email}`;
    el.textContent = PROFILE.email;
  });
}

/* ==========================================================================
   5b. SPECIMEN / INDEX SLIPS — luggage-tag row that teleports into #work
   ========================================================================== */
function renderIndexSlips() {
  const root = document.getElementById('indexSlips');
  if (!root) return;
  root.textContent = '';

  INDEX_SLIPS.forEach((slip) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slip';
    btn.dataset.slipTarget = slip.target;
    btn.setAttribute('aria-label', `${slip.serial} — ${slip.title}: ${slip.spec}. Jump to this build.`);

    const tag = document.createElement('span');
    tag.className = 'slip__head';
    tag.textContent = slip.serial;

    const body = document.createElement('span');
    body.className = 'slip__body';

    const title = document.createElement('span');
    title.className = 'slip__title';
    title.textContent = slip.title;

    const spec = document.createElement('span');
    spec.className = 'slip__spec';
    spec.textContent = slip.spec;

    body.append(title, spec);
    btn.append(tag, body);
    root.appendChild(btn);
  });

  // Scroll-scrubbed teleport: scroll to the matching project in #work.
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-slip-target]');
    if (!btn) return;
    const target = btn.dataset.slipTarget;
    // Filter the grid to the build then scroll it into view (falls back to #work)
    window.location.hash = '';
    const work = document.getElementById('work');
    const card = document.querySelector(`.index-row[data-project-id="${target}"], .project-card[data-project-id="${target}"]`);
    if (card) card.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
    else work?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  });
}

/* ==========================================================================
   5c. PHILOSOPHY AXIOM LENSES — [03]/[04] double as filter lenses on the 01 ledger
   ========================================================================== */
function initAxiomLenses() {
  const lenses = document.querySelectorAll('.axiom--lens[data-lens]');
  if (!lenses.length) return;

  const classFor = (key) =>
    key === 'zeroCostStatic' ? 'lens-static' : key === 'lowRam' ? 'lens-lowram' : null;

  lenses.forEach((axiom) => {
    const bodyClass = classFor(axiom.dataset.lens);
    if (!bodyClass) return;
    const toggle = () => {
      const on = document.body.classList.toggle(bodyClass);
      axiom.classList.toggle('is-on', on);
      axiom.setAttribute('aria-pressed', String(on));
    };
    axiom.addEventListener('click', toggle);
    axiom.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  });
}

/* ==========================================================================
   5d. SPLIT-PLANE TELEMETRY — hover / focus / select a build → hero + rail react
   Card / row → project.telemetry (js/data/projects.js) → CSS custom properties
   on the hero stage via the signature-rail controller. No layout reads here.
   ========================================================================== */
function initHeroTelemetry(rail) {
  if (!rail?.setTarget) return;
  const SELECTOR = '.index-row[data-project-id], .project-card[data-project-id], .slip[data-slip-target]';

  const targetFor = (el) => {
    const card = el?.closest?.(SELECTOR);
    if (!card) return null;
    const id = card.dataset.projectId || card.dataset.slipTarget;
    return projectTelemetry(id);
  };

  const onEnter = (e) => {
    const t = targetFor(e.target);
    if (t) rail.setTarget(t);
  };

  const onLeave = (e) => {
    const t = targetFor(e.target);
    if (t) rail.resetTarget();
  };

  const onFocus = (e) => {
    const t = targetFor(e.target);
    if (t) rail.setTarget(t);
  };

  const onBlur = (e) => {
    const t = targetFor(e.target);
    if (t) rail.resetTarget();
  };

  const onClick = (e) => {
    const t = targetFor(e.target);
    if (t) rail.setTarget(t);
  };

  const onKey = (e) => {
    if (e.key === 'Escape') rail.resetTarget();
  };

  document.addEventListener('pointerenter', onEnter, true);
  document.addEventListener('pointerleave', onLeave, true);
  document.addEventListener('focusin', onFocus, true);
  document.addEventListener('focusout', onBlur, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKey, true);
}

/* ==========================================================================
   6. BOOT
   ========================================================================== */
function boot() {
  fillStaticCopy();
  document.documentElement.classList.remove('js-pending');
  document.body.classList.remove('js-pending');

  const theme = initThemeToggle();
  const canvas = initAmbientCanvas(document.getElementById('particleCanvas'));

  // Theme changes re-tint the canvas palette
  document.addEventListener('ment:theme', () => canvas.refreshTheme());

  const drawer = initProjectDrawer();
  const grids = initProjectGrids();

  // Full-page scroll rope (#scrollRopeLayer, page-wide) runs on home too; the
  // hero signature stays owned by initSignatureRail, so the rope module's own
  // signature/write-mask is skipped on home (skipSignature) while its rope and
  // geometry still anchor to the signature's "r" tail.
  const signature = initSignatureRope({ skipSignature: page === 'home' });

  const nav = initNavbar({
    onSearch: (query) => {
      // Search filters whichever grid is on this page (featured on home, full index on projects)
      const mainCount = document.getElementById('searchCount');
      const count = grids.setQuery(query);
      const total = page === 'projects' ? PROJECTS.length : Math.min(6, PROJECTS.length);
      if (mainCount) mainCount.textContent = `${count} / ${total} shown`;
      if (page === 'home' && query && count === 0) {
        // Nothing on the featured grid matched — offer to jump to the full index
        nav.showToast('No featured match — open All Projects to see every build', () => {
          window.location.href = 'projects.html';
        });
      }
    },
    onReplaySignature: () => signature.play(),
    toggleTheme: theme.toggleTheme,
  });

  if (page === 'home') {
    initHeroOrbit({ onOpenProject: drawer.open });

    // Signature → hairline-rail morph (replaces the old bust cloud/blob): at
    // scroll 0 the real signature.svg sits centred over the portrait; scrolling
    // unspools its tail into the 1px coordinate rail on the right edge.
    // Layout is cached on (debounced) resize; scroll only writes GPU props.
    const rail = initSignatureRail({
      sigEl: document.getElementById('heroSignature'),
      stage: document.getElementById('orbitStage'),
      railEl: document.getElementById('heroRail'),
    });

    // Split-plane telemetry: hover/focus/select a build row or index card →
    // push its tint + rail target to the hero stage (CSS custom properties,
    // zero layout reads). Reset on pointerleave / blur / Escape.
    initHeroTelemetry(rail);

    // Prism Grid follows the dark ⇄ light theme: re-read tokens + repaint.
    const prism = initPrismGrid({
      canvas: document.getElementById('heroPrismGrid'),
      host: document.getElementById('orbitStage'),
    });
    document.addEventListener('ment:theme', () => prism.refreshTheme?.());

    // Hero edge micro-metadata: live clock + scroll index (00 / 04) + rail
    initHeroMeta({ showToast: nav.showToast });

    // Keyboard ledger navigation: ArrowUp / ArrowDown move, Enter opens
    initLedgerKeyboard({ onOpen: drawer.open });

    // Queue strip: hairline reorder strip that reorders the 01 ledger in place
    initFocusTray({
      ids: grids.getOrder(),
      titleFor: (id) => getProject(id)?.title || id,
      showToast: nav.showToast,
      onReorder: (orderedIds) => grids.setOrder(orderedIds),
    });
    initContactForm({ showToast: nav.showToast });
    initAxiomLenses();
  }

  // THE SIGNAL EXIT footer — both pages: kinetic strip, telemetry re-frame,
  // cursor-reactive slab and the one-shot hold/drag exit pill.
  initSignalExit(document.querySelector('.signal-exit'), { showToast: nav.showToast });

  initReveal(document);
  initSpotlights(document);
  initMagneticButtons(document);
  initCardMotifs(document);

  // Respect the URL's ?project= deep link on load (projects.html)
  if (page === 'projects') {
    const requested = new URLSearchParams(window.location.search).get('project');
    if (requested) {
      const project = getProject(requested);
      if (project) window.setTimeout(() => drawer.open(project), 500);
    }
  }

  // Smooth-scroll in-page anchor links without hijacking normal navigation
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (href.length <= 1 || href === '#') return;
    const id = href.slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    history.replaceState({}, '', href);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
