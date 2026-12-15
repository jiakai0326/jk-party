  // ═════════ 🪝 勾勾乐（2026-12-16 加）═════════
  // 俯视的大乱斗：左手摇杆走路（电脑 WASD / 方向键）。右手三个键：
  //  · 👊 打：近身打一下扣血（会自己对准最近的人）
  //  · ⚡ 闪现：往摇杆的方向瞬移一小段（冷却比较长）
  //  · 🪝 勾：按住 = 钩子的方向自己转圈（手指拖着也可以自己转方向），放手才射出去；勾到人 = 拉到你面前 + 晕一下
  // 每人 3 条命，血打光掉一条命、在离大家远的地方复活。最后剩下的人赢；2 分钟到了比命、再比打倒几个。一个人玩加一个电脑。
  // 不可以延迟：自己的走路、出招、钩子全部在自己手机算（按下去马上动），只广播结果：
  //  · 'gom' 位置（50ms 一次，排队时只留最新），别人那边插值平滑
  //  · 'gof' 我射出钩子（起点 + 方向），别人照着画同一条钩子
  //  · 'gox' 打中：出手的人那边判定 → 被打的人自己扣血 / 被拉 / 晕；其他人照着画
  //  · 'gob' 闪现 / 复活：别人那边直接跳过去，不会滑过去
  // 电脑由房主算；别人打中电脑也是送 'gox'，房主那边扣。
  const GOU = { W: 1400, H: 1100, R: 24, SPD: 270, AIM_SPD: 0.7, HP: 100, LIVES: 3, TIME: 120,
    P_CD: 2.5, P_RANGE: 82, P_DMG: 10, P_COMBO: 14, P_ARC: 1.4, P_KB: 46, P_LUNGE: 22, // 👊 打（1 技能）：有冷却；打被勾晕的人 +14（连招）
    F_CD: 6, F_DIST: 200, // ⚡ 闪现
    H_CD: 3.5, H_SPD: 1100, H_BACK: 1500, H_RANGE: 540, H_DMG: 35, H_STUN: 1.2, H_SPIN: 4.2, H_HIT: 22, // 🪝 勾（H_SPIN 弧度 / 秒 ≈ 1.5 秒转一圈）
    INV: 1.6, SEND: 50, BOT_SPD: 0.78, STOP_P: 0.06, STOP_H: 0.09 }; // STOP：打中那一下画面停一下，才有「打到」的感觉
  const GOU_ROCK = [[400, 330, 56], [1000, 330, 56], [700, 550, 74], [400, 770, 56], [1000, 770, 56]]; // 石头：挡人、挡钩子
  const GOU_SPAWN = [[170, 170], [1230, 930], [1230, 170], [170, 930], [700, 140], [700, 960], [140, 550], [1260, 550]];
  let gou = null;
  POS_T.add('gom'); // 位置排队只留最新那个
  (() => { const s = document.createElement('style'); s.textContent = `
.gou-pad{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;justify-content:space-between;align-items:flex-end;padding:10px calc(12px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none}
.gou-pad>*{pointer-events:auto}
.gou-joy{position:relative;width:136px;height:136px;border-radius:50%;background:rgba(255,255,255,.10);border:2px solid rgba(255,255,255,.25);touch-action:none;box-sizing:border-box}
.gou-joy b{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#bfc8d0);box-shadow:0 3px 8px rgba(0,0,0,.5);pointer-events:none}
.gou-joy:not(.on) b{transition:transform .12s ease-out}
.gou-joy small{position:absolute;left:0;right:0;bottom:-16px;text-align:center;font-size:10px;font-weight:800;color:#fff;opacity:.6;pointer-events:none}
.gou-btns{position:relative;width:190px;height:178px;pointer-events:none}
.gou-b{pointer-events:auto;position:absolute;border:0;border-radius:50%;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;line-height:1;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:inset 0 -4px 0 rgba(0,0,0,.35),0 3px 10px rgba(0,0,0,.4);overflow:hidden;padding:0}
.gou-b span{position:relative;z-index:1}
.gou-b small{position:relative;z-index:1;font-size:10px;font-weight:800;margin-top:3px;opacity:.95}
.gou-b::after{content:'';position:absolute;inset:0;background:rgba(0,0,0,.6);transform:scaleY(var(--cd,0));transform-origin:bottom;pointer-events:none}
.gou-b.h{right:0;bottom:0;width:108px;height:108px;background:radial-gradient(circle at 40% 30%,#9b6bff,#5a2bc4);font-size:42px}
.gou-b.p{right:112px;bottom:2px;width:74px;height:74px;background:radial-gradient(circle at 40% 30%,#ff9248,#d9480f);font-size:30px}
.gou-b.f{right:20px;bottom:116px;width:62px;height:62px;background:radial-gradient(circle at 40% 30%,#4dabf7,#1864ab);font-size:26px}
.gou-b .cdn{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;color:#fff;text-shadow:0 2px 4px #000;font-style:normal}
.gou-b .cdn:empty{display:none}
.gou-b.on{transform:scale(.93);filter:brightness(1.25)}
.gou-b.h.on{box-shadow:0 0 0 4px #ffd43b,0 3px 10px rgba(0,0,0,.4)}
`; document.head.appendChild(s); })();

  const gouG = () => S && S.phase === 'play' && S.game === 'hook' && S.g;
  const gouEl = G => fx.t('gouq:' + G.seed) / 1000 - 3.2;
  const gouBody = sp => ({ x: sp[0], y: sp[1], face: Math.atan2(GOU.H / 2 - sp[1], GOU.W / 2 - sp[0]), hp: GOU.HP, stun: 0, inv: GOU.INV, pcd: 0, fcd: 0, hcd: 0, punch: 0, hitT: 0, pull: null, walk: 0, out: 0 });
  const gouOf = id => (!gou ? null : id === me.id ? gou.me : gou.bots[id] || gou.pos[id]);
  const gouSafe = t => !t || t.out || t.inv > 0 || t.i; // 无敌 / 出局：打不到
  function gouStop() { if (!gou) return; cancelAnimationFrame(gou.raf); window.removeEventListener('keydown', gou.kd); window.removeEventListener('keyup', gou.ku); window.removeEventListener('pointerup', gou.pu); window.removeEventListener('pointercancel', gou.pu); gou = null; }
  function gouSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (gou && gou.key === key) return gou; gouStop();
    const i0 = Math.max(0, g.ids.indexOf(me.id)), sp = i => GOU_SPAWN[(i + g.seed) % GOU_SPAWN.length];
    gou = { key, seed: g.seed, canvas: document.createElement('canvas'), me: gouBody(sp(i0)), pos: {}, bots: {}, hooks: [], keys: {}, joy: null, aim: null, hitQ: 0, flashQ: 0, last: performance.now(), sent: 0, fx: [], shk: 0, red: 0, cam: null, ended: 0, hud: 0 };
    g.ids.forEach((id, i) => { if (id === me.id) return; if (isBot(id) && role === 'host') { gou.bots[id] = { ...gouBody(sp(i)), think: 0, tgt: null, wob: 0, sent: 0 }; gou.pos[id] = gou.bots[id]; } else gou.pos[id] = gouBody(sp(i)); });
    const KEYS = { w: 1, a: 1, s: 1, d: 1, arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1 };
    gou.kd = e => { const k = (e.key || '').toLowerCase(); if (KEYS[k]) { gou.keys[k] = 1; if (k.startsWith('arrow')) e.preventDefault(); } if (e.repeat) return; if (k === 'j') gou.hitQ = 1; if (k === 'l' || k === 'shift') gou.flashQ = 1; if (k === 'k' || k === ' ') { e.preventDefault(); gouAimStart('key'); } };
    gou.ku = e => { const k = (e.key || '').toLowerCase(); delete gou.keys[k]; if ((k === 'k' || k === ' ') && gou.aim && gou.aim.src === 'key') gouFire(); };
    // 重画时按钮会被换掉：手指放开一律在 window 收，才不会钩子一直转 / 摇杆一直推
    gou.pu = e => { if (!gou) return; if (gou.aim && gou.aim.pid === e.pointerId) gouFire(); if (gou.joyPid === e.pointerId) { gou.joy = null; gou.joyPid = null; const j = $('#gouJoy'), kn = $('#gouKnob'); if (j) j.classList.remove('on'); if (kn) kn.style.transform = ''; } };
    window.addEventListener('keydown', gou.kd); window.addEventListener('keyup', gou.ku); window.addEventListener('pointerup', gou.pu); window.addEventListener('pointercancel', gou.pu);
    const loop = () => { if (!gou || gou.key !== key) return; gouFrame(); gou.raf = requestAnimationFrame(loop); }; gou.raf = requestAnimationFrame(loop);
    return gou;
  }
  const gouCan = b => !b.out && !(b.stun > 0) && !b.pull && b.hp > 0;
  function gouLive() { const G = gouG(); if (!G || !gou || G.ph !== 'play' || !G.ids.includes(me.id) || !(G.lives[me.id] > 0)) return false; const el = gouEl(G); return el >= 0 && el < GOU.TIME; }
  function gouCollide(b) {
    b.x = clamp(b.x, GOU.R, GOU.W - GOU.R); b.y = clamp(b.y, GOU.R, GOU.H - GOU.R);
    for (const [rx, ry, rr] of GOU_ROCK) { let dx = b.x - rx, dy = b.y - ry, d = Math.hypot(dx, dy); const min = rr + GOU.R; if (d < min) { if (d < 0.01) { dx = 1; dy = 0; d = 1; } b.x = rx + dx / d * min; b.y = ry + dy / d * min; } }
  }
  const gouWall = (x, y) => x < 0 || y < 0 || x > GOU.W || y > GOU.H || GOU_ROCK.some(([rx, ry, rr]) => Math.hypot(x - rx, y - ry) < rr);
  function gouTick(b, dt) { // 冷却、晕、被拉
    b.pcd = Math.max(0, b.pcd - dt); b.fcd = Math.max(0, b.fcd - dt); b.hcd = Math.max(0, b.hcd - dt); b.stun = Math.max(0, b.stun - dt); b.inv = Math.max(0, b.inv - dt); b.punch = Math.max(0, b.punch - dt); b.hitT = Math.max(0, b.hitT - dt);
    if (b.pull) { const P = b.pull; P.t += dt; const k = Math.min(1, P.t / P.d), e = 1 - (1 - k) * (1 - k); b.x = P.fx + (P.tx - P.fx) * e; b.y = P.fy + (P.ty - P.fy) * e; if (k >= 1) b.pull = null; gouCollide(b); }
  }
  const gouPull = (b, tx, ty, d) => { b.pull = { fx: b.x, fy: b.y, tx, ty, t: 0, d }; };
  function gouHurt(b, m) { // 被打的人（自己 / 房主替电脑）自己扣血、被拉、晕
    if (gouSafe(b) || b.hp <= 0) return false;
    b.hp = Math.max(0, b.hp - m.d); b.lastBy = m.by; b.hitT = 0.22;
    if (m.k === 'h') { const d = Math.max(0.1, Math.hypot(m.x - b.x, m.y - b.y) / GOU.H_BACK); gouPull(b, m.x, m.y, d); b.stun = GOU.H_STUN + d; }
    else gouPull(b, b.x + m.x, b.y + m.y, 0.12);
    return true;
  }
  function gouPop(x, y, txt, c, big) { gou.fx.push({ k: 'txt', x, y, txt, c: c || '#fff', big: big ? 1 : 0, t: 0 }); }
  function gouNow(m) { bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 打中 / 射钩子 / 闪现：不排队，马上送出去
  function gouHitSend(to, by, k, d, x, y) { const m = { t: 'gox', to, by, k, d, x: Math.round(x), y: Math.round(y) }; gouOnHit(m); gouNow(m); }
  function gouOnHit(m) {
    const now = performance.now();
    if (m.to === me.id) {
      if (gouHurt(gou.me, m)) { sfx.hit(); fx.vib(m.k === 'h' ? [60, 40, 90] : 50); gou.shk = m.k === 'h' ? 0.3 : 0.18; gou.red = 0.3; gou.stop = m.k === 'h' ? GOU.STOP_H : GOU.STOP_P; gou.fx.push({ k: 'spark', x: gou.me.x, y: gou.me.y, big: m.k === 'h' ? 1 : 0, t: 0 }); gou.aim = null; gouPop(gou.me.x, gou.me.y - 40, m.k === 'h' ? '💫 被勾到' : '-' + m.d, '#ff6b6b', m.k === 'h'); }
    } else if (gou.bots[m.to]) { if (gouHurt(gou.bots[m.to], m)) gouPop(gou.bots[m.to].x, gou.bots[m.to].y - 40, '-' + m.d, '#ffd43b'); }
    else { const p = gou.pos[m.to]; if (p) { p.hitT = 0.22; p.hp = Math.max(0, (p.hp != null ? p.hp : GOU.HP) - m.d); p.hpHold = now + 450; if (m.k === 'h') { const d = Math.max(0.1, Math.hypot(m.x - p.x, m.y - p.y) / GOU.H_BACK); gouPull(p, m.x, m.y, d); p.s = 1; p.ign = now + d * 1000 + 220; } else { gouPull(p, p.x + m.x, p.y + m.y, 0.12); p.ign = now + 260; } gouPop(p.x, p.y - 40, m.k === 'h' ? '🪝 勾到！' : '-' + m.d, m.by === me.id ? '#ffd43b' : '#fff', m.k === 'h' && m.by === me.id); } }
    if (m.k === 'h') { const h = gou.hooks.find(h => h.by === m.by && h.st === 'out'); if (h) { h.st = 'back'; h.tgt = m.to; } if (m.by === me.id) { sfx.boom(); fx.vib([30, 20, 60]); gou.shk = 0.26; gou.stop = GOU.STOP_H; const t = gouOf(m.to); if (t) gou.fx.push({ k: 'spark', x: t.x, y: t.y, big: 1, t: 0 }); } }
    else if (m.by === me.id) { sfx.hit(); fx.vib(35); }
  }
  // ── 三个技能（自己手机马上算）──
  function gouPunch(b, id, G) {
    b.pcd = GOU.P_CD; b.punch = 0.18;
    const foes = G.ids.filter(o => o !== id && G.lives[o] > 0).map(o => [o, gouOf(o)]).filter(([, t]) => t && !t.out);
    const near = foes.map(([o, t]) => [o, t, Math.hypot(t.x - b.x, t.y - b.y)]).filter(x => x[2] < GOU.P_RANGE + GOU.R + 34).sort((x, y) => x[2] - y[2])[0];
    if (near) { b.face = Math.atan2(near[1].y - b.y, near[1].x - b.x); const step = Math.min(GOU.P_LUNGE, Math.max(0, near[2] - GOU.R * 2)); b.x += Math.cos(b.face) * step; b.y += Math.sin(b.face) * step; gouCollide(b); } // 自动对准最近的人（不要太难），往他冲一小步
    let n = 0;
    for (const [o, t] of foes) { if (gouSafe(t)) continue; const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy); if (d > GOU.P_RANGE + GOU.R) continue; const da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - b.face), Math.cos(Math.atan2(dy, dx) - b.face))); if (d > GOU.R * 1.5 && da > GOU.P_ARC / 2) continue; const k = GOU.P_KB / (d || 1), combo = t.stun > 0 || t.s; gouHitSend(o, id, 'p', GOU.P_DMG + (combo ? GOU.P_COMBO : 0), dx * k, dy * k); gou.fx.push({ k: 'spark', x: t.x, y: t.y, big: combo ? 1 : 0, t: 0 }); if (combo) gouPop(t.x, t.y - 62, '🔥 连招', '#ff922b', 1); n++; }
    gou.fx.push({ k: 'swing', x: b.x, y: b.y, a: b.face, t: 0 });
    if (id === me.id) { if (!n) sfx.whoosh(); else { gou.stop = GOU.STOP_P; gou.shk = Math.max(gou.shk, 0.16); } }
    return n;
  }
  function gouBlink(b, id, a) {
    const fx0 = b.x, fy0 = b.y; b.fcd = GOU.F_CD; b.x += Math.cos(a) * GOU.F_DIST; b.y += Math.sin(a) * GOU.F_DIST; b.face = a; gouCollide(b); b.pull = null;
    gou.fx.push({ k: 'blink', x: fx0, y: fy0, x2: b.x, y2: b.y, t: 0 });
    gouNow({ t: 'gob', id, x: Math.round(b.x), y: Math.round(b.y), fx: Math.round(fx0), fy: Math.round(fy0) });
    if (id === me.id) { sfx.whoosh(); fx.vib(20); }
  }
  function gouShoot(b, id, a) {
    b.hcd = GOU.H_CD; b.face = a;
    gou.hooks.push({ by: id, ox: b.x, oy: b.y, x: b.x, y: b.y, a, d: 0, st: 'out', mine: true, tgt: null });
    gouNow({ t: 'gof', id, x: Math.round(b.x), y: Math.round(b.y), a: +a.toFixed(3) });
  }
  // 给按钮 / 键盘 / 测试叫的
  function gouAimStart(src, pid) { if (!gouLive() || gou.aim) return false; const m = gou.me; if (!gouCan(m) || m.hcd > 0) { if (m.hcd > 0) sfx.err(); return false; } gou.aim = { a: m.face, drag: 0, src: src || 'test', pid }; sfx.tap(); return true; }
  function gouAimDrag(a) { if (gou && gou.aim) { gou.aim.a = a; gou.aim.drag = 1; } }
  function gouFire() { if (!gou || !gou.aim) return false; const a = gou.aim.a; gou.aim = null; if (!gouLive() || !gouCan(gou.me) || gou.me.hcd > 0) return false; gouShoot(gou.me, me.id, a); sfx.whoosh(); fx.vib(25); return true; }
  const gouMsg = (id, b, aim) => ({ t: 'gom', id, x: Math.round(b.x), y: Math.round(b.y), f: +(+b.face || 0).toFixed(2), h: Math.round(b.hp), s: b.stun > 0 ? 1 : 0, i: b.inv > 0 ? 1 : 0, p: b.punch > 0 ? 1 : 0, ...(aim ? { a: +aim.a.toFixed(2) } : {}) });
  function gouNet(p, m) { // 别人的位置：记下「要去哪里」和速度，画的时候顺顺地追过去
    const now = performance.now(), dtn = Math.min(0.4, Math.max(0.02, (now - (p.nt || now - 60)) / 1000));
    if (p.tx != null && Math.hypot(m.x - p.tx, m.y - p.ty) < 400) { p.nvx = (m.x - p.tx) / dtn; p.nvy = (m.y - p.ty) / dtn; } else { p.nvx = p.nvy = 0; if (!p.pull) { p.x = m.x; p.y = m.y; } }
    p.tx = m.x; p.ty = m.y; p.nt = now;
  }
  function gouSmooth(dt, now) {
    for (const [id, p] of Object.entries(gou.pos)) {
      if (id === me.id || gou.bots[id]) continue;
      p.hitT = Math.max(0, (p.hitT || 0) - dt); p.punch = Math.max(0, (p.punch || 0) - dt);
      if (p.pull) { const P = p.pull; P.t += dt; const k = Math.min(1, P.t / P.d), e = 1 - (1 - k) * (1 - k); p.x = P.fx + (P.tx - P.fx) * e; p.y = P.fy + (P.ty - P.fy) * e; if (k >= 1) p.pull = null; continue; }
      if (p.tx == null || now < (p.ign || 0)) continue;
      const age = Math.min(0.1, (now - p.nt) / 1000), gx = p.tx + (p.nvx || 0) * age, gy = p.ty + (p.nvy || 0) * age, k = Math.min(1, dt * 20); p.x += (gx - p.x) * k; p.y += (gy - p.y) * k;
    }
  }
  function gouDie(b, id, G) {
    const by = b.lastBy, last = (G.lives[id] || 0) <= 1, ox = b.x, oy = b.y;
    gou.fx.push({ k: 'ko', x: ox, y: oy, t: 0 }); gouPop(ox, oy - 50, '💥 KO', '#ff6b6b', 1);
    if (id === me.id) { sfx.die(); fx.vib(300); gou.aim = null; gou.shk = 0.4; } else sfx.boom();
    if (last) { b.out = 1; b.hp = 0; b.pull = null; }
    else { const others = G.ids.filter(o => o !== id && G.lives[o] > 0).map(gouOf).filter(Boolean); const sp = GOU_SPAWN.slice().sort((p, q) => Math.min(...others.map(o => Math.hypot(o.x - q[0], o.y - q[1])), 9e9) - Math.min(...others.map(o => Math.hypot(o.x - p[0], o.y - p[1])), 9e9))[0]; const keep = { think: b.think, tgt: null, wob: 0, sent: b.sent }; Object.assign(b, gouBody(sp), isBot(id) ? keep : {}); }
    gouNow({ t: 'gob', id, x: Math.round(b.x), y: Math.round(b.y), fx: Math.round(ox), fy: Math.round(oy), ko: 1, out: last ? 1 : 0 });
    save(st => { const g = st.g; if (!g || g.ph !== 'play' || !(g.lives[id] > 0)) return false; g.lives[id]--; if (by && by !== id && g.ids.includes(by)) g.ko[by] = (g.ko[by] || 0) + 1; gouEnd(st); });
  }
  function gouEnd(st, force) {
    const g = st.g; if (g.ph !== 'play') return false; const live = g.ids.filter(id => g.lives[id] > 0); if (!force && live.length > 1) return;
    g.ph = 'over'; const rk = g.ids.slice().sort((a, b) => (g.lives[b] || 0) - (g.lives[a] || 0) || (g.ko[b] || 0) - (g.ko[a] || 0)); g.rank = rk; g.win = rk[0] || null; award(st, rk);
  }
  function gouHooks(G, dt) {
    for (const h of gou.hooks) {
      const o = gouOf(h.by); if (!o || o.out) { h.dead = 1; continue; }
      if (h.st === 'out') {
        h.d += GOU.H_SPD * dt; h.x = h.ox + Math.cos(h.a) * h.d; h.y = h.oy + Math.sin(h.a) * h.d;
        if (h.d >= GOU.H_RANGE || gouWall(h.x, h.y)) { h.st = 'back'; continue; }
        if (h.mine) for (const id of G.ids) { // 出手的人（电脑是房主）判定勾到谁
          if (id === h.by || !(G.lives[id] > 0)) continue; const t = gouOf(id); if (gouSafe(t)) continue;
          if (Math.hypot(t.x - h.x, t.y - h.y) < GOU.R + GOU.H_HIT) { const a = Math.atan2(t.y - o.y, t.x - o.x), dd = GOU.R * 2 + 10; gouHitSend(id, h.by, 'h', GOU.H_DMG, o.x + Math.cos(a) * dd, o.y + Math.sin(a) * dd); break; }
        }
      } else {
        const t = h.tgt && gouOf(h.tgt);
        if (t && t.pull) { h.x = t.x; h.y = t.y; if (Math.hypot(o.x - h.x, o.y - h.y) < GOU.R * 3) h.dead = 1; continue; }
        const dx = o.x - h.x, dy = o.y - h.y, d = Math.hypot(dx, dy), st = GOU.H_BACK * dt; if (d <= st + GOU.R) h.dead = 1; else { h.x += dx / d * st; h.y += dy / d * st; }
      }
    }
    gou.hooks = gou.hooks.filter(h => !h.dead);
  }
  function gouBots(G, dt, now) {
    for (const [id, b] of Object.entries(gou.bots)) {
      if (!(G.lives[id] > 0) || b.out) continue;
      gouTick(b, dt); const can = gouCan(b);
      b.think -= dt;
      if (b.think <= 0) { b.think = 0.25 + Math.random() * 0.3; const live = G.ids.filter(o => o !== id && G.lives[o] > 0).map(o => [o, gouOf(o)]).filter(([, p]) => p && !p.out).sort((x, y) => Math.hypot(x[1].x - b.x, x[1].y - b.y) - Math.hypot(y[1].x - b.x, y[1].y - b.y)); b.tgt = live[0] ? live[0][0] : null; b.wob = (Math.random() - 0.5) * 1.4; }
      const t = b.tgt && gouOf(b.tgt);
      if (can && t && !t.out) {
        const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
        if (d > 64) { const mv = a + b.wob * 0.5; b.x += Math.cos(mv) * GOU.SPD * GOU.BOT_SPD * dt; b.y += Math.sin(mv) * GOU.SPD * GOU.BOT_SPD * dt; b.face = mv; b.walk += dt; }
        if (d < GOU.P_RANGE + GOU.R && b.pcd <= 0 && Math.random() < 0.1) gouPunch(b, id, G);
        else if (d > 150 && d < GOU.H_RANGE * 0.85 && b.hcd <= 0 && Math.random() < 0.012) gouShoot(b, id, a + (Math.random() - 0.5) * 0.4);
        if (b.hp < 35 && d < 120 && b.fcd <= 0 && Math.random() < 0.03) gouBlink(b, id, a + Math.PI + (Math.random() - 0.5));
      }
      gouCollide(b);
      if (b.hp <= 0) gouDie(b, id, G);
      if (now - (b.sent || 0) > GOU.SEND) { b.sent = now; bcast(gouMsg(id, b, null)); }
    }
  }
  function gouFrame() {
    const G = gouG(); if (!G || !gou) return;
    const now = performance.now(), dt = Math.min(0.033, (now - gou.last) / 1000); gou.last = now;
    if (gou.stop > 0) { gou.stop -= dt; gouDraw(G, gouEl(G), 0); return; } // 打中那一下停 0.06–0.09 秒
    const el = gouEl(G), run = el >= 0 && el < GOU.TIME && G.ph === 'play', m = gou.me, alive = G.ids.includes(me.id) && G.lives[me.id] > 0 && !m.out;
    gouSmooth(dt, now); gou.shk = Math.max(0, gou.shk - dt); gou.red = Math.max(0, gou.red - dt);
    if (alive) {
      gouTick(m, dt);
      let dx = 0, dy = 0, mag = 0;
      if (run) {
        const kd = gou.keys; dx = (kd.d || kd.arrowright ? 1 : 0) - (kd.a || kd.arrowleft ? 1 : 0); dy = (kd.s || kd.arrowdown ? 1 : 0) - (kd.w || kd.arrowup ? 1 : 0);
        if (gou.joy) { dx = gou.joy.x; dy = gou.joy.y; }
        mag = Math.hypot(dx, dy); if (mag > 1) { dx /= mag; dy /= mag; mag = 1; }
        const can = gouCan(m);
        if (can && mag > 0.15) { const sp = GOU.SPD * (gou.aim ? GOU.AIM_SPD : 1) * Math.min(1, mag * 1.25); m.x += dx / Math.max(mag, 1e-6) * sp * dt; m.y += dy / Math.max(mag, 1e-6) * sp * dt; m.face = Math.atan2(dy, dx); m.walk += dt; }
        gouCollide(m);
        if (gou.aim) { if (!can) gou.aim = null; else if (!gou.aim.drag) gou.aim.a += GOU.H_SPIN * dt; }
        if (gou.hitQ) { gou.hitQ = 0; if (can && m.pcd <= 0) gouPunch(m, me.id, G); }
        if (gou.flashQ) { gou.flashQ = 0; if (can && m.fcd <= 0) gouBlink(m, me.id, mag > 0.15 ? Math.atan2(dy, dx) : m.face); else if (m.fcd > 0) sfx.err(); }
        if (m.hp <= 0) gouDie(m, me.id, G);
      } else { gou.aim = null; gou.hitQ = gou.flashQ = 0; }
      if (now - gou.sent > GOU.SEND) { gou.sent = now; bcast(gouMsg(me.id, m, gou.aim)); }
    }
    gouHooks(G, dt);
    if (role === 'host') { if (run) gouBots(G, dt, now); if (G.ph === 'play' && el >= GOU.TIME && !gou.ended) { gou.ended = 1; save(st => { if (!st.g || st.g.ph !== 'play') return false; gouEnd(st, 1); }); } }
    gouDraw(G, el, dt);
    if (now - gou.hud > 60) { gou.hud = now; const set = (sel, v) => { const e = $(sel); if (e) e.style.setProperty('--cd', v.toFixed(3)); }; set('#gouP', m.pcd / GOU.P_CD); set('#gouF', m.fcd / GOU.F_CD); set('#gouH', m.hcd / GOU.H_CD); for (const [sel, v] of [['#gouP', m.pcd], ['#gouF', m.fcd], ['#gouH', m.hcd]]) { const e = $(sel + ' .cdn'); if (e) e.textContent = v > 0.05 ? (v < 1 ? v.toFixed(1) : Math.ceil(v)) : ''; } const hb = $('#gouH'); if (hb) hb.classList.toggle('on', !!gou.aim); }
  }
  function gouDraw(G, el, dt) {
    const cv = gou.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const R = GOU.R, m = gou.me, iAmIn = G.ids.includes(me.id) && G.lives[me.id] > 0 && !m.out;
    // 镜头：跟着自己（出局了就看全部还活着的人）；手机直的时候人放在画面上面一点，下面留给按钮
    const sc = clamp(Math.min(W, H) / 640, 0.4, 1.3), vw = W / sc, vh = H / sc;
    let fx0 = GOU.W / 2, fy0 = GOU.H / 2;
    if (iAmIn) { fx0 = m.x; fy0 = m.y + (H > W ? 90 : 40); } else { const ps = G.ids.filter(id => G.lives[id] > 0).map(gouOf).filter(p => p && !p.out); if (ps.length) { fx0 = ps.reduce((s, p) => s + p.x, 0) / ps.length; fy0 = ps.reduce((s, p) => s + p.y, 0) / ps.length; } }
    const lim = (c, v, w) => (v >= w + 120 ? w / 2 : clamp(c, v / 2 - 60, w - v / 2 + 60));
    const tx = lim(fx0, vw, GOU.W), ty = lim(fy0, vh, GOU.H);
    if (!gou.cam) gou.cam = { x: tx, y: ty }; gou.cam.x += (tx - gou.cam.x) * Math.min(1, dt * 10); gou.cam.y += (ty - gou.cam.y) * Math.min(1, dt * 10);
    const sh = gou.shk > 0 ? gou.shk * 40 : 0, shx = (Math.random() - 0.5) * sh, shy = (Math.random() - 0.5) * sh;
    const X = x => W / 2 + (x - gou.cam.x) * sc + shx, Y = y => H / 2 + (y - gou.cam.y) * sc + shy;
    ctx.fillStyle = '#0d1b14'; ctx.fillRect(0, 0, W, H);
    // 场地：草地格子 + 木头边
    ctx.fillStyle = '#2f7a43'; ctx.fillRect(X(0), Y(0), GOU.W * sc, GOU.H * sc);
    ctx.fillStyle = '#358a4b'; for (let gx = 0; gx < GOU.W; gx += 100) for (let gy = 0; gy < GOU.H; gy += 100) if (((gx + gy) / 100) % 2 === 0) ctx.fillRect(X(gx), Y(gy), 100 * sc + 0.5, 100 * sc + 0.5);
    ctx.strokeStyle = '#a0723f'; ctx.lineWidth = 10 * sc; ctx.strokeRect(X(0) - 5 * sc, Y(0) - 5 * sc, (GOU.W + 10) * sc, (GOU.H + 10) * sc);
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3 * sc; ctx.beginPath(); ctx.arc(X(GOU.W / 2), Y(GOU.H / 2), 200 * sc, 0, 7); ctx.stroke();
    for (const [rx, ry, rr] of GOU_ROCK) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(X(rx + 6), Y(ry + 10), rr * sc, rr * sc * 0.9, 0, 0, 7); ctx.fill(); const gr = ctx.createRadialGradient(X(rx - rr * 0.35), Y(ry - rr * 0.4), 4, X(rx), Y(ry), rr * sc); gr.addColorStop(0, '#b7c0c9'); gr.addColorStop(1, '#5b6570'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X(rx), Y(ry), rr * sc, 0, 7); ctx.fill(); }
    // 自己在瞄：钩子会射到哪里
    if (gou.aim && iAmIn) { const a = gou.aim.a, L = GOU.H_RANGE; ctx.save(); ctx.setLineDash([10 * sc, 8 * sc]); ctx.strokeStyle = 'rgba(255,212,59,.85)'; ctx.lineWidth = 4 * sc; ctx.beginPath(); ctx.moveTo(X(m.x), Y(m.y)); ctx.lineTo(X(m.x + Math.cos(a) * L), Y(m.y + Math.sin(a) * L)); ctx.stroke(); ctx.restore(); const ex = X(m.x + Math.cos(a) * L), ey = Y(m.y + Math.sin(a) * L); ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 14 * sc, ey + Math.sin(a) * 14 * sc); ctx.lineTo(ex + Math.cos(a + 2.5) * 14 * sc, ey + Math.sin(a + 2.5) * 14 * sc); ctx.lineTo(ex + Math.cos(a - 2.5) * 14 * sc, ey + Math.sin(a - 2.5) * 14 * sc); ctx.fill(); ctx.strokeStyle = 'rgba(255,212,59,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), (R + 22) * sc, 0, 7); ctx.stroke(); }
    // 别人在瞄（淡淡的线，看得到要小心）
    for (const id of G.ids) { if (id === me.id) continue; const p = gouOf(id); if (!p || p.out || p.a == null || !(G.lives[id] > 0)) continue; ctx.strokeStyle = 'rgba(255,107,107,.35)'; ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.moveTo(X(p.x), Y(p.y)); ctx.lineTo(X(p.x + Math.cos(p.a) * GOU.H_RANGE), Y(p.y + Math.sin(p.a) * GOU.H_RANGE)); ctx.stroke(); }
    // 钩子
    for (const h of gou.hooks) { const o = gouOf(h.by); if (!o) continue; ctx.strokeStyle = '#d6dde3'; ctx.lineWidth = 4 * sc; ctx.setLineDash([7 * sc, 5 * sc]); ctx.beginPath(); ctx.moveTo(X(o.x), Y(o.y)); ctx.lineTo(X(h.x), Y(h.y)); ctx.stroke(); ctx.setLineDash([]); const a = h.a; ctx.save(); ctx.translate(X(h.x), Y(h.y)); ctx.rotate(a); ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 5 * sc; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 12 * sc, -1.9, 1.9); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8 * sc, 0); ctx.lineTo(12 * sc, 0); ctx.stroke(); ctx.restore(); }
    // 人
    const t = performance.now();
    for (const id of G.ids) {
      if (!(G.lives[id] > 0)) continue; const p = gouOf(id); if (!p || p.out) continue;
      const x = X(p.x), y = Y(p.y), r = R * sc, f = +p.face || 0, mine = id === me.id, inv = p.inv > 0 || p.i, stun = p.stun > 0 || (!mine && !gou.bots[id] && p.s), punch = p.punch > 0 || p.p;
      ctx.globalAlpha = inv ? 0.55 + 0.35 * Math.sin(t / 60) : 1;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 3 * sc, y + r * 0.8, r, r * 0.45, 0, 0, 7); ctx.fill();
      if (punch) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, (GOU.P_RANGE + R) * sc, f - GOU.P_ARC / 2, f + GOU.P_ARC / 2); ctx.closePath(); ctx.fill(); }
      const bob = Math.sin((p.walk || 0) * 14) * 2 * sc;
      ctx.fillStyle = p.hitT > 0 ? '#fff' : pcolor(id); ctx.beginPath(); ctx.arc(x, y + bob, r, 0, 7); ctx.fill();
      ctx.lineWidth = mine ? 4 : 2; ctx.strokeStyle = mine ? '#fff' : 'rgba(0,0,0,.45)'; ctx.stroke();
      // 手（前面那只会伸出去打）
      const ha = punch ? r * 1.9 : r * 0.95; ctx.fillStyle = '#ffe3c2'; ctx.beginPath(); ctx.arc(x + Math.cos(f + 0.7) * r * 0.95, y + bob + Math.sin(f + 0.7) * r * 0.95, r * 0.3, 0, 7); ctx.arc(x + Math.cos(f - 0.35) * ha, y + bob + Math.sin(f - 0.35) * ha, r * 0.32, 0, 7); ctx.fill();
      // 眼睛
      ctx.fillStyle = '#fff'; for (const s of [-0.45, 0.45]) { ctx.beginPath(); ctx.arc(x + Math.cos(f + s) * r * 0.55, y + bob + Math.sin(f + s) * r * 0.55, r * 0.22, 0, 7); ctx.fill(); } ctx.fillStyle = '#111'; for (const s of [-0.45, 0.45]) { ctx.beginPath(); ctx.arc(x + Math.cos(f + s) * r * 0.62, y + bob + Math.sin(f + s) * r * 0.62, r * 0.1, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (stun) { ctx.font = `${Math.round(18 * sc + 6)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (let i = 0; i < 3; i++) { const aa = t / 220 + i * 2.1; ctx.fillText('💫', x + Math.cos(aa) * r * 0.9, y - r * 1.2 + Math.sin(aa) * r * 0.35); } }
      // 名字 + 血条
      const hp = Math.max(0, p.hp != null ? p.hp : GOU.HP), bw = 54 * sc + 10, by2 = y - r - 16 * sc - 6;
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - bw / 2 - 1, by2 - 1, bw + 2, 8); ctx.fillStyle = hp > 50 ? '#51cf66' : hp > 25 ? '#ffd43b' : '#ff6b6b'; ctx.fillRect(x - bw / 2, by2, bw * hp / GOU.HP, 6);
      ctx.font = `800 ${Math.max(10, Math.round(12 * sc + 3))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const nm = mine ? '我' : pname(id).slice(0, 5); ctx.strokeText(nm, x, by2 - 2); ctx.fillStyle = mine ? '#ffd43b' : '#fff'; ctx.fillText(nm, x, by2 - 2);
    }
    // 特效
    for (const e of gou.fx) {
      e.t += dt;
      if (e.k === 'txt') { ctx.globalAlpha = Math.max(0, 1 - e.t / 0.9); ctx.font = `900 ${e.big ? 26 : 18}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(e.txt, X(e.x), Y(e.y) - e.t * 50); ctx.fillStyle = e.c; ctx.fillText(e.txt, X(e.x), Y(e.y) - e.t * 50); }
      else if (e.k === 'swing') { ctx.globalAlpha = Math.max(0, 1 - e.t / 0.2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * sc; ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), (GOU.P_RANGE + R - 8) * sc, e.a - GOU.P_ARC / 2, e.a + GOU.P_ARC / 2); ctx.stroke(); }
      else if (e.k === 'blink') { const k = Math.max(0, 1 - e.t / 0.4); ctx.globalAlpha = k * 0.7; ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 10 * sc * k + 1; ctx.beginPath(); ctx.moveTo(X(e.x), Y(e.y)); ctx.lineTo(X(e.x2), Y(e.y2)); ctx.stroke(); ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), R * sc * (1 + e.t * 2), 0, 7); ctx.stroke(); }
      else if (e.k === 'spark') { const k = Math.max(0, 1 - e.t / 0.25), rr = (e.big ? 34 : 22) * sc * (0.6 + e.t * 4); ctx.globalAlpha = k; ctx.fillStyle = e.big ? '#ffd43b' : '#fff'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r2 = i % 2 ? rr * 0.4 : rr; ctx.lineTo(X(e.x) + Math.cos(a) * r2, Y(e.y) + Math.sin(a) * r2); } ctx.fill(); }
      else if (e.k === 'ko') { ctx.globalAlpha = Math.max(0, 1 - e.t / 0.6); ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), (20 + e.t * 200) * sc, 0, 7); ctx.stroke(); }
    }
    ctx.globalAlpha = 1; gou.fx = gou.fx.filter(e => e.t < (e.k === 'txt' ? 0.9 : e.k === 'ko' ? 0.6 : e.k === 'spark' ? 0.25 : 0.4));
    if (gou.red > 0) { ctx.fillStyle = `rgba(255,40,40,${Math.min(0.3, gou.red)})`; ctx.fillRect(0, 0, W, H); }
    // 上面：时间 + 每个人的命
    ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.font = '800 12px sans-serif';
    G.ids.forEach((id, i) => { const x = 8 + (i % 3) * ((W - 70) / 3), y = 8 + Math.floor(i / 3) * 17; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.6)'; const s = `${id === me.id ? '我' : pname(id).slice(0, 4)} ${G.lives[id] > 0 ? '❤️'.repeat(G.lives[id]) : '💀'}${(G.ko || {})[id] ? ' 👊' + G.ko[id] : ''}`; ctx.strokeText(s, x, y); ctx.fillStyle = pcolor(id); ctx.fillText(s, x, y); });
    const left = Math.max(0, Math.ceil(GOU.TIME - Math.max(0, el))); ctx.textAlign = 'right'; ctx.font = '900 18px sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; const ts = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; ctx.strokeText(ts, W - 10, 8); ctx.fillStyle = left <= 15 ? '#ff6b6b' : '#fff'; ctx.fillText(ts, W - 10, 8);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (el < 0) { ctx.font = '900 84px sans-serif'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeText(Math.ceil(-el), W / 2, H * 0.36); ctx.fillStyle = '#ffd43b'; ctx.fillText(Math.ceil(-el), W / 2, H * 0.36); ctx.font = '800 14px sans-serif'; const tips = ['左边摇杆走路', '🪝 按住钩子会转圈，放手射出去', '勾中 = 拉过来晕 + 大伤害，再 👊 连招'], ty0 = H * 0.36 + 64; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(W / 2 - 150, ty0 - 16, 300, tips.length * 22 + 10, 12); ctx.fill(); ctx.fillStyle = '#fff'; tips.forEach((s, i) => ctx.fillText(s, W / 2, ty0 + i * 22)); }
    if (G.ids.includes(me.id) && !iAmIn && G.ph === 'play') { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, H * 0.22, W, 44); ctx.fillStyle = '#fff'; ctx.font = '900 18px sans-serif'; ctx.fillText('💀 你出局了，在旁边看', W / 2, H * 0.22 + 22); }
    else if (iAmIn && m.stun > 0 && el >= 0) { ctx.fillStyle = '#ffd43b'; ctx.font = '900 16px sans-serif'; ctx.fillText('💫 晕了！', W / 2, H * 0.16); }
  }
  GAMES.hook = {
    icon: '🪝', name: '勾勾乐', sub: '走位、勾人过来晕、连招打到他倒', tags: ['动作', '派对'], color: '#7b3fe4', min: 1, max: 8, chips: false, full: true, fresh: 3,
    how: '大家在同一个草地上走位互打。左边摇杆走路（电脑 WASD）。右边三个键：🪝 勾是主要的伤害；👊 打 = 近身打一下（2.5 秒一次，会自己对准最近的人），打被勾晕的人是连招、伤害多很多；⚡ 闪现 = 往摇杆的方向瞬移一段（6 秒一次）；🪝 勾 = 按住的时候钩子方向会自己转圈（手指拖着也可以自己转），放手才射出去，勾到人就扣一大截血、把他拉到你面前晕 1 秒多，赶快 👊 连招。石头会挡人也挡钩子。每人 3 条命，血打光掉一条命、在别处复活。最后剩下的人赢；2 分钟到了比命、再比打倒几个。电脑键盘：J 打、K / 空白键 按住勾、L / Shift 闪现。',
    start(st, ids) { ids = ids.slice(); let k = 0; while (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); } return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', lives: Object.fromEntries(ids.map(id => [id, GOU.LIVES])), ko: {}, rank: [], t0: Date.now() }; },
    view: st => st.g, stop: gouStop,
    onMsg(m) {
      if (!gou) return; const now = performance.now();
      if (m.t === 'gom' && m.id !== me.id && !gou.bots[m.id]) { const p = gou.pos[m.id] || (gou.pos[m.id] = gouBody([m.x, m.y])); gouNet(p, m); p.face = m.f; if (!(now < (p.hpHold || 0) && m.h > (p.hp || 0))) p.hp = m.h; p.s = m.s; p.i = m.i; p.inv = 0; p.p = m.p; p.a = m.a; p.out = 0; }
      if (m.t === 'gof' && m.id !== me.id && !gou.bots[m.id]) { gou.hooks = gou.hooks.filter(h => h.by !== m.id); gou.hooks.push({ by: m.id, ox: m.x, oy: m.y, x: m.x, y: m.y, a: m.a, d: 0, st: 'out', mine: false, tgt: null }); const p = gou.pos[m.id]; if (p) p.a = null; sfx.whoosh(); }
      if (m.t === 'gox') gouOnHit(m);
      if (m.t === 'gob' && m.id !== me.id && !gou.bots[m.id]) { const p = gou.pos[m.id] || (gou.pos[m.id] = gouBody([m.x, m.y])); if (m.ko) { gou.fx.push({ k: 'ko', x: m.fx, y: m.fy, t: 0 }); gouPop(m.fx, m.fy - 50, '💥 KO', '#ff6b6b', 1); sfx.boom(); p.hp = GOU.HP; p.hpHold = 0; } else gou.fx.push({ k: 'blink', x: m.fx, y: m.fy, x2: m.x, y2: m.y, t: 0 }); p.x = p.tx = m.x; p.y = p.ty = m.y; p.nvx = p.nvy = 0; p.pull = null; p.ign = 0; p.out = m.out ? 1 : 0; }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over';
      const end = done ? `<div class="endcard"><h3>🪝 ${g.win ? esc(pname(g.win)) + ' 赢了' : '平手'}</h3>${(g.rank || []).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${(g.lives[id] || 0) > 0 ? '❤️'.repeat(g.lives[id]) : '💀'} 打倒 ${g.ko[id] || 0}</b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="gouAgain">再打一局</button><button class="btn" id="gouLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="gouCv">${end}</div>${inG && !done ? '<div class="gou-pad"><div class="gou-joy" id="gouJoy"><b id="gouKnob"></b><small>摇杆走路</small></div><div class="gou-btns"><button class="gou-b f" id="gouF"><span>⚡</span><small>闪现</small><i class="cdn"></i></button><button class="gou-b p" id="gouP"><span>👊</span><small>打</small><i class="cdn"></i></button><button class="gou-b h" id="gouH"><span>🪝</span><small>按住转 放手勾</small><i class="cdn"></i></button></div></div>' : ''}`,
        bind() {
          const s = gouSetup(V), cv = $('#gouCv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild); on('gouAgain', lobby.start); on('gouLobby', lobby.toLobby);
          const joy = $('#gouJoy');
          if (joy) { const mv = e => { const b = joy.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, 42 / (d || 1)), kn = $('#gouKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.joy = d > 6 ? { x: dx / d * Math.min(1, d / 42), y: dy / d * Math.min(1, d / 42) } : null; };
            joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} s.joyPid = e.pointerId; joy.classList.add('on'); mv(e); }; joy.onpointermove = e => { if (s.joyPid === e.pointerId) mv(e); }; }
          const hb = $('#gouH');
          if (hb) { hb.onpointerdown = e => { e.preventDefault(); try { hb.setPointerCapture(e.pointerId); } catch {} s.h0 = { x: e.clientX, y: e.clientY }; gouAimStart('ptr', e.pointerId); };
            hb.onpointermove = e => { if (!s.aim || s.aim.pid !== e.pointerId || !s.h0) return; const dx = e.clientX - s.h0.x, dy = e.clientY - s.h0.y; if (Math.hypot(dx, dy) > 14) gouAimDrag(Math.atan2(dy, dx)); }; }
          const tap = (id, f) => { const b = $(id); if (b) b.onpointerdown = e => { e.preventDefault(); f(); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); }; };
          tap('#gouP', () => (s.hitQ = 1)); tap('#gouF', () => (s.flashQ = 1));
          if (done && fx.once('gouDone:' + g.seed)) g.win === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };
