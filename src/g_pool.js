  // ═════════ 🎱 8 球 / 🔴 斯诺克（2026-12-22 加）═════════
  // 两个游戏共用这一个文件：同一套物理、同一套画面，只有规则不一样。两边轮流打（最多 8 个人分两边，同一边的人轮流上），其他人看直播；一个人就跟电脑打（三个等级），离线也能玩。
  // 物理：固定 5 毫秒一步；球跟球、球跟库边 / 袋口圆角都是「算出刚好碰到的那一刻」再弹（最大力开球也不会穿过去、停下来不会叠在一起）；
  //       滑动摩擦 → 变成纯滚动 → 滚动摩擦；高杆 / 低杆 / 左右塞（塞只影响吃库的方向）；袋口有斜面和圆角，打歪会在袋口弹出来。
  //       模拟里面只用 + − × ÷ 和开根号（不用 sin / cos），所以每台手机算出来一模一样。
  // 同步：一杆只有一个人说了算。出杆的人（电脑 = 房主）算完整杆，把「这一杆（白球位置、方向、力、塞）+ 停下来的位置 + 规则结果」一次 save 进 st.g；
  //       每台手机用上一杆的位置重播同一杆，播完对到 st.g.b（本来就一样，所以不会跳）。瞄准的时候轻轻广播 'tqa'（只留最新，没有别的真人就不发）。
  //  · 出杆的人掉线：等 6 秒，房主让电脑帮他打这一杆。计时（房主选）：时间到 = 犯规。重连：直接看到 st.g 的球。
  // 这一段（到「tq:ui」那一行之前）不碰画面、不碰网络：物理 + 规则 + 电脑，test/t_pool.js 直接在 node 里跑。
  const TQ = { G: 9800, MU_S: 0.12, MU_R: 0.012, DRAG: 0.2, MU_SP: 0.05, E_B: 0.95, E_C: 0.82, K_C: 0.5, MU_C: 0.2, DT: 0.005, V_STOP: 5, T_MAX: 40, EVMAX: 400 };
  const TQ_CN = { 16: '黄', 17: '绿', 18: '棕', 19: '蓝', 20: '粉', 21: '黑' }, TQ_COL = ['#f4f1e6', '#f5c518', '#2456c9', '#d63a2f', '#6b3fa0', '#f07f1f', '#1f8f4d', '#8a2f2a', '#15130f'];
  const tqVal = id => (id >= 1 && id <= 15 ? 1 : id >= 16 ? id - 14 : 0);

  // ── 球台：直的库边 + 每个袋口两边的圆角和斜面 + 6 个袋 ──
  function tqTable(kind) {
    const sn = kind === 'snooker', L = sn ? 2700 : 2000, W = L / 2, R = sn ? 27 : 29;
    const cm = (sn ? 2.55 : 3.0) * R, sm = (sn ? 2.05 : 2.3) * R, rho = (sn ? 0.8 : 0.25) * R, jl = 2.4 * R;
    const T = { kind, sn, L, W, R, rho, cm, sm, segs: [], circs: [], pk: [], vmax: sn ? 6200 : 5600 };
    const unit = (x, y) => { const d = Math.sqrt(x * x + y * y); return [x / d, y / d]; };
    const CA = unit(0.788, 0.616), SA = unit(0.242, 0.97); // 袋口斜面相对库边转的角度（角袋 38°、中袋 76°）：写死数字，不用 cos / sin
    const seg = (ax, ay, bx, by, nx, ny, j) => { const dx = bx - ax, dy = by - ay, len = Math.sqrt(dx * dx + dy * dy); T.segs.push({ ax, ay, bx, by, tx: dx / len, ty: dy / len, len, nx, ny, j: j || 0, pk: -1 }); };
    const nose = (px, py, tx, ty, nx, ny, a) => { // 库边在 (px,py) 结束；t = 沿着库边往袋口；n = 朝台面
      const cx = px - nx * rho, cy = py - ny * rho; T.circs.push({ x: cx, y: cy, r: rho });
      const jdx = tx * a[0] - nx * a[1], jdy = ty * a[0] - ny * a[1], jnx = nx * a[0] + tx * a[1], jny = ny * a[0] + ty * a[1];
      const sx = cx + jnx * rho, sy = cy + jny * rho; seg(sx, sy, sx + jdx * jl, sy + jdy * jl, jnx, jny, 1);
    };
    const rail = (ax, ay, bx, by, nx, ny, ja, jb) => { seg(ax, ay, bx, by, nx, ny); const d = unit(bx - ax, by - ay); nose(ax, ay, -d[0], -d[1], nx, ny, ja); nose(bx, by, d[0], d[1], nx, ny, jb); };
    rail(cm, 0, L / 2 - sm, 0, 0, 1, CA, SA); rail(L / 2 + sm, 0, L - cm, 0, 0, 1, SA, CA);
    rail(cm, W, L / 2 - sm, W, 0, -1, CA, SA); rail(L / 2 + sm, W, L - cm, W, 0, -1, SA, CA);
    rail(0, cm, 0, W - cm, 1, 0, CA, CA); rail(L, cm, L, W - cm, -1, 0, CA, CA);
    const q = 1.2 * R, h = Math.sqrt(0.5);
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) T.pk.push({ x: sx ? L + q : -q, y: sy ? W + q : -q, r: 2.2 * R, ax: sx ? L - 0.6 * R : 0.6 * R, ay: sy ? W - 0.6 * R : 0.6 * R, nx: sx ? -h : h, ny: sy ? -h : h, side: 0 });
    for (const sy of [0, 1]) T.pk.push({ x: L / 2, y: sy ? W + 1.8 * R : -1.8 * R, r: 1.9 * R, ax: L / 2, ay: sy ? W + 0.2 * R : -0.2 * R, nx: 0, ny: sy ? -1 : 1, side: 1 });
    for (const s of T.segs) if (s.j) { let bd = 1e18; T.pk.forEach((p, k) => { const dx = p.x - s.bx, dy = p.y - s.by, d = dx * dx + dy * dy; if (d < bd) { bd = d; s.pk = k; } }); }
    if (sn) { T.bx = 558; T.dr = 221; T.spot = { 16: [558, W / 2 + 221], 17: [558, W / 2 - 221], 18: [558, W / 2], 19: [L / 2, W / 2], 20: [L * 0.75, W / 2], 21: [L - 245, W / 2] }; }
    else { T.bx = L / 4; T.foot = [L * 0.75, W / 2]; }
    return T;
  }
  const TQ_T = {}; const tqT = kind => TQ_T[kind] || (TQ_T[kind] = tqTable(kind));

  // ── 摆球 ──
  function tqRack8(T, rnd) { // 三角：黑 8 在中间，最后一排两个角一全一花，其他随机
    const R = T.R, g = R + 0.03, dx = Math.sqrt(3) * g, lay = new Array(16).fill(0), pos = [];
    for (let r = 0; r < 5; r++) for (let k = 0; k <= r; k++) pos.push([T.foot[0] + r * dx, T.foot[1] + (2 * k - r) * g]);
    const sol = [1, 2, 3, 4, 5, 6, 7], str = [9, 10, 11, 12, 13, 14, 15], pick = a => a.splice(Math.floor(rnd() * a.length), 1)[0];
    const ord = new Array(15).fill(0); ord[4] = 8; const flip = rnd() < 0.5; ord[10] = pick(flip ? sol : str); ord[14] = pick(flip ? str : sol);
    const rest = sol.concat(str); for (let i = 0; i < 15; i++) if (!ord[i]) ord[i] = pick(rest);
    ord.forEach((id, i) => (lay[id] = pos[i])); lay[0] = [T.L / 4, T.W / 2]; return lay;
  }
  function tqRackSn(T, reds) { // 红球 15 / 10 / 6 颗（三角 5 / 4 / 3 排），彩球在自己的点上
    const R = T.R, g = R + 0.03, dx = Math.sqrt(3) * g, lay = new Array(22).fill(0), rows = reds >= 15 ? 5 : reds >= 10 ? 4 : 3, ax = T.spot[20][0] + 2 * R + 2; let id = 1;
    for (let r = 0; r < rows; r++) for (let k = 0; k <= r; k++) lay[id++] = [ax + r * dx, T.W / 2 + (2 * k - r) * g];
    for (let c = 16; c <= 21; c++) lay[c] = T.spot[c].slice();
    lay[0] = [T.bx - 40, T.W / 2 + T.dr * 0.55]; return lay;
  }

  // ── 物理 ──
  function tqSimNew(T, lay, sh) { // sh：{ cx, cy 白球位置, dx, dy 方向（长度 1）, v 速度, a 左右塞 -1..1（正 = 打右边）, b 高低杆 -1..1（正 = 高杆） }
    const B = lay.map((p, i) => ({ id: i, x: p ? p[0] : 0, y: p ? p[1] : 0, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: p ? 1 : 0, mv: false }));
    const c = B[0], k = 1.25 * sh.v / T.R; c.on = 1; c.x = sh.cx; c.y = sh.cy; c.vx = sh.dx * sh.v; c.vy = sh.dy * sh.v; c.wy = sh.b * k * sh.dx; c.wx = -sh.b * k * sh.dy; c.wz = -sh.a * k;
    return { T, B, t: 0, done: false, first: null, pots: [], cush: 0, hits: 0, snd: [], bad: false, oob: 0 }; // oob：不是从袋口进去的（不应该发生，测试会看）
  }
  function tqFric(b, R) {
    const DT = TQ.DT, ux = b.vx - R * b.wy, uy = b.vy + R * b.wx, us = Math.sqrt(ux * ux + uy * uy), a = TQ.MU_S * TQ.G * DT;
    if (us > 3.5 * a) { const k = 2.5 * a / R, ex = ux / us, ey = uy / us; b.vx -= a * ex; b.vy -= a * ey; b.wx -= k * ey; b.wy += k * ex; } // 还在滑：摩擦一边改速度、一边改旋转
    else { // 纯滚动
      if (us > 0) { b.vx = (5 * b.vx + 2 * R * b.wy) / 7; b.vy = (5 * b.vy - 2 * R * b.wx) / 7; }
      const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy), dec = (TQ.MU_R * TQ.G + TQ.DRAG * sp) * DT;
      if (sp <= dec || sp < TQ.V_STOP) { b.vx = 0; b.vy = 0; } else { const f = (sp - dec) / sp; b.vx *= f; b.vy *= f; }
      b.wy = b.vx / R; b.wx = -b.vy / R;
    }
    if (b.wz !== 0) { const dz = 2.5 * TQ.MU_SP * TQ.G * DT / R; b.wz = b.wz > dz ? b.wz - dz : b.wz < -dz ? b.wz + dz : 0; }
  }
  function tqBounce(S, b, nx, ny) { // 吃库：n = 朝台面的方向
    const R = S.T.R, vn = b.vx * nx + b.vy * ny, tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty, slip = vt - R * b.wz, jn = -(1 + TQ.E_C) * vn, lim = TQ.MU_C * jn;
    let jt = -slip * 2 / 7; if (jt > lim) jt = lim; else if (jt < -lim) jt = -lim;
    b.vx += jn * nx + jt * tx; b.vy += jn * ny + jt * ty; b.wz -= 2.5 * jt / R;
    const sx = R * b.wy, sy = -R * b.wx, sn = sx * nx + sy * ny, k = (1 + TQ.K_C) * sn, s2x = sx - k * nx, s2y = sy - k * ny; b.wy = s2x / R; b.wx = -s2y / R; // 往库边滚的那一份旋转：反过来、打折
    b.mv = b.vx !== 0 || b.vy !== 0;
    if (S.first != null) S.cush++; S.hits++; S.snd.push([2, -vn]);
  }
  function tqStep(S) {
    const T = S.T, B = S.B, R = T.R, L = T.L, W = T.W, n = B.length, R4 = 4 * R * R, segs = T.segs, circs = T.circs;
    for (let i = 0; i < n; i++) { const b = B[i]; if (!b.on) continue; if (b.vx !== 0 || b.vy !== 0 || b.wx !== 0 || b.wy !== 0 || b.wz !== 0) tqFric(b, R); b.mv = b.vx !== 0 || b.vy !== 0; }
    let rem = TQ.DT, it = 0;
    while (rem > 0 && it++ < TQ.EVMAX) {
      let tm = rem, ek = 0, ea = null, eb = null, enx = 0, eny = 0;
      for (let i = 0; i < n; i++) {
        const a = B[i]; if (!a.on) continue;
        for (let j = i + 1; j < n; j++) {
          const c = B[j]; if (!c.on || (!a.mv && !c.mv)) continue;
          const dx = c.x - a.x, dy = c.y - a.y, dvx = c.vx - a.vx, dvy = c.vy - a.vy, bb = dx * dvx + dy * dvy; if (bb >= 0) continue;
          const cc = dx * dx + dy * dy - R4; let t = 0;
          if (cc > 0) { const aa = dvx * dvx + dvy * dvy, disc = bb * bb - aa * cc; if (disc < 0) continue; t = (-bb - Math.sqrt(disc)) / aa; }
          if (t < tm) { tm = t; ek = 1; ea = a; eb = c; }
        }
        if (!a.mv) continue;
        const reach = R + T.rho + (Math.abs(a.vx) + Math.abs(a.vy)) * rem + 1;
        if (a.x > reach && a.x < L - reach && a.y > reach && a.y < W - reach) continue; // 离库边还远
        for (let k = 0; k < segs.length; k++) {
          const s = segs[k], vn = a.vx * s.nx + a.vy * s.ny; if (vn >= 0) continue;
          const d = (a.x - s.ax) * s.nx + (a.y - s.ay) * s.ny - R; if (d < -R) continue;
          const t = d <= 0 ? 0 : d / -vn; if (t >= tm) continue;
          const u = (a.x + a.vx * t - s.ax) * s.tx + (a.y + a.vy * t - s.ay) * s.ty; if (u < 0 || u > s.len) continue;
          tm = t; ek = 2; ea = a; enx = s.nx; eny = s.ny;
        }
        for (let k = 0; k < circs.length; k++) {
          const c = circs[k], dx = a.x - c.x, dy = a.y - c.y, bb = dx * a.vx + dy * a.vy; if (bb >= 0) continue;
          const rr = R + c.r, cc = dx * dx + dy * dy - rr * rr; let t = 0;
          if (cc > 0) { const aa = a.vx * a.vx + a.vy * a.vy, disc = bb * bb - aa * cc; if (disc < 0) continue; t = (-bb - Math.sqrt(disc)) / aa; }
          if (t >= tm) continue;
          tm = t; ek = 3; ea = a; enx = c.x; eny = c.y;
        }
      }
      if (tm > 0) for (let i = 0; i < n; i++) { const b = B[i]; if (b.on && b.mv) { b.x += b.vx * tm; b.y += b.vy * tm; } }
      rem -= tm;
      if (ek === 1) { // 球碰球：沿着两颗球心的方向交换速度（旋转不变 → 高杆会跟、低杆会缩）
        const dx = eb.x - ea.x, dy = eb.y - ea.y, d = Math.sqrt(dx * dx + dy * dy), nx = dx / d, ny = dy / d, vn = (ea.vx - eb.vx) * nx + (ea.vy - eb.vy) * ny, J = (1 + TQ.E_B) * 0.5 * vn;
        ea.vx -= J * nx; ea.vy -= J * ny; eb.vx += J * nx; eb.vy += J * ny; ea.mv = ea.vx !== 0 || ea.vy !== 0; eb.mv = eb.vx !== 0 || eb.vy !== 0;
        if (S.first == null && (ea.id === 0 || eb.id === 0)) S.first = ea.id === 0 ? eb.id : ea.id;
        S.hits++; S.snd.push([1, vn]);
      } else if (ek === 2) tqBounce(S, ea, enx, eny);
      else if (ek === 3) { const dx = ea.x - enx, dy = ea.y - eny, d = Math.sqrt(dx * dx + dy * dy); tqBounce(S, ea, dx / d, dy / d); }
      else break;
    }
    let live = false;
    for (let i = 0; i < n; i++) {
      const b = B[i]; if (!b.on) continue;
      if (b.mv) {
        let pk = -1;
        for (let k = 0; k < 6; k++) { const p = T.pk[k], dx = b.x - p.x, dy = b.y - p.y; if (dx * dx + dy * dy < p.r * p.r) { pk = k; break; } }
        if (pk < 0 && (b.x < -R || b.x > L + R || b.y < -R || b.y > W + R)) { S.oob++; let bd = 1e18; for (let k = 0; k < 6; k++) { const p = T.pk[k], dx = b.x - p.x, dy = b.y - p.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; pk = k; } } }
        if (pk >= 0) { S.pots.push([b.id, pk]); S.snd.push([3, Math.sqrt(b.vx * b.vx + b.vy * b.vy)]); b.on = 0; b.vx = b.vy = b.wx = b.wy = b.wz = 0; b.mv = false; continue; }
      }
      if (b.x !== b.x || b.y !== b.y || b.vx !== b.vx || b.vy !== b.vy) S.bad = true;
      if (b.vx !== 0 || b.vy !== 0 || b.wx !== 0 || b.wy !== 0) live = true;
    }
    S.t += TQ.DT;
    if (!live || S.t > TQ.T_MAX || S.bad) { S.done = true; for (let i = 0; i < n; i++) { const b = B[i]; b.vx = b.vy = b.wx = b.wy = b.wz = 0; b.mv = false; } tqSettle(T, B); }
  }
  function tqSettle(T, B) { // 停下来以后：万一有两颗球叠了一点点（小数误差），推开
    const R = T.R, D = 2 * R;
    for (let pass = 0; pass < 8; pass++) { let any = false;
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], c = B[j]; if (!a.on || !c.on) continue; const dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= D * D || d2 === 0) continue; const d = Math.sqrt(d2), k = (D - d) / 2 + 1e-7; a.x -= dx / d * k; a.y -= dy / d * k; c.x += dx / d * k; c.y += dy / d * k; any = true; }
      if (!any) break; }
  }
  const tqLayOf = B => B.map(b => (b.on ? [b.x, b.y] : 0));
  function tqRun(T, lay, sh) { const S = tqSimNew(T, lay, sh); let g = 0; while (!S.done && g++ < 20000) { tqStep(S); S.snd.length = 0; } return { lay: tqLayOf(S.B), first: S.first, pots: S.pots, cush: S.cush, time: S.t, bad: S.bad, oob: S.oob }; }
  const tqEnergy = S => { let e = 0; const R2 = S.T.R * S.T.R; for (const b of S.B) if (b.on) e += 0.5 * (b.vx * b.vx + b.vy * b.vy) + 0.2 * R2 * (b.wx * b.wx + b.wy * b.wy + b.wz * b.wz); return e; };

  // 瞄准线：白球沿着 (dx,dy) 走，先碰到什么。回 { d 走多远, k: 'ball' | 'rail' | 'pocket', id, gx, gy 那一刻白球在哪, nx, ny 碰的方向 }
  function tqCast(T, lay, cx, cy, dx, dy) {
    const R = T.R, R4 = 4 * R * R; let tm = 1e9, out = { d: T.L * 2, k: 'pocket', id: -1, gx: 0, gy: 0, nx: 0, ny: 0 };
    for (let i = 1; i < lay.length; i++) { const p = lay[i]; if (!p) continue; const ox = p[0] - cx, oy = p[1] - cy, bb = ox * dx + oy * dy; if (bb <= 0) continue; const cc = ox * ox + oy * oy - R4, disc = bb * bb - cc; if (disc < 0) continue; const t = cc <= 0 ? 0 : bb - Math.sqrt(disc); if (t < tm) { tm = t; out = { d: t, k: 'ball', id: i }; } }
    for (const s of T.segs) { const vn = dx * s.nx + dy * s.ny; if (vn >= 0) continue; const d = (cx - s.ax) * s.nx + (cy - s.ay) * s.ny - R; if (d < -R) continue; const t = d <= 0 ? 0 : d / -vn; if (t >= tm) continue; const u = (cx + dx * t - s.ax) * s.tx + (cy + dy * t - s.ay) * s.ty; if (u < 0 || u > s.len) continue; tm = t; out = { d: t, k: 'rail', id: -1, nx: s.nx, ny: s.ny }; }
    for (const c of T.circs) { const ox = cx - c.x, oy = cy - c.y, bb = ox * dx + oy * dy; if (bb >= 0) continue; const rr = R + c.r, cc = ox * ox + oy * oy - rr * rr, disc = bb * bb - cc; if (disc < 0) continue; const t = cc <= 0 ? 0 : -bb - Math.sqrt(disc); if (t >= tm) continue; tm = t; const gx = cx + dx * t, gy = cy + dy * t; out = { d: t, k: 'rail', id: -1, nx: (gx - c.x) / rr, ny: (gy - c.y) / rr }; }
    out.gx = cx + dx * out.d; out.gy = cy + dy * out.d;
    if (out.k === 'ball') { const p = lay[out.id]; out.nx = (p[0] - out.gx) / (2 * R); out.ny = (p[1] - out.gy) / (2 * R); }
    return out;
  }
  // 白球可不可以放这里。zone：1 = 哪里都可以，2 = 开球线后面（8 球开球），3 = D 区里面（斯诺克）
  function tqSpotOk(T, lay, x, y, zone, skip = 0) {
    const R = T.R; if (!(x >= R && x <= T.L - R && y >= R && y <= T.W - R)) return false;
    if (zone === 2 && x > T.bx) return false;
    if (zone === 3) { const dx = x - T.bx, dy = y - T.W / 2; if (x > T.bx || dx * dx + dy * dy > T.dr * T.dr) return false; }
    const D = 2 * R + 0.5; for (let i = 0; i < lay.length; i++) { if (i === skip) continue; const p = lay[i]; if (!p) continue; const dx = p[0] - x, dy = p[1] - y; if (dx * dx + dy * dy < D * D) return false; }
    return true;
  }
  function tqFreeNear(T, lay, x, y, zone, skip) { // 从 (x,y) 开始找最近的空位（一圈一圈找）
    if (tqSpotOk(T, lay, x, y, zone, skip)) return [x, y];
    for (let r = 4; r < T.L; r += 4) for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (tqSpotOk(T, lay, px, py, zone, skip)) return [px, py]; }
    return [x, y];
  }
  const tqShooter = g => { const s = g.sides[g.turn]; return s[g.si[g.turn] % s.length]; };
  const tqPass = g => { g.si[g.turn]++; g.turn = 1 - g.turn; };
  const tqLeft = (lay, a, b) => { let n = 0; for (let i = a; i <= b; i++) if (lay[i]) n++; return n; };

  // ── 规则：8 球 ──
  // g.grp：null = 还没分；0 / 1 = 第 0 边打全色 / 花色。g.brk：下一杆是开球。g.hand：0 没有，1 白球随便放，2 开球线后面
  const tqMine8 = (g, side) => (g.grp == null ? -1 : side === 0 ? g.grp : 1 - g.grp);
  const tqGrpOf = id => (id >= 1 && id <= 7 ? 0 : id >= 9 && id <= 15 ? 1 : -1), TQ_GN = ['全色（1–7）', '花色（9–15）'];
  function tqJudge8(T, g, sh, res) {
    const me = g.turn, opp = 1 - me, A = '@' + me, Bn = '@' + opp, pre = g.b, b = res.lay.slice(), pots = res.pots.map(p => p[0]), cueIn = pots.includes(0), eight = res.pots.find(p => p[0] === 8), obj = pots.filter(id => id && id !== 8);
    const my = tqMine8(g, me), on8 = my >= 0 && tqLeft(pre, my ? 9 : 1, my ? 15 : 7) === 0, wasBrk = g.brk;
    let foul = '';
    if (res.first == null) foul = '没有碰到任何球';
    else if (wasBrk) foul = '';
    else if (my < 0) { if (res.first === 8) foul = '还没分花色，不可以先碰黑 8'; }
    else if (on8) { if (res.first !== 8) foul = '要先碰到黑 8'; }
    else if (tqGrpOf(res.first) !== my) foul = res.first === 8 ? '自己的球还没打完，不可以先碰黑 8' : '先碰到的不是自己的球';
    if (!foul && !res.pots.length && !res.cush) foul = '碰到球以后，没有球碰到边';
    if (cueIn) foul = '白球进袋';
    g.b = b; g.brk = false; g.hand = 0; g.fl = foul; g.n++;
    if (cueIn) b[0] = tqFreeNear(T, b, T.bx, T.W / 2, 1, 0);
    if (eight && wasBrk) { b[8] = tqFreeNear(T, b, T.foot[0], T.foot[1], 1, 8); } // 开球进黑 8：不算输赢，黑 8 放回去
    else if (eight) {
      const callBad = g.o.call && sh.call !== eight[1], ok = on8 && !foul && !callBad;
      g.ph = 'over'; g.win = ok ? me : opp;
      g.msg = ok ? `${A} 打进黑 8，赢了！` : !on8 ? `${A} 自己的球还没打完就把黑 8 打进了 → ${Bn} 赢` : foul ? `${A} 打进黑 8 的时候犯规（${foul}）→ ${Bn} 赢` : `黑 8 进了不是指定的袋 → ${Bn} 赢`;
      return;
    }
    if (foul) { g.hand = 1; tqPass(g); g.msg = `犯规：${foul}。${Bn} 可以把白球放在任何地方`; return; }
    let txt = '', keep = false;
    if (wasBrk) { keep = obj.length > 0; txt = obj.length ? `开球进了 ${obj.length} 颗（还没分花色）` : '开球没有进球'; if (eight) txt += '，黑 8 放回去'; }
    else if (my < 0) { if (obj.length) { const gr = tqGrpOf(obj[0]); g.grp = me === 0 ? gr : 1 - gr; keep = true; txt = `${A} 打${TQ_GN[gr]}，${Bn} 打${TQ_GN[1 - gr]}`; } else txt = '没进'; }
    else { const n = obj.filter(id => tqGrpOf(id) === my).length; keep = n > 0; txt = n ? '进了！' : obj.length ? '进的是对方的球' : '没进'; }
    const my2 = tqMine8(g, keep ? me : opp), next8 = my2 >= 0 && tqLeft(b, my2 ? 9 : 1, my2 ? 15 : 7) === 0;
    if (keep) g.msg = `${txt}，${A} 继续打${next8 ? '：接下来打黑 8' : ''}`;
    else { tqPass(g); g.msg = `${txt}，换 ${Bn} 打${next8 ? '（打黑 8）' : ''}`; }
  }

  // ── 规则：斯诺克 ──
  // g.on：'r' = 该打红球，'c' = 该打彩球（哪一颗都可以，先碰到哪颗算哪颗），16..21 = 清彩球阶段该打的那一颗。g.free：自由球。g.hand：3 = 白球放 D 区
  const tqReds = lay => tqLeft(lay, 1, 15), tqLowCol = lay => { for (let c = 16; c <= 21; c++) if (lay[c]) return c; return 0; };
  const tqOnName = on => (on === 'r' ? '红球' : on === 'c' ? '彩球' : TQ_CN[on] + '球');
  function tqRespot(T, b, ids) { // 彩球放回去：自己的点 → 被占就放最高分的空点 → 都被占就贴着自己的点、往顶库那边找最近的空位（没有就往另一边）
    const R = T.R, D = 2 * R + 0.01, free = (x, y, id) => { for (let i = 0; i < b.length; i++) { if (i === id || !b[i]) continue; const dx = b[i][0] - x, dy = b[i][1] - y; if (dx * dx + dy * dy < D * D) return false; } return true; };
    for (const id of ids.slice().sort((p, q) => q - p)) {
      let at = null; const own = T.spot[id];
      if (free(own[0], own[1], id)) at = own.slice();
      else { for (let c = 21; c >= 16 && !at; c--) { const s = T.spot[c]; if (free(s[0], s[1], id)) at = s.slice(); } }
      if (!at) { for (let x = own[0]; x <= T.L - R && !at; x += 0.5) if (free(x, own[1], id)) at = [x, own[1]]; }
      if (!at) { for (let x = own[0]; x >= R && !at; x -= 0.5) if (free(x, own[1], id)) at = [x, own[1]]; }
      b[id] = at || own.slice();
    }
  }
  function tqSnookered(T, lay, ids) { // 白球有没有被挡住：每一颗该打的球，只要有一颗「左右两边最薄都打得到」就不算被挡
    const c = lay[0], R = T.R, r = 2 * R; if (!c) return false;
    const clear = (tx, ty, self) => { const vx = tx - c[0], vy = ty - c[1], l2 = vx * vx + vy * vy; for (let i = 1; i < lay.length; i++) { if (i === self || !lay[i] || ids.includes(i)) continue; const ox = lay[i][0] - c[0], oy = lay[i][1] - c[1]; let u = l2 ? (ox * vx + oy * vy) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = ox - vx * u, ey = oy - vy * u; if (ex * ex + ey * ey < (r - 0.5) * (r - 0.5)) return false; } return true; };
    for (const id of ids) { const p = lay[id]; if (!p) continue; const dx = c[0] - p[0], dy = c[1] - p[1], d2 = dx * dx + dy * dy; if (d2 <= r * r) return false;
      const k = r * r / d2, h = r * Math.sqrt(d2 - r * r) / d2, t1x = p[0] + k * dx - h * dy, t1y = p[1] + k * dy + h * dx, t2x = p[0] + k * dx + h * dy, t2y = p[1] + k * dy - h * dx;
      if (clear(t1x, t1y, id) && clear(t2x, t2y, id)) return false; }
    return true;
  }
  const tqSnPts = g => { const reds = tqReds(g.b); if (typeof g.on === 'number') { let s = 0; for (let c = g.on; c <= 21; c++) if (g.b[c]) s += c - 14; return s; } return reds * 8 + 27 + (g.on === 'c' ? 7 : 0); }; // 台面上还剩几分
  function tqSnEnd(T, g) { // 这一局打完了：比分数；一样 → 黑球放回去决胜
    if (g.sc[0] !== g.sc[1]) { g.ph = 'over'; g.win = g.sc[0] > g.sc[1] ? 0 : 1; g.msg = `打完了！@${g.win} 赢 ${g.sc[g.win]} : ${g.sc[1 - g.win]}`; return; }
    for (let i = 1; i <= 20; i++) g.b[i] = 0; g.b[21] = T.spot[21].slice(); g.b[0] = [T.bx - 40, T.W / 2]; g.hand = 3; g.on = 21; g.free = false; g.rb = true; g.cur = 0; g.turn = g.n % 2;
    g.msg = `打平 ${g.sc[0]} : ${g.sc[1]}！黑球放回去决胜：@${g.turn} 先打，谁先得分谁赢`;
  }
  function tqJudgeSn(T, g, sh, res) {
    const me = g.turn, opp = 1 - me, A = '@' + me, Bn = '@' + opp, b = res.lay.slice(), pots = res.pots.map(p => p[0]), cueIn = pots.includes(0), obj = pots.filter(id => id), on = g.on, first = res.first, isRed = id => id >= 1 && id <= 15;
    const lastBlack = on === 21, onV = on === 'r' ? 1 : on === 'c' ? 0 : tqVal(on), nm = id => (isRed(id) ? '红球' : TQ_CN[id] + '球');
    const okFirst = id => (g.free ? true : on === 'r' ? isRed(id) : on === 'c' ? id >= 16 : id === on);
    const freeB = g.free && first != null && !(on === 'r' ? isRed(first) : first === on) ? first : 0; // 自由球：先碰到的那颗当成「该打的球」
    const okPot = id => (on === 'r' ? isRed(id) || id === freeB : on === 'c' ? id === first : id === on || id === freeB);
    let fv = 0, why = '';
    const foul = (v, w) => { v = Math.max(4, v, onV); if (v > fv) fv = v; if (!why) why = w; };
    if (first == null) foul(4, '没有碰到任何球');
    else if (!okFirst(first)) foul(tqVal(first), `该打${tqOnName(on)}，先碰到的是${nm(first)}`);
    for (const id of obj) if (first == null || !okFirst(first) || !okPot(id)) foul(tqVal(id), `${nm(id)}不该进却进了`);
    if (cueIn) { foul(first != null && first >= 16 ? tqVal(first) : 4, '白球进袋'); why = '白球进袋'; }
    g.n++; g.fl = why; g.b = b; g.hand = 0; g.free = false;
    const back = obj.filter(id => id >= 16 && (fv || !(typeof on === 'number' && id === on))); // 要放回去的彩球（清彩球阶段正常打进的那颗不放）
    if (back.length) tqRespot(T, b, back);
    if (cueIn) { b[0] = tqFreeNear(T, b, T.bx - 40, T.W / 2, 3, 0); g.hand = 3; }
    const nextOn = () => (tqReds(b) > 0 ? 'r' : tqLowCol(b));
    if (fv) {
      g.sc[opp] += fv; g.cur = 0; tqPass(g); g.on = typeof on === 'number' && b[on] ? on : nextOn();
      if (lastBlack || !g.on) return tqSnEnd(T, g);
      g.msg = `犯规：${why}。${Bn} +${fv} 分，换 ${Bn} 打（该打${tqOnName(g.on)}）`;
      if (!g.hand && tqSnookered(T, b, g.on === 'r' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].filter(i => b[i]) : [g.on])) { g.free = true; g.msg += `。${Bn} 被挡住了，有「自由球」：这一杆可以先打任何一颗球`; }
      return;
    }
    let pts = 0, what = '';
    if (on === 'r') { pts = obj.length; what = obj.length > 1 ? `${obj.length} 颗红球` : freeB && obj[0] === freeB ? '自由球' : '红球'; }
    else if (on === 'c') { if (obj.length) { pts = tqVal(first); what = nm(first); } }
    else if (obj.length) { pts = tqVal(on); what = obj.includes(on) ? nm(on) : '自由球'; }
    if (pts) {
      g.sc[me] += pts; g.cur += pts; if (g.cur > g.hi[me]) g.hi[me] = g.cur;
      g.on = on === 'r' ? 'c' : on === 'c' ? nextOn() : b[on] ? on : tqLowCol(b);
      if (lastBlack || !g.on) return tqSnEnd(T, g);
      g.msg = `${A} 打进${what} +${pts}（这一杆 ${g.cur} 分），接下来打${tqOnName(g.on)}`;
      return;
    }
    g.cur = 0; tqPass(g); g.on = typeof on === 'number' ? on : nextOn();
    if (!g.on) return tqSnEnd(T, g);
    g.msg = `没进，换 ${Bn} 打（该打${tqOnName(g.on)}）`;
  }
  const tqJudge = (T, g, sh, res) => (T.sn ? tqJudgeSn : tqJudge8)(T, g, sh, res);
  // 不是出杆的结果：超时（算犯规）、认输
  function tqForce(T, g, what, side) {
    const me = g.turn, opp = 1 - me;
    if (what === 'quit') { g.ph = 'over'; g.win = 1 - side; g.n++; g.msg = `@${side} 认输，@${1 - side} 赢`; return; }
    g.n++; g.fl = '超时'; g.shot = null;
    if (!T.sn) { if (g.hand === 2) { g.b[0] = [T.bx, T.W / 2]; } g.hand = g.brk ? 2 : 1; tqPass(g); g.msg = `@${me} 超时（算犯规）。@${opp} ${g.brk ? '来开球' : '可以把白球放在任何地方'}`; return; }
    const v = Math.max(4, g.on === 'r' || g.on === 'c' ? 0 : tqVal(g.on)), last = g.on === 21; g.sc[opp] += v; g.cur = 0; g.free = false; tqPass(g); if (g.on === 'c') g.on = tqReds(g.b) > 0 ? 'r' : tqLowCol(g.b);
    if (last) return tqSnEnd(T, g);
    g.msg = `@${me} 超时（算犯规），@${opp} +${v} 分，换 @${opp} 打（该打${tqOnName(g.on)}）`;
  }
  // 现在可以先碰哪些球
  function tqTargets(T, g) {
    const b = g.b, all = []; for (let i = 1; i < b.length; i++) if (b[i]) all.push(i);
    if (T.sn) return g.free ? all : g.on === 'r' ? all.filter(i => i <= 15) : g.on === 'c' ? all.filter(i => i >= 16) : all.filter(i => i === g.on);
    if (g.brk) return all; const my = tqMine8(g, g.turn); if (my < 0) return all.filter(i => i !== 8);
    const mine = all.filter(i => tqGrpOf(i) === my); return mine.length ? mine : [8];
  }
  // 新的一局。sides：[[第 0 边的人], [第 1 边的人]]
  function tqNewGame(kind, sides, o, rnd, first) { // first：谁开球（没给 = 随机）
    const T = tqT(kind), g = { kind, sides, si: [0, 0], turn: first === 0 || first === 1 ? first : rnd() < 0.5 ? 0 : 1, n: 0, ph: 'play', win: -1, o, fl: '', shot: null, seed: Math.floor(rnd() * 1e9) };
    if (T.sn) Object.assign(g, { b: tqRackSn(T, o.reds), sc: [0, 0], cur: 0, hi: [0, 0], on: 'r', free: false, rb: false, hand: 3, msg: `@${g.turn} 开球：白球放在 D 区里，先打红球` });
    else Object.assign(g, { b: tqRack8(T, rnd), grp: null, brk: true, hand: 2, msg: `@${g.turn} 开球：白球可以在线后面拖` });
    return g;
  }
  // 出一杆：算完整杆 + 套规则。回新的 g（不改原本的）和这一杆的结果
  const tqSum = lay => { let h = 0; for (let i = 0; i < lay.length; i++) if (lay[i]) h += (i + 1) * lay[i][0] + (i + 1.5) * lay[i][1]; return h; }; // 球停的位置的「指纹」：别的手机重播完拿来对
  function tqPlay(T, g, sh) {
    const res = tqRun(T, g.b.map((p, i) => (i === 0 ? [sh.cx, sh.cy] : p)), sh), g2 = JSON.parse(JSON.stringify(g));
    tqJudge(T, g2, sh, res); g2.shot = { n: g.n, by: sh.by || '', cx: sh.cx, cy: sh.cy, dx: sh.dx, dy: sh.dy, v: sh.v, a: sh.a, b: sh.b, call: sh.call == null ? -1 : sh.call, ms: Math.round(res.time * 1000), h: tqSum(res.lay) };
    if (typeof lk8PoolStat === 'function') lk8PoolStat(g2, g, sh.by, res); // 结尾的外号（look_8.js）
    return { g: g2, res };
  }

  const tqRoll = v => { const a0 = TQ.MU_R * TQ.G, k = TQ.DRAG; return v / k - a0 / (k * k) * Math.log(1 + k * v / a0); }; // 纯滚动的球，速度 v 可以滚多远
  const tqVfor = d => { let lo = 0, hi = 12000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (tqRoll(m) < d) lo = m; else hi = m; } return hi; }; // 要滚 d 那么远，要多快
  // ── 电脑 ──
  // lv 0 简单 / 1 普通 / 2 厉害：找「目标球 → 袋」的直线，算白球该打哪里；越厉害瞄得越准、会先在脑子里试打一遍。没球可进就打安全球（先碰到该打的球）。
  function tqBotBest(T, g) { // 现在这个局面，最好打的那一颗有多好打（0 = 没有直接能进的）
    const R = T.R, lay = g.b, c0 = lay[0]; if (!c0 || g.ph !== 'play') return 0; let best = 0;
    const blocked = (ax, ay, bx, by, skip, rad) => { const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy; for (let i = 1; i < lay.length; i++) { if (i === skip || !lay[i]) continue; const ox = lay[i][0] - ax, oy = lay[i][1] - ay; let u = l2 ? (ox * vx + oy * vy) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = ox - vx * u, ey = oy - vy * u; if (ex * ex + ey * ey < rad * rad) return true; } return false; };
    for (const t of tqTargets(T, g)) { const tp = lay[t]; for (const p of T.pk) { let ux = p.ax - tp[0], uy = p.ay - tp[1]; const dp = Math.sqrt(ux * ux + uy * uy); if (dp < 1) continue; ux /= dp; uy /= dp; if (-(ux * p.nx + uy * p.ny) < (p.side ? 0.5 : 0.3)) continue;
      const gx = tp[0] - ux * 2 * R, gy = tp[1] - uy * 2 * R; let wx = gx - c0[0], wy = gy - c0[1]; const dc = Math.sqrt(wx * wx + wy * wy); if (dc < 1) continue; const cos = (wx * ux + wy * uy) / dc; if (cos < 0.3) continue;
      const sc = cos * cos * (T.sn ? 1 + 0.12 * tqVal(t) : 1) / ((1 + dp / (0.45 * T.L)) * (1 + dc / (1.2 * T.L))); if (sc <= best) continue;
      if (blocked(c0[0], c0[1], gx, gy, t, 2 * R - 0.5) || blocked(tp[0], tp[1], p.ax, p.ay, t, 2 * R - 1)) continue; best = sc; } }
    return best;
  }
  function tqBotShot(T, g, lv, rnd) {
    const R = T.R, lay = g.b, tg = tqTargets(T, g), me = g.turn, gauss = () => Math.sqrt(-2 * Math.log(1 - rnd() * 0.999999)) * Math.cos(6.283185307 * rnd());
    const err = [0.022, 0.008, 0.0018][lv], cands = [];
    const blocked = (ax, ay, bx, by, skip1, skip2, rad) => { const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy; for (let i = 1; i < lay.length; i++) { if (i === skip1 || i === skip2 || !lay[i]) continue; const ox = lay[i][0] - ax, oy = lay[i][1] - ay; let u = l2 ? (ox * vx + oy * vy) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = ox - vx * u, ey = oy - vy * u; if (ex * ex + ey * ey < rad * rad) return true; } return false; };
    const mk = (sh, call) => { const d = Math.sqrt(sh.dx * sh.dx + sh.dy * sh.dy); return { cx: sh.cx, cy: sh.cy, dx: sh.dx / d, dy: sh.dy / d, v: sh.v, a: sh.a || 0, b: sh.b || 0, call: call == null ? 0 : call }; };
    const good = sh => { const r = tqPlay(T, g, sh).g; return r.fl ? -1 : r.ph === 'over' ? (r.win === me ? 3 : -2) : r.turn === me ? 2 : 0; }; // 试打：3 赢、2 继续打、0 没进没犯规、-1 犯规、-2 输
    const consider = (cx, cy, only) => {
      for (const t of tg) { if (only != null && t !== only[0]) continue; const tp = lay[t];
        for (let pi = 0; pi < 6; pi++) { if (only != null && pi !== only[1]) continue; const p = T.pk[pi];
          let ux = p.ax - tp[0], uy = p.ay - tp[1]; const dp = Math.sqrt(ux * ux + uy * uy); if (dp < 1) continue; ux /= dp; uy /= dp;
          const into = -(ux * p.nx + uy * p.ny); if (into < (p.side ? 0.5 : 0.3)) continue;
          const gx = tp[0] - ux * 2 * R, gy = tp[1] - uy * 2 * R; let wx = gx - cx, wy = gy - cy; const dc = Math.sqrt(wx * wx + wy * wy); if (dc < 1) continue; wx /= dc; wy /= dc;
          const cos = wx * ux + wy * uy; if (cos < 0.22) continue;
          if (blocked(cx, cy, gx, gy, t, 0, 2 * R - 0.5) || blocked(tp[0], tp[1], p.ax, p.ay, t, 0, 2 * R - 1)) continue;
          const val = T.sn ? 1 + 0.12 * tqVal(t) : 1;
          cands.push({ sc: cos * cos * val * (p.side ? 0.8 + 0.2 * into : 1) / ((1 + dp / (0.45 * T.L)) * (1 + dc / (1.2 * T.L))), cx, cy, t, pi, wx, wy, dc, dp, cos });
        } }
    };
    const speed = c => { const vo = tqVfor(c.dp * 1.25 + 4 * R) * 1.4, vc = vo / (0.97 * Math.max(0.3, c.cos)); return Math.min(T.vmax * 0.92, Math.max(T.vmax * 0.07, tqVfor(c.dc + tqRoll(vc)) / 0.75)); }; // 目标球滚到袋口还有一点余力：算回白球要多快（刚碰完是滑的，会掉 2/7 的速度）
    const c0 = lay[0];
    if (!T.sn && g.brk) { const y = T.W / 2 + (rnd() - 0.5) * 120, cx = T.bx - 60, tx = T.foot[0] - cx, ty = T.foot[1] + (rnd() - 0.5) * (lv ? 4 : 30) - y; return mk({ cx, cy: y, dx: tx, dy: ty, v: T.vmax * (lv ? 0.95 : 0.8), b: 0.15 }); }
    if (!g.hand) consider(c0[0], c0[1]);
    else if (g.hand === 1) { // 白球随便放：放在「目标球 → 袋」那条线的正后面
      for (const t of tg) for (let pi = 0; pi < 6; pi++) { const tp = lay[t], p = T.pk[pi]; let ux = p.ax - tp[0], uy = p.ay - tp[1]; const d = Math.sqrt(ux * ux + uy * uy); if (d < 1) continue; ux /= d; uy /= d;
        for (const k of [10, 16, 6, 24]) { const x = tp[0] - ux * (2 + k) * R, y = tp[1] - uy * (2 + k) * R, n0 = cands.length; if (tqSpotOk(T, lay, x, y, 1, 0)) consider(x, y, [t, pi]); if (cands.length > n0) break; } }
    } else { // D 区 / 开球线后面：试几个位置
      const pts = []; for (let i = -2; i <= 2; i++) for (let j = 0; j <= 2; j++) pts.push(g.hand === 3 ? [T.bx - 12 - j * T.dr * 0.38, T.W / 2 + i * T.dr * 0.42] : [T.bx - 30 - j * 120, T.W / 2 + i * T.W * 0.18]);
      for (const [x, y] of pts) if (tqSpotOk(T, lay, x, y, g.hand, 0)) consider(x, y);
    }
    cands.sort((p, q) => q.sc - p.sc);
    const shotOf = (c, k = 1) => ({ cx: c.cx, cy: c.cy, dx: c.wx, dy: c.wy, v: Math.min(T.vmax * 0.95, speed(c) * k), a: 0, b: c.cos > 0.9 && c.dc < 0.5 * T.L ? -0.25 : 0.1 });
    const turn = (sh, e) => { const c = Math.cos(e), s = Math.sin(e); return { ...sh, dx: sh.dx * c - sh.dy * s, dy: sh.dx * s + sh.dy * c }; };
    const wobble = (sh, call, k) => { let out = null; for (let i = 0; i < (lv === 2 ? 1 : 3); i++) { out = mk(turn(sh, gauss() * err * k), call); if (lv === 2 || good(out) >= 0) break; } return out; }; // 简单 / 普通的电脑：手会抖，但尽量不要犯规
    if (cands.length) {
      let pick = null;
      if (lv === 0) pick = { sh: shotOf(cands[Math.min(cands.length - 1, Math.floor(rnd() * 2))], 0.9 + rnd() * 0.3), pi: cands[0].pi };
      else { // 普通 / 厉害：先在脑子里试打（不加误差），挑真的会进的；厉害的还会看打完以后下一杆好不好打
        let bs = -9, found = 0, sims = 0;
        for (const c of cands.slice(0, lv === 2 ? 10 : 5)) {
          for (const [k, e] of lv === 2 ? [[1, 0], [1.3, 0], [0.75, 0], [1, 0.004], [1, -0.004]] : [[1, 0]]) {
            const sh = turn(shotOf(c, k), e), r = tqPlay(T, g, mk(sh, c.pi)).g; let sc = r.fl ? -1 : r.ph === 'over' ? (r.win === me ? 9 : -2) : r.turn === me ? 2 : 0; sims++;
            if (sc === 2 && lv === 2) sc += Math.min(1.5, tqBotBest(T, r) * 4);
            if (sc > bs) { bs = sc; pick = { sh, pi: c.pi }; }
            if (sc >= 2) { found++; break; }
          }
          if (bs >= 9 || (bs >= 2 && lv === 1) || found >= 4 || sims >= 36) break;
        }
        if (bs < 0 && lv === 2) pick = null;
      }
      if (pick) return wobble(pick.sh, pick.pi, 1);
    }
    // 安全球：直接碰得到的该打的球里面挑最近的；都被挡住就转一圈试打，找一个不犯规的方向
    let cx = c0[0], cy = c0[1];
    if (g.hand) { const z = g.hand, p = z === 1 ? tqFreeNear(T, lay, T.L / 2, T.W / 2, 1, 0) : tqFreeNear(T, lay, T.bx - 40, T.W / 2 + (z === 3 ? T.dr * 0.5 : 0), z, 0); cx = p[0]; cy = p[1]; }
    const open = tg.map(t => { const p = lay[t], dx = p[0] - cx, dy = p[1] - cy; return { t, dx, dy, d: Math.sqrt(dx * dx + dy * dy) }; }).filter(o => { const c = tqCast(T, lay, cx, cy, o.dx / o.d, o.dy / o.d); return c.k === 'ball' && tg.includes(c.id); }).sort((p, q) => p.d - q.d);
    if (open.length) { const o = open[lv === 0 ? Math.floor(rnd() * Math.min(2, open.length)) : 0]; let sh = mk({ cx, cy, dx: o.dx / o.d, dy: o.dy / o.d, v: T.vmax * (T.sn ? 0.3 + 0.1 * rnd() : 0.42), b: 0 });
      if (good(sh) < 0) { for (const k of [0.75, 1.3, 0.55, 1.7]) { const s2 = { ...sh, v: Math.min(T.vmax, sh.v * k) }; if (good(s2) >= 0) { sh = s2; break; } } }
      return wobble(sh, 0, 0.5); }
    let fb = null;
    for (let i = 0; i < 72; i++) { const a = (i * 5 + rnd() * 4) * Math.PI / 180, sh = mk({ cx, cy, dx: Math.cos(a), dy: Math.sin(a), v: T.vmax * 0.5, b: 0 }); if (!fb) fb = sh; if (good(sh) >= 0) return sh; }
    return fb;
  }
  // ── tq:ui ──（下面开始要用到画面 / 网络）
  let tq = null;
  POS_T.add('tqa'); // 瞄准的方向：排队只留最新
  const TQ_SN_COL = { 16: '#f2c81e', 17: '#1f8f4d', 18: '#7a4a22', 19: '#2a5fd0', 20: '#f08fb0', 21: '#15130f' };
  const tqColor = (T, id) => (id === 0 ? '#f4f1e6' : T.sn ? (id <= 15 ? '#c8232c' : TQ_SN_COL[id]) : TQ_COL[id <= 8 ? id : id - 8]);
  const TQ_LV = ['简单', '普通', '厉害'], TQ_TEAM = ['金队', '蓝队'];
  const TQ_SK = 'pg.pool.set', tqSet = (() => { const d = { zoom: true }; try { return Object.assign(d, JSON.parse(localStorage.getItem(TQ_SK) || '{}')); } catch { return d; } })();
  const tqV = (T, p) => T.vmax * (0.03 + 0.97 * Math.pow(p, 1.7)), tqP = (T, v) => Math.pow(Math.max(0, (v / T.vmax - 0.03) / 0.97), 1 / 1.7); // 力度条 0..1 ↔ 速度（轻的那一头比较细）
  (() => { const s = document.createElement('style'); s.textContent = `
#tqCv{background:radial-gradient(120% 90% at 50% 0,#16244c,#101a3b 70%);user-select:none;-webkit-user-select:none}
#tqCv>canvas{z-index:0}
.tq-hud{position:absolute;left:0;right:0;top:0;z-index:3;height:92px;box-sizing:border-box;padding:6px calc(8px + env(safe-area-inset-right)) 0 calc(8px + env(safe-area-inset-left));display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:50px 34px;gap:2px 6px;pointer-events:none;font-variant-numeric:tabular-nums}
.tq-side{min-width:0;box-sizing:border-box;padding:5px 9px;border-radius:12px;background:rgba(22,36,75,.78);border:1px solid var(--hair);display:flex;flex-direction:column;justify-content:center;gap:3px;position:relative;overflow:hidden}
.tq-side.on{border-color:var(--gold);box-shadow:0 0 0 1px rgba(255,207,61,.35),0 6px 18px rgba(0,0,0,.4)}
.tq-side .tq-nm{font:800 13px var(--fb);color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tq-side.sc .tq-nm,.tq-side.sc .tq-sub{padding-right:34px}
.tq-side.on .tq-nm{color:var(--gold2)}
.tq-side .tq-sub{font-size:10.5px;color:var(--mute);white-space:nowrap;overflow:hidden;display:flex;align-items:center;gap:2px;min-height:12px}
.tq-side .tq-sc{position:absolute;right:8px;top:50%;transform:translateY(-50%);font:900 22px var(--fd);color:var(--gold2)}
.tq-dot{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none;box-shadow:inset -1px -1px 2px rgba(0,0,0,.35)}
.tq-dot.st{background-image:linear-gradient(#f4f1e6 0 24%,transparent 24% 76%,#f4f1e6 76%)}
.tq-dot.gone{opacity:.18}
.tq-mid{align-self:center;min-width:66px;text-align:center;padding:4px 6px;border-radius:12px;background:rgba(22,36,75,.6);border:1px solid var(--hair);line-height:1.25}
.tq-mid b{display:block;font:800 12px var(--fb);color:var(--gold2);white-space:nowrap}
.tq-mid small{display:block;font-size:10px;color:var(--mute);white-space:nowrap}
.tq-mid b .tq-dot{width:11px;height:11px;vertical-align:-1px;margin-right:3px}
.tq-mid .tq-tm{color:#ffb4a8;font-weight:800}.tq-mid .tq-tm:empty{display:none}
.tq-msg{grid-column:1/-1;align-self:center;text-align:center;font-size:12.5px;line-height:16px;max-height:32px;overflow:hidden;color:var(--ink);padding:0 4px}
.tq-msg b{color:var(--gold2)}
.tq-msg.fl{color:#ffc2b8}
.tq-msg.pop{animation:tqPop .5s ease-out}
@keyframes tqPop{0%{transform:scale(1.08);filter:brightness(1.5)}100%{transform:none}}
.tq-pow,.tq-fine{position:absolute;top:96px;bottom:calc(56px + env(safe-area-inset-bottom));width:44px;z-index:3;touch-action:none;box-sizing:border-box;border-radius:14px;border:1px solid var(--hair);background:rgba(22,36,75,.7);overflow:hidden;display:none}
.tq-pow{left:calc(3px + env(safe-area-inset-left))}.tq-fine{right:calc(3px + env(safe-area-inset-right))}
#tqCv.mine .tq-pow,#tqCv.mine .tq-fine{display:block}
.tq-pow i{position:absolute;left:0;right:0;top:0;height:0;background:linear-gradient(180deg,rgba(255,207,61,.22),rgba(210,68,58,.6))}
.tq-pow b{position:absolute;left:50%;top:0;width:8px;margin-left:-4px;height:60%;border-radius:4px;background:linear-gradient(180deg,#7fb7e6 0 3%,#f1ead8 3% 9%,#d6b377 9% 60%,#2a1b10 60% 97%,#ffcf3d 97%);box-shadow:0 2px 6px rgba(0,0,0,.5);transform:translateY(8px)}
.tq-pow em{position:absolute;left:0;right:0;bottom:20px;text-align:center;font:900 13px var(--fd);color:var(--gold2);font-style:normal}
.tq-pow small,.tq-fine small{position:absolute;left:0;right:0;bottom:5px;text-align:center;font-size:10px;color:var(--mute);pointer-events:none}
.tq-fine i{position:absolute;inset:6px 8px 24px;border-radius:9px;background:repeating-linear-gradient(180deg,rgba(255,224,138,.5) 0 1px,transparent 1px 9px);background-position-y:var(--fy,0px);box-shadow:inset 0 0 0 1px var(--hair),inset 0 14px 14px -8px #000,inset 0 -14px 14px -8px #000}
.tq-bar{position:absolute;left:0;right:0;bottom:0;height:calc(52px + env(safe-area-inset-bottom));z-index:3;box-sizing:border-box;padding:0 calc(8px + env(safe-area-inset-right)) calc(4px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));display:flex;align-items:center;gap:8px;pointer-events:none}
.tq-bar>*{pointer-events:auto}
.tq-btn{height:40px;min-width:40px;padding:0 10px;border-radius:12px;border:1px solid var(--hair2);background:rgba(26,41,84,.92);color:var(--ink);font:700 12px var(--fb);display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;flex:none}
.tq-btn.on{border-color:var(--gold);color:var(--gold2)}
.tq-spin i{width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#d9d4c4 70%,#a8a290);position:relative;flex:none}
.tq-spin i::after{content:'';position:absolute;left:calc(50% + var(--sx,0) * 10px - 3px);top:calc(50% - var(--sy,0) * 10px - 3px);width:6px;height:6px;border-radius:50%;background:#d2443a}
.tq-tip{flex:1;min-width:0;font-size:11px;line-height:14px;color:var(--mute);text-align:center;pointer-events:none!important;max-height:28px;overflow:hidden}
#tqCv:not(.mine) .tq-spin,#tqCv:not(.mine) .tq-zoom{display:none}
#tqCv:not(.play) .tq-quit{display:none}
.tq-pick{position:absolute;inset:0;z-index:6;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}
.tq-pick.on{display:flex}
.tq-pk{width:236px;padding:12px 14px 14px;border-radius:18px;background:var(--panel);border:1px solid var(--hair2);text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.55)}
.tq-pk h5{margin:0 0 2px;font:900 17px var(--fd);color:var(--gold2)}.tq-pk p{margin:0 0 8px;font-size:11px;color:var(--mute);line-height:1.4}
.tq-pb{width:160px;height:160px;margin:0 auto;border-radius:50%;background:radial-gradient(circle at 36% 30%,#fff,#e2ddce 62%,#a39d8c);position:relative;touch-action:none;box-shadow:0 10px 24px rgba(0,0,0,.5)}
.tq-pb::before{content:'';position:absolute;left:50%;top:8%;bottom:8%;width:1px;background:rgba(0,0,0,.14)}.tq-pb::after{content:'';position:absolute;top:50%;left:8%;right:8%;height:1px;background:rgba(0,0,0,.14)}
.tq-pb i{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border-radius:50%;background:#d2443a;box-shadow:0 0 0 3px rgba(210,68,58,.25);pointer-events:none;z-index:1}
.tq-pk .tq-row{display:flex;gap:8px;margin-top:10px}.tq-pk .btn{margin:0;flex:1;padding:10px;font-size:14px}
#tqCv .endcard .erow b small{color:var(--mute)}
@media (orientation:landscape) and (max-height:560px){
.tq-hud{height:44px;padding-top:3px;grid-template-columns:minmax(120px,1fr) auto minmax(150px,2fr) minmax(120px,1fr);grid-template-rows:38px}
.tq-hud .tq-msg{grid-column:3;grid-row:1;font-size:11.5px;line-height:14px;max-height:28px}
.tq-hud #tqS1{grid-column:4;grid-row:1}
.tq-side{padding:2px 8px;gap:1px}.tq-side .tq-sc{font-size:18px}.tq-side .tq-nm{font-size:12px}
.tq-mid{padding:2px 6px}
.tq-pow,.tq-fine{top:48px;width:50px}
.tq-pow{bottom:calc(46px + env(safe-area-inset-bottom))}.tq-fine{bottom:calc(88px + env(safe-area-inset-bottom))}
.tq-bar{inset:0;height:auto;padding:0;display:block}
.tq-bar .tq-btn{position:absolute;height:36px;min-width:50px;padding:0 6px;font-size:11px}
.tq-bar .tq-spin{right:calc(3px + env(safe-area-inset-right));bottom:calc(46px + env(safe-area-inset-bottom))}
.tq-bar .tq-zoom{right:calc(3px + env(safe-area-inset-right));bottom:calc(6px + env(safe-area-inset-bottom))}
.tq-bar .tq-quit{left:calc(3px + env(safe-area-inset-left));bottom:calc(6px + env(safe-area-inset-bottom))}
.tq-tip{display:none}
.tq-pk{padding:8px 14px 10px}.tq-pk p{display:none}.tq-pb{width:140px;height:140px}
}
`; document.head.appendChild(s); })();

  // ── 小工具 ──
  // 🏆 比赛（g_poolcup.js）：S.g.cup = 1，每一桌在 S.g.tb[场次]，这里一次只管「我现在看的那一桌」；mid = null 就是平常的一桌
  const tqGame = () => (S && S.phase === 'play' && (S.game === 'pool8' || S.game === 'snooker') && S.g && S.g.kind === S.game ? S.g : null);
  const tqMid = () => { const g = tqGame(); return g && g.cup ? tqcView() : null; };
  const tqOf = (st, mid) => (mid == null ? st.g : (st.g && st.g.tb && st.g.tb[mid]) || null), tqPut = (st, mid, g) => { if (mid == null) st.g = g; else st.g.tb[mid] = g; };
  const tqDone = (st, mid) => { if (mid == null) tqAward(st); else tqcOver(st, mid); };
  const tqG = () => { const g = tqGame(); return g && g.cup ? tqOf(S, tqMid()) : g; };
  const tqLocal = () => !!tqGame() && role === 'host' && S.players.every(p => p.id === me.id || p.bot || isBot(p.id)); // 房间里只有我 + 电脑：不用网络
  function tqSave(fn) { // 一个人玩：直接改自己手机的状态；有别人：照常 save
    if (!tqLocal()) return save(fn);
    const next = JSON.parse(JSON.stringify(S)); if (fn(next) === false) return Promise.resolve(false);
    if (next.g && next.g.cup) tqcKeep(next.g);
    S = next; render(); return Promise.resolve(true);
  }
  const tqOthers = () => S.players.some(p => p.id !== me.id && !p.bot && !isBot(p.id) && isOn(p.id));
  const tqSideName = (g, i) => (g.sides[i].length > 1 ? TQ_TEAM[i] : tqcName(g.sides[i][0]));
  const tqText = (g, s) => esc(String(s || '')).replace(/@([01])/g, (_, i) => '<b>' + esc(tqSideName(g, +i)) + '</b>');
  const tqMine = () => { const g = tqG(); return !!(tq && g && !tq.sim && tq.mineN < 0 && !tq.auto && tq.shown && tq.shown.n === g.n && g.ph === 'play' && tqShooter(g) === me.id); };
  const tqCue = () => { const g = tq.shown; return g && g.hand && tq.cue && tqMine() ? tq.cue : tq.lay[0] || [tq.T.bx, tq.T.W / 2]; };
  const tqNeedCall = g => !tq.T.sn && !!g.o.call && !g.brk && (() => { const my = tqMine8(g, g.turn); return my >= 0 && tqLeft(g.b, my ? 9 : 1, my ? 15 : 7) === 0; })();
  const tqPX = (M, x, y) => M.a * x + M.c * y + M.e, tqPY = (M, x, y) => M.b * x + M.d * y + M.f;
  const tqInv = (M, X, Y) => { const det = M.a * M.d - M.b * M.c, u = X - M.e, v = Y - M.f; return [(M.d * u - M.c * v) / det, (M.a * v - M.b * u) / det]; };
  const tqSetAng = a => { tq.ang = a; tq.dx = Math.cos(a); tq.dy = Math.sin(a); tq.dirty = 1; };
  function tqStop(kind) { if (!tq || (kind && tq.kind !== kind)) return; cancelAnimationFrame(tq.raf); clearTimeout(tq.botT); tq = null; }

  function tqSetup(g) {
    if (!tq || tq.seed !== g.seed || tq.kind !== g.kind) {
      tqStop();
      const cv = document.createElement('canvas');
      tq = { kind: g.kind, seed: g.seed, T: tqT(g.kind), cv, ctx: cv.getContext('2d'), n: -1, lay: null, sim: null, shown: null, ang: 0, dx: 1, dy: 0, pw: 0, sa: 0, sb: 0, cue: null, call: -1, rem: null, ori: {}, fall: [], lastT: 0, turnAt: performance.now(),
        mineN: -1, diff: 0, rep: 0, drag: null, sentAt: 0, sentK: '', bot: null, botT: 0, offAt: 0, msgK: null, fast: !!window.__tqFast, auto: !!window.__tqAuto, raf: 0, M: null, box: null, dirty: 1, drawAt: 0, zt: 0, forced: -1, shots: 0 };
      tqBindCanvas(cv);
      const loop = now => { if (!tq || tq.cv !== cv) return; tq.raf = requestAnimationFrame(loop); try { tqFrame(now); } catch (e) { if (!tq.err) { tq.err = 1; console.error(e); } } };
      tq.raf = requestAnimationFrame(loop);
    }
    tqSync(g); return tq;
  }
  const tqCopy = lay => lay.map(p => (p ? [p[0], p[1]] : 0));
  // 新的状态来了：是下一杆 → 用我这里上一杆停的位置重播；不是（刚进来 / 漏了几杆 / 超时）→ 直接摆好
  function tqSync(g) {
    if (tq.pend > g.n) tq.mineN = tq.pend; // 断网时先退回去了、还在补存：画面留在这一杆，不要跳回上一杆
    if (tq.mineN >= 0) { // 我自己出的杆：已经在播了，等它存进去
      if (g.n < tq.mineN) return;
      if (g.n === tq.mineN) { tq.n = g.n; tq.mineN = -1; if (tq.sim) tq.sim.to = g.b; else { tq.lay = tqCopy(g.b); tqShow(g, true); } return; }
      tq.mineN = -1;
    }
    if (g.n === tq.n) { if (!tq.sim) tq.shown = g; return; }
    const sh = g.shot;
    if (tq.sim) { tq.lay = tqCopy(tq.sim.to || tqLayOf(tq.sim.S.B)); tq.sim = null; tq.fall = []; }
    if (sh && g.n === sh.n + 1 && tq.n === sh.n && tq.lay) tqReplay(sh, g.b);
    else { tq.lay = tqCopy(g.b); tqShow(g, true); }
    tq.n = g.n;
  }
  function tqReplay(sh, to) {
    const lay = tq.lay.map((p, i) => (i === 0 ? [sh.cx, sh.cy] : p));
    tq.sim = { S: tqSimNew(tq.T, lay, sh), sh, n: sh.n, to, h: sh.h, acc: 0, pots: 0 }; tq.rem = null; tq.pw = 0; tq.drag = null; tq.dirty = 1; tq.shots++; lk8Shot();
    if (!tq.fast) { sfx.cue(sh.v / tq.T.vmax); tqHud(); }
  }
  function tqSimEnd() {
    const s = tq.sim, own = tqLayOf(s.S.B); tq.sim = null;
    if (s.h != null) { tq.rep++; if (tqSum(own) !== s.h) tq.diff++; } // 我这台算的 = 出杆的人算的？（应该永远一样；不一样就照他的）
    tq.lay = tqCopy(s.to || own); tq.dirty = 1;
    if (tq.mineN >= 0) return; // 还没存进去：等 tqSync
    const g = tqG(); if (g) tqShow(g, false);
  }
  // 这一杆播完了（或者直接摆好）：换成新的状态给大家看
  function tqShow(g, inRender) {
    const was = tq.shown; tq.shown = g; tq.turnAt = performance.now(); lk8Rest(was, g); tq.cue = g.hand && g.b[0] ? g.b[0].slice() : null; tq.call = -1; tq.pw = 0; tq.sa = 0; tq.sb = 0; tq.rem = null; tq.bot = null; clearTimeout(tq.botT); tq.dirty = 1; tq.drag = null;
    if (g.ph === 'play' && tqShooter(g) === me.id) tqAutoAim(g);
    if (tq.msgK !== g.msg) { const first = tq.msgK === null; tq.msgK = g.msg; tq.pop = performance.now();
      if (!first && !tq.fast) { if (g.ph === 'over') { const win = g.sides[g.win].includes(me.id); if (win) { sfx.big(); fx.confetti(); } else if (g.sides[1 - g.win].includes(me.id)) sfx.lose(); else sfx.win(); }
        else if (g.fl) { sfx.err(); if (was && tqShooter(was) === me.id) fx.vib(60); } else if (tqShooter(g) === me.id && was && tqShooter(was) !== me.id) { sfx.ok(); fx.vib(25); } } }
    tqHud();
    if (!inRender && (g.ph === 'over' || (was && was.ph !== g.ph))) render(true);
  }
  function tqAutoAim(g) { // 轮到我：先帮我对着最近的、可以打的球（最好是没被挡住的）
    const c = tqCue(), T = tq.T, tg = tqTargets(T, g).map(t => { const p = g.b[t], dx = p[0] - c[0], dy = p[1] - c[1]; return { t, dx, dy, d: Math.sqrt(dx * dx + dy * dy) }; }).filter(o => o.d > 1).sort((p, q) => p.d - q.d);
    if (!tg.length) return; const lay = g.b.map((p, i) => (i === 0 ? c : p)); const ids = tg.map(o => o.t);
    const open = tg.find(o => { const k = tqCast(T, lay, c[0], c[1], o.dx / o.d, o.dy / o.d); return k.k === 'ball' && ids.includes(k.id); }) || tg[0]; // 先碰到的也是可以打的球就可以
    tqSetAng(Math.atan2(open.dy, open.dx));
  }

  // ── 出杆（只有出杆的人 / 房主帮电脑）──
  function tqAward(st) {
    const g = st.g, w = g.sides[g.win], l = g.sides[1 - g.win], hw = w.filter(id => !isBot(id)), hl = l.filter(id => !isBot(id));
    if (!hw.length) { stampRes(st, Object.fromEntries(hl.map(id => [id, 2]))); return; } // 电脑赢：只记有玩
    if (w.length > 1 || l.length > 1) awardTeam(st, hw); else award(st, [...hw, ...hl]);
  }
  function tqFire(sh, by) {
    const g = tqG(); if (!tq || !g || g.ph !== 'play' || tq.sim || tq.mineN >= 0 || g.n !== tq.n) return false;
    const T = tq.T, n0 = g.n, seed = g.seed, mid = tqMid(); sh.by = by;
    const r = tqPlay(T, g, sh); if (r.res.bad) { fx.toast('这一杆算不出来，再打一次'); return false; }
    tq.lay = tqCopy(g.b); tq.mineN = tq.pend = r.g.n; tqReplay(r.g.shot, r.g.b);
    /* 断网时出的杆：每秒再存，存到为止（房主已经帮他打了就算了），不会退回去叫他重打 */ (tqLocal() ? tqSave : saveSure)(st => { const G = tqOf(st, mid); if (!G || st.phase !== 'play' || G.seed !== seed || G.n !== n0 || G.ph !== 'play') return false; tqPut(st, mid, JSON.parse(JSON.stringify(r.g))); if (r.g.ph === 'over') tqDone(st, mid); })
      .then(ok => { if (tq && tq.seed === seed) tq.pend = 0; if (!ok && tq && tq.seed === seed) { tq.sim = null; tq.mineN = -1; tq.n = -1; render(true); } });
    return true;
  }
  function tqShoot() { // 我放开力度条
    const g = tqG(); if (!tqMine()) return; const T = tq.T, c = tqCue(), pw = tq.pw; tq.pw = 0; tqPowUI();
    if (pw < 0.04) return;
    if (tqNeedCall(g) && tq.call < 0) { fx.toast('先点一下：黑 8 要进哪一个袋'); sfx.err(); return; }
    if (g.hand && !tqSpotOk(T, g.b, c[0], c[1], g.hand, 0)) { fx.toast('白球不可以放在那里'); sfx.err(); return; }
    tqFire({ cx: c[0], cy: c[1], dx: tq.dx, dy: tq.dy, v: tqV(T, pw), a: tq.sa, b: tq.sb, call: tq.call }, me.id);
  }
  function tqForceSave(what, side) { const g = tqG(); if (!g) return Promise.resolve(false); const n0 = g.n, seed = g.seed, T = tq.T, mid = tqMid(); return tqSave(st => { const G = tqOf(st, mid); if (!G || st.phase !== 'play' || G.seed !== seed || G.n !== n0 || G.ph !== 'play') return false; tqForce(T, G, what, side); if (G.ph === 'over') tqDone(st, mid); }); }
  // 房主：电脑出杆、帮掉线的人打、计时
  function tqBotGo(g, id, lv) {
    const n = g.n, seed = g.seed, T = tq.T; let sh = null;
    try { sh = tqBotShot(T, g, lv, Math.random); } catch (e) { console.error(e); }
    if (!sh) { const c = g.b[0] || [T.bx, T.W / 2], t = tqTargets(T, g)[0], p = g.b[t] || [T.L / 2, T.W / 2], d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; sh = { cx: c[0], cy: c[1], dx: (p[0] - c[0]) / d, dy: (p[1] - c[1]) / d, v: T.vmax * 0.4, a: 0, b: 0, call: 0 }; }
    const m = { t: 'tqa', id, n, dx: sh.dx, dy: sh.dy, pw: 0.25 + 0.5 * tqP(T, sh.v), cx: sh.cx, cy: sh.cy, sa: 0, sb: 0, c: sh.call };
    tq.rem = { ...m, at: performance.now() }; tq.dirty = 1; if (tqOthers()) bcast(m);
    tq.botT = setTimeout(() => { const G = tqG(); if (tq && G && G.seed === seed && G.n === n && !tq.sim) tqFire(sh, id); }, tq.fast ? 0 : 900);
  }
  function tqHost(now, g) {
    if (g.ph !== 'play' || tq.sim || tq.mineN >= 0 || !tq.shown || tq.shown.n !== g.n) return;
    const id = tqShooter(g), bot = isBot(id), away = !bot && id !== me.id && !awLive(id), wait = isOn(id) ? AWAY_S * 1000 : 6000; /* 画面关了（切去看讯息）：线还连着，也算不在，等久一点才帮他打 */
    if (away) { if (!tq.offAt) tq.offAt = now; } else tq.offAt = 0;
    const cup = tqMid() != null, auto = !cup && role === 'host' && (bot || (away && now - tq.offAt > wait)), mineAuto = tq.auto && id === me.id;
    if ((auto || mineAuto) && !tq.bot) {
      tq.bot = { n: g.n }; if (away && !tq.fast) fx.toast(pname(id) + ' 不在，电脑帮他打这一杆');
      tq.botT = setTimeout(() => { const G = tqG(); if (tq && G && G.n === g.n && G.seed === g.seed && !tq.sim) tqBotGo(G, id, bot ? G.o.lv : mineAuto ? 2 : 1); }, tq.fast ? 0 : 650 + Math.random() * 600);
    }
    if (!cup && role === 'host' && g.o.timer && !bot && !away && now - tq.turnAt > (g.o.timer + 2.5) * 1000 && tq.forced !== g.n) { const s = tq; s.forced = g.n; tqForceSave('time').then(ok => { if (!ok) setTimeout(() => { s.forced = -1; }, 1000); }); } /* 刚好断网没存到：一秒后再算一次，不然一直停在这里 */
  }
  function tqAimSend(now) {
    if (!tqMine() || now - tq.sentAt < 140 || !tqOthers()) return; const g = tqG(), c = tqCue(), r4 = v => Math.round(v * 1e4) / 1e4;
    const m = { t: 'tqa', id: me.id, n: g.n, dx: r4(tq.dx), dy: r4(tq.dy), pw: Math.round(tq.pw * 50) / 50, cx: Math.round(c[0]), cy: Math.round(c[1]), sa: Math.round(tq.sa * 10) / 10, sb: Math.round(tq.sb * 10) / 10, c: tq.call }, k = JSON.stringify(m);
    if (k === tq.sentK) return; tq.sentK = k; tq.sentAt = now; bcast(m);
  }

  // ── 画面 ──
  function tqLayout() {
    const cv = tq.cv, box = cv.parentElement; if (!box) return; const cw = box.clientWidth, ch = box.clientHeight; if (!cw || !ch) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), T = tq.T; tq.cw = cw; tq.ch = ch; tq.dpr = dpr; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    const land = matchMedia('(orientation:landscape) and (max-height:560px)').matches, pad = land ? { t: 48, b: 4, l: 58, r: 58 } : { t: 96, b: Math.max(56, ((box.querySelector('.tq-bar') || {}).offsetHeight || 0) + 4), l: 50, r: 50 }; /* 没有 Home 键的 iPhone：下面那排会高一点 */ if (tqMid() != null) { if (land) pad.r += TQC_W; else pad.t += TQC_H; } // 比赛：留位置给「其他桌」那一排
    const aw = cw - pad.l - pad.r, ah = ch - pad.t - pad.b, m = T.R * 4.2, horiz = aw > ah, tw = (horiz ? T.L : T.W) + 2 * m, th = (horiz ? T.W : T.L) + 2 * m, s = Math.max(0.02, Math.min(aw / tw, ah / th));
    const ox = pad.l + (aw - tw * s) / 2 + m * s, oy = pad.t + (ah - th * s) / 2 + m * s;
    tq.M = horiz ? { a: s, b: 0, c: 0, d: s, e: ox, f: oy, k: s } : { a: 0, b: -s, c: s, d: 0, e: ox, f: oy + T.L * s, k: s }; // 直屏：球台竖着画（开球那一头在下面）
    tq.horiz = horiz; tq.land = land; tq.m = m; tq.box = { x: ox - m * s, y: oy - m * s, w: tw * s, h: th * s }; tq.dirty = 1;
    tqMakeTable(); tqMakeShade();
  }
  function tqMakeTable() { // 球台只画一次，存成一张图
    const T = tq.T, m = tq.m, k = tq.M.k * tq.dpr, R = T.R, L = T.L, W = T.W, cvs = document.createElement('canvas'); cvs.width = Math.ceil((L + 2 * m) * k); cvs.height = Math.ceil((W + 2 * m) * k);
    const c = cvs.getContext('2d'); c.scale(k, k); c.translate(m, m);
    const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); };
    const felt = T.sn ? ['#16894a', '#0e6a36'] : ['#127a63', '#0c5a48'], cush = T.sn ? '#0b5229' : '#094638';
    let gr = c.createLinearGradient(0, -m, 0, W + m); gr.addColorStop(0, '#2c1d12'); gr.addColorStop(0.5, '#1b120b'); gr.addColorStop(1, '#261910'); rr(-m, -m, L + 2 * m, W + 2 * m, R * 1.8); c.fillStyle = gr; c.fill();
    c.lineWidth = R * 0.1; c.strokeStyle = 'rgba(217,180,106,.6)'; rr(-m + R * 0.4, -m + R * 0.4, L + 2 * m - R * 0.8, W + 2 * m - R * 0.8, R * 1.5); c.stroke();
    const cw = R * 1.7; rr(-cw, -cw, L + 2 * cw, W + 2 * cw, R * 0.8); c.fillStyle = cush; c.fill();
    gr = c.createRadialGradient(L / 2, W / 2, W * 0.1, L / 2, W / 2, L * 0.62); gr.addColorStop(0, felt[0]); gr.addColorStop(1, felt[1]); c.fillStyle = gr; c.fillRect(0, 0, L, W);
    for (let i = 0; i < 6; i++) { const js = T.segs.filter(s => s.j && s.pk === i); if (js.length < 2) continue; c.beginPath(); c.moveTo(js[0].ax, js[0].ay); c.lineTo(js[0].bx, js[0].by); c.lineTo(js[1].bx, js[1].by); c.lineTo(js[1].ax, js[1].ay); c.closePath(); c.fillStyle = felt[1]; c.fill(); }
    c.fillStyle = cush; for (const o of T.circs) { c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.2832); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = R * 0.09; for (const s of T.segs) { c.beginPath(); c.moveTo(s.ax, s.ay); c.lineTo(s.bx, s.by); c.stroke(); }
    for (const p of T.pk) { const r = p.r * 0.84; gr = c.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#16110d'); c.fillStyle = gr; c.beginPath(); c.arc(p.x, p.y, r, 0, 6.2832); c.fill();
      const a = Math.atan2(-p.ny, -p.nx); c.strokeStyle = 'rgba(217,180,106,.75)'; c.lineWidth = R * 0.16; c.beginPath(); c.arc(p.x, p.y, r, a - 1.25, a + 1.25); c.stroke(); }
    c.fillStyle = 'rgba(217,180,106,.7)'; for (let i = 1; i < 8; i++) { if (i === 4) continue; for (const y of [-m * 0.62, W + m * 0.62]) { c.beginPath(); c.arc(L * i / 8, y, R * 0.14, 0, 6.2832); c.fill(); } } for (let i = 1; i < 4; i++) for (const x of [-m * 0.62, L + m * 0.62]) { c.beginPath(); c.arc(x, W * i / 4, R * 0.14, 0, 6.2832); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = R * 0.07; c.fillStyle = 'rgba(255,255,255,.45)';
    if (T.sn) { c.beginPath(); c.moveTo(T.bx, 0); c.lineTo(T.bx, W); c.stroke(); c.beginPath(); c.arc(T.bx, W / 2, T.dr, Math.PI / 2, Math.PI * 1.5); c.stroke(); for (const id in T.spot) { c.beginPath(); c.arc(T.spot[id][0], T.spot[id][1], R * 0.14, 0, 6.2832); c.fill(); } }
    else { c.strokeStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(T.bx, 0); c.lineTo(T.bx, W); c.stroke(); c.beginPath(); c.arc(T.foot[0], T.foot[1], R * 0.14, 0, 6.2832); c.fill(); }
    tq.tbl = cvs;
  }
  function tqMakeShade() { // 球的光影：一张小图，每颗球盖一次
    const r = Math.max(4, Math.ceil(tq.T.R * tq.M.k * tq.dpr * 1.6)), cvs = document.createElement('canvas'); cvs.width = cvs.height = r * 2; const c = cvs.getContext('2d');
    let g = c.createRadialGradient(r * 0.78, r * 0.7, r * 0.15, r, r, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.62, 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = g; c.beginPath(); c.arc(r, r, r, 0, 6.2832); c.fill();
    g = c.createRadialGradient(r * 0.66, r * 0.56, 0, r * 0.66, r * 0.56, r * 0.42); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.35, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(r, r, r, 0, 6.2832); c.fill();
    tq.shade = cvs;
  }
  const tqOri0 = id => { const a = id * 2.399, b = 0.5 + (id % 5) * 0.21, p = [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)], h = Math.hypot(p[1], p[0]) || 1; return { p, q: [-p[1] / h, p[0] / h, 0] }; }; // 一开始每颗球的号码朝的方向不一样
  function tqRoll3(v, ax, ay, c, s) { const cx = ay * v[2], cy = -ax * v[2], cz = ax * v[1] - ay * v[0], d = (ax * v[0] + ay * v[1]) * (1 - c); v[0] = v[0] * c + cx * s + ax * d; v[1] = v[1] * c + cy * s + ay * d; v[2] = v[2] * c + cz * s; }
  function tqBallDraw(ctx, id, X, Y, r, M) {
    const T = tq.T, o = tq.ori[id] || (tq.ori[id] = tqOri0(id)), k = M.k, num = !T.sn && id >= 1, stripe = num && id >= 9;
    if (id !== 0 && !num) { ctx.fillStyle = tqColor(T, id); ctx.beginPath(); ctx.arc(X, Y, r, 0, 6.2832); ctx.fill(); } // 斯诺克的球：纯色
    else {
      const pj = v => [(M.a * v[0] + M.c * v[1]) / k, (M.b * v[0] + M.d * v[1]) / k, v[2]];
      const cap = (v, cosT, sinT, col, back) => { // 球面上的一个圆片（中心朝 v），照样子投到平面：看得到的那一部分
        const s = Math.hypot(v[0], v[1]), d = s > 1e-6 ? cosT / s : 9; if (v[2] < 0 && d >= 1) return;
        ctx.save(); ctx.translate(X, Y); ctx.rotate(Math.atan2(v[1], v[0]));
        if (d < 1) { ctx.fillStyle = col; ctx.fillRect(d * r, -r, r, 2 * r); }
        ctx.fillStyle = v[2] >= 0 ? col : back; ctx.beginPath(); ctx.ellipse(s * cosT * r, 0, Math.max(0.01, sinT * Math.abs(v[2]) * r), sinT * r, 0, 0, 6.2832); ctx.fill(); ctx.restore();
      };
      ctx.save(); ctx.beginPath(); ctx.arc(X, Y, r, 0, 6.2832); ctx.clip();
      const col = tqColor(T, id), p = pj(o.p), q = pj(o.q); ctx.fillStyle = col; ctx.fillRect(X - r, Y - r, 2 * r, 2 * r);
      if (id === 0) { const w = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; for (const v of [p, q, w]) { cap(v, 0.978, 0.208, '#c8372d', col); cap([-v[0], -v[1], -v[2]], 0.978, 0.208, '#c8372d', col); } } // 白球上的小红点：看得出在怎么转
      else {
        if (stripe) { cap(q, 0.62, 0.785, '#f4f1e6', col); cap([-q[0], -q[1], -q[2]], 0.62, 0.785, '#f4f1e6', col); }
        cap(p, 0.84, 0.543, '#f7f4ea', col);
        if (p[2] > 0.35 && r >= 5.5) { ctx.fillStyle = '#16120e'; ctx.font = `800 ${Math.max(5, r * (id > 9 ? 0.6 : 0.72) * (0.55 + 0.45 * p[2]))}px Arial,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(id), X + p[0] * 0.84 * r, Y + p[1] * 0.84 * r + r * 0.04); }
      }
      ctx.restore();
    }
    ctx.drawImage(tq.shade, X - r, Y - r, 2 * r, 2 * r);
  }
  // 画球台 + 球。P：每颗球现在的位置（[x,y] 或 0）；clipR：只画这个圈附近的（放大镜用）
  function tqScene(ctx, M, P, now, clip) {
    const T = tq.T, dpr = tq.dpr, m = tq.m, r = T.R * M.k;
    ctx.setTransform(M.a * dpr, M.b * dpr, M.c * dpr, M.d * dpr, M.e * dpr, M.f * dpr); ctx.drawImage(tq.tbl, -m, -m, T.L + 2 * m, T.W + 2 * m); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const f of tq.fall) { const u = Math.min(1, (now - f.t) / 240), pk = T.pk[f.pk], x = f.x + (pk.x - f.x) * u, y = f.y + (pk.y - f.y) * u; ctx.globalAlpha = 1 - u * 0.75; tqBallDraw(ctx, f.id, tqPX(M, x, y), tqPY(M, x, y), r * (1 - 0.3 * u), M); ctx.globalAlpha = 1; }
    const near = (X, Y) => !clip || (Math.abs(X - clip.x) < clip.r + r && Math.abs(Y - clip.y) < clip.r + r);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    for (let i = 0; i < P.length; i++) { const p = P[i]; if (!p) continue; const X = tqPX(M, p[0], p[1]), Y = tqPY(M, p[0], p[1]); if (!near(X, Y)) continue; ctx.beginPath(); ctx.arc(X + r * 0.2, Y + r * 0.24, r * 1.02, 0, 6.2832); ctx.fill(); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (!p) continue; const X = tqPX(M, p[0], p[1]), Y = tqPY(M, p[0], p[1]); if (near(X, Y)) tqBallDraw(ctx, i, X, Y, r, M); }
  }
  // 瞄准线：白球走到哪里先碰到什么、目标球往哪里走、白球之后往哪里偏
  function tqGuide(ctx, M, aim, cast, lvl, bad) {
    const T = tq.T, R = T.R, k = M.k, X = (x, y) => tqPX(M, x, y), Y = (x, y) => tqPY(M, x, y), line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(X(x1, y1), Y(x1, y1)); ctx.lineTo(X(x2, y2), Y(x2, y2)); ctx.stroke(); };
    if (!lvl) return; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.25; line(aim.cx + aim.dx * R, aim.cy + aim.dy * R, cast.gx, cast.gy);
    ctx.strokeStyle = bad ? 'rgba(255,90,70,.95)' : 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.arc(X(cast.gx, cast.gy), Y(cast.gx, cast.gy), R * k, 0, 6.2832); ctx.stroke();
    if (cast.k === 'ball') { const full = aim.dx * cast.nx + aim.dy * cast.ny, p = tq.lay[cast.id] || [cast.gx + cast.nx * 2 * R, cast.gy + cast.ny * 2 * R], lo = (lvl === 2 ? 16 : 5) * R * Math.max(0.2, full);
      ctx.strokeStyle = bad ? 'rgba(255,90,70,.9)' : 'rgba(246,226,168,.95)'; ctx.lineWidth = 1.5; line(p[0] + cast.nx * R, p[1] + cast.ny * R, p[0] + cast.nx * (R + lo), p[1] + cast.ny * (R + lo));
      let tx = aim.dx - full * cast.nx, ty = aim.dy - full * cast.ny; const tl = Math.hypot(tx, ty); if (tl > 0.03) { tx /= tl; ty /= tl; const lc = (lvl === 2 ? 8 : 3) * R * Math.min(1, tl * 1.2); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; line(cast.gx + tx * R, cast.gy + ty * R, cast.gx + tx * (R + lc), cast.gy + ty * (R + lc)); }
    } else if (cast.k === 'rail' && lvl === 2) { const dn = aim.dx * cast.nx + aim.dy * cast.ny, rx = aim.dx - 2 * dn * cast.nx, ry = aim.dy - 2 * dn * cast.ny; ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1; line(cast.gx, cast.gy, cast.gx + rx * 7 * R, cast.gy + ry * 7 * R); }
  }
  function tqStick(ctx, M, aim) { // 球杆
    const T = tq.T, R = T.R, k = M.k, ux = (M.a * aim.dx + M.c * aim.dy) / k, uy = (M.b * aim.dx + M.d * aim.dy) / k, X0 = tqPX(M, aim.cx, aim.cy), Y0 = tqPY(M, aim.cx, aim.cy), gap = (R * 1.5 + aim.pw * R * 9) * k, len = Math.max(150, R * 26 * k), w0 = Math.max(1.6, R * 0.2 * k), w1 = Math.max(3.4, R * 0.46 * k);
    ctx.save(); ctx.translate(X0, Y0); ctx.rotate(Math.atan2(uy, ux)); ctx.translate(-gap, 0);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.moveTo(0, w0 + 2); ctx.lineTo(-len, w1 + 3); ctx.lineTo(-len, -w1 + 3); ctx.lineTo(0, -w0 + 2); ctx.fill();
    const g = ctx.createLinearGradient(0, 0, -len, 0); g.addColorStop(0, '#7fb7e6'); g.addColorStop(0.012, '#7fb7e6'); g.addColorStop(0.014, '#f1ead8'); g.addColorStop(0.05, '#f1ead8'); g.addColorStop(0.052, '#dcbb80'); g.addColorStop(0.58, '#c79e5c'); g.addColorStop(0.585, '#d9b46a'); g.addColorStop(0.6, '#d9b46a'); g.addColorStop(0.605, '#241710'); g.addColorStop(0.97, '#120b07'); g.addColorStop(0.975, '#d9b46a'); g.addColorStop(1, '#d9b46a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, w0); ctx.lineTo(-len, w1); ctx.lineTo(-len, -w1); ctx.lineTo(0, -w0); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function tqDraw(now, g) {
    const { ctx, T, M } = tq, dpr = tq.dpr, sim = tq.sim, R = T.R, k = M.k, mine = tqMine(), sh = tq.shown || g;
    const P = sim ? sim.S.B.map(b => (b.on ? [b.x, b.y] : 0)) : tq.lay.slice(); if (!sim && mine && sh.hand && tq.cue) P[0] = tq.cue;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, tq.cw, tq.ch);
    tqScene(ctx, M, P, now, null); lk8Burst(ctx, M, now);
    tq.anim = 0; if (sim || sh.ph !== 'play' || !P[0]) return;
    const X = (x, y) => tqPX(M, x, y), Y = (x, y) => tqPY(M, x, y), pulse = 0.5 + 0.5 * Math.sin(now / 260);
    tq.anim = (sh.hand && (mine || (tq.rem && tq.rem.n === sh.n))) || (mine && tq.call < 0 && tqNeedCall(sh)) ? 1 : 0; // 有东西在一闪一闪（可以放白球的范围、要选的袋）才需要一直画
    // 白球可以拖：范围 + 圈
    if (sh.hand && (mine || (tq.rem && tq.rem.n === sh.n))) {
      ctx.strokeStyle = `rgba(246,226,168,${0.35 + 0.3 * pulse})`; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      if (sh.hand === 3) { ctx.beginPath(); const N = 24; for (let i = 0; i <= N; i++) { const a = Math.PI / 2 + Math.PI * i / N, x = T.bx + Math.cos(a) * T.dr, y = T.W / 2 + Math.sin(a) * T.dr; i ? ctx.lineTo(X(x, y), Y(x, y)) : ctx.moveTo(X(x, y), Y(x, y)); } ctx.closePath(); ctx.stroke(); }
      else if (sh.hand === 2) { ctx.beginPath(); ctx.moveTo(X(T.bx, 0), Y(T.bx, 0)); ctx.lineTo(X(T.bx, T.W), Y(T.bx, T.W)); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    let aim = null;
    if (mine) aim = { cx: P[0][0], cy: P[0][1], dx: tq.dx, dy: tq.dy, pw: tq.pw, mine: true };
    else if (tq.rem && tq.rem.n === sh.n && tq.rem.id === tqShooter(sh) && now - tq.rem.at < 6000) { const m = tq.rem; if (sh.hand) P[0] = [m.cx, m.cy]; aim = { cx: P[0][0], cy: P[0][1], dx: m.dx, dy: m.dy, pw: m.pw || 0, call: m.c }; if (sh.hand) { tqScene(ctx, M, P, now, null); } }
    if (mine && sh.hand) { ctx.strokeStyle = `rgba(246,226,168,${0.5 + 0.4 * pulse})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(P[0][0], P[0][1]), Y(P[0][0], P[0][1]), R * k + 4 + 2 * pulse, 0, 6.2832); ctx.stroke(); }
    // 指定袋
    const call = mine ? tq.call : aim ? aim.call : -1;
    if (tqNeedCall(sh)) T.pk.forEach((p, i) => { if (i === call) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(p.x, p.y), Y(p.x, p.y), p.r * k * 1.05, 0, 6.2832); ctx.stroke(); } else if (mine && call < 0) { ctx.strokeStyle = `rgba(246,226,168,${0.25 + 0.5 * pulse})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(p.x, p.y), Y(p.x, p.y), p.r * k * (1 + 0.2 * pulse), 0, 6.2832); ctx.stroke(); } });
    if (!aim) return;
    const cast = tqCast(T, P, aim.cx, aim.cy, aim.dx, aim.dy), bad = cast.k === 'ball' && !tqTargets(T, sh).includes(cast.id), lvl = sh.o.guide;
    tq.cast = cast; tqGuide(ctx, M, aim, cast, lvl, bad); if (lvl === 2) lk8Line(ctx, M, P, aim, cast, bad, mine); tqStick(ctx, M, aim);
    // 放大镜：瞄的时候把「白球会碰到的地方」放大，放在离手指远的那个角
    if (mine && tqSet.zoom && lvl && cast.k === 'ball' && (tq.drag || now - tq.zt < 1600)) {
      const b = tq.box, rl = Math.min(58, b.w * 0.24), cxp = X(cast.gx, cast.gy), cyp = Y(cast.gx, cast.gy), z = 2.7;
      let best = null, bd = -1; for (const [lx, ly] of [[b.x + rl + 6, b.y + rl + 6], [b.x + b.w - rl - 6, b.y + rl + 6], [b.x + rl + 6, b.y + b.h - rl - 6], [b.x + b.w - rl - 6, b.y + b.h - rl - 6]]) { const d = Math.min(Math.hypot(lx - cxp, ly - cyp), tq.drag && tq.drag.X != null ? Math.hypot(lx - tq.drag.X, ly - tq.drag.Y) : 1e9, Math.hypot(lx - X(aim.cx, aim.cy), ly - Y(aim.cx, aim.cy)) * 1.5); if (d > bd) { bd = d; best = [lx, ly]; } }
      const M2 = { a: M.a * z, b: M.b * z, c: M.c * z, d: M.d * z, e: best[0] - z * (cxp - M.e), f: best[1] - z * (cyp - M.f), k: k * z };
      ctx.save(); ctx.beginPath(); ctx.arc(best[0], best[1], rl, 0, 6.2832); ctx.clip(); ctx.fillStyle = '#0c5a48'; ctx.fillRect(best[0] - rl, best[1] - rl, 2 * rl, 2 * rl);
      tqScene(ctx, M2, P, now, { x: best[0], y: best[1], r: rl }); tqGuide(ctx, M2, aim, cast, 2, bad); ctx.restore();
      ctx.strokeStyle = '#d9b46a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(best[0], best[1], rl, 0, 6.2832); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(best[0], best[1], rl + 1.5, 0, 6.2832); ctx.stroke();
      tq.loupe = { x: best[0], y: best[1], r: rl };
    } else tq.loupe = null;
  }
  function tqFrame(now) {
    const g = tqG(); if (!g || !tq.lay) return; const dt = Math.min(0.1, (now - (tq.lastT || now)) / 1000); tq.lastT = now;
    if (!tq.cv.parentElement) return;
    if (!tq.M || tq.cv.parentElement.clientWidth !== tq.cw || tq.cv.parentElement.clientHeight !== tq.ch) tqLayout(); if (!tq.M) return;
    const sim = tq.sim;
    if (sim) {
      const S0 = sim.S, B = S0.B, pre = B.map(b => [b.x, b.y]); sim.acc += dt; let k = tq.fast ? 1e6 : Math.min(60, Math.floor(sim.acc / TQ.DT)); if (!tq.fast) sim.acc -= k * TQ.DT; let nb = 0, nc = 0;
      while (k-- > 0 && !S0.done) { tqStep(S0); if (!tq.fast) for (const [t, v] of S0.snd) { if (t === 1 && nb++ < 3) sfx.clack(v / 2600); else if (t === 2 && nc++ < 2) sfx.cush(v / 2600); else if (t === 3) { sfx.pocket(); fx.vib(18); } } S0.snd.length = 0; }
      for (let i = 0; i < B.length; i++) { const b = B[i]; if (!b.on) continue; const dx = b.x - pre[i][0], dy = b.y - pre[i][1], d = Math.hypot(dx, dy); if (d < 1e-4) continue; const o = tq.ori[i] || (tq.ori[i] = tqOri0(i)), a = d / tq.T.R, c = Math.cos(a), s = Math.sin(a), ax = -dy / d, ay = dx / d; tqRoll3(o.p, ax, ay, c, s); tqRoll3(o.q, ax, ay, c, s); }
      while (sim.pots < S0.pots.length) { const [id, pk] = S0.pots[sim.pots++]; tq.fall.push({ id, pk, x: pre[id][0], y: pre[id][1], t: now }); if (!tq.fast) lk8Pot(id, pk, sim.sh); }
      if (S0.done) tqSimEnd();
      tq.dirty = 1;
    }
    if (tq.fall.length) { tq.fall = tq.fall.filter(f => now - f.t < 240); tq.dirty = 1; }
    tqHost(now, g); tqAimSend(now); lk8Room2(now, g);
    const tm = document.getElementById('tqTm'); if (tm) { const left = g.o.timer && g.ph === 'play' && !tq.sim && tq.shown && tq.shown.n === g.n ? Math.max(0, Math.ceil(g.o.timer - (now - tq.turnAt) / 1000)) : -1, t = left >= 0 ? '⏱ ' + left : ''; if (tm.textContent !== t) tm.textContent = t; }
    if (!tq.M) return; // 刚重画过整页：下一帧再量大小
    if (tq.dirty || tqSeen(now, g) || now - tq.drawAt > (tq.anim ? 50 : 3000)) { /* 没变也 3 秒画一次：iPhone 切出去再回来，画布有时候会被清空 */ tq.dirty = 0; tq.drawAt = now; tqSeen(now, g); tqDraw(now, g); tq.draws = (tq.draws || 0) + 1; }
  }
  // 画面上看得到的东西有没有变（没变就不重画：球停着的时候不用一秒画 20 次）。有变 → 记下新的，回 true
  function tqSeen(now, g) {
    const o = tq.sg || (tq.sg = []), sh = tq.shown || g, mine = tqMine(), c = tq.cue, rem = tq.rem && tq.rem.n === sh.n && now - tq.rem.at < 6000 ? tq.rem : null;
    const v = [sh, g.ph, mine, tq.lay, tq.dx, tq.dy, tq.pw, tq.call, c ? c[0] : -1, c ? c[1] : -1, rem, mine && (tq.drag || now - tq.zt < 1600) ? 1 : 0, tqSet.zoom, tq.M, tq.tbl];
    let ch = false; for (let i = 0; i < v.length; i++) if (o[i] !== v[i]) { o[i] = v[i]; ch = true; }
    return ch;
  }

  // ── 手指 ──
  function tqEvt(e) { const b = tq.cv.getBoundingClientRect(), X = e.clientX - b.left, Y = e.clientY - b.top, p = tqInv(tq.M, X, Y); return { X, Y, x: p[0], y: p[1] }; }
  function tqClampSpot(T, lay, x, y, zone) { // 拖白球：拉回可以放的范围；压到别的球就不动
    const R = T.R; x = Math.max(R, Math.min(T.L - R, x)); y = Math.max(R, Math.min(T.W - R, y));
    if (zone === 2) x = Math.min(x, T.bx);
    if (zone === 3) { x = Math.min(x, T.bx); const dx = x - T.bx, dy = y - T.W / 2, d = Math.hypot(dx, dy); if (d > T.dr) { x = T.bx + dx / d * T.dr * 0.999; y = T.W / 2 + dy / d * T.dr * 0.999; } }
    return tqSpotOk(T, lay, x, y, zone, 0) ? [x, y] : null;
  }
  function tqBindCanvas(cv) {
    cv.addEventListener('pointerdown', e => {
      if (!tq || !tq.M || !tqMine()) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {}
      const p = tqEvt(e), g = tq.shown, T = tq.T, M = tq.M, c = tqCue(), dC = Math.hypot(p.X - tqPX(M, c[0], c[1]), p.Y - tqPY(M, c[0], c[1]));
      if (tqNeedCall(g)) for (let i = 0; i < 6; i++) { const k = T.pk[i]; if (Math.hypot(p.X - tqPX(M, k.x, k.y), p.Y - tqPY(M, k.x, k.y)) < 32) { tq.call = i; sfx.tap(); tq.dirty = 1; tq.drag = { k: 'no', id: e.pointerId }; tqHud(); return; } }
      if (g.hand && dC < Math.max(26, T.R * M.k * 2.6)) tq.drag = { k: 'cue', id: e.pointerId, ox: c[0] - p.x, oy: c[1] - p.y, X: p.X, Y: p.Y };
      else tq.drag = { k: 'aim', id: e.pointerId, a0: Math.atan2(p.y - c[1], p.x - c[0]), ang0: tq.ang, X0: p.X, Y0: p.Y, X: p.X, Y: p.Y, mv: false };
      tq.dirty = 1;
    });
    cv.addEventListener('pointermove', e => {
      const d = tq && tq.drag; if (!d || d.id !== e.pointerId || !tqMine()) return; const p = tqEvt(e), g = tq.shown, c = tqCue(); d.X = p.X; d.Y = p.Y; tq.dirty = 1; tq.zt = performance.now();
      if (d.k === 'cue') { const s = tqClampSpot(tq.T, g.b, p.x + d.ox, p.y + d.oy, g.hand); if (s) tq.cue = s; }
      else if (d.k === 'aim') { if (!d.mv && Math.hypot(p.X - d.X0, p.Y - d.Y0) > 7) d.mv = true; if (d.mv) tqSetAng(d.ang0 + Math.atan2(p.y - c[1], p.x - c[0]) - d.a0); }
    });
    const up = e => {
      const d = tq && tq.drag; if (!d || d.id !== e.pointerId) return; tq.drag = null; tq.dirty = 1; tq.zt = performance.now(); if (!tqMine()) return;
      if (d.k === 'aim' && !d.mv && e.type === 'pointerup') { // 点一下：对准点的地方（点在球上 = 对准球心）
        const p = tqEvt(e), c = tqCue(), T = tq.T; let tx = p.x, ty = p.y, bd = (T.R * 1.7) * (T.R * 1.7);
        for (let i = 1; i < tq.lay.length; i++) { const b = tq.lay[i]; if (!b) continue; const dd = (b[0] - p.x) * (b[0] - p.x) + (b[1] - p.y) * (b[1] - p.y); if (dd < bd) { bd = dd; tx = b[0]; ty = b[1]; } }
        if (Math.hypot(tx - c[0], ty - c[1]) > T.R) { tqSetAng(Math.atan2(ty - c[1], tx - c[0])); sfx.tap(); }
      }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  function tqPowUI() { const f = $('#tqPowFill'), c = $('#tqPowCue'), n = $('#tqPowN'), el = $('#tqPow'); if (!el) return; const h = el.clientHeight - 50, pw = tq ? tq.pw : 0; if (f) f.style.height = 8 + pw * h + 'px'; if (c) c.style.transform = `translateY(${8 + pw * h * 0.62}px)`; if (n) n.textContent = pw > 0.01 ? Math.round(pw * 100) : ''; }
  function tqSpinUI() { const b = $('#tqSpinI'), d = $('#tqPickDot'); if (b) { b.style.setProperty('--sx', tq.sa); b.style.setProperty('--sy', tq.sb); } if (d) d.style.transform = `translate(${tq.sa * 62}px,${-tq.sb * 62}px)`; const l = $('#tqSpinL'); if (l) l.textContent = Math.abs(tq.sa) < 0.08 && Math.abs(tq.sb) < 0.08 ? '打中间' : [tq.sb > 0.15 ? '高杆' : tq.sb < -0.15 ? '低杆' : '', tq.sa > 0.15 ? '右塞' : tq.sa < -0.15 ? '左塞' : ''].filter(Boolean).join(' + ') || '打中间'; }
  function tqBindDom() {
    const pow = $('#tqPow'), fine = $('#tqFine'), pb = $('#tqPickBall'), pick = $('#tqPick');
    if (pow) { const set = e => { const b = pow.getBoundingClientRect(); tq.pw = clamp((e.clientY - b.top - 14) / (b.height - 64), 0, 1); tq.dirty = 1; tq.zt = performance.now(); tqPowUI(); };
      pow.onpointerdown = e => { if (!tqMine()) return; e.preventDefault(); try { pow.setPointerCapture(e.pointerId); } catch {} tq.pwPid = e.pointerId; set(e); };
      pow.onpointermove = e => { if (tq && tq.pwPid === e.pointerId) set(e); };
      pow.onpointerup = e => { if (!tq || tq.pwPid !== e.pointerId) return; tq.pwPid = null; tqShoot(); };
      pow.onpointercancel = () => { if (tq) { tq.pwPid = null; tq.pw = 0; tqPowUI(); } }; }
    if (fine) { let y0 = 0, fy = 0;
      fine.onpointerdown = e => { if (!tqMine()) return; e.preventDefault(); try { fine.setPointerCapture(e.pointerId); } catch {} tq.fnPid = e.pointerId; y0 = e.clientY; };
      fine.onpointermove = e => { if (!tq || tq.fnPid !== e.pointerId) return; const dy = e.clientY - y0; y0 = e.clientY; fy += dy; fine.style.setProperty('--fy', fy + 'px'); tqSetAng(tq.ang + dy * 0.0009); tq.zt = performance.now(); }; // 1 像素 = 0.05 度
      fine.onpointerup = fine.onpointercancel = () => { if (tq) tq.fnPid = null; }; }
    on('tqSpin', () => { if (pick) pick.classList.add('on'); tqSpinUI(); });
    on('tqSpinOk', () => { if (pick) pick.classList.remove('on'); }); on('tqSpin0', () => { tq.sa = 0; tq.sb = 0; tqSpinUI(); });
    if (pick) pick.onclick = e => { if (e.target === pick) pick.classList.remove('on'); };
    if (pb) { const set = e => { const b = pb.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / (b.width / 2) / 0.78, y = -(e.clientY - b.top - b.height / 2) / (b.height / 2) / 0.78; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } tq.sa = Math.round(x * 20) / 20; tq.sb = Math.round(y * 20) / 20; tqSpinUI(); };
      pb.onpointerdown = e => { e.preventDefault(); try { pb.setPointerCapture(e.pointerId); } catch {} tq.spPid = e.pointerId; set(e); }; pb.onpointermove = e => { if (tq && tq.spPid === e.pointerId) set(e); }; pb.onpointerup = pb.onpointercancel = () => { if (tq) tq.spPid = null; }; }
    on('tqZoom', () => { tqSet.zoom = !tqSet.zoom; try { localStorage.setItem(TQ_SK, JSON.stringify(tqSet)); } catch {} tqHud(); fx.toast(tqSet.zoom ? '🔍 瞄准时会放大' : '🔍 放大关了'); });
    on('tqQuit', () => { const g = tqG(); if (!g || g.ph !== 'play') return; const side = g.sides[0].includes(me.id) ? 0 : g.sides[1].includes(me.id) ? 1 : -1; if (side < 0) return; if (confirm('认输？这一局算对方赢')) tqForceSave('quit', side); });
    on('tqAgain', lobby.start); on('tqLobby', lobby.toLobby); $$('[data-tqhec]').forEach(b => (b.onclick = () => lk8Heckle(+b.dataset.tqhec)));
  }
  // 上面那排字（分数、该打什么、刚才发生什么）：直接改字，不重画整页
  function tqHud() {
    const g = tq && tq.shown, root = $('#tqCv'); if (!g || !root) return; const T = tq.T, play = g.ph === 'play', cur = play ? g.turn : -1, mine = tqMine(), sid = play ? tqShooter(g) : '';
    root.classList.toggle('mine', mine); root.classList.toggle('hot', !!(play && tq.room && tq.room.hot)); root.classList.toggle('play', play && g.sides.some(s => s.includes(me.id)));
    for (const i of [0, 1]) { const el = $('#tqS' + i); if (!el) continue; el.classList.toggle('on', cur === i); el.classList.toggle('sc', !!T.sn);
      const s = g.sides[i], who = s[g.si[i] % s.length], nm = s.length > 1 ? `${TQ_TEAM[i]} · ${esc(tqcName(who))}` : esc(tqcName(s[0])); let sub = '';
      if (T.sn) sub = (cur === i && g.cur ? `这一杆 ${g.cur} · ` : '') + `最高一杆 ${g.hi[i]}`;
      else { const my = tqMine8(g, i); if (my < 0) sub = '还没分花色'; else { const a = my ? 9 : 1; for (let k = a; k < a + 7; k++) sub += `<i class="tq-dot ${my ? 'st' : ''} ${g.b[k] ? '' : 'gone'}" style="background-color:${tqColor(T, k)}"></i>`; if (!tqLeft(g.b, a, a + 6)) sub += '<i class="tq-dot" style="background:#15130f;box-shadow:0 0 0 1px var(--gold)"></i>'; } }
      el.innerHTML = `<span class="tq-nm">${isBot(who) ? '🤖 ' : ''}${nm}${who === me.id ? '（你）' : ''}</span><span class="tq-sub">${sub}</span>${T.sn ? `<b class="tq-sc">${g.sc[i]}</b>` : ''}`; }
    const mid = $('#tqMid');
    if (mid) { let h = '';
      if (!play) h = '<b>打完了</b>';
      else if (T.sn) { const col = g.free ? 'conic-gradient(#c8232c,#f2c81e,#1f8f4d,#2a5fd0,#f08fb0,#c8232c)' : g.on === 'r' ? '#c8232c' : g.on === 'c' ? 'conic-gradient(#f2c81e,#1f8f4d,#7a4a22,#2a5fd0,#f08fb0,#15130f,#f2c81e)' : TQ_SN_COL[g.on]; h = `<b><i class="tq-dot" style="background:${col}"></i>${g.free ? '自由球' : '打' + tqOnName(g.on)}</b><small>台面剩 ${tqSnPts(g)} 分</small>`; }
      else { const my = tqMine8(g, g.turn), on8 = my >= 0 && !tqLeft(g.b, my ? 9 : 1, my ? 15 : 7); h = `<b>${g.brk ? '开球' : my < 0 ? '打任何球' : on8 ? '打黑 8' : '打' + (my ? '花色' : '全色')}</b><small>${g.brk || my >= 0 ? (g.hand ? '白球可以拖' : '第 ' + (g.n + 1) + ' 杆') : '黑 8 不可以先碰'}</small>`; }
      mid.innerHTML = h + '<small class="tq-tm" id="tqTm"></small>'; }
    const msg = $('#tqMsg'); if (msg) { msg.innerHTML = tqText(g, g.msg); msg.classList.toggle('fl', !!g.fl && play); if (tq.pop && performance.now() - tq.pop < 400) { msg.classList.remove('pop'); void msg.offsetWidth; msg.classList.add('pop'); } }
    const tip = $('#tqTip'); if (tip) tip.textContent = !play ? '' : tq.sim || tq.mineN >= 0 ? '球在滚…' : mine ? (tqNeedCall(g) && tq.call < 0 ? '先点一个袋：黑 8 要进那里' : (g.hand ? '拖白球换位置 · ' : '') + '拖台面瞄准 · 右边微调 · 左边往下拉、放手出杆') : `等 ${tqcName(sid)} 出杆…`;
    const z = $('#tqZoom'); if (z) z.classList.toggle('on', !!tqSet.zoom);
    tqSpinUI(); tqPowUI();
  }

  const TQ_HUD = `<div class="tq-hud" id="tqHud"><div class="tq-side" id="tqS0"></div><div class="tq-mid" id="tqMid"></div><div class="tq-side" id="tqS1"></div><div class="tq-msg" id="tqMsg"></div></div><div class="tq-call" id="tqCall"></div>`;
  const TQ_CTL = `<div class="tq-pow" id="tqPow"><i id="tqPowFill"></i><b id="tqPowCue"></b><em id="tqPowN"></em><small>力度</small></div><div class="tq-fine" id="tqFine"><i></i><small>微调</small></div>
<div class="tq-bar" id="tqBar"><button class="tq-btn tq-spin" id="tqSpin"><i id="tqSpinI"></i>塞</button><button class="tq-btn tq-zoom" id="tqZoom">🔍</button><div class="tq-hec">${['👏', '😂', '😱', '💨'].map((e, i) => `<button data-tqhec="${i}">${e}</button>`).join('')}</div><span class="tq-tip" id="tqTip"></span><button class="tq-btn tq-quit" id="tqQuit">认输</button></div>
<div class="tq-pick" id="tqPick"><div class="tq-pk"><h5>打白球的哪里</h5><p>上面 = 高杆（白球跟着走）· 下面 = 低杆（白球缩回来）· 左右 = 塞（吃库会偏）</p><div class="tq-pb" id="tqPickBall"><i id="tqPickDot"></i></div><p id="tqSpinL" style="margin:8px 0 0;color:var(--gold2)">打中间</p><div class="tq-row"><button class="btn" id="tqSpin0">回中间</button><button class="btn gold" id="tqSpinOk">好了</button></div></div></div>`;

  for (const [key, meta] of [['pool8', { icon: '🎱', name: '8 球', sub: '全色对花色，最后打进黑 8 的赢', color: '#0f6b57' }], ['snooker', { icon: '🔴', name: '斯诺克', sub: '红球、彩球轮流打，比分数', color: '#a3262b' }]]) {
    const sn = key === 'snooker';
    GAMES[key] = {
      ...meta, tags: ['对战', '动作'], min: 1, max: 8, chips: false, full: true, fresh: 3,
      how: sn
        ? '两边轮流打。先打进一颗红球（1 分），再打一颗彩球（黄 2、绿 3、棕 4、蓝 5、粉 6、黑 7），彩球会放回去；这样红、彩、红、彩一直打，没进就换人。红球打完以后，彩球照黄、绿、棕、蓝、粉、黑的顺序打进，不再放回去。犯规（没碰到该打的球、白球进袋、不该进的球进了）对方加 4 到 7 分。被挡住打不到会给你「自由球」。全部打完分数多的赢；打平就把黑球放回去决胜。怎么打：拖台面瞄准（点一下 = 对准那里），右边那条微调，左边那条往下拉、放手出杆；左下角的球可以加高杆 / 低杆 / 塞。一个人就跟电脑打，不用网络。🏆 比赛：3 到 8 个人抽签分组，小组赛、四强、决赛，几桌同时打，没轮到的人可以看别桌。'
        : '两边轮流打。开球以后还没分花色；谁先打进一颗，他就打那一种（全色 1–7 或花色 9–15），对方打另一种。打进自己的球可以继续打，没进换人。自己的 7 颗都进了，最后打进黑 8 的赢。犯规：白球进袋、先碰到的不是自己的球、碰到球以后没有球碰到边 → 对方可以把白球放在任何地方。自己的球还没打完就把黑 8 打进、或打进黑 8 的时候犯规 = 输。怎么打：拖台面瞄准（点一下 = 对准那里），右边那条微调，左边那条往下拉、放手出杆；左下角的球可以加高杆 / 低杆 / 塞。一个人就跟电脑打，不用网络。🏆 比赛：3 到 8 个人抽签分组，小组赛、四强、决赛，几桌同时打，没轮到的人可以看别桌。',
      defaults: { lv: 1, guide: 2, timer: 0, ...(sn ? { reds: 15 } : { call: 0 }), ...TQC_DEF },
      teamOn: st => gopt(st, key).mode !== 'cup' && st.players.filter(p => !p.bot && !isBot(p.id) && isOn(p.id)).length >= 3,
      settings(V) {
        const o = gopt(V, key), seg = (k, cur, list) => `<div class="seg">${list.map(([v, t]) => `<button class="${cur === v ? 'on' : ''}" data-opt="${key}:${k}:${v}">${t}</button>`).join('')}</div>`;
        if (o.mode === 'cup') return tqcModeSeg(key, o, seg) + tqcSettings(V, key, o, seg);
        return `${tqcModeSeg(key, o, seg)}${sn ? `<label>红球几颗</label>${seg('reds', +o.reds, [[15, '15 颗（正式）'], [10, '10 颗'], [6, '6 颗（快）']])}` : ''}<label>电脑多厉害（一个人玩的时候）</label>${seg('lv', +o.lv, [[0, '简单'], [1, '普通'], [2, '厉害']])}<label>瞄准线</label>${seg('guide', +o.guide, [[2, '长'], [1, '短'], [0, '没有']])}<label>每一杆限时</label>${seg('timer', +o.timer, [[0, '不限'], [30, '30 秒'], [60, '60 秒']])}${sn ? '' : `<label>黑 8 要先指定袋</label>${seg('call', +o.call, [[0, '不用'], [1, '要']])}`}<p class="hint">两个人 = 一对一；三个人以上分两边，同一边的人轮流上场。一个人 = 跟电脑打（不用网络）。</p>`;
      },
      rdyExtra: V => (gopt(V, key).mode === 'cup' ? tqcRdy(V, key) : ''),
      start(st, ids) {
        const o = gopt(st, key); if (o.mode === 'cup') return tqcNew(st, ids, key, o);
        const hum = ids.filter(id => !isBot(id)); let sides = null;
        if (hum.length >= 2) { try { const r = lobbyTeams(st, hum); if (Array.isArray(r) && r.length >= 2 && r[0].length && r[1].length && r[0].length + r[1].length === hum.length) sides = [r[0].slice(), r[1].slice()]; } catch {} if (!sides) { const hs = shuffle(hum); sides = [hs.filter((_, i) => i % 2 === 0), hs.filter((_, i) => i % 2 === 1)]; } }
        else { let b = ids.find(id => isBot(id)); if (!b) { b = 'bot' + Math.random().toString(36).slice(2, 9); const used = new Set(st.players.map(p => p.name)); let k = 1; while (used.has('电脑 ' + k)) k++; st.players.push({ id: b, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); } sides = [[hum[0] || ids[0]], [b]]; }
        const g = tqNewGame(key, sides, { lv: [0, 1, 2].includes(+o.lv) ? +o.lv : 1, guide: [0, 1, 2].includes(+o.guide) ? +o.guide : 2, timer: [0, 30, 60].includes(+o.timer) ? +o.timer : 0, call: sn ? 0 : +o.call ? 1 : 0, reds: [6, 10, 15].includes(+o.reds) ? +o.reds : 15 }, Math.random, hum.length >= 2 ? null : 0); // 一个人：人先开球
        g.ids = [...sides[0], ...sides[1]]; g.t0 = Date.now(); return g;
      },
      view: st => st.g, stop: () => { tqStop(key); tqcStop(key); },
      onMsg(m) { if (tq && m.t === 'tqe' && m.id !== me.id && tqMid() == null) return lk8HecMsg(m); if (tq && m.t === 'tqa' && m.id !== me.id && (tqMid() == null || (tqG() && tqG().sides.some(s => s.includes(m.id))))) { // 比赛：别桌的瞄准不要理
        tq.rem = { ...m, at: performance.now() }; tq.dirty = 1; } },
      render(V) {
        if (V.g.cup) return tqcRender(V);
        tqcStop(); const s = tqSetup(V.g), g = V.g, sh = s.shown || g, over = sh.ph === 'over';
        let end = '';
        if (over) { const w = sh.win, row = (i, k) => { const ids = sh.sides[i], left = sn ? '' : (() => { const my = tqMine8(sh, i); return my < 0 ? '' : `还剩 ${tqLeft(sh.b, my ? 9 : 1, my ? 15 : 7)} 颗`; })(); return `<div class="erow ${ids.includes(V.you) ? 'me' : ''}" style="--i:${k}"><span class="rk">${k ? '🥈' : '🥇'}</span>${ids.map(id => avatar(id, 'sm')).join('')}<span>${ids.map(id => esc(pname(id))).join('、')}<small class="l8say">${ids.map(id => esc((ids.length > 1 ? lk7Nm(id, 4) + '：' : '') + lk8PoolSay(sh, id))).join('　')}</small></span><b>${sn ? `${sh.sc[i]} 分 <small>最高一杆 ${sh.hi[i]}</small>` : k ? left : '赢'}</b></div>`; };
          end = `<div class="endcard"><h3>${meta.icon} ${esc(tqSideName(sh, w))} 赢了</h3><p class="sub">${tqText(sh, sh.msg)}</p>${row(w, 0)}${row(1 - w, 1)}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="tqAgain">再来一局</button><button class="btn" id="tqLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>`; }
        return { html: `<div class="cv" id="tqCv">${TQ_HUD}${over ? '' : TQ_CTL}${end}</div>`, bind() { const box = $('#tqCv'); if (box && tq) { box.insertBefore(tq.cv, box.firstChild); tq.M = null; tq.dirty = 1; } tqBindDom(); tqHud(); } };
      },
    };
  }
