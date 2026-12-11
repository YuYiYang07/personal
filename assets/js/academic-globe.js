/* A pencil-sketch globe.
 * It peeks over the bottom edge of the hero, rises and turns as you scroll, and settles on the left of the
 * Education chapter (the .globe-slot). On arrival a pin drops on Singapore and a little red watercolor
 * blooms under it. Scrolling a little further, the globe holds still and turns clockwise about its polar
 * axis (seen from above the North Pole) until a second pin lands on Hangzhou; then it scrolls away.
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
  const HZ = [120.16 * RAD, 30.27 * RAD];
  const PINS = {
    sg: { at: SG, label: ['Singapore', '新加坡'], coords: '1.35° N · 103.82° E' },
    hz: { at: HZ, label: ['Hangzhou', '杭州'], coords: '30.27° N · 120.16° E' }
  };
  const NODES = [[103.82, 1.35], [120.16, 30.27], [139.69, 35.69], [151.21, -33.87], [77.21, 28.61], [-0.13, 51.51], [-74.0, 40.71], [-122.42, 37.77], [36.82, -1.29], [55.27, 25.2]].map(([a, b]) => [a * RAD, b * RAD]);
  const LINKS = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 9], [1, 2], [4, 9], [9, 5], [5, 6], [6, 7], [5, 8], [8, 9]];
  const rings = data.land.map(r => Float64Array.from(r, v => v * RAD));
  /* Antarctica's outline runs along the map edge; it is never in view here, so it is left out of the fill. */
  const fillRings = rings.filter(r => { let min = Infinity; for (let i = 1; i < r.length; i += 2) min = Math.min(min, r[i]); return min > -60 * RAD; });

  let W = 0;
  let H = 0;
  let dpr = 1;
  let pat = null;
  let inkRGB = [44, 42, 38];
  let spin = 0;
  let last = performance.now();
  let raf = 0;
  const pinStart = { sg: null, hz: null };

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

  /* Clip one ring to the visible hemisphere and add it to the current path. */
  function traceClipped(P, r, cx, cy, R) {
    const n = r.length / 2;
    const vis = new Array(n);
    let first = -1;
    for (let i = 0; i < n; i += 1) { vis[i] = P(r[i * 2], r[i * 2 + 1]); if (first < 0 && vis[i][2] > 0) first = i; }
    if (first < 0) return;
    const onRim = (a, b) => {
      /* Interpolate to the horizon (c = 0) between a visible and a hidden point, then snap to the rim. */
      const t = a.c / (a.c - b.c);
      let dl = b.lam - a.lam;
      if (dl > Math.PI) dl -= 2 * Math.PI; else if (dl < -Math.PI) dl += 2 * Math.PI;
      const [x, y] = P(a.lam + dl * t, a.phi + (b.phi - a.phi) * t);
      return Math.atan2(y - cy, x - cx);
    };
    let exitAngle = null;
    let started = false;
    for (let k = 0; k <= n; k += 1) {
      const i = (first + k) % n;
      const j = (first + k + n - 1) % n;
      const cur = { lam: r[i * 2], phi: r[i * 2 + 1], c: vis[i][2] };
      const prev = { lam: r[j * 2], phi: r[j * 2 + 1], c: vis[j][2] };
      if (k > 0 && prev.c > 0 && cur.c <= 0) exitAngle = onRim(prev, cur);
      if (cur.c > 0) {
        if (k > 0 && prev.c <= 0 && exitAngle !== null) {
          const entry = onRim(cur, prev);
          let d = entry - exitAngle;
          while (d > Math.PI) d -= 2 * Math.PI;
          while (d < -Math.PI) d += 2 * Math.PI;
          ctx.arc(cx, cy, R, exitAngle, entry, d < 0);
          exitAngle = null;
        }
        if (!started) { ctx.moveTo(vis[i][0], vis[i][1]); started = true; } else ctx.lineTo(vis[i][0], vis[i][1]);
      }
    }
    ctx.closePath();
  }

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

    /* Land: hatched fill, clipped at the horizon. Where a coastline goes behind the globe, the outline
       follows the rim from where it left to where it comes back. */
    ctx.beginPath();
    for (const r of fillRings) traceClipped(P, r, cx, cy, R);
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
  function drawPin(P, R, t, pin, labelAlpha = 1) {
    const [sx, sy, c] = P(pin.at[0], pin.at[1]);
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
      const lines = [pin.label[zh ? 1 : 0], pin.coords];
      const fs = clamp(R * 0.075, 13, 18) * dpr;
      ctx.font = `${fs}px "Segoe Print", "Patrick Hand", cursive`;
      const tx = sx + 16 * dpr;
      const ty = sy - h - 4 * dpr;
      const width = Math.max(...lines.map(l => ctx.measureText(l).width)) + 8 * dpr;
      ctx.beginPath();
      ctx.rect(tx - 2, ty - fs * 1.4, width * ease(write), fs * 3.2);
      ctx.clip();
      ctx.globalAlpha = labelAlpha;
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
    const mobile = W < 820;
    /* On wide screens the slot is taller than the globe by `travel`: the globe holds at mid-screen while
       you scroll through it (and turns to Hangzhou), like position: sticky. Phones skip the hold. */
    const travel = mobile ? 0 : H * 0.38;
    const baseH = Math.max(1, rect.height - travel);
    const anchorY = rect.top + baseH / 2;
    const end = Math.max(1, anchorY + window.scrollY - H / 2);
    const p = reduced ? 1 : clamp(window.scrollY / end, 0, 1);
    const p2 = reduced ? 1 : clamp((window.scrollY - end) / (mobile ? H * 0.16 : travel), 0, 1);
    const e = ease(p);
    const e2 = ease(p2);

    /* A: a sliver over the bottom of the hero. B: in the slot, pushed towards the left. */
    const RA = mobile ? W * 0.95 : clamp(W * 0.5, 380, 760);
    const ax = mobile ? W * 0.5 : W * 0.56;
    const ay = H + RA * (mobile ? 0.64 : 0.8);
    const RB = Math.min(rect.width * (mobile ? 0.5 : 0.6), baseH * 0.47);
    const bx = rect.left + rect.width * (mobile ? 0.5 : 0.42);
    const by = clamp(H / 2, anchorY, anchorY + travel);
    const R = lerp(RA, RB, e);
    const cx = lerp(ax, bx, e);
    const cy = lerp(ay, by, e);

    if (!reduced && p < 0.02) spin = (spin + dt * 0.0035) % 360;
    const lamIdle = 20 + spin;
    const lamB = 92;
    const d = ((lamB - lamIdle + 540) % 360) - 180;
    /* Stage 2: clockwise about the polar axis, so the view moves east from Singapore to Hangzhou. */
    const lam0 = (lamIdle + d * e + 20 * e2) * RAD;
    const phi0 = lerp(26, 12, e) * RAD;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const onScreen = cy - R < H && cy + R > 0 && cx + R > 0 && cx - R < W;
    let animating = false;
    if (onScreen) {
      const P = drawGlobe(cx * dpr, cy * dpr, R * dpr, lam0, phi0);
      if (p >= 0.985) {
        if (pinStart.sg === null) pinStart.sg = reduced ? now - 4000 : now;
        const t = now - pinStart.sg;
        drawPin(P, R * dpr, t, PINS.sg, lerp(1, 0.45, e2));
        animating = t < 2200;
      } else if (p < 0.9) pinStart.sg = null;
      if (p2 >= 0.97) {
        if (pinStart.hz === null) pinStart.hz = reduced ? now - 4000 : now;
        const t = now - pinStart.hz;
        drawPin(P, R * dpr, t, PINS.hz);
        animating = animating || t < 2200;
      } else if (p2 < 0.85) pinStart.hz = null;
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
