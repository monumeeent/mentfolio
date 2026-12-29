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
    'Crafting quiet, OLED-first software, infinite canvases, and tactile 3D web experiences under MENT.',
  location: 'Remote · Bangladesh',
  email: 'hello@monumeeent.dev',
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
    spec: 'WebGL 83k point-cloud portrait',
    target: 'ment',
  },
  {
    serial: 'NO. 02',
    title: 'Mentsic',
    spec: 'Kotlin OLED audio build',
    target: 'mentsic',
  },
  {
    serial: 'NO. 03',
    title: 'SyllabusCanvas',
    spec: 'Local-first HSC graph',
    target: 'syllabuscanvas',
  },
  {
    serial: 'NO. 04',
    title: 'MENTCODE',
    spec: 'Modular file spec',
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
    short: 'This site — a quiet OLED portfolio',
    description:
      'The MENT portfolio itself: a static, zero-cost, ES-module codebase with a scroll-linked signature rope, a glass hero stage, and a shared design-token layer for every page.',
    stack: 'ES Modules · CSS Custom Properties · SVG Motion',
    year: '2026',
    status: 'Live',
    span: 'span-7',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/ment.svg',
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
    short: 'Spatial HSC study canvas',
    description:
      'An infinite 2D zoomable canvas crafted for HSC students to map chapters, equations, PDFs, and revision nodes spatially without rigid folder trees.',
    stack: 'HTML5 Canvas · Vanilla JS · Local Storage',
    year: '2026',
    status: 'Live',
    span: 'span-5',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/syllabuscanvas.svg',
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'dayframe',
    title: 'Dayframe',
    category: 'web',
    tag: 'Time-Blocking',
    short: 'Daily visual timeline',
    description:
      'A distraction-free daily planner that frames your hours into calm visual blocks with tactile drag-to-resize scheduling.',
    stack: 'Web App · CSS Grid · Pointer API',
    year: '2026',
    status: 'Live',
    span: 'span-5',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/dayframe.svg',
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'rcube3d',
    title: 'RCube3D',
    category: '3d',
    tag: 'Three.js 3D',
    short: 'Interactive Rubik’s Cube',
    description:
      'Real-time 3D Rubik’s Cube simulator featuring smooth quaternion turns, a built-in CFOP algorithm library, and a practice timer.',
    stack: 'Three.js · WebGL · JavaScript',
    year: '2025',
    status: 'Live',
    span: 'span-7',
    lowRam: false,
    zeroCostStatic: true,
    cover: 'assets/images/projects/rcube3d.svg',
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'mentsic',
    title: 'Mentsic',
    category: 'mobile',
    tag: 'OLED Android',
    short: 'Pure-black music player',
    description:
      'Minimalist Android audio player engineered for OLED panels with gesture-first queue controls and zero visual bloat.',
    stack: 'Android · Kotlin · OLED UI',
    year: '2026',
    status: 'Beta',
    span: 'span-6',
    lowRam: false,
    zeroCostStatic: false,
    cover: 'assets/images/projects/mentsic.svg',
    links: [{ label: 'Repo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'mentoney',
    title: 'mentoney',
    category: 'web',
    tag: 'FinTech Utility',
    short: 'Lending & 3D receipt',
    description:
      'Student-focused lending tracker that turns informal IOUs into crisp, shareable 3D-tilted digital receipts.',
    stack: 'JS · Perspective CSS · JSON',
    year: '2025',
    status: 'Live',
    span: 'span-6',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/mentoney.svg',
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
  {
    id: 'studyos',
    title: 'StudyOS',
    category: 'web',
    tag: 'Workspace',
    short: 'Calm focus OS',
    description:
      'Unified minimalist study workspace bringing Pomodoro sessions, quick notes, and exam countdowns into one pitch-black tab.',
    stack: 'Single-File Web App · PWA',
    year: '2026',
    status: 'Live',
    span: 'span-12',
    lowRam: true,
    zeroCostStatic: true,
    cover: 'assets/images/projects/studyos.svg',
    links: [{ label: 'Demo', url: 'https://github.com/monumeeent' }],
  },
];

/** Look up a project by its id (used by drawer deep-links ?project=). */
export function getProject(id) {
  return PROJECTS.find((p) => p.id === id) || null;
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
