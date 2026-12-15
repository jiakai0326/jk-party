# JK Party · 联机派对游戏

**Version:** v0.1.0 · **In effect:** 2026-12-15 16:07 → now
**Previous:** — (first version)

## What this is
Jia Kai 跟朋友玩的手机联机派对游戏，100 个小游戏，一个网页。线上：https://jiakai0326.github.io/jk-party/ 。
私人项目，不是 ABC 的东西。不做太难的游戏（MOBA / 皇室战争类）、不做卡牌类；要喊来喊去的合作通关、摇手机那种。

## Stack
- 纯前端单页：`index.html`（由 `build.py` 拼出来，GitHub Pages 发布 main 分支）。
- Supabase（私人 project `jk-party`，ref `eyxmacwkdylpfapbketz`，Sydney）：房间、玩家、账号、配置、feedback。supabase-js 2.49.4 从 unpkg 载入。
- PeerJS 1.5.4：手机直连（WebRTC mesh），连不到自动走 Supabase realtime。
- 测试：Node 24 + Playwright（`package.json` devDependency），用假的 Supabase。
- Build：Python 3（Windows 上用 `py`，`python` 是 Microsoft Store 的空壳）。

## Layout
- `src/tpl.html` — 外壳；`/*CSS*/` 和 `/*APP*/` 两个占位会被替换
- `src/app.js` — 主程序（一个大 IIFE，约 9000 行，100 个游戏大部分在这里）
- `src/g_new4.js` — 第四批 14 个合作游戏；build 时插在 `app.js` 的 `  // ═══ MAIN ═══` 前面
- `src/app.css` + `src/extra2.css` — 样式（拼在一起）
- `build.py` — 拼出 `party.html`
- `index.html` — 线上版本。只有 Jia Kai 说「上线」才用 `party.html` 覆盖它
- `test/srv.js` + `test/fake_sb.js` — 假 Supabase（内存表 + SSE），测试不碰真数据库
- `test/lib.js` — 开浏览器、开多个玩家（390×760 手机尺寸）
- `test/t_*.js` — 测试（见下）；截图写到 `shots/`（不进 git）

## Run it
```bash
npm install                      # 第一次：装 Playwright
npx playwright install chromium  # 第一次：装浏览器
py build.py                      # 出 party.html，打印字节数
node test/t_reg.js               # 回归：大厅、超级管理、同时存档、二选一出题、手忙脚乱延迟
node test/t_all.js               # 100 个游戏逐个开
```
其他测试：`t_new4.js` 14 个新合作游戏玩到过关 · `t_chain.js` 接龙密码出题器 · `t_cup.js` / `t_cup2.js` 对决模式 · `t_brawl.js` 大乱斗 · `t_smoke.js` 冒烟。
`PROV=1 node test/...` 走「先给你看」那条路。

线上多人测试：网址加 `?as=q2`、`?as=q3`，同一个浏览器开第二、第三个身份。

## Environment
不用 env。页面里的 Supabase URL 和 publishable key 是公开的（编码后写在 `src/app.js` 开头）。数据库改动在 Supabase dashboard 的 SQL editor 做，没有 MCP。

## Current state
- 2026-12-15：`py build.py` 出来的 `party.html` 跟线上 index.html 一模一样（统一换行符后 sha256 相同）。
- `t_reg.js` 全过，ERRORS []。`t_all.js`：100 个游戏，98 个正常开；阿瓦隆、狼人杀要 5 人，测试只有 4 人，开不了（预期）。
- 12 月做了：大厅重做 + 30 个角色、`shuaideman` 户口自动超级管理、手机直连 ⚡、「先给你看」（约 0.07 秒）、大乱斗修好、合作游戏第三批 5 个 + 第四批 14 个、接龙密码 12 种线索 + 🧠 烧脑、🏆 对决模式、二选一「✍️ 下一题我来出」。
- 还没用真手机验证的 → `docs/KNOWN_ISSUES.md`。

## For AI agents
改任何东西前先读 `AGENTS.md`。工作队列：`docs/TASKS.md`。JK 里的项目页：`C:\Users\poo\Documents\JK\personal\party-game\README.md`。
