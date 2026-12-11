/* Next stop: a quiet map of future directions. Lines draw outward from the centre once, then rest. */
(() => {
  const section = document.querySelector('.next');
  if (!section) return;
  const map = section.querySelector('.next-map');
  const svg = section.querySelector('.next-lines');
  const nodes = [...section.querySelectorAll('[data-node]')];
  const byKey = new Map(nodes.map(node => [node.dataset.node, node]));
  const note = document.getElementById('next-note');
  const title = note.querySelector('h3');
  const paragraph = note.querySelector('p');
  const closeButton = note.querySelector('button');
  const compact = window.matchMedia('(max-width: 950px)');
  const hover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const copy = {
    next: ['A few directions I want to grow into: deeper research, more considered decisions, and a school life with room for expression and inner growth. The route can change as I learn.', '接下来，想把研究做深，把选择想清楚，也认真经营学校生活、表达和内在成长。方向先放在这里，路径可以边走边调整。'],
    research: ['I want to understand how machines perceive a scene, make sense of it and act within it. Reading papers and reproducing small experiments will help me turn that curiosity into questions I can work on.', '我想理解机器怎样感知场景、理解其中的意义，再在真实环境中行动。从读论文、复现小实验开始，慢慢把好奇心变成能够深入研究的问题。'],
    vision: ['Extend my work in image recognition into 3D scene reconstruction. I want to explore splatting-based representations and examine the trade-offs between reconstruction quality, rendering speed and resource use.', '把兴趣从图像识别延伸到三维场景重建，学习以溅射方法表示空间，并观察重建质量、渲染速度和资源开销之间的取舍。'],
    multimodal: ['Explore how images, language and spatial information can describe the same scene. I am interested in linking what a model perceives to objects, relationships and instructions it can reason about.', '探索图像、语言与空间信息怎样描述同一个场景。我想把模型感知到的内容，与物体、关系和指令联系起来，进一步理解语义如何参与推理。'],
    embodied: ['Build on my robotics experience to connect perception, planning and action. Start with small tasks where a robot can use feedback from its surroundings to adjust what it does next.', '沿着已有的机器人实践，继续学习感知、规划与动作之间的联系。从小任务做起，让机器人根据环境反馈调整下一步行动。'],
    judgement: ['Become more deliberate about where I put my time and attention. I want to weigh what matters now, what I can sustain and what I still do not know before committing to a direction.', '更有意识地决定把时间和注意力放在哪里。做选择之前，想清楚当下的重要性、长期能否坚持，以及自己还有哪些不了解的地方。'],
    efficiency: ['Define the question before reaching for a tool, then choose a small step that moves it forward. Leave focused time for difficult work and simplify tasks I keep repeating.', '先明确问题，再选择工具和下一步行动。把完整的时间留给需要深入思考的事，也逐步简化那些反复出现的琐碎工作。'],
    sustainability: ['Choose commitments I can keep alongside study, rest and the people around me. Leave enough room to maintain what I build and to continue learning at a steady pace.', '选择能够与学习、休息和身边的人长期共存的投入。给作品的后续维护留出余力，也给持续学习留下一种稳定的节奏。'],
    prudence: ['Check assumptions, seek another perspective and consider the cost of being wrong. For consequential choices, I want to test what I can and stay willing to revise my judgement.', '检查假设，听取不同视角，也考虑判断出错的代价。面对重要选择，尽量先做能做的验证，并保留修正自己判断的余地。'],
    school: ['Make the most of my time at Singapore Polytechnic: build strong foundations in class, take on real responsibilities through internships and contribute to the clubs I belong to.', '认真用好在新加坡理工学院的这几年：在课堂里打好基础，通过实习承担真实工作，也在参与的社团里留下自己的贡献。'],
    gpa: ['Maintain a strong GPA by closing gaps early and studying consistently. I want the understanding behind each module to stay useful when I meet the same ideas in a project.', '通过稳定学习和及时补足薄弱环节，保持扎实的绩点表现。也希望每门课学到的东西，在之后的项目里依然能够用得出来。'],
    internships: ['Look for opportunities to take an AI or engineering task from an unclear brief to a usable result. Learn from experienced colleagues, ask better questions and leave clear documentation for whoever follows.', '寻找能把 AI 或工程任务从模糊需求推进到实际成果的实习机会。向有经验的同事学习，练习问清问题，也为接手工作的人留下清楚的记录。'],
    clubs: ['Keep contributing to the Chinese orchestra and robotics community through rehearsals, projects and the work behind the scenes. Help newer members find their footing and make handovers easier.', '继续在华乐团和机器人社群中参与排练、项目与幕后工作。也想多帮助刚加入的成员，让经验和日常事务更顺畅地传递下去。'],
    expression: ['Find a voice that feels like my own across writing, shared work and music. I want to communicate ideas clearly while leaving room for personality and feeling.', '在文字、分享和音乐里，慢慢找到自己的表达方式。把想法讲清楚，也让个性与感受自然地留在作品中。'],
    writing: ['Write about the questions, decisions and small discoveries behind my work. Practise turning a complicated thought into something another person can follow, in both Chinese and English.', '记录作品背后的问题、选择和小发现。继续练习中英文写作，把复杂的思考整理成别人能够跟得上的文字。'],
    media: ['Share projects, study notes and occasional moments from life through posts and videos. Find a format and pace I can sustain, and learn which stories are useful or meaningful to other people.', '用图文和视频分享项目、学习记录，以及偶尔的生活片段。找到适合自己的形式与更新节奏，慢慢理解哪些内容能给别人带来帮助或共鸣。'],
    music: ['Keep refining my erhu playing, from tone and phrasing to listening within an ensemble. Make space for both careful practice and the simple pleasure of playing with others.', '继续打磨二胡的音色、乐句和合奏中的倾听。给认真的练习留出时间，也保留与别人一起演奏时那份纯粹的快乐。'],
    life: ['Build a life that has room for stillness and movement alongside ambition. Pay attention to how I am doing, care for my body and keep returning to what matters to me.', '在想做的事情之外，也给安静和运动留出位置。认真感受自己的状态，照顾身体，并时常回到那些真正珍视的事物上。'],
    spiritual: ['Leave quiet time for reflection, reading and attention to my inner life. Revisit what I value, notice my emotions and try to meet myself and others with more patience.', '留出安静的时间，阅读、反思，关照内在的状态。重新梳理自己珍视的东西，觉察情绪，也练习更有耐心地对待自己和他人。'],
    movement: ['Keep badminton and running as a regular part of life. Improve technique and fitness gradually, make recovery part of the routine and enjoy being fully present in movement.', '让羽毛球和跑步继续成为生活的一部分。循序渐进地练技术、积累体能，把恢复也纳入日常，享受投入运动时的专注。']
  };
  let active = null;
  let pinned = false;
  let timer = 0;
  let frame = 0;
  let restoringFocus = false;
  const zh = () => document.documentElement.lang.startsWith('zh');

  function bounds(node) {
    const r = node.getBoundingClientRect();
    const m = map.getBoundingClientRect();
    return { x: r.x - m.x + r.width / 2, y: r.y - m.y + r.height / 2, w: r.width, h: r.height };
  }
  function edge(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const start = Math.min((a.w / 2 + 10) / Math.max(Math.abs(dx), 0.001), (a.h / 2 + 8) / Math.max(Math.abs(dy), 0.001));
    const end = Math.min((b.w / 2 + 10) / Math.max(Math.abs(dx), 0.001), (b.h / 2 + 8) / Math.max(Math.abs(dy), 0.001));
    return `M${a.x + dx * start} ${a.y + dy * start} L${b.x - dx * end} ${b.y - dy * end}`;
  }
  function draw() {
    frame = 0;
    svg.setAttribute('viewBox', `0 0 ${map.clientWidth} ${map.clientHeight}`);
    svg.replaceChildren();
    for (const node of nodes) {
      if (!node.dataset.parent) continue;
      const parent = byKey.get(node.dataset.parent);
      const a = bounds(parent);
      const b = bounds(node);
      const trunk = node.dataset.parent === 'next';
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.dataset.child = node.dataset.node;
      if (trunk) path.classList.add('trunk');
      path.setAttribute('d', compact.matches && trunk ? `M${a.x - a.w / 2 - 9} ${a.y} H8 V${b.y} H${b.x - b.w / 2 - 10}` : edge(a, b));
      svg.append(path);
      path.style.setProperty('--len', String(Math.ceil(path.getTotalLength()) + 2));
    }
    goldRun = null;
    if (active) runGold(active, null, true);
    highlight();
    positionNote();
  }
  const scheduleDraw = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); };

  /* Gold line: it leaves "Next stop." and runs along the branch to the node you point at,
   * covering the plain line as it goes. It retracts when you move away. */
  let goldRun = null;
  const SPEED = 0.3; /* px per ms */
  function chainOf(node) {
    const ids = [];
    for (let cur = node; cur && cur.dataset.parent; cur = byKey.get(cur.dataset.parent)) ids.unshift(cur.dataset.node);
    return ids.map(id => svg.querySelector(`path[data-child="${id}"]`)).filter(Boolean);
  }
  function clearGold(instant) {
    const run = goldRun;
    goldRun = null;
    nodes.forEach(n => n.classList.remove('is-lit'));
    if (!run) return;
    run.anims.forEach(a => a.pause());
    for (const g of run.paths) {
      if (instant || reduced.matches) { g.remove(); continue; }
      const now = parseFloat(getComputedStyle(g).strokeDashoffset) || 0;
      const L = Number(g.dataset.len);
      g.animate([{ strokeDashoffset: now }, { strokeDashoffset: L }], { duration: 320, easing: 'ease-in', fill: 'forwards' }).finished.then(() => g.remove(), () => g.remove());
    }
  }
  function runGold(node, onArrive, instant = false) {
    clearGold(true);
    const base = chainOf(node);
    if (!base.length) { onArrive?.(); return; }
    const run = { node, paths: [], anims: [] };
    goldRun = run;
    let delay = 0;
    base.forEach((b, i) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      g.setAttribute('d', b.getAttribute('d'));
      g.setAttribute('class', 'gold');
      svg.appendChild(g);
      const L = g.getTotalLength() + 2;
      g.dataset.len = String(L);
      g.style.strokeDasharray = `${L}`;
      const fast = instant || reduced.matches;
      const duration = fast ? 0 : Math.max(420, L / SPEED);
      const last = i === base.length - 1;
      run.anims.push(g.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }],
        { duration, delay, easing: last ? 'cubic-bezier(.3,0,.25,1)' : 'linear', fill: 'forwards' }));
      const reached = byKey.get(b.dataset.child);
      setTimeout(() => { if (goldRun === run) reached?.classList.add('is-lit'); }, delay + duration);
      delay += duration;
      run.paths.push(g);
    });
    run.anims.at(-1).finished.then(() => { if (goldRun === run) onArrive?.(); }, () => {});
  }

  function highlight() {
    for (const n of nodes) {
      n.classList.toggle('is-active', n === active);
      n.setAttribute('aria-expanded', String(n === active));
      if (n === active) n.setAttribute('aria-describedby', 'next-note-text'); else n.removeAttribute('aria-describedby');
    }
  }
  function positionNote() {
    if (!active || note.hidden || compact.matches) return;
    const r = active.getBoundingClientRect();
    if (r.bottom < 40 || r.top > innerHeight - 40) { hide(); return; }
    const w = note.offsetWidth;
    const h = note.offsetHeight;
    const x = Math.min(innerWidth - w - 16, Math.max(16, r.left + r.width / 2 - w / 2));
    const below = r.bottom + 14;
    const y = below + h < innerHeight - 24 ? below : Math.max(24, r.top - h - 14);
    note.style.left = `${x}px`;
    note.style.top = `${y}px`;
  }
  /* Pointing waits for the gold line to arrive before the note opens; keyboard and taps open it at once. */
  function activate(node, waitForLine) {
    clearTimeout(timer);
    if (active === node && !note.hidden) return;
    active = node;
    highlight();
    note.hidden = true;
    runGold(node, waitForLine ? () => { if (active === node) show(node); } : null);
    if (!waitForLine) show(node);
  }
  function show(node) {
    clearTimeout(timer);
    active = node;
    title.textContent = node.textContent.trim();
    paragraph.textContent = copy[node.dataset.node][zh() ? 1 : 0];
    closeButton.setAttribute('aria-label', zh() ? '关闭说明' : 'Close note');
    note.lang = zh() ? 'zh-Hans' : 'en';
    note.hidden = false;
    highlight();
    positionNote();
  }
  function hide(returnFocus = false) {
    clearTimeout(timer);
    const previous = active;
    active = null;
    pinned = false;
    note.hidden = true;
    clearGold(false);
    highlight();
    if (returnFocus && previous) { restoringFocus = true; previous.focus({ preventScroll: true }); restoringFocus = false; }
  }
  const later = () => { clearTimeout(timer); if (!pinned) timer = setTimeout(() => hide(), 220); };

  for (const node of nodes) {
    node.setAttribute('aria-controls', 'next-note');
    node.setAttribute('aria-haspopup', 'dialog');
    node.setAttribute('aria-expanded', 'false');
    node.addEventListener('pointerenter', () => { if (hover.matches && !pinned) activate(node, true); });
    node.addEventListener('pointerleave', later);
    node.addEventListener('focus', () => { if (!restoringFocus && !node.matches(':hover')) { pinned = false; activate(node, false); } });
    node.addEventListener('blur', () => { if (!note.contains(document.activeElement)) later(); });
    node.addEventListener('click', () => { if (active === node && pinned) { hide(); return; } pinned = true; if (active !== node) activate(node, false); else show(node); });
  }
  note.addEventListener('pointerenter', () => clearTimeout(timer));
  note.addEventListener('pointerleave', later);
  note.addEventListener('focusin', () => clearTimeout(timer));
  note.addEventListener('focusout', () => { if (!note.contains(document.activeElement)) later(); });
  closeButton.addEventListener('click', () => hide(true));
  document.addEventListener('pointerdown', event => { if (!note.hidden && !note.contains(event.target) && !event.target.closest('[data-node]')) hide(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !note.hidden) { event.preventDefault(); hide(true); } });
  window.addEventListener('scroll', positionNote, { passive: true });
  new ResizeObserver(scheduleDraw).observe(map);
  new MutationObserver(() => { if (active) show(active); scheduleDraw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  new MutationObserver(() => { if (document.documentElement.classList.contains('has-report')) hide(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.fonts?.ready.then(scheduleDraw);
  compact.addEventListener('change', scheduleDraw);

  draw();
  if (!reduced.matches && 'IntersectionObserver' in window) {
    section.classList.add('can-draw');
    const seen = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { section.classList.add('is-seen'); seen.disconnect(); }
    }, { threshold: 0.18 });
    seen.observe(map);
  }
})();
