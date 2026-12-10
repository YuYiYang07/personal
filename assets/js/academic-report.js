/* Full-page project report, laid out like a long-form post:
 * centred title and lead, a numbered contents column on the left, the reading column in the middle,
 * project facts on the right, and a sticky bar that names the section you are in.
 * academic.js decides when to open or close it (URL hash #/work/<id>) and which language to use. */
(() => {
  const UI = {
    back: ['All work', '全部作品'],
    close: ['Close report', '关闭报告'],
    contents: ['Contents', '目录'],
    jump: ['Jump to section', '跳到章节'],
    period: ['Period', '时间'],
    role: ['Role', '角色'],
    team: ['Team', '团队'],
    stack: ['Tools', '工具'],
    links: ['Links', '链接'],
    data: ['Data', '数据'],
    figure: ['Figure', '图'],
    source: ['Source', '来源'],
    sources: ['Sources', '资料来源'],
    reading: ['Further reading', '延伸阅读'],
    next: ['Next project', '下一个项目'],
    showData: ['View data', '查看数据'],
    hideData: ['Hide data', '收起数据'],
    download: ['Download data', '下载数据'],
    views: ['Chart views', '图表视图'],
    zoom: ['Open full size', '查看大图'],
    closeImage: ['Close image', '关闭图片']
  };
  const TINTS = { library: '#d4d8c4', edge: '#c8d4d2', spco: '#dcd2b8', health: '#d8bba9' };

  let root = null;
  let state = { id: null, locale: 'en', sections: [], frame: 0 };

  const t = (pair, locale = state.locale) => Array.isArray(pair) ? pair[locale === 'zh' ? 1 : 0] : (pair ?? '');
  const ui = key => t(UI[key]);
  const pad = n => String(n).padStart(2, '0');
  function el(name, className, content) {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (content !== undefined && content !== null) node.textContent = content;
    return node;
  }

  function ensureRoot() {
    if (root) return root;
    root = el('div', 'report');
    root.id = 'report';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'report-title');
    document.body.appendChild(root);
    root.addEventListener('scroll', () => {
      cancelAnimationFrame(state.frame);
      state.frame = requestAnimationFrame(trackScroll);
    }, { passive: true });
    root.addEventListener('click', onClick);
    return root;
  }

  /* ---------- Blocks ---------- */
  function caption(figure, number, text, source) {
    const cap = el('figcaption');
    if (number) cap.appendChild(el('span', 'r-fignum', `${ui('figure')} ${number}${state.locale === 'zh' ? ' ' : '. '}`));
    if (text) cap.appendChild(document.createTextNode(t(text)));
    if (source) cap.appendChild(el('span', 'r-source', `${ui('source')}${state.locale === 'zh' ? '：' : ': '}${source}`));
    figure.appendChild(cap);
  }
  function image(block, number) {
    const figure = el('figure', 'r-figure');
    if (block.narrow) figure.classList.add('is-narrow');
    if (block.screenshot) figure.classList.add('is-screenshot');
    const frame = el(block.zoom ? 'button' : 'div', 'r-frame');
    const img = el('img');
    img.src = block.src;
    img.alt = t(block.caption);
    img.loading = 'lazy';
    img.decoding = 'async';
    if (block.size) { img.width = block.size[0]; img.height = block.size[1]; }
    frame.appendChild(img);
    if (block.zoom) {
      frame.type = 'button';
      frame.dataset.zoom = block.src;
      frame.setAttribute('aria-label', `${ui('zoom')}: ${t(block.caption)}`);
      frame.appendChild(el('span', 'r-zoom-hint', `${ui('zoom')} ↗`));
    }
    figure.appendChild(frame);
    caption(figure, number, block.caption, block.source);
    return figure;
  }
  function renderBlock(block, counter) {
    switch (block.type) {
      case 'p': return el('p', 'r-p', t(block.text));
      case 'stats': {
        const row = el('div', 'r-stats');
        for (const item of block.items) {
          const cell = el('div', 'r-stat');
          const number = el('span', 'r-stat-n');
          cell.append(number, el('span', 'r-stat-label', t(item.label)));
          row.appendChild(cell);
          window.AcademicCharts?.countUp(number, item, root);
          if (!window.AcademicCharts) number.textContent = `${item.n}${item.suffix || ''}`;
        }
        return row;
      }
      case 'chart': {
        const figure = el('figure', 'r-figure r-chart');
        counter.n += 1;
        caption(figure, counter.n, block.caption, block.source);
        window.AcademicCharts?.create(figure, block, {
          locale: state.locale, root,
          labels: { showData: ui('showData'), hideData: ui('hideData'), download: ui('download'), views: ui('views') }
        });
        return figure;
      }
      case 'figure': counter.n += 1; return image(block, counter.n);
      case 'gallery': {
        const wrap = el('div', 'r-gallery');
        for (const figure of block.figures) { counter.n += 1; wrap.appendChild(image(figure, counter.n)); }
        return wrap;
      }
      case 'table': {
        const wrap = el('div', 'r-table');
        const table = el('table');
        const head = table.createTHead().insertRow();
        for (const h of t(block.headers)) { const th = el('th', '', h); th.scope = 'col'; head.appendChild(th); }
        const body = table.createTBody();
        for (const row of block.rows) {
          const tr = body.insertRow();
          t(row).forEach((cell, i) => {
            const node = i === 0 ? el('th', '', cell) : el('td', '', cell);
            if (i === 0) node.scope = 'row';
            tr.appendChild(node);
          });
        }
        wrap.appendChild(table);
        return wrap;
      }
      case 'code': {
        const figure = el('figure', 'r-code');
        const pre = el('pre');
        pre.appendChild(el('code', '', block.text));
        pre.tabIndex = 0;
        figure.appendChild(pre);
        if (block.source) figure.appendChild(el('figcaption', 'r-source', block.source));
        return figure;
      }
      default: return document.createComment(`unknown block ${block.type}`);
    }
  }

  /* ---------- Page ---------- */
  function metaList(project, report) {
    const dl = el('dl', 'r-meta-list');
    const add = (label, content) => {
      if (!content) return;
      const row = el('div');
      row.appendChild(el('dt', '', label));
      const dd = el('dd');
      if (typeof content === 'string') dd.textContent = content; else dd.appendChild(content);
      row.appendChild(dd);
      dl.appendChild(row);
    };
    add(ui('period'), project.period && t(project.period));
    add(ui('role'), project.role && t(project.role));
    add(ui('team'), project.team && t(project.team));
    if (project.stack?.length) {
      const list = el('ul', 'r-tags');
      for (const item of project.stack) list.appendChild(el('li', '', item));
      add(ui('stack'), list);
    }
    const linkList = (items, external) => {
      const list = el('ul', 'r-meta-links');
      for (const item of items) {
        const a = el('a', '', `${item.label} ${external ? '↗' : '↓'}`);
        a.href = item.href;
        if (external) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } else a.setAttribute('download', '');
        const li = el('li'); li.appendChild(a); list.appendChild(li);
      }
      return list;
    };
    if (project.links?.length) add(ui('links'), linkList(project.links.map(([en, zh, href]) => ({ label: t([en, zh]), href })), true));
    if (report.downloads?.length) add(ui('data'), linkList(report.downloads.map(d => ({ label: t(d.label), href: d.href })), false));
    return dl;
  }

  function build(id) {
    const project = window.ACADEMIC_PROJECTS?.[id];
    const report = window.ACADEMIC_REPORTS?.[id];
    if (!project || !report) return false;
    const order = window.ACADEMIC_PROJECT_ORDER || Object.keys(window.ACADEMIC_PROJECTS);
    const nextId = order[(order.indexOf(id) + 1) % order.length];
    const next = window.ACADEMIC_PROJECTS[nextId];
    const counter = { n: 0 };
    root.replaceChildren();
    root.lang = state.locale === 'zh' ? 'zh-Hans' : 'en';

    /* Sticky bar */
    const bar = el('div', 'r-bar');
    const barInner = el('div', 'r-bar-inner');
    const back = el('button', 'r-back');
    back.type = 'button';
    back.append(el('span', '', '← '), el('span', 'r-back-text', ui('back')));
    back.dataset.reportClose = '';
    const current = el('div', 'r-current');
    const currentButton = el('button', 'r-current-button');
    currentButton.type = 'button';
    currentButton.setAttribute('aria-expanded', 'false');
    currentButton.setAttribute('aria-controls', 'r-jump');
    currentButton.setAttribute('aria-label', ui('jump'));
    currentButton.append(el('span', 'r-current-num', '01'), el('span', 'r-current-title', t(report.sections[0].title)), el('span', 'r-chevron'));
    const jump = el('ol', 'r-jump');
    jump.id = 'r-jump';
    jump.hidden = true;
    current.append(currentButton, jump);
    const tools = el('div', 'r-tools');
    const lang = el('button', 'r-lang');
    lang.type = 'button';
    lang.dataset.languageToggle = '';
    lang.setAttribute('aria-label', state.locale === 'zh' ? 'Switch to English' : '切换到中文');
    lang.innerHTML = `<span lang="en" data-language="en"${state.locale === 'en' ? ' class="is-active"' : ''}>En</span><span aria-hidden="true">/</span><span lang="zh-Hans" data-language="zh"${state.locale === 'zh' ? ' class="is-active"' : ''}>中</span>`;
    const theme = el('button', 'r-theme');
    theme.type = 'button';
    theme.dataset.themeToggle = '';
    theme.innerHTML = '<svg class="theme-icon" viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 2.75a7.25 7.25 0 0 1 0 14.5z" fill="currentColor"/></svg>';
    const close = el('button', 'r-close');
    close.type = 'button';
    close.dataset.reportClose = '';
    close.setAttribute('aria-label', ui('close'));
    close.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    tools.append(lang, theme, close);
    barInner.append(back, current, tools);
    const progress = el('div', 'r-progress');
    progress.appendChild(el('span'));
    bar.append(barInner, progress);

    /* Head */
    const article = el('article', 'r-article');
    const head = el('header', 'r-head');
    const eyebrow = [t(project.category), project.period && t(project.period)].filter(Boolean).join(' · ');
    head.appendChild(el('p', 'r-eyebrow', eyebrow));
    const title = el('h1', 'r-title', t(project.title));
    title.id = 'report-title';
    title.tabIndex = -1;
    head.append(title, el('p', 'r-lead', t(report.lead)));
    article.appendChild(head);
    if (project.art) {
      const art = el('div', 'r-art');
      art.style.setProperty('--tint', TINTS[id] || '#dedcd2');
      const img = el('img');
      img.src = project.art; img.alt = ''; img.width = 600; img.height = 400;
      art.appendChild(img);
      article.appendChild(art);
    }

    /* Grid: contents · body · facts */
    const grid = el('div', 'r-grid');
    const toc = el('nav', 'r-toc');
    toc.setAttribute('aria-label', ui('contents'));
    toc.appendChild(el('p', 'r-label', ui('contents')));
    const tocList = el('ol');
    toc.appendChild(tocList);
    const body = el('div', 'r-body');
    state.sections = [];
    report.sections.forEach((section, i) => {
      const sectionId = `r-${id}-${i + 1}`;
      const node = el('section', 'r-section');
      node.id = sectionId;
      const h2 = el('h2', 'r-h2');
      h2.append(el('span', 'r-num', pad(i + 1)), document.createTextNode(t(section.title)));
      node.appendChild(h2);
      for (const block of section.blocks) node.appendChild(renderBlock(block, counter));
      body.appendChild(node);
      state.sections.push({ node, title: t(section.title) });
      for (const list of [tocList, jump]) {
        const li = el('li');
        const a = el('a');
        a.href = `#/work/${id}`;
        a.dataset.jump = sectionId;
        a.append(el('span', 'r-num', pad(i + 1)), el('span', '', t(section.title)));
        li.appendChild(a);
        list.appendChild(li);
      }
    });

    if (report.sources?.length || report.references?.length) {
      const end = el('section', 'r-end');
      if (report.sources?.length) {
        end.appendChild(el('h2', 'r-label', ui('sources')));
        const list = el('ul');
        for (const s of report.sources) list.appendChild(el('li', '', s));
        end.appendChild(list);
      }
      if (report.references?.length) {
        end.appendChild(el('h2', 'r-label', ui('reading')));
        const list = el('ul');
        for (const ref of report.references) {
          const a = el('a', '', `${t(ref.label)} ↗`);
          a.href = ref.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
          const li = el('li'); li.appendChild(a); list.appendChild(li);
        }
        end.appendChild(list);
      }
      body.appendChild(end);
    }

    const meta = el('aside', 'r-meta');
    meta.appendChild(metaList(project, report));
    grid.append(toc, body, meta);
    article.appendChild(grid);

    const foot = el('footer', 'r-next');
    const nextLink = el('a', 'r-next-link');
    nextLink.href = `#/work/${nextId}`;
    nextLink.dataset.nextReport = nextId;
    nextLink.append(el('span', 'r-label', ui('next')), el('span', 'r-next-title', `${t(next.title)} →`), el('span', 'r-next-summary', t(next.summary)));
    foot.appendChild(nextLink);
    article.appendChild(foot);

    const lightbox = el('div', 'r-lightbox');
    lightbox.hidden = true;
    const lightClose = el('button', 'r-close r-lightbox-close');
    lightClose.type = 'button';
    lightClose.dataset.lightboxClose = '';
    lightClose.setAttribute('aria-label', ui('closeImage'));
    lightClose.innerHTML = close.innerHTML;
    const lightScroll = el('div', 'r-lightbox-scroll');
    lightScroll.appendChild(el('img'));
    lightbox.append(lightClose, lightScroll);

    root.append(bar, article, lightbox);
    trackScroll();
    return true;
  }

  /* ---------- Behaviour ---------- */
  function trackScroll() {
    if (!root || root.hidden) return;
    const barHeight = root.querySelector('.r-bar')?.offsetHeight || 64;
    const limit = barHeight + 48;
    let active = 0;
    state.sections.forEach((s, i) => { if (s.node.getBoundingClientRect().top <= limit) active = i; });
    const title = root.querySelector('.r-title');
    const passed = title ? title.getBoundingClientRect().bottom < barHeight : false;
    root.classList.toggle('is-reading', passed);
    const num = root.querySelector('.r-current-num');
    const name = root.querySelector('.r-current-title');
    if (num && state.sections[active]) { num.textContent = pad(active + 1); name.textContent = state.sections[active].title; }
    root.querySelectorAll('.r-toc a, .r-jump a').forEach(a => {
      const on = a.dataset.jump === state.sections[active]?.node.id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    const max = root.scrollHeight - root.clientHeight;
    const bar = root.querySelector('.r-progress span');
    if (bar) bar.style.transform = `scaleX(${max > 0 ? root.scrollTop / max : 0})`;
  }

  function setJumpOpen(open) {
    const button = root.querySelector('.r-current-button');
    const list = root.querySelector('.r-jump');
    if (!button || !list) return;
    button.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
  }

  function scrollToSection(sectionId) {
    const target = root.querySelector(`#${CSS.escape(sectionId)}`);
    if (!target) return;
    const barHeight = root.querySelector('.r-bar')?.offsetHeight || 64;
    const top = target.getBoundingClientRect().top + root.scrollTop - barHeight - 16;
    root.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const heading = target.querySelector('h2');
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  }

  function openLightbox(src) {
    const box = root.querySelector('.r-lightbox');
    box.querySelector('img').src = src;
    box.hidden = false;
    box.querySelector('[data-lightbox-close]').focus();
  }
  function closeLightbox() {
    const box = root?.querySelector('.r-lightbox');
    if (!box || box.hidden) return false;
    box.hidden = true;
    return true;
  }

  function onClick(event) {
    const jumpLink = event.target.closest('[data-jump]');
    if (jumpLink) { event.preventDefault(); setJumpOpen(false); scrollToSection(jumpLink.dataset.jump); return; }
    if (event.target.closest('.r-current-button')) { setJumpOpen(root.querySelector('.r-jump').hidden); return; }
    if (!event.target.closest('.r-current')) setJumpOpen(false);
    const zoom = event.target.closest('[data-zoom]');
    if (zoom) { openLightbox(zoom.dataset.zoom); return; }
    if (event.target.closest('[data-lightbox-close]') || event.target.classList.contains('r-lightbox')) { closeLightbox(); return; }
    if (event.target.closest('[data-report-close]')) { event.preventDefault(); document.dispatchEvent(new CustomEvent('report:close-request')); return; }
    if (event.target.closest('[data-language-toggle]')) { document.dispatchEvent(new CustomEvent('report:toggle-language')); }
  }

  function keydown(event) {
    if (!root || root.hidden) return;
    if (event.key === 'Escape') {
      if (closeLightbox()) return;
      if (!root.querySelector('.r-jump')?.hidden) { setJumpOpen(false); root.querySelector('.r-current-button')?.focus(); return; }
      document.dispatchEvent(new CustomEvent('report:close-request'));
      return;
    }
    if (event.key === 'Tab') {
      /* Keep keyboard focus inside the report while it is open. */
      const focusable = [...root.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]')].filter(n => n.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  }
  document.addEventListener('keydown', keydown);

  window.AcademicReport = {
    open(id, locale) {
      ensureRoot();
      state.locale = locale;
      if (!build(id)) return false;
      state.id = id;
      root.hidden = false;
      root.scrollTop = 0;
      document.documentElement.classList.add('has-report');
      requestAnimationFrame(() => { root.classList.add('is-open'); root.querySelector('#report-title')?.focus({ preventScroll: true }); trackScroll(); });
      return true;
    },
    close() {
      if (!root || root.hidden) return;
      root.classList.remove('is-open', 'is-reading');
      root.hidden = true;
      root.replaceChildren();
      state.id = null;
      document.documentElement.classList.remove('has-report');
    },
    setLocale(locale) {
      if (!root || root.hidden || !state.id) { state.locale = locale; return; }
      const ratio = root.scrollTop / Math.max(1, root.scrollHeight - root.clientHeight);
      state.locale = locale;
      build(state.id);
      root.scrollTop = ratio * (root.scrollHeight - root.clientHeight);
      root.querySelector('[data-language-toggle]')?.focus({ preventScroll: true });
    },
    get openId() { return state.id; }
  };
})();
