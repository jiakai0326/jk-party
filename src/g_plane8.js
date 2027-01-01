  // ═════════ 🎪 破烂航空 · 后面几关的新麻烦（2027-01-02）═════════
  // call 塔台点名：机长（或一个人）看得到顺序，喊名字；被叫到的人才可以按 · mask 没氧气：罩子只够一半的人，要轮流戴
  // cr 大箱子滑出来：两个人一起推才动 · rv 方向盘反了 · med 生病（机器任务的一种，在 g_plane4 的 PLJ.K）
  Object.assign(PLY.K, { call: { n: '塔台点名', i: '📣', d: 26, pn: 1, s: '叫到你的名字，你才按' }, mask: { n: '没有氧气了', i: '😷', d: 17, pn: 1, s: '罩子不够，轮流戴！太多人抢就没有用' } });
  const PLE8 = { O: 8.5, R: 2.1, CT: 32, CH: 2.6, CZ: 6.2, RV: 13 }; // O 一口气几秒 · R 戴着补多快 · CT 箱子几秒 · CH 推几秒 · CZ 箱子在哪里 · RV 反几秒
  const pl8Mk = hu => Math.max(1, Math.floor(hu / 2));
  function pl8New(h, G, k, y, hu, cab) { const w = h.w, rn = a => a[Math.floor(Math.random() * a.length)]; if (k === 'call') { const P = cab.slice(); y.n = hu.includes(w.pi) ? w.pi : rn(cab.filter(id => hu.includes(id)).concat(cab).slice(0, 1)); y.nd = Math.min(9, 3 + cab.length + 1); y.sq = []; for (let i = 0; i < y.nd; i++) { let c; do c = rn(P); while (P.length > 1 && c === y.sq[i - 1]); y.sq.push(c); } y.c = 0; y.x = 0; y.ct = 0; } else { y.o2 = {}; y.hm = {}; for (const id of cab) y.o2[id] = 1; y.m = pl8Mk(cab.length); } }
  function pl8Host(h, G, dt) { // plyHost 每一格叫：回传 1 = 我处理了
    const w = h.w, y = w.py, hu = plyHu(h, G), bot = id => !hu.includes(id); if (y.k === 'call') { y.ct += dt; if (!G.ids.includes(y.n)) { w.py = null; w.yt = 5; return 1; } if (bot(y.sq[y.c]) && y.ct > 1.1 + (bot(y.n) ? 0.4 : 0.9)) pl8Call(h, y.sq[y.c]); return 1; }
    if (y.k !== 'mask') return 0; const L = y.L.filter(id => G.ids.includes(id)), B = L.filter(bot); { /* 电脑：真人在戴就让，空出来才戴最没气的 */ const H = L.filter(id => !bot(id) && y.hm[id]).length; B.sort((a, b) => y.o2[a] - (y.hm[a] ? 0.25 : 0) - (y.o2[b] - (y.hm[b] ? 0.25 : 0))); B.forEach((id, i) => { y.hm[id] = i < y.m - H ? 1 : 0; }); }
    const on = L.filter(id => y.hm[id]), ok = on.length <= y.m; for (const id of L) { y.o2[id] = clamp(y.o2[id] + (y.hm[id] && ok ? dt * PLE8.R / PLE8.O : -dt / PLE8.O), 0, 1); if (y.o2[id] <= 0) { y.w = id; plyEnd(h, 0); return 1; } } y.ov = ok ? 0 : 1; if (y.t > PLY.K.mask.d) plyEnd(h, 1); return 1;
  }
  function pl8Call(h, id) { const w = h.w, y = w.py; if (id !== y.sq[y.c]) { y.x++; y.e = [(y.e ? y.e[0] : 0) + 1, id]; y.t += 2; if (y.x >= 3) plyEnd(h, 0); return; } y.c++; y.ct = 0; plnStat(w, id, 'yl'); if (y.c >= y.nd) { plnStat(w, y.n, 'yl', 2); plyEnd(h, 1); } }
  function pl8Do(h, id, k, i) { const y = h.w.py; if (k === 'yk' && y.k === 'call' && y.L.includes(id) && !(y.cd8 && y.cd8[id] > y.t)) { (y.cd8 = y.cd8 || {})[id] = y.t + 0.4; pl8Call(h, id); } else if (k === 'ym' && y.k === 'mask' && y.L.includes(id)) y.hm[id] = i ? 1 : 0; }

  // ───── 📦 大箱子 · 🙃 方向盘反了 ─────
  function pl8Big(h, G, dt, up) { // 房主：机舱里的大事（不停住大家）
    const w = h.w, T = G.T || PLN_T.m, V = G.ev || {}, n = G.ids.length; if (G.nj || !up || n < 3 || G.tu) { if (!up) w.cr = null; } else if (V.cr) { if (!w.cr) { if (w.cn8 == null) w.cn8 = T * (0.2 + Math.random() * 0.14); if (w.t > w.cn8 && w.t < T - 30 && !w.bg && !w.wg && !w.sw && !(w.py && !V.db)) { w.cr = [(Math.random() < 0.5 ? -1 : 1) * 0.15, 0, 0]; w.cn8 = w.t + T * 0.42; plnJolt(h, 0.7); } } else { const c = w.cr; c[2] += dt * (plyPn(w) ? 0.2 : 1); const on = G.ids.filter(id => { const p = h.p[id]; return p && p.u && p.u[0] === 'push' && !(p.st > 0) && plnD(p, c[0], PLE8.CZ) < 2.3; }); c[3] = on.length; c[1] = clamp(c[1] + (on.length > 1 ? dt / PLE8.CH * (1 + (on.length - 2) * 0.3) : -dt * 0.15), 0, 1); if (c[1] >= 1) { for (const id of on) plnStat(w, id, 'en'); w.cr = null; w.ck8 = (w.ck8 || 0) + 1; plnHeal(w, 4); plqRest(w); } else if (c[2] > PLE8.CT) { w.cr = null; w.cx8 = (w.cx8 || 0) + 1; plnHurt(h, 34, 'box'); plnJolt(h, 1.2); } } }
    if (V.rv && up && !G.tu) { if (w.rn8 == null) w.rn8 = T * (0.3 + Math.random() * 0.2); if (w.t > w.rn8) { w.rv = w.t + PLE8.RV; w.rn8 = w.t + T * 0.45; } }
  }
  const plqRest = w => { w.nx = Math.max(w.nx, 5); w.jn = Math.max(w.jn == null ? 9 : w.jn, 4); }; // 大事过了：喘口气几秒
  const plqFix = G => { if (role === 'host' && G.v !== 2 && G.ph !== 'over' && pln && !pln.fix) { pln.fix = 1; plnSave(st => { const g = st.g; if (st.game !== 'plane' || !g || g.v === 2) return false; g.v = 2; g.tu = 0; plrSet(g); if (g.air) g.air.hp = 100; g.rn = (g.rn || 0) + 1; }); } }; // 更新之前就在玩的房间：照新规则，这一关干净地重开
  const pl8Rv = w => (w.rv || 0) > w.t;
  const pl8Snap = w => ({ tu: w.tu || 0, v8: [w.cr ? w.cr.map(pln2) : 0, w.cn8 == null ? -1 : pln2(w.cn8), w.ck8 || 0, w.cx8 || 0, pln2(w.rv || 0), w.rn8 == null ? -1 : pln2(w.rn8)] }), pl8In = (w, m) => { w.tu = m.tu || null; const v = m.v8; if (!v) return; w.cr = v[0] || null; w.cn8 = v[1] < 0 ? undefined : v[1]; w.ck8 = v[2]; w.cx8 = v[3]; w.rv = v[4]; w.rn8 = v[5] < 0 ? undefined : v[5]; };
