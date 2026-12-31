/* js/ui/signal-exit.js · connected: js/main.js, js/data/projects.js, css/components.css (§10 .signal-exit)
   code type: ui module · exports: initSignalExit
   purpose: SHUTTER TELEMETRY SCRUBBER footer —
   - kinetic command strip (01–04 links + 05 handle copy) built from PROFILE/PROJECTS
   - single fixed-height telemetry line (re-frames via opacity, never reflows)
   - hold-to-transmit email scrubber (650ms pointer hold → scaleX hairline,
     clipboard copy with fallback, aria-live status)
   - keyboard Enter/Space instant copy, ↑ TOP button honoring reduced motion
   No layout reads inside pointermove/scroll/rAF; timers + listeners torn down.
   · last edit 2026-12-31 */

import { PROFILE, PROJECTS } from '../data/projects.js';

const HOLD_MS = 650;

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/** Destination specs for the scrubber strip — all copy/handles come from PROFILE. */
function buildDestinations() {
  const page = document.body?.dataset.page || 'home';
  const n = PROJECTS.length;
  const newest = PROJECTS.slice().sort((a, b) => Number(b.year) - Number(a.year))[0];
  const socialOf = (id) => PROFILE.socials.find((s) => s.id === id);
  const g = socialOf('github');
  const ig = socialOf('instagram');
  const x = socialOf('x');
  const hrefOf = (s) => (s?.url || '').replace(/^https?:\/\//, '');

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
      read: `↗ ${hrefOf(g)}`,
      tag: PROFILE.handle,
    },
    {
      id: 'instagram',
      label: ig?.label || 'Instagram',
      type: 'link',
      href: ig?.url,
      cue: '↗',
      read: `↗ ${hrefOf(ig)}`,
      tag: PROFILE.handle,
    },
    {
      id: 'x',
      label: x?.label || 'X',
      type: 'link',
      href: x?.url,
      cue: '↗',
      read: `↗ ${hrefOf(x)}`,
      tag: PROFILE.handle,
    },
    {
      id: 'handle',
      label: PROFILE.handle || '@monumeeent',
      type: 'copy',
      cue: '⧉',
      read: 'INVESTIGATE · COPY HANDLE',
      tag: PROFILE.handle,
      copy: PROFILE.handle,
    },
  ];
}

/** Cross-frame the telemetry slot without any reflow (fixed height, opacity/transform only). */
function makeTelemetry(slot) {
  const REST = 'SYSTEM NOMINAL · 7 BUILDS · ALL SIGNALS GREEN';
  let liveKey = null;
  let raf1 = 0;
  let raf2 = 0;
  const set = (dest) => {
    if (!slot) return;
    const text = dest ? `${dest.read}  ·  ${dest.tag}` : REST;
    if (text === liveKey) return;
    liveKey = text;
    slot.classList.add('is-live');
    raf1 = window.requestAnimationFrame(() => {
      raf1 = 0;
      slot.textContent = text;
      raf2 = window.requestAnimationFrame(() => {
        raf2 = 0;
        slot.classList.remove('is-live');
      });
    });
  };
  const destroy = () => {
    if (raf1) cancelAnimationFrame(raf1);
    if (raf2) cancelAnimationFrame(raf2);
    raf1 = 0;
    raf2 = 0;
  };
  return { set, destroy };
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
      el.addEventListener('click', () => copyText(d.copy, root, telemetryCtl));
    } else {
      el.href = d.href;
      el.target = d.href.startsWith('http') ? '_blank' : '_self';
      if (d.href.startsWith('http')) el.rel = 'noopener noreferrer';
    }

    const hot = () => telemetryCtl?.set(d);
    el.addEventListener('pointerenter', hot, { passive: true });
    el.addEventListener('focusin', hot);
    el.addEventListener('pointerleave', () => telemetryCtl?.set(null), { passive: true });
    el.addEventListener('focusout', () => telemetryCtl?.set(null));

    strip.appendChild(el);
  });

  strip.setAttribute('role', 'list');
  strip.setAttribute('aria-label', 'Exit destinations');
}

async function copyText(text, root, telemetryCtl) {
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
  telemetryCtl?.set({ read: ok ? 'COPIED →' : 'COPY FAILED →', tag: text });
  return ok;
}

/**
 * Hold-to-transmit scrubber: pointerdown starts a 650ms hold; progress is a
 * GPU-composited scaleX on the hairline fill. pointerup before 650ms cancels.
 * Enter / Space on the pill copies instantly. No layout reads in rAF.
 */
function initScrubber(root, telemetryCtl, showToast) {
  const scrub = root.querySelector('.signal-exit__scrub');
  const pill = root.querySelector('#signalExitPill') || root.querySelector('.signal-exit__pill');
  const fill = root.querySelector('#signalExitScrubFill') || root.querySelector('.signal-exit__scrub-fill');
  const status = root.querySelector('#signalExitStatus') || root.querySelector('.signal-exit__sr');
  const label = pill?.querySelector('.signal-exit__pill-label');
  const hint = pill?.querySelector('.signal-exit__pill-hint');
  if (!scrub || !pill || !fill) return { destroy() { } };

  const email = root.dataset.email || PROFILE.email;
  const reduce = reducedMotion();
  const labelRest = label?.textContent || email;
  const hintRest = hint?.textContent || 'HOLD';

  let raf = 0;
  let holding = false;
  let startT = 0;
  let done = false;
  let resetTimer = 0;

  const setFill = (frac) => {
    const f = Math.max(0, Math.min(1, frac));
    fill.style.transform = `scaleX(${f.toFixed(3)})`;
  };

  const setStatus = (msg) => {
    if (status) status.textContent = msg;
  };

  const stopHold = () => {
    holding = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const release = () => {
    stopHold();
    scrub.classList.remove('is-scrubbing', 'is-holding');
    if (!done) {
      // Cancelled before completion → hairline springs back (CSS transition).
      setFill(0);
      pill.classList.remove('is-done');
    }
  };

  const complete = async () => {
    if (done) return;
    done = true;
    stopHold();
    setFill(1);
    scrub.classList.remove('is-scrubbing');
    scrub.classList.add('is-copied');
    pill.classList.add('is-done');
    if (label) label.textContent = 'COPIED ✓';
    if (hint) hint.textContent = 'COPIED';
    setStatus(`Contact copied: ${email}`);
    const ok = await copyText(email, root, telemetryCtl);
    showToast?.(ok ? `Contact copied — ${email}` : `Could not copy — ${email}`);
    if (!ok) setStatus(`Could not copy ${email}`);
    resetTimer = window.setTimeout(() => {
      resetTimer = 0;
      done = false;
      if (label) label.textContent = labelRest;
      if (hint) hint.textContent = hintRest;
      scrub.classList.remove('is-copied');
      pill.classList.remove('is-done');
      setFill(0);
      setStatus('');
    }, 1500);
  };

  const tick = (now) => {
    if (!holding) return;
    const frac = Math.min(1, (now - startT) / HOLD_MS);
    setFill(frac);
    if (frac >= 1) {
      holding = false;
      complete();
      return;
    }
    raf = window.requestAnimationFrame(tick);
  };

  const onDown = (e) => {
    if (done) return;
    if (e.button !== undefined && e.button !== 0) return;
    holding = true;
    startT = performance.now();
    scrub.classList.add('is-scrubbing');
    scrub.classList.remove('is-copied');
    scrub.classList.add('is-holding');
    if (raf) cancelAnimationFrame(raf);
    raf = window.requestAnimationFrame(tick);
  };

  const onUp = () => {
    if (holding) release();
  };

  pill.addEventListener('pointerdown', onDown);
  pill.addEventListener('pointerup', onUp);
  pill.addEventListener('pointercancel', onUp);
  pill.addEventListener('pointerleave', onUp);
  // Keyboard: Enter / Space → instant copy (no hold needed).
  pill.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.repeat) return;
    e.preventDefault();
    complete();
  });

  // Reduced motion: no scrub animation, a plain press copies immediately.
  if (reduce) {
    pill.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      complete();
    });
  }

  return {
    destroy() {
      stopHold();
      if (resetTimer) window.clearTimeout(resetTimer);
    },
  };
}

/** ↑ TOP — scrolls back to 0, honoring prefers-reduced-motion. */
function initTopButton(root) {
  const btn = root.querySelector('#signalExitTop') || root.querySelector('.signal-exit__top');
  if (!btn) return { destroy() { } };
  const onClick = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  };
  btn.addEventListener('click', onClick);
  return {
    destroy() {
      btn.removeEventListener('click', onClick);
    },
  };
}

/**
 * @param {HTMLElement} root the .signal-exit footer
 * @param {{ showToast?: (msg: string) => void }} deps
 */
export function initSignalExit(root = document.querySelector('.signal-exit'), { showToast = () => { } } = {}) {
  if (!root) return { destroy() { } };

  // Year stamps + email label come from PROFILE (single source of truth).
  root.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  const telemetryCtl = makeTelemetry(root.querySelector('.signal-exit__telemetry-line'));
  initCommandStrip(root, telemetryCtl);
  const scrubber = initScrubber(root, telemetryCtl, showToast);
  const topBtn = initTopButton(root);

  return {
    destroy() {
      telemetryCtl.destroy();
      scrubber.destroy();
      topBtn.destroy();
    },
  };
}