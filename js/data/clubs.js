/**
 * 主队配置中心（纯数据驱动，后续扩充新主队只需在此登记并添加对应题库文件）
 */

export const STAGES = [
  {
    id: 1,
    code: "STAGE 01 / 04",
    name: "入门热身",
    short: "入门热身",
    desc: "先确认你不是刚刷完 15 秒短视频的纯路人。",
    pointsEach: 4,
  },
  {
    id: 2,
    code: "STAGE 02 / 04",
    name: "经典名场面",
    short: "经典名场面",
    desc: "那些让你凌晨三点在宿舍/客厅不敢喊出声的瞬间。",
    pointsEach: 4,
  },
  {
    id: 3,
    code: "STAGE 03 / 04",
    name: "冲浪热梗鉴定",
    short: "冲浪热梗",
    desc: "不光要看球，还得懂懂球帝和贴吧的暗语。",
    pointsEach: 4,
  },
  {
    id: 4,
    code: "STAGE 04 / 04",
    name: "骨灰名宿压轴",
    short: "骨灰压轴",
    desc: "真正的死忠分水岭，答对这 6 题直接封神。",
    pointsEach: 4.6667, // 6*4 + 6*4 + 6*4 + 6*4.6667 = 100 分
  },
];

export const CLUBS = [
  {
    id: "barca",
    name: "巴塞罗那",
    enName: "FC BARCELONA",
    monogram: "FCB",
    crest: "./assets/crests/barca.png",
    tagline: "红蓝信仰、拉玛西亚、诺坎普奇迹与杠杆经济学。",
    accent: "#a50044",
    accent2: "#004d98",
    gold: "#edbb00",
    accentSoft: "rgba(165, 0, 68, 0.28)",
    shadow: "rgba(165, 0, 68, 0.42)",
    stripes: ["#a50044", "#004d98", "#edbb00"],
    posterBg: ["#180611", "#051226"],
    ranks: [
      {
        min: 90,
        title: "诺坎普编外股东",
        verdict: "拉波尔塔签字前都得先问你意见。你经历过六冠王的极乐，也扛得住安菲尔德与里斯本的至暗，血液里流淌着纯正的红蓝基因。",
        beat: "96%",
      },
      {
        min: 75,
        title: "加泰凌晨守夜人",
        verdict: "熬夜看球从不缺席，对 MSN、梦三和拉玛西亚如数家珍。偶尔会被后防天团气到血压飙升，但下周凌晨照样定好闹钟。",
        beat: "81%",
      },
      {
        min: 60,
        title: "拉玛西亚云球探",
        verdict: "名场面和热梗基本都懂，能在评论区和皇马球迷对线三百回合，但部分骨灰级细节还得再补两节红蓝队史课。",
        beat: "58%",
      },
      {
        min: 40,
        title: "杠杆经济学旁听生",
        verdict: "比起传控战术，你似乎更关注巴萨今天又撬动了第几根杠杆、注册了哪位新援。建议多看两场完整直播再自称萨迷。",
        beat: "32%",
      },
      {
        min: 0,
        title: "伯纳乌派来的卧底",
        verdict: "警报拉响！你在诺坎普考场交出了一份极其可疑的答卷。说实话，你手机壁纸是不是悄悄存着 15 座欧冠？",
        beat: "9%",
      },
    ],
  },
  {
    id: "city",
    name: "曼城",
    enName: "MANCHESTER CITY",
    monogram: "MCI",
    crest: "./assets/crests/city.png",
    tagline: "9320 奇迹、瓜氏传控、伊斯坦布尔三冠与 115 项指控。",
    accent: "#6cabdd",
    accent2: "#1c2c5b",
    gold: "#d4af37",
    accentSoft: "rgba(108, 171, 221, 0.28)",
    shadow: "rgba(108, 171, 221, 0.4)",
    stripes: ["#6cabdd", "#ffffff", "#1c2c5b"],
    posterBg: ["#071828", "#0b1429"],
    ranks: [
      {
        min: 90,
        title: "伊蒂哈德名誉顾问",
        verdict: "从 9320 绝杀到伊斯坦布尔加冕三冠，从边后腰倒脚到 115 条听证会，你比瓜迪奥拉摸头摸得还透彻，纯血蓝月名宿认证。",
        beat: "95%",
      },
      {
        min: 75,
        title: "瓜氏传控首席助教",
        verdict: "深谙“控球率不到 70% 就不舒服”的蓝月美学，德布劳内的手术刀直塞和罗德里的关键远射已经刻进你的 DNA。",
        beat: "79%",
      },
      {
        min: 60,
        title: "蓝月三冠见证官",
        verdict: "熟悉近年曼城统治英超的经典战役与热门玩梗，但往前翻到阿圭罗、大卫·席尔瓦时代的细节还有提升空间。",
        beat: "55%",
      },
      {
        min: 40,
        title: "115 条听证会路人",
        verdict: "你对“曼城有钱”和“哈兰德吃饼”印象深刻，但真考起战术和队史就有点露馅。今晚回去重温一遍《孤注一掷》吧！",
        beat: "29%",
      },
      {
        min: 0,
        title: "曼彻斯特红色卧底",
        verdict: "别装了，你其实是在老特拉福德那边刷完集锦顺路点进来的吧？建议出门左转去测隔壁红魔。",
        beat: "8%",
      },
    ],
  },
  {
    id: "bayern",
    name: "拜仁慕尼黑",
    enName: "FC BAYERN MÜNCHEN",
    monogram: "FCB",
    crest: "./assets/crests/bayern.png",
    tagline: "南部之星、罗贝里两翼齐飞、安联惨案制造机与绿茵好莱坞。",
    accent: "#dc052d",
    accent2: "#0066b2",
    gold: "#ffffff",
    accentSoft: "rgba(220, 5, 45, 0.28)",
    shadow: "rgba(220, 5, 45, 0.42)",
    stripes: ["#dc052d", "#ffffff", "#0066b2"],
    posterBg: ["#1f050b", "#071428"],
    ranks: [
      {
        min: 90,
        title: "安联南大王名宿",
        verdict: "Mia San Mia 刻在骨子里！无论是罗贝里内切、六冠王统治，还是慕尼黑高层大戏，你全都门儿清，直接颁发塞贝纳大街通行证。",
        beat: "97%",
      },
      {
        min: 75,
        title: "南部之星铁血拥趸",
        verdict: "见惯了德甲连冠也扛得住欧冠大场面，只要拜仁打出高速反击和两翼齐飞，你的多巴胺立刻拉满。",
        beat: "82%",
      },
      {
        min: 60,
        title: "德甲挖掘机观察员",
        verdict: "经典梗和知名球星都熟，平时没少看拜仁虐菜与欧冠硬仗，但对部分队史典故和细节还有点模糊。",
        beat: "57%",
      },
      {
        min: 40,
        title: "绿茵好莱坞吃瓜群众",
        verdict: "球赛看得不算多，但高层内斗、更衣室八卦和“凯恩魔咒”一个没落下。属于标准的新闻区活跃球迷。",
        beat: "31%",
      },
      {
        min: 0,
        title: "多特蒙德潜伏特工",
        verdict: "这分数太危险了，威斯特法伦的黄黑气息藏都藏不住。安联球场安保正在赶来的路上！",
        beat: "7%",
      },
    ],
  },
];

export const UPCOMING_CLUBS = [
  { id: "real_madrid", name: "皇家马德里", baseVotes: 328 },
  { id: "man_utd", name: "曼联", baseVotes: 294 },
  { id: "arsenal", name: "阿森纳", baseVotes: 261 },
  { id: "liverpool", name: "利物浦", baseVotes: 215 },
  { id: "argentina", name: "阿根廷国家队", baseVotes: 342 },
  { id: "ac_milan", name: "AC 米兰", baseVotes: 189 },
  { id: "inter", name: "国际米兰", baseVotes: 164 },
  { id: "chelsea", name: "切尔西", baseVotes: 152 },
];
