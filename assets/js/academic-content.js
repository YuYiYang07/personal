/* Project facts supplied by Yiyang. Long-form detail stays behind the project buttons. */
window.ACADEMIC_PROJECTS = {
  library: {
    number: '01', category: ['Data engineering · Jul 2026 — present', '数据工程 · 2026.07 — 至今'],
    title: ['Library data pipeline', '图书馆数据工程'],
    summary: ['From transactional library records to a warehouse built for reporting.', '把图书馆业务记录，整理成适合报表分析的数据仓库。'],
    details: [
      ['Scope', '规模', 'Team lead, four members. Six source tables and approximately 15,000 records.', '四人团队的实际负责人；6 张源表，约 15,000 条记录。'],
      ['Pipeline', '流程', 'Python extraction and cleaning → star-schema warehouse → MongoDB reporting. Shared MySQL environment on AWS EC2.', 'Python 抽取与清洗 → 星型数据仓库 → MongoDB 报表；使用 AWS EC2 上的共享 MySQL 环境。'],
      ['Teamwork', '协作', 'Split the pipeline into owned stages, agreeing naming conventions and interfaces before implementation to stop changes overwriting one another.', '将流水线拆成责任明确的阶段，提前约定命名及接口，解决共享数据库中改动相互覆盖的问题。']
    ],
    tech: ['Python', 'Pandas', 'MySQL', 'MongoDB', 'AWS EC2'], links: []
  },
  edge: {
    number: '02', category: ['Robotics · Jun — Sep 2025', '机器人 · 2025.06 — 09'],
    title: ['EV3 × Jetson', 'EV3 × Jetson'],
    summary: ['A dual-controller LEGO vehicle combining computer vision with EV3 control, built for WRO 2025.', '为 WRO 2025 构建的 LEGO 双控制器小车，将计算机视觉与 EV3 控制结合。'],
    details: [
      ['Connection', '通信', 'JSON, shell scripts and SCP linked the Jetson and an older EV3 environment that could not use the intended socket approach.', '以 JSON、Shell 和 SCP 连接 Jetson 与旧版 EV3 环境，解决原有 socket 方案不可用的问题。'],
      ['Vision', '视觉', 'YOLO training with cosine-annealed learning rates, regularization and augmentation. Explored TensorRT / ONNX acceleration and resolved deployment compatibility issues.', '使用余弦退火学习率、正则化及数据增强训练 YOLO；探索 TensorRT / ONNX 加速，并处理部署兼容性问题。'],
      ['Context', '参赛', 'Represented Singapore Polytechnic with the Robotics, Innovations & Technology Club. Collaborated with Haotian and An Jun.', '与 Haotian、An Jun 合作，作为机器人、创新与科技社团成员代表新加坡理工学院参赛。']
    ],
    tech: ['Python', 'YOLO', 'Jetson Nano', 'EV3', 'Shell', 'SCP'],
    links: [['Source code ↗', '项目源码 ↗', 'https://github.com/YuYiYang07/WRO2025_ComputerSC'], ['Project website ↗', '项目网站 ↗', 'https://spcomputersc.vercel.app']]
  },
  spco: {
    number: '03', category: ['Web design & development', '网站设计与开发'],
    title: ['SP Chinese Orchestra', '新加坡理工华乐团'],
    summary: ['An online home for the orchestra’s people, performances and identity.', '呈现乐团成员、演出与社团气质的线上空间。'],
    details: [
      ['Design', '设计', 'Paper, ink, expressive type, and an interactive hero. A torn-paper drawer footer ties the pages together.', '纸墨、字体与交互首屏；以撕纸抽屉式页脚贯穿页面。'],
      ['Build', '开发', 'Designed and developed the official club website, including responsive layouts and language switching.', '设计并开发社团官网，支持响应式布局和语言切换。']
    ],
    tech: ['HTML', 'CSS', 'JavaScript', 'Three.js', 'GSAP'],
    links: [['Visit website ↗', '访问网站 ↗', 'https://sgpolyco.vercel.app']]
  },
  health: {
    number: '04', category: ['Full-stack · Nov 2025 — Feb 2026', '全栈应用 · 2025.11 — 2026.02'],
    title: ['A game for good habits', '把好习惯，变成游戏'],
    summary: ['Daily tasks, a virtual economy and social play, built around healthy routines.', '围绕健康习惯，结合每日任务、虚拟经济与社交互动。'],
    details: [
      ['Architecture', '架构', 'Node.js, Express and MySQL in an MVC application, with reusable fetch and error-handling components.', '基于 Node.js、Express、MySQL 的 MVC 应用，封装可复用的请求与错误处理组件。'],
      ['Practice', '实践', 'Middleware, email verification, manual transaction rollback and security experiments around JWT storage and XSS. Integrated an AI API into the game.', '实践中间件、邮件验证、手动事务回滚，以及 JWT 存储和 XSS 安全实验；在游戏中接入 AI API。']
    ],
    tech: ['Node.js', 'Express', 'MySQL', 'JWT', 'MVC'],
    links: [['Open video demo ↗', '打开视频演示 ↗', 'https://www.youtube.com/watch?v=DEmrnIdOZjw']]
  },
  notes: {
    number: '05', category: ['Open knowledge · Mar 2026 — present', '知识分享 · 2026.03 — 至今'],
    title: ['Computing notes', '计算机学习笔记'],
    summary: ['Learning in the open. Passing useful knowledge along.', '公开学习，也把有用的知识传下去。'],
    details: [['Origin', '来源', 'Forked from Goh An Jun’s project. Credit to the original author and contributors.', 'Fork 自 Goh An Jun 的项目，保留对原作者及贡献者的署名。']],
    tech: ['GitHub', 'Documentation'],
    links: [['Read the notes ↗', '阅读笔记 ↗', 'https://github.com/YuYiYang07/computer_study_notes']]
  },
  flower: {
    number: '06', category: ['Deep learning', '深度学习'], title: ['Flower classification CNN', '花卉图像分类 CNN'],
    summary: ['A convolutional network learning to distinguish flowers.', '用卷积神经网络，学习区分花卉。'],
    details: [['Approach', '方法', 'A custom TensorFlow / Keras CNN with data augmentation and Dropout regularization.', '使用 TensorFlow / Keras 构建自定义 CNN，加入数据增强和 Dropout 正则化。']],
    tech: ['Python', 'TensorFlow', 'Keras', 'CNN'], links: []
  },
  statistics: {
    number: '07', category: ['Data analysis', '数据分析'], title: ['Statistical analysis', '统计分析'],
    summary: ['Exploring distributions, skewness and visual evidence.', '探索分布、偏度与可视化证据。'],
    details: [['Approach', '方法', 'Pandas and NumPy for analysis; Matplotlib and Seaborn for visualization.', '使用 Pandas 与 NumPy 分析数据，结合 Matplotlib、Seaborn 进行可视化。']],
    tech: ['Pandas', 'NumPy', 'Matplotlib', 'Seaborn'], links: []
  }
};

// Short personal accounts, kept separate from the factual record above.
Object.assign(window.ACADEMIC_PROJECTS.library, { story: [
  ['A library can record every loan and still struggle to answer a simple question: which books keep people coming back? In July 2026, I began leading a team of four to turn six tables and about 15,000 records into something useful for reporting. We clean the records in Python, organize them into a star-schema warehouse, and prepare them for MongoDB reports. Working in one shared database also taught us to agree on ownership and interfaces before writing over one another’s work.'],
  ['图书馆可以记下每一笔借阅，却未必能轻松回答：哪些书让读者一再回来？2026 年 7 月，我开始带领四人团队，把六张源表、约一万五千条记录整理成适合分析的数据。我们用 Python 清洗记录，构建星型数据仓库，再交给 MongoDB 生成报表。在共享数据库里协作，也让我们学会先约定每个人负责的部分和接口，避免彼此的改动相互覆盖。']
] });
Object.assign(window.ACADEMIC_PROJECTS.edge, { story: [
  ['For WRO 2025, Haotian, An Jun and I built a LEGO car that paired a Jetson Nano’s computer vision with an EV3’s control. Getting the two to talk was its own project: the older EV3 environment could not use our intended socket approach, so we connected them with JSON, shell scripts and SCP. Alongside that, I worked on YOLO training and explored TensorRT and ONNX deployment. We represented Singapore Polytechnic at the competition.'],
  ['为了参加 WRO 2025，我和 Haotian、An Jun 做了一辆 LEGO 小车：Jetson Nano 负责看，EV3 负责动。让它们交流本身就是一道题——旧版 EV3 环境无法使用原定的 socket 方案，我们便用 JSON、Shell 和 SCP 把两个控制器连接起来。我也参与 YOLO 训练，探索 TensorRT 与 ONNX 部署。最终，我们带着它代表新加坡理工学院参赛。']
] });
Object.assign(window.ACADEMIC_PROJECTS.spco, { story: [
  ['I play erhu in the Singapore Polytechnic Chinese Orchestra. Building our website was another way to contribute: a place for the people, performances and character of the group. I designed and developed it around paper, ink and small moments of movement, with two languages and a drawer that opens at the foot of the page. That last detail has followed me here.'],
  ['我在新加坡理工华乐团拉二胡，做网站则是另一种参与。我希望乐团在网上也有一个能容纳成员、演出和自身气质的地方，于是用纸、墨和适量的动态完成了设计与开发，加入双语切换，以及从页脚拉开的抽屉。最后这个小细节，也被我带到了这里。']
] });
Object.assign(window.ACADEMIC_PROJECTS.health, { story: [
  ['This project began with a question: could a game make healthy routines easier to return to? From November 2025 to February 2026, I built an MVC web application with Node.js, Express and MySQL, bringing daily tasks and an AI API into the game. Much of the learning happened behind the interface: email verification, reusable request handling, transaction rollback, and experiments with JWT storage and XSS.'],
  ['这个项目从一个问题开始：游戏能不能让人更愿意坚持健康习惯？2025 年 11 月到次年 2 月，我用 Node.js、Express 和 MySQL 构建 MVC 网页应用，把每日任务与 AI API 接进游戏。许多收获发生在界面背后：邮件验证、可复用的请求处理、事务回滚，以及围绕 JWT 存储和 XSS 的安全实验。']
] });
Object.assign(window.ACADEMIC_PROJECTS.notes, { story: [
  ['Good notes should travel beyond the person who wrote them. These computing notes began as a fork of Goh An Jun’s project, with credit kept for the original author and contributors. I continue working on them as a way to learn in the open and pass useful explanations on to the next person.'],
  ['好的笔记，应该走得比写下它的人更远。这份计算机学习笔记 Fork 自 Goh An Jun 的项目，保留对原作者和贡献者的署名。我继续整理它，既是公开记录自己的学习，也希望把有用的解释传给下一个需要的人。']
] });
Object.assign(window.ACADEMIC_PROJECTS.flower, { story: [
  ['A small study in teaching a network to recognize flowers. I built a convolutional model in TensorFlow and Keras, using image augmentation and Dropout to work on generalization. It became a practical way to connect the layers I was learning about with the images and predictions in front of me.'],
  ['一个教神经网络辨认花卉的小练习。我用 TensorFlow 和 Keras 构建卷积网络，通过图像增强与 Dropout 改善泛化，把课堂里学到的层结构，与眼前的图像和预测结果联系起来。']
] });
Object.assign(window.ACADEMIC_PROJECTS.statistics, { story: [
  ['Before choosing a model, I wanted to spend more time looking at the data itself. This work explores distributions and skewness with Pandas and NumPy, then uses Matplotlib and Seaborn to make those patterns visible. The plots are a way of asking better questions about what the numbers might mean.'],
  ['在选择模型之前，我想先多看一会儿数据本身。这个项目用 Pandas 和 NumPy 研究分布与偏度，再用 Matplotlib、Seaborn 把规律画出来。作图的过程，也是不断追问这些数字究竟意味着什么。']
] });
