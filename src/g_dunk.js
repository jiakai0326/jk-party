  // ═════════ ⛹️ 街球单挑（2026-12-16 加）═════════
  // 每个人在自己手机上跟电脑防守者单挑，90 秒拿最多分的赢（大家的分数在下面看得到）。全部用镜头认手，没有摇杆：
  //  · 手上下拍 = 运球往前走（拍一下走一步）；手在画面往左 / 右 = 人往左 / 右走
  //  · 手快快往旁边甩 = 胯下换手；防守的人在面前时会被晃倒 💥（之后进球多 1 分，灌篮多 2 分）
  //  · 停下来举手停一下 → 往上推 = 跳投（推的速度 = 力，往哪边 = 方向，压手腕比较准）；在篮下推 = 灌篮 🔥
  //  · 被防守的人挡住太久会被抄走；一个回合 10 秒没出手也换球
  // 没镜头：点一下 = 运一下（点左边 / 右边 = 往那边走）、左右滑 = 胯下、往上滑 = 投 / 灌。电脑键盘：↑ 运球、← → 胯下、空白键投。
  // 每个人自己算自己的回合（不广播位置），得分 save 到 st.g.pts；房主管时间到、排名；一个人玩加一个电脑。
  // 认手重用 g_pong.js 的 pqLoadVision、g_hoop.js 的 hpFeat / hpFlick / HP_CONN / hpBallDraw。
  const DK = { TIME: 90, Z0: 7.4, RY: 3.05, RR: 0.23, BZ: -0.38, DUNK: 1.9, THREE: 6.75, STEP: 0.62, XMAX: 3.2, GAP: 1.1, DSPD: 1.9, XO_V: 1.7, XO_CD: 550, JUKE: 1.3, BREAK: 1.75, FALL: 1.9, STUCK: 2.6, CLOCK: 10, DRIB: 0.05, GROW: 2.5, PUSH0: 1.0, HAND: 1.9, SWIPE: 2.0, SETMIN: 200, LAST: 15, FOLLOW: 230, RESET: 1500, FK: 2.2, CY: 0.36 };
  let dk = null;
  function dkStop() { if (!dk) return; cancelAnimationFrame(dk.raf); window.removeEventListener('keydown', dk.kd); if (dk.stream) dk.stream.getTracks().forEach(t => t.stop()); dk = null; }
  function dkSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (dk && dk.key === key) return dk; dkStop();
    dk = { key, seed: g.seed, canvas: document.createElement('canvas'), last: performance.now(), lv: 0, rnd: Math.random, my: { pts: (g.pts || {})[me.id] || 0, made: (g.made || {})[me.id] || 0, shots: 0, dunks: (g.dunks || {})[me.id] || 0, breaks: (g.breaks || {})[me.id] || 0, streak: 0, best: 0, lost: 0 }, say: {}, hop: {}, tok: 0, guard: null, gdAt: -1e9, taps: 0, gauge: null, sent: 0, fn: 0, pre: null, pops: [], shake: 0, flash: 0, rimBend: 0, net: 0, ball: null, cam: null,
      hand: { st: 'off', ph: 'idle', hist: [], set: null, push: null, fol: null, cd: 0, x: null, y: null, s: 0, lm: null, seen: 0, xoT: 0, dr: { dir: -1, ext: null, top: null, bot: null } },
      video: null, stream: null, hl: null, detT: 0, camOn: store.get('pg.cam', true) !== false, bots: {}, ended: 0, sw: null, seenPts: {}, tickS: -1 };
    const old = rel.get('dunk:' + key); if (old) for (const k in dk.my) if (k !== 'streak') dk.my[k] = Math.max(dk.my[k], old[k] || 0); // 重开网页：出手几次也要接着，不然命中率会超过 100%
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
    const G = dkG(), oth = G ? G.ids.filter(i => i !== me.id) : [], gd = dk.guard && oth.includes(dk.guard) ? dk.guard : null; dk.guard = null;
    dk.df = { x: x * 0.6, z: DK.Z0 - 2.6, fall: 0, fdir: 1, lunge: 0, upT: 0, who: gd || oth[dk.lv % Math.max(1, oth.length)] || 'bot1', big: gd ? 1 : 0, off: dk.lv % 2 ? 0.62 : -0.62 }; // off：只是画旁边一点，不会被自己挡住
    if (gd) { dkPop(`😈 ${pname(gd)} 亲自来守你！晃倒他多 1 分`, '#ff8787'); tkTone(180, 0.35, 0.16, { to: 90, w: 'sawtooth' }); }
    dk.pos = { ph: 'live', t0: now, broke: 0, stuck: 0, hintT: 0 };
    dk.ball = null; dk.dunk = null;
  }
  const dkNm = id => { const n = pname(id); return n.length > 8 ? n.slice(0, 8) : n; };
  function dkPop(txt, c, big) { dk.pops.push({ txt, c: c || '#fff', at: performance.now(), big: big ? 1 : 0 }); }
  const dkFront = () => { const p = dk.pl, d = dk.df; return d.fall <= 0 && d.z < p.z + 0.2 && Math.hypot(d.x - p.x, d.z - p.z) < DK.BREAK; };
  const dkContest = () => { const p = dk.pl, d = dk.df; return d.fall <= 0 && !(d.upT && performance.now() - d.upT < 2500) && d.z < p.z + 0.35 && Math.hypot(d.x - p.x, d.z - p.z) < (d.big ? 1.55 : 1.3); };
  // ── 动作 ──
  function dkBounce(now) { // 运一下球 = 往前一步
    if (!dkLive()) return false; const p = dk.pl; p.dribT = now; p.goal = Math.max(0.55, Math.min(p.goal, p.z) - DK.STEP); sfx.tap(); return true;
  }
  function dkCross(dir, now) { // 胯下换手：人往那边闪；防守的人在面前就被晃倒
    if (!dkLive()) return false; const p = dk.pl, d = dk.df; if (now - p.xoT < DK.XO_CD) return false;
    p.xoT = now; p.xoDir = dir; p.hand = dir; p.jv = dir * 5.2; p.jT = now + 260; p.tx = clamp(p.x + dir * DK.JUKE, -DK.XMAX, DK.XMAX);
    if (dkFront()) {
      d.fall = DK.FALL; d.fdir = -dir; d.lunge = -dir; dk.pos.broke = 1; dk.pos.stuck = 0; dk.my.breaks++; dk.shake = 0.7; dk.flash = now;
      dkPop(d.big ? `💥 晃倒了 ${dkNm(d.who)}！` : '💥 晃倒了！', '#ffd43b', 1); sfx.boom(); fx.vib([40, 30, 80]); if (d.big) bcast({ t: 'dkb', id: me.id, to: d.who }); if (dk.tok < 2) dk.tok++; dkGdUi();
    } else { dkPop('🔀 胯下', '#a5d8ff'); sfx.whoosh(); }
    return true;
  }
  const dkDist = () => Math.hypot(dk.pl.x, dk.pl.z);
  // 出手：r 力（1 刚好）、a 方向（度）、by：'hand' / 'swipe' / 'key' / 'test'。在篮下 = 灌篮
  function dkShoot(r, a, by, flick) {
    if (!dkLive()) return null; const now = performance.now(), p = dk.pl, dist = dkDist(); dk.my.shots++; dkKeep(); dk.shotT = now;
    if (dist < DK.DUNK) { // 灌篮
      const blocked = dkContest() && dk.df.z < p.z && dk.rnd() < 0.4;
      dk.pos.ph = 'dunk'; dk.dunk = { t0: now, x0: p.x, z0: p.z, blocked, done: 0 }; sfx.whoosh(); return { dunk: 1, blocked };
    }
    if (by === 'swipe') r = clamp(r, 0.72, 1.7); // 手指滑：太轻也到得了框，乱甩才会太大力
    if (flick) { r = 1 + (r - 1) * 0.6; a *= 0.6; }
    const three = dist >= DK.THREE - 0.05, tolP = 0.3 - dist * 0.012, tolA = 12 - dist * 0.55, e = r - 1, cont = dkContest();
    const good = Math.abs(e) <= tolP && Math.abs(a) <= tolA, make = good && (!cont || dk.rnd() < 0.45);
    const side = Math.abs(a) > tolA ? (a > 0 ? '偏右' : '偏左') : '', pw = Math.abs(e) > tolP ? (e > 0 ? '太大力' : '太小力') : '';
    const T = 0.6 + dist * 0.06, hx = p.x + 0.3 * p.hand;
    const end = make ? { x: 0, z: 0 } : { x: clamp(a / 25, -0.6, 0.6) * (side ? 1 : 0.35) + (side ? 0 : (Math.random() - 0.5) * 0.3), z: pw === '太大力' ? -0.3 : pw === '太小力' ? 0.32 : (Math.random() < 0.5 ? -0.24 : 0.24) };
    dk.ball = { t: 0, T, x0: hx, y0: 2.5, z0: p.z - 0.2, x1: end.x, z1: end.z, h: 1.1 + dist * 0.18, make, three, cont, why: [side, pw].filter(Boolean).join('、') || (cont ? '被干扰' : '差一点'), by, flick: !!flick, rot: 0, after: null };
    dk.ball.nice = make && Math.abs(e) < 0.06 && Math.abs(a) < 2.5; dk.gauge = { e: e / tolP, a: a / tolA, at: now }; dk.pos.ph = 'shot'; sfx.whoosh(); return dk.ball;
  }
  const dkKeep = () => rel.put('dunk:' + dk.key, () => dk.my, 1);
  function dkScore(pts, txt, c, big) {
    const m = dk.my, G = dkG(); m.streak++; m.made++; m.best = Math.max(m.best, m.streak);
    if (dk.df.big && dk.pos.broke) pts++; if (m.streak >= 3) { pts++; txt += ` 🔥${m.streak} 连进`; } if (G && dkEl(G) > DK.TIME - DK.LAST) { pts *= 2; txt += ' ✖️2'; }
    m.pts += pts; dkKeep(); dkPop(`${txt} +${pts}`, c, big); dk.net = performance.now();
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
    const fly = dk.pos.ph === 'shot' || dk.pos.ph === 'dunk', buzz = G.ph === 'play' && el >= DK.TIME && el < DK.TIME + 1.9 && fly; if (inG && (run || buzz)) dkSim(now, dt); // 时间到的时候球还在天上：让它飞完（压哨）
    if (inG && run && !dk.lastS && el > DK.TIME - DK.LAST) { dk.lastS = 1; dkPop(`🔥 最后 ${DK.LAST} 秒，全部双倍！`, '#ff922b', 1); sfx.go(); fx.vib([60, 40, 60]); }
    if (run && dk.stream && !dk.hand.seen && el > 12 && dk.taps > 4) { dk.camOn = false; dkCamOff(); render(true); } // 一直用手指玩：镜头关掉，手机不会热
    if (inG && G.ph === 'play' && el >= DK.TIME && !dk.sent && !buzz) { dk.sent = 1; const m = dk.my, seed = G.seed, q = [m.shots, m.made, m.dunks, m.breaks, m.lost, m.best]; if (m.shots || m.breaks || m.lost) saveSure(st => { const g = st.g; if (!g || g.seed !== seed || !g.pts) return false; (g.st = g.st || {})[me.id] = q; }); }
    dk.shake = Math.max(0, dk.shake - dt * 1.6); dk.rimBend = Math.max(0, dk.rimBend - dt * 2.2);
    if (run && el > DK.TIME - 10) { const s = Math.ceil(DK.TIME - el); if (s !== dk.tickS) { dk.tickS = s; sfx.tick(); } }
    if (role === 'host' && G.ph === 'play') {
      if (run) for (const id of G.ids) if (isBot(id)) dkBot(G, id, now);
      if (el > DK.TIME + 2.7 && !dk.ended) {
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
      const block = d.fall <= 0 && !(d.upT && now - d.upT < 2500) && d.z < p.z && Math.abs(d.x - p.x) < (d.big ? 1 : 0.75) && p.z - d.z < 1.0;
      if (block) { p.goal = Math.max(p.goal, d.z + 0.95); if (now - p.dribT < 450) { pos.stuck += dt; if (now - pos.hintT > 1800) { pos.hintT = now; dkPop(dk.hand.st === 'ok' ? '🛑 被挡住了！手快快往旁边甩' : '🛑 被挡住了！往左或右滑一下', '#ffa8a8'); } } }
      else pos.stuck = Math.max(0, pos.stuck - dt * 0.5);
      if (p.z > p.goal) p.z = Math.max(p.goal, p.z - 3.2 * dt);
      if (pos.stuck > DK.STUCK) { dk.my.lost++; dkKeep(); dkMiss(now, '🫳 被抄走了！'); sfx.lose(); return; }
      if (now - pos.t0 > DK.CLOCK * 1000) { dkMiss(now, '⏰ 10 秒没出手，换球'); return; }
    }
    // 防守：站在人和篮框中间、跟着左右；倒了就躺一下，起来再追
    if (d.fall > 0) { d.fall -= dt; if (d.fall <= 0) d.upT = now; }
    else if (pos.ph === 'live' || pos.ph === 'shot') {
      const spd = (d.big ? 0.4 : 0) + Math.min(3.4, DK.DSPD + 0.18 * dk.lv) * (d.upT && now - d.upT < 3000 ? 0.75 : 1);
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
        if (b.make) { b.after = { t: 0, x: 0, y: DK.RY, z: 0, vx: 0, vy: -1.5, vz: 0.2 }; sfx.big(); fx.vib(40); dkScore((b.three ? 3 : 2) + (pos.broke ? 1 : 0), b.three ? (b.nice ? '💎 空心三分！' : '🎯 三分！') : pos.broke ? '💥 晃倒再进' : b.nice ? '💎 空心球' : '🏀 进了', b.three ? '#ffe066' : '#fff', 1); if (b.three) fx.confetti(30); }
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
    bt.made++; bt.pts += (r < 0.75 ? 2 : r < 0.9 ? 3 : 4) * (dkEl(G) > DK.TIME - DK.LAST ? 2 : 1); if (r > 0.86) { const L = G.ids.filter(x => !isBot(x)).sort((a, b) => (G.pts[b] || 0) - (G.pts[a] || 0)); if (L[0]) { bcast({ t: 'dkg', id, to: L[0] }); dkMsg({ t: 'dkg', id, to: L[0] }); } } // 电脑也会来守第一名
    const seed = G.seed, v = { ...bt };
    save(st => { const g = st.g; if (!g || g.ph !== 'play' || g.seed !== seed) return false; g.pts[id] = v.pts; g.made[id] = v.made; });
  }
  // ── 画：人后面的第三人称镜头（自己做透视）──
  const dkWide = (W, H) => W > H * 1.3, dkF = (W, H) => (dkWide(W, H) ? H * 1.8 : Math.min(H * 1.45, W * DK.FK)); // 横放：镜头低一点、近一点，人才不会太小
  function dkProj(c, tg, W, H) {
    let fx_ = tg.x - c.x, fy = tg.y - c.y, fz = tg.z - c.z; const fl = Math.hypot(fx_, fy, fz); fx_ /= fl; fy /= fl; fz /= fl;
    const rx = -fz, rz = fx_, rl = Math.hypot(rx, rz), Rx = rx / rl, Rz = rz / rl, ux = -Rz * fy, uy = Rz * fx_ - Rx * fz, uz = Rx * fy;
    const F = dkF(W, H), cy = H * DK.CY;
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
    return { x: p.x + 0.44 * side, y, z: p.z - 0.18 };
  }
  // 人：自己选的那个人物（ppl.js 先画好，这里只是搬图）
  function dkPerson(ctx, P, o) { // o：id x y z view anim t mood dir rot ring h name nameC
    const q = P(o.x, 0.001, o.z), k = q.k; if (q.zc < 0.6) return null; const h = (o.h || 1.7) * k, y = q.y - (o.y || 0) * k;
    ctx.fillStyle = 'rgba(12,8,30,.32)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.42 * k, 0.12 * k, 0, 0, 7); ctx.fill();
    if (o.ring) { ctx.strokeStyle = o.ring; ctx.lineWidth = 0.05 * k; ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.55 * k, 0.17 * k, 0, 0, 7); ctx.stroke(); }
    pplDraw(ctx, o.id, q.x, y, h, { anim: o.anim, t: o.t, view: o.view, dir: o.dir, mood: o.mood, rot: o.rot, shadow: false, step: o.step || 1.3 });
    if (o.name) pplTag(ctx, o.name, q.x, y - h * 1.06, o.ts || 12, pcolor(o.id), o.id === me.id); return { x: q.x, y: y - h, k };
  }
  function dkWarm(g) { const px = 220 * Math.min(2, window.devicePixelRatio || 1), oth = g.ids.filter(i => i !== me.id); if (typeof pplWarm !== 'function') return; if (g.ids.includes(me.id)) pplWarm([me.id], px, [{ anim: 'run', view: 'back' }, { anim: 'idle', view: 'back' }, { anim: 'jump', view: 'back' }]); pplWarm(oth.slice(0, 3), px * 0.8, [{ anim: 'walk', view: 'front' }, { anim: 'ko', view: 'front' }]); }
  // 场边的朋友：进球会跳、会喊
  function dkSay(id, txt) { if (!dk) return; dk.say[id] = { txt, at: performance.now() }; dk.hop[id] = performance.now(); }
  const DK_Y = [['👏 好球！', 640, 880], ['😝 嘘～', 420, 200], ['🔨 打铁！', 200, 150]];
  function dkYell(k) { const y = DK_Y[k]; if (!dk || !y || !f2Cd('dky', 700)) return; bcast({ t: 'dky', id: me.id, k }); dkPop(y[0], '#ffe066'); tkTone(y[1], 0.16, 0.14, { to: y[2], w: 'triangle' }); fx.vib(12); }
  const dkTgt = G => G.ids.filter(i => i !== me.id).sort((a, b) => ((G.pts[b] || 0) - (G.pts[a] || 0)) || (a < b ? -1 : 1))[0]; // 现在最高分的那个（不是自己）
  function dkGuard() { const G = dkG(); if (!G || !dk || G.ph !== 'play' || dkEl(G) >= DK.TIME) return; if (!dk.tok) { dkPop('先晃倒一个人，才可以去守别人', '#ced4da'); return; } const to = dkTgt(G); if (!to) return; dk.tok--; dkGdUi(); bcast({ t: 'dkg', id: me.id, to }); if (isBot(to) && dk.bots[to]) dk.bots[to].next += 4500; dkPop(`😈 你跑去守 ${dkNm(to)}`, '#ff8787'); dkSay(to, '不要来！'); tkTone(300, 0.2, 0.15, { to: 120, w: 'sawtooth' }); }
  function dkGdUi() { const b = document.getElementById('dkGd'), G = dkG(); if (!b || !G || !dk) return; const to = dkTgt(G); b.classList.toggle('on', dk.tok > 0); const t = dk.tok ? `😈 去守 ${to ? dkNm(to) : ''}` : '😈 晃倒人才可以守人'; if (b.textContent !== t) b.textContent = t; }
  function dkMsg(m) {
    const G = dkG(); if (!G || !dk || !m || m.id === me.id && !isBot(m.id) || !G.ids.includes(m.id) && !s6In(m.id)) return; const now = performance.now();
    if (m.t === 'dky') { const y = DK_Y[m.k | 0]; if (!y || now - ((dk.say[m.id] || {}).at || -1e9) < 500) return; dkSay(m.id, y[0]); if (dk.df.who === m.id || G.ids.length > 5) dkPop(`${dkNm(m.id)}：${y[0]}`, '#ffe066'); tkTone(y[1], 0.13, 0.09, { to: y[2], w: 'triangle' }); }
    else if (m.t === 'dkg') { if (m.to !== me.id || !G.ids.includes(m.id)) { if (G.ids.includes(m.to)) dkSay(m.id, `去守 ${dkNm(m.to)}`); return; } if (now - dk.gdAt < 14000) return; dk.gdAt = now; dk.guard = m.id; if (G.ids.includes(me.id)) { dkPop(`😈 ${dkNm(m.id)} 下一球来守你`, '#ff8787'); fx.vib([30, 30, 30]); } }
    else if (m.t === 'dkb') { if (m.to === me.id) { dkPop(`😂 你被 ${dkNm(m.id)} 晃倒了！`, '#ffd43b', 1); sfx.err(); fx.vib([40, 30, 80]); } else if (G.ids.includes(m.to)) dkSay(m.id, `晃倒 ${dkNm(m.to)}！`); }
  }
  // 字：一样的字只画一次，之后搬图（影子很贵）
  function dkT(ctx, txt, x, y, z, col, al = 0) { txt = String(txt); const w = z * (txt.length * 0.56 + 0.7); pplBake(ctx, `dkt${txt}|${z}${col}${al}`, x, y, al > 0 ? 3 : al < 0 ? w * 2 : w, z * 0.9, al > 0 ? w * 2 : al < 0 ? 3 : w, z * 0.9, g => { g.font = `900 ${z}px sans-serif`; g.textAlign = al > 0 ? 'left' : al < 0 ? 'right' : 'center'; g.textBaseline = 'middle'; g.lineWidth = Math.max(3, z * 0.2); g.strokeStyle = 'rgba(16,8,40,.85)'; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); }); }
  // 倒数的时候先把等一下会出现的字画好，一格一句
  function dkPre(ctx) {
    if (!dk.pre) { dk.pre = [['👆 点画面，往前走', 17, '#fff'], ['↔️ 往左或右滑，晃倒他！', 17, '#ffe066'], ['💨 他倒了！一直点，冲去篮下', 17, '#fff'], ['🔥 往上滑，灌篮！', 17, '#ffb066'], ['🎯 三分线外', 14, '#ffe066'], ['💫', 16, '#fff'], ['⭐', 16, '#fff'], ['💥 晃倒了！', 32, '#ffd43b'], ['🔥 灌篮！ +2', 32, '#ff922b'], ['🏀 进了 +2', 32, '#fff'], ['太小力', 11, '#fff'], ['太大力', 11, '#fff'], ['+2', 14, '#fff'], ['+3', 14, '#fff'], ['1:30', 26, '#fff'], ['1:29', 26, '#fff']]; }
    const q = dk.pre.shift(); if (q) dkT(ctx, q[0], -999, -999, q[1], q[2]);
  }
  // 夜晚的街球场：天、楼、灯、铁网画一次存起来；观众分两排，每格只是整排搬上搬下
  function dkSky(g, w, h) {
    const R = rng32(77); let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#150c3a'); gr.addColorStop(0.55, '#4a2076'); gr.addColorStop(0.82, '#c2487a'); gr.addColorStop(1, '#ff9a5c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) g.fillRect(R() * w, R() * h * 0.45, 0.035, 0.035);
    for (let b = 0; b < 2; b++) for (let x = -0.5; x < w; ) { const bw = 1.1 + R() * 1.6, bh = (b ? 2.6 : 3.9) + R() * 2.2; g.fillStyle = b ? '#23123f' : '#3a1d5e'; g.fillRect(x, h - bh, bw + 0.02, bh); for (let yy = h - bh + 0.25; yy < h - 0.4; yy += 0.36) for (let xx = x + 0.16; xx < x + bw - 0.2; xx += 0.32) if (R() < 0.42) { g.fillStyle = ['#ffd76a', '#ffb35c', '#8fd6ff'][Math.floor(R() * 3)]; g.globalAlpha = b ? 0.9 : 0.5; g.fillRect(xx, yy, 0.14, 0.18); g.globalAlpha = 1; } x += bw + (b ? 0.25 : 0); }
    for (const fx_ of [0.2, 0.8]) { const x = w / 2 + (fx_ - 0.5) * Math.min(w, 9), y = h - 6.2; g.fillStyle = '#150a2c'; g.fillRect(x - 0.05, y, 0.1, 6.2); gr = g.createRadialGradient(x, y, 0.1, x, y, 2.4); gr.addColorStop(0, 'rgba(255,244,200,.95)'); gr.addColorStop(0.18, 'rgba(255,226,150,.5)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(x - 2.4, y - 2.4, 4.8, 4.8); g.fillStyle = '#fffbe6'; for (let i = -1; i <= 1; i++) g.fillRect(x + i * 0.3 - 0.12, y - 0.1, 0.24, 0.2); }
  }
  function dkFans(row) { return (g, w, h) => { const R = rng32(31 + row * 7), sk = ['#f1c7a0', '#d9a06c', '#a9703f', '#ffd9b8'], cl = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#da77f2', '#ff922b', '#f8f9fa', '#38d9a9'], hr = ['#2b1b10', '#4a2c17', '#1a1a2e', '#7a4a21']; for (let l = 0; l < 2; l++) for (let x = 0.2 + l * 0.3; x < w; x += 0.62) { const y = h - 1.05 + l * 0.42 - (row ? 0 : 0.1), c = cl[Math.floor(R() * 8)], S = sk[Math.floor(R() * 4)], up = R() < 0.4, j = (R() - 0.5) * 0.12, r = 0.19; g.save(); g.translate(x + j, y + j * 0.5); g.lineCap = 'round'; g.strokeStyle = S; g.lineWidth = 0.1;
    if (up) { g.beginPath(); g.moveTo(-0.2, 0.32); g.lineTo(-0.3, -0.14); g.moveTo(0.2, 0.32); g.lineTo(0.3, -0.14); g.stroke(); } g.fillStyle = c; g.beginPath(); g.ellipse(0, 0.62, 0.27, 0.44, 0, 0, 7); g.fill(); g.fillStyle = S; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = R() < 0.3 ? c : hr[Math.floor(R() * 4)]; g.beginPath(); g.arc(0, -0.04, r * 1.08, Math.PI * 0.98, Math.PI * 2.02); g.fill(); g.fillStyle = '#241338'; g.fillRect(-0.08, 0, 0.035, 0.05); g.fillRect(0.05, 0, 0.035, 0.05); g.fillRect(-0.05, 0.09, 0.1, 0.025); g.restore(); }
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = row ? 'rgba(40,18,80,.24)' : 'rgba(40,18,80,.46)'; g.fillRect(0, 0, w, h); }; }
  function dkDraw(G, el) {
    const cv = dk.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const now = performance.now(), p = dk.pl, d = dk.df, inG = G.ids.includes(me.id), ts = now / 1000, fn = ++dk.fn; if (fn === 3) dkWarm(G); if (fn > 12 && el < -0.2) dkPre(ctx); // 刚开始和倒数：一格只做一件，旧手机才不会停 ctx.lineJoin = 'round';
    // 镜头跟着人（灌篮时拉近一点）
    const LD = dkWide(W, H), dz = dk.pos.ph === 'dunk' ? 0.85 : 1, want = { cx: p.x * 0.8 + (d.off || 0) * 0.7, cy: (LD ? 2.7 : 4) + p.y * 0.4, cz: p.z + 6.4 * dz, tx: p.x * 0.55, ty: 1.7 + p.y * 0.5 + (LD ? (DK.Z0 - p.z) * 0.13 : 0), tz: p.z * 0.4 - 1.3 };
    const C = dk.cam || (dk.cam = { ...want }); for (const k in want) C[k] += (want[k] - C[k]) * 0.12;
    ctx.save(); if (dk.shake > 0) ctx.translate((Math.random() - 0.5) * 16 * dk.shake, (Math.random() - 0.5) * 12 * dk.shake);
    const P = dkProj({ x: C.cx, y: C.cy, z: C.cz }, { x: C.tx, y: C.ty, z: C.tz }, W, H);
    // 墙 + 观众
    const wall = P(0, 0, -3.2), horizon = Math.max(0, Math.min(H, wall.y));
    const F = dkF(W, H), hw = Math.ceil(W / 2 / (F / 17) + 1.6), K = Math.min(130, Math.ceil(F / 13 * Math.min(1.5, dpr) / 5) * 5), id = `${hw}|${K}`;
    const wal = (o, z, y1, dy) => { const a = P(-o.w / 2, y1, z), b = P(o.w / 2, y1, z), c = P(-o.w / 2, y1 - o.h, z), w = o.c.width, h = o.c.height, m = ctx.getTransform(); ctx.transform((b.x - a.x) / w, (b.y - a.y) / w, (c.x - a.x) / h, (c.y - a.y) / h, a.x, a.y + dy); ctx.drawImage(o.c, 0, 0); ctx.setTransform(m); };
    ctx.fillStyle = '#150c3a'; ctx.fillRect(-20, -20, W + 40, horizon + 21); const lay = (k, n, ...v) => (fn > n || bgkMem.has(k + id) ? bgkLayer(k + id, hw * 2, ...v) : null), wa = (o, ...v) => { if (o) wal(o, ...v); }; wa(lay('dksky', 4, 9.6, K, dkSky, 1), -3.6, 9.6, 0);
    const ch = dk.net && now - dk.net < 1600 ? 9 : 1.2, b0 = Math.abs(Math.sin(now / 170)) * ch, b1 = Math.abs(Math.sin(now / 170 + 1.4)) * ch; wa(lay('dkf0', 6, 1.9, K, dkFans(0)), -3.5, 3.1, -b0); wa(lay('dkf1', 8, 1.9, K, dkFans(1)), -3.35, 2.35, -b1);
    const l0 = P(0, 1.15, -3.2), l1 = P(0, 0.62, -3.2); let gr = ctx.createLinearGradient(0, l0.y, 0, l1.y); gr.addColorStop(0, '#ff7a1a'); gr.addColorStop(1, '#d6336c'); ctx.fillStyle = gr; ctx.fillRect(-20, l0.y, W + 40, l1.y - l0.y);
    const bz = Math.max(8, Math.round((l1.y - l0.y) * 0.62)), off = (now / 25) % 240; for (let x = -off; x < W + 240; x += 240) dkT(ctx, 'STREET ⛹️ JK', x, (l0.y + l1.y) / 2, bz, '#fff');
    ctx.fillStyle = '#1b1035'; ctx.fillRect(-20, l1.y, W + 40, horizon - l1.y + 1);
    // 地（漆过的街头球场）+ 线
    gr = ctx.createLinearGradient(0, horizon, 0, H); gr.addColorStop(0, '#245a86'); gr.addColorStop(1, '#3f8fbf'); ctx.fillStyle = gr; ctx.fillRect(-20, horizon, W + 40, H - horizon + 20);
    const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([x, z], i) => { const q = P(x, 0.001, z); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
    const line = pts => { ctx.beginPath(); let st = 0; pts.forEach(([x, z]) => { const q = P(x, 0.001, z); if (q.zc < 0.3) { st = 0; return; } st ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); st = 1; }); ctx.stroke(); };
    const arc = (r, cz, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; o.push([Math.cos(t) * r, cz + Math.sin(t) * r]); } return o; }, a3 = Math.acos(6.6 / DK.THREE), a3p = [[-6.6, -1.2], ...arc(DK.THREE, 0, Math.PI - a3, a3, 28), [6.6, -1.2]];
    poly(a3p, '#6a4fc0'); poly([[-2.45, -1.2], [2.45, -1.2], [2.45, 4.6], [-2.45, 4.6]], '#f0683c');
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; line([[-7.5, -1.2], [7.5, -1.2]]); line([[-2.45, -1.2], [-2.45, 4.6], [2.45, 4.6], [2.45, -1.2]]);
    line(arc(1.8, 4.6, 0, Math.PI, 24)); line(arc(1.25, 0, 0, Math.PI, 20));
    line(a3p);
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
    // 场边的朋友：站在底线后面，进球会跳、喊话有气泡；正在守你的那个不在场边
    const fr = G.ids.filter(i => i !== me.id && i !== d.who), hwz = Math.min(4.2, (W / 2) / (F / Math.max(4, C.cz + 1.9))), SL = [-0.52, 0.52, -0.84, 0.84]; fr.sort((a, b) => ((dk.say[b] || {}).at || 0) - ((dk.say[a] || {}).at || 0)); if (!dk.sl || dk.sl.some(i => !fr.includes(i)) || dk.sl.length < Math.min(4, fr.length)) dk.sl = [...(dk.sl || []).filter(i => fr.includes(i)), ...fr.filter(i => !(dk.sl || []).includes(i))].slice(0, 4); const nw = fr[0]; if (nw && dk.say[nw] && now - dk.say[nw].at < 200 && !dk.sl.includes(nw)) dk.sl[dk.sl.length - 1] = nw;
    dk.sl.forEach((i, n) => { const hp = now - (dk.hop[i] || -1e9), jy = hp < 900 ? Math.abs(Math.sin(hp / 900 * Math.PI * 2)) * 0.45 : 0, sy = dk.say[i]; items.push({ z: -1.9 + n * 0.001, f: () => { const q = dkPerson(ctx, P, { id: i, x: C.cx * 0.35 + SL[n] * hwz, z: -1.9, y: jy, view: 'front', anim: hp < 1600 || (dk.net && now - dk.net < 1200) ? 'cheer' : 'idle', t: ts + n, name: fn > 9 + n ? dkNm(i) : '', ts: 10, step: 1.5, h: 1.75 }); if (q && sy && now - sy.at < 1900) dkT(ctx, sy.txt, clamp(q.x, 46, W - 46), q.y - 0.55 * q.k - 6, 14, '#fff'); } }); });
    const dj = d.jump && now - d.jump < 500, dl = d.fall > 0, sad = !dl && dk.pos.ph !== 'live' && dk.net && now - dk.net < 1500; items.push({ z: d.z, f: () => { const q = dkPerson(ctx, P, { id: d.who, x: d.x + (p.z > d.z ? (d.off || 0) * (LD ? 1.5 : 1) * (dl ? 0.4 : 1) * clamp((p.z - d.z) / 0.6, 0, 1) : 0) + (dl ? d.fdir * 0.35 * Math.min(1, (DK.FALL - d.fall) / 0.3) : 0), z: d.z, y: dj ? 0.55 * Math.sin(Math.PI * (now - d.jump) / 500) : 0, view: d.z < p.z ? 'front' : 'back', anim: dl ? 'ko' : dj ? 'jump' : sad ? 'cry' : dk.pos.ph === 'live' ? 'walk' : 'idle', t: dl ? DK.FALL - d.fall : dj ? (now - d.jump) / 1000 : ts, h: d.big ? 2.05 : 1.75, ring: d.big ? '#ff4d4d' : 0, name: fn > 7 ? (d.big ? '😈 ' : '') + dkNm(d.who) : '' }); if (q && dl) for (let i = 0; i < 3; i++) { const a = now / 250 + i * 2.1; dkT(ctx, i % 2 ? '⭐' : '💫', q.x + Math.cos(a) * 0.45 * q.k, q.y + 1.05 * q.k + Math.sin(a) * 0.14 * q.k, 16, '#fff'); } } });
    if (inG) {
      const bp = dkBallPos(now), shooting = dk.pos.ph === 'shot' && dk.ball && dk.ball.t < 0.45, mv = dk.pos.ph === 'live' && (p.z > p.goal + 0.02 || Math.abs(p.tx - p.x) > 0.06), xo = now - p.xoT < 260, won = dk.net && now - dk.net < 1700 && !dunking, sa = shooting ? now - dk.shotT : 0;
      items.push({ z: p.z, f: () => dkPerson(ctx, P, { id: me.id, x: p.x, z: p.z, y: p.y + (shooting ? 0.4 * Math.sin(Math.PI * Math.min(1, sa / 450)) : 0), view: 'back', dir: p.hand, anim: dunking || shooting ? 'jump' : won ? 'cheer' : mv || xo ? 'run' : 'idle', t: dunking ? (now - D.t0) / 1000 : shooting ? sa / 1000 + 0.12 : ts, rot: xo ? p.xoDir * 0.28 * Math.sin(Math.PI * (now - p.xoT) / 260) : 0 }) });
      // 球
      let ball = null;
      if (dk.pos.ph === 'live' || (dk.pos.ph === 'done' && !dk.ball && !D)) ball = dk.pos.ph === 'live' ? bp : null;
      if (dk.pos.ph === 'shot' && dk.ball) { const b = dk.ball; if (b.after) ball = b.after; else { const e = Math.min(1, b.t / b.T); ball = { x: b.x0 + (b.x1 - b.x0) * e, z: b.z0 + (b.z1 - b.z0) * e, y: b.y0 + (DK.RY + 0.12 - b.y0) * e + b.h * 4 * e * (1 - e) }; } }
      if (dk.pos.ph === 'done' && dk.ball && dk.ball.after) ball = dk.ball.after;
      if (dunking) ball = D.ball || (now - D.t0 < 450 ? { x: p.x + 0.2 * p.hand, y: p.y + 2.1, z: p.z - 0.1 } : { x: 0, y: Math.max(0.12, DK.RY - (now - D.t0 - 450) / 1000 * 5), z: 0.02 });
      if (ball) { const q = P(ball.x, 0.002, ball.z); items.push({ z: ball.z + (ball === bp ? 0.3 : 0.01), f: () => { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.13 * q.k, 0.05 * q.k, 0, 0, 7); ctx.fill(); const s = P(ball.x, ball.y, ball.z); hpBallDraw(ctx, s, (dk.ball && dk.ball.rot) || now / 200, 0.12); } }); }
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
    const now = performance.now(), fn = dk.fn, inG = G.ids.includes(me.id), left = Math.max(0, Math.ceil(DK.TIME - Math.max(0, el)));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const LD = dkWide(W, H), tx = LD ? W / 2 - 190 : W / 2; ctx.fillStyle = 'rgba(16,8,40,.7)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(tx - 52, 8, 104, 42, 12); else ctx.rect(tx - 52, 8, 104, 42); ctx.fill();
    dkT(ctx, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, tx, 30, 26, left <= 10 && el >= 0 ? '#ff6b6b' : '#fff');
    if (inG) {
      const m = dk.my, rx = W - 14 - nzAt(1); dkT(ctx, m.pts, rx, 30, 32, '#ffd43b', -1); dkT(ctx, `进 ${m.made}/${m.shots}`, rx, 57, 12, '#fff', -1); dkT(ctx, `🔥${m.dunks} 💥${m.breaks}`, rx, 74, 12, '#fff', -1); if (m.streak >= 2) dkT(ctx, `🔥×${m.streak}`, rx, 94, 15, '#ff922b', -1);
      // 这个回合的秒数（10 秒）+ 离框多远
      if (dk.pos.ph === 'live' && el >= 0 && el < DK.TIME) { const r = Math.max(0, 1 - (now - dk.pos.t0) / (DK.CLOCK * 1000)), bw = LD ? 104 : Math.min(200, W * 0.5); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(tx - bw / 2, 56, bw, 6); ctx.fillStyle = r < 0.3 ? '#ff6b6b' : '#51cf66'; ctx.fillRect(tx - bw / 2, 56, bw * r, 6);
        const dist = dkDist(); if (dist >= DK.THREE - 0.05) dkT(ctx, '🎯 三分线外', tx, 78, 14, '#ffe066'); }
    }
    if (dk.gauge && now - dk.gauge.at < 1500 && now - dk.gauge.at > 250) { const q = dk.gauge, bw = 150, x = W / 2 - bw / 2, y = H * 0.27 + 74, v = clamp(q.e / 2.4, -1, 1); ctx.fillStyle = 'rgba(16,8,40,.75)'; ctx.fillRect(x - 3, y - 3, bw + 6, 16); ctx.fillStyle = '#e8590c'; ctx.fillRect(x, y, bw, 10); ctx.fillStyle = '#40c057'; ctx.fillRect(x + bw / 2 - bw / 4.8, y, bw / 2.4, 10); ctx.fillStyle = '#fff'; ctx.fillRect(x + bw / 2 + v * bw / 2 - 2, y - 5, 4, 20); dkT(ctx, '太小力', x + 22, y + 24, 11, '#fff'); dkT(ctx, '太大力', x + bw - 22, y + 24, 11, '#fff'); }
    // 镜头小画面 + 骨架
    if (dk.video && dk.video.readyState >= 2 && dk.video.videoWidth) {
      const vw = 100, vh = 75, vx = 10 + nzAt(0), vy = 10, v = dk.video;
      vidPip(ctx, v, vx, vy, vw, vh);
      const ph = dk.hand.ph, col = ph === 'push' || ph === 'follow' ? '#ff922b' : ph === 'set' ? '#4dabf7' : dk.hand.st === 'ok' ? '#2ecc71' : '#f6c344';
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(vx, vy, vw, vh);
      const L = dk.hand.lm; if (dk.hand.st === 'ok' && L) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); for (const [i, j] of HP_CONN) { ctx.moveTo(vx + L[i].x * vw, vy + L[i].y * vh); ctx.lineTo(vx + L[j].x * vw, vy + L[j].y * vh); } ctx.stroke(); ctx.lineCap = 'butt'; }
    }
    if (inG && G.ph === 'play' && el < DK.TIME) {
      const hs = { ok: '✋ 认到手', look: '✋ 手举到镜头前', load: '⏳ 载入认手…', cam: '📷 等镜头…', nocam: '📷 没有镜头', nohand: '📷 认不了手' }[dk.hand.st] || '', handOk = dk.hand.st === 'ok';
      if (hs && dk.video) dkT(ctx, hs, 10 + nzAt(0), 98, 12, '#fff', 1);
      const recent = (t) => now - t < 350, ph = dk.hand.ph;
      const steps = handOk ? [['🏀 上下拍 = 往前', recent(dk.pl.dribT), '#2ecc71'], ['↔️ 快甩 = 晃倒', recent(dk.pl.xoT), '#a78bfa'], ['✋停 → ⬆️推 = 投', ph === 'set' || ph === 'push' || ph === 'follow', '#ff922b']]
        : [['👆 点 = 往前', recent(dk.pl.dribT), '#2ecc71'], ['↔️ 滑 = 晃倒', recent(dk.pl.xoT), '#a78bfa'], ['⬆️ 往上滑 = 投', false, '#ff922b']];
      const pill = dk.lv < (LD ? 1 : 4), bw = Math.min(124, (W - 24) / 3 - 4);
      if (pill && fn > 14) steps.forEach(([t, on, c], i) => pplBake(ctx, `dkp${t}${on ? 1 : 0}${bw}`, W / 2 + (i - 1) * (bw + 6), H - 24, bw / 2 + 1, 15, bw / 2 + 1, 15, g => { g.fillStyle = on ? c : 'rgba(16,8,40,.62)'; g.beginPath(); if (g.roundRect) g.roundRect(-bw / 2, -14, bw, 28, 14); else g.rect(-bw / 2, -14, bw, 28); g.fill(); g.font = '800 12px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#111' : '#fff'; g.fillText(t, 0, 0); }));
      if (dk.pos.ph === 'live' && el >= 0) { // 现在要做什么：一句
        const fr = dkFront(), dist = dkDist(), t = dist < DK.DUNK ? (handOk ? '🔥 停一下 → 往上推，灌篮！' : '🔥 往上滑，灌篮！') : fr ? (handOk ? '↔️ 手快快往旁边甩，晃倒他！' : '↔️ 往左或右滑，晃倒他！') : dk.pos.broke ? (handOk ? '💨 他倒了！拍球冲去篮下' : '💨 他倒了！一直点，冲去篮下') : handOk ? '🏀 手上下拍，往前走' : '👆 点画面，往前走'; dkT(ctx, t, W / 2, H - (pill ? 58 : 26) + Math.sin(now / 160) * 2, 17, dist < DK.DUNK ? '#ffb066' : fr ? '#ffe066' : '#fff'); }
      if (el > DK.TIME - DK.LAST) dkT(ctx, '🔥 双倍', tx + 84, 30, 14, '#ff922b');
    }
    dk.pops = dk.pops.filter(q => now - q.at < 1500);
    dk.pops.forEach((q, i) => { const t = (now - q.at) / 1500; ctx.globalAlpha = Math.min(1, 2.2 - t * 2.2); ctx.textAlign = 'center'; ctx.font = `900 ${q.big ? 32 : 17}px sans-serif`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const y = H * 0.27 + (q.big ? 0 : 36 + (i % 2) * 22) - t * 40, z = Math.min(q.big ? 32 : 17, (W - 24) / (q.txt.length * 0.95)), u = q.big ? 1 + 0.5 * Math.max(0, 1 - t * 9) : 1; if (u > 1) { ctx.save(); ctx.translate(W / 2, y); ctx.scale(u, u); ctx.font = `900 ${z}px sans-serif`; ctx.strokeText(q.txt, 0, 0); ctx.fillStyle = q.c; ctx.fillText(q.txt, 0, 0); ctx.restore(); } else dkT(ctx, q.txt, W / 2, y, Math.round(z), q.c); });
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
      if (!dk || !dk.sw) return; const pts = dk.sw.pts; dk.sw = null; dk.taps++; pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      const W = c.clientWidth || 390, H = c.clientHeight || 600, r = c.getBoundingClientRect(), end = pts[pts.length - 1], first = pts[0], ref = pts.find(p => end.t - p.t <= 120) || first;
      const dx = end.x - first.x, dy = first.y - end.y, now = performance.now();
      if (dy > H * 0.06 && dy > Math.abs(dx)) { const dt = Math.max(16, end.t - ref.t) / 1000; dkShoot((ref.y - end.y) / H / dt / DK.SWIPE, Math.atan2(dx, dy) * 180 / Math.PI, 'swipe', 1); return; }
      if (Math.abs(dx) > W * 0.08) { dkCross(Math.sign(dx), now); return; }
      if (dkLive()) { const fxp = (end.x - r.left) / W; dk.pl.tx = clamp(dk.pl.x + (fxp < 0.35 ? -0.8 : fxp > 0.65 ? 0.8 : 0), -DK.XMAX, DK.XMAX); }
      dkBounce(now);
    };
  }
  // 打完：一句话、好笑的称号（g.st 是每个人自己在时间到的时候交的：出手、进、扣、晃、被抄、最多连进）
  const dkTale = g => { const a = g.rank[0], b = g.rank[1], p = g.pts || {}, d = (p[a] || 0) - (p[b] || 0); return !b ? '一个人的球场' : !(p[a] || 0) ? '大家都没有进球，球框很寂寞' : d <= 2 ? `只差 ${d} 分，差点被翻盘` : d >= 15 ? `赢 ${d} 分，把 ${pname(b)} 打到想回家` : `赢 ${pname(b)} ${d} 分`; };
  function dkAw(g) {
    const S1 = g.st || {}, L = [], ids = g.ids, best = f => ids.map(i => [i, f(i)]).sort((a, b) => b[1] - a[1])[0], q = (i, k) => (S1[i] || [])[k] || 0, add = (x, min, e, t) => { if (x && x[1] >= min && !L.some(y => y[0] === x[0])) L.push([x[0], e, `${f2Nm(x[0])} ${t(x[1], x[0])}`]); };
    add(best(i => q(i, 0) - q(i, 1)), 4, '🔨', n => `打铁 ${n} 次，可以开五金店了`); add(best(i => Math.max(q(i, 2), (g.dunks || {})[i] || 0)), 2, '🔥', n => `扣了 ${n} 次，篮框要赔钱`); add(best(i => Math.max(q(i, 3), (g.breaks || {})[i] || 0)), 2, '💥', n => `晃倒 ${n} 个人，脚踝杀手`); add(best(i => q(i, 4)), 2, '🫳', n => `被抄走 ${n} 次，球像借来的`); add(best(i => q(i, 5)), 4, '🎯', n => `连进 ${n} 球，手烫到冒烟`); add(best(i => (q(i, 0) >= 5 ? q(i, 1) / q(i, 0) : 0)), 0.75, '💎', n => `命中率 ${Math.round(n * 100)}%，神射手`); return L.slice(0, 4);
  }
  GAMES.dunk = {
    icon: '⛹️', name: '街球单挑', sub: '运球、胯下晃倒人、暴扣', tags: ['动作', '派对'], color: '#e8590c', min: 1, max: 12, chips: false, full: true, fresh: 3,
    how: '每个人在自己手机跟电脑防守的单挑，90 秒拿最多分的赢。手机立起来，全部用手对着镜头玩：手上下拍 = 运球往前走（拍一下走一步），手在画面往左 / 右 = 人往左 / 右走；防守的人挡在面前就把手快快往旁边甩 = 胯下，他会被晃倒 💥。想投就停下来举手停一下 → 往上推（推的速度 = 力，往哪边 = 方向，压手腕比较准）；走到篮下这样推 = 灌篮 🔥。被挡住太久会被抄走，一个回合 10 秒没出手也换球。进球 2 分、三分线外 3 分、灌篮 2 分；晃倒人之后进球 +1、灌篮 +2；连进 3 球起每球再 +1。没有镜头：点 = 运球、左右滑 = 胯下、往上滑 = 投。晃倒一个人，就可以按「去守」跑去别人的球场守他一球（他晃倒你会多 1 分）。最后 15 秒全部双倍。',
    settings() { return '<p class="hint">第一次要下载认手的模型（约 8MB），等几秒。手机立起来放远一点，让镜头看到你整只手上下拍。一个人也可以玩（电脑陪你比分）。想纯投篮的玩「🏀 手势投篮」。</p>'; },
    start(st, ids) {
      ids = ids.slice(); let k = 0;
      if (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', pts: {}, made: {}, dunks: {}, breaks: {}, rank: [], t0: Date.now() };
    },
    view: st => st.g, stop: dkStop, onMsg: m => dkMsg(m),
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', camOn = !dk || dk.camOn, pts = g.pts || {}, made = g.made || {}, dn = g.dunks || {}, bk = g.breaks || {};
      const order = g.ids.slice().sort((a, b) => ((pts[b] || 0) - (pts[a] || 0)) || ((made[b] || 0) - (made[a] || 0)));
      const end = done ? `<div class="endcard"><h3>🏆 ${esc(pname(g.rank[0]))} 街球王</h3><div class="sub">${esc(dkTale(g))}</div>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><span class="hp-st">🏀 ${made[id] || 0}${dn[id] ? ` · 🔥${dn[id]}` : ''}${bk[id] ? ` · 💥${bk[id]}` : ''}</span><b>${pts[id] || 0} 分</b></div>`).join('')}${f2Aw(dkAw(g))}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="dkAgain">再来一局</button><button class="btn" id="dkLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const chips = order.map((id, i) => `<span class="hp-chip ${id === V.you ? 'me' : ''}" data-dk="${esc(id)}"><i>${i + 1}</i>${esc(pchar(id) || '')}<em>${esc(id === V.you ? '你' : pname(id))}</em><b>${pts[id] || 0}</b></span>`).join('');
      return {
        html: `<div class="cv" id="dkcv">${end}</div>${!done ? `<div class="hp-bar dk-bar"><div class="dk-y">${inG ? '<button id="dkGd">😈 晃倒人才可以守人</button>' : ''}${DK_Y.map((y, k) => `<button data-dky="${k}">${y[0]}</button>`).join('')}</div><div class="hp-chips">${chips}</div>${inG ? `<button class="btn" id="dkCam">${camOn ? '📷 关' : '📷 开'}</button>` : ''}</div>` : ''}`,
        bind() {
          const s = dkSetup(V), cv = $('#dkcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          if (inG && !done && !s.camAsk) { s.camAsk = 1; dkCamOn(); }
          on('dkAgain', lobby.start); on('dkLobby', lobby.toLobby);
          const cam = $('#dkCam'); if (cam) cam.onclick = () => { s.camOn = !s.camOn; store.set('pg.cam', s.camOn); if (s.camOn) dkCamOn(); else dkCamOff(); render(true); };
          $$('[data-dky]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); dkYell(+b.dataset.dky); })); const gb = $('#dkGd'); if (gb) { gb.onpointerdown = e => { e.preventDefault(); if (f2Cd('dkg', 400)) dkGuard(); }; dkGdUi(); }
          if (inG && !done) dkTouchBind(s.canvas); else s.canvas.style.pointerEvents = 'none';
          for (const id of g.ids) { const p = pts[id] || 0; if (s.seenPts[id] != null && p > s.seenPts[id] && id !== V.you) { const el = document.querySelector(`.hp-chip[data-dk="${CSS.escape(id)}"]`); if (el) { el.classList.add('up'); fx.pop(el, '+' + (p - s.seenPts[id])); } const n = p - s.seenPts[id]; dkSay(id, n >= 4 ? `😎 +${n}！` : `+${n}`); } s.seenPts[id] = p; }
          if (done && fx.once('dkdone:' + g.seed)) g.rank[0] === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };
