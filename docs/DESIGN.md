# DESIGN — MENT Portfolio

> BRUTALIST SPATIAL TERMINAL · The look, the feel, and the exact values. Source of truth for values is `css/tokens.css`.
> One file: concept → tokens → components → motion → jury pitch.

---

## 0. Jury pitch (2 sentences)

**MENT is a Brutalist Spatial Terminal**: one coordinate field on pure OLED `#000000` — no cards, no glow, no SaaS chrome — where a single continuous thread ties the calligraphic signature to a hairline editorial index and an adaptive point-cloud bust. The signature writes itself, then its `"r"` tail becomes the scroll rail while the WebGL cloud re-projects through GPU shader uniforms at capped DPR, scaling density down on 4 GB hardware and snapping to a static frame under reduced motion.

---

## 1. Concept

**Brutalist Spatial Terminal.** MENT is the portfolio of Montasir Karim (`@monumeeent`), an indie app maker who ships minimal tools. Pure OLED black, razor-thin hairlines, raw typographic tension, and one relentless spatial thread.

Three ideas drive every decision:

1. **One coordinate field** — `1px` structural hairlines (`--line` = `rgba(255,255,255,0.12)`) divide the whole page; sections open on a full-width hairline; the only "chrome" in the system.
2. **Raw typographic tension** — a brutal high-contrast statement (manifesto), serif display against small mono coordinate labels; zero boxes.
3. **One relentless thread** — the signature writes left→right dead-centre, then its `"r"` tail becomes a scroll rail; the 3D bust point cloud disperses as the hero exits.

**Avoided on purpose:** cards, glass blur, glow spam, purple-blue gradients, pill overload, emoji icons, autoplay video.

---

## 2. Hero Composition (the one screen that matters)

### The 5 Enforceable Hero Rules

1. **One focal center, zero competing boxes.** Calligraphy + monochrome bust are the only visual mass. No bloom/halo behind the script: crisp `#FFFFFF` ink on OLED `#000000`. The stage has no wash, no floor glow, no vignette. Luminance shifts only at the stroke-draw → rope hand-off (the relay node).
2. **The vector hand-off.** The terminal dot of the signature is a **relay node**. Load: stroke draws 0 → 100%. Scroll (0 → 1 hero exit): the dashed curve detaches from the dot and pulls into the vertical spine through `#work`. The dim dashed `rope-track` is the un-scrubbed remainder; `rope-live` is the solid drawn segment.
3. **Corner-pinned identity, unboxed.** `01 / MENT`, `Montasir Karim`, `INDIE APP MAKER · @MONUMEEENT` stay strictly top-left as raw typographic metadata — no card, no border, no subtitle stack. `Explore Work →` is a single pill anchor bottom-left that collapses to a small `↓` cue past 15% of the hero (`body.is-past-hero-cta`).
4. **Header budget & pill discipline.** Home / Work / About / Contact carry navigation; the right cluster is **search + one mode trigger** (the theme toggle). The command palette's extra button is hidden — the palette stays on `Ctrl/Cmd+K` and the search field.
5. **Portrait depth without slop.** Bust locked to a clean luminance/edge mask: a crisp 1px rim (`drop-shadow(1px 1px 0 …)`, zero blur), **no drop-shadow blur**. Pointer parallax stays under ~10px: portrait ±8/6px, signature ±4/3px, opposite directions.

```
┌──────────────────────────────────────────────────────────┐
│ [ ‹ MENT · MONTASIR  Home Work About Contact  ⌘K  ☀ ]     │  ← fixed navbar band (own row)
├──────────────────────────────────────────────────────────┤
│ 01 / MENT                                                │  ← TL identity
│  Montasir Karim                                          │
│  INDIE APP MAKER · @MONUMEEENT                           │
│                                                          │
│            ╭─── Montasir (signature, huge) ───╮           │  ← sig @ top 31%, z 2
│            │     ╱‾‾‾╲   hair overlaps      │           │
│            │  ── MEBG.webp (cutout, 84%) ──  │           │  ← portrait bottom-anchored, z 5
│            │     head rises into sig         │           │
│            ╰─────────────────────────────────╯           │
│  [ Explore Work → ]                               · · ·  │  ← BL CTA · rope tip
└──────────────────────────────────────────────────────────┘
```

- **Navbar band** — `position: fixed; top: 0`, height `--nav-band` 88px on load (hero starts at `--hero-top` = same value → **navbar and hero are separated rows**). On scroll the band closes to `--nav-band-scrolled` 58px with a blurred hairline, and the pill shrinks (`--nav-height` 44 → 34px, narrower, smaller tabs/icons, ⌘K label hidden).
- **Stage height** — `calc(100svh - var(--hero-top))`, so the full hierarchy fits one viewport.
- **Layers (z-index):** stage `#000` background (0) → signature (2) → portrait (5) → identity / CTA (20), all inside the hero; page level: rope layer (z 1, `#pageRoot`) → `#main` (z 2) → sections `#stats/#work/#about/#contact` (z 3) → `.slips` (z 4 within its section).
- **Identity** (`.hero__corner--tl`) — `01 / MENT`, `Montasir Karim`, `Indie App Maker · @monumeeent` at top-left, raw type, no box.
- **Portrait** — bottom-anchored, height-only sizing (`min(66%, 600px)` + `aspect-ratio: 795/900`, `object-fit: contain`) so it never stretches. Crisp 1px rim, no blur. Pointer parallax ±8px X / ±6px Y (`--drift-x/y`).
- **Signature** — inlined `assets/svg/signature.svg` (viewBox `1469×672`), centred `top: 31%`, up to `1080px` wide, behind the portrait; `"r"` tail at fraction `(0.946, 0.606)`. Crisp `#ffffff` ink, no filter. Pointer parallax ±4px X / ±3px Y (`--sig-drift-x/y`).
- **Rope** — relay node at the tail; the rope leaves along the stroke's exit tangent (`tailDir ≈ (0.78, 0.63)`), curves into a **right-rail spine** (container.right + 28px, nudged clear of any slip/card/filter box), fades to `0.28` across the NO. 01–04 slip band, and drops straight to the page bottom. Geometry is computed once per layout in pageRoot-space (ResizeObserver-synced); scroll only changes `stroke-dashoffset` and node states. Rope layer z 1 (inside `#pageRoot`); `#main` is z 2 and sections are z 3, so the rope never slices cards, slips or filter pills — only the hero stage sits below the rope so the tail descent is visible.
- **CTA** — `.hero__cta` pill (`Explore Work →`) bottom-left; collapses to a 40px `↓` cue past 15% hero scroll (`.is-past-hero-cta`).
- **Search** — the ONE search control lives on the nav pill row (`.nav-search`): a 32px icon button that expands inline into a compact input (`/` or click; `Esc` / outside click collapses; `Enter` jumps to `#work`). No other search button exists on any page.
- **h1** — visually hidden `.sr-only` (`MENT — Montasir Karim · Building Minimal Tools & Web Apps`).
- **Orbit cards** — removed; the hero is a focused editorial composition.

### Specimen / Index Slips (the row under the hero)

Four ultra-thin hairline slips (`#indexSlips`, data in `INDEX_SLIPS` in `js/data/projects.js`): notched serial header `NO. 01`–`NO. 04` (clip-path tag notch), serif title + mono spec line. Each is a **scroll teleport** to its build in `#work` (`.project-card[data-project-id]`). Hover/focus lights the border and top hairline to `--rope-color` — no glow, no scale.

```
┌ NO. 01 ────────────┐ ┌ NO. 02 ────────────┐ ┌ NO. 03 ────────────┐ ┌ NO. 04 ────────────┐
│ MENT                │ │ Mentsic             │ │ SyllabusCanvas      │ │ MENTCODE            │
│ WebGL 83k point-…   │ │ Kotlin OLED audio   │ │ Local-first HSC     │ │ Modular file spec   │
└─────────────────────┘ └─────────────────────┘ └─────────────────────┘ └─────────────────────┘
```

---

## 3. Colour Tokens

### OLED Dark (default — `:root`)

| Token | Value | Use |
|-------|-------|-----|
| `--bg` | `#000000` | Page background |
| `--bg-elevated` | `#0a0a0c` | Drawers, toast, low-power cards |
| `--bg-sunken` | `#050506` | Cover frames, insets |
| `--surface-glass` | `rgba(255,255,255,0.045)` | Glass cards |
| `--surface-glass-strong` | `rgba(20,22,26,0.72)` | Navbar pill, search pill |
| `--surface-glass-hover` | `rgba(255,255,255,0.08)` | Hover states |
| `--surface-inset` | `rgba(255,255,255,0.035)` | Inputs, chips, icon buttons |
| `--border` | `rgba(255,255,255,0.11)` | Default 1px border |
| `--border-strong` | `rgba(255,255,255,0.24)` | Hover / emphasis border |
| `--border-subtle` | `rgba(255,255,255,0.06)` | Internal dividers |
| `--text` | `#fffcf7` | Primary ink |
| `--text-muted` | `rgba(255,252,247,0.6)` | Body copy |
| `--text-faint` | `rgba(255,252,247,0.38)` | Labels, meta |
| `--text-invert` | `#0a0b0d` | Ink on light surfaces |
| `--accent` | `#a1b5d8` | Cool mist — tags, section index |
| `--accent-2` | `#c2d8b9` | Spring sage — dots, undo, success |
| `--accent-3` | `#738290` | Slate — deep accent |
| `--accent-4` | `#e4f0d0` | Pale meadow — highlights |
| `--rope-color` | `#ffffff` | Signature + scroll rope (crisp white, no bloom) |
| `--rope-node` | `#ffffff` | Relay node at the "r" tail |
| `--rope-track` | `rgba(255,255,255,0.16)` | Rope ghost track (dashed remainder) |
| `--hero-portrait-rim` | `rgba(255,255,255,0.34)` | Crisp 1px portrait rim |

### Spring Meadow Light (`html[data-theme="light"]`)

| Token | Value |
|-------|-------|
| `--bg` | `#fffcf7` |
| `--bg-elevated` | `#f6f2ea` |
| `--text` | `#14171a` |
| `--text-muted` | `#55616c` |
| `--text-faint` | `#7b8792` |
| `--accent` | `#738290` |
| `--accent-2` | `#5f8554` |
| `--accent-3` | `#a1b5d8` |
| `--accent-4` | `#4d6f45` |
| `--border` | `rgba(115,130,144,0.24)` |
| `--border-strong` | `rgba(115,130,144,0.46)` |
| `--rope-color` | `#14171a` (ink-black — the trail stays visible) |
| `--rope-node` | `#14171a` |
| `--rope-track` | `rgba(20,23,26,0.2)` |
| `--hero-portrait-rim` | `rgba(20,23,26,0.28)` |

**Never** use raw hex in component CSS — always `var(--token)`.

---

## 4. Spacing, Type, Radii, Motion, Layers

**8-point grid:** `--space-1/2/3/4/6/8/12` = 8 / 16 / 24 / 32 / 48 / 64 / 96 px. Helpers: `.mt-1/2/3/6`.

**Type scale**

| Token | Value | Class | Use |
|-------|-------|-------|-----|
| `--text-display` | `clamp(2.7rem, 7vw, 6.1rem)` | `.display` | Page titles |
| `--text-h2` | `clamp(2rem, 4.5vw, 3.5rem)` | `.h2` | Section headings |
| `--text-h3` | `clamp(1.25rem, 2vw, 1.7rem)` | `.h3` | Sub-headings |
| `--text-body` | `clamp(0.95rem, 1.1vw, 1.06rem)` | `.body-copy` | Paragraphs |
| `--text-small` | `0.875rem` | — | Buttons, nav, meta |
| `--text-mono` | `0.75rem` | `.kicker` | Uppercase mono labels |

Families: Instrument Serif (display, italic via `em`), Inter (UI), JetBrains Mono (labels).

**Radii:** 12 / 18 / 24 / pill (`--radius-sm/md/lg/pill`).

**Motion:** `--ease-spring` `cubic-bezier(0.22,1,0.36,1)` · `--ease-squash` `cubic-bezier(0.34,1.56,0.64,1)` · `--ease-out` `cubic-bezier(0.16,1,0.3,1)` · `--dur-fast/mid/slow` 180/380/700 ms.

**Layers:** `--z-rope` 2 · `--z-content` 10 · grain 60 · search 70 · `--z-nav` 80 · `--z-toast` 95 · `--z-backdrop` 100 · `--z-drawer` 105 · `--z-modal` 110.

---

## 5. Component Classes

| Sheet | Classes |
|-------|---------|
| `layout.css` | `.container`, `.container--narrow`, `.section`, `.section--tight`, `.section-head`, `.section-index`, `.grid`, `.grid--2/4/asym`, `.span-4/5/6/7/8/12`, `.split`, `.split__aside`, `.stack`, `.stack--lg`, `.cluster`, `.cluster--between`, `.site-footer`, `.page-hero`, `.page-main`, `.mt-1/2/3/6` |
| `navbar.css` | `.nav-shell` (`.is-scrolled`), `.nav-pill`, `.nav-brand`, `.nav-brand__mark/text/full/sub`, `.nav-tabs`, `.nav-indicator`, `.nav-tab` (`.is-active`), `.nav-actions`, `.nav-search` (`.is-open`), `.nav-search__input/btn`, `.icon-btn`, `.icon-btn--cmd`, `.toggle-squash`, `.menu-trigger`, `.scrim`, `.drawer`, `.drawer--nav`, `.drawer__head/links/link/foot`, `.cmd-modal`, `.cmd-panel`, `.cmd-item` |
| `hero-stage.css` | `.hero`, `.hero__stage`, `.hero__signature`, `.sig-write-path`, `.hero__corner--tl`, `.hero__corner-name/sub`, `.hero__cta` (`.is-past-hero-cta` cue), `.portrait` (`.is-skeleton`), `.portrait__img` (`.is-loading`), `.rope-layer/track/live/node/milestone` |
| `components.css` | `.glass-card`, `.btn` (`--primary/--ghost/--sm`), `.mag-btn`, `.text-link`, `.pill`, `.slips`, `.slip`, `.slip__head/body/title/spec`, `.project-grid`, `.project-card`, `.project-card__cover/body/meta/title/desc/foot`, `.project-card--wide/narrow/half`, `.is-entering`, `.is-flipping`, `.filter-bar`, `.filter-btn`, `.tray`, `.tray__head/list`, `.tray-chip`, `.toast`, `.toast__undo`, `.contact-card`, `.form`, `.form__row`, `.field`, `.sort-select`, `.form__error`, `.submit-btn`, `.submit-btn__fill/label`, `.form__fallback`, `.detail__*`, `.principle`, `.social-list` |
| `base.css` | `.display`, `.h2`, `.h3`, `.body-copy`, `.kicker`, `.kicker--accent/sage`, `.film-grain`, `.ambient-wash`, `.sr-only`, `.skip-link`, `.reveal` (`.in`) |

**Glass card recipe:** `background: var(--surface-glass); border: 1px solid var(--border); border-radius: var(--radius-lg); backdrop-filter: blur(18px) saturate(135%);` plus `::before` pointer spotlight (`--mx/--my`) and `::after` diagonal sheen (`--sheen`).

---

## 6. Dynamic CSS Custom Properties (only allowed runtime writes)

| Property | Written by | Consumed by |
|----------|-----------|-------------|
| `--mx`, `--my` | `initSpotlights`, hero tilt | `.glass-card::before` |
| `--drift-x`, `--drift-y` | `hero-orbit.js` portrait parallax (±8/6px) | `.portrait` transform |
| `--sig-drift-x`, `--sig-drift-y` | `hero-orbit.js` signature parallax (±4/3px) | `.hero__signature` transform |
| `--mag-x`, `--mag-y` | `initMagneticButtons` | `.btn` transform |
| `--flip-x`, `--flip-y` | `flipSort` | `.project-card.is-flipping` |
| `--ind-x`, `--ind-w` | `navbar.js` | `.nav-indicator` |
| `--progress` | `contact-form.js` | `.submit-btn__fill` |
| `--sig-x/y/w/h`, `--sig-tail-x/y` | `signature-rope.js` | hero signature geometry hooks |

---

## 7. Motion Language

| Moment | Effect |
|--------|--------|
| Hero signature | Mask sweep left→right over 2.6 s (ease-out cubic), behind the portrait |
| Scroll rope | `stroke-dashoffset` tied to scroll progress; milestones light their section |
| Hero cards | Pointer tilt ±12°, damped elastic drag, spring return; click (no drag) → drawer |
| Navbar | Pill shrinks, wordmark collapses to mark, tab indicator glides |
| Theme toggle | Button squash `scaleX(1.22) scaleY(0.8)`, sun/moon swap |
| Tray | Chips reorder; removal shows an undo toast |
| Filter/sort | Skeleton shimmer (home) / FLIP reorder (projects) |
| Contact submit | Button becomes progress fill → ✓ → mailto/copy fallback |

**Reduced motion (`css/motion.css`):** entrances collapse to end state; signature shown fully drawn; rope + milestones still update on scroll (state, not motion); magnetic buttons, tilt, FLIP, shimmer disabled.

**Low power (`.low-power`):** grain + particles hidden, glass blur flattened, canvas 22 particles @ 30 fps (vs 64 @ 60 fps).

---

## 8. Accessibility & Voice

- Real `<button>` / `<a>` for every control; cards keyboard-operable (`Enter`/`Space`), drawer traps focus.
- Skip link → `#main`; focus-visible sage outline; hit targets ≥ 44 px on coarse pointers.
- Toast `role="status"`, form errors `role="alert"`; colour never the only signal.
- Voice: short, certain, no exclamation marks, sign-off `@monumeeent`.
---

## 9. Prompt 1–3 Implementation Map (Brutalist Spatial Terminal)

### 9.1 Architecture (Prompt 1)

| Layer | File | Role |
|-------|------|------|
| Tokens | `css/tokens.css` | Pure `#000` void, `--line` hairline library, type scale, `--radius-*` = 0, no glow/sheen/shadow |
| Coordinate field | `css/base.css` → `.field-grid` | Fixed 1px vertical hairlines (≥1025px), the only persistent chrome |
| Nav | `css/navbar.css` | Hairline bar, gliding 1px tab underline, no pill/blur/shadow |
| Hero | `css/hero-stage.css` | Full-viewport void; dead-centre signature + bust; 4 edge metadata corners |
| Index | `css/components.css` §4/§5b | Hairline-divided rows, shared sticky preview stage, no card boxes |
| Manifesto | `css/components.css` §4b `.manifesto` | One brutal typographic statement |
| Contact | `css/components.css` §7 `.form--terminal` | Raw bottom-hairline inputs over `#000`, inline validation |
| Responsive | `css/responsive.css` | 1024 / 768 / 560 / 420 (390px floor), 44px coarse targets, zero overflow |

### 9.2 WebGL / Motion (Prompt 2)

- **`js/motion/bust-cloud.js`** — raw WebGL point cloud (Fibonacci sphere, deterministic seed `1337`): scroll-linked `uScroll`/`uDisperse` uniforms, pointer-velocity skew, damped+reversible states.
  - DPR clamp: `min(devicePixelRatio, 1.75 desktop / 1 mobile)`.
  - Density tiers: mobile/low-power `6 000`, ≤8 cores `14 000`, else `24 000` points.
  - Pause: `IntersectionObserver` (offscreen) + `visibilitychange` (tab hidden).
  - Disposal: `dispose()` deletes buffers, shaders, program, observers, listeners.
  - `prefers-reduced-motion: reduce` → draws a single static frame.
- **`js/motion/preview-stage.js`** — shared-element preview: debounced crossfade, cancellable swaps, pointer-velocity skew (max ±4°), touch falls back to tap.
- **`js/ui/hero-meta.js`** — live local clock + scroll index `00 / 04` + 1px progress rail (rAF-throttled).
- **Signature→rail thread** — existing `js/motion/signature-rope.js` (resize-synced geometry + `stroke-dashoffset` scroll driver) continues uninterrupted; the hero signature now sits dead-centre.

### 9.3 Jury harden (Prompt 3)

- **Copy**: `js/data/projects.js` rewritten artifact-first (problem, stack, constraint); `INDEX_SLIPS` specs updated; zero exclamation marks.
- **A11y**: `index-row` is a native `<button>` (removed invalid `role="listitem"`); drawer returns focus **before** `aria-hidden="true"`; drawer is `role="dialog" aria-modal="true" aria-labelledby`.
- **Contrast**: `--text-faint` raised to `rgba(255,255,255,0.52)` (≈ 5.1:1 on `#000`, WCAG AA).
- **Focus**: global `:focus-visible` ring → `1px solid var(--line-bright)` (crisp hairline).
- **First paint / social**: OG image dimensions, Twitter title/description/image, preconnect + `display=swap`.

### 9.4 Prioritized patch list (next-step candidates)

| P | Selector / file | Change |
|---|-----------------|--------|
| P0 | `css/components.css` `.axiom*`, `js/main.js` `initAxiomLenses` | Dead code from removed philosophy lenses — delete when safe |
| P1 | `js/motion/bust-cloud.js` | Bundle a real `assets/model.glb` loader (GLTF) replacing the procedural sphere |
| P1 | `js/motion/signature-rope.js` | Remove `is-band` opacity drop once the rail never crosses slip cards |
| P2 | `css/navbar.css` `.nav-search` | Make the search panel a full-width hairline sheet on ≤900px |
| P2 | `index.html` | Add `canonical` + JSON-LD Person schema |