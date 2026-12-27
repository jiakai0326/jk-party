  // ───────── 🧱 墙后有人：一边躲、一边猜着射，然后换边 ─────────
  // 一回合：① 跑（对面只能从墙上的小洞看到人闪过） ② 熄灯（躲的人选最后位置，射的人瞄） ③ 一枪一枪打（中 = 倒，没中 = 墙上多一个洞）
  // 房间里只存：第几回合 tn、aim / fire、几点开始、开枪后才写的最后位置 lk 和结果 res。阶段由时间自己算（wlPh），所以重开网页、慢网络都接得上。
  // 讯息（都会一直重送，掉了没关系）：'wlp' 躲的人在哪（熄灯后带 d，对面的手机不收） · 'wll' 锁住的位置（给房主） · 'wla' 准星和已经锁的落点（队友看得到） · 'wlm' 出局的人放的记号
  // 中不中只有一份算法（wlJudge，墙上的平面坐标，每个角色一样大），房主算一次写进房间。
  const WL = { I: 2, I1: 3.4, RUN: 5, GO: 1.6, DK: 4.4, DKT: 3.8, GAP: 1, FLY: 0.42, SHOW: 2.4, H: 3.3, BR: 0.07, SP: [2.8, 2, 1.2, 2.2], LIM: [0.42, 0.44, 0.8, 0.32], CAP: 9 };
  const WL_POSE = [['站', '🧍'], ['蹲', '🧎'], ['趴', '🛌'], ['侧身', '🚶']];
  // 每种姿势的形状（米，人在 0；趴着头朝 f 那边）：e = 椭圆 [中心 x, y, 半宽, 半高]，b = 方块 [x0, x1, y0, y1]。跟画面上的人一样，面积和高低配好，四种一样难打（test/t_wall.js 会算）
  const WL_SH = [
    { e: [0, 1.16, 0.31, 0.33], b: [-0.21, 0.21, 0, 0.95] },
    { e: [0, 0.7, 0.34, 0.29], b: [-0.3, 0.3, 0, 0.5] },
    { e: [0.33, 0.45, 0.28, 0.26], b: [-0.68, 0.42, 0, 0.27] },
    { e: [0, 1.56, 0.25, 0.38], b: [-0.21, 0.16, 0, 1.3] },
  ];
  const WL_Y = [[0.25, 0.21], [0.65, 0.48], [1.45, 0.31]]; // 电脑瞄多高：照四种姿势一样难打的比例
  function wlDist(p, f, x, y) { // 子弹离身体多远（米），0 = 打在身上
    const s = WL_SH[p] || WL_SH[0]; if (f < 0) x = -x; const e = s.e, b = s.b, q = Math.hypot((x - e[0]) / e[2], (y - e[1]) / e[3]), d1 = q <= 1 ? 0 : (q - 1) * Math.min(e[2], e[3]);
    return Math.min(d1, Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - y, 0, y - b[3])));
  }
  function wlJudge(lk, hp, shots, one) { // lk {谁: [x, 姿势, 朝哪]}，hp {谁: 几颗心}，shots [[谁, x, y]]。one = 中了就停。一枪最多中一个（最靠近中间的）
    const left = { ...hp }, out = [];
    for (const [by, x, y] of shots) {
      let hit = null, bd = 9, near = 9; for (const id of Object.keys(lk)) { if (!(left[id] > 0)) continue; const [px, p, f] = lk[id], d = wlDist(p, f, x - px, y); if (d < near) near = d; if (d <= WL.BR && Math.abs(x - px) < bd) { bd = Math.abs(x - px); hit = id; } }
      if (hit) left[hit]--; out.push({ by, x, y, hit, d: hit ? 0 : Math.round(Math.min(9, near) * 100) / 100 }); if (hit && one) break;
    }
    return { res: out, left };
  }
  const wlR2 = v => Math.round(v * 100) / 100, wlGet = () => (S && S.phase === 'play' && S.game === 'wall' && S.g) || null;
  const wlHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const wlHwOf = (mode, n) => (mode === 'team' ? [2, 2.2, 2.4, 2.8, 3.1][Math.min(4, n)] : mode === 'ffa' ? [2, 2.2, 2.4, 2.6, 2.8, 3][Math.min(5, n)] : 2); // 半面墙多宽：躲的人越多越宽
  const wlDark = G => (G.mode === 'team' ? WL.DKT : WL.DK), wlIntro = G => (G.tn === 1 || G.nm ? WL.I1 : WL.I);
  function wlPh(G, now) { // 现在是什么阶段
    if (G.st === 'fire') { const t = (now - G.fat) / 1000, n = G.res.length, end = 0.5 + n * WL.GAP; return { p: t < end ? 'fire' : 'show', t, end, l: 0, n: 1 }; }
    const e = Math.max(0, (now - G.at) / 1000), I = wlIntro(G), D = wlDark(G);
    if (e < I) return { p: 'in', t: e, l: I - e, n: I }; if (e < I + WL.RUN) return { p: 'run', t: e - I, l: I + WL.RUN - e, n: WL.RUN }; if (e < I + WL.RUN + D) return { p: 'dark', t: e - I, l: I + WL.RUN + D - e, n: D };
    return { p: 'lock', t: e - I, l: 0, n: 1 };
  }
  const wlWk = {}; // 每一局开始时墙上的洞：每台手机一样
  function wlBase(G) {
    const k = G.seed + ':' + G.w + ':' + G.rd; if (wlWk.k === k) return wlWk.v; const R = rng32(wlHash(k)), hw = G.hw, n = Math.round(hw * 1.5) + 2, v = [], Y = [0.26, 1.15, 0.62, 1.5, 0.4, 0.95, 1.3, 0.3];
    for (let i = 0; i < n; i++) { const x = -hw + 0.4 + (i + 0.5 + (R() - 0.5) * 0.6) * (hw * 2 - 0.8) / n; v.push([wlR2(x), wlR2(Y[(i + (G.w + G.rd) * 3) % 8] + (R() - 0.5) * 0.16), wlR2(0.16 + R() * 0.07)]); }
    wlWk.k = k; wlWk.v = v; return v;
  }
  const wlShown = G => (G.hl[G.w] || []).slice(-WL.CAP); // 还开着的子弹洞（更旧的已经补好）
  function wlSeen(G, x, p, f) { // 从墙上的洞看得到这个人吗？看得到就回传那个洞的 x
    for (const h of [...wlBase(G), ...wlShown(G)]) { const r = (h[2] || 0.12) * 0.7; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (wlDist(p, f, h[0] + a - x, h[1] + b) <= 0) return h[0]; }
    return null;
  }
  // 电脑（和断线的人）怎么跑：只看种子和时间，每台手机自己算都一样，换房主也不用交接
  const wlPc = new Map();
  function wlPath(G, id, t) {
    const k = G.seed + ':' + G.tn + ':' + id; let L = wlPc.get(k);
    if (!L) {
      const R = rng32(wlHash(k)), i = Math.max(0, G.hide.indexOf(id)), n = Math.max(1, G.hide.length); let x = wlR2(((i + 0.5) / n * 2 - 1) * (G.hw - 0.6)), p = Math.floor(R() * 4), f = R() < 0.5 ? 1 : -1, q = 0.1 + R() * 0.4; L = [[0, x, p, f], [q, x, p, f]];
      const go = (to, np) => { p = np; const lim = G.hw - WL.LIM[p]; to = clamp(to, -lim, lim); if (Math.abs(to - x) > 0.05) f = to > x ? 1 : -1; const d = Math.abs(to - x) / WL.SP[p]; L.push([q + 0.02, x, p, f]); q += d + 0.02; x = to; L.push([q, x, p, f]); q += 0.08 + R() * 0.45; L.push([q, x, p, f]); };
      const pick = () => { let r = R(); for (const [j, w] of [[0, 0.25], [1, 0.26], [2, 0.23]]) { if (r < w) return j; r -= w; } return 3; };
      while (q < WL.RUN - 0.2) { const far = (0.7 + R() * 1.9) * (R() < 0.5 ? 1 : -1); go(Math.abs(x + far) > G.hw - 0.35 ? x - far : x + far, R() < 0.45 ? pick() : p); }
      q = Math.max(q, WL.RUN + 0.2 + R() * 0.4); const r = R(), st = 0.4 + R() * (WL.GO - 0.4); go(r < 0.42 ? x + f * st : r < 0.8 ? x - f * st : x + (R() - 0.5) * 0.4, pick()); // 熄灯后最后一步
      if (wlPc.size > 60) wlPc.clear(); wlPc.set(k, L);
    }
    let a = L[0], b = L[L.length - 1]; if (t >= b[0]) return { x: b[1], p: b[2], f: b[3], mv: 0 };
    for (let i = 1; i < L.length; i++) if (L[i][0] > t) { a = L[i - 1]; b = L[i]; break; }
    const u = (Math.max(t, a[0]) - a[0]) / Math.max(0.001, b[0] - a[0]); return { x: a[1] + (b[1] - a[1]) * u, p: b[2], f: b[3], mv: Math.abs(b[1] - a[1]) > 0.02 ? 1 : 0 };
  }
  // ── 规则（只有房主写）──
  const wlOther = (G, id) => (G.pr[0] === id ? G.pr[1] : G.pr[0]), wlSide = (G, t) => G.ids.filter(id => G.team[id] === t), wlSum = (G, t) => wlSide(G, t).reduce((s, id) => s + Math.max(0, G.hp[id] || 0), 0);
  function wlTurn(G, now) { // 排好下一回合：谁躲、谁射几枪
    G.sn = {}; const add = (id, n) => { if (n > 0) { G.shoot.push(id); G.sn[id] = n; } }; G.shoot = [];
    if (G.mode === 'duel') { const h = G.pr[(G.tn + G.a) % 2]; G.hide = [h]; add(wlOther(G, h), 3); G.w = (G.tn + G.a) % 2; }
    else if (G.mode === 'ffa') { const s = G.ids[(G.tn - 1 + G.a) % G.ids.length]; G.hide = G.ids.filter(id => id !== s); add(s, 3); G.w = 0; }
    else { const t = (G.half + G.a + G.rd) % 2; G.hide = wlSide(G, t).filter(id => G.hp[id] > 0); wlSide(G, 1 - t).forEach(id => add(id, G.hp0[id] > 0 ? 1 : 0)); G.w = t; } // 一人一枪（人少的那队心比较多、枪比较少，这样刚好公平，test 会算）。被打倒的人也有最后一枪，先躲后躲才公平
    G.hl[G.w] = (G.hl[G.w] || []).slice(-WL.CAP - 3); G.st = 'aim'; G.at = now + 250; G.fat = 0; G.lk = null; G.res = null; G.g0 = null;
  }
  function wlRound(G) { G.rd++; G.half = 0; G.pn = 0; G.hl = {}; G.hp = { ...G.hpm }; G.hp0 = { ...G.hpm }; }
  function wlCommit(G, lk, aims, now) { // 锁好了：算中不中，写进房间
    if (G.ph !== 'play' || G.st !== 'aim') return false;
    const L = {}, shots = [], hp = {}; for (const id of G.hide) { const [x, p, f] = lk[id] || [0, 0, 1], q = [0, 1, 2, 3].includes(p) ? p : 0, lim = G.hw - WL.LIM[q]; L[id] = [wlR2(clamp(+x || 0, -lim, lim)), q, f < 0 ? -1 : 1]; hp[id] = G.mode === 'team' ? G.hp[id] : 1; }
    const mx = Math.max(...Object.values(G.sn)); for (let k = 0; k < mx; k++) for (const id of G.shoot) if (k < G.sn[id]) { const a = (aims[id] || [])[k] || [0, 0.8]; shots.push([id, wlR2(clamp(+a[0] || 0, -G.hw + 0.05, G.hw - 0.05)), wlR2(clamp(+a[1] || 0, 0.06, WL.H - 0.1))]); }
    const { res, left } = wlJudge(L, hp, shots, G.mode === 'duel'); G.g0 = { ...G.sc }; G.lk = L; G.res = res;
    for (const r of res) { G.nr[r.by] = wlR2((G.nr[r.by] || 0) + Math.min(3, r.d)); G.ns[r.by] = (G.ns[r.by] || 0) + 1; if (r.hit) { G.ko[r.by] = (G.ko[r.by] || 0) + 1; if (G.mode === 'duel') G.sc[r.by]++; if (G.mode === 'ffa') G.sc[r.by] += 2; } }
    if (G.mode === 'ffa') G.hide.forEach(id => { if (left[id] > 0) G.sc[id]++; }); if (G.mode === 'team') { G.hp1 = { ...G.hp }; Object.assign(G.hp, left); }
    G.hl[G.w] = [...(G.hl[G.w] || []), ...res.map(r => [r.x, r.y])]; G.st = 'fire'; G.fat = now + 300; G.nm = 0; return true;
  }
  const wlAvg = (G, id) => (G.nr[id] || 0) / Math.max(1, G.ns[id] || 0);
  function wlOver(st, G, now) { // 比完：排名、今晚分数
    G.ph = 'over';
    if (G.mode === 'team') { G.rank = G.ids.slice().sort((a, b) => (G.team[b] === G.winT) - (G.team[a] === G.winT) || (G.ko[b] || 0) - (G.ko[a] || 0) || wlAvg(G, a) - wlAvg(G, b)); awardTeam(st, wlSide(G, G.winT)); }
    else { if (G.T) G.rank = trnRank(G.T).map(r => r.id); else G.rank = G.ids.slice().sort((a, b) => (G.sc[b] || 0) - (G.sc[a] || 0) || (G.ko[b] || 0) - (G.ko[a] || 0) || wlAvg(G, a) - wlAvg(G, b)); G.win = G.rank[0]; award(st, G.rank); }
  }
  function wlNext(st, now) { // 打完这一回合：下一回合、下一局、或结束
    const G = st.g; if (G.ph !== 'play' || G.st !== 'fire') return false;
    if (G.mode === 'duel') {
      const [a, b] = G.pr, A = G.sc[a], B = G.sc[b]; if (G.tn - G.t0 < 2 * G.need + 18) { if ((G.tn - G.t0) % 2 === 0 || Math.max(A, B) < G.need || A === B) { G.tn++; wlTurn(G, now); return true; } }
      const w = A !== B ? (A > B ? 0 : 1) : wlAvg(G, a) <= wlAvg(G, b) ? 0 : 1; if (A === B) G.sc[G.pr[w]]++; // 打太久还是平手：平均射得比较近的赢
      if (G.T) return wlKoNext(st, G, w, now); wlOver(st, G, now); return true;
    }
    if (G.mode === 'ffa') { if (G.tn >= G.ids.length * G.laps) { wlOver(st, G, now); return true; } G.tn++; wlTurn(G, now); return true; }
    if (!G.half) { G.half = 1; G.tn++; wlTurn(G, now); return true; }
    const a = wlSum(G, 0), b = wlSum(G, 1); G.pn++; if (a && b && G.pn < 7) { G.half = 0; G.hp0 = { ...G.hp }; G.tn++; wlTurn(G, now); return true; } // 两边都躲过一次才看有没有人全倒
    let w = a === b ? -1 : a > b ? 0 : 1; if (w >= 0) G.rw[w]++; else if (G.rd >= G.need * 2 + 1) { const k = t => wlSide(G, t).reduce((s, id) => s + (G.ko[id] || 0), 0); w = k(0) === k(1) ? (G.seed % 2) : k(0) > k(1) ? 0 : 1; G.rw[w]++; }
    G.lw = w; if (Math.max(...G.rw) >= G.need || G.rd > G.need * 2 + 2) { G.winT = G.rw[0] >= G.rw[1] ? 0 : 1; wlOver(st, G, now); return true; }
    wlRound(G); G.nm = 1; G.tn++; wlTurn(G, now); return true;
  }
  // ── 🏆 单挑赛（1 对 1 选了、又超过两个人）：抽签淘汰，其他人看 ──
  function wlKoGo(st, G, now) { // 开始下一场；两个都是电脑的直接算
    for (let i = 0; i < 40; i++) {
      const m = trnReady(G.T)[0]; if (!m) { wlOver(st, G, now); return true; } trnStart(G.T, m.id);
      if (isBot(m.p[0]) && isBot(m.p[1])) { const w = Math.random() < 0.5 ? 0 : 1, pt = [0, 0]; pt[w] = G.need; pt[1 - w] = Math.floor(Math.random() * G.need); trnFrame(G.T, m.id, w, pt); continue; }
      G.mid = m.id; G.pr = m.p.slice(); G.pr.forEach(id => (G.sc[id] = G.nr[id] = G.ns[id] = 0)); G.rd++; G.hl = {}; G.a = Math.random() < 0.5 ? 0 : 1; G.tn++; G.t0 = G.tn; G.nm = 1; wlTurn(G, now); return true;
    }
    return true;
  }
  function wlKoNext(st, G, w, now) { const pt = G.pr.map(id => G.sc[id]); trnFrame(G.T, G.mid, w, pt); G.lm = [G.pr[w], G.pr[1 - w], pt[w], pt[1 - w]]; return wlKoGo(st, G, now); }
  // ── 这台手机 ──
  let wal = null; ['wlp', 'wla', 'wlm'].forEach(t => POS_T.add(t));
  const wlView = (G, id) => (G.hide.includes(id) || (G.team && G.team[id] != null && G.team[id] === G.team[G.hide[0]]) ? 'b' : 'f'); // b = 从墙后面看（躲的那边），f = 从前面看
  const wlMate = (G, id) => (G.mode === 'team' ? G.team[id] === G.team[G.shoot[0]] : G.shoot.includes(id)), wlN = id => esc(id === me.id ? '你' : pname(id));
  function wlStop() { if (!wal) return; gfxMkOff(wal); cancelAnimationFrame(wal.raf); removeEventListener('keydown', wal.kd); removeEventListener('keyup', wal.ku); wlOff3(); wal = null; }
  function wlOff3() { const r = wal && wal.r3; if (!r) return; wal.r3 = null; try { Object.values(r.ch).forEach(c => c.a.dispose()); r.own.forEach(o => o.dispose()); Object.values(r.tx).forEach(o => o.dispose()); r.fx.dispose && r.fx.dispose(); if (r.W) r.W.dispose(); r.renderer.dispose(); r.renderer.domElement.remove(); } catch (e) { console.error(e); } }
  function wlSetup(V) {
    const g = V.g, key = code + ':' + V.gid + ':' + g.seed; if (wal && wal.key === key) return wal; wlStop();
    const w = (wal = { key, canvas: document.createElement('canvas'), tn: 0, me: { x: 0, p: 0, f: 1, tx: 0 }, pos: {}, ps: {}, aim: { x: 0, y: 1, n: [], d: 0 }, aims: {}, marks: {}, H: { lk: {}, gl: [], bot: {}, last: {}, px: {} }, keys: {}, last: performance.now(), sent: 0, ev: {}, base: {}, lamp: 1, xr: 0, turn: null, shake: 0, slow: 0, zoom: 0, zx: 0, zy: 1, win: null, pt: null, sv: null, fe: 0, view: '' });
    w.canvas.className = 'wl2d';
    w.kd = e => { const k = (e.key || '').toLowerCase(); if (/^(arrow|a$|d$|w$|s$| $|[1-4]$)/.test(k)) { w.keys[k] = 1; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); } if (e.repeat) return; if (k === ' ') wlFire(); if (/^[1-4]$/.test(k)) wlPose(k - 1); };
    w.ku = e => { delete w.keys[(e.key || '').toLowerCase()]; }; addEventListener('keydown', w.kd); addEventListener('keyup', w.ku);
    const loop = () => { if (!wal || wal.key !== key) return; try { wlFrame(); } catch (e) { console.error(e); } if (wal && wal.key === key) wal.raf = requestAnimationFrame(loop); }; w.raf = requestAnimationFrame(loop);
    if (!window.__wlNo3d) cmLoad3().then(ok => { if (!wal || wal.key !== key) return; if (ok && window.THREE) wal.mk3 = wl3InitG(); else wal.no3d = 1; }); else w.no3d = 1;
    return w;
  }
  function wlNew(G) { // 新的一回合：站好、准星回中间
    const w = wal, i = Math.max(0, G.hide.indexOf(me.id)), n = Math.max(1, G.hide.length), x = ((i + 0.5) / n * 2 - 1) * (G.hw - 0.6);
    w.tn = G.tn; w.me = { x, p: 0, f: 1, tx: x, mv: 0 }; w.pos = {}; w.aims = {}; w.marks = {}; w.aim = { x: 0, y: 1, n: [], d: 0 }; w.H = { lk: {}, gl: [], bot: {}, last: {}, px: {} }; w.ev = {}; w.lock = null; w.pt = null; w.fe = 0; w.slow = 0; w.xr = 0; w.fall = {}; w.fa = {}; w.xrt = 0; w.hudK = '';
    const o = rel.get('wall:' + w.key + ':' + G.tn); if (o) { Object.assign(w.me, o.m); Object.assign(w.aim, o.a); if (o.l) w.lock = o.l; } // 重开网页：位置、已经锁的落点接着
  }
  const wlLive = (G, id) => { const p = wal.pos[id]; return p && performance.now() - p.at < 1500; };
  function wlPos(G, id, P) { // 躲的人现在在哪（这台手机看到的）
    if (G.lk) { const l = G.lk[id]; return l ? { x: l[0], p: l[1], f: l[2], mv: 0 } : null; } if (!G.hide.includes(id)) return null;
    if (id === me.id) return wal.me; const q = wal.pos[id]; if (!isBot(id) && (isOn(id) || wlLive(G, id))) { if (!q) return { x: ((G.hide.indexOf(id) + 0.5) / G.hide.length * 2 - 1) * (G.hw - 0.6), p: 0, f: 1, mv: 0 }; return q; }
    return wlPath(G, id, P.t - (P.p === 'in' ? 99 : 0));
  }
  function wlPose(p) { const G = wlGet(); if (!wal || !G || !G.hide.includes(me.id)) return; const P = wlPh(G, rNow()); if (P.p !== 'run' && P.p !== 'dark' && P.p !== 'in') return; const m = wal.me; if (m.p === p) return; m.p = p; const l = G.hw - WL.LIM[p]; m.tx = clamp(m.tx, -l, l); sfx.tap(); fx.vib && fx.vib(8); }
  function wlFire() { // 按开枪：把准星现在的位置锁成落点
    const G = wlGet(); if (!wal || !G || G.st !== 'aim' || !G.shoot.includes(me.id)) return; const P = wlPh(G, rNow()), a = wal.aim; if (P.p === 'run' || P.p === 'in') { if (!fx.once('wlEarly:' + wal.key + ':' + G.tn)) return; wlSay('先看他往哪边走', '熄灯了才可以开枪'); return; }
    if (P.p !== 'dark' || a.n.length >= G.sn[me.id]) return; a.n.push([wlR2(a.x), wlR2(a.y)]); if (a.n.length >= G.sn[me.id]) a.d = 1; sfx.flip(); fx.vib && fx.vib(12); wal.sent = 0; wal.hudK = '';
  }
  function wlSay(a, b, c) { const e = $('#wlSay'); if (!e) return; e.className = 'wl-say ' + (c || ''); e.innerHTML = `<b>${a}</b>${b ? `<small>${b}</small>` : ''}`; void e.offsetWidth; e.classList.add('on'); }
  function wlMsg(m) {
    const G = wlGet(); if (!wal || !G || m.id === me.id || m.tn !== G.tn || wal.tn !== G.tn || G.st !== 'aim') return; const H = wal.H, host = role === 'host';
    if (m.t === 'wlp' && G.hide.includes(m.id)) { if (host) H.last[m.id] = [m.x, m.p, m.f]; if (m.d && wlView(G, me.id) !== 'b') return; /* 熄灯之后的位置：对面的手机不收 */ const o = wal.pos[m.id] || (wal.pos[m.id] = { x: m.x }); Object.assign(o, { tx: m.x, p: m.p, f: m.f, at: performance.now() }); }
    if (m.t === 'wll' && host && G.hide.includes(m.id)) H.lk[m.id] = [m.x, m.p, m.f];
    if (m.t === 'wla' && G.shoot.includes(m.id) && (host || wlMate(G, me.id))) wal.aims[m.id] = m;
    if (m.t === 'wlm') wal.marks[m.id] = m;
  }
  // ── 房主：电脑、收集大家锁住的、写结果 ──
  function wlBotAim(G, id) { // 电脑射手：只用洞里看到的（谁、哪个洞、往哪边走）来猜，会猜错
    const H = wal.H, out = [], g = () => Math.random() + Math.random() + Math.random() - 1.5, last = {}; H.gl.forEach(q => (last[q.id] = q)); const L = Object.values(last).sort((a, b) => b.t - a.t), y = () => { let r = Math.random(); for (const [v, w] of WL_Y) { if (r < w) return v; r -= w; } return 0.65; };
    const c = L.length ? L[Math.floor(Math.random() * Math.min(L.length, 3))] : null, lead = Math.random() * 1.1; for (let k = 0; k < G.sn[id]; k++) { const q = G.mode === 'ffa' && L.length > 1 ? L[k % L.length] : c, wild = !q || Math.random() < 0.15; out.push([wlR2(clamp(wild ? (Math.random() * 2 - 1) * (G.hw - 0.3) : q.x + q.v * lead * (0.6 + k * 0.5) + g() * 0.75 + [0, -0.45, 0.45][k % 3] * (Math.random() < 0.5 ? 1 : -1), -G.hw + 0.2, G.hw - 0.2)), y()]); } return out;
  }
  function wlSave(k, f) { // 一定要存到；四秒没动静就再试一次（做两次也没关系：f 里面会看 tn）
    const w = wal, t = performance.now(); if (w.sv && w.sv.k === k && t - w.sv.t < 4000) return; w.sv = { k, t }; saveSure(st => (st.phase !== 'play' || st.game !== 'wall' || !st.g || st.g.seed !== +w.key.split(':').pop() ? false : f(st)));
  }
  function wlHost(G, now) {
    if (!wal || G.ph !== 'play' || wal.tn !== G.tn) return; const H = wal.H, P = wlPh(G, now), tn = G.tn;
    if (G.st === 'fire') { if (P.t > P.end + WL.SHOW) wlSave(tn + ':n', st => (st.g.tn === tn ? wlNext(st, rNow()) : false)); return; }
    if (P.p === 'run') for (const id of G.hide) { const q = wlPos(G, id, P); if (!q) continue; const x0 = H.px[id]; H.px[id] = q.x; if (x0 == null) continue; const s = wlSeen(G, q.x, q.p, q.f); if (s != null) { H.gl.push({ t: P.t, id, x: s, v: Math.abs(q.x - x0) < 0.02 ? 0 : q.x > x0 ? 1 : -1 }); if (H.gl.length > 80) H.gl.shift(); } }
    if (P.p === 'dark' || P.p === 'lock') for (const id of G.shoot) { // 电脑、断线的人：房主帮他瞄
      if (!isBot(id) && (isOn(id) || wal.aims[id])) continue; const b = H.bot[id] || (H.bot[id] = { n: wlBotAim(G, id), t: 0, at: 0.8 + Math.random() * 1.2, k: 0 }); while (b.k < b.n.length && P.t - WL.RUN > b.at + b.k * 0.7) b.k++;
      if (performance.now() - b.t > 250) { b.t = performance.now(); const l = b.n[Math.min(b.k, b.n.length - 1)], m = { t: 'wla', id, tn, x: l[0], y: l[1], n: b.n.slice(0, b.k), d: b.k >= b.n.length ? 1 : 0 }; wal.aims[id] = m; if (G.mode === 'team' && role === 'host') bcast(m); }
    }
    if (P.p !== 'lock') return; const over = (now - G.at) / 1000 - wlIntro(G) - WL.RUN - wlDark(G);
    const okH = G.hide.every(id => id === me.id || isBot(id) || !isOn(id) || H.lk[id]), okS = G.shoot.every(id => id === me.id || isBot(id) || !isOn(id) || (wal.aims[id] && wal.aims[id].d)); if (over < 0.25 || (over < 2.4 && !(okH && okS))) return;
    const lk = {}, am = {}, end = WL.RUN + wlDark(G);
    for (const id of G.hide) { if (id === me.id) { lk[id] = wal.lock || [wal.me.x, wal.me.p, wal.me.f]; continue; } const q = isBot(id) ? null : H.lk[id] || H.last[id]; if (q) lk[id] = q; else { const b = wlPath(G, id, end); lk[id] = [b.x, b.p, b.f]; } }
    for (const id of G.shoot) { const n = G.sn[id], a = id === me.id ? wal.aim : H.bot[id] ? { n: H.bot[id].n } : wal.aims[id]; if (!a) { am[id] = wlBotAim(G, id); continue; } am[id] = wlFill(G, a, n); }
    wlSave(tn + ':f', st => (st.g.tn === tn ? wlCommit(st.g, lk, am, rNow()) : false));
  }
  const wlFill = (G, a, n) => { const o = a.n.slice(0, n), s = [0, 0.5, -0.5, 1, -1, 1.5, -1.5]; for (let k = 0; o.length < n; k++) o.push([wlR2(clamp(a.x + s[k % 7], -G.hw + 0.1, G.hw - 0.1)), wlR2(a.y)]); return o; }; // 没按的：用准星现在的位置，多的往两边分一点
  // ── 每一格 ──
  function wlSend(G, P, t) { // 送我的位置 / 准星 / 锁住的；一直重送到开枪
    const w = wal, m = w.me; if (G.st !== 'aim') return; const hid = G.hide.includes(me.id), sh = G.shoot.includes(me.id); if (!hid && !sh) return;
    if (hid && P.p === 'lock' && !w.lock) { w.lock = [wlR2(m.x), m.p, m.f]; w.sent = 0; } if (sh && P.p === 'lock' && !w.aim.d) { w.aim.n = wlFill(G, w.aim, G.sn[me.id]); w.aim.d = 1; w.sent = 0; }
    if (t - w.sent < (P.p === 'lock' ? 140 : sh ? 160 : 100)) return; w.sent = t;
    if (hid) { if (P.p === 'lock') bcast({ t: 'wll', id: me.id, tn: G.tn, x: w.lock[0], p: w.lock[1], f: w.lock[2] }); else bcast({ t: 'wlp', id: me.id, tn: G.tn, x: wlR2(m.x), p: m.p, f: m.f, d: P.p === 'dark' ? 1 : 0 }); }
    if (sh && P.p !== 'in') bcast({ t: 'wla', id: me.id, tn: G.tn, x: wlR2(w.aim.x), y: wlR2(w.aim.y), n: w.aim.n, d: w.aim.d });
    rel.put('wall:' + w.key + ':' + G.tn, () => ({ m: { x: wlR2(m.x), tx: wlR2(m.tx), p: m.p, f: m.f, d0: m.d0 }, a: w.aim, l: w.lock }));
  }
  function wlMove(G, P, dt) { // 我在墙后走
    const w = wal, m = w.me; m.mv = 0; if (!G.hide.includes(me.id) || G.st !== 'aim' || (P.p !== 'run' && P.p !== 'dark')) return; const l = G.hw - WL.LIM[m.p], k = w.keys, dir = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0);
    if (dir) m.tx = m.x - dir * 0.6; m.tx = clamp(m.tx, -l, l); if (P.p === 'dark') { if (m.d0 == null) m.d0 = wlR2(m.x); m.tx = clamp(m.tx, m.d0 - WL.GO, m.d0 + WL.GO); } /* 熄灯后只能再走一小段，看洞才有用 */ /* 从墙后面看，画面的右边 = 墙的 -x：滑右就真的往右 */ const d = m.tx - m.x, v = WL.SP[m.p] * dt; if (Math.abs(d) < 0.015) return; m.f = d > 0 ? 1 : -1; m.x += Math.abs(d) <= v ? d : v * m.f; m.mv = Math.abs(d) > 0.04 ? 1 : 0;
  }
  function wlWin(G, W, H, back) { // 墙在画面的哪里：一米几像素、左上角是墙的哪里（镜头正对着墙，所以是直线换算）
    const land = W > H * 1.15, m = land ? Math.min((H - 8) / 4.7, W / (G.hw * 2 + 3)) : Math.min(W / (G.hw * 2 + 0.75), H * 0.47 / WL.H), yb = land ? H * 0.82 : Math.max(WL.H * m + 104, H * (0.585 + 0.075 * (wal.turn == null ? (back ? 1 : 0) : wal.turn))), z = 1 + wal.zoom * 0.1, M = m * z; // zoom：开枪时推近一点
    const fx0 = W / 2 + (back ? -1 : 1) * wal.zx * m, fy = yb - wal.zy * m; return { W, H, m: M, back, land, cx: fx0 + (W / 2 - fx0) * z, yb: fy + (yb - fy) * z };
  }
  const wlSx = (q, x) => q.cx + (q.back ? -x : x) * q.m, wlSy = (q, y) => q.yb - y * q.m;
  function wlFrame() {
    const G = wlGet(), w = wal; if (!G || !w) return; const t = performance.now(), raw = (t - w.last) / 1000, dt = Math.min(0.05, raw); w.last = t; if (!w.canvas.isConnected) return;
    if (w.tn !== G.tn) wlNew(G); const now = rNow(), P = wlPh(G, now), over = G.ph === 'over', back = wlView(G, me.id) === 'b';
    if (!over) { wlMove(G, P, dt); wlSend(G, P, t); } for (const id in w.pos) { const p = w.pos[id], d = p.tx - p.x; p.mv = Math.abs(d) > 0.03 ? 1 : 0; p.x += Math.abs(d) > 1.6 ? d : clamp(d, -4 * dt, 4 * dt); }
    if (G.st === 'aim' && P.p !== 'in' && !back && G.shoot.includes(me.id)) { const k = w.keys, a = w.aim, v = 2.6 * dt; a.x = clamp(a.x + ((k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0)) * v, -G.hw, G.hw); a.y = clamp(a.y + ((k.arrowup || k.w ? 1 : 0) - (k.arrowdown || k.s ? 1 : 0)) * v, 0.08, WL.H - 0.2); }
    wlEvents(G, P, back, over); w.slow = Math.max(0, w.slow - dt); w.shake = Math.max(0, w.shake - dt * 2.4); const lamp = over || w.xrt > t || (P.p !== 'dark' && P.p !== 'lock' && P.p !== 'fire') ? 1 : 0; w.lamp += (lamp - w.lamp) * Math.min(1, dt * (lamp ? 7 : 12)); w.zoom += ((P.p === 'fire' ? 1 : 0) - w.zoom) * Math.min(1, dt * 3.5);
    const xr = !back && (P.p === 'show' || (over && G.lk) || w.xrt > t) ? 1 : 0; w.xr += (xr - w.xr) * Math.min(1, dt * 7);
    const el = w.canvas, W = el.clientWidth, H = el.clientHeight; if (!W || !H) return; const q = (w.win = wlWin(G, W, H, back)); gfxMkGo(w); wlPaint(G);
    if (w.r3) wl3Draw(G, P, q, dt, raw, over); if (!w.r3 || w.r3.wm || gfxWait(w.r3)) wl2Draw(G, P, q, over); else if (w.c2) { w.c2 = 0; el.getContext('2d').clearRect(0, 0, el.width, el.height); }
    wlHud(G, P, q, back, over, t);
  }
  function wlEvents(G, P, back, over) { // 每个阶段开始时的字和声音；开枪时一枪一枪
    const w = wal, once = (k, f) => { if (w.ev[k]) return; w.ev[k] = 1; f(); }, hid = G.hide.includes(me.id), sh = G.shoot.includes(me.id), late = P.p === 'show' && P.t > P.end + 0.6;
    if (over) { w.fe = (G.res || []).length; for (const r of G.res || []) if (r.hit) w.fall[r.hit] = 1; return; }
    if (P.p === 'in') once('in', () => { sfx.whoosh(); const a = G.hide.length === 1 ? wlN(G.hide[0]) : '大家', T = G.mode === 'team' ? ['🔴 红队', '🔵 蓝队'] : null; w.sw = 1;
      if (hid) wlSay('轮到你躲', '左右滑 = 走，按下面换姿势', 'hide'); else if (sh) wlSay('轮到你射', G.sn[me.id] > 1 ? `你有 ${G.sn[me.id]} 枪，看洞里他往哪边走` : '你有 1 枪，看洞里他往哪边走', 'shoot'); else if (T) wlSay(back ? '你们队在躲' : '你们队在射', back ? '帮忙看着' : '你出局了：点墙放记号给队友', back ? 'hide' : 'shoot'); else wlSay(`${wlN(G.shoot[0])} 射 ${a}`, '看他们怎么猜'); });
    if (P.p === 'run') once('run', () => { sfx.go(); if (hid) wlSay('跑！', '对面从洞里看得到你', 'hide'); else wlSay('看洞！', '他往左还是往右？', 'shoot'); });
    if (P.p === 'dark') { once('dark', () => { sfx.whoosh(); if (hid) wlSay('熄灯了，看不到你', '只能在亮的那段里再走几步', 'hide'); else if (sh) wlSay('他现在在哪？', '拖准星，按开枪', 'shoot'); else wlSay('看不到了', ''); }); const n = Math.ceil(P.l); if (n <= 3 && n > 0) once('c' + n, () => { sfx.tick(); if (hid || sh) fx.vib && fx.vib(6); }); }
    if (P.p === 'lock') once('lock', () => { if (hid) { sfx.ok(); wlSay('锁住了，别动', '', 'hide'); } });
    if (G.st !== 'fire') return;
    G.res.forEach((r, i) => { const t0 = 0.5 + i * WL.GAP; if (P.t < t0) return; const old = P.t > t0 + 1.4; once('s' + i, () => { if (!old) { sfx.shoot(); w.zx = r.x; w.zy = r.y; w.shake = Math.max(w.shake, 0.35); if (w.r3) wl3Shot(r.by); } }); if (P.t >= t0 + WL.FLY) once('h' + i, () => wlImpact(G, r, i, old)); });
    if (P.p === 'show') once('show', () => { w.hudK = ''; if (late) return; const h = G.res.filter(r => r.hit), my = h.some(r => r.hit === me.id); if (!h.length) { sfx.ok(); wlSay(hid ? '全部没打中，安全！' : '全部没打中', G.mode === 'ffa' ? '活下来的每人 +1' : '', hid ? 'win' : ''); } else if (G.mode === 'ffa') wlSay(`打中 ${h.length} 个`, `${wlN(G.shoot[0])} +${h.length * 2}，活下来的 +1`, sh ? 'win' : my ? 'bad' : ''); });
  }
  function wlImpact(G, r, i, old) { // 子弹到了墙
    const w = wal; w.fe = Math.max(w.fe, i + 1); if (r.hit) { w.fall[r.hit] = 1; if (!old) w.fa[r.hit] = performance.now(); } if (old) { w.pk = ''; return; }
    if (w.r3) wl3Hit(G, r); w.shake = 1; w.hudK = ''; if (!r.hit) { sfx.hit(); fx.vib && fx.vib(14); wlSay(r.d < 0.22 ? '差一点！' : '没中', r.d < 0.22 ? `只差 ${Math.max(1, Math.round((r.d - WL.BR) * 100))} 厘米` : '', 'miss'); return; }
    const mine = r.hit === me.id, by = r.by === me.id; w.slow = 0.7; w.xrt = performance.now() + 700; (by || !mine ? sfx.big : sfx.lose)(); fx.vib && fx.vib(mine ? [40, 40, 90] : 30); const more = G.mode === 'team' && G.hp1 && G.hp1[r.hit] > 1 && G.hp[r.hit] > 0;
    wlSay(mine ? '你被打中了' : by ? '打中！' : `打中 ${wlN(r.hit)}`, more ? '还有一颗心' : mine ? `${wlN(r.by)} 猜到了` : by ? `${wlN(r.hit)} 倒下` : `${wlN(r.by)} 射的`, mine ? 'bad' : 'win');
  }
  // ── 墙的画（一张贴图：洞是挖空的，后面的人真的从洞里看得到）──
  function wlPoly(x, X, Y, r, sd) { const R = rng32(sd), n = 11; x.beginPath(); for (let i = 0; i < n; i++) { const a = (i + R() * 0.5) / n * 6.283, q = r * (0.86 + R() * 0.26); x[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); }
  function wlBrick(x, x0, y0, w, h, S, R, C, mo) { x.fillStyle = mo; x.fillRect(x0, y0, w, h); const bw = 0.36 * S, bh = 0.155 * S, g = Math.max(2, 0.018 * S); for (let j = 0, y = y0; y < y0 + h; y += bh, j++) for (let X = x0 - (j % 2 ? bw / 2 : 0); X < x0 + w; X += bw) { x.fillStyle = C[Math.floor(R() * C.length)]; x.beginPath(); x.roundRect ? x.roundRect(X + g / 2, y + g / 2, bw - g, bh - g, 3) : x.rect(X + g / 2, y + g / 2, bw - g, bh - g); x.fill(); x.fillStyle = 'rgba(255,240,220,.13)'; x.fillRect(X + g, y + g / 2 + 1, bw - g * 2, 2); } }
  const wlS = G => Math.min(230, 1320 / (G.hw * 2)); // 贴图一米几像素
  function wlBaseCv(G, back) { // 没有洞的墙：前面 = 老店屋的灰泥、花砖、露出来的红砖；后面 = 暗的砖和木条
    const k = G.seed + ':' + G.w + ':' + G.rd + (back ? 'b' : 'f'); if (wal.base[k]) return wal.base[k]; if (Object.keys(wal.base).length > 3) wal.base = {};
    const S = wlS(G), W = Math.round(G.hw * 2 * S), H = Math.round(WL.H * S), c = document.createElement('canvas'), R = rng32(wlHash(k)); c.width = W; c.height = H; const x = c.getContext('2d');
    if (back) {
      wlBrick(x, 0, 0, W, H, S, R, ['#6d5270', '#64496a', '#765a74', '#5c4464'], '#33253f');
      for (let i = 0; i <= 4; i++) { const X = W * i / 4 - 0.05 * S; x.fillStyle = '#7d5a46'; x.fillRect(X, 0, 0.1 * S, H); x.fillStyle = 'rgba(255,220,170,.2)'; x.fillRect(X, 0, 3, H); x.fillStyle = 'rgba(20,8,24,.35)'; x.fillRect(X + 0.1 * S, 0, 5, H); }
      x.fillStyle = '#8a6450'; x.fillRect(0, H - 0.12 * S, W, 0.12 * S); x.fillStyle = 'rgba(255,220,170,.2)'; x.fillRect(0, H - 0.12 * S, W, 3);
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(24,14,48,.5)'); g.addColorStop(0.5, 'rgba(24,14,48,.05)'); g.addColorStop(1, 'rgba(24,14,48,.35)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    } else {
      const P = G.mode === 'team' ? (G.w ? 1 : 0) : (G.w + G.rd + G.seed) % 4, [a, b, t1, t2] = [['#f6c9a4', '#dd8d74', '#c9483f', '#fbe6c8'], ['#a9d8d6', '#5fa3b4', '#2b5fa8', '#f2ead2'], ['#f7e0a6', '#e0ac62', '#2f8f83', '#fbeccb'], ['#e8c2dc', '#b27cb8', '#7a3f8c', '#f8e6ea']][P];
      let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,250,235,.10)' : 'rgba(80,30,50,.06)'; const s = 4 + R() * 26; x.beginPath(); x.ellipse(R() * W, R() * H, s, s * 0.5, R() * 3, 0, 7); x.fill(); }
      x.save(); x.globalAlpha = 0.2; x.fillStyle = t1; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.round(1.05 * S)}px "Noto Sans SC","Microsoft YaHei",sans-serif`; x.fillText(['茶室', '冰室', '杂货', '戏院'][(G.w + G.rd + G.seed) % 4], W / 2, H * 0.37); x.restore();
      for (let i = 0; i < 4; i++) { const X = W * (i + 0.2 + R() * 0.6) / 4, Y = H * (0.12 + R() * 0.5), r = (0.24 + R() * 0.26) * S; x.save(); wlPoly(x, X, Y, r, i * 77 + G.seed); x.lineWidth = 0.05 * S; x.strokeStyle = 'rgba(255,248,230,.75)'; x.stroke(); x.clip(); wlBrick(x, X - r * 1.2, Y - r * 1.2, r * 2.4, r * 2.4, S, R, ['#cf7355', '#c4634a', '#d98566', '#b95a48'], '#8c4a44'); const q = x.createLinearGradient(0, Y - r, 0, Y); q.addColorStop(0, 'rgba(50,16,40,.5)'); q.addColorStop(1, 'rgba(50,16,40,0)'); x.fillStyle = q; x.fillRect(X - r * 1.2, Y - r * 1.2, r * 2.4, r * 1.2); x.restore(); }
      const T = G.hw * 2 / Math.round(G.hw * 2 / 0.34) * S, y0 = H - 2 * T; for (let j = 0; j < 2; j++) for (let X = 0, i = 0; X < W - 2; X += T, i++) { const o = (i + j) % 2, Y = y0 + j * T; x.fillStyle = o ? t2 : t1; x.fillRect(X, Y, T, T); x.fillStyle = o ? t1 : t2; x.save(); x.translate(X + T / 2, Y + T / 2); for (let n = 0; n < 4; n++) { x.rotate(Math.PI / 2); x.beginPath(); x.ellipse(0, T * 0.21, T * 0.09, T * 0.17, 0, 0, 7); x.fill(); } x.fillStyle = '#ffcf5a'; x.beginPath(); x.arc(0, 0, T * 0.09, 0, 7); x.fill(); x.restore(); x.strokeStyle = 'rgba(40,20,50,.28)'; x.lineWidth = 2; x.strokeRect(X + 1, Y + 1, T - 2, T - 2); }
      x.fillStyle = t1; x.fillRect(0, y0 - 0.07 * S, W, 0.07 * S); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, y0 - 0.07 * S, W, 3);
      g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(48,22,80,.45)'); g.addColorStop(0.22, 'rgba(48,22,80,.06)'); g.addColorStop(0.75, 'rgba(48,22,80,.08)'); g.addColorStop(1, 'rgba(48,22,80,.4)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
    return (wal.base[k] = c);
  }
  function wlPunch(x, S, X, Y, r, sd, back) { // 一个洞：剥落的边、裂痕、挖空
    const R = rng32(sd); x.strokeStyle = back ? 'rgba(20,8,28,.55)' : 'rgba(84,34,46,.5)'; x.lineWidth = Math.max(1.5, 0.012 * S); for (let i = 0; i < 6; i++) { const a = R() * 6.283; let q = r * 1.1, px = X + Math.cos(a) * q, py = Y + Math.sin(a) * q; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 3; k++) { q += r * (0.25 + R() * 0.3); const b = a + (R() - 0.5) * 0.6; x.lineTo(X + Math.cos(b) * q, Y + Math.sin(b) * q); } x.stroke(); }
    wlPoly(x, X, Y, r * 1.42, sd + 5); x.fillStyle = back ? '#8f7690' : '#fff0d8'; x.fill(); wlPoly(x, X + r * 0.04, Y + r * 0.06, r * 1.2, sd + 9); x.fillStyle = back ? '#4a3350' : '#a85c4c'; x.fill();
    x.globalCompositeOperation = 'destination-out'; wlPoly(x, X, Y, r, sd); x.fillStyle = '#000'; x.fill(); x.globalCompositeOperation = 'source-over'; wlPoly(x, X, Y, r, sd); x.lineWidth = 0.022 * S; x.strokeStyle = back ? 'rgba(24,10,34,.8)' : 'rgba(70,24,36,.75)'; x.stroke();
  }
  const wlVis = G => { const L = G.hl[G.w] || []; return G.st === 'fire' ? Math.max(0, L.length - G.res.length + (wal.fe || 0)) : L.length; }; // 现在看得到几个子弹洞（还没飞到的先不画）
  function wlPaint(G) { // 换回合：两面各重画一次（分两格）；开枪：只多挖一个洞
    const w = wal, S = wlS(G), k = G.seed + ':' + G.tn + ':' + G.w + ':' + G.rd, L = G.hl[G.w] || [], n = wlVis(G), sd = q => wlHash(q[0] + ',' + q[1]);
    if (w.pk !== k) { w.pk = k; w.pq = ['f', 'b']; if (wlView(G, me.id) === 'b') w.pq.reverse(); w.fz = w.fz || {}; w.pn = 0; }
    const put = (sf, q, r) => { const x = w.fz[sf].getContext('2d'); wlPunch(x, S, (sf === 'b' ? G.hw - q[0] : G.hw + q[0]) * S, (WL.H - q[1]) * S, r * S, sd(q), sf === 'b'); if (w.r3) w.r3.tx[sf].needsUpdate = true; };
    if (w.pq.length) {
      const sf = w.pq.shift(), b = wlBaseCv(G, sf === 'b'); let c = w.fz[sf]; if (!c || c.width !== b.width) { c = w.fz[sf] = document.createElement('canvas'); c.width = b.width; c.height = b.height; if (w.r3) wl3Tex(sf); } const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0);
      L.slice(0, Math.max(0, n - WL.CAP)).forEach(q => { const X = (sf === 'b' ? G.hw - q[0] : G.hw + q[0]) * S, Y = (WL.H - q[1]) * S, r = 0.17 * S; x.save(); x.translate(X, Y); x.rotate((sd(q) % 100 - 50) / 160); x.fillStyle = sf === 'b' ? '#a98a68' : '#fff4dc'; x.strokeStyle = 'rgba(60,24,40,.35)'; x.lineWidth = 2; x.fillRect(-r, -r * 0.8, r * 2, r * 1.6); x.strokeRect(-r, -r * 0.8, r * 2, r * 1.6); x.fillStyle = 'rgba(60,24,40,.45)'; for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) x.fillRect(a * r * 0.8 - 2, d * r * 0.6 - 2, 4, 4); x.restore(); }); // 补好的洞
      wlBase(G).forEach(q => put(sf, q, q[2])); L.slice(Math.max(0, n - WL.CAP), n).forEach(q => put(sf, q, 0.13)); w.pd = { ...(w.pd || {}), [sf]: n }; if (w.r3) w.r3.tx[sf].needsUpdate = true; if (sf === 'f') wlGlow(G, n); return;
    }
    for (const sf of ['f', 'b']) if (w.pd[sf] < n) { L.slice(w.pd[sf], n).forEach(q => put(sf, q, 0.13)); w.pd[sf] = n; if (sf === 'f') wlGlow(G, n); }
  }
  function wlGlow(G, n) { // 灯光从洞里漏出来（另外一张小图，熄灯就淡掉）
    const w = wal, S = 48, c = w.gl || (w.gl = document.createElement('canvas')); c.width = Math.round(G.hw * 2 * S); c.height = Math.round(WL.H * S); const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter';
    [...wlBase(G), ...(G.hl[G.w] || []).slice(Math.max(0, n - WL.CAP), n)].forEach(q => { const X = (G.hw + q[0]) * S, Y = (WL.H - q[1]) * S, r = (q[2] || 0.13) * S * 3.4, g = x.createRadialGradient(X, Y, r * 0.2, X, Y, r); g.addColorStop(0, 'rgba(255,190,96,0)'); g.addColorStop(0.1, 'rgba(255,180,90,.05)'); g.addColorStop(0.17, 'rgba(255,176,86,.42)'); g.addColorStop(0.45, 'rgba(255,140,60,.13)'); g.addColorStop(1, 'rgba(255,110,40,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); }); if (w.r3) w.r3.tx.g.needsUpdate = true;
  }
  // ── 姿势（跟 WL_SH 一样大；每个角色都一样高）──
  const WL_SC = [[1, 1], [1, 1], [1, 0.75], [0.68, 1.3]];
  function wlAnims() { if (typeof CHX_AN !== 'object' || CHX_AN.wlcr) return;
    CHX_AN.wlcr = { d: 2.4, loop: 1, m: 'scared', f(p, k, t, d) { CHX_AN.sit.f(p, k, t, d); p.Ly = p.Ry = -0.3; p.Lx = p.Rx = 0.3; p.Lz = p.Rz = 0.5; p.sq = 0.8 + Math.sin(k * chxTau) * 0.008; } };
    CHX_AN.wlcw = { d: 0.5, loop: 1, cyc: 0.5, m: 'scared', f(p, k, t, d) { CHX_AN.walk.f(p, k, t, d); p.hy -= 0.13; p.ca = 0.3; p.na = -0.2; p.sq = 0.8; } };
    CHX_AN.wlpr = { d: 2.6, loop: 1, m: 'scared', f(p, k, t, d) { CHX_AN.crawl.f(p, 0.03 * Math.sin(k * chxTau), t, d); } };
    CHX_AN.wlam = { d: 2.6, loop: 1, m: 'focus', f(p, k, t, d) { CHX_AN.aim.f(p, k, t, d); const b = Math.sin(k * chxTau) * 0.012; p.Rx = 1; p.Ry = 0.1 + b; p.Rz = 0.5; p.Re = 0.2; p.Lx = 0.12; p.Ly = -0.42; p.Lz = 0.2; p.Le = 0.3; p.Ll = 0; } }; // 一只手伸到旁边拿枪：从背后看得到
    CHX_AN.wlst = { d: 0.3, m: 'focus', f(p, k, t, d) { CHX_AN.wlam.f(p, 0, t, d); const r = chxKf(k, [0, 0, 0.16, 1, 0.5, -0.12, 1, 0]); p.Ry += r * 0.3; p.Rz -= r * 0.2; p.ca -= r * 0.2; p.na -= r * 0.12; p.hz = -r * 0.03; p.sq = 1 - r * 0.04; } };
    CHX_AN.wlsd = { d: 2.2, loop: 1, m: 'scared', f(p, k, t, d) { CHX_AN.idle.f(p, k, t, d); const b = Math.sin(k * chxTau) * 0.02; p.Ly = p.Ry = 0.86 + b; p.Lx = p.Rx = 0.06; p.Lz = p.Rz = 0.04; p.Fw = p.Gw = 0; p.Fx = p.Gx = 0; p.na = -0.06; } };
  }
  const wlAn = (p, mv) => [mv ? 'run' : 'idle', mv ? 'wlcw' : 'wlcr', mv ? 'crawl' : 'wlpr', 'wlsd'][p];
  // ── 3D ──
  function* wl3InitG() { // 夜里的老街：两排店屋，中间一面墙。一格做一点
    const w = wal, T = THREE, G = wlGet(); if (!G) return; let rd; try { rd = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { w.no3d = 1; return; } w.mkR = rd; rd.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); yield;
    wlAnims(); const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 260), hw = G.hw, own = [], keep = o => (own.push(o), o), r = { renderer: rd, scene: sc, cam, own, ch: {}, tx: {}, m: {}, T }; yield;
    const th = { ...WK_THEMES.market, wet: 0 }, X = hw + 1.1, items = [];
    for (let i = -2; i <= 2; i++) { items.push(['shophouse', i * 4.75 + 1.2, -19, 0, { seed: 3 + i }]); items.push(['shophouse', i * 4.75 - 1.2, 19, Math.PI, { seed: 9 + i }]); }
    items.push(['lamppost', -X - 0.9, 1.5, 0.4, {}], ['lamppost', X + 0.9, -1.5, Math.PI, {}], ['crate', X + 0.1, 0.9, 0.3, {}], ['crate', X + 0.7, 1.5, -0.2, {}], ['barrel', -X, 0.8, 0, {}], ['plasticstool', -X - 0.2, 2.4, 0.5, {}], ['trashcan', X + 1.6, 1, 0, {}], ['cone', X + 0.2, 3, 0, {}], ['barrel', X, -1, 0, {}], ['crate', -X - 0.1, -1, 0.2, {}], ['gastank', -X - 0.8, -0.8, 0, {}], ['planter', X + 0.8, -0.9, 0, {}], ['sandbags', -1.15, 4.7, 0, {}], ['sandbags', 1.15, 4.7, 0, {}], ['scooter', -X - 1.9, 3.4, 0.9, {}], ['scooter', X + 1.9, -3.2, -0.8, {}]);
    r.W = yield* wkMapG(sc, rd, th, { seed: 7, size: 26, items, belt: false, shadowR: 13, ground: { w: 44, d: 46 } }); yield;
    const box = (W, H, D, c, x, y, z, o) => { const m = new T.Mesh(keep(new T.BoxGeometry(W, H, D)), wkMat(c, o)); m.position.set(x, y, z); m.castShadow = true; sc.add(m); return m; }, wd = hw * 2;
    for (const s of [-1, 1]) { box(0.34, WL.H + 0.3, 0.46, 0x3f6f86, s * (hw + 0.17), (WL.H + 0.3) / 2, 0); box(0.44, 0.16, 0.56, 0xf3e2c0, s * (hw + 0.17), WL.H + 0.38, 0); box(0.44, 0.22, 0.56, 0x2c4f66, s * (hw + 0.17), 0.11, 0); } yield;
    box(wd, 0.2, 0.36, 0xf3e2c0, 0, WL.H + 0.1, 0); box(wd + 0.1, 0.1, 0.5, 0xc9583f, 0, WL.H + 0.25, 0); yield;
    const bulb = new T.InstancedMesh(keep(new T.SphereGeometry(0.055, 8, 6)), keep(new T.MeshBasicMaterial({ color: 0xffe2a0 })), Math.round(wd / 0.42)), o4 = new T.Matrix4(); for (let i = 0; i < bulb.count; i++) bulb.setMatrixAt(i, o4.makeTranslation(-hw + (i + 0.5) * wd / bulb.count, WL.H - 0.07 - Math.sin((i % 5) / 4 * Math.PI) * 0.07, 0.24)); bulb.frustumCulled = false; sc.add(bulb); yield;
    // 墙后的房间：暖色的墙纸，灯一熄就全黑
    const rc = document.createElement('canvas'); rc.width = rc.height = 256; { const x = rc.getContext('2d'), g = x.createRadialGradient(128, 90, 10, 128, 128, 190); g.addColorStop(0, '#ffdf96'); g.addColorStop(0.55, '#ffb95e'); g.addColorStop(1, '#d9752f'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.fillStyle = 'rgba(190,90,40,.14)'; for (let i = 0; i < 16; i += 2) x.fillRect(i * 16, 0, 16, 256); }
    const rt = keep(new T.CanvasTexture(rc)); rt.colorSpace = T.SRGBColorSpace; r.m.room = keep(new T.MeshBasicMaterial({ map: rt, fog: false })); r.room = new T.Mesh(keep(new T.PlaneGeometry(wd + 1.6, WL.H + 0.4)), r.m.room); r.room.position.set(0, WL.H / 2, -1.5); sc.add(r.room); yield;
    r.m.shade = keep(new T.MeshBasicMaterial({ color: 0x05040c, transparent: true, opacity: 0, fog: false, depthWrite: false })); r.shade = new T.Mesh(keep(new T.PlaneGeometry(wd, WL.H)), r.m.shade); r.shade.position.set(0, WL.H / 2, -0.09); r.shade.renderOrder = 3; sc.add(r.shade); // 熄灯：洞后面盖一层黑
    r.geo = keep(new T.PlaneGeometry(wd, WL.H)); for (const sf of ['f', 'b']) { r.m[sf] = keep(new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.02, fog: false })); const m = new T.Mesh(r.geo, r.m[sf]); m.position.set(0, WL.H / 2, sf === 'f' ? 0.05 : -0.05); if (sf === 'b') m.rotation.y = Math.PI; m.renderOrder = 5; sc.add(m); r[sf] = m; } yield;
    w.fz = w.fz || {}; wal.pk = ''; for (const sf of ['f', 'b']) { const b = wlBaseCv(G, sf === 'b'); yield; if (!w.fz[sf]) { const c = (w.fz[sf] = document.createElement('canvas')); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); } r.tx[sf] = wl3Tx(w.fz[sf]); r.m[sf].map = r.tx[sf]; yield; }
    if (!w.gl) wlGlow(G, wlVis(G)); r.tx.g = wl3Tx(w.gl); r.m.g = keep(new T.MeshBasicMaterial({ map: r.tx.g, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); r.g = new T.Mesh(r.geo, r.m.g); r.g.position.set(0, WL.H / 2, 0.07); r.g.renderOrder = 6; sc.add(r.g); yield;
    r.fx = wkFx(sc, { max: 220 }); yield; const bg = keep(new T.BoxGeometry(0.09, 0.09, 1)); bg.translate(0, 0, -0.5); r.bul = new T.Mesh(bg, keep(new T.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, fog: false }))); r.bul.visible = false; r.bul.renderOrder = 8; r.bul.frustumCulled = false; r.head = new T.Mesh(keep(new T.SphereGeometry(0.11, 10, 8)), keep(new T.MeshBasicMaterial({ color: 0xfff6d8, fog: false }))); r.head.visible = false; r.head.renderOrder = 8; sc.add(r.bul, r.head); yield;
    r.gun = keep(wlGun(T)); for (const id of G.ids) { wl3Man(r, G, id); yield; } r.wm = []; sc.traverse(o => { if (o.isMesh || o.isSprite || o.isPoints) { r.wm.push(o); o.layers.mask = 0; } }); r.v = new T.Vector3(); rd.jkSoft().domElement.className = 'wl3d';
    if (wal !== w) return; w.r3 = r; w.pk = ''; const cv = $('#wlCv'); if (cv) cv.insertBefore(rd.domElement, cv.firstChild);
  }
  const wl3Tx = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  function wl3Tex(sf) { const r = wal.r3; r.tx[sf].dispose(); r.tx[sf] = wl3Tx(wal.fz[sf]); r.m[sf].map = r.tx[sf]; }
  function wlGun(T) { // 玩具枪：几个方块合成一个
    const P = [], N = [], C = [], c = new T.Color(); for (const [w, h, d, x, y, z, k] of [[0.1, 0.15, 0.42, 0, 0.05, 0.16, 0xffa64d], [0.07, 0.08, 0.34, 0, 0.09, 0.5, 0x3f4a78], [0.12, 0.12, 0.08, 0, 0.09, 0.7, 0xffd45a], [0.07, 0.17, 0.09, 0, -0.07, 0.03, 0x3f4a78], [0.05, 0.07, 0.16, 0, 0.17, 0.16, 0x6fe0ff]]) { const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(k); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); g.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  function wl3Man(r, G, id) { const T = THREE, a = chx3(id, { h: 1.5, even: true, ring: false, team: G.team ? G.team[id] : null }), g = new T.Group(), gun = new T.Mesh(r.gun, wkMat(0xffffff, { vertexColors: true })); gun.visible = false; gun.scale.setScalar(1.5); a.hr.add(gun); g.add(a.g); g.visible = false; r.scene.add(g); return (r.ch[id] = { a, g, gun, sx: 1, sy: 1, ry: 0, an: '' }); }
  function wl3Shot(by) { const r = wal.r3, c = r.ch[by]; if (!c || !c.gun.visible) return; c.gun.getWorldPosition(r.v); r.fx.spark(r.v.x, r.v.y + 0.1, r.v.z - 0.6, { n: 7, c: 0xffe27a, s: 0.5 }); r.fx.smoke(r.v.x, r.v.y + 0.1, r.v.z - 0.6, { n: 3, s: 0.25, c: 0xfff0d8 }); c.a.set('wlst', { once: 1, then: 'wlam', t: 0 }); }
  function wl3Hit(G, h) { const r = wal.r3, z = wlView(G, me.id) === 'b' ? -0.25 : 0.25; r.fx.hit(h.x, h.y, z, { c: h.hit ? 0xff5a6a : 0xffd84a }); r.fx.smoke(h.x, h.y, z, { n: 7, s: 0.42, c: 0xf0dcc4 }); r.fx.spark(h.x, h.y, z, { n: h.hit ? 16 : 8, c: h.hit ? 0xff8a9a : 0xffc27a }); }
  const wlGap = G => Math.min(1.5, (G.hw + 0.3) * 2 / 2.03 / G.shoot.length), WL_Z = 6.6; // 射的人站在镜头前面，低一点，不可以挡住墙
  function wl3Draw(G, P, q, dt, raw, over) {
    const w = wal, r = w.r3, T = r.T, el = r.renderer.domElement, t = performance.now(), sd = dt * (w.slow > 0 ? 0.35 : 1); if (r.W0 !== q.W || r.H0 !== q.H) { r.W0 = q.W; r.H0 = q.H; r.renderer.setSize(q.W, q.H, false); }
    if (wkAuto(r.W, r.renderer, raw) === '2d' && !window.__wlKeep3d) { fx.toast && fx.toast('手机有点慢，换成平面画面'); wlOff3(); w.no3d = 1; return; }
    // 镜头：换边时绕过墙
    const to = q.back ? 1 : 0; if (w.turn == null) w.turn = to; w.turn += clamp(to - w.turn, -dt * 1.15, dt * 1.15); const u = w.turn * w.turn * (3 - 2 * w.turn), A = u * Math.PI, D = 13, cy = 3.6, sk = w.shake * w.shake * 5, ox = Math.sin(t * 0.071) * sk, oy = Math.cos(t * 0.093) * sk, k = 1 / D; r.cam.position.set(Math.sin(A) * D, cy, Math.cos(A) * D); r.cam.rotation.set(0, A, 0); r.cam.updateMatrixWorld();
    const cx = q.cx + ox, yb = q.yb + oy; r.cam.projectionMatrix.makePerspective(-cx / q.m * k, (q.W - cx) / q.m * k, (yb / q.m - cy) * k, ((yb - q.H) / q.m - cy) * k, 1, 260); r.cam.projectionMatrixInverse.copy(r.cam.projectionMatrix).invert();
    const L = w.lamp, mid = u > 0.02 && u < 0.98; r.m.room.color.setRGB(0.02 + L * 0.98, 0.015 + L * 0.985, 0.04 + L * 0.96); r.m.shade.opacity = q.back || w.xr > 0.05 ? 0 : 1 - L; r.shade.visible = r.m.shade.opacity > 0.01; r.m.g.opacity = L * (1 - w.xr * 0.8); const fl = 0.62 + L * 0.38; r.m.f.color.setRGB(fl, fl * 0.97, fl * 1.03); r.m.b.color.setRGB(0.72 + L * 0.28, 0.72 + L * 0.28, 0.86 + L * 0.14); r.m.f.opacity = 1 - w.xr * 0.86; r.g.visible = r.f.visible = u < 0.5; r.b.visible = !r.f.visible;
    const show = P.p === 'show' || over, dark = P.p === 'dark' || P.p === 'lock';
    if (r.wm && !r.renderer.jkWait) { // 第一次画：一格只多送几块上显卡（一次全部送，会停住一下）。还没送完先藏着，看平面的画面
      for (let i = 0; i < 4 && r.wm.length; i++) r.wm.pop().layers.mask = 1; if (!r.wm.length) r.wm = null; el.style.visibility = r.wm ? 'hidden' : ''; r.renderer.setScissorTest(!!r.wm); if (r.wm) r.renderer.setScissor(0, 0, 4, 4); /* 藏着的时候只画一个小角，不要白白画整张 */ }
    for (const id of G.ids) {
      const c = r.ch[id] || wl3Man(r, G, id), h = G.hide.includes(id), si = G.shoot.indexOf(id); let vis = false;
      if (h) {
        const o = wlPos(G, id, P); if (o) { // 熄灯后，从前面看的手机一律不画躲的人
          vis = q.back && !mid ? true : show ? true : G.st === 'fire' ? !!w.fall[id] : !dark && L > 0.25; const down = w.fall[id] && !(G.mode === 'team' && G.hp[id] > 0), an = down ? 'ko' : w.fall[id] && t - (w.fa[id] || 0) < 450 ? 'hit' : show && !w.fall[id] ? 'cheer' : wlAn(o.p, o.mv), pose = down || an === 'cheer' ? 0 : o.p;
          if (c.an !== an) { c.an = an; const fly = down && !w.fa[id]; c.a.set(an, down ? (fly ? { t: 9 } : { t: 0 }) : undefined); } const S = WL_SC[pose], e = Math.min(1, dt * 14); c.sx += (S[0] - c.sx) * e; c.sy += (S[1] - c.sy) * e;
          let ry = pose === 2 || pose === 3 || (o.mv && pose !== 2) ? o.f * Math.PI / 2 : q.back ? 0.25 * o.f : 0; if (an === 'cheer' || down) ry = q.back ? Math.PI : 0; let d = ry - c.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); c.ry += d * e; c.g.position.set(o.x, 0, q.back && id === me.id ? -0.56 : -0.3 - (G.hide.indexOf(id) % 3) * 0.1); /* 我站在最靠近镜头的地方，不会被队友挡住 */ c.g.scale.set(c.sx, c.sy, q.back ? (pose === 3 ? 0.8 : 1) : 0.32 + w.xr * 0.5); /* 从前面看：人压扁一点，头和手才不会穿出墙；墙变透明才变回来 */ c.a.g.rotation.y = c.ry; c.a.g.position.set(0, 0, 0); c.gun.visible = false;
        }
      } else if (si >= 0 && !q.back) { // 射的人：背对镜头，站在沙包后面
        vis = true; const n = G.shoot.length, a = id === me.id ? w.aim : w.aims[id], x = (si - (n - 1) / 2) * wlGap(G); if (c.an !== 'aim') { c.an = 'aim'; c.a.set('wlam'); } const ax = a && (id === me.id || wlMate(G, me.id) || G.st === 'fire') ? a.x : 0; c.sx = c.sy = 1; c.g.scale.set(0.92, 0.92, 0.92); c.g.position.set(x, 0, WL_Z); c.ry = Math.atan2(ax - x, -WL_Z) - 0.3; c.a.g.rotation.y = c.ry; c.gun.visible = true;
      }
      if (r.wm) vis = true;
      c.g.visible = vis; if (vis && c.an) c.a.tick(sd); if (vis && c.gun.visible) { const a = id === me.id ? w.aim : w.aims[id]; r.v.set(a ? a.x : 0, a ? a.y : 0.9, 0); c.gun.lookAt(r.v); }
    }
    // 子弹：慢慢飞过去；从后面看是穿过墙飞出来
    let bv = false; if (G.st === 'fire' && !over) { const i = Math.floor((P.t - 0.5) / WL.GAP), h = G.res[i], tt = P.t - 0.5 - i * WL.GAP; if (h && tt >= 0) { const si = G.shoot.indexOf(h.by), n = G.shoot.length, x0 = (si - (n - 1) / 2) * wlGap(G) + 0.4; if (!q.back && tt < WL.FLY) { const e = Math.pow(tt / WL.FLY, 1.5), X = x0 + (h.x - x0) * e, Y = 1.05 + (h.y - 1.05) * e, Z = 5.9 * (1 - e) + 0.1; bv = true; r.head.position.set(X, Y, Z); } else if (q.back && tt >= WL.FLY && tt < WL.FLY + 0.22) { const e = (tt - WL.FLY) / 0.22; bv = true; r.head.position.set(h.x, h.y - e * 0.3, -e * 9); } if (bv) { r.bul.position.copy(r.head.position); const a = q.back ? r.v.set(h.x, h.y - 3, -90) : r.v.set(h.x, h.y, 0.05); if (r.bul.position.distanceToSquared(a) > 0.001) r.bul.lookAt(a); r.bul.scale.set(1, 1, 1.6); } } }
    r.bul.visible = r.head.visible = bv; if (over && fx.once('wlCf:' + w.key)) r.fx.confetti(0, 2.4, 1.2, { n: 40 });
    r.W.tick(sd, r.cam); r.W.focus(0, 0); r.fx.tick(sd); el.style.opacity = ''; r.renderer.render(r.scene, r.cam);
  }
  // ── 平面画面（3D 还没好、或手机跑不动）──
  function wl2Draw(G, P, q, over) {
    const w = wal, el = w.canvas, dpr = Math.min(2, window.devicePixelRatio || 1), W = q.W, H = q.H; if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); } wlAnims(); w.c2 = 1;
    const x = el.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#141238'); g.addColorStop(0.45, '#4a2a72'); g.addColorStop(q.yb / H, '#a5487f'); g.addColorStop(Math.min(1, q.yb / H + 0.001), '#4a3a6a'); g.addColorStop(1, '#241c40'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const L = w.lamp, x0 = wlSx(q, q.back ? G.hw : -G.hw), y0 = wlSy(q, WL.H), ww = G.hw * 2 * q.m, hh = WL.H * q.m, t = performance.now() / 1000, show = P.p === 'show' || over, dark = P.p === 'dark' || P.p === 'lock';
    const men = () => { for (const id of G.hide) { const o = wlPos(G, id, P); if (!o || (!q.back && !show && (G.st === 'fire' ? !w.fall[id] : dark))) continue; const down = w.fall[id] && !(G.mode === 'team' && G.hp[id] > 0), an = down ? 'ko' : show && !w.fall[id] ? 'cheer' : wlAn(o.p, o.mv), pose = down || an === 'cheer' ? 0 : o.p, S = WL_SC[pose], sd = pose > 1 || o.mv; x.save(); x.translate(wlSx(q, o.x), wlSy(q, 0)); x.scale(S[0], S[1]); chx2(x, id, 0, 0, 1.5 * q.m, { anim: an, t: down ? 2 : t, dir: q.back ? -o.f : o.f, view: sd ? 'side' : q.back && !show ? 'back' : 'front', even: true, team: G.team ? G.team[id] : null }); x.restore(); } };
    if (!q.back) { x.fillStyle = `rgb(${Math.round(8 + L * 247)},${Math.round(6 + L * 190)},${Math.round(16 + L * 96)})`; x.fillRect(x0, y0, ww, hh); men(); }
    const c = w.fz && w.fz[q.back ? 'b' : 'f']; if (c) { x.globalAlpha = q.back ? 1 : 1 - w.xr * 0.74; x.drawImage(c, x0, y0, ww, hh); x.globalAlpha = 1; }
    x.fillStyle = '#3f6f86'; x.fillRect(x0 - 0.34 * q.m, y0 - 0.25 * q.m, 0.34 * q.m, hh + 0.25 * q.m); x.fillRect(x0 + ww, y0 - 0.25 * q.m, 0.34 * q.m, hh + 0.25 * q.m); x.fillStyle = '#f3e2c0'; x.fillRect(x0 - 0.4 * q.m, y0 - 0.3 * q.m, ww + 0.8 * q.m, 0.28 * q.m); if (q.back) men();
    if (G.st === 'fire' && !over) { const i = Math.floor((P.t - 0.5) / WL.GAP), h = G.res[i], k = (P.t - 0.5 - i * WL.GAP) / WL.FLY; if (h && k >= 0 && k < 1.5) { const e = Math.min(1, k), X = q.back ? wlSx(q, h.x) : W / 2 + (wlSx(q, h.x) - W / 2) * e, Y = q.back ? wlSy(q, h.y) : H * 0.8 + (wlSy(q, h.y) - H * 0.8) * e; if (!q.back || k > 1) { x.fillStyle = '#fff3c0'; x.beginPath(); x.arc(X, Y, q.back ? 6 + (k - 1) * 40 : 7, 0, 7); x.fill(); } } }
  }
  // ── 画面上的字、准星、按钮 ──
  const wlHeart = (G, id, n) => { const m = G.hpm[id] || 1; return `<u>${'❤️'.repeat(Math.max(0, n))}${'🖤'.repeat(Math.max(0, m - n))}</u>`; };
  function wlScore(G, P) { // 上面的比分（还没飞到墙的那几枪先不算）
    const all = P.p === 'show' || G.st !== 'fire', sc = all ? G.sc : { ...G.g0 }, hp = { ...(all || !G.hp1 ? G.hp : G.hp1) }; if (!all) G.res.slice(0, wal.fe).forEach(r => { if (!r.hit) return; if (G.mode === 'duel') sc[r.by]++; if (G.mode === 'ffa') sc[r.by] += 2; if (G.mode === 'team') hp[r.hit]--; });
    const ic = id => (G.shoot.includes(id) ? '🔫' : G.hide.includes(id) ? '🏃' : '');
    if (G.mode === 'duel') { const c = id => `<div class="wl-p ${G.hide.includes(id) ? 'h' : 's'}">${avatar(id, 'sm')}<span>${esc(pname(id))}</span></div>`; return `${c(G.pr[0])}<div class="wl-n"><b>${sc[G.pr[0]]}<i>:</i>${sc[G.pr[1]]}</b><small>${G.T ? trnName(G.T, trnM(G.T, G.mid)) + ' · ' : ''}先到 ${G.need}</small></div>${c(G.pr[1])}`; }
    if (G.mode === 'team') { const s = k => `<div class="wl-t t${k} ${G.team[G.hide[0]] === k ? 'h' : ''}">${wlSide(G, k).map(id => `<div class="${hp[id] > 0 ? '' : 'out'}">${avatar(id, 'sm')}${wlHeart(G, id, hp[id])}</div>`).join('')}</div>`; return `${s(0)}<div class="wl-n"><b>${G.rw[0]}<i>:</i>${G.rw[1]}</b><small>${G.need > 1 ? `先赢 ${G.need} 局` : '一局定胜负'}</small></div>${s(1)}`; }
    return `<div class="wl-f">${G.ids.map(id => `<div class="${G.shoot.includes(id) ? 's' : ''} ${id === me.id ? 'me' : ''}">${avatar(id, 'sm')}<em>${ic(id) === '🔫' ? '🔫' : ''}</em><b>${sc[id] || 0}</b></div>`).join('')}</div>`;
  }
  function wlHud(G, P, q, back, over, t) {
    const w = wal, hid = G.hide.includes(me.id), sh = G.shoot.includes(me.id), n = sh ? G.sn[me.id] : 0, a = w.aim, act = !over && G.st === 'aim', mark = act && !hid && !sh && !back && G.mode === 'team' && G.team[me.id] === G.team[G.shoot[0]] && P.p !== 'in';
    const aimOn = act && sh && P.p !== 'in', show = P.p === 'show' && !over, mates = act && !back && (sh || mark) ? G.shoot.filter(id => id !== me.id && w.aims[id]) : [], K = [G.tn, P.p, w.fe, a.n.length, over ? 1 : 0, mates.map(id => id + w.aims[id].n.length).join(), Object.keys(w.marks).length].join('|');
    if (w.hudK !== K || !$('#wlXs') || !$('#wlXs').firstChild) {
      w.hudK = K; const S = $('#wlSc'); if (S) S.innerHTML = wlScore(G, P); const it = [];
      if (hid && act && P.p === 'dark') it.push({ k: 'zn' }); if (hid && act && G.hide.length > 1) it.push({ k: 'me', id: me.id }); if (show) G.hide.forEach((id, i) => (G.hide.length < 4 || id === me.id || wal.fall[id]) && it.push({ k: 'nm', id, up: G.hide.length > 2 ? (i % 3) * 0.24 : 0 }));
      if (aimOn) { a.n.forEach((s, i) => it.push({ k: 'sh', x: s[0], y: s[1], i: i + 1 })); if (a.n.length < n) it.push({ k: 'ch' }); }
      mates.forEach(id => { const m = w.aims[id]; m.n.forEach(s => it.push({ k: 'ms', id, x: s[0], y: s[1] })); if (!m.d) it.push({ k: 'mc', id }); }); if (act && !back && G.mode === 'team') Object.values(w.marks).forEach(m => it.push({ k: 'mk', id: m.id, x: m.x, y: m.y }));
      if (G.st === 'fire' && !show && !over && !back) G.res.forEach((r, i) => { if (i >= w.fe) it.push({ k: 'tg', x: r.x, y: r.y }); });
      const X = $('#wlXs'); if (X) { X.innerHTML = '<s></s>' + it.map(o => { const c = o.id ? `style="--c:${pcolor(o.id)}"` : ''; return o.k === 'ch' ? '<div class="wl-ch"><i></i><i></i><i></i><i></i><u></u></div>' : o.k === 'zn' ? '<div class="wl-zn"></div>' : o.k === 'me' ? '<div class="wl-me">你</div>' : o.k === 'nm' ? `<div class="wl-nm ${w.fall[o.id] ? 'x' : ''}">${w.fall[o.id] ? '💥 ' : ''}${esc(pname(o.id))}</div>` : o.k === 'sh' ? `<div class="wl-sh"><b>${o.i}</b></div>` : o.k === 'tg' ? '<div class="wl-tg"></div>' : `<div class="wl-${o.k}" ${c}><b>${o.k === 'mk' ? '👀 ' : ''}${esc(pname(o.id))}</b></div>`; }).join(''); w.it = it; w.el = [...X.children].slice(1); }
      const C = $('#wlCtl'); if (C) { // 下面的按钮：躲 = 四个姿势，射 = 开枪
        const ck = over || G.st === 'fire' || P.p === 'lock' ? '' : hid ? 'h' : sh ? 's' : mark ? 'm' : ''; if (C.dataset.k !== ck + G.tn) { C.dataset.k = ck + G.tn; C.className = 'wl-ctl ' + ck; C.innerHTML = ck === 'h' ? WL_POSE.map((p, i) => `<button class="wl-b" data-p="${i}"><i class="wl-i i${i}"></i><small>${p[0]}</small></button>`).join('') : ck === 's' ? '<div class="wl-am" id="wlAm"></div><button class="wl-fire" id="wlFi"><span>开枪</span><small></small></button>' : ck === 'm' ? '<p class="wl-hint">点墙：告诉队友你觉得他在哪</p>' : ''; w.pz = -1; }
        const am = $('#wlAm'); if (am) am.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < n - a.n.length ? 'on' : ''}"></i>`).join(''); const fb = $('#wlFi'); if (fb) { const rd = P.p === 'dark' && a.n.length < n; fb.classList.toggle('off', !rd); fb.lastChild.textContent = rd ? `还有 ${n - a.n.length} 枪` : a.n.length >= n ? '都锁好了' : '熄灯才能开'; } }
      const V = $('#wlCv'); if (V) { V.classList.toggle('dark', act && (P.p === 'dark' || P.p === 'lock')); V.classList.toggle('bk', back); }
    }
    if (hid && w.pz !== w.me.p) { w.pz = w.me.p; document.querySelectorAll('#wlCtl .wl-b').forEach((b, i) => b.classList.toggle('on', i === w.me.p)); }
    (w.it || []).forEach((o, i) => { const e = w.el[i]; if (!e) return; let X, Y; if (o.k === 'zn') { const d = w.me.d0 == null ? w.me.x : w.me.d0, l = Math.max(-G.hw, d - WL.GO - 0.2), h = Math.min(G.hw, d + WL.GO + 0.2), W0 = Math.round((h - l) * q.m); X = (l + h) / 2; Y = 0; if (o.w !== W0) { o.w = W0; e.style.width = W0 + 'px'; e.style.marginLeft = -W0 / 2 + 'px'; } } else if (o.k === 'ch') { X = a.x; Y = a.y; } else if (o.k === 'mc') { const m = w.aims[o.id]; if (!m) return; o.x = o.x == null ? m.x : o.x + (m.x - o.x) * 0.3; o.y = o.y == null ? m.y : o.y + (m.y - o.y) * 0.3; X = o.x; Y = o.y; } else if (o.k === 'me' || o.k === 'nm') { const p = wlPos(G, o.id, P); if (!p) return; X = p.x; Y = w.fall[o.id] ? 1.55 : [1.62, 1.12, 0.66, 2.05][o.k === 'nm' ? 0 : p.p]; Y += o.up || 0; } else { X = o.x; Y = o.y; } e.style.transform = `translate(${wlSx(q, X).toFixed(1)}px,${wlSy(q, Y).toFixed(1)}px)`; });
    if (!w.tb || !w.tb.isConnected) w.tb = document.querySelector('#wlTm i'); if (w.tb && t - (w.tt || 0) > 60) { w.tt = t; const on = !over && (P.p === 'run' || P.p === 'dark'); w.tb.parentNode.style.opacity = on ? 1 : 0; w.tb.style.transform = `scaleX(${on ? (P.l / P.n).toFixed(3) : 0})`; }
  }
  function wlBind(s) { // 手指：躲 = 滑动走路；射 = 拖准星（准星在手指上面一点）；出局 = 点墙放记号
    const pad = $('#wlPad'); if (!pad) return; let pid = null, lx = 0; const pt = e => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const aim = e => { const G = wlGet(), q = s.win; if (!G || !q || q.back) return; const [X, Y] = pt(e), up = e.pointerType === 'mouse' ? 0 : 58; s.aim.x = clamp((X - q.cx) / q.m, -G.hw + 0.05, G.hw - 0.05); s.aim.y = clamp((q.yb - (Y - up)) / q.m, 0.08, WL.H - 0.2); };
    pad.onpointerdown = e => { e.preventDefault(); const G = wlGet(), q = s.win; if (!G || !q || G.ph !== 'play' || G.st !== 'aim') return; try { pad.setPointerCapture(e.pointerId); } catch {} pid = e.pointerId; lx = e.clientX; if (G.shoot.includes(me.id)) return aim(e);
      if (!G.hide.includes(me.id) && !q.back && G.mode === 'team') { const [X, Y] = pt(e), x = wlR2((X - q.cx) / q.m), y = wlR2((q.yb - Y) / q.m); if (Math.abs(x) > G.hw || y < 0 || y > WL.H) return; const m = { t: 'wlm', id: me.id, tn: G.tn, x, y }; s.marks[me.id] = m; s.hudK = ''; bcast(m); sfx.tap(); } };
    pad.onpointermove = e => { if (e.pointerId !== pid) return; const G = wlGet(), q = s.win; if (!G || !q) return; if (G.shoot.includes(me.id)) return aim(e); if (!G.hide.includes(me.id)) return; const dx = e.clientX - lx; lx = e.clientX; const l = G.hw - WL.LIM[s.me.p]; s.me.tx = clamp(clamp(s.me.tx, s.me.x - 1.2, s.me.x + 1.2) - dx / q.m * 1.5, -l, l); };
    pad.onpointerup = pad.onpointercancel = e => { if (e.pointerId === pid) pid = null; };
    const C = $('#wlCtl'); if (C) C.onpointerdown = e => { e.preventDefault(); const b = e.target && e.target.closest && e.target.closest('button'); if (!b) return; if (b.id === 'wlFi') wlFire(); else if (b.dataset.p != null) wlPose(+b.dataset.p); };
  }
  { const css = `.cv canvas.wl3d{z-index:0}.cv canvas.wl2d{z-index:1;pointer-events:none}
#wlCv{background:#1b1440}.wl-pad,.wl-xs,.wl-hud{position:absolute;inset:0}.wl-pad{z-index:3;touch-action:none}.wl-xs{z-index:4;pointer-events:none;overflow:hidden}.wl-hud{z-index:5;pointer-events:none;font-variant-numeric:tabular-nums}
.wl-hud::before{content:'';position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .35s;background:radial-gradient(ellipse at 50% 46%,rgba(8,6,30,0) 34%,rgba(8,6,30,.62) 100%)}.dark .wl-hud::before{opacity:1}
.wl-sc{position:absolute;left:10px;right:10px;top:8px;display:flex;align-items:center;justify-content:center;gap:8px}
.wl-p{flex:1;min-width:0;display:flex;align-items:center;gap:7px;padding:5px 10px 5px 5px;border-radius:999px;background:rgba(18,29,65,.62);border:1px solid var(--hair2);color:var(--ink)}.wl-p:last-child{flex-direction:row-reverse;padding:5px 5px 5px 10px;text-align:right}.wl-p span:last-child{flex:1;min-width:0;font:800 13px/1.2 var(--fd);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wl-p.s{border-color:rgba(255,138,92,.85)}.wl-p.h{border-color:rgba(111,224,255,.7)}
.wl-n{flex:none;text-align:center;color:#fff;text-shadow:0 2px 8px rgba(10,6,40,.7)}.wl-n b{display:block;font:900 27px/1 var(--fd);color:var(--gold2)}.wl-n b i{font-style:normal;opacity:.55;margin:0 5px}.wl-n small{font:700 11px/1.3 var(--fd);opacity:.9;white-space:nowrap}
.wl-t{flex:1;min-width:0;display:flex;gap:3px;padding:4px;border-radius:15px;background:rgba(18,29,65,.62);border:1.5px solid rgba(255,107,107,.8)}.wl-t.t1{border-color:rgba(91,141,255,.9);justify-content:flex-end}.wl-t>div{display:flex;flex-direction:column;align-items:center;min-width:0}.wl-t u{text-decoration:none;font-size:8px;line-height:10px;white-space:nowrap}.wl-t .out{opacity:.4;filter:grayscale(1)}.wl-t .av{transform:scale(.84);margin:-2px}
.wl-f{display:flex;gap:4px;padding:5px 7px;border-radius:16px;background:rgba(18,29,65,.62);border:1px solid var(--hair2);max-width:100%}.wl-f>div{position:relative;display:flex;flex-direction:column;align-items:center;border-radius:12px;padding:2px 1px}.wl-f>div.s{background:rgba(255,138,92,.32)}.wl-f>div.me b{color:var(--gold2)}.wl-f b{font:900 14px/1.1 var(--fd);color:#fff}.wl-f em{position:absolute;right:-3px;top:-4px;font-size:12px;font-style:normal}
.wl-tm{position:absolute;left:18%;right:18%;top:66px;height:7px;border-radius:5px;background:rgba(10,8,40,.55);overflow:hidden;transition:opacity .2s;opacity:0}.wl-tm i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#ffd45a,#ff8a5c);transform-origin:0 50%;transform:scaleX(0)}
.wl-say{position:absolute;left:12px;right:12px;top:80px;text-align:center;opacity:0;color:#fff;text-shadow:0 2px 0 rgba(30,12,60,.55),0 4px 16px rgba(20,8,50,.7)}.wl-say b{display:block;font:900 27px/1.15 var(--fd)}.wl-say small{display:block;font:700 14px/1.35 var(--fd);margin-top:3px}.wl-say.on{animation:wlSay 2.1s cubic-bezier(.2,1.2,.4,1) both}.wl-say.hide b{color:#9beaff}.wl-say.shoot b{color:#ffc79a}.wl-say.win b{color:#ffe27a;font-size:34px}.wl-say.bad b{color:#ff9aa6;font-size:32px}
@keyframes wlSay{0%{opacity:0;transform:translateY(8px) scale(.86)}12%{opacity:1;transform:none}82%{opacity:1}100%{opacity:0}}
.wl-xs>div{position:absolute;left:0;top:0;will-change:transform}.wl-ch i{position:absolute;background:#fff;border-radius:2px;box-shadow:0 0 0 1.5px rgba(30,10,50,.75)}.wl-ch i:nth-child(1){left:-1.5px;top:-23px;width:3px;height:13px}.wl-ch i:nth-child(2){left:-1.5px;top:10px;width:3px;height:13px}.wl-ch i:nth-child(3){left:-23px;top:-1.5px;width:13px;height:3px}.wl-ch i:nth-child(4){left:10px;top:-1.5px;width:13px;height:3px}.wl-ch u{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:50%;background:#ff5a4a;box-shadow:0 0 0 1.5px #fff}
.wl-zn{height:9px;margin-top:3px;border-radius:6px;background:linear-gradient(90deg,rgba(120,235,255,0),rgba(120,235,255,.85) 12%,rgba(120,235,255,.85) 88%,rgba(120,235,255,0));box-shadow:0 0 16px rgba(110,225,255,.55)}
.wl-sh::before,.wl-ms::before,.wl-mc::before,.wl-mk::before,.wl-tg::before{content:'';position:absolute;left:-11px;top:-11px;width:22px;height:22px;box-sizing:border-box;border-radius:50%;border:3px solid #ff6a4e;background:rgba(255,90,60,.22);box-shadow:0 0 0 1.5px rgba(30,10,50,.6)}.wl-sh b{position:absolute;left:-10px;width:20px;top:-8px;text-align:center;font:900 13px/16px var(--fd);color:#fff}.wl-ms::before,.wl-mc::before,.wl-mk::before{border-color:var(--c)}.wl-mc::before{border-style:dashed}.wl-ms b,.wl-mc b,.wl-mk b{position:absolute;top:13px;left:0;transform:translateX(-50%);white-space:nowrap;font:800 11px/15px var(--fd);color:#fff;background:rgba(18,14,50,.72);border-radius:8px;padding:0 6px}.wl-tg::before{border-color:#ffe27a;background:none;border-style:dashed}
.wl-me,.wl-nm{white-space:nowrap}.wl-me{font:900 13px/18px var(--fd)}.wl-me,.wl-nm{color:#fff}.wl-xs .wl-me::after{content:'';position:absolute;left:-6px;top:-5px;border:6px solid transparent;border-top-color:var(--gold2)}.wl-me{text-indent:-7px;margin-top:-23px;text-shadow:0 1px 4px #201040}.wl-nm{margin-top:-20px}.wl-nm{font:800 12px/17px var(--fd);width:0;display:flex;justify-content:center;text-shadow:0 1px 3px #201040,0 0 6px #201040}.wl-nm.x{color:#ffb0b8}
.wl-ctl{position:absolute;z-index:6;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:9px;pointer-events:none}.wl-ctl button{pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent;font:inherit;color:var(--ink)}
.wl-b{flex:1;max-width:96px;height:84px;border-radius:20px;border:1.5px solid var(--hair2);background:linear-gradient(180deg,rgba(74,96,176,.72),rgba(24,34,84,.8));display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:7px;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 6px 16px rgba(10,6,40,.35)}.wl-b small{font:800 13px/1.2 var(--fd)}.wl-b.on{border-color:var(--gold2);background:linear-gradient(180deg,#ffd45a,#f09a3c);color:#40200c}
.wl-i{position:relative;flex:1;width:52px;--k:#e9f1ff}.wl-b.on .wl-i{--k:#40200c}.wl-i::before,.wl-i::after{content:'';position:absolute;background:var(--k)}.wl-i::before{border-radius:50%}.i0::before{width:20px;height:20px;left:16px;top:9px}.i0::after{width:16px;height:22px;left:18px;top:30px;border-radius:7px 7px 4px 4px}.i1::before{width:20px;height:18px;left:16px;top:24px}.i1::after{width:26px;height:11px;left:13px;top:42px;border-radius:8px 8px 4px 4px}.i2::before{width:17px;height:16px;right:2px;top:36px}.i2::after{width:32px;height:11px;left:2px;top:41px;border-radius:7px}.i3::before{width:14px;height:21px;left:19px;top:3px}.i3::after{width:9px;height:28px;left:21.5px;top:25px;border-radius:5px}
.wl-ctl.s{flex-direction:column;align-items:center;gap:8px}.wl-am{display:flex;gap:6px}.wl-am i{width:9px;height:20px;border-radius:5px 5px 2px 2px;background:rgba(20,16,56,.65);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.4)}.wl-am i.on{background:linear-gradient(180deg,#ffe9a0,#e89a34);box-shadow:none}
.wl-fire{width:min(74%,280px);height:74px;border-radius:24px;border:1.5px solid rgba(255,236,190,.75);background:linear-gradient(180deg,#ff9a5c,#e2473c);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 8px 20px rgba(120,20,40,.45)}.wl-fire span{display:block;font:900 25px/1.1 var(--fd);color:#fff}.wl-fire small{font:700 12px/1.2 var(--fd);color:#ffe9d8}.wl-fire.off{filter:saturate(.35) brightness(.8)}.wl-fire:active:not(.off){transform:scale(.96)}
.wl-hint{margin:0;padding:9px 14px;border-radius:14px;background:rgba(18,29,65,.7);color:var(--ink);font:700 14px var(--fd)}
@media (orientation:landscape) and (max-height:560px){.wl-sc{left:26%;right:26%;top:4px}.wl-tm{top:52px;left:34%;right:34%}.wl-say{top:60px}.wl-say b{font-size:23px}.wl-ctl{left:auto;right:calc(12px + env(safe-area-inset-right));bottom:10px}.wl-ctl.h{display:grid;grid-template-columns:repeat(2,66px)}.wl-b{height:66px;width:66px;border-radius:16px}.wl-i{flex:none;height:56px;margin:-19px 0 2px;transform:scale(.68);transform-origin:50% 100%}.wl-fire{width:120px;height:92px}}`; const e = document.createElement('style'); e.textContent = css; document.head.appendChild(e); }
  // ── 登记 ──
  const wlModeOf = (st, n) => { const m = gopt(st, 'wall').mode; return m === 'duel' || m === 'team' || m === 'ffa' ? m : n <= 2 ? 'duel' : n % 2 ? 'ffa' : n >= 4 ? 'team' : 'ffa'; };
  const wlKoNeed = n => (n > 4 ? 1 : 2); // 单挑赛一场短一点，其他人不用等太久
  GAMES.wall = {
    icon: '🧱', name: '墙后有人', sub: '从洞里偷看，熄灯后猜他在哪', tags: ['动作', '对战'], color: '#c9583f', min: 1, max: 8, chips: false, full: true, fresh: 3,
    how: `<p>一边躲在墙后，一边开枪猜，<b>然后换边</b>。</p>
<p><b>① 跑：</b>躲的人在墙后左右跑。对面只能从墙上的<b>小洞</b>看到有人闪过去。</p>
<p><b>② 熄灯：</b>什么都看不到了。躲的人只能再走几步，选最后的位置和姿势；射的人拖准星、按<b>开枪</b>。</p>
<p><b>③ 开枪：</b>子弹一枪一枪打过去。打中就倒下；没打中，墙上<b>多一个洞</b>，下次看得更清楚。</p>
<p><b>怎么躲：</b>手指左右滑就走。站、蹲、趴、侧身四种：趴着很矮但是很宽，侧身很窄但是很高。</p>
<p><b>怎么射：</b>手指拖准星（准星在手指上面一点）。时间到了还没按，就打准星现在的地方。</p>
<p><b>1 对 1：</b>一次 3 枪，打中得 1 分，先到的赢，两边躲的次数一样多。超过两个人就变成单挑赛，抽签淘汰，其他人看。</p>
<p><b>红蓝分队：</b>整队躲同一面墙，另一队一人一枪。被打中少一颗心，没有心就出局，还可以点墙帮队友。人少的那队有人会多一颗心。</p>
<p><b>大混战：</b>轮流一个人当枪手，3 枪，打中一个 +2；没被打中的每人 +1。</p>
<p>一个人也能玩，电脑会陪你。</p>`,
    defaults: { mode: 'auto', need: 3, best: 1, laps: 0, dbal: 'on' }, teamOn: st => wlModeOf(st, st.players.length) === 'team',
    settings(V) {
      const o = gopt(V, 'wall'), b = (k, v, t, on) => `<button class="${on ? 'on' : ''}" data-opt="wall:${k}:${v}">${t}</button>`, m = o.mode || 'auto', real = wlModeOf(V, V.players.length);
      const tip = { duel: '一人躲一人射，然后换。超过两个人 = 单挑赛（淘汰）。', team: '整队躲同一面墙，被打中就少一颗心，全队出局就输这一局。', ffa: '3 个人以上。轮流当枪手，其他全部躲。' }[real];
      return `<label>模式</label><div class="seg">${b('mode', 'auto', '自动', m === 'auto')}${b('mode', 'duel', '1 对 1', m === 'duel')}${b('mode', 'team', '红蓝队', m === 'team')}${b('mode', 'ffa', '大混战', m === 'ffa')}</div><p class="hint">${m === 'auto' ? '照人数自己选：现在是' + { duel: ' 1 对 1', team: '红蓝队', ffa: '大混战' }[real] + '。' : ''}${tip}</p>
${real === 'duel' && V.players.length > 2 ? `<p class="hint">单挑赛一场先到 ${wlKoNeed(V.players.length)} 分，大家不用等太久。</p>` : real === 'duel' ? `<label>先拿几分</label><div class="seg">${[3, 5, 7].map(n => b('need', n, n + ' 分', +o.need === n)).join('')}</div>` : ''}${real === 'team' ? `<label>几局</label><div class="seg">${b('best', 1, '一局定胜负', +o.best === 1)}${b('best', 2, '三局两胜', +o.best !== 1)}</div><label>人数不一样</label><div class="seg">${b('dbal', 'on', '电脑补人', o.dbal !== 'off')}${b('dbal', 'off', '人少的多一颗心', o.dbal === 'off')}</div>` : ''}${real === 'ffa' ? `<label>每人当几次枪手</label><div class="seg">${[[0, '自动'], [1, '1 次'], [2, '2 次'], [3, '3 次']].map(([n, t]) => b('laps', n, t, (+o.laps || 0) === n)).join('')}</div>` : ''}`;
    },
    start(st, ids) {
      ids = ids.slice(0, 8); const o = gopt(st, 'wall'); let mode = wlModeOf(st, ids.length), k = 0; const used = new Set(st.players.map(p => p.name)), bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); return id; };
      const now = rNow(), G = { ids, mode, seed: Math.floor(Math.random() * 1e9), tn: 1, t0: 1, a: Math.random() < 0.5 ? 0 : 1, rd: 1, ph: 'play', st: 'aim', at: now, fat: 0, w: 0, hide: [], shoot: [], sn: {}, lk: null, res: null, hl: {}, sc: {}, ko: {}, nr: {}, ns: {}, need: [3, 5, 7].includes(+o.need) ? +o.need : 3, team: null, rank: [], win: null };
      if (mode === 'duel') { while (ids.length < 2) ids.push(bot()); G.pr = ids.slice(0, 2); }
      if (mode === 'ffa') { while (ids.length < 3) ids.push(bot()); G.a = Math.floor(Math.random() * ids.length); G.laps = [1, 2, 3].includes(+o.laps) ? +o.laps : ids.length <= 4 ? 2 : 1; }
      if (mode === 'team') {
        const T = lobbyTeams(st, ids).map(t => t.slice()), pk = st.pickTeam || {}; if (o.dbal === 'off') { const q = [[], []], fr = []; ids.forEach(id => (pk[id] === 0 || pk[id] === 1 ? q[pk[id]] : fr).push(id)); fr.forEach(id => q[q[0].length <= q[1].length ? 0 : 1].push(id)); T[0] = q[0]; T[1] = q[1]; } // 照大家选的队，人数可以不一样
        while (T[0].length + T[1].length < 4 && o.dbal !== 'off') (T[0].length <= T[1].length ? T[0] : T[1]).push(bot()); if (o.dbal !== 'off') while (T[0].length !== T[1].length) (T[0].length < T[1].length ? T[0] : T[1]).push(bot()); T.forEach(t => { if (!t.length) t.push(bot()); });
        G.ids = [...T[0], ...T[1]]; G.team = {}; T.forEach((t, i) => t.forEach(id => (G.team[id] = i))); G.rw = [0, 0]; G.need = +o.best === 1 ? 1 : 2; G.half = 0; G.pn = 0; G.lw = null; const N = Math.max(T[0].length, T[1].length); G.hpm = {}; T.forEach(t => t.forEach((id, i) => (G.hpm[id] = Math.floor(N / t.length) + (i < N % t.length ? 1 : 0)))); G.hp = { ...G.hpm }; G.hp0 = { ...G.hpm }; // 人少的那队多几颗心：两队加起来一样多
      }
      const n = mode === 'team' ? Math.max(...[0, 1].map(t => G.ids.filter(id => G.team[id] === t).length)) : mode === 'ffa' ? G.ids.length - 1 : 1; G.hw = wlHwOf(mode, n); G.ids.forEach(id => (G.sc[id] = 0));
      if (mode === 'duel' && ids.length > 2) { G.need = wlKoNeed(ids.length); G.T = trnNew(ids, { fmt: 'ko', bo: [1, 1], wo: [G.need, 0] }); G.tn = 0; G.rd = 0; st.g = G; wlKoGo(st, G, now); } else wlTurn(G, now);
      G.at = now + 600; return G;
    },
    view: st => st.g, stop: wlStop, onMsg: wlMsg,
    render(V) {
      const g = V.g, done = g.ph === 'over', T = ['🔴 红队', '🔵 蓝队'], w = id => esc(pname(id)) + (id === V.you ? '（你）' : ''), md = ['🥇', '🥈', '🥉'];
      const head = !done ? '' : g.mode === 'team' ? `${T[g.winT]} 赢了` : `${esc(pname(g.win))} 赢了`, acc = id => { const n = g.ns[id] || 0; return n ? `${Math.round((g.ko[id] || 0) / n * 100)}% 打中` : ''; };
      const val = id => (g.mode === 'duel' && !g.T ? `${g.sc[id]} 分` : g.mode === 'ffa' ? `${g.sc[id]} 分` : g.T ? '' : `打中 ${g.ko[id] || 0}`), sub = g.mode === 'team' ? `🔴 ${g.rw[0]} : ${g.rw[1]} 🔵` : g.T ? `单挑赛 · ${g.ids.length} 个人` : g.mode === 'ffa' ? `大混战 · 每人当 ${g.laps} 次枪手` : `1 对 1 · 先到 ${g.need} 分`;
      const end = done ? `<div class="endcard"><h3>🧱 ${head}</h3><p class="sub">${sub}</p>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${g.mode === 'team' ? (g.team[id] ? '🔵' : '🔴') : md[i] || i + 1}</span>${avatar(id, 'sm')}<span>${w(id)}</span><b>${val(id)} <small>${acc(id)}</small></b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="wlAgain">再来一局</button><button class="btn" id="wlLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="wlCv"><div class="wl-pad" id="wlPad"></div><div class="wl-xs" id="wlXs"></div><div class="wl-hud"><div class="wl-sc" id="wlSc"></div><div class="wl-tm" id="wlTm"><i></i></div><div class="wl-say" id="wlSay"></div></div><div class="wl-ctl" id="wlCtl"></div>${end}</div>`,
        bind() {
          const s = wlSetup(V), cv = $('#wlCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.hudK = ''; wlBind(s); on('wlAgain', lobby.start); on('wlLobby', lobby.toLobby); hostLoop('wall', wlHost, 120);
          if (done && fx.once('wlDone:' + s.key)) { const won = g.mode === 'team' ? g.team[V.you] === g.winT : g.win === V.you; if (won) { sfx.big(); fx.confetti(); } else sfx.lose(); }
        },
      };
    },
  };
