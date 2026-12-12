/* another_me · Dear Yu (Yu我对话): write a letter, get a letter back.
 * Language and theme (shared with Academic), the typed greeting, the sheets that rise to half the
 * screen and open to the full page on scroll, the inbox, the letter editor and the send animation.
 * Letters live in memory only: a refresh or a closed tab clears them. There is no account and no server. */
(() => {
  /* Lines typed in the middle of the page, in order, then from the top again. */
  const LINES = ['Hi', 'Im yuyiyang', 'nice to meet u. u_<)/', 'wan tell me anything?', 'Or..anything for me?', 'When is last time we met?', 'Anything I MISSED?'];

  /* For now every letter gets this reply, in the letter's language. When the model is ready, make
   * getReply() call it (it may return a Promise) and return the same shape. */
  const FIXED_REPLY = {
    en: {
      greeting: 'Dear you,',
      paragraphs: [
        'Your letter arrived, and I read every line. Thank you for writing to me.',
        'I should be honest: this reply was written before your letter came. The part of me that reads letters and writes back is still learning, so for now every letter gets this same note. When it is ready, your next letter will get an answer of its own, right here in this inbox.',
        'Until then, write whenever you like.'
      ],
      closing: 'Yours,',
      sign: 'Yu'
    },
    zh: {
      greeting: '见字如面。',
      paragraphs: [
        '你的信到了，我一行一行读完了。谢谢你写信给我。',
        '先说实话：这封回信是在你的信寄到之前就写好的。会读信、会回信的那个我还在学习，所以现在每一封信收到的都是同样的这几句话。等它准备好了，你的下一封信会收到只属于它的回信，就在这个收件箱里。',
        '在那之前，想写就写吧。'
      ],
      closing: '展信舒颜，',
      sign: 'Yu'
    }
  };
  const getReply = letter => FIXED_REPLY[letter.lang];

  const LANG_KEY = 'yyy-language';
  const THEME_KEY = 'yyy-theme';
  const TITLES = { en: 'Dear Yu — Yu Yiyang', zh: 'Yu我对话 — Yu Yiyang' };
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = window.matchMedia('(pointer: coarse)');
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };
  let locale = 'en';
  const t = (en, zh) => (locale === 'zh' ? zh : en);

  /* ---------- Session state (memory only) ---------- */
  const letters = [];
  let seq = 0;
  let openLetterId = null;
  let sending = false;

  /* ---------- Language ---------- */
  function applyLanguage(next) {
    locale = next === 'zh' ? 'zh' : 'en';
    html.lang = locale === 'zh' ? 'zh-Hans' : 'en';
    for (const node of $$('[data-en][data-zh]')) node.textContent = node.dataset[locale];
    for (const node of $$('[data-en-aria]')) node.setAttribute('aria-label', locale === 'zh' ? node.dataset.zhAria : node.dataset.enAria);
    for (const node of $$('[data-en-placeholder]')) node.dataset.placeholder = locale === 'zh' ? node.dataset.zhPlaceholder : node.dataset.enPlaceholder;
    for (const toggle of $$('[data-language-toggle]')) {
      toggle.setAttribute('aria-label', locale === 'zh' ? 'Switch to English' : '切换到中文');
      for (const span of $$('[data-language]', toggle)) span.classList.toggle('is-active', span.dataset.language === locale);
    }
    document.title = TITLES[locale];
    updateThemeLabels();
    renderInbox();
    renderDraftMeta();
    if (openLetterId !== null) renderLetter(openLetterId);
    syncSheets();
  }
  function toggleLanguage() {
    const next = locale === 'zh' ? 'en' : 'zh';
    write(LANG_KEY, next);
    applyLanguage(next);
  }

  /* ---------- Theme (same circle reveal as Academic) ---------- */
  const theme = () => (html.dataset.theme === 'dark' ? 'dark' : 'light');
  function updateThemeLabels() {
    const dark = theme() === 'dark';
    for (const button of $$('[data-theme-toggle]')) {
      button.setAttribute('aria-label', t(dark ? 'Switch to light theme' : 'Switch to dark theme', dark ? '切换到浅色' : '切换到深色'));
      button.setAttribute('aria-pressed', String(dark));
    }
  }
  function setTheme(next) {
    html.dataset.theme = next;
    $('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#121311' : '#f3f1ea');
    updateThemeLabels();
  }
  function toggleTheme(origin) {
    const next = theme() === 'dark' ? 'light' : 'dark';
    write(THEME_KEY, next);
    if (!document.startViewTransition || reduced.matches) { setTheme(next); return; }
    const box = origin.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => setTheme(next)).ready.then(() => {
      html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => { if (!read(THEME_KEY)) setTheme(event.matches ? 'dark' : 'light'); });

  /* ---------- Menu (phones) ---------- */
  const header = $('.site-header');
  const menuButton = $('.menu-toggle');
  const mobileNav = $('#mobile-nav');
  function setMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? t('Close menu', '关闭菜单') : t('Open menu', '打开菜单'));
    mobileNav.hidden = !open;
    html.classList.toggle('has-menu', open);
  }
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  window.matchMedia('(min-width: 821px)').addEventListener('change', event => { if (event.matches) setMenu(false); });

  /* ---------- Typed greeting with a block cursor ---------- */
  const typer = $('.typer');
  const typerText = $('.typer-text');
  async function typeLoop() {
    let i = 0;
    for (;;) {
      const chars = Array.from(LINES[i]);
      if (reduced.matches) {
        typerText.textContent = LINES[i];
        await sleep(2800);
      } else {
        typer.classList.add('is-typing');
        for (let n = 1; n <= chars.length; n++) {
          typerText.textContent = chars.slice(0, n).join('');
          await sleep(65 + Math.random() * 85 + (/[，。？！,.?!]/.test(chars[n - 1]) ? 140 : 0));
        }
        typer.classList.remove('is-typing');
        await sleep(1800);
        typer.classList.add('is-typing');
        for (let n = chars.length - 1; n >= 0; n--) {
          typerText.textContent = chars.slice(0, n).join('');
          await sleep(26);
        }
        typer.classList.remove('is-typing');
        await sleep(450);
      }
      i = (i + 1) % LINES.length;
    }
  }

  /* ---------- Sheets: closed → half → full ---------- */
  const stage = $('.stage');
  const sheets = { inbox: $('#inbox'), letter: $('#letter'), draft: $('#draft') };
  const stack = [];
  const returnFocus = {};
  const top = () => stack[stack.length - 1];
  let wheelLock = 0, wheelAcc = 0, lastInnerScroll = 0;

  function syncSheets() {
    const name = top();
    const state = name ? sheets[name].dataset.state : '';
    html.dataset.sheet = state;
    for (const [key, el] of Object.entries(sheets)) {
      el.classList.toggle('is-under', stack.includes(key) && key !== name);
      const grip = $('[data-grip]', el);
      grip.setAttribute('aria-label', el.dataset.state === 'full' ? t('Back to half height', '收回一半') : t('Open to full page', '展开到整页'));
    }
    for (const button of $$('.stage [data-open]')) button.setAttribute('aria-expanded', String(stack.includes(button.dataset.open)));
    /* Once a sheet fills the screen, what is behind it leaves the tab order. */
    const full = state === 'full';
    stage.inert = full;
    header.inert = full;
  }

  function setState(name, state) {
    sheets[name].dataset.state = state;
    if (name === 'draft' && !formatBar.hidden) { formatBar.hidden = true; setTimeout(placeFormatBar, 800); }
    if (state === 'half') $('.sheet-scroll', sheets[name]).scrollTop = 0;
    syncSheets();
  }

  function openSheet(name, trigger) {
    const el = sheets[name];
    if (name !== 'letter') {
      for (const other of ['inbox', 'draft']) if (other !== name && stack.includes(other)) closeSheet(other, { focus: false });
    }
    if (!stack.includes(name)) stack.push(name);
    returnFocus[name] = trigger || document.activeElement;
    el.hidden = false;
    el.getBoundingClientRect(); // start the rise from below
    el.dataset.state = 'half';
    $('.sheet-scroll', el).scrollTop = 0;
    syncSheets();
    /* On phones focusing the editor would raise the keyboard (and open the sheet fully), so focus stays on Close. */
    const target = name === 'draft' ? (coarse.matches ? $('[data-close]', el) : draftTitle.textContent.trim() ? draftBody : draftTitle)
      : name === 'letter' ? $('[data-close]', el) : $('.sheet-title', el);
    if (name === 'inbox') $('.sheet-title', el).tabIndex = -1;
    setTimeout(() => { if (el.dataset.state !== 'closed') { target.focus({ preventScroll: true }); if (target.isContentEditable) placeCaretAtEnd(target); } }, 80);
  }

  function closeSheet(name, { focus = true, drawer = false } = {}) {
    const el = sheets[name];
    if (!stack.includes(name)) return;
    if (name === 'inbox' && stack.includes('letter')) closeSheet('letter', { focus: false });
    stack.splice(stack.indexOf(name), 1);
    el.classList.toggle('is-drawer', drawer);
    el.dataset.state = 'closed';
    if (name === 'letter') openLetterId = null;
    if (name === 'draft') formatBar.hidden = true;
    syncSheets();
    const done = () => { if (el.dataset.state === 'closed') { el.hidden = true; el.classList.remove('is-drawer', 'is-sending'); } };
    el.addEventListener('transitionend', function end(event) { if (event.target === el) { el.removeEventListener('transitionend', end); done(); } });
    setTimeout(done, drawer ? 1200 : 900);
    if (focus) {
      const back = returnFocus[name];
      if (back && document.contains(back) && !back.closest('[inert]')) back.focus({ preventScroll: true });
    }
  }

  for (const [name, el] of Object.entries(sheets)) {
    const scroller = $('.sheet-scroll', el);
    scroller.addEventListener('scroll', () => { lastInnerScroll = performance.now(); }, { passive: true });
    $('[data-grip]', el).addEventListener('click', () => setState(name, el.dataset.state === 'full' ? 'half' : 'full'));
    for (const button of $$('[data-close]', el)) button.addEventListener('click', () => closeSheet(name));

    /* Touch: drag up to open fully, drag down at the top to go back to half, drag a half sheet down to close. */
    let y0 = 0, scroll0 = 0, done = false;
    el.addEventListener('touchstart', event => { y0 = event.touches[0].clientY; scroll0 = scroller.scrollTop; done = false; }, { passive: true });
    el.addEventListener('touchmove', event => {
      if (top() !== name || done) return;
      const dy = event.touches[0].clientY - y0;
      if (el.dataset.state === 'half') {
        if (event.cancelable && !event.target.closest('[contenteditable="true"], [contenteditable="plaintext-only"]')) event.preventDefault();
        /* The rest of this drag must not scroll the letter that just opened. */
        if (dy < -28) { done = true; el.classList.add('is-held'); setState(name, 'full'); }
        else if (dy > 110) { done = true; closeSheet(name); }
      } else if (scroll0 <= 0 && scroller.scrollTop <= 0 && dy > 90) {
        done = true; setState(name, 'half');
      }
    }, { passive: false });
    const release = () => el.classList.remove('is-held');
    el.addEventListener('touchend', release);
    el.addEventListener('touchcancel', release);
  }

  /* Wheel: scrolling down on a half sheet opens it to the full page; scrolling up at the top of a
   * full sheet brings it back to half. A short lock stops trackpad momentum from doing both. */
  window.addEventListener('wheel', event => {
    const name = top();
    if (!name || event.ctrlKey) return;
    const el = sheets[name];
    const scroller = $('.sheet-scroll', el);
    const now = performance.now();
    if (el.dataset.state === 'half') {
      event.preventDefault();
      if (now < wheelLock) return;
      if (event.deltaY > 0) {
        wheelAcc = Math.max(0, wheelAcc) + event.deltaY;
        if (wheelAcc > 18) { wheelAcc = 0; wheelLock = now + 750; setState(name, 'full'); }
      } else wheelAcc = 0;
    } else if (el.dataset.state === 'full') {
      if (now < wheelLock) return;
      if (event.deltaY < 0 && scroller.scrollTop <= 0 && now - lastInnerScroll > 280) {
        wheelAcc = Math.min(0, wheelAcc) + event.deltaY;
        if (wheelAcc < -90) { wheelAcc = 0; wheelLock = now + 750; setState(name, 'half'); }
      } else wheelAcc = 0;
    }
  }, { passive: false });

  /* ---------- Inbox ---------- */
  const inboxList = $('.inbox-list');
  const inboxEmpty = $('.inbox-empty');
  const inboxCount = $('.inbox-count');
  const unreadDot = $('.unread-dot');
  const fmt = (date, options) => new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-GB', options).format(date);
  const when = date => fmt(date, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };

  function renderInbox() {
    const rows = letters.slice().reverse().map(letter => {
      const item = el('li');
      const button = el('button', `letter-row${letter.read ? '' : ' is-unread'}`);
      button.type = 'button';
      button.dataset.id = letter.id;
      const dot = el('span', 'row-dot'); dot.setAttribute('aria-hidden', 'true');
      const main = el('span', 'row-main');
      main.append(el('span', 'row-title', letter.title), el('span', 'row-excerpt', letter.text.replace(/\s+/g, ' ').slice(0, 140)));
      button.append(dot, el('span', 'row-date', fmt(letter.sentAt, { day: 'numeric', month: 'short' }) + ' · ' + fmt(letter.sentAt, { hour: '2-digit', minute: '2-digit' })), main,
        el('span', 'row-status', letter.read ? t('Replied', '已回信') : t('New reply', '新回信')));
      item.append(button);
      return item;
    });
    inboxList.replaceChildren(...rows);
    inboxList.hidden = !letters.length;
    inboxEmpty.hidden = letters.length > 0;
    inboxCount.textContent = letters.length ? t(`${letters.length} letter${letters.length > 1 ? 's' : ''}`, `${letters.length} 封信`) : '';
    unreadDot.hidden = !letters.some(letter => !letter.read);
  }
  inboxList.addEventListener('click', event => {
    const row = event.target.closest('.letter-row');
    if (!row) return;
    const letter = letters.find(item => item.id === Number(row.dataset.id));
    letter.read = true;
    renderLetter(letter.id);
    renderInbox();
    openSheet('letter', inboxList.querySelector(`[data-id="${letter.id}"]`));
  });

  /* ---------- One letter and its reply ---------- */
  const letterView = $('.letter-view');
  function renderLetter(id) {
    const letter = letters.find(item => item.id === id);
    if (!letter) return;
    openLetterId = id;
    $('.letter-meta-sent', letterView).textContent = `${t('You → Yu', '你 → Yu')} · ${when(letter.sentAt)}`;
    $('.letter-title', letterView).textContent = letter.title;
    $('.letter-mine', letterView).replaceChildren(letter.body.cloneNode(true));
    $('.letter-meta-reply', letterView).textContent = `${t('Yu → you', 'Yu → 你')} · ${when(letter.repliedAt)}`;
    const reply = letter.reply;
    $('.letter-reply', letterView).replaceChildren(
      el('p', '', reply.greeting),
      ...reply.paragraphs.map(text => el('p', '', text)),
      el('p', 'reply-closing', reply.closing),
      el('p', 'reply-sign', reply.sign));
  }
  $('[data-write-back]').addEventListener('click', () => {
    const letter = letters.find(item => item.id === openLetterId);
    if (letter && !draftTitle.textContent.trim() && isEmpty(draftBody)) draftTitle.textContent = `Re: ${letter.title}`;
    updateEmpty();
    closeSheet('inbox', { focus: false });
    openSheet('draft', $('.stage [data-open="draft"]'));
  });

  /* ---------- The letter editor ---------- */
  const draft = sheets.draft;
  const draftTitle = $('.draft-title');
  const draftBody = $('.draft-body');
  const sendButton = $('[data-send]');
  const formatBar = $('.format-bar');
  const isEmpty = node => !node.textContent.trim() && !node.querySelector('li, hr');
  function updateEmpty() {
    draftTitle.classList.toggle('is-empty', !draftTitle.textContent.trim());
    draftBody.classList.toggle('is-empty', isEmpty(draftBody));
  }
  function renderDraftMeta() { $('.draft-to').textContent = `${t('To Yu', '致 Yu')} · ${fmt(new Date(), { day: 'numeric', month: 'long', year: 'numeric' })}`; }
  function placeCaretAtEnd(node) {
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(false);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  draftTitle.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); draftBody.focus(); placeCaretAtEnd(draftBody); }
  });
  for (const node of [draftTitle, draftBody]) {
    node.addEventListener('input', updateEmpty);
    /* Paste as plain text so letters keep their own look. */
    node.addEventListener('paste', event => {
      event.preventDefault();
      const text = event.clipboardData.getData('text/plain');
      document.execCommand('insertText', false, node === draftTitle ? text.replace(/\s+/g, ' ') : text);
    });
    node.addEventListener('focus', () => {
      document.execCommand('defaultParagraphSeparator', false, 'p');
      /* On phones the keyboard takes half the screen, so the letter opens to the full page. */
      if (coarse.matches && draft.dataset.state === 'half') setState('draft', 'full');
    });
  }
  draftBody.addEventListener('keydown', event => {
    if (event.key === ' ' && !event.isComposing && markdownShortcut()) event.preventDefault();
  });
  draft.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); send(); }
  });

  /* "- " bullets, "1. " numbers, "> " quote, "# " heading, typed at the start of a line. */
  function markdownShortcut() {
    const selection = getSelection();
    if (!selection.rangeCount || !selection.isCollapsed) return false;
    const range = selection.getRangeAt(0);
    if (range.startContainer.nodeType !== Node.TEXT_NODE || !draftBody.contains(range.startContainer)) return false;
    let block = range.startContainer.parentElement.closest('p, div, h2, blockquote, li');
    if (!block || !draftBody.contains(block)) block = draftBody;
    const before = document.createRange();
    before.selectNodeContents(block);
    before.setEnd(range.startContainer, range.startOffset);
    const kind = { '-': 'ul', '*': 'ul', '1.': 'ol', '>': 'quote', '#': 'h2' }[before.toString()];
    if (!kind || (block.closest('li') && (kind === 'ul' || kind === 'ol'))) return false;
    selection.removeAllRanges();
    selection.addRange(before);
    document.execCommand('delete');
    if (kind === 'ul') document.execCommand('insertUnorderedList');
    else if (kind === 'ol') document.execCommand('insertOrderedList');
    else document.execCommand('formatBlock', false, kind === 'quote' ? '<blockquote>' : '<h2>');
    updateEmpty();
    return true;
  }

  /* Formatting bubble over a selection. */
  const blockNow = () => (document.queryCommandValue('formatBlock') || '').toLowerCase();
  function updateFormatState() {
    for (const button of $$('button', formatBar)) {
      let on = false;
      try { on = button.dataset.cmd ? document.queryCommandState(button.dataset.cmd) : blockNow() === button.dataset.block; } catch { /* unsupported */ }
      button.setAttribute('aria-pressed', String(on));
    }
  }
  function placeFormatBar() {
    const selection = getSelection();
    const inside = selection.rangeCount && !selection.isCollapsed && draftBody.contains(selection.anchorNode) && draftBody.contains(selection.focusNode);
    if (!inside || sending || draft.dataset.state === 'closed') { formatBar.hidden = true; return; }
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (!rect.width && !rect.height) { formatBar.hidden = true; return; }
    formatBar.hidden = false;
    const w = formatBar.offsetWidth, h = formatBar.offsetHeight;
    const x = Math.min(Math.max(8, rect.left + rect.width / 2 - w / 2), innerWidth - w - 8);
    let y = coarse.matches ? rect.bottom + 12 : rect.top - h - 10;
    if (y < 8) y = rect.bottom + 12;
    formatBar.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    updateFormatState();
  }
  function applyFormat(button) {
    if (button.dataset.cmd) document.execCommand(button.dataset.cmd);
    else {
      const tag = button.dataset.block;
      document.execCommand('formatBlock', false, blockNow() === tag ? '<p>' : `<${tag}>`);
    }
    updateEmpty();
    placeFormatBar();
  }
  document.addEventListener('selectionchange', placeFormatBar);
  $('.sheet-scroll', draft).addEventListener('scroll', () => { if (!formatBar.hidden) placeFormatBar(); }, { passive: true });
  formatBar.addEventListener('mousedown', event => event.preventDefault());
  formatBar.addEventListener('pointerdown', event => {
    event.preventDefault();
    const button = event.target.closest('button');
    if (button) applyFormat(button);
  });
  formatBar.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button && event.detail === 0) applyFormat(button); // keyboard
  });

  /* Keep only simple formatting from the editor; everything else becomes plain text. */
  const KEEP = { P: 'p', DIV: 'p', BR: 'br', B: 'strong', STRONG: 'strong', I: 'em', EM: 'em', U: 'u', S: 's', STRIKE: 's', DEL: 's', UL: 'ul', OL: 'ol', LI: 'li', BLOCKQUOTE: 'blockquote', H1: 'h3', H2: 'h3', H3: 'h3' };
  function cleanCopy(source, target = document.createDocumentFragment()) {
    for (const node of source.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) target.append(node.data);
      else if (node.nodeType === Node.ELEMENT_NODE) {
        let tag = KEEP[node.tagName];
        /* A paragraph the editor wrapped around a list or quote is dropped, keeping what it holds. */
        if (tag === 'p' && node.querySelector('ul, ol, blockquote, h1, h2, h3, p, div')) tag = null;
        if (tag) target.append(cleanCopy(node, document.createElement(tag)));
        else cleanCopy(node, target);
      }
    }
    return target;
  }

  /* ---------- Sending ---------- */
  const flight = $('.flight');
  const live = $('[data-live]');
  async function send() {
    if (sending) return;
    const text = draftBody.innerText.trim();
    if (!text) {
      sendButton.classList.remove('is-shaking');
      void sendButton.offsetWidth;
      sendButton.classList.add('is-shaking');
      live.textContent = t('Write a few words first.', '先写几句吧。');
      draftBody.focus();
      return;
    }
    sending = true;
    formatBar.hidden = true;
    getSelection().removeAllRanges();
    const titleText = draftTitle.textContent.trim();
    const letter = {
      id: ++seq,
      title: titleText || t('Untitled', '无题'),
      body: cleanCopy(draftBody),
      text,
      lang: /[㐀-鿿]/.test(titleText + text) ? 'zh' : 'en',
      sentAt: new Date(),
      read: false
    };
    await flyAway();
    draftTitle.textContent = '';
    draftBody.replaceChildren();
    updateEmpty();
    letter.reply = await getReply(letter);
    letter.repliedAt = new Date();
    letters.push(letter);
    renderInbox();
    unreadDot.classList.remove('is-new');
    void unreadDot.offsetWidth;
    unreadDot.classList.add('is-new');
    live.textContent = t('Letter sent. Yu wrote back: it is in your inbox.', '信已寄出。Yu 回信了，在收件箱里。');
    sending = false;
  }
  sendButton.addEventListener('click', send);

  /* A pencil paper plane draws itself over the letter, the letter closes like a drawer,
   * and the plane flies off the top of the page, stirring the ASCII water as it goes. */
  function flyAway() {
    const W = innerWidth, H = innerHeight;
    if (reduced.matches || !Element.prototype.animate) {
      closeSheet('draft', { focus: false });
      return sleep(300).then(() => $('.stage [data-open="inbox"]').focus({ preventScroll: true }));
    }
    const NS = 'http://www.w3.org/2000/svg';
    const x0 = W / 2, y0 = draft.dataset.state === 'full' ? H * 0.42 : H * 0.72;
    const k = Math.min(1, W / 900);
    const d = `M${x0} ${y0} C${x0 + 80 * k} ${y0 - 80 * k}, ${x0 + 170 * k} ${y0 + 40 * k}, ${x0 + 280 * k} ${y0 - 30 * k} S${W + 40} ${Math.min(y0 * 0.3, 140)}, ${W + 220} ${-180}`;

    const trail = document.createElementNS(NS, 'svg');
    trail.setAttribute('class', 'flight-trail');
    trail.setAttribute('viewBox', `0 0 ${W} ${H}`);
    trail.innerHTML = `<defs><mask id="trail-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><path d="${d}" stroke="#fff" stroke-width="8" fill="none"/></mask></defs><path class="trail" d="${d}" mask="url(#trail-mask)"/>`;
    const route = trail.querySelector('.trail');
    const reveal = trail.querySelector('mask path');

    const plane = document.createElement('div');
    plane.className = 'plane';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 200 150');
    const strokes = (window.ANOTHER_ME_PLANE || []).map(path => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', path);
      svg.appendChild(p);
      return p;
    });
    plane.appendChild(svg);
    flight.replaceChildren(trail, plane);
    const PW = 112, PH = 84;
    const place = (x, y, angle, scale) => { plane.style.transform = `translate(${x - PW / 2}px, ${y - PH / 2}px) rotate(${angle}deg) scale(${scale})`; };
    place(x0, y0, 0, 1);

    const length = route.getTotalLength();
    reveal.style.strokeDasharray = `${length}`;
    reveal.style.strokeDashoffset = `${length}`;

    draft.classList.add('is-sending');
    /* 1. The plane is sketched, stroke by stroke. */
    let at = 0;
    const lengths = strokes.map(p => p.getTotalLength() + 1);
    const total = lengths.reduce((a, b) => a + b, 0);
    strokes.forEach((p, i) => {
      p.style.strokeDasharray = `${lengths[i]}`;
      p.style.strokeDashoffset = `${lengths[i]}`;
      const share = 760 * lengths[i] / total;
      p.animate([{ strokeDashoffset: lengths[i] }, { strokeDashoffset: 0 }], { duration: share, delay: at, easing: 'ease-in-out', fill: 'forwards' });
      at += share * 0.92;
    });

    return new Promise(resolve => {
      setTimeout(() => {
        /* 2. The drawer closes, top to bottom; 3. the plane takes off. */
        closeSheet('draft', { focus: false, drawer: true });
        const start = performance.now();
        const DURATION = 1500;
        let wake = null;
        const ease = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
        const fly = now => {
          const u = Math.min(1, (now - start) / DURATION);
          const s = ease(u) * length;
          const p = route.getPointAtLength(s);
          const q = route.getPointAtLength(Math.min(length, s + 2));
          const angle = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 45;
          place(p.x, p.y, angle, 1 - 0.3 * u);
          reveal.style.strokeDashoffset = `${length - s}`;
          /* The plane presses a light groove into the silk as it passes. */
          if (wake && p.x > 0 && p.x < W && p.y > 0 && p.y < H) window.AMRipple?.brush(wake.x, wake.y, p.x, p.y + 16, 0.6);
          wake = { x: p.x, y: p.y + 16 };
          if (u < 1) requestAnimationFrame(fly);
          else {
            trail.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }).finished.then(() => flight.replaceChildren());
            $('.stage [data-open="inbox"]').focus({ preventScroll: true });
            resolve();
          }
        };
        requestAnimationFrame(fly);
      }, 820);
    });
  }

  /* ---------- Wiring ---------- */
  for (const button of $$('[data-open]')) {
    button.addEventListener('click', () => {
      const name = button.dataset.open;
      if (stack.includes(name) && button.closest('.stage')) { closeSheet(name); return; }
      openSheet(name, button.closest('.stage') ? button : $(`.stage [data-open="${name}"]`));
    });
  }
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!formatBar.hidden) { formatBar.hidden = true; return; }
    if (html.classList.contains('has-menu')) { setMenu(false); menuButton.focus(); return; }
    const name = top();
    if (name && !sending) closeSheet(name);
  });
  document.addEventListener('click', event => {
    const themeButton = event.target.closest('[data-theme-toggle]');
    if (themeButton) toggleTheme(themeButton);
  });
  for (const toggle of $$('[data-language-toggle]')) toggle.addEventListener('click', toggleLanguage);

  const saved = read(LANG_KEY);
  applyLanguage(saved === 'zh' || saved === 'en' ? saved : ((navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en'));
  updateEmpty();
  typeLoop();
  /* On arrival one light stroke crosses the silk under the greeting, as a hint that it can be touched. */
  if (!reduced.matches && window.AMRipple) setTimeout(() => {
    const y = innerHeight * 0.68, from = innerWidth * 0.32, to = innerWidth * 0.68;
    const start = performance.now();
    let prev = null;
    const stroke = now => {
      const u = Math.min(1, (now - start) / 1100);
      const e = 1 - (1 - u) ** 3;
      const point = { x: from + (to - from) * e, y: y - Math.sin(e * Math.PI) * 14 };
      if (prev) window.AMRipple.brush(prev.x, prev.y, point.x, point.y, 0.75);
      prev = point;
      if (u < 1) requestAnimationFrame(stroke);
    };
    requestAnimationFrame(stroke);
  }, 700);
})();
