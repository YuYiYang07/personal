/* A pencil-sketch globe.
 * It peeks over the bottom edge of the hero, rises and turns as you scroll, and settles on the left of the
 * Education chapter (the .globe-slot), where it stays and scrolls away with the page. On arrival a pin
 * drops on Singapore and a little red watercolor blooms under it.
 * Drawing: Natural Earth 1:110m land (academic-globe-data.js), orthographic projection, graphite strokes
 * with grain, hatching for land and for the shaded limb, a faint graticule and a few connected nodes. */
(() => {
  const data = window.ACADEMIC_GLOBE;
  const canvas = document.querySelector('.globe-canvas');
  const slot = document.querySelector('.globe-slot');
  if (!data || !canvas || !slot || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const html = document.documentElement;
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RAD = Math.PI / 180;
  const SG = [103.82 * RAD, 1.35 * RAD];
  const NODES = [[103.82, 1.35], [120.16, 30.27], [139.69, 35.69], [151.21, -33.87], [77.21, 28.61], [-0.13, 51.51], [-74.0, 40.71], [-122.42, 37.77], [36.82, -1.29], [55.27, 25.2]].map(([a, b]) => [a * RAD, b * RAD]);
  const LINKS = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 9], [1, 2], [4, 9], [9, 5], [5, 6], [6, 7], [5, 8], [8, 9]];
  const rings = data.land.map(r => Float64Array.from(r, v => v * RAD));

  let W = 0;
  let H = 0;
  let dpr = 1;
  let pat = null;
  let inkRGB = [44, 42, 38];
  let spin = 0;
  let last = performance.now();
  let raf = 0;
  let pinStart = null;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const ink = a => `rgba(${inkRGB[0]},${inkRGB[1]},${inkRGB[2]},${a})`;
  /* Small deterministic noise, so the pencil wobble does not flicker between frames. */
  const noise = (i, k = 1) => Math.sin(i * 12.9898 * k + 78.233) * 0.5 + Math.sin(i * 4.1414 + k) * 0.5;

  /* ---------- pencil materials ---------- */
  function tile(size, draw) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    return ctx.createPattern(c, 'repeat');
  }
  function diagonal(g, n, w, a, both = false) {
    g.strokeStyle = ink(a);
    g.lineWidth = w;
    g.lineCap = 'square';
    const seg = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    seg(-1, n + 1, n + 1, -1); seg(-n / 2 - 1, n / 2 + 1, n / 2 + 1, -n / 2 - 1); seg(n / 2 - 1, n * 1.5 + 1, n * 1.5 + 1, n / 2 - 1);
    if (both) { seg(-1, -1, n + 1, n + 1); seg(-n / 2 - 1, n / 2 - 1, n / 2 + 1, n * 1.5 + 1); seg(n / 2 - 1, -n / 2 - 1, n * 1.5 + 1, n / 2 + 1); }
  }
  function materials() {
    inkRGB = html.dataset.theme === 'dark' ? [222, 216, 204] : [44, 42, 38];
    /* Graphite grain: strokes take their colour from this speckled tile. */
    const grain = document.createElement('canvas');
    grain.width = grain.height = 96;
    const g = grain.getContext('2d');
    const img = g.createImageData(96, 96);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = Math.random();
      img.data[i] = inkRGB[0]; img.data[i + 1] = inkRGB[1]; img.data[i + 2] = inkRGB[2];
      img.data[i + 3] = n < 0.16 ? 40 : 150 + n * 105;
    }
    g.putImageData(img, 0, 0);
    pat = {
      grain: ctx.createPattern(grain, 'repeat'),
      land: tile(Math.round(6 * dpr), (c, n) => diagonal(c, n, 0.75 * dpr, 0.9)),
      shade: tile(Math.round(4.5 * dpr), (c, n) => diagonal(c, n, 0.6 * dpr, 0.9, true))
    };
  }

  /* ---------- projection ---------- */
  function projector(cx, cy, R, lam0, phi0) {
    const sp0 = Math.sin(phi0);
    const cp0 = Math.cos(phi0);
    return (lam, phi) => {
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      const dl = lam - lam0;
      const cdl = Math.cos(dl);
      return [cx + R * cp * Math.sin(dl), cy - R * (cp0 * sp - sp0 * cp * cdl), sp0 * sp + cp0 * cp * cdl];
    };
  }
  /* Stroke only the parts that face us. */
  function polyline(P, points, closed) {
    let pen = false;
    const n = points.length / 2;
    for (let i = 0; i <= (closed ? n : n - 1); i += 1) {
      const k = (i % n) * 2;
      const [x, y, c] = P(points[k], points[k + 1]);
      if (c > 0.02) { if (pen) ctx.lineTo(x, y); else ctx.moveTo(x, y); pen = true; } else pen = false;
    }
  }
  function graticule(P) {
    ctx.beginPath();
    const pts = [];
    for (let lam = -180; lam < 180; lam += 20) {
      pts.length = 0;
      for (let phi = -80; phi <= 80; phi += 4) pts.push(lam * RAD, phi * RAD);
      polyline(P, pts, false);
    }
    for (let phi = -60; phi <= 60; phi += 20) {
      pts.length = 0;
      for (let lam = -180; lam <= 180; lam += 4) pts.push(lam * RAD, phi * RAD);
      polyline(P, pts, false);
    }
  }
  function slerpArc(a, b, steps = 28) {
    const v = ([l, p]) => [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
    const A = v(a);
    const B = v(b);
    const w = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)) || 1e-6;
    const out = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const k1 = Math.sin((1 - t) * w) / Math.sin(w);
      const k2 = Math.sin(t * w) / Math.sin(w);
      const x = k1 * A[0] + k2 * B[0];
      const y = k1 * A[1] + k2 * B[1];
      const z = k1 * A[2] + k2 * B[2];
      out.push(Math.atan2(y, x), Math.atan2(z, Math.hypot(x, y)));
    }
    return out;
  }
  const arcs = LINKS.map(([a, b]) => slerpArc(NODES[a], NODES[b]));

  /* ---------- drawing ---------- */
  function sketchCircle(cx, cy, R, passes, width, alpha) {
    for (let p = 0; p < passes; p += 1) {
      ctx.beginPath();
      const start = 0.7 + p * 2.1;
      for (let a = 0; a <= Math.PI * 2 + 0.3; a += 0.03) {
        const r = R + noise(a * 7 + p, 3) * 0.9 * dpr + p * 0.7 * dpr;
        const x = cx + Math.cos(start + a) * r;
        const y = cy + Math.sin(start + a) * r;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineWidth = width * (p ? 0.6 : 1);
      ctx.strokeStyle = pat.grain;
      ctx.globalAlpha = alpha * (p ? 0.55 : 1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function drawGlobe(cx, cy, R, lam0, phi0) {
    const P = projector(cx, cy, R, lam0, phi0);
    ctx.save();
    /* Shaded limb: a crescent of cross-hatching on the lower right. */
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.arc(cx - R * 0.16, cy - R * 0.13, R * 1.02, 0, Math.PI * 2, true);
    ctx.fillStyle = pat.shade;
    ctx.globalAlpha = 0.42;
    ctx.fill('evenodd');
    ctx.globalAlpha = 1;

    /* Graticule: faint pencil. */
    graticule(P);
    ctx.lineWidth = 0.7 * dpr;
    ctx.strokeStyle = ink(0.16);
    ctx.stroke();

    /* Land: hatched fill, clipped at the horizon. */
    ctx.beginPath();
    for (const r of rings) {
      const n = r.length / 2;
      let visible = false;
      for (let i = 0; i < n; i += 1) {
        let [x, y, c] = P(r[i * 2], r[i * 2 + 1]);
        if (c > 0) visible = true;
        else { const dx = x - cx; const dy = y - cy; const m = Math.hypot(dx, dy) || 1; x = cx + dx / m * R; y = cy + dy / m * R; }
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      if (!visible) continue;
      ctx.closePath();
    }
    ctx.fillStyle = pat.land;
    ctx.globalAlpha = 0.5;
    ctx.fill('evenodd');
    ctx.globalAlpha = 1;

    /* Coastlines: one firm pass, one lighter offset pass. */
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const r of rings) polyline(P, r, true);
    ctx.strokeStyle = pat.grain;
    ctx.lineWidth = 1.05 * dpr;
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.translate(0.8 * dpr, 0.55 * dpr);
    ctx.lineWidth = 0.55 * dpr;
    ctx.globalAlpha = 0.4;
    ctx.stroke();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;

    /* A few connected nodes, like the sketch. */
    ctx.beginPath();
    for (const a of arcs) polyline(P, a, false);
    ctx.strokeStyle = ink(0.32);
    ctx.lineWidth = 0.75 * dpr;
    ctx.setLineDash([3 * dpr, 3 * dpr]);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const nd of NODES) {
      const [x, y, c] = P(nd[0], nd[1]);
      if (c <= 0.05) continue;
      ctx.beginPath();
      ctx.arc(x, y, 1.9 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = ink(0.75);
      ctx.fill();
    }
    ctx.restore();

    sketchCircle(cx, cy, R, 2, 1.3 * dpr, 0.85);
    return P;
  }

  /* Red watercolor, made once: layered irregular washes with a darker drying edge. */
  let bloomCanvas = null;
  function bloom() {
    if (bloomCanvas) return bloomCanvas;
    const S = 220;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const blob = (r, wob, seed) => {
      g.beginPath();
      for (let i = 0; i <= 64; i += 1) {
        const a = (i / 64) * Math.PI * 2;
        const k = 1 + wob * (Math.sin(a * 3 + seed) * 0.5 + Math.sin(a * 5 + seed * 2.3) * 0.3 + Math.sin(a * 9 + seed * 0.7) * 0.2);
        const x = S / 2 + Math.cos(a) * r * k;
        const y = S / 2 + Math.sin(a) * r * k * 0.92;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
    };
    g.filter = 'blur(2px)';
    for (let i = 0; i < 6; i += 1) {
      blob(58 + i * 6, 0.16 + i * 0.02, i * 1.7);
      g.fillStyle = `rgba(196,64,46,${0.16 - i * 0.015})`;
      g.fill();
    }
    g.filter = 'blur(1.2px)';
    blob(84, 0.2, 4.2);
    g.strokeStyle = 'rgba(160,40,30,.45)';
    g.lineWidth = 3;
    g.stroke();
    g.filter = 'none';
    /* Granulation: lift a little pigment here and there. */
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 900; i += 1) {
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.35})`;
      g.fillRect(Math.random() * S, Math.random() * S, 1.5, 1.5);
    }
    g.globalCompositeOperation = 'source-over';
    bloomCanvas = c;
    return c;
  }
  function drawPin(P, R, t) {
    const [sx, sy, c] = P(SG[0], SG[1]);
    if (c <= 0.1) return;
    const drop = clamp(t / 520, 0, 1);
    const fall = (1 - (1 - drop) ** 3) ;
    const grow = clamp((t - 380) / 1100, 0, 1);
    const write = clamp((t - 900) / 1100, 0, 1);
    if (grow > 0) {
      const size = R * 0.36 * (0.35 + 0.65 * ease(grow));
      ctx.globalAlpha = 0.9 * ease(grow);
      ctx.drawImage(bloom(), sx - size / 2, sy - size / 2, size, size);
      ctx.globalAlpha = 1;
    }
    const y = sy - (1 - fall) * 70 * dpr;
    const h = 26 * dpr;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = pat.grain;
    ctx.lineWidth = 1.2 * dpr;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx + 1 * dpr, y - h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx + 1 * dpr, y - h - 6 * dpr, 6.5 * dpr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(190,58,40,.88)';
    ctx.fill();
    ctx.stroke();
    if (fall >= 1) {
      ctx.beginPath();
      ctx.moveTo(sx - 5 * dpr, sy + 1 * dpr); ctx.lineTo(sx + 6 * dpr, sy - 1 * dpr);
      ctx.lineWidth = 0.9 * dpr;
      ctx.stroke();
    }
    if (write > 0) {
      const zh = html.lang.startsWith('zh');
      const lines = [zh ? '新加坡' : 'Singapore', '1.35° N · 103.82° E'];
      const fs = clamp(R * 0.075, 13, 18) * dpr;
      ctx.font = `${fs}px "Segoe Print", "Patrick Hand", cursive`;
      const tx = sx + 16 * dpr;
      const ty = sy - h - 4 * dpr;
      const width = Math.max(...lines.map(l => ctx.measureText(l).width)) + 8 * dpr;
      ctx.beginPath();
      ctx.rect(tx - 2, ty - fs * 1.4, width * ease(write), fs * 3.2);
      ctx.clip();
      /* A paper halo keeps the note legible over the hatching. */
      const paper = html.dataset.theme === 'dark' ? 'rgba(18,19,17,.9)' : 'rgba(243,241,234,.92)';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4 * dpr;
      ctx.strokeStyle = paper;
      ctx.strokeText(lines[0], tx, ty);
      ctx.fillStyle = html.dataset.theme === 'dark' ? 'rgba(232,150,120,.95)' : 'rgba(166,75,37,.95)';
      ctx.fillText(lines[0], tx, ty);
      ctx.font = `${fs * 0.78}px "Segoe Print", "Patrick Hand", cursive`;
      ctx.strokeText(lines[1], tx, ty + fs * 1.15);
      ctx.fillStyle = ink(0.8);
      ctx.fillText(lines[1], tx, ty + fs * 1.15);
    }
    ctx.restore();
  }

  /* ---------- choreography ---------- */
  function frame(now) {
    raf = 0;
    const dt = Math.min(64, now - last);
    last = now;
    const reduced = reducedQuery.matches;
    const rect = slot.getBoundingClientRect();
    const slotCenterDoc = rect.top + window.scrollY + rect.height / 2;
    const end = Math.max(1, slotCenterDoc - H / 2);
    const p = reduced ? 1 : clamp(window.scrollY / end, 0, 1);
    const e = ease(p);
    const mobile = W < 820;

    /* A: a sliver over the bottom of the hero. B: centred in the slot, pushed towards the left. */
    const RA = mobile ? W * 0.95 : clamp(W * 0.5, 380, 760);
    const ax = mobile ? W * 0.5 : W * 0.56;
    const ay = H + RA * (mobile ? 0.64 : 0.8);
    const RB = Math.min(rect.width * (mobile ? 0.5 : 0.6), rect.height * 0.47);
    const bx = rect.left + rect.width * (mobile ? 0.5 : 0.42);
    const by = rect.top + rect.height / 2;
    const R = lerp(RA, RB, e);
    const cx = lerp(ax, bx, e);
    const cy = lerp(ay, by, e);

    if (!reduced && p < 0.02) spin = (spin + dt * 0.0035) % 360;
    const lamIdle = 20 + spin;
    const lamB = 92;
    const d = ((lamB - lamIdle + 540) % 360) - 180;
    const lam0 = (lamIdle + d * e) * RAD;
    const phi0 = lerp(26, 12, e) * RAD;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const onScreen = cy - R < H && cy + R > 0 && cx + R > 0 && cx - R < W;
    let animating = false;
    if (onScreen) {
      const P = drawGlobe(cx * dpr, cy * dpr, R * dpr, lam0, phi0);
      if (p >= 0.985) {
        if (pinStart === null) pinStart = reduced ? now - 4000 : now;
        const t = now - pinStart;
        drawPin(P, R * dpr, t);
        animating = t < 2200;
      } else if (p < 0.9) pinStart = null;
    }
    const heroVisible = window.scrollY < H;
    if ((!reduced && p < 0.02 && heroVisible) || animating) schedule();
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    materials();
    schedule();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', schedule, { passive: true });
  new MutationObserver(() => { materials(); schedule(); }).observe(html, { attributes: true, attributeFilter: ['data-theme', 'lang'] });
  document.fonts?.ready.then(schedule);
  resize();
})();
