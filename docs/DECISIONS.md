# Decisions

Append-only. Newest at the bottom. Never edit or delete an entry; if a decision is
reversed, append a new entry saying so.

## 2026-12-15 — Adopted the project-log doc set
**Context:** Work is handed between different AI agents and sessions.
**Choice:** README + AGENTS + DECISIONS + KNOWN_ISSUES + TASKS, versioned snapshots.
**Why:** Prevents re-explaining the project and re-breaking solved problems.
**Cost:** Docs must be updated at the end of every session.

## 2026-12-15 — 源码进 repo，party.html 不进 git
**Context:** 以前线上只有 index.html，源码只在 claude.ai 的 zip 里，容易不见。
**Choice:** `src/`、`test/`、`build.py` 放 repo 根目录；`party.html`（build 产物）、`shots/`、`node_modules/` 进 .gitignore；index.html 只在「上线」时更新。
**Why:** index.html 是线上那份，不能每次 build 就变；源码有了才能重建。
**Reversing this means:** 又要靠 zip 才有源码。

## 2026-12-15 — 镜头大逃杀的脸用小图，不用视频流
**Context:** 要在地图上看到朋友真的脸，几个人一起玩。
**Choice:** 每个人隔一下拍一张 64×64 的 jpeg（约 2KB）广播出去（直连时约 6 张 / 秒，走服务器时 1 张 / 秒）；杀人由房主判；玩法用「叫号杀」（Jia Kai 没选，用推荐的）。
**Why:** 走现有的广播就好，直连不到也能看到脸（慢一点）；视频流要每两个人一条 WebRTC 线，连不到就全黑。
**Cost:** 脸不是真的连续视频，看起来一顿一顿的。
**Reversing this means:** 改用 PeerJS call 传视频（像 mic.js 那样），没 ⚡ 的人就看不到脸。

## 2026-12-15 — 开麦走 PeerJS call，只送声音
**Context:** Jia Kai 要在 app 里开麦讲话。
**Choice:** 顶栏 🎤；开麦的人打给每个在线的人（metadata k=mic），听的人只接不回送。要手机直连 ⚡。
**Why:** 现有的手机直连已经有 PeerJS，不用加服务器；声音不能走 Supabase。
**Cost:** 直连不到的人听不到。

## 2026-12-15 — 镜头大逃杀改 3D：three.js UMD 版、斜上方跟拍
**Context:** Jia Kai 玩了 2D 版说不够好玩，要 3D、可以躲墙。
**Choice:** three@0.158.0 的 three.min.js 从 unpkg 按需载入；镜头固定在斜上方跟着你（北边朝上，摇杆方向不变）；脸画在头顶的 Sprite 上；墙挡路也挡视线（线段穿过墙 = 看不到）。载不到 three 或没有 WebGL 就用原来的 2D。
**Why:** 不用打包工具，跟 supabase / peerjs 一样从 unpkg 载入；第一人称在手机上要两只手转镜头，太难。
**Cost:** 多下载约 170KB（gzip）；0.158 是最后有 UMD 的版本。

## 2026-12-15 — 手挥大乒乓：MediaPipe 认手 + 手指拖备用，房主算球
**Context:** Jia Kai 要「大 pingpong，用镜头、用手挥」。
**Choice:** 两队上下对打；每人的板自己算（pp），球由房主算、每 50ms 广播（pb），客人在中间自己推；认手用 MediaPipe HandLandmarker（手掌中间第 9 点的左右），认不到 / 没镜头就手指拖。
**Why:** 球要大家看到一样，房主一个人算最简单；手机认手不一定顺，要有备用。
**Cost:** 第一次要下载约 8MB；客人看到的球比房主慢一点点。

## 2026-12-15 — 头顶号码：照 Figure Me Out 的玩法，自己的名字、角色、地图
**Context:** Jia Kai 要「Figure Me Out 那种 3D PvP」：头上四位数、打对号码就杀、有道具（拍照、望远镜）。
**Choice:** 只学玩法（四位数、正面才看得到、按对就杀、烟雾 / 望远镜 / 拍照），名字叫「头顶号码」，角色是自己的糖果人，地图是自己的小镇；死了 3 秒复活换号码，3 分钟 / 先 7 杀。
**Why:** 不照抄别人游戏的名字、角色和画面；复活制让朋友局没人坐着等。
**Cost:** 不是原版的感觉；没有原版的其他模式（夺旗等）。

## 2026-12-22 — 📱 真人枪战：靠「上衣颜色」认出打到谁
**Context:** Jia Kai 要「大家在一个空间开镜头、手机就是枪、射击对方」。镜头只看得到「有一个人」，不知道是谁。
**Choice:** MediaPipe 姿势模型（pose landmarker lite，后台线程，画面缩到 288px）判断准星在不在人身上 / 头上；开打前每人用前镜头登记上衣颜色（Lab 中位数），开枪时取准星下那个人胸口的颜色比对：最近的要 ≤ 24、第二近的要多 8 以上才算，不然「没认出是谁」= 没打中。开枪的人判定、马上送 'zph'，被打的人自己扣血、自己 save 击杀。模型载不到 → 手动模式（被打的人 2 秒内按「我中枪了」）。
**Why:** 不用贴 QR / 不用额外装备，朋友到场就能玩；认不出宁可算没打中，不会把伤害算到别人头上。手动模式至少能玩。
**Cost:** 颜色在不同灯光下会变，同色衣服分不出（登记时会警告）；队服一样的红蓝组队也会分不出个人。见 KNOWN_ISSUES「真人枪战」。

## 2026-12-22 — ✏️ 大厅排版存在 party_config 原本的 featured 那一行，不开新表 / 新 key
**Context:** Jia Kai 要像 iPhone 那样编辑大厅（移除、换位置、精选、大卡），而且要全部人都看到。Supabase 的 `party_admin_set` SQL 不在 repo 里，agent 不能碰真数据库。
**Choice:** 顺序和大卡塞进 `featured` 那一行的 JSON（`{ list, order, hero }`），`hidden` 照旧；写还是 `party_admin_set(pw, key, val)`。同房间的人靠房间状态的 `cfgN` 被叫去重读。恢复默认不会把已移除的游戏放回来。
**Why:** 这两个 key 线上本来就写得进，不用新 SQL、不用等他跑；旧版页面只读 `list`，不会坏。「已移除」是他挑过的，不该被一个按钮清掉。
**Cost:** 如果真的 `party_admin_set` 只挑 `list` 存，顺序会存不进（第一次存完会读回来检查并提醒）。存了顺序之后「全部」不再自动把常玩的排前面。两个超级管理同时改，后存的盖掉先存的。

## 2026-12-25 — 🤝 朋友挑战：钱不经过 app，数字全部由服务器算
**Context:** Jia Kai 要把 app 变成 social：登入、跟朋友挑战（俯卧撑 / 跑步）、放钱，没做的分给有做的。
**Choice:** app 只记「每人同意放多少」和「最后谁给谁」，没有付款、银行、充值的代码。每人的钱平均分到每一天，那天没做的分给那天有做的；用整数的仙，规则写在 `src/chal_split.js`，数据库里是同一套。挑战用自己的一条 Supabase 连线登入（email + 密码），派对游戏那条照旧不登入。整个 app 要不要登入是一个开关（`CH_ON.loginAll`，关着）。
**Why:** 真的收钱要另外查清楚法律和付款公司；先看朋友会不会用。用另一条连线，是因为登入后身份会从 anon 变 authenticated，原来派对的表可能就读不到。
**Cost:** 朋友要自己转钱。同一套分钱规则写了两次（JS、SQL），`test/t_chal_sql.js` 拿两边对。

## 2026-12-26 — 打开更快：登入页先到，不拆游戏档
**Context:** 朋友从 WhatsApp 第一次点链接，慢 4G 约 8 秒才看到登入页；整个 app 是一个文件，压缩后约 1.5 MB。
**Choice:** 文件还是一个，登入页放最前面先画、先可以写；真的登入等整个 app 到了自动接下去。注解在 build 时拿掉。
**Why:** 大家打 email、名字、密码的时间，后面刚好下载完。游戏全部在同一个 function 里面互相叫，拆成几个档要处理旧页面配新档、下载失败、离线少一块，风险大很多。
**Cost:** 登入页的程式在文件里有两份（约 14 KB）；登入着的人第一次下载只快约 1 秒。
**Reversing this means:** 退回这个 commit，或在 `tpl.html` 把 early 那行 `<script>` 拿掉（会自动照旧）。

## 2026-12-29 — 屁屁泳圈没有人动：河变窄，不用倒数
**Context:** 大家放下手机，这一局永远不会完。
**Choice:** 河岸慢慢靠过来。合作和无尽模式碰岸扣命，扣完就结束；两队比赛窄到底就看谁漂得远，差不到 3 米或全部人都没有放过屁算平手。
**Why:** 看得懂、有得救（一往前漂河就变回来），不会突然被判输。
**Cost:** 真的在玩、可是 75 秒都过不去同一个地方的人，河也会变窄。
**Reversing this means:** `g_fart2.js` 的 `FTI` 改秒数。

## 2026-12-30 — 滚球第三版跑道用新栏位 `g.tr: 3`，`g.tv` 照写 2
**Context:** 他玩到 1916 米，说「地图可以做难一点 但是不要死路的」。旧版手机看不懂新的 `tv` 号码，会掉回最旧那条（有死路）。
**Choice:** 新手机看 `tr === 3` 走第三版；旧手机只看 `tv === 2`，走第二版，自己滚自己的，分数照算。会左右跑的方块位置只看自己的球滚到几米，不看时间。
**Why:** 旧手机一定玩得完；方块不用同步，死路可以算得准（`test/t_slope_path.js`）。
**Cost:** 新旧手机同房那一局不是同一条跑道，影子球看起来会偏。

## 2027-01-02 — 破烂航空：先倒数才扣血，乱按一定过不了
**Context:** Jia Kai 说一上去少做三样就死、乱按也过得了、不知道要去哪里。量过：旧版乱按队第 1 关过 67%、第 2 关 83%。
**Choice:** 坏掉的东西先倒数才扣；按错有代价；三条命从盖章用到降落；每个人画面上只有一句最急的事加 3D 箭头；第一次玩先有不会死的练习。
**Why:** 死掉的人要知道为什么死；要讲话才过得了，才是合作。
**Cost:** 每加一样麻烦都要两种模拟（讲话的新手、乱按队）证明。
**Reversing this means:** 又会回到不讲话也能过。
