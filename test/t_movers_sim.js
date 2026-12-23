// 🛋️ 搬家总动员：不开浏览器的模拟（真的跑 src/g_move.js 的规则、物理、网络）。node test/t_movers_sim.js [快：只跑一半人数]
// 1 每件东西都搬得出去  2 每一关 1 / 2 / 4 / 6 个人都搬得完，一个人玩不送网络  3 三部手机隔着 200–350 毫秒也搬得完、画面不会跳
// 4 六部手机  5 房主走了接着玩  6 中途进来的人下一关加入  7 规则：一个人搬重的很慢、两个人拉反方向会手滑、摔坏只扣星星、投票
const { start } = require('./mvr_sim.js'); const quick = process.argv.includes('quick');
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
const run = (r, max, stop) => { let t = 0; while (t < max && r.g().ph === 'play' && !(stop && stop(t))) { r.net.tick(); t += 1 / 60; } return t; }, left = h => h.it.filter(o => o.st !== 4).map(o => o.k).join(',');
const q = (a, p) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) * p)] : 0; };

for (let lv = 1; lv <= 8; lv++) { // 1 + 2
  const bad = [], ts = []; let sent = 0; for (const n of quick ? [1, 3] : [1, 2, 4, 6]) { const r = start({ lv, humans: 1, bots: n - 1 }), h = r.cs[0].mvr(); run(r, 420); const R = r.g().res[lv - 1]; sent += r.net.sent; ts.push(R ? R.t + 's/坏' + R.br : '没做完'); if (!R || !R.all) bad.push(n + ' 人剩 ' + left(h)); }
  say(`第 ${lv} 关 ${quick ? '1 / 3' : '1 / 2 / 4 / 6'} 个人都在时间内搬完，没有送网络`, !bad.length && sent === 0, ts.join('  ') + ' ' + bad.join(';') + (sent ? ' sent ' + sent : ''));
}
for (const lat of quick ? [300] : [200, 350]) for (const lv of quick ? [2, 6] : [1, 2, 3, 4, 5, 6, 7, 8]) { // 3
  const r = start({ lv, humans: 3, bots: 0, lat, gap: 90, jit: lat * 0.3 }), hs = r.cs.map(c => c.mvr()), prev = {}, J = [], E = []; const A = hs[0]; let t = 0;
  while (t < 420 && r.g().ph === 'play') { r.net.tick(); t += 1 / 60; for (let c = 1; c < 3; c++) { const h = hs[c], id = r.cs[c].id, i = h.cl[id] ? h.cl[id].i : -1; if (i < 0 || h.it[i].st > 2 || !r.cs[c].x('MVR_K')[h.it[i].k].big) continue; const o = h.it[i], x = o.x + o.ox, z = o.z + o.oz, k = c + ':' + i; if (prev[k] && t - prev[k].t < 0.03) J.push(Math.hypot(x - prev[k].x, z - prev[k].z) * 60); prev[k] = { x, z, t }; if (A.it[i].st < 3) E.push(Math.hypot(o.x - A.it[i].x, o.z - A.it[i].z)); } }
  const R = r.g().res[lv - 1]; say(`延迟 ${lat} 毫秒，3 部手机，第 ${lv} 关搬完，画面不会跳`, !!R && R.all === 1 && q(J, 0.99) < 7, R ? `${R.t}s 坏${R.br} 画面速度 p99=${q(J, 0.99).toFixed(1)} max=${q(J, 1).toFixed(1)} 米/秒，跟房主差 p50=${q(E, 0.5).toFixed(2)}` : '剩 ' + left(A));
}
{ const r = start({ lv: 5, humans: 6, bots: 0, lat: 250, gap: 260, jit: 60 }); run(r, 420); const R = r.g().res[4]; say('六部手机、延迟 250 毫秒、每人一秒 4 包，第 5 关搬完', !!R && R.all === 1, R ? R.t + 's' : left(r.cs[0].mvr())); } // 4
{ // 5 房主抬着东西的时候走掉
  const r = start({ lv: 2, humans: 3, bots: 0, lat: 250, gap: 90, jit: 60 }), h2 = r.cs[1].mvr(); run(r, 60, () => { const h = r.cs[0].mvr(), i = h.cl.p1.i; return h.t > 4 && i >= 0 && r.cs[0].x('MVR_K')[h.it[i].k].big && h.it[i].by.length > 1; }); const ld = h2.it.filter(o => o.st === 4).length; r.cs[0].off = true; r.net.setOnline(); r.net.at(1500, () => { r.net.truth.hostId = 'p2'; r.net.push(); }); run(r, 420); const R = r.g().res[1]; say('房主抬到一半走了：新房主接着算，搬完', !!R && R.all === 1, R ? `走的时候 ${ld} 件，最后 ${R.ld}/${R.tot} ${R.t}s` : '剩 ' + left(h2)); }
{ // 6 中途进来的人
  const { mkClient } = require('./mvr_sim.js'), r = start({ lv: 1, humans: 2, bots: 1, lat: 200, gap: 90, jit: 40 }), clone = o => JSON.parse(JSON.stringify(o)); run(r, 5); r.net.truth.players.push({ id: 'p9', name: 'p9' }); const c = mkClient(r.net, 'p9'); c.env.S = clone(r.net.truth); c.env.role = 'guest'; r.cs.push(c); r.net.setOnline(); r.net.push(); c.bind(); c.mvr().auto = 1; run(r, 300); const w = c.mvr(); say('中途进来的人先看着，不会出错', !!w && !w.inG && w.it.length > 5); r.cs[0].x('mvrNext')(); for (let i = 0; i < 240; i++) r.net.tick(); const g = c.env.S.g; for (const x of r.cs) x.bind(); say('下一关他就加入了', g.lv === 1 && g.ids.includes('p9'), g.ids.join(',')); }
{ // 7 规则
  const mk = (n, k) => { const r = start({ lv: 1, humans: 1, bots: n - 1, auto: false }), c = r.cs[0], h = c.mvr(); c.x('mvrBrain = (h, p) => { const u = h.tu && h.tu[p.id]; p.ux = u ? u[0] : 0; p.uz = u ? u[1] : 0; }'); const L = h.L; L.cols.length = 0; L.items.length = 0; const it = h.it.find(o => o.k === k); h.it = [it]; it.x = 4; it.z = 4; it.a = 0; for (let i = 0; i < 230; i++) r.net.tick(); return { r, c, h, it }; };
  const pull = (n, dir) => { const { r, c, h, it } = mk(n, 'sofa'), T = c.x('mvrTake'), ids = h.G.ids; ids.forEach((id, i) => { const p = h.p[id], s = c.x('mvrSpot')(it, i); p.x = s.x; p.z = s.z; T(h, id, 1, h.it.indexOf(it), i); }); c.x('mvrIndex')(h); const x0 = it.z, xx = it.x; let slip = 0; for (let i = 0; i < 90; i++) { h.tu = {}; ids.forEach((id, j) => { h.tu[id] = dir === 'same' ? [0, 1] : [j ? -1 : 1, 0]; }); h.keys = dir === 'same' ? { s: 1 } : { d: 1 }; r.net.tick(); if (!it.by.length || it.by.length < n) slip = 1; } return { d: Math.hypot(it.z - x0, it.x - xx), slip }; };
  const one = pull(1, 'same').d, two = pull(2, 'same').d, op = pull(2, 'opp'); say('沙发：两个人抬快很多，一个人也搬得动', two > one * 1.9 && one > 0.35, `1.5 秒走 一个人 ${one.toFixed(2)} 米、两个人 ${two.toFixed(2)} 米`); say('两个人拉反方向太久会手滑', op.slip === 1);
  const r = start({ lv: 1, humans: 3, bots: 0, lat: 100, gap: 90, jit: 20 }); run(r, 4); const v = r.cs[1].x('mvrVote'); v('skip'); run(r, 1); say('三个人里一个人按跳过：还不算', r.net.truth.g.lv === 0); r.cs[2].x('mvrVote')('skip'); run(r, 1.2); say('过半按跳过：去下一关', r.net.truth.g.lv === 1); }
console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exit(fails ? 1 : 0);
