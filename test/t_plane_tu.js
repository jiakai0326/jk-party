// 🎓 破烂航空 · 第 0 关「熟悉一下」：不开浏览器。真人照画面那一句话和光柱做（不知道别的），每一步都做得到、不会死、做完自己去第 1 关
const { start, clone } = require('./pln_sim.js'); let bad = 0; const ck = (ok, t) => { console.log((ok ? '✓ ' : '✗ ') + t); if (!ok) bad++; };
function play(o) { // 每个真人：看自己手机的目标 → 走过去 → 按住 / 按
  const R = start({ ...o, tour: 1, tu: 1, auto: false, air: 1 }), hist = []; let t = 0, hpMin = 100, last = -1; const sp = {};
  while (t < 420) {
    for (const c of R.cs) { if (c.off) continue; const h = c.h(); if (!h || !h.w) continue; const G = c.env.S.g; if (G.ph !== 'fly' || !G.tu) continue; const u = h.w.tu, p = h.me; h.joy = null; h.press = 0; if (!u) continue; if (o.idle) continue; const g = c.x('plqGoal')(h, G);
      const y = h.w.py; if (y && y.k === 'pass') { if (y.h === c.id && y.t > 0) { sp[c.id] = (sp[c.id] || 0) + 1; if (sp[c.id] % 50 === 0) c.x('plnSend1')('yp', y.L.indexOf(y.x)); } continue; }
      if (u.s === 0 && !u.ok[c.id]) { h.joy = { x: Math.cos(t * 3), y: Math.sin(t * 3) }; continue; }
      if (g && g.x != null) { const d = Math.hypot(g.x - p.x, g.z - p.z), q = c.x('plnWay')(p, g.x, g.z), stop = u.s === 1 ? 0.3 : u.s === 3 ? 1.3 : 1; if (d > stop) h.joy = { x: q[0], y: q[1] }; }
      const n = h.near; if (!n) continue; if (n.hold) { if (/fire|stomp|door|hold/.test(n.k)) h.press = 1; } else if (n.k === 'get' && u.s === 2) { sp.g = (sp.g || 0) + 1; if (sp.g % 20 === 0) c.x('plnSend1')('get', n.i); } else if (n.k === 'job' && u.s === 3 && u.t > 6) { const j = h.w.jb.find(q => q.id === n.i); sp['j' + c.id] = (sp['j' + c.id] || 0) + 1; if (j && sp['j' + c.id] % 90 === 0) c.x('plnSend1')('jok', j.id); } }
    R.net.tick(1000 / 30); t += 1 / 30; const H = R.cs.find(c => !c.off && c.env.role === 'host') || R.cs[0], h = H.h(), g = H.env.S.g; if (!g.tu) { return { t, hist, hpMin, g, R }; } if (h && h.w) { hpMin = Math.min(hpMin, h.w.hp); if (h.w.tu && h.w.tu.s !== last) { last = h.w.tu.s; hist.push([last, +t.toFixed(0)]); } if (o.ev) o.ev(t, R, h); }
  } const h = R.cs[0].h(); return { t, hist, hpMin, g: R.g(), R, stuck: h && h.w && h.w.tu };
}
for (const [n, b] of [[1, 3], [2, 2], [3, 1], [4, 0], [5, 0], [8, 0]]) { const r = play({ humans: n, bots: b }); ck(!r.stuck && r.hpMin >= 99.9, `${n} 个真人 ${b} 个电脑：${r.t.toFixed(0)} 秒做完，没掉血　${r.hist.map(q => q.join('@')).join(' ')}`); ck(r.g.ph === 'air' && r.g.tr === 1 && !r.g.tu && r.g.ev && r.g.T < 200, `做完自己去第 1 关（机场）`); if (r.stuck) console.log(JSON.stringify(r.stuck)); }
{ const r = play({ humans: 1, bots: 0 }); ck(!r.stuck && r.hpMin >= 99.9, `只有一个人，没有电脑：${r.t.toFixed(0)} 秒`); }
{ const r = play({ humans: 4, bots: 0, idle: 1 }); ck(!r.stuck && r.hpMin >= 99.9, `四个人都不动：每一步自己过，${r.t.toFixed(0)} 秒，不会卡住`); }
{ let d = 0; const r = play({ humans: 4, bots: 0, ev: (t, R) => { if (t > 30 && !d) { d = 1; const c = R.cs[0]; c.off = true; R.net.setOnline(); R.net.at(3000, () => { const s = clone(R.net.truth); s.hostId = 'p2'; R.net.truth = s; R.net.push(); }); } } }); ck(!r.stuck, `房主中途走了，换人接：${r.t.toFixed(0)} 秒做完`); }
{ const R = start({ humans: 3, bots: 1, tour: 1, tu: 1, auto: false, air: 1 }); for (let i = 0; i < 90; i++) R.net.tick(33); R.cs[0].x('plqTuEnd')(); for (let i = 0; i < 30; i++) R.net.tick(33); const g = R.g(); ck(g.ph === 'air' && !g.tu, '房主按「跳过」：马上去第 1 关'); }
{ const R = start({ humans: 3, bots: 1, tour: 6, auto: false }); const g = R.net.truth.g; delete g.v; delete g.ap; for (const c of R.cs) { delete c.env.S.g.v; } for (let i = 0; i < 60; i++) R.net.tick(33); const q = R.g(); ck(q.v === 2 && q.rn === 1 && q.ph === 'fly' && q.ap === 3, '更新之前开的房间：照新规则把这一关重开一次'); for (let i = 0; i < 90; i++) R.net.tick(33); ck(R.g().rn === 1, '只重开一次'); }
console.log(bad ? `✗ ${bad} 个不对` : '✓ 练习关全部对'); process.exit(bad ? 1 : 0);
