  // ═════════ 🪝 勾勾乐（2026-12-16 加；同天改 3D 英雄 + 道具 + 组队；再加地图草丛、按住闪现、钩子前摇、要勾的吞噬 / 净化、五局三胜）═════════
  // 俯视的大乱斗：左手摇杆走路（电脑 WASD / 方向键）。右手：
  //  · 👊 打：近身打一下（2.5 秒一次，会自己对准最近的敌人；打被勾晕的人 = 连招）
  //  · ⚡ 闪现：按住 = 方向自己转圈（可以拖），放手闪过去（10 秒一次）
  //  · 🪝 勾：按住 = 方向自己转圈（可以拖），放手后前摇 0.22 秒才射出；勾到人 = 大伤害 + 拉到你面前 + 晕。钩子在飞 / 在拉的时候可以闪，被拉的人跟着你走（闪 + 勾、勾 + 往后闪拉更远）
  //  · ✨ 净化：这一局勾到 ✨ 才有。按了解晕 / 解被拉 / 被吞出来，3 秒内挡掉一个钩子，20 秒一次
  // 上场的是玩家自己的人物（chx）；开局先选钩子装备（4 套，只差外观），再开打。3 张地图（房主选或随机）：草丛里离敌人远就看不到你（出手会现身）。
  // 地上会长道具，走过去就捡：❤️ 补血、🛡️ 护盾、👟 加速、🔄 冷却重置。地图边缘会长 😋 吞噬、✨ 净化：走过去不算，要用钩子勾到才拿得到。
  //  · 😋 吞噬：下一勾勾到人 = 把他吞进肚子 2.4 秒，一直扣血，吐出来还晕一下（一次性）
  // 房主可以选「⚔️ 纯对决」：平地、没有石头 / 草丛 / 道具，只靠走位、钩子、闪现、打。
  // 横屏（手机打横）：按钮缩小、选英雄放右边、倒数 / 比分放中间那条，不给按钮盖住；刘海用 safe-area 让开。
  // 房主可以选「⚔️ 单挑赛」（g.duel）：一个大场地用墙隔成几格，每格一对一同时打，看得到隔壁；全部打完墙沉下去，赢的人走出来再配对，剩两个就在中间打决赛（满血、三战两胜）。
  //  · g.pairs 这一轮谁对谁（只有一个人 = 轮空）、g.pw 每一格谁赢、g.fin 决赛、g.stage 第几轮、g.lost 出局顺序；不在场上的人都放在 g.dead（坐在场边看）
  //  · 每个人的身体有 b.rm（自己那格的四边）：走路、闪现、被拉、钩子都出不去；gouFoe 只认同一格的对手
  // 掉线 / 锁屏的人：4 秒没消息就问他一下（g.chk，写进房间里），再 5 秒还没回 = 弃权（g.ff）：单挑赛 / 决赛对手直接赢，大乱斗 / 组队这一局算他倒下。房主自己不见了：在线的人里 id 最小的那个来判，顺便接房主
  // 五局三胜：有人倒下，剩一个人（组队 = 剩一队）就赢这局，下一局大家满血重来；中间看比分 + 3-2-1。一局 60 秒，时间到比血。
  // 不可以延迟：自己的走路、出招、钩子、捡道具全部在自己手机算（按下去马上动），只广播结果：
  //  · 'gom' 位置（50ms 一次，排队时只留最新），别人那边插值平滑
  //  · 'gof' 我射出钩子（起点 + 方向），别人照着画同一条钩子
  //  · 'gox' 打中：出手的人那边判定 → 被打的人自己扣血 / 被拉 / 晕 / 被吞 / 护盾或净化挡；其他人照着画
  //  · 'gob' 闪现 / 倒下：别人那边直接跳过去，不会滑过去
  //  · 'goi' 我捡到道具：自己马上有效果；房主把它从地上拿掉（st.g.items），道具也是房主放的。'gok' = 早就捡走了，房间资料里还在（房主没听到），再讲一次
  //  · 'goc' 我按了净化：别人那边马上停止拉我
  // 电脑由房主算；别人打中电脑也是送 'gox'，房主那边扣。画面：three.js（用镜头大逃杀的 cmLoad3()）画 3D，载不到 / 太卡就画 2D。
  const GOU = { W: 1400, H: 1100, R: 24, SPD: 270, AIM_SPD: 0.7, HP: 100, WIN: 3, R_TIME: 60, CD1: 3.2, CDN: 4.4, PICK_T: 45,
    P_CD: 2.5, P_RANGE: 82, P_DMG: 10, P_COMBO: 14, P_ARC: 1.4, P_KB: 46, P_LUNGE: 22, // 👊 打（1 技能）：有冷却；打被勾晕的人 +14（连招）
    F_CD: 10, F_DIST: 200, // ⚡ 闪现：按住瞄、放手闪
    H_CD: 3.5, H_SPD: 1100, H_BACK: 1500, H_RANGE: 540, H_DMG: 35, H_STUN: 1.2, H_SPIN: 4.2, H_HIT: 22, H_WIND: 0.22, // 🪝 勾（H_SPIN 弧度 / 秒 ≈ 1.5 秒转一圈；H_WIND 放手到射出的前摇）
    IT_FIRST: 4, IT_EVERY: 7, IT_MAX: 3, IT_R: 26, HEAL: 35, SHIELD: 40, SHIELD_T: 8, SPD_T: 5, SPD_K: 1.45, // 走过去捡的道具
    EG_FIRST: 6, EG_EVERY: 9, EG_MAX: 2, EAT_T: 2.4, EAT_DMG: 8, EAT_TICK: 0.4, CL_T: 3, CL_CD: 20, // 要勾的道具：😋 吞噬（吞 2.4 秒，每 0.4 秒 -8）、✨ 净化
    SEE: 110, REV: 1, // 草丛：敌人离你 110 以内才看得到；出手后现身 1 秒
    INV: 1.2, ASK: 3.5, GONE: 8.5, SEND: 50, SLOW: 0.055, BOT_SPD: 0.78, STOP_P: 0.06, STOP_H: 0.09 }; // STOP：打中那一下画面停一下，才有「打到」的感觉
  // 地图：石头挡人、挡钩子；草丛可以躲
  const GOU_MAPS = {
    plaza: { n: '草地广场', e: '🌳', rocks: [[400, 330, 56], [1000, 330, 56], [700, 550, 74], [400, 770, 56], [1000, 770, 56]], bush: [[250, 550, 62], [1150, 550, 62], [700, 250, 56], [700, 850, 56]], th: { s: ['#4f9d4a', '#5aa953'], path: '#c9a774', plaza: '#b8b0a0', rock: 0x8a94a3, out: 0x1c3a26 } },
    forest: { n: '草丛森林', e: '🌿', rocks: [[480, 420, 46], [920, 420, 46], [480, 680, 46], [920, 680, 46], [700, 550, 40]], bush: [[330, 300, 72], [1070, 300, 72], [330, 800, 72], [1070, 800, 72], [700, 330, 64], [700, 770, 64], [560, 550, 56], [840, 550, 56]], th: { s: ['#3b8040', '#44894a'], path: '#a8875a', plaza: '#8d9a6e', rock: 0x7d8a72, out: 0x163020, wall: [0x6f7a66, 0x93a089] } },
    canyon: { n: '石头峡谷', e: '🏜️', rocks: [[380, 380, 48], [470, 380, 48], [560, 380, 48], [840, 380, 48], [930, 380, 48], [1020, 380, 48], [380, 720, 48], [470, 720, 48], [560, 720, 48], [840, 720, 48], [930, 720, 48], [1020, 720, 48], [700, 550, 50]], bush: [[700, 230, 60], [700, 870, 60], [250, 550, 64], [1150, 550, 64], [700, 380, 46], [700, 720, 46]], th: { s: ['#c98f55', '#d19a60'], path: '#e6c38f', plaza: '#b98a63', rock: 0xa0715a, out: 0x3a2a1c, wall: [0xa0715a, 0xcfa07c] } },
    my: { n: '老街 Kampung', e: '🏮', my: 1, rocks: [[700, 550, 64], [420, 330, 50], [980, 330, 50], [420, 770, 50], [980, 770, 50], [700, 325, 28], [700, 775, 28]], bush: [[540, 190, 56], [860, 190, 56], [540, 910, 56], [860, 910, 56], [215, 370, 56], [215, 730, 56], [1185, 370, 56], [1185, 730, 56]], th: { s: ['#6da552', '#76ae58'], path: '#c39a66', plaza: '#efe2c6', rock: 0x8a94a3, out: 0x6f9a55, wall: [0x4a4556, 0xf6f1e6] }, gap: 96 }, // 🇲🇾 布景、地板、彩蛋都在 src/my.js
  };
  GOU_MAPS.flat = { n: '平地对决', e: '⚔️', rocks: [], bush: [], th: GOU_MAPS.plaza.th }; // ⚔️ 纯对决用：什么都没有
  GOU_MAPS.klcc = { n: '吉隆坡 KLCC', e: '🇲🇾', my: 2, kl: 1, rocks: GOU_MAPS.my.rocks, bush: GOU_MAPS.my.bush, th: { s: ['#4c8e56', '#55985c'], path: '#b55f4a', plaza: '#a39db0', rock: 0x8a94a3, out: 0x3e7a5c, wall: [0x3a4468, 0xf4efe4] }, gap: 110 }; // 🇲🇾 马来西亚地图 = KLCC（2026-12-25）；布景、地板、彩蛋都在 src/my.js 的 gouKl*；会挡的东西和草丛的位置跟老街一样
  const GOU_MK = ['plaza', 'forest', 'canyon', 'klcc', 'my']; // 可以选 / 随机的地图（平地只给纯对决）
  const GOU_SKIN = {}; // ⚔️ 单挑赛：场地照样是平的（没有石头 / 草丛 / 道具），只借地图的样子（g.skin）：地板、场外的布景、颜色
  // 新地图不用为单挑赛多写东西：放进 GOU_MAPS + GOU_MK 就会出现在选单里。只要它的布景在 rocks / bush 是空的时候也画得出来；想要的话写 th.wall = [隔墙颜色, 墙顶颜色]、gap = 上面中间空地的一半宽（场边看的人站那里）
  const gouMapOf = g => (g.map === 'flat' && g.skin && g.skin !== 'flat' && GOU_MAPS[g.skin] ? GOU_SKIN[g.skin] || (GOU_SKIN[g.skin] = { ...GOU_MAPS[g.skin], rocks: [], bush: [], bare: 1 }) : GOU_MAPS[g.map] || GOU_MAPS.plaza);
  // ⚔️ 单挑赛：几对就隔几格
  const GOU_DU = { WIN: 2, CD: 6.4, WALK: 3, PICK_T: 60, T: 14 }; // 决赛三战两胜；换轮倒数（走出来要 3 秒）；墙一半厚
  function gouLayout(n) {
    const W = GOU.W, H = GOU.H, T = GOU_DU.T, x3 = [0, W / 3, W * 2 / 3, W];
    if (n <= 1) return { rooms: [[0, 0, W, H]], walls: [] };
    if (n === 2) return { rooms: [[0, 0, W / 2 - T, H], [W / 2 + T, 0, W, H]], walls: [[W / 2 - T, 0, W / 2 + T, H]] };
    if (n === 3) return { rooms: [0, 1, 2].map(i => [x3[i] + (i ? T : 0), 0, x3[i + 1] - (i < 2 ? T : 0), H]), walls: [1, 2].map(i => [x3[i] - T, 0, x3[i] + T, H]) };
    return { rooms: [[0, 0, W / 2 - T, H / 2 - T], [W / 2 + T, 0, W, H / 2 - T], [0, H / 2 + T, W / 2 - T, H], [W / 2 + T, H / 2 + T, W, H]], walls: [[W / 2 - T, 0, W / 2 + T, H], [0, H / 2 - T, W / 2 - T, H / 2 + T], [W / 2 + T, H / 2 - T, W, H / 2 + T]] };
  }
  const gouLanes = g => (g.duel && !g.fin ? g.pairs.filter(p => p.length > 1) : g.duel ? g.pairs : []); // 小组赛单数：有一格三个人； 真的有打的那几对（轮空不占一格）
  const gouPk = g => (g.pairs || []).map(p => p.join('|')).join(',');
  const gouLane = (g, id) => gouLanes(g).findIndex(p => p.includes(id));
  const gouRoom = (g, id) => { if (!g.duel) return null; const i = gouLane(g, id); return i < 0 ? null : gouLayout(gouLanes(g).length).rooms[i]; };
  const gouOpp = (g, id) => { const i = gouLane(g, id); return i < 0 ? null : gouLanes(g)[i].find(o => o !== id); }; // 我这格的对手
  const gouOpps = (g, id) => { const i = gouLane(g, id); return i < 0 ? [] : gouLanes(g)[i].filter(o => o !== id); }; // 我这格的全部对手（小组赛可能两个）
  const gouByes = g => (g.duel ? g.pairs.filter(p => p.length === 1).map(p => p[0]) : []);
  const gouLaneOver = (g, id) => { const i = gouLane(g, id); return !!(g.duel && !g.fin && i >= 0 && (g.pw || {})[gouLanes(g)[i].join('|')]); }; // 我这格打完了、在等隔壁
  const gouWinN = g => (g.duel ? GOU_DU.WIN : GOU.WIN);
  function gouPair(ids, had) { // 配对：单数就有一个人轮空（没轮空过的先）
    const a = ids.slice(), out = []; let bye = null;
    if (a.length % 2) { let i = a.length - 1; while (i > 0 && had.includes(a[i])) i--; if (had.includes(a[i])) i = a.length - 1; bye = a.splice(i, 1)[0]; }
    for (let i = 0; i < a.length; i += 2) out.push([a[i], a[i + 1]]); if (bye != null) out.push([bye]); return out;
  }
  function gouStage(g, ids) { // 开一轮：剩两个 = 决赛
    g.fin = ids.length === 2 ? 1 : 0; g.pw = {}; g.pairs = g.fin ? [ids.slice()] : gouPair(ids, g.had || []); g.had = [...(g.had || []), ...gouByes(g)]; g.wins = {}; g.lv = ids.length; if (g.ff) ids.forEach(id => delete g.ff[id]);
    const on = gouLanes(g).flat(); g.dead = {}; g.ids.forEach(id => { if (!on.includes(id)) g.dead[id] = 1; });
  }
  function gouDuelStep(st, force, hp) { // 淘汰轮：看每一格打完没；全部打完 → 赢的（加轮空的）进下一轮
    const g = st.g, L = gouLanes(g);
    for (const p of L) {
      const k = p.join('|'); if (g.pw[k]) continue; const live = p.filter(id => gouIn(g, id)); let w = live.length === 1 ? live[0] : live.length === 0 ? p[0] : null;
      if (!w && force) { const h = id => ((hp || {})[id] != null ? hp[id] : GOU.HP), d = h(p[0]) - h(p[1]); w = d > 0 ? p[0] : d < 0 ? p[1] : p[Math.floor(Math.random() * 2)]; } // 时间到比血；一样多就抽签
      if (w) { g.pw[k] = w; const l = p.find(id => id !== w); g.dead[l] = 1; g.lost = [...(g.lost || []), l]; g.wl = { ...(g.wl || {}), [l]: g.stage }; }
    }
    if (L.some(p => !g.pw[p.join('|')])) return;
    g.prev = L.map(p => g.pw[p.join('|')]); gouStage(g, [...g.prev, ...gouByes(g)]); g.stage++; g.stR = 1; g.rw = null; g.round++; g.items = [];
  }
  // ── 🏆 单挑赛的「小组赛」（g.lg，2027-01-02）：同组每个人都对过一次 → 四强（一局）→ 决赛（三战两胜）。没有 g.lg = 直接淘汰，照旧 ──
  // 2027-01-02 他说：「一样是一起打 不要等来等去，就是那个 4 宫格」→ 没有人轮空：单数就有一格三个人一起打，5 个人 3 轮就全部对过
  // g.lg = { v, gr: [[g.ids 的第几个, …], …] 分组, st: 'g' 小组 | 's' 四强 | 'f' 决赛, r: 小组第几轮（0 开始）, n: 小组几轮, q: 每组前几名出线, sd: 出线的人（第几个）, rs: [{ s: 哪个阶段, o: [第一名, …, 最后], z: [掉线的人 = 0 分], h: 净血 }, …], sp: 四强两对 [[a, b], [c, d]], sw: { 第几个: 四强赢几局 }, sn: 四强第几局 }；g.po = 这一轮每格倒下的次序
  // 分数：第一名 3、三个人那格第二名 2、最后 1、掉线 0（两个人那格和三个人那格平均一样多，才公平）
  // 3–4 人：前 2 直接决赛；5–6 人：前 4 进四强（1 对 4、2 对 3）；7–8 人：两组，每组前 2（A1 对 B2、B1 对 A2）
  // 掉线只输那一场（0 分），下一轮回来照打。旧版的网页看不懂，所以有人是旧版就自动用直接淘汰（golOld）
  const GOL = { V: 5, CD: 6, CDS: 7.5, OFF: 2, WO: 50, RT: 2 / 3 }; // V：网页要多新（名单的 gv）；CD / CDS：小组 / 四强前面停几秒；OFF：开打前几秒收起榜；WO：对手掉线赢的净血；RT：小组、四强一局的时间 = 60 秒 × 这个
  const gouRT = G => (G.lg && !G.fin ? GOU.R_TIME * GOL.RT : GOU.R_TIME); // 这一局最多几秒
  const golSup = G => !!(G && G.sup && !G.sup.go && typeof gouSupOn === 'function' && gouSupOn(G)); // 决赛前在选支持谁（g_hook_sup.js）：还不可以开打
  const golOld = L => (typeof awGv === 'undefined' ? [] : L.filter(p => !isBot(p.id) && p.id !== me.id && awLive(p.id) && !(awGv[p.id] >= GOL.V))); // 谁的网页是旧版
  function golSched(n, old) { // 回 [[[a, b], [c, d, e]], …]：每个人跟全部人都对过。双数 = 一对一循环；3 / 5 个人 = 没有人轮空，有一格三个人。old：上一版开到一半的局照旧
    if (!old && n === 3) return [[[0, 1, 2]], [[1, 2, 0]], [[2, 0, 1]]]; if (!old && n === 5) return [[[0, 1], [2, 3, 4]], [[2, 0], [3, 4, 1]], [[1, 2], [4, 0, 3]]];
    const m = n + (n % 2), a = Array.from({ length: m }, (_, i) => i), out = [];
    for (let r = 0; r < m - 1; r++) { const R = []; let by = -1; for (let i = 0; i < m / 2; i++) { const x = a[i], y = a[m - 1 - i]; if (x >= n) by = y; else if (y >= n) by = x; else R.push(r % 2 ? [y, x] : [x, y]); } if (by >= 0) R.push([by]); out.push(R); a.splice(1, 0, a.pop()); } return out;
  }
  const golPairs = (g, r) => g.lg.gr.flatMap(G => (golSched(G.length, g.lg.v === 1)[r] || G.map((_, i) => [i])).map(p => p.map(i => g.ids[G[i]])));
  function golPut(g, st, pairs) { // 摆好一轮
    g.lg.st = st; g.fin = st === 'f' ? 1 : 0; g.pw = {}; g.po = {}; g.pairs = pairs; g.wins = {}; g.rw = null; g.lv = pairs.flat().length; if (g.ff) pairs.flat().forEach(id => delete g.ff[id]);
    const on = gouLanes(g).flat(); g.dead = {}; g.ids.forEach(id => { if (!on.includes(id)) g.dead[id] = 1; });
  }
  function golStart(g, k) { const n = k.length, a = Math.ceil(n / 2), gr = n > 6 ? [k.slice(0, a), k.slice(a)] : [k]; g.lg = { v: 2, gr, st: 'g', r: 0, n: golSched(gr[0].length).length, q: n > 4 && n < 7 ? 4 : 2, rs: [] }; golPut(g, 'g', golPairs(g, 0)); } // k = 抽签后的次序
  const golRs = L => L.rs || (L.ms || []).map(([a, b, w, h, f, st]) => ({ s: st, o: w === 1 ? [b, a] : [a, b], z: w < 0 ? [a, b] : f ? [w ? a : b] : [], h })); // 上一版的记录也看得懂
  const golPt = (q, k) => { const j = q.o.indexOf(k); return j < 0 || q.z.includes(k) ? 0 : !j ? 3 : q.o.length > 2 && j === 1 ? 2 : 1; }; // 这一场拿几分
  function golTab(g, gi) { // 积分表：几分 → 几次第一 → 净血 → 抽签排前面的
    const T = g.lg.gr[gi].map((k, i) => ({ k, i, id: g.ids[k], n: 0, p: 0, w: 0, d: 0, f: [] })), by = {}; T.forEach(r => (by[r.k] = r));
    for (const q of golRs(g.lg)) if (q.s === 'g') q.o.forEach((k, j) => { const r = by[k]; if (!r) return; const v = golPt(q, k); r.n++; r.p += v; if (v > 2) r.w++; r.d += v > 2 ? q.h : j === q.o.length - 1 && j ? -q.h : 0; r.f.push(v); });
    return T.sort((x, y) => y.p - x.p || y.w - x.w || y.d - x.d || x.i - y.i);
  }
  function golFate(g, T) { // 每个人：1 稳进、-1 没机会、0 还没定（只看分数，不猜净血）
    const q = g.lg.q, mx = r => r.p + 3 * (g.lg.n - r.n); return T.map(r => (T.filter(x => x !== r && mx(x) >= r.p).length < q ? 1 : T.filter(x => x.p > mx(r)).length >= q ? -1 : 0));
  }
  const golHas = (g, id, st) => golRs(g.lg).some(q => q.s === st && q.o.includes(g.ids.indexOf(id)));
  const golSeed = (g, id) => { for (let i = 0; i < g.lg.gr.length; i++) { const k = golTab(g, i).findIndex(r => r.id === id); if (k >= 0) return [i, k]; } return [0, 0]; }; // 小组第几
  const golGN = (g, i) => (g.lg.gr.length > 1 ? 'AB'[i] + ' 组' : '小组');
  function golStep(st, force, hp) { // 小组 / 四强：看每一格打完没；全部打完 → 下一轮 / 四强 / 决赛
    const g = st.g, L = g.lg, P = gouLanes(g), ix = id => g.ids.indexOf(id), ff = id => (g.ff || {})[id] === g.round, hv = id => { const b = hp && hp[id] != null ? hp[id] : gou && (gouOf(id) || {}).hp; return Math.max(0, b == null ? GOU.HP : b); };
    L.rs = golRs(L); g.po = g.po || {};
    for (const p of P) { const k = p.join('|'); if (g.pw[k]) continue; const live = p.filter(id => gouIn(g, id)), O = g.po[k] || (g.po[k] = []); p.forEach(id => { if (!live.includes(id) && !O.includes(id)) O.push(id); }); // O = 倒下的次序
      if (live.length > 1 && !force) continue; const H = live.map(id => [id, hv(id), Math.random()]).sort((a, b) => a[1] - b[1] || a[2] - b[2]); H.forEach(q => O.push(q[0])); // 时间到比血；一样多就抽签
      const none = p.every(ff), o = none ? p.slice() : O.slice().reverse().sort((a, b) => (ff(a) ? 1 : 0) - (ff(b) ? 1 : 0)), w = none && L.st !== 's' ? null : o[0]; // 全部都不在：小组赛都 0 分，四强让小组排前面的过
      const d = none ? 0 : H.length > 1 ? H[H.length - 1][1] - H[0][1] : o.slice(1).every(ff) ? GOL.WO : hv(w);
      g.pw[k] = w || '-'; L.rs.push({ s: L.st, o: o.map(ix), z: o.filter(ff).map(ix), h: Math.round(d) }); p.forEach(id => { if (id !== w) g.dead[id] = 1; }); }
    if (P.some(p => !g.pw[p.join('|')])) return;
    g.stage++; g.stR = 1; g.round++; g.items = []; const win = P.map(p => g.pw[p.join('|')]);
    if (L.st === 's') { // 四强也是三战两胜，两边一起打；一边先打完，另一边继续
      L.sp = L.sp || P.map(p => p.map(ix)); L.sw = L.sw || {}; win.forEach(w => (L.sw[ix(w)] = (L.sw[ix(w)] || 0) + 1)); const W = L.sp.map(p => p.find(k => L.sw[k] >= 2)), go = L.sp.filter((_, i) => W[i] == null);
      if (go.length) { L.sn = (L.sn || 1) + 1; golPut(g, 's', go.map(p => p.map(k => g.ids[k]))); return; }
      const out = L.sp.map((p, i) => g.ids[p.find(k => k !== W[i])]).sort((a, b) => L.sd.indexOf(ix(b)) - L.sd.indexOf(ix(a))); g.lost = [...(g.lost || []), ...out]; golFinal(st, W.map(k => g.ids[k])); return; }
    if (L.r + 1 < L.n) { L.r++; golPut(g, 'g', golPairs(g, L.r)); return; }
    const T = L.gr.map((_, i) => golTab(g, i)), q = T.map(x => x.slice(0, L.q)), rest = T.flatMap(x => x.slice(L.q)).sort((a, b) => b.p / b.n - a.p / a.n || b.d - a.d); g.lost = rest.map(r => r.id).reverse();
    const s = T.length > 1 ? [q[0][0], q[1][0], q[0][1], q[1][1]] : q[0]; L.sd = s.map(r => r.k); const I = s.map(r => r.id);
    if (I.length < 4) golFinal(st, I); else { L.sp = [[L.sd[0], L.sd[3]], [L.sd[1], L.sd[2]]]; L.sw = {}; L.sn = 1; golPut(g, 's', L.sp.map(p => p.map(k => g.ids[k]))); } // 第 1 对第 4、第 2 对第 3
  }
  function golFinal(st, two) { golPut(st.g, 'f', [two]); delete st.g.sup; delete st.g.cheer; if (typeof gouSupOpen === 'function') gouSupOpen(st); } // 决赛：先让其他人选支持谁
  // 画面：换轮的时候出积分榜 / 四强名单（DOM，状态变了才重画；几秒出几秒收在 golTick）
  const golNm = (V, id, n) => esc(id === V.you ? '我' : gouCut(pname(id), n || 5));
  const golSw = (g, id) => (g.lg.sw || {})[g.ids.indexOf(id)] || 0; // 四强赢了几局
  function golMine(V, g) { // 下一轮我怎样
    if (!g.ids.includes(V.you)) return '👀 你在看比赛'; const o = gouOpps(g, V.you); if (o.length) return `下一场 <b>你 ⚔️ ${o.map(k => golNm(V, k, o.length > 1 ? 4 : 6)).join(' ⚔️ ')}</b>`; if (g.lg.st === 'g') return '⏳ 等下一轮'; if (golSw(g, V.you) > 1) return '🎉 你进决赛了！等另一边打完'; if (golHas(g, V.you, 's')) return '你是四强，决赛可以选人支持'; const [i, k] = golSeed(g, V.you); return `你是${golGN(g, i)}第 ${k + 1}，这次到这里。决赛可以选人支持`;
  }
  function golCard(V, g) {
    const L = g.lg, two = L.gr.length > 1, semi = L.st === 's', av = id => avatar(id, 'sm'), rec = id => { const [i, k] = golSeed(g, id), r = golTab(g, i)[k]; return `${golGN(g, i)}第 ${k + 1} · ${r.p} 分`; }, mine = `<div class="gol-me">${golMine(V, g)}</div>`;
    if (semi) { const out = (g.lost || []).slice().reverse(); return `<div class="gol semi" id="golB"><div class="gol-in"><h3>🔥 ${L.sn > 1 ? `四强 <small>第 ${L.sn} 局</small>` : '四强名单'}</h3><div class="gol-sf">${(L.sp ? L.sp.map(p => p.map(k => g.ids[k])) : g.pairs).map((p, i) => `<div class="gol-m ${p.includes(V.you) ? 'me' : ''}"><small>${L.sn > 1 ? p.map(id => golSw(g, id)).join(' : ') + (p.some(id => golSw(g, id) > 1) ? ' ✅' : '') : '四强 ' + (i + 1)}</small>${p.map(id => `<div class="gol-p">${av(id)}<span><b>${golNm(V, id, 6)}</b><small>${rec(id)}</small></span></div>`).join('<i>VS</i>')}</div>`).join('')}</div>${out.length ? `<div class="gol-o">${out.map((id, i) => `<span class="${id === V.you ? 'me' : ''}">第 ${5 + i} ${av(id)}${golNm(V, id)}</span>`).join('')}</div>` : ''}${mine}<p class="gol-r">三战两胜，两边一起打，赢了进决赛</p></div></div>`; }
    const tab = (_, gi) => { const T = golTab(g, gi), F = golFate(g, T); return `<div class="gol-t">${two ? `<h4>${'AB'[gi]} 组</h4>` : ''}<div class="gol-h"><i>#</i><span>名字</span><em>战绩</em><em>分</em><em>净血</em></div>${T.map((r, i) => `<div class="gol-l ${i < L.q ? 'in' : ''} ${r.id === V.you ? 'me' : ''} ${i === L.q - 1 && i < T.length - 1 ? 'cut' : ''}"><i>${i + 1}</i>${av(r.id)}<span><b>${golNm(V, r.id)}</b>${F[i] > 0 ? '<u class="y">稳进</u>' : F[i] < 0 ? '<u class="n">没机会</u>' : ''}</span><em class="f">${r.f.map(x => `<s class="${x > 2 ? 'w' : x > 1 ? 'm' : ''}"></s>`).join('')}</em><em><b>${r.p}</b></em><em>${r.d > 0 ? '+' : ''}${r.d}</em></div>`).join('')}</div>`; };
    return `<div class="gol ${two ? 'two' : ''}" id="golB"><div class="gol-in"><h3>🏆 小组赛 <small>打完 ${L.r}/${L.n} 轮</small></h3><div class="gol-ts">${L.gr.map(tab).join('')}</div><div class="gol-sd"><p class="gol-q">${two ? '每组前 2 名进四强' : L.q === 4 ? '前 4 名进四强' : '前 2 名进决赛'}</p>${mine}<div class="gol-nx">${g.pairs.map(p => `<span class="${p.includes(V.you) ? 'me' : ''}">${p.length > 1 ? p.map(id => golNm(V, id, 4)).join(' ⚔ ') : golNm(V, p[0], 4) + ' 轮空'}</span>`).join('')}</div><p class="gol-r">第一名 3 分${g.lg.gr.some(q => q.length % 2) ? '，三个人那格第二名 2 分' : ''}，最后 1 分。分一样就比净血</p></div></div></div>`;
  }
  let golSt = 0; function golCss() { // 小组赛的样子：第一次看到勾勾乐画面才放进网页（一开 app 不用先读）
    if (golSt) return; golSt = 1; const s = document.createElement('style'); s.textContent = `
.gol{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left));background:rgba(8,14,36,.72);color:#fff;opacity:0;visibility:hidden;transition:opacity .22s,visibility .22s;pointer-events:none}
.gol.on{opacity:1;visibility:visible}
.gol-in{width:100%;max-width:430px;max-height:100%;overflow:hidden;box-sizing:border-box;padding:14px 12px 12px;border-radius:20px;background:linear-gradient(180deg,#22336f,#131d45);box-shadow:0 0 0 2px rgba(255,207,61,.55),0 18px 50px rgba(0,0,0,.6);transform:translateY(14px) scale(.97);transition:transform .22s}
.gol.on .gol-in{transform:none}
.gol h3{margin:0 0 8px;font-size:22px;text-align:center;color:#ffd43b}
.gol h3 small{margin-left:6px;font-size:13px;font-weight:800;color:#dbe4ff}
.gol h4{margin:0 0 2px;font-size:13px;color:#ffe8a3}
.gol-ts{display:grid;gap:8px}
.gol-h,.gol-l{display:flex;align-items:center;gap:7px;padding:0 8px}
.gol-h{font-size:11px;color:#a9b7e6;padding-bottom:3px}
.gol-h i,.gol-l i{flex:none;width:18px;font-style:normal;text-align:center}
.gol-h span{flex:1}
.gol-h em,.gol-l em{flex:none;width:40px;font-style:normal;text-align:right;font-variant-numeric:tabular-nums}
.gol-h em:nth-of-type(2),.gol-l em:nth-of-type(2){width:20px;text-align:center}
.gol-h em:first-of-type,.gol-l em.f{width:62px;text-align:left}
.gol-l{height:42px;margin-top:3px;border-radius:12px;background:rgba(255,255,255,.06);font-size:13px}
.gol-l i{font-weight:900;color:#a9b7e6}
.gol-l.in{background:rgba(64,192,87,.17)}.gol-l.in i{color:#8ce99a}
.gol-l.me{box-shadow:inset 0 0 0 2px #ffcf3d}
.gol-l.cut{position:relative;margin-bottom:11px}
.gol-l.cut::after{content:'';position:absolute;left:4px;right:4px;bottom:-7px;border-top:2px dashed rgba(255,207,61,.6)}
.gol-l>span:not(.av){flex:1;min-width:0;display:flex;align-items:center;gap:5px;white-space:nowrap;overflow:hidden}
.gol-l>span:not(.av) b{font-size:15px;overflow:hidden;text-overflow:ellipsis}
.gol-l u{flex:none;padding:1px 6px;border-radius:99px;text-decoration:none;font-size:10px;font-weight:900}
.gol-l u.y{background:#40c057;color:#062b10}.gol-l u.n{background:rgba(255,255,255,.14);color:#cbd5e1}
.gol-l em b{font-size:18px;color:#ffd43b}
.gol-l .f{display:flex;gap:3px}
.gol-l s{width:9px;height:9px;border-radius:50%;background:#e03131}.gol-l s.w{background:#51cf66}.gol-l s.m{background:#ffcf3d}
.gol-q{margin:8px 0 0;text-align:center;font-size:12px;font-weight:800;color:#8ce99a}
.gol-me{margin-top:8px;padding:9px 8px;border-radius:14px;background:#ffcf3d;color:#1d1405;text-align:center;font-size:15px;font-weight:800}
.gol-me b{font-size:18px}
.gol-nx{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;margin-top:8px}
.gol-nx span,.gol-o span{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:99px;background:rgba(255,255,255,.12);font-size:12px;font-weight:800}
.gol-nx .me,.gol-o .me{box-shadow:0 0 0 1.5px #ffcf3d}
.gol-r{margin:8px 0 0;text-align:center;font-size:11px;color:#a9b7e6}
.gol-sf{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gol-m{padding:8px;border-radius:16px;background:rgba(255,255,255,.08);text-align:center}
.gol-m.me{box-shadow:inset 0 0 0 2px #ffcf3d}
.gol-m>small{font-size:11px;font-weight:900;color:#ffb56b}
.gol-m>i{display:block;font:900 15px/1 sans-serif;color:#ff6b6b}
.gol-p{display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 0}
.gol-p .av{--s:54px;width:54px;height:54px}
.gol-p b{display:block;font-size:16px}.gol-p small{font-size:11px;color:#c3cdf0}
.gol-o{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;margin-top:9px}
.gol-pk{padding:6px 11px}
.gol-4{font-size:11px;font-weight:900;white-space:nowrap;color:#ffb56b}
.gol.two .gol-l{height:33px}
@media (max-height:620px){.gol-in{padding:9px 10px}.gol h3{margin-bottom:5px;font-size:19px}.gol-l{height:35px}.gol.two .gol-l{height:26px;margin-top:2px}.gol-me{margin-top:6px;padding:6px}.gol-nx,.gol-r,.gol-q{margin-top:5px}.gol.two .gol-nx{display:none}}
@media (max-width:350px){.gol-h em:first-of-type,.gol-l em.f{display:none}.gol-l>span:not(.av) b{font-size:14px}}
@media (orientation:landscape) and (max-width:760px){.gol.two .gol-h em:first-of-type,.gol.two .gol-l em.f{display:none}}
@media (orientation:landscape) and (max-height:560px){
.gol-in{max-width:700px;display:grid;grid-template-columns:1.5fr 1fr;column-gap:12px;align-items:center;padding:8px 12px}
.gol.two .gol-in{grid-template-columns:1fr}.gol.two .gol-h{display:none}.gol.two .gol-sd .gol-r{margin-top:3px}.gol.two .gol-ts{grid-template-columns:1fr 1fr}.gol.two .gol-l{height:34px}
.gol h3{grid-column:1/-1;margin-bottom:4px;font-size:18px}
.gol-l{height:36px}
.gol.semi .gol-in{display:block;max-width:600px}
.gol-m{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;column-gap:4px;padding:6px 8px}.gol-m>small{grid-column:1/-1}
.gol-p .av{--s:46px;width:46px;height:46px}
}
`; document.head.appendChild(s); }
  const golShow = G => !!(G && G.lg && G.ph === 'play' && G.stR && !G.fin);
  function golTick(G, el) { const e = document.getElementById('golB'); if (!e) return; const on = golShow(G) && el > 0.9 - gouCD(G) && el < -GOL.OFF; if (on !== e.classList.contains('on')) e.classList.toggle('on', on); }
  const golOutS = G => (G.lg.st === 'g' ? (gouLane(G, me.id) >= 0 && !gouLaneOver(G, me.id) ? '你倒下了，看他们两个打' : '这场输了，下一轮再来') : G.lg.st === 's' && golSw(G, me.id) > 1 ? '🎉 你进决赛了，看另一边打' : gouLane(G, me.id) >= 0 && !G.fin ? '这局输了，看隔壁打完' : golHas(G, me.id, 's') ? '👀 你是四强，看决赛' : '👀 看他们打'); // 不在场上的人看到的那一句
  const golSub = (g, id) => { const [i, k] = golSeed(g, id), r = golTab(g, i)[k]; return `${golGN(g, i)}第 ${k + 1}，${r.p} 分 · ${g.pairs[0].includes(id) ? `${(g.ff || {})[id] ? '决赛掉线' : `决赛赢 ${(g.wins || {})[id] || 0} 局`} · ` : golHas(g, id, 's') ? '四强 · ' : ''}`; };
  function gouSwap(a, b) { save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'pick' || !g.duel || g.lg) return false; const o = g.pairs.flat(), i = o.indexOf(a), j = o.indexOf(b); if (i < 0 || j < 0 || i === j) return false; o[i] = b; o[j] = a; let k = 0; g.pairs = g.pairs.map(p => p.map(() => o[k++])); g.had = gouByes(g); const on = gouLanes(g).flat(); g.dead = {}; g.ids.forEach(id => { if (!on.includes(id)) g.dead[id] = 1; }); }); } // 房主换位子
  const gouReroll = () => save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'pick' || !g.duel || g.lg) return false; g.had = []; gouStage(g, shuffle(g.ids.slice())); });
  let GM = GOU_MAPS.plaza; // 现在这局的地图（gouSetup 设定）
  const GOU_SPAWN = [[170, 170], [1230, 930], [1230, 170], [170, 930], [700, 140], [700, 960], [140, 550], [1260, 550]];
  const GOU_TSPAWN = [[[170, 200], [170, 900], [130, 550], [300, 550], [290, 250]], [[1230, 200], [1230, 900], [1270, 550], [1100, 550], [1110, 250]]]; // 组队：红队左边、蓝队右边
  // 4 套钩子装备（身体 = 外面选好的人物）：只差外观，招式和数字全部一样，所以公平
  const GOU_HERO = {
    yan: { n: '辣椒火箭', e: '🌶️', c: '#ff5a36', c2: '#ffc23d', line: '背一根大辣椒，三爪钩' },
    teng: { n: '钓鱼竹竿', e: '🎣', c: '#2fa866', c2: '#d9f99d', line: '竹篓长钓竿，大鱼钩' },
    tie: { n: '磁铁绞盘', e: '🧲', c: '#3b82f6', c2: '#bfe3ff', line: '齿轮大线轴，马蹄磁铁' },
    yue: { n: '月亮弯钩', e: '🌙', c: '#8b5cf6', c2: '#fde68a', line: '背着大月亮，月牙钩' },
  };
  const GOU_HK = Object.keys(GOU_HERO);
  const GOU_TC = ['#ff5d5d', '#4dabf7'], GOU_TN = ['🔴 红队', '🔵 蓝队'];
  const GOU_IT = { heal: { e: '❤️', n: '补血', c: '#ff6b6b' }, shield: { e: '🛡️', n: '护盾', c: '#74c0fc' }, speed: { e: '👟', n: '加速', c: '#ffd43b' }, reset: { e: '🔄', n: '冷却重置', c: '#b197fc' },
    ult: { e: '😋', n: '吞噬', c: '#ff922b', hook: 1 }, cleanse: { e: '✨', n: '净化', c: '#f783ac', hook: 1 } };
  const GOU_IK = ['heal', 'shield', 'speed', 'reset'], GOU_EK = ['ult', 'cleanse'];
  let gou = null;
  POS_T.add('gom'); // 位置排队只留最新那个
  (() => { const s = document.createElement('style'); s.textContent = `
#gouCv>canvas.gou3d{z-index:0}
#gouCv>canvas:not(.gou3d){z-index:1;pointer-events:none}
.gou-pad{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;justify-content:space-between;align-items:flex-end;padding:10px calc(12px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none}
.gou-pad>*{pointer-events:auto}
.gou-joy{position:relative;width:136px;height:136px;border-radius:50%;background:radial-gradient(circle,rgba(20,30,45,.35) 55%,rgba(255,224,138,.18));border:2px solid rgba(255,224,138,.45);box-shadow:0 0 18px rgba(0,0,0,.35) inset;touch-action:none;box-sizing:border-box}
.gou-joy b{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff7dc,#d9b25f 70%,#8a6420);box-shadow:0 3px 10px rgba(0,0,0,.55),0 0 0 3px rgba(255,255,255,.25);pointer-events:none}
.gou-joy:not(.on) b{transition:transform .12s ease-out}
.gou-joy small{position:absolute;left:0;right:0;bottom:-16px;text-align:center;font-size:10px;font-weight:800;color:#fff;opacity:.6;pointer-events:none}
.gou-btns{position:relative;width:196px;height:186px;touch-action:none}
.stage .gou-pad>.gou-btns{pointer-events:none}
#gouCv.gou-on,#gouCv.gou-on>canvas{touch-action:none}
.gou-b{pointer-events:auto;position:absolute;border:0;border-radius:50%;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;line-height:1;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:0 0 0 3px #ffcf3d,0 0 0 6px rgba(22,35,74,.75),0 6px 16px rgba(0,0,0,.55),inset 0 -6px 12px rgba(0,0,0,.45),inset 0 4px 10px rgba(255,255,255,.25);overflow:hidden;padding:0}
.gou-b span{position:relative;z-index:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
.gou-b small{position:relative;z-index:1;font-size:10px;font-weight:900;margin-top:3px;opacity:.95;text-shadow:0 1px 2px #000;white-space:nowrap}
.gou-b::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(0,0,0,.66) calc(var(--cd,0) * 1turn),transparent 0);pointer-events:none}
.gou-b.h{right:0;bottom:0;width:108px;height:108px;background:radial-gradient(circle at 40% 30%,#b48cff,#5a2bc4 70%,#2e1470);font-size:42px}
.gou-b.p{right:118px;bottom:4px;width:72px;height:72px;background:radial-gradient(circle at 40% 30%,#ffa45c,#d9480f 70%,#7a2306);font-size:30px}
.gou-b.f{right:14px;bottom:120px;width:66px;height:66px;background:radial-gradient(circle at 40% 30%,#6cc4ff,#1864ab 70%,#0b3460);font-size:26px}
.gou-b.c{right:112px;bottom:92px;width:58px;height:58px;background:radial-gradient(circle at 40% 30%,#ffc9e3,#d6336c 70%,#6b1033);font-size:24px}
.gou-b.f small{white-space:normal;width:3.2em;line-height:1.05;margin-top:1px;text-align:center}
.gou-b .cdn{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;color:#fff;text-shadow:0 2px 4px #000;font-style:normal}
.gou-b .cdn:empty{display:none}
.gou-b .ub{position:absolute;z-index:3;top:6px;right:10px;font-size:22px;display:none}
.gou-b.h.ult{box-shadow:0 0 0 3px #ffd8a8,0 0 0 7px #ff922b,0 0 24px #ff922b,inset 0 -6px 12px rgba(0,0,0,.45)}
.gou-b.h.ult .ub{display:block}
.gou-b.on{transform:scale(.93);filter:brightness(1.25)}
.gou-b.h.on,.gou-b.f.on{box-shadow:0 0 0 3px #fff3b0,0 0 0 7px #ffd43b,0 0 22px #ffd43b,inset 0 -6px 12px rgba(0,0,0,.45)}
.gou-pick{position:absolute;left:0;right:0;bottom:0;z-index:3;padding:12px 10px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(180deg,transparent,rgba(18,30,66,.82) 22%,rgba(18,30,66,.95));color:#fff;text-align:center}
.gou-pt{font-size:20px;font-weight:900;letter-spacing:2px;text-shadow:0 2px 6px #000}
.gou-pt b{display:inline-block;min-width:32px;margin-left:6px;padding:0 6px;border-radius:8px;background:#ffcf3d;color:#1d1405;font-size:18px}
.gou-map{display:inline-block;margin:6px 4px 0;padding:3px 12px;border-radius:99px;font-weight:900;font-size:13px;background:rgba(255,255,255,.14)}
.gou-team{display:inline-block;margin:6px 4px 0;padding:3px 12px;border-radius:99px;font-weight:900;font-size:13px;background:var(--tc);color:#fff;box-shadow:0 0 12px var(--tc)}
.gou-vs{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:7px}
.gou-pr{display:inline-flex;align-items:center;gap:3px;padding:3px 5px;border-radius:99px;background:rgba(255,255,255,.12);font-size:12px;font-weight:900}
.gou-pr i{font-style:normal;font-size:11px;opacity:.9}
.gou-pn{border:0;background:transparent;color:#fff;font:inherit;padding:5px 7px;border-radius:99px;white-space:nowrap}
button.gou-pn{background:rgba(255,255,255,.14)}
.gou-pn.me{color:#ffd43b}
.gou-pn.sel{background:#ffcf3d;color:#1d1405}
.gou-rr{border:0;border-radius:99px;padding:5px 10px;font:inherit;font-size:12px;font-weight:900;background:#5a2bc4;color:#fff}
.gou-vh{font-size:10px;opacity:.75;margin-top:3px}
.gou-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:10px}
.gou-card{position:relative;border:0;border-radius:14px;padding:8px 3px 7px;color:#fff;font:inherit;background:linear-gradient(170deg,var(--hc) 0%,rgba(20,20,30,.9) 75%);box-shadow:0 0 0 2px rgba(255,255,255,.18),0 4px 10px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;gap:3px;min-height:74px}
.gou-card i{font-style:normal;font-size:24px;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,var(--hc2),var(--hc));box-shadow:0 0 0 2px #ffcf3d,0 3px 8px rgba(0,0,0,.5)}
.gou-card i img{width:122%;height:122%;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}
.gou-card b{font-size:12px;font-weight:900;text-shadow:0 1px 3px #000}
.gou-card small{font-size:10px;line-height:1.25;opacity:.85}
.gou-card .who{display:flex;gap:2px;flex-wrap:wrap;justify-content:center;min-height:18px}
.gou-card .who em{font-style:normal;font-size:10px;font-weight:900;padding:1px 5px;border-radius:99px;background:rgba(0,0,0,.45)}
.gou-card.on{box-shadow:0 0 0 3px #ffd43b,0 0 18px var(--hc),0 4px 10px rgba(0,0,0,.5);transform:translateY(-4px)}
.gou-ph{margin:8px 0 0;font-size:12px;opacity:.8}
.gou-gl{margin-top:9px;font-size:12px;opacity:.8}
.gou-rl{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:8px}
.gou-rl span{display:inline-flex;align-items:center;gap:4px;padding:3px 9px 3px 4px;border-radius:99px;background:rgba(255,255,255,.12);font-size:13px;font-weight:800}
.gou-rl span.ok{background:rgba(81,207,102,.28);box-shadow:0 0 0 1px #51cf66}
.gou-rl i{font-style:normal;font-size:12px}
.gou-go{width:100%;margin-top:10px;min-height:56px;font-size:21px;font-weight:900;border-radius:16px}
.gou-go.ok{background:rgba(81,207,102,.25);color:#d3f9d8;opacity:1;font-size:17px}
.gou-nw{margin-top:7px;padding:8px 14px;border:0;background:none;color:#ffe8a3;font:800 14px/1.2 sans-serif}
#gouCv .endcard{animation:gouEnd .4s 1.6s both}
@keyframes gouEnd{from{opacity:0;visibility:hidden}to{opacity:1;visibility:visible}}
@media (orientation:landscape) and (max-height:560px){
.gou-pad{padding:6px calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left))}
.gou-joy{width:108px;height:108px}
.gou-joy b{width:44px;height:44px;margin:-22px 0 0 -22px}
.gou-joy small{bottom:-13px;font-size:9px}
.gou-btns{width:164px;height:150px}
.gou-b small{font-size:8px;margin-top:2px}
.gou-b.h{width:84px;height:84px;font-size:32px}
.gou-b.p{right:92px;bottom:2px;width:58px;height:58px;font-size:24px}
.gou-b.f{right:8px;bottom:94px;width:54px;height:54px;font-size:21px}
.gou-b.c{right:88px;bottom:72px;width:48px;height:48px;font-size:19px}
.gou-b .cdn{font-size:19px}
.gou-b .ub{top:3px;right:6px;font-size:17px}
.gou-pick{top:0;left:auto;width:min(440px,56%);display:flex;flex-direction:column;justify-content:center;padding:8px calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) 26px;background:linear-gradient(90deg,transparent,rgba(18,30,66,.86) 16%,rgba(18,30,66,.95))}
.gou-pt{font-size:17px}
.gou-cards{grid-template-columns:repeat(4,1fr);gap:6px;margin-top:5px}
.gou-card{min-height:0;padding:5px 3px}
.gou-card i{width:34px;height:34px;font-size:18px}
.gou-card b{font-size:11px}
.gou-card small{font-size:9px}
.gou-card.on{transform:translateY(-2px)}
.gou-go{min-height:46px;font-size:18px;margin-top:7px}
.gou-gl{margin-top:5px;font-size:11px}
.gou-rl{margin-top:5px}
.gou-nw{margin-top:2px;padding:5px;font-size:12px}
.gou-ph{margin:5px 0 0;font-size:10px}
}
`; document.head.appendChild(s); })();

  // 横屏竖屏看到一样大的范围（公平）：竖着拿时镜头转 90 度，横屏的左右 = 竖屏的上下。
  // GOU_VIEW = 看到的地面大小（世界单位²）；gouRot = 画面角度 → 地图角度要加多少；gouW2 = 画面方向 → 地图方向
  const GOU_VIEW = 900000, gouRot = (W, H) => (H > W ? -Math.PI / 2 : 0);
  const gouW2 = (dx, dy) => (gou && gou.rot ? { x: dy, y: -dx } : { x: dx, y: dy });
  const gouLand = (W, H) => W > H * 1.25 && H < 560; // 手机打横
  function gouSA() { // 刘海 / 圆角：画在画布上的 HUD 也要让开
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(d); const c = getComputedStyle(d), v = k => parseFloat(c[k]) || 0, r = { t: v('paddingTop'), r: v('paddingRight'), b: v('paddingBottom'), l: v('paddingLeft') }; d.remove(); return r;
  }
  let gouAdj = { s: 0, r: 0, v: 0 }; // 中途才进来的手机：这一局的时间要多加几秒，才跟别人一样（gouBack）
  const gouCuts = new Map(), gouCut = (s, n) => { // 名字切短到 n 个中文字宽（英文字母算半个，「Jia Kai」不会变「Jia」）；照「看到的一个字」切，表情不会切坏变成 �。切过的记下来（每格都要用）
    const k = n + s; let v = gouCuts.get(k); if (v == null) { let a; try { a = Array.from(new Intl.Segmenter().segment(s), x => x.segment); } catch { a = [...s]; } let w = 0; v = ''; for (const c of a) { w += /^[\x20-\x7e]$/.test(c) ? 0.55 : 1; if (w > n + 0.01) break; v += c; } v = v.trim(); if (gouCuts.size > 200) gouCuts.clear(); gouCuts.set(k, v); } return v;
  };
  const gouG = () => S && S.phase === 'play' && S.game === 'hook' && S.g;
  const gouCD = G => ((G.round || 1) > 1 ? (G.stR ? (G.lg && !G.fin ? (G.lg.st === 's' && !(G.lg.sn > 1) ? GOL.CDS : GOL.CD) : GOU_DU.CD) : GOU.CDN) : GOU.CD1); // 单挑赛换轮要走出来，倒数长一点
  const gouEl = G => (G.ph === 'pick' || golSup(G) ? -9 : fx.t('gouq:' + G.seed + ':' + (G.round || 1)) / 1000 - gouCD(G) + (gouAdj.s === G.seed && gouAdj.r === (G.round || 1) ? gouAdj.v : 0)); // 选英雄的时候不算倒数；每局重新倒数
  const gouEating = G => { let L = null; for (const id of G.ids) { const p = gouOf(id), by = p && (p.eat ? p.eat.by : p.e); if (by) (L || (L = [])).push(by); } return L || []; }; // 正在吞人的是谁（一格算一次）
  const gouIn = (G, id) => G.ids.includes(id) && !(G.dead || {})[id]; // 这一局还站着
  const gouBody = sp => ({ x: sp[0], y: sp[1], face: Math.atan2(GOU.H / 2 - sp[1], GOU.W / 2 - sp[0]), hp: GOU.HP, stun: 0, inv: GOU.INV, pcd: 0, fcd: 0, hcd: 0, ccd: 0, punch: 0, hitT: 0, pull: null, walk: 0, out: 0, sh: 0, shT: 0, spd: 0, cl: 0, clk: 0, ult: 0, eat: null, wind: null, rev: 0 });
  const gouOf = id => (!gou ? null : id === me.id ? gou.me : gou.bots[id] || gou.pos[id]);
  const gouSafe = t => !t || t.out || t.inv > 0 || t.i || t.eat || t.e; // 无敌 / 出局 / 被吞：打不到
  const gouFoe = (G, a, b) => a !== b && !(G.duel && (gouLane(G, a) < 0 || gouLane(G, a) !== gouLane(G, b))) && !(G.team && G.team[a] != null && G.team[a] === G.team[b]); // 组队：同队不是敌人
  const gouHash = id => [...String(id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7);
  const gouHero = (G, id) => (GOU_HERO[(G.hero || {})[id]] ? G.hero[id] : GOU_HK[Math.abs(gouHash(id)) % GOU_HK.length]);
  const gouBush = (x, y) => GM.bush.findIndex(([bx, by, br]) => Math.hypot(x - bx, y - by) < br - 4); // 站在哪个草丛（-1 = 没有）
  function gouSeen(G, viewer, id) { // viewer 看不看得到 id：敌人躲在草丛、没出手、离你超过 110 → 看不到
    if (id === viewer || !G.ids.includes(viewer) || !gouFoe(G, viewer, id)) return true;
    const p = gouOf(id); if (!p) return false; const bi = gouBush(p.x, p.y); if (bi < 0 || p.rev > 0 || p.v) return true;
    const v = gouOf(viewer); return !!v && !v.out && (gouBush(v.x, v.y) === bi || Math.hypot(v.x - p.x, v.y - p.y) < GOU.SEE);
  }
  function gouStop() { if (!gou) return; cancelAnimationFrame(gou.raf); window.removeEventListener('keydown', gou.kd); window.removeEventListener('keyup', gou.ku); window.removeEventListener('pointermove', gou.pm); window.removeEventListener('pointerup', gou.pu); window.removeEventListener('pointercancel', gou.pu); window.removeEventListener('pagehide', gouKeep); if (gou.mk3) gou.mk3.renderer.dispose(); gou3Drop(); gou = null; }
  function gouBench(g, id) { // 不在场上的人：站在场边（上面那条墙外面）看
    if (!g.duel || gouIn(g, id)) return null; const o = g.ids.filter(k => !gouIn(g, k)), i = o.indexOf(id); if (GM.gap) { const c = Math.max(1, Math.floor(GM.gap * 2 / 78) + 1), r = (i / c) | 0, n = Math.min(c, o.length - r * c); return [GOU.W / 2 + (i % c - (n - 1) / 2) * 78, -58 - r * 74]; } /* 地图写了 gap（上面中间空地的一半宽，例如 🇲🇾 两边是店屋）：站不下就往后多排几排 */ return [GOU.W / 2 + (i - (o.length - 1) / 2) * 84, -58];
  }
  function gouSpawnOf(g, id, i) {
    if (g.duel) { const b = gouBench(g, id), r = gouRoom(g, id); if (b || !r) return b || [700, 550]; const ln = gouLanes(g)[gouLane(g, id)], k = ln.indexOf(id), cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, w = r[2] - r[0], h = r[3] - r[1], s = k ? 1 : -1; if (ln.length > 2) { const a = -Math.PI / 2 + k * Math.PI * 2 / ln.length; return [cx + Math.cos(a) * Math.min(300, w * 0.42), cy + Math.sin(a) * Math.min(300, h * 0.3)]; } /* 三个人：站成三角形 */ return g.fin || w > h ? [cx + s * Math.min(210, w * 0.33), cy] : [cx, cy + s * Math.min(270, h * 0.33)]; }
    if (g.team && g.team[id] != null) { const t = g.team[id], k = g.ids.filter(o => g.team[o] === t).indexOf(id), L = GOU_TSPAWN[t]; return L[Math.max(0, k) % L.length]; }
    return GOU_SPAWN[(i + g.seed + (g.round || 1)) % GOU_SPAWN.length];
  }
  function gouSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (gou && gou.key === key) return gou; gouStop();
    GM = gouMapOf(g);
    gou = { key, seed: g.seed, round: 0, canvas: document.createElement('canvas'), me: gouBody([700, 550]), pos: {}, bots: {}, hooks: [], keys: {}, joy: null, aim: null, hitQ: 0, flashQ: 0, last: performance.now(), sent: 0, fx: [], shk: 0, red: 0, cam: null, base: null, pan: { x: 0, y: 0 }, panId: null, panX: 0, panY: 0, panD: 0, glT: -1, glX: 0, glY: 0, swH: 0, pb: null, pad: null, pxu: 0, lead: null, ended: 0, hud: 0, taken: {}, itT: GOU.IT_FIRST, egT: GOU.EG_FIRST, pickSent: 0, allAt: 0 };
    gouNewRound(g); if (g.ph === 'play') { gou.fresh = { n: 0, at: 0, loc: 0 }; gouBackMine(g); } gsn.warm(); // 打到一半才开的网页：跟别人对时间
    const KEYS = { w: 1, a: 1, s: 1, d: 1, arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1 };
    gou.kd = e => { const k = (e.key || '').toLowerCase(); if (KEYS[k]) { gou.keys[k] = 1; if (k.startsWith('arrow')) e.preventDefault(); } if (e.repeat) return; if (k === 'j') gou.hitQ = 1; if (k === 'u') gouCleanse(); if (k === 'l' || k === 'shift') gouAimStart('key', null, 'f'); if (k === 'k' || k === ' ') { e.preventDefault(); gouAimStart('key', null, 'h'); } };
    gou.ku = e => { const k = (e.key || '').toLowerCase(); delete gou.keys[k]; const A = gou.aim; if (A && A.src === 'key' && (((k === 'k' || k === ' ') && A.k === 'h') || ((k === 'l' || k === 'shift') && A.k === 'f'))) gouFire(); };
    // 重画时按钮会被换掉：手指放开一律在 window 收，才不会钩子一直转 / 摇杆一直推
    gou.pm = e => { if (!gou) return; const id = e.pointerId; if (gou.panId === id) gouPanMove(e); else if (gou.joy0 && gou.joyPid === id) gou.joy0(e); else if (gou.aim && gou.aim.pid === id && gou.h0) { const dx = e.clientX - gou.h0.x, dy = e.clientY - gou.h0.y; if (Math.hypot(dx, dy) > 14) gouAimDrag(Math.atan2(dy, dx) + (gou.rot || 0)); } };
    gou.pu = e => { if (!gou) return; if (gou.panId === e.pointerId) gou.panId = null; if (gou.aim && gou.aim.pid === e.pointerId) gouFire(); if (gou.joyPid === e.pointerId) { gou.joy = null; gou.joyPid = null; const j = $('#gouJoy'), kn = $('#gouKnob'); if (j) j.classList.remove('on'); if (kn) kn.style.transform = ''; } };
    window.addEventListener('keydown', gou.kd); window.addEventListener('keyup', gou.ku); window.addEventListener('pointermove', gou.pm); window.addEventListener('pointerup', gou.pu); window.addEventListener('pointercancel', gou.pu); window.addEventListener('pagehide', gouKeep);
    const loop = () => { if (!gou || gou.key !== key) return; const n = performance.now(); if (n - (gou.tk || 0) >= 10) { gou.tk = n; gouFrame(); } if (gou) gou.raf = requestAnimationFrame(loop); }; gou.raf = requestAnimationFrame(loop); // 120Hz 的手机隔一格才画（= 60 格）：多画一倍只会发烫；90Hz 照旧
    cmLoad3().then(ok => { if (gou && gou.key === key) { if (ok) gou3Init(); else gou.no3d = 1; } }); // 3D 慢慢载，载好之前先画 2D
    return gou;
  }
  // 「这局完了」还没存好就先给大家看（save 先画、pv），没存到会退回上一局。以前退回去也当成新的一局：大家补满血、站回出生点，倒下的人又站起来。
  // 所以换局的时候留着上一局的人，退回去就用回那一份；新的那局等真的来了才从头倒数
  const gouNoCk = r => { fx.del('gouq:' + gou.seed + ':' + r); if (gouAdj.s === gou.seed && gouAdj.r === r) gouAdj = { s: 0, r: 0, v: 0 }; };
  function gouUndo(G) { const w = gou.was; if (!w || w.round !== (G.round || 1) || w.pk !== gouPk(G)) return false; gouNoCk(gou.round); gouAdj = w.adj; Object.assign(gou, w.o); gou.round = w.round; gou.pk = w.pk; gou.was = null; gou.rb = 0; gou.hooks = []; gou.aim = null; gou.hst = null; return true; }
  function gouNewRound(g) { // 每局开始：大家回出生点、满血、技能好、钩子 / 道具清掉
    if (gou.round && gou.round !== (g.round || 1)) { gou.was = { round: gou.round, pk: gou.pk, adj: gouAdj, o: { me: gou.me, pos: { ...gou.pos }, bots: { ...gou.bots }, bench: gou.bench, taken: gou.taken, itT: gou.itT, egT: gou.egT, ended: gou.ended } }; gou.rb = busy ? performance.now() : 0; }
    gou.round = g.round || 1; gou.pk = gouPk(g); gou.hooks = []; gou.taken = {}; gou.aim = null; gou.hitQ = gou.flashQ = 0; gou.ended = 0; gou.itT = GOU.IT_FIRST; gou.egT = GOU.EG_FIRST; gou.stop = 0; gou.sn = null; gsn.pre();
    const i0 = Math.max(0, g.ids.indexOf(me.id)), was = {}; if (g.duel && gou.round > 1) g.ids.forEach(id => { const p = gouOf(id), b = p && !p.out ? null : gou.bench && gou.bench[id]; if (p) was[id] = b && Number.isFinite(b.x) && Number.isFinite(b.y) ? [b.x, b.y] : [p.x, p.y]; /* 场边的位置要画过一次才有；没有就从他倒下的地方走（小组赛输了、轮空的人下一轮会回来） */ }); gou.me = gouBody(gouSpawnOf(g, me.id, i0));
    g.ids.forEach((id, i) => {
      if (id === me.id) return; const sp = gouSpawnOf(g, id, i);
      if (isBot(id) && role === 'host') { gou.bots[id] = { ...gouBody(sp), think: 0, tgt: null, wob: 0, sent: 0 }; gou.pos[id] = gou.bots[id]; }
      else gou.pos[id] = gouBody(sp);
    });
    if (!g.duel) for (const id of g.ids) { const b = gouOf(id); if (b && !gouIn(g, id)) { b.out = 1; b.hp = 0; } } // 重开网页进来：这一局已经倒下的还是倒下，血条不可以变满
    if (g.duel) { gou.bench = {}; g.ids.forEach(id => { const b = gouOf(id); if (!b) return; b.rm = gouRoom(g, id); const c = [b.x, b.y], L = gouLanes(g)[gouLane(g, id)], op = L && L.find(o => o !== id), q = op && gouOf(op); b.face = q ? Math.atan2(q.y - b.y, q.x - b.x) : Math.PI / 2; if (!gouIn(g, id)) { b.out = 1; gou.bench[id] = { hp: GOU.HP, bench: 1, walk: 0, face: Math.PI / 2, t0: -1e9 }; } if (g.stR && was[id]) { b.w = { x: was[id][0], y: was[id][1], tx: c[0], ty: c[1], f: b.face }; b.x = was[id][0]; b.y = was[id][1]; } }); } // 换轮：从刚刚站的地方走过去
  }
  // ── 打到一半重开网页 / 迟到进来看 / 换局的时候锁屏：时间跟别人一样，自己的血、位置、冷却接下去 ──
  // 关掉网页那一刻自己记一份（gouKeep）；再问在场的人（'goq' → 'gor'），血用少的那个，重开不会补血
  function gouSnap(G) { const b = {}; for (const id of G.ids) { const p = gouOf(id); if (p && !p.out && gouIn(G, id)) b[id] = [Math.round(p.x), Math.round(p.y), Math.round(p.hp != null ? p.hp : GOU.HP)]; } return { s: G.seed, r: G.round || 1, el: +gouEl(G).toFixed(2), b }; }
  const GOU_KEEP = ['pcd', 'fcd', 'hcd', 'ccd', 'clk', 'ult', 'sh', 'shT', 'spd'];
  function gouKeep() { const G = gouG();
    { const w = gou && G && busy && gou.was, b = w && w.o.me.out ? w.o.me : gou && gou.me, rd = b && b === gou.me ? gou.round : w && w.round; if (b && b.out && b.lastDie && G && G.ph !== 'pick') return store.set('pg.gouBk', { s: G.seed, r: rd, id: me.id, at: Date.now(), dd: [b.lastBy || null, b.lastK || null] }); } // 刚倒下、还没存到就重开网页：回来还是倒下，不可以满血复活
 if (!gou || !G || G.ph !== 'play' || gou.round !== (G.round || 1) || (gou.fresh && !gou.fresh.loc)) return; const m = {}; for (const k of GOU_KEEP) if (gou.me[k]) m[k] = +(+gou.me[k]).toFixed(2); store.set('pg.gouBk', { ...gouSnap(G), id: me.id, at: Date.now(), m }); }
  function gouBackMine(G) { const o = store.get('pg.gouBk'); if (!o || o.id !== me.id || o.s !== G.seed || o.r !== (G.round || 1) || !(Date.now() >= o.at)) return; if (o.dd) { if (gouIn(G, me.id)) { gou.me.hp = 0; gou.me.inv = 0; [gou.me.lastBy, gou.me.lastK] = o.dd; } return; } gouBack(G, o, o.el + (Date.now() - o.at) / 1000); Object.assign(gou.me, o.m); gou.fresh.loc = 1; }
  function gouBack(G, o, el) {
    gouAdj = { s: 0, r: 0, v: 0 }; gouAdj = { s: G.seed, r: G.round || 1, v: el - gouEl(G) }; const loc = gou.fresh && gou.fresh.loc;
    for (const id in o.b) { const p = gouOf(id), q = o.b[id]; if (!p || p.out || !gouIn(G, id)) continue; const mine = id === me.id || !!gou.bots[id]; if (el > 0) { p.w = null; p.inv = 0; } if (!mine) { if (p.nt) continue; } /* 已经听到他本人的位置：不用猜 */ else if (loc) { p.hp = Math.min(p.hp, q[2]); continue; } if (p.w) continue; /* 还在走出来 */ p.x = q[0]; p.y = q[1]; p.hp = q[2]; if (id === me.id) gou.cam = null; }
  }
  function gouAsk(G, now) { const f = gou.fresh; if (now - f.at < 700) return; if (f.n > 3) { gou.fresh = null; return; } f.at = now; bcast({ t: 'goq', id: me.id, r: G.round || 1, n: f.n++ }); }
  function gouAnswer(G, m) { // 房主回答；房主自己在问、或问第二次还没人答：在线的里面 id 最小的那个；再没有就大家都答
    if (gou.fresh || G.ph !== 'play' || m.id === me.id || m.r !== (G.round || 1) || gou.round !== m.r) return; let first = null; for (const id of online) if (id !== m.id && !(m.n && id === S.hostId) && S.players.some(p => p.id === id) && (first == null || id < first)) first = id;
    if (role === 'host' || m.n > 1 || ((m.id === S.hostId || m.n) && first === me.id)) gouNow({ t: 'gor', to: m.id, ...gouSnap(G) });
  }
  const gouCan = b => !b.out && !(b.stun > 0) && !b.pull && !b.eat && b.hp > 0;
  function gouLive() { const G = gouG(); if (!G || !gou || G.ph !== 'play' || !gouIn(G, me.id) || gou.round !== G.round) return false; const el = gouEl(G); return el >= 0 && el < gouRT(G); }
  const GOU_ALL = [0, 0, GOU.W, GOU.H], GOU_NO = [];
  function gouCollide(b) { // 每格每个人都跑：不要生新东西
    const q = b.rm || GOU_ALL; b.x = clamp(b.x, q[0] + GOU.R, q[2] - GOU.R); b.y = clamp(b.y, q[1] + GOU.R, q[3] - GOU.R); // 单挑赛：出不了自己那格
    for (let i = 0; i < GM.rocks.length; i++) { const k = GM.rocks[i], rx = k[0], ry = k[1], min = k[2] + GOU.R; let dx = b.x - rx, dy = b.y - ry; if (dx >= min || dx <= -min || dy >= min || dy <= -min) continue; let d = Math.sqrt(dx * dx + dy * dy); if (d < min) { if (d < 0.01) { dx = 1; dy = 0; d = 1; } b.x = rx + dx / d * min; b.y = ry + dy / d * min; } }
  }
  const gouWall = (x, y, q) => x < 0 || y < 0 || x > GOU.W || y > GOU.H || (q && (x < q[0] || y < q[1] || x > q[2] || y > q[3])) || GM.rocks.some(([rx, ry, rr]) => Math.hypot(x - rx, y - ry) < rr);
  function gouPullStep(b, dt) { // 被拉：钩子拉 = 一直追着出手的人（他闪现，你就被拉更远）；被打 = 往后退一小步
    const P = b.pull; P.t += dt;
    if (P.by) {
      const o = gouOf(P.by); if (!o || o.out || P.t > 1.6) { b.pull = null; return; }
      const a = Math.atan2(b.y - o.y, b.x - o.x), dd = GOU.R * 2 + 10, tx = o.x + Math.cos(a) * dd, ty = o.y + Math.sin(a) * dd, d = Math.hypot(tx - b.x, ty - b.y), st = GOU.H_BACK * dt;
      if (d <= st + 1) { b.x = tx; b.y = ty; b.pull = null; gou.fx.push({ k: 'ring', x: tx, y: ty, c: '#f1e4c8', t: 0 }); gsn.stop(b.sv); if (b === gou.me || P.by === me.id) { gsn.play('land'); gouBuzz(18); gou.shk = Math.max(gou.shk, 0.1); } } else { b.x += (tx - b.x) / d * st; b.y += (ty - b.y) / d * st; }
    } else { const k = Math.min(1, P.t / P.d), e = 1 - (1 - k) * (1 - k); b.x = P.fx + (P.tx - P.fx) * e; b.y = P.fy + (P.ty - P.fy) * e; if (k >= 1) b.pull = null; }
    gouCollide(b);
  }
  function gouSpit(b, stun) { const o = gouOf(b.eat && b.eat.by); b.eat = null; if (o) { const a = +o.face || 0; b.x = o.x + Math.cos(a) * 64; b.y = o.y + Math.sin(a) * 64; gouCollide(b); } b.stun = stun || 0; b.inv = 0.3; }
  function gouTick(b, dt) { // 冷却、晕、被拉、被吞、道具时间
    b.pcd = Math.max(0, b.pcd - dt); b.fcd = Math.max(0, b.fcd - dt); b.hcd = Math.max(0, b.hcd - dt); b.ccd = Math.max(0, (b.ccd || 0) - dt); b.stun = Math.max(0, b.stun - dt); b.inv = Math.max(0, b.inv - dt); b.punch = Math.max(0, b.punch - dt); b.hitT = Math.max(0, b.hitT - dt);
    b.spd = Math.max(0, (b.spd || 0) - dt); b.shT = Math.max(0, (b.shT || 0) - dt); if (b.shT <= 0) b.sh = 0; b.cl = Math.max(0, (b.cl || 0) - dt); b.rev = Math.max(0, (b.rev || 0) - dt);
    if (b.eat) { const E = b.eat, o = gouOf(E.by), N = Math.round(GOU.EAT_T / GOU.EAT_TICK), bite = () => { E.n = (E.n || 0) + 1; b.hp = Math.max(0, b.hp - GOU.EAT_DMG); b.lastBy = E.by; b.hitT = 0.12; }; E.t -= dt; E.k += dt; if (o) { b.x = o.x; b.y = o.y; } while (E.k >= GOU.EAT_TICK && (E.n || 0) < N) { E.k -= GOU.EAT_TICK; bite(); } if (E.t <= 0) while ((E.n || 0) < N) bite(); if (E.t <= 0 || !o || o.out) gouSpit(b, 0.5); } // 吞满 2.4 秒 = 一定扣 6 下
    if (b.pull) gouPullStep(b, dt);
  }
  const gouPull = (b, tx, ty, d) => { b.pull = { fx: b.x, fy: b.y, tx, ty, t: 0, d }; };
  function gouHurt(b, m) { // 被打的人（自己 / 房主替电脑）自己扣血、被拉、晕、被吞；护盾 / 净化先挡
    if (m.z) b.oz = [m.z, ...(b.oz || []).slice(0, 2)]; if (gouSafe(b) || b.hp <= 0) return false; // oz：跟大家说「这几下我收到了」（留 3 下：两个人同时打，每个人都找得到自己那一下）
    const hk = m.k === 'h' || m.k === 'u';
    if (hk && b.cl > 0) { b.cl = 0; b.hitT = 0.15; return 'block'; } // ✨ 净化：挡掉一个钩子
    if (b.sh > 0) {
      if (hk) { b.sh = 0; b.shT = 0; b.hitT = 0.15; return 'block'; } // 🛡️ 护盾挡掉整个钩子（不扣、不拉、不晕）
      const a = Math.min(b.sh, m.d); b.sh -= a; if (b.sh <= 0) { b.sh = 0; b.shT = 0; }
      m = { ...m, d: m.d - a }; if (m.d <= 0) { gouPull(b, b.x + m.x * 0.5, b.y + m.y * 0.5, 0.1); b.hitT = 0.15; return 'block'; }
    }
    b.lastBy = m.by; b.lastK = m.k; b.hitT = 0.22; b.rev = GOU.REV;
    if (m.k === 'u') { b.eat = { by: m.by, t: GOU.EAT_T, k: 0 }; b.pull = null; b.stun = 0; return true; } // 😋 被吞
    b.hp = Math.max(0, b.hp - m.d);
    if (m.k === 'h') { const o = gouOf(m.by); b.pull = { by: m.by, t: 0 }; b.stun = GOU.H_STUN + Math.min(1, (o ? Math.hypot(o.x - b.x, o.y - b.y) : 300) / GOU.H_BACK); }
    else gouPull(b, b.x + m.x, b.y + m.y, 0.12);
    return true;
  }
  // ── 手感：震动和「离我多远」。声音 / 震动 / 火花都在出事的那一格一起出（自己手机算的马上出，别人的一收到讯息就出）──
  let gouHap = null;
  function gouBuzz(p) { // 安卓：真的震。iPhone 的浏览器没有震动：改按一个看不到的系统开关，新一点的 iPhone 会「咔」一下；没有就什么都不发生
    if (navigator.vibrate) return fx.vib(p);
    try { if (gouHap === null) { gouHap = 0; if (navigator.maxTouchPoints > 0) { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.style.display = 'none'; l.setAttribute('aria-hidden', 'true'); l.appendChild(i); l.addEventListener('click', e => e.stopPropagation()); document.body.appendChild(l); gouHap = l; } } if (gouHap) gouHap.click(); } catch { gouHap = 0; }
  }
  const gouNear = (x, y) => { const c = gou.cam; return !!c && Math.abs(x - c.x) < 460 && Math.abs(y - c.y) < 460; }; // 大概在画面里：别人打别人才出小小声
  function gouPop(x, y, txt, c, big) { gou.fx.push({ k: 'txt', x, y, txt, c: c || '#fff', big: big ? 1 : 0, t: 0 }); }
  function gouNow(m) { gouRateMsg(m, 1); bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 打中 / 射钩子 / 闪现 / 捡道具：不排队，马上送出去
  let gouZ = 0;
  function gouHitSend(to, by, k, d, x, y) { const m = { t: 'gox', to, by, k, d, x: Math.round(x), y: Math.round(y), z: (gouZ = (Math.max(gouZ + 1, Math.round(GOU_T0 + performance.now()))) % 1e8) }; gouOnHit(m); gouNow(m); }
  function gouOnHit(m) {
    gouRateHit(m);
    const now = performance.now(), hk = m.k === 'h' || m.k === 'u', mine = m.by === me.id; let blk = 0, px = null, py = 0;
    if (m.to === me.id) {
      const r = gouHurt(gou.me, m); gou.dgW = 0;
      if (r === 'block') { blk = 1; gsn.play('block'); gouBuzz(30); gou.fx.push({ k: 'ring', x: gou.me.x, y: gou.me.y, c: '#74c0fc', t: 0 }); gouPop(gou.me.x, gou.me.y - 40, '🛡️ 挡住', '#74c0fc', 1); }
      else if (r) { gsn.play(hk ? 'caught' : 'hurt', 1, null, null, m.d > GOU.P_DMG && !hk ? 0.84 : 1); if (m.k === 'h') gou.me.sv = gsn.play('drag'); gouBuzz(hk ? [60, 40, 90] : 50); gou.shk = hk ? 0.3 : 0.18; gou.red = 0.3; gou.stop = hk ? GOU.STOP_H : GOU.STOP_P; gou.stopB = m.by; gou.fx.push({ k: 'spark', x: gou.me.x, y: gou.me.y, big: hk || m.d > GOU.P_DMG ? 1 : 0, t: 0 }); if (hk) { gou.aim = null; gou.me.wind = null; } gouPop(gou.me.x, gou.me.y - 40, m.k === 'u' ? '😋 被吞了！' : m.k === 'h' ? '💫 被勾到 -' + m.d : '-' + m.d, '#ff6b6b', hk); }
    } else if (gou.bots[m.to]) { const b = gou.bots[m.to], r = gouHurt(b, m); if (r === 'block') { blk = 1; gouPop(b.x, b.y - 40, '🛡️', '#74c0fc'); } else if (r) { gouPop(b.x, b.y - 40, m.k === 'u' ? '😋' : '-' + m.d, '#ffd43b'); px = b.x; py = b.y; } }
    else { const p = gou.pos[m.to]; if (p) {
      if (hk && (p.sh || p.cl)) { blk = 1; if (p.cl) p.cl = 0; else p.sh = 0; p.ign = now + 200; gou.fx.push({ k: 'ring', x: p.x, y: p.y, c: '#74c0fc', t: 0 }); gouPop(p.x, p.y - 40, '🛡️ 挡住', '#74c0fc', mine); } // 他有护盾 / 净化：不猜他被拉
      else if (m.k === 'u') { p.e = m.by; p.eT = now + 700; p.ign = now + GOU.EAT_T * 1000; gouPop(p.x, p.y - 40, '😋 吞掉了！', '#ff922b', mine); px = p.x; py = p.y; }
      else { p.hitT = 0.22; p.hp = Math.max(0, (p.hp != null ? p.hp : GOU.HP) - m.d); p.hpHold = now + 450; if (m.z) { p.pk = p.pz != null && p.pk === 'h' ? 'h' : m.k; p.pz = m.z; p.pt = now + (m.k === 'h' ? 1900 : 1200); } px = p.x; py = p.y; if (m.k === 'h') { p.pull = { by: m.by, t: 0 }; p.s = 1; const o = gouOf(m.by); p.ign = now + (o ? Math.hypot(o.x - p.x, o.y - p.y) / GOU.H_BACK : 0.3) * 1000 + 260; } else { gouPull(p, p.x + m.x, p.y + m.y, 0.12); p.ign = now + 260; } gouPop(p.x, p.y - 40, m.k === 'h' ? '🪝 勾到！-' + m.d : '-' + m.d, mine ? '#ffd43b' : '#fff', m.k === 'h' && mine); }
    } }
    if (px != null && !mine && gouNear(px, py)) { gou.fx.push({ k: 'spark', x: px, y: py, big: hk || m.d > GOU.P_DMG ? 1 : 0, t: 0 }); } // 别人打别人：看得到才有火花
    if (px != null && !mine) gsn.play(hk ? 'catch' : m.d > GOU.P_DMG ? 'heavy' : 'hit', 0.45, px, py); // 声音照远近：远的小声，太远没有
    if (hk) { const h = gou.hooks.find(h => h.by === m.by && h.st === 'out'); if (h) { h.st = 'back'; h.tgt = m.k === 'h' && !blk ? m.to : null; h.ct = now; if (!h.mine) { const t = gouOf(m.to); if (t && !t.out) { h.x = t.x; h.y = t.y; } } /* 别人的钩子：我这边看到的位置跟他看到的差一点（网慢差到一个身位）。勾中那一格要停 0.09 秒，钩子头先放到人身上，不然画面停在「钩子还在旁边」人就被拉走 */ }
      if (mine) { const t = gouOf(m.to); if (blk) { gsn.play('block'); gouBuzz(20); if (t) gou.fx.push({ k: 'spark', x: t.x, y: t.y, big: 0, t: 0 }); } // 被挡掉：只有「叮」一声，不停格
        else { gsn.play('catch'); if (m.k === 'h' && t) t.sv = gsn.play('reel'); gouBuzz([30, 20, 60]); gou.shk = 0.26; gou.stop = GOU.STOP_H; gou.stopB = m.to; if (t) gou.fx.push({ k: 'spark', x: t.x, y: t.y, big: 1, t: 0 }); } } }
    else if (mine) { gsn.play(blk ? 'block' : m.d > GOU.P_DMG ? 'heavy' : 'hit', 1, null, null, 0.96 + Math.random() * 0.08); gouBuzz(35); }
  }
  // ── 技能（自己手机马上算）──
  function gouPunch(b, id, G) {
    b.pcd = GOU.P_CD; b.punch = 0.18; b.rev = GOU.REV;
    const foes = G.ids.filter(o => gouFoe(G, id, o) && gouIn(G, o)).map(o => [o, gouOf(o)]).filter(([, t]) => t && !t.out);
    const near = foes.map(([o, t]) => [o, t, Math.hypot(t.x - b.x, t.y - b.y)]).filter(x => x[2] < GOU.P_RANGE + GOU.R + 34 && !gouSafe(x[1])).sort((x, y) => x[2] - y[2])[0];
    if (near) { b.face = Math.atan2(near[1].y - b.y, near[1].x - b.x); const step = Math.min(GOU.P_LUNGE, Math.max(0, near[2] - GOU.R * 2)); b.x += Math.cos(b.face) * step; b.y += Math.sin(b.face) * step; gouCollide(b); } // 自动对准最近的敌人（不要太难），往他冲一小步
    let n = 0;
    for (const [o, t] of foes) { if (gouSafe(t)) continue; const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy); if (d > GOU.P_RANGE + GOU.R) continue; const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - b.face), Math.cos(Math.atan2(dy, dx) - b.face))); if (d > GOU.R * 1.5 && da > GOU.P_ARC / 2) continue; const k = GOU.P_KB / (d || 1), combo = t.stun > 0 || t.s; gouHitSend(o, id, 'p', GOU.P_DMG + (combo ? GOU.P_COMBO : 0), dx * k, dy * k); if (id === me.id) gou.fx.push({ k: 'spark', x: t.x, y: t.y, big: combo ? 1 : 0, t: 0 }); /* 电脑打的：火花在 gouOnHit 出，不要两朵 */ if (combo) gouPop(t.x, t.y - 62, '🔥 连招', '#ff922b', 1); n++; }
    gou.fx.push({ k: 'swing', x: b.x, y: b.y, a: b.face, t: 0 });
    if (id === me.id) { if (!n) { gsn.play('swing'); gouBuzz(12); } else { gou.stop = GOU.STOP_P; gou.stopB = near ? near[0] : null; gou.shk = Math.max(gou.shk, 0.16); } } // 挥空：短短一声风
    return n;
  }
  function gouBlink(b, id, a) {
    const fx0 = b.x, fy0 = b.y; b.fcd = GOU.F_CD; b.x += Math.cos(a) * GOU.F_DIST; b.y += Math.sin(a) * GOU.F_DIST; b.face = a; gouCollide(b); b.rev = GOU.REV;
    gou.fx.push({ k: 'blink', x: fx0, y: fy0, x2: b.x, y2: b.y, t: 0 });
    gouNow({ t: 'gob', id, x: Math.round(b.x), y: Math.round(b.y), fx: Math.round(fx0), fy: Math.round(fy0) });
    if (id === me.id) { gsn.play('blink'); gouBuzz(20); } else gsn.play('blink', 0.45, fx0, fy0);
  }
  function gouShoot(b, id, a) {
    b.face = a; b.rev = GOU.REV;
    const mine = id === me.id; gou.hooks.push({ by: id, ox: b.x, oy: b.y, x: b.x, y: b.y, a, d: 0, st: 'out', mine: true, tgt: null, u: b.ult ? 1 : 0, sv: mine ? gsn.play('chain') : 0 });
    gouNow({ t: 'gof', id, x: Math.round(b.x), y: Math.round(b.y), a: +a.toFixed(3), u: b.ult ? 1 : 0, n: Math.round(GOU_T0 + performance.now()) % 1e8 });
    if (mine) { gsn.play('throw', 1, null, null, 0.96 + Math.random() * 0.08); gouBuzz(25); } else gsn.play('throw', 0.45, b.x, b.y);
  }
  const gouWind = (b, a) => { b.hcd = GOU.H_CD; b.wind = { a, t: GOU.H_WIND }; b.face = a; }; // 放手：先前摇，时间到才射出
  function gouWindStep(b, id, dt) { if (!b.wind) return; if (!gouCan(b)) { b.wind = null; return; } b.wind.t -= dt; if (b.wind.t <= 0) { const a = b.wind.a; b.wind = null; gouShoot(b, id, a); } }
  function gouCleanse(b, id) { // ✨ 净化：解晕 / 解拉 / 从肚子出来，3 秒内挡一个钩子
    b = b || (gou && gou.me); id = id || me.id; if (!b || b.out || !b.clk) return false; if (b.ccd > 0) { if (id === me.id) sfx.err(); return false; }
    if (id === me.id && !gouLive()) return false;
    gouRateFree(b, id); b.ccd = GOU.CL_CD; b.cl = GOU.CL_T; b.stun = 0; b.pull = null; if (b.eat) gouSpit(b, 0);
    gou.fx.push({ k: 'ring', x: b.x, y: b.y, c: '#f783ac', t: 0 }); gouPop(b.x, b.y - 52, '✨ 净化', '#f783ac', id === me.id);
    gouNow({ t: 'goc', id, x: Math.round(b.x), y: Math.round(b.y) }); if (id === me.id) { sfx.unlock(); gouBuzz(30); }
    return true;
  }
  // ── 道具：房主放、谁走过去谁捡（自己马上有效果）；边缘的要勾到才拿 ──
  function gouBuff(b, ty) { if (ty === 'heal') b.hp = Math.min(GOU.HP, b.hp + GOU.HEAL); else if (ty === 'shield') { b.sh = GOU.SHIELD; b.shT = GOU.SHIELD_T; } else if (ty === 'speed') b.spd = GOU.SPD_T; else if (ty === 'reset') { b.hcd = 0; b.pcd = 0; b.fcd = 0; } else if (ty === 'ult') b.ult = 1; else if (ty === 'cleanse') { b.clk = 1; b.ccd = 0; } }
  const gouItemGone = i => save(st => { const g = st.g; if (!g || st.game !== 'hook' || !g.items) return false; const n = g.items.length; g.items = g.items.filter(x => x.i !== i); if (g.items.length === n) return false; });
  // 捡走了、房间资料里还在（房主那一下刚好断网，没听到或没存到）：房主自己再拿一次；不是房主就再跟大家讲一次，讲到它不见为止
  function gouSweep(G, now) {
    const L = G.items; if (!L || !L.length || now < (gou.swT || 0)) return;
    for (const it of L) { const t = gou.taken[it.i]; if (!t || now - t < 1500) continue; gou.swT = now + 1500; if (role !== 'host') bcast({ t: 'gok', i: it.i, s: G.seed }); else if (!busy) { gouItemGone(it.i); return; } }
  }
  function gouTake(b, id, it) {
    gou.taken[it.i] = performance.now(); gouBuff(b, it.ty); const I = GOU_IT[it.ty];
    gou.fx.push({ k: 'ring', x: it.x, y: it.y, c: I.c, t: 0 }); gouPop(b.x, b.y - 58, I.e + ' ' + I.n, I.c, id === me.id);
    if (id === me.id) { gsn.play('item'); gouBuzz(30); }
    gouNow({ t: 'goi', id, i: it.i, ty: it.ty });
    if (role === 'host') gouItemGone(it.i);
  }
  function gouItems(G, b, id) { for (const it of G.items || []) if (!gou.taken[it.i] && GOU_IT[it.ty] && !GOU_IT[it.ty].hook && Math.hypot(it.x - b.x, it.y - b.y) < GOU.R + GOU.IT_R) gouTake(b, id, it); }
  function gouSpawnItem(G, edge) {
    const alive = G.ids.filter(id => gouIn(G, id)).map(gouOf).filter(Boolean);
    for (let k = 0; k < 30; k++) {
      let x, y;
      if (edge) { const s = Math.floor(Math.random() * 4), u = Math.random(); [x, y] = s === 0 ? [50, 90 + u * (GOU.H - 180)] : s === 1 ? [GOU.W - 50, 90 + u * (GOU.H - 180)] : s === 2 ? [90 + u * (GOU.W - 180), 50] : [90 + u * (GOU.W - 180), GOU.H - 50]; }
      else { x = 120 + Math.random() * (GOU.W - 240); y = 120 + Math.random() * (GOU.H - 240); }
      if (GM.rocks.some(([rx, ry, rr]) => Math.hypot(x - rx, y - ry) < rr + 50) || alive.some(p => Math.hypot(p.x - x, p.y - y) < 140) || (G.items || []).some(it => Math.hypot(it.x - x, it.y - y) < 200)) continue;
      const ty = edge ? GOU_EK[Math.floor(Math.random() * GOU_EK.length)] : GOU_IK[Math.floor(Math.random() * GOU_IK.length)];
      save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'play' || g.seed !== G.seed || g.round !== G.round) return false; g.items = g.items || []; if (g.items.filter(it => !!GOU_IT[it.ty].hook === !!edge).length >= (edge ? GOU.EG_MAX : GOU.IT_MAX)) return false; g.itN = (g.itN || 0) + 1; g.items.push({ i: g.itN, ty, x: Math.round(x), y: Math.round(y) }); });
      return;
    }
  }
  // 给按钮 / 键盘 / 测试叫的
  function gouAimStart(src, pid, k) {
    k = k || 'h'; if (!gouLive() || gou.aim) return false; const m = gou.me;
    const cd = k === 'f' ? m.fcd : m.hcd; if (!gouCan(m) || cd > 0 || (k === 'h' && m.wind)) { if (cd > 0) sfx.err(); return false; }
    const j = gou.joy, a0 = k === 'f' && j && Math.hypot(j.x, j.y) > 0.3 ? Math.atan2(j.y, j.x) : m.face;
    gou.aim = { k, a: a0, drag: 0, src: src || 'test', pid }; sfx.tap(); return true;
  }
  function gouAimDrag(a) { if (gou && gou.aim) { gou.aim.a = a; gou.aim.drag = 1; } }
  function gouFire() {
    if (!gou || !gou.aim) return false; const A = gou.aim; gou.aim = null; if (!gouLive()) return false; const m = gou.me;
    if (A.k === 'f') { if (!gouCan(m) || m.fcd > 0) return false; gouBlink(m, me.id, A.a); return true; }
    if (!gouCan(m) || m.hcd > 0 || m.wind) return false; gouWind(m, A.a); sfx.tap(); gouBuzz(10); return true;
  }
  function gouGear(k, quiet) { if (!GOU_HERO[k]) return; if (!quiet) { sfx.tap(); store.set('pg.gouGear', k); } save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'pick' || (g.hero || {})[me.id] === k) return false; g.hero = { ...(g.hero || {}), [me.id]: k }; }); } // 换钩子的样子（下次记得）
  function gouReady() { sfx.tap(); save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'pick') return false; g.picked = { ...(g.picked || {}), [me.id]: 1 }; }); }
  function gouPickHero(k) { gouGear(k); gouReady(); } // 测试用：选样子 + 准备一次做完
  const gouNeed = G => G.ids.filter(id => !isBot(id) && isOn(id)); // 要按「准备」的人：在线的真人
  function gouGo(G) { save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'pick' || g.seed !== G.seed) return false; g.ph = 'play'; g.t0 = Date.now(); }); }
  const gouMsg = (id, b, aim) => { const ha = aim && aim.k === 'h' ? aim.a : b.wind ? b.wind.a : null; return { t: 'gom', id, r: gou.round, x: Math.round(b.x), y: Math.round(b.y), f: +(+b.face || 0).toFixed(2), h: Math.round(b.hp), s: b.stun > 0 ? 1 : 0, i: b.inv > 0 ? 1 : 0, p: b.punch > 0 ? 1 : 0, ...(b.sh > 0 ? { sh: 1 } : {}), ...(b.spd > 0 ? { sp: 1 } : {}), ...(b.cl > 0 ? { c: 1 } : {}), ...(b.rev > 0 ? { v: 1 } : {}), ...(b.eat ? { e: b.eat.by } : {}), ...(b.ult ? { u: 1 } : {}), ...(ha != null ? { a: +ha.toFixed(2) } : {}), ...(b.oz ? { o: b.oz } : {}), ...(b.pull && b.pull.by ? { l: 1 } : {}) }; }; // o = 我最后收到的几下（gox 的 z）；l = 正在被拉
  const GOU_T0 = performance.timeOrigin || Date.now() - performance.now();
  function gouStamp(m, b, now) { // 几点送的（n）+ 现在走多快（w）：别的手机才知道这一条晚了多久、现在应该走到哪里
    const s = (now - (b.vt || 0)) / 1000, vx = (b.x - b.vx0) / s, vy = (b.y - b.vy0) / s; b.vt = now; b.vx0 = b.x; b.vy0 = b.y; m.n = Math.round(GOU_T0 + now) % 1e8;
    if (s < 0.25 && !b.pull && !b.eat && !(b.stun > 0) && vx * vx + vy * vy > 400 && vx * vx + vy * vy < 2.5e5) m.w = [Math.round(vx), Math.round(vy)]; return m;
  }
  function gouDirect(m) { // 有人直连不到：大家的讯息都要排队（6 个人 0.43 秒一条）。直连得到的人，位置照样马上给他，不用陪着等；同一条晚点再从服务器来，看 n 就丢掉
    for (const id in p2p.conns) { const c = p2p.conns[id]; if (c && c.open && online.has(id)) { try { c.send({ f: me.id, q: ++netSeq, b: [m] }); } catch {} } }
  }
  // 这一局开始几秒了：每台从自己看到的那一刻开始数，晚收到（网络慢、在载地图、锁过屏）的整局都会慢那么多，大家已经在打，他还在倒数（2026-12-27 量到 0.5 到 1.1 秒）。
  // 所以位置多带一个 k = 我这台几秒了。没有人会早过真的开始，所以跟最快的那台：差 0.25 秒以上就往前补，永远不往后退。正在问人的（fresh）还不准，不送也不收。旧版没有 k，照旧
  function gouClock(k) { const G = gouG(); if (!G || G.ph !== 'play' || gou.fresh || gou.round !== (G.round || 1) || golSup(G) || !(k < gouRT(G))) return; const r = G.round || 1, d = k - gouEl(G); if (d > 0.25) gouAdj = { s: G.seed, r, v: (gouAdj.s === G.seed && gouAdj.r === r ? gouAdj.v : 0) + d }; }
  function gouSend(id, b, aim, now) { // 有变才一直送；完全没变：先多送几次（别的手机才算得出「停了」），之后一秒 4 次报平安
    b.sent = now; const m = gouMsg(id, b, aim), k = JSON.stringify(m), g = netGap(); gouStamp(m, b, now); { const G = gouG(); if (G && G.ph === 'play' && !golSup(G) && !gou.fresh && !busy && !Sreal && gou.round === (G.round || 1)) m.k = +gouEl(G).toFixed(2); } if (k !== b.sk) { b.sk = k; b.sc = now; } else if (now - b.sc > Math.max(200, g * 2.5) && now - b.sb < Math.max(250, g)) return;
    b.sb = now; bcast(m); if (!p2pAll()) gouDirect(m);
  }
  function gouNet(p, m) { // 别人的位置：记下「要去哪里」和速度，画的时候顺顺地追过去
    const now = performance.now(), dtn = Math.min(0.4, Math.max(0.02, (now - (p.nt || now - 60)) / 1000));
    if (p.tx != null && Math.hypot(m.x - p.tx, m.y - p.ty) < 400) { p.nvx = (m.x - p.tx) / dtn; p.nvy = (m.y - p.ty) / dtn; } else { p.nvx = p.nvy = 0; if (!p.pull) { p.x = m.x; p.y = m.y; } }
    if (now - p.nt > 300 + (p.gp || 60) * 1.3) { p.cu = now + 600; if (now - p.nt > 2500) p.of = null; } /* 他的网络停过、现在回来了：0.6 秒内可以快快追上（GOU_EX.H）；停很久 = 可能换了手机在送，时间重新算 */ p.tx = m.x; p.ty = m.y; p.nt = now;
    if (m.n == null) { p.st = null; return; } // 旧版的人：没有写几点送的，照旧的算法
    const lag = now - m.n; if (p.of == null || lag < p.of || (lag - p.of > 800 && (!(now < p.cu) || m.n < p.ln))) p.of = lag; else p.of += Math.min(1, (lag - p.of) * 0.02); // 最快要多久才到：比这个慢的 = 路上卡住；差太多 = 换了一台手机在送（房主换人，电脑归别人管），重新算；刚停完一起到的那几条本来就很旧，不算
    if (p.ln != null) p.gp = (p.gp || 60) * 0.7 + clamp(m.n - p.ln, 30, 600) * 0.3; p.ln = m.n; p.st = m.n + p.of; p.nvx = m.w ? m.w[0] : 0; p.nvy = m.w ? m.w[1] : 0;
  }
  const GOU_EX = { A: 0.3, T: 0.25, M: 0.7, R1: 10, R2: 9, C: 240, H: 1500 }; // 猜他走到哪里：0.3 秒内照他的速度，再久慢慢收，最多 0.7 秒；R = 对准多快，C = 对准时一秒最多补几格（差很远才更快）；H = 他的网络停完刚回来那 0.6 秒，一秒最多补几格（跟钩子拉人一样快，看得到他跑过去，不是瞬移）
  function gouHeld(p, m, now) { // 我这边已经先画了「被打中」：等他的手机说收到（o）才听他的位置和血，不然会弹回去、血跳回来
    if (p.pz == null) return 0; if (now > p.pt || m.n == null) { p.pz = null; return 0; } if (!m.o || !m.o.includes(p.pz)) return p.pk === 'h' ? 2 : 1; if (p.pk === 'h' && m.l) return 2; // 2 = 位置和血都等；1 = 只等血
    if (p.pk === 'h') { p.ign = 0; if (!m.s) p.pull = null; } p.pz = null; p.hpHold = 0; return 0; // 没有晕 = 他挡掉了：不要再画他被拉
  }
  function gouSmooth(dt, now) {
    for (const [id, p] of Object.entries(gou.pos)) {
      if (id === me.id || gou.bots[id]) continue;
      p.hitT = Math.max(0, (p.hitT || 0) - dt); p.punch = Math.max(0, (p.punch || 0) - dt);
      if (p.pull) { gouPullStep(p, dt); continue; }
      if (p.w || p.tx == null || now < (p.ign || 0)) continue;
      if (p.st != null) { // 照他送的时间算「现在」走到哪里，再慢慢对准：一条来得晚、隔很久才来，人都不会停一下跳一下
        if (p.pz != null && p.pk === 'h' && now < p.pt) continue;
        const a = clamp((now - p.st) / 1000, 0, GOU_EX.M), q = a <= GOU_EX.A ? 1 : Math.exp((GOU_EX.A - a) / GOU_EX.T), e = a <= GOU_EX.A ? a : GOU_EX.A + GOU_EX.T * (1 - q), s = a < GOU_EX.M ? q * dt : 0, r = 1 - Math.exp(-dt * (p.gp > 120 ? GOU_EX.R2 : GOU_EX.R1));
        p.x += p.nvx * s; p.y += p.nvy * s; const ex = p.tx + p.nvx * e - p.x, ey = p.ty + p.nvy * e - p.y, d = Math.sqrt(ex * ex + ey * ey), mx = now < p.cu ? GOU_EX.H : d < 260 ? GOU_EX.C : 1e9, c = d * r > mx * dt ? mx * dt / d : r; p.x += ex * c; p.y += ey * c; gouCollide(p); continue;
      }
      const age = p.nt ? Math.min(0.1, (now - p.nt) / 1000) : 0, gx = p.tx + (p.nvx || 0) * age, gy = p.ty + (p.nvy || 0) * age, k = Math.min(1, dt * 20); p.x += (gx - p.x) * k; p.y += (gy - p.y) * k; // 没有 nt = 还没收过他的位置，先收到闪现 / 被吞（刚重开网页）
    }
  }
  function gouKoMine() { gou.stop = GOU.STOP_H; gou.shk = Math.max(gou.shk, 0.3); gouBuzz([40, 30, 80]); } // 我把人打倒：停一格、晃一下、震一下（只有我的手机）
  // 📢 谁打倒谁：上面一行小字，大家都看得到（只是显示，不影响分数）。一局里连着打倒几个、快没血还打倒人，会多喊一句
  function gouFeed(by, id, k9) {
    const r = gou.round, F = gou.fd && gou.fd.r === r ? gou.fd : (gou.fd = { r, n: {}, v: {}, L: [] }); if (F.v[id]) return; F.v[id] = 1; const nm = q => (q === me.id ? '我' : gouCut(pname(q), 5)); let s = `💀 ${nm(id)} 倒下了`, ex = '';
    if (by && by !== id) { const n = (F.n[by] = (F.n[by] || 0) + 1), k = gouOf(by); ex = n > 1 ? ` · 🔥 ${['双', '三', '四', '五', '六', '七'][n - 2] || n} 杀` : k && !k.out && k.hp > 0 && k.hp <= 20 ? ' · 😱 残血反杀' : ''; s = `${nm(by)} ${k9 === 'h' ? '🪝' : k9 === 'u' ? '😋' : '👊'} ${nm(id)}${ex}`; }
    F.L.unshift({ s, c: by === me.id ? '#ffd43b' : id === me.id ? '#ff8787' : '#fff', t: 0 }); F.L.length = Math.min(F.L.length, 2);
  }
  function gouMiss(G, h) { // 钩子没勾到人：差一点点就讲一声。勾的人看到「差一点」；被勾的人看到「躲开了」（等 0.15 秒，确定真的没有勾到才讲）
    if (h.by === me.id) { if (h.nr < GOU.R + GOU.H_HIT + 32) gouPop(h.nx, h.ny - 40, '差一点！', '#ffe8a3'); }
    else if (h.nm < GOU.R + GOU.H_HIT + 32 && !(gou.dgC > 0) && gouIn(G, me.id) && !gou.me.out && gouFoe(G, h.by, me.id)) gou.dgW = 0.15;
  }
  function gouDie(b, id, G) { // 倒下：这一局出局（不复活），下一局再来
    const by = b.lastBy, ox = b.x, oy = b.y, rd = G.round, hk = b.lastK === 'h', kp = by && gouOf(by) ? [gouOf(by).x, gouOf(by).y] : null;
    gou.fx.push({ k: 'ko', x: ox, y: oy, t: 0 }); gouPop(ox, oy - 50, '💥 KO', '#ff6b6b', 1); gouFeed(by, id, b.lastK);
    gou.fx.push({ k: 'spark', x: ox, y: oy, big: 1, t: 0 });
    gsn.stop(b.sv); if (id === me.id) { gsn.play('dead'); gouBuzz(300); gou.aim = null; gou.shk = 0.4; } else if (by === me.id) { gsn.play('kill'); gouKoMine(); } else gsn.play('down', 0.6, ox, oy);
    b.out = b.lastDie = 1; b.hp = 0; b.pull = null; b.eat = null; b.wind = null;
    gouNow({ t: 'gob', id, x: Math.round(ox), y: Math.round(oy), fx: Math.round(ox), fy: Math.round(oy), ko: 1, out: 1, ...(by ? { by } : null), ...(b.lastK ? { k: b.lastK } : null) });
    saveSure(st => { const g = st.g; if (!g || g.ph !== 'play' || g.round !== rd || !gouIn(g, id)) return false; g.dead = { ...(g.dead || {}), [id]: 1 }; if (by && by !== id && g.ids.includes(by)) g.ko[by] = (g.ko[by] || 0) + 1; gouRoundEnd(st); gouFinal(g, id, by, hk, ox, oy, kp); });
  }
  function gouFinal(g, v, by, h, x, y, kp) { // 这一下决定了整场 → 记下来，大家的手机都演「最后一击」（g_hook_ko.js）。只是演，不影响谁赢
    if (g.ph !== 'over') return; const good = id => id && id !== v && (g.team ? g.winT >= 0 && g.team[id] === g.winT : g.win === id); let k = good(by) ? by : null, hk = k ? h : false;
    if (!k) { k = g.team ? (g.rank || []).find(id => good(id) && gouIn(g, id)) : good(g.win) ? g.win : null; const p = k && gouOf(k); kp = p ? [p.x, p.y] : null; } if (!k || !(g.rw === gouKey(g, k) || String(g.rw) === gouKey(g, k))) return;
    g.fk = { v, k, h: hk ? 1 : 0, x: Math.round(x), y: Math.round(y), kx: Math.round(kp ? kp[0] : x - 200), ky: Math.round(kp ? kp[1] : y) };
  }
  const gouKey = (g, id) => (g.team ? String(g.team[id]) : id);
  function gouRoundEnd(st, force, hp) { // 这局完了没？完了 → 赢的人 / 队 +1，先到 3 的赢整场；不然下一局
    const g = st.g; if (g.ph !== 'play') return false; gouRatePut(g); if (g.duel && !g.fin) return g.lg ? golStep(st, force, hp) : gouDuelStep(st, force, hp); const live = g.ids.filter(id => gouIn(g, id));
    const keys = [...new Set(live.map(id => gouKey(g, id)))];
    if (!force && keys.length > 1) return;
    let wk = keys.length === 1 ? keys[0] : null;
    if (force && keys.length > 1) { const tot = {}; live.forEach(id => (tot[gouKey(g, id)] = (tot[gouKey(g, id)] || 0) + Math.max(0, (hp || {})[id] != null ? hp[id] : GOU.HP))); const srt = keys.slice().sort((a, b) => tot[b] - tot[a]); wk = tot[srt[0]] > tot[srt[1]] ? srt[0] : null; } // 时间到：比剩下的血
    g.wins = g.wins || {}; if (wk != null) g.wins[wk] = (g.wins[wk] || 0) + 1; g.rw = wk;
    if ((wk != null && g.wins[wk] >= gouWinN(g)) || g.round >= (g.duel ? 14 + (g.lg ? g.lg.n + 3 : 0) : 9)) return gouOver(st);
    g.round++; g.dead = {}; g.items = []; g.stR = 0; if (g.duel) g.ids.forEach(id => { if (!g.pairs[0].includes(id)) g.dead[id] = 1; });
  }
  function gouOver(st) { gouEnd(st); const g = st.g; if (st.res) st.res.hk = { s: g.seed, by: gouRatePack(g) }; } // hk = 每个人的评分，给看不到成绩卡的人补（gouRateLate）
  function gouEnd(st) {
    const g = st.g; gouRatePut(g); g.ph = 'over'; const W = k => (g.wins || {})[k] || 0, FF = id => (g.duel && (g.ff || {})[id] ? 1 : 0); // 单挑赛决赛弃权的排后面
    const byKo = a => a.slice().sort((x, y) => FF(x) - FF(y) || W(gouKey(g, y)) - W(gouKey(g, x)) || (g.ko[y] || 0) - (g.ko[x] || 0));
    if (g.team) {
      const side = [0, 1].map(t => g.ids.filter(id => g.team[id] === t)), w0 = W('0'), w1 = W('1'), wt = w0 !== w1 ? (w0 > w1 ? 0 : 1) : -1;
      g.winT = wt; g.rank = wt < 0 ? byKo(g.ids) : [...byKo(side[wt]), ...byKo(side[1 - wt])]; g.win = wt < 0 ? null : g.rank[0];
      if (wt >= 0) awardTeam(st, side[wt]); else stampRes(st, {}); // 平手：有玩，没有人赢
      return;
    }
    const rk = g.duel ? [...byKo(g.pairs[0]), ...(g.lost || []).slice().reverse()] : byKo(g.ids); g.rank = rk; g.win = g.duel && g.pairs[0].every(FF) ? null : rk[0] || null; if (g.win || !g.duel) award(st, rk); else stampRes(st, {}); // 决赛两个人一起掉线：成绩卡写平手，分数也不可以算有人赢
  }
  // ── 掉线 = 弃权 ──
  const gouGone = id => ((gou && gou.q) || {})[id] || 0; // 多久没听到他（秒，用自己画面的时间加：自己锁屏那段不算）
  function gouForfeit(st, ids) { // 这几个人弃权
    const g = st.g; if (!g || st.game !== 'hook' || g.ph !== 'play') return false; ids = ids.filter(id => gouIn(g, id)); if (!ids.length) return false;
    g.ff = { ...(g.ff || {}) }; g.dead = { ...(g.dead || {}) }; ids.forEach(id => { g.ff[id] = g.round; g.dead[id] = 1; if (g.chk) delete g.chk[id]; });
    if (g.duel && g.fin) { g.rw = g.pairs[0].find(id => gouIn(g, id)) || null; gouOver(st); } else gouRoundEnd(st); return true;
  }
  function gouAway(G, el, dt) { // 每格：数每个人多久没声音；轮到我判就去问、去判
    const Q = gou.q || (gou.q = {}), C = gou.ck || (gou.ck = {}), H = S.hostId, now = performance.now();
    for (const id of G.ids) { if (id === me.id || isBot(id) || !gouIn(G, id)) continue; const p = gouOf(id); if (!p || p.w) continue; Q[id] = (Q[id] || 0) + dt; if (C[id] && Q[id] < 1) delete C[id]; }
    if (G.chk && G.chk[me.id] && now - (gou.ansT || -1e9) > 900) { gou.ansT = now; save(st => { const g = st.g; if (!g || !g.chk || !g.chk[me.id]) return false; delete g.chk[me.id]; }); } // 有人问我在不在：在
    if (role !== 'host') { // 房主不见了：谁来接
      gou.hq = online.has(H) ? 0 : (gou.hq || 0) + dt; if (gouGone(H) < GOU.ASK && !gou.hq) return;
      let first = null; for (const id of online) if (id !== H && gouGone(id) < GOU.ASK && S.players.some(p => p.id === id) && (first == null || id < first)) first = id; if (first !== me.id) return;
      if (gou.hq > 10) { gou.hq = 0; lobby.takeover(); return; }
    }
    if (el < 0 || gou.ckB) return; const lane = id => !(G.duel && gouLaneOver(G, id)), sus = G.ids.filter(id => id !== me.id && !isBot(id) && gouIn(G, id) && (lane(id) || id === H) && gouGone(id) >= GOU.ASK); if (!sus.length) return;
    for (const id of sus) if (C[id] && !(G.chk || {})[id]) { delete C[id]; Q[id] = 0; return; } // 他自己把名字拿掉了 = 还在，重新数
    const rd = G.round, seed = G.seed, same = g => g && g.seed === seed && g.round === rd && g.ph === 'play', ask = sus.filter(id => !(C[id] && (G.chk || {})[id])), out = sus.filter(id => C[id] && (G.chk || {})[id] && gouGone(id) - C[id].q >= GOU.GONE - GOU.ASK);
    const go = f => { gou.ckB = 1; const k = gou.key; save(f).then(ok => { if (gou && gou.key === k) { gou.ckB = 0; if (ok) ask.forEach(id => { C[id] = { q: gouGone(id) }; }); } }, () => { if (gou) gou.ckB = 0; }); };
    if (ask.length) return go(st => { if (!same(st.g)) return false; st.g.chk = { ...(st.g.chk || {}) }; ask.forEach(id => (st.g.chk[id] = 1)); }); // 存得进去 = 我自己有网；他有网的话会自己把名字拿掉
    if (out.length) go(st => { if (!same(st.g)) return false; const L = out.filter(id => (st.g.chk || {})[id] && gouGone(id) >= GOU.ASK); if (!L.length) return false; const h = L.includes(st.hostId); L.forEach(id => { delete st.g.chk[id]; delete C[id]; }); gouForfeit(st, L.filter(id => !gouLaneOver(st.g, id))); if (h) { st.hostId = me.id; st.hostReq = null; } });
  }
  function gouRole(G) { // 换了房主：新房主接着动电脑，旧房主放手
    const h = role === 'host'; if (gou.hst === h) return; gou.hst = h; const cp = p => Object.assign(gouBody([p.x, p.y]), { inv: 0, face: +p.face || 0, hp: p.hp != null ? p.hp : GOU.HP, out: p.out || 0, rm: p.rm, w: p.w });
    if (h) G.ids.forEach(id => { const p = gou.pos[id]; if (isBot(id) && !gou.bots[id] && p) gou.pos[id] = gou.bots[id] = { ...cp(p), think: 0, tgt: null, wob: 0, sent: 0 }; });
    else { for (const id in gou.bots) gou.pos[id] = cp(gou.bots[id]); gou.bots = {}; }
  }
  function gouHooks(G, dt) {
    if (gou.dgC > 0) gou.dgC -= dt; if (gou.dgW > 0 && (gou.dgW -= dt) <= 0) { gou.dgC = 2.5; gouPop(gou.me.x, gou.me.y - 40, '😎 躲开了！', '#8ce99a'); gsn.play('swing', 0.7); }
    for (const h of gou.hooks) {
      const o = gouOf(h.by); if (h.sv && (h.st !== 'out' || !o || o.out)) { gsn.stop(h.sv); h.sv = 0; } if (!o || o.out) { h.dead = 1; continue; } // 链子的声音：不飞了就停
      if (h.st === 'out') {
        h.d += GOU.H_SPD * dt; h.x = h.ox + Math.cos(h.a) * h.d; h.y = h.oy + Math.sin(h.a) * h.d; if (h.by !== me.id) { const d = Math.hypot(gou.me.x - h.x, gou.me.y - h.y); if (!(d > h.nm)) h.nm = d; }
        if (h.d >= GOU.H_RANGE || gouWall(h.x, h.y, o.rm)) { if (h.d < GOU.H_RANGE) { gou.fx.push({ k: 'spark', x: h.x, y: h.y, big: 0, t: 0 }); if (h.by === me.id) { gsn.play('clank'); gouBuzz(12); } } /* 撞到墙 / 石头：「叮」一下弹回来 */ h.st = 'back'; gouMiss(G, h); if (GM.my) gouMyHit(G, h); continue; }
        if (!h.mine) continue; // 出手的人（电脑是房主）判定勾到什么
        const it = (G.items || []).find(it => !gou.taken[it.i] && GOU_IT[it.ty] && GOU_IT[it.ty].hook && Math.hypot(it.x - h.x, it.y - h.y) < GOU.IT_R + GOU.H_HIT);
        if (it) { gouTake(o, h.by, it); h.st = 'back'; continue; } // 勾到边缘的道具
        for (const id of G.ids) { // 同队的直接穿过去
          if (!gouFoe(G, h.by, id) || !gouIn(G, id)) continue; const t = gouOf(id); if (gouSafe(t)) continue; const nr = Math.hypot(t.x - h.x, t.y - h.y); if (!(nr > h.nr)) { h.nr = nr; h.nx = t.x; h.ny = t.y; }
          if (nr < GOU.R + GOU.H_HIT) { const a = Math.atan2(t.y - o.y, t.x - o.x), dd = GOU.R * 2 + 10; if (o.ult) { o.ult = 0; gouHitSend(id, h.by, 'u', 0, o.x, o.y); } else gouHitSend(id, h.by, 'h', GOU.H_DMG, o.x + Math.cos(a) * dd, o.y + Math.sin(a) * dd); break; }
        }
      } else {
        const t = h.tgt && gouOf(h.tgt);
        if (t && t.pull) { h.x = t.x; h.y = t.y; if (Math.hypot(o.x - h.x, o.y - h.y) < GOU.R * 3) h.dead = 1; continue; }
        const dx = o.x - h.x, dy = o.y - h.y, d = Math.hypot(dx, dy), st = GOU.H_BACK * dt; if (d <= st + GOU.R) h.dead = 1; else { h.x += dx / d * st; h.y += dy / d * st; }
      }
    }
    gou.hooks = gou.hooks.filter(h => !h.dead);
  }
  // ── 电脑怎样打（2026-12-29）：不会站着不动。钩子好了就保持距离左右走、先瞄一下（瞄准线大家都看得到，来得及躲）才射；勾到人就冲上去打；技能都在冷却就退开；看到钩子飞过来，有时候会闪开。
  // 每个电脑脾气不一样（看 id）：冲的、不远不近的、喜欢站远的。机会一律乘 dt：房主的手机快慢，电脑都一样强
  const GOU_BT = [{ far: 170, in: 0.8, dg: 0.22 }, { far: 250, in: 0.5, dg: 0.32 }, { far: 330, in: 0.28, dg: 0.42 }]; // far 钩子好了站多远；in 敢不敢走近来打；dg 看到钩子会躲的机会
  const GOU_BA = { AIM: 0.32, AIM2: 0.3, HOOK: 0.6, LEAD: 0.4, OFF: 0.6, PUNCH: 2, SIDE: 0.55, DG: 0.6 }; // 瞄多久（+ 随机多久）；一秒射几次的机会；猜你会走到哪里（最多几成）；瞄歪多少；一秒打几次的机会；左右走多快；会躲的机会打几折。改之前跑 test/hook_bot.js：瞄很歪的新手一对一要赢九成
  const gouBotT = id => GOU_BT[Math.abs(gouHash(id)) % GOU_BT.length], gouAimA = p => (p.a != null ? p.a : p.am ? p.am.a : p.wind ? p.wind.a : null); // 他正在瞄哪里（房主自己的电脑没有 a，看 am / wind）
  function gouClear(x, y, x2, y2) { // 中间有没有石头挡着
    const dx = x2 - x, dy = y2 - y, q = dx * dx + dy * dy || 1; for (let i = 0; i < GM.rocks.length; i++) { const k = GM.rocks[i], u = clamp(((k[0] - x) * dx + (k[1] - y) * dy) / q, 0, 1), ex = x + dx * u - k[0], ey = y + dy * u - k[1]; if (ex * ex + ey * ey < k[2] * k[2]) return false; } return true;
  }
  function gouBotDodge(G, b, id, K) { // 有钩子朝我飞过来：看到了、过一下下才反应，往旁边走（或闪开）。一条钩子只想一次
    for (let i = 0; i < gou.hooks.length; i++) { const h = gou.hooks[i]; if (h.st !== 'out' || b.dh === h || h.by === id) continue; const c = Math.cos(h.a), n = Math.sin(h.a), dx = b.x - h.x, dy = b.y - h.y, al = dx * c + dy * n, pe = dy * c - dx * n; if (al < 40 || al > GOU.H_RANGE - h.d || Math.abs(pe) > GOU.R + GOU.H_HIT + 12 || !gouFoe(G, h.by, id)) continue;
      b.dh = h; if (Math.random() < K.dg * GOU_BA.DG) { b.dgW = 0.1 + Math.random() * 0.12; b.dgT = 0.36; b.dgA = h.a + (pe >= 0 ? 1 : -1) * Math.PI / 2; b.dgF = b.fcd <= 0 && al > 230 && Math.random() < 0.3 ? 1 : 0; } }
  }
  function gouBotFight(G, b, id, t, td, dt, sp) {
    const K = gouBotT(id), a = Math.atan2(t.y - b.y, t.x - b.x), weak = t.stun > 0 || t.s || !!t.pull; let A = b.am;
    if (A) { // 瞄准：跟着他走的方向猜一点点，时间到就放手
      A.t -= dt; const f = (GOU.H_WIND + td / GOU.H_SPD) * A.ld; A.a = Math.atan2(t.y + (b.tvy || 0) * f - b.y, t.x + (b.tvx || 0) * f - b.x) + A.of; b.face = A.a; if (A.t <= 0) { b.am = null; if (b.hcd <= 0 && !b.wind) gouWind(b, A.a); } }
    if (b.dgT > 0 && (b.dgW -= dt) <= 0) { b.dgT -= dt; if (b.dgF) { b.dgF = b.dgT = 0; gouBlink(b, id, b.dgA); return; } b.x += Math.cos(b.dgA) * sp * dt; b.y += Math.sin(b.dgA) * sp * dt; b.walk += dt; if (!b.am) b.face = b.dgA; return; } // 躲钩子
    const want = weak || (b.pcd <= 0.2 && b.brv && b.hp > 25) ? 50 : (b.hcd <= 0.5 ? K.far : K.far + 50) + (b.hp < 30 ? 110 : 0);
    if (td > 64 || want > 64) { const r = clamp((td - want) / 70, -1, 1), s = want > 64 ? (b.sd || 1) * GOU_BA.SIDE * (1 - Math.abs(r) * 0.6) : (b.wob || 0) * 0.35, c = Math.cos(a), n = Math.sin(a), k = sp * (b.am || b.wind ? GOU.AIM_SPD : r < 0 ? 0.85 : 1) / Math.max(1, Math.sqrt(r * r + s * s)), vx = (c * r - n * s) * k, vy = (n * r + c * s) * k; b.x += vx * dt; b.y += vy * dt; b.walk += dt; if (!b.am && !b.wind) b.face = r > -0.3 ? Math.atan2(vy, vx) : a; }
    if (td < GOU.P_RANGE + GOU.R && b.pcd <= 0 && Math.random() < GOU_BA.PUNCH * dt) { b.am = null; gouPunch(b, id, G); }
    else if (!b.am && !b.wind && b.hcd <= 0 && td > 120 && td < GOU.H_RANGE * 0.85 && Math.random() < GOU_BA.HOOK * dt && !gouSafe(t) && gouClear(b.x, b.y, t.x, t.y)) b.am = { k: 'h', a, t: GOU_BA.AIM + Math.random() * GOU_BA.AIM2, ld: Math.random() * GOU_BA.LEAD, of: (Math.random() - 0.5) * GOU_BA.OFF };
    if (b.hp < 35 && td < 120 && b.fcd <= 0 && Math.random() < 1.8 * dt) gouBlink(b, id, a + Math.PI + (Math.random() - 0.5));
  }
  function gouBots(G, dt, now, skip) {
    for (const id in gou.bots) { const b = gou.bots[id];
      if (!gouIn(G, id) || b.out || id === skip) continue;
      gouTick(b, dt); gouWindStep(b, id, dt); const can = gouCan(b), sp = GOU.SPD * GOU.BOT_SPD * (b.spd > 0 ? GOU.SPD_K : 1);
      if ((b.stun > 0.4 || b.pull || b.eat) && b.clk && b.ccd <= 0 && Math.random() < 3 * dt) gouCleanse(b, id);
      if (!can) { b.am = null; b.dgT = 0; } else if (gou.hooks.length) gouBotDodge(G, b, id, gouBotT(id));
      b.think -= dt;
      if (b.think <= 0) { const el0 = b.thT || 0.4; b.think = b.thT = 0.25 + Math.random() * 0.3; const ot = b.tgt, live = G.ids.filter(o => gouFoe(G, id, o) && gouIn(G, o) && gouSeen(G, id, o)).map(o => [o, gouOf(o)]).filter(([, p]) => p && !p.out && !p.eat && !p.e).map(q => { let n = 0; for (const k in gou.bots) if (k !== id && gou.bots[k].tgt === q[0] && !gou.bots[k].out) n++; q[2] = Math.hypot(q[1].x - b.x, q[1].y - b.y) + n * 130; return q; }).sort((x, y) => x[2] - y[2]); b.tgt = live[0] ? live[0][0] : null; /* 已经有别的电脑在追他：算远一点，才不会全部围着同一个人 */ b.wob = (Math.random() - 0.5) * 1.4;
        { const q = live[0] && live[0][1], K = gouBotT(id), mv = Math.hypot(b.x - b.wx, b.y - b.wy); b.brv = Math.random() < K.in ? 1 : 0; if (!b.sd || Math.random() < 0.3 || mv < 12) b.sd = b.sd ? -b.sd : Math.random() < 0.5 ? 1 : -1; b.tvx = b.tvy = 0; if (q && b.tgt === ot) { const vx = (q.x - b.tpx) / el0, vy = (q.y - b.tpy) / el0; if (vx * vx + vy * vy < 1.7e5) { b.tvx = vx; b.tvy = vy; } } if (q) { b.tpx = q.x; b.tpy = q.y; } if (b.tgt !== ot) b.am = null; } /* 他刚刚往哪里走（瞄准用）；左右换边 */
         if (!b.tgt && (!b.wp || Math.hypot(b.wp[0] - b.x, b.wp[1] - b.y) < 60 || Math.hypot(b.x - b.wx, b.y - b.wy) < 8)) b.wp = b.rm ? [b.rm[0] + 90 + Math.random() * (b.rm[2] - b.rm[0] - 180), b.rm[1] + 90 + Math.random() * (b.rm[3] - b.rm[1] - 180)] : [200 + Math.random() * (GOU.W - 400), 180 + Math.random() * (GOU.H - 360)]; b.wx = b.x; b.wy = b.y; /* 从上次想到现在几乎没动 = 顶着石头：换一个地方去 */ } // 看不到人：随便走走去找
      const t = b.tgt && gouOf(b.tgt), IT = G.items || GOU_NO; let it = null, eg = null; for (let i = 0; i < IT.length; i++) { const x = IT[i], T0 = GOU_IT[x.ty]; if (gou.taken[x.i] || !T0) continue; const d = Math.hypot(x.x - b.x, x.y - b.y); if (T0.hook) { if (!eg && d < GOU.H_RANGE * 0.9) eg = [x, d]; } else if (!it || d < it[1]) it = [x, d]; } // it = 最近的道具；eg = 勾得到的
      const td = t && !t.out ? Math.hypot(t.x - b.x, t.y - b.y) : 9e9;
      if (can && it && it[1] < 260 && (b.hp < 70 || it[1] < 140)) { const a = Math.atan2(it[0].y - b.y, it[0].x - b.x); b.x += Math.cos(a) * sp * dt; b.y += Math.sin(a) * sp * dt; b.face = a; b.walk += dt; } // 附近有道具先去捡
      else if (can && eg && td > 260 && b.hcd <= 0 && !b.wind && !b.am && Math.random() < 1.8 * dt) gouWind(b, Math.atan2(eg[0].y - b.y, eg[0].x - b.x)); // 去勾边缘的道具
      else if (can && t && !t.out) gouBotFight(G, b, id, t, td, dt, sp);
      else if (can && b.wp) { const a = Math.atan2(b.wp[1] - b.y, b.wp[0] - b.x); b.x += Math.cos(a) * sp * 0.8 * dt; b.y += Math.sin(a) * sp * 0.8 * dt; b.face = a; b.walk += dt; }
      gouCollide(b); if (can) gouItems(G, b, id);
      if (b.hp <= 0) gouDie(b, id, G);
      if (now - (b.sent || 0) > GOU.SEND) gouSend(id, b, b.am, now);
    }
  }
  const gouPT = G => (G.duel ? GOU_DU.PICK_T : GOU.PICK_T); // 单挑赛久一点，房主可以排对手
  function gouPickTick(G, now) { // 准备画面：全部人按了「准备」（或时间到）房主就开始，进去再 3 2 1
    const el = fx.t('goupk:' + G.seed) / 1000, e = $('#gouPickT'); if (e) e.textContent = Math.max(0, Math.ceil(gouPT(G) - el));
    if (!gou.gearAt && G.ids.includes(me.id) && !(G.hero || {})[me.id]) { gou.gearAt = 1; const k = store.get('pg.gouGear', ''); if (GOU_HERO[k] && k !== gouHero(G, me.id)) gouGear(k, 1); } // 上次用的样子
    if (role !== 'host' || now - gou.pickSent < 1500) return;
    const all = gouNeed(G).every(id => (G.picked || {})[id]); if (!all) gou.allAt = 0; else if (!gou.allAt) gou.allAt = now;
    if ((all && now - gou.allAt > 500) || el >= gouPT(G)) { gou.pickSent = now; gouGo(G); }
  }
  function gouFrame() {
    const G = gouG(); if (!G || !gou) return; if (gou.mk3) gou3Step();
    const now = performance.now(), raw = (now - gou.last) / 1000, dt = Math.min(0.05, raw); gou.last = now; gou.raw = raw; // 慢手机（< 20 帧）才会变慢动作
    if (G.ph === 'pick') { if (gou.pl === 2) { gou.rb = 0; gouNoCk(G.round || 1); } gou.pl = 1; /* 「开打」没存成功退回准备画面：等一下真的开了再从头倒数 */ gouPickTick(G, now); gouDraw(G, -9, dt); return; }
    if (G.ph === 'play' && (gou.round !== G.round || (G.duel && gou.pk !== gouPk(G)))) { if (!gouUndo(G)) gouNewRound(G); if (raw > 1) gou.fresh = { n: 0, at: 0, loc: 0 }; /* 刚睡醒才看到换局：时间要问人 */ } if (gou.fresh && G.ph === 'play') gouAsk(G, now); // 新的一局（单挑赛：选英雄时房主换过对手，开打要照新的格子站）
    if (gou.pl === 1) { gou.pl = 2; if (busy) gou.rb = now; }
    if (gou.rb && !busy) { const o = gou.rb, L = G.ids.filter(id => id !== me.id && !isBot(id)); gou.rb = 0; if (now - o > 1000 && G.ph === 'play' && L.length) { gouNoCk(gou.round); if (!L.some(id => (gouOf(id) || {}).nt)) gouNewRound(G); } } // 我存「开打」「这局完了」存了很久才到（没网、撞在一起）：别人现在才看到新的一局，我也从头倒数，不然会把大家的 3 2 1 拉掉
    if (G.sup && typeof gouSupTick === 'function') gouSupTick(G, now); gouRole(G); if (G.ph === 'play') gouAway(G, gouEl(G), dt);
    if (G.ph === 'play') { if (gou.koD) gouKoStart(G); if (!gou.saw) { gou.saw = 1; const n = store.get('pg.gouSwN') || 0; if (n < 2 && !store.get('pg.gouSwD')) { gou.swH = 1; store.set('pg.gouSwN', n + 1); } } } else if (G.ph === 'over' && gouKoFrame(G, now, dt)) return;
    if (gou.stop > 0) { // 打中那一下停 0.06–0.09 秒：只停自己这支手机的画面。自己的位置照送；房主的电脑人照动（跟我对打的那只除外），别人那边才不会跟着顿
      gou.stop -= dt; const el0 = gouEl(G), m0 = gou.me;
      if (G.ph === 'play' && el0 >= 0 && el0 < gouRT(G)) { if (gouIn(G, me.id) && !m0.out && !m0.w && now - (m0.sent || 0) > GOU.SEND) gouSend(me.id, m0, gou.aim, now); if (role === 'host') gouBots(G, dt, now, gou.stopB); }
      gouDraw(G, el0, 0); return; }
    const el = gouEl(G), run = el >= 0 && el < gouRT(G) && G.ph === 'play', m = gou.me, alive = gouIn(G, me.id) && !m.out;
    if (G.duel) for (const id of G.ids) { const b = gouOf(id), w = b && b.w; if (!w) continue; const k = clamp((el + gouCD(G) - 0.9) / GOU_DU.WALK, 0, 1), ax = w.tx - w.x, ay = w.ty - w.y; b.x = w.x + ax * k; b.y = w.y + ay * k; b.walk += dt; b.face = k < 1 && Math.hypot(ax, ay) > 8 ? Math.atan2(ay, ax) : w.f; if (k >= 1) b.w = null; } // 墙沉下去，走出来
    gouSmooth(dt, now); gou.shk = Math.max(0, gou.shk - dt); gou.red = Math.max(0, gou.red - dt);
    if (alive) {
      let dx = 0, dy = 0, mag = 0;
      if (run) {
        gouTick(m, dt); gouWindStep(m, me.id, dt);
        const kd = gou.keys; dx = (kd.d || kd.arrowright ? 1 : 0) - (kd.a || kd.arrowleft ? 1 : 0); dy = (kd.s || kd.arrowdown ? 1 : 0) - (kd.w || kd.arrowup ? 1 : 0); ({ x: dx, y: dy } = gouW2(dx, dy)); // 画面方向 → 地图方向（gou.joy 已经是地图方向）
        if (gou.joy) { dx = gou.joy.x; dy = gou.joy.y; }
        mag = Math.hypot(dx, dy); if (mag > 1) { dx /= mag; dy /= mag; mag = 1; }
        const can = gouCan(m);
        if (can && mag > 0.15) { const sp = GOU.SPD * (gou.aim || m.wind ? GOU.AIM_SPD : 1) * (m.spd > 0 ? GOU.SPD_K : 1) * Math.min(1, mag * 1.25); m.x += dx / Math.max(mag, 1e-6) * sp * dt; m.y += dy / Math.max(mag, 1e-6) * sp * dt; if (!m.wind) m.face = Math.atan2(dy, dx); m.walk += dt; }
        gouCollide(m); if (can) gouItems(G, m, me.id);
        if (gou.aim) { if (!can) gou.aim = null; else if (!gou.aim.drag) gou.aim.a += GOU.H_SPIN * dt; }
        if (gou.hitQ) { gou.hitQ = 0; if (can && m.pcd <= 0) gouPunch(m, me.id, G); }
        if (gou.flashQ) { gou.flashQ = 0; if (can && m.fcd <= 0) gouBlink(m, me.id, mag > 0.15 ? Math.atan2(dy, dx) : m.face); else if (m.fcd > 0) sfx.err(); }
        if (m.hp <= 0) gouDie(m, me.id, G);
      } else { gou.aim = null; gou.hitQ = gou.flashQ = 0; m.wind = null; }
      if (now - (m.sent || 0) > GOU.SEND && !m.w && !(gou.fresh && !gou.fresh.loc && gou.fresh.n < 4)) gouSend(me.id, m, gou.aim, now); // 还没问到自己剩多少血：先不要跟别人说「我满血」
    }
    gouHooks(G, dt); if (G.ph === 'play') gouSweep(G, now);
    if (role === 'host' && G.ph === 'play') {
      if (run) {
        gouBots(G, dt, now);
        if (!G.pure) { // ⚔️ 纯对决：不长道具
          gou.itT -= dt; if (gou.itT <= 0) { gou.itT = GOU.IT_EVERY; gouSpawnItem(G, 0); }
          gou.egT -= dt; if (gou.egT <= 0) { gou.egT = GOU.EG_EVERY; gouSpawnItem(G, 1); }
        }
      }
      if (el >= gouRT(G) && gou.ended !== G.round) { gou.ended = G.round; const hp = {}; G.ids.forEach(id => { const p = gouOf(id); if (p) hp[id] = p.hp; }); const rd = G.round; saveSure(st => { if (!st.g || st.g.ph !== 'play' || st.g.round !== rd) return false; gouRoundEnd(st, 1, hp); }); }
    }
    gouDraw(G, el, dt);
    if (now - gou.hud > 60) { gou.hud = now; gsn.tick(G, el); golTick(G, el); const hw = gou.hw || (gou.hw = {}), set = (sel, v) => { const e = $(sel), k = v.toFixed(3), o = hw[sel]; if (e && (!o || o.e !== e || o.k !== k)) { hw[sel] = { e, k }; e.style.setProperty('--cd', k); } }; // 有变才写，不然每次都要重排按钮
      set('#gouP', m.pcd / GOU.P_CD); set('#gouF', m.fcd / GOU.F_CD); set('#gouH', m.hcd / GOU.H_CD); set('#gouC', (m.ccd || 0) / GOU.CL_CD);
      for (const [sel, v] of [['#gouP', m.pcd], ['#gouF', m.fcd], ['#gouH', m.hcd], ['#gouC', m.ccd || 0]]) { const e = $(sel + ' .cdn'); const x = v > 0.05 ? String(v < 1 ? v.toFixed(1) : Math.ceil(v)) : ''; if (e && e.textContent !== x) e.textContent = x; }
      const hb = $('#gouH'); if (hb) { hb.classList.toggle('on', !!(gou.aim && gou.aim.k === 'h') || !!m.wind); hb.classList.toggle('ult', !!m.ult); }
      const fb = $('#gouF'); if (fb) fb.classList.toggle('on', !!(gou.aim && gou.aim.k === 'f'));
      const cb = $('#gouC'); if (cb) cb.style.display = m.clk && !m.out ? '' : 'none'; }
  }
  // ── 画：3D（three.js）或 2D；名字 / 血条 / 字 / 火花 / HUD 一律画在上面那层 2D ──
  const gouRingCol = (G, id) => (id === me.id ? '#ffd43b' : G.team && G.team[id] != null ? GOU_TC[G.team[id]] : G.duel && !gouFoe(G, me.id, id) ? '#94a3b8' : '#ff5d5d'); // 单挑赛：隔壁的人灰色
  function gouShow(G, id) { // 要画的身体：场边的人给一个站着看的身体
    const b = G.ph === 'pick' ? null : gouBench(G, id); if (!b) return gouOf(id); const B = gou.bench || (gou.bench = {}), o = B[id] || (B[id] = { hp: GOU.HP, bench: 1, walk: 0, face: Math.PI / 2, t0: performance.now() }); if (performance.now() - o.t0 < 1700) return gouOf(id); /* 刚输：先在原地演完倒下 */ o.x = b[0]; o.y = b[1]; return o;
  }
  const gouWallK = (G, el) => (!G.duel || gouLanes(G).length < 2 || G.ph !== 'play' ? 0 : !G.stR ? 1 : clamp((el + 2.2) / 0.8, 0, 1)); // 隔墙升起来多少（换轮：走好位子才升）
  const gouVis = (G, id, p) => p && p.bench ? true : p && !p.out && !p.eat && !p.e && gouIn(G, id) && gouSeen(G, me.id, id); // 画面上要不要画他
  function gouCamTarget(G, W, H) {
    const m = gou.me, iAmIn = gouIn(G, me.id) && !m.out;
    const lanes = gouLanes(G), busy = G.duel && !G.fin && (!iAmIn || gouLaneOver(G, me.id)) ? (gouLane(G, me.id) >= 0 && !gouLaneOver(G, me.id) ? [lanes[gouLane(G, me.id)]] /* 三个人那格我先倒：看那格剩下的两个 */ : lanes.filter(p => !(G.pw || {})[p.join('|')])).flat().filter(id => gouIn(G, id)).map(gouOf).filter(p => p && !p.out) : []; // 单挑赛：自己打完 / 在场边 → 看还在打的那边
    if (busy.length) { const n = busy.length, bx = busy.reduce((s, p) => s + p.x, 0) / n, by = busy.reduce((s, p) => s + p.y, 0) / n; return iAmIn ? [(bx + m.x) / 2, (by + m.y) / 2] : [bx, by]; }
    if (iAmIn) return H > W ? [m.x + 170, m.y] : [m.x, m.y + 30]; // 往画面下面看多一点，人才不会被按钮盖住
    const ps = G.ids.filter(id => gouIn(G, id)).map(gouOf).filter(p => p && !p.out);
    return ps.length ? [ps.reduce((s, p) => s + p.x, 0) / ps.length, ps.reduce((s, p) => s + p.y, 0) / ps.length] : [GOU.W / 2, GOU.H / 2];
  }
  // 👀 滑屏幕看别处（像王者荣耀）：手指放在任何不是按钮的地方拖，画面马上往手指那边看，手指放着就一直看那边，放手 0.25 秒滑回来（倒下 / 看别人打的时候留在那里）
  // 移动、放开都在 window 收（gou.pm / gou.pu）：打到一半画面重画，手指也不会断
  const GOU_PAN = { K: 1.8, BACK: 0.25 }; // K：手指走 1，画面走几（拇指滑一下就看得到地图另一头）；看多远只由地图边决定
  function gouSwipe(cv, s) {
    const G0 = gouG(); if (!G0 || G0.ph !== 'play') s.panId = null; s.pb = null;
    cv.onpointerdown = e => { if (e.target !== cv && e.target.tagName !== 'CANVAS') return; const G = gouG(); if (!G || G.ph !== 'play') return; s.panId = e.pointerId; s.panX = e.clientX; s.panY = e.clientY; s.panD = 0; s.glT = -1; };
  }
  function gouPanMove(e) { // 每动一下都会跑：不要生新东西
    const p = gou.pan, dx = e.clientX - gou.panX, dy = e.clientY - gou.panY, k = GOU_PAN.K / (gou.pxu || 0.5), ky = gou.r3 ? k * 1.18 : k; gou.panX = e.clientX; gou.panY = e.clientY; // 3D 是斜着看：上下要多走一点才一样快
    if (gou.rot) { p.x += dy * ky; p.y -= dx * k; } else { p.x += dx * k; p.y += dy * ky; } // 手指往右 = 画面去看右边（2026-12-24 他说的：是推镜头，不是拖地图）
    if (gou.swH && (gou.panD += Math.abs(dx) + Math.abs(dy)) > 24) { gou.swH = 0; store.set('pg.gouSwD', 1); } // 会滑了：提示不用再出来
  }
  const gouLim = (c, v, w, m) => (v >= w + 2 * m ? w / 2 : clamp(c, v / 2 - m, w - v / 2 + m));
  function gouCam(G, W, H, vL, vS, dt) { // 镜头中心：长边（横屏左右 / 竖屏上下）可以多看出去一点，人才不会跑到按钮下面；两种拿法同一个规则
    const pn = gou.pan, hold = gou.panId != null; if (G.ph !== 'play') { pn.x = pn.y = 0; gou.glT = -1; }
    else if (!hold && (pn.x || pn.y) && gouIn(G, me.id) && !gou.me.out) { if (!(gou.glT >= 0)) { gou.glT = 0; gou.glX = pn.x; gou.glY = pn.y; } gou.glT += dt; const q = Math.max(0, 1 - gou.glT / GOU_PAN.BACK), k = q * q * q; pn.x = gou.glX * k; pn.y = gou.glY * k; }
    const f = gouCamTarget(G, W, H), mL = vL * 0.3, tx = gouLim(f[0], vL, GOU.W, mL), ty = gouLim(f[1], vS, GOU.H, 120);
    if (!gou.cam) { gou.cam = { x: tx, y: ty }; gou.base = { x: tx, y: ty }; } const b = gou.base, c = gou.cam, k = Math.min(1, dt * 10); b.x += (tx - b.x) * k; b.y += (ty - b.y) * k; // 跟着人走的镜头顺顺地追；手指滑的直接加上去，不延迟
    c.x = gouLim(b.x + pn.x, vL, GOU.W, mL); c.y = gouLim(b.y + pn.y, vS, GOU.H, 120); if (hold) { pn.x = c.x - b.x; pn.y = c.y - b.y; } // 到地图边就停：往回滑马上动，没有空走
  }
  function gouPadBox() { // 摇杆和按钮占了哪里（画提示和箭头要让开）：重画 / 转屏才量一次
    if (gou.pb) return gou.pb; const R = gou.canvas.getBoundingClientRect(), j = $('#gouJoy'), b = $('.gou-btns'), J = j && j.getBoundingClientRect(), B = b && b.getBoundingClientRect(); return (gou.pb = { l: J ? J.right - R.left : 0, r: B ? B.left - R.left : R.width, t: J ? Math.min(J.top, B.top) - R.top : R.height });
  }
  function gouLook(ctx, G, W, H, P, sa, land, bx) { // 滑去看别处的时候：自己在画面外 → 边上一个小箭头指着自己；头两场提示可以滑
    const m = gou.me, pn = gou.pan;
    if (pn.x || pn.y) {
      const q = P(m.x, m.y, 60); if (q.x > -8 && q.x < W + 8 && q.y > -8 && q.y < H + 8) return;
      const b = gouPadBox(), x = clamp(q.x, 32 + sa.l, W - 32 - sa.r), y = clamp(q.y, (land ? 116 : 146) + sa.t, x - 32 < b.l || x + 32 > b.r ? b.t - 36 : H - 32 - sa.b), a = Math.atan2(q.y - y, q.x - x), fc = gouFace(me.id);
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#2a1b3d'; ctx.lineWidth = 2; ctx.rotate(a); ctx.beginPath(); ctx.moveTo(29, 0); ctx.lineTo(15, -12); ctx.lineTo(15, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.rotate(-a);
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill(); ctx.stroke(); if (fc) ctx.drawImage(fc, -15, -15, 30, 30); else { ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2a1b3d'; ctx.fillText('我', 0, 1); } ctx.restore();
      bx.push({ n: 'meArrow', x: x - 30, y: y - 30, w: 60, h: 60 });
    } else if (gou.swH && gou.panId == null && (gou.swT = (gou.swT || 0) + (gou.dtO || 0)) < 14) { // 最多挂 14 秒，不要一直挡着打架的地方
      const b = gouPadBox(), x = land ? (b.l + b.r) / 2 : W / 2, y = land ? H - 26 - sa.b : b.t - 26, w = 158; ctx.fillStyle = 'rgba(13,23,56,.7)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 15, w, 30, 15); ctx.fill();
      gouLabel(ctx, '滑屏幕看别处', x + 14, y + 10, 14, '#ffe8a3', 'rgba(0,0,0,.6)'); gouLabel(ctx, '👆', x - 54 + Math.sin(performance.now() / 260) * 9, y + 12, 17, '#fff', 'rgba(0,0,0,0)'); bx.push({ n: 'swipe', x: x - w / 2, y: y - 15, w, h: 30 });
    }
  }
  const gouTooSlow = (r3, raw) => { if (!(raw > 0) || raw > 1) return false; r3.ema = (r3.ema || 0.016) * 0.96 + Math.min(0.4, raw) * 0.04; r3.pt = (r3.pt || 0) + raw; return r3.ema > GOU.SLOW && (r3.pt > 8 || GOU.SLOW < 0.01); }; // 用真的每格时间（没有截短）；切去别的 app 回来那一格不算
  function gouDraw(G, el, dt) {
    const cv = gou.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; if (gou.r3 && gfxCover(performance.now()) === 3) { const n = performance.now(), z = W + 'x' + H; if (gou.cvZ === z && n - gou.cvT < 990) return; gou.cvZ = z; gou.cvT = n; } else gou.cvZ = ''; /* 打完了、成绩卡盖满：3D 本来就一秒才画一张，上面的名字血条也跟它一起，不用每次重算 */ gou.rot = gouRot(W, H);
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr) || !gou.sa) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gou.sa = gouSA(); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let P, ku;
    if (gou.r3 && el > 1 && gouTooSlow(gou.r3, gou.raw)) gou2Go(G, W, H, dpr); // 画质和 30 格由 wkAuto 一个地方管（g_cam.js 接上的），这里只管真的太卡（< 18 帧，先给 wkAuto 8 秒自己降）换 2D：不延迟比好看重要
    if (gou.r3 && (!gou.r3.wait || G.ph === 'play')) { gou.r3.wait = 0; const r = gou3Draw(G, dt); ctx.clearRect(0, 0, W, H); if (!r) return; P = r.P; ku = r.ku; }
    else { const r = gou2Draw(ctx, G, dt, W, H); P = r.P; ku = r.ku; }
    gou.pxu = ku; // 一格地图 = 几个像素（滑屏幕用）
    gou.P = P; // 测试拿来量两种拿法看到的范围
    if (G.ph === 'pick') return;
    gouOverlay(ctx, G, el, dt, W, H, P, ku);
  }
  function gou2Go(G, W, H, dpr) { // 要换 2D 了：先叫 Worker 把每个人画好一张，再换，换的那一下才不会停
    const r3 = gou.r3; if (r3.off) return; if (chxWkBad) return gou3Off(); r3.off = 1; let left = 1, end = 0; const c = chxCv(2), g = c.getContext('2d'), h = GOU.R * Math.sqrt(W * H / GOU_VIEW) * 3.3; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const go = () => { if (end) return; end = 1; if (!gou || gou.r3 !== r3) return; const q = gouG(); if (gou.kof || !q || q.ph !== 'play') { r3.off = 0; return; } gou3Off(); }, one = () => { if (!--left) go(); }; setTimeout(go, 1200);
    for (const id of G.ids) { const p = gouOf(id); left++; if (chx2Soon(g, id, -999, 0, h, { anim: 'idle', t: 0, yaw: Math.PI / 2 - ((p && +p.face) || 0) + gou.rot, shadow: false, team: G.team ? G.team[id] : null, even: true }, one)) left--; } one();
  }
  function gou2Draw(ctx, G, dt, W, H) { // 2D（3D 还没载好 / 载不到 / 太卡）
    const R = GOU.R, m = gou.me, iAmIn = gouIn(G, me.id) && !m.out;
    const sc = Math.sqrt(W * H / GOU_VIEW), rot = gou.rot; gouCam(G, W, H, Math.max(W, H) / sc, Math.min(W, H) / sc, dt);
    const sh = gou.shk > 0 ? gou.shk * 40 : 0, shx = (Math.random() - 0.5) * sh, shy = (Math.random() - 0.5) * sh;
    const X = x => W / 2 + (x - gou.cam.x) * sc + shx, Y = y => H / 2 + (y - gou.cam.y) * sc + shy, P = (x, y, h) => { const a = X(x), b = Y(y), u = (h || 0) * sc * 0.5; return rot ? { x: W / 2 - (b - H / 2), y: H / 2 + (a - W / 2) - u, z: 0 } : { x: a, y: b - u, z: 0 }; };
    const upr = (x, y, f) => { if (!rot) return f(); ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.translate(-x, -y); f(); ctx.restore(); }; // 竖屏整张地图转 90 度画，人和道具转回正的
    ctx.fillStyle = '#0d1b14'; ctx.fillRect(0, 0, W, H);
    if (G.ph === 'pick') { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b2a44'); g.addColorStop(1, '#0a0f18'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); const lx = gouLand(W, H) ? W * 0.25 : W / 2, ly = gouLand(W, H) ? H * 0.78 : H * 0.46, ph = Math.min(H * 0.34, 230); gou.t2 = (gou.t2 || 0) + dt; chx2(ctx, me.id, lx, ly, ph, { wk: 2, anim: 'aim', t: gou.t2, yaw: 0.5, ring: '#ffd43b', team: G.team ? G.team[me.id] : null }); ctx.font = `${Math.round(ph * 0.3)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(GOU_HERO[gouHero(G, me.id)].e, lx + ph * 0.42, ly - ph * 0.5); return { P, ku: sc }; }
    ctx.save(); if (rot) { ctx.translate(W / 2, H / 2); ctx.rotate(-rot); ctx.translate(-W / 2, -H / 2); }
    if (GM.my) gouMy2(ctx, X, Y, sc, 0); else {
    const th = GM.th; ctx.fillStyle = th.s[0]; ctx.fillRect(X(0), Y(0), GOU.W * sc, GOU.H * sc);
    ctx.fillStyle = th.s[1]; for (let gx = 0; gx < GOU.W; gx += 100) for (let gy = 0; gy < GOU.H; gy += 100) if (((gx + gy) / 100) % 2 === 0) ctx.fillRect(X(gx), Y(gy), 100 * sc + 0.5, 100 * sc + 0.5);
    ctx.strokeStyle = '#a0723f'; ctx.lineWidth = 10 * sc; ctx.strokeRect(X(0) - 5 * sc, Y(0) - 5 * sc, (GOU.W + 10) * sc, (GOU.H + 10) * sc);
    for (const [rx, ry, rr] of GM.rocks) upr(X(rx), Y(ry), () => { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(X(rx + 6), Y(ry + 10), rr * sc, rr * sc * 0.9, 0, 0, 7); ctx.fill(); const gr = ctx.createRadialGradient(X(rx - rr * 0.35), Y(ry - rr * 0.4), 4, X(rx), Y(ry), rr * sc); gr.addColorStop(0, '#b7c0c9'); gr.addColorStop(1, '#5b6570'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X(rx), Y(ry), rr * sc, 0, 7); ctx.fill(); }); }
    const wk2 = gouWallK(G, gouEl(G)); if (wk2 > 0) for (const [x0, y0, x1, y1] of gouLayout(gouLanes(G).length).walls) { ctx.globalAlpha = wk2; ctx.fillStyle = '#6f6a62'; ctx.fillRect(X(x0), Y(y0), (x1 - x0) * sc, (y1 - y0) * sc); ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2; ctx.strokeRect(X(x0), Y(y0), (x1 - x0) * sc, (y1 - y0) * sc); ctx.globalAlpha = 1; } // 单挑赛的隔墙
    const t = performance.now();
    for (const it of G.items || []) { if (gou.taken[it.i] || !GOU_IT[it.ty]) continue; const b = Math.sin(t / 300 + it.i) * 3; upr(X(it.x), Y(it.y), () => { ctx.fillStyle = 'rgba(255,240,180,.9)'; ctx.beginPath(); ctx.arc(X(it.x), Y(it.y) + b, 18 * sc + 4, 0, 7); ctx.fill(); ctx.strokeStyle = GOU_IT[it.ty].c; ctx.lineWidth = 3; ctx.stroke(); ctx.font = `${Math.round(20 * sc + 6)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(GOU_IT[it.ty].e, X(it.x), Y(it.y) + b); }); }
    const myA = gou.aim || (m.wind && { k: 'h', a: m.wind.a });
    if (myA && iAmIn) { const a = myA.a, L = myA.k === 'f' ? GOU.F_DIST : GOU.H_RANGE; ctx.save(); ctx.setLineDash([10 * sc, 8 * sc]); ctx.strokeStyle = myA.k === 'f' ? 'rgba(116,192,252,.9)' : 'rgba(255,212,59,.85)'; ctx.lineWidth = 4 * sc; ctx.beginPath(); ctx.moveTo(X(m.x), Y(m.y)); ctx.lineTo(X(m.x + Math.cos(a) * L), Y(m.y + Math.sin(a) * L)); ctx.stroke(); ctx.restore(); }
    for (const id of G.ids) { if (id === me.id) continue; const p = gouOf(id), pa = gouVis(G, id, p) ? gouAimA(p) : null; if (pa == null) continue; ctx.strokeStyle = gouFoe(G, me.id, id) ? 'rgba(255,107,107,.35)' : 'rgba(116,192,252,.3)'; ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.moveTo(X(p.x), Y(p.y)); ctx.lineTo(X(p.x + Math.cos(pa) * GOU.H_RANGE), Y(p.y + Math.sin(pa) * GOU.H_RANGE)); ctx.stroke(); }
    for (const h of gou.hooks) { const o = gouOf(h.by); if (!o) continue; ctx.strokeStyle = '#d6dde3'; ctx.lineWidth = 4 * sc; ctx.setLineDash([7 * sc, 5 * sc]); ctx.beginPath(); ctx.moveTo(X(o.x), Y(o.y)); ctx.lineTo(X(h.x), Y(h.y)); ctx.stroke(); ctx.setLineDash([]); ctx.save(); ctx.translate(X(h.x), Y(h.y)); ctx.rotate(h.a); ctx.strokeStyle = h.u ? '#ff922b' : '#ffd43b'; ctx.lineWidth = 5 * sc; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 12 * sc, -1.9, 1.9); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8 * sc, 0); ctx.lineTo(12 * sc, 0); ctx.stroke(); ctx.restore(); }
    for (const id of G.ids) {
      const p = gouShow(G, id); if (!gouVis(G, id, p)) continue;
      const x = X(p.x), y = Y(p.y), r = R * sc, f = (+p.face || 0) - rot /* 画面上的角度 */, inv = p.inv > 0 || p.i, punch = p.punch > 0 || p.p, H0 = GOU_HERO[gouHero(G, id)];
      ctx.globalAlpha = inv ? 0.55 + 0.35 * Math.sin(t / 60) : 1;
      upr(x, y, () => {
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 3 * sc, y + r * 0.8, r, r * 0.45, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = gouRingCol(G, id); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + r * 0.7, r * 1.25, r * 0.55, 0, 0, 7); ctx.stroke();
      if (punch) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, (GOU.P_RANGE + R) * sc, f - GOU.P_ARC / 2, f + GOU.P_ARC / 2); ctx.closePath(); ctx.fill(); }
      const q = gou.w2 || (gou.w2 = {}), w = q[id] || (q[id] = { x: p.x, y: p.y, v: 0, t: 0 }); if (dt > 0) { w.v += (Math.min(400, Math.hypot(p.x - w.x, p.y - w.y) / dt) - w.v) * 0.3; w.x = p.x; w.y = p.y; w.t += dt; }
      const an = p.pull ? 'fall' : p.stun > 0 || p.s ? 'down' : punch ? 'punch' : (id !== me.id && gouAimA(p) != null) || (id === me.id && gou.aim) ? 'aim' : p.hitT > 0 ? 'hit' : w.v > 60 ? 'run' : 'idle', ch = r * 3.3; ctx.font = `${Math.round(r * 1.7)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const bk = Math.sin(f) > 0, gx = x - Math.cos(f) * r * 0.9, gy = y - r * 1.2; if (bk) ctx.fillText(H0.e, gx, gy); // 背上的装备：朝镜头的时候在后面
      chx2(ctx, id, x, y + r * 0.7, ch, { wk: 1, anim: an, t: w.t, yaw: Math.PI / 2 - f, shadow: false, team: G.team ? G.team[id] : null, alpha: ctx.globalAlpha, even: true }); if (!bk) ctx.fillText(H0.e, gx, gy);
      if (p.sh > 0) { ctx.strokeStyle = 'rgba(116,192,252,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, 7); ctx.stroke(); }
      });
      ctx.globalAlpha = 1;
    }
    const mb = iAmIn ? gouBush(m.x, m.y) : -1; // 草丛画在人上面；自己躲的那个变淡
    if (GM.my) gouMy2(ctx, X, Y, sc, 1, mb); else GM.bush.forEach(([bx, by, br], i) => { ctx.globalAlpha = i === mb ? 0.35 : 0.88; ctx.fillStyle = '#2b7a3a'; for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; ctx.beginPath(); ctx.arc(X(bx + Math.cos(a) * br * 0.45), Y(by + Math.sin(a) * br * 0.45), br * 0.55 * sc, 0, 7); ctx.fill(); } ctx.fillStyle = '#3f9a4c'; ctx.beginPath(); ctx.arc(X(bx), Y(by), br * 0.6 * sc, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1; ctx.restore();
    return { P, ku: sc };
  }
  const gouN4 = id => (id === me.id ? '我' : gouCut(pname(id), 4));
  const gouFinR = G => 1 + Object.values(G.wins || {}).reduce((a, b) => a + b, 0); // 决赛第几局
  const gouDuelLine = G => (G.lg && !G.fin ? (G.lg.st === 's' ? `🔥 四强 · 三战两胜 · 第 ${G.lg.sn || 1} 局` : `🏆 小组赛 · 第 ${G.lg.r + 1}/${G.lg.n} 轮`) : G.fin ? `🏆 决赛 · ${G.pairs[0].map(id => `${gouN4(id)} ${(G.wins || {})[id] || 0}`).join(' : ')}` : `⚔️ 第 ${G.stage} 轮 · 剩 ${G.lv} 人`);
  const gouVs = G => gouLanes(G).map(p => p.map(gouN4).join(' ⚔ '));
  function gouScore(G) { // 比分：组队「🔴 1 : 2 🔵」；各打各的「名字 2 · 名字 1」
    const W = k => (G.wins || {})[k] || 0;
    if (G.team) return `🔴 ${W('0')} : ${W('1')} 🔵`;
    return G.ids.slice().sort((a, b) => W(b) - W(a)).slice(0, 4).map(id => `${id === me.id ? '我' : gouCut(pname(id), 4)}：${W(id)}`).join('　');
  }
  function gouScoreRows(ctx, G, y, w, k) { // 换局的牌子：每个人赢几局都列出来（原本只列四个，直的手机两边还被切掉）；人多就分行、字小一点
    if (G.duel || G.team) { ctx.font = `900 ${Math.round(22 * k)}px sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(G.duel ? gouDuelLine(G) : gouScore(G), w.x, y, w.w); return; }
    const S = id => (G.wins || GOU_NO)[id] || 0, L = G.ids.slice().sort((a, b) => S(b) - S(a)), per = L.length <= 3 ? 3 : L.length === 4 ? 2 : w.w < 360 && L.length < 7 ? 3 : 4, rows = Math.ceil(L.length / per), px = Math.round((L.length <= 3 ? 20 : per === 4 ? 14 : 16) * k), lh = px + 8, cw = w.w / Math.min(per, L.length); ctx.font = `900 ${px}px sans-serif`;
    L.forEach((id, i) => { const row = Math.floor(i / per), n = Math.min(per, L.length - row * per); ctx.fillStyle = S(id) === S(L[0]) && S(id) ? '#ffd43b' : id === me.id ? '#8ce99a' : '#fff'; ctx.fillText(`${id === me.id ? '我' : gouCut(pname(id), 4)}：${S(id)}`, w.x + (i % per - (n - 1) / 2) * cw, y + (row - (rows - 1) / 2) * lh, cw - 6); });
  }
  const gouRwName = G => (G.rw == null ? '平手' : G.team ? GOU_TN[+G.rw] + ' 赢' : (G.rw === me.id ? '你' : pname(G.rw)) + ' 赢');
  const gouFace = id => { const c = gou.pic || (gou.pic = {}), d = chxOf(id), k = d.vk || d.id; /* 同一个人物、不同颜色 = 不同的头像 */ if (!c[k]) { const m = (c[k] = new Image()); chxImgSoon(id, 96, 'ok', u => { m.src = u; }); } return c[k].complete && c[k].naturalWidth ? c[k] : null; }; // 人物的头像
  function gouLead(G) { // 现在领先的人：打倒最多；一样多就看谁赢的局多；还是一样就没有人
    let b = null, bv = 0, tie = false; for (let i = 0; i < G.ids.length; i++) { const id = G.ids[i], k = (G.ko || GOU_NO)[id] || 0; if (!k) continue; const v = k * 100 + ((G.wins || GOU_NO)[G.team ? G.team[id] : id] || 0); if (v > bv) { bv = v; b = id; tie = false; } else if (v === bv) tie = true; } return tie ? null : b;
  }
  let gouBdg = null;
  function gouBadge() { // 领先徽章：金皇冠 + 蓝盾 + 两圈金带，盾上一颗星（自己画的）。画一次，之后贴小图
    if (gouBdg) return gouBdg; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gold = x.createLinearGradient(0, 8, 0, 122); gold.addColorStop(0, '#fff3b8'); gold.addColorStop(0.45, '#f2bd3c'); gold.addColorStop(1, '#a8651a'); x.lineJoin = x.lineCap = 'round';
    const ring = a => { x.save(); x.translate(64, 72); x.rotate(a); x.beginPath(); x.ellipse(0, 0, 57, 27, 0, 0, 7); x.lineWidth = 10; x.strokeStyle = '#4a2a0c'; x.stroke(); x.lineWidth = 6; x.strokeStyle = gold; x.stroke(); x.restore(); }; ring(0.62); ring(-0.62);
    const sh = k => { x.beginPath(); x.moveTo(64 - 38 * k, 74 - 32 * k); x.quadraticCurveTo(64, 74 - 44 * k, 64 + 38 * k, 74 - 32 * k); x.quadraticCurveTo(64 + 40 * k, 74 + 18 * k, 64, 74 + 48 * k); x.quadraticCurveTo(64 - 40 * k, 74 + 18 * k, 64 - 38 * k, 74 - 32 * k); x.closePath(); };
    x.beginPath(); x.moveTo(26, 46); x.lineTo(20, 14); x.lineTo(43, 29); x.lineTo(64, 3); x.lineTo(85, 29); x.lineTo(108, 14); x.lineTo(102, 46); x.closePath(); x.lineWidth = 8; x.strokeStyle = '#4a2a0c'; x.stroke(); x.fillStyle = gold; x.fill();
    sh(1); x.lineWidth = 8; x.stroke(); x.fillStyle = gold; x.fill(); const bl = x.createLinearGradient(30, 40, 98, 118); bl.addColorStop(0, '#5b8cff'); bl.addColorStop(1, '#152a78'); sh(0.78); x.fillStyle = bl; x.fill();
x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 9 : 21; x.lineTo(64 + Math.cos(a) * q, 78 + Math.sin(a) * q); } x.closePath(); x.lineWidth = 6; x.strokeStyle = '#0d1b52'; x.stroke(); x.fillStyle = '#ffe07a'; x.fill(); for (const [a, b] of [[20, 14], [64, 5], [108, 14]]) { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fillStyle = '#fff6cf'; x.fill(); }
    return (gouBdg = c);
  }
  function gouLabel(ctx, txt, x, y, px, col, dk) { // 名字（描边字每格重写很贵）：写一次存成小图，之后贴上去。x = 中间，y = 字的底
    const M = gou.lb || (gou.lb = new Map()), dpr = Math.min(2, window.devicePixelRatio || 1), k = txt + col + px + dpr; let o = M.get(k);
    if (!o) { if (M.size > 90) M.clear(); const c = document.createElement('canvas'), q = c.getContext('2d'), f = `800 ${px}px sans-serif`; q.font = f; const w = Math.ceil(q.measureText(txt).width) + 8, h = px + 12; c.width = w * dpr; c.height = h * dpr; q.scale(dpr, dpr); q.font = f; q.textAlign = 'center'; q.textBaseline = 'bottom'; q.lineWidth = 3; q.strokeStyle = dk; q.strokeText(txt, w / 2, h - 4); q.fillStyle = col; q.fillText(txt, w / 2, h - 4); M.set(k, o = { c, w, h }); }
    ctx.drawImage(o.c, Math.round((x - o.w / 2) * dpr) / dpr, Math.round((y - o.h + 4) * dpr) / dpr, o.w, o.h);
  }
  function gouHud(ctx, G, W, H, sa, land, left) { // 上面那排：自己的英雄 + 血、时间、比分、一排头像。回传画了哪些框
    const m = gou.me, X0 = sa.l, Y0 = sa.t;
    const myH = GOU_HERO[gouHero(G, me.id)], bx = []; // bx：画了哪些 HUD 框（测试拿来检查按钮有没有盖住）
    if (G.ids.includes(me.id)) {
      bx.push({ n: 'hero', x: X0 + 6, y: Y0 + 6, w: 176, h: 40 });
      ctx.save(); ctx.translate(X0, Y0);
      ctx.fillStyle = 'rgba(13,23,56,.76)'; ctx.beginPath(); ctx.roundRect(6, 6, 176, 40, 20); ctx.fill(); ctx.strokeStyle = 'rgba(206,220,255,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = myH.c; ctx.beginPath(); ctx.arc(26, 26, 16, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(206,220,255,.7)'; ctx.stroke(); const pi = gouFace(me.id); if (pi) ctx.drawImage(pi, 9, 8, 34, 34); else { ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(myH.e, 26, 27); }
      const hp = Math.max(0, m.hp); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(48, 24, 124, 9); ctx.fillStyle = hp > 50 ? '#51cf66' : hp > 25 ? '#ffd43b' : '#ff6b6b'; ctx.fillRect(48, 24, 124 * hp / GOU.HP, 9); if (m.sh > 0) { ctx.fillStyle = '#a5d8ff'; ctx.fillRect(48, 33, 124 * m.sh / GOU.SHIELD, 3); }
      ctx.font = '900 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fff'; ctx.fillText(`${myH.e} ${myH.n}${m.sh > 0 ? ' 🛡️' : ''}${m.spd > 0 ? ' 👟' + Math.ceil(m.spd) : ''}${m.ult ? ' 😋' : ''}${m.cl > 0 ? ' ✨' : ''}`, 48, 20);
      if (gou.lead === me.id) ctx.drawImage(gouBadge(), 158, 2, 30, 30);
      ctx.restore();
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.font = '900 18px sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; const ts = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; bx.push({ n: 'time', x: W - 10 - sa.r - ctx.measureText(ts).width, y: 10 + Y0, w: ctx.measureText(ts).width, h: 20 }); ctx.strokeText(ts, W - 10 - sa.r, 10 + Y0); ctx.fillStyle = left <= 10 ? '#ff6b6b' : '#fff'; ctx.fillText(ts, W - 10 - sa.r, 10 + Y0);
    { const s = G.duel ? gouDuelLine(G) : `第 ${G.round || 1} 局 · ${G.team ? gouScore(G) : '先赢 ' + GOU.WIN + ' 局'}`; ctx.textAlign = 'center'; ctx.font = '900 13px sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.65)'; const sy = land ? 14 + Y0 : 52 + Y0, sx = land ? Math.max(X0 + 200 + ctx.measureText(s).width / 2, W / 2) : W / 2; bx.push({ n: 'score', x: sx - ctx.measureText(s).width / 2, y: sy, w: ctx.measureText(s).width, h: 14 }); ctx.strokeText(s, sx, sy); ctx.fillStyle = '#ffe8a3'; ctx.fillText(s, sx, sy); }
    ctx.font = '800 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const all = G.team ? G.ids.filter(id => id !== me.id) : [me.id, ...G.ids.filter(id => id !== me.id)].filter(id => G.ids.includes(id)), cw2 = 42, oy = land ? 50 + Y0 : 72 + Y0, ox = land ? X0 + 8 : W / 2 - Math.min(all.length, 8) * cw2 / 2 + 3; // 一排头像：赢了几局（⭐）、倒下的变灰
    if (all.length) bx.push({ n: 'heads', x: ox, y: oy, w: all.length * cw2 - 6, h: 43 }); // 3 2 1 和提示不可以盖住这排头像
    const lgw = G.lg && !G.fin ? {} : null, lgs = lgw && G.lg.st === 's'; if (lgs) { if (G.lg.sw) for (const k in G.lg.sw) lgw[G.ids[k]] = G.lg.sw[k]; } else if (lgw) for (const q of golRs(G.lg)) for (const k of q.o) lgw[G.ids[k]] = (lgw[G.ids[k]] || 0) + golPt(q, k);
    all.forEach((id, i) => { const x = ox + i * cw2, fc = gouFace(id), inn = gouIn(G, id), w = (G.wins || {})[id] || 0; ctx.globalAlpha = inn ? 1 : 0.45; ctx.fillStyle = G.team && G.team[id] != null ? GOU_TC[G.team[id]] : id === me.id ? '#ffd43b' : 'rgba(13,23,56,.76)'; ctx.beginPath(); ctx.roundRect(x, oy, 36, 34, 10); ctx.fill(); ctx.strokeStyle = '#2a1b3d'; ctx.lineWidth = 2; ctx.stroke(); if (fc) ctx.drawImage(fc, x + 3, oy + 2, 30, 30); ctx.globalAlpha = 1; if (id === gou.lead) ctx.drawImage(gouBadge(), x + 19, oy - 7, 22, 22);
      if (!inn) { ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(gouByes(G).includes(id) ? '⏳' : '💀', x + 18, oy + 17); } if (!G.team && (!G.duel || (G.fin && G.pairs[0].includes(id)))) for (let q = 0; q < gouWinN(G); q++) { ctx.beginPath(); ctx.arc(x + 9 + q * 9, oy + 39, 3.2, 0, 7); ctx.fillStyle = q < w ? '#ffd43b' : 'rgba(20,16,34,.55)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#2a1b3d'; ctx.stroke(); } if (lgw) { ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText((lgw[id] || 0) + (lgs ? ' 胜' : ' 分'), x + 18, oy + 39); ctx.fillStyle = lgw[id] ? '#ffd43b' : '#cbd5e1'; ctx.fillText((lgw[id] || 0) + (lgs ? ' 胜' : ' 分'), x + 18, oy + 39); } });
    return bx;
  }
  function gouTipSpot(n, o) { // 倒数数字 + 提示放哪里：离原本位置最近、什么都不盖住的那一格；放不下就少写几行。站着不动就用上次找到的
    const mk = o.me0 ? Math.round(o.me0[0].x / 6) + ',' + Math.round(o.me0[0].y / 6) : '', key = [n, o.W, o.H, o.land, mk, o.bx.length].join('|'); if (gou.tipK === key) return gou.tipS;
    const R = gou.canvas.getBoundingClientRect(), ob = o.bx.map(b => [b.x, b.y, b.x + b.w, b.y + b.h]); for (const q of ['#gouJoy', '#gouH', '#gouP', '#gouF', '#gouC']) { const e = $(q); if (!e || !e.offsetParent) continue; const r = e.getBoundingClientRect(); ob.push([r.left - R.left, r.top - R.top, r.right - R.left, r.bottom - R.top]); }
    if (o.me0) ob.push([o.me0[0].x - 38, o.me0[1].y - 28, o.me0[0].x + 38, o.me0[0].y + 14]);
    const free = (x0, y0, x1, y1) => x0 >= 2 && y0 >= 2 && x1 <= o.W - 2 && y1 <= o.H - 2 && !ob.some(b => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]); let best = null;
    for (const k of n > 1 ? [n, ...[3, 2, 1].filter(x => x < n)] : [n]) { for (const w of [o.cw, 270, 224]) { if (w > o.cw) continue; let bd = 1e9; for (let y = 36; y < o.H - 40; y += 6) for (let x = w / 2 + 2; x <= o.W - w / 2 - 2; x += 8) { const d = Math.abs(x - o.cx) + Math.abs(y - o.ny) * 1.2; if (d < bd && free(x - 32, y - 34, x + 32, y + 34) && free(x - w / 2, y + o.td, x + w / 2, y + o.td + k * o.lh + 10)) { bd = d; best = { c: x, y, w, n: k }; } } if (best) break; } if (best) break; }
    if (!best) best = { c: o.cx, y: o.ny, w: o.cw, n }; gou.tipK = key; return (gou.tipS = best);
  }
  function gouOverlay(ctx, G, el, dt, W, H, P, ku) {
    gou.dtO = dt;
    const t = performance.now(), m = gou.me, iAmIn = gouIn(G, me.id) && !m.out, R = GOU.R;
    const eating = gouEating(G), ld = gouLead(G); if (ld !== gou.lead) { gou.lead = ld; if (ld && ld !== gou.leadS) { gou.leadS = ld; const q = gouOf(ld); if (q && el > 0) gouPop(q.x, q.y - 90, '👑 领先！', '#ffd43b'); /* 跳在他头上，不盖住血条 */ } }
    // 名字 + 血条 + 晕 + 道具图示
    for (const id of G.ids) {
      const p = gouShow(G, id); if (!gouVis(G, id, p)) continue;
      if (p.bench) { const q = P(p.x, p.y, gou.r3 ? 132 : 198); if (q.z > 1) continue; const nm = (gouByes(G).includes(id) ? '⏳ ' : '👀 ') + (id === me.id ? '我' : gouCut(pname(id), 5)); gouLabel(ctx, nm, q.x, q.y, 11, '#cbd5e1', 'rgba(0,0,0,.75)'); continue; } // 场边看的人：只写名字
      const q = P(p.x, p.y, gou.r3 ? 132 : 198); if (q.z > 1 || q.x < -70 || q.x > W + 70 || q.y < -30 || q.y > H + 40) continue; const mine = id === me.id, stun = p.stun > 0 || (!mine && !gou.bots[id] && p.s);
      const hp = Math.max(0, p.hp != null ? p.hp : GOU.HP), bw = 58, by = q.y - 8;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.roundRect(q.x - bw / 2 - 2, by - 2, bw + 4, 10, 4); ctx.fill();
      ctx.fillStyle = mine ? '#51cf66' : gouFoe(G, me.id, id) ? '#ff6b6b' : G.duel ? '#94a3b8' : '#4dabf7'; ctx.fillRect(q.x - bw / 2, by, bw * hp / GOU.HP, 6);
      { const T = gou.hs || (gou.hs = {}); let v = T[id]; if (!(v > hp)) T[id] = hp; else { v = T[id] = Math.max(hp, v - dt * (v - hp > 24 ? 70 : 32)); ctx.fillStyle = '#fff'; ctx.fillRect(q.x - bw / 2 + bw * hp / GOU.HP, by, bw * (v - hp) / GOU.HP, 6); } } // 刚刚扣掉的那一段：先白色，再缩掉
      if (p.sh > 0) { ctx.fillStyle = '#a5d8ff'; ctx.fillRect(q.x - bw / 2, by + 6, bw * Math.min(1, (p.sh || GOU.SHIELD) / GOU.SHIELD), 2); }
      if (id === gou.lead) ctx.drawImage(gouBadge(), q.x - bw / 2 - 30, by - 13, 28, 28); // 领先的人：血条旁边有徽章
      const eats = eating.includes(id);
      const nm = (mine ? '我' : gouCut(pname(id), 5)) + (p.sh > 0 ? ' 🛡️' : '') + ((p.spd > 0 || p.sp) ? ' 👟' : '') + ((p.cl > 0 || p.c) ? ' ✨' : '') + ((p.ult || p.u) ? ' 😋' : '') + (eats ? ' 🍽️' : '') + (mine && gouBush(p.x, p.y) >= 0 ? ' 🌿躲着' : '') + (gouGone(id) > 2.5 ? ' 📡' : '');
      gouLabel(ctx, nm, q.x, by - 3, 12, mine ? '#ffd43b' : G.team && G.team[id] != null ? GOU_TC[G.team[id]] : '#fff', 'rgba(0,0,0,.75)');
      if (p.pull && p.pull.by) { const o = gouOf(p.pull.by); if (o) { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = -1; i <= 1; i++) { const sx = p.x + ux * 26 - uy * i * 17, sy = p.y + uy * 26 + ux * i * 17, L = i ? 44 : 70, a = P(sx, sy, 34), b = P(sx + ux * L, sy + uy * L, 34); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); } ctx.stroke(); ctx.lineCap = 'butt'; } } // 被拉过去：后面三条风线
      if (stun) { const s = P(p.x, p.y, gou.r3 ? 84 : 126); ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const aa = t / 220 + i * 2.1; ctx.fillText('💫', s.x + Math.cos(aa) * 20, s.y + 14 + Math.sin(aa) * 7); } }
    }
    for (const it of G.items || []) { if (gou.taken[it.i] || !GOU_IT[it.ty] || !GOU_IT[it.ty].hook) continue; const q = P(it.x, it.y, 70); gouLabel(ctx, `🪝 勾我 · ${GOU_IT[it.ty].n}`, q.x, q.y, 11, GOU_IT[it.ty].c, 'rgba(0,0,0,.8)'); }
    // 特效
    for (const e of gou.fx) {
      e.t += dt; ctx.globalAlpha = 1;
      if (e.k === 'txt') { const q = P(e.x, e.y + 40, 70); if (e.txt[0] === '-') q.x += 36; /* 扣血数字放旁边，不要叠在名字上 */ ctx.globalAlpha = Math.max(0, 1 - e.t / 0.9); ctx.font = `900 ${e.big ? 26 : 18}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(e.txt, q.x, q.y - e.t * 50); ctx.fillStyle = e.c; ctx.fillText(e.txt, q.x, q.y - e.t * 50); }
      else if (e.k === 'swing') { const c = P(e.x, e.y, 20), d = P(e.x + Math.cos(e.a) * 60, e.y + Math.sin(e.a) * 60, 20), a = Math.atan2(d.y - c.y, d.x - c.x); ctx.globalAlpha = Math.max(0, 1 - e.t / 0.2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.x, c.y, (GOU.P_RANGE + R - 8) * ku, a - GOU.P_ARC / 2, a + GOU.P_ARC / 2); ctx.stroke(); }
      else if (e.k === 'blink') { const k = Math.max(0, 1 - e.t / 0.4), a = P(e.x, e.y, 25), b = P(e.x2, e.y2, 25); ctx.globalAlpha = k * 0.75; ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 12 * k + 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.beginPath(); ctx.arc(a.x, a.y, R * ku * (1 + e.t * 2.5), 0, 7); ctx.stroke(); }
      else if (e.k === 'spark') { const q = P(e.x, e.y, 36), k = Math.max(0, 1 - e.t / 0.25), rr = (e.big ? 38 : 24) * ku * (0.6 + e.t * 4); ctx.globalAlpha = k; ctx.fillStyle = e.big ? '#ffd43b' : '#fff'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r2 = i % 2 ? rr * 0.4 : rr; ctx.lineTo(q.x + Math.cos(a) * r2, q.y + Math.sin(a) * r2); } ctx.fill(); }
      else if (e.k === 'ko') { const q = P(e.x, e.y, 10); ctx.globalAlpha = Math.max(0, 1 - e.t / 0.6); ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(q.x, q.y, (20 + e.t * 200) * ku, 0, 7); ctx.stroke(); }
      else if (e.k === 'ring') { const q = P(e.x, e.y, 20); ctx.globalAlpha = Math.max(0, 1 - e.t / 0.5); ctx.strokeStyle = e.c; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(q.x, q.y, (24 + e.t * 120) * ku, 0, 7); ctx.stroke(); }
    }
    ctx.globalAlpha = 1; gou.fx = gou.fx.filter(e => e.t < (e.k === 'txt' ? 0.9 : e.k === 'ko' ? 0.6 : e.k === 'spark' ? 0.25 : e.k === 'ring' ? 0.5 : 0.4));
    if (gou.red > 0) { ctx.fillStyle = `rgba(255,40,40,${Math.min(0.3, gou.red)})`; ctx.fillRect(0, 0, W, H); }
    if (m.eat && iAmIn) { ctx.fillStyle = 'rgba(80,20,0,.55)'; ctx.fillRect(0, 0, W, H); ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd8a8'; ctx.fillText('😋 你被吞了！' + (m.clk && m.ccd <= 0 ? ' 快按 ✨ 净化' : ''), W / 2, H * 0.3); }
    // HUD：左上自己的英雄 + 血 + 道具；右上这局时间；上面中间比分。刘海（safe-area）让开；横屏时倒数 / 比分放在摇杆跟按钮中间那条
    const sa = gou.sa || { t: 0, r: 0, b: 0, l: 0 }, land = gouLand(W, H), X0 = sa.l, Y0 = sa.t, cL = sa.l + 140, cR = W - sa.r - 180, cx = land ? (cL + cR) / 2 : W / 2, cw = land ? Math.max(220, Math.min(330, cR - cL - 10)) : 330;
    const left = Math.max(0, Math.ceil(gouRT(G) - Math.max(0, el))), dpr = Math.min(2, window.devicePixelRatio || 1), hh = Math.min(H, 132 + Y0), hd = gou.hd || (gou.hd = { c: document.createElement('canvas'), k: '' });
    const hv = hd.v || (hd.v = []); let hn = 0, hc = 0; const hp0 = x => { if (hv[hn] !== x) { hv[hn] = x; hc = 1; } hn++; }; // 上面那排的内容：没变就贴上一次画好的
    hp0(W); hp0(H); hp0(dpr); hp0(X0); hp0(Y0); hp0(sa.r); hp0(left); hp0(gouHero(G, me.id)); hp0(Math.round(m.hp * 2)); hp0(m.sh > 0 ? Math.ceil(m.sh) : 0); hp0(m.spd > 0 ? Math.ceil(m.spd) : 0); hp0(m.ult ? 1 : 0); hp0(m.cl > 0 ? 1 : 0); hp0(G.round); hp0(G.duel ? gouDuelLine(G) : G.team ? gouScore(G) : ''); hp0(G.ids.length); hp0(gou.lead || ''); hp0(G.lg ? golRs(G.lg).length : 0);
    { const by = G.duel ? gouByes(G) : GOU_NO; for (let i = 0; i < G.ids.length; i++) { const id = G.ids[i]; hp0(id); hp0((gouIn(G, id) ? 1 : 0) + (by.includes(id) ? 2 : 0) + (gouFace(id) ? 4 : 0) + ((G.wins || GOU_NO)[id] || 0) * 8); } }
    if (hc) { const w = Math.round(W * dpr), h = Math.round(hh * dpr); if (hd.c.width !== w || hd.c.height !== h) { hd.c.width = w; hd.c.height = h; } const q = hd.c.getContext('2d'); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.globalAlpha = 1; q.clearRect(0, 0, W, hh); hd.bx = gouHud(q, G, W, H, sa, land, left); }
    ctx.drawImage(hd.c, 0, 0, W, hh); const bx = gou.boxes = hd.bx.slice();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (iAmIn && G.ph === 'play' && el >= 0) { gouLook(ctx, G, W, H, P, sa, land, bx); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; }
    if (el < 0 && G.ph === 'play' && !golSup(G) && !(golShow(G) && el < -GOL.OFF)) {
      const rd = G.round || 1, k = land ? 0.8 : 1, bandY = bh => { const y0 = land ? H * 0.2 : H * 0.24; if (!iAmIn) return y0; const a = P(m.x, m.y, gou.r3 ? 132 : 198).y - 28, b = P(m.x, m.y, 0).y + 14, y = a < y0 + bh && b > y0 ? Math.min(b, H - bh - 8) : y0, c = gou.bdY; if (c && c.r === rd && c.h === H && Math.abs(c.y - y) < 26) return c.y; gou.bdY = { r: rd, h: H, y }; return y; } /* 牌子盖到自己就移去脚下面 */, f = n => `900 ${Math.round(n * k)}px sans-serif`;
      if (G.duel && G.stR && !golShow(G)) { // 单挑赛换轮：墙打开，赢的走出来
        const bh = 124 * k, y0 = bandY(bh), vs = gouVs(G), bye = gouByes(G); bx.push({ n: 'roundScore', x: land ? cx - cw / 2 - 10 : W * 0.04, y: y0, w: land ? cw + 20 : W * 0.92, h: bh });
        ctx.fillStyle = 'rgba(13,23,56,.74)'; ctx.beginPath(); if (land) ctx.roundRect(cx - cw / 2 - 10, y0, cw + 20, bh, 14); else ctx.roundRect(W * 0.04, y0, W * 0.92, bh, 14); ctx.fill();
        ctx.font = f(24); ctx.fillStyle = '#ffd43b'; ctx.fillText(`${G.fin ? '🏆 决赛' : `第 ${G.stage} 轮`} · ${Math.ceil(-el)} 秒后开打`, cx, y0 + 28 * k);
        ctx.font = f(vs.length > 2 ? 13 : 19); ctx.fillStyle = '#fff'; const ls = vs.length > 2 ? [vs.slice(0, 2).join('　'), vs.slice(2).join('　')] : [vs.join('　')]; ls.forEach((t2, i) => ctx.fillText(t2, cx, y0 + (62 + (i - (ls.length - 1) / 2) * 20) * k, land ? cw : W * 0.88));
        ctx.font = `800 ${land ? 11 : 13}px sans-serif`; ctx.fillStyle = '#ffe8a3'; ctx.fillText(G.fin ? '大家满血 · 三战两胜' : `墙打开，换对手 · 满血${bye.length ? ` · ${gouN4(bye[0])} 轮空` : ''}`, cx, y0 + 98 * k);
      } else if (rd > 1 && el < -3) { // 局跟局中间：上一局谁赢 + 比分
        const bh = 150 * k, y0 = bandY(bh); bx.push({ n: 'roundScore', x: land ? cx - cw / 2 - 10 : W * 0.15, y: y0, w: land ? cw + 20 : W * 0.7, h: bh });
        ctx.fillStyle = 'rgba(13,23,56,.74)'; if (land) { ctx.beginPath(); ctx.roundRect(cx - cw / 2 - 10, y0, cw + 20, bh, 14); ctx.fill(); } else ctx.fillRect(0, y0, W, bh);
        ctx.font = f(30); ctx.fillStyle = '#ffd43b'; ctx.fillText(G.duel ? `这一局：${gouRwName(G)}` : `第 ${rd - 1} 局：${gouRwName(G)}`, cx, y0 + 40 * k);
        gouScoreRows(ctx, G, y0 + 82 * k, { x: cx, w: land ? cw : W * 0.92 }, k); ctx.font = `800 ${land ? 11 : 13}px sans-serif`; ctx.fillStyle = '#ffe8a3'; ctx.fillText(`先赢 ${gouWinN(G)} 局的${G.team ? '队' : '人'}赢 · 大家满血重来`, cx, y0 + 120 * k);
      } else {
        const tips = G.lg && !G.fin ? [gouDuelLine(G), gouOpps(G, me.id).length ? `你的对手：${gouOpps(G, me.id).map(gouN4).join('、')}` : '👀 看他们打', ...(rd === 1 ? ['🪝 ⚡ 按住会转方向，放手才出', `每个人都会对到，${G.lg.q === 4 ? '前 4 名进四强' : G.lg.gr.length > 1 ? '每组前 2 进四强' : '前 2 名进决赛'}`] : [])] : G.duel ? (rd === 1 ? [G.fin ? '⚔️ 单挑 · 三战两胜' : `⚔️ 单挑赛 · 第 1 轮`, gouLane(G, me.id) >= 0 ? `你的对手：${gouN4(gouLanes(G)[gouLane(G, me.id)].find(o => o !== me.id))}` : gouByes(G).includes(me.id) ? '⏳ 你这轮轮空，直接进下一轮' : '👀 看他们打', '🪝 ⚡ 按住会转方向，放手才出', G.fin ? '没有道具、没有障碍' : '隔壁打不到你，赢了等墙打开'] : [gouDuelLine(G)]) : rd === 1 ? (G.pure ? [`⚔️ 纯对决 · 五局三胜`, G.team ? `你是 ${GOU_TN[G.team[me.id]] || '观众'}，同队打不到` : '最后站着的赢这局', '🪝 ⚡ 按住会转方向，放手才出', '没有道具、没有障碍，只靠走位'] : [`${GM.e} ${GM.n} · 五局三胜`, G.team ? `你是 ${GOU_TN[G.team[me.id]] || '观众'}，同队打不到` : '最后站着的赢这局', '🪝 ⚡ 按住会转方向，放手才出', '🌿 躲草丛敌人看不到你', '边缘的 😋 吞噬 ✨ 净化要用钩子勾']) : [`第 ${rd} 局 · ${gouScore(G)}`];
        const lh = land ? 18 : 22, td = (land ? 46 : 64) - lh * 0.72, me0 = iAmIn ? [P(m.x, m.y, 0), P(m.x, m.y, gou.r3 ? 132 : 198)] : null, sp = gouTipSpot(tips.length, { W, H, cx, cw, lh, td, ny: land ? H * 0.27 : H * 0.36, land, bx, me0 }), tc = sp.c, tw = sp.w, ny = sp.y, th = sp.n * lh + 10; // 不盖住自己、按钮、上面那排
        if (sp.n < tips.length) { const k = sp.n > 2 ? [0, 1, 2, 3].slice(0, sp.n) : sp.n > 1 ? [0, 2] : [2]; tips.splice(0, tips.length, ...k.map(i => tips[i]).filter(Boolean)); }
        ctx.font = f(land ? 72 : 84); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.5)'; bx.push({ n: 'count', x: tc - 30, y: ny - 34, w: 60, h: 68 }); ctx.strokeText(Math.ceil(-el), tc, ny); ctx.fillStyle = '#ffd43b'; ctx.fillText(Math.ceil(-el), tc, ny);
        ctx.font = `800 ${land ? 12 : 14}px sans-serif`;
        const ty0 = ny + (land ? 46 : 64); ctx.fillStyle = 'rgba(13,23,56,.72)'; bx.push({ n: 'tips', x: tc - tw / 2, y: ty0 - lh * 0.72, w: tw, h: th }); ctx.beginPath(); ctx.roundRect(tc - tw / 2, ty0 - lh * 0.72, tw, th, 12); ctx.fill(); ctx.fillStyle = '#fff'; tips.forEach((s, i) => ctx.fillText(s, tc, ty0 + i * lh, tw - 12));
      }
    }
    const deadB = G.ids.includes(me.id) && !iAmIn && G.ph === 'play' && el >= 0, sy = land ? H * 0.17 : Math.max(H * 0.17, Y0 + 138); // sy：中间那句话放哪里（直的要在头像下面，不要叠在头像上）
    if (G.ph === 'play' && el >= 0 && gou.fd && gou.fd.r === gou.round) { const L = gou.fd.L; for (let i = 0; i < L.length; i++) { const e = L[i]; e.t += dt; if (e.t > 3.2 || (land && i)) continue; const y = land ? Y0 + 42 : (deadB ? H * 0.22 + 62 : sy + 34) + i * 24; ctx.globalAlpha = Math.min(1, (3.2 - e.t) * 2.5) * (i ? 0.75 : 1); gouLabel(ctx, e.s, land ? W / 2 : cx, y + 8 - Math.max(0, 0.15 - e.t) * 60, i ? 13 : 15, e.c, 'rgba(0,0,0,.85)'); } ctx.globalAlpha = 1; }
    if (deadB) { const kb = m.lastBy && gou.fd && gou.fd.r === gou.round && gou.fd.v[me.id] ? `💀 被 ${gouCut(pname(m.lastBy), 5)} ${m.lastK === 'h' ? '🪝 勾倒' : m.lastK === 'u' ? '😋 吞掉' : '👊 打倒'}了，等下一局` : '💀 这局你倒下了，等下一局'; ctx.fillStyle = 'rgba(13,23,56,.7)'; if (land) { ctx.beginPath(); ctx.roundRect(cx - cw / 2, H * 0.22, cw, 44, 12); ctx.fill(); } else ctx.fillRect(0, H * 0.22, W, 44); ctx.fillStyle = '#fff'; ctx.font = '900 18px sans-serif'; ctx.fillText(!G.duel ? kb : G.lg && !(G.fin && G.pairs[0].includes(me.id)) ? golOutS(G) : gouByes(G).includes(me.id) ? '⏳ 你轮空，先看他们打' : G.fin && G.pairs[0].includes(me.id) ? kb : '👀 你出局了，看他们打', cx, H * 0.22 + 22); }
    else if (iAmIn && G.ph === 'play' && el >= 0 && gouLaneOver(G, me.id)) { const s = '✅ 你赢了！等隔壁打完'; ctx.font = '900 16px sans-serif'; ctx.fillStyle = 'rgba(13,23,56,.72)'; ctx.beginPath(); ctx.roundRect(cx - 115, sy - 17, 230, 34, 12); ctx.fill(); ctx.fillStyle = '#b2f2bb'; ctx.fillText(s, cx, sy); }
    else if (iAmIn && G.duel && G.ph === 'play' && el >= 0 && gouOpps(G, me.id).some(id => gouIn(G, id) && gouGone(id) >= GOU.ASK)) { const os = gouOpps(G, me.id).filter(id => gouIn(G, id)), o = os.find(id => gouGone(id) >= GOU.ASK), s = `📡 ${gouN4(o)} 断线了，再等 ${Math.max(1, Math.ceil(GOU.GONE + 0.5 - gouGone(o)))} 秒就算${os.length > 1 ? '他输' : '你赢'}`; ctx.font = '900 15px sans-serif'; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.roundRect(cx - 140, sy - 17, 280, 34, 12); ctx.fill(); ctx.fillStyle = '#ffe8a3'; ctx.fillText(s, cx, sy, 268); }
    else if (iAmIn && m.stun > 0 && el >= 0) { ctx.fillStyle = '#ffd43b'; ctx.font = '900 16px sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText('💫 晕了！', cx, sy); ctx.fillText('💫 晕了！', cx, sy); }
  }
  // ── 3D 场景 ──
  function gouFloorCanvas() { if (GM.my) return gou.fl || (gou.fl = gouMyFloor()); // 场地的地板：草坪 / 沙地条纹 + 小路 + 中间圆场 + 出生圈 + 小花
    const c = document.createElement('canvas'), k = 1024 / GOU.W, th = GM.th; c.width = 1024; c.height = Math.round(GOU.H * k); const x = c.getContext('2d'); x.scale(k, k);
    for (let i = 0; i < GOU.W; i += 70) { x.fillStyle = th.s[(i / 70) % 2]; x.fillRect(i, 0, 70, GOU.H); }
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(25,40,20,.18)' : 'rgba(255,245,200,.13)'; x.fillRect(rnd() * GOU.W, rnd() * GOU.H, 3 + rnd() * 6, 2 + rnd() * 3); }
    x.strokeStyle = th.path; x.lineCap = 'round'; x.lineWidth = 50; x.globalAlpha = 0.8;
    for (const [px, py] of [[170, 170], [1230, 170], [170, 930], [1230, 930], [140, 550], [1260, 550]]) { x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + 700) / 2 + (py - 550) * 0.25, (py + 550) / 2 - (px - 700) * 0.1, 700, 550); x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = th.plaza; x.beginPath(); x.arc(700, 550, 215, 0, 7); x.fill();
    x.strokeStyle = 'rgba(80,70,60,.55)'; x.lineWidth = 3; for (const r of [100, 158, 215]) { x.beginPath(); x.arc(700, 550, r, 0, 7); x.stroke(); }
    for (let i = 0; i < 28; i++) { const a = i * Math.PI * 2 / 28; x.beginPath(); x.moveTo(700 + Math.cos(a) * 100, 550 + Math.sin(a) * 100); x.lineTo(700 + Math.cos(a) * 215, 550 + Math.sin(a) * 215); x.stroke(); }
    x.strokeStyle = '#d9b25f'; x.lineWidth = 10; x.beginPath(); x.arc(700, 550, 96, 0, 7); x.stroke();
    for (const [px, py] of GOU_SPAWN) { x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(px, py, 44, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,240,200,.45)'; x.lineWidth = 4; x.stroke(); }
    for (const [bx, by, br] of GM.bush) { x.fillStyle = 'rgba(20,60,25,.45)'; x.beginPath(); x.arc(bx, by, br + 8, 0, 7); x.fill(); }
    for (let i = 0; i < 260; i++) { const u = rnd() * GOU.W, v = rnd() * GOU.H; if (Math.hypot(u - 700, v - 550) < 240) continue; x.fillStyle = ['#fff7a8', '#ffffff', '#ffb3c7', '#c3b5ff'][i % 4]; x.beginPath(); x.arc(u, v, 3 + rnd() * 2.5, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 46; x.strokeRect(0, 0, GOU.W, GOU.H);
    return c;
  }
  function gou3Drop() { const r3 = gou && gou.r3; if (!r3) return; for (const o of Object.values(r3.pl)) gou3HeroOff(o); r3.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); m.dispose(); } }); for (const q of Object.values(r3.gg || {})) q.forEach(x => x.dispose()); try { r3.renderer.dispose(); r3.renderer.domElement.remove(); } catch {} gou.r3 = null; }
  function gou3Off() { if (!gou || !gou.r3) return; gou3Drop(); gou.no3d = 1; gou.cam = null; fx.toast('手机有点卡，换成 2D 画面（比较顺）'); }
  const gouPR = q => Math.min(skRatio(q), [1.5, 1.25, 1][q]); // 3D 那层几倍像素（字和血条在另一层，照样 2 倍）
  function gouMerge(L) { // [几何, 物件（位置 / 大小 / 角度）] 一堆 → 一个几何：不会动的东西一次画完
    const T = THREE, P = [], N = [], I = [], v = new T.Vector3(), nm = new T.Matrix3(); let b = 0;
    for (const [g, o] of L) { o.updateMatrix(); nm.getNormalMatrix(o.matrix); const p = g.attributes.position, n = g.attributes.normal, x = g.index; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); } for (let i = 0, c = x ? x.count : p.count; i < c; i++) I.push(b + (x ? x.getX(i) : i)); b += p.count; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
  function gou3Init() { // 起 3D 场地：地板、石头矮墙 + 火把、场外树林、会挡人的大石头、草丛
    if (!gou || gou.r3 || gou.mk3 || gou.no3d || !window.THREE) return; let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: skAA(), powerPreference: 'high-performance' }); } catch { gou.no3d = 1; return; } gou.mk3 = { renderer, g: gou3InitG(renderer) }; // 还没做好：gou.r3 是空的，先看 2D
  }
  function gou3Step() { // 每一格做十几毫秒，做好才有 gou.r3（以前一次做完，慢的手机停一下）。跟着游戏的画格走，离开就停
    const q = gou.mk3; let d = 0; try { d = wkSlice(q.g); } catch (e) { console.error('gou3Init', e); gou.mk3 = null; gou.r3 = null; gou.no3d = 1; q.renderer.dispose(); return; } if (d) gou.mk3 = null;
  }
  function* gou3InitG(renderer) {
    const T = THREE;
    renderer.setPixelRatio(gouPR(0));
    const scene = new T.Scene(), sky = 0x14202e; scene.background = new T.Color(sky); scene.fog = new T.Fog(sky, 1500, 3400);
    const cam = new T.PerspectiveCamera(50, 1, 10, 7000);
    scene.add(new T.HemisphereLight(0xfff4e2, 0x8f86c8, 1.1));
    const sun = new T.DirectionalLight(0xfff1dd, 2.4); sun.position.set(-500, 1300, 800); scene.add(sun);
    const grad = new T.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, T.RedFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true; // 卡通三层光
    const W = GOU.W, H = GOU.H, L = c => new T.MeshLambertMaterial({ color: c });
    const outside = new T.Mesh(new T.PlaneGeometry(W + 3000, H + 3000), L(GM.th.out)); outside.rotation.x = -Math.PI / 2; outside.position.set(W / 2, -3, H / 2); outside.material.depthWrite = false; outside.renderOrder = -1; scene.add(outside); // 先画、不写深度：两层地只差 3，竖屏停住不动时外面这层会抢到草地前面（一条条横纹 / 整块变深色）
    yield; const tex = new T.CanvasTexture(gouFloorCanvas()); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const floor = new T.Mesh(new T.PlaneGeometry(W, H), GM.my ? myFlat(tex) : new T.MeshLambertMaterial({ map: tex })); if (GM.my) { floor.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(12).fill(1), 3)); outside.visible = false; } floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, H / 2); scene.add(floor);
    yield; const my = GM.my ? yield* gouMy3(scene) : null, RK = my ? [] : GM.rocks, BU = my ? [] : GM.bush; // 🇲🇾 自己有一整套布景：下面的墙、火把、树、石头、草丛都不做
    yield; // 石头矮墙 + 柱子 + 四个角的火把
    const stone = new T.MeshLambertMaterial({ color: 0x8e8a80 }), cap = L(0xb3ada0), wallH = 30, th = 26;
    const at = (x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); return o; }, stat = (L, mat) => { if (!L.length) return; const m = new T.Mesh(gouMerge(L), mat); scene.add(m); L.forEach(q => q[0].dispose()); }, wl = [], box = (w, h, d, x, y, z) => wl.push([new T.BoxGeometry(w, h, d), at(x, y, z)]);
    box(W + th * 2, wallH, th, W / 2, wallH / 2, -th / 2); box(W + th * 2, wallH, th, W / 2, wallH / 2, H + th / 2); box(th, wallH, H, -th / 2, wallH / 2, H / 2); box(th, wallH, H, W + th / 2, wallH / 2, H / 2); stat(my ? [] : wl, stone);
    const flame = new T.MeshBasicMaterial({ color: 0xffb347 }), glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,200,90,1)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    const pls = [], pillar = (x, z, torch) => { pls.push([x, z]); if (torch) { const f = new T.Mesh(new T.ConeGeometry(8, 22, 8), flame); f.position.set(x, 84, z); scene.add(f); const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); gl.scale.set(90, 90, 1); gl.position.set(x, 86, z); scene.add(gl); } };
    for (let x = 0; x <= W && !my; x += 350) { pillar(x, -th / 2, x === 0 || x >= W); pillar(x, H + th / 2, x === 0 || x >= W); }
    for (let z = 275; z < H && !my; z += 275) { pillar(-th / 2, z); pillar(W + th / 2, z); }
    const inst = (geo, mat, list, f) => { const im = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D(); list.forEach((q, i) => { f(o, q); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.visible = list.length > 0; scene.add(im); return im; }; // 一样的东西一次画完（手机比较顺）
    inst(new T.BoxGeometry(44, 64, 44), stone, pls, (o, [x, z]) => o.position.set(x, 32, z)); inst(new T.BoxGeometry(52, 8, 52), cap, pls, (o, [x, z]) => o.position.set(x, 68, z));
    yield; // 场外的树
    const trunk = L(0x6b4a2b), leafA = new T.MeshToonMaterial({ color: 0x2f8f46, gradientMap: grad }), leafB = new T.MeshToonMaterial({ color: 0x3fae55, gradientMap: grad });
    const coneA = new T.ConeGeometry(48, 90, 8, 1, true), coneB = new T.ConeGeometry(36, 70, 8, 1, true), trunkG = new T.CylinderGeometry(8, 11, 50, 6, 1, true); // 底面从上面看不到，不做
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const trees = []; for (let i = my ? 70 : 0; i < 70; i++) { let x, z; do { x = -700 + rnd() * (W + 1400); z = -600 + rnd() * (H + 1200); } while (x > -110 && x < W + 110 && z > -110 && z < H + 110); trees.push([x, z, 0.8 + rnd() * 0.7]); }
    const treeI = [[trunkG, trunk, 25], [coneA, leafA, 85], [coneB, leafB, 135]].map(([geo, mat, y]) => inst(geo, mat, trees, (o, [x, z, k]) => { o.position.set(x, y * k, z); o.scale.setScalar(k); })); treeI.forEach(q => { q.frustumCulled = false; }); // 看不看得到由 gou3Cull 自己算；three.js 只记第一格的范围，不关掉会整片树一起不见
    yield; // 大石头：有棱有角 + 顶上一点青苔；大颗的长出发光水晶
    const moss = new T.MeshToonMaterial({ color: 0x5b9e45, gradientMap: grad }), crystal = new T.MeshToonMaterial({ color: 0x7ee8fa, emissive: 0x1d6f84, gradientMap: grad }), rockM = new T.MeshToonMaterial({ color: GM.th.rock, gradientMap: grad });
    const rk = [], ms = [], cy = [];
    for (const [rx, ry, rr] of RK) {
      const geo = new T.IcosahedronGeometry(rr, 1), pa = geo.attributes.position;
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), f = 1 + 0.14 * Math.sin(x * 0.21 + y * 0.37 + z * 0.53 + rx + ry); pa.setXYZ(i, x * f, y * f * 0.78, z * f); }
      geo.computeVertexNormals();
      rk.push([geo, at(rx, rr * 0.5, ry)]);
      const mo = at(rx - rr * 0.1, rr * 0.5 + rr * 0.45, ry - rr * 0.05); mo.scale.y = 0.6; ms.push([new T.SphereGeometry(rr * 0.7, 12, 6, 0, Math.PI * 2, 0, Math.PI / 3.2), mo]);
      if (rr > 60) for (let i = 0; i < 5; i++) { const a = i * 1.3, c = at(rx + Math.cos(a) * 14, rr * 1.1 + 10, ry + Math.sin(a) * 14); c.rotation.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); cy.push([new T.ConeGeometry(7, 34 + i * 6, 5), c]); }
    }
    stat(rk, rockM); stat(ms, moss); stat(cy, crystal);
    yield; // 草丛：一团一团的叶子；自己躲进去那团会变透明
    const bushG = new T.IcosahedronGeometry(1, 1), BC = [0x37a048, 0x2f8f3f], bM = new T.MeshToonMaterial({ gradientMap: grad }), bF = new T.MeshToonMaterial({ gradientMap: grad, transparent: true, opacity: 0.4, depthWrite: false }), bN = BU.length * 7, bm = [];
    BU.forEach(([bx, by, br], i) => { for (let k = 0; k < 7; k++) { const a = k * 0.9 + i, d = k ? br * 0.5 : 0, r0 = br * (k ? 0.5 : 0.62), m = at(bx + Math.cos(a) * d, r0 * 0.55, by + Math.sin(a) * d); m.scale.set(r0, r0 * 0.75, r0); m.updateMatrix(); bm.push(m.matrix); } });
    const bAll = new T.InstancedMesh(bushG, bM, Math.max(1, bN)), bOne = new T.InstancedMesh(bushG, bF, 7); bAll.count = bN; bm.forEach((m, k) => { bAll.setMatrixAt(k, m); bAll.setColorAt(k, new T.Color(BC[((k / 7) | 0) % 2])); }); bOne.visible = false; bAll.visible = bN > 0; bAll.frustumCulled = bOne.frustumCulled = false; scene.add(bAll); scene.add(bOne);
    const bushes = my ? my.bushes : { hid: -1, show(v, mb) { bAll.userData.on = v; bOne.visible = v && mb >= 0; if (mb === this.hid) return; this.hid = mb; if (mb >= 0) { for (let k = 0; k < 7; k++) bOne.setMatrixAt(k, bm[mb * 7 + k]); bOne.instanceMatrix.needsUpdate = true; bF.color.set(BC[mb % 2]); } } }; // 自己躲的那团变透明，其他的一次画完
    const culls = my ? [] : [gou3CullOf(treeI, 1, trees.map(([x, z, k]) => [x, 85 * k, z, 100 * k])), gou3CullOf([bAll], 7, GM.bush.map(([x, z, q]) => [x, q * 0.35, z, q * 1.15]))]; // 看不到的树和草丛不画
    scene.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); // 到这里为止的都不会动：不用每格重算位置
    yield; // 瞄准线（自己的黄色 / 闪现蓝色 + 别人的淡色）
    const dash = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 40); return c; })();
    const stripGeo = new T.PlaneGeometry(14, 1); stripGeo.rotateX(-Math.PI / 2); stripGeo.translate(0, 0, 0.5);
    const mkStrip = col => { const t = new T.CanvasTexture(dash); t.wrapT = T.RepeatWrapping; t.repeat.set(1, GOU.H_RANGE / 36); const mm = new T.Mesh(stripGeo, new T.MeshBasicMaterial({ color: col, map: t, transparent: true, opacity: 0.9, depthWrite: false })); mm.scale.z = GOU.H_RANGE; mm.visible = false; mm.renderOrder = 2; scene.add(mm); return mm; };
    renderer.domElement.className = 'gou3d';
    gou.r3 = { renderer, scene, cam, grad, pl: {}, hk: [], it: {}, aims: [], q: skSoft() ? 2 : 0, my, floor, bushes, culls, myAim: mkStrip(0xffd43b), mkStrip, W: 0, H: 0, T, glowTex };
    const cv = $('#gouCv'); if (cv) cv.insertBefore(renderer.domElement, cv.firstChild);
    const r3 = gou.r3; r3.wait = 1;
    // 下面这些不急着现在要：一次做一件，中间让画面先走，按开始才不会停很久。道具排在最后一击前面：那一步会把场景里藏着的全部先编好，第一次出道具才不会卡一下
    // 前面几件（自己的人、地板、材质）做好之前先继续画 2D（r3.wait），第一格 3D 才不会全部挤在一起；已经开打就不等
    const mk = id => () => { const q = gouG(); if (!q || !q.ids.includes(id) || r3.pl[id]) return; const o = (r3.pl[id] = gou3Hero(id, gouHero(q, id), q.team ? q.team[id] : null)); gou3Show(o, false); }, G0 = gouG();
    const todo = [mk(me.id), () => renderer.initTexture(tex), () => renderer.compile(scene, cam), () => {}, () => { r3.wait = 0; const o = r3.pl[me.id], q = gouG(); if (o && q && q.ph === 'pick') o.c.set('cheer', { once: true, then: 'aim' }); }, ...gouGearPic(), ...GOU_HK.map(k => () => gouGearGeo(k)), ...(G0 ? G0.ids : []).map(mk), () => { if (!r3.hk.length) r3.hk.push(gou3HookObj()); }, ...Object.keys(GOU_IT).map(ty => () => { gou3ItemGet(ty); renderer.initTexture(gou.r3.itTex[ty]); }), gouKoPre];
    const go = () => { if (!gou || gou.r3 !== r3) return; const f = todo.shift(); if (!f) return; try { f(); } catch (e) { console.error('gou3Init', e); } setTimeout(go, 40); }; setTimeout(go, 40);
  }
  // ── 四套钩子装备：身体是玩家自己的人物，选的是「背什么、甩什么」。单位：1 = 人物身高，钩子朝 +z ──
  function gouHookB(hk, b) { // 钩子头（拿在手上、飞出去是同一个）；原点 = 接绳子的地方
    const met = '#d5dbef', gold = '#ffc93c', ink = '#3b2f55';
    if (hk === 'yan') { b.lathe([[0, 0], [0.05, 0], [0.075, 0.04], [0.075, 0.1], [0.045, 0.14], [0.045, 0.2]], '#59b34a', { rx: Math.PI / 2, n: 10 }); b.tor(0.055, 0.018, gold, { z: -0.04, ry: Math.PI / 2, n: 6, m: 12 }); // 三根辣椒爪
      for (let i = 0; i < 3; i++) b.at({ z: 0.17, rz: i * 2.094 }, q => q.tube([[0, 0, 0], [0, 0.11, 0.04], [0, 0.17, 0.13], [0, 0.13, 0.24], [0, 0.04, 0.3]], t => 0.052 * (1 - t * 0.86) + 0.005, t => '#ff4a2e', { n: 7, gl: 1 })); b.sph(0.06, '#ff8a3c', { z: 0.2, n: 9, m: 6, gl: 1 });
    } else if (hk === 'teng') { b.tor(0.045, 0.016, met, { ry: Math.PI / 2, n: 6, m: 12 }); b.tube([[0, 0, 0.04], [0, 0, 0.3], [0, 0.03, 0.38], [0, 0.11, 0.42], [0, 0.2, 0.37], [0, 0.21, 0.28]], t => 0.034 - (t > 0.85 ? 0.02 : 0), met, { n: 8, gl: 1 }); b.lathe([[0.055, 0], [0, 0.12]], met, { y: 0.21, z: 0.28, rx: -1.57, n: 8, gl: 1 }); b.lathe([[0, -0.1], [0.075, -0.05], [0.09, 0.02], [0.05, 0.1], [0, 0.12]], (x, y) => (y > 0.012 ? '#ffffff' : '#ff5a4c'), { z: 0.12, rx: Math.PI / 2, n: 14, gl: 1 }); // 大鱼钩 + 浮标 + 叶子
      for (const s of [-1, 1]) b.ext([[0, 0], [0.05, 0.05], [0.14, 0.06], [0.22, 0], [0.14, -0.05], [0.05, -0.04]], 0.016, '#7ed957', { x: s * 0.02, z: 0.02, ry: s > 0 ? -0.5 : Math.PI + 0.5, r: 0.005 });
    } else if (hk === 'tie') { b.box(0.13, 0.13, 0.1, '#ffb52e', { z: 0.02, r: 0.03 }); const U = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; U.push([Math.cos(a) * 0.15, 0, 0.24 + Math.sin(a) * 0.15]); } U.unshift([-0.15, 0, 0.36]); U.push([0.15, 0, 0.36]); b.tube(U, 0.068, '#3f8cff', { n: 9, gl: 0.8 }); for (const s of [-1, 1]) { b.cyl(0.074, 0.074, 0.1, '#ffffff', { x: s * 0.15, z: 0.38, rx: Math.PI / 2, n: 12, gl: 1 }); b.ext([[0, 0], [0.05, 0.02], [0.03, 0.05], [0.09, 0.09], [0.02, 0.07], [0.04, 0.04]], 0.015, '#ffe14d', { x: s * 0.15 - 0.03, z: 0.45, y: -0.03, rx: 1.57, s: 1.1, r: 0.004 }); } // 大磁铁
    } else { const P = []; for (let i = 0; i <= 14; i++) { const a = -2.2 + i / 14 * 4.4; P.push([Math.sin(a) * 0.24, 0.24 - Math.cos(a) * 0.24]); } for (let i = 14; i >= 0; i--) { const a = -2.2 + i / 14 * 4.4, k = 0.205 - 0.075 * Math.cos(a / 2.2 * 1.57); P.push([Math.sin(a) * k, 0.24 - Math.cos(a) * k + 0.02 * Math.cos(a / 2.2 * 1.57)]); } b.ext(P, 0.075, '#ffd84d', { z: 0.02, rx: Math.PI / 2, r: 0.014, gl: 1 }); for (const q of [-1, 1]) b.sph(0.034, '#ffd84d', { x: q * 0.18, z: 0.39, n: 8, m: 5, gl: 1 }); b.ext([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const r = i % 2 ? 0.045 : 0.1, a = i * 0.6283; return [Math.sin(a) * r, Math.cos(a) * r]; }), 0.05, '#b58bff', { z: 0.27, rx: Math.PI / 2, r: 0.012, gl: 0.6 }); b.tor(0.04, 0.016, '#b58bff', { ry: Math.PI / 2, n: 6, m: 12 }); } // 月亮弯钩 + 星
    return b;
  }
  function gouBackB(hk, b) { // 背上的装备：轮廓要一眼分得出来
    const met = '#d5dbef', gold = '#ffc93c', ink = '#3b2f55', wood = '#c98a55';
    if (hk === 'yan') b.at({ x: -0.16, y: 0.1, z: -0.17, rz: 0.42, rx: -0.12 }, q => { // 辣椒火箭：肥肥一根斜斜伸到肩膀上面
      q.tube([[0.1, -0.52, 0.02], [0.05, -0.4, 0], [0.01, -0.22, 0], [0, 0, 0], [0, 0.2, 0], [0, 0.34, 0]], t => 0.03 + 0.15 * Math.sin(Math.min(1, t * 1.25) * 1.57), '#ff4a2e', { n: 12, gl: 1 }); q.lathe([[0.2, -0.02], [0.215, 0.04], [0.16, 0.11], [0.06, 0.15], [0, 0.16]], '#4fae44', { y: 0.32, n: 12, gl: 0.5 }); q.tube([[0, 0.45, 0], [0.02, 0.56, 0], [0.09, 0.64, 0]], 0.035, '#3d8f3a', { n: 7 }); q.tor(0.185, 0.026, gold, { y: 0.1, rx: Math.PI / 2, n: 6, m: 18 }); q.tor(0.15, 0.024, gold, { y: -0.16, rx: Math.PI / 2, n: 6, m: 16 });
      for (const s of [-1, 1]) q.at({ x: s * 0.2, y: -0.12 }, k => { k.lathe([[0.075, -0.16], [0.05, -0.08], [0.06, 0], [0.06, 0.14], [0, 0.22]], (x, y) => (y < -0.07 ? ink : '#ffb52e'), { n: 10, gl: 0.6 }); k.lathe([[0, -0.36], [0.04, -0.26], [0.055, -0.16]], '#ff8a2e', { n: 8, ol: 0.5 }); }); });
    else if (hk === 'teng') { // 竹篓 + 长长的钓竿
      b.lathe([[0, -0.2], [0.15, -0.2], [0.19, -0.12], [0.21, 0.02], [0.17, 0.13], [0.19, 0.17], [0.16, 0.18], [0.13, 0.12], [0, 0.1]], (x, y, z) => ((Math.floor((Math.atan2(x, z) + 3.15) * 3.5) + Math.floor((y + 1) * 14)) % 2 ? '#e2b26a' : wood), { z: -0.2, y: -0.02, n: 22 }); b.at({ z: -0.2, y: 0.12 }, q => { for (const [x, z, r] of [[0.05, 0, 0.5], [-0.05, 0.03, -0.4]]) { q.sph(0.07, r > 0 ? '#6fc7f2' : '#ff9e7a', { x, y: 0.09, z, sy: 1.6, sx: 0.8, n: 9, m: 6, rz: r * 0.5, gl: 1 }); q.ext([[0, 0], [0.07, 0.1], [0, 0.06], [-0.07, 0.1]], 0.025, r > 0 ? '#6fc7f2' : '#ff9e7a', { x: x - r * 0.12, y: 0.17, z, rz: r * 0.5, r: 0.008 }); } });
      b.tube([[0.3, -0.42, -0.08], [0, 0.1, -0.3], [-0.3, 0.62, -0.36], [-0.48, 0.92, -0.3], [-0.6, 1.06, -0.14]], t => 0.036 - t * 0.024, t => '#7fbf4d', { n: 7 }); for (const [x, y, z] of [[0.15, -0.16, -0.19], [-0.15, 0.36, -0.33], [-0.3, 0.62, -0.36]]) b.sph(0.04, '#5a9a3a', { x, y, z, sy: 0.7, n: 8, m: 5 }); b.cyl(0.085, 0.085, 0.09, met, { x: 0.13, y: -0.12, z: -0.29, rx: 1.57, n: 14, gl: 1 }); b.cyl(0.03, 0.03, 0.13, '#ff5a4c', { x: 0.13, y: -0.12, z: -0.3, rx: 1.57, n: 8 }); b.ext([[0, 0], [0.06, 0.06], [0.18, 0.07], [0.28, 0], [0.18, -0.06], [0.06, -0.05]], 0.018, '#8ee06a', { x: -0.46, y: 0.88, z: -0.3, rz: 0.2, r: 0.005 }); b.ext([[0, 0], [0.06, 0.06], [0.18, 0.07], [0.28, 0], [0.18, -0.06], [0.06, -0.05]], 0.018, '#7ed957', { x: -0.42, y: 0.8, z: -0.32, rz: 2.7, r: 0.005 });
    } else if (hk === 'tie') { // 电缆绞盘：横放的大线轴 + 齿轮
      b.box(0.34, 0.34, 0.1, '#ffb52e', { z: -0.08, r: 0.04 }); b.cyl(0.17, 0.17, 0.46, (x, y) => (Math.floor((y + 1) * 26) % 2 ? '#4a4568' : '#6b6590'), { y: 0.02, z: -0.27, rz: 1.57, n: 16, r: 0.01 }); for (const s of [-1, 1]) { b.cyl(0.27, 0.27, 0.06, '#3f8cff', { x: s * 0.26, y: 0.02, z: -0.27, rz: 1.57, n: 20, gl: 0.6 }); b.cyl(0.13, 0.13, 0.05, '#ffffff', { x: s * 0.31, y: 0.02, z: -0.27, rz: 1.57, n: 14 }); b.ext(Array.from({ length: 20 }, (_, i) => { const r = i % 4 < 2 ? 0.1 : 0.074, a = i * 0.314; return [Math.sin(a) * r, Math.cos(a) * r]; }), 0.05, gold, { x: s * 0.35, y: 0.02, z: -0.27, ry: 1.57, r: 0.012, gl: 0.6 }); }
      b.tube([[0.16, 0.2, -0.24], [0.17, 0.62, -0.26]], 0.018, met, { n: 6 }); b.sph(0.055, '#ff5a4c', { x: 0.17, y: 0.66, z: -0.26, n: 9, m: 6, gl: 1 }); b.box(0.12, 0.2, 0.12, ink, { x: -0.16, y: 0.34, z: -0.22, r: 0.02 }); b.cyl(0.05, 0.05, 0.08, met, { x: -0.16, y: 0.48, z: -0.22, n: 10 });
    } else { // 大月亮：两个尖角从肩膀两边翘起来，挂着星星
      const P = []; for (let i = 0; i <= 20; i++) { const a = -2.15 + i / 20 * 4.3; P.push([Math.sin(a) * 0.56, -Math.cos(a) * 0.56]); } for (let i = 20; i >= 0; i--) { const u = -1 + i / 10, a = u * 2.15, k = 0.505 - 0.15 * Math.cos(u * 1.57); P.push([Math.sin(a) * k, -Math.cos(a) * k + 0.03 * Math.cos(u * 1.57)]); } b.ext(P, 0.1, '#ffd84d', { y: 0.24, z: -0.16, r: 0.02, gl: 1 }); for (const q of [-1, 1]) b.sph(0.045, '#ffd84d', { x: q * 0.446, y: 0.53, z: -0.16, n: 9, m: 6, gl: 1 }); for (const [x, y, r] of [[-0.2, -0.16, 0.05], [0.12, -0.2, 0.035], [0.3, -0.04, 0.045], [-0.34, 0.06, 0.035]]) b.cyl(r, r, 0.02, '#f0b32e', { x, y, z: -0.215, rx: 1.57, n: 12, ol: 0 });
      const st = r => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const k = i % 2 ? r * 0.46 : r, a = i * 0.6283; return [Math.sin(a) * k, Math.cos(a) * k]; }); for (const [x, y, l, c] of [[-0.47, 0.54, 0.2, '#b58bff'], [0.47, 0.54, 0.14, '#8fd8ff']]) { b.tube([[x, y, -0.16], [x * 1.04, y - l, -0.16]], 0.012, met, { n: 5 }); b.ext(st(0.1), 0.05, c, { x: x * 1.04, y: y - l - 0.08, z: -0.16, r: 0.014, gl: 0.6 }); } b.ext(st(0.17), 0.08, '#8b5cf6', { y: -0.02, z: -0.25, r: 0.02, gl: 0.6 }); }
    return b;
  }
  const GOU_CH = 98; // 人物身高（场地单位）
  const gouAttach = (o, k, hk, bg, hg, mats) => { const b = skMesh(bg, { mats, keep: 1 }), h = skMesh(hg, { mats, keep: 1 }); b.g.scale.setScalar(k); h.g.scale.setScalar(k * 1.1); h.g.rotation.x = Math.PI / 2; o.back.add(b.g); o.hr.add(h.g); return { b, h }; };
  const gouGearGeo = hk => { const r3 = gou.r3, c = r3.gg || (r3.gg = {}); return c[hk] || (c[hk] = [gouBackB(hk, skB()).geo(), gouHookB(hk, skB()).geo()]); };
  function gouGearPic() { // 选钩子的卡片用：把四套装备各拍一张小图（只拍一次）。回传一件一件的工作，四张都好了才换上去
    const r3 = gou && gou.r3; if (!r3 || GOU_HK.every(k => GOU_HERO[k].img)) return []; const T = r3.T, S = 192, rt = new T.WebGLRenderTarget(S, S, { samples: 4 }), px = new Uint8Array(S * S * 4), lut = Array.from({ length: 256 }, (_, i) => Math.round(255 * (i < 1 ? 0 : 1.055 * Math.pow(i / 255, 1 / 2.4) - 0.055)));
    const one = k => { const sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 20), ms = skMats(0.018), [bg, hg] = gouGearGeo(k), b = skMesh(bg, { mats: ms, keep: 1 }).g, h = skMesh(hg, { mats: ms, keep: 1 }).g; sc.add(new T.HemisphereLight(0xfff4e2, 0x8f86c8, 1.1)); const sun = new T.DirectionalLight(0xfff1dd, 2.4); sun.position.set(-2.4, 4.5, 3); sc.add(sun);
      b.position.set(0.12, -0.12, -0.2); b.rotation.y = 3.5; b.scale.setScalar(0.78); h.position.set(-0.32, -0.42, 0.5); h.rotation.set(-0.75, 0.75, 0); h.scale.setScalar(1.25); sc.add(b); sc.add(h); cam.position.set(0, 0.35, 3.7); cam.lookAt(0, 0.02, 0);
      r3.renderer.setRenderTarget(rt); r3.renderer.setClearColor(0, 0); r3.renderer.clear(); r3.renderer.render(sc, cam); r3.renderer.readRenderTargetPixels(rt, 0, 0, S, S, px); r3.renderer.setRenderTarget(null);
      const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S); for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) { const a = (y * S + i) * 4, d = ((S - 1 - y) * S + i) * 4; for (let q = 0; q < 3; q++) im.data[d + q] = lut[px[a + q]]; im.data[d + 3] = px[a + 3]; } x.putImageData(im, 0, 0); pic[k] = c.toDataURL(); ms.forEach(m => m.dispose()); }, pic = {};
    return [...GOU_HK.map(k => () => one(k)), () => { rt.dispose(); if (GOU_HK.some(k => !pic[k])) return; for (const k of GOU_HK) GOU_HERO[k].img = pic[k]; document.querySelectorAll('[data-gouhero]').forEach(b => { const i = b.querySelector('i'); if (i) i.innerHTML = `<img src="${GOU_HERO[b.dataset.gouhero].img}" alt="">`; }); }];
  }
  function gou3Hero(id, hk, team) { // 玩家自己的人物 + 选的钩子装备（背上一件、右手拿着钩子）
    const T = THREE, r3 = gou.r3, g = new T.Group(), c = chx3(id, { h: GOU_CH, even: true, team, ring: false, lod: id === me.id ? 0 : 1 }), mats = skMats(1.5), [bg, hg] = gouGearGeo(hk), a = gouAttach(c, GOU_CH, hk, bg, hg, mats); r3.scene.add(g); r3.scene.add(c.g);
    const ring = new T.Mesh(r3.ringG || (r3.ringG = new T.RingGeometry(33, 40, 40)), new T.MeshBasicMaterial({ color: 0xffd43b, transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.4; g.add(ring);
    const shield = new T.Mesh(r3.bubG || (r3.bubG = new T.SphereGeometry(66, 24, 16)), new T.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.26, depthWrite: false })); shield.position.y = 48; shield.visible = false; g.add(shield);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: r3.glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xff922b })); glow.scale.set(130, 130, 1); glow.position.y = 48; glow.visible = false; g.add(glow); // 有 😋 / ✨ 的时候身上发光
    ring.material.visible = false; /* 由 gou3Batch 一次画完 */ return { g, c, rig: c.g, gear: a.b.g, hook: a.h.g, ring, shield, glow, mats, hk, id, team, lx: null, ly: null, wk: 0, fd: 1, ko: 0 };
  }
  function gou3CullOf(im, per, at) { // 一次画一大群的东西：at = 每组的中心和半径，per = 一组几个
    return { im, per, at, sig: -1, m: im.map(q => q.instanceMatrix.array.slice()), c: im.map(q => q.instanceColor && q.instanceColor.array.slice()) };
  }
  function gou3Cull(r3, cam) { // 只留镜头看得到的，往前排；看到的没变就什么都不传
    const T = r3.T, F = r3.fr || (r3.fr = new T.Frustum()); cam.updateMatrixWorld(); F.setFromProjectionMatrix((r3.pm || (r3.pm = new T.Matrix4())).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    if (r3.my) gouMyCull(r3); const V = r3.vis || (r3.vis = []);
    for (const q of r3.culls) {
      const bush = q.per === 7, on = !bush || q.im[0].userData.on; let n = 0, h = 7; if (on) for (let i = 0; i < q.at.length; i++) { const a = q.at[i]; if ((bush && i === r3.bushes.hid) || !gou3See(r3, a[0], a[1], a[2], a[3])) continue; V[n++] = i; h = (h * 31 + i + 1) | 0; }
      if (h === q.sig) continue; q.sig = h; const p = q.per;
      q.im.forEach((im, k) => { const M = im.instanceMatrix.array, m = q.m[k], C = q.c[k] && im.instanceColor.array, c = q.c[k]; for (let i = 0; i < n; i++) { const a = V[i] * p; for (let j = 0; j < p * 16; j++) M[i * p * 16 + j] = m[a * 16 + j]; if (C) for (let j = 0; j < p * 3; j++) C[i * p * 3 + j] = c[a * 3 + j]; } im.count = n * p; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; if (C) im.instanceColor.needsUpdate = true; });
    }
  }
  function gou3See(r3, x, y, z, r) { const P = r3.fr.planes; for (let i = 0; i < 6; i++) { const p = P[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return false; } return true; }
  function gou3Batch(r3, pick) { // 大家脚下的圈 = 一次；同一款装备 = 一次（上色、外线各一）。半透明 / 正在消失的人才自己画
    const T = r3.T, S = r3.scene; S.matrixWorldAutoUpdate = false; S.updateMatrixWorld(); // 位置先算好，下面要用；画的时候就不用再算一次
    const mk = (g, m, n) => { const q = new T.InstancedMesh(g, m, n); q.frustumCulled = false; q.count = 0; S.add(q); q.updateMatrixWorld(); return q; }, B = r3.bt || (r3.bt = { gr: {} });
    if (!B.ring) { B.ring = mk(r3.ringG, new T.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), 16); B.ring.setColorAt(0, new T.Color()); }
    for (const k in B.gr) for (const q of B.gr[k]) q.count = 0; let n = 0;
    for (const id in r3.pl) { const o = r3.pl[id]; if (!o.g.visible) continue; const e = o.g.matrixWorld.elements, see = gou3See(r3, e[12], e[13] + 60, e[14], 130);
      if (see && o.ring.visible && n < 16) { B.ring.setMatrixAt(n, o.ring.matrixWorld); B.ring.setColorAt(n++, o.ring.material.color); }
      const own = o.fd !== 1 || !!o.ko; for (const m of o.mats) m.visible = own; if (own || !see) continue;
      let L = B.gr[o.hk]; if (!L) { const ms = r3.gm || (r3.gm = skMats(1.5)), [bg, hg] = gouGearGeo(o.hk); L = B.gr[o.hk] = [mk(bg, ms[0], 16), mk(bg, ms[1], 16), mk(hg, ms[0], 16), mk(hg, ms[1], 16)]; if (typeof chxLodM === 'function') { chxLodM(L[0], L[1], 2); chxLodM(L[2], L[3], 2); } /* 装备在画面上很小：用省三角形的那份 */ }
      if (L[0].chxL) L[0].chxL.fix = pick ? 2 : 3; if (L[2].chxL) L[2].chxL.fix = pick ? 2 : 3; // 选钩子时镜头近，用细一级的
      if (L[0].count < 16) { L[0].setMatrixAt(L[0].count++, o.gear.matrixWorld); L[1].setMatrixAt(L[1].count++, o.gear.matrixWorld); if (o.hook.visible) { L[2].setMatrixAt(L[2].count++, o.hook.matrixWorld); L[3].setMatrixAt(L[3].count++, o.hook.matrixWorld); } }
    }
    B.ring.count = n; B.ring.visible = n > 0; if (n) { B.ring.instanceMatrix.needsUpdate = true; B.ring.instanceColor.needsUpdate = true; }
    for (const k in B.gr) for (const q of B.gr[k]) { q.visible = q.count > 0; if (q.count) q.instanceMatrix.needsUpdate = true; }
  }
  function gou3HeroOff(o) { o.c.dispose(); o.mats.forEach(m => m.dispose()); o.ring.material.dispose(); o.shield.material.dispose(); o.glow.material.dispose(); o.g.removeFromParent(); }
  function gou3Show(o, v) { o.g.visible = v; o.c.g.visible = v; }
  const GOU_ROPE = { yan: 0xff7a45, teng: 0xb9e07a, tie: 0x9fb0d8, yue: 0xcdb0ff };
  function gouRopeGeo() { // 绳子 + 外面一圈黑边放在同一个形状里：一条钩子少画一次。黑边 = 粗一点、面翻过来（只看得到背面）
    const T = THREE, a = new T.CylinderGeometry(3.2, 3.2, 1, 8), P = a.attributes.position, n = P.count, I = a.index.array, pos = new Float32Array(n * 6), col = new Float32Array(n * 6), ix = []; for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); pos.set([x, y, z], i * 3); pos.set([x * 1.55, y, z * 1.55], (n + i) * 3); col.set([1, 1, 1], i * 3); col.set([0.03, 0.015, 0.06], (n + i) * 3); }
    for (let i = 0; i < I.length; i += 3) ix.push(I[i], I[i + 1], I[i + 2], n + I[i], n + I[i + 2], n + I[i + 1]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(ix); a.dispose(); return g;
  }
  function gou3HookObj() { // 飞出去的钩子 + 绳子（长得跟出手的人手上那个一样）
    const T = THREE, r3 = gou.r3, head = new T.Group(), hs = {}; for (const k of GOU_HK) { const m = skMesh(gouGearGeo(k)[1], { mats: r3.hkM || (r3.hkM = skMats(1.3)), keep: 1 }).g; m.scale.setScalar(GOU_CH * 1.45); m.position.z = -12; m.visible = false; head.add(m); hs[k] = m; }
    const glow = new T.Sprite(new T.SpriteMaterial({ map: r3.glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xffe08a })); glow.scale.set(60, 60, 1); head.add(glow);
    const chain = new T.Mesh(r3.ropeG || (r3.ropeG = gouRopeGeo()), new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }));
    r3.scene.add(head); r3.scene.add(chain); return { head, chain, glow, hs };
  }
  function gou3ItemGet(ty) { const P = gou.r3.itP || (gou.r3.itP = {}), l = P[ty] || (P[ty] = []); let o = l.find(o => !o.on); if (!o) l.push(o = gou3Item(ty)); return o; } // 用过的留着再用：不会每出一个就新做一个
  function gou3Item(ty) { // 地上的道具：转来转去的宝石 + 图案 + 光圈（要勾的那种有大光圈）
    const T = THREE, r3 = gou.r3, I = GOU_IT[ty], grp = new T.Group(), tx = r3.itTex || (r3.itTex = {});
    if (!tx[ty]) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,250,230,.95)'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.strokeStyle = I.c; x.lineWidth = 10; x.stroke(); x.font = '70px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(I.e, 64, 68); tx[ty] = new T.CanvasTexture(c); tx[ty].colorSpace = T.SRGBColorSpace; }
    const big = I.hook ? 1.5 : 1;
    const gem = new T.Mesh(new T.OctahedronGeometry(11 * big), new T.MeshToonMaterial({ color: I.c, emissive: new T.Color(I.c).multiplyScalar(0.35), gradientMap: r3.grad })); grp.add(gem);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tx[ty], depthWrite: false })); sp.scale.set(36 * big, 36 * big, 1); grp.add(sp);
    const ring = new T.Mesh(new T.RingGeometry(18 * big, 26 * big, 28), new T.MeshBasicMaterial({ color: I.c, transparent: true, opacity: 0.7, depthWrite: false, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.5; grp.add(ring);
    if (I.hook) { const gl = new T.Sprite(new T.SpriteMaterial({ map: r3.glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: I.c })); gl.scale.set(140, 140, 1); gl.position.y = 26; grp.add(gl); }
    grp.visible = false; r3.scene.add(grp); return { grp, gem, sp, ring, big, on: 0 };
  }
  function gou3Walls(G, pick) { // 单挑赛的隔墙：打完沉下去，下一轮再升
    const r3 = gou.r3, T = r3.T, n = pick || !G.duel ? 0 : gouLanes(G).length, k = pick ? 0 : gouWallK(G, gouEl(G)), sig = n > 1 ? n : 0;
    if (r3.wn !== sig && (k > 0 || !r3.wg)) { // 新的一轮要升了才换；还没升之前，旧的先沉
      if (r3.wg) { r3.scene.remove(r3.wg); r3.wg.traverse(o => o.geometry && o.geometry.dispose()); } r3.wg = new T.Group(); r3.wn = sig;
      const wc = GM.th.wall || [0x8e8a80, 0xb3ada0], m1 = r3.wm || (r3.wm = [new T.MeshLambertMaterial({ color: wc[0] }), new T.MeshLambertMaterial({ color: 0xffd43b, emissive: 0x7a5a00 }), new T.MeshLambertMaterial({ color: wc[1] })]); // 石头 / 边上一条细黄线 / 顶
      if (sig) for (const [x0, y0, x1, y1] of gouLayout(sig).walls) for (const [mt, h, y, g] of [[m1[1], 3, 38, 4], [m1[0], 40, 20, 0], [m1[2], 6, 42, 0]]) { const b = new T.Mesh(new T.BoxGeometry(x1 - x0 + g, h, y1 - y0 + g), mt); b.position.set((x0 + x1) / 2, y, (y0 + y1) / 2); r3.wg.add(b); }
      r3.wg.position.y = -50; r3.scene.add(r3.wg);
    }
    if (r3.wg) { const ty = -50 * (1 - (r3.wn === sig ? k : 0)); r3.wg.position.y += (ty - r3.wg.position.y) * 0.12; r3.wg.visible = !pick && r3.wg.position.y > -49; }
  }
  function gou3Draw(G, dt) {
    const r3 = gou.r3, T = r3.T, cv = r3.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return null;
    if (r3.W !== W || r3.H !== H) { r3.W = W; r3.H = H; r3.renderer.setSize(W, H, false); r3.cam.aspect = W / H; r3.fov = 0; }
    const now = performance.now(), m = gou.me, iAmIn = gouIn(G, me.id) && !m.out, pick = G.ph === 'pick', cam = r3.cam;
    const tL = Math.tan(25 * Math.PI / 180), fov = pick || H >= W ? 50 : 2 * Math.atan(tL * H / W) * 180 / Math.PI; if (r3.fov !== fov) { r3.fov = cam.fov = fov; cam.updateProjectionMatrix(); } // 打的时候长边永远 50 度，横竖一样
    if (pick) { const sx = gouLand(W, H) ? 110 : 0; const ld = sx > 0; cam.position.set(700 + sx * 0.75, 95, ld ? 1060 : 1155); cam.lookAt(700 + sx * 0.75, ld ? 46 : 8, 830); if (GM.kl) gouKlPick(cam, ld); } // 横屏：英雄放左边，右边是选英雄的卡 // 选英雄：站在下面空地拍自己的英雄
    else { // 斜斜往下看，跟着自己。距离照「看到的地面 = GOU_VIEW」算，横屏竖屏一样大
      const pit = 58 * Math.PI / 180, sp = Math.sin(pit), rr = Math.max(W, H) / Math.min(W, H), d = clamp(Math.sqrt(GOU_VIEW * sp * rr / 4) / tL, 700, 2000), up = H > W, vL = 2 * d * tL / (up ? sp : 1), vS = 2 * d * tL / rr / (up ? 1 : sp);
      gouCam(G, W, H, vL, vS, dt);
      const sh = gou.shk > 0 ? gou.shk * 40 : 0, shx = (Math.random() - 0.5) * sh, shy = (Math.random() - 0.5) * sh;
      const back = d * Math.cos(pit); cam.position.set(gou.cam.x + shx + (up ? back : 0), d * sp + shy, gou.cam.y + (up ? 0 : back)); cam.lookAt(gou.cam.x + shx, 0, gou.cam.y); // 竖屏从 +x 那边看过去（转 90 度）
    }
    gou3Walls(G, pick); cam.updateMatrixWorld(); const fn = r3.fn = (r3.fn || 0) + 1, pv = r3.pv || (r3.pv = new T.Vector3()), inView = (x, y) => { pv.set(x, 50, y).project(cam); return Math.abs(pv.x) < 1.3 && Math.abs(pv.y) < 1.35; };
    // 草丛：选英雄时收起来；自己躲的那团变透明
    const mb = iAmIn && !pick ? gouBush(m.x, m.y) : -1;
    r3.bushes.show(!pick, mb); if (r3.my) gouMyTick(G, pick ? -9 : gouEl(G), dt, pick);
    // 人
    const shown = new Set(), far = r3.far && fn % 8 && r3.farN === G.ids.length ? r3.far : (r3.farN = G.ids.length, r3.far = G.ids.filter(id => id !== me.id).map(id => [id, gouOf(id)]).filter(([, p]) => p).sort((a, b) => Math.hypot(a[1].x - m.x, a[1].y - m.y) - Math.hypot(b[1].x - m.x, b[1].y - m.y)).map(q => q[0])), eating = gouEating(G), el = pick ? -9 : gouEl(G);
    G.ids.forEach(id => {
      const p = gouShow(G, id); let o = r3.pl[id]; if (!p) return; const mine = id === me.id, vis = pick ? mine : gouVis(G, id, p);
      if (!pick && o && o.on && !vis && p.out && !o.ko) { o.ko = now; o.c.set('ko'); o.c.face('ko', 3); } if (vis) { if (o && o.ko) { o.ko = 0; o.c.fade(1); skFade(o.mats, 1); o.fd = 1; } } // 倒下：先演完再消失
      if (o) o.on = vis; if (!vis) { if (o && o.ko && now - o.ko < 1700 && !pick) { const k = clamp((1700 - (now - o.ko)) / 500, 0, 1); shown.add(id); gou3Show(o, true); o.ring.visible = o.shield.visible = o.glow.visible = false; o.c.fade(k); skFade(o.mats, k); o.fd = k; o.c.tick(dt); } return; } // 选钩子只秀自己的；躲草丛 / 被吞的不画
      const hk = gouHero(G, id), tm = G.team ? G.team[id] : null; if (!o || o.hk !== hk || o.team !== tm) { if (!mine) { const fr = r3.renderer.info.render.frame; if (r3.mkF === fr) return; r3.mkF = fr; } if (o) gou3HeroOff(o); o = r3.pl[id] = gou3Hero(id, hk, tm); o.on = true; if (pick) o.c.set('cheer', { once: true, then: 'aim' }); }
      shown.add(id); gou3Show(o, true); const c = o.c; o.ring.visible = true; c.lod(mine || (r3.q < 1 && far.indexOf(id) < 2) ? 0 : 1); c.meshes.line.visible = mine || r3.q < 2;
      if (pick) { // 自己站在前面慢慢转，前面后面的装备都看得到
        const a = Math.sin(now / 1500); o.g.position.set(700, 0, 830); c.g.position.copy(o.g.position); c.g.rotation.y = a * Math.abs(a) * 2.5 + 0.35; if (GM.kl) gouKlPick(0, 0, o.g, c.g); if (c.anim() !== 'cheer') c.set((G.picked || {})[id] ? 'wave' : 'aim'); c.tick(dt); o.ring.material.color.set(gouRingCol(G, id)); o.shield.visible = o.glow.visible = false; o.hook.visible = true; return;
      }
      o.g.position.set(p.x, 0, p.y);
      const mv = o.lx == null || dt <= 0 ? 0 : Math.hypot(p.x - o.lx, p.y - o.ly) / dt; o.lx = p.x; o.ly = p.y; o.wk += (Math.min(400, mv) - o.wk) * Math.min(1, dt * 12);
      const punch = p.punch > 0 || p.p, wind = mine || gou.bots[id] ? !!p.wind : 0, aiming = mine ? !!(gou.aim && gou.aim.k === 'h') || wind : gouAimA(p) != null, stun = p.stun > 0 || (!mine && !gou.bots[id] && p.s), hook = gou.hooks.find(h => h.by === id), pulled = !!p.pull, hit = p.hitT > 0, eats = eating.includes(id);
      o.hook.visible = !hook; c.g.position.set(p.x, 0, p.y); c.g.rotation.y = Math.PI / 2 - (+p.face || 0); let an, k = 1;
      if (pulled) an = 'fall'; else if (stun) an = 'down'; else if (punch) an = 'punch'; else if (wind) { an = 'throw'; k = 1.3; } else if (hook) an = o.wk > 40 ? 'run' : hook.st === 'out' ? 'throw' : 'pull'; else if (hit) an = 'hit'; else if (o.wk > 60) { an = aiming ? 'walk' : o.wk > 330 ? 'sprint' : 'run'; k = aiming ? 1.3 : clamp(o.wk / 260, 0.7, 1.3); } else if (aiming) an = 'wind'; else if (el < 0 && (G.round || 1) > 1 && el < -2.6 && G.rw != null) an = (G.team ? G.team[id] === +G.rw : G.rw === id) ? 'cheer' : 'shrug'; else an = 'idle';
      const one = an === 'punch' || an === 'throw' || an === 'hit' || an === 'down'; if (an === 'wind') c.set('throw', { t: 0.2 + Math.sin(now / 90) * 0.02 }); const chg = o.an !== an; if (chg) { o.an = an; if (an !== 'wind') c.set(an, one ? { once: true, speed: k } : { speed: k }); if (stun) c.face('ko', 1.4); else if (hit || pulled) c.face('hurt', 0.8); else if (wind || aiming) c.face('focus', 1); else if (eats) c.face('happy', 2.4); }
      if (hit && !o.hit) c.flash('#ffffff', 0.16); o.hit = hit; const big = eats ? 1.3 + Math.sin(now / 110) * 0.05 : 1; o.bg = (o.bg || 1) + (big - (o.bg || 1)) * Math.min(1, dt * 9); c.g.scale.set(o.bg, 1 + (o.bg - 1) * 0.3, o.bg); o.td = (o.td || 0) + dt; const see = mine || inView(p.x, p.y); c.g.visible = o.g.visible = see; if (see && (mine || chg || hit || !o.see || far.indexOf(id) < 2 || (fn + far.indexOf(id)) % 2)) { c.tick(o.td); o.td = 0; } o.see = see; // 画面外的不算不画；远的人动作一秒 30 次（位置照样每格动），一出手马上算
      const bush = mine && gouBush(p.x, p.y) >= 0, fd = (p.inv > 0 || p.i) && el >= 0 /* 倒数 / 走出来的时候不闪 */ && Math.floor(now / 90) % 2 ? 0.4 : bush ? 0.75 : 1; if (fd !== o.fd) { o.fd = fd; c.fade(fd); skFade(o.mats, fd); }
      o.ring.material.color.set((p.spd > 0 || p.sp) && Math.floor(now / 120) % 2 ? '#fff3bf' : gouRingCol(G, id));
      o.shield.visible = p.sh > 0; if (o.shield.visible) o.shield.scale.setScalar(1 + Math.sin(now / 200) * 0.03);
      const gu = p.ult || p.u, gc = p.cl > 0 || p.c; o.glow.visible = !!(gu || gc); if (o.glow.visible) { o.glow.material.color.set(gc ? 0xf783ac : 0xff922b); const q = 120 + Math.sin(now / 150) * 20; o.glow.scale.set(q, q, 1); }
    });
    for (const [id, o] of Object.entries(r3.pl)) if (!shown.has(id)) gou3Show(o, false);
    // 飞出去的钩子
    while (r3.hk.length < gou.hooks.length) r3.hk.push(gou3HookObj());
    r3.hk.forEach((o, i) => { const h = gou.hooks[i], ow = h && gouOf(h.by); o.head.visible = o.chain.visible = !!(h && ow) && !pick; if (!o.head.visible) return; const hk = gouHero(G, h.by), pl = r3.pl[h.by]; for (const k of GOU_HK) o.hs[k].visible = k === hk; const ct = h.ct ? Math.max(0, 1 - (now - h.ct) / 170) : 0, tg = h.st === 'back' && h.tgt ? 1 : 0, rs = tg ? 0.66 + ct * 1.1 : h.st === 'out' ? 1.08 : 0.9, gs = 60 + ct * 110; o.chain.material.color.set(GOU_ROPE[hk]); if (ct > 0) o.chain.material.color.lerp(r3.wh || (r3.wh = new T.Color(0xffffff)), ct); if (o.gs !== gs) { o.gs = gs; o.glow.scale.set(gs, gs, 1); } // 扣住那一下：绳子闪白、鼓一下，然后绷紧变细；钩子头的光跟着亮一下
      const a = h.st === 'out' ? h.a : Math.atan2(h.y - ow.y, h.x - ow.x); o.head.position.set(h.x, 40, h.y); o.head.rotation.y = Math.PI / 2 - a; o.hs[hk].rotation.z = h.st === 'out' ? now / 70 : 0; o.glow.material.color.set(h.u ? 0xff922b : 0xffe08a);
      const s = r3.hp || (r3.hp = new T.Vector3()); if (pl && pl.c.g.visible) pl.c.hr.getWorldPosition(s); else s.set(ow.x, 40, ow.y); const dv = (r3.dv || (r3.dv = new T.Vector3())).set(h.x, 40, h.y).sub(s), len = Math.max(1, dv.length()); o.chain.position.copy(s).addScaledVector(dv, 0.5); o.chain.scale.set(rs, len, rs); o.chain.quaternion.setFromUnitVectors(r3.up || (r3.up = new T.Vector3(0, 1, 0)), dv.divideScalar(len)); });
    // 瞄准线：钩子黄色、闪现蓝色（短）
    const ma = r3.myAim, myA = gou.aim || (m.wind && { k: 'h', a: m.wind.a }); ma.visible = !!(myA && iAmIn && !pick);
    if (ma.visible) { const f = myA.k === 'f'; ma.position.set(m.x, 2, m.y); ma.rotation.y = Math.PI / 2 - myA.a; ma.scale.z = f ? GOU.F_DIST : GOU.H_RANGE; ma.material.color.set(f ? 0x74c0fc : m.wind ? 0xffa94d : 0xffd43b); ma.material.map.repeat.set(1, ma.scale.z / 36); ma.material.map.offset.y -= dt * 3; }
    const others = r3.oth || (r3.oth = []); others.length = 0; if (!pick) for (let i = 0; i < G.ids.length; i++) { const id = G.ids[i], p = id !== me.id && gouOf(id); if (p && gouAimA(p) != null && gouVis(G, id, p)) others.push([id, p]); }
    while (r3.aims.length < others.length) r3.aims.push(r3.mkStrip(0xff6b6b));
    r3.aims.forEach((s, i) => { const q = others[i]; s.visible = !!q; if (!q) return; s.material.color.set(gouFoe(G, me.id, q[0]) ? 0xff6b6b : 0x74c0fc); s.material.opacity = 0.45; s.position.set(q[1].x, 1.8, q[1].y); s.rotation.y = Math.PI / 2 - gouAimA(q[1]); });
    // 道具
    const live = new Set();
    for (const it of pick ? [] : G.items || []) { if (gou.taken[it.i] || !GOU_IT[it.ty]) continue; live.add(String(it.i)); let o = r3.it[it.i]; if (!o) { o = r3.it[it.i] = gou3ItemGet(it.ty); o.on = 1; o.grp.visible = true; o.grp.position.set(it.x, 0, it.y); } const b = Math.sin(now / 300 + it.i); o.gem.position.y = 22 * o.big + b * 4; o.gem.rotation.y = now / 400; o.sp.position.y = 52 * o.big + b * 4; o.ring.scale.setScalar(1 + 0.15 * b); }
    for (const k of Object.keys(r3.it)) if (!live.has(k)) { const o = r3.it[k]; o.on = 0; o.grp.visible = false; delete r3.it[k]; }
    gou3Cull(r3, cam); gou3Batch(r3, pick); r3.renderer.render(r3.scene, cam);
    const v = r3.v || (r3.v = new T.Vector3()), P = (x, y, h) => { v.set(x, h || 0, y).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; };
    const cx = gou.cam ? gou.cam.x : 700, cz = gou.cam ? gou.cam.y : 550, c0 = P(cx, cz, 0), c1 = gou.rot ? P(cx, cz + 100, 0) : P(cx + 100, cz, 0);
    return { P, ku: Math.hypot(c1.x - c0.x, c1.y - c0.y) / 100 };
  }
  GAMES.hook = {
    icon: '🪝', name: '勾勾乐', sub: '选钩子、躲草丛、勾人过来晕、吞人、五局三胜、可以组队、也有纯对决和 🏆 单挑赛（小组赛、四强、决赛）', tags: ['动作', '派对'], color: '#7b3fe4', min: 1, max: 8, chips: false, full: true, fresh: 3,
    how: '上场的就是你外面选好的人物，钩子有四种样子（辣椒火箭 / 钓鱼竹竿 / 磁铁绞盘 / 月亮弯钩），威力一样，想换才点；全部人按准备就 3 2 1 开始。五局三胜：有人倒下、剩最后一个人（组队 = 剩一队）就赢这一局，下一局大家满血重来；一局 60 秒，时间到比剩下的血。左边摇杆走路（电脑 WASD）。右边：🪝 勾是主要的伤害——按住方向会自己转圈（手指拖着可以自己转），放手后一下下才射出去，勾到人就扣一大截血、把他拉到你面前晕 1 秒多；钩子在飞 / 在拉人的时候可以 ⚡ 闪现，被拉的人跟着你走（往后闪就拉更远）。⚡ 闪现也是按住转方向、放手闪（10 秒一次）。👊 打 = 近身打一下（2.5 秒一次，自己对准最近的敌人），打被勾晕的人是连招。地图有草丛：躲进去敌人离远了看不到你，出手会现身。地上会长 ❤️ 补血、🛡️ 护盾（挡一次钩子）、👟 加速、🔄 冷却重置，走过去就捡。地图边缘会长 😋 吞噬和 ✨ 净化，走过去不算，要用钩子勾到才拿：😋 = 下一勾把人吞进肚子 2.4 秒一直扣血；✨ = 这一局多一个净化键，按了解晕 / 解被拉 / 从肚子出来，3 秒内再挡一个钩子（20 秒一次）。房主可以选「⚔️ 纯对决」（平地、没障碍、没道具）或地图（草地广场 / 草丛森林 / 石头峡谷 / 随机）和「红蓝组队」（同队打不到、勾不到；人不够电脑补，也可以选不要电脑）。「⚔️ 单挑赛」：大场地用墙隔开，每格一对一同时打，看得到隔壁但打不过去。🏆 小组赛：全部人一起打，没有人轮空，单数就有一格三个人；跟全部人对过就排名（第一名 3 分、三个人那格第二名 2 分、最后 1 分），前 4 名进四强（1 对 4、2 对 3，两边一起打，三战两胜），赢的打决赛，三战两胜，大家一起看；3、4 个人前 2 名直接决赛，7、8 个人分两组。断线只输那一场（0 分），回来下一轮照打。⚡ 直接淘汰：输了就在场边看，赢的换对手，最后两个打决赛；场地的样子可以选（老街 / 草地 / 森林 / 峡谷，都是平的、没有障碍）。电脑键盘：J 打、K / 空白键 按住勾、L / Shift 按住闪现、U 净化。',
    defaults: { mode: 'ffa', fmt: 'lg', map: 'rand', pure: false, fill: false }, teamOn: st => gopt(st, 'hook').mode === 'team', // 组队：准备画面让大家选红 / 蓝（app.js 的 lobbyTeams）
    settings(V) { const o = gopt(V, 'hook'), tm = o.mode === 'team', du = o.mode === 'duel', fi = o.fill === true, no = o.fill === 'no', nbh = no ? `<p class="hint">只有真人上场${tm ? '，两边人数不一样也照打（例如 3 打 2）' : ''}。自己一个人玩的时候还是会有电脑。</p>` : '', mp = o.map || 'rand', pu = o.pure === true || o.pure === 'true', mode = `<label>玩法</label><div class="seg"><button class="${!tm && !du ? 'on' : ''}" data-opt="hook:mode:ffa">👤 大乱斗</button><button class="${tm ? 'on' : ''}" data-opt="hook:mode:team">👥 红蓝组队</button><button class="${du ? 'on' : ''}" data-opt="hook:mode:duel">⚔️ 单挑赛</button></div>`; if (du) { const lg = o.fmt !== 'ko', od = lg ? golOld(V.players) : [], nh = V.players.filter(p => !isBot(p.id)).length; return mode + `<label>赛制</label><div class="seg"><button class="${lg ? 'on' : ''}" data-opt="hook:fmt:lg">🏆 小组赛</button><button class="${lg ? '' : 'on'}" data-opt="hook:fmt:ko">⚡ 直接淘汰</button></div>${lg ? `<p class="hint">大家一起打，用墙隔成几格，看得到隔壁，没有人要坐着等。单数就有一格三个人打。每个人都会对过，全部对完照分数排名，前 4 名进四强（1 对 4、2 对 3），两边一起打，三战两胜；决赛也是三战两胜，大家一起看。3、4 个人：前 2 名直接决赛。7、8 个人分两组。没有道具、没有障碍。</p>${nh === 2 && !fi ? '<p class="hint">只有两个人会直接打决赛；想要小组赛就选「补满」。</p>' : ''}${od.length ? `<p class="hint">⚠️ ${od.map(p => esc(p.name)).join('、')} 的网页是旧版，重开网页才有小组赛；现在开会用直接淘汰。</p>` : ''}` : `<p class="hint">一个大场地用墙隔开，每一格一对一同时打，看得到隔壁。打完墙沉下去，赢的人走出来，最后两个在中间打决赛：满血、三战两胜。没有道具、没有障碍。对手随机抽，选钩子的时候房主可以换。</p>`}<label>场地的样子</label><div class="seg"><button class="${mp === 'rand' ? 'on' : ''}" data-opt="hook:map:rand">🎲 随机</button>${GOU_MK.map(k => `<button class="${mp === k ? 'on' : ''}" data-opt="hook:map:${k}">${GOU_MAPS[k].e} ${GOU_MAPS[k].n}</button>`).join('')}</div><label>电脑</label><div class="seg"><button class="${!fi && !no ? 'on' : ''}" data-opt="hook:fill:false">👥 照房间的人</button><button class="${fi ? 'on' : ''}" data-opt="hook:fill:true">🤖 补满</button><button class="${no ? 'on' : ''}" data-opt="hook:fill:no">🚫 不要电脑</button></div>${nbh}`; } return `${mode}<label>电脑</label><div class="seg"><button class="${!no ? 'on' : ''}" data-opt="hook:fill:false">🤖 ${tm ? '补到一样多' : '可以有'}</button><button class="${no ? 'on' : ''}" data-opt="hook:fill:no">🚫 不要电脑</button></div>${nbh}${tm ? `<p class="hint">按「开始」后在准备画面点红队 / 蓝队选自己那边${no ? '' : '；人不够或两边不一样多，电脑会补到一样多（至少 2 打 2）'}。同队打不到、勾不到。</p>` : ''}<label>打法</label><div class="seg"><button class="${!pu ? 'on' : ''}" data-opt="hook:pure:false">🎁 道具 + 地图</button><button class="${pu ? 'on' : ''}" data-opt="hook:pure:true">⚔️ 纯对决</button></div>${pu ? '<p class="hint">平地、没有石头 / 草丛、没有任何道具，只靠走位、钩子、闪现、打。五局三胜照旧。</p>' : `<label>地图</label><div class="seg"><button class="${mp === 'rand' ? 'on' : ''}" data-opt="hook:map:rand">🎲 随机</button>${GOU_MK.map(k => `<button class="${mp === k ? 'on' : ''}" data-opt="hook:map:${k}">${GOU_MAPS[k].e} ${GOU_MAPS[k].n}</button>`).join('')}</div>`}`; },
    start(st, ids) {
      ids = ids.slice(); const o = gopt(st, 'hook'), hum = ids.filter(id => !isBot(id)).length, no = o.fill === 'no' && hum > 1; let k = 0; // no = 🚫 不要电脑（自己一个人玩还是要有对手）
      { const P = Object.fromEntries(st.players.map(p => [p.id, p])), cut = new Set(st.players.filter(p => p.bot && p.fl).map(p => p.id)); ids = ids.filter(id => !cut.has(id) && !(no && P[id] && P[id].bot)); st.players = st.players.filter(p => !cut.has(p.id)); } // 上一场自动补的电脑先请走，不然一直留在房间、下一场又上场；要的话下面再补
      const bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (st.players.some(p => p.name === '电脑 ' + k)); /* 房间里本来就有电脑：不要有两个「电脑 1」 */ st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true, fl: 1 }); return id; };
      let team = null; const od = o.mode === 'duel' && o.fmt !== 'ko' ? golOld(st.players) : [], lg = o.mode === 'duel' && o.fmt !== 'ko' && !od.length && (ids.length !== 2 || o.fill === true) && ids.length > 0; // 🏆 小组赛；有人网页是旧版、只有两个人 → 直接淘汰
      if (o.mode === 'team') {
        let sides = null;
        try { if (typeof lobbyTeams === 'function') { const r = lobbyTeams(st, ids); if (Array.isArray(r) && r.length >= 2 && r[0].concat(r[1]).length === ids.length) sides = [r[0].slice(), r[1].slice()]; } } catch {}
        if (!sides) { const hs = shuffle(ids); sides = [hs.filter((_, i) => i % 2 === 0), hs.filter((_, i) => i % 2 === 1)]; } // 大厅没选队：轮流分
        if (no) for (const i of [0, 1]) if (!sides[i].length) sides[i].push(sides[1 - i].pop()); // 全部人选同一边：搬一个过去
        while (!no && (sides[0].length < 2 || sides[1].length < 2 || sides[0].length !== sides[1].length) && sides[0].length + sides[1].length < 8) (sides[0].length <= sides[1].length ? sides[0] : sides[1]).push(bot()); // 电脑补到一样多
        ids = [...sides[0], ...sides[1]]; team = {}; sides[0].forEach(id => (team[id] = 0)); sides[1].forEach(id => (team[id] = 1));
      } else if (o.mode === 'duel') { const n = lg ? (ids.length === 1 || o.fill === true ? (ids.length <= 5 ? 5 : ids.length === 6 ? 6 : 8) : ids.length) : ids.length === 1 ? 4 : o.fill === true ? (ids.length <= 4 ? 4 : 8) : ids.length; while (ids.length < n) ids.push(bot()); } // 单挑赛：一个人玩也有 4 个人的赛程
      else while (ids.length < 2) ids.push(bot());
      const hero = {}; ids.forEach(id => { if (isBot(id)) hero[id] = GOU_HK[Math.floor(Math.random() * GOU_HK.length)]; });
      const duel = o.mode === 'duel', pure = duel || o.pure === true || o.pure === 'true', map = pure ? 'flat' : GOU_MK.includes(o.map) ? o.map : GOU_MK[Math.floor(Math.random() * GOU_MK.length)];
      const g = { ids, seed: Math.floor(Math.random() * 1e9), ph: 'pick', map, pure: pure ? 1 : 0, hero, picked: {}, team, items: [], itN: 0, round: 1, dead: {}, wins: {}, rw: null, ko: {}, rank: [], t0: Date.now() };
      if (duel) { Object.assign(g, { duel: 1, stage: 1, had: [], lost: [], wl: {}, skin: GOU_MK.includes(o.map) ? o.map : GOU_MK[Math.floor(Math.random() * GOU_MK.length)] }); if (lg && ids.length > 2) golStart(g, shuffle(ids.map((_, i) => i))); else gouStage(g, shuffle(ids.slice())); if (od.length) g.oldv = od.map(p => p.name); }
      return g;
    },
    view: st => st.g, stop: gouStop,
    onMsg(m) {
      if (!gou) return; gouRateMsg(m); if (m.t === 'gsc' && typeof gouSupMsg === 'function') return gouSupMsg(m); const now = performance.now(); if (m.t === 'gom' && gou.q && gou.q[m.id]) gou.q[m.id] = 0;
      if (m.t === 'gom' && m.r && m.r !== gou.round) return; // 上一局迟到的位置，不要（不然倒数的时候，电脑会带着上一局的血站在旧的地方）
      if (m.t === 'gom' && m.k != null && m.id !== me.id) gouClock(m.k);
      if (m.t === 'gom' && m.id !== me.id && !gou.bots[m.id]) { const p = gou.pos[m.id] || (gou.pos[m.id] = gouBody([m.x, m.y])); if (m.n != null) { if (p.n - m.n >= 0 && now - p.na < 700) return; p.n = m.n; p.na = now; } const held = gouHeld(p, m, now); if (held > 1) return; if (held) p.hpHold = Math.max(p.hpHold || 0, now + 120); if (!m.e) gouNet(p, m); p.face = m.f; if (!(now < (p.hpHold || 0) && m.h > (p.hp || 0))) p.hp = m.h; p.s = m.s; p.i = m.i; p.inv = 0; p.p = m.p; p.a = m.a; if (m.h > 0) p.out = 0; /* 倒下那一格还会多送一条位置，排在「他倒下了」后面到：没有血就不可以当他站起来 */ if (!(now < (p.ign || 0) && m.sh)) p.sh = m.sh ? (p.sh || GOU.SHIELD) : 0; p.sp = m.sp || 0; p.c = m.c || 0; p.cl = m.c ? 1 : 0; p.v = m.v || 0; p.u = m.u || 0; p.e = m.e || (now < (p.eT || 0) ? p.e : null); if (m.e) { p.x = p.tx = m.x; p.y = p.ty = m.y; } }
      if (m.t === 'gof' && m.id !== me.id && !gou.bots[m.id]) { gou.hooks = gou.hooks.filter(h => h.by !== m.id); const p = gou.pos[m.id], d = m.n != null && p && p.of != null && p.of === p.of ? clamp(now - m.n - p.of, 0, 350) / 1000 * GOU.H_SPD : 0; /* 这一条在路上比平常多卡了几毫秒：钩子从「现在应该飞到哪里」开始画，不要从头飞 */ gou.hooks.push({ by: m.id, ox: m.x, oy: m.y, x: m.x + Math.cos(m.a) * d, y: m.y + Math.sin(m.a) * d, a: m.a, d, st: 'out', mine: false, tgt: null, u: m.u }); if (p) { p.a = null; p.v = 1; } gsn.play('throw', 0.45, m.x, m.y); }
      if (m.t === 'goq') { const G = gouG(); if (G) gouAnswer(G, m); } if (m.t === 'gor' && m.to === me.id && gou.fresh) { const G = gouG(); if (G && G.ph === 'play' && m.s === G.seed && m.r === (G.round || 1) && gou.round === m.r) { gouBack(G, m, m.el + 0.05); gou.fresh = null; } }
      if (m.t === 'gox') gouOnHit(m);
      if (m.t === 'gob' && m.id !== me.id && !gou.bots[m.id]) { const p = gou.pos[m.id] || (gou.pos[m.id] = gouBody([m.x, m.y])); if (m.ko) { gou.fx.push({ k: 'ko', x: m.fx, y: m.fy, t: 0 }); gou.fx.push({ k: 'spark', x: m.fx, y: m.fy, big: 1, t: 0 }); gouPop(m.fx, m.fy - 50, '💥 KO', '#ff6b6b', 1); gouFeed(m.by, m.id, m.k); if (m.by === me.id) { gsn.play('kill'); gouKoMine(); } else gsn.play('down', 0.6, m.fx, m.fy); p.hpHold = 0; p.sh = 0; } else { gou.fx.push({ k: 'blink', x: m.fx, y: m.fy, x2: m.x, y2: m.y, t: 0 }); gsn.play('blink', 0.45, m.fx, m.fy); } p.x = p.tx = m.x; p.y = p.ty = m.y; p.nvx = p.nvy = 0; p.ign = 0; p.pz = null; p.out = m.out ? 1 : 0; p.v = 1; }
      if (m.t === 'gok' && m.s === gou.seed) gou.taken[m.i] = gou.taken[m.i] || now; if (m.t === 'goi' && m.id !== me.id && !gou.bots[m.id]) { gou.taken[m.i] = now; const p = gouOf(m.id), I = GOU_IT[m.ty]; if (p && I) { gou.fx.push({ k: 'ring', x: p.x, y: p.y, c: I.c, t: 0 }); gouPop(p.x, p.y - 58, I.e, I.c); if (m.ty === 'shield') p.sh = GOU.SHIELD; } if (role === 'host') gouItemGone(m.i); }
      if (m.t === 'goc' && m.id !== me.id && !gou.bots[m.id]) { const p = gou.pos[m.id]; if (p) { p.pull = null; p.ign = 0; p.pz = null; p.s = 0; p.e = null; p.eT = 0; p.cl = 1; p.c = 1; p.x = p.tx = m.x; p.y = p.ty = m.y; gou.fx.push({ k: 'ring', x: p.x, y: p.y, c: '#f783ac', t: 0 }); gouPop(p.x, p.y - 52, '✨ 净化', '#f783ac'); } }
    },
    render(V) {
      if (V.g.duel) { golCss(); gouSupCss(); }
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', pick = g.ph === 'pick', W = k => (g.wins || {})[k] || 0;
      const tm = id => (g.team && g.team[id] != null ? `<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${GOU_TC[g.team[id]]};margin-right:4px"></i>` : '');
      const head = g.team ? (g.winT >= 0 ? `${GOU_TN[g.winT]} 赢了` : '平手') : g.win ? esc(pname(g.win)) + ' 赢了' : '平手', mp = gouMapOf(g);
      const end = done ? `<div class="endcard gr-card"><h3>🪝 ${head}</h3><p class="hint">${g.duel ? `${g.lg ? '🏆 小组赛 → ' + (g.lg.q === 2 && g.lg.gr.length < 2 ? '' : '四强 → ') + '决赛' : '⚔️ 单挑赛'}${g.skin ? ' · ' + mp.e + ' ' + mp.n : ''} · ${g.lg && (g.lg.q > 2 || g.lg.gr.length > 1) ? '四强、' : ''}决赛三战两胜` : (g.pure ? '⚔️ 纯对决' : mp.e + ' ' + mp.n) + ' · 五局三胜'}${g.team ? ` · 🔴 ${W('0')} : ${W('1')} 🔵` : ''}</p>${gouRateRows(V, g, (id, i) => (g.team ? GOU_HERO[gouHero(g, id)].e : g.lg && i > 1 ? (golHas(g, id, 's') ? '<small class="gol-4">四强</small>' : i + 1) : ['🥇', '🥈', '🥉'][i] || i + 1), tm, id => `${g.team ? '' : g.lg ? golSub(g, id) : g.duel ? (g.pairs[0].includes(id) ? `${(g.ff || {})[id] ? '决赛掉线 · ' : ''}决赛赢 ${W(id)} 局 · ` : `第 ${(g.wl || {})[id] || 1} 轮${(g.ff || {})[id] ? '掉线' : '出局'} · `) : `赢 ${W(id)} 局 · `}打倒 ${g.ko[id] || 0}`)}${g.sup && typeof gouSupEnd === 'function' ? gouSupEnd(V, g) : ''}<div class="gr-foot">${role === 'host' ? '<button class="btn gold big" id="gouAgain">再打一场</button><button class="btn" id="gouLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div></div>` : '';
      const hum = g.ids.filter(id => !isBot(id)), myK = gouHero(g, V.you);
      const duelPk = () => { if (g.lg) return `<div class="gou-map">🏆 ${g.ids.length} 个人 · 一起打 ${g.lg.n} 轮 · ${g.lg.gr.length > 1 ? '两组，每组前 2 进四强' : g.lg.q === 4 ? '前 4 名进四强' : '前 2 名进决赛'}</div><div class="gou-vs">${g.pairs.map(p => `<span class="gou-pr gol-pk">${p.map(id => golNm(V, id, p.length > 2 ? 4 : 5)).join('<i>⚔️</i>')}</span>`).join('')}</div>`; const hst = role === 'host' && g.ids.length > 2, nm = id => `<${hst ? 'button' : 'span'} class="gou-pn ${id === V.you ? 'me' : ''} ${gou && gou.sw === id ? 'sel' : ''}" data-goupn="${esc(id)}">${esc(id === V.you ? '我' : gouCut(pname(id), 5))}</${hst ? 'button' : 'span'}>`; return `<div class="gou-vs">${g.pairs.map(p => `<span class="gou-pr">${p.length === 2 ? nm(p[0]) + '<i>⚔️</i>' + nm(p[1]) : nm(p[0]) + '<i>⏳ 轮空</i>'}</span>`).join('')}${hst ? '<button class="gou-rr" id="gouRR">🎲 重抽</button>' : ''}</div>${hst ? '<div class="gou-vh">点两个名字可以对换</div>' : ''}${g.oldv ? `<div class="gou-vh">${g.oldv.map(esc).join('、')} 的网页是旧版，这场用直接淘汰</div>` : ''}`; };
      const pk = pick ? `<div class="gou-pick"><div class="gou-pt">准备好了吗？<b id="gouPickT">${gouPT(g)}</b></div>${g.duel ? duelPk() : `<div class="gou-map">${g.pure ? '⚔️ 纯对决：平地、没道具' : `${mp.e} 地图：${mp.n}`}</div>`}${g.team && g.team[V.you] != null ? `<div class="gou-team" style="--tc:${GOU_TC[g.team[V.you]]}">你是 ${GOU_TN[g.team[V.you]]}</div>` : ''}<div class="gou-rl">${hum.map(id => `<span class="${(g.picked || {})[id] ? 'ok' : ''}">${avatar(id, 'xs')}${esc(id === V.you ? '我' : gouCut(pname(id), 5))}<i>${(g.picked || {})[id] ? '✅' : isOn(id) ? '⏳' : '📡'}</i></span>`).join('')}</div>${inG ? `<div class="gou-gl">钩子样子（威力一样，想换才点）</div><div class="gou-cards">${GOU_HK.map(k => { const H0 = GOU_HERO[k]; return `<button class="gou-card ${myK === k ? 'on' : ''}" data-gouhero="${k}" style="--hc:${H0.c};--hc2:${H0.c2}"><i>${H0.img ? `<img src="${H0.img}" alt="">` : H0.e}</i><b>${H0.n}</b></button>`; }).join('')}</div>${(g.picked || {})[V.you] ? `<button class="btn gou-go ok" id="gouGo" disabled>✅ 准备好了 · ${hum.filter(id => (g.picked || {})[id]).length}/${hum.length}</button>` : '<button class="btn gold gou-go" id="gouGo">准备</button>'}` : ''}${role === 'host' && hum.length > 1 && (g.picked || {})[V.you] && hum.some(id => !(g.picked || {})[id]) ? '<button class="gou-nw" id="gouNow">⏩ 不等了，直接开始</button>' : ''}<p class="gou-ph">${g.duel && g.skin ? `${mp.e} ${mp.n} · 全部准备好就开始 · 决赛三战两胜` : `全部人准备好就 3 2 1 开始 · ${g.duel ? '决赛三战两胜' : '五局三胜'}`}</p></div>` : '';
      return {
        html: `<div class="cv${pick || done ? '' : ' gou-on'}" id="gouCv">${end}${pk}${golShow(g) ? golCard(V, g) : ''}${g.sup && !done ? (golSup(g) ? (typeof gouSupCard === 'function' ? gouSupCard(V, g) : '') : g.fin && typeof gouSupHud === 'function' ? gouSupHud(V, g) : '') : ''}</div>${inG && !done && !pick && !golSup(g) && !(g.lg && gouLane(g, V.you) < 0) ? '<div class="gou-pad"><div class="gou-joy" id="gouJoy"><b id="gouKnob"></b><small>摇杆走路</small></div><div class="gou-btns"><button class="gou-b f" id="gouF"><span>⚡</span><small>按住转 放手闪</small><i class="cdn"></i></button><button class="gou-b c" id="gouC" style="display:none"><span>✨</span><small>净化</small><i class="cdn"></i></button><button class="gou-b p" id="gouP"><span>👊</span><small>打</small><i class="cdn"></i></button><button class="gou-b h" id="gouH"><b class="ub">😋</b><span>🪝</span><small>按住转 放手勾</small><i class="cdn"></i></button></div></div>' : ''}`,
        bind() {
          const s = gouSetup(V), cv = $('#gouCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); }
          if (!$('.gou-pad')) { s.joy = null; s.joyPid = null; s.aim = null; } if (golShow(g)) golTick(g, gouEl(g)); if (g.sup && cv && typeof gouSupBind === 'function') gouSupBind(cv);
          on('gouAgain', lobby.start); on('gouLobby', lobby.toLobby);
          document.querySelectorAll('[data-gouhero]').forEach(b => (b.onclick = () => gouGear(b.dataset.gouhero))); on('gouGo', gouReady); on('gouNow', () => { sfx.tap(); gouGo(V.g); }); if (cv) gouSwipe(cv, s);
          document.querySelectorAll('button[data-goupn]').forEach(b => (b.onclick = () => { const id = b.dataset.goupn; sfx.tap(); if (!s.sw || s.sw === id) { s.sw = s.sw === id ? null : id; document.querySelectorAll('button[data-goupn]').forEach(x => x.classList.toggle('sel', x.dataset.goupn === s.sw)); } else { const a = s.sw; s.sw = null; gouSwap(a, id); } })); on('gouRR', () => { s.sw = null; gouReroll(); });
          gouRateBind(V); const pad = $('.gou-pad'); if (pad && s.pad) { pad.replaceWith(s.pad); return; } s.pad = pad; /* 画面重画：摇杆和按钮用回同一个，按着的手指才不会断（iPhone 的手指跟着原来那个走） */ const joy = $('#gouJoy');
          if (joy) { const mv = s.joy0 = e => { const b = joy.getBoundingClientRect(), jr = b.width * 0.31, dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, jr / (d || 1)), kn = $('#gouKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.joy = d > 6 ? gouW2(dx / d * Math.min(1, d / jr), dy / d * Math.min(1, d / jr)) : null; }; // 横屏摇杆小一点：推的距离跟着变
            joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} s.joyPid = e.pointerId; joy.classList.add('on'); mv(e); }; }
          for (const [sel, k] of [['#gouH', 'h'], ['#gouF', 'f']]) { // 钩子、闪现：按住转方向（拖着可以自己转），放手才出
            const b = $(sel); if (!b) continue;
            b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} if (gouAimStart('ptr', e.pointerId, k)) s.h0 = { x: e.clientX, y: e.clientY }; };
          }
          const tap = (id, f) => { const b = $(id); if (b) b.onpointerdown = e => { e.preventDefault(); f(); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); }; };
          tap('#gouP', () => (s.hitQ = 1)); tap('#gouC', () => gouCleanse());
          if (done) { gouKoCard(g); if (!s.kof) gouKoWin(); }
        },
      };
    },
  };
