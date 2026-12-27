  // ═════════ ⛹️ 街球单挑（2026-12-16 加）═════════
  // 每个人在自己手机上跟电脑防守者单挑，90 秒拿最多分的赢（大家的分数在下面看得到）。全部用镜头认手，没有摇杆：
  //  · 手上下拍 = 运球往前走（拍一下走一步）；手在画面往左 / 右 = 人往左 / 右走
  //  · 手快快往旁边甩 = 胯下换手；防守的人在面前时会被晃倒 💥（之后进球多 1 分，灌篮多 2 分）
  //  · 停下来举手停一下 → 往上推 = 跳投（推的速度 = 力，往哪边 = 方向，压手腕比较准）；在篮下推 = 灌篮 🔥
  //  · 被防守的人挡住太久会被抄走；一个回合 10 秒没出手也换球
  // 没镜头：点一下 = 运一下（点左边 / 右边 = 往那边走）、左右滑 = 胯下、往上滑 = 投 / 灌。电脑键盘：↑ 运球、← → 胯下、空白键投。
  // 每个人自己算自己的回合（不广播位置），得分 save 到 st.g.pts；房主管时间到、排名；一个人玩加一个电脑。
  // 认手重用 g_pong.js 的 pqLoadVision、g_hoop.js 的 hpFeat / hpFlick / HP_CONN / hpBallDraw。
  const DK = { TIME: 90, Z0: 7.4, RY: 3.05, RR: 0.23, BZ: -0.38, DUNK: 1.9, THREE: 6.75, STEP: 0.62, XMAX: 3.2, GAP: 1.1, DSPD: 1.9, XO_V: 1.7, XO_CD: 550, JUKE: 1.3, BREAK: 1.75, FALL: 1.9, STUCK: 2.6, CLOCK: 10, DRIB: 0.05, GROW: 2.5, PUSH0: 1.0, HAND: 1.9, SWIPE: 2.0, SETMIN: 200, FOLLOW: 230, RESET: 1500, FK: 2.2, CY: 0.36 };
  let dk = null;
  function dkStop() { if (!dk) return; cancelAnimationFrame(dk.raf); window.removeEventListener('keydown', dk.kd); if (dk.stream) dk.stream.getTracks().forEach(t => t.stop()); dk = null; }
  function dkSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (dk && dk.key === key) return dk; dkStop();
    dk = { key, seed: g.seed, canvas: document.createElement('canvas'), last: performance.now(), lv: 0, rnd: Math.random, my: { pts: (g.pts || {})[me.id] || 0, made: (g.made || {})[me.id] || 0, shots: 0, dunks: (g.dunks || {})[me.id] || 0, breaks: (g.breaks || {})[me.id] || 0, streak: 0, best: 0 }, pops: [], shake: 0, flash: 0, rimBend: 0, net: 0, ball: null, cam: null,
      hand: { st: 'off', ph: 'idle', hist: [], set: null, push: null, fol: null, cd: 0, x: null, y: null, s: 0, lm: null, seen: 0, xoT: 0, dr: { dir: -1, ext: null, top: null, bot: null } },
      video: null, stream: null, hl: null, detT: 0, camOn: store.get('pg.cam', true) !== false, bots: {}, ended: 0, sw: null, seenPts: {}, tickS: -1 };
    dkNew(performance.now(), 1);
    dk.kd = e => { const k = e.key; if (e.repeat) return; if (k === 'ArrowUp' || k === 'w') { e.preventDefault(); dkBounce(performance.now()); } else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); dkCross(k === 'ArrowLeft' ? -1 : 1, performance.now()); } else if (k === ' ') { e.preventDefault(); dkShoot(1 + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 8, 'key'); } };
    window.addEventListener('keydown', dk.kd);
    const loop = () => { if (!dk || dk.key !== key) return; dkFrame(); dk.raf = requestAnimationFrame(loop); }; dk.raf = requestAnimationFrame(loop);
    return dk;
  }
  const dkEl = G => fx.tk('dunk:' + G.seed) / 1000 - 3.2;
  const dkG = () => S && S.phase === 'play' && S.game === 'dunk' && S.g;
  const dkLive = () => { const G = dkG(); if (!G || !dk || G.ph !== 'play' || !G.ids.includes(me.id)) return false; const el = dkEl(G); return el >= 0 && el < DK.TIME && dk.pos.ph === 'live'; };
  // 新的一个回合：人在三分线外，防守的人在前面
  function dkNew(now, first) {
    if (!first) dk.lv++;
    const x = (Math.random() - 0.5) * 1.6;
    dk.pl = { x, z: DK.Z0, goal: DK.Z0, tx: x, y: 0, hand: 1, xoT: -1e9, xoDir: 0, dribT: -1e9, jv: 0, jT: 0 };
    dk.df = { x: x * 0.6, z: DK.Z0 - 2.6, fall: 0, fdir: 1, lunge: 0, upT: 0 };
    dk.pos = { ph: 'live', t0: now, broke: 0, stuck: 0, hintT: 0 };
    dk.ball = null; dk.dunk = null;
  }
  function dkPop(txt, c, big) { dk.pops.push({ txt, c: c || '#fff', at: performance.now(), big: big ? 1 : 0 }); }
  const dkFront = () => { const p = dk.pl, d = dk.df; return d.fall <= 0 && d.z < p.z + 0.2 && Math.hypot(d.x - p.x, d.z - p.z) < DK.BREAK; };
  const dkContest = () => { const p = dk.pl, d = dk.df; return d.fall <= 0 && !(d.upT && performance.now() - d.upT < 2500) && d.z < p.z + 0.35 && Math.hypot(d.x - p.x, d.z - p.z) < 1.3; };
  // ── 动作 ──
  function dkBounce(now) { // 运一下球 = 往前一步
    if (!dkLive()) return false; const p = dk.pl; p.dribT = now; p.goal = Math.max(0.55, Math.min(p.goal, p.z) - DK.STEP); sfx.tap(); return true;
  }
  function dkCross(dir, now) { // 胯下换手：人往那边闪；防守的人在面前就被晃倒
    if (!dkLive()) return false; const p = dk.pl, d = dk.df; if (now - p.xoT < DK.XO_CD) return false;
    p.xoT = now; p.xoDir = dir; p.hand = dir; p.jv = dir * 5.2; p.jT = now + 260; p.tx = clamp(p.x + dir * DK.JUKE, -DK.XMAX, DK.XMAX);
    if (dkFront()) {
      d.fall = DK.FALL; d.fdir = -dir; d.lunge = -dir; dk.pos.broke = 1; dk.pos.stuck = 0; dk.my.breaks++; dk.shake = 0.7; dk.flash = now;
      dkPop('💥 晃倒了！', '#ffd43b', 1); sfx.boom(); fx.vib([40, 30, 80]);
    } else { dkPop('🔀 胯下', '#a5d8ff'); sfx.whoosh(); }
    return true;
  }
  const dkDist = () => Math.hypot(dk.pl.x, dk.pl.z);
  // 出手：r 力（1 刚好）、a 方向（度）、by：'hand' / 'swipe' / 'key' / 'test'。在篮下 = 灌篮
  function dkShoot(r, a, by, flick) {
    if (!dkLive()) return null; const now = performance.now(), p = dk.pl, dist = dkDist(); dk.my.shots++; dk.shotT = now;
    if (dist < DK.DUNK) { // 灌篮
      const blocked = dkContest() && dk.df.z < p.z && dk.rnd() < 0.4;
      dk.pos.ph = 'dunk'; dk.dunk = { t0: now, x0: p.x, z0: p.z, blocked, done: 0 }; sfx.whoosh(); return { dunk: 1, blocked };
    }
    if (flick) { r = 1 + (r - 1) * 0.6; a *= 0.6; }
    const three = dist >= DK.THREE - 0.05, tolP = 0.3 - dist * 0.012, tolA = 12 - dist * 0.55, e = r - 1, cont = dkContest();
    const good = Math.abs(e) <= tolP && Math.abs(a) <= tolA, make = good && (!cont || dk.rnd() < 0.45);
    const side = Math.abs(a) > tolA ? (a > 0 ? '偏右' : '偏左') : '', pw = Math.abs(e) > tolP ? (e > 0 ? '太大力' : '太小力') : '';
    const T = 0.6 + dist * 0.06, hx = p.x + 0.3 * p.hand;
    const end = make ? { x: 0, z: 0 } : { x: clamp(a / 25, -0.6, 0.6) * (side ? 1 : 0.35) + (side ? 0 : (Math.random() - 0.5) * 0.3), z: pw === '太大力' ? -0.3 : pw === '太小力' ? 0.32 : (Math.random() < 0.5 ? -0.24 : 0.24) };
    dk.ball = { t: 0, T, x0: hx, y0: 2.5, z0: p.z - 0.2, x1: end.x, z1: end.z, h: 1.1 + dist * 0.18, make, three, cont, why: [side, pw].filter(Boolean).join('、') || (cont ? '被干扰' : '差一点'), by, flick: !!flick, rot: 0, after: null };
    dk.pos.ph = 'shot'; sfx.whoosh(); return dk.ball;
  }
  function dkScore(pts, txt, c, big) {
    const m = dk.my, G = dkG(); m.streak++; m.made++; m.best = Math.max(m.best, m.streak);
    if (m.streak >= 3) { pts++; txt += ` 🔥${m.streak} 连进`; }
    m.pts += pts; dkPop(`${txt} +${pts}`, c, big); dk.net = performance.now();
    if (!G) return; const seed = G.seed, mine = { pts: m.pts, made: m.made, dunks: m.dunks, breaks: m.breaks };
    saveSure(st => { const g = st.g; if (!g || g.ph !== 'play' || g.seed !== seed) return false; const id = me.id; if ((g.pts[id] || 0) >= mine.pts) return false; g.pts[id] = mine.pts; g.made[id] = mine.made; g.dunks[id] = mine.dunks; g.breaks[id] = mine.breaks; });
  }
  function dkEndPos(now, txt, c) { if (txt) dkPop(txt, c || '#ced4da'); dk.pos.ph = 'done'; dk.pos.next = now + DK.RESET; }
  function dkMiss(now, txt) { dk.my.streak = 0; dkEndPos(now, txt); }
  // ── 认手（每 40ms）──
  async function dkCamOn() {
    if (!dk || dk.stream || !dk.camOn) return; const k = dk.key;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { dk.hand.st = 'nocam'; return; }
    dk.hand.st = 'cam';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
      if (!dk || dk.key !== k || !dk.camOn) { s.getTracks().forEach(t => t.stop()); return; }
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); v.srcObject = s; v.play().catch(() => {});
      dk.stream = s; dk.video = v; dk.hand.st = 'load';
    } catch { if (dk && dk.key === k) dk.hand.st = 'nocam'; return; }
    try { if (typeof pqLoadVision !== 'function') throw 0; const hl = await pqLoadVision(); if (!dk || dk.key !== k) return; dk.hl = hl; dk.hand.st = 'look'; }
    catch { if (dk && dk.key === k) dk.hand.st = 'nohand'; }
  }
  function dkCamOff() { if (!dk) return; if (dk.stream) dk.stream.getTracks().forEach(t => t.stop()); dk.stream = null; dk.video = null; dk.hl = null; dk.hand.st = 'off'; }
  function dkDetect(now) {
    const v = dk.video; if (!dk.hl || !v || v.readyState < 2 || now - dk.detT < 40) return; dk.detT = now;
    let r; try { r = dk.hl.detectForVideo(v, now); } catch { return; } if (!r) return; if (r.t) now = r.t;
    const lm = r.landmarks && r.landmarks[0]; dkHandLm(now, lm && lm.length >= 21 ? lm : null, (v.videoWidth / v.videoHeight) || 4 / 3);
  }
  // 手上下拍：往下到底、再往上，一下算一个运球（幅度至少 DK.DRIB）
  function dkDrib(H, y, t) {
    const d = H.dr; if (d.ext == null) { d.ext = y; d.top = y; d.dir = -1; return; }
    if (d.dir < 0) { if (y < d.ext) d.ext = y; else if (y - d.ext > 0.025) { d.top = d.ext; d.dir = 1; d.ext = y; } }
    else if (y > d.ext) d.ext = y;
    else if (d.ext - y > 0.025) { if (d.ext - d.top >= DK.DRIB) { d.bot = d.ext; dkBounce(t); } d.dir = -1; d.ext = y; }
  }
  function dkHandLm(t, lm, asp = 4 / 3) {
    const H = dk.hand;
    if (!lm) { if (H.ph === 'push') dkHandRelease(t, 0); else if (H.ph === 'follow') dkHandFire(t, 0); if (t - H.seen > 400) { H.ph = 'idle'; H.set = null; H.dr.ext = null; } if (t - H.seen > 600) H.st = 'look'; return; }
    const f = hpFeat(lm, asp); H.seen = t; H.st = 'ok'; H.x = f.x; H.y = f.y; H.s = f.s; H.lm = f.P;
    H.hist.push({ t, x: f.x, y: f.y, s: f.s }); while (H.hist.length && t - H.hist[0].t > 700) H.hist.shift();
    const ref = H.hist.find(p => t - p.t <= 130) || H.hist[0], dt = (t - ref.t) / 1000, ok = dt >= 0.03;
    const vx = ok ? (f.x - ref.x) / dt : 0, vy = ok ? (f.y - ref.y) / dt : 0, sp = ok ? -vy + DK.GROW * (f.s - ref.s) / dt : 0;
    if (dkLive()) dk.pl.tx = clamp((f.x - 0.5) / 0.3, -1, 1) * DK.XMAX; // 手在画面左右 = 人在球场左右
    if (H.ph === 'follow') { if (hpFlick(H, f)) dkHandFire(t, 1); return; }
    if (H.ph === 'push') {
      const p = H.push; p.last = f; if (sp > p.peak) p.peak = sp;
      if (t - p.t0 > 80 && hpFlick(H, f)) return dkHandRelease(t, 1);
      if (sp < p.peak * 0.35 || p.y0 - f.y > 0.5 || t - p.t0 > 500) dkHandRelease(t, 0);
      return;
    }
    if (t < H.cd) { H.ph = 'idle'; H.set = null; return; }
    // 胯下：快快往旁边甩（横的比直的快很多）
    if (ok && Math.abs(vx) > DK.XO_V && Math.abs(vx) > 1.6 * Math.abs(vy) && t - H.xoT > DK.XO_CD) { H.xoT = t; H.ph = 'idle'; H.set = null; H.dr.ext = null; dkCross(Math.sign(vx), t); return; }
    dkDrib(H, f.y, t);
    // 停住 = 准备投（跟投篮游戏一样，但要停够 DK.SETMIN，运球中间顿一下不会变投篮）
    const n = H.hist.length, iv = n > 1 ? (t - H.hist[Math.max(0, n - 4)].t) / Math.min(3, n - 1) : 40, win = Math.min(350, Math.max(120, iv * 2.2));
    const w = H.hist.filter(p => t - p.t <= win), still = w.length >= 2 && t - w[0].t >= win * 0.6 && w.every(p => Math.hypot(p.x - f.x, p.y - f.y) < 0.04);
    if (still) { if (H.ph !== 'set') { H.ph = 'set'; H.setT = t; } H.set = { t, x: f.x, y: f.y, s: f.s, dirY: f.dirY, L: f.L }; return; }
    // 停完马上往上推才算（停不够久 / 停完先做别的 = 不投，运球顿一下不会变投篮）
    if (H.ph === 'set' && H.set && t - H.set.t > 220) { H.ph = 'idle'; H.set = null; }
    if (H.ph === 'set' && sp > DK.PUSH0) { const s0 = H.set; if (s0.t - H.setT < DK.SETMIN) { H.ph = 'idle'; H.set = null; return; } H.ph = 'push'; H.push = { t0: t, x0: s0.x, y0: s0.y, s0: s0.s, peak: sp, last: f }; }
  }
  function dkHandRelease(t, flick) {
    const H = dk.hand, p = H.push; H.push = null; if (!p) { H.ph = 'idle'; return; }
    const l = p.last, du = (p.y0 - l.y) + DK.GROW * (l.s - p.s0), dx = l.x - p.x0;
    if (du < 0.1) { H.ph = 'idle'; return; }
    H.fol = { t, r: p.peak / DK.HAND, a: Math.atan2(dx, du) * 180 / Math.PI * 1.1 }; H.ph = 'follow';
    if (flick || dkDist() < DK.DUNK) dkHandFire(t, flick); // 篮下不用等压腕，直接灌
  }
  function dkHandFire(t, flick) {
    const H = dk.hand, f = H.fol; H.fol = null; H.ph = 'idle'; H.set = null; H.dr.ext = null; if (!f) return;
    H.cd = t + 700; H.lastShot = { r: f.r, a: f.a, t, flick: !!flick }; dkShoot(f.r, f.a, 'hand', !!flick);
  }
  // ── 每一格 ──
  function dkFrame() {
    const G = dkG(); if (!G || !dk) return;
    const now = performance.now(), dt = Math.min(0.05, (now - dk.last) / 1000); dk.last = now;
    const el = dkEl(G), inG = G.ids.includes(me.id), run = el >= 0 && el < DK.TIME && G.ph === 'play';
    if (inG && G.ph === 'play') { dkDetect(now); const Hd = dk.hand; if (Hd.ph === 'follow' && Hd.fol && now - Hd.fol.t > DK.FOLLOW) dkHandFire(now, 0); }
    if (inG && run) dkSim(now, dt);
    dk.shake = Math.max(0, dk.shake - dt * 1.6); dk.rimBend = Math.max(0, dk.rimBend - dt * 2.2);
    if (run && el > DK.TIME - 10) { const s = Math.ceil(DK.TIME - el); if (s !== dk.tickS) { dk.tickS = s; sfx.tick(); } }
    if (role === 'host' && G.ph === 'play') {
      if (run) for (const id of G.ids) if (isBot(id)) dkBot(G, id, now);
      if (el > DK.TIME + 2 && !dk.ended) {
        dk.ended = 1; const seed = G.seed;
        saveSure(st => { const g = st.g; if (!g || g.ph !== 'play' || g.seed !== seed) return false; g.ph = 'over'; g.rank = g.ids.slice().sort((a, b) => ((g.pts[b] || 0) - (g.pts[a] || 0)) || ((g.made[b] || 0) - (g.made[a] || 0))); award(st, g.rank.filter(id => (g.pts[id] || 0) > 0)); }, () => role === 'host').then(() => { if (dk && dk.seed === seed) dk.ended = 0; }); // 中间换过房主又换回来：还可以再结束一次
      }
    }
    dkDraw(G, el);
  }
  function dkSim(now, dt) {
    const p = dk.pl, d = dk.df, pos = dk.pos;
    if (pos.ph === 'done') { if (now >= pos.next) dkNew(now); return; }
    // 人：左右跟着手，胯下时快闪；往前走到 goal
    if (now < p.jT) p.x += p.jv * dt; else { const dx = p.tx - p.x; p.x += Math.sign(dx) * Math.min(Math.abs(dx), 3.2 * dt); }
    p.x = clamp(p.x, -DK.XMAX, DK.XMAX);
    if (pos.ph === 'live') {
      const block = d.fall <= 0 && !(d.upT && now - d.upT < 2500) && d.z < p.z && Math.abs(d.x - p.x) < 0.75 && p.z - d.z < 1.0;
      if (block) { p.goal = Math.max(p.goal, d.z + 0.95); if (now - p.dribT < 450) { pos.stuck += dt; if (now - pos.hintT > 1800) { pos.hintT = now; dkPop('🛑 被挡住了！手快快往旁边甩 = 胯下', '#ffa8a8'); } } }
      else pos.stuck = Math.max(0, pos.stuck - dt * 0.5);
      if (p.z > p.goal) p.z = Math.max(p.goal, p.z - 3.2 * dt);
      if (pos.stuck > DK.STUCK) { dkMiss(now, '🫳 被抄走了！'); sfx.lose(); return; }
      if (now - pos.t0 > DK.CLOCK * 1000) { dkMiss(now, '⏰ 10 秒没出手，换球'); return; }
    }
    // 防守：站在人和篮框中间、跟着左右；倒了就躺一下，起来再追
    if (d.fall > 0) { d.fall -= dt; if (d.fall <= 0) d.upT = now; }
    else if (pos.ph === 'live' || pos.ph === 'shot') {
      const spd = Math.min(3.4, DK.DSPD + 0.18 * dk.lv) * (d.upT && now - d.upT < 3000 ? 0.75 : 1);
      const tz = Math.max(0.35, Math.min(p.z - DK.GAP, 5.0 + 0.2 * Math.min(dk.lv, 8))), /* 防守站在罚球线附近等你，越后面站越前 */ tx = p.x * 0.85, dx = tx - d.x, dz = tz - d.z, L = Math.hypot(dx, dz);
      // 往后退（往篮框）很慢 = 站得住，你要用胯下晃过他；往前 / 左右就正常追
      const hold = d.z < p.z && p.z - d.z < 1.3 ? 0 : d.z < p.z ? 0.6 : 0.35; // 人贴在面前 = 站死不退；被过了只能慢慢追
      if (L > 0.01) { const m = Math.min(L, spd * dt); d.x += dx / L * m; d.z += dz < 0 ? Math.max(dz, -hold * dt) : dz / L * m; }
      if (pos.ph === 'shot' && dk.ball && dk.ball.t < 0.25 && dk.ball.cont) d.jump = now;
    }
    // 投出去的球
    const b = dk.ball;
    if (b && pos.ph === 'shot') {
      b.t += dt; b.rot += dt * 9;
      if (!b.after && b.t >= b.T) {
        if (b.make) { b.after = { t: 0, x: 0, y: DK.RY, z: 0, vx: 0, vy: -1.5, vz: 0.2 }; sfx.big(); fx.vib(40); dkScore((b.three ? 3 : 2) + (pos.broke ? 1 : 0), b.three ? '🎯 三分！' : pos.broke ? '💥 晃倒再进' : '🏀 进了', b.three ? '#ffe066' : '#fff', 1); if (b.three) fx.confetti(30); }
        else { b.after = { t: 0, x: b.x1, y: DK.RY, z: b.z1, vx: b.x1 * 4 + (Math.random() - 0.5), vy: 2.4, vz: b.z1 > 0 ? 3 : -1.2 }; sfx.hit(); dk.my.streak = 0; dkPop(`😩 没进 · ${b.why}${b.by === 'hand' && !b.flick ? '（投完手腕压一下会更准）' : ''}`, '#ced4da'); }
      }
      if (b.after) { const a = b.after; a.t += dt; a.vy -= 9.8 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; if (a.y < 0.12) { a.y = 0.12; a.vy = Math.abs(a.vy) * 0.5; } if (a.t > 0.9) dkEndPos(now); }
    }
    // 灌篮：起跳飞到框 → 0.45 秒扣下去 → 挂一下 → 落地
    const D = dk.dunk;
    if (D && pos.ph === 'dunk') {
      const t = (now - D.t0) / 1000, e = Math.min(1, t / 0.45), ez = 1 - (1 - e) * (1 - e);
      p.x = D.x0 + (0 - D.x0) * ez; p.z = D.z0 + (0.5 - D.z0) * ez; p.y = t < 0.45 ? 1.15 * Math.sin(e * Math.PI / 2) : t < 0.85 ? 1.05 : Math.max(0, 1.05 - (t - 0.85) * 5);
      if (t >= 0.45 && !D.done) {
        D.done = 1;
        if (D.blocked) { dkMiss(now, ''); dk.pos.ph = 'dunk'; dk.pos.next = now + DK.RESET + 500; dkPop('🖐️ 被盖火锅！', '#fff', 1); sfx.boom(); d.jump = now; dk.shake = 0.5; D.ball = { x: 0, y: DK.RY + 0.2, z: 0.3, vx: (Math.random() - 0.5) * 4, vy: 3, vz: 4 }; }
        else { dk.my.dunks++; dk.shake = 1; dk.flash = now; dk.rimBend = 1; fx.vib([80, 40, 120]); sfx.boom(); sfx.big(); fx.confetti(60); dkScore(2 + (pos.broke ? 2 : 0), pos.broke ? '💥 晃倒暴扣！' : '🔥 灌篮！', '#ff922b', 1); }
      }
      if (D.ball) { const a = D.ball; a.vy -= 9.8 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; if (a.y < 0.12) { a.y = 0.12; a.vy = Math.abs(a.vy) * 0.5; } }
      if (t > 1.15) { p.y = 0; if (D.blocked) { if (now >= dk.pos.next) dkNew(now); } else dkEndPos(now); }
    }
  }
  function dkBot(G, id, now) { // 电脑：每 3.5–6 秒一个回合，0 / 2 / 3 / 4 分
    const bt = dk.bots[id] || (dk.bots[id] = { next: now + 3000, pts: 0, made: 0 }), p0 = G.pts[id] || 0; if (now < bt.next) return;
    if (p0 > bt.pts) { bt.pts = p0; bt.made = G.made[id] || 0; } // 半路接手当房主：接着原本的分数算
    bt.next = now + 3500 + Math.random() * 2500; const r = Math.random(); if (r < 0.45) return;
    bt.made++; bt.pts += r < 0.75 ? 2 : r < 0.9 ? 3 : 4;
    const seed = G.seed, v = { ...bt };
    save(st => { const g = st.g; if (!g || g.ph !== 'play' || g.seed !== seed) return false; g.pts[id] = v.pts; g.made[id] = v.made; });
  }
  // ── 画：人后面的第三人称镜头（自己做透视）──
  function dkProj(c, tg, W, H) {
    let fx_ = tg.x - c.x, fy = tg.y - c.y, fz = tg.z - c.z; const fl = Math.hypot(fx_, fy, fz); fx_ /= fl; fy /= fl; fz /= fl;
    const rx = -fz, rz = fx_, rl = Math.hypot(rx, rz), Rx = rx / rl, Rz = rz / rl, ux = -Rz * fy, uy = Rz * fx_ - Rx * fz, uz = Rx * fy;
    const F = Math.min(H * 1.45, W * DK.FK), cy = H * DK.CY;
    return (x, y, z) => { const dx = x - c.x, dy = y - c.y, dz = z - c.z, zc = dx * fx_ + dy * fy + dz * fz, xc = dx * Rx + dz * Rz, yc = dx * ux + dy * uy + dz * uz, k = F / Math.max(0.2, zc); return { x: W / 2 + xc * k, y: cy - yc * k, k, zc }; };
  }
  function dkBallPos(now) { // 手上的球（世界座标）
    const p = dk.pl, Hd = dk.hand, side = p.hand;
    if (now - p.xoT < 260) { const e = (now - p.xoT) / 260; return { x: p.x + 0.3 * -p.xoDir + 0.6 * p.xoDir * e, y: 0.3 + 0.25 * Math.abs(e - 0.5) * 2, z: p.z - 0.05 }; } // 胯下：从脚中间穿过
    let y = 1.0;
    const trk = Hd.st === 'ok' && now - Hd.seen < 400 && Hd.dr.top != null && Hd.dr.bot != null && now - p.dribT < 900;
    if (trk) { const amp = Math.max(0.04, Hd.dr.bot - Hd.dr.top), fr = clamp((Hd.y - Hd.dr.top) / amp, 0, 1); y = 1.0 - 0.86 * fr; }
    else if (now - p.dribT < 420) { const e = (now - p.dribT) / 420; y = 1.0 - 0.86 * Math.sin(Math.PI * e); }
    if (Hd.ph === 'set' || Hd.ph === 'push') y = 2.0;
    return { x: p.x + 0.34 * side, y, z: p.z - 0.18 };
  }
  function dkPerson(ctx, P, o) { // o：x z y back(从后面看) col num name fall(0..1) fdir arms('drib'|'def'|'up'|'shoot') hand
    const now = performance.now(), base = P(o.x, o.y, o.z), sh = P(o.x, 0.001, o.z), k = base.k; if (base.zc < 0.3) return;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 0.42 * sh.k, 0.13 * sh.k, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(base.x, base.y); if (o.fall) ctx.rotate(o.fdir * 1.45 * o.fall); ctx.scale(k, k); // 之后用公尺画
    const SK = o.skin || '#d9a066', lw = 0.13, run = o.run ? Math.sin(now / 90) * 0.18 : 0;
    const L = (pts, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a, -b) : ctx.moveTo(a, -b)); ctx.stroke(); };
    const air = o.y > 0.05, knee = o.arms === 'def' ? 0.18 : 0.08;
    L([[-0.12, 0.9], [-0.18 - knee + run, 0.45], [-0.14 + run, air ? 0.1 : 0]], lw, SK); L([[0.12, 0.9], [0.18 + knee - run, 0.45], [0.14 - run, air ? 0.1 : 0]], lw, SK);
    ctx.fillStyle = '#222'; [[-0.14 + run], [0.14 - run]].forEach(([x]) => { ctx.beginPath(); ctx.ellipse(x, air ? -0.06 : -0.02, 0.1, 0.05, 0, 0, 7); ctx.fill(); });
    ctx.fillStyle = o.col2 || '#111'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-0.25, -1.0, 0.5, 0.32, 0.05); else ctx.rect(-0.25, -1.0, 0.5, 0.32); ctx.fill(); // 短裤
    ctx.fillStyle = o.col; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-0.27, -1.58, 0.54, 0.62, 0.1); else ctx.rect(-0.27, -1.58, 0.54, 0.62); ctx.fill(); // 球衣
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.font = '900 0.3px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(o.num), 0, -1.24);
    // 手
    const sx = 0.3, sy = 1.48;
    if (o.arms === 'def') { const up = o.jump ? 0.5 : 0; L([[-sx, sy], [-0.62, 1.55 + up], [-0.78, 1.85 + up]], lw * 0.9, SK); L([[sx, sy], [0.62, 1.55 + up], [0.78, 1.85 + up]], lw * 0.9, SK); }
    else if (o.arms === 'up') { L([[-sx, sy], [-0.28, 2.0], [-0.12, 2.45]], lw * 0.9, SK); L([[sx, sy], [0.28, 2.0], [0.12, 2.45]], lw * 0.9, SK); }
    else if (o.arms === 'shoot') { L([[-sx, sy], [-0.32, 1.85], [-0.12, 2.15]], lw * 0.9, SK); L([[sx, sy], [0.3, 1.9], [0.12, 2.25]], lw * 0.9, SK); }
    else { const h = o.hand || 1, by = o.ballY == null ? 1 : o.ballY; L([[h * sx, sy], [h * 0.42, 1.2], [h * 0.36, Math.max(1.0, by + 0.12)]], lw * 0.9, SK); L([[-h * sx, sy], [-h * 0.5, 1.15], [-h * 0.55, 0.95]], lw * 0.9, SK); }
    // 头
    ctx.fillStyle = SK; ctx.beginPath(); ctx.arc(0, -1.75, 0.14, 0, 7); ctx.fill();
    ctx.fillStyle = o.hair || '#1b1b1b'; ctx.beginPath(); if (o.back) ctx.arc(0, -1.77, 0.145, 0, 7); else ctx.arc(0, -1.8, 0.145, Math.PI, 0); ctx.fill();
    if (!o.back) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-0.05, -1.75, 0.018, 0, 7); ctx.arc(0.05, -1.75, 0.018, 0, 7); ctx.fill(); }
    ctx.fillStyle = o.band || '#fff'; ctx.fillRect(-0.15, -1.83, 0.3, 0.04);
    ctx.restore();
    if (o.name) { const t = P(o.x, o.y + 2.1, o.z); ctx.font = `800 ${Math.max(10, Math.min(15, 0.16 * t.k))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.strokeText(o.name, t.x, t.y); ctx.fillStyle = o.nameC || '#fff'; ctx.fillText(o.name, t.x, t.y); }
    if (o.stars) { const t = P(o.x + o.fdir * 1.2, 0.5, o.z); ctx.font = `${Math.max(12, 0.3 * t.k)}px sans-serif`; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const a = now / 250 + i * 2.1; ctx.fillText(['💫', '⭐', '💫'][i], t.x + Math.cos(a) * 0.35 * t.k, t.y - 0.25 * t.k + Math.sin(a) * 0.12 * t.k); } }
  }
  // 276 个观众先画好一张（一人一格），每一格照位置大小搬过去：以前每一格重画五百多个圆，慢的手机一格要二十几毫秒。镜头拉近拉远差太多才重画
  function dkMen(R) {
    R = Math.max(8, R); const w = Math.ceil(0.34 * R) + 4, h = Math.ceil(0.3 * R) + 4, y = 0.08 * R + 2, c = (dk.men && dk.men.c) || document.createElement('canvas'), g = c.getContext('2d'); c.width = w * 46; c.height = h * 6;
    for (let row = 0; row < 6; row++) for (let i = 0; i < 46; i++) { const hue = (i * 53 + row * 31) % 360, x = (i + 0.5) * w, b = row * h + y; g.fillStyle = `hsl(${hue},35%,${24 + ((i + row) % 3) * 5}%)`; g.beginPath(); g.ellipse(x, b + 0.22 * R, 0.17 * R, 0.13 * R, 0, Math.PI, 0); g.fill(); g.fillStyle = `hsl(${(hue + 20) % 360},25%,${45 + (i % 3) * 6}%)`; g.beginPath(); g.arc(x, b, 0.08 * R, 0, 7); g.fill(); }
    return (dk.men = { c, R, w, h, y });
  }
  function dkDraw(G, el) {
    const cv = dk.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const now = performance.now(), p = dk.pl, d = dk.df, inG = G.ids.includes(me.id);
    // 镜头跟着人（灌篮时拉近一点）
    const dz = dk.pos.ph === 'dunk' ? 0.85 : 1, want = { cx: p.x * 0.8, cy: 3.7 + p.y * 0.4, cz: p.z + 6.4 * dz, tx: p.x * 0.55, ty: 1.7 + p.y * 0.5, tz: p.z * 0.4 - 1.3 };
    const C = dk.cam || (dk.cam = { ...want }); for (const k in want) C[k] += (want[k] - C[k]) * 0.12;
    ctx.save(); if (dk.shake > 0) ctx.translate((Math.random() - 0.5) * 16 * dk.shake, (Math.random() - 0.5) * 12 * dk.shake);
    const P = dkProj({ x: C.cx, y: C.cy, z: C.cz }, { x: C.tx, y: C.ty, z: C.tz }, W, H);
    // 墙 + 观众
    const wall = P(0, 0, -3.2), horizon = Math.max(0, Math.min(H, wall.y));
    let gr = ctx.createLinearGradient(0, 0, 0, horizon); gr.addColorStop(0, '#0f0b1f'); gr.addColorStop(1, '#2b1d4a'); ctx.fillStyle = gr; ctx.fillRect(-20, -20, W + 40, horizon + 21);
    const cheer = dk.net && now - dk.net < 1400 ? 5 : 0.6;
    let M = dk.men; for (let row = 0; row < 6; row++) { const z = -4.4 + row * 0.22, y = 5.6 - row * 0.66; for (let i = 0; i < 46; i++) { const q = P(-11 + i * 0.48 + (row % 2) * 0.24, y, z); if (q.x < -12 || q.x > W + 12 || q.zc < 0.5) continue; const m = M && M.R > q.k * dpr * 0.8 && M.R < q.k * dpr * 2.5 ? M : (M = dkMen(q.k * dpr * 1.25)), s = q.k / m.R; ctx.drawImage(m.c, i * m.w, row * m.h, m.w, m.h, q.x - m.w / 2 * s, q.y + Math.sin(now / 150 + i * 1.7 + row) * cheer - m.y * s, m.w * s, m.h * s); } }
    const l0 = P(0, 1.2, -3.2), l1 = P(0, 0.7, -3.2); gr = ctx.createLinearGradient(0, l0.y, 0, l1.y); gr.addColorStop(0, '#ff6b00'); gr.addColorStop(1, '#c2255c'); ctx.fillStyle = gr; ctx.fillRect(-20, l0.y, W + 40, l1.y - l0.y);
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = `900 ${Math.max(8, Math.round((l1.y - l0.y) * 0.62))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const off = (now / 25) % 240; for (let x = -off; x < W + 240; x += 240) ctx.fillText('STREET ⛹️ JK', x, (l0.y + l1.y) / 2);
    ctx.fillStyle = '#140f24'; ctx.fillRect(-20, l1.y, W + 40, horizon - l1.y + 1);
    // 地（街头水泥地）+ 线
    gr = ctx.createLinearGradient(0, horizon, 0, H); gr.addColorStop(0, '#3d4f6b'); gr.addColorStop(1, '#5a7194'); ctx.fillStyle = gr; ctx.fillRect(-20, horizon, W + 40, H - horizon + 20);
    const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([x, z], i) => { const q = P(x, 0.001, z); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
    const line = pts => { ctx.beginPath(); let st = 0; pts.forEach(([x, z]) => { const q = P(x, 0.001, z); if (q.zc < 0.3) { st = 0; return; } st ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); st = 1; }); ctx.stroke(); };
    poly([[-2.45, -1.2], [2.45, -1.2], [2.45, 4.6], [-2.45, 4.6]], 'rgba(230,80,40,.5)');
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; line([[-7.5, -1.2], [7.5, -1.2]]); line([[-2.45, -1.2], [-2.45, 4.6], [2.45, 4.6], [2.45, -1.2]]);
    const arc = (r, cz, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; o.push([Math.cos(t) * r, cz + Math.sin(t) * r]); } return o; };
    line(arc(1.8, 4.6, 0, Math.PI, 24)); line(arc(1.25, 0, 0, Math.PI, 20));
    const a3 = Math.acos(6.6 / DK.THREE); line([[-6.6, -1.2], ...arc(DK.THREE, 0, Math.PI - a3, a3, 40), [6.6, -1.2]]);
    // 要排前后的：篮板 / 框 / 网 / 防守 / 自己 / 球
    const items = [];
    items.push({ z: DK.BZ - 0.01, f: () => dkBoard(ctx, P) });
    const ns = dk.net ? Math.max(0, 1 - (now - dk.net) / 700) : 0, bend = dk.rimBend * 0.1;
    const rimPts = []; for (let i = 0; i <= 36; i++) { const t = 2 * Math.PI * i / 36; rimPts.push({ x: Math.cos(t) * DK.RR, z: Math.sin(t) * DK.RR, t }); }
    const ry = q => DK.RY - (q.z > 0 ? bend * (q.z / DK.RR) : 0);
    const netPt = (t, k) => { const rr = DK.RR * (1 - 0.42 * k + 0.12 * ns * k), y = DK.RY - 0.45 * k - 0.12 * ns * k - bend * 0.5; return P(Math.cos(t) * rr + Math.sin((now - dk.net) / 60) * ns * 0.03 * k, y, Math.sin(t) * rr); };
    const drawNet = front => { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.3; for (let i = 0; i < 16; i++) { const t = 2 * Math.PI * i / 16; if ((Math.sin(t) > 0) !== front) continue; ctx.beginPath(); for (let k = 0; k <= 4; k++) { const q = netPt(t + (k % 2 ? 0.2 : 0), k / 4); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); } };
    const drawRim = front => { ctx.strokeStyle = '#ff6a00'; ctx.lineWidth = Math.max(3, 0.035 * P(0, DK.RY, 0).k); ctx.lineCap = 'round'; ctx.beginPath(); let st = 0; for (const q of rimPts) { if ((Math.sin(q.t) > 0) !== front) { st = 0; continue; } const s = P(q.x, ry(q), q.z); st ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); st = 1; } ctx.stroke(); ctx.lineCap = 'butt'; };
    items.push({ z: -DK.RR * 0.6, f: () => { drawNet(false); drawRim(false); } });
    items.push({ z: DK.RR * 0.6, f: () => { drawNet(true); drawRim(true); } });
    const D = dk.dunk, dunking = dk.pos.ph === 'dunk' && D;
    items.push({ z: d.z, f: () => dkPerson(ctx, P, { x: d.x, z: d.z, y: d.jump && now - d.jump < 500 ? 0.5 * Math.sin(Math.PI * (now - d.jump) / 500) : 0, back: 0, col: '#1c7ed6', col2: '#0b3d74', num: 8 + dk.lv, name: '防守', fall: d.fall > 0 ? Math.min(1, (DK.FALL - d.fall) / 0.35) : 0, fdir: d.fdir, arms: 'def', jump: d.jump && now - d.jump < 500, stars: d.fall > 0, skin: '#8d5524', hair: '#2b1b0e', run: d.fall <= 0 && dk.pos.ph === 'live' }) });
    if (inG) {
      const bp = dkBallPos(now), shooting = dk.pos.ph === 'shot' && dk.ball && dk.ball.t < 0.35, arms = dunking ? 'up' : shooting || dk.hand.ph === 'set' || dk.hand.ph === 'push' ? 'shoot' : 'drib';
      items.push({ z: p.z, f: () => dkPerson(ctx, P, { x: p.x, z: p.z, y: p.y, back: 1, col: '#f76707', col2: '#7a2e00', num: 23, name: '我', nameC: '#ffd43b', arms, hand: p.hand, ballY: bp.y, run: dk.pos.ph === 'live' && p.z > p.goal + 0.02, hair: '#3a2416', skin: '#e0ac69' }) });
      // 球
      let ball = null;
      if (dk.pos.ph === 'live' || (dk.pos.ph === 'done' && !dk.ball && !D)) ball = dk.pos.ph === 'live' ? bp : null;
      if (dk.pos.ph === 'shot' && dk.ball) { const b = dk.ball; if (b.after) ball = b.after; else { const e = Math.min(1, b.t / b.T); ball = { x: b.x0 + (b.x1 - b.x0) * e, z: b.z0 + (b.z1 - b.z0) * e, y: b.y0 + (DK.RY + 0.12 - b.y0) * e + b.h * 4 * e * (1 - e) }; } }
      if (dk.pos.ph === 'done' && dk.ball && dk.ball.after) ball = dk.ball.after;
      if (dunking) ball = D.ball || (now - D.t0 < 450 ? { x: p.x, y: p.y + 2.5, z: p.z - 0.1 } : { x: 0, y: Math.max(0.12, DK.RY - (now - D.t0 - 450) / 1000 * 5), z: 0.02 });
      if (ball) { const q = P(ball.x, 0.002, ball.z); items.push({ z: ball.z + 0.01, f: () => { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.13 * q.k, 0.05 * q.k, 0, 0, 7); ctx.fill(); const s = P(ball.x, ball.y, ball.z); hpBallDraw(ctx, s, (dk.ball && dk.ball.rot) || now / 200, 0.12); } }); }
    }
    items.sort((a, b) => a.z - b.z).forEach(i => i.f());
    ctx.restore();
    if (dk.flash && now - dk.flash < 280) { ctx.fillStyle = `rgba(255,240,180,${0.35 * (1 - (now - dk.flash) / 280)})`; ctx.fillRect(0, 0, W, H); }
    dkHud(ctx, G, el, W, H);
  }
  function dkBoard(ctx, P) {
    const q = (x, y) => P(x, y, DK.BZ), poly = (pts, fill, stroke, lw) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const s = q(x, y); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };
    const pole = P(0, 0, DK.BZ - 1.1), top = P(0, 3.1, DK.BZ - 1.1), arm = P(0, 3.2, DK.BZ);
    ctx.strokeStyle = '#555c66'; ctx.lineWidth = Math.max(6, 0.16 * pole.k); ctx.beginPath(); ctx.moveTo(pole.x, pole.y); ctx.lineTo(top.x, top.y); ctx.lineTo(arm.x, arm.y); ctx.stroke();
    poly([[-0.9, 2.9], [0.9, 2.9], [0.9, 3.95], [-0.9, 3.95]], 'rgba(240,246,255,.9)', '#f8f9fa', 3);
    poly([[-0.3, DK.RY + 0.02], [0.3, DK.RY + 0.02], [0.3, DK.RY + 0.47], [-0.3, DK.RY + 0.47]], null, '#e03131', 3);
  }
  function dkHud(ctx, G, el, W, H) {
    const now = performance.now(), inG = G.ids.includes(me.id), left = Math.max(0, Math.ceil(DK.TIME - Math.max(0, el))), sh = (on) => { ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = on ? 5 : 0; };
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(W / 2 - 52, 8, 104, 42, 12); else ctx.rect(W / 2 - 52, 8, 104, 42); ctx.fill();
    ctx.font = '900 26px sans-serif'; ctx.fillStyle = left <= 10 && el >= 0 ? '#ff6b6b' : '#fff'; ctx.fillText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, W / 2, 30);
    if (inG) {
      const m = dk.my; ctx.textAlign = 'right'; sh(1); ctx.font = '900 30px sans-serif'; ctx.fillStyle = '#ffd43b'; ctx.fillText(m.pts, W - 14 - nzAt(1), 30);
      ctx.font = '800 12px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(`分 · 进 ${m.made}/${m.shots}`, W - 14 - nzAt(1), 56); ctx.fillText(`🔥扣 ${m.dunks} · 💥晃 ${m.breaks}`, W - 14 - nzAt(1), 72); if (m.streak >= 2) { ctx.fillStyle = '#ff922b'; ctx.font = '900 14px sans-serif'; ctx.fillText(`🔥 ×${m.streak}`, W - 14 - nzAt(1), 90); } sh(0);
      // 这个回合的秒数（10 秒）+ 离框多远
      if (dk.pos.ph === 'live' && el >= 0 && el < DK.TIME) { const r = Math.max(0, 1 - (now - dk.pos.t0) / (DK.CLOCK * 1000)), bw = Math.min(200, W * 0.5); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(W / 2 - bw / 2, 56, bw, 6); ctx.fillStyle = r < 0.3 ? '#ff6b6b' : '#51cf66'; ctx.fillRect(W / 2 - bw / 2, 56, bw * r, 6);
        const dist = dkDist(), zone = dist < DK.DUNK ? '🔥 篮下！举手停一下 → 推 = 灌篮' : dist >= DK.THREE - 0.05 ? '🎯 三分线外' : ''; if (zone) { ctx.textAlign = 'center'; sh(1); ctx.font = '900 15px sans-serif'; ctx.fillStyle = dist < DK.DUNK ? '#ff922b' : '#ffe066'; ctx.fillText(zone, W / 2, 78); sh(0); } }
    }
    // 镜头小画面 + 骨架
    if (dk.video && dk.video.readyState >= 2 && dk.video.videoWidth) {
      const vw = 100, vh = 75, vx = 10 + nzAt(0), vy = 10, v = dk.video;
      ctx.save(); ctx.translate(vx + vw, vy); ctx.scale(-1, 1); ctx.drawImage(v, 0, 0, vw, vh); ctx.restore();
      const ph = dk.hand.ph, col = ph === 'push' || ph === 'follow' ? '#ff922b' : ph === 'set' ? '#4dabf7' : dk.hand.st === 'ok' ? '#2ecc71' : '#f6c344';
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(vx, vy, vw, vh);
      const L = dk.hand.lm; if (dk.hand.st === 'ok' && L) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); for (const [i, j] of HP_CONN) { ctx.moveTo(vx + L[i].x * vw, vy + L[i].y * vh); ctx.lineTo(vx + L[j].x * vw, vy + L[j].y * vh); } ctx.stroke(); ctx.lineCap = 'butt'; }
    }
    if (inG && G.ph === 'play' && el < DK.TIME) {
      const hs = { ok: '✋ 认到手', look: '✋ 手举到镜头前', load: '⏳ 载入认手…', cam: '📷 等镜头…', nocam: '📷 没有镜头', nohand: '📷 认不了手' }[dk.hand.st] || '', handOk = dk.hand.st === 'ok' || dk.hand.st === 'look';
      if (hs && dk.video) { sh(1); ctx.textAlign = 'left'; ctx.font = '800 12px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(hs, 10 + nzAt(0), 98); sh(0); }
      const recent = (t) => now - t < 350, ph = dk.hand.ph;
      const steps = handOk ? [['🏀 上下拍 = 运球', recent(dk.pl.dribT), '#2ecc71'], ['↔️ 快甩 = 胯下', recent(dk.pl.xoT), '#a78bfa'], ['✋停 → ⬆️推 = 投', ph === 'set' || ph === 'push' || ph === 'follow', '#ff922b']]
        : [['👆 点 = 运球', recent(dk.pl.dribT), '#2ecc71'], ['👈👉 滑 = 胯下', recent(dk.pl.xoT), '#a78bfa'], ['👆 往上滑 = 投', false, '#ff922b']];
      const bw = Math.min(124, (W - 24) / 3 - 4); ctx.font = '800 12px sans-serif'; ctx.textAlign = 'center';
      steps.forEach(([t, on, c], i) => { const cx = W / 2 + (i - 1) * (bw + 6); ctx.fillStyle = on ? c : 'rgba(0,0,0,.55)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - bw / 2, H - 38, bw, 28, 14); else ctx.rect(cx - bw / 2, H - 38, bw, 28); ctx.fill(); ctx.fillStyle = on ? '#111' : '#fff'; ctx.fillText(t, cx, H - 24); });
      if (dk.my.shots === 0 && dk.lv === 0) { sh(1); ctx.font = '800 13px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(handOk ? '手上下拍 = 运球往前，挡住就快甩晃倒他！' : '点 = 运球往前，左右滑晃倒防守的', W / 2, H - 50); sh(0); }
    }
    dk.pops = dk.pops.filter(q => now - q.at < 1500);
    dk.pops.forEach((q, i) => { const t = (now - q.at) / 1500; ctx.globalAlpha = Math.min(1, 2.2 - t * 2.2); ctx.textAlign = 'center'; ctx.font = `900 ${q.big ? 32 : 17}px sans-serif`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const y = H * 0.27 + (q.big ? 0 : 36 + (i % 2) * 22) - t * 40; ctx.strokeText(q.txt, W / 2, y); ctx.fillStyle = q.c; ctx.fillText(q.txt, W / 2, y); });
    ctx.globalAlpha = 1;
    if (el < 0) { ctx.textAlign = 'center'; ctx.font = '900 90px sans-serif'; ctx.fillStyle = '#ffd43b'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(Math.ceil(-el), W / 2, H * 0.45); ctx.fillText(Math.ceil(-el), W / 2, H * 0.45); }
    else if (el >= DK.TIME && G.ph === 'play') { ctx.textAlign = 'center'; ctx.font = '900 44px sans-serif'; ctx.fillStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText('⏰ 时间到', W / 2, H * 0.45); ctx.fillText('⏰ 时间到', W / 2, H * 0.45); }
  }
  // 没镜头：点 = 运球（点左右半边 = 往那边走）、左右滑 = 胯下、往上滑 = 投
  function dkTouchBind(c) {
    c.style.pointerEvents = 'auto';
    c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} dk.sw = { pts: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] }; };
    c.onpointermove = e => { if (!dk || !dk.sw) return; dk.sw.pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); if (dk.sw.pts.length > 40) dk.sw.pts.shift(); };
    c.onpointerup = c.onpointercancel = e => {
      if (!dk || !dk.sw) return; const pts = dk.sw.pts; dk.sw = null; pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      const W = c.clientWidth || 390, H = c.clientHeight || 600, r = c.getBoundingClientRect(), end = pts[pts.length - 1], first = pts[0], ref = pts.find(p => end.t - p.t <= 120) || first;
      const dx = end.x - first.x, dy = first.y - end.y, now = performance.now();
      if (dy > H * 0.06 && dy > Math.abs(dx)) { const dt = Math.max(16, end.t - ref.t) / 1000; dkShoot((ref.y - end.y) / H / dt / DK.SWIPE, Math.atan2(dx, dy) * 180 / Math.PI, 'swipe'); return; }
      if (Math.abs(dx) > W * 0.08) { dkCross(Math.sign(dx), now); return; }
      if (dkLive()) { const fxp = (end.x - r.left) / W; dk.pl.tx = clamp(dk.pl.x + (fxp < 0.35 ? -0.8 : fxp > 0.65 ? 0.8 : 0), -DK.XMAX, DK.XMAX); }
      dkBounce(now);
    };
  }
  GAMES.dunk = {
    icon: '⛹️', name: '街球单挑', sub: '运球、胯下晃倒人、暴扣', tags: ['动作', '派对'], color: '#e8590c', min: 1, max: 12, chips: false, full: true, fresh: 3,
    how: '每个人在自己手机跟电脑防守的单挑，90 秒拿最多分的赢。手机立起来，全部用手对着镜头玩：手上下拍 = 运球往前走（拍一下走一步），手在画面往左 / 右 = 人往左 / 右走；防守的人挡在面前就把手快快往旁边甩 = 胯下，他会被晃倒 💥。想投就停下来举手停一下 → 往上推（推的速度 = 力，往哪边 = 方向，压手腕比较准）；走到篮下这样推 = 灌篮 🔥。被挡住太久会被抄走，一个回合 10 秒没出手也换球。进球 2 分、三分线外 3 分、灌篮 2 分；晃倒人之后进球 +1、灌篮 +2；连进 3 球起每球再 +1。没有镜头：点 = 运球、左右滑 = 胯下、往上滑 = 投。',
    settings() { return '<p class="hint">第一次要下载认手的模型（约 8MB），等几秒。手机立起来放远一点，让镜头看到你整只手上下拍。一个人也可以玩（电脑陪你比分）。想纯投篮的玩「🏀 手势投篮」。</p>'; },
    start(st, ids) {
      ids = ids.slice(); let k = 0;
      if (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', pts: {}, made: {}, dunks: {}, breaks: {}, rank: [], t0: Date.now() };
    },
    view: st => st.g, stop: dkStop,
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', camOn = !dk || dk.camOn, pts = g.pts || {}, made = g.made || {}, dn = g.dunks || {}, bk = g.breaks || {};
      const order = g.ids.slice().sort((a, b) => ((pts[b] || 0) - (pts[a] || 0)) || ((made[b] || 0) - (made[a] || 0)));
      const end = done ? `<div class="endcard"><h3>🏆 ${esc(pname(g.rank[0]))} 街球王</h3><div class="sub">90 秒 · 2 / 3 分、灌篮 2 分、晃倒后再加分</div>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><span class="hp-st">🏀 ${made[id] || 0}${dn[id] ? ` · 🔥${dn[id]}` : ''}${bk[id] ? ` · 💥${bk[id]}` : ''}</span><b>${pts[id] || 0} 分</b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="dkAgain">再来一局</button><button class="btn" id="dkLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const chips = order.map((id, i) => `<span class="hp-chip ${id === V.you ? 'me' : ''}" data-dk="${esc(id)}"><i>${i + 1}</i>${esc(pchar(id) || '')}<em>${esc(id === V.you ? '你' : pname(id))}</em><b>${pts[id] || 0}</b></span>`).join('');
      return {
        html: `<div class="cv" id="dkcv">${end}</div>${!done ? `<div class="hp-bar"><div class="hp-chips">${chips}</div>${inG ? `<button class="btn" id="dkCam">${camOn ? '📷 关' : '📷 开'}</button>` : ''}</div>` : ''}`,
        bind() {
          const s = dkSetup(V), cv = $('#dkcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          if (inG && !done && !s.camAsk) { s.camAsk = 1; dkCamOn(); }
          on('dkAgain', lobby.start); on('dkLobby', lobby.toLobby);
          const cam = $('#dkCam'); if (cam) cam.onclick = () => { s.camOn = !s.camOn; store.set('pg.cam', s.camOn); if (s.camOn) dkCamOn(); else dkCamOff(); render(true); };
          if (inG && !done) dkTouchBind(s.canvas); else s.canvas.style.pointerEvents = 'none';
          for (const id of g.ids) { const p = pts[id] || 0; if (s.seenPts[id] != null && p > s.seenPts[id] && id !== V.you) { const el = document.querySelector(`.hp-chip[data-dk="${CSS.escape(id)}"]`); if (el) { el.classList.add('up'); fx.pop(el, '+' + (p - s.seenPts[id])); } } s.seenPts[id] = p; }
          if (done && fx.once('dkdone:' + g.seed)) g.rank[0] === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };
