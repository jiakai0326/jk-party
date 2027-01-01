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
  const plqLost = (G, w) => (G.tr | 0) > 0 && G.tr < 3 && G.ids.length > 2 && !!w.je && w.je[0] > 0 && !(w.jd > 0); // 前两关：机器爆过、又一台都没修好过 = 没有人在喊，后面就来得快一点（不然乱按也飞得到）
  function plqDrain(h, G, dt, q) { // 房主：倒数 → 只扣最急的那一件
    const w = h.w, fu = (w.fu = w.fu || {}), on = {}, wk = {}; for (const f of w.f) on['f' + f[0]] = 1; for (let s = 0; s < 2; s++) { if (w.e[s][0]) on['e' + s] = 1; if (w.d[s][0] && !plwOut(h, s) && !(w.wg && w.wg[0] === s)) on['d' + s] = 1; } if (!w.pi && w.nob > 0) on.n = 1; { /* 坐在机长位子 20 秒完全没有推：当作没有人开（先倒数警告，一推就没事） */ const q = (h.ste = h.ste || { x: 0, y: 0, t: 0 }); if (w.t < q.t || w.t < 1 || w.t > (G.T || PLN_T.m) || Math.abs(w.P.x - q.x) + Math.abs(w.P.y - q.y) > 0.08) { q.x = w.P.x; q.y = w.P.y; q.t = w.t; } if (w.pi && !plnAuto(h, w.pi) && !w.bg && w.t - q.t > 20) on.n = 1; }
    for (const id of G.ids) { const p = h.p[id], u = p && p.u; if (!u || p.st > 0) continue; if (u[0] === 'fire' || u[0] === 'stomp') wk['f' + u[1]] = 1; else if (u[0] === 'eng') wk['e' + u[1]] = 1; else if (u[0] === 'door') wk['d' + u[1]] = 1; }
    for (const k in fu) if (!on[k]) delete fu[k]; let b = '', bo = 0; for (const k in on) { fu[k] = (fu[k] || 0) + (wk[k] ? 0 : dt * Math.min(1, q + 0.15)); const o = fu[k] - plqG(G, k); if (o > bo) { bo = o; b = k; } } w.dr = b;
    if (b && plnHurt(h, PLN.LF / (PLQ.R * plqEase(G.ids.length)) * q * dt, PLQ.K[b[0]])) for (const k in fu) fu[k] = Math.min(fu[k], plqG(G, k) - (k === b ? PLQ.AG : 4));
  }

  // ───── 🛂 机场也算命：错三次掉一颗心。名单在别人的手机 ─────
  const plaBagBad = b => !!PLA_BAG[b] || b === 'ban'; // 看行李才知道的坏人（其他的看护照）
  const plaT = G => (G.ids.length < 2 ? PLA.T1 : PLA.T) + ((G.tr | 0) === 1 ? 10 : 0);
  function plaKinds(G) { const i = G.tr ? G.ap || 3 : 3; return i === 1 ? ['want', 'bomb', 'face', 'knife', 'face'] : i === 2 ? ['want', 'bomb', 'face', 'want', 'knife'] : ['want', 'ban', 'face', 'bomb', 'ban', 'snake', 'want']; }
  function plaDay(G) { // 今天的名单：通缉谁、什么不可以带（照种子，每部手机都一样）
    const r = rng32(G.seed + 91), sh = a => a.map(s => [r(), s]).sort((x, y) => x[0] - y[0]).map(q => q[1]), K = plaKinds(G); return { want: K.includes('want') ? sh(PLA_NM).slice(0, G.tr && G.ap === 1 ? 2 : 4) : [], ban: K.includes('ban') ? sh(PLA_IT).slice(0, 3) : [] };
  }
  function plaLists(h, G) { // 房主：名单给谁。永远不是正在盖章（看行李）的那个人，所以一定要喊
    const a = h.a, D = h.day || (h.day = plaDay(G)), lx = a.lx || [], hu = G.ids.filter(id => !plnPc(id)), at = (id, k) => plaLanes(G).some(e => { const o = plaOp(e, k), d = q => (h.p[q] ? plnD(h.p[q], o.x, o.z) : 99); return d(id) < 1.6 && !G.ids.some(q => q !== id && d(q) < d(id)); }) /* 站在台后面的那一个（最近的），路过的不算 */; ['desk', 'scan'].forEach((k, i) => { if (!(i ? D.ban : D.want).length || hu.length < 2) { a.li[i] = ''; return; } const c = a.li[i]; if (c && hu.includes(c)) { if (!at(c, k)) { a.lw = a.lw || [0, 0]; a.lw[i] = a.t; return; } if (a.t - ((a.lw || [])[i] || 0) < 2) return; /* 站满两秒才换人拿，不会一直跳来跳去 */ } const L = hu.filter(id => !at(id, k)).sort((x, y) => (lx[i] === x) - (lx[i] === y) || (a.li[1 - i] === x) - (a.li[1 - i] === y) || (at(x, i ? 'desk' : 'scan') - at(y, i ? 'desk' : 'scan'))); a.li[i] = L[0] || c || ''; });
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
  function plqUrg(h, G, sk) { // 全队最急的一件（快掉命了）：{ k, s 还有几秒, j 哪台机器 }。sk = 已经写在我上面那一件
    const w = h.w; let b = null; if (G.tu || w.dm || !(w.t > 0)) return null; for (const k in w.fu || {}) { const s = plqLeft(h, k); if (k !== sk && s < 7 && (!b || s < b.s)) b = { k, s }; } for (const j of w.jb) { const s = PLJ.TT(G, j) - j.t; if (s < 10 && 'j' + j.id !== sk && (!b || s < b.s)) b = { k: 'j' + j.id, s, j }; } return b;
  }
  function plqHelp(h, G) { // 没有被派到事的人：有东西快掉命就去帮忙；只有我看得到怎样修就念给他听；前两关先拿好灭火器
    const w = h.w, id = me.id, u = plqUrg(h, G, ''), r = { r: 1, k: 'h' }; if (u && u.j) { const j = u.j, c = PLJ.K[j.k]; return j.who === id ? ['📣', `快念给${c.co ? '副机长' : ' ' + esc(pljWho(w, j.k)) + ' '}听：${c.co ? c.v : '怎样修' + c.n}`, null, 0, 0, r] : ['📣', c.co ? `大声喊：快去坐机长右边！` : `大声喊 ${esc(pljWho(w, j.k))} 去修${c.n}`, null, 0, 0, r]; }
    if (u) { const c = u.k[0], i = +u.k.slice(1), f = w.f.find(q => q[0] === i), e = i ? 1 : -1; if (c === 'f' && f) return ['👟', '去帮忙灭火！按住踩', f[1], 0.5, f[2], r]; if (c === 'e') return ['🔧', `去帮忙修${plqSd(i)}引擎`, e * 2.7, 1, PLN.EZ, r]; if (c === 'd') return ['🚪', `去帮忙关${plqSd(i)}的门`, e * 2.75, 1, PLN.DZ, r]; if (c === 'n') return ['✈️', '没有人开飞机！', PLN.PS.x, 1.2, PLN.PS.z, r]; }
    const j = w.jb.find(q => q.who === id); if (j) return ['📣', `把上面那张念给${PLJ.K[j.k].co ? '副机长' : ' ' + esc(pljWho(w, j.k)) + ' '}听`, null, 0, 0, {}]; if (w.fk || w.bg || (G.tr | 0) > 2 || !(G.tr | 0)) return null; const it = o => { const q = w.hd[o]; return q && q[0] === 'it' ? w.it[q[1]].k : ''; }; if (it(id) === 'ext') return ['🧯', '拿好灭火器，看哪里着火', null, 0, 0, {}]; if (w.hd[id] || G.ids.some(o => it(o) === 'ext')) return null;
    const A = new Set(Object.values(h.gA || {})), fr = G.ids.filter(o => o !== w.pi && !A.has(o) && h.p[o] && !w.hd[o]), D = (o, q) => plnD(h.p[o], q.x, q.z); let b = null; for (const q of w.it) if (q.k === 'ext' && q.st === 0 && (!b || D(id, q) < D(id, b))) b = q; return b && !fr.some(o => o !== id && w.it.some(q => q.k === 'ext' && q.st === 0 && D(o, q) < D(id, b))) ? ['🧯', '先拿好灭火器，等一下会着火', b.x, 0.6, b.z, {}] : null;
  }
  function plqList(h, G) { // 现在要做的事。{ k 哪一件, x, y, z, pr 急不急, n 要几个人, can 谁做得到, go(id) → [图, 一句话, x, y, z] }
    const w = h.w, L = [], T = G.T || PLN_T.m, hd = id => w.hd[id], it = id => { const q = hd(id); return q && q[0] === 'it' ? w.it[q[1]].k : ''; }, near = (id, k) => { let b = null, d = 99; w.it.forEach(o => { if (o.k === k && o.st === 0) { const c = plnD(h.p[id], o.x, o.z); if (c < d) { d = c; b = o; } } }); return b; }, add = (k, x, y, z, pr, go, o = {}) => L.push({ k, x, y, z, pr, go, n: 1, ...o });
    if (G.tu) return L; const ur = k => { const s = plqLeft(h, k); return s < 7 ? 14 : 0; };
    if (!w.pi && !w.dm) add('n', PLN.PS.x, 1.2, PLN.PS.z, 30, () => ['✈️', '没有人开飞机！去前面坐下'], { s: 'n' });
    for (const f of w.f) add('f' + f[0], f[1], 0.5, f[2], 10 + f[3] * 2 + ur('f' + f[0]), id => { if (it(id) === 'ext') return ['🧯', '对着火，按住「喷」']; const e = near(id, 'ext'); return e && plnD(h.p[id], e.x, e.z) < plnD(h.p[id], f[1], f[2]) + 8 ? ['🧯', '着火了！先拿灭火器', e.x, 0.6, e.z] : ['👟', '着火了！按住踩灭']; }, { s: 'f' + f[0], tool: 'ext' });
    for (let s = 0; s < 2; s++) { if (w.d[s][0] && !(w.wg && w.wg[0] === s) && !plwOut(h, s)) add('d' + s, s ? 2.75 : -2.75, 1, PLN.DZ, 13 + ur('d' + s), () => ['🚪', `去关${plqSd(s)}的门`], { s: 'd' + s }); if (w.e[s][0]) add('e' + s, s ? 2.7 : -2.7, 1, PLN.EZ, 9 + ur('e' + s), () => ['🔧', `修${plqSd(s)}引擎，两个人更快`], { s: 'e' + s, n: G.ids.length > 2 ? 2 : 1 }); }
    for (const j of w.jb) { const c = PLJ.K[j.k], lf = PLJ.TT(G, j) - j.t; add('j' + j.id, c.fx, 1.1, c.fz, 12 + (lf < 14 ? 8 : 0) + (c.co ? 6 : 0), id => (j.lo || c.co ? [c.i, c.co ? `坐去机长右边：${c.v}` : plnD(h.p[id], c.x, c.z) < 2 ? (j.who === id ? '照上面那张做' : `问 ${esc(pljNm(j.who))}：怎样${c.v}？`) : `${c.n}坏了，只有你会修`] : ['🧰', '有机器坏了，问机长是哪一台', null]), { can: id => pljCan(w, id, j.k) && (c.co || j.who !== id || G.ids.length < 3), lf }); }
    if (w.cr) add('cr', w.cr[0], 0.8, PLE8.CZ, 22, () => ['📦', w.cr[3] === 1 ? '还差一个人！按住一起推' : '大箱子！两个人一起按住推'], { n: 2, lf: PLE8.CT - w.cr[2] });
    if (w.wg) { const s = w.wg[0], e = s ? 1 : -1, out = G.ids.find(id => h.p[id] && h.p[id].wn === s + 1); if (out) { add('wo', e * PLW.X, 0.6, PLW.Z, 26, () => ['🩹', '走去裂的地方，按住「贴胶带」'], { can: id => id === out }); add('wr', e * 2.9, 1.1, PLN.DZ, 25, () => ['🪢', `拉住绳子，不然 ${esc(pljNm(out))} 会被吹走`], { can: id => id !== out }); } else { add('wo', e * 2.9, 1.1, PLN.DZ, 20, () => ['🧗', `${plqSd(s)}机翼裂了！${w.d[s][0] ? '从门口爬出去' : '开门爬出去补'}`]); add('wr', e * 2.9, 1.1, PLN.DZ, 19, () => ['🪢', '等一下帮忙拉绳子，去门边站好']); } }
    if (w.bg && w.am) { const s = Math.max(0, plgSide(w.bg)); for (const q of [s, 1 - s]) add('g' + q, (q ? 1 : -1) * 2.8, 1.3, PLG.Z, q === s ? 18 : 8, id => ['🥔', hd(id) && hd(id)[0] === 'am' ? `把土豆装进${plqSd(q)}的炮` : `${plqSd(q)}的炮：看窗外，按住发射`], { can: id => w.am[q] > 0 || (hd(id) && hd(id)[0] === 'am') }); if (Math.min(w.am[0], w.am[1]) < 4) { const q = w.am[0] <= w.am[1] ? 0 : 1; add('ga', PLG.BOX.x, 0.8, PLG.BOX.z, 17, id => (hd(id) && hd(id)[0] === 'am' ? ['🥔', `把土豆装进${plqSd(q)}的炮`, (q ? 1 : -1) * 2.8, 1.3, PLG.Z] : ['📦', '炮快没土豆了，去箱子拿'])); } }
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
      if (a.hd[id] && !pa8On(h, 'jam')) return mk('⬇️', '把货放上输送带', PLA.BELT.x, 1, PLA.BELT.z); const c = plaCd(h); if (c) return null; const L = []; a.g.forEach((g, i) => { if (g.s === 9) L.push(['r' + i, g.x, 1.4, g.z, 30, '🏃', `抓住 ${h.aG[i].nm}！他要冲上飞机`, 2, 1]); else if (g.zz) L.push(['z' + i, g.x, 1.4, g.z, 9, '⏰', '有人睡着，去叫醒他', 1]); });
      for (const e of plaLanes(G)) for (const [k, t] of [['desk', '去护照柜台：看照片、盖章'], ['scan', '去安检：看行李里有什么']]) { const o = plaOp(e, k); if (h.aG.some(q => q.e === e && a.g[q.i].s < (k === 'desk' ? 5 : 3))) L.push([k + e, o.x, 1.2, o.z, k === 'desk' ? 12 : 11, k === 'desk' ? '🛂' : '🔍', t, 1]); } a.b.forEach((b, i) => { if (b.s === 0) L.push(['b' + i, b.x, 0.7, b.z, 7, '📦', '把这箱货搬上输送带', 1]); }); if (pa8On(h, 'jam')) for (let i = L.length - 1; i >= 0; i--) if (L[i][0][0] === 'b') L.splice(i, 1);
      const me8 = pa8Goal(h, G, L); if (me8) return me8; const fr = new Set(G.ids), pv = h.gA || {}, nw = {}; L.sort((x, y) => y[4] - x[4]); for (const q of L) for (let m = 0; m < q[7] && fr.size; m++) { let b = null, bd = 1e9; for (const o of fr) { if (a.hd[o] && !q[8]) continue; const d = plnD(h.p[o], q[1], q[3]) - (pv[q[0] + m] === o ? 2.5 : 0); if (d < bd) { bd = d; b = o; } } if (b) { nw[q[0] + m] = b; fr.delete(b); } } h.gA = nw; for (const q of L) for (let m = 0; m < q[7]; m++) if (nw[q[0] + m] === id) { const st = /^(desk|scan)/.test(q[0]) && plnD(p, q[1], q[3]) < 1.3; return st ? mk(q[5], '站在这里，等下一个乘客') : mk(q[5], q[6], q[0] === 'blk' ? null : q[1], q[2], q[3], { r: q[4] > 20 }); } return mk('👀', a.li.includes(id) ? '看着名单，听柜台的人问' : '帮大家看着，有人会跑');
    }
    if (G.ph !== 'fly') return null; if (G.tu) return plqTuGoal(h, G); if (w.dm) return null; if (p.o > 0) return mk('🪂', '你掉出去了，等一下飘回来'); if (w.tie && w.tie[0] === id) return null; if (w.py && w.py.t > -1.4 && (plyPn(w) || w.py.k === 'dark')) return null;
    const lt = T + PLN.LAND - 5 - w.t; if (w.t < 0) return null; /* 起飞前中间有一张说明卡，不要再叠一句 */ if (w.pi === id) { if (w.sw && w.sw.f === id) return mk('😵', `你头晕了！按「离开座位」，换 ${esc(pljNm(w.sw.to))} 开`, null, 0, 0, { r: 1 }); if (w.t >= T) return mk('🛬', '左右移，对准跑道'); if (pl8Rv(w)) return mk('🙃', '方向盘反了！左变右，右变左', null, 0, 0, { r: 1, s: w.rv - w.t }); if (w.py) return null; if (w.bg) return mk('🏴‍☠️', '左右甩，不要让强盗打中', null, 0, 0, { r: 1 }); return mk('✈️', '躲开红圈，飞去吃 ❤️'); }
    if (w.sw && w.sw.to === id) return mk('✈️', '机长头晕！去前面坐下，换你开', PLN.PS.x, 1.2, PLN.PS.z, { r: 1 }); if (lt < 9 && lt > 0) { const s = plqSeatN(h, id), u = p.u && p.u[0] === 'hold'; if (!w.jb.some(j => PLJ.K[j.k].co && (h.gA || {})['j' + j.id] === id)) return u ? mk('💺', '抓好了，不要放手！') : mk('💺', '要落地了！按住椅子抓紧', s.x, 0.9, s.z, { s: lt, r: 1 }); }
    const hd = w.hd[id]; if (hd && hd[0] === 'pa') { const s = plqSeatN(h, id, 1); return s ? mk('💺', '抱他去空位坐好', s.x, 0.9, s.z) : null; } if (hd && hd[0] === 'it' && plnLive(w.it[hd[1]].k)) return mk('🐔', '关进最后面的笼子', PLN.CAGE.x, 0.6, PLN.CAGE.z);
    const L = plqList(h, G), A = plqShare(h, G, L); for (const q of L) if (A[q.k] === id || A[q.k + '+'] === id) { const r = q.go(id), s = q.s ? plqLeft(h, q.s) : q.lf; return mk(r[0], r[1], r.length > 2 ? r[2] : q.x, r.length > 2 ? r[3] : q.y, r.length > 2 ? r[4] : q.z, { s: s < 10 ? s : null, r: s < 6, k: q.k }); }
    { const q = plqHelp(h, G); if (q) return mk(...q); }
    if (w.fk) return mk('🕵️', w.fk.w === id ? '有人假扮你！叫大家抓对的那个' : `两个「${esc(pname(w.fk.w).slice(0, 6))}」，找出假的那个`); void now; if (w.bg) { const s = plgSide(w.bg); return mk('🏴‍☠️', s < 0 ? '强盗绕过去了！喊给机长听' : `喊给机长听：强盗在${plqSd(s)}`); } return mk('👀', '现在没事，帮机长看前面');
  }
  const plqSeatN = (h, id, em) => { const p = h.p[id], w = h.w; let b = null, d = 99; for (let i = 0; i < 20; i++) { if (em && w.pa.some(q => q.st === 0 && q.s === i)) continue; const s = plnSeat(i), c = Math.abs(s.z - p.z) + Math.abs(s.x - p.x) * 0.3; if (c < d) { d = c; b = { ...s, i }; } } return b; };

  // ───── 🎓 第 0 关：熟悉一下。不会死，每个动作真的做一次，全部人做完自己去第 1 关 ─────
  const PLQ_TU = [['👀', '手指在右边滑，转头看一圈', 20], ['👟', '推左边的摇杆，走去光柱', 26], ['🧯', '去拿灭火器，对着火按住「喷」', 45], ['🔧', '修机器：怎样修，写在别人的手机', 80], ['🚪', '门开了！走去门边，按住「关门」', 30], ['💣', '炸弹！拿着的人不知道给谁，大家喊给他听', 45], ['💺', '大家一起按住「抓紧」', 26]], PLQ_TK = ['wire', 'dial', 'pump', 'freq'];
  const plqTuAt = (G, id) => { const i = Math.max(0, G.ids.indexOf(id)); return [(i % 2 ? 0.5 : -0.5), 6.5 - (i >> 1) * 0.95]; }; // 第 2 步：每个人一个光柱
  function plqTu(h, G, dt) {
    const w = h.w, u = w.tu || (w.tu = { s: 0, t: -0.5, ok: {} }), hu = G.ids.filter(id => !plnPc(id)), m = (h.tuM = h.tuM || {}); w.nx = w.jn = w.yt = 99; w.pi = ''; w.nob = 0; if (u.dn) return; u.t += dt; if (u.t < 0) return; const st = PLQ_TU[u.s], ok = id => { if (!u.ok[id]) { u.ok[id] = 1; u.n = (u.n || 0) + 1; if (u.f == null) u.f = u.t; } }, all = () => hu.forEach(ok), fresh = m.s !== u.s; if (fresh) { h.tuM = { s: u.s, a: {}, y: {}, j: {} }; for (const id of hu) h.tuM.j[id] = (w.sx[id] || {}).jb || 0; } const M = h.tuM; for (const id of G.ids) if (!hu.includes(id)) u.ok[id] = 1;
    if (u.s === 0) for (const id of hu) { const a = h.p[id].a || 0; if (M.y[id] != null) M.a[id] = (M.a[id] || 0) + Math.abs(plnAng(a - M.y[id])); M.y[id] = a; if (M.a[id] > 2) ok(id); }
    else if (u.s === 1) { for (const id of hu) { const q = plqTuAt(G, id); if (plnD(h.p[id], q[0], q[1]) < 0.8) ok(id); } }
    else if (u.s === 2) { const lf = hu.filter(id => !u.ok[id]).length; while (w.f.length < Math.min(3, lf)) if (!plnFire(h)) break; for (const f of w.f) { f[4] = 0; f[3] = Math.max(0.4, Math.min(0.7, f[3])); } for (const id of hu) { const q = h.p[id].u; if (q && (q[0] === 'fire' || q[0] === 'stomp')) { M.a[id] = (M.a[id] || 0) + dt; if (M.a[id] > 1) ok(id); } } }
    else if (u.s === 3) { if (G.ids.length < 2) all(); hu.forEach((id, i) => { if (u.ok[id]) return; if (((w.sx[id] || {}).jb || 0) > M.j[id]) { ok(id); return; } const k = PLQ_TK[i % PLQ_TK.length]; if (w.jb.some(j => j.tu === id || j.k === k)) return; const o = hu.length > 1 ? hu[(i + 1) % hu.length] : G.ids.find(q => q !== id); for (const q of G.ids) w.rl[q] = (w.rl[q] || []).filter(z => z !== k); w.rl[id].push(k); w.jb.push({ id: w.nf++, k, ...pljAns(k, Math.random), who: o, t: 0, sh: 0, lo: 1, tu: id }); }); for (const j of w.jb) { j.t = 4; j.x = 0; } }
    else if (u.s === 4) { if (fresh) w.d[1] = [1, 0]; else if (!w.d[1][0]) all(); }
    else if (u.s === 5) { if (G.ids.length < 2) all(); else if (fresh) { const C = G.ids.slice(), a = hu[0] || C[0]; w.py = { k: 'pass', id: w.nf++, t: -1.4, L: C, c: 0, nd: Math.min(8, C.length + 2), h: a, x: C.filter(q => q !== a)[0] }; } else if (!w.py) all(); }
    else if (u.s === 6) { if (hu.length && hu.every(id => h.p[id].u && h.p[id].u[0] === 'hold')) { M.h = (M.h || 0) + dt; if (M.h > 1.2) all(); } else M.h = 0; }
    if (!hu.length || hu.every(id => u.ok[id]) || u.t > st[2] || u.t - u.f > (u.s === 3 ? 15 : 8) /* 有人做到了：其他人最多再等 8 秒（修机器 15 秒） */) { u.f = null; w.f = []; w.jb = []; w.d = [[0, 0], [0, 0]]; w.py = null; for (const id of G.ids) if (w.hd[id]) plnLet(h, id, 0); u.s++; u.ok = {}; u.t = -0.9; if (u.s >= PLQ_TU.length) { u.dn = 1; u.s--; } }
  }
  function plqTuEnd() { return plnSave(st => { const g = st.g; if (st.game !== 'plane' || !g || !g.tu || g.ph !== 'fly') return false; g.tu = 0; plqJoin(st); g.seed += 1; plrSet(g); g.ph = g.na ? 'fly' : 'air'; }); } // 做完 / 跳过 → 第 1 关
  function plqTuBot(h, G, id) { const p = h.p[id], u = h.w.tu, i = G.ids.indexOf(id); p.u = null; const q = [(i % 2 ? 0.5 : -0.5), -2.6 + (i >> 1) * 0.9], y = plnD(p, q[0], q[1]) < 0.4 ? [0, 0] : plnWay(p, q[0], q[1]); p.ux = y[0] * 0.6; p.uz = y[1] * 0.6; if (u && u.s === 6) { p.ux = p.uz = 0; p.u = ['hold', 0]; } }
  function plqTuGoal(h, G) {
    const u = h.w.tu, p = h.me, w = h.w, id = me.id; if (!u) return null; const q = PLQ_TU[u.s], g = { i: q[0], t: q[1], tu: 1 }; if (u.dn) return { i: '🎉', t: '全部会了！去第 1 关', tu: 1 }; if (u.ok[id]) { const L = G.ids.filter(k => !plnPc(k) && !u.ok[k]); return { i: '✅', t: L.length ? `做到了！等 ${L.slice(0, 2).map(k => esc(pljNm(k))).join('、')}` : '做到了！', tu: 1 }; }
    if (u.s === 1) { const a = plqTuAt(G, id); g.x = a[0]; g.y = 0.9; g.z = a[1]; } else if (u.s === 2) { const hd = w.hd[id], ex = hd && hd[0] === 'it' && w.it[hd[1]].k === 'ext'; let b = null, d = 99; for (const f of w.f) { const c = plnD(p, f[1], f[2]); if (c < d) { d = c; b = f; } } let e = null, ed = 99; if (!ex) for (const o of w.it) if (o.k === 'ext' && o.st === 0) { const c = plnD(p, o.x, o.z); if (c < ed) { ed = c; e = o; } } if (e) { g.t = '先去拿灭火器'; g.x = e.x; g.y = 0.6; g.z = e.z; } else if (b) { g.t = ex ? '对着火，按住「喷」' : '灭火器被拿走了，走过去按住踩灭'; g.x = b[1]; g.y = 0.5; g.z = b[2]; } }
    else if (u.s === 3) { const j = w.jb.find(j => j.tu === id || (w.rl[id] || []).includes(j.k)); if (j) { const c = PLJ.K[j.k]; g.i = c.i; g.t = plnD(p, c.x, c.z) < 2 ? `大声问 ${esc(pljNm(j.who))}：怎样${c.v}？` : `${c.n}坏了，走过去修`; g.x = c.fx; g.y = 1.1; g.z = c.fz; } } else if (u.s === 4) { g.x = 2.75; g.y = 1; g.z = PLN.DZ; } return g;
  }
  // ───── 💺 降落前要抓紧 ─────
  const plqLand = (G, w) => (G.T || PLN_T.m) + PLN.LAND - 5 - w.t, plqHoldOn = (h, w) => { const G = h.G; if (G.tu) return !!(w.tu && w.tu.s === 6 && !w.tu.dn); const s = plqLand(G, w); return s > -1 && s < 7; };
  const plqCoJob = (w, p) => (w.jb || []).some(j => PLJ.K[j.k].co) && plnD(p, 0.75, -7.4) < 2;
  function plqBump(h, G) { const w = h.w; let n = 0, all = 0; for (const id of G.ids) { const p = h.p[id]; if (id === w.pi || !p || p.o > 0 || plqCoJob(w, p)) continue; all++; if (p.u && p.u[0] === 'hold') continue; n++; plnStat(w, id, 'fa'); } w.nhd = n; if (n) { plnJolt(h, 0.9); plnHurt(h, (G.tr | 0) > 2 && n * 2 > all && plnLv(w.hp) > 1 ? PLN.LF : Math.min(15, n * 5, plnLv(w.hp) > 1 ? 99 : w.hp - 1), 'hold'); /* 一半以上的人没抓：掉一整颗；最后一颗心不会在这里没 */ } }
