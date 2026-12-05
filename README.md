# CLUB EXAM · 主队死忠度深度大考

> **第十二人实验室（PitchLab）** 出品 · 零依赖、高质感暗黑体育杂志风 Web App（原生 HTML5 + CSS3 + ES6 Modules），手机微信与电脑端零安装直开。

- **主推线上地址（Cloudflare Pages）**：https://club-exam.pages.dev/
- **备用线上地址（GitHub Pages）**：https://pitchlab-dev.github.io/club-exam/

---

## 核心特性

- **15 支豪门与国家队 · 360 道专属深度考题**：巴塞罗那、皇家马德里、曼城、拜仁慕尼黑、曼联、利物浦、巴黎圣日耳曼、马德里竞技、阿森纳、AC 米兰、国际米兰、阿根廷国家队、切尔西、多特蒙德、托特纳姆热刺；每队 4 阶段（入门热身 → 经典名场面 → 冲浪热梗 → 骨灰压轴）× 6 题 = 24 题。
- **动态主队沉浸系统**：官方高清透明 PNG 队徽 + 独立换肤配色 + 专属球衣暗纹 + 主场队训过场幕布。
- **Apple Card 级居中结算卡 + 高清晒图海报（1080×1620 PNG）**：手机一屏完整截屏即大片；支持一键生成带自动二维码与作者署名的超清海报。
- **零后端好友 PK 挑战模式**：支持 `?pk=<clubId>-<score>` 专属战书链接，迎战卡 + 答题目标提示 + 结算胜/平/负微标。
- **站内 0 秒秒开暗黑反馈窗 & 作者名片**：内置 Web3Forms 静默直投邮箱（含防刷蜜罐与 30 秒节流 + 外部问卷兜底）与「第十二人实验室」公众号二维码 / 小红书号一键复制。

---

## 目录结构

```text
club-exam/
├── index.html                 # 单页应用入口与视图结构
├── README.md                  # 项目总览
├── PROJECT_GUIDE.md           # 新对话 / 研发与运营 5 秒接手手册（必读）
├── preview.bat                # Windows 一键本地预览
├── assets/
│   ├── crests/                # 15 枚 500×500 高清透明 PNG 队徽
│   ├── og-cover.png           # 社交分享封面图（1200×630）
│   └── wechat-qr.png          # 「第十二人实验室」公众号二维码
├── styles/
│   ├── main.css               # 核心排版、组件与 Apple Card 视觉系统
│   └── themes.css             # 15 支主队专属主题变量与球衣暗纹
├── js/
│   ├── main.js                # 应用启动入口
│   ├── config.js              # 全局运营配置（域名、表单 Key、自媒体名片）
│   ├── data/
│   │   ├── clubs.js           # 球队元数据、category 分类与 5 档段位评语
│   │   └── questions/         # 15 支球队独立题库（<id>.js）
│   ├── engine/
│   │   └── quiz_engine.js     # 纯计分与题库注册引擎
│   ├── ui/
│   │   ├── app_controller.js  # 视图流转、PK、复盘筛选、弹窗与埋点控制
│   │   └── poster_generator.js# 1080×1620 Canvas 海报渲染器
│   ├── utils/
│   │   ├── analytics.js       # Clarity / 百度统计安全上报封装
│   │   └── icons.js           # 全套内联 SVG 图标
│   └── lib/
│       └── qrcode.min.js      # MIT 本地二维码生成库
└── scripts/
    ├── validate.py            # 一键全量校验队徽、题库、主题与注册完整性
    └── bump_version.py        # 一键统一升级全项目静态缓存版本号 ?v=N
```

---

## 本地开发与校验

```bash
# 1. 本地预览
python -m http.server 8765 --bind 127.0.0.1

# 2. 全量校验所有球队题库与资产
python scripts/validate.py

# 3. 统一升级前端缓存版本号（避免微信浏览器读旧缓存）
python scripts/bump_version.py
```

---

## 部署与统计

- 仓库推送至 `pitchlab-dev/club-exam` 的 `main` 分支后，**Cloudflare Pages** 与 **GitHub Pages** 自动同步部署（纯静态，无需构建命令）。
- 行为埋点与热力图已接入 **Microsoft Clarity**（`index.html` `<head>`），业务事件包含 `exam_start`、`exam_finish`、`share_click`、`vote_click`、`cta_click`、`feedback_submit`。
