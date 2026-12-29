/* js/ui/signal-exit.js · connected: js/main.js, js/data/projects.js, css/components.css (§10 .signal-exit)
   code type: ui module · exports: initSignalExit
   purpose: THE SIGNAL EXIT footer instrument — kinetic command strip, single re-framable
   telemetry line, cursor-reactive low-luminance MENT slab, and a one-shot drag/hold
   exit pill with a progress ring + instant keyboard fallback. Zero layout shift
   (transform/opacity only), full <a>/<button> parity, reduced-motion floor. · last edit 2026-12-28 */

import { PROFILE, PROJECTS } from '../data/projects.js';

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Destination specs for the kinetic rail. Links + copy are the ONE source of action;
 *  the telemetry line is a read-only re-frame of whichever destination is hot.
 *  Page-aware: home opens the full index; the index page links back home. */
function buildDestinations() {
  const page = document.body?.dataset.page || 'home';
  const n = PROJECTS.length;
  const newest = PROJECTS.slice().sort((a, b) => Number(b.year) - Number(a.year))[0];
  const socialOf = (id) => PROFILE.socials.find((s) => s.id === id);
  const g = socialOf('github');
  const ig = socialOf('instagram');
  const x = socialOf('x');

  const first = page === 'projects'
    ? {
        id: 'home',
        label: 'Home',
        type: 'link',
        href: 'index.html',
        cue: '↗',
        read: 'ROUTE → /index.html',
        tag: `BACK TO THE ${n}-BUILD INDEX`,
      }
    : {
        id: 'projects',
        label: 'Projects',
        type: 'link',
        href: 'projects.html',
        cue: '↗',
        read: `ROUTE → /projects.html · ${n} builds`,
        tag: `LAST SHIPPED ${newest?.year ?? '—'} · ${newest?.title ?? ''} (${newest?.status ?? 'Live'})`,
      };

  return [
    first,
    {
      id: 'github',
      label: g?.label || 'GitHub',
      type: 'link',
      href: g?.url,
      cue: '↗',
      read: `↗ ${g?.url.replace(/^https?:\/\//, '') ?? ''}`,
      tag: `@${PROFILE.handle.replace(/^@/, '')}`,
    },
    {
      id: 'instagram',
      label: ig?.label || 'Instagram',
      type: 'link',
      href: ig?.url,
      cue: '↗',
      read: `↗ ${ig?.url.replace(/^https?:\/\//, '') ?? ''}`,
      tag: `@${PROFILE.handle.replace(/^@/, '')}`,
    },
    {
      id: 'x',
      label: x?.label || 'X',
      type: 'link',
      href: x?.url,
      cue: '↗',
      read: `↗ ${x?.url.replace(/^https?:\/\//, '') ?? ''}`,
      tag: `@${PROFILE.handle.replace(/^@/, '')}`,
    },
    {
      id: 'handle',
      label: PROFILE.handle || '@monumeeent',
      type: 'copy',
      cue: '⧉',
      read: 'INVESTIGATE · COPY HANDLE',
      tag: `${PROFILE.handle}`,
      copy: PROFILE.handle,
    },
  ];
}

/** Cross-frame the telemetry slot without any reflow (fixed height, opacity/transform only). */
function makeTelemetry(slot) {
  const REST = 'SYSTEM NOMINAL · 7 BUILDS · ALL SIGNALS GREEN';
  let liveKey = null;
  const set = (dest) => {
    const text = dest ? `${dest.read}  ·  ${dest.tag}` : REST;
    if (text === liveKey) return;
    liveKey = text;
    slot.classList.add('is-live');
    window.requestAnimationFrame(() => {
      slot.textContent = text;
      window.requestAnimationFrame(() => {
        slot.classList.remove('is-live');
      });
    });
  };
  return { set };
}

function initCommandStrip(root, telemetryCtl) {
  const strip = root.querySelector('#signalExitStrip') || root.querySelector('.signal-exit__strip');
  if (!strip) return;
  const dests = buildDestinations();
  strip.textContent = '';

  dests.forEach((d, i) => {
    const idx = String(i + 1).padStart(2, '0');
    const el = document.createElement(d.type === 'copy' ? 'button' : 'a');
    el.className = 'signal-exit__item';
    el.dataset.dest = d.id;
    el.setAttribute('role', 'listitem');
    el.setAttribute('aria-label', d.type === 'copy' ? `${d.label} — copy ${d.copy}` : d.label);

    const num = document.createElement('span');
    num.className = 'signal-exit__item-num';
    num.textContent = idx;
    num.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.className = 'signal-exit__item-label';
    label.textContent = d.label;

    const cue = document.createElement('span');
    cue.className = 'signal-exit__item-cue';
    cue.textContent = d.cue;
    cue.setAttribute('aria-hidden', 'true');

    el.append(num, label, cue);

    if (d.type === 'copy') {
      el.type = 'button';
      el.addEventListener('click', () => copyText(d.copy, root));
    } else {
      el.href = d.href;
      el.target = d.href.startsWith('http') ? '_blank' : '_self';
      if (d.href.startsWith('http')) el.rel = 'noopener noreferrer';
    }

    const hot = () => telemetryCtl.set(d);
    el.addEventListener('pointerenter', hot, { passive: true });
    el.addEventListener('focusin', hot);
    el.addEventListener('pointerleave', () => telemetryCtl.set(null), { passive: true });
    el.addEventListener('focusout', () => telemetryCtl.set(null));

    strip.appendChild(el);
  });

  strip.setAttribute('role', 'list');
  strip.setAttribute('aria-label', 'Exit destinations');
}

async function copyText(text, root) {
  let ok = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    /* fall through to legacy path */
  }
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      ok = true;
    } catch {
      ok = false;
    }
  }
  const line = root.querySelector('.signal-exit__telemetry-line');
  line?.classList.add('is-copied');
  window.setTimeout(() => line?.classList.remove('is-copied'), 1400);
  root.dispatchEvent(new CustomEvent('ment:copied', { detail: { text, ok } }));
}

/** One-shot exit gesture: hold / drag-to-top fills the ring; complete copies the brief. */
function initExitPill(root, showToast) {
  const pill = root.querySelector('#signalExitPill') || root.querySelector('.signal-exit__pill');
  if (!pill) return;
  const ring = pill.querySelector('.signal-exit__ring-fg');
  const label = pill.querySelector('.signal-exit__pill-label');
  const email = root.dataset.email || PROFILE.email;

  const reduce = reducedMotion();
  const HOLD_MS = 950;

  const C = ring ? 2 * Math.PI * Number(ring.dataset.r || 16) : 0;
  if (ring) ring.dataset.c = String(C);

  const setRing = (frac) => {
    if (!ring || !C) return;
    ring.style.strokeDashoffset = String((1 - Math.max(0, Math.min(1, frac))) * C);
  };

  let holding = false;
  let raf = 0;
  let startY = 0;
  let startT = 0;

  const complete = (via) => {
    void via;
    setRing(1);
    pill.classList.add('is-done');
    if (label) label.textContent = 'COPIED ✓';
    copyText(email, root);
    showToast?.(`Contact copied — ${email}`);
    window.setTimeout(() => {
      pill.classList.remove('is-done');
      if (label) label.textContent = email;
      setRing(0);
    }, 1500);
  };

  const cancel = () => {
    holding = false;
    cancelAnimationFrame(raf);
    setRing(0);
  };

  const tick = (now) => {
    if (!holding) return;
    const frac = Math.min(1, (now - startT) / HOLD_MS);
    setRing(frac);
    if (frac >= 1) {
      holding = false;
      complete('hold');
      return;
    }
    raf = window.requestAnimationFrame(tick);
  };

  pill.addEventListener('pointerdown', (e) => {
    if (reduce) {
      complete('instant');
      return;
    }
    holding = true;
    startY = e.clientY;
    startT = performance.now();
    cancelAnimationFrame(raf);
    raf = window.requestAnimationFrame(tick);
  });

  // Drag-to-top shortcut: while holding, drifting up past threshold fires instantly.
  pill.addEventListener('pointermove', (e) => {
    if (!holding) return;
    if (startY - e.clientY > 26) {
      holding = false;
      cancelAnimationFrame(raf);
      complete('drag');
    }
  }, { passive: true });

  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
    pill.addEventListener(ev, () => {
      if (holding) cancel();
    })
  );

  // Instant keyboard fallback: Enter / Space on the focused pill.
  pill.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.repeat) return;
    e.preventDefault();
    if (reduce) {
      complete('instant');
      return;
    }
    const start = performance.now();
    const k = (now) => {
      const f = Math.min(1, (now - start) / 320);
      setRing(f);
      if (f < 1) window.requestAnimationFrame(k);
      else complete('key');
    };
    window.requestAnimationFrame(k);
  });
}

/** Cursor-reactive refraction on the MENT slab — sets --sx/--sy (CSS clamps luminance). */
function initSlabRefraction(root) {
  const slab = root.querySelector('.signal-exit__slab');
  if (!slab) return;
  if (reducedMotion()) return; // frozen static slab
  let raf = 0;
  root.addEventListener('pointermove', (e) => {
    const r = root.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
    const sy = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
    if (raf) return;
    raf = window.requestAnimationFrame(() => {
      raf = 0;
      slab.style.setProperty('--sx', `${sx.toFixed(1)}%`);
      slab.style.setProperty('--sy', `${sy.toFixed(1)}%`);
    });
  }, { passive: true });
}

/**
 * @param {HTMLElement} root the .signal-exit footer
 * @param {{ showToast?: (msg: string) => void }} deps
 */
export function initSignalExit(root = document.querySelector('.signal-exit'), { showToast = () => {} } = {}) {
  if (!root) return;

  const telemetryCtl = makeTelemetry(root.querySelector('.signal-exit__telemetry-line'));
  initCommandStrip(root, telemetryCtl);
  initExitPill(root, showToast);
  initSlabRefraction(root);
}