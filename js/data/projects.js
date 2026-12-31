/* js/data/projects.js · connected: js/ui/hero-orbit.js, js/ui/focus-tray.js, js/main.js, index.html, projects.html
   code type: data module · exports: PROFILE, PROJECTS, CATEGORIES, STATS, getProject, filterProjects, socialHref
   purpose: single source of truth for MENT (@monumeeent) builds & identity · last edit 2026-12-27 */

/** Maker identity — every surface reads from here. */
export const PROFILE = {
  name: 'Montasir Karim',
  handle: '@monumeeent',
  brand: 'MENT',
  role: 'Indie App Maker',
  tagline: 'Building Minimal Tools & Web Apps.',
  blurb:
    'I ship static, no-bundler web tools and OLED-first apps: ES modules, CSS custom properties, WebGL, and a scroll thread that runs on 4 GB hardware.',
  location: '36.6141° N · 110.2200° E',
  email: 'hello@monumeeent.2bd.net',
  socials: [
    { id: 'github', label: 'GitHub', handle: '@monumeeent', url: 'https://github.com/monumeeent' },
    { id: 'instagram', label: 'Instagram', handle: '@monumeeent', url: 'https://instagram.com/monumeeent' },
    { id: 'x', label: 'X', handle: '@monumeeent', url: 'https://x.com/monumeeent' },
  ],
};

/** Category filter keys used by index + projects.html. */
export const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'web', label: 'Web' },
  { id: '3d', label: '3D' },
  { id: 'mobile', label: 'Mobile' },
];

/** Headline numbers (animated by .counter in main.js). */
export const STATS = [
  { value: 14, suffix: '', label: 'Tools Shipped' },
  { value: 7, suffix: '', label: 'Flagship Builds' },
  { value: 2026, suffix: '', label: 'Shipping Since' },
  { value: 60, suffix: 'fps', label: 'Motion Target' },
];

/**
 * Specimen / Index Slips — the luggage-tag row under the hero.
 * Each slip is a scroll teleport into the matching build in #work.
 * serial: the notched header (NO. 01 …), title + one-line spec, target id.
 */
export const INDEX_SLIPS = [
  {
    serial: 'NO. 01',
    title: 'MENT',
    spec: 'Static ES modules · scroll-linked SVG rope',
    target: 'ment',
  },
  {
    serial: 'NO. 02',
    title: 'Mentsic',
    spec: 'Kotlin · OLED #000 audio player',
    target: 'mentsic',
  },
  {
    serial: 'NO. 03',
    title: 'SyllabusCanvas',
    spec: 'HTML5 Canvas · localStorage graph',
    target: 'syllabuscanvas',
  },
  {
    serial: 'NO. 04',
    title: 'MENTCODE',
    spec: 'Single-file spec · zero bundler',
    target: 'ment',
  },
];

/**
 * Every build is a plain object so the index ledger, sticky stage, cards,
 * drawers, search and the queue strip all render from the same fields.
 * span: grid weight on the featured (index.html) grid.
 * lowRam / zeroCostStatic: feed the 02 / PHILOSOPHY filter lenses
 *   — lowRam: true  → runs on 4 GB machines / local build (not dimmed by
 *                      the "Low-RAM First" lens); false = heavy / non-local.
 *   — zeroCostStatic: true → static ES-module / FOSS, no bundler, free deploy
 *                            (highlighted by the "Zero-Cost Static" lens).
 */
export const PROJECTS = [
  {
    id: 'ment',
    title: 'MENT',
    category: 'web',
    tag: 'Portfolio System',
    short: 'Static ES-module site with a scroll-linked SVG rope',
    description:
      'This site: static ES modules, CSS custom properties, zero bundler. The signature is an inline SVG mask-revealed left to right, then its "r" tail becomes a scroll-linked rope that rebuilds on ResizeObserver and only touches stroke-dashoffset per frame.',
    stack: 'ES Modules · CSS Custom Properties · SVG Motion',
    year: '2026',
    status: 'Live',
    span: 'span-7',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/ment.svg',
    /* Split-plane telemetry: haze tint + rail target + coordinate code */
    telemetry: { tint: '#a1b5d8', railTarget: '#ffffff', code: 'MENT-01' },
    links: [
      { label: 'This site', url: '#' },
      { label: 'Source', url: 'https://github.com/monumeeent' },
    ],
  },
  {
    id: 'syllabuscanvas',
    title: 'SyllabusCanvas',
    category: 'web',
    tag: 'Infinite 2D Canvas',
    short: 'Zoomable 2D canvas for HSC study maps',
    description:
      'A zoomable 2D canvas that maps HSC chapters, equations, and PDFs as spatial nodes instead of folder trees. State persists in localStorage; the whole app runs as plain HTML5 Canvas + vanilla JS.',
    stack: 'HTML5 Canvas · Vanilla JS · Local Storage',
    year: '2026',
    status: 'Live',
    span: 'span-5',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/syllabuscanvas.svg',
    telemetry: { tint: '#c2d8b9', railTarget: '#ffffff', code: 'SYLL-03' },
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'dayframe',
    title: 'Dayframe',
    category: 'web',
    tag: 'Time-Blocking',
    short: 'Drag-to-resize daily time blocks',
    description:
      'A daily planner that lays out hours as blocks you drag to resize via the Pointer API. Grid math runs in CSS Grid; no framework, no server round-trip.',
    stack: 'Web App · CSS Grid · Pointer API',
    year: '2026',
    status: 'Live',
    span: 'span-5',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/dayframe.svg',
    telemetry: { tint: '#e4f0d0', railTarget: '#ffffff', code: 'DAYF-05' },
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'rcube3d',
    title: 'RCube3D',
    category: '3d',
    tag: 'Three.js 3D',
    short: 'Quaternion-turn Rubik’s Cube with CFOP timer',
    description:
      'A real-time 3D Rubik’s Cube built on Three.js: quaternion-based face turns (no gimbal snap), a built-in CFOP algorithm library, and a solve timer. All geometry generated in code.',
    stack: 'Three.js · WebGL · JavaScript',
    year: '2025',
    status: 'Live',
    span: 'span-7',
    lowRam: false,
    zeroCostStatic: true,
    cover: 'assets/images/projects/rcube3d.svg',
    telemetry: { tint: '#a1b5d8', railTarget: '#ffffff', code: 'RCUB-04' },
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'mentsic',
    title: 'Mentsic',
    category: 'mobile',
    tag: 'OLED Android',
    short: 'Pure-black Android audio player',
    description:
      'A Kotlin Android audio player built for OLED: true #000 backgrounds, gesture-first queue reordering, and zero decorative chrome. Currently in beta on device.',
    stack: 'Android · Kotlin · OLED UI',
    year: '2026',
    status: 'Beta',
    span: 'span-6',
    lowRam: false,
    zeroCostStatic: false,
    cover: 'assets/images/projects/mentsic.svg',
    telemetry: { tint: '#738290', railTarget: '#ffffff', code: 'MENT-02' },
    links: [{ label: 'Repo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'mentoney',
    title: 'mentoney',
    category: 'web',
    tag: 'FinTech Utility',
    short: 'Lending tracker with shareable 3D receipts',
    description:
      'A lending tracker that turns informal IOUs into shareable 3D-tilted receipts. Receipt state is plain JSON; the tilt is CSS perspective, not a 3D library.',
    stack: 'JS · Perspective CSS · JSON',
    year: '2025',
    status: 'Live',
    span: 'span-6',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/mentoney.svg',
    telemetry: { tint: '#e4f0d0', railTarget: '#ffffff', code: 'MENT-06' },
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'studyos',
    title: 'StudyOS',
    category: 'web',
    tag: 'Workspace',
    short: 'Single-file focus OS: Pomodoro + notes + countdowns',
    description:
      'A single-file study workspace: Pomodoro sessions, quick notes, and exam countdowns in one pitch-black tab. Ships as one HTML file and installs as a PWA.',
    stack: 'Single-File Web App · PWA',
    year: '2026',
    status: 'Live',
    span: 'span-12',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/studyos.svg',
    telemetry: { tint: '#c2d8b9', railTarget: '#ffffff', code: 'STUD-07' },
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
];

/** Look up a project by its id (used by drawer deep-links ?project=). */
export function getProject(id) {
  return PROJECTS.find((p) => p.id === id) || null;
}

/**
 * Split-plane telemetry for a project: the hero grid tint + rail target.
 * Returns null for unknown ids. Always returns CSS-safe values; `railTarget`
 * falls back to the theme's ink when a build has none.
 * @param {string} id
 */
export function projectTelemetry(id) {
  const p = getProject(id);
  if (!p) return null;
  const t = p.telemetry || {};
  return {
    id: p.id,
    code: t.code || p.id.toUpperCase(),
    tint: t.tint || 'transparent',
    railTarget: t.railTarget || 'currentColor',
  };
}

/**
 * Filter + search, shared by index.html (featured grid) and projects.html.
 * @param {{ category?: string, query?: string }} opts
 */
export function filterProjects({ category = 'all', query = '' } = {}) {
  const q = query.trim().toLowerCase();
  return PROJECTS.filter((p) => {
    const matchCategory = category === 'all' || p.category === category;
    if (!matchCategory) return false;
    if (!q) return true;
    const haystack = [p.title, p.tag, p.short, p.description, p.stack, p.category].join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

/** Safe external link helper (all socials point at @monumeeent). */
export function socialHref(network) {
  const social = PROFILE.socials.find((s) => s.id === network);
  return social ? social.url : 'https://x.com/monumeeent';
}
