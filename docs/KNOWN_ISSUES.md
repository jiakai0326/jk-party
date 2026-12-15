# Known issues & traps

## OPEN

### 还没用真手机 / 真人验证（2026-12-13 交接）
- 龙舟的摇、一起滚球的斜：只用模拟感应测过。
- 大乱斗、街头格斗：几个人真手机玩顺不顺没测过。
- 对决模式：29 个游戏里只有眼力王、抢椅子打到自然结束验证过会跳名次。没跳的话房主回大厅按「继续下一场」。
- 烧脑版接龙密码：真人玩会不会太难。
- **Do not:** 只靠自动测试就说这些「好了」。要 Jia Kai 用真手机确认。

### 📸 镜头大逃杀 / 🎤 开麦：只在电脑的假镜头、假麦克风测过（2026-12-15）
- 没测过：iPhone Safari 拿镜头 / 麦克风、手机一边开镜头一边开麦会不会卡、走服务器（没有 ⚡）时一秒一张脸够不够、几个人同一个房间开麦会不会回音。
- 开麦只走手机直连：没有 ⚡ 的人听不到。v0.3.0 起没 ⚡ 也能先开，连好自动接通；6 秒后还没人接通就出红框卡片（`#micCard`，带诊断）。声音不能绕 Supabase。
- 2026-12-15 真手机：按 🎤「第一次有反应，之后没有，别人听不到」。电脑上线上版是好的，原因还不知道（猜：在 WhatsApp / FB 里面开的网页拿不到麦克风，或听的手机挡自动放声音）。已加：每一步都有提示（等麦克风、12 秒超时、不允许、几个人接通、连不上），听的人出现绿色「🔊 点这里听」按钮。等他照提示回报。
- 手机不给自动放声音时，出现 `#micTap` 按钮；按画面任何地方也会补放。
- **Do not:** 把脸的小图改成大图或很快地走服务器：免费 Supabase 一秒最多 100 条消息（见 app.js `NET_BUDGET`）。

### iPhone 开麦：AudioSession（2026-12-15 修）
- **Trigger:** iPhone Safari 按 🎤 → `InvalidStateError: AudioSession category is not compatible with audio capture`。
- **Cause:** `sfx.unlock()` 每次点画面都把 `navigator.audioSession.type` 设成 `playback`（静音键开着也有游戏声音），playback 不能录音。
- **Fix:** 开麦时 `window.__jkRec = true`，unlock 改设 `auto`；关麦设回 `playback`。还是报错就换 `play-and-record` 再试一次。
- **Do not:** 改 unlock 时把 `__jkRec` 判断拿掉。

### 手势游戏共用认手（2026-12-15）
- 乒乓 / 投篮 / 射箭都用 `g_pong.js` 的 `pqLoadVision()`；改名或改返回值三个都会坏。`pqStop` 不关模型（下一局直接用）。
- 门槛都是电脑假镜头估的，没有真手机试过。
- 测试偶尔慢：同时开很多浏览器时 t_new4 rocket、t_pong「电脑的板会动」会假失败，单独重跑会过。

### 🔢 头顶号码
- 号码牌是 three.js 平面，只画正面（FrontSide）：从背后本来就看不到，不要改成 DoubleSide。
- 电脑判「看得到」用 `hmCanRead`（正面 + 视野 + 没墙 + 没烟），跟画面不一定 100% 一样（树冠不挡、矮树丛不挡）。
- 📷 拍照在 render 之后同一格 `toDataURL`，不用 preserveDrawingBuffer；改渲染顺序会拍到黑图。
- 开不了 WebGL 只有字，没有 2D 版。

### 🏓 手挥大乒乓认手
- MediaPipe 从 jsDelivr（tasks-vision 0.10.14）+ storage.googleapis.com 载入，模型约 8MB；测试默认挡住（lib.js `o.vision` 才载）。
- 只在电脑 headless（CPU）载入成功过，真手机认手顺不顺还没测。认不到就手指拖。

### 镜头大逃杀 3D（2026-12-15）
- three.js 用 `three@0.158.0/build/three.min.js`（UMD，`window.THREE`）。**Do not** 升到 0.160 以上：那之后没有 three.min.js，载不到就只剩 2D。
- 3D 在手机上跑得顺不顺还没测。pixelRatio 已限 1.5。
- 墙、草丛、出生点都用 `g.seed` 在每部手机各自算，改生成顺序会让不同版本的手机地图不一样（同一局大家要同一版）。

### 阿瓦隆、狼人杀在 t_all.js 开不了
- **Trigger:** `node test/t_all.js` 输出 `BAD ["avalon:lobby:…","wolf:lobby:…"]`
- **Cause:** 这两个要 5 人，测试只开 3 个玩家 + 1 个电脑 = 4 人。
- **Do not:** 当成 bug 去改游戏。要测就在测试里多开一个玩家。

## DO NOT TOUCH

### `window.__party` 和 `window.__jkTest` / `window.__jkProv`
测试全部靠这几个钩子（`state()`、`lobby.pickGame/start/toLobby`、`save`、`me`、`GAMES`）。改名或拿掉，所有 t_*.js 都会坏。

### `src/app.js` 里的 `  // ═══ MAIN ═══` 这一行
`build.py` 用它当插入点，把 `g_new4.js` 插在前面。改了这行（包括前面两个空格）build 会 assert 失败。

### 线上的 index.html
只有 Jia Kai 说「上线」才覆盖。GitHub Pages 一推就生效。

## 环境的坑

### project-log 的 plog.py 在 Windows 打印会出错
`snapshot` 打印 → 号时 cp1252 编码报错，但文件都已经写好了。跑之前加 `PYTHONIOENCODING=utf-8`。

### Windows 上 `python` 不能用
`python` / `python3` 是 Microsoft Store 的空壳，直接退出、不报错（exit 49）。用 `py build.py`。

### 换行符
这台电脑 `core.autocrlf=true`。`build.py` 在 Windows 写出 CRLF 的 `party.html`，工作区的 `index.html` 也是 CRLF；git 存进去会变回 LF。比对线上要先去掉 `\r`，或者直接比 git 里的版本。

### 公司账号
全局 git email 是公司邮箱，`jiakai-0326` 也是公司的 GitHub。这个 repo 要用私人的 `jiakai0326`。

## RESOLVED (keep — this is the memory)

### 2026-12 — 天台大乱斗：别人半透明、电脑定住
- **Fixed by:** 12 月 v5，加了打中停顿 / 震动 / 闪红
- **Regression guard:** `test/t_brawl.js`
