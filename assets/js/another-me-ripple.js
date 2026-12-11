/* another_me background: small ASCII letters that show the pointer pressing a groove into silk.
 * The pointer presses a soft dent into a height field on a coarse grid of cells. Each cell is shaded
 * by the slope of the cloth under a light from the upper left, so a stroke leaves two lines of letters,
 * one on each wall of the groove: the wall facing the light and the wall in shadow. The floor of the
 * groove, right on the path, stays flat and empty. The cloth springs back in well under a second.
 * Nothing is drawn while the cloth is flat. Reduced motion turns the effect off.
 * window.AMRipple.brush(x0, y0, x1, y1, depth) and .drop(x, y, depth, radius) let other code press it. */
(() => {
  const canvas = document.querySelector('.ripple');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RAMP = '.,:-~=+icoe';
  const STEP = 1000 / 60;     // the cloth relaxes in fixed 60 Hz steps, whatever the screen's refresh rate
  const RELAX = 0.94;         // depth kept per step: a stroke is gone in under a second
  const BLUR = 0.08;          // the dent softens a little as it relaxes
  const RADIUS = 1.5;         // dent size in cells: floor about 1 cell either side of the path, walls out to about 2.6
  const LIGHT = [-0.55, -0.83]; // light from the upper left (screen y points down)
  const LEVELS = 6;

  let W = 0, H = 0, dpr = 1, cell = 14, cols = 0, rows = 0;
  let depth = new Float32Array(0), next = new Float32Array(0);
  let ink = '#1b1d1a', darkTheme = false;
  let frame = 0, lastT = 0, carry = 0, quiet = 0;
  let last = null;
  const buckets = Array.from({ length: LEVELS }, () => []);

  function readInk() {
    ink = getComputedStyle(html).getPropertyValue('--ink').trim() || ink;
    darkTheme = html.dataset.theme === 'dark';
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cell = W < 600 ? 12 : 14;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    cols = Math.ceil(W / cell) + 2; rows = Math.ceil(H / cell) + 2;
    depth = new Float32Array(cols * rows); next = new Float32Array(cols * rows);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
  }

  /* Press a round dent into the cloth at (x, y): a flat floor, then walls that ease up to the surface.
   * The flat floor is what keeps the path itself empty. Pressing twice in one place does not dig deeper. */
  function drop(x, y, amount = 0.9, radius = RADIUS) {
    if (reduced.matches || !cols) return;
    const gx = x / cell + 0.5, gy = y / cell + 0.5;
    const inner = radius * 0.6, outer = radius * 1.75;
    const reach = Math.ceil(outer) + 1;
    for (let cy = Math.max(1, Math.floor(gy) - reach); cy <= Math.min(rows - 2, Math.floor(gy) + reach); cy++) {
      for (let cx = Math.max(1, Math.floor(gx) - reach); cx <= Math.min(cols - 2, Math.floor(gx) + reach); cx++) {
        const i = cy * cols + cx;
        const t = (Math.hypot(cx - gx, cy - gy) - inner) / (outer - inner);
        const d = amount * (t <= 0 ? 1 : t >= 1 ? 0 : 1 - t * t * (3 - 2 * t));
        if (d > depth[i]) depth[i] = d;
      }
    }
    wake();
  }
  /* Drag the dent along a segment, a third of a cell at a time, so the groove has no beads. */
  function brush(x0, y0, x1, y1, amount = 0.9) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (cell / 3)));
    for (let k = 1; k <= n; k++) drop(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, amount);
  }

  function relax() {
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
        const around = (depth[i - 1] + depth[i + 1] + depth[i - cols] + depth[i + cols]) * 0.25;
        next[i] = (depth[i] * (1 - BLUR) + around * BLUR) * RELAX;
      }
    }
    const t = depth; depth = next; next = t;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const b of buckets) b.length = 0;
    let total = 0;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
        total += depth[i];
        /* Slope of the cloth (the dent deepens toward +gx, +gy). */
        const gx = (depth[i + 1] - depth[i - 1]) * 0.5;
        const gy = (depth[i + cols] - depth[i - cols]) * 0.5;
        const slope = Math.hypot(gx, gy);
        if (slope < 0.045) continue;
        /* The wall's normal tilts along the slope (gx, gy): +1 where it faces the light, -1 where it faces
         * away. In a dent the wall above the path faces down, into shadow; the wall below catches the light. */
        const facing = (gx * LIGHT[0] + gy * LIGHT[1]) / slope;
        /* Ink means brightness on the dark theme and darkness on the light one. */
        const tone = darkTheme ? (1 + facing) / 2 : (1 - facing) / 2;
        const u = Math.min(1, slope / 0.32) * (0.2 + 0.8 * tone);
        if (u < 0.05) continue;
        const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(u * RAMP.length))];
        const level = Math.min(LEVELS - 1, Math.floor(u * LEVELS));
        buckets[level].push((x - 1) * cell + cell / 2, (y - 1) * cell + cell / 2, ch);
      }
    }
    ctx.fillStyle = ink;
    ctx.font = `500 ${Math.round(cell * 0.82)}px ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let l = 0; l < LEVELS; l++) {
      const b = buckets[l];
      if (!b.length) continue;
      ctx.globalAlpha = 0.14 + (l / (LEVELS - 1)) * 0.66;
      for (let k = 0; k < b.length; k += 3) ctx.fillText(b[k + 2], b[k], b[k + 1]);
    }
    ctx.globalAlpha = 1;
    return total;
  }

  function tick(now) {
    frame = 0;
    /* Bank the time since the last frame and relax in whole 60 Hz steps: on a 120 or 144 Hz screen
     * some frames take no step, others one, so the cloth springs back at the same pace everywhere. */
    carry += lastT ? Math.min(250, now - lastT) : STEP;
    lastT = now;
    let steps = 0;
    while (carry >= STEP && steps < 8) { relax(); carry -= STEP; steps++; }
    if (steps === 8) carry = 0;
    const total = draw();
    quiet = total < 0.4 ? quiet + 1 : 0;
    if (quiet > 12) { depth.fill(0); lastT = 0; carry = 0; ctx.clearRect(0, 0, W, H); return; }
    frame = requestAnimationFrame(tick);
  }
  function wake() { if (!frame && !document.hidden) { quiet = 0; frame = requestAnimationFrame(tick); } }

  window.addEventListener('pointermove', event => {
    if (reduced.matches) return;
    const x = event.clientX, y = event.clientY;
    if (last) {
      /* A quicker stroke presses a little deeper, so it shows a little more. */
      const speed = Math.hypot(x - last.x, y - last.y);
      brush(last.x, last.y, x, y, Math.min(1, 0.7 + speed / cell * 0.05));
    }
    last = { x, y };
  }, { passive: true });
  window.addEventListener('pointerdown', event => { if (!event.target.closest('.sheet, button, a, [contenteditable]')) drop(event.clientX, event.clientY, 1.1, 2.2); }, { passive: true });
  document.addEventListener('pointerleave', () => { last = null; });
  window.addEventListener('blur', () => { last = null; });

  new MutationObserver(readInk).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden && frame) { cancelAnimationFrame(frame); frame = 0; lastT = 0; carry = 0; } });

  readInk();
  resize();
  window.AMRipple = { drop, brush };
})();
