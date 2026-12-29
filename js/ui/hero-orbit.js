/* js/ui/hero-orbit.js · connected: js/main.js, css/hero-stage.css, index.html
   code type: ui module · exports: initHeroOrbit
   purpose: hero stage — portrait cutout skeleton handoff + subtle pointer parallax · last edit 2026-12-27 */

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Hero stage behaviour. Orbit cards were removed by design: the hero is now a
 * focused editorial composition (signature + portrait + copy).
 * @param {{ onOpenProject?: (project: object) => void }} hooks
 */
export function initHeroOrbit({ onOpenProject = null } = {}) {
  void onOpenProject;
  const stage = document.getElementById('orbitStage');
  const portrait = document.getElementById('portrait');
  const portraitImg = document.getElementById('portraitImg');
  if (!stage) return { refreshTheme() { } };

  /* ------------------------------------------------------------------------
     1. PORTRAIT — skeleton handoff → fade in when decoded
     ------------------------------------------------------------------------ */
  if (portrait && portraitImg) {
    const reveal = () => {
      portrait.classList.remove('is-skeleton');
      portraitImg.classList.remove('is-loading');
      portraitImg.dataset.loaded = 'true';
    };
    if (portraitImg.complete && portraitImg.naturalWidth > 0) {
      reveal();
    } else {
      portrait.classList.add('is-skeleton');
      portraitImg.classList.add('is-loading');
      portraitImg.addEventListener('load', reveal, { once: true });
      portraitImg.addEventListener('error', () => {
        portrait.classList.remove('is-skeleton');
        portrait.hidden = true;
      }, { once: true });
    }
  }

  /* ------------------------------------------------------------------------
     2. POINTER PARALLAX — Rule 5: keep travel subtle (< 6–10px max).
        Portrait near (up to 8px X / 6px Y), signature far (up to 4px X / 3px Y),
        opposite directions so the layers separate without floating.
     ------------------------------------------------------------------------ */
  const signature = document.getElementById('heroSignature');

  if (!reducedMotion()) {
    let raf = 0;
    let nx = 0;
    let ny = 0;

    const SIG_MAX_X = 4;
    const SIG_MAX_Y = 3;
    const PORT_MAX_X = 8;
    const PORT_MAX_Y = 6;

    // Cache the stage rect OUTSIDE pointermove — reading it per move forces a
    // reflow on every pointer sample. Re-measured (debounced) on resize only.
    let rect = stage.getBoundingClientRect();
    let resizeT = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeT);
      resizeT = window.setTimeout(() => { rect = stage.getBoundingClientRect(); }, 150);
    }, { passive: true });

    const apply = () => {
      raf = 0;
      signature?.style.setProperty('--sig-drift-x', `${(nx * SIG_MAX_X).toFixed(1)}px`);
      signature?.style.setProperty('--sig-drift-y', `${(ny * SIG_MAX_Y).toFixed(1)}px`);
      portrait?.style.setProperty('--drift-x', `${(-nx * PORT_MAX_X).toFixed(1)}px`);
      portrait?.style.setProperty('--drift-y', `${(-ny * PORT_MAX_Y).toFixed(1)}px`);
    };

    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (!rect.width || !rect.height) return;
      nx = (e.clientX - rect.left) / rect.width - 0.5;
      ny = (e.clientY - rect.top) / rect.height - 0.5;
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });

    stage.addEventListener('pointerleave', () => {
      nx = 0;
      ny = 0;
      if (!raf) raf = requestAnimationFrame(apply);
    });
  }

  return { refreshTheme() { } };
}
