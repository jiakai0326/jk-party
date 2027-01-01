  // ═════════ 🧭 破烂航空 · 五段路、倒数、指路、练习（2027-01-02）═════════
  // 他说：「一上去如果少做三个东西就死掉了」「大家乱乱按也是可以过的」「不知道怎样玩，不知道要去哪里」
  // ① 坏掉的东西先倒数，倒数完才开始扣；同一时间只有最急的那一件在扣（以前是全部一起扣，又不讲）
  // ② 乱按有代价：同一台机器修错三次就爆、喊来喊去错三次就输（规矩只有一条：错三次）
  const PLQ = { G: { f: 16, e: 21, d: 14, n: 8 }, R: 9, AG: 7, K: { f: 'fire', e: 'eng', d: 'door', n: 'nob' } }; // G 坏了几秒以后才扣 · R 扣完一颗心要几秒 · AG 扣掉一颗以后再给几秒
  const plqEase = n => (n < 2 ? 1.7 : n < 3 ? 1.35 : n < 4 ? 1.12 : 1);
  const plqG = (G, k) => PLQ.G[k[0]] * plqEase(G.ids.length) / Math.sqrt(plnK(G).k); // 这一件能撑几秒
  const plqLeft = (h, k) => { const a = (h.w.fu || {})[k]; return a == null ? 99 : plqG(h.G, k) - a; }; // 还有几秒开始扣命（负的 = 正在扣）
  function plqCap(h, G, rsh) { // 同时最多坏几样
    const n = G.ids.length, b = 1.2 + (n - 1) * 0.62 + (rsh ? 1.2 : 0), i = G.tr | 0; return i === 1 ? (h.w.t < 45 ? 0.9 : Math.min(b, 2)) : i === 2 ? Math.min(b, 2.6) : b;
  }
  function plqDrain(h, G, dt, q) { // 房主：倒数 → 只扣最急的那一件
    const w = h.w, fu = (w.fu = w.fu || {}), on = {}, wk = {}; for (const f of w.f) on['f' + f[0]] = 1; for (let s = 0; s < 2; s++) { if (w.e[s][0]) on['e' + s] = 1; if (w.d[s][0] && !plwOut(h, s) && !(w.wg && w.wg[0] === s)) on['d' + s] = 1; } if (!w.pi && w.nob > 0) on.n = 1;
    for (const id of G.ids) { const p = h.p[id], u = p && p.u; if (!u || p.st > 0) continue; if (u[0] === 'fire' || u[0] === 'stomp') wk['f' + u[1]] = 1; else if (u[0] === 'eng') wk['e' + u[1]] = 1; else if (u[0] === 'door') wk['d' + u[1]] = 1; }
    for (const k in fu) if (!on[k]) delete fu[k]; let b = '', bo = 0; for (const k in on) { fu[k] = (fu[k] || 0) + (wk[k] ? 0 : dt * Math.min(1, q + 0.15)); const o = fu[k] - plqG(G, k); if (o > bo) { bo = o; b = k; } } w.dr = b;
    if (b && plnHurt(h, PLN.LF / (PLQ.R * plqEase(G.ids.length)) * q * dt, PLQ.K[b[0]])) for (const k in fu) fu[k] = Math.min(fu[k], plqG(G, k) - (k === b ? PLQ.AG : 4));
  }

  // ───── 🛂 机场也算命：错三次掉一颗心。名单在别人的手机 ─────
  const plaBagBad = b => !!PLA_BAG[b] || b === 'ban'; // 看行李才知道的坏人（其他的看护照）
  const plaT = G => (G.ids.length < 2 ? PLA.T1 : PLA.T) + ((G.tr | 0) === 1 ? 10 : 0);
  function plaKinds(G) { const i = G.tr ? G.ap || 3 : 3; return i === 1 ? ['bomb', 'face', 'knife', 'face', 'bomb'] : i === 2 ? ['want', 'bomb', 'face', 'want', 'knife'] : ['want', 'ban', 'face', 'bomb', 'ban', 'snake', 'want']; }
  function plaDay(G) { // 今天的名单：通缉谁、什么不可以带（照种子，每部手机都一样）
    const r = rng32(G.seed + 91), sh = a => a.map(s => [r(), s]).sort((x, y) => x[0] - y[0]).map(q => q[1]), K = plaKinds(G); return { want: K.includes('want') ? sh(PLA_NM).slice(0, 4) : [], ban: K.includes('ban') ? sh(PLA_IT).slice(0, 3) : [] };
  }
  function plaLists(h, G) { // 房主：名单给谁。永远不是正在盖章（看行李）的那个人，所以一定要喊
    const a = h.a, D = h.day || (h.day = plaDay(G)), hu = G.ids.filter(id => !plnPc(id)), at = (id, k) => plaLanes(G).some(e => { const o = plaOp(e, k); return h.p[id] && plnD(h.p[id], o.x, o.z) < 1.5; }); ['desk', 'scan'].forEach((k, i) => { if (!(i ? D.ban : D.want).length || hu.length < 2) { a.li[i] = ''; return; } const c = a.li[i]; if (c && hu.includes(c) && !at(c, k)) return; const L = hu.filter(id => !at(id, k)).sort((x, y) => (a.li[1 - i] === x) - (a.li[1 - i] === y) || (at(x, i ? 'desk' : 'scan') - at(y, i ? 'desk' : 'scan'))); a.li[i] = L[0] || ''; });
  }
  function plaBad(h, k) { // 错一次。三次 = 掉一颗心
    const a = h.a; if (a.dn) return; a.wr++; if (a.wr < 3) return; a.wr = 0; const n = plnLv(a.hp) - 1; a.hp = n * PLN.LF; a.hl = [(a.hl ? a.hl[0] : 0) + 1, n, k]; if (n <= 0) a.hp = 0;
  }
  function plaClose(h, G) { // 柜台关了：没轮到的每个算错一次，然后全队跑去登机门
    const a = h.a; a.g.forEach(g => { if (g.s < 5) { g.s = 8; a.lf = (a.lf || 0) + 1; plaBad(h, 'left'); } else if (g.s === 9) { g.s = 6; plaBad(h, 'slip'); } else if (g.s === 5) g.s = 6; else if (g.s === 7) g.s = 8; }); for (const id in { ...a.hd }) plaLet(h, id); a.sg = 1; a.bt = 0; plaEv(a, 'gate', 0);
  }
  const PLA_GZ = -3.85, PLA_GT = 13, plaIn = p => p && p.z < PLA_GZ && Math.abs(p.x) < 4.4; // 登机门前面
  function plaGate(h, G, dt) { const a = h.a; a.bt += dt; for (const id of G.ids) if (isBot(id) || plnAuto(h, id)) plaBrain(h, G, id, dt); const on = G.ids.filter(plnHere), ok = on.every(id => plaIn(h.p[id])); if (a.hp <= 0) { a.dn = 1; return; } if (ok && a.bt > 1) { const n = plnLv(a.hp); if (n < 3) { a.hp = (n + 1) * PLN.LF; a.gh = 1; } a.dn = 1; return; } /* 全队准时：补一颗心 */ if (a.bt >= PLA_GT) { for (const id of on) if (!plaIn(h.p[id])) plaBad(h, 'late'); a.dn = 1; } }
  function plqAirOver(st, g, a) { g.ph = 'over'; g.res = { ok: 0, hp: 0, pr: 0, why: 'air', wh: 'air', st: a.sx || {} }; g.at2 = (g.ar || 0) < 2 ? rNow() + PLN.RE : 0; awardTeam(st, g.ids.filter(id => !isBot(id)), 0); }

  // ───── ① 盖章 ② 登机 ③ 起飞 ④ 天上 ⑤ 降落 ─────
  const PLQ_S = [['🛂', '盖章'], ['🚪', '登机'], ['🛫', '起飞'], ['☁️', '天上'], ['🛬', '降落']], PLQ_UP = 6;
  function plqStage(h, G) { // 走到第几段、这段走了几成、还有几秒
    const w = h.w, T = G.T || PLN_T.m; if (G.ph === 'air') { const a = h.a; if (!a) return [0, 0, 0]; if (a.sg) return [1, a.bt / PLA_GT, PLA_GT - a.bt]; return [0, a.g.filter(g => g.s >= 5).length / a.g.length, plaT(G) - a.t]; }
    if (w.dm) return [1, (w.dm.s + 0.5) / (w.dm.n || PLD.N), null]; if (w.t < PLQ_UP) return [2, clamp((w.t + PLN.INTRO) / (PLQ_UP + PLN.INTRO), 0, 1), plnTot(G) - Math.max(0, w.t)]; if (w.t < T) return [3, (w.t - PLQ_UP) / (T - PLQ_UP), plnTot(G) - w.t]; return [4, clamp((w.t - T) / PLN.LAND, 0, 1), plnTot(G) - w.t];
  }

  // ───── 🧭 我现在要做什么：全部人的手机用同一个算法分工，所以不会两个人指去同一件 ─────
  const plqSd = s => (s ? '右边' : '左边');
  function plqList(h, G) { // 现在要做的事。{ k 哪一件, x, y, z, pr 急不急, n 要几个人, can 谁做得到, go(id) → [图, 一句话, x, y, z] }
    const w = h.w, L = [], T = G.T || PLN_T.m, hd = id => w.hd[id], it = id => { const q = hd(id); return q && q[0] === 'it' ? w.it[q[1]].k : ''; }, near = (id, k) => { let b = null, d = 99; w.it.forEach(o => { if (o.k === k && o.st === 0) { const c = plnD(h.p[id], o.x, o.z); if (c < d) { d = c; b = o; } } }); return b; }, add = (k, x, y, z, pr, go, o = {}) => L.push({ k, x, y, z, pr, go, n: 1, ...o });
    if (G.tu) return L; const ur = k => { const s = plqLeft(h, k); return s < 7 ? 14 : 0; };
    if (!w.pi && !w.dm) add('n', PLN.PS.x, 1.2, PLN.PS.z, 30, () => ['✈️', '没有人开飞机！去前面坐下'], { s: 'n' });
    for (const f of w.f) add('f' + f[0], f[1], 0.5, f[2], 10 + f[3] * 2 + ur('f' + f[0]), id => { if (it(id) === 'ext') return ['🧯', '对着火，按住「喷」']; const e = near(id, 'ext'); return e && plnD(h.p[id], e.x, e.z) < plnD(h.p[id], f[1], f[2]) + 8 ? ['🧯', '着火了！先拿灭火器', e.x, 0.6, e.z] : ['👟', '着火了！按住踩灭']; }, { s: 'f' + f[0], tool: 'ext' });
    for (let s = 0; s < 2; s++) { if (w.d[s][0] && !(w.wg && w.wg[0] === s) && !plwOut(h, s)) add('d' + s, s ? 2.75 : -2.75, 1, PLN.DZ, 13 + ur('d' + s), () => ['🚪', `去关${plqSd(s)}的门`], { s: 'd' + s }); if (w.e[s][0]) add('e' + s, s ? 2.7 : -2.7, 1, PLN.EZ, 9 + ur('e' + s), () => ['🔧', `修${plqSd(s)}引擎，两个人更快`], { s: 'e' + s, n: G.ids.length > 2 ? 2 : 1 }); }
    for (const j of w.jb) { const c = PLJ.K[j.k], lf = PLJ.TT(G, j) - j.t; add('j' + j.id, c.fx, 1.1, c.fz, 12 + (lf < 14 ? 8 : 0) + (c.co ? 6 : 0), id => (j.lo || c.co ? [c.i, c.co ? `坐去机长右边：${c.v}` : plnD(h.p[id], c.x, c.z) < 2 ? (j.who === id ? '照上面那张做' : `问 ${esc(pljNm(j.who))}：怎样${c.v}？`) : `${c.n}坏了，只有你会修`] : ['🧰', '有机器坏了，问机长是哪一台', null]), { can: id => pljCan(w, id, j.k) && (c.co || j.who !== id || G.ids.length < 3), lf }); }
    if (w.wg) { const s = w.wg[0], e = s ? 1 : -1, out = G.ids.find(id => h.p[id] && h.p[id].wn === s + 1); if (out) { add('wo', e * PLW.X, 0.6, PLW.Z, 26, () => ['🩹', '走去裂的地方，按住「贴胶带」'], { can: id => id === out }); add('wr', e * 2.9, 1.1, PLN.DZ, 25, () => ['🪢', `拉住绳子，不然 ${esc(pljNm(out))} 会被吹走`], { can: id => id !== out }); } else { add('wo', e * 2.9, 1.1, PLN.DZ, 20, () => ['🧗', `${plqSd(s)}机翼裂了！${w.d[s][0] ? '从门口爬出去' : '开门爬出去补'}`]); add('wr', e * 2.9, 1.1, PLN.DZ, 19, () => ['🪢', '等一下帮忙拉绳子，去门边站好']); } }
    if (w.bg && w.am) { const s = Math.max(0, plgSide(w.bg)); for (const q of [s, 1 - s]) add('g' + q, (q ? 1 : -1) * 2.8, 1.3, PLG.Z, q === s ? 18 : 8, () => ['🥔', `${plqSd(q)}的炮：看窗外，按住发射`], { can: id => w.am[q] > 0 || (hd(id) && hd(id)[0] === 'am') }); if (Math.min(w.am[0], w.am[1]) < 4) { const q = w.am[0] <= w.am[1] ? 0 : 1; add('ga', PLG.BOX.x, 0.8, PLG.BOX.z, 17, id => (hd(id) && hd(id)[0] === 'am' ? ['🥔', `把土豆装进${plqSd(q)}的炮`, (q ? 1 : -1) * 2.8, 1.3, PLG.Z] : ['📦', '炮快没土豆了，去箱子拿'])); } }
    w.pa.forEach((o, i) => { if (o.st === 0 && o.rs > 0) add('t' + i, o.x, 1.2, o.z, 7, () => ['🩹', '他坐不住了，按住「贴胶带」']); else if (o.st === 1) add('l' + i, o.x, 1.2, o.z, 5, () => ['🙋', '抱那个乘客回座位']); else if (o.st === 0 && o.wa) add('s' + i, o.x, 1.2, o.z, 3, id => (hd(id) && hd(id)[0] === 'cup' ? ['🍽️', `送去 ${plfSeat(o.s)}`] : ['🍽️', `${plfSeat(o.s)} 点餐：问大家他要什么`, PLN.CART.x, 1, PLN.CART.z])); });
    w.it.forEach((o, i) => { if (plnLive(o.k) && o.st === 0) add('a' + i, o.x, 0.5, o.z, 4, () => [o.k === 'hen' ? '🐔' : '🦀', o.k === 'hen' ? '抓住那只鸡' : '抓住那只螃蟹']); }); w.pd.forEach(q => add('m' + q[0], q[1], 0.2, q[2], 2, id => { if (it(id) === 'mop') return ['🧹', '按住「拖干」']; const e = near(id, 'mop'); return e ? ['🧹', '地上湿了，去拿拖把', e.x, 0.6, e.z] : ['🧹', '小心，地上很滑']; }, { tool: 'mop' })); void T; return L;
  }
  function plqShare(h, G, L) { // 分工：急的先分，给最近、手上有工具的那个；上次分到的优先（不会一直换）
    const w = h.w, pv = h.gA || {}, nw = {}, fr = new Set(G.ids.filter(id => h.p[id] && id !== w.pi && !(h.p[id].o > 0) && !(w.tie && w.tie[0] === id) && !(w.sw && w.sw.to === id)));
    L.sort((a, b) => b.pr - a.pr); for (const T of L) for (let q = 0; q < T.n && fr.size; q++) { const key = T.k + (q ? '+' : ''); let b = null, bd = 1e9; for (const id of fr) { if (T.can && !T.can(id)) continue; const p = h.p[id], hd = w.hd[id], tk = hd && hd[0] === 'it' ? w.it[hd[1]].k : hd ? hd[0] : ''; if (tk === 'pa' || (tk && plnLive(tk))) continue; const d = plnD(p, T.x, T.z) - (pv[key] === id ? 3.5 : 0) - (T.tool && tk === T.tool ? 6 : 0) + (isBot(id) ? 0.5 : 0) + (p.wn && !/^w/.test(T.k) ? 9 : 0); if (d < bd) { bd = d; b = id; } } if (b) { nw[key] = b; fr.delete(b); } }
    h.gA = nw; return nw;
  }
  function plqGoal(h, G) { // → { i 图, t 一句话, x, y, z（没有 = 不用去哪里）, s 还有几秒掉命, r 红色 } 或 null
    const w = h.w, id = me.id, p = h.me, now = performance.now(), T = G.T || PLN_T.m, mk = (i, t, x, y, z, o) => ({ i, t, x, y, z, ...o }); if (!h.inG || !p) return null;
    if (G.ph === 'air') { const a = h.a; if (!a || a.dn) return null; if (a.sg) { const k = G.ids.filter(q => plaIn(h.p[q])).length; return plaIn(p) ? mk('🚪', `等大家到齐　${k} / ${G.ids.length}`) : mk('🏃', '快跑去登机门！', p.x < 0 ? -PLA.LX : PLA.LX, 1, -4.9, { s: PLA_GT - a.bt, r: PLA_GT - a.bt < 6 }); }
      if (a.hd[id]) return mk('⬇️', '把货放上输送带', PLA.BELT.x, 1, PLA.BELT.z); const c = plaCd(h); if (c) return null; const L = []; a.g.forEach((g, i) => { if (g.s === 9) L.push(['r' + i, g.x, 1.4, g.z, 30, '🏃', `抓住 ${h.aG[i].nm}！他要冲上飞机`, 2, 1]); else if (g.zz) L.push(['z' + i, g.x, 1.4, g.z, 9, '⏰', '有人睡着，去叫醒他', 1]); });
      for (const e of plaLanes(G)) for (const [k, t] of [['desk', '去护照柜台：看照片、盖章'], ['scan', '去安检：看行李里有什么']]) { const o = plaOp(e, k); if (h.aG.some(q => q.e === e && a.g[q.i].s < (k === 'desk' ? 5 : 3))) L.push([k + e, o.x, 1.2, o.z, k === 'desk' ? 12 : 11, k === 'desk' ? '🛂' : '🔍', t, 1]); } a.b.forEach((b, i) => { if (b.s === 0) L.push(['b' + i, b.x, 0.7, b.z, 7, '📦', '把这箱货搬上输送带', 1]); });
      const fr = new Set(G.ids), pv = h.gA || {}, nw = {}; L.sort((x, y) => y[4] - x[4]); for (const q of L) for (let m = 0; m < q[7] && fr.size; m++) { let b = null, bd = 1e9; for (const o of fr) { if (a.hd[o] && !q[8]) continue; const d = plnD(h.p[o], q[1], q[3]) - (pv[q[0] + m] === o ? 2.5 : 0); if (d < bd) { bd = d; b = o; } } if (b) { nw[q[0] + m] = b; fr.delete(b); } } h.gA = nw; for (const q of L) for (let m = 0; m < q[7]; m++) if (nw[q[0] + m] === id) { const st = /^(desk|scan)/.test(q[0]) && plnD(p, q[1], q[3]) < 1.3; return st ? mk(q[5], '站在这里，等下一个乘客') : mk(q[5], q[6], q[1], q[2], q[3], { r: q[4] > 20 }); } return mk('👀', a.li.includes(id) ? '看着名单，听柜台的人问' : '帮大家看着，有人会跑');
    }
    if (G.ph !== 'fly') return null; if (G.tu) return plqTuGoal(h, G); if (w.dm) return null; if (p.o > 0) return mk('🪂', '你掉出去了，等一下飘回来'); if (w.tie && w.tie[0] === id) return null; if (w.py && w.py.t > -1.4 && (plyPn(w) || w.py.k === 'dark')) return null;
    const lt = T + PLN.LAND - 5 - w.t; if (w.t < 0) return w.pi === id ? mk('✈️', '你是机长，准备起飞') : mk('💺', '要起飞了，站稳'); if (w.pi === id) { if (w.sw && w.sw.f === id) return mk('😵', `你头晕了！按「离开座位」，换 ${esc(pljNm(w.sw.to))} 开`, null, 0, 0, { r: 1 }); if (w.t >= T) return mk('🛬', '左右移，对准跑道'); if (w.py) return null; if (w.bg) return mk('🏴‍☠️', '左右甩，不要让强盗打中', null, 0, 0, { r: 1 }); return mk('✈️', '躲开红圈，飞去吃 ❤️'); }
    if (w.sw && w.sw.to === id) return mk('✈️', '机长头晕！去前面坐下，换你开', PLN.PS.x, 1.2, PLN.PS.z, { r: 1 }); if (lt < 9 && lt > 0) { const s = plqSeatN(h, id), u = p.u && p.u[0] === 'hold'; if (!w.jb.some(j => PLJ.K[j.k].co && (h.gA || {})['j' + j.id] === id)) return u ? mk('💺', '抓好了，不要放手！') : mk('💺', '要落地了！按住椅子抓紧', s.x, 0.9, s.z, { s: lt, r: 1 }); }
    const hd = w.hd[id]; if (hd && hd[0] === 'pa') { const s = plqSeatN(h, id, 1); return s ? mk('💺', '抱他去空位坐好', s.x, 0.9, s.z) : null; } if (hd && hd[0] === 'it' && plnLive(w.it[hd[1]].k)) return mk('🐔', '关进最后面的笼子', PLN.CAGE.x, 0.6, PLN.CAGE.z);
    const L = plqList(h, G), A = plqShare(h, G, L); for (const q of L) if (A[q.k] === id || A[q.k + '+'] === id) { const r = q.go(id), s = q.s ? plqLeft(h, q.s) : q.lf; return mk(r[0], r[1], r.length > 2 ? r[2] : q.x, r.length > 2 ? r[3] : q.y, r.length > 2 ? r[4] : q.z, { s: s < 10 ? s : null, r: s < 6 }); }
    if (w.fk) return mk('🕵️', w.fk.w === id ? '有人假扮你！叫大家抓对的那个' : `两个「${esc(pname(w.fk.w).slice(0, 6))}」，找出假的那个`); void now; return mk('👀', '现在没事，看好后面');
  }
  const plqSeatN = (h, id, em) => { const p = h.p[id], w = h.w; let b = null, d = 99; for (let i = 0; i < 20; i++) { if (em && w.pa.some(q => q.st === 0 && q.s === i)) continue; const s = plnSeat(i), c = Math.abs(s.z - p.z) + Math.abs(s.x - p.x) * 0.3; if (c < d) { d = c; b = { ...s, i }; } } return b; };
