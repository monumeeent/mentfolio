/* js/motion/signature-rope.js · connected: js/main.js, js/ui/hero-orbit.js, css/hero-stage.css, assets/svg/signature.svg
   code type: motion module · exports: initSignatureRope, extractSignatureGeometry
   purpose: hero signature write (mask reveal) + rope threaded along the NO. 01–04 slip row top edge · last edit 2026-12-27 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const REVEAL_DURATION = 2600;

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fetch assets/svg/signature.svg and inline its geometry (one compound fill path). */
async function loadSignatureSvg() {
  try {
    const res = await fetch('assets/svg/signature.svg');
    if (!res.ok) return null;
    const raw = await res.text();
    const doc = new DOMParser().parseFromString(raw, 'image/svg+xml');
    const src = doc.querySelector('svg');
    const srcPath = src?.querySelector('path');
    if (!src || !srcPath) return null;

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', src.getAttribute('viewBox') || '0 0 1469 672');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', srcPath.getAttribute('d'));
    path.setAttribute('fill', 'currentColor');
    path.setAttribute('fill-rule', 'evenodd');
    path.setAttribute('class', 'sig-write-path');
    svg.appendChild(path);
    return svg;
  } catch {
    return null;
  }
}

/** Parse a compound path's `d` into subpath point runs (for the bounding box + tail). */
function parseSubpaths(d) {
  const tokens = d.match(/[MmLlCcSsQqTtAaZzHhVv]|-?\d*\.?\d+(?:[eE][-+]?\d+)?/g) || [];
  const subpaths = [];
  let cur = [];
  let pos = [0, 0];
  let mode = null;
  let i = 0;
  const n = (k) => Number(tokens[k]);

  const cubic = (p0, p1, p2, p3) => {
    for (let s = 1; s <= 8; s += 1) {
      const t = s / 8;
      const mt = 1 - t;
      cur.push([
        mt ** 3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t ** 3 * p3[0],
        mt ** 3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t ** 3 * p3[1],
      ]);
    }
  };

  while (i < tokens.length) {
    const cmd = tokens[i];
    if (/[A-Za-z]/.test(cmd)) {
      mode = cmd;
      i += 1;
      if (mode === 'Z' || mode === 'z') {
        if (cur.length) subpaths.push(cur);
        cur = [];
        continue;
      }
    }
    if (mode === 'M' || mode === 'm') {
      if (cur.length) subpaths.push(cur);
      pos = [n(i), n(i + 1)];
      i += 2;
      cur = [pos.slice()];
      mode = mode === 'M' ? 'L' : 'l';
    } else if (mode === 'L' || mode === 'l') {
      pos = [n(i), n(i + 1)];
      i += 2;
      cur.push(pos.slice());
    } else if (mode === 'C' || mode === 'c') {
      const c = [n(i), n(i + 1), n(i + 2), n(i + 3), n(i + 4), n(i + 5)];
      i += 6;
      const p1 = [c[0], c[1]];
      const p2 = [c[2], c[3]];
      const p3 = mode === 'c' ? [pos[0] + c[4], pos[1] + c[5]] : [c[4], c[5]];
      if (mode === 'c') {
        p1[0] += pos[0]; p1[1] += pos[1];
        p2[0] += pos[0]; p2[1] += pos[1];
      }
      cubic(pos, p1, p2, p3);
      pos = p3;
    } else if (mode === 'S' || mode === 's') {
      const c = [n(i), n(i + 1), n(i + 2), n(i + 3)];
      i += 4;
      const p1 = mode === 's' ? [pos[0] + c[0], pos[1] + c[1]] : [c[0], c[1]];
      const p2 = mode === 's' ? [c[0], c[1]] : [c[0], c[1]];
      const p3 = mode === 's' ? [pos[0] + c[2], pos[1] + c[3]] : [c[2], c[3]];
      cubic(pos, p1, p2, p3);
      pos = p3;
    } else if (mode === 'H' || mode === 'h') {
      pos = [mode === 'h' ? pos[0] + n(i) : n(i), pos[1]];
      i += 1;
      cur.push(pos.slice());
    } else if (mode === 'V' || mode === 'v') {
      pos = [pos[0], mode === 'v' ? pos[1] + n(i) : n(i)];
      i += 1;
      cur.push(pos.slice());
    } else if (mode === 'Q' || mode === 'q') {
      const c = [n(i), n(i + 1), n(i + 2), n(i + 3)];
      i += 4;
      const ctrl = mode === 'q' ? [pos[0] + c[0], pos[1] + c[1]] : [c[0], c[1]];
      const end = mode === 'q' ? [pos[0] + c[2], pos[1] + c[3]] : [c[2], c[3]];
      cur.push(ctrl, end);
      pos = end;
    } else {
      i += 1;
    }
  }
  if (cur.length) subpaths.push(cur);
  return subpaths;
}

/**
 * Derive the geometry the hero needs from the user's signature.svg:
 * viewBox fractions, normalised bounding box, the tail point of the "r"
 * (rightmost ink) and the direction the tail is moving as it exits, so the
 * scroll rope can continue the stroke seamlessly instead of starting beside it.
 */
export function extractSignatureGeometry(svg) {
  const path = svg?.querySelector('path');
  if (!path) return null;
  const vb = (svg.getAttribute('viewBox') || '0 0 1469 672').split(/[\s,]+/).map(Number);
  const [vx, vy, vw, vh] = vb;
  const subpaths = parseSubpaths(path.getAttribute('d') || '');
  const all = subpaths.flat();
  if (!all.length) return null;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  all.forEach(([x, y]) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  });

  // The "r" stroke = the subpath whose rightmost point is furthest right.
  // Walk that subpath around its rightmost point to get the exit direction.
  let tailPoint = [maxX, 0];
  let tailDir = [1, 0.6]; // default: down-right exit
  let tailIdx = -1;
  let tailSp = null;
  subpaths.forEach((sp) => {
    sp.forEach(([x, y], k) => {
      if (x >= maxX - 0.01) {
        tailPoint = [x, y];
        tailIdx = k;
        tailSp = sp;
      }
    });
  });

  if (tailSp && tailIdx > 0) {
    // Average the tangent over the last ~14 points before the tip so the
    // direction is a smooth exit vector, not a single noisy segment.
    const from = Math.max(0, tailIdx - 14);
    let dx = tailPoint[0] - tailSp[from][0];
    let dy = tailPoint[1] - tailSp[from][1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    // Bias the exit downward a little so the rope leaves the R and heads to the page.
    tailDir = [dx, dy + 0.35];
    const l2 = Math.hypot(tailDir[0], tailDir[1]) || 1;
    tailDir = [tailDir[0] / l2, tailDir[1] / l2];
  }

  return {
    viewBox: { x: vx, y: vy, w: vw, h: vh },
    bbox: { minX, minY, maxX, maxY },
    // normalised 0..1 fractions within the viewBox
    bboxFrac: {
      x: (minX - vx) / vw,
      y: (minY - vy) / vh,
      w: (maxX - minX) / vw,
      h: (maxY - minY) / vh,
    },
    tailFrac: { x: (tailPoint[0] - vx) / vw, y: (tailPoint[1] - vy) / vh },
    tailDir,
  };
}

/** Prepare the write mask: a userSpace gradient that sweeps across the ink's x-range. */
function setupWriteMask(svg) {
  const vb = (svg.getAttribute('viewBox') || '0 0 1469 672').split(/[\s,]+/).map(Number);
  const [vx, vy, vw, vh] = vb;
  const path = svg.querySelector('.sig-write-path') || svg.querySelector('path');
  const geo = extractSignatureGeometry(svg);
  // Ink horizontal extent in user space (so the write starts on the first letter)
  const inkX0 = vx + (geo?.bboxFrac.x ?? 0) * vw;
  const inkW = Math.max(1, (geo?.bboxFrac.w ?? 1) * vw);

  const defs = document.createElementNS(SVG_NS, 'defs');

  const grad = document.createElementNS(SVG_NS, 'linearGradient');
  grad.setAttribute('id', 'sigWriteGrad');
  grad.setAttribute('gradientUnits', 'userSpaceOnUse');
  grad.setAttribute('x1', String(inkX0));
  grad.setAttribute('y1', '0');
  grad.setAttribute('x2', String(inkX0 + inkW));
  grad.setAttribute('y2', '0');

  // Four stops: white (keep) → white → black (hide) → black. Only the
  // middle pair moves, so the leading edge sweeps left → right across the ink.
  const mk = (offset, color) => {
    const s = document.createElementNS(SVG_NS, 'stop');
    s.setAttribute('offset', String(offset));
    s.setAttribute('stop-color', color);
    grad.appendChild(s);
    return s;
  };
  const st = [mk(0, '#fff'), mk(0.0002, '#fff'), mk(0.14, '#000'), mk(1, '#000')];
  defs.appendChild(grad);

  const mask = document.createElementNS(SVG_NS, 'mask');
  mask.setAttribute('id', 'sigWriteMask');
  mask.setAttribute('maskUnits', 'userSpaceOnUse');
  mask.setAttribute('x', String(vx));
  mask.setAttribute('y', String(vy));
  mask.setAttribute('width', String(vw));
  mask.setAttribute('height', String(vh));
  mask.setAttribute('style', 'mask-type:luminance');

  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('x', String(vx));
  rect.setAttribute('y', String(vy));
  rect.setAttribute('width', String(vw));
  rect.setAttribute('height', String(vh));
  rect.setAttribute('fill', 'url(#sigWriteGrad)');
  mask.appendChild(rect);
  defs.appendChild(mask);
  svg.appendChild(defs);

  path?.setAttribute('mask', 'url(#sigWriteMask)');

  return {
    /** progress in [0..1]: a soft white band sweeps the ink left → right */
    set(progress) {
      const p = Math.max(0, Math.min(1, progress));
      const band = 0.14;
      const edge = p * (1 + band) - band; // -band .. 1
      const a = Math.max(0, Math.min(1, edge));
      const b = Math.max(0, Math.min(1, edge + 0.0002));
      const c = Math.max(0, Math.min(1, edge + band));
      st[0].setAttribute('offset', a.toFixed(4));
      st[1].setAttribute('offset', b.toFixed(4));
      st[2].setAttribute('offset', c.toFixed(4));
      st[3].setAttribute('offset', '1');
    },
  };
}

/**
 * Play the left-to-right write by sweeping the mask gradient over REVEAL_DURATION.
 * Returns { cancel, finish }.
 */
function animateWrite(maskCtl, duration = REVEAL_DURATION) {
  if (reducedMotion()) {
    maskCtl.set(1);
    return { cancel() {} };
  }
  let raf = 0;
  let cancelled = false;
  const start = performance.now();
  const tick = (now) => {
    if (cancelled) return;
    const t = Math.min(1, (now - start) / duration);
    maskCtl.set(1 - Math.pow(1 - t, 3));
    if (t < 1) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return {
    cancel() {
      cancelled = true;
      cancelAnimationFrame(raf);
    },
  };
}

/* ==========================================================================
   SCROLL ROPE — anchored to the "r" tail, weaves down the page
   ========================================================================== */

/**
 * Convert a point in the signature's viewBox to page-space coordinates.
 * The rope layer shares the page's origin (inside #pageRoot), so page space is
 * exactly the rope's viewBox coordinate space.
 */
function signaturePointToPage(sigEl, pageRoot, pt, vb) {
  const sigRect = sigEl.getBoundingClientRect();
  const pageRect = pageRoot.getBoundingClientRect();
  if (!sigRect.width || !sigRect.height) return null;
  // pageRoot is the viewBox origin and scrolls WITH the document, so both
  // rects are in the same viewport frame: subtract pageRect from sigRect (no
  // window.scrollY — adding it double-counts the scroll offset and collapses
  // the start point onto the viewport top when the page loads mid-scroll).
  return {
    x: sigRect.left - pageRect.left + (pt.x / vb.w) * sigRect.width,
    y: sigRect.top - pageRect.top + (pt.y / vb.h) * sigRect.height,
  };
}

/* ==========================================================================
   ROPE PATH BUILDER — right-rail spine (mentCode, band-pass)
   The rope never crosses .specimen-row (slips), project cards or filter pills.
   It leaves the "r" tail, curves into a right-side rail (x = container.right
   + 28px, clamped inside pageRoot), passes the slip band at 0.28 opacity, then
   runs straight down to the footer. Geometry is computed once per layout in
   pageRoot-space (ResizeObserver-synced); scroll only changes dashoffset and
   node states.
   ========================================================================== */

/** Page-space rect, relative to #pageRoot's own top-left (the rope viewBox origin). */
function rectInPage(el, pageRoot) {
  // Both rects are viewport-relative, so their difference is already the
  // pageRoot-space offset. Do NOT add window.scrollY: on a mid-scroll reload
  // r.top and p.top are both negative and the extra scrollY cancels the
  // offset, collapsing every measurement onto the viewport top.
  const r = el.getBoundingClientRect();
  const p = pageRoot.getBoundingClientRect();
  return {
    left: r.left - p.left,
    top: r.top - p.top,
    right: r.right - p.left,
    bottom: r.bottom - p.top,
    width: r.width,
    height: r.height,
  };
}

/**
 * Build the scroll rope path through: "r" tail → drop to slip row top edge →
 * across the top edge (right→left) over each slip center → down the left end →
 * under the row → the index header line → page bottom.
 */
function buildRope(layer, pageRoot, opts) {
  const { sigEl, tail } = opts;
  const w = Math.max(320, Math.round(pageRoot.clientWidth));
  const h = Math.max(600, Math.round(pageRoot.scrollHeight));
  layer.setAttribute('viewBox', `0 0 ${w} ${h}`);
  layer.setAttribute('preserveAspectRatio', 'none');

  const track = layer.querySelector('.rope-track');
  const live = layer.querySelector('.rope-live');
  const node = layer.querySelector('.rope-node');
  const milestoneGroup = layer.querySelector('.rope-milestone-group');

  /* ---- 1. start at the "r" tail ---- */
  let startX;
  let startY;
  let tailDir = [1, 0.6];
  const svgEl = sigEl?.querySelector('svg');
  if (svgEl && tail) {
    const tailPoint = signaturePointToPage(svgEl, pageRoot, tail.pt, tail.vb);
    if (tailPoint) {
      startX = tailPoint.x;
      startY = tailPoint.y;
    }
    if (tail.dir) tailDir = tail.dir;
  }
  if (startX === undefined) {
    startX = w * 0.82;
    startY = Math.min(520, h * 0.22);
  }
  startX = Math.min(w - 24, Math.max(24, startX));
  startY = Math.min(h - 120, Math.max(80, startY));

  /* ---- 2. measure the slip row, the work column and the rail gutter ---- */
  const slipsRow = document.getElementById('indexSlips');
  const slipBoxes = slipsRow
    ? Array.from(slipsRow.querySelectorAll('.slip'))
        .map((el) => rectInPage(el, pageRoot))
        .sort((a, b) => a.left - b.left)
    : [];
  const slipsRect = slipsRow ? rectInPage(slipsRow, pageRoot) : null;

  const workEl = document.getElementById('work');
  const workRect = workEl ? rectInPage(workEl, pageRoot) : null;

  // Right-rail spine: the vertical run sits in the gutter between the content
  // container's right edge and the page edge, clamped so it never leaves
  // pageRoot or drifts over a slip card or filter pill.
  const containerEl = workEl?.querySelector('.container') || null;
  const containerRect = containerEl ? rectInPage(containerEl, pageRoot) : null;
  const railX = containerRect
    ? Math.min(w - 24, Math.max(24, containerRect.right + 28))
    : (workRect ? Math.min(w - 24, Math.max(24, workRect.right + 28)) : w - 24);
  const hasBand = slipBoxes.length > 0;

  /* ---- 3. build ordered waypoints (page space) — right-rail spine ---- */
  const pts = [];
  pts.push({ x: startX, y: startY, kind: 'start' });

  // The slip band's vertical extent (for band placement) + gutter clearance.
  const topEdgeY = slipBoxes.length ? slipBoxes[0].top : (slipsRect ? slipsRect.top : h * 0.4);
  const pad = 18; // clearance from the row edges

  if (slipBoxes.length) {
    // Curve off the "r" tail along its exit tangent, then swing into the rail.
    const entryY = Math.max(startY + 24, topEdgeY - pad - 90);
    pts.push({ x: startX + tailDir[0] * 60, y: entryY, kind: 'tangent' });
    pts.push({ x: railX, y: topEdgeY - pad, kind: 'rail' });

    // Pass the slip band at 0.28 — one rail-crossing waypoint per slip top edge.
    // Dots overlap on a single-row layout and separate when slips wrap (tablet/phone).
    for (let i = 0; i < slipBoxes.length; i += 1) {
      const box = slipBoxes[i];
      pts.push({ x: railX, y: box.top - pad * 0.5, kind: 'top', slip: i });
    }
  } else {
    // Fallback (no slips on this page): curve to the rail and hold it.
    pts.push({ x: startX + tailDir[0] * 60, y: startY + 90, kind: 'tangent' });
    pts.push({ x: railX, y: h * 0.35, kind: 'rail' });
  }

  // Run the rail straight down to the page bottom so the drop stays vertical.
  const lastPt = pts[pts.length - 1];
  pts.push({ x: lastPt.x, y: h - 24, kind: 'end' });

  /* ---- 4. render the rail as a vertical line in the right gutter ----
     The tail→rail entry corners are softened with a small quadratic chamfer
     (r=14). Everything below the rail entry runs straight down, so the line
     never slices a slip card, filter pill or card face. */
  const R = 14;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const nodes = [];

  for (let i = 1; i < pts.length; i += 1) {
    const prev = pts[i - 1];
    const cur = pts[i];
    // Straight line to the entry of this corner
    if (i < pts.length - 1) {
      const next = pts[i + 1];
      // Only chamfer when there is a direction change
      const inVec = { x: cur.x - prev.x, y: cur.y - prev.y };
      const outVec = { x: next.x - cur.x, y: next.y - cur.y };
      const cross = inVec.x * outVec.y - inVec.y * outVec.x;
      if (Math.abs(cross) > 0.5) {
        const inLen = Math.hypot(inVec.x, inVec.y) || 1;
        const outLen = Math.hypot(outVec.x, outVec.y) || 1;
        const r = Math.min(R, inLen / 2, outLen / 2);
        const before = { x: cur.x - (inVec.x / inLen) * r, y: cur.y - (inVec.y / inLen) * r };
        const after = { x: cur.x + (outVec.x / outLen) * r, y: cur.y + (outVec.y / outLen) * r };
        d += ` L ${before.x.toFixed(1)} ${before.y.toFixed(1)} Q ${cur.x.toFixed(1)} ${cur.y.toFixed(1)} ${after.x.toFixed(1)} ${after.y.toFixed(1)}`;
      } else {
        d += ` L ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
      }
    } else {
      d += ` L ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
    }
    if (cur.kind === 'top') {
      nodes.push({ x: cur.x, y: cur.y, kind: cur.kind, slip: cur.slip });
    }
  }

  track.setAttribute('d', d);
  live.setAttribute('d', d);

  const length = live.getTotalLength();
  live.setAttribute('stroke-dasharray', `${length} ${length + 1}`);
  live.setAttribute('stroke-dashoffset', String(length));

  // Band-pass class: restraint across the NO. 01–04 slip band (CSS 0.28)
  live.classList.toggle('is-band', hasBand);

  if (node) {
    node.setAttribute('cx', startX.toFixed(1));
    node.setAttribute('cy', startY.toFixed(1));
    node.setAttribute('r', '5.5');
  }

  /* ---- 5. node markers: one dot per slip, locked to its rail-crossing Y ---- */
  milestoneGroup.textContent = '';
  const slipNodes = nodes
    .filter((n) => n.kind === 'top')
    .map((n) => {
      const dot = document.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('cx', n.x.toFixed(1));
      dot.setAttribute('cy', n.y.toFixed(1));
      dot.setAttribute('r', '4');
      dot.setAttribute('class', 'rope-milestone');
      dot.dataset.slip = String(n.slip);
      milestoneGroup.appendChild(dot);
      return { dot, y: n.y, slip: n.slip };
    });

  // Milestones for the later sections (work / about / contact) still light
  // up based on scroll ratio, but now they sit on the real curve via getPointAtLength.
  const sections = ['work', 'about', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const milestones = sections.map((section) => {
    const top = rectInPage(section, pageRoot).top;
    const ratio = Math.min(0.97, Math.max(0.05, (top - startY) / (h - startY)));
    const scrollRatio = Math.min(1, Math.max(0, (top - window.innerHeight * 0.35) / docHeight));
    const pt = live.getPointAtLength(length * ratio);
    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', pt.x.toFixed(1));
    dot.setAttribute('cy', pt.y.toFixed(1));
    dot.setAttribute('r', '5.5');
    dot.setAttribute('class', 'rope-milestone');
    dot.dataset.ratio = ratio.toFixed(3);
    dot.dataset.scroll = scrollRatio.toFixed(3);
    milestoneGroup.appendChild(dot);
    return { dot, ratio, scrollRatio, section };
  });

  return { length, live, node, milestones, slipNodes, slipRowY: slipsRect ? slipsRect.top : null, railX };
}



/**
 * rAF-throttled scroll handler: ONE read, ONE write — only the dash offset,
 * the relay node opacity, slip-node highlight and milestone states change.
 * Geometry is never recomputed per frame (ResizeObserver handles that).
 */
function createScrollDriver(rope, sectionHook) {
  let queued = false;
  // Layout metrics are cached OUTSIDE scroll/rAF (reading scrollHeight/innerHeight
  // per scroll frame forces a reflow). Re-measured only on debounced resize.
  let docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  let heroH = Math.max(1, window.innerHeight);
  const measure = () => {
    docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    heroH = Math.max(1, window.innerHeight);
  };
  let resizeT = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeT);
    resizeT = window.setTimeout(measure, 150);
  }, { passive: true });

  const driver = {
    rope,
    measure,
    update() {
      queued = false;
      const maxScroll = docMax;

      // Rule 2 — the hero exit (0 → 1 viewport) is the hand-off window: the
      // dashed curve detaches from the relay node and pulls to the slip band.
      // After that the remaining curve follows overall page progress.
      const heroExit = Math.min(1, Math.max(0, window.scrollY / heroH));
      const rest = Math.min(1, Math.max(0, (window.scrollY - heroH) / Math.max(1, maxScroll - heroH)));
      const progress = heroExit < 1 ? heroExit * 0.35 : 0.35 + rest * 0.65;

      const offset = driver.rope.length * (1 - progress);
      driver.rope.live.setAttribute('stroke-dashoffset', String(offset));

      // Relay node: bright at scroll 0, fading while the hero exits.
      if (driver.rope.node) {
        driver.rope.node.setAttribute('opacity', String(Math.max(0, 1 - heroExit * 1.6)));
      }

      // Slip-band nodes: light each dot as the rope tip passes its x position
      // (progress fraction), and mark the matching slip as active for a11y.
      const tipLen = driver.rope.length * progress;
      const tipPt = driver.rope.live.getPointAtLength(tipLen);
      if (driver.rope.slipNodes) {
        driver.rope.slipNodes.forEach(({ dot, y, slip }) => {
          const reached = tipPt.y >= y - 4;
          dot.classList.toggle('is-active', reached);
          const slipEl = document.querySelectorAll('.slip')[slip];
          slipEl?.classList.toggle('is-lit', reached);
        });
      }

      driver.rope.milestones.forEach(({ dot, scrollRatio, section }) => {
        const active = progress >= scrollRatio - 0.02;
        dot.classList.toggle('is-active', active);
        if (sectionHook) sectionHook(section, active);
      });
    },
    onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(driver.update);
    },
  };
  window.addEventListener('scroll', driver.onScroll, { passive: true });
  return driver;
}

/* ==========================================================================
   PUBLIC ENTRY
   ========================================================================== */

/**
 * @param {{ replayButton?: HTMLElement | null, skipSignature?: boolean }} opts
 */
export async function initSignatureRope({ replayButton = null, skipSignature = false } = {}) {
  const pageRoot = document.getElementById('pageRoot');
  const ropeLayer = document.getElementById('scrollRopeLayer');
  const sigEl = document.getElementById('heroSignature');
  const workSection = document.getElementById('work');
  const intro = document.getElementById('signatureIntro');

  const svg = await loadSignatureSvg();
  const geometry = svg ? extractSignatureGeometry(svg) : null;

  let maskCtl = null;
  let writer = null;

  /*
   * Hero signature: the user's signature.svg is inlined into #heroSignature and
   * written left → right with a mask sweep. It sits BELOW the portrait but ABOVE
   * the stage background (z-index in css/hero-stage.css).
   * When skipSignature is set (home page), #heroSignature is owned by the
   * signature → hairline-rail module instead, so we only compute geometry —
   * the page-wide rope still anchors to the signature's "r" tail.
   */
  if (!skipSignature && sigEl && svg) {
    sigEl.textContent = '';
    sigEl.appendChild(svg);
    maskCtl = setupWriteMask(svg);
    maskCtl.set(reducedMotion() ? 1 : 0);

    // Expose the ink's real bounds + tail on the host so CSS can align the reveal.
    if (geometry) {
      // NB: the luminance accent lives on the relay node in #scrollRopeLayer (Rule 2);
      // the signature itself stays flat #FFFFFF ink (Rule 1).
      sigEl.style.setProperty('--sig-x', geometry.bboxFrac.x.toFixed(4));
      sigEl.style.setProperty('--sig-y', geometry.bboxFrac.y.toFixed(4));
      sigEl.style.setProperty('--sig-w', geometry.bboxFrac.w.toFixed(4));
      sigEl.style.setProperty('--sig-h', geometry.bboxFrac.h.toFixed(4));
      sigEl.style.setProperty('--sig-tail-x', geometry.tailFrac.x.toFixed(4));
      sigEl.style.setProperty('--sig-tail-y', geometry.tailFrac.y.toFixed(4));
    }

    // Drop the legacy intro overlay if it still exists in the markup
    if (intro) intro.classList.add('is-done');
  }

  const playWrite = (duration = REVEAL_DURATION) => {
    if (!maskCtl) return;
    writer?.cancel();
    maskCtl.set(0);
    writer = animateWrite(maskCtl, duration);
  };

  /* ---- scroll rope ---- */
  let rope = null;
  let driver = null;

  const sectionHook = (section, active) => {
    section.classList.toggle('is-lit', active);
  };

  const rebuild = () => {
    if (!ropeLayer || !pageRoot) return;
    const tail = geometry
      ? {
          pt: { x: geometry.tailFrac.x * geometry.viewBox.w, y: geometry.tailFrac.y * geometry.viewBox.h },
          vb: geometry.viewBox,
          dir: geometry.tailDir,
        }
      : null;
    rope = buildRope(ropeLayer, pageRoot, { sigEl, tail });
    if (!driver) {
      driver = createScrollDriver(rope, sectionHook);
    } else {
      driver.rope = rope;
    }
    driver.update();
    void workSection;
  };

  rebuild();

  // Geometry changes with any layout change (viewport resize, fonts settling,
  // slips wrapping on narrow screens). ResizeObserver on the page root rebuilds
  // the path; scroll itself never recomputes geometry.
  if ('ResizeObserver' in window && pageRoot) {
    let roTimer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(roTimer);
      roTimer = window.setTimeout(rebuild, 120);
    });
    ro.observe(pageRoot);
  }
  window.addEventListener('resize', () => {
    window.clearTimeout(rebuild._t);
    rebuild._t = window.setTimeout(rebuild, 160);
  });

  // Boot: write the signature, then start the rope from its "r" tail.
  // (Scroll position is already handled by the scroll driver — the rope is always tied to scroll.)
  playWrite();

  // Replay: re-write the hero signature and re-run the scroll rope hand-off
  replayButton?.addEventListener('click', () => {
    playWrite();
    // a tiny scroll nudge so the rope re-anchors after layout settles
    const y = window.scrollY;
    window.scrollTo({ top: Math.max(0, y - 1), behavior: 'auto' });
    window.scrollTo({ top: y, behavior: 'auto' });
    driver?.update();
  });

  // Expose for hero-orbit (it can ask for the tail point to start particles etc.)
  return {
    geometry,
    play: () => playWrite(),
    rebuild,
    get rope() {
      return rope;
    },
  };
}
