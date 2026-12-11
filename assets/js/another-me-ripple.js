/* another_me background: small ASCII characters that follow the pointer like a hand brushed over silk.
 * The pointer lays a soft, narrow trail on a coarse grid of cells. The trail barely spreads (a little
 * blur) and fades in about half a second, with a slow sheen running across it, so it reads as cloth
 * catching the light, not water rings. Each lit cell is drawn as a character, "." at the edge of the
 * trail to small letters at its middle. Nothing is drawn while the pointer is still.
 * Reduced motion turns the effect off.
 * window.AMRipple.brush(x0, y0, x1, y1, amount) and .drop(x, y, amount) let other code touch the silk. */
(() => {
  const canvas = document.querySelector('.ripple');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RAMP = '.,:-~=+icoe';
  const FADE = 0.9;   // per 60 Hz step
  const BLUR = 0.06;    // how much each cell takes from its neighbours: small, so the trail stays narrow
  const RADIUS = 1.1;   // brush radius in cells
  const LEVELS = 5;

  let W = 0, H = 0, dpr = 1, cell = 14, cols = 0, rows = 0;
  let field = new Float32Array(0), next = new Float32Array(0);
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
    field = new Float32Array(cols * rows); next = new Float32Array(cols * rows);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
  }

  /* Press a soft round brush into the silk at (x, y). */
  function drop(x, y, amount = 0.5, radius = RADIUS) {
    if (reduced.matches || !cols) return;
    const gx = x / cell + 0.5, gy = y / cell + 0.5;
    const reach = Math.ceil(radius * 2);
    const s2 = 2 * radius * radius;
    for (let cy = Math.max(1, Math.floor(gy) - reach); cy <= Math.min(rows - 2, Math.floor(gy) + reach); cy++) {
      for (let cx = Math.max(1, Math.floor(gx) - reach); cx <= Math.min(cols - 2, Math.floor(gx) + reach); cx++) {
        const d2 = (cx - gx) ** 2 + (cy - gy) ** 2;
        const i = cy * cols + cx;
        field[i] = Math.min(1.4, field[i] + amount * Math.exp(-d2 / s2));
      }
    }
    wake();
  }
  /* Drag the brush along a segment, half a cell at a time. */
  function brush(x0, y0, x1, y1, amount = 0.3) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(dist / (cell * 0.5)));
    for (let k = 1; k <= n; k++) drop(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, amount);
  }

  function step() {
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
        const around = (field[i - 1] + field[i + 1] + field[i - cols] + field[i + cols]) * 0.25;
        next[i] = (field[i] * (1 - BLUR) + around * BLUR) * FADE;
      }
    }
    const t = field; field = next; next = t;
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    for (const b of buckets) b.length = 0;
    let energy = 0;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
        const f = field[i];
        energy += f;
        if (f < 0.09) continue;
        /* A slow diagonal sheen, like light moving over the cloth. */
        const sheen = 0.78 + 0.22 * Math.sin(x * 0.55 + y * 0.35 - now * 0.005);
        const u = Math.min(1, f * sheen) ** 0.7;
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
      ctx.globalAlpha = 0.14 + (l / (LEVELS - 1)) * 0.46;
      for (let k = 0; k < b.length; k += 3) ctx.fillText(b[k + 2], b[k], b[k + 1]);
    }
    ctx.globalAlpha = 1;
    return energy;
  }

  function tick(now) {
    frame = 0;
    /* Step at a steady 60 Hz so the trail fades at the same pace on fast screens. */
    const steps = lastT ? Math.min(3, Math.round((now - lastT) / 16.7)) : 1;
    lastT = now;
    for (let s = 0; s < steps; s++) step();
    const energy = draw(now);
    quiet = energy < 0.3 ? quiet + 1 : 0;
    if (quiet > 20) { lastT = 0; ctx.clearRect(0, 0, W, H); return; }
    frame = requestAnimationFrame(tick);
  }
  function wake() { if (!frame && !document.hidden) { quiet = 0; frame = requestAnimationFrame(tick); } }

  window.addEventListener('pointermove', event => {
    if (reduced.matches) return;
    const x = event.clientX, y = event.clientY;
    if (last) {
      /* Faster strokes leave a slightly brighter trail, never a wider one. */
      const speed = Math.hypot(x - last.x, y - last.y);
      brush(last.x, last.y, x, y, Math.min(0.42, 0.16 + speed / cell * 0.03));
    }
    last = { x, y };
  }, { passive: true });
  window.addEventListener('pointerdown', event => { if (!event.target.closest('.sheet, button, a, [contenteditable]')) drop(event.clientX, event.clientY, 0.9, 1.8); }, { passive: true });
  document.addEventListener('pointerleave', () => { last = null; });
  window.addEventListener('blur', () => { last = null; });

  new MutationObserver(readInk).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden && frame) { cancelAnimationFrame(frame); frame = 0; lastT = 0; } });

  readInk();
  resize();
  window.AMRipple = { drop, brush };
})();
