/* Personal: the words around the reel and the gifts in the room. Edit this file to change them.
 *
 * ages: one entry per age, in order. `start` is where its drawings begin, as [shot, frame within that shot]
 *   (shots in personal-reel.js: room 38, path 23, ride 16, car 18, wave 3, pier 10, hulldoor 2, bow 10,
 *   dock 7, iris 4, airport 14, takeoff 10 frames); an age runs until the next one starts. `age` is shown as a
 *   numeral in English and in calligraphy in Chinese (`zhAge`, e.g. 十七); `year` above it. `title` and
 *   `text` are [English, Chinese]; the text comes from the old Personal page, split across the ages.
 *   `link` adds a button under the text: { label, href } (no href yet: shown as coming soon).
 *
 * gifts: what lies in the room at the end. `kind` picks the model (bear, box, book, mug, card, ball);
 *   `colour` tints it; `note` is the line shown when it is clicked (handwritten), `year` the year it was
 *   given. The entries below are placeholders: replace them with the real gifts. */
window.PERSONAL_LIFE = {
  ages: [
    {
      age: 3, zhAge: '三', year: '2010', start: ['room', 0],
      title: ['First steps outside alone', '第一次独自走出门'],
      text: ['Born in Zhejiang, China, in 2007. First the floor, then the doorway, then the light outside it.', '2007 年生于中国浙江。先是地板，然后是门口，再然后是门外的光。']
    },
    {
      age: 6, zhAge: '六', year: '2013', start: ['path', 0],
      title: ['Ink still drying, fingers learning', '墨迹未干，指尖初学'],
      text: ['Before I wrote code, I practised calligraphy: the discipline of brush and ink, the patience of getting a single stroke right. My days ran to the flow of the erhu; computers were for Word and Excel only.', '写代码之前，我先学的是书法：笔墨的规矩，把一笔写对的耐心。日子跟着二胡的旋律走；电脑只用来开 Word 和 Excel。']
    },
    {
      age: 10, zhAge: '十', year: '2017', start: ['ride', 0],
      title: ['Two wheels, a wider world', '两个轮子，更大的世界'],
      text: ['The world got bigger. Two wheels carried me further than my feet ever could.', '世界变大了。两个轮子带我走得比双脚更远。']
    },
    {
      age: 12, zhAge: '十二', year: '2019', start: ['ride', 5],
      title: ['Past the familiar streets', '走出熟悉的街道'],
      text: ['Past the familiar streets and the routines, into questions I did not yet know how to ask.', '穿过熟悉的街道和日常，走进那些我还不知道怎么问的问题。']
    },
    {
      age: 14, zhAge: '十四', year: '2021', start: ['ride', 11],
      title: ['The road stretched further than I could see', '少年不识路远近'],
      text: ['A slow accumulation: discipline from the arts, logic from mathematics, curiosity from everything in between. I did not know where the road was leading, only that it went further than I could see.', '慢慢地积累：艺术给我自律，数学给我逻辑，其余的一切给我好奇。我不知道路通向哪里，只知道它比我看得见的更远。']
    },
    {
      age: 16, zhAge: '十六', year: '2023', start: ['car', 0],
      title: ['Summer roads, windows down', '夏天的路，摇下的车窗'],
      text: ['Summer roads, windows down, and the feeling that everything was about to change. “Python” was still just a snake to me, but mathematics was quietly laying the groundwork.', '夏天的路，摇下的车窗，总觉得什么都要变了。那时 “Python” 对我来说还只是一条蛇，但数学已经在悄悄打地基。']
    },
    {
      age: 17, zhAge: '十七', year: '2024', start: ['pier', 0],
      title: ['Everything from the start again', '万事从头越'],
      text: ['Moving to Singapore was a blank slate: a new country, new rhythms, new rules. I took on the O-Levels with everything I had.', '来到新加坡，一切从零开始：新的国家，新的节奏，新的规则。我全力以赴准备 O-Level。']
    },
    {
      age: 18, zhAge: '十八', year: '2025', start: ['dock', 0],
      title: ['Engineering what comes next', '动手做出下一步'],
      text: ['Singapore Polytechnic, Diploma in Applied AI & Analytics. From “Hello World” to YOLO models running on edge devices.', '进入新加坡理工学院，读应用人工智能与分析。从 “Hello World” 走到在边缘设备上运行 YOLO 模型。'],
      link: { label: 'summary 2025', href: 'https://docs.google.com/document/d/1IcjmMDkGir5S6MX3Vo9gegNx46hyLrhS/edit?usp=drive_link&ouid=112146561680523432331&rtpof=true&sd=true' }
    },
    {
      age: 19, zhAge: '十九', year: '2026', start: ['takeoff', 0],
      title: ['The ground fell away', '腾飞'],
      text: ['Full-stack work, embedded AI, robotics, a WRO team, a turn as school speaker. The ground fell away, and I found I could fly.', '全栈开发、嵌入式 AI、机器人，参加 WRO，也做过学校的演讲者。地面远去，我发现自己也能飞。'],
      link: { label: 'summary 2026', href: 'https://docs.google.com/document/d/1mO1jmPV3i_Sx-AhHfpYlmA3-7nqHjW7X/edit?usp=drive_link&ouid=112146561680523432331&rtpof=true&sd=true' }
    }
  ],
  gifts: [
    { kind: 'bear', colour: '#c9a27a', note: ['(placeholder) A line about this gift, or about the person who gave it.', '（示例）写一句关于这份礼物，或送礼的人的话。'], year: '20—' },
    { kind: 'box', colour: '#b5523a', note: ['(placeholder) Replace with the real gift.', '（示例）换成真实的礼物。'], year: '20—' },
    { kind: 'book', colour: '#4f6d8a', note: ['(placeholder) Replace with the real gift.', '（示例）换成真实的礼物。'], year: '20—' },
    { kind: 'mug', colour: '#e9e2d0', note: ['(placeholder) Replace with the real gift.', '（示例）换成真实的礼物。'], year: '20—' },
    { kind: 'box', colour: '#6f8f6a', note: ['(placeholder) Replace with the real gift.', '（示例）换成真实的礼物。'], year: '20—' },
    { kind: 'card', colour: '#f1e7d3', note: ['(placeholder) Replace with the real gift.', '（示例）换成真实的礼物。'], year: '20—' },
    { kind: 'ball', colour: '#d8b26a', note: ['(placeholder) Replace with the real gift.', '（示例）换成真实的礼物。'], year: '20—' },
    { kind: 'bear', colour: '#8f7a68', note: ['(placeholder) Replace with the real gift.', '（示例）换成真实的礼物。'], year: '20—' }
  ]
};
