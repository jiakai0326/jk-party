  // ═════════ 🏀 手势投篮（2026-12-15 加）═════════
  // 每个人对着自己的篮框投，60 秒投最多分的赢。开前置镜头，做投篮动作（举手停 → 推 → 压腕，见 hpHandLm）= 投篮（MediaPipe 认手，重用 g_pong.js 的 pqLoadVision）；
  // 认不到手 / 没镜头就手指往上滑。手 / 手指的方向决定左右，速度决定力。球有抛物线、会打框、打板。
  // 每个人自己算自己的球（不用广播位置），进球就 save 到 st.g.pts；房主管时间到、算排名；一个人玩加一个电脑。
  // 分数：进 2 分，空心 +1，连进 3 球起每球再 +1（🔥）。最后 20 秒篮框会左右动。
  const HP = { TIME: 60, MOVE_AT: 40, G: 9.8, BR: 0.12, RR: 0.25, RT: 0.018, RY: 3.05, HZ: -4.0, BACK: 0.15, BW: 0.9, BY0: 2.9, BY1: 3.95, SX: 0, SY: 1.45, SZ: 0, ANG: 62 * Math.PI / 180, CD: 750, SWIPE: 2.0, HAND: 1.9, CAM: [0, 3.3, 4.6], TGT: [0, 2.25, -4], FK: 2.35, CY: 0.40, GROW: 2.5, PUSH0: 1.0, FOLLOW: 260, FLICK_DY: 0.6, FLICK_HELP: 0.6 }; // CAM/TGT/FK/CY：镜头（远一点 + 长焦，篮框才大）
  HP.BZ = HP.HZ - HP.RR - HP.BACK; // 篮板前面
  let hp = null;
  // ── 物理（纯函数，测试也直接叫）──
  const hpHoopX = el => el < HP.MOVE_AT ? 0 : 0.6 * Math.sin((el - HP.MOVE_AT) * 2 * Math.PI / 7);
  function hpNeed(hx) { // 刚好进框中间要多快、往哪个方向（固定 62° 出手）
    const dx = hx - HP.SX, dz = HP.HZ - HP.SZ, D = Math.hypot(dx, dz), h = HP.RY - HP.SY, c = Math.cos(HP.ANG);
    const v = Math.sqrt(HP.G * D * D / (2 * c * c * (D * Math.tan(HP.ANG) - h)));
    return { v, a: Math.atan2(dx, -dz) * 180 / Math.PI, T: D / (v * c) };
  }
  // r = 力（1 = 刚好），a = 方向（度，0 = 正前，右正）。中间一段很宽容（不要太难），超出了才会偏。
  function hpAim(r, a, need, loose) {
    const dzP = loose ? 0.22 : 0.15, dzA = loose ? 6 : 5, e = r - 1, ea = a - need.a;
    const ep = Math.abs(e) < dzP ? e * 0.1 : Math.sign(e) * (dzP * 0.1 + (Math.abs(e) - dzP) * 0.5);
    const eaw = Math.abs(ea) < dzA ? ea * 0.12 : Math.sign(ea) * (dzA * 0.12 + (Math.abs(ea) - dzA) * 0.55);
    return { v: need.v * (1 + ep), a: need.a + eaw, ep, eaw };
  }
  function hpBall(r, a, hx, loose) {
    const need = hpNeed(hx), aim = hpAim(r, a, need, loose), ar = aim.a * Math.PI / 180, vh = aim.v * Math.cos(HP.ANG);
    return { x: HP.SX, y: HP.SY, z: HP.SZ, vx: vh * Math.sin(ar), vy: aim.v * Math.sin(HP.ANG), vz: -vh * Math.cos(ar), t: 0, rot: 0, rim: 0, board: 0, in: 0, out: 0, ep: aim.ep, eaw: aim.eaw };
  }
  function hpPhys(b, hx, dt) { // 一小步：重力、篮板、铁框（一个圈）、进球、地板
    const py = b.y; b.t += dt; b.vy -= HP.G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += dt * (6 + Math.hypot(b.vx, b.vz)) * (b.spin || 1);
    let hit = 0;
    if (b.vz < 0 && b.z - HP.BR < HP.BZ && b.z > HP.BZ - 0.25 && Math.abs(b.x - hx) < HP.BW + HP.BR * 0.5 && b.y > HP.BY0 - HP.BR && b.y < HP.BY1 + HP.BR) {
      b.z = HP.BZ + HP.BR; b.vz = -b.vz * 0.55; b.vx *= 0.85; b.vy *= 0.9; b.board++; hit = 1;
    }
    const dx = b.x - hx, dz = b.z - HP.HZ, dh = Math.hypot(dx, dz) || 1e-6, qx = hx + dx / dh * HP.RR, qz = HP.HZ + dz / dh * HP.RR;
    const nx = b.x - qx, ny = b.y - HP.RY, nz = b.z - qz, d = Math.hypot(nx, ny, nz), R = HP.BR + HP.RT;
    if (d < R && d > 1e-6) {
      const ux = nx / d, uy = ny / d, uz = nz / d, vn = b.vx * ux + b.vy * uy + b.vz * uz;
      if (vn < 0) { b.vx -= 1.5 * vn * ux; b.vy -= 1.5 * vn * uy; b.vz -= 1.5 * vn * uz; b.vx *= 0.94; b.vy *= 0.94; b.vz *= 0.94; if (!b.rimT || b.t - b.rimT > 0.06) { b.rim++; hit = 2; } b.rimT = b.t; }
      b.x = qx + ux * R; b.y = HP.RY + uy * R; b.z = qz + uz * R;
    }
    if (!b.in && !b.out && py >= HP.RY && b.y < HP.RY && dh < HP.RR) { b.in = 1; hit = 3; }
    if (!b.in && !b.out && ((b.t > 0.35 && b.vy < 0 && b.y < 1.7) || b.z < HP.BZ - 0.3 || b.t > 2.8)) { b.out = 1; hit = 4; } // 掉到框下面很远 / 飞过篮板 = 没进
    if (b.y < HP.BR) { b.y = HP.BR; b.vy = Math.abs(b.vy) * 0.55; b.vx *= 0.8; b.vz *= 0.8; }
    return hit;
  }
  function hpSim(r, a, hx = 0, loose) { // 整颗球飞完（测试用）：'in' / 'out'
    const b = hpBall(r, a, hx, loose); let res = '';
    for (let i = 0; i < 4 * 240 && !res; i++) { const h = hpPhys(b, hx, 1 / 240); if (h === 3) res = 'in'; else if (h === 4) res = 'out'; }
    return { res: res || 'out', rim: b.rim, board: b.board, ep: b.ep, eaw: b.eaw };
  }
  // ── 物理完 ──
  function hpStop() {
    if (!hp) return; cancelAnimationFrame(hp.raf); hpBackOff();
    window.removeEventListener('keydown', hp.kd);
    if (hp.stream) hp.stream.getTracks().forEach(t => t.stop());
    hp = null;
  }
  function hpSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (hp && hp.key === key) return hp; hpStop();
    hp = { key, seed: g.seed, canvas: document.createElement('canvas'), balls: [], last: performance.now(), ready: 0, my: { pts: (g.pts || {})[me.id] || 0, made: (g.made || {})[me.id] || 0, shots: 0, streak: 0, best: (g.best || {})[me.id] || 0 }, pops: [], net: 0, flashT: 0,
      hand: { st: 'off', ph: 'idle', hist: [], set: null, push: null, fol: null, cd: 0, x: null, y: null, s: 0, lm: null, seen: 0 }, arm: null, armBall: null, shotT: -1e9, video: null, stream: null, hl: null, detT: 0, camOn: store.get('pg.cam', true) !== false, bots: {}, ended: 0, sw: null, seenPts: {}, tickS: -1 };
    hp.kd = e => { if (e.key === ' ' && !e.repeat) { e.preventDefault(); hpShoot(1 + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 14, 'key'); } }; // 电脑：空白键随便投
    window.addEventListener('keydown', hp.kd);
    const loop = () => { if (!hp || hp.key !== key) return; hpFrame(); hp.raf = requestAnimationFrame(loop); }; hp.raf = requestAnimationFrame(loop);
    return hp;
  }
  const hpEl = G => fx.tk('hoop:' + G.seed) / 1000 - 3.2;
  // 投一颗：r 力（1 刚好）、a 方向（度）、by：'swipe' / 'hand' / 'key' / 'test'
  function hpShoot(r, a, by, flick) {
    const G = S && S.phase === 'play' && S.game === 'hoop' && S.g; if (!G || !hp || G.ph !== 'play' || !G.ids.includes(me.id)) return null;
    const el = hpEl(G), now = performance.now(); if (el < 0 || el >= HP.TIME || now < hp.ready) return null;
    const cur = hpNeed(hpHoopX(el)), hx2 = hpHoopX(el + cur.T), need = hpNeed(hx2); // 篮框在动：对准看到的篮框就好，帮你算球到的时候它在哪里
    if (flick) { r = 1 + (r - 1) * HP.FLICK_HELP; a = cur.a + (a - cur.a) * HP.FLICK_HELP; } // 压了手腕：偏差变小
    const b = hpBall(r, a - cur.a + need.a, hx2, by === 'hand');
    b.by = by; b.flick = !!flick; b.spin = 1; b.from = hp.armBall ? { ...hp.armBall } : null; hp.balls.push(b); hp.ready = now + HP.CD; hp.my.shots++; hp.shotT = now;
    sfx.whoosh(); return b;
  }
  function hpResult(b, G) { // 球进了 / 没进
    const m = hp.my;
    if (b.in) {
      const swish = !b.rim && !b.board; m.streak++; m.made++; m.best = Math.max(m.best, m.streak);
      const pts = 2 + (swish ? 1 : 0) + (m.streak >= 3 ? 1 : 0); m.pts += pts; hp.net = performance.now(); hp.lastMake = { swish, pts, streak: m.streak };
      const txt = (m.streak >= 3 ? `🔥 ${m.streak} 连进！+${pts}` : swish ? `✨ 空心！+${pts}` : b.board ? `🎯 打板进 +${pts}` : `🏀 进了 +${pts}`) + (b.flick ? ' · 压腕👌' : '');
      hp.pops.push({ txt, c: m.streak >= 3 ? '#ff922b' : swish ? '#ffe066' : '#fff', at: performance.now(), big: 1 });
      swish || m.streak >= 3 ? sfx.big() : sfx.win(); fx.vib(40); if (m.streak >= 3 && m.streak % 3 === 0 || (swish && m.streak >= 2)) fx.confetti(40);
      const seed = G.seed, mine = { pts: m.pts, made: m.made, best: m.best };
      saveSure(st => { const g = st.g; if (!g || g.ph !== 'play' || g.seed !== seed) return false; const id = me.id; if ((g.pts[id] || 0) >= mine.pts) return false; g.pts[id] = mine.pts; g.made[id] = mine.made; g.best[id] = Math.max(g.best[id] || 0, mine.best); });
    } else {
      m.streak = 0;
      const side = Math.abs(b.eaw) > 1.4 ? (b.eaw > 0 ? '偏右' : '偏左') : '', pw = b.ep > 0.02 ? '太大力' : b.ep < -0.02 ? '太小力' : '';
      const why = ([side, pw].filter(Boolean).join('、') || '差一点') + (b.by === 'hand' && !b.flick ? '（投完手腕往下压会更准）' : '');
      hp.pops.push({ txt: (b.rim ? '😩 打框弹出 · ' : '💨 没进 · ') + why, c: '#ced4da', at: performance.now() });
    }
  }
  // ── 镜头 + 认手（镜头开法照 pqCamOn；模型用 g_pong.js 的 pqLoadVision）──
  async function hpCamOn() {
    if (!hp || hp.stream || !hp.camOn) return; const k = hp.key;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { hp.hand.st = 'nocam'; return; }
    hp.hand.st = 'cam';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
      if (!hp || hp.key !== k || !hp.camOn) { s.getTracks().forEach(t => t.stop()); return; }
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); v.srcObject = s; v.play().catch(() => {});
      hp.stream = s; hp.video = v; hp.hand.st = 'load';
    } catch { if (hp && hp.key === k) hp.hand.st = 'nocam'; return; }
    try { if (typeof pqLoadVision !== 'function') throw 0; const hl = await pqLoadVision(); if (!hp || hp.key !== k) return; hp.hl = hl; hp.hand.st = 'look'; }
    catch { if (hp && hp.key === k) hp.hand.st = 'nohand'; }
  }
  function hpCamOff() { if (!hp) return; if (hp.stream) hp.stream.getTracks().forEach(t => t.stop()); hp.stream = null; hp.video = null; hp.hl = null; hp.hand.st = 'off'; }
  function hpDetect(now) { // 每 40ms 认一次手（整只手 21 点），交给 hpHandLm
    const v = hp.video; if (!hp.hl || !v || v.readyState < 2 || now - hp.detT < 40) return; hp.detT = now;
    let r; try { r = hp.hl.detectForVideo(v, now); } catch { return; } if (!r) return; if (r.t) now = r.t; // 后台还没认好就等下一格
    const lm = r && r.landmarks && r.landmarks[0];
    hpHandLm(now, lm && lm.length >= 21 ? lm : null, (v.videoWidth / v.videoHeight) || 4 / 3);
  }
  // ── 投篮动作（2026-12-15 改：以前只看手掌一点往上推；现在要真的投篮动作）──
  // ① 举手停一下（set）→ ② 往上 / 往镜头推出去（push，速度 = 力，左右 = 方向）→ ③ 手腕往下压（flick，压了比较准）。
  // 没压手腕也会投（推完 260ms 自动出手），只是没有准度加成。认的是整只手：手掌中心、手的大小（越近越大）、手指方向。
  const HP_CONN = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
  function hpFeat(lm, asp) { // 镜像过的点、手掌中心、手大小 s（手腕到中指根，画面高度为 1）、手指方向
    const P = lm.map(p => ({ x: 1 - p.x, y: p.y })), c = [0, 5, 9, 13, 17].reduce((a, i) => ({ x: a.x + P[i].x / 5, y: a.y + P[i].y / 5 }), { x: 0, y: 0 });
    const d = (a, b) => Math.hypot((a.x - b.x) * asp, a.y - b.y), s = d(P[0], P[9]) || 1e-3;
    return { P, x: c.x, y: c.y, s, dirY: (P[12].y - P[9].y) / s, L: d(P[12], P[9]) / s };
  }
  const hpFlick = (H, f) => { const s0 = H.set; return !!s0 && (f.dirY - s0.dirY > HP.FLICK_DY || (s0.L > 0.45 && f.L < s0.L * 0.55)); }; // 手指从朝上变成朝下 / 朝镜头（变短）
  function hpHandLm(t, lm, asp = 4 / 3) {
    const H = hp.hand;
    if (!lm) { if (H.ph === 'push') hpHandRelease(t, 0); else if (H.ph === 'follow') hpHandFire(t, 0); if (t - H.seen > 400) { H.ph = 'idle'; H.set = null; } if (t - H.seen > 600) H.st = 'look'; return; }
    const f = hpFeat(lm, asp); H.seen = t; H.st = 'ok'; H.x = f.x; H.y = f.y; H.s = f.s; H.lm = f.P;
    H.hist.push({ t, x: f.x, y: f.y, s: f.s }); while (H.hist.length && t - H.hist[0].t > 700) H.hist.shift();
    const ref = H.hist.find(p => t - p.t <= 130) || H.hist[0], dt = (t - ref.t) / 1000, ok = dt >= 0.03;
    const sp = ok ? (ref.y - f.y) / dt + HP.GROW * (f.s - ref.s) / dt : 0; // 往上 + 往镜头（手变大）
    if (H.ph === 'follow') { if (hpFlick(H, f)) hpHandFire(t, 1); return; }
    if (H.ph === 'push') {
      const p = H.push; p.last = f; if (sp > p.peak) p.peak = sp;
      if (t - p.t0 > 80 && hpFlick(H, f)) return hpHandRelease(t, 1);
      if (sp < p.peak * 0.35 || p.y0 - f.y > 0.5 || t - p.t0 > 500) hpHandRelease(t, 0);
      return;
    }
    if (t < H.cd) { H.ph = 'idle'; H.set = null; return; } // 刚投完
    // 手停住（视窗照认手的速度调：慢的手机一秒只认 7–10 次）
    const n = H.hist.length, iv = n > 1 ? (t - H.hist[Math.max(0, n - 4)].t) / Math.min(3, n - 1) : 40, win = Math.min(350, Math.max(120, iv * 2.2));
    const w = H.hist.filter(p => t - p.t <= win), still = w.length >= 2 && t - w[0].t >= win * 0.6 && w.every(p => Math.hypot(p.x - f.x, p.y - f.y) < 0.04);
    if (still) { if (H.ph !== 'set') { H.ph = 'set'; H.setT = t; } H.set = { t, x: f.x, y: f.y, s: f.s, dirY: f.dirY, L: f.L }; return; }
    if (H.ph === 'set' && sp > HP.PUSH0) { const s0 = H.set; H.ph = 'push'; H.push = { t0: t, x0: s0.x, y0: s0.y, s0: s0.s, peak: sp, last: f }; }
  }
  function hpHandRelease(t, flick) {
    const H = hp.hand, p = H.push; H.push = null; if (!p) { H.ph = 'idle'; return; }
    const l = p.last, du = (p.y0 - l.y) + HP.GROW * (l.s - p.s0), dx = l.x - p.x0;
    if (du < 0.1) { H.ph = 'idle'; return; } // 太短，当作没投
    H.fol = { t, r: p.peak / HP.HAND, a: Math.atan2(dx, du) * 180 / Math.PI * 1.1 }; H.ph = 'follow';
    if (flick) hpHandFire(t, 1);
  }
  function hpHandFire(t, flick) {
    const H = hp.hand, f = H.fol; H.fol = null; H.ph = 'idle'; H.set = null; if (!f) return;
    H.cd = t + HP.CD; H.lastShot = { r: f.r, a: f.a, t, flick: !!flick }; hpShoot(f.r, f.a, 'hand', !!flick);
  }
  // ── 每一格 ──
  function hpFrame() {
    const G = S && S.phase === 'play' && S.game === 'hoop' && S.g; if (!G || !hp) return;
    const now = performance.now(), dt = Math.min(0.05, (now - hp.last) / 1000); hp.last = now;
    const el = hpEl(G), hx = hpHoopX(Math.max(0, el)), run = el >= 0 && el < HP.TIME && G.ph === 'play';
    if (G.ids.includes(me.id) && G.ph === 'play') { hpDetect(now); const Hd = hp.hand; if (Hd.ph === 'follow' && Hd.fol && now - Hd.fol.t > HP.FOLLOW) hpHandFire(now, 0); }
    const n = Math.max(1, Math.round(dt * 240));
    for (const b of hp.balls) for (let i = 0; i < n; i++) {
      const h = hpPhys(b, hx, dt / n);
      if (h === 1) sfx.tap(); else if (h === 2) sfx.hit(); else if (h === 3 || h === 4) hpResult(b, G);
    }
    hp.balls = hp.balls.filter(b => b.t < 3 && b.z > HP.BZ - 1);
    if (run && el > HP.TIME - 10) { const s = Math.ceil(HP.TIME - el); if (s !== hp.tickS) { hp.tickS = s; sfx.tick(); } }
    if (role === 'host' && G.ph === 'play') {
      if (run) for (const id of G.ids) if (isBot(id)) hpBot(G, id, now);
      if (el > HP.TIME + 2 && !hp.ended) { // 时间到（等最后几颗球落地）：排名
        hp.ended = 1; const seed = G.seed;
        saveSure(st => { const g = st.g; if (!g || g.ph !== 'play' || g.seed !== seed) return false; g.ph = 'over'; g.rank = g.ids.slice().sort((a, b) => ((g.pts[b] || 0) - (g.pts[a] || 0)) || ((g.made[b] || 0) - (g.made[a] || 0))); award(st, g.rank.filter(id => (g.pts[id] || 0) > 0)); }, () => role === 'host').then(() => { if (hp && hp.seed === seed) hp.ended = 0; }); // 中间换过房主又换回来：还可以再结束一次
      }
    }
    hpDraw(G, el, hx);
  }
  function hpBot(G, id, now) { // 电脑：每 1.6–2.8 秒投一颗，一半进
    const bt = hp.bots[id] || (hp.bots[id] = { next: now + 1500, pts: 0, made: 0, streak: 0 }), p0 = G.pts[id] || 0; if (now < bt.next) return;
    if (p0 > bt.pts) { bt.pts = p0; bt.made = G.made[id] || 0; } // 半路接手当房主：接着原本的分数算
    bt.next = now + 1600 + Math.random() * 1200; if (Math.random() > 0.5) { bt.streak = 0; return; }
    bt.streak++; bt.made++; bt.pts += 2 + (Math.random() < 0.3 ? 1 : 0) + (bt.streak >= 3 ? 1 : 0);
    const seed = G.seed, v = { ...bt };
    save(st => { const g = st.g; if (!g || g.ph !== 'play' || g.seed !== seed) return false; g.pts[id] = v.pts; g.made[id] = v.made; });
  }
  // ── 画（2.5D：自己做透视投影）──
  function hpCam(W, H) {
    const c = { x: HP.CAM[0], y: HP.CAM[1], z: HP.CAM[2] }, tg = { x: HP.TGT[0], y: HP.TGT[1], z: HP.TGT[2] };
    let fx_ = tg.x - c.x, fy = tg.y - c.y, fz = tg.z - c.z; const fl = Math.hypot(fx_, fy, fz); fx_ /= fl; fy /= fl; fz /= fl;
    const rx = -fz, rz = fx_, rl = Math.hypot(rx, rz), Rx = rx / rl, Rz = rz / rl; // right = f × up
    const ux = -Rz * fy, uy = Rz * fx_ - Rx * fz, uz = Rx * fy; // up = right × f
    const F = Math.min(H * 1.45, W * HP.FK), cy = H * HP.CY;
    return (x, y, z) => { const dx = x - c.x, dy = y - c.y, dz = z - c.z, zc = dx * fx_ + dy * fy + dz * fz, xc = dx * Rx + dz * Rz, yc = dx * ux + dy * uy + dz * uz, k = F / Math.max(0.2, zc); return { x: W / 2 + xc * k, y: cy - yc * k, k, zc }; };
  }
  // 不会动的（墙、看台、广告牌、地板、线）和 204 个观众画一次存起来：以前每一格重画几百个圆，慢的手机一格要二十几毫秒。观众一个一个从图里搬，照样各跳各的
  function hpBack(W, H, dpr, P) {
    const k = W + 'x' + H + '@' + dpr, w = Math.round(W * dpr); if (hp.bk && hp.bk.k === k) return hp.bk; hpBackOff();
    const horizon = P(0, 0, -6.2).y, l0 = P(0, 1.25, -6.2), l1 = P(0, 0.75, -6.2), oy = Math.floor(l0.y * dpr) - 1, mk = (h, y) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = Math.max(1, Math.ceil(h)); g.setTransform(dpr, 0, 0, dpr, 0, -y); return [c, g]; }, hh = (horizon + 1) * dpr;
    let [a, ctx] = mk(hh, 0), gr = ctx.createLinearGradient(0, 0, 0, horizon); gr.addColorStop(0, '#120c24'); gr.addColorStop(1, '#2b1d4a'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, horizon + 1); const men = [], [m, cx] = mk(hh, 0);
    for (let row = 0; row < 6; row++) { const z = -7.6 + row * 0.25, y = 5.2 - row * 0.62, q = P(-9, y - 0.3, z); ctx.fillStyle = row % 2 ? '#1d1535' : '#221a3d'; ctx.fillRect(0, q.y, W, Math.max(2, P(0, y - 0.92, z).y - q.y));
      for (let i = 0; i < 34; i++) { const p = P(-6.6 + i * 0.4 + (row % 2) * 0.2, y, z); if (p.x < -10 || p.x > W + 10) continue; const hue = (i * 53 + row * 31) % 360;
        cx.fillStyle = `hsl(${hue},35%,${24 + ((i + row) % 3) * 5}%)`; cx.beginPath(); cx.ellipse(p.x, p.y + 0.2 * p.k, 0.15 * p.k, 0.12 * p.k, 0, Math.PI, 0); cx.fill();
        cx.fillStyle = `hsl(${(hue + 20) % 360},25%,${45 + (i % 3) * 6}%)`; cx.beginPath(); cx.arc(p.x, p.y, 0.075 * p.k, 0, 7); cx.fill();
        const x0 = Math.max(0, Math.floor((p.x - 0.15 * p.k) * dpr) - 1), y0 = Math.max(0, Math.floor((p.y - 0.075 * p.k) * dpr) - 1), x1 = Math.min(w, Math.ceil((p.x + 0.15 * p.k) * dpr) + 1), y1 = Math.min(m.height, Math.ceil((p.y + 0.2 * p.k) * dpr) + 1); if (x1 > x0 && y1 > y0) men.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, f: i * 1.7 + row }); } }
    let b; [b, ctx] = mk(H * dpr - oy, oy); gr = ctx.createLinearGradient(0, l0.y, 0, l1.y); gr.addColorStop(0, '#ff6b00'); gr.addColorStop(1, '#c2255c'); ctx.fillStyle = gr; ctx.fillRect(0, l0.y, W, l1.y - l0.y); // LED 广告牌
    ctx.fillStyle = '#140f24'; ctx.fillRect(0, l1.y, W, horizon - l1.y + 1);
    // 地板（木头）+ 线
    gr = ctx.createLinearGradient(0, horizon, 0, H); gr.addColorStop(0, '#8a5a2b'); gr.addColorStop(1, '#d39a5b'); ctx.fillStyle = gr; ctx.fillRect(0, horizon, W, H - horizon);
    ctx.strokeStyle = 'rgba(90,50,20,.35)'; ctx.lineWidth = 1; for (let x = -6; x <= 6; x += 0.5) { const p = P(x, 0, -6.2), q = P(x, 0, 2.4); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
    const line = pts => { ctx.beginPath(); pts.forEach(([x, z], i) => { const p = P(x, 0.001, z); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke(); };
    const base = HP.BZ - 1.2, ft = HP.SZ + 0.35; ctx.fillStyle = 'rgba(200,40,40,.28)'; ctx.beginPath(); [[-1.8, base], [1.8, base], [1.8, ft], [-1.8, ft]].forEach(([x, z], i) => { const p = P(x, 0, z); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; line([[-6, base], [6, base]]); line([[-1.8, base], [-1.8, ft], [1.8, ft], [1.8, base]]);
    const arc = []; for (let i = 0; i <= 24; i++) { const t = Math.PI * i / 24; arc.push([Math.cos(t) * 1.8, ft + Math.sin(t) * 1.8]); } line(arc);
    const arc3 = []; for (let i = 0; i <= 40; i++) { const t = Math.PI * i / 40; arc3.push([Math.cos(t) * 6.0, HP.HZ + Math.sin(t) * 6.0]); } line(arc3);
    return (hp.bk = { k, a, m, b, y: oy, men });
  }
  const hpBackOff = () => { const o = hp && hp.bk; if (o) { for (const c of [o.a, o.m, o.b]) c.width = c.height = 0; hp.bk = null; } };
  function hpDraw(G, el, hx) {
    const cv = hp.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const P = hpCam(W, H), now = performance.now();
    // 墙 + 观众
    const B = hpBack(W, H, dpr, P), cheer = hp.net && now - hp.net < 1200 ? 4 : 0.6; // 进球观众跳
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(B.a, 0, 0); for (const q of B.men) ctx.drawImage(B.m, q.x, q.y, q.w, q.h, q.x, q.y + Math.sin(now / 160 + q.f) * cheer * dpr, q.w, q.h); ctx.drawImage(B.b, 0, B.y); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const l0 = P(0, 1.25, -6.2), l1 = P(0, 0.75, -6.2); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = `900 ${Math.round((l1.y - l0.y) * 0.62)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const off = (now / 30) % 220; // LED 广告牌的字
    for (let x = -off; x < W + 220; x += 220) ctx.fillText('JK PARTY 🏀', x, (l0.y + l1.y) / 2);
    // 要排前后的东西：篮板、框后半、网、球、框前半
    const items = [];
    items.push({ z: HP.BZ - 0.01, f: () => hpBoard(ctx, P, hx) });
    const rimPts = []; for (let i = 0; i <= 36; i++) { const t = 2 * Math.PI * i / 36; rimPts.push({ x: hx + Math.cos(t) * HP.RR, z: HP.HZ + Math.sin(t) * HP.RR, t }); }
    const ns = hp.net ? Math.max(0, 1 - (now - hp.net) / 700) : 0, sway = Math.sin((now - hp.net) / 60) * ns;
    const netPt = (t, k) => { const rr = HP.RR * (1 - 0.42 * k + (ns > 0 ? 0.12 * ns * k : 0)), y = HP.RY - 0.45 * k - 0.12 * ns * k; return P(hx + Math.cos(t) * rr + sway * 0.03 * k, y, HP.HZ + Math.sin(t) * rr); };
    const drawNet = front => { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.3; for (let i = 0; i < 16; i++) { const t = 2 * Math.PI * i / 16; if ((Math.sin(t) > 0) !== front) continue; ctx.beginPath(); for (let k = 0; k <= 4; k++) { const p = netPt(t + (k % 2 ? 0.2 : 0), k / 4); k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); } for (const k of [0.33, 0.66, 1]) { ctx.beginPath(); let st = 0; for (let i = 0; i <= 32; i++) { const t = 2 * Math.PI * i / 32; if ((Math.sin(t) > 0) !== front) { st = 0; continue; } const p = netPt(t, k); st ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); st = 1; } ctx.stroke(); } };
    const drawRim = front => { ctx.strokeStyle = '#ff6a00'; ctx.lineWidth = Math.max(3, 0.035 * P(hx, HP.RY, HP.HZ).k); ctx.lineCap = 'round'; ctx.beginPath(); let st = 0; for (const q of rimPts) { if ((Math.sin(q.t) > 0) !== front) { st = 0; continue; } const p = P(q.x, HP.RY, q.z); st ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); st = 1; } ctx.stroke(); ctx.lineCap = 'butt'; };
    items.push({ z: HP.HZ - HP.RR * 0.6, f: () => { drawNet(false); drawRim(false); } });
    items.push({ z: HP.HZ + HP.RR * 0.6, f: () => { drawNet(true); drawRim(true); } });
    for (const b of hp.balls) {
      const s = P(b.x, 0.002, b.z); items.push({ z: -9, f: () => { ctx.fillStyle = `rgba(0,0,0,${Math.max(0.08, 0.35 - b.y * 0.07)})`; ctx.beginPath(); ctx.ellipse(s.x, s.y, HP.BR * s.k * (1 + b.y * 0.15), HP.BR * s.k * 0.35, 0, 0, 7); ctx.fill(); } });
      const fr = b.from && b.t < 0.2 ? b.from : null; // 刚出手：球从手上飞向真的位置
      items.push({ z: fr ? 99 : b.z, f: () => { const q = P(b.x, b.y, b.z); if (fr) { const e = b.t / 0.2, r = fr.r + (HP.BR * q.k - fr.r) * e; hpBallDraw(ctx, { x: fr.x + (q.x - fr.x) * e, y: fr.y + (q.y - fr.y) * e, k: r / HP.BR }, b.rot, HP.BR); } else hpBallDraw(ctx, q, b.rot, HP.BR); } });
    }
    const ready = G.ids.includes(me.id) && G.ph === 'play' && el >= 0 && el < HP.TIME && now >= hp.ready;
    items.sort((a, b) => a.z - b.z).forEach(i => i.f());
    if (G.ids.includes(me.id) && G.ph === 'play' && el < HP.TIME + 1) hpArm(ctx, W, H, now, ready);
    // 进球闪一下
    if (hp.net && now - hp.net < 260) { ctx.fillStyle = `rgba(255,230,120,${0.25 * (1 - (now - hp.net) / 260)})`; ctx.fillRect(0, 0, W, H); }
    hpHud(ctx, G, el, W, H, P, hx, ready);
  }
  // 第一人称的手：拿着球；认到手就跟着你的手动，出手后手腕压下去（gooseneck）。没镜头 / 滑手指也有一样的动作。
  function hpArm(ctx, W, H, now, ready) {
    const Hd = hp.hand, trk = Hd.st === 'ok' && Hd.x != null && now - Hd.seen < 500, since = now - hp.shotT, goose = Hd.ph === 'follow' || since < 650;
    let tx, ty, k;
    if (trk) { tx = W * (0.15 + 0.7 * Hd.x); ty = H * Math.min(0.95, Math.max(0.42, 0.52 + 0.8 * (Hd.y - 0.3))); k = Math.min(1.4, Math.max(0.75, (Hd.s || 0.22) / 0.22)); if (goose) ty -= H * 0.04; }
    else { const e = since < 650 ? Math.min(1, since / 140) : 0; tx = W * 0.56; ty = H * (0.86 - 0.3 * e); k = 1 + 0.1 * e; }
    const A = hp.arm || (hp.arm = { x: tx, y: ty, k }), q = trk ? 0.45 : 0.32; A.x += (tx - A.x) * q; A.y += (ty - A.y) * q; A.k += (k - A.k) * q;
    const R = Math.min(W, H * 0.6) * 0.085 * A.k, x = A.x, y = A.y, br = R * 1.55, bx = x, by = y - R * 1.3, hold = ready && !goose;
    hp.armBall = { x: bx, y: by, r: br };
    const SK = '#e9b48c', SD = '#a86b40', st = (pts, lw, c) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.stroke(); };
    const limb = (pts, lw) => { st(pts, lw * 1.18, SD); st(pts, lw, SK); };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // 投篮的手（右手）：肩膀在画面外右下，手肘往右下
    const wx = x + R * 0.1, wy = y + R * (goose ? 0.55 : 0.8), sx = W * 0.9, sy = H + R * 2.4, ex = (wx + sx) / 2 + R * 1.5, ey = (wy + sy) / 2 + R * 0.5;
    limb([[sx, sy], [ex, ey], [wx, wy]], R * 1.05);
    ctx.fillStyle = '#f76707'; ctx.beginPath(); ctx.arc(sx, sy, R * 1.9, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = R * 0.18; ctx.beginPath(); ctx.arc(sx, sy, R * 1.75, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    // 扶球的手（左手）
    const gx = bx - br * 0.95, gy = by + br * 0.1;
    if (hold) { limb([[W * 0.08, H + R * 2.4], [gx - R * 1.3, (gy + H) / 2 + R * 1.2], [gx - R * 0.05, gy + R * 0.75]], R * 0.95); ctx.fillStyle = '#f76707'; ctx.beginPath(); ctx.arc(W * 0.08, H + R * 2.4, R * 1.8, 0, 7); ctx.fill(); }
    if (hold) hpBallDraw(ctx, { x: bx, y: by + Math.sin(now / 300) * R * 0.03, k: br / HP.BR }, 0, HP.BR);
    const palm = (cx, cy, rx, ry) => { ctx.fillStyle = SD; ctx.beginPath(); ctx.ellipse(cx, cy, rx + R * 0.07, ry + R * 0.07, 0, 0, 7); ctx.fill(); ctx.fillStyle = SK; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill(); };
    const fw = R * 0.3;
    if (!goose) { // 手背 + 手指张开托着球
      [[-0.5, 0.6], [-0.17, 0.72], [0.17, 0.68], [0.5, 0.55]].forEach(([o, l]) => limb([[x + o * R, y - R * 0.35], [x + o * R * 1.45, y - R * 0.35 - l * R]], fw));
      limb([[x - R * 0.55, y + R * 0.1], [x - R * 1.05, y - R * 0.3]], fw * 1.1);
      palm(x, y, R * 0.7, R * 0.62);
      ctx.strokeStyle = 'rgba(120,70,40,.45)'; ctx.lineWidth = R * 0.06; [-0.5, -0.17, 0.17, 0.5].forEach(o => { ctx.beginPath(); ctx.arc(x + o * R, y - R * 0.38, R * 0.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }); // 指节
    } else { // 压腕：手背往前弯，手指垂下来
      palm(x, y - R * 0.05, R * 0.72, R * 0.62);
      [-0.45, -0.15, 0.15, 0.45].forEach((o, i) => { const fx0 = x + o * R, fy0 = y - R * 0.5; const cv = () => { ctx.beginPath(); ctx.moveTo(fx0, fy0); ctx.quadraticCurveTo(fx0 + o * R * 0.3, fy0 - R * 0.75, fx0 + o * R * 0.2 + R * 0.12, fy0 - R * (0.18 + (i === 1 || i === 2 ? 0 : 0.1))); ctx.stroke(); }; ctx.strokeStyle = SD; ctx.lineWidth = fw * 1.18; cv(); ctx.strokeStyle = SK; ctx.lineWidth = fw; cv(); });
      limb([[x - R * 0.55, y + R * 0.05], [x - R * 0.85, y - R * 0.35]], fw * 1.05);
      const fl = Hd.lastShot && now - Hd.lastShot.t < 900 ? Hd.lastShot.flick : 0;
      if (since < 650 && fl) { ctx.globalAlpha = 1 - since / 650; ctx.font = `${Math.round(R * 0.9)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('✨', x + R * 1.1, y - R * 1.3); ctx.globalAlpha = 1; }
    }
    if (hold) { // 左手贴在球左边
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(0.18); // 手掌贴球侧边，手指往上、稍微包着球
      [[-0.28, 0.62], [-0.05, 0.72], [0.18, 0.68], [0.38, 0.55]].forEach(([o, l]) => { ctx.strokeStyle = SD; ctx.lineWidth = fw * 1.1; const cv = () => { ctx.beginPath(); ctx.moveTo(o * R * 0.6, -R * 0.45); ctx.quadraticCurveTo(o * R * 0.6 - R * 0.05, -R * (0.45 + l * 0.7), o * R * 0.6 + R * 0.25, -R * (0.45 + l)); ctx.stroke(); }; cv(); ctx.strokeStyle = SK; ctx.lineWidth = fw * 0.92; cv(); });
      palm(0, 0, R * 0.38, R * 0.6); ctx.restore();
    }
    ctx.restore();
  }
  // 镜头小画面（左右反过来）：手机镜头一秒最多给 30 张，游戏一秒画 60 次，以前每次都把影片重新画一遍，灌篮一格里最花时间的就是这个。现在镜头真的有新的一张才画去小图，其他时候贴小图。
  function vidPip(ctx, v, x, y, w, h) {
    const z = ctx.getTransform().a || 1, W = Math.max(1, Math.round(w * z)), H = Math.max(1, Math.round(h * z)), now = performance.now(); let p = v.jkPip;
    if (!p) { p = v.jkPip = { c: document.createElement('canvas'), n: 1, t: 0, r: 0 }; if (v.requestVideoFrameCallback) { const f = () => { p.n = 1; p.r = performance.now(); if (v.srcObject && v.srcObject.active) v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); } }
    if (p.c.width !== W || p.c.height !== H) { p.c.width = W; p.c.height = H; p.n = 1; }
    if (p.n || (now - p.r > 250 && now - p.t >= 33)) { p.n = 0; p.t = now; const g = p.c.getContext('2d'); g.setTransform(-1, 0, 0, 1, W, 0); g.drawImage(v, 0, 0, W, H); } // 浏览器不会讲有没有新一张的：一秒最多画 30 次
    ctx.drawImage(p.c, x, y, w, h);
  }
  function hpBoard(ctx, P, hx) {
    const q = (x, y) => P(hx + x, y, HP.BZ), poly = (pts, fill, stroke, lw) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const p = q(x, y); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };
    const pole = P(hx, 0, HP.BZ - 1.1), top = P(hx, HP.BY0 + 0.2, HP.BZ - 1.1), arm = P(hx, HP.BY0 + 0.3, HP.BZ);
    ctx.strokeStyle = '#555c66'; ctx.lineWidth = Math.max(6, 0.16 * pole.k); ctx.beginPath(); ctx.moveTo(pole.x, pole.y); ctx.lineTo(top.x, top.y); ctx.lineTo(arm.x, arm.y); ctx.stroke();
    poly([[-HP.BW, HP.BY0], [HP.BW, HP.BY0], [HP.BW, HP.BY1], [-HP.BW, HP.BY1]], 'rgba(240,246,255,.9)', '#f8f9fa', 3);
    poly([[-0.3, HP.RY + 0.02], [0.3, HP.RY + 0.02], [0.3, HP.RY + 0.47], [-0.3, HP.RY + 0.47]], null, '#e03131', 3);
    const a = q(0, HP.RY), b = P(hx, HP.RY, HP.HZ - HP.RR); ctx.strokeStyle = '#ff6a00'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function hpBallDraw(ctx, p, rot, R) {
    const r = R * p.k; if (r < 1) return;
    const gr = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r); gr.addColorStop(0, '#ffb066'); gr.addColorStop(0.7, '#f07316'); gr.addColorStop(1, '#a8460a');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.clip(); ctx.translate(p.x, p.y); ctx.rotate(rot); ctx.strokeStyle = 'rgba(40,15,0,.75)'; ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-r * 0.95, 0, r * 0.55, r, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(r * 0.95, 0, r * 0.55, r, 0, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
    ctx.restore();
  }
  function hpHud(ctx, G, el, W, H, P, hx, ready) {
    const now = performance.now(), inG = G.ids.includes(me.id), left = Math.max(0, Math.ceil(HP.TIME - Math.max(0, el)));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // 时间（中间上面）+ 自己的分
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(W / 2 - 52, 8, 104, 42, 12); else ctx.rect(W / 2 - 52, 8, 104, 42); ctx.fill();
    ctx.font = '900 26px sans-serif'; ctx.fillStyle = left <= 10 && el >= 0 ? '#ff6b6b' : '#fff'; ctx.fillText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, W / 2, 30);
    if (inG) {
      const m = hp.my; ctx.textAlign = 'right'; ctx.font = '900 30px sans-serif'; ctx.fillStyle = '#ffd43b'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 5; ctx.fillText(m.pts, W - 14 - nzAt(1), 30);
      ctx.font = '800 12px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(`分 · 进 ${m.made}/${m.shots}`, W - 14 - nzAt(1), 56); if (m.streak >= 2) { ctx.fillStyle = '#ff922b'; ctx.font = '900 14px sans-serif'; ctx.fillText(`🔥 ×${m.streak}`, W - 14 - nzAt(1), 74); } ctx.shadowBlur = 0;
    }
    if (el >= HP.MOVE_AT && el < HP.TIME && el < HP.MOVE_AT + 2.5) { ctx.textAlign = 'center'; ctx.font = '900 20px sans-serif'; ctx.fillStyle = '#ffd43b'; ctx.fillText('⚠️ 篮框开始动了！', W / 2, 70); }
    // 镜头小画面 + 认手
    if (hp.video && hp.video.readyState >= 2 && hp.video.videoWidth) {
      const vw = 100, vh = 75, vx = 10 + nzAt(0), vy = 10, v = hp.video;
      vidPip(ctx, v, vx, vy, vw, vh);
      const ph = hp.hand.ph, col = ph === 'push' || ph === 'follow' ? '#ff922b' : ph === 'set' ? '#4dabf7' : hp.hand.st === 'ok' ? '#2ecc71' : '#f6c344';
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(vx, vy, vw, vh);
      const L = hp.hand.lm; if (hp.hand.st === 'ok' && L) { // 整只手的骨架
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); for (const [i, j] of HP_CONN) { ctx.moveTo(vx + L[i].x * vw, vy + L[i].y * vh); ctx.lineTo(vx + L[j].x * vw, vy + L[j].y * vh); } ctx.stroke();
        ctx.fillStyle = '#fff'; for (const i of [4, 8, 12, 16, 20]) { ctx.beginPath(); ctx.arc(vx + L[i].x * vw, vy + L[i].y * vh, 2, 0, 7); ctx.fill(); } ctx.lineCap = 'butt';
      }
    }
    if (inG && G.ph === 'play' && el < HP.TIME) {
      const hs = { ok: '✋ 认到手', look: '✋ 手举到镜头前', load: '⏳ 载入认手…', cam: '📷 等镜头…', nocam: '📷 没有镜头', nohand: '📷 认不了手' }[hp.hand.st] || '', handOk = hp.hand.st === 'ok' || hp.hand.st === 'look';
      ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 5; ctx.fillStyle = '#fff';
      if (hs && hp.video) { ctx.textAlign = 'left'; ctx.font = '800 12px sans-serif'; ctx.fillText(hs, 10 + nzAt(0), 98); }
      ctx.shadowBlur = 0;
      if (handOk) { // 三步：举起来停一下 → 往上推 → 手腕压
        const ph = hp.hand.ph, cur = hp.hand.st !== 'ok' ? -1 : ph === 'set' ? 1 : ph === 'push' || ph === 'follow' ? 2 : 0, steps = ['✋ 举手停一下', '⬆️ 往上推', '👌 手腕往下压'], bw = Math.min(118, (W - 24) / 3 - 4);
        ctx.font = '800 12px sans-serif'; ctx.textAlign = 'center';
        steps.forEach((t, i) => { const cx = W / 2 + (i - 1) * (bw + 6), on = i === cur; ctx.fillStyle = on ? (i === 2 ? '#ff922b' : i === 1 ? '#4dabf7' : '#2ecc71') : 'rgba(0,0,0,.55)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - bw / 2, H - 38, bw, 28, 14); else ctx.rect(cx - bw / 2, H - 38, bw, 28); ctx.fill(); ctx.fillStyle = on ? '#111' : '#fff'; ctx.fillText(t, cx, H - 24); });
        if (hp.my.shots === 0) { ctx.font = '800 13px sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 5; ctx.fillText('像真的投篮：举起来、推出去、手腕压下', W / 2, H - 50); ctx.shadowBlur = 0; }
      } else { ctx.textAlign = 'center'; ctx.font = '800 15px sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 5; ctx.fillText('👆 手指往上滑 = 投篮', W / 2, H - 18); ctx.shadowBlur = 0; }
      if (ready && hp.my.shots === 0 && el >= 0 && !handOk && hp.armBall) { const p = hp.armBall, t = (now / 900) % 1; ctx.globalAlpha = 1 - t; ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👆', p.x + 30, p.y + 30 - t * 120); ctx.globalAlpha = 1; }
    }
    // 浮起来的字
    hp.pops = hp.pops.filter(q => now - q.at < 1400);
    for (const q of hp.pops) { const t = (now - q.at) / 1400, p = P(hx, HP.RY - 1.05, HP.HZ); ctx.globalAlpha = Math.min(1, 2.2 - t * 2.2); ctx.textAlign = 'center'; ctx.font = `900 ${q.big ? 30 : 20}px sans-serif`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const y = p.y - t * 40; ctx.strokeText(q.txt, W / 2, y); ctx.fillStyle = q.c; ctx.fillText(q.txt, W / 2, y); }
    ctx.globalAlpha = 1;
    if (el < 0) { ctx.textAlign = 'center'; ctx.font = '900 90px sans-serif'; ctx.fillStyle = '#ffd43b'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(Math.ceil(-el), W / 2, H * 0.45); ctx.fillText(Math.ceil(-el), W / 2, H * 0.45); }
    else if (el >= HP.TIME && G.ph === 'play') { ctx.textAlign = 'center'; ctx.font = '900 44px sans-serif'; ctx.fillStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText('⏰ 时间到', W / 2, H * 0.45); ctx.fillText('⏰ 时间到', W / 2, H * 0.45); }
  }
  // 手指往上滑：最后 120ms 的速度 → 力；方向 → 左右
  function hpSwipeBind(c) {
    c.style.pointerEvents = 'auto';
    c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} hp.sw = { pts: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] }; };
    c.onpointermove = e => { if (!hp || !hp.sw) return; hp.sw.pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); if (hp.sw.pts.length > 40) hp.sw.pts.shift(); };
    c.onpointerup = c.onpointercancel = e => {
      if (!hp || !hp.sw) return; const pts = hp.sw.pts; hp.sw = null; pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      const H = c.clientHeight || 600, end = pts[pts.length - 1], first = pts[0], ref = pts.find(p => end.t - p.t <= 120) || first;
      const dy = first.y - end.y; if (dy < H * 0.06) return; // 太短 / 往下 = 不算
      const dt = Math.max(16, end.t - ref.t) / 1000, up = (ref.y - end.y) / H / dt, dx = end.x - first.x;
      hpShoot(up / HP.SWIPE, Math.atan2(dx, dy) * 180 / Math.PI, 'swipe');
    };
  }
  GAMES.hoop = {
    icon: '🏀', name: '手势投篮', sub: '对着镜头做真的投篮动作', tags: ['动作', '派对'], color: '#f76707', min: 1, max: 12, chips: false, full: true, fresh: 3,
    how: '每个人对着自己的篮框投，60 秒内分数最高的赢。开前置镜头，像真的投篮一样：手举起来停一下 → 往上推出去 → 手腕往下压。推的速度 = 力，往哪边推 = 方向；有压手腕会比较准。没有镜头就用手指往上滑。太大力、太小力、偏左偏右都不会进。进球 2 分，空心再 +1，连进 3 球起每球再 +1 🔥。最后 20 秒篮框会左右动！大家的分数一直在下面看得到。',
    settings() { return '<p class="hint">第一次要下载认手的模型（约 8MB），等几秒；认不到手也可以手指往上滑。手机立起来放远一点，让镜头看到你的手。一个人也可以玩（电脑陪你比）。</p>'; },
    start(st, ids) {
      ids = ids.slice(); let k = 0;
      if (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', pts: {}, made: {}, best: {}, rank: [], t0: Date.now() };
    },
    view: st => st.g, stop: hpStop,
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', camOn = !hp || hp.camOn, pts = g.pts || {}, made = g.made || {};
      const order = g.ids.slice().sort((a, b) => ((pts[b] || 0) - (pts[a] || 0)) || ((made[b] || 0) - (made[a] || 0)));
      const end = done ? `<div class="endcard"><h3>🏆 ${esc(pname(g.rank[0]))} 投最多</h3><div class="sub">60 秒 · 进球 2 分、空心 +1、连进 +1</div>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><span class="hp-st">🏀 ${made[id] || 0}${(g.best || {})[id] >= 3 ? ` · 🔥${g.best[id]}` : ''}</span><b>${pts[id] || 0} 分</b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="hpAgain">再来一局</button><button class="btn" id="hpLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const chips = order.map((id, i) => `<span class="hp-chip ${id === V.you ? 'me' : ''}" data-hp="${esc(id)}"><i>${i + 1}</i>${esc(pchar(id) || '')}<em>${esc(id === V.you ? '你' : pname(id))}</em><b>${pts[id] || 0}</b></span>`).join('');
      return {
        html: `<div class="cv" id="hpcv">${end}</div>${!done ? `<div class="hp-bar"><div class="hp-chips">${chips}</div>${inG ? `<button class="btn" id="hpCam">${camOn ? '📷 关' : '📷 开'}</button>` : ''}</div>` : ''}`,
        bind() {
          const s = hpSetup(V), cv = $('#hpcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          if (inG && !done && !s.camAsk) { s.camAsk = 1; hpCamOn(); }
          on('hpAgain', lobby.start); on('hpLobby', lobby.toLobby);
          const cam = $('#hpCam'); if (cam) cam.onclick = () => { s.camOn = !s.camOn; store.set('pg.cam', s.camOn); if (s.camOn) hpCamOn(); else hpCamOff(); render(true); };
          if (inG && !done) hpSwipeBind(s.canvas); else s.canvas.style.pointerEvents = 'none';
          for (const id of g.ids) { const p = pts[id] || 0; if (s.seenPts[id] != null && p > s.seenPts[id] && id !== V.you) { const el = document.querySelector(`.hp-chip[data-hp="${CSS.escape(id)}"]`); if (el) { el.classList.add('up'); fx.pop(el, '+' + (p - s.seenPts[id])); } } s.seenPts[id] = p; }
          if (done && fx.once('hpdone:' + g.seed)) g.rank[0] === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };
