/* Personal: the words around the reel and the gifts in the room. Edit this file to change them.
 *
 * ages: one entry per stop. `shots` are the parts of the reel it covers (see personal-reel.js:
 *   room, path, ride, car, wave, pier, hulldoor, bow, dock, iris, airport, takeoff). `age` is shown as a
 *   numeral in English and in calligraphy in Chinese (`zhAge`, e.g. 十七). The text comes from the old
 *   Personal page; add more stops (one age per stop) by splitting the shots between them.
 *
 * gifts: what lies in the room at the end. `kind` picks the model (bear, box, book, mug, card, ball);
 *   `colour` tints it; `note` is the line shown when it is clicked (handwritten), `year` the year it was
 *   given. The entries below are placeholders: replace them with the real gifts. */
window.PERSONAL_LIFE = {
  ages: [
    {
      age: 7, zhAge: '七', years: '2007 — 2014', shots: ['room', 'path'],
      title: ['Ink still drying, fingers learning', '墨迹未干，指尖初学'],
      text: [
        'Born in Zhejiang, China. Before I wrote code, I practised calligraphy: the discipline of brush and ink, the patience of getting a single stroke right. My early years ran to the flow of the erhu. Computers were for Word and Excel only.',
        '生于中国浙江。写代码之前，我先学的是书法：笔墨的规矩，把一笔写对的耐心。小时候的日子跟着二胡的旋律走；电脑只用来开 Word 和 Excel。'
      ]
    },
    {
      age: 15, zhAge: '十五', years: '2014 — 2022', shots: ['ride'],
      title: ['Two wheels, a wider world', '少年不识路远近'],
      text: [
        'The world got bigger. Two wheels carried me further than my feet ever could, past the familiar streets and into questions I did not yet know how to ask. Discipline from the arts, logic from mathematics, curiosity from everything in between.',
        '世界变大了。两个轮子带我走得比双脚更远，穿过熟悉的街道，走进那些我还不知道怎么问的问题。艺术给我自律，数学给我逻辑，其余的一切给我好奇。'
      ]
    },
    {
      age: 17, zhAge: '十七', years: '2023 — 2024', shots: ['car', 'wave', 'pier', 'hulldoor', 'bow', 'dock'],
      title: ['Everything from the start again', '万事从头越'],
      text: [
        'Moving to Singapore was a blank slate: a new country, new rhythms, new rules. I took on the O-Levels with everything I had. Summer roads, windows down, the feeling that everything was about to change. And it did.',
        '来到新加坡，一切从零开始：新的国家，新的节奏，新的规则。我全力以赴准备 O-Level。夏天的路，摇下的车窗，总觉得什么都要变了。后来真的变了。'
      ]
    },
    {
      age: 19, zhAge: '十九', years: '2025 — now', shots: ['iris', 'airport', 'takeoff'],
      title: ['The ground fell away', '腾飞'],
      text: [
        'Singapore Polytechnic, Diploma in Applied AI & Analytics. In twelve months I went from “Hello World” to running YOLO models on edge devices: full-stack work, embedded AI, robotics, a WRO team and a turn as school speaker. The ground fell away, and I found I could fly.',
        '进入新加坡理工学院，读应用人工智能与分析。十二个月里，从 “Hello World” 走到在边缘设备上运行 YOLO 模型：全栈开发、嵌入式 AI、机器人，参加 WRO，也做过学校的演讲者。地面远去，我发现自己也能飞。'
      ]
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
