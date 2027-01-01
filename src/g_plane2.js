  // ═════════ 🛂 破烂航空 · 起飞前的机场（2026-12-29）═════════
  // 乘客排队 → 安检（看行李里面有什么）→ 护照（照片跟脸是不是同一个）→ 上飞机。放错的坏人，飞到一半会出事（plnWorld 的 bd）。
  // 房主算全部（pla = 整份世界，所以换房主、重开都接得上）；自己走路还是自己的手机（plm）。飞的规则在 g_plane.js，画图在 g_plane3.js
  // 坐标（大厅里面）：x 右、−z 是登机门。e = 哪一条队：−1 左、1 右
  const PLA = { T: 85, T1: 105, HX: 7.3, Z0: -6, Z1: 7.4, LX: 2.6, OP: 4.55, SCZ: 1.7, DKZ: -1.9, GATE: -5.7, QZ: 3.1, WALK: 1.9, RUN: 2.8, BELT: { x: 0, z: -4.7 }, SB: ['⛔ 危险', '👌 没事', '🏃 抓住他'], WET: [[0.3, 1.1], [-0.5, -2.4]] };
  const PLA_IT = ['👕', '👖', '🧦', '📱', '🧸', '🍌', '📷', '🎧', '📚', '👟', '🧢', '🍎'], PLA_ODD = ['🐟', '🎺', '🧀', '🍗', '🎳', '🧻', '🥁'], PLA_BAG = { bomb: '💣', knife: '🔪', snake: '🐍' };
  const PLA_NM = ['阿福', '胖叔', '林阿嬷', '小丁', '罗里大哥', '卖鱼强', '甜甜', '大头', '阿May', '老板娘', '眯眯', '猛哥', '豆豆', '阿土伯'];
  const PLA_BOX = (() => { const L = []; for (const e of [-1, 1]) for (const [z, d] of [[PLA.SCZ, 0.95], [PLA.DKZ, 0.85]]) L.push([e, e * 3.55 - 0.42, z - d, e * 3.55 + 0.42, z + d]); L.push([0, -0.75, -6.2, 0.75, -5.3], [2, 3.5, -2.7, 5.7, -2], [2, 3.5, 0.6, 5.7, 1.3], [2, 3.5, 3.7, 5.7, 4.4]); return L; })();
  const plaLanes = G => (G.ids.length >= 5 ? [-1, 1] : [-1]), plaOp = (e, k) => ({ x: e * PLA.OP, z: k === 'scan' ? PLA.SCZ : PLA.DKZ }), plaBoxes = G => PLA_BOX.filter(b => b[0] === 0 || (b[0] === 2 ? plaLanes(G).length < 2 : plaLanes(G).includes(b[0])));

  function plaGuests(G) { // 今天有谁：照种子，每部手机都一样
    const r = rng32(G.seed + 77), LN = plaLanes(G), n = (LN.length > 1 ? 12 : G.ids.length < 2 ? 7 : 9) + (pa8Ax(G).includes('rush') ? LN.length : 0), nb = LN.length > 1 ? 5 : G.ids.length < 2 ? 2 : 3, out = [], pick = a => a[Math.floor(r() * a.length)], K = plaKinds(G), D = plaDay(G);
    let wi = 0; const nm = PLA_NM.filter(s => !D.want.includes(s)).map(s => [r(), s]).sort((a, b) => a[0] - b[0]).map(q => q[1]), pos = Array.from({ length: n - LN.length }, (_, i) => [r(), i + LN.length]).sort((a, b) => a[0] - b[0]).map(q => q[1]), bad = {}; pos.slice(0, nb).forEach((p, i) => (bad[p] = K[(i + G.seed) % K.length])); const sl = pos[nb], br = pos[Math.floor(r() * nb)];
    for (let i = 0; i < n; i++) { const b = bad[i] || '', it = []; for (let k = 0; k < 4; k++) it.push(pick(PLA_IT)); if (r() < 0.55) it[1] = pick(PLA_ODD); for (let k = 0; k < 4; k++) { let c = 0; while (D.ban.includes(it[k]) && c++ < 30) it[k] = pick(PLA_IT); if (D.ban.includes(it[k])) it[k] = '👕'; } if (b === 'ban') it[Math.floor(r() * 4)] = D.ban[Math.floor(r() * D.ban.length)]; if (PLA_BAG[b]) it[Math.floor(r() * 4)] = PLA_BAG[b]; const j = Math.floor(i / LN.length); out.push({ i, e: LN[i % LN.length], j, nm: b === 'want' ? D.want[wi++ % D.want.length] : nm[i % nm.length], bad: b, br: i === br ? 1 : 0, sl: i === sl ? 1 : 0, rn: b && r() < 0.6 ? 1 : 0, it, ph: b === 'face' ? i + 4 + Math.floor(r() * 3) : i, st: j * (pa8Ax(G).includes('rush') ? 4.3 : 5.5) - 11, no: 'ABCDEF'[i % 6] + (1 + Math.floor(r() * 28)) }); } return out;
  }
  function plaWorld(G, L) { // s：0 还没来 1 排队 2 安检 3 去护照那边 4 看护照 5 去登机门 6 上飞机了 7 走掉 8 走了 9 冲去登机门
    const a = { t: 0, lk: 0, dn: 0, hp: 100, wr: 0, hl: null, sg: 0, bt: 0, li: ['', ''], g: L.map(o => ({ s: 0, x: o.e * PLA.LX, z: 7.2, a: -Math.PI / 2, zz: 0, by: '', w: 0, vs: 0 })), b: [], hd: {}, q: {}, sx: {}, ev: [0, '', 0] }, r = rng32(G.seed + 5);
    L.forEach((o, i) => { const g = a.g[i]; if (o.j === 0) Object.assign(g, { s: 4, z: PLA.DKZ, vs: 1 }); else if (o.j === 1) Object.assign(g, { s: 2, z: PLA.SCZ }); else if (o.j === 2) Object.assign(g, { s: 1, z: PLA.QZ + 0.6 }); });
    for (let i = 0; i < 4; i++) a.b.push({ k: (G.cg || [])[i % Math.max(1, (G.cg || []).length)] || 'box', s: 0, x: [-0.7, 0.7, -0.6, 0.65][i], z: [4.4, 4.7, 5.7, 5.9][i], a: r() * 0.6 - 0.3, by: '' }); return a;
  }
  function plaLevel(h, G) { // plnLevel 最后叫这个
    h.day = plaDay(G); h.aG = plaGuests(G); h.a = plaWorld(G, h.aG); h.w.pi = ''; h.w.pa = []; h.w.it = []; const LN = plaLanes(G), sp = []; for (const e of LN) sp.push([e, 'desk']); for (const e of LN) sp.push([e, 'scan']); const ids = [...G.ids.filter(id => !isBot(id)), ...G.ids.filter(isBot)];
    ids.forEach((id, i) => { const p = h.p[id], s = sp[i]; if (s) { const o = plaOp(s[0], s[1]); p.x = o.x; p.z = o.z; p.a = s[0] > 0 ? Math.PI : 0; } else { const k = i - sp.length; p.x = (k % 2 ? 1 : -1) * 1.3; p.z = 3 - Math.floor(k / 2) * 0.9; p.a = Math.PI / 2; } if (id === me.id) { h.yaw = p.a; h.pit = -0.12; } });
    const o = rel.get('plane:' + h.lvKey); if (o && o.a && o.a.g && o.a.g.length === h.a.g.length) { h.a = o.a; if (h.inG && o.me) { h.me.x = o.me[0]; h.me.z = o.me[1]; } } h.da = plaShot(h.a);
  }

  // ───── 可以做什么 ─────
  const plaAt = (h, e, k) => h.a.g.findIndex((g, i) => h.aG[i].e === e && g.s === (k === 'scan' ? 2 : 4) && Math.abs(g.z - (k === 'scan' ? PLA.SCZ : PLA.DKZ)) < 0.35); // 站在这一台前面的乘客
  function plaAim(h, id) {
    const a = h.a, p = h.p[id]; if (!a || !p || p.st > 0 || a.sg) return null; /* 房主刚换人、重新开始那一下，机场还没搭好 */ const hd = a.hd[id], L = [], vw = p.fp && id === me.id, put = (k, i, x, z, r, pr, n) => { const d = plnD(p, x, z); if (d >= r) return; const q = vw ? Math.abs(plnAng(Math.atan2(z - p.z, x - p.x) - h.yaw)) : 0; if (q > 1.1 && d > 0.7) return; L.push({ k, i, x, z, hold: 0, n, s: d - pr + q * 1.6 }); };
    pa8Aim(h, id, put); if (hd) put('put', 0, PLA.BELT.x, PLA.BELT.z - 0.4, 2, 5, '放上去'); else {
      a.g.forEach((g, i) => { if (g.s === 9) put('grab', i, g.x, g.z, 1.7, 6, '抓住'); else if (g.zz) put('wake', i, g.x, g.z, 1.9, 3, '叫醒'); }); a.b.forEach((b, i) => { if (b.s === 0) put('box', i, b.x, b.z, 1.45, 1, '搬'); });
      for (const e of plaLanes(h.G)) for (const k of ['scan', 'desk']) { const o = plaOp(e, k); if (plnD(p, o.x, o.z) < 1.3) { const i = plaAt(h, e, k), g = a.g[i]; L.push({ k, i, x: g ? g.x : e * PLA.LX, z: g ? g.z : o.z, hold: 0, n: k === 'scan' ? '安检' : '护照', s: 0.5 + plnD(p, o.x, o.z) * 0.1, e }); } }
    }
    let b = null; for (const q of L) if (!b || q.s < b.s) b = q; return b;
  }
  const plaCd = h => { const n = h.near; return n && (n.k === 'scan' || n.k === 'desk') && n.i >= 0 && !pa8Stop(h, n.k) ? n : null; }; // 手上有护照 / 行李要看
  function plaPress(h, G) { if (!h.a) return; const n = plaAim(h, me.id); h.near = n; const c = plaCd(h); if (c) { plaSay(h, 1); return; } if (!n || n.k === 'scan' || n.k === 'desk') { sfx.tap(); return; } h.hit = 0.28; sfx.tap(); fx.vib(15); plnSend1(n.k, n.i); }
  function plaDrop(h) { const c = plaCd(h); if (c) plaSay(h, 0); else if (h.a && h.a.hd[me.id]) { sfx.tap(); plnSend1('drop', 0); } }
  function plaSay(h, ok) { // 1 = 放他过 / 盖章，0 = 不行
    const c = plaCd(h), now = performance.now(); if (!c || (h.cdT || 0) > now) return; h.cdT = now + 520; h.cdOk = ok; h.hit = 0.3; fx.vib(ok ? 25 : [20, 30, 20]); if (c.k === 'desk') sfx.chip(); else sfx.tap(); plnSend1(c.k === 'scan' ? (ok ? 'ok' : 'no') : ok ? 'st' : 'rj', c.i);
  }

  // ───── 房主：做一个动作 ─────
  const plaEv = (a, k, i) => (a.ev = [a.ev[0] + 1, k, i]);
  function plaOut(h, id, i) { // 赶走：好人 = 赶错；坏人 = 对，可是有些会冲
    const a = h.a, g = a.g[i], o = h.aG[i]; if (!o.bad) { plnStat(a, id, 'rj'); g.s = 7; g.w = 0; plaEv(a, 'wrong', i); plaBad(h, 'wrong'); return; } plnStat(a, id, 'ct'); g.w = 0; if (o.rn) { g.s = 9; plaEv(a, 'run', i); } else { g.s = 7; plaEv(a, 'caught', i); }
  }
  function plaDo(h, id, q, k, i) {
    const a = h.a, p = h.p[id]; if (!p || q <= (a.q[id] || 0)) return; a.q[id] = q; if (a.dn || (a.sg && k !== 'drop')) return; if (/^(pull|flip|egg)$/.test(k)) { pa8Do(h, id, k, i); return; } const hd = a.hd[id], g = a.g[i], o = h.aG[i], near = (x, z, r) => plnD(p, x, z) < r + 1;
    if (k === 'ok' || k === 'no') { if (pa8On(h, 'blk')) return; const s = o && plaOp(o.e, 'scan'); if (!g || g.s !== 2 || hd || !near(s.x, s.z, 1.3)) return; if (k === 'no') { plaOut(h, id, i); return; } g.s = 3; g.by = id; if (plaBagBad(o.bad)) { g.ms = 1; plaEv(a, 'miss', i); return; } plnStat(a, id, 'st'); plaEv(a, 'scan', i); }
    else if (k === 'st' || k === 'rj') { if (pa8On(h, 'th')) return; const s = o && plaOp(o.e, 'desk'); if (!g || g.s !== 4 || hd || !near(s.x, s.z, 1.3)) return; if (k === 'rj') { plaOut(h, id, i); return; } g.s = 5; if (o.bad) { plnStat(a, plaBagBad(o.bad) && g.by ? g.by : id, 'mi'); if (o.br) a.lk++; plaEv(a, 'pass', i); plaBad(h, 'pass'); return; } plnStat(a, id, 'st'); if (o.br) { a.lk++; plaEv(a, 'bribe', i); } else plaEv(a, 'on', i); }
    else if (k === 'grab') { if (g && g.s === 9 && !hd && near(g.x, g.z, 1.7)) { g.s = 7; g.w = 0; plnStat(a, id, 'ct'); plaEv(a, 'caught', i); } }
    else if (k === 'wake') { if (g && g.zz && near(g.x, g.z, 1.9)) { g.zz = 0; plnStat(a, id, 'wk'); plaEv(a, 'wake', i); } }
    else if (k === 'box') { const b = a.b[i]; if (b && b.s === 0 && !hd && near(b.x, b.z, 1.45)) { b.s = 1; b.by = id; a.hd[id] = ['bx', i]; } }
    else if (k === 'put') { const b = hd && a.b[hd[1]]; if (b && !pa8On(h, 'jam') && near(PLA.BELT.x, PLA.BELT.z, 1.9)) { b.s = 2; b.by = ''; b.x = PLA.BELT.x; b.z = PLA.BELT.z - 0.6; delete a.hd[id]; plnStat(a, id, 'bx'); plaEv(a, 'box', i); } }
    else if (k === 'drop') plaLet(h, id);
  }
  function plaLet(h, id) { const a = h.a, hd = a.hd[id], b = hd && a.b[hd[1]], p = h.p[id]; delete a.hd[id]; if (!b || b.by !== id) return; b.s = 0; b.by = ''; if (p) { b.x = clamp(p.x + Math.cos(p.a) * 0.7, -6.8, 6.8); b.z = clamp(p.z + Math.sin(p.a) * 0.7, -4.6, 6.9); b.a = p.a; const t = { x: b.x, z: b.z, vx: 0, vz: 0 }; plaPush(h, t, 0.4); b.x = t.x; b.z = t.z; } }

  function plaHost(h, G, dt) { // 房主：大厅走一步
    const a = h.a, T = plaT(G); if (a.dn) return; a.t += dt; plaLists(h, G); if (!a.sg) pa8Host(h, G, dt); else a.x = null; if (a.sg) { plaGate(h, G, dt); return; } const to = (g, x, z, v) => { const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz), s = Math.min(d, v * dt); if (d > 0.02) { g.x += dx / d * s; g.z += dz / d * s; g.a = Math.atan2(dz, dx); g.mv = v; } else g.mv = 0; return d < 0.12; };
    for (const e of plaLanes(G)) { const L = h.aG.filter(o => o.e === e), at = s => L.filter(o => a.g[o.i].s === s), Q = at(1), W = at(3); for (const o of L) { const g = a.g[o.i], x = e * PLA.LX;
      if (g.s === 0) { g.mv = 0; if (a.t >= o.st && Q.length < 4) g.s = 1; } else if (g.s === 1) { const k = Q.indexOf(o); if (g.zz) { g.mv = 0; g.vz = (g.vz || 0) + dt; if (g.vz > 14) g.zz = 0; continue; } const ok = to(g, x, PLA.QZ + Math.max(0, k) * 0.95, PLA.WALK); if (ok && k === 0) { if (o.sl && !g.sd) { g.sd = 1; g.zz = 1; plaEv(a, 'zz', o.i); } else if (!at(2).length) g.s = 2; } }
      else if (g.s === 2) to(g, x, PLA.SCZ, PLA.WALK); else if (g.s === 3) { if (!at(4).length && W[0] === o) g.s = 4; else to(g, x, 0.15 + W.indexOf(o) * 0.55, PLA.WALK); } else if (g.s === 4) { if (to(g, x, PLA.DKZ, PLA.WALK)) g.a = e > 0 ? 0 : Math.PI; } else if (g.s === 5) { if (to(g, x, PLA.GATE, PLA.WALK * 1.25)) g.s = 6; }
      else if (g.s === 7) { const P = [[e * 1.45, g.z > 1 ? 3 : 0], [e * 1.45, 7.2]]; if (g.w === 0 && Math.abs(g.x - P[0][0]) < 0.2) g.w = 1; if (to(g, P[g.w][0], g.w ? 7.2 : g.z, PLA.WALK * 1.2) && g.w) g.s = 8; }
      else if (g.s === 9) { const P = [[-e * 2.7, 2.3], [-e * 2.5, -3.4], [x, PLA.GATE]]; if (to(g, P[g.w][0], P[g.w][1], PLA.RUN)) { if (g.w < 2) g.w++; else { g.s = 6; plaEv(a, 'slip', o.i); plaBad(h, 'slip'); } } }
      if (g.s === 2 && g.mv === 0) g.a = e > 0 ? 0 : Math.PI; } }
    for (const b of a.b) if (b.s === 1) { const p = h.p[b.by]; if (!p || !a.hd[b.by]) { b.s = 0; b.by = ''; } else { b.x = p.x; b.z = p.z; b.a = p.a; } }
    for (const id in a.hd) if (!h.p[id] || !G.ids.includes(id) || h.p[id].st > 0.4) plaLet(h, id);
    for (const id of G.ids) if (isBot(id) || plnAuto(h, id)) plaBrain(h, G, id, dt);
    if (a.hp <= 0) a.dn = 1; else if (a.t >= T || (a.g.every(g => g.s === 6 || g.s === 8) && a.b.every(b => b.s === 2))) plaClose(h, G);
  }
  function plaEnd(h, G) { // 关闸门 → 起飞
    h.sent = 1; const lk = h.lvKey, a = h.a, on = [], bx = {}; a.g.forEach((g, i) => { if (g.s === 6 || g.s === 5) on.push([i, h.aG[i].bad]); }); for (const k of new Set(a.b.map(b => b.k))) { const L = a.b.filter(b => b.k === k); bx[k] = L.filter(b => b.s === 2).length / L.length; } const air = { on, bx, lk: a.lk, sx: a.sx, hp: pln2(a.hp) }, ko = a.hp <= 0, again = () => setTimeout(() => { if (pln === h && h.lvKey === lk) h.sent = 0; }, 1500);
    plnSave(st => { const g = st.g; if (!g || g.ph !== 'air' || plnKey(g) !== lk) return false; if (ko) { plqAirOver(st, g, a); return; } g.air = air; g.cg = (g.cg || []).filter(k => bx[k] > 0); g.ph = 'fly'; }).then(ok => { if (ok === false) again(); }, again);
  }

  // ───── 电脑队友：看哪一台没有人，就去那一台；真人走过来就让开 ─────
  function plaWay(p, tx, tz) { const reg = x => (Math.abs(x) < 3 ? 0 : Math.abs(x) > 4.05 ? Math.sign(x) : 9), a = reg(p.x), b = reg(tx), gz = -0.2, sd = Math.sign(p.x) || 1; if (a === 1 && pln && plaLanes(pln.G).length < 2 && p.z > 0.35 !== (b === 1 && tz > 0.35)) { /* 右边没有柜台的时候有长椅：贴着墙走 */ const q = Math.abs(p.x - 6.35) < 0.3, d = q ? [0, p.z > 0.35 ? -1 : 1] : [Math.sign(6.35 - p.x), 0]; if (q || Math.abs(p.z - gz) < 0.5 || p.z > 0.35) return d; } let x = tx, z = tz; if (a === 9) { x = b === 0 || Math.sign(tx) !== sd ? sd * 2.2 : sd * 4.7; z = gz; } else if (a !== b) { if (a !== 0) { if (Math.abs(p.z - gz) > 0.35) { x = sd * 4.75; z = gz; } else { x = sd * 2; z = gz; } } else { const s = Math.sign(tx); if (Math.abs(p.z - gz) > 0.35) { x = clamp(p.x, -2.2, 2.2); z = gz; } else { x = s * 4.7; z = gz; } } } const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < 0.1 ? [0, 0] : [dx / d, dz / d]; }
  function plaBrain(h, G, id, dt) {
    const a = h.a, p = h.p[id], b = (h.br[id] = h.br[id] || { n: 0, tk: null }); p.ux = p.uz = 0; p.u = null; if (a.dn || p.st > 0) return; const act = (k, i) => { if (role === 'host') plaDo(h, id, (a.q[id] || 0) + 1, k, i); else plnSend1(k, i); }, go = (x, z, r) => { if (plnD(p, x, z) < r) return 1; const y = plaWay(p, x, z), s = b.sp || (b.sp = 0.76 + Math.random() * 0.2); p.ux = y[0] * s; p.uz = y[1] * s; return 0; };
    if (a.sg) { if (a.hd[id]) act('drop', 0); const k = G.ids.indexOf(id); go((k % 2 ? 1 : -1) * (1.5 + (k >> 1) * 0.55), -4.7, 0.3); return; } if (a.hd[id]) { if (go(PLA.BELT.x, PLA.BELT.z + 0.5, 0.7)) { if (!pa8On(h, 'jam')) act('put', 0); else if ((b.pl || 0) < a.t && Math.random() < dt * 2) { b.pl = a.t + 0.9; act('pull', 0); } } return; }
    if (a.t > b.n) { b.n = a.t + 0.5 + Math.random() * 0.3; const hu = (x, z, r) => G.ids.some(o => o !== id && !plnAuto(h, o) && h.p[o] && plnD(h.p[o], x, z) < r), tk = (k, i) => G.ids.some(o => o !== id && plnAuto(h, o) && h.br[o] && h.br[o].tk && h.br[o].tk.k === k && h.br[o].tk.i === i), L = [];
      a.g.forEach((g, i) => { if (g.s === 9) L.push(['grab', i, g.x, g.z, 13]); if (g.zz && (g.vz || 0) > 4) L.push(['wake', i, g.x, g.z, 9]); }); for (const e of plaLanes(G)) for (const k of ['desk', 'scan']) { const o = plaOp(e, k), any = h.aG.some(q => q.e === e && a.g[q.i].s < (k === 'desk' ? 5 : 3)); if (any && !hu(o.x, o.z, 1.6)) L.push([k, e, o.x, o.z, G.ids.length < 4 && pa8Stop(h, k) ? 1 : plaAt(h, e, k) >= 0 ? 11 : 5.5]); } a.b.forEach((q, i) => { if (q.s === 0) L.push(['box', i, q.x, q.z, 7]); }); pa8Brain(h, G, id, L);
      let bk = null, bv = -1e9; for (const T of L) { if (tk(T[0], T[1])) continue; const v = T[4] - plnD(p, T[2], T[3]) * 0.6 + (b.tk && b.tk.k === T[0] && b.tk.i === T[1] ? 1.6 : 0); if (v > bv) { bv = v; bk = T; } } b.tk = bk ? { k: bk[0], i: bk[1] } : null; }
    const T = b.tk; if (!T || pa8Bot(h, G, id, T, go, act, b, dt)) return; if (T.k === 'grab') { const g = a.g[T.i]; if (g.s !== 9) { b.tk = null; return; } if (go(g.x, g.z, 1.1) && Math.random() < dt * 3) act('grab', T.i); return; } if (T.k === 'wake') { const g = a.g[T.i]; if (!g.zz) { b.tk = null; return; } if (go(g.x - h.aG[T.i].e * 0.9, g.z, 0.9)) act('wake', T.i); return; } if (T.k === 'box') { const q = a.b[T.i]; if (q.s !== 0) { b.tk = null; return; } if (go(q.x, q.z, 0.95)) act('box', T.i); return; }
    const o = plaOp(T.i, T.k); if (!go(o.x, o.z, 0.3)) return; p.a = T.i > 0 ? Math.PI : 0; const i = plaAt(h, T.i, T.k); if (i < 0) { b.w = null; return; } if (!b.w || b.w[0] !== i) b.w = [i, a.t + 2.4 + Math.random() * 1.8]; if (a.t < b.w[1]) return; const q = h.aG[i], bad = T.k === 'scan' ? plaBagBad(q.bad) : q.bad === 'face' || q.bad === 'want' || !!a.g[i].ms, r = Math.random() < (bad ? 0.88 : 0.97) ? bad : !bad; act(T.k === 'scan' ? (r ? 'no' : 'ok') : r ? 'rj' : 'st', i); b.w = [i, a.t + 1.2];
  }

  // ───── 走路 ─────
  function plaPush(h, o, R) { for (const [, x0, z0, x1, z1] of plaBoxes(h.G)) { const cx = clamp(o.x, x0, x1), cz = clamp(o.z, z0, z1), dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-4) { o.x += dx / d * (R - d); o.z += dz / d * (R - d); } else { const L = [o.x - x0, x1 - o.x, o.z - z0, z1 - o.z], i = L.indexOf(Math.min(...L)); if (i < 2) o.x += (i ? 1 : -1) * (L[i] + R); else o.z += (i > 2 ? 1 : -1) * (L[i] + R); } } o.x = clamp(o.x, -PLA.HX + R, PLA.HX - R); o.z = clamp(o.z, PLA.Z0 + R + 0.5, PLA.Z1 - R); }
  function plaMove(h, G, id, dt) {
    const a = h.a, p = h.p[id]; if (!p) return; p.st = Math.max(0, p.st - dt); p.y = p.vy = p.o = 0; const sl = p.st > 0, ux = sl ? 0 : p.ux || 0, uz = sl ? 0 : p.uz || 0, sp = PLN.SPD * (a.hd[id] ? 0.78 : 1), m = Math.min(1, dt * (sl ? 2.4 : 11)); p.vx += (ux * sp - p.vx) * m; p.vz += (uz * sp - p.vz) * m; p.x += p.vx * dt; p.z += p.vz * dt; p.mv = Math.hypot(ux * sp, uz * sp); if (p.fp && id === me.id) p.a = h.yaw; else if (p.mv > 0.4) p.a += plnAng(Math.atan2(uz, ux) - p.a) * Math.min(1, dt * 14);
    if (p.mv > 3 && !((p.wc || 0) > a.t)) for (const q of PLA.WET) if (plnD(p, q[0], q[1]) < 0.55) { p.wc = a.t + 4; p.st = 0.95; p.vx += ux * 4; p.vz += uz * 4; if (id === me.id) { sfx.whoosh(); fx.vib([40, 30, 60]); plnMsg('滑倒了！', 900, 'bad'); } }
    for (const o of G.ids) { if (o === id) continue; const q = h.p[o], dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 0.001) { const e = (0.5 - d) * Math.min(1, dt * 9); p.x += dx / d * e; p.z += dz / d * e; } } for (const g of a.g) { if (g.s < 1 || g.s === 6 || g.s === 8) continue; const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 0.001) { const e = (0.5 - d) * Math.min(1, dt * 8); p.x += dx / d * e; p.z += dz / d * e; } } plaPush(h, p, PLN.R);
  }

  // ───── 连线 ─────
  function plaSnap() { const h = pln, a = h.a, r = pln2; if (h.local) return; const b = {}; for (const id of h.G.ids) if (id !== me.id && plnMine(h, id)) { const p = h.p[id]; b[id] = [r(p.x), r(p.z), 0, r(p.a), r(p.mv), r(p.st), 0, 0]; } bcast({ t: 'pla', id: me.id, lk: h.lvKey, T: r(a.t), am: a.lk, L: [r(a.hp), a.wr, a.hl || 0, a.sg, r(a.bt), a.li], g: a.g.map(g => (g.s === 0 || g.s === 6 || g.s === 8 ? [g.s] : [g.s, r(g.x), r(g.z), r(g.a), r(g.mv || 0), g.zz, g.by || 0, g.w, g.sd || 0, g.ms || 0])), gh: a.gh || 0, xx: pa8Snap(a), bx: a.b.map(o => [o.s, r(o.x), r(o.z), r(o.a), o.by || 0]), hd: a.hd, q: a.q, sx: a.sx, ev: a.ev, dn: a.dn, b }); }
  function plaOnSnap(G, m) {
    const h = pln, a = h.a; if (!a || m.lk !== h.lvKey || role === 'host') return; const d = m.T - a.t; a.t += Math.abs(d) > 1 ? d : d * 0.12; Object.assign(a, { lk: m.am || 0, hd: m.hd, q: m.q, sx: m.sx, ev: m.ev, dn: m.dn }); h.q = Math.max(h.q, m.q[me.id] || 0); if (h.g1 && (m.q[me.id] || 0) >= h.g1[0]) h.g1 = null;
    const mv = (o, x, z, nw) => { if (nw || Math.hypot(o.x - x, o.z - z) > 2.5) o.ox = o.oz = 0; else { o.ox = (o.ox || 0) + o.x - x; o.oz = (o.oz || 0) + o.z - z; } o.x = x; o.z = z; }; m.g.forEach((q, i) => { const g = a.g[i]; if (!g) return; const nw = g.s === 0; g.s = q[0]; if (q.length < 3) return; mv(g, q[1], q[2], nw); [g.a, g.mv, g.zz, g.by, g.w, g.sd, g.ms] = q.slice(3); }); a.gh = m.gh || 0; pa8In(a, m.xx); if (m.L) { const l = m.L; a.hp = l[0]; a.wr = l[1]; a.hl = l[2] || null; a.sg = l[3]; a.bt = l[4]; a.li = l[5] || ['', '']; } m.bx.forEach((q, i) => { const o = a.b[i]; if (!o) return; const nw = o.s !== q[0]; o.s = q[0]; mv(o, q[1], q[2], nw); o.a = q[3]; o.by = q[4] || ''; });
    for (const id in m.b) { const p = h.p[id], b = m.b[id]; if (!p || id === me.id) continue; plnTo(p, b[0], b[1], 0, b[3]); p.mv = b[4]; p.st = b[5]; }
  }

  // ───── 变了 → 声音和字 ─────
  const plaShot = a => ({ ev: a.ev[0], t: Math.floor(a.t), dn: a.dn, sg: a.sg, wr: a.wr, hl: a.hl ? a.hl[0] : 0, ...pa8Shot(a) });
  function plaDiff(h, G) {
    const a = h.a, o = h.da, n = plaShot(a); h.da = n; if (!o) return; const T = plaT(G); plqAirDiff(h, G, o, n); pa8Diff(h, G, o, n); if (n.ev > o.ev) { const [, k, i] = a.ev, q = h.aG[i] || {}; h.hap = { i, k, until: performance.now() + 1500 };
      if (k === 'on') { sfx.ok(); plnMsg(`${q.nm} 上飞机`, 900, 'ok'); } else if (k === 'bribe') { sfx.chip(); plnMsg(`收了 ${q.nm} 的护身符 ❤️<small>会补一点命……可是他到底是谁？</small>`, 2100); } else if (k === 'wrong') { sfx.err(); plnMsg(`赶错人了！${q.nm} 没问题`, 1700, 'bad'); } else if (k === 'pass') { sfx.boom(); fx.vib([80, 40, 120]); plnMsg(`放错了！${q.nm}${plaWhy(q)}`, 2200, 'bad'); } else if (k === 'miss') { sfx.err(); plnMsg(`${q.nm} 的行李有问题，漏了！<small>柜台快点赶走他</small>`, 2400, 'bad'); } else if (k === 'caught') { sfx.win(); plnMsg(`抓到了！`, 1300, 'ok'); } else if (k === 'run') { sfx.big(); fx.vib([60, 40, 60, 40, 120]); plnMsg(`${q.nm} 冲去登机门了！<small>追上去，按「抓住」</small>`, 2600, 'fake'); } else if (k === 'slip') { sfx.lose(); plnMsg(`${q.nm} 冲上飞机了……`, 1900, 'bad'); } else if (k === 'zz') { sfx.info(); plnMsg('有人站着睡着了<small>走过去叫醒他</small>', 1700); } else if (k === 'wake' || k === 'scan') sfx.pop(); else if (k === 'box') { sfx.ok(); plnMsg('货上飞机了', 800, 'ok'); } }
    if (n.t !== o.t && T - n.t === 10) { sfx.info(); plnMsg('还有 10 秒关门！', 1500); } if (n.dn && !o.dn) { sfx.go(); plnMsg(a.hp <= 0 ? '没命了！' : a.gh ? '全队准时登机！<small>❤️ 补一条命</small>' : '登机门关了，准备起飞！', 1800, a.hp <= 0 ? 'hurt' : 'ok'); }
  }

  // ───── 每一格 ─────
  function plaFrame(h, G, raw, now) {
    plnInput(h); if (h.auto && role !== 'host') plaBrain(h, G, me.id, raw); let d = Math.min(raw * (h.speed || 1), 0.2 * (h.speed || 1)); while (d > 0.0001 && pln === h) { const s = Math.min(d, 1 / 40); d -= s; if (role === 'host') plaHost(h, G, s); else if (!h.a.dn) h.a.t += s; for (const id of G.ids) if (plnMine(h, id)) plaMove(h, G, id, s); }
    plaDiff(h, G); { const e = Math.exp(-raw * 9); for (const o of [...h.a.g, ...h.a.b]) { if (o.ox) o.ox *= e; if (o.oz) o.oz *= e; } }
    const c = plaCd(h); if (c && plnFp(h) && h.lkPid == null && h.in && Math.hypot(h.in.x, h.in.z) < 0.1 && now - (h.lkT || 0) > 500) { const k = Math.min(1, raw * 4), y = Math.atan2(c.z - h.me.z, c.x - h.me.x) + (h.land ? 0.34 : 0); h.yaw = plnAng(h.yaw + plnAng(y - h.yaw) * k); h.pit += ((h.land ? -0.1 : -0.3) - h.pit) * k; } // 有人站在面前：自己看过去（手在滑就不动）
    if (role === 'host') { rel.put('plane:' + h.lvKey, () => ({ a: JSON.parse(JSON.stringify(h.a)), me: [pln2(h.me.x), pln2(h.me.z)] })); if (h.a.dn && !h.sent) { h.dnT = (h.dnT || 0) + raw; if (h.dnT > 1.3) { h.dnT = 0; plaEnd(h, G); } } }
    if (!h.local) { const gap = netGap(); if (h.inG && now - (h.meT || 0) >= Math.max(PLN.SEND, gap * 0.9)) { h.meT = now; plnSendMe(); } if (role === 'host' && now - (h.snT || 0) >= Math.max(PLN.SNAP, gap * 0.9)) { h.snT = now; plaSnap(); } }
  }
  function plaHud(G) {
    const h = pln, a = h.a; if (!a) return; const set = (id, t) => { const e = $(id); if (e && e._t !== t) { e._t = t; e.innerHTML = t; } }, now = performance.now(), T = plaT(G);
    plqAirHud(h, G); set('#plnT', plnFmt(a.sg ? PLA_GT - a.bt : T - a.t)); const c = plaCd(h), t = h.msg && h.msg.until > now ? `<div class="pln-toast ${h.msg.k}">${h.msg.h}</div>` : ''; set('#plnMsg', t);
    const act = $('#plnAct'), n = h.near, cv = $('#plnCv'); if (act) { const on = !a.dn && !!n && n.k !== 'scan' && n.k !== 'desk'; act.classList.toggle('dim', !on); act.classList.toggle('nab', on && n.k === 'grab'); act.classList.toggle('hide', !!c); set('#plnActI', on ? PLN_IC[n.k] || '✋' : n ? '🛂' : '✋'); set('#plnActT', on ? n.n : n ? (pa8Stop(h, n.k) ? '不能用' : '等下一个') : '没事做'); $('#plnOff').classList.toggle('on', !!a.hd[me.id]); set('#plnOffT', '放下'); } if (cv) cv.classList.toggle('crd', !!c || (h.cdT || 0) > now);
    const el = $('#plaCard'); if (!el) return; if ((h.cdT || 0) > now) { if (!el._d) { el._d = 1; const q = el.firstChild; if (q) q.classList.add(h.cdOk ? 'yes' : 'no'); } return; } const key = c ? c.k + c.i : ''; if (el._k === key && !el._d) return; el._k = key; el._d = 0; if (!c) { el.innerHTML = ''; return; } const o = h.aG[c.i], br = o.br ? `<em>「❤️ 护身符送你，放我过啦」</em>` : '';
    el.innerHTML = c.k === 'scan' ? `<div class="pla-c x"><div class="pla-bag">${o.it.map((s, j) => `<i style="transform:rotate(${(j * 37 + c.i * 13) % 50 - 25}deg)">${s}</i>`).join('')}</div>${br}<div class="pla-b"><button data-pla="0" class="n">⛔ 危险</button><button data-pla="1" class="y">👌 没事</button></div></div>`.replace('<div class="pla-b">', plaTip(h, 1) + '<div class="pla-b">') : `<div class="pla-c p"><div class="pla-ps"><img alt="" src="${chxImg(plaFace(h, o.ph), 128)}"><div><small>护照</small><b>${o.nm}</b><span>座位 ${o.no}</span>${h.G.tr ? `<strong>去${plrTo(h.G.tr)[1][0]}</strong>` : ''}</div><u class="s1">可以</u><u class="s0">不行</u></div>${br}<div class="pla-b"><button data-pla="0" class="n">❌ 赶走</button><button data-pla="1" class="y">✅ 盖章</button></div></div>`.replace('<div class="pla-b">', (h.a.g[c.i].ms ? '<p class="pla-t r">🚨 他的行李有问题，赶走！</p>' : plaTip(h, 0)) + '<div class="pla-b">');
    el.querySelectorAll('[data-pla]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); plaSay(h, +b.dataset.pla); }));
  }
  function plaFace(h, i) { // 第 i 个乘客长什么样：机场和飞机上是同一个。只用「大家」（主角是真人朋友，坐在那里会认错），先用没有人选的
    const hp = new Set(h.G.ids.map(id => chxOf(id).id)), L = [...CHX_BOT.filter(c => !hp.has(c.id)), ...CHX_BOT.filter(c => hp.has(c.id))]; return chxVar(L[i % L.length].id, 1 + (h.G.seed + i + Math.floor(i / L.length)) % 3);
  }

  (() => { const s = document.createElement('style'); s.textContent = `
#plaCard{position:absolute;z-index:6;left:0;right:0;bottom:calc(158px + env(safe-area-inset-bottom));display:flex;justify-content:center;pointer-events:none;padding:0 12px}
.pla-c{pointer-events:auto;width:min(340px,100%);box-sizing:border-box;border:3px solid #20224a;border-radius:18px;padding:10px;box-shadow:0 6px 0 rgba(32,34,74,.4);animation:plaup .22s cubic-bezier(.2,1.3,.5,1) both;touch-action:none}@keyframes plaup{from{transform:translateY(60px) rotate(5deg);opacity:0}to{transform:none;opacity:1}}
.pla-c.p{background:#f3e6c4}.pla-c.x{background:#1d2b46}.pla-c em{display:block;font:800 14px var(--fd);font-style:normal;text-align:center;margin:7px 0 0;color:#8a3a10}.pla-c.x em{color:#ffd76a}
.pla-ps{position:relative;display:flex;gap:12px;align-items:center;color:#2b2a52}.pla-ps img{width:96px;height:96px;border-radius:10px;background:#cfe3ee;border:2px solid #7a6a48;flex:none;object-fit:cover}.pla-ps div{display:flex;flex-direction:column;gap:1px;min-width:0}.pla-ps small{font:700 12px var(--fd);color:#7a6a48}.pla-ps b{font:900 20px var(--fd);color:#2b2a52}.pla-ps span{font:700 13.5px var(--fd);color:#4c4a70}.pla-ps strong{font:900 18px var(--fd);color:#b34a16}
.pla-ps u{position:absolute;right:4px;top:20px;border:4px solid;border-radius:10px;padding:5px 12px;font:900 23px var(--fd);text-decoration:none;opacity:0;transform:rotate(-14deg) scale(2.2)}.pla-ps .s1{color:#1f8a5b}.pla-ps .s0{color:#c43430}.yes .s1,.no .s0{opacity:1;transform:rotate(-14deg) scale(1);transition:transform .12s,opacity .06s}
.pla-bag{display:flex;justify-content:center;align-items:center;gap:6px;height:92px;border-radius:26px 26px 14px 14px;background:linear-gradient(#0c3f55,#0a2c44);border:3px solid #4fd0e8;box-shadow:inset 0 0 22px rgba(79,208,232,.45)}.pla-bag i{font-style:normal;font-size:42px;filter:drop-shadow(0 0 5px rgba(120,235,255,.7))}.x.yes .pla-bag{border-color:#7be08d}.x.no .pla-bag{border-color:#ff6d5a}
.pla-b{display:flex;gap:9px;margin-top:9px}.pla-b button{flex:1;height:54px;border:3px solid #20224a;border-radius:15px;font:900 17px var(--fd);color:#20224a;box-shadow:0 4px 0 rgba(32,34,74,.45);touch-action:none}.pla-b button:active{transform:translateY(3px)}.pla-b .y{background:#8fe3a4}.pla-b .n{background:#ffb3a6}.yes .pla-b,.no .pla-b{opacity:.5}
.crd #plnSay{display:none}
@media(max-height:620px) and (orientation:portrait){.pla-ps img{width:78px;height:78px}.pla-bag{height:74px}.pla-b button{height:48px}}
@media(orientation:landscape) and (max-height:560px){#plaCard{left:auto;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));width:326px;padding:0}.pla-ps img{width:84px;height:84px}.pla-bag{height:78px}}`; document.head.appendChild(s); })();
