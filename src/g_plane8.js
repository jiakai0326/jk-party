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

  // ───── 🛂 机场越后面越乱：输送带卡住、安检没电、鸡叼走印章、名单换人、大家赶飞机（G.ev.ax）─────
  // jam 两个人同一秒按「拉」 · blk 只有看行李的人知道拉哪一个开关 · th 一只鸡叼着印章跑，抓到才可以盖章 · swap 名单跑去别人手上 · rush 人多、来得快
  // 一次只来一件；24 秒没弄好算做错一次（跟别的错一样，三次掉一颗心）
  const PA8 = { SW: [[-6.7, 4.6, '红色', '#ff5a4a'], [6.7, 4.6, '蓝色', '#4f9dff']], TT: 24, SY: 1.1, V: 2.9 };
  const pa8Ax = G => ((G.ev || {}).ax || []), pa8On = (h, k) => !!(h.a && h.a.x && h.a.x.k === k), pa8Need = G => Math.min(2, G.ids.filter(plnHere).length);
  const pa8Stop = (h, k) => (k === 'scan' ? pa8On(h, 'blk') : pa8On(h, 'th')); // 这一台现在不能用
  const pa8TT = G => (G.ids.length < 4 ? 38 : PA8.TT); // 人少给久一点
  function pa8End(h, ok) { const a = h.a; a.x = null; a.xe = [(a.xe ? a.xe[0] : 0) + 1, ok ? 1 : 0]; a.xn = a.t + 9 + Math.random() * 4; if (!ok) plaBad(h, 'mess'); }
  function pa8Host(h, G, dt) {
    const a = h.a, V = pa8Ax(G).filter(k => k !== 'rush'), T = plaT(G); if (!V.length || a.dn) return; if (a.xn == null) { a.xn = Math.max(13 + Math.random() * 4, a.t + (a.t > 2 ? 7 : 0)); a.xi = (G.seed + (a.xc || 0)) % V.length; }
    if (!a.x) { if (a.t < a.xn || a.t > T - 20) return; const k = V[a.xi++ % V.length]; a.xc = (a.xc || 0) + 1; if (k === 'swap') { a.lx = a.li.slice(); a.li = ['', '']; a.xn = a.t + 12; a.xw = (a.xw || 0) + 1; return; } if (k === 'jam' && !a.b.some(b => b.s < 2)) { a.xn = a.t + 2; return; } if (k === 'blk' && !h.aG.some((o, i) => a.g[i].s < 3)) { a.xn = a.t + 2; return; }
      a.x = k === 'jam' ? { k, t: 0, p: {} } : k === 'blk' ? { k, t: 0, c: Math.random() < 0.5 ? 0 : 1 } : { k, t: 0, x: 0.6, z: 0.4, a: Math.random() * 6.28, w: 0 }; return; }
    const x = a.x; x.t += dt; if (x.t > pa8TT(G)) { pa8End(h, 0); return; } if (x.k !== 'th') return; let n = null, d = 99; for (const id of G.ids) { const p = h.p[id], c = p ? plnD(p, x.x, x.z) : 99; if (c < d) { d = c; n = p; } } x.w -= dt; if (d < 2.6 && n) { const f = Math.atan2(x.z - n.z, x.x - n.x), e = Math.max(Math.abs(x.x) / 6, Math.abs(x.z - 0.7) / 6) > 0.85 ? Math.atan2(0.7 - x.z, -x.x) : f; x.a += plnAng(e - x.a) * Math.min(1, dt * 5); } else if (x.w <= 0) { x.w = 0.5 + Math.random(); x.a += (Math.random() - 0.5) * 2.4; }
    const v = PA8.V * (d < 2.6 ? 1 : 0.55) * (x.t > 15 ? 0.6 : 1) /* 跑久了会累 */, ox = x.x, oz = x.z; x.x += Math.cos(x.a) * v * dt; x.z += Math.sin(x.a) * v * dt; plaPush(h, x, 0.3); if (Math.hypot(x.x - ox, x.z - oz) < v * dt * 0.4) x.a += dt * 9;
  }
  function pa8Do(h, id, k, i) { // 房主：有人按了
    const a = h.a, p = h.p[id], x = a.x; if (!x) return; if (k === 'pull' && x.k === 'jam' && plnD(p, PLA.BELT.x, PLA.BELT.z) < 2.9) { x.p[id] = x.t; const L = Object.keys(x.p).filter(q => x.t - x.p[q] < PA8.SY); x.n = [(x.n ? x.n[0] : 0) + 1, L.length]; if (L.length >= pa8Need(h.G)) { for (const q of L) plnStat(a, q, 'st'); pa8End(h, 1); } }
    else if (k === 'flip' && x.k === 'blk' && PA8.SW[i] && plnD(p, PA8.SW[i][0], PA8.SW[i][1]) < 2.5) { if (i === x.c) { plnStat(a, id, 'st'); pa8End(h, 1); } else { plnStat(a, id, 'mi'); x.c = Math.random() < 0.5 ? 0 : 1; x.e = (x.e || 0) + 1; plaBad(h, 'zap'); } }
    else if (k === 'egg' && x.k === 'th' && plnD(p, x.x, x.z) < 2.8) { plnStat(a, id, 'ct'); pa8End(h, 1); }
  }
  function pa8Aim(h, id, put) { const a = h.a, x = a.x; if (!x) return; if (x.k === 'jam') put('pull', 0, PLA.BELT.x, PLA.BELT.z - 0.3, 2.2, 7, '一起拉'); else if (a.hd[id]) return; else if (x.k === 'blk') PA8.SW.forEach((s, i) => put('flip', i, s[0], s[1], 1.5, 5, '拉' + s[2])); else put('egg', 0, x.x, x.z, 1.75, 6, '抓鸡'); }
  function pa8Goal(h, G, L) { // 一句话：L 是分工表（见 plqGoal）。回传 = 只讲给我听的
    const a = h.a, x = a.x, p = h.me; if (!x) return null; const at = k => plaLanes(G).some(e => { const o = plaOp(e, k); return plnD(p, o.x, o.z) < 1.35; }), s = pa8TT(G) - x.t, q = { s: s < 12 ? s : null, r: s < 8 };
    if (x.k === 'blk') { if (at('scan') || G.ids.filter(plnHere).length < 2) return { i: '🔌', t: `没电了！大声喊：拉${PA8.SW[x.c][2]}开关`, ...q }; L.push(['blk', p.x * 0 + (x.c ? 0.1 : -0.1), 1.2, 4.6, 21, '🔌', '安检没电！问看行李的人：拉红还是拉蓝？', 1]); return null; }
    if (x.k === 'th') { if (at('desk')) return { i: '🐔', t: '鸡叼走了印章！喊人去抓', ...q }; L.push(['th', x.x, 0.6, x.z, 22, '🐔', '抓住那只鸡！它叼走了印章', 2]); return null; }
    L.push(['jam', PLA.BELT.x, 0.9, PLA.BELT.z + 0.3, 20, '📦', x.n && x.n[1] === 1 && pa8Need(G) > 1 ? '喊「3、2、1，拉！」要同一秒按' : '输送带卡住！两个人一起按「拉」', 2, 1]); return null;
  }
  function pa8Brain(h, G, id, L) { const x = h.a.x; if (!x) return; if (x.k === 'jam') for (const i of [0, 1]) L.push(['jam', i, i ? 0.6 : -0.6, PLA.BELT.z + 0.75, G.ids.length < 4 ? 18 : 10]); else if (x.k === 'blk') { if (x.t > 4) L.push(['flip', x.c, PA8.SW[x.c][0], PA8.SW[x.c][1], G.ids.length < 4 ? 20 : 13]); } else for (const i of [0, 1]) L.push(['egg', i, x.x, x.z, G.ids.length < 4 ? 19 : 12]); }
  function pa8Bot(h, G, id, T, go, act, b, dt) { // 电脑：回传 1 = 我处理了
    const x = h.a.x, k = T.k; if (!/^(jam|flip|egg)$/.test(k)) return 0; if (!x || { jam: 'jam', flip: 'blk', egg: 'th' }[k] !== x.k) { b.tk = null; return 1; } if (k === 'egg') { if (go(x.x, x.z, 1.2) && Math.random() < dt * 3) act('egg', 0); return 1; } if (k === 'flip') { if (go(PA8.SW[T.i][0], PA8.SW[T.i][1], 0.8) && Math.random() < dt * 3) act('flip', x.c); return 1; }
    if (go(T.i ? 0.6 : -0.6, PLA.BELT.z + 0.75, 0.5)) { const o = Object.keys(x.p).some(q => q !== id && x.t - x.p[q] < 0.7); if ((b.pl || 0) < h.a.t && (o || Math.random() < dt * 0.9)) { b.pl = h.a.t + 0.9; act('pull', 0); } } return 1;
  }
  const pa8Shot = a => ({ xk: a.x ? a.x.k + (a.xc || 0) : '', xe: a.xe ? a.xe[0] : 0, xw: a.xw || 0, xz: (a.x && a.x.e) || 0, xn: a.x && a.x.n ? a.x.n[0] : 0 });
  function pa8Diff(h, G, o, n) {
    const a = h.a; if (n.xk && n.xk !== o.xk) { const k = a.x.k; sfx.big(); fx.vib([70, 40, 70]); h.shake = Math.max(h.shake, 0.3); plnMsg({ jam: '输送带卡住了！<small>两个人去前面，同一秒一起拉</small>', blk: '安检没电了！<small>只有看行李的人知道拉哪个开关</small>', th: '鸡叼走了印章！<small>抓到它才可以盖章</small>' }[k], 2400, 'fake'); }
    if (n.xe > o.xe) { if (a.xe[1]) { sfx.win(); plnMsg('弄好了！', 1200, 'ok'); } else { sfx.err(); plnMsg('太慢了！算做错一次', 1600, 'bad'); } } if (n.xz > o.xz) { sfx.boom(); fx.vib([90, 40, 90]); plnMsg('拉错了！算做错一次<small>再问一次，颜色会变</small>', 2000, 'bad'); } if (n.xn > o.xn && a.x) { sfx.tap(); h.shake = Math.max(h.shake, 0.15); }
    if (n.xw > o.xw) { sfx.info(); plnMsg(a.li.includes(me.id) ? '名单换到你手上了！<small>看上面，等人来问</small>' : '名单换人拿了！<small>大声问：现在在谁手上？</small>', 2200, 'fake'); }
  }
  const pa8Snap = a => ({ x: a.x ? { ...a.x, t: pln2(a.x.t), ...(a.x.k === 'th' ? { x: pln2(a.x.x), z: pln2(a.x.z), a: pln2(a.x.a), w: 0 } : {}) } : 0, v: [a.xe || 0, a.xw || 0, a.xc || 0] }), pa8In = (a, m) => { if (!m) return; const o = a.x; a.x = m.x || null; if (a.x && o && o.k === a.x.k && Math.abs(o.t - a.x.t) < 0.7 && o.t > a.x.t) a.x.t = o.t; a.xe = m.v[0] || null; a.xw = m.v[1]; a.xc = m.v[2]; };
  function pa83(h, G, r, now, dt) { // 3D：两个开关、一只鸡、输送带冒烟
    const x = h.a.x; (r.sw8 || []).forEach((g, i) => { const on = !!x && x.k === 'blk'; g.rotation.z = on ? Math.sin(now / 90 + i) * 0.03 : 0; }); const c = r.th8; if (c) { c.visible = !!x && x.k === 'th'; if (c.visible) { const k = Math.min(1, dt * 12); if (c.pk !== h.a.xc) { c.pk = h.a.xc; c.position.set(x.x, 0, x.z); } c.position.x += (x.x - c.position.x) * k; c.position.z += (x.z - c.position.z) * k; c.position.y = Math.abs(Math.sin(now / 70)) * 0.14; c.rotation.set(Math.sin(now / 60) * 0.12, Math.PI / 2 - x.a, 0); } }
  }
