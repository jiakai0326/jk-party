  // ═════════ 📸 镜头大逃杀（2026-12 加）═════════
  // 大家开前置镜头，自己的脸变成地图上会走的圆头，头上顶一个两位数号码（自己看不到自己的）。
  // 走近才看得清别人的号码，按他的号码 = 杀掉他；按错要等 2.5 秒。杀了人号码会换。草丛可以躲，圈越来越小，最后活着的赢。
  // 位置：每个人自己算自己的，广播出去（fm）；电脑由房主算。脸：每隔一下拍一张 64×64 小图广播（fc），手机直连时很快，走服务器时一秒一张。
  // 杀人：房主判（fk），结果存在 st.g。
  const CM = { R0: 680, R1: 250, SHRINK_AT: 30, SHRINK: 3.2, SEE: 300, BUSH_SEE: 120, HEAD: 40, SPD: 210, CD: 2500, VIEW: 330 };
  let cm = null;
  const cmRng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cmZone = el => Math.max(CM.R1, CM.R0 - Math.max(0, el - CM.SHRINK_AT) * CM.SHRINK);
  const cmInBush = p => !!cm && cm.bushes.some(b => Math.hypot(p.x - b.x, p.y - b.y) < b.r - 6);
  const cmAlive = (G, id) => G.ids.includes(id) && !(G.dead || {})[id];
  function cmNewNum(g) { const used = new Set(Object.values(g.num || {})); let n; do { n = 10 + Math.floor(Math.random() * 90); } while (used.has(n)); return n; }
  function cmClamp(p, R) { const d = Math.hypot(p.x, p.y), m = R - CM.HEAD; if (d > m && d > 0) { p.x *= m / d; p.y *= m / d; } }
  function cmSee(from, id) { // 0 看不到，1 看得到人（号码模糊），2 看得清号码
    const a = cm.pos[from], b = cm.pos[id]; if (!a || !b) return 0;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (cmInBush(b) && d > CM.BUSH_SEE) return 0;
    return d <= CM.SEE ? 2 : 1;
  }
  function cmStop() { if (!cm) return; cancelAnimationFrame(cm.raf); window.removeEventListener('keydown', cm.kd); window.removeEventListener('keyup', cm.ku); cmCamOff(); cm = null; }
  function cmSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (cm && cm.key === key) return cm; cmStop();
    const rnd = cmRng(g.seed), bushes = [];
    for (let i = 0; i < 300 && bushes.length < 9; i++) {
      const a = rnd() * Math.PI * 2, rr = 120 + rnd() * 450, b = { x: Math.cos(a) * rr, y: Math.sin(a) * rr, r: 55 + rnd() * 35 };
      if (bushes.every(o => Math.hypot(o.x - b.x, o.y - b.y) > o.r + b.r + 40)) { b.blobs = Array.from({ length: 6 }, () => [(rnd() - 0.5) * b.r * 1.1, (rnd() - 0.5) * b.r * 1.1, b.r * (0.3 + rnd() * 0.25)]); bushes.push(b); }
    }
    cm = { key, canvas: document.createElement('canvas'), pos: {}, my: { joy: null }, keys: {}, face: {}, typed: '', cd: 0, last: performance.now(), sendT: 0, sentK: '', snapT: 0, bots: {}, bushes, video: null, stream: null, camOn: store.get('pg.cam', true) !== false, snapCv: document.createElement('canvas') };
    const off = rnd() * Math.PI * 2;
    g.ids.forEach((id, i) => { const a = off + (i / g.ids.length) * Math.PI * 2, x = Math.cos(a) * 430, y = Math.sin(a) * 430; cm.pos[id] = { x, y, tx: x, ty: y }; });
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
      if (run) { p.x += dx * CM.SPD * dt; p.y += dy * CM.SPD * dt; cmClamp(p, R); p.tx = p.x; p.ty = p.y; }
      const k = Math.round(p.x) + ':' + Math.round(p.y); if (k !== cm.sentK || now - cm.sendT > 700) { cm.sentK = k; cm.sendT = now; bcast({ t: 'fm', id: me.id, x: Math.round(p.x), y: Math.round(p.y) }); }
      if (now - cm.snapT > (p2pAll() ? 160 : 1100)) { cm.snapT = now; const i = cm.camOn ? cmSnap() : null; if (i) bcast({ t: 'fc', id: me.id, i }); }
    } else if (cm.stream) cmCamOff(); // 死了就关镜头
    if (role === 'host' && run) cmBots(G, dt, R, now);
    for (const [id, q] of Object.entries(cm.pos)) if (id !== me.id && !(role === 'host' && isBot(id))) { const a = Math.min(1, dt * 10); q.x += (q.tx - q.x) * a; q.y += (q.ty - q.y) * a; }
    cmDraw(G, el, R);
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
      p.x += (dx / l) * sp * dt; p.y += (dy / l) * sp * dt; cmClamp(p, R); p.tx = p.x; p.ty = p.y;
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
      const alive = g.ids.filter(id => !g.dead[id]);
      if (alive.length <= 1) { g.ph = 'over'; g.rank = [...alive, ...g.ids.filter(id => g.dead[id]).sort((x, y) => g.dead[y] - g.dead[x])]; award(st, g.rank); }
    });
  }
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
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '800 14px sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(`还剩 ${alive.length} 人`, 10, 10); if (meIn) ctx.fillText(`🔪 ${G.kills[me.id] || 0}`, 10, 30);
    if (follow && cmInBush(mp)) { ctx.fillStyle = '#9be89b'; ctx.fillText('🌿 你在草丛里', 10, 50); }
    if (meIn && Date.now() < cm.cd) { const q = (cm.cd - Date.now()) / CM.CD; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(W / 2 - 60, 12, 120, 10); ctx.fillStyle = '#ff5e57'; ctx.fillRect(W / 2 - 60, 12, 120 * q, 10); }
    if (!meIn && G.ph === 'play') {
      const t = dead[me.id] ? `💀 你被 ${pname(G.killer[me.id])} 杀了 · 现在看全场` : '👀 你在旁边看全场';
      ctx.font = '800 14px sans-serif'; const tw = ctx.measureText(t).width + 20; ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(W / 2 - tw / 2, H - 40, tw, 28); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, W / 2, H - 26);
    }
    if (el < 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 80px sans-serif'; ctx.fillStyle = '#f6e2a8'; ctx.fillText(Math.ceil(-el), W / 2, H / 2); }
  }
  GAMES.cam = {
    icon: '📸', name: '镜头大逃杀', sub: '真的脸上地图，看到号码就开枪',
    how: '大家开前置镜头，你的脸变成地图上会走的圆头，头上顶一个号码（自己看不到自己的）。走近才看得清别人的号码，按他的两位数号码就把他杀掉；按错要等 2.5 秒。杀了人你的号码会换。草丛里可以躲，红圈会越来越小，最后活着的赢。边玩边喊：「47 在草丛！」',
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
          const s = cmSetup(V), cv = $('#cmcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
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
