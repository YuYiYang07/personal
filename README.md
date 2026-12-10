# Personal website

## Academic

当前重构页为 `academic.html`。Lora 用于个人叙述与正文，Inter 用于导航、项目标题和操作。首屏仅保留姓名、短句和一个入口；七个项目详情使用可独立滚动的双语技术报告，包含架构图、实际项目画面、实验记录与设计分析。

### 本地预览

需要 Node.js 18+，无须安装依赖：

```powershell
npm.cmd run dev
```

打开 http://127.0.0.1:4173/academic.html 。也可以运行 `node scripts/serve.mjs`。

使用本地服务器可看到完整 WebGL 效果。直接打开 HTML 时保留静态绘画和棋盘；常规页面交互仍由本地脚本提供。

### 文件组织

- `academic.html`：页面内容与双语短文案。
- `assets/css/site.css`：本地 Lora / Inter 字体、配色、导航与抽屉页脚。
- `assets/css/academic.css`：本页布局、排版、绘画表面、响应式及打印样式。
- `assets/js/academic-content.js`：项目资料、简短叙述回退与目的地链接。
- `assets/js/academic-reports.js`：七篇双语项目报告；`academic-report.js` 负责报告、图表页签和原图入口的渲染。
- `assets/js/academic-library-report.js`：Data Engineering 的扩展设计报告，包含两套完整 ERD、真实数据可视化与物化聚合研究。
- `assets/css/academic-report.css`：详情报告的阅读排版、固定关闭操作与响应式样式。
- `assets/reports/`：真实项目截图、保存的训练记录、实验图表和重绘的技术示意图。
- `assets/js/academic.js`：语言切换、展开层、项目弹窗、抽屉和 GSAP 项目曲线滚动。
- `assets/js/academic-scene.js`：水彩显现与鼠标湿边效果。
- `assets/js/academic-go.js`：三枚棋子的顺序落子；点击棋盘重播。
- `assets/js/academic-blueprint.js`、`assets/css/academic-blueprint.css`：未来蓝图关系网、关键词说明与响应式布局。
- `assets/images/watercolor-*.webp`：首屏山水、教育草叶、项目林地、收尾海岸四张独立绘画。
- `assets/vendor/`、`assets/fonts/`：固定版本的本地依赖和字体、许可说明。

采用独立 CSS，方便后续页面复用字体、配色和抽屉。保持原生 HTML / CSS / JS，无构建框架。

### 布局与动效

项目画廊由正常文档布局中的 CSS sticky 容器承托，GSAP 只控制沿曲线移动。展开教育或经历会重新测量滚动位置，不将项目区固定到上一节。窄屏、低视口及减少动态效果模式使用普通网格或纵向卡片。

水彩与棋子在静止、离开视口或后台状态下停止不必要的连续渲染。WebGL 不可用时保留静态图片与棋盘。

页面收尾改为 `Next / 展望` 关系网，中心为 `Next stop. / 下一站：`，替换原 Beyond 与 Say hello 两段。五个方向为研究、思维与决策、学校、表达和生命；默认仅显示关键词，悬停或聚焦打开对应的中英文简短说明，点击可保持展开，Escape 或关闭按钮收起。手机使用纵向分支和点击卡片。连线在尺寸或语言变化时重新测量，保留独立的抽屉页脚。

### 内容与美术

新增资料来自用户提供的截图：cGPA 3.97/4.00、59 CCA 积分、实习、完整教育经历、三个荣誉及新增项目。学习笔记保留 Goh An Jun 的来源署名；探索性的技术工作没有改写成已部署成果。

美术来源、生成方式、完整提示词及参考网站见 [art-direction.md](docs/art-direction.md)。原有首页、About 等页面保留；another_me 仍为预告入口。

项目报告的来源、实验条件、数据边界及图表重建方式见 [report-sources.md](docs/report-sources.md)。WRO 和花卉 CNN 曲线使用原始训练记录；界面截图与 notebook 输出来自实际项目。

Data Engineering 报告另提供 OLTP／OLAP ERD 的适应宽度、2×／4× 放大和图内滚动；通过目录跳到数据模型、分析结果、物化视图与刷新设计。柱状图、环形饼图、日历热力图和聚合反例由归档数据重算；查询耗时与存储图来自个人提交报告中的原始结果截图。

### 本次验证

Chrome 实测七个项目的中英文弹窗、Escape 关闭、抽屉、手机菜单、棋子重播及经历反复展开后的画廊位置。320、390、768、1024、1440px 宽度在两种语言下均无横向溢出；检查了减少动态效果、WebGL 回退与四张水彩的实际加载。浏览器无控制台错误。

报告改版额外通过 42 项项目／语言／尺寸组合检查；验证图表页签的点击与键盘切换、关闭后焦点返回、底部滚动时关闭按钮可见、22 个图像与数据资源可访问。另实测中文 320／390px 排版、完整动效模式下经历展开后的项目入口，以及原尺寸图片打开。
