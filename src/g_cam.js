  // ═════════ 📸 镜头大逃杀（2026-12 加）═════════
  // 大家开前置镜头，自己的脸变成地图上会走的圆头，头上顶一个两位数号码（自己看不到自己的）。
  // 走近才看得清别人的号码，按他的号码 = 杀掉他；按错要等 2.5 秒。杀了人号码会换。草丛可以躲，圈越来越小，最后活着的赢。
  // 位置：每个人自己算自己的，广播出去（fm）；电脑由房主算。脸：每隔一下拍一张 64×64 小图广播（fc），手机直连时很快，走服务器时一秒一张。
  // 杀人：房主判（fk），结果存在 st.g。
  // 2026-12-15 加：墙（挡路、挡视线，躲在墙后别人看不到你）+ 3D 画面（three.js 从 unpkg 载入，载不到就用 2D）。
  const CM = { R0: 680, R1: 250, SHRINK_AT: 30, SHRINK: 3.2, SEE: 300, BUSH_SEE: 120, HEAD: 40, SPD: 210, CD: 2500, VIEW: 330, BODY: 22, WALL_H: 72 };
  let cm = null;
  const cmRng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cmZone = el => Math.max(CM.R1, CM.R0 - Math.max(0, el - CM.SHRINK_AT) * CM.SHRINK);
  const cmInBush = p => !!cm && cm.bushes.some(b => Math.hypot(p.x - b.x, p.y - b.y) < b.r - 6);
  const cmAlive = (G, id) => G.ids.includes(id) && !(G.dead || {})[id];
  function cmNewNum(g) { const used = new Set(Object.values(g.num || {})); let n; do { n = 10 + Math.floor(Math.random() * 90); } while (used.has(n)); return n; }
  function cmSegRect(x0, y0, x1, y1, w) { // 线段有没有穿过墙（Liang–Barsky）
    const dx = x1 - x0, dy = y1 - y0; let t0 = 0, t1 = 1;
    for (const [p, q] of [[-dx, x0 - (w.x - w.hw)], [dx, w.x + w.hw - x0], [-dy, y0 - (w.y - w.hh)], [dy, w.y + w.hh - y0]]) {
      if (p === 0) { if (q < 0) return false; } else { const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
    }
    return true;
  }
  const cmLos = (a, b) => !cm.walls.some(w => cmSegRect(a.x, a.y, b.x, b.y, w)); // 两个人之间没有墙
  function cmWallHit(p) { // 走进墙里就推出来
    for (const w of cm.walls) {
      const cx = Math.max(w.x - w.hw, Math.min(w.x + w.hw, p.x)), cy = Math.max(w.y - w.hh, Math.min(w.y + w.hh, p.y)), dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
      if (d >= CM.BODY) continue;
      if (d > 0.01) { p.x = cx + (dx / d) * CM.BODY; p.y = cy + (dy / d) * CM.BODY; }
      else if (w.hw - Math.abs(p.x - w.x) < w.hh - Math.abs(p.y - w.y)) p.x = w.x + (p.x >= w.x ? 1 : -1) * (w.hw + CM.BODY);
      else p.y = w.y + (p.y >= w.y ? 1 : -1) * (w.hh + CM.BODY);
    }
  }
  function cmClamp(p, R) { const d = Math.hypot(p.x, p.y), m = R - CM.HEAD; if (d > m && d > 0) { p.x *= m / d; p.y *= m / d; } }
  function cmSee(from, id) { // 0 看不到，1 看得到人（号码模糊），2 看得清号码
    const a = cm.pos[from], b = cm.pos[id]; if (!a || !b) return 0;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (!cmLos(a, b)) return 0; // 墙后面看不到
    if (cmInBush(b) && d > CM.BUSH_SEE) return 0;
    return d <= CM.SEE ? 2 : 1;
  }
  function cmStop() { if (!cm) return; cancelAnimationFrame(cm.raf); if (cm.r3) { try { cm.r3.renderer.dispose(); } catch {} } window.removeEventListener('keydown', cm.kd); window.removeEventListener('keyup', cm.ku); cmCamOff(); cm = null; }
  function cmSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (cm && cm.key === key) return cm; cmStop();
    const rnd = cmRng(g.seed), bushes = [], walls = [], off = rnd() * Math.PI * 2;
    const spawns = g.ids.map((id, i) => { const a = off + (i / g.ids.length) * Math.PI * 2; return { x: Math.cos(a) * 430, y: Math.sin(a) * 430 }; });
    const gap = (w, p) => Math.hypot(Math.max(0, Math.abs(p.x - w.x) - w.hw), Math.max(0, Math.abs(p.y - w.y) - w.hh)); // 点到墙的距离
    for (let i = 0; i < 600 && walls.length < 16; i++) {
      const a = rnd() * Math.PI * 2, rr = 40 + rnd() * 520, k = rnd(), L = 70 + rnd() * 80, B = 26 + rnd() * 18;
      const w = k < 0.35 ? { hw: L, hh: 12 } : k < 0.7 ? { hw: 12, hh: L } : { hw: B, hh: B, box: 1 };
      w.x = Math.cos(a) * rr; w.y = Math.sin(a) * rr;
      if (Math.hypot(w.x, w.y) + Math.max(w.hw, w.hh) > 610) continue;
      if (!spawns.every(p => gap(w, p) > 90)) continue;
      if (!walls.every(o => Math.abs(o.x - w.x) > o.hw + w.hw + 70 || Math.abs(o.y - w.y) > o.hh + w.hh + 70)) continue;
      walls.push(w);
    }
    for (let i = 0; i < 300 && bushes.length < 8; i++) {
      const a = rnd() * Math.PI * 2, rr = 120 + rnd() * 450, b = { x: Math.cos(a) * rr, y: Math.sin(a) * rr, r: 55 + rnd() * 35 };
      if (bushes.every(o => Math.hypot(o.x - b.x, o.y - b.y) > o.r + b.r + 40) && walls.every(w => gap(w, b) > b.r + 20) && spawns.every(p => Math.hypot(p.x - b.x, p.y - b.y) > b.r + 40)) { b.blobs = Array.from({ length: 6 }, () => [(rnd() - 0.5) * b.r * 1.1, (rnd() - 0.5) * b.r * 1.1, b.r * (0.3 + rnd() * 0.25)]); bushes.push(b); }
    }
    cm = { key, canvas: document.createElement('canvas'), pos: {}, my: { joy: null }, keys: {}, face: {}, typed: '', cd: 0, last: performance.now(), sendT: 0, sentK: '', snapT: 0, bots: {}, bushes, walls, video: null, stream: null, camOn: store.get('pg.cam', true) !== false, snapCv: document.createElement('canvas') };
    g.ids.forEach((id, i) => { const { x, y } = spawns[i]; cm.pos[id] = { x, y, tx: x, ty: y }; });
    const km = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
    cm.kd = e => { if (km[e.key]) { cm.keys[e.key] = km[e.key]; e.preventDefault(); } else if (/^[0-9]$/.test(e.key)) cmType(e.key); else if (e.key === 'Backspace') cmType('⌫'); };
    cm.ku = e => { delete cm.keys[e.key]; };
    window.addEventListener('keydown', cm.kd); window.addEventListener('keyup', cm.ku);
    const loop = () => { if (!cm || cm.key !== key) return; cmFrame(); cm.raf = requestAnimationFrame(loop); }; cm.raf = requestAnimationFrame(loop);
    return cm;
  }
  // ── 镜头 ──
  async function cmCamOn() {
    if (!cm || cm.stream || !cm.camOn) return; const k = cm.key;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { cm.camErr = 1; return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 240 }, height: { ideal: 240 } }, audio: false });
      if (!cm || cm.key !== k || !cm.camOn) { s.getTracks().forEach(t => t.stop()); return; }
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); v.srcObject = s; v.play().catch(() => {});
      cm.stream = s; cm.video = v; cm.camErr = 0;
    } catch { if (cm && cm.key === k) { cm.camErr = 1; fx.toast('没有拿到镜头，先用你的角色头像（浏览器要允许镜头）'); } }
  }
  function cmCamOff() { if (!cm) return; if (cm.stream) cm.stream.getTracks().forEach(t => t.stop()); cm.stream = null; if (cm.video) cm.video.srcObject = null; cm.video = null; }
  function cmSnap() { // 拍一张 64×64 的脸（镜像，跟自拍一样）
    const v = cm.video; if (!v || v.readyState < 2 || !v.videoWidth) return null;
    const c = cm.snapCv, Z = 64; c.width = Z; c.height = Z; const x = c.getContext('2d'), w = v.videoWidth, h = v.videoHeight, m = Math.min(w, h);
    x.save(); x.translate(Z, 0); x.scale(-1, 1); x.drawImage(v, (w - m) / 2, (h - m) / 2, m, m, 0, 0, Z, Z); x.restore();
    try { return c.toDataURL('image/jpeg', 0.55); } catch { return null; }
  }
  // ── 每一格 ──
  function cmFrame() {
    const G = S && S.phase === 'play' && S.game === 'cam' && S.g; if (!G || !cm) return;
    const now = performance.now(), dt = Math.min(0.05, (now - cm.last) / 1000); cm.last = now;
    const el = fx.t('cam:' + G.seed) / 1000 - 3.2, run = el >= 0 && G.ph === 'play', R = cmZone(Math.max(0, el));
    const p = cm.pos[me.id];
    if (cmAlive(G, me.id) && p) {
      let dx = 0, dy = 0; Object.values(cm.keys).forEach(v => { dx += v[0]; dy += v[1]; }); if (cm.my.joy) { dx = cm.my.joy.x; dy = cm.my.joy.y; }
      const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
      if (run) { p.x += dx * CM.SPD * dt; p.y += dy * CM.SPD * dt; cmWallHit(p); cmClamp(p, R); p.tx = p.x; p.ty = p.y; }
      const k = Math.round(p.x) + ':' + Math.round(p.y); if (k !== cm.sentK || now - cm.sendT > 700) { cm.sentK = k; cm.sendT = now; bcast({ t: 'fm', id: me.id, x: Math.round(p.x), y: Math.round(p.y) }); }
      if (now - cm.snapT > (p2pAll() ? 160 : 1100)) { cm.snapT = now; const i = cm.camOn ? cmSnap() : null; if (i) bcast({ t: 'fc', id: me.id, i }); }
    } else if (cm.stream) cmCamOff(); // 死了就关镜头
    if (role === 'host' && run) cmBots(G, dt, R, now);
    for (const [id, q] of Object.entries(cm.pos)) if (id !== me.id && !(role === 'host' && isBot(id))) { const a = Math.min(1, dt * 10); q.x += (q.tx - q.x) * a; q.y += (q.ty - q.y) * a; }
    if (cm.r3) cm3Draw(G, el, R); else cmDraw(G, el, R);
  }
  function cmBots(G, dt, R, now) { // 电脑：到处走、一半时间去找人；看得清号码之后过 1.6–3.8 秒才按
    for (const id of G.ids) {
      if (!isBot(id) || !cmAlive(G, id)) continue;
      const p = cm.pos[id], b = cm.bots[id] || (cm.bots[id] = { wx: 0, wy: 0, wt: 0, aim: null, at: 0, sent: 0 });
      const t = G.ids.find(o => o !== id && cmAlive(G, o) && cmSee(id, o) === 2);
      if (t) { if (b.aim !== t) { b.aim = t; b.at = now + 1600 + Math.random() * 2200; } if (now > b.at) { b.aim = null; camKill(id, t, G.num[t]); } } else b.aim = null;
      if (now > b.wt || Math.hypot(b.wx - p.x, b.wy - p.y) < 30) {
        const near = G.ids.filter(o => o !== id && cmAlive(G, o)).map(o => cm.pos[o]).filter(Boolean).sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0];
        if (near && Math.random() < 0.55) { b.wx = near.x; b.wy = near.y; } else { const a = Math.random() * 7, r = Math.random() * R * 0.8; b.wx = Math.cos(a) * r; b.wy = Math.sin(a) * r; }
        b.wt = now + 2500 + Math.random() * 2500;
      }
      const dx = b.wx - p.x, dy = b.wy - p.y, l = Math.hypot(dx, dy) || 1, sp = CM.SPD * 0.62 * (b.aim ? 0.3 : 1);
      p.x += (dx / l) * sp * dt; p.y += (dy / l) * sp * dt; cmWallHit(p); cmClamp(p, R); p.tx = p.x; p.ty = p.y;
      if (now - (b.ck || 0) > 900) { if (b.ck && Math.hypot(p.x - b.lx, p.y - b.ly) < 25) b.wt = 0; b.ck = now; b.lx = p.x; b.ly = p.y; } // 卡在墙边就换方向
      if (now - b.sent > 120) { b.sent = now; bcast({ t: 'fm', id, x: Math.round(p.x), y: Math.round(p.y) }); }
    }
  }
  function camKill(by, to, n) { // 房主判：两个都活着、号码对、离得不远（多给一点，因为位置会慢一点点）
    const G = S && S.game === 'cam' && S.g; if (!G || G.ph !== 'play' || !cm) return;
    const a = cm.pos[by], b = cm.pos[to]; if (a && b && Math.hypot(a.x - b.x, a.y - b.y) > CM.SEE * 1.6) return;
    save(st => {
      const g = st.g; if (!g || g.ph !== 'play' || g.seed !== G.seed) return false; g.dead = g.dead || {};
      if (g.dead[by] || g.dead[to] || g.num[to] !== n || !g.ids.includes(by)) return false;
      g.dead[to] = Object.keys(g.dead).length + 1; g.kills[by] = (g.kills[by] || 0) + 1; g.killer[to] = by; g.num[by] = cmNewNum(g);
      g.feed = { k: ((g.feed && g.feed.k) || 0) + 1, by, to, n };
      camEnd(st);
    });
  }
  function camEnd(st) { const g = st.g, alive = g.ids.filter(id => !g.dead[id]); if (alive.length <= 1) { g.ph = 'over'; g.rank = [...alive, ...g.ids.filter(id => g.dead[id]).sort((x, y) => g.dead[y] - g.dead[x])]; award(st, g.rank); } }
  function cmFire(n) {
    const G = S && S.g; if (!cm || !G || S.game !== 'cam' || G.ph !== 'play' || !cmAlive(G, me.id)) return;
    if (fx.t('cam:' + G.seed) / 1000 - 3.2 < 0) return;
    const now = Date.now(); if (now < cm.cd) { fx.toast('⏳ 等一下才可以再按'); return; }
    const t = G.ids.find(id => id !== me.id && cmAlive(G, id) && G.num[id] === n && cmSee(me.id, id) === 2);
    if (!t) { cm.cd = now + CM.CD; sfx.err(); fx.vib(80); fx.toast(`❌ 你旁边没有 ${n} 号（等 2.5 秒）`); return; }
    sfx.boom(); fx.vib(60); cm.shot = { id: t, at: performance.now() };
    if (role === 'host') camKill(me.id, t, n); else bcast({ t: 'fk', by: me.id, to: t, n });
  }
  function cmType(k) {
    if (!cm) return;
    if (k === '⌫') cm.typed = cm.typed.slice(0, -1); else if (/^\d$/.test(k)) { cm.typed += k; sfx.tap(); }
    if (cm.typed.length >= 2) { const n = +cm.typed.slice(0, 2); cm.typed = ''; cmFire(n); }
    const el = $('#cmTyped'); if (el) el.textContent = cm.typed ? cm.typed + ' _' : '_ _';
  }
  // ── 画 ──
  function cmHead(ctx, id, x, y, r, tag, al, mine) {
    ctx.save(); ctx.globalAlpha = al;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.9, r * 0.9, r * 0.35, 0, 0, 7); ctx.fill();
    ctx.fillStyle = pcolor(id); ctx.beginPath(); ctx.arc(x, y, r + 3, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
    const v = mine && cm.video && cm.video.readyState >= 2 && cm.video.videoWidth ? cm.video : null;
    const im = !v && cm.face[id] && cm.face[id].naturalWidth ? cm.face[id] : null;
    if (v) { const w = v.videoWidth, h = v.videoHeight, m = Math.min(w, h); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(v, (w - m) / 2, (h - m) / 2, m, m, -r, -r, r * 2, r * 2); }
    else if (im) ctx.drawImage(im, x - r, y - r, r * 2, r * 2);
    else { ctx.fillStyle = '#1e272e'; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.font = `${Math.round(r * 1.25)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pchar(id) || '🙂', x, y + r * 0.08); }
    ctx.restore();
    const fs = Math.max(13, Math.round(r * 0.75)); ctx.font = `900 ${fs}px sans-serif`;
    const tw = ctx.measureText(tag).width + 14, th = fs + 8, ty = y - r - th - 6;
    ctx.fillStyle = mine ? '#f6c344' : tag === '?' ? 'rgba(30,30,30,.7)' : '#111'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - tw / 2, ty, tw, th, 8); else ctx.rect(x - tw / 2, ty, tw, th); ctx.fill();
    ctx.fillStyle = mine ? '#222' : tag === '?' ? '#aaa' : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, x, ty + th / 2 + 1);
    ctx.font = `700 ${Math.max(10, Math.round(r * 0.42))}px sans-serif`; ctx.fillStyle = '#fff'; ctx.textBaseline = 'top'; ctx.fillText(mine ? '你' : pname(id), x, y + r + 5);
    ctx.restore();
  }
  function cmDraw(G, el, R) {
    const cv = cm.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dead = G.dead || {}, meIn = cmAlive(G, me.id), mp = cm.pos[me.id], follow = meIn && mp;
    const sc = follow ? Math.min(W, H) / (CM.VIEW * 2) : Math.min(W, H) / (CM.R0 * 2 + 80);
    const cx = follow ? mp.x : 0, cy = follow ? mp.y : 0, X = x => W / 2 + (x - cx) * sc, Y = y => H / 2 + (y - cy) * sc;
    ctx.fillStyle = '#3b1f24'; ctx.fillRect(0, 0, W, H); // 圈外
    ctx.fillStyle = '#2f5d3a'; ctx.beginPath(); ctx.arc(X(0), Y(0), R * sc, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(X(0), Y(0), R * sc, 0, 7); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1;
    const gs = 80, x0 = Math.floor((cx - W / 2 / sc) / gs) * gs, y0 = Math.floor((cy - H / 2 / sc) / gs) * gs;
    for (let x = x0; x < cx + W / 2 / sc; x += gs) { ctx.beginPath(); ctx.moveTo(X(x), 0); ctx.lineTo(X(x), H); ctx.stroke(); }
    for (let y = y0; y < cy + H / 2 / sc; y += gs) { ctx.beginPath(); ctx.moveTo(0, Y(y)); ctx.lineTo(W, Y(y)); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#ff5e57'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.arc(X(0), Y(0), R * sc, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    if (follow) { ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.arc(X(mp.x), Y(mp.y), CM.SEE * sc, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = '#6d5f50'; ctx.strokeStyle = '#3a3129'; ctx.lineWidth = 2;
    for (const w of cm.walls) { ctx.fillRect(X(w.x - w.hw), Y(w.y - w.hh), w.hw * 2 * sc, w.hh * 2 * sc); ctx.strokeRect(X(w.x - w.hw), Y(w.y - w.hh), w.hw * 2 * sc, w.hh * 2 * sc); }
    const alive = G.ids.filter(id => !dead[id] && cm.pos[id]);
    for (const id of alive) {
      if (id === me.id && follow) continue;
      const lv = follow ? cmSee(me.id, id) : 2; if (!lv) continue;
      cmHead(ctx, id, X(cm.pos[id].x), Y(cm.pos[id].y), CM.HEAD * sc, lv === 2 ? String(G.num[id]) : '?', 1, false);
    }
    for (const b of cm.bushes) { // 草丛盖在人上面
      ctx.fillStyle = 'rgba(30,96,42,.95)'; ctx.beginPath(); ctx.arc(X(b.x), Y(b.y), b.r * sc, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(70,150,70,.9)'; for (const [ox, oy, rr] of b.blobs) { ctx.beginPath(); ctx.arc(X(b.x + ox), Y(b.y + oy), rr * sc, 0, 7); ctx.fill(); }
    }
    if (follow) cmHead(ctx, me.id, X(mp.x), Y(mp.y), CM.HEAD * sc, '??', cmInBush(mp) ? 0.6 : 1, true);
    if (follow && cm.shot && performance.now() - cm.shot.at < 350 && cm.pos[cm.shot.id]) { const q = cm.pos[cm.shot.id]; ctx.strokeStyle = '#ffd32a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(mp.x), Y(mp.y)); ctx.lineTo(X(q.x), Y(q.y)); ctx.stroke(); }
    cmHud(ctx, G, el, W, H);
  }
  function cmHud(ctx, G, el, W, H) { // 字：几个人、杀了几个、冷却、倒数（2D、3D 都用）
    const dead = G.dead || {}, meIn = cmAlive(G, me.id), mp = cm.pos[me.id], follow = meIn && mp, alive = G.ids.filter(id => !dead[id] && cm.pos[id]);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '800 14px sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 4;
    ctx.fillText(`还剩 ${alive.length} 人`, 10, 10); if (meIn) ctx.fillText(`🔪 ${G.kills[me.id] || 0}`, 10, 30);
    if (follow && cmInBush(mp)) { ctx.fillStyle = '#9be89b'; ctx.fillText('🌿 你在草丛里', 10, 50); }
    if (meIn && Date.now() < cm.cd) { const q = (cm.cd - Date.now()) / CM.CD; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(W / 2 - 60, 12, 120, 10); ctx.fillStyle = '#ff5e57'; ctx.fillRect(W / 2 - 60, 12, 120 * q, 10); }
    if (!meIn && G.ph === 'play') {
      const t = dead[me.id] ? `💀 你被 ${pname(G.killer[me.id])} 杀了 · 现在看全场` : '👀 你在旁边看全场';
      ctx.font = '800 14px sans-serif'; const tw = ctx.measureText(t).width + 20; ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(W / 2 - tw / 2, H - 40, tw, 28); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, W / 2, H - 26);
    }
    if (el < 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 80px sans-serif'; ctx.fillStyle = '#f6e2a8'; ctx.fillText(Math.ceil(-el), W / 2, H / 2); }
    ctx.shadowBlur = 0;
  }
  // 3D 上面那层字：先把「这一格要画什么」记下来，跟上一格一模一样就不画（有阴影的字盖满整个画面，每秒画 60 次很烫）。游戏照样每格叫，不用自己算有没有变。
  // paint 只可以用下面这些；会动的图（影片、渐层）不要放进来
  const HUD_F = ['save', 'restore', 'beginPath', 'closePath', 'rect', 'moveTo', 'lineTo', 'arc', 'fill', 'stroke', 'fillText', 'strokeText', 'fillRect', 'strokeRect'], HUD_P = ['fillStyle', 'strokeStyle', 'lineWidth', 'font', 'textAlign', 'textBaseline', 'shadowColor', 'shadowBlur', 'globalAlpha'];
  function hudRec(ctx) {
    const R = { ctx, a: [], b: [], n: 0, m: -1, draws: 0 }, h = (R.h = {}), put = v => { R.a[R.n++] = v; };
    HUD_F.forEach((k, i) => (h[k] = (...v) => { put(i); put(v.length); for (const x of v) put(x); }));
    HUD_P.forEach((k, i) => { let cur = ctx[k]; Object.defineProperty(h, k, { get: () => cur, set: v => { cur = v; put(-1 - i); put(v); } }); });
    h.measureText = t => { ctx.font = h.font; return ctx.measureText(t); };
    return R;
  }
  function hudDraw(hc, W, H, dpr, paint) {
    const R = hc.jkHud || (hc.jkHud = hudRec(hc.getContext('2d'))), c = R.ctx, w = Math.round(W * dpr), y = Math.round(H * dpr); R.n = 0; paint(R.h);
    let same = hc.width === w && hc.height === y && R.n === R.m; for (let i = 0; same && i < R.n; i++) if (R.a[i] !== R.b[i]) same = false; if (same) return;
    if (hc.width !== w || hc.height !== y) { hc.width = w; hc.height = y; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); R.draws++;
    const a = R.a; for (let i = 0; i < R.n;) { const k = a[i++]; if (k < 0) c[HUD_P[-1 - k]] = a[i++]; else { const n = a[i++]; c[HUD_F[k]](...a.slice(i, i + n)); i += n; } }
    R.a = R.b; R.b = a; R.m = R.n;
  }
  // ── 3D（three.js）──
  let cm3Load = null;
  // ── 🌡️ 降温（所有 3D 游戏共用，2026-12-24）──
  // 一个地方管全部 3D 游戏：① 画面倍数最高 2；② 120 格的手机只画 60 格（少一半的热，看不太出来；2D 的游戏也一样）；③ 真的慢了几秒才自己一级一级降，顺了再回来。
  // 怎么降只有一份：wk.js 的 wkAuto（先降画面倍数，再降模型和影子，最后一秒 30 格）。有共用地图的游戏自己叫 wkAuto；没叫的（旧的八个）由 gfxTick 替它叫，只能调倍数和 30 格。
  // 游戏不用改：renderer 一做出来就接上（cm3Free）。测试里（__jkTest）不自动降，免得每个测试的快慢都变；要测就设 window.__gfxOn = 1。
  const GFX = { rs: [], fresh: [], pool: {}, made: 0, in: 0, run: 0, last: 0, fast: 0, skip: 0 }; // rs = 还开着的 renderer，最后一个 = 现在在玩的；run = 上次真的画的时间；t = 现在这一格；fast = 荧幕是不是 100 格以上；fresh = 刚放进画面的东西；in = 现在在一格的循环里
  function gfxOn() { return !window.__jkTest || !!window.__gfxOn; }
  function gfxMic() { if (window.__gfxMic != null) return +window.__gfxMic; if (window.__jkMic != null) return +window.__jkMic; try { return mic.on ? 2 : micOthers().length ? 1 : 0; } catch { return 0; } } // 0 没人开麦 / 1 只是在听 / 2 自己开着（mic.js 写的）
  function gfxHalf() { return GFX.rs.length > 0 && gfxOn() && typeof wkHalf !== 'undefined' && !!wkHalf; }
  // ── 🥱 被盖住就少画（所有游戏共用，2D 也算，2026-12-24）──
  // 成绩卡、菜单、换人物盖着游戏的时候，下面以前照样一秒画 60 格（卡片还要每格重新模糊一次）：大家看成绩看多久，手机就白烫多久。
  // COV.k：0 看得到，照常 / 1 菜单盖在还在玩的游戏上 / 2 全屏的卡片盖着，可是这一局还在跑（别人还在玩、下一局快开始）/ 3 打完了，全屏成绩卡 / 4 打完了，小张的卡，看得到后面
  // 还在跑的（1、2）：游戏自己的计算照 30 格走（房主的手机还要帮大家算），只是 3D 少画。打完的（3）：整个循环一秒醒 4 次。卡片一收起来 gfxWake 马上叫醒，不会等。
  const COV = { k: 0, at: -1e9, el: null, solid: 0, t0: 0, run: 0, tag: 0, own: new WeakSet(), nap: new Map() }, COV_W = [0, 29, 29, 240, 29], COV_D = [0, 120, 500, 1000, 0]; // W = 循环最少隔几毫秒；D = 3D 最少隔几毫秒画一次
  const COV_END = new Set(['over', 'done', 'end']);
  function gfxCover(t) { // 一秒最多看 10 次
    if (t >= COV.at && t - COV.at < 100) return COV.k; COV.at = t; let k = 0;
    if (S && S.phase === 'play') {
      const e = document.querySelector('#app .endcard, #app .bw-card, #app .bnd-card, #app .mvr-end'); if (e !== COV.el) { COV.el = e; COV.solid = 0; COV.t0 = t; }
      if (e && !COV.solid && +getComputedStyle(e).opacity > 0.97) COV.solid = 1; // 卡片还没浮出来（最后一击、领奖台）：照常画
      const over = COV_END.has(S.g && S.g.ph) || !!(S.res && S.res.game === S.game && S.res.gid === S.gid);
      if (e && COV.solid) k = e.matches('.bnd-card, .mvr-end') ? (t - COV.t0 > 6000 ? 4 : 0) : over ? 3 : 2;
      if (k < 2 && document.querySelector('.chx-pk')) k = 2; else if (!k && ov.firstElementChild) k = 1;
    } else COV.el = null;
    return (COV.k = k);
  }
  function gfxWake() { // 画面换了：马上重新看一次；睡着的循环叫醒
    COV.at = -1e9; if (!COV.nap.size || gfxCover(performance.now()) === 3) return; const l = [...COV.nap.values()]; COV.nap.clear(); for (const f of l) f();
  }
  function gfxHide(r) { // 这一格 3D 要不要跳过（留着上一张）。同一格画几次的（天空一次、人一次）要一起画或一起跳过
    const g = COV_D[COV.k]; if (!g || r.domElement.closest('.chx-pk')) { r.jkD = 0; return false; } if (r.jkF === GFX.t) return r.jkH;
    const c = r.domElement, z = c.width + 'x' + c.height, n = performance.now(); r.jkF = GFX.t; r.jkH = r.jkZ === z && n - r.jkD < g && r.jkD > 0; if (!r.jkH) { r.jkD = n; r.jkZ = z; } return r.jkH; // 转了横竖（大小变了）画布会空白：马上补一张
  }
  function gfxRaf() { // 30 格 / 60 格：整个画面（3D、上面那层字、游戏自己的计算）一起隔一格才跑。只少画 3D 的话，上面的名字和血条会抖
    if (!window.requestAnimationFrame || window.requestAnimationFrame === GFX.wrap) return; const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), map = new Map(); let seq = 0; GFX.raf = raf;
    const hot = () => GFX.rs.length > 0 && gfxOn(), wait = () => (gfxHalf() ? 29 : GFX.fast > 40 && gfxOn() ? 10.5 : 0); // 上次画完要过几毫秒才画下一格（0 = 每格都画）
    GFX.wrap = window.requestAnimationFrame = cb => {
      if (!hot() && !(S && S.phase === 'play')) return raf(cb);
      if (COV.tag) COV.own.add(cb); const id = -(++seq), own = COV.own.has(cb) || cb.name === 'chxBudTick', go = t => { // own = 盖在上面的那张自己的动画（换人物、头像）：不慢下来
        if (t !== GFX.last) { const d = t - GFX.last; GFX.last = t; GFX.fast = d > 0 && d < 10.5 ? Math.min(60, GFX.fast + 1) : Math.max(0, GFX.fast - 2); }
        const k = own ? 0 : gfxCover(t), w = Math.max(wait(), COV_W[k]), d = t - (k ? COV.run : GFX.run);
        if (d === 0 || d >= w || d < 0) { if (k) COV.run = t; else GFX.run = t; GFX.t = t; map.delete(id); GFX.in++; try { cb(t); } finally { GFX.in--; } return; }
        GFX.skip++; if (w < 200) { map.set(id, raf(go)); return; }
        const up = () => { clearTimeout(n); COV.nap.delete(id); map.set(id, raf(go)); }, n = setTimeout(up, Math.max(0, w - d - 12)); COV.nap.set(id, up); map.set(id, -n); // 真的睡，不是每格醒来看一下
      };
      map.set(id, raf(go)); return id;
    };
    window.cancelAnimationFrame = id => { if (id < 0) { const n = map.get(id); map.delete(id); if (COV.nap.delete(id)) clearTimeout(-n); else if (n != null) caf(n); } else caf(id); };
  }
  gfxRaf();
  function gfxTick(r) { // 主画面每画一格叫一次
    const now = performance.now(), dt = (now - r.jkT) / 1000; if (dt < 0.004) return; r.jkT = now; // 同一格画几次只算一次
    if (r.jkSelf || !gfxOn() || r !== GFX.rs[GFX.rs.length - 1] || typeof wkAuto !== 'function') return;
    wkAuto(r.jkW, r.jkP, dt);
  }
  gfxRaf();
  // ── ⚡ 不要在玩的时候才准备画法（shader）── 手机第一次画一种新东西要先编译，会整个停 0.1～1 秒：开局、第一枪、第一个道具最明显。
  // 改成：开场先把场景里的（连还没出现的）全部交给显卡在后面编译，好了才一次画出来；玩的时候新放进来的东西，晚几格出现，不停画面。游戏不用改。
  // 只在一格的循环里（GFX.in）这样做；测试 / 做图片那种「叫一次就要画好」的照旧。
  const GFX_TX = ['map', 'emissiveMap', 'normalMap', 'alphaMap', 'gradientMap', 'specularMap', 'roughnessMap', 'aoMap'];
  function gfxWarm(r) {
    const seen = new WeakMap(), hold = []; let st = 0, t0 = 0, mats = null, tx = null, fl = null, ask = 0, reps = null;
    const list = o => (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []), kind = o => 1 | (o.isInstancedMesh ? 2 : 0) | (o.isSkinnedMesh ? 4 : 0) | (o.instanceColor ? 8 : 0);
    const sig = o => { const g = o.geometry, a = g && g.attributes, mo = g && g.morphAttributes; return kind(o) | (a ? (a.color ? (a.color.itemSize === 4 ? 48 : 16) : 0) | (a.tangent ? 64 : 0) | (a.uv ? 0 : 128) | (a.uv1 ? 256 : 0) | (a.uv2 ? 512 : 0) | (a.uv3 ? 1024 : 0) | (a.normal ? 0 : 2048) : 0) | (o.isPoints ? 4096 : 0) | (o.isLine ? 8192 : 0) | (o.isSprite ? 16384 : 0) | (mo && (mo.position || mo.normal || mo.color) ? 32768 * (1 + ((mo.position || mo.normal || mo.color).length & 31)) : 0); }; // 同一个材质配上不一样的模型（会动的、一次画很多个的、有顶点颜色的…）是不一样的画法
    const mark = o => { let n = 0; for (const m of list(o)) { const k = kind(o), b = seen.get(m) || 0; if ((b & k) !== k) { seen.set(m, b | k); n = 1; } } return n; };
    const gl = r.getContext(), par = !!gl.getExtension('KHR_parallel_shader_compile'), progs = m => { const q = r.properties.get(m); return q.programs ? [...q.programs.values()] : []; }, ready = ms => { for (const m of ms) for (const p of progs(m)) if (!p.isReady()) return false; return true; }; // 一个材质可以有几种画法（透明的双面 = 先画背面再画正面）
    const flag = () => { if (par || !gl.fenceSync) return null; const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return f; }, past = f => { if (!f) return true; if (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED) return false; gl.deleteSync(f); return true; }; // 不能问「编译好没」的手机：放一面旗，显卡做到旗子那里 = 前面的都编译了
    const up = () => { const t = performance.now(); while (tx.length) { const x = tx.pop(); try { if (x.isTexture) r.initTexture(x); else { x.getUniforms(); x.getAttributes(); } } catch {} if (performance.now() - t > 6) break; } return !tx.length; }; // 图片、画法的资料分几格做，一格最多 6 毫秒
    const sky = b => { if (!b || !b.isTexture || b.isCubeTexture) return null; const T = THREE, q = T.ShaderLib.background, m = new T.ShaderMaterial({ name: 'BackgroundMaterial', uniforms: T.UniformsUtils.clone(q.uniforms), vertexShader: q.vertexShader, fragmentShader: q.fragmentShader, side: T.FrontSide, depthTest: false, depthWrite: false, fog: false }); m.map = b; return new T.Mesh(new T.PlaneGeometry(2, 2), m); }; // 背景是图片：three 自己画背景的那一种也先编译
    const hide = (sc, ca) => { sc.updateMatrixWorld(); if (!ca.parent) ca.updateMatrixWorld(); return true; }; // 不画，但位置照算（上面那层字要用）
    let pm = null; const B30 = 1 << 30; // 第一次真的画：每样东西都要把模型放进显卡、接好画法，全部挤在一格会卡。先一小批一小批画在角落的 1 个点上（看不到），都放好了才整张画出来
    const prime = (sc, ca) => { // true = 还没放完
      if (!pm) { pm = { o: [], li: [], i: 0, n: 10, v: new THREE.Vector4() }; sc.traverseVisible(o => { if (o.isLight) pm.li.push(o); else if (o.material && (o.geometry || o.isSprite)) pm.o.push(o); }); if (!pm.o.length) { pm = null; return false; } }
      const P = pm, t = performance.now(), ch = P.o.slice(P.i, P.i + P.n).concat(P.li).filter(o => !(o.layers.mask & B30)), cm = ca.layers.mask, s0 = r.getScissorTest(); r.getScissor(P.v);
      for (const o of ch) o.layers.mask |= B30; ca.layers.mask = B30;
      try { r.setScissor(0, 0, 1, 1); r.setScissorTest(true); r.jkRaw(sc, ca); } catch {} finally { r.setScissor(P.v); r.setScissorTest(s0); ca.layers.mask = cm; for (const o of ch) o.layers.mask &= ~B30; }
      P.i += P.n; const d = performance.now() - t; P.n = d < 5 ? Math.min(400, P.n * 2) : d > 11 ? Math.max(4, P.n >> 1) : P.n; // 一批大概 5～11 毫秒
      if (P.i < P.o.length) return true; pm = null; return false;
    };
    const go = (sc, ca) => { // true = 这一格先不画
      const now = performance.now(), F = GFX.fresh;
      if (st === 0) { st = 1; t0 = now; F.length = 0; reps = []; mats = new Set(); tx = []; const sg = new Map(); sc.traverse(o => { mark(o); let nu = 0; for (const m of list(o)) { const k = sig(o); let q = sg.get(m); if (!q) sg.set(m, q = new Set()); if (!q.has(k)) { q.add(k); nu = 1; } } if (nu) reps.push(o); }); const bg = sky(sc.background); if (bg) reps.push(bg); return hide(sc, ca); } // 每种画法只拿一个代表去编译
      if (st === 1 && reps) { const t = performance.now(); do { const ch = reps.splice(0, 3); for (const m of r.compile({ traverse: f => ch.forEach(f), traverseVisible() {} }, ca, sc)) mats.add(m); } while (reps.length && performance.now() - t < 11); if (reps.length) return hide(sc, ca); reps = null; const S = new Set(); for (const m of mats) for (const k of GFX_TX) { const x = m[k], g = x && x.image; if (x && x.version > 0 && g && g.complete !== false && !x.isRenderTargetTexture) S.add(x); } tx = [...S]; fl = flag(); return hide(sc, ca); } // 一格最多做 11 毫秒，分几格交给显卡（这时 3D 还没出来，只有上面那层字在动）
      if (st === 1) { if (fl && past(fl)) fl = null; if (!ask && !fl && ready(mats)) { ask = 1; tx.push(...r.info.programs); } if (!(up() && ask) && now - t0 < 1500) return hide(sc, ca); st = 3; mats = tx = null; }
      if (st === 3) { if (now - t0 < 2500 && r.jkRaw && prime(sc, ca)) return hide(sc, ca); pm = null; st = 2; GFX.hid = Math.round(now - t0); } // GFX.hid = 这次从场景做好到第一张图隔了多久（量用的）
      if (F.length) {
        const nu = [], ks = []; for (const o of F.splice(0)) o.traverse(k => { if (k.material) { ks.push(k); if (mark(k)) nu.push(k); } });
        if (nu.length) { const P = r.info.programs, n = P.length; r.compile({ traverse: f => nu.forEach(f), traverseVisible() {} }, ca, sc); const N = new Set(P.slice(n)); if (N.size) hold.push({ M: new Set(nu.flatMap(list).filter(m => progs(m).some(p => N.has(p)))), t: now, f: flag(), ks: [] }); } // 用旧画法的新东西（子弹、碎片）不等
        if (hold.length) for (const k of ks) { const h = hold.find(h => list(k).some(m => h.M.has(m))); if (h && k.layers.mask) { h.ks.push([k, k.layers.mask]); k.layers.mask = 0; } }
      }
      for (let i = hold.length - 1; i >= 0; i--) { const h = hold[i]; if (now - h.t < 500) { if (h.f && now > h.t && past(h.f)) h.f = null; if (now === h.t || h.f || !ready(h.M)) continue; } for (const [k, m] of h.ks) if (!k.layers.mask) k.layers.mask = m; hold.splice(i, 1); }
      return false;
    };
    go.reset = () => { for (const h of hold) for (const [k, m] of h.ks) if (!k.layers.mask) k.layers.mask = m; hold.length = 0; st = 0; ask = 0; mats = tx = fl = reps = pm = null; };
    return go;
  }
  // three 的 renderer.dispose() 不会把 WebGL 画面还给手机；共用的人物 / 地图材质又一直记得旧的 renderer，浏览器也收不走：每玩一个 3D 游戏就多占一份。
  // 所以在这里（所有 3D 游戏都从 cmLoad3 进来）一次改好：dispose() = 原本的 + 共用的东西忘掉这个 renderer + 真的放掉画面。只做一次，游戏自己不用管。
  // 注意：放掉以后那个 canvas 不能再用，要新的 renderer 就用新的 canvas。
  function cm3Free() {
    const T = window.THREE; if (!T || T.jkFree) return !!T; T.jkFree = 1; const R0 = T.WebGLRenderer, E = T.EventDispatcher.prototype, add = E.addEventListener; let cur = null;
    if (window.WeakRef) E.addEventListener = function (t, f) { // 哪个 renderer 在画的时候，谁挂了 dispose 监听：记下来，离开时拆掉
      if (cur && t === 'dispose') { cur.push([new WeakRef(this), f]); if (cur.length > cur.lim) { const k = cur.filter(([w, g]) => { const o = w.deref(); return o && o.hasEventListener('dispose', g); }); cur.length = 0; for (const q of k) cur.push(q); cur.lim = Math.max(500, k.length * 2); } }
      return add.call(this, t, f);
    };
    const put = T.Object3D.prototype.add; T.Object3D.prototype.add = function (...a) { if (GFX.rs.length) { for (const o of a) if (o && o.isObject3D) GFX.fresh.push(o); if (GFX.fresh.length > 6000) GFX.fresh.splice(0, 3000); } return put.apply(this, a); };
    // ── ♻️ 一个 renderer 用到底（2026-12-25）── 每个游戏自己开一份 WebGL 画面再丢掉：开一份要停 0.1～0.3 秒，画法每次重编，iPhone 开开关关多了还会把画面弄丢。
    // 现在：同一种（有 / 没有抗锯齿）只开一份，游戏 dispose() = 还回来：这局放进显卡的模型和图片全部删掉、设定回到新的一样、canvas 拿出页面缩成 1×1；编译好的画法留着，再玩同一个游戏不用重编。
    // 游戏不用改：new THREE.WebGLRenderer() 拿到的是「这一局的借用证」（Proxy），还了以后旧的证再叫 render 也不会画到下一个游戏。自己给 canvas 的（选角色的小窗）照旧：用完真的放掉。
    // 关掉：window.__gfxPool = 0（或 localStorage jk-nopool = 1）→ 跟以前一样每局一份、用完放掉。
    const poolOn = () => { if (window.__gfxPool != null) return !!window.__gfxPool; try { return localStorage.getItem('jk-nopool') !== '1'; } catch { return true; } };
    const poolKey = o => { for (const k in o) if (k !== 'antialias' && k !== 'powerPreference') return null; return poolOn() ? (o.antialias ? 'a' : 'n') : null; };
    const Raw = class extends R0 {
      constructor(o, pk) {
        super(o); GFX.made++; const me = this, L = [], drop = this.dispose, lose = this.forceContextLoss, spr = this.setPixelRatio, cv = this.domElement, EV = []; L.lim = 500; let off = 0, lost = 0, want = 1, gov = 9, pr = 1, tok = null;
        for (const k of ['render', 'compile', 'initTexture', 'setRenderTarget']) { const f = this[k]; if (f) this[k] = function (...a) { const p = cur; cur = L; try { return f.apply(me, a); } finally { cur = p; } }; }
        const draw = this.render, warm = gfxWarm(this); this.jkRaw = draw; const fit = () => { const v = Math.min(want, gov, 2); if (v !== pr) { pr = v; spr.call(me, v); } }; // 游戏要的、降温给的、最高 2：取最小
        this.setPixelRatio = v => { if (v > 0) { want = v; fit(); } };
        if (!window.__jkTest || window.__gfxOn) this.debug.checkShaderErrors = false; // 上线时不问「有没有编译错」：问一次就要停下来等
        const begin = () => { me.jkT = 0; me.jkSelf = 0; me.jkD = 0; me.jkF = me.jkZ = null; me.jkW = { noq: 1, q: '', quality(q) { this.q = q; return this; } }; }; begin(); this.jkP = { setPixelRatio: v => { gov = v; fit(); } };
        this.render = function (sc, ca) { if (off) return; if (!me.getRenderTarget()) { if (gfxHide(me)) return; if (!COV.k) gfxTick(me); if (GFX.in && warm(sc, ca)) return; } return draw.call(me, sc, ca); };
        const out = () => { const i = GFX.rs.indexOf(me); if (i >= 0) GFX.rs.splice(i, 1); if (!GFX.rs.length && typeof wkHalf !== 'undefined') wkHalf = 0; };
        const kill = () => { if (lost) return; out(); try { drop.call(me); } catch {} for (const [w, f] of L) { const q = w.deref(); if (q) q.removeEventListener('dispose', f); } L.length = 0; lost = 1; off = 1; try { lose.call(me); } catch {} if (pk && GFX.pool[pk] === me) GFX.pool[pk] = null; };
        if (!pk) { // 不共用的：跟以前一样，用完真的放掉
          this.forceContextLoss = () => kill(); this.dispose = () => kill(); GFX.rs.push(this); return;
        }
        if (cv.addEventListener) { const ael = cv.addEventListener.bind(cv); cv.addEventListener = (t, f, q) => { EV.push([t, f, q]); return ael(t, f, q); }; } // 游戏挂在 canvas 上的监听：还的时候拆掉
        const back = () => { // 还：这一局放进显卡的东西全部删掉（画法留着），设定回到新的
          out(); if (tok) tok.on = 0; tok = null; off = 1; me.jkBusy = 0; warm.reset();
          try { me.setAnimationLoop(null); me.setRenderTarget(null); } catch {}
          const keep = []; for (const [w, f] of L) { const q = w.deref(); if (!q) continue; if (q.isMaterial) { if (q.hasEventListener('dispose', f)) keep.push([w, f]); continue; } try { if (q.hasEventListener('dispose', f)) f({ target: q }); } catch {} } L.length = 0; for (const q of keep) L.push(q); L.lim = Math.max(500, keep.length * 2);
          for (const [t, f, q] of EV) try { cv.removeEventListener(t, f, q); } catch {} EV.length = 0;
          try { cv.remove(); for (const at of [...cv.attributes]) if (at.name !== 'width' && at.name !== 'height') cv.removeAttribute(at.name); cv.style.display = 'block'; for (const k of ['onclick', 'onpointerdown', 'onpointermove', 'onpointerup', 'onpointercancel', 'ontouchstart', 'ontouchmove', 'ontouchend', 'onmousedown', 'onmousemove', 'onmouseup', 'onwheel', 'oncontextmenu']) cv[k] = null; } catch {}
          try { me.resetState(); const P = T.PCFShadowMap; Object.assign(me.shadowMap, { enabled: false, autoUpdate: true, needsUpdate: false, type: P }); Object.assign(me, { autoClear: true, autoClearColor: true, autoClearDepth: true, autoClearStencil: true, sortObjects: true, clippingPlanes: [], localClippingEnabled: false, outputColorSpace: T.SRGBColorSpace, toneMapping: T.NoToneMapping, toneMappingExposure: 1 }); me.info.autoReset = true; me.info.reset();
            me.setScissorTest(false); me.setClearColor(0x000000, 1); want = 1; gov = 9; pr = 1; spr.call(me, 1); me.setSize(1, 1, false); } catch {} // 1×1：不占显存
          if (me.info.programs && me.info.programs.length > 160) kill(); // 画法越积越多（不该发生）：整份放掉，下次开新的
        };
        this.jkBusy = 0; this.jkKill = kill; this.jkBack = back; this.forceContextLoss = () => {}; this.dispose = back;
        this.jkTake = () => { // 借：给这一局一张新的证
          off = 0; me.jkBusy = 1; begin(); const t = tok = { on: 1 }; let stub = null; GFX.rs.push(me);
          return new Proxy(me, {
            get(o, k) { const v = o[k]; if (t.on) return v; if (k === 'domElement') return stub || (stub = document.createElement('canvas')); return typeof v !== 'function' || k === 'getContext' ? v : k === 'getPixelRatio' ? () => 1 : () => {}; }, // 还了以后：什么都不做
            set(o, k, v) { if (t.on) o[k] = v; return true; },
          });
        };
        cv.addEventListener('webglcontextlost', () => { if (!me.jkBusy) kill(); }); EV.length = 0; // 闲着的时候画面被手机收走：下次开新的
        off = 1;
      }
    };
    const make = o => {
      const k = poolKey(o); if (!k) return new Raw(o, null);
      let r = GFX.pool[k]; if (r && !r.jkBusy && r.getContext().isContextLost()) { r.jkKill(); r = null; }
      if (r && r.jkBusy) return new Raw(o, null); // 同时要两份（很少）：第二份照旧，用完放掉
      if (!r) { r = GFX.pool[k] = new Raw({ antialias: !!o.antialias, powerPreference: 'high-performance' }, k); }
      return r.jkTake();
    };
    T.WebGLRenderer = function (o) { return make(o || {}); }; T.WebGLRenderer.prototype = Raw.prototype;
    GFX.pre = aa => { try { const k = poolKey({ antialias: !!aa }); if (k && !GFX.pool[k]) { const r = GFX.pool[k] = new Raw({ antialias: !!aa, powerPreference: 'high-performance' }, k); r.jkBack(); } } catch {} }; // 大厅里先开好（画面不动的时候）
    return true;
  }
  const GFX_3D = new Set(['cam', 'hao', 'bow', 'hook', 'snipe', 'horde', 'kart', 'rush', 'hide', 'movers']); // 房主一选到这些游戏，每台手机在大厅就先把 3D 工具载好、跑好：开始那一下不用等
  const GFX_AA = k => (k === 'hook' ? (typeof skAA === 'function' && skAA()) : k === 'cam' || k === 'hao' || k === 'bow' || k === 'movers' || k === 'hide'); // 哪些游戏要抗锯齿（跟各游戏 new WebGLRenderer 写的一样；写错只是少了预先开好，不会坏）
  function gfxFonts() { // 画布上第一次写字（中文粗体、表情）要先载字体，会卡一下：在大厅（画面不动）一点一点先写过
    if (gfxFonts.on || window.__jkTest && !window.__gfxPre) return; gfxFonts.on = 1; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), J = [['900 18px sans-serif', '家凯 A1 第局赢'], ['50px sans-serif', '🎁'], ['800 13px sans-serif', '等大家准备好 3 2 1'], ['900 84px sans-serif', '3'], ['16px sans-serif', '⏳🧲⏩'], ['bold 12px sans-serif', '12'], ['700 10px sans-serif', '家凯']]; let i = 0;
    const step = () => { const j = J[i++]; if (!j || !x) return; try { x.font = j[0]; x.lineWidth = 4; x.measureText(j[1]); x.strokeText(j[1], 4, 60); x.fillText(j[1], 4, 60); } catch {} setTimeout(step, 300); }; setTimeout(step, 1200);
  }
  function cmPre(k) { gfxFonts(); if (!GFX_3D.has(k) || window.__jkTest && !window.__gfxPre) return; if (cmPre.k === k) return; cmPre.k = k; setTimeout(() => cmLoad3().then(ok => { if (ok && GFX.pre && S && S.phase !== 'play') GFX.pre(GFX_AA(k)); }), 600); }
  function cmLoad3() {
    if (window.THREE) return Promise.resolve(cm3Free());
    if (!cm3Load) cm3Load = new Promise(res => { const sc = document.createElement('script'); sc.src = 'https://unpkg.com/three@0.158.0/build/three.min.js'; sc.onload = () => res(cm3Free()); sc.onerror = () => { cm3Load = null; res(false); }; document.head.appendChild(sc); });
    return cm3Load;
  }
  function cm3Init() { // 起 3D 场景：地、圈、墙、草丛
    if (!cm || cm.r3 || cm.no3d || !window.THREE) return;
    const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true }); } catch { cm.no3d = 1; return; }
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    const scene = new T.Scene(); scene.background = new T.Color(0x24161a); scene.fog = new T.Fog(0x24161a, 900, 1900);
    const cam = new T.PerspectiveCamera(52, 1, 10, 4000);
    scene.add(new T.HemisphereLight(0xfff2dc, 0x2a3a22, 1.1)); const sun = new T.DirectionalLight(0xffffff, 1.2); sun.position.set(-300, 900, 400); scene.add(sun);
    const ground = new T.Mesh(new T.CircleGeometry(CM.R0 + 60, 72), new T.MeshLambertMaterial({ color: 0x2f5d3a })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const grid = new T.GridHelper((CM.R0 + 60) * 2, 30, 0x4b8a57, 0x4b8a57); grid.position.y = 0.6; grid.material.transparent = true; grid.material.opacity = 0.3; scene.add(grid);
    const zone = new T.Mesh(new T.CylinderGeometry(1, 1, 90, 72, 1, true), new T.MeshBasicMaterial({ color: 0xff5e57, transparent: true, opacity: 0.32, side: T.DoubleSide, depthWrite: false })); zone.position.y = 45; scene.add(zone);
    const wallMat = new T.MeshLambertMaterial({ color: 0x9a8873 }), boxMat = new T.MeshLambertMaterial({ color: 0xb9814a });
    for (const w of cm.walls) { const h = w.box ? 58 : CM.WALL_H, m = new T.Mesh(new T.BoxGeometry(w.hw * 2, h, w.hh * 2), w.box ? boxMat : wallMat); m.position.set(w.x, h / 2, w.y); scene.add(m); }
    const bushMat = new T.MeshLambertMaterial({ color: 0x3f9a46 });
    for (const b of cm.bushes) { const c = new T.Mesh(new T.SphereGeometry(b.r * 0.75, 12, 9), bushMat); c.position.set(b.x, b.r * 0.35, b.y); scene.add(c); for (const [ox, oy, rr] of b.blobs) { const m = new T.Mesh(new T.SphereGeometry(rr, 10, 8), bushMat); m.position.set(b.x + ox, rr * 0.9, b.y + oy); scene.add(m); } }
    const lineGeo = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), line = new T.Line(lineGeo, new T.LineBasicMaterial({ color: 0xffd32a })); line.visible = false; scene.add(line);
    renderer.domElement.className = 'cm3d';
    cm.r3 = { renderer, scene, cam, zone, line, pl: {}, cx: 0, cz: 0, W: 0, H: 0 };
    const cv = $('#cmcv'); if (cv) cv.insertBefore(renderer.domElement, cv.firstChild);
  }
  function cm3Player(id) {
    const T = THREE, r3 = cm.r3; let o = r3.pl[id]; if (o) return o;
    const g = new T.Group(), col = new T.Color(pcolor(id));
    const body = new T.Mesh(new T.CylinderGeometry(14, 19, 40, 18), new T.MeshLambertMaterial({ color: col })); body.position.y = 20; g.add(body);
    const sh = new T.Mesh(new T.CircleGeometry(24, 20), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 1; g.add(sh);
    const fc = document.createElement('canvas'); fc.width = fc.height = 128; const ft = new T.CanvasTexture(fc); ft.colorSpace = T.SRGBColorSpace;
    const head = new T.Sprite(new T.SpriteMaterial({ map: ft, transparent: true })); head.scale.set(62, 62, 1); head.position.y = 72; g.add(head);
    const tc = document.createElement('canvas'); tc.width = 256; tc.height = 128; const tt = new T.CanvasTexture(tc); tt.colorSpace = T.SRGBColorSpace;
    const tag = new T.Sprite(new T.SpriteMaterial({ map: tt, transparent: true, depthTest: false })); tag.scale.set(80, 40, 1); tag.position.y = 146; tag.renderOrder = 10; g.add(tag);
    r3.scene.add(g);
    return (r3.pl[id] = { g, head, fc, ft, tc, tt, faceK: null, tagK: '' });
  }
  function cm3Face(o, id, mine, now) {
    const v = mine && cm.video && cm.video.readyState >= 2 && cm.video.videoWidth ? cm.video : null, im = !v && cm.face[id] && cm.face[id].naturalWidth ? cm.face[id] : null;
    const k = v ? 'v' + Math.floor(now / 100) : im || 'emoji'; if (o.faceK === k) return; o.faceK = k;
    const c = o.fc.getContext('2d'), Z = 128; c.clearRect(0, 0, Z, Z);
    c.fillStyle = pcolor(id); c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(64, 64, 56, 0, 7); c.clip();
    if (v) { const w = v.videoWidth, h = v.videoHeight, m = Math.min(w, h); c.translate(Z, 0); c.scale(-1, 1); c.drawImage(v, (w - m) / 2, (h - m) / 2, m, m, 8, 8, 112, 112); }
    else if (im) c.drawImage(im, 8, 8, 112, 112);
    else { c.fillStyle = '#1e272e'; c.fillRect(0, 0, Z, Z); c.font = '72px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(pchar(id) || '🙂', 64, 70); }
    c.restore(); o.ft.needsUpdate = true;
  }
  function cm3Tag(o, id, tag, mine) {
    const k = tag + (mine ? ':m' : ''); if (o.tagK === k) return; o.tagK = k;
    const c = o.tc.getContext('2d'); c.clearRect(0, 0, 256, 128);
    c.fillStyle = mine ? '#f6c344' : tag === '?' ? 'rgba(30,30,30,.75)' : '#111'; c.beginPath(); if (c.roundRect) c.roundRect(58, 4, 140, 76, 22); else c.rect(58, 4, 140, 76); c.fill();
    c.font = '900 58px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = mine ? '#222' : tag === '?' ? '#aaa' : '#fff'; c.fillText(tag, 128, 45);
    const nm = mine ? '你' : pname(id); c.font = '800 30px sans-serif'; c.lineWidth = 7; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(nm, 128, 107); c.fillStyle = '#fff'; c.fillText(nm, 128, 107);
    o.tt.needsUpdate = true;
  }
  function cm3Draw(G, el, R) {
    const r3 = cm.r3, cv = r3.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (r3.W !== W || r3.H !== H) { r3.W = W; r3.H = H; r3.renderer.setSize(W, H, false); r3.cam.aspect = W / H; r3.cam.updateProjectionMatrix(); }
    r3.zone.scale.set(R, 1, R);
    const now = performance.now(), dead = G.dead || {}, meIn = cmAlive(G, me.id), mp = cm.pos[me.id], follow = meIn && mp;
    const tx = follow ? mp.x : 0, tz = follow ? mp.y : 0, a = r3.cx === 0 && r3.cz === 0 ? 1 : 0.18;
    r3.cx += (tx - r3.cx) * a; r3.cz += (tz - r3.cz) * a;
    const hgt = follow ? 470 : 1300, back = follow ? 330 : 760;
    r3.cam.position.set(r3.cx, hgt, r3.cz + back); r3.cam.lookAt(r3.cx, 0, r3.cz - (follow ? 40 : 0));
    const shown = new Set();
    for (const id of G.ids) {
      const p = cm.pos[id]; if (!p || dead[id]) continue;
      const mine = id === me.id, lv = mine || !follow ? 2 : cmSee(me.id, id); if (!lv) continue;
      const o = cm3Player(id); shown.add(id); o.g.visible = true; o.g.position.set(p.x, 0, p.y);
      o.head.material.opacity = mine && cmInBush(p) ? 0.6 : 1;
      cm3Face(o, id, mine, now); cm3Tag(o, id, mine ? '??' : lv === 2 ? String(G.num[id]) : '?', mine);
    }
    for (const [id, o] of Object.entries(r3.pl)) if (!shown.has(id)) o.g.visible = false;
    const sh = follow && cm.shot && now - cm.shot.at < 350 && cm.pos[cm.shot.id];
    r3.line.visible = !!sh;
    if (sh) { const q = cm.pos[cm.shot.id], at = r3.line.geometry.attributes.position; at.setXYZ(0, mp.x, 60, mp.y); at.setXYZ(1, q.x, 60, q.y); at.needsUpdate = true; }
    r3.renderer.render(r3.scene, r3.cam);
    const hc = cm.canvas, dpr = Math.min(2, window.devicePixelRatio || 1);
    hudDraw(hc, W, H, dpr, h => cmHud(h, G, el, W, H));
  }
  GAMES.cam = {
    icon: '📸', name: '镜头大逃杀', sub: '真的脸上地图，看到号码就开枪',
    how: '大家开前置镜头，你的脸贴在 3D 小人头上，在有墙、有草丛的地图里走，头上顶一个号码（自己看不到自己的）。躲在墙后面别人就看不到你。走近才看得清别人的号码，按他的两位数号码就把他杀掉；按错要等 2.5 秒。杀了人你的号码会换。草丛里可以躲，红圈会越来越小，最后活着的赢。边玩边喊：「47 在草丛！」',
    tags: ['对战', '派对'], color: '#e84393', min: 1, max: 12, chips: false, full: true, fresh: 3,
    settings() { return '<p class="hint">要允许浏览器用镜头，没有镜头就用你的角色头像。一个人也可以玩（电脑陪你）。开右上角 🎤 可以一边玩一边讲话。</p>'; },
    start(st, ids) {
      ids = ids.slice(); let k = 0;
      while (ids.length < 3) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      const g = { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', t0: Date.now(), num: {}, dead: {}, kills: {}, killer: {}, feed: null, rank: [] };
      ids.forEach(id => { g.num[id] = cmNewNum(g); });
      return g;
    },
    view: st => st.g, stop: cmStop,
    onMsg(m) {
      if (!cm) return;
      if (m.t === 'fm') { const q = cm.pos[m.id]; if (q && m.id !== me.id && !(role === 'host' && isBot(m.id))) { q.tx = +m.x || 0; q.ty = +m.y || 0; } }
      else if (m.t === 'fc') { if (!m.i) { delete cm.face[m.id]; return; } if (typeof m.i !== 'string' || !m.i.startsWith('data:image/jpeg;base64,') || m.i.length > 60000) return; const im = new Image(); im.onload = () => { if (cm) cm.face[m.id] = im; }; im.src = m.i; }
      else if (m.t === 'fk' && role === 'host') camKill(m.by, m.to, m.n);
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', alive = inG && !(g.dead || {})[V.you], camOn = !cm || cm.camOn;
      const end = done ? `<div class="endcard"><h3>🏆 ${esc(pname(g.rank[0]))} 活到最后</h3>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><span class="cm-kn">🔪 ${g.kills[id] || 0}</span></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="cmAgain">再来一局</button><button class="btn" id="cmLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'];
      return {
        html: `<div class="cv" id="cmcv">${end}</div>${alive && !done ? `<div class="ft-pad cm-pad"><div class="ft-joy" id="cmJoy"><div class="ft-ring"></div><b id="cmKnob"></b><small>摇杆走路</small></div><div class="cm-keys"><div class="cm-typed" id="cmTyped">${cm && cm.typed ? cm.typed + ' _' : '_ _'}</div><div class="cm-grid">${keys.map(k => `<button class="cm-k" data-ck="${k}">${k}</button>`).join('')}<button class="cm-k cm-cam" id="cmCam">${camOn ? '📷 关' : '📷 开'}</button></div></div></div>` : ''}`,
        bind() {
          const s = cmSetup(V), cv = $('#cmcv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); }
          if (!s.r3 && !s.no3d && !s.ask3) { s.ask3 = 1; const k = s.key; cmLoad3().then(ok => { if (cm && cm.key === k) { if (ok) cm3Init(); else cm.no3d = 1; } }); }
          if (alive && !done && !s.camAsk) { s.camAsk = 1; cmCamOn(); }
          on('cmAgain', lobby.start); on('cmLobby', lobby.toLobby);
          const joy = $('#cmJoy'); if (joy) { const mv = e => { const b = joy.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, 38 / (d || 1)), kn = $('#cmKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.my.joy = d > 8 ? { x: dx / Math.max(d, 38), y: dy / Math.max(d, 38) } : null; }; joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} joy.classList.add('on'); mv(e); }; joy.onpointermove = e => { if (joy.classList.contains('on')) mv(e); }; joy.onpointerup = joy.onpointercancel = joy.onlostpointercapture = () => { joy.classList.remove('on'); s.my.joy = null; const kn = $('#cmKnob'); if (kn) kn.style.transform = ''; }; }
          $$('[data-ck]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); cmType(b.dataset.ck); }));
          const cb = $('#cmCam'); if (cb) cb.onclick = () => { s.camOn = !s.camOn; store.set('pg.cam', s.camOn); if (s.camOn) cmCamOn(); else { cmCamOff(); bcast({ t: 'fc', id: me.id, i: '' }); } render(true); };
          if (g.feed && fx.once('cmf:' + g.seed + ':' + g.feed.k)) { const f = g.feed; if (f.to === V.you) { sfx.die(); fx.vib(300); fx.toast(`💀 ${pname(f.by)} 按了你的 ${f.n} 号`); } else { sfx.hit(); fx.toast(`🔪 ${pname(f.by)} 杀了 ${pname(f.to)}（${f.n} 号）`); } }
          if (done && fx.once('cmdone:' + g.seed)) g.rank[0] === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };
