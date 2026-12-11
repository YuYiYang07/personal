/* Personal: the reel. About 150 hand-drawn frames of one figure, always seen from behind, always going on
 * toward the light ahead: crawling across a floor, standing up, walking out of a door, growing up along a
 * path, riding a bicycle, leaving it for a car, a ship and at last a plane.
 *
 * Nothing here is an image file. The figure and the vehicles are posed in 3D and projected through a camera
 * behind them, then drawn with the pencil of the Academic globe: grainy graphite outlines in two passes,
 * diagonal hatching in the shade and a long hatched shadow toward the viewer (the light is ahead). Colour is
 * kept to a little oil pastel on the hair and two or three dry watercolour strokes in the sky.
 *
 *   window.PersonalReel = { count, width, height, shots, draw(ctx, index, scale) }
 * draw() paints frame `index` into ctx at `scale` device pixels per drawing unit (the drawing is 1200 × 800). */
(() => {
  const W = 1200, H = 800, NEAR = 0.15;
  const PAPER = [240, 231, 211];
  const GRAPHITE = [50, 46, 42];

  /* ---------- small maths ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const norm = a => mul(a, 1 / (len(a) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const TAU = Math.PI * 2;
  const wob = (x, s = 0) => Math.sin(x * 1.31 + s * 3.7) * 0.5 + Math.sin(x * 2.73 + s * 1.9 + 1.3) * 0.3 + Math.sin(x * 5.17 + s * 0.7 + 2.1) * 0.2;
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  /* ---------- materials ---------- */
  const tiles = {};
  function tile(size, draw) { const cv = document.createElement('canvas'); cv.width = cv.height = size; draw(cv.getContext('2d'), size); return cv; }
  function diagonal(g, n, w, a, both) {
    g.strokeStyle = rgba(GRAPHITE, a); g.lineWidth = w; g.lineCap = 'square';
    const seg = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    seg(-1, n + 1, n + 1, -1); seg(-n / 2 - 1, n / 2 + 1, n / 2 + 1, -n / 2 - 1); seg(n / 2 - 1, n * 1.5 + 1, n * 1.5 + 1, n / 2 - 1);
    if (both) { seg(-1, -1, n + 1, n + 1); seg(-n / 2 - 1, n / 2 - 1, n / 2 + 1, n * 1.5 + 1); seg(n / 2 - 1, -n / 2 - 1, n * 1.5 + 1, n / 2 + 1); }
  }
  function makeTiles() {
    if (tiles.paper) return;
    const r = rng(7);
    tiles.paper = tile(256, (g, n) => {
      g.fillStyle = `rgb(${PAPER})`; g.fillRect(0, 0, n, n);
      const img = g.getImageData(0, 0, n, n);
      for (let i = 0; i < img.data.length; i += 4) { const v = (r() - 0.5) * 8; img.data[i] += v; img.data[i + 1] += v; img.data[i + 2] += v * 0.85; }
      g.putImageData(img, 0, 0);
      g.lineCap = 'round';
      for (let k = 0; k < 70; k++) {
        const x = r() * n, y = r() * n, a = r() * Math.PI, l = 4 + r() * 12;
        g.strokeStyle = r() < 0.5 ? 'rgba(150,125,90,.06)' : 'rgba(255,252,240,.22)'; g.lineWidth = 0.6;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + (r() - 0.5) * 3, y + Math.sin(a) * l / 2 + (r() - 0.5) * 3, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
    });
    tiles.grain = tile(96, (g, n) => {
      const img = g.createImageData(n, n);
      for (let i = 0; i < img.data.length; i += 4) { const v = r(); img.data[i] = GRAPHITE[0]; img.data[i + 1] = GRAPHITE[1]; img.data[i + 2] = GRAPHITE[2]; img.data[i + 3] = v < 0.18 ? 30 : 140 + v * 115; }
      g.putImageData(img, 0, 0);
    });
    /* The paper's tooth: where colour skips. */
    tiles.tooth = tile(128, (g, n) => {
      const img = g.createImageData(n, n);
      for (let i = 0; i < img.data.length; i += 4) { const v = r(); img.data[i + 3] = v < 0.3 ? 255 : v < 0.42 ? 110 : 0; }
      g.putImageData(img, 0, 0);
    });
    tiles.hatch = tile(8, (g, n) => diagonal(g, n, 0.85, 0.85, false));
    tiles.fine = tile(5, (g, n) => diagonal(g, n, 0.6, 0.8, false));
    tiles.cross = tile(6, (g, n) => diagonal(g, n, 0.65, 0.85, true));
  }

  let c = null, S = 1, M = null, C = null, SEED = 0, layer = null, FOCUS = null;
  function materials(ctx, s) {
    const m = {};
    for (const k of ['paper', 'grain', 'tooth', 'hatch', 'fine', 'cross']) m[k] = ctx.createPattern(tiles[k], 'repeat');
    /* Grain and tooth stay at one tile pixel per device pixel, whatever the scale. */
    const inv = new DOMMatrix([1 / s, 0, 0, 1 / s, 0, 0]);
    m.grain.setTransform(inv); m.tooth.setTransform(inv);
    m.paper.setTransform(new DOMMatrix([1 / Math.max(1, s), 0, 0, 1 / Math.max(1, s), 0, 0]));
    return m;
  }

  /* ---------- pencil, fills, pastel, brush ---------- */
  function densify(pts, closed, step) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const k = Math.min(240, Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)));
      for (let j = 0; j < k; j++) out.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]);
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }
  /* A graphite line: two passes with a slow wobble; open lines overshoot a little at both ends. */
  function pencil(pts, o = {}) {
    if (!pts || pts.length < 2) return;
    const w = o.w ?? 1.35, a = o.a ?? 0.9, passes = o.passes ?? 2, jit = o.jit ?? 0.9, closed = !!o.closed;
    let d = densify(pts, closed, 9);
    if (!closed && o.over !== 0 && d.length > 1) {
      const ov = o.over ?? 3;
      const e = (p, q) => { const L = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + (p[0] - q[0]) / L * ov, p[1] + (p[1] - q[1]) / L * ov]; };
      d = [e(d[0], d[1]), ...d, e(d[d.length - 1], d[d.length - 2])];
    }
    c.strokeStyle = M.grain; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let p = 0; p < passes; p++) {
      const s = SEED * 0.37 + p * 13.7 + (o.seed || 0);
      c.beginPath();
      for (let i = 0; i < d.length; i++) {
        const [x, y] = d[i];
        const X = x + jit * wob(x * 0.045 + y * 0.021, s), Y = y + jit * wob(y * 0.045 - x * 0.017, s + 9);
        if (i) c.lineTo(X, Y); else c.moveTo(X, Y);
      }
      if (closed) c.closePath();
      c.lineWidth = w * (p ? 0.55 : 1);
      c.globalAlpha = a * (p ? 0.5 : 1);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  function pathOf(pts) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }
  function fillPaper(path) { c.fillStyle = M.paper; c.fill(path); }
  function hatch(path, a = 0.45, kind = 'hatch') { c.save(); c.clip(path); c.globalAlpha = a; c.fillStyle = M[kind]; c.fillRect(-50, -50, W + 100, H + 100); c.restore(); }

  /* Colour goes on a scratch layer, loses some pigment to the paper's tooth, then multiplies onto the drawing. */
  function colour(draw, { alpha = 1, tooth = 0.7 } = {}) {
    const cv = c.canvas;
    if (!layer || layer.width !== cv.width || layer.height !== cv.height) { layer = document.createElement('canvas'); layer.width = cv.width; layer.height = cv.height; }
    const g = layer.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, layer.width, layer.height);
    g.setTransform(S, 0, 0, S, 0, 0);
    draw(g);
    if (tooth) {
      const pat = g.createPattern(tiles.tooth, 'repeat'); pat.setTransform(new DOMMatrix([1 / S, 0, 0, 1 / S, 0, 0]));
      g.globalCompositeOperation = 'destination-out'; g.globalAlpha = tooth; g.fillStyle = pat; g.fillRect(0, 0, W, H);
    }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = alpha; c.drawImage(layer, 0, 0); c.restore();
  }
  /* Oil pastel: a loose back-and-forth scribble, clipped to a shape grown a little so it spills over the line. */
  function pastel(g, pts, col, o = {}) {
    const r = rng(o.seed ?? 1);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, cx = 0, cy = 0;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); cx += x; cy += y; }
    cx /= pts.length; cy /= pts.length;
    const grow = o.grow ?? 1.06;
    g.save();
    g.clip(pathOf(pts.map(([x, y]) => [cx + (x - cx) * grow + (r() - 0.5) * 2, cy + (y - cy) * grow + (r() - 0.5) * 2])));
    const ang = o.ang ?? -0.7, ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux;
    const R = Math.hypot(x1 - x0, y1 - y0) / 2 + 4, step = o.step ?? 3.2;
    g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = o.w ?? 4.5; g.globalAlpha = o.a ?? 0.9;
    g.beginPath();
    let flip = 1;
    for (let v = -R; v <= R; v += step) {
      const u = R * (0.85 + r() * 0.2) * flip;
      const px = cx + vx * v + ux * u, py = cy + vy * v + uy * u;
      if (v === -R) g.moveTo(cx + vx * v - ux * u, cy + vy * v - uy * u);
      g.lineTo(px, py);
      flip = -flip;
    }
    g.stroke();
    g.restore();
  }
  /* A dry watercolour stroke, like a textured brush: bristles that streak and skip. */
  function brush(g, pts, o) {
    const r = rng(o.seed ?? 3);
    const d = densify(pts, false, 4);
    const n = d.length, width = o.width ?? 30, bristles = Math.max(6, Math.round(width / 1.7));
    g.strokeStyle = o.color; g.lineCap = 'round';
    for (let k = 0; k < bristles; k++) {
      const off = (k / (bristles - 1) - 0.5) * width, ba = 0.25 + r() * 0.75, bs = r() * 100;
      const t0 = r() * 0.1, t1 = 1 - r() * 0.15;
      g.lineWidth = 1 + r() * 1.8; g.globalAlpha = (o.alpha ?? 0.5) * ba;
      g.beginPath();
      let pen = false;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        if (t < t0 || t > t1 || wob(t * 9 + bs, k) > (o.dry ?? 0.62)) { pen = false; continue; }
        const a = d[Math.max(0, i - 1)], b = d[Math.min(n - 1, i + 1)];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
        const taper = Math.pow(Math.sin(Math.PI * clamp(t, 0.02, 0.98)), 0.4);
        const o2 = off * taper + wob(t * 5, bs) * 1.6;
        const X = d[i][0] + nx * o2, Y = d[i][1] + ny * o2;
        if (pen) g.lineTo(X, Y); else { g.moveTo(X, Y); pen = true; }
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  /* A soft wash of warm light, built from a few overlapping blooms. */
  function glow(g, x, y, rad, col, a, seed = 5) {
    const r = rng(seed);
    for (let k = 0; k < 5; k++) {
      const cx = x + (r() - 0.5) * rad * 0.35, cy = y + (r() - 0.5) * rad * 0.2, rr = rad * (0.55 + r() * 0.5);
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
      gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.55, rgba(col, a * 0.45)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    }
  }

  /* ---------- camera ---------- */
  function lookAt(pos, target, fov = 46, roll = 0) {
    const d = norm(sub(target, pos));
    const yaw = Math.atan2(d[0], d[2]), pitch = -Math.asin(clamp(d[1], -1, 1));
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const f = (H / 2) / Math.tan(fov * Math.PI / 360);
    const cam = p => { const x = p[0] - pos[0], y = p[1] - pos[1], z = p[2] - pos[2]; const x1 = cy * x - sy * z, z1 = sy * x + cy * z; return [x1, cp * y + sp * z1, -sp * y + cp * z1]; };
    const persp = q => { const X = f * q[0] / q[2], Y = -f * q[1] / q[2]; return [W / 2 + cr * X - sr * Y, H / 2 + sr * X + cr * Y, q[2], f / q[2]]; };
    return { pos, yaw, pitch, f, cam, persp, P: p => { const q = cam(p); return q[2] > NEAR ? persp(q) : null; } };
  }
  const horizon = () => C.P(add(C.pos, [Math.sin(C.yaw) * 1e5, 0, Math.cos(C.yaw) * 1e5]));
  /* Project a 3D polyline, clipping it at the near plane; may return several pieces. */
  function proj(pts, closed) {
    const out = [];
    let cur = [], prev = null;
    const n = pts.length, m = closed ? n + 1 : n;
    const at = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    for (let i = 0; i < m; i++) {
      const q = C.cam(pts[i % n]);
      if (!prev) { if (q[2] > NEAR) cur.push(C.persp(q)); }
      else if (prev[2] > NEAR && q[2] > NEAR) cur.push(C.persp(q));
      else if (prev[2] > NEAR) { cur.push(C.persp(at(prev, q, (prev[2] - NEAR) / (prev[2] - q[2])))); out.push(cur); cur = []; }
      else if (q[2] > NEAR) cur = [C.persp(at(prev, q, (NEAR - prev[2]) / (q[2] - prev[2]))), C.persp(q)];
      prev = q;
    }
    if (cur.length > 1) out.push(cur);
    return out;
  }
  const line3 = (pts, o) => { for (const p of proj(pts, o?.closed)) pencil(p, o); };
  const circle3 = (ctr, u, v, r, n = 36) => Array.from({ length: n }, (_, i) => add(ctr, add(mul(u, r * Math.cos(i / n * TAU)), mul(v, r * Math.sin(i / n * TAU)))));
  /* A filled face: paper, optional hatching, pencil outline. Skipped if any corner is behind the camera. */
  /* Clip a 3D polygon at the camera plane and project it. */
  function clip3(pts) {
    const q = pts.map(C.cam), out = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length], ina = a[2] > NEAR, inb = b[2] > NEAR;
      if (ina) out.push(a);
      if (ina !== inb) { const t = (a[2] - NEAR) / (a[2] - b[2]); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), NEAR + 1e-4]); }
    }
    return out.length >= 3 ? out.map(C.persp) : null;
  }
  function face3(pts, o = {}) {
    const p = clip3(pts);
    if (!p) return null;
    if (o.cull) { const nrm = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])); if (dot(nrm, sub(C.pos, pts[0])) < 0) return null; }
    const path = pathOf(p);
    if (o.fill !== false) fillPaper(path);
    if (o.hatch) hatch(path, o.hatch, o.kind);
    if (o.line !== false) pencil(p, { closed: true, w: o.w ?? 1.3, a: o.a ?? 0.85 });
    return p;
  }
  /* Convex hull of 2D circles (sampled), for solid round shapes. */
  function hull(circles) {
    const pts = [];
    for (const [x, y, r] of circles) for (let i = 0; i < 18; i++) pts.push([x + r * Math.cos(i / 18 * TAU), y + r * Math.sin(i / 18 * TAU)]);
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  function capsule2(A, ra, B, rb) {
    const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy);
    if (d + Math.min(ra, rb) <= Math.max(ra, rb)) { const [X, Y, R] = ra > rb ? [A[0], A[1], ra] : [B[0], B[1], rb]; return Array.from({ length: 24 }, (_, i) => [X + R * Math.cos(i / 24 * TAU), Y + R * Math.sin(i / 24 * TAU)]); }
    const a = Math.atan2(dy, dx), th = Math.acos(clamp((ra - rb) / d, -1, 1));
    const out = [];
    for (let i = 0; i <= 10; i++) { const t = a + th + (TAU - 2 * th) * i / 10; out.push([A[0] + ra * Math.cos(t), A[1] + ra * Math.sin(t)]); }
    for (let i = 0; i <= 8; i++) { const t = a - th + 2 * th * i / 8; out.push([B[0] + rb * Math.cos(t), B[1] + rb * Math.sin(t)]); }
    return out;
  }

  /* ---------- the figure ---------- */
  /* Two-bone reach: the joint bends toward `bend`. */
  function reach(root, target, l1, l2, bend) {
    const d = sub(target, root);
    const L = clamp(len(d), 1e-3, l1 + l2 - 1e-4), u = norm(d);
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    let w = sub(bend, mul(u, dot(bend, u)));
    w = len(w) < 1e-4 ? [0, 1, 0] : norm(w);
    const joint = add(root, add(mul(u, x), mul(w, y)));
    return [joint, add(root, mul(u, L))];
  }
  /* A pose: root (pelvis), yaw, lean, H (height, m), age (0 baby … 1 grown), legs/arms per side,
   * each either angles {hip, knee, foot} / {sh, el} measured from straight down (forward is +) or a reach target. */
  function body(o) {
    const yaw = o.yaw || 0, f = [Math.sin(yaw), 0, Math.cos(yaw)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [0, 1, 0];
    const Hh = o.H, a = o.age ?? 1;
    const L = {
      head: Hh * lerp(0.098, 0.066, a), neck: Hh * lerp(0.015, 0.035, a), torso: Hh * lerp(0.3, 0.29, a), sh: Hh * lerp(0.1, 0.118, a), hip: Hh * lerp(0.068, 0.075, a),
      ua: Hh * lerp(0.14, 0.17, a), fa: Hh * lerp(0.13, 0.155, a), th: Hh * lerp(0.19, 0.245, a), sn: Hh * lerp(0.16, 0.24, a), ft: Hh * lerp(0.075, 0.1, a)
    };
    const lean = o.lean || 0;
    const ut = add(mul(up, Math.cos(lean)), mul(f, Math.sin(lean)));
    const P = o.root;
    const chest = add(P, mul(ut, L.torso));
    const headUp = norm(add(ut, mul(f, -(o.headLift || 0))));
    const head = add(add(chest, mul(headUp, L.neck + L.head * 0.92)), mul(f, (o.headFwd || 0) * L.head));
    const swing = (ang, ab, s) => { const d = add(mul(up, -Math.cos(ang)), mul(f, Math.sin(ang))); return norm(add(mul(d, Math.cos(ab)), mul(r, s * Math.sin(ab)))); };
    const parts = [];
    const J = { P, chest, head, f, r, up, ut, L, H: Hh };
    for (const s of [-1, 1]) {
      const side = s < 0 ? 'L' : 'R';
      const lg = o.legs[side], am = o.arms[side];
      const hip = add(P, mul(r, s * L.hip));
      let knee, ankle;
      if (lg.to) [knee, ankle] = reach(hip, lg.to, L.th, L.sn, lg.bend || f);
      else { knee = add(hip, mul(swing(lg.hip, lg.ab ?? 0.05, s), L.th)); ankle = add(knee, mul(swing(lg.hip - lg.knee, (lg.ab ?? 0.05) * 0.3, s), L.sn)); }
      const shin = norm(sub(ankle, knee));
      let fp = sub(f, mul(shin, dot(f, shin)));
      fp = len(fp) < 0.25 ? up : norm(fp);
      const fa = lg.foot || 0;
      const toe = add(ankle, mul(norm(add(mul(fp, Math.cos(fa)), mul(shin, Math.sin(fa)))), L.ft));
      const sh = add(add(chest, mul(r, s * L.sh)), mul(ut, -L.torso * 0.07));
      let elbow, wrist;
      if (am.to) [elbow, wrist] = reach(sh, am.to, L.ua, L.fa, am.bend || mul(f, -1));
      else { elbow = add(sh, mul(swing(am.sh, am.ab ?? 0.14, s), L.ua)); wrist = add(elbow, mul(swing(am.sh + am.el, (am.ab ?? 0.14) * 0.5, s), L.fa)); }
      const hand = add(wrist, mul(norm(sub(wrist, elbow)), L.fa * 0.18));
      J[side] = { hip, knee, ankle, toe, sh, elbow, wrist, hand };
      /* each limb is one tapered outline, so there are no mannequin joints */
      parts.push(
        { k: 'tube', pts: [hip, knee, ankle], radii: [Hh * lerp(0.068, 0.056, a), Hh * lerp(0.044, 0.038, a), Hh * 0.028], bulge: 1.05, shade: 0.26, cuff: a > 0.15 ? 0.94 : 0 },
        { k: 'cap', a: ankle, b: toe, ra: Hh * 0.031, rb: Hh * 0.026, shade: 0.5 },
        { k: 'tube', pts: [sh, elbow, hand], radii: [Hh * 0.037, Hh * 0.027, Hh * 0.02], bulge: 1.04, shade: 0.18, sleeve: o.sleeve ?? (a < 0.9 ? 0.42 : 0) }
      );
    }
    /* Torso: the hull of shoulders, back and hips, like a shirt seen from behind. */
    const waist = add(P, mul(ut, L.torso * 0.36));
    const back = add(chest, mul(ut, -L.torso * 0.16));
    const hemY = add(P, mul(ut, L.torso * 0.1));
    parts.push({
      k: 'torso', shade: 0.24, J, a,
      circles: [[add(J.L.sh, mul(ut, -Hh * 0.012)), Hh * 0.044], [add(J.R.sh, mul(ut, -Hh * 0.012)), Hh * 0.044], [add(chest, mul(r, -Hh * 0.045)), Hh * 0.03], [add(chest, mul(r, Hh * 0.045)), Hh * 0.03], [back, Hh * 0.07], [add(waist, mul(r, -Hh * 0.052)), Hh * 0.052], [add(waist, mul(r, Hh * 0.052)), Hh * 0.052], [J.L.hip, Hh * lerp(0.074, 0.058, a)], [J.R.hip, Hh * lerp(0.074, 0.058, a)], [add(P, mul(ut, -Hh * 0.025)), Hh * 0.06]],
      collar: [add(chest, mul(r, -Hh * 0.05)), add(add(chest, mul(ut, -Hh * 0.025)), mul(f, -Hh * 0.02)), add(chest, mul(r, Hh * 0.05))],
      hem: a > 0.12 ? [add(hemY, mul(r, -Hh * 0.085)), add(add(hemY, mul(ut, -Hh * 0.012)), mul(f, -Hh * 0.03)), add(hemY, mul(r, Hh * 0.085))] : null,
      seam: a > 0.85 ? [add(chest, mul(ut, -Hh * 0.03)), hemY] : null
    });
    parts.push({ k: 'cap', a: chest, b: add(chest, mul(headUp, L.neck + L.head * 0.4)), ra: Hh * 0.026, rb: Hh * 0.024, shade: 0.35 });
    parts.push({ k: 'head', c: head, r: L.head, face: norm(add(f, mul(up, -(o.headLift || 0) * 0.5))), wind: o.wind || 0 });
    if (o.pack) parts.push({ k: 'pack', c: add(add(chest, mul(ut, -L.torso * 0.42)), mul(f, -Hh * 0.075)), w: Hh * 0.1, h: Hh * 0.13, ut, r, f });
    return { parts, J };
  }
  function drawHead(pt) {
    const A = C.P(pt.c);
    if (!A) return;
    const R = pt.r * A[3];
    const [x, y] = A;
    /* Which way the face points on paper, and how far it turns away from us (we never show it). */
    const F = C.P(add(pt.c, mul(pt.face, pt.r)));
    const away = clamp(C.cam(add(pt.c, pt.face))[2] - C.cam(pt.c)[2], -1, 1);
    const fa = F ? Math.atan2(F[1] - y, F[0] - x) : -Math.PI / 2;
    const head = Array.from({ length: 30 }, (_, i) => [x + R * Math.cos(i / 30 * TAU), y + R * Math.sin(i / 30 * TAU)]);
    const hp = pathOf(head);
    fillPaper(hp);
    hatch(hp, 0.16, 'fine');
    for (const s of [-1, 1]) {
      const ea = fa + s * Math.PI / 2;
      if (away < 0.3 && Math.abs(Math.cos(ea - fa)) > 0.3) continue;
      const ex = x + Math.cos(ea) * R * 0.97, ey = y + Math.sin(ea) * R * 0.97 + R * 0.16;
      pencil(capsule2([ex, ey - R * 0.1], R * 0.15, [ex, ey + R * 0.1], R * 0.11), { closed: true, w: 0.9, a: 0.6 });
    }
    pencil(head, { closed: true, w: 1.2, a: 0.8 });
    /* Hair covers the back of the head: from behind only the nape shows, in profile the face side does. */
    const r = rng(SEED * 3 + 11);
    const back = away > 0.45;
    const gap = back ? Math.PI * 0.2 : lerp(Math.PI * 0.5, Math.PI * 0.3, clamp(away + 0.3, 0, 1));
    const centre = back ? Math.PI / 2 : fa;
    const hair = [];
    for (let i = 0; i <= 24; i++) {
      const t = centre + gap + (TAU - 2 * gap) * i / 24;
      const blow = pt.wind * 0.18 * Math.max(0, Math.cos(t - Math.PI / 2));
      hair.push([x + R * (1.05 + r() * 0.05 + blow) * Math.cos(t), y + R * (1.05 + r() * 0.05 + blow * 0.6) * Math.sin(t)]);
    }
    /* the hairline at the nape, a little ragged */
    for (let i = 1; i < 6; i++) { const t = centre + gap - 2 * gap * i / 6; hair.push([x + R * (0.72 + r() * 0.14) * Math.cos(t), y + R * (0.55 + r() * 0.12) * Math.sin(t)]); }
    const tone = pt.light ? '#6b5140' : '#45332a';
    colour(g => {
      pastel(g, hair, tone, { seed: SEED + 5, ang: -1.25, w: Math.max(1.8, R * 0.2), step: Math.max(1.2, R * 0.09), a: 0.62, grow: 1.04 });
      pastel(g, hair.slice(5, 14), '#9a6a45', { seed: SEED + 9, ang: -0.4, w: Math.max(1.2, R * 0.08), step: Math.max(2.4, R * 0.34), a: 0.4, grow: 0.85 });
    }, { tooth: 0.5 });
    /* strands from the crown */
    const crown = [x + R * 0.15 * Math.cos(centre + Math.PI), y - R * 0.45];
    for (let k = 0; k < 13; k++) {
      const end = hair[Math.round(k / 12 * 24)];
      const mx = lerp(crown[0], end[0], 0.55) + (r() - 0.5) * R * 0.2, my = lerp(crown[1], end[1], 0.5) - R * 0.12;
      pencil([crown, [mx, my], end], { w: 0.7, a: 0.5, passes: 1, over: 0, jit: 0.5 });
    }
    pencil(hair, { closed: true, w: 0.9, a: 0.6, jit: 0.6 });
  }
  /* A tapered tube through 2D points with radii, with a slight swell in the middle of each segment. */
  function tube2(P2, radii, bulge = 1) {
    const s = [];
    for (let i = 0; i < P2.length - 1; i++) {
      for (let j = 0; j < 5; j++) {
        const t = j / 5;
        s.push([lerp(P2[i][0], P2[i + 1][0], t), lerp(P2[i][1], P2[i + 1][1], t), lerp(radii[i], radii[i + 1], t) * (1 + (bulge - 1) * Math.sin(Math.PI * t))]);
      }
    }
    s.push([P2[P2.length - 1][0], P2[P2.length - 1][1], radii[radii.length - 1]]);
    const left = [], right = [];
    for (let i = 0; i < s.length; i++) {
      const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
      left.push([s[i][0] + nx * s[i][2], s[i][1] + ny * s[i][2]]); right.push([s[i][0] - nx * s[i][2], s[i][1] - ny * s[i][2]]);
    }
    const end = s[s.length - 1], st = s[0];
    const cap = (ctr, from, to, rr) => { const a0 = Math.atan2(from[1] - ctr[1], from[0] - ctr[0]), a1 = Math.atan2(to[1] - ctr[1], to[0] - ctr[0]); let d = a1 - a0; while (d > 0) d -= TAU; const out = []; for (let k = 1; k < 6; k++) out.push([ctr[0] + rr * Math.cos(a0 + d * k / 6), ctr[1] + rr * Math.sin(a0 + d * k / 6)]); return out; };
    return { outline: [...left, ...cap(end, left[left.length - 1], right[right.length - 1], end[2]), ...right.reverse(), ...cap(st, right[right.length - 1], left[0], st[2])], left, right: right.reverse(), samples: s };
  }
  function drawPart(pt) {
    if (pt.k === 'head') return drawHead(pt);
    let pts;
    if (pt.k === 'tube') {
      const P2 = pt.pts.map(C.P);
      if (P2.some(q => !q)) return;
      const tb = tube2(P2, pt.radii.map((rr, i) => rr * P2[i][3]), pt.bulge);
      const path = pathOf(tb.outline);
      fillPaper(path);
      if (pt.shade) hatch(path, pt.shade, 'fine');
      pencil(tb.outline, { closed: true, w: 1.2, a: 0.85 });
      /* a sleeve end or a trouser hem across the tube */
      const across = f => { const i = Math.round(f * (tb.samples.length - 1)); const a = tb.left[i], b = tb.right[i]; if (a && b) pencil([a, [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5) + 1.5], b], { w: 0.9, a: 0.7, over: 1 }); };
      if (pt.sleeve) across(pt.sleeve * 0.5);
      if (pt.cuff) across(pt.cuff);
      return;
    }
    if (pt.k === 'cap') {
      const A = C.P(pt.a), B = C.P(pt.b);
      if (!A || !B) return;
      pts = capsule2(A, pt.ra * A[3], B, pt.rb * B[3]);
    } else if (pt.k === 'torso') {
      FOCUS = C.P(pt.J.chest);
      const cs = pt.circles.map(([p, rr]) => { const q = C.P(p); return q ? [q[0], q[1], rr * q[3]] : null; });
      if (cs.some(q => !q)) return;
      pts = hull(cs);
    } else if (pt.k === 'pack') {
      const { c: ctr, w, h, ut, r, f } = pt;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => add(add(ctr, mul(r, u * w)), mul(ut, v * h)));
      const back = corners.map(p => add(p, mul(f, w * 0.7)));
      const P2 = corners.concat(back).map(C.P);
      if (P2.some(q => !q)) return;
      pts = hull(P2.map(q => [q[0], q[1], 3 * q[3] * 0.01]));
      const path = pathOf(pts); fillPaper(path); hatch(path, 0.25);
      pencil(pts, { closed: true, w: 1.3 });
      const flap = corners.slice(0, 2).concat(corners.slice(0, 2).reverse().map(p => add(p, mul(ut, h * 0.7)))).map(C.P);
      pencil([flap[3], flap[2]], { w: 1, a: 0.7 });
      colour(g => pastel(g, pts, '#6f7f8f', { seed: 21, w: 3, step: 4, a: 0.55 }), { tooth: 0.55, alpha: 0.75 });
      return;
    }
    const path = pathOf(pts);
    fillPaper(path);
    if (pt.shade) hatch(path, pt.shade, 'fine');
    pencil(pts, { closed: true, w: 1.25, a: 0.88 });
    if (pt.k === 'torso') {
      for (const key of ['collar', 'hem', 'seam']) {
        if (!pt[key]) continue;
        const q = pt[key].map(C.P);
        if (q.every(Boolean)) pencil(q, { w: key === 'seam' ? 0.7 : 0.95, a: key === 'seam' ? 0.45 : 0.72, over: 0 });
      }
    }
  }
  /* The figure's long shadow, falling toward us. */
  function shadow(J, groundY = 0, k = 0.9) {
    const ps = [J.head, J.chest, J.P, J.L.knee, J.R.knee, J.L.ankle, J.R.ankle, J.L.toe, J.R.toe, J.L.hand, J.R.hand];
    const cs = ps.map(p => { const q = C.P([p[0] + (p[1] - groundY) * 0.12, groundY + 0.002, p[2] - (p[1] - groundY) * k]); return q ? [q[0], q[1], J.H * 0.06 * q[3]] : null; }).filter(Boolean);
    if (cs.length < 3) return;
    const pts = hull(cs);
    hatch(pathOf(pts), 0.42, 'hatch');
  }

  /* Painter's order: far things first. Every item is { z, draw }. */
  function paint(items) {
    /* depths are worked out now, with this frame's camera */
    for (const it of items) it.zz = typeof it.z === 'function' ? it.z() : it.z;
    items.sort((a, b) => b.zz - a.zz);
    for (const it of items) it.draw();
  }
  const depth = p => C.cam(p)[2];
  function figureItems(pose, extra = 0) {
    const { parts, J } = body(pose);
    return {
      J,
      items: parts.map(pt => {
        /* legs sort by the knee and the torso by the pelvis: standing, the shirt covers the top of the legs;
         * crawling, the shins on the floor come in front of the bottom */
        const ctr = pt.k === 'cap' ? mix(pt.a, pt.b, 0.5) : pt.k === 'tube' ? pt.pts[1] : pt.k === 'torso' ? J.P : pt.c;
        const bias = pt.k === 'head' ? J.H * 0.06 : pt.k === 'pack' ? J.H * 0.12 : pt.k === 'torso' ? J.H * 0.02 : 0;
        return { z: () => depth(ctr) + extra - bias, draw: () => drawPart(pt) };
      })
    };
  }

  /* ---------- poses ---------- */
  const legA = (hip, knee, foot = 0) => ({ hip, knee, foot });
  const armA = (sh, el, ab) => ({ sh, el, ab });
  /* Walking: one stride per phase unit; the legs alternate and the arms swing against them. */
  function walk(root, ph, H, age, o = {}) {
    const s = TAU * ph, amp = o.amp ?? 0.42;
    const leg = q => legA(amp * Math.sin(q), 0.1 + 0.62 * Math.max(0, Math.sin(q + 1.2)), -0.15 * Math.max(0, Math.sin(q + 2.6)));
    const bob = -0.018 * H * Math.cos(2 * s);
    const L = H * lerp(0.19, 0.245, age) + H * lerp(0.16, 0.24, age);
    return {
      root: [root[0] + 0.012 * H * Math.sin(s), L * 0.985 + bob + (root[1] || 0), root[2]], yaw: o.yaw || 0, lean: o.lean ?? 0.06, H, age,
      legs: { L: leg(s), R: leg(s + Math.PI) },
      arms: { L: armA(-0.38 * Math.sin(s) * (o.armAmp ?? 1), 0.28, 0.16), R: armA(0.38 * Math.sin(s) * (o.armAmp ?? 1), 0.28, 0.16) },
      headFwd: o.headFwd ?? 0, headLift: o.headLift ?? -0.05, pack: o.pack, wind: o.wind
    };
  }
  /* Crawling on hands and knees: the left arm moves with the right knee. */
  function crawl(z, ph, H) {
    const s = TAU * ph, age = 0;
    const th = H * 0.19, sn = H * 0.16, ua = H * 0.14, fa = H * 0.13, torso = H * 0.3;
    const hipY = th * 0.95;
    const shoulderY = (ua + fa) * 0.93;
    const lean = Math.acos(clamp((shoulderY - hipY + 0.02 * H) / torso, -1, 1));
    const leg = q => legA(0.12 + 0.24 * Math.sin(q), 0.12 + 0.24 * Math.sin(q) + Math.PI / 2 - 0.05, -0.5);
    const arm = q => armA(0.05 + 0.3 * Math.sin(q), 0.08, 0.1);
    return {
      root: [0.01 * Math.sin(s), hipY + 0.006 * Math.cos(2 * s), z], yaw: 0, lean, H, age,
      legs: { L: leg(s + Math.PI), R: leg(s) }, arms: { L: arm(s), R: arm(s + Math.PI) },
      headFwd: 0.35, headLift: 0.95
    };
  }
  /* Blend two poses (same shape). */
  function blend(a, b, t) {
    if (typeof a === 'number') return lerp(a, b, t);
    if (Array.isArray(a)) return a.map((v, i) => blend(v, b[i], t));
    if (a && typeof a === 'object') { const o = {}; for (const k in a) o[k] = b && k in b ? blend(a[k], b[k], t) : a[k]; return o; }
    return t < 0.5 ? a : b;
  }

  /* ---------- props ---------- */
  /* A bicycle; `at` is the rear wheel's ground point, the frame faces +z (rotated by yaw), leaning by `roll`. */
  function bicycle(o) {
    const k = o.k ?? 1, yaw = o.yaw || 0, roll = o.roll || 0;
    const f = [Math.sin(yaw), 0, Math.cos(yaw)], r0 = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const up = add(mul([0, 1, 0], Math.cos(roll)), mul(r0, Math.sin(roll))), r = add(mul(r0, Math.cos(roll)), mul([0, -1, 0], Math.sin(roll)));
    const L = (x, y, z) => add(o.at, add(add(mul(r, x * k), mul(up, y * k)), mul(f, z * k)));
    const wr = 0.34, R = L(0, wr, 0), F = L(0, wr, 1.04), BB = L(0, 0.29, 0.44), seatC = L(0, 0.74, 0.33), seat = L(0, 0.8, 0.29), headT = L(0, 0.8, 0.92), headB = L(0, 0.63, 0.97), bar = L(0, 0.94, 0.88);
    const ca = o.crank || 0;
    const pedal = s => L(s * 0.11, 0.29 + 0.16 * Math.sin(ca + (s > 0 ? 0 : Math.PI)), 0.44 + 0.16 * Math.cos(ca + (s > 0 ? 0 : Math.PI)));
    const wheel = h => ({ z: () => depth(h), draw: () => { const ring = circle3(h, f, up, wr * k * 0.98, 40); line3(ring, { closed: true, w: 1.6, a: 0.85 }); line3(circle3(h, f, up, wr * k * 0.86, 36), { closed: true, w: 0.8, a: 0.5 }); for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI + ca * 0.3; line3([add(h, add(mul(f, Math.cos(t) * wr * k * 0.85), mul(up, Math.sin(t) * wr * k * 0.85))), add(h, add(mul(f, -Math.cos(t) * wr * k * 0.85), mul(up, -Math.sin(t) * wr * k * 0.85)))], { w: 0.5, a: 0.4, passes: 1, over: 0 }); } } });
    const frameLines = () => {
      for (const s of [[R, BB], [BB, seatC], [seatC, headT], [BB, headB], [R, seatC], [headB, F], [headT, bar]]) line3(s, { w: 1.5, a: 0.85 });
      line3([L(-0.27, 0.95, 0.86), L(0.27, 0.95, 0.86)], { w: 1.6 });
      line3([L(-0.27, 0.95, 0.86), L(-0.3, 0.93, 0.78)], { w: 1.4 }); line3([L(0.27, 0.95, 0.86), L(0.3, 0.93, 0.78)], { w: 1.4 });
      for (const s of [-1, 1]) { const p = pedal(s); line3([BB, p], { w: 1.2 }); line3([add(p, mul(r, -0.04 * k)), add(p, mul(r, 0.05 * k))], { w: 2 }); }
    };
    const saddle = { z: () => depth(seat) - 0.05, draw: () => { const a = C.P(L(0, 0.81, 0.2)), b = C.P(L(0, 0.81, 0.42)); if (a && b) { const pts = capsule2(a, 0.07 * k * a[3], b, 0.035 * k * b[3]); fillPaper(pathOf(pts)); pencil(pts, { closed: true, w: 1.2 }); } } };
    const tint = { z: () => depth(BB), draw: () => { const ps = [R, BB, seatC, headT, headB].map(C.P); if (ps.every(Boolean)) colour(g => { g.strokeStyle = '#b5523a'; g.lineCap = 'round'; g.globalAlpha = 0.7; g.lineWidth = 3; g.beginPath(); g.moveTo(ps[0][0] + 2, ps[0][1] - 3); g.lineTo(ps[1][0] + 3, ps[1][1] - 1); g.lineTo(ps[2][0] - 2, ps[2][1] + 2); g.lineTo(ps[3][0], ps[3][1] + 3); g.lineTo(ps[4][0] - 2, ps[4][1]); g.lineTo(ps[1][0], ps[1][1] + 2); g.stroke(); }, { tooth: 0.5 }); } };
    return { items: [wheel(R), wheel(F), { z: () => depth(BB) + 0.01, draw: frameLines }, tint, saddle], seat, grip: s => L(s * 0.29, 0.94, 0.8), pedal, F, R, f, r, up };
  }

  /* A small car, Singapore style (driver on the right). `at` is the middle of the rear bumper on the ground. */
  function car(o) {
    const yaw = o.yaw || 0, f = [Math.sin(yaw), 0, Math.cos(yaw)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [0, 1, 0];
    const L = (x, y, z) => add(o.at, add(add(mul(r, x), mul(up, y)), mul(f, z)));
    const w = 0.88;
    const side = s => [[0.02, 0.26], [0.05, 0.9], [0.62, 0.97], [1.2, 1.42], [2.55, 1.44], [3.15, 0.98], [4.2, 0.86], [4.25, 0.34], [3.95, 0.26]].map(([z, y]) => L(s * w * (y > 0.95 ? 0.86 : 1), y, z));
    const items = [];
    const all = [...side(-1), ...side(1)];
    items.push({ z: () => depth(L(0, 0.8, 2.1)), draw: () => {
      const P2 = all.map(C.P);
      if (P2.some(p => !p)) return;
      /* tyres first: the body covers all but their lower edge */
      for (const z of [0.85, 3.45]) for (const ss of [-1, 1]) {
        const tp = circle3(L(ss * (w - 0.04), 0.33, z), f, up, 0.33, 28).map(C.P);
        if (tp.every(Boolean)) { const pa = pathOf(tp); fillPaper(pa); hatch(pa, 0.7, 'cross'); pencil(tp, { closed: true, w: 1.1 }); }
      }
      const shell = hull(P2.map(p => [p[0], p[1], 1]));
      fillPaper(pathOf(shell));
      /* only the side facing us, with its windows */
      const vis = dot(sub(C.pos, L(0, 0.8, 2.1)), r) > 0 ? 1 : -1;
      face3(side(vis), { fill: false, w: 1.2, a: 0.75 });
      const win = [[0.72, 1.0], [1.22, 1.36], [2.48, 1.38], [3.05, 1.0]].map(([z, y]) => L(vis * w * 0.9, y, z));
      face3(win, { fill: false, hatch: 0.16, kind: 'fine', w: 1, a: 0.7 });
      line3([L(vis * w * 0.9, 1.0, 1.85), L(vis * w * 0.9, 1.38, 1.85)], { w: 1, a: 0.7 });
      for (const z of [0.85, 3.45]) line3(circle3(L(vis * w, 0.33, z), f, up, 0.42, 20).slice(10, 21), { w: 1, a: 0.6 });
      const rear = [L(-w, 0.26, 0.02), L(w, 0.26, 0.02), L(w, 0.9, 0.05), L(-w, 0.9, 0.05)];
      face3(rear, { w: 1.4 });
      const deck = [L(-w, 0.9, 0.05), L(w, 0.9, 0.05), L(w * 0.86, 0.97, 0.62), L(-w * 0.86, 0.97, 0.62)];
      face3(deck, { w: 1.1, a: 0.7 });
      const glass = [L(-w * 0.82, 1.0, 0.66), L(w * 0.82, 1.0, 0.66), L(w * 0.72, 1.38, 1.18), L(-w * 0.72, 1.38, 1.18)];
      const gp = glass.map(C.P);
      if (o.driver && gp.every(Boolean)) { c.save(); c.clip(pathOf(gp)); o.driver(); c.restore(); }
      face3(glass, { fill: false, hatch: 0.18, kind: 'fine', w: 1.2 });
      if (gp.every(Boolean)) pencil([[lerp(gp[0][0], gp[3][0], 0.2) + 8, lerp(gp[0][1], gp[3][1], 0.2)], [lerp(gp[1][0], gp[2][0], 0.7) - 14, lerp(gp[1][1], gp[2][1], 0.7)]], { w: 0.8, a: 0.4 });
      face3([L(-w * 0.72, 1.38, 1.18), L(w * 0.72, 1.38, 1.18), L(w * 0.74, 1.42, 2.5), L(-w * 0.74, 1.42, 2.5)], { w: 1.2, a: 0.8 });
      /* lights, plate, bumper */
      for (const s of [-1, 1]) {
        const tl = [L(s * w * 0.96, 0.62, 0.03), L(s * w * 0.62, 0.62, 0.03), L(s * w * 0.62, 0.78, 0.04), L(s * w * 0.96, 0.78, 0.04)];
        const tp = face3(tl, { w: 1, a: 0.8 });
        if (tp) colour(g => pastel(g, tp, '#c2412b', { seed: 31 + s, w: 3, step: 2.4, a: 0.85, grow: 1.15 }), { tooth: 0.45 });
      }
      face3([L(-0.26, 0.42, 0.01), L(0.26, 0.42, 0.01), L(0.26, 0.56, 0.01), L(-0.26, 0.56, 0.01)], { w: 0.9, a: 0.7 });
      line3([L(-w, 0.36, 0), L(w, 0.36, 0)], { w: 1, a: 0.6 });
      /* the door on our side, shut or swinging open around its front hinge */
      const s = o.doorSide ?? 1, open = o.door || 0;
      const hinge = z => L(s * w, 0, 2.5).map((v, i) => v) && add(L(s * w, 0, 2.5), [0, 0, 0]);
      const door = [[1.25, 0.3], [1.25, 0.95], [1.6, 1.36], [2.5, 1.38], [2.5, 0.3]].map(([z, y]) => {
        const dz = z - 2.5, ang = open * 1.1;
        return add(L(s * w, y, 2.5), add(mul(f, dz * Math.cos(ang)), mul(r, s * -dz * Math.sin(ang))));
      });
      if (open > 0.02) face3(door, { w: 1.3, hatch: 0.15, kind: 'fine' }); else line3(door, { closed: true, w: 0.9, a: 0.55 });
    } });
    return { items, L, f, r, w };
  }

  /* ---------- the world: ground, sky and light ---------- */
  function sky(seed, o = {}) {
    const h = horizon();
    const hy = h ? h[1] : H * 0.4, hx = h ? h[0] : W / 2;
    const r = rng(seed);
    const sx = clamp(hx + (o.sunX || 0), 40, W - 40), sy = hy - (o.sunY ?? 34);
    colour(g => {
      /* the light ahead: only a faint warmth on the paper, no blob */
      const R0 = o.sunR ?? 260, a0 = 0.13 * (o.sunA ?? 1);
      const gr = g.createRadialGradient(sx, sy, 0, sx, sy, R0);
      gr.addColorStop(0, `rgba(240,206,140,${a0})`); gr.addColorStop(1, 'rgba(240,206,140,0)');
      g.fillStyle = gr; g.fillRect(sx - R0, sy - R0, R0 * 2, R0 * 2);
      /* two loose strokes across the sky, never the same twice: one cool, one warm */
      const n = o.strokes ?? 2;
      for (let k = 0; k < n; k++) {
        const y = clamp(hy - 70 - k * 85 - r() * 50, 24, H), x0 = -30 + r() * 260, x1 = W - 120 - r() * 300, tilt = (r() - 0.5) * 40;
        brush(g, [[x0, y + tilt * 0.5], [lerp(x0, x1, 0.3), y - 8 + r() * 14], [lerp(x0, x1, 0.65), y + r() * 12], [x1, y - tilt * 0.5]], { width: 22 + r() * 22, color: k % 2 ? '#d2b483' : '#93a7b7', alpha: 0.3, seed: seed + k * 7, dry: 0.42 });
      }
      if (o.ground) brush(g, [[-30, hy + 34 + r() * 16], [W * 0.35, hy + 26 + r() * 10], [W * 0.8, hy + 40], [W + 30, hy + 30]], { width: 26, color: o.ground, alpha: 0.2, seed: seed + 40, dry: 0.4 });
    }, { tooth: 0.25 });
    /* a small sun, drawn with the pencil like everything else */
    if (o.sun !== false && sy > -20) {
      const rr = o.sunSize ?? 15;
      const ring = Array.from({ length: 28 }, (_, i) => [sx + rr * Math.cos(i / 28 * TAU), sy + rr * Math.sin(i / 28 * TAU)]);
      colour(g => pastel(g, ring, '#e9bd6a', { seed: seed + 3, w: 3, step: 2.6, a: 0.6, grow: 1.1 }), { tooth: 0.45 });
      pencil(ring, { closed: true, w: 1, a: 0.7 });
    }
    if (h && o.horizon !== false) pencil([[-20, hy + 1], [W * 0.3, hy - 1], [W * 0.7, hy + 1.5], [W + 20, hy]], { w: 1, a: 0.55, passes: 1 });
    return h;
  }
  /* Scribbled trees and hills along the far edge. */
  function farland(seed, hy, o = {}) {
    const r = rng(seed);
    for (let k = 0; k < (o.n ?? 7); k++) {
      const x = r() * W, s = 8 + r() * 22;
      if (Math.abs(x - W / 2) < (o.clear ?? 60)) continue;
      const pts = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; pts.push([x - s * Math.cos(t), hy - s * Math.sin(t) * (0.8 + 0.4 * r()) * 0.9]); }
      pencil(pts, { w: 0.9, a: 0.55, passes: 1 });
      hatch(pathOf(pts.concat([[x + s, hy], [x - s, hy]])), 0.25, 'fine');
    }
  }
  /* Grass ticks on the ground, in world space so they slide by as we move. */
  function grass(seed, z0, z1, xs, density = 1) {
    const r = rng(seed);
    for (let z = Math.floor(z0); z < z1; z += 0.7 / density) {
      for (const sx of xs) {
        const x = sx * (1.2 + r() * 4), zz = z + r() * 0.6;
        const p = C.P([x, 0, zz]);
        if (!p || p[1] > H + 20 || p[2] > 60) continue;
        const h = 0.12 * p[3];
        if (h < 1.2) continue;
        pencil([[p[0], p[1]], [p[0] + (r() - 0.5) * h * 0.6, p[1] - h]], { w: 0.8, a: 0.55, passes: 1, over: 0 });
      }
    }
  }

  /* ---------- transitions ---------- */
  function iris(cx, cy, rad) {
    const p = new Path2D();
    p.rect(-60, -60, W + 120, H + 120);
    const ring = Array.from({ length: 48 }, (_, i) => [cx + rad * Math.cos(i / 48 * TAU), cy + rad * Math.sin(i / 48 * TAU)]);
    p.moveTo(ring[0][0], ring[0][1]); for (const q of ring) p.lineTo(q[0], q[1]); p.closePath();
    c.save(); c.fillStyle = M.paper; c.fill(p, 'evenodd'); c.clip(p, 'evenodd'); c.globalAlpha = 0.38; c.fillStyle = M.cross; c.fillRect(-60, -60, W + 120, H + 120); c.restore();
    if (rad > 2) pencil(ring, { closed: true, w: 1.8, a: 0.9 });
  }

  /* ---------- shots ---------- */
  /* Shot 1: a baby crawls across wooden boards toward an open door full of light, stands up and walks out. */
  const DOOR_Z = 7;
  function outdoorPath(zFig, seedBase) {
    /* used through the door and on the path outside: a dirt path between grass toward low hills */
    const h = horizon();
    const hy = h ? h[1] : H * 0.4;
    farland(seedBase + 1, hy, { n: 8, clear: 70 });
    for (const s of [-1, 1]) line3([[s * 0.7, 0, DOOR_Z], [s * 0.62, 0, 80], [s * 0.5, 0, 300]], { w: 1.1, a: 0.7 });
    grass(seedBase + 2, Math.max(DOOR_Z, zFig - 2), zFig + 28, [-1, 1], 1);
  }
  function shotRoom(t, k) {
    /* t over the shot: crawl 0–0.47, stand 0.47–0.68, walk to and through the door 0.68–1 */
    const H0 = 0.72;
    let pose, zFig, cam;
    if (t < 0.47) {
      const u = t / 0.47;
      zFig = 0.6 + u * 1.9;
      pose = crawl(zFig, k * 0.27, H0);
      cam = lookAt([0.62, 0.55, zFig - 1.3], [-0.05, 0.2, zFig + 1.1], 48);
    } else if (t < 0.68) {
      const u = (t - 0.47) / 0.21;
      zFig = 2.5 + u * 0.15;
      const a = crawl(zFig, 0.47 * 38 * 0.27, H0);
      const kneel = { ...a, lean: 0.25, root: [0, H0 * 0.16 * 0.9 + 0.03, zFig], legs: { L: legA(-0.15, 1.65, -0.4), R: legA(-0.15, 1.65, -0.4) }, arms: { L: armA(0.6, 0.6, 0.35), R: armA(0.6, 0.6, 0.35) }, headLift: 0.1, headFwd: 0 };
      const half = { ...kneel, lean: 0.35, root: [0, H0 * 0.27, zFig + 0.05], legs: { L: legA(-0.1, 1.6, -0.4), R: legA(1.35, 1.4, 0.1) }, arms: { L: armA(0.3, 0.5, 0.5), R: armA(0.6, 0.6, 0.5) } };
      const stand = { ...walk([0, 0, zFig + 0.1], 0, H0 + 0.06, 0.08), arms: { L: armA(0.2, 0.9, 0.9), R: armA(0.2, 0.9, 0.9) } };
      pose = u < 0.4 ? blend(a, kneel, smooth(u / 0.4)) : u < 0.7 ? blend(kneel, half, smooth((u - 0.4) / 0.3)) : blend(half, stand, smooth((u - 0.7) / 0.3));
      const ch = lerp(0.5, 0.82, smooth(u));
      cam = lookAt([lerp(0.62, 0.2, u), ch, zFig - lerp(1.3, 1.75, u)], [lerp(-0.05, 0, u), lerp(0.2, 0.45, u), zFig + lerp(1.1, 1.4, u)], 48);
    } else {
      const u = (t - 0.68) / 0.32;
      zFig = 2.75 + u * 5.2;
      const Hh = lerp(0.8, 0.88, u);
      pose = walk([0, 0, zFig], k * 0.24, Hh, lerp(0.1, 0.18, u), { amp: 0.36, armAmp: 1.2 });
      cam = lookAt([0.14, 0.85, zFig - 1.8 - u * 0.4], [0, 0.5, zFig + 1.8], 48);
    }
    C = cam;
    /* outside, seen through the door: drawn first, the wall then covers all but the opening */
    sky(101, { sunY: 30, sunR: 300, ground: '#b9b07a' });
    outdoorPath(zFig, 120);
    /* inside: the room is everything but the door, so the open door works as a mask onto the light */
    const door = [[-0.55, 0, DOOR_Z], [0.55, 0, DOOR_Z], [0.55, 2.05, DOOR_Z], [-0.55, 2.05, DOOR_Z]];
    const dp = door.map(C.P);
    if (C.pos[2] < DOOR_Z - 0.05 && dp.every(Boolean)) {
      const room = new Path2D(); room.rect(-60, -60, W + 120, H + 120); room.addPath(pathOf(dp));
      c.save(); c.fillStyle = M.paper; c.fill(room, 'evenodd'); c.clip(room, 'evenodd'); c.globalAlpha = 0.2; c.fillStyle = M.fine; c.fillRect(-60, -60, W + 120, H + 120); c.restore();
      const zn = C.pos[2] + 0.3;
      const floor = [[-3, 0, zn], [3, 0, zn], [3, 0, DOOR_Z], [-3, 0, DOOR_Z]].map(C.P);
      if (floor.every(Boolean)) fillPaper(pathOf(floor));
      for (let x = -3; x <= 3.01; x += 0.32) line3([[x, 0, zn], [x, 0, DOOR_Z]], { w: 0.75, a: 0.4, passes: 1 });
      for (let z = Math.ceil(zn + 0.2); z < DOOR_Z; z += 1.3) { const x0 = -3 + ((z * 7) % 6) * 0.32; line3([[x0, 0, z], [x0 + 0.32, 0, z]], { w: 0.7, a: 0.35, passes: 1, over: 0 }); }
      for (const sx of [-3, 3]) {
        line3([[sx, 0, zn], [sx, 0, DOOR_Z], [sx, 2.8, DOOR_Z], [sx, 2.8, zn]], { w: 1.2, a: 0.8 });
        line3([[sx, 0.12, zn], [sx, 0.12, DOOR_Z]], { w: 0.7, a: 0.45, passes: 1 });
      }
      line3([[-3, 2.8, DOOR_Z], [3, 2.8, DOOR_Z]], { w: 1.1, a: 0.7 });
      pencil(dp, { closed: true, w: 1.6 });
      pencil([dp[0], [dp[0][0] - 9, dp[0][1]], [dp[3][0] - 9, dp[3][1] - 7], [dp[2][0] + 9, dp[2][1] - 7], [dp[1][0] + 9, dp[1][1]], dp[1]], { w: 1.1, a: 0.7 });
      /* the light from the door lying on the boards, fading toward us */
      const lp = [[-0.55, 0, DOOR_Z], [0.55, 0, DOOR_Z], [1.1, 0, DOOR_Z - 4], [-1.1, 0, DOOR_Z - 4]].map(C.P);
      if (lp.every(Boolean)) colour(g => { const gr = g.createLinearGradient(0, lp[0][1], 0, lp[2][1]); gr.addColorStop(0, 'rgba(238,204,140,.28)'); gr.addColorStop(1, 'rgba(238,204,140,0)'); g.fillStyle = gr; g.fill(pathOf(lp)); }, { tooth: 0.15 });
    } else if (dp.every(Boolean)) {
      /* the camera has stepped through: only the door frame's edges sweep past */
      pencil(dp, { closed: true, w: 2.2 });
    }
    const fig = figureItems(pose);
    shadow(fig.J, 0, 0.6);
    paint(fig.items);
    if (k < 3) { const ap = C.P(fig.J.chest); iris(ap ? ap[0] : W / 2, ap ? ap[1] - 20 : H / 2, [150, 330, 640][k]); }
  }

  /* Shot 2: outside on the path the child grows up a little, then finds a bicycle and gets on. */
  const BIKE_Z = 21;
  function shotPath(t, k) {
    let pose, zFig, cam, bikeState = { roll: -0.22, crank: 0.6 }, riding = false;
    const walkEnd = 0.68;
    if (t < walkEnd) {
      const u = t / walkEnd;
      zFig = 8 + u * 11;
      const Hh = lerp(0.9, 1.32, u), age = lerp(0.2, 0.55, u);
      pose = walk([lerp(0, 0.35, smooth((u - 0.7) / 0.3)), 0, zFig], k * 0.23, Hh, age, { pack: u > 0.25, headLift: -0.08 });
      cam = lookAt([0.3, lerp(0.95, 1.25, u), zFig - lerp(2.2, 2.7, u)], [0.1, lerp(0.5, 0.75, u), zFig + 2.2], 47);
    } else {
      const u = (t - walkEnd) / (1 - walkEnd);
      const Hh = 1.34, age = 0.56;
      zFig = BIKE_Z - 0.1;
      const bike0 = bicycle({ at: [0.35, 0, BIKE_Z - 0.55], roll: lerp(-0.22, 0, smooth((u - 0.3) / 0.5)), crank: 0.6, k: 0.86 });
      const stand = walk([0.05, 0, BIKE_Z - 0.2], 0, Hh, age, { pack: true });
      stand.arms = { L: { to: bike0.grip(-1) }, R: { to: bike0.grip(1) } };
      const lift = { ...stand, lean: 0.15, root: [0.2, Hh * 0.47, BIKE_Z - 0.15], legs: { L: legA(0, 0.05), R: { hip: 0.9, knee: 1.3, ab: 0.75 } } };
      const seat = bike0.seat;
      const sit = { ...stand, lean: 0.38, root: add(seat, [0, 0.07, 0.02]), legs: { L: { to: [0.08, 0.06, BIKE_Z - 0.05], bend: [0, 0, 1] }, R: { to: bike0.pedal(1), bend: [0, 0, 1] } } };
      pose = u < 0.35 ? blend(walk([0.05, 0, BIKE_Z - 0.6 + u], u * 3, Hh, age, { pack: true }), stand, smooth(u / 0.35)) : u < 0.7 ? blend(stand, lift, smooth((u - 0.35) / 0.35)) : blend(lift, sit, smooth((u - 0.7) / 0.3));
      if (u > 0.3) pose.arms = { L: { to: bike0.grip(-1) }, R: { to: bike0.grip(1) } };
      if (u > 0.7) pose.legs = sit.legs;
      bikeState = { roll: lerp(-0.22, 0, smooth((u - 0.3) / 0.5)), crank: 0.6 };
      riding = true;
      cam = lookAt([0.55, 1.3, BIKE_Z - 3.2], [0.25, 0.7, BIKE_Z + 1.5], 47);
    }
    C = cam;
    const h = sky(202, { sunR: 280, ground: '#b3ae78' });
    outdoorPath(zFig, 220);
    const items = [];
    if (t > 0.35) {
      const b = bicycle({ at: [0.35, 0, BIKE_Z - 0.55], roll: riding ? bikeState.roll : -0.22, crank: bikeState.crank, k: 0.86 });
      items.push(...b.items);
    }
    const fig = figureItems(pose);
    shadow(fig.J, 0, 0.85);
    paint(items.concat(fig.items));
    void h;
  }

  /* Shot 3: riding the bicycle down a country road with telephone poles, a little older with every stretch. */
  const ROAD_Z = 30;
  function road(seed, zc, o = {}) {
    const h = horizon();
    const hy = h ? h[1] : H * 0.4;
    farland(seed + 1, hy, { n: 6, clear: 90 });
    for (const s of [-1, 1]) line3([[s * 2.4, 0, zc - 4], [s * 2.4, 0, zc + 600]], { w: 1.2, a: 0.75 });
    for (let z = Math.floor((zc - 4) / 6) * 6; z < zc + 120; z += 6) line3([[0, 0, z], [0, 0, z + 2.6]], { w: 1.4, a: 0.6, passes: 1, over: 0 });
    /* poles and wires on the left */
    const poles = [];
    for (let z = Math.floor((zc - 6) / 14) * 14 + 7; z < zc + 160; z += 14) poles.push(z);
    for (const z of poles) { line3([[-3.4, 0, z], [-3.4, 6.2, z]], { w: 1.3, a: 0.8 }); line3([[-3.9, 5.7, z], [-2.9, 5.7, z]], { w: 1.1, a: 0.7 }); }
    for (const dx of [-0.45, 0.45]) {
      const pts = [];
      for (let i = 0; i < poles.length - 1; i++) for (let j = 0; j <= 6; j++) { const z = lerp(poles[i], poles[i + 1], j / 6); pts.push([-3.4 + dx, 5.7 - Math.sin(j / 6 * Math.PI) * 0.35, z]); }
      if (pts.length) line3(pts, { w: 0.7, a: 0.5, passes: 1 });
    }
    grass(seed + 2, zc - 3, zc + 30, [-1.6, 1.6], 0.8);
    if (o.sea) {
      /* the sea opening up at the end of the road */
      colour(g => brush(g, [[-20, hy + 6], [W * 0.45, hy + 3], [W + 20, hy + 7]], { width: 16, color: '#7f9aae', alpha: 0.4 * o.sea, seed: seed + 9, dry: 0.4 }), { tooth: 0.3 });
    }
    return hy;
  }
  function riderPose(bike, Hh, age, crank) {
    const seat = bike.seat;
    return {
      root: add(seat, [0, 0.07, 0.03]), yaw: 0, lean: 0.42, H: Hh, age,
      legs: { L: { to: add(bike.pedal(-1), [0, 0.07, -0.02]), bend: [0, 0.4, 1] }, R: { to: add(bike.pedal(1), [0, 0.07, -0.02]), bend: [0, 0.4, 1] } },
      arms: { L: { to: bike.grip(-1), bend: [-0.5, -0.4, -0.6] }, R: { to: bike.grip(1), bend: [0.5, -0.4, -0.6] } },
      headLift: 0.25, headFwd: 0.1, wind: 0.6
    };
  }
  function shotRide(t, k) {
    const zb = ROAD_Z + t * 70;
    const Hh = lerp(1.38, 1.66, t), age = lerp(0.58, 0.85, t), crank = k * 2.1;
    const kk = lerp(0.88, 1, t);
    const b = bicycle({ at: [0.9, 0, zb], crank, k: kk, roll: 0.04 * Math.sin(k * 1.3) });
    const orbit = Math.sin(t * Math.PI) * 0.9;
    C = lookAt([0.9 + orbit * 2.6, lerp(1.45, 1.7, t), zb - 3.4 + orbit * 0.6], [0.9, 0.85, zb + 1.6], 46);
    sky(303, { sunR: 300, sunX: -orbit * 120, strokes: 2, ground: '#b6ad72' });
    road(310, zb);
    const fig = figureItems(riderPose(b, Hh, age, crank));
    shadow(fig.J, 0, 0.9);
    paint(b.items.concat(fig.items));
  }

  /* Shot 4: the rider stops by a parked car, lets the bicycle fall, gets in and drives off toward the coast. */
  const CAR_Z = ROAD_Z + 78;
  function shotCar(t, k) {
    const Hh = 1.68, age = 0.88;
    const carAt = [-1.6, 0, CAR_Z];
    const items = [];
    let cam, zc = CAR_Z, fig = null;
    const drive = t > 0.52;
    const dt = drive ? (t - 0.52) / 0.48 : 0;
    const carZ = CAR_Z + 60 * dt * dt * 0.9 + 6 * dt;
    const door = t < 0.36 ? 0 : t < 0.42 ? smooth((t - 0.36) / 0.06) : t < 0.5 ? 1 - smooth((t - 0.44) / 0.06) : 0;
    const driverHead = () => { const p = C.P([-1.6 + 0.42, 1.18, carZ + 1.6]); if (!p) return; const R = 0.11 * p[3]; const pts = Array.from({ length: 20 }, (_, i) => [p[0] + R * Math.cos(i / 20 * TAU), p[1] + R * Math.sin(i / 20 * TAU)]); colour(g => pastel(g, pts, '#3a2a22', { seed: 61, w: 2.4, step: 1.8 }), { tooth: 0.4 }); pencil(pts, { closed: true, w: 1 }); };
    const cr = car({ at: [carAt[0], 0, carZ], door, doorSide: 1, driver: t > 0.44 ? driverHead : null });
    items.push(...cr.items);
    /* the bicycle: ridden in, then dropped on its side */
    const zStop = CAR_Z + 0.6;
    let bike;
    if (t < 0.12) {
      const u = t / 0.12, zb = lerp(CAR_Z - 9, zStop - 1, smooth(u));
      bike = bicycle({ at: [-0.2, 0, zb], crank: k * 1.8, k: 1 });
      fig = figureItems(riderPose(bike, Hh, age, k * 1.8));
    } else {
      const u = clamp((t - 0.12) / 0.1, 0, 1);
      bike = bicycle({ at: [-0.2, 0, zStop - 1], roll: lerp(0, 1.42, Math.pow(u, 1.6)), crank: 1.2, k: 1 });
      if (t < 0.44) {
        const w = clamp((t - 0.16) / 0.22, 0, 1);
        const px = lerp(0.35, -0.42, smooth(w)), pz = lerp(zStop - 0.6, CAR_Z + 2.0, smooth(w));
        const p = walk([px, 0, pz], k * 0.25, Hh, age, { yaw: lerp(0, -0.5, smooth(w)) });
        if (t > 0.36) { const d = smooth((t - 0.36) / 0.08); p.yaw = lerp(-0.5, -1.35, d); p.arms.L = { to: [-0.62, 1.0, CAR_Z + 2.35] }; }
        fig = figureItems(p);
      }
    }
    items.push(...bike.items);
    if (fig) items.push(...fig.items);
    const follow = drive ? smooth(dt) : 0;
    cam = lookAt([1.1 - follow * 1.2, 1.6 + follow * 0.4, CAR_Z - 4.6 + (carZ - CAR_Z) * 0.55 * follow], [-0.6, 0.9, carZ + 3 + 20 * follow], 46);
    C = cam;
    sky(404, { sunR: 300, ground: '#b2ad7a' });
    road(410, CAR_Z - 4 + (carZ - CAR_Z) * 0.55 * follow, { sea: dt });
    if (fig) shadow(fig.J, 0, 0.9);
    paint(items);
    void zc;
  }

  /* The sea: wave ticks on a plane, scrolling toward us as the ship moves. */
  function sea(seed, y, z0, z1, drift, n = 70) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * 60, z = z0 + ((r() * (z1 - z0) - drift) % (z1 - z0) + (z1 - z0)) % (z1 - z0);
      const p = C.P([x, y, z]);
      if (!p || p[1] > H + 10) continue;
      const w = 0.5 * p[3];
      if (w < 2) continue;
      pencil([[p[0] - w, p[1]], [p[0] - w * 0.4, p[1] - w * 0.18], [p[0], p[1]], [p[0] + w * 0.5, p[1] - w * 0.16], [p[0] + w, p[1]]], { w: 0.8, a: 0.5, passes: 1, over: 0 });
    }
  }
  /* A ship's hull side seen along its length, with portholes. */
  function hullSide(x, z0, z1, yTop, o = {}) {
    const pts = [[x, -0.6, z0], [x, yTop, z0 + 2], [x, yTop, z1], [x, -0.6, z1]];
    face3(pts, { hatch: 0.22, kind: 'fine', w: 1.5 });
    line3([[x, yTop - 0.4, z0 + 2], [x, yTop - 0.4, z1]], { w: 0.9, a: 0.6 });
    for (let z = z0 + 4; z < z1; z += 3.2) { const ring = circle3([x - 0.01, yTop - 1.6, z], [0, 0, 1], [0, 1, 0], 0.28, 18); line3(ring, { closed: true, w: 0.9, a: 0.7 }); }
    if (o.door) face3([[x - 0.01, o.door[0], o.door[2]], [x - 0.01, o.door[0], o.door[3]], [x - 0.01, o.door[1], o.door[3]], [x - 0.01, o.door[1], o.door[2]]], { hatch: 0.55, kind: 'cross', w: 1.4 });
  }

  /* Shot 5: at the pier. Out of the car, across the quay and up the gangway into the ship's side. */
  const HULL_X = 7, G_BASE = [4.4, 0, 12.6], G_TOP = [6.85, 2.05, 16.6];
  function shotPier(t, k) {
    const Hh = 1.7, age = 0.92;
    const items = [];
    const open = t < 0.22 ? smooth(t / 0.12) : 1 - smooth((t - 0.22) / 0.12);
    const cr = car({ at: [-1.7, 0, 2], door: open, doorSide: 1 });
    items.push(...cr.items);
    let at, yaw, lean = 0.06;
    if (t < 0.2) { const u = t / 0.2; at = [lerp(-0.95, -0.45, u), 0, 4.2]; yaw = lerp(1.6, 0.9, u); }
    else if (t < 0.62) { const u = (t - 0.2) / 0.42; at = mix([-0.45, 0, 4.4], G_BASE, smooth(u)); yaw = Math.atan2(G_BASE[0] + 0.45, G_BASE[2] - 4.4); }
    else { const u = (t - 0.62) / 0.38; at = mix(G_BASE, G_TOP, u); yaw = Math.atan2(G_TOP[0] - G_BASE[0], G_TOP[2] - G_BASE[2]); lean = 0.16; }
    const p = walk(at, k * 0.24, Hh, age, { yaw, lean });
    const fig = figureItems(p);
    items.push(...fig.items);
    C = lookAt([at[0] - 1.6, 2.1 + at[1] * 0.6, at[2] - 4.2], [at[0] + 1.2, 1.2 + at[1], at[2] + 6], 48);
    sky(505, { sunX: -120, sunR: 300 });
    sea(515, -0.6, -6, 160, 0, 60);
    line3([[6.2, 0, -4], [6.2, 0, 44], [-6, 0, 44]], { w: 1.2 });
    for (let z = 0; z < 44; z += 3.5) line3([[-6, 0, z], [6.2, 0, z]], { w: 0.55, a: 0.3, passes: 1, over: 0 });
    for (const z of [6, 20, 34]) { const ring = circle3([5.8, 0.25, z], [1, 0, 0], [0, 0, 1], 0.2, 14); line3(ring, { closed: true, w: 1 }); line3([[5.6, 0, z], [5.6, 0.25, z]], { w: 1 }); }
    hullSide(HULL_X, 4, 90, 9, { door: [2.05, 4.1, 16.0, 17.6] });
    face3([add(G_BASE, [-0.45, 0, 0.25]), add(G_BASE, [0.45, 0, -0.25]), add(G_TOP, [0.45, 0, -0.25]), add(G_TOP, [-0.45, 0, 0.25])], { hatch: 0.2, kind: 'fine', w: 1.2 });
    line3([add(G_BASE, [0, 1, 0]), add(G_TOP, [0, 1, 0])], { w: 1.1, a: 0.8 });
    for (let i = 0; i <= 6; i++) { const q = mix(G_BASE, G_TOP, i / 6); line3([q, add(q, [0, 1, 0])], { w: 0.8, a: 0.6, passes: 1 }); }
    shadow(fig.J, Math.max(0, at[1] - 0.05), 0.9);
    paint(items);
  }

  /* Shot 6: at the bow, the sea ahead; later a skyline rises on the horizon. */
  function skyline(hy, x, grow, seed) {
    if (grow <= 0) return;
    const r = rng(seed);
    const s = grow;
    const towers = [[-60, 30], [-48, 52], [-36, 38], [-20, 70], [-8, 46], [6, 58], [20, 36], [34, 64], [48, 40], [62, 28]];
    for (const [dx, hgt] of towers) { const X = x + dx * s, w = 5 * s, h = hgt * s * (0.8 + r() * 0.3); pencil([[X - w, hy], [X - w, hy - h], [X + w, hy - h], [X + w, hy]], { w: 0.9, a: 0.65, passes: 1 }); }
    /* three towers carrying a long deck: the bay's best-known roofline */
    const bx = x + 95 * s;
    for (const dx of [-14, 0, 14]) pencil([[bx + dx * s - 4 * s, hy], [bx + dx * s - 3 * s, hy - 52 * s], [bx + dx * s + 3 * s, hy - 52 * s], [bx + dx * s + 4 * s, hy]], { w: 0.9, a: 0.65, passes: 1 });
    pencil([[bx - 24 * s, hy - 54 * s], [bx + 26 * s, hy - 56 * s]], { w: 1.2, a: 0.7, passes: 1 });
  }
  function shotBow(t, k) {
    const Hh = 1.72, age = 1;
    const deckY = 0;
    C = lookAt([0.3, 1.85, 6.6], [0, 1.3, 30], 46);
    const h = sky(606, { sunY: 20, sunR: 320, strokes: 3 });
    const hy = h ? h[1] : H * 0.4;
    sea(616, -6, 8, 200, t * 60, 90);
    skyline(hy, W * 0.62, smooth((t - 0.45) / 0.55) * 1.1, 9);
    /* deck converging to the bow, rails on both sides */
    const tip = [0, deckY, 15];
    for (const s of [-1, 1]) {
      line3([[s * 3.6, deckY, 0], tip], { w: 1.4 });
      line3([[s * 3.6, deckY + 1.05, 0], add(tip, [0, 1.05, 0])], { w: 1.3 });
      line3([[s * 3.6, deckY + 0.55, 0], add(tip, [0, 0.55, 0])], { w: 0.8, a: 0.6 });
      for (let i = 0; i < 6; i++) { const p = mix([s * 3.6, deckY, 0], tip, i / 6); line3([p, add(p, [0, 1.05, 0])], { w: 0.9, a: 0.7, passes: 1 }); }
    }
    for (let x = -3; x <= 3; x += 0.5) line3([[x, deckY, 6], [x * 0.25, deckY, 14]], { w: 0.6, a: 0.3, passes: 1, over: 0 });
    const zf = 11.2;
    const p = walk([0.05, deckY, zf], 0.08, Hh, age, { armAmp: 0 });
    p.legs = { L: legA(0.04, 0.06), R: legA(-0.05, 0.08) };
    p.arms = { L: { to: [-0.55, deckY + 1.05, zf + 0.55] }, R: { to: [0.62, deckY + 1.05, zf + 0.6] } };
    p.wind = 1; p.headLift = -0.12 + 0.05 * Math.sin(k);
    const fig = figureItems(p);
    shadow(fig.J, deckY, 0.7);
    paint(fig.items);
  }

  /* Shot 7: docked at the new city: down the gangway and on along the quay, the skyline ahead. */
  function shotDock(t, k) {
    const Hh = 1.72, age = 1;
    const top = [-2.3, 2.2, 2], bottom = [0.2, 0, 6.5];
    const at = t < 0.55 ? mix(top, bottom, t / 0.55) : add(bottom, [0.1 * (t - 0.55), 0, (t - 0.55) * 9]);
    C = lookAt([at[0] + 0.7, at[1] + 1.95, at[2] - 3.8], [at[0], at[1] + 1.0, at[2] + 9], 48);
    const h = sky(707, { sunY: 40, sunR: 300 });
    const hy = h ? h[1] : H * 0.4;
    skyline(hy, W * 0.55, 1.5, 9);
    sea(717, -0.6, 12, 160, 0, 40);
    hullSide(-3, -10, 40, 7, {});
    line3([[-2.4, 0, -4], [-2.4, 0, 70]], { w: 1.1 });
    line3([[5.5, 0, -4], [5.5, 0, 70]], { w: 1.1 });
    for (let z = 0; z < 70; z += 3.5) line3([[-2.4, 0, z], [5.5, 0, z]], { w: 0.55, a: 0.3, passes: 1, over: 0 });
    line3([top, bottom], { w: 1.4 }); line3([add(top, [0.55, 1, 0]), add(bottom, [0.55, 1, 0])], { w: 1.1 });
    const p = walk(at, k * 0.24, Hh, age, { yaw: t < 0.55 ? 0.45 : 0.02, lean: t < 0.55 ? -0.06 : 0.05, pack: true });
    const fig = figureItems(p);
    shadow(fig.J, Math.max(0, at[1] - 0.05), 0.9);
    paint(fig.items);
  }

  /* Shot 8: the airport. Across the apron to the stairs, up and in. */
  function plane(o) {
    const at = o.at, pitch = o.pitch || 0;
    const up0 = [0, 1, 0], f0 = [0, 0, 1];
    const f = [0, Math.sin(pitch), Math.cos(pitch)], up = [0, Math.cos(pitch), -Math.sin(pitch)], r = [1, 0, 0];
    const L = (x, y, z) => add(at, add(add(mul(r, x), mul(up, y)), mul(f, z)));
    void up0; void f0;
    const stations = [[0, 0.35, 1.9], [3, 1.2, 1.2], [7, 1.85, 0.35], [12, 1.95, 0], [26, 1.95, 0], [31, 1.6, 0.1], [34, 0.7, 0.35]];
    const items = [];
    const wing = s => [L(s * 1.6, -0.1, 13), L(s * 16, 0.9, 6.5), L(s * 16, 0.9, 8.3), L(s * 1.6, -0.1, 19)];
    const tailFin = [L(0, 1.6, 0.5), L(0, 7.2, -2.2), L(0, 7.2, 0.6), L(0, 1.9, 7.5)];
    const stab = s => [L(s * 0.3, 1.5, 0.6), L(s * 6.5, 2.2, -1.6), L(s * 6.5, 2.2, 0), L(s * 0.3, 1.5, 3.6)];
    const engine = s => ({ c: L(s * 6, -1.2, 12.5), r: 1.05, l: 4 });
    const body = () => {
      /* the fuselage outline: the hull of its cross-section rings, as a real cylinder looks */
      const cs = [];
      for (const [z, rr, dy] of stations) for (const q of circle3(L(0, dy, z), r, up, Math.max(rr, 0.2), 18)) { const cq = C.cam(q); if (cq[2] > NEAR) { const p = C.persp(cq); cs.push([p[0], p[1], 0.5]); } }
      if (cs.length < 6) return;
      const pts = hull(cs);
      const pa = pathOf(pts); fillPaper(pa); hatch(pa, 0.12, 'fine');
      pencil(pts, { closed: true, w: 1.5 });
      const winY = 0.55;
      for (let z = 6; z < 30; z += 1.1) { const p = C.P(L(-1.9, winY, z)); if (p) { const rr = clamp(0.13 * p[3], 0.8, 4.5); c.beginPath(); c.arc(p[0], p[1], rr, 0, TAU); c.fillStyle = M.grain; c.globalAlpha = 0.75; c.fill(); c.globalAlpha = 1; } }
      const d = [L(-1.92, -0.4, 28.6), L(-1.92, -0.4, 29.6), L(-1.92, 1.5, 29.6), L(-1.92, 1.5, 28.6)].map(C.P);
      if (d.every(Boolean)) { const dp = pathOf(d); hatch(dp, o.doorOpen ? 0.7 : 0.15, 'cross'); pencil(d, { closed: true, w: 1 }); }
    };
    items.push({ z: () => (o.bodyFar ? 1e6 : depth(L(0, 0, 16))), draw: body });
    for (const s of [-1, 1]) {
      items.push({ z: () => depth(L(s * 8, 0.4, 11)) + (s < 0 ? -0.5 : 0.5), draw: () => face3(wing(s), { w: 1.3, hatch: 0.1, kind: 'fine' }) });
      items.push({ z: () => depth(L(s * 3, 1.8, 1)) - 0.2, draw: () => face3(stab(s), { w: 1.2 }) });
      const e = engine(s);
      items.push({ z: () => depth(e.c) - 0.3, draw: () => { const a = C.P(e.c), b = C.P(add(e.c, mul(f, e.l))); if (!a || !b) return; const pts = capsule2(a, e.r * a[3], b, e.r * 0.9 * b[3]); fillPaper(pathOf(pts)); hatch(pathOf(pts), 0.3, 'fine'); pencil(pts, { closed: true, w: 1.2 }); const ring = circle3(e.c, r, up, e.r * 0.8, 24); line3(ring, { closed: true, w: 0.9, a: 0.7 }); } });
    }
    items.push({ z: () => depth(L(0, 4, -0.5)) - 0.4, draw: () => face3(tailFin, { w: 1.4, hatch: 0.12, kind: 'fine' }) });
    return { items, L };
  }
  function stairs(base, top) {
    const items = [];
    items.push({ z: () => depth(mix(base, top, 0.5)) + 0.2, draw: () => {
      const n = 12;
      for (let i = 0; i <= n; i++) { const p = mix(base, top, i / n); line3([add(p, [-0.55, 0, 0]), add(p, [0.55, 0, 0])], { w: 0.8, a: 0.6, passes: 1, over: 0 }); }
      for (const s of [-0.6, 0.6]) { line3([add(base, [s, 0, 0]), add(top, [s, 0, 0])], { w: 1.3 }); line3([add(base, [s, 1, 0]), add(top, [s, 1, 0])], { w: 1.1, a: 0.8 }); }
      line3([add(base, [-0.9, 0, -0.6]), add(base, [0.9, 0, -0.6]), add(base, [0.9, 0, 2.6]), add(base, [-0.9, 0, 2.6])], { closed: true, w: 1 });
    } });
    return items;
  }
  const PLANE_AT = [10, 3.2, 4];
  function shotAirport(t, k) {
    const Hh = 1.72, age = 1;
    /* the figure is always on our side of the fuselage here */
    const pl = plane({ at: PLANE_AT, doorOpen: true, bodyFar: true });
    const door = pl.L(-1.95, 0, 29.1);
    const base = [door[0] - 0.5, 0, door[2] - 7.2], top = [door[0] - 0.5, door[1] - 0.45, door[2] - 0.35];
    const items = [...pl.items, ...stairs(base, top)];
    const a0 = [0.6, 0, 3], a1 = [1.4, 0, base[2] - 1.2];
    let at, yaw, lean = 0.05;
    if (t < 0.45) { const u = t / 0.45; at = mix(a0, a1, u); yaw = Math.atan2(a1[0] - a0[0], a1[2] - a0[2]); }
    else if (t < 0.62) { const u = (t - 0.45) / 0.17; at = mix(a1, base, smooth(u)); yaw = lerp(0.1, 1.1, smooth(u * 1.4)); }
    else { const u = (t - 0.62) / 0.38; at = mix(base, top, u); yaw = 0; lean = 0.2; }
    const vis = t < 0.98;
    const p = walk(at, k * 0.24, Hh, age, { yaw, lean, pack: true });
    const fig = figureItems(p);
    const look = t < 0.45 ? [0.35, 0, 1] : t < 0.62 ? [0.6, 0, 1] : [0.1, 0.35, 1];
    const d = norm(look);
    /* the camera follows across the apron, then waits at the foot of the stairs */
    if (t < 0.62) C = lookAt([at[0] - d[0] * 4.4 - 0.6, 2.0, at[2] - d[2] * 4.4], [at[0] + d[0] * 6, 1.4 + d[1] * 6, at[2] + d[2] * 6], 48);
    else { const w = smooth((t - 0.62) / 0.25); C = lookAt([lerp(base[0] - 3, base[0] - 8.5, w), 2.1, lerp(base[2] - 4.5, base[2] - 6.5, w)], mix(base, add(top, [0, 1.2, 0]), 0.7), 48); }
    sky(808, { sunX: -200, sunY: 50, sunR: 320 });
    for (const x of [-6, 12]) line3([[x, 0, -6], [x, 0, 300]], { w: 0.8, a: 0.4, passes: 1 });
    for (let z = 0; z < 120; z += 7) line3([[-1, 0, z], [-1, 0, z + 3]], { w: 1.2, a: 0.5, passes: 1, over: 0 });
    if (vis) shadow(fig.J, Math.max(0, at[1] - 0.02), 0.6);
    paint(items.concat(vis ? fig.items : []));
  }

  /* Shot 9: the plane rolls away, lifts and is gone into the light. */
  function shotTakeoff(t, k) {
    const run = t * t;
    const z = PLANE_AT[2] + run * 260, y = PLANE_AT[1] + Math.max(0, t - 0.35) ** 2 * 140;
    const pl = plane({ at: [PLANE_AT[0] - 9 * smooth(t * 1.5), y, z], pitch: -clamp((t - 0.35) * 0.5, 0, 0.18) });
    C = lookAt([0.5, 1.7 + t * 3, -6], [2, 6 + t * 30, 90], 46);
    const h = sky(909, { sunX: 0, sunY: 60, sunR: 320 + t * 500});
    for (let zz = 0; zz < 160; zz += 7) line3([[0, 0, zz], [0, 0, zz + 3]], { w: 1.2, a: 0.5, passes: 1, over: 0 });
    for (const x of [-4, 4]) line3([[x, 0, -6], [x * 0.6, 0, 300]], { w: 0.8, a: 0.4, passes: 1 });
    paint(pl.items);
    /* white-out: the warm light takes the page */
    const wv = smooth((t - 0.55) / 0.45);
    if (wv > 0) {
      const sx = h ? h[0] : W / 2, sy = h ? h[1] - 60 : H * 0.35;
      c.save();
      const gr = c.createRadialGradient(sx, sy, 0, sx, sy, 200 + wv * 1100);
      gr.addColorStop(0, `rgba(${PAPER},${0.95 * wv})`); gr.addColorStop(0.6, `rgba(${PAPER},${0.85 * wv})`); gr.addColorStop(1, `rgba(${PAPER},${0.5 * wv})`);
      c.fillStyle = gr; c.fillRect(0, 0, W, H); c.restore();
    }
    void k;
  }

  /* Wave wipe: the next shot rises behind a band of sea. */
  function waveWipe(t, k, from, to) {
    to.draw(0, 0);
    const edge = lerp(H + 40, -60, smooth((k + 1) / 4));
    const clip = new Path2D();
    clip.moveTo(-20, -20); clip.lineTo(W + 20, -20); clip.lineTo(W + 20, edge);
    for (let x = W + 20; x >= -20; x -= 20) clip.lineTo(x, edge + Math.sin(x * 0.02 + k) * 14);
    clip.closePath();
    c.save(); c.clip(clip); from.draw(1, from.n - 1); c.restore();
    const band = [];
    for (let x = -20; x <= W + 20; x += 20) band.push([x, edge + Math.sin(x * 0.02 + k) * 14]);
    pencil(band, { w: 1.8 });
    const under = new Path2D(); under.moveTo(-20, edge); for (const [x, y] of band) under.lineTo(x, y); under.lineTo(W + 20, edge + 70); under.lineTo(-20, edge + 70); under.closePath();
    c.save(); c.globalAlpha = 0.9; c.fillStyle = M.paper; c.fill(under); c.restore(); hatch(under, 0.22, 'fine');
    colour(g => brush(g, band.map(([x, y]) => [x, y + 20]), { width: 26, color: '#8ea4b5', alpha: 0.32, seed: 77 + k, dry: 0.45 }), { tooth: 0.3 });
  }
  /* Through the ship's dark door: cross-hatching closes in, then opens on the deck. */
  function doorCut(t, k, from, to) {
    FOCUS = null;
    if (k === 0) { from.draw(1, from.n - 1); iris(FOCUS ? FOCUS[0] : W / 2, FOCUS ? FOCUS[1] : H / 2, 70); }
    else { to.draw(0, 0); iris(FOCUS ? FOCUS[0] : W / 2, FOCUS ? FOCUS[1] - 30 : H / 2, 230); }
  }
  function irisCut(t, k, from, to) {
    const r = [190, 34, 34, 230][k];
    FOCUS = null;
    if (k < 2) from.draw(1, from.n - 1); else to.draw(0, 0);
    iris(FOCUS ? FOCUS[0] : W / 2, FOCUS ? FOCUS[1] - 20 : H / 2, r);
  }

  /* ---------- the reel ---------- */
  const SHOTS = [];
  const shot = (id, n, fn) => { const s = { id, n, draw: (t, k) => fn(t, k) }; SHOTS.push(s); return s; };
  const sRoom = shot('room', 38, shotRoom);
  const sPath = shot('path', 23, shotPath);
  const sRide = shot('ride', 16, shotRide);
  const sCar = shot('car', 18, shotCar);
  const sPier = { id: 'pier', n: 10, draw: (t, k) => shotPier(t, k) };
  shot('wave', 3, (t, k) => waveWipe(t, k, sCar, sPier));
  SHOTS.push(sPier);
  const sBow = { id: 'bow', n: 10, draw: (t, k) => shotBow(t, k) };
  shot('hulldoor', 2, (t, k) => doorCut(t, k, sPier, sBow));
  SHOTS.push(sBow);
  const sDock = shot('dock', 7, shotDock);
  const sAir = { id: 'airport', n: 14, draw: (t, k) => shotAirport(t, k) };
  shot('iris', 4, (t, k) => irisCut(t, k, sDock, sAir));
  SHOTS.push(sAir);
  shot('takeoff', 10, shotTakeoff);
  let start = 0;
  for (const s of SHOTS) { s.start = start; start += s.n; }
  const COUNT = start;
  void sRoom; void sPath; void sRide; void sBow;

  function shotOf(i) { for (const s of SHOTS) if (i < s.start + s.n) return s; return SHOTS[SHOTS.length - 1]; }
  function draw(ctx, index, scale = 1) {
    makeTiles();
    index = clamp(Math.round(index), 0, COUNT - 1);
    c = ctx; S = scale; SEED = index * 7 + 3; M = materials(ctx, scale);
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = M.paper; ctx.fillRect(0, 0, W, H);
    const s = shotOf(index), k = index - s.start;
    s.draw(s.n > 1 ? k / (s.n - 1) : 0, k);
    ctx.restore();
  }

  window.PersonalReel = { count: COUNT, width: W, height: H, shots: SHOTS.map(s => ({ id: s.id, start: s.start, n: s.n })), draw, paper: PAPER };
})();
