  // ═════════ 🕊️ 谁是假鸽（2027-01-02）═════════
  // 老街广场有四十只鸽子，真人混在里面。每个人有任务（去面包摊啄三下、去喷泉拍翅膀…），做完全场都会知道那里有假鸽，可是不知道是哪一只。
  // 同步：真鸽子不送网络。每一只照「共同种子 + 房间几点」自己算出来（一段一段走，pigGen），每部手机看到一样。
  //   会改变鸽群的事（钟响、老鹰俯冲、丢面包、抓错）是一条一条的「记录」（h.log，房主加、'pigl' 送给大家），照着记录重算就一样：重开网页、晚进来、换房主都只要拿到整份记录。
  //   真人和电脑假鸽的身体用 'pigm' / 'pigb' 送（POS_T），画的时候慢一点点、照时间补齐，走路、转弯、动作跟真鸽子用同一套速度和动画，画面上分不出来。
  // 谁是哪一只（own）记在记录里，不写在画面上。画面在 g_pigeon3.js。
  const PIG = { V: 1, N: 40, SP: 1.5, TR: 5.5, RA: 0.12, X: 10, Z: 7.6, R: 0.22, SEE: 1.75, EAGLE: 12, SAFE: 3, FIRST: 8, WIN: 1.9, RUSH: 35, REV: 3.8, OFF: 4000, RUN: 2.5, PAN: 3.4, GUN: 6, FAR: 7.5, AMMO: 3, GCD: 20 };
  const PIG_A = [null, { n: '啄', d: 0.9 }, { n: '咕', d: 1.1 }, { n: '拍', d: 1.05 }, { n: '歪', d: 1 }, { n: '抓', d: 0.5 }];
  // 任务：去哪里、做什么动作、几下。做完那个地方会出事（s），附近的鸽子全部有嫌疑
  const PIG_P = [
    { k: 'bread', i: '🥖', n: '面包摊', x: -6.6, z: -3.9, r: 1.75, a: 1, c: 3, s: '面包摊的面包被偷了！' },
    { k: 'fount', i: '⛲', n: '喷泉', x: 0, z: 3.5, r: 1.8, a: 3, c: 2, s: '有人在喷泉里洗澡！' },
    { k: 'uncle', i: '👴', n: '阿伯', x: 7.1, z: 3.6, r: 1.8, a: 3, c: 2, s: '阿伯头上中了一坨大便！' },
    { k: 'cat', i: '🐱', n: '橘猫', x: -7, z: 4.1, r: 1.75, a: 4, c: 3, s: '橘猫被气到炸毛！' },
    { k: 'kopi', i: '☕', n: '咖啡档', x: 6.6, z: -3.9, r: 1.75, a: 2, c: 2, s: '老板吓到打翻咖啡！' },
    { k: 'bike', i: '🛵', n: '摩托车', x: 0, z: -4.9, r: 1.7, a: 1, c: 3, s: '摩托车轮胎被啄到漏气！' },
  ];
  // 挡路的东西（圆的）[x, z, 半径]
  const PIG_O = [[0, 0, 2.15], [-8, -6.1, 1], [-6.8, -6.1, 1], [-5.6, -6.1, 1], [5.6, -6.1, 1], [6.8, -6.1, 1], [8, -6.1, 1], [8.9, 3.1, 0.62], [8.9, 4.1, 0.62], [-8.9, 4.3, 0.75], [-0.45, -6.6, 0.55], [0.45, -6.6, 0.55], [-3.6, -6.9, 0.5], [3.6, -6.9, 0.5], [-4.6, 6.7, 0.5], [4.6, 6.7, 0.5], [-9.3, -0.6, 0.55], [9.3, -0.6, 0.55]];
  const PIG_DOOR = [[-10.4, 1.6], [10.4, 1.4], [-2, 8], [2.4, 8]]; // 新的真鸽子从边上走进来
  POS_T.add('pigm'); POS_T.add('pigb');
  let pig = null;
  const pigG = () => (S && S.phase === 'play' && S.game === 'pigeon' && S.g && S.g.v === PIG.V ? S.g : null);
  const pigT = G => (rNow() - G.st0) / 1000, pigWrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
  const pigH = (a, b, c) => { let t = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647 ^ 0x5bd1e995)) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const pigR2 = v => Math.round(v * 1000) / 1000, pigNm = (G, p) => pname(G.ids[p]);

  // ───── 鸽群：每一只是一段一段的 {t0, t1, k}；k 0 站着、1–4 动作、9 走路。s / e / c / pk = 这一段之后的随机状态、看到第几件事、还要做几个动作、还要啄几下 ─────
  const pigRnd = q => { q.s = (q.s + 0x6d2b79f5) | 0; let t = Math.imul(q.s ^ (q.s >>> 15), 1 | q.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pigOk = (x, z, pad) => { if (Math.abs(x) > PIG.X - pad || Math.abs(z) > PIG.Z - pad) return false; for (const o of PIG_O) { const dx = x - o[0], dz = z - o[1], r = o[2] + PIG.R + pad; if (dx * dx + dz * dz < r * r) return false; } return true; };
  function pigArc(s, u, out) { // 走路：直的或弯一点点的弧
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, th = Math.atan2(dx, dz), d = s.d; if (Math.abs(d) < 0.02) { out.x = s.x0 + dx * u; out.z = s.z0 + dz * u; out.a = th; return out; }
    const R = Math.hypot(dx, dz) / (2 * Math.sin(d)), h0 = th + d, h = h0 - 2 * d * u; out.x = s.x0 + R * (Math.cos(h) - Math.cos(h0)); out.z = s.z0 - R * (Math.sin(h) - Math.sin(h0)); out.a = pigWrap(h); return out;
  }
  const pigV = s => s.v || PIG.SP, pigLen = s => { const L = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); return Math.abs(s.d) < 0.02 ? L : L * s.d / Math.sin(s.d); }, pigTmp = { x: 0, z: 0, a: 0 };
  function pigSegAt(s, t, o) { // 这一段在 t 的样子 → o {x, z, a, mv, act, ap}
    if (s.k !== 9) { o.x = s.x0; o.z = s.z0; o.a = s.a; o.mv = 0; o.act = s.k; o.ap = s.k ? clamp((t - s.t0) / PIG_A[s.k].d, 0, 1) : 0; if (o.ap >= 1) o.act = 0; return o; }
    o.act = 0; o.ap = 0; const q = t - s.t0; if (q < s.tt) { o.x = s.x0; o.z = s.z0; o.a = pigWrap(s.a + s.da * Math.max(0, q) / s.tt); o.mv = 0; return o; }
    const M = s.M, ra = PIG.RA, w = Math.min(q - s.tt, M), v = pigV(s); let d; if (w < ra) d = v * w * w / (2 * ra); else if (w < M - ra) d = v * (w - ra / 2); else { const e = M - w; d = s.L - v * e * e / (2 * ra); }
    pigArc(s, s.L ? clamp(d / s.L, 0, 1) : 1, pigTmp); o.x = pigTmp.x; o.z = pigTmp.z; o.a = pigTmp.a; o.mv = w < M ? 1 : 0; return o;
  }
  function pigWalk(x0, z0, a, x1, z1, d, pad, v) { // 走得过去就回传一段，走不过去 null
    const s = { k: 9, x0, z0, x1: pigR2(x1), z1: pigR2(z1), a, d }; if (Math.hypot(s.x1 - x0, s.z1 - z0) < 0.45) return null; s.L = pigLen(s); const n = Math.ceil(s.L / 0.3); for (let i = 1; i <= n; i++) { pigArc(s, i / n, pigTmp); if (!pigOk(pigTmp.x, pigTmp.z, i === n ? 0.05 : pad || 0)) return null; }
    s.da = pigWrap(Math.atan2(s.x1 - x0, s.z1 - z0) + (Math.abs(d) < 0.02 ? 0 : d) - a); s.tt = Math.abs(s.da) / PIG.TR + 0.001; if (v) s.v = v; s.M = s.L / pigV(s) + PIG.RA; s.T = s.tt + s.M; return s;
  }
  const pigIn = (x, z, e) => { for (let i = 0; i < PIG_P.length; i++) { const p = PIG_P[i]; if (Math.hypot(x - p.x, z - p.z) < p.r + (e || 0)) return i; } return -1; };
  const pigPut = (n, s, t0, T, q) => { s.t0 = t0; s.t1 = s.T1 = pigR2(t0 + T); s.s = q.s; s.e = q.e; s.c = q.c; s.pk = q.pk; s.rn = q.rn || 0; n.L.push(s); return s; };
  const pigEnd1 = (s, t) => { const o = pigSegAt(s, t, {}); return { x: pigR2(o.x), z: pigR2(o.z), a: pigR2(o.a) }; };
  function pigGen(h, n, i) { // 接下一段
    const l = n.L[n.L.length - 1], q = { s: l.s, e: l.e, c: l.c, pk: l.pk, rn: l.rn };
    for (; q.e < h.fe.length; q.e++) { // 中间有事发生：砍断，先反应
      const f = h.fe[q.e], at = f.te + (f.k === 'r' ? 0.3 + 1.2 * pigH(i, f.h, 1) : f.k === 'x' ? 0.05 : f.k === 'z' ? 0.05 + 0.4 * pigH(i, f.h, 1) : 0.2 + 1.05 * pigH(i, f.h, 1)); if (at >= l.t1) break; if (f.k === 'x' ? f.i !== i : f.R && 1) { if (f.k === 'x') continue; const p = pigSegAt(l, Math.max(l.t0, at), {}); if (Math.hypot(p.x - f.x, p.z - f.z) > f.R) continue; }
      const t = Math.max(l.t0, at), p = pigEnd1(l, t), q2 = { ...q, e: q.e + 1 }; if (f.k === 'r') { const a = pigH(i, f.h, 2) * 6.283, r = 0.35 + 1.15 * pigH(i, f.h, 3), w = pigWalk(p.x, p.z, p.a, f.x + Math.sin(a) * r, f.z + Math.cos(a) * r, 0, 0) || null; if (!w) continue; l.t1 = pigR2(t); q2.pk = 3 + Math.floor(pigH(i, f.h, 4) * 4); q2.c = 0; pigPut(n, w, l.t1, w.T, q2); return; }
      l.t1 = pigR2(t); q2.pk = 0; q2.rn = f.k === 'z' ? 1 : 0; pigPut(n, { k: 3, x0: p.x, z0: p.z, a: p.a }, l.t1, PIG_A[3].d, q2); return;
    }
    const p = pigEnd1(l, l.t1), R = () => pigRnd(q), act = (k, T) => pigPut(n, { k, x0: p.x, z0: p.z, a: p.a }, l.t1, T == null ? PIG_A[k].d : T, q);
    if (q.rn) { q.rn = 0; for (let j = 0; j < 12; j++) { const a = R() * 6.283, r = 3.5 + R() * 5 - j * 0.25, w = pigWalk(p.x, p.z, p.a, p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, 0, 0.04, PIG.RUN); if (w) { q.c = 1; pigPut(n, w, l.t1, w.T, q); return; } } } // 大乱：拍完翅膀跑去远的地方
    if (q.pk > 0) { q.pk--; return act(1); }
    if (q.c > 0) { q.c--; const z = pigIn(p.x, p.z, 0), r = R(); if (l.k === 1 && r < 0.5) return act(1); if (z >= 0 && r > 0.55) { const k = PIG_P[z].a; if (R() < 0.6) q.c = Math.max(q.c, 1); return act(k); } const u = R(); if (u < 0.4) return act(1); if (u < 0.62) { const T = 0.4 + R() * 1.5; return act(0, T); } if (u < 0.8) return act(4); if (u < 0.92) return act(2); return act(3); }
    for (let j = 0; j < 9; j++) { let x, z; if (R() < 0.5) { const u = R(), P = PIG_P[u < 0.3 ? h.fav : Math.floor(R() * PIG_P.length)], a = R() * 6.283, r = Math.sqrt(R()) * P.r * 0.92; x = P.x + Math.sin(a) * r; z = P.z + Math.cos(a) * r; } else { const a = R() * 6.283, r = 1 + R() * 5; x = p.x + Math.sin(a) * r; z = p.z + Math.cos(a) * r; } const d = R() < 0.45 ? 0 : (R() - 0.5) * 1.1, w = pigWalk(p.x, p.z, p.a, x, z, d, 0.06); if (w) { q.c = 1 + Math.floor(R() * 4); pigPut(n, w, l.t1, w.T, q); return; } }
    q.c = 1; act(0, 0.7);
  }
  const pigLow = (fe, t) => { let i = 0; while (i < fe.length && fe[i].te < t) i++; return i; };
  function pigNpc(h, i, t0, x, z, a, sd, c) { const n = (h.npc[i] = { L: [], i: 0, x: 0, z: 0 }); pigPut(n, { k: 0, x0: pigR2(x), z0: pigR2(z), a: pigR2(a), first: 1 }, t0, c ? 0.05 : 0.3 + pigH(sd, i, 5) * 2.4, { s: Math.floor(pigH(sd, i, 6) * 4294967296) | 0, e: pigLow(h.fe, t0), c: c ? 0 : 2, pk: 0 }); return n; }
  function pigNpcAt(h, i, t, o) { // 真鸽子 i 在 t 的样子；还没走进来 = null
    const n = h.npc[i], L = n.L, fly = h.fly[i]; if (t < L[0].t0 || (fly && t > fly + 1.5)) return null; let g = 0; while ((L.length < 2 || L[L.length - 2].t1 <= t) && g++ < 900) pigGen(h, n, i); /* 永远先排好下一段：吓到的时候才会马上打断 */ if (n.i >= L.length) n.i = L.length - 1; while (n.i > 0 && L[n.i].t0 > t) n.i--; while (n.i < L.length - 1 && L[n.i].t1 <= t) n.i++; if (fly && t > fly) { pigSegAt(L[n.i], fly, o); pigEndK(o, t - fly); return o; } o.up = 0; return pigSegAt(L[n.i], t, o);
  }
  const pigEndK = (o, e) => { o.mv = 0; o.act = 3; o.ap = (e * 1.5) % 1; o.up = e * e * 2.6 + e * 0.6; o.x += Math.sin(o.a) * e * 1.6; o.z += Math.cos(o.a) * e * 1.6; }; // 最后 35 秒：一部分真鸽子飞走，藏的地方变少
  function pigFe(h, f) { // 加一件会影响鸽群的事：晚到的也可以，倒回去那一刻重算
    let j = h.fe.length; while (j > 0 && (h.fe[j - 1].te > f.te || (h.fe[j - 1].te === f.te && h.fe[j - 1].h > f.h))) j--; h.fe.splice(j, 0, f);
    for (const n of h.npc) { const L = n.L; while (L.length > 1 && L[L.length - 1].t0 >= f.te) L.pop(); const l = L[L.length - 1]; if (l.first) l.e = pigLow(h.fe, l.t0); l.t1 = l.T1; if (n.i >= L.length) n.i = L.length - 1; }
  }

  // ───── 记录 → 分数、谁是哪一只、谁露馅 ─────  e = [第几秒, 种类, 谁, a, b, 请求号]
  // d 做完任务(a 哪里) · k 抓到(a 谁) · w 抓错(a 哪只真鸽) · m 没跟着拍翅膀(a 哪只老鹰，-1 = 钟) · s 俯冲(a x, b z) · r 丢面包(a x, b z) · o 变成这只(a 哪只)
  const pigBells = G => { const L = []; let t = 18 + pigH(G.seed, 1, 9) * 5; for (let i = 0; t < G.T - 6; i++) { L.push(pigR2(t)); t += 23 + pigH(G.seed, i, 11) * 9; } return L; };
  const pigOwn0 = G => { const r = rng32(G.seed ^ 0x51f0), a = Array.from({ length: PIG.N }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a.slice(0, G.ids.length); };
  const pigTask = (G, p, k) => { let v = Math.floor(pigH(G.seed, p, 21) * 6); for (let i = 1; i <= k; i++) v = (v + 1 + Math.floor(pigH(G.seed, p * 97 + i, 22) * 5)) % 6; return v; };
  function pigReset(h, G) {
    const n = G.ids.length, Z = v => Array(n).fill(v); h.fe = pigBells(G).map((te, i) => ({ te, k: 'b', R: 0, h: 9000 + i, src: -1 })); h.fav = Math.floor(pigH(G.seed, 2, 13) * 6); h.lz = -99; h.fool = []; h.fly = Array.from({ length: PIG.N }, (_, i) => (pigH(G.seed, i, 51) < 0.36 ? pigR2(G.T - PIG.RUSH + 0.4 + 3 * pigH(G.seed, i, 52)) : 0)); h.npc = [];
    h.fe.slice().forEach((f, i) => { const te = pigR2(f.te + 9 + 6 * pigH(G.seed, i, 14)), P = PIG_P[Math.floor(pigH(G.seed, i, 15) * 6)]; if (te < G.T - 5 && pigH(G.seed, i, 16) < 0.75) h.fe.push({ te, k: 'r', x: pigR2(P.x * 0.72), z: pigR2(P.z * 0.72 + (P.x ? 0 : Math.sign(P.z) * 1.1)), R: 7, h: 9100 + i, src: -3 }); }); h.fe.sort((a, b) => a.te - b.te); /* 有人丢面包：哪里、几时，照种子 */
    h.R = { sc: Z(0), dn: Z(0), ct: Z(0), wr: Z(0), kd: Z(0), ms: Z(0), sw: Z(0), ex: Z(-9), xw: Z(''), eg: Z(0), own: pigOwn0(G), bn: Z(-99), cd: Z(0), ec: Z(0), gn: Z(-99), gc: Z(14), am: Z(0) }; h.by = Array(PIG.N).fill(-1); h.R.own.forEach((b, p) => (h.by[b] = p));
    for (let i = 0; i < PIG.N; i++) { let x = 0, z = 0; for (let j = 0; j < 40; j++) { x = (pigH(G.seed, i, 30 + j) - 0.5) * 2 * (PIG.X - 0.6); z = (pigH(G.seed, i, 90 + j) - 0.5) * 2 * (PIG.Z - 0.6); if (pigOk(x, z, 0.15) && !h.npc.some(q => Math.hypot(q.L[0].x0 - x, q.L[0].z0 - z) < 0.9)) break; } pigNpc(h, i, -12, x, z, pigH(G.seed, i, 7) * 6.283 - 3.141, G.seed); }
  }
  const pigX = (G, t) => (t >= G.T - PIG.RUSH ? 2 : 1); // 最后 35 秒分数两倍
  function pigApply(h, G, e, live) {
    const [t, k, p, a, b] = e, R = h.R, m = pigX(G, t), nth = h.ap++;
    if (k === 'd') { R.sc[p] += 2 * m; R.dn[p]++; if (PIG_P[a].k === 'uncle') pigFe(h, { te: pigR2(t + 1.1), k: 's', x: PIG_P[a].x + 1, z: PIG_P[a].z, R: 3, h: nth, src: -2 }); }
    else if (k === 'k') { R.sc[p] += 3 * m; R.ct[p]++; R.kd[a]++; const gun = pigShot(R, p, t); R.cd[p] = t + (gun ? 0.8 : 1.5); R.gn[a] = 0; R.ex[a] = -9; R.eg[a] = t + PIG.EAGLE; pigChaos(h, t); R.ec[a] = t + 1.5; const o = R.own[a]; R.own[a] = -1; h.by[o] = -1; const d = PIG_DOOR[Math.floor(pigH(G.seed, nth, 41) * 4)]; pigNpc(h, o, pigR2(t + 7), clamp(d[0], -PIG.X, PIG.X), clamp(d[1], -PIG.Z, PIG.Z), Math.atan2(-d[0], -d[1]), G.seed + nth + 1, 1); }
    else if (k === 'w') { R.sc[p] = Math.max(0, R.sc[p] - 2); R.wr[p]++; R.ex[p] = t + 5; const gun = pigShot(R, p, t); R.cd[p] = t + (gun ? 0.8 : 5); if (b) h.fool.push([p, b - 1, gun]); if (gun) pigChaos(h, t); pigFe(h, { te: pigR2(t + 0.1), k: 'x', i: a, R: 0, h: nth, src: -1 }); }
    else if (k === 'a') { R.gn[p] = t + PIG.GUN; R.am[p] = PIG.AMMO; R.gc[p] = t + PIG.GCD; R.cd[p] = t + 0.7; R.ex[p] = Math.max(R.ex[p], t + PIG.GUN + 1); }
    else if (k === 'm') { R.ms[p]++; R.ex[p] = Math.max(R.ex[p], t + 3); R.xw[p] = '没拍翅膀'; if (a >= 0) { R.sc[a] += m; R.sw[a]++; } }
    else if (k === 's') { R.ec[p] = t + 4.5; pigFe(h, { te: pigR2(t + 1), k: 's', x: a, z: b, R: 4.2, h: nth, src: p }); }
    else if (k === 'r') { R.ec[p] = t + 4.5; pigFe(h, { te: pigR2(t + 0.8), k: 'r', x: a, z: b, R: 6.5, h: nth, src: p }); }
    else if (k === 'o') { const q = pigNpcAt(h, a, t, {}); R.own[p] = a; h.by[a] = p; R.eg[p] = 0; R.bn[p] = t; R.gc[p] = Math.max(R.gc[p], t + 5); if (q && (live || h.b[p] == null)) h.b[p] = pigBody(q); if (p === h.mi && live) { h.b[p].pz = -1; h.b[p].pn = 0; h.fl = t; } }
    if (live) pigLive(h, G, e);
  }
  const pigShot = (R, p, t) => { if (!(R.gn[p] > t)) return 0; (R.gs = R.gs || {})[p] = t; if (--R.am[p] <= 0) R.gn[p] = t; return 1; }; // 玉米枪射一发；射完就收起来
  const pigChaos = (h, t) => { if (t - h.lz < 7) return; h.lz = t; pigFe(h, { te: pigR2(t + 0.15), k: 'z', R: 0, h: 5000 + h.ap, src: -1 }); }; // 一动手，整群真鸽子吓到乱跑
  const pigRun = (h, t) => t >= h.lz + 0.15 && t < h.lz + PIG.PAN; // 大乱的时候真的假的都跑得快
  function pigRebuild(h, G) { h.ap = 0; pigReset(h, G); for (const e of h.log) pigApply(h, G, e, 0); h.rp = 0; }
  const pigSame = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
  function pigTake(h, G, s, L, host) { // 收到一段记录：从第 s 条开始。以房主的为准
    let re = 0; for (let i = 0; i < L.length; i++) { const j = s + i, e = L[i]; if (!Array.isArray(e) || !G.ids[e[2]]) return; if (j > h.log.length) { pigWant(h); break; } if (j < h.log.length) { if (pigSame(h.log[j], e)) continue; if (!host) return; h.log.length = j; re = 1; } h.log.push(e); h.pend = h.pend.filter(q => q.r !== e[5]); if (!re) pigApply(h, G, e, pigT(G) - e[0] < 3); }
    if (re) pigRebuild(h, G);
  }
  function pigWant(h) { const n = performance.now(); if (n - (h.wa || -1e9) < 500) return; h.wa = n; bcast({ t: 'pigw', id: me.id, n: h.log.length }); }

  // ───── 请求 → 房主加一条记录 ─────
  function pigAsk(h, G, p, k, a, b) { const r = Math.random().toString(36).slice(2, 7); if (role === 'host') return pigDo(h, G, p, k, a, b, r); const q = { r, k, a, b, p, at: performance.now(), n: 0 }; h.pend.push(q); bcast({ t: 'pigq', id: me.id, r, k, a, b }); }
  function pigAdd(h, G, e) { h.log.push(e); pigApply(h, G, e, 1); if (G.ids.some(id => !isBot(id) && id !== me.id)) bcast({ t: 'pigl', s: Math.max(0, h.log.length - 3), e: h.log.slice(-3), n: h.log.length }); }
  function pigDo(h, G, p, k, a, b, r) {
    const t = pigR2(pigT(G)), R = h.R; if (t < 0 || t >= G.T || h.log.some(e => e[5] === r)) return; const bird = R.own[p] >= 0 && !R.eg[p], N = v => pigR2(clamp(+v || 0, -11, 11));
    if (k === 'd') { if (!bird || a !== pigTask(G, p, R.dn[p]) || t - (h.dt[p] || -9) < 1.2) return; h.dt[p] = t; return pigAdd(h, G, [t, 'd', p, a, 0, r]); }
    if (k === 'g') { if (!bird || t < PIG.FIRST || t < R.cd[p] - 0.2 || !(a >= 0 && a < PIG.N)) return; const v = h.by[a]; if (v === p) return; if (v >= 0) { if (t - R.bn[v] < PIG.SAFE) return; return pigAdd(h, G, [t, 'k', p, v, a, r]); } let nb = 0, nd = 3.2; const q = h.P[a]; for (let i = 0; q && i < G.ids.length; i++) { const o = R.own[i] >= 0 && i !== p ? h.P[R.own[i]] : null, d = o && !o.hid ? Math.hypot(o.x - q.x, o.z - q.z) : 99; if (d < nd) { nd = d; nb = i + 1; } } return pigAdd(h, G, [t, 'w', p, a, nb, r]); } // nb：旁边那只才是真的假鸽，结算讲给大家听
    if (k === 'a') { if (!bird || t < PIG.FIRST || t < R.gc[p] - 0.2 || R.gn[p] > t) return; return pigAdd(h, G, [t, 'a', p, 0, 0, r]); }
    if (k === 'm') { if (!bird || R.ex[p] > t) return; return pigAdd(h, G, [t, 'm', p, a >= 0 && G.ids[a] && a !== p ? a : -1, 0, r]); }
    if (k === 's' || k === 'r') { if (!R.eg[p] || t < R.ec[p] - 0.2 || t > R.eg[p] - 0.3) return; return pigAdd(h, G, [t, k, p, N(a), N(b), r]); }
  }
  function pigHost(G, now) { // 每 100 毫秒：老鹰时间到 → 变成影子下面那只真鸽；时间到 → 结算
    const h = pig; if (!h || h.key !== S.gid + ':' + G.seed || G.ph !== 'play') return; const t = pigT(G), n = performance.now(); if (!h.hs) { h.hs = n; bcast({ t: 'pigw', id: me.id, n: h.log.length }); } if (n - h.hs < (h.solo ? 0 : 800)) return;
    if (t >= 0 && t < G.T) for (let p = 0; p < G.ids.length; p++) if (h.R.eg[p] && t >= h.R.eg[p]) {
      const b = h.b[p] || { x: 0, z: 0 }; let best = -1, bd = 1e9; const o = {}; for (let i = 0; i < PIG.N; i++) { if (h.by[i] >= 0 || (h.fly[i] && t > h.fly[i] - 1)) continue; const q = pigNpcAt(h, i, t, o); if (!q || Math.abs(q.x) > PIG.X - 0.2) continue; const d = Math.hypot(q.x - b.x, q.z - b.z) + pigH(i, h.log.length, 3) * 1.2; if (d < bd) { bd = d; best = i; } } if (best >= 0) pigAdd(h, G, [pigR2(t), 'o', p, best, 0, '']);
    }
    if (!h.solo && n - (h.sl || 0) > 1000) { h.sl = n; bcast({ t: 'pigl', s: Math.max(0, h.log.length - 4), e: h.log.slice(-4), n: h.log.length, hb: 1 }); }
    if (t >= G.T + PIG.REV) { if (n < (h.eg || 0)) return; h.eg = n + 1500; const R = h.R, seed = G.seed, sc = R.sc.slice(), st2 = { dn: R.dn, ct: R.ct, wr: R.wr, kd: R.kd }, F = pigFacts(G, R, h); saveSure(st => { const g = st.g; if (!g || st.game !== 'pigeon' || g.seed !== seed || g.ph !== 'play') return false; g.ph = 'over'; g.sc = sc; g.st = st2; g.facts = F; g.rank = g.ids.map((_, i) => i).sort((x, y) => sc[y] - sc[x] || st2.ct[y] - st2.ct[x] || st2.dn[y] - st2.dn[x]).map(i => g.ids[i]); award(st, g.rank); }); }
  }
  function pigFacts(G, R, h) { // 好笑的几句。第一句：谁骗到谁
    const FL = {}, F = []; for (const q of h.fool) { const k = q[0] * 10 + q[1]; (FL[k] = FL[k] || [0, 0])[0]++; FL[k][1] |= q[2]; } const fk = Object.keys(FL).sort((a, b) => FL[b][0] - FL[a][0])[0], fp = fk == null ? -1 : Math.floor(fk / 10); if (fk != null) F.push(['🤡', '今天最大的骗局', fk % 10, `骗到 ${pigNm(G, fp)}：${pigNm(G, fp)} ${FL[fk][1] ? '开枪射' : '抓'}真鸽子的时候，真正的假鸽就站在旁边${FL[fk][0] > 1 ? `，还被骗 ${FL[fk][0]} 次` : ''}`]);
    const top = (L, f) => { let b = -1; L.forEach((v, i) => { if (v > 0 && f(v, i) && (b < 0 || v > L[b])) b = i; }); return b; }, ad = (i, n, p, s) => { if (p >= 0 && !F.some(q => q[2] === p && F.length > 2)) F.push([i, n, p, s]); };
    let q = top(R.dn.map((d, i) => d * 2 - R.kd[i] * 2), v => v > 1); ad('🎭', '最像鸽子', q, q < 0 ? '' : R.kd[q] ? `做了 ${R.dn[q]} 个任务，只被抓到 ${R.kd[q]} 次` : `做了 ${R.dn[q]} 个任务，一次都没被抓`);
    q = top(R.ct, v => v > 1); ad('🔍', '火眼金睛', q, q < 0 ? '' : `抓到 ${R.ct[q]} 只假鸽`); q = top(R.wr, v => v > 1); ad('🙈', '冤枉王', q, q < 0 ? '' : `冤枉了 ${R.wr[q]} 只真鸽子`); q = top(R.kd, v => v > 1); ad('🎯', '全场最假', q, q < 0 ? '' : `被抓了 ${R.kd[q]} 次`); q = top(R.ms, v => v > 1); ad('🥱', '反应最慢', q, q < 0 ? '' : `${R.ms[q]} 次忘记拍翅膀`); q = top(R.sw, v => v > 1); ad('🦅', '最凶老鹰', q, q < 0 ? '' : `吓出 ${R.sw[q]} 只假鸽`); return F.slice(0, 4);
  }

  // ───── 身体（自己、电脑、掉线的人）：跟真鸽子一样的速度、转弯、动作 ─────
  const pigBody = q => ({ x: q ? q.x : 0, z: q ? q.z : 0, a: q ? q.a : 0, v: 0, act: 0, at: 0, nx: 0, pz: -1, pn: 0, buf: [], lag: 0.25, rx: -1e9 });
  function pigMove(b, want, dt, t, sp) {
    sp = sp || PIG.SP;
    if (b.act) { b.v = 0; if (t < b.at + PIG_A[b.act].d) return; }
    if (want == null) { b.v = Math.max(0, b.v - sp / PIG.RA * dt); if (!b.v) return; } else { const d = pigWrap(want - b.a); b.a = pigWrap(b.a + clamp(d, -PIG.TR * dt, PIG.TR * dt)); b.v = Math.abs(d) < 0.9 ? (b.v > sp ? Math.max(sp, b.v - sp / PIG.RA * dt) : Math.min(sp, b.v + sp / PIG.RA * dt)) : Math.max(0, b.v - sp / PIG.RA * dt); }
    b.x += Math.sin(b.a) * b.v * dt; b.z += Math.cos(b.a) * b.v * dt; for (const o of PIG_O) { const dx = b.x - o[0], dz = b.z - o[1], r = o[2] + PIG.R, d = Math.hypot(dx, dz); if (d < r) { const k = d > 0.01 ? r / d : 1; b.x = o[0] + (d > 0.01 ? dx * k : r); b.z = o[1] + dz * k; } } b.x = clamp(b.x, -PIG.X, PIG.X); b.z = clamp(b.z, -PIG.Z, PIG.Z);
  }
  function pigAct(h, G, p, k, t) { const b = h.b[p]; if (!b || !(k > 0)) return false; if (b.act && t < b.at + PIG_A[b.act].d) { if (k < 5) b.nx = k; return false; } b.act = k; b.at = pigR2(t); b.v = 0; b.cn = 0; if (k === 3) b.fl = t; return true; }
  function pigActs(h, G, p, t) { // 动作做完：算任务的次数
    const b = h.b[p]; if (!b || !b.act) return; const A = PIG_A[b.act]; if (!b.cn && t >= b.at + A.d * 0.75) { b.cn = 1; const k = pigTask(G, p, h.R.dn[p]), P = PIG_P[k]; if (!h.R.eg[p] && t >= 0 && t < G.T && pigNear(b, P) && b.act === P.a) { if (b.pz !== h.R.dn[p]) { b.pz = h.R.dn[p]; b.pn = 0; } b.pn++; if (p === h.mi) pigTick(h, b.pn, P); if (b.pn >= P.c) pigAsk(h, G, p, 'd', k); } } if (t >= b.at + A.d) { b.act = 0; if (b.nx) { const n = b.nx; b.nx = 0; pigAct(h, G, p, n, t); } }
  }
  const pigNear = (b, P) => Math.hypot(b.x - P.x, b.z - P.z) < P.r + 0.15;
  function pigFly(b, dx, dz, dt) { const k = 1 - Math.exp(-dt * 4); b.fx = (b.fx || 0) + (dx * 7 - (b.fx || 0)) * k; b.fz = (b.fz || 0) + (dz * 7 - (b.fz || 0)) * k; b.x = clamp(b.x + b.fx * dt, -PIG.X, PIG.X); b.z = clamp(b.z + b.fz * dt, -PIG.Z, PIG.Z); if (Math.hypot(b.fx, b.fz) > 0.4) b.a = pigWrap(b.a + pigWrap(Math.atan2(b.fx, b.fz) - b.a) * k); }
  const pigDrive = (h, G, p) => { const id = G.ids[p]; if (id === me.id) return true; if (role !== 'host') return false; if (isBot(id)) return true; const b = h.b[p]; return !awLive(id) && performance.now() - (b ? b.rx : -1e9) > PIG.OFF; };
  const pigArr = (h, p, b, t) => [pigR2(t), +b.x.toFixed(2), +b.z.toFixed(2), +b.a.toFixed(3), b.v > 0.2 ? 1 : 0, b.act, b.at, h.R.eg[p] ? 1 : 0, h.R.own[p]];
  function pigNet(h, G, p, m, t) { // 别人的位置：先存着，照他送出来的时间慢一点点播
    if (!Array.isArray(m) || m.length < 9 || m.some(v => typeof v !== 'number' || !isFinite(v))) return; let b = h.b[p]; if (!b) b = h.b[p] = pigBody({ x: m[1], z: m[2], a: m[3] }); if (m[8] !== h.R.own[p] || !!m[7] !== !!h.R.eg[p]) { b.rx = performance.now(); return; } const l = b.buf[b.buf.length - 1]; if (l && m[0] <= l[0]) { if (l[0] - m[0] > 3) b.buf.length = 0; else return; } b.rx = performance.now(); b.buf.push(m); if (b.buf.length > 14) b.buf.shift(); const d = clamp(t - m[0], -1, 1.2) + 0.13; if (b.lg == null || d > b.lg) b.lg = d; else b.lg += (d - b.lg) * 0.03;
  }
  function pigGlide(b, t, dt) { // 播：两包中间照时间补，慢多少（lag）慢慢改，看不出来
    const g = clamp(b.lg == null ? 0.25 : b.lg, 0.16, 1.3); if (b.p1) b.lag = g; else b.lag += clamp(g - b.lag, -0.08 * dt, 0.3 * dt); b.p1 = 0; const L = b.buf, T = t - b.lag; if (!L.length) { b.v = 0; if (b.act && t > b.at + PIG_A[b.act].d) b.act = 0; return; }
    while (L.length > 2 && L[1][0] <= T) L.shift(); const p = L[0], q = L[1]; let x = p[1], z = p[2], a = p[3], v = 0;
    if (q && T > p[0]) { const u = clamp((T - p[0]) / (q[0] - p[0]), 0, 1), far = Math.hypot(q[1] - x, q[2] - z) > 3.5; if (far) { x = q[1]; z = q[2]; a = q[3]; } else { x += (q[1] - x) * u; z += (q[2] - z) * u; a = pigWrap(a + pigWrap(q[3] - a) * u); } v = q[4]; const e = T - q[0]; if (e > 0 && q[4] && L.length < 3) { const w = Math.min(0.3, e); const sp = clamp(Math.hypot(q[1] - p[1], q[2] - p[2]) / Math.max(0.05, q[0] - p[0]), 0, 2.6); x += Math.sin(a) * sp * w; z += Math.cos(a) * sp * w; if (e > 0.35) v = 0; } }
    b.x = x; b.z = z; b.a = a; b.v = v ? PIG.SP : 0; let s = null; for (const c of L) if (c[5] && c[6] <= T && (!s || c[6] >= s[6])) s = c; if (s && PIG_A[s[5]] && T < s[6] + PIG_A[s[5]].d) { b.act = s[5]; b.at = s[6] + b.lag; } else b.act = 0;
  }

  // ───── 电脑假鸽：自己走去做任务、跟着拍翅膀、怀疑别人 ─────
  function pigRoute(b, x, z) { if (pigWalk(b.x, b.z, 0, x, z, 0, 0.08) || Math.hypot(b.x - x, b.z - z) < 0.5) return [[x, z]]; let best = null, bd = 1e9; for (const o of PIG_O) for (let i = 0; i < 10; i++) { const a = i * 0.628, r = o[2] + 0.75, X = o[0] + Math.sin(a) * r, Z = o[1] + Math.cos(a) * r, d = Math.hypot(X - b.x, Z - b.z) + Math.hypot(X - x, Z - z); if (d < bd && pigOk(X, Z, 0.1) && pigWalk(b.x, b.z, 0, X, Z, 0, 0.05) && pigWalk(X, Z, 0, x, z, 0, 0.05)) { bd = d; best = [[X, Z], [x, z]]; } } return best || [[x, z]]; }
  const pigRP = P => { for (let i = 0; i < 20; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * P.r * 0.85, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (pigOk(x, z, 0.1)) return [x, z]; } return [P.x, P.z]; };
  const PIG_SK = [{ look: 0.45, th: 1.5, fl: 0.84, gap: 20 }, { look: 0.7, th: 1.2, fl: 0.93, gap: 13 }, { look: 0.95, th: 1, fl: 0.98, gap: 8 }];
  function pigBot(h, G, p, dt, t) {
    const b = h.b[p], A = b.ai || (b.ai = { q: [], sus: {}, hu: t + 9 + Math.random() * 10, dn: {} }), bot = isBot(G.ids[p]), K = PIG_SK[G.diff] || PIG_SK[1], R = h.R, rnd = Math.random;
    if (R.eg[p]) { // 老鹰：飞去鸽子多的地方，俯冲、丢面包
      A.q = []; if (!A.ey || Math.hypot(A.ey[0] - b.x, A.ey[1] - b.z) < 0.8) { const P = PIG_P[Math.floor(rnd() * 6)]; A.ey = [P.x + rnd() * 2 - 1, P.z + rnd() * 2 - 1]; if (bot && t > R.ec[p] && rnd() < 0.75) pigAsk(h, G, p, rnd() < 0.65 ? 's' : 'r', b.x, b.z); } const d = Math.hypot(A.ey[0] - b.x, A.ey[1] - b.z) || 1; pigFly(b, (A.ey[0] - b.x) / d * 0.7, (A.ey[1] - b.z) / d * 0.7, dt); return;
    }
    for (const f of h.fe) { if (f.te > t) break; if (t - f.te > 1.8 || f.k === 'x' || A.dn[f.h]) continue; if (f.R && Math.hypot(b.x - f.x, b.z - f.z) > f.R) { A.dn[f.h] = 1; continue; } if (f.k === 'r') { A.dn[f.h] = 1; if (rnd() < 0.7) A.q = [...pigRoute(b, clamp(f.x + rnd() * 2 - 1, -9, 9), clamp(f.z + rnd() * 2 - 1, -7, 7)).map(q => ['go', ...q]), ['act', 1], ['act', 1], ['act', 1]]; continue; } A.dn[f.h] = 1; if (!bot || rnd() < K.fl) A.q.unshift(['til', t + 0.12 + rnd() * 0.95], ['act', 3]); }
    for (const k in A.sus) { A.sus[k] *= 1 - 0.05 * dt; if (A.sus[k] < 0.1) delete A.sus[k]; }
    if (bot && t > A.hu && t > PIG.FIRST && t > R.cd[p] && R.ex[p] < t && t < G.T - 1 && !(A.q[0] && (A.q[0][0] === 'hunt' || A.q[0][0] === 'til'))) { let k = -1, s = K.th; for (const i in A.sus) if (A.sus[i] > s && R.own[p] !== +i && h.P[i] && !h.P[i].hid) { const d = Math.hypot(h.P[i].x - b.x, h.P[i].z - b.z); if (d < 9) { s = A.sus[i]; k = +i; } } if (k >= 0) { A.hu = t + K.gap * (0.7 + rnd()); const gd = Math.hypot(h.P[k].x - b.x, h.P[k].z - b.z); if (t > R.gc[p] && gd > 1.8 && gd < PIG.FAR - 0.5 && rnd() < 0.55) { A.q = [['gun', k, t + 6.5, t + 0.9]]; pigAsk(h, G, p, 'a'); } else A.q = [['hunt', k, t + 7]]; } }
    if (!A.q.length) { // 接下来做什么
      const P = PIG_P[pigTask(G, p, R.dn[p])], mix = () => { const r = rnd(); return r < 0.5 ? 1 : r < 0.68 ? 4 : r < 0.82 ? 2 : 3; }, go = (x, z) => A.q.push(...pigRoute(b, x, z).map(q => ['go', ...q]));
      if (!bot || t < 0 || rnd() < 0.3) { let x = 0, z = 0; for (let i = 0; i < 20; i++) { const a = rnd() * 6.283, r = 1.5 + rnd() * 4; x = b.x + Math.sin(a) * r; z = b.z + Math.cos(a) * r; if (pigOk(x, z, 0.1)) break; x = b.x; z = b.z; } if (Math.hypot(x - b.x, z - b.z) > 0.5) go(x, z); for (let i = Math.floor(rnd() * 3); i >= 0; i--) A.q.push(['act', mix()]); A.q.push(['til', 0, 0.2 + rnd() * 1.2]); }
      else { if (!pigNear(b, P)) go(...pigRP(P)); if (rnd() < 0.5) A.q.push(['til', 0, rnd() * 1.4]); if (rnd() < 0.4) A.q.push(['act', mix()]); for (let i = 0; i < P.c; i++) { A.q.push(['act', P.a]); if (rnd() < 0.3) A.q.push(['til', 0, rnd() * 0.5]); } A.q.push(['til', 0, 0.3 + rnd() * 2]); if (rnd() < 0.6) A.q.push(['act', mix()]); }
    }
    const s = A.q[0], run = pigRun(h, t) ? PIG.RUN : 0; let w = null; if (b.act) { pigMove(b, null, dt, t); return; }
    if (s[0] === 'go') { const d = Math.hypot(s[1] - b.x, s[2] - b.z); if (d < 0.16 || (A.st = (A.st || 0) + dt) > 9) { A.q.shift(); A.st = 0; } else w = Math.atan2(s[1] - b.x, s[2] - b.z); }
    else if (s[0] === 'til') { if (!s[1]) s[1] = t + s[2]; if (t >= s[1]) A.q.shift(); } else if (s[0] === 'act') { if (!b.v) { A.q.shift(); pigAct(h, G, p, s[1], t); } }
    else if (s[0] === 'hunt') { const q = h.P[s[1]]; if (!q || q.hid || t > s[2]) A.q.shift(); else { const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < 1.3) { A.q = [['til', t + 0.8]]; delete A.sus[s[1]]; pigAct(h, G, p, 5, t); pigAsk(h, G, p, 'g', s[1]); } else { const r = pigRoute(b, q.x, q.z)[0]; w = Math.atan2(r[0] - b.x, r[1] - b.z); } } }
    else if (s[0] === 'gun') { // 掏出玉米枪：先射刚才怀疑的，再射露馅的
      if (!(R.gn[p] > t) || t > s[2]) { if (t > s[3]) A.q.shift(); } else if (t > R.cd[p] + 0.35 + (A.gj || 0)) { let k = -1, bd = PIG.FAR; for (let i = 0; i < G.ids.length; i++) { const q = i !== p && R.own[i] >= 0 && R.ex[i] > t ? h.P[R.own[i]] : null; if (q && !q.hid) { const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < bd) { bd = d; k = q.i; } } } if (k < 0 && s[1] >= 0) { const q = h.P[s[1]]; if (q && !q.hid && Math.hypot(q.x - b.x, q.z - b.z) < PIG.FAR) k = s[1]; s[1] = -1; } A.gj = rnd() * 0.6; if (k >= 0) { const q = h.P[k]; b.a = Math.atan2(q.x - b.x, q.z - b.z); delete A.sus[k]; pigAsk(h, G, p, 'g', k); } else if (rnd() < 0.3) A.q.shift(); } }
    pigMove(b, w, dt, t, run);
  }
  function pigClue(h, G, e) { // 电脑看到的线索（跟真人看到的一样多：哪里出事、谁在旁边、谁露馅）
    if (role !== 'host') return; const [t, k, p, a] = e, K = PIG_SK[G.diff] || PIG_SK[1]; for (let i = 0; i < G.ids.length; i++) { const b = h.b[i], A = b && b.ai; if (i === p || !A || !isBot(G.ids[i])) continue; if (k === 'd') { const P = PIG_P[a]; if (Math.random() > K.look) continue; for (const q of h.P) if (!q.hid && Math.hypot(q.x - P.x, q.z - P.z) < P.r + 0.4) A.sus[q.i] = (A.sus[q.i] || 0) + 0.3 + Math.random() * 0.35 + (q.act === P.a || t - (q.la || -9) < 1.2 && q.lk === P.a ? 0.5 : 0); } else if ((k === 'm' || k === 'w' || k === 'a') && h.R.own[p] >= 0) { if (Math.random() < K.look) { A.sus[h.R.own[p]] = 3; A.hu = Math.min(A.hu, t + 0.5 + Math.random()); } } else if (k === 'k' && a !== i) delete A.sus[e[4]]; }
  }

  // ───── 每一格 ─────
  function pigStep(h, G, dt, t) {
    for (let p = 0; p < G.ids.length; p++) {
      let b = h.b[p]; if (!b) { const o = h.R.own[p]; b = h.b[p] = pigBody(o >= 0 ? pigNpcAt(h, o, Math.min(t, -0.5), {}) : null); }
      if (!pigDrive(h, G, p)) { if (b.dr) { b.dr = 0; b.ai = null; } pigGlide(b, t, dt); continue; } if (!b.dr) { b.dr = 1; b.buf.length = 0; b.lg = null; if (b.act) b.act = 0; }
      if (t >= G.T) { pigMove(b, null, dt, t); pigActs(h, G, p, t); if (!b.act && !h.R.eg[p]) pigAct(h, G, p, 3, t); continue; }
      if (G.ids[p] === me.id) { pigMine(h, G, b, dt, t); if (!h.R.eg[p]) pigActs(h, G, p, t); } else { pigBot(h, G, p, dt, t); if (!h.R.eg[p]) pigActs(h, G, p, t); }
      pigMiss(h, G, p, b, t);
    }
  }
  function pigMiss(h, G, p, b, t) { // 钟响、老鹰来：1.9 秒内没有拍翅膀 = 露馅。锁屏、刚出生、已经露馅的不算
    for (const f of h.fe) { if (f.te > t) break; if (t - f.te > PIG.WIN + 1.5 || f.k === 'r' || f.k === 'x' || f.src === -2) continue; const M = b.ms || (b.ms = {}); if (M[f.h]) continue; if (!M['i' + f.h]) { M['i' + f.h] = t - f.te < 0.6 && !h.R.eg[p] && f.src !== p && f.te - h.R.bn[p] > 1 && (!f.R || Math.hypot(b.x - f.x, b.z - f.z) <= f.R) ? 1 : 2; } if (M['i' + f.h] === 2) continue; if ((b.fl || -99) >= f.te - 0.45) { M[f.h] = 1; if (p === h.mi) pigGood(h); continue; } if (t > f.te + PIG.WIN) { M[f.h] = 1; if (!h.R.eg[p] && h.R.ex[p] < t && f.te > h.wk) pigAsk(h, G, p, 'm', f.src); } }
  }
  function pigMine(h, G, b, dt, t) { // 我：摇杆照镜头的方向
    const K = h.keys, j = h.joy; let x = (K.d ? 1 : 0) - (K.a ? 1 : 0), y = (K.s ? 1 : 0) - (K.w ? 1 : 0); if (j && Math.hypot(j.x, j.y) > 0.2) { x = j.x; y = j.y; } const m = Math.hypot(x, y), s = Math.sin(h.yaw), c = Math.cos(h.yaw), dx = -s * y - c * x, dz = -c * y + s * x; // 往前 = (s, c)，画面右边 = (-c, s)
    if (h.R.eg[h.mi]) { const k = m > 1 ? 1 / m : 1; pigFly(b, dx * k, dz * k, dt); return; } if (h.hold && !b.act && t > 0) pigAct(h, G, h.mi, h.hold, t); pigMove(b, m > 0.2 ? Math.atan2(dx, dz) : null, dt, t, pigRun(h, t) ? PIG.RUN : 0); pigAim(h, G, b, t);
  }
  function pigAim(h, G, b, t) { // 我面前最近的那只
    const gun = h.R.gn[h.mi] > t, far = gun ? PIG.FAR : PIG.SEE, A = gun ? h.yaw : b.a; let k = -1, s = 9; /* 拿着枪：照镜头看的方向瞄准，远的也可以 */ if (!h.R.eg[h.mi] && t < G.T) for (const q of h.P) { if (q.hid || q.pi === h.mi) continue; const dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz); if (d > far) continue; const off = Math.abs(pigWrap(Math.atan2(dx, dz) - A)); if (gun && off > 0.6 && d > 1) continue; const v = gun ? d * 0.16 + off * 4 : d + off * 0.45 - (q.i === h.aim ? 0.25 : 0); if (v < s) { s = v; k = q.i; } } h.aim = k;
  }
  function pigGrab() { const h = pig, G = pigG(); if (!h || !G || h.mi < 0) return; const t = pigT(G), R = h.R, p = h.mi; if (t >= G.T) return; if (R.eg[p]) return pigSky('s'); if (t < PIG.FIRST) return pigSay(t < 0 ? '还没开始' : `先学一下，${Math.ceil(PIG.FIRST - t)} 秒后才可以抓`); const gun = R.gn[p] > t; if (t < R.cd[p]) return gun ? 0 : pigSay(R.ex[p] > t ? '你露馅了，先跑！' : '等一下再抓'); if (h.aim < 0) return pigSay(gun ? '转过去对准一只再射' : '走近一只鸽子再抓'); if (t - (h.gt || -9) < 0.7) return; h.gt = t; const b = h.b[p], q = h.P[h.aim]; b.act = 0; b.a = Math.atan2(q.x - b.x, q.z - b.z); if (!gun) { pigAct(h, G, p, 5, t); pigSnd('grab', b.x, b.z); } fx.vib(30); pigAsk(h, G, p, 'g', h.aim); }
  function pigGun() { const h = pig, G = pigG(); if (!h || !G || h.mi < 0) return; const t = pigT(G), R = h.R, p = h.mi; if (R.eg[p] || t >= G.T || R.gn[p] > t) return; if (t < PIG.FIRST) return pigSay('还没开始打'); if (t < R.gc[p]) return pigSay(`玉米枪还在装玉米，${Math.ceil(R.gc[p] - t)} 秒`); if (t - (h.ga || -9) < 0.7) return; h.ga = t; pigAsk(h, G, p, 'a'); fx.vib(40); }
  function pigSky(k) { const h = pig, G = pigG(); if (!h || !G || h.mi < 0 || !h.R.eg[h.mi]) return; const t = pigT(G), b = h.b[h.mi]; if (t < h.R.ec[h.mi] || t - (h.gt || -9) < 0.5) return; h.gt = t; pigAsk(h, G, h.mi, k, b.x, b.z); fx.vib(25); }
  function pigDoAct(k) { const h = pig, G = pigG(); if (!h || !G || h.mi < 0) return; const t = pigT(G); if (h.R.eg[h.mi]) { if (k === 1) pigSky('r'); return; } pigAct(h, G, h.mi, k, t); }
  function pigPoses(h, G, t, dt) { // 全部鸽子这一格的样子（真的假的走同一条路）
    const P = h.P, o = h.o1 || (h.o1 = {}); for (let i = 0; i < PIG.N; i++) { const q = P[i], pi = h.by[i]; let s, b; q.pi = pi; if (pi >= 0) { b = h.b[pi]; if (!b || h.R.eg[pi]) { q.hid = 1; continue; } o.x = b.x; o.z = b.z; o.a = b.a; o.mv = b.v > 0.2 ? 1 : 0; o.up = 0; o.act = b.act && t < b.at + PIG_A[b.act].d ? b.act : 0; o.ap = o.act ? clamp((t - b.at) / PIG_A[b.act].d, 0, 1) : 0; s = o; } else s = pigNpcAt(h, i, t, o); if (!s) { q.hid = 1; continue; }
      const x = s.x, z = s.z, d = Math.hypot(x - q.x, z - q.z); if (q.hid || d > 1.2) { q.px = q.pz = 0; } else q.ph += d * 8.5; q.hid = 0; q.x = x; q.z = z; q.a = s.a; q.mv = s.mv; if (q.act && !s.act) { q.la = t; q.lk = q.act; } if (s.act && s.act !== q.act) q.nw = s.act; q.act = s.act; q.ap = s.ap; q.up = s.up || 0; }
    const mi = h.mi >= 0 && !h.R.eg[h.mi] ? h.R.own[h.mi] : -1, k = 1 - Math.exp(-dt * 7); for (const q of P) q.ox = q.oz = 0; // 站太近：看起来推开一点点（只是画面）
    for (let i = 0; i < P.length; i++) { const a = P[i]; if (a.hid) continue; for (let j = i + 1; j < P.length; j++) { const b = P[j]; if (b.hid) continue; let dx = b.x - a.x, dz = b.z - a.z; if (dx > 0.5 || dx < -0.5 || dz > 0.5 || dz < -0.5) continue; const d = Math.hypot(dx, dz); if (d >= 0.5) continue; if (d < 0.02) { dx = 0.02; dz = 0; } const f = (0.5 - d) / Math.max(d, 0.02) * 0.5, u = i === mi ? 0 : j === mi ? 2 : 1, v = j === mi ? 0 : i === mi ? 2 : 1; a.ox -= dx * f * u; a.oz -= dz * f * u; b.ox += dx * f * v; b.oz += dz * f * v; } }
    for (const q of P) { q.px += (clamp(q.ox, -0.4, 0.4) - q.px) * k; q.pz += (clamp(q.oz, -0.4, 0.4) - q.pz) * k; }
  }
  function pigFrame() {
    const h = pig, G = pigG(); if (!h || !G) return; const now = performance.now(), raw = Math.min(0.5, (now - h.last) / 1000), dt = Math.min(0.12, raw), t = pigT(G); if (now - h.last > 1200) h.wk = t; h.last = now; h.t = t; if (h.mk3) pig3Step(h);
    if (G.ph === 'play') { const n = Math.max(1, Math.ceil(dt / 0.034)); for (let i = 0; i < n; i++) pigStep(h, G, dt / n, t - dt + dt * (i + 1) / n); } pigPoses(h, G, t, dt);
    if (!h.solo && G.ph === 'play') {
      if (h.mi >= 0 && now - h.sm > 95) { h.sm = now; bcast({ t: 'pigm', id: me.id, b: pigArr(h, h.mi, h.b[h.mi], t) }); }
      if (role === 'host' && now - h.sb > 110) { h.sb = now; const L = []; for (let p = 0; p < G.ids.length; p++) if (p !== h.mi && h.b[p] && h.b[p].dr) L.push([p, ...pigArr(h, p, h.b[p], t)]); if (L.length) bcast({ t: 'pigb', id: 'b', b: L }); }
      for (const q of h.pend) if (now - q.at > 700) { q.at = now; if (++q.n > 6) q.no = 1; else bcast({ t: 'pigq', id: me.id, r: q.r, k: q.k, a: q.a, b: q.b }); } h.pend = h.pend.filter(q => !q.no);
    }
    if (role !== 'host') h.hs = 0; rel.put('pigeon:' + h.key, () => ({ l: h.log, b: h.b.map(b => b && [pigR2(b.x), pigR2(b.z), pigR2(b.a)]), y: +h.yaw.toFixed(2) })); pigHear(h, G, t);
    if (h.noDraw) return; pigDraw(G, dt, raw, t); if (now - h.hud > 80) { h.hud = now; pigHud(G, t); }
  }
  function pigCover() { const h = pig, G = pigG(); if (!G) return 0; return G.ph === 'over' ? ((h.ov = (h.ov || 0) + 1) > 3 && h.r3 ? -1 : 60) : 10; }

  // ───── 发生的事：声音、字、特效 ─────
  const pigSay = (s, c, ms) => { const h = pig; if (!h) return; h.say = { s, c: c || '', t: performance.now() + (ms || 2200) }; h.hud = 0; }, pigBig = (s, d, c, ms) => { const h = pig; if (!h) return; h.big = { s, d, c: c || '', t: performance.now() + (ms || 2400) }; h.hud = 0; };
  function pigTick(h, n, P) { sfx.eat(n * 2); fx.vib(15); if (n >= P.c) h.tkd = performance.now(); }
  function pigGood(h) { h.good = performance.now(); }
  function pigLive(h, G, e) {
    const [t, k, p, a, b] = e, gun = h.R.gs && h.R.gs[p] === t, mi = h.mi, nm = i => `<b>${esc(pigNm(G, i))}</b>`, at = i => { const q = h.P[h.R.own[i]]; return q && !q.hid ? q : h.b[i] || { x: 0, z: 0 }; }, x2 = pigX(G, t) > 1 ? '×2' : ''; pigClue(h, G, e);
    if (k === 'd') { const P = PIG_P[a]; h.pl[a] = performance.now(); pigPop(a); pigSnd(P.k, P.x, P.z, 1); if (p === mi) { pigSay(`任务完成 +${2 * pigX(G, t)} 分，快点走开！`, 'ok'); sfx.ok(); fx.vib([20, 30, 20]); } else if (!h.R.eg[mi]) pigSay(`${P.i} ${P.s}`, 'news', 3000); else pigFeed(`${P.i} ${P.s}`); }
    else if (k === 'a') { pigSnd('rack', at(p).x, at(p).z, 1); pigFeed(`🌽 ${nm(p)} 掏枪`); if (p === mi) pigBig('玉米枪！', `${PIG.AMMO} 发，${PIG.GUN} 秒。转镜头对准再射，大家都看到你了`, 'hot', 1900); else pigSay(`🌽 ${esc(pigNm(G, p))} 掏出玉米枪，快跑！`, 'hot', 2600); }
    else if (k === 'k') { const q = h.P[b] || at(a), vb = h.b[a]; if (gun) pigShoot(h, at(p), q); if (vb) { vb.buf.length = 0; vb.fx = vb.fz = 0; vb.act = 0; vb.ai = null; vb.x = q.x; vb.z = q.z; } pigFx('pop', q.x, q.z, p === mi || a === mi); pigSnd('pop', q.x, q.z, 1); pigFeed(`${gun ? '🌽' : '💥'} ${nm(p)} ${gun ? '射中' : '抓到'} ${nm(a)}`); if (a === mi) { pigBig('被抓到了！', `${esc(pigNm(G, p))} ${gun ? '一枪射中你' : '认出你'}。你变成老鹰 ${PIG.EAGLE} 秒，去吓他们！`, 'bad', 2800); sfx.die(); fx.vib([80, 40, 140]); h.hold = 0; } else if (p === mi) { pigBig(`抓到 ${esc(pigNm(G, a))}！`, `+${3 * pigX(G, t)} 分 ${x2}`, 'ok'); sfx.win(); fx.vib(90); } else pigSay(`${gun ? '🌽' : '💥'} ${esc(pigNm(G, p))} ${gun ? '射中' : '抓到'} ${esc(pigNm(G, a))}！`, 'news'); }
    else if (k === 'w') { const q = h.P[a]; if (q && gun) pigShoot(h, at(p), q); if (q) pigFx('slap', q.x, q.z, p === mi); pigSnd('wrong', at(p).x, at(p).z, 1); pigFeed(`🙈 ${nm(p)} 冤枉真鸽子`); if (p === mi) { pigBig('那是真鸽子！', '−2 分。你的名字亮 5 秒，快跑！', 'bad'); sfx.err(); fx.vib([60, 30, 60]); } else pigSay(`👀 ${esc(pigNm(G, p))} 抓错了，露馅 5 秒！`, 'hot', 2800); }
    else if (k === 'm') { pigFx('drop', at(p).x, at(p).z); if (p === mi) { pigBig('没拍翅膀！', '掉毛露馅 3 秒', 'bad', 1900); sfx.err(); fx.vib([60, 30, 60]); } else { pigSay(`🪶 ${esc(pigNm(G, p))} 没拍翅膀，露馅了！`, 'hot', 2400); if (a === mi) sfx.ok(); } }
    else if (k === 's') pigSnd('eagle', a, b, 1);
    else if (k === 'r') pigSnd('throw', a, b);
    else if (k === 'o') { const d = h.b[p]; if (d) { d.buf.length = 0; d.p1 = 1; } if (p === mi) { pigBig('你变回鸽子了', '看清楚，头上有箭头的是你', 'ok'); sfx.pop(); h.cj = 1; } }
  }
  const pigShoot = (h, a, b) => { (h.sh = (h.sh || []).filter(q => performance.now() - q[0] < 400)).push([performance.now(), a.x, a.z, b.x, b.z]); pigSnd('shot', a.x, a.z, 1); };
  const pigFeed = s => { const h = pig; h.feed.unshift({ s, t: performance.now() }); h.feed.length = Math.min(3, h.feed.length); };
  function pigHear(h, G, t) { // 钟、倒数、附近鸽子的声音
    for (const f of h.fe) { if (f.te > t) break; if (f.sn || t - f.te > 0.5) continue; f.sn = 1; if (f.k === 'b') pigSnd('bell', 0, 0, 1); else if (f.k === 's') pigSnd('flock', f.x, f.z, 1); else if (f.k === 'z') { pigSnd('flock', h.mi >= 0 && h.b[h.mi] ? h.b[h.mi].x : 0, 0, 1); pigSay('🕊️ 大乱！趁现在跑进鸽群', 'ok', 2400); } else if (f.k === 'r' && f.src === -3) { const u = PIG_P[pigIn(f.x, f.z, 1.6)]; pigSnd('throw', f.x, f.z); pigSay(`🍞 有人在${u ? u.n : '广场'}旁边丢面包，真鸽子会过去`, 'news', 2600); } } const s = Math.ceil(G.T - t); if (G.ph === 'play' && s !== h.ls) { h.ls = s; if (s <= 5 && s > 0) sfx.tick(); if (s === PIG.RUSH) { pigBig('最后 35 秒', '分数两倍，真鸽子飞走了一些！', 'ok'); sfx.go(); } if (s === 0) { sfx.big(); pigBig('时间到！', '真相大白，假鸽都在这里', 'ok', 3400); } if (t < 0 && t > -3.2) sfx.tick(); if (s === Math.ceil(G.T) && t >= 0) sfx.go(); }
    const b = h.mi >= 0 ? h.b[h.mi] : null, now = performance.now(); for (const q of h.P) if (q.nw) { const k = q.nw; q.nw = 0; if (q.hid || !b) continue; const d = Math.hypot(q.x - b.x, q.z - b.z); if (q.pi === h.mi ? 0 : d > 5 || now - (h.an || 0) < 240) continue; if (q.pi !== h.mi) h.an = now; if (k < 5) pigSnd(['', 'peck', 'coo', 'flap', 'tilt'][k], q.x, q.z); }
  }

  // ───── 画面上的字和按钮 ─────
  function pigHud(G, t) {
    const cv = $('#pigCv'); if (!cv) return; const h = pig, now = performance.now(), R = h.R, p = h.mi, on1 = p >= 0, eg = on1 && R.eg[p] > 0, play = G.ph === 'play', E = h.el || (h.el = {}), el = q => (E[q] && E[q].isConnected ? E[q] : (E[q] = $(q))), txt = (q, s) => { const e = el(q); if (e && e._s !== s) { e._s = s; e.textContent = s; } }, htm = (q, s) => { const e = el(q); if (e && e._s !== s) { e._s = s; e.innerHTML = s; } }, cls = (q, c, v) => { const e = typeof q === 'string' ? el(q) : q; if (e && e.classList.contains(c) !== !!v) e.classList.toggle(c, !!v); };
    const left = Math.max(0, Math.ceil(t < 0 ? G.T : G.T - t)); txt('#pigTime', `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`); cls('#pigMid', 'hot', t >= G.T - PIG.RUSH && play); txt('#pigX2', t >= G.T - PIG.RUSH ? '分数两倍' : t < 0 ? '准备' : `${G.ids.length} 只假鸽`); cls(cv, 'eg', eg); cls(cv, 'pre', t < 0); cls(cv, 'rev', t >= G.T);
    if (on1) { txt('#pigPts', String(R.sc[p])); const rk = 1 + R.sc.filter(v => v > R.sc[p]).length; txt('#pigRk', `第 ${rk} 名`); }
    const top = G.ids.map((_, i) => i).sort((a, b) => R.sc[b] - R.sc[a] || a - b).slice(0, 3); htm('#pigTop', top.map(i => `<div class="${i === p ? 'me' : ''}"><span>${esc(pigNm(G, i))}</span><b>${R.sc[i]}</b></div>`).join(''));
    let task = '', P = null, near = false; if (on1 && play && t < G.T) { if (eg) task = `<i>🦅</i><p><b>你是老鹰</b><span>${Math.max(0, Math.ceil(R.eg[p] - t))} 秒后变成影子下面那只鸽子</span></p>`; else { P = PIG_P[pigTask(G, p, R.dn[p])]; const b = h.b[p]; near = pigNear(b, P); const n = b.pz === R.dn[p] ? b.pn : 0; task = `<i>${P.i}</i><p><b>${near ? '' : '去'}${P.n}${{ 1: '啄', 2: '咕咕叫', 3: '拍翅膀', 4: '歪头' }[P.a]} ${P.c} 下</b><span class="dots">${Array.from({ length: P.c }, (_, i) => `<u class="${i < n ? 'on' : ''}"></u>`).join('')}</span></p>`; } } htm('#pigTask', task); cls('#pigTask', 'on', !!task); cls('#pigTask', 'near', near);
    const S1 = h.say && h.say.t > now ? h.say : null; htm('#pigSay', S1 ? `<div class="${S1.c}">${S1.s}</div>` : ''); const B = h.big && h.big.t > now ? h.big : null; let bg = B ? `<div class="${B.c}"><h4>${B.s}</h4><p>${B.d || ''}</p></div>` : ''; if (t < 0 && play) { const P0 = on1 && PIG_P[pigTask(G, p, 0)]; bg = on1 ? `<div class="pre"><h4>${Math.ceil(-t) <= 3 ? Math.ceil(-t) : '你是假的鸽子'}</h4><ul><li><i>▼</i><span>头上有箭头的是<b>你</b>。走慢慢、低头啄，不要像人</span></li><li><i>${P0.i}</i><span>跟着黄色箭头去<b>${P0.n}</b>做任务，拿分</span></li><li><i>抓</i><span>看出谁是假的就走近<b>抓</b>，抓错你会露馅</span></li><li><i>拍</i><span>钟响、老鹰来，马上按<b>拍</b></span></li></ul></div>` : ''; } htm('#pigBig', bg); cls('#pigBig', 'on', !!bg);
    let sc = null; if (on1 && play && !eg && t < G.T) for (const f of h.fe) { if (f.te > t + 1) break; if (f.k !== 'b' && f.k !== 's') continue; const b = h.b[p]; if (f.src === -2 || t > f.te + PIG.WIN || (f.k === 'b' && t < f.te) || (f.R && Math.hypot(b.x - f.x, b.z - f.z) > f.R) || (b.fl || -99) >= f.te - 0.45) continue; sc = f; } htm('#pigAl', sc ? `<b>${sc.k === 'b' ? '🔔 钟响了' : '🦅 老鹰来了'}，快拍翅膀！</b>` : ''); cls('#pigAl', 'on', !!sc); const br = el('#pigAlB'); if (br) { br.style.transform = `scaleX(${sc ? clamp(1 - Math.max(0, t - sc.te) / PIG.WIN, 0, 1).toFixed(3) : 0})`; cls(br.parentNode, 'on', !!sc); }
    htm('#pigFeed', h.feed.filter(f => now - f.t < 7000).map(f => `<div>${f.s}</div>`).join(''));
    const mb = el('#pigMain'); if (mb && on1) { const gun = !eg && R.gn[p] > t, cd = eg ? clamp((R.ec[p] - t) / 4.5, 0, 1) : t < PIG.FIRST ? 1 : clamp((R.cd[p] - t) / 5, 0, 1), gb = el('#pigGun'); if (gb) { const gc = gun ? 0 : clamp((R.gc[p] - Math.max(t, 0)) / PIG.GCD, 0, 1); gb.style.setProperty('--cd', gc.toFixed(3)); cls(gb, 'dim', gc > 0); cls(gb, 'armed', gun); txt('#pigGS', gun ? `${R.am[p]} 发 ${Math.ceil(R.gn[p] - t)} 秒` : gc ? `${Math.ceil(R.gc[p] - Math.max(t, 0))} 秒` : '玉米枪'); } mb.style.setProperty('--cd', cd.toFixed(3)); cls(mb, 'go', !cd && (eg || h.aim >= 0)); cls(mb, 'dim', !eg && h.aim < 0); txt('#pigMT', eg ? '俯冲' : gun ? '射' : '抓'); txt('#pigMS', eg ? '吓鸽子' : t < PIG.FIRST ? `${Math.ceil(PIG.FIRST - Math.max(0, t))} 秒后` : h.aim >= 0 ? (gun ? '对准了' : '就是它') : gun ? '转去对准' : '走近一只'); const a1 = el('#pigA1'); if (a1) a1.style.setProperty('--cd', eg ? cd.toFixed(3) : 0); txt('#pigA1T', eg ? '🍞' : '啄'); txt('#pigA1S', eg ? '丢面包' : '地上'); for (let k = 1; k < 5; k++) { cls('#pigA' + k, 'need', !eg && near && P.a === k && !sc); cls('#pigA' + k, 'alarm', !!sc && k === 3); } }
  }

  // ───── 样式 ─────
  (() => { const s = document.createElement('style'); s.textContent = `
#pigCv{overflow:hidden;background:#8ecbe6;user-select:none;-webkit-user-select:none;touch-action:none;--ink:#2a1b3d;--cr:#fff6e4;--go:#ffcf5a}
#pigCv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}#pigCv canvas.pig2d{z-index:2;pointer-events:none}#pigCv canvas.pig3d{z-index:1}
.pig-hud{position:absolute;inset:0;z-index:4;pointer-events:none;color:var(--cr);font-variant-numeric:tabular-nums}
.pig-top{position:absolute;left:calc(8px + env(safe-area-inset-left));right:calc(8px + env(safe-area-inset-right));top:calc(8px + env(safe-area-inset-top));display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:6px}
.pig-me,.pig-mid,.pig-rank{background:rgba(42,27,61,.82);border-radius:14px;padding:6px 11px;line-height:1.1;box-shadow:0 3px 0 rgba(20,12,34,.5)}
.pig-me{justify-self:start}.pig-me b{font:900 24px/1 var(--fd);color:var(--go);margin-right:3px}.pig-me small{font-size:12px;font-weight:800}.pig-me span{display:block;margin-top:3px;font-size:12px;font-weight:800;opacity:.9}
.pig-mid{text-align:center;min-width:88px}.pig-mid b{display:block;font:900 26px/1 var(--fd)}.pig-mid span{display:block;margin-top:3px;font-size:12px;font-weight:800;white-space:nowrap}.pig-mid.hot{background:#b72f52}
.pig-rank{justify-self:end;padding:5px 9px;min-width:84px;max-width:118px}.pig-rank div{display:flex;gap:6px;font-size:12px;line-height:1.45;font-weight:700}.pig-rank span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.pig-rank .me{color:var(--go)}
.pig-task{position:absolute;left:50%;top:calc(74px + env(safe-area-inset-top));transform:translateX(-50%);display:none;align-items:center;gap:9px;padding:6px 15px 6px 9px;border-radius:17px;background:var(--cr);color:var(--ink);box-shadow:0 4px 0 rgba(42,27,61,.75);white-space:nowrap}.pig-task.on{display:flex}
.pig-task i{font-style:normal;font-size:27px;line-height:1}.pig-task p{margin:0}.pig-task b{display:block;font:900 17px/1.2 var(--fd)}.pig-task span{font-size:12.5px;font-weight:700}.pig-task .dots{display:flex;gap:5px;margin-top:3px}.pig-task u{width:20px;height:7px;border-radius:4px;background:#dccbb0}.pig-task u.on{background:#2f9a63}.pig-task.near{background:#ffe08a}
.pig-say{position:absolute;left:50%;top:calc(134px + env(safe-area-inset-top));transform:translateX(-50%);width:max-content;max-width:min(340px,92%)}.pig-say div{padding:6px 14px;border-radius:13px;background:rgba(42,27,61,.9);font-size:14.5px;line-height:1.35;font-weight:800;text-align:center;animation:pigIn .2s ease-out both}.pig-say .ok{background:#1f7a50}.pig-say .hot{background:#b3313f}.pig-say .news{background:#31508f}
.pig-big{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);width:min(330px,88%);display:none;text-align:center;text-shadow:0 2px 0 var(--ink),0 0 12px rgba(42,27,61,.95),0 0 3px var(--ink)}.pig-big.on{display:block}.pig-big h4{margin:0;font:900 38px/1.1 var(--fd);color:var(--go);animation:pigPop .25s ease-out both}.pig-big p{margin:7px 0 0;font-size:15.5px;line-height:1.45;font-weight:800}.pig-big .bad h4{color:#ff9d8a}.pig-big .ok h4{color:#a6f0b4}
.pig-big .hot h4{color:#ffe07a}.pig-big .pre{padding:13px 15px;border-radius:20px;background:rgba(42,27,61,.9);text-shadow:none}.pig-big ul{list-style:none;margin:9px 0 0;padding:0;display:grid;gap:7px;text-align:left}.pig-big li{display:flex;gap:10px;align-items:center;font-size:14.5px;line-height:1.35;font-weight:700}.pig-big li i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--go);color:var(--ink);font:900 18px/1 var(--fd)}.pig-big li b{color:var(--go)}.pig-big .pre h4{font-size:30px}
.pig-al{position:absolute;left:50%;top:27%;transform:translateX(-50%);display:none;padding:9px 18px;border-radius:16px;background:#d8402f;box-shadow:0 4px 0 #7c1f1b;font:900 20px/1.2 var(--fd);white-space:nowrap}.pig-al.on{display:block;animation:pigPop .18s ease-out both}.pig-alb{position:absolute;left:50%;top:calc(27% + 50px);width:210px;margin-left:-105px;height:8px;border-radius:5px;background:rgba(42,27,61,.75);overflow:hidden;display:none}.pig-alb.on{display:block}.pig-alb i{display:block;height:100%;background:var(--go);transform-origin:0 50%}
.pig-feed{position:absolute;left:calc(8px + env(safe-area-inset-left));top:calc(188px + env(safe-area-inset-top));display:flex;flex-direction:column;align-items:flex-start;gap:3px;font-size:12px;font-weight:700}.pig-feed div{padding:3px 9px;border-radius:9px;background:rgba(42,27,61,.72);max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pig-look{position:absolute;inset:0;z-index:3;touch-action:none}.pig-jz{position:absolute;left:0;bottom:0;width:46%;height:46%;z-index:4;touch-action:none}
.pig-pad{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;justify-content:space-between;align-items:flex-end;padding:0 calc(10px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none}
.pig-joy{pointer-events:auto;position:relative;width:124px;height:124px;border-radius:50%;background:rgba(42,27,61,.4);box-shadow:inset 0 0 0 3px rgba(255,246,228,.4);touch-action:none}.pig-joy b{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:#fff3d9;box-shadow:0 4px 0 #c7a878;pointer-events:none}
.pig-btns{position:relative;width:196px;height:248px}
.pig-b{pointer-events:auto;position:absolute;width:64px;height:64px;padding:0;border:0;border-radius:50%;background:#3d6ea8;box-shadow:0 4px 0 #234570;color:#fff8ea;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:inherit;line-height:1;overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent}
.pig-b b{font:900 25px/1 var(--fd);position:relative;z-index:1}.pig-b small{font-size:11.5px;font-weight:800;position:relative;z-index:1;white-space:nowrap}.pig-b::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(20,12,34,.62) calc(var(--cd,0)*1turn),transparent 0)}.pig-b.on{transform:translateY(3px);box-shadow:0 1px 0 #234570}
.pig-b.mn{right:0;bottom:156px;width:92px;height:92px;background:#d8502f;box-shadow:0 5px 0 #84291a}.pig-b.mn b{font-size:34px}.pig-b.mn.dim{background:#8d6a72;box-shadow:0 5px 0 #57404a}.pig-b.mn.go{animation:pigGo .5s ease-in-out infinite alternate}
#pigA1{right:72px;bottom:72px}#pigA2{right:0;bottom:72px}#pigA3{right:72px;bottom:0}#pigA4{right:0;bottom:0}.pig-b.gn{right:112px;bottom:160px;background:#4c8a3c;box-shadow:0 4px 0 #2c5524}.pig-b.gn b{font-size:24px}.pig-b.gn.dim{background:#6f7f6a;box-shadow:0 4px 0 #485445}.pig-b.gn.armed{background:#e0a322;box-shadow:0 4px 0 #8a5d0c}
.pig-b.need{background:#e0a322;box-shadow:0 4px 0 #8a5d0c;animation:pigGo .45s ease-in-out infinite alternate}.pig-b.alarm{background:#d8402f;box-shadow:0 4px 0 #7c1f1b;animation:pigGo .2s ease-in-out infinite alternate}
#pigCv.eg :is(#pigA2,#pigA3,#pigA4,#pigGun),#pigCv.rev .pig-pad,#pigCv.done :is(.pig-pad,.pig-jz,.pig-look){display:none}
.pig-joke{margin:8px 0 10px;padding:10px 14px;border-radius:14px;background:#ffcf5a;color:#2a1b3d;text-align:center;line-height:1.4}.pig-joke b{display:block;font:900 18px/1.3 var(--fd)}.pig-joke span{font-size:13.5px;font-weight:700}.pig-fx{display:flex;flex-direction:column;gap:6px;margin-top:10px}.pig-fx>div{display:flex;gap:10px;align-items:center;padding:7px 11px;border-radius:13px;background:rgba(255,255,255,.08);text-align:left}.pig-fx>div>span{font-size:22px}.pig-fx p{margin:0;font-size:13.5px;line-height:1.35}.pig-fx small{display:block;color:var(--gold2);font-weight:800;font-size:12px}
@keyframes pigGo{to{transform:scale(1.07)}}@keyframes pigIn{from{opacity:0;transform:translateY(-6px)}}@keyframes pigPop{from{opacity:0;transform:scale(.7)}}.pig-al.on{animation-name:pigIn2}@keyframes pigIn2{from{opacity:0}}
@media (max-width:350px){.pig-joy{width:108px;height:108px}.pig-btns{width:170px;height:228px}.pig-b{width:58px;height:58px}.pig-b.mn{width:84px;height:84px;bottom:144px}.pig-b.gn{right:102px;bottom:148px}#pigA1{right:66px;bottom:66px}#pigA2{bottom:66px}#pigA3{right:66px}.pig-rank{min-width:74px;max-width:92px}.pig-big h4{font-size:31px}.pig-end .erow b{text-align:right}.pig-end .erow b small{display:block;margin-top:2px}}#pigCv:has(.pig-big.on) .pig-feed{opacity:0}@media (orientation:portrait) and (max-height:620px){.pig-big{top:45%}.pig-big .pre{margin-top:-52px;padding:9px 12px}.pig-big .pre h4{font-size:25px}.pig-big .pre ul{margin-top:6px;gap:4px}.pig-big .pre li{font-size:13px;gap:8px}.pig-big .pre li i{width:27px;height:27px;font-size:15px}}
@media (orientation:landscape) and (max-height:560px){.pig-task{top:calc(8px + env(safe-area-inset-top));left:calc(118px + env(safe-area-inset-left));transform:none;padding:5px 13px 5px 8px}.pig-task b{font-size:15.5px}.pig-say{top:calc(66px + env(safe-area-inset-top))}.pig-big{top:46%}.pig-al{top:29%}.pig-alb{top:calc(29% + 48px)}.pig-feed{top:calc(70px + env(safe-area-inset-top))}.pig-feed div{max-width:170px}.pig-pad{padding-bottom:calc(9px + env(safe-area-inset-bottom))}.pig-joy{width:112px;height:112px}.pig-jz{width:40%;height:64%}.pig-mid{position:absolute;right:calc(104px + env(safe-area-inset-right))}.pig-top{grid-template-columns:1fr 1fr}}
@media (prefers-reduced-motion:reduce){#pigCv *{animation-duration:.01s!important;animation-iteration-count:1!important}}
`; document.head.appendChild(s); })();

  // ───── 开始 / 结束 / 登记 ─────
  function pigStop() { const h = pig; if (!h) return; cancelAnimationFrame(h.raf); window.removeEventListener('keydown', h.kd); window.removeEventListener('keyup', h.ku); window.removeEventListener('pointerup', h.pu); window.removeEventListener('pointercancel', h.pu); if (h.mk3) { h.r3 = h.mk3.r; h.mk3 = null; } if (h.r3) pig3Quit(h); pig = null; }
  function pigSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (pig && pig.key === key) return pig; pigStop();
    const h = (pig = { key, canvas: document.createElement('canvas'), log: [], ap: 0, b: [], pend: [], dt: {}, pl: [], feed: [], keys: {}, joy: null, hold: 0, yaw: Math.PI, pit: 0.42, aim: -1, mi: g.ids.indexOf(me.id), last: performance.now(), hud: 0, sm: 0, sb: 0, wk: -99, t: 0, hs: 0, solo: !g.ids.some(id => !isBot(id) && id !== me.id) && !P().some(p => !isBot(p.id) && p.id !== me.id), P: Array.from({ length: PIG.N }, (_, i) => ({ i, x: 0, z: 0, a: 0, ph: i * 1.7, px: 0, pz: 0, hid: 1, act: 0, ap: 0, mv: 0, pi: -1, v: [0, 0, 0, 0, 0, 0, 0, 0] })) });
    h.canvas.className = 'pig2d'; const old = rel.get('pigeon:' + key); pigRebuild(h, g); if (old && Array.isArray(old.l)) { h.log = old.l; h.log.length && pigRebuild(h, g); (old.b || []).forEach((q, p) => { if (q && g.ids[p]) h.b[p] = pigBody({ x: q[0], z: q[1], a: q[2] }); }); if (old.y != null) h.yaw = old.y; h.wk = pigT(g); } else if (pigT(g) > 2) { h.nb = 1; h.wk = pigT(g); } if (!old && h.mi >= 0) { const q = pigNpcAt(h, h.R.own[h.mi], Math.max(-11, Math.min(-0.5, pigT(g))), {}); if (q) h.yaw = Math.atan2(-q.x, -q.z) || 0; }
    const MV = { w: 1, a: 1, s: 1, d: 1 }, AR = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }, AK = { 1: 1, 2: 2, 3: 3, 4: 4, j: 1, k: 2, l: 3, i: 4 }; h.kd = e => { let k = (e.key || '').toLowerCase(); if (/^(input|textarea)$/i.test((e.target || {}).tagName || '')) return; k = AR[k] || k; if (MV[k]) h.keys[k] = 1; if (e.repeat) return; if (AK[k]) pigDoAct(AK[k]); if (k === 'q' || k === 'f') pigGun(); if (k === ' ' || k === 'e' || k === 'enter') { e.preventDefault(); pigGrab(); } }; h.ku = e => { const k = (e.key || '').toLowerCase(); delete h.keys[AR[k] || k]; };
    h.pu = e => { if (pig !== h) return; if (h.jp === e.pointerId) { h.jp = null; h.joy = null; const j = $('#pigJoy'), k = $('#pigKnob'); if (k) k.style.transform = ''; if (j) j.style.transform = ''; } if (h.lp === e.pointerId) h.lp = null; if (h.hp === e.pointerId) { h.hp = null; h.hold = 0; } };
    window.addEventListener('keydown', h.kd); window.addEventListener('keyup', h.ku); window.addEventListener('pointerup', h.pu); window.addEventListener('pointercancel', h.pu);
    const loop = () => { if (pig !== h) return; const n = performance.now(), cov = pigCover(); if (cov < 0 || n - (h.tk || 0) < cov) { h.raf = requestAnimationFrame(loop); return; } h.tk = n; try { pigFrame(); } catch (e) { if (!h.err) console.error(e); h.err = 1; } if (pig === h) h.raf = requestAnimationFrame(loop); }; h.raf = requestAnimationFrame(loop); if (!h.solo) pigWant(h);
    if (!window.__pigNo3d) cmLoad3().then(ok => { if (pig === h) { if (ok) pig3Init(); else h.no3d = 1; } }); else h.no3d = 1; return h;
  }
  GAMES.pigeon = {
    icon: '🕊️', name: '谁是假鸽', sub: '混在一群真鸽子里学它们走路，不要被认出来', tags: ['动作', '派对'], color: '#3f78b5', min: 1, max: 8, chips: false, full: true, fresh: 3, born: '2027-01-02',
    how: `<p>广场上有四十只鸽子，<b>你们几个是假的</b>。学真鸽子走路、啄地，不要被认出来。</p>
<p><b>拿分：</b>上面写着你的任务，例如去面包摊啄 3 下。做完 <b>+2 分</b>，可是全场都会听到「面包被偷了」，大家会看过来。</p>
<p><b>抓人：</b>觉得哪只是假的，走近按<b>抓</b>。抓对 <b>+3 分</b>；抓错 −2 分，你的名字会亮 5 秒，全场来抓你。</p>
<p><b>🌽 玉米枪：</b>远远就射得到，可是一掏出来全场看到你 6 秒。射中 +3，射错 −2。一开枪，整群鸽子吓到乱跑，趁乱躲回去。</p>
<p><b>🔔 钟响、🦅 老鹰飞下来：</b>真鸽子会一起拍翅膀。你两秒内没有按<b>拍</b>，就掉毛露馅。</p>
<p><b>被抓到：</b>变成老鹰 12 秒。俯冲吓他们（吓到没拍翅膀的 +1 分），或者丢面包引鸽子过去。时间到，你变成影子下面那只真鸽，继续玩。</p>
<p>最后 35 秒分数两倍，真鸽子也飞走一些，更难躲。分最高的赢。一个人也能玩，电脑会当假鸽。</p>`,
    fb: g => `${g.T} 秒一局，${g.ids.length} 只假鸽${pig && g.ph === 'play' ? `，第 ${Math.round(pigT(g))} 秒${pig.r3 ? '，3D' : '，2D'}` : ''}`,
    defaults: { T: 150, fill: 5, diff: 1 },
    settings(V) { const o = gopt(V, 'pigeon'), seg = (k, L, v) => `<div class="seg">${L.map(([a, t]) => `<button class="${+v === a ? 'on' : ''}" data-opt="pigeon:${k}:${a}">${t}</button>`).join('')}</div>`; return `<label>一局多久</label>${seg('T', [[120, '2 分钟'], [150, '2 分半'], [210, '3 分半']], o.T)}<label>假鸽最少几只（不够就补电脑）</label>${seg('fill', [[2, '不补'], [4, '4'], [5, '5'], [6, '6'], [8, '8']], o.fill)}<label>电脑多厉害</label>${seg('diff', [[0, '😌 迷糊'], [1, '😤 普通'], [2, '🦅 眼尖']], o.diff)}<p class="hint">人越多越吵。坐在一起玩最好笑，可以大声说「那只！那只！」</p>`; },
    start(st, ids) {
      ids = ids.slice(0, 8); const o = gopt(st, 'pigeon'), fill = [2, 4, 5, 6, 8].includes(+o.fill) ? +o.fill : 5; let k = 0; const used = new Set(st.players.map(p => p.name)), hum = ids.filter(id => !isBot(id)).length; ids = ids.filter(id => { const p = st.players.find(q => q.id === id); if (!p || !p.bot || !p.fl || hum < fill) return true; st.players = st.players.filter(q => q.id !== id); return false; }); // 上一局自动补的电脑：朋友够了就请走
      while (ids.length < Math.max(2, fill)) { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true, fl: 1 }); ids.push(id); }
      return { v: PIG.V, ids, seed: Math.floor(Math.random() * 1e9), T: [120, 150, 210].includes(+o.T) ? +o.T : 150, diff: [0, 1, 2].includes(+o.diff) ? +o.diff : 1, ph: 'play', st0: rNow() + 10000, sc: [], st: null, facts: [], rank: [] };
    },
    view: st => st.g, stop: pigStop,
    onMsg(m) {
      const h = pig, G = pigG(); if (!h || !G || h.key !== S.gid + ':' + G.seed || G.ph !== 'play') return; const host = role === 'host', t = pigT(G), pi = G.ids.indexOf(m.id);
      if (m.t === 'pigm') { if (pi >= 0 && pi !== h.mi) pigNet(h, G, pi, m.b, t); }
      else if (m.t === 'pigb') { if (host || !Array.isArray(m.b)) return; for (const r of m.b) { const p = r[0]; if (!G.ids[p]) continue; if (p !== h.mi) pigNet(h, G, p, r.slice(1), t); else if (h.nb && r[9] === h.R.own[p]) { h.nb = 0; const b = h.b[p] || (h.b[p] = pigBody()); b.x = +r[2] || 0; b.z = +r[3] || 0; b.a = +r[4] || 0; h.cj = 1; } } }
      else if (m.t === 'pigq') { if (host && pi >= 0) pigDo(h, G, pi, m.k, +m.a || 0, +m.b || 0, String(m.r || '').slice(0, 8)); }
      else if (m.t === 'pigw') { if (host) { const s = clamp(m.n | 0, 0, h.log.length); bcast({ t: 'pigl', s, e: h.log.slice(s, s + 80), n: h.log.length }); } else if (m.id === S.hostId && h.log.length > (m.n | 0)) bcast({ t: 'pigt', id: me.id, s: m.n | 0, e: h.log.slice(m.n | 0, (m.n | 0) + 80) }); }
      else if (m.t === 'pigt') { if (host && h.hs && performance.now() - h.hs < 2500 && Array.isArray(m.e)) pigTake(h, G, m.s | 0, m.e, 0); }
      else if (m.t === 'pigl') { if (host || !Array.isArray(m.e)) return; pigTake(h, G, m.s | 0, m.e, 1); if (h.log.length < m.n) pigWant(h); if (h.log.length > m.n) { const n = performance.now(); if (!h.lg) h.lg = n; else if (n - h.lg > 3000) { h.lg = 0; h.log.length = m.n | 0; pigRebuild(h, G); } } else h.lg = 0; }
    },
    render(V) {
      const g = V.g; if (!g || g.v !== PIG.V) { pigStop(); return { html: `<div class="cv"><div class="wait">这一局是别的版本开的，请房主回大厅再开一局</div>${role === 'host' ? '<button class="btn" id="pigLobby">回大厅</button>' : ''}</div>`, bind() { on('pigLobby', lobby.toLobby); } }; }
      const inG = g.ids.includes(V.you), done = g.ph === 'over', rk = ['🥇', '🥈', '🥉'], sb = i => `任务 ${g.st.dn[i]} · 抓到 ${g.st.ct[i]} · 被抓 ${g.st.kd[i]}`;
      const end = done ? `<div class="endcard pig-end"><h3>${g.rank[0] === V.you ? '🎉 你是最会演的鸽子！' : `🏆 ${esc(pname(g.rank[0]))} 赢了`}</h3>${(g.facts || []).length && g.facts[0][0] === '🤡' ? `<div class="pig-joke"><b>🤡 ${esc(pname(g.ids[g.facts[0][2]]))} ${esc(g.facts[0][3].split('：')[0])}</b><span>${esc(g.facts[0][3].split('：').slice(1).join('：'))}</span></div>` : '<p class="sub">谁是假鸽</p>'}${g.rank.map((id, n) => { const i = g.ids.indexOf(id); return `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${n}"><span class="rk">${rk[n] || n + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.sc[i]} 分 <small>${sb(i)}</small></b></div>`; }).join('')}<div class="pig-fx">${(g.facts || []).filter(f => f[0] !== '🤡').map(f => `<div><span>${f[0]}</span><p><small>${f[1]}</small><b>${esc(pname(g.ids[f[2]]))}</b> ${esc(f[3])}</p></div>`).join('')}</div><div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="pigAgain">再来一局</button><button class="btn" id="pigLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const B = (k, n, d) => `<button class="pig-b" id="pigA${k}"><b id="pigA${k}T">${n}</b><small id="pigA${k}S">${d}</small></button>`, pad = inG && !done ? `<div class="pig-look" id="pigLook"></div><div class="pig-jz" id="pigJz"></div><div class="pig-pad"><div class="pig-joy" id="pigJoy"><b id="pigKnob"></b></div><div class="pig-btns">${B(1, '啄', '地上')}${B(2, '咕', '咕咕叫')}${B(3, '拍', '翅膀')}${B(4, '歪', '歪头')}<button class="pig-b gn" id="pigGun"><b>🌽</b><small id="pigGS">玉米枪</small></button><button class="pig-b mn" id="pigMain"><b id="pigMT">抓</b><small id="pigMS">走近一只</small></button></div></div>` : '';
      const hud = done ? '' : `<div class="pig-hud"><div class="pig-top">${inG ? '<div class="pig-me"><b id="pigPts">0</b><small>分</small><span id="pigRk"></span></div>' : '<div></div>'}<div class="pig-mid" id="pigMid"><b id="pigTime"></b><span id="pigX2"></span></div><div class="pig-rank" id="pigTop"></div></div><div class="pig-task" id="pigTask"></div><div class="pig-say" id="pigSay"></div><div class="pig-feed" id="pigFeed"></div><div class="pig-big" id="pigBig"></div><div class="pig-al" id="pigAl"></div><div class="pig-alb"><i id="pigAlB"></i></div></div>`;
      return {
        html: `<div class="cv ${done ? 'done' : ''}" id="pigCv">${pad}${hud}${end}</div>`,
        bind() {
          const s = pigSetup(V), cv = $('#pigCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.el = null; s.hud = 0; on('pigAgain', lobby.start); on('pigLobby', lobby.toLobby); hostLoop('pigeon', pigHost, 100);
          const j = $('#pigJoy'); if (j) { const z = $('#pigJz'), mv = e => { const b = j.getBoundingClientRect(), R = b.width * 0.34, dx = e.clientX - b.left - b.width / 2, dy = e.clientY - b.top - b.height / 2, d = Math.hypot(dx, dy), k = Math.min(1, R / (d || 1)); $('#pigKnob').style.transform = `translate(${dx * k}px,${dy * k}px)`; s.joy = d > 6 ? { x: dx / d * Math.min(1, d / R), y: dy / d * Math.min(1, d / R) } : { x: 0, y: 0 }; }, dn = (e, o) => { e.preventDefault(); if (s.jp != null) return; try { o.setPointerCapture(e.pointerId); } catch {} s.jp = e.pointerId; mv(e); };
            j.onpointerdown = e => dn(e, j); z.onpointerdown = e => { if (s.jp == null) { const b = j.getBoundingClientRect(), r = b.width / 2; j.style.transform = `translate(${Math.max(r + 4, e.clientX) - b.left - r}px,${Math.min(innerHeight - r - 4, e.clientY) - b.top - r}px)`; } dn(e, z); }; j.onpointermove = z.onpointermove = e => { if (s.jp === e.pointerId) mv(e); }; }
          const L = $('#pigLook'); if (L) { L.onpointerdown = e => { e.preventDefault(); try { L.setPointerCapture(e.pointerId); } catch {} s.lp = e.pointerId; s.lx = e.clientX; s.ly = e.clientY; }; L.onpointermove = e => { if (s.lp !== e.pointerId) return; pigLook(s, e.clientX - s.lx, e.clientY - s.ly); s.lx = e.clientX; s.ly = e.clientY; }; }
          const tap = (q, f, k) => { const b = $(q); if (b) b.onpointerdown = e => { e.preventDefault(); sfx.unlock(); f(e); if (k) { s.hp = e.pointerId; s.hold = k; } b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 130); }; }; tap('#pigMain', pigGrab); tap('#pigGun', pigGun); for (let k = 1; k < 5; k++) tap('#pigA' + k, () => pigDoAct(k), k);
          if (done && fx.once('pigDone:' + g.seed)) { if (g.rank[0] === V.you) { sfx.big(); fx.confetti(); } else sfx.win(); }
        },
      };
    },
  };
  const pigLook = (s, dx, dy) => { s.yaw = pigWrap(s.yaw - dx * 0.0085); s.pit = clamp(s.pit + dy * 0.005, 0.08, 1.15); }; // 手往右 = 看右边，手往下 = 看下面
