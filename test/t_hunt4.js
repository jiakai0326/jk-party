// 🔎 9 个最高分的游戏（心有灵犀、合作小店、谁是卧底、牛冬菇、屁屁泳圈、小比赛、大乱斗、贪吃蛇、阿瓦隆）换个人来找毛病（纯 node，几部手机跑整份真的 app）。前面每一条都是先在旧的代码上红过才修，最后两条是每个游戏都走一次断线 / 连玩 3 局
// node test/t_hunt4.js [1,2…]；旧的：WIN_SRC=旧的 src 文件夹 node test/t_hunt4.js
const A = require('./lib_act'), T0 = require('./lib_gmb'), { room, begin, run, until } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || '')), acts = (p, k) => p.x(`GAMES.${k}.acts`);

// 1. 心有灵犀：按「出」的那一下，手上最小那张刚好被别人烧掉 / 被飞镖丢掉 / 自己还在存上一张 → 不可以把下一张也打出去
T[1] = async () => {
  const deal = async (W, L, h, x = {}) => { await L[0].save(st => { Object.assign(st.g, { ph: 'play', pile: [], lives: 5, stars: 1, vote: null, level: 3, hands: h, ...x }); }); await run(W, 1200); };
  { const [W, a, b, c] = await room(3, { seed: 3, src, lat: 250 }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'mind')) return ok(false, '心有灵犀开得起来');
    for (const [ms, life] of [[320, 4], [60, 5]]) { /* 差 0.2 秒以内当作同时按，照数字排、不扣（2026-12-30） */ await deal(W, [a], { pa: [90], pb: [10, 50], pc: [12, 60] }); acts(c, 'mind').play(); await run(W, ms); acts(b, 'mind').play(); await run(W, 4000); ok(g().hands.pb.includes(50) && g().lives === life, `12 按了 ${ms} 毫秒后有人按 10（还没看到 12）：50 还在手上，${life === 4 ? '扣一条命' : '算同时，不扣'}（手上 ${JSON.stringify(g().hands.pb)}，命 ${g().lives}）`); }
    await deal(W, [a], { pa: [90], pb: [10, 50], pc: [60] }, { vote: { by: 'pa', ok: { pa: 1, pb: 1 } } }); acts(c, 'mind').agree(); await run(W, 60); acts(b, 'mind').play(); await run(W, 4000); ok(g().hands.pb.includes(50), `飞镖刚好丢掉 10：50 还在手上 ${JSON.stringify(g().hands.pb)}`);
    await deal(W, [a], { pa: [90], pb: [10, 50], pc: [60] }); acts(b, 'mind').play(); acts(b, 'mind').play(); await run(W, 4000); ok(g().hands.pb.length <= 1 && g().pile.length <= 2, '快快按两下没有坏');
    await deal(W, [a], { pa: [90], pb: [10, 11], pc: [60] }); acts(b, 'mind').play(); await run(W, 1500); acts(b, 'mind').play(); await run(W, 1500); ok(!g().hands.pb.length && g().lives === 5, '真的要出两张：照样出得到'); clean(W); }
  { const [W, a, b] = await room(2, { seed: 3, src, lat: 1500 }), g = () => W.db().g; a.x('lobby.bot')(); await run(W, 4000); if (!await begin(W, [a, b], 'mind')) return ok(false, '有电脑开得起来'); const bot = g().ids.find(i => i.startsWith('bot')), log = [];
    await deal(W, [a], { pa: [90], pb: [95], [bot]: [1, 40] }); const t0 = W.now; let t2 = 0; await until(W, () => { if (g().pile.length > 1 && !t2) t2 = W.now - t0; return g().pile.length > 1; }, 20000); ok(t2 > 6000 || !t2, `电脑手上 1 和 40：40 要等一下才出，不会接着就丢（${t2} ms）`); clean(W); }
};

// 2. 阿瓦隆：我回来按「反对」的那一刻，这一队刚好已经投完、电脑队长马上换了下一队 → 不可以算成反对下一队（我还没看到是谁）
T[2] = async () => {
  const [W, ...L] = await room(5, { seed: 4, src, lat: 250 }), g = () => W.db().g, a = L[0], b = L[1]; a.x('lobby.bot')(); await run(W, 1500); if (!await begin(W, L, 'avalon')) return ok(false, '阿瓦隆开得起来'); const bot = g().order.find(i => i.startsWith('bot'));
  const set = async () => { await a.save(st => { const q = st.g, o = q.order.filter(i => i !== bot); q.order = [...o, bot]; q.leader = o.length - 1; q.ph = 'vote'; q.quest = 0; q.rejects = 0; q.hist = []; q.rv = null; q.team = o.slice(0, 2); q.votes = Object.fromEntries(q.order.filter(i => i !== b.id).map(i => [i, false])); }); await run(W, 1200); };
  await set(); a.save(st => { const q = st.g; q.votes[b.id] = true; a.x('avResolve')(st); }); await run(W, 60); acts(b, 'avalon').vote(false); await run(W, 3000); ok(g().hist.length === 1 && g().ph === 'vote' && g().votes[b.id] == null, `下一队还没投（第 ${g().hist.length + 1} 次投票，我的票 ${g().votes[b.id]}）`);
  await set(); acts(b, 'avalon').vote(false); await run(W, 3000); ok(g().hist.length === 1 && g().hist[0].votes[b.id] === false, '平常投票照样算'); await run(W, 9000); acts(b, 'avalon').vote(false); await run(W, 2000); ok(g().votes[b.id] === false, '下一队自己再投也算'); clean(W);
};

// 3. 牛冬菇：房主还在存东西时连按两下「下一关」→ 不可以一次翻两张公牌；剪刀石头布平手，连按的那下不可以算进下一把；关掉网页走了的人，下一局不发牌、不输筹码
T[3] = async () => {
  const [W, ...L] = await room(3, { seed: 6, src, lat: 250 }), g = () => W.db().g, a = L[0], b = L[1], c = L[2]; if (!await begin(W, L, 'ndg', { ante: 2 })) return ok(false, '牛冬菇开得起来');
  await a.save(st => { const q = st.g; q.stage = 3; q.phase = 'reveal'; q.result = null; q.community = []; q.inRound.forEach(id => (q.hands[id] = q.deck.splice(0, 5))); }); await run(W, 1500);
  a.save(st => { st.opts.x = 1; }); const n = a.root.querySelector('#gact'); if (!n) ok(false, '房主看得到「下一关」'); else { n.onclick(); await run(W, 100); if (n.isConnected) n.onclick(); } await run(W, 3000); ok(g().phase === 'comm1' && g().community.length === 1, `连按两下：先停在第一张公牌（现在 ${g().phase}，${g().community.length} 张）`);
  acts(a, 'ndg').deal(); await run(W, 1500); ok(g().phase === 'deal' && g().community.length === 2, '再按一次才翻第二张');
  await a.save(st => { const q = st.g; q.phase = 'rps'; q.stage = 1; q.result = { stage: 1, delta: {}, duels: [], evals: {} }; q.rps = { a: 'pa', b: 'pb', p: { pa: 0 }, n: 0, last: null }; q.at = 1e15; }); await run(W, 1500); b.save(st => { st.opts.x = 2; }); acts(b, 'ndg').rps(0); acts(b, 'ndg').rps(0); await run(W, 3000); ok(g().rps.n === 1 && g().rps.p.pb == null, `平手以后重新选（已经帮他出了 ${g().rps.p.pb}）`); acts(b, 'ndg').rps(1); acts(a, 'ndg').rps(0); await run(W, 2500); ok(g().phase === 'reveal' && g().rps.win === 'pa', '重新出一次就分出胜负');
  W.cut(c.id, 9e8); await run(W, 40000); await a.save(st => { st.g.phase = 'end'; }); await run(W, 1000); acts(a, 'ndg').roll(); await run(W, 1500); ok(!g().inRound.includes('pc') && g().inRound.length === 2, `走了的人下一局不发牌（这局 ${g().inRound.join(' ')}）`); clean(W);
};

// 4. 屁屁泳圈：过关以后快快按两下「下一关」→ 只开一局，不可以刚开始又从头来
T[4] = async () => {
  for (const lat of [30, 900]) for (const gap of [150, 300]) {
    const [W, a, b] = await room(2, { seed: 5, src, lat }), g = () => W.db().g; if (!await begin(W, [a, b], 'fart', { mode: 'coop', map: 0 })) return ok(false, '泳圈开得起来'); const id0 = W.db().gid, k0 = (W.db().plays || {}).fart; await a.save(st => { st.g.ph = 'done'; st.fartBest = 1; Object.assign(st.g, { clear: true, times: [30, 0], prog: [100, 0], lives: [2], stars: 2, st: {} }); }); await run(W, 1500);
    const n = a.root.querySelector('#ftNext'); if (!n) { ok(false, '房主看得到「下一关」'); continue; } n.onclick(); await run(W, gap); if (n.isConnected) n.onclick(); await run(W, 9000); ok(W.db().gid === id0 + 1 && W.db().plays.fart === k0 + 1 && g().map === 1, `网络 ${lat} ms、隔 ${gap} ms 按两下：开了 ${W.db().gid - id0} 局，第 ${g().map + 1} 关`); clean(W);
  }
};

// 5. 大乱斗：有人关掉网页走了，画面上他已经不见 → 子弹不可以被看不见的他挡住，电脑也不可以一直对着空气开枪
const OPEN = d => `(() => { const M = sh.map; for (let k = 0; k < 4000; k++) { const x = 80 + (k * 137) % (M.W - 160 - ${d}), y = 80 + (k * 89) % (M.H - 160); if (!shBlocked(sh.solid, x, y, 30) && !shBlocked(sh.solid, x + ${d}, y, 30) && shClear(sh.solid, x, y, x + ${d}, y, 24)) return [x, y]; } return null; })()`;
T[5] = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src }); a.x('lobby.bot')(); await run(W, 1500); if (!await begin(W, [a, b, c], 'shoot', { dur: 120 })) return ok(false, '大乱斗开得起来'); const bot = W.db().g.ids.find(i => i.startsWith('bot')); await until(W, () => a.x('!!sh && performance.now() > sh.local + 500'), 9000);
  const [x, y] = a.x(OPEN(260)), put = (p, q) => p.x(`Object.assign(sh.mine[me.id], { x: ${q}, y: ${y}, inv: 0, hp: 9999, sd: 0, cd: 0, w: 0, ang: 0, alive: true }), 0`), far = () => a.x(`Math.max(0, ...sh.bullets.filter(o => o.o === me.id).map(o => o.x))`);
  const shoot = async () => { put(a, x); a.x(`sh.mine['${bot}'].x = -9e4, sh.bullets.length = 0, shFire(sh.mine[me.id]), 0`); let m = 0; for (let i = 0; i < 12; i++) { m = Math.max(m, far()); await run(W, 40); } return m - x; };
  put(b, x + 120); await run(W, 600); const d0 = await shoot(); ok(d0 < 130, `他在的时候，子弹打到他就停（${Math.round(d0)}）`); W.cut(b.id, 9e8); await run(W, 24000); const d1 = await shoot(); ok(d1 > 180, `他走了 24 秒、画面上没有他：子弹穿得过去（${Math.round(d1)}）`);
  W.cut(c.id, 9e8); a.x(`Object.assign(sh.mine['${bot}'], { x: ${x + 200}, y: ${y}, hp: 9999, alive: true, tgt: null }), 0`); put(a, x + 60); await run(W, 4000); ok(a.x(`sh.mine['${bot}'].tgt`) !== b.id, `电脑找还在的人打（现在盯着 ${a.x(`sh.mine['${bot}'].tgt`)}）`); clean(W);
};

// 6. 贪吃蛇（生存）：有人关掉网页走了 → 不可以因为他「没有死」就算他活到最后；只是锁屏一下、回来的人照样算活着
T[6] = async () => {
  const go = async seed => { const [W, ...L] = await room(3, { seed, src }); await begin(W, L, 'snake', { mode: 'land', dur: 120 }); await until(W, () => L[0].x('!!sn && performance.now() > sn.local + 300'), 9000); const iv = L.map(p => p.w.setInterval(() => { try { p.x('(() => { const s = sn && sn.mine[me.id]; if (s && s.alive) s.acc = -1e9; if (sn) sn.lastClaim = performance.now(); })()'); } catch {} }, 100)); return [W, ...L]; }, die = p => p.x('sn.mine[me.id].alive && snDie(S.g, sn.mine[me.id], null), 0');
  { const [W, a, b, c] = await go(5), g = () => W.db().g; W.cut(b.id, 9e8); await run(W, 19000); if (g().ph === 'run') die(c); await run(W, 300); await run(W, 700); if (g().ph === 'run') die(a); await until(W, () => g().ph === 'done', 90000); const R = a.x('snRank(S.g)'); ok(R[0] !== b.id, `走掉的人不会拿第一（${R.join(' ')}）`); ok(!(W.db().res.rank || {})[b.id] || W.db().res.rank[b.id] > 1, '成绩也没有记他赢'); clean(W); }
  { const [W, a, b, c] = await go(6), g = () => W.db().g; A.lock(W, b, 18000); await run(W, 20500); if (g().ph !== 'run') return ok(false, '还在打'); const al = b.x('sn.mine[me.id].alive'); await run(W, 1000); ok(!al || a.x('sn.out.pb') == null, '锁屏 18 秒回来：还活着就照样算活着'); if (al) { die(c); await run(W, 200); die(a); await until(W, () => g().ph === 'done', 90000); ok(a.x('snRank(S.g)')[0] === 'pb', '他真的活到最后就是第一'); } clean(W); }
};

// 7. 打完的那一刻刚好有人断线 / 房主断线 / 有人重开网页：大家看到同一个结果，成绩每人记一次，不会漏、不会记两次
T[7] = async () => {
  for (const k of ['shoot', 'snake', 'mini', 'spy', 'avalon']) for (const how of ['有人断', '房主断', '重开网页']) {
    const n = k === 'avalon' ? 5 : 4, act = ACT.includes(k);
    let q = 55 * SD; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, [W, ...L] = await room(n, { src, seed: 60 + SD, lat: LAT || 200 }), g = () => W.db().g, note = []; await run(W, 3000); if (!await begin(W, L, k, OPT[k])) { ok(false, k + ' 开不起来'); continue; } if (act) L.forEach(p => A.play(W, p)); const t0 = W.now, h = L.find(p => p.id === W.db().hostId), v = how === '房主断' ? h : L.find(p => p !== h);
    while (W.now - t0 < 900000 && !fin(g())) { if (!act && (W.now - t0) % 500 < 20) for (const p of L) hand(k, p, R); await run(W, 20); } const sec = Math.round((W.now - t0) / 1000), saw = L.filter(p => fin((p.st() || {}).g || {})).length; // 房间里刚记下「打完」，还没传到每部手机
    if (how === '重开网页') L[L.indexOf(v)] = await A.back(W, v.id, { src }); else W.cut(v.id, 9000); L.forEach(A.idle); await run(W, 45000); const js = JSON.stringify(W.db()), st = W.stats(); if (!fin(g())) note.push('没有打完'); if (saw === n) note.push('太迟断'); if (L.some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); if (st.length !== n || st.some(x => x.plays !== 1)) note.push('成绩 ' + st.map(x => x.plays + '/' + x.wins).join(' ')); if (W.err.length) note.push(W.err[0]);
    ok(!note.length, `${k}：打完那一刻${how}（${sec} 秒，${saw} 部手机先看到）${note.join('、')}`);
  }
};

// 8. 每个游戏：玩到一半房主和另一个人走掉、有人中途进来看 → 剩下的人玩得完；下一局他有份；再走到只剩一个人也玩得完；一局只记一次
const ACT = ['crew', 'fart', 'mini', 'shoot', 'snake'], ALL = ['mind', 'spy', 'ndg', 'avalon', ...ACT], OPT = { crew: { mode: 'free' }, fart: { mode: 'coop', map: 0 }, shoot: { dur: 60 }, snake: { dur: 60 }, mini: { n: 5 }, ndg: { ante: 2 } }, NO = /ftSk$|smOwn|wEnd|wTake|takeover|ndgRules|^(ftNext|cwNext|cwRetry|showHide)$/, who = g => g.ids || g.order || g.inRound || [], fin = g => /^(over|done|end)$/.test(g.ph || g.phase), NP = k => (k === 'avalon' ? 7 : 4);
const NDG = `(() => { const g = S && S.g; if (!g || !g.inRound) return; if (role === 'host' && g.phase === 'rps' && rNow() - g.at > 9000) { GAMES.ndg.acts.rpsSkip(); return; } if (role === 'host' && /^(dice|reveal|comm1)$/.test(g.phase)) { GAMES.ndg.acts.deal(); return; } if (g.phase !== 'deal' || (g.open && g.open[me.id]) || !g.inRound.includes(me.id)) return; const h = g.hands[me.id]; if (g.stage === 3) { const b = NDG.evalOne(3, h, []); GAMES.ndg.acts.open(b.bottom && b.bottom.length ? b.bottom : h.slice(0, 3).map(c => c.id)); } else if (g.stage === 4) GAMES.ndg.acts.open(NDG.evalOne(4, h, g.community).used); else GAMES.ndg.acts.open(); })()`;
const AVA = `(() => { const g = S && S.g, A = GAMES.avalon.acts; if (!g || !g.order || !g.order.includes(me.id)) return; if (g.ph === 'roles' && role === 'host') A.begin(); if (g.ph === 'team' && g.order[g.leader] === me.id) { ui.team = AV.shuffle(g.order).slice(0, AV.TEAM[g.order.length][g.quest]); A.propose(); } if (g.ph === 'vote' && g.votes[me.id] == null) A.vote(Math.random() < 0.7); if (g.ph === 'quest' && g.team.includes(me.id) && g.qcards[me.id] == null) A.quest(Math.random() < 0.5); if (g.ph === 'assassin' && g.roles[me.id] === 'assassin') GAMES.avalon.acts.shoot(g.order.find(i => AV.ROLE[g.roles[i]].good)); })()`;
const hand = (k, p, R) => { if (k === 'avalon') { if (R() < 0.3) p.x(AVA); return; } if (k === 'ndg') { if (R() < 0.4) p.x(NDG); } else if (R() < 0.45) T0.mash(p, NO); };
const SD = +(process.env.H4S || 1), LAT = +(process.env.H4LAT || 0) || undefined; // 想多跑几种：H4S=2 H4LAT=400 node test/t_hunt4.js 8,9,10
T[8] = async () => {
  for (const k of ALL) {
    let s = 7924 * SD; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, act = ACT.includes(k), [W, ...L] = await room(NP(k), { src, seed: SD, lat: LAT }), g = () => W.db().g, live = () => L.filter(p => !p.cut), note = [], tm = []; await run(W, 3000);
    for (let r = 0; r < 2; r++) {
      if (k === 'avalon' && r) break; // 剩下的人不够 5 个，开不了下一局
      if (!await begin(W, live(), k, OPT[k])) { note.push('开不起来'); break; } if (r && !who(g()).includes('pk')) note.push('下一局没有他'); if (act && k !== 'crew') live().forEach(p => A.play(W, p)); const t0 = W.now; let did = 0, last = '', t = W.now;
      for (;;) {
        if (!did && W.now - t0 > (act ? 12000 : 5000)) { did = 1; if (!r) { const h = W.db().hostId, o = L.find(p => p.id !== h); W.cut(h, 9e8); W.cut(o.id, 9e8); const d = await A.phone(W, 'pk', { name: '阿观', src }); d.x('joinRoom')(W.code); L.push(d); } else live().slice(0, -1).forEach(p => W.cut(p.id, 9e8)); }
        if (!act) for (const p of live()) hand(k, p, R);
        await run(W, 500); const S = W.db(); if (S.phase !== 'play') { note.push('自己结束了'); break; } if (fin(S.g)) break; const j = JSON.stringify({ ...g(), at: 0 }); if (j !== last) { last = j; t = W.now; } if (W.now - t > 130000) { note.push(`第 ${r + 1} 局卡在 ${g().ph || g().phase}`); break; }
      }
      tm.push(Math.round((W.now - t0) / 1000)); if (act) live().forEach(A.idle); await run(W, 24000); const js = JSON.stringify(W.db()); if (live().some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); const h = live().find(p => p.x('role') === 'host'); if (!h) { note.push('没有房主'); break; } h.x('lobby.toLobby')(); await run(W, 6000);
    }
    if (W.stats().some(x => x.plays > 2)) note.push('成绩记多了'); if (W.err.length) note.push(W.err[0]); ok(!note.length, `${k}：有人走掉还是玩得完（${tm.join('、')} 秒）${note.join('、')}`);
  }
};

// 9. 每个游戏连玩 3 局，中间有人断线、锁屏、重开：计时器和按键回大厅就清干净，每局每人只记一次
T[9] = async () => {
  for (const k of ALL) {
    let s = 31 * SD; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, [W, ...L] = await room(k === 'avalon' ? 5 : 3, { seed: 20 + SD, src, lat: LAT }), cnt = p => W.q.filter(e => e.p === p).length, key = p => Object.values(p.keys).reduce((x, y) => x + y.size, 0), g = () => W.db().g; await run(W, 5000); const n0 = Math.max(...L.map(cnt)); let end = 0;
    for (let r = 0; r < 3; r++) {
      if (!await begin(W, L, k, OPT[k])) break; const t0 = W.now, act = ACT.includes(k); if (act) L.forEach(p => A.play(W, p)); W.cut(L[1].id, 6000); A.lock(W, L[2], 9000); await run(W, 12000); L[1] = await A.back(W, L[1].id, { src }); if (act) A.play(W, L[1]);
      while (W.now - t0 < 600000 && !fin(g())) { if (!act) for (const p of L) hand(k, p, R); await run(W, 500); }
      if (fin(g())) end++; L.forEach(A.idle); await run(W, 3000); A.host(L).x('lobby.toLobby')(); await run(W, 9000);
    }
    const n1 = Math.max(...L.map(cnt)), kn = Math.max(...L.map(key)), st = W.stats(); ok(end === 3 && n1 <= n0 + (LAT ? 5 : 2) && !kn && !W.err.length && st.every(x => x.plays <= 3), `${k}：连玩 ${end} 局，计时器 ${n0} → ${n1}，按键 ${kn}，成绩 ${st.map(x => x.plays + '/' + x.wins).join(' ')} ${W.err[0] || ''}`);
  }
};

// 10. 房主锁屏 40 秒再回来、另一个人短短断线两次：打得完、大家的画面一样、只有一个房主、成绩不多记
T[10] = async () => {
  for (const k of ALL) {
    let s = 77 * SD; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, act = ACT.includes(k) && k !== 'crew', [W, ...L] = await room(k === 'avalon' ? 6 : 4, { src, seed: 40 + SD, lat: LAT }), g = () => W.db().g, note = []; await run(W, 3000);
    if (!await begin(W, L, k, OPT[k])) { ok(false, k + ' 开不起来'); continue; } if (act) L.forEach(p => A.play(W, p)); const t0 = W.now, h0 = L.find(p => p.id === W.db().hostId), o = L.find(p => p !== h0); let st = 0, last = '', t = W.now;
    for (;;) {
      const e = W.now - t0; if (!st && e > 4000) { st = 1; A.lock(W, h0, 40000); } if (st === 1 && e > 6000) { st = 2; W.cut(o.id, 5000); } if (st === 2 && e > 20000) { st = 3; W.cut(o.id, 8000); }
      if (!act && k !== 'crew') for (const p of L) if (!p.hid) hand(k, p, R); await run(W, 500); if (W.db().phase !== 'play') { note.push('自己结束了'); break; } if (fin(g())) break; const j = JSON.stringify({ ...g(), at: 0 }); if (j !== last) { last = j; t = W.now; } if (W.now - t > 130000) { note.push('卡在 ' + (g().ph || g().phase)); break; }
    }
    const sec = Math.round((W.now - t0) / 1000); L.forEach(A.idle); await run(W, Math.max(0, 48000 - (W.now - t0)) + 26000); const js = JSON.stringify(W.db()); if (L.some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); const n = L.filter(p => p.x('role') === 'host').length; if (n !== 1) note.push(n + ' 个房主'); if (W.stats().some(x => x.plays > 1)) note.push('成绩记多了'); if (W.err.length) note.push(W.err[0]); ok(!note.length, `${k}：房主锁屏 40 秒、有人断两次（${sec} 秒）${note.join('、')}`);
  }
};

// 11. 贪吃蛇（生存）：出局以后重开网页，死因还是讲得对（以前撞到别人的墙会变成「撞到自己的墙」）
T[11] = async () => {
  const [W, a, b] = await room(3, { seed: 8, src }); if (!await begin(W, [a, b], 'snake', { mode: 'land', dur: 120 })) return ok(false, '贪吃蛇开得起来'); const q = '!!sn && performance.now() > sn.local + 300'; await until(W, () => b.x(q), 9000); const hold = p => p.w.setInterval(() => { try { p.x('sn.mine[me.id].alive && (sn.mine[me.id].acc = -1e9), 0'); } catch {} }, 50); const L = ['pa', 'pb', 'pc'].map(id => W.ph[id]); L.forEach(hold); await run(W, 300);
  const why = async p => { p.x('(() => { sn.canvas.clientWidth = 360; sn.canvas.clientHeight = 640; const f = pplBake; globalThis.__t = []; pplBake = function (c, k) { if (/^shtx撞到/.test(k)) __t.push(k.slice(4)); return f.apply(this, arguments); }; })()'); await run(W, 600); return p.x('__t[0] || ""').replace(/\d+#.*$/, ''); };
  b.x('sn.mine[me.id].rk = 1, snDie(S.g, sn.mine[me.id], "pa"), 0'); const w1 = await why(b); await run(W, 1500); const n = await A.back(W, 'pb', { src }); await until(W, () => n.x(q), 9000); const w2 = await why(n); ok(/阿一 的墙/.test(w1) && w2 === w1, `撞到阿一的墙：${w1}；重开网页：${w2}`); clean(W);
};

(async () => { for (const n in T) if (only.length ? only.includes(n) : n !== '3x') { const t = Date.now(); console.log('— ' + n); try { await T[n](); } catch (e) { ok(false, n + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} 秒`); } console.log(bad ? `❌ ${bad} 个不对` : '全部过'); process.exit(bad ? 1 : 0); })();
