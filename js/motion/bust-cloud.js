/* js/motion/bust-cloud.js · connected: js/main.js (legacy only), css/hero-stage.css
   code type: motion module · exports: initBustCloud (RETIRED)
   purpose: RETIRED. This module used to draw the white/grey WebGL point-cloud disc
   behind the portrait. That blob is gone — js/motion/signature-rail.js now owns the
   hero (signature → hairline-rail morph wired to assets/svg/signature.svg).
   initBustCloud returns an inert handle and draws NOTHING, so the portrait sits
   crisp against pure #000000. Kept only so any stale import keeps resolving.
   · last edit 2026-12-29 */

/**
 * Retired. Creates no WebGL context, allocates no buffers, registers no
 * listeners, and paints nothing.
 * @param {{ canvas?: HTMLCanvasElement | null, stage?: HTMLElement | null, lowPower?: boolean }} opts
 */
export function initBustCloud({ canvas = null, stage = null, lowPower = false } = {}) {
  void canvas; void stage; void lowPower;
  return {
    ready: false,
    density: 0,
    setScroll() { },
    dispose() { },
  };
}