// 「第一次玩的真人」来抓：不会作弊，只用画面和声音给他的东西。hide_sim.js 用，也给 t_hide_play.js 用
// 知道的：看得到有人在动（8 米内、没墙挡，慢半秒）、出声的方向（越远越不准）、画面上的冷热（有的话）。其他就是乱逛、戳旁边没戳过的东西
module.exports = `(G, b, dt) => {
  const h = hid, A = b.nw = b.nw || { bad: {}, wait: 0, sus: {} }, c = { x: 0, z: 0, jump: 0, rot: 0 }, M = h.M; if (!b.ai) b.ai = {}; const I = b.ai; if (G.ph !== 'seek' || b.stun > 0) return c; A.wait -= dt; A.look = (A.look || 0) - dt;
  const go = (x, z, n) => { const e = hidGo(b, x, z, n); if (e && I.jump) { I.jump = 0; e.jump = 1; } return e; }, props = r => M.props.filter(p => !HID_P[p.k].no && !A.bad[p.i] && p.y < 1.4 && hidDist(p, b) < r);
  if (A.look <= 0) { A.look = 0.3; for (const id of hidHiders(G)) { const o = h.b[id], d = hidDist(o, b); if (d < 8 && (o.mv > 0.5 || o.p < 0) && hidLOS(b, o)) { A.sus[id] = (A.sus[id] || 0) + 0.3; if (A.sus[id] > 0.6) { A.tg = { id }; A.tt = 0; } } else A.sus[id] = 0; } }
  const q = h.heard[h.heard.length - 1]; if (q && q.t !== A.hq && !A.tg) { A.hq = q.t; const d = hidDist(q, b), r = (1 + d * 0.35) * Math.random(), a = Math.random() * 6.28; A.goal = { x: q.x + Math.cos(a) * r, z: q.z + Math.sin(a) * r }; A.n = 3; I.path = null; }
  const H = h.heat == null ? -1 : h.heat; if (H >= 0) { if (H >= 2 && !A.tg && !(A.n > 0)) { A.n = 2; A.goal = null; } else if (H === 1 && !A.goal) { const a = Math.random() * 6.28, r = 2.5 + Math.random() * 2.5; A.goal = { x: clamp(b.x + Math.cos(a) * r, M.x0 + 1, M.x1 - 1), z: clamp(b.z + Math.sin(a) * r, M.z0 + 1, M.z1 - 1) }; A.n = 0; } }
  if (A.tg) { const t = A.tg, o = t.id ? h.b[t.id] : M.props[t.i]; A.tt = (A.tt || 0) + dt; if (!o || A.tt > 7 || (t.id && hidIsSeek(G, t.id))) { A.tg = null; return c; } const col = t.id ? (o.p >= 0 ? hidPropCol(hidPropOf(o).k, o.x, o.y, o.z, o.a) : hidCol(o.x, o.z, 0.6, 0.6, 0, o.y, o.y + 1.6)) : o.c || hidPropCol(o.k, o.x, o.y, o.z, o.a), e = hidEdge(col, b.x, b.z), off = e < 2.2 && hidWallOff(b, col, hidWallsBy(b.x, b.z, 2.5));
    if (e < 1.5 && !off) { if (A.wait <= 0 && b.fing > 0 && b.pcd <= 0) { A.wait = 0.55 + Math.random() * 0.5; if (t.id && Math.random() < 0.2) return c; /* 手忙脚乱戳空 */ hidPoke(G, b, { ...(t.id ? { id: t.id } : { i: t.i }), c: col }); if (!t.id) { A.bad[t.i] = 1; A.tg = null; } else if (o.mv < 0.3) A.tg = null; } return c; }
    const g = go(o.x, o.z, 0.5); if (!g) { if (!t.id) A.bad[t.i] = 1; A.tg = null; return c; } return Object.assign(c, g); }
  if (A.goal) { const g = go(A.goal.x, A.goal.z, 1); if (g) return Object.assign(c, { ...g, x: g.x * 0.85, z: g.z * 0.85 }); A.goal = null; if (A.n == null) A.n = Math.random() < 0.6 ? 1 : 0; return c; }
  if (A.n > 0 && b.fing > 0) { A.n--; const L = props(3.2), X = hidHiders(G).filter(id => hidDist(h.b[id], b) < 3.2).map(id => ({ id })), Y = h.dec.filter(d => hidDist(d, b) < 3.2).length; const n = L.length + X.length + Y; if (n) { const k = Math.floor(Math.random() * n); A.tg = k < X.length ? X[k] : k < X.length + L.length ? { i: L[k - X.length].i } : null; A.tt = 0; I.path = null; } return c; }
  if (A.n > 0 && H >= 2) return c; /* 很烫可是手指累了：站着等 */
  A.n = null; const r = hidRoam(G, b); A.goal = { x: r.x, z: r.z }; return c;
}`;
