/* js/motion/bust-cloud.js · connected: js/main.js, css/hero-stage.css (#bustCanvas)
   code type: motion module · exports: initBustCloud
   purpose: adaptive 3D bust point cloud on WebGL — scroll-linked shader uniforms,
   DPR clamp, density scaling, offscreen/tab-hidden pause, deterministic disposal,
   reduced-motion static frame · last edit 2026-12-29 */

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Deterministic PRNG so the cloud is identical every load (idempotent states) */
function mulberry32(seed) {
  return function rand() {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Floor plan: density tiers chosen from device capability (constrained hardware
   gets fewer points; the shader is the same, the draw call shrinks). */
function densityFor({ lowPower, cores, mem, mobile }) {
  if (mobile || lowPower) return 6000;
  if (cores <= 8 || mem <= 8) return 14000;
  return 24000;
}

function dprClamp(mobile) {
  const raw = window.devicePixelRatio || 1;
  return Math.min(raw, mobile ? 1 : 1.75);
}

/* ---- GLSL: a monochrome head-cloud big enough to read as a bust ---- */
const VERT = `
attribute vec3 aPos;
attribute float aSeed;
uniform float uTime;
uniform float uScroll;     /* 0 at hero, 1 as the hero exits */
uniform float uRipple;     /* gentle breathing */
uniform float uDisperse;   /* scroll-out dispersal 0 → 1 */
uniform vec2  uSkew;
uniform mat4  uModelView;
uniform mat4  uProj;
varying float vAlpha;
varying float vDepth;

void main() {
  vec3 p = aPos;

  /* Bust silhouette: ellipsoid dome with shoulders dropping below */
  float head = smoothstep(0.62, 0.2, p.y);          /* 1 in head, 0 in shoulders */
  float breathe = sin(uTime * 0.6 + aSeed * 6.2831) * 0.035;
  p.x *= 0.72 + 0.3 * head;
  p.z *= 0.86;                                       /* flatten for a head volume */
  p.y -= 0.38;                                       /* seat the chin off centre */
  p.y += breathe * (0.4 + uRipple);

  /* Pointer parallax skew + scroll-out dispersal (push away from the spine) */
  p.x += uSkew.x * 0.08 * (0.3 + aSeed);
  p.y += uSkew.y * 0.04;
  vec3 dir = normalize(vec3(p.x, p.y * 0.6, p.z) + 0.0001);
  p += dir * uDisperse * (0.25 + aSeed * 0.65);

  vec4 mv = uModelView * vec4(p, 1.0);
  gl_Position = uProj * mv;
  gl_PointSize = mix(2.6, 1.2, uScroll) * (1.0 - 0.35 * uDisperse) * (300.0 / -mv.z);
  vDepth = -mv.z;
  vAlpha = (0.35 + aSeed * 0.65) * (1.0 - 0.55 * uScroll);
}
`;

const FRAG = `
precision mediump float;
uniform vec3 uColor;
varying float vAlpha;
varying float vDepth;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c);
  if (d > 0.25) discard;
  float edge = smoothstep(0.25, 0.02, d);
  gl_FragColor = vec4(uColor, vAlpha * edge);
}
`;

/* Tiny column-major mat4 helpers (no dependency) */
function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function lookAt(eye, center, up) {
  let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ]);
}

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('[bust-cloud] shader compile failed:', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

/**
 * @param {{ canvas?: HTMLCanvasElement | null, stage?: HTMLElement | null, lowPower?: boolean }} opts
 */
export function initBustCloud({ canvas = null, stage = null, lowPower = false } = {}) {
  const fallback = { setScroll() { }, dispose() { }, ready: false };
  if (!canvas) return fallback;

  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  if (!gl) return fallback;

  const rm = reducedMotion();
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  const cores = navigator.hardwareConcurrency || 8;
  const mem = navigator.deviceMemory || 8;
  const density = densityFor({ lowPower, cores, mem, mobile });

  /* ---- shaders + program ---- */
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return fallback;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('[bust-cloud] link failed:', gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return fallback;
  }

  const aPos = gl.getAttribLocation(prog, 'aPos');
  const aSeed = gl.getAttribLocation(prog, 'aSeed');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uScroll = gl.getUniformLocation(prog, 'uScroll');
  const uRipple = gl.getUniformLocation(prog, 'uRipple');
  const uDisperse = gl.getUniformLocation(prog, 'uDisperse');
  const uSkew = gl.getUniformLocation(prog, 'uSkew');
  const uColor = gl.getUniformLocation(prog, 'uColor');
  const uModelView = gl.getUniformLocation(prog, 'uModelView');
  const uProj = gl.getUniformLocation(prog, 'uProj');

  /* ---- geometry buffer: ellipsoid cloud, deterministic ---- */
  const rand = mulberry32(1337);
  const pos = new Float32Array(density * 3);
  const seeds = new Float32Array(density);
  for (let i = 0; i < density; i += 1) {
    // Fibonacci-ish sphere sampling with jitter → even coverage
    const t = (i + 0.5) / density;
    const phi = Math.acos(1 - 2 * t);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 0.62 + rand() * 0.38; // shell + interior
    pos[i * 3 + 0] = Math.cos(theta) * Math.sin(phi) * r;
    pos[i * 3 + 1] = Math.cos(phi) * r;
    pos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
    seeds[i] = rand();
  }

  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
  const seedBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

  /* ---- state ---- */
  let scroll = 0;        // 0 → 1 hero exit
  let targetScroll = 0;
  let skewX = 0;
  let skewY = 0;
  let targetSkewX = 0;
  let targetSkewY = 0;
  let raf = 0;
  let lastTime = 0;
  let disposed = false;
  let visible = true;    // IntersectionObserver
  let tabVisible = !document.hidden;

  const reducedScroll = { v: 0 };

  /* ---- viewport ---- */
  const resize = () => {
    if (disposed) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = dprClamp(mobile);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  };

  /* ---- draw one frame ---- */
  const modelView = lookAt([0, 0, 3.0], [0, 0, 0], [0, 1, 0]);
  const draw = (time) => {
    if (disposed) return;
    const rect = canvas.getBoundingClientRect();
    const aspect = rect.width / Math.max(1, rect.height);

    // Damped interpolation → every scroll state is reversible/idempotent
    scroll += (targetScroll - scroll) * 0.08;
    skewX += (targetSkewX - skewX) * 0.12;
    skewY += (targetSkewY - skewY) * 0.12;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 0, 0);

    gl.uniformMatrix4fv(uProj, false, perspective(0.9, aspect, 0.1, 20));
    gl.uniformMatrix4fv(uModelView, false, modelView);

    gl.uniform1f(uTime, time);
    gl.uniform1f(uScroll, scroll);
    gl.uniform1f(uRipple, rm ? 0 : 1);
    gl.uniform1f(uDisperse, scroll);
    gl.uniform2f(uSkew, skewX, skewY);
    gl.uniform3f(uColor, 0.94, 0.96, 0.98);

    gl.drawArrays(gl.POINTS, 0, density);
  };

  /* ---- rAF loop with deterministic pause ---- */
  const tick = (now) => {
    if (disposed) return;
    const dt = Math.min(48, now - (lastTime || now));
    lastTime = now;
    draw(now / 1000 + dt * 0.0001);
    if (visible && tabVisible && !rm) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
    }
  };

  const start = () => {
    if (disposed || raf || rm) return;
    if (!visible || !tabVisible) return;
    lastTime = 0;
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  /* reduced motion: snap to one still, high-contrast frame */
  if (rm) {
    resize();
    scroll = 0;
    targetScroll = 0;
    draw(0);
    canvas.classList.add('is-ready');
    return {
      setScroll(v) {
        scroll = v;
        draw(0);
      },
      dispose() {
        disposed = true;
        gl.deleteBuffer(posBuf);
        gl.deleteBuffer(seedBuf);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        gl.deleteProgram(prog);
      },
      ready: true,
    };
  }

  // ResizeObserver on the canvas (DPR clamp on every layout change)
  resize();
  canvas.classList.add('is-ready');

  let ro = null;
  if ('ResizeObserver' in window) {
    ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
  }
  const onResize = () => resize();
  window.addEventListener('resize', onResize);

  // Pause when offscreen
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        visible = en.isIntersecting;
        if (visible) start(); else stop();
      });
    }, { threshold: 0.01 });
    io.observe(canvas);
  }

  // Pause when the tab is hidden
  const onVis = () => {
    tabVisible = !document.hidden;
    if (tabVisible) start(); else stop();
  };
  document.addEventListener('visibilitychange', onVis);

  // Pointer skew (subtle; only on the stage)
  const onMove = (e) => {
    if (e.pointerType === 'touch') return;
    const r = (stage || canvas).getBoundingClientRect();
    targetSkewX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 0.5;
    targetSkewY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 0.35;
  };
  const onLeave = () => { targetSkewX = 0; targetSkewY = 0; };
  (stage || canvas).addEventListener('pointermove', onMove, { passive: true });
  (stage || canvas).addEventListener('pointerleave', onLeave);

  start();

  return {
    ready: true,
    get density() { return density; },
    /** scroll progress 0 → 1 (hero exit): 0 = bust centred, 1 = dispersed */
    setScroll(v) {
      reducedScroll.v = Math.max(0, Math.min(1, v));
      targetScroll = reducedScroll.v;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      (stage || canvas).removeEventListener('pointermove', onMove);
      (stage || canvas).removeEventListener('pointerleave', onLeave);
      ro?.disconnect();
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(seedBuf);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(prog);
    },
  };
}