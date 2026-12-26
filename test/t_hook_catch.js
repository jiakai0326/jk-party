// node test/t_hook_catch.js（不开浏览器，几秒）。拿旧版来量：GOU_SRC=旧的 g_hook.js node test/t_hook_catch.js
// 🪝 勾勾乐：别人的网络停 0.7 到 2 秒再回来，他在我的手机上要很快回到真的位置；平常的网络不可以变差；换手机送位置、刚重开网页也不会坏
// 量法：两部手机跑真的 g_hook.js（hook_sim.js）。「错」= 画的位置离他真的位置（算上路上的延迟）超过 46 格，也就是钩子勾得到的距离
const { match, rng, F } = require('./hook_sim.js'); let bad = 0;
const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); }, q = (a, p) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) * p)] : 0; };
const NET = { 平常: { lat: 60, jit: 20 }, 差: { lat: 150, jit: 60, loss: 0.05 }, 服务器: { lat: 150, jit: 40, loss: 0.02, gap: 430 } };
function one(net, kind, D, seed) { // 走路走到一半网络停 D 毫秒；kind = 停的时候他做了什么
  const T0 = 600 + seed * 37 % 200, T1 = T0 + D, m = match({ ...net, seed: seed * 7919 + 1, stall: D ? [[T0, T1]] : [] }), { a, b, R } = m; a.me.x = a.me.y = 80; b.me.x = 100; b.me.y = 550;
  let dir = (R() - 0.5) * 0.6, go = 1, did = 0, wrong = 0, tele = 0; const ev = T0 + R() * Math.max(D, 200), tr = [], es = [], L = Math.round(net.lat / F), P = a.sees;
  while (m.t() < T1 + 1500) {
    if (!did && m.t() >= ev) { did = 1; if (kind === '转弯') dir += (R() < 0.5 ? -1 : 1) * (1.2 + R() * 1.9); if (kind === '停下') go = 0; if (kind === '闪现') b.x('gouBlink')(b.me, 'pb', dir + (R() - 0.5) * 3); }
    if (b.me.x > 1300 || b.me.x < 60 || b.me.y < 60 || b.me.y > 1040) dir = Math.atan2(550 - b.me.y, 700 - b.me.x);
    b.g.joy = go ? { x: Math.cos(dir), y: Math.sin(dir) } : null; const px = P.x, py = P.y; m.net.step(); tr.push([b.me.x, b.me.y]); if (m.t() < T1 + net.lat * 0.5) continue;
    const o = tr[Math.max(0, tr.length - 1 - L)], e = Math.hypot(P.x - o[0], P.y - o[1]); es.push(e); if (e > 46) wrong += F; if (Math.hypot(P.x - px, P.y - py) > 34) tele++;
  }
  return { wrong, tele, es };
}
const many = (n, k, D, N = 40) => { const r = []; for (let s = 1; s <= N; s++) r.push(one(NET[n], k, D, s)); return { med: Math.round(q(r.map(x => x.wrong), 0.5)), p90: Math.round(q(r.map(x => x.wrong), 0.9)), tele: +(r.reduce((a, x) => a + x.tele, 0) / N).toFixed(1), e95: Math.round(q(r.flatMap(x => x.es), 0.95)) }; };
for (const n of ['平常', '差', '服务器']) for (const k of ['直走', '转弯', '停下', '闪现']) { // 停完回来
  const r = [700, 1000, 1500, 2000].map(D => many(n, k, D)), lim = n === '服务器' ? [380, 380, 420, 480] : [220, 250, 320, 420], t = k === '闪现' ? 1.4 : 0.5;
  say(`${n}网络，停 0.7 / 1 / 1.5 / 2 秒，那时候他${k}：很快回到真的位置，不是瞬移`, r.every((x, i) => x.med <= lim[i] && x.tele <= t), '错几毫秒（中间）' + r.map(x => x.med).join(' / ') + '，9 成 ' + r.map(x => x.p90).join(' / ') + '，一格跳超过 34 格的次数 ' + r.map(x => x.tele).join(' / '));
}
{ const r = ['直走', '转弯', '停下'].map(k => many('平常', k, 0)); say('平常网络没有停：一直画得准（直走、停下 0，转弯 9 成的时候 50 格以内）', r.every(x => x.med === 0 && x.tele === 0) && r[0].e95 <= 10 && r[1].e95 <= 50 && r[2].e95 <= 25, JSON.stringify(r)); }
for (const [nm, hop, hole, lim] of [['没有换', 0, 0, 20], ['慢 3 秒', -3000, 0, 520], ['快 3 秒', 3000, 0, 20], ['慢 0.5 秒，中间 5 秒没人送', -500, 5000, 650], ['慢 3 秒，中间 5 秒没人送', -3000, 5000, 1250]]) { // 房主换人：电脑归别的手机送，时钟不一样
  let W = 0; const N = 20; for (let s = 1; s <= N; s++) { const m = match({ lat: 40, jit: 15, seed: s * 97, stall: hole ? [[3000, 3000 + hole]] : [] }), { a, b, R } = m, tr = []; let dir = 0, tn = 0, on = 0; b.me.x = 700; b.me.y = 550; b.x('(f => { const g = gouStamp; gouStamp = (m, b, n) => { g(m, b, n); m.n += f(); return m; }; })')(() => (on ? hop : 0));
    while (m.t() < 7000 + hole) { if (m.t() > 3000 + hole * 0.9) on = 1; if (m.t() > tn) { tn = m.t() + 700 + R() * 900; dir = Math.atan2(550 - b.me.y, 700 - b.me.x) + (R() - 0.5) * 2.4; } b.g.joy = { x: Math.cos(dir), y: Math.sin(dir) }; m.net.step(); tr.push([b.me.x, b.me.y]); const o = tr[Math.max(0, tr.length - 4)]; if (m.t() > 3040 + hole && Math.hypot(a.sees.x - o[0], a.sees.y - o[1]) > 46) W += F; } }
  say(`换一台手机送位置，时钟${nm}：对得回来`, W / N <= lim, '错 ' + Math.round(W / N) + ' 毫秒');
}
for (const [nm, net] of [['平常', NET.平常], ['服务器', NET.服务器]]) for (const [who, D] of [['pb', 1120], ['pa', 1120], ['pb', 540], ['pb', 20000]]) { // 网络慢 / 手机在载地图，晚一点才看到这一局开始：以前整局的时间都慢这么多（自己还在倒数，别人已经可以打）
  const m = match({ ...net, late: { [who]: D }, seed: 5 }), el = c => c.x('gouEl(gouG())'); let was = -1e9, back = 0; for (let t = 0; t < 2000; t += F) { m.net.step(); const e = el(m.a); if (e < was) back = 1; was = e; } const d = Math.abs(el(m.a) - el(m.b)); say(`${nm}网络，${who === 'pa' ? '我' : '他'}晚 ${D} 毫秒才看到开局：2 秒内两台的时间差不到 0.5 秒，时间不会倒退`, d < 0.5 && !back, '差 ' + d.toFixed(2) + ' 秒');
}
{ // 刚重开网页，第一个收到的是闪现 / 被吞，不是位置：人不可以不见（位置变成 NaN，那一局都看不到他）
  const m = match({ lat: 60 }), { a, b } = m; b.me.sent = 1e12; for (let k = 0; k < 10; k++) m.net.step(); b.x('gouBlink')(b.me, 'pb', 0); for (let k = 0; k < 10; k++) m.net.step(); b.me.sent = 0; for (let k = 0; k < 60; k++) m.net.step();
  say('先收到闪现才收到位置：看得到他，站在对的地方', Math.hypot(a.sees.x - b.me.x, a.sees.y - b.me.y) < 5, a.sees.x + ',' + a.sees.y + ' 真的 ' + Math.round(b.me.x) + ',' + Math.round(b.me.y));
  const m2 = match({ lat: 60 }), p = m2.a.sees, s = m2.b.me; s.sent = 1e12; m2.net.step(); m2.a.on.onMsg({ t: 'gom', id: 'pb', r: 1, x: 500, y: 500, f: 0, h: 60, s: 0, i: 0, p: 0, e: 'pa', n: 5 }); for (let k = 0; k < 10; k++) m2.net.step(); say('先收到「被吞」才收到位置：位置还是数字', p.x === p.x && Math.hypot(p.x - 500, p.y - 500) < 5, p.x + ',' + p.y);
}
console.log('BAD', bad, 'ERRORS []'); process.exit(bad ? 1 : 0);
