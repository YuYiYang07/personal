/* Project index for academic.html.
 * Each value is [English, 中文]. Only facts backed by the project files listed in docs/report-sources.md
 * (or supplied directly by Yiyang) belong here. Leave a field out rather than guess it.
 * The long-form write-ups live in academic-reports.js. */
window.ACADEMIC_PROJECTS = {
  library: {
    category: ['Data engineering', '数据工程'],
    period: ['Jul 2026 — present', '2026.07 — 至今'],
    title: ['Library data pipeline', '图书馆数据工程'],
    summary: ['From a six-table loan database to a star-schema warehouse, and a study of which answers are worth precomputing.', '从六张表的借阅数据库，到星型数据仓库，再研究哪些答案值得预先算好。'],
    role: ['Team lead · warehouse design', '团队负责人 · 数据仓库设计'],
    team: ['4 people', '4 人'],
    stack: ['Python', 'Pandas', 'MySQL 8', 'MongoDB', 'AWS EC2'],
    art: 'assets/images/covers/library.webp',
    links: []
  },
  edge: {
    category: ['Robotics · computer vision', '机器人 · 计算机视觉'],
    period: ['Jun — Sep 2025', '2025.06 — 09'],
    title: ['EV3 × Jetson for WRO 2025', 'EV3 × Jetson：WRO 2025'],
    summary: ['A LEGO robot split across two computers: a Jetson Nano that sees, and an EV3 that moves.', '一台由两台计算机协作的 LEGO 机器人：Jetson Nano 负责看，EV3 负责动。'],
    role: ['Vision training · controller link', '视觉训练 · 控制器通信'],
    team: ['With Haotian and An Jun', '与 Haotian、An Jun 合作'],
    stack: ['Python', 'YOLO', 'Jetson Nano', 'EV3', 'Shell', 'SCP'],
    art: 'assets/images/covers/edge.webp',
    links: [['Source code', '项目源码', 'https://github.com/YuYiYang07/WRO2025_ComputerSC'], ['Project website', '项目网站', 'https://spcomputersc.vercel.app']]
  },
  spco: {
    category: ['Web design', '网站设计'],
    title: ['SP Chinese Orchestra website', '新加坡理工华乐团官网'],
    summary: ['An online home for the orchestra I play erhu in.', '为我拉二胡的乐团，做一个线上的家。'],
    role: ['Design & development', '设计与开发'],
    stack: ['HTML', 'CSS', 'JavaScript', 'Three.js', 'GSAP'],
    art: 'assets/images/covers/spco.webp',
    links: [['Visit website', '访问网站', 'https://sgpolyco.vercel.app']]
  },
  health: {
    category: ['Full-stack', '全栈应用'],
    period: ['Nov 2025 — Feb 2026', '2025.11 — 2026.02'],
    title: ['GoodFarm: a game for good habits', 'GoodFarm：把好习惯变成游戏'],
    summary: ['Healthy routines as challenges and rewards. The interesting part is what happens when a write fails.', '把健康习惯变成挑战和奖励；更有意思的是写入失败之后发生了什么。'],
    role: ['Full-stack developer', '全栈开发'],
    stack: ['Node.js', 'Express', 'MySQL', 'JWT', 'MVC'],
    art: 'assets/images/covers/health.webp',
    links: [['Video demo', '视频演示', 'https://www.youtube.com/watch?v=DEmrnIdOZjw']]
  },
  flower: {
    art: 'assets/images/covers/flower.webp',
    category: ['Deep learning', '深度学习'],
    title: ['Flower classification CNN', '花卉图像分类 CNN'],
    summary: ['Near-perfect training accuracy was the problem, not the result.', '几乎完美的训练准确率，是问题而不是结果。'],
    stack: ['Python', 'TensorFlow', 'Keras'],
    links: []
  },
  statistics: {
    art: 'assets/images/covers/statistics.webp',
    category: ['Data analysis', '数据分析'],
    title: ['Reading salary distributions', '读懂薪资分布'],
    summary: ['What job-posting data can show, and what a geographic label cannot explain.', '招聘数据能说明什么，地理标签又解释不了什么。'],
    stack: ['Pandas', 'NumPy', 'Matplotlib', 'Seaborn'],
    links: []
  },
  notes: {
    art: 'assets/images/covers/notes.webp',
    category: ['Open knowledge', '知识分享'],
    period: ['Mar 2026 — present', '2026.03 — 至今'],
    title: ['Computing notes', '计算机学习笔记'],
    summary: ['Learning in the open, forked from Goh An Jun’s notes with credit kept.', '公开学习；Fork 自 Goh An Jun 的笔记，保留署名。'],
    role: ['Maintainer of the fork', 'Fork 维护者'],
    stack: ['Markdown', 'GitHub'],
    links: [['Read the notes', '阅读笔记', 'https://github.com/YuYiYang07/computer_study_notes']]
  }
};

/* Display order on the page: the first is featured, the next three get illustrated cards, the rest are a list. */
window.ACADEMIC_PROJECT_ORDER = ['library', 'edge', 'spco', 'health', 'flower', 'statistics', 'notes'];
