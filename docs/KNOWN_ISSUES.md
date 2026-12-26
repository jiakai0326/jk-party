# Known issues & traps

## OPEN

### 🏆 谁赢谁输、今晚排行、个人数据（2026-12-27，agent/audit-win）
- `statRec` 只记**真的存到**的那一份：`save()` 存的途中（`busy`）和别人先给你看的那一份（`Sreal`）都不记，存好以后 `save()` 的 finally 再叫一次。以前先画先送，撞在一起重做的时候 `t` 不一样，服务器认不出是同一局，就算两次；断网没存到的也会送出去。
- `st.res.old` = 前面三局，给锁屏、断网的人回来补。同一局 3 秒内再盖一次的（台球杯先 `award` 再 `stampRes`）不留，不然会变两局。
- 谁有下场看 `resWho`：大部分游戏是 `g.ids`，五子棋、四子棋是 `g.p`，街头格斗是 `g.pair`，阿瓦隆是 `g.order`，UNO、大老二是 `g.seats`。新游戏的名单不叫 `ids`，或 `ids` 里面有旁边看的人，要加在这里。
- 平手、没有人赢：要叫 `stampRes(st, {})`，不然那一局完全不见。`award` 的数据表名次是连电脑一起排的（电脑赢了真人不是第一）；今晚的 3 / 2 / 1 分是真人里面排。
- 牌局（`chips: true`）在回大厅的时候才记，看筹码有没有动；大老二每一手自己记，回大厅不可以再记。
- 还没定、照旧：今晚排行不会自己清（要房主按）；合作闯关输了多数不记；平手的 3 / 2 / 1 照座位次序；比分赛玩大老二，同一次开局里面第二手以后不加比分。
- 测试 `node test/t_win.js`（几秒，不开浏览器）。`test/lib_room.js` = 几部手机跑整份 app，中间是假的服务器和时间，可以撞在一起、断网、重开；`WIN_SRC=旧的 src` 可以拿旧版来比。

### 📊 勾勾乐的数字和评分（2026-12-26，agent/audit-rate）
- 每台手机自己数，存状态的时候「数得多的用谁的」。所以**多数 = 会赢**，不可以让任何情况多数。现在每件事带 `z`（几点做的），存好的那份已经有就不再数；断线的时候打的带 `g`，不算；最远用出手的人量的 `f`，大家一样。旧版的人没有这三样也可以一起玩。
- 门槛是 `GOU.ASK`（3.5 秒没声音）。试过 2 秒：别人只是卡一下，真的勾中会漏掉。所以断线后头 3.5 秒打到影子还是会算，一场最多差 0.5 分。
- 电脑玩家不看 `z`：换了房主就是换了一个时钟，看了会漏数。
- 比分不分胜负的地方：两个人同时打倒对方，先存到的那个算输，另一个照样赢这局，没有平手局。不是 bug。
- 改数数的地方，先跑 `node test/t_hook_room.js 40`（纯 node，几台假手机真的打完整场，跟另外算的比）和 `PGLITE=… node test/t_hook_board.js`。`GOU_RATE=旧的 g_hook_rate.js GOU_SRC=旧的 g_hook.js` 可以跑旧版来比。
- `t_hook_rate:live` 搬人以后要等每台手机都看到人到位才出手，不然量到的是半路的距离。

### 📱 小屏（320 宽、横放很矮）（2026-12-26，agent/audit-small）
- 只给小屏的 css 都写在 `max-width:374px` 或 `(orientation:landscape) and (max-height:300px)` 里面，375 以上不会变。大厅的人在这里用 `--h:…!important` 盖掉 `shStage` 写在 style 的位置，改 `SH_AT` 要一起看。
- 后面那排的人有 `.B`（`shStage` 加的）：小屏名字放头上，不会被前面的人盖住。
- 横放（矮过 400）时汉堡、密码锁、调色、凑数、快递、跟着闪、手忙脚乱分左右两边（`extra3.css` 最后一段），键的高度是画面减 92px。上面或下面的条改高了，这个 92 要一起改，再跑 `t_ios:t_small:keys`。
- **横放，刘海在左右（iPhone 47，灵动岛 59）**：字和按钮要退进去，底图和颜色照样铺到边。房间和换游戏用 `--nl` / `--nr`（`room.css` 横放那段）；铺满画面的游戏，上面那排在 `hud.css`，下面那排在 `app.css` / `extra3.css` 最后。**画在 canvas 上、靠边的字**要自己加 `nzAt(0)`（左）或减 `nzAt(1)`（右），直放和没有刘海都是 0。新的游戏加了靠边的字，跑 `t_ios:t_small:notch-games-390x844-1of8` 到 `8of8`（只看几个：最后写 `memory+cross`）。
- `t_small.js` 其他的写法（`shell-375x667` 那种）只印 `LOOK` 和拍图，绿不等于没有问题，要自己看。

### 🔈 勾勾乐的声音 `src/hook_snd.js`（2026-12-25）
- 只可以走 `sfx.bus()`，不要自己开 AudioContext。引擎换新的（锁屏、开关麦）之后，`wire()` 会在下一声自动重新接线，不要把 `C` / `bus` 存去别的地方。
- 声音在选钩子时先算好（一次最多 4 毫秒）；还没好就先用旧的 `sfx.gThrow` 那几个，所以那几个不要删。
- 最多同时 8 个，满了让最不重要的（`k` 小）先停；加新的声音要写 `k` 和 `l`（多响），再跑 `t_hook_snd.js`。
- 最后一击的声音照 `gouKoFrame` 里那张时间表。`fDive` 长 0.41 秒，要在 `HT - 0.41` 放，踢中那一下才刚好断。改动作时间要一起改。
- 开麦时变小看 `window.__jkRec` / `window.__jkMic` / `MV.talk`；真手机开麦时够不够小声，还没试。

### 📡 断线、盖住少画、大厅更新：共用的几样（2026-12-24，agent/fix8）
- `src/away.js`：不见 15 秒（`AWAY_S`）房主先帮他玩 / 跳过，每个游戏一条 `AWAY[game]`。新的轮流 / 投票游戏要加一条，不然有人断线大家还是会一直等。看的是 `online`：锁屏的手机要等连线真的断了才算不见（iPhone 可能再慢几十秒）。
- 私人房间房主不见 12 秒自动换人，`st.hostWas` 记着原本的房主，他回来、回到大厅 3 秒后还给他。换房主会 `invalidate()`，新房主的 `bind()` 才会重新装计时。
- 盖住少画（`g_cam.js` 的 `COV` / `gfxCover`）：盖满画面的成绩卡要用 `.endcard` 或 `.bw-card`，盖在游戏上面自己要动的东西先设 `COV.tag`，不然会跟着变慢。
- 大厅更新走 `domPatch`（对「上次的 HTML」和「新的 HTML」）：别的地方直接改 `#app` 里面的结构要先 `invalidate()`。
- `hudDraw`：3D 上面那层字没变就不画。`paint` 里只可以用 `HUD_F` / `HUD_P` 列的指令，不要放影片和渐层。
- `save` 断网会同一份再送三次，最久可能等二十几秒才回 false；不要在它前面先把「已经结束」记死。
  - 只会叫一次的结束（时间到、倒下、过关、开会完）一律用 `saveSure`；用 `ptOnce` 的派对小游戏已经会自己再试（断网没存到，一秒后再叫一次）。测试 `t_aubug_end`。
- 打完一局的成绩、勾勾乐评分、旧户口的最高纪录（`record`，2026-12-27 加）都走 `boxSend`（`pg.outbox`）：没网先留在手机，有网再送。只有服务器会按 key 去重的才可以放进来。最高纪录多记一个 `u`（哪个户口的）：钥匙不存，送的那一刻才拿现在登入的；现在登入的不是 `u` 就先放着，不会送到别人名下；服务器说「请重新登入」就讲一次、停下来，同一个户口再登入才补送（最多留 3 天）。测试 `t_rec`（纯 node）。
- 房间满人看的是 `seatN`（电脑 + 房主 + 报名那一行还在的），不是 `S.players.length`：按离开的人名字会留在 `S.players`，位子要让给新来的。没抢到位的人 6 到 8 秒后回首页写「房间满了」。测试 `t_aubug_full`。
- 名单上没有我 ≠ 被请出去：同一个人两台手机，一台按离开就会把名单那一行拿掉。真的被请出去看 `S.out`；没有就等 4 秒再看，自己补报名。测试 `t_aubug_two`。
- 运动做到一半过了半夜会分成两份，后面那一份服务器从收到 `sp_begin` / `ch_begin` 才开始算时间（最多多 5 秒）。手机的起点（`s0`）要跟着那一刻，不可以用半夜前最后一下的时间：中间休息、锁屏、网络慢几秒，服务器会说「时间不对」，半夜后的全部不见。测试 `t_aubugb_gps`（假 GPS 从头跑到完；假服务器的钟要自己走，不然也会说时间不对）。
- **半夜前最后一分钟做的，手机要少报几秒**（12-26，`chal.js` 的 `CH_MID` / `chMid` / `chMinS`）：服务器用「它收到开始的时间 + 做了几秒」算哪一天。手机的钟慢一两秒、秒数往上取，加起来就过了 12 点，半夜前做的整份变成新一天的，昨天当作没做，会少拿钱。所以离半夜不到 60 秒的那一份会少报（最多 60 秒，几下和几米不变，最少报到服务器不会说太快）。代价：那一笔的「几分钟」会短一点。平板撑只容得下手机慢 2 秒。
- **大厅「今天的挑战」要跟着变**（12-26）：存好、删掉、补送成功后 `chTd.at = 0`；在挑战里看到新的，`chTdOne` 换掉 `chTd.L` 里那一个；回到 app 和过半夜自己重新问。`chTd.Lu` 记是谁的名单，换帐号不可以混。做到了没有看 `ppl[].ok`（真的米数），**Do not** 拿画面上的两位小数公里来比。
- **`t_days` 是 3 到 8 个人、14 到 30 天的对数测试**（纯 node，`test/lib_days.js` 另外算一份「应该是多少」）：改 `chal*.js`、`sport*.js`、`data.js`、`fake_chal.js` 都要跑。给 `PGLITE` 就用真的 SQL 算同一批。`t_run_sql` 用真的时间，晚上 6 点后（马来西亚）跑一定红 3 个，不是坏掉。
- `save` 会排队：按一次「往前走一步」的按钮（对决的下一场）连按两下会走两步。存之前先记住按的时候是第几场，进到 `save` 里面不一样就 `return false`。测试 `t_aubugb_room:cup`。
- 房间状态里的时间（`hostReq.at` 这类）是写的那个人手机的时间。别人的手机要倒数，从自己看到的那一刻开始算（`hrAge`），不可以拿自己的 `Date.now()` 去减：快一分钟的房主会完全看不到「想当房主」，10 秒后直接被换掉。测试 `t_aubugb_room:clock`。
- 名单（`rows`）只可以越来越新：`loadRows` 有号码，早问晚到的不用；请人出去时 `rowMin` 往前推，请人之前问的那几次全部不算，不然房主的手机会把刚请出去的人又加回来。测试 `t_aubugb_room:kick`。
- 公开大厅也是最多 12 个（电脑也算）：在线的满了，第 13 个 8 秒后回首页写「大厅满了」。只算在线的，房主不在就不赶人（断线的人一分钟会被收走，位子会空出来）。测试 `t_aubugb_room:hall`。
- 还没送出去的运动 / 挑战（`pg.chDraft`）是谁的就等谁登入才送：`chU` 是上次看的，换人登入时会慢一步，所以 `chSend` 每次都对现在登入的人（`chAu().user()`）。以后手机里先放着的东西都要写是谁的、送之前对一次。测试 `t_aubugb_who`。
- 半夜那一下没有网络，过几分钟才有：服务器从连得到那一刻才开始算时间，前面做的比它看到的多，整份送会说「太快了 / 秒数不对」全部不收。所以后面那份最多送它会收的（`chWork1` 的 `most`，数字跟 SQL 的 `ch_save`、`sp_save` 一样，改一边要改两边），少算了会讲。半夜前那一份一有网络就送（`old`），不等做完：服务器只等 10 分钟。测试 `t_aubugc_sport:plank+net`。
- 同一个浏览器开两页：正在做的那一份只有做的那一页可以送，用 Web Locks 锁着（`chHold` / `chHeld`，名字 `pg.ch:号码`），页面关掉锁自己放开，另一页才帮它送。不锁的话，按了朋友发的链接多开一页，那一页就把前半段先送出去，后面做的全部不算（服务器同一个号码只收第一次）。没有 Web Locks 的旧手机跟以前一样。测试 `t_aubugc_sport:tabs`。
- 「今天」一律用 `chToday()`：服务器回来的 `today` 跟手机差几天就照服务器的（`chClk`），半夜前后 15 分钟不算差。不要另外用 `new Date()` 算今天。测试 `t_aubugc_sport:day`。
- 大厅换房主：在线的人都不在 `S.players`（只剩断线的旧名字）时，看报名的 `rows`，第一个自己当房主；`takeover` 会先把自己坐进去，满了就让一个断线的人让位。测试 `t_aubugc_room:ghost`。
- 画面 `bind()` 里的 `setTimeout` 会活过这一局：里面要先对 `st.game` 和 `g.t0`，不然回大厅或再开一局会动到别的。测试 `t_aubugc_room:mem`。
- 测试里挑「假的人」不可以用很松的字（`/^x\d/`）：真的玩家号码是乱数，约 50 次有一次刚好撞到，看起来像 app 没清干净（`t_online`，2026-12-26）。
- 还没做：炸弹 / 吹气球爆炸那类只有房主判的游戏，换房主那 12 秒会停；「我死了」只送一次的游戏（blast、snake、crew）掉一条消息还是会算错。

### 🧍 共用人物 `src/chx.js`：改的时候会踩到的（2026-12-23）
- 前缀 `chx` / `CHX` / `.chx-` 用了。身高 `h` = 到头顶，不算耳朵 / 帽子 / 盖子；造型里的数字是「腿没拉长」的，`chxWarp` 会自己拉长。
- 外线是背面放大一圈：BackSide 时 three 会把法线反过来，所以是 `-=`。小零件（`ol` 太小）平常那一级不画外线，画了会像刮痕。
- 皮肤贴图 `flipY = false`；`onBeforeCompile` 的 `customProgramCacheKey` 不要拿掉，不然几种材质会共用同一个程式。
- 2D 小图有存货上限（1200 万像素）和每格 7 毫秒的预算：画不完会先用上一张。进场前叫 `chx2Warm`。
- 人物有共用的几何和贴图，一定用 `o.dispose()` 收，不要自己 traverse 去 dispose（别的人还在用）。
- 高矮（`d.s.sz`）只是画面：碰撞、镜头照样用 `h`。要瞄准或躲起来的游戏（snipe、horde、cam、bow、shoot、hook、hide）一定传 `even:true`，不然选婆婆比较难打中。
- 头像是写进 `<style id=chxCss>` 的背景图，一次画一个；还没画好时 `.av` 里的 emoji 还看得到，这是故意的，不要拿掉文字。
- 选人画面的滑动看手指速度（`timeStamp`），不是只看距离：慢慢拖 = 转人物，快快甩 = 换人。
- 改了 `chx.js` 的 `//` 注解要小心：同一行后面的程式会一起变注解（`fwd` 就这样坏过一次）。
- 主角（`main:true`，`CHARM` 那 5 个 emoji）是真人朋友：`CHX_BOT` 才是可以分给电脑 / 随机 / 认不出的人的名单，新加「帮人选一个」的地方一定用 `CHX_BOT`，不要用 `CHX`。照片（JK `files/faces`）不放进 repo、测试、截图。
- 2D 画图额度（`chxBud`）一格只加满一次（`chxBudTick` 跟着 rAF）；不要改回「隔 12 毫秒就加满」，慢手机一格超过 12 毫秒时会在同一格里画完全部新姿势，就卡了。
- 选人画面：主角一排（超过 6 个会变两排），大家一排（超过 8 个会变两排），下面是颜色小圆点。再加人要看 360×640 的小手机「就是你了」按钮还在不在画面里（`t_cast` 有量）。
- 换颜色是「这个颜色 → 那个颜色」：`mk` / `paint` 里改了颜色，`v` 里面的「原本」也要一起改，不然那一处不会变。两种颜色交界留一圈旧颜色时，用 `/#旁边的颜色`。
- 省三角形的模型在 Web Worker 里做：Worker 的程式是从页面自己的 `<script>` 抓 `// ═══ chx.js` 到 `// ═══ chx 只在页面 ═══` 中间那段。这两行记号不要动，中间那段不可以用 DOM 或页面别的变量。开不到 Worker 会自己改在主线慢慢做。外线一定用跟身体同一份三角形（另外省一份会包不住身体，线会断）；两种颜色的交界当成边来保护，不然整圈颜色会不见（老虎尾巴变黑过）。
- `tick` 里面不可以生新东西（`{}`、`[]`、`new`、`...`）：改完跑 `test/perf_chx.js` 看每格几 bytes。测试如果一直占着主线（同步循环），Worker 的结果进不来，精细度不会换，要 `await` 等 `level()`。
- **Do not:** 游戏自己再画人；把队伍颜色涂在人物身上（用脚圈 + 围巾）。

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
- 2026-12-23 改：开麦直接设 `play-and-record`（`auto` 变成后备），关麦要**先停麦再**设 `playback`。下面是旧的做法。
- **Fix:** 开麦时 `window.__jkRec = true`，unlock 改设 `auto`；关麦设回 `playback`。还是报错就换 `play-and-record` 再试一次。
- **Do not:** 改 unlock 时把 `__jkRec` 判断拿掉。

### 手势游戏共用认手（2026-12-15）
- 乒乓 / 投篮 / 射箭都用 `g_pong.js` 的 `pqLoadVision()`；改名或改返回值三个都会坏。`pqStop` 不关模型（下一局直接用）。
- 门槛都是电脑假镜头估的，没有真手机试过。
- 认手在后台线程（Web Worker，`PQ_WORKER` 字串）跑，2026-12-15 加：放主线程时一次认手几十～几百毫秒，画面会掉到 4 fps（他说乒乓很卡）。
  - Worker 默认用 **CPU**：用 GPU 会跟射箭 / 头顶号码的 three.js 抢显卡，测出来射箭 p95 380ms。`window.__visionGpu = true` 才试 GPU。
  - Worker 起不来（旧浏览器）会退回主线程认（会卡）；`window.__noVisionWorker = true` 强制主线程（量帧率用）。
  - 后台模式的 `detectForVideo` 回传「上一次认好的结果」或 null（还没好），结果带 `.t` = 那格画面的时间；三个游戏的 detect 都要先 `if (!r) return; if (r.t) now = r.t;`。
- MediaPipe 在 worker 里会把「INFO: Created TensorFlow Lite XNNPACK delegate」打成 console.error，test/lib.js 已经过滤。
- 测试偶尔慢：同时开很多浏览器时 t_new4 rocket、t_pong「电脑的板会动」会假失败，单独重跑会过。

### 🔢 头顶号码
- 地上道具（2026-12-15）：房主放在 g.items（最多 6 个，6 秒补一个）、谁捡到记 g.picks（最后 10 笔，每部手机自己套用自己捡的，靠 hm.pickK 不重复）、面具 g.mask[id] = 到期 Date.now()。🔭 望远镜要捡到才可以放大（25 秒）。`hm.botsOff` 只给测试用。
- 号码牌是 three.js 平面，只画正面（FrontSide）：从背后本来就看不到，不要改成 DoubleSide。
- 电脑判「看得到」用 `hmCanRead`（正面 + 视野 + 没墙 + 没烟），跟画面不一定 100% 一样（树冠不挡、矮树丛不挡）。
- 📷 拍照在 render 之后同一格 `toDataURL`，不用 preserveDrawingBuffer；改渲染顺序会拍到黑图。
- 开不了 WebGL 只有字，没有 2D 版。

### 🏓 手挥大乒乓认手
- MediaPipe 从 jsDelivr（tasks-vision 0.10.14）+ storage.googleapis.com 载入，模型约 8MB；测试默认挡住（lib.js `o.vision` 才载）。
- 只在电脑 headless（CPU）载入成功过，真手机认手顺不顺还没测。认不到就手指拖。
- 网络（2026-12-16 v0.9.0）：不是房主的人挥到，自己画面先把球打回去（shot.pend），房主的 ps 到了再对一下。落点 / 球速用 `pqAim` / `pqT` / `pqA` 算，房主和大家算法一样（ps 带 r = rally），所以不会跳。**Do not** 在房主那边加随机落点，会对不上。
- 换球 / 对时间用 `pqSetShot` / `pqRetime`：差多少记在 pq.blend，200ms 收回，球不瞬移。别人的球过了挥拍线画面会放慢（`pqUD`），在等网络。
- 挥拍：看最近 60ms（PQ.LB），上膛 60ms（PQ.ARM）；时机用手最快那一下的时间（arm.tp）算，不是认出来的时间。
- 镜头小画面是 DOM 的 `<video>`（`pqVidBox`），不是每格画进 canvas；字用黑边（`say`）不用 shadowBlur（手机很贵）。

### 镜头大逃杀 3D（2026-12-15）
- three.js 用 `three@0.158.0/build/three.min.js`（UMD，`window.THREE`）。**Do not** 升到 0.160 以上：那之后没有 three.min.js，载不到就只剩 2D。
- 3D 在手机上跑得顺不顺还没测。pixelRatio 已限 1.5。
- 墙、草丛、出生点都用 `g.seed` 在每部手机各自算，改生成顺序会让不同版本的手机地图不一样（同一局大家要同一版）。

### 🪝 勾勾乐的同步（2026-12-16）
- 每人自己算自己的身体和技能，不等网络：'gom' 位置 50ms（`POS_T.add('gom')`，排队只留最新）、'gof' 射钩子、'gox' 打中、'gob' 闪现 / 复活。电脑由房主算。
- **打中由出手的人判定**（看到的是对方插值后的位置）：对方刚闪走、网络慢的时候可能「看起来闪开了还是被勾到」。这是故意的（出手的人不会觉得延迟）。
- 被打的人收到 'gox' 才扣血 / 被拉 / 晕；出手那边先把对方的血条和位置「预先」画好（`hpHold` / `ign` 挡住旧位置包），不然会跳回去。
- 打中 / 射钩子 / 闪现用 `gouNow()` 马上送（清掉 `outTimer` 再 `netFlush()`），不走 bcast 的排队：排队间隔 = 人数相关（`netGap`，4 人约 170ms、6 人约 430ms），打中会慢很多。位置还是排队。只有冷却的技能才这样送，次数少，不会超过免费服务器一秒 100 条。
- **Do not:** 把 `gouNow` 改回 bcast，也不要每 50ms 的位置用 gouNow（会被服务器踢）。
- 讯息类型不要用 'hk'：头顶号码已经用 'hk' 当杀人请求。
- **网络慢的时候（2026-12-25，`test/t_hook_net.js`）**：'gom' 多带 `n`（几点送的）、`w`（现在走多快）、`o`（我最后收到的 3 下打中，= 'gox' 的 `z`）、`l`（正在被拉）。旧版手机没有这几个，照旧的算法走，可以一起玩。
  - 别人走路：照 `n` 算他「现在」走到哪里（`gouSmooth`，数字在 `GOU_EX`）。以前只往前猜 0.1 秒，讯息晚一点就停一下、跳一下。换房主 = 换一个时钟，差过 0.8 秒就重新算。
  - **他的网络停一下再回来（2026-12-26，`test/t_hook_catch.js`）**：讯息停超过平常间隔很多（`gouNet`，直连约 0.4 秒、经服务器约 0.86 秒），回来后 0.6 秒内用 `GOU_EX.H`（一秒 1500 格，跟钩子拉人一样快）追上。以前差 260 格以内只照一秒 240 格追，停 1 到 2 秒会站错地方 0.5 到 0.9 秒。平常走路还是 `C`（240），不要一起调大，会抖。
    - 停完一起到的那几条本来就旧，不可以当成「换了时钟」；停超过 2.5 秒才重新算时钟（房主可能换人了）。
    - 停的那段时间看不到他是真的没有资料，救不回来。他自己网络停的时候打人，打中也要等网络回来才扣血（出手的人判定，故意的）。
    - `test/hook_sim.js`：不开浏览器，两部手机在 Node 跑真的 `g_hook.js`，假网络可以设延迟、抖、丢、停。改连线的数字先用它，几秒就有结果。拿旧版比：`GOU_SRC=旧的 g_hook.js node test/t_hook_catch.js`。
  - 刚重开网页，第一个收到的是闪现或被吞、不是位置：`p.nt` 还没有，以前位置会变成 NaN，那一局都看不到他。用 `p.nt` 之前要想到它可能没有。
  - 勾到的人：等他的手机说收到（`o` 里有这一下）才听他的位置和血，最多等 1.9 秒。以前延迟 150ms 以上，人拉到面前会弹回去再拉一次，血也会跳回来。`o` 要留 3 下：两个人同时打他，两边都要找得到自己那一下。
  - 有人直连不到的时候，直连得到的人还是 50ms 收到一次位置（`gouDirect`，只走直连，不经过服务器）。**Do not:** 把它改成走服务器（一秒 100 条会被踢）。
  - 还在的：经服务器 0.43 秒一条，别人突然转弯会先走错一点再修回来（猜的，没办法）。
- **量过、没有改（2026-12-25，6 个人团战）**：游戏自己的程式一格约 1 毫秒（一格有 16.7 毫秒），没有一样改了会省到一成。按钮冷却圈完全不更新只省 3%；麦克风那边的程式占全部的 1% 左右（最多是 `getSynchronizationSources`）；没有一直在跑的动画。真的贵的是显卡画 3D、和手机自己收发 5 条声音，这两样不在我们的程式里。声音 40ms 一包会省，但讲话会慢，之前就决定不要。
  - 量法：`test/perf_hook6.js`（一格多少，加 `live` = 真的时钟）、`test/perf_hook_mic.js`（开麦）、`test/perf_hook_touch.js`（手指到画面几毫秒）。电脑忙的时候同一版会差到一倍，新旧一定要轮流跑（新旧旧新）。假的别人要一直送位置，不然 8.5 秒后游戏当他走了会换局，数字全错。
- 只在电脑测试（假 Supabase，延迟 40ms）测过，真手机几个人一起玩还没试。
- **Do not:** 改成房主判打中（会有一来一回的延迟，他最在意这个）。
- **道具**（v0.14.0）：房主放（`st.g.items`，每 7 秒、最多 3 个）。谁走过去谁自己捡：`gouTake` → 自己马上有效果 → `gouNow({t:'goi'})`；房主收到就 `gouItemGone` 从地上拿掉。别人那边先用 `gou.taken` 藏起来，不等房主。护盾在 `gouHurt` 里：钩子整个挡掉（不扣、不拉、不晕），打是先吸掉 40。
- **选英雄**：`st.g.ph = 'pick'` 时倒数不算（`gouEl` 回 -9），大家选好 + 0.7 秒或 12 秒到，房主 save `ph = 'play'`。英雄只是外观。
- **组队**：`st.g.team = {id: 0|1}`，`gouFoe(G, a, b)` 判断是不是敌人（打、钩子、电脑找目标、复活点都用它）。分队用 app.js 的 `lobbyTeams(st, ids)`（`teamOn` 开了准备画面会出选队），没有就自己轮流分；电脑补到两边一样多、至少 2v2。
- **3D**：`cmLoad3()` 载 three.js，`gou3Init` 起场地，canvas class `gou3d` 放在 `#gouCv` 最下面，名字 / 血条 / 字 / HUD 画在上面那层 2D。平均一帧超过 55ms 就 `gou3Off()` 换回 2D（不延迟比好看重要）。树 / 柱子用 InstancedMesh。
- **地图 / 草丛**（v0.15.0）：地图在 `start` 决定（`g.map`），`gouSetup` 设模组变量 `GM`；石头 / 草丛 / 地板颜色都从 `GM` 来。草丛不同步：每台手机自己用 `gouSeen` 判断看不看得到（敌人在草丛、没出手、离你 110 以上 → 不画、电脑也不打他）。出手 / 被打 → `rev` 1 秒，'gom' 带 `v` 让别人看到。
- **回合**（v0.15.0）：倒下不复活，`gouDie` save `dead[id]` 再 `gouRoundEnd`（只在 `g.round` 还对的时候），剩一个 key（人或队 '0'/'1'）就 `wins[key]++`、`round++`；每台手机看到 `G.round` 变了就 `gouNewRound` 自己回出生点满血。时间到（60 秒）房主带每个人的血去比。**Do not:** 把 `dead` / `wins` 改成每台手机自己算，会对不起来。
- **钩子前摇 / 拉人**（v0.15.0）：放手 → `b.wind` 0.22 秒 → `gouShoot`；被勾 = `pull = {by, t}`，每帧追着出手的人（`gouPullStep`），所以出手的人闪现，被拉的人跟着走；最多 1.6 秒。
- **吞噬 / 净化**（v0.15.0）：边缘道具 `GOU_IT[ty].hook`，只有钩子（出手那台）碰到才 `gouTake`。吞 = 'gox' `k:'u'`，被吞的人自己扣 6 下、跟着吃他的人、结束吐在前面晕 0.5 秒；出手那边 `p.e` 先藏起来，0.7 秒内不给路上的旧 'gom' 盖掉（不然会闪一下）。净化 'goc'：别人那边马上停拉 / 停吞。

- **纯对决 / 横屏**（v0.16.1）：`g.pure` = 1 → 地图固定 `flat`、房主不长道具（`gouFrame` 里 `if (!G.pure)`）。横屏用 CSS `@media (orientation:landscape) and (max-height:560px)` 缩按钮 + 选英雄放右边；画布上的 HUD 用 `gouLand(W, H)` 判断，倒数 / 提示 / 局间比分放在 `cL = 左 140`、`cR = 右 180` 中间。每次画 HUD 把框记在 `gou.boxes`，t_hook 的 `hudHit` 拿来检查按钮有没有盖住。**刘海**只能在真手机看：浏览器测试没有 safe-area。
### 📱 真人枪战（zap，2026-12-22）：只在电脑假镜头测过
- 认人用 MediaPipe pose landmarker lite（`ZP_MODEL`，约 6MB，加 tasks-vision wasm）。测试挡住了下载（lib.js 没开 `o.vision`），所以**真模型认人从来没在测试里跑过**；测试用 `zp.fake`（假的人 + 胸口颜色）和 `zp.fakeReg`（登记颜色）。真手机要看：载得到吗、多久、开枪到出结果几毫秒、发不发烫。
- **颜色认人的极限（老实说）**：
  - 灯光：同一件衣服在窗边 / 室内黄灯 / 背光下 Lab 会变。比的时候亮度只算一半（`zpDist`），但黄灯下白衣服会偏黄、背光会变暗，可能认不出 → 算没打中。最好在同一个空间登记、同一个空间玩。
  - 黑 / 白 / 灰衣服：几乎只剩亮度可以分，很容易认不出或两个人太像（登记时 `ZP.LOWC` 会提示）。
  - 两个人衣服颜色太像（`ZP.CLOSE` 22 以内）：登记画面会警告；不换的话打他们大多会「没认出是谁」。
  - 外套 / 背包 / 手挡在胸前、背对镜头（背后颜色不一样）、只看到半个人：胸口那块取到的颜色会不对。
  - 红蓝组队如果每队穿一样的队服：可以挡队友，但同一队里分不出是谁 → 算没打中。
  - 门槛 `ZP.M_ABS` 24 / `ZP.M_GAP` 8 / `ZP.CLOSE` 22 是估的，要真手机调。
- 时间：每部手机从「自己看到开打」那一刻自己算（不对表），房主的手机说时间到才结束，所以别人的倒数可能差 1 秒左右。
- 手动模式（模型载不到）靠大家诚实：开枪的人送 'zpf'，敌人的手机跳「我中枪了」2 秒。
- 防乱改：被打的人用自己的规则扣血（爆头 / 身体固定伤害，不看对方送来的数字）、同一个人 0.26 秒内的第二枪不算、复活后 2 秒保护。改过代码的人还是可以乱送，朋友局先这样。
- 讯息类型：'zph' 打中（马上送）、'zpp' 血量、'zps' 命中次数（都排队只留最新）、'zpf' / 'zpm' 手动模式。**Do not** 用 'zp' 开头当别的游戏的讯息。
- **Do not:** 把判定改成房主判（会多一来一回的延迟）；把伤害改成相信对方送来的数字。

### 🏎️ 漂移小车（kart，2026-12-23）：只在电脑测过
- 倾斜手机转弯只用假的 `deviceorientation` 事件测过。公式：重力在画面左右方向的分量（直拿 `cosβ·sinγ`，横拿 `±sinβ`，看 `screen.orientation.angle`）。真手机要确认：往右歪 = 往右转（iPhone Safari、Android Chrome、直拿和横拿两边）。反了就改 `katRollDeg` 的正负号。
- 3D 帧数、手感（`KAT.TURN` 转弯、`KAT.GRIP / DGRIP` 抓地、`KAT.D1 / D2` 甩尾充能、`KAT.V` 速度）、电脑强度（`katBotsEnsure` 的 skill）都还没照真人的感觉调。
- 8 个真人没有手机直连时，位置一秒只送一两次（`netGap`），别人的车靠「照速度往前推」，急转弯会看到小跳。只测过 2 个真人。

### 🪢 绑在一起（bond，2026-12-23）：只在电脑测过
- 没有真手机 / 真人玩过。物理、电脑队友、几部手机同步都是在 Node 模拟（`test/bond_sim.js`，假网络）和 Playwright 里证明的。
- 要真人试的：拖着瞄准的手感、绳子的手感、8 个人经服务器（0.8 秒一包）时别人的身体顺不顺、难度和 `par`。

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

## 🏀 投篮动作（2026-12-15 改）
- 认手改成整只手 21 点（`hpHandLm`），不是只看手掌一点。三段：set（手停住，视窗照认手速度 120–350ms 自动调）→ push（往上 + 2.5×手变大的速度 > 1.0 开始，peak/1.9 = 力）→ follow（260ms 内手指方向变朝下 / 变短 = 压腕，压了偏差 ×0.6）。
- **没先停一下就往上推不会投**（他要真的投篮动作）。真手机如果常常不出手，先看 set 的 0.04 位移门槛、PUSH0 1.0。
- 测试用 `hpHandLm(t, landmarks, 4/3)` 灌假的手（t_hoop.js 的 `mk`）；`hpHandIn` 已经删掉。
- 第一人称手臂在 `hpArm`（纯 canvas 画）；球出手 0.2 秒内从手上的位置补间到真的物理位置（`b.from`）。

## ⛹️ 街球单挑（2026-12-16 加，`src/g_dunk.js`）
- 认手重用投篮的 `hpFeat` / `hpFlick` / `HP_CONN`、`pqLoadVision`；改 g_hoop.js 那几个函数会影响街球，两个都要跑（t_hoop、t_dunk）。
- 手势优先顺序（`dkHandLm`）：push / follow → 快甩胯下（|vx| > 1.7 而且横的 > 1.6 倍直的）→ 运球（上下到底再上来，幅度 ≥ 0.05 算一下）→ 停住 set。**set 要停够 200ms、而且停完 220ms 内就推才算投**，不然运球顿一下会误投。
- 防守站位：在你和篮框中间、最多到罚球线附近（z 5.0 起，越后面越前）；**人贴在他面前他不退**（不然你一直推他就推到篮下）；被晃倒起来 2.5 秒内挡不到、干扰不到。
- 被挡住时只有「有在运球」才算被抄时间（2.6 秒），站着不动不会被抄。
- 测试用 `dkHandLm(t, landmarks, 4/3)` 灌假的手（t_dunk.js 的 `mk`）；`dk.rnd` 可以换掉让干扰下的投篮一定进 / 不进。

## 弹出来的画面 + 开始前准备（2026-12-16 改，`src/app.js` render）
- 弹出来的那几张（准备 `#rdyBg`、游戏说明 `#gsBg`、菜单 `#menuBg`、换角色、杯赛、叫朋友、超级管理）**放在 `#ov`，不在 `#app` 里**。`render()` 分开比：`lastHTML`（游戏画面）和 `lastOv`（弹出来的）。只开关弹出来的就用 `render('ov')`，游戏画面不会重来（以前开菜单整个游戏重画 = 卡；画面一更新菜单又滑上来 = 要点三下才关得掉）。
- 同一张在重画前已经开着 → 自动加 `still`，不会再播滑上来的动画。新加的弹出画面也要放进 `sheets`，按钮绑在 render 下面那一段（每次重画都会重新绑，不管是哪一边重画）。
- 游戏自己的 `bind()` 只在游戏画面真的重画时才跑。
- 「开始」按钮 = `lobby.ready()`：只有一个真人就直接开；不然写 `st.rdy = {at, ok}`，大家按「准备好」，全部在线真人都好了，房主的手机自动 `lobby.start()`。`lobby.start()` 本身不变（再来一局、杯赛、测试照旧直接开）。
- 分队：`teamOrder(st, ids)` 回传 [红, 蓝, 红, 蓝…]，各游戏照旧 `index % 2`（0 = 红）。用了的：射击、贪吃蛇（地盘）、拔河、炸弹人、红蓝密码、篮球传奇。新游戏要在准备画面出现选队：`GAMES.x.teamOn = st => true`，`start` 里用 `lobbyTeams(st, ids)`。
- 测试：点了 `#start` 之后要点 `#rdyOk`（每个人）或 `#rdyGo`（房主）。t_ready.js 测准备、选队、菜单。

## 📊 每个人的数据表（2026-12-16，v0.16.0）
- `award` / `awardTeam` 会写 `st.res = {game, gid, t, ids, rank, old}`（rank 1 = 第一 / 赢的队，0 = 有玩没名次）。不叫 award 的游戏不会进数据表。
- 每个人的手机在 render 里 `statRec(V)` 记**自己的**结果（10 分钟内的才记），key = 房间:gid:t:id，服务器按 key 只算一次。
- 表 / 函数在 `docs/stats_sql_draft.sql`（party_stats、party_stat_keys、party_stat_add、party_stat_board）。假服务器 `test/srv.js` 照同样规则。
- `ui.page = 'board' | 'stats'` 时 `render()` 直接不画（以前网路一更新就把排行榜盖掉）；返回键设回 null。
- Supabase MCP 连接：一个只连钱的 app（abmlvwusrfarbyiyysrv），一个只有公司的 project，**都不能用在 jk-party**。改 jk-party 数据库要走 supabase.com 网页（他登入）。

## 高级感 UI（2026-12-16，v0.17.0）
- **到处用的元件**（`.btn` `.panel` `.sheet` `.tab/.cat` `.pill` `.ib` `.top`）改在 `src/app.css` 原来的那一行。**不要**在后面的 css 再写一条 `.btn{background:…}`：后面写的会盖掉各个游戏自己单 class 的样式（例如某游戏的 `.xx{background:red}` 按钮）。`.btn` / `.sheet` 的底色故意用纯色不用渐层，因为有的游戏只改 `background-color`。
- **只有一个地方用的**（大厅 `.gt` `.crowd` `.sb-g`、菜单 `.mlist`、规则 `.howl`、首页 `.sg`）在 `src/premium.css`（build.py 最后一份）。颜色变量 `--hair` `--hair2` `--goldbg` 在 app.css 的 `:root`。
- 背景的细颗粒是 `body::before` 的 SVG 噪点（140px 小图重复，z-index -1）。
- 规则 `G.how` 用 `howHTML()` 照句号切成一句一行；少过 3 句或里面有 HTML 标签就不切。
- 旗舰大卡：`app.js` 的 `HERO = { escape: '…' }`，在大厅占一整行、排精选最前面；首页「大家最爱玩」也排第一。
- 底部抽屉 `.sheet::before` 是把手（block）。新的 sheet 如果用 `display:flex` 横排，把手会变成一个 flex 项目，要自己 `::before{display:none}`。

## 🔐 密室逃脱（2026-12-16，v0.17.0，src/g_escape.js）
- 6 种房间每局照种子抽 5 种，每台手机算出来一样；每个生成器保证只有一个解（`ezBrute` 只看线索卡暴力检查，t_escape 每种跑 100 题）。
- 倒数在「门开了」3.4 秒过场时暂停。超时 / 下一间 / 同步门由房主的手机判；房主不在线 5 秒后别人接手。
- 同步门的按住 / 放开走 `bcast`（`escH` / `escL`，加进了 `POS_T`），不存进房间状态。只用模拟的 pointer 事件测过，**真手机多人同时按住还没试**。
- 电脑玩家不算；晚进来的人下一间才有线索，或房主按「重新发线索」。
- class 名字都带 `ez` 前缀：`.tip` `.hint` `.tg` `.goal` `.st` `.tr` 这些短名字会撞到别的游戏的样式。
- 测试用：`__party.x('ezSol')()`、`ezGen(type, seed, hard, n)`、`ezBrute(puzzle)`、`ezForce = [...]` 固定房间顺序。

## ✈️ 离线模式（2026-12-16，v0.18.0）
- **两台手机没网一定连不到**（房间在 Supabase）。离线 = 一台手机，自己 + 电脑。
- `src/offline.js` 一定要在 `app.js` 前面（build.py 接在一起），因为它要在 `createClient` 之前把 `window.supabase` 换掉。它决定 `window.__jkOff`：`flag`（他按了，localStorage `pg.offline=1`）/ `nosb`（联机工具载不到）/ `nonet`（手机说没网）/ `''`。
- 假服务器的行为要跟 `test/srv.js` 一样（insert 撞 key 回 23505、update 回 `[{ver}]`、realtime 只送给这台手机的 channel）。改 save / joinRoom 的用法时两边都要顾到。
- 离线能玩的游戏：`app.js` 的 `offOK()` = 一个人能玩（min ≤ 1）或在 `OFF_BOT` 名单（两个人起但电脑会玩），减掉 `OFF_CAM`（要镜头 / 认手，模型要上网载）。新游戏 min 是 1 就自动进离线。
- 开机自动进大厅（HALL）在离线时不做；`?room=` 只在 OF 开头时自动回去。
- `sw.js` 在 repo 根目录（不经过 build）。缓存名 `jkp-v1`；要换存的东西就改名字，旧的会在 activate 时删掉。页面永远先上网拿，所以不会卡在旧版。测试里不注册（`__jkTest` / 不是 https）。
- 离线不直连（`p2pStart` 直接 return），不能登入（登入要服务器）。

## 🎯 孤岛狙击（2026-12-22，v0.19.0）
- 前缀：JS 名字 / DOM id / bcast 讯息用 `zj`（`zjm` 位置、`zjh` 血量、`zjf` 开枪、`zjd` 伤害、`zjp`/`zjpi` 捡道具）；CSS 用 `.sn-`。**不要用 `sn` / `SN`**：贪吃蛇在 app.js 已经用了，会 "Identifier 'SN' has already been declared" 整页坏掉。
- 只有自己 + 电脑（`zjLocal()`）时不送任何讯息、不存状态，直接改手机里的 `S`；这样离线和单人都不卡网络。
- 测试 `calm()` 会把缩圈时间加 1000 秒（截图上看到「1020s 后缩圈」是测试，真玩 20 秒就开始缩）。

## 🎤 声音经服务器（2026-12-22）
- 起因：真手机「麦开了，可是 0/1 人接通 · ⚡没有」= 两台手机的网络挡住 WebRTC 直连（没有 TURN）。免费的 openrelay.metered.ca TURN 测过拿不到 relay candidate，不能用。
- 现在：开麦的人对「还没直连接通」的人（`mic.st[id] !== 'ok'`）每 0.3 秒送一包声音到房间频道 event `v`（`src/mic.js` 的 MR）；音量太小不送。听的人有直连的声音在放就丢掉服务器那份。
- 额度：免费 Supabase 一秒约 100 条、一个月 200 万条。一个人讲话 ≈ 每秒 3.3 条 × 听的人数。真的不够用再考虑付费 TURN（要他开账号，key 会在网页里）。
- 第一次碰画面（touchend / click / pointerdown）就 `micUnlock()`：开 AudioContext + 准备 4 个按过的 `<audio>`（iPhone 之后才肯自己放直连的声音）。

## 🎤 开麦手机烫 / 越来越卡（2026-12-22 修，v0.20.0）
- 原因：直连连不上时，`p2pDial` 每 9 秒、`micSync` 每 8 秒开一条新的 PeerJS 连线，**旧的没接通的不关**。玩 10 分钟 = 几十条 RTCPeerConnection 一直在找路 / 编码麦克风 → 烫、越来越卡。
- 现在：`p2p.pend` / `p2p.inPend` / `mic.out` 重打前先 close；`p2pWait(tries)` 9s→18s→36s→72s→最多 2 分钟，接通就归零。**改直连 / 开麦代码时不要再让旧连线留着。** 测试：t_mic_relay 的「no pile-up」。
- 延迟：直连约 0.1–0.2 秒；经服务器约 0.3–0.5 秒（0.2 秒一包 + 服务器 + 缓冲）。要更低只能让直连接得上（付费 / 自己的 TURN 服务器，要他开账号）。

## 🎯 孤岛狙击第二轮（2026-12-22，v0.21.0）
- 岛大小每局不同：用 `zj.R` / `zj.E`，不要再用写死的 `ZJ.ISL` / `ZJ.EDGE`。
- 测试的 `calm()` / `zoneOn()` 要同时挪 `ZJ_Z` 和 `ZJ_ZD`。`duel()` 测试小帮手要求到胸口和头都看得到（对狙地图矮墙多，不然会乱）。
- 陀螺仪：headless Chromium 有 `requestPermission` 而且默认 denied，测试要给感应器权限。没读到感应器时的提示 toast 会短暂盖到上面的 HUD（toast 是共用的）。

## ✏️ 超级管理编辑大厅排版（2026-12-22，v0.22.0，`src/adminedit.js`）
- 前缀：函数 / 变量 `ae…`（`aeP` = 正在按 / 拖的那一下），画面 `.ae…`、`#ae…`、`data-ae…`，`ui.ae`（在编辑）/ `ui.aeK`（点了哪个游戏），本机存 `pg.aeAdm`（这台手机当过超级管理）、`pg.aeCfg`（上次的排版，离线用），房间状态 `cfgN`（排版改了几次，只是叫别人重读）。`render()` 里的局部变量 `ae` 是别的东西（正在打字的输入格），不要拿来当全局名字。
- **没有改数据库**：`party_config` 的 `featured.v` 现在是 `{ list, order?, hero? }`。读的地方只有 `aeCfgIn()`（app.js 的 `adminLoadCfg` 转过来）。**Do not** 再有别的地方直接 `party_admin_set('featured', { list })`——会把 `order` / `hero` 盖掉；要存一律走 `aeCommit({ hidden?, feat?, order?, hero? })`（先改画面、排队一个一个存、失败就重读）。
- 真数据库的 `party_admin_set` 没在 repo 里（SQL 只在 Supabase）。假 Supabase 是「整个 val 存进去」。真的如果只收 `list`，第一次存完 `aeCheck()` 会跳「⚠️ 顺序没有存进数据库」——那时才需要看 SQL（给 Jia Kai 看了再改）。
- `HERO`（app.js）还是那个 const，`aeHeroFix()` 只换里面的内容：没设过 = 默认（密室逃脱），`hero: ''` = 不要大卡，存的游戏已经没有了 = 默认。大卡永远排第一、不能拖。
- 有存过 `order` 之后，「全部」不再照「常玩的在前」排（照他排的）；`featList()` 一开头转去 `aeFeat()`。没存过 `order`（只按过 ✕）就跟以前一样。第一次拖 / 按 ☆ / 设大卡，会把当下看到的顺序整个定下来。
- 长按和拖用 touch 事件、绑在每一个格子上（不是 document）：长按进编辑会整个重画，原本那个格子已经不在页面里，但 touch 事件照规定继续发给它，所以手指不用放开可以接着拖。拖的时候 `touchmove` 要 `preventDefault`（`passive: false`）页面才不会跟着滑；按住 0.22 秒内手指动超过 9px = 在滑页面，不算拖。
- 拖的时候 `aeBusy()` 是 true，`render()` 不强制就先不画（跟 `spinning` 一样），放手再画。20 秒完全没动当作已经放手（保险）。
- 格子的位置用 `offsetLeft / offsetTop` 算（`aeBox`），不要用 `getBoundingClientRect`：格子在抖（`rotate`）、在让位（`transform` 动画），量出来会乱跳。抖用 `rotate` 这个属性，就是为了不跟 `transform` 打架。
- 自动滑：要往那个方向拖过 8px 才滑（不然在屏幕下半拿起来就马上滑走，2026-12-22 测试抓到）。横屏时 `.gbar` 不贴顶（不然只剩一排半看得到），「完成」改放最下面那条（`#aeDone2`）。
- 测试里点抖动中的东西不要用 Playwright 的 `click()`（它等「不动了」才点，会等到超时）：用 `page.touchscreen.tap(x, y)` / CDP `Input.dispatchTouchEvent`（见 `test/t_adminedit.js` 的 `tap` / `touch`）。
- 还没真手机试：iPhone Safari / Android 的长按接着拖、抖动卡不卡。

## 🎤 开麦第二轮：听到 / 提示（2026-12-22，v0.23.0）
- 名字：JS 状态 `MV`（`MR` 是经服务器那份）；CSS `.mic-chip` `.mic-lv` `.mic-sh*` `.mic-row` `.mv-on` `.mv-talk`；DOM id `micChip` `micSh` `micTap`；头像属性 `data-mv`（`avatar()` 加的）。
- **上面那排的 🎤 和小牌子 HTML 是固定的**（`#micChip hidden`、`#micBtn`），样子由 `micPaint()` 直接改 DOM。不要再把 `mic.on` / 人数写进 `render` 的 HTML：那样别人一开关麦，所有人的游戏画面都重画一次。
- 状态走房间名单（presence）：`chan.track({ at, v:1, mic, au, mu })`。`au`：1 有声音 / 0 还没点过画面 / 2 切去别的画面。只有变了才送（`micTrackSoon`，最快 2 秒一次）。旧版网页没有 `v`：照旧靠声音到了才知道他开麦。**没有改数据库。**
- 测试的假服务器（`test/srv.js` `test/fake_sb.js`）现在会带 presence 的内容；`offline.js` 的假频道不带（离线只有自己）。
- Playwright 的 `page.evaluate` 自己算「碰过画面」，Chromium 真的 autoplay 规矩一查就被解开；`page.reload()` 也会把「碰过」带到下一页。所以 `t_mic_hear` 用新分页 + 一个闸门（`GATE`：没有真的手指事件前 AudioContext 起不来、`play()` 被拒）来模拟。**这是模拟，不是真手机。**
- 只有真 iPhone 才知道的：①锁屏 / 来电话后 AudioContext 变 `interrupted`，回来 `resume()` 不用手指行不行；②按过的 `<audio>`（`MR.pool`，现在用完会放回去）换了声音还肯不肯自己放，不肯时备用路线（Web Audio 接直连的声音）在 Safari 有没有声音、会不会回音；③只拖摇杆不点按，Safari 算不算碰过画面（不算的话提示会一直在，点一下就好）；④`getSynchronizationSources().audioLevel` 在 Safari 有没有（没有会改用 AnalyserNode）；⑤iPhone 的 `<audio>` 不能调音量：直连的人只有静音，没有音量条。
- 重开网页：PeerJS 报 `unavailable-id`（旧页还占着号码）→ `p2pStart` 里 2.5 秒起、最多 5 次再试，每次先 destroy 旧的。不要改成无限试（会烫）。
- 开着麦的人被对方静音，会在自己的小牌子里看到「把你的声音关了」。他如果觉得尴尬，把 `micHear` 里那一句拿掉就好。

## 🏆 8 球 / 斯诺克的比赛（2026-12-23，`src/cup.js` + `src/g_poolcup.js`）
- 前缀：规则 `trn…` / `TRN…`，画面 `tqc…` / `TQC…`、`.tqc-…`、`#tqc…`、`data-tqc…`；房间状态 `st.g.cup = 1`、`st.tqSeat`（准备画面选的位置，开始就清掉）。`cup…` 是 🏆 对决模式的，不要混。
- `g_poolcup.js` 要排在 `g_pool.js` 前面：`TQC_DEF`、`TQC_W`、`TQC_H` 是 const，g_pool 一开始就要用。
- `tqG()` 在比赛里回「我现在看的那一桌」。`tqFire` 这种会存的，要先记住 `tqMid()` 再存，不然存的时候已经换去看别桌就会存错桌。
- 开桌、电脑出杆、超时、弃权、下一局都由 `tqcBoss()` 做（房主；房主不在就第一个在线的人，等 2.5 秒才接手）。每次存都比对那一局的 `seed` 和 `n`，两台同时管也不会算两次。
- 画面的 html 不可以放一直变的字（分数、谁出杆、倒数）：重画会断掉正在拉的力度条。那些都在 `tqcPaint` 直接改。
- `.wait`、`.who` 是全站的 class，放进自己的卡片会歪（冠军头像跑去左边就是这样）。场次状态用 `x-wait / x-play / x-done`。
- 测试：`window.__tqcT = { GAP, AWAY, … }` 改时间；`node test/t_poolcup.js A|B|C` 只跑一段。

## 🎱 8 球 + 🔴 斯诺克（2026-12-22，v0.24.0，`src/g_pool.js`）
- 前缀：函数 / 变量 `tq…` `TQ…`，CSS `.tq-…`，id `#tq…`，讯息类型 `tqa`（瞄准方向，在 `POS_T` 里只留最新）。`pq` 是 g_pong 的，不要用。两个 key（`pool8`、`snooker`）共用一个模块状态 `tq`，所以 `stop` 一定要带 kind（`tqStop('snooker')` 在玩 8 球时什么都不做）——render 每次都会叫所有「不是现在这个游戏」的 `stop()`。
- **每台手机算出来要一模一样**：`tqStep` 那一段（物理）只可以用 + − × ÷ 和 `Math.sqrt`，不可以用 sin / cos / atan2 / hypot / pow（不同浏览器最后一位可能不一样，几次碰撞以后就差很多）。袋口角度是写死的数字。出杆的方向存 (dx, dy) 不存角度。用到三角函数的（电脑想怎么打、画面、判断被挡）只在出杆的那台算，结果存进 state。
- 每一杆存 `g.shot.h`（球停的位置的指纹）。别的手机重播完会对：不一样 `tq.diff` 加一，然后照 `g.b` 摆。测试要求 `diff === 0`。指纹对的是「物理算完、规则还没动」的位置（规则会放回彩球 / 黑 8 / 白球，所以不能直接跟 `g.b` 比）。
- 自己出的杆：`tqFire` 先在本机播（`tq.mineN` = 存进去以后的杆数），`save` 可能排队或重试，这段时间 `tqSync` 不理比较旧的 state；存失败就 `tq.n = -1` 重新照 state 摆。不要在 `tq.mineN >= 0` 时让人再出杆（`tqMine` / `tqHost` / `tqFire` 都有挡）。
- 一个人（只有自己 + 电脑、自己是房主）走 `tqSave` 的本机分支：直接改 `S` 再 `render()`，不碰网络。一个人时人先开球（`tqNewGame` 第 5 个参数）。
- 画面是一张不会被 render 重建的 canvas（`tq.cv`），`bind()` 把它插回去并把 `tq.M = null`（下一帧重新量）；`tqFrame` 里 `tqShow` 可能叫 `render()`，所以画之前要再看一次 `tq.M`。上面的字（分数、该打什么、那一句话）由 `tqHud()` 直接改，不靠 render。
- 力度条不是直线：`tqV = vmax·(0.03 + 0.97·p^1.7)`，轻的那头比较细。物理数字在 `TQ`（`MU_S` 滑动摩擦 0.12 是试出来的：再大低杆很快就没了）。
- `award` 第一个 id 算赢家而且会滤掉电脑，所以电脑赢的时候不能叫 `award`：`tqAward` 改用 `stampRes` 只记「有玩」。
- 测试的开关：`window.__tqFast`（球马上停）、`window.__tqAuto`（轮到我就让厉害的电脑帮我打）；也可以直接改 `__party.x('tq').fast / .auto`。`node test/t_pool.js --node` 只跑不用浏览器的那一段（几秒）。
- 没做：斯诺克「犯规后重打」。斯诺克竖屏球比较小（球台照比例），靠放大镜瞄。

## 🏎️ 漂移小车（2026-12-23，v0.25.0，src/g_kart.js）
- 前缀：JS / DOM id / 讯息 = `kat`（`katm` 位置、`katu` 用道具、`kath` 中了 / 挡住、`katb` 礼物盒被拿），CSS = `.kat-`，设定存 `pg.kart.set`。`kt` 不能用：谁是卧底那一带有 `kt` / `ktT` / `KT_WORDS`，篮球有讯息 `'kt'`。
- 准备画面的钩子：`rdyHTML` 里 `${G.rdyExtra ? G.rdyExtra(V) : ''}`，哪个游戏都可以用。里面的按钮不要在 bind 里挂（准备画面常常重画），漂移小车是在 document 上听 `data-katctl` / `#katRdyTilt`。
- `lobby.ready()` 才会出准备画面，`lobby.start()` 是直接开。测试要看准备画面要叫 `ready()`。
- 新版 Chromium 也有 `DeviceOrientationEvent.requestPermission`，测试没给权限会被拒绝：先 `context.grantPermissions(['accelerometer','gyroscope','magnetometer'])`。
- 被打中一律由「负责那台车的手机」判定（自己的车 = 自己，电脑 = 房主）：`katApply` → `katHit`。不要改成打的人判定，会出现两边不一样。
- 全部真人到终点就马上结束（一个人玩 = 你一到就结束，电脑没到的显示「没跑完 N%」）。这是特地的，不用等电脑。
- 算圈靠 `c.tot`（一路加的距离）和 `c.lapN`：倒退过线再往前不会多算一圈。测试要搬车用 `katPut(c, i, lat, v)`，要换圈直接设 `c.tot = 圈 * N + c.pr; c.lapN = 圈`。
- 护栏画在 `T.lim + 1.1`，车的中心最多到 `T.lim`：画在同一条线上的话镜头会刚好看到护栏的侧面，画面中间多一条直线。
- 甩尾方向看按下 💨 那一刻的方向盘（平滑过的 `c.st`），不是按钮：刚放开左键马上按右 + 💨 会往左甩，这是正常的。
- 测试用的开关（正常玩不会开）：`kat.autoMe`（电脑帮我开）、`kat.botsOff`（电脑停着）、`kat.botsHold`（电脑不用道具）、`kat.force`（礼物盒固定给哪个）、`kat.tOff`（跳过倒数）、`KAT.SLOW = 9`（不要因为测试机慢换 2D）、`window.__katNo3d`（直接 2D）。

## 🍮 布丁大闯关（2026-12-23，v0.26.0，`src/g_rush.js`）
- 前缀：JS 名字 / DOM id 用 `ob` / `OB`（`obStep`、`#obCv`…），CSS 用 `.ob-`，讯息 `obm` 位置、`obk` 对钟、`obs` 球、`obf` 我到终点、`obx` 我掉了。前三个在 `POS_T`（排队只留最新）。
- 只有自己 + 电脑（`obLocal()`）时不送任何讯息、不存服务器，直接改手机里的 `S`（跟孤岛狙击一样）。淘汰后按表情在这种时候用 `fx.emoji`，不要用 `sendEmoji`（那个会上网，离线测试会抓到）。
- 机关不传：`obLevel(kind, seed, n)` 用种子搭场地，转转棒 / 大锤 / 会动的平台 / 掉的地板 / 歪的盘子全是「时间 t 的函数」。t = `obEl(G)` = 每台手机自己的 `fx.t` + 跟房主对的差（`obk` 每秒一次，取最大的差）。**关卡里不要用 Math.random()**，只能用 `obRng(seed)`，不然每台手机的场地不一样。
- 过关 / 淘汰只有房主写进 `st.g`（`obFlush` → `obCheck`）：客人自己判定「我到终点 / 我掉了」后送 `obf` / `obx`，每 1.2 秒重送到 `G.q` / `G.x` 里看到自己为止。生存关客人 6 秒没消息（`OB.GONE`）房主当他掉了，不然掉线的人会让那一关永远不结束。
- 房主自己淘汰了还是要继续算电脑和球（`ob.bots` 只在房主有）；房主掉线，电脑会停、关卡等时间到（`OB.RACE_T` / `SURV_T` / `BALL_T`）也没人结算——跟别的房主算的游戏一样，等房主回来。
- `render()` 的 html 只跟「第几关我还在不在 / 结束了没」有关，HUD 全部在 `obHud` 用 DOM 改；html 一变整个 `.cv` 会重画，所以不要把会一直变的字放进 html。
- 帧数低：`obFrame` 一格最多算 0.1 秒、超过 0.05 秒拆两小步（不然低帧数的人变慢动作）。「太卡换 2D」看的是没拆之前的 `real`（平均 > `OB.SLOW` 0.055 秒）。以前用拆过的 dt 去量，永远到不了 0.055，换 2D 根本不会发生。
- 推大球：蓝队（team 1）的镜头反过来（`ob.flip = -1`，摇杆也跟着反），这样两队都是「往上推」，自己也不会被球挡住。2D 画面的 `P()` 也要乘 `fl`。
- 推大球只放第 2 关，而且人数要是双数、至少 4 个（`obCheck` 里不行就换别的关）。
- 测试：`window.__obKinds = [三种关]`（只有 `__jkTest` 才看）指定关卡；`ob.botsOff = 1` 电脑站着；`ob.tOff += 秒` 跳时间（只改这台手机）；`obSim(kind, seed, n, 秒, lv)` 不画画面让电脑跑一关。电脑站着不动时不要跳时间再测名次：地板一掉 / 盘子一歪它们会自己先掉。
- 镜头被场景挡住（v0.29.1 修）：镜头是固定方向跟在后上方（`camH` / `camD`），所以「主角过了的东西」会留在镜头和主角中间。`ob3Pose`（摆镜头 + 机关，不画；`ob3Draw` 先叫它再画）每一格算 `obV` = 镜头 → `ob.fb`（镜头跟的那颗）的线：`obSeeH` 管大锤 + 架子 + 终点门（主角过了 1.3–2.3 米淡掉收起来，看的是水平距离，不是离线多近——用「离线多近」的话高的横梁还没走到就先不见、杆子摆过来才不见会一闪一闪）；`obSeeBox` 管平台 / 推推墙（线穿过 → 28% 透明）；`obSeeP` 管大球（35%）。每个大锤、终点门有自己的材质（`q.mg` / `q.mf` / `r3.arch.mats`），不要再共用 `r3.mat.dark`，不然一个淡全部淡。
- 新加会挡镜头的场景（墙、柱子、门、高的装饰）：一定要接到上面三个其中一个，然后跑 `t_rush.js` 第 8 段。那一段只认得 `r3.lv` 里的 mesh（布丁、影子、平面不算），「看不看得到」= 没被收起来而且不透明度 ≥ 0.5；主角前面的东西不可以淡（测试有看前面的大锤和终点门是实心）。
- 还没真手机玩过（见 TASKS）。电脑的强弱是用 `obSim` 调的：普通难度转转棒关第一名约 20 秒到、8 个里 7 个 80 秒内跑完。

## 🛋️ 搬家总动员（2026-12-24，v0.35.0，`src/g_move.js`）
- 前缀：JS / DOM id 用 `mvr`（常量 `MVR`、`MVR_K` 东西、`MVR_LV` 关卡），CSS 用 `.mvr-`，bcast 讯息 `mvm` 我的位置 + 抓着什么（POS_T）、`mvs` 房主快照（POS_T）、`mvq` 喊话。`movG` / `movN` / `MOVE` 是别的游戏的名字，不要用。
- 每件东西只有房主算数；抬的人自己先算，收到快照时跟「房主算到我那一刻」的旧记录比，只修有差的部分。`it.x/z` = 算的位置，`it.ox/oz` = 画的时候补的差，永远慢慢归零。改这里要跑 `t_movers_sim.js` 看「画面不会跳」。
- 一直跟房主不一样（`it.er`）时会猜少一点；没有这个的话，房主那边卡在转角、客人这边以为过了，两边永远不会一样（试过，60 局有 4 局卡住）。
- 谁抓着什么只有 `h.cl[id]` 一个来源，`it.by` 是 `mvrIndex` 每一步算出来的，不要直接改。
- 电脑抬大东西照 `mvrPlan` 的路走（位置 + 角度）；改关卡 / 家具大小之后跑 `t_movers_sim.js`，每一件都要有路。9 秒没前进会放下换手。
- `MVR_DEC` 外面的树、长椅也会挡人（`MVR_DS`），摆新的不要挡住车尾。
- 大东西卡在门口超过 1.3 秒还在推，`mvrHelp`（只在房主那边）会帮忙转去走得过的位置，重复卡就直接挤过去。没有这个的话真人乱推会永远卡住。
- 放着不动的小东西由 `mvrBatch` 合成一份来画（家里一份、车上一份），那时候单件是藏起来的；要改小东西的样子两边都要看。小东西的影子是一张 InstancedMesh（`r.bl`）。每关中画质要在 60 次 draw call 以内。
- 说话泡泡：人在画面外时写名字，尖角指向那个人。
- 家具正面是 +z：靠左边墙的要写 -90 才会面向房间。
- 每一步都要用的结果只有一份：`mvrCirc` / `mvrAt` / `mvrWay` 回传的是共用的（`MVR_Q` / `MVR_AT` / `MVR_WP`），马上用掉，不要存起来，也不要在用完之前再叫一次。
- 测试钩子：`mvr.auto`（我也自动玩）、`mvr.speed`、`mvr.botsOff`、`window.__mvrNo3d`（平面版）、`window.__mvrKeep3d`（不自动换平面）。

## 🧟 尸潮守夜（2026-12-23，v0.27.0，`src/g_horde.js`）
- 前缀：JS 名字 / DOM id 用 `hrd`（常量 `HRD`、`HRD_T` 怪、`HRD_UP` 升级），CSS 用 `.hrd-`，bcast 讯息 `hrm` 我的位置（POS_T）、`hrs` 房主快照（POS_T）、`hrh` 我打中谁、`hrg` 手雷、`hru` 选升级、`hre` 房主事件。**不要用 `hz` / `HZ`**：投篮（g_hoop.js）已经用了。
- 只有自己 + 电脑（`hrdLocal()`）时不送任何讯息、不存服务器（`hrdSave` 直接改手机里的 `S`）。离线和单人靠这个，改同步时别破坏。
- 房主算怪 / 血 / 门 / 补给箱 / 波数；打中是开枪的人判定（`hrh` 0.12 秒一包），自己画面先扣血（`e.php` / `e.gone`），房主 1.3 秒内没确认就放回来。爆炸事件（`ex`）排队送，不要改成马上送（一串炸弹虫会塞爆网络）。
- 存进房间状态的只有：开局、`g.wave`、结束结果。`render()` 的 html 不能跟波数 / 血量有关（不然每波重画 DOM，摇杆会断）；HUD 全部在 `hrdHud` 里改 textContent。
- 房间里原本的电脑（上一局加的）会一直在：选「不补」只是不再多加，不是把电脑踢掉（跟孤岛狙击一样）。
- 电脑队友只算半个人（`hrdEff`）：怪的数量、夜王的血照这个算。电脑队友修门 / 救人慢一半、伤害 0.4 倍，是帮手不是主力；调强了一个人挂机也能赢。
- 路障只挡小鬼 / 大块头 / 炸弹虫 / 夜王；飞毛腿（k=1）和抓手（k=3）直接翻进来。没有这个的话没人会进营地，就没有救人 / 被抓。
- 难度是用快转（`hrd.fast`，一格跑几次 `hrdStep`）的电脑玩家调的，不是真人。真人觉得太难 / 太简单：改 `hrdPulse`（一群几只、一次冲几个门）和 `HRD_T` 的 `dm`。
- 测试钩子：`hrd.frozen`（先不出怪、这一波不结束）、`hrd.botsOff`（电脑队友不动）、`hrd.fast`、`HRD.SLOW`（调大 = 不自动换 2D）、`window.__hrdNo3d`。
- 3D 太卡换 2D 用的是**没夹过的**帧时间（`raw`）；孤岛狙击以前也是先夹到 0.05 再算（永远不会换），v0.28.0 改成用 `zj.rdt`（没夹过的）了。
- 横屏：中间的字（倒下 / 被抓 / 倒数）放在画面最下面中间（摇杆和按钮之间），直屏放在消息下面；消息横屏最多 2 条。改按钮位置要跑 `t_horde` 的 `hudHit`（390×760、740×360、844×390）。

## 🎯 孤岛狙击第三轮（2026-12-23，v0.28.0）
- 新的网络消息：`zjg`（丢雷：大家各自用一样的 1/120 秒步长算飞行）、`zjx`（房主说爆了）、`zjrv`（客人说救完了）、`zjrvd`（房主确认救起来）；`zjd` 多了 `kn`（倒地）/ `g`（手雷）/ `fin` / `bl`。
- 倒地存在 `st.g.kn[id] = {by, at}`（at 用 `zjEl` 秒）；本机另有 `zj.kn`（1 = 倒地、0 = 刚救起来，盖过还没同步的 st）。看倒地一律用 `zjKn(G,id)`，能打能救用 `zjUp`。
- 房子是 `M.box2` 里的盒子：`k` = `hw` 墙 / `rf` 屋顶 / `st` 楼梯 / `w` 矮墙，每个有 `y0`（门楣、屋顶不是从地面开始）。`zjFreeAt` 不算 y0 ≥ 1.8 的（屋顶下面可以站）。`b.st` 第一级楼梯、`b.dp` 门口（测试用）。
- 准备画面的设定是 `how` getter 吐的 HTML（`zjPreHTML`），开关靠 document 层的 change / click 监听；`how` 每次读都会重算。
- 圈扣血 / 流血倒数照真时间（`rdt`）；`dt` 还是夹 0.05（动作）。测试 `calm()` 把 SLOW 设成 9，要测自动换 2D 要自己改回 0.055。
- Python 补丁写进 JS 时千万别在一行中间加 `//` 注解（整行后面会被吃掉，这轮出过两次）。

## 🪢 绑在一起（2026-12-23，v0.29.0，`src/g_bond.js`）
- 前缀：函数 / 变量 `bnd…` `BND…`，CSS `.bnd-…`，id `#bnd…`，讯息 `bndm`（我的身体）`bndb`（房主算的那几个身体）——这两个在 `POS_T`，只留最新；`bndx` 吞、`bnds` 吐、`bnde` 事件（钥匙 / 红板 / 掉下去）、`bndq` 喊话——这四个用 `bndNow` 马上送。**不要用 `bd`**：蒙眼游戏在 app.js 已经用了。
- **谁算什么**：每部手机只算自己的身体；房主多算电脑、和 4 秒没消息又不在线的真人（电脑代打）。绳子的力照邻居「最新收到的位置」算。不要改成房主算全部：8 个人经服务器 `netGap()` 约 0.8 秒一包，房主算的话每个人自己的角色会慢 0.8 秒。
- **被吞是被吞的人那部手机说了算**（`bndGoIn` / `bndFly`）：吞的人只送 `bndx`，吐只送 `bnds`。所以吞 / 吐有一来一回的延迟，是正常的。
- 关卡状态只有这些进 `st.g`（`save`）：`lv` `ph` `cp`（存档点）`rs`（第几次回存档点）`rn`（重来次数）`on`（开了的门）`key` `falls` `eat` `ate` `res` `vote`。一个人玩（`bndLocal`）连这些也只改本机的 `S`，完全不送网络。`bndKey(g)` = seed:lv:rn，变了才重新摆关卡。
- 绳子：240 以内松、240–300 有弹力、300 到底。站着的人撑得住吊着的邻居（不会被拖下去），但也走不远——要等他按住跳爬上来。按住跳 0.2 秒 = 爬向「站稳的、在我上面的」邻居（我在半空时同高度的也可以）；**正下方的邻居不可以爬**（以前会浮在他头上抖）。爬的时候被墙挡住就沿着墙往上。
- 站着的邻居拉着，吊着的人掉不到最下面；全队都掉、或没人撑才会「掉下去」→ 全队回存档点。
- 电脑队友 `bndAI`：照 `bnd.L.segs[k].k`（stack / toss / heavy / plate / wind / ride / key / exit）做事。有真人时每一段先等 `BND.LEAD` 秒让人先试。电脑站在别人头上走到边上要会跳（`bndGo` 用脚下那个人的脚当地面），不然会直接走进坑。
- 船（`ride`）靠岸要跟地面贴齐（`x0 = ea`），留缝电脑会以为是坑去跳，上不了船。
- 撞墙往「比较浅的那边」推出去（`bndMoveX`）。以前照走的方向推：吞了人变胖（宽 15 → 19）卡进墙 4 像素，再往回走就被推到墙的另一边（穿墙、掉到关卡外面，整队卡死）。
- 成绩卡不要加 `endcard` class：那是整页盖住的样式，卡片会跑到右下角。卡片里的 class 用 `bnd-st` `bnd-row` `bnd-aw`，不要用 `.st` `.row`（会撞到别的游戏）。
- 测试专用：`bnd.auto = 1`（我的身体也给电脑走）、`bnd.speed`（加速，只在一个人时用）、`bnd.botsOff`（电脑先不动）、`bnd.gag = 1`（跳过第 1 关开场表演）、设定 `opts.bond.min2`（一个人只加 1 个电脑）。
- `test/bond_sim.js`：把 `src/g_bond.js` 整份放进 `new Function` + `with(env)` 里跑，每部「手机」一份；改了 g_bond.js 用到的 app.js 名字（`save` `bcast` `netFlush` `isOn` `awardTeam`…）要在那里的 `env` 补上。

## 🎤 iPhone「写开麦、写听到，可是听不到」（2026-12-23 修，还没有真 iPhone 确认）
- 原因 1：以前「听到」只看直连线有没有接通（`mic.st === 'ok'`），不知道对方手机有没有声音；而且一接通就停掉服务器那份 → 直连是假的就完全没声。
- 原因 2（WebKit 的坑，查资料来的）：`<audio>` 会「在播可是没声」，停一下再放才有（bug 212669）；开 / 关麦会换声音模式，旧的 AudioContext 可能变没声（bug 239996）；对方的声音接进 Web Audio 会影响播放（bug 189713 / 220599）。
- 现在：听的人每秒看声音包和播放时间，用房间频道 event `h` 回报（码 1–6，看 `src/mic.js` 的 `micHearCode`）。没收到「1 直连听到」之前服务器那份一直送。名单上的 `v` 变 2；旧版的人（v1）照旧的算法。
- 不要做：不要再用 `mic.st` 当「听到」；不要在 iPhone 把直连的声音接进 Web Audio 来量音量（量音量用 getStats）；换 AudioContext 只走 `micCtxRebuild()`（worklet、音量、录音都要跟着重来）；关麦不要先换 `playback` 再停麦。
- 还是听不到：按上面 🎤 小牌子 → 「🔧 听不到？按这里换路线」（<audio> ↔ Web Audio）。

## 共用地图 `src/wk.js`（前缀 `wk` / `WK`）
- `wkMapA` / `wkWarm` 是 async：等的时候玩家可能已经离开，`await` 之后先看游戏还在不在，不在就 `W.dispose()`。
- `b.clump`（树冠）的 `sy` 会压两次（位置和半径都压），放高度时要先除回去；现有的树照这个调好了，不要「修」它。
- 图集是 1024 × 1536（`WK_AH`），再加招牌要看够不够高，不够会报 `wk atlas full`。
- 转了方向（`ry`）的道具，影子要跟着转：`t_wk` 有一条「a turned prop has its shadow right under it」。低画质把零件合并时要带着各自的位置，不然拐杖糖、岩石拱门、水井会散开。
- 地图外圈的布景没有碰撞，从场地外约 3 m 开始；`belt: false` 关掉。

## 🧹 3D 游戏离开后 WebGL 画面不还（v0.34.1 修好）
- 症状：连续玩几个 3D 游戏越来越卡；浏览器的 WebGL 画面有上限，太多会把旧的关掉（黑屏）。
- 原因：three 的 `renderer.dispose()` 不会放掉 WebGL 画面；共用的人物 / 地图材质又挂着 `dispose` 监听，一直记得旧的 renderer，浏览器收不走。
- 做法：`cm3Free()`（`src/g_cam.js`，`cmLoad3()` 载好 three 就跑一次）包住 `THREE.WebGLRenderer`：`dispose()` = 原本的 + 拆掉共用东西的监听 + `forceContextLoss()`，各只做一次。
- **Do not:** 不要绕过 `cmLoad3()` 自己载 three；`dispose()` 之后那个 canvas 不能再用，要新的 renderer 就用新的 canvas；离开 3D 游戏一定要叫 `renderer.dispose()`。
- 测试：`node test/t_ctx.js`（新的 3D 游戏加进它的 `G` 名单）。

## 🌡️ 3D 游戏自动降画质 / 降温（v0.34.2）
- 只有一个地方在管：`wkAuto`（`src/wk.js`）。有共用地图的游戏每一格自己叫 `wkAuto(world, renderer, 真的秒数)`；没有的（旧的八个 3D 游戏）由 `gfxTick`（`src/g_cam.js`，包在 `renderer.render` 里）替它叫，只能调画面倍数和 30 格。
- 真正的倍数 = min（游戏要的，降温给的，2）。游戏照常叫 `setPixelRatio` 就好。
- 30 格 / 60 格是包住 `window.requestAnimationFrame` 做的（`gfxRaf`）：整个画面一起隔一格才跑，只在有 3D renderer 开着时。它给的 id 是负数，`cancelAnimationFrame` 认得。
- 两份状态分开存：`jkWkQ`（有地图）、`jkWkF`（没地图），重的游戏降了不会害轻的游戏变糊。
- 测试里（`__jkTest`）不会自动降，要测就 `window.__gfxOn = 1`；`__gfxMic` 假装开麦，`__wkQ` 固定画质。改规矩先跑 `node test/sim_gfx.js`。
- 旧游戏自己的「平均一格超过 55 毫秒 → 换 2D」还在，没有改。
- **Do not:** 不要在游戏里再写一套自动降画质，两套会打架；不要只少画 3D 那层（上面的名字和血条会抖）。

## 🌐 断网几秒就被踢出房间（v0.34.3 修好）
- 原因：`refresh()`（`src/app.js`）没有看 `error`，问不到服务器和「没有这间房」都当成房间关了。
- 做法：有 `error` 就留在房间等下一次（每 4 秒问一次）；服务器真的说没有这间才 `home()`。
- 名单（`ndg_players`）上没有我：`checkRow()` 决定。房主自己 → 补报名；大厅里超过 45 秒没看到过自己、又不在 `state.out` 里 → 是被自动收走的，补报名；其他 → 是房主请出去的，回首页。
- `state.out`：房主请出去的人的 id（最多 30 个），`lobby.kick` 写进去，重新进来时 `syncPlayers` 拿掉。大厅自动收人不写。
- **Do not:** 不要把「问不到」当成「没有」；不要在别的地方删 `ndg_players` 又不写 `state.out`，那个人醒来会自己跑回大厅。
- 测试：`node test/t_drop.js`、`node test/t_hall.js`。

## 🪝 勾勾乐单挑赛 / 掉线 / 省电（v0.36.0）
- **草地被盖住**：场地外面那层地（`outside`）跟草地高度只差 3，远看会抢着画。现在 `outside` 先画、`depthWrite: false`。**Do not:** 不要把 `outside` 的 `depthWrite` 打开。
- **树整片不见**：看不到的树由 `gou3Cull` 重新排，three.js 只记第一格的范围，所以树、草丛的 `frustumCulled` 一定是 `false`。**Do not:** 不要打开；改了就跑 `GPU=1 node test/cull_hook.js`（要 0 点不同）。
- **单挑赛**：`g.duel`，`g.pairs` = 这一轮的配对，`gouLanes` = 真的有打的几对（轮空不占一格），`gouFoe` 只认同一格的人；换轮的倒数用 `GOU_DU.CD`。
- **掉线**：自己手机判自己倒下，所以手机睡着的人打不死。`gouAway`：3.5 秒没声音 → 房主写 `g.chk[id]`，醒着的手机自己删掉；再 5 秒没人删 → `gouForfeit`（`g.ff`）。房主自己不见了，id 最小、还在线的人接手。**Do not:** 不要只看 presence，锁屏的手机可能还显示在线。
- 大乱斗 / 组队也一样：睡着的人这一局出局，下一局回来。
- 测试：`t_hook_duel.js`、`t_hook_away.js`、`cull_hook.js`、`perf_hook.js`。

## 🎬 勾勾乐最后一击（v0.37.0，src/g_hook_ko.js）
- 只在 `g.fk` 有东西时演；`gouDie` 存「这个人倒下」的同一次 save 里 `gouFinal` 写进去。谁赢、几分已经存好，动画不影响结果。
- 全部是「第几秒」的函数，每支手机自己演：谁走了、房主换人、锁屏都不会卡住。中途才进来 / 重新整理的人直接看成绩（`gou.saw`）。
- 成绩卡什么时候出来只看 `gou.endT`，重画用负的 animation-delay 接上。**Do not:** 不要在别的地方改 `.endcard` 的 animation，会重新淡入或太早出来。
- 演的时候借走镜头、天空颜色、背上装备的大小，`gouKoEnd` 一定要全部放回去。
- 测试：`node test/t_hook_ko.js [1-9]`；看图 `GPU=1 node test/ko_strip.js [port|land] [hook|dash] [2d] [map=forest] [vs=0,1]`。

## ❓ 测试偶尔红（v0.37.0，还没查到原因）
- `t_hook_ko.js 123` 上线前那串里红过一次：开场时有一支手机没有游戏画面（gou 是空的）。之后同样的开场重跑 40 次（其中 21 次手机放慢 5–8 倍）都没再出现。再红的话，测试现在会写出每支手机停在哪里，先看那一行。
- `t_hook_ko.js 123` 在 v0.40.0 上线前有一次：一支手机报 THREE.WebGLProgram Shader Error（1282，没有说明），检查全过。重跑两次没有再出现，原因不知道。
- `t_all.js` 的 noback（回大厅超过 0.45 秒）：旧版新版轮流量过一样快，是电脑忙；movers 两版都偶尔 2–4 秒。量法：房主按回大厅，数第二支手机几毫秒后在大厅。
- `t_movers.js quick` 的「房主走了，其他人搬完第 2 关」红过一次（v0.38.0 上线前）：时间到还剩 1 件没搬。其他每次都是 48–53 秒搬完，那一版没改搬家的代码，重跑就绿。再出现就看自动搬的人卡在哪一件。
- `t_chx.js` 的滑一下换人、`t_offline.js` 的开离线：电脑很忙时会红，重跑就绿（滑要在 0.72 秒内；离线是等重新载入）。

## 🧍 12 个角色 + 颜色（v0.38.0）
- 勾勾乐的小头像要照颜色存（`d.vk || d.id`），只看 `d.id` 的话，两个选同一个人物的人会变一样。测试：`node test/t_hook_cast.js`。
- 橙色青蛙 3D 的眼皮是绿色：v0.39.0 修好。

## 🪝 勾勾乐滑屏幕看别处（2026-12-24）
- 方向：手指往右 = 画面去看右边（推镜头，不是拖地图）。他在真手机玩过说的，不要改回来。
- 镜头分两层：`gou.base` 慢慢追着人，`gou.pan` 是手指加上去的，直接加、不追（追就会觉得延迟）。`gouLim` 管地图边，到底时把 `pan` 剪短，往回滑才不会空走。
- `app.css` 横屏有一条 `.stage>.cv~* > *{pointer-events:auto}`，会把按钮外面那个框也变成按得到，按钮之间的空位就滑不动。勾勾乐用 `.stage .gou-pad>.gou-btns` 盖回去；别的游戏有同样的按钮框也要。
- 移动和放开都在 `window` 收（`gou.pm` / `gou.pu`），画面重画时把旧的 `.gou-pad` 放回去：iPhone 的手指跟着原来那个元素走，换掉就收不到。
- 测试用两只手指：CDP 的 `touchEnd` 里写的点 = 放开的那几只，不是还按着的。

## 🤝 朋友挑战（2026-12-25，`src/chal*.js`，前缀 `ch` / `CH` / `.ch-`）：还没上线，还没用真手机试
- 开关在 `src/chal.js` 最上面的 `CH_ON`，现在全关。数据库还没有 `ch_` 的表：先给 Jia Kai 看 `docs/challenge_sql_draft.sql`，他说可以才跑。
- 改分钱规则要改两边：`src/chal_split.js` 和 SQL 的 `ch_share / ch_nets / ch_transfers`；`test/fake_chal.js` 的规则也要跟 SQL 一样。
- 数俯卧撑只认从旁边拍的。从头那边拍看不出身体平不平，所以不数，会叫人放旁边。
- 骗得过的：别人帮你做、把手机照录好的影片、慢慢骑脚车（速度跟跑步一样）、改手机程式直接送假数字（服务器只挡时间和速度不可能的）。朋友之间用没问题，要真的收钱之前要再想。
- iPhone 锁屏 GPS 就停，网页没有办法；断掉的那段不算距离。
- `?chal=try` 不用登入、不用数据库，可以拿真手机试镜头和 GPS（什么都不存）。这一页开关关着也打得开。
- 检查过 SQL 后定的规矩（SQL、`fake_chal.js`、画面三边一样）：晚上 6 点后不能「今天开始」，画面给「改成明天开始」，大家要再同意；被请出去的人不能用同一个链接回来；一次算在做完的那一天，过了半夜又迟过 10 分钟才送到就不算（手机丢掉那一次并告诉人）；同一个人同一段时间只算一次；同一个挑战里不能同名；一天最多开 20 个；`ch_people.id` 特地不连 `auth.users`。
- 别的 app 跑的，算在**送出的那一天**（半夜 12 点后才送昨天的，会算今天）。画面有写。
- 站着不动时 GPS 会原地乱漂，一步一步加会多一公里：`chal_count.js` 要最近 30 秒真的有走远才加。所以刚起跑几秒会停在 0.00，是正常的。
- **下一步要看得到（12-26）**：同意了写「加入了，等大家同意」；大家都同意，开的人在大厅（`#shCh`，拿 `CHAL.note()`）和挑战页最上面看到「大家都同意了，按开始」，`#chStart` 这时搬到最上面；链接的码错了、少了字、已经开始、被请出去，都写下一步。我开的还没开始、人停在大厅时，每 30 秒问一次服务器，不在大厅就不问。测试 `test/t_chal_next.js`。
- **深蹲、平板撑（12-25，`agent/chal-more`）：做好了，开关 `CH_ON.more` 关着，还没用真手机试。** 要开的顺序不可以换：① 先上线这一版（开关关着，旧手机才会更新到看得懂新运动的 app）② Jia Kai 说可以才跑 `docs/chal_more_draft.sql` ③ `CH_ON.more = true` 再上线。先开开关的话，按「开好」会说「选俯卧撑或跑步」。没跑 SQL 也可以用 `?chal=try` 拿真手机试数得准不准。
  - `docs/chal_fix_draft.sql` 也改 `ch_save`：两份都要跑的话先合起来，不然后跑的会盖掉先跑的。
  - 深蹲看的是大腿剩多高、屁股离地多高，不看膝盖角度（正面看不出来）。大腿比平的高 10 到 20 度以内会算，高 25 度以上大多不算。站直量一次当标准，所以开始前要站直停一下；弓步用「两边膝盖一高一低」挡掉（`SQ.EVEN`）。
  - 平板撑在做俯卧撑时也会走秒（身体一直是直的、离地），没有另外挡。平板撑会塌一点点（约 10 厘米以内）还是走秒，点会抖，再严就会一直停。
  - 规矩一样：宁可少数并且讲原因。暗的地方会漏算：`test/t_chal_more.js` 会印一张表。这些数字是算出来的骨架，不是真人。
## 🔈 iPhone 玩游戏没有声音（第二轮，2026-12-25，还没有真 iPhone 确认）
- **回报**：v0.53 / v0.54「刚刚我玩又没有声音了」，没有开麦也没有。
- **真 iPhone（12:22，v0.54.0，没开麦，静音键开着）**：按修理换了全新的 AudioContext，还是 `running · playback` 可是时间不动；动态岛一直有一个没声音的「播放」。所以换新的之前先把旧的全部停掉；换了还不动就先停一下再开（`kick()`），再不行才再换。
- **后路（`wav`，在 sfx 里）**：换了新的、停一下再开都不动 → 关掉 AudioContext，音效用 `OfflineAudioContext` 算成 WAV，放进 4 个在手指那一下解锁过的普通 `<audio>`。同一种只算一次（最多存 60 个），一秒最多放 12 个；切出去再回来会先试回原来那条。他按「没听到」也走这条，说「听到了」就记三天（`pg.sndWav`）。自己有声音的游戏照样用 `sfx.bus()`：后路时 `c` 每次都是新的 OfflineAudioContext，`c.currentTime` 一直是 0，**不要拿 `c.currentTime` 来算「隔多久」**，要用 `performance.now()`。真 iPhone 还没试过。
- **自动记录**：按修理 / 小牌子 / 答听到没听到，会存一行进 `party_feedback`（`game = '🔈 声音'`，没有名字，一次开页面最多 6 行）。
- **看旧代码证明了的**：① 没人用麦，一碰画面也会多开一个 AudioContext + 4 个接 MediaStream 的 `<audio>`，而且一直开着；② 切出去时游戏声音没有停；③ 拿到麦 / 重拿麦之后游戏音效没有马上换新的（只等下一次点画面，等手机给麦时先点了就换早了）；④ `pg.mute` 存着也没有提示；⑤ 只拖摇杆不点按时换不了新的，也没有提示。
- **照 WebKit 资料猜的**：切出去还开着的 AudioContext，回来会「running、currentTime 也在走，可是没声」，网页量不到（[276687](https://bugs.webkit.org/show_bug.cgi?id=276687)、[291892](https://bugs.webkit.org/show_bug.cgi?id=291892)）；iOS 26.0 主画面版第一次之后没声，26.2 有一个人说好了（291892）。
- **静音键**：WebKit 原始码里 `audioSession.type='playback'` 就是「播放」类，照理不被静音键关掉（[251532](https://bugs.webkit.org/show_bug.cgi?id=251532)、[237322](https://bugs.webkit.org/show_bug.cgi?id=237322)）。垫底的无声循环是多一层保险，没有证明一定要。
- **开麦**：`play-and-record` 在 WebKit 里预设走喇叭，不是听筒；可是 Web Audio 会变小声（[236219](https://bugs.webkit.org/show_bug.cgi?id=236219)、[218012](https://bugs.webkit.org/show_bug.cgi?id=218012)），音量也是另外算。开麦时音效放大 1.7 倍。**不要关 `echoCancellation`**：朋友会听到回音，而且有人回报会改去听筒（[326286](https://bugs.webkit.org/show_bug.cgi?id=326286)）。
- **现在**：iPhone 没人用麦就不碰麦那套；切出去 `suspend()`，回来第一次真的碰画面换新的；开 / 关 / 重拿麦走 `micMoved()` → `sfx.moved()`；叫不醒出 `#sndPill`；`src/snd.js` 的修理卡没听到就换后路（见上面）。
- **代价**：朋友开麦时，iPhone 要再点一下画面才听到（会出「点一下就听到」），以前可能不用。
- **Do not:** 不要在没人用麦时开第二个 AudioContext；不要在菜单另外接 `#mFixSnd`（snd.js 自己接，会放两次）；网页看不出「在走可是没声」，不要写成检查得到。
- **测试**：`test/t_sound_ios.js`（假手机，旧版 15 个红）、`test/t_sound.js`。

## 🚪 打开更快：登入页先到（2026-12-26，`src/early.js`、`src/squeeze.js`、`build.py`）
- `index.html` 还是一个文件，没有拆档案：没有「旧页面配新游戏档」、没有另外要下载的游戏档，离线照旧靠 `sw.js` 存的那一页。只是换了先后：登入页（压缩后约 22 KB）→ 联机工具 → 整份 CSS → 整个 app。
- 先到的登入页 = `src/early.js` 里面塞进**整份 `src/auth.js`**，外面放假的 `sb`、`sfx`、`home`…。所以改 `auth.js` 不用改两边；但是 `auth.js` 用到新的外面的东西时，`early.js` 上面那排假的也要加，不然会退回「打开中」（控制台有 `early` 那行，`t_open:slow` 会红）。
- `build.py` 的 `cut()` 从 `app.js`、`online.js` 剪几行（`store`、`esc`、`kbFit`…）。那几行改了开头，build 会停，照讯息改 `cut` 就好。
- 先到的页不上网：登入、返回、Google 只记住按了什么（`E.id`），`app.js` 最后一段 `EL.main({ go, hold, fill })` 接过去再按一次。他正在写的时候 app 到了，要等他按按钮才换画面（iPhone 键盘会收起来），这段时间 `ui.page = 'auth'`，不可以拿掉，不然大厅会盖上来；`go` 之前要清成 `null`，不然 `auAsk` 不做事。
- 登入页用的 CSS 是 `css_early()` 从整份 CSS 挑的，后面整份会再来一次，最后样子不变。看 class / id 有没有出现在 `auth.js` 的 `class="…"`、`id="…"`。
- 整份 CSS 在 body 里面收，收完马上搬回 `head`（`tpl.html`）。程式自己加的样式（人物头像 `chxCls`）加在 head 最后，CSS 留在 body 就会盖掉它们，房间里的人物会不见（2026-12-26 `t_chx` 抓到）。
- 注解和行首空格 build 时拿掉（压缩后省约 180 KB）。用 node 自带的解析器切，切完每个 token 对一次，不一样就停。`chx.js` 的 `// ═══ chx` 两行一定要留：它开 Worker 时靠这两行找自己的程式。没有 node 的机器不切，照样能用，只是大一点。
- 下载断掉时浏览器不会讲（Chrome 和 Safari 的引擎都一样：一直停在 loading，没有 DOMContentLoaded），所以 `early.js` 看正在收的 `<script>` 有没有变长，15 秒没变 = 断。测试用 `window.__elT` 改短。
- 测试：`t_open:slow`、`t_open:cut`、`t_open:off`；量新旧：`node test/perf_open.js 1`（1 = CPU 不放慢，`4` = 慢 4 倍，`1,webkit` = Safari 的引擎）。
- 勾勾乐测试用 `place()` 瞬间搬人：别人的手机上，跳 400 格以上直接到位，200 到 400 格会照每秒 240 格慢慢追（`GOU_EX.C`），0.6 秒追不完。出生点跟房间的随机数走，所以同一份测试有时过有时坏，看起来像新改动弄坏的。搬完要用 `seen()` 等对方真的看到人到位才出拳。真的玩没有这种跳：闪现会发 `gob`，换局两边各自摆回出生点。（2026-12-26，`test/t_hook.js` 第 9 段）

## 🧈 换页、开场不停一下（2026-12-26，`src/chx.js` 的 chx2Soon / chxImgSoon）
- 人物小图第一次画很花时间（电脑慢 4 倍时一张 100 到 400 毫秒）。现在换页、头像、房间里站着的人、领奖台都叫 Worker 画，画好才放上去。新的页面要画人：用 `chx2Soon(g, 谁, x, y, h, o, 好了叫我)`，回传 false = 还没好，好了再叫一次 `chx2` 就有。头像用 `chxImgSoon`。不要在按下去那一刻直接叫 `chx2` / `chxImg` 画没画过的人。
- 没有 Worker 的手机（旧 iPhone）会自动回到当场画，跟以前一样。
- 每格都会换动作的 2D 画面：`chx2` 加 `wk: 1`，新动作画好之前先用上一张；`wk: 2` = 一张都没有就先空着。
- 勾勾乐 `gou3Init` 后面那串 `todo` 是一次做一件（隔 40 毫秒）。`r3.wait` = 自己的人和材质还没好，先继续画 2D。**会在打的时候才第一次出现的 3D 东西（道具、钩子、最后一击）要在 `gouKoPre` 之前先做好**：它会把场景里藏着的全部先编好。加了新的东西就跑 `perf_smooth:hook_new_2`，「新程式」要是 0。
- 太卡换 2D 走 `gou2Go`：先叫 Worker 把每个人画好一张再换。
- 量：`node test/perf_smooth.js <idle|tabs|five|hook|leak>_<old|new|ab>_<次数>`。old = `index.html`（线上），new = `party.html`。`tabs` 和 `hook` 最后一次只印哪个函数慢，不算数字，所以要三次就填 4。没有显卡的机器，勾勾乐 8 秒后会自己换 2D，量 3D 要先把 `GOU.SLOW` 调大（`hook` 已经有做）。

## 🔥 发烫：整台手机用多少电（2026-12-26，`test/perf_heat.js`）
- `perf_smooth` 只看主线。**发烫要看 `perf_heat`**：它从 `/proc` 把浏览器每一条线（主线、Worker、合成、显卡程序、声音、通话、网络）用了几毫秒 CPU 全部加起来，再数画几格、叫几次显卡、送几包。只能在 Linux（GitHub）跑。
- 用法：`perf_heat:<画面+画面>_<aa|ab|new>_<几轮>`，画面和说明写在文件最上面。`aa` = 同一版量两次。放着的画面误差很小；**打的时候两次可以差一成以上（每场打得不一样），差一成以内不可以说有省。**
- 数字印在 GitHub 那一页的 notice 里（`ci_page.py` 只印红绿，看不到）。
- ⚠️ 包 WebGL 的函数来数次数的时候**不可以包到 `constructor`**：three.js 看名字认 WebGL2，包了会当成 WebGL1，每格报错，数字大 3 倍全是假的。
- ⚠️ 大厅刚进去的头一分钟，Worker 在画每个人的动作（每个人画一次）。放久了 Worker 是 0。只量头 10 秒会以为「每 4 秒动一下」很花电，其实动作早就有存、有重用。
- ⚠️ 假服务器是用 `fetch` 送的，真的是 WebSocket。所以「浏览器」「声音程序」那几格会跟着送的包数变，不要当成真手机省的。看「上网」几包就好。
- **自己跟电脑玩不送位置**（`netSolo`，`bcast`）：房间名单（presence）说只有这一页，`POS_T` 那些和 `gom` 就不送，别的照送。新游戏的「位置」类讯息记得放进 `POS_T`，没有人的时候才会省；**会影响输赢的讯息不可以放进去**。同一个人开两页（presence 里有两份）= 有人在收，照送。测试 `t_solo`。
- **勾勾乐成绩卡盖满之后**，后面的名字血条跟 3D 一起一秒画一次（`gouDraw` 头一行）。卡片收起来或转横竖会马上补画。
- 开麦最花电的是手机自己的通话（消回音、压缩、收发），不是我们的程式。直连、没人讲话的时候本来就只剩一秒 10 包（opus 的 usedtx）。

## 👆 按下去、没网、返回、淡入（2026-12-26，`test/t_flow.js`）
- **自己会更新的列表，换之前要过 `shCalm(哪一块, 怎样换)`**（`shell.js`）：手指按着的时候先记住，放开、按钮做完事才换。以前直接换 `innerHTML`，手指刚好按着的那一格会不见：滑鼠 12 次 12 次没反应；手指在 Chrome 还是有反应，可是按着的那一格每次都换掉了，iPhone 怎样要真机才知道。开始滑、放开、按超过 1.5 秒都会换。换的那一刻要再看一次「还在不在这一页」（`chSeq`）。
- **问服务器才有的那一块，等的时候要写「载入中」，问不到要写出来、给「再试」**：朋友卡的运动（`spCard`）以前两种都是空白，断网就一直空白。
- **`t_sport`「tap the friend」偶尔红，不是等不够，是测试的时钟停住**：6 笔运动同一刻，照随机号码排，朋友卡只放头 5 笔（旧版连跑 27 次红 5 次）。时钟停住的测试要看先后，就自己 `ck.t += 1000`。真的服务器照时间排，没有这件事。失败要印出画面写什么，才看得出原因。
- **登入的返回**：每走一步 `history` 多一格（`history.state.au`），`auSync` 让格数跟画面一样。离开登入一定要走 `auLeave(f)`：它先退掉多的格子才做 `f`，网址才会是原本那一格的。**Do not:** 登入画面里不要自己 `replaceState(null…)`，格数会乱。新的登入页有上一步就给 `auShow` 写 `d`（第几步）。
- **没网**：`navigator.onLine === false` 才当没网，马上讲。连着 WiFi 可是没有真的网，它还是 true，要等送出去失败才知道（写「网络不通」）。
- **别的手机改过名字 / 人物，这台打开大约 1.5 秒后会知道**：只换名字和人物（`shFace`），不要叫 `shellDraw()`，整页重画会再淡入一次。

## 🎤 三到六个人一起开麦（2026-12-26，`test/t_mic3.js`、`test/lib_mic3.js`）
- 量法：每台手机一个浏览器、一个自己的网络（`ip netns`，只能在 GitHub 跑），每个人的麦是不同音高，听的人量「真的会放出来的声音」里有没有那个音高，不看画面写什么。GitHub 上可以真的断网、真的挡住某两台的直连。
- 量到的：2、3、4、6 个人同一秒开麦，每一对都在约 1 秒内听到（先经服务器，再换直连），没有哪一对听不到。锁屏、切走、断网 5 秒和 30 秒、走了再进来、换房主、开始和结束一局都接得回来。
- **房间的线（Supabase）断一下，直连不可以跟着挂**：以前名单上一没有他，大家马上把跟他的直连挂掉，他三四秒什么都听不到。现在线一直通着的先留 12 秒，他回来还是同一页就继续用（`p2pSweep`，名单上的 `pg` = 哪一页）。线断过、重开了网页、旧版本 → 照旧马上挂掉重打：少了这一条，重开网页的人 25 秒内换不回直连（第一版 `t_mic_hear` 就是这样红的）。**Do not:** 不要在别的地方只看 `online` 就关 `p2p.conns` / `mic.out`。
- **⚠️ 直连不通的人多，可能超过服务器的上限（还没修，要先决定怎样做）**：免费版一分钟平均一秒 100 条，送一条 = 房间几个人就算几条，超过就整间房断线再接。一个人讲话经服务器 = 一秒 5 条 × 房间人数。假服务器照这个规矩（`srv.LIM.on`）跑：6 个人全部直连不通、全部一直讲 = 一秒约 210 条，每隔几秒全部人没声 3 到 10 秒，画面还写「听到」；一次一个人讲约 66 条，没有事。3 个人全部直连不通、玩勾勾乐：游戏自己就约 110 条，加上讲话约 160 条，也会一直断。真的 Supabase 有没有这样踢过，要看它的 Realtime 记录有没有 `Too many messages per second`。
- **断网约 30 秒再回来，换不回直连（2026-12-26 修，`test/t_mic_back.js`）**：旧的线会一直停在 `disconnected`，浏览器不会讲 `failed`，也不会自己好（一分钟后还是这样）。以前 `micSync` 看到「只有一个人断」就不重打；PeerJS 的 `open` 还是 true，所以资料线（`p2p.conns`）也不重打。
  - 声音：一直经服务器。**游戏的讯息更严重**：`netOut` 只看 `open`，以为直连送到了，就不经服务器送，跟他来回的位置、动作全部不见（修之前量到的，v0.83.0）。
  - 有时会好、有时不会：别人的名单上刚好有一刻没有他，`p2pSweep` 会挂掉重打；他先接回来、旧的才掉，名单上一直有他，就不会。
  - 现在：先看到「他回来了」（他送 `h` 回报、他重新放上名单、或我自己的房间线接回来 → `p2pBack` 在断着的线上记时间 `_bk`），再等 4 秒，线还是断的才重打（`p2pDead`）。线自己通了就清掉。他还切在别的 App（`au` 2）不数。
  - 换了网络地址（Wi-Fi 换流量，断得久）：旧版连重打都没有人收到，因为跟 PeerJS 服务器的那条线死了可是不会讲（没有 `disconnected`）。`p2pMine`：我自己回来 1.5 秒后还有人没有直连，就 `peer.disconnect()`，换一条新的，接好会重打。一次回来只换一次。**Do not:** 不要放到 4 秒那时才换：跟重打撞在一起，刚打出去的会丢，要多等十秒（量过，2 个人从 8 秒变 16 秒）。
  - **Do not:** 不要改成「断了几秒就重打」：他只是锁屏、切去别的 App，回来线会自己通，这样会在他不在的时候一直重打（烫）。不要只看 `open` 或 `mic.st` 当作线是好的。
  - **重打的那一通也会丢**：刚好他在换 PeerJS 的线，没有人接，以前要等下一轮（9 到 15 秒后，有时更久），所以偶尔 19 秒才换回直连。现在 4 秒没有人接就多打一次（`p2pOnce` / `p2pLost`）。他回来一次，声音和资料各只有一次（`p2p.ret`），原本下一轮的时间不变。测试 `t_mic_back:lose1`（头一通一定丢）、`lose99`（全部丢，看有没有狂打）。**Do not:** 多打的那一次不要改 `p2p.dial` / `mic.tries`，不要给它再排下一次，不然就变成一直重打。
- **直连死了，游戏讯息不见（2026-12-27 修，`test/t_link.js` 纯 node 几秒，`test/t_link_net.js` 真的 WebRTC 只在 GitHub）**：没有开麦的时候，线死了没有人触发重打，`netOut` 只看 `open`，打中、抢到、谁倒下一直丢进死线。
  - 真 WebRTC 量到的（3 个人，每 0.4 秒送一下，60 秒）：换网络断 1.5 秒而且别人在路由器后面，v0.91.0 每个方向 133 下全部不见、到最后都没接回，现在 0 下、10 秒接回；只有两台之间的直连死掉，130 下变 0 下。换网络可是大家在同一个网段：旧版也没事，Chrome 自己找得到新的路。
  - 现在：①`p2pOK`：线断了而且知道他还在（`_bk`），就同时走服务器。②`NET_KEEP` 名单里的留 8 秒，知道线断了、他回来了，经服务器再给一次（`netAgain`，`r`），带原本的号码，收过的不算两次；换了一局或一回合的不要。③`p2pHey`：线一写断就经服务器讲一声，两边都听到 = 人还在，才开始数 4 秒重打。④刚回来 20 秒内线才写断，再换一次介绍人那条线（`p2pMine`）。
  - 平常不多送：4 个人 20 秒，经服务器 0 条，直连的条数跟旧版一样。位置不补，下一个就盖过去。
  - **从断到手机写断约 5 到 7 秒，那几秒不再停住（2026-12-27，`p2pCheck` / `p2pTold` / `netSlow`）**：玩的时候他突然 0.6 秒没有声音，先经直连问一声（`pi`），他马上答（`po`）。有答就没事，所以站着不动、本来就很少送的游戏不会误会，也不用每个游戏定门槛。约 0.7 秒没有答，才经服务器讲「听不到你」（`z`）。**听到有人讲听不到我的那一台**才把自己的经服务器多送一份（`u`，照人数算间隔，位置只留最新），直连一答就停，写断了就交回 `_bk`。
  - 真 WebRTC：只有两台之间的直连死掉，位置停 6.9 秒变 1.7 秒；断 3 秒自己好，5.9 秒变 1.7 秒。没有断的时候：网络好 0 次误会、服务器 0 条；慢 300 毫秒会乱跳 0 次；每 100 包掉 8 包，4 个人 60 秒 1 次、4 条。换了网络地址的那种还是停 5 到 6 秒（以前 6.6 到 7）。
  - **Do not:** 不要改成「我听不到他，我就开始经服务器送」：他可能整个断网，8 个人会一起白送。不要把 `z` 和 `y`（我还在）合成一个，两边会一直回来回去。刚开局 3 秒、自己画面卡住、他切走了都不算没有声音。旧版手机不会答，不会被怀疑，那一对照旧停 5 秒。
  - 新游戏有「只送一次、漏了会影响输赢」的讯息：加进 `NET_KEEP`（`游戏:类型`）。**Do not:** 迟几秒到会乱的（子弹、丢出去的东西、跟时间有关的）不要放；自己会再送的不用放。`netSeen` 要记 1500 个，记太少的话，旧线自己接回来会把十几秒前的再送一次，变成算两次。
  - 旧版手机收到 `r` 当作没有（66 个游戏都试过不会出错）；旧版那一边送出来的还是会丢，要两边都更新才完全好。
- **街头格斗：上一回合的「倒下」迟到，下一回合两个人都打不到，卡住（2026-12-27 修，`test/t_link.js 街头`）**：`sfko` / `sfh` 现在带 `r`（第几回合），不同回合的不要；没有 `r` 的（旧版）照收。
- 每台手机的 CPU 照人数平平地加，不是越多越快：每多一个人多一条送、一条收。
- **音量条**：杂音在 0 和 1 格中间时，以前一直跳，静静的大厅一秒重画三十几次。现在少了一半以上，不是完全没有：跟讲话灯同一条线（0.012）才亮，静 3 秒才灭，差不到 0.08 不改。**Do not:** 不要把门槛提高，小声讲话的人会以为自己的麦坏了（试过 0.02，`t_mic_hear` 就红）。`micPaint` 每秒会写一次同样的 `--lv`，值没变不会重画，不用管。
- 代表不了：真 iPhone 的解锁、喇叭、消回音、锁屏后系统停麦、发烫；手机网络换来换去。

## 🚶 第一次用的朋友走一遍（2026-12-26，`test/t_newbie.js`）
- **单里面有字要打的，一定要跟着键盘缩**：iPhone 键盘出来不会缩画面，贴在底下的单，「存」会整颗在键盘后面。`shSheet` 和 `spSheet` 已经会缩（`html.kb` 那几行，用 `--vvt` / `--vvh`）。用 `sheetbg` 自己拼的单不会，里面有 `input` 就要加。
- **横着的时候 `auBk`（登入的返回）跟标题同一行**：标题后画，会盖住它，看得到按不到。绝对位置的按钮跟别的东西同一行就要给 `z-index`。看得到不等于按得到，测试要用真的坐标点一次。
- 名字最长 12 个字，旁边还有「你」和金额：用换行（`overflow-wrap:anywhere`），不要用「…」。「谁给谁」那一行尤其不可以切，切了不知道钱给谁；短名字加 `s` 不缩，长的才换行。
- 跑步用 GPS，不是镜头：写「不用 GPS，自己填」，不要写「没有 camera」。
- `t_newbie` 不带字 = 会挡上线的那几个；带 `login` / `hall` / `make` / `play` / `eight` / `sport` / `mid` 只拍照给人看，红字当提示（淡入淡出和背景渐层会让「看不清」那一项误报）。

- **🎤 麦的自动记录（2026-12-26）**：开着麦、房间里有别人满 60 秒，手机存一行进 `party_feedback`（`game = '🎤 麦'`，10 分钟再一行，一次开页面最多 2 行，没有名字）：最多几人、几个经服务器、听不到最久几秒、房间的线断几次。用来看真的手机有没有撞到免费版一秒 100 条。超级管理的 feedback 不显示这些。

## 👆 房间和游戏里按了没反应（2026-12-26，`test/t_tap.js`）
- **`.nohold` 加 `onclick` = 手指按不到**：`document` 的 touchstart 会挡 `.nohold`，挡了手机就不给 click。UNO 的牌、锄大地的牌、拆弹剪线、红蓝密码的词、吹牛骰子以前手指点 0 次有反应（滑鼠正常，所以没人看出来）。现在 `tapOnly` 认得只有 `onclick` 的，不挡。按着不放、要快的还是用 `onpointerdown`。测试 `t_tap:hold`。**测按钮一定要有一份用真的手指动作，`page.click` 是滑鼠。**
- **按着的时候别人动作，`render()` 不换那一格**（`rmPress`、`rmStill`，在 `render` 上面）：手指按着 `onclick` 的按钮，就等放开、按到了才画（走 `shell.js` 的 `shCalm`，最多 1.5 秒）。准备单、菜单以前滑鼠 8 次 8 次没反应。
  - **换题、换人、开始、结束不等**：`rmKeyOf` 看 `S.phase`、`gid` 和 `S.g` 第一层的数字和字，有一个变了就马上画，那一下不算。不然会把这一题的答案算去下一题。新游戏的「第几题」「轮到谁」要放在 `S.g` 第一层。
  - 拉杆（`input type=range` 有 `onchange`）只看是不是同一关，拉到一半不会被换掉（以前 17 次只有 1 次算，还会跳 `innerHTML … blur event handler` 的错）。测试 `t_tap:slide`。
  - **Do not:** 不要在游戏里自己写 `app.innerHTML = …` 绕过 `render()`，这个就管不到。
- **开麦单（`#micSh`，`mic.js`）不在 `app` / `ov` 里面，自己画**：按着的时候别人开关麦，整张换掉，手指 6 次 1 次有反应，还会按到别人那一行（要静音房主，静音了阿二）。现在 `micSheetDraw` 走 `shCalm`，`rmPress` 认得它。有人在讲话不会重画，只有谁开关麦、换路线才会。测试 `t_tap:mic`。
  - 拉音量看 `MV.pull`（按着那一条才算），放开才画。**Do not:** 不要用 `document.activeElement` 判断「正在拉」：手指拉不会选着，拉到一半就断；滑鼠拉完一直选着，单就不再更新。
- **单滑上来的 0.22 秒里不要量位置（2026-12-27）**：`t_tap` 偶尔「准备好」「换游戏」7/8，是测试量了位置、手指按下去的时候单还在动，按到旁边那颗，不是 app 漏了。测试现在等单停了才按。
- **测拉杆，手指要按在圆点上**：`input` 都有 14 的内边距，看起来像条的两头其实不是条，按在那里不会动。`t_tap:slide` 偶尔 7/8 就是这样：测试一律按最左边，圆点在 0 才刚好碰到，别的时候没有碰到；不是 app 漏了。`t_tap:slide:30+0+1` 故意关掉「按着不换」，一定要红。

## 🌙 玩一整晚会不会越来越卡（2026-12-26，`test/t_long.js`）
- 量法：同一页连续玩，每 5 局强制回收再数：JS 内存、画面元素、监听、计时器、rAF、声音引擎、WebGL、还活着的几何 / 贴图 / 画布。`t_long:play:3d:40`、`t_long:play:mix`、`t_long:stay`（同一局放着）、`t_long:away`（切出去、转横直）、`t_long:hall`（大厅放着）。
- ⚠️ 测试自己会造成假的漏：`waitForSelector` 回来的东西不 `dispose()`，旧的画面会被测试抓着，元素数一直往上。
- 量到的（GitHub，没有显卡，只能同一台前后比）：3D 游戏连玩 40 局，JS 内存 13.8 → 15.8 → 17.5 → 18.4 MB，第 20 局后就平了；计时器 11、监听 81、声音引擎 2、WebGL 1 全部没变多；每格 16.7 毫秒没变。小游戏 30 局 8.6 → 9.4 MB。大厅放 8 分钟：画面改 0 次、一分钟问服务器 1 次、内存 4.4 → 4.4 MB。
- 躲猫猫同一局里贴图和几何会慢慢多：跳出来的字（`wk.js` 的 `tc`，最多 40 张，看过到 61 就停）和远近那几级第一次看到才送进显卡，换一局就清掉。**不是漏**，不要为了这个拿掉缓存。
- **躲猫猫转横直，旧的一份会留在显卡里**（`g_hide.js` 的 `hidFarSet`，修好了）：远处的山和城市照镜头宽度重排，以前只换 `setIndex`，three.js 不会帮你还旧的，直的变横的再变直的一次多 0.1 到 0.4 MB（看地图），一直到关掉页面。**画过的几何要换 `setIndex` / `setAttribute`，先 `geometry.dispose()`。** 测试 `t_long:turn`。

## 🍎 用 Safari 的引擎测（2026-12-26）
- **怎样跑（只在 GitHub）**：`t_ios:<原本的测试>`，例如 `t_ios:t_shell`、`t_ios:t_hide:1`、`t_ios:t_all@3`、`t_ios:320x568-t_newbie:fix`（换小屏）、`t_ios:tap-t_tap:hold`（手指换成 WebKit 自己的点一下）。`test/ios.js` 在测试开始前把 chromium 换成 WebKit、把 click 换成 tap，测试本身不用改；没有走 `t_ios` 就完全不影响。
- **`(?<=…)` 和 `(?<!…)` 不可以写**：iOS 16.4 以前的 Safari 看不懂，不是那一行坏，是整份程式不跑，app 停在「打开中」。`build.py` 看到会停。
- **`color-mix()` 要 iOS 16.2**：句子里有 `var()` 的时候，写两句 `background` 当后备没有用（旧的 Safari 收下来，算的时候才变透明）。后备写在 `shell.css` 最后的 `@supports not (…)`；新的单、按钮条用 color-mix 当底色，那里要加一句。
- **`roundRect` 要 iOS 16**：`app.js` 最前面补了一个。
- 旧 iPhone 的测试：`t_ios_old:1.22.2`（Safari 15.4，测试里再拿掉 roundRect）、`t_ios_old:1.27.1`（Safari 16.0），用 Playwright 官方的旧镜像，要 docker。
- 每个游戏的画面：`t_fit_all:1of4:TURN`（跑出画面、按钮被盖住、输入格字太小；转横、切出去再回来），只印 LOOK 给人看。
- **GitHub 的 WebKit 少的东西，不是 app 坏**：没有 `new Touch`、没有倾斜感应的权限（`t_kart` 那 3 条）、没有真的麦；没有显卡，3D 开局慢（`t_all@5` 的躲猫猫 1.3 秒还没开好）。

## 👤 登入一次就好、换人、手机满了（2026-12-27，`test/t_acct.js`、`test/lib_acct.js`）
- **量法**：纯 node，几支手机跑整份 app 加**真的登入工具**（supabase-js 2.49.4，跟 app 同一个网址；电脑上可以用 `SB_JS=档案`），服务器是假的（钥匙一小时过期、旧钥匙再用会作废）。只跑一项：`node test/t_acct.js clock`。以前的登入测试用假的登入工具，这里几个问题都看不到。
- **换新钥匙时服务器回 429、500、520，登入工具会当成登入作废，当场登出**（它只认 502、503、504 是「等一下再试」）。`auFetch` 改成 503，它就留着。真的作废（400、401、403、422 而且是 JSON）照旧登出。**Do not:** 不要直接用 `fetch` 开 `createClient`。
- **几点过期照这台手机的时间算**：服务器给的 `expires_at` 是真的时间，手机快几小时就每问一次换一次钥匙，手机慢就以为还没过期、全部「服务器出错」。`auFetch` 拿掉它，登入工具会自己用 `expires_in` 算；还是被说过期就换一把、再问一次。
- **取消 Google 回来，错误写在 `?` 和 `#` 两边**。留在 `?` 的话，每次重开登入工具都当成登入失败、把存着的登入拿掉，而且不会带他去原本的房间或挑战。`auClean()` 要在 `auClient()` 之前。**Do not:** 测试只写 `#error` 会漏掉。
- **手机满了**：登入工具写不进手机就连读都不读。钥匙走自己的 `auBox`（写不进的放记忆体）。没存进手机的运动不可以写「在这台手机里，没有不见」，用 `chKeepT()`。
- **同一台手机两页**：一页登出或换了人，另一页靠 `storage` 事件重开（`auSame`）；在房间里、开着镜头就等做完。
- **登出**：人物是账号的，换一个随机的，不留给下一个人。还有没送出去的运动就先送，送不到就问一次（`AUTH.logout()` 回 `false` = 他选了不登出）。
- 停在「看条件」那页，开的人取消了：`chDetail` 的 `again()` 收到不是网络的错就讲出来。
