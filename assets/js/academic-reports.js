/* Reports are grounded in the source files and saved outputs listed in docs/report-sources.md. */
(() => {
  const t = (en, zh) => [en, zh];
  const dimensions = {
    'library-pipeline.svg': [900, 345], 'library-schema.svg': [900, 440],
    'edge-system.svg': [900, 345], 'health-system.svg': [900, 345],
    'health-recovery.svg': [900, 355], 'spco-layers.svg': [900, 335],
    'notes-workflow.svg': [900, 315], 'flower-network.svg': [900, 325],
    'statistics-pipeline.svg': [900, 315], 'wro-validation.svg': [1000, 530],
    'wro-loss.svg': [1000, 530], 'flower-validation.svg': [1000, 530],
    'flower-gap.svg': [1000, 530], 'wro-predictions.jpg': [1920, 1920],
    'wro-confusion.png': [3000, 2250], 'spco-website.webp': [1440, 960],
    'health-website.webp': [1440, 960], 'flower-notebook-67.png': [590, 576],
    'statistics-notebook-113.png': [562, 455], 'statistics-notebook-125.png': [752, 470]
  };
  const fig = (src, caption, source) => ({ src: `assets/reports/${src}`, caption, source, dimensions: dimensions[src] });
  window.ACADEMIC_REPORTS = {
    library: {
      lead: t('Turning a library’s transaction history into a model that can answer questions about borrowing, lateness and membership.', '把图书馆的交易记录，转化为能回答借阅、逾期与会员行为问题的分析模型。'),
      sections: [
        { title: t('From records to questions', '从记录，到问题'), paragraphs: [
          t('I led a four-person data-engineering project using six source tables and approximately 15,000 records. The operational system recorded individual events well; our job was to give reporting a consistent structure and a repeatable path from source records to analytical queries.', '我负责一个四人数据工程项目，处理六张源表、约一万五千条记录。业务系统擅长记录单笔事件；我们的任务是建立一致的分析结构，让数据能够沿着可重复的流程，从业务记录走到分析查询。')
        ], tabs: [
          { label: t('Pipeline', '数据流程'), figure: fig('library-pipeline.svg',t('The end-to-end path, reconstructed from the project description and source structure.', '根据项目资料与源码结构重绘的端到端数据流程。'),'Python ETL · MySQL warehouse · MongoDB reporting') },
          { label: t('Data model', '数据模型'), figure: fig('library-schema.svg',t('One fact table and four dimensions. The fact grain is one completed loan.', '一张事实表、四张维度表；事实粒度是一笔已归还的借阅。'),'DW_create.sql') }
        ] },
        { title: t('Choose the grain before the query', '先定义粒度，再写查询'), paragraphs: [
          t('Loan_Fact keeps both borrow and return timestamps. Duration uses a decimal field so a loan shorter than one day does not disappear through integer rounding. The borrower’s age is stored at the time of the loan, rather than recalculated as the member gets older.', 'Loan_Fact 同时保留借出与归还时间。借阅时长使用小数，避免不足一天的记录被整数取整抹去。借阅者年龄按事件发生时计算并存入事实表，而不是随会员当前年龄变化。'),
          t('Book attributes are denormalized onto each physical copy. Staff uses current-value, Type 1 semantics. Member_Dim is prepared for Type 2 history with effective dates and a current flag; the initial load contains current versions, which is different from having a complete history of membership changes.', '图书属性反规范化到每个实体副本上；员工维度保存当前值，采用 Type 1 语义。会员维度通过生效日期与当前标志为 Type 2 历史记录预留结构；初次载入的是当前版本，并不等于已经拥有完整的会员变更历史。')
        ] },
        { title: t('An average needs its denominator', '平均值，必须保留分母'), paragraphs: [
          t('The project includes a useful counterexample: storing monthly averages and averaging them again gives each month equal weight, even when loan counts differ. The aggregate tables keep the duration sum and the loan count instead, so later roll-ups preserve the underlying weighting.', '项目中专门做了一个反例：先存月平均值，再对这些平均值求平均，会把借阅量不同的月份等权处理。聚合表因此保存时长总和与借阅次数，让后续汇总仍然保留正确的权重。')
        ], code: 'SELECT Genre,\n       SUM(Total_Duration) / SUM(Loan_Count) AS Avg_Duration\nFROM Agg_Right\nGROUP BY Genre;', codeSource: 'avg_wrong_analysis.sql · selected query',
          table: { headers: t(['Stored quantity','Can it be summed across periods?'],['保存的量','能否跨时间段直接相加？']), rows: [
            t(['Loan count / total duration','Yes, for disjoint partitions.'],['借阅次数／总时长','可以，前提是分区互不重叠。']),
            t(['Average duration','Recompute from total duration and count.'],['平均时长','由总时长和总次数重新计算。']),
            t(['Distinct book count','No: a title can appear in several periods.'],['不同书目数','不可以；同一本书可能出现在多个时期。'])
          ] }
        },
        { title: t('Coordination is part of the system', '协作也是系统的一部分'), paragraphs: [
          t('The shared AWS EC2 environment made ownership important. I split the pipeline into stages with named owners and agreed interfaces so changes stopped overwriting one another. The SQL also includes profiling queries and aggregate comparisons. A reproducible timing export would be the next piece of evidence for any speed-up claim; this report focuses on the implemented model and correctness checks.', '共用 AWS EC2 环境，让责任边界变得很重要。我把流程拆成明确负责的阶段，提前约定命名和接口，减少改动相互覆盖。项目还包含查询 profiling 与聚合结果比较脚本；若要量化加速效果，下一步应保存可复现的计时输出。这里展示的是已经实现的数据模型和正确性检查。')
        ] }
      ], sources: ['DW_create.sql','PartF_report/avg_wrong_analysis.sql','PartF_report/distinct_wrong_analysis.sql','PartF_report/time_analysis.sql','User-provided project record']
    },
    edge: {
      lead: t('A competition robot split across two computers: one for perception, one for reliable physical control.', '一台由两套计算设备协作的竞赛机器人：一套负责感知，一套负责物理控制。'),
      sections: [
        { title: t('Make two controllers cooperate', '让两个控制器协同'), paragraphs: [
          t('For WRO 2025, I worked with Haotian and An Jun on a LEGO robot combining Jetson Nano vision with EV3 motion and arm control. The older EV3 environment could not support our intended socket approach. A file-transfer bridge gave the two sides an inspectable way to exchange commands and status.', '在 WRO 2025 项目中，我与 Haotian、An Jun 合作，将 Jetson Nano 的视觉处理与 EV3 的行驶、机械臂控制组合起来。旧版 EV3 环境无法支持原定的 socket 方案，文件传输桥接便成了两端交换指令与状态、也便于检查的一种方式。')
        ], figures: [fig('edge-system.svg',t('The communication boundary separates perception from mission execution.', '通信边界把视觉感知与任务执行分开。'),'comm.py · jetson_main.py · drive.py · arm.py')] },
        { title: t('What the training record shows', '训练记录实际说明了什么'), paragraphs: [
          t('The archived lego_yolov11_custom experiment contains 143 epochs, using 640-pixel inputs, batch size 8 and AdamW. Its best recorded mAP@0.5 is 0.79995 at epoch 114. The final epoch is lower at 0.75563. That difference makes checkpoint selection more meaningful than simply taking the last training state.', '归档的 lego_yolov11_custom 实验包含 143 轮，使用 640 像素输入、batch size 8 和 AdamW。记录中的最高 mAP@0.5 为第 114 轮的 0.79995，最后一轮则为 0.75563。这说明选择 checkpoint 比直接拿最后一个训练状态更有意义。')
        ], tabs: [
          { label: t('Validation', '验证指标'), figure: fig('wro-validation.svg',t('Every point comes from the saved training CSV; the two curves use different IoU thresholds.', '全部点均来自保存的训练 CSV；两条曲线采用不同的 IoU 评估条件。'),'lego_yolov11_custom/results.csv') },
          { label: t('Loss', '损失曲线'), figure: fig('wro-loss.svg',t('Box-loss traces from the same run, without interpolation or synthetic points.', '同一次实验的 box loss 记录，没有插补或虚构测量点。'),'lego_yolov11_custom/results.csv') }
        ] },
        { title: t('Look beyond a single score', '不只看一个分数'), paragraphs: [
          t('The stricter mAP@0.5:0.95 at the best mAP@0.5 epoch is 0.44646. The gap points to localization quality as a useful area to inspect. Prediction mosaics and a normalized confusion matrix make the remaining errors more tangible than a headline metric alone.', '在 mAP@0.5 最佳轮次，更严格的 mAP@0.5:0.95 为 0.44646。这个差距提示我们继续检查定位质量。预测拼图与归一化混淆矩阵，则让剩余错误比一个标题分数更具体。')
        ], figures: [
          fig('wro-predictions.jpg',t('Saved validation predictions on the competition field.', '竞赛场地上的验证预测输出。'),'val_batch0_pred.jpg'),
          fig('wro-confusion.png',t('Class-level errors from the same experiment archive.', '同一实验归档中的类别混淆情况。'),'confusion_matrix_normalized.png')
        ], gallery: true },
        { title: t('The engineering trade-off', '工程上的取舍'), paragraphs: [
          t('File transfer made the handoff debuggable and compatible with the available environment, at the cost of polling and transfer overhead. I also explored TensorRT and ONNX deployment, but these training curves measure visual detection—not Jetson latency or end-to-end mission success. Those require separate on-device measurements.', '文件传输让交接过程更容易调试，也适配了现有环境；代价是轮询与传输开销。我还探索了 TensorRT 与 ONNX 部署，但这些训练曲线衡量的是视觉检测，不是 Jetson 延迟或整场任务成功率，后两者需要单独的设备实测。')
        ] }
      ], sources: ['WRO2025_ComputerSC/comm.py','runs/train/lego_yolov11_custom/args.yaml','runs/train/lego_yolov11_custom/results.csv'], downloads: [{label:t('Training data (CSV)','训练数据（CSV）'),href:'assets/reports/wro-training.csv'}]
    },
    spco: {
      lead: t('An online home for the orchestra I play in, built around its own visual identity and the people who keep it alive.', '为我所在的华乐团建一个线上空间，围绕它自己的视觉气质，以及让乐团持续运转的人。'),
      sections: [
        { title: t('A website with a sense of place', '让网站有自己的气质'), paragraphs: [
          t('As erhu principal and quartermaster, I already worked with the orchestra’s people and instruments. Designing its website was another way to contribute. The visual language uses calligraphy, paper and restrained movement, with a torn-paper drawer at the foot of the page.', '作为二胡首席和乐器管理员，我平时就在与乐团成员、乐器打交道。设计网站是另一种参与方式：以书法、纸张和克制的动态构成视觉语言，并把撕纸边缘的抽屉放在页脚。')
        ], figures: [fig('spco-website.webp',t('The live SPCO homepage, captured from the deployed site.', '从已部署网站截取的 SPCO 首页。'),'sgpolyco.vercel.app · captured 2026-09-18')] },
        { title: t('Separate content from the moment of interaction', '区分内容与交互发生的时刻'), paragraphs: [
          t('Home, sections and works remain recognizable page destinations. The visual layer ties them together; the drawer concentrates secondary navigation and contact information in one recurring interaction. Language switching belongs to the interface state, while the artwork carries the identity.', '首页、声部与作品保留清晰的页面入口。视觉层将它们联系起来；抽屉则把次级导航与联系信息集中到一个重复出现的交互中。语言切换属于界面状态，美术负责承载身份。')
        ], figures: [fig('spco-layers.svg',t('A design decomposition of the implemented pages and interactions.', '根据实际页面与交互重绘的设计分层。'),'public/index.html · public/works.html · shared drawer')] },
        { title: t('What I would evaluate next', '下一步如何评估'), paragraphs: [
          t('The implementation demonstrates the visual system and navigation on a working site. The next useful measurements are interaction latency on a modest phone, keyboard access through the drawer, and consistency when language changes alter line lengths. A visually successful desktop capture answers only one of those questions.', '实际网站展示了视觉系统与导航如何共同工作。下一步更值得测量的是普通手机上的交互延迟、抽屉的键盘操作，以及切换语言导致文本长度变化后的稳定性。一张好看的桌面截图，只回答了其中一部分问题。')
        ], table: { headers:t(['Layer','Implementation focus'],['层次','实现重点']),rows:[
          t(['Content','Distinct pages for the orchestra, sections and works.'],['内容','乐团、声部与作品各有明确入口。']),
          t(['Motion','Three.js and GSAP enhance the visual experience.'],['动态','Three.js 与 GSAP 增强视觉体验。']),
          t(['Identity','Calligraphy, paper texture and the repeating footer drawer.'],['身份','书法、纸张纹理与贯穿页面的抽屉页脚。'])
        ] } }
      ],sources:['SPCO-website/public/index.html','SPCO-website/public/works.html','Live homepage capture']
    },
    health: {
      lead: t('GoodFarm turns healthy routines into challenges and rewards. The interesting engineering lives in the state changes behind each action.', 'GoodFarm 把健康习惯转化为挑战和奖励；真正值得展开的工程细节，在每次操作背后的状态变化里。'),
      sections:[
        {title:t('A small game with persistent state','一个需要保存状态的小游戏'),paragraphs:[
          t('Built from November 2025 to February 2026, the application uses Node.js, Express and MySQL. Challenges connect to rewards and a farming game, with reusable request and error components in the browser. The home screen is intentionally simple; the backend has to carry the rules.', '项目于 2025 年 11 月到次年 2 月开发，采用 Node.js、Express 与 MySQL。挑战连接奖励和农场玩法，浏览器端封装了可复用的请求与错误组件。首页可以很简单，规则则要由后端承担。')
        ],figures:[fig('health-website.webp',t('The original GoodFarm frontend, rendered from the project’s local index.html.', '从项目原始 index.html 渲染的 GoodFarm 前端首页。'),'bed-ca2-YuYiYang07/public/index.html · frontend capture')]},
        {title:t('One request, several responsibilities','一个请求，多种责任'),paragraphs:[
          t('Routes compose middleware for identity, input checks and challenge-specific rules before calling a controller. Models hold the MySQL access. AI-backed checks are one step in this flow, alongside deterministic checks; they do not replace the application’s ordinary validation.', '路由先组合身份、输入和挑战规则相关的中间件，再调用控制器；模型层负责 MySQL 访问。AI 检查只是其中一步，与确定性的规则检查并行存在，并不替代应用本身的校验。')
        ],figures:[fig('health-system.svg',t('The MVC request path reconstructed from routes, middleware and controllers.', '根据路由、中间件与控制器重绘的 MVC 请求路径。'),'challengeRoutes.js · challengeController.js')]},
        {title:t('A failed second write needs a plan','第二次写入失败之后'),paragraphs:[
          t('Creating a challenge and deducting its reward budget are separate operations. The controller attempts to delete the new challenge if the deduction fails. That is a compensating action: it makes failure handling explicit, but it is not the same as an atomic database transaction.', '创建挑战与扣除奖励预算是两次独立操作。控制器在扣除失败时尝试删除刚创建的挑战。这属于补偿操作：它显式处理失败，但不等同于数据库层面的原子事务。')
        ],figures:[fig('health-recovery.svg',t('A simplified failure branch from createChallenge; the compensation can also fail.', 'createChallenge 的简化失败分支；补偿本身也可能失败。'),'src/controllers/challengeController.js')],paragraphsAfter:[
          t('A next iteration would put the related writes inside a real transaction and test concurrent reward updates. The current version is valuable precisely because the failure paths, JWT storage choices and XSS experiments are visible parts of the learning record.', '下一次迭代应把相关写入纳入真正的事务，并测试并发奖励更新。当前版本的价值，也在于失败路径、JWT 存储选择与 XSS 实验，都清楚地留在了学习记录里。')
        ]}
      ],sources:['public/index.html','src/routes/challengeRoutes.js','src/controllers/challengeController.js','src/controllers/gamificationController.js']
    },
    notes: {
      lead:t('A growing collection of computing notes, with executable examples where a written explanation alone is not enough.','持续整理的计算机笔记；当文字解释不够时，就配上可以运行的小例子。'),
      sections:[
        {title:t('Knowledge that can be revisited','让知识可以被重新找到'),paragraphs:[
          t('This repository began as a fork of Goh An Jun’s project. I retain that attribution and continue organizing material by topic. The directory structure makes the scope concrete: AI, computer systems, data, algorithms, data structures, programming languages and web development.', '这个仓库 Fork 自 Goh An Jun 的项目。我保留来源署名，并继续按主题组织材料。目录清楚地呈现了范围：AI、计算机系统、数据、算法、数据结构、编程语言与 Web 开发。')
        ],code:'computer_study_notes/\n├── AI/\n├── computer_systems/\n├── Data/\n├── programming_algorithms/\n├── programming_data_structures/\n├── programming_languages/\n└── webdev/',codeSource:'Actual repository directories'},
        {title:t('A loop between reading and doing','在阅读和动手之间循环'),figures:[fig('notes-workflow.svg',t('The editorial workflow the notes are intended to support.', '这些笔记希望支持的学习与整理流程。'),'Documentation workflow · conceptual diagram')],paragraphs:[
          t('I treat an example as a small explanation with something observable: an input, an operation and an output. The useful question is whether a reader can reproduce that observation and adapt the example, rather than how many pages the repository contains.', '我把示例看作一种可以观察的解释：有输入、有操作、有输出。重要的问题是，读者能否复现观察结果并修改例子，而不是仓库里一共有多少页。')
        ]},
        {title:t('Maintenance matters','持续维护也很重要'),paragraphs:[
          t('The README describes a mixture of executable code and Markdown notes. As the collection grows, version assumptions and source attribution need to stay close to the examples. This is a documentation project; it does not claim learner outcomes or repository-wide execution coverage.', 'README 将内容描述为可执行代码与 Markdown 笔记的组合。随着材料增长，版本假设与来源署名也需要留在示例附近。这是一个知识整理项目，不以未经测量的学习成效或全仓库运行覆盖率作为成果。')
        ]}
      ],sources:['computer_study_notes/README.md','Repository directory listing','Fork attribution supplied by the author']
    },
    flower: {
      lead:t('A flower classifier became a practical study of overfitting: almost perfect training accuracy was not the result I needed.','一个花卉分类器，最终变成了关于过拟合的实际练习：几乎完美的训练准确率，并不是我真正需要的结果。'),
      sections:[
        {title:t('Start with a readable model','从容易理解的模型开始'),paragraphs:[
          t('The notebook uses 180 × 180 RGB inputs and five classes. Its convolution blocks grow from 16 to 32 to 64 channels, followed by a 128-unit dense layer and logits. Both experiments use the same 90/10 directory split with seed 111, trained for 30 epochs.', 'Notebook 使用 180 × 180 RGB 输入和五个类别。卷积块通道数依次为 16、32、64，随后连接 128 单元全连接层和 logits。两次实验均使用 seed 111 的 90/10 目录划分，各训练 30 轮。')
        ],figures:[fig('flower-network.svg',t('The regularized version adds augmentation and two Dropout(0.2) layers.', '正则化版本加入数据增强，以及两个 Dropout(0.2) 层。'),'图像分类系统.ipynb · cells 66 and 68')]},
        {title:t('Generalization, rather than memorization','泛化，比记住训练集更重要'),paragraphs:[
          t('At the final epoch, the baseline reaches 99.97% training accuracy but only 68.12% validation accuracy. With augmentation and Dropout, the final values are 81.62% and 77.93%. The train–validation gap narrows from 31.85 to 3.69 percentage points in these saved runs.', '最后一轮，基线模型训练准确率达到 99.97%，验证准确率却只有 68.12%。加入增强和 Dropout 后，两者分别为 81.62% 与 77.93%。在这两次保存的实验中，训练—验证差距从 31.85 缩小到 3.69 个百分点。')
        ],tabs:[
          {label:t('Validation','验证表现'),figure:fig('flower-validation.svg',t('The regularized run’s best validation accuracy is 77.93%, versus 69.48% for the baseline.', '正则化实验的最佳验证准确率为 77.93%，基线为 69.48%。'),'Saved training outputs · cells 52 and 71')},
          {label:t('Generalization gap','泛化差距'),figure:fig('flower-gap.svg',t('Solid lines are training accuracy; dashed lines are validation accuracy.', '实线为训练准确率，虚线为验证准确率。'),'Saved training outputs · cells 52 and 71')}
        ]},
        {title:t('What changes at the input','输入端发生了什么'),figures:[fig('flower-notebook-67.png',t('The notebook’s saved augmentation grid, using flip, rotation, contrast and zoom.', 'Notebook 保存的数据增强网格，包含翻转、旋转、对比度变化与缩放。'),'Original notebook output · cell 67')],paragraphs:[
          t('This is evidence from two single runs on one validation split, not a multi-seed benchmark. It supports a concrete lesson about the observed overfitting. A stronger comparison would repeat the experiment and reserve an untouched test set before choosing configurations.', '这些证据来自同一验证划分上的两次单次实验，不是多随机种子基准测试。它支持的是一个关于已观察到的过拟合的具体结论。更严谨的比较，需要重复实验，并在选配置之前留出未触碰的测试集。')
        ]}
      ],sources:['图像分类系统.ipynb · dataset split','Notebook cells 34, 52, 66, 68 and 71'],downloads:[{label:t('Recorded training data (JSON)','保存的训练记录（JSON）'),href:'assets/reports/flower-training.json'}]
    },
    statistics: {
      lead:t('An exploratory analysis of job postings, asking what salary distributions can tell us—and what their labels leave unresolved.','围绕招聘数据的探索性分析：薪资分布能告诉我们什么，标签背后又留下了哪些疑问。'),
      sections:[
        {title:t('Make the comparisons meaningful','让比较有意义'),paragraphs:[
          t('The PDAS notebook works from posting CSVs, cleans the data and creates a common hourly-salary field before examining a technology-focused subset. Grouping happens after the units are aligned; otherwise a difference between annual and hourly figures can look like a difference between jobs.', 'PDAS notebook 从招聘 CSV 出发，清洗数据，并在查看技术岗位子集前建立统一的每小时薪资字段。先统一单位，再做分组，否则年薪和时薪的差异，很容易被误读成岗位之间的差异。')
        ],figures:[fig('statistics-pipeline.svg',t('A methodological summary of the analysis notebook.', '对实际分析 notebook 方法流程的概括。'),'PDAS CA1 notebook')]},
        {title:t('Read the distribution before the ranking','先读分布，再读排名'),figures:[fig('statistics-notebook-113.png',t('The original histogram of the filtered technology-posting salary field.', '筛选后的技术岗位时薪字段原始直方图。'),'Original notebook output · cell 113')],paragraphs:[
          t('A histogram preserves the shape that a single average would hide. The notebook then compares state-level salary distributions with box plots. Those views answer different questions: where observations concentrate, how wide a group is, and whether a median sits inside a small or heterogeneous sample.', '直方图保留了单个均值会掩盖的形状；之后，notebook 又用箱线图比较不同州的薪资分布。这些视角回答不同的问题：观察值集中在哪里、组内差异多大，以及一个中位数来自很小的样本，还是异质性很强的群体。')
        ]},
        {title:t('A geographic label is not an explanation','地理标签，不等于解释'),figures:[fig('statistics-notebook-125.png',t('A saved state comparison. This is a description of the filtered dataset, not a representative labour-market ranking.', '保存的州别比较图。它描述的是筛选后数据，不是具有代表性的劳动力市场排名。'),'Original notebook output · cell 125')],paragraphs:[
          t('Remote-work labels, company registration and unequal sample sizes complicate a geographic reading. The notebook raises these as possible explanations; the plots alone cannot establish which mechanism caused a ranking. Keeping that distinction makes the analysis more useful than treating every pattern as a conclusion.', '远程工作标签、公司注册地与不均衡的样本量，都让地理解释变得复杂。Notebook 将它们作为可能的解释提出；仅凭这些图，无法确定某种机制导致了排名。区分观察与解释，比把每个图形模式直接当作结论更有价值。')
        ]}
      ],sources:['PDAS CA1 notebook · cleaning and hourly salary field','Original outputs from cells 113 and 125']
    }
  };
})();
