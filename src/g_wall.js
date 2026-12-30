  // ───────── 🧱 墙后有人（第二版）：一边躲、一边一人一枪，然后换边 ─────────
  // 一回合：① 看（墙中间有一条缝，看他往哪边跑，几秒是随机的） ② 雾（随机 1.8 到 2.8 秒，射的人什么都看不到，躲的人换位置、跳上东西） ③ 雾散，3 2 1，洞和缝后面看得到人 ④ 瞄，一人一枪，按了就打 → 换边。姿势什么时候都可以换
  // 3 2 1 和瞄的时候，躲的人看得到准星（红线），还可以左右移一点（WL.DG）、换姿势；第一枪一响就锁住，照开枪那一刻站的位置算（准星讯息带 f = 几点开的枪）
  // 房间里只存：第几回合 tn、aim / fire、几点开始、开枪后才写的最后位置 lk 和结果 res。阶段由时间自己算（wlPh），所以重开网页、慢网络都接得上。
  // 讯息（都会一直重送，掉了没关系）：'wlp' 躲的人在哪（起雾后带 d，对面的手机在雾里不收，雾散了才收） · 'wll' 开枪那一刻锁住的位置（给房主） · 'wla' 准星、开枪了没有（队友看得到） · 'wlm' 出局的人放的记号
  // 中不中、中头还是身体只有一份算法（wlJudge，墙上的平面坐标，每个角色一样大），房主算一次写进房间。
  // 房间里有 G.am（瞄几秒）= 新规则；没有 = v0.111.0 的房主开的局，照旧规则（3 2 1 就锁住、瞄 7 秒）。v0.110.0 的手机也可能在同一间房：位置多带 p（旧版认得的四种姿势）和 q（真的姿势），它画得出来，不会停住；旧版的人开的局没有 v，新版只讲一声、不参加。
  const WL = { I: 1.9, I1: 3.6, SEE: 2.2, FOG: 4.6, SE: [1.3, 3.3], FO: [1.8, 2.8], CNT: 3, AIM: 13, AIM0: 7, DG: 0.5, DS: 0.95, CUT: 5, END: 11, FCUT: 10, FEND: 24, GO: 2.4, FLY: 1.15, FLYT: 0.85, GAPT: 1.4, SHOW: 2.8, H: 3.6, HW: 4, MH: 1.7, BR: 0.12, SL: 0.28, SLH: 2.75, SP: [1.75, 1.3, 0.9, 1.5, 1.3, 1.3], LIM: [0.42, 0.44, 0.85, 0.34, 0.5, 0.62], CAP: 14, BIG: 0.3, BGH: 0.22, BL: 0.3, KN: 3 };
  // 花样（房间里 G.sp，房主每一轮抽一次，两边都一样）：'big' 大子弹（BIG = 离身体多远也算中，爆头照旧要真的打到头，洞也比较大 BGH）· 'bal' 爱心气球（G.bl = 在墙前面哪里，BL = 多大；打到它自己多一颗心，那一枪就不打人）。旧版手机不认得，只是看不到，血和结果照样是房主写的
  // 'wlk' = 躲的人敲墙（一回合 KN 下，敲哪里自己选，可以骗人）：只是声音和一圈波，不写进房间
  // 房间里有 G.tm = [看几秒, 雾几秒]（v0.113.0）：每回合随机，大家都不知道几时起雾；雾散以后洞和缝后面看得到人；什么时候都可以换姿势。G.at 照旧版的长度往前推（wlTurn），所以旧版手机「开始瞄」的时间还是一样
  const WL_POSE = ['站', '蹲', '趴', '侧身', '单脚', '斜着'], WL_OLD = [0, 1, 2, 3, 0, 0];
  // 每种姿势的形状（米，人在 0；趴着头朝 f 那边）：e = 头 [中心 x, y, 半宽, 半高]，b = 身体几块 [x0, x1, y0, y1]，r = 整个人斜多少（绕着脚）、o = 脚往后移多少。跟画面上的人一样（test/shot_wall.js 会量），好不好打 test/t_wall.js fair 会算
  const WL_SH = [
    { e: [0, 1.31, 0.35, 0.37], b: [[-0.24, 0.24, 0, 1.08]] },
    { e: [0, 0.79, 0.38, 0.33], b: [[-0.34, 0.34, 0, 0.57]] },
    { e: [0.37, 0.51, 0.32, 0.29], b: [[-0.77, 0.47, 0, 0.31]] },
    { e: [0, 1.77, 0.28, 0.43], b: [[-0.24, 0.18, 0, 1.47]] },
    { e: [0, 1.44, 0.34, 0.39], b: [[-0.22, 0.22, 0.4, 1.12], [-0.1, 0.12, 0, 0.42], [-0.52, 0.52, 0.88, 1.06]] },
    { e: [0, 1.31, 0.35, 0.37], b: [[-0.24, 0.24, 0, 1.08]], r: 0.5, o: 0.32 },
  ];
  const WL_PW = [0.13, 0.15, 0.2, 0.24, 0.12, 0.16], WL_YW = [[0.25, 0.42], [0.6, 0.25], [1.1, 0.18], [1.8, 0.15]]; // 电脑选姿势、瞄多高的比例
  const WL_KIND = [['油桶', 0.88, 0.6], ['木箱', 0.66, 0.72], ['大罐头', 1.08, 0.66]]; // 名字、多高、多宽
  function wlPart(p, f, x, y) { // [离头多远, 离身体多远]（米），0 = 打在上面
    const s = WL_SH[p] || WL_SH[0], e = s.e; if (f < 0) x = -x; if (s.r) { x += s.o; const c = Math.cos(s.r), n = Math.sin(s.r); [x, y] = [x * c - y * n, x * n + y * c]; }
    const q = Math.hypot((x - e[0]) / e[2], (y - e[1]) / e[3]); let d = 9; for (const b of s.b) d = Math.min(d, Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - y, 0, y - b[3]))); return [q <= 1 ? 0 : (q - 1) * Math.min(e[2], e[3]), d];
  }
  const wlDist = (p, f, x, y) => Math.min(...wlPart(p, f, x, y));
  const wlL = l => ({ x: l[0], p: l[3] == null ? l[1] : l[3], f: l[2], j: l[4] || 0, mv: 0 }); // 房间里存的位置 → 用的
  function wlJudge(lk, hp, shots, el, br = WL.BR, pop) { // lk {谁: [x, 旧姿势, 朝哪, 姿势, 站在第几个东西上]}，hp {谁: 几颗心}，shots [[谁, x, y]]，el(j) = 那个东西多高。一枪最多中一个（最靠近中间的）。身体 -1，头 -3（平常最多三颗心 = 直接倒；人少的那队心比较多，要两次）
    const left = { ...hp }, out = [];
    for (const [by, x, y] of shots) {
      if (pop && pop[by]) { out.push({ by, x, y, hit: null, hd: 0, l: 0, d: 1, bl: 1 }); continue; }
      let hit = null, hd = 0, bd = 9, near = 9; for (const id of Object.keys(lk)) { if (!(left[id] > 0)) continue; const l = wlL(lk[id]), [h, b] = wlPart(l.p, l.f, x - l.x, y - el(l.j)), d = Math.min(h, b); if (d < near) near = d; if (d <= br && Math.abs(x - l.x) < bd) { bd = Math.abs(x - l.x); hit = id; hd = h <= b && h <= WL.BR ? 1 : 0; } }
      if (hit) left[hit] = Math.max(0, left[hit] - (hd ? 3 : 1)); out.push({ by, x, y, hit, hd, l: hit ? left[hit] : 0, d: hit ? 0 : Math.round(Math.min(9, near) * 100) / 100 });
    }
    return { res: out, left };
  }
  const wlR2 = v => Math.round(v * 100) / 100, wlGet = () => (S && S.phase === 'play' && S.game === 'wall' && S.g && S.g.v === 2 && S.g) || null;
  const wlHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const wlIntro = G => (G.tn === 1 || G.nm ? WL.I1 : WL.I), wlFly = n => (n > 1 ? WL.FLYT : WL.FLY), wlT0 = i => 0.3 + i * WL.GAPT; // 第 i 枪几秒后飞出去
  const wlAt = G => G.am || WL.AIM0, wlDg = (G, P) => !!G.am && (P.p === 'cnt' || P.p === 'aim'), wlTm = G => G.tm || [WL.SEE, WL.FOG], wlT1 = G => G.at + (wlIntro(G) + WL.SEE + WL.FOG + WL.CNT) * 1000; // 瞄几秒、现在可以移一点吗、几点开始瞄
  function wlPh(G, now) { // 现在是什么阶段。t = 从「看」开始算几秒
    if (G.st === 'fire') { const t = (now - G.fat) / 1000, n = G.res.length, end = wlT0(Math.max(0, n - 1)) + wlFly(n) + 0.15; return { p: t < end ? 'fire' : 'show', t, end, l: 0, n: 1 }; }
    const I = wlIntro(G), [ns, nf] = wlTm(G), e = Math.max(0, (now - wlT1(G)) / 1000 + I + ns + nf + WL.CNT); if (e < I) return { p: 'in', t: e, l: I - e, n: I };
    let t = e - I, s = 0; for (const [p, n] of [['see', ns], ['fog', nf], ['cnt', WL.CNT], ['aim', wlAt(G)]]) { if (t < s + n) return { p, t, l: s + n - t, n }; s += n; } return { p: 'lock', t, l: 0, n: 1 };
  }
  const wlGo = G => Math.max(1, WL.GO - 0.26 * (G.mode === 'ffa' ? Math.floor((G.tn - 1) / 3) : Math.max(0, G.pn - 1))); // 起雾后最多再走多远。打越久越短，越来越好猜，不会一直打不完
  const WL_END = G => wlTm(G)[0] + wlTm(G)[1], wlHid = p => p === 'fog' || p === 'cnt' || p === 'aim' || p === 'lock'; // 从起雾到开枪：对面看不到人
  const wlPk = {}, wlWk = {};
  function wlProps(G) { // 墙后可以跳上去的三样东西 [x, 哪一种, 多高]：一局一局换位置，两边的墙后摆得一样，每台手机自己算都一样
    const k = G.seed + ':' + G.rd; if (wlPk.k === k) return wlPk.v; const R = rng32(wlHash(k + 'p')), K = [0, 1, 2], v = []; for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [K[i], K[j]] = [K[j], K[i]]; }
    const s = R() < 0.5 ? 1 : -1, X = [s * (0.95 + R() * 0.55), s * (2.45 + R() * 0.75), -s * (1.2 + R() * 1.7)]; X.sort((a, b) => a - b).forEach((x, i) => v.push([wlR2(x), K[i], WL_KIND[K[i]][1]])); wlPk.k = k; wlPk.v = v; return v;
  }
  function wlReach(G, d0) { // 起雾后走得到哪里 [左, 右]。界线刚好在桶旁边就让他走过那个桶，不然看起来像被桶挡住
    const g = wlGo(G), L = wlProps(G); let a = d0 - g, b = d0 + g; for (const [x] of L) if (x > d0 && x > b - 0.55 && x < b + 0.7) b = x + 0.6; for (const [x] of L.slice().reverse()) if (x < d0 && x < a + 0.55 && x > a - 0.7) a = x - 0.6; return [Math.max(-G.hw, a), Math.min(G.hw, b)];
  }
  const wlEl = (G, j) => (j && wlProps(G)[j - 1] ? wlProps(G)[j - 1][2] : 0);
  function wlBase(G) { // 每一局开始时墙上本来就有的洞：很少，两个小的。洞要靠打出来
    const k = G.seed + ':' + G.w + ':' + G.rd; if (wlWk.k === k) return wlWk.v; const R = rng32(wlHash(k)), v = [-1, 1].map(s => [wlR2(s * (1.3 + R() * 1.9)), wlR2(0.55 + R() * 0.75), wlR2(0.12 + R() * 0.03)]); wlWk.k = k; wlWk.v = v; return v;
  }
  const wlShown = G => (G.hl[G.w] || []).slice(-WL.CAP); // 还开着的子弹洞（更旧的已经补好）
  function wlSeen(G, x, p, f, el = 0) { // 从中间那条缝、从墙上的洞看得到这个人吗？看得到就回传那里的 x
    if (Math.abs(x) < WL.SL + 0.3) for (const a of [0, -0.8, 0.8]) for (const y of [0.3, 0.6, 1, 1.4]) if (wlDist(p, f, a * WL.SL - x, y - el) <= 0) return x;
    for (const h of [...wlBase(G), ...wlShown(G)]) { const r = (h[2] || 0.13) * 0.7; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (wlDist(p, f, h[0] + a - x, h[1] + b - el) <= 0) return h[0]; }
    return null;
  }
  function wlSpot(G, x, p, f, el = 0) { // 雾散以后，从洞或缝里看得到他身体的哪一点 [x, y]；看不到 = null
    if (Math.abs(x) < WL.SL + 1) for (const y of [1, 0.6, 1.4, 0.3, 1.9]) for (const a of [0, -0.8, 0.8]) if (wlDist(p, f, a * WL.SL - x, y - el) <= 0) return [a * WL.SL, y];
    for (const h of [...wlBase(G), ...wlShown(G)]) { const r = (h[2] || 0.13) * 0.7; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (wlDist(p, f, h[0] + a - x, h[1] + b - el) <= 0) return [h[0] + a, h[1] + b]; }
    return null;
  }
  const wlX0 = (G, id) => { const n = G.hide.length; return n < 2 ? 0 : wlR2((Math.max(0, G.hide.indexOf(id)) - (n - 1) / 2) * Math.min(0.5, 2.6 / n)); }; // 大家从缝那里开始
  // 电脑（和断线的人）怎么跑：只看种子和时间，每台手机自己算都一样，换房主也不用交接
  const wlPc = new Map();
  function wlPath(G, id, t) {
    const k = G.seed + ':' + G.tn + ':' + id; let L = wlPc.get(k);
    if (!L) {
      const R = rng32(wlHash(k)), hw = G.hw, SE = wlTm(G)[0]; let x = wlX0(G, id), f = R() < 0.5 ? 1 : -1, q = 0.05 + R() * 0.3; L = [[0, x, 0, f, 0], [q, x, 0, f, 0]];
      const go = (to, p) => { const l = hw - WL.LIM[p]; to = clamp(to, -l, l); if (Math.abs(to - x) > 0.05) f = to > x ? 1 : -1; const d = Math.abs(to - x) / WL.SP[p]; q += d + 0.01; x = to; L.push([q, x, p, f, 0]); };
      while (q < SE - 0.15) { const p = R() < 0.2 ? 1 : 0, room = WL.SP[p] * (SE - q); go(x + f * Math.min(room, 0.9 + R() * 2.6), p); q += 0.05; L.push([q, x, p, f, 0]); if (R() < 0.45) f = -f; }
      const d0 = x, [ra, rb] = wlReach(G, d0), near = wlProps(G).map((o, i) => [o, i]).filter(([o]) => o[0] > ra && o[0] < rb); q = Math.max(q, SE + 0.2 + R() * 0.7); const n0 = L.length; L.push([q, x, 0, f, 0]);
      let r = R(), p = 5; for (let i = 0; i < 6; i++) { if (r < WL_PW[i]) { p = i; break; } r -= WL_PW[i]; }
      let j = 0; const bad = (x, e) => !!G.tm && !!(wlSpot(G, x, p, 1, e) || wlSpot(G, x, p, -1, e)); /* 不要站在洞后面 */ if (near.length && R() < 0.3) { const [o, i] = near[Math.floor(R() * near.length)]; if (!bad(o[0], o[2])) { j = i + 1; go(o[0], 0); } } if (!j) { const l = hw - WL.LIM[p], a = Math.max(-l, ra), b = Math.min(l, rb); let to = a + R() * (b - a); for (let i = 0; i < 9 && bad(to, 0); i++) to = a + R() * (b - a); go(to, 0); }
      if (R() < 0.5) f = -f; q += 0.15 + R() * 0.3; L.push([q, x, p, f, j]); { const lim = WL_END(G) - 0.1; if (q > lim) for (let i = n0; i < L.length; i++) L[i][0] = SE + (L[i][0] - SE) * (lim - SE) / (q - SE); } /* 雾比较短：走快一点，雾散前一定走完 */ if (wlPc.size > 60) wlPc.clear(); wlPc.set(k, L);
    }
    let a = L[0], b = L[L.length - 1]; if (t >= b[0]) return { x: b[1], p: b[2], f: b[3], j: b[4], mv: 0 };
    for (let i = 1; i < L.length; i++) if (L[i][0] > t) { a = L[i - 1]; b = L[i]; break; }
    const u = (Math.max(t, a[0]) - a[0]) / Math.max(0.001, b[0] - a[0]), mv = Math.abs(b[1] - a[1]) > 0.02 ? 1 : 0; return { x: a[1] + (b[1] - a[1]) * u, p: mv ? b[2] : a[2], f: mv ? b[3] : a[3], j: 0, mv };
  }
  // ── 规则（只有房主写）──
  const wlSide = (G, t) => G.ids.filter(id => G.team[id] === t), wlLive2 = (G, L) => L.filter(id => G.hp[id] > 0), wlSum = (G, L) => L.reduce((s, id) => s + Math.max(0, G.hp[id] || 0), 0), wlSd = (G, t) => (G.mode === 'duel' ? [G.pr[t]] : wlSide(G, t));
  function wlTurn(G, now) { // 排好下一回合：谁躲、谁射
    if (G.mode === 'ffa') { let i = G.fi; do i = (i + 1) % G.ids.length; while (!(G.hp[G.ids[i]] > 0)); G.fi = i; G.shoot = [G.ids[i]]; G.hide = G.ids.filter(id => id !== G.ids[i] && G.hp[id] > 0); G.w = 0; }
    else { const t = (G.half + G.a + G.rd) % 2; G.hide = wlLive2(G, wlSd(G, t)); G.shoot = wlSd(G, 1 - t).filter(id => G.hp0[id] > 0); G.w = t; } // 这一轮开始时还活着的都有一枪：先被打死的那边也有最后一枪，先手后手才公平
    G.sn = {}; G.shoot.forEach(id => (G.sn[id] = 1)); G.hl[G.w] = (G.hl[G.w] || []).slice(-WL.CAP - 3); G.st = 'aim'; G.at = now + 250; if (G.am) { const q = ([a, b]) => wlR2(a + Math.random() * (b - a)); G.tm = [q(WL.SE), q(WL.FO)]; G.at -= Math.round((WL.SEE + WL.FOG - G.tm[0] - G.tm[1]) * 1000); } G.fat = 0; G.lk = null; G.res = null; G.hp1 = null; if (G.am) wlSpec(G);
  }
  function wlSpec(G) { // 这一轮有没有花样：第一轮没有，不会连着两轮都有；两边躲一次、射一次是同一种，才公平
    const U = Math.random, un = G.mode === 'team' && wlSide(G, 0).length !== wlSide(G, 1).length; /* 人数不一样：大子弹会帮到人多的那边，只出气球 */ if (G.mode === 'ffa' || !G.half) { const late = G.mode === 'ffa' ? G.tn > G.ids.length : G.pn > 0; G.sp = late && !G.sd && !G.sp && U() < 0.55 ? (!un && U() < 0.5 ? 'big' : 'bal') : ''; }
    G.bl = G.sp === 'bal' ? [wlR2((U() < 0.5 ? -1 : 1) * (0.8 + U() * (G.hw - 1.5))), wlR2(2.75 + U() * 0.3)] : null;
  }
  function wlRound(G) { G.rd++; G.half = 0; G.pn = 0; G.hl = {}; G.sd = 0; G.cut = 0; G.hp = { ...G.hpm }; G.hp0 = { ...G.hpm }; G.fi = -1; }
  function wlCommit(G, lk, aims, now) { // 大家都开枪了：算中不中，写进房间
    if (G.ph !== 'play' || G.st !== 'aim') return false; const L = {}, shots = [], hp = {}, ok = p => [0, 1, 2, 3, 4, 5].includes(p);
    for (const id of G.hide) { const q = lk[id] || [0, 0, 1], p = ok(q[3]) ? q[3] : ok(q[1]) ? q[1] : 0, j = [1, 2, 3].includes(q[4]) ? q[4] : 0, l = G.hw - WL.LIM[p], x = j ? wlProps(G)[j - 1][0] : clamp(+q[0] || 0, -l, l); L[id] = [wlR2(x), WL_OLD[p], q[2] < 0 ? -1 : 1, p, j]; hp[id] = G.hp[id]; }
    for (const id of G.shoot) { const a = aims[id] || [0, 0.8]; shots.push([id, wlR2(clamp(+a[0] || 0, -G.hw + 0.05, G.hw - 0.05)), wlR2(clamp(+a[1] || 0, 0.06, WL.H - 0.1))]); }
    const pop = {}; if (G.bl) { const s = shots.find(([id, x, y]) => G.hp[id] > 0 && Math.hypot(x - G.bl[0], y - G.bl[1]) <= WL.BL); if (s) pop[s[0]] = 1; } // 气球只有一个，先打到的人拿；已经倒下的人打最后一枪，拿不到心
    const big = G.sp === 'big', { res, left } = wlJudge(L, hp, shots, j => wlEl(G, j), big ? WL.BIG : WL.BR, pop); G.lk = L; G.res = res; G.hp1 = { ...G.hp }; Object.assign(G.hp, left); for (const id in pop) G.hp[id] = wlMore(G, id, G.hp[id]);
    for (const r of res) { G.nr[r.by] = wlR2((G.nr[r.by] || 0) + Math.min(3, r.d)); G.ns[r.by] = (G.ns[r.by] || 0) + 1; if (r.hit) { G.ko[r.by] = (G.ko[r.by] || 0) + 1; if (r.hd) G.hs[r.by] = (G.hs[r.by] || 0) + 1; if (!r.l) { G.sc[r.by] = (G.sc[r.by] || 0) + 1; G.dt[r.hit] = G.tn; } } }
    G.hl[G.w] = [...(G.hl[G.w] || []), ...res.map(r => (big ? [r.x, r.y, WL.BGH] : [r.x, r.y]))]; G.st = 'fire'; G.fat = now + 250; G.nm = 0; return true;
  }
  const wlMore = (G, id, h) => Math.max(h, Math.min((G.hpm[id] || 1) + 1, h + 1)); // 多一颗心：最多比开始多一颗
  const wlAvg = (G, id) => (G.nr[id] || 0) / Math.max(1, G.ns[id] || 0);
  function wlOver(st, G, now) { // 比完：排名、今晚分数
    G.ph = 'over'; const by = (a, b) => (G.sc[b] || 0) - (G.sc[a] || 0) || (G.ko[b] || 0) - (G.ko[a] || 0) || wlAvg(G, a) - wlAvg(G, b);
    if (G.mode === 'team') { G.rank = G.ids.slice().sort((a, b) => (G.team[b] === G.winT) - (G.team[a] === G.winT) || by(a, b)); awardTeam(st, wlSide(G, G.winT)); return; }
    if (G.T) G.rank = trnRank(G.T).map(r => r.id); else if (G.mode === 'duel') G.rank = G.rw[0] >= G.rw[1] ? G.pr.slice() : [G.pr[1], G.pr[0]]; else G.rank = G.ids.slice().sort((a, b) => (G.hp[b] > 0) - (G.hp[a] > 0) || (G.hp[b] > 0 ? G.hp[b] - G.hp[a] : (G.dt[b] || 0) - (G.dt[a] || 0)) || by(a, b)); // 大混战：活到最后的赢，越晚倒越前面
    G.win = G.rank[0]; award(st, G.rank);
  }
  const wlOne = G => { const all = wlSd(G, 0).concat(wlSd(G, 1)); all.forEach(id => (G.hp[id] = 1)); G.hp0 = { ...G.hp }; G.sd = 1; }; // 加赛：每人只有一颗心
  const wlCut = (G, L) => { const m = Math.min(...L.map(id => G.hp[id])) - 1; if (m > 0) { L.forEach(id => (G.hp[id] -= m)); G.cut = G.tn + 1; } }; // 打了很久还没分胜负：大家一起少一样多的心，领先的还是领先
  function wlNext(st, now) { // 打完这一回合：下一回合、下一局、或结束
    const G = st.g; if (G.ph !== 'play' || G.st !== 'fire') return false; const go = () => { G.tn++; wlTurn(G, now); return true; };
    if (G.mode === 'ffa') { const L = wlLive2(G, G.ids); if (G.tn === WL.FCUT && L.length > 1) wlCut(G, L); if (L.length > 1 && G.tn < WL.FEND) return go(); wlOver(st, G, now); return true; }
    if (!G.half) { G.half = 1; return go(); } // 两边都躲过一次才看有没有人倒
    const a = wlSum(G, wlSd(G, 0)), b = wlSum(G, wlSd(G, 1)); G.half = 0; G.pn++; let w = a && b ? -1 : a ? 0 : b ? 1 : -1;
    if (w < 0 && G.pn >= WL.END) w = a !== b ? (a > b ? 0 : 1) : wlAvg(G, wlSd(G, 0)[0]) <= wlAvg(G, wlSd(G, 1)[0]) ? 0 : 1; // 打太久：心多的赢，一样多就看平均射得多近
    if (w < 0) { if (!a && !b) wlOne(G); else { if (G.pn === WL.CUT) wlCut(G, wlLive2(G, wlSd(G, 0).concat(wlSd(G, 1)))); G.hp0 = { ...G.hp }; } return go(); }
    G.rw[w]++; G.lw = w; if (G.T) return wlKoNext(st, G, w, now); if (G.rw[w] >= G.need) { G.winT = w; wlOver(st, G, now); return true; } wlRound(G); G.nm = 1; return go();
  }
  // ── 🏆 单挑赛（1 对 1 选了、又超过两个人）：抽签淘汰，其他人看 ──
  function wlKoGo(st, G, now) { // 开始下一场；两个都是电脑的直接算
    for (let i = 0; i < 40; i++) {
      const m = trnReady(G.T)[0]; if (!m) { wlOver(st, G, now); return true; } trnStart(G.T, m.id);
      if (isBot(m.p[0]) && isBot(m.p[1])) { const w = Math.random() < 0.5 ? 0 : 1, pt = [0, 0]; pt[w] = 1; trnFrame(G.T, m.id, w, pt); continue; }
      G.mid = m.id; G.pr = m.p.slice(); G.rw = [0, 0]; wlRound(G); G.a = Math.random() < 0.5 ? 0 : 1; G.nm = 1; G.tn++; G.t0 = G.tn; wlTurn(G, now); return true;
    }
    return true;
  }
  function wlKoNext(st, G, w, now) { const pt = [0, 0]; pt[w] = 1; trnFrame(G.T, G.mid, w, pt); G.lm = [G.pr[w], G.pr[1 - w]]; return wlKoGo(st, G, now); }
  // ── 这台手机 ──
  let wal = null; ['wlp', 'wla', 'wlm'].forEach(t => POS_T.add(t));
  const wlView = (G, id) => (G.hide.includes(id) || (G.team && G.team[id] != null && G.team[id] === G.team[G.hide[0]]) ? 'b' : 'f'); // b = 从墙后面看（躲的那边），f = 从前面看
  const wlMate = (G, id) => (G.mode === 'team' ? G.team[id] === G.team[G.shoot[0]] : G.shoot.includes(id)), wlN = id => esc(id === me.id ? '你' : pname(id));
  const wlGhost = (G, id) => !G.shoot.includes(id) && !G.hide.includes(id) && (G.mode === 'ffa' ? G.ids.includes(id) : G.mode === 'team' ? G.team[id] === G.team[G.shoot[0]] : !!G.T && G.ids.includes(id)); // 出局了、单挑赛在旁边看：可以点墙放记号，开枪后看谁猜得最准
  function wlStop() { if (!wal) return; gfxMkOff(wal); cancelAnimationFrame(wal.raf); removeEventListener('keydown', wal.kd); removeEventListener('keyup', wal.ku); wlOff3(); wal = null; }
  function wlOff3() { const r = wal && wal.r3; if (!r) return; wal.r3 = null; try { Object.values(r.ch).forEach(c => c.a.dispose()); (r.pp || []).forEach(o => o.dispose && o.dispose()); r.own.forEach(o => o.dispose()); Object.values(r.tx).forEach(o => o.dispose()); r.fx.dispose && r.fx.dispose(); if (r.W) r.W.dispose(); r.renderer.dispose(); r.renderer.domElement.remove(); } catch (e) { console.error(e); } }
  function wlSetup(V) {
    const g = V.g, key = code + ':' + V.gid + ':' + g.seed; if (wal && wal.key === key) return wal; wlStop();
    const w = (wal = { key, canvas: document.createElement('canvas'), tn: 0, me: { x: 0, p: 0, f: 1, tx: 0, j: 0 }, pos: {}, ps: {}, aim: { x: 0, y: 1.1, d: 0 }, aims: {}, marks: {}, H: { lk: {}, gl: [], bot: {}, last: {}, px: {}, bh: {}, sf: 0 }, hist: [], keys: {}, last: performance.now(), sent: 0, ev: {}, base: {}, lamp: 1, xr: 0, turn: null, shake: 0, slow: 0, cam: { x: 0, y: 1.6, z: 1 }, win: null, sv: null, fe: 0 });
    w.canvas.className = 'wl2d';
    w.kd = e => { const k = (e.key || '').toLowerCase(); if (/^(arrow|a$|d$|w$|s$| $|[1-6]$)/.test(k)) { w.keys[k] = 1; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); } if (e.repeat) return; if (k === ' ') { const G = wlGet(); if (G && G.hide.includes(me.id)) wlJump(); else wlFire(); } if (/^[1-6]$/.test(k)) wlPose(k - 1); };
    w.ku = e => { delete w.keys[(e.key || '').toLowerCase()]; }; addEventListener('keydown', w.kd); addEventListener('keyup', w.ku);
    const loop = () => { if (!wal || wal.key !== key) return; try { wlFrame(); } catch (e) { console.error(e); } if (wal && wal.key === key) wal.raf = requestAnimationFrame(loop); }; w.raf = requestAnimationFrame(loop);
    if (!window.__wlNo3d) cmLoad3().then(ok => { if (!wal || wal.key !== key) return; if (ok && window.THREE) wal.mk3 = wl3InitG(); else wal.no3d = 1; }); else w.no3d = 1;
    return w;
  }
  function wlNew(G) { // 新的一回合：站在缝后面，准星回中间
    const w = wal, x = wlX0(G, me.id); w.tn = G.tn; w.me = { x, p: 0, f: 1, tx: x, mv: 0, j: 0 }; w.pos = {}; w.aims = {}; w.marks = {}; w.aim = { x: 0, y: 1.1, d: 0 }; w.H = { lk: {}, gl: [], bot: {}, last: {}, px: {}, bh: {}, sf: 0 }; w.hist = []; w.ev = {}; w.lock = null; w.keys = {}; w.fe = 0; w.slow = 0; w.xr = 0; w.fall = {}; w.fa = {}; w.xrt = 0; w.kl = WL.KN; w.kk = []; w.ks = []; w.kn = 0; w.hot = 0; w.hudK = '';
    const o = rel.get('wall:' + w.key + ':' + G.tn); if (o && o.v === 2) { Object.assign(w.me, o.m); Object.assign(w.aim, o.a); if (o.l) w.lock = o.l; } // 重开网页：位置、开枪了没有都接着
  }
  const wlLive = (G, id) => { const p = wal.pos[id]; return p && performance.now() - p.at < 1500; };
  function wlPos(G, id, P) { // 躲的人现在在哪（这台手机看到的）
    if (G.lk) return G.lk[id] ? wlL(G.lk[id]) : null; if (!G.hide.includes(id)) return null;
    if (id === me.id) return wal.me; const q = wal.pos[id]; if (isBot(id) && wlLive(G, id)) return q; if (!isBot(id) && (isOn(id) || wlLive(G, id))) return q || { x: wlX0(G, id), p: 0, f: 1, j: 0, mv: 0 };
    return wlPath(G, id, P.t - (P.p === 'in' ? 99 : 0));
  }
  const wlKnow = (G, id, P) => !G.tm || !wlHid(P.p) || isBot(id) || !isOn(id) || !!(wal.pos[id] && wal.pos[id].d); // 雾散了，还没收到他的新位置：先不画，不然会看到他从旧的地方滑过去
  const wlHp = (G, id) => { if (G.st !== 'fire' || !G.hp1) return G.hp[id] || 0; let h = G.hp1[id] || 0; G.res.slice(0, wal.fe).forEach(r => { if (r.hit === id) h = r.l; if (r.bl && r.by === id) h = wlMore(G, id, h); }); return h; }; // 现在看得到的心：还没飞到的那几枪先不算
  const wlCan = P => P.p === 'see' || P.p === 'fog';
  function wlPose(p) { // 看、雾、3 2 1、瞄的时候都可以换；瞄的时候换得慢一点（太快就等一下再换），不可以一直闪
    const G = wlGet(); if (!wal || !G || G.st !== 'aim' || !G.hide.includes(me.id) || wal.lock) return; const P = wlPh(G, rNow()), m = wal.me; if (!(P.p === 'fog' || (G.tm && (wlCan(P) || wlDg(G, P))))) return; if (m.p === p) { m.np = null; return; }
    if (P.p !== 'fog' && P.p !== 'see' && performance.now() - (m.pt || 0) < 450) { m.np = p; return; } m.np = null; m.pt = performance.now(); m.p = p; const l = G.hw - WL.LIM[p]; m.tx = clamp(m.tx, -l, l); if (P.p !== 'fog' && P.p !== 'see' && !m.j) m.x = clamp(m.x, -l, l); /* 贴着墙边趴下：往里挪一点，不然最后算的位置会跟画面不一样 */ sfx.tap(); fx.vib && fx.vib(8);
  }
  function wlNear(G) { const m = wal.me; let b = 0, bd = 0.8; wlProps(G).forEach((o, i) => { const d = Math.abs(o[0] - m.x); if (d < bd && (m.d0 == null || (o[0] >= wlReach(G, m.d0)[0] && o[0] <= wlReach(G, m.d0)[1]))) { bd = d; b = i + 1; } }); return b; } // 旁边有没有东西可以跳上去
  function wlJump() { const G = wlGet(); if (!wal || !G || G.st !== 'aim' || !G.hide.includes(me.id) || wlPh(G, rNow()).p !== 'fog') return; const m = wal.me, n = m.j ? 0 : wlNear(G); if (!m.j && !n) return; m.j = n; if (n) { m.tx = m.x = wlProps(G)[n - 1][0]; m.hj = (wal.keys.arrowright || wal.keys.d ? 1 : 0) - (wal.keys.arrowleft || wal.keys.a ? 1 : 0); /* 按住箭头跳上去：放开再按才会走下来 */ } sfx.whoosh(); fx.vib && fx.vib(12); wal.hudK = ''; }
  function wlFire() { // 按开枪：打准星现在的地方。只有「瞄」的时候有这个按钮
    const G = wlGet(); if (!wal || !G || G.st !== 'aim' || !G.shoot.includes(me.id) || wal.aim.d || wlPh(G, rNow()).p !== 'aim') return; wal.aim.d = 1; wal.aim.f = rNow(); sfx.flip(); fx.vib && fx.vib(20); wal.sent = 0; wal.hudK = '';
  }
  function wlSay(a, b, c) { const e = $('#wlSay'); if (!e) return; e.className = 'wl-say ' + (c || ''); e.innerHTML = `<b>${a}</b>${b ? `<small>${b}</small>` : ''}`; void e.offsetWidth; e.classList.add('on'); }
  function wlKnock(G, id, x, y) { // 有人敲墙：波、声音；房主的电脑射手会上当
    const w = wal, P = wlPh(G, rNow()), n = performance.now(); if (G.st !== 'aim' || !(P.p === 'cnt' || P.p === 'aim')) return; x = clamp(x, -G.hw + 0.1, G.hw - 0.1); y = clamp(y, 0.15, WL.H - 0.3); w.kk = w.kk.filter(k => n - k.at < 1500); w.kk.push({ id, x, y, at: n }); w.ks.push([x, y]); if (w.ks.length > 40) w.ks.shift(); w.kn++; sfx.drum(); setTimeout(() => sfx.drum(), 130); if (role === 'host') for (const k in w.H.bot) wlLure(G, w.H.bot[k], P.t - WL_END(G) - WL.CNT, x);
  }
  function wlKnockMe(x, y) { // 我敲：点墙上哪里就敲哪里；按按钮 = 随便敲一个地方
    const G = wlGet(), w = wal; if (!w || !G || !G.am || G.st !== 'aim' || w.lock || !G.hide.includes(me.id) || !(w.kl > 0) || performance.now() - (w.kt || 0) < 350) return; const p = wlPh(G, rNow()).p; if (p !== 'cnt' && p !== 'aim') return; if (x == null) { x = (Math.random() * 2 - 1) * (G.hw - 0.4); y = 0.6 + Math.random() * 1.1; }
    w.kt = performance.now(); w.kl--; x = wlR2(x); y = wlR2(y); fx.vib && fx.vib(14); wlKnock(G, me.id, x, y); w.hudK = ''; bcast({ t: 'wlk', id: me.id, tn: G.tn, x, y });
  }
  function wlLure(G, b, T, x) { // 电脑射手听到敲墙：三次有一次相信，准星过去开枪
    const U = Math.random; if (!b || b.sp || T < 0.3 || T > b.at - 0.3 || U() > 0.33) return; const c = wlBotAt(b, T), e = T + 0.4 + U() * 0.5; b.sp = 1; b.a = [wlR2(clamp(x + (U() - 0.5) * 0.4, -G.hw + 0.1, G.hw - 0.1)), wlR2(0.5 + U() * 0.8)]; b.S = [[T, c[0], c[1]], [e, b.a[0], b.a[1]]]; b.at = e + 0.2 + U() * 0.4;
  }
  function wlBotKnock(h, T, hw) { // 电脑躲的时候也会敲：多数敲在别的地方，有时候就敲在自己旁边。回传敲哪里
    const U = Math.random; if (h.kt == null) h.kt = U() < 0.5 ? 0.8 + U() * 2.5 : 99; if (T < h.kt) return null; h.kt = U() < 0.4 ? T + 1 + U() * 2 : 99; const x = U() < 0.65 ? (h.o.x > 0 ? -1 : 1) * U() * (hw - 0.4) : h.o.x + (U() - 0.5); return [wlR2(clamp(x, -hw + 0.3, hw - 0.3)), wlR2(0.5 + U() * 1.1)];
  }
  const wlQ = m => ([0, 1, 2, 3, 4, 5].includes(m.q) ? m.q : m.p); // 旧版手机只有 p
  function wlMsg(m) {
    const G = wlGet(); if (!wal || !G || m.id === me.id || m.tn !== G.tn || wal.tn !== G.tn || G.st !== 'aim') return; const H = wal.H, host = role === 'host';
    if (m.t === 'wlp' && G.hide.includes(m.id)) { if (m.c && G.shoot.includes(me.id)) (wal.ec = wal.ec || {})[m.id] = [m.c, performance.now()]; if (host) H.last[m.id] = [m.x, m.p, m.f, wlQ(m), m.j || 0]; const ft = wlView(G, me.id) !== 'b', ph = wlPh(G, rNow()).p; if (ft && (G.tm ? ph === 'fog' || !!m.d !== wlHid(ph) : m.d || wlHid(ph))) return; /* 雾里的位置：对面的手机不收。雾散了才收（旧规则：一直不收） */ const o = wal.pos[m.id] || (wal.pos[m.id] = { x: m.x }); if (ft && m.d && !o.d) { o.d = 1; o.x = m.x; } Object.assign(o, { tx: m.x, p: wlQ(m), f: m.f, j: m.j || 0, at: performance.now() }); }
    if (m.t === 'wll' && host && G.hide.includes(m.id)) H.lk[m.id] = [m.x, m.p, m.f, wlQ(m), m.j || 0];
    if (m.t === 'wla' && G.shoot.includes(m.id) && (host || G.am || wlMate(G, me.id))) { const o = wal.aims[m.id], e = m.e && m.e[me.id], q = m.n && m.n[0] ? { ...m, x: m.n[0][0], y: m.n[0][1] } : m; if (e) { const l = Math.max(0, performance.now() - e[0] - e[1]) / 2; wal.lat = wal.lat == null ? l : Math.min(wal.lat, l); } q.tf = o && o.tf; if (q.d && !q.tf && wal.lat != null) q.tf = rNow() - wal.lat - (+m.a || 0); wal.aims[m.id] = q; }
    if (m.t === 'wlk' && G.hide.includes(m.id)) wlKnock(G, m.id, +m.x || 0, +m.y || 0);
    if (m.t === 'wlm') { wal.marks[m.id] = m; wal.hudK = ''; }
  }
  function wlShotAt(G, P) { // 第一枪几点开的（还没有 = 0；时间到 = 瞄完那一刻）
    const now = rNow(), a = wlT1(G); let f = 0; for (const id of G.shoot) { const q = id === me.id ? wal.aim : wal.aims[id]; if (q && q.d) { const t = clamp(+q.tf || +q.f || now, Math.min(a, now), now); if (!f || t < f) f = t; } } return f || (P.p === 'lock' ? a + wlAt(G) * 1000 : 0);
  }
  // 两支手机的时钟可以差 0.2 到 0.8 秒，所以不比时钟：躲的人发出去的讯息带一个号，射的人的讯息把号带回来，一来一回的一半 = 路上多久（tf = 用我自己的时钟算，他几点按的）
  const wlEcho = () => { const o = {}, n = performance.now(); for (const id in wal.ec || {}) o[id] = [wal.ec[id][0], Math.round(n - wal.ec[id][1])]; return o; };
  const wlHist = (h, x, j, p, f) => { const t = rNow(), l = h[h.length - 1]; if (l && t - l[0] < 30 && t >= l[0]) return; h.push([t, x, j, p, f]); while (h.length > 90) h.shift(); }, wlBack = (h, f) => { for (let i = h.length - 1; i >= 0; i--) if (h[i][0] <= f) return h[i]; return h[0]; };
  function wlLockMe(G, P) { // 有人开枪了：锁在他开枪那一刻我站的地方（讯息路上的时间不算，两边才公平）
    const w = wal, m = w.me; if (w.lock || !G.hide.includes(me.id) || G.st !== 'aim') return; const f = wlShotAt(G, P); if (!f) return; const h = wlBack(w.hist, f); if (h) { m.x = h[1]; m.j = h[2]; m.p = h[3]; m.f = h[4]; m.np = null; } m.tx = m.x; m.mv = 0; w.lock = wlMine(); w.sent = 0; w.hudK = '';
  }
  // ── 电脑：瞄的时候先假装瞄别的地方；躲的时候看到红线靠近会移开（不是每次都来得及）──
  function wlBotPlan(G, id) { const U = Math.random, bl = G.bl && G.hp[id] > 0 && U() < (G.hp[id] < G.hpm[id] ? 0.45 : 0.2) ? [wlR2(G.bl[0] + (U() - 0.5) * 0.3), wlR2(G.bl[1] + (U() - 0.5) * 0.3)] : null, a = bl || wlBotAim(G, id), S = [[0, 0, 1.1]]; let t = 0.5 + U() * 0.5; for (let i = 1 + Math.floor(U() * 3); i > 0; i--) { const d = U() < 0.5 ? a : wlBotAim(G, id), x = wlR2(clamp(d[0] + (U() - 0.5) * 1.8, -G.hw + 0.3, G.hw - 0.3)), y = wlR2(0.5 + U()); S.push([t, S[S.length - 1][1], S[S.length - 1][2]]); t += 0.4 + U() * 0.4; S.push([t, x, y]); t += 0.4 + U() * 0.9; S.push([t, x, y]); } t += 0.22 + U() * 0.2; S.push([t, a[0], a[1]]); return { a, S, at: t + 0.05 + U() * 0.25, t: 0, sp: bl ? 1 : 0 }; }
  function wlBotAt(b, T) { const L = b.S; for (let i = 1; i < L.length; i++) if (T < L[i][0]) { const p = L[i - 1], q = L[i], u = (T - p[0]) / Math.max(0.001, q[0] - p[0]), k = u * u * (3 - 2 * u); return [wlR2(p[1] + (q[1] - p[1]) * k), wlR2(p[2] + (q[2] - p[2]) * k)]; } return b.a; }
  function wlDodge(G, h, L, dt) { // L = 每条红线在哪
    const o = h.o, U = Math.random, l = G.hw - WL.LIM[o.p], a = Math.max(-l, h.a0 - WL.DG), b = Math.min(l, h.a0 + WL.DG); h.t -= dt; if (h.t <= 0) { h.t = 0.3 + U() * 0.45; let n = 0, d = 9; L.forEach(x => { const e = Math.abs(x - o.x); if (e < d) { d = e; n = x; } }); h.v = o.j ? (d < 0.45 && U() < 0.12 ? (o.x >= n ? 1 : -1) : 0) : d < 0.7 && U() < 0.75 ? (o.x >= n ? 1 : -1) : U() < 0.25 ? (U() < 0.5 ? 1 : -1) : 0; if ((h.v > 0 ? o.x > b - 0.05 : o.x < a + 0.05) && U() < 0.35) h.v = -h.v; if (G.tm && U() < 0.7 && wlSpot(G, o.x, o.p, o.f, wlEl(G, o.j))) { /* 洞里看得到我：移开，移不开就换姿势 */ const s = o.j ? null : [0.15, -0.15, 0.3, -0.3, 0.45, -0.45].find(d => o.x + d >= a && o.x + d <= b && !wlSpot(G, o.x + d, o.p, Math.sign(d), 0)), p = [1, 2, 3, 0].find(p => !wlSpot(G, o.x, p, o.f, wlEl(G, o.j))); if (s) h.v = Math.sign(s); else if (p != null) { o.p = p; if (!o.j) o.x = clamp(o.x, WL.LIM[p] - G.hw, G.hw - WL.LIM[p]); } } }
    const x = h.v ? clamp(o.x + h.v * WL.DS * dt, a, b) : o.x; o.mv = Math.abs(x - o.x) > 0.005 ? 1 : 0; if (o.mv) { o.f = h.v; o.x = x; o.j = 0; }
  }
  function wlBotSpy(G, b, T, L) { // 电脑射手：洞里真的看到人，过一下才发现，准星移过去开枪（一回合一次）
    if (b.sp || T < 0.4 || T > b.at - 0.25) return; const U = Math.random; for (const o of L) { const s = o && wlSpot(G, o.x, o.p, o.f, wlEl(G, o.j)); if (!s || U() > 0.12) continue; const c = wlBotAt(b, T), e = T + 0.35 + U() * 0.4; b.sp = 1; b.a = [wlR2(s[0] + (U() - 0.5) * 0.2), wlR2(Math.max(0.1, s[1] + (U() - 0.5) * 0.2))]; b.S = [[T, c[0], c[1]], [e, b.a[0], b.a[1]]]; b.at = e + 0.15 + U() * 0.3; return; }
  }
  const wlNow = (G, id) => { const H = wal.H, b = H.bh[id], l = H.last[id]; return id === me.id ? wal.me : isBot(id) ? b && b.o : l ? wlL(l) : null; }; // 房主知道的：他现在在哪
  const wlBh = (G, id) => { const q = wlPath(G, id, WL_END(G)); return { o: { ...q, mv: 0 }, a0: q.x, t: 0.3 + Math.random() * 0.4, v: 0, h: [] }; };
  // ── 房主：电脑、收集大家锁住的、写结果 ──
  function wlBotAim(G, id) { // 电脑射手：只用缝和洞里看到的（谁、在哪、往哪边走）来猜，会猜错
    const H = wal.H, U = Math.random, last = {}; H.gl.forEach(q => (last[q.id] = q)); const L = Object.values(last), c = L.length ? L[Math.floor(U() * L.length)] : null, y = () => { let r = U(); for (const [w, v] of WL_YW) { if (r < v) return w; r -= v; } return 0.75; };
    const d0 = !c || U() < 0.1 ? (U() * 2 - 1) * (G.hw - 1) : clamp(c.x + c.v * WL.SP[0] * Math.max(0, wlTm(G)[0] - c.t) * (0.4 + U() * 0.6), -G.hw + 0.4, G.hw - 0.4), P = wlProps(G).filter(o => o[0] > wlReach(G, d0)[0] && o[0] < wlReach(G, d0)[1]), pr = P.length && U() < 0.25 ? P[Math.floor(U() * P.length)] : null;
    if (pr) return [wlR2(pr[0] + (U() - 0.5) * 0.3), wlR2(pr[2] + y() + (U() - 0.5) * 0.2)]; return [wlR2(clamp(d0 + (U() + U() - 1) * wlGo(G), -G.hw + 0.3, G.hw - 0.3)), wlR2(Math.max(0.12, y() + (U() - 0.5) * 0.2))];
  }
  function wlSave(k, f) { // 一定要存到；四秒没动静就再试一次（做两次也没关系：f 里面会看 tn）
    const w = wal, t = performance.now(); if (w.sv && w.sv.k === k && t - w.sv.t < 4000) return; w.sv = { k, t }; saveSure(st => (st.phase !== 'play' || st.game !== 'wall' || !st.g || st.g.v !== 2 || st.g.seed !== +w.key.split(':').pop() ? false : f(st)));
  }
  function wlHost(G, now) {
    if (!wal || G.v !== 2 || G.ph !== 'play' || wal.tn !== G.tn) return; const H = wal.H, P = wlPh(G, now), tn = G.tn;
    if (G.st === 'fire') { if (P.t > P.end + WL.SHOW) wlSave(tn + ':n', st => (st.g.tn === tn ? wlNext(st, rNow()) : false)); return; }
    if (P.p === 'see') for (const id of G.hide) { const q = wlPos(G, id, P); if (!q) continue; const x0 = H.px[id]; H.px[id] = q.x; if (x0 == null) continue; const s = wlSeen(G, q.x, q.p, q.f); if (s != null) { H.gl.push({ t: P.t, id, x: s, v: Math.abs(q.x - x0) < 0.02 ? 0 : q.x > x0 ? 1 : -1 }); if (H.gl.length > 80) H.gl.shift(); } }
    if (P.p !== 'aim' && P.p !== 'lock') return; const T = P.t - WL_END(G) - WL.CNT;
    for (const id of G.shoot) { // 电脑、断线的人：房主帮他瞄
      if (id === me.id || (!isBot(id) && (isOn(id) || wal.aims[id]))) continue; const b = H.bot[id] || (H.bot[id] = wlBotPlan(G, id));
      if (performance.now() - b.t > 140) { b.t = performance.now(); if (G.tm) wlBotSpy(G, b, T, G.hide.map(i => wlNow(G, i))); const [x, y] = wlBotAt(b, T), m = { t: 'wla', id, tn, x, y, d: T >= b.at ? 1 : 0 }; if (m.d) { [m.x, m.y] = b.a; m.n = [b.a]; m.f = b.f || (b.f = now); } wal.aims[id] = m; if (G.am || G.mode === 'team') bcast(m); }
    }
    if (G.am) { wlLockMe(G, P); const f = wlShotAt(G, P), t = performance.now(), dt = H.bt ? Math.min(0.5, (t - H.bt) / 1000) : 0; H.bt = t; // 电脑躲：看到红线会移开。第一枪一响就不动了
      for (const id of G.hide) { if (!isBot(id)) continue; const h = H.bh[id] || (H.bh[id] = wlBh(G, id)); if (!f) { wlDodge(G, h, G.shoot.map(i => (i === me.id ? wal.aim : wal.aims[i])).filter(Boolean).map(a => a.x), dt); wlHist(h.h, h.o.x, h.o.j, h.o.p, h.o.f); const k = P.p === 'aim' ? wlBotKnock(h, T, G.hw) : null; if (k) { wlKnock(G, id, k[0], k[1]); bcast({ t: 'wlk', id, tn, x: k[0], y: k[1] }); } } const o = h.o, m = { t: 'wlp', id, tn, x: wlR2(o.x), p: WL_OLD[o.p], f: o.f, q: o.p, j: o.j, d: 1 }; if (G.tm || wlView(G, me.id) === 'b') { const q = wal.pos[id] || (wal.pos[id] = { x: o.x }); Object.assign(q, { tx: o.x, p: o.p, f: o.f, j: o.j, at: t }); } if (G.ids.length > 2 && t - (h.s || 0) > 230) { h.s = t; bcast(m); } } }
    const okS = G.shoot.every(id => (id === me.id ? wal.aim.d : wal.aims[id] && wal.aims[id].d) || (P.p === 'lock' && !isBot(id) && !isOn(id))), okH = G.hide.every(id => id === me.id || isBot(id) || !isOn(id) || H.lk[id]), over = T - wlAt(G); if (!okS) H.sf = 0; else if (!H.sf) H.sf = performance.now(); if (T < 0.25 || (over < 2.4 && !(okS && (okH || (G.am && performance.now() - H.sf > 2500))))) return; // 都开枪了，还等不到躲的人讲他在哪：2.5 秒后用最后知道的位置
    const lk = {}, am = {}, end = WL_END(G);
    for (const id of G.hide) { if (id === me.id) { lk[id] = wal.lock || wlMine(); continue; } const h = H.bh[id], z = h && wlBack(h.h, wlShotAt(G, P)), q = isBot(id) ? null : H.lk[id] || H.last[id]; if (z) lk[id] = [wlR2(z[1]), WL_OLD[z[3]], z[4], z[3], z[2]]; else if (q) lk[id] = q; else { const b = wlPath(G, id, end); lk[id] = [b.x, WL_OLD[b.p], b.f, b.p, b.j]; } }
    for (const id of G.shoot) { const a = id === me.id ? wal.aim : wal.aims[id]; am[id] = a ? [a.x, a.y] : wlBotAim(G, id); }
    wlSave(tn + ':f', st => (st.g.tn === tn ? wlCommit(st.g, lk, am, rNow()) : false));
  }
  const wlMine = () => { const m = wal.me, G = wlGet(), l = G ? G.hw - WL.LIM[m.p] : 9; return [wlR2(m.j ? m.x : clamp(m.x, -l, l)), WL_OLD[m.p], m.f, m.p, m.j]; };
  // ── 每一格 ──
  function wlSend(G, P, t) { // 送我的位置 / 准星 / 锁住的；一直重送到开枪
    const w = wal, m = w.me; if (G.st !== 'aim') return; const hid = G.hide.includes(me.id), sh = G.shoot.includes(me.id); if (!hid && !sh) return; const aim = P.p === 'aim' || P.p === 'lock'; if (G.am) wlLockMe(G, P); const lk = G.am ? !!w.lock : P.p === 'cnt' || aim;
    if (hid && lk && !w.lock) { m.tx = m.x; w.lock = wlMine(); w.sent = 0; } if (sh && P.p === 'lock' && !w.aim.d) { w.aim.d = 1; w.aim.f = wlT1(G) + wlAt(G) * 1000; w.sent = 0; w.hudK = ''; }
    if (t - w.sent < (lk && hid ? (P.p === 'cnt' || G.am ? 200 : 600) : sh ? 150 : 100)) return; w.sent = t;
    if (hid) { if (lk) bcast({ t: 'wll', id: me.id, tn: G.tn, x: w.lock[0], p: w.lock[1], f: w.lock[2], q: w.lock[3], j: w.lock[4] }); else bcast({ t: 'wlp', id: me.id, tn: G.tn, x: wlR2(m.x), p: WL_OLD[m.p], f: m.f, q: m.p, j: m.j, d: wlHid(P.p) ? 1 : 0, c: Math.round(performance.now()) }); }
    if (sh && aim) bcast({ t: 'wla', id: me.id, tn: G.tn, x: wlR2(w.aim.x), y: wlR2(w.aim.y), n: w.aim.d ? [[wlR2(w.aim.x), wlR2(w.aim.y)]] : [], d: w.aim.d, f: w.aim.f, e: wlEcho(), a: w.aim.d ? Math.max(0, Math.round(rNow() - w.aim.f)) : 0 });
    rel.put('wall:' + w.key + ':' + G.tn, () => ({ v: 2, m: { x: wlR2(m.x), tx: wlR2(m.tx), p: m.p, f: m.f, j: m.j, d0: m.d0, a0: m.a0 }, a: w.aim, l: w.lock }));
  }
  function wlMove(G, P, dt) { // 我在墙后走
    const w = wal, m = w.me, dg = wlDg(G, P); if (m.np != null && performance.now() - (m.pt || 0) >= 450) wlPose(m.np); m.mv = 0; let st = 0; if (G.hide.includes(me.id) && G.st === 'aim' && (wlCan(P) || dg) && !w.lock) {
      const l = G.hw - WL.LIM[m.p], k = w.keys; let a = -l, b = l, dir = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0); if (m.hj) { if (dir === m.hj) dir = 0; else m.hj = 0; }
      if (dir) m.tx = m.x - dir * 0.5; else if (m.dr) m.tx = m.x; m.dr = dir; // 从墙后面看，画面的右边 = 墙的 -x：按右就真的往右
      if (P.p === 'fog') { if (m.d0 == null) m.d0 = wlR2(m.x); const q = wlReach(G, m.d0); a = Math.max(a, q[0]); b = Math.min(b, q[1]); } // 起雾后只能再走一段（脚下亮的那段），看到他往哪边跑才有用
      if (dg) { if (m.a0 == null) m.a0 = wlR2(m.x); a = Math.max(a, m.a0 - WL.DG); b = Math.min(b, m.a0 + WL.DG); a = Math.min(a, b); } // 瞄的时候：只能移一点
      const to = clamp(m.tx, a, b); st = Math.abs(to - m.x) < 0.02 && Math.abs(m.tx - to) > 0.1 ? 1 : 0; m.tx = to; const d = to - m.x, v = (dg ? WL.DS : WL.SP[m.p]) * dt;
      if (!m.j || dir || Math.abs(d) >= 0.3) { if (m.j) { m.j = 0; w.hudK = ''; } if (Math.abs(d) >= 0.015) { m.f = d > 0 ? 1 : -1; m.x += Math.abs(d) <= v ? d : v * m.f; m.mv = Math.abs(d) > 0.04 ? 1 : 0; } }
      if (dg) wlHist(w.hist, m.x, m.j, m.p, m.f);
    }
    if (st) m.sq = performance.now(); m.st = m.sq && performance.now() - m.sq < 700 ? 1 : 0; // 走到底了：上面写「只能走到这里」
  }
  function wlCam(G, P, back, over, dt) { // 镜头看哪里、推多近。看的时候整面墙都在画面里（不可以跟着躲的人，不然就是告诉对面）
    const w = wal, c = w.cam, sh = G.shoot.includes(me.id), hid = G.hide.includes(me.id); let x = 0, y = 1.65, z = 1;
    if (over) z = 1; else if (G.st === 'fire' && G.res.length) { const i = Math.min(G.res.length - 1, Math.max(0, Math.floor((P.t - 0.3 + (G.res.length > 1 ? 0.25 : 0)) / WL.GAPT))), r = G.res[P.p === 'show' ? G.res.length - 1 : i]; x = r.x; y = 1.5; z = 1.7; if (P.p === 'show') { let a = r.x, b = r.x; if (G.res.length > 1 || G.hide.length > 2) { a = -G.hw; b = G.hw; } else G.hide.forEach(id => { const l = G.lk[id]; if (l) { a = Math.min(a, l[0]); b = Math.max(b, l[0]); } }); x = (a + b) / 2; z = clamp((G.hw * 2 + 0.6) / (b - a + 2.6), 1, 1.7); } }
    else if (back) { if (hid && G.am && (P.p === 'cnt' || P.p === 'aim' || P.p === 'lock')) { x = w.me.x * 0.35; y = 1.6; z = 1.12; } /* 看得到整面墙，红线在哪都看得到 */ else if (hid) { x = w.me.x; y = 1.5; z = P.p === 'in' ? 1.25 : 1.5; } } else if (P.p === 'in' || (P.p === 'see' && P.t < 0.3)) { z = 1.8; y = 1.35; } else if ((P.p === 'aim' || P.p === 'lock') && sh) { x = w.aim.x; y = 1.55; z = 1.5; }
    const k = Math.min(1, dt * (G.st === 'fire' ? 4.5 : 5.5)); if (w.ct !== G.tn + (back ? 'b' : 'f') && P.p === 'in') { w.ct = G.tn + (back ? 'b' : 'f'); } c.x += (x - c.x) * k; c.y += (y - c.y) * k; c.z += (z - c.z) * k;
  }
  function wlWin(G, W, H, back) { // 墙在画面的哪里：一米几像素、墙的中间和墙脚在画面哪里（镜头正对着墙，所以是直线换算）
    const land = W > H * 1.15, c = wal.cam, m = land ? Math.min((H - 8) / 5.1, W / (G.hw * 2 + 2.4)) : Math.min(W / (G.hw * 2 + 0.7), H * 0.5 / WL.H), z = land ? 1 + (c.z - 1) * 0.3 : c.z, M = m * z, ay = land ? H * 0.5 : Math.max(H * (back ? 0.49 : 0.5 - Math.min(0.08, (c.z - 1) * 0.12)), 118 + (WL.H + 0.35 - c.y) * M), lim = Math.max(0, G.hw + 0.4 - W / 2 / M), x = clamp(c.x, -lim, lim); return { W, H, m: M, back, land, cx: W / 2 - (back ? -1 : 1) * x * M, yb: ay + c.y * M, x };
  }
  const wlSx = (q, x) => q.cx + (q.back ? -x : x) * q.m, wlSy = (q, y) => q.yb - y * q.m;
  function wlFrame() {
    const G = wlGet(), w = wal; if (!G || !w) return; const t = performance.now(), raw = (t - w.last) / 1000, dt = Math.min(0.05, raw); w.last = t; if (!w.canvas.isConnected) return;
    if (w.tn !== G.tn) wlNew(G); const now = rNow(), P = wlPh(G, now), over = G.ph === 'over', back = wlView(G, me.id) === 'b';
    if (!over) { wlMove(G, P, dt); wlSend(G, P, t); } for (const id in w.pos) { const p = w.pos[id], d = p.tx - p.x; p.mv = Math.abs(d) > 0.03 ? 1 : 0; p.x += Math.abs(d) > 1.6 ? d : clamp(d, -4 * dt, 4 * dt); }
    if (G.st === 'aim' && P.p === 'aim' && !w.aim.d && G.shoot.includes(me.id)) { const k = w.keys, a = w.aim, v = 2.6 * dt; a.x = clamp(a.x + ((k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0)) * v, -G.hw + 0.05, G.hw - 0.05); a.y = clamp(a.y + ((k.arrowup || k.w ? 1 : 0) - (k.arrowdown || k.s ? 1 : 0)) * v, 0.08, WL.H - 0.2); }
    wlEvents(G, P, back, over); w.slow = Math.max(0, w.slow - dt); w.shake = Math.max(0, w.shake - dt * 2.4); const lamp = over || (G.tm && P.p !== 'fog') || w.xrt > t || P.p === 'in' || P.p === 'see' || P.p === 'show' ? 1 : 0; w.lamp += (lamp - w.lamp) * Math.min(1, dt * (lamp ? 7 : 12));
    const xr = !back && (P.p === 'show' || (over && G.lk) || w.xrt > t) ? 1 : 0; w.xr += (xr - w.xr) * Math.min(1, dt * 7); wlCam(G, P, back, over, dt);
    const el = w.canvas, W = el.clientWidth, H = el.clientHeight; if (!W || !H) return; const q = (w.win = wlWin(G, W, H, back)); gfxMkGo(w); wlPaint(G);
    if (w.r3) wl3Draw(G, P, q, dt, raw, over); if (!w.r3 || gfxWait(w.r3)) wl2Draw(G, P, q, over); else if (w.c2) { w.c2 = 0; el.getContext('2d').clearRect(0, 0, el.width, el.height); }
    wlHud(G, P, q, back, over, t);
  }
  function wlEvents(G, P, back, over) { // 每个阶段开始时的字和声音；开枪时一枪一枪
    const w = wal, once = (k, f) => { if (w.ev[k]) return; w.ev[k] = 1; f(); }, hid = G.hide.includes(me.id), sh = G.shoot.includes(me.id), late = P.p === 'show' && P.t > P.end + 0.6;
    if (over) { w.fe = (G.res || []).length; for (const r of G.res || []) if (r.hit) w.fall[r.hit] = 1; return; }
    if (P.p === 'in') once('in', () => { sfx.whoosh(); const last = G.shoot.length && G.shoot.every(id => !(G.hp[id] > 0)); if (G.sd && !G.half && !w.sdS) { w.sdS = 1; wlSay('加赛！', '每人只有一颗心', 'win'); return; } if (G.cut === G.tn) { wlSay('快点分胜负！', '大家的心都变少了', 'win'); return; }
      if (G.sp && (hid || sh)) { const b = G.sp === 'big'; wlSay(b ? '💣 大子弹！' : '❤️ 爱心气球！', b ? (hid ? '轮到你躲，离红线远一点' : '轮到你射，擦到也算') : hid ? '轮到你躲，他可能去打气球' : '轮到你射，打到气球多一颗心', b ? 'bad' : 'win'); sfx.ok(); } else if (hid) wlSay('轮到你躲', last ? '他只剩最后一枪' : '等一下往左或者往右跑', 'hide'); else if (sh) wlSay(last ? '最后一枪！' : '轮到你射', last ? '打倒他才有加赛' : '先看他往哪边跑', 'shoot'); else if (G.mode === 'team') wlSay(back ? '你们队躲' : '你们队射', back ? '帮忙看着' : '你出局了，等一下可以放记号', back ? 'hide' : 'shoot'); else wlSay(`${wlN(G.shoot[0])} 射`, G.hide.length === 1 ? `${wlN(G.hide[0])} 躲` : '看他猜不猜得到'); });
    if (P.p === 'see') once('see', () => sfx.go()); if (P.p === 'fog') once('fog', () => sfx.whoosh());
    if (P.p === 'cnt') { const n = Math.ceil(P.l); if (n > 0 && n <= 3) once('c' + n, () => { sfx.tick(); fx.vib && fx.vib(10); }); } if (P.p === 'aim') { once('aim', () => { sfx.go(); if (sh) fx.vib && fx.vib(24); }); const n = Math.ceil(P.l); if (n <= 3 && n > 0 && sh && !w.aim.d) once('a' + n, () => sfx.tick()); }
    if (G.st !== 'fire') return; const N = G.res.length, F = wlFly(N);
    G.res.forEach((r, i) => { const t0 = wlT0(i); if (P.t < t0) return; const old = P.t > t0 + F + 1; once('s' + i, () => { if (!old) { sfx.shoot(); w.shake = Math.max(w.shake, 0.4); if (w.r3) wl3Shot(r.by); } }); if (P.t >= t0 + F) once('h' + i, () => wlImpact(G, r, i, old)); });
    if (P.p === 'show') once('show', () => { w.hudK = ''; const g = wlGuess(G); if (!late && g.id === me.id) { sfx.win(); fx.vib && fx.vib(20); } if (late || N < 2) return; const h = G.res.filter(r => r.hit); if (!h.length) { sfx.ok(); wlSay(hid ? '全部没打中，安全！' : '全部没打中', '', hid ? 'win' : ''); } });
  }
  function wlImpact(G, r, i, old) { // 子弹到了墙
    const w = wal; w.fe = Math.max(w.fe, i + 1); w.hudK = ''; if (r.hit) { w.fall[r.hit] = 1; if (!old) w.fa[r.hit] = performance.now(); } if (old) { w.pk = ''; return; }
    if (w.r3) wl3Hit(G, r); w.shake = 1; const hid = G.hide.includes(me.id), by = r.by === me.id; if (!r.hit) { if (r.bl) { sfx.pop(); sfx.win(); fx.vib && fx.vib(20); wlSay('❤️ 打中气球！', `${wlN(r.by)} 多一颗心`, hid ? 'miss' : 'win'); return; } sfx.hit(); fx.vib && fx.vib(14); if (r.d > 0.6 && w.ks.some(k => Math.abs(k[0] - r.x) < 0.5)) { sfx.eat(); wlSay('上当了！', hid ? '他相信你敲墙的声音' : '敲墙是骗你的，人不在那里', hid ? 'win' : 'miss'); return; } const n = Math.max(1, Math.round((r.d - WL.BR) * 100)); wlSay(r.d < 0.3 ? '差一点！' : '没打中', n < 200 ? `离${hid && G.hide.length === 1 ? '你' : '他'} ${n} 厘米` : '差很远', hid ? 'win' : 'miss'); return; }
    const mine = r.hit === me.id; w.slow = r.l ? 0.5 : 0.9; w.xrt = performance.now() + 900; (by || !mine ? sfx.big : sfx.lose)(); fx.vib && fx.vib(mine ? [40, 40, 90] : 30); const c = mine ? 'bad' : 'win', who = mine ? '你' : wlN(r.hit);
    if (r.hd) wlSay('爆头！', `${who} 直接倒下`, c + ' head'); else if (r.l) wlSay('打中身体', `${who} 少一颗心，还有 ${r.l} 颗`, c); else wlSay('打中身体', `${who} 没有心了，倒下`, c);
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
      for (let i = 0; i <= 5; i++) { const X = W * i / 5 - 0.05 * S; x.fillStyle = '#7d5a46'; x.fillRect(X, 0, 0.1 * S, H); x.fillStyle = 'rgba(255,220,170,.2)'; x.fillRect(X, 0, 3, H); x.fillStyle = 'rgba(20,8,24,.35)'; x.fillRect(X + 0.1 * S, 0, 5, H); }
      x.fillStyle = '#8a6450'; x.fillRect(0, H - 0.12 * S, W, 0.12 * S); x.fillStyle = 'rgba(255,220,170,.2)'; x.fillRect(0, H - 0.12 * S, W, 3);
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(24,14,48,.5)'); g.addColorStop(0.5, 'rgba(24,14,48,.05)'); g.addColorStop(1, 'rgba(24,14,48,.35)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    } else {
      const P = G.mode === 'team' ? (G.w ? 1 : 0) : (G.w + G.rd + G.seed) % 4, [a, b, t1, t2] = [['#f6c9a4', '#dd8d74', '#c9483f', '#fbe6c8'], ['#a9d8d6', '#5fa3b4', '#2b5fa8', '#f2ead2'], ['#f7e0a6', '#e0ac62', '#2f8f83', '#fbeccb'], ['#e8c2dc', '#b27cb8', '#7a3f8c', '#f8e6ea']][P];
      let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 420; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,250,235,.10)' : 'rgba(80,30,50,.06)'; const s = 4 + R() * 26; x.beginPath(); x.ellipse(R() * W, R() * H, s, s * 0.5, R() * 3, 0, 7); x.fill(); }
      x.save(); x.globalAlpha = 0.2; x.fillStyle = t1; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.round(1.25 * S)}px "Noto Sans SC","Microsoft YaHei",sans-serif`; const nm = ['茶室', '冰室', '杂货', '戏院'][(G.w + G.rd + G.seed) % 4]; x.fillText(nm[0], W * 0.27, H * 0.33); x.fillText(nm[1], W * 0.73, H * 0.33); x.restore();
      for (let i = 0; i < 6; i++) { const X = W * (i + 0.2 + R() * 0.6) / 6, Y = H * (0.1 + R() * 0.42), r = (0.24 + R() * 0.26) * S; x.save(); wlPoly(x, X, Y, r, i * 77 + G.seed); x.lineWidth = 0.05 * S; x.strokeStyle = 'rgba(255,248,230,.75)'; x.stroke(); x.clip(); wlBrick(x, X - r * 1.2, Y - r * 1.2, r * 2.4, r * 2.4, S, R, ['#cf7355', '#c4634a', '#d98566', '#b95a48'], '#8c4a44'); const q = x.createLinearGradient(0, Y - r, 0, Y); q.addColorStop(0, 'rgba(50,16,40,.5)'); q.addColorStop(1, 'rgba(50,16,40,0)'); x.fillStyle = q; x.fillRect(X - r * 1.2, Y - r * 1.2, r * 2.4, r * 1.2); x.restore(); }
      const T = G.hw * 2 / Math.round(G.hw * 2 / 0.34) * S, y0 = H - 2 * T; for (let j = 0; j < 2; j++) for (let X = 0, i = 0; X < W - 2; X += T, i++) { const o = (i + j) % 2, Y = y0 + j * T; x.fillStyle = o ? t2 : t1; x.fillRect(X, Y, T, T); x.fillStyle = o ? t1 : t2; x.save(); x.translate(X + T / 2, Y + T / 2); for (let n = 0; n < 4; n++) { x.rotate(Math.PI / 2); x.beginPath(); x.ellipse(0, T * 0.21, T * 0.09, T * 0.17, 0, 0, 7); x.fill(); } x.fillStyle = '#ffcf5a'; x.beginPath(); x.arc(0, 0, T * 0.09, 0, 7); x.fill(); x.restore(); x.strokeStyle = 'rgba(40,20,50,.28)'; x.lineWidth = 2; x.strokeRect(X + 1, Y + 1, T - 2, T - 2); }
      x.fillStyle = t1; x.fillRect(0, y0 - 0.07 * S, W, 0.07 * S); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, y0 - 0.07 * S, W, 3);
      wlProps(G).forEach(q => wlChalk(x, (G.hw + q[0]) * S, H, q[1], S)); // 粉笔画：这里后面有东西可以站上去
      g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(48,22,80,.45)'); g.addColorStop(0.22, 'rgba(48,22,80,.06)'); g.addColorStop(0.75, 'rgba(48,22,80,.08)'); g.addColorStop(1, 'rgba(48,22,80,.4)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
    return (wal.base[k] = c);
  }
  function wlChalk(x, X, H, k, S) { // 墙上的粉笔画，跟后面那样东西一样高一样宽
    const [, h, w] = WL_KIND[k], a = X - w / 2 * S, b = H - h * S, W = w * S, h0 = h * S; x.save(); x.lineCap = x.lineJoin = 'round';
    const draw = () => { x.beginPath(); if (k === 1) { x.rect(a, b, W, h0); x.moveTo(a, b); x.lineTo(a + W, H); x.moveTo(a + W, b); x.lineTo(a, H); } else { x.ellipse(X, b + 0.05 * S, W / 2, 0.06 * S, 0, 0, 7); x.moveTo(a, b + 0.05 * S); x.lineTo(a, H); x.moveTo(a + W, b + 0.05 * S); x.lineTo(a + W, H); for (const u of k ? [0.3, 0.75] : [0.36, 0.68]) { x.moveTo(a, b + h0 * u); x.quadraticCurveTo(X, b + h0 * u + 0.07 * S, a + W, b + h0 * u); } } x.stroke(); };
    x.fillStyle = 'rgba(40,20,60,.2)'; x.fillRect(a, b, W, h0); x.strokeStyle = 'rgba(40,18,50,.5)'; x.lineWidth = 0.075 * S; draw(); x.strokeStyle = '#fffdf2'; x.lineWidth = 0.035 * S; draw(); x.fillStyle = '#fffdf2'; x.strokeStyle = 'rgba(40,18,50,.6)'; x.lineWidth = 0.03 * S; const y = b - 0.13 * S, q = 0.13 * S; x.beginPath(); x.moveTo(X, y - q); x.lineTo(X + q, y + 0.1 * q); x.lineTo(X + q * 0.4, y + 0.1 * q); x.lineTo(X + q * 0.4, y + 0.8 * q); x.lineTo(X - q * 0.4, y + 0.8 * q); x.lineTo(X - q * 0.4, y + 0.1 * q); x.lineTo(X - q, y + 0.1 * q); x.closePath(); x.stroke(); x.fill(); x.restore();
  }
  function wlSlit(x, S, G, back) { // 墙中间那条直的缝：边是破的，挖空
    const X = G.hw * S, H = WL.H * S, w = WL.SL * S, t = H - WL.SLH * S, R = rng32(wlHash(G.seed + 'slit' + G.w + G.rd)), n = 13, l = [], r = []; for (let i = 0; i <= n; i++) { const y = t + (H - t) * i / n, k = i ? 1 : 0.35; l.push([X - w * k * (0.86 + R() * 0.24), y]); r.push([X + w * k * (0.86 + R() * 0.24), y]); } const path = g => { x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] - g, p[1] - (i ? 0 : g))); r.slice().reverse().forEach((p, i) => x.lineTo(p[0] + g, p[1] - (i === n ? g : 0))); x.closePath(); };
    path(0.085 * S); x.fillStyle = back ? '#8f7690' : '#fff0d8'; x.fill(); path(0.04 * S); x.fillStyle = back ? '#4a3350' : '#a85c4c'; x.fill(); x.globalCompositeOperation = 'destination-out'; path(0); x.fillStyle = '#000'; x.fill(); x.globalCompositeOperation = 'source-over'; path(0); x.lineWidth = 0.022 * S; x.strokeStyle = back ? 'rgba(24,10,34,.8)' : 'rgba(70,24,36,.75)'; x.stroke();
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
      wlSlit(x, S, G, sf === 'b'); wlBase(G).forEach(q => put(sf, q, q[2])); L.slice(Math.max(0, n - WL.CAP), n).forEach(q => put(sf, q, q[2] || 0.13)); w.pd = { ...(w.pd || {}), [sf]: n }; if (w.r3) w.r3.tx[sf].needsUpdate = true; if (sf === 'f') wlGlow(G, n); return;
    }
    for (const sf of ['f', 'b']) if (w.pd[sf] < n) { L.slice(w.pd[sf], n).forEach(q => put(sf, q, q[2] || 0.13)); w.pd[sf] = n; if (sf === 'f') wlGlow(G, n); }
  }
  function wlGlow(G, n) { // 灯光从洞里漏出来（另外一张小图，起雾就淡掉）
    const w = wal, S = 48, c = w.gl || (w.gl = document.createElement('canvas')); c.width = Math.round(G.hw * 2 * S); c.height = Math.round(WL.H * S); const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter';
    { const X = G.hw * S, w = WL.SL * S, g = x.createLinearGradient(X - w * 3, 0, X + w * 3, 0); g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(0.31, 'rgba(255,170,80,.34)'); g.addColorStop(0.36, 'rgba(255,180,90,.03)'); g.addColorStop(0.64, 'rgba(255,180,90,.03)'); g.addColorStop(0.69, 'rgba(255,170,80,.34)'); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(X - w * 3, (WL.H - WL.SLH) * S, w * 6, WL.SLH * S); }
    [...wlBase(G), ...(G.hl[G.w] || []).slice(Math.max(0, n - WL.CAP), n)].forEach(q => { const X = (G.hw + q[0]) * S, Y = (WL.H - q[1]) * S, r = (q[2] || 0.13) * S * 3.4, g = x.createRadialGradient(X, Y, r * 0.2, X, Y, r); g.addColorStop(0, 'rgba(255,190,96,0)'); g.addColorStop(0.1, 'rgba(255,180,90,.05)'); g.addColorStop(0.17, 'rgba(255,176,86,.42)'); g.addColorStop(0.45, 'rgba(255,140,60,.13)'); g.addColorStop(1, 'rgba(255,110,40,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); }); if (w.r3) w.r3.tx.g.needsUpdate = true;
  }
  // ── 姿势（跟 WL_SH 一样大；每个角色都一样高）──
  const WL_SC = [[1, 1], [1, 1], [1, 0.75], [0.68, 1.3], [0.95, 1.1], [1, 1]];
  function wlAnims() { if (typeof CHX_AN !== 'object' || CHX_AN.wlcr) return;
    CHX_AN.wlcr = { d: 2.4, loop: 1, m: 'scared', f(p, k, t, d) { CHX_AN.sit.f(p, k, t, d); p.Ly = p.Ry = -0.3; p.Lx = p.Rx = 0.3; p.Lz = p.Rz = 0.5; p.sq = 0.8 + Math.sin(k * chxTau) * 0.008; } };
    CHX_AN.wlcw = { d: 0.5, loop: 1, cyc: 0.5, m: 'scared', f(p, k, t, d) { CHX_AN.walk.f(p, k, t, d); p.hy -= 0.13; p.ca = 0.3; p.na = -0.2; p.sq = 0.8; } };
    CHX_AN.wlpr = { d: 2.6, loop: 1, m: 'scared', f(p, k, t, d) { CHX_AN.crawl.f(p, 0.03 * Math.sin(k * chxTau), t, d); } };
    CHX_AN.wlam = { d: 2.6, loop: 1, m: 'focus', f(p, k, t, d) { CHX_AN.aim.f(p, k, t, d); const b = Math.sin(k * chxTau) * 0.012; p.Rx = 1; p.Ry = 0.1 + b; p.Rz = 0.5; p.Re = 0.2; p.Lx = 0.12; p.Ly = -0.42; p.Lz = 0.2; p.Le = 0.3; p.Ll = 0; } }; // 一只手伸到旁边拿枪：从背后看得到
    CHX_AN.wlst = { d: 0.3, m: 'focus', f(p, k, t, d) { CHX_AN.wlam.f(p, 0, t, d); const r = chxKf(k, [0, 0, 0.16, 1, 0.5, -0.12, 1, 0]); p.Ry += r * 0.3; p.Rz -= r * 0.2; p.ca -= r * 0.2; p.na -= r * 0.12; p.hz = -r * 0.03; p.sq = 1 - r * 0.04; } };
    CHX_AN.wlsd = { d: 2.2, loop: 1, m: 'scared', f(p, k, t, d) { CHX_AN.idle.f(p, k, t, d); const b = Math.sin(k * chxTau) * 0.02; p.Ly = p.Ry = 0.86 + b; p.Lx = p.Rx = 0.06; p.Lz = p.Rz = 0.04; p.Fw = p.Gw = 0; p.Fx = p.Gx = 0; p.na = -0.06; } };
    CHX_AN.wlol = { d: 1.7, loop: 1, m: 'scared', f(p, k, t, d) { CHX_AN.idle.f(p, k, t, d); const b = Math.sin(k * chxTau), c = Math.cos(k * chxTau); p.Fx = -0.05; p.Fw = 0; p.Gx = 0.07; p.Gy = 0.2; p.Gz = 0.1; p.Gp = 0.5; p.Gw = 0.5; p.hx = -0.012 + b * 0.012; p.cc = b * 0.07; p.nc = -b * 0.12; p.Lx = p.Rx = 1; p.Ly = 0.12 + b * 0.2; p.Ry = 0.12 - b * 0.2; p.Lz = p.Rz = 0.05; p.Le = p.Re = 0.1; p.st = 0.1 + c * 0.02; } }; // 单脚站：两只手打开，摇来摇去
    CHX_AN.wlln = { d: 2.4, loop: 1, m: 'smug', f(p, k, t, d) { CHX_AN.idle.f(p, k, t, d); const b = Math.sin(k * chxTau) * 0.02; p.Ly = p.Ry = -0.9 + b; p.Lx = p.Rx = 0.12; p.Lz = p.Rz = 0.02; p.Fw = p.Gw = 0; p.nc = 0.12; p.hy = 0; } }; // 斜着站：整个人直直斜过去（转的是整个人，见 wlLean）
  }
  const wlLean = p => (WL_SH[p].r || 0);
  const WL_AS = { wlcr: 'sit', wlcw: 'walk', wlpr: 'crawl', wlam: 'aim', wlst: 'aim', wlsd: 'idle', wlol: 'idle', wlln: 'idle' }; // 画好之前先用的（Worker 会画的动作）
  const wlAn = (p, mv) => [mv ? 'run' : 'idle', mv ? 'wlcw' : 'wlcr', mv ? 'crawl' : 'wlpr', mv ? 'run' : 'wlsd', mv ? 'run' : 'wlol', mv ? 'run' : 'wlln'][p];
  // ── 3D ──
  function* wl3InitG() { // 夜里的老街：两排店屋，中间一面墙。一格做一点
    const w = wal, T = THREE, G = wlGet(); if (!G) return; let rd; try { rd = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { w.no3d = 1; return; } w.mkR = rd; rd.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); yield;
    wlAnims(); const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 260), hw = G.hw, own = [], keep = o => (own.push(o), o), r = { renderer: rd, scene: sc, cam, own, ch: {}, tx: {}, m: {}, T }; yield;
    const th = { ...WK_THEMES.market, wet: 0 }, X = hw + 1.1, items = [];
    for (let i = -2; i <= 2; i++) { items.push(['shophouse', i * 4.75 + 1.2, -19, 0, { seed: 3 + i }]); items.push(['shophouse', i * 4.75 - 1.2, 19, Math.PI, { seed: 9 + i }]); }
    items.push(['lamppost', -X - 0.9, 1.5, 0.4, {}], ['lamppost', X + 0.9, -1.5, Math.PI, {}], ['crate', X + 0.1, 0.9, 0.3, {}], ['crate', X + 0.7, 1.5, -0.2, {}], ['barrel', -X, 0.8, 0, {}], ['plasticstool', -X - 0.2, 2.4, 0.5, {}], ['trashcan', X + 1.6, 1, 0, {}], ['cone', X + 0.2, 3, 0, {}], ['barrel', X, -1, 0, {}], ['crate', -X - 0.1, -1, 0.2, {}], ['gastank', -X - 0.8, -0.8, 0, {}], ['planter', X + 0.8, -0.9, 0, {}], ['sandbags', -1.15, 4.9, 0, {}], ['sandbags', 1.15, 4.9, 0, {}], ['scooter', -X - 1.9, 3.4, 0.9, {}], ['scooter', X + 1.9, -3.2, -0.8, {}]);
    r.W = yield* wkMapG(sc, rd, th, { seed: 7, size: 26, items, belt: false, shadowR: 13, ground: { w: 44, d: 46 } }); { const gr = r.W.ground.children.find(m => m.name === 'wkgr'); if (gr) hidThinGround(gr, 7); } /* 平的地：颜色一样的格子合起来（躲猫猫那个），看起来一样，少几千个三角形 */ yield;
    const box = (W, H, D, c, x, y, z, o) => { const m = new T.Mesh(keep(new T.BoxGeometry(W, H, D)), wkMat(c, o)); m.position.set(x, y, z); m.castShadow = true; sc.add(m); return m; }, wd = hw * 2;
    for (const s of [-1, 1]) { box(0.34, WL.H + 0.3, 0.46, 0x3f6f86, s * (hw + 0.17), (WL.H + 0.3) / 2, 0); box(0.44, 0.16, 0.56, 0xf3e2c0, s * (hw + 0.17), WL.H + 0.38, 0); box(0.44, 0.22, 0.56, 0x2c4f66, s * (hw + 0.17), 0.11, 0); } yield;
    box(wd, 0.2, 0.36, 0xf3e2c0, 0, WL.H + 0.1, 0); box(wd + 0.1, 0.1, 0.5, 0xc9583f, 0, WL.H + 0.25, 0); yield;
    const bulb = new T.InstancedMesh(keep(new T.SphereGeometry(0.055, 8, 6)), keep(new T.MeshBasicMaterial({ color: 0xffe2a0 })), Math.round(wd / 0.42)), o4 = new T.Matrix4(); for (let i = 0; i < bulb.count; i++) bulb.setMatrixAt(i, o4.makeTranslation(-hw + (i + 0.5) * wd / bulb.count, WL.H - 0.07 - Math.sin((i % 5) / 4 * Math.PI) * 0.07, 0.24)); bulb.frustumCulled = false; sc.add(bulb); yield;
    // 墙后的房间：暖色的墙纸，灯一熄就全黑
    const rc = document.createElement('canvas'); rc.width = rc.height = 256; { const x = rc.getContext('2d'), g = x.createRadialGradient(128, 90, 10, 128, 128, 190); g.addColorStop(0, '#ffdf96'); g.addColorStop(0.55, '#ffb95e'); g.addColorStop(1, '#d9752f'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.fillStyle = 'rgba(190,90,40,.14)'; for (let i = 0; i < 16; i += 2) x.fillRect(i * 16, 0, 16, 256); }
    const rt = keep(new T.CanvasTexture(rc)); rt.colorSpace = T.SRGBColorSpace; r.m.room = keep(new T.MeshBasicMaterial({ map: rt, fog: false })); r.room = new T.Mesh(keep(new T.PlaneGeometry(wd + 1.8, WL.H + 0.4)), r.m.room); r.room.position.set(0, WL.H / 2, -1.5); sc.add(r.room); yield;
    const sc2 = document.createElement('canvas'); sc2.width = 256; sc2.height = 8; { const x = sc2.getContext('2d'), g = x.createLinearGradient(0, 0, 32, 0); for (let i = 0; i < 8; i++) { const q = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); q.addColorStop(0, '#241446'); q.addColorStop(0.45, '#4a2f7c'); q.addColorStop(1, '#1c0f38'); x.fillStyle = q; x.fillRect(i * 32, 0, 32, 8); } } const st = keep(new T.CanvasTexture(sc2)); st.colorSpace = T.SRGBColorSpace; st.wrapS = T.RepeatWrapping; st.repeat.set(3, 1);
    r.m.shade = keep(new T.MeshBasicMaterial({ map: st, transparent: true, opacity: 0, fog: false, depthWrite: false })); r.shade = new T.Mesh(keep(new T.PlaneGeometry(wd, WL.H)), r.m.shade); r.shade.position.set(0, WL.H / 2, -0.09); r.shade.renderOrder = 3; sc.add(r.shade); // 起雾以后：洞和缝后面拉上布帘，看不到人
    r.geo = keep(new T.PlaneGeometry(wd, WL.H)); for (const sf of ['f', 'b']) { r.m[sf] = keep(new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.02, fog: false })); const m = new T.Mesh(r.geo, r.m[sf]); m.position.set(0, WL.H / 2, sf === 'f' ? 0.05 : -0.05); if (sf === 'b') m.rotation.y = Math.PI; m.renderOrder = 5; sc.add(m); r[sf] = m; } yield;
    w.fz = w.fz || {}; wal.pk = ''; for (const sf of ['f', 'b']) { const b = wlBaseCv(G, sf === 'b'); yield; if (!w.fz[sf]) { const c = (w.fz[sf] = document.createElement('canvas')); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); } r.tx[sf] = wl3Tx(w.fz[sf]); r.m[sf].map = r.tx[sf]; yield; }
    if (!w.gl) wlGlow(G, wlVis(G)); r.tx.g = wl3Tx(w.gl); r.m.g = keep(new T.MeshBasicMaterial({ map: r.tx.g, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); r.g = new T.Mesh(r.geo, r.m.g); r.g.position.set(0, WL.H / 2, 0.07); r.g.renderOrder = 6; sc.add(r.g); yield;
    r.fx = wkFx(sc, { max: 220 }); yield; const bg = keep(new T.BoxGeometry(0.09, 0.09, 1)); bg.translate(0, 0, -0.5); r.bul = new T.Mesh(bg, keep(new T.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, fog: false }))); r.bul.visible = false; r.bul.renderOrder = 8; r.bul.frustumCulled = false; r.head = new T.Mesh(keep(new T.SphereGeometry(0.11, 10, 8)), keep(new T.MeshBasicMaterial({ color: 0xfff6d8, fog: false }))); r.head.visible = false; r.head.renderOrder = 8; sc.add(r.bul, r.head); yield;
    r.pp = [wkProp('barrel'), wkProp('crate', { color: 0xc98a4a }), wlTin(T, keep)]; for (const o of r.pp) { o.visible = false; sc.add(o); } yield;
    r.gun = keep(wlGun(T)); for (const id of G.ids) { wl3Man(r, G, id); yield; } r.v = new T.Vector3(); rd.jkSoft().domElement.className = 'wl3d';
    if (wal !== w) return; w.r3 = r; w.pk = ''; const cv = $('#wlCv'); if (cv) cv.insertBefore(rd.domElement, cv.firstChild);
  }
  function wlTin(T, keep) { // 大罐头：铁罐，包一张红白的纸
    const g = new T.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e2483d'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff4dc'; x.fillRect(0, 74, 512, 108); x.fillStyle = '#ffcf5a'; x.fillRect(0, 66, 512, 10); x.fillRect(0, 180, 512, 10); x.fillStyle = '#c23a34'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 84px "Noto Sans SC","Microsoft YaHei",sans-serif'; x.fillText('沙丁鱼', 128, 130); x.fillText('沙丁鱼', 384, 130);
    const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; const h = WL_KIND[2][1], r = WL_KIND[2][2] / 2, a = new T.Mesh(keep(new T.CylinderGeometry(r * 0.97, r * 0.97, h - 0.12, 24, 1, true)), keep(new T.MeshLambertMaterial({ map: t }))); a.position.y = h / 2; g.add(a);
    for (const [y, d, k] of [[0.03, 0.06, r], [h - 0.03, 0.06, r], [h - 0.05, 0.05, r * 0.9]]) { const m = new T.Mesh(keep(new T.CylinderGeometry(k, k, d, 24)), wkMat(0xc9d3de)); m.position.y = y; g.add(m); } return g;
  }
  const wl3Tx = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  function wl3Tex(sf) { const r = wal.r3; r.tx[sf].dispose(); r.tx[sf] = wl3Tx(wal.fz[sf]); r.m[sf].map = r.tx[sf]; }
  function wlGun(T) { // 玩具枪：几个方块合成一个
    const P = [], N = [], C = [], c = new T.Color(); for (const [w, h, d, x, y, z, k] of [[0.1, 0.15, 0.42, 0, 0.05, 0.16, 0xffa64d], [0.07, 0.08, 0.34, 0, 0.09, 0.5, 0x3f4a78], [0.12, 0.12, 0.08, 0, 0.09, 0.7, 0xffd45a], [0.07, 0.17, 0.09, 0, -0.07, 0.03, 0x3f4a78], [0.05, 0.07, 0.16, 0, 0.17, 0.16, 0x6fe0ff]]) { const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(k); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); g.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  function wl3Man(r, G, id) { const T = THREE, a = chx3(id, { h: WL.MH, even: true, ring: false, team: G.team ? G.team[id] : null }), g = new T.Group(), gun = new T.Mesh(r.gun, wkMat(0xffffff, { vertexColors: true })); gun.visible = false; gun.scale.setScalar(1.5); a.hr.add(gun); g.add(a.g); g.visible = false; r.scene.add(g); return (r.ch[id] = { a, g, gun, sx: 1, sy: 1, ry: 0, rz: 0, y: 0, an: '' }); }
  function wl3Shot(by) { const r = wal.r3, c = r.ch[by]; if (!c || !c.gun.visible) return; c.gun.getWorldPosition(r.v); r.fx.spark(r.v.x, r.v.y + 0.1, r.v.z - 0.6, { n: 7, c: 0xffe27a, s: 0.5 }); r.fx.smoke(r.v.x, r.v.y + 0.1, r.v.z - 0.6, { n: 3, s: 0.25, c: 0xfff0d8 }); c.a.set('wlst', { once: 1, then: 'wlam', t: 0 }); }
  function wl3Hit(G, h) { const r = wal.r3, z = wlView(G, me.id) === 'b' ? -0.25 : 0.25; r.fx.hit(h.x, h.y, z, { c: h.hit ? 0xff5a6a : 0xffd84a }); r.fx.smoke(h.x, h.y, z, { n: 7, s: 0.42, c: 0xf0dcc4 }); r.fx.spark(h.x, h.y, z, { n: h.hit ? 16 : 8, c: h.hit ? 0xff8a9a : 0xffc27a }); }
  const wlGap = G => Math.min(1.3, (G.hw - 0.2) * 2 / 2.03 / G.shoot.length), WL_Z = 6.6; // 射的人站在镜头前面，低一点，不可以挡住墙
  function wl3Draw(G, P, q, dt, raw, over) {
    const w = wal, r = w.r3, T = r.T, el = r.renderer.domElement, t = performance.now(), sd = dt * (w.slow > 0 ? 0.35 : 1); if (r.W0 !== q.W || r.H0 !== q.H) { r.W0 = q.W; r.H0 = q.H; r.renderer.setSize(q.W, q.H, false); }
    if (wkAuto(r.W, r.renderer, raw) === '2d' && !window.__wlKeep3d) { fx.toast && fx.toast('手机有点慢，换成平面画面'); wlOff3(); w.no3d = 1; return; }
    // 镜头：换边时绕过墙
    const to = q.back ? 1 : 0; if (w.turn == null) w.turn = to; w.turn += clamp(to - w.turn, -dt * 1.15, dt * 1.15); const u = w.turn * w.turn * (3 - 2 * w.turn), A = u * Math.PI, D = 13, cy = 3.6, sk = w.shake * w.shake * 5, ox = Math.sin(t * 0.071) * sk, oy = Math.cos(t * 0.093) * sk, k = 1 / D; r.cam.position.set(Math.sin(A) * D, cy, Math.cos(A) * D); r.cam.rotation.set(0, A, 0); r.cam.updateMatrixWorld();
    const cx = q.cx + ox, yb = q.yb + oy; r.cam.projectionMatrix.makePerspective(-cx / q.m * k, (q.W - cx) / q.m * k, (yb / q.m - cy) * k, ((yb - q.H) / q.m - cy) * k, 1, 260); r.cam.projectionMatrixInverse.copy(r.cam.projectionMatrix).invert();
    const L = w.lamp, mid = u > 0.02 && u < 0.98; r.m.shade.opacity = q.back || w.xr > 0.05 ? 0 : 1 - L; r.shade.visible = r.m.shade.opacity > 0.01; r.m.g.opacity = L * (1 - w.xr * 0.8); r.m.f.color.setRGB(1, 1, 1); r.m.b.color.setRGB(1, 1, 1); r.m.f.opacity = 1 - w.xr * 0.86; r.g.visible = r.f.visible = u < 0.5; r.b.visible = !r.f.visible;
    wlProps(G).forEach(([x, k]) => { const o = r.pp[k]; o.visible = true; o.position.set(x, 0, q.back ? -0.42 : -0.78); o.scale.set(1, 1, q.back ? 0.8 : 0.5); });
    const show = P.p === 'show' || over, dark = G.tm ? P.p === 'fog' : wlHid(P.p), sh = G.shoot.length;
    for (const id of G.ids) {
      const c = r.ch[id] || wl3Man(r, G, id), h = G.hide.includes(id), si = G.shoot.indexOf(id); let vis = false;
      if (h) {
        const o = wlPos(G, id, P); if (o) { // 雾里，从前面看的手机一律不画躲的人；雾散了就画，墙会挡住，只有洞和缝看得到
          vis = q.back && !mid ? true : show ? true : G.st === 'fire' ? !!G.tm || !!w.fall[id] : !dark && L > 0.25 && wlKnow(G, id, P); const down = w.fall[id] && !(wlHp(G, id) > 0), an = down ? 'ko' : w.fall[id] && t - (w.fa[id] || 0) < 650 ? 'hit' : show && !w.fall[id] ? 'cheer' : P.p === 'in' ? 'wave' : wlAn(o.p, o.mv), free = down || an === 'cheer' || an === 'wave', pose = free ? 0 : o.p, still = !o.mv && !free;
          if (c.an !== an) { c.an = an; const fly = down && !w.fa[id]; c.a.set(an, down ? (fly ? { t: 9 } : { t: 0 }) : undefined); } const S = pose > 2 && o.mv ? WL_SC[0] : WL_SC[pose], e = Math.min(1, dt * 14); c.sx += (S[0] - c.sx) * e; c.sy += (S[1] - c.sy) * e;
          let ry = pose === 2 || (pose === 3 && still) || (o.mv && pose !== 2) ? o.f * Math.PI / 2 : q.back ? 0.25 * o.f : 0; if (an === 'cheer' || down) ry = q.back ? Math.PI : 0; let d = ry - c.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); c.ry += d * e; const lean = still ? wlLean(pose) * o.f : 0; c.rz += (lean - c.rz) * e; const ty = down ? 0 : wlEl(G, o.j); c.y += (ty - c.y) * Math.min(1, dt * 9); const y = c.y + Math.abs(ty - c.y) * 0.6;
          c.g.position.set(o.x - (c.rz ? 0.32 * c.rz / 0.5 : 0), y, q.back ? (id === me.id ? -0.8 : -0.72) - (G.hide.indexOf(id) % 3) * 0.05 : -0.3 - (G.hide.indexOf(id) % 3) * 0.08); c.g.rotation.z = -c.rz; c.g.scale.set(c.sx, c.sy, q.back ? (pose === 3 ? 0.8 : 1) : 0.32 + w.xr * 0.45); if (G.tm && !q.back) { const g = c.g.position, k = 1 - g.z / D * (1 - w.xr); g.x *= k; g.y = cy + (g.y - cy) * k; c.g.scale.x *= k; c.g.scale.y *= k; } /* 他站在墙后 0.3 米，镜头不是正对着：移一点，洞里看到的 = 打得到的 */ /* 从前面看：人压扁一点，头和手才不会穿出墙；墙变透明才变回来 */ c.a.g.rotation.y = c.ry; c.a.g.position.set(0, 0, 0); c.gun.visible = false;
        }
      } else if (si >= 0 && !q.back) { // 射的人：背对镜头，站在沙包后面
        vis = true; const x = wl3X(G, q, si), a = id === me.id ? w.aim : w.aims[id]; if (c.an !== 'aim') { c.an = 'aim'; c.a.set('wlam'); } const ax = a && (id === me.id || wlMate(G, me.id) || G.st === 'fire') ? a.x : 0; c.sx = c.sy = 1; c.y = c.rz = 0; c.g.rotation.z = 0; c.g.scale.set(0.82, 0.82, 0.82); c.g.position.set(x, 0, WL_Z); c.ry = Math.atan2(ax - x, -WL_Z) - 0.3; c.a.g.rotation.y = c.ry; c.gun.visible = true;
      }
      c.g.visible = vis; if (vis && c.an) c.a.tick(sd); if (vis && c.gun.visible) { const a = id === me.id ? w.aim : w.aims[id]; r.v.set(a ? a.x : 0, a ? a.y : 0.9, 0); c.gun.lookAt(r.v); }
    }
    // 子弹：慢慢飞过去，后面拖一条光；从后面看是穿过墙飞出来
    let bv = false; if (G.st === 'fire' && !over) { const F = wlFly(sh), i = Math.max(0, Math.min(G.res.length - 1, Math.floor((P.t - 0.3) / WL.GAPT))), h = G.res[i], tt = P.t - wlT0(i); if (h && tt >= 0) { const x0 = wl3X(G, q, G.shoot.indexOf(h.by)) + 0.36; if (!q.back && tt < F) { const e = Math.pow(tt / F, 1.35), X = x0 + (h.x - x0) * e, Y = 1.05 + (h.y - 1.05) * e, Z = 5.9 * (1 - e) + 0.1; bv = true; r.head.position.set(X, Y, Z); if (t - (w.tr || 0) > 45) { w.tr = t; r.fx.spark(X, Y, Z, { n: 1, c: 0xffd98a, s: 0.35 }); } } else if (q.back && tt >= F && tt < F + 0.25) { const e = (tt - F) / 0.25; bv = true; r.head.position.set(h.x, h.y - e * 0.3, -e * 9); } if (bv) { r.bul.position.copy(r.head.position); const a = q.back ? r.v.set(h.x, h.y - 3, -90) : r.v.set(h.x, h.y, 0.05); if (r.bul.position.distanceToSquared(a) > 0.001) r.bul.lookAt(a); r.bul.scale.set(1.2, 1.2, 1.5); } } }
    r.bul.visible = r.head.visible = bv; if (over && fx.once('wlCf:' + w.key)) r.fx.confetti(0, 2.4, 1.2, { n: 40 });
    r.W.tick(sd, r.cam); r.W.focus(0, 0); r.fx.tick(sd); el.style.opacity = ''; r.renderer.render(r.scene, r.cam);
  }
  const wl3X = (G, q, si) => (si - (G.shoot.length - 1) / 2) * wlGap(G) + (G.shoot.length < 2 ? (q.x || 0) / 2.03 - 0.55 / Math.max(1, wal.cam.z) : 0); // 射的人站在哪：跟着镜头走，才不会跑出画面；一个人站左边一点，不挡中间
  // ── 平面画面（3D 还没好、或手机跑不动）──
  function wl2Draw(G, P, q, over) {
    const w = wal, el = w.canvas, dpr = Math.min(2, window.devicePixelRatio || 1), W = q.W, H = q.H; if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); } wlAnims(); w.c2 = 1;
    const x = el.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#141238'); g.addColorStop(0.45, '#4a2a72'); g.addColorStop(q.yb / H, '#a5487f'); g.addColorStop(Math.min(1, q.yb / H + 0.001), '#4a3a6a'); g.addColorStop(1, '#241c40'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const L = w.lamp, x0 = wlSx(q, q.back ? G.hw : -G.hw), y0 = wlSy(q, WL.H), ww = G.hw * 2 * q.m, hh = WL.H * q.m, t = performance.now() / 1000, show = P.p === 'show' || over, dark = G.tm ? P.p === 'fog' : wlHid(P.p), pp = () => wlProps(G).forEach(([X, k]) => { const [, h, wd] = WL_KIND[k], a = wlSx(q, X) - wd / 2 * q.m, b = wlSy(q, h); x.fillStyle = ['#2f8fb8', '#c98a4a', '#e2483d'][k]; x.fillRect(a, b, wd * q.m, h * q.m); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(a, b, wd * q.m, 4); if (k === 2) { x.fillStyle = '#fff4dc'; x.fillRect(a, b + h * q.m * 0.32, wd * q.m, h * q.m * 0.4); } });
    const men = () => { for (const id of G.hide) { const o = wlPos(G, id, P); if (!o || (!q.back && !show && (G.st === 'fire' ? !G.tm && !w.fall[id] : dark || !wlKnow(G, id, P)))) continue; const down = w.fall[id] && !(wlHp(G, id) > 0), an = down ? 'ko' : show && !w.fall[id] ? 'cheer' : P.p === 'in' ? 'wave' : wlAn(o.p, o.mv), pose = down || an === 'cheer' || an === 'wave' ? 0 : o.p, S = pose > 2 && o.mv ? WL_SC[0] : WL_SC[pose], sd = pose === 2 || pose === 3 || o.mv, ln = o.mv ? 0 : wlLean(pose) * o.f; x.save(); x.translate(wlSx(q, o.x - (ln ? 0.32 * o.f : 0)), wlSy(q, down ? 0 : wlEl(G, o.j))); if (ln) x.rotate(q.back ? -ln : ln); x.scale(S[0], S[1]); chx2Q(x, id, 0, 0, WL.MH * q.m, { anim: an, t: down ? 2 : t, dir: q.back ? -o.f : o.f, view: sd ? 'side' : q.back && !show ? 'back' : 'front', even: true, team: G.team ? G.team[id] : null }, WL_AS[an]); x.restore(); } };
    const L2 = Math.max(L, w.xr); if (!q.back) { x.fillStyle = `rgb(${Math.round(58 + L2 * 197)},${Math.round(36 + L2 * 160)},${Math.round(98 + L2 * 14)})`; x.fillRect(x0, y0, ww, hh); if (!dark || w.xr > 0.05) pp(); men(); }
    const c = w.fz && w.fz[q.back ? 'b' : 'f']; if (c) { x.globalAlpha = q.back ? 1 : 1 - w.xr * 0.74; x.drawImage(c, x0, y0, ww, hh); x.globalAlpha = 1; }
    x.fillStyle = '#3f6f86'; x.fillRect(x0 - 0.34 * q.m, y0 - 0.25 * q.m, 0.34 * q.m, hh + 0.25 * q.m); x.fillRect(x0 + ww, y0 - 0.25 * q.m, 0.34 * q.m, hh + 0.25 * q.m); x.fillStyle = '#f3e2c0'; x.fillRect(x0 - 0.4 * q.m, y0 - 0.3 * q.m, ww + 0.8 * q.m, 0.28 * q.m); if (q.back) { pp(); men(); }
    if (G.st === 'fire' && !over) { const F = wlFly(G.shoot.length), i = Math.max(0, Math.min(G.res.length - 1, Math.floor((P.t - 0.3) / WL.GAPT))), h = G.res[i], k = (P.t - wlT0(i)) / F; if (h && k >= 0 && k < 1.3) { const e = Math.pow(Math.min(1, k), 1.35), X = q.back ? wlSx(q, h.x) : W * 0.42 + (wlSx(q, h.x) - W * 0.42) * e, Y = q.back ? wlSy(q, h.y) : H * 0.8 + (wlSy(q, h.y) - H * 0.8) * e; if (q.back ? k > 1 : k < 1) { x.fillStyle = '#fff3c0'; x.beginPath(); x.arc(X, Y, q.back ? 6 + (k - 1) * 60 : 11 - e * 5, 0, 7); x.fill(); } } }
  }
  // ── 画面上的字、准星、按钮 ──
  function wlFog() { // 雾：一张可以左右接起来的贴图，只做一次。两层慢慢移（只动 transform，手机不会热）
    if (wlFog.u) return wlFog.u; const c = document.createElement('canvas'), W = 512, H = 256; c.width = W; c.height = H; const x = c.getContext('2d'), R = rng32(77); for (let i = 0; i < 46; i++) { const X = R() * W, Y = R() * H, r = 40 + R() * 74, a = 0.1 + R() * 0.2; for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { if (X + dx + r < 0 || X + dx - r > W || Y + dy + r < 0 || Y + dy - r > H) continue; const g = x.createRadialGradient(X + dx, Y + dy, 0, X + dx, Y + dy, r); g.addColorStop(0, `rgba(255,255,255,${a.toFixed(2)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X + dx - r, Y + dy - r, r * 2, r * 2); } }
    try { document.documentElement.style.setProperty('--wlfog', `url(${c.toDataURL('image/png')})`); } catch {} return (wlFog.u = 1);
  }
  function wlGuess(G) { // 旁边的人猜得多准：离最近的那个人几厘米（开枪以后才算）。每台手机自己算，都一样
    const o = { cm: {}, id: null }; let b = 1e9; if (!G.lk) return o; for (const k of Object.keys(wal.marks).sort()) { const m = wal.marks[k]; let d = 99; for (const id in G.lk) { const l = wlL(G.lk[id]); d = Math.min(d, wlDist(l.p, l.f, m.x - l.x, m.y - wlEl(G, l.j))); } o.cm[k] = Math.round(d * 100); if (d < b) { b = d; o.id = k; } } return o;
  }
  const wlHeart = (n, m) => (m > 3 ? `<u>❤️${Math.max(0, n)}</u>` : `<u>${'<i>❤️</i>'.repeat(Math.max(0, n))}${'<i class="e">❤️</i>'.repeat(Math.max(0, m - n))}</u>`);
  function wlScore(G) { // 上面：谁、几颗心
    const hp = id => wlHp(G, id), mx = id => (G.sd ? 1 : G.hpm[id] || 1);
    if (G.mode === 'duel') { const c = id => `<div class="wl-p ${G.hide.includes(id) ? 'h' : 's'}">${avatar(id, 'sm')}<div><span>${esc(pname(id))}</span>${wlHeart(hp(id), mx(id))}</div></div>`; return `${c(G.pr[0])}<div class="wl-n">${G.T ? `<small>${trnName(G.T, trnM(G.T, G.mid))}</small>` : G.need > 1 ? `<b>${G.rw[0]}<i>:</i>${G.rw[1]}</b><small>先赢 ${G.need} 局</small>` : '<b class="vs">VS</b>'}${G.sd ? '<small>加赛</small>' : ''}</div>${c(G.pr[1])}`; }
    if (G.mode === 'team') { const s = k => `<div class="wl-t t${k} ${G.team[G.hide[0]] === k ? 'h' : ''}">${wlSide(G, k).map(id => `<div class="${hp(id) > 0 ? '' : 'out'}">${avatar(id, 'sm')}${wlHeart(hp(id), mx(id))}</div>`).join('')}</div>`; return `${s(0)}<div class="wl-n">${G.need > 1 ? `<b>${G.rw[0]}<i>:</i>${G.rw[1]}</b>` : '<b class="vs">VS</b>'}${G.sd ? '<small>加赛</small>' : ''}</div>${s(1)}`; }
    return `<div class="wl-f">${G.ids.map(id => `<div class="${G.shoot.includes(id) ? 's' : ''} ${id === me.id ? 'me' : ''} ${hp(id) > 0 ? '' : 'out'}">${avatar(id, 'sm')}<em>${G.shoot.includes(id) ? '🔫' : ''}</em>${wlHeart(hp(id), mx(id))}</div>`).join('')}</div>`;
  }
  function wlTip(G, P, back, hid, sh, gh) { // 一句话：现在做什么
    const w = wal, one = G.hide.length === 1, he = one ? '他' : '他们'; if (hid && w.vs && !w.lock) return P.p === 'fog' ? '这里有洞，等一下他看得到你' : '洞里看得到你！移开或换姿势'; if (hid && G.am && !w.lock && P.p === 'aim' && w.kl === WL.KN && P.n - P.l > 2.2) return '点墙上别的地方 = 敲墙骗他'; if (sh && !w.aim.d && G.sp && (P.p === 'cnt' || P.p === 'aim')) return G.sp === 'big' ? '大子弹：擦到也算打中' : '打人，还是打气球（多一颗心）？'; if (P.p === 'see') return hid ? (G.tm ? '跑！随时会起雾' : '按住箭头跑！对面看得到你') : back ? '队友在跑' : `看中间那条缝：${he}往哪边跑？`; if (hid && w.me.st && P.p !== 'see' && !w.lock) return '只能走到这里'; if (P.p === 'fog') return hid ? '对面起雾了！选位置和姿势' : back ? '对面起雾了' : `起雾了，${he}在换位置`; if (G.am && P.p === 'cnt' && back) return hid ? '雾散了，还可以移一点、换姿势' : '对面看得到墙了'; if (G.am && P.p !== 'cnt' && back) return hid ? (w.lock ? '他开枪了！' : '红线 = 他瞄的地方，移开一点') : '红线 = 对面瞄的地方'; if (G.am && P.p !== 'cnt' && sh && !w.aim.d) return G.tm ? `看洞里有没有人，拖准星` : `拖准星，${he}看得到你瞄哪里`; if (P.p === 'cnt') return hid ? '锁住了，别动' : back ? '锁住了' : G.tm ? '雾散了，看洞里有没有人' : '雾散了，准备'; if (P.p === 'aim' || P.p === 'lock') return hid ? '他在瞄了，希望他猜错' : sh ? (w.aim.d ? '等队友开枪' : '拖准星，只有一枪') : gh ? (G.T ? '点墙猜他在哪，看谁最准' : '点墙：告诉大家你觉得在哪') : back ? '对面在瞄' : `${wlN(G.shoot[0])} 在瞄`; return '';
  }
  function wlHud(G, P, q, back, over, t) {
    const w = wal, hid = G.hide.includes(me.id), sh = G.shoot.includes(me.id), a = w.aim, act = !over && G.st === 'aim', gh = act && !back && wlGhost(G, me.id), aiming = act && (P.p === 'aim' || P.p === 'lock'), aimOn = aiming && sh, show = P.p === 'show' && !over, mates = aiming && !back && (sh || gh || G.mode === 'ffa' || G.mode === 'duel') ? G.shoot.filter(id => id !== me.id && w.aims[id]) : [], lns = act && back && G.am && (P.p === 'aim' || P.p === 'lock') ? G.shoot.filter(id => w.aims[id]) : [], zn = hid && act && !w.lock && (P.p === 'fog' || wlDg(G, P)), nr = hid && act && P.p === 'fog' ? (w.me.j ? 2 : wlNear(G) ? 1 : 0) : hid && act && G.am && !w.lock && w.kl > 0 && (P.p === 'cnt' || P.p === 'aim') ? 3 : 0, big = G.sp === 'big', gs = show ? wlGuess(G) : null; w.kk = w.kk.filter(k => t - k.at < 1500);
    if (t - (w.vt || 0) > 110) { w.vt = t; w.vs = hid && act && G.tm && !w.lock && wlHid(P.p) && wlSpot(G, w.me.x, w.me.p, w.me.f, wlEl(G, w.me.j)) ? 1 : 0; }
    const K = [w.vs, G.tn, P.p, w.fe, a.d, over ? 1 : 0, mates.map(id => id + w.aims[id].d).join(), Object.keys(w.marks).length, nr, w.me.st, w.lock ? 1 : 0, lns.map(id => id + w.aims[id].d).join(), w.kn, w.kk.length, w.kl, hid && P.p === 'aim' && P.n - P.l > 2.2 ? 1 : 0].join('|');
    if (w.hudK !== K || !$('#wlXs') || !$('#wlXs').firstChild) {
      w.hudK = K; const S = $('#wlSc'); if (S) S.innerHTML = wlScore(G); const it = [], tp = $('#wlTp'), tx = over ? '' : wlTip(G, P, back, hid, sh, gh); if (tp) { tp.className = 'wl-tp ' + (tx ? 'on ' : '') + (hid ? (w.vs ? 'bad' : 'hide') : 'shoot'); if (tx) { tp.textContent = tx; const e = $('#wlSay'); if (e) e.classList.remove('on'); } }
      if (zn) it.push({ k: 'zn' }); lns.forEach(id => it.push({ k: 'ln', id, d: w.aims[id].d, x: (w.lx || {})[id] })); if (hid && act) it.push({ k: 'me', id: me.id }); if (show) G.hide.forEach((id, i) => (G.hide.length < 4 || id === me.id || w.fall[id]) && it.push({ k: 'nm', id, up: G.hide.length > 2 ? (i % 3) * 0.24 : 0 }));
      if (aimOn) it.push(a.d ? { k: 'sh' } : { k: 'ch' }); mates.forEach(id => it.push({ k: w.aims[id].d ? 'ms' : 'mc', id })); if (act && !back) Object.values(w.marks).forEach(m => it.push({ k: 'mk', id: m.id, x: m.x, y: m.y }));
      if (gs) Object.values(w.marks).forEach(m => it.push({ k: 'mk', id: m.id, x: m.x, y: m.y, cm: gs.cm[m.id], b: gs.id === m.id })); if (act) w.kk.forEach(k => it.push({ k: 'kk', x: k.x, y: k.y, at: k.at })); if (G.bl && !back && !over && (P.p === 'cnt' || P.p === 'aim' || P.p === 'lock' || (P.p === 'fire' && !G.res.slice(0, w.fe).some(r => r.bl)))) it.push({ k: 'bl', x: G.bl[0], y: G.bl[1] }); if (G.st === 'fire' && !show && !over) G.res.forEach((r, i) => { if (i >= w.fe) it.push({ k: 'tg', x: r.x, y: r.y, i }); }); if (G.st === 'fire' && !over) G.res.slice(0, w.fe).forEach(r => r.hit && it.push({ k: 'ls', x: r.x, y: r.y + 0.25, hd: r.hd }));
      const X = $('#wlXs'); if (X) { X.innerHTML = '<s></s>' + it.map(o => { const c = o.id ? `style="--c:${pcolor(o.id)}"` : ''; return o.k === 'ch' ? `<div class="wl-ch"><i></i><i></i><i></i><i></i><u></u>${big ? '<em></em>' : ''}</div>` : o.k === 'kk' ? `<div class="wl-kk" style="--d:-${Math.round(t - o.at)}ms"><i></i><i></i><b>咚咚！</b></div>` : o.k === 'bl' ? '<div class="wl-bl"><svg viewBox="0 0 60 96"><path d="M30 55q-7 12 0 20t0 20" fill="none" stroke="#fff" stroke-width="2"/><path d="M30 54C8 38 2 27 4 16 7 3 23 1 30 13 37 1 53 3 56 16 58 27 52 38 30 54Z" fill="#ff4d74" stroke="#7c1236" stroke-width="3" stroke-linejoin="round"/><path d="M34 48C48 37 53 28 52 18 50 34 42 42 34 48Z" fill="#d92a58"/><ellipse cx="16" cy="17" rx="5" ry="7" transform="rotate(28 16 17)" fill="#ffd9e2"/><path d="M25 58h10l-5-6z" fill="#d92a58" stroke="#7c1236" stroke-width="2"/></svg><b>+1</b></div>' : o.k === 'zn' ? '<div class="wl-zn"></div>' : o.k === 'ln' ? `<div class="wl-ln ${o.d ? 'd' : ''}"><i></i><u></u>${lns.length > 1 ? `<b>${esc(pname(o.id))}</b>` : ''}</div>` : o.k === 'me' ? '<div class="wl-me">你</div>' : o.k === 'nm' ? `<div class="wl-nm ${w.fall[o.id] ? 'x' : ''}">${esc(pname(o.id))}</div>` : o.k === 'sh' ? '<div class="wl-sh"></div>' : o.k === 'tg' ? '<div class="wl-tg"></div>' : o.k === 'ls' ? `<div class="wl-ls"><b>${o.hd ? '💥 头' : '💔 -1'}</b></div>` : `<div class="wl-${o.k}${o.b ? ' best' : ''}" ${c}><b>${o.k === 'mk' ? (o.b ? '🎯 ' : '👀 ') : ''}${esc(pname(o.id))}${o.cm == null ? '' : o.cm ? ` 差 ${o.cm} 厘米` : ' 猜中了！'}</b></div>`; }).join(''); w.it = it; w.el = [...X.children].slice(1); }
      const C = $('#wlCtl'); if (C) { // 下面的按钮：躲 = 左右走、姿势（起雾后多一个跳），射 = 开枪。其他时候什么都没有
        const ck = over ? '' : hid && act && (wlCan(P) || (wlDg(G, P) && !w.lock)) ? 'h' : aimOn && !a.d && P.p === 'aim' ? 's' : ''; if (C.dataset.k !== ck + G.tn) { C.dataset.k = ck + G.tn; w.pz = -1; if (ck !== 'h') { w.keys.arrowleft = w.keys.arrowright = 0; } C.innerHTML = ck === 'h' ? `<div class="wl-ps">${WL_POSE.map((p, i) => `<button class="wl-b" data-p="${i}"><i class="wl-i i${i}"></i><small>${p}</small></button>`).join('')}</div><div class="wl-mv"><button class="wl-ar" data-d="arrowleft"><i></i></button><button class="wl-jp" id="wlJp">跳上去</button><button class="wl-ar r" data-d="arrowright"><i></i></button></div>` : ck === 's' ? '<button class="wl-fire" id="wlFi"><span>开枪</span></button>' : ''; }
        C.className = 'wl-ctl ' + ck + (ck === 'h' && !G.tm && P.p !== 'fog' ? ' see' : ''); const j = $('#wlJp'); if (j) { j.classList.toggle('no', !nr); j.classList.toggle('wkn', nr === 3); if (nr) j.innerHTML = nr === 3 ? `敲墙<small>还有 ${w.kl} 下</small>` : nr === 2 ? '跳下来' : '跳上去'; } }
      const V = $('#wlCv'); if (V) { V.classList.toggle('fg', act && !back && P.p === 'fog'); V.classList.toggle('fb', act && back && P.p === 'fog'); V.classList.toggle('bk', back); }
    }
    if (hid && w.pz !== w.me.p) { w.pz = w.me.p; document.querySelectorAll('#wlCtl .wl-b').forEach((b, i) => b.classList.toggle('on', i === w.me.p)); }
    const bg = over ? '' : P.p === 'cnt' && P.l > 0 ? String(Math.ceil(P.l)) : P.p === 'aim' && P.n - P.l < 0.7 && sh ? '开枪' : ''; if (w.bg !== bg) { w.bg = bg; const B = $('#wlBig'); if (B) B.innerHTML = bg ? `<b class="${bg.length > 1 ? 'go' : ''}">${bg}</b>` : ''; }
    const H = [1.8, 1.24, 0.92, 2.32, 1.98, 1.72]; let hotN = 0;
    (w.it || []).forEach((o, i) => { const e = w.el[i]; if (!e) return; let X, Y; if (o.k === 'ln') { const m = w.aims[o.id]; if (!m) return; o.x = o.x == null ? m.x : o.x + (m.x - o.x) * 0.3; o.y = o.y == null ? m.y : o.y + (m.y - o.y) * 0.3; (w.lx = w.lx || {})[o.id] = o.x; X = o.x; Y = 0; const h = Math.round(WL.H * q.m), b = Math.round((big ? 0.9 : 0.36) * q.m), hot = hid && !w.lock && Math.abs(o.x - w.me.x) < (big ? 0.7 : 0.42); if (hot) hotN = 1; if (o.h !== h) { o.h = h; const s = e.firstChild.style; s.height = h + 'px'; s.width = b + 'px'; s.marginLeft = -b / 2 + 'px'; } e.children[1].style.transform = `translateY(${(-o.y * q.m).toFixed(1)}px)`; if (o.hot !== hot) { o.hot = hot; e.classList.toggle('hot', hot); if (hot && fx.vib) fx.vib(10); } } else if (o.k === 'zn') { const d = w.me.d0 == null ? w.me.x : w.me.d0, dg = P.p !== 'fog', R = wlReach(G, d), a0 = w.me.a0 == null ? w.me.x : w.me.a0, l = Math.max(-G.hw, (dg ? a0 - WL.DG : R[0]) - 0.25), h = Math.min(G.hw, (dg ? a0 + WL.DG : R[1]) + 0.25), W0 = Math.round((h - l) * q.m); X = (l + h) / 2; Y = 0; if (o.w !== W0) { o.w = W0; e.style.width = W0 + 'px'; e.style.marginLeft = -W0 / 2 + 'px'; } } else if (o.k === 'ch' || o.k === 'sh') { X = a.x; Y = a.y; const m = big && o.k === 'ch' ? Math.round(WL.BIG * 2 * q.m) : 0; if (m && o.w !== m) { o.w = m; const s = e.lastChild.style; s.width = s.height = m + 'px'; s.margin = `${-m / 2}px`; } } else if (o.k === 'mc' || o.k === 'ms') { const m = w.aims[o.id]; if (!m) return; o.x = o.x == null ? m.x : o.x + (m.x - o.x) * 0.3; o.y = o.y == null ? m.y : o.y + (m.y - o.y) * 0.3; X = o.x; Y = o.y; } else if (o.k === 'me' || o.k === 'nm') { const p = wlPos(G, o.id, P); if (!p) return; const dn = w.fall[o.id] && !(wlHp(G, o.id) > 0); X = p.x; Y = dn ? 1.32 : (o.k === 'nm' ? (w.fall[o.id] ? H[p.p] + 0.22 : 2.12) : H[p.p]) + wlEl(G, p.j); Y += o.up || 0; } else { X = o.x; Y = o.y; } let s = ''; if (o.k === 'tg') { const n = clamp((P.t - wlT0(o.i)) / wlFly(G.res.length), 0, 1); s = ` scale(${(2.6 - n * 1.7).toFixed(2)})`; e.style.opacity = P.t < wlT0(o.i) ? 0.35 : (0.4 + n * 0.6).toFixed(2); } e.style.transform = `translate(${wlSx(q, X).toFixed(1)}px,${wlSy(q, Y).toFixed(1)}px)${s}`; });
    if (w.hot !== hotN) { w.hot = hotN; const V = $('#wlCv'); if (V) V.classList.toggle('dng', !!hotN); } if (hotN && t - (w.hb || 0) > 640) { w.hb = t; sfx.cush(0.75); setTimeout(() => sfx.cush(0.4), 150); } // 红线就在我身上：画面边边变红、心跳
    if (!w.tb || !w.tb.isConnected) w.tb = document.querySelector('#wlTm i'); if (w.tb && t - (w.tt || 0) > 60) { w.tt = t; const on = !over && ((P.p === 'see' && !G.tm) || P.p === 'fog' || (P.p === 'aim' && !(sh && a.d))); w.tb.parentNode.style.opacity = on ? 1 : 0; w.tb.style.transform = `scaleX(${on ? (P.l / P.n).toFixed(3) : 0})`; }
  }
  function wlBind(s) { // 手指：躲 = 按住箭头（在画面上滑也可以）；射 = 在画面上随便拖，准星跟着动，手指不会挡住；点一下 = 准星直接过去。出局 = 点墙放记号
    const pad = $('#wlPad'); if (!pad) return; let pid = null, lx = 0, ly = 0, mv = 0, t0 = 0; const pt = e => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, set = (x, y) => { s.aim.x = clamp(x, -s.hw + 0.05, s.hw - 0.05); s.aim.y = clamp(y, 0.08, WL.H - 0.2); }, may = G => G.shoot.includes(me.id) && !s.aim.d && wlPh(G, rNow()).p === 'aim';
    pad.onpointerdown = e => { e.preventDefault(); const G = wlGet(), q = s.win; if (!G || !q || G.ph !== 'play' || G.st !== 'aim') return; s.hw = G.hw; try { pad.setPointerCapture(e.pointerId); } catch {} pid = e.pointerId; lx = e.clientX; ly = e.clientY; mv = 0; t0 = performance.now();
      if (!q.back && wlGhost(G, me.id)) { const [X, Y] = pt(e), x = wlR2((X - q.cx) / q.m), y = wlR2((q.yb - Y) / q.m); if (Math.abs(x) > G.hw || y < 0 || y > WL.H) return; const m = { t: 'wlm', id: me.id, tn: G.tn, x, y }; s.marks[me.id] = m; s.hudK = ''; bcast(m); sfx.tap(); } };
    pad.onpointermove = e => { if (e.pointerId !== pid) return; const G = wlGet(), q = s.win; if (!G || !q || G.st !== 'aim') return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; mv += Math.abs(dx) + Math.abs(dy); if (may(G)) return set(s.aim.x + dx / q.m * 1.35, s.aim.y - dy / q.m * 1.35); const P = wlPh(G, rNow()); if (!G.hide.includes(me.id) || s.lock || !(wlCan(P) || wlDg(G, P))) return; const l = G.hw - WL.LIM[s.me.p]; s.me.tx = clamp(clamp(s.me.tx, s.me.x - 1.2, s.me.x + 1.2) - dx / q.m * 1.5, -l, l); };
    pad.onpointerup = pad.onpointercancel = e => { if (e.pointerId !== pid) return; pid = null; const G = wlGet(), q = s.win; if (e.type !== 'pointercancel' && G && q && !q.back && mv < 9 && performance.now() - t0 < 350 && may(G)) { const [X, Y] = pt(e); set((X - q.cx) / q.m, (q.yb - Y) / q.m); sfx.tap(); } else if (e.type !== 'pointercancel' && G && q && q.back && mv < 9 && performance.now() - t0 < 350) { const [X, Y] = pt(e), x = -(X - q.cx) / q.m, y = (q.yb - Y) / q.m; if (Math.abs(x) < G.hw && y > 0 && y < WL.H) wlKnockMe(x, y); } };
    const C = $('#wlCtl'); if (C) { let cp = null; const off = () => { s.keys.arrowleft = s.keys.arrowright = 0; cp = null; }; C.onpointerdown = e => { e.preventDefault(); const b = e.target && e.target.closest && e.target.closest('button'); if (!b || !b.dataset) return; if (b.id === 'wlFi') wlFire(); else if (b.id === 'wlJp') { const G = wlGet(); if (G && wlPh(G, rNow()).p === 'fog') wlJump(); else wlKnockMe(); } else if (b.dataset.p != null) wlPose(+b.dataset.p); else if (b.dataset.d) { off(); s.keys[b.dataset.d] = 1; cp = e.pointerId; try { C.setPointerCapture(e.pointerId); } catch {} fx.vib && fx.vib(6); } }; C.onpointerup = C.onpointercancel = e => { if (e.pointerId === cp) off(); }; }
  }
  { const css = `.cv canvas.wl3d{z-index:0}.cv canvas.wl2d{z-index:1;pointer-events:none}
#wlCv{background:#1b1440}.wl-pad,.wl-xs,.wl-hud{position:absolute;inset:0}.wl-pad{z-index:3;touch-action:none}.wl-xs{z-index:4;pointer-events:none;overflow:hidden}.wl-hud{z-index:5;pointer-events:none;font-variant-numeric:tabular-nums}
.wl-fog{position:absolute;inset:0;z-index:2;overflow:hidden;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .55s,visibility 0s .55s;background:linear-gradient(180deg,rgba(178,186,222,.8),rgba(226,230,246,.93) 34%,rgba(214,219,240,.93) 66%,rgba(160,166,206,.8))}.fg .wl-fog{opacity:1;visibility:visible;transition:opacity .3s}.fb .wl-fog{opacity:.24;visibility:visible;transition:opacity .3s}.wl-fog i{position:absolute;left:-560px;right:0;top:0;bottom:0;background:var(--wlfog) 0 0/560px 100%;animation:wlFog 17s linear infinite paused}.wl-fog i:last-child{left:0;right:-560px;opacity:.8;animation:wlFog2 11s linear infinite paused}.fg .wl-fog i{animation-play-state:running;will-change:transform}@keyframes wlFog{to{transform:translateX(560px)}}@keyframes wlFog2{to{transform:translateX(-560px)}}
.wl-sc{position:absolute;left:10px;right:10px;top:8px;display:flex;align-items:center;justify-content:center;gap:8px}
.wl-p{flex:1;min-width:0;display:flex;align-items:center;gap:7px;padding:5px 10px 5px 6px;border-radius:18px;background:rgba(18,29,65,.62);border:1px solid var(--hair2);color:var(--ink)}.wl-p:last-child{flex-direction:row-reverse;padding:5px 6px 5px 10px;text-align:right}.wl-p>div:last-child{flex:1;min-width:0}.wl-p div>span{display:block;font:800 13px/1.2 var(--fd);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wl-p u,.wl-t u,.wl-f u{text-decoration:none;white-space:nowrap;display:block;font-weight:800;color:#fff}.wl-p u{font-size:15px;line-height:18px;letter-spacing:1px}.wl-hud u i{font-style:normal}.wl-hud u .e{filter:grayscale(1) brightness(.8);opacity:.6}.wl-hud .out{opacity:.4;filter:grayscale(1)}.wl-p.s{border-color:rgba(255,138,92,.85)}.wl-p.h{border-color:rgba(111,224,255,.7)}
.wl-n{flex:none;text-align:center;color:#fff;text-shadow:0 2px 8px rgba(10,6,40,.7)}.wl-n b{display:block;font:900 27px/1 var(--fd);color:var(--gold2)}.wl-n b i{font-style:normal;opacity:.55;margin:0 5px}.wl-n .vs{font-size:19px;opacity:.9}.wl-n small{display:block;font:700 11px/1.3 var(--fd);opacity:.9;white-space:nowrap}
.wl-t{flex:1;min-width:0;display:flex;gap:3px;padding:4px;border-radius:15px;background:rgba(18,29,65,.62);border:1.5px solid rgba(255,107,107,.8)}.wl-t.t1{border-color:rgba(91,141,255,.9);justify-content:flex-end}.wl-t>div{display:flex;flex-direction:column;align-items:center;min-width:0}.wl-t u,.wl-f u{font-size:12px;line-height:15px}
.wl-f{display:flex;gap:4px;padding:5px 7px;border-radius:16px;background:rgba(18,29,65,.62);border:1px solid var(--hair2);max-width:100%}.wl-f>div{position:relative;display:flex;flex-direction:column;align-items:center;border-radius:12px;padding:2px 1px}.wl-f>div.s{background:rgba(255,138,92,.32)}.wl-f>div.me b{color:var(--gold2)}.wl-f b{font:900 14px/1.1 var(--fd);color:#fff}.wl-f em{position:absolute;right:-3px;top:-4px;font-size:12px;font-style:normal}
.wl-tm{position:absolute;left:18%;right:18%;top:72px;height:7px;border-radius:5px;background:rgba(10,8,40,.55);overflow:hidden;transition:opacity .2s;opacity:0}.wl-tm i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#ffd45a,#ff8a5c);transform-origin:0 50%;transform:scaleX(0)}
.wl-tp{position:absolute;left:50%;top:86px;transform:translate(-50%,-6px);opacity:0;max-width:calc(100% - 28px);padding:8px 16px;border-radius:999px;background:rgba(18,20,62,.78);border:1px solid var(--hair2);color:#fff;font:800 16px/1.25 var(--fd);white-space:nowrap;transition:opacity .18s,transform .18s;box-shadow:0 6px 18px rgba(10,6,40,.35)}.wl-tp.on{opacity:1;transform:translate(-50%,0)}.wl-tp.hide{border-color:rgba(111,224,255,.75)}.wl-tp.shoot{border-color:rgba(255,160,100,.8)}.wl-tp.bad{border-color:#ffb0a0;background:rgba(196,44,52,.92)}
.wl-big{position:absolute;left:0;right:0;top:30%;text-align:center;color:#fff}.wl-big b{display:inline-block;font:900 132px/1 var(--fd);color:#ffe27a;text-shadow:0 5px 0 rgba(70,20,70,.7),0 12px 36px rgba(20,8,50,.7);animation:wlBig .95s cubic-bezier(.2,1.3,.4,1) both}.wl-big b.go{font-size:74px;color:#ffb27a;animation-duration:.7s}@keyframes wlBig{0%{opacity:0;transform:scale(1.9)}22%{opacity:1;transform:none}78%{opacity:1}100%{opacity:0;transform:scale(.86)}}
.wl-say{position:absolute;left:12px;right:12px;top:92px;text-align:center;opacity:0;color:#fff;text-shadow:0 2px 0 rgba(30,12,60,.55),0 4px 16px rgba(20,8,50,.7)}.wl-say b{display:block;font:900 27px/1.15 var(--fd)}.wl-say small{display:block;font:700 14px/1.35 var(--fd);margin-top:3px}.wl-say.on{animation:wlSay 2.1s cubic-bezier(.2,1.2,.4,1) both}.wl-say.hide b{color:#9beaff}.wl-say.shoot b{color:#ffc79a}.wl-say.win b{color:#ffe27a;font-size:34px}.wl-say.bad b{color:#ff9aa6;font-size:32px}.wl-say.head b{font-size:46px;color:#ff6a5a;text-shadow:0 3px 0 #fff4dc,0 7px 22px rgba(120,10,30,.8)}.wl-say small{font-size:16px!important}
@keyframes wlSay{0%{opacity:0;transform:translateY(8px) scale(.86)}12%{opacity:1;transform:none}82%{opacity:1}100%{opacity:0}}
.wl-xs>div{position:absolute;left:0;top:0;will-change:transform}.wl-ch i{position:absolute;background:#fff;border-radius:2px;box-shadow:0 0 0 1.5px rgba(30,10,50,.75)}.wl-ch i:nth-child(1){left:-1.5px;top:-23px;width:3px;height:13px}.wl-ch i:nth-child(2){left:-1.5px;top:10px;width:3px;height:13px}.wl-ch i:nth-child(3){left:-23px;top:-1.5px;width:13px;height:3px}.wl-ch i:nth-child(4){left:10px;top:-1.5px;width:13px;height:3px}.wl-ch u{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:50%;background:#ff5a4a;box-shadow:0 0 0 1.5px #fff}
.wl-zn{height:9px;margin-top:3px;border-radius:6px;background:linear-gradient(90deg,rgba(120,235,255,0),rgba(120,235,255,.85) 12%,rgba(120,235,255,.85) 88%,rgba(120,235,255,0));box-shadow:0 0 16px rgba(110,225,255,.55)}
.wl-ln i{position:absolute;left:0;bottom:0;background:linear-gradient(90deg,rgba(255,70,60,0),rgba(255,80,66,.34) 34%,rgba(255,120,96,.9) 48%,rgba(255,120,96,.9) 52%,rgba(255,80,66,.34) 66%,rgba(255,70,60,0));opacity:.8}.wl-ln.hot i{opacity:1;filter:brightness(1.35)}.wl-ln u{position:absolute;left:-9px;top:-9px;width:18px;height:18px;box-sizing:border-box;border-radius:50%;border:3px solid #ff5a4a;background:rgba(255,240,220,.85);box-shadow:0 0 12px rgba(255,80,60,.9)}.wl-ln.d u{background:#ff5a4a;border-color:#fff}.wl-ln b{position:absolute;top:8px;left:0;transform:translateX(-50%);white-space:nowrap;font:800 11px/15px var(--fd);color:#fff;background:rgba(140,24,34,.8);border-radius:8px;padding:0 6px}
.wl-sh::before,.wl-ms::before,.wl-mc::before,.wl-mk::before,.wl-tg::before{content:'';position:absolute;left:-11px;top:-11px;width:22px;height:22px;box-sizing:border-box;border-radius:50%;border:3px solid #ff6a4e;background:rgba(255,90,60,.22);box-shadow:0 0 0 1.5px rgba(30,10,50,.6)}.wl-sh b{position:absolute;left:-10px;width:20px;top:-8px;text-align:center;font:900 13px/16px var(--fd);color:#fff}.wl-ms::before,.wl-mc::before,.wl-mk::before{border-color:var(--c)}.wl-mc::before{border-style:dashed}.wl-ms b,.wl-mc b,.wl-mk b{position:absolute;top:13px;left:0;transform:translateX(-50%);white-space:nowrap;font:800 11px/15px var(--fd);color:#fff;background:rgba(18,14,50,.72);border-radius:8px;padding:0 6px}.wl-tg::before{border-color:#ffe27a;background:none;border-style:dashed}
.wl-me,.wl-nm{white-space:nowrap}.wl-me{font:900 13px/18px var(--fd)}.wl-me,.wl-nm{color:#fff}.wl-xs .wl-me::after{content:'';position:absolute;left:-6px;top:-5px;border:6px solid transparent;border-top-color:var(--gold2)}.wl-me{text-indent:-7px;margin-top:-23px;text-shadow:0 1px 4px #201040}.wl-nm{margin-top:-20px}.wl-nm{font:800 12px/17px var(--fd);width:0;display:flex;justify-content:center;text-shadow:0 1px 3px #201040,0 0 6px #201040}.wl-nm.x{color:#ffb0b8}
.wl-ls b{position:absolute;left:0;transform:translateX(-50%);white-space:nowrap;font:900 21px/26px var(--fd);color:#fff;text-shadow:0 2px 0 #5a1030,0 3px 10px #200818;animation:wlLs 1.5s ease-out both}@keyframes wlLs{0%{opacity:0;top:6px}18%{opacity:1;top:-26px}75%{opacity:1}100%{opacity:0;top:-60px}}
.wl-ctl{position:absolute;z-index:6;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none}.wl-ctl button{pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent;font:inherit;color:var(--ink)}
.wl-ps{display:flex;gap:5px;width:100%;max-width:440px;transition:opacity .2s,transform .2s}.see .wl-ps{opacity:0;transform:translateY(12px)}.see .wl-ps button{pointer-events:none}
.wl-b{flex:1;min-width:0;height:78px;padding:0 0 6px;border-radius:17px;border:1.5px solid var(--hair2);background:linear-gradient(180deg,rgba(74,96,176,.78),rgba(24,34,84,.86));display:flex;flex-direction:column;align-items:center;justify-content:flex-end;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 6px 16px rgba(10,6,40,.35)}.wl-b small{font:800 13px/1.2 var(--fd)}.wl-b.on{border-color:var(--gold2);background:linear-gradient(180deg,#ffd45a,#f09a3c);color:#40200c}
.wl-i{position:relative;flex:none;width:52px;height:54px;--k:#e9f1ff}.wl-b.on .wl-i{--k:#40200c}.wl-i::before,.wl-i::after{content:'';position:absolute;background:var(--k)}.wl-i::before{border-radius:50%}.i0::before{width:19px;height:19px;left:16.5px;top:9px}.i0::after{width:15px;height:22px;left:18.5px;top:29px;border-radius:7px 7px 4px 4px}.i1::before{width:20px;height:18px;left:16px;top:22px}.i1::after{width:26px;height:11px;left:13px;top:40px;border-radius:8px 8px 4px 4px}.i2::before{width:16px;height:16px;right:3px;top:34px}.i2::after{width:31px;height:11px;left:3px;top:39px;border-radius:7px}.i3::before{width:13px;height:20px;left:19.5px;top:3px}.i3::after{width:9px;height:27px;left:21.5px;top:24px;border-radius:5px}
.i4::before{width:18px;height:18px;left:17px;top:3px}.i4::after{width:40px;height:29px;left:6px;top:22px;clip-path:polygon(0 8%,100% 8%,100% 28%,66% 28%,66% 52%,86% 60%,80% 76%,56% 66%,56% 100%,42% 100%,42% 66%,34% 60%,34% 28%,0 28%)}.i5::before{width:19px;height:19px;left:27px;top:8px}.i5::after{width:14px;height:25px;left:14.5px;top:25px;border-radius:7px 7px 4px 4px;transform:rotate(30deg)}
.wl-mv{display:flex;gap:10px;width:100%;max-width:440px;align-items:stretch}.wl-ar{flex:1;height:82px;padding:0;border-radius:24px;border:1.5px solid rgba(150,232,255,.75);background:linear-gradient(180deg,rgba(70,150,214,.9),rgba(30,62,138,.92));box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 8px 20px rgba(10,6,40,.4);display:flex;align-items:center;justify-content:center}.wl-ar i{width:0;height:0;border:18px solid transparent;border-right:27px solid #fff;border-left:0}.wl-ar.r i{transform:scaleX(-1)}.wl-ar:active{transform:scale(.95);filter:brightness(1.2)}
.wl-jp{flex:1;height:82px;padding:0;border-radius:24px;border:1.5px solid rgba(255,236,190,.8);background:linear-gradient(180deg,#ffd45a,#f09a3c);font:900 18px/1.2 var(--fd)!important;color:#40200c!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 8px 20px rgba(120,60,20,.4)}.wl-jp.no{visibility:hidden}.wl-jp.wkn{background:linear-gradient(180deg,#8fe6ff,#3f9be0);border-color:rgba(220,248,255,.85);color:#0c2648!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 8px 20px rgba(20,60,120,.4)}.wl-jp small{display:block;font:800 13px/1.2 var(--fd);opacity:.85}
.wl-kk i{position:absolute;left:-30px;top:-30px;width:60px;height:60px;box-sizing:border-box;border-radius:50%;border:4px solid #ffe9a8;opacity:0;animation:wlKk .75s ease-out var(--d) 2 both}.wl-kk i+i{animation-delay:calc(var(--d) + 130ms)}.wl-kk b{position:absolute;left:0;top:-54px;transform:translateX(-50%);white-space:nowrap;font:900 22px/1 var(--fd);color:#fff3c4;text-shadow:0 2px 0 #4a1c50,0 0 6px #4a1c50,0 0 2px #4a1c50;animation:wlKb 1.5s ease-out var(--d) both}@keyframes wlKk{0%{opacity:.95;transform:scale(.25)}100%{opacity:0;transform:scale(1.5)}}@keyframes wlKb{0%{opacity:0;margin-top:12px}12%{opacity:1;margin-top:0}70%{opacity:1}100%{opacity:0}}
.wl-bl svg{position:absolute;left:-26px;top:-24px;width:52px;height:83px;animation:wlBl 1.9s ease-in-out infinite alternate}.wl-bl b{position:absolute;left:-20px;width:40px;top:-12px;text-align:center;font:900 17px/20px var(--fd);color:#fff;text-shadow:0 1px 0 #7c1236,0 0 3px #7c1236}@keyframes wlBl{0%{transform:rotate(-4deg)}100%{transform:rotate(4deg)}}.wl-ch em{position:absolute;left:0;top:0;box-sizing:border-box;border-radius:50%;border:3px solid rgba(255,214,90,.95);background:rgba(255,190,60,.16)}
.wl-mk.best::before{border-color:#ffe27a;border-width:5px}.wl-mk.best b{background:#ffd45a;color:#40200c;font-size:14px;line-height:20px;padding:0 9px;z-index:2}#wlCv::after{content:'';position:absolute;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .16s;background:radial-gradient(ellipse at 50% 48%,rgba(255,40,40,0) 52%,rgba(255,40,40,.5))}#wlCv.dng::after{opacity:1}
.wl-fire{width:min(78%,300px);height:86px;border-radius:28px;border:1.5px solid rgba(255,236,190,.75);background:linear-gradient(180deg,#ff9a5c,#e2473c);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 8px 24px rgba(120,20,40,.5)}.wl-fire span{display:block;font:900 32px/1.1 var(--fd);color:#fff}.wl-fire:active{transform:scale(.96)}
.wl-old{display:flex;align-items:center;justify-content:center;padding:24px;background:linear-gradient(180deg,#2a1f5c,#141036)}.wl-oldb{max-width:320px;text-align:center;color:#fff}.wl-oldb h3{font:900 24px/1.3 var(--fd);margin:0 0 10px}.wl-oldb p{font:600 16px/1.55 var(--fd);margin:0 0 18px}
@media (orientation:landscape) and (max-height:560px){.wl-sc{left:24%;right:24%;top:4px}.wl-tm{top:58px;left:34%;right:34%}.wl-tp{top:68px;padding:5px 14px;font-size:14px}.wl-say{top:64px}.wl-say b{font-size:23px}.wl-big{top:24%}.wl-big b{font-size:96px}.wl-ctl{bottom:8px}.wl-ctl.s{left:auto;right:calc(14px + env(safe-area-inset-right))}.wl-ps{position:absolute;right:env(safe-area-inset-right);bottom:0;width:192px;display:grid;grid-template-columns:repeat(3,60px);gap:6px}.wl-b{height:58px;padding-bottom:4px;border-radius:14px}.wl-i{height:54px;margin:-20px 0 -4px;transform:scale(.62);transform-origin:50% 90%}.wl-b small{font-size:12px}.wl-mv{position:absolute;left:env(safe-area-inset-left);bottom:0;width:236px;gap:6px}.wl-ar,.wl-jp{height:70px;border-radius:18px}.wl-jp{font-size:15px!important}.wl-fire{width:130px;height:92px}.wl-fire span{font-size:27px}}`; const e = document.createElement('style'); e.textContent = css; document.head.appendChild(e); }
  // ── 登记 ──
  const wlModeOf = (st, n) => { const m = gopt(st, 'wall').mode; return m === 'duel' || m === 'team' || m === 'ffa' ? m : n <= 2 ? 'duel' : n % 2 ? 'ffa' : n >= 4 ? 'team' : 'ffa'; };
  const wlLives = (mode, n) => (mode === 'duel' ? (n <= 2 ? 3 : n <= 4 ? 2 : 1) : mode === 'ffa' ? (n <= 4 ? 2 : 1) : 2); // 几颗心：人越多越少，大家不用等太久（test/t_wall.js fair 会算一局多久）
  function wlTeamHp(a, b) { // 两队各几个人 → 每个人几颗心。人少的那队枪比较少，心要多很多才公平
    const s = Math.min(a, b), l = Math.max(a, b), n = l >= 2 * s ? 1 : 2, t = a === b ? n * s : Math.round(n * l * l / s * (l >= 3 * s ? 0.88 : 0.97)), S = Array.from({ length: s }, (_, i) => Math.floor(t / s) + (i < t % s ? 1 : 0)), L = Array(l).fill(n); return a <= b ? [S, L] : [L, S];
  }
  GAMES.wall = {
    icon: '🧱', name: '墙后有人', sub: '看他往哪边跑，雾散了猜一枪', tags: ['动作', '对战'], color: '#c9583f', min: 1, max: 8, chips: false, full: true, fresh: 3, born: '2026-12-28',
    how: `<p>一个人躲在墙后，一个人在外面射，<b>一人一枪，然后换边</b>。</p>
<p><b>① 看：</b>墙中间有一条缝。你看得到他，也看得到他往左还是往右跑。随时会起雾，没有人知道几时。</p>
<p><b>② 雾：</b>两边都知道起雾了，两三秒就散。射的人这时什么都看不到。躲的人快点换位置，也可以跳上油桶、木箱、大罐头。</p>
<p><b>③ 3 2 1：</b>雾散了。<b>站在洞或者缝后面，对面就看得到你</b>，要躲开。</p>
<p><b>姿势：</b>站、蹲、趴、侧身、单脚、斜着，在哪里都可以换，瞄的时候也可以。</p>
<p><b>④ 开枪：</b>拖准星，按<b>开枪</b>，有 13 秒，只有一枪。没打中，墙上会多一个小洞，他站在后面你就看得到。</p>
<p><b>红线：</b>躲的人看得到你在瞄哪里，还可以左右移一点点、换姿势。所以你可以骗他：先瞄别的地方，突然拖过去开枪。</p>
<p><b>敲墙：</b>他在瞄的时候，躲的人可以敲墙三下。点墙上哪里，声音就从哪里来。敲远一点骗他，还是敲自己旁边？</p>
<p><b>花样：</b>打几轮会有<b>大子弹</b>（擦到也算）或<b>爱心气球</b>（打到多一颗心，可是那一枪就不打人）。两边都轮得到。</p>
<p><b>三颗心：</b>打中身体少一颗，三颗没了就输。<b>打中头直接输。</b></p>
<p><b>小秘密：</b>墙上的粉笔画 = 后面有东西可以站。两边的墙后摆得一样，你躲过就知道。</p>
<p><b>最后一枪：</b>先被打倒的人还有一枪。两个人都倒了就加赛，每人一颗心。</p>
<p><b>红蓝分队：</b>整队一起躲，另一队每人一枪，一枪一枪打过去。全队倒下就输。</p>
<p><b>大混战：</b>轮流当枪手，射其他全部人。活到最后的赢。出局的人可以点墙放记号，猜他在哪，开枪后看谁最准。单挑赛在旁边看的人也可以。</p>
<p>一个人也能玩，电脑会陪你。</p>`,
    defaults: { mode: 'auto', best: 1, dbal: 'on' }, teamOn: st => wlModeOf(st, st.players.length) === 'team',
    settings(V) {
      const o = gopt(V, 'wall'), b = (k, v, t, on) => `<button class="${on ? 'on' : ''}" data-opt="wall:${k}:${v}">${t}</button>`, m = o.mode || 'auto', N = V.players.length, real = wlModeOf(V, N), ko = real === 'duel' && N > 2;
      const tip = { duel: ko ? `单挑赛：抽签，输的出局，其他人看。每人 ${wlLives('duel', N)} 颗心。` : '一人躲一人射，然后换。每人 3 颗心。', team: '整队一起躲，另一队每人一枪。全队倒下就输。', ffa: `轮流当枪手，活到最后的赢。每人 ${wlLives('ffa', Math.max(3, N))} 颗心。` }[real];
      return `<label>模式</label><div class="seg">${b('mode', 'auto', '自动', m === 'auto')}${b('mode', 'duel', '1 对 1', m === 'duel')}${b('mode', 'team', '红蓝队', m === 'team')}${b('mode', 'ffa', '大混战', m === 'ffa')}</div><p class="hint">${m === 'auto' ? '照人数自己选：现在是' + { duel: ' 1 对 1', team: '红蓝队', ffa: '大混战' }[real] + '。' : ''}${tip}</p>
${(real === 'duel' && !ko) || real === 'team' ? `<label>几局</label><div class="seg">${b('best', 1, '一局定胜负', +o.best !== 2)}${b('best', 2, '三局两胜', +o.best === 2)}</div>` : ''}${real === 'team' ? `<label>人数不一样</label><div class="seg">${b('dbal', 'on', '电脑补人', o.dbal !== 'off')}${b('dbal', 'off', '人少的多几颗心', o.dbal === 'off')}</div>` : ''}`;
    },
    start(st, ids) {
      ids = ids.slice(0, 8); const o = gopt(st, 'wall'); let mode = wlModeOf(st, ids.length), k = 0; const used = new Set(st.players.map(p => p.name)), bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); return id; };
      const now = rNow(), G = { v: 2, ids, mode, am: WL.AIM, seed: Math.floor(Math.random() * 1e9), tn: 1, t0: 1, a: Math.random() < 0.5 ? 0 : 1, rd: 0, ph: 'play', st: 'aim', at: now, fat: 0, w: 0, hw: WL.HW, hide: [], shoot: [], sn: {}, lk: null, res: null, hl: {}, sc: {}, ko: {}, hs: {}, nr: {}, ns: {}, dt: {}, need: +o.best === 2 ? 2 : 1, laps: 2, rw: [0, 0], lw: null, team: null, hpm: {}, rank: [], win: null };
      if (mode === 'duel') { while (ids.length < 2) ids.push(bot()); G.pr = ids.slice(0, 2); } if (mode === 'ffa') while (ids.length < 3) ids.push(bot()); ids.forEach(id => (G.hpm[id] = wlLives(mode, ids.length)));
      if (mode === 'team') {
        const T = lobbyTeams(st, ids).map(t => t.slice()), pk = st.pickTeam || {}; if (o.dbal === 'off') { const q = [[], []], fr = []; ids.forEach(id => (pk[id] === 0 || pk[id] === 1 ? q[pk[id]] : fr).push(id)); fr.forEach(id => q[q[0].length <= q[1].length ? 0 : 1].push(id)); T[0] = q[0]; T[1] = q[1]; } // 照大家选的队，人数可以不一样
        while (T[0].length + T[1].length < 4 && o.dbal !== 'off') (T[0].length <= T[1].length ? T[0] : T[1]).push(bot()); if (o.dbal !== 'off') while (T[0].length !== T[1].length) (T[0].length < T[1].length ? T[0] : T[1]).push(bot()); T.forEach(t => { if (!t.length) t.push(bot()); });
        G.ids = [...T[0], ...T[1]]; G.team = {}; G.hpm = {}; const H = wlTeamHp(T[0].length, T[1].length); T.forEach((t, i) => t.forEach((id, j) => { G.team[id] = i; G.hpm[id] = H[i][j]; }));
      }
      G.ids.forEach(id => (G.sc[id] = 0));
      if (mode === 'duel' && ids.length > 2) { G.need = 1; G.T = trnNew(ids, { fmt: 'ko', bo: [1, 1], wo: [1, 0] }); G.tn = 0; st.g = G; wlKoGo(st, G, now); } else { wlRound(G); if (mode === 'ffa') G.fi = Math.floor(Math.random() * G.ids.length); wlTurn(G, now); }
      G.at += 350; return G;
    },
    view: st => st.g, stop: wlStop, onMsg: wlMsg,
    render(V) {
      const g = V.g; if (g.v !== 2) { wlStop(); return { html: `<div class="cv wl-old" id="wlCv"><div class="wl-oldb"><h3>🧱 墙后有人改版了</h3><p>这一局是旧版的手机开的。请房主先按「有新版」更新，再开一局。</p>${role === 'host' ? '<button class="btn" id="wlLobby">回大厅</button>' : ''}</div></div>`, bind() { on('wlLobby', lobby.toLobby); } }; } // 旧版（v0.110.0）的人开的局：规则不一样，不参加，那边会自己打完
      const done = g.ph === 'over', T = ['🔴 红队', '🔵 蓝队'], w = id => esc(pname(id)) + (id === V.you ? '（你）' : ''), md = ['🥇', '🥈', '🥉'];
      const head = !done ? '' : g.mode === 'team' ? `${T[g.winT]} 赢了` : `${esc(pname(g.win))} 赢了`, val = id => `打中 ${g.ko[id] || 0} 枪`, acc = id => ((g.hs || {})[id] ? `爆头 ${g.hs[id]}` : `共 ${g.ns[id] || 0} 枪`);
      const sub = g.mode === 'team' ? (g.need > 1 ? `🔴 ${g.rw[0]} : ${g.rw[1]} 🔵` : '红蓝分队') : g.T ? `单挑赛 · ${g.ids.length} 个人` : g.mode === 'ffa' ? '大混战 · 活到最后的赢' : g.need > 1 ? `1 对 1 · ${Math.max(...g.rw)} 比 ${Math.min(...g.rw)}` : '1 对 1';
      const end = done ? `<div class="endcard"><h3>🧱 ${head}</h3><p class="sub">${sub}</p>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${g.mode === 'team' ? (g.team[id] ? '🔵' : '🔴') : md[i] || i + 1}</span>${avatar(id, 'sm')}<span>${w(id)}</span><b>${val(id)} <small>${acc(id)}</small></b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="wlAgain">再来一局</button><button class="btn" id="wlLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="wlCv"><div class="wl-fog"><i></i><i></i></div><div class="wl-pad" id="wlPad"></div><div class="wl-xs" id="wlXs"></div><div class="wl-hud"><div class="wl-sc" id="wlSc"></div><div class="wl-tm" id="wlTm"><i></i></div><div class="wl-tp" id="wlTp"></div><div class="wl-big" id="wlBig"></div><div class="wl-say" id="wlSay"></div></div><div class="wl-ctl" id="wlCtl"></div>${end}</div>`,
        bind() {
          wlFog(); const s = wlSetup(V), cv = $('#wlCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.hudK = ''; s.bg = null; wlBind(s); on('wlAgain', lobby.start); on('wlLobby', lobby.toLobby); hostLoop('wall', wlHost, 120);
          if (done && fx.once('wlDone:' + s.key)) { const won = g.mode === 'team' ? g.team[V.you] === g.winT : g.win === V.you; if (won) { sfx.big(); fx.confetti(); } else sfx.lose(); }
        },
      };
    },
  };
