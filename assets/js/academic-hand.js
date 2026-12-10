/* Handwritten notes and line doodles, drawn stroke by stroke when they come into view.
 *   <span class="hand" data-hand="so far"></span>      single-stroke handwriting (EMS Felix)
 *   <span class="doodle" data-doodle="boat"></span>    a hand-drawn doodle
 * Optional data-hand-delay (ms) holds the drawing back, e.g. until the hero has settled.
 * Decorative only: every element is aria-hidden. Reduced motion shows the finished drawing. */
(() => {
  const data = window.ACADEMIC_HAND;
  if (!data) return;
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { font, doodles } = data;

  function svgFor(viewBox) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    return svg;
  }
  function stroke(d, parent, transform) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    if (transform) path.setAttribute('transform', transform);
    parent.appendChild(path);
    return path;
  }

  /* Each glyph is split into its separate pen strokes so they can be drawn in writing order. */
  function writeText(text) {
    let x = 0;
    const strokes = [];
    for (const ch of text) {
      const [advance, d] = font.glyphs[ch] || [font.fallback, ''];
      if (d) for (const part of d.split(/(?=M)/)) strokes.push({ d: part.trim(), x });
      x += advance;
    }
    const pad = 60;
    const svg = svgFor(`${-pad} ${-pad} ${x + pad * 2} ${font.ascent + font.descent + pad * 2}`);
    const group = document.createElementNS(NS, 'g');
    svg.appendChild(group);
    const paths = strokes.map(s => stroke(s.d, group, `translate(${s.x} ${font.ascent}) scale(1 -1)`));
    return { svg, paths };
  }
  function drawDoodle(name) {
    const list = doodles[name];
    if (!list) return null;
    const svg = svgFor(name === 'arrow' ? '0 0 170 90' : '0 0 200 150');
    return { svg, paths: list.map(d => stroke(d, svg)) };
  }

  function animate(paths, delay = 0) {
    const lengths = paths.map(p => p.getTotalLength());
    const total = lengths.reduce((a, b) => a + b, 0) || 1;
    const duration = Math.min(2200, Math.max(700, total * 0.9));
    let at = delay;
    paths.forEach((path, i) => {
      const length = lengths[i] + 1;
      const share = Math.max(40, duration * (lengths[i] / total));
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = `${length}`;
      path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
        { duration: share, delay: at, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' });
      at += share * 0.92;
    });
  }

  const items = [];
  for (const el of document.querySelectorAll('[data-hand], [data-doodle]')) {
    const made = el.dataset.hand !== undefined ? writeText(el.dataset.hand) : drawDoodle(el.dataset.doodle);
    if (!made) continue;
    el.setAttribute('aria-hidden', 'true');
    el.replaceChildren(made.svg);
    items.push({ el, paths: made.paths });
  }
  if (reduced || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  /* Hide until seen, then draw once. */
  for (const item of items) for (const p of item.paths) { const l = p.getTotalLength() + 1; p.style.strokeDasharray = `${l}`; p.style.strokeDashoffset = `${l}`; }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const item = items.find(i => i.el === entry.target);
      observer.unobserve(entry.target);
      if (item) animate(item.paths, Number(item.el.dataset.handDelay || 0));
    }
  }, { threshold: 0.5, rootMargin: '0px 0px -6% 0px' });
  items.forEach(item => observer.observe(item.el));
})();
