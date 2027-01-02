// 🪢 绑在一起：玩到一半有人重开网页（纯 node，几十秒）。每一章抽 2 关，3 个真人 + 1 个电脑，房主 / 客人轮流在不同时间重开，全部要走得完；
// 回来以后要在队友旁边（不可以一个人掉回存档点），时间不可以从头算。再测保险：有人真的一个人留在后面，会自动接过去。
// node test/t_bond_back.js           全部；node test/t_bond_back.js 72,40   只跑这几关
const { start, reload } = require('./bond_sim'); let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
const pick = (process.argv[2] || '').split(',').filter(Boolean).map(Number), LV = pick.length ? pick : [4, 8, 12, 16, 21, 24, 29, 32, 37, 40, 45, 48, 52, 56, 60, 64, 67, 72];
const near = (b, id, G) => Math.min(...G.ids.filter(x => x !== id).map(x => Math.hypot(b.b[x].x - b.b[id].x, b.b[x].y - b.b[id].y)));
for (const lv of LV) for (const mode of ['host', 'guest']) {
  const R = start({ humans: 3, bots: 1, lv, lat: 90, jit: 40 }), { net, cs } = R; for (const c of cs) { c.bnd().strict = 1; c.bnd().gag = 1; }
  const gaps = [1200, 5000, 2500, 9000], every = lv > 48 ? 17 : 11; let n = 0, next = 6, chk = null, far = 0, back = 0, tm = 0, k = 0, ok = 0, tLast = 0; const MAX = 60 * 420;
  for (let f = 0; f < MAX; f++) {
    net.tick(); const g = net.truth.g; if (g.lv !== lv - 1 || g.ph !== 'play') { ok = 1; break; } const sec = f / 60, ref = cs.find(c => !c.off && c.bnd() && !c.bnd().rj); if (ref) tLast = ref.bnd().t;
    if (chk && sec > chk.at) { const c = cs[chk.i], b = c.bnd(), G = c.env.S.g; if (b && b.b[c.id] && (G.rs || 0) === chk.rs && g.lv === lv - 1) { k++; const d = b.b[c.id].in ? 0 : near(b, c.id, G); if (d > 340) { far++; back = Math.round(d); } if (b.t < chk.t) tm++; } chk = null; }
    if (sec > next) { const i = mode === 'host' ? 0 : 1 + (n % 2), gap = gaps[n % 4]; reload(R, i, gap); chk = { i, at: sec + gap / 1000 + 3, rs: g.rs || 0, t: tLast }; n++; next = sec + gap / 1000 + every; }
  }
  const B = cs[0].bnd(); say(`level ${lv}: the ${mode} reloads the page ${n} times and the team still finishes`, ok, ok ? '' : `seg ${B.done} cp ${net.truth.g.cp} ` + net.truth.g.ids.map(id => Math.round(B.b[id].x - B.L.segs[B.done].x0) + ',' + Math.round(B.b[id].y - B.L.segs[B.done].ay)).join(' '));
  say('  back beside the team, the clock goes on', !far && !tm, `${k} 次看过，离太远 ${far}（${back}），时间倒退 ${tm}`);
}
// 保险：三个人已经过了一段，一个人还在上一个存档点（没有人记得他在哪里的时候就是这样）：接得上，全队走得完
for (const [lv, hum, who] of [[72, 3, 0], [72, 3, 2], [64, 3, 1], [56, 1, 0], [48, 3, 0], [40, 3, 0], [31, 2, 1], [24, 3, 0], [12, 3, 1]]) for (const q of pick.length ? [] : [0.3, 0.6, 0.9]) {
  const R = start({ humans: hum, bots: 4 - hum, lv, lat: 90 }), { net, cs } = R; for (const c of cs) { c.bnd().strict = 1; c.bnd().gag = 1; } for (let f = 0; f < 60; f++) net.tick();
  const L = cs[0].bnd().L, ids = net.truth.g.ids, j = Math.max(1, Math.round((L.segs.length - 2) * q)), a = L.segs[j - 1], z = L.segs[j], me = ids[who], chs = new Set([...L.plates, ...L.multi, ...L.movers.filter(M => M.ch), ...L.eggs, ...L.pulls, ...L.crates].filter(o => o.ch && (o.x || (o.ps && L.plates[o.ps[0]].x) || o.x0 || 0) < z.ax).map(o => o.ch));
  const GS = () => (hum > 1 ? net.truth : cs[0].env.S).g; /* 一个人玩不经服务器 */ GS().cp = j; for (const ch of chs) if (ch[0] !== '~') GS().on[ch] = 1; if (hum > 1) net.push(); for (let f = 0; f < 30; f++) net.tick();
  ids.forEach((id, i) => { const s = id === me ? a : z; for (const c of cs) Object.assign(c.bnd().b[id], { x: s.ax + i * 12, y: s.ay - 18, px: s.ax, py: s.ay - 18, tx: s.ax + i * 12, ty: s.ay - 18, vx: 0, vy: 0, in: null, on: null, hk: 0 }); });
  const d0 = Math.round(Math.hypot(z.ax - a.ax, z.ay - a.ay)); let ok = 0, t = 0; for (; t < 60 * 420; t++) { net.tick(); const g = GS(); if (g.lv !== lv - 1 || g.ph !== 'play') { ok = 1; break; } }
  const B = cs[0].bnd(); say(`level ${lv}: ${me} stays one checkpoint behind (${d0} away, part ${j}) and the team still finishes`, ok, (t / 60).toFixed(0) + ' 秒' + (ok ? '' : ` seg ${B.done} ${B.L.segs[B.done].k} ` + ids.map(id => Math.round(B.b[id].x - B.L.segs[B.done].x0) + ',' + Math.round(B.b[id].y - B.L.segs[B.done].ay)).join(' ')));
}
// 保险 ③：三个人都上去了，一个人还在墙脚，谁都不动（第 59 关 0.8 秒一包的时候卡过一次）：18 秒后自动接上去，队友留在原地、没有人掉
for (const [hum, gap, who] of pick.length ? [] : [[3, 800, 0], [3, 0, 2], [4, 0, 3]]) {
  const R = start({ humans: hum, bots: 4 - hum, lv: 59, lat: 120, jit: 40, auto: false, ...(gap ? { gap } : {}) }), { net, cs } = R; for (const c of cs) { c.bnd().strict = 1; c.bnd().gag = 1; c.bnd().botsOff = 1; } for (let f = 0; f < 60; f++) net.tick(); net.truth.g.cp = 3; net.push(); for (let f = 0; f < 60; f++) net.tick();
  const s = cs[0].bnd().L.segs[3], ids = net.truth.g.ids, up = [[212, -18], [226, -18], [240, -18]]; let u = 0; ids.forEach((id, i) => { const p = i === who ? [122, 94] : up[u++]; for (const c of cs) Object.assign(c.bnd().b[id], { x: s.x0 + p[0], y: s.ay + p[1], tx: s.x0 + p[0], ty: s.ay + p[1], vx: 0, vy: 0, on: null, in: null }); });
  const o = (cs.find(c => c.id === ids[who]) || cs[0]).bnd(), f0 = net.truth.g.lf || 0; let t = 0; for (; t < 60 * 60; t++) { net.tick(); if (o.b[ids[who]].y < s.ay && o.b[ids[who]].x > s.x1) break; } for (let f = 0; f < 120; f++) net.tick();
  say(`level 59: ${ids[who]} left at the foot of the wall is brought up`, t < 60 * 50 && ids.every(id => o.b[id].y < s.ay) && (net.truth.g.lf || 0) === f0, (t / 60).toFixed(0) + ' 秒');
}
console.log(bad ? `\nBACK FAIL ${bad}` : '\nBACK OK'); process.exit(bad ? 1 : 0);
