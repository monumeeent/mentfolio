# ment.md — MENT Portfolio change log

> Mobile-first regression fixes (V1.1.9). Keep this file updated whenever
> layout, tokens, or interactive behaviour changes.

---

## V1.1.12 — Shutter Telemetry Scrubber footer + full mobile hero identity

### Footer (`.signal-exit`)

- **Removed** the scanline `MENT` slab (`.signal-exit__slab-word`, display:none)
  and the `.signal-exit__slab::after` rail echo gradient — footer is now a flat
  pure `#000000` fill (`background-image: none`), no glow/gradient behind it.
- **Rail clearance**: `.signal-exit__inner { padding-right: var(--footer-rail-clear) }`
  (= `--rail-x-desktop + 12px`); `≤430px` → `calc(var(--rail-x-mobile, 8px) + 12px)`.
  Footer rows stop before `#heroRail` so it never slices `04 X` / telemetry.
- **Scroll-snap strip (≤560px)**: `.signal-exit__strip` is a single
  horizontally-scrollable track (`scroll-snap-type: x mandatory`, hidden
  scrollbar) with `44px+` items, `scroll-snap-align: start`. `01 PROJECTS`,
  `02 GITHUB`, `03 INSTAGRAM`, `04 X`, `05 @monumeeent` in one row.
- **Distinct hairline rows**: new `.signal-exit__scrub` row (email pill +
  scrubber hairline) and `.signal-exit__base` row (copyright + `↑ TOP`), each
  with its own `border-top` hairline. Copyright and the copy control no longer
  share a row on mobile.
- **Light theme parity**: `html[data-theme="light"] .signal-exit` re-scopes
  `--bg:#000000`, `--line*` to the dark values — the footer stays OLED black
  with light ink in both themes.

### Hold-to-transmit scrubber (`js/ui/signal-exit.js`)

- `initSignalExit(root, { showToast })` still the single export; now returns
  `{ destroy() }`.
- `#signalExitPill` — `pointerdown` starts a 650ms hold
  (`--footer-hold-ms`), rAF writes only `fill.style.transform = scaleX(f)` on
  `#signalExitScrubFill`; `pointerup`/`pointercancel`/`pointerleave` before
  650ms cancels and springs back.
- On complete: copies email via `navigator.clipboard.writeText` with a textarea
  `execCommand('copy')` fallback, sets `#signalExitStatus` (`role=status`,
  `aria-live=polite`) text, label → `COPIED ✓`, auto-resets after 1.5s.
- Keyboard: `Enter` / `Space` on the pill copies instantly.
- `#signalExitTop` — `↑ TOP` button scrolls to 0 (`behavior: auto` under
  `prefers-reduced-motion: reduce`, `smooth` otherwise).
- Destinations/copy/handles still come from `PROFILE`/`PROJECTS`
  (`buildDestinations()`); no duplicated strings in HTML beyond the no-JS fallback.
- No `getBoundingClientRect` / `offsetHeight` / `scrollHeight` in pointermove,
  scroll, or requestAnimationFrame; timers + rAF cancelled in `destroy()`.

### Hero identity on mobile

- `css/responsive.css`: `.hero__corner--tl .hero__corner-sub { display: block }`
  (was `none`) at `≤768px` — mobile now shows the full
  `Montasir Karim` / `@monumeeent · Indie App Maker` stacked corner.
  `≤420px` sub wraps inside the 58vw cap.

### Verified (headless Edge, 430×932 and 1600×900)

- `overflow = 0` at both widths; footer inner right edge 416 @430 (14px before
  the rail) and 1420 @1600.
- Strip @430: `scrollWidth 502 / clientWidth 382`, `scroll-snap-type: x mandatory`, 5 items.
- Scrubber hold: `scaleX(0.502)` at ~320ms → `scaleX(1)` + `COPIED ✓` + status
  `Contact copied: hello@monumeeent.dev`; short press cancels to `scaleX(0)`.
- `node --check` passed on `js/ui/signal-exit.js` and `js/main.js`.

---

## V1.1.9 — Mobile regressions: footer, header, hero, horizontal overflow

**Reported at 360–414px:** clipped footer labels ("EXIT", "Montasir Karim"),
wrapped "02 GITHUB / 03 INSTAGRAM / 04 X / 05 @MONUMEEENT" strip, the
"() h" exit pill colliding bottom-right, hero top bar mispositioned, right-edge
clipping around "MENT / MONTASIR" and the action icons, and horizontal overflow.

### Root causes

| # | Cause | Where |
|---|-------|-------|
| 1 | `signal-exit__inner` is a grid whose auto track was sized by the min-content of non-wrapping children → every footer row became **382px wide inside a 332px container** (46px overflow). | `.signal-exit__inner` / children |
| 2 | `signal-exit__head` was a non-wrapping `space-between` flex → "EST. 2026 · @MONUMEEENT" clipped at the right edge. | `.signal-exit__head` |
| 3 | `.signal-exit__strip` wrapped its 5 destinations onto two rows on phones. | `.signal-exit__strip` |
| 4 | `.signal-exit__slab-word` at `44vw` (≈441px at 360px) clipped the monumental MENT laterally. | `.signal-exit__slab-word` |
| 5 | Hero top-left identity was turned into a flex "micro-bar" (`hero__bar` + a `MENT` wordmark) — different from the original stacked corner (name over handle). | `index.html` `.hero__corner--tl` |
| 6 | `.hero__signature` at `min(108vw, 640px)` = 389px at 360px → overflowed 14px per side. | `responsive.css` ≤560 rule |
| 7 | `.hero__corner--tl { max-width: 58vw }` at ≤420 squeezed the bar's identity row. | `responsive.css` ≤420 rule |

### Revision — V1.1.10 (TL corner restored to the original)

Per request, the hero top-left corner is back to the **original** look and the
`hero__bar` micro-bar (flex row + `MENT` wordmark) was removed entirely:

**`index.html`** — back to:
```html
<div class="hero__corner hero__corner--tl">
  <span class="hero__corner-name">Montasir Karim</span>
  <span class="hero__corner-sub kicker">@monumeeent · Indie App Maker</span>
</div>
```

**`css/hero-stage.css`** — removed `.hero__bar` and `.hero__bar-meta` rules.

**`css/responsive.css`** — removed the ≤768 `.hero__bar` rules and the ≤420
`.hero__bar.hero__corner--tl { max-width: none }` override; TL corner back to
the original mobile values (`top: 14px; left: var(--gutter)`, name `1.05rem`,
sub hidden ≤768px). The `.hero__dock` mobile rules stay (CTA + scroll index).

**Verified:** 1440 → name `Montasir Karim` stacked over `@monumeeent · Indie App
Maker` at x 52, y 104, box 51px tall. 390/360 → `Montasir Karim` at x 16, y 86,
handle hidden, `overflow: 0`.

### Fixes (exact files / selectors)

**`index.html`**
- Hero top-left identity: `.hero__bar.hero__corner--tl` → plain `.hero__corner.hero__corner--tl` (name over handle, no `MENT` wordmark) — see the V1.1.10 revision above.

**`css/components.css`**
- `.signal-exit__inner` → `min-width: 0;`
- New: `.signal-exit__command, .signal-exit__base, .signal-exit__head, .signal-exit__strip, .signal-exit__telemetry { min-width: 0; }`
  (lets grid/flex children shrink instead of setting the column min-content).
- `.signal-exit__head` → `flex-wrap: wrap; gap: 4px 16px; min-width: 0;`
- New: `.signal-exit__head > span { min-width: 0; overflow-wrap: anywhere; }`
- `.signal-exit__slab-word` → `max-width: 100%; overflow: hidden;` (never exceeds viewport).
- `@media (max-width: 768px)` → `.signal-exit__slab-word { font-size: 32vw }` (was 44vw).
- `@media (max-width: 560px)`:
  - `.signal-exit__head` → column, left-aligned (no right clip).
  - `.signal-exit__strip` → `flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden; white-space: nowrap; scrollbar-width: none; -ms-overflow-style: none; -webkit-overflow-scrolling: touch; max-width: 100%;` + `::-webkit-scrollbar { display: none }`.
  - `.signal-exit__item` → `flex: 0 0 auto; min-height: 44px; align-items: center; white-space: nowrap; padding: 12px 10px; font-size: .66rem; gap: 7px;`
  - `.signal-exit__item-label { white-space: nowrap; }`
  - `.signal-exit__telemetry-line { flex: 1 1 auto; min-width: 0; }` (ellipsis already set).
  - `.signal-exit__pill { max-width: 100%; }` + `.signal-exit__pill-label { overflow: hidden; text-overflow: ellipsis; min-width: 0; }`
- New `@media (max-width: 420px)`:
  - `.signal-exit__strip { gap: 2px; }`
  - `.signal-exit__item { padding: 12px 8px; font-size: .62rem; gap: 6px; }`
  - `.signal-exit__slab-word { font-size: 29vw; }`

**`css/hero-stage.css`**
- (V1.1.10) `.hero__bar`, `.hero__bar-meta` removed; `.hero__dock` stays.

**`css/responsive.css`**
- `@media (max-width: 768px)`: `.hero__corner--tl { top: 14px; left: var(--gutter) }`, `.hero__corner--tr { top: 14px; right: var(--gutter) }`, name `1.05rem`, sub hidden; `.hero__dock` mobile padding/CTA/BR rules kept.
- `@media (max-width: 560px)` `.hero__signature` → `width: min(100%, 640px);` (was `min(108vw, 640px)`).
- `@media (max-width: 420px)`: `.hero__corner--tl { max-width: 58vw }` (original cap, now only on the corner).

### Verified

Headless Edge at **360×780 / 390×844 / 414×896 / 1440×900**:

| Width | `documentElement.scrollWidth - innerWidth` | Hero TL corner | Footer container / strip |
|-------|-------------------------------------------|----------------|--------------------------|
| 360 | 0 | `Montasir Karim` at x 16, y 86 (handle hidden) | 332 / 332; strip `sw 482, cw 332` scroll row |
| 390 | 0 | x 16, y 86 (handle hidden) | 332 / 332 |
| 414 | 0 | x 16, y 86 (handle hidden) | 362 / 362 |
| 1440 | 0 | x 52, y 104; name + handle stacked, 51px tall | desktop intact |

- Signature: 360px at 360px viewport (fits, no edge clip).
- Footer: head stacked (`05 / SIGNAL EXIT` + `EST. 2026 · @MONUMEEENT`), exit strip one swipeable 44px row, telemetry ellipsis, slab fits, pill (269px) below copyright — no collision.
- OLED `#000000` background and system cursor preserved (no `cursor` overrides added).

### Guardrails

- `html`/`body` keep `overflow-x: clip` (not `hidden`) so the rail stays unclipped.
- Do not give footer grid children a fixed min width without `min-width: 0`.
- Hero TL corner is a plain stacked `.hero__corner.hero__corner--tl` — do not re-add a flex bar/wordmark.

---

## Earlier — V1.1.8 (reference)

- Tokens: `--hero-h-mobile/desktop`, `--hero-sig-lift-mobile/desktop`,
  `--rail-x-mobile/desktop`, `--prism-box-mobile/desktop`.
- Mobile 3-zone hero, single-row filter strip ≤430px, split-plane telemetry
  (`js/data/projects.js` `telemetry` + `projectTelemetry()`), footer radial glow
  removed, prism grid responsive box size, navbar visibilitychange.