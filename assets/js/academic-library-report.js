/* Expanded design study, sourced in docs/report-sources.md. */
(() => {
  const t = (en, zh) => [en, zh];
  const fig = (name, caption, source, w, h, zoom = false) => ({src:`assets/reports/${name}`,caption,source,dimensions:[w,h],zoom});
  window.ACADEMIC_REPORTS.library = {
    lead:t('Designing the path from an individual loan to a useful analytical question—and deciding which answers are worth materializing.',''),
    contents:[{label:t('Data models','数据模型'),section:1},{label:t('Analytical evidence','分析结果'),section:4},{label:t('Materialized views','物化视图研究'),section:5},{label:t('Refresh design','刷新设计'),section:8}],
    sections:[
      {title:t('My work started with the model','我的工作，从模型开始'),paragraphs:[
        t('I led a four-person project around a library’s six-table operational database. My work centred on the warehouse design, the reasons behind its fields and relationships, and an individual study of materialized aggregates. The archived load contains 500 titles, 1,265 physical copies, 301 members and 12,344 loans. Of those loans, 12,343 have a return timestamp and enter the completed-loan fact.','我负责一个四人项目，围绕图书馆的六表业务数据库展开。我的工作重点是数据仓库设计、字段与关系背后的理由，以及物化聚合的个人研究。归档导入数据包含 500 种书目、1,265 个实体副本、301 位会员和 12,344 笔借阅；其中 12,343 笔有归还时间，进入已完成借阅事实表。')
      ]},
      {title:t('OLTP: preserve the identity of each transaction','OLTP：保留每笔交易的身份'),paragraphs:[
        t('The supplied operational schema is the starting point. Book describes a title; BookCopy identifies a physical copy through (BookID, CopySeqNo). Loan refers to that composite key, a member and a staff member. Its four-column primary key distinguishes repeated borrowing of the same copy over time.','课程提供的业务模型是起点。Book 描述书目，BookCopy 用 (BookID, CopySeqNo) 标识具体副本。Loan 引用这个复合键，同时关联会员与员工；四列联合主键区分同一副本在不同时间发生的借阅。'),
        t('MembershipTier has two roles: the tier a member holds and the minimum tier a book requires. ReturnDatetime stays nullable because the operational system must retain loans still in progress.','MembershipTier 有两个角色：会员拥有的等级，以及图书要求的最低等级。ReturnDatetime 允许为空，因为业务系统必须保留尚未归还的借阅。')
      ],figures:[fig('library-oltp-erd.svg',t('The operational ERD with actual fields, primary and foreign keys, and relationship cardinalities.','业务 ERD：实际字段、主外键与关系基数。'),'OLTP_create.sql · supplied operational schema',1240,890,true)]},
      {title:t('OLAP: one completed loan, four dimensions','OLAP：一笔已完成借阅，四个维度'),paragraphs:[
        t('I designed Loan_Fact around one completed loan. Integer surrogate keys connect it to Member_Dim, Staff_Dim, BookCopy_Dim and Date_Dim. A unique constraint on (BookCopy_SK, Borrow_Datetime) prevents two facts from claiming the same copy at the same start time. The one open loan remains outside this analytical grain.','我把 Loan_Fact 的粒度定义为一笔已完成借阅，通过整数代理键连接会员、员工、副本和日期四个维度。(BookCopy_SK, Borrow_Datetime) 的唯一约束，防止两条事实占用同一副本的同一借出时刻。那一笔未归还借阅不属于当前分析粒度。')
      ],figures:[fig('library-olap-erd.svg',t('The implemented star schema. Full timestamps coexist with the day-level borrow-date key.','实际实现的星型模型；完整时间戳与按天的借出日期键并存。'),'DW_create.sql · warehouse design',1310,1270,true)],paragraphsAfter:[
        t('Book attributes are denormalized into the copy dimension; membership-tier attributes sit inside Member_Dim. This accepts repeated descriptive data in exchange for direct reporting joins. The copy grain still allows title-level analysis through Book_ID.','图书描述反规范化到副本维度，会员等级属性则纳入 Member_Dim。这里接受描述性数据的适量重复，换取直接的分析连接路径。副本粒度仍能通过 Book_ID 支持书目级分析。')
      ]},
      {title:t('Every field should earn its place','每个字段，都需要一个理由'),table:{headers:t(['Design choice','Reason and boundary'],['设计选择','理由与边界']),rows:[
        t(['Member → Type 2-ready','Member_ID can repeat across versions; (Member_ID, Start_Date) is unique. The initial load contains one current version per member.'],['会员 → 预留 Type 2','Member_ID 可以跨版本重复，(Member_ID, Start_Date) 唯一；初次载入每人一个现行版本。']),
        t(['Staff → Type 1','Current staff descriptors answer the reporting questions. Staff_ID stays unique.'],['员工 → Type 1','当前员工描述已满足分析需求，Staff_ID 保持唯一。']),
        t(['Age → the fact','Member_Age_At_Loan belongs to the event; it should not change as the member gets older.'],['年龄 → 放在事实表','Member_Age_At_Loan 属于借阅发生时刻，不随会员今天的年龄变化。']),
        t(['Duration → DECIMAL(6,2)','Preserve sub-day durations. Full timestamps make the calculation traceable.'],['时长 → DECIMAL(6,2)','保留不足一天的精度，完整时间戳让计算可以被追溯。']),
        t(['One calendar role','Borrow_Date_SK supports the chosen groupings. A return-date role can be added when return-calendar analysis is needed.'],['一个日历角色','Borrow_Date_SK 支持当前分组；需要归还日历分析时，再扩展相应角色。']),
        t(['Continuous calendar','4,018 dates from 2020–2030. A LEFT JOIN keeps days with no loans in the denominator.'],['连续日历','2020–2030 年共 4,018 天；LEFT JOIN 让零借阅日期也进入分母。'])
      ]},paragraphsAfter:[
        t('A history-ready structure is only part of the work. The saved ETL joins the current member version. Historical tier reporting would also need version capture and an event-time lookup.','支持历史的结构只是其中一步。保存的 ETL 连接当前会员版本；真正的历史等级分析，还需要采集版本变更，并按借阅时刻匹配对应版本。')
      ]},
      {title:t('Read the data through the design','透过模型，读懂数据'),paragraphs:[
        t('Research Journal accounts for 2,093 completed loans, followed by Children and Science. Across all genres, 1,045 loans were returned late: 8.47%. These views use the same completed-loan population, keeping the denominator consistent.','Research Journal 有 2,093 笔已完成借阅，其后是 Children 和 Science。所有类别合计 1,045 笔逾期归还，占 8.47%。这些视图使用同一个已完成借阅总体，分母保持一致。')
      ],tabs:[
        {label:t('Genre volume','类别分布'),figure:fig('library-genre-bars.svg',t('Borrowing counts recomputed from the archived cleaned INSERT statements.','从归档的清洗后 INSERT 记录重新计算的借阅次数。'),'OLTP_insert.sql · 12,343 completed loans',1000,640)},
        {label:t('Return timing','归还情况'),figure:fig('library-returns-pie.svg',t('11,298 on-time returns and 1,045 late returns; the open loan is excluded.','按时归还 11,298 笔，逾期 1,045 笔；不包含未归还借阅。'),'Return date compared with DueDate',1000,540)},
        {label:t('Calendar heatmap','日历热力图'),figure:fig('library-calendar-heatmap.svg',t('Loans per calendar day by month and weekday, pooled across 2020–2025.','2020–2025 年合并后，按月份与星期分组的平均每日借阅量。'),'Continuous calendar denominator · includes zero-loan days',1000,770)}
      ],paragraphsAfter:[
        t('The heatmap makes the calendar design tangible. The 2,192-day study period contains 602 zero-loan days, while 8,614 completed loans begin on weekends (69.79%). Counting only active dates would inflate daily rates. Keeping a complete calendar makes those zero-activity days explicit.','热力图体现了连续日历的价值：2,192 天观察区间里，有 602 天没有借阅；8,614 笔已完成借阅发生在周末，占 69.79%。只数有借阅的日期，会夸大日均量。完整日历让零活动日期也进入计算。')
      ]},
      {title:t('Materialized views through aggregate tables','用聚合表实现物化视图思路'),paragraphs:[
        t('My individual study used MySQL 8.0.43, which has no native materialized views. I stored precomputed results in aggregate tables. Agg_Genre retains Loan_Count, Total_Duration and Late_Count per genre; Agg_DayOfWeek keeps the weekday, weekend flag, calendar-day count and additive measures. Q5 and Q8 share ten genre rows; Q2 uses seven weekday rows.','我的个人研究使用 MySQL 8.0.43，它没有原生物化视图。我用聚合表保存预计算结果：Agg_Genre 按类别保留次数、时长总和与逾期次数；Agg_DayOfWeek 保留星期、周末标记、日历天数及可加度量。Q5、Q8 共用十行类别聚合，Q2 使用七行星期聚合。'),
        t('Grain also limits query coverage. Genre-level summaries cannot answer weekday or member questions once those keys are discarded. The matrix makes that boundary visible before a faster query replaces the original one.','粒度也限定查询覆盖面。丢弃星期和会员键之后，类别聚合就无法再回答这些维度上的问题。覆盖矩阵把这个边界明确下来，避免只因为查询更快，就把它当成通用替代。')
      ],figures:[fig('library-query-coverage.svg',t('Questions retained at each grain; a design capability matrix.','各存储粒度仍能回答的问题；这是一张设计能力矩阵。'),'create_AggRenre.sql · create_AggDayOfWeek.sql',1000,490)]},
      {title:t('The experiment: time, space and comparability','实验：时间、空间与可比性'),paragraphs:[
        t('The experiment replicated 12,343 facts 64 times into a 789,952-row benchmark table, with dimensions unchanged. Saved SHOW PROFILES results record Q5 at 1,234.168 ms against the base versus 0.469 ms against the aggregate; Q8 at 1,097.815 versus 0.352 ms; and Q2 at 411.046 versus 0.364 ms.','实验把 12,343 条事实复制 64 倍，构成 789,952 行基准表，维度保持不变。保存的 SHOW PROFILES 记录中，Q5 从基础表的 1,234.168 ms 变为聚合表的 0.469 ms；Q8 为 1,097.815 对 0.352 ms；Q2 为 411.046 对 0.364 ms。')
      ],tabs:[
        {label:t('Query time','查询耗时'),figure:fig('library-query-times.svg',t('Saved server-side timings. A logarithmic axis keeps both scales visible.','保存的服务端耗时；对数轴让两个量级都可以被看见。'),'Individual report · original SHOW PROFILES capture',1000,580)},
        {label:t('Storage cost','存储成本'),figure:fig('library-storage.svg',t('Recorded allocation: 46.56 MiB for the scaled fact, 0.02 MiB per aggregate, rounded.','记录中的数据分配空间：放大事实表 46.56 MiB，每张聚合表约 0.02 MiB。'),'DATA_LENGTH / 1024² · excludes indexes',1000,500)}
      ],paragraphsAfter:[
        t('These are archived single observations on one machine, with a warm buffer pool and no concurrent load. Replication preserves the distribution without adding distinct members or books. The experiment demonstrates replacing a scan and join with a small precomputed read. Storage excludes indexes, and TABLE_ROWS in the captured metadata is an estimate.','这些是单机、暖缓存、无并发条件下保存的单次观测。复制保留了原分布，并未增加不同会员或书目数量。实验呈现的是“扫描和连接”变为“小规模预计算读取”的效果。存储数字不含索引，截图元数据里的 TABLE_ROWS 是估算值。')
      ]},
      {title:t('Faster is useful when the answer survives','加速之后，答案仍要正确'),paragraphs:[
        t('I tested two unsafe roll-ups. Averaging monthly averages gives equal weight to months with different loan counts, producing a plausible but incorrect value. Storing the sum and count preserves the weighting.','我测试了两种不安全的上卷。对月平均值再次取平均，会把借阅量不同的月份等权处理，产生一个看似合理的错误。保存总和与次数，才能保留正确的权重。')
      ],table:{headers:t(['Genre','Base / SUM ÷ COUNT','AVG of monthly AVGs'],['类别','基础表／总和 ÷ 次数','月均值再平均']),rows:[t(['Business','8.9279 days','8.7039 days'],['Business','8.9279 天','8.7039 天']),t(['Research Journal','9.2618 days','9.2007 days'],['Research Journal','9.2618 天','9.2007 天'])]},
      code:'SELECT Genre,\n       SUM(Total_Duration) / SUM(Loan_Count) AS Avg_Duration\nFROM Agg_Right\nGROUP BY Genre;',codeSource:'avg_wrong_analysis.sql · weighted roll-up',
      figuresAfter:true,figures:[fig('library-distinct-counts.svg',t('Research Journal: 96 distinct titles become 1,265 when monthly distinct counts are added.','Research Journal：正确的 96 种书目，在月度去重数相加后变成 1,265。'),'distinct_wrong_analysis.sql · recomputed archived data',1000,540)],paragraphsAfter:[
        t('A monthly distinct count answers a question at that month’s grain. Adding it across months loses the identities needed to remove overlaps. An exact cross-month count needs the original identities or a representation that preserves them.','月度去重计数可以回答该月的问题，但跨月相加时，已经丢失了消除重叠所需的身份信息。精确的跨月去重，需要原始身份或能保留这些身份的表示。')
      ]},
      {title:t('Refresh is part of the design','刷新，也是设计的一部分'),paragraphs:[
        t('I compared triggers, frequent polling and a batch-aligned rebuild. For the study’s daily warehouse update, rebuilding after ETL aligns maintenance with the source snapshot. The procedure builds Agg_Genre_New, swaps names in one RENAME TABLE statement, then removes the old table.','我比较了触发器实时维护、高频轮询与批次重建。针对研究中的每日仓库更新，在 ETL 后重建，让维护贴合源快照的变化。过程先构建 Agg_Genre_New，用一条 RENAME TABLE 交换名称，再删除旧表。')
      ],figures:[fig('library-refresh.svg',t('The existing aggregate remains available during the rebuild; the name swap may wait for metadata locks.','重建期间保留现有聚合结果；名称交换仍可能等待元数据锁。'),'cron_task.sql · MySQL Event Scheduler',1000,380)],
      code:'RENAME TABLE\n  Agg_Genre     TO Agg_Genre_Old,\n  Agg_Genre_New TO Agg_Genre;\n\nDROP TABLE Agg_Genre_Old;',codeSource:'cron_task.sql · atomic name swap',paragraphsAfter:[
        t('The saved procedure refreshes Agg_Genre from the original Loan_Fact; the timing experiment instead uses Loan_Fact_Big. The 02:00 event assumes ETL has finished, but does not enforce that dependency or refresh Agg_DayOfWeek yet. The next iteration should publish both aggregates from the same verified snapshot after successful ETL.','现有过程从原始 Loan_Fact 刷新 Agg_Genre，而计时实验使用 Loan_Fact_Big。02:00 事件假设 ETL 已完成，但没有强制这个依赖，也尚未刷新 Agg_DayOfWeek。下一次迭代应在 ETL 成功后，基于同一个已验证快照发布两张聚合表。')
      ]}
    ],
    sources:['OLTP_create.sql · supplied operational schema','DW_create.sql · warehouse design and keys','DW_insert.sql · load logic and event measures','erd_reasons.docx · rationale reconciled with final DDL','OLTP_insert.sql · cleaned records, exported as aggregates only','CA2_individual_template.docx · individual study and captured results','PartF_report · benchmark, additivity and refresh SQL'],
    references:[
      {label:t('MySQL 8.0: materialized-view support','MySQL 8.0：物化视图支持'),href:'https://dev.mysql.com/doc/refman/8.0/en/faqs-views.html'},
      {label:t('MySQL: RENAME TABLE and locking','MySQL：RENAME TABLE 与锁'),href:'https://dev.mysql.com/doc/refman/8.0/en/rename-table.html'},
      {label:t('MySQL: table statistics and estimates','MySQL：表统计与估算'),href:'https://dev.mysql.com/doc/refman/8.0/en/information-schema-tables-table.html'}
    ],
    downloads:[{label:t('Chart data & schema (JSON)','图表数据与模型（JSON）'),href:'assets/reports/library-evidence.json'}]
  };
})();
