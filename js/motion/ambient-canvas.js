/* js/motion/ambient-canvas.js · connected: js/main.js, css/base.css (#particleCanvas), css/motion.css
   code type: motion module · exports: initAmbientCanvas, detectLowPower
   purpose: procedural canvas particle + bloom field with adaptive step-down on low-RAM/mobile · last edit 2026-12-27 */

const DPR_CAP = 1.5;

/** Heuristic low-power detection: prefers-reduced-motion, small viewport, low cores or low memory. */
export function detectLowPower() {
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mqCoarse = window.matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4; // GB when available
  const narrow = window.innerWidth < 768;
  return mqReduce || mqCoarse || narrow || cores <= 4 || memory <= 4;
}

/**
 * @param {HTMLCanvasElement} canvas
 */
export function initAmbientCanvas(canvas) {
  if (!canvas) return { destroy() { }, refreshTheme() { } };
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return { destroy() { }, refreshTheme() { } };

  const lowPower = detectLowPower();
  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let raf = 0;
  let running = false;
  let lastFrame = 0;
  const pointer = { x: 0, y: 0, active: false };

  // Adaptive budget: fewer particles, larger frame interval on low-power devices
  const budget = lowPower
    ? { count: 22, minR: 0.6, maxR: 1.4, fps: 30, bloom: false }
    : { count: 64, minR: 0.5, maxR: 1.8, fps: 60, bloom: true };

  let isLight = document.documentElement.dataset.theme === 'light';

  const palette = () => (isLight ? 'rgba(20, 23, 26, 0.34)' : 'rgba(161, 181, 216, 0.5)');

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pointer.x = width / 2;
    pointer.y = height / 2;
    seed();
  }

  function seed() {
    const count = lowPower ? budget.count : Math.round(budget.count * Math.min(1.4, width / 1200 + 0.5));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: budget.minR + Math.random() * (budget.maxR - budget.minR),
      a: 0.25 + Math.random() * 0.55,
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette();

    const pullX = (pointer.x - width / 2) * 0.00014;
    const pullY = (pointer.y - height / 2) * 0.00014;

    for (const p of particles) {
      p.x += p.vx + pullX;
      p.y += p.vy + pullY;
      if (p.x < -8) p.x = width + 8;
      if (p.x > width + 8) p.x = -8;
      if (p.y < -8) p.y = height + 8;
      if (p.y > height + 8) p.y = -8;

      ctx.globalAlpha = p.a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // One restrained bloom pass: link nearest neighbours only on capable devices
    if (budget.bloom && particles.length > 1) {
      ctx.strokeStyle = isLight ? 'rgba(20, 23, 26, 0.06)' : 'rgba(161, 181, 216, 0.09)';
      ctx.lineWidth = 1;
      const maxDist = 130;
      for (let i = 0; i < particles.length; i += 1) {
        for (let j = i + 1; j < particles.length; j += 1) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          if (dx * dx + dy * dy < maxDist * maxDist) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
    }
  }

  const frameInterval = 1000 / budget.fps;

  function loop(now) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (now - lastFrame < frameInterval) return;
    lastFrame = now;
    // Pause drawing when the tab is hidden or scrolled far past the hero
    if (document.hidden || window.scrollY > window.innerHeight * 1.5) return;
    draw();
  }

  function onPointerMove(e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }

  function onResize() {
    resize();
  }

  function start() {
    if (running) return;
    running = true;
    lastFrame = 0;
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function onVisibility() {
    if (document.hidden) stop();
    else start();
  }

  resize();
  draw();
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  start();

  return {
    destroy() {
      stop();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
    },
    refreshTheme() {
      isLight = document.documentElement.dataset.theme === 'light';
      draw();
    },
    get lowPower() {
      return lowPower;
    },
  };
}
