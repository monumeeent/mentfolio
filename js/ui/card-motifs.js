/* js/ui/card-motifs.js · connected: js/main.js, css/components.css, index.html (#projectGrid) */
/* code type: ui module · exports: initCardMotifs, markRopeBand */
/* purpose: restrained pointer micro-states on card diagrams + rope band-pass nodedata · last edit 2026-12-27 */

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Pointer micro-states: the card's cover diagram responds with a small,
 * non-glow transform driven by the shared `.motif--*` classes in components.css.
 * On hover/focus the cover lifts slightly; on reduced motion it stays still.
 */
function initCardMotifs(root) {
  if (reducedMotion()) return;

  const cards = root.querySelectorAll('.project-card');
  cards.forEach((card) => {
    const cover = card.querySelector('.project-card__cover');
    if (!cover) return;

    const onEnter = () => {
      cover.style.transform = 'translate3d(0, -2px, 0)';
    };
    const onLeave = () => {
      cover.style.transform = '';
    };

    card.addEventListener('mouseenter', onEnter);
    card.addEventListener('mouseleave', onLeave);
    card.addEventListener('focusin', onEnter);
    card.addEventListener('focusout', onLeave);
  });
}

/**
 * Mark the rope band-pass: when the scroll rope is inside the NO. 01–04 slip
 * band, add `is-band` to the live rope path so it fades to ~0.28 opacity.
 * Call this from the scroll driver when the rope tip enters/exits the slip row.
 */
function markRopeBand(ropeLayer, isInBand) {
  const live = ropeLayer?.querySelector('.rope-live');
  if (live) {
    live.classList.toggle('is-band', isInBand);
  }
}

export { initCardMotifs, markRopeBand };