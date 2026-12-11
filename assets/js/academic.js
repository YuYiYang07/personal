/* Academic page: language, light/dark theme, header and index, entrances, work preview, report route (#/work/<id>). */
(() => {
  const LANG_KEY = 'yyy-language';
  const THEME_KEY = 'yyy-theme';
  const TITLES = { en: 'Yu Yiyang — Academic', zh: 'Yu Yiyang — 学业' };
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let locale = 'en';
  let openedInApp = false;
  let returnFocus = null;

  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode: keep for this visit */ } };

  /* ---------- Language ---------- */
  /* Swap every bilingual node inside root (also used for the side sheet's cloned content). */
  function translate(root) {
    for (const node of root.querySelectorAll('[data-en][data-zh]')) node.textContent = node.dataset[locale];
    for (const node of root.querySelectorAll('[data-en-aria]')) node.setAttribute('aria-label', locale === 'zh' ? node.dataset.zhAria : node.dataset.enAria);
  }
  function applyLanguage(next) {
    locale = next === 'zh' ? 'zh' : 'en';
    html.lang = locale === 'zh' ? 'zh-Hans' : 'en';
    translate(document);
    for (const node of document.querySelectorAll('[data-en-aria]')) node.setAttribute('aria-label', locale === 'zh' ? node.dataset.zhAria : node.dataset.enAria);
    for (const node of document.querySelectorAll('[data-en-title]')) node.setAttribute('title', locale === 'zh' ? node.dataset.zhTitle : node.dataset.enTitle);
    for (const toggle of document.querySelectorAll('.site-header [data-language-toggle]')) {
      toggle.setAttribute('aria-label', locale === 'zh' ? 'Switch to English' : '切换到中文');
      for (const span of toggle.querySelectorAll('[data-language]')) span.classList.toggle('is-active', span.dataset.language === locale);
    }
    const reportId = window.AcademicReport?.openId;
    if (reportId) {
      window.AcademicReport.setLocale(locale);
      document.title = `${window.ACADEMIC_PROJECTS[reportId].title[locale === 'zh' ? 1 : 0]} — Yu Yiyang`;
    } else {
      document.title = TITLES[locale];
    }
    updateThemeLabels();
    if (sheet && !sheet.hidden) translate(sheetBody);
  }
  function toggleLanguage() {
    const next = locale === 'zh' ? 'en' : 'zh';
    write(LANG_KEY, next);
    applyLanguage(next);
  }

  /* ---------- Theme ---------- */
  const theme = () => (html.dataset.theme === 'dark' ? 'dark' : 'light');
  function updateThemeLabels() {
    const dark = theme() === 'dark';
    const label = locale === 'zh' ? (dark ? '切换到浅色' : '切换到深色') : (dark ? 'Switch to light theme' : 'Switch to dark theme');
    for (const button of document.querySelectorAll('[data-theme-toggle]')) {
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(dark));
    }
  }
  function setTheme(next) {
    html.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#121311' : '#f3f1ea');
    updateThemeLabels();
  }
  function toggleTheme(origin) {
    const next = theme() === 'dark' ? 'light' : 'dark';
    write(THEME_KEY, next);
    if (!document.startViewTransition || reduced.matches) { setTheme(next); return; }
    /* The new theme opens as a circle from the button that was pressed. */
    const box = origin?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : innerWidth - 40;
    const y = box ? box.top + box.height / 2 : 32;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(() => setTheme(next));
    transition.ready.then(() => {
      html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
    if (!read(THEME_KEY)) setTheme(event.matches ? 'dark' : 'light');
  });

  /* ---------- Header, menu, side index ---------- */
  const header = document.querySelector('.site-header');
  const menuButton = document.querySelector('.menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const index = document.querySelector('.chapter-index');
  const band = document.querySelector('.next');
  const hero = document.querySelector('.hero');
  const chapters = [...document.querySelectorAll('.chapter, .next')];
  const expPanel = document.querySelector('.exp-panel');
  function setMenu(open) {
    if (!menuButton || !mobileNav) return;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? (locale === 'zh' ? '关闭菜单' : 'Close menu') : (locale === 'zh' ? '打开菜单' : 'Open menu'));
    mobileNav.hidden = !open;
    html.classList.toggle('has-menu', open);
    if (open) header.classList.remove('is-hidden');
  }
  menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  mobileNav?.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  window.matchMedia('(min-width: 821px)').addEventListener('change', event => { if (event.matches) setMenu(false); });

  let lastY = window.scrollY;
  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const headerHeight = header.offsetHeight;
    if (!html.classList.contains('has-menu')) {
      if (y > lastY + 4 && y > headerHeight * 2) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y < headerHeight) header.classList.remove('is-hidden');
    }
    lastY = y;
    const bandTop = band ? band.getBoundingClientRect().top : Infinity;
    header.classList.toggle('on-band', bandTop <= headerHeight / 2);
    if (index) {
      index.classList.toggle('is-shown', hero.getBoundingClientRect().bottom < innerHeight * 0.45);
      index.classList.toggle('on-band', bandTop <= innerHeight / 2);
      /* Over the experience mosaic the index takes the page colour, so it stays readable on the panel. */
      const panelBox = expPanel?.getBoundingClientRect();
      index.classList.toggle('on-panel', Boolean(panelBox && panelBox.left < innerWidth - 40 && panelBox.top < innerHeight / 2 && panelBox.bottom > innerHeight / 2));
      let current = null;
      for (const chapter of chapters) if (chapter.getBoundingClientRect().top <= innerHeight * 0.45) current = chapter.id;
      for (const link of index.querySelectorAll('a')) {
        const on = link.dataset.chapter === current;
        link.classList.toggle('is-active', on);
        if (on) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
      }
    }
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  /* ---------- Entrances (content stays visible without JS or with reduced motion) ---------- */
  if (!reduced.matches && 'IntersectionObserver' in window) {
    html.classList.add('js-motion');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    document.querySelectorAll('[data-reveal], .mask').forEach(node => observer.observe(node));
    /* The experience panel slides in from the right, then its photo cells appear one after another. */
    const panel = document.querySelector('.exp-panel');
    if (panel) {
      const panelObserver = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        panelObserver.disconnect();
        panel.classList.add('is-in');
        const cells = panel.querySelectorAll('.exp-photo').length;
        setTimeout(() => panel.classList.add('is-done'), 700 + cells * 70 + 900);
      }, { threshold: 0.12 });
      panelObserver.observe(panel.closest('.chapter') || panel);
    }
    const start = () => requestAnimationFrame(() => html.classList.add('is-loaded'));
    (document.fonts?.ready || Promise.resolve()).then(start);
    setTimeout(start, 1200);
  }

  /* ---------- Experience: a photo and its job light up together ---------- */
  const expSection = document.querySelector('.chapter-exp');
  if (expSection) {
    const linked = [...expSection.querySelectorAll('[data-exp]')];
    const light = id => {
      for (const node of linked) {
        const on = id !== null && node.dataset.exp === id;
        node.classList.toggle('is-hl', on);
        node.classList.toggle('is-dim', id !== null && !on);
      }
    };
    expSection.addEventListener('pointerover', event => { const n = event.target.closest('[data-exp]'); if (n) light(n.dataset.exp); });
    expSection.addEventListener('pointerout', event => { if (!expSection.contains(event.relatedTarget) || !event.relatedTarget?.closest('[data-exp]')) light(null); });
    expSection.addEventListener('focusin', event => { const n = event.target.closest('[data-exp]'); if (n) light(n.dataset.exp); });
    expSection.addEventListener('focusout', () => light(null));
  }

  /* ---------- Footer drawer ---------- */
  const drawer = document.querySelector('.drawer');
  const drawerTab = drawer?.querySelector('.drawer-tab');
  const drawerPanel = drawer?.querySelector('.drawer-panel');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    drawerTab.setAttribute('aria-expanded', String(open));
    drawerPanel.inert = !open;
  }
  if (drawer) {
    setDrawer(false);
    drawerTab.addEventListener('click', () => setDrawer(!drawer.classList.contains('is-open')));
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && drawer.classList.contains('is-open') && !window.AcademicReport?.openId) { setDrawer(false); drawerTab.focus(); } });
    document.addEventListener('pointerdown', event => { if (drawer.classList.contains('is-open') && !drawer.contains(event.target)) setDrawer(false); });
  }

  /* ---------- Work: a preview that follows the pointer ---------- */
  const list = document.querySelector('.work-list');
  const preview = document.querySelector('.work-preview');
  if (list && preview) {
    const img = preview.querySelector('img');
    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let raf = 0;
    let active = false;
    const follow = () => {
      pos.x += (target.x - pos.x) * 0.16;
      pos.y += (target.y - pos.y) * 0.16;
      preview.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${active ? 1 : 0.92})`;
      raf = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.5 || active ? requestAnimationFrame(follow) : 0;
    };
    const place = event => {
      const w = preview.offsetWidth;
      const h = preview.offsetHeight;
      target.x = Math.min(innerWidth - w - 16, event.clientX + 28);
      target.y = Math.min(innerHeight - h - 16, Math.max(16, event.clientY - h / 2));
    };
    list.addEventListener('pointerover', event => {
      if (!finePointer.matches || reduced.matches) return;
      const row = event.target.closest('.work-row');
      if (!row) return;
      if (img.getAttribute('src') !== row.dataset.preview) img.src = row.dataset.preview;
      place(event);
      if (!active) { pos.x = target.x; pos.y = target.y; }
      active = true;
      preview.classList.add('is-on');
      if (!raf) raf = requestAnimationFrame(follow);
    });
    list.addEventListener('pointermove', event => { if (active) place(event); });
    list.addEventListener('pointerleave', () => { active = false; preview.classList.remove('is-on'); });
  }

  /* ---------- Report route ---------- */
  const shell = [header, document.getElementById('main'), mobileNav, index, drawer].filter(Boolean);

  /* ---------- Side sheet: details for activities and schools, from <template id="sheet-…"> ---------- */
  const sheet = document.getElementById('sheet');
  const sheetBody = sheet?.querySelector('.sheet-body');
  let sheetReturn = null;
  let sheetTimer = 0;
  function openSheet(key, trigger) {
    const source = document.getElementById(`sheet-${key}`);
    if (!sheet || !source) return;
    clearTimeout(sheetTimer);
    sheetBody.replaceChildren(source.content.cloneNode(true));
    translate(sheetBody);
    sheetReturn = trigger;
    sheet.hidden = false;
    html.classList.add('has-sheet');
    shell.forEach(node => { node.inert = true; });
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
    sheet.querySelector('.sheet-close').focus({ preventScroll: true });
  }
  function closeSheet(restore = true) {
    if (!sheet || sheet.hidden) return;
    sheet.classList.remove('is-open');
    html.classList.remove('has-sheet');
    shell.forEach(node => { node.inert = false; });
    sheetTimer = setTimeout(() => { sheet.hidden = true; sheetBody.replaceChildren(); }, reduced.matches ? 0 : 600);
    if (restore) sheetReturn?.focus({ preventScroll: true });
    sheetReturn = null;
  }
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && sheet && !sheet.hidden) { event.preventDefault(); closeSheet(); } });
  function routeId() {
    const match = location.hash.match(/^#\/work\/([a-z0-9-]+)$/);
    return match && window.ACADEMIC_REPORTS?.[match[1]] ? match[1] : null;
  }
  function showReport(id) {
    if (!window.AcademicReport || window.AcademicReport.openId === id) return;
    if (!window.AcademicReport.openId) returnFocus = document.activeElement;
    setMenu(false);
    setDrawer(false);
    preview?.classList.remove('is-on');
    if (!window.AcademicReport.open(id, locale)) return;
    shell.forEach(node => { node.inert = true; });
    updateThemeLabels();
    document.title = `${window.ACADEMIC_PROJECTS[id].title[locale === 'zh' ? 1 : 0]} — Yu Yiyang`;
  }
  function hideReport() {
    if (!window.AcademicReport?.openId) return;
    const id = window.AcademicReport.openId;
    window.AcademicReport.close();
    shell.forEach(node => { node.inert = false; });
    document.title = TITLES[locale];
    const target = returnFocus && document.contains(returnFocus) ? returnFocus : document.querySelector(`[data-project="${id}"]`);
    target?.focus({ preventScroll: false });
    returnFocus = null;
  }
  function syncRoute() {
    const id = routeId();
    if (id) showReport(id); else hideReport();
  }
  window.addEventListener('hashchange', () => { openedInApp = true; syncRoute(); });
  window.addEventListener('popstate', syncRoute);
  document.addEventListener('report:close-request', () => {
    if (openedInApp && history.state?.fromPage) { history.back(); return; }
    history.replaceState(null, '', `${location.pathname}${location.search}#work`);
    hideReport();
  });
  document.addEventListener('report:toggle-language', toggleLanguage);

  document.addEventListener('click', event => {
    const sheetTrigger = event.target.closest('[data-sheet]');
    if (sheetTrigger) { openSheet(sheetTrigger.dataset.sheet, sheetTrigger); return; }
    if (event.target.closest('[data-sheet-close]')) { closeSheet(); return; }
    if (sheet && sheet.contains(event.target) && event.target.closest('a[href^="#/work/"]')) closeSheet(false);
    const themeButton = event.target.closest('[data-theme-toggle]');
    if (themeButton) { toggleTheme(themeButton); return; }
    const link = event.target.closest('a[href^="#/work/"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    const id = link.getAttribute('href').slice('#/work/'.length);
    if (!window.ACADEMIC_REPORTS?.[id]) return;
    event.preventDefault();
    if (link.dataset.nextReport) history.replaceState(history.state, '', `#/work/${id}`);
    else { history.pushState({ fromPage: true }, '', `#/work/${id}`); openedInApp = true; }
    showReport(id);
  });

  /* ---------- Start ---------- */
  for (const toggle of document.querySelectorAll('.site-header [data-language-toggle]')) toggle.addEventListener('click', toggleLanguage);
  for (const node of document.querySelectorAll('[data-current-year]')) node.textContent = String(new Date().getFullYear());
  const stored = read(LANG_KEY);
  const browserPrefersChinese = (navigator.language || '').toLowerCase().startsWith('zh');
  applyLanguage(stored || (browserPrefersChinese ? 'zh' : 'en'));
  onScroll();
  syncRoute();
})();
