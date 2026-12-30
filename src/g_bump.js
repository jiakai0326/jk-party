  // ═════════ 🚗 碰碰车相扑（2026-12-29 重做）═════════
  // 游乐场的圆台，一人一台碰碰车，把别人撞下台。三局两胜，一局最多 52 秒。
  // 操作只有两样：左手摇杆开车；右手按住「冲」蓄力、放手冲出去。速度差越大，被撞的人飞越远。
  // 每局的台不一样：弹簧柱 / 转盘 / 冰面。台一圈一圈掉（掉之前那一圈会闪）。
  // 道具一捡到就用，没有第三个按钮：包子 = 变大、拳套 = 下一撞很大力、泡泡 = 挡一次、香蕉 = 丢三块在后面、磁铁 = 吸人过来、喇叭 = 把旁边的人震开。
  // 掉下去的人坐在泳圈上绕着台走，按「丢」把海滩球丢上去（球把人撞下去也算你的）。
  // 同步：房主算全部（碰撞、道具、谁掉下去）。'bmi' = 我的摇杆，'bms' = 房主的位置（每 66ms，POS_T 只留最新），'bme' = 发生的事（不会丢）。
  //  · 每台手机都照同一套 suStep 往前算，所以自己的车按下去马上动、别人的车不会一格一格；房主的位置来了就慢慢靠过去，不会瞬移。
  //  · 有人断线 / 锁屏 4 秒：房主先帮他开；他回来就还给他。换房主：每台手机都有整个台的样子，接着算。
  // 规则（suNew suStep suBot…）没有用到画面，test/t_bump_rule.js 直接拿去跑。
  // 前缀：JS = su / SU，DOM id = su…，CSS = .bmp-，道具模型 = bmp_
  // ── 规则 ──
  const SU = { CR: 0.95, ACC: 19, DRAG: 2.1, ICE: 0.8, ICEA: 8.5, CHG: 0.7, D0: 6.5, D1: 14, DCD: 0.9, KMAX: 25, LAST: 4.5, CD: 3.2, MID: 6.4, WIN: 2, RDS: 3, T: [0, 11, 19, 27, 35, 44, 52], F: [1, 0.83, 0.67, 0.53, 0.41, 0.29, 0], WARN: 2.4, SPR: 1.05, SPV: 15, TT: 0.62, OM: 0.95, BV: 12, SNAP: 66, AWAY: 4000, END: 2100 };
  const SU_TW = { spring: { n: '弹簧柱', d: '中间的柱子会把车弹开' }, spin: { n: '大转盘', d: '台一直在转，站着也会被带走' }, ice: { n: '冰面', d: '很滑，煞不住' } };
  const SU_IT = [{ e: '🥟', n: '大包子', d: '变大！', t: 6 }, { e: '🥊', n: '拳套', d: '下一撞很大力', t: 9 }, { e: '🫧', n: '泡泡', d: '挡一次', t: 9 }, { e: '🍌', n: '香蕉皮', d: '丢在后面', t: 0 }, { e: '🧲', n: '磁铁', d: '把人吸过来', t: 4 }, { e: '📢', n: '大喇叭', d: '震开旁边的人', t: 0 }];
  const suTwist = (seed, rd) => { const a = Object.keys(SU_TW), r = rng32((seed >>> 0) + 5); for (let i = 2; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a[(rd - 1) % 3]; };
  const suStage = el => { let i = 0; while (i < SU.T.length - 1 && el >= SU.T[i + 1]) i++; return i; };
  const suR = (w, el) => w.R0 * SU.F[suStage(el == null ? w.el : el)];
  const suWarn = el => { const i = suStage(el) + 1; return el > 0 && i < SU.T.length && SU.T[i] - el <= SU.WARN ? SU.T[i] - el : 0; }; // 还有几秒外面那圈会掉（0 = 还早）
  const suAd = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  function suNew(ids, seed, rd) { // 一局的台。车的 x y = 米，中间是 0；h = 车头方向 atan2(x, y)
    const n = ids.length, R0 = 8 + 0.42 * n, w = { ids: ids.slice(), rd, R0, tw: suTwist(seed, rd), el: -SU.CD, cars: {}, inp: {}, pd: {}, bot: {}, out: [], items: [], ban: [], balls: [], ev: [], nx: 1, it: 2.5, stat: {}, slow: 0, endAt: 0 };
    ids.forEach((id, i) => { const a = (i / n) * Math.PI * 2 + rd * 0.7 + 0.4, x = Math.cos(a) * R0 * 0.64, y = Math.sin(a) * R0 * 0.64; w.cars[id] = { x, y, vx: 0, vy: 0, h: Math.atan2(-x, -y), rx: x, ry: y, ex: 0, ey: 0, ch: 0, da: 0, cd: 0, st: 0, sl: 0, big: 0, gl: 0, sh: 0, mg: 0, bn: 0, bt: 0, hb: null, ht: -99, out: false, a, tc: 0, z: 0, zv: 0 }; w.inp[id] = { x: 0, y: 0, c: 0, n: null, at: 0 }; w.stat[id] = { ko: 0, hit: 0, fly: 0, self: 0, slip: 0, item: 0, ball: 0 }; });
    return w;
  }
  const suLive = w => w.ids.filter(id => !w.cars[id].out);
  function suGive(w, id, k) { // 捡到道具：马上有效果
    const c = w.cars[id]; if (!c) return; if (k === 0) c.big = SU_IT[0].t; if (k === 1) c.gl = SU_IT[1].t; if (k === 2) c.sh = SU_IT[2].t; if (k === 3) { c.bn = 3; c.bt = 0.25; } if (k === 4) c.mg = SU_IT[4].t;
    if (k === 5) for (const o of suLive(w)) { const b = w.cars[o], dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy) || 1; if (o === id || d > 6.5) continue; if (b.sh > 0) { b.sh = 0; continue; } const p = 13 * (1 - d / 11) / (b.big > 0 ? 1.9 : 1); b.vx += dx / d * p; b.vy += dy / d * p; b.st = 0.4; b.ch = 0; b.hb = id; b.ht = w.el; }
  }
  function suHit(w, A, B, nx, ny, auth) { // 两台车撞到：谁冲得快谁占便宜；被撞的飞出去
    const a = w.cars[A], b = w.cars[B], va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny, c = va - vb; if (c <= 0) return;
    const pa = Math.max(0, va), pb = Math.max(0, -vb), s = pa + pb || 1, pw = q => (q.gl > 0 ? 1.75 : 1) * (q.big > 0 ? 1.3 : 1) * (q.mg > 0 ? 1.15 : 1), ms = q => (q.big > 0 ? 1.9 : 1), wm = 0.62 + 0.38 * clamp(w.el / 14, 0, 1); /* 刚开始撞得轻一点：不会一开局就被清光；越后面越狠 */
    let kb = Math.min(SU.KMAX, c * wm * (0.42 + 0.85 * pa / s) * pw(a) / ms(b)), ka = Math.min(SU.KMAX, c * wm * (0.42 + 0.85 * pb / s) * pw(b) / ms(a)); const big = c > 5;
    if (big && b.sh > 0 && pa >= pb) { b.sh = 0; kb = 0; ka = c * 1.35; if (auth) w.ev.push({ k: 'x', a: B, b: A, x: b.x, y: b.y }); } else if (big && a.sh > 0 && pb > pa) { a.sh = 0; ka = 0; kb = c * 1.35; if (auth) w.ev.push({ k: 'x', a: A, b: B, x: a.x, y: a.y }); }
    b.vx += nx * kb; b.vy += ny * kb; a.vx -= nx * ka; a.vy -= ny * ka;
    for (const [q, k, by, p] of [[b, kb, A, pa / s], [a, ka, B, pb / s]]) { if (k > 5 && p > 0.3) { q.st = Math.max(q.st, clamp(k * 0.032, 0.12, 0.6)); q.ch = 0; q.f0 = [q.x, q.y, w.el]; } if (p > 0.3 || k > 5) { q.hb = by; q.ht = w.el; } }
    if (big) { if (pa >= pb && a.gl > 0) a.gl = 0; if (pb >= pa && b.gl > 0) b.gl = 0; }
    if (auth && c > 2.5) w.ev.push(pa >= pb ? { k: 'h', a: A, b: B, s: Math.round(kb), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : { k: 'h', a: B, b: A, s: Math.round(ka), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  }
  function suStep(w, dt, auth) { // 往前算一小步。auth = 房主：道具、谁掉下去、发生的事只有他说了算
    const R = suR(w), live = suLive(w), ice = w.tw === 'ice';
    for (const id of live) {
      const c = w.cars[id], p = w.inp[id], l = Math.hypot(p.x, p.y), ux = l > 1 ? p.x / l : p.x, uy = l > 1 ? p.y / l : p.y, ok = c.st <= 0 && c.sl <= 0, k = c.sl > 0 ? 0 : c.st > 0 ? 0.25 : 1;
      const acc = (ice ? SU.ICEA : SU.ACC) * k * (c.ch > 0 ? 0.42 : 1) * (c.big > 0 ? 0.9 : 1); c.vx += ux * acc * dt; c.vy += uy * acc * dt;
      if (c.sl > 0) c.h += 11 * dt; else if (l > 0.15) c.h += clamp(suAd(Math.atan2(ux, uy), c.h), -10 * dt, 10 * dt);
      if (p.c && ok && c.cd <= 0) c.ch = Math.min(1, c.ch + dt / SU.CHG); else if (!p.c && !w.pd[id]) c.ch = Math.max(0, c.ch - dt * 4);
      if (w.pd[id] != null) { const q = w.pd[id]; delete w.pd[id]; if (ok && c.cd <= 0) { const dx = l > 0.15 ? ux / l * Math.min(1, l) || Math.sin(c.h) : Math.sin(c.h), dy = l > 0.15 ? uy / l * Math.min(1, l) || Math.cos(c.h) : Math.cos(c.h), m = Math.hypot(dx, dy) || 1, v = SU.D0 + (SU.D1 - SU.D0) * q; c.vx = c.vx * 0.35 + dx / m * v; c.vy = c.vy * 0.35 + dy / m * v; c.h = Math.atan2(dx, dy); c.da = 0.4; c.cd = SU.DCD; c.dn = (c.dn || 0) + 1; } c.ch = 0; }
      if (c.mg > 0) for (const o of live) { const b = w.cars[o], dx = c.x - b.x, dy = c.y - b.y, d = Math.hypot(dx, dy); if (o !== id && d < 7 && d > 1.9 && !(b.sh > 0)) { const f = 17 * (1 - d / 9) * dt; b.vx += dx / d * f; b.vy += dy / d * f; } }
      const dr = Math.exp(-(c.sl > 0 ? 0.6 : c.st > 0 ? 1.25 : c.da > 0 ? 1.1 : ice ? SU.ICE : SU.DRAG) * dt); c.vx *= dr; c.vy *= dr;
      if (w.tw === 'spin' && Math.hypot(c.x, c.y) < R) { const o = SU.OM * dt, x = c.x; c.x -= c.y * o; c.y += x * o; c.h -= o; }
      c.x += c.vx * dt; c.y += c.vy * dt; for (const t of ['da', 'cd', 'st', 'sl', 'big', 'gl', 'sh', 'mg']) if (c[t] > 0) c[t] = Math.max(0, c[t] - dt);
      if (c.bn > 0 && auth && (c.bt -= dt) <= 0) { c.bn--; c.bt = 0.45; w.ban.push({ n: w.nx++, x: c.x - Math.sin(c.h) * 1.6, y: c.y - Math.cos(c.h) * 1.6, by: id, t: 0 }); if (w.ban.length > 9) w.ban.shift(); }
      if (c.f0 && auth) { const d = Math.hypot(c.x - c.f0[0], c.y - c.f0[1]), s = w.stat[id]; if (d > s.fly) s.fly = d; if (w.el - c.f0[2] > 1.3) c.f0 = null; }
    }
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const a = w.cars[live[i]], b = w.cars[live[j]], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = SU.CR * ((a.big > 0 ? 1.42 : 1) + (b.big > 0 ? 1.42 : 1)); if (d >= m) continue; const nx = d > 0.01 ? dx / d : 1, ny = d > 0.01 ? dy / d : 0, ov = (m - d) / 2; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov; suHit(w, live[i], live[j], nx, ny, auth); }
    if (w.tw === 'spring') for (const id of live) { const c = w.cars[id], d = Math.hypot(c.x, c.y), m = SU.SPR + SU.CR * (c.big > 0 ? 1.42 : 1); if (d >= m) continue; const nx = d > 0.01 ? c.x / d : 1, ny = d > 0.01 ? c.y / d : 0, vn = c.vx * nx + c.vy * ny; c.x = nx * m; c.y = ny * m; if (vn < 0.5) { const v = Math.min(SU.SPV, 6 + Math.max(0, -vn) * 0.9); c.vx += nx * (v - vn); c.vy += ny * (v - vn); c.st = 0.22; c.ch = 0; if (auth) w.ev.push({ k: 's', a: id, x: nx * SU.SPR, y: ny * SU.SPR }); } }
    for (const b of w.balls) { b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt; for (const id of live) { const c = w.cars[id], dx = c.x - b.x, dy = c.y - b.y, d = Math.hypot(dx, dy); if (b.t < 0.25 || b.hit || d > SU.CR + 0.75) continue; b.hit = 1; if (c.sh > 0) c.sh = 0; else { const m = c.big > 0 ? 1.9 : 1; c.vx += b.vx * 0.62 / m; c.vy += b.vy * 0.62 / m; c.st = Math.max(c.st, 0.25); c.ch = 0; c.hb = b.by; c.ht = w.el; } const s = Math.hypot(b.vx, b.vy); b.vx = -dx / (d || 1) * s * 0.6; b.vy = -dy / (d || 1) * s * 0.6; if (auth) w.ev.push({ k: 'l', a: b.by, b: id, x: b.x, y: b.y }); } }
    w.balls = w.balls.filter(b => b.t < 3.6 && Math.hypot(b.x, b.y) < w.R0 + 5); for (const b of w.ban) b.t += dt;
    if (!auth) return;
    for (const b of w.ban.slice()) for (const id of live) { const c = w.cars[id]; if (c.sl > 0 || (b.by === id && b.t < 1.2) || Math.hypot(c.x - b.x, c.y - b.y) > SU.CR + 0.3) continue; w.ban.splice(w.ban.indexOf(b), 1); if (c.sh > 0) c.sh = 0; else { c.sl = 0.85; c.ch = 0; if (b.by !== id) { c.hb = b.by; c.ht = w.el; } } w.ev.push({ k: 'b', a: id, x: b.x, y: b.y }); break; }
    w.ban = w.ban.filter(b => Math.hypot(b.x, b.y) < R); w.items = w.items.filter(q => Math.hypot(q.x, q.y) < R - 0.3);
    if (w.el >= w.it) { w.it = w.el + 2.6 + Math.random() * 1.6; if (w.items.length < 2 + Math.floor(live.length / 4) && w.el < 46) { const a = Math.random() * 6.283, d = (w.tw === 'spring' ? 2.6 : 0.6) + Math.sqrt(Math.random()) * Math.max(0.5, R * 0.78 - 2.6); w.items.push({ n: w.nx++, k: Math.floor(Math.random() * 6), x: Math.cos(a) * d, y: Math.sin(a) * d }); } }
    for (const q of w.items.slice()) for (const id of live) { const c = w.cars[id]; if (Math.hypot(c.x - q.x, c.y - q.y) > SU.CR + 0.75) continue; w.items.splice(w.items.indexOf(q), 1); suGive(w, id, q.k); w.ev.push({ k: 'i', a: id, i: q.k, x: q.x, y: q.y }); break; }
    const fall = live.filter(id => Math.hypot(w.cars[id].x, w.cars[id].y) > R + 0.3).sort((a, b) => Math.hypot(w.cars[b].x, w.cars[b].y) - Math.hypot(w.cars[a].x, w.cars[a].y));
    for (const id of fall) { const c = w.cars[id], by = c.hb && w.el - c.ht < SU.LAST && c.hb !== id ? c.hb : null; if (suLive(w).length < 2) break; /* 赢的人不会再掉 */ suFall(w, id); w.ev.push({ k: 'o', a: id, b: by, x: c.x, y: c.y }); }
  }
  function suFall(w, id) { const c = w.cars[id]; if (c.out) return; c.out = true; c.a = Math.atan2(c.y, c.x); c.z = 0; c.zv = 1.5; c.fl = 0; c.tc = 1.6; c.ch = c.big = c.gl = c.sh = c.mg = c.bn = 0; if (!w.out.includes(id)) w.out.push(id); }
  function suGhost(w, dt, auth) { // 掉下去的人：坐泳圈绕着台走，丢海滩球
    for (const id of w.out) { const c = w.cars[id], p = w.inp[id]; c.tc = Math.max(0, c.tc - dt); if (Math.hypot(p.x, p.y) > 0.25) c.a += clamp(suAd(Math.atan2(p.y, p.x), c.a), -1.7 * dt, 1.7 * dt);
      if (w.pd[id] == null) continue; delete w.pd[id]; if (c.tc > 0 || !auth || w.endAt || w.balls.length > 7) continue; const r = w.R0 + 2.2, x = Math.cos(c.a) * r, y = Math.sin(c.a) * r, t = suLive(w).map(o => w.cars[o]).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0], T = t ? Math.hypot(t.x - x, t.y - y) / SU.BV : 0, tx = t ? t.x + t.vx * T * 0.6 : 0, ty = t ? t.y + t.vy * T * 0.6 : 0, d = Math.hypot(tx - x, ty - y) || 1;
      c.tc = isBot(id) ? 5 + Math.random() * 3 : 2.4; w.balls.push({ n: w.nx++, x, y, vx: (tx - x) / d * SU.BV, vy: (ty - y) / d * SU.BV, by: id, t: 0 }); w.ev.push({ k: 't', a: id, x, y }); }
  }
  function suBot(w, id, dt) { // 电脑开车：站里面、把人往外面撞；快到边就先回来
    const c = w.cars[id], p = w.inp[id], b = w.bot[id] || (w.bot[id] = { k: 0.35 + Math.random() * 0.5, t: 0, c: 0, g: 0 }), n = Math.random; b.t -= dt;
    if (c.out) { p.c = 0; if (b.t <= 0) { b.t = 0.8 + n(); const a = c.a + (n() - 0.5) * 2; p.x = Math.cos(a) * 0.8; p.y = Math.sin(a) * 0.8; if (c.tc <= 0 && n() < 0.5) w.pd[id] = 0; } return; }
    const go = (x, y, k = 1) => { const l = Math.hypot(x, y) || 1; p.x = x / l * k; p.y = y / l * k; }, R = suWarn(w.el) ? w.R0 * SU.F[suStage(w.el) + 1] : suR(w), r = Math.hypot(c.x, c.y), sm = w.tw === 'ice' ? 0.75 : 0.42, q = Math.hypot(c.x + c.vx * sm, c.y + c.vy * sm);
    if (q > R - 1.5 && r > 1) { go(-c.x - c.vx * 0.3, -c.y - c.vy * 0.3); if (p.c) { p.c = 0; } b.c = 0; b.t = 0.08; return; }
    const o = suLive(w).filter(x => x !== id).map(x => w.cars[x]).sort((x, y) => Math.hypot(x.x - c.x, x.y - c.y) - Math.hypot(x.x, x.y) * 0.45 - Math.hypot(y.x - c.x, y.y - c.y) + Math.hypot(y.x, y.y) * 0.45)[0]; if (!o) { p.c = 0; go(-c.x, -c.y, r > 1.5 ? 0.6 : 0); return; }
    const dx = o.x + o.vx * 0.22 - c.x, dy = o.y + o.vy * 0.22 - c.y, d = Math.hypot(dx, dy) || 1, ro = Math.hypot(o.x, o.y);
    if (b.c > 0) { b.c -= dt; const a = Math.atan2(dx, dy) + b.g; go(Math.sin(a), Math.cos(a)); if (b.c <= 0 || d < 2.5) { b.c = 0; p.c = 0; if (c.ch > 0.05) w.pd[id] = c.ch; b.t = 0.35; } return; }
    if (b.t > 0) return; b.t = 0.1 + n() * 0.2 * (1.3 - b.k); p.c = 0;
    const it = w.items.filter(i => Math.hypot(i.x - c.x, i.y - c.y) < 5.5)[0]; if (it && n() < 0.75) return go(it.x - c.x, it.y - c.y);
    if (c.cd <= 0 && d < 6.5 && r < ro + 1.2 && Math.abs(suAd(Math.atan2(dx, dy), c.h)) < 0.7 && n() < 0.25 + b.k * 0.5) { b.c = 0.12 + n() * 0.6 * b.k + (d > 4 ? 0.15 : 0); b.g = (n() - 0.5) * (1 - b.k) * 0.9; p.c = 1; return; }
    if (r > ro + 0.6 && ro > 1.2) { const k = Math.max(0, ro - 2.8) / ro, s = n() < 0.5 ? 1 : -1; go(o.x * k - c.x - dy / d * s, o.y * k - c.y + dx / d * s); } else go(dx, dy, 0.9);
  }
  function suEndRound(g, order, stat) { // 一局打完：记谁赢；有人两胜、或三局打完就结束。回 true = 整场结束
    const n = g.ids.length; g.hist = [...(g.hist || []), order]; g.win = { ...(g.win || {}) }; g.pts = { ...(g.pts || {}) }; g.st = { ...(g.st || {}) }; g.win[order[0]] = (g.win[order[0]] || 0) + 1; order.forEach((id, i) => (g.pts[id] = (g.pts[id] || 0) + n - i));
    for (const id of g.ids) { const a = g.st[id] || {}, b = stat[id] || {}, o = {}; for (const k of ['ko', 'hit', 'self', 'slip', 'item', 'ball']) o[k] = (a[k] || 0) + (b[k] || 0); o.fly = Math.round(Math.max(a.fly || 0, b.fly || 0) * 10) / 10; g.st[id] = o; }
    if (g.win[order[0]] < SU.WIN && g.round < SU.RDS) { g.round++; return false; }
    const W = id => g.win[id] || 0, K = id => g.st[id].ko; g.rank = g.ids.slice().sort((a, b) => W(b) - W(a) || K(b) - K(a) || g.pts[b] - g.pts[a] || order.indexOf(a) - order.indexOf(b)); g.ph = 'over'; return true;
  }
  function suTitles(g) { // 好笑的称号：一个人最多一个
    const s = g.st || {}, used = new Set(), out = [], add = (e, n, k, min, f) => { const id = g.ids.filter(i => !used.has(i) && (s[i] || {})[k] >= min).sort((a, b) => s[b][k] - s[a][k])[0]; if (id) { used.add(id); out.push({ id, e, n, v: f(s[id][k]) }); } };
    add('💥', '撞飞王', 'ko', 1, v => `撞下 ${v} 台`); add('🕊️', '人体飞镖', 'fly', 5, v => `一次飞 ${v} 米`); add('🤦', '自己开下去', 'self', 1, v => `${v} 次`); add('🏖️', '场边狙击手', 'ball', 2, v => `球打中 ${v} 次`); add('🍌', '香蕉的朋友', 'slip', 1, v => `滑倒 ${v} 次`); add('🎁', '什么都捡', 'item', 3, v => `捡了 ${v} 个`); return out.slice(0, 4);
  }
  // ── 规则完 ──

  // ── 状态 ──
  let su = null; const SU_LEAD = 4.2; // 第二局开始前先看 4.2 秒比分
  const suG = () => S && S.phase === 'play' && S.game === 'sumo' && S.g && S.g.v === 3 ? S.g : null;
  const suCk = g => 'sumo:' + g.seed + (g.round > 1 ? ':' + g.round : '');
  POS_T.add('bmi'); POS_T.add('bms');
  function suStop() { if (!su) return; gfxMkOff(su); su3Off(); cancelAnimationFrame(su.raf); window.removeEventListener('keydown', su.kd); window.removeEventListener('keyup', su.ku); window.removeEventListener('pointermove', su.pm); window.removeEventListener('pointerup', su.pu); window.removeEventListener('pointercancel', su.pu); window.removeEventListener('blur', su.bl); su = null; }
  function suSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (su && su.key === key) { if (su.w.rd !== g.round) suRound(g); return su; } suStop();
    su = { key, canvas: document.createElement('canvas'), w: null, get cars() { return this.w.cars; }, get out() { return this.w.out; }, off: 0, my: { x: 0, y: 0, c: 0, n: Date.now() % 1e6 * 10, p: 0 }, keys: {}, joy: null, sent: 0, sentK: '', snap: 0, last: performance.now(), heard: {}, feed: [], ph: {}, hs: 0, shake: 0, hudT: 0, cam: null, r3: null, no3d: 0, acc: 0, pops: [], puff: [] };
    su.canvas.className = 'bmp2d'; suRound(g);
    const old = rel.get('sumo:' + key); if (old && old.r === g.round) { suUnpack(su.w, old.s, 1); Object.assign(su.w.stat, old.st || {}); su.off = old.of || 0; } // 重开网页：掉下去的不会回来
    const km = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }, K = e => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
    su.kd = e => { const k = K(e); if (km[k]) { su.keys[k] = km[k]; e.preventDefault(); } if (k === ' ') { e.preventDefault(); if (!e.repeat) suPress(); } };
    su.ku = e => { const k = K(e); delete su.keys[k]; if (k === ' ') suRelease(); };
    su.pm = e => { const j = su.joyP; if (!j || j.id !== e.pointerId) return; const R = j.R, dx = e.clientX - j.x, dy = e.clientY - j.y, d = Math.hypot(dx, dy); if (d > R * 1.5) { j.x += dx * (1 - R * 1.5 / d); j.y += dy * (1 - R * 1.5 / d); } /* 手指走远了，底盘跟过去 */ const m = clamp((d - 5) / (R - 5), 0, 1); su.joy = m > 0.04 ? { x: dx / d * m, y: dy / d * m } : null; suKnob(); };
    su.pu = e => { if (su.joyP && su.joyP.id === e.pointerId) { su.joyP = null; su.joy = null; suKnob(); } if (su.dp === e.pointerId) { su.dp = null; if (e.type === 'pointercancel') suCancel(); else suRelease(); } };
    su.bl = () => { su.keys = {}; su.joyP = su.joy = su.dp = null; suCancel(); suKnob(); };
    window.addEventListener('keydown', su.kd); window.addEventListener('keyup', su.ku); window.addEventListener('pointermove', su.pm, { passive: true }); window.addEventListener('pointerup', su.pu); window.addEventListener('pointercancel', su.pu); window.addEventListener('blur', su.bl);
    const loop = () => { if (!su || su.key !== key) return; suFrame(); if (su) su.raf = requestAnimationFrame(loop); }; su.raf = requestAnimationFrame(loop);
    if (!window.__bmpNo3d) cmLoad3().then(ok => { if (!su || su.key !== key) return; if (ok && window.THREE) su.mk3 = su3InitG(); else su.no3d = 1; }); else su.no3d = 1; // 3D 慢慢载，载好之前先画 2D
    return su;
  }
  function suRound(g) { const o = su.w; su.w = suNew(g.ids, g.seed, g.round); su.saved = 0; su.endT = 0; su.heard = {}; su.ph = {}; su.bak = null; su.slow = 0; if (o) su.off = 0; if (su.r3) su3Round(); }
  const suMe = () => su.w.cars[me.id];
  const suEl = g => fx.tk(suCk(g)) / 1000 - SU.CD - (g.round > 1 ? SU_LEAD : 0) + su.off;

  // ── 我的手 ──
  function suPress() { const c = suMe(); if (!c) return; su.my.c = 1; su.my.full = 0; if (!c.out) sfx.tap(); }
  function suCancel() { if (su) su.my.c = 0; }
  function suRelease() { const G = suG(), c = suMe(), m = su.my; if (!G || !c || !m.c) return; m.c = 0; if (su.w.el < 0 || G.ph !== 'play' || su.w.endAt) return;
    if (c.out) { if (c.tc > 0) return; m.p = 0; } else { if (c.cd > 0 || c.st > 0 || c.sl > 0) return; m.p = Math.round(c.ch * 100) / 100; }
    m.n++; su.w.pd[me.id] = m.p; if (!c.out) { m.p > 0.5 ? sfx.gThrow(1) : sfx.whoosh(); fx.vib(m.p > 0.5 ? 40 : 20); if (m.p > 0.5) su.shake = Math.max(su.shake, 0.25); } suSend(performance.now(), 1); }
  function suSend(now, must) { // 我的摇杆：有变就送，没变 0.5 秒送一次（房主靠这个知道我还在）
    const m = su.my, k = `${Math.round(m.x * 12)}:${Math.round(m.y * 12)}:${m.c}`; if (!must && k === su.sentK && now - su.sent < 500) return; su.sentK = k; su.sent = now;
    if (role !== 'host') bcast({ t: 'bmi', id: me.id, r: su.w.rd, x: Math.round(m.x * 100) / 100, y: Math.round(m.y * 100) / 100, c: m.c, n: m.n, p: m.p });
  }

  // ── 房主的位置：打包 / 拆开 ──
  const suCT = ['st', 'sl', 'da', 'cd', 'big', 'gl', 'sh', 'mg'];
  function suPack(w) { const q = v => Math.round(v * 100); return { T: q(w.el), o: w.out.map(id => w.ids.indexOf(id)), c: w.ids.map(id => { const c = w.cars[id], p = w.inp[id]; if (c.out) return [q(c.a), q(c.tc)]; const a = [q(c.x), q(c.y), q(c.vx), q(c.vy), q(c.h), q(p.x), q(p.y), p.c ? 1 : 0, q(c.ch), ...suCT.map(k => Math.round(c[k] * 20))]; while (a.length > 9 && !a[a.length - 1]) a.pop(); return a; }), i: w.items.map(i => [i.n, i.k, q(i.x), q(i.y)]), b: w.ban.map(b => [b.n, q(b.x), q(b.y), w.ids.indexOf(b.by), q(Math.min(9, b.t))]), l: w.balls.map(b => [b.n, q(b.x), q(b.y), q(b.vx), q(b.vy), w.ids.indexOf(b.by), q(b.t), b.hit ? 1 : 0]) }; }
  function suUnpack(w, s, all) { // all = 重开网页：整份照抄；不然是房主送来的，慢慢靠过去
    const u = v => v / 100, age = all ? 0 : clamp(w.el - u(s.T), 0, 0.35);
    for (const i of s.o || []) { const id = w.ids[i]; if (id && !w.cars[id].out) suFall(w, id); } if (all) w.out = (s.o || []).map(i => w.ids[i]).filter(Boolean);
    w.ids.forEach((id, i) => { const c = w.cars[id], a = s.c && s.c[i]; if (!a) return; if (c.out) { if (all) c.fl = 9; const A = u(a[0]); if (a.length > 2) return; if (id !== me.id || all) c.a = all ? A : c.a + suAd(A, c.a) * 0.4; else if (Math.abs(suAd(A, c.a)) > 0.7) c.a += suAd(A, c.a) * 0.3; c.tc = Math.max(0, u(a[1]) - age); return; } if (a.length < 9) return;
      const mine = id === me.id && !all, p = w.inp[id], vx = u(a[2]), vy = u(a[3]), st = (a[9] || 0) / 20, dk = Math.exp(-(st > 0 ? 1.25 : 1.6) * age), nx = u(a[0]) + vx * age * (1 + dk) / 2, ny = u(a[1]) + vy * age * (1 + dk) / 2, dx = nx - c.x, dy = ny - c.y, far = Math.hypot(dx, dy);
      const k = all ? 1 : !mine ? 1 : st > 0.02 || far > 2.6 ? 0.85 : far > 0.9 ? 0.3 : 0.12; c.x += dx * k; c.y += dy * k; c.vx += (vx * dk - c.vx) * k; c.vy += (vy * dk - c.vy) * k; if (!all) { c.ex -= dx * k; c.ey -= dy * k; } // 画面上先留在原地，再慢慢靠过去：不会瞬移
      if (!mine) { c.h = u(a[4]); p.x = u(a[5]); p.y = u(a[6]); p.c = a[7]; c.ch = u(a[8]); } suCT.forEach((t, j) => { const v = Math.max(0, (a[9 + j] || 0) / 20 - age); if (mine && (t === 'cd' || t === 'da') && Math.abs(v - c[t]) < 0.5) return; c[t] = v; }); });
    w.items = (s.i || []).map(a => ({ n: a[0], k: a[1], x: u(a[2]), y: u(a[3]) })); w.ban = (s.b || []).map(a => ({ n: a[0], x: u(a[1]), y: u(a[2]), by: w.ids[a[3]], t: u(a[4]) })); w.balls = (s.l || []).map(a => ({ n: a[0], x: u(a[1]) + u(a[3]) * age, y: u(a[2]) + u(a[4]) * age, vx: u(a[3]), vy: u(a[4]), by: w.ids[a[5]], t: u(a[6]) + age, hit: a[7] })); w.nx = Math.max(w.nx, ...[...w.items, ...w.ban, ...w.balls].map(q => q.n + 1)); if (w.it < w.el + 1) w.it = w.el + 1.5;
  }
  const suKeep = () => ({ r: su.w.rd, s: suPack(su.w), st: su.w.stat, of: su.off });

  // ── 发生的事（每台手机都会收到同一份，数字自己加；换房主也不会不见）──
  function suEv(e) {
    const w = su.w, A = w.cars[e.a], B = w.cars[e.b], s = w.stat, mine = e.a === me.id || e.b === me.id, v = mine ? 1 : 0.4, now = performance.now(); if (!A && !B) return;
    if (e.k === 'h') { if (s[e.a]) s[e.a].hit++; const k = (e.a < e.b ? e.a + e.b : e.b + e.a); if (su.ph[k] && now - su.ph[k] < 450) { su.ph[k] = 0; return; } suHitFx(e.a, e.b, e.s, e.x, e.y); }
    else if (e.k === 'x') { sfx.cush(v); sfx.pop(); suFx('shield', e.x, e.y); if (B && e.b === me.id) fx.vib(40); if (role !== 'host' && A) A.sh = 0; }
    else if (e.k === 's') { sfx.rope(); suFx('spring', e.x, e.y); su.pole = now; if (e.a === me.id) { fx.vib(30); su.shake = Math.max(su.shake, 0.35); } }
    else if (e.k === 'i') { if (s[e.a]) s[e.a].item++; if (role !== 'host') suGive(w, e.a, e.i); w.items = w.items.filter(q => Math.hypot(q.x - e.x, q.y - e.y) > 0.4); suFx('item', e.x, e.y, e.i); if (e.a === me.id) { sfx.ok(); fx.vib(25); su.got = { i: e.i, t: now }; } else sfx.pop(); if (e.i === 5) { sfx.boom(); su.shake = Math.max(su.shake, 0.5); suFx('horn', A.x, A.y); } }
    else if (e.k === 'b') { if (s[e.a]) s[e.a].slip++; w.ban = w.ban.filter(q => Math.hypot(q.x - e.x, q.y - e.y) > 0.4); if (role !== 'host' && A) A.sl = 0.85; suFx('slip', e.x, e.y); sfx.whoosh(); if (e.a === me.id) { sfx.lose(); fx.vib([40, 40, 40]); } }
    else if (e.k === 't') { A.tc = Math.max(A.tc, 2.2); if (mine) sfx.gThrow(1); }
    else if (e.k === 'l') { if (s[e.a]) s[e.a].ball++; sfx.cush(v); suFx('ball', e.x, e.y); if (e.b === me.id) { fx.vib(60); su.shake = Math.max(su.shake, 0.4); } }
    else if (e.k === 'o') {
      if (role !== 'host' && !A.out) { A.x = e.x; A.y = e.y; } suFall(w, e.a); if (e.b && s[e.b]) s[e.b].ko++; else s[e.a].self++; A.fl = 0; const left = suLive(w).length;
      su.feed.push({ a: e.b, b: e.a, t: now }); if (su.feed.length > 4) su.feed.shift(); su.hudT = 0; suFx('ko', e.x, e.y, e.a); sfx.boom(); if (e.a === me.id) { sfx.die(); fx.vib(250); su.shake = 1; su.note = { t: now, s: left > 1 ? '掉下去了！还可以丢球整人' : '掉下去了！' }; } else if (e.b === me.id) { sfx.win(); fx.vib([30, 40, 60]); su.note = { t: now, s: '撞下 ' + pname(e.a) + '！', g: 1 }; su.shake = Math.max(su.shake, 0.6); }
      if (typeof fbLog === 'function' && (e.a === me.id || e.b === me.id)) fbLog(e.a === me.id ? `我掉下去（${e.b ? '被 ' + pname(e.b) + ' 撞' : '自己'}）${w.el.toFixed(0)} 秒` : `我撞下 ${pname(e.a)}`);
      if (left < 2) su.slow = 0.9;
      if (role === 'host') rel.put('sumo:' + su.key, suKeep, 1);
    }
  }
  function suHitFx(a, b, s, x, y) { // 撞到：越大力越响、火花越多、停一下
    const mine = a === me.id || b === me.id, big = s >= 9, v = clamp(s / 16, 0.2, 1) * (mine ? 1 : 0.4); if (s < 4) sfx.cush(v); else sfx.gPunch(v, big ? 1 : 0); suFx(big ? 'big' : 'hit', x, y, s); const B = su.w.cars[b]; if (B) B.sq = Math.min(1, s / 14);
    if (big && B) B.fc = performance.now(); if (mine) { su.shake = Math.max(su.shake, clamp(s / 22, 0.1, 0.8)); if (s > 5) fx.vib(clamp(s * 4, 20, 90) | 0); if (s > 8) su.hs = 0.07; }
  }

  // ── 每一格 ──
  function suFrame() {
    const G = suG(); if (!G || !su) return; if (su.w.rd !== G.round) suRound(G);
    const now = performance.now(), raw = (now - su.last) / 1000, dt = Math.min(0.1, raw); su.last = now; const w = su.w, host = role === 'host', inG = G.ids.includes(me.id), el = (w.el = suEl(G)), run = G.ph === 'play' && el >= 0;
    if (G.ph === 'play' && el < 0 && el > -3) { const n = Math.ceil(-el); if (fx.once(suCk(G) + 'c' + n)) sfx.tick(); } if (run && el < 1 && fx.once(suCk(G) + 'go')) { sfx.go(); fx.vib(30); }
    const wn = run && !w.endAt && suWarn(el); if (wn && fx.once(suCk(G) + 'w' + suStage(el))) sfx.tick(); if (run && suStage(el) !== su.sg) { if (su.sg != null && suStage(el) > su.sg) { sfx.boom(); su.shake = Math.max(su.shake, 0.4); } su.sg = suStage(el); }
    if (inG) { const m = su.my; let x = 0, y = 0; for (const v of Object.values(su.keys)) { x += v[0]; y += v[1]; } if (su.joy) { x = su.joy.x; y = su.joy.y; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } m.x = x; m.y = y; Object.assign(w.inp[me.id], { x, y, c: m.c }); if (G.ph === 'play') suSend(now); const c = suMe(); if (m.c && c.ch >= 1 && !m.full) { m.full = 1; sfx.ok(); fx.vib(15); } }
    if (host) for (const id of w.ids) if (id !== me.id && (isBot(id) || w.auto && w.auto[id])) { /* 电脑，或是断线的人先帮他开 */ if (run && !su.botsOff) suBot(w, id, dt); }
    if (host && now - (su.awT || 0) > 500) { su.awT = now; w.auto = w.auto || {}; for (const id of w.ids) if (!isBot(id) && id !== me.id) { if (!su.heard[id]) su.heard[id] = now; const a = !isOn(id) || now - su.heard[id] > SU.AWAY; if (a !== !!w.auto[id]) { w.auto[id] = a; w.inp[id].c = 0; w.inp[id].x = w.inp[id].y = 0; } } }
    if (run) {
      let sd = dt; if (su.slow > 0) { su.slow -= dt; sd *= 0.35; } su.acc = Math.min(0.12, su.acc + sd); const pre = {}; if (su.hs > 0) for (const id of w.ids) pre[id] = [w.cars[id].x + w.cars[id].ex, w.cars[id].y + w.cars[id].ey];
      while (su.acc >= 1 / 60) { su.acc -= 1 / 60; const c = suMe(), v0 = c && !c.out && !host ? w.ids.filter(o => o !== me.id && !w.cars[o].out).map(o => [o, w.cars[o].vx, w.cars[o].vy]) : null, m0 = v0 && [c.vx, c.vy]; suStep(w, 1 / 60, host); suGhost(w, 1 / 60, host);
        if (v0) for (const [o, vx, vy] of v0) { const q = w.cars[o], j = Math.hypot(q.vx - vx, q.vy - vy), i = Math.hypot(c.vx - m0[0], c.vy - m0[1]); if (Math.max(i, j) > 2.6 && Math.hypot(q.x - c.x, q.y - c.y) < 3) { const k = me.id < o ? me.id + o : o + me.id; if (now - (su.ph[k] || 0) > 450) { su.ph[k] = now; j >= i ? suHitFx(me.id, o, j, (q.x + c.x) / 2, (q.y + c.y) / 2) : suHitFx(o, me.id, i, (q.x + c.x) / 2, (q.y + c.y) / 2); } } } } // 我撞到人：自己的手机马上有反应，不等房主
      for (const id in pre) { const c = w.cars[id]; c.ex = pre[id][0] - c.x; c.ey = pre[id][1] - c.y; } su.hs = Math.max(0, su.hs - dt);
      if (host && w.ev.length) { const L = w.ev.splice(0).filter(e => e.k !== 'h' || e.s >= 3).map(e => ({ ...e, x: Math.round(e.x * 100) / 100, y: Math.round(e.y * 100) / 100 })); L.forEach(suEv); if (L.length) bcast({ t: 'bme', r: w.rd, e: L }); }
      rel.put('sumo:' + su.key, suKeep);
    }
    if (host && G.ph === 'play' && now - su.snap > (run ? SU.SNAP : 400)) { su.snap = now; bcast({ t: 'bms', r: w.rd, ...suPack(w) }); }
    if (host && run) suHost(G, now);
    for (const id of w.ids) { const c = w.cars[id]; if (su.hs <= 0) { const d = Math.hypot(c.ex, c.ey), k = Math.min(d, Math.max(d * (1 - Math.exp(-9 * dt)), dt * 0.4), dt * 16); if (d > 0.001) { c.ex -= c.ex / d * k; c.ey -= c.ey / d * k; } } c.rx = c.x + c.ex; c.ry = c.y + c.ey; c.sq = Math.max(0, (c.sq || 0) - dt * 3.5); c.sc = (c.sc || 1) + ((c.big > 0 ? 1.42 : 1) - (c.sc || 1)) * Math.min(1, dt * 9); if (c.out) { c.fl = (c.fl || 0) + dt; if (c.fl < 1.1) { const r = Math.hypot(c.x, c.y), mx = w.R0 + 3.2; if (r < mx) { c.x += c.vx * dt * 0.7; c.y += c.vy * dt * 0.7; } const n = Math.hypot(c.x, c.y) || 1, o = Math.max(n, Math.min(suR(w) + 0.6 + c.fl * 3, mx)); c.x *= o / n; c.y *= o / n; } } }
    su.shake = Math.max(0, su.shake - dt * 2.2); suDraw(G, dt, raw); if (su && now - su.hudT > 90) { su.hudT = now; suHud(G); }
  }
  function suHost(G, now) { // 剩一台（或全部掉了）：等 2 秒让大家看清楚，再存
    const w = su.w, L = suLive(w); if (!w.endAt && L.length < 2) w.endAt = now; if (!w.endAt || su.saved || now - w.endAt < SU.END) return; su.saved = 1; const out = [...new Set(w.out)].filter(id => !L.includes(id)), order = [...L, ...out.reverse()], rd = w.rd, seed = G.seed, stat = w.stat, k = su.key; for (const id of G.ids) if (!order.includes(id)) order.push(id);
    saveSure(st => { const g = st.g; if (!g || st.game !== 'sumo' || g.ph !== 'play' || g.seed !== seed || g.round !== rd) return false; if (suEndRound(g, order, stat)) award(st, g.rank); }).then(() => { if (su && su.key === k && su.w === w && suG() && suG().round === rd && suG().ph === 'play') su.saved = 0; });
  }

  // ── 画面：共用 ──
  const SU_PY = 2.1, SU_CREAM = '#fff1dc'; // 台面离地多高
  const suCol = id => { const m = /^#(..)(..)(..)/.exec(pcolor(id)) || [0, 'e4', '48', '3c'], [a, b, c] = [1, 2, 3].map(i => parseInt(m[i], 16) / 255), x = Math.max(a, b, c), n = Math.min(a, b, c), k = x - n || 1e-3, h = ((x === a ? (b - c) / k + 6 : x === b ? (c - a) / k + 2 : (a - b) / k + 4) % 6) * 60, f = q => { const t = (q + h / 30) % 12, l = 0.52, s_ = k < 0.12 ? 0.25 : 0.9; return Math.round(255 * (l - s_ * Math.min(l, 1 - l) * Math.max(-1, Math.min(t - 3, 9 - t, 1)))); }; return f(0) * 65536 + f(8) * 256 + f(4); }; // 车漆：他的颜色，鲜一点
  const suRv = w => Math.max(suR(w), w.R0 * SU.F[5]); // 看得到的台：最后一圈不会掉（时间到 = 离中间最近的赢）
  const SU_FLOOR = { spring: ['#fff3d6', '#ffc062'], spin: ['#fff2fb', '#b996ff'], ice: ['#f0fbff', '#7fcdf7'] };
  function suFx(k, x, y, v) { // 火花、烟、水花：3D 用 wkFx，2D 用几个圈
    su.puff.push({ k, x, y, t: 0 }); if (su.puff.length > 16) su.puff.shift(); const r = su.r3; if (!r || gfxWait(r)) return; const F = r.fx, Y = SU_PY;
    if (k === 'hit') { F.hit(x, Y + 0.75, y, { c: 0xffd84a }); F.spark(x, Y + 0.7, y, { n: 6 }); }
    if (k === 'big') { F.hit(x, Y + 0.9, y, { c: 0xff7a4a }); F.hit(x, Y + 0.9, y, { c: 0xffe27a }); F.spark(x, Y + 0.8, y, { n: 18, c: 0xffd24a }); F.ring(x, Y, y, { r: 2.4, t: 0.4, c: 0xfff2b0 }); F.smoke(x, Y + 0.2, y, { n: 8, s: 0.8 }); if (v >= 13) F.text('砰！', { x, y: Y + 1.6, z: y }, { c: '#ffd94a', s: 2.6 }); }
    if (k === 'shield') { F.splash(x, Y + 0.6, y, { s: 1.5, c: 0xbfeaff }); F.ring(x, Y, y, { r: 2, c: 0x9fe0ff }); }
    if (k === 'spring') { F.ring(x, Y + 0.1, y, { r: 1.9, c: 0xffe27a }); F.spark(x, Y + 0.8, y, { n: 10 }); }
    if (k === 'item') { F.spark(x, Y + 0.9, y, { n: 14, c: 0xfff2a0 }); F.ring(x, Y, y, { r: 1.6, c: 0xffffff }); }
    if (k === 'horn') { for (let i = 0; i < 3; i++) F.ring(x, Y + 0.1 + i * 0.05, y, { r: 6.5 - i * 1.4, t: 0.5 + i * 0.12, c: 0xffd24a }); }
    if (k === 'slip') F.dust(x, Y, y, { n: 10 });
    if (k === 'ball') { F.hit(x, Y + 0.9, y, { c: 0xff9ac0 }); F.smoke(x, Y + 0.4, y, { n: 5, s: 0.7 }); }
    if (k === 'ko') { F.smoke(x, Y, y, { n: 10, s: 1 }); F.confetti(x, Y + 0.4, y, { n: 22 }); }
    if (k === 'splash') { F.splash(x, 0.9, y, { s: 2.6, c: 0xffffff }); F.confetti(x, 0.9, y, { n: 16 }); su3Pop(x, y); }
  }
  function suDraw(G, dt, raw) {
    const cv = $('#sucv'), w = su.w; if (!cv) return; const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const el = su.canvas, dpr = Math.min(2, window.devicePixelRatio || 1), ctx = el.getContext('2d'); if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); }
    for (const id of w.ids) { const c = w.cars[id]; if (!c.out || c.fl > 1.4) continue; const n = Math.hypot(c.x, c.y) || 1, Rv = suRv(w); if (n < Rv + 0.7) { const k = Math.min(Rv + 0.7, n + 9 * dt) / n; c.x *= k; c.y *= k; } if (n > Rv + 0.1) { c.zv -= 19 * dt; c.z += c.zv * dt; } if (c.z < 0.75 - SU_PY && !c.sp) { c.sp = 1; if (c.fl < 1.5) { suFx('splash', c.x, c.y); sfx.cush(0.8); } } }
    for (const p of su.puff) p.t += dt; su.puff = su.puff.filter(p => p.t < 0.6);
    suCam(G, dt, W, H); gfxMkGo(su); if (su.r3) su3Draw(G, dt, raw, W, H); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (!su.r3 || gfxWait(su.r3)) su2Draw(ctx, G, W, H); suTags(ctx, G, W, H);
  }
  function suCam(G, dt, W, H) { // 看哪里、看多宽（2D、3D 一样）
    const w = su.w, me_ = suMe(), Rv = suRv(w), end = w.endAt || G.ph === 'over', win = end && suLive(w).map(id => w.cars[id])[0], C = su.cam || (su.cam = { x: 0, y: 0, hw: w.R0 + 5, k: 1 }); let x = 0, y = 0, hw = clamp(Rv + 1.6, 5, 7.5);
    if (win && w.endAt && performance.now() - w.endAt > 500 || win && G.ph === 'over') { x = win.rx; y = win.ry; hw = 3.6; } else if (me_ && !me_.out) { const k = hw < Rv + 1 ? 0.62 : 0.3; x = me_.rx * k; y = me_.ry * k; } else hw = Math.min(w.R0 + 3.3, Rv + 5.4);
    const land = W > H; if (land) hw = Math.min(hw, 8.2); const q = Math.min(1, dt * (end ? 2.6 : 3.4)); C.x += (x - C.x) * q; C.y += (y - C.y) * q; C.hw += (hw - C.hw) * q; const it = w.el < -0.5 && w.rd === 1 ? clamp((w.el + SU.CD) / (SU.CD - 0.6), 0, 1) : 1; C.k = 1 - it * it * (3 - 2 * it); C.end = (C.end || 0) + ((win && hw < 4 ? 1 : 0) - (C.end || 0)) * q;
  }
  const suSay = (ctx, s, x, y, c, f) => { ctx.font = f; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(28,16,60,.85)'; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); };
  function suTags(ctx, G, W, H) { // 车上面的名字、我的箭头、蓄力的方向、画面外的人
    const w = su.w, pj = su.pj; if (!pj || G.ph === 'over') return; const ft = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif', now = performance.now(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const mc = suMe(); if (mc && !mc.out && mc.ch > 0.04 && w.el > 0) { const p = w.inp[me.id], l = Math.hypot(p.x, p.y), a = l > 0.15 ? Math.atan2(p.x, p.y) : mc.h, s = Math.sin(a), c = Math.cos(a), L = 1.5 + mc.ch * 3.4, P = (f, r) => pj(mc.rx + s * f + c * r, mc.ry + c * f - s * r, 0.12), A = [P(1.25, -0.34), P(L, -0.34), P(L, -0.85), P(L + 1.1, 0), P(L, 0.85), P(L, 0.34), P(1.25, 0.34)]; ctx.beginPath(); A.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.globalAlpha = 0.85; ctx.fillStyle = mc.ch >= 1 ? (Math.floor(now / 80) % 2 ? '#ffef9a' : '#ff5a3c') : `hsl(${50 - mc.ch * 38},100%,58%)`; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke(); ctx.globalAlpha = 1; }
    for (const id of w.ids) { const c = w.cars[id], mine = id === me.id; if (c.out && c.fl < 1.4) continue; let x = c.rx, y = c.ry, z = 2.75 * (c.sc || 1); if (c.out) { x = Math.cos(c.a) * (w.R0 + 2.2); y = Math.sin(c.a) * (w.R0 + 2.2); z = 0.6; if (!mine) continue; } const q = pj(x, y, z);
      const bq = pj(x, y, 0.5); if (bq.x < 4 || bq.x > W - 4 || bq.y < 12 || bq.y > H - 4) { if (mine || c.out) continue; const ex = clamp(bq.x, 20, W - 20), ey = clamp(bq.y, 54, H - 24); ctx.beginPath(); ctx.arc(ex, ey, 13, 0, 7); ctx.fillStyle = pcolor(id); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); suSay(ctx, [...pname(id)].slice(-1)[0] || '', ex, ey + 1, '#fff', '900 13px ' + ft); continue; }
      if (mine) { const b = Math.sin(now / 160) * 3; ctx.beginPath(); ctx.moveTo(q.x - 9, q.y - 12 + b); ctx.lineTo(q.x + 9, q.y - 12 + b); ctx.lineTo(q.x, q.y + b); ctx.closePath(); ctx.fillStyle = '#ffe14a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(28,16,60,.85)'; ctx.stroke(); if (w.el < 1.5) suSay(ctx, '你', q.x, q.y - 22 + b, '#ffe14a', '900 15px ' + ft); } else suSay(ctx, [...pname(id)].slice(0, 6).join(''), q.x, q.y, '#fff', '800 11px ' + ft); }
  }

  // ── 2D（3D 载不到的手机）：从上面看 ──
  function su2Draw(ctx, G, W, H) {
    const w = su.w, C = su.cam, sc = Math.min(W / (2 * C.hw), H / (2 * C.hw * 1.05)), sx = su.shake > 0 ? (Math.random() - 0.5) * su.shake * 10 : 0, X = x => W / 2 + (x - C.x) * sc + sx, Y = y => H * 0.47 + (y - C.y) * sc, R0 = w.R0, el = w.el, now = performance.now(), F = SU_FLOOR[w.tw], disc = (x, y, r, c) => { ctx.beginPath(); ctx.arc(X(x), Y(y), Math.max(0, r * sc), 0, 7); ctx.fillStyle = c; ctx.fill(); }; su.pj = (x, y, z) => ({ x: X(x), y: Y(y) - z * sc * 0.55 });
    ctx.fillStyle = '#2c1f52'; ctx.fillRect(0, 0, W, H); disc(0, 0, R0 + 4.4, '#fff1dc'); disc(0, 0, R0 + 4, '#5b4a9a'); const BC = ['#ff6b6b', '#ffd23f', '#4ecdc4', '#5b8def', '#c77dff', '#ff9ac0'];
    for (let i = 0; i < 210; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 210) * (R0 + 3.6); disc(Math.cos(a) * r, Math.sin(a) * r, 0.42, BC[i % 6]); }
    const st = suStage(Math.max(0, el)), wn = suWarn(el), rot = w.tw === 'spin' && el > 0 ? SU.OM * el : 0; for (let i = Math.min(5, st); i < 6; i++) { const r = R0 * SU.F[i]; disc(0, 0.25, r, '#6a3f7a'); disc(0, 0, r, i === st && wn && Math.floor(wn * 5) % 2 ? '#ff6a4a' : '#ff5d5d'); ctx.beginPath(); for (let k = 0; k < 12; k++) for (const e of [0]) { void e; const a = rot + k / 12 * 6.2832; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.arc(X(0), Y(0), Math.max(0, r - 0.22) * sc, a, a + 0.5237); ctx.closePath(); ctx.fillStyle = i === st && wn && Math.floor(wn * 5) % 2 ? '#ffb27a' : F[(k + i) % 2]; ctx.fill(); } }
    if (w.tw === 'spring') { const k = 1 + Math.max(0, 1 - (now - (su.pole || 0)) / 250) * 0.3; disc(0, 0, SU.SPR * k, '#e4483c'); disc(0, 0, SU.SPR * 0.7 * k, '#ffcb47'); disc(0, 0, SU.SPR * 0.35 * k, '#e4483c'); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (const b of w.ban) { ctx.font = `${Math.round(sc * 0.9)}px sans-serif`; ctx.fillText('🍌', X(b.x), Y(b.y)); } for (const q of w.items) { const b = Math.sin(now / 250 + q.n) * 0.08; disc(q.x, q.y, 0.85 + b, 'rgba(255,255,255,.75)'); ctx.font = `${Math.round(sc * 1.05)}px sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(SU_IT[q.k].e, X(q.x), Y(q.y) + 1); }
    for (const id of w.ids) { const c = w.cars[id]; if (!c.out || c.fl < 1.4) continue; const x = Math.cos(c.a) * (R0 + 2.2), y = Math.sin(c.a) * (R0 + 2.2); disc(x, y, 0.95, '#fff'); disc(x, y, 0.8, pcolor(id)); disc(x, y, 0.45, '#5b4a9a'); chx2Q(ctx, id, X(x), Y(y) + sc * 0.3, sc * 1.5, { anim: 'swim', t: now / 1000 }); }
    for (const id of w.ids) { const c = w.cars[id]; if (c.out && c.fl >= 1.4) continue; const k = (c.sc || 1) * (c.out ? Math.max(0.3, 1 + c.z * 0.3) : 1), x = X(c.rx), y = Y(c.ry), r = SU.CR * sc * k; ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(40,20,70,.28)'; ctx.beginPath(); ctx.arc(0, r * 0.22, r * 1.02, 0, 7); ctx.fill(); ctx.rotate(-c.h); ctx.scale(1 + (c.sq || 0) * 0.14, 1 - (c.sq || 0) * 0.14);
      ctx.fillStyle = '#352a4d'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.fillStyle = pcolor(id); ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(-r * 0.2, r * 0.3, r * 0.4, 0, 7); ctx.fill(); ctx.fillStyle = '#fff6cf'; for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(e * r * 0.36, r * 0.68, r * 0.13, 0, 7); ctx.fill(); } ctx.restore();
      chx2Q(ctx, id, x, y + r * 0.62, r * 1.7, { anim: 'idle', view: 'top', t: now / 1000, yaw: c.h }); if (c.gl > 0) { ctx.font = `${Math.round(r * 0.9)}px sans-serif`; ctx.fillText('🥊', x + Math.sin(c.h) * r * 1.2, y + Math.cos(c.h) * r * 1.2); } if (c.sh > 0) { ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, 7); ctx.fillStyle = 'rgba(150,220,255,.3)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#dff6ff'; ctx.stroke(); } if (c.mg > 0) { ctx.beginPath(); ctx.arc(x, y, r * (1.4 + (now / 400 % 1) * 2), 0, 7); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,90,90,.6)'; ctx.stroke(); } }
    for (const b of w.balls) { disc(b.x, b.y, 0.72, '#fff'); disc(b.x, b.y, 0.5, '#ff6b6b'); disc(b.x, b.y, 0.22, '#ffd23f'); }
    for (const p of su.puff) { ctx.globalAlpha = 1 - p.t / 0.6; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), sc * (0.4 + p.t * (p.k === 'horn' ? 10 : p.k === 'big' ? 5 : 3)), 0, 7); ctx.lineWidth = 4; ctx.strokeStyle = p.k === 'shield' ? '#bfeaff' : '#ffe27a'; ctx.stroke(); ctx.globalAlpha = 1; }
  }

  // ── 3D：晚上的游乐场 ──
  function suModels() { // 车、道具、摩天轮：用 wk 的建模器拼，跟地图同一个画法
    if (WKP.bmp_car) return; const add = (k, s, f) => { WKP['bmp_' + k] = { s, solid: 1, ao: 0, f }; WK_PROPS['bmp_' + k] = { size: s, solid: true, rd: 0, foot: null, ns: 1 }; }, H = Math.PI / 2, ST = 0xc9cfe2, CR = 0xfff1dc, INK = 0x352a4d;
    add('car', [1.9, 1.2, 1.9], (b, o) => { const c = o.color || 0xe4483c, d = wkDk(c, 0.25), l = wkLt(c, 0.3);
      b.tor(0.79, 0.17, INK, { y: 0.32, rx: H, m: 22, n: 7 }); b.tor(0.955, 0.03, 0x6a5c8a, { y: 0.32, rx: H, m: 22, n: 4, ol: 0 });
      b.lathe([[0, 0.12], [0.6, 0.12], [0.72, 0.2], [0.77, 0.42], [0.72, 0.6], [0.6, 0.7], [0.53, 0.7], [0.48, 0.56], [0.46, 0.3], [0, 0.28]], c, { n: 22, c2: l }); b.tor(0.735, 0.03, CR, { y: 0.56, rx: H, m: 22, n: 4, ol: 0 });
      b.sph(0.42, c, { y: 0.54, z: 0.42, cy: 1, sx: 1.05, sy: 0.5, sz: 0.75, n: 12, m: 6 }); b.box(0.14, 0.05, 0.5, CR, { y: 0.71, z: 0.46, rx: 0.32, b: 0.02, ol: 0 }); for (const e of [-1, 1]) { b.sph(0.12, CR, { x: e * 0.34, y: 0.53, z: 0.66, cy: 1, n: 8, m: 5 }); b.sph(0.085, 0xfff3b0, { x: e * 0.35, y: 0.54, z: 0.73, cy: 1, e: 1, n: 7, m: 4, ol: 0 }); }
      b.box(0.86, 0.5, 0.16, d, { y: 0.52, z: -0.5, rx: -0.16, b: 0.07 }); b.box(0.66, 0.36, 0.06, CR, { y: 0.6, z: -0.4, rx: -0.16, b: 0.03, ol: 0 }); b.at({ y: 0.86, z: 0.3, rx: -0.9 }, () => { b.tor(0.15, 0.028, INK, { m: 12, n: 4, ol: 0.6 }); b.sph(0.045, CR, { cy: 1, n: 7, m: 5, ol: 0 }); });
      b.line([0, 0.6, -0.68], [0, 2.35, -0.8], 0.022, ST, { ol: 0.6 }); b.sph(0.07, 0xffe27a, { y: 2.36, z: -0.8, cy: 1, e: 1, n: 8, m: 6, ol: 0.5 }); b.ext([[0, 0], [0.34, -0.1], [0, -0.22]], 0.02, l, { x: 0.02, y: 2.2, z: -0.79, ol: 0.5 }); });
    add('it0', [1, 0.8, 1], b => { b.lathe([[0, 0], [0.34, 0], [0.46, 0.12], [0.44, 0.32], [0.26, 0.48], [0.08, 0.54], [0, 0.56]], 0xfffaf0, { n: 16, c2: 0xffffff }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.line([Math.cos(a) * 0.05, 0.55, Math.sin(a) * 0.05], [Math.cos(a + 0.7) * 0.3, 0.42, Math.sin(a + 0.7) * 0.3], 0.022, 0xead9c0, { ol: 0 }); } b.sph(0.06, 0xe4483c, { y: 0.57, cy: 1, n: 7, m: 5, ol: 0 }); });
    add('it1', [0.9, 0.9, 1.1], b => { for (let i = 0; i < 4; i++) b.tor(0.13, 0.03, ST, { y: 0.4, z: -0.42 + i * 0.12, m: 12, n: 5, ol: 0.5 }); b.box(0.36, 0.34, 0.14, CR, { y: 0.23, z: 0.04, b: 0.05 }); b.sph(0.33, 0xe4483c, { y: 0.42, z: 0.34, cy: 1, sy: 0.95, n: 14, m: 10 }); b.sph(0.14, 0xe4483c, { x: 0.27, y: 0.52, z: 0.2, cy: 1, sz: 1.4, n: 10, m: 7 }); });
    add('it2', [0.8, 0.8, 0.4], b => { b.ext([[-0.34, 0.62], [0, 0.76], [0.34, 0.62], [0.32, 0.3], [0, 0], [-0.32, 0.3]], 0.16, 0x4aa8f0, {}); b.ext([[-0.2, 0.54], [0, 0.62], [0.2, 0.54], [0.19, 0.33], [0, 0.14], [-0.19, 0.33]], 0.2, CR, { ol: 0 }); });
    const peel = b => { b.sph(0.1, 0xffe27a, { y: 0.14, cy: 1, n: 8, m: 6 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4, C = Math.cos(a), S = Math.sin(a); b.tube([[0, 0.16, 0], [C * 0.22, 0.2, S * 0.22], [C * 0.42, 0.05, S * 0.42]], t => 0.085 - t * 0.05, 0xffd23f, { n: 7 }); } b.cyl(0.035, 0.045, 0.16, 0x8a5236, { y: 0.2, n: 6 }); };
    add('peel', [0.9, 0.4, 0.9], peel); add('it3', [0.9, 0.7, 0.5], b => { for (const e of [-1, 0, 1]) b.tube([[e * 0.06 - 0.3, 0.62, e * 0.12], [-0.18, 0.28, e * 0.14], [0.08, 0.1, e * 0.15], [0.38, 0.2, e * 0.12]], t => 0.04 + Math.sin(t * 3.14) * 0.085, 0xffd23f, { n: 8 }); b.cyl(0.05, 0.06, 0.14, 0x8a5236, { x: -0.3, y: 0.58, n: 6 }); });
    add('it4', [0.8, 0.8, 0.3], b => { const P = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; P.push([Math.cos(a) * 0.27, 0.36 + Math.sin(a) * 0.27, 0]); } b.tube(P, 0.11, 0xe4483c, { n: 9 }); for (const e of [-1, 1]) { b.cyl(0.11, 0.11, 0.2, 0xe4483c, { x: e * 0.27, y: 0.35, n: 11 }); b.cyl(0.115, 0.115, 0.17, 0xeef2ff, { x: e * 0.27, y: 0.55, n: 11 }); } });
    add('it5', [0.9, 0.8, 0.9], b => { b.at({ y: 0.42, rx: H - 0.35 }, () => { b.cyl(0.36, 0.11, 0.5, 0xffb03a, { y: -0.05, n: 16 }); b.cyl(0.38, 0.36, 0.06, CR, { y: 0.44, n: 16 }); b.cyl(0.12, 0.12, 0.16, 0x4a4468, { y: -0.2, n: 10 }); }); b.box(0.08, 0.3, 0.1, 0x4a4468, { y: 0.08, z: -0.08, b: 0.02 }); });
    add('pole', [2.2, 2.2, 2.2], b => { b.cyl(0.95, 1.05, 0.2, 0x4a4468, { n: 22 }); for (let i = 0; i < 4; i++) b.tor(0.72 - i * 0.03, 0.09, ST, { y: 0.32 + i * 0.22, rx: H, m: 22, n: 7 }); b.lathe([[0, 1.1], [0.9, 1.1], [1.04, 1.24], [1.0, 1.5], [0.72, 1.74], [0.3, 1.86], [0, 1.88]], 0xe4483c, { n: 24, c2: 0xff8a6a }); b.tor(1.0, 0.06, CR, { y: 1.3, rx: H, m: 24, n: 6 }); b.ink('star', 0.7, 0.7, { y: 1.89, rx: -H, c: 0xffe27a }); b.sph(0.12, 0xffe27a, { y: 1.95, cy: 1, e: 1, n: 8, m: 6, ol: 0.5 }); });
    add('ring', [1.8, 0.5, 1.8], (b, o) => { const c = o.color || 0xf48fb1; b.tor(0.68, 0.25, c, { y: 0.1, rx: H, m: 22, n: 10 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.at({ x: Math.cos(a) * 0.68, z: Math.sin(a) * 0.68, y: 0.1, ry: -a }, () => b.tor(0.255, 0.05, CR, { rz: 0, m: 12, n: 5, ol: 0, sz: 2 })); } });
    add('wheel', [15, 15, 1.4], b => { for (const e of [-1, 1]) { b.tor(7, 0.14, 0xf48fb1, { z: e * 0.55, m: 32, n: 5 }); b.tor(4.2, 0.09, 0x8fd8ff, { z: e * 0.55, m: 24, n: 4 }); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; b.line([0, 0, e * 0.55], [Math.cos(a) * 7, Math.sin(a) * 7, e * 0.55], 0.07, CR, { ol: 0.5 }); } } for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; b.sph(0.17, [0xffe27a, 0xff8ad0, 0x8fe8ff][i % 3], { x: Math.cos(a) * 7, y: Math.sin(a) * 7, z: 0.72, cy: 1, e: 1, n: 7, m: 5, ol: 0 }); } b.cyl(0.6, 0.6, 1.5, 0xffcb47, { rx: H, z: -0.75, n: 14 }); });
    add('wleg', [6, 9, 2], b => { for (const z of [-1, 1]) for (const x of [-1, 1]) b.line([x * 3, 0, z * 1], [0, 8.6, z * 0.9], 0.17, 0x7a6fe0, {}); });
    add('cab', [1.4, 1.5, 1.2], (b, o) => { const c = o.color || 0xffcb47; b.box(1.3, 0.62, 1.1, c, { y: -1.45, b: 0.14 }); b.box(1.36, 0.16, 1.16, CR, { y: -0.36, b: 0.07 }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(0.04, 0.04, 0.5, CR, { x: x * 0.55, y: -0.85, z: z * 0.45, n: 5, ol: 0.4 }); });
  }
  function suSlab(T, r0, r1, h, a0, a1, n, ct, cs, rim) { // 一块弧形的板（台面、看台都用）。上面在 y = 0
    const P = [], N = [], C = [], col = c => new T.Color(c), A = new T.Vector3(), B = new T.Vector3(), q = (a, b, c, d, m, k) => { A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); A.cross(B); const L = A.x * m[0] + A.y * m[1] + A.z * m[2] > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]; for (const p of L) { P.push(...p); N.push(...m); C.push(k.r, k.g, k.b); } }, t = col(ct), s = col(cs), e = rim ? col(rim) : t, rw = rim ? 0.12 : 0, pt = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, m = (a + b) / 2, o = [Math.cos(m), 0, Math.sin(m)]; q(pt(a, r0, 0), pt(a, r1 - rw, 0), pt(b, r1 - rw, 0), pt(b, r0, 0), [0, 1, 0], t); if (rw) q(pt(a, r1 - rw, 0), pt(a, r1, 0), pt(b, r1, 0), pt(b, r1 - rw, 0), [0, 1, 0], e); q(pt(a, r1, 0), pt(a, r1, -h), pt(b, r1, -h), pt(b, r1, 0), o, s); if (r0 > 0.1) q(pt(a, r0, 0), pt(a, r0, -h), pt(b, r0, -h), pt(b, r0, 0), [-o[0], 0, -o[2]], s); }
    for (const [a, g] of [[a0, 1], [a1, -1]]) q(pt(a, r0, 0), pt(a, r1, 0), pt(a, r1, -h), pt(a, r0, -h), [Math.sin(a) * g, 0, -Math.cos(a) * g], s);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  const SU_BC = [0xff6b6b, 0xffd23f, 0x4ecdc4, 0x5b8def, 0xc77dff, 0xff9ac0];
  function* su3InitG() {
    const h = su, T = THREE, G = suG(); if (!G) return; let rd; try { rd = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { h.no3d = 1; return; } h.mkR = rd; rd.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); yield; suModels();
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 1, 320), R0 = h.w.R0, PR = R0 + 4.2, own = [], keep = o => (own.push(o), o), r = { renderer: rd, scene: sc, cam, own, T, R0, PR, cars: {}, its: [], pls: [], bls: [], pop: [], v: new T.Vector3(), c: new T.Color(), m4: new T.Object3D() }, items = [], rnd = rng32(G.seed % 9973 + 3), arc = (n, a0, a1, R, f) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / n; f(Math.cos(a) * R, Math.sin(a) * R, Math.atan2(-Math.cos(a), -Math.sin(a)), i); } };
    // 场外：摊位、娃娃机、气球、灯
    const D = PR + 2.3; arc(6, -2.62, -2.0, D + 0.8, (x, z, ry, i) => items.push([i % 2 ? 'arcade' : 'clawmachine', x, z, ry, { s: 1.35, seed: i + 1 }])); arc(6, -1.14, -0.52, D + 0.8, (x, z, ry, i) => items.push([i % 2 ? 'clawmachine' : 'arcade', x, z, ry, { s: 1.35, seed: i + 7 }])); arc(4, -3.75, -2.75, D + 1.6, (x, z, ry, i) => items.push([i % 2 ? 'stall' : 'cart', x, z, ry, { s: 1.2, seed: i + 1 }])); arc(4, -0.39, 0.61, D + 1.6, (x, z, ry, i) => items.push([i % 2 ? 'cart' : 'stall', x, z, ry, { s: 1.2, seed: i + 5 }]));
    for (const [n, a, d, s] of [['balloonstand', -2.72, 1.2, 1.5], ['balloonstand', -0.42, 1.2, 1.5], ['icecream', -2.45, 9, 1.4], ['lollipop', -0.75, 8, 1.6], ['donut', -0.2, 7, 1.5], ['cupcake', -2.95, 7, 1.5], ['bench', 0.95, 2, 1.2], ['bench', 2.2, 2, 1.2], ['balloonstand', 1.3, 2.6, 1.3], ['trashcan', 1.85, 1.8, 1.2]]) items.push([n, Math.cos(a) * (PR + d), Math.sin(a) * (PR + d), Math.atan2(-Math.cos(a), -Math.sin(a)), { s, seed: 3 }]);
    const th = { ...WK_THEMES.market, wet: 0, fog: ['#4b2d68', 48, 170], hemi: ['#dcd4ff', '#f0a8b8', 2.05], sun: { c: '#fff0da', i: 1.75, d: [0.42, 0.85, 0.5], disc: 1 }, ground: { k: 'paving', a: '#7a68a8', b: '#695894', c: '#8f7dbd', edge: '#4a3a78' } };
    r.W = yield* wkMapG(sc, rd, th, { seed: 5, size: 40, items, belt: false, shadowR: R0 + 5, ground: { w: 74, d: 74 } }); r.W.focus && r.W.focus(0, 0); { const gr = r.W.ground.children.find(m => m.name === 'wkgr'); if (gr) { hidThinGround(gr, 7); const p = gr.geometry.attributes.position, ix = gr.geometry.index.array, o = [], a = PR + 0.5, inn = i => Math.hypot(p.getX(i), p.getZ(i)) < a; for (let i = 0; i < ix.length; i += 3) if (!(inn(ix[i]) && inn(ix[i + 1]) && inn(ix[i + 2]))) o.push(ix[i], ix[i + 1], ix[i + 2]); gr.geometry.setIndex(o); } /* 球池底下的地永远看不到：挖一个洞 */ const C = r.W.g.children, sky = C[0], far = C.find(m => m.isMesh && m.renderOrder === -998); if (sky && sky.geometry.type === 'SphereGeometry') { sky.geometry.dispose(); sky.geometry = keep(new T.SphereGeometry(10, 12, 8)); } if (far) { const g = far.geometry, p = g.attributes.position, ix = g.index.array, o = []; for (let i = 0; i < ix.length; i += 3) if (Math.min(p.getZ(ix[i]), p.getZ(ix[i + 1]), p.getZ(ix[i + 2])) < 12) o.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(o); } } /* 镜头永远朝着 -z：背后的远山看不到，不要 */ /* 平的地：颜色一样的格子合起来（躲猫猫那个），看起来一样，少几千个三角形 */ const E = (r.E = wkThin(r.W.q)); r.pr = (n, o, lv) => { const l = lv || [0, 0.5, 0.5], q = { ...(o || {}), lod: E.lod(l) }; return E.add(wkProp(n, q), n, q, l); }; /* r.pr：照画质换粗细的道具 */ yield;
    const LV = keep(new T.MeshLambertMaterial({ vertexColors: true })), LW = keep(new T.MeshLambertMaterial({ color: 0xffffff })), add = (g, m, y, sh) => { const o = new T.Mesh(keep(g), m); o.position.y = y || 0; o.receiveShadow = true; o.castShadow = !!sh; sc.add(o); return o; };
    // 球池：外面一圈软墙、满满的彩球
    add(suSlab(T, PR, PR + 0.55, 1.15, 0, 6.2832, 48, '#ffcf5a', '#e4483c', '#fff1dc'), LV, 1.15, 1); const bed = (r.bed = add(new T.RingGeometry(0.01, PR, 40, 10), LW, 0.32)); /* 一圈一圈的：台面挡住的里面几圈不画（su3Draw） */ bed.rotation.x = -Math.PI / 2; { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#4a3f8a'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { const X = rnd() * 512, Y = rnd() * 512, q = SU_BC[i % 6]; x.fillStyle = '#' + q.toString(16).padStart(6, '0'); x.beginPath(); x.arc(X, Y, 11, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(X - 3, Y - 4, 3.5, 0, 7); x.fill(); } const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; bed.material = keep(new T.MeshLambertMaterial({ map: t })); } yield;
    const ball = (a, b) => keep(new T.SphereGeometry(0.46, a, b, 0, 6.2832, 0, 1.75)), bg = (r.bgH = ball(7, 3)), nB = 430, /* 镜头在上面，球只做看得到的上半颗；慢手机换更粗的 bgL */ bm = (r.balls = new T.InstancedMesh(bg, LW, nB + 18)); { r.bgL = ball(6, 2); for (let i = 0; i < nB + 18; i++) { const j = nB + 17 - i, /* 头 18 颗是弹起来用的，后面从外圈排到里圈：台下看不到的就不画 */ a = j * 2.39996, u = Math.max(0, j + 0.5) / nB, d = Math.sqrt(9 + u * ((PR - 0.5) ** 2 - 9)); r.m4.position.set(Math.cos(a) * d, i > 17 ? 0.42 + rnd() * 0.3 : -5, Math.sin(a) * d); r.m4.scale.setScalar(1); r.m4.updateMatrix(); bm.setMatrixAt(i, r.m4.matrix); bm.setColorAt(i, r.c.setHex(SU_BC[Math.floor(rnd() * 6)])); } bm.frustumCulled = false; bm.receiveShadow = true; sc.add(bm); r.nB = nB; } yield;
    // 台：六圈，一圈 12 块；要掉的那圈一块一块掉下去
    r.top = new T.Group(); r.top.position.y = SU_PY; sc.add(r.top); r.rings = []; for (let k = 0; k < 6; k++) { const a = R0 * (k < 5 ? SU.F[k + 1] : 0), b = R0 * SU.F[k], g = keep(suSlab(T, a, b, 0.42, 0, Math.PI / 6 - 0.004, 4, '#ffffff', '#c08ad8', '#c9b8ea')), m = new T.InstancedMesh(g, LV, 12); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = k === 5; m.setColorAt(0, r.c.set('#fff')); r.top.add(m); r.rings.push({ m, st: '' }); } yield;
    { const n = 72, m = 6; r.edgeG = SU.F.slice(0, 6).map(f => { const g0 = new T.TorusGeometry(R0 * f - 0.06, 0.15, m, n), g = keep(g0.toNonIndexed()), c = [], a = new T.Color('#ff3f3f'), b = new T.Color('#ffffff'), q = g.attributes.position; g0.dispose(); for (let i = 0; i < q.count; i++) { const k = Math.floor((Math.floor(i / 6) % n) / 3) % 2 ? b : a; c.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }); r.edge = new T.Mesh(r.edgeG[0], LV); r.edge.rotation.x = -Math.PI / 2; r.edge.castShadow = true; r.top.add(r.edge); } yield; // 现在的台边：红白一圈，掉了一圈就缩进来
    const col = add(new T.CylinderGeometry(R0 * 0.2, R0 * 0.25, SU_PY, 24), keep(new T.MeshLambertMaterial({ color: 0x7a5ac0 })), SU_PY / 2 - 0.2); void col;
    // 灯：池边一圈会跑的灯、后半圈柱子拉灯泡
    const lg = keep(new T.SphereGeometry(0.13, 5, 3)), lm = keep(new T.MeshBasicMaterial({ color: 0xffffff, fog: false })), nL = 44; r.lamps = new T.InstancedMesh(lg, lm, nL); for (let i = 0; i < nL; i++) { const a = i / nL * 6.2832; r.m4.position.set(Math.cos(a) * (PR + 0.28), 1.22, Math.sin(a) * (PR + 0.28)); r.m4.scale.setScalar(1); r.m4.updateMatrix(); r.lamps.setMatrixAt(i, r.m4.matrix); r.lamps.setColorAt(i, r.c.set('#ffe27a')); } r.lamps.frustumCulled = false; sc.add(r.lamps); r.nL = nL;
    const pa = []; for (let i = 0; i < 8; i++) pa.push(-3.35 + i / 7 * 3.56); const pg = keep(new T.CylinderGeometry(0.09, 0.13, 6.4, 8)), pm = new T.InstancedMesh(pg, wkMat(0xfff1dc), 8), pr = PR + 1.1, bul = []; pa.forEach((a, i) => { r.m4.position.set(Math.cos(a) * pr, 3.2, Math.sin(a) * pr); r.m4.updateMatrix(); pm.setMatrixAt(i, r.m4.matrix); if (i) for (let k = 0; k <= 9; k++) { const u = k / 9, b = pa[i - 1] + (a - pa[i - 1]) * u; bul.push([Math.cos(b) * pr, 6.3 - Math.sin(u * Math.PI) * 1.1, Math.sin(b) * pr]); } }); pm.castShadow = true; sc.add(pm); const bu = new T.InstancedMesh(lg, lm, bul.length); bul.forEach((p, i) => { r.m4.position.set(...p); r.m4.scale.setScalar(1.25); r.m4.updateMatrix(); bu.setMatrixAt(i, r.m4.matrix); bu.setColorAt(i, r.c.setHex([0xffe2a0, 0xffb0d8, 0xa8ecff][i % 3])); }); r.m4.scale.setScalar(1); bu.frustumCulled = false; sc.add(bu); yield;
    // 看台和观众（不是朋友的脸：圆圆的小人）
    const seats = []; for (let k = 0; k < 3; k++) { const a = PR + 2.6 + k * 1.5; add(suSlab(T, a, a + 1.5, 0.7 + k * 0.75, -1.94, -1.2, 10, k % 2 ? '#a48ae0' : '#8f74d0', '#5a4594', '#ffcf5a'), LV, 0.7 + k * 0.75, 1); for (let i = 0; i < 9; i++) seats.push([-1.9 + (i + 0.5 + (k % 2) * 0.3) / 9.4 * 0.7, a + 0.7, 0.7 + k * 0.75, rnd() * 6]); }
    for (let i = 0; i < 26; i++) { const a = i < 13 ? 0.55 + i * 0.075 : 1.7 + (i - 13) * 0.075; seats.push([a, PR + 1.5 + rnd() * 0.5, 0, rnd() * 6]); }
    r.seats = seats; const body = keep(new T.CapsuleGeometry(0.34, 0.5, 2, 7)), hd = keep(new T.SphereGeometry(0.33, 8, 6)), bL = keep(new T.CapsuleGeometry(0.34, 0.5, 1, 5)), hL = keep(new T.SphereGeometry(0.33, 6, 4)), cL = keep(new T.SphereGeometry(0.36, 6, 2, 0, 6.2832, 0, 1.45)); body.translate(0, 0.58, 0); hd.translate(0, 1.42, 0); bL.translate(0, 0.58, 0); hL.translate(0, 1.42, 0); cL.translate(0, 1.46, -0.03); r.cr = [new T.InstancedMesh(body, LW, seats.length), new T.InstancedMesh(hd, LW, seats.length), new T.InstancedMesh(keep(new T.SphereGeometry(0.35, 8, 3, 0, 6.2832, 0, 1.45)), LW, seats.length)]; r.cr[2].geometry.translate(0, 1.46, -0.03); r.crG = [[body, hd, r.cr[2].geometry], [bL, hL, cL]]; /* 观众在远处：只有最高画质用细的 */ seats.forEach((s, i) => { r.cr[0].setColorAt(i, r.c.setHex(SU_BC[i * 5 % 6])); r.cr[1].setColorAt(i, r.c.setHex([0xffd9b8, 0xf2bd92, 0xc98a5e, 0xffe3cc][i % 4])); r.cr[2].setColorAt(i, r.c.setHex([0x3a2a3e, 0x6a4030, 0x2a2440, 0xe8b04a, 0x8a4a5a][i * 3 % 5])); }); for (const m of r.cr) { m.frustumCulled = false; m.castShadow = false; sc.add(m); } yield;
    // 摩天轮 + 马戏篷
    r.wheel = r.pr('bmp_wheel', { shadow: false, outline: false }, [0, 0.5, 1]); r.wheel.position.set(9.5, 8.6, -PR - 13); const leg = (r.leg = r.pr('bmp_wleg', { shadow: false }, [0, 0.5, 1])); leg.position.set(9.5, 0, -PR - 13); sc.add(r.wheel, leg); r.cabs = SU_BC.concat(SU_BC).slice(0, 10).map(c => { const o = r.pr('bmp_cab', { color: c, shadow: false, outline: false }, [0, 0.5, 1]); sc.add(o); return o; }); yield;
    { const P = [], N = [], C = [], n = 20, R = 6.4, q = (a, b, c, k) => { const u = new T.Vector3().subVectors(b, a), v = new T.Vector3().subVectors(c, a), m = u.cross(v).normalize(); if (m.y < -0.01 || Math.abs(m.y) < 0.01 && m.x * a.x + m.z * a.z < 0) { [b, c] = [c, b]; m.negate(); } for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); N.push(m.x, m.y, m.z); C.push(k.r, k.g, k.b); } }, V = (a, d, y) => new T.Vector3(Math.cos(a) * d, y, Math.sin(a) * d); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, k = new T.Color(i % 2 ? 0xfff1dc : 0xe4483c); q(V(a, R, 0), V(b, R, 0), V(b, R, 3.4), k); q(V(a, R, 0), V(b, R, 3.4), V(a, R, 3.4), k); q(V(a, R + 0.5, 3.3), V(b, R + 0.5, 3.3), V(b, 2.4, 6), k); q(V(a, R + 0.5, 3.3), V(b, 2.4, 6), V(a, 2.4, 6), k); q(V(a, 2.4, 6), V(b, 2.4, 6), V(b, 0, 8.6), k); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); add(g, LV, 0).position.set(-10, 0, -PR - 11); } yield;
    r.fx = wkFx(sc, { max: 300 }); r.pole = wkProp('bmp_pole'); r.top.add(r.pole); yield;
    const bub = keep(new T.SphereGeometry(0.88, 18, 12)); r.bubM = keep(new T.MeshBasicMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.26, depthWrite: false })); r.itG = [0, 1, 2, 3, 4, 5].map(k => [0, 1].map(() => { const g = new T.Group(), p = r.pr('bmp_it' + k, { s: 1.35 }), b = new T.Mesh(bub, r.bubM), s = wkBlob(0.8, 0.35); p.position.y = -0.45; b.renderOrder = 7; const u = new T.Group(); u.add(p); u.position.y = 0.95; b.position.y = 0.95; g.add(u, b, s); g.u = u; g.b = b; g.pr = p; g.visible = false; r.top.add(g); return g; })); yield;
    r.peels = Array.from({ length: 9 }, () => { const p = r.pr('bmp_peel', { s: 1.25 }); p.visible = false; r.top.add(p); return p; }); const wb = keep(new T.SphereGeometry(0.78, 18, 12)); { const p = wb.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = Math.floor((Math.atan2(p.getZ(i), p.getX(i)) + 3.1416) / 1.0473) % 6; r.c.setHex(Math.abs(p.getY(i)) > 0.7 ? 0xffffff : [0xff5d5d, 0xffffff, 0x4aa8f0, 0xffffff, 0xffcf3a, 0xffffff][k]); c.push(r.c.r, r.c.g, r.c.b); } wb.setAttribute('color', new T.Float32BufferAttribute(c, 3)); } r.bb = Array.from({ length: 8 }, () => { const m = new T.Mesh(wb, LV); m.castShadow = true; m.visible = false; r.top.add(m); return m; });
    r.shM = keep(new T.MeshBasicMaterial({ color: 0x9fe2ff, transparent: true, opacity: 0.3, depthWrite: false })); r.shG = keep(new T.SphereGeometry(1.5, 20, 14)); yield; for (const id of h.w.ids) { su3Car(r, id, h.w.ids.length); yield; } su3Ord(r); rd.jkSoft().domElement.className = 'bmp3d';
    if (su !== h) return; h.r3 = r; su3Round(); const cv = $('#sucv'); if (cv) cv.insertBefore(rd.domElement, cv.firstChild);
  }
  // 画的先后（2026-12-30）：近的、挡住别人的先画，地和天空最后。样子一样，可是被挡住的地方显示卡不用再算一次颜色（以前天空、整片地、球池底每格都先涂满，再被台和彩球盖掉）
  // 天空、云、远山的深度本来就在最远，开了 depthTest 就只涂真的看得到的地方
  function su3Ord(r) {
    const put = (o, k) => o.traverse(m => { if (m.isMesh && !m.material.transparent) m.renderOrder = k; }); for (const c of Object.values(r.cars)) put(c.g, -6); r.rings.forEach(q => put(q.m, -5)); put(r.edge, -5); put(r.balls, -4);
    r.bed.renderOrder = 1; put(r.W.ground, 2); r.far = r.W.g.children.filter(m => m.isMesh && m.renderOrder <= -998); for (const m of r.far) { m.renderOrder += 1003; m.material.depthTest = true; } /* 天空 3、云 4、远山 5 */
  }
  function su3Car(r, id, n) { // 一台车 + 坐在上面的人 + 掉下去以后的泳圈
    const T = THREE, g = new T.Group(), bd = new T.Group(), car = r.pr('bmp_car', { color: suCol(id), outline: n <= 8 }), a = chx3(id, { h: 2.2, even: true, ring: false, lod: n > 6 && id !== me.id ? 1 : 0 }); a.g.position.set(0, 0.14, -0.16); a.set('drive'); bd.add(car, a.g); g.add(bd); const gl = wkProp('bmp_it1', { s: 1.15 }); gl.position.set(0, 0.2, 1.05); gl.visible = false; bd.add(gl); const sh = new T.Mesh(r.shG, r.shM); sh.position.y = 0.8; sh.renderOrder = 7; sh.visible = false; g.add(sh); const bl = wkBlob(1.15, 0.4); g.add(bl); r.top.add(g); const rg = r.pr('bmp_ring', { color: suCol(id), outline: n <= 8 }); rg.visible = false; r.scene.add(rg); return (r.cars[id] = { g, bd, car, a, gl, sh, bl, rg, sw: 0, lx: 0, lz: 0, vx: 0, vz: 0 });
  }
  function su3Round() { const r = su.r3, w = su.w; if (!r) return; r.fx.clear(); r.pole.visible = w.tw === 'spring'; r.top.rotation.y = 0; const F = SU_FLOOR[w.tw]; r.rings.forEach((q, k) => { q.st = ''; for (let i = 0; i < 12; i++) q.m.setColorAt(i, r.c.set(F[(i + k) % 2])); if (q.m.instanceColor) q.m.instanceColor.needsUpdate = true; }); for (const c of Object.values(r.cars)) { if (c.sw) { c.bd.add(c.a.g); c.a.g.position.set(0, 0.14, -0.16); c.a.g.rotation.set(0, 0, 0); c.sw = 0; c.rg.visible = false; } c.a.set('drive'); c.g.visible = true; c.car.visible = true; } }
  function su3Pop(x, y) { const r = su.r3; if (!r) return; for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 3.5; r.pop.push({ x, y: 0.8, z: y, vx: Math.cos(a) * v, vy: 5 + Math.random() * 5, vz: Math.sin(a) * v, i: (r.pi = ((r.pi || 0) + 1) % 18) }); } }
  function su3Off() { const r = su && su.r3; if (!r) return; su.r3 = null; try { for (const c of Object.values(r.cars)) { c.a.dispose(); c.car.dispose(); c.gl.dispose(); c.rg.dispose(); } [r.wheel, r.leg, r.pole, ...r.cabs, ...r.peels, ...r.itG.flat().map(g => g.pr)].forEach(o => o.dispose()); r.fx.dispose(); r.own.forEach(o => o.dispose()); r.W.dispose(); r.renderer.dispose(); r.renderer.domElement.remove(); } catch (e) { console.error(e); } }
  function su3Draw(G, dt, raw, W, H) {
    const r = su.r3, w = su.w, C = su.cam, now = performance.now(), t = now / 1000, el = w.el, O = r.m4, low = r.W.Q && r.W.Q.low, land = W > H; if (r.w !== W || r.h !== H) { r.w = W; r.h = H; r.renderer.setSize(W, H, false); }
    if (r.bLb !== !!low) { r.bLb = !!low; r.balls.geometry = low ? r.bgL : r.bgH; } { const L = r.W.q !== 'high'; if (r.bLo !== L) { r.bLo = L; r.cr.forEach((m, i) => (m.geometry = r.crG[L ? 1 : 0][i])); } }
    if (wkAuto(r.W, r.renderer, raw) === '2d' && !window.__bmpKeep3d) { fx.toast('手机有点慢，换成平面画面'); su3Off(); su.no3d = 1; return; } r.E.tick(r.W.q);
    // 镜头
    const asp = W / H, fov = land ? 38 : 46, tn = Math.tan(fov * Math.PI / 360), e = C.end || 0, k = C.k, hw = C.hw * (1 + k * 0.5), d = Math.max(hw / (tn * asp), hw * 0.88 / tn), pt = (land ? 0.8 : 0.86) * (1 - k * 0.62) - e * 0.3, yw = Math.sin(k * 1.6) * 0.55 + e * Math.sin(t * 0.5) * 0.3, sk = su.shake * su.shake * 0.55, tz = C.y + (land ? 0.2 : hw * 0.13) * (1 - e); r.cam.fov = fov; r.cam.aspect = asp; r.cam.position.set(C.x + Math.sin(yw) * Math.cos(pt) * d + Math.sin(now * 0.071) * sk, SU_PY + 0.4 + Math.sin(pt) * d + Math.cos(now * 0.093) * sk, tz + Math.cos(yw) * Math.cos(pt) * d); r.cam.lookAt(C.x, SU_PY + 0.4 + e * 0.6, tz); r.cam.updateProjectionMatrix(); r.cam.updateMatrixWorld(); { const hd = Math.max(3, suRv(su.w) - 1.4 / Math.tan(Math.max(0.2, pt)) - 1.2); r.balls.count = 18 + Math.ceil(r.nB * (1 - clamp((hd * hd - 9) / ((r.PR - 0.5) ** 2 - 9), 0, 1))); const hb = suRv(su.w) - 1.8 / Math.tan(Math.max(0.2, pt)) - 0.5; r.bed.geometry.setDrawRange(clamp(Math.floor(hb / r.PR * 10), 0, 9) * 240, Infinity); } /* 台面挡住的彩球、球池底不画，台变小就画回来 */
    { const q = r.cam.matrixWorld.elements, see = (Math.abs(q[1]) * tn * asp + q[5] * tn - q[9]) / Math.hypot(tn * asp, tn, 1) > -0.075; if (r.see !== see) { r.see = see; for (const m of r.far) m.geometry.setDrawRange(0, see ? Infinity : 0); } } /* 画面最上面那条线还在地平线下面（平常打的时候）：天空、云、远山完全看不到，不画。不可以用 visible = false：影子要靠天空那一下收尾 */
    // 台
    if (w.tw === 'spin') r.top.userData.a = el > 0 ? SU.OM * el : 0; else r.top.userData.a = 0; const ta = r.top.userData.a, st = suStage(Math.max(0, el)), wn = G.ph === 'play' ? suWarn(el) : 0, F = SU_FLOOR[w.tw];
    r.rings.forEach((q, i) => { const past = i < Math.min(5, st), tf = past ? el - SU.T[i + 1] : 0, hot = i === st && i < 5 && wn > 0 && !w.endAt, key = past ? (tf > 2 ? 'x' : '') : hot ? '' : 'on' + (w.tw === 'spin' ? ta : 0); if (key && q.st === key) return; q.st = key; q.m.visible = key !== 'x'; if (key === 'x') return; const bl = hot && Math.floor(wn * 5) % 2; for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6, T_ = Math.max(0, tf - (j * 5 % 12) * 0.035); O.position.set(0, 0, 0); O.rotation.set(0, -a - ta, 0); if (past) { const m = a + ta + 0.26, dr = 9 * T_ * T_; O.position.set(Math.cos(m) * T_ * 1.6, -dr, Math.sin(m) * T_ * 1.6); } else if (hot) O.position.y = Math.sin(now * 0.05 + j * 2) * 0.035; O.scale.setScalar(1); O.updateMatrix(); q.m.setMatrixAt(j, O.matrix); q.m.setColorAt(j, r.c.set(hot ? (bl ? '#ff6a4a' : '#ffc27a') : F[(j + i) % 2])); } q.m.instanceMatrix.needsUpdate = true; if (q.m.instanceColor) q.m.instanceColor.needsUpdate = true; }); O.rotation.set(0, 0, 0); { const i = Math.min(5, st), h_ = wn > 0 && !w.endAt; if (r.eg !== i) { r.eg = i; r.edge.geometry = r.edgeG[i]; } r.edge.rotation.z = ta; r.edge.position.y = h_ ? Math.sin(now * 0.05) * 0.05 : 0; }
    if (r.pole.visible) { const p = Math.max(0, 1 - (now - (su.pole || -1e9)) / 420), s = Math.sin(p * 14) * p * 0.3; r.pole.scale.set(1 + s, 1 - s * 1.1, 1 + s); r.pole.rotation.y = t * 0.6; }
    // 车和人
    for (const id of w.ids) { const c = w.cars[id], m = r.cars[id] || su3Car(r, id, w.ids.length), g = m.g; const sw = c.out && c.fl > 1.4;
      if (sw) { if (!m.sw) { m.sw = 1; g.visible = false; m.rg.visible = true; m.rg.add(m.a.g); m.a.g.position.set(0, -0.05, 0); m.a.g.rotation.set(0, 0, 0); m.a.set('sit'); m.a.face('ok'); } const R = r.R0 + 2.2; m.rg.position.set(Math.cos(c.a) * R, 0.72 + Math.sin(t * 2.2 + c.a * 3) * 0.08, Math.sin(c.a) * R); m.rg.rotation.y = Math.atan2(-Math.cos(c.a), -Math.sin(c.a)); m.rg.rotation.z = Math.sin(t * 1.7 + c.a) * 0.06; if (c.tc > (m.tc || 0) + 1) m.a.set('throw', { once: 1, then: 'sit' }); m.tc = c.tc; m.a.tick(dt); continue; }
      const ax = clamp((c.vx - m.vx) / Math.max(dt, 0.01), -60, 60), az = clamp((c.vy - m.vz) / Math.max(dt, 0.01), -60, 60); m.vx = c.vx; m.vz = c.vy; const q = Math.min(1, dt * 9); m.lx += (clamp(-ax * 0.006, -0.28, 0.28) - m.lx) * q; m.lz += (clamp(az * 0.006, -0.28, 0.28) - m.lz) * q; const s = c.sc || 1, sq = c.sq || 0, ch = c.ch || 0, win_ = !c.out && C.end > 0.01 && (w.endAt || G.ph === 'over');
      g.visible = true; g.position.set(c.rx + (ch > 0.1 ? Math.sin(now * 0.09) * 0.05 * ch : 0), c.out ? c.z : c.sl > 0 ? 0.05 : 0, c.ry); g.scale.set(s * (1 + sq * 0.12), s * (1 - sq * 0.16), s * (1 + sq * 0.12)); g.rotation.set(m.lz + (c.out ? Math.min(1.1, c.fl * 1.6) * Math.sin(Math.atan2(c.y, c.x)) : 0), 0, m.lx - (c.out ? Math.min(1.1, c.fl * 1.6) * Math.cos(Math.atan2(c.y, c.x)) : 0)); m.bd.rotation.y = c.h + (c.st > 0.12 ? Math.sin(now * 0.02) * 0.12 : 0); if (win_) m.bd.rotation.y = c.h + suAd(0, c.h) * Math.min(1, C.end * 1.15); m.bl.visible = !!low && !c.out; m.gl.visible = c.gl > 0; if (m.gl.visible) m.gl.position.z = 1.05 + Math.sin(t * 9) * 0.06; m.sh.visible = c.sh > 0; if (m.sh.visible) m.sh.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
      const win = (w.endAt || G.ph === 'over') && !c.out, an = c.out ? 'fall' : win ? 'cheer' : 'drive'; if (m.an !== an) { m.an = an; m.a.set(an); if (win) m.a.face('happy'); m.a.g.position.y = win ? 0.4 : 0.14; } if (an === 'drive') { m.a.steer(clamp(suAd(Math.atan2(w.inp[id].x, w.inp[id].y), c.h), -1, 1)); if (c.fc && now - c.fc < 60) { m.a.face('hurt', 0.7); m.a.flash('#ffffff', 0.12); } else if (ch > 0.5 && !m.fo) { m.a.face('focus', 0.6); } m.fo = ch > 0.5; } m.a.tick(dt);
      if (!c.out && el > 0 && Math.hypot(c.vx, c.vy) > 3 && now > (m.sp || 0)) { m.sp = now + (low ? 420 : 210) + Math.random() * 260; const hx = Math.sin(c.h), hz = Math.cos(c.h); r.fx.spark(c.rx - hx * 0.8 * s, SU_PY + 2.35 * s, c.ry - hz * 0.8 * s, { n: 2, c: 0x9fe8ff }); } // 天线的火花
      if (c.da > 0 && now > (m.du || 0)) { m.du = now + 60; r.fx.dust(c.rx - Math.sin(c.h) * 0.9, SU_PY, c.ry - Math.cos(c.h) * 0.9, { n: 3, c: 0xffffff }); } if (ch >= 1 && now > (m.du || 0)) { m.du = now + 90; r.fx.spark(c.rx, SU_PY + 0.3, c.ry, { n: 3, c: 0xff8a4a }); } if (c.mg > 0 && now > (m.mu || 0)) { m.mu = now + 620; r.fx.ring(c.rx, SU_PY + 0.1, c.ry, { r: 3, t: 0.5, c: 0xff7a8a }); } }
    // 道具、香蕉、球
    const used = [0, 0, 0, 0, 0, 0]; r.itG.flat().forEach(g => (g.visible = false)); for (const q of w.items) { const g = r.itG[q.k][used[q.k]++]; if (!g) continue; g.visible = true; g.position.set(q.x, 0, q.y); if (g.n !== q.n) { g.n = q.n; g.t0 = now; } const a = clamp((now - g.t0) / 260, 0, 1), s = a < 1 ? a * (2.2 - a * 1.2) : 1; g.scale.setScalar(s); g.u.rotation.y = t * 1.5 + q.n; g.u.position.y = g.b.position.y = 0.98 + Math.sin(t * 2.6 + q.n) * 0.1; }
    r.peels.forEach((p, i) => { const b = w.ban[i]; p.visible = !!b; if (b) { p.position.set(b.x, 0, b.y); p.rotation.y = b.n; } }); r.bb.forEach((m, i) => { const b = w.balls[i]; m.visible = !!b; if (b) { const u = Math.hypot(b.x, b.y) / (r.R0 + 2.2); m.position.set(b.x, 0.85 + Math.abs(Math.sin(b.t * 5)) * 0.5 * (1 - u * 0.4) - (u > 0.9 ? 0.4 : 0), b.y); m.rotation.set(b.vy * b.t * 0.5, b.n, -b.vx * b.t * 0.5); } });
    if (r.pop.length) { for (const p of r.pop) { p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const o = p.y < 0.5 && p.vy < 0; O.position.set(p.x, o ? -5 : p.y, p.z); O.scale.setScalar(1); O.updateMatrix(); r.balls.setMatrixAt(p.i, O.matrix); p.x = o ? NaN : p.x; } r.pop = r.pop.filter(p => p.x === p.x); r.balls.instanceMatrix.needsUpdate = true; }
    // 场边：灯会跑、观众会跳、摩天轮慢慢转
    r.fr = (r.fr || 0) + 1; if (now - (r.lt || 0) > 160) { r.lt = now; r.lk = (r.lk || 0) + 1; for (let i = 0; i < r.nL; i++) r.lamps.setColorAt(i, r.c.setHex(wn > 0 ? (r.lk % 2 ? 0xff5a4a : 0x6a2a3a) : (i + r.lk) % 4 < 2 ? 0xffe27a : 0xb05a8a)); r.lamps.instanceColor.needsUpdate = true; }
    const hy = now - (su.feed.length ? su.feed[su.feed.length - 1].t : -1e9) < 1800 || G.ph === 'over' ? 1 : 0; r.hy = (r.hy || 0) + (hy - (r.hy || 0)) * Math.min(1, dt * 5); if (r.fr % (low ? 3 : 2) === 1 || r.fr < 3) { r.seats.forEach((s, i) => { const b = Math.abs(Math.sin(t * (3 + (i % 3) * 0.6 + r.hy * 4) + s[3])) * (0.08 + r.hy * 0.5); O.position.set(Math.cos(s[0]) * s[1], s[2] + b, Math.sin(s[0]) * s[1]); O.rotation.set(0, Math.atan2(-Math.cos(s[0]), -Math.sin(s[0])), Math.sin(t * 3 + s[3]) * 0.08); O.scale.setScalar(0.92 + (i % 4) * 0.05); O.updateMatrix(); for (const m of r.cr) m.setMatrixAt(i, O.matrix); }); for (const m of r.cr) m.instanceMatrix.needsUpdate = true; O.rotation.set(0, 0, 0); }
    const wa = t * 0.12; r.wheel.rotation.z = wa; r.cabs.forEach((o, i) => { const a = wa + i / 10 * 6.2832; o.position.set(r.wheel.position.x + Math.cos(a) * 7, r.wheel.position.y + Math.sin(a) * 7, r.wheel.position.z); });
    r.fx.tick(dt * (su.hs > 0 ? 0.2 : 1)); r.W.tick(dt, r.cam); r.renderer.render(r.scene, r.cam); const v = r.v; su.pj = (x, y, z) => { v.set(x, SU_PY + z, y).project(r.cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
  }

  // ── 画面上的字和按钮 ──
  const suStar = n => `<u>${'★'.repeat(n)}</u>`;
  const suPut = (id, h) => { const e = document.getElementById(id); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } return e; };
  function suKnob() { const j = $('#suJoy'), k = $('#suKnob'); if (!j || !k) return; const p = su.joyP; j.classList.toggle('on', !!p); if (p) { const b = j.getBoundingClientRect(); j.style.setProperty('--x', p.x - b.left + 'px'); j.style.setProperty('--y', p.y - b.top + 'px'); k.style.transform = su.joy ? `translate(${su.joy.x * p.R}px,${su.joy.y * p.R}px)` : ''; } else { j.style.removeProperty('--x'); j.style.removeProperty('--y'); k.style.transform = ''; } }
  function suHud(G) {
    if (su.joyP) suKnob(); const w = su.w, now = performance.now(), L = suLive(w), el = w.el, wn = G.ph === 'play' && !w.endAt ? suWarn(el) : 0, c = suMe(), over = G.ph === 'over', TW = SU_TW[w.tw];
    suPut('suWho', w.ids.map(id => `<i class="${w.cars[id].out ? 'out' : ''}${id === me.id ? ' me' : ''}" style="--c:${pcolor(id)}">${avatar(id, 'xs')}${(G.win || {})[id] ? suStar(G.win[id]) : ''}</i>`).join(''));
    const tp = suPut('suTop', wn ? '外圈要掉了！' : el >= SU.T[4] && !w.endAt ? `最后 ${Math.max(0, Math.ceil(SU.T[6] - el))} 秒` : `第 ${G.round} 局 · 剩 ${L.length} 台`); if (tp) tp.classList.toggle('hot', !!wn);
    su.feed = su.feed.filter(f => now - f.t < 3600); suPut('suFeed', el < 0 ? '' : su.feed.slice(-3).map(f => `<p>${f.a ? avatar(f.a, 'xs') + `<b style="color:${pcolor(f.a)}">${esc(pname(f.a))}</b><em>撞飞</em>` : ''}${avatar(f.b, 'xs')}<b style="color:${pcolor(f.b)}">${esc(pname(f.b))}</b>${f.a ? '' : '<em>自己掉下去</em>'}</p>`).join(''));
    const nt = su.note && now - su.note.t < 1900 ? su.note : null, gt = su.got && now - su.got.t < 1500 ? su.got : null, win = w.endAt && L[0]; suPut('suNote', win ? `<b class="g">${L[0] === me.id ? '这局你赢！' : esc(pname(L[0])) + ' 赢这局'}</b>` : nt ? `<b class="${nt.g ? 'g' : ''}">${esc(nt.s)}</b>` : gt ? `<b class="s">${SU_IT[gt.i].n}<small>${SU_IT[gt.i].d}</small></b>` : '');
    const pre = !over && el < 0, sc = pre && G.round > 1 && el < -SU.CD; suPut('suCd', pre && !sc ? `<b>${Math.min(3, Math.ceil(-el))}</b><p><strong>${TW.n}</strong>${TW.d}</p>${G.round === 1 ? '<p class="tip">把别人撞下台 · 按住「冲」蓄力，放手冲出去</p>' : ''}` : !over && !w.endAt && el < 0.7 && el >= 0 ? '<b class="go">冲！</b>' : '');
    const o = sc && (G.hist || []).slice(-1)[0], W = G.win || {}; const s = suPut('suSc', o ? `<div><h4>${o[0] === me.id ? '你' : esc(pname(o[0]))} 赢了第 ${G.round - 1} 局</h4>${G.ids.slice().sort((a, b) => (W[b] || 0) - (W[a] || 0) || ((G.pts || {})[b] || 0) - ((G.pts || {})[a] || 0)).slice(0, 6).map(id => `<p class="${id === me.id ? 'me' : ''}">${avatar(id, 'sm')}<span class="nm">${esc(pname(id))}</span><s>撞下 ${((G.st || {})[id] || {}).ko || 0}</s><em>${[0, 1].map(i => `<i class="${i < (W[id] || 0) ? 'on' : ''}">★</i>`).join('')}</em></p>`).join('')}<small>先赢 2 局的拿冠军</small></div>` : ''); if (s) s.classList.toggle('on', !!o);
    const d = $('#suDash'); if (d && c) { const gh = c.out, v = gh ? 1 - clamp(c.tc / 2.4, 0, 1) : c.ch > 0.02 ? c.ch : c.cd > 0 ? 1 - c.cd / SU.DCD : 0; d.style.setProperty('--p', v.toFixed(3)); d.classList.toggle('chg', !gh && c.ch > 0.02); d.classList.toggle('full', !gh && c.ch >= 1); d.classList.toggle('wait', gh ? c.tc > 0 : c.cd > 0); d.classList.toggle('gh', !!gh); suPut('suDashT', gh ? '丢球' : '冲'); suPut('suDashS', gh ? '撞台上的人' : '按住蓄力'); }
    const bf = c && !c.out ? [['big', 0], ['gl', 1], ['sh', 2], ['mg', 4]].filter(q => c[q[0]] > 0) : []; suPut('suBuf', bf.map(q => `<i style="--v:${Math.round(c[q[0]] / SU_IT[q[1]].t * 20) * 5}%"><b>${SU_IT[q[1]].n}</b></i>`).join(''));
  }
  (() => { const s = document.createElement('style'); s.textContent = `
#sucv{background:linear-gradient(#241548,#5a3479);touch-action:none;user-select:none;-webkit-user-select:none}
#sucv>canvas.bmp3d{z-index:0}
#sucv>canvas.bmp2d{z-index:1;pointer-events:none}
.bmp-hud{position:absolute;inset:0;z-index:4;pointer-events:none;color:#fff;font-variant-numeric:tabular-nums}
.bmp-who{position:absolute;top:8px;left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));display:flex;flex-wrap:wrap;justify-content:center;gap:5px}
.bmp-who i{position:relative;width:32px;height:32px;border-radius:50%;box-shadow:0 0 0 2.5px var(--c),0 3px 8px rgba(20,8,50,.45);background:#fff;font-style:normal;transition:transform .25s,opacity .25s}
.bmp-who i.me{box-shadow:0 0 0 2.5px #ffe14a,0 0 12px rgba(255,225,74,.7)}
.bmp-who i>*:first-child{width:32px!important;height:32px!important;border-radius:50%;margin:0;overflow:hidden}
.bmp-who.many{gap:5px 4px}.bmp-who.many i,.bmp-who.many i>*:first-child{width:26px!important;height:26px!important}
.bmp-who i.out{opacity:.62;transform:scale(.8)}
.bmp-who i.out>*:first-child{filter:grayscale(1) brightness(.6)}
.bmp-who i.out::after{content:'';position:absolute;inset:7px;background:linear-gradient(45deg,transparent 42%,#ff5a4a 42% 58%,transparent 58%),linear-gradient(-45deg,transparent 42%,#ff5a4a 42% 58%,transparent 58%)}
.bmp-who u{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);font-size:11px;line-height:1;letter-spacing:-1px;color:#ffe14a;text-decoration:none;-webkit-text-stroke:3px #35205f;paint-order:stroke fill;white-space:nowrap}
.bmp-top{position:absolute;top:50px;left:50%;transform:translateX(-50%);padding:4px 13px;border-radius:99px;background:rgba(36,18,74,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18);font-size:13px;font-weight:800;white-space:nowrap}
.bmp-top.hot{background:#ff4b3a;animation:bmpHot .32s infinite alternate;font-size:15px}
@keyframes bmpHot{to{transform:translateX(-50%) scale(1.08);background:#ff8a3a}}
.bmp-feed{position:absolute;top:84px;right:max(8px,env(safe-area-inset-right));display:flex;flex-direction:column;align-items:flex-end;gap:4px}
.bmp-feed p{margin:0;display:flex;align-items:center;gap:4px;padding:3px 9px 3px 4px;border-radius:99px;background:rgba(28,14,60,.78);font-size:12px;animation:bmpIn .22s ease-out}
.bmp-feed p>*:first-child,.bmp-feed p em+*{width:20px!important;height:20px!important}
.bmp-feed b{max-width:72px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;filter:brightness(1.35)}
.bmp-feed em{font-style:normal;font-weight:900;color:#ffe14a}
@keyframes bmpIn{from{transform:translateX(30px);opacity:0}}
.bmp-note{position:absolute;top:25%;left:0;right:0;text-align:center}
.bmp-note b{display:inline-block;font-size:26px;font-weight:900;padding:0 14px;color:#fff;-webkit-text-stroke:6px #35205f;paint-order:stroke fill;animation:bmpPop .3s cubic-bezier(.2,1.6,.4,1)}
.bmp-note b.g{color:#ffe14a;font-size:31px}
.bmp-note b.s{font-size:22px}
.bmp-note small{display:block;font-size:14px;-webkit-text-stroke:4px #35205f;paint-order:stroke fill}
@keyframes bmpPop{from{transform:scale(.4);opacity:0}}
.bmp-cd{position:absolute;top:18%;left:0;right:0;text-align:center}
.bmp-cd b{display:block;font-size:88px;line-height:1;font-weight:900;color:#ffe14a;-webkit-text-stroke:12px #35205f;paint-order:stroke fill}
.bmp-cd b.go{color:#ff6a4a;font-size:92px;animation:bmpPop .25s cubic-bezier(.2,1.8,.4,1)}
.bmp-cd p{width:max-content;max-width:88%;margin:10px auto 0;padding:6px 15px;border-radius:99px;background:rgba(36,18,74,.8);font-size:14px;font-weight:700}
.bmp-cd p strong{color:#ffe14a;margin-right:8px;font-size:16px}
.bmp-cd p.tip{background:none;margin-top:4px;font-size:13px;-webkit-text-stroke:4px #35205f;paint-order:stroke fill}
.bmp-sc{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .25s}
.bmp-sc.on{opacity:1;background:rgba(26,12,58,.45)}
.bmp-sc>div{width:min(320px,86%);padding:16px 16px 12px;border-radius:22px;background:linear-gradient(#4b2f8f,#35205f);box-shadow:0 0 0 3px #ffcf5a,0 18px 40px rgba(10,2,30,.55);animation:bmpPop .35s cubic-bezier(.2,1.4,.4,1)}
.bmp-sc h4{margin:0 0 10px;text-align:center;font-size:20px;color:#ffe14a}
.bmp-sc p{display:flex;align-items:center;gap:9px;margin:0 0 5px;padding:5px 10px;border-radius:12px;background:rgba(255,255,255,.09);font-weight:800;font-size:15px}
.bmp-sc p.me{background:rgba(255,225,74,.22)}
.bmp-sc span.nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bmp-sc s{text-decoration:none;font-size:12px;opacity:.75}
.bmp-sc em{font-style:normal;font-size:21px;line-height:1}
.bmp-sc em i{font-style:normal;color:rgba(255,255,255,.2)}
.bmp-sc em i.on{color:#ffe14a}
.bmp-sc small{display:block;text-align:center;opacity:.8;margin-top:8px}
.bmp-joy{position:absolute;z-index:5;left:0;bottom:0;width:58%;height:56%;touch-action:none}
.bmp-joy::before,.bmp-joy b{content:'';position:absolute;left:var(--x,calc(84px + env(safe-area-inset-left)));top:var(--y,calc(100% - 92px - env(safe-area-inset-bottom)));border-radius:50%;pointer-events:none}
.bmp-joy::before{width:124px;height:124px;margin:-62px 0 0 -62px;background:radial-gradient(circle,rgba(255,255,255,.05) 45%,rgba(255,255,255,.2));box-shadow:inset 0 0 0 3px rgba(255,255,255,.5),0 6px 18px rgba(20,8,50,.35);opacity:.8}
.bmp-joy b{width:58px;height:58px;margin:-29px 0 0 -29px;background:radial-gradient(circle at 36% 30%,#fff,#dcd2f5 62%,#a996dc);box-shadow:0 5px 12px rgba(20,8,50,.5)}
.bmp-joy:not(.on) b{transition:transform .12s}
.bmp-dash{position:absolute;z-index:6;right:calc(20px + env(safe-area-inset-right));bottom:calc(32px + env(safe-area-inset-bottom));width:116px;height:116px;padding:0;border:0;border-radius:50%;color:#fff;touch-action:none;background:conic-gradient(#ffe14a calc(var(--p,0)*360deg),rgba(28,14,60,.55) 0);box-shadow:0 8px 20px rgba(20,8,50,.5);transition:transform .08s}
.bmp-dash>i{position:absolute;inset:9px;border-radius:50%;background:radial-gradient(circle at 36% 26%,#ff9a6a,#f0452f 58%,#b7241c);box-shadow:inset 0 -6px 0 rgba(90,8,20,.35),inset 0 3px 0 rgba(255,255,255,.35)}
.bmp-dash>b{position:relative;display:block;font-size:42px;line-height:1;font-weight:900;font-style:normal;text-shadow:0 3px 0 rgba(120,10,20,.5)}
.bmp-dash>small{position:relative;display:block;margin-top:3px;font-size:11px;font-weight:800;opacity:.92}
.bmp-dash.wait>i{filter:saturate(.35) brightness(.75)}
.bmp-dash.chg{transform:scale(1.07)}
.bmp-dash.full{animation:bmpFull .12s infinite alternate}
@keyframes bmpFull{to{transform:scale(1.14);box-shadow:0 0 34px #ffb03a}}
.bmp-dash.gh>i{background:radial-gradient(circle at 36% 26%,#8fe0ff,#2f8fe0 58%,#1a5aa8)}
.bmp-dash.gh>b{font-size:30px}
.bmp-buf{position:absolute;right:calc(20px + env(safe-area-inset-right));bottom:calc(160px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:flex-end;gap:5px}
.bmp-buf i{font-style:normal;padding:4px 12px;border-radius:99px;background:linear-gradient(90deg,#ffb03a var(--v),rgba(36,18,74,.75) 0);font-size:13px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}
.bmp-buf b{text-shadow:0 1px 3px rgba(40,10,60,.7)}
.bmp-tt{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:4px 0 10px}
.bmp-tt div{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:14px;background:rgba(255,255,255,.1);min-width:0}
.bmp-tt span.nm{min-width:0;line-height:1.25}
.bmp-tt b{display:block;font-size:14px;color:#ffe14a;white-space:nowrap}
.bmp-tt small{display:block;font-size:11px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (orientation:landscape) and (max-height:560px){.bmp-who{right:auto;max-width:46%;justify-content:flex-start}.bmp-top{top:10px}.bmp-feed{top:10px}.bmp-cd{top:15%}.bmp-cd b{font-size:78px}.bmp-cd p{margin-top:5px}.bmp-note{top:13%}.bmp-joy{width:44%;height:78%}.bmp-dash{width:104px;height:104px;bottom:24px}.bmp-buf{bottom:138px}.bmp-sc>div{padding:9px 14px;width:min(400px,60%)}.bmp-sc h4{margin-bottom:5px;font-size:17px}.bmp-sc p{padding:2px 10px;margin-bottom:3px}}
`; document.head.appendChild(s); })();

  GAMES.sumo = {
    icon: '🚗', name: '碰碰车相扑', sub: '把别人撞下台，三局两胜', how: '左手开车，右手按住「冲」蓄力，放手冲出去。冲得越快，对方飞得越远。台的外圈会一圈一圈掉，最后留在台上的赢这局，先赢 2 局拿冠军。捡到泡泡里的道具马上有用。掉下去了也别走，可以丢球撞台上的人。', tags: ['动作', '派对'], color: '#0097e6', min: 1, max: 12, chips: false, full: true, fresh: true,
    start(st, ids) {
      ids = ids.slice(0, 12); let k = 0; const used = new Set(st.players.map(p => p.name)), need = ids.length < 2 ? 4 : ids.length; while (ids.length < need) { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); ids.push(id); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); } // 一个人玩：补三台电脑
      return { v: 3, ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', round: 1, win: {}, pts: {}, st: {}, hist: [], t0: Date.now() };
    },
    view: st => st.g, stop: suStop, fb: g => (su ? `第 ${g.round} 局 ${SU_TW[su.w.tw].n} ${su.w.el.toFixed(0)} 秒 剩 ${suLive(su.w).length}/${g.ids.length} ${su.r3 ? '3D ' + (su.r3.W.q || '') : '2D'}` : ''),
    onMsg(m) {
      if (!su || !suG()) return; const w = su.w; if (m.r !== w.rd) return;
      if (m.t === 'bmi' && role === 'host') { const p = w.inp[m.id]; if (!p || isBot(m.id) || m.id === me.id) return; su.heard[m.id] = performance.now(); if (w.auto) w.auto[m.id] = false; p.x = clamp(+m.x || 0, -1, 1); p.y = clamp(+m.y || 0, -1, 1); p.c = m.c ? 1 : 0; const d = m.n - p.n; if (p.n != null && d > 0 && d < 5 && w.el >= 0) { const c = w.cars[m.id]; w.pd[m.id] = clamp(+m.p || 0, 0, Math.min(1, c.ch + 0.45)); } p.n = m.n; }
      if (m.t === 'bms' && role !== 'host') { const T = m.T / 100, d = T - (w.el - su.off); if (su.offR !== w.rd || Math.abs(d - su.off) > 1.5) { su.offR = w.rd; su.off = d; } else su.off = d > su.off ? su.off + (d - su.off) * 0.5 : su.off - Math.min(0.004, su.off - d); w.el = suEl(suG()); suUnpack(w, m); } // 时间跟房主对齐（取送得最快的那几包）
      if (m.t === 'bme' && role !== 'host') (Array.isArray(m.e) ? m.e : []).forEach(e => { try { suEv(e); } catch (x) { console.error(x); } });
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', host = role === 'host';
      if (g.v !== 3) { suStop(); return { html: `<div class="cv" id="sucv"><div class="endcard"><h3>碰碰车改版了</h3><p class="sub">请房主先按「有新版」更新，再开一局。</p><div style="flex:1"></div>${host ? '<button class="btn" id="suLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div></div>`, bind() { on('suLobby', lobby.toLobby); } }; }
      const W = g.win || {}, K = id => ((g.st || {})[id] || {}).ko || 0, tt = done ? suTitles(g) : [];
      const end = done ? `<div class="endcard"><h3>${g.rank[0] === V.you ? '你是碰碰车冠军！' : '冠军：' + esc(pname(g.rank[0]))}</h3>${tt.length ? `<div class="bmp-tt">${tt.map(t => `<div>${avatar(t.id, 'sm').replace(/ data-(mv|w)="[^"]*"/g, '')}<span class="nm"><b>${t.e} ${t.n}</b><small>${esc(pname(t.id))} · ${t.v}</small></span></div>`).join('')}</div>` : ''}${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>赢 ${W[id] || 0} 局 · 撞下 ${K(id)}</b></div>`).join('')}<div style="flex:1"></div>${host ? '<button class="btn gold big" id="suAgain">再来一局</button><button class="btn" id="suLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="sucv"><div class="bmp-hud"><div class="bmp-who${g.ids.length > 10 ? ' many' : ''}" id="suWho"></div>${done ? '' : '<div class="bmp-top" id="suTop"></div>'}<div class="bmp-feed" id="suFeed"></div><div class="bmp-note" id="suNote"></div><div class="bmp-cd" id="suCd"></div><div class="bmp-buf" id="suBuf"></div><div class="bmp-sc" id="suSc"></div></div>${inG && !done ? '<div class="bmp-joy" id="suJoy"><b id="suKnob"></b></div><button class="bmp-dash nohold" id="suDash"><i></i><b id="suDashT">冲</b><small id="suDashS">按住蓄力</small></button>' : ''}${end}</div>`,
        bind() {
          const s = suSetup(V), cv = $('#sucv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.hudT = 0; on('suAgain', lobby.start); on('suLobby', lobby.toLobby);
          const j = $('#suJoy'); if (j) j.onpointerdown = e => { e.preventDefault(); if (!su) return; const b = j.getBoundingClientRect(), hx = b.left + 84, hy = b.bottom - 92, near = Math.hypot(e.clientX - hx, e.clientY - hy) < 74; su.joyP = { id: e.pointerId, x: near ? hx : e.clientX, y: near ? hy : e.clientY, R: 46 }; su.pm(e); suKnob(); };
          const d = $('#suDash'); if (d) d.onpointerdown = e => { e.preventDefault(); if (!su) return; su.dp = e.pointerId; suPress(); };
          if (done && fx.once('sudone:' + g.seed)) g.rank[0] === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };
