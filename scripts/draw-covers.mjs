/* Draws the seven project covers: hand-drawn ink with hatching (排线) over a watercolor or oil-pastel layer,
 * low saturation, transparent background. Output: assets/images/covers/<id>.webp (1200 × 800).
 *
 *   npm install            # installs roughjs (build-time only)
 *   node scripts/draw-covers.mjs [id ...]
 *
 * Needs Playwright with Chromium (used to rasterise the SVG and encode WebP). Every stroke comes from a fixed seed,
 * so the same script produces the same pictures. Add --svg to also keep the intermediate SVGs in .preview/covers/. */
import rough from 'roughjs/bundled/rough.esm.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);
const W = 1200;
const H = 800;
const INK = '#2b2823';
const PAPER = '#f7f5ef'; /* same as the cover tile on the site */
const P = {
  sage: '#a9b69a', moss: '#93a585', ochre: '#ddc28c', clay: '#d39a7b', blue: '#9fb3bf',
  rose: '#dcaca6', sand: '#e6d6b8', slate: '#8f9ea8', green: '#a7bb8f', plum: '#b8a7b6'
};

/* ---------- drawing kit ---------- */
const g = rough.generator();
let seed = 1;
let defs = [];
let fid = 0;
const opt = o => ({ roughness: 1.15, bowing: 0.9, stroke: INK, strokeWidth: 2.3, seed: seed++, ...o });
const out = drawable => g.toPaths(drawable).map(p =>
  `<path d="${p.d}" stroke="${p.stroke}" stroke-width="${p.strokeWidth}" fill="${p.fill || 'none'}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const ink = {
  line: (x1, y1, x2, y2, o = {}) => out(g.line(x1, y1, x2, y2, opt(o))),
  rect: (x, y, w, h, o = {}) => out(g.rectangle(x, y, w, h, opt(o))),
  poly: (pts, o = {}) => out(g.polygon(pts, opt(o))),
  open: (pts, o = {}) => out(g.linearPath(pts, opt(o))),
  curve: (pts, o = {}) => out(g.curve(pts, opt(o))),
  ellipse: (cx, cy, w, h, o = {}) => out(g.ellipse(cx, cy, w, h, opt(o))),
  arc: (cx, cy, w, h, a0, a1, o = {}) => out(g.arc(cx, cy, w, h, a0, a1, false, opt(o))),
  path: (d, o = {}) => out(g.path(d, opt(o)))
};
/* Hatching: parallel pen lines clipped to a shape. */
const hatchOpt = (angle, gap, weight, o) => opt({ stroke: 'none', fill: INK, fillStyle: 'hachure', hachureAngle: angle, hachureGap: gap, fillWeight: weight, roughness: 1.3, ...o });
const hatch = {
  poly: (pts, angle = -41, gap = 8, weight = 1.15, o = {}) => out(g.polygon(pts, hatchOpt(angle, gap, weight, o))),
  path: (d, angle = -41, gap = 8, weight = 1.15, o = {}) => out(g.path(d, hatchOpt(angle, gap, weight, o))),
  ellipse: (cx, cy, w, h, angle = -41, gap = 8, weight = 1.15, o = {}) => out(g.ellipse(cx, cy, w, h, hatchOpt(angle, gap, weight, o))),
  cross: (pts, gap = 9, weight = 1, o = {}) => out(g.polygon(pts, hatchOpt(-41, gap, weight, { fillStyle: 'cross-hatch', ...o })))
};

/* Watercolor: a displaced organic edge, uneven pigment (mottling), faint granulation and a darker drying rim. */
function wash(d, color, { opacity = 0.82, scale = 54, freq = 0.0075, rim = 0.95 } = {}) {
  const id = `wash${fid += 1}`;
  defs.push(`<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${fid * 7}" result="warp"/>
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="raw"/>
    <feGaussianBlur in="raw" stdDeviation="0.8" result="shape"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.016" numOctaves="2" seed="${fid * 5}" result="mottle"/>
    <feColorMatrix in="mottle" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.7 -0.28" result="mottleMask"/>
    <feComposite in="shape" in2="mottleMask" operator="in" result="body"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${fid * 13}" result="grain"/>
    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.55 1.18" result="grainMask"/>
    <feComposite in="body" in2="grainMask" operator="in" result="grained"/>
    <feMorphology in="shape" operator="erode" radius="5" result="inner"/>
    <feComposite in="shape" in2="inner" operator="out" result="rim"/>
    <feGaussianBlur in="rim" stdDeviation="2.2" result="rimSoft"/>
    <feComponentTransfer in="rimSoft" result="rimFaint"><feFuncA type="linear" slope="${rim}"/></feComponentTransfer>
    <feMerge><feMergeNode in="grained"/><feMergeNode in="rimFaint"/></feMerge>
  </filter>`);
  return `<g filter="url(#${id})" opacity="${opacity}"><path d="${d}" fill="${color}"/></g>`;
}
/* Oil pastel: thick waxy strokes broken up by the paper's tooth. */
function pastel(d, color, { angle = -30, gap = 5, weight = 7, opacity = 0.9, tooth = 1.25 } = {}) {
  const id = `pastel${fid += 1}`;
  defs.push(`<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${tooth}" numOctaves="1" seed="${fid * 11}" result="tooth"/>
    <feColorMatrix in="tooth" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 1.85" result="mask"/>
    <feComposite in="SourceGraphic" in2="mask" operator="in"/>
  </filter>`);
  const strokes = out(g.path(d, opt({ stroke: 'none', fill: color, fillStyle: 'hachure', hachureAngle: angle, hachureGap: gap, fillWeight: weight, roughness: 2.6, bowing: 2 })));
  return `<g filter="url(#${id})" opacity="${opacity}">${strokes}</g>`;
}
const blob = (cx, cy, rx, ry, wobble = 0.18, points = 9, turn = 0) => {
  /* A soft closed shape for colour, deliberately not the same as the ink outline. */
  const pts = [];
  for (let i = 0; i < points; i += 1) {
    const a = turn + (i / points) * Math.PI * 2;
    const k = 1 + Math.sin(i * 2.7 + cx * 0.01) * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = `M${mid(pts.at(-1), pts[0]).join(' ')}`;
  pts.forEach((p, i) => { const m = mid(p, pts[(i + 1) % pts.length]); d += ` Q${p[0]} ${p[1]} ${m[0]} ${m[1]}`; });
  return `${d} Z`;
};
/* Isometric-ish projection for boxes and cylinders. */
const iso = (cx, cy, s = 1) => (x, y, z) => [cx + (x - y) * 0.866 * s, cy + (x + y) * 0.5 * s - z * s];
function box(P, x0, y0, z0, x1, y1, z1) {
  return {
    top: [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
    right: [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)],
    left: [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)]
  };
}
const polyD = pts => `M${pts.map(p => p.join(' ')).join(' L')} Z`;
const rot = (pts, cx, cy, deg) => {
  const a = deg * Math.PI / 180;
  return pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
};

/* ---------- covers ---------- */
function rbox(P, cx, cy, z0, L, D, h, deg = 0) {
  const a = deg * Math.PI / 180;
  const pt = (x, y, z) => P(cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a), z);
  const hx = L / 2;
  const hy = D / 2;
  return {
    top: [pt(-hx, -hy, z0 + h), pt(hx, -hy, z0 + h), pt(hx, hy, z0 + h), pt(-hx, hy, z0 + h)],
    right: [pt(hx, -hy, z0), pt(hx, hy, z0), pt(hx, hy, z0 + h), pt(hx, -hy, z0 + h)],
    left: [pt(-hx, hy, z0), pt(hx, hy, z0), pt(hx, hy, z0 + h), pt(-hx, hy, z0 + h)],
    pt
  };
}
const ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
const inset = (quad, k) => {
  const c = quad.reduce((m, p) => [m[0] + p[0] / quad.length, m[1] + p[1] / quad.length], [0, 0]);
  return quad.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
};
const OUT = 3;
const MID = 2.2;
const FINE = 1.3;

const covers = {
  /* Library data pipeline: three stacked books and a small database drum. */
  library() {
    const Q = iso(560, 430, 1);
    const b1 = rbox(Q, 0, 0, 0, 380, 250, 48, 0);
    const b2 = rbox(Q, -6, 4, 48, 340, 225, 40, 7);
    const b3 = rbox(Q, 6, -6, 88, 300, 200, 34, -6);
    /* Each book is painted with paper-coloured faces first, so it hides the edges of the book beneath it. */
    const face = pts => out(g.polygon(pts, opt({ stroke: 'none', fill: PAPER, fillStyle: 'solid', roughness: 0.4 })));
    const book = (b, pages = 'right') => [
      face(b.top), face(b.right), face(b.left),
      ink.poly(b.top, { strokeWidth: OUT }),
      ink.poly(b.right, { strokeWidth: MID }), ink.poly(b.left, { strokeWidth: MID }),
      hatch.poly(inset(b[pages], 0.9), -ang(b[pages][0], b[pages][1]), 4.2, 0.9, { roughness: 0.6 }),
      hatch.poly(b[pages === 'right' ? 'left' : 'right'], 62, 7, 1.15)
    ].join('');
    const colour = [
      wash(blob(560, 470, 330, 170, 0.16, 9, 0.3), P.sage, { opacity: 0.8 }),
      wash(blob(900, 520, 120, 130, 0.22, 8, 1), P.blue, { opacity: 0.75 }),
      wash(blob(470, 300, 90, 50, 0.3, 7, 2), P.ochre, { opacity: 0.6 })
    ];
    const cx = 905;
    const drum = [
      ink.ellipse(cx, 430, 170, 54, { strokeWidth: OUT }),
      ink.arc(cx, 495, 170, 54, 0, Math.PI, { strokeWidth: MID }),
      ink.arc(cx, 560, 170, 54, 0, Math.PI, { strokeWidth: OUT }),
      ink.line(cx - 85, 430, cx - 85, 560, { strokeWidth: OUT }), ink.line(cx + 85, 430, cx + 85, 560, { strokeWidth: OUT }),
      hatch.path(`M${cx + 20} 455 L${cx + 85} 432 L${cx + 85} 560 Q${cx + 60} 582 ${cx + 20} 586 Z`, 90, 6, 1.1)
    ];
    const ribbon = ink.path('M520 418 C 512 470, 532 500, 520 548 L 534 540 L 540 556 C 552 510, 530 470, 536 418', { strokeWidth: MID });
    const drumFace = face([[cx - 85, 430], [cx + 85, 430], [cx + 85, 560], [cx, 588], [cx - 85, 560]]) + out(g.ellipse(cx, 430, 170, 54, opt({ stroke: 'none', fill: PAPER, fillStyle: 'solid', roughness: 0.3 })));
    /* The washes go over the ink here (multiply), like colour laid on a finished drawing. */
    return book(b1) + book(b2, 'left') + book(b3) + ribbon + drumFace + drum.join('') + `<g style="mix-blend-mode:multiply">${colour.join('')}</g>`;
  },

  /* EV3 × Jetson: a small two-wheeled robot with a camera on a mast. */
  edge() {
    const Q = iso(560, 470, 1);
    const chassis = rbox(Q, 0, 0, 40, 260, 190, 34, 0);
    const brick = rbox(Q, -10, 0, 74, 200, 150, 110, 0);
    const cam = rbox(Q, 40, -30, 260, 70, 60, 46, 0);
    const mast = [Q(40, -30, 184), Q(40, -30, 260)];
    const wheel = (x) => {
      const c = Q(x, 100, 40);
      return `<g transform="rotate(-30 ${c[0]} ${c[1]})">${ink.ellipse(c[0], c[1], 64, 118, { strokeWidth: OUT })}${ink.ellipse(c[0], c[1], 22, 40, { strokeWidth: MID })}${hatch.ellipse(c[0] + 6, c[1] + 10, 50, 96, 10, 5.5, 1)}</g>`;
    };
    const screen = inset(brick.left, 0.62).map(([x, y]) => [x, y - 14]);
    const lens = Q(40, 1, 283);
    const colour = [
      pastel(polyD(brick.left), P.blue, { angle: -20, weight: 8 }),
      pastel(polyD(brick.top), P.slate, { angle: 35, weight: 7, opacity: 0.7 }),
      wash(blob(560, 560, 300, 90, 0.2, 9, 0.2), P.sand, { opacity: 0.8 }),
      pastel(blob(cam.top[0][0] + 20, cam.top[0][1] + 20, 40, 34), P.clay, { angle: 10, weight: 6, opacity: 0.75 })
    ];
    return colour.join('') + [
      ink.poly(chassis.top, { strokeWidth: MID }), ink.poly(chassis.right, { strokeWidth: MID }), ink.poly(chassis.left, { strokeWidth: MID }),
      hatch.poly(chassis.right, 70, 6, 1.1), hatch.poly(chassis.left, -20, 7, 1),
      ink.poly(brick.top, { strokeWidth: OUT }), ink.poly(brick.right, { strokeWidth: OUT }), ink.poly(brick.left, { strokeWidth: OUT }),
      hatch.poly(brick.right, 75, 7, 1.15),
      ink.poly(screen, { strokeWidth: MID }), hatch.poly(screen, 25, 4.5, 0.8),
      ink.poly(inset(brick.top, 0.35), { strokeWidth: FINE }),
      ink.line(...mast[0], ...mast[1], { strokeWidth: OUT }),
      ink.poly(cam.top, { strokeWidth: MID }), ink.poly(cam.right, { strokeWidth: MID }), ink.poly(cam.left, { strokeWidth: MID }),
      hatch.poly(cam.right, 70, 5, 1),
      ink.ellipse(lens[0], lens[1], 26, 30, { strokeWidth: MID }), ink.ellipse(lens[0], lens[1], 9, 11, { strokeWidth: FINE }),
      ink.curve([Q(70, -30, 270), Q(120, -40, 230), Q(90, -60, 190)], { strokeWidth: FINE }),
      ink.curve([Q(-60, -40, 184), Q(-80, -70, 232), Q(-50, -90, 250)], { strokeWidth: FINE }),
      ink.ellipse(...Q(-50, -90, 250), 10, 10, { strokeWidth: MID }),
      wheel(-70), wheel(80)
    ].join('');
  },

  /* SP Chinese Orchestra: an erhu and its bow. */
  spco() {
    /* Drawn at a smaller scale than the others, so its lines are heavier. */
    const OUT = 4.2;
    const MID = 3;
    const FINE = 1.8;
    const hexC = [575, 610];
    const r = 66;
    const hex = Array.from({ length: 6 }, (_, i) => [hexC[0] + r * Math.cos(Math.PI / 6 + i * Math.PI / 3) * 0.78, hexC[1] + r * Math.sin(Math.PI / 6 + i * Math.PI / 3)]);
    const back = hex.map(([x, y]) => [x + 86, y - 26]);
    const sideTop = [hex[4], hex[5], back[5], back[4]];
    const sideRight = [hex[5], hex[0], back[0], back[5]];
    const sideBottom = [hex[0], hex[1], back[1], back[0]];
    const colour = [
      wash(blob(610, 600, 200, 140, 0.18, 9, 0.4), P.ochre, { opacity: 0.85 }),
      wash(blob(470, 520, 140, 46, 0.25, 8, 0.1), P.clay, { opacity: 0.5 }),
      wash(blob(690, 190, 60, 70, 0.25, 7, 1), P.sage, { opacity: 0.6 })
    ];
    const neck = [[604, 92], [620, 92], [626, 590], [608, 590]];
    const lines = [
      ink.poly(neck, { strokeWidth: MID }),
      hatch.poly([[614, 100], [620, 100], [626, 585], [618, 585]], 80, 5, 1.3),
      ink.path('M611 94 C 606 58, 642 48, 645 74 C 647 92, 626 96, 624 84', { strokeWidth: MID }),
      ink.poly([[619, 152], [700, 146], [702, 160], [620, 166]], { strokeWidth: MID }), ink.ellipse(708, 153, 22, 32, { strokeWidth: MID }),
      ink.poly([[620, 218], [701, 212], [703, 226], [621, 232]], { strokeWidth: MID }), ink.ellipse(709, 219, 22, 32, { strokeWidth: MID }),
      hatch.ellipse(709, 219, 18, 26, 60, 4.5, 0.9), hatch.ellipse(708, 153, 18, 26, 60, 4.5, 0.9),
      ink.line(607, 159, 590, 160, { strokeWidth: MID }), ink.line(607, 225, 590, 226, { strokeWidth: MID }),
      ink.ellipse(611, 360, 36, 14, { strokeWidth: MID }),
      ink.line(606, 160, 572, 590, { strokeWidth: FINE, roughness: 0.4 }),
      ink.line(609, 226, 580, 590, { strokeWidth: FINE, roughness: 0.4 }),
      hatch.cross(hex, 8, 1.05, { roughness: 0.9 }),
      ink.poly(hex, { strokeWidth: OUT }),
      ink.poly(sideTop, { strokeWidth: MID }), ink.poly(sideRight, { strokeWidth: MID }), ink.poly(sideBottom, { strokeWidth: MID }),
      hatch.poly(sideRight, 78, 7, 1.5), hatch.poly(sideBottom, 70, 5, 1.6),
      ink.rect(566, 588, 16, 12, { strokeWidth: MID }),
      ink.poly([[560, 676], [640, 650], [650, 668], [570, 694]], { strokeWidth: MID }),
      hatch.poly([[560, 676], [640, 650], [650, 668], [570, 694]], -10, 5, 1)
    ];
    const bow = [
      ink.curve([[330, 470], [540, 520], [780, 600], [930, 660]], { strokeWidth: OUT }),
      ink.curve([[344, 486], [540, 534], [780, 612], [918, 668]], { strokeWidth: FINE, roughness: 0.5 }),
      ink.poly([[326, 462], [360, 466], [354, 500], [322, 494]], { strokeWidth: MID }),
      hatch.poly([[326, 462], [360, 466], [354, 500], [322, 494]], 30, 4, 1)
    ];
    return `<g transform="rotate(-27 600 420)">${colour.join('')}${lines.join('')}${bow.join('')}</g>`;
  },

  /* GoodFarm: a seedling in a clay pot, a few drops of water. */
  health() {
    const cx = 590;
    const top = 470;
    const bot = 680;
    const pot = `M${cx - 135} ${top} L${cx - 100} ${bot} Q${cx} ${bot + 34} ${cx + 100} ${bot} L${cx + 135} ${top} Z`;
    const leafL = 'M588 350 C 540 300, 470 296, 420 318 C 468 360, 540 372, 588 350 Z';
    const leafR = 'M598 300 C 640 236, 720 214, 786 226 C 750 282, 668 312, 598 300 Z';
    const colour = [
      pastel(pot, P.clay, { angle: -25, weight: 8, opacity: 0.85 }),
      pastel(leafL, P.green, { angle: 30, weight: 6 }),
      pastel(leafR, P.green, { angle: -15, weight: 6 }),
      wash(blob(600, 520, 290, 220, 0.16, 9, 0.6), P.sand, { opacity: 0.65 })
    ];
    const drop = (x, y, s = 1) => ink.path(`M${x} ${y} C ${x - 9 * s} ${y + 14 * s}, ${x - 11 * s} ${y + 24 * s}, ${x} ${y + 28 * s} C ${x + 11 * s} ${y + 24 * s}, ${x + 9 * s} ${y + 14 * s}, ${x} ${y} Z`, { strokeWidth: MID });
    return colour.join('') + [
      ink.path(pot, { strokeWidth: OUT }),
      ink.ellipse(cx, top, 270, 64, { strokeWidth: OUT }),
      ink.ellipse(cx, top + 4, 236, 46, { strokeWidth: FINE }),
      hatch.ellipse(cx, top + 6, 226, 40, 10, 5, 1.1, { fillStyle: 'cross-hatch' }),
      ink.line(cx - 128, top + 32, cx + 128, top + 32, { strokeWidth: MID, roughness: 1.6, bowing: 4 }),
      hatch.path(`M${cx + 40} ${top + 40} L${cx + 128} ${top + 34} L${cx + 100} ${bot} Q${cx + 70} ${bot + 22} ${cx + 30} ${bot + 26} Z`, 80, 6.5, 1.15),
      ink.curve([[592, 470], [586, 420], [594, 360], [598, 300]], { strokeWidth: OUT }),
      ink.path(leafL, { strokeWidth: MID }), ink.curve([[588, 350], [520, 334], [430, 320]], { strokeWidth: FINE }),
      ink.path(leafR, { strokeWidth: MID }), ink.curve([[598, 300], [680, 262], [780, 228]], { strokeWidth: FINE }),
      hatch.path('M588 350 C 540 352, 470 340, 426 320 C 500 336, 548 344, 588 350 Z', 0, 3.5, 0.9),
      drop(450, 150, 1), drop(500, 210, 0.8), drop(420, 240, 0.7)
    ].join('');
  },

  /* Flower classification: a loose bunch of tulips and a daisy. */
  flower() {
    const tulip = (x, y, tilt, colour) => {
      const d = `M${x - 46} ${y} C ${x - 54} ${y - 64}, ${x - 18} ${y - 92}, ${x} ${y - 56} C ${x + 18} ${y - 92}, ${x + 54} ${y - 64}, ${x + 46} ${y} C ${x + 34} ${y + 46}, ${x - 34} ${y + 46}, ${x - 46} ${y} Z`;
      return {
        colour: wash(blob(x + 6, y - 14, 70, 60, 0.2, 8, tilt), colour, { opacity: 0.82, scale: 34 }),
        ink: `<g transform="rotate(${tilt} ${x} ${y})">${ink.path(d, { strokeWidth: OUT })}${ink.curve([[x - 6, y + 34], [x - 4, y - 10], [x, y - 56]], { strokeWidth: FINE })}${hatch.path(`M${x + 10} ${y - 40} C ${x + 30} ${y - 70}, ${x + 50} ${y - 50}, ${x + 44} ${y} C ${x + 34} ${y + 36}, ${x + 14} ${y + 38}, ${x + 6} ${y + 34} Z`, 70, 5, 1)}</g>`
      };
    };
    const daisy = (x, y) => {
      let petals = '';
      for (let i = 0; i < 14; i += 1) {
        const a = (i / 14) * Math.PI * 2;
        const x1 = x + Math.cos(a) * 26;
        const y1 = y + Math.sin(a) * 22;
        const x2 = x + Math.cos(a) * 86;
        const y2 = y + Math.sin(a) * 70;
        const nx = -Math.sin(a) * 11;
        const ny = Math.cos(a) * 9;
        petals += ink.path(`M${x1} ${y1} Q${(x1 + x2) / 2 + nx} ${(y1 + y2) / 2 + ny} ${x2} ${y2} Q${(x1 + x2) / 2 - nx} ${(y1 + y2) / 2 - ny} ${x1} ${y1}`, { strokeWidth: MID });
      }
      return petals + ink.ellipse(x, y, 52, 44, { strokeWidth: OUT }) + hatch.ellipse(x, y, 48, 40, 0, 4, 1, { fillStyle: 'cross-hatch' });
    };
    const t1 = tulip(470, 290, -14, P.rose);
    const t2 = tulip(760, 250, 12, P.plum);
    const colour = [
      t1.colour, t2.colour,
      wash(blob(620, 330, 40, 36, 0.2, 7), P.ochre, { opacity: 0.85, scale: 24 }),
      wash(blob(600, 560, 150, 170, 0.22, 9, 0.5), P.sage, { opacity: 0.7 })
    ];
    const stems = [
      ink.curve([[478, 330], [520, 470], [575, 600], [590, 730]], { strokeWidth: MID }),
      ink.curve([[752, 290], [700, 450], [620, 600], [600, 730]], { strokeWidth: MID }),
      ink.curve([[620, 380], [612, 520], [596, 640], [595, 730]], { strokeWidth: MID }),
      ink.path('M560 600 C 470 560, 420 470, 430 420 C 480 470, 520 520, 568 560', { strokeWidth: MID }),
      hatch.path('M560 600 C 470 560, 420 470, 430 420 C 480 470, 520 520, 568 560 Z', 30, 5, 1),
      ink.path('M612 610 C 700 580, 760 500, 780 450 C 720 500, 670 540, 606 572', { strokeWidth: MID }),
      ink.line(560, 690, 640, 690, { strokeWidth: MID, roughness: 1.8 })
    ];
    return colour.join('') + stems.join('') + t1.ink + t2.ink + daisy(620, 330);
  },

  /* Salary distributions: a hand-drawn histogram under a magnifying glass. */
  statistics() {
    const base = 630;
    const heights = [50, 120, 210, 270, 250, 196, 140, 100, 70, 46, 30, 18];
    const bw = 52;
    const x0 = 290;
    let bars = '';
    const tops = [];
    heights.forEach((h, i) => {
      const x = x0 + i * bw;
      bars += ink.rect(x, base - h, bw - 6, h, { strokeWidth: MID });
      bars += hatch.poly([[x, base - h], [x + bw - 6, base - h], [x + bw - 6, base], [x, base]], i % 2 ? -50 : -40, 7.5, 1.05);
      tops.push([x + (bw - 6) / 2, base - h - 14]);
    });
    const glass = [
      ink.ellipse(800, 330, 210, 210, { strokeWidth: OUT + 0.6 }),
      ink.ellipse(800, 330, 182, 182, { strokeWidth: FINE }),
      ink.arc(800, 330, 150, 150, Math.PI * 1.1, Math.PI * 1.45, { strokeWidth: MID }),
      ink.poly([[868, 410], [890, 392], [990, 500], [966, 520]], { strokeWidth: OUT }),
      hatch.poly([[868, 410], [890, 392], [990, 500], [966, 520]], 45, 4.5, 1.1)
    ];
    const colour = [
      wash(blob(560, 540, 300, 130, 0.14, 9, 0.2), P.blue, { opacity: 0.75 }),
      wash(blob(800, 330, 96, 96, 0.08, 9), P.ochre, { opacity: 0.55, scale: 26 })
    ];
    return colour.join('') + bars +
      ink.line(250, base, 950, base, { strokeWidth: OUT }) +
      ink.curve(tops, { strokeWidth: MID, roughness: 0.8 }) +
      glass.join('');
  },

  /* Computing notes: an open spiral notebook and a pencil. */
  notes() {
    const L = [[250, 300], [585, 330], [585, 650], [240, 612]];
    const R = [[615, 330], [950, 300], [960, 612], [615, 650]];
    let rings = '';
    for (let y = 352; y < 640; y += 30) rings += ink.ellipse(600, y, 34, 14, { strokeWidth: MID });
    let lines = '';
    for (let i = 0; i < 7; i += 1) {
      const y = 372 + i * 34;
      const len = [250, 280, 200, 260, 150, 240, 190][i];
      const pts = [];
      for (let x = 288; x < 288 + len; x += 18) pts.push([x, y + i * 1.6 + Math.sin(x * 0.21 + i) * 4]);
      lines += ink.curve(pts, { strokeWidth: FINE, roughness: 1.4 });
    }
    const right = [
      ink.rect(660, 380, 92, 56, { strokeWidth: MID }), ink.rect(820, 372, 92, 56, { strokeWidth: MID }),
      ink.line(756, 406, 812, 402, { strokeWidth: MID }), ink.open([[800, 394], [814, 401], [801, 410]], { strokeWidth: MID }),
      ink.rect(742, 500, 92, 56, { strokeWidth: MID }), hatch.poly([[742, 500], [834, 500], [834, 556], [742, 556]], -40, 6, 1),
      ink.line(706, 440, 770, 496, { strokeWidth: MID }), ink.line(866, 432, 806, 496, { strokeWidth: MID })
    ];
    const pencil = [[700, 700], [1010, 470], [1032, 494], [722, 724]];
    const colour = [
      wash(blob(600, 500, 360, 190, 0.12, 9, 0.1), P.sand, { opacity: 0.7 }),
      pastel('M290 440 L 520 452 L 518 476 L 288 466 Z', P.ochre, { angle: 3, weight: 9, gap: 4.5, opacity: 0.9 }),
      pastel(polyD(pencil), P.blue, { angle: -36, weight: 6, opacity: 0.85 })
    ];
    return colour.join('') + [
      ink.poly(L, { strokeWidth: OUT }), ink.poly(R, { strokeWidth: OUT }),
      hatch.poly([[240, 612], [585, 650], [585, 668], [236, 628]], -5, 4, 1),
      ink.open([[236, 628], [585, 668], [615, 668], [964, 628]], { strokeWidth: MID }),
      rings, lines, right.join(''),
      ink.poly(pencil, { strokeWidth: MID }),
      ink.poly([[700, 700], [722, 724], [676, 734]], { strokeWidth: MID }),
      hatch.poly([[700, 700], [722, 724], [676, 734]], 30, 3.5, 1),
      ink.line(984, 490, 1006, 514, { strokeWidth: MID }),
      hatch.poly([[712, 716], [1022, 484], [1032, 494], [722, 724]], -36, 4, 0.9)
    ].join('');
  }
};

/* ---------- render ---------- */
async function render(ids, keepSvg) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await mkdir(new URL('assets/images/covers/', root), { recursive: true });
  if (keepSvg) await mkdir(new URL('.preview/covers/', root), { recursive: true });
  for (const id of ids) {
    seed = 1; defs = []; fid = 0;
    const body = covers[id]();
    /* Draw once on a large canvas to find the painted pixels, then scale the drawing to fill a 1060 × 710 box, centred.
     * (Measuring pixels, not getBBox, because Bézier control points inflate the geometric box.) */
    await page.setContent('<canvas></canvas>');
    const draw = (svg, w, h, measure) => page.evaluate(async ({ svg, w, h, measure }) => {
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      await img.decode();
      const canvas = document.querySelector('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0);
      if (!measure) return canvas.toDataURL('image/webp', 0.9);
      const { data } = ctx.getImageData(0, 0, w, h);
      let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
        if (data[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      return { x0, y0, x1, y1 };
    }, { svg, w, h, measure });
    const pad = 600;
    const probe = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}" width="${W + 2 * pad}" height="${H + 2 * pad}"><defs>${defs.join('')}</defs>${body}</svg>`;
    const m = await draw(probe, W + 2 * pad, H + 2 * pad, true);
    const box = { x: m.x0 - pad, y: m.y0 - pad, w: m.x1 - m.x0, h: m.y1 - m.y0 };
    const k = Math.min(1060 / box.w, 710 / box.h, 1.8);
    if (process.env.DEBUG_FIT) console.log(id, box, k);
    const tx = W / 2 - (box.x + box.w / 2) * k;
    const ty = H / 2 - (box.y + box.h / 2) * k;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs.join('')}</defs><g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(3)})">${body}</g></svg>`;
    if (keepSvg) await writeFile(new URL(`.preview/covers/${id}.svg`, root), svg);
    const data = await draw(svg, W, H, false);
    const file = new URL(`assets/images/covers/${id}.webp`, root);
    await writeFile(file, Buffer.from(data.split(',')[1], 'base64'));
    console.log(`covers/${id}.webp`);
  }
  await browser.close();
}

const args = process.argv.slice(2);
const keepSvg = args.includes('--svg');
const ids = args.filter(a => !a.startsWith('--'));
await render(ids.length ? ids : Object.keys(covers), keepSvg);
