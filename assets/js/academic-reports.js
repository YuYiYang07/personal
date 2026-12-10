/* Long-form project reports, rendered by academic-report.js.
 * Every claim and number here traces to the source files listed in docs/report-sources.md.
 * Each report is a list of sections; each section is an ordered list of blocks:
 *   p(en, zh)                     paragraph
 *   stats([...])                  a row of headline numbers (counted up on entry)
 *   chart({...})                  an interactive chart; views are drawn by academic-charts.js
 *   fig(file, caption, source)    a diagram, screenshot or saved notebook output
 *   gallery([fig, fig])           two figures side by side
 *   table({headers, rows}) / code(text, source)
 */
(() => {
  const t = (en, zh) => [en, zh];
  const p = (en, zh) => ({ type: 'p', text: [en, zh] });
  const stats = items => ({ type: 'stats', items });
  const stat = (n, decimals, label, suffix = '') => ({ n, decimals, label, suffix });
  const chart = spec => ({ type: 'chart', ...spec });
  const view = (key, en, zh) => ({ key, label: [en, zh] });
  const fig = (file, caption, source, size, options = {}) => ({ type: 'figure', src: `assets/reports/${file}`, caption, source, size, ...options });
  const gallery = figures => ({ type: 'gallery', figures });
  const table = (headers, rows) => ({ type: 'table', headers, rows });
  const code = (text, source) => ({ type: 'code', text, source });

  window.ACADEMIC_REPORTS = {
    library: {
      lead: t('Designing the path from an individual loan to a useful analytical question—and deciding which answers are worth precomputing.',
        '设计从一笔借阅记录走到一个有用分析问题的路径，并判断哪些答案值得预先算好。'),
      sections: [
        { title: t('My work started with the model', '我的工作，从模型开始'), blocks: [
          p('I led a four-person project around a library’s six-table operational database. My work centred on the warehouse design, the reasons behind its fields and relationships, and an individual study of materialized aggregates.',
            '我负责一个四人项目，围绕图书馆的六表业务数据库展开。我的工作重点是数据仓库设计、字段与关系背后的理由，以及物化聚合的个人研究。'),
          stats([stat(500, 0, t('titles', '种书目')), stat(1265, 0, t('physical copies', '个实体副本')), stat(301, 0, t('members', '位会员')), stat(12344, 0, t('loans', '笔借阅'))]),
          p('Of those loans, 12,343 have a return timestamp and enter the completed-loan fact. The one still open stays in the operational system.',
            '其中 12,343 笔有归还时间，进入已完成借阅事实表；仍未归还的一笔留在业务系统里。')
        ] },
        { title: t('OLTP: preserve the identity of each transaction', 'OLTP：保留每笔交易的身份'), blocks: [
          p('The supplied operational schema is the starting point. Book describes a title; BookCopy identifies a physical copy through (BookID, CopySeqNo). Loan refers to that composite key, a member and a staff member. Its four-column primary key distinguishes repeated borrowing of the same copy over time.',
            '课程提供的业务模型是起点。Book 描述书目，BookCopy 用 (BookID, CopySeqNo) 标识具体副本。Loan 引用这个复合键，同时关联会员与员工；四列联合主键区分同一副本在不同时间发生的借阅。'),
          p('MembershipTier has two roles: the tier a member holds and the minimum tier a book requires. ReturnDatetime stays nullable because the operational system must retain loans still in progress.',
            'MembershipTier 有两个角色：会员拥有的等级，以及图书要求的最低等级。ReturnDatetime 允许为空，因为业务系统必须保留尚未归还的借阅。'),
          fig('library-oltp-erd.svg', t('The operational ERD with actual fields, primary and foreign keys, and relationship cardinalities.', '业务 ERD：实际字段、主外键与关系基数。'), 'OLTP_create.sql · supplied operational schema', [1240, 890], { zoom: true })
        ] },
        { title: t('OLAP: one completed loan, four dimensions', 'OLAP：一笔已完成借阅，四个维度'), blocks: [
          p('I designed Loan_Fact around one completed loan. Integer surrogate keys connect it to Member_Dim, Staff_Dim, BookCopy_Dim and Date_Dim. A unique constraint on (BookCopy_SK, Borrow_Datetime) prevents two facts from claiming the same copy at the same start time.',
            '我把 Loan_Fact 的粒度定义为一笔已完成借阅，通过整数代理键连接会员、员工、副本和日期四个维度。(BookCopy_SK, Borrow_Datetime) 的唯一约束，防止两条事实占用同一副本的同一借出时刻。'),
          fig('library-olap-erd.svg', t('The implemented star schema. Full timestamps coexist with the day-level borrow-date key.', '实际实现的星型模型；完整时间戳与按天的借出日期键并存。'), 'DW_create.sql · warehouse design', [1310, 1270], { zoom: true }),
          p('Book attributes are denormalized into the copy dimension; membership-tier attributes sit inside Member_Dim. This accepts repeated descriptive data in exchange for direct reporting joins. The copy grain still allows title-level analysis through Book_ID.',
            '图书描述反规范化到副本维度，会员等级属性则纳入 Member_Dim。这里接受描述性数据的适量重复，换取直接的分析连接路径。副本粒度仍能通过 Book_ID 支持书目级分析。')
        ] },
        { title: t('Every field should earn its place', '每个字段，都需要一个理由'), blocks: [
          table(t(['Design choice', 'Reason and boundary'], ['设计选择', '理由与边界']), [
            t(['Member → Type 2-ready', 'Member_ID can repeat across versions; (Member_ID, Start_Date) is unique. The initial load contains one current version per member.'], ['会员 → 预留 Type 2', 'Member_ID 可以跨版本重复，(Member_ID, Start_Date) 唯一；初次载入每人一个现行版本。']),
            t(['Staff → Type 1', 'Current staff descriptors answer the reporting questions. Staff_ID stays unique.'], ['员工 → Type 1', '当前员工描述已满足分析需求，Staff_ID 保持唯一。']),
            t(['Age → the fact', 'Member_Age_At_Loan belongs to the event; it should not change as the member gets older.'], ['年龄 → 放在事实表', 'Member_Age_At_Loan 属于借阅发生时刻，不随会员今天的年龄变化。']),
            t(['Duration → DECIMAL(6,2)', 'Preserve sub-day durations. Full timestamps make the calculation traceable.'], ['时长 → DECIMAL(6,2)', '保留不足一天的精度，完整时间戳让计算可以被追溯。']),
            t(['One calendar role', 'Borrow_Date_SK supports the chosen groupings. A return-date role can be added when return-calendar analysis is needed.'], ['一个日历角色', 'Borrow_Date_SK 支持当前分组；需要归还日历分析时，再扩展相应角色。']),
            t(['Continuous calendar', '4,018 dates from 2020–2030. A LEFT JOIN keeps days with no loans in the denominator.'], ['连续日历', '2020–2030 年共 4,018 天；LEFT JOIN 让零借阅日期也进入分母。'])
          ]),
          p('A history-ready structure is only part of the work. The saved ETL joins the current member version. Historical tier reporting would also need version capture and an event-time lookup.',
            '支持历史的结构只是其中一步。保存的 ETL 连接当前会员版本；真正的历史等级分析，还需要采集版本变更，并按借阅时刻匹配对应版本。')
        ] },
        { title: t('Read the data through the design', '透过模型，读懂数据'), blocks: [
          p('Research Journal accounts for 2,093 completed loans, followed by Children and Science. Across all genres, 1,045 loans were returned late: 8.47%. Every view below uses the same completed-loan population, so the denominator stays consistent.',
            'Research Journal 有 2,093 笔已完成借阅，其后是 Children 和 Science。所有类别合计 1,045 笔逾期归还，占 8.47%。下面每个视图都使用同一个已完成借阅总体，分母保持一致。'),
          chart({
            title: t('Completed loans in the archived load', '归档数据中的已完成借阅'),
            views: [view('library-genres', 'By genre', '按类别'), view('library-returns', 'Return timing', '归还情况'), view('library-calendar', 'Calendar', '日历')],
            caption: t('Recomputed from the archived, cleaned INSERT statements (12,343 completed loans). The calendar view divides loans by every matching calendar day in 2020–2025, including days with no loans.',
              '由归档的清洗后 INSERT 记录重新计算（12,343 笔已完成借阅）。日历视图把借阅数除以 2020–2025 年所有对应日期，包括没有借阅的日子。'),
            source: 'OLTP_insert.sql · library-evidence.json',
            download: 'assets/reports/library-evidence.json'
          }),
          p('The calendar makes the design tangible. The 2,192-day study period contains 602 zero-loan days, while 8,614 completed loans begin on weekends (69.79%). Counting only active dates would inflate daily rates; a complete calendar keeps those quiet days in the calculation.',
            '日历视图让连续日历的价值变得具体：2,192 天观察区间里有 602 天没有借阅；8,614 笔已完成借阅发生在周末，占 69.79%。只数有借阅的日期会夸大日均量，完整日历让这些安静的日子也进入计算。')
        ] },
        { title: t('Materialized views through aggregate tables', '用聚合表实现物化视图思路'), blocks: [
          p('My individual study used MySQL 8.0.43, which has no native materialized views, so I stored precomputed results in aggregate tables. Agg_Genre keeps Loan_Count, Total_Duration and Late_Count per genre; Agg_DayOfWeek keeps the weekday, a weekend flag, the calendar-day count and additive measures. Q5 and Q8 share ten genre rows; Q2 uses seven weekday rows.',
            '我的个人研究使用 MySQL 8.0.43，它没有原生物化视图，所以我用聚合表保存预计算结果：Agg_Genre 按类别保留次数、时长总和与逾期次数；Agg_DayOfWeek 保留星期、周末标记、日历天数及可加度量。Q5、Q8 共用十行类别聚合，Q2 使用七行星期聚合。'),
          p('Grain also limits what a summary can answer. Once weekday and member keys are discarded, genre-level rows cannot answer those questions. The matrix makes that boundary visible before a faster query replaces the original one.',
            '粒度也限定了聚合能回答的问题。丢弃星期和会员键之后，类别聚合就无法回答这些维度上的问题。覆盖矩阵把这个边界明确下来，避免只因为查询更快，就把它当成通用替代。'),
          fig('library-query-coverage.svg', t('Questions each storage grain can still answer: a design capability matrix.', '各存储粒度仍能回答的问题：一张设计能力矩阵。'), 'create_AggRenre.sql · create_AggDayOfWeek.sql', [1000, 490])
        ] },
        { title: t('The experiment: time, space and comparability', '实验：时间、空间与可比性'), blocks: [
          p('The experiment replicated the 12,343 facts 64 times into a 789,952-row benchmark table, with dimensions unchanged, and timed three report queries against the base table and against the aggregates.',
            '实验把 12,343 条事实复制 64 倍，构成 789,952 行基准表，维度保持不变，再分别对基础表和聚合表执行三条报表查询并计时。'),
          chart({
            title: t('Server-side query time, base table vs aggregate', '服务端查询耗时：基础表与聚合表'),
            views: [view('library-queries', 'Query time', '查询耗时'), view('library-storage', 'Storage', '存储')],
            caption: t('Single recorded SHOW PROFILES observations on one machine (MySQL 8.0.43, warm buffer pool, no concurrent load); not repeated-run averages. The time axis is logarithmic so both scales stay visible. Storage is DATA_LENGTH rounded to two decimals and excludes indexes.',
              '单机、暖缓存、无并发条件下 SHOW PROFILES 保存的单次观测（MySQL 8.0.43），不是多次运行的平均值。时间轴为对数刻度，让两个量级都能看见。存储为 DATA_LENGTH，保留两位小数，不含索引。'),
            source: 'CA2 individual report · original SHOW PROFILES and storage captures'
          }),
          p('Replication preserves the distribution without adding distinct members or books. What the experiment demonstrates is replacing a scan and join with a small precomputed read, not a production guarantee. TABLE_ROWS in the captured metadata is an InnoDB estimate.',
            '复制保留了原分布，并未增加不同会员或书目数量。实验呈现的是“扫描和连接”变为“小规模预计算读取”的效果，而不是生产环境的保证。截图元数据里的 TABLE_ROWS 是 InnoDB 的估算值。')
        ] },
        { title: t('Faster is useful only if the answer survives', '加速之后，答案仍要正确'), blocks: [
          p('I tested two unsafe roll-ups. Averaging monthly averages gives equal weight to months with different loan counts, producing a plausible but incorrect value. Storing the sum and the count preserves the weighting.',
            '我测试了两种不安全的上卷。对月平均值再次取平均，会把借阅量不同的月份等权处理，产生一个看似合理的错误。保存总和与次数，才能保留正确的权重。'),
          table(t(['Genre', 'SUM ÷ COUNT', 'AVG of monthly AVGs'], ['类别', '总和 ÷ 次数', '月均值再平均']), [
            t(['Business', '8.9279 days', '8.7039 days'], ['Business', '8.9279 天', '8.7039 天']),
            t(['Research Journal', '9.2618 days', '9.2007 days'], ['Research Journal', '9.2618 天', '9.2007 天'])
          ]),
          code('SELECT Genre,\n       SUM(Total_Duration) / SUM(Loan_Count) AS Avg_Duration\nFROM Agg_Right\nGROUP BY Genre;', 'avg_wrong_analysis.sql · weighted roll-up'),
          p('Distinct counts fail differently. A monthly distinct count answers a question at that month’s grain; adding it across months loses the identities needed to remove overlaps.',
            '去重计数的错误方式不同。月度去重计数可以回答该月的问题，但跨月相加时，已经丢失了消除重叠所需的身份信息。'),
          chart({
            title: t('Distinct titles: exact count vs summed monthly counts', '不同书目数：精确计数与月度计数相加'),
            views: [view('library-distinct', 'Distinct titles', '不同书目')],
            caption: t('Research Journal has 96 distinct titles; adding monthly distinct counts reports 1,265. An exact cross-month count needs the original identities or a representation that preserves them.',
              'Research Journal 实际有 96 种书目，把月度去重数相加却得到 1,265。精确的跨月去重，需要原始身份或能保留这些身份的表示。'),
            source: 'distinct_wrong_analysis.sql · recomputed from archived data'
          })
        ] },
        { title: t('Refresh is part of the design', '刷新，也是设计的一部分'), blocks: [
          p('I compared triggers, frequent polling and a batch-aligned rebuild. For the study’s daily warehouse update, rebuilding after ETL aligns maintenance with the source snapshot. The procedure builds Agg_Genre_New, swaps names in one RENAME TABLE statement, then removes the old table.',
            '我比较了触发器实时维护、高频轮询与批次重建。针对研究中的每日仓库更新，在 ETL 后重建，让维护贴合源快照的变化。过程先构建 Agg_Genre_New，用一条 RENAME TABLE 交换名称，再删除旧表。'),
          fig('library-refresh.svg', t('The existing aggregate stays readable during the rebuild; the name swap may still wait for metadata locks.', '重建期间保留现有聚合结果；名称交换仍可能等待元数据锁。'), 'cron_task.sql · MySQL Event Scheduler', [1000, 380]),
          code('RENAME TABLE\n  Agg_Genre     TO Agg_Genre_Old,\n  Agg_Genre_New TO Agg_Genre;\n\nDROP TABLE Agg_Genre_Old;', 'cron_task.sql · atomic name swap'),
          p('The saved procedure refreshes Agg_Genre from the original Loan_Fact, while the timing experiment used Loan_Fact_Big. The 02:00 event assumes ETL has finished but does not enforce that dependency, and does not refresh Agg_DayOfWeek yet. The next iteration should publish both aggregates from the same verified snapshot after a successful ETL run.',
            '现有过程从原始 Loan_Fact 刷新 Agg_Genre，而计时实验使用的是 Loan_Fact_Big。02:00 事件假设 ETL 已完成，但没有强制这个依赖，也尚未刷新 Agg_DayOfWeek。下一次迭代应在 ETL 成功后，基于同一个已验证快照发布两张聚合表。')
        ] }
      ],
      sources: ['OLTP_create.sql · supplied operational schema', 'DW_create.sql · warehouse design and keys', 'DW_insert.sql · load logic and event measures', 'erd_reasons.docx · rationale reconciled with final DDL', 'OLTP_insert.sql · cleaned records, exported as aggregates only', 'CA2_individual_template.docx · individual study and captured results', 'PartF_report · benchmark, additivity and refresh SQL'],
      references: [
        { label: t('MySQL 8.0: materialized-view support', 'MySQL 8.0：物化视图支持'), href: 'https://dev.mysql.com/doc/refman/8.0/en/faqs-views.html' },
        { label: t('MySQL: RENAME TABLE and locking', 'MySQL：RENAME TABLE 与锁'), href: 'https://dev.mysql.com/doc/refman/8.0/en/rename-table.html' },
        { label: t('MySQL: table statistics and estimates', 'MySQL：表统计与估算'), href: 'https://dev.mysql.com/doc/refman/8.0/en/information-schema-tables-table.html' }
      ],
      downloads: [{ label: t('Chart data & schema (JSON)', '图表数据与模型（JSON）'), href: 'assets/reports/library-evidence.json' }]
    },

    edge: {
      lead: t('A competition robot split across two computers: one for perception, one for reliable physical control.', '一台由两台计算设备协作的竞赛机器人：一台负责感知，一台负责可靠的物理控制。'),
      sections: [
        { title: t('Make two controllers cooperate', '让两个控制器协同'), blocks: [
          p('For WRO 2025, I worked with Haotian and An Jun on a LEGO robot combining Jetson Nano vision with EV3 motion and arm control. The older EV3 environment could not support our intended socket approach, so a file-transfer bridge—JSON, shell scripts and SCP—gave the two sides an inspectable way to exchange commands and status.',
            '在 WRO 2025 项目中，我与 Haotian、An Jun 合作，把 Jetson Nano 的视觉处理与 EV3 的行驶、机械臂控制组合起来。旧版 EV3 环境无法支持原定的 socket 方案，于是我们用 JSON、Shell 脚本和 SCP 搭了一座文件传输桥，让两端以可检查的方式交换指令与状态。'),
          fig('edge-system.svg', t('The communication boundary separates perception from mission execution.', '通信边界把视觉感知与任务执行分开。'), 'comm.py · jetson_main.py · drive.py · arm.py', [900, 345])
        ] },
        { title: t('What the training record shows', '训练记录实际说明了什么'), blocks: [
          p('The archived lego_yolov11_custom experiment ran for 143 epochs with 640-pixel inputs, batch size 8 and AdamW.',
            '归档的 lego_yolov11_custom 实验共训练 143 轮，使用 640 像素输入、batch size 8 和 AdamW。'),
          stats([stat(0.79995, 3, t('best mAP@0.5 · epoch 114', '最佳 mAP@0.5 · 第 114 轮')), stat(0.75563, 3, t('mAP@0.5 at the final epoch', '最后一轮 mAP@0.5')), stat(0.44646, 3, t('mAP@0.5:0.95 at epoch 114', '第 114 轮 mAP@0.5:0.95'))]),
          chart({
            title: t('Detector validation metrics over 143 epochs', '检测器 143 轮验证指标'),
            views: [view('wro-map', 'Validation mAP', '验证 mAP'), view('wro-loss', 'Box loss', 'Box loss')],
            caption: t('Every point comes from the saved results.csv, without smoothing or interpolation. The two mAP curves use different IoU thresholds; mAP@0.5:0.95 is the stricter one.',
              '每个点都来自保存的 results.csv，没有平滑或插值。两条 mAP 曲线采用不同的 IoU 阈值，mAP@0.5:0.95 更严格。'),
            source: 'runs/train/lego_yolov11_custom/results.csv',
            download: 'assets/reports/wro-training.csv'
          }),
          p('The peak comes 29 epochs before the end, and the final epoch is lower. That makes choosing a checkpoint more meaningful than simply keeping the last training state.',
            '峰值出现在结束前 29 轮，最后一轮反而更低。这说明选择 checkpoint 比直接保留最后的训练状态更有意义。')
        ] },
        { title: t('Look beyond a single score', '不只看一个分数'), blocks: [
          p('The gap between mAP@0.5 and the stricter mAP@0.5:0.95 points to localization quality as the thing to inspect next. Prediction mosaics and a normalized confusion matrix make the remaining errors more tangible than a headline metric alone.',
            'mAP@0.5 与更严格的 mAP@0.5:0.95 之间的差距，提示下一步应检查定位质量。预测拼图与归一化混淆矩阵，让剩余错误比一个标题分数更具体。'),
          gallery([
            fig('wro-predictions.jpg', t('Saved validation predictions on the competition field.', '竞赛场地上的验证预测输出。'), 'val_batch0_pred.jpg', [1920, 1920]),
            fig('wro-confusion.png', t('Class-level errors from the same experiment archive.', '同一实验归档中的类别混淆情况。'), 'confusion_matrix_normalized.png', [3000, 2250])
          ])
        ] },
        { title: t('The engineering trade-off', '工程上的取舍'), blocks: [
          p('File transfer made the handoff debuggable and compatible with the available environment, at the cost of polling and transfer overhead. I also explored TensorRT and ONNX deployment, but these curves measure visual detection—not Jetson latency or end-to-end mission success. Those need separate on-device measurements.',
            '文件传输让交接过程更容易调试，也适配了现有环境；代价是轮询与传输开销。我还探索了 TensorRT 与 ONNX 部署，但这些曲线衡量的是视觉检测，不是 Jetson 延迟或整场任务成功率，后两者需要单独的设备实测。')
        ] }
      ],
      sources: ['WRO2025_ComputerSC/comm.py', 'runs/train/lego_yolov11_custom/args.yaml', 'runs/train/lego_yolov11_custom/results.csv'],
      downloads: [{ label: t('Training data (CSV)', '训练数据（CSV）'), href: 'assets/reports/wro-training.csv' }]
    },

    spco: {
      lead: t('An online home for the orchestra I play in, built around its own visual identity and the people who keep it alive.', '为我所在的华乐团建一个线上空间，围绕它自己的视觉气质，以及让乐团持续运转的人。'),
      sections: [
        { title: t('A website with a sense of place', '让网站有自己的气质'), blocks: [
          p('As erhu principal and quartermaster, I already worked with the orchestra’s people and instruments. Designing its website was another way to contribute. The visual language uses calligraphy, paper and restrained movement, with a torn-paper drawer at the foot of the page.',
            '作为二胡首席和乐器管理员，我平时就在与乐团成员、乐器打交道。设计网站是另一种参与方式：以书法、纸张和克制的动态构成视觉语言，并把撕纸边缘的抽屉放在页脚。'),
          fig('spco-website.webp', t('The live SPCO homepage, captured from the deployed site.', '从已部署网站截取的 SPCO 首页。'), 'sgpolyco.vercel.app · captured 2026-09-18', [1440, 960], { screenshot: true })
        ] },
        { title: t('Separate content from the moment of interaction', '区分内容与交互发生的时刻'), blocks: [
          p('Home, sections and works remain recognizable page destinations. The visual layer ties them together; the drawer concentrates secondary navigation and contact information in one recurring interaction. Language switching belongs to the interface state, while the artwork carries the identity.',
            '首页、声部与作品保留清晰的页面入口。视觉层将它们联系起来；抽屉则把次级导航与联系信息集中到一个重复出现的交互中。语言切换属于界面状态，美术负责承载身份。'),
          fig('spco-layers.svg', t('A design decomposition of the implemented pages and interactions.', '根据实际页面与交互重绘的设计分层。'), 'public/index.html · public/works.html · shared drawer', [900, 335])
        ] },
        { title: t('What I would evaluate next', '下一步如何评估'), blocks: [
          p('The implementation demonstrates the visual system and navigation on a working site. The next useful measurements are interaction latency on a modest phone, keyboard access through the drawer, and consistency when language changes alter line lengths. A good-looking desktop capture answers only one of those questions.',
            '实际网站展示了视觉系统与导航如何共同工作。下一步更值得测量的是普通手机上的交互延迟、抽屉的键盘操作，以及切换语言导致文本长度变化后的稳定性。一张好看的桌面截图，只回答了其中一部分问题。'),
          table(t(['Layer', 'Implementation focus'], ['层次', '实现重点']), [
            t(['Content', 'Distinct pages for the orchestra, sections and works.'], ['内容', '乐团、声部与作品各有明确入口。']),
            t(['Motion', 'Three.js and GSAP enhance the visual experience.'], ['动态', 'Three.js 与 GSAP 增强视觉体验。']),
            t(['Identity', 'Calligraphy, paper texture and the repeating footer drawer.'], ['身份', '书法、纸张纹理与贯穿页面的抽屉页脚。'])
          ])
        ] }
      ],
      sources: ['SPCO-website/public/index.html', 'SPCO-website/public/works.html', 'Live homepage capture']
    },

    health: {
      lead: t('GoodFarm turns healthy routines into challenges and rewards. The interesting engineering lives in the state changes behind each action.', 'GoodFarm 把健康习惯转化为挑战和奖励；真正值得展开的工程细节，在每次操作背后的状态变化里。'),
      sections: [
        { title: t('A small game with persistent state', '一个需要保存状态的小游戏'), blocks: [
          p('Built from November 2025 to February 2026, the application uses Node.js, Express and MySQL. Challenges connect to rewards and a farming game, with reusable request and error components in the browser. The home screen is intentionally simple; the backend has to carry the rules.',
            '项目于 2025 年 11 月到次年 2 月开发，采用 Node.js、Express 与 MySQL。挑战连接奖励和农场玩法，浏览器端封装了可复用的请求与错误组件。首页可以很简单，规则则要由后端承担。'),
          fig('health-website.webp', t('The original GoodFarm frontend, rendered from the project’s local index.html.', '从项目原始 index.html 渲染的 GoodFarm 前端首页。'), 'bed-ca2-YuYiYang07/public/index.html · frontend capture', [1440, 960], { screenshot: true })
        ] },
        { title: t('One request, several responsibilities', '一个请求，多种责任'), blocks: [
          p('Routes compose middleware for identity, input checks and challenge-specific rules before calling a controller. Models hold the MySQL access. AI-backed checks are one step in this flow, alongside deterministic checks; they do not replace the application’s ordinary validation.',
            '路由先组合身份、输入和挑战规则相关的中间件，再调用控制器；模型层负责 MySQL 访问。AI 检查只是其中一步，与确定性的规则检查并行存在，并不替代应用本身的校验。'),
          fig('health-system.svg', t('The MVC request path reconstructed from routes, middleware and controllers.', '根据路由、中间件与控制器重绘的 MVC 请求路径。'), 'challengeRoutes.js · challengeController.js', [900, 345])
        ] },
        { title: t('A failed second write needs a plan', '第二次写入失败之后'), blocks: [
          p('Creating a challenge and deducting its reward budget are separate operations. The controller attempts to delete the new challenge if the deduction fails. That is a compensating action: it makes failure handling explicit, but it is not the same as an atomic database transaction.',
            '创建挑战与扣除奖励预算是两次独立操作。控制器在扣除失败时尝试删除刚创建的挑战。这属于补偿操作：它显式处理失败，但不等同于数据库层面的原子事务。'),
          fig('health-recovery.svg', t('A simplified failure branch from createChallenge; the compensation can also fail.', 'createChallenge 的简化失败分支；补偿本身也可能失败。'), 'src/controllers/challengeController.js', [900, 355]),
          p('A next iteration would put the related writes inside a real transaction and test concurrent reward updates. The current version is useful precisely because the failure paths, JWT storage choices and XSS experiments stay visible in the learning record.',
            '下一次迭代应把相关写入纳入真正的事务，并测试并发奖励更新。当前版本的价值，也在于失败路径、JWT 存储选择与 XSS 实验，都清楚地留在了学习记录里。')
        ] }
      ],
      sources: ['public/index.html', 'src/routes/challengeRoutes.js', 'src/controllers/challengeController.js', 'src/controllers/gamificationController.js']
    },

    flower: {
      lead: t('A flower classifier became a practical study of overfitting: almost perfect training accuracy was not the result I needed.', '一个花卉分类器，最终变成了关于过拟合的实际练习：几乎完美的训练准确率，并不是我真正需要的结果。'),
      sections: [
        { title: t('Start with a readable model', '从容易理解的模型开始'), blocks: [
          p('The notebook uses 180 × 180 RGB inputs and five classes. Its convolution blocks grow from 16 to 32 to 64 channels, followed by a 128-unit dense layer and logits. Both experiments use the same 90/10 directory split with seed 111 and train for 30 epochs.',
            'Notebook 使用 180 × 180 RGB 输入和五个类别。卷积块通道数依次为 16、32、64，随后连接 128 单元全连接层和 logits。两次实验均使用 seed 111 的 90/10 目录划分，各训练 30 轮。'),
          fig('flower-network.svg', t('The regularized version adds augmentation and two Dropout(0.2) layers.', '正则化版本加入数据增强，以及两个 Dropout(0.2) 层。'), '图像分类系统.ipynb · cells 66 and 68', [900, 325])
        ] },
        { title: t('Generalization, rather than memorization', '泛化，比记住训练集更重要'), blocks: [
          p('At the final epoch, the baseline reaches 99.97% training accuracy but only 68.12% on validation. With augmentation and Dropout, the final values are 81.62% and 77.93%.',
            '最后一轮，基线模型训练准确率达到 99.97%，验证准确率却只有 68.12%。加入增强和 Dropout 后，两者分别为 81.62% 与 77.93%。'),
          stats([stat(31.85, 2, t('train–val gap, baseline', '基线的训练—验证差距'), ' pp'), stat(3.69, 2, t('train–val gap, regularized', '正则化后的差距'), ' pp'), stat(77.93, 2, t('best validation accuracy', '最佳验证准确率'), '%')]),
          chart({
            title: t('Two training runs, 30 epochs each', '两次训练，各 30 轮'),
            views: [view('flower-val', 'Validation accuracy', '验证准确率'), view('flower-gap', 'Train − validation gap', '训练 − 验证差距')],
            caption: t('Both runs use the same seeded validation split. These are two single runs, not a multi-seed benchmark or a held-out test set.',
              '两次实验使用同一个固定随机种子的验证划分。它们是两次单次实验，不是多随机种子的基准测试，也不是独立测试集结果。'),
            source: 'Saved training outputs · notebook cells 52 and 71',
            download: 'assets/reports/flower-training.json'
          })
        ] },
        { title: t('What changes at the input', '输入端发生了什么'), blocks: [
          fig('flower-notebook-67.png', t('The notebook’s saved augmentation grid: flip, rotation, contrast and zoom.', 'Notebook 保存的数据增强网格：翻转、旋转、对比度变化与缩放。'), 'Original notebook output · cell 67', [590, 576], { narrow: true }),
          p('This is evidence from two runs on one validation split. It supports a concrete lesson about the overfitting I observed. A stronger comparison would repeat the experiment and reserve an untouched test set before choosing configurations.',
            '这些证据来自同一验证划分上的两次实验，支持的是一个关于已观察到的过拟合的具体结论。更严谨的比较，需要重复实验，并在选配置之前留出未触碰的测试集。')
        ] }
      ],
      sources: ['图像分类系统.ipynb · dataset split', 'Notebook cells 34, 52, 66, 68 and 71'],
      downloads: [{ label: t('Recorded training data (JSON)', '保存的训练记录（JSON）'), href: 'assets/reports/flower-training.json' }]
    },

    statistics: {
      lead: t('An exploratory analysis of job postings: what salary distributions can tell us, and what their labels leave unresolved.', '围绕招聘数据的探索性分析：薪资分布能告诉我们什么，标签背后又留下了哪些疑问。'),
      sections: [
        { title: t('Make the comparisons meaningful', '让比较有意义'), blocks: [
          p('The PDAS notebook works from posting CSVs, cleans the data and creates a common hourly-salary field before examining a technology-focused subset. Grouping happens after the units are aligned; otherwise a difference between annual and hourly figures can look like a difference between jobs.',
            'PDAS notebook 从招聘 CSV 出发，清洗数据，并在查看技术岗位子集前建立统一的每小时薪资字段。先统一单位，再做分组，否则年薪和时薪的差异，很容易被误读成岗位之间的差异。'),
          fig('statistics-pipeline.svg', t('A methodological summary of the analysis notebook.', '对实际分析 notebook 方法流程的概括。'), 'PDAS CA1 notebook', [900, 315])
        ] },
        { title: t('Read the distribution before the ranking', '先读分布，再读排名'), blocks: [
          fig('statistics-notebook-113.png', t('The original histogram of the filtered technology-posting salary field.', '筛选后的技术岗位时薪字段原始直方图。'), 'Original notebook output · cell 113', [562, 455], { narrow: true }),
          p('A histogram preserves the shape that a single average would hide. The notebook then compares state-level salary distributions with box plots. Those views answer different questions: where observations concentrate, how wide a group is, and whether a median comes from a small or a heterogeneous sample.',
            '直方图保留了单个均值会掩盖的形状；之后，notebook 又用箱线图比较不同州的薪资分布。这些视角回答不同的问题：观察值集中在哪里、组内差异多大，以及一个中位数来自很小的样本，还是异质性很强的群体。')
        ] },
        { title: t('A geographic label is not an explanation', '地理标签，不等于解释'), blocks: [
          fig('statistics-notebook-125.png', t('A saved state comparison. It describes the filtered dataset, not a representative labour-market ranking.', '保存的州别比较图。它描述的是筛选后数据，不是具有代表性的劳动力市场排名。'), 'Original notebook output · cell 125', [752, 470], { narrow: true }),
          p('Remote-work labels, company registration and unequal sample sizes complicate a geographic reading. The notebook raises these as possible explanations; the plots alone cannot establish which mechanism caused a ranking. Keeping observation and explanation apart makes the analysis more useful than treating every pattern as a conclusion.',
            '远程工作标签、公司注册地与不均衡的样本量，都让地理解释变得复杂。Notebook 将它们作为可能的解释提出；仅凭这些图，无法确定某种机制导致了排名。区分观察与解释，比把每个图形模式直接当作结论更有价值。')
        ] }
      ],
      sources: ['PDAS CA1 notebook · cleaning and hourly salary field', 'Original outputs from cells 113 and 125']
    },

    notes: {
      lead: t('A growing collection of computing notes, with runnable examples where a written explanation alone is not enough.', '持续整理的计算机笔记；当文字解释不够时，就配上可以运行的小例子。'),
      sections: [
        { title: t('Knowledge that can be revisited', '让知识可以被重新找到'), blocks: [
          p('This repository began as a fork of Goh An Jun’s project. I keep that attribution and continue organizing material by topic. The directory structure makes the scope concrete: AI, computer systems, data, algorithms, data structures, programming languages and web development.',
            '这个仓库 Fork 自 Goh An Jun 的项目。我保留来源署名，并继续按主题组织材料。目录清楚地呈现了范围：AI、计算机系统、数据、算法、数据结构、编程语言与 Web 开发。'),
          code('computer_study_notes/\n├── AI/\n├── computer_systems/\n├── Data/\n├── programming_algorithms/\n├── programming_data_structures/\n├── programming_languages/\n└── webdev/', 'Actual repository directories')
        ] },
        { title: t('A loop between reading and doing', '在阅读和动手之间循环'), blocks: [
          fig('notes-workflow.svg', t('The editorial workflow the notes are meant to support.', '这些笔记希望支持的学习与整理流程。'), 'Documentation workflow · conceptual diagram', [900, 315]),
          p('I treat an example as a small explanation with something observable: an input, an operation and an output. The useful question is whether a reader can reproduce that observation and adapt the example, not how many pages the repository contains.',
            '我把示例看作一种可以观察的解释：有输入、有操作、有输出。重要的问题是，读者能否复现观察结果并修改例子，而不是仓库里一共有多少页。')
        ] },
        { title: t('Maintenance matters', '持续维护也很重要'), blocks: [
          p('The README describes a mixture of executable code and Markdown notes. As the collection grows, version assumptions and source attribution need to stay close to the examples. This is a documentation project; it does not claim learner outcomes or repository-wide execution coverage.',
            'README 将内容描述为可执行代码与 Markdown 笔记的组合。随着材料增长，版本假设与来源署名也需要留在示例附近。这是一个知识整理项目，不以未经测量的学习成效或全仓库运行覆盖率作为成果。')
        ] }
      ],
      sources: ['computer_study_notes/README.md', 'Repository directory listing', 'Fork attribution supplied by the author']
    }
  };
})();
