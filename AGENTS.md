# Agent rules

适用于在这个 repo 工作的所有 AI（Claude、Codex、Cursor 等）。回复 Jia Kai 用华语，简单直接。

## Before you start
1. 读 `README.md` 和 `docs/TASKS.md`。
2. 读 `docs/KNOWN_ISSUES.md`。里面列的东西要改，先跟他说。

## Hard rules
- **做好、测试全过就直接上线**（2026-12-15 他说「下次直接上线罢了」）：只改 `src/`，`py build.py`，测试过了就把 `party.html` 复制成 `index.html`、commit、推到 main，再确认线上版本。不用再问「要上线吗」。测试没过不推。
- **小改动先上线（2026-12-25 他定）**：
  - 小 = 只动一个游戏或一个画面，没动共用的（存档、网络、大厅、开麦、共用的 3D 载入、chx.js）。上线前一定要有：build 成功、t_smoke、那个游戏自己的测试全绿、测试记录没有报错、3D 不比线上重。相关测试红了就不能推。
  - 动到共用的，或很多分支一起合：先跑完整串测试才推。
  - 小改动推完，马上在推上去的那一版补跑剩下的测试。真的红了：马上修好，或把那次上线退回去。
- **每次上线都要写「更新了什么」**（2026-12-25 他说）：`CHANGELOG.md` 加了新版本之后，在 `src/news.js` 的 `NEWS` 最上面加同一个版本的一条 `{ v: '0.42.0', d: '2026-12-26', t: ['🎯 一句玩家看得懂的话'] }`（1–5 句、有 emoji、不写技术字）。没写的话 `py build.py` 会停下来。build 会写出 `version.json`，上线时跟 `index.html` 一起 commit（开着不关的人靠它看到「有新版」）。
- **push 前确认账号**：一定用 `jiakai0326`（私人）。`jiakai-0326` 是公司账号，没有权限。commit 的 user/email 也用私人的，不用公司邮箱。
- 不把 token、密码、service_role key 放进 repo（repo 是 public）。页面里的 Supabase publishable key 本来就公开，可以留。
- **Supabase 只碰私人 project `jk-party`（ref `eyxmacwkdylpfapbketz`）。** 不碰 `abmlvwusrfarbyiyysrv`（钱的 app）和 `unzllnfqdxvrtzqoxsok`（公司的）。改数据库先把 SQL 给他看。
- 测试用 `test/srv.js` 的假 Supabase，不连真的数据库。
- 不改 `docs/archive/**`。
- 加新依赖前先问。
- 加新游戏：`GAMES.xxx` 一定写 `fresh: 3` 和 `born: '上线那天'`。两个星期里卡上有「新」，还没排过位置的自动排在大卡下面（他 2026-12-28 说「最新出的你就要放上面」）。
- 新游戏：不要太难、不要卡牌类；要喊来喊去的合作通关、摇手机那种。
- 新想法不开第二份清单：照 JK 的 project-backlog skill 加进 Shuaideman Mastermind 页面（section「派对游戏」）。

## Style
- `app.js` 是一个大 IIFE。新的一批游戏可以像 `g_new4.js` 那样另开文件，再在 `build.py` 里接上。
- 游戏注册在 `window.__party.GAMES`；测试靠 `window.__party`（`state()`、`lobby`、`save`、`me`），不要改名。
- 手机优先：按 390×760 排版和测试。

## Before you finish
1. `py build.py`，再跑 `node test/t_reg.js` 和 `node test/t_all.js`（改到哪个游戏就加跑对应的 t_*.js）。ERRORS 要是 []。
2. 更新 `docs/TASKS.md`（做完 / 下一步 / 卡住）。
3. 不明显的选择 → 加进 `docs/DECISIONS.md`。
4. 发现或修好一个坑 → 更新 `docs/KNOWN_ISSUES.md`。
5. 行为变了 → 用 project-log 的 `plog.py snapshot --root . -m "<why>"`，再改 `README.md`。
6. 在 `C:\Users\poo\Documents\JK\LOG.md` 最上面加一行，更新 `JK\personal\party-game\README.md` 的现况 / 下一步。
