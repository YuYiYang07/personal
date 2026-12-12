/* Personal page: language, theme, menu and footer drawer; the reel (scrolling steps through the drawings),
 * the side view (drag the stack from right to left), the ages, the speed-up and loading the room. */
(() => {
  const R = window.PersonalReel, LIFE = window.PERSONAL_LIFE;
  const LANG_KEY = 'yyy-language', THEME_KEY = 'yyy-theme';
  const TITLES = { en: 'Yu Yiyang — Personal', zh: 'Yu Yiyang — 个人' };
  const ROOM_URL = new URL('personal-room.js', document.currentScript.src).href;
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
  let locale = 'en';
  const t = (en, zh) => (locale === 'zh' ? zh : en);
  let room = null;

  /* ---------- language ---------- */
  function applyLanguage(next) {
    locale = next === 'zh' ? 'zh' : 'en';
    html.lang = locale === 'zh' ? 'zh-Hans' : 'en';
    for (const n of $$('[data-en][data-zh]')) n.textContent = n.dataset[locale];
    for (const n of $$('[data-en-aria]')) n.setAttribute('aria-label', locale === 'zh' ? n.dataset.zhAria : n.dataset.enAria);
    for (const tg of $$('[data-language-toggle]')) {
      tg.setAttribute('aria-label', locale === 'zh' ? 'Switch to English' : '切换到中文');
      for (const s of $$('[data-language]', tg)) s.classList.toggle('is-active', s.dataset.language === locale);
    }
    document.title = TITLES[locale];
    updateThemeLabels();
    shownGroup = -1;
    if (cur >= 0) { updatePanel(); updateCaption(); }
    room?.setLocale(locale);
  }
  function toggleLanguage() { const n = locale === 'zh' ? 'en' : 'zh'; write(LANG_KEY, n); applyLanguage(n); }

  /* ---------- theme (the circle reveal used across the site) ---------- */
  const theme = () => (html.dataset.theme === 'dark' ? 'dark' : 'light');
  function updateThemeLabels() {
    const dark = theme() === 'dark';
    for (const b of $$('[data-theme-toggle]')) { b.setAttribute('aria-label', t(dark ? 'Switch to light theme' : 'Switch to dark theme', dark ? '切换到浅色' : '切换到深色')); b.setAttribute('aria-pressed', String(dark)); }
  }
  function setTheme(n) { html.dataset.theme = n; $('meta[name="theme-color"]')?.setAttribute('content', n === 'dark' ? '#121311' : '#f3f1ea'); updateThemeLabels(); }
  function toggleTheme(origin) {
    const n = theme() === 'dark' ? 'light' : 'dark';
    write(THEME_KEY, n);
    if (!document.startViewTransition || reduced.matches) { setTheme(n); return; }
    const b = origin.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => setTheme(n)).ready.then(() => {
      html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { if (!read(THEME_KEY)) setTheme(e.matches ? 'dark' : 'light'); });

  /* ---------- menu and footer drawer ---------- */
  const menuButton = $('.menu-toggle'), mobileNav = $('#mobile-nav');
  function setMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? t('Close menu', '关闭菜单') : t('Open menu', '打开菜单'));
    mobileNav.hidden = !open;
    html.classList.toggle('has-menu', open);
  }
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  window.matchMedia('(min-width: 821px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  const drawer = $('.drawer'), drawerTab = $('.drawer-tab'), drawerPanel = $('.drawer-panel');
  function setDrawer(open) { drawer.classList.toggle('is-open', open); drawerTab.setAttribute('aria-expanded', String(open)); drawerPanel.inert = !open; }
  setDrawer(false);
  drawerTab.addEventListener('click', () => setDrawer(!drawer.classList.contains('is-open')));
  document.addEventListener('pointerdown', e => { if (drawer.classList.contains('is-open') && !drawer.contains(e.target)) setDrawer(false); });

  /* ---------- the reel ---------- */
  const reelEl = $('.reel'), stage = $('.reel-stage'), scene = $('.stack-scene'), stackEl = $('.stack');
  const braceCv = $('.reel-brace'), panel = $('.age-panel'), caption = $('.reel-caption'), tunnelCv = $('.tunnel'), live = $('[data-reel-live]');
  const N = R.count;
  /* each age starts at a frame ([shot, frame within it]) and runs until the next age starts */
  const shotStart = {};
  for (const s of R.shots) shotStart[s.id] = s.start;
  const starts = LIFE.ages.map(g => clamp((shotStart[g.start[0]] ?? 0) + (g.start[1] || 0), 0, N - 1));
  const groupIdx = [];
  for (let i = 0, gi = 0; i < N; i++) { while (gi + 1 < starts.length && i >= starts[gi + 1]) gi++; groupIdx[i] = gi; }
  const groupOf = i => groupIdx[i] ?? 0;
  const groupEnd = LIFE.ages.map((_, gi) => (gi + 1 < starts.length ? starts[gi + 1] : N) - 1);

  /* one sheet per drawing, each a little out of line, as a hand-stacked pile is */
  let seed = 9;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const leaves = [];
  for (let i = 0; i < N; i++) {
    const el = document.createElement('div');
    el.className = 'leaf';
    const cv = document.createElement('canvas');
    cv.width = 240; cv.height = 160;
    el.append(cv);
    stackEl.append(el);
    leaves.push({ el, cv, drawn: false, jx: (rnd() - 0.5) * 7, jy: (rnd() - 0.5) * 5, jr: (rnd() - 0.5) * 1.1 });
  }
  const front = document.createElement('canvas');
  front.className = 'front';
  front.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  const half = document.createElement('canvas');

  let cur = -1, reveal = 0, revealTarget = 0, accel = 0, shownGroup = -1;
  let stepPx = 60, accelPx = 800, fullTimer = 0, rafRender = 0, rafReveal = 0;

  function sizeFront() {
    const w = stackEl.clientWidth || 800, k = Math.min(1.5, window.devicePixelRatio || 1);
    front.width = Math.round(w * k); front.height = Math.round(w * k / 1.5);
    half.width = Math.round(front.width / 2); half.height = Math.round(front.height / 2);
  }
  /* While frames change quickly the front sheet is drawn at half size; once scrolling stops, at full size. */
  function renderFront(full) {
    const ctx = front.getContext('2d');
    if (full) R.draw(ctx, cur, front.width / R.width);
    else { R.draw(half.getContext('2d'), cur, half.width / R.width); ctx.drawImage(half, 0, 0, front.width, front.height); }
  }
  function scheduleRender() {
    if (!rafRender) rafRender = requestAnimationFrame(() => { rafRender = 0; renderFront(false); });
    clearTimeout(fullTimer);
    fullTimer = setTimeout(() => renderFront(true), 140);
  }
  /* thumbnails for the sheets behind, drawn a few at a time once the stack is opened */
  let thumbBusy = false;
  function drawThumbs() {
    if (thumbBusy) return;
    thumbBusy = true;
    const step = () => {
      let done = 0;
      const lim = Math.min(16, (cur < 0 ? 0 : groupEnd[groupOf(cur)] - cur) + 8);
      for (let d = 1; d < lim && done < 3; d++) {
        const L = leaves[cur + d];
        if (L && !L.drawn) { R.draw(L.cv.getContext('2d'), cur + d, L.cv.width / R.width); L.drawn = true; done++; }
      }
      if (done) requestAnimationFrame(step); else thumbBusy = false;
    };
    requestAnimationFrame(step);
  }

  const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function layout() {
    const r = ease(reveal);
    const narrow = innerWidth < 700;
    const gap = lerp(1.25, narrow ? 26 : 44, r);
    const setLen = cur < 0 ? 0 : Math.min(8, groupEnd[groupOf(cur)] - cur + 1);
    stackEl.style.transform = narrow
      ? `translate(-50%,-50%) translate3d(${lerp(0, -22, r)}vw, ${lerp(0, -23, r)}vh, ${lerp(0, -260, r)}px) rotateX(${lerp(3, 1, r)}deg) rotateY(${lerp(-7, -56, r)}deg)`
      : `translate(-50%,-50%) translate3d(${lerp(0, -31, r)}vw, ${lerp(0, -1, r)}vh, ${lerp(0, -300, r)}px) rotateX(${lerp(3, 1, r)}deg) rotateY(${lerp(-7, -55, r)}deg)`;
    for (let i = 0; i < N; i++) {
      const L = leaves[i], d = i - cur;
      /* sheets already shown are gone; opened, the ones past the set's tail are not needed either */
      const off = d < 0 || (r > 0.98 && d > setLen + 3);
      if (off) { if (!L.el.hidden) L.el.hidden = true; continue; }
      if (L.el.hidden) L.el.hidden = false;
      const j = 1 - r * 0.75;
      L.el.style.transform = `translate3d(${L.jx * j}px,${L.jy * j}px,${-d * gap}px) rotate(${L.jr * j}deg)`;
      const inSet = d < setLen;
      L.el.style.setProperty('--dim', String(r * (inSet ? 0 : Math.min(0.5, 0.2 + (d - setLen) * 0.05))));
      /* opened, the row stops a few sheets after the set, so the words have room */
      L.el.style.opacity = String(1 - r * smooth((d - setLen + 1) / 3));
      L.el.classList.toggle('is-front', d === 0);
      L.el.classList.toggle('is-set', r > 0.5 && inSet);
    }
    stage.classList.toggle('is-revealed', reveal > 0.5);
    panel.inert = reveal <= 0.5;
    drawBrace();
  }

  /* ---------- the brace and the ages ---------- */
  /* graphite grain in the page's ink colour (dark on light paper, light on the dark stage) */
  const grains = {};
  function pencilPattern(g) {
    const key = theme();
    if (!grains[key]) {
      const rgb = key === 'dark' ? [236, 231, 220] : [40, 37, 33];
      const cv = document.createElement('canvas'); cv.width = cv.height = 64;
      const gg = cv.getContext('2d'), img = gg.createImageData(64, 64);
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random(); img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = v < 0.2 ? 40 : 150 + v * 105; }
      gg.putImageData(img, 0, 0);
      grains[key] = cv;
    }
    return g.createPattern(grains[key], 'repeat');
  }
  /* A curly brace from a to b, its point toward `side` (a unit normal), drawn twice like a pencil line. */
  function brace(g, a, b, side, depth) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = side[0], ny = side[1];
    const P = (s, n) => [a[0] + ux * s + nx * n, a[1] + uy * s + ny * n];
    const w = depth, r = Math.min(w * 0.9, L * 0.12);
    const pts = [];
    const quad = (p0, c, p1) => { for (let k = 0; k <= 10; k++) { const tt = k / 10, m = 1 - tt; pts.push([m * m * p0[0] + 2 * m * tt * c[0] + tt * tt * p1[0], m * m * p0[1] + 2 * m * tt * c[1] + tt * tt * p1[1]]); } };
    quad(P(0, 0), P(0, w / 2), P(r, w / 2));
    pts.push(P(L / 2 - r, w / 2));
    quad(P(L / 2 - r, w / 2), P(L / 2, w / 2), P(L / 2, w));
    quad(P(L / 2, w), P(L / 2, w / 2), P(L / 2 + r, w / 2));
    pts.push(P(L - r, w / 2));
    quad(P(L - r, w / 2), P(L, w / 2), P(L, 0));
    g.strokeStyle = pencilPattern(g);
    g.fillStyle = 'transparent';
    for (let pass = 0; pass < 2; pass++) {
      g.beginPath();
      pts.forEach(([x, y], i) => { const jx = Math.sin(i * 0.7 + pass * 3) * 0.9, jy = Math.cos(i * 0.5 + pass * 2) * 0.9; i ? g.lineTo(x + jx, y + jy) : g.moveTo(x + jx, y + jy); });
      g.lineWidth = pass ? 1 : 1.8; g.globalAlpha = pass ? 0.5 : 0.95; g.lineCap = 'round'; g.lineJoin = 'round';
      g.stroke();
    }
    g.globalAlpha = 1;
    return P(L / 2, w);
  }
  function drawBrace() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = stage.clientWidth, H = stage.clientHeight;
    if (braceCv.width !== Math.round(W * dpr)) { braceCv.width = Math.round(W * dpr); braceCv.height = Math.round(H * dpr); }
    const g = braceCv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, braceCv.width, braceCv.height);
    if (reveal < 0.6 || cur < 0) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalAlpha = smooth((reveal - 0.6) / 0.3);
    const setLen = Math.min(8, groupEnd[groupOf(cur)] - cur + 1);
    const sr = stage.getBoundingClientRect();
    const A = leaves[cur].el.getBoundingClientRect(), B = leaves[cur + setLen - 1].el.getBoundingClientRect();
    /* the brace leans along the row: from the top of the set's first sheet to the bottom of its last,
     * just past their far edges, with its point toward the words */
    const x0 = B.right - sr.left + 24, top = [x0 - 18, B.top - sr.top - 6], bot = [x0 + 10, B.bottom - sr.top + 6];
    g.save();
    const nrm = [bot[1] - top[1], -(bot[0] - top[0])], nl = Math.hypot(nrm[0], nrm[1]);
    const tip = brace(g, top, bot, [nrm[0] / nl, nrm[1] / nl], 26);
    g.restore();
    /* the words start just after the brace's point */
    if (innerWidth >= 700) { panel.style.left = `${Math.round(tip[0] + 60)}px`; panel.style.right = 'auto'; panel.style.top = `${Math.round(tip[1])}px`; }
  }
  function updatePanel() {
    const gi = groupOf(cur);
    if (gi === shownGroup) return;
    const first = shownGroup === -1;
    shownGroup = gi;
    const g = LIFE.ages[gi], k = locale === 'zh' ? 1 : 0;
    const fill = () => {
      $('.age-years', panel).textContent = g.year;
      $('.age-en', panel).textContent = String(g.age);
      const zh = $('.age-zh', panel);
      zh.textContent = g.zhAge;
      const sui = document.createElement('span'); sui.className = 'sui'; sui.textContent = '歲'; zh.append(sui);
      $('.age-title', panel).textContent = g.title[k];
      $('.age-text', panel).textContent = g.text[k];
      /* an optional button under the text, e.g. a year's summary */
      const more = $('.age-more', panel);
      more.replaceChildren();
      if (g.link) {
        const b = document.createElement(g.link.href ? 'a' : 'button');
        b.className = 'age-link';
        b.textContent = g.link.label;
        if (g.link.href) b.href = g.link.href;
        else { b.type = 'button'; b.setAttribute('aria-disabled', 'true'); const soon = document.createElement('span'); soon.className = 'age-link-soon'; soon.textContent = t('soon', '即将上线'); b.append(soon); }
        more.append(b);
      }
      panel.classList.remove('is-changing');
    };
    if (first || reduced.matches) fill();
    else { panel.classList.add('is-changing'); setTimeout(fill, 160); }
    live.textContent = `${t('Age', '年龄')} ${g.age}. ${g.title[k]}`;
  }
  function updateCaption() {
    const g = LIFE.ages[groupOf(cur)];
    caption.textContent = `${t('Frame', '帧')} ${String(cur + 1).padStart(3, '0')} / ${N} · ${t('age', '年龄')} ${g.age}`;
  }
  function setFrame(f) {
    cur = f;
    leaves[f].el.append(front);
    scheduleRender();
    layout();
    updatePanel();
    updateCaption();
    if (reveal > 0) drawThumbs();
    if (f > 2) quiet();
    if (f > N * 0.55) loadRoom();
  }

  /* the hints go once the reel is under way; the end state is set directly so it cannot get stuck */
  let isQuiet = false;
  function quiet() {
    if (isQuiet) return;
    isQuiet = true;
    reelEl.classList.add('is-quiet');
    const h = $('.reel-hint');
    if (!reduced.matches && h.animate) h.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease' });
    h.style.opacity = '0';
  }

  /* ---------- scrolling ---------- */
  function measure() {
    stepPx = clamp(innerHeight * 0.075, 44, 70);
    accelPx = innerHeight * 1.6;
    reelEl.style.height = `${Math.round(N * stepPx + innerHeight + accelPx)}px`;
    sizeFront();
    if (cur >= 0) { renderFront(true); layout(); }
  }
  const header = $('.site-header'), roomEl = $('.room');
  function onScroll() {
    /* over the dark room the header turns light */
    header.classList.toggle('on-band', roomEl.getBoundingClientRect().top <= header.offsetHeight / 2);
    const y = window.scrollY - reelEl.offsetTop;
    const f = clamp(Math.floor(y / stepPx), 0, N - 1);
    if (f !== cur) setFrame(f);
    const a = clamp((y - N * stepPx) / accelPx, 0, 1);
    if (a !== accel || a > 0) { accel = a; drawTunnel(); }
  }

  /* ---------- the side view: drag right to left ---------- */
  let drag = null;
  /* timed, so it takes the same 0.65 s on any screen, however many frames it gets */
  function animateReveal() {
    if (rafReveal) cancelAnimationFrame(rafReveal);
    const from = reveal, to = revealTarget, t0 = performance.now(), dur = reduced.matches ? 0 : 650 * Math.abs(to - from) + 1;
    const step = now => {
      const u = Math.min(1, (now - t0) / dur);
      reveal = from + (to - from) * (1 - Math.pow(1 - u, 3));
      layout();
      rafReveal = u < 1 ? requestAnimationFrame(step) : 0;
    };
    rafReveal = requestAnimationFrame(step);
  }
  function openSide(open) { revealTarget = open ? 1 : 0; if (open) drawThumbs(); animateReveal(); $('[data-reveal-toggle]').setAttribute('aria-pressed', String(open)); }
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button, a')) return;
    drag = { x: e.clientX, y: e.clientY, r0: reveal, id: e.pointerId, on: false, dx: 0 };
  });
  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = drag.x - e.clientX, dy = Math.abs(e.clientY - drag.y);
    if (!drag.on && Math.abs(dx) > 8 && Math.abs(dx) > dy * 1.2) { drag.on = true; stage.classList.add('is-dragging'); try { stage.setPointerCapture(e.pointerId); } catch { /* gone */ } drawThumbs(); }
    if (!drag.on) return;
    drag.dx = dx;
    reveal = revealTarget = clamp(drag.r0 + dx / (innerWidth * 0.38), 0, 1);
    layout();
  });
  const endDrag = () => {
    if (!drag) return;
    if (drag.on) { stage.classList.remove('is-dragging'); openSide(drag.dx > 0 ? reveal > 0.25 : reveal > 0.75); quiet(); }
    drag = null;
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  $('[data-reveal-toggle]').addEventListener('click', () => openSide(revealTarget < 0.5));

  /* ---------- the speed-up: through the frames toward a light ---------- */
  function drawTunnel() {
    const a = accel;
    scene.style.opacity = String(1 - smooth(a / 0.22));
    braceCv.style.opacity = panel.style.opacity = a > 0 ? String(1 - smooth(a / 0.15)) : '';
    tunnelCv.style.opacity = a > 0 ? '1' : '0';
    if (a <= 0) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1), W = stage.clientWidth, H = stage.clientHeight;
    if (tunnelCv.width !== Math.round(W * dpr)) { tunnelCv.width = Math.round(W * dpr); tunnelCv.height = Math.round(H * dpr); }
    const g = tunnelCv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dark = smooth(a / 0.55);
    const st = getComputedStyle(stage).backgroundColor;
    g.fillStyle = st; g.globalAlpha = 1; g.fillRect(0, 0, W, H);
    g.fillStyle = '#050505'; g.globalAlpha = dark; g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    /* paper frames rushing past, faster and faster */
    const travel = a * a * 9;
    const n = 30;
    for (let k = 0; k < n; k++) {
      const z = ((k / n - travel) % 1 + 1) % 1 + 0.02;
      const s = 0.18 / z;
      const w = W * 0.62 * s, h = w / 1.5;
      if (w > W * 3) continue;
      g.globalAlpha = Math.min(1, (1 - z) * 1.4) * (0.35 + 0.65 * (1 - dark * 0.4)) * (1 - smooth((a - 0.8) / 0.2));
      g.strokeStyle = '#efe3c8'; g.lineWidth = Math.max(0.5, 2.2 * s);
      g.strokeRect(cx - w / 2, cy - h / 2, w, h);
      if (s > 0.6) { g.fillStyle = '#f0e7d3'; g.globalAlpha *= 0.06; g.fillRect(cx - w / 2, cy - h / 2, w, h); }
    }
    /* streaks */
    g.globalAlpha = 0.25 * smooth(a / 0.4) * (1 - smooth((a - 0.85) / 0.15));
    g.strokeStyle = '#efe3c8'; g.lineWidth = 1;
    for (let k = 0; k < 48; k++) {
      const ang = k / 48 * Math.PI * 2 + k * 0.37, r0 = 40 + ((k * 97) % 160) + travel * 140 % 200, r1 = r0 + 40 + a * 260;
      g.beginPath(); g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); g.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1); g.stroke();
    }
    /* the room's light, waiting at the end */
    const l = smooth((a - 0.6) / 0.4);
    if (l > 0) {
      const gr = g.createRadialGradient(cx, cy + H * 0.12, 0, cx, cy + H * 0.12, H * 0.45);
      gr.addColorStop(0, `rgba(255,236,205,${0.5 * l})`); gr.addColorStop(1, 'rgba(255,236,205,0)');
      g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    g.globalAlpha = 1;
    if (a > 0.5) loadRoom();
  }

  /* ---------- the room ---------- */
  let roomLoading = false;
  function loadRoom() {
    if (roomLoading) return;
    roomLoading = true;
    import(ROOM_URL).then(m => {
      room = m.mountRoom({ el: $('.room-stage'), gifts: LIFE.gifts, locale });
    }).catch(err => { console.warn('room', err); $('.room-hint').textContent = t('The room could not load here.', '这里加载不了房间。'); });
  }

  /* ---------- wiring ---------- */
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (drawer.classList.contains('is-open')) { setDrawer(false); drawerTab.focus(); }
    else if (html.classList.contains('has-menu')) { setMenu(false); menuButton.focus(); }
    else if (revealTarget > 0) openSide(false);
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-theme-toggle]'); if (b) toggleTheme(b); });
  for (const tg of $$('[data-language-toggle]')) tg.addEventListener('click', toggleLanguage);
  new MutationObserver(() => { if (reveal > 0.5) drawBrace(); }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });

  let ticking = false;
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } }, { passive: true });
  window.addEventListener('resize', () => { measure(); onScroll(); });

  const saved = read(LANG_KEY);
  applyLanguage(saved === 'zh' || saved === 'en' ? saved : ((navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en'));
  measure();
  onScroll();
  if (cur < 0) setFrame(0);
  renderFront(true);
})();
