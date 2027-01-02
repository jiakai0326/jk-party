  // ═════════ 🕊️ 谁是假鸽（第三版玩法，2027-01-02）═════════
  // 一回合：装（混在鸽群里捡玉米当子弹）→ 有人开枪，真鸽子全部飞走，地上只剩真人 → 对枪 → 鸽子飞回来，大家重新混进去，位置换过 → 剩最后一只（一队）赢这一回合。先赢 need 回合的赢。
  // 同步：真鸽子不送网络。每一只照「共同种子 + 房间几点」自己算出来（一段一段走，pigGen），每部手机看到一样。
  //   会改变这一回合的事（捡到玉米、开枪、打中、道具、鸽群被吓飞）是一条一条的「记录」（h.log，房主加、'pigl' 送给大家），照着记录重算就一样：重开网页、晚进来、换房主都只要拿到整份记录。每一回合一份新的记录（S.g.rd 第几回合、S.g.st0 这回合几点开始）。
  //   身体用 'pigm' / 'pigb' 送（POS_T）。开枪：自己的手机马上看到子弹；有没有打中照打的人看到的，房主再确认（pigDo 'h'）。电脑的子弹房主算。
  // 谁是哪一只（own）记在记录里，不写在画面上。画面在 g_pigeon3.js、地图在 g_pigeonm.js。
  const PIG = { V: 3, N: 40, SP: 1.5, TR: 5.5, RA: 0.12, X: 10, Z: 7.6, R: 0.22, RUN: 2.6, OFF: 4000, HP: 3, AM: 6, UP: 9, MIX: 3.9, LOCK: 5, FIRST: 10, CD: 0.8, INV: 3, BV: 13, BR: 10, HIT: 0.36, HOP: 0.55, HCD: 3.2, HV: 4.8, END: [70, 110, 145], QUIET: 30, HAWK: 20, REV: 4.6, KCD: 5, PAN: 3.4, BOOM: 1.1, BOOMR: 1.9, SMOKE: 7, SMR: 2.3 };
  const PIG_A = [null, { n: '啄', d: 0.9 }, { n: '咕', d: 1.1 }, { n: '拍', d: 1.05 }, { n: '歪', d: 1 }, { n: '梳', d: 1.3 }, { n: '飞', d: PIG.HOP }];
  const PIG_IT = [{ k: 'bomb', n: '臭蛋' }, { k: 'smoke', n: '烟雾弹' }, { k: 'bread', n: '面包' }, { k: 'lid', n: '锅盖' }, { k: 'yell', n: '吓一跳' }]; // 道具
  // 地图：P = 六个地方（会变成补给点；真鸽子也常常去那里做 a 那个动作）、O = 挡路也挡子弹的圆 [x, z, 半径]、TL = 会挡镜头的高东西
  // gap = 两栋楼中间的空隙（走过去就是飞过去）；rail = 铁轨半宽（z 在 ±rail 里面）；hab = 鸽群习惯（0 到处走、1 爱排在楼边、2 爱沿着月台直直走）
  const PIG_M = [
    { k: 'sq', i: '⛲', n: '老街广场', w: '广场', hab: 0, rs: '有人在', rt: '丢面包', TC: ['#d98a4a', '#3f9fc4', '#7f9b4c', '#c8643f', '#9a6a4a', '#5a6fb0'], TL: [[-8.4, -5.2, -7.6, -5, 3.3], [5.2, 8.4, -7.6, -5, 3.3], [-0.5, 0.5, -0.5, 0.5, 2.2]],
      P: [
        { k: 'bread', i: '🥖', n: '面包摊', x: -6.6, z: -3.9, r: 1.75, a: 1, c: 3, s: '面包摊的面包被偷了！', alt: [3, 2, '面包被翅膀扇到满地都是！'] },
        { k: 'fount', i: '⛲', n: '喷泉', x: 0, z: 3.5, r: 1.8, a: 3, c: 2, s: '有人在喷泉里洗澡！', alt: [1, 3, '喷泉的水被喝掉一半！'] },
        { k: 'uncle', i: '👴', n: '阿伯', x: 7.1, z: 3.6, r: 1.8, a: 3, c: 2, s: '阿伯头上中了一坨大便！', alt: [4, 3, '阿伯被盯到中了一坨大便！'] },
        { k: 'cat', i: '🐱', n: '橘猫', x: -7, z: 4.1, r: 1.75, a: 4, c: 3, s: '橘猫被气到炸毛！', alt: [2, 2, '橘猫被吵到跳起来！'] },
        { k: 'kopi', i: '☕', n: '咖啡档', x: 6.6, z: -3.9, r: 1.75, a: 2, c: 2, s: '老板吓到打翻咖啡！', alt: [1, 3, '老板的咖啡被偷喝了！'] },
        { k: 'bike', i: '🛵', n: '摩托车', x: 0, z: -4.9, r: 1.7, a: 1, c: 3, s: '摩托车轮胎被啄到漏气！', alt: [2, 2, '摩托车的警报响了！'] },
      ],
      O: [[0, 0, 2.15], [-8, -6.1, 1], [-6.8, -6.1, 1], [-5.6, -6.1, 1], [5.6, -6.1, 1], [6.8, -6.1, 1], [8, -6.1, 1], [8.9, 3.1, 0.62], [8.9, 4.1, 0.62], [-8.9, 4.3, 0.75], [-0.45, -6.6, 0.55], [0.45, -6.6, 0.55], [-3.6, -6.9, 0.5], [3.6, -6.9, 0.5], [-4.6, 6.7, 0.5], [4.6, 6.7, 0.5], [-9.3, -0.6, 0.55], [9.3, -0.6, 0.55]] },
    { k: 'roof', i: '🧺', n: '天台', w: '天台', hab: 1, gap: [1.2, 3.4], rs: '阿姨在', rt: '撒米', TC: ['#3f8fc4', '#d9709a', '#5f9ab0', '#c98a3a', '#c8502f', '#7a6fc0'], TL: [[-9, -5.8, -6.2, -3, 4.2], [-4.5, -1.5, -7.5, -5.3, 2.7]],
      P: [
        { k: 'tank', sn: 'fount', i: '💧', n: '水塔', x: -7, z: -1.6, r: 1.7, a: 1, c: 3, s: '水塔被啄破，喷水了！', alt: [3, 2, '有人在水塔下面冲凉！'] },
        { k: 'cloth', sn: 'uncle', i: '👕', n: '晾衣绳', x: -3.6, z: 2.4, r: 1.8, a: 3, c: 2, s: '刚洗好的白衬衫中了一坨大便！', alt: [1, 3, '阿伯的大内裤被叼走了！'] },
        { k: 'ac', sn: 'kopi', i: '❄️', n: '冷气机', x: -6.9, z: 4.9, r: 1.85, a: 2, c: 2, s: '冷气机被吵到罢工了！', alt: [1, 3, '冷气的水管被啄破了！'] },
        { k: 'coop', sn: 'flock', i: '🏠', n: '鸽子笼', x: 7, z: -3.6, r: 1.75, a: 2, c: 2, s: '笼子里的鸽子全部跟着叫！', alt: [4, 3, '笼子里的鸽子认错妈妈了！'] },
        { k: 'chili', sn: 'cat', i: '🌶️', n: '辣椒盆', x: 6.9, z: 3.8, r: 1.75, a: 1, c: 3, s: '阿姨的辣椒被偷吃，辣到喷火！', alt: [3, 2, '阿姨的辣椒盆被扇倒了！'] },
        { k: 'dish', sn: 'zap', i: '📡', n: '天线锅', x: -1.3, z: -2.6, r: 1.65, a: 4, c: 3, s: '天线歪了，全栋楼没电视看！', alt: [1, 3, '天线被啄到，电视变雪花！'] },
      ],
      O: [[-7.4, -4.6, 1.5], [-3.7, -6.4, 0.95], [-2.3, -6.4, 0.95], [-6, 2.4, 0.2], [-1.2, 2.4, 0.2], [-8.3, 6.9, 0.6], [-7, 6.9, 0.6], [-9.5, 4.4, 0.5], [7, -6, 1.1], [8.4, -6, 0.9], [5.7, -6, 0.9], [8.9, 3, 0.55], [8.9, 4.2, 0.55], [7.6, 6.2, 0.55], [6.3, 6.3, 0.55], [-0.6, -4.9, 0.55], [-9.2, 0.9, 0.5], [9.3, -0.6, 0.5]] },
    { k: 'rail', i: '🚆', n: '夜车站', w: '车站', hab: 2, rail: 1.25, rs: '乘客在', rt: '掉了花生', TC: ['#e08a3a', '#3f9fb4', '#d9b23a', '#7f6fc4', '#c8643f', '#d9486a'], TL: [[-8.4, -5.2, -7.6, -5.2, 3.3], [4.2, 7, -7.5, -5.6, 2.2]],
      P: [
        { k: 'nasi', sn: 'bread', i: '🍙', n: '小吃摊', x: -6.7, z: -3.9, r: 1.75, a: 1, c: 3, s: '小吃摊的椰浆饭被啄走了！', alt: [3, 2, '椰浆饭被翅膀扇到飞起来！'] },
        { k: 'gate', sn: 'beep', i: '🎫', n: '验票口', x: 5.6, z: -4.1, r: 1.75, a: 4, c: 3, s: '有鸽子没买票就混进来！', alt: [2, 2, '验票机被骂到坏掉了！'] },
        { k: 'track', sn: 'peck', i: '🥜', n: '铁轨', x: 0.4, z: 0, r: 1.15, a: 1, c: 3, s: '铁轨上的花生被偷吃了！', alt: [4, 3, '有人站在铁轨中间发呆！'] },
        { k: 'sleep', sn: 'uncle', i: '😴', n: '睡觉的乘客', x: -6.6, z: 4.3, r: 1.8, a: 2, c: 2, s: '睡觉的乘客被吵醒，坐过站了！', alt: [3, 2, '睡觉的乘客头上中了大便！'] },
        { k: 'bag', sn: 'bread', i: '🧳', n: '行李', x: 0.2, z: 4.3, r: 1.75, a: 3, c: 2, s: '行李箱爆开，衣服飞出来！', alt: [1, 3, '行李箱的拉链被啄开了！'] },
        { k: 'vend', sn: 'kopi', i: '🥤', n: '汽水机', x: 6.8, z: 4.1, r: 1.75, a: 1, c: 3, s: '汽水机自己掉了十罐可乐！', alt: [4, 3, '汽水机被盯到吐钱！'] },
      ],
      O: [[-8, -6.3, 1], [-6.8, -6.3, 1], [-5.6, -6.3, 1], [4.6, -6.6, 0.75], [5.6, -6.6, 0.75], [6.6, -6.6, 0.75], [-7.4, 6.4, 0.65], [-6.3, 6.4, 0.65], [-0.5, 6.4, 0.55], [0.6, 6.5, 0.6], [6.3, 6.5, 0.6], [7.3, 6.5, 0.6], [-2.6, -6.6, 0.4], [1.4, -6.6, 0.4], [-3.4, 6.7, 0.4], [3.6, 6.7, 0.4], [-9.4, -3.4, 0.4], [9.4, 3.4, 0.4]] },
  ];
  let pigMap = PIG_M[0], PIG_P = pigMap.P, PIG_O = pigMap.O, PIG_G = null, PIG_RL = 0, pigMk = -1, pigTr = 0; // 现在这一局的地图（pigUse 换）
  function pigUse(G) { if (pigMk === G.map) return; pigMk = G.map; pigMap = PIG_M[G.map] || PIG_M[0]; PIG_P = pigMap.P; PIG_O = pigMap.O; PIG_G = pigMap.gap || null; PIG_RL = pigMap.rail || 0; }
  const pigAir = x => (PIG_G && x > PIG_G[0] && x < PIG_G[1] ? 0.75 * Math.sqrt(Math.sin((x - PIG_G[0]) / (PIG_G[1] - PIG_G[0]) * 3.1416)) + 0.001 : 0); // 两栋楼中间：真的假的都在飞，飞多高只看 x
  const pigTrain = (h, t) => { if (PIG_RL) for (const f of h.fe) if (f.k === 't' && t >= f.te + 3.3 && t < f.te + 8.6) return f; return null; }; // 火车在铁轨上
  const pigBan = (h, t, z0, z1, w) => { const e = 1.6 + (w ? Math.abs(w.d) * w.L * 0.3 : 0); /* 走弯的会凸出去 */ if (!PIG_RL || !(z0 * z1 < 0 || Math.abs(z0) < e || Math.abs(z1) < e)) return 0; for (const f of h.fe) if (f.k === 't' && t >= f.te && t < f.te + 8.8) return f.te + 8.8; return 0; }; // 火车来了到开走：不可以走上铁轨
  POS_T.add('pigm'); POS_T.add('pigb');
  let pig = null;
  const pigG = () => (S && S.phase === 'play' && S.game === 'pigeon' && S.g && S.g.v === PIG.V ? S.g : null);
  const pigT = G => (rNow() - G.st0) / 1000, pigWrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
  const pigH = (a, b, c) => { let t = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647 ^ 0x5bd1e995)) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const pigR2 = v => Math.round(v * 1000) / 1000, pigNm = (G, p) => pname(G.ids[p]), pigKey = (gid, g) => gid + ':' + g.seed0;
  const pigTm = (G, p) => (G.tm ? G.tm[p] : p), pigFoe = (G, a, b) => pigTm(G, a) !== pigTm(G, b); // 各打各：每个人自己一队

  // ───── 鸽群：每一只是一段一段的 {t0, t1, k}；k 0 站着、1–5 动作、9 走路。s / e / c / pk = 这一段之后的随机状态、看到第几件事、还要做几个动作、还要啄几下 ─────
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
    const s = { k: 9, x0, z0, x1: pigR2(x1), z1: pigR2(z1), a, d }; if (Math.hypot(s.x1 - x0, s.z1 - z0) < 0.45) return null; s.L = pigLen(s); const n = Math.ceil(s.L / 0.3); for (let i = 1; i <= n; i++) { pigArc(s, i / n, pigTmp); if (!pigOk(pigTmp.x, pigTmp.z, i === n ? 0.05 : pad || 0)) return null; } if (PIG_G && s.x1 > PIG_G[0] - 0.2 && s.x1 < PIG_G[1] + 0.2) return null; /* 不可以停在空隙中间 */
    s.da = pigWrap(Math.atan2(s.x1 - x0, s.z1 - z0) + (Math.abs(d) < 0.02 ? 0 : d) - a); s.tt = Math.abs(s.da) / PIG.TR + 0.001; if (v) s.v = v; s.M = s.L / pigV(s) + PIG.RA; s.T = s.tt + s.M; return s;
  }
  const pigIn = (x, z, e) => { for (let i = 0; i < PIG_P.length; i++) { const p = PIG_P[i]; if (Math.hypot(x - p.x, z - p.z) < p.r + (e || 0)) return i; } return -1; };
  const pigPut = (n, s, t0, T, q) => { s.t0 = t0; s.t1 = s.T1 = pigR2(t0 + T); s.s = q.s; s.e = q.e; s.c = q.c; s.pk = q.pk; s.rn = q.rn || 0; n.L.push(s); return s; };
  const pigEnd1 = (s, t) => { const o = pigSegAt(s, t, {}); return { x: pigR2(o.x), z: pigR2(o.z), a: pigR2(o.a) }; };
  function pigGen(h, n, i) { // 接下一段
    const l = n.L[n.L.length - 1], q = { s: l.s, e: l.e, c: l.c, pk: l.pk, rn: l.rn };
    for (; q.e < h.fe.length; q.e++) { // 中间有事发生：砍断，先反应
      const f = h.fe[q.e], at = f.te + (f.k === 'r' ? 0.3 + 1.2 * pigH(i, f.h, 1) : f.k === 'x' ? 0.05 : f.k === 'z' ? 0.05 + 0.4 * pigH(i, f.h, 1) : f.k === 'g' ? 0.1 + 0.75 * pigH(i, f.h, 1) : 0.2 + 1.05 * pigH(i, f.h, 1)); if (at >= l.t1) break; if (f.k === 'x' ? f.i !== i : f.R && 1) { if (f.k === 'x') continue; const p = pigSegAt(l, Math.max(l.t0, at), {}); if (Math.hypot(p.x - f.x, p.z - f.z) > f.R) continue; }
      const t = Math.max(l.t0, at), p = pigEnd1(l, t), q2 = { ...q, e: q.e + 1 }; if (f.k === 'r') { const a = pigH(i, f.h, 2) * 6.283, r = 0.35 + 1.15 * pigH(i, f.h, 3), w = pigWalk(p.x, p.z, p.a, f.x + Math.sin(a) * r, f.z + Math.cos(a) * r, 0, 0) || null; if (!w || pigBan(h, t, p.z, w.z1, w)) continue; l.t1 = pigR2(t); q2.pk = 3 + Math.floor(pigH(i, f.h, 4) * 4); q2.c = 0; pigPut(n, w, l.t1, w.T, q2); return; }
      if (f.k === 'g') { let u = t, o = p; while (pigAir(o.x) && u < l.t1 - 0.06) o = pigEnd1(l, (u += 0.05)); if (pigAir(o.x)) continue; l.t1 = pigR2(u); q2.pk = 0; q2.rn = 0; pigPut(n, { k: 0, x0: o.x, z0: o.z, a: o.a }, l.t1, pigR2(Math.max(0.3, f.te + 3.1 + 1.2 * pigH(i, f.h, 5) - u)), q2); return; } // 大风：停住；飞到一半的先飞到楼边
      if (f.k === 't' && Math.abs(p.z) < PIG_RL + 0.35) { const e = p.z < 0 || (p.z === 0 && i % 2) ? -1 : 1; let w = null; for (let j = 0; j < 9 && !w; j++) w = pigWalk(p.x, p.z, p.a, p.x + (pigH(i, f.h, 20 + j) - 0.5) * (0.6 + j * 0.3), e * (1.95 + 0.9 * pigH(i, f.h, 30 + j)), 0, 0, PIG.RUN); if (w) { l.t1 = pigR2(t); q2.pk = 0; q2.rn = 2; pigPut(n, w, l.t1, w.T, q2); return; } } // 火车：站在铁轨上的先跑开，再拍翅膀
      l.t1 = pigR2(t); q2.pk = 0; q2.rn = f.k === 'z' ? 1 : 0; pigPut(n, { k: 3, x0: p.x, z0: p.z, a: p.a }, l.t1, PIG_A[3].d, q2); return;
    }
    const p = pigEnd1(l, l.t1), R = () => pigRnd(q), act = (k, T) => pigPut(n, { k, x0: p.x, z0: p.z, a: p.a }, l.t1, T == null ? PIG_A[k].d : T, q);
    if (q.rn === 2) { q.rn = 0; return act(3); }
    if (pigAir(p.x)) { const e = p.x < (PIG_G[0] + PIG_G[1]) / 2 ? PIG_G[0] - 0.55 : PIG_G[1] + 0.55; for (let j = 0; j < 8; j++) { const w = pigWalk(p.x, p.z, p.a, e, p.z + (R() - 0.5) * j * 0.3, 0, 0); if (w) { q.c = 1; pigPut(n, w, l.t1, w.T, q); return; } } } // 飞到一半被吓到：飞回楼边
    if (q.rn) { q.rn = 0; for (let j = 0; j < 12; j++) { const a = R() * 6.283, r = 3.5 + R() * 5 - j * 0.25, w = pigWalk(p.x, p.z, p.a, p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, 0, 0.04, PIG.RUN); if (w && !pigBan(h, l.t1, p.z, w.z1, w)) { q.c = 1; pigPut(n, w, l.t1, w.T, q); return; } } } // 大乱：拍完翅膀跑去远的地方
    if (q.pk > 0) { q.pk--; return act(1); }
    if (q.c > 0) { q.c--; const z = pigIn(p.x, p.z, 0), r = R(); if (l.k === 1 && r < 0.5) return act(1); if (z >= 0 && r > 0.55) { const k = PIG_P[z].a; if (R() < 0.6) q.c = Math.max(q.c, 1); return act(k); } const u = R(); if (u < 0.4) return act(1); if (u < 0.62) { const T = 0.4 + R() * 1.5; return act(0, T); } if (u < 0.8) return act(4); if (u < 0.88) return act(5); if (u < 0.95) return act(2); return act(3); }
    if (pigMap.hab && R() < 0.27) for (let j = 0; j < 5; j++) { // 这张图的鸽群习惯
      let x, z; if (pigMap.hab === 1) { const e = (p.x < 2.3) === R() < 0.75 ? PIG_G[0] - 0.42 : PIG_G[1] + 0.42; x = e; z = clamp(p.z + (R() - 0.5) * 7, -7, 7); } else { const e = R() < 0.5 ? -1 : 1; x = p.x + e * (2 + R() * 4.5); z = R() < 0.45 ? (p.z < 0 ? -1 : 1) * (1.72 + R() * 0.25) : p.z + (R() - 0.5) * 0.4; } const w = pigWalk(p.x, p.z, p.a, x, z, 0, 0.06); if (w && !pigBan(h, l.t1, p.z, w.z1, w)) { q.c = 2 + Math.floor(R() * 4); pigPut(n, w, l.t1, w.T, q); return; } }
    for (let j = 0; j < 9; j++) { let x, z; if (R() < 0.5) { const u = R(), P = PIG_P[u < 0.3 ? h.fav : Math.floor(R() * PIG_P.length)], a = R() * 6.283, r = Math.sqrt(R()) * P.r * 0.92; x = P.x + Math.sin(a) * r; z = P.z + Math.cos(a) * r; } else { const a = R() * 6.283, r = 1 + R() * 5; x = p.x + Math.sin(a) * r; z = p.z + Math.cos(a) * r; } const d = R() < 0.45 ? 0 : (R() - 0.5) * 1.1, w = pigWalk(p.x, p.z, p.a, x, z, d, 0.06); if (w && !pigBan(h, l.t1, p.z, w.z1, w)) { q.c = 1 + Math.floor(R() * 4); pigPut(n, w, l.t1, w.T, q); return; } }
    q.c = 1; act(0, 0.7);
  }
  const pigLow = (fe, t) => { let i = 0; while (i < fe.length && fe[i].te < t) i++; return i; };
  function pigNpc(h, i, t0, x, z, a, sd, c) { const n = (h.npc[i] = { L: [], i: 0, t0 }); pigPut(n, { k: 0, x0: pigR2(x), z0: pigR2(z), a: pigR2(a), first: 1 }, t0, c ? 0.1 + pigH(sd, i, 5) * 1.6 : 0.3 + pigH(sd, i, 5) * 2.4, { s: Math.floor(pigH(sd, i, 6) * 4294967296) | 0, e: pigLow(h.fe, t0), c: 2, pk: 0 }); return n; }
  const PIG_FA = 1.5, PIG_FD = 1.3; // 飞走几秒看不到、飞下来几秒
  const pigRise = (o, e, i) => { const w = pigH(i, 3, 9) * 6.283, s = 1.2 + pigH(i, 4, 9) * 1.6; o.mv = 0; o.act = 3; o.ap = (e * 1.5) % 1; o.up = e * e * 2.9 + e * 0.9; o.x += Math.sin(w) * e * s; o.z += Math.cos(w) * e * s; o.a = pigWrap(o.a + pigWrap(w - o.a) * Math.min(1, e * 3)); return o; }; // 飞走
  const pigFall = (o, d, e, i) => { const u = 1 - e / PIG_FD, w = pigH(i, 5, 9) * 6.283; o.mv = 0; o.act = 3; o.ap = (e * 1.5) % 1; o.up = 7 * u * u * u + 1.3 * u; o.x = d[1] + Math.sin(w) * u * 2.4; o.z = d[2] + Math.cos(w) * u * 2.4; o.a = d[3]; return o; }; // 飞下来
  function pigNpcAt(h, i, t, o) { // 真鸽子 i 在 t 的样子；在天上看不到 = null
    const A = h.A[i]; if (A && t < A[0] + PIG_FA) { o.x = A[1]; o.z = A[2]; o.a = A[3]; o.up = pigAir(A[1]); o.mv = 0; o.act = 0; o.ap = 0; const e = t - A[0]; if (e > 0) pigRise(o, e, i); return o; }
    const n = h.npc[i]; if (!n) return null; if (t < n.t0) { const d = n.d, e = d ? t - d[0] : -1; return e < 0 ? null : pigFall(o, d, e, i); }
    const L = n.L; let g = 0; while ((L.length < 2 || L[L.length - 2].t1 <= t) && g++ < 900) pigGen(h, n, i); /* 永远先排好下一段 */ if (n.i >= L.length) n.i = L.length - 1; while (n.i > 0 && L[n.i].t0 > t) n.i--; while (n.i < L.length - 1 && L[n.i].t1 <= t) n.i++; pigSegAt(L[n.i], t, o); o.up = pigAir(o.x); return o;
  }
  function pigFe(h, f) { // 加一件会影响鸽群的事：晚到的也可以，倒回去那一刻重算
    let j = h.fe.length; while (j > 0 && (h.fe[j - 1].te > f.te || (h.fe[j - 1].te === f.te && h.fe[j - 1].h > f.h))) j--; h.fe.splice(j, 0, f);
    for (const n of h.npc) { if (!n) continue; const L = n.L; while (L.length > 1 && L[L.length - 1].t0 >= f.te) L.pop(); const l = L[L.length - 1]; if (l.first) l.e = pigLow(h.fe, l.t0); l.t1 = l.T1; if (n.i >= L.length) n.i = L.length - 1; }
  }

  // ───── 记录 → 血、子弹、谁死了、鸽群在哪里 ─────  e = [第几秒, 种类, 谁, a, b, 请求号, c, d]
  // c 捡到玉米(a 第几粒, b 第几次) · f 开枪(a x, b z, c 方向) · h 打中(a 打到谁, b 1 子弹 2 臭蛋 3 老鹰) · w 射到真鸽子(a 哪只) · s 拿到道具(a 哪个补给点) · i 用道具(a 哪种, b x, c z) · u 鸽群全飞(a 0 自己吓到 1 臭蛋) · k 乌鸦(a 0 大便 1 吓鸽子 2 丢米, b x, c z)
  const pigPick = (sd, n, pad, f) => { for (let j = 0; j < 40; j++) { const x = (pigH(sd, n, 30 + j) - 0.5) * 2 * (PIG.X - 0.7), z = (pigH(sd, n, 90 + j) - 0.5) * 2 * (PIG.Z - 0.7); if (pigOk(x, z, pad) && !pigAir(x) && !(PIG_G && x > PIG_G[0] - 0.3 && x < PIG_G[1] + 0.3) && (!PIG_RL || Math.abs(z) > PIG_RL + 0.4) && !(f && f(x, z))) return [pigR2(x), pigR2(z)]; } return [3.4, 3.6]; };
  const pigCorn = (h, G, p, j) => pigPick(G.seed + p * 131 + j * 17, 400 + h.R.cn[p][j], 0.12); // 第 j 粒玉米在哪里：每个人的不一样，只有自己看得到
  const pigOwn0 = (G, k, n) => { const r = rng32(G.seed ^ (0x51f0 + k * 977)), a = Array.from({ length: PIG.N }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const q = Math.floor(r() * (i + 1)); [a[i], a[q]] = [a[q], a[i]]; } return a.slice(0, n); };
  const pigSup = (h, G, j) => { const R = h.R; let v = Math.floor(pigH(G.seed, R.sn, 21 + j) * 6); while (R.sp.some((q, i) => i !== j && q && q.k === v) || (R.sp[j] && R.sp[j].k === v) || (PIG_RL && Math.abs(PIG_P[v].z) < 1)) v = (v + 1) % 6; return v; };
  function pigReset(h, G) {
    pigUse(G); const n = G.ids.length, Z = v => Array(n).fill(v); h.fe = []; h.fav = Math.floor(pigH(G.seed, 2, 13) * 6); h.A = []; h.npc = Array(PIG.N).fill(null);
    h.R = { hp: Z(PIG.HP), am: Z(0), it: Z(0).map(() => []), dead: Z(0), kl: Z(0), dm: Z(0), sh: Z(0), ht: Z(0), wr: Z(0), cn: Z(0).map(() => [0, 0, 0]), ct: Z(0), gi: Z(0), sv: Z(0), fs: Z(0), fk: Z(0), po: Z(0), lf: Z(-9), kc: Z(0), hz: Z(-9), own: pigOwn0(G, 0, n), nx: null, ld: null, sp: [], sn: 0, tu: 0, tf: 0, ep: 0, c0: 0, nu: 0, fin: 0, fr: -1, end: 0, win: -1, bm: [], sm: [], ow: [] };
    for (const j of [0, 1]) { h.R.sp[j] = { k: pigSup(h, G, j), t: j ? 14 : 4, n: h.R.sn++ }; }
    h.by = Array(PIG.N).fill(-1); h.R.own.forEach((b, p) => (h.by[b] = p)); const U = []; for (let i = 0; i < PIG.N; i++) { const [x, z] = pigPick(G.seed + i * 53, 1, 0.15, (x, z) => U.some(q => Math.hypot(q[0] - x, q[1] - z) < 0.9)); U.push([x, z]); pigNpc(h, i, -12, x, z, pigH(G.seed, i, 7) * 6.283 - 3.141, G.seed); }
  }
  const pigPh = (h, t) => { const R = h.R; return !R.tu ? 0 : t < R.tf ? 1 : t < R.tf + PIG.MIX ? 2 : 0; }; // 0 装、1 对枪（地上只有人）、2 鸽子正在飞回来（大家一起换位置）
  function pigSettle(h, t) { // 时间到：换位置、变回安静。谁来叫都一样的结果
    const R = h.R; if (!R.tu) return; if (R.nx && t >= R.tf + 1.1) { for (const o of R.own) if (o >= 0) h.by[o] = -1; for (let p = 0; p < R.own.length; p++) { if (R.dead[p]) continue; const d = R.ld[p]; R.own[p] = R.nx[p]; h.by[R.nx[p]] = p; const b = h.b[p]; if (b) { b.x = d[1]; b.z = d[2]; b.a = d[3]; b.v = 0; b.act = b.nx = 0; b.buf.length = 0; b.gun = 0; b.p1 = 1; if (b.ai) b.ai = null; } } R.nx = null; R.ep++; if (h.mi >= 0 && !R.dead[h.mi]) h.cj = 1; }
    if (t >= R.tf + PIG.MIX) { R.tu = 0; R.c0 = pigR2(R.tf + PIG.MIX); }
  }
  function pigFlush(h, G, t, by) { // 全飞了
    const R = h.R, o = {}; if (R.tu) return; R.tu = t; R.nu++; R.fr = by; R.fin = t >= PIG.END[2] ? 1 : 0; R.tf = R.fin ? 1e9 : pigR2(t + PIG.UP); const sd = G.seed + R.nu * 7001, keep = R.fin ? 0 : t < PIG.END[0] ? 0.88 : t < PIG.END[1] ? 0.6 : 0.34; h.A = [];
    for (let i = 0; i < PIG.N; i++) { if (h.by[i] >= 0) continue; const q = pigNpcAt(h, i, t, o); if (q) h.A[i] = [pigR2(t + 0.04 + 0.4 * pigH(i, R.nu, 51)), pigR2(q.x), pigR2(q.z), pigR2(q.a)]; }
    h.npc = Array(PIG.N).fill(null); if (R.fin) return; const U = [], land = i => { const [x, z] = pigPick(sd + i * 53, 2, 0.15, (x, z) => U.some(q => Math.hypot(q[0] - x, q[1] - z) < 0.8)); U.push([x, z]); return [pigR2(R.tf + 1.6 + 0.95 * pigH(sd, i, 52)), x, z, pigR2(pigH(sd, i, 53) * 6.283 - 3.141)]; };
    R.nx = pigOwn0(G, R.nu, G.ids.length); R.ld = R.nx.map((i, p) => (R.dead[p] ? null : land(i))); for (let i = 0; i < PIG.N; i++) { const p = R.nx.indexOf(i); if ((p >= 0 && !R.dead[p]) || pigH(sd, i, 54) > keep) continue; const d = land(i), n = pigNpc(h, i, pigR2(d[0] + PIG_FD), d[1], d[2], d[3], sd, 1); n.d = d; }
    if (by < 0) { if (PIG_RL) pigFe(h, { te: t, k: 't', R: 0, h: 9000 + R.nu }); else if (PIG_G) pigFe(h, { te: t, k: 'g', R: 0, h: 9000 + R.nu }); }
  }
  const pigLeft = (G, R) => { const s = new Set(); R.dead.forEach((d, p) => d || s.add(pigTm(G, p))); return s; };
  function pigApply(h, G, e, live) {
    const [t, k, p, a, b] = e, R = h.R, nth = h.ap++; pigSettle(h, t); e.x = 0;
    if (k === 'c') { R.am[p] = Math.min(PIG.AM, R.am[p] + 1); R.cn[p][a]++; R.ct[p]++; }
    else if (k === 'f') { R.am[p] = Math.max(0, R.am[p] - 1); R.sh[p]++; R.lf[p] = t; if (!R.tu) { R.fs[p]++; pigFlush(h, G, t, p); } }
    else if (k === 'u') pigFlush(h, G, t, a ? p : -1);
    else if (k === 'w') R.wr[p]++;
    else if (k === 's') { const v = Math.floor(pigH(G.seed, R.sp[a].n, 77) * 5); e.x = v; e.y = R.sp[a].k; if (R.it[p].length < 2) R.it[p].push(v); R.gi[p]++; R.sp[a] = { k: pigSup(h, G, a), t: pigR2(t + 7), n: R.sn++ }; }
    else if (k === 'i') { const j = R.it[p].indexOf(a); if (j >= 0) R.it[p].splice(j, 1); if (a === 0) { const q = h.b[p] || { x: b, z: e[6] }; R.bm.push({ te: pigR2(t + PIG.BOOM), t0: t, x: b, z: e[6], sx: q.x, sz: q.z, p, r: e[5] }); } else if (a === 1) R.sm.push({ t0: t, te: t + PIG.SMOKE, x: b, z: e[6] }); else if (a === 2) pigFe(h, { te: pigR2(t + 0.8), k: 'r', x: b, z: e[6], R: 7, h: nth }); else if (a === 4) pigFlush(h, G, t, p); }
    else if (k === 'h') { const j = R.it[a].indexOf(3); if (b !== 3) { R.ht[p]++; } if (j >= 0 && b !== 3) { R.it[a].splice(j, 1); R.sv[a]++; e.x = 1; } else { R.hp[a]--; if (b !== 3) R.dm[p]++; R.hz[a] = t; if (R.hp[a] <= 0 && !R.dead[a]) { e.x = 2; R.dead[a] = t; R.ow[a] = R.own[a]; if (b !== 3) { R.kl[p]++; if (R.fr === p) R.fk[p]++; } R.kc[a] = t + 2.5; if (R.own[a] >= 0) h.by[R.own[a]] = -1; R.own[a] = -1; const L = pigLeft(G, R); if (L.size <= 1 && !R.end) { R.end = t; R.win = L.size ? [...L][0] : pigTm(G, p); e.x = 3; } } } }
    else if (k === 'k') { R.kc[p] = pigR2(t + PIG.KCD); R.po[p]++; if (a) pigFe(h, { te: pigR2(t + 0.7), k: a === 1 ? 's' : 'r', x: b, z: e[6], R: a === 1 ? 3.2 : 3.6, h: nth }); }
    if (live) pigLive(h, G, e);
  }
  function pigRebuild(h, G) { h.ap = 0; h.bl = []; pigReset(h, G); for (const e of h.log) pigApply(h, G, e, 0); }
  const pigSame = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
  function pigTake(h, G, s, L, host) { // 收到一段记录：从第 s 条开始。以房主的为准
    let re = 0; for (let i = 0; i < L.length; i++) { const j = s + i, e = L[i]; if (!Array.isArray(e) || !G.ids[e[2]]) return; if (j > h.log.length) { pigWant(h); break; } if (j < h.log.length) { if (pigSame(h.log[j], e)) continue; if (!host) return; h.log.length = j; re = 1; } h.log.push(e); h.pend = h.pend.filter(q => q.r !== e[5]); if (!re) pigApply(h, G, e, pigT(G) - e[0] < 3); }
    if (re) pigRebuild(h, G);
  }
  function pigWant(h, all) { const n = performance.now(); if (n - (h.wa || -1e9) < 500) return; h.wa = n; bcast({ t: 'pigw', id: me.id, o: h.rd, n: all ? 0 : h.log.length }); }
  const pigSum = L => { let x = 7; for (const e of L) x = (Math.imul(x, 31) + Math.round(e[0] * 1000) + e[1].charCodeAt(0) * 7 + e[2] * 131 + Math.round(e[3] * 100) * 17) | 0; return x; }; // 整份记录的校验：条数一样、中间不一样也找得出来

  // ───── 请求 → 房主加一条记录 ─────
  function pigAsk(h, G, p, k, a, b, c) { const r = Math.random().toString(36).slice(2, 7); if (role === 'host') { pigDo(h, G, p, k, a, b, c, r); return r; } const q = { r, k, a, b, c, p, at: performance.now(), n: 0 }; h.pend.push(q); bcast({ t: 'pigq', id: me.id, o: h.rd, r, k, a, b, c }); return r; }
  function pigAdd(h, G, e) { const q = e.map(v => (v == null ? 0 : v)); h.log.push(q); pigApply(h, G, q, 1); if (G.ids.some(id => !isBot(id) && id !== me.id)) bcast({ t: 'pigl', id: me.id, o: h.rd, s: Math.max(0, h.log.length - 3), e: h.log.slice(-3), n: h.log.length }); }
  const pigHopping = (b, t) => b && b.act === 6 && t > b.at + 0.06 && t < b.at + PIG.HOP - 0.04; // 飞起来的那一下打不到
  function pigDo(h, G, p, k, a, b, c, r) {
    const t = pigR2(pigT(G)), R = h.R; if (t < 0 || R.end || !(a >= -20 && a < 99) || h.log.some(e => e[5] === r)) return; pigSettle(h, t); const ph = pigPh(h, t), B = h.b[p], N = v => pigR2(clamp(+v || 0, -11, 11)); a = +a || 0; b = +b || 0; c = +c || 0;
    if (k === 'k') { if (!R.dead[p] || t < R.kc[p] - 0.2 || ![0, 1, 2].includes(a)) return; return pigAdd(h, G, [t, 'k', p, a, N(b), r, N(c)]); }
    if (k === 'h') { if (!G.ids[a] || R.dead[a] || a === p || !pigFoe(G, p, a) || ph !== 1 || t - R.lf[p] > 1.3 || (h.hk[p] || 0) >= R.sh[p]) return; const v = h.b[a]; if (pigHopping(v, t) || t - R.hz[a] < PIG.INV) return; h.hk[p] = (h.hk[p] || 0) + 1; return pigAdd(h, G, [t, 'h', p, a, 1, r]); } // 每一发最多打中一个人（飞出去之后死了也算）
    if (R.dead[p] || ph === 2) return;
    if (k === 'c') { if (![0, 1, 2].includes(a) || R.cn[p][a] !== b || R.am[p] >= PIG.AM || (B && Math.hypot(B.x - pigCorn(h, G, p, a)[0], B.z - pigCorn(h, G, p, a)[1]) > 2)) return; return pigAdd(h, G, [t, 'c', p, a, b, r]); }
    if (k === 'f') { if (R.am[p] < 1 || t - R.lf[p] < PIG.CD - 0.25 || (!ph && t < pigFree(h) - 0.2)) return; return pigAdd(h, G, [t, 'f', p, N(a), N(b), r, pigR2(c)]); }
    if (k === 'w') { if (t - R.lf[p] > 1.5) return; return pigAdd(h, G, [t, 'w', p, a, 0, r]); }
    if (k === 's') { const q = R.sp[a]; if (!q || q.n !== b || t < q.t - 0.3 || R.it[p].length > 1 || (B && Math.hypot(B.x - PIG_P[q.k].x, B.z - PIG_P[q.k].z) > PIG_P[q.k].r + 1.2)) return; return pigAdd(h, G, [t, 's', p, a, b, r]); }
    if (k === 'i') { if (!R.it[p].includes(a) || a === 3 || (a === 4 && (ph || t < pigFree(h) - 0.2)) || (a === 2 && ph)) return; return pigAdd(h, G, [t, 'i', p, a, N(b), r, N(c)]); }
  }
  const pigFree = h => h.R.c0 + (h.R.c0 ? PIG.LOCK : PIG.FIRST); // 鸽子刚落下来：几秒内还不可以掏枪
  function pigHost(G) { // 每 100 毫秒：臭蛋爆、太安静就吓飞、最后老鹰来催、这一回合完了换下一回合
    const h = pig; if (!h || h.rd !== G.rd || G.ph !== 'play') return; const t = pigT(G), n = performance.now(), R = h.R; if (!h.hs) { h.hs = n; bcast({ t: 'pigw', id: me.id, o: h.rd, n: h.log.length }); } if (n - h.hs < (h.solo ? 0 : 800)) return;
    if (t >= 0 && !R.end) { const ph = pigPh(h, t); pigSettle(h, t);
      for (const q of R.bm) if (!q.dn && t >= q.te) { q.dn = 1; if (t - q.te > 2 || ph === 2) continue; if (!R.tu) pigAdd(h, G, [pigR2(t), 'u', q.p, 1, 0, 'u' + q.r]); for (let v = 0; v < G.ids.length; v++) { const b = h.b[v]; if (R.dead[v] || R.end || !b || v === q.p || !pigFoe(G, v, q.p) || Math.hypot(b.x - q.x, b.z - q.z) > PIG.BOOMR || t - R.hz[v] < PIG.INV || h.log.some(e => e[5] === 'b' + v + q.r)) continue; pigAdd(h, G, [pigR2(t), 'h', q.p, v, 2, 'b' + v + q.r]); } }
      if (!ph && !R.tu && t > Math.max(R.c0 + PIG.QUIET - (t > PIG.END[0] ? 10 : 0), 0) + (R.c0 ? 0 : 6)) pigAdd(h, G, [pigR2(t), 'u', 0, 0, 0, '']);
      if (!h.R.tu && t >= PIG.END[2] + 6) pigAdd(h, G, [pigR2(t), 'u', 0, 0, 0, '']);
      if (R.fin && !R.end && t > Math.max(R.tu + PIG.HAWK, (h.hw || 0) + 2.4)) { h.hw = t; let v = -1, s = 1e9; R.dead.forEach((d, p) => { const q = R.dm[p] * 3 + R.hp[p] * 0.5 + pigH(G.seed, p, 91) * 0.3; if (!d && q < s) { s = q; v = p; } }); if (v >= 0) pigAdd(h, G, [pigR2(t), 'h', v, v, 3, '']); } } // 老鹰叼最没有在打的那一只：一定分得出胜负
    if (!h.solo && n - (h.sl || 0) > 1000) { h.sl = n; bcast({ t: 'pigl', id: me.id, o: h.rd, s: Math.max(0, h.log.length - 4), e: h.log.slice(-4), n: h.log.length, hb: 1, x: pigSum(h.log) }); }
    if (R.end && t >= R.end + PIG.REV) { if (n < (h.eg || 0)) return; h.eg = n + 1500; pigNextRound(h, G); }
  }
  function pigNextRound(h, G) {
    const R = h.R, rd = G.rd, K = ['kl', 'dm', 'sh', 'ht', 'wr', 'ct', 'gi', 'sv', 'fs', 'fk', 'po'], add = {}, t1 = R.end, lv = R.dead.map(d => Math.round(d || t1)), fst = R.dead.reduce((a, d, p) => (d && (a < 0 || d < R.dead[a]) ? p : a), -1); for (const k of K) add[k] = R[k].slice(); const win = R.win, by = R.win;
    saveSure(st => {
      const g = st.g; if (!g || st.game !== 'pigeon' || g.v !== PIG.V || g.seed0 !== G.seed0 || g.rd !== rd || g.ph !== 'play') return false; const T = g.tt; for (const k of K) add[k].forEach((v, p) => (T[k][p] = (T[k][p] || 0) + v)); lv.forEach((v, p) => (T.lv[p] = (T.lv[p] || 0) + v)); if (fst >= 0) T.fd[fst] = (T.fd[fst] || 0) + 1; if (by >= 0) g.w[by] = (g.w[by] || 0) + 1; g.lw = win;
      if (g.w[win] >= g.need || rd + 1 >= g.need * 2 + 2) { // 打完了
        g.ph = 'over'; const sc = g.ids.map((_, p) => (g.w[pigTm(g, p)] || 0) * 1000 + (T.kl[p] || 0) * 30 + (T.dm[p] || 0)), o = g.ids.map((_, p) => p).sort((x, y) => sc[y] - sc[x]); g.rank = o.map(p => g.ids[p]); g.facts = pigFacts(g); const wt = pigTm(g, o[0]); if (g.tm) awardTeam(st, g.ids.filter((_, p) => g.tm[p] === wt)); else award(st, g.rank); return;
      }
      // 晚进来的人：下一回合加入（先坐自动补的电脑的位子）
      for (const q of st.players) { if (q.bot || g.ids.includes(q.id) || !(q.id === me.id || (awLive(q.id) && awGv[q.id] >= PIG.V))) continue; const j = g.ids.findIndex(id => { const b = st.players.find(y => y.id === id); return b && b.bot && b.fl; }); if (j >= 0) { const bot = g.ids[j]; g.ids[j] = q.id; st.players = st.players.filter(y => y.id !== bot); } else if (g.ids.length < 8) { g.ids.push(q.id); if (g.tm) { const c = Array.from({ length: g.nt }, (_, i) => g.tm.filter(v => v === i).length); g.tm.push(c.indexOf(Math.min(...c))); } } }
      g.rd = rd + 1; g.seed = Math.floor(Math.random() * 1e9); g.st0 = rNow() + 3600;
    });
  }
  function pigFacts(g) { // 好笑的称号：全部是这一局真的数字。k = 越大越先讲
    const T = g.tt, C = [], n = g.ids.length, top = (L, lo, k, i, nm, f) => { let b = -1; for (let q = 0; q < n; q++) { const v = L[q] || 0; if (v >= lo && (b < 0 || v > (L[b] || 0))) b = q; } if (b >= 0) C.push([i, nm, b, f(b, L[b]), k]); }, V = k => g.ids.map((_, p) => T[k][p] || 0), R = g.rd + 1;
    top(V('kl'), 2, 4, 'gun', '枪王', (b, v) => `打掉 ${v} 只假鸽`); top(V('wr'), 2, 4, 'bird', '鸽子杀手', (b, v) => `${v} 发子弹射去真鸽子`); top(V('fs'), 2, 3, 'bang', '最手痒', (b, v) => `${v} 次第一个开枪，打掉 ${T.fk[b] || 0} 只`); top(V('sh').map((s, p) => (s >= 5 && !T.ht[p] ? s : 0)), 1, 5, 'miss', '人体描边', (b, v) => `开了 ${v} 枪，一只都没中`); top(V('sh').map((s, p) => (s >= 4 ? Math.round((T.ht[p] || 0) / s * 100) : 0)), 50, 3, 'aim', '神枪手', (b, v) => `${v}% 打中`);
    top(V('ct'), 8, 1, 'corn', '大胃王', (b, v) => `吃掉 ${v} 粒玉米`); top(V('sh').map((s, p) => (s ? 0 : (T.ct[p] || 0) + 1)), 1, 4, 'zen', '和平鸽', (b, v) => (v > 1 ? `捡了 ${v - 1} 粒玉米，一枪都没开` : '一枪都没开，纯散步')); top(V('sv'), 1, 3, 'lid', '铁头', (b, v) => `锅盖挡掉 ${v} 枪`); top(V('fd'), 2, 3, 'first', '最快回家', (b, v) => `${v} 次第一个被打掉`); top(V('po'), 3, 3, 'poo', '大便攻击', (b, v) => `当乌鸦捣蛋 ${v} 次`); top(V('lv').map(v => Math.round(v / R)), 45, 1, 'run', '最会躲', (b, v) => `平均活 ${v} 秒`);
    C.forEach((c, i) => (c[4] += pigH(g.seed0, i, 81) * 2)); C.sort((a, b) => b[4] - a[4]); const F = [], us = {}; for (const c of C) if (!us[c[2]] && F.length < 4) { us[c[2]] = 1; F.push(c.slice(0, 4)); } for (const c of C) if (F.length < Math.min(3, n) && !F.some(f => f[1] === c[1])) F.push(c.slice(0, 4)); return F;
  }

  // ───── 身体（自己、电脑、掉线的人）：装的时候跟真鸽子一样的速度、转弯、动作 ─────
  const pigBody = q => ({ x: q ? q.x : 0, z: q ? q.z : 0, a: q ? q.a : 0, v: 0, act: 0, at: 0, nx: 0, sn: -1, sc: 0, gun: 0, hc: -9, buf: [], lag: 0.25, rx: -1e9 });
  function pigBlock(b) { for (const o of PIG_O) { const dx = b.x - o[0], dz = b.z - o[1], r = o[2] + PIG.R, d = Math.hypot(dx, dz); if (d < r) { const k = d > 0.01 ? r / d : 1; b.x = o[0] + (d > 0.01 ? dx * k : r); b.z = o[1] + dz * k; } } b.x = clamp(b.x, -PIG.X, PIG.X); b.z = clamp(b.z, -PIG.Z, PIG.Z); }
  function pigMove(b, want, dt, t, sp, face) { // want = 往哪里走（null 停）；face = 拿着枪：身体对着这个方向，脚可以横着走
    sp = sp || PIG.SP; if (b.act === 6) { if (t < b.at + PIG.HOP) { b.v = PIG.HV; b.x += Math.sin(b.ha) * PIG.HV * dt; b.z += Math.cos(b.ha) * PIG.HV * dt; pigBlock(b); return pigPush(b, dt); } b.act = 0; b.v = 0; }
    if (b.act) { b.v = 0; if (t < b.at + PIG_A[b.act].d) return pigPush(b, dt); } if (want == null && pigAir(b.x)) want = Math.sin(b.a) < 0 ? -1.5708 : 1.5708; /* 空隙中间停不下来，一直飞到对面 */
    if (want == null) { if (face != null) b.a = pigWrap(b.a + clamp(pigWrap(face - b.a), -12 * dt, 12 * dt)); b.v = Math.max(0, b.v - sp / PIG.RA * dt); if (!b.v) return pigPush(b, dt); } else { const d = pigWrap(want - (face != null ? b.ma == null ? want : b.ma : b.a)); if (face != null) { b.a = pigWrap(b.a + clamp(pigWrap(face - b.a), -12 * dt, 12 * dt)); b.ma = want; } else b.a = pigWrap(b.a + clamp(d, -PIG.TR * dt, PIG.TR * dt)); b.v = face != null || Math.abs(d) < 0.9 ? (b.v > sp ? Math.max(sp, b.v - sp / PIG.RA * dt) : Math.min(sp, b.v + sp / PIG.RA * dt)) : Math.max(0, b.v - sp / PIG.RA * dt); }
    const a = face != null ? (b.ma == null ? b.a : b.ma) : b.a; if (face == null) b.ma = null; b.x += Math.sin(a) * b.v * dt; b.z += Math.cos(a) * b.v * dt; pigBlock(b); pigPush(b, dt);
  }
  function pigPush(b, dt) { if (!pigTr) return; const e = PIG_RL + PIG.R; if (Math.abs(b.z) < e) b.z = (b.z < 0 ? -1 : 1) * Math.min(e, Math.abs(b.z) + dt * 8); } // 火车在的时候，铁轨上的推去旁边
  function pigAct(h, G, p, k, t, dir) { const b = h.b[p]; if (!b || !(k > 0) || (k !== 3 && k !== 6 && pigAir(b.x))) return false; if (k === 6) { if (t < b.hc + PIG.HCD) return false; b.hc = t; b.ha = dir == null ? b.a : dir; b.act = 6; b.at = pigR2(t); b.nx = 0; if (!b.gun) b.a = b.ha; return true; } if (b.act && t < b.at + PIG_A[b.act].d) { b.nx = k; return false; } b.act = k; b.at = pigR2(t); b.v = 0; b.cn = 0; return true; }
  function pigActs(h, G, p, t) { // 啄到东西：玉米 = 子弹；在补给点啄三下 = 一个道具
    const b = h.b[p]; if (!b || !b.act) return; const A = PIG_A[b.act], R = h.R; if (b.act === 1 && !b.cn && t >= b.at + A.d * 0.7) { b.cn = 1; if (t >= 0 && !R.dead[p] && !R.end && pigPh(h, t) < 2) { let got = 0; if (R.am[p] < PIG.AM) for (const j of [0, 1, 2]) { const c = pigCorn(h, G, p, j); if (Math.hypot(c[0] - b.x, c[1] - b.z) < 0.55) { got = 1; pigAsk(h, G, p, 'c', j, R.cn[p][j]); break; } } if (!got && R.it[p].length < 2) { const j = R.sp.findIndex(q => q && t >= q.t && pigNear(b, PIG_P[q.k])); if (j >= 0) { const q = R.sp[j]; if (b.sn !== q.n) { b.sn = q.n; b.sc = 0; } b.sc++; if (p === h.mi) pigTick(h, b.sc); if (b.sc >= 3) pigAsk(h, G, p, 's', j, q.n); } } } } if (t >= b.at + A.d) { b.act = 0; if (b.nx) { const n = b.nx; b.nx = 0; pigAct(h, G, p, n, t); } }
  }
  const pigNear = (b, P) => Math.hypot(b.x - P.x, b.z - P.z) < P.r + 0.15;
  function pigFly(b, dx, dz, dt) { const k = 1 - Math.exp(-dt * 4); b.fx = (b.fx || 0) + (dx * 7 - (b.fx || 0)) * k; b.fz = (b.fz || 0) + (dz * 7 - (b.fz || 0)) * k; b.x = clamp(b.x + b.fx * dt, -PIG.X, PIG.X); b.z = clamp(b.z + b.fz * dt, -PIG.Z, PIG.Z); if (Math.hypot(b.fx, b.fz) > 0.4) b.a = pigWrap(b.a + pigWrap(Math.atan2(b.fx, b.fz) - b.a) * k); } // 乌鸦
  const pigDrive = (h, G, p) => { const id = G.ids[p]; if (id === me.id) return true; if (role !== 'host') return false; if (isBot(id)) return true; const b = h.b[p]; return !awLive(id) && performance.now() - (b ? b.rx : -1e9) > PIG.OFF; };
  const pigArr = (h, p, b, t) => [pigR2(t), +b.x.toFixed(2), +b.z.toFixed(2), +b.a.toFixed(3), b.v > 0.2 ? 1 : 0, b.act, b.at, (b.gun ? 1 : 0) + (h.R.dead[p] ? 2 : 0), h.R.ep];
  function pigNet(h, G, p, m, t) { // 别人的位置：先存着，照他送出来的时间慢一点点播
    if (!Array.isArray(m) || m.length < 9 || m.some(v => typeof v !== 'number' || !isFinite(v))) return; let b = h.b[p]; if (!b) b = h.b[p] = pigBody({ x: m[1], z: m[2], a: m[3] }); b.rx = performance.now(); if (m[8] !== h.R.ep || !!(m[7] & 2) !== !!h.R.dead[p]) return; const l = b.buf[b.buf.length - 1]; if (l && m[0] <= l[0]) { if (l[0] - m[0] > 3) b.buf.length = 0; else return; } b.gun = m[7] & 1; b.buf.push(m); if (b.buf.length > 14) b.buf.shift(); const d = clamp(t - m[0], -1, 1.2) + 0.13; if (b.lg == null || d > b.lg) b.lg = d; else b.lg += (d - b.lg) * 0.03;
  }
  function pigGlide(b, t, dt) { // 播：两包中间照时间补，慢多少（lag）慢慢改，看不出来
    const g = clamp(b.lg == null ? 0.25 : b.lg, 0.16, 1.3); if (b.p1) b.lag = g; else b.lag += clamp(g - b.lag, -0.08 * dt, 0.3 * dt); b.p1 = 0; const L = b.buf, T = t - b.lag; if (!L.length) { b.v = 0; if (b.act && t > b.at + PIG_A[b.act].d) b.act = 0; return; }
    while (L.length > 2 && L[1][0] <= T) L.shift(); const p = L[0], q = L[1]; let x = p[1], z = p[2], a = p[3], v = 0;
    if (q && T > p[0]) { const u = clamp((T - p[0]) / (q[0] - p[0]), 0, 1), far = Math.hypot(q[1] - x, q[2] - z) > 3.5; if (far) { x = q[1]; z = q[2]; a = q[3]; } else { x += (q[1] - x) * u; z += (q[2] - z) * u; a = pigWrap(a + pigWrap(q[3] - a) * u); } v = q[4]; const e = T - q[0]; if (e > 0 && q[4] && L.length < 3) { const w = Math.min(0.3, e); const sp = clamp(Math.hypot(q[1] - p[1], q[2] - p[2]) / Math.max(0.05, q[0] - p[0]), 0, 2.6); x += Math.sin(a) * sp * w; z += Math.cos(a) * sp * w; if (e > 0.35) v = 0; } }
    b.x = x; b.z = z; b.a = a; b.v = v ? PIG.SP : 0; let s = null; for (const c of L) if (c[5] && c[6] <= T && (!s || c[6] >= s[6])) s = c; if (s && PIG_A[s[5]] && T < s[6] + PIG_A[s[5]].d) { b.act = s[5]; b.at = s[6] + b.lag; } else b.act = 0;
  }
  // ───── 子弹 ─────
  const pigBar = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1e-6; let m = 1; for (const o of PIG_O) { const r = o[2] * 0.96, fx = o[0] - x0, fz = o[1] - z0, u = clamp((fx * dx + fz * dz) / L / L, 0, 1), ex = x0 + dx * u - o[0], ez = z0 + dz * u - o[1], e = Math.hypot(ex, ez); if (e < r && Math.hypot(fx, fz) > r) { const k = u - Math.sqrt(r * r - e * e) / L; if (k < m && k > -0.01) m = Math.max(0, k); } } if (pigTr && z0 * z1 < 0) m = Math.min(m, Math.max(0, (Math.abs(z0) - PIG_RL) / Math.abs(dz))); return m; }; // 走到哪里会被挡（0–1），1 = 没有挡
  const pigFog = (h, t, x0, z0, x1, z1) => h.R.sm.some(s => t > s.t0 + 0.3 && t < s.te && (() => { const dx = x1 - x0, dz = z1 - z0, u = clamp(((s.x - x0) * dx + (s.z - z0) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x0 + dx * u - s.x, z0 + dz * u - s.z) < PIG.SMR * 0.8; })()); // 中间有烟：看不到
  function pigFire(h, G, p, a, t) { // 开枪：自己这边马上飞出去
    const b = h.b[p], x = b.x + Math.sin(a) * 0.3, z = b.z + Math.cos(a) * 0.3; b.gs = t; const q = { p, x, z, a, d: 0, mine: 1, r: '', t0: performance.now() }; h.bl.push(q); q.r = pigAsk(h, G, p, 'f', x, z, a); pigBang(h, p, x, z, a); return q;
  }
  function pigBullets(h, G, dt, t) {
    for (const q of h.bl) { if (q.x1) { q.dn = 1; continue; } const L = Math.min(PIG.BV * dt, PIG.BR - q.d), nx = q.x + Math.sin(q.a) * L, nz = q.z + Math.cos(q.a) * L; let m = pigBar(q.x, q.z, nx, nz), hit = -1; const w = m < 1;
      if (q.mine) for (const o of h.P) { if (o.hid || o.pi === q.p || (o.pi >= 0 && !pigFoe(G, o.pi, q.p)) || o.up > 0.45) continue; const X = o.x - q.x, Z = o.z - q.z, u = clamp((X * Math.sin(q.a) + Z * Math.cos(q.a)) / (L || 1e-6), 0, 1); if (u < m && Math.hypot(X - Math.sin(q.a) * L * u, Z - Math.cos(q.a) * L * u) < PIG.HIT) { m = u; hit = o.i; } }
      q.x += (nx - q.x) * m; q.z += (nz - q.z) * m; q.d += L * m; if (hit >= 0) { const o = h.P[hit]; q.dn = 1; if (o.pi >= 0) { if (q.r) pigAsk(h, G, q.p, 'h', o.pi, 1); if (q.p === h.mi) h.hm = performance.now(); } else { pigAsk(h, G, q.p, 'w', o.i); pigFx('slap', o.x, o.z, q.p === h.mi); if (q.p === h.mi) pigSnd('wrong', o.x, o.z); } } else if (w) { q.dn = 1; pigFx('wall', q.x, q.z); } else if (q.d >= PIG.BR - 0.01) q.dn = 1; }
    if (h.bl.length) h.bl = h.bl.filter(q => !q.dn);
  }
  function pigLock(h, G, p, a, wide) { // 手机的一点点帮忙：附近角度最近的那只（会算他往哪里跑）→ {k 哪只, a 方向}
    const b = h.b[p], t = h.t; let k = -1, s = 9, A = a; for (const q of h.P) { if (q.hid || q.pi === p || (q.pi >= 0 && !pigFoe(G, q.pi, p))) continue; const dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz); if (d > PIG.BR - 0.5 || d < 0.2) continue; const off = Math.abs(pigWrap(Math.atan2(dx, dz) - a)); if (off > (wide || 0.3) && !(d < 1.2 && off < 0.8)) continue; const v = off * 4 + d * 0.13; if (v >= s || pigBar(b.x, b.z, q.x, q.z) < 0.97 || pigFog(h, t, b.x, b.z, q.x, q.z)) continue; s = v; k = q.i; const T = d / PIG.BV * 0.75; A = Math.atan2(dx + (q.vx || 0) * T, dz + (q.vz || 0) * T); } return { k, a: A };
  }

  // ───── 电脑假鸽：装的时候像鸽子，捡玉米，忍不住就开枪；全飞的时候对枪、躲、捡子弹 ─────
  function pigRoute(b, x, z) { if (pigWalk(b.x, b.z, 0, x, z, 0, 0.08) || Math.hypot(b.x - x, b.z - z) < 0.5) return [[x, z]]; let best = null, bd = 1e9; for (const o of PIG_O) for (let i = 0; i < 10; i++) { const a = i * 0.628, r = o[2] + 0.75, X = o[0] + Math.sin(a) * r, Z = o[1] + Math.cos(a) * r, d = Math.hypot(X - b.x, Z - b.z) + Math.hypot(X - x, Z - z); if (d < bd && pigOk(X, Z, 0.1) && pigWalk(b.x, b.z, 0, X, Z, 0, 0.05) && pigWalk(X, Z, 0, x, z, 0, 0.05)) { bd = d; best = [[X, Z], [x, z]]; } } return best || [[x, z]]; }
  const pigRP = P => { for (let i = 0; i < 20; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * P.r * 0.85, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (pigOk(x, z, 0.1)) return [x, z]; } return [P.x, P.z]; };
  const PIG_SK = [{ no: 0.2, rt: 0.75, hop: 0.12, wait: 1.25, look: 0.3 }, { no: 0.13, rt: 0.5, hop: 0.3, wait: 1, look: 0.5 }, { no: 0.085, rt: 0.32, hop: 0.5, wait: 0.85, look: 0.75 }];
  const pigGs = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
  function pigBot(h, G, p, dt, t) {
    const b = h.b[p], R = h.R, rnd = Math.random, bot = isBot(G.ids[p]), K = PIG_SK[G.diff] || PIG_SK[1], ph = pigPh(h, t), A = b.ai || (b.ai = { q: [], sus: {}, sh: Math.max(t, pigFree(h)) + (5 + rnd() * 20) * K.wait, rt: 0, dn: {}, sd: rnd() < 0.5 ? 1 : -1 });
    if (R.dead[p]) { if (!A.ey || Math.hypot(A.ey[0] - b.x, A.ey[1] - b.z) < 0.8) { A.ey = [(rnd() - 0.5) * 18, (rnd() - 0.5) * 13]; if (bot && t > R.kc[p] && rnd() < 0.3) pigAsk(h, G, p, 'k', Math.floor(rnd() * 3), b.x, b.z); } const d = Math.hypot(A.ey[0] - b.x, A.ey[1] - b.z) || 1; pigFly(b, (A.ey[0] - b.x) / d * 0.6, (A.ey[1] - b.z) / d * 0.6, dt); return; }
    const go = (x, z) => A.q.push(...pigRoute(b, x, z).map(q => ['go', ...q])), corn = () => { let k = null, bd = 1e9; if (R.am[p] < PIG.AM) for (const j of [0, 1, 2]) { const c = pigCorn(h, G, p, j), d = Math.hypot(c[0] - b.x, c[1] - b.z) * (PIG_RL && c[1] * b.z < 0 ? 1.4 : 1); if (d < bd && !pigBan(h, t, b.z, c[1])) { bd = d; k = c; } } return k; };
    if (ph === 1 && bot) { // 对枪
      if (A.fp !== R.nu) { A.fp = R.nu; A.q = []; A.rt = t + K.rt * (0.6 + rnd()); A.tg = -1; } if (t < A.rt - K.rt * 0.5) { pigMove(b, null, dt, t, PIG.RUN); return; }
      let k = -1, bd = 1e9; for (let i = 0; i < G.ids.length; i++) { const q = R.own[i] >= 0 && pigFoe(G, i, p) ? h.P[R.own[i]] : null; if (!q || q.hid) continue; const d = Math.hypot(q.x - b.x, q.z - b.z), see = pigBar(b.x, b.z, q.x, q.z) > 0.97 && !pigFog(h, t, b.x, b.z, q.x, q.z), v = d + (see ? 0 : 6) - (i === A.tg ? 1.5 : 0); if (v < bd) { bd = v; k = i; A.see = see; A.d = d; } } A.tg = k; const q = k >= 0 ? h.P[R.own[k]] : null; let w = null, face = null;
      for (const o of h.bl) if (o.p !== p && pigFoe(G, o.p, p) && !o.sn) { const X = b.x - o.x, Z = b.z - o.z, f = X * Math.sin(o.a) + Z * Math.cos(o.a); if (f > 0 && f < 4 && Math.abs(X * Math.cos(o.a) - Z * Math.sin(o.a)) < 0.6) { o.sn = 1; if (rnd() < K.hop) pigAct(h, G, p, 6, t, o.a + 1.57 * (rnd() < 0.5 ? 1 : -1)); } }
      if (q && R.am[p] > 0 && R.it[p].includes(0) && A.see && A.d > 2.5 && A.d < 6.5 && rnd() < dt * 0.8) pigAsk(h, G, p, 'i', 0, q.x + (rnd() - 0.5) * 1.5, q.z + (rnd() - 0.5) * 1.5); if (R.hp[p] === 1 && R.it[p].includes(1) && A.see && rnd() < dt) pigAsk(h, G, p, 'i', 1, b.x, b.z);
      if (q && R.am[p] > 0) { b.gun = 1; face = Math.atan2(q.x - b.x, q.z - b.z); if (A.see && A.d < PIG.BR - 1.5) { if (rnd() < dt * 0.9) A.sd = -A.sd; const e = A.d > 5.5 ? 0.6 : A.d < 2.6 ? 2.4 : 1.5; w = face + A.sd * e; if (t > A.rt && t > R.lf[p] + PIG.CD && !(b.act === 6)) { A.rt = t + K.rt * (0.5 + rnd() * 1.2); const T = A.d / PIG.BV * 0.8; pigFire(h, G, p, Math.atan2(q.x + (q.vx || 0) * T - b.x, q.z + (q.vz || 0) * T - b.z) + pigGs() * K.no * 1.5, t); } } else { const r = pigRoute(b, q.x, q.z)[0]; w = Math.atan2(r[0] - b.x, r[1] - b.z); } }
      else { b.gun = 0; const c = corn(); if (c) { if (Math.hypot(c[0] - b.x, c[1] - b.z) < 0.4) { if (!b.act) pigAct(h, G, p, 1, t); } else { const r = pigRoute(b, ...c)[0]; w = Math.atan2(r[0] - b.x, r[1] - b.z); } } else if (q) w = Math.atan2(b.x - q.x, b.z - q.z); } pigMove(b, w, dt, t, PIG.RUN, face); return;
    }
    if (ph === 1) { b.gun = 0; pigMove(b, null, dt, t); return; } // 掉线的人：站着
    for (const f of h.fe) { if (f.te > t) break; if (t - f.te > 1.8 || A.dn[f.h] || !/[rs]/.test(f.k)) continue; A.dn[f.h] = 1; if (Math.hypot(b.x - f.x, b.z - f.z) > f.R) continue; if (f.k === 'r') { if (rnd() < 0.6) { A.q = []; go(clamp(f.x + rnd() * 2 - 1, -9, 9), clamp(f.z + rnd() * 2 - 1, -7, 7)); A.q.push(['act', 1], ['act', 1]); } } else if (rnd() < 0.85) A.q.unshift(['til', t + 0.1 + rnd() * 0.7], ['act', 3]); }
    if (bot && t > A.sh && t > pigFree(h) && !R.end && !b.act && !(A.q[0] && A.q[0][0] === 'aim')) { // 忍不住了
      if (R.it[p].includes(4) && R.am[p] > 1 && rnd() < 0.6) { pigAsk(h, G, p, 'i', 4); A.sh = t + 9; } else if (R.am[p] >= 2 + (t < 25 ? 1 : 0)) { let k = -1, s = -1; for (const q of h.P) { if (q.hid || q.pi === p || (q.pi >= 0 && !pigFoe(G, q.pi, p))) continue; const d = Math.hypot(q.x - b.x, q.z - b.z); if (d > 6.5 || d < 1 || pigBar(b.x, b.z, q.x, q.z) < 0.97) continue; const v = (A.sus[q.i] || 0) + rnd() * 0.8 - d * 0.05; if (v > s) { s = v; k = q.i; } } if (k >= 0) A.q = [['aim', k, t + 0.35 + rnd() * 0.5]]; else A.sh = t + 2; } else A.sh = t + 3 + rnd() * 4; }
    if (!A.q.length) { const mix = () => { const r = rnd(); return r < 0.5 ? 1 : r < 0.66 ? 4 : r < 0.78 ? 2 : r < 0.9 ? 5 : 3; }, r = rnd(), c = bot && t >= 0 && r < 0.62 ? corn() : null, sp = bot && r > 0.86 && R.it[p].length < 2 && t > 0 ? R.sp.find(q => t >= q.t && !pigBan(h, t, b.z, PIG_P[q.k].z)) : null;
      if (c) { go(...c); A.q.push(['act', 1]); if (rnd() < 0.5) A.q.push(['act', mix()]); A.q.push(['til', 0, 0.2 + rnd() * 1.1]); } else if (sp) { const P = PIG_P[sp.k]; if (!pigNear(b, P)) go(...pigRP(P)); for (let i = 0; i < 3; i++) { A.q.push(['act', 1]); if (rnd() < 0.3) A.q.push(['til', 0, rnd() * 0.5]); } A.q.push(['til', 0, 0.3 + rnd() * 1.4]); }
      else { let x = 0, z = 0; for (let i = 0; i < 20; i++) { const a = rnd() * 6.283, r = 1.5 + rnd() * 4; x = b.x + Math.sin(a) * r; z = b.z + Math.cos(a) * r; if (pigOk(x, z, 0.1) && !(PIG_G && x > PIG_G[0] - 0.3 && x < PIG_G[1] + 0.3) && !pigBan(h, t, b.z, z)) break; x = b.x; z = b.z; } if (Math.hypot(x - b.x, z - b.z) > 0.5) go(x, z); for (let i = Math.floor(rnd() * 3); i >= 0; i--) A.q.push(['act', mix()]); A.q.push(['til', 0, 0.2 + rnd() * 1.2]); } }
    const s = A.q[0]; let w = null, face = null; if (b.act) { pigMove(b, null, dt, t); return; } b.gun = s[0] === 'aim' ? 1 : 0;
    if (s[0] === 'go') { const d = Math.hypot(s[1] - b.x, s[2] - b.z); if (d < 0.16 || (A.st = (A.st || 0) + dt) > 9) { A.q.shift(); A.st = 0; } else w = Math.atan2(s[1] - b.x, s[2] - b.z); }
    else if (s[0] === 'til') { if (!s[1]) s[1] = t + s[2]; if (t >= s[1]) A.q.shift(); } else if (s[0] === 'act') { if (!b.v) { A.q.shift(); pigAct(h, G, p, s[1], t); } }
    else if (s[0] === 'aim') { const q = h.P[s[1]]; if (!q || q.hid) A.q.shift(); else { face = Math.atan2(q.x - b.x, q.z - b.z); if (t > s[2] && R.am[p] > 0) { A.q = []; A.sh = t + 20; pigFire(h, G, p, face + pigGs() * K.no, t); } } }
    pigMove(b, w, dt, t, 0, face);
  }
  function pigClue(h, G, e) { // 电脑的怀疑：附近有人一直去啄同一粒、去补给点（跟真人看到的差不多）
    if (role !== 'host' || !/[cs]/.test(e[1])) return; const K = PIG_SK[G.diff] || PIG_SK[1], p = e[2], o = h.R.own[p], q = h.P[o]; if (!q || q.hid) return; for (let i = 0; i < G.ids.length; i++) { const b = h.b[i], A = b && b.ai; if (i === p || !A || h.R.dead[i] || !isBot(G.ids[i]) || Math.hypot(q.x - b.x, q.z - b.z) > 5 || Math.random() > K.look * 0.5) continue; A.sus[o] = (A.sus[o] || 0) + 0.45; const r = h.P[Math.floor(Math.random() * PIG.N)]; if (r.i !== o) A.sus[r.i] = (A.sus[r.i] || 0) + 0.4; }
  }

  // ───── 每一格 ─────
  function pigStep(h, G, dt, t) {
    const R = h.R, n = G.ids.length; pigTr = pigTrain(h, t) ? 1 : 0; pigSettle(h, t); const ph = pigPh(h, t);
    for (let p = 0; p < n; p++) {
      let b = h.b[p]; if (!b) { const o = R.own[p] >= 0 ? R.own[p] : R.ow[p]; b = h.b[p] = pigBody(o >= 0 && h.npc[o] ? pigNpcAt(h, o, Math.min(t, -0.5), {}) : { x: 0, z: 3, a: 0 }); }
      if (!pigDrive(h, G, p)) { if (b.dr) { b.dr = 0; b.ai = null; } if (ph !== 2 || R.dead[p]) pigGlide(b, t, dt); continue; } if (!b.dr) { b.dr = 1; b.buf.length = 0; b.lg = null; if (b.act) b.act = 0; }
      if (ph === 2 && !R.dead[p]) { b.gun = 0; b.act = b.nx = 0; b.v = 0; continue; } // 大家一起飞上去、换位置、飞下来
      if (R.end && !R.dead[p]) { b.gun = 0; pigMove(b, null, dt, t); if (!b.act) pigAct(h, G, p, 3, t); else if (t >= b.at + PIG_A[b.act].d) b.act = 0; continue; }
      if (G.ids[p] === me.id) pigMine(h, G, b, dt, t); else pigBot(h, G, p, dt, t); if (!R.dead[p]) pigActs(h, G, p, t);
    }
    pigBullets(h, G, dt, t);
  }
  const pigStick = h => { const K = h.keys, j = h.joy; let x = (K.d ? 1 : 0) - (K.a ? 1 : 0), y = (K.s ? 1 : 0) - (K.w ? 1 : 0); if (j && Math.hypot(j.x, j.y) > 0.2) { x = j.x; y = j.y; } const m = Math.hypot(x, y), s = Math.sin(h.yaw), c = Math.cos(h.yaw); return [m, -s * y - c * x, -c * y + s * x]; }; // 往前 = (s, c)，画面右边 = (-c, s)
  function pigMine(h, G, b, dt, t) { // 我：摇杆照镜头的方向
    const [m, dx, dz] = pigStick(h), R = h.R; if (R.dead[h.mi]) { const k = m > 1 ? 1 / m : 1; if (!(h.vw >= 0)) pigFly(b, dx * k, dz * k, dt); return; } const ph = pigPh(h, t), w = m > 0.2 && t > -0.5 ? Math.atan2(dx, dz) : null; h.aim = -1; if (b.gun) { const q = pigLock(h, G, h.mi, h.yaw); h.aim = q.k; h.aa = q.a; if (!R.am[h.mi] && !h.bl.some(q => q.p === h.mi) && t > (b.gs || 0) + 0.35) b.gun = 0; if (h.hold === 9 && t > (b.gs || -9) + PIG.CD + 0.06) pigShootMe(h, G, b, t); } else if (h.hold === 1 && !b.act && t > 0) pigAct(h, G, h.mi, 1, t);
    pigMove(b, w, dt, t, ph === 1 ? PIG.RUN : 0, b.gun ? (h.aim >= 0 ? h.aa : h.yaw) : null);
  }
  const pigBul = h => Math.max(0, h.R.am[h.mi] - h.pend.filter(q => q.k === 'f').length); // 还有几发（刚射出去、房主还没确认的先扣）
  function pigShootMe(h, G, b, t) { const ph = pigPh(h, t); if (ph === 2 || h.R.end || t < (b.gs || -9) + PIG.CD || b.act === 6) return; if (!pigBul(h)) { sfx.err && sfx.err(); return pigSay('没子弹了，去啄发亮的玉米', 'hot'); } if (!ph && t < pigFree(h)) return pigSay('鸽子刚落下来，先装一下'); b.act = 0; const q = h.aim >= 0 ? h.aa : h.yaw; b.a = q; fx.vib(25); h.kick = performance.now(); pigFire(h, G, h.mi, q, t); }
  function pigMain() { const h = pig, G = pigG(); if (!h || !G || h.mi < 0 || G.ph !== 'play') return; const t = pigT(G), b = h.b[h.mi]; if (!b) return; if (h.R.dead[h.mi]) return pigCrow(0); if (t < 0) return; if (b.gun) return pigShootMe(h, G, b, t); pigAct(h, G, h.mi, 1, t); }
  function pigGun() { const h = pig, G = pigG(); if (!h || !G || h.mi < 0) return; const t = pigT(G), R = h.R, b = h.b[h.mi]; if (!b || R.end || t < 0) return; if (R.dead[h.mi]) return pigCrow(1); if (b.gun) { b.gun = 0; return; } if (pigPh(h, t) === 2) return; if (!pigBul(h)) return pigSay('还没有子弹，先啄发亮的玉米', 'hot'); if (!pigPh(h, t) && t < pigFree(h)) return pigSay(`${Math.ceil(pigFree(h) - t)} 秒后才可以掏枪`); b.gun = 1; b.act = b.nx = 0; fx.vib(30); pigSnd('rack', b.x, b.z, 1); }
  function pigFake() { const h = pig, G = pigG(); if (!h || !G || h.mi < 0) return; const t = pigT(G); if (h.R.dead[h.mi]) return pigWatch(1); if (t < 0 || h.b[h.mi].gun) return; h.fk = ((h.fk || 0) + 1 + Math.floor(Math.random() * 2)) % 4; pigAct(h, G, h.mi, [5, 3, 4, 2][h.fk], t); } // 装：自己挑一个自然的动作
  function pigHop() { const h = pig, G = pigG(); if (!h || !G || h.mi < 0) return; const t = pigT(G), b = h.b[h.mi]; if (h.R.dead[h.mi]) return pigCrow(2); if (t < 0 || h.R.end || pigPh(h, t) === 2) return; const [m, dx, dz] = pigStick(h); if (pigAct(h, G, h.mi, 6, t, m > 0.2 ? Math.atan2(dx, dz) : b.gun ? h.yaw : b.a)) { pigSnd('flap', b.x, b.z); fx.vib(15); } }
  function pigItem(j) { const h = pig, G = pigG(); if (!h || !G || h.mi < 0) return; const t = pigT(G), R = h.R, p = h.mi, k = R.it[p][j], b = h.b[p], ph = pigPh(h, t); if (k == null || R.dead[p] || R.end || t < 0 || ph === 2 || t - (h.it || -9) < 0.5) return; if (k === 3) return pigSay('锅盖会自动帮你挡一枪', 'ok'); if (k === 2 && ph) return pigSay('鸽子不在，面包留着等一下丢'); if (k === 4 && ph) return pigSay('鸽子已经飞走了'); if (k === 4 && t < pigFree(h)) return pigSay('鸽子刚落下来，等一下'); h.it = t; const q = h.aim >= 0 ? h.P[h.aim] : null, d = k === 1 ? 0 : k === 0 ? 4.2 : 4.5; let x = b.x + Math.sin(h.yaw) * d, z = b.z + Math.cos(h.yaw) * d; if (k === 0) { const l = q || (() => { const o = pigLock(h, G, p, h.yaw, 0.5); return o.k >= 0 && ph ? h.P[o.k] : null; })(); if (l && Math.hypot(l.x - b.x, l.z - b.z) < 7) { x = l.x + (l.vx || 0) * 0.6; z = l.z + (l.vz || 0) * 0.6; } } pigAsk(h, G, p, 'i', k, x, z); fx.vib(30); }
  function pigCrow(k) { const h = pig, G = pigG(); if (!h || !G) return; const t = pigT(G), R = h.R, p = h.mi; if (!R.dead[p] || R.end) return; if (h.vw >= 0) { h.vw = -1; h.cj = 1; return; } if (t < R.kc[p] || t - (h.gt || -9) < 0.6) return; h.gt = t; const b = h.b[p]; pigAsk(h, G, p, 'k', k, b.x, b.z); fx.vib(25); }
  function pigWatch(d) { const h = pig, G = pigG(); if (!h || !G) return; const L = [-1]; h.R.dead.forEach((x, p) => x || L.push(p)); const i = L.indexOf(h.vw == null ? -1 : h.vw); h.vw = L[(i + d + L.length) % L.length]; h.cj = 1; } // 观战：-1 = 自己当乌鸦
  function pigPoses(h, G, t, dt) { // 全部鸽子这一格的样子（真的假的走同一条路）
    const P = h.P, R = h.R, o = h.o1 || (h.o1 = {}), ph = pigPh(h, t); for (let i = 0; i < PIG.N; i++) { const q = P[i], pi = h.by[i]; let s, b; q.pi = pi; q.gun = 0; if (pi >= 0) { b = h.b[pi]; if (!b) { q.hid = 1; continue; } o.x = b.x; o.z = b.z; o.a = b.a; if (ph === 2) { o.mv = o.act = o.ap = o.up = 0; const e = t - R.tf; if (R.nx) { if (e > 1.05) { q.hid = 1; continue; } pigRise(o, e * 1.35, i); } else { const d = R.ld[pi], f = d ? t - d[0] : 0; if (f < 0) { q.hid = 1; continue; } if (d && f < PIG_FD) pigFall(o, d, f, i); } s = o; } else { o.mv = b.v > 0.2 ? 1 : 0; o.up = pigAir(b.x); o.act = b.act && t < b.at + PIG_A[b.act].d ? b.act : 0; o.ap = o.act ? clamp((t - b.at) / PIG_A[b.act].d, 0, 1) : 0; if (o.act === 6) { o.up = Math.max(o.up, 0.95 * Math.sin(o.ap * 3.1416)); o.mv = 0; } q.gun = b.gun; s = o; } } else s = pigNpcAt(h, i, t, o); if (!s) { q.hid = 1; continue; }
      const x = s.x, z = s.z, d = Math.hypot(x - q.x, z - q.z); if (q.hid || d > 1.2) { q.px = q.pz = 0; q.vx = q.vz = 0; } else { q.ph += d * 8.5; if (dt > 0) { const k = 1 - Math.exp(-dt * 9); q.vx = (q.vx || 0) + (clamp((x - q.x) / dt, -6, 6) - (q.vx || 0)) * k; q.vz = (q.vz || 0) + (clamp((z - q.z) / dt, -6, 6) - (q.vz || 0)) * k; } } q.hid = 0; q.x = x; q.z = z; q.a = s.a; q.mv = s.mv; if (s.act && s.act !== q.act) q.nw = s.act; q.act = s.act; q.ap = s.ap; q.up = s.up || 0; }
    const mi = h.mi >= 0 ? h.R.own[h.mi] : -1, k = 1 - Math.exp(-dt * 7); for (const q of P) q.ox = q.oz = 0; // 站太近：看起来推开一点点（只是画面）
    for (let i = 0; i < P.length; i++) { const a = P[i]; if (a.hid) continue; for (let j = i + 1; j < P.length; j++) { const b = P[j]; if (b.hid) continue; let dx = b.x - a.x, dz = b.z - a.z; if (dx > 0.5 || dx < -0.5 || dz > 0.5 || dz < -0.5) continue; const d = Math.hypot(dx, dz); if (d >= 0.5) continue; if (d < 0.02) { dx = 0.02; dz = 0; } const f = (0.5 - d) / Math.max(d, 0.02) * 0.5, u = i === mi ? 0 : j === mi ? 2 : 1, v = j === mi ? 0 : i === mi ? 2 : 1; a.ox -= dx * f * u; a.oz -= dz * f * u; b.ox += dx * f * v; b.oz += dz * f * v; } }
    for (const q of P) { q.px += (clamp(q.ox, -0.4, 0.4) - q.px) * k; q.pz += (clamp(q.oz, -0.4, 0.4) - q.pz) * k; }
  }
  function pigRound(h, G) { // 换回合（或刚打开）：新的记录、新的位置
    h.rd = G.rd; h.mi = G.ids.indexOf(me.id); h.log = []; h.b = []; h.pend = []; h.hk = {}; h.bl = []; h.hw = 0; h.eg = 0; h.hs = h.hs ? performance.now() - 800 : 0; h.vw = -1; h.pl = []; h.feed = []; h.say = h.big = null; h.ls = null; h.pps = 0; h.spl = -9; h.aim = -1; h.cf = null; h.kick = 0; h.dz = 0; pigRebuild(h, G); if (h.mi >= 0) { const q = pigNpcAt(h, h.R.own[h.mi], -0.5, {}); if (q) { h.yaw = Math.atan2(-q.x, -q.z) || 0; h.pit = 0.42; } }
  }
  function pigFrame() {
    const h = pig, G = pigG(); if (!h || !G) return; if (G.ph === 'play' && h.rd !== G.rd) pigRound(h, G); const now = performance.now(), raw = Math.min(0.5, (now - h.last) / 1000), dt = Math.min(0.12, raw), t = pigT(G); if (now - h.last > 1200) h.wk = t; h.last = now; h.t = t; if (h.mk3) pig3Step(h);
    if (G.ph === 'play') { const n = Math.max(1, Math.ceil(dt / 0.034)); for (let i = 0; i < n; i++) pigStep(h, G, dt / n, t - dt + dt * (i + 1) / n); } pigPoses(h, G, t, dt);
    if (!h.solo && G.ph === 'play') {
      if (h.mi >= 0 && now - h.sm > 95) { h.sm = now; bcast({ t: 'pigm', id: me.id, o: h.rd, b: pigArr(h, h.mi, h.b[h.mi], t) }); }
      if (role === 'host' && now - h.sb > 110) { h.sb = now; const L = []; for (let p = 0; p < G.ids.length; p++) if (p !== h.mi && h.b[p] && h.b[p].dr) L.push([p, ...pigArr(h, p, h.b[p], t)]); if (L.length) bcast({ t: 'pigb', id: 'b', o: h.rd, b: L }); }
      for (const q of h.pend) if (now - q.at > (q.k === 'h' || q.k === 'f' ? 350 : 700)) { q.at = now; if (++q.n > (q.k === 'h' || q.k === 'f' ? 3 : 6)) q.no = 1; else bcast({ t: 'pigq', id: me.id, o: h.rd, r: q.r, k: q.k, a: q.a, b: q.b, c: q.c }); } h.pend = h.pend.filter(q => !q.no);
    }
    if (role !== 'host') h.hs = 0; rel.put('pigeon:' + h.key + ':' + h.rd, () => ({ l: h.log, b: h.b.map(b => b && [pigR2(b.x), pigR2(b.z), pigR2(b.a)]), y: +h.yaw.toFixed(2) })); pigHear(h, G, t);
    if (h.noDraw) return; pigDraw(G, dt, raw, t); if (now - h.hud > 80) { h.hud = now; pigHud(G, t); }
  }
  function pigCover() { const h = pig, G = pigG(); if (!G) return 0; return G.ph === 'over' ? ((h.ov = (h.ov || 0) + 1) > 3 && h.r3 ? -1 : 60) : 10; }

  // ───── 发生的事：声音、字、特效 ─────
  const pigSay = (s, c, ms) => { const h = pig; if (!h) return; h.say = { s, c: c || '', t: performance.now() + (ms || 1900) }; h.hud = 0; }, pigBig = (s, d, c, ms) => { const h = pig; if (!h) return; h.big = { s, d, c: c || '', t: performance.now() + (ms || 2000) }; h.hud = 0; };
  function pigTick(h, n) { sfx.eat(n * 2); fx.vib(15); if (n < 3) pigSay(`再啄 ${3 - n} 下拿道具`, 'ok', 1400); }
  const pigUs = {}, pigUse1 = k => { pigUs[k] = (pigUs[k] || 0) + 1; }; // 每粒按钮用过几次：用熟了就不再写字
  function pigBang(h, p, x, z, a) { pigSnd('shot', x, z, 1); const r = h.r3; if (r && r.fx) r.fx.spark(x + Math.sin(a) * 0.35, 0.5, z + Math.cos(a) * 0.35, { n: 5, c: 0xffd95a }); }
  const pigFeed = (a, b, k) => { const h = pig; h.feed.unshift({ a, b, k, t: performance.now() }); h.feed.length = Math.min(3, h.feed.length); };
  function pigLive(h, G, e) {
    const [t, k, p, a, b] = e, R = h.R, mi = h.mi, nm = i => pigNm(G, i), at = i => { const q = R.own[i] >= 0 ? h.P[R.own[i]] : null; return q && !q.hid ? q : h.b[i] || { x: 0, z: 0 }; }, me1 = p === mi, now = performance.now(); pigClue(h, G, e);
    if (k === 'c') { if (me1) { sfx.coin ? sfx.coin() : sfx.ok(); fx.vib(20); h.gotc = now; const q = at(p); pigFx('corn', q.x, q.z); } }
    else if (k === 'f') { if (!h.bl.some(q => q.mine && q.p === p && now - q.t0 < 1500) && !(h.b[p] && h.b[p].dr)) { h.bl.push({ p, x: a, z: b, a: e[6], d: 0, mine: 0, t0: now }); pigBang(h, p, a, b, e[6]); } if (R.fr === p && R.tu === t) pigUpFx(h, G, p); }
    else if (k === 'u') pigUpFx(h, G, a ? p : -1);
    else if (k === 's') { const u = e.x, P = PIG_P[e.y]; h.pl[e.y] = now; pigPop(e.y); pigSnd(P.sn || P.k, P.x, P.z, 1); if (me1) { sfx.ok(); fx.vib([20, 30, 20]); pigSay(`拿到${PIG_IT[u].n}`, 'ok'); h.goti = now; } }
    else if (k === 'i') { if (a === 0) pigSnd('throw', b, e[6]); else if (a === 1) { pigSnd('smoke', b, e[6], 1); } else if (a === 2) pigSnd('throw', b, e[6]); else if (a === 4) { pigSnd('yell', at(p).x, at(p).z, 1); pigUpFx(h, G, p); } }
    else if (k === 'h') {
      const v = h.b[a], q = e.x >= 2 ? h.P[R.ow[a]] || v : at(a); h.bl = h.bl.filter(o => !(o.p === p && !o.mine)); if (!q) return; if (e.x === 1) { pigFx('lid', q.x, q.z); pigSnd('lid', q.x, q.z, 1); if (a === mi) pigSay('锅盖挡掉一枪', 'ok'); else if (me1) pigSay('被锅盖挡住了', 'hot'); return; }
      pigFx(e.x >= 2 ? 'pop' : 'hit', q.x, q.z); pigSnd(e.x >= 2 ? 'pop' : 'hit', q.x, q.z, 1); if (me1 && b !== 3) { h.hm = now; h.stop = now + 60; fx.vib(e.x >= 2 ? 90 : 40); } if (a === mi) { h.hurt = now; const s = at(p); h.ha = b === 3 ? null : Math.atan2(s.x - q.x, s.z - q.z); fx.vib([50, 30, 50]); }
      if (e.x >= 2) { pigFeed(b === 3 ? '老鹰' : nm(p), nm(a), b); if (v) { v.buf.length = 0; v.fx = v.fz = 0; v.act = 0; v.ai = null; v.gun = 0; v.x = q.x; v.z = q.z; } if (a === mi) { h.by1 = b === 3 ? -1 : p; h.hold = 0; h.vw = -1; h.cj = 1; sfx.die(); pigBig('你被打掉了', b === 3 ? '老鹰把你叼走了' : `${esc(nm(p))} 干的。你变成乌鸦，去捣乱！`, 'bad', 2600); } else if (me1 && b !== 3) pigBig(`打掉 ${esc(nm(a))}`, '', 'ok', 1300); }
      if (e.x === 3) { h.slow = now; h.lastv = [q.x, q.z]; const w = R.win, mine = mi >= 0 && pigTm(G, mi) === w; setTimeout(() => { if (pig !== h || !h.R.end) return; if (mine) { sfx.win(); } else sfx.big(); pigBig(G.tm ? `${PIG_TN[w]}赢了这一回合` : mine ? '你赢了这一回合' : `${esc(nm(w))} 赢了这一回合`, '', mine ? 'ok' : '', 3200); }, 1300); }
    }
    else if (k === 'k') { pigSnd(a ? 'eagle' : 'poo', b, e[6], a ? 1 : 0); if (!a) { const q = mi >= 0 && R.own[mi] >= 0 ? h.P[R.own[mi]] : null; (h.pq = (h.pq || []).filter(o => t - o[0] < 2)).push([t, b, e[6]]); if (q && !q.hid && Math.hypot(q.x - b, q.z - e[6]) < 1.6) setTimeout(() => { if (pig === h && !h.R.dead[mi]) { h.spl = performance.now(); pigSnd('uncle', q.x, q.z, 1); fx.vib(60); } }, 650); } }
  }
  function pigUpFx(h, G, by) { // 全飞的那一下
    const now = performance.now(); h.upt = now; if (h.mi >= 0) fx.vib([40, 40, 90]); const fin = h.R.fin; pigBig(fin ? '鸽子不回来了' : '全飞了', fin ? '最后决战，剩一只为止' : '还在地上的都是人', 'hot', 2000); pigSnd('burst', 0, 0, 1); const b = h.mi >= 0 && h.b[h.mi]; pigFx('feather', b ? b.x : 0, b ? b.z : 0); if (by >= 0 && by !== h.mi && h.R.tu) pigFeed(pigNm(G, by), '', 9);
  }
  function pigHear(h, G, t) { // 倒数、附近鸽子的声音
    if (G.ph !== 'play') return; const R = h.R, ph = pigPh(h, t), now = performance.now(); for (const f of h.fe) { if (f.te > t) break; if (f.sn || t - f.te > 0.5) continue; f.sn = 1; if (f.k === 't') pigSnd('train', 0, 0, 1); else if (f.k === 'g') pigSnd('wind', 0, 0, 1); else if (f.k === 's') pigSnd('flock', f.x, f.z, 1); } for (const q of R.bm) if (!q.fx && t >= q.te) { q.fx = 1; if (t - q.te < 1) { pigFx('boom', q.x, q.z); pigSnd('boom', q.x, q.z, 1); h.upt = now; } } for (const q of R.sm) if (t < q.te && t > q.t0 && now - (q.fx || 0) > 420) { q.fx = now; pigFx('smoke', q.x, q.z); }
    const s = t < 0 ? Math.ceil(-t) : ph === 1 && !R.fin ? 100 + Math.ceil(R.tf - t) : 0; if (s !== h.ls) { h.ls = s; if ((s > 0 && s <= 3) || (s > 100 && s <= 103)) { sfx.tick(); if (s > 100) pigBig(String(s - 100), '鸽子要回来了', '', 950); } else if (!s && h.lsx) sfx.go(); h.lsx = s; } if (h.pph !== ph) { if (ph === 2) pigSnd('flock', 0, 0, 1); if (ph === 0 && h.pph === 2 && !R.end) pigSay('大家都换了位置，重新装', 'ok', 2200); h.pph = ph; }
    const b = h.mi >= 0 ? h.b[h.mi] : null; for (const q of h.P) if (q.nw) { const k = q.nw; q.nw = 0; if (q.hid || !b || q.up > 0.5) continue; const d = Math.hypot(q.x - b.x, q.z - b.z); if (q.pi === h.mi ? 0 : d > 5 || now - (h.an || 0) < 240) continue; if (q.pi !== h.mi) h.an = now; if (k < 5) pigSnd(['', 'peck', 'coo', 'flap', 'tilt'][k], q.x, q.z); }
  }

  // ───── 图标（自己画的，同一种粗细）─────
  const PIG_IC = {
    peck: '<path d="M4 15c0-4 3-7 7-7 2 0 3-3 5.500-3 2 0 3.500 1.500 3.500 3.500L23 10l-3.200.8C19.500 15 16 18 11.500 18H2z"/><path d="M9 18v3M13 18v3" class="l"/>', gun: '<path d="M3 12.500C3 9 8 6.500 13.500 6.500S22 9 22 11s-3 4.500-8.500 4.500S3 15.500 3 12.500z"/><path d="M7 15.500 5.500 21h3.800l1.700-5z"/><path d="M8 8.500v7M11.500 7.500v8M15 7v8.300M18.500 8v6" class="d"/>', shoot: '<circle cx="12" cy="12" r="7.500" class="l"/><path d="M12 1.500v6M12 16.500v6M1.500 12h6M16.500 12h6" class="l"/><circle cx="12" cy="12" r="2.200"/>',
    fake: '<path d="M20.500 3C12 3.500 6 8.500 5.500 16l-2.500 5 1.500.7 2.300-4.500C14 17.500 19.500 12 20.500 3z"/><path d="M6.500 17 15 8.500M9 14.500l4.500.2M11 12.300l4.500-.1" class="d"/>', hop: '<path d="M12 13C9 6.500 5 4.500 1.500 5c.3 6 4 10.500 9 11.500l1.500 4 1.500-4c5-1 8.700-5.500 9-11.500C19 4.500 15 6.500 12 13z"/>', bomb: '<path d="M11 6.500c4.800 0 8 4 8 8.200S15.700 22 11 22s-8-3-8-7.300 3.200-8.200 8-8.200z"/><path d="M13.500 7c.5-3 2.500-4 5-3.500" class="l"/><path d="m19.500 1 .8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>', smoke: '<path d="M6.500 19a4.500 4.500 0 0 1-.6-9 6 6 0 0 1 11.400-1.300A5.200 5.200 0 0 1 17 19z"/>', bread: '<path d="M4 17.500C1.500 15 3 11 7.500 8S17 3.500 19.800 6.200s1 7-3.500 10.300S6.500 20 4 17.500z"/><path d="m8 9.500 3 3.500M12 7l3 3.500M15.800 5.500l2.700 3" class="d"/>',
    lid: '<path d="M2 17a10 10 0 0 1 20 0z"/><path d="M1 18.500h22v2H1z"/><circle cx="12" cy="5" r="2"/>', yell: '<path d="M3 9.500h4L17 4v16L7 14.500H3zM6.500 15.500h3L11 21H8z"/><path d="M19.500 8.500c1.800 2 1.800 5 0 7" class="l"/>', poo: '<path d="M12 2.500c1 3-3 3.500-2.500 6.500-3 .3-4 3-2.700 4.700C4 14 3 16.500 4 18.600 5 20.800 8 21.500 12 21.500s7-.7 8-2.900c1-2.100 0-4.600-2.800-4.900 1.300-1.700.3-4.400-2.700-4.700C15 6 13.500 5 12 2.500z"/>', scare: '<path d="M12 2.500 14.500 8l6-1.500-2.700 5.300L23 15l-6 1 .5 6-5.500-3.500L6.500 22 7 16l-6-1 5.200-3.200L3.500 6.500l6 1.500z"/>', rice: '<path d="M6 6c2.500-1 4 .5 3.500 3S7 12.500 5 11 4 7 6 6zM16 4c2.300-.5 3.700 1.200 2.800 3.500s-3.300 2.700-4.600 1S14 4.500 16 4zM11 14c2.500-.5 4 1.300 3 3.700s-3.700 2.700-5 1S9 14.500 11 14zM19 14c1.800 0 2.600 1.600 1.700 3.200s-2.900 1.600-3.600.2.100-3.400 1.900-3.400z"/>',
    eye: '<path d="M12 5C6.500 5 2.700 9 1 12c1.700 3 5.500 7 11 7s9.300-4 11-7c-1.700-3-5.500-7-11-7zm0 11.300a4.300 4.300 0 1 1 0-8.600 4.300 4.300 0 0 1 0 8.600z"/><circle cx="12" cy="12" r="2"/>', bird: '<path d="M3 14c0-4 3-6.500 6.500-7C11 6.700 12 3 15.500 3 18 3 19.500 5 19.500 7l3 1.300-3.100.9C19 15 15.500 18 10.500 18H1z"/><path d="M9 18v3.500M12.500 18v3.500" class="l"/>', corn: '<path d="M12 2.500c3.500 0 5 4 5 8.500s-1.700 9-5 9-5-4.500-5-9 1.500-8.500 5-8.500z"/><path d="M9.500 5.500v12M12 3v16M14.500 5.500v12M7.500 9h9M7.300 13h9.400" class="d"/>', heart: '<path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z"/>',
  };
  const pigIc = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${PIG_IC[k] || PIG_IC.bird}</svg>`, PIG_FI = { bang: 'scare', miss: 'shoot', aim: 'shoot', zen: 'fake', first: 'hop', run: 'hop' };
  const PIG_TC = ['#39b6ff', '#ff8a3c', '#b6e34a'], PIG_TN = ['蓝队', '橙队', '绿队'];

  // ───── 画面上的字和按钮 ─────
  function pigHud(G, t) {
    const cv = $('#pigCv'); if (!cv) return; const h = pig, now = performance.now(), R = h.R, p = h.mi, on1 = p >= 0, dead = on1 && R.dead[p] > 0, play = G.ph === 'play', ph = pigPh(h, t), E = h.el || (h.el = {}), el = q => (E[q] && E[q].isConnected ? E[q] : (E[q] = $(q))), txt = (q, s) => { const e = el(q); if (e && e._s !== s) { e._s = s; e.textContent = s; } }, htm = (q, s) => { const e = el(q); if (e && e._s !== s) { e._s = s; e.innerHTML = s; } }, cls = (q, c, v) => { const e = typeof q === 'string' ? el(q) : q; if (e && e.classList.contains(c) !== !!v) e.classList.toggle(c, !!v); };
    if (!play) return; const left = Math.max(0, Math.ceil(PIG.END[2] - Math.max(0, t))); txt('#pigTime', R.fin ? '决战' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`); cls('#pigTop', 'hot', R.fin || ph === 1); txt('#pigLeft', String(R.dead.filter(d => !d).length));
    { htm('#pigWin', G.tm ? [...Array(G.nt).keys()].map(i => `<i style="color:${PIG_TC[i]}">${G.w[i] || 0}</i>`).join('<u>:</u>') : on1 ? `<small>赢</small><i>${G.w[p] || 0}</i><u>/</u><i class="o">${G.need}</i>` : `<small>第</small><i>${G.rd + 1}</i><small>回合</small>`); }
    cls(cv, 'dead', dead); cls(cv, 'pre', t < 0); cls(cv, 'end', R.end > 0); cls(cv, 'mix', ph === 2);
    const B = h.big && h.big.t > now ? h.big : null; let bg = B ? `<div class="${B.c}"><h4>${B.s}</h4>${B.d ? `<p>${B.d}</p>` : ''}</div>` : ''; if (t < 0) { const c = Math.ceil(-t), T = G.tm && on1 ? G.ids.map((_, i) => i).filter(i => i !== p && G.tm[i] === G.tm[p]).map(i => esc(pigNm(G, i))).join('、') : ''; bg = `<div><h4>${c <= 3 ? c : G.rd ? `第 ${G.rd + 1} 回合` : '你是假的鸽子'}</h4><p>${G.tm && on1 ? `<b style="color:${PIG_TC[G.tm[p]]}">${PIG_TN[G.tm[p]]}</b>${T ? `　队友 ${T}` : ''}` : on1 ? '混在鸽群里，不要被认出来' : '下一回合你就加入'}</p></div>`; } { const q = el('#pigBig'), o = q && q._s; htm('#pigBig', bg); if (q && o !== bg) { const a = cv.getBoundingClientRect(), r = q.getBoundingClientRect(); h.bgr = bg ? [r.top - a.top, r.bottom - a.top] : null; } } // 大字占的地方：名字要避开
    let tip = ''; const S1 = h.say && h.say.t > now ? h.say : null; if (S1) tip = `<div class="${S1.c}">${S1.s}</div>`; else if (!B && t >= 0 && !R.end && on1) { if (dead) tip = h.vw >= 0 ? `<div>正在看 ${esc(pigNm(G, h.vw))}</div>` : (pigUs.crow || 0) < 2 ? '<div>飞到别人头上捣乱</div>' : ''; else if (ph === 1) tip = R.am[p] ? '' : '<div class="hot">没子弹：躲起来，或者去捡玉米</div>'; else if (!ph && (pigUs.round || 0) < 3) { const n = R.am[p]; tip = n < 2 ? `<div>走到发亮的玉米，按${pigIc('peck')}</div>` : t < pigFree(h) ? '' : !h.b[p].gun ? `<div>看出谁是人？按${pigIc('gun')}</div>` : '<div>一开枪，鸽子就全飞</div>'; } } htm('#pigTip', tip);
    htm('#pigFeed', h.feed.filter(f => now - f.t < 4200).map(f => (f.k === 9 ? `<div><b>${esc(f.a)}</b> 先动手</div>` : `<div><b>${esc(f.a)}</b>${pigIc(f.k === 2 ? 'bomb' : 'gun')}<b class="x">${esc(f.b)}</b></div>`)).join(''));
    if (!on1 || !el('#pigMain')) return; const b = h.b[p], gun = b && b.gun, n = pigBul(h), fr = !ph && t < pigFree(h);
    if (!h.upr && t > 1) { h.upr = 1; pigUse1('round'); } htm('#pigHp', dead ? '' : Array.from({ length: PIG.HP }, (_, i) => `<i class="${i < R.hp[p] ? 'on' : ''}">${pigIc('heart')}</i>`).join('')); htm('#pigAm', dead ? '' : Array.from({ length: PIG.AM }, (_, i) => `<i class="${i < n ? 'on' : ''}">${pigIc('corn')}</i>`).join('')); txt('#pigAn', String(n)); cls('#pigAn', 'no', !n); cls('#pigAn', 'pop', now - (h.gotc || -9999) < 300); cls('#pigSt', 'off', dead);
    const ic = (q, k, s, u) => { const e = el(q); if (!e) return; const v = k + (s && (pigUs[u || k] || 0) < 2 ? s : ''); if (e._k !== v) { e._k = v; e.innerHTML = pigIc(k) + (s && (pigUs[u || k] || 0) < 2 ? `<small>${s}</small>` : ''); } }, cd = (q, v) => { const e = el(q); if (e && e._c !== v) { e._c = v; e.style.setProperty('--cd', v); } }, cv1 = dead ? clamp((R.kc[p] - t) / PIG.KCD, 0, 1).toFixed(2) : 0;
    if (dead) { ic('#pigMain', h.vw >= 0 ? 'bird' : 'poo', h.vw >= 0 ? '当乌鸦' : '大便', 'crow'); ic('#pigGun', 'scare', '吓鸽子', 'crow'); ic('#pigHop', 'rice', '丢米', 'crow'); ic('#pigFake', 'eye', '看别人', 'eye'); } else { ic('#pigMain', gun ? 'shoot' : 'peck', gun ? '射' : '啄'); ic('#pigGun', 'gun', gun ? '收枪' : '掏枪'); ic('#pigHop', 'hop', '飞一下'); ic('#pigFake', 'fake', '装一下'); }
    cls('#pigMain', 'red', gun && !dead); cls('#pigMain', 'on1', !dead && !gun && !!h.nearC); cls('#pigGun', 'lit', !dead && !gun && n > 0 && !fr && ph !== 2); cls('#pigGun', 'dim', !dead && !gun && (!n || fr)); cls('#pigFake', 'dim', !dead && (gun || ph === 1)); cd('#pigMain', cv1); cd('#pigGun', dead ? cv1 : 0); cd('#pigHop', dead ? cv1 : b ? clamp((b.hc + PIG.HCD - t) / PIG.HCD, 0, 1).toFixed(2) : 0);
    for (const j of [0, 1]) { const k = dead ? null : R.it[p][j], e = el('#pigI' + j); cls(e, 'on', k != null); if (k != null) { ic('#pigI' + j, PIG_IT[k].k, PIG_IT[k].n); cls(e, 'dim', (k === 2 && ph) || (k === 4 && (ph || fr))); cls(e, 'auto', k === 3); } }
  }

  // ───── 样式：一种底色、一种圆角、两种重点色（玉米黄、开枪红）─────
  (() => { const s = document.createElement('style'); s.textContent = `
#pigCv{overflow:hidden;background:#8ecbe6;user-select:none;-webkit-user-select:none;touch-action:none;--ink:#1c1630;--gl:rgba(28,22,48,.58);--go:#ffc43d;--rd:#ff5a43}
#pigCv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}#pigCv canvas.pig2d{z-index:2;pointer-events:none}#pigCv canvas.pig3d{z-index:1}
#pigCv svg{width:1em;height:1em;fill:currentColor;display:block}#pigCv svg .l{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}#pigCv svg .d{fill:none;stroke:rgba(28,22,48,.5);stroke-width:1.1;stroke-linecap:round}
.pig-hud{position:absolute;inset:0;z-index:4;pointer-events:none;color:#fff;font-variant-numeric:tabular-nums;font-weight:800}
.pig-top{position:absolute;left:50%;top:calc(8px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;align-items:center;height:38px;border-radius:19px;background:var(--gl);transition:background .2s}.pig-top.hot{background:rgba(196,48,44,.86)}
.pig-top>div{display:flex;align-items:center;justify-content:center;gap:5px;min-width:60px;font-size:16px}.pig-top svg{font-size:17px}.pig-top b{min-width:68px;text-align:center;font:900 21px/1 var(--fd)}.pig-top i{font-style:normal;font:900 18px/1 var(--fd)}.pig-top i.o{opacity:.75}.pig-top u{text-decoration:none;opacity:.5}.pig-top small{font-size:13px;opacity:.85}
.pig-tip{position:absolute;left:50%;top:calc(54px + env(safe-area-inset-top));transform:translateX(-50%);width:max-content;max-width:88%}.pig-tip div{display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:19px;background:var(--gl);font-size:14px;line-height:1.3;animation:pigIn .18s ease-out both}.pig-tip svg{font-size:19px;color:var(--go)}.pig-tip .hot{background:rgba(196,48,44,.86)}.pig-tip .ok{color:#ffe49a}
.pig-big{position:absolute;left:0;right:0;top:25%;transform:translateY(-50%);text-align:center}.pig-big>div{padding:9px 14px 11px;background:linear-gradient(90deg,transparent,rgba(28,22,48,.78) 22%,rgba(28,22,48,.78) 78%,transparent)}.pig-big h4{margin:0;font:900 38px/1.1 var(--fd);animation:pigPop .22s ease-out both}.pig-big p{margin:5px 0 0;font-size:15px}.pig-big .hot h4{color:var(--go);font-size:46px}.pig-big .bad h4{color:#ff9a88}.pig-big .ok h4{color:#ffe49a}
.pig-feed{position:absolute;right:calc(10px + env(safe-area-inset-right));top:calc(96px + env(safe-area-inset-top));display:flex;flex-direction:column;align-items:flex-end;gap:3px;font-size:12.5px;text-shadow:0 1px 2px rgba(28,22,48,.9)}.pig-feed div{display:flex;align-items:center;gap:5px}.pig-feed b{max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pig-feed .x{opacity:.7}.pig-feed svg{font-size:15px;color:var(--go)}
.pig-st{position:absolute;left:calc(14px + env(safe-area-inset-left));bottom:calc(140px + env(safe-area-inset-bottom));padding:7px 10px;border-radius:16px;background:var(--gl)}.pig-st.off{display:none}.pig-st i{display:block;font-size:20px;color:rgba(255,255,255,.2)}#pigHp{display:flex;gap:4px}#pigHp i.on{color:#ff6d5c}.pig-st .am{display:flex;align-items:center;gap:6px;margin-top:3px}#pigAn{min-width:27px;text-align:center;font:900 40px/1 var(--fd);color:var(--go)}#pigAn.no{color:rgba(255,255,255,.55)}#pigAn.pop{animation:pigPop .25s ease-out}#pigAm{display:grid;grid-template-columns:repeat(3,18px)}#pigAm i.on{color:var(--go)}
.pig-look{position:absolute;inset:0;z-index:3;touch-action:none}.pig-jz{position:absolute;left:0;bottom:0;width:46%;height:46%;z-index:4;touch-action:none}
.pig-pad{position:absolute;inset:auto 0 0 0;z-index:5;height:0;pointer-events:none;transition:opacity .25s}.pre .pig-pad,.mix .pig-pad,.end .pig-pad{opacity:.35}
.pig-joy{pointer-events:auto;position:absolute;left:calc(14px + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom));width:112px;height:112px;border-radius:50%;background:rgba(28,22,48,.26);box-shadow:inset 0 0 0 2px rgba(255,255,255,.28);touch-action:none}.pig-joy b{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:rgba(255,255,255,.88);pointer-events:none}
.pig-b{pointer-events:auto;position:absolute;right:calc(var(--x) + env(safe-area-inset-right));bottom:calc(var(--y) + env(safe-area-inset-bottom));width:54px;height:54px;padding:0;border:0;border-radius:50%;background:var(--gl);color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.3);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:inherit;line-height:1;overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent;transition:opacity .2s,background .15s}
.pig-b svg{font-size:25px;position:relative;z-index:1}.pig-b small{font-size:10.5px;font-weight:800;position:relative;z-index:1;white-space:nowrap}.pig-b::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(20,12,34,.68) calc(var(--cd,0)*1turn),transparent 0)}.pig-b.on2{transform:scale(.92)}.pig-b.dim{opacity:.42}.pig-b.lit{color:var(--go)}
#pigMain{--x:16px;--y:20px;width:86px;height:86px;background:rgba(255,255,255,.92);color:var(--ink);box-shadow:0 2px 10px rgba(28,22,48,.3)}#pigMain svg{font-size:40px}#pigMain.on1{background:var(--go)}#pigMain.red{background:var(--rd);color:#fff}
#pigGun{--x:112px;--y:22px}#pigFake{--x:100px;--y:86px}#pigHop{--x:34px;--y:118px}#pigI0{--x:20px;--y:184px}#pigI1{--x:84px;--y:156px}#pigI0,#pigI1{display:none;border-radius:16px;width:50px;height:50px}#pigI0.on,#pigI1.on{display:flex}.pig-b.auto{color:var(--go)}
@keyframes pigIn{from{opacity:0;transform:translateY(-5px)}}@keyframes pigPop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1)}}
.pig-end{z-index:8}.pig-end h3{margin-bottom:2px}.pig-end .erow small{font-weight:700;opacity:.75}.pig-tt{display:grid;gap:8px;margin-top:12px;text-align:left}.pig-tt div{display:flex;gap:11px;align-items:center;font-size:14px;line-height:1.35}.pig-tt span{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:21px;background:#ffc43d;color:#1c1630}.pig-tt p{margin:0}.pig-tt b{font-weight:900}.pig-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px}
@media (max-width:340px){.pig-b{width:50px;height:50px}#pigMain{--x:12px;--y:16px;width:78px;height:78px}#pigGun{--x:98px;--y:16px}#pigFake{--x:88px;--y:74px}#pigHop{--x:26px;--y:104px}#pigI0{--x:14px;--y:164px}#pigI1{--x:74px;--y:138px}.pig-joy{width:100px;height:100px}.pig-st{left:10px;bottom:calc(122px + env(safe-area-inset-bottom));padding:5px 7px}#pigHp{gap:2px}#pigHp i{font-size:16px}#pigAm{display:none}#pigAn{font-size:34px;min-width:52px}.pig-end .erow b{text-align:right}.pig-end .erow small{display:block}.pig-end .erow>span{white-space:nowrap}.pig-big h4{font-size:32px}.pig-big .hot h4{font-size:38px}}
@media (orientation:landscape) and (max-height:560px){.pig-big{top:25%}.pig-big h4{font-size:32px}.pig-big .hot h4{font-size:36px}.pig-feed{top:calc(10px + env(safe-area-inset-top))}.pig-st{bottom:calc(136px + env(safe-area-inset-bottom))}.pig-jz{width:40%;height:64%}#pigMain{--x:22px;--y:16px}#pigGun{--x:118px;--y:16px}#pigFake{--x:106px;--y:80px}#pigHop{--x:42px;--y:112px}#pigI0{--x:180px;--y:16px}#pigI1{--x:168px;--y:74px}}
@media (prefers-reduced-motion:reduce){#pigCv *{animation-duration:.01s!important;animation-iteration-count:1!important}}
`; document.head.appendChild(s); })();

  // ───── 开始 / 结束 / 登记 ─────
  function pigStop() { const h = pig; if (!h) return; cancelAnimationFrame(h.raf); window.removeEventListener('keydown', h.kd); window.removeEventListener('keyup', h.ku); window.removeEventListener('pointerup', h.pu); window.removeEventListener('pointercancel', h.pu); if (h.mk3) { h.r3 = h.mk3.r; h.mk3 = null; } if (h.r3) pig3Quit(h); pig = null; }
  function pigSetup(V) {
    const g = V.g, key = pigKey(V.gid, g); if (pig && pig.key === key) return pig; pigStop();
    const h = (pig = { key, canvas: document.createElement('canvas'), keys: {}, joy: null, hold: 0, yaw: Math.PI, pit: 0.42, last: performance.now(), hud: 0, sm: 0, sb: 0, wk: -99, t: 0, hs: 0, solo: !g.ids.some(id => !isBot(id) && id !== me.id) && !P().some(p => !isBot(p.id) && p.id !== me.id), P: Array.from({ length: PIG.N }, (_, i) => ({ i, x: 0, z: 0, a: 0, ph: i * 1.7, px: 0, pz: 0, hid: 1, act: 0, ap: 0, mv: 0, pi: -1, v: [0, 0, 0, 0, 0, 0, 0, 0, 0] })) });
    h.canvas.className = 'pig2d'; pigRound(h, g); const old = rel.get('pigeon:' + key + ':' + g.rd); if (old && Array.isArray(old.l)) { h.log = old.l; h.log.length && pigRebuild(h, g); pigSettle(h, pigT(g)); (old.b || []).forEach((q, p) => { if (q && g.ids[p]) h.b[p] = pigBody({ x: q[0], z: q[1], a: q[2] }); }); if (old.y != null) h.yaw = old.y; h.wk = pigT(g); } else if (pigT(g) > 2) { h.nb = 1; h.wk = pigT(g); }
    if (g.old && g.old.length && role === 'host') setTimeout(() => pig === h && pigSay(`${g.old.map(esc).join('、')} 的网页是旧版，重开网页就能加入`, 'hot', 5000), 300);
    const MV = { w: 1, a: 1, s: 1, d: 1 }, AR = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }; h.kd = e => { let k = (e.key || '').toLowerCase(); if (/^(input|textarea)$/i.test((e.target || {}).tagName || '')) return; k = AR[k] || k; if (MV[k]) h.keys[k] = 1; if (e.repeat) return; if (k === 'q' || k === 'f') pigGun(); if (k === 'e' || k === 'r') pigFake(); if (k === 'shift') pigHop(); if (k === '1' || k === '2') pigItem(+k - 1); if (k === ' ' || k === 'enter') { e.preventDefault(); pigMain(); } }; h.ku = e => { const k = (e.key || '').toLowerCase(); delete h.keys[AR[k] || k]; };
    h.pu = e => { if (pig !== h) return; if (h.jp === e.pointerId) { h.jp = null; h.joy = null; const j = $('#pigJoy'), k = $('#pigKnob'); if (k) k.style.transform = ''; if (j) j.style.transform = ''; } if (h.lp === e.pointerId) h.lp = null; if (h.hp === e.pointerId) { h.hp = null; h.hold = 0; } };
    window.addEventListener('keydown', h.kd); window.addEventListener('keyup', h.ku); window.addEventListener('pointerup', h.pu); window.addEventListener('pointercancel', h.pu);
    const loop = () => { if (pig !== h) return; const n = performance.now(), cov = pigCover(); if (cov < 0 || n - (h.tk || 0) < cov) { h.raf = requestAnimationFrame(loop); return; } h.tk = n; try { pigFrame(); } catch (e) { if (!h.err) console.error(e); h.err = 1; } if (pig === h) h.raf = requestAnimationFrame(loop); }; h.raf = requestAnimationFrame(loop); if (!h.solo) pigWant(h);
    if (!window.__pigNo3d) cmLoad3().then(ok => { if (pig === h) { if (ok) pig3Init(); else h.no3d = 1; } }); else h.no3d = 1; return h;
  }
  let pigLast = -1; const pigOld = L => L.filter(p => !isBot(p.id) && p.id !== me.id && awLive(p.id) && !(awGv[p.id] >= PIG.V)); // 谁的网页还是旧版
  GAMES.pigeon = {
    icon: '🕊️', name: '谁是假鸽', sub: '混在鸽群里捡子弹，一开枪真鸽子全飞，剩下的都是人', tags: ['动作', '派对'], color: '#3f78b5', min: 1, max: 8, chips: false, full: true, fresh: 3, born: '2027-01-02',
    how: `<p>地上有一群鸽子，<b>你们几个是假的</b>。走慢慢、低头啄，不要被认出来。</p>
<p><b>子弹：</b>去啄发亮的玉米，一粒一发，最多 6 发。发亮只有你自己看得到。</p>
<p><b>开枪：</b>认出谁是人就掏枪射他。枪一响，真鸽子全部飞走，<b>还在地上的都是人</b>，大家开始对枪。中三枪就没了。躲在摊子、喷泉后面，子弹打不到；飞一下可以闪开。</p>
<p><b>鸽子回来：</b>大约 9 秒后鸽子飞下来，大家位置全部换过，重新装。越到后面鸽子越少。</p>
<p><b>道具：</b>冒光的地方啄三下拿一个。臭蛋会爆；烟雾弹挡住视线；面包引鸽子过去；锅盖自动挡一枪；吓一跳不用开枪也让鸽子全飞。</p>
<p><b>没了：</b>变成乌鸦去捣乱，或者看别人打。剩最后一只（一队）赢这一回合。</p>`,
    fb: g => `${(PIG_M[g.map || 0] || PIG_M[0]).n}，${g.tm ? g.nt + ' 队' : '各打各'}，${g.ids.length} 只，第 ${g.rd + 1} 回合${pig && g.ph === 'play' ? ` 第 ${Math.round(pigT(g))} 秒${pig.r3 ? '，3D' : '，2D'}` : ''}`,
    defaults: { map: -1, mode: 0, need: 2, fill: 5, diff: 1 },
    settings(V) { const o = gopt(V, 'pigeon'), seg = (k, L, v) => `<div class="seg">${L.map(([a, t]) => `<button class="${+v === a ? 'on' : ''}" data-opt="pigeon:${k}:${a}">${t}</button>`).join('')}</div>`, od = pigOld(V.players); return `<label>怎样玩</label>${seg('mode', [[0, '各打各'], [2, '两队'], [3, '三队']], o.mode)}<label>人数</label>${seg('fill', [[0, '只有真人'], [4, '补到 4'], [5, '5'], [6, '6'], [8, '8']], o.fill)}<label>先赢几回合</label>${seg('need', [[1, '1'], [2, '2'], [3, '3']], o.need)}<label>地图</label>${seg('map', [[-1, '随机'], ...PIG_M.map((m, i) => [i, m.n])], o.map)}<label>电脑多厉害</label>${seg('diff', [[0, '迷糊'], [1, '普通'], [2, '眼尖']], o.diff)}${od.length ? `<p class="hint">${od.map(p => esc(p.name)).join('、')} 的网页是旧版，要重开网页才能玩。</p>` : ''}`; },
    start(st, ids) {
      const o = gopt(st, 'pigeon'), od = new Set(pigOld(st.players).map(p => p.id)), old = ids.filter(id => od.has(id)).map(id => (st.players.find(p => p.id === id) || {}).name || ''); ids = ids.filter(id => !od.has(id)).slice(0, 8); let fill = [0, 4, 5, 6, 8].includes(+o.fill) ? +o.fill : 5; const hum = ids.filter(id => !isBot(id)).length; if (!fill) { ids = ids.filter(id => !isBot(id) || !(st.players.find(q => q.id === id) || {}).fl); if (ids.length < 2) fill = 4; } let k = 0; const used = new Set(st.players.map(p => p.name)), cut = []; ids = ids.filter(id => { const p = st.players.find(q => q.id === id); if (!p || !p.bot || !p.fl || (hum < fill && ids.length <= fill)) return true; cut.push(id); return false; }); st.players = st.players.filter(q => !(q.bot && q.fl && !ids.includes(q.id))); // 上一局自动补的电脑：用不到就请走
      while (ids.length < Math.max(2, fill)) { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true, fl: 1 }); ids.push(id); }
      const pv = st.g && Array.isArray(st.g.ids) && st.g.st0 && st.g.seed0 ? +st.g.map || 0 : pigLast, L = [0, 1, 2].filter(i => i !== pv), map = [0, 1, 2].includes(+o.map) ? +o.map : L[Math.floor(Math.random() * L.length)], mode = +o.mode, nt = mode === 3 && ids.length > 4 ? 3 : 2; pigLast = map; let tm = null; if ((mode === 2 || mode === 3) && ids.length > 2) { const sh = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]), q = [...sh(ids.map((_, i) => i).filter(i => !isBot(ids[i]))), ...sh(ids.map((_, i) => i).filter(i => isBot(ids[i])))], f = Math.floor(Math.random() * nt); tm = []; q.forEach((p, i) => (tm[p] = (f + i) % nt)); } // 真人先平均分，再分电脑
      const seed = Math.floor(Math.random() * 1e9), tt = {}; for (const k of ['kl', 'dm', 'sh', 'ht', 'wr', 'ct', 'gi', 'sv', 'fs', 'fk', 'po', 'lv', 'fd']) tt[k] = []; return { v: PIG.V, map, ids, tm, nt: tm ? nt : 0, seed0: seed, seed, rd: 0, need: [1, 2, 3].includes(+o.need) ? +o.need : 2, w: [], tt, diff: [0, 1, 2].includes(+o.diff) ? +o.diff : 1, ph: 'play', st0: rNow() + 7000, facts: [], rank: [], ...(old.length ? { old } : {}) };
    },
    view: st => st.g, stop: pigStop,
    onMsg(m) {
      const h = pig, G = pigG(); if (!h || !G || h.key !== pigKey(S.gid, G) || G.ph !== 'play' || m.o !== h.rd || h.rd !== G.rd) return; const host = role === 'host', t = pigT(G), pi = G.ids.indexOf(m.id);
      if (m.t === 'pigm') { if (pi >= 0 && pi !== h.mi) pigNet(h, G, pi, m.b, t); }
      else if (m.t === 'pigb') { if (host || !Array.isArray(m.b)) return; for (const r of m.b) { const p = r[0]; if (!G.ids[p]) continue; if (p !== h.mi) pigNet(h, G, p, r.slice(1), t); else if (h.nb && r[9] === h.R.ep) { h.nb = 0; const b = h.b[p] || (h.b[p] = pigBody()); b.x = +r[2] || 0; b.z = +r[3] || 0; b.a = +r[4] || 0; h.cj = 1; } } }
      else if (m.t === 'pigq') { if (host && pi >= 0 && typeof m.k === 'string') pigDo(h, G, pi, m.k, +m.a || 0, +m.b || 0, +m.c || 0, String(m.r || '').slice(0, 8)); }
      else if (m.t === 'pigw') { if (host) { const s = clamp(m.n | 0, 0, h.log.length); bcast({ t: 'pigl', id: me.id, o: h.rd, s, e: h.log.slice(s, s + 80), n: h.log.length }); } else if (m.id === S.hostId && h.log.length > (m.n | 0)) bcast({ t: 'pigt', id: me.id, o: h.rd, s: m.n | 0, e: h.log.slice(m.n | 0, (m.n | 0) + 80) }); }
      else if (m.t === 'pigt') { if (host && h.hs && performance.now() - h.hs < 2500 && Array.isArray(m.e)) pigTake(h, G, m.s | 0, m.e, 0); }
      else if (m.t === 'pigl') { if (host || !Array.isArray(m.e) || (m.id && m.id !== S.hostId)) return; /* 刚解锁的旧房主还以为自己是房主：不听 */ pigTake(h, G, m.s | 0, m.e, 1); if (m.x != null && h.log.length === m.n && pigSum(h.log) !== m.x) pigWant(h, 1); if (h.log.length < m.n) pigWant(h); if (h.log.length > m.n) { const n = performance.now(); if (!h.lg) h.lg = n; else if (n - h.lg > 3000) { h.lg = 0; h.log.length = m.n | 0; pigRebuild(h, G); } } else h.lg = 0; }
    },
    render(V) {
      const g = V.g; if (!g || g.v !== PIG.V) { pigStop(); return { html: `<div class="cv"><div class="wait">谁是假鸽改版了。请房主重开网页，再开一局</div>${role === 'host' ? '<button class="btn" id="pigLobby">回大厅</button>' : ''}</div>`, bind() { on('pigLobby', lobby.toLobby); } }; }
      const inG = g.ids.includes(V.you), done = g.ph === 'over', T = g.tt, wt = done ? pigTm(g, g.ids.indexOf(g.rank[0])) : -1, mine = done && inG && pigTm(g, g.ids.indexOf(V.you)) === wt;
      const end = done ? `<div class="endcard pig-end"><h3>${g.tm ? `${PIG_TN[wt]}赢了` : mine ? '你是最后一只鸽子' : `${esc(pname(g.rank[0]))} 赢了`}</h3><p class="sub">${g.rd + 1} 回合，${PIG_M[g.map].n}</p>${g.rank.map((id, n) => { const i = g.ids.indexOf(id); return `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${n}"><span class="rk">${n + 1}</span>${avatar(id, 'sm')}<span>${g.tm ? `<i class="pig-dot" style="background:${PIG_TC[g.tm[i]]}"></i>` : ''}${esc(pname(id))}</span><b>${g.tm ? '' : `赢 ${g.w[i] || 0} 回合 <small>`}${g.tm ? '<small>' : ''}打掉 ${T.kl[i] || 0} 只，打中 ${T.ht[i] || 0} 枪</small></b></div>`; }).join('')}<div class="pig-tt">${(g.facts || []).map(f => `<div><span>${pigIc(PIG_FI[f[0]] || f[0])}</span><p><b>${esc(f[1])}　${esc(pname(g.ids[f[2]]))}</b><br>${esc(f[3])}</p></div>`).join('')}</div><div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="pigAgain">再来一局</button><button class="btn" id="pigLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const B = (k, l) => `<button class="pig-b" id="${k}" aria-label="${l}"></button>`, pad = !done && inG ? `<div class="pig-look" id="pigLook"></div><div class="pig-jz" id="pigJz"></div><div class="pig-pad"><div class="pig-joy" id="pigJoy"><b id="pigKnob"></b></div>${B('pigMain', '啄 / 射')}${B('pigGun', '掏枪')}${B('pigFake', '装')}${B('pigHop', '飞')}${B('pigI0', '道具')}${B('pigI1', '道具')}</div>` : '';
      const hud = done ? '' : `<div class="pig-hud"><div class="pig-top" id="pigTop"><div>${pigIc('bird')}<span id="pigLeft"></span></div><b id="pigTime"></b><div id="pigWin"></div></div><div class="pig-tip" id="pigTip"></div><div class="pig-feed" id="pigFeed"></div><div class="pig-big" id="pigBig"></div>${inG ? '<div class="pig-st" id="pigSt"><div id="pigHp"></div><div class="am"><b id="pigAn"></b><div id="pigAm"></div></div></div>' : ''}</div>`;
      return {
        html: `<div class="cv ${done ? 'done' : ''}" id="pigCv">${pad}${hud}${end}</div>`,
        bind() {
          const s = pigSetup(V), cv = $('#pigCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.el = null; s.hud = 0; on('pigAgain', lobby.start); on('pigLobby', lobby.toLobby); hostLoop('pigeon', pigHost, 100);
          const j = $('#pigJoy'); if (j) { const z = $('#pigJz'), mv = e => { const b = j.getBoundingClientRect(), R = b.width * 0.34, dx = e.clientX - b.left - b.width / 2, dy = e.clientY - b.top - b.height / 2, d = Math.hypot(dx, dy), k = Math.min(1, R / (d || 1)); $('#pigKnob').style.transform = `translate(${dx * k}px,${dy * k}px)`; s.joy = d > 6 ? { x: dx / d * Math.min(1, d / R), y: dy / d * Math.min(1, d / R) } : { x: 0, y: 0 }; }, dn = (e, o) => { e.preventDefault(); if (s.jp != null) return; try { o.setPointerCapture(e.pointerId); } catch {} s.jp = e.pointerId; mv(e); };
            j.onpointerdown = e => dn(e, j); z.onpointerdown = e => { if (s.jp == null) { const b = j.getBoundingClientRect(), r = b.width / 2; j.style.transform = `translate(${Math.max(r + 4, e.clientX) - b.left - r}px,${Math.min(innerHeight - r - 4, e.clientY) - b.top - r}px)`; } dn(e, z); }; j.onpointermove = z.onpointermove = e => { if (s.jp === e.pointerId) mv(e); }; }
          const L = $('#pigLook'); if (L) { L.onpointerdown = e => { e.preventDefault(); try { L.setPointerCapture(e.pointerId); } catch {} s.lp = e.pointerId; s.lx = e.clientX; s.ly = e.clientY; }; L.onpointermove = e => { if (s.lp !== e.pointerId) return; pigLook(s, e.clientX - s.lx, e.clientY - s.ly); s.lx = e.clientX; s.ly = e.clientY; }; }
          const tap = (q, f, hold) => { const b = $(q); if (b) b.onpointerdown = e => { e.preventDefault(); sfx.unlock(); pigUse1(s.mi >= 0 && s.R.dead[s.mi] ? (q === '#pigFake' ? 'eye' : 'crow') : { '#pigMain': s.b[s.mi] && s.b[s.mi].gun ? 'shoot' : 'peck', '#pigGun': 'gun', '#pigFake': 'fake', '#pigHop': 'hop' }[q] || 'item'); f(e); if (hold) { s.hp = e.pointerId; s.hold = s.b[s.mi] && s.b[s.mi].gun ? 9 : 1; } b.classList.add('on2'); setTimeout(() => b.classList.remove('on2'), 130); }; }; tap('#pigMain', pigMain, 1); tap('#pigGun', pigGun); tap('#pigFake', pigFake); tap('#pigHop', pigHop); tap('#pigI0', () => pigItem(0)); tap('#pigI1', () => pigItem(1));
          if (done && fx.once('pigDone:' + g.seed0)) { if (mine) { sfx.big(); fx.confetti(); } else sfx.win(); }
        },
      };
    },
  };
  const pigLook = (s, dx, dy) => { s.yaw = pigWrap(s.yaw - dx * 0.0085); s.pit = clamp(s.pit + dy * 0.005, 0.08, 1.15); }; // 手往右 = 看右边，手往下 = 看下面
