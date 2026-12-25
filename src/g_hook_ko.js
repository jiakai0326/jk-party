  // ═══ g_hook_ko.js · 勾勾乐「最后一击」═══
  // 只有决定整场的那一下击倒才播（单挑赛 = 决赛那一下）：勾死的 → 链子把人拉过来；打死的 → 从打中那一拳接着演：拳头顶着肚子停一下、往上一挑打飞、跟着跳上去。然后跳起来转 360 度，一脚从上面劈下去，砸进地里。
  // 谁赢、几分在 gouDie 那一刻已经存好；这里只是每支手机自己照 g.fk 演一遍，所以谁走了、锁屏、点掉都不影响结果。
  // 一切都是「第几秒」的函数（gouKoS / gouKoCam / gouKoPose）：掉格不会乱，测试也能停在任何一秒看。
  // 单位：1 = 人物身高（GOU_CH）；x = 往被打的人那边，y = 高，z = 旁边；(0,0,0) = 砸下去的那一点。
  const GKO = { LEAP: 0.94, HIT: 1.5, LAND: 1.61, FEET: 1.88, SLOW: 1.26, HT: 1.62, FRZ: 0.13, END: 3.2, TAIL: 0.5, SKIP: 0.9 }; // 动作的时间；HT = 真的第几秒踢中（之前脚举高那一下放慢）
  GKO.OFF = GKO.HT + GKO.FRZ - GKO.HIT; GKO.LT = GKO.LAND + GKO.OFF; // LT = 真的第几秒砸到地
  const gkoW = t => (t < GKO.SLOW ? t : t < GKO.HT ? GKO.SLOW + (t - GKO.SLOW) * (GKO.HIT - GKO.SLOW) / (GKO.HT - GKO.SLOW) : t < GKO.HT + GKO.FRZ ? GKO.HIT : t - GKO.OFF); // 真的时间 → 动作的时间
  const gkoE = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  // 打死的（不是勾）：动作的时间从 T0 开始（拳头已经打在身上）；AIR = 离地；挑飞前停一下；脚举到最高的时候慢下来，劈下去变快。真的第几秒：HT 踢中、LT 砸到地
  const GKP = { T0: 0.3, AIR: 0.57, HT: 1.36, FRZ: 0.15, END: 2.98, VY: 1.28, KY: 1.62, SW: 0.4 }; GKP.OFF = GKP.HT + GKP.FRZ - GKO.HIT; GKP.LT = GKO.LAND + GKP.OFF;
  const gkoWP = t => (t < 0.96 ? GKP.T0 + t : t < 1.09 ? 1.26 + (t - 0.96) * 1.15 : t < 1.31 ? 1.4095 + (t - 1.09) * 0.16 : t < GKP.HT ? 1.4447 + (t - 1.31) * 1.106 : t < GKP.HT + GKP.FRZ ? GKO.HIT : t - GKP.OFF);
  function gkoC(t, K) { // 圆滑的路线：[[时间, x, y, z], ...]，经过每一点不停顿
    const n = K.length, D = K[0].length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1);
    let i = 0; while (t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[i - 1] || a, q = K[i + 2] || b, h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, r = [];
    for (let j = 1; j < D; j++) { const ma = p === a ? 0 : (b[j] - p[j]) / (b[0] - p[0]) * h, mb = q === b ? 0 : (q[j] - a[j]) / (q[0] - a[0]) * h; r.push((2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * mb); } return r;
  }
  function gouKoSP(o) { // 打死的：第一格 = 两个人真的站的地方（o.dk / o.dv = 差多少），很快滑到位；换场地要等两个人都在空中。每格改同一个物件，不新建
    const t = o.w, L = GKO, Q = GKP, S = o.S || (o.S = { k: { x: 0, y: 0, z: 0, yaw: 0 }, v: { x: 0, y: 0, z: 0, yaw: 0 } }), k = S.k, v = S.v, up = clamp((t - L.LEAP) / (1.38 - L.LEAP), 0, 1), dn = clamp((t - L.HIT) / (L.FEET - L.HIT), 0, 1);
    const a = 1 - gkoE(0, o.D + 0.13, o.t), b = 1 - gkoE(0, 0.16, o.t), c = 1 - gkoE(0, 0.2, o.t), sh = o.t > o.D && t < 0.47 ? Math.sin(o.t * 110) * 0.012 : 0; // sh = 顶住那一下在抖
    k.x = -0.52 + 0.1 * gkoE(0.54, 0.66, t) - 0.18 * gkoE(L.LEAP, 1.42, t) - 0.35 * gkoE(L.HIT, L.FEET, t) + o.dk[0] * a + sh; k.z = o.dk[1] * a; k.y = t < L.LEAP ? 0 : t < L.HIT ? Q.KY * (1 - (1 - up) * (1 - up)) : Q.KY * (1 - dn * dn);
    k.yaw = 0.5 * gkoE(0.76, L.LEAP, t) - (Math.PI * 2 + 0.5) * gkoE(L.LEAP - 0.02, 1.45, t) - 0.9 * gkoE(2.2, 2.5, t) + o.dk[2] * b;
    const r = clamp((t - Q.AIR) / 0.66, 0, 1); v.x = 0.05 * gkoE(0.3, 0.36, t) + 0.07 * gkoE(Q.AIR, 0.8, t) - 0.12 * gkoE(1.0, 1.4, t) + o.dv[0] * b - sh; v.z = o.dv[1] * b; v.yaw = Math.PI + o.dv[2] * c;
    v.y = 0.05 * gkoE(0.48, Q.AIR, t) * (1 - r) + (Q.VY + 0.28) * (1 - Math.pow(1 - r, 2.2)) - 0.28 * gkoE(1.08, L.HIT, t);
    if (t > L.HIT) { const q = clamp((t - L.HIT) / (L.LAND - L.HIT), 0, 1), e = clamp((t - L.LAND) / 0.3, 0, 1); v.y = q < 1 ? Q.VY * (1 - q * q) : 0.3 * 4 * e * (1 - e); }
    const e = gkoE(0.88, 1.42, t); o.ox = o.vx0 + (o.sp.x - o.vx0) * e; o.oz = o.vz0 + (o.sp.y - o.vz0) * e; return S;
  }
  function gouKoFrom(o) { // 打死的：记下这支手机最后一格的样子（人、镜头），第一格就从那里接
    const r3 = gou.r3, fk = o.fk, U = GOU_CH, A = o.sp.A, cA = Math.cos(A), sA = Math.sin(A), at = (id, x, y, w) => { const h = r3 && r3.pl[id], p = r3 ? h && h.c.g.position : gouOf(id), a = p ? p.x : x, b = p ? (r3 ? p.z : p.y) : y, ok = p && Math.hypot(a - x, b - y) < 170, f = Math.PI / 2 - A + w; let d = ok ? (r3 ? h.c.g.rotation.y : Math.PI / 2 - (+p.face || 0)) - f : 0; d = Math.atan2(Math.sin(d), Math.cos(d)); return [ok ? a : x, ok ? b : y, d, ok && (!r3 || h.c.g.visible) ? 1 : 0]; };
    const k = at(fk.k, fk.kx, fk.ky, 0), v = at(fk.v, fk.x, fk.y, Math.PI), dx = (k[0] - v[0]) / U, dz = (k[1] - v[1]) / U; o.vx0 = v[0]; o.vz0 = v[1]; o.dv = [0, 0, v[2], v[3]]; o.dk = [dx * cA + dz * sA + 0.52, -dx * sA + dz * cA, k[2] * o.sp.q, k[3]]; // 场地的中心先放在被打的人脚下
    if (r3) { const c = r3.cam, d = c.getWorldDirection(new r3.T.Vector3()), n = d.y < -0.05 ? c.position.y / -d.y : 900; o.c0 = { x: c.position.x + d.x * n, y: c.position.y + d.y * n, z: c.position.z + d.z * n, r: Math.log(n), el: Math.asin(clamp(-d.y, -1, 1)), az: Math.atan2(-d.z, -d.x), fov: c.fov }; o.oth = {}; for (const id in r3.pl) if (r3.pl[id].g.visible) o.oth[id] = 1; }
  }
  function gouKoS(t) { // 勾死的：两个人在哪里、转到哪里（t = 停格之后的时间）
    const L = GKO, up = clamp((t - L.LEAP) / (1.38 - L.LEAP), 0, 1), dn = clamp((t - L.HIT) / (L.FEET - L.HIT), 0, 1);
    const k = { x: -1.15, y: 0, yaw: 0 }, x0 = -1.15;
    if (t > L.LEAP) { k.x = x0 + (-0.6 - x0) * gkoE(L.LEAP, 1.42, t); k.y = t < L.HIT ? 1.3 * (1 - (1 - up) * (1 - up)) : 1.3 * (1 - dn * dn); }
    k.yaw = 0.5 * gkoE(0.76, L.LEAP, t) - (Math.PI * 2 + 0.5) * gkoE(L.LEAP - 0.02, 1.45, t) - 0.9 * gkoE(2.2, 2.5, t); if (t > L.HIT) k.x -= 0.35 * gkoE(L.HIT, L.FEET, t);
    const v = { x: 0, y: 0, yaw: Math.PI };
    { const q = clamp((t - 0.5) / 0.8, 0, 1), e = q * q * (3 - 2 * q) * 0.55 + q * q * 0.45; v.x = 2.95 - 0.12 * gkoE(0, 0.5, t) - 2.83 * e; v.y = 0.95 * gkoE(0.55, 1.3, t); }
    if (t > L.HIT) { const q = clamp((t - L.HIT) / (L.LAND - L.HIT), 0, 1), b = clamp((t - L.LAND) / 0.26, 0, 1); v.y = q < 1 ? 0.95 * (1 - q * q) : 0.2 * 4 * b * (1 - b); }
    return { k, v };
  }
  function gouKoPose(p, who) { // 动作：全部关节照秒数摆
    const o = gou && gou.kof; if (!o) return; const t = o.w, hk = o.hk, L = GKO, f = (...a) => chxKf(t, a);
    if (who === 'v' && !hk) { // 被打：身体折在拳头上 → 被挑飞、头往后甩 → 在空中翻平 → 被劈下去
      const E = f(0.24, 0, 0.3, 1, 0.56, 1, 0.7, 0), up = f(0.58, 0, 0.72, 1), air = f(GKP.AIR, 0, 0.66, 1), flat = f(1.02, 0, 1.36, 1), hit = f(1.46, 0, L.HIT, 1, L.LAND, 0.9, 1.72, 0), dead = f(L.LAND, 0, 1.8, 1), u = up * (1 - flat), wob = Math.sin(t * 30) * 0.12 * air * (1 - dead);
      p.gd = air; p.ra = 0.12 * E - 0.5 * u - 1.5 * flat; p.ca = 0.95 * E - 0.35 * u + 0.8 * hit - 0.12 * dead; p.ha = 0.3 * E + 0.5 * hit; p.na = 0.35 * E - 0.6 * up * (1 - dead) + wob * 0.5; p.cc = 0.1 * Math.sin(t * 8) * u; p.hz = -0.11 * E; p.hy = -0.02 * E;
      p.sq = 1 - 0.1 * E * f(0.3, 1, 0.42, 0.3) + 0.1 * f(0.56, 0, 0.64, 1, 0.9, 0) - 0.24 * f(L.LAND - 0.03, 0, L.LAND + 0.03, 1, L.LAND + 0.16, 0);
      p.Lx = 0.4 * E + 0.75 * (1 - E); p.Rx = 0.3 * E + 0.75 * (1 - E); p.Ly = -0.4 * E + (0.15 + wob) * (1 - E); p.Ry = -0.5 * E + (0.25 - wob) * (1 - E); p.Lz = 0.95 * E + (0.55 * u - 0.5 * flat * (1 - hit) + 0.5 * hit) * (1 - E); p.Rz = 0.9 * E + (0.45 * u - 0.4 * flat * (1 - hit) + 0.6 * hit) * (1 - E); p.Le = p.Re = 0.6;
      p.Fz = 0.05 * E + 0.2 * u + 0.14 * hit + wob * 0.3; p.Gz = -0.02 * E + 0.1 * u + 0.18 * hit - wob * 0.3; p.Fy = 0.06 * air + 0.12 * hit; p.Gy = 0.03 * E * (1 - air) + 0.12 * air + 0.16 * hit; p.Fp = p.Gp = 0.4 * E * (1 - air) + 0.6 * air * (1 - dead); p.Fx = p.Gx = 0.05 * flat; p.ta = -0.5 * air; p.ea = 0.6 * Math.max(E, air);
      return;
    }
    if (who === 'v') {
      const air = f(0.42, 0, 0.62, 1), flat = f(1.12, 0, 1.42, 1), hit = f(1.46, 0, L.HIT, 1, L.LAND, 0.9, 1.72, 0), dead = f(L.LAND, 0, 1.8, 1), wob = Math.sin(t * 34) * 0.1 * air * (1 - dead);
      p.gd = air; p.ra = 0.42 * air * (1 - flat) - 1.5 * flat; p.ca = -0.45 * f(0, 0.4, 0.12, 1, 0.5, 0.8) * (1 - flat) + 0.75 * hit - 0.12 * dead; p.ha = 0.45 * hit; p.na = -0.45 * air * (1 - dead) + wob * 0.5; p.nc = 0.18 * (1 - air); p.cc = 0;
      p.sq = 1 - 0.2 * f(L.LAND - 0.03, 0, L.LAND + 0.03, 1, L.LAND + 0.16, 0) + 0.06 * air * (1 - dead);
      p.Lx = 0.75 - 0.05 * dead; p.Rx = 0.75; p.Ly = -0.25 + 0.35 * air + wob; p.Ry = -0.2 + 0.4 * air - wob; p.Lz = 0.35 - 0.95 * air * (1 - hit) + 0.5 * hit; p.Rz = 0.25 - 0.8 * air * (1 - hit) + 0.6 * hit; p.Le = p.Re = 0.6;
      p.Fz = -0.1 * air * (1 - flat) + 0.14 * hit + wob * 0.3; p.Gz = 0.06 * (1 - air) - 0.06 * air * (1 - flat) + 0.18 * hit - wob * 0.3; p.Fy = 0.05 * air + 0.12 * hit; p.Gy = 0.08 * air + 0.16 * hit; p.Fp = p.Gp = 0.5 * air * (1 - dead); p.Fx = p.Gx = 0.05 * flat; p.ta = -0.5 * air; p.ea = 0.6 * air;
      return;
    }
    const yank = hk ? f(0.4, 0, 0.62, 1, 0.8, 0.9, 0.95, 0) : 0, hold = hk ? f(0, 1, 0.4, 1, 0.62, 0) : 0, run = hk ? 0 : f(0.24, 1, 0.3, 0), con = hk ? 0 : f(0.24, 0, 0.3, 1, 0.52, 1, 0.6, 0), dip = hk ? 0 : f(0.42, 0, 0.53, 1, 0.62, 0), upc = hk ? 0 : f(0.53, 0, 0.64, 1, 0.78, 0.9, 0.9, 0), cr = f(0.76, 0, 0.88, 1, 0.97, 0), air = f(0.92, 0, 1.02, 1, 1.75, 1, L.FEET, 0);
    const ext = f(1.0, 0, 1.14, 1, L.HIT, 1, 1.64, 0.85, 1.84, 0), hi = f(1.28, 0, 1.43, 1, L.HIT, 0), fol = f(L.HIT, 0, L.LAND, 1, 1.82, 0), kn = f(1.8, 0, L.FEET + 0.03, 1, 2.2, 1, 2.42, 0), fin = f(2.3, 0, 2.55, 1), s = Math.sin(t * 24);
    p.ra = 0.3 * run - 0.42 * hi + 0.3 * fol + 0.1 * ext; p.rc = -0.3 * ext * (1 - hi) * (1 - fol);
    p.hy = -0.09 * cr - 0.13 * kn - 0.03 * (yank + hold) + 0.012 * fin * Math.abs(Math.sin(t * 9)); p.hz = -0.05 * yank;
    p.ha = 0.25 * cr - 0.32 * yank - 0.12 * hold - 0.55 * hi - 0.2 * ext * (1 - hi) + 0.3 * fol + 0.35 * kn; p.ca = 0.4 * cr - 0.3 * yank + 0.25 * hold + 0.35 * fol + 0.4 * kn - 0.12 * fin + 0.15 * run - 0.25 * upc; p.cb = 0.4 * ext * (1 - fol) - 0.6 * yank + 0.4 * hold; p.na = 0.1 - 0.1 * kn - 0.1 * fin + 0.15 * hi; p.nb = -0.3 * ext * (1 - fol);
    // 踢的脚（右）：转的时候横着伸出去 → 举高 → 劈下去；另一脚收起来
    p.Gz = 0.26 * ext - 0.08 * hi - 0.03 * fol - 0.12 * (yank + hold) - 0.17 * kn + run * s * 0.17; p.Gy = 0.2 * ext + 0.2 * hi - 0.17 * fol + 0.05 * air * (1 - ext) + 0.02 * kn + run * Math.max(0, Math.cos(t * 24)) * 0.12; p.Gp = 0.35 * ext - 0.7 * hi + 0.9 * kn; p.Gx = 0.05 * ext;
    p.Fy = 0.13 * air * (1 - 0.6 * fol) + run * Math.max(0, -Math.cos(t * 24)) * 0.12; p.Fz = -0.07 * air + 0.13 * (yank + hold) + 0.13 * kn - run * s * 0.17; p.Fp = 0.7 * air; p.Fx = 0.05 * (kn + fin);
    // 手：拉链子 → 转的时候收紧 → 踢出去张开 → 落地一手撑地 → 举手
    const tk = air * (1 - hi) * (1 - fol) * (1 - ext * 0.45), op = Math.max(hi, fol), w = 1 - Math.max(tk, op, yank, hold, kn, fin, cr, run, upc, con);
    p.Rx = 0.4 * w - 0.25 * hold + 0.35 * yank - 0.2 * tk + 0.95 * op + 0.25 * kn + 0.5 * fin + 0.45 * cr + 0.3 * run + 0.1 * upc; p.Ry = -0.88 * w - 0.05 * hold - 0.45 * yank - 0.35 * tk + 0.05 * op - 0.98 * kn + 0.95 * fin - 0.5 * cr - 0.5 * run + 0.7 * upc; p.Rz = 0.12 * w + 0.98 * hold - 0.45 * yank + 0.55 * tk - 0.35 * op + 0.45 * kn + 0.1 * fin - 0.75 * cr - run * s * 0.6 + 0.6 * upc;
    p.Lx = 0.4 * w - 0.15 * hold + 0.2 * yank - 0.2 * tk + 0.95 * op + 0.7 * kn + 0.55 * fin + 0.45 * cr + 0.3 * run + 0.5 * upc; p.Ly = -0.88 * w - 0.22 * hold - 0.4 * yank - 0.4 * tk + 0.25 * op + 0.35 * kn - 0.35 * fin - 0.5 * cr - 0.5 * run - 0.4 * upc; p.Lz = 0.12 * w + 0.9 * hold - 0.2 * yank + 0.5 * tk + 0.2 * op - 0.45 * kn + 0.15 * fin - 0.75 * cr + run * s * 0.6 - 0.4 * upc;
    p.Le = p.Re = 0.5; p.sq = 1 - 0.1 * cr + 0.08 * air * (1 - fol) - 0.12 * f(L.FEET - 0.03, 0, L.FEET + 0.04, 1, L.FEET + 0.18, 0); p.ta = 0.5 * air - 0.3 * kn; p.ea = -0.4 * air;
    if (!hk) { // 拳头：打在肚子上 → 整个人往下沉（蓄力）→ 从下往上挑到最高、踮起脚；脚举得更高、劈得更深
      const c = con * (1 - upc); p.cb += 0.75 * c + 0.3 * dip + 0.35 * upc; p.hb = 0.35 * c - 0.1 * upc; p.ca += 0.3 * c + 0.3 * dip - 0.15 * upc; p.ha += 0.12 * dip - 0.12 * upc; p.na += 0.1 * c - 0.3 * upc; p.hy += -0.03 * c - 0.1 * dip + 0.04 * upc; p.hz += 0.05 * c + 0.06 * upc; p.st = 0.45 * c + 0.3 * upc; p.sq += -0.07 * dip + 0.1 * upc;
      p.Rx += -0.3 * c - 0.15 * upc; p.Ry += (-0.22 - 0.35 * dip) * c + 0.3 * upc; p.Rz += (1 - 0.25 * dip) * c - 0.1 * upc; p.Lx += 0.1 * c - 0.1 * upc; p.Ly += -0.2 * c; p.Lz += 0.55 * c - 0.1 * upc; p.Re = 0.5 - 0.15 * c;
      p.Fz += 0.1 * c + 0.06 * upc; p.Gz += -0.1 * c - 0.06 * upc; p.Gp += 0.5 * c + 0.7 * upc; p.Gy += 0.02 * c + 0.03 * upc; p.Fp += 0.35 * upc; p.Fw = 0.3 * c; p.Gw = 0.5 * c;
      p.Gy += 0.08 * hi - 0.06 * fol; p.ha -= 0.12 * hi; p.ca += 0.2 * fol - 0.12 * hi;
    }
  }
  // 镜头：从被勾的人脸前面 → 跟着链子低低扫过去 → 绕到踢的那一边 → 停在赢的人前面
  const GKO_CH = [[0, 1.5, 0.42, 1.25], [0.5, 1.15, 0.34, 1.6], [0.8, 0.1, 0.26, 2.3], [1.1, -0.75, 0.2, 2.75], [1.5, 0.75, 0.24, 2.75], [1.62, 0.95, 0.24, 2.45], [2.1, 1.3, 0.42, 2.45], [3.15, 1.75, 0.62, 2.3]], GKO_LH = [[0, 2.8, 0.5, 0], [0.5, 2.55, 0.5, 0], [0.72, 1.95, 0.55, 0], [0.95, 0.7, 0.62, 0], [1.15, -0.1, 0.95, 0], [1.42, -0.2, 1.42, 0], [1.55, -0.2, 1.28, 0], [1.68, -0.2, 0.8, 0], [1.9, -0.25, 0.58, 0], [3.15, -0.3, 0.5, 0]];
  // 打死的：从比赛的镜头甩下来到旁边（斜斜看）→ 跟着被打飞的人越来越低 → 后面跟勾的一样，但是高一点
  const GKO_CP = [[0.3, 0.15, 0.95, 2.35], [0.6, 0.2, 0.8, 2.3], [0.85, -0.35, 0.36, 2.55], [1.1, -0.75, 0.2, 2.8], [1.5, 0.75, 0.3, 2.8], ...GKO_CH.slice(5)], GKO_LP = [[0.3, -0.25, 0.42, 0], [0.55, -0.22, 0.5, 0], [0.85, -0.15, 0.95, 0], [1.15, -0.2, 1.36, 0], [1.42, -0.25, 1.7, 0], [1.52, -0.22, 1.5, 0], ...GKO_LH.slice(7)];
  // 镜头和两个人中间有没有东西：照真的镜头路线一格一格量（直的横的手机都算，每支手机算出来才一样）。m = 多留几格空位。回传挡住几次，0 = 全部看得到
  const GKO_RAY = {};
  function gouKoRay(hk) { // 整段动画的 [镜头 x y z, 人 x y, 场地换了多少, 镜头还有多少抬高]，用身高算；只算一次
    if (GKO_RAY[+hk]) return GKO_RAY[+hk]; const L = [], o = { t: 9, D: 0, dk: [0, 0, 0], dv: [0, 0, 0], vx0: 0, vz0: 0, sp: { x: 1, y: 0 } };
    for (const tall of [true, false]) for (let t = hk ? 0.05 : 0.3; t < (hk ? 3.1 : 2.9); t += t < 2.2 ? 0.05 : 0.2) {
      const w = hk ? gkoW(t) : gkoWP(t); o.w = w; const S = hk ? gouKoS(w) : gouKoSP(o), e = hk ? 0 : o.ox, q = gouKoLens(hk, w, tall), l = q.l, up = hk ? 0 : 1.5 * (1 - gkoE(0.78, 1.1, w)), dx = l[0] - q.x, dy = l[1] - q.y, dz = -q.z, n = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz), tv = Math.tan(q.fov * Math.PI / 360), th = tv * (tall ? 0.56 : 2.06);
      for (const [b, v] of [[S.k, 0], [S.v, 1]]) for (const y of [0.35, 0.8]) { const X = b.x - q.x, Y = b.y + (v && w > 1.1 ? 0.3 : y) - q.y, Z = -q.z, f = (X * dx + Y * dy + Z * dz) / n; if (f > 0 && Math.abs((X * dz - Z * dx) / h) < f * th * 0.95 && Math.abs((Y * h - (X * dx + Z * dz) / h * dy) / n) < f * tv * 0.85) L.push([q.x, q.y, q.z, b.x, Y + q.y, e, up]); } } // 画面外面的不用管
    return (GKO_RAY[+hk] = L);
  }
  function gouKoBox() { // 会挡镜头的方块 [x1, x2, 高, z1, z2]：矮墙、柱子、（老街）店屋和篱笆
    const W = GOU.W, H = GOU.H, B = [], bx = (x, z, w, d, h) => B.push([x - w / 2, x + w / 2, h, z - d / 2, z + d / 2]), my = GM.my; if (!my) { bx(W / 2, -13, W + 52, 26, 30); bx(W / 2, H + 13, W + 52, 26, 30); bx(-13, H / 2, 26, H, 30); bx(W + 13, H / 2, 26, H, 30); } else bx(W / 2, H + 13, W + 52, 26, 17); // 老街的矮墩：只有下面那排外面看得到，其他三边从外面看得穿
    if (GM.kl) { bx(-200, 550, 300, 330, 400); for (const z of [220, 880]) bx(-240, z, 190, 260, 110); bx(250, -310, 260, 150, 130); bx(W + 190, 550, 110, 150, 130); for (const z of [100, 300, 780, 980]) bx(W + 150, z, 40, 187, 50); for (const x of [105, 290, 475, 925, 1110, 1295]) bx(x, H + 138, 187, 40, 50); for (const x of [180, 430, 970, 1220]) bx(x, -52, 64, 64, 175); for (const z of [20, 420, 680, 1080]) bx(-58, z, 64, 64, 175); for (const x of [560, 840, 1130]) bx(x, -70, 34, 34, 130); for (const x of [-13, W + 13]) for (const z of [-13, H + 13]) bx(x, z, 34, 34, 130); } // KLCC：双塔、喷泉、嘛嘛档、LRT 入口、篱笆、国旗、四个角的灯
    else if (my) { for (const x of [290, 1110]) bx(x, -200, 580, 308, 260); for (const z of [212, 888]) bx(-200, z, 308, 425, 260); for (const z of [100, 300, 780, 980]) bx(W + 52, z, 40, 187, 50); for (const x of [105, 290, 475, 925, 1110, 1295]) bx(x, H + 52, 187, 40, 50); }
    else { for (let x = 0; x <= W; x += 350) { bx(x, -13, 48, 48, 72); bx(x, H + 13, 48, 48, 72); } for (let z = 275; z < H; z += 275) { bx(-13, z, 48, 48, 72); bx(W + 13, z, 48, 48, 72); } for (const [x, y, r] of GM.rocks) if (r > 60) bx(x, y, 40, 40, 112); } return B;
  }
  const gkoRk = (x, y, z, [a, b, r]) => r * 0.93 * (1 + 0.14 * Math.sin((x * 0.21 + y * 0.37 + z * 0.53) * r / (Math.hypot(x, y, z) || 1) + a + b)); // 石头那个方向有多大
  let gkoHit = 0; // 上一次是哪一条线被挡：先试它，很快就知道不行
  function gouKoHid(fk, sp, B, m, max) {
    const hk = !!fk.h, U = GOU_CH, c = Math.cos(sp.A), n = Math.sin(sp.A), R = GM.rocks, my = GM.my; L = gouKoRay(hk), N = L.length, j0 = gkoHit % N; let hit = 0;
    for (let j = 0; j < N; j++) {
      const [a, b, d, u, v, e, up] = L[(j + j0) % N], X = hk ? sp.x : fk.x + (sp.x - fk.x) * e, Z = hk ? sp.y : fk.y + (sp.y - fk.y) * e, z = d * sp.q, x0 = X + (a * c - z * n) * U, z0 = Z + (a * n + z * c) * U, y0 = (b + up * (sp.up || 0)) * U, dx = X + u * c * U - x0, dy = v * U - y0, dz = Z + u * n * U - z0, T = 1 - 26 / Math.hypot(dx, dy, dz); let on = 0;
      for (let i = 0; i < R.length && !on; i++) { const r = R[i][2], rr = (my ? r : r * 1.12) + m, g = rr / ((my ? r * 1.1 : r * 0.85) + m), cy = (my ? r * 0.7 : r * 0.5), px = x0 - R[i][0], py = (y0 - cy) * g, pz = z0 - R[i][1], gy = dy * g, k = clamp(-(px * dx + py * gy + pz * dz) / (dx * dx + gy * gy + dz * dz), 0, T), ex = px + dx * k, ey = py + gy * k, ez = pz + dz * k, D = Math.hypot(ex, ey, ez); if (D < rr && (m || Math.hypot(px, py, pz) > (my ? r : gkoRk(px, py, pz, R[i]) * 1.04)) && (my || m || D < 1 || D < gkoRk(ex, ey, ez, R[i]))) on = 1; } // 石头凹凸跟 g_hook.js 做石头那条一样；镜头刚好在石头 / 墙里面 = 画面看得穿，不算挡
      for (let i = 0; i < B.length && !on; i++) { const q = B[i]; let s = 0, t = T; for (let a = 0; a < 3 && s < t; a++) { const o = a ? (a > 1 ? y0 : z0) : x0, d = (a ? (a > 1 ? dy : dz) : dx) || 1e-6, p = ((a ? (a > 1 ? -9 : q[3] - m) : q[0] - m) - o) / d, r = ((a ? (a > 1 ? q[2] : q[4]) : q[1]) + m - o) / d; s = Math.max(s, Math.min(p, r)); t = Math.min(t, Math.max(p, r)); } if (s < t && (m || my || s > 0)) on = 1; /* 老街：镜头钻进店屋 / 篱笆里也算挡（门口有花盆、箩筐，看不穿） */ }
      if (on && ++hit >= max) { gkoHit = (j + j0) % N; return hit; }
    } return hit;
  }
  function gouKoPick(fk, L, A, more) { // L = 照分数排好的位置。第一个没被挡就用它（跟以前一样）；挡住才往下找，找不到完全干净的就用挡最少的
    L.sort((a, b) => a.s - b.s); const B = gouKoBox(), at = i => ({ x: L[i].x, y: L[i].y, q: L[i].q, A, up: L[i].up || 0 }); gkoHit = 0; if (!gouKoHid(fk, at(0), B, 0, 1)) return at(0); if (more) { L.push(...more()); L.sort((a, b) => a.s - b.s); }
    for (const m of [10, 2]) for (let i = 0; i < L.length; i++) { const sp = at(i); if (!gouKoHid(fk, sp, B, m, 1)) return sp; }
    let best = null, n = 1e9; for (let i = 0; i < L.length && i < 40; i++) { const sp = at(i), h = gouKoHid(fk, sp, B, 2, n); if (h < n) { n = h; best = sp; } } return best;
  }
  function gouKoSpot(fk) { // 在哪里演：离原地近、旁边没有石头挡镜头的空地；方向 = 真的勾过去的方向
    const A = Math.atan2(fk.y - fk.ky, fk.x - fk.kx) || 0; const L = [], occ = (x, y, q) => { let s = 0; for (const [rx, ry, rr] of GM.rocks) { s += Math.max(0, rr + 150 - Math.hypot(x - rx, y - ry)) * 6; for (const [u, v] of [[1.3, 2.4], [-0.9, 2.6], [2, 1.9], [2.9, 0], [-1.2, 0]]) { const cx = x + (u * Math.cos(A) - v * q * Math.sin(A)) * GOU_CH, cy = y + (u * Math.sin(A) + v * q * Math.cos(A)) * GOU_CH, k = clamp(((rx - x) * (cx - x) + (ry - y) * (cy - y)) / ((cx - x) ** 2 + (cy - y) ** 2), 0, 1); s += Math.max(0, rr + 34 - Math.hypot(x + (cx - x) * k - rx, y + (cy - y) * k - ry)) * 5; } } return s; };
    const near = (x, y) => { let s = 0; for (const [rx, ry, rr] of GM.rocks) s += Math.max(0, rr + 150 - Math.hypot(x - rx, y - ry)) * 6; return s; }, add = (L, x0, d) => { for (let x = x0; x <= GOU.W - x0; x += d) for (let y = x0; y <= GOU.H - x0; y += d) for (const q of [1, -1]) L.push({ s: (d > 50 ? occ(x, y, q) : near(x, y)) + Math.hypot(x - fk.x, y - fk.y) * 0.25, x, y, q }); return L; };
    return gouKoPick(fk, add(L, 300, 100), A, () => add([], 175, 50)); // 平常 100 一格；挡住才找细一点
  }
  function gouKoSpotP(fk) { // 打死的：能在原地就在原地；石头挡镜头、太靠边才挪一点。每支手机算出来一样
    const A = Math.atan2(fk.y - fk.ky, fk.x - fk.kx) || 0, c = Math.cos(A), n = Math.sin(A), L = [];
    // 镜头一路走过的地方：[场地换了多少, 旁边 u, v]；人和镜头中间有石头就扣分
    const V0 = [[0, 0.32, 2.95], [0, -0.47, 3.3], [0.12, -0.75, 3.45]], V = [[0.36, -0.9, 3.58], [0.77, -0.1, 3.6], [1, 1.02, 3.58], [1, 1.6, 2.9], [1, 2.15, 2.7]], occ = (x, y, q, V) => { let s = 0; for (const [e, u, v] of V) { const X = fk.x + (x - fk.x) * e, Y = fk.y + (y - fk.y) * e, dx = (u * c - v * q * n) * GOU_CH, dy = (u * n + v * q * c) * GOU_CH, dd = dx * dx + dy * dy, cx = X + dx, cy = Y + dy; s += Math.max(0, 40 - cx, cx - GOU.W + 40, 40 - cy, cy - GOU.H + 40) * 3; /* 镜头不要跑出围墙 */ for (const [rx, ry, rr] of GM.rocks) { const k = clamp(((rx - X) * dx + (ry - Y) * dy) / dd, 0, 1); s += Math.max(0, rr + 48 - Math.hypot(X + dx * k - rx, Y + dy * k - ry)) * 5; } } if (V !== V0) for (const [rx, ry, rr] of GM.rocks) s += Math.max(0, rr + 100 - Math.hypot(x - rx, y - ry)) * 6; return s; };
    for (const q of [1, -1]) for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = fk.x + i * 70, y = fk.y + j * 70; if ((i || j) && (x < 150 || y < 150 || x > GOU.W - 150 || y > GOU.H - 150)) continue; const lo = occ(x, y, q, V0), s = occ(x, y, q, V) + lo * 0.4 - (c - n) * q * 60 + (Math.max(0, 260 - x, x - GOU.W + 260) + Math.max(0, 260 - y, y - GOU.H + 260)) * 1.5 + Math.hypot(i, j) * 40, up = Math.round(clamp(lo / 60, 0, 1) * 100) / 100; L.push({ s, x, y, q, up }); if (up < 1) L.push({ s: s + 45, x, y, q, up: 1 }); }
    return gouKoPick(fk, L, A); // up = 开头两边都有石头：镜头先留在高一点，从石头上面看
  }
  // ── 特效：开场先做好藏着，那一刻才不会卡；不演的时候全部看不见，不花时间 ──
  function gouKoPre() {
    const r3 = gou && gou.r3; if (!r3 || r3.ko) return; const T = r3.T, U = GOU_CH, g = new T.Group(); g.visible = false; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); x.lineJoin = x.lineCap = 'round';
    const gr = x.createRadialGradient(0, 0, 0, 0, 0, 62); gr.addColorStop(0, 'rgba(22,14,30,.95)'); gr.addColorStop(0.6, 'rgba(40,26,44,.8)'); gr.addColorStop(1, 'rgba(40,26,44,0)'); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 62, 0, 7); x.fill();
    const ln = []; for (let i = 0; i < 13; i++) { let a = i / 13 * 6.283 + rnd() * 0.3, r = 26, px = Math.cos(a) * r, py = Math.sin(a) * r; const L = [[px, py]], n = 3 + (rnd() * 3 | 0); for (let j = 0; j < n; j++) { a += (rnd() - 0.5) * 0.9; r = 15 + rnd() * 13; px += Math.cos(a) * r; py += Math.sin(a) * r; L.push([px, py]); if (rnd() < 0.4) { const b = a + (rnd() < 0.5 ? 0.8 : -0.8); ln.push([[px, py], [px + Math.cos(b) * 15, py + Math.sin(b) * 15]]); } } ln.push(L); }
    for (const [w, col] of [[7, 'rgba(26,16,32,.95)'], [2.2, 'rgba(255,170,70,.95)']]) for (const L of ln) for (let j = 1; j < L.length; j++) { x.strokeStyle = col; x.lineWidth = w * (1 - (j - 1) / L.length); x.beginPath(); x.moveTo(...L[j - 1]); x.lineTo(...L[j]); x.stroke(); }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; const pl = new T.PlaneGeometry(1, 1); pl.rotateX(-Math.PI / 2);
    const mb = q => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, ...q }), add = (geo, mat, o) => { const m = new T.Mesh(geo, mat); m.renderOrder = o; m.frustumCulled = false; g.add(m); return m; };
    const crack = add(pl, mb({ map: tex }), 1), ringG = new T.RingGeometry(0.8, 1, 48); ringG.rotateX(-Math.PI / 2); const wave = [0xffe9b0, 0xffffff].map(col => add(ringG, mb({ color: col, blending: T.AdditiveBlending, side: T.DoubleSide }), 3));
    const sg = new T.CircleGeometry(1, 24); sg.rotateX(-Math.PI / 2); const shM = mb({ color: 0x0c0a18, opacity: 0.34, fog: true }), sh = [0, 1].map(() => add(sg, shM, 1));
    const arc = (a, n) => { const P = [], C = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n, t = -a * (1 - u), k = u * u; for (const [r, w] of [[0.62, 0], [0.92, 1], [1.06, 0.15]]) { P.push(Math.cos(t) * r, 0, Math.sin(t) * r); C.push(k * w, k * w * 0.82, k * w * 0.42); } if (i) for (let j = 0; j < 2; j++) { const b = (i - 1) * 3 + j; I.push(b, b + 1, b + 3, b + 1, b + 4, b + 3); } } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.setIndex(I); return G; };
    const tr = [arc(3.6, 28), arc(1.9, 18)].map(q => add(q, mb({ vertexColors: true, blending: T.AdditiveBlending, side: T.DoubleSide }), 4)); // 脚划过的光
    const im = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; g.add(m); return m; };
    const dust = im(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: 0xd9cbb0, emissive: 0x4a4038 }), 18), rock = im(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0x8b7f78 }), 14), rd = [...Array(18)].map(() => [rnd(), rnd(), rnd(), rnd()]);
    gouKoRay(true); gouKoRay(false); r3.scene.add(g); r3.ko = { g, crack, wave, sh, tr, dust, rock, rd, o: new T.Object3D() };
    try { r3.renderer.initTexture(tex); g.visible = true; r3.renderer.compile(r3.scene, r3.cam); gouKoWarm(r3); } catch {} gouKoWarmT(); r3.scene.remove(g); // 平常不放在场景里：藏着也会每格算位置
  }
  function gouKoWarm(r3) { // 特效真的画一次（镜头搬到天外，看不到）：只 compile 不够，显卡要等第一次画才做完，以前就卡在最后一击那一格（0.35 秒）
    const c = r3.cam, p = c.position.clone(), M = r3.renderer.shadowMap, u = M.autoUpdate, n = M.needsUpdate; try { M.autoUpdate = M.needsUpdate = false; c.position.set(0, 1e6, 0); c.updateMatrixWorld(); r3.renderer.render(r3.scene, c); } finally { M.autoUpdate = u; M.needsUpdate = n; c.position.copy(p); c.updateMatrixWorld(); }
  }
  let gouKoWT = 0; // 1 = 这次打开已经画过，再打一场不用再画
  function gouKoWarmT() { if (gouKoWT) return; // 「K.O.」和「谁赢了」的大字也先画一次（画在看不到的画布）：第一次画，浏览器要做新的画法，以前就卡在落地后那三四格（每格约 0.1 秒）。选人物的时候一次画一张，不挤在一起
    const s = gou, src = gou.canvas, W = src.clientWidth || 390, H = src.clientHeight || 600, dpr = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const S0 = { k: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } }, at = [[0.1, 0.07], [0.62, 0.6], [GKP.HT + 0.03, 1.3], ...[0.008, 0.03, 0.06, 0.09, 0.12, 0.16, 0.2, 0.3, 0.42, 0.7].map(q => [GKP.LT + 0.12 + q, 2])]; let i = 0;
    const go = () => { const g = gou === s && s.r3 && !s.kof && gouG(); if (!g || i >= at.length) { if (i >= at.length) gouKoWT = 1; c.width = c.height = 0; return; } const [t, w] = at[i++];
      try { x.clearRect(0, 0, W, H); gouKoText(x, g, { t, w, D: 0, HT: GKP.HT, LT: GKP.LT, END: GKP.END, hk: 0, S: S0, fk: { k: me.id } }, W, H, () => [W / 2, H / 2]); createImageBitmap(c, 0, 0, 1, 1).then(b => { b.close(); setTimeout(go, 100); }, () => {}); } catch {} }; setTimeout(() => { go(); const cv = $('#gouCv'), e = cv && gou === s && document.createElement('div'); if (!e) return; e.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:.01;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)'; cv.appendChild(e); setTimeout(() => e.remove(), 400); }, 1200); // 等 1.2 秒：场地先出来、不拖慢开场，这时大家还在选钩子。createImageBitmap = 叫浏览器真的画出来，不用读回来。e = 成绩卡后面的模糊也先做一次（淡到看不见）
  }
  function gouKoFx(r3, o, X, t) { // t = 停格之后的时间
    const F = r3.ko, U = GOU_CH, L = GKO, d = t - L.LAND, q = F.o; if (!F.g.parent) r3.scene.add(F.g); const S = o.S; const pw = o.hk ? 1 : 1.32; F.g.position.set(o.hk ? o.sp.x : o.ox, 0, o.hk ? o.sp.y : o.oz); F.g.rotation.y = -o.sp.A;
    F.crack.visible = d > 0; F.crack.position.y = 2.2; F.crack.scale.setScalar(U * 3.6 * pw * Math.min(1, 0.45 + d * 7)); F.crack.material.opacity = 1;
    F.wave.forEach((m, i) => { const e = d - i * 0.09, k = clamp(e / 0.55, 0, 1); m.visible = e > 0 && k < 1; m.position.y = 5 + i * 3; m.scale.setScalar(U * (0.4 + (2.5 - i * 0.7) * pw * (1 - (1 - k) * (1 - k)))); m.material.opacity = (1 - k) * 0.95; });
    [S.k, S.v].forEach((b, i) => { F.sh[i].position.set(b.x * U, 1.4, (b.z || 0) * U); F.sh[i].scale.setScalar(U * 0.34 * (1 - 0.35 * Math.min(1, b.y))); F.sh[i].visible = i === 0 || d < 0; });
    const a = F.tr[0], b = F.tr[1], ka = gkoE(1.02, 1.12, t) * (1 - gkoE(1.4, 1.5, t)), kb = gkoE(1.42, 1.48, t) * (1 - gkoE(L.LAND, 1.78, t));
    a.visible = ka > 0.01; a.position.set(S.k.x * U, (S.k.y + 0.32) * U, 0); a.rotation.set(0.2, -S.k.yaw, 0); a.scale.setScalar(U * 0.86); a.material.opacity = ka;
    b.visible = kb > 0.01; b.position.set(S.k.x * U, (S.k.y + 0.3) * U, 0.09 * U); b.rotation.set(Math.PI / 2, -clamp((t - 1.42) / 0.16, 0, 1) * 1.7 + 0.9, 0, 'ZXY'); b.scale.setScalar(U * 0.95); b.material.opacity = kb;
    F.dust.visible = d > 0 && d < 1.1; if (F.dust.visible) { F.rd.forEach((r, i) => { const A = i / 18 * 6.283 + r[0] * 0.3, k = 1 - Math.pow(1 - clamp(d / (0.7 + r[1] * 0.4), 0, 1), 2.4), R = U * (0.35 + (1.1 + r[2] * 0.9) * k * pw), z = pw * U * (0.05 + 0.13 * r[3]) * Math.sin(Math.PI * Math.min(1, 0.18 + k * 0.82)); q.position.set(Math.cos(A) * R, U * 0.05 + U * 0.3 * k * r[3], Math.sin(A) * R); q.rotation.set(r[0] * 6, r[1] * 6 + d, 0); q.scale.setScalar(Math.max(0.01, z)); q.updateMatrix(); F.dust.setMatrixAt(i, q.matrix); }); F.dust.instanceMatrix.needsUpdate = true; }
    F.rock.visible = d > 0; if (F.rock.visible) { for (let i = 0; i < 14; i++) { const r = F.rd[i], A = i / 14 * 6.283 + r[2], T1 = 0.35 + r[0] * 0.45, e = Math.min(d, T1), h = pw * 4 * (0.35 + r[0] * 0.75) * (e / T1) * (1 - e / T1); q.position.set(Math.cos(A) * U * (0.4 + (0.7 + r[1]) * e / T1), U * h + 5, Math.sin(A) * U * (0.4 + (0.7 + r[1]) * e / T1)); q.rotation.set(e * 9 * r[1], e * 7, r[3] * 6); q.scale.setScalar(U * (0.045 + r[3] * 0.06)); q.updateMatrix(); F.rock.setMatrixAt(i, q.matrix); } F.rock.instanceMatrix.needsUpdate = true; }
  }
  // ── 开始 / 每格 / 结束 ──
  function gouKoStart(g) { // 看到整场结束的那一刻（画面重画 / 每格都会叫，只会开始一次）
    if (!gou || gou.kof || gou.koD || !g || g.ph !== 'over') return gou && gou.kof; gou.koD = 1; const fk = g.fk; if (!fk || !gou.saw || document.hidden) return null; // 中途才进来 / 重新整理的人直接看成绩
    gou.stop = 0; gou.aim = null; gou.kof = { t0: performance.now(), t: 0, w: 0, hk: !!fk.h, fk, sp: fk.h ? gouKoSpot(fk) : gouKoSpotP(fk), snd: 0, S: null, D: 0, HT: GKO.HT, LT: GKO.LT, END: GKO.END };
    if (!fk.h) { const o = gou.kof, d = Math.hypot(fk.x - fk.kx, fk.y - fk.ky) / GOU_CH; o.D = d > 2.2 ? clamp((d - 0.6) / 9, 0.18, 0.5) : 0; o.HT = GKP.HT + o.D; o.LT = GKP.LT + o.D; o.END = GKP.END + o.D; } // D = 离很远（不是他打的最后一下）：先冲过来
    if (!CHX_AN.gkoK) { CHX_AN.gkoK = { d: 99, m: 'angry', f: p => gouKoPose(p, 'k') }; CHX_AN.gkoV = { d: 99, m: 'hurt', f: p => gouKoPose(p, 'v') }; } return gou.kof;
  }
  function gouKoCard(g) { // 成绩卡：动画演完才出来；重画也不会重头等
    const e = document.querySelector('#gouCv .endcard'); if (!e || !gou) return; const k = gouKoStart(g), n = performance.now(); if (!gou.endT) gou.endT = k ? k.t0 + k.END * 1000 : n + (gou.saw ? 1600 : 200); const L = (gou.endT - n) / 1000; e.style.animationDelay = L.toFixed(2) + 's'; if (!k) return; // 负数 = 已经出来了，重画就直接停在看得到
    const cv = $('#gouCv'); if (L > 0 && cv) cv.addEventListener('pointerdown', ev => { if (!gou || !gou.kof || gou.kof.skip != null || gou.kof.t < GKO.SKIP) return; ev.preventDefault(); gouKoSkip(); }); // 刚打完手指还在乱按：头 0.9 秒不算
  }
  function gouKoSkip() { const k = gou && gou.kof; if (!k || k.skip != null) return; k.skip = k.t; gou.endT = performance.now(); const e = document.querySelector('#gouCv .endcard'); if (e) { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = 'gouEnd .25s both'; } gouKoWin(); }
  function gouKoWin() { const g = gouG(), k = gou && gou.kof; if (!g || (k && k.won) || !fx.once('gouDone:' + g.seed)) return; if (k) k.won = 1; const won = g.team ? g.winT >= 0 && g.team[me.id] === g.winT : g.win === me.id; won ? (sfx.big(), fx.confetti()) : sfx.lose(); }
  function gouKoEnd() { // 收好：藏起特效、人物放回平常的样子
    const k = gou && gou.kof, r3 = gou && gou.r3; if (!k) return; gou.kof = null; if (!r3) return; r3.fov = 0; r3.cam.up.set(0, 1, 0); if (!k.hk) gouKoSink(r3, 0); if (k.sky) { r3.scene.background.copy(k.sky[0]); r3.scene.fog.color.copy(k.sky[0]); }
    for (const o of Object.values(r3.pl)) { if (!o.kf) continue; o.kf = 0; o.gear.scale.setScalar(o.gs); o.hook.visible = true; o.ko = 0; o.an = null; o.c.bones[12].scale.y = 1; o.c.set('idle'); } if (r3.ko) { const F = r3.ko; r3.ko = null; r3.scene.remove(F.g); F.g.traverse(m => { if (m.isInstancedMesh) m.dispose(); if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); }
  }
  function gouKoFrame(G, now, dt) { // 回传 true = 这一格由它画
    const k = gouKoStart(G); if (!k) return false; if (!k.hk && !k.dk) { gouKoFrom(k); gou.endT += now - k.t0; k.t0 = now; } /* 打死的：真的开始画才起跑，出成绩那一下卡住也不会跳过开头 */ k.t = (now - k.t0) / 1000; k.w = k.hk ? gkoW(k.t) : gkoWP(k.t - k.D); const over = k.skip != null ? k.t > k.skip + 0.35 : k.t > k.END + GKO.TAIL;
    if (k.t > k.END) gouKoWin(); if (over) { gouKoEnd(); return false; }
    if (k.skip == null) { const C = k.snC || (k.snC = [[k.D + 0.02, () => { sfx.hit(); fx.vib(40); }], ...(k.hk ? [[0.5, () => sfx.whoosh()]] : [[k.D + 0.27, () => { sfx.hit(); sfx.whoosh(); fx.vib(70); }]]), [k.hk ? GKO.LEAP : k.D + 0.64, () => sfx.whoosh()], [k.hk ? 1.2 : k.D + 0.95, () => sfx.whoosh()], [k.HT, () => { sfx.hit(); sfx.boom(); fx.vib([50, 30, 120]); }], [k.LT, () => { sfx.boom(); sfx.drum(); fx.vib(200); }]]); while (k.snd < C.length && k.t >= C[k.snd][0]) { const q = C[k.snd++]; if (k.t - q[0] < 0.25) q[1](); } } // 卡住跳过去的声音不补放
    try { gouKoDraw(G, k, dt); } catch (e) { console.error('gouKo', e); gouKoSkip(); gouKoEnd(); return false; } return true;
  }
  function gouKoDraw(G, k, dt) {
    const cv = gou.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    k.S = k.hk ? gouKoS(k.w) : gouKoSP(k); if (gou.r3) { const P = gouKo3(G, k, dt, W, H); ctx.clearRect(0, 0, W, H); gouKoText(ctx, G, k, W, H, P); } else gouKo2(ctx, G, k, W, H);
  }
  function gouKoLens(hk, w, tall) { // 镜头在哪里、看哪里（身高算）
    const c = gkoC(w, hk ? GKO_CH : GKO_CP), l = gkoC(w, hk ? GKO_LH : GKO_LP), far = tall ? 1.28 - 0.1 * gkoE(1.7, 2.2, w) : 1.02 + 0.16 * gkoE(1.3, 1.5, w) - 0.22 * gkoE(1.72, 2.15, w), fov = (tall ? 62 : 46) - (hk ? 0 : 7 * gkoE(1.3, 1.44, w) * (1 - gkoE(GKO.HIT, GKO.LAND, w))); if (!tall) l[0] -= 0.85 * gkoE(1.62, 2.05, w);
    return { l, fov, x: l[0] + (c[0] - l[0]) * far, y: Math.max(0.16, l[1] + (c[1] - l[1]) * far), z: c[2] * far };
  }
  function gouKo3(G, k, dt, W, H) {
    const r3 = gou.r3, T = r3.T, U = GOU_CH, sp = k.sp, cA = Math.cos(sp.A), sA = Math.sin(sp.A), S = k.S, w = k.w, cam = r3.cam, L = GKO; if (!r3.ko) gouKoPre();
    if (r3.W !== W || r3.H !== H) { r3.W = W; r3.H = H; r3.renderer.setSize(W, H, false); cam.aspect = W / H; }
    const hk = k.hk, ox = hk ? sp.x : k.ox, oz = hk ? sp.y : k.oz, wx = (x, z) => ox + (x * cA - z * sA) * U, wz = (x, z) => oz + (x * sA + z * cA) * U;
    const tall = H > W, q = gouKoLens(hk, w, tall), l = q.l, bang = Math.max(0, 1 - (k.t - k.HT) / 0.3) * (k.t > k.HT ? (hk ? 0.05 : 0.08) : 0) + Math.max(0, 1 - (k.t - k.LT) / (hk ? 0.5 : 0.6)) * (k.t > k.LT ? (hk ? 0.13 : 0.2) : 0) + (hk ? 0 : 0.035 * gkoE(0.55, 0.58, w) * (1 - gkoE(0.58, 0.8, w))); const sx = Math.sin(k.t * 91) * bang, sy = Math.sin(k.t * 77 + 1) * bang;
    const px = q.x, py = q.y + (hk ? 0 : 1.5 * sp.up * (1 - gkoE(0.78, 1.1, w))), pz = q.z * sp.q; cam.fov = q.fov; cam.aspect = W / H; r3.fov = 0; cam.updateProjectionMatrix(); cam.position.set(wx(px + sx, pz), (py + Math.abs(sy) * 0.5) * U, wz(px + sx, pz)); cam.lookAt(wx(l[0] + sx, 0), (l[1] + sy) * U, wz(l[0] + sx, 0));
    if (!hk && k.t < GKP.SW) gouKoSwing(cam, k, wx(l[0] + sx, 0), (l[1] + sy) * U, wz(l[0] + sx, 0)); else cam.rotateZ((gkoE(1.0, 1.45, w) - gkoE(1.55, 1.85, w)) * -0.13 * sp.q); cam.updateMatrixWorld();
    const soon = !hk && k.t < 0.34, gone = hk ? 1 : gkoE(0.08, 0.34, k.t); r3.myAim.visible = false; r3.aims.forEach(a => (a.visible = false)); if (soon) gouKoSink(r3, gone); else { r3.bushes.show(false, -1); for (const o of Object.values(r3.it)) o.grp.visible = false; if (r3.wg) r3.wg.visible = false; } // 打死的：镜头还没到旁边，草丛先沉下去，不会一下不见
    const mk = id => { let o = r3.pl[id]; if (!o) { o = r3.pl[id] = gou3Hero(id, gouHero(G, id), G.team ? G.team[id] : null); o.on = false; } return o; }, two = [[mk(k.fk.k), S.k, 'gkoK', 0], [mk(k.fk.v), S.v, 'gkoV', 1]];
    for (const [id, o] of Object.entries(r3.pl)) if (id !== k.fk.k && id !== k.fk.v) { const b = gouBench(G, id); if (soon && k.oth[id]) { const a = 1 - gone; if (a !== o.fd) { o.fd = a; o.c.fade(a); skFade(o.mats, a); } o.ring.visible = o.shield.visible = o.glow.visible = false; o.c.tick(dt); continue; } gou3Show(o, !!b); o.ko = 0; if (!b) continue; if (o.fd !== 1) { o.fd = 1; o.c.fade(1); skFade(o.mats, 1); } o.g.position.set(b[0], 0, b[1]); o.c.g.position.copy(o.g.position); o.c.g.rotation.y = Math.atan2(sp.x - b[0], sp.y - b[1]); o.ring.visible = o.shield.visible = o.glow.visible = false; o.c.g.scale.setScalar(1); const an = w > L.LAND ? 'cheer' : 'idle'; if (o.an !== an) o.c.set(o.an = an); o.c.tick(dt); }
    for (const [o, b, an, v] of two) {
      if (!o.kf) { o.kf = 1; o.gs = o.gear.scale.x; o.ko = 1; o.fd = 1; o.c.fade(1); skFade(o.mats, 1); o.c.lod(0); o.c.meshes.line.visible = true; o.c.g.scale.setScalar(1); o.c.set(an); o.c.face(v ? 'hurt' : 'angry'); }
      gou3Show(o, true); o.ring.visible = o.shield.visible = o.glow.visible = false; const x = wx(b.x, b.z || 0), z = wz(b.x, b.z || 0); o.g.position.set(x, 0, z); if (!hk && !(v ? k.dv : k.dk)[3]) o.c.g.scale.setScalar(0.3 + 0.7 * gkoE(0, 0.14, k.t)); if (v && !hk && o.kf === 1 && !k.fl && k.t > k.D + 0.02) { k.fl = 1; o.c.flash('#ffffff', 0.14); } o.c.g.position.set(x, b.y * U, z); o.c.g.rotation.y = Math.PI / 2 - sp.A + b.yaw * (v ? 1 : sp.q); if (!v) { o.c.bones[12].scale.y = 1 + 1.35 * chxKf(w, [1.02, 0, 1.14, 1, 1.64, 1, 1.82, 0]); if (w > 2.3 && o.kf === 1) { o.kf = 2; o.c.face('happy'); } } else if (w > L.HIT && o.kf === 1) { o.kf = 2; o.c.face('ko'); o.c.flash('#ffffff', 0.1); }
      o.gear.scale.setScalar(o.gs * (v ? 1 - 0.5 * gkoE(1.0, 1.4, w) : 1 - 0.5 * gkoE(0.9, 1.1, w) * (1 - gkoE(1.95, 2.25, w)))); // 背上的东西先缩小，不挡住那一脚
      if (!hk) { const z = o.c.meshes.body && o.c.meshes.body.chxZ; if (z && z.px < 60) z.px = 0; } // 镜头还远也每格算动作（不然一秒只有 30 次，一拳会一跳一跳）
      o.c.tick(dt);
    }
    const K = two[0][0], V = two[1][0], out = hk && w < 1.34; K.hook.visible = !out && (w < 0.9 || w > 2.1); V.hook.visible = w < 1.2; if (!r3.hk.length) r3.hk.push(gou3HookObj()); r3.hk.forEach((q, i) => (q.head.visible = q.chain.visible = out && !i));
    r3.scene.matrixWorldAutoUpdate = false; if (out) { // 链子：手 → 胸口
      const q = r3.hk[0], hk = gouHero(G, k.fk.k); K.c.g.updateMatrixWorld(); V.c.g.updateMatrixWorld(); const s = K.c.hr.getWorldPosition(new T.Vector3()), e = V.c.bones[1].getWorldPosition(new T.Vector3()); for (const n of GOU_HK) q.hs[n].visible = n === hk; q.hs[hk].rotation.z = 0; e.x -= cA * 14; e.z -= sA * 14; e.y += 4; q.head.position.copy(e); q.head.rotation.y = Math.PI / 2 - sp.A; q.chain.material.color.set(GOU_ROPE[hk]); q.glow.material.color.set(0xffe08a);
      const d = e.clone().sub(s), n = Math.max(1, d.length()); q.chain.position.copy(s).addScaledVector(d, 0.5); q.chain.scale.set(0.8, n, 0.8); q.chain.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(n)); }
    const bg = r3.scene.background; if (!k.sky) k.sky = [bg.clone(), new T.Color(0x33235e), new T.Color(0xb5421f)]; bg.copy(k.sky[0]).lerp(k.sky[1], gkoE(0.9, 1.2, w) * (1 - gkoE(2.1, 2.8, w))); if (k.t > k.HT) bg.lerp(k.sky[2], Math.max(0, 1 - (k.t - k.HT) / 0.7) ** 2); r3.scene.fog.color.copy(bg); // 转起来天变紫，踢中那一下变红
    gouKoFx(r3, k, G, w); gou3Cull(r3, cam); gou3Batch(r3, true); r3.renderer.render(r3.scene, cam);
    const v = k.pv || (k.pv = new T.Vector3()); return (x, y, z = 0) => { v.set(wx(x, z), y * U, wz(x, z)).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  }
  function gouKoSwing(cam, k, lx, ly, lz) { // 从比赛的镜头甩到旁边：看的点、远近、高低、方向、视角一起顺顺地变，第一格跟比赛最后一格一样
    const o = k.c0, e = gkoE(0, GKP.SW, k.t), p = cam.position, dx = p.x - lx, dy = p.y - ly, dz = p.z - lz, r1 = Math.hypot(dx, dy, dz), da = Math.atan2(dz, dx) - o.az, az = o.az + Math.atan2(Math.sin(da), Math.cos(da)) * e, el = o.el + (Math.asin(clamp(dy / r1, -1, 1)) - o.el) * e, r = Math.exp(o.r + (Math.log(r1) - o.r) * e), x = o.x + (lx - o.x) * e, y = o.y + (ly - o.y) * e, z = o.z + (lz - o.z) * e;
    cam.fov = o.fov + (cam.fov - o.fov) * e; cam.updateProjectionMatrix(); p.set(x + Math.cos(az) * Math.cos(el) * r, y + Math.sin(el) * r, z + Math.sin(az) * Math.cos(el) * r); cam.lookAt(x, y, z);
  }
  function gouKoSink(r3, e) { const c = r3.my ? [r3.my.bushes.mesh] : (r3.culls || []).filter(q => q.per === 7).flatMap(q => q.im); for (const m of c) { m.position.y = -150 * e; m.updateMatrix(); } } // 草丛沉到地下 0..1
  function gouKoText(ctx, G, k, W, H, P) { // 字、速度线、踢中的闪光（盖在 3D 上面）
    const t = k.t, w = k.w, L = GKO, hk = k.hk, m = Math.min(W, H), bar = H * 0.075 * gkoE(0, 0.18, t); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const sl = hk ? Math.max(gkoE(0.45, 0.65, t) * (1 - gkoE(1.0, 1.15, t)), 0.8 * gkoE(1.1, 1.3, t) * (1 - gkoE(k.HT, k.HT + 0.2, t))) : Math.max(gkoE(0.56, 0.62, w) * (1 - gkoE(0.8, 1.0, w)), 0.9 * gkoE(1.15, 1.4, w) * (1 - gkoE(k.HT, k.HT + 0.2, t))); if (sl > 0.01) { let s = 1 + Math.floor(t * 28) * 97; const r = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; r(); ctx.fillStyle = `rgba(255,255,255,${0.42 * sl})`; const R = Math.hypot(W, H) / 2; for (let i = 0; i < 26; i++) { const a = (i + r()) / 26 * 6.283, q = 0.004 + r() * 0.011, n = R * (0.62 + r() * 0.25); ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * n, H / 2 + Math.sin(a) * n); ctx.lineTo(W / 2 + Math.cos(a - q) * R * 1.05, H / 2 + Math.sin(a - q) * R * 1.05); ctx.lineTo(W / 2 + Math.cos(a + q) * R * 1.05, H / 2 + Math.sin(a + q) * R * 1.05); ctx.fill(); } }
    const f0 = hk ? Math.max(0, 1 - t / 0.16) : 0, fh = t > k.HT ? Math.max(0, 1 - (t - k.HT) / 0.1) : 0; if (f0 > 0) { ctx.fillStyle = `rgba(255,255,255,${f0 * 0.9})`; ctx.fillRect(0, 0, W, H); }
    const u1 = hk ? 1 : (t - k.D - 0.03) / 0.15, u2 = hk ? 1 : (w - 0.565) / 0.13, fp = u1 > 0 && u1 < 1 ? 1 - u1 : u2 > 0 && u2 < 1 ? 1 - u2 : 0, fb = fp || fh; // fp = 拳头打中、挑飞那两下
    if (P && fb > 0) { const [x, y] = fp ? P(k.S.v.x - 0.13, k.S.v.y + 0.36, k.S.v.z) : P(0.02, k.S.v.y + 0.3), fh = fb; ctx.fillStyle = `rgba(255,255,255,${(fp ? 0.1 : 0.3) * fh})`; ctx.fillRect(0, 0, W, H); const R = m * (fp ? 0.09 + 0.07 * (1 - fh) + 0.1 * (u2 > 0) : (0.3 + 0.16 * (1 - fh)) * (hk ? 1 : 1.25)); for (const [q, col] of [[1, '#ff922b'], [0.72, '#ffe066'], [0.42, '#fff']]) { ctx.globalAlpha = Math.min(1, fh * 1.3); ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + 0.2, r = R * q * (i % 2 ? 0.36 : 0.75 + 0.25 * Math.sin(i * 5.1)); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.fillStyle = '#08060c'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
    const word = (s, x, y, px, col, ow, sc, rot, al) => { if (al <= 0) return; ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.font = `900 ${Math.round(px)}px system-ui, sans-serif`; ctx.strokeStyle = '#1d1029'; ctx.lineWidth = ow; ctx.strokeText(s, 0, 0); ctx.fillStyle = col; ctx.fillText(s, 0, 0); ctx.restore(); };
    const a0 = gkoE(0.05, 0.16, t) * (1 - gkoE(0.8, 0.95, t)); word('最后一击', W / 2, H * 0.2, m * 0.1, '#fff', m * 0.026, 1.25 - 0.25 * gkoE(0.05, 0.2, t), -0.05, a0);
    const T1 = k.LT + 0.12, tall = H > W, tx = tall ? W / 2 : W * 0.24, q = clamp((t - T1) / 0.2, 0, 1); if (q > 0) { const s = 1 + 1.6 * (1 - q) * (1 - q) + 0.06 * Math.sin(Math.min(1, (t - T1) / 0.45) * Math.PI) * (q === 1 ? 1 : 0), px = tall ? Math.min(W * 0.36, H * 0.32) : Math.min(W * 0.165, H * 0.4), y = H * (tall ? 0.24 : 0.4), g = ctx.createLinearGradient(0, -px / 2, 0, px / 2); g.addColorStop(0, '#fff3a3'); g.addColorStop(0.5, '#ffb52e'); g.addColorStop(1, '#ff5630'); word('K.O.', tx, y, px, g, px * 0.16, s, -0.07, Math.min(1, q * 2));
      const u = gkoE(T1 + 0.22, T1 + 0.4, t), nm = (G.team ? GOU_TN[G.winT] + ' · ' : '') + pname(k.fk.k); if (u > 0) { let z = m * 0.085; ctx.font = `900 ${z}px system-ui, sans-serif`; const nw = ctx.measureText(nm + ' 赢了').width; const mw = W * (tall ? 0.86 : 0.44); if (nw > mw) z *= mw / nw; word(nm + ' 赢了', tx + (1 - u) * W * 0.2, H * (tall ? 0.8 : 0.7), z, '#fff', z * 0.26, 1, 0, u); } }
    if (t > L.SKIP && t < k.END - 0.3) { ctx.globalAlpha = 0.6; ctx.font = `600 12px system-ui, sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText('点一下跳过', W / 2, H - bar / 2); }
    ctx.restore();
  }
  function gouKo2(ctx, G, k, W, H) { // 2D 简单版：同一条时间线，侧面看
    const S = k.S, w = k.w, L = GKO, u = Math.min(W / 3.6, H / 3.4), gy = H * 0.72, bang = k.t > k.LT ? Math.max(0, 1 - (k.t - k.LT) / 0.45) * (k.hk ? 1 : 1.5) : 0, sx = Math.sin(k.t * 90) * bang * 12, sy = Math.sin(k.t * 73) * bang * 10, cx = k.hk ? 1.5 * (1 - gkoE(0.45, 1.1, w)) : 0, X = x => W / 2 + (x - cx + 0.25) * u + sx, Y = y => gy - y * u + sy;
    const e0 = k.hk ? 1 : gkoE(0, 0.26, k.t); ctx.globalAlpha = e0 < 1 ? 0.12 + 0.6 * e0 : 1; // 打死的：侧面的画面盖在比赛最后一格上面，慢慢变实；人从真的位置滑过来
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1c2b4a'); g.addColorStop(0.72, '#3d4d74'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.fillStyle = GM.th.s[0]; ctx.fillRect(0, gy + sy - u * 0.12, W, H); ctx.globalAlpha = 1;
    const d = w - L.LAND; if (d > 0) { ctx.strokeStyle = '#2a1b3d'; ctx.lineCap = 'round'; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + 0.2, r = u * (0.5 + 0.35 * Math.sin(i * 7)) * Math.min(1, 0.4 + d * 6) * 1.6; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(0) + Math.cos(a + 0.2) * r * 0.5, Y(0) + Math.sin(a + 0.2) * r * 0.14); ctx.lineTo(X(0) + Math.cos(a) * r, Y(0) + Math.sin(a) * r * 0.3); ctx.stroke(); } const q = clamp(d / 0.6, 0, 1); if (q < 1) { ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 8 * (1 - q) + 1; ctx.beginPath(); ctx.ellipse(X(0), Y(0), u * (0.3 + 2 * q), u * (0.1 + 0.5 * q), 0, 0, 7); ctx.stroke(); ctx.fillStyle = '#d9cbb0'; for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; ctx.beginPath(); ctx.arc(X(s * (0.3 + (0.6 + (i * 37 % 10) / 10) * q)), Y(0.1 + (i * 53 % 10) / 20 * q), u * 0.13 * (1 - q * 0.6), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; } }
    const P0 = !k.hk && e0 < 1 && gou.P, mv = (x, y, id) => { if (!P0) return [x, y]; const p = gouOf(id) || { x: k.fk.x, y: k.fk.y }, q = P0(p.x, p.y, 0); return [q.x + (x - q.x) * e0, q.y + (y - q.y) * e0]; }, [kx, ky] = mv(X(S.k.x), Y(S.k.y), k.fk.k), [vx, vy] = mv(X(S.v.x), Y(S.v.y), k.fk.v), us = P0 ? Math.min(u, gou.pxu * GOU.R * 3.3) + (u - Math.min(u, gou.pxu * GOU.R * 3.3)) * e0 : u, fly = k.hk ? w > 0.5 : w > 0.57, tm = id => (G.team ? G.team[id] : null);
    if (k.hk && w < 1.34) { ctx.strokeStyle = '#d6dde3'; ctx.lineWidth = Math.max(3, u * 0.05); ctx.setLineDash([u * 0.08, u * 0.05]); ctx.beginPath(); ctx.moveTo(kx + u * 0.2, ky - u * 0.45); ctx.lineTo(vx, vy - u * 0.45); ctx.stroke(); ctx.setLineDash([]); }
    chx2(ctx, k.fk.v, vx, vy, us, { anim: d > 0.2 ? 'ko' : fly ? 'fall' : 'hit', t: d > 0.2 ? 9 : 0.18, yaw: -Math.PI / 2, rot: d > 0.2 ? 0 : 1.4 * gkoE(1.1, 1.45, w), mood: w > L.HIT ? 'ko' : 'hurt', even: true, team: tm(k.fk.v), shadow: false });
    const air = w > L.LEAP && w < L.FEET, spin = clamp((w - L.LEAP) / 0.48, 0, 1); chx2(ctx, k.fk.k, kx, ky, us, { anim: air ? (w > 1.38 ? 'kick' : 'jump') : w > 2.25 ? 'cheer' : k.hk && w < 0.9 ? 'pull' : !k.hk && w < 0.3 ? 'run' : !k.hk && w < 0.86 ? 'punch' : 'land', t: air && w > 1.38 ? 0.18 : !k.hk && w >= 0.3 && w < 0.86 ? 0.13 : w > 2.25 || w < 0.9 ? w : 0.1, yaw: Math.PI / 2 - (air ? spin * Math.PI * 2 : 0), rot: air ? 0.35 * gkoE(L.HIT, L.LAND, w) - 0.4 * gkoE(1.3, 1.45, w) * (1 - gkoE(L.HIT, L.LAND, w)) : 0, mood: w > 2.25 ? 'happy' : 'angry', even: true, team: tm(k.fk.k), shadow: false });
    gouKoText(ctx, G, k, W, H, (x, y) => (e0 < 1 ? [vx + (x - S.v.x) * us, vy - (y - S.v.y) * us] : [X(x), Y(y)]));
  }
