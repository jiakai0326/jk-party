  // ═════════ 🎨 look_2：飞飞鸟、切水果、接红包、小恐龙的画面 ═════════
  // 只有画面：规则、判定、分数、网络都在 app.js 原本的地方。背景画一次存成图，每格只搬图 + 画会动的。人物 = 玩家自己选的那个（chx）。
  const lk2L = (key, w, h, draw, op) => bgkLayer('lk2' + key, w, h, 2, draw, op);
  const lk2S = { key: null, sc: 0, bt: 0, up: 0, cuts: [], bomb: 0, air: 0, dead: 0, warm: null, flk: null, flat: 0 };
  const lk2St = () => { const k = az ? az.key : ''; if (lk2S.key !== k) { lk2S.key = k; lk2S.sc = az ? az.s.score : 0; lk2S.bt = 0; lk2S.cuts = []; lk2S.bomb = 0; lk2S.air = 0; lk2S.dead = 0; } return lk2S; };
  // 玩家的头：第一次画好存起来，之后只是搬图。r = 看起来的半径
  function lk2Head(ctx, id, x, y, r, mood = 'ok', rot = 0) {
    let im = bgkFaceIm(id, mood); const d = chxOf(id); if (!im && mood !== 'ok' && (im = bgkFaceIm(id))) mood = 'ok'; // 这个表情还没画好：先用平常的脸
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    if (im) { const o = bgkLayer('lk2h' + (d.vk || d.id) + id + mood, 48, 48, 3, q => bgkFace(q, id, 24, 24, 21, mood)), k = r / 23; ctx.drawImage(o.c, -24 * k, -24 * k, 48 * k, 48 * k); }
    else bgkE(ctx, pcolor(id), 0, 0, r - 1, r - 1, BGK_INK, 2);
    ctx.restore();
  }
  const lk2Em = (e, s) => bgkLayer('lk2e' + e + s, s * 1.3, s * 1.3, 2, (q, w) => { q.font = `${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(e, w / 2, w / 2 + s * 0.04); });
  function lk2E(ctx, e, x, y, s, rot) { const o = lk2Em(e, s); if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(o.c, -o.w / 2, -o.h / 2, o.w, o.h); ctx.restore(); } else ctx.drawImage(o.c, x - o.w / 2, y - o.h / 2, o.w, o.h); }
  // 背景不缩放：照现在画面的大小存一张，每格只是搬像素（缩放大图在手机上很贵）
  const lk2Blit = (ctx, o, x = 0, y = 0) => { const m = ctx.getTransform(); bgkBlit(ctx, o, m.e + x * m.a, m.f + y * m.d, m.a, 1, m.d); };
  const lk2Strip = (ctx, o, off, y) => { const x0 = -(((off % o.w) + o.w) % o.w); lk2Blit(ctx, o, x0, y); if (x0 + o.w < 360) lk2Blit(ctx, o, x0 + o.w - 0.5, y); };

  // ───────── 🍉 切水果：木砧板 ─────────
  function lk2FruitBg(x) {
    const r = rng32(21); x.fillStyle = bgkG(x, 0, 0, 0, 560, 0, '#7a4a2a', 1, '#4a2a18'); x.fillRect(0, 0, 360, 560);
    for (let i = 0; i < 8; i++) { const y = i * 70, c = ['#8a5632', '#7c4c2b', '#925c36', '#744627'][i % 4]; x.fillStyle = bgkG(x, 0, y, 0, y + 70, 0, bgkLt(c, 0.1), 1, bgkDk(c, 0.18)); x.fillRect(0, y, 360, 69);
      for (let k = 0; k < 7; k++) { const gy = y + 6 + r() * 56, a = r() * 200; bgkP(x, null, 'rgba(50,24,10,.22)', 1.4, q => { q.moveTo(a, gy); q.bezierCurveTo(a + 60, gy - 4 + r() * 8, a + 110, gy + 4 - r() * 8, a + 150 + r() * 80, gy); }); }
      x.fillStyle = 'rgba(30,14,6,.55)'; x.fillRect(0, y + 68, 360, 2); x.fillStyle = 'rgba(255,225,170,.10)'; x.fillRect(0, y, 360, 2);
      const kx = 30 + r() * 300; bgkE(x, 'rgba(50,24,10,.35)', kx, y + 30 + r() * 20, 9, 5); bgkE(x, 'rgba(50,24,10,.4)', kx, y + 35, 4, 2); }
    for (let i = 0; i < 9; i++) { const a = 30 + r() * 300, b = 60 + r() * 440, g = r() * 3; bgkL(x, 'rgba(255,235,200,.16)', 1.6, a, b, a + Math.cos(g) * 46, b + Math.sin(g) * 46); }
    for (const [a, c] of [[70, '#ff5a6a'], [250, '#ffa53c'], [170, '#9ad84a']]) { const b = 120 + r() * 320; for (let k = 0; k < 7; k++) bgkE(x, bgkA(c, 0.12), a + (r() - 0.5) * 60, b + (r() - 0.5) * 50, 3 + r() * 9); }
    for (const sx of [0, 346]) { x.fillStyle = bgkG(x, sx, 0, sx + 14, 0, 0, '#3f8f4a', 0.5, '#8fd66a', 1, '#2f6f3a'); x.fillRect(sx, 0, 14, 560); for (let y = 30; y < 560; y += 92) { x.fillStyle = '#245a30'; x.fillRect(sx, y, 14, 3); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(sx, y + 3, 14, 1.5); } }
    const v = x.createRadialGradient(180, 280, 150, 180, 280, 400); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,8,2,.6)'); x.fillStyle = v; x.fillRect(0, 0, 360, 560);
  }
  function lk2Cut(f, dx, dy) { const L = lk2St(), now = performance.now(); if (f.bomb) L.bomb = now; if (L.cuts.length > 14) L.cuts.shift(); L.cuts.push({ e: f.e, x: f.x, y: f.y, vx: f.vx, vy: f.vy, g: Math.atan2(dy, dx), t: now, bomb: f.bomb, c: (f.c && f.c[f.e]) || '#fff' }); }
  function lk2FruitDraw(ctx, s, env) {
    const L = lk2St(), now = env.now, bg = lk2L('fruitbg', 360, 560, lk2FruitBg, 1); lk2Blit(ctx, bg);
    for (const f of s.items) lk2E(ctx, f.e, f.x, f.y, 52, f.r);
    if (L.cuts.length) { L.cuts = L.cuts.filter(c => now - c.t < 520);
      for (const c of L.cuts) { const a = (now - c.t) / 1000;
        if (c.bomb) { bgkHit(ctx, c.x, c.y, 58, a / 0.42, '#ffb03c'); continue; }
        const px = c.x + c.vx * a, py = c.y + c.vy * a + 310 * a * a, o = lk2Em(c.e, 52), nx = -Math.sin(c.g), ny = Math.cos(c.g), d = 5 + a * 90; ctx.globalAlpha = Math.min(1, (0.52 - a) * 5);
        for (const sd of [-1, 1]) { ctx.save(); ctx.translate(px + nx * d * sd, py + ny * d * sd); ctx.rotate(c.g + sd * a * 2.4); ctx.beginPath(); ctx.rect(-36, sd < 0 ? -36 : 0, 72, 36); ctx.clip(); ctx.drawImage(o.c, -o.w / 2, -o.h / 2, o.w, o.h); ctx.fillStyle = c.c; ctx.fillRect(-21, sd < 0 ? -3 : 0, 42, 3); ctx.restore(); }
        ctx.globalAlpha = 1;
        if (a < 0.14) { const k = 1 - a / 0.14, cx = Math.cos(c.g) * 74, cy = Math.sin(c.g) * 74; bgkL(ctx, `rgba(255,255,255,${k})`, 2 + k * 5, c.x - cx, c.y - cy, c.x + cx, c.y + cy); } } }
    if (s.trail.length > 1) { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const n = s.trail.length;
      ctx.strokeStyle = 'rgba(120,220,255,.35)'; ctx.lineWidth = 13; ctx.beginPath(); for (let i = 0; i < n; i++) ctx.lineTo(s.trail[i][0], s.trail[i][1]); ctx.stroke();
      for (let i = 1; i < n; i++) { ctx.strokeStyle = `rgba(255,255,255,${i / n})`; ctx.lineWidth = 2 + (i / n) * 7; ctx.beginPath(); ctx.moveTo(s.trail[i - 1][0], s.trail[i - 1][1]); ctx.lineTo(s.trail[i][0], s.trail[i][1]); ctx.stroke(); } }
    const hurt = now - L.bomb < 800, combo = s.cut >= 3 && env.t - s.cutT < 0.6; lk2Head(ctx, me.id, 38, 522, 21, hurt ? 'hurt' : combo ? 'happy' : 'focus', hurt ? Math.sin(now / 40) * 0.2 : 0);
  }

  // ───────── 🧧 接红包：过年的晚上 ─────────
  function lk2CatchBg(x) {
    const r = rng32(8); x.fillStyle = bgkG(x, 0, 0, 0, 560, 0, '#8a1f1a', 0.55, '#5a1218', 1, '#2a0a12'); x.fillRect(0, 0, 360, 560);
    bgkGlow(x, 180, 250, 190, '#ffb347', 0.35); bgkE(x, 'rgba(255,205,110,.16)', 180, 250, 104); bgkE(x, null, 180, 250, 104, 104, 'rgba(255,215,130,.3)', 3); bgkE(x, null, 180, 250, 92, 92, 'rgba(255,215,130,.16)', 2);
    bgkTx(x, '福', 180, 256, 120, 'rgba(255,215,130,.22)', { w: 900, s: 0 });
    for (let i = 0; i < 46; i++) bgkE(x, `rgba(255,220,140,${0.15 + r() * 0.4})`, r() * 360, r() * 360, 0.8 + r() * 1.6);
    for (const [a, b, c] of [[66, 150, '#ffd27a'], [300, 190, '#ff8fa0'], [240, 108, '#ffe9a8']]) for (let k = 0; k < 14; k++) { const g = k * BGK_TAU / 14; bgkL(x, bgkA(c, 0.5), 2, a + Math.cos(g) * 9, b + Math.sin(g) * 9, a + Math.cos(g) * 26, b + Math.sin(g) * 26); bgkE(x, bgkA(c, 0.7), a + Math.cos(g) * 30, b + Math.sin(g) * 30, 1.6); }
    const roof = (a, b, w, c) => { bgkP(x, c, null, 0, q => { q.moveTo(a - w * 0.62, b); q.quadraticCurveTo(a - w * 0.4, b - 6, a - w * 0.3, b - 24); q.lineTo(a + w * 0.3, b - 24); q.quadraticCurveTo(a + w * 0.4, b - 6, a + w * 0.62, b); q.closePath(); }); x.fillStyle = c; x.fillRect(a - w * 0.42, b, w * 0.84, 560 - b); };
    for (const [a, b, w] of [[40, 400, 120], [170, 380, 150], [310, 410, 130]]) roof(a, b, w, '#3d0f1a'); for (const [a, b, w] of [[100, 446, 150], [262, 452, 170], [0, 470, 110]]) roof(a, b, w, '#2a0912');
    for (let i = 0; i < 16; i++) { const a = 14 + r() * 332, b = 430 + r() * 84; x.fillStyle = `rgba(255,200,110,${0.25 + r() * 0.45})`; x.fillRect(a, b, 7, 9); }
    bgkWire(x, -10, 44, 370, 44, 14, '#1c0810'); for (let i = 0; i < 7; i++) { const [a, b] = bgkOnWire(-10, 44, 370, 44, 14, (i + 0.5) / 7); bgkLant(x, a, b + 16, 12); }
    x.fillStyle = bgkG(x, 0, 530, 0, 560, 0, '#7a2a22', 1, '#3a0e0c'); x.fillRect(0, 530, 360, 30); x.fillStyle = '#ffd27a'; x.fillRect(0, 530, 360, 2.5); for (let a = 0; a < 360; a += 40) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(a, 533, 1.5, 27); }
  }
  function lk2BasketArt(x) { // 96×44，口在上面：口的宽 = 88（跟接到的范围一样）
    bgkP(x, '#d99a4b', BGK_INK, 2.6, q => { q.moveTo(4, 10); q.lineTo(92, 10); q.lineTo(80, 40); q.quadraticCurveTo(48, 44, 16, 40); q.closePath(); });
    x.save(); x.beginPath(); x.moveTo(4, 10); x.lineTo(92, 10); x.lineTo(80, 40); x.lineTo(16, 40); x.closePath(); x.clip();
    for (let i = -2; i < 12; i++) { bgkL(x, 'rgba(120,66,20,.5)', 2, i * 10, 10, i * 10 + 14, 42); bgkL(x, 'rgba(255,232,170,.35)', 2, i * 10 + 14, 10, i * 10, 42); }
    x.fillStyle = 'rgba(60,30,10,.25)'; x.fillRect(0, 30, 96, 14); x.restore();
    bgkB(x, '#f0b860', 2, 5, 92, 9, 4.5, BGK_INK, 2.6); bgkB(x, 'rgba(255,255,255,.4)', 8, 7, 80, 2, 1); bgkB(x, '#e2483c', 36, 20, 24, 12, 3, BGK_INK, 2); bgkTx(x, '福', 48, 26.5, 9, '#ffe08a', { w: 900, s: 0 });
  }
  function lk2CatchDraw(ctx, s, env) {
    const L = lk2St(), now = env.now, bg = lk2L('catchbg', 360, 560, lk2CatchBg, 1); lk2Blit(ctx, bg);
    if (s.score !== L.sc) { L.bt = now; L.up = s.score > L.sc; L.sc = s.score; }
    for (const f of s.items) lk2E(ctx, f.e, f.x, f.y, 40, f.r);
    const b = Math.max(0, 1 - (now - L.bt) / 200), stun = s.stun > 0, wob = stun ? Math.sin(now / 40) * 0.2 : 0, bk = lk2L('basket', 96, 44, lk2BasketArt), by = 463 + b * 5;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(s.bx, 531, 20, 4, 0, 0, 7); ctx.fill();
    bgkL(ctx, BGK_INK, 6, s.bx - 12, 508, s.bx - 26, by + 36); bgkL(ctx, BGK_INK, 6, s.bx + 12, 508, s.bx + 26, by + 36); bgkL(ctx, '#ffd9b0', 3, s.bx - 12, 508, s.bx - 26, by + 36); bgkL(ctx, '#ffd9b0', 3, s.bx + 12, 508, s.bx + 26, by + 36);
    lk2Head(ctx, me.id, s.bx, 513, 17, stun ? 'ko' : b > 0 && L.up ? 'happy' : 'ok', wob);
    ctx.drawImage(bk.c, s.bx - 48 - b * 3, by, 96 + b * 6, 44 - b * 5);
    if (b > 0 && L.up) { ctx.strokeStyle = `rgba(255,224,138,${b})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s.bx, 470, 46 + (1 - b) * 16, 8 + (1 - b) * 5, 0, 0, 7); ctx.stroke(); }
    if (stun) bgkStars(ctx, s.bx, 456, 30, now / 1000);
  }

  // ───────── 🦖 小恐龙快跑：沙漠的早上 ─────────
  function lk2DinoBg(x) {
    x.fillStyle = bgkG(x, 0, 0, 0, 420, 0, '#58b8f2', 0.6, '#bfe6ff', 1, '#ffe9c2'); x.fillRect(0, 0, 360, 420);
    bgkGlow(x, 292, 112, 90, '#fff2b0', 0.7); bgkE(x, '#ffe27a', 292, 112, 25, 25, '#ffb93c', 3);
    for (const [c, base, amp, sd] of [['#e9b98e', 300, 46, 5], ['#d99a76', 330, 60, 9]]) { const r = rng32(sd); bgkP(x, c, null, 0, q => { q.moveTo(0, 420); let a = 0; q.lineTo(0, base); while (a < 360) { const w = 30 + r() * 50, h = amp * (0.3 + r() * 0.7); q.lineTo(a + 6, base - h); q.lineTo(a + w - 6, base - h); q.lineTo(a + w, base); a += w + r() * 40; q.lineTo(a, base); } q.lineTo(360, 420); }); }
    x.fillStyle = bgkG(x, 0, 330, 0, 420, 0, 'rgba(255,233,194,0)', 1, 'rgba(255,233,194,.9)'); x.fillRect(0, 330, 360, 90);
    x.fillStyle = '#c9954f'; x.fillRect(0, 420, 360, 140);
  }
  function lk2DinoCloud(x) { for (const [a, b, s] of [[70, 40, 15], [215, 78, 20], [380, 34, 13], [455, 88, 16]]) bgkCloud(x, a, b, s, '#ffffff', '#cfe6f7'); }
  function lk2DinoHill(x) { // 600 宽，头尾接得起来
    bgkP(x, '#e8c27c', null, 0, q => { q.moveTo(0, 130); for (let a = 0; a <= 600; a += 10) q.lineTo(a, 62 - Math.sin(a / 600 * BGK_TAU * 2) * 26 - Math.sin(a / 600 * BGK_TAU * 5) * 8); q.lineTo(600, 130); });
    bgkP(x, '#dcae62', null, 0, q => { q.moveTo(0, 130); for (let a = 0; a <= 600; a += 10) q.lineTo(a, 96 - Math.sin(a / 600 * BGK_TAU * 3 + 1) * 16); q.lineTo(600, 130); });
    for (const [a, h] of [[60, 34], [215, 26], [330, 40], [505, 30]]) { const b = 108; bgkB(x, '#6fae6a', a - 4, b - h, 8, h, 4); bgkB(x, '#6fae6a', a - 13, b - h * 0.7, 6, h * 0.34, 3); bgkB(x, '#6fae6a', a - 13, b - h * 0.42, 12, 5, 2.5); bgkB(x, '#6fae6a', a + 7, b - h * 0.86, 6, h * 0.4, 3); bgkB(x, '#6fae6a', a + 2, b - h * 0.52, 10, 5, 2.5); }
    for (const [a, s] of [[140, 9], [420, 12], [570, 7]]) bgkE(x, '#b98a5a', a, 112, s * 1.5, s);
  }
  function lk2DinoGround(x) { // 450 宽
    const r = rng32(31); x.fillStyle = bgkG(x, 0, 0, 0, 140, 0, '#e6b970', 0.3, '#d6a45c', 1, '#b98444'); x.fillRect(0, 0, 450, 140); x.fillStyle = '#f6d898'; x.fillRect(0, 0, 450, 4); x.fillStyle = '#a8743a'; x.fillRect(0, 4, 450, 2.5);
    for (let i = 0; i < 9; i++) { x.fillStyle = '#b88a4c'; x.beginPath(); x.roundRect(8 + i * 50, 18 + (i % 3) * 22, 22, 4, 2); x.fill(); }
    for (let i = 0; i < 26; i++) { const a = 8 + r() * 434, b = 14 + r() * 116, s = 1.5 + r() * 3; bgkE(x, r() > 0.5 ? '#c79a5c' : '#f0cf94', a, b, s * 1.4, s); }
    for (const a of [40, 190, 300, 410]) bgkTuft(x, a, 3, 9, '#8fb85a');
  }
  function lk2CactusArt(x) { // 30×50，脚在最下面中间；身体的宽 ≈ 22（跟会撞到的宽一样）
    const c = '#49b060', d = '#2f8a4a', k = BGK_INK;
    bgkB(x, c, 3, 16, 7, 16, 3.5, k, 2.4); bgkB(x, c, 3, 26, 11, 6, 3, k, 2.4); bgkB(x, c, 20, 9, 7, 17, 3.5, k, 2.4); bgkB(x, c, 16, 21, 11, 6, 3, k, 2.4);
    bgkB(x, c, 9.5, 3, 11, 46, 5.5, k, 2.4); x.fillStyle = c; x.fillRect(8, 27, 4, 4); x.fillRect(18, 22, 4, 4); x.fillStyle = d; x.fillRect(17, 8, 2.5, 38);
    for (const [a, b] of [[12, 12], [13, 22], [12, 34], [15, 42], [5, 21], [23, 14]]) bgkL(x, '#eaffd0', 1.3, a, b, a + 2.4, b - 2);
    bgkE(x, '#ff7aa8', 15, 4.5, 4, 3, k, 1.6);
  }
  function lk2BirdArt(up) { return x => { // 40×34：往左飞
    const k = BGK_INK; bgkP(x, '#8a5a3c', k, 2.4, q => { q.moveTo(32, 17); q.lineTo(39, 12); q.lineTo(38, 22); q.closePath(); });
    bgkE(x, '#b9794a', 21, 18, 12, 8.5, k, 2.4); bgkE(x, '#f2e2c6', 20, 21.5, 8, 4);
    bgkP(x, '#8a5a3c', k, 2.4, q => { q.moveTo(15, 15); q.quadraticCurveTo(24, up ? -4 : 36, 31, up ? 3 : 31); q.quadraticCurveTo(28, up ? 12 : 22, 27, 16); q.closePath(); });
    bgkE(x, '#fff', 12, 14.5, 3.4, 3.4, k, 1.4); bgkE(x, k, 11.2, 14.8, 1.5); bgkP(x, '#ffb93c', k, 2, q => { q.moveTo(10, 17); q.lineTo(1, 19.5); q.lineTo(10, 22); q.closePath(); });
  }; }
  function lk2DinoDraw(ctx, s, env) {
    const L = lk2St(), now = env.now; lk2Blit(ctx, lk2L('dinobg', 360, 560, lk2DinoBg, 1));
    lk2Strip(ctx, lk2L('dinocl', 520, 110, lk2DinoCloud), s.dist * 0.08, 70); lk2Strip(ctx, lk2L('dinohl', 600, 130, lk2DinoHill), s.dist * 0.25, 296); lk2Strip(ctx, lk2L('dinogr', 450, 140, lk2DinoGround, 1), s.dist, 420);
    const ca = lk2L('cactus', 30, 50, lk2CactusArt), fr = Math.floor(now / 130) % 2, bd = lk2L('bird' + fr, 40, 34, lk2BirdArt(fr));
    for (const o of s.obs) { if (o.e === '🦅') { ctx.drawImage(bd.c, o.x - 18, 420 - o.h - o.t - 1, 36, 36); continue; } if (o.two) { ctx.drawImage(ca.c, o.x - 24, 372, 30, 50); ctx.drawImage(ca.c, o.x - 6, 372, 30, 50); } else ctx.drawImage(ca.c, o.x - 15, 372, 30, 50); }
    if (env.t <= 0 && L.warm !== az.key) { L.warm = az.key; const q = ctx.getTransform().a / Math.min(3, window.devicePixelRatio || 1); try { chx2Warm([me.id], 48 * q, ['run', 'jump'], { view: 'side', shadow: false }); } catch (e) {} }
    if (s.y > 0) L.air = 1; else if (L.air) { L.air = 0; if (!s.dead) azBurst(70, 420, '#f0d9a8', 5, 70); }
    if (s.dead && !L.dead) L.dead = now;
    const k = clamp(1 - s.y / 150, 0.35, 1); ctx.fillStyle = 'rgba(60,30,10,.28)'; ctx.beginPath(); ctx.ellipse(70, 422, 15 * k, 4 * k, 0, 0, 7); ctx.fill();
    chx2(ctx, me.id, 70, 421 - s.y, 48, { anim: s.dead ? 'ko' : s.y > 0 ? 'jump' : 'run', t: s.dead ? (now - L.dead) / 1000 : s.y > 0 ? 0.24 : s.leg * 0.055, view: 'side', shadow: false, wk: 1 });
    if (s.dead && now - L.dead < 420) bgkHit(ctx, 84, 398 - s.y, 30, (now - L.dead) / 420, '#ffd43b');
  }

  // ───────── 🐤 飞飞鸟：傍晚的城市 ─────────
  function lk2FlapBg(ctx, W, Hc, gy) { // gy = 地面在画面的哪里
    const k = Math.min(2, window.devicePixelRatio || 1), o = bgkLayer('lk2fl' + W + 'x' + Hc, W, Hc, k, x => {
      bgkSky(x, W, Hc, [0, '#1b2a6b', 0.34, '#4a3f9a', 0.6, '#c2609a', 0.8, '#ff9d6e', 1, '#ffd58c'], { stars: 40, seed: 6, sun: [W * 0.72, gy * 0.74, Math.min(44, W * 0.09), '#ffe2a0'] });
      for (const [a, b, s, c, d] of [[0.18, 0.2, 30, '#c58fd6', '#7a55a8'], [0.62, 0.34, 40, '#ffb79a', '#c46aa6'], [0.9, 0.14, 24, '#a98fd8', '#6b55a8']]) bgkCloud(x, W * a, gy * b, s * Math.min(1.4, Hc / 560), c, d);
      x.save(); x.translate(0, gy - Hc); bgkCity(x, W, Hc, Hc * 0.14, Hc * 0.36, '#9a5a9c', '#ffd98a', 11, { w: 70 }); bgkCity(x, W, Hc, Hc * 0.06, Hc * 0.2, '#5e3f88', '#ffcf7a', 23, { w: 86 }); x.restore();
      x.fillStyle = bgkG(x, 0, gy, 0, Hc, 0, '#6a4a2a', 1, '#3a2a18'); x.fillRect(0, gy, W, Hc - gy); x.fillStyle = '#8fd66a'; x.fillRect(0, gy, W, 4); x.fillStyle = '#2f6f3a'; x.fillRect(0, gy + 4, W, 2);
    }, 1);
    lk2Blit(ctx, o);
  }
  function lk2CapArt(x) { bgkB(x, bgkG(x, 0, 0, 66, 0, 0, '#35a468', 0.2, '#74dca0', 0.42, '#d2fbdc', 0.62, '#74dca0', 1, '#27805a'), 1.3, 1.3, 63.4, 13.4, 3, BGK_INK, 2.6); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(5, 3, 56, 1.6); }
  function lk2Pipe(ctx, px, pw, top, bot, Hc, sc) {
    const c = lk2L('pipecap', 66, 14, lk2CapArt), ch = 14 * sc, h2 = Hc - bot; // 管身用平的颜色画（最便宜）
    ctx.fillStyle = '#4fc083'; ctx.fillRect(px, 0, pw, top); ctx.fillRect(px, bot, pw, h2); ctx.fillStyle = '#a8f0c0'; ctx.fillRect(px + pw * 0.24, 0, pw * 0.16, top); ctx.fillRect(px + pw * 0.24, bot, pw * 0.16, h2); ctx.fillStyle = '#27805a'; ctx.fillRect(px + pw * 0.76, 0, pw * 0.24, top); ctx.fillRect(px + pw * 0.76, bot, pw * 0.24, h2); ctx.fillStyle = BGK_INK; ctx.fillRect(px, 0, 2, top); ctx.fillRect(px + pw - 2, 0, 2, top); ctx.fillRect(px, bot, 2, h2); ctx.fillRect(px + pw - 2, bot, 2, h2);
    ctx.drawImage(c.c, px - 4, top - ch, pw + 8, ch); ctx.drawImage(c.c, px - 4, bot, pw + 8, ch);
  }
  function lk2Bird(ctx, id, r, alive, mine, now, key) { // 画在已经搬好、转好的地方；r = 会撞到的圈
    const w = alive ? Math.sin(now / 55) : 0.6; bgkP(ctx, '#fff7e0', BGK_INK, Math.max(1.4, r * 0.14), q => { q.moveTo(-r * 0.55, r * 0.1); q.quadraticCurveTo(-r * 1.5, -r * 1.1 * w, -r * 1.75, r * 0.05 - r * 0.5 * w); q.quadraticCurveTo(-r * 1.2, r * 0.5, -r * 0.55, r * 0.45); q.closePath(); });
    lk2Head(ctx, id, 0, 0, r, alive ? 'ok' : 'ko');
    if (mine) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 1.5, 0, 7); ctx.stroke(); }
    if (mine && !alive) { if (lk2S.flk !== key) { lk2S.flk = key; lk2S.flat = now; } const k = (now - lk2S.flat) / 420; if (k < 1) bgkHit(ctx, 0, 0, r * 2.6, k, '#ffd43b'); }
  }

  // ───────── 🪢 Swing 荡秋千：火山的晚上 ─────────
  function lk2SwingBg(ctx, W, H) {
    const k = Math.min(2, window.devicePixelRatio || 1), o = bgkLayer('lk2sw' + W + 'x' + H, W, H, k, x => {
      bgkSky(x, W, H, [0, '#0a1030', 0.45, '#2a1f5a', 0.72, '#7a2a4a', 0.9, '#d2502a', 1, '#ff9a3c'], { stars: 60, seed: 12, sun: [W * 0.78, H * 0.2, Math.min(34, W * 0.07), '#e8e0ff'], moon: 1 });
      const r = rng32(5); for (const [c, base, amp] of [['#3a1f4a', 0.74, 0.3], ['#24122e', 0.84, 0.22]]) bgkP(x, c, null, 0, q => { q.moveTo(0, H); let a = -40; while (a < W + 40) { const w = 120 + r() * 160, h = H * amp * (0.45 + r() * 0.55); q.lineTo(a, H * base); q.lineTo(a + w * 0.42, H * base - h); q.lineTo(a + w * 0.5, H * base - h + 10); q.lineTo(a + w * 0.58, H * base - h); a += w; } q.lineTo(W + 40, H * base); q.lineTo(W, H); });
      x.fillStyle = bgkG(x, 0, H * 0.7, 0, H, 0, 'rgba(255,120,40,0)', 1, 'rgba(255,120,40,.4)'); x.fillRect(0, H * 0.7, W, H * 0.3);
    }, 1);
    lk2Blit(ctx, o);
  }
