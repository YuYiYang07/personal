/* Handwritten notes and pencil doodles, revealed once when they come into view.
 *   <span class="hand">so far</span>                text in Segoe Print (Patrick Hand fallback); written on left to right
 *   <span class="doodle" data-doodle="arm"></span>   a hand-drawn doodle, drawn stroke by stroke
 * Optional data-hand-delay (ms) holds a reveal back. Decorative doodles are aria-hidden.
 * Reduced motion shows everything finished. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doodles = window.ACADEMIC_HAND?.doodles || {};

  function drawDoodle(el) {
    const list = doodles[el.dataset.doodle];
    if (!list) return null;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', el.dataset.doodle === 'arrow' ? '0 0 170 90' : '0 0 200 150');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const paths = list.map(d => {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
      return path;
    });
    el.setAttribute('aria-hidden', 'true');
    el.replaceChildren(svg);
    return paths;
  }

  function strokeIn(paths, delay) {
    const lengths = paths.map(p => p.getTotalLength());
    const total = lengths.reduce((a, b) => a + b, 0) || 1;
    const duration = Math.min(2400, Math.max(900, total * 1.1));
    let at = delay;
    paths.forEach((path, i) => {
      const length = lengths[i] + 1;
      const share = Math.max(50, duration * (lengths[i] / total));
      path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
        { duration: share, delay: at, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' });
      at += share * 0.9;
    });
  }

  const items = [];
  for (const el of document.querySelectorAll('[data-doodle]')) {
    const paths = drawDoodle(el);
    if (paths) items.push({ el, paths });
  }
  for (const el of document.querySelectorAll('.hand')) {
    /* The ink is clipped on an inner span: a fully clipped target would never count as visible. */
    const ink = document.createElement('span');
    ink.className = 'hand-ink';
    ink.append(...el.childNodes);
    el.appendChild(ink);
    items.push({ el, text: true });
  }
  if (reduced || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  for (const item of items) {
    if (item.text) { item.el.classList.add('is-waiting'); continue; }
    for (const p of item.paths) { const l = p.getTotalLength() + 1; p.style.strokeDasharray = `${l}`; p.style.strokeDashoffset = `${l}`; }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const item = items.find(i => i.el === entry.target);
      if (!item) continue;
      const delay = Number(item.el.dataset.handDelay || 0);
      if (item.text) setTimeout(() => item.el.classList.replace('is-waiting', 'is-written'), delay);
      else strokeIn(item.paths, delay);
    }
  }, { threshold: 0.5, rootMargin: '0px 0px -6% 0px' });
  items.forEach(item => observer.observe(item.el));
})();
