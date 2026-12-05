# CLUB EXAM · 新对话 5 秒接手手册（研发 & 运营总控）

> **致新对话中的 AI 助手与协作者**：阅读本文件即可完整掌握项目现状、线上环境、品牌定位、扩展规范与工作红线，无需翻阅历史聊天记录。

---

## 1. 项目与品牌档案

- **产品名称**：CLUB EXAM（主队死忠度深度大考）
- **工作室品牌**：**第十二人实验室 · PitchLab**
- **本地工作区**：`D:\Codex\club-exam`
- **GitHub 仓库**：`https://github.com/pitchlab-dev/club-exam`（`main` 分支，Git 提交使用匿名邮箱 `347343651+pitchlab-dev@users.noreply.github.com`）
- **线上双域名（推送 `main` 后约 30 秒自动同步）**：
  - 主推线路（Cloudflare Pages）：`https://club-exam.pages.dev/`
  - 备用线路（GitHub Pages）：`https://pitchlab-dev.github.io/club-exam/`
- **自媒体与运营配置（统一维护在 `js/config.js` 与 `index.html`）**：
  - **小红书**：`第十二人实验室`（小红书号：`27760202772`）
  - **微信公众号**：`第十二人实验室`（二维码：`assets/wechat-qr.png`，后台已配置被关注自动回复）
  - **数据统计**：Microsoft Clarity（项目 ID：`znmgznog8r`，后台 `https://clarity.microsoft.com/projects/view/znmgznog8r/dashboard`）
  - **站内反馈直投**：Web3Forms（Key 配置在 `js/config.js` 的 `FEEDBACK_ACCESS_KEY`，直投作者 Gmail；兜底外部问卷为腾讯问卷 `FEEDBACK_FORM_URL`）

---

## 2. 技术栈与视觉审美红线

- **技术栈**：纯原生 HTML5 + CSS3 + ES6 Modules（**无 Node.js / 无构建工具**，本地环境有 Python 3.13 + Pillow）。
- **设计红线（严禁破坏）**：
  - **Apple Card 级暗黑克制美学**：深空底色 `#08090c` + 1px 顶部微高光边 + 大面积留白 + 单一视觉焦点。
  - **严禁土味花哨特效**：不加粒子礼花、弹跳卡通元素、高饱和霓虹堆砌。
  - **全内联 SVG 图标**：严禁使用依赖系统字体的脆弱 Unicode 符号（如 `✗`、`↻`）。
  - **多端兼容**：74%+ 流量来自手机微信内置浏览器，任何改动必须验收 `390×844` 手机视口与桌面端。

---

## 3. 新增「球队 / 国家队 / 球星专场」标准 4 步 SOP

> **扩展说明**：`js/data/clubs.js` 中每条数据均已预留 `category` 字段（`"club"` 俱乐部 | `"national"` 国家队 | `"player"` 球星专场）。后续新增球星专场无需新开域名，在当前站内新增分段切换条即可 100% 复用全部答题、PK、海报与埋点底座。

1. **准备高清图标 / 头像**：放入 `assets/crests/<id>.png`（500×500 透明底 PNG；深色单色徽章需提亮适配暗黑底）。
2. **编写 24 题专属题库**：新建 `js/data/questions/<id>.js`（导出 `export const QUESTIONS_<UPPER_ID> = [...]`）：
   - 严格 24 题，4 阶段（`stage: 1..4`）各 6 题；
   - 答案索引 `answer` 严格均匀分布为 `0/1/2/3` 各 6 题（6/6/6/6），避免连续重复；
   - 100% 事实准确，严禁编造比分、年份或球员。
3. **完成 3 处登记**：
   - `js/data/clubs.js`：登记条目（含 `id`、`category`、`motto`、`stadium`、5 档 `ranks`）；
   - `styles/themes.css`：追加 `body[data-club="<id>"]` 主题变量与 `.club-pattern` 暗纹；
   - `js/engine/quiz_engine.js`：import 题库并注册进 `QUESTION_BANK`。
4. **一键校验、升级缓存与验收**：
   ```powershell
   cd D:\Codex\club-exam
   python scripts/validate.py
   python scripts/bump_version.py
   python -m http.server 8765 --bind 127.0.0.1
   ```
   - 快捷验收参数：`/?demo=<id>&poster=0`（结算页）、`/?demo=<id>&poster=1`（海报）、`/?pk=<id>-87`（好友 PK 迎战卡）。

---

## 4. 推送上线规范（Windows + 本地代理）

- **铁律**：除非用户明确要求直接推，**重大功能改动默认先本地验收，经用户确认后再推送上线**。
- 本地 FlClash 代理端口为 `http://127.0.0.1:7890`，推送命令：
  ```powershell
  cd D:\Codex\club-exam
  git status -s
  git add -A
  git commit -m "feat: <清晰提交说明>"
  git -c http.proxy=http://127.0.0.1:7890 -c https.proxy=http://127.0.0.1:7890 push origin main
  ```

---

## 5. 内容运营红线（供运营新对话参考）

- **小红书 / 抖音防限流铁律**：
  - 发布的图片与视频**严禁出现二维码或 `https://` 完整链接**；
  - 正文不写“网址 / 链接 / 扫码 / 私信我发你”，统一引导评论区互动；
  - 评论区置顶拆字入口：`把汉字换成标点：club-exam点pages点dev`；
  - 严禁用作者的“青年清醒观点口播号”发足球测试，防止算法标签污染。
- **高转化内容母题**：`听劝迭代连载`（晒真实高分/卧底评论 → 展示听劝修题或上线新队 → 引导关注「第十二人实验室」催更下期）。

---

## 6. 后续演进 Roadmap（按需推进）

1. **首页分段筛选 + 传奇球星专场**（利用已预留的 `category: "club" | "national" | "player"`，上线梅西 / C罗 / 内马尔 / 齐达内等专场）。
2. **自定义短域名**（用户破千后，购入 ~¥10/年短域名绑至 Cloudflare Pages，彻底解决手打和偶发慢）。
3. **轻后端升级（Supabase）**：当流量需要展示“全网真实平均分 / 真实催更总票数 / 每周焦点战 5 题快考排行榜”时再接入，切忌过早引入重后端。
