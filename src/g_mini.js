  // ═════════ 🎪 派对小游戏：6 种新的小比赛 + 公布成绩的戏 ═════════
  // 引擎（倒数、交成绩、算分）在 app.js 的 GAMES.mini；这里是每一种怎样玩、怎样画。
  // 每一种都在自己手机上计时。题目（悬崖多远、大便怎样掉、老板讲什么）用同一颗种子，大家一样，才公平、才可以一起喊。
  // MGX[种类] = { init(d, now), tick(d, now, dt), draw(x, W, H, d, now)（有 = 画布）, dom(box, d)（没有画布的）, down / move / up(d, px, py, W, H) }
  Object.assign(MINI, {
    shake: { icon: '🥤', name: '摇可乐', how: '6 秒内拼命摇手机！不能摇就左右左右一直按。', max: 7, intro: 4200, hi: 1, fmt: v => '喷 ' + (v / 5).toFixed(1) + ' 米', bot: () => 30 + Math.floor(Math.random() * 30), worst: 0, bad: v => v < 1, live: n => (n / 5).toFixed(1) + ' 米', bl: (T, el) => Math.floor(T * clamp(el / 6000, 0, 1)) },
    brake: { icon: '🛒', name: '悬崖刹车', how: '按住 = 往前冲，放手 = 刹车。只有一次！越靠近悬崖越好，掉下去 0 分。', max: 12, low: true, fmt: v => (v >= 9000 ? '掉下去了' : v >= 900 ? '没有出发' : '差 ' + (+v).toFixed(2) + ' 米'), bot: () => (Math.random() < 0.25 ? 9999 : 0.4 + Math.random() * 9), worst: 9999, bad: v => v >= 900, live: n => ['还没冲', '冲啊…', '停住了', '啊——！'][n] || '还没冲', bl: (T, el) => (el < 700 ? 0 : el < 3800 ? 1 : T >= 9000 ? 3 : 2) },
    simon: { icon: '🫡', name: '老板说', how: '老板叫你按才可以按！叫你不要按就忍住。看清楚字，颜色会骗你。', max: 13, hi: 1, fmt: v => v + ' 分', bot: () => 6 + Math.floor(Math.random() * 10), worst: 0, bad: v => v < 1, live: n => n + ' 分', bl: (T, el) => Math.floor(T * clamp(el / 11000, 0, 1)) },
    poop: { icon: '💩', name: '躲大便', how: '手指左右拉，你就跟着跑。越掉越快，看谁撑最久。', max: 17, fmt: v => (v >= 15 ? '全部躲过！' : (+v).toFixed(1) + ' 秒'), bot: () => Math.round((4 + Math.random() * 10) * 10) / 10, worst: 0, bad: v => v <= 0, live: n => (n < 0 ? '中了 💩' : n + ' 秒'), bl: (T, el) => (el / 1000 >= T ? -1 : Math.floor(el / 1000)) },
    stir: { icon: '🍳', name: '炒粿条', how: '手指在锅里一直画圈圈，7 秒内转越多圈越好！', max: 8, hi: 1, fmt: v => (+v).toFixed(1) + ' 圈', bot: () => Math.round((8 + Math.random() * 10) * 10) / 10, worst: 0, bad: v => v < 0.5, live: n => n + ' 圈', bl: (T, el) => Math.floor(T * clamp(el / 7000, 0, 1)) },
    odd: { icon: '🔍', name: '找不同', how: '只有一个不一样，快点它！点错会扣。10 秒内找越多越好。', max: 11, hi: 1, fmt: v => v + ' 个', bot: () => 4 + Math.floor(Math.random() * 7), worst: 0, bad: v => v < 1, live: n => n + ' 个', bl: (T, el) => Math.floor(T * clamp(el / 10000, 0, 1)) },
  });
  const mgSeed = () => { const g = S && S.g; return rng32(((g && g.t0) || 1) % 1e9 + ((g && g.idx) || 0) * 7919); }; // 大家算出来一样
  const mgMe = (x, px, py, h, o) => chx2(x, me.id, px, py, h, { wk: 1, nb: 1, ...o });
  const mgText = (x, s, px, py, size, col = '#fff', w = 900) => { x.font = `${w} ${Math.round(size)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = Math.max(3, size * 0.16); x.strokeStyle = 'rgba(10,16,40,.75)'; x.strokeText(s, px, py); x.fillStyle = col; x.fillText(s, px, py); };
  // 不会动的背景、锅、一直重复的 emoji：画一次存起来，每格只搬。换了大小才重画；这一场结束就放掉（M.off）
  const mgLay = (x, k, W, H, l, t, w, h, op, f) => { const L = mg.ly || (mg.ly = {}), r = x.getTransform().a, z = W + 'x' + H + 'x' + r; let o = L[k]; if (!o || o.z !== z) { if (o) o.c.width = o.c.height = 1; const X = Math.max(0, Math.floor(l * r)), Y = Math.max(0, Math.floor(t * r)), c = document.createElement('canvas'); c.width = Math.max(1, Math.min(Math.round(W * r), Math.ceil((l + w) * r)) - X); c.height = Math.max(1, Math.min(Math.round(H * r), Math.ceil((t + h) * r)) - Y); const q = c.getContext('2d', { alpha: !op }); q.setTransform(r, 0, 0, r, -X, -Y); f(q); o = L[k] = { c, z, X, Y }; } x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(o.c, o.X, o.Y); x.restore(); };
  const mgEmo = (x, s, size, px, py) => { const L = mg.ly || (mg.ly = {}), r = Math.min(2, window.devicePixelRatio || 1), k = 'e' + s + size + '|' + r; let o = L[k]; if (!o) { const c = document.createElement('canvas'), n = Math.ceil(size * 1.5 * r); c.width = c.height = n; const q = c.getContext('2d'); q.setTransform(r, 0, 0, r, n / 2, n / 2); q.font = `${size}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText(s, 0, 0); o = L[k] = { c, w: n / r }; } x.drawImage(o.c, px - o.w / 2, py - o.w / 2, o.w, o.w); };
  const mgBarT = (x, W, k, col = '#ffd23c') => { x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, 0, W, 6); x.fillStyle = k < 0.25 ? '#ff6b5c' : col; x.fillRect(0, 0, W * clamp(k, 0, 1), 6); }; // 最上面：还剩多少时间

  // ── 🥤 摇可乐：真的摇（加速度越大加越多）；没有感应就左右轮流按。哪一样先动就只算那一样，不可以两样一起
  let mgMoOn = false;
  function mgMotion(e) {
    if (!mg || mg.type !== 'shake' || mg.ph !== 'play') return; const d = mg.d, a = e.acceleration, g = e.accelerationIncludingGravity; if (d.src === 'tap') return;
    const m = a && a.x != null ? Math.hypot(a.x, a.y, a.z) : g && g.x != null ? Math.abs(Math.hypot(g.x, g.y, g.z) - 9.8) : 0, now = performance.now(), dt = Math.min(0.1, (now - (d.mt || now)) / 1000); d.mt = now;
    if (m < 7) return; d.raw = (d.raw || 0) + clamp((m - 5) / 20, 0, 1) * 12 * dt; if (d.raw > 2) { d.src = 'mo'; d.n = Math.floor(d.raw); d.hit = now; }
  }
  const MGX = {
    shake: {
      init(d, now) { d.end = now + 6000; d.n = 0; d.side = 0; d.at = 0; if (!mgMoOn) { mgMoOn = true; window.addEventListener('devicemotion', mgMotion); } },
      tick(d, now) { if (!d.boom && now >= d.end) { d.boom = now; if (d.n > 0) { sfx.whoosh(); sfx.boom(); fx.vib([60, 40, 160]); } else sfx.err(); } if (d.boom && now - d.boom > 1100) mgFinish(d.n); if (!d.boom && d.n && d.n !== d.sn) { d.sn = d.n; if (d.n % 2 === 0) sfx.tap(); } },
      tap(d, k) { const now = performance.now(); if (d.boom || d.src === 'mo' || k !== d.side || now - d.at < 60) return false; d.src = 'tap'; d.side ^= 1; d.at = d.hit = now; d.n++; fx.vib(8); return true; },
      draw(x, W, H, d, now) {
        const k = clamp(d.n / 60, 0, 1), sh = now - (d.hit || 0) < 160 && !d.boom, cy = H * 0.94, h = Math.min(H * 0.62, W * 0.95), w = h * 0.34, cx = W / 2 + (sh ? Math.sin(now / 13) * 9 : 0);
        const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#ffb347'); bg.addColorStop(1, '#e2574c'); x.fillStyle = bg; x.fillRect(0, 0, W, H); x.save(); x.translate(W / 2, H * 0.5); x.rotate(now / 9000); x.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 10; i++) { x.rotate(Math.PI / 5); x.beginPath(); x.moveTo(0, 0); x.lineTo(H + W, -60); x.lineTo(H + W, 60); x.fill(); } x.restore();
        const sp = d.boom ? clamp((now - d.boom) / 700, 0, 1) : 0, jet = sp * (0.15 + k * 0.85) * (cy - h) * (1 - Math.max(0, (now - d.boom - 800) / 1500 || 0));
        x.save(); x.translate(cx, cy); x.rotate(sh ? Math.sin(now / 17) * 0.13 : 0);
        if (d.boom && d.n) { x.fillStyle = '#fff3dd'; for (let i = 0; i < 26; i++) { const u = ((i * 0.37 + now / 420) % 1), r = 6 + u * 20 * (0.5 + k); x.globalAlpha = 1 - u * 0.6; x.beginPath(); x.arc(Math.sin(i * 7.3) * u * w * (0.7 + k), -h - jet * (1 - (1 - u) * (1 - u)) + u * u * 30, r, 0, 7); x.fill(); } x.globalAlpha = 1; }
        const g2 = x.createLinearGradient(-w / 2, 0, w / 2, 0); g2.addColorStop(0, '#4a1710'); g2.addColorStop(0.3, '#8a3a22'); g2.addColorStop(0.55, '#5d2014'); g2.addColorStop(1, '#2c0b07'); const body = () => { x.beginPath(); x.moveTo(-w * 0.17, -h); x.lineTo(w * 0.17, -h); x.lineTo(w * 0.18, -h * 0.86); x.bezierCurveTo(w * 0.22, -h * 0.72, w * 0.5, -h * 0.7, w * 0.5, -h * 0.55); x.lineTo(w * 0.44, -h * 0.3); x.lineTo(w * 0.5, -h * 0.05); x.quadraticCurveTo(w * 0.5, 0, w * 0.38, 0); x.lineTo(-w * 0.38, 0); x.quadraticCurveTo(-w * 0.5, 0, -w * 0.5, -h * 0.05); x.lineTo(-w * 0.44, -h * 0.3); x.lineTo(-w * 0.5, -h * 0.55); x.bezierCurveTo(-w * 0.5, -h * 0.7, -w * 0.22, -h * 0.72, -w * 0.18, -h * 0.86); x.closePath(); };
        x.fillStyle = 'rgba(40,10,10,.3)'; x.beginPath(); x.ellipse(0, 2, w * 0.7, 9, 0, 0, 7); x.fill(); body(); x.fillStyle = g2; x.fill(); x.save(); body(); x.clip(); x.fillStyle = '#ffe9c9'; const fh = h * (0.04 + 0.5 * k); x.fillRect(-w, -h, w * 2, fh + Math.sin(now / 60) * 2); for (let i = 0; i < 12; i++) { const u = (i * 0.31 + now / (1500 - k * 900)) % 1; x.globalAlpha = 0.5; x.beginPath(); x.arc(Math.sin(i * 5.1) * w * 0.36, -u * h * 0.8, 2 + (i % 3) * 1.6, 0, 7); x.fill(); } x.globalAlpha = 1; x.fillStyle = '#e23b32'; x.fillRect(-w, -h * 0.52, w * 2, h * 0.24); x.fillStyle = '#fff'; x.font = `italic 900 ${Math.round(w * 0.3)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('可乐', 0, -h * 0.4); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(-w * 0.36, -h, w * 0.1, h); x.restore();
        if (!d.boom) { x.fillStyle = '#d92b2b'; x.beginPath(); x.roundRect(-w * 0.22, -h - w * 0.16, w * 0.44, w * 0.2, 5); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-w * 0.18, -h - w * 0.13, w * 0.08, w * 0.14); } x.restore();
        if (!d.boom) mgBarT(x, W, (d.end - now) / 6000); const big = 1 + Math.max(0, 0.25 - (now - (d.hit || 0)) / 600); mgText(x, d.boom ? (d.n ? `喷 ${(d.n / 5).toFixed(1)} 米！` : '没有摇…') : d.n ? '气 ' + Math.round(k * 100) + '%' : '摇！摇！摇！', W / 2, Math.max(28, H * 0.09), Math.min(38, H * 0.13) * big, d.boom ? '#fff' : '#fff6c9');
      },
      over: d => `<div class="mg-shk ${d.src === 'mo' ? 'off' : ''}"><button class="nohold" data-shk="0">👈 左</button><button class="nohold" data-shk="1">右 👉</button></div>`,
    },
    // ── 🛒 悬崖刹车：坐在超市的推车上冲
    brake: {
      init(d) { const r = mgSeed(); d.D = 1500 + r() * 1100; d.s = 0; d.v = 0; d.go = 0; d.st = 0; d.lv = 0; d.t0 = performance.now(); d.sp = []; },
      tick(d, now, dt) {
        if (d.st === 0) { if (d.on) { d.st = 1; d.lv = 1; sfx.whoosh(); } else if (now - d.t0 > 5000) return mgFinish(999); else return; }
        for (let h = dt; h > 0; h -= 0.02) { const q = Math.min(h, 0.02); if (d.st === 1) d.v = Math.min(820, d.v + 460 * q); else if (d.st === 2) d.v = Math.max(0, d.v - 640 * q); if (d.st < 3) d.s += d.v * q; }
        if (d.st === 1 && !d.on) { d.st = 2; d.bk = now; sfx.rope(); fx.vib(30); }
        if (d.st < 3 && d.s >= d.D) { d.st = 4; d.at = now; d.lv = 3; sfx.die(); fx.vib([80, 40, 200]); fx.shake('#mgbox'); }
        if (d.st === 2 && d.v <= 0) { d.st = 3; d.at = now; d.lv = 2; d.val = Math.round((d.D - d.s) / 40 * 100) / 100; d.val < 2 ? sfx.big() : sfx.ok(); }
        if (d.st === 3 && now - d.at > 1300) mgFinish(d.val); if (d.st === 4 && now - d.at > 1500) mgFinish(9999);
      },
      down(d) { if (d.st === 0) d.on = true; }, up(d) { d.on = false; },
      draw(x, W, H, d, now) {
        const sc = W / (430 + clamp(d.v / 820, 0, 1) * 190), gy = H * 0.74, cam = d.s - 120, X = u => (u - cam) * sc, ch = Math.min(104 * sc, H * 0.36), k = ch / 104, fall = d.st === 4 ? (now - d.at) / 1000 : 0;
        const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#58b7f5'); bg.addColorStop(0.7, '#cdeeff'); bg.addColorStop(1, '#9fd8f5'); x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = '#fff6d0'; x.beginPath(); x.arc(W * 0.82, H * 0.16, 24, 0, 7); x.fill();
        for (const [p, c, hh, wd] of [[0.12, '#9cd3c4', 0.34, 340], [0.3, '#6fbf8b', 0.22, 230]]) { x.fillStyle = c; const o = (cam * p) % wd; for (let i = -1; i * wd * sc < W + wd * sc; i++) { x.beginPath(); x.ellipse((i * wd - o + wd / 2) * sc, gy + 6, wd * 0.62 * sc, H * hh, 0, Math.PI, 0); x.fill(); } }
        x.fillStyle = '#2f86c9'; x.fillRect(0, H * 0.93, W, H * 0.07); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 9; i++) x.fillRect(((i * 61 + now / 30) % (W + 60)) - 40, H * 0.945 + (i % 3) * 4, 26, 2);
        const ex = X(d.D), gw = Math.min(W + 40, ex); if (ex > -40) { const rk = x.createLinearGradient(0, gy, 0, H); rk.addColorStop(0, '#b77a48'); rk.addColorStop(1, '#6d4327'); x.fillStyle = rk; x.beginPath(); x.moveTo(-20, gy); x.lineTo(gw, gy); x.lineTo(gw - 10 * sc, gy + 34 * sc); x.lineTo(gw - 2 * sc, gy + 70 * sc); x.lineTo(gw - 22 * sc, H + 10); x.lineTo(-20, H + 10); x.fill(); x.fillStyle = '#5cbf52'; x.beginPath(); x.roundRect(-20, gy - 4, gw + 20, 13 * Math.min(sc, 1.3), 6); x.fill(); x.fillStyle = 'rgba(255,255,255,.28)'; for (let u = Math.floor(cam / 70) * 70; X(u) < gw; u += 70) if (u > -200) x.fillRect(X(u), gy + 2, 30 * sc, 3); }
        { const r0 = Math.floor(cam / 90); for (let i = r0; X(i * 90) < gw + 20; i++) { const q = ((i * 7919) % 97 + 97) % 97, u = X(i * 90 + q * 0.6), yy = gy + 22 * sc + (q % 5) / 5 * (H - gy - 40 * sc); if (u > gw - 40 * sc || yy > H - 8) continue; x.fillStyle = q % 3 ? 'rgba(60,32,16,.35)' : 'rgba(255,226,180,.28)'; x.beginPath(); x.ellipse(u, yy, (6 + q % 9) * sc, (4 + q % 6) * sc, 0, 0, 7); x.fill(); if (q % 11 === 0) { x.font = `${Math.round(20 * sc)}px sans-serif`; x.textAlign = 'center'; x.globalAlpha = 0.75; x.fillStyle = '#fff'; x.fillText('🦴', u + 26 * sc, yy + 6); x.globalAlpha = 1; } } }
        for (const m of [30, 20, 10]) { const u = d.D - m * 40; if (X(u) > -60 && X(u) < W + 60) { x.fillStyle = '#7a4d2b'; x.fillRect(X(u) - 2, gy - 52 * k, 5, 52 * k); x.fillStyle = m > 10 ? '#fff' : '#ffd23c'; x.beginPath(); x.roundRect(X(u) - 25 * k, gy - 78 * k, 52 * k, 30 * k, 6); x.fill(); x.fillStyle = '#7d1712'; x.font = `900 ${Math.round(15 * k)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(m + ' 米', X(u), gy - 62 * k); } }
        if (ex < W + 60 && ex > -60) { x.font = `${Math.round(34 * k)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText('⚠️', ex - 20 * k, gy - 4); }
        if (d.v > 300 && d.st < 3) { x.strokeStyle = `rgba(255,255,255,${clamp((d.v - 300) / 700, 0, 0.7)})`; x.lineWidth = 3; for (let i = 0; i < 8; i++) { const yy = H * 0.14 + i * H * 0.065, u = ((i * 137 - now * 0.9) % (W + 120) + W + 120) % (W + 120) - 60; x.beginPath(); x.moveTo(u, yy); x.lineTo(u + 50, yy); x.stroke(); } }
        if (d.st === 2 && d.v > 40) { for (let i = 0; i < 4; i++) d.sp.push([d.s - 26 + Math.random() * 10, 0, -60 - Math.random() * 160, 60 + Math.random() * 120, now]); } d.sp = d.sp.filter(p => now - p[4] < 380); x.fillStyle = '#ffd23c'; for (const p of d.sp) { const t = (now - p[4]) / 1000; x.fillRect(X(p[0] + p[2] * t), gy - (p[3] * t - 300 * t * t) * sc - 3, 4, 4); }
        const px = X(d.s) - 34 * k + (fall ? fall * 170 * sc : 0), py = gy - 2 + (fall ? (-90 * fall + 520 * fall * fall) * sc : Math.abs(Math.sin(d.s / 26)) * -2 * k), tilt = fall ? fall * 3 : d.st === 2 && d.v > 0 ? 0.13 : d.st === 1 ? -0.07 : 0;
        x.save(); x.translate(px, py); x.rotate(tilt); mgMe(x, 0, -18 * k, ch, { anim: d.st === 4 ? 'fall' : d.st === 3 ? 'cheer' : d.st === 1 ? 'cheer' : 'drive', t: now / 1000, view: 'side', mood: d.st === 4 || d.st === 2 ? 'scared' : 'happy', shadow: false });
        x.strokeStyle = '#dfe7f2'; x.lineWidth = 3 * k; x.lineJoin = 'round'; x.fillStyle = 'rgba(120,140,180,.35)'; x.beginPath(); x.moveTo(-34 * k, -52 * k); x.lineTo(36 * k, -46 * k); x.lineTo(28 * k, -16 * k); x.lineTo(-26 * k, -16 * k); x.closePath(); x.fill(); x.stroke(); x.lineWidth = 1.6 * k; x.beginPath(); for (let i = 1; i < 6; i++) { x.moveTo((-34 + i * 11.6) * k, -51 * k); x.lineTo((-26 + i * 9) * k, -16 * k); } for (const yy of [-28, -39]) { x.moveTo(-31 * k, yy * k); x.lineTo(33 * k, yy * k); } x.stroke(); x.strokeStyle = '#e23b32'; x.lineWidth = 5 * k; x.beginPath(); x.moveTo(-34 * k, -52 * k); x.lineTo(-44 * k, -58 * k); x.stroke();
        for (const wx of [-20, 22]) { x.save(); x.translate(wx * k, -7 * k); x.rotate(d.s / 9); x.fillStyle = '#25304d'; x.beginPath(); x.arc(0, 0, 8 * k, 0, 7); x.fill(); x.fillStyle = '#c9d4e8'; x.fillRect(-1.5 * k, -7 * k, 3 * k, 14 * k); x.restore(); } x.restore();
        const s = Math.min(34, H * 0.12); if (d.st === 0) { mgText(x, '按住往前冲', W / 2, H * 0.2, s, '#ffe98a'); mgText(x, '放手就刹车（只有一次）', W / 2, H * 0.2 + s * 1.1, s * 0.5); } else if (d.st === 1) mgText(x, '放手！？', W / 2, H * 0.18, s * (1 + Math.sin(now / 90) * 0.06), d.v > 600 ? '#ff8a7a' : '#fff'); else if (d.st === 2) mgText(x, '吱————', W / 2, H * 0.18, s, '#ffe98a'); else if (d.st === 3) mgText(x, `还差 ${d.val.toFixed(2)} 米${d.val < 2 ? '！！' : ''}`, W / 2, H * 0.2, s * 1.1, d.val < 2 ? '#8dffb0' : '#fff'); else if (d.st === 4) mgText(x, '啊————！', W / 2, H * 0.2, s * 1.3, '#ff8a7a');
      },
    },
    // ── 💩 躲大便：五条路，每一排一定有一个洞
    poop: {
      init(d, now) { const r = mgSeed(); d.t0 = now; d.x = 0.5; d.tx = 0.5; d.sec = 0; d.rows = []; let t = 0.5, gap = 2; for (let i = 0; t < 15; i++) { const lv = t / 15, n = t < 3 ? 2 : t < 8 ? 3 : 4; gap = clamp(gap + Math.round((r() - 0.5) * 4), 0, 4); const c = [0, 1, 2, 3, 4].filter(k => k !== gap); while (c.length > n) c.splice(Math.floor(r() * c.length), 1); d.rows.push({ t, f: 1.55 - lv * 0.72, c }); t += 0.95 - lv * 0.45; } },
      tick(d, now, dt) {
        const t = (now - d.t0) / 1000; if (d.dead) { if (now - d.dead > 1200) mgFinish(d.val); return; } const s = Math.floor(t); if (s !== d.sec) { d.sec = s; if (s > 9) sfx.tick(); }
        const st = 1.9 * dt; d.dir = d.tx - d.x; d.x += clamp(d.tx - d.x, -st, st);
        for (const r of d.rows) { const y = (t - r.t) / r.f; if (y > 0.84 && y < 0.97) { for (const c of r.c) if (Math.abs((c + 0.5) / 5 - d.x) < 0.115) { d.dead = now; d.val = Math.round(t * 10) / 10; d.sec = -1; sfx.fart(); sfx.hit(); fx.shake('#mgbox'); fx.vib([120, 40, 120]); return; } } else if (y >= 0.97 && !r.ok) { r.ok = 1; d.ps = now; sfx.pop(); } }
        if (t >= 15) { d.dead = now - 300; d.win = 1; d.val = 15; sfx.big(); }
      },
      down(d, px, py, W) { this.move(d, px, py, W); }, move(d, px, py, W) { const w = Math.min(W, 440); d.tx = clamp((px - (W - w) / 2) / w, 0.06, 0.94); }, key(d, k) { d.tx = clamp(d.tx + k * 0.2, 0.06, 0.94); },
      draw(x, W, H, d, now) {
        const w = Math.min(W, 440), x0 = (W - w) / 2, t = (now - d.t0) / 1000, gy = H * 0.93, ch = Math.min(100, H * 0.34), ps = Math.min(w / 5.4, H * 0.24);
        mgLay(x, 'bg', W, H, 0, 0, W, H, 1, x => { const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a2a78'); bg.addColorStop(0.6, '#a14d8f'); bg.addColorStop(1, '#ff9a6b'); x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(30,18,66,.55)'; for (let i = 0; i < 9; i++) { const bw = W / 8, bh = H * (0.25 + ((i * 37) % 20) / 60); x.fillRect(i * bw - 6, gy - bh, bw - 8, bh); } x.fillStyle = 'rgba(255,224,130,.5)'; for (let i = 0; i < 26; i++) x.fillRect(((i * 53) % 100) / 100 * W, gy - H * 0.06 - ((i * 29) % 100) / 100 * H * 0.28, 5, 7);
        x.fillStyle = '#4a3767'; x.fillRect(0, gy - 4, W, H); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(x0, gy - 4, w, 3); if (W > w + 4) { x.fillStyle = 'rgba(16,10,40,.55)'; x.fillRect(0, 0, x0, H); x.fillRect(x0 + w, 0, x0, H); } });
        for (const r of d.rows) { const y = (Math.min(t, d.dead && !d.win ? (d.dead - d.t0) / 1000 : 99) - r.t) / r.f; if (y < -0.16 || y > 1.06) continue; for (const c of r.c) { const px = x0 + (c + 0.5) / 5 * w; if (y > 0.35) { x.fillStyle = `rgba(20,8,40,${0.45 * clamp(y, 0, 1)})`; x.beginPath(); x.ellipse(px, gy + 2, ps * 0.4 * y, 5, 0, 0, 7); x.fill(); } x.save(); x.translate(px, y * gy - ps * 0.2); x.rotate(Math.sin(now / 130 + c * 2) * 0.16); mgEmo(x, '💩', Math.round(ps), 0, 0); x.restore(); } }
        const mv = Math.abs(d.dir || 0) > 0.02 && !d.dead; mgMe(x, x0 + d.x * w, gy + 2, ch, { anim: d.dead ? (d.win ? 'cheer' : 'ko') : mv ? 'run' : 'idle', t: d.dead && !d.win ? (now - d.dead) / 1000 : now / 1000, view: mv ? 'side' : 'front', dir: d.dir < 0 ? -1 : 1, mood: d.dead && !d.win ? 'ko' : undefined }); if (d.dead && !d.win) { x.font = `${Math.round(ps * 0.8)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('💩', x0 + d.x * w, gy - ch * 0.62); }
        mgText(x, d.dead ? (d.win ? '全部躲过！' : '中了！💩') : t.toFixed(1), W / 2, Math.max(26, H * 0.09), Math.min(40, H * 0.14), d.dead && !d.win ? '#ffb199' : '#fff');
      },
    },
    // ── 🍳 炒粿条：手指画圈
    stir: {
      init(d, now) { d.end = now + 7000; d.sum = 0; d.n = 0; d.w = 0; d.a = 0; d.fly = []; d.nd = Array.from({ length: 34 }, (_, i) => [Math.random() * 6.28, 0.2 + Math.random() * 0.62, i % 5]); },
      tick(d, now, dt) { d.w *= Math.pow(0.12, dt); d.a += d.w * dt; const n = Math.abs(d.sum) / (Math.PI * 2); if (Math.floor(n) > d.n) { d.n = Math.floor(n); sfx.rope(); fx.vib(12); } if (Math.abs(d.w) > 9 && Math.random() < dt * 16) d.fly.push([Math.random() * 6.28, now, Math.floor(Math.random() * 5)]); d.fly = d.fly.filter(f => now - f[1] < 700); if (now >= d.end) mgFinish(Math.round(n * 10) / 10); },
      down(d, px, py, W, H) { d.p = Math.atan2(py - H * 0.56, px - W / 2); }, up(d) { d.p = null; },
      move(d, px, py, W, H) { if (d.p == null) return; const dx = px - W / 2, dy = py - H * 0.56, a = Math.atan2(dy, dx); if (Math.hypot(dx, dy) < 22) { d.p = a; return; } /* 太靠近中间：抖一抖就算一圈，不算 */ const q = ftWrap(a - d.p); d.p = a; if (Math.abs(q) > 2) return; d.sum += q; d.w = clamp(d.w + q * 1.6, -26, 26); },
      draw(x, W, H, d, now) {
        const R = Math.min(W * 0.4, H * 0.37), cx = W / 2, cy = H * 0.56, sp = clamp(Math.abs(d.w) / 18, 0, 1), ch = Math.min(120, H * 0.36);
        mgLay(x, 'bg', W, H, 0, 0, W, H, 1, x => { const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#26305f'); bg.addColorStop(1, '#111733'); x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,190,90,.12)'; x.beginPath(); x.arc(cx, 0, W * 0.6, 0, 7); x.fill(); });
        if (H > 300) mgMe(x, cx, cy - R * 0.72, ch, { anim: sp > 0.25 ? 'cheer' : 'idle', t: now / 1000, view: 'front', mood: sp > 0.5 ? 'happy' : 'focus', shadow: false });
        for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, f = (0.12 + sp * 0.5) * R * (0.7 + 0.3 * Math.sin(now / 60 + i * 2.1)); for (const [m, c] of [[1, '#ff7a2f'], [0.55, '#ffd84a']]) { x.fillStyle = c; x.beginPath(); x.ellipse(cx + Math.cos(a) * (R * 1.02), cy + Math.sin(a) * (R * 0.98) - f * m * 0.5, R * 0.13 * m + 3, f * m, 0, 0, 7); x.fill(); } }
        mgLay(x, 'wok', W, H, cx - R - 2, cy - R - 2, R * 2.5 + 4, R * 2 + 4, 0, x => { x.fillStyle = '#5a3a22'; x.save(); x.translate(cx, cy); x.rotate(0.5); x.beginPath(); x.roundRect(R * 0.9, -11, R * 0.7, 22, 11); x.fill(); x.restore(); const wk = x.createRadialGradient(cx - R * 0.2, cy - R * 0.25, R * 0.1, cx, cy, R); wk.addColorStop(0, '#6d7487'); wk.addColorStop(0.75, '#3a4054'); wk.addColorStop(1, '#8f98ad'); x.fillStyle = wk; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); x.fillStyle = 'rgba(20,14,10,.45)'; x.beginPath(); x.arc(cx, cy, R * 0.86, 0, 7); x.fill(); });
        x.save(); x.translate(cx, cy); x.rotate(d.a); x.lineCap = 'round'; for (const [a, r, k] of d.nd) { const q = r * R * 0.95; x.save(); x.rotate(a); if (k < 3) { x.strokeStyle = ['#e8c078', '#d6a255', '#f3d79b'][k]; x.lineWidth = R * 0.05; x.beginPath(); x.arc(q * 0.4, 0, q * 0.6, -0.7, 0.8); x.stroke(); } else { x.globalAlpha = 0.45; mgEmo(x, k === 3 ? '🦐' : '🥬', Math.round(R * 0.2), q * 0.8, 0); } x.restore(); } x.restore();
        x.fillStyle = 'rgba(20,14,10,.45)'; for (const [a, at, k] of d.fly) { const u = (now - at) / 700; x.font = `${Math.round(R * 0.2)}px sans-serif`; x.textAlign = 'center'; x.fillText(['🦐', '🥬', '🍳', '🌶️', '🦐'][k], cx + Math.cos(a) * R * (0.5 + u), cy + Math.sin(a) * R * 0.5 - Math.sin(u * 3.14) * R * 0.9); }
        if (d.p != null) { x.save(); x.translate(cx + Math.cos(d.p) * R * 0.6, cy + Math.sin(d.p) * R * 0.6); x.rotate(d.p + 0.6); x.fillStyle = '#d9b27a'; x.beginPath(); x.roundRect(0, -5, R * 0.8, 10, 5); x.fill(); x.fillStyle = '#c3cad8'; x.beginPath(); x.roundRect(-R * 0.16, -R * 0.12, R * 0.26, R * 0.24, 7); x.fill(); x.restore(); }
        mgBarT(x, W, (d.end - now) / 7000); mgText(x, (Math.abs(d.sum) / 6.2832).toFixed(1) + ' 圈', W / 2, Math.max(28, H * 0.09), Math.min(38, H * 0.14) * (1 + sp * 0.12), sp > 0.6 ? '#ffb13c' : '#fff'); if (!d.sum) mgText(x, '画圈圈！', cx, cy, R * 0.3, '#ffe98a');
      },
    },
    // ── 🫡 老板说：叫你按才按。老板 = 随便一个朋友
    simon: {
      YES: ['按！', '快按！', '马上按！', '给我按！', '不要不按！', '按啦按啦！'], NO: ['不要按！', '先别按', '等一下…', '谁按谁傻', '按你的头！', '叫你按了吗', '忍住…'],
      init(d, now) { const r = mgSeed(), g = S.g; d.boss = g.ids[Math.floor(r() * g.ids.length)]; d.q = []; let t = now + 250, no = 0; for (let i = 0; i < 10; i++) { const y = no > 1 ? true : i && i < 9 && r() < 0.48 ? false : true, L = y ? this.YES : this.NO, w = 1250 - i * 45; no = y ? 0 : no + 1; let s = L[Math.floor(r() * L.length)]; if (i && d.q[i - 1].s === s) s = L[(L.indexOf(s) + 1) % L.length]; d.q.push({ y, s, a: t, b: t + w, c: Math.floor(r() * 4) }); t += w + 130; } d.n = 0; d.i = -1; },
      tick(d, now) {
        const i = d.q.findIndex(q => now < q.b); if (i < 0) { if (!d.fin) { d.fin = now; this.shut(d, d.i); mgPaint(); } if (now - d.fin > 500) mgFinish(d.n); return; }
        if (i !== d.i && now >= d.q[i].a) { this.shut(d, d.i); d.i = i; d.fb = ''; sfx.pop(); mgPaint(); }
      },
      shut(d, i) { const q = d.q[i]; if (!q || q.done) return; q.done = 1; if (!q.y) { d.n += 1; } else { d.miss = (d.miss || 0) + 1; } },
      hit(d) { const now = performance.now(), q = d.q[d.i]; if (!q || q.done || now < q.a || now >= q.b) return; q.done = 1; if (q.y) { d.n += 2; d.fb = 'ok'; sfx.ok(); fx.vib(15); } else { d.n = Math.max(0, d.n - 2); d.fb = 'no'; sfx.err(); fx.vib([90, 40, 90]); fx.shake('#mgbox'); } mgPaint(); },
      dom(box, d) { const q = d.q[Math.max(0, d.i)], show = d.i >= 0; box.className = 'mg simon ' + (d.fb || ''); box.innerHTML = `<div class="mg-t">第 <b>${Math.max(1, d.i + 1)}</b> / 10 句　<b>${d.n}</b> 分</div><div class="smn-b">${avatar(d.boss, 'lg')}<small>${esc(pname(d.boss))}老板</small><div class="smn-s c${q.c}">${show ? esc(q.s) : '听好了…'}</div></div><button class="smn-k nohold" id="smnK"><i>${d.fb === 'ok' ? '✓' : d.fb === 'no' ? '✗' : '按'}</i></button><p class="smn-f">${d.fb === 'no' ? '叫你不要按！−2' : d.fb === 'ok' ? '听话！+2' : '忍得住也有 1 分'}</p>`; box.onpointerdown = e => { if (e.target.closest('#smnK') && mg.ph === 'play') { e.preventDefault(); this.hit(d); } }; },
    },
    // ── 🔍 找不同：第 4、8 题是找朋友的脸
    odd: {
      P: ['🐶🐺', '🍎🍅', '😺😸', '🌕🌝', '🐸🐲', '🍊🍑', '😂🤣', '🐷🐽', '🚗🚕', '🐔🐤', '😎🤓', '🍋🍌', '🐻🐨', '🥟🥠', '😡🥵', '👻💀'],
      init(d, now) { d.end = now + 10000; d.n = 0; d.k = 0; d.lk = 0; d.r = mgSeed(); d.ps = shuffle(this.P); this.next(d); },
      next(d) { d.k++; const g = S.g, sz = d.k < 3 ? 3 : d.k < 7 ? 4 : 5, hs = g.ids.filter(id => !isBot(id)); d.sz = sz; d.at = Math.floor(d.r() * sz * sz); d.f = null; if (d.k % 4 === 0 && hs.length > 1) { const i = Math.floor(d.r() * hs.length); d.f = [hs[(i + 1) % hs.length], hs[i]]; } d.e = [...d.ps[d.k % d.ps.length]]; if (d.r() < 0.5) d.e.reverse(); },
      tick(d, now) { const e = document.querySelector('#mgbox #mgt'); if (e) e.textContent = Math.max(0, (d.end - now) / 1000).toFixed(1); if (now >= d.end) mgFinish(d.n); },
      hit(d, i) { const now = performance.now(); if (now < d.lk) return; if (i === d.at) { d.n++; sfx.ok(); fx.vib(15); this.next(d); } else { d.n = Math.max(0, d.n - 1); d.lk = now + 450; sfx.err(); fx.shake('#mgbox'); fx.vib(80); } mgPaint(); },
      dom(box, d) { box.className = 'mg odd'; box.innerHTML = `<div class="mg-t">剩 <b id="mgt">${Math.max(0, (d.end - performance.now()) / 1000).toFixed(1)}</b> 秒　找到 <b>${d.n}</b> 个</div>${d.f ? `<div class="odd-q">快！找出 ${esc(pname(d.f[1]))}</div>` : ''}<div class="odd-g" style="--n:${d.sz}">${Array.from({ length: d.sz * d.sz }, (_, i) => `<button class="nohold" data-od="${i}">${d.f ? avatar(d.f[i === d.at ? 1 : 0]) : d.e[i === d.at ? 1 : 0]}</button>`).join('')}</div>`; box.onpointerdown = e => { const b = e.target.closest('[data-od]'); if (!b || mg.ph !== 'play') return; e.preventDefault(); this.hit(d, +b.dataset.od); }; },
    },
  };
  // 画布：一个游戏一张，画面重画也用同一张。手机重画完、手指还按着也不会断（放开听整个窗口的）
  function mgCanvas(box) {
    const X = MGX[mg.type], M = mg, d = mg.d; box.className = 'mg mgcv nohold ' + mg.type; box.innerHTML = X.over ? X.over(d) : '';
    if (!M.cv) {
      M.cv = document.createElement('canvas'); M.last = performance.now();
      const pt = e => { const r = M.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width || 1, r.height || 1]; }, my = () => mg === M && M.ph === 'play';
      M.dn = e => { if (!my() || !M.cv.isConnected) return; if (e.target && e.target.closest && !e.target.closest('#mgbox')) return; const b = e.target && e.target.closest && e.target.closest('[data-shk]'); if (b) { e.preventDefault(); if (X.tap(d, +b.dataset.shk)) document.querySelectorAll('[data-shk]').forEach(z => z.classList.toggle('on', +z.dataset.shk === d.side)); return; } M.pid = e.pointerId; if (X.down) X.down(d, ...pt(e)); };
      M.mv = e => { if (my() && X.move && (M.pid == null || e.pointerId === M.pid) && (X.key || M.pid != null)) X.move(d, ...pt(e)); }; M.uo = e => { if (M.pid != null && e.pointerId !== M.pid) return; M.pid = null; if (mg === M && X.up) X.up(d); };
      M.kd = e => { if (!my()) return; const k = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }[e.key]; if (k && X.key) X.key(d, k); if (k && X.tap) X.tap(d, k > 0 ? 1 : 0); if (e.key === ' ' && !e.repeat && X.down && !X.move) X.down(d, 0, 0, 1, 1); }; M.ku = e => { if (e.key === ' ' && mg === M && X.up && !X.move) X.up(d); };
      M.off = () => { for (const [n, f] of [['pointerdown', M.dn], ['pointermove', M.mv], ['pointerup', M.uo], ['pointercancel', M.uo], ['keydown', M.kd], ['keyup', M.ku]]) window.removeEventListener(n, f); if (mgMoOn) { mgMoOn = false; window.removeEventListener('devicemotion', mgMotion); } /* 摇完就关掉感应，不然一直耗电 */ cancelAnimationFrame(M.raf); for (const k in M.ly || {}) M.ly[k].c.width = M.ly[k].c.height = 1; M.ly = null; };
      for (const [n, f] of [['pointerdown', M.dn], ['pointermove', M.mv], ['pointerup', M.uo], ['pointercancel', M.uo], ['keydown', M.kd], ['keyup', M.ku]]) window.addEventListener(n, f);
      const loop = () => { if (mg !== M) return; if (M.ph === 'done') return; M.raf = requestAnimationFrame(loop); const now = performance.now(); mgXTick(now); if (mg === M && M.ph === 'play') mgDraw(now); }; M.raf = requestAnimationFrame(loop);
    }
    box.insertBefore(M.cv, box.firstChild); box.onpointerdown = e => { if (e.cancelable !== false) e.preventDefault(); }; if (X.tap) document.querySelectorAll('[data-shk]').forEach(z => z.classList.toggle('on', +z.dataset.shk === d.side)); mgDraw(performance.now());
  }
  function mgXTick(now) { const M = mg; if (!M || M.ph !== 'play') return; const X = MGX[M.type]; if (!X) return; const dt = clamp((now - (M.lt || now)) / 1000, 0, 0.12); M.lt = now; X.tick(M.d, now, dt); }
  function mgDraw(now) { // 一格一格画；清楚度最多 2 倍，再多手机会烫
    const c = mg.cv, W = c.clientWidth, H = c.clientHeight; if (!(W > 1 && H > 1)) return; const r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(W * r), h = Math.round(H * r); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); MGX[mg.type].draw(x, W, H, mg.d, now);
    if (mg.type === 'shake' && mg.d.src === 'mo') { const p = document.querySelector('.mg-shk:not(.off)'); if (p) p.classList.add('off'); }
  }

  // ───────── 公布成绩：从最后一名开始翻，第一名最后出来；接着看总分榜谁追过谁 ─────────
  const mgStep = n => (n <= 4 ? 620 : clamp(3000 / n, 240, 620)), mgT1 = n => 450 + n * mgStep(n) + 1500, mgStay = n => mgT1(n) + 4300; // 每一个多快、几时换成总分榜、几时自动下一个
  const mgOld = g => { const o = {}; for (const id of g.ids) o[id] = (g.pts[id] || 0) - ((g.last.find(x => x.id === id) || {}).p || 0); return o; }, mgSort = (g, p) => g.ids.slice().sort((a, b) => (p[b] || 0) - (p[a] || 0));
  function mgScoreHTML(V, g, M) {
    const n = g.last.length, el = fx.t(`mi:${V.code}:${V.gid}:${g.idx}:r`), st = mgStep(n), land = innerWidth > innerHeight && innerHeight < 560, w = g.last[0], win = !M.bad || !M.bad(w.v), ws = g.last.filter(x => !x.r).map(x => pname(x.id)), qe = 450 + (n - 1) * st + 60, x2 = g.idx === g.seq.length - 1 && g.seq.length > 1, D = ms => `animation-delay:${Math.round(ms - el)}ms`;
    if (el < mgT1(n)) { const rh = clamp(Math.floor((innerHeight - (land ? 150 : 440)) / n), 27, 54); return `<div class="mrv">${n > 1 ? `<div class="mrv-q" style="--d:${Math.round(qe - el)}ms">❓<small>第一名是…</small></div>` : ''}<div class="mrv-w" style="${D(qe)}"><canvas data-mrv="${esc(w.id)}"></canvas><b>${!win ? '全部人都没分' : ws.length > 1 ? `🤝 ${esc(ws.slice(0, 3).join('、'))}${ws.length > 3 ? '…' : ''}` : `${M.icon} ${esc(ws[0])}`}</b><small>${win ? esc(M.fmt(w.v)) : '😂'}</small></div><div class="mrv-l" style="--rh:${rh}px">${g.last.map((x, i) => `<div class="mrv-r ${x.id === V.you ? 'me' : ''} ${i === 0 && win ? 'one' : ''}" style="${D(450 + (n - 1 - i) * st)}"><span class="rk">${x.p ? ['🥇', '🥈', '🥉'][x.r != null ? x.r : i] || (x.r != null ? x.r : i) + 1 : '💀'}</span>${avatar(x.id, 'sm')}<span class="nm">${esc(pname(x.id))}</span><em>${esc(M.fmt(x.v))}</em><b>${x.p ? '+' + x.p : '0'}</b></div>`).join('')}</div>${x2 ? '<div class="mrv-x">🔥 最后一场，分数双倍</div>' : ''}</div>`; }
    const o = mgOld(g), A = mgSort(g, o), B = mgSort(g, g.pts), top = Math.max(1, g.pts[B[0]] || 0), cols = land && n > 4 ? 2 : 1, rows = Math.ceil(n / cols), h = clamp(Math.floor((innerHeight - (land ? 160 : 250)) / rows), 30, 72), e2 = Math.max(0, el - mgT1(n)), pos = i => `${Math.floor(i / rows) * 100}%,${(i % rows) * h}px`, D2 = ms => `animation-delay:${Math.round(ms - e2)}ms`, lead = g.idx > 0 && A[0] !== B[0] && (o[A[0]] || 0) !== (o[B[0]] || 0);
    return `<div class="mbd"><h4>${lead ? `👑 ${esc(pname(B[0]))} 抢走第一名！` : `🏆 总分　${esc(pname(B[0]))} 领先`}</h4><div class="mbd-l" style="--c:${cols};height:${rows * h}px">${B.map((id, i) => { const a = A.indexOf(id), up = g.idx ? a - i : 0, p = g.pts[id] || 0; return `<div class="mbd-r ${id === V.you ? 'me' : ''} ${i === 0 ? 'one' : ''}" style="--h:${h}px;--f:${g.idx ? pos(a) : pos(i)};--t:${pos(i)};${D2(700)}"><span class="rk">${i === 0 ? '👑' : i + 1}</span>${avatar(id, 'sm')}<div class="mbd-b"><span class="nm">${esc(pname(id))}${up > 0 ? `<u class="up">▲${up}</u>` : up < 0 ? `<u class="dn">▼${-up}</u>` : ''}</span><i style="--a:${((o[id] || 0) / top * 100).toFixed(1)}%;--b:${(p / top * 100).toFixed(1)}%;${D2(250)}"></i></div><b>${p}</b></div>`; }).join('')}</div></div>`;
  }
  function mgScoreFx(V, g, M) { // 声音、彩纸、换去总分榜；重画几次都只排一次
    const K = `mi:${V.code}:${V.gid}:${g.idx}`, n = g.last.length, st = mgStep(n), el = fx.t(K + ':r'), ok = () => S && S.game === 'mini' && S.phase === 'play' && S.g.ph === 'score' && `${S.gid}:${S.g.idx}` === `${V.gid}:${g.idx}`;
    document.querySelectorAll('[data-mrv]').forEach(c => { if (!(c.clientWidth > 1)) return; const r = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = 180 * r; const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); const a = [x, c.dataset.mrv, 90, 172, 150, { anim: 'cheer', t: 0.25, view: 'front', mood: 'happy' }]; chx2Soon(...a, () => { if (c.isConnected) chx2(...a); }); });
    if (!fx.once(K + ':s')) return; const at = (ms, f) => { if (ms > el - 60) setTimeout(() => { if (ok()) f(); }, Math.max(0, ms - el)); }, i0 = g.last.findIndex(x => x.id === V.you), bad = M.bad && M.bad(g.last[0].v);
    for (let i = n - 1; i > 0; i--) at(450 + (n - 1 - i) * st, () => { g.last[i].p ? sfx.pop() : sfx.fart(0.6); if (i === i0) fx.vib(20); }); at(450 + (n - 2) * st + 250, () => sfx.drum());
    at(450 + (n - 1) * st, () => { if (bad) return sfx.lose(); if (i0 === 0 && n > 1) { sfx.big(); fx.confetti(40); fx.vib([40, 40, 90]); } else sfx.win(); });
    at(mgT1(n), () => render()); at(mgT1(n) + 700, () => { sfx.whoosh(); const o = mgOld(g); if (g.idx && mgSort(g, o)[0] !== mgSort(g, g.pts)[0]) setTimeout(() => ok() && sfx.big(), 500); });
  }
  // 打完：谁拿最多第一、谁最常垫底、谁最后一场冲上来
  function mgAwards(g) {
    const H = g.hist || [], c = f => { const m = {}; H.forEach(h => { const id = f(h); if (id) m[id] = (m[id] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1])[0]; }, out = [], n = g.ids.length; if (n < 2) return out;
    const w = c(h => h.r[0]), l = c(h => h.r[n - 1]), f = c(h => (h.f || [])[0]); if (w && w[1] > 1) out.push(`⚡ ${pname(w[0])} 拿了 ${w[1]} 次第一`); if (g.last) { const A = mgSort(g, mgOld(g)), B = mgSort(g, g.pts), up = g.ids.map(id => [id, A.indexOf(id) - B.indexOf(id)]).sort((a, b) => b[1] - a[1])[0]; if (up[1] > 0) out.push(`🚀 ${pname(up[0])} 最后一场追上 ${up[1]} 名`); }
    if (l && l[1] > 1 && (!w || l[0] !== w[0])) out.push(`🐢 ${pname(l[0])} 垫底 ${l[1]} 次`); if (f && f[1] > 1) out.push(`🤡 ${pname(f[0])} 犯规 ${f[1]} 次`); return out.slice(0, 3);
  }
  // ───────── 自动继续：不用等房主按 ─────────
  const mgCap = (g, M) => ((M.intro || 3200) + (M.max || 12) * 1000 + 8000); // 有人锁了屏、走开：时间到就照现在的算
  function mgHost(g, now) { // 房主的手机当裁判（房主断线，接手的人继续数）
    const M = MINI[g.seq[g.idx]]; if (!g.at) return; const k = g.t0 + ':' + g.idx;
    if (g.ph === 'play' && now - g.at > mgCap(g, M)) ptOnce('mif' + k, () => save(st => { const q = st.g; if (st.game !== 'mini' || q.t0 !== g.t0 || q.idx !== g.idx) return false; return miniScore(st, true); }));
    if (g.ph === 'score' && now - g.at > mgStay(g.last.length) + 400) ptOnce('min' + k, () => GAMES.mini.acts.next(g.idx));
  }
  let mgNxT = 0;
  function mgNext(g) { // 「还有几秒」：每部手机都看得到
    clearInterval(mgNxT); const at = myAt(g.at || rNow()), end = at + mgStay(g.last.length), f = () => { const e = document.querySelector('#mgNx'); if (!e || !S || S.game !== 'mini' || !S.g || S.g.ph !== 'score') { clearInterval(mgNxT); return; } const c = Math.max(0, Math.ceil((end - Date.now()) / 1000)), t = c ? c + ' 秒' : '来了'; if (e.textContent !== t) e.textContent = t; }; f(); mgNxT = setInterval(f, 250);
  }
