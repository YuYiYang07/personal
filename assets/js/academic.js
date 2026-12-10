/* Academic page: language, navigation, gentle reveals, and the report route (#/work/<id>). */
(() => {
  const STORAGE_KEY = 'yyy-language';
  const TITLES = { en: 'Yu Yiyang — Academic', zh: 'Yu Yiyang — 学业与作品' };
  const html = document.documentElement;
  let locale = 'en';
  let openedInApp = false;
  let returnFocus = null;

  /* ---------- Language ---------- */
  function readStoredLanguage() {
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
  }
  function storeLanguage(value) {
    try { localStorage.setItem(STORAGE_KEY, value); } catch { /* private mode: keep the choice for this visit only */ }
  }
  function applyLanguage(next) {
    locale = next === 'zh' ? 'zh' : 'en';
    html.lang = locale === 'zh' ? 'zh-Hans' : 'en';
    for (const node of document.querySelectorAll('[data-en][data-zh]')) node.textContent = node.dataset[locale];
    for (const node of document.querySelectorAll('[data-en-aria]')) node.setAttribute('aria-label', locale === 'zh' ? node.dataset.zhAria : node.dataset.enAria);
    for (const node of document.querySelectorAll('[data-en-title]')) node.setAttribute('title', locale === 'zh' ? node.dataset.zhTitle : node.dataset.enTitle);
    for (const toggle of document.querySelectorAll('.site-header [data-language-toggle], .mobile-nav [data-language-toggle]')) {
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
  }
  function toggleLanguage() {
    const next = locale === 'zh' ? 'en' : 'zh';
    storeLanguage(next);
    applyLanguage(next);
  }

  /* ---------- Header and mobile menu ---------- */
  const header = document.querySelector('.site-header');
  const menuButton = document.querySelector('.menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  function setMenu(open) {
    if (!menuButton || !mobileNav) return;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? (locale === 'zh' ? '关闭菜单' : 'Close menu') : (locale === 'zh' ? '打开菜单' : 'Open menu'));
    mobileNav.hidden = !open;
    html.classList.toggle('has-menu', open);
  }
  menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  mobileNav?.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  window.matchMedia('(min-width: 821px)').addEventListener('change', event => { if (event.matches) setMenu(false); });

  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal on scroll (content stays visible without JS or with reduced motion) ---------- */
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reveals = document.querySelectorAll('[data-reveal]');
  if (!reduced && 'IntersectionObserver' in window) {
    html.classList.add('can-reveal');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(node => observer.observe(node));
  }

  /* ---------- Report route ---------- */
  const shell = [header, document.getElementById('main'), document.querySelector('.site-footer'), mobileNav].filter(Boolean);
  function routeId() {
    const match = location.hash.match(/^#\/work\/([a-z0-9-]+)$/);
    return match && window.ACADEMIC_REPORTS?.[match[1]] ? match[1] : null;
  }
  function showReport(id) {
    if (!window.AcademicReport || window.AcademicReport.openId === id) return;
    if (!window.AcademicReport.openId) returnFocus = document.activeElement;
    setMenu(false);
    if (!window.AcademicReport.open(id, locale)) return;
    shell.forEach(node => { node.inert = true; });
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
  document.addEventListener('report:close-request', () => {
    if (openedInApp && history.state?.fromPage) { history.back(); return; }
    history.replaceState(null, '', `${location.pathname}${location.search}#work`);
    hideReport();
  });
  document.addEventListener('report:toggle-language', toggleLanguage);

  /* Links into a report push one history entry, so Back returns to the page. */
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#/work/"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    const id = link.getAttribute('href').slice('#/work/'.length);
    if (!window.ACADEMIC_REPORTS?.[id]) return;
    event.preventDefault();
    if (link.dataset.nextReport) {
      history.replaceState(history.state, '', `#/work/${id}`);
    } else {
      history.pushState({ fromPage: true }, '', `#/work/${id}`);
      openedInApp = true;
    }
    showReport(id);
  });
  window.addEventListener('popstate', syncRoute);

  /* ---------- Start ---------- */
  for (const toggle of document.querySelectorAll('.site-header [data-language-toggle], .mobile-nav [data-language-toggle]')) toggle.addEventListener('click', toggleLanguage);
  for (const node of document.querySelectorAll('[data-current-year]')) node.textContent = String(new Date().getFullYear());
  const stored = readStoredLanguage();
  const browserPrefersChinese = (navigator.language || '').toLowerCase().startsWith('zh');
  applyLanguage(stored || (browserPrefersChinese ? 'zh' : 'en'));
  syncRoute();
})();
