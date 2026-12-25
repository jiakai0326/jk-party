  // ═════════ 🎨 LOOK1（前缀 lk1）：叠高楼、别踩白块、眼力王 的画面 2026-12-25 ═════════
  // 规矩：背景和不会变的东西画一次存成图（lk1Img），每格只是搬图；人物用外面选的那个（pplHead，本来就有存图）。玩法和判定都在 app.js，这里只画。
  const lk1C = new Map(); let lk1Z = 0;
  const lk1Drop = () => { for (const c of lk1C.values()) c.width = c.height = 1; lk1C.clear(); };
  let lk1M = null, lk1E = 0, lk1F = 0; // lk1On(ctx) … lk1Off(ctx) 中间：这一格的位置只问一次，图一张一张直接搬（一格对一格，不放大缩小）
  function lk1On(ctx) { const m = ctx.getTransform(); if (m.a !== lk1Z) { lk1Drop(); lk1Z = m.a; } lk1M = m; lk1E = m.e; lk1F = m.f; ctx.setTransform(1, 0, 0, 1, 0, 0); }
  function lk1Off(ctx) { ctx.setTransform(lk1M); lk1M = null; }
  function lk1Img(ctx, key, x, y, w, h, draw, sw) { // 画一次存起来，之后只是搬图；sw = 只搬左边这么宽。要在 lk1On 和 lk1Off 中间叫
    const z = lk1Z; let c = lk1C.get(key);
    if (!c) { if (lk1C.size > 60) lk1Drop(); c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * z)); c.height = Math.max(1, Math.round(h * z)); const g = c.getContext('2d'); g.scale(c.width / w, c.height / h); draw(g); lk1C.set(key, c); }
    const X = Math.round(z * x + lk1E), Y = Math.round(z * y + lk1F);
    if (sw != null) { const p = Math.min(c.width, Math.round(sw * z)); if (p > 0) ctx.drawImage(c, 0, 0, p, c.height, X, Y, p, c.height); } else ctx.drawImage(c, X, Y);
  }
  const lk1RR = (g, x, y, w, h, r, f) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } };
  // 旁边的人：平常看着、做得好跳一下笑、失败吓到。st = 画面自己记的小本子（不进游戏状态的判定）
  function lk1Fan(ctx, st, now, x, y, H, good, bad) {
    if (good) st.at = now; const k = st.at ? (now - st.at) / 600 : 9, hop = !bad && k < 1 ? Math.abs(Math.sin(k * Math.PI * 2)) * H * 0.3 * (1 - k) : 0;
    try { pplHead(ctx, me.id, x + (bad ? Math.round(Math.sin(now / 45) * 2) : 0), y - Math.round(hop), H, { mood: bad ? 'scared' : k < 1.6 ? 'happy' : 'ok' }); } catch (e) {}
  }

  // ───────── 🏗️ 叠高楼：傍晚的工地，吊车吊着一层楼 ─────────
  function lk1StackBg(g) {
    const s = g.createLinearGradient(0, 0, 0, 560); s.addColorStop(0, '#1d2a5c'); s.addColorStop(0.55, '#5b4a8a'); s.addColorStop(0.85, '#e58a5e'); s.addColorStop(1, '#f6c27a'); g.fillStyle = s; g.fillRect(0, 0, 360, 560);
    g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 36; i++) g.fillRect((i * 97) % 360, (i * 53) % 250, i % 5 ? 1.2 : 2, i % 5 ? 1.2 : 2);
    g.fillStyle = '#ffe6a8'; g.beginPath(); g.arc(286, 452, 34, 0, 7); g.fill(); g.fillStyle = 'rgba(255,230,168,.18)'; g.beginPath(); g.arc(286, 452, 58, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.12)'; [[60, 150, 46], [250, 96, 38], [150, 250, 30]].forEach(([x, y, r]) => { g.beginPath(); g.ellipse(x, y, r, r * 0.3, 0, 0, 7); g.ellipse(x + r * 0.5, y - r * 0.18, r * 0.6, r * 0.28, 0, 0, 7); g.fill(); });
    const sky = (col, base, hs) => { g.fillStyle = col; let x = -6; hs.forEach((h, i) => { const w = 26 + (i * 13) % 22; g.fillRect(x, base - h, w, h + 200); if (i % 3 === 0) g.fillRect(x + w / 2 - 1, base - h - 14, 2, 14); x += w + 2; }); };
    sky('#3a3470', 500, [70, 120, 90, 150, 60, 110, 170, 80, 130, 95, 140, 75]); sky('#231f4a', 520, [50, 86, 40, 104, 64, 30, 92, 56, 116, 44, 78, 60]);
    g.fillStyle = 'rgba(255,214,120,.55)'; for (let i = 0; i < 46; i++) g.fillRect(6 + (i * 61) % 348, 440 + (i * 29) % 70, 3, 4);
  }
  function lk1Floor(g, lv) { // 一层楼（140 宽）：有窗、有灯
    const h = (lv * 14 + 190) % 360; lk1RR(g, 0, 0, 140, 28, 5, `hsl(${h},70%,58%)`);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(3, 3, 134, 4); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(3, 23, 134, 3);
    for (let i = 0; i < 6; i++) { g.fillStyle = (lv * 7 + i * 5) % 4 ? 'rgba(255,244,190,.92)' : `hsl(${h},45%,30%)`; g.fillRect(10 + i * 21.5, 10, 12, 10); }
  }
  function lk1Stack(ctx, s, env) {
    const L = s.lk1 || (s.lk1 = { n: 0 }), Y = lv => 470 - lv * 30 + s.cam, fl = (lv, x, y, w) => lk1Img(ctx, 'sf' + lv % 180, x, y, 140, 28, g => lk1Floor(g, lv), Math.min(140, w));
    lk1On(ctx); lk1Img(ctx, 'sbg', 0, 0, 360, 560, lk1StackBg);
    const gy = 498 + s.cam; if (gy < 560) lk1Img(ctx, 'sgr', 0, gy, 360, 80, g => { g.fillStyle = '#3b3a44'; g.fillRect(0, 0, 360, 80); for (let i = 0; i < 19; i++) { g.fillStyle = i % 2 ? '#f2c230' : '#22222a'; g.fillRect(i * 20 - 10, 0, 20, 6); } g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 30; i++) g.fillRect((i * 67) % 360, 12 + (i * 23) % 60, 8, 2); });
    const n = s.blocks.length; for (let i = Math.max(0, n - 22); i < n; i++) { const b = s.blocks[i], y = Y(i); if (y > 600) continue; fl(i, b.x, y, b.w); }
    for (const f of s.falls) { ctx.globalAlpha = 0.7; fl(f.lv, f.x, Y(f.lv) + f.y, f.w); ctx.globalAlpha = 1; }
    if (!s.dead) fl(n, s.cur.x, Y(n) - 14, s.cur.w); lk1Off(ctx);
    if (!s.dead) { const c = s.cur, y = Y(n) - 14, cx = c.x + c.w / 2; // 吊车的钢索和钩子
      ctx.strokeStyle = '#d8dbe6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, y - 6); ctx.stroke(); ctx.fillStyle = '#f2c230'; ctx.fillRect(cx - 7, y - 8, 14, 8);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(c.x + 1, y + 1, c.w - 2, 26); }
    const good = s.perfect > 0 && n !== L.n; L.n = n; lk1Fan(ctx, L, env.now, 36, 552, 30, good, s.dead);
  }

  // ───────── 🎹 别踩白块：钢琴的白键，黑键掉下来 ─────────
  function lk1Tiles(ctx, s, env) {
    const H = 130, L = s.lk1 || (s.lk1 = { sc: 0 });
    lk1On(ctx); lk1Img(ctx, 'tbg', 0, 0, 360, 560, g => { for (let i = 0; i < 4; i++) { const k = g.createLinearGradient(i * 90, 0, i * 90 + 90, 0); k.addColorStop(0, '#e9e4d8'); k.addColorStop(0.08, '#fbf9f3'); k.addColorStop(0.9, '#f4f1ea'); k.addColorStop(1, '#d9d3c6'); g.fillStyle = k; g.fillRect(i * 90, 0, 90, 560); } g.fillStyle = '#c9c2b4'; for (let i = 1; i < 4; i++) g.fillRect(i * 90 - 0.5, 0, 1, 560); g.fillStyle = '#8a2b2b'; g.fillRect(0, 0, 360, 4); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 4, 360, 6); });
    const key = (k, f, f2, mark, mc) => g => { const q = g.createLinearGradient(0, 0, 0, H - 4); q.addColorStop(0, f2); q.addColorStop(1, f); lk1RR(g, 0, 0, 86, H - 4, 8, q); g.fillStyle = 'rgba(255,255,255,.13)'; lk1RR(g, 5, 5, 76, 16, 6, 'rgba(255,255,255,.13)'); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(6, H - 14, 74, 5); g.fillStyle = mc; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(mark, 43, (H - 4) / 2 + 2); };
    for (const r of s.rows) { const y = s.off - r.i * H - H, x = r.c * 90 + 2;
      if (r.hit) lk1Img(ctx, 'tk1', x, y + 2, 86, H - 4, key(1, '#aab6c4', '#cfe0ee', '♪', '#ffffff')); else lk1Img(ctx, 'tk0', x, y + 2, 86, H - 4, key(0, '#0e1014', '#2a2f3a', '♪', '#f2c230'));
      if (s.bad && s.bad.i === r.i) lk1Img(ctx, 'tk2', s.bad.col * 90 + 2, y + 2, 86, H - 4, key(2, '#c8362b', '#f0655a', '✗', '#ffffff')); }
    lk1Off(ctx); const good = s.score !== L.sc && s.score % 10 === 0 && s.score > 0; L.sc = s.score; lk1Fan(ctx, L, env.now, 180, 64, 26, good, s.dead);
  }

  // ───────── 👀 眼力王：宝石店，找出颜色不一样的那一颗 ─────────
  function lk1Eye(ctx, s, env) {
    const L = s.lk1 || (s.lk1 = { sc: 0, k: '' }), cs = 320 / s.n, k = Math.min(1, (env.t - s.born) * 6 + 0.3), col = i => `hsl(${s.h},62%,${52 + (i === s.odd ? s.d : 0)}%)`;
    lk1On(ctx); lk1Img(ctx, 'ebg', 0, 0, 360, 560, g => { const q = g.createLinearGradient(0, 0, 0, 560); q.addColorStop(0, '#2a1d47'); q.addColorStop(1, '#120d1f'); g.fillStyle = q; g.fillRect(0, 0, 360, 560);
      g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 83) % 360, (i * 131) % 560, 1 + i % 3, 0, 7); g.fill(); }
      lk1RR(g, 10, 130, 340, 340, 18, '#0d0916'); g.strokeStyle = '#c9a052'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(201,160,82,.3)'; g.lineWidth = 1; lk1RR(g, 6, 126, 348, 348, 21); g.stroke();
      lk1RR(g, 60, 500, 240, 52, 16, 'rgba(255,255,255,.06)'); g.fillStyle = '#fff'; g.font = '30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🔍', 236, 526); g.fillText('💎', 124, 526); });
    lk1Off(ctx); azT(ctx, `${s.n} × ${s.n}`, 180, 112, '700 14px sans-serif', '#d9c7a0');
    if (k < 1) { for (let i = 0; i < s.n * s.n; i++) { const x = 20 + (i % s.n) * cs, y = 140 + Math.floor(i / s.n) * cs, g = (cs - 6) * (1 - k) / 2; azRR(ctx, x + 3 + g, y + 3 + g, (cs - 6) * k, (cs - 6) * k, Math.min(14, cs / 5), col(i)); } }
    else { const key = 'eg' + s.born + '|' + s.n + '|' + s.odd + '|' + s.h; if (L.k !== key) { const o = lk1C.get(L.k); if (o) { o.width = o.height = 1; lk1C.delete(L.k); } L.k = key; }
      lk1On(ctx); lk1Img(ctx, key, 20, 140, 320, 320, g => { for (let i = 0; i < s.n * s.n; i++) { const x = (i % s.n) * cs + 3, y = Math.floor(i / s.n) * cs + 3, w = cs - 6, r = Math.min(14, cs / 5); lk1RR(g, x, y, w, w, r, col(i)); } }); lk1Off(ctx); }
    if (s.frz) { ctx.fillStyle = 'rgba(255,60,60,.18)'; ctx.fillRect(0, 0, 360, 560); }
    const good = s.score !== L.sc; L.sc = s.score; lk1Fan(ctx, L, env.now, 180, 548, 28, good, s.frz > 0);
  }
