/* another_me background: small ASCII characters that ripple like water where the pointer passes.
 * A coarse grid of cells runs the classic two-buffer wave equation; each moving cell is drawn as a
 * character whose weight follows the wave's height, from "." at the edge of a ring to "@" at its crest.
 * Still water draws nothing, so the page stays empty until someone touches it.
 * Reduced motion turns the effect off. window.AMRipple.drop(x, y, strength) makes a splash from code. */
(() => {
  const canvas = document.querySelector('.ripple');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RAMP = '.,:;~-=+icoxeasw#@';
  const DAMP = 0.95;
  const LEVELS = 6;

  let W = 0, H = 0, dpr = 1, cell = 14, cols = 0, rows = 0;
  let cur = new Float32Array(0), prev = new Float32Array(0);
  let ink = '#1b1d1a';
  let frame = 0, lastT = 0, quiet = 0;
  let last = null;
  const buckets = Array.from({ length: LEVELS }, () => []);

  function readInk() { ink = getComputedStyle(html).getPropertyValue('--ink').trim() || ink; }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cell = W < 600 ? 12 : 14;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    cols = Math.ceil(W / cell) + 2; rows = Math.ceil(H / cell) + 2;
    cur = new Float32Array(cols * rows); prev = new Float32Array(cols * rows);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
  }

  function drop(x, y, strength = 4, radius = 1) {
    if (reduced.matches || !cols) return;
    const cx = Math.round(x / cell) + 1, cy = Math.round(y / cell) + 1;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const gx = cx + dx, gy = cy + dy;
        if (gx < 1 || gy < 1 || gx >= cols - 1 || gy >= rows - 1) continue;
        const fall = 1 - Math.hypot(dx, dy) / (radius + 1);
        if (fall > 0) cur[gy * cols + gx] += strength * fall;
      }
    }
    wake();
  }

  function step() {
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
        const v = (cur[i - 1] + cur[i + 1] + cur[i - cols] + cur[i + cols]) * 0.5 - prev[i];
        prev[i] = v * DAMP;
      }
    }
    const t = cur; cur = prev; prev = t;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const b of buckets) b.length = 0;
    let energy = 0;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
        const a = Math.abs(cur[i]);
        energy += a;
        if (a < 0.28) continue;
        /* Heights are mapped on a curve, so most of a ring reads as letters and only its edge as dots. */
        const u = Math.min(1, a / 3.4) ** 0.55;
        const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(u * RAMP.length))];
        const level = Math.min(LEVELS - 1, Math.floor(u * LEVELS));
        buckets[level].push((x - 1) * cell + cell / 2, (y - 1) * cell + cell / 2, ch);
      }
    }
    ctx.fillStyle = ink;
    ctx.font = `500 ${Math.round(cell * 0.86)}px ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let l = 0; l < LEVELS; l++) {
      const b = buckets[l];
      if (!b.length) continue;
      ctx.globalAlpha = 0.22 + (l / (LEVELS - 1)) * 0.55;
      for (let k = 0; k < b.length; k += 3) ctx.fillText(b[k + 2], b[k], b[k + 1]);
    }
    ctx.globalAlpha = 1;
    return energy;
  }

  function tick(now) {
    frame = 0;
    /* Step at a steady 60 Hz so the rings spread at the same speed on fast screens. */
    const steps = lastT ? Math.min(3, Math.round((now - lastT) / 16.7)) : 1;
    lastT = now;
    for (let s = 0; s < steps; s++) step();
    const energy = draw();
    quiet = energy < 1 ? quiet + 1 : 0;
    if (quiet > 30) { lastT = 0; ctx.clearRect(0, 0, W, H); return; }
    frame = requestAnimationFrame(tick);
  }
  function wake() { if (!frame && !document.hidden) { quiet = 0; frame = requestAnimationFrame(tick); } }

  /* The pointer drags a trail of small drops; a press makes a bigger splash. */
  window.addEventListener('pointermove', event => {
    if (reduced.matches) return;
    const x = event.clientX, y = event.clientY;
    if (last) {
      const dist = Math.hypot(x - last.x, y - last.y);
      const n = Math.min(24, Math.max(1, Math.floor(dist / cell)));
      const strength = Math.min(7, 2.6 + dist / cell * 0.5);
      for (let k = 1; k <= n; k++) drop(last.x + (x - last.x) * k / n, last.y + (y - last.y) * k / n, strength / Math.sqrt(n) * 2, 0);
    }
    last = { x, y };
  }, { passive: true });
  window.addEventListener('pointerdown', event => { if (!event.target.closest('.sheet, button, a, [contenteditable]')) drop(event.clientX, event.clientY, 16, 2); }, { passive: true });
  document.addEventListener('pointerleave', () => { last = null; });
  window.addEventListener('blur', () => { last = null; });

  new MutationObserver(readInk).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden && frame) { cancelAnimationFrame(frame); frame = 0; lastT = 0; } });

  readInk();
  resize();
  window.AMRipple = { drop };
})();
