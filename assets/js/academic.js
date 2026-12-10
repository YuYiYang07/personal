/* Progressive enhancement: the academic content remains readable without JS or WebGL. */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const languageButton = $('[data-language-toggle]');
  const menuButton = $('.menu-toggle');
  const mobileNav = $('#mobile-nav');
  const drawer = $('.footer-drawer');
  const drawerHandle = $('.drawer-handle');
  const drawerContent = $('#drawer-content');
  const backdrop = $('.drawer-backdrop');
  const dialog = $('#project-dialog');
  let language = 'en';
  let drawerOpen = false;
  let mobileOpen = false;
  let activeProject = null;

  const projects = window.ACADEMIC_PROJECTS;

  function readPreference() {
    try { return localStorage.getItem('yyy-language') === 'zh' ? 'zh' : 'en'; }
    catch { return 'en'; }
  }

  function setLanguage(next, persist = true) {
    language = next === 'zh' ? 'zh' : 'en';
    document.documentElement.lang = language === 'zh' ? 'zh-Hans' : 'en';
    $$('[data-en][data-zh]').forEach(element => {
      element.textContent = element.dataset[language].replace(/\\n/g, '\n');
    });
    $$('[data-en-aria]').forEach(element => {
      element.setAttribute('aria-label', element.getAttribute(`data-${language}-aria`));
    });
    $$('[data-en-title]').forEach(element => {
      element.title = element.getAttribute(`data-${language}-title`);
    });
    $$('[data-language]').forEach(element => element.classList.toggle('is-active', element.dataset.language === language));
    languageButton.setAttribute('aria-label', language === 'en' ? 'Switch to Chinese' : 'Switch to English');
    updateMenuLabel();
    document.title = language === 'zh' ? '学业与实践 — Yu Yiyang' : 'Academic & Work — Yu Yiyang';
    if (persist) {
      try { localStorage.setItem('yyy-language', language); } catch { /* Private / restricted storage still allows an in-page switch. */ }
    }
    if (activeProject) renderProject(activeProject);
    requestAnimationFrame(() => window.ScrollTrigger?.refresh());
  }

  function updateMenuLabel() {
    menuButton.setAttribute('aria-label', language === 'zh' ? (mobileOpen ? '关闭菜单' : '打开菜单') : (mobileOpen ? 'Close menu' : 'Open menu'));
  }

  function updateScrollLock() {
    document.body.classList.toggle('has-overlay', drawerOpen || mobileOpen || dialog.open);
  }

  function setMobileMenu(open, returnFocus = false) {
    mobileOpen = open;
    mobileNav.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    updateMenuLabel();
    updateScrollLock();
    if (returnFocus) menuButton.focus({ preventScroll: true });
  }

  function setDrawer(open, returnFocus = true) {
    if (open) setMobileMenu(false);
    drawerOpen = open;
    drawer.classList.toggle('is-open', open);
    drawerHandle.setAttribute('aria-expanded', String(open));
    drawerContent.inert = !open;
    drawerContent.setAttribute('aria-hidden', String(!open));
    backdrop.hidden = !open;
    $('#main').inert = open;
    $('.site-header').inert = open;
    updateScrollLock();
    if (open) requestAnimationFrame(() => $('.drawer-email').focus({ preventScroll: true }));
    else if (returnFocus) drawerHandle.focus({ preventScroll: true });
  }

  function renderProject(id) {
    const project = projects[id];
    if (!project) return;
    const locale = language === 'zh' ? 1 : 0;
    $('#dialog-title').textContent = project.title[locale];
    const story = $('#dialog-story');
    const report = window.ACADEMIC_REPORTS?.[id];
    if (report && window.renderAcademicReport) {
      window.renderAcademicReport(story, report, locale, id);
    } else {
      story.replaceChildren(...project.story[locale].map(paragraph => {
        const text = document.createElement('p');
        text.textContent = paragraph;
        return text;
      }));
    }
    const links = $('#dialog-links');
    links.replaceChildren(...project.links.map(link => {
      const anchor = document.createElement('a');
      anchor.href = link[2];
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.className = 'text-link';
      anchor.textContent = link[locale];
      return anchor;
    }));
    (report?.downloads || []).forEach(download => {
      const anchor = document.createElement('a');
      anchor.href = download.href;
      anchor.download = '';
      anchor.className = 'text-link';
      anchor.textContent = download.label[locale];
      links.append(anchor);
    });
  }

  languageButton.addEventListener('click', () => setLanguage(language === 'en' ? 'zh' : 'en'));
  menuButton.addEventListener('click', () => setMobileMenu(!mobileOpen));
  $$('a', mobileNav).forEach(link => link.addEventListener('click', () => setMobileMenu(false)));
  window.matchMedia('(min-width: 761px)').addEventListener('change', event => {
    if (event.matches && mobileOpen) setMobileMenu(false);
  });
  drawerHandle.addEventListener('click', () => setDrawer(!drawerOpen));
  backdrop.addEventListener('click', () => setDrawer(false));
  $$('[data-open-drawer]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    setDrawer(true);
  }));
  $$('a', drawerContent).forEach(link => link.addEventListener('click', () => setDrawer(false, false)));

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (drawerOpen) setDrawer(false);
      if (mobileOpen) setMobileMenu(false, true);
    }
    if (drawerOpen && event.key === 'Tab') {
      const focusable = $$('button, a[href]', drawer);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  $$('[data-project]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.project;
    if (!projects[id]) return;
    activeProject = id;
    renderProject(id);
    dialog.showModal();
    dialog.scrollTop = 0;
    updateScrollLock();
    $('.dialog-close').focus({ preventScroll: true });
  }));
  $('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => { activeProject = null; updateScrollLock(); });
  let refreshFrame = 0;
  function refreshLayout() {
    cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => window.ScrollTrigger?.refresh());
  }
  $$('details').forEach(detail => detail.addEventListener('toggle', refreshLayout));
  // Smooth only explicit navigation. Layout refreshes must read the real scroll position.
  $$('a[href^="#"]:not([data-open-drawer])').forEach(link => link.addEventListener('click', event => {
    const target = $(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    const offset = $('.chapter-bar').offsetHeight + 30;
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }));

  $$('[data-current-year]').forEach(element => { element.textContent = new Date().getFullYear(); });
  setLanguage(readPreference(), false);

  // Native scroll is retained. The chapter indicator also works without GSAP.
  const chapterLinks = $$('.chapter-nav a');
  const chapters = chapterLinks.map(link => $(link.getAttribute('href')));
  let chapterFrame = 0;
  function updateChapter() {
    chapterFrame = 0;
    let current = -1;
    chapters.forEach((chapter, index) => { if (chapter.getBoundingClientRect().top < window.innerHeight * .42) current = index; });
    chapterLinks.forEach((link, index) => {
      link.classList.toggle('is-active', index === current);
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', () => { if (!chapterFrame) chapterFrame = requestAnimationFrame(updateChapter); }, { passive: true });
  updateChapter();

  function setupAnimations() {
    const { gsap, ScrollTrigger, MotionPathPlugin } = window;
    if (!gsap || !ScrollTrigger || !MotionPathPlugin) return;
    gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
    const media = gsap.matchMedia();

    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.hero-reveal', { y: 22, opacity: 0, duration: 1.05, stagger: .085, ease: 'power3.out', clearProps: 'transform,opacity' });
      gsap.from('.hero-art', { opacity: 0, y: 15, duration: 1.5, delay: .1, ease: 'power2.out', clearProps: 'transform,opacity' });
      $$('[data-reveal]').forEach(element => gsap.from(element, {
        y: 25, opacity: 0, duration: .85, ease: 'power2.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: element, start: 'top 94%', once: true }
      }));
    });

    media.add('(min-width: 1024px) and (min-height: 740px) and (prefers-reduced-motion: no-preference)', () => {
      const section = $('#projects');
      const viewport = $('.project-window');
      const stage = $('.project-stage');
      const track = $('.project-track');
      const cards = $$('[data-project-card]');
      const route = $('#project-path');
      const phases = [.145, .365, .59, .825];
      section.classList.add('has-motion');
      const travel = () => Math.max(1200, 2600 - window.innerWidth + 250);
      const sizeStage = () => { stage.style.height = `${viewport.offsetHeight + travel()}px`; };
      sizeStage();
      const motionPath = (start, end = start) => ({ path: route, align: route, alignOrigin: [.5, .5], autoRotate: false, start, end });
      cards.forEach((card, index) => gsap.set(card, { motionPath: motionPath(phases[index]) }));

      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          id: 'projects-gallery', trigger: stage, start: 'top 64px', end: () => `+=${travel()}`,
          scrub: .5, invalidateOnRefresh: true, onRefreshInit: sizeStage
        }
      });
      timeline.to(track, { x: () => -Math.max(0, 2600 - window.innerWidth + 70), duration: 1 }, 0);
      cards.forEach((card, index) => timeline.to(card, { motionPath: motionPath(phases[index], phases[index] + .016), duration: 1 }, 0));
      timeline.fromTo('.gallery-progress > span', { scaleX: .08 }, { scaleX: 1, duration: 1 }, 0);

      // Tabbing to a card brings it into view, including cards outside the current crop.
      const focusHandlers = cards.map((card, index) => {
        const handler = () => {
          const rect = card.getBoundingClientRect();
          if (rect.left < 0 || rect.right > window.innerWidth) {
            const trigger = timeline.scrollTrigger;
            window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * index / (cards.length - 1), behavior: 'instant' });
          }
        };
        card.addEventListener('focusin', handler);
        return handler;
      });
      return () => {
        section.classList.remove('has-motion');
        stage.style.removeProperty('height');
        cards.forEach((card, index) => card.removeEventListener('focusin', focusHandlers[index]));
      };
    });

    document.fonts.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
    const contentSize = new ResizeObserver(refreshLayout);
    contentSize.observe($('#experience'));
    contentSize.observe($('#education'));
  }

  setupAnimations();

  // Local modules require HTTP. file:// keeps the watercolor image as a fallback.
  if (location.protocol !== 'file:') {
    import('./academic-scene.js').then(module => module.mountAcademicScene($('#hero-canvas'), reducedMotion))
      .catch(() => { $('#hero-canvas').dataset.renderer = 'fallback'; });
    import('./academic-go.js').then(module => module.mountGoScene($('#go-canvas'), reducedMotion))
      .catch(() => { $('#go-canvas').dataset.renderer = 'fallback'; });
  }
})();
