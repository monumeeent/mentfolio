/* js/motion/hero-anchor-type.js · connected: js/main.js, css/hero-stage.css, index.html
   code type: motion module · exports: initHeroAnchorType
   purpose: hero "MENT" wordmark rendered as a vector-editor glyph — per-glyph outlines
   with draggable anchor nodes + scripted light/dome beats, on a low-luminance 2D canvas.
   A vanilla port of the Bezier Anchor Type effect (React/WebGL glue removed). Kept
   non-destructive: aria-hidden, non-focusable, gated off under reduced-motion /
   low-power so the enforced portrait+signature focal center still holds. · last edit 2026-12-28 */

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- colour helpers (RGBA as [r,g,b,a] 0..1) ---- */
const COLOR_CACHE = new Map();

function parseColorRaw(raw) {
  let s = String(raw ?? '').trim();
  const v = /^var\(\s*--[^,]+,\s*(.+)\)$/.exec(s);
  if (v) s = v[1].trim();
  if (s[0] === '#') {
    const h = s.slice(1);
    const x = (a) => parseInt(a, 16);
    let r, g, b, a = 255;
    if (h.length === 3 || h.length === 4) {
      r = x(h[0] + h[0]); g = x(h[1] + h[1]); b = x(h[2] + h[2]);
      if (h.length === 4) a = x(h[3] + h[3]);
    } else if (h.length === 6 || h.length === 8) {
      r = x(h.slice(0, 2)); g = x(h.slice(2, 4)); b = x(h.slice(4, 6));
      if (h.length === 8) a = x(h.slice(6, 8));
    } else return null;
    const out = [r / 255, g / 255, b / 255, a / 255];
    return out.every(Number.isFinite) ? out : null;
  }
  const m = /^(rgba?)\(([^)]*)\)$/i.exec(s);
  if (!m) return null;
  const parts = m[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const num = (p, scale) =>
    p.endsWith('%') ? (parseFloat(p) / 100) * scale : parseFloat(p);
  const rgb = [num(parts[0], 255) / 255, num(parts[1], 255) / 255, num(parts[2], 255) / 255];
  const alpha = parts.length > 3 ? num(parts[3], 1) : 1;
  const out = [...rgb, alpha];
  return out.every(Number.isFinite)
    ? out.map((c) => Math.min(1, Math.max(0, c)))
    : null;
}

function parseColor(input, fallback) {
  if (typeof input !== 'string') return fallback;
  let hit = COLOR_CACHE.get(input);
  if (hit === undefined) {
    hit = parseColorRaw(input);
    COLOR_CACHE.set(input, hit);
  }
  return hit ?? fallback;
}

function cssRgba(c) {
  return `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${c[3]})`;
}

function mixRgba(a, b, k) {
  return cssRgba([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 1]);
}

/* ---- easing ---- */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const easeOut = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
const easeIn = (u) => Math.pow(clamp(u, 0, 1), 2.2);
const releaseEase = (u) => {
  const v = Math.pow(clamp(u, 0, 1), 1.25);
  return v * v * v * (v * (v * 6 - 15) + 10);
};

function sampleA(a, w, h, x, y) {
  const xi = Math.round(x);
  const yi = Math.round(y);
  return xi < 0 || yi < 0 || xi >= w || yi >= h ? 0 : a[yi * w + xi];
}

/* Marching squares on glyph alpha → closed outlines (mask device px). */
function traceLoops(a, w, h, step) {
  const nx = Math.ceil(w / step) + 3;
  const ny = Math.ceil(h / step) + 3;
  const val = new Float32Array(nx * ny);
  const h0 = step >> 1;
  for (let y = 0; y < h; y++) {
    const row = (((y + h0) / step) | 0) + 1;
    for (let x = 0; x < w; x++) val[row * nx + (((x + h0) / step) | 0) + 1] += a[y * w + x];
  }
  const inv = 1 / (step * step);
  for (let k = 0; k < val.length; k++) val[k] *= inv;
  const c0 = step / 2 - h0;
  const HV = nx * ny;
  const NE = HV * 2;
  const nb = new Int32Array(NE * 2).fill(-1);
  const link = (e1, e2) => {
    if (nb[e1 * 2] < 0) nb[e1 * 2] = e2; else nb[e1 * 2 + 1] = e2;
    if (nb[e2 * 2] < 0) nb[e2 * 2] = e1; else nb[e2 * 2 + 1] = e1;
  };
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const tl = val[j * nx + i] > 0.5;
      const tr = val[j * nx + i + 1] > 0.5;
      const br = val[(j + 1) * nx + i + 1] > 0.5;
      const bl = val[(j + 1) * nx + i] > 0.5;
      const c = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
      if (c === 0 || c === 15) continue;
      const T = j * nx + i;
      const B = (j + 1) * nx + i;
      const L = HV + j * nx + i;
      const R = HV + j * nx + i + 1;
      switch (c) {
        case 1: case 14: link(L, B); break;
        case 2: case 13: link(B, R); break;
        case 3: case 12: link(L, R); break;
        case 4: case 11: link(T, R); break;
        case 5: link(T, L); link(R, B); break;
        case 6: case 9: link(T, B); break;
        case 7: case 8: link(T, L); break;
        case 10: link(T, R); link(L, B); break;
      }
    }
  }
  const pos = (e, out) => {
    if (e < HV) {
      const i = e % nx, j = (e / nx) | 0;
      const a0 = val[e], a1 = val[e + 1];
      const t = clamp((0.5 - a0) / (a1 - a0 || 1e-6), 0, 1);
      out.push((i - 1 + t) * step + c0, (j - 1) * step + c0);
    } else {
      const k = e - HV;
      const i = k % nx, j = (k / nx) | 0;
      const a0 = val[k], a1 = val[k + nx];
      const t = clamp((0.5 - a0) / (a1 - a0 || 1e-6), 0, 1);
      out.push((i - 1) * step + c0, (j - 1 + t) * step + c0);
    }
  };
  const seen = new Uint8Array(NE);
  const loops = [];
  for (let e = 0; e < NE; e++) {
    if (seen[e] || nb[e * 2] < 0) continue;
    const pts = [];
    let prev = -1;
    let cur = e;
    while (cur >= 0 && !seen[cur]) {
      seen[cur] = 1;
      pos(cur, pts);
      const n0 = nb[cur * 2], n1 = nb[cur * 2 + 1];
      const nxt = n0 !== prev ? n0 : n1;
      prev = cur;
      cur = nxt;
    }
    if (pts.length >= 16) loops.push(pts);
  }
  return loops;
}

/** Smooth an outline, mark which way each point faces, and pick its anchor nodes. */
function makeLoop(raw, passes, a, w, h, step, minD, cornerCos) {
  const n = raw.length / 2;
  let pts = Float32Array.from(raw);
  for (let s = 0; s < passes; s++) {
    const nx = new Float32Array(pts.length);
    for (let i = 0; i < n; i++) {
      const a0 = ((i - 1 + n) % n) * 2, a1 = i * 2, a2 = ((i + 1) % n) * 2;
      nx[a1] = pts[a0] * 0.25 + pts[a1] * 0.5 + pts[a2] * 0.25;
      nx[a1 + 1] = pts[a0 + 1] * 0.25 + pts[a1 + 1] * 0.5 + pts[a2 + 1] * 0.25;
    }
    pts = nx;
  }
  const P = (i) => (((i % n) + n) % n) * 2;
  const K = 2;
  const up = new Float32Array(n);
  const tx = new Float32Array(n);
  const ty = new Float32Array(n);
  const off = 2.5 * step;
  for (let i = 0; i < n; i++) {
    const a0 = P(i - K), a2 = P(i + K);
    let dx = pts[a2] - pts[a0], dy = pts[a2 + 1] - pts[a0 + 1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    tx[i] = dx;
    ty[i] = dy;
    let nX = dy, nY = -dx;
    const x = pts[i * 2], y = pts[i * 2 + 1];
    const sA = sampleA(a, w, h, x + nX * off, y + nY * off);
    const sB = sampleA(a, w, h, x - nX * off, y - nY * off);
    if (sA > sB) {
      nX = -nX;
      nY = -nY;
    }
    // Up-facing weight: a normal with nY < 0 points "up" on screen. Smoothly
    // map to [0,1] so dome-lift can weight the top run of the contour.
    up[i] = 0.5 - 0.5 * nY;
  }

  const cand = [];
  const K2 = Math.max(2, Math.round((minD * 0.4) / Math.max(1, step)));
  if (n > K2 * 2 + 2) {
    const turn = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p0 = P(i - K2), p1 = i * 2, p2 = P(i + K2);
      const v1x = pts[p1] - pts[p0], v1y = pts[p1 + 1] - pts[p0 + 1];
      const v2x = pts[p2] - pts[p1], v2y = pts[p2 + 1] - pts[p1 + 1];
      const l = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y) || 1;
      turn[i] = (v1x * v2x + v1y * v2y) / l;
    }
    for (let i = 0; i < n; i++) {
      if (turn[i] >= cornerCos) continue;
      let isMin = true;
      for (let d = 1; d <= K2 && isMin; d++) {
        if (turn[(i + d) % n] < turn[i] || turn[(i - d + n) % n] < turn[i]) isMin = false;
      }
      if (isMin) cand.push({ i, pri: 0 });
    }
  }
  for (const d of [tx, ty]) {
    let start = -1;
    for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.35) { start = i; break; }
    if (start < 0) continue;
    let sign = Math.sign(d[start]);
    let lastStrong = start;
    for (let j = 1; j <= n; j++) {
      const i = (start + j) % n;
      const v = d[i];
      if (Math.abs(v) <= 0.35) continue;
      const sg = Math.sign(v);
      if (sg !== sign) {
        const span = (i - lastStrong + n) % n;
        cand.push({ i: (lastStrong + Math.round(span / 2)) % n, pri: 1 });
        sign = sg;
      }
      lastStrong = i;
    }
  }
  cand.sort((p, q) => p.pri - q.pri);
  const anchors = [];
  for (const c of cand) {
    const x = pts[c.i * 2], y = pts[c.i * 2 + 1];
    let ok = true;
    for (const k of anchors) {
      if (Math.hypot(pts[k * 2] - x, pts[k * 2 + 1] - y) < minD) { ok = false; break; }
    }
    if (ok) anchors.push(c.i);
  }
  anchors.sort((p, q) => p - q);
  const m = anchors.length;
  const seg = new Int32Array(n);
  const segU = new Float32Array(n);
  for (let k = 0; k < m; k++) {
    const a0 = anchors[k], a1 = anchors[(k + 1) % m];
    const span = (a1 - a0 + n) % n || n;
    for (let d = 0; d < span; d++) {
      const j = (a0 + d) % n;
      seg[j] = k;
      segU[j] = d / span;
    }
  }
  return {
    pts, up,
    lw: new Float32Array(n),
    anchors, seg, segU,
    off: new Float32Array(m * 2),
    vel: new Float32Array(m * 2),
  };
}

function insidePoly(pts, x, y) {
  let c = false;
  const n = pts.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = pts[i * 2], yi = pts[i * 2 + 1], xj = pts[j * 2], yj = pts[j * 2 + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
/** Nearest anchor node within r of (px, py), in mask device px. */
function pickNode(letters, px, py, r) {
  let best = r * r;
  let out = null;
  for (let li = 0; li < letters.length; li++) {
    const loops = letters[li].loops;
    for (let lo = 0; lo < loops.length; lo++) {
      const l = loops[lo];
      for (let q = 0; q < l.anchors.length; q++) {
        const a = l.anchors[q];
        const x = l.pts[a * 2] + l.off[q * 2];
        const y = l.pts[a * 2 + 1] + l.off[q * 2 + 1];
        const d2 = (x - px) * (x - px) + (y - py) * (y - py);
        if (d2 < best) {
          best = d2;
          out = { li, lo, q, gx: px - x, gy: py - y };
        }
      }
    }
  }
  return out;
}

const DISP = new Float32Array(2);
/** How far outline point j moves: only the two anchors bounding its segment pull it. */
function nodeDisp(l, j) {
  const m = l.anchors.length;
  DISP[0] = 0;
  DISP[1] = 0;
  if (m === 0) return DISP;
  const k = l.seg[j], u = l.segU[j];
  if (m === 1) {
    const w = 0.5 + 0.5 * Math.cos(2 * Math.PI * u);
    DISP[0] = l.off[0] * w;
    DISP[1] = l.off[1] * w;
    return DISP;
  }
  const k2 = (k + 1) % m;
  const e = 0.5 - 0.5 * Math.cos(Math.PI * u);
  DISP[0] = l.off[k * 2] * (1 - e) + l.off[k2 * 2] * e;
  DISP[1] = l.off[k * 2 + 1] * (1 - e) + l.off[k2 * 2 + 1] * e;
  return DISP;
}

function fontDev(px, dpr) {
  return Math.max(8, px * dpr);
}

/** Smoothstep with an optional sub-1 ease window (eases to 0 over the last e1 share). */
function smooth01(x, e1 = 1) {
  const u = clamp(x / e1, 0, 1);
  return u * u * (3 - 2 * u);
}

/* ---- scripted beats: MENT lights each letter in sequence, dragging two domes up ---- */
function beatK(s, on, inS, off, outS, linear) {
  if (s < on) return 0;
  if (s < on + inS) {
    const u = (s - on) / Math.max(1e-3, inS);
    return linear ? u : easeOut(u);
  }
  if (s < off) return 1;
  if (s < off + outS) return 1 - easeOut((s - off) / Math.max(1e-3, outS));
  return 0;
}

function pullLift(s, at, rise, hold, rel) {
  if (s < at) return 0;
  if (s < at + rise) return easeIn((s - at) / Math.max(1e-3, rise));
  if (s < at + rise + hold) return 1;
  if (s < at + rise + hold + rel) return 1 - releaseEase((s - at - rise - hold) / Math.max(1e-3, rel));
  return 0;
}

/**
 * Trace "MENT" into vector outlines with anchor nodes, in device px.
 * opts: { fontPx, step, minD, cornerCos, passes, domeWidth, tipShape, pullReach }
 * (domeWidth/tipShape/pullReach in 0..100, matching the reference control rows.)
 */
function bakeGlyphs(w, h, dpr, text, opts) {
  const { fontPx, step, minD, cornerCos, passes, domeWidth, tipShape, pullReach } = opts;
  const full = document.createElement('canvas');
  full.width = Math.max(1, Math.round(w * dpr));
  full.height = Math.max(1, Math.round(h * dpr));
  const fctx = full.getContext('2d');
  fctx.font = `400 ${fontPx * dpr}px "Instrument Serif", "Iowan Old Style", Georgia, serif`;
  fctx.textAlign = 'center';
  fctx.textBaseline = 'middle';
  fctx.fillStyle = '#fff';
  fctx.fillText(text, full.width / 2, full.height / 2);
  const pxData = fctx.getImageData(0, 0, full.width, full.height).data;
  const alpha = new Float32Array(full.width * full.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = pxData[i * 4 + 3] / 255;

  const dev = fontDev(fontPx, dpr);
  const minArea = Math.pow(dev * 0.02, 2);
  const infos = [];
  for (const raw of traceLoops(alpha, full.width, full.height, step)) {
    const l = makeLoop(raw, passes, alpha, full.width, full.height, step, minD, cornerCos);
    const n = l.pts.length / 2;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, area = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const x = l.pts[i * 2], y = l.pts[i * 2 + 1];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      area += l.pts[j * 2] * y - x * l.pts[j * 2 + 1];
    }
    area = Math.abs(area) / 2;
    if (area < minArea) continue;
    infos.push({ l, x0, x1, y0, y1, area, depth: 0 });
  }
  const contains = (b, a) =>
    b !== a && b.x0 <= a.x0 && b.x1 >= a.x1 && b.y0 <= a.y0 && b.y1 >= a.y1 &&
    insidePoly(b.l.pts, a.l.pts[0], a.l.pts[1]);
  for (const a of infos) for (const b of infos) if (contains(b, a)) a.depth++;

  const groups = infos.filter((i) => i.depth % 2 === 0).map((o) => ({ o, loops: [o.l] }));
  for (const hole of infos) {
    if (hole.depth % 2 === 0) continue;
    let best = null;
    for (const g of groups) {
      if (g.o.depth !== hole.depth - 1 || !contains(g.o, hole)) continue;
      if (!best || g.o.area < best.o.area) best = g;
    }
    if (best) best.loops.push(hole.l);
  }

  const reach = Math.max(1, (pullReach / 100) * dev);
  let letters = groups.map(({ o, loops }) => {
    let topX = o.x0, topY = Infinity;
    const n = o.l.pts.length / 2;
    for (let i = 0; i < n; i++) {
      const y = o.l.pts[i * 2 + 1];
      if (y < topY) {
        topY = y;
        topX = o.l.pts[i * 2];
      }
    }
    // Dome-lift weights: only the unbroken run of contour through the top point lifts.
    const L0 = o.l;
    const hw = Math.max(1, (o.x1 - o.x0) * 0.5 * (domeWidth / 100));
    const tip = Math.max(0.2, tipShape / 100);
    const raw = new Float32Array(n);
    let top = 0;
    for (let j = 0; j < n; j++) {
      const x = L0.pts[j * 2], y = L0.pts[j * 2 + 1];
      if (y < L0.pts[top * 2 + 1]) top = j;
      const u = Math.abs(x - topX) / hw;
      const v = 1 - (y - topY) / reach;
      raw[j] = u >= 1 || v <= 0 ? 0 : Math.pow(1 - u, tip) * L0.up[j] * smooth01(v);
    }
    const at = (d) => (((top + d) % n) + n) % n;
    for (const dir of [1, -1]) {
      let len = 0;
      while (len < n && raw[at(dir * len)] > 0) len++;
      for (let d = 0; d < len; d++)
        L0.lw[at(dir * d)] = raw[at(dir * d)] * smooth01((len - d) / len, 0.25);
    }
    const tmp = new Float32Array(n);
    for (let s = 0; s < 2; s++) {
      for (let j = 0; j < n; j++)
        tmp[j] = L0.lw[(j - 1 + n) % n] * 0.25 + L0.lw[j] * 0.5 + L0.lw[(j + 1) % n] * 0.25;
      L0.lw.set(tmp);
    }
    const rest = new Path2D();
    for (const l of loops) {
      const m = l.pts.length / 2;
      for (let i = 0; i < m; i++) {
        if (i === 0) rest.moveTo(l.pts[0], l.pts[1]);
        else rest.lineTo(l.pts[i * 2], l.pts[i * 2 + 1]);
      }
      rest.closePath();
    }
    return { loops, x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, topX, topY, rest };
  });

  // Reading order: top-to-bottom, then left-to-right (MENT reads L→R).
  letters.sort((a, b) => (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2);
  const lines = [];
  for (const L of letters) {
    const last = lines[lines.length - 1];
    const mid = (L.y0 + L.y1) / 2;
    if (last && Math.abs(mid - (last[0].y0 + last[0].y1) / 2) < dev * 0.5) last.push(L);
    else lines.push([L]);
  }
  letters = lines.flatMap((l) => l.sort((a, b) => a.x0 - b.x0));

  return letters;
}

/* ---- trigger state machine: idle → playing → held → restoring → idle ---- */
const TRIGGER_IDLE = { phase: 'idle', t: 0, timer: 0, prevPlay: undefined };

function stepTrigger(s, i) {
  const e = { started: false, completed: false, restored: false };
  const n = { ...s, prevPlay: i.play };
  const controlled = i.play !== undefined;
  const start = (t = 0) => { n.phase = 'playing'; n.t = t; n.timer = 0; e.started = true; };
  const restore = (t = 0) => { n.phase = 'restoring'; n.t = t; n.timer = 0; };

  switch (s.phase) {
    case 'idle':
      n.timer = s.timer + i.dt;
      if (controlled ? i.play === true : i.clicked || (i.onCanvas && n.timer >= 1)) start();
      break;
    case 'playing':
      if (controlled && i.play === false) { restore(1 - s.t); break; }
      n.t = Math.min(1, s.t + i.animDt / Math.max(1e-3, i.playDur));
      if (n.t >= 1) { n.t = 1; n.phase = 'held'; n.timer = 0; e.completed = true; }
      break;
    case 'held':
      if (controlled) { if (i.play === false) restore(0); break; }
      n.timer = s.timer + i.dt;
      if (n.timer >= i.holdS) restore(0);
      break;
    case 'restoring':
      if (controlled && i.play === true) { start(1 - s.t); break; }
      n.t = Math.min(1, s.t + i.animDt / Math.max(1e-3, i.restoreDur));
      if (n.t >= 1) { n.phase = 'idle'; n.t = 0; n.timer = 0; e.restored = true; }
      break;
  }
  return { s: n, e };
}

/** Tuning values, MENT-flavoured: low-luminance monochrome, sage accent, 7.2s beats. */
const TUNE = {
  text: 'MENT',
  fontFamily: '"Instrument Serif", "Iowan Old Style", Georgia, serif',
  accent: '#c2d8b9',
  glyph: '#141516',
  strokeColor: '#3a3c38',
  nodeColor: '#6f7169',
  nodeFill: '#0d0d0d',
  nodeSize: 2,
  nodeOpacity: 100,
  litNodes: 100,
  nodeSpacing: 4,
  cornerAngle: 40,
  smoothing: 2,
  domeWidth: 100,
  tipShape: 100,
  pullReach: 30,
  fadeInMs: 130,
  fadeOutMs: 160,
  riseMs: 270,
  domeHoldMs: 270,
  releaseMs: 660,
  beat1OnMs: 70,
  beat1OffMs: 930,
  beat2OnMs: 3000,
  beat2PullMs: 3530,
  beat3OnMs: 4360,
  beat3PullMs: 5000,
  beat4OnMs: 5930,
  beat4OffMs: 7040,
  pull: 22,
  bounce: 70,
  stretch: 90,
  hover: 50,
  playS: 7.2,
  restoreS: 0.26,
  holdS: 2,
  autoplay: false,
};

const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/**
 * Mount the "MENT" anchor-type instrument into a hero stage element.
 * Renders the wordmark as vector-outline glyphs with draggable anchor nodes and a
 * scripted light/dome beat, on a low-luminance 2D canvas. Non-destructive:
 * aria-hidden + non-focusable; gated off under reduced-motion / low-power.
 *
 * @param {HTMLElement} host element that hosts the .hero__anchor canvas.
 * @param {{ lowPower?: boolean }} opts
 * @returns {{ replay(): void, destroy(): void }}
 */
export function initHeroAnchorType(host, { lowPower = false } = {}) {
  if (!host) return { replay() { }, destroy() { } };
  if (reducedMotion() || lowPower) {
    host.setAttribute('data-anchor', 'off');
    return { replay() { }, destroy() { } };
  }

  let canvas = host.querySelector('.hero__anchor');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'hero__anchor';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return { replay() { }, destroy() { } };

  const stage = { W: 0, H: 0, dpr: 1, ink: 1, pointer: { x: 0, y: 0, over: 0, down: false } };
  const MAX_BUFFER_PX = 4096 * 4096;
  let letters = [];
  let fontPx = 160;

  const bake = () => {
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = `400 ${160 * stage.dpr}px ${TUNE.fontFamily}`;
    const wide = probe.measureText(TUNE.text).width || 1;
    const fit = Math.min(1, (stage.W * 0.86 * stage.dpr) / wide, (stage.H * 0.62 * stage.dpr) / (160 * stage.dpr * 1.1));
    fontPx = 160 * Math.max(0.2, fit);
    const step = Math.max(1, Math.round((fontPx * stage.dpr) / 200));
    const minD = Math.max(4, (num(TUNE.nodeSpacing, 4) / 100) * fontPx * stage.dpr);
    const cornerCos = Math.cos((num(TUNE.cornerAngle, 40) * Math.PI) / 180);
    letters = bakeGlyphs(stage.W, stage.H, stage.dpr, TUNE.text, {
      fontPx, step, minD, cornerCos,
      passes: num(TUNE.smoothing, 2),
      domeWidth: TUNE.domeWidth, tipShape: TUNE.tipShape, pullReach: TUNE.pullReach,
    });
    for (const L of letters) {
      if (!L.hoverK) L.hoverK = 0;
      if (!L.drag) L.drag = 0;
    }
  };

  const resize = () => {
    stage.W = Math.max(1, host.clientWidth);
    stage.H = Math.max(1, host.clientHeight);
    const screen = Math.min(window.devicePixelRatio || 1, 2);
    const budget = Math.sqrt(MAX_BUFFER_PX / Math.max(1, stage.W * stage.H));
    stage.dpr = Math.max(0.5, Math.min(screen, budget));
    stage.ink = Math.max(stage.dpr, screen);
    canvas.width = Math.max(1, Math.round(stage.W * stage.dpr));
    canvas.height = Math.max(1, Math.round(stage.H * stage.dpr));
    canvas.style.width = `${stage.W}px`;
    canvas.style.height = `${stage.H}px`;
    bake();
  };

  /* Pointer over the stage. */
  let pointerInside = false;
  const onMove = (e) => {
    stage.pointer.x = e.offsetX;
    stage.pointer.y = e.offsetY;
    pointerInside = true;
  };
  canvas.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('pointerenter', onMove);
  canvas.addEventListener('pointerleave', () => { pointerInside = false; stage.pointer.down = false; });
  canvas.addEventListener('pointerdown', () => { stage.pointer.down = true; });
  window.addEventListener('pointerup', () => { stage.pointer.down = false; });
  window.addEventListener('pointercancel', () => { stage.pointer.down = false; });

  let grab = null;
  let dragLetter = -1;
  let wasDown = false;

  const colors = {
    accent: parseColor(TUNE.accent, [0.76, 0.85, 0.72, 1]),
    glyph: parseColor(TUNE.glyph, [0.08, 0.08, 0.09, 1]),
    strokeC: parseColor(TUNE.strokeColor, [0.23, 0.235, 0.22, 1]),
    nodeC: parseColor(TUNE.nodeColor, [0.44, 0.44, 0.41, 1]),
    nodeF: parseColor(TUNE.nodeFill, [0.05, 0.05, 0.05, 1]),
  };

  /* ---- the frame loop ---- */
  let state = TRIGGER_IDLE;
  let raf = 0;
  let last = -1;
  let running = true;
  let visible = true;

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !raf) {
          last = -1;
          raf = requestAnimationFrame(frame);
        }
      })
    : null;

  function frame(now) {
    if (!running) return;
    if (!visible) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.05);
    last = now;
    stage.pointer.over += ((pointerInside ? 1 : 0) - stage.pointer.over) * (1 - Math.exp(-8 * dt));

    const r = stepTrigger(state, {
      dt,
      animDt: dt,
      playDur: TUNE.playS,
      restoreDur: TUNE.restoreS,
      holdS: TUNE.holdS,
      play: TUNE.autoplay ? true : undefined,
      clicked: TUNE.autoplay,
      onCanvas: true,
    });
    state = r.s;

    const N = letters.length;
    const dev = Math.max(8, fontPx * stage.dpr);

    /* Pointer: hover lights the letter under it; press+drag pulls its top node. */
    const hs = Math.max(0, num(TUNE.hover, 50)) / 50;
    const px = stage.pointer.x * stage.dpr;
    const py = stage.pointer.y * stage.dpr;
    let hovered = -1;
    if (stage.pointer.over > 0.01 && hs > 0 && N > 0) {
      let best = Infinity;
      for (let i = 0; i < N; i++) {
        const L = letters[i];
        if (py < L.y0 - dev * 0.45 || py > L.y1 + dev * 0.3) continue;
        const d = px < L.x0 ? L.x0 - px : px > L.x1 ? px - L.x1 : 0;
        if (d < best && d < dev * 0.15) {
          best = d;
          hovered = i;
        }
      }
    }
    const nodeR = Math.max(1.2 * stage.ink, (num(TUNE.nodeSize, 2) / 2) * (fontPx / 340) * stage.dpr);
    const pickR = Math.max(nodeR * 2.6, 12 * stage.dpr);
    if (stage.pointer.down && !wasDown) {
      grab = hs > 0 ? pickNode(letters, px, py, pickR) : null;
      dragLetter = grab ? -1 : hovered;
    }
    if (!stage.pointer.down) {
      dragLetter = -1;
      grab = null;
    }
    wasDown = stage.pointer.down;

    // Node springs (rubber band while held, wobble home when released).
    const bounce = num(TUNE.bounce, 70) / 100;
    const lim = Math.max(1, (num(TUNE.stretch, 90) / 100) * dev);
    const zeta = 0.95 - bounce * 0.85;
    const subs = Math.max(1, Math.ceil(dt / 0.008));
    const hStep = dt / subs;
    const pullDev = (num(TUNE.pull, 22) / 100) * dev;

    if (N > 0) {
      for (let i = 0; i < N; i++) {
        const loops = letters[i].loops;
        for (let lo = 0; lo < loops.length; lo++) {
          const l = loops[lo];
          for (let q = 0; q < l.anchors.length; q++) {
            let tx = 0, ty = 0;
            let held = false;
            if (grab && grab.li === i && grab.lo === lo && grab.q === q) {
              held = true;
              const a = l.anchors[q];
              const rx = px - grab.gx - l.pts[a * 2];
              const ry = py - grab.gy - l.pts[a * 2 + 1];
              const band = 1 / (1 + Math.hypot(rx, ry) / lim);
              tx = rx * band;
              ty = ry * band;
            }
            const ks = held ? 1600 : 180;
            const c = 2 * Math.sqrt(ks) * (held ? 0.9 : zeta);
            const o = q * 2;
            for (let s2 = 0; s2 < subs; s2++) {
              l.vel[o] += (ks * (tx - l.off[o]) - c * l.vel[o]) * hStep;
              l.vel[o + 1] += (ks * (ty - l.off[o + 1]) - c * l.vel[o + 1]) * hStep;
              l.off[o] += l.vel[o] * hStep;
              l.off[o + 1] += l.vel[o + 1] * hStep;
            }
            if (!held && Math.abs(l.off[o]) + Math.abs(l.off[o + 1]) < 0.05 && Math.abs(l.vel[o]) + Math.abs(l.vel[o + 1]) < 0.5) {
              l.off[o] = 0; l.off[o + 1] = 0; l.vel[o] = 0; l.vel[o + 1] = 0;
            }
          }
        }
        // Hover ease toward the letter under the pointer.
        const ah = 1 - Math.exp(-10 * dt);
        const target = i === hovered || i === dragLetter ? stage.pointer.over * Math.min(1, hs) : 0;
        letters[i].hoverK += (target - letters[i].hoverK) * ah;
        // Drag lift: distance the pointer sits above the letter's top, capped at pullDev.
        const dragT = i === dragLetter ? Math.max(0, Math.min(pullDev, letters[i].topY - py)) : 0;
        const rate = dragT > letters[i].drag ? 16 : 7;
        letters[i].drag += (dragT - letters[i].drag) * (1 - Math.exp(-rate * dt));
      }
    }

    /* ---- draw ---- */
    ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
    ctx.clearRect(0, 0, stage.W, stage.H);
    ctx.lineJoin = 'round';

    const lineW = Math.max(1, 1 * stage.ink);
    const nodeA = num(TUNE.nodeOpacity, 100) / 100;
    const litN = num(TUNE.litNodes, 100) / 100;

    for (let i = 0; i < N; i++) {
      const L = letters[i];
      const k = Math.max(0, Math.min(1, L.hoverK));
      const Llift = L.drag || 0; // device-px lift from pointer drag (beats off)
      const moving = Llift > 0.3;
      let path = L.rest;
      const needsRebuild = moving || (grab && grab.li === i) || i === dragLetter;
      if (needsRebuild) {
        path = new Path2D();
        for (const l of L.loops) {
          const m = l.pts.length / 2;
          for (let j = 0; j < m; j++) {
            const d = nodeDisp(l, j);
            const x = l.pts[j * 2] + d[0];
            const y = l.pts[j * 2 + 1] - (moving ? Llift * l.lw[j] : 0) + d[1];
            if (j === 0) path.moveTo(x, y);
            else path.lineTo(x, y);
          }
          path.closePath();
        }
      }
      ctx.fillStyle = mixRgba(colors.glyph, colors.accent, k * 0.5); // clamped low-luminance
      ctx.fill(path, 'evenodd');
      if (lineW > 0) {
        ctx.lineWidth = lineW;
        ctx.strokeStyle = mixRgba(colors.strokeC, colors.accent, k * 0.5);
        ctx.stroke(path);
      }
      if (nodeA > 0 && nodeR > 0) {
        const kn = k * litN;
        ctx.globalAlpha = nodeA;
        ctx.beginPath();
        for (const l of L.loops) {
          for (let q = 0; q < l.anchors.length; q++) {
            const a = l.anchors[q];
            const x = l.pts[a * 2] + l.off[q * 2];
            const y = l.pts[a * 2 + 1] - (moving ? Llift * l.lw[a] : 0) + l.off[q * 2 + 1];
            ctx.moveTo(x + nodeR, y);
            ctx.arc(x, y, nodeR, 0, Math.PI * 2);
          }
        }
        ctx.fillStyle = mixRgba(colors.nodeF, colors.accent, kn * 0.5);
        ctx.fill();
        ctx.lineWidth = Math.max(1, stage.ink);
        ctx.strokeStyle = mixRgba(colors.nodeC, colors.accent, kn * 0.5);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // Cursor hint for draggable nodes.
    const near = !grab && stage.pointer.over > 0.5 && hs > 0 && N > 0 && pickNode(letters, px, py, pickR) !== null;
    const cur = grab ? 'grabbing' : near ? 'grab' : 'default';
    if (canvas.style.cursor !== cur) canvas.style.cursor = cur;

  resize();
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => resize());
    ro.observe(host);
    io?.observe(host);
  } else {
    window.addEventListener('resize', resize);
    io?.observe(host);
  }
  // Re-bake once the display font is actually loaded so the wordmark uses
  // Instrument Serif metrics, not the Georgia fallback it renders in pre-load.
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (running) resize();
    }).catch(() => {});
  }
  raf = requestAnimationFrame(frame);

  const replay = () => {
    state = { ...TRIGGER_IDLE };
    for (const L of letters) {
      L.hoverK = 0;
      L.drag = 0;
      for (const l of L.loops) {
        l.off.fill(0);
        l.vel.fill(0);
      }
    }
    if (!raf) {
      last = -1;
      raf = requestAnimationFrame(frame);
    }
  };

  const destroy = () => {
    running = false;
    cancelAnimationFrame(raf);
    io?.disconnect();
  };

  return { replay, destroy };
}
  }