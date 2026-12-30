// 🔎 锁屏、断线再查一次：破烂航空（plane）、大乱斗分队（shoot）、派对小游戏（mini）、贪吃蛇（snake）。纯 node，几部手机跑整份真的 app；每一条都先在旧的代码上红过才修
// node test/t_hunt7.js [1,2…]；旧的：WIN_SRC=旧的 src 文件夹 node test/t_hunt7.js
const A = require('./lib_act'), { room, begin, run, until } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));
const FLY = { mode: 'free', lv: 'easy', len: 'l', fill: 1, fk: 0, air: 0, dm: 0, jb: 0 };
async function fly(o = {}, n = 3) { // 飞着，机长是房主 pa（o.pi 换人）；事情都由测试自己放，飞机不会坏掉
  const [W, ...L] = await room(n, { seed: 3, src }), a = L[0], pi = o.pi || 'pa'; if (!await begin(W, L, 'plane', { ...FLY, ...o })) throw new Error('开不到'); await a.save(st => { st.g.cap = [pi]; a.x('plnGoFly')(st.g); });
  if (!await until(W, () => L.every(p => p.x('!!pln && !!pln.w && S.g.ph === "fly"') && (o.dm || p.x(`pln.w.pi === "${pi}" && pln.w.t > 3`))), 60000)) throw new Error('飞不起来'); return [W, ...L];
}
const calm = (W, a) => a.x('pln.w.hp = 100, pln.w.nx = 99, pln.w.jn = 99, pln.w.sn = 999, pln.w.wn = 1e9, pln.w.bn = 1e9, 0'), top = p => p.x('($("#plyT") || {})._t || ""'), side = p => p.x('($("#pljO") || {})._t || ""');
const ev = (a, k, set) => a.x(`(() => { const h = pln, w = h.w, G = h.G; w.py = null; w.yl = ""; for (let i = 0; i < 40; i++) { w.py = null; plyNew(h, G, ["${k}"]); if (${set || '1'}) break; } return JSON.stringify(w.py); })()`);

// 1. 选货：其他人都按「好了」，有一个人锁屏放口袋 → 不用等到倒数完
T[1] = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src }); if (!await begin(W, [a, b, c], 'plane', FLY)) return ok(false, '开得起来'); A.lock(W, b, 60000); await run(W, 1000);
  await a.save(st => { (st.g.rdy = st.g.rdy || {}).pa = 1; st.g.rdy.pc = 1; }); const t = W.now; await until(W, () => W.db().g.ph !== 'pick', 30000); const s = (W.now - t) / 1000; ok(s < 7, `在的人都好了：${s.toFixed(1)} 秒就起飞`); clean(W);
};
// 2. 机器坏了：答案在锁屏的人手机上 → 有人站在机器前面就讲出来；新的单子不派给他
T[2] = async () => {
  const [W, a, b, c] = await fly({ jb: 1 }); A.lock(W, b, 60000); await run(W, 6000); calm(W, a); a.x('pln.w.rl = { pa: [], pb: [], pc: Object.keys(PLJ.K) }, pln.w.jb = [{ id: 900, k: "wire", ...pljAns("wire", Math.random), who: "pb", t: 0, sh: 0, lo: 1 }], 0');
  c.x('pln.me.x = 2.35, pln.me.z = 1.7, 0'); await until(W, () => { c.x('pln.me.x = 2.35, pln.me.z = 1.7, 0'); calm(W, a); return a.x('!pln.w.jb.length || pln.w.jb[0].sh > 0'); }, 12000); ok(a.x('!!pln.w.jb[0] && pln.w.jb[0].sh > 0'), '答案在锁屏的人那里：站到机器前面就听得到');
  const who = a.x('(() => { const h = pln, G = h.G, c = {}; h.w.rl = { pa: [], pb: [], pc: PLJ_KS.slice(0, 3) }; for (let i = 0; i < 40; i++) { h.w.jb = []; pljNew(h, G); const j = h.w.jb[0]; if (j) c[j.who] = (c[j.who] || 0) + 1; } h.w.jb = []; return JSON.stringify(c); })()'); ok(!JSON.parse(who).pb, `40 张新单子没有派给他（${who}）`); clean(W);
};
// 3. 停电：拿手电筒的人锁屏 → 别人看得到开关在哪里
T[3] = async () => {
  const [W, a, b, c] = await fly({ jb: 1 }); ev(a, 'dark', 'w.py && w.py.n === "pb"'); await run(W, 2500); ok(/问/.test(top(c)) && !/喊：在/.test(top(c)), '他在：只有他知道，要问他'); A.lock(W, b, 60000); await run(W, 7000); calm(W, a); ok(/喊：在/.test(top(c)), `他锁屏：别人看得到在哪里（${top(c).replace(/<[^>]+>/g, ' ').trim()}）`); clean(W);
};
// 4. 全机大乱：锁屏的人要喊的那一句，按钮在谁手上谁就看得到；5. 一起跳：不用等锁屏的人
T[4] = async () => {
  const [W, a, b, c] = await fly({ jb: 1 }); ev(a, 'ord'); await run(W, 2000); A.lock(W, b, 60000); await run(W, 6000); calm(W, a); a.x('(() => { const h = pln, y = h.w.py, C = plyCt(y), o = y.o.find(q => q.a === "pb"); o.c = C.findIndex((q, i) => q.o === "pc" && !y.o.some(z => z !== o && z.c === i)); o.v = C[o.c].y ? 1 - (y.st[o.c] ? 1 : 0) : 1; o.t = 0; })()'); await run(W, 800); ok(/<em>/.test(top(c)), '锁屏的人要喊的，按钮在我手上：我看得到'); clean(W);
};
T[5] = async () => {
  const [W, a, b, c, d] = await fly({ jb: 1 }, 4); A.lock(W, b, 60000); await run(W, 6000); ev(a, 'jump'); await run(W, 2000); for (let i = 0; i < 8 && a.x('!!pln.w.py'); i++) { calm(W, a); for (const p of [c, d]) p.x('plnSend1("yj", 0), 0'); await run(W, 1800); } ok(a.x('!pln.w.py && pln.w.yk === 1'), `在的人一起跳三次就过（过了 ${a.x('pln.w.yk || 0')}，输了 ${a.x('pln.w.yf || 0')}）`); clean(W);
};
// 6. 玻璃糊住：看雷达的人锁屏 → 换在的人看；炸弹：只剩我一个人在，看得到要给谁
T[6] = async () => {
  let [W, a, b, c] = await fly({ jb: 1 }); ev(a, 'fog', 'w.py && w.py.n === "pb"'); await run(W, 1700); A.lock(W, b, 60000); await run(W, 5500); ok(a.x('!!pln.w.py && pln.w.py.n') === 'pc' && /只有你有雷达/.test(top(c)), `雷达换给在的人（${a.x('pln.w.py ? pln.w.py.n : "没有"')}）`); clean(W);
  [W, a, b] = await fly({ jb: 1, fill: 4, pi: 'pb' }, 2); A.lock(W, b, 60000); await run(W, 6000); a.x('pln.me.x = 0, pln.me.z = 2, 0'); ev(a, 'pass', 'w.py && w.py.h === "pa"'); await run(W, 2200); calm(W, a); ok(/电脑喊/.test(top(a)), '炸弹在我手上、别人都不在：讲给我听要给谁'); clean(W);
};
// 7. 送餐：知道客人要什么的人锁屏 → 大家看得到
T[7] = async () => {
  const [W, a, b, c] = await fly({ jb: 1 }); a.x('(() => { const o = pln.w.pa[0]; o.st = 0; o.rs = 0; o.wa = 2; o.wo = "pb"; o.wt = 90; })()'); await run(W, 800); ok(!/🍽️/.test(side(c)), '他在：别人看不到'); A.lock(W, b, 60000); await run(W, 6000); a.x('Object.assign(pln.w.pa[0], { st: 0, rs: 0, wa: 2, wo: "pb", wt: 90 }), 0'); await run(W, 700); ok(/🍽️/.test(side(c)), '他锁屏：别人看得到客人要什么');
  ok(a.x('(() => { const h = pln; for (let i = 0; i < 12; i++) { const o = { wa: 0 }; plfAsk(h, h.G, o); if (o.wo === "pb") return 0; } return 1; })()'), '新的客人不会只告诉锁屏的人'); clean(W);
};
// 8. 安全示范：念稿的人锁屏 → 大家看得到稿；听的人锁屏 → 不用等满 11 秒
T[8] = async () => {
  const [W, a, b, c] = await fly({ dm: 1 }); a.x('pln.w.dm.r = "pb", 0'); A.lock(W, b, 60000); await run(W, 5500); ok(/空姐说/.test(c.x('($("#pldC") || {})._t || ""')), '念稿的人锁屏：稿子大家看得到');
  a.x('pln.w.dm.r = "pc", pln.w.dm.gp = 0, pln.w.dm.t = 0, pln.w.dm.ok = {}, 0'); await run(W, 300); a.x('plnSend1("dm", pln.w.dm.L[pln.w.dm.s][0]), 0'); const t = W.now; await until(W, () => a.x('!pln.w.dm || pln.w.dm.gp > 0'), 15000); ok(W.now - t < 7000 && a.x('!pln.w.dm || pln.w.dm.ls === "ok"'), `听的人锁屏：${((W.now - t) / 1000).toFixed(1)} 秒就过这一句`); clean(W);
};
// 9. 换机长：不会叫锁屏的人来开；假队友不会扮成锁屏的人（他没办法说自己是真的）
T[9] = async () => {
  const [W, a, b, c] = await fly({ jb: 1 }); A.lock(W, b, 60000); await run(W, 6000); const r = JSON.parse(a.x('(() => { const h = pln, G = h.G, w = h.w, s = {}, f = {}, t = w.t; for (let i = 0; i < 30; i++) { w.sw = null; w.sd = 0; w.sn = 0; w.t = 100; plsHost(h, G, 0, 1); if (w.sw) s[w.sw.to] = 1; w.fk = null; w.fq = 0; w.t = 120; const n = G.nofk; G.nofk = 0; plnFake(h, G, 0, {}); G.nofk = n; if (w.fk) f[w.fk.w] = 1; } w.sw = null; w.fk = null; w.t = t; w.sn = 999; return JSON.stringify([s, f]); })()'));
  ok(r[0].pc && !r[0].pb, `换机长只叫在的人（${Object.keys(r[0])}）`); ok(r[1].pc && !r[1].pb, `假队友只扮在的人（${Object.keys(r[1])}）`); clean(W);
};

// 10–12. 大乱斗分队：房主在时间到的前后锁屏 / 断网 / 重开网页 → 他不在的那几秒，别人打倒的也要算（以前他一回来马上拿旧的数字交成绩，赢的队会变）
async function duel(n = 4, dur = 60) { const [W, ...L] = await room(n, { seed: 3, src }); if (!await begin(W, L, 'shoot', { dur, teams: true })) throw new Error('开不起来'); await until(W, () => L[0].x('!!sh && performance.now() > sh.local'), 9000); const ids = W.db().g.ids, team = t => ids.filter((_, i) => i % 2 === t), h = L[0], ht = ids.indexOf('pa') % 2, mate = L.find(p => p !== h && ids.indexOf(p.id) % 2 === ht), foe = L.filter(p => ids.indexOf(p.id) % 2 !== ht); return { W, L, h, ht, mate, foe, left: p => p.x('sh.local + S.g.dur * 1000 - performance.now()') }; }
const kill = (v, k) => v.x(`(() => { const b = sh.mine[me.id]; b.hp = 0; b.alive = false; b.respawn = 2; shDie(b.id, "${k}", undefined, 0); bcast({ t: "kill", k: "${k}", v: b.id, n: sh.tl[b.id]["${k}"], w: 0 }); return 1; })()`);
const still = L => L.forEach(p => p.x('(() => { const b = sh.mine[me.id]; if (b) b.inv = 99; })()'));
async function late(name, go) {
  const D = await duel(), { W, L, h, ht, mate, foe, left } = D; still(L); kill(foe[0], h.id); await run(W, 2600); kill(foe[1], h.id); await until(W, () => left(foe[0]) < 6000, 70000); let b = await go(D); /* 他不在：对面那队打倒他的队友三次 */ for (let i = 0; i < 3; i++) { kill(mate, foe[i % 2].id); await run(W, 1200); }
  await until(W, () => W.db().g.ph === 'done', 16000); if (b) await b(); await run(W, 3000); const g = W.db().g, w = g.score || []; ok(g.ph === 'done' && w[1 - ht] === 3 && w[ht] === 2, `${name}：对面 3 比 2 赢（成绩 ${w[1 - ht]} 比 ${w[ht]}）`); ok(foe.every(p => (W.db().night || {})[p.id] === 2) && !(W.db().night || {})[h.id], '今晚的分给对的那队'); ok(L.every(p => p.dead || JSON.stringify(p.st().g.score) === JSON.stringify(w)), '每台看到的一样'); clean(W);
}
T[10] = () => late('房主锁屏，时间到 2 秒后回来', async ({ W, h, left }) => { A.lock(W, h, left(h) + 2000); });
T[11] = () => late('房主断网，时间到 2 秒后回来', async ({ W, h, left }) => { W.cut(h.id, left(h) + 2000); });
T[12] = () => late('房主关掉网页，时间到那时再开', async ({ W, h, left }) => { const at = W.now + left(h) + 300; h.dead = 1; W.q.push({ t: at, n: 1e12, f: () => { D12 = A.back(W, h.id, { src }); } }); return async () => { await D12; }; }); let D12 = null;

// 13. 分队加两个电脑，真的乱打：一个人走掉、一个人锁屏到结束后才回来、房主中途重开网页 → 打得完、分数加得对、每台一样、再来一局开得起来
T[13] = async () => {
  const [W, ...L] = await room(4, { seed: 5, src }), [a, b, c, d] = L; await a.save(st => { for (let i = 0; i < 2; i++) st.players.push({ id: 'bot' + i + 'zz', name: '电脑' + i, chips: 100, bot: true }); }); await run(W, 300); if (!await begin(W, L, 'shoot', { dur: 60, teams: true })) return ok(false, '开得起来'); for (const p of L) A.play(W, p);
  await run(W, 15000); d.dead = 1; W.cut('pd', 1e9); await run(W, 6000); const a2 = await A.back(W, 'pa', { src }); A.play(W, a2); await until(W, () => b.x('sh.local + S.g.dur * 1000 - performance.now()') < 12000, 60000); A.lock(W, c, 15000); const n0 = b.x('JSON.stringify(sh.kills)'); await until(W, () => W.db().g.ph === 'done', 30000); const over = -b.x('sh.local + S.g.dur * 1000 - performance.now()') / 1000; await run(W, 6000); const g = W.db().g, sum = [0, 1].map(t => g.ids.filter((_, i) => i % 2 === t).reduce((s, id) => s + (g.results[id] || {}).k, 0));
  ok(g.ph === 'done' && over < 6.5, `时间到 ${over.toFixed(1)} 秒后有成绩`); ok(JSON.stringify(sum) === JSON.stringify(g.score) && sum[0] + sum[1] > 0, `两队分数加得对（${g.score}）`); const k0 = JSON.parse(n0); ok(g.ids.every(id => g.results[id].k >= k0[id]), '没有人的杀数变少'); ok([a2, b, c].every(p => JSON.stringify(p.st().g.results) === JSON.stringify(g.results)), '每台一样');
  for (const p of [a2, b, c]) A.idle(p); await run(W, 500); const id0 = W.db().gid; A.host([a2, b, c]).lobby.start(); ok(await until(W, () => W.db().gid > id0 && W.db().g.ph === 'run', 8000), '再来一局开得起来'); clean(W);
};

// 20–25. 贪吃蛇：房主锁屏 / 断网回来，不可以拿旧的数字交成绩，也不可以以为「6 秒没有人动」就把生存结束掉
async function snk(o, n = 3) { const [W, ...L] = await room(n, { seed: 7, src }); if (!await begin(W, L, 'snake', { dur: 90, ...o })) throw new Error('开不起来'); await until(W, () => L[0].x('!!sn && performance.now() > sn.local + 300'), 9000); return { W, L, h: L[0], left: p => p.x('sn.local + S.g.dur * 1000 - performance.now()') }; }
const walk = L => L.forEach(p => p.x('sn.mine[me.id].bot = true, 0')); // 真人的蛇借电脑的走法来走（只借走路）
async function snLate(name, go) { const D = await snk({ mode: 'grow' }), { W, L, h, left } = D; h.x('sn.mine[me.id].best = 60, 0'); await until(W, () => left(L[1]) < 6000, 100000); await go(D); await run(W, 1500); L[1].x('sn.mine[me.id].best = 80, 0'); await until(W, () => W.db().g.ph === 'done', 20000); await run(W, 2500); const g = W.db().g; ok(g.ph === 'done' && g.results.pb.v === 80, `${name}：他不在的时候别人变长到 80 节，成绩也是（${(g.results.pb || {}).v}）`); ok(L.every(p => JSON.stringify(p.st().g.results) === JSON.stringify(g.results)), '每台一样'); clean(W); }
T[20] = () => snLate('房主锁屏，时间到 2 秒后回来', async ({ W, h, left }) => { A.lock(W, h, left(h) + 2000); });
T[21] = () => snLate('房主断网，时间到 2 秒后回来', async ({ W, h, left }) => { W.cut(h.id, left(h) + 2000); });
const mid = async (ms, teams) => { const { W, L, h } = await snk({ mode: 'land', teams }, 4), t = `生存${teams ? '分队' : ''}`, up = () => L.slice(1).filter(p => p.x('sn && sn.mine[me.id].alive')).length; walk(L); await run(W, 1500); const n0 = up(); if (ms) A.lock(W, h, ms); await run(W, (ms || 14000) + 1800); const g = W.db().g, n = up(), two = teams ? new Set(L.slice(1).filter(p => p.x('sn.mine[me.id].alive')).map(p => g.ids.indexOf(p.id) % 2)).size > 1 : n > 1; if (!two) return console.log('  （这次其他人自己撞死了，不算：', n0, n, g.ph, '）'); ok(g.ph === 'run', `${t}：${ms ? '房主锁屏 ' + ms / 1000 + ' 秒回来' : '没有人锁屏（对照）'}，还有 ${n} 个人活着，还在玩（${g.ph}）`); clean(W); };
T[22] = async () => { await mid(0, false); await mid(8000, false); await mid(11000, false); await mid(14000, false); await mid(14000, true); };
T[23] = async () => { const { W, L } = await snk({ mode: 'land', teams: true }, 4), ids = W.db().g.ids, t1 = L.filter(p => ids.indexOf(p.id) % 2 === 1), t0 = L.filter(p => !t1.includes(p)); walk(L); await run(W, 1500); for (const p of t1) { p.dead = 1; W.cut(p.id, 1e9); } ok(await until(W, () => W.db().g.ph === 'done', 30000), '生存分队：一队全部走掉，30 秒里有结果'); const g = W.db().g, al = t0.some(p => p.x('sn.mine[me.id].alive')); ok(!al || g.winT === 1, '还在的那队赢（' + [g.winT, al, JSON.stringify(g.results)] + '）'); clean(W); };

const cutMid = async (ms, out, teams) => { const { W, L, h } = await snk({ mode: 'land', teams, dur: 90 }, 5), R = L.slice(1), up = () => R.filter(p => p.x('sn && sn.mine[me.id].alive')); walk(L); await run(W, 1500); if (out) h.x('snDie(S.g, sn.mine[me.id], null), 0'); await run(W, 400); W.cut(h.id, ms); await run(W, ms + 2500); const g = W.db().g, a = up(), two = teams ? new Set(a.map(p => g.ids.indexOf(p.id) % 2)).size > 1 : a.length > 1; if (g.ph === 'run' && !two) return console.log('  （其他人自己撞死了，不算）'); ok(g.ph === 'run', `生存${teams ? '分队' : ''}：${out ? '已经出局的' : ''}房主断网 ${ms / 1000} 秒回来，别人（${a.length} 个活着）还在玩（${g.ph}）`); clean(W); };
T[24] = async () => { await cutMid(8000, true); await cutMid(8000, true, true); };
T[25] = async () => { await cutMid(17500, false); await cutMid(17500, false, true); };

// 30–32. 派对小游戏：有人锁屏 / 断网 / 重开、房主在算分时锁屏、最后一场 → 一路打得完，每场只算一次分
const mini = async (name, go, n = 4) => { const [W, ...L] = await room(n, { seed: 9, src }); if (!await begin(W, L, 'mini', { n: 5 })) return ok(false, '开得起来'); for (const p of L) A.play(W, p); let worst = 0, k = '', at = W.now; const w0 = W.now, D = { W, L, h: L[0] }; await go(D, 0); let step = 0; while (W.db().g.ph !== 'over' && W.now - w0 < 420e3) { await run(W, 500); const g = W.db().g, q = g.idx + g.ph; if (q !== k) { worst = Math.max(worst, W.now - at); k = q; at = W.now; await go(D, ++step, g); } }
  const g = W.db().g, sum = {}; ok(g.ph === 'over', `${name}：打得完（${Math.round((W.now - w0) / 1000)} 秒，一段最久 ${Math.round(worst / 1000)} 秒）`); ok(g.hist.length === 5 && worst < 60e3, '五场每场只算一次，没有一段超过一分钟（' + g.hist.length + '）'); await run(W, 3000); ok(L.filter(p => !p.dead && !p.hid).every(p => JSON.stringify(p.st().g.pts) === JSON.stringify(W.db().g.pts)), '分数每台一样'); clean(W); };
T[30] = () => mini('两个人一开始就锁屏', async ({ W, L }, i) => { if (!i) { A.lock(W, L[2], 500e3); A.lock(W, L[3], 500e3); } });
T[31] = () => mini('房主每次算分都锁屏 20 秒', async ({ W, L }, i, g) => { if (g && g.ph === 'score') { const h = A.host(L); if (h) A.lock(W, h, 20e3); } });
T[32] = () => mini('房主断网 25 秒，另一个人重开网页', async ({ W, L, h }, i, g) => { if (i === 2) W.cut(h.id, 25e3); if (i === 4) { const p = await A.back(W, 'pc', { src }); L[2] = p; A.play(W, p); } });

(async () => { for (const n in T) if (!only.length || only.includes(n)) { const t = Date.now(); console.log('— ' + n); try { await T[n](); } catch (e) { ok(false, n + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} 秒`); } console.log(bad ? `❌ ${bad} 个不对` : '全部过'); process.exit(bad ? 1 : 0); })();
