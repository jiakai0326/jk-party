# JK Party · 联机派对游戏

**Version:** v0.14.0 · **In effect:** 2026-12-16 17:31 → now
**Previous:** v0.13.0 (2026-12-16 17:30 → 2026-12-16 17:31) — docs/archive/README_2026-12-16_1731.md

## What this is
Jia Kai 跟朋友玩的手机联机派对游戏，107 个小游戏，一个网页（2026-12-15 18:35 上线：🔢 头顶号码、🏓 真乒乓、🏀 手势投篮、🏹 手势射箭）。线上：https://jiakai0326.github.io/jk-party/ 。
私人项目，不是 ABC 的东西。不做太难的游戏（MOBA / 皇室战争类）、不做卡牌类；要喊来喊去的合作通关、摇手机那种。

## Stack
- 纯前端单页：`index.html`（由 `build.py` 拼出来，GitHub Pages 发布 main 分支）。
- Supabase（私人 project `jk-party`，ref `eyxmacwkdylpfapbketz`，Sydney）：房间、玩家、账号、配置、feedback。supabase-js 2.49.4 从 unpkg 载入。
- PeerJS 1.5.4：手机直连（WebRTC mesh），连不到自动走 Supabase realtime。
- 测试：Node 24 + Playwright + three@0.158.0（`package.json` devDependency；测试把 unpkg 的 three 换成本地的），用假的 Supabase。
- Build：Python 3（Windows 上用 `py`，`python` 是 Microsoft Store 的空壳）。

## Layout
- `src/tpl.html` — 外壳；`/*CSS*/` 和 `/*APP*/` 两个占位会被替换
- `src/app.js` — 主程序（一个大 IIFE，约 9000 行，100 个游戏大部分在这里）
- `src/g_new4.js` — 第四批 14 个合作游戏；build 时插在 `app.js` 的 `  // ═══ MAIN ═══` 前面
- `src/g_cam.js` — 📸 镜头大逃杀（第 101 个）：墙、草丛、3D 画面（three.js r158 从 unpkg 载入，载不到用 2D）；build 时也插在 MAIN 前面
- `src/g_hao.js` — 🔢 头顶号码（第 103 个）：3D 第一人称，额头四位数，正面才看得到；道具 💨 烟雾、🔭 望远镜、📷 拍照；3 分钟 / 先 7 杀
- `src/g_hoop.js` — 🏀 手势投篮：真的投篮动作（举手停一下 → 往上推 → 手腕往下压，压了比较准），推的速度 = 力、左右 = 方向；画面第一人称手拿球，镜头小画面画整只手骨架；没镜头就手指往上滑；60 秒，连进加分
- `src/g_dunk.js` — ⛹️ 街球单挑（2026-12-16）：每人跟电脑防守单挑 90 秒。全用镜头认手、没有摇杆：手上下拍 = 运球往前、手在画面左右 = 人左右走、快甩 = 胯下（防守在面前就晃倒 💥）、停 → 推 = 跳投 / 篮下灌篮；被挡太久被抄、10 秒没出手换球。没镜头：点 / 左右滑 / 往上滑。第三人称 2.5D canvas
- `src/g_hook.js` — 🪝 勾勾乐（2026-12-16）：先选英雄（炎炎 / 阿藤 / 铁皮 / 月牙，原创外观、强弱一样），three.js 3D 草地广场（载不到或手机太卡 < 18 帧自动换 2D）。地上长道具 ❤️ 补血 / 🛡️ 护盾（挡掉一整个钩子）/ 👟 加速 / 🔄 冷却重置；房主设定「红蓝组队」= 2v2 / 3v3（`teamOn` → 准备画面选队，用 `lobbyTeams`；同队打不到勾不到，剩一队赢）。俯视走位互打。摇杆走路；🪝 勾是主要伤害（35，拉过来 + 晕 1.2 秒，按住方向自己转圈、可拖着转、放手射出）；👊 打 2.5 秒冷却（10，打晕住的人连招 24，自动对准最近的人）；⚡ 闪现 6 秒。3 条命、2 分钟；CSS 写在文件里用 JS 注入
- `src/g_bow.js` — 🏹 手势射箭：捏住拉弓、往后拉、放开射；三局两胜（每局 4 支、45 秒，第 3 局靶会动），局间小结算 + 最终大结算；分数存 st.g.sc
- `src/g_pong.js` — 🏓 手挥大乒乓（第 102 个）：两队，MediaPipe tasks-vision 0.10.14 认手（jsDelivr + Google 模型约 8MB），认不到就手指拖
- `src/mic.js` — 🎤 开麦（顶栏按钮，走手机直连的 PeerJS call）；build 时也插在 MAIN 前面
- `src/app.css` + `src/extra2.css` + `src/extra3.css` — 样式（拼在一起；extra3 = 镜头游戏 + 开麦）
- `build.py` — 拼出 `party.html`
- `index.html` — 线上版本。改好、测试全过就用 `party.html` 覆盖它直接推（2026-12-15 起不用等他说「上线」）
- `test/srv.js` + `test/fake_sb.js` — 假 Supabase（内存表 + SSE），测试不碰真数据库
- `test/lib.js` — 开浏览器、开多个玩家（390×760 手机尺寸）
- `test/t_*.js` — 测试（见下）；截图写到 `shots/`（不进 git）

## Run it
```bash
npm install                      # 第一次：装 Playwright
npx playwright install chromium  # 第一次：装浏览器
py build.py                      # 出 party.html，打印字节数
node test/t_reg.js               # 回归：大厅、超级管理、同时存档、二选一出题、手忙脚乱延迟
node test/t_all.js               # 101 个游戏逐个开
node test/t_cam.js               # 镜头大逃杀：假镜头、传脸、按号码杀人、草丛、结束、一个人有电脑
node test/t_hao.js               # 头顶号码：正面才看得到、墙 / 烟挡、按错等、杀人复活换号、拍照、望远镜、7 杀结束、电脑会按你
node test/t_hoop.js              # 投篮
node test/t_dunk.js              # 街球单挑
node test/t_ready.js             # 开始前准备、选队、菜单不重画
node test/t_bow.js               # 射箭
node test/t_hook.js              # 勾勾乐：选英雄、3D 开着、键盘 / 摇杆走路、打扣血、闪现、钩子转圈放手勾中拉过来晕、真按钮、四种道具、打倒 3 次结束排名、一个人有电脑、红蓝组队（电脑补人、同队打不到 / 钩子穿过、剩一队赢）
node test/t_pong.js              # 乒乓：分队、拖板、反弹、得分到 7、电脑、真网络载 MediaPipe
node test/t_mic.js               # 开麦：用真的 PeerJS（要上网），A 开麦 B 听得到、关了就停
```
其他测试：`t_new4.js` 14 个新合作游戏玩到过关 · `t_chain.js` 接龙密码出题器 · `t_cup.js` / `t_cup2.js` 对决模式 · `t_brawl.js` 大乱斗 · `t_smoke.js` 冒烟。
`PROV=1 node test/...` 走「先给你看」那条路。

线上多人测试：网址加 `?as=q2`、`?as=q3`，同一个浏览器开第二、第三个身份。

## Environment
不用 env。页面里的 Supabase URL 和 publishable key 是公开的（编码后写在 `src/app.js` 开头）。数据库改动在 Supabase dashboard 的 SQL editor 做，没有 MCP。

## Current state
- 2026-12-16 v0.14.0：勾勾乐变 3D + 道具 + 组队（他说「UI 漂亮一点、真的 3D 英雄、地面好看、加道具或组队、组队要可以选跟谁」）：4 个原创英雄先选再打、3D 场地（矮石墙 + 火把 + 树林 + 青苔大石 + 水晶）、四种道具、红蓝组队（准备画面选队）。仍然不延迟：捡道具也是自己手机马上算，只送 'goi'。测试机没显卡 3D 只有十几帧，所以要量时间的部分用 2D 测。t_hook 37 项全过、t_reg 过、t_all 只有阿瓦隆 / 狼人杀（要 5 人）BAD。
- 2026-12-16 v0.12.0：勾勾乐改手感（他说「打人有延迟不够爽、伤害应该主要是钩子、1 技能要有 cd」）：🪝 勾 35 伤害（主要伤害），👊 打 2.5 秒冷却、10 伤害，打被勾晕的人 = 🔥 连招 24；打中 / 射钩子 / 闪现不排队马上送（以前排队，4 人约 170ms、6 人约 430ms）；打中停 0.06–0.09 秒 + 火花 + 往前冲一步；按钮上显示冷却秒数。
- 2026-12-16 v0.11.0：⛹️ 街球单挑上线（投篮游戏照留）。运球 / 胯下 / 跳投 / 灌篮全部认手；晃倒后进球 +1、灌篮 +2，连进 3 球起 +1。t_dunk、t_reg、t_hoop 全过，t_all 107 个只有阿瓦隆 / 狼人杀 BAD。
- 2026-12-16 v0.13.0：开始前大家要按「✅ 我看懂了，准备好」才开始（画面有规则；全部在线真人都好了自动开；房主可以「不等了，直接开始」或取消；只有一个真人就直接开）。分队游戏（拔河、红蓝密码、篮球传奇、射击 / 贪吃蛇地盘 / 炸弹人的分队模式）在准备画面选红 / 蓝，没选的补人少那队、人数自动拉平、先选的不会被搬。菜单 / 超级管理要点几下才关、开菜单卡：弹出来的画面搬去 #ov，不跟游戏一起重画。t_ready 新测试；t_reg、t_smoke、t_chain 改成会按准备。
- 2026-12-16 v0.10.0：🪝 勾勾乐上线。自己的走路 / 出招 / 钩子全在自己手机算（按下去马上动），只广播结果；打中由出手的人判定、被打的人自己扣血 / 被拉 / 晕。t_hook 全过、t_reg 全过、t_all 只有阿瓦隆 / 狼人杀（要 5 人）BAD。
- 2026-12-16 v0.9.0（00:35 上线）：乒乓修延迟 / 打到那一下掉帧——不是房主的人挥到，自己画面马上回球（不等房主）；换球不瞬移（200ms 收回）；挥拍认得更快（看 60ms）、时机照手最快那一下算；镜头小画面改 DOM video、字不用 shadowBlur。
- 2026-12-15 v0.6.1（19:00 上线）：射箭改三局两胜 + 局间 / 最终结算画面。
- 2026-12-15 v0.8.0（23:45 上线）：投篮改成真的投篮动作——认 21 个手部点，举手停一下 → 往上推（速度 = 力、左右 = 方向）→ 手腕往下压（准一点，✨）；没先停就挥不会投；第一人称手拿球、投完鹅颈手。以后做好测过就直接上线。
- 2026-12-15 v0.7.0（22:03 上线）：认手（MediaPipe）搬进 Web Worker、默认 CPU，乒乓 / 投篮 / 射箭开镜头 60fps；头顶号码地上 6 个道具（🔭💨📷🎭👟），望远镜要捡才有。
- 2026-12-15 v0.6.0（18:35 上线）：merge 三个 session 的 branch——claude/pong-swing-742b16（乒乓改成认挥拍：速度 = 力度、左右 = 方向，透视球台，canvas 自己画）、claude/hoop-game-7c5ee2（🏀 手势投篮 g_hoop.js，60 秒，2.5D canvas）、claude/bow-game-5467d6（🏹 手势射箭 g_bow.js，捏住拉弓放手射，three.js）。t_all 103/105。
- 2026-12-15 v0.5.0（18:04 上线）：🔢 头顶号码（照 Figure Me Out 玩法，自己的名字 / 角色 / 地图），t_all 101/103。真乒乓、投篮、射箭在三个 session 的 branch 做，做完 merge。
- 2026-12-15 v0.4.0（17:55 上线）：🏓 手挥大乒乓；iPhone 开麦修好（开麦时 audioSession 换成 auto，原本 sfx 一直设 playback → InvalidStateError）；对战分类「brawl street」被我粘成一个词，修回。全部测试过，t_all 100/102。
- 2026-12-15 v0.3.0（17:20 上线）：镜头大逃杀改 3D、加 16 面墙/箱子（挡路、挡视线）；开麦不用等 ⚡、开不了会留一张写原因 + 诊断的卡片。t_cam、t_mic、t_reg、t_new4 全过，t_all 99/101。
- 2026-12-15 v0.2.0：加了 📸 镜头大逃杀 + 🎤 开麦，16:40 上线（fdea741，线上 sha 跟 git 一样，打开没报错）。t_cam、t_mic、t_reg、t_new4 全过，t_all 99/101（阿瓦隆、狼人杀要 5 人）。
- 2026-12-15 v0.1.0：`py build.py` 出来的 `party.html` 跟线上 index.html 一模一样（统一换行符后 sha256 相同）。
- 12 月做了：大厅重做 + 30 个角色、`shuaideman` 户口自动超级管理、手机直连 ⚡、「先给你看」（约 0.07 秒）、大乱斗修好、合作游戏第三批 5 个 + 第四批 14 个、接龙密码 12 种线索 + 🧠 烧脑、🏆 对决模式、二选一「✍️ 下一题我来出」。
- 还没用真手机验证的 → `docs/KNOWN_ISSUES.md`。

## For AI agents
改任何东西前先读 `AGENTS.md`。工作队列：`docs/TASKS.md`。JK 里的项目页：`C:\Users\poo\Documents\JK\personal\party-game\README.md`。
