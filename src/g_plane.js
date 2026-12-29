  // ═════════ ✈️ 破烂航空（2–8 人合作，2026-12-29）═════════
  // 一个人开飞机，其他人在机舱里救火、修引擎、关门、抓动物、把乘客带回座位。飞机一转弯，人和东西全部滑去一边。
  // 谁算什么：自己走路 = 自己的手机（plm 每 60 毫秒）；飞机往哪里飞 = 机长的手机；火、门、引擎、乘客、行李、假队友、电脑 = 房主（pls 每 90 毫秒，整份世界，所以换房主可以接着算）
  // 坐标（机舱里面）：x 右、z 往后，机头在 −z。画图在 g_plane3.js
  const PLN = {
    HX: 3.05, Z0: -9.3, Z1: 8.9, R: 0.3, SPD: 4.5, SEND: 60, SNAP: 90, PICK: 22000, INTRO: 6, LAND: 22, ROLL: 0.42, PIT: 0.2, V: 46, FX: 20, FY: 9, SEAT: 50, LOST: 80, EYE: 1.3, CUP: 25, CART: { x: -2.6, z: 1.95 },
    RZ: [-5.25, -4, -2.75, 3.05, 4.3], CX: [-2.6, -1.75, 1.75, 2.6], DZ: 0.1, DW: 0.8, PS: { x: -0.75, z: -8.1 }, CAGE: { x: -2.15, z: 7.95 }, EZ: 5.75, SAY: ['着火了！', '快修引擎！', '救命！', '我是真的！', '他是假的！', '危险，不要放！', '没事，放他过', '抓住他！'], SB: ['🔥 着火', '🔧 引擎', '🙏 救命', '我是真的', '他是假的'],
    // 要按多久（一个人，秒）
    HOLD: { door: 1.5, eng: 7, fire: 1.6, stomp: 5, nab: 1.3, tape: 1.5, mop: 1.2 },
  };
  const PLN_CG = { // 货物：越危险钱越多
    box: { n: '普通包裹', i: '📦', m: 100, d: 0, s: '很安全，不赚钱' }, hen: { n: '一笼活鸡', i: '🐔', m: 250, d: 1, s: '笼子会自己打开' }, kid: { n: '小朋友旅行团', i: '🧒', m: 300, d: 1, s: '一直离开座位' },
    ball: { n: '保龄球', i: '🎳', m: 350, d: 2, s: '转弯会滚，撞到就跌倒' }, crab: { n: '大螃蟹', i: '🦀', m: 400, d: 2, s: '会夹人' }, boom: { n: '过期烟花', i: '🎆', m: 550, d: 3, s: '会自己爆' },
  };
  const PLN_LV = { easy: { n: '轻松', k: 0.72, h: 0.7 }, mid: { n: '正常', k: 1, h: 1 }, mad: { n: '疯狂', k: 1.4, h: 1.25 } }, PLN_T = { s: 110, m: 165, l: 225 };
  let pln = null; POS_T.add('plm'); POS_T.add('pls'); POS_T.add('pla'); // 排队只留最新那个
  const plnG = () => S && S.phase === 'play' && S.game === 'plane' && S.g, plnKey = g => g.seed + ':' + (g.rn || 0) + (g.ph === 'air' ? 'a' : ''), plnBoss = () => role === 'host';
  const plnLocal = G => { G = G || plnG(); return !!G && role === 'host' && G.ids.every(id => id === me.id || isBot(id)) && S.players.every(p => p.id === me.id || p.bot || isBot(p.id)); }; // 只有我和电脑：不用网络
  function plnSave(fn) { if (!plnLocal()) return save(fn); const next = JSON.parse(JSON.stringify(S)); if (fn(next) === false) return Promise.resolve(false); S = next; render(); return Promise.resolve(true); }
  const pln2 = v => Math.round(v * 100) / 100, plnAng = a => Math.atan2(Math.sin(a), Math.cos(a)), plnD = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const plnSeat = i => ({ x: PLN.CX[i % 4], z: PLN.RZ[Math.floor(i / 4)] }), plnTot = G => (G.T || PLN_T.m) + PLN.LAND;

  // ───── 天上有什么：照种子排好，每部手机都一样。t = 什么时候飞到飞机这里 ─────
  function plnSky(seed, T, hard) {
    const r = rng32(seed * 7 + 3), out = []; let t = 7, x = 0, y = 0; const rw = (r() * 2 - 1) * 13;
    while (t < T - 5) {
      const q = r(), n = out.length; x = clamp(x + (r() * 2 - 1) * 15, -16, 16); y = clamp(y + (r() * 2 - 1) * 7, -6, 6);
      if (q < 0.36) out.push({ k: 'storm', t, x, y, r: 5.5 + r() * 2 });
      else if (q < 0.58) out.push({ k: 'bird', t, x, y, r: 2.4, w: (r() * 2 - 1) * 7, p: r() * 6 });
      else if (q < 0.74) out.push({ k: 'bal', t, x, y, r: 3.4 });
      else if (q < 0.9) out.push({ k: 'rock', t, x, y: Math.min(5, y + 3), r: 4 });
      else { out.push({ k: 'storm', t, x: x - 9, y, r: 5.5 }); out.push({ k: 'storm', t: t + 0.1, x: x + 11, y: y + 2, r: 5.5 }); }
      if (r() < 0.62) out.push({ k: 'coin', t: t + 1.3, x: clamp(x + (r() < 0.5 ? -1 : 1) * (8 + r() * 5), -18, 18), y: clamp(y + (r() * 2 - 1) * 5, -7, 7), r: 3.4 });
      t += (n < 3 ? 5 : 3.9 + r() * 1.7) / hard;
    }
    out.forEach((o, i) => (o.i = i)); return { ob: out, rw };
  }
  const plnObX = (o, t) => o.x + (o.w ? Math.sin((t - o.t) * 0.9) * o.w : 0);
  const plnHits = (o, x, y, t, pad = 0) => o.k === 'rock' ? Math.abs(o.x - x) < o.r + 2.4 + pad && y < o.y + 2.2 + pad : Math.hypot(plnObX(o, t) - x, o.y - y) < o.r + (o.k === 'coin' ? 3 : 2.5) + pad;
  const plnGone = t => (t < 0 ? clamp((t + 3.2) / 3.2, 0, 1) : 1); // 起飞：离地多少（0 = 还在跑道上）
  const plnDown = (t, G) => clamp((t - (G.T || PLN_T.m)) / (PLN.LAND - 5), 0, 1); // 降落：多低了（1 = 碰地）

  // ───── 会撞到的东西：座位、隔板、笼子 ─────
  const PLN_BOX = (() => { const s = [], row = (a, b) => { for (const e of [-1, 1]) s.push(e < 0 ? [-PLN.HX - 0.2, a, -1.28, b] : [1.28, a, PLN.HX + 0.2, b]); }; row(-5.75, -2.3); row(2.6, 4.75); for (const e of [-1, 1]) s.push(e < 0 ? [-3.2, -6.75, -0.8, -6.55] : [0.8, -6.75, 3.2, -6.55]); s.push([-1.15, -8.5, -0.35, -7.75], [0.35, -8.5, 1.15, -7.75], [-1.6, -9.5, 1.6, -8.95]); s.push([-2.85, 7.4, -1.45, 8.9], [1.35, 7.5, 2.9, 8.9], [-3.1, 1.6, -2.2, 2.3]); return s; })();
  const plnHx = z => (z < -6.6 ? 2.15 : PLN.HX); // 机头比较窄
  function plnPush(o, R, b) { // 推出来；回传撞到哪一边（球会弹）
    let hit = 0; for (const q of PLN_BOX) { const cx = clamp(o.x, q[0], q[2]), cz = clamp(o.z, q[1], q[3]), dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue; let nx, nz, m; if (d > 1e-4) { nx = dx / d; nz = dz / d; m = R - d; } else { const L = [o.x - q[0], q[2] - o.x, o.z - q[1], q[3] - o.z], i = L.indexOf(Math.min(...L)); nx = i === 0 ? -1 : i === 1 ? 1 : 0; nz = i === 2 ? -1 : i === 3 ? 1 : 0; m = L[i] + R; } o.x += nx * m; o.z += nz * m; const v = o.vx * nx + o.vz * nz; if (v < 0) { o.vx -= nx * v * (1 + b); o.vz -= nz * v * (1 + b); hit = Math.max(hit, -v); } }
    return hit;
  }
  function plnWall(o, R, b, w) { // 机舱的墙；门开着就会出去。回传 1 / 2 = 从左 / 右的门飞出去了
    const hx = plnHx(o.z) - R; if (Math.abs(o.x) > hx) { const s = o.x < 0 ? 0 : 1; if (w.d[s][0] && Math.abs(o.z - PLN.DZ) < PLN.DW) { if (Math.abs(o.x) > PLN.HX + 0.35) return s + 1; } else { o.x = clamp(o.x, -hx, hx); if (o.vx * (s ? 1 : -1) > 0) o.vx *= -b; } }
    if (o.z < PLN.Z0 + R) { o.z = PLN.Z0 + R; if (o.vz < 0) o.vz *= -b; } if (o.z > PLN.Z1 - R) { o.z = PLN.Z1 - R; if (o.vz > 0) o.vz *= -b; } return 0;
  }
  function plnWind(w, o, k) { // 门开着：往门那边吸
    let ax = 0, az = 0; for (let s = 0; s < 2; s++) { if (!w.d[s][0]) continue; const dx = (s ? PLN.HX + 0.6 : -PLN.HX - 0.6) - o.x, dz = PLN.DZ - o.z, d = Math.hypot(dx, dz); if (d > 5) continue; const f = k * (1 - d / 5); ax += dx / d * f; az += dz / d * f; } return [ax, az];
  }

  // ───── 世界（房主算，全部人都有一份）─────
  function plnWorld(G) {
    const r = rng32(G.seed), cg = G.cg || [], air = G.air, w = { t: -PLN.INTRO, hp: 100, m: 0, P: { x: 0, y: 0, r: 0, p: 0 }, pi: G.pl || '', ps: 0, jt: [0, 0], ob: [], pa: [], it: [], f: [], e: [[0, 0], [0, 0]], d: [[0, 0], [0, 0]], hd: {}, fk: null, fq: 0, tie: null, nx: 5, nf: 1, q: {}, sx: air ? JSON.parse(JSON.stringify(air.sx || {})) : {}, lost: 0, dn: 0, pd: [], bd: [], be: [0, ''] }; if (air) { w.m = air.m || 0; air.on.filter(o => o[2]).forEach((o, i) => w.bd.push([Math.round((G.T || PLN_T.m) * (0.2 + 0.17 * i)), o[2]])); } // 放错的坏人：路上会出事
    const seats = Array.from({ length: 20 }, (_, i) => i).map(i => [r(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]); for (let i = 0, n = air ? Math.min(14, air.on.length) : 8; i < n; i++) { const s = plnSeat(seats[i]); w.pa.push({ st: 0, s: seats[i], x: s.x, z: s.z, a: Math.PI, vx: 0, vz: 0, g: air ? air.on[i][0] : i, f: air ? air.on[i][1] : PLN.SEAT, tp: 0, wa: 0, rs: 0, tq: 0, wt: 12 + r() * 70 }); }
    const add = (k, x, z) => w.it.push({ k, st: 0, x, z, y: 0, a: r() * 6, vx: 0, vz: 0, vy: 0, by: '' }); add('ext', 2.6, 2.15); add('ext', -2.6, -1.95); add('mop', 1.05, 7.9); for (let i = 0; i < 4; i++) add('bag', (r() * 2 - 1) * 0.8, [-3.6, -0.4, 1.4, 6.4][i] + r() * 0.5);
    if (cg.includes('ball')) for (let i = 0; i < 4; i++) add('ball', (r() * 2 - 1) * 0.7, 5.6 + i * 0.5); const pen = (k, n) => { for (let i = 0; i < n; i++) { add(k, PLN.CAGE.x + (r() - 0.5) * 0.8, PLN.CAGE.z + (r() - 0.5) * 0.7); w.it[w.it.length - 1].st = 2; } }; if (cg.includes('hen')) pen('hen', 4); if (cg.includes('crab')) pen('crab', 2);
    return w;
  }
  const plnLoose = o => o.st === 0, plnLive = k => k === 'hen' || k === 'crab', plnDang = G => (G.cg || []).reduce((a, k) => a + PLN_CG[k].d, 0);
  function plnStat(w, id, k, n = 1) { if (!id) return; const s = (w.sx[id] = w.sx[id] || {}); s[k] = (s[k] || 0) + n; }
  const PLN_GOOD = { fi: 2, en: 2, dr: 2, an: 1, ps: 1, nb: 5, co: 0.5, tp: 1, sv: 1, mp: 1, st: 1, bx: 1, ct: 3, wk: 1 }, PLN_BAD = { ht: 2, fa: 1, wr: 3, mi: 3, rj: 2 };
  const plnFare = w => w.pa.reduce((a, o) => a + (o.st !== 3 ? o.f || PLN.SEAT : 0), 0), plnCgM = G => (G.cg || []).reduce((a, k) => a + PLN_CG[k].m * (G.air && G.air.bx ? G.air.bx[k] || 0 : 1), 0); // 车票；货（只算真的搬上飞机的）
  const plnScore = (s, W) => Object.keys(W).reduce((a, k) => a + ((s || {})[k] || 0) * W[k], 0);

  // ───── 起停 ─────
  function plnLevel(G) { // 新的一趟
    const h = pln, lk = plnKey(G); h.lvKey = lk; h.G = G; h.sky = plnSky(G.seed, G.T || PLN_T.m, (PLN_LV[G.lv] || PLN_LV.mid).h); h.w = plnWorld(G); h.p = {}; h.br = {}; h.say = {}; h.fx = []; h.msg = null; h.endT = 0; h.sent = 0; h.q = 0; h.hbl = []; h.u = null; h.dw = null; h.shake = 0; h.cam = null; h.inG = G.ids.includes(me.id); h.my = []; h.jSeen = 0; h.cdH = 0; h.yaw = -Math.PI / 2; h.pit = -0.06; h.a = null; h.hit = 0;
    G.ids.forEach((id, i) => { const p = (h.p[id] = { id, x: (i % 2 ? 1 : -1) * 0.5, z: -0.9 + Math.floor(i / 2) * 1.1, y: 0, vy: 0, a: 0, vx: 0, vz: 0, mv: 0, st: 0, o: 0, ux: 0, uz: 0, u: null, seen: performance.now(), q: 0 }); if (id === G.pl) { p.x = PLN.PS.x; p.z = PLN.PS.z; p.a = Math.PI; } });
    h.me = h.p[me.id] || { x: 0, z: 1, y: 0, a: 0, vx: 0, vz: 0, st: 0, o: 0, mv: 0 }; h.F = { x: 0, y: 0, vx: 0, vy: 0, r: 0, p: 0 }; const o = G.ph === 'fly' && rel.get('plane:' + lk); if (o && o.w && o.w.pa) { if (o.w.t > h.w.t) h.w = o.w; if (h.inG) { h.me.x = o.me[0]; h.me.z = o.me[1]; } if (h.w.pi === me.id) Object.assign(h.F, h.w.P); } h.dw = plnShot(h.w); if (G.ph === 'air') plaLevel(h, G);
    if (pln.r3 && typeof pln3Level === 'function') pln3Level();
  }
  function plnStop() { const h = pln; if (!h) return; cancelAnimationFrame(h.raf); for (const [k, f] of h.ls || []) window.removeEventListener(k, f); if (typeof pln3Free === 'function') pln3Free(); pln = null; }
  function plnSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (pln && pln.key === key) return pln; plnStop();
    const h = (pln = { key, canvas: document.createElement('canvas'), keys: {}, joy: null, last: performance.now(), local: plnLocal(g), r3: null, mk3: null, no3d: 0, auto: 0 }); h.canvas.className = 'pln2d'; plnLevel(g);
    const kd = e => { const k = (e.key || '').toLowerCase(); if (/^(input|textarea)$/i.test((e.target && e.target.tagName) || '')) return; h.keys[k] = 1; if (/^arrow| /.test(k) && e.preventDefault) e.preventDefault(); if (e.repeat) return; if (k === ' ' || k === 'e') plnPress(1); if (k === 'q') plnDrop(); if (k >= '1' && k <= '5') { const b = document.querySelectorAll('[data-plnsay]')[+k - 1]; if (b && b.onclick) b.onclick(); } }, ku = e => { const k = (e.key || '').toLowerCase(); delete h.keys[k]; if (k === ' ' || k === 'e') plnPress(0); };
    const pm = e => { if (h.lkPid !== e.pointerId) return; const x = e.clientX, y = e.clientY; if (h.lx != null) plnLook(h, x - h.lx, y - h.ly); h.lx = x; h.ly = y; }, pu = e => { if (h.lkPid === e.pointerId) { h.lkPid = null; h.lx = null; } if (h.joyPid === e.pointerId) { h.joyPid = null; h.joy = null; const j = $('#plnJoy'), b = $('#plnKnob'); if (j) j.classList.remove('on'); if (b) b.style.transform = ''; } if (h.actPid === e.pointerId) { h.actPid = null; plnPress(0); } }, bl = () => { h.keys = {}; h.joy = null; plnPress(0); };
    h.ls = [['keydown', kd], ['keyup', ku], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['blur', bl]]; for (const [k, f] of h.ls) window.addEventListener(k, f);
    const loop = () => { if (!pln || pln.key !== key) return; plnFrame(); if (pln) pln.raf = requestAnimationFrame(loop); }; h.raf = requestAnimationFrame(loop);
    if (!window.__plnNo3d && typeof pln3Init === 'function') cmLoad3().then(ok => { if (pln && pln.key === key) { if (ok) pln3Init(); else pln.no3d = 1; } }); else h.no3d = 1;
    return h;
  }
  const plnMine = (h, id) => h.local || id === me.id || (role === 'host' && (isBot(id) || (!online.has(id) && performance.now() - h.p[id].seen > 4000))); // 这个人是不是我这部手机在算（掉线的人：房主用电脑帮他走）
  const plnAuto = (h, id) => id !== me.id ? plnMine(h, id) : !!h.auto; // 电脑在帮他玩

  // ───── 可以做什么：站的位置 + 手上拿着什么 → 一个动作 ─────
  function plnAim(h, id) { // 回传 {k 动作, i 哪一个, hold 要按住, x, z, n 按钮写什么}
    const w = h.w, p = h.p[id]; if (!p || p.st > 0 || p.o > 0 || w.pi === id || (w.tie && w.tie[0] === id)) return null; const hd = w.hd[id], it = hd && hd[0] === 'it' ? w.it[hd[1]] : null, L = [], vw = p.fp && id === me.id, da = (x, z) => (vw ? Math.abs(plnAng(Math.atan2(z - p.z, x - p.x) - h.yaw)) : 0), put = (k, i, x, z, r, pr, hold, n) => { const d = plnD(p, x, z); if (d >= r) return; const a = da(x, z); if (a > 1 && d > 0.65) return; L.push({ k, i, x, z, hold, n, s: d - pr + a * 2.2 }); }; // 第一人称：要看着它才做得到
    if (it && it.k === 'ext') w.f.forEach(f => put('fire', f[0], f[1], f[2], 2.5, 6, 1, '喷'));
    for (let s = 0; s < 2; s++) { if (w.d[s][0]) put('door', s, s ? 2.75 : -2.75, PLN.DZ, 1.75, 5, 1, '关门'); if (w.e[s][0] && !(hd && !it)) put('eng', s, s ? 2.7 : -2.7, PLN.EZ, 1.6, 4, 1, '修'); }
    if (it && plnLive(it.k)) put('cage', 0, PLN.CAGE.x, PLN.CAGE.z, 1.75, 6, 0, '关笼子');
    if (hd && hd[0] === 'pa') { let b = null, bd = 9; for (let i = 0; i < 20; i++) { if (w.pa.some(q => q.st === 0 && q.s === i)) continue; const s = plnSeat(i), d = Math.abs(s.z - p.z) + Math.abs(s.x - p.x) * 0.3 + da(s.x, s.z) * 0.8; if (d < bd) { bd = d; b = i; } } if (b != null && bd < 2.4 && Math.abs(plnSeat(b).z - p.z) < 1.7 && Math.abs(p.x) < 1.6) { const s = plnSeat(b); L.push({ k: 'sit', i: b, x: s.x, z: s.z, hold: 0, n: '坐好', s: -6 }); } }
    if (it && it.k === 'mop') w.pd.forEach(q => put('mop', q[0], q[1], q[2], 1.6, 5, 1, '拖干')); if (hd && hd[0] === 'cup') w.pa.forEach((o, i) => { if (o.st === 0 && o.wa) put('serve', i, o.x, o.z, 2, 5, 0, '给饮料'); });
    if (!hd) {
      w.pa.forEach((o, i) => { if (o.st === 0 && o.rs > 0) put('tape', i, o.x, o.z, 2, 3.4, 1, '贴胶带'); }); put('cup', 0, PLN.CART.x, PLN.CART.z, 1.5, w.pa.some(o => o.st === 0 && o.wa) ? 1.4 : 0.1, 0, '拿饮料');
      w.it.forEach((o, i) => { if (o.st !== 0) return; if (o.k === 'ext') put('get', i, o.x, o.z, 1.15, w.f.length ? 3 : 0.4, 0, '拿灭火器'); else if (o.k === 'mop') put('get', i, o.x, o.z, 1.2, w.pd.length ? 2 : 0.2, 0, '拿拖把'); else if (plnLive(o.k)) put('get', i, o.x, o.z, 1.3, 2.4, 0, '抓'); });
      w.pa.forEach((o, i) => { if (o.st === 1) put('lift', i, o.x, o.z, 1.2, 2.2, 0, '抱回去'); }); if (!w.pi || isBot(w.pi) || !isOn(w.pi)) put('fly', 0, PLN.PS.x, PLN.PS.z, 1.5, 3, 0, '开飞机'); w.f.forEach(f => put('stomp', f[0], f[1], f[2], 1.15, 1.6, 1, '踩火'));
    }
    if (w.fk && id !== w.fk.w && !(hd && hd[0] === 'pa')) { const q = h.p[w.fk.w]; put('nab', 1, w.fk.x, w.fk.z, 1.25, 1.2, 1, '抓假的'); if (q && !(q.o > 0)) put('nab', 0, q.x, q.z, 1.25, 1.2, 1, '抓假的'); }
    let b = null; for (const q of L) if (!b || q.s < b.s) b = q; if (!b && it && it.k === 'ext') b = { k: 'jet', i: 0, x: p.x + Math.cos(p.a) * 0.8, z: p.z + Math.sin(p.a) * 0.8, hold: 1, n: '喷' }; return b; // 没有火也可以喷：会把自己往后推
  }
  function plnLook(h, dx, dy) { h.yaw = plnAng(h.yaw + dx * 0.0056); h.pit = clamp(h.pit - dy * 0.0048, -1.15, 1.1); h.lkT = performance.now(); } // 手往右滑 = 看右边
  const plnFp = h => !!h.r3 && h.inG && !h.covC; // 第一人称（平面画面还是从上面看）
  function plnPress(on) { // 主按钮：按下 / 放开
    const h = pln, G = plnG(); if (!h || !G || !h.inG) return; if (!on) { h.press = 0; h.u = null; return; } if (G.ph === 'air') { h.press = 1; plaPress(h, G); return; } if (G.ph !== 'fly' || h.w.t < 0) return; h.press = 1; const a = plnAim(h, me.id); if (!a) { sfx.tap(); return; } if (a.hold) { h.u = [a.k, a.i]; return; } sfx.tap(); fx.vib(15); h.hit = 0.28; plnSend1(a.k, a.i);
  }
  function plnDrop() { const h = pln, G = plnG(); if (!h || !G || !h.inG) return; if (G.ph === 'air') { plaDrop(h, G); return; } if (G.ph !== 'fly') return; if (h.w.pi === me.id) { plnSend1('leave', 0); return; } if (h.w.hd[me.id]) { sfx.tap(); plnSend1('drop', 0); } }
  function plnSend1(k, i) { const h = pln; h.q++; h.g1 = [h.q, k, i]; if (role === 'host') (h.a ? plaDo : plnDo)(h, me.id, h.q, k, i); plnNow(); }
  function plnShout(s) { const h = pln, G = plnG(); if (!h || !G || !h.inG || h.sayT > performance.now()) return; h.sayT = performance.now() + 700; plnSay(me.id, s); if (!h.local) bcast({ t: 'plq', id: me.id, lk: h.lvKey, s }); }
  function plnSay(id, s) { const h = pln; h.say[id] = { s, until: performance.now() + 1900 }; }
  function plnMsg(t, ms, k) { const h = pln; if (h) h.msg = { h: t, until: performance.now() + (ms || 1900), k: k || '' }; }

  // ───── 房主：做一个动作 ─────
  function plnDo(h, id, q, k, i) { // 拿、放、坐下、开飞机：一次的
    const w = h.w, p = h.p[id]; if (!p || q <= (w.q[id] || 0)) return; w.q[id] = q; if (k !== 'leave' && k !== 'drop' && (p.o > 0 || (w.tie && w.tie[0] === id))) return; const hd = w.hd[id], near = (x, z, r) => plnD(p, x, z) < r + 1;
    if (k === 'get') { const o = w.it[i]; if (!hd && o && o.st === 0 && w.pi !== id && near(o.x, o.z, 1.3)) { o.st = 1; o.by = id; o.y = 0; w.hd[id] = ['it', i]; } }
    else if (k === 'lift') { const o = w.pa[i]; if (!hd && o && o.st === 1 && w.pi !== id && near(o.x, o.z, 1.2)) { o.st = 2; o.by = id; w.hd[id] = ['pa', i]; } }
    else if (k === 'cage') { const o = hd && hd[0] === 'it' && w.it[hd[1]]; if (o && plnLive(o.k) && near(PLN.CAGE.x, PLN.CAGE.z, 1.75)) { o.st = 2; o.by = ''; o.x = PLN.CAGE.x + (Math.random() - 0.5) * 0.7; o.z = PLN.CAGE.z + (Math.random() - 0.5) * 0.6; o.y = 0; delete w.hd[id]; plnStat(w, id, 'an'); } }
    else if (k === 'sit') { const o = hd && hd[0] === 'pa' && w.pa[hd[1]], s = plnSeat(i); if (o && i >= 0 && i < 20 && !w.pa.some(q2 => q2.st === 0 && q2.s === i) && near(s.x, s.z, 2.4)) { Object.assign(o, { st: 0, s: i, x: s.x, z: s.z, vx: 0, vz: 0, by: '' }); delete w.hd[id]; plnStat(w, id, 'ps'); } }
    else if (k === 'cup') { if (!hd && w.pi !== id && near(PLN.CART.x, PLN.CART.z, 1.5)) w.hd[id] = ['cup', 0]; } else if (k === 'serve') { const o = w.pa[i]; if (hd && hd[0] === 'cup' && o && o.st === 0 && o.wa && near(o.x, o.z, 2)) { delete w.hd[id]; o.wa = 0; o.wt = 60 + Math.random() * 60; w.m += PLN.CUP; plnStat(w, id, 'sv'); } }
    else if (k === 'drop') plnLet(h, id, 0);
    else if (k === 'fly') { if ((!w.pi || ((isBot(w.pi) || !isOn(w.pi)) && !isBot(id))) && w.pi !== id && near(PLN.PS.x, PLN.PS.z, 1.5)) { plnLet(h, id, 0); plnUnseat(h); w.pi = id; w.ps = w.t; if (plnMine(h, id)) { p.x = PLN.PS.x; p.z = PLN.PS.z; } } }
    else if (k === 'leave') { if (w.pi === id) plnUnseat(h); }
  }
  function plnUnseat(h) { const w = h.w, p = h.p[w.pi]; if (p && plnMine(h, w.pi)) { p.x = 0; p.z = -7.2; p.vx = p.vz = 0; } w.pi = ''; w.ps = w.t; }
  function plnLet(h, id, kick) { // 放手
    const w = h.w, hd = w.hd[id], p = h.p[id]; if (!hd) return; delete w.hd[id]; if (hd[0] === 'cup') { if (kick) plnWet(h, p.x, p.z); return; } const o = hd[0] === 'it' ? w.it[hd[1]] : w.pa[hd[1]]; if (!o || o.by !== id) return; o.by = ''; o.st = hd[0] === 'it' ? 0 : 1; o.x = clamp(p.x + Math.cos(p.a) * 0.45, -2.6, 2.6); o.z = clamp(p.z + Math.sin(p.a) * 0.45, PLN.Z0 + 0.4, PLN.Z1 - 0.4); o.vx = kick * (Math.random() - 0.5) * 5; o.vz = kick * (Math.random() - 0.5) * 5; o.y = hd[0] === 'it' ? 0.5 : 0; o.vy = 0;
  }
  function plnJolt(h, k) { const w = h.w; w.jt = [w.jt[0] + 1, k]; for (const o of w.it) if (o.st === 0) { o.vy = 2.6 * k + Math.random(); o.vx += (Math.random() - 0.5) * 6 * k; o.vz += (Math.random() - 0.5) * 6 * k; } }
  function plnWet(h, x, z) { const w = h.w; if (w.pd.length < 4 && w.pd.every(q => Math.hypot(q[1] - x, q[2] - z) > 1)) w.pd.push([w.nf++, pln2(clamp(x, -0.8, 0.8)), pln2(clamp(z, -6, 7.4)), 1]); } // 地上湿了：跑过去会滑倒
  const PLN_SPOT = [[0, -5.6], [0.4, -4.4], [-0.4, -3], [0, -1.4], [-1.9, -1.4], [1.9, 1.4], [0.3, 1.2], [0, 2.9], [-0.4, 4.2], [1.4, 5.6], [-0.8, 6.6], [0.6, 7.6]];
  function plnFire(h, x, z) { const w = h.w; if (w.f.length >= 6) return 0; if (x == null) { const L = PLN_SPOT.filter(q => w.f.every(f => Math.hypot(f[1] - q[0], f[2] - q[1]) > 1.4)), q = L[Math.floor(Math.random() * L.length)]; if (!q) return 0; x = q[0]; z = q[1]; } w.f.push([w.nf++, pln2(x), pln2(z), 0.45, 0]); return 1; }
  function plnStand(h) { const w = h.w, L = w.pa.filter(o => o.st === 0 && !o.tp); if (!L.length) return 0; const o = L[Math.floor(Math.random() * L.length)]; plnUp(o); return 1; }
  function plnFuss(h, s) { const L = h.w.pa.filter(o => o.st === 0 && !o.tp && !(o.rs > 0)); if (!L.length) return 0; const o = L[Math.floor(Math.random() * L.length)]; o.rs = s; o.tq = 0; return 1; } // 坐不住了：几秒里面贴胶带，不然就站起来乱跑
  function plnUp(o) { o.rs = 0; o.wa = 0; o.tq = 0; o.pw = 0; o.st = 1; o.x = Math.sign(o.x) * 0.95; o.s = -1; o.tw = 0; return 1; }
  function plnFree(h, k) { const L = h.w.it.filter(o => o.st === 2 && (!k || o.k === k)); if (!L.length) return 0; const n = L[0].k === 'hen' ? 2 : 1; for (const o of L.slice(0, n)) { o.st = 0; o.x = -1.1 + Math.random() * 0.5; o.z = 7.3 + Math.random() * 0.5; o.vz = -3; o.vx = 2; o.vy = 3; } return 1; }
  function plnEvent(h) { // 又有东西坏了
    const w = h.w, G = h.G, cg = G.cg || [], L = [['fire', 3], ['eng', w.e[0][0] || w.e[1][0] ? 0 : 2.4], ['door', w.d[0][0] || w.d[1][0] || w.t < 14 ? 0 : 1.8], ['walk', cg.includes('kid') ? 5 : 2]]; if (cg.includes('hen')) L.push(['hen', 2.6]); if (cg.includes('crab')) L.push(['crab', 2.2]); if (cg.includes('boom')) L.push(['boom', 2.6]);
    let q = Math.random() * L.reduce((a, b) => a + b[1], 0), k = 'fire'; for (const e of L) { q -= e[1]; if (q <= 0) { k = e[0]; break; } } let ok = 0;
    if (k === 'fire') ok = plnFire(h); else if (k === 'eng') { const s = Math.random() < 0.5 ? 0 : 1; if (!w.e[s][0]) { w.e[s] = [1, 0]; ok = 1; } } else if (k === 'door') { const s = Math.random() < 0.5 ? 0 : 1; if (!w.d[s][0]) { w.d[s] = [1, 0]; ok = 1; } } else if (k === 'walk') { ok = plnFuss(h, 8); if (cg.includes('kid')) plnFuss(h, 6); } else if (k === 'boom') { ok = plnFire(h, 1.1 + Math.random() * 0.3, 6.9); w.bm = (w.bm || 0) + 1; plnJolt(h, 0.8); } else ok = plnFree(h, k); if (!ok) plnFire(h);
  }
  const plnOpen = w => w.f.length + w.e[0][0] + w.e[1][0] + w.d[0][0] * 1.5 + w.d[1][0] * 1.5 + (w.pa.filter(o => o.st === 1 || (o.st === 0 && o.rs > 0)).length + w.pd.length * 0.5 + w.it.filter(o => plnLive(o.k) && o.st === 0).length) * 0.4;

  function plnHost(h, G, dt) { // 房主：世界走一步
    const w = h.w, T = G.T || PLN_T.m, K = (PLN_LV[G.lv] || PLN_LV.mid), n = G.ids.length, t = w.t, up = t > 0 && t < T + PLN.LAND - 6; if (w.dn) return;
    // 机长不见了（掉线、关掉）：座位空出来
    if (w.pi && (!h.p[w.pi] || !G.ids.includes(w.pi))) w.pi = ''; w.nob = w.pi ? 0 : (w.nob || 0) + dt;
    const F = w.P; if (!w.pi || plnMine(h, w.pi)) plnFly(h, G, dt, w.pi ? (w.pi === me.id && !h.auto ? 1 : 2) : 0); // 没有人开 = 自己乱飞
    if (!w.pi || plnMine(h, w.pi)) for (const o of h.sky.ob) if (Math.abs(o.t - t) < 0.22 && !w.ob.includes(o.i) && plnHits(o, F.x, F.y, t)) plnHit(h, o);
    // 出事
    if (up) { w.nx -= dt; const cap = 1.2 + (n - 1) * 0.62; if (w.nx <= 0) { if (plnOpen(w) < cap) { plnEvent(h); w.nx = Math.max(3.2, 11.5 - n * 0.95 - plnDang(G) * 0.55) * (n < 2 ? 2.1 : n < 3 ? 1.2 : 1) / K.k * (0.75 + Math.random() * 0.5); } else w.nx = 1.2; } }
    // 火
    for (const f of w.f) { f[3] = Math.min(1, f[3] + dt * 0.035); f[4] += dt; if (f[4] > 16 && f[3] > 0.9) { f[4] = 4; plnFire(h, clamp(f[1] + (Math.random() - 0.5) * 2.4, -1, 1), clamp(f[2] + (Math.random() - 0.5) * 3.4, -6, 8)); } }
    if (up) { for (let i = 0; i < w.bd.length; i++) if (t > w.bd[i][0]) { const k = w.bd.splice(i--, 1)[0][1]; w.be = [w.be[0] + 1, k]; if (k === 'bomb') { plnFire(h); plnFire(h); w.hp -= 7; plnJolt(h, 1.2); } else if (k === 'snake') { plnStand(h); plnStand(h); plnStand(h); } else { const s = Math.random() < 0.5 ? 0 : 1; if (k === 'knife') w.e[s] = [1, 0]; else w.d[s] = [1, 0]; plnStand(h); } }
      let want = w.pa.filter(o => o.st === 0 && o.wa).length; for (const o of w.pa) { if (o.st !== 0) continue; o.wt -= dt * (n < 2 ? 0.5 : 1); if (o.rs > 0) { o.rs -= dt; if (o.rs <= 0) plnUp(o); } else if (o.wt <= 0) { if (o.wa) { o.wa = 0; o.wt = 70; if (!o.tp) o.rs = 7; } else if (want < 2 && t < T - 20) { o.wa = 1; o.wt = 30; want++; } else o.wt = 6; } } }
    // 按住的动作
    const eng = [0, 0], nab = {}, door = [0, 0]; for (const id of G.ids) { const p = h.p[id]; if (!p || !p.u || p.st > 0 || p.o > 0 || w.pi === id || (w.tie && w.tie[0] === id)) continue; const [k, i] = p.u, sp = plnAuto(h, id) ? 0.8 : 1, hd = w.hd[id], ex = hd && hd[0] === 'it' && w.it[hd[1]].k === 'ext', nr = (x, z, r) => plnD(p, x, z) < r + 0.7;
      if (k === 'fire' || k === 'stomp') { const f = w.f.find(q => q[0] === i); if (f && nr(f[1], f[2], ex ? 2.5 : 1.15) && (k === 'stomp' || ex)) { f[3] -= dt * sp / PLN.HOLD[k]; f[4] = 0; if (f[3] <= 0) { w.f = w.f.filter(q => q !== f); plnStat(w, id, 'fi'); w.m += 10; } } }
      else if (k === 'tape') { const o = w.pa[i]; if (o && o.st === 0 && o.rs > 0 && !hd && nr(o.x, o.z, 2)) { o.rs = Math.max(o.rs, 0.5); o.tq = (o.tq || 0) + dt * sp / PLN.HOLD.tape; if (o.tq >= 1) { o.rs = 0; o.tp = 1; o.tq = 0; plnStat(w, id, 'tp'); w.m += 10; } } } else if (k === 'mop') { const q = w.pd.find(q => q[0] === i); if (q && hd && hd[0] === 'it' && w.it[hd[1]].k === 'mop' && nr(q[1], q[2], 1.6)) { q[3] -= dt * sp / PLN.HOLD.mop; if (q[3] <= 0) { w.pd = w.pd.filter(o => o !== q); plnStat(w, id, 'mp'); w.m += 10; } } }
      else if (k === 'door' && w.d[i] && w.d[i][0] && nr(i ? 2.75 : -2.75, PLN.DZ, 1.75)) { door[i] += sp; if (w.d[i][1] + dt * sp / PLN.HOLD.door >= 1) { w.d[i] = [0, 0]; plnStat(w, id, 'dr'); w.m += 10; } }
      else if (k === 'eng' && w.e[i] && w.e[i][0] && nr(i ? 2.7 : -2.7, PLN.EZ, 1.6)) { eng[i] += sp; (h.ew = h.ew || {})[id + i] = w.t; }
      else if (k === 'nab' && w.fk && id !== w.fk.w) { const q = i ? w.fk : h.p[w.fk.w]; if (q && nr(q.x, q.z, 1.25)) nab[id] = i; } }
    for (let s = 0; s < 2; s++) { const d = w.d[s], e = w.e[s]; if (d[0]) d[1] = clamp(d[1] + (door[s] ? dt * door[s] / PLN.HOLD.door : -dt * 0.8), 0, 1); if (e[0]) { e[1] += eng[s] ? dt * (eng[s] > 1.3 ? eng[s] * 1.55 : eng[s]) / PLN.HOLD.eng : -dt * 0.03; e[1] = Math.max(0, e[1]); if (e[1] >= 1) { w.e[s] = [0, 0]; w.m += 20; for (const id of G.ids) if (h.ew && w.t - (h.ew[id + s] || -9) < 2) plnStat(w, id, 'en'); } } }
    plnFake(h, G, dt, nab);
    // 机身
    if (up) { let c = 0; for (const f of w.f) c += 0.3 * f[3]; if (n < 2) c *= 0.5; c += (n < 2 ? 0.16 : 0.32) * (w.e[0][0] + w.e[1][0]) + 0.28 * (w.d[0][0] + w.d[1][0]); if (!w.pi && w.nob > 2) c += 0.5; w.hp -= c * K.k * dt; }
    // 乘客
    for (const o of w.pa) { if (o.st === 2) { const p = h.p[o.by]; if (!p) { o.st = 1; o.by = ''; } else { o.x = p.x; o.z = p.z; } continue; } if (o.st !== 1) continue; o.pw = (o.pw || 0) + dt; if (o.pw > 9 && !o.pp) { o.pp = 1; plnWet(h, o.x, o.z); } o.tw = (o.tw || 0) - dt; if (o.tw <= 0) { o.tw = 1.5 + Math.random() * 2.5; const q = PLN_SPOT[Math.floor(Math.random() * PLN_SPOT.length)]; o.tx = q[0] * 0.8; o.tz = q[1]; } const wy = plnWay(o, o.tx || 0, o.tz || 0), wd = plnWind(w, o, 5); o.vx += (wy[0] * 1.3 + F.r * 4.4 + wd[0] - o.vx) * Math.min(1, dt * 5); o.vz += (wy[1] * 1.3 + F.p * 4 + wd[1] - o.vz) * Math.min(1, dt * 5); o.x += o.vx * dt; o.z += o.vz * dt; if (Math.hypot(o.vx, o.vz) > 0.2) o.a = Math.atan2(o.vz, o.vx); plnPush(o, 0.28, 0); if (plnWall(o, 0.28, 0, w)) { o.st = 3; w.lost++; } }
    // 行李、球、动物、灭火器
    for (const o of w.it) { if (o.st === 1) { const p = h.p[o.by]; if (!p) { o.st = 0; o.by = ''; } else { o.x = p.x; o.z = p.z; o.a = p.a; } continue; } if (o.st === 3) { o.tw = (o.tw || 0) - dt; if (o.tw <= 0 && (o.k === 'ext' || o.k === 'mop')) Object.assign(o, { st: 0, x: 0.3, z: 8, y: 0, vx: 0, vz: 0, vy: 0 }); continue; } if (o.st === 2) continue;
      const ball = o.k === 'ball', lv = plnLive(o.k), wd = plnWind(w, o, 11), R = ball ? 0.24 : lv ? 0.24 : 0.3; if (lv) { // 会自己跑
          o.tw = (o.tw || 0) - dt; let nx = 0, nz = 0; if (o.k === 'hen') { let b = null, bd = 2; for (const id of G.ids) { const p = h.p[id]; if (p.o > 0 || w.pi === id) continue; const d = plnD(o, p.x, p.z); if (d < bd) { bd = d; b = p; } } if (b) { nx = (o.x - b.x) / bd * 2.5; nz = (o.z - b.z) / bd * 2.5; } } if (!nx && !nz) { if (o.tw <= 0) { o.tw = 0.8 + Math.random() * 1.6; const q = PLN_SPOT[Math.floor(Math.random() * PLN_SPOT.length)]; o.tx = q[0]; o.tz = q[1]; } const y = plnWay(o, o.tx || 0, o.tz || 0), sp = o.k === 'hen' ? 1.7 : 1.5; nx = y[0] * sp; nz = y[1] * sp; } const m = Math.min(1, dt * 6); o.vx += (nx + F.r * 5 + wd[0] * 0.5 - o.vx) * m; o.vz += (nz + F.p * 5 + wd[1] * 0.5 - o.vz) * m; if (Math.hypot(o.vx, o.vz) > 0.3) o.a = Math.atan2(o.vz, o.vx); }
      else { const gx = F.r * 13 + wd[0], gz = F.p * 13 + wd[1], mu = o.y > 0.02 ? 0 : ball ? 0.35 : 1.9, v = Math.hypot(o.vx, o.vz); if (v < 0.15 && Math.hypot(gx, gz) < mu) o.vx = o.vz = 0; else { o.vx += gx * dt; o.vz += gz * dt; const s = Math.hypot(o.vx, o.vz); if (s > 0) { const e = Math.max(0, s - mu * dt) / s * (1 - (ball ? 0.12 : 0.9) * dt); o.vx *= e; o.vz *= e; } const c = Math.hypot(o.vx, o.vz); if (c > 7.5) { o.vx *= 7.5 / c; o.vz *= 7.5 / c; } } }
      o.x += o.vx * dt; o.z += o.vz * dt; if (o.y > 0 || o.vy > 0) { o.vy -= 9 * dt; o.y += o.vy * dt; if (o.y <= 0) { o.y = 0; o.vy = o.vy < -2 ? -o.vy * 0.3 : 0; } } plnPush(o, R, ball ? 0.55 : 0.2); if (plnWall(o, R, ball ? 0.55 : 0.2, w)) { o.st = 3; o.tw = 7; if (lv) w.m -= 30; } }
    for (const id of G.ids) if (isBot(id) || plnAuto(h, id)) plnBrain(h, G, id, dt);
    for (const id in w.hd) if (!h.p[id] || h.p[id].o > 0 || (h.p[id].st > 0.3 && w.hd[id][0] === 'pa')) plnLet(h, id, 1);
    if (w.tie && w.t > w.tie[1]) w.tie = null;
    // 完了吗
    if (w.hp <= 0) { w.hp = 0; w.dn = 1; w.land = 'crash'; } else if (t >= T + PLN.LAND - 5 && !w.land) { const d = Math.abs(F.x - h.sky.rw); w.land = d < 2.6 ? 'good' : d < 6 ? 'rough' : 'sea'; if (w.land === 'good') { w.m += 150; plnStat(w, w.pi, 'co', 6); } else { w.hp = Math.max(1, w.hp - (w.land === 'rough' ? 12 : 28)); plnJolt(h, w.land === 'rough' ? 0.8 : 1.3); } } else if (t >= T + PLN.LAND) w.dn = 1;
  }
  const PLN_DM = { storm: 7, bird: 4, bal: 8, rock: 14 };
  function plnHit(h, o) { const w = h.w; w.ob.push(o.i); if (o.k === 'coin') { w.m += 40; plnStat(w, w.pi, 'co'); return; } w.hp -= PLN_DM[o.k] * (PLN_LV[h.G.lv] || PLN_LV.mid).h; plnStat(w, w.pi, 'ht'); plnJolt(h, o.k === 'rock' ? 1.4 : o.k === 'bird' ? 0.6 : 1); if (o.k === 'storm') { if (Math.random() < 0.6) plnFire(h); } else if (o.k === 'bird') { const s = Math.random() < 0.5 ? 0 : 1; if (!w.e[s][0]) w.e[s] = [1, 0]; } else if (o.k === 'rock') { const s = o.x < w.P.x ? 0 : 1; if (!w.d[s][0]) w.d[s] = [1, 0]; } else plnStand(h); }

  // ───── 开飞机：k 1 = 我按摇杆，2 = 电脑，0 = 没有人 ─────
  function plnFly(h, G, dt, k) {
    const w = h.w, F = h.F, t = w.t, T = G.T || PLN_T.m; if (k !== 1) Object.assign(F, { x: w.P.x, y: w.P.y, r: w.P.r, p: w.P.p }); let jx = 0, jy = 0;
    if (k === 1) { jx = h.in ? h.in.x : 0; jy = h.in ? -h.in.z : 0; } else if (k === 2) { const c = plnCap(h, t, T); jx = c[0]; jy = c[1]; } else { jx = Math.sin(t * 0.7) * 0.8; jy = -0.35 + Math.sin(t * 1.1) * 0.4; }
    let vx = jx * 15, vy = jy * 8; if (t < 0) { vx *= 0.15; vy = 0; } const dn = plnDown(t, G); if (dn > 0) vy = -F.y * 1.6; if (dn >= 1) vx *= 0.1; else vx += (w.e[1][0] - w.e[0][0]) * 3.4; if (dn > 0 && dn < 1) vx += Math.sin(t * 0.8) * 2;
    const m = Math.min(1, dt * 3.2); F.vx = (F.vx || 0) + (vx - (F.vx || 0)) * m; F.vy = (F.vy || 0) + (vy - (F.vy || 0)) * m; F.x += F.vx * dt; F.y += F.vy * dt; if (Math.abs(F.x) > PLN.FX) { F.x = clamp(F.x, -PLN.FX, PLN.FX); F.vx = 0; } if (Math.abs(F.y) > PLN.FY) { F.y = clamp(F.y, -PLN.FY, PLN.FY); F.vy = 0; }
    F.r += (clamp(F.vx / 15, -1.1, 1.1) * PLN.ROLL - F.r) * Math.min(1, dt * 5); F.p += (clamp(F.vy / 8, -1, 1) * PLN.PIT + (t < 0 && t > -3 ? 0.17 : 0) + (dn > 0 && dn < 1 ? -0.05 : 0) - F.p) * Math.min(1, dt * 4); w.P = { x: F.x, y: F.y, r: F.r, p: F.p };
  }
  function plnCap(h, t, T) { // 电脑机长：看前面 3 秒有什么，挑一个不会撞的地方；不是每次都躲得过
    const w = h.w, F = h.F, c = (h.cap = h.cap || { x: 0, y: 0, n: -9 }); if (t < 0) return [0, 0]; if (t > T) return [clamp((h.sky.rw + Math.sin(t) * 1.4 - F.x) / 4, -0.8, 0.8), 0];
    if (t > c.n) { c.n = t + 0.45; if (Math.random() < 0.3) c.n = t + 1.7; const L = h.sky.ob.filter(o => o.t > t - 0.1 && o.t < t + 2.1 && !w.ob.includes(o.i)); let b = 1e9; for (let x = -16; x <= 16; x += 4) for (const y of [-5, 0, 6]) { let s = Math.hypot(x - F.x, (y - F.y) * 1.4) * 0.12; for (const o of L) { const hit = plnHits(o, x, y, o.t, 0.5); if (o.k === 'coin') { if (hit) s -= 1.2; } else if (hit) s += 9 - (o.t - t); } if (s < b) { b = s; c.x = x + (Math.random() - 0.5) * 3; c.y = y; } } }
    return [clamp((c.x - F.x) / 5, -0.85, 0.85), clamp((c.y - F.y) / 4, -0.8, 0.8)];
  }

  // ───── 假队友 ─────
  function plnFake(h, G, dt, nab) {
    const w = h.w, T = G.T || PLN_T.m, t = w.t; let k = w.fk;
    if (!k) { if (w.fq || G.nofk || t < T * 0.42 || t > T - 40 || G.ids.length < 3) return; const L = G.ids.filter(id => id !== w.pi && !(h.p[id].o > 0) && (isBot(id) || isOn(id))), hu = L.filter(id => !isBot(id)), all = G.ids.filter(id => !isBot(id)).length, C = all > 1 && hu.length ? hu : L.filter(isBot); if (!C.length) return; w.fq = 1; w.fk = { w: C[Math.floor(Math.random() * C.length)], x: 0.4, z: 8.2, a: -1.57, vx: 0, vz: 0, mv: 0, t0: t, sb: t + 7, p: 0, h: 0 }; return; }
    const q = h.p[k.w]; if (!q || !G.ids.includes(k.w)) { w.fk = null; return; } if (t - k.t0 > 55 || t > T - 3) { w.fk = null; w.fe = 2; w.m -= 120; return; } // 没有人抓到：偷钱跑了
    // 抓他
    let real = 0, fake = 0; for (const id in nab) nab[id] ? fake++ : real++; k.p = fake ? k.p + dt / PLN.HOLD.nab : Math.max(0, k.p - dt * 2); k.r = real ? (k.r || 0) + dt / PLN.HOLD.nab : Math.max(0, (k.r || 0) - dt * 2);
    if (k.p >= 1) { for (const id in nab) if (nab[id]) plnStat(w, id, 'nb'); w.m += 200; w.fe = 1; w.fk = null; return; } if (k.r >= 1) { for (const id in nab) if (!nab[id]) plnStat(w, id, 'wr'); k.r = 0; w.m -= 60; w.tie = [k.w, t + 3.5]; w.wr = (w.wr || 0) + 1; }
    // 装作在帮忙，没人看就捣乱
    k.tw = (k.tw || 0) - dt; if (k.tw <= 0) { k.tw = 2 + Math.random() * 3; const L = [...w.f.map(f => [f[1], f[2]]), ...(w.e[0][0] ? [[-2.3, PLN.EZ]] : []), ...(w.e[1][0] ? [[2.3, PLN.EZ]] : []), ...PLN_SPOT.slice(2, 9)]; [k.tx, k.tz] = L[Math.floor(Math.random() * L.length)]; }
    const y = plnD(k, k.tx, k.tz) < 0.8 ? [0, 0] : plnWay(k, k.tx, k.tz), wd = plnWind(w, k, 2), m = Math.min(1, dt * 9); k.vx += (y[0] * PLN.SPD * 0.82 + w.P.r * 4.6 + wd[0] - k.vx) * m; k.vz += (y[1] * PLN.SPD * 0.82 + w.P.p * 4 + wd[1] - k.vz) * m; k.x += k.vx * dt; k.z += k.vz * dt; if (y[0] || y[1]) k.a = Math.atan2(y[1], y[0]); plnPush(k, PLN.R, 0); k.x = clamp(k.x, -2.7, 2.7); k.z = clamp(k.z, -6.2, 8.5); k.mv = Math.hypot(k.vx, k.vz);
    if (t > k.sb) { let nr = 9; for (const id of G.ids) if (id !== k.w && w.pi !== id && !(h.p[id].o > 0)) nr = Math.min(nr, plnD(k, h.p[id].x, h.p[id].z)); if (nr < 1.7) { k.sb = t + 0.6; return; } k.sb = t + 8 + Math.random() * 4; k.h++; const c = Math.random(); if (Math.abs(k.z - PLN.DZ) < 2.4 && Math.abs(k.x) > 0.6 && !w.d[k.x > 0 ? 1 : 0][0]) w.d[k.x > 0 ? 1 : 0] = [1, 0]; else if (k.z > 5 && plnFree(h)) return; else if (c < 0.35 && plnStand(h)) return; else plnFire(h, clamp(k.x, -1.1, 1.1), k.z); }
  }

  // ───── 电脑队友 ─────
  function plnWay(p, tx, tz) { // 往哪边走：先回走道，再往前后，再进去
    const sec = z => (z < -6.65 ? 0 : z < -2.2 ? 1 : z < 2.5 ? 2 : z < 4.85 ? 3 : 4), a = sec(p.z), b = sec(tz); let x = tx, z = tz; if (a !== b || a === 1 || a === 3) { const lim = a === 0 || b === 0 ? 0.42 : 0.9; if (a === b) x = clamp(tx, -0.95, 0.95); else if (Math.abs(p.x) > lim + 0.15 && a !== 1 && a !== 3) { x = clamp(tx, -lim * 0.6, lim * 0.6); z = p.z; } else x = clamp(tx, -lim * 0.7, lim * 0.7); } else if (a === 0 && p.z < -7.6) { x = 0; z = -7.2; } const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < 0.12 ? [0, 0] : [dx / d, dz / d];
  }
  function plnTasks(h, G) {
    const w = h.w, L = [], ext = w.it.map((o, i) => [o, i]).filter(q => q[0].k === 'ext' && q[0].st === 0); if (!w.pi && w.nob > 1.2) L.push({ k: 'fly', i: 0, x: -0.2, z: -7.5, pr: 22, n: 1 });
    for (let s = 0; s < 2; s++) { if (w.d[s][0]) L.push({ k: 'door', i: s, x: s ? 1.7 : -1.7, z: PLN.DZ - 1.05, pr: 13, n: 1 }); if (w.e[s][0]) L.push({ k: 'eng', i: s, x: s ? 2.1 : -2.1, z: PLN.EZ + 0.1, pr: 8, n: 2 }); }
    for (const f of w.f) L.push({ k: 'fire', i: f[0], x: f[1], z: f[2], pr: 9 + f[3] * 2, n: 1, ext }); w.pd.forEach(q => L.push({ k: 'mop', i: q[0], x: q[1], z: q[2], pr: 2.4, n: 1 })); w.pa.forEach((o, i) => { if (o.st === 0 && o.rs > 0) L.push({ k: 'tape', i, x: Math.sign(o.x) * 0.75, z: o.z, pr: 6, n: 1 }); else if (o.st === 0 && o.wa) L.push({ k: 'serve', i, x: Math.sign(o.x) * 0.75, z: o.z, pr: 2, n: 1 }); }); w.pa.forEach((o, i) => { if (o.st === 1) L.push({ k: 'lift', i, x: o.x, z: o.z, pr: 4, n: 1 }); }); w.it.forEach((o, i) => { if (plnLive(o.k) && o.st === 0) L.push({ k: 'get', i, x: o.x, z: o.z, pr: 3, n: 1 }); }); return L;
  }
  function plnBrain(h, G, id, dt) {
    const w = h.w, p = h.p[id], b = (h.br[id] = h.br[id] || { n: 0, tk: null, q: 0 }); p.ux = p.uz = 0; p.u = null; if (w.t < 0 || w.dn || p.o > 0 || p.st > 0 || (w.tie && w.tie[0] === id)) return; const act = (k, i) => { if (role === 'host') plnDo(h, id, (w.q[id] || 0) + 1, k, i); else plnSend1(k, i); b.n = w.t + 0.25; };
    if (w.pi === id) { b.tk = null; return; } const hd = w.hd[id], it = hd && hd[0] === 'it' ? w.it[hd[1]] : null, go = (x, z, r) => { if (plnD(p, x, z) < r) return 1; const y = plnWay(p, x, z), sp = b.sp || (b.sp = 0.72 + Math.random() * 0.2); p.ux = y[0] * sp; p.uz = y[1] * sp; return 0; };
    if (it && plnLive(it.k)) { if (go(-1.2, 7.2, 0.7)) act('cage', 0); return; }
    if (hd && hd[0] === 'cup' && !(b.tk && b.tk.k === 'serve')) { act('drop', 0); return; }
    if (hd && hd[0] === 'pa') { const a = plnAim(h, id); if (a && a.k === 'sit') { act('sit', a.i); return; } let bs = null, bd = 99; for (let i = 0; i < 20; i++) { if (w.pa.some(q => q.st === 0 && q.s === i)) continue; const s = plnSeat(i), d = Math.abs(s.z - p.z); if (d < bd) { bd = d; bs = s; } } if (bs) go(Math.sign(bs.x) * 0.7, bs.z, 0.3); return; }
    if (w.t > b.n) { b.n = w.t + 0.45 + Math.random() * 0.3; const L = plnTasks(h, G); let bk = null, bv = -1e9; for (const T of L) { let c = 0; for (const o of G.ids) { if (o === id) continue; const q = h.br[o], u = h.p[o].u; if ((q && q.tk && q.tk.k === T.k && q.tk.i === T.i && plnAuto(h, o)) || (u && (u[0] === T.k || (u[0] === 'stomp' && T.k === 'fire')) && u[1] === T.i)) c++; } if (c >= T.n) continue; const v = T.pr * 1.6 - plnD(p, T.x, T.z) * 0.8 + (b.tk && b.tk.k === T.k && b.tk.i === T.i ? 2.5 : 0); if (v > bv) { bv = v; bk = T; } }
      if (bk && !(b.tk && b.tk.k === bk.k && b.tk.i === bk.i)) b.w = w.t + 0.35 + Math.random() * 0.7; b.tk = bk; if (w.fk && w.fk.w !== id && w.t - w.fk.t0 > 24 && !b.nb && Math.random() < 0.02) b.nb = [Math.random() < 0.72 ? 1 : 0, w.t + 9]; } // 假队友：给真人 24 秒先抓，之后电脑才会去试，也会抓错
    if (b.nb) { if (!w.fk || w.t > b.nb[1]) b.nb = null; else { const q = b.nb[0] ? w.fk : h.p[w.fk.w]; if (go(q.x, q.z, 1)) p.u = ['nab', b.nb[0]]; return; } }
    const T = b.tk; if (!T) { const y = b.hx = b.hx || [(Math.random() - 0.5) * 1.4, [-1.2, 1.6, 0.6, 5.4][Math.floor(Math.random() * 4)]]; if (it) act('drop', 0); go(y[0], y[1], 0.5); return; } if (w.t < b.w) return;
    if (T.k === 'fly') { if (go(-0.2, -7.4, 0.5)) act('fly', 0); return; }
    if (T.k === 'fire') { const f = w.f.find(q => q[0] === T.i); if (!f) { b.tk = null; return; } if (!it) { let e = null, d = 99; w.it.forEach((o, i) => { if (o.k === 'ext' && o.st === 0) { const c = plnD(p, o.x, o.z); if (c < d) { d = c; e = i; } } }); const far = plnD(p, f[1], f[2]); if (e != null && d < far + 9) { const o = w.it[e]; if (go(o.x, o.z, 0.95)) act('get', e); return; } if (go(f[1], f[2], 0.95)) p.u = ['stomp', T.i]; return; } if (go(f[1], f[2], 1.8)) { p.u = ['fire', T.i]; p.a = Math.atan2(f[2] - p.z, f[1] - p.x); } return; }
    if (T.k === 'mop') { const q = w.pd.find(q => q[0] === T.i); if (!q) { b.tk = null; return; } if (!it) { const e = w.it.findIndex(o => o.k === 'mop' && o.st === 0); if (e < 0) { b.tk = null; b.n = w.t + 2; return; } if (go(w.it[e].x, w.it[e].z, 0.95)) act('get', e); return; } if (it.k !== 'mop') { act('drop', 0); return; } if (go(q[1], q[2], 1.1)) p.u = ['mop', T.i]; return; }
    if (T.k === 'tape') { const o = w.pa[T.i]; if (!o || o.st !== 0 || !(o.rs > 0)) { b.tk = null; return; } if (hd) { act('drop', 0); return; } if (go(T.x, T.z, 0.7)) { p.u = ['tape', T.i]; p.a = o.x > 0 ? 0 : Math.PI; } return; }
    if (T.k === 'serve') { const o = w.pa[T.i]; if (!o || o.st !== 0 || !o.wa) { b.tk = null; return; } if (!hd) { if (go(-1.75, 1.9, 0.6)) act('cup', 0); return; } if (hd[0] !== 'cup') { act('drop', 0); return; } if (go(T.x, T.z, 0.7)) act('serve', T.i); return; }
    if (T.k === 'door') { if (go(T.x, T.z, 0.75)) p.u = ['door', T.i]; return; } if (T.k === 'eng') { if (go(T.x, T.z, 0.8)) { p.u = ['eng', T.i]; p.a = T.i ? 0 : Math.PI; } return; }
    if (it) { act('drop', 0); return; } const o = T.k === 'lift' ? w.pa[T.i] : w.it[T.i]; if (!o || o.st !== (T.k === 'lift' ? 1 : 0)) { b.tk = null; return; } if (go(o.x, o.z, 0.95)) act(T.k, T.i);
  }

  // ───── 走路：每部手机算自己的人 ─────
  function plnMove(h, G, id, dt) {
    const w = h.w, p = h.p[id]; if (!p) return; if (w.pi === id) { p.x = PLN.PS.x; p.z = PLN.PS.z; p.a = -Math.PI / 2; p.vx = p.vz = p.mv = p.st = p.o = p.y = 0; return; }
    if (p.o > 0) { p.o -= dt; p.x += (p.os || 1) * dt * 7; p.y -= dt * (p.o > 4 ? 2 : 6); p.z += dt * 9; if (p.o <= 0) { Object.assign(p, { o: 0, x: 0.3, z: 8, y: 0, vx: 0, vz: 0, st: 0.4 }); } return; } // 掉出去：挂降落伞飘回来，从后面进来
    const tie = w.tie && w.tie[0] === id; if (p.jn == null) p.jn = w.jt[0]; if (p.jn !== w.jt[0]) { p.jn = w.jt[0]; const k = w.jt[1]; p.vy = 2.8 * k; p.y = Math.max(p.y, 0.01); if (!p.u && k > 0.5) { p.st = Math.max(p.st, 0.55 * k); if (id === me.id) fx.vib(60); } } // 撞到：站着的人会跌倒，按着东西的人站得稳
    p.st = Math.max(0, p.st - dt); if (p.y > 0 || p.vy > 0) { p.vy -= 11 * dt; p.y += p.vy * dt; if (p.y <= 0) p.y = p.vy = 0; } const hd = w.hd[id], sl = p.st > 0 || tie, ux = sl ? 0 : p.ux, uz = sl ? 0 : p.uz, sp = PLN.SPD * (hd && hd[0] === 'pa' ? 0.72 : 1) * (p.u ? 0.25 : 1), wd = plnWind(w, p, p.u && p.u[0] === 'door' ? 0.5 : 2.9), dr = sl ? 6.4 : p.u ? 1 : 4.1, m = Math.min(1, dt * (sl ? 3 : 11)); // 抓着东西（在修、在关门）比较不会滑
    p.vx += (ux * sp + w.P.r * dr + wd[0] - p.vx) * m; p.vz += (uz * sp + w.P.p * dr + wd[1] - p.vz) * m; p.x += p.vx * dt; p.z += p.vz * dt; if (p.fp && id === me.id) p.a = h.yaw; else if (Math.hypot(ux, uz) > 0.1) p.a += plnAng(Math.atan2(uz, ux) - p.a) * Math.min(1, dt * 14); p.mv = Math.hypot(ux * sp, uz * sp); if (p.u && p.u[0] === 'jet' && !sl) { p.vx -= Math.cos(p.a) * dt * 46; p.vz -= Math.sin(p.a) * dt * 46; if (p.y <= 0 && Math.random() < dt * 3) p.vy = 2.4; }
    if (!(p.y > 0.2) && p.mv > 1.6 && !((p.wc || 0) > w.t)) for (const q of w.pd) if (plnD(p, q[1], q[2]) < 0.6) { p.wc = w.t + 2.5; p.st = 0.95; p.vx += ux * 4; p.vz += uz * 4; if (id === me.id) { sfx.whoosh(); fx.vib([40, 30, 60]); plnFx('slip', p.x, 1, p.z); } }
    if (!(p.y > 0.4)) for (const o of w.it) { if (o.st !== 0 || (p.cd || 0) > w.t) continue; const d = plnD(p, o.x, o.z); if (o.k === 'crab') { if (d < 0.6 && !hd && !(h.near && id === me.id && h.press)) { p.cd = w.t + 2.6; p.st = 0.7; if (id === me.id) { sfx.hit(); fx.vib(50); plnFx('pinch', p.x, 1, p.z); } } } else if ((o.k === 'ball' || o.k === 'bag') && d < (o.k === 'ball' ? 0.52 : 0.56) && Math.hypot(o.vx, o.vz) > (o.k === 'ball' ? 1.9 : 3.4) && o.y < 0.8) { p.cd = w.t + 1.6; p.st = o.k === 'ball' ? 1 : 0.7; p.vx += o.vx * 0.5; p.vz += o.vz * 0.5; if (id === me.id) { sfx.hit(); fx.vib([40, 30, 40]); plnFx('bump', p.x, 1, p.z); } } }
    for (const o of G.ids) { if (o === id) continue; const q = h.p[o]; if (!q || q.o > 0 || w.pi === o) continue; const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 0.001) { const e = (0.5 - d) * Math.min(1, dt * 9); p.x += dx / d * e; p.z += dz / d * e; } }
    plnPush(p, PLN.R, 0); const out = plnWall(p, PLN.R, 0, w); if (out) { p.o = 5; p.os = out === 1 ? -1 : 1; p.y = 0; p.u = null; p.fl = (p.fl || 0) + 1; if (id === me.id) { h.u = null; h.yaw = -Math.PI / 2; h.pit = 0.35; sfx.lose(); fx.vib([90, 50, 90]); plnMsg('你掉出去了！<small>5 秒后飘回来</small>', 2600, 'bad'); } if (role === 'host') plnStat(w, id, 'fa'); }
  }

  // ───── 连线 ─────
  function plnSendMe() { const h = pln, p = h.me, w = h.w; if (h.local || !h.inG) return; const m = { t: 'plm', id: me.id, lk: h.lvKey, p: [pln2(p.x), pln2(p.z), pln2(p.y), pln2(p.a)], v: [pln2(p.ux || 0), pln2(p.uz || 0), pln2(p.mv || 0)], s: [pln2(p.st), pln2(p.o), p.fl || 0] }; if (p.u) m.u = p.u; if (h.g1) m.g = h.g1; if (w.pi === me.id) { m.F = [h.F.x, h.F.y, h.F.r, h.F.p].map(v => Math.round(v * 1000) / 1000); m.hb = h.hbl.slice(-8); } bcast(m); }
  function plnSnap() { const h = pln, w = h.w, r = o => pln2(o); if (h.local) return; const b = {}; for (const id of h.G.ids) if (id !== me.id && plnMine(h, id)) { const p = h.p[id]; b[id] = [r(p.x), r(p.z), r(p.y), r(p.a), r(p.mv), r(p.st), r(p.o), p.u || 0]; }
    bcast({ t: 'pls', id: me.id, lk: h.lvKey, T: r(w.t), hp: r(w.hp), m: w.m, P: [w.P.x, w.P.y, w.P.r, w.P.p].map(v => Math.round(v * 1000) / 1000), pi: w.pi, jt: w.jt, ob: w.ob, pa: w.pa.map(o => (o.st === 0 ? [0, o.s, (o.rs > 0 ? 1 : 0) + (o.tp ? 2 : 0) + (o.wa ? 4 : 0), r(o.tq || 0)] : o.st === 3 ? [3] : [o.st, r(o.x), r(o.z), r(o.a), o.by || 0])), it: w.it.map(o => (o.st === 3 ? [3] : [o.st, r(o.x), r(o.z), r(o.y), r(o.a), r(o.vx), r(o.vz), o.by || 0])), f: w.f.map(f => [f[0], f[1], f[2], r(f[3])]), e: w.e.map(e => [e[0], r(e[1])]), d: w.d.map(e => [e[0], r(e[1])]), hd: w.hd, q: w.q, fk: w.fk ? [w.fk.w, r(w.fk.x), r(w.fk.z), r(w.fk.a), r(w.fk.mv), r(w.fk.p), r(w.fk.r || 0), w.fk.h, r(w.fk.t0), r(w.fk.sb)] : 0, fq: w.fq, fe: w.fe || 0, wr: w.wr || 0, bm: w.bm || 0, tie: w.tie, nx: r(w.nx), nf: w.nf, sx: w.sx, lo: w.lost, pd: w.pd.map(q => [q[0], q[1], q[2], r(q[3])]), bd: w.bd, be: w.be, ld: w.land || 0, dn: w.dn, b });
  }
  function plnNow() { if (!pln || pln.local) return; plnSendMe(); if (role === 'host') (pln.a ? plaSnap : plnSnap)(); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} }
  function plnTo(p, x, z, y, a) { const now = performance.now(), d = clamp((now - (p.nt || now - 100)) / 1000, 0.03, 0.7); if (p.tx != null && Math.hypot(x - p.tx, z - p.tz) < 4) { p.nvx = (x - p.tx) / d; p.nvz = (z - p.tz) / d; } else { p.nvx = p.nvz = 0; p.x = x; p.z = z; } p.tx = x; p.tz = z; p.ty = y; p.ta = a; p.nt = now; }
  function plnOnMe(G, m) {
    const h = pln, p = h.p[m.id]; if (!p || m.id === me.id || m.lk !== h.lvKey || (G.ph !== 'fly' && G.ph !== 'air')) return; const w = h.w, now = performance.now(); p.seen = now; plnTo(p, m.p[0], m.p[1], m.p[2], m.p[3]); [p.ux, p.uz, p.mv] = m.v; [p.st, p.o] = m.s; p.u = m.u || null;
    if (m.F && w.pi === m.id) { w.P = { x: m.F[0], y: m.F[1], r: m.F[2], p: m.F[3] }; if (role === 'host') for (const i of m.hb || []) { const o = h.sky.ob[i]; if (o && !w.ob.includes(i) && Math.abs(o.t - w.t) < 3) plnHit(h, o); } }
    if (role !== 'host') return; if (h.a) { if (m.g) plaDo(h, m.id, m.g[0], m.g[1], m.g[2]); return; } if (m.s[2] > (p.flS || 0)) plnStat(w, m.id, 'fa', m.s[2] - (p.flS || 0)); p.flS = Math.max(p.flS || 0, m.s[2]); if (m.g) plnDo(h, m.id, m.g[0], m.g[1], m.g[2]);
  }
  function plnOnSnap(G, m) { // 房主的整份世界
    const h = pln, w = h.w; if (m.lk !== h.lvKey || role === 'host') return; const d = m.T - w.t; w.t += Math.abs(d) > 1 ? d : d * 0.12; Object.assign(w, { hp: m.hp, m: m.m, jt: m.jt, ob: m.ob, hd: m.hd, q: m.q, f: m.f.map(f => [f[0], f[1], f[2], f[3], 0]), e: m.e, d: m.d, tie: m.tie, fq: m.fq, fe: m.fe, wr: m.wr, bm: m.bm, nx: m.nx, nf: m.nf, sx: m.sx, lost: m.lo, pd: m.pd || [], bd: m.bd || [], be: m.be || [0, ''], land: m.ld || undefined, dn: m.dn }); if (w.pi !== m.pi) { const was = w.pi; w.pi = m.pi; if (m.pi === me.id) Object.assign(h.F, { x: m.P[0], y: m.P[1], r: m.P[2], p: m.P[3], vx: 0, vy: 0 }); if (was === me.id) { h.me.x = 0; h.me.z = -7.2; h.me.vx = h.me.vz = 0; } } if (m.pi !== me.id) { w.P = { x: m.P[0], y: m.P[1], r: m.P[2], p: m.P[3] }; }
    h.q = Math.max(h.q, m.q[me.id] || 0); if (h.g1 && (m.q[me.id] || 0) >= h.g1[0]) h.g1 = null;
    m.pa.forEach((a, i) => { const o = w.pa[i]; if (!o) return; if (a[0] === 0) { const s = plnSeat(a[1]); Object.assign(o, { st: 0, s: a[1], x: s.x, z: s.z, by: '', tp: a[2] & 2 ? 1 : 0, wa: a[2] & 4 ? 1 : 0, rs: a[2] & 1 ? o.rs > 0 ? o.rs : 5 : 0, tq: a[3] || 0 }); o.tx = null; } else if (a[0] === 3) o.st = 3; else { const nw = o.st !== a[0]; o.st = a[0]; o.by = a[4] || ''; o.a = a[3]; if (nw) { o.x = a[1]; o.z = a[2]; o.ox = o.oz = 0; } else { o.ox = (o.ox || 0) + o.x - a[1]; o.oz = (o.oz || 0) + o.z - a[2]; o.x = a[1]; o.z = a[2]; } } });
    m.it.forEach((a, i) => { const o = w.it[i]; if (!o) return; const nw = o.st !== a[0]; o.st = a[0]; if (a[0] === 3) return; const ex = o.x - a[1], ez = o.z - a[2]; Object.assign(o, { x: a[1], z: a[2], y: a[3], a: a[4], vx: a[5], vz: a[6], by: a[7] || '' }); if (nw || Math.hypot(ex, ez) > 2.5) o.ox = o.oz = 0; else { o.ox = (o.ox || 0) + ex; o.oz = (o.oz || 0) + ez; } });
    if (!m.fk) w.fk = null; else { const f = m.fk, k = w.fk || (w.fk = { x: f[1], z: f[2], vx: 0, vz: 0 }); Object.assign(k, { w: f[0], mv: f[4], p: f[5], r: f[6], h: f[7], t0: f[8], sb: f[9] }); if (role !== 'host') plnTo(k, f[1], f[2], 0, f[3]); }
    for (const id in m.b) { const p = h.p[id], b = m.b[id]; if (!p || id === me.id) continue; plnTo(p, b[0], b[1], b[2], b[3]); p.mv = b[4]; p.st = b[5]; p.o = b[6]; p.u = b[7] || null; }
  }
  function plnSmooth(h, dt, now) {
    const go = p => { if (p.tx == null) return; const age = Math.min(0.28, (now - p.nt) / 1000), k = 1 - Math.exp(-dt * 12); p.x += (p.tx + (p.nvx || 0) * age - p.x) * k; p.z += (p.tz + (p.nvz || 0) * age - p.z) * k; if (p.ty != null) p.y = (p.y || 0) + (p.ty - (p.y || 0)) * k; p.a = (p.a || 0) + plnAng((p.ta || 0) - (p.a || 0)) * k; };
    for (const id of h.G.ids) if (h.p[id] && !plnMine(h, id)) go(h.p[id]); if (h.w.fk && role !== 'host') go(h.w.fk); const e = Math.exp(-dt * 9); for (const o of [...h.w.it, ...h.w.pa]) { if (o.ox) o.ox *= e; if (o.oz) o.oz *= e; }
    if (role !== 'host') for (const o of h.w.it) if (o.st === 0 && !plnLive(o.k)) { o.x += o.vx * dt; o.z += o.vz * dt; plnPush(o, 0.26, 0.3); if (plnWall(o, 0.26, 0.3, h.w)) o.x -= o.vx * dt; }
  }

  // ───── 世界变了 → 声音、字、特效 ─────
  const plnShot = w => ({ f: w.f.map(f => f[0]), e: w.e.map(e => e[0]), d: w.d.map(e => e[0]), it: w.it.map(o => o.st), pa: w.pa.map(o => o.st), ob: w.ob.length, jt: w.jt[0], fk: !!w.fk, fh: w.fk ? w.fk.h : 0, wr: w.wr || 0, bm: w.bm || 0, lost: w.lost, pi: w.pi, ld: w.land || '', lt: Math.floor(w.t), hp: w.hp, pd: w.pd.length, be: w.be[0], rs: w.pa.filter(o => o.st === 0 && o.rs > 0).length, tp: w.pa.filter(o => o.tp).length, wa: w.pa.filter(o => o.st === 0 && o.wa).length });
  function plnFx(k, x, y, z, a) { const h = pln; if (h.fx.length < 24) h.fx.push({ k, x, y, z, a, t: 0 }); }
  function plnDiff(h) {
    const w = h.w, o = h.dw, n = plnShot(w); h.dw = n; if (!o || w.t < -PLN.INTRO + 0.2) return; const say = (t, ms, k) => plnMsg(t, ms, k);
    for (const id of n.f) if (!o.f.includes(id)) { const f = w.f.find(q => q[0] === id); plnFx('fire', f[1], 0.4, f[2]); if (o.f.length === 0) { sfx.err(); say('着火了！<small>拿灭火器，站近一点按住「喷」</small>', 2000, 'bad'); } } if (o.f.length > n.f.length) sfx.ok();
    for (let s = 0; s < 2; s++) { if (n.e[s] && !o.e[s]) { sfx.boom(); say(`${s ? '右边' : '左边'}引擎坏了！<small>两个人一起修快很多</small>`, 2200, 'bad'); } if (!n.e[s] && o.e[s]) { sfx.ok(); say('引擎修好了！', 1100, 'ok'); } if (n.d[s] && !o.d[s]) { sfx.whoosh(); fx.vib([60, 40, 60]); say(`${s ? '右边' : '左边'}的门开了！<small>快去按住「关门」，小心被吸出去</small>`, 2200, 'bad'); } if (!n.d[s] && o.d[s]) { sfx.ok(); say('门关好了！', 1000, 'ok'); } }
    n.it.forEach((s, i) => { const k = w.it[i].k; if (s === o.it[i]) return; if (s === 0 && o.it[i] === 2) { sfx.pop(); say(k === 'hen' ? '鸡跑出来了！<small>抓住，送回后面的笼子</small>' : '螃蟹跑出来了！<small>小心被夹</small>', 1900, 'bad'); } if (s === 2 && o.it[i] === 1) sfx.ok(); if (s === 1) sfx.pop(); if (s === 3) sfx.whoosh(); });
    n.pa.forEach((s, i) => { if (s === o.pa[i]) return; if (s === 0 && o.pa[i] === 2) { sfx.ok(); plnFx('sit', w.pa[i].x, 1.2, w.pa[i].z); } if (s === 1 && o.pa[i] === 0 && n.pa.filter(q => q === 1).length === 1) say('有乘客跑来跑去！<small>抱他回座位</small>', 1700); if (s === 3) { sfx.lose(); say('有乘客飞出去了！<small>－$' + PLN.LOST + '（他有降落伞）</small>', 2200, 'bad'); } });
    if (n.rs > o.rs) { sfx.info(); say('有乘客坐不住了！<small>看着他，按住「贴胶带」</small>', 1800); } if (n.tp > o.tp) sfx.ok(); if (n.wa > o.wa && !o.wa) say('有人要喝饮料<small>左边推车拿一杯给他，+$25</small>', 1700); if (n.wa < o.wa) sfx.pop(); if (n.pd > o.pd) say('地上湿了！<small>跑过去会滑倒，后面有拖把</small>', 1700, 'bad'); if (n.be > o.be) { sfx.boom(); fx.vib([80, 40, 120]); say({ bomb: '那个行李爆炸了！', snake: '蛇跑出来了，乘客全部站起来！', knife: '有人把引擎弄坏了！', face: '假护照那个人把门打开了！' }[w.be[1]] + '<small>机场放错人了……</small>', 3000, 'bad'); }
    if (n.ob > o.ob) for (const i of w.ob.slice(o.ob)) { const q = h.sky.ob[i]; if (!q) continue; if (q.k === 'coin') { sfx.chip(); plnFx('coin', 0, 2.4, -7); } else { sfx.boom(); say({ storm: '撞进乌云！', bird: '撞到鸟了！', bal: '撞到热气球！', rock: '擦到山了！' }[q.k], 1300, 'bad'); } }
    if (n.jt !== o.jt) { h.shake = Math.max(h.shake, 0.55 + w.jt[1] * 0.4); } if (n.bm > o.bm) { sfx.boom(); plnFx('boom', 1.9, 1.4, 7.6); say('烟花自己爆了！', 1500, 'bad'); }
    if (n.fk && !o.fk) { sfx.big(); fx.vib([50, 60, 50, 60, 200]); say(`多了一个「${esc(pname(w.fk.w).slice(0, 8))}」！<small>${w.fk.w === me.id ? '有人假扮你！快叫大家抓对的那个' : '一个是假的。他会偷偷捣乱，看准了按住「抓假的」'}</small>`, 4600, 'fake'); }
    if (!n.fk && o.fk) { if (w.fe === 1) { sfx.win(); fx.confetti(); say('抓到假的了！<small>＋$200</small>', 2600, 'ok'); } else if (w.fe === 2) { sfx.lose(); say('假的那个偷了钱跑掉了！<small>－$120</small>', 2600, 'bad'); } } if (n.fk && o.fk && n.fh > o.fh) h.gig = { until: performance.now() + 1300 }; if (n.wr > o.wr) { sfx.err(); say(`抓错人了！${w.tie ? '「' + esc(pname(w.tie[0]).slice(0, 8)) + '」是真的' : ''}<small>－$60</small>`, 2400, 'bad'); }
    if (n.pi !== o.pi) { if (!n.pi) { sfx.err(); say('没有人开飞机！<small>谁去前面坐下</small>', 2000, 'bad'); } else say(n.pi === me.id ? '你是机长！<small>左右躲开，上下也可以飞</small>' : `${esc(pname(n.pi).slice(0, 8))} 在开飞机`, 1500); }
    if (n.ld && !o.ld) { if (n.ld === 'good') { sfx.win(); say('漂亮降落！<small>＋$150</small>', 2600, 'ok'); } else if (n.ld !== 'crash') { sfx.boom(); say(n.ld === 'rough' ? '硬着陆！人没事就好' : '降落在海边……也算降落！', 2600); } }
    const T = h.G.T || PLN_T.m; if (o.lt < 0 && n.lt >= 0) { sfx.go(); say('起飞！', 1200, 'ok'); } if (o.lt < T && n.lt >= T) { sfx.info(); say(w.pi === me.id ? '准备降落！<small>左右移，对准跑道</small>' : '准备降落！', 2400); } if (o.hp > 30 && n.hp <= 30 && n.hp > 0) { sfx.err(); say('飞机快散了！', 1800, 'bad'); }
  }

  // ───── 每一格 ─────
  function plnInput(h) { let x = 0, z = 0; if (h.joy) { x = h.joy.x; z = h.joy.y; } else { const k = h.keys, f = plnFp(h) && h.w.pi !== me.id; x = (k.d || (!f && k.arrowright) ? 1 : 0) - (k.a || (!f && k.arrowleft) ? 1 : 0); z = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } } h.in = { x, z }; const p = h.me; if (!h.inG || h.auto) { p.fp = 0; return; } p.fp = plnFp(h) ? 1 : 0; if (p.fp) { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); p.ux = -z * c - x * s; p.uz = -z * s + x * c; } else { p.ux = x; p.uz = z; } if (h.a) { h.near = plaAim(h, me.id); return; } h.near = plnAim(h, me.id);
    if (h.u) { const n = h.near; if (!n || !n.hold) h.u = null; else h.u = [n.k, n.i]; } else if (h.press && h.near && h.near.hold && h.w.t > 0) h.u = [h.near.k, h.near.i]; p.u = h.w.pi === me.id ? null : h.u; if (p.u && h.near && !p.fp) p.a = Math.atan2(h.near.z - p.z, h.near.x - p.x); }
  function plnStep(h, G, dt) {
    const w = h.w; if (role === 'host') { if (!w.dn) w.t += dt; plnHost(h, G, dt); } else { if (!w.dn) w.t += dt; if (w.pi === me.id) { plnFly(h, G, dt, h.auto ? 2 : 1); for (const o of h.sky.ob) if (Math.abs(o.t - w.t) < 0.22 && !w.ob.includes(o.i) && !h.hbl.includes(o.i) && plnHits(o, w.P.x, w.P.y, w.t)) { h.hbl.push(o.i); if (o.k !== 'coin') h.shake = 0.8; } } if (h.auto) plnBrain(h, G, me.id, dt); }
    for (const id of G.ids) if (plnMine(h, id)) plnMove(h, G, id, dt);
  }
  function plnTurn(h, dt) { // 没有滑的时候：机长慢慢看回前面；电脑用左右键转头
    const k = h.keys, f = plnFp(h); if (!f) return; if (h.w.pi === me.id && !h.a) { if (h.lkPid == null) { h.yaw = plnAng(h.yaw + plnAng(-Math.PI / 2 - h.yaw) * Math.min(1, dt * 3)); h.pit += (-0.1 - h.pit) * Math.min(1, dt * 3); } } else { const t = (k.arrowright ? 1 : 0) - (k.arrowleft ? 1 : 0); if (t) h.yaw = plnAng(h.yaw + t * dt * 2.4); } h.hit = Math.max(0, h.hit - dt);
  }
  function plnFrame() {
    const G = plnG(), h = pln; if (!G || !h) return; const now = performance.now(), raw = Math.min(0.25, (now - h.last) / 1000); h.last = now; h.local = plnLocal(G); if (h.lvKey !== plnKey(G)) plnLevel(G); else if (h.ph0 === 'pick' && G.ph === 'fly') plnLevel(G); h.ph0 = G.ph; h.G = G; if (h.mk3 && typeof pln3Step === 'function') pln3Step(h);
    plnTurn(h, raw); if (G.ph === 'air') plaFrame(h, G, raw, now); else if (G.ph === 'fly') {
      plnInput(h); let d = Math.min(raw * (h.speed || 1), 0.2 * (h.speed || 1)); while (d > 0.0001 && pln === h) { const s = Math.min(d, 1 / 40); d -= s; plnStep(h, G, s); } plnDiff(h); if (role === 'host') { rel.put('plane:' + h.lvKey, () => ({ w: plnPure(h.w), me: [pln2(h.me.x), pln2(h.me.z)] })); if (h.w.dn && !h.sent) plnOver(h, G); }
      if (!h.local) { const gap = netGap(); if (h.inG && now - (h.meT || 0) >= Math.max(PLN.SEND, gap * 0.9)) { h.meT = now; plnSendMe(); } if (role === 'host' && now - (h.snT || 0) >= Math.max(PLN.SNAP, gap * 0.9)) { h.snT = now; plnSnap(); } }
    } else if (G.ph === 'over') h.endT += raw;
    plnSmooth(h, raw, now); for (const f of h.fx) f.t += raw; if (h.fx.length) h.fx = h.fx.filter(f => f.t < 1.1); h.shake = Math.max(0, h.shake - raw * 1.7); if (typeof plnDraw === 'function') plnDraw(G, raw, now); if (now - (h.hudT || 0) > 90) { h.hudT = now; (G.ph === 'air' ? plaHud : plnHud)(G); }
  }
  const plnPure = w => { const c = JSON.parse(JSON.stringify(w)); for (const o of [...c.it, ...c.pa]) { delete o.ox; delete o.oz; } return c; };
  function plnRes(h, G) { // 成绩
    const w = h.w, ok = w.hp > 0 && w.land !== 'crash', live = w.pa.filter(o => o.st !== 3).length, cg = plnCgM(G); let m = plnFare(w) + cg + w.m - w.lost * PLN.LOST - Math.round((100 - w.hp) * 1.5); if (!ok) m = Math.round(m * 0.3); m = Math.max(0, Math.round(m / 10) * 10);
    return { ok: ok ? 1 : 0, m, hp: Math.round(w.hp), lost: w.lost, land: w.land || '', cg, fe: w.fe || 0, st: w.sx };
  }
  function plnOver(h, G) { // 存成绩；存不进去就再存
    h.sent = 1; const lk = h.lvKey, R = plnRes(h, G), again = () => setTimeout(() => { if (pln === h && h.lvKey === lk) h.sent = 0; }, 1500); plnSave(st => { const g = st.g; if (!g || g.ph !== 'fly' || plnKey(g) !== lk) return false; g.ph = 'over'; g.res = R; awardTeam(st, g.ids.filter(id => !isBot(id)), R.ok ? 2 : 0); }).then(ok => { if (ok === false) again(); }, again);
  }
  function plnGoFly(g) { // 选好了 → 起飞。票最多的两样
    const c = {}; for (const id in g.vote || {}) for (const k of g.vote[id]) if (PLN_CG[k]) c[k] = (c[k] || 0) + 1; const r = rng32(g.seed + 11), L = Object.keys(PLN_CG).map(k => [c[k] || 0, r(), k]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(q => q[2]); g.cg = L.slice(0, 2); if (!Object.keys(c).length) g.cg = ['hen', 'ball'];
    const w = (g.cap || []).filter(id => g.ids.includes(id)), hu = g.ids.filter(id => !isBot(id)), bots = g.ids.filter(isBot); g.pl = w[0] || (hu.length < 2 && bots[0]) || hu[Math.floor(r() * hu.length)] || g.ids[0]; g.ph = g.na ? 'fly' : 'air'; // 一个人玩：电脑先开，你在机舱玩；想开就走去前面换
  }

  // ───── 上面的数字、按钮 ─────
  const plnFmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function plnCash(h) { const w = h.w; return Math.max(0, Math.round((plnFare(w) + plnCgM(h.G) + w.m - w.lost * PLN.LOST - (100 - w.hp) * 1.5) / 10) * 10); }
  function plnHud(G) {
    const h = pln, w = h.w, hp = $('#plnHp'); if (hp) { const v = Math.round(w.hp); if (h.hp0 !== v) { h.hp0 = v; hp.firstChild && (hp.querySelector('u').style.width = v + '%'); hp.className = v < 30 ? 'low' : v < 60 ? 'mid' : ''; } } const set = (id, t) => { const e = $(id); if (e && e._t !== t) { e._t = t; e.innerHTML = t; } }, now = performance.now();
    if (G.ph === 'pick') { const s = $('#plnPt'); if (s) s.textContent = Math.max(0, Math.ceil((G.at - rNow()) / 1000)); return; }
    set('#plnT', '✈️ ' + plnFmt(plnTot(G) - Math.max(0, w.t))); set('#plnM', '$' + plnCash(h)); const m = h.msg && h.msg.until > now ? `<div class="pln-toast ${h.msg.k}">${h.msg.h}</div>` : w.t < 0 && G.ph === 'fly' ? `<div class="pln-intro"><b>${w.pi === me.id ? '你是机长' : '你在机舱'}</b><p>${w.pi === me.id ? '摇杆左右上下飞，躲开乌云、鸟、山。飞机一斜，后面的人全部会滑！' : '左手走，右边滑屏幕转头。看着东西，按大按钮。'}</p><small>${(G.cg || []).map(k => PLN_CG[k].i + ' ' + PLN_CG[k].n).join('　')}</small></div>` : ''; set('#plnMsg', m);
    const a = $('#plnAct'), d = $('#plnOff'); if (a) { const n = h.near, pi = w.pi === me.id, on = G.ph === 'fly' && w.t > 0 && !!n; a.classList.toggle('dim', !on); a.classList.toggle('nab', on && n.k === 'nab'); a.classList.toggle('hide', pi); set('#plnActI', on ? PLN_IC[n.k === 'get' ? w.it[n.i].k : n.k] || '✋' : '✋'); set('#plnActT', on ? (n.hold ? '按住' + n.n : n.n) : '没事做'); if (d) { const hd = w.hd[me.id]; d.classList.toggle('on', pi || !!hd); set('#plnOffT', pi ? '离开座位' : '放下'); } } const st = $('#plnCv'); if (st) { st.classList.toggle('cap', w.pi === me.id && G.ph === 'fly'); st.classList.toggle('fkon', !!w.fk); }
  }
  const PLN_IC = { fire: '🧯', stomp: '👟', door: '🚪', eng: '🔧', cage: '🐔', sit: '💺', ext: '🧯', hen: '🐔', crab: '🦀', lift: '🙋', fly: '✈️', nab: '🕵️', tape: '🩹', cup: '🥤', serve: '🥤', mop: '🧹', jet: '🧯', box: '📦', put: '📦', wake: '⏰', grab: '✊', stamp: '✅', safe: '👌' };

  (() => { const s = document.createElement('style'); s.textContent = `
#plnCv{overflow:hidden;background:#9fd3ee;touch-action:none;user-select:none;-webkit-user-select:none}
#plnCv>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pln-hud{position:absolute;z-index:4;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) 0 calc(10px + env(safe-area-inset-left));display:flex;justify-content:space-between;align-items:center;gap:7px;pointer-events:none;color:#fff;font:800 14px var(--fd);font-variant-numeric:tabular-nums}
.pln-hud span,#plnHp{background:rgba(32,34,74,.82);border-radius:12px;padding:7px 10px;white-space:nowrap}#plnM{color:#ffd76a}
#plnHp{flex:1;max-width:190px;display:flex;align-items:center;gap:7px;box-sizing:border-box;height:32px;padding:0 9px}#plnHp b{flex:1;height:10px;border-radius:6px;background:rgba(255,255,255,.22);overflow:hidden}#plnHp u{display:block;height:100%;width:100%;background:#7be08d;border-radius:6px;transition:width .2s}#plnHp.mid u{background:#ffcf4a}#plnHp.low u{background:#ff6d5a}#plnHp.low{animation:plnlow .5s infinite alternate}@keyframes plnlow{to{background:rgba(160,30,40,.9)}}
#plnMsg{position:absolute;z-index:5;left:0;right:0;top:calc(52px + env(safe-area-inset-top));display:flex;justify-content:center;pointer-events:none;padding:0 14px}
.pln-toast{background:rgba(32,34,74,.92);color:#fff;border-radius:15px;padding:9px 16px;font:900 17px var(--fd);text-align:center;animation:plnin .18s both;max-width:330px}.pln-toast small{display:block;font:700 12.5px var(--fd);opacity:.9;margin-top:2px}.pln-toast.bad{background:rgba(196,52,48,.95)}.pln-toast.ok{background:rgba(32,130,92,.95)}.pln-toast.fake{background:#5a2ea6;border:3px solid #ffd76a;font-size:19px}
.pln-intro{background:#fffaf0;color:#2b2a52;border:3px solid #20224a;border-radius:20px;padding:12px 18px;max-width:300px;text-align:center;box-shadow:0 5px 0 rgba(32,34,74,.35);animation:plnin .25s both}.pln-intro b{font:900 20px var(--fd);color:#2b2a52}.pln-intro p{margin:4px 0 7px;font-size:14px;color:#3f3d66}.pln-intro small{font:800 13px var(--fd);color:#b34a16}
@keyframes plnin{from{opacity:0;transform:translateY(-10px) scale(.94)}to{opacity:1;transform:none}}
.pln-pad{position:absolute;z-index:5;left:0;right:0;bottom:0;display:flex;justify-content:space-between;align-items:flex-end;padding:0 calc(14px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left));pointer-events:none}.pln-pad>*{pointer-events:auto}
.pln-joy{position:relative;width:128px;height:128px;border-radius:50%;background:radial-gradient(circle,rgba(32,34,74,.2) 55%,rgba(32,34,74,.42));border:3px solid rgba(255,250,240,.8);box-sizing:border-box;touch-action:none}.pln-joy b{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:#fffaf0;border:3px solid #20224a;box-sizing:border-box;box-shadow:0 4px 0 rgba(32,34,74,.35);pointer-events:none}.pln-joy:not(.on) b{transition:transform .12s ease-out}
.pln-btns{display:flex;align-items:flex-end;gap:10px;pointer-events:none!important}.pln-b{pointer-events:auto;touch-action:none;border:3px solid #20224a;border-radius:50%;color:#20224a;display:flex;flex-direction:column;align-items:center;justify-content:center;font:900 12px var(--fd);box-shadow:0 5px 0 rgba(32,34,74,.4);padding:0;transition:transform .08s,opacity .15s}.pln-b span{font-size:32px;line-height:1.1}.pln-b small{font-size:13px;white-space:nowrap}.pln-b:active{transform:translateY(4px)}
#plnAct{width:108px;height:108px;background:#ffcf4a}#plnAct.dim{background:#e9e3d6;opacity:.72}#plnAct.nab{background:#ff7bb0}#plnAct.hide{display:none}#plnOff{width:72px;height:72px;background:#fffaf0;visibility:hidden}#plnOff.on{visibility:visible}#plnOff span{font-size:21px}
#plnSay{position:absolute;z-index:5;left:0;right:0;bottom:calc(154px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:5px;padding:0 6px;pointer-events:none}#plnSay .fk{display:none}.fkon #plnSay .fk{display:block;background:#ffd3e6}.cap #plnSay{bottom:calc(20px + env(safe-area-inset-bottom));flex-direction:column;align-items:center;left:50%;right:auto;transform:translateX(-42%)}.cap.fkon #plnSay button:nth-child(-n+2){display:none}#plnSay button{pointer-events:auto;border:2px solid #20224a;background:rgba(255,250,240,.93);color:#20224a;border-radius:13px;height:32px;padding:0 8px;white-space:nowrap;font:800 12.5px var(--fd);box-shadow:0 3px 0 rgba(32,34,74,.35)}#plnSay button:active{transform:translateY(3px)}
.pln-pick{position:absolute;z-index:8;inset:0;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:calc(16px + env(safe-area-inset-top)) 14px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(rgba(36,58,122,.93),rgba(60,100,170,.7) 60%,rgba(120,180,220,.45));color:#fff;box-sizing:border-box}.pln-pick>*{width:min(430px,100%);box-sizing:border-box;flex:none}.pln-pick>:first-child{margin-top:auto}.pln-pick>:last-child{margin-bottom:auto}
.pln-pick h3{font:900 23px var(--fd);margin:0;text-align:center;color:#fff}.pln-pick p{margin:3px 0 11px;font-size:14px;text-align:center;color:#e8f1ff}.pln-cgs{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.pln-cg{position:relative;text-align:left;border:3px solid #20224a;border-radius:17px;background:#fffaf0;color:#2b2a52;padding:9px 11px;font:600 12.5px var(--fd);box-shadow:0 4px 0 rgba(20,22,60,.45);display:grid;grid-template-columns:auto 1fr;column-gap:9px;align-items:center;min-height:78px}.pln-cg i{font-style:normal;font-size:32px;grid-row:1/4}.pln-cg b{font:900 15px var(--fd);color:#2b2a52}.pln-cg em{font:900 14px var(--fd);color:#b34a16}.pln-cg small{font-size:12px;color:#5b5a80;line-height:1.3}.pln-cg.on{background:#ffe08a}.pln-cg u{position:absolute;right:-6px;top:-8px;min-width:24px;height:24px;border-radius:12px;background:#e0445a;color:#fff;font:900 13px/24px var(--fd);text-align:center;text-decoration:none}
.pln-cap{margin-top:12px;display:flex;gap:9px}.pln-cap button{flex:1;border:3px solid #20224a;border-radius:16px;background:#fffaf0;color:#2b2a52;font:900 15px var(--fd);padding:12px 6px;box-shadow:0 4px 0 rgba(20,22,60,.45)}.pln-cap .pri{background:#ffcf4a}.pln-cap button.on{background:#9be8b0}.pln-who{margin-top:9px;text-align:center;font-size:13px;color:#e8f1ff}
.pln-end{position:absolute;z-index:8;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:14px 14px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(transparent 25%,rgba(32,34,74,.55));animation:plnfade .4s .7s both}@keyframes plnfade{from{opacity:0}to{opacity:1}}
.pln-card{width:min(410px,100%);max-height:100%;overflow:auto;box-sizing:border-box;background:#fffaf0;color:#2b2a52;border:3px solid #20224a;border-radius:24px;padding:15px 16px;text-align:center;box-shadow:0 7px 0 rgba(32,34,74,.4)}.pln-card h3{font:900 22px var(--fd);margin:0;color:#2b2a52}.pln-card>b{display:block;font:900 38px/1.15 var(--fd);color:#b34a16}.pln-card p{margin:1px 0 9px;font-size:13.5px;color:#5b5a80}
.pln-aw{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:9px}.pln-aw div{display:flex;align-items:center;gap:8px;text-align:left;border-radius:14px;padding:8px 9px;background:#d9f3de;font-size:12px;color:#3f5a48;overflow:hidden}.pln-aw div+div{background:#ffdcd6;color:#7a4038}.pln-aw span{min-width:0}.pln-aw b{display:block;font:900 14px var(--fd);color:#2b2a52;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pln-act{display:flex;gap:8px;margin-top:11px}.pln-act button{flex:1;border:3px solid #20224a;border-radius:15px;background:#fff;color:#20224a;font:900 15px var(--fd);padding:12px 8px;box-shadow:0 4px 0 rgba(32,34,74,.35)}.pln-act .pri{background:#ffcf4a;flex:1.6}
@media(orientation:landscape) and (max-height:560px){#plnSay{bottom:calc(10px + env(safe-area-inset-bottom));padding:0 236px 0 156px}.cap #plnSay{flex-direction:row;bottom:calc(10px + env(safe-area-inset-bottom));left:0;right:0;transform:none}#plnSay button{height:32px;font-size:12px;padding:0 7px}#plnMsg{top:calc(46px + env(safe-area-inset-top))}.pln-toast{font-size:15px;padding:6px 14px}.pln-pick>*{width:min(720px,100%)}.pln-cgs{grid-template-columns:repeat(3,1fr)}.pln-cg{min-height:64px}.pln-end{align-items:center}.pln-hud{justify-content:flex-start}}
@media(max-width:340px){.pln-cg{padding:7px 8px}.pln-cg i{font-size:26px}#plnSay button{padding:0 6px;font-size:12px}}`; document.head.appendChild(s); })();

  const plnTop = (g, W) => { const st = (g.res && g.res.st) || {}, e = g.ids.map(id => [id, plnScore(st[id], W)]).sort((a, b) => b[1] - a[1])[0]; return e && e[1] > 0 ? e : null; };
  GAMES.plane = {
    icon: '✈️', name: '破烂航空', sub: '一个人开飞机，其他人在后面救火、关门、抓鸡', tags: ['合作', '动作'], color: '#3f86d6', min: 1, max: 8, chips: false, full: true, fresh: 3, born: '2026-12-29',
    how: '大家一队，把这架破飞机开到目的地。一个人当机长：左右、上下飞，躲开乌云、鸟、热气球、山，吃到星星有钱。飞机一斜，后面的人和东西全部会滑过去。其他人在机舱：看到哪里有事就跑过去，按右边的大按钮。着火 → 拿灭火器喷；引擎坏了 → 两个人一起修快很多；门开了 → 快关，不然人和东西会被吸出去；动物跑出来 → 抓回笼子；乘客乱跑 → 抱回座位。中途会多一个长得一模一样的假队友，偷偷捣乱：大家用麦问清楚，按住「抓假的」。抓错会扣钱。起飞前选两样货物，越危险钱越多。飞机散了就算失败。想换人开，机长按「离开座位」，谁走去前面都可以坐。电脑键盘：WASD 走，按住空格做事，Q 放下，1–5 喊话。',
    defaults: { len: 'm', lv: 'mid', fill: 4, fk: 1, air: 1 },
    settings(V) { const o = gopt(V, 'plane'), B = store.get('plnBest', 0), seg = (k, L) => `<div class="seg">${L.map(([v, t]) => `<button class="${String(o[k]) === String(v) ? 'on' : ''}" data-opt="plane:${k}:${v}">${t}</button>`).join('')}</div>`; return `<label>难度</label>${seg('lv', [['easy', '轻松'], ['mid', '正常'], ['mad', '疯狂']])}<label>起飞前先在机场盖章、搬货</label>${seg('air', [[1, '有'], [0, '没有']])}<label>飞多久</label>${seg('len', [['s', '2 分钟'], ['m', '3 分钟'], ['l', '4 分钟']])}<label>电脑队友补到几个人</label>${seg('fill', [[1, '不补'], [3, '3 人'], [4, '4 人'], [6, '6 人']])}<label>中途有假队友</label>${seg('fk', [[1, '有'], [0, '没有']])}${B ? `<p class="hint">你最多赚过 $${B}</p>` : ''}`; },
    start(st, ids) {
      ids = ids.slice(0, 8); const o = gopt(st, 'plane'), fill = [1, 3, 4, 6].includes(+o.fill) ? +o.fill : 4; let k = 0; const used = new Set(st.players.map(p => p.name)), bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); return id; }; while (ids.length < fill) ids.push(bot());
      return { ids, seed: Math.floor(Math.random() * 1e9), lv: PLN_LV[o.lv] ? o.lv : 'mid', T: PLN_T[o.len] || PLN_T.m, nofk: +o.fk === 0 ? 1 : 0, na: +o.air === 0 ? 1 : 0, ph: 'pick', at: rNow() + PLN.PICK, vote: {}, cap: [], rdy: {}, rn: 0 };
    },
    view: st => st.g, stop: plnStop,
    onMsg(m) { const h = pln, G = plnG(); if (!h || !G || !m) return; if (h.lvKey !== plnKey(G)) return; if (m.t === 'plm') plnOnMe(G, m); else if (m.t === 'pla') { if (G.ph === 'air' && m.id === S.hostId) plaOnSnap(G, m); } else if (m.t === 'pls') { if (G.ph === 'fly' && m.id === S.hostId) plnOnSnap(G, m); } else if (m.t === 'plq') { if (m.id !== me.id && m.lk === h.lvKey) { const s = String(m.s || ''); if (PLN.SAY.includes(s)) { plnSay(m.id, s); sfx.tap(); } } } },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), host = role === 'host'; let card = ''; if (g.ph === 'pick') hostLoop('plane', (s, now) => { if (s.ph !== 'pick') return; const hu = s.ids.filter(id => !isBot(id) && isOn(id)), all = hu.length > 0 && hu.every(id => (s.rdy || {})[id]); if (now >= s.at || all) ptOnce('plnfly', () => plnSave(st => { if (!st.g || st.g.ph !== 'pick') return false; plnGoFly(st.g); })); }, 250);
      if (g.ph === 'pick') { const c = {}, my = (g.vote || {})[V.you] || [], cap = g.cap || [], rd = !!(g.rdy || {})[V.you]; for (const id in g.vote || {}) for (const k of g.vote[id]) c[k] = (c[k] || 0) + 1; const hu = g.ids.filter(id => !isBot(id)), ok = hu.filter(id => (g.rdy || {})[id]).length;
        card = `<div class="pln-pick"><h3>今天载什么？</h3><p>每人选两样，票最多的两样上飞机。<span id="plnPt"></span> 秒后${g.na ? '起飞' : '去机场'}</p><div class="pln-cgs">${Object.entries(PLN_CG).map(([k, q]) => `<button class="pln-cg ${my.includes(k) ? 'on' : ''}" data-plncg="${k}"${inG ? '' : ' disabled'}><i>${q.i}</i><b>${q.n}</b><em>+$${q.m} ${'💀'.repeat(q.d)}</em><small>${q.s}</small>${c[k] ? `<u>${c[k]}</u>` : ''}</button>`).join('')}</div>${inG ? `<div class="pln-cap"><button id="plnCap" class="${cap[0] === V.you ? 'on' : ''}">${cap[0] === V.you ? '👨‍✈️ 你是机长' : cap[0] ? '👨‍✈️ 换我当机长' : '👨‍✈️ 我要当机长'}</button><button id="plnRdy" class="pri ${rd ? 'on' : ''}">${rd ? '等大家…' : g.na ? '起飞！' : '去机场！'}</button></div>` : ''}<div class="pln-who">${cap[0] ? `机长：${esc(pname(cap[0]))}` : hu.length < 2 ? '没有选的话，电脑当机长' : '没有人选的话，随便抽一个'}${hu.length > 1 ? `　·　好了 ${ok} / ${hu.length}` : ''}</div></div>`; }
      if (g.ph === 'over') { const R = g.res || { m: 0, st: {} }, a = plnTop(g, PLN_GOOD), b = plnTop(g, PLN_BAD), hu = g.ids.filter(id => !isBot(id)).length || 1, who = (e, t, z) => `<div>${e ? avatar(e[0], 'sm') : ''}<span>${t}<b>${e ? esc(pname(e[0])) : z}</b></span></div>`;
        card = `<div class="pln-end"><div class="pln-card" id="plnOver"><h3>${R.ok ? { good: '漂亮降落！', rough: '硬着陆，大家没事！', sea: '停在海边，也算到了！' }[R.land] || '到了！' : '飞机散了，大家跳伞！'}</h3><b>$${R.m}</b><p>${hu > 1 ? `每人分 $${Math.round(R.m / hu)}　·　` : ''}飞机剩 ${R.hp}%　·　${R.lost ? `丢了 ${R.lost} 个乘客` : '乘客一个都没丢'}${R.fe === 1 ? '　·　抓到假队友' : R.fe === 2 ? '　·　假队友跑了' : ''}</p>${g.ids.length > 1 ? `<div class="pln-aw">${who(a, '🦸 救最多', '没有人')}${who(b, '🙈 害最多', '没有人')}</div>` : ''}${host ? '<div class="pln-act"><button id="plnLobby">回大厅</button><button class="pri" id="plnAgain">再飞一次</button></div>' : '<p>等房主</p>'}</div></div>`; }
      const air = g.ph === 'air', pad = inG && (g.ph === 'fly' || air) ? `${air ? '<div id="plaCard"></div>' : ''}<div id="plnSay">${(air ? PLA.SB : PLN.SB).map((s, j) => `<button data-plnsay="${air ? j + 5 : j}"${j > 2 && !air ? ' class="fk"' : ''}>${s}</button>`).join('')}</div><div class="pln-pad"><div class="pln-joy" id="plnJoy"><b id="plnKnob"></b></div><div class="pln-btns"><button class="pln-b" id="plnOff"><span>👋</span><small id="plnOffT">放下</small></button><button class="pln-b dim" id="plnAct"><span id="plnActI">✋</span><small id="plnActT">没事做</small></button></div></div>` : '';
      return {
        html: `<div class="cv" id="plnCv">${air ? '<div class="pln-hud"><span id="plaN">🧑</span><span id="plnT">🛫</span><span id="plnM">$0</span></div>' : g.ph === 'fly' ? '<div class="pln-hud"><div id="plnHp">🛩️<b><u></u></b></div><span id="plnT">✈️</span><span id="plnM">$0</span></div>' : ''}<div id="plnMsg"></div>${pad}${card}</div>`,
        bind() {
          const s = plnSetup(V), cv = $('#plnCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.hudT = 0; s.hp0 = null; if (cv) cv.onpointerdown = e => { if (s.lkPid != null || (e.target.closest && e.target.closest('button,.pln-joy,.pln-pick,.pln-end'))) return; s.lkPid = e.pointerId; s.lx = e.clientX; s.ly = e.clientY; };
          on('plnAgain', lobby.start); on('plnLobby', lobby.toLobby); document.querySelectorAll('[data-plnsay]').forEach(b => (b.onclick = () => plnShout(PLN.SAY[+b.dataset.plnsay])));
          document.querySelectorAll('[data-plncg]').forEach(b => (b.onclick = () => { const k = b.dataset.plncg; sfx.tap(); plnSave(st => { const G = st.g; if (!G || G.ph !== 'pick') return false; const v = ((G.vote = G.vote || {})[me.id] || []).slice(), i = v.indexOf(k); if (i >= 0) v.splice(i, 1); else { v.push(k); if (v.length > 2) v.shift(); } G.vote[me.id] = v; }); }));
          on('plnCap', () => { sfx.tap(); plnSave(st => { const G = st.g; if (!G || G.ph !== 'pick') return false; G.cap = (G.cap || [])[0] === me.id ? [] : [me.id]; }); }); on('plnRdy', () => { sfx.tap(); plnSave(st => { const G = st.g; if (!G || G.ph !== 'pick') return false; (G.rdy = G.rdy || {})[me.id] = G.rdy[me.id] ? 0 : 1; }); });
          const j = $('#plnJoy'); if (j) { const mv = e => { const b = j.getBoundingClientRect(), jr = b.width * 0.34, dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, jr / (d || 1)), kn = $('#plnKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; const m = clamp((d - 5) / (jr - 5), 0, 1); s.joy = m > 0.05 ? { x: dx / d * m, y: dy / d * m } : null; }; j.onpointerdown = e => { e.preventDefault(); try { j.setPointerCapture(e.pointerId); } catch {} s.joyPid = e.pointerId; j.classList.add('on'); mv(e); }; j.onpointermove = e => { if (s.joyPid === e.pointerId) mv(e); }; }
          const ab = $('#plnAct'); if (ab) ab.onpointerdown = e => { e.preventDefault(); try { ab.setPointerCapture(e.pointerId); } catch {} s.actPid = e.pointerId; if (s.lkPid == null) { s.lkPid = e.pointerId; s.lx = e.clientX; s.ly = e.clientY; } plnPress(1); }; /* 按着大按钮也可以滑，一边做一边转头 */ const ob = $('#plnOff'); if (ob) ob.onpointerdown = e => { e.preventDefault(); plnDrop(); };
          if (g.ph === 'over' && fx.once('plnOver:' + g.seed)) { const R = g.res || {}; if (inG && R.m > store.get('plnBest', 0)) store.set('plnBest', R.m); if (R.ok) { sfx.big(); fx.confetti(); } else sfx.lose(); }
        },
      };
    },
  };
