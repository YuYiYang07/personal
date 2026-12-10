# Personal website

网站现在只有三个页面：

| 页面 | 文件 | 状态 |
| --- | --- | --- |
| Academic | `academic.html` | 本次重做 |
| Personal | `about.html` | 保持原样，之后单独重做 |
| another_me | — | 预告入口，暂未上线（自己微调的 LLM） |

`index.html` 只做跳转：根地址转到 `academic.html`，并保留百度站点验证标签。`projects.html`、`skills.html` 已删除；`sitemap.xml` 只列 Academic 与 Personal。

## Academic

排版参照 Anthropic Newsroom 的阅读节奏：Inter 用于标题、导航与界面，Lora 用于正文与个人叙述。页面依次为简介（右侧事实栏）、项目选集（一个主项目、三张插图卡片、三行索引）、经历 / 教育 / 荣誉，以及简单的联系页脚。没有滚动劫持；进入视口时只有轻微的淡入，减少动态效果时直接显示。

每个项目点开是一篇完整报告（地址 `#/work/<id>`，可直接分享、可用浏览器后退关闭）：

- 居中的标题与导语，左侧带编号的目录，中间阅读栏，右侧项目信息（时间、角色、团队、工具、链接、数据下载）。
- 滚动后顶部出现当前章节条，点击可跳到任意章节；顶部细线显示阅读进度。
- 图表用 JS 现场绘制自真实数据：折线图从左往右画出（前端有一个点跟着走），环形图转一整圈同时展开，柱状图从基线生长，热力图逐列出现，查询耗时的点沿对数轴滑到目标位置。每张图都能悬停看数值、切换视图、展开数据表，部分可下载原始数据。
- 宽幅 ERD 可点开原尺寸查看。Escape 依次关闭大图、章节菜单和报告。

### 本地预览

需要 Node.js 18+，无须安装依赖：

```powershell
npm.cmd run dev
```

打开 http://127.0.0.1:4173/ （即 `academic.html`）。

### 文件组织

- `academic.html`：页面结构与中英文文案（`data-en` / `data-zh`）。
- `assets/css/site.css`：本地 Lora / Inter 字体、颜色变量、页头、手机菜单、页脚。
- `assets/css/academic.css`：简介、项目选集、经历与响应式布局。
- `assets/css/academic-report.css`：报告页与图表样式。
- `assets/js/academic.js`：语言切换（`localStorage` 键 `yyy-language`）、手机菜单、淡入、报告路由与焦点管理。
- `assets/js/academic-content.js`：项目信息（类别、时间、角色、团队、工具、链接、插图）。
- `assets/js/academic-reports.js`：七篇双语报告，按段落 / 数字 / 图表 / 图片 / 表格 / 代码块组织。
- `assets/js/academic-report.js`：报告渲染、目录、当前章节条、大图查看。
- `assets/js/academic-charts.js`：动画图表（折线、环形、柱状、对数哑铃图、日历热力图）与数字递增。
- `assets/js/academic-chart-data.js`：由 `node scripts/build-chart-data.mjs` 从 `assets/reports/` 下的 CSV / JSON 生成，请勿手改。
- `assets/reports/`：项目截图、notebook 原始输出、训练记录、技术示意图。
- `assets/images/`：Logo 与四张项目插图。
- `assets/vendor/gsap.min.js`、`assets/fonts/`：本地依赖与字体及许可。

保持原生 HTML / CSS / JS，无构建框架。

### 内容

只保留能对上原始材料的内容：新加坡理工学院应用人工智能与分析专业（2025.04 — 2028.04 预计）、cGPA 3.97/4.00、2026 年 3—4 月杭州金扬智能科技实习、2026 年 5 月院长荣誉榜，以及七个项目。更早的学校经历、2018 / 2023 年的奖项、CCA 积分、附加证书和“未来蓝图”已移除。

图表数字的来源、实验条件和边界见 [report-sources.md](docs/report-sources.md)；视觉方向见 [art-direction.md](docs/art-direction.md)。

### 验证

Chromium 中检查了 1440 / 1280 / 768 / 390 px 宽度、中英文、报告打开 / Escape / 浏览器后退前进 / 下一个项目 / 报告内切换语言 / 直接打开报告链接、大图、数据表、减少动态效果，以及每种图表的动画中间帧与最终状态。各宽度均无横向溢出，控制台无错误。
