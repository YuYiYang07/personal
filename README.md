# Personal website

网站现在只有三个页面：

| 页面 | 文件 | 状态 |
| --- | --- | --- |
| Dear Yu（Yu我对话） | `another-me.html` | **首页（landing page）**：写信、收回信，模型接口暂未接入 |
| Academic | `academic.html` | 学业、经历、项目报告 |
| Personal | `about.html` | 一叠手绘画片：从爬行到登机；最后是一间放礼物的 3D 房间 |

导航栏里原来的 “another_me” 现在显示为 Dear Yu（中文界面显示 Yu我对话）。左上角的 yiyang. 标志回到首页。

### SEO 相关文件

- `index.html`：只做跳转，根地址 `https://yuyiyang.me/` 转到首页 `another-me.html`；以前分享出去的项目报告链接（`/#/work/<id>`）仍会打开 Academic 上对应的报告。保留百度站点验证标签。
- `sitemap.xml`：列出三个页面（首页优先级最高）。根地址只是跳转，所以不列。
- `robots.txt`：允许抓取，指向 sitemap；`docs/`、`scripts/` 这些仓库资料不是页面，不让搜索引擎收录。
- `googlee5f6ac68dc4bcb25.html`、`baidu_verify_codeva-8abV5iA5OE.html`：Google / 百度的站点验证文件，内容一个字都不能改，也不要删。
- 每个页面的 `<head>` 里有 description、canonical 和分享卡片（Open Graph）；首页另有结构化数据（WebSite + Person，含 GitHub、Instagram、Bilibili 链接）和百度验证标签。
- `projects.html`、`skills.html` 早已删除；三个页面的导航都只指向现有页面。

## 首页 · Dear Yu（Yu我对话）

模型中文名 Yu我对话，英文名 Dear Yu：信的开头总是 “Dear …”，而 Yu 读起来就是 you。名字只出现在导航栏里，跟着语言切换：英文显示 Dear Yu，中文显示 Yu我对话。页面正文里不再重复写名字。页面是写信、回信的感觉，不是聊天框。

- 页面几乎是空的。背景像一块丝绸（`assets/js/another-me-ripple.js`）：指针划过时像手指在布面上压出一道浅沟。路径本身是平的沟底，不画字；沟的两侧各有一条由小字符组成的线，光从左上方照过来，一侧是受光面（字母更密、更亮），一侧是背光面（只有稀疏的 `.` `,`），看起来是凹下去的。布面大约一秒内弹回、字符消失，在 60 / 120 / 144 Hz 的屏幕上速度一样。刚打开页面时，问候语下方会自己划过一道，提示这里可以碰。指针不动时什么都不画。系统设置了“减少动态效果”时不显示。
- 正中间循环打字：Hi / Im yuyiyang / nice to meet u >_< / what u wanna tell me? / anything for me? / 见字如面 / 展信舒颜 / ....，光标是命令行那种扁扁的小方块（比下划线厚，像加粗的 `_`）。这几句写在 `assets/js/another-me.js` 顶部的 `LINES` 里，直接改即可。
- 下面两个按钮：Inbox（收件箱）和 Draft a new letter（写一封新信）。点击后，从屏幕下方升起半页；在半页上往下滚动（手机上往上拖），它会展开成整页；整页时滚到顶部再往上滚，会收回半页。Esc、右上角 ×、或把半页往下拖都能关上。
- 收件箱：每封信一行（日期、标题、开头几句、状态），有新回信的行前面有小红点。点进一封信，同样先升起半页，再滚动展开成整页。信的页面上是你写的信（Segoe Print 手写体）和 Yu 的回信（Lora），回信末尾可以“回一封信”。
- 写信：像 Notion 的新页面，大标题 + 正文。选中文字会浮出格式条（加粗、斜体、下划线、删除线、标题、项目列表、编号列表、引用），也可以用 ⌘/Ctrl + B / I / U，或在行首输入 “- ”、“1. ”、“> ”、“# ”。粘贴进来的内容只保留纯文本。右上角是寄出按钮（⌘/Ctrl + Enter 也可以寄出）。
- 寄出：信纸淡去，中间用铅笔画出一只纸飞机（`scripts/build-plane.mjs` 用 Rough.js 生成线条），然后信纸像抽屉一样从上往下合上，纸飞机拖着一条虚线飞出页面，经过的地方也会在丝绸上压出一道浅沟。飞走后收件箱按钮出现小红点。
- 字体：标题 Inter，你写的信 Segoe Print（没有就用 Patrick Hand），Yu 的回信 Lora，注释（日期、提示）OpenDyslexic。
- 记录只存在内存里：同一个标签页里可以来回看，刷新或关闭页面就全部清空。没有登录，也没有后端。

### 接上模型

现在每封信收到的都是同一封写死的回信（`FIXED_REPLY`，中英文各一份：信里有中文就用中文回信）。接口准备好以后，只需要改 `assets/js/another-me.js` 里的 `getReply(letter)`：

```js
const getReply = async letter => {
  // letter.title、letter.text（纯文本）、letter.lang（'zh' 或 'en'）
  const res = await fetch('/api/your-endpoint', { method: 'POST', body: JSON.stringify({ title: letter.title, text: letter.text }) });
  const { greeting, paragraphs, closing, sign } = await res.json();
  return { greeting, paragraphs, closing, sign };
};
```

返回同样的结构即可（问候语、若干段正文、结尾、署名）。小红点会在回信到达后才出现。接口的鉴权和防护放在服务端，不要把密钥写进页面。

## Personal（about.html）

页头和页脚抽屉与另外两个页面一致（页脚的样式抽到了共用的 `assets/css/drawer.css`）。

- **一叠画**：155 张米色纸上的手绘画，始终从背后看同一个人，一路朝着前方的光走：在木地板上爬向一扇亮着的门，站起来走出门，在小路上长大、背上书包，骑上自行车，在路边把车一丢坐进汽车（新加坡靠左行驶，驾驶座在右边），开到海边上船，站在船头，到新的城市（远处是滨海湾的天际线），走进机场登机，飞机起飞，消失在光里。交通工具上最多看到侧面，从不画正脸。
- **怎么画的**：每张画都是代码现场画的（`assets/js/personal-reel.js`），不是图片。人和交通工具先在 3D 里摆好姿势，再用 Academic 地球那支“铅笔”画出来：带颗粒的石墨线、阴影排线、朝镜头拖长的影子（光在前方）。颜色只有头发上一点油画棒、天上两笔干刷水彩和一个铅笔画的小太阳。
- **运镜与转场**：开头光圈打开；门是遮罩，镜头穿过门到室外；汽车到码头用海浪擦过；进船舱时黑色排线收拢；码头到机场用光圈跟着人物收放；最后飞机进入白光。
- **往下滚**：最上面那张直接换成下一张，没有翻页、撕纸或移开的动画，像科技馆里的连续画片机。
- **按住画面从右往左拖**（或点右下角“向左拖动，看看这叠纸”）：整叠纸往后一拉，转成一点透视，露出一排纸的侧边。当前年龄的那几张（最多 8 张）描边高亮，旁边一个斜放的铅笔大括号，括号尖后面是年龄（英文 Inter 数字；中文书法繁体，如“十七歲”）和这段经历（OpenDyslexic）。往回拖或按 Esc 收起。
- **年龄与文字**：分成 3、6、10、12、14、16、17、18、19 岁九段，画面不变，只是把画分给不同年龄：3 岁是爬行、站起、走出门；6 岁是小路和书包；10、12、14 岁分骑车那段；16 岁是丢下自行车、坐车开向海边；17 岁是码头和船头；18 岁是到达新城市、走向飞机；19 岁是起飞。文字来自旧版 Personal 页面，拆分到各个年龄（中文是我译的）。年龄上方显示年份（2010 … 2026）。18 岁下面有 `summary 2025` 按钮，19 岁下面有 `summary 2026` 按钮；还没有链接时显示“即将上线”。都写在 `assets/js/personal-life.js`：`start` 是这一段从哪张画开始（[段落名, 第几张]），`link` 的 `href` 填上地址按钮就能点。
- **中文年龄的字体**：数字用马善政（Ma Shan Zheng），“歲”用霞鹜文楷 TC（免费字体里只有它有繁体“歲”），都裁剪成只含这几个字，共约 4 KB，SIL OFL。真正的赵孟頫字体（方正、汉仪）需要商用授权；买了以后在 `assets/css/personal.css` 的 `--brush` 里换掉即可。
- **加速与房间**：滚完最后一张，镜头加速穿过一排纸框，尽头亮起一圈光，进入一个空荡的 3D 房间（three.js）。地面是一层浅水，会倒映、会轻轻晃，东西落下或拖过时泛起涟漪；头顶一盏暖色的灯照出一圈光，光柱里有灰尘。光下堆着礼物（物理引擎 cannon-es），可以拖动、扔开；点一下礼物，会弹出一张手写字（Segoe Print）的小卡片，写一句话和送礼的年份。手机上手指按在礼物上是拖动，按在别处照常滚动页面。
- **礼物现在是示例**（毛绒熊、礼盒、书、杯子、信、球），文字也是占位。在 `assets/js/personal-life.js` 的 `gifts` 里改：`kind` 选模型，`colour` 改颜色，`note` 写中英文各一句，`year` 写年份。
- 房间代码在 `scripts/personal-room.src.js`，改完运行 `node scripts/build-room.mjs`，生成 `assets/js/personal-room.js`（约 170 KB gzip，只在快滚到结尾时才加载）。

## Academic

顺序保持原来的设计：首屏 → 教育 → 职业 → 项目 → 荣誉 → 下一站（Next stop）。原则是少放元素、多留白，排版优先，文字能短就短。

- 首屏：“Hello, here is / **Yu YiYang** / in detail.”。名字从遮罩里升起，两行小字（OpenDyslexic）从左往右写出来。底部露出一点铅笔素描的地球。
- 素描地球（`academic-globe.js`）：Natural Earth 海岸线、铅笔排线的陆地、阴影一侧的交叉排线、很淡的经纬线，几个城市用虚线连起来。往下滚动时地球升起、转向东南亚、飞到教育一节的左侧。到位后新加坡落下一枚图钉，旁边手写坐标 “1.35° N · 103.82° E”。再往下滑一点，地球在屏幕中间停住，绕地轴（从北极指向天空的方向看）顺时针转一点，图钉落到杭州，新加坡的图钉随之消失；之后地球随页面滚走。（之前的红色水彩已去掉。）手机上没有“停住”这一段，转动更短。
- 教育：两所学校用同一套排版：左边是年份、校名、专业、证书，右边固定一列放成绩（新加坡理工 3.94 / cGPA 4.00，绿城育华 14 / raw ELR2B2），两所学校的大数字和小字上下对齐。每所学校下面一条“课外活动与社团”下拉条，默认折叠；新加坡理工的活动点开后，详情从右侧侧拉框滑出（Esc 或点空白处关闭，里面还能跳到相关项目报告）。侧拉框的内容写在页面末尾的 `<template id="sheet-…">` 里。
- 职业：左边是经历，右边一块大黑色长方形从屏幕右侧滑入，再分成 13 个大小不一的照片格（目前是占位）。悬停照片时，对应的经历会高亮；反过来也一样。每段经历一个 `<article data-exp="…">`，照片用同一个 `data-exp` 指向它，以后加多段实习或工作只需照这个格式增加。照片格是普通 HTML，不是 JavaScript 生成的（`<figure>` 只是一个装图片的盒子，JS 只负责滑入动画和悬停高亮）。放照片的方法见下面的“怎么放照片”。
- 项目：七个项目排成一列大字索引。悬停时其余几行变淡，项目封面跟着指针出现；手机上每行右侧显示小封面。点击打开完整报告。
- 项目封面：七张手绘封面（钢笔线条 + 排线，配水彩或油画棒，低饱和度，透明背景），由 `scripts/draw-covers.mjs` 生成。深色模式下以“深底浅线”显示。
- 荣誉：年份大字 + 细线排版，细线进入视口时从左往右画出。
- 下一站：暖墨色关系图，连线从中心慢慢向外画开。悬停某个关键词时，一条金线从 “Next stop.” 出发，沿分支一路走到那个词，逐渐盖过原来的线；金线到达后才弹出说明。移开时金线收回。键盘聚焦或点击会立刻打开说明。
- 页脚抽屉（参照 sgpolyco.vercel.app）：屏幕底部常驻一条撕纸边下的“Keep in touch”标签，点击后整块页脚滑上来。桌面排版参照 GoodFarm 的页脚：左边是 YU YIYANG、两行介绍（含“懿想天开，洋帆启航”和手写的 Yu with you）、邮箱；中间是页面链接；右边是 4 × 2 的社交图标（Facebook、Instagram、Discord、YouTube、TikTok、Bilibili、GitHub、微信）；底部一行是 SINGAPORE POLYTECHNIC / SCHOOL OF COMPUTING 和专业名。手机上图标排成一行 8 个，页面链接横排。还没有链接的图标显示为半透明，填链接的方法见 HTML 里的注释（图标来自 Simple Icons，CC0）。
- 字体：标题与正文仍是 Inter + Lora；手写短注用 Segoe Print（Windows 自带），其他系统回退到打包的 Patrick Hand；首屏小字与报告里图表的说明文字用 OpenDyslexic。
- 右侧有一列很小的章节索引（01—05），只在宽屏显示。页头往下滚动时收起，往上滚动时出现。
- 深色 / 浅色切换：页头和报告顶部都有按钮。第一次访问跟随系统设置，切换后会记住（`localStorage` 键 `yyy-theme`）；支持 View Transitions 的浏览器里，新主题会从按钮处以圆形展开。深色模式下地球变成“黑底白描”，职业的大长方形变成浅色，页脚抽屉也反过来。

每个项目点开是一篇完整报告（地址 `#/work/<id>`，可直接分享、可用浏览器后退关闭）：

- 居中的标题与导语，左侧带编号的目录，中间阅读栏，右侧项目信息（时间、角色、团队、工具、链接、数据下载）。
- 滚动后顶部出现当前章节条，点击可跳到任意章节；顶部细线显示阅读进度。
- 图表用 JS 现场绘制自真实数据：折线图从左往右画出（前端有一个点跟着走），环形图转一整圈同时展开，柱状图从基线生长，热力图逐列出现，查询耗时的点沿对数轴滑到目标位置。每张图都能悬停看数值、切换视图、展开数据表，部分可下载原始数据。
- 宽幅 ERD 可点开原尺寸查看。Escape 依次关闭大图、章节菜单和报告。

### 怎么放照片（职业经历的照片格）

1. 把照片放进 `assets/images/experience/`，比如 `jinyang-01.jpg`。
2. 打开 `academic.html`，找到 `<div class="exp-grid">`。每个格子长这样：

   ```html
   <figure class="exp-photo" data-exp="jinyang" style="--c:3;--r:2;--i:0"><span class="exp-ph-num">01</span><figcaption>…</figcaption></figure>
   ```

3. 把 `<span class="exp-ph-num">01</span>` 换成一张普通的图片：

   ```html
   <figure class="exp-photo" data-exp="jinyang" style="--c:3;--r:2;--i:0"><img src="assets/images/experience/jinyang-01.jpg" alt="写一句照片内容"><figcaption>…</figcaption></figure>
   ```

- `--c` 是占几列宽，`--r` 是占几行高，`--i` 是出现的先后顺序；图片会自动裁切填满格子。
- `data-exp="jinyang"` 表示这张照片属于哪段经历，要和左边 `<article class="exp-entry" data-exp="jinyang">` 对上。以后加新经历，就新写一个 `<article data-exp="新名字">`，它的照片也写 `data-exp="新名字"`。
- 现在 13 个格子刚好铺满 6 列 × 5 行；如果改了格子大小或数量，留意别让总面积留下空洞。

### 重新生成插画与数据（可选）

```powershell
npm.cmd install                     # 只装构建工具：roughjs、world-atlas、topojson-client、两个字体包
node scripts/draw-covers.mjs        # 七张封面；需要 Playwright + Chromium
node scripts/build-hand.mjs         # 线描小画（帆船、月桂枝、箭头）
node scripts/build-globe.mjs        # 地球的陆地轮廓（Natural Earth 1:110m，公有领域）
node scripts/build-plane.mjs        # Dear Yu 寄信时的铅笔纸飞机
node scripts/build-room.mjs         # Personal 结尾的礼物房间（three.js + cannon-es 打包）
```

字体许可在 `assets/fonts/`：OpenDyslexic 与 Patrick Hand 都是 SIL OFL。Segoe Print 是微软字体，不能打包分发，所以只在装了它的电脑上使用。封面原本想从 Unsplash 找图，但 Unsplash 拦截了这台云端机器的访问，所以全部改为代码手绘。

### 本地预览

需要 Node.js 18+，无须安装依赖：

```powershell
npm.cmd run dev
```

打开 http://127.0.0.1:4173/ （即首页 `another-me.html`；Academic 在 http://127.0.0.1:4173/academic.html ）。

### 文件组织

- `academic.html`：页面结构与中英文文案（`data-en` / `data-zh`）。
- `assets/css/site.css`：本地 Lora / Inter 字体、浅色与深色两套颜色变量、页头、手机菜单、主题切换。
- `assets/css/academic.css`：首屏、各章节、项目索引、荣誉、下一站与响应式布局。
- `assets/css/academic-report.css`：报告页与图表样式。
- `assets/js/academic.js`：语言（`yyy-language`）与主题（`yyy-theme`）切换、页头与章节索引、进场动画、职业照片联动、页脚抽屉、项目悬停预览、报告路由与焦点管理。
- `assets/js/academic-next.js`：“下一站”关系图的连线、金线动画、说明浮层和手机竖排布局。
- `assets/js/academic-hand.js`：手写短注从左往右写出、线描小画按笔画画出；小画数据在 `academic-hand-data.js`（由 `node scripts/build-hand.mjs` 生成）。
- `assets/js/academic-globe.js`、`academic-globe-data.js`：素描地球与陆地数据（`node scripts/build-globe.mjs` 生成）。
- `another-me.html`、`assets/css/another-me.css`、`assets/js/another-me.js`：Dear Yu 页面（打字、半页 / 整页、收件箱、写信、寄出）；`another-me-ripple.js` 是 ASCII 水面；`another-me-plane.js` 是纸飞机线条（`node scripts/build-plane.mjs` 生成）。
- `about.html`、`assets/css/personal.css`、`assets/js/personal.js`：Personal 页（一叠画、滚动换画、拖动看侧边、年龄与括号、加速、加载房间）；`personal-reel.js` 画所有画面；`personal-life.js` 是年龄文字与礼物；`personal-room.js` 是打包好的房间（源码 `scripts/personal-room.src.js`）。
- `assets/css/drawer.css`：Academic 与 Personal 共用的页脚抽屉。
- `assets/images/covers/`：七张项目封面（WebP，1200 × 800，透明背景），由 `node scripts/draw-covers.mjs` 生成。
- `assets/js/academic-content.js`：项目信息（类别、时间、角色、团队、工具、链接、插图）。
- `assets/js/academic-reports.js`：七篇双语报告，按段落 / 数字 / 图表 / 图片 / 表格 / 代码块组织。
- `assets/js/academic-report.js`：报告渲染、目录、当前章节条、大图查看。
- `assets/js/academic-charts.js`：动画图表（折线、环形、柱状、对数哑铃图、日历热力图）与数字递增。
- `assets/js/academic-chart-data.js`：由 `node scripts/build-chart-data.mjs` 从 `assets/reports/` 下的 CSV / JSON 生成，请勿手改。
- `assets/reports/`：项目截图、notebook 原始输出、训练记录、技术示意图。
- `assets/images/`：Logo、撕纸边（来自 SPCO 项目）和 `covers/`。
- `assets/vendor/gsap.min.js`、`assets/fonts/`：本地依赖与字体及许可。

保持原生 HTML / CSS / JS，无构建框架。

### 内容

保留：新加坡理工学院应用人工智能与分析专业（2025.04 — 2028.04 预计）、cGPA 3.94/4.00、嵌入式 AIoT 与 5G 通信工程辅修证书、71 CCA 积分与三项课外活动、2026 年 3—4 月杭州金扬智能科技实习、三项荣誉（2026 院长荣誉榜、2023 英文配音金奖、2018 语文报杯第十名）、七个项目和“下一站”。更早的学校经历没有放回。实习介绍压缩成两句。

图表数字的来源、实验条件和边界见 [report-sources.md](docs/report-sources.md)；视觉方向见 [art-direction.md](docs/art-direction.md)。

### 验证

Chromium 中检查了 1440 / 768 / 390 px 宽度、浅色与深色、中英文；七篇报告在每种组合下都打开并滚动到底，没有控制台错误、缺失文件或横向溢出。这一轮另外检查了：地球从首屏到教育一节的飞行过程与新加坡图钉、深色下的地球、职业照片格的滑入与悬停联动、下一站金线的行进与收回、页脚抽屉的打开 / Escape 收起，以及手机上的首屏、地球与照片格。
