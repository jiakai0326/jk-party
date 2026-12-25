  // ───────── look_3：百米冲刺、木头人、龙舟、跳大绳、赶羊 的画面（只画，不碰玩法）─────────
  // 背景画一次存成图（lk3Cv），每格只画会动的；人物用 chx2（外面选的那个，本来就有缓存）。
  const lk3C = {}, lk3Col = ['#ff6b5a', '#ffd84a', '#5ac8ff', '#8dffb8', '#ff9ad5', '#fff', '#c58cff', '#ffa94a'];
  function lk3Cv(key, w, h, paint) { let c = lk3C[key]; if (!c) { c = lk3C[key] = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); paint(g); } return c; }
  const lk3H = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  // 「你」的小牌子和脚下的圈：画一次，之后搬图
  const lk3Pic = (ctx, key, w, h, x, y, f) => { const m = ctx.getTransform(), o = bgkLayer('lk3' + key + '|' + m.a.toFixed(3), w, h, m.a, f); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(o.c, Math.round(m.e + x * m.a), Math.round(m.f + y * m.d)); ctx.restore(); };
  function lk3Me(ctx, x, y, now) { lk3Pic(ctx, 'me', 24, 24, x - 12, y - 22 + Math.sin(now / 160) * 2, g => { g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(12, 22); g.lineTo(6, 15); g.lineTo(18, 15); g.fill(); g.fillRect(2, 1, 20, 15); g.fillStyle = '#2a1a08'; g.font = '900 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('你', 12, 9); }); }
  function lk3Ring(ctx, x, y, r, col) { const w = r * 2 + 6, h = r * 0.76 + 6; lk3Pic(ctx, 'ring' + col + r.toFixed(1), w, h, x - w / 2, y - h / 2, g => { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.ellipse(w / 2, h / 2, r, r * 0.38, 0, 0, 7); g.stroke(); }); }
  function lk3Crowd(g, x, y, w, h) { g.fillStyle = '#2b3350'; g.fillRect(x, y, w, h); let k = x * 7 + y; for (let yy = y + 7; yy < y + h - 2; yy += 12) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, yy + 5, w, 2); for (let xx = x + 6 + (yy % 24 ? 0 : 5); xx < x + w - 4; xx += 11) { g.fillStyle = lk3Col[Math.floor(lk3H(k++) * 8)]; g.beginPath(); g.arc(xx, yy, 3.6, 0, 7); g.fill(); g.fillRect(xx - 3, yy + 3, 6, 4); } } }
  function lk3Tree(g, x, y, s) { g.fillStyle = '#6b4a22'; g.fillRect(x - s * 0.09, y - s * 0.5, s * 0.18, s * 0.5); for (const [dx, dy, r, c] of [[0, -0.62, 0.34, '#2f8a45'], [-0.24, -0.5, 0.25, '#277a3c'], [0.24, -0.5, 0.25, '#37994e'], [0, -0.82, 0.24, '#43a85a']]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); } }

  // 🏃 跑道（百米冲刺 + 木头人共用）：o = { red: 木头人, st: 'run' | 'idle' | 'trip' | 'caught', k: 那个动作走到哪里（秒）, v: 速度, stop: 别人也停 }
  function lk3TrackBg(g, n, lw, x0, red) {
    const W = lw * n; g.fillStyle = red ? '#2c6a44' : '#2f7d3a'; g.fillRect(0, 0, 360, 560); g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < 560; y += 80) g.fillRect(0, y, 360, 40);
    if (x0 - 4 >= 26) { lk3Crowd(g, 0, 108, x0 - 10, 378); lk3Crowd(g, x0 + W + 10, 108, 360 - x0 - W - 10, 378); }
    if (red) { lk3Tree(g, 56, 100, 104); g.fillStyle = '#8a5a34'; for (let x = 120; x < 360; x += 16) { g.fillRect(x, 78, 12, 18); } g.fillStyle = '#6b4424'; g.fillRect(120, 84, 240, 3); } else lk3Crowd(g, 0, 40, 360, 34);
    g.fillStyle = '#b5523a'; g.fillRect(x0 - 4, 96, W + 8, 396);
    for (let i = 0; i < n; i++) { const x = x0 + i * lw; g.fillStyle = i % 2 ? '#c8644a' : '#d06e52'; g.fillRect(x, 100, lw, 388); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.strokeRect(x, 100, lw, 388); g.fillStyle = 'rgba(255,255,255,.45)'; g.font = '900 12px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x + lw / 2, 480); }
    g.fillStyle = 'rgba(255,255,255,.28)'; for (const m of [25, 50, 75]) g.fillRect(x0, 470 - m * 3.5, W, 2); g.fillStyle = '#fff'; g.fillRect(x0, 471, W, 3);
    const c = Math.max(6, Math.round(W / 9)), cw = W / c; for (let r = 0; r < 2; r++) for (let i = 0; i < c; i++) { g.fillStyle = (i + r) % 2 ? '#111' : '#fff'; g.fillRect(x0 + i * cw, 104 + r * 6, cw + 0.5, 6); }
    g.fillStyle = '#e8e8f0'; g.fillRect(x0 - 6, 92, 3, 26); g.fillRect(x0 + W + 3, 92, 3, 26); g.fillStyle = '#ffd84a'; g.fillRect(x0 - 6, 92, 9, 6); g.fillRect(x0 + W - 3, 92, 9, 6);
  }
  let lk3W = null;
  function lk3Track(ctx, env, myM, o) {
    const B = env.board, n = B.length, lw = Math.min(70, 336 / n), x0 = 180 - (lw * n) / 2, now = env.now, T = now / 1000, hh = clamp(lw * 1.05, 34, 62), mi = B.findIndex(b => b.id === me.id);
    lk2Blit(ctx, bgkLayer('lk3tr' + n + (o.red ? 'r' : 's') + (o.stop ? 1 : '') + '|' + mi, 360, 560, 2, g => { lk3TrackBg(g, n, lw, x0, o.red); if (mi >= 0) { g.fillStyle = 'rgba(255,224,138,.26)'; g.fillRect(x0 + mi * lw, 100, lw, 388); } if (o.stop) { g.fillStyle = 'rgba(210,30,30,.24)'; g.fillRect(0, 0, 360, 560); g.fillStyle = 'rgba(255,70,50,.13)'; g.beginPath(); g.moveTo(56, 52); g.lineTo(0, 500); g.lineTo(360, 500); g.fill(); } }, 1)); // 一格对一格搬
    if (lk3W !== env.g.seed) { lk3W = env.g.seed; const v = { view: 'back', nb: 1, all: 1 }; bgkWarm(env.g.ids, hh * ctx.getTransform().a, [{ anim: 'run', ...v }, { anim: 'idle', ...v }, ...(o.red ? [] : [{ anim: 'sprint', ...v }])]); const Z = ctx.getTransform().a; if (o.red) { bgkWarm([me.id], hh * Z, [{ anim: 'ko', mood: 'scared', ...v }]); bgkWarm(['lk3-giant'], 86 * Z, [{ anim: 'idle', view: 'back', nb: 1, all: 1 }, { anim: 'point', view: 'front', mood: 'angry', all: 1 }]); } else bgkWarm([me.id], hh * Z, [{ anim: 'hit', ...v }]); } // 倒数的时候先画好人，跑起来不卡
    B.forEach((b, i) => { const x = x0 + i * lw, cx = x + lw / 2, mine = b.id === me.id, m = clamp(mine ? myM : b.sc >= 1000 ? 100 : b.p || 0, 0, 100), fin = m >= 100, y = 470 - m * 3.5 + hh * 0.42;
      if (mine) lk3Ring(ctx, cx, y, hh * 0.3, '#ffd84a');
      let an = 'run', t = T + i * 0.13, mood;
      if (fin) { an = 'cheer'; } else if (mine) { if (o.st === 'trip') { an = 'hit'; t = o.k; } else if (o.st === 'caught') { an = 'ko'; t = o.k; mood = 'scared'; } else if (o.st === 'idle') an = 'idle'; else if (o.v > 7) an = 'sprint'; } else if (o.stop || m <= 0) an = 'idle';
      chx2(ctx, b.id, cx, y, hh, { view: fin ? 'front' : 'back', anim: an, t, mood, shadow: !mine, fit: 1, nb: 1 });
      if (fin) azE(ctx, '🏁', cx + hh * 0.3, y - hh * 0.9, 16, 0, false);
      if (mine) lk3Me(ctx, cx, y - hh - 3, now);
      azT(ctx, pname(b.id).slice(0, 3), cx, 500, `${mine ? 800 : 600} 10px sans-serif`, mine ? '#ffe08a' : '#fff'); });
  }
  // 🚦 木头人：那个会转头的大人物（平常背对大家抱着树，变红就转过来指着你）
  function lk3Giant(ctx, st, now) {
    const red = st === 'red', warn = st === 'warn', sx = warn ? Math.cos(now / 60) : 1;
    if (warn) { const o = bgkLayer('lk3g' + (sx < 0), 110, 110, 2, g => chx2(g, 'lk3-giant', 55, 104, 86, { view: sx < 0 ? 'front' : 'back', anim: 'idle', mood: 'ok', t: 0.5 })), w = 110 * Math.max(0.05, Math.abs(sx)); ctx.drawImage(o.c, 56 - w / 2, -5, w, 110); } // 转身那一下：搬同一张图压扁
    else chx2(ctx, 'lk3-giant', 56, 99, 86, { view: red ? 'front' : 'back', anim: red ? 'point' : 'idle', mood: red ? 'angry' : 'ok', t: now / 1000, fit: 1, nb: 1 });
    if (red) azE(ctx, '❗', 92, 26 + Math.sin(now / 70) * 2, 22, 0, false);
  }

  // 🪢 跳大绳
  function lk3RopeBg(x, gap) {
    lk5Blit(x, bgkLayer('lk3rope', 360, 380, 2, g => { const s = g.createLinearGradient(0, 0, 0, 300); s.addColorStop(0, '#2b3f6e'); s.addColorStop(1, '#f0a36a'); g.fillStyle = s; g.fillRect(0, 0, 360, 300);
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(292, 70, 20, 0, 7); g.fill();
      g.fillStyle = '#3a3558'; g.fillRect(60, 150, 240, 130); g.fillStyle = '#4a4470'; g.fillRect(150, 120, 60, 160); g.fillStyle = '#ffd98a'; for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) if (lk3H(r * 9 + c) > 0.35) g.fillRect(72 + c * 25, 162 + r * 28, 12, 14);
      lk3Tree(g, 30, 300, 120); lk3Tree(g, 334, 300, 110);
      g.fillStyle = '#5a4a3a'; for (let i = 0; i < 360; i += 18) g.fillRect(i, 262, 3, 38); g.fillRect(0, 270, 360, 3);
      g.fillStyle = '#c98a5a'; g.fillRect(0, 300, 360, 80); g.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 26; i++) g.fillRect(lk3H(i) * 350, 306 + lk3H(i + 50) * 70, 8, 2);
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.beginPath(); g.ellipse(180, 334, 150, 26, 0, 0, 7); g.stroke(); }, 1).c, 0, 0, 360, 380);
    if (lk3W !== co.key) { lk3W = co.key; const k = x.getTransform().a, S = coS('rope'), hh = clamp(gap * 1.4, 44, 74); if (S) bgkWarm(S.ids, hh * k, [{ anim: 'idle', view: 'front', nb: 1, all: 1 }, { anim: 'jump', view: 'front', mood: 'happy', all: 1 }]); bgkWarm(['lk3-tl', 'lk3-tr'], 150 * k, [{ anim: 'wave', view: 'side', all: 1 }]); } // 倒数的时候先画好人
  }
  function lk3Jumper(x, id, px, up, trip, mine, now, t, gap, f) {
    const hh = clamp(gap * 1.4, 44, 74), air = up > 0, s = 1 - up / 110;
    x.fillStyle = 'rgba(40,20,10,.3)'; x.beginPath(); x.ellipse(px, 302, hh * 0.24 * s, 5 * s, 0, 0, 7); x.fill();
    if (mine) lk3Ring(x, px, 302, hh * 0.3, '#ffd84a');
    if (t >= 1 && t < 1.35) { x.fillStyle = `rgba(255,240,220,${0.7 - (t - 1) * 2})`; const r = 3 + (t - 1) * 14; x.beginPath(); x.arc(px - 12 - r, 300, r, 0, 7); x.arc(px + 12 + r, 300, r, 0, 7); x.fill(); }
    chx2(x, id, px, 300 - up, hh, { view: 'front', anim: trip ? 'hit' : air ? 'jump' : 'idle', t: trip ? 0.14 : air ? t * 0.42 : now / 1000 + px, mood: trip ? 'hurt' : air ? 'happy' : undefined, shadow: false, fit: 1, nb: 1 });
    if (air && f > 0.44 && f < 0.6) { x.strokeStyle = '#fff6a8'; x.lineWidth = 2; x.beginPath(); for (let i = -1; i <= 1; i++) { x.moveTo(px + i * 9, 300 - up + 6); x.lineTo(px + i * 13, 300 - up + 14); } x.stroke(); }
    if (trip) coEmo(x, '💫', px, 300 - up - hh - 4, 18);
    if (mine) lk3Me(x, px, 300 - up - hh - (trip ? 16 : 3), now);
  }
  function lk3Turners(x, ang, now) { const t = now / 1000; chx2(x, 'lk3-tl', 16, 304, 150, { view: 'side', dir: 1, anim: 'wave', t, fit: 1 }); chx2(x, 'lk3-tr', 344, 304, 150, { view: 'side', dir: -1, anim: 'wave', t: t + 0.4, fit: 1 }); }

  // 🐑 赶羊
  function lk3HerdBg(x) {
    x.drawImage(lk3Cv('herd', 360, 480, g => { g.fillStyle = '#58a646'; g.fillRect(0, 0, 360, 480); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 6; i++) g.fillRect(0, 100 + i * 64, 360, 32);
      for (let i = 0; i < 46; i++) { const fx2 = 8 + lk3H(i) * 344, fy = 112 + lk3H(i + 99) * 356; if (i % 3) { g.strokeStyle = '#3f8a34'; g.lineWidth = 2; g.beginPath(); g.moveTo(fx2 - 3, fy); g.lineTo(fx2 - 4, fy - 6); g.moveTo(fx2, fy); g.lineTo(fx2, fy - 8); g.moveTo(fx2 + 3, fy); g.lineTo(fx2 + 4, fy - 6); g.stroke(); } else { g.fillStyle = lk3Col[i % 5]; g.beginPath(); g.arc(fx2, fy, 3, 0, 7); g.fill(); g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(fx2, fy, 1.2, 0, 7); g.fill(); } }
      g.fillStyle = '#3f8a34'; g.fillRect(0, 0, 360, 96); lk3Tree(g, 40, 92, 84); lk3Tree(g, 322, 92, 84);
      g.fillStyle = '#d9b77a'; g.fillRect(100, 8, 160, 82); g.fillStyle = 'rgba(120,80,30,.25)'; for (let i = 0; i < 30; i++) g.fillRect(106 + lk3H(i + 7) * 146, 14 + lk3H(i + 31) * 70, 7, 2);
      g.fillStyle = '#c8a05a'; g.beginPath(); g.moveTo(130, 90); g.lineTo(230, 90); g.lineTo(246, 122); g.lineTo(114, 122); g.fill();
      g.strokeStyle = '#7a5226'; g.lineWidth = 4; for (const yy of [0, -8]) { g.beginPath(); g.moveTo(130, 88 + yy); g.lineTo(100, 88 + yy); g.lineTo(100, 10 + yy); g.lineTo(260, 10 + yy); g.lineTo(260, 88 + yy); g.lineTo(230, 88 + yy); g.stroke(); }
      g.fillStyle = '#5c3c18'; for (const [px, py] of [[100, 10], [140, 10], [180, 10], [220, 10], [260, 10], [100, 50], [260, 50], [100, 88], [130, 88], [230, 88], [260, 88]]) g.fillRect(px - 3, py - 14, 6, 20);
      g.fillStyle = '#fff'; g.fillRect(150, 100, 60, 16); g.fillStyle = '#3b2a12'; g.font = '800 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⬆ 羊圈', 180, 108); }), 0, 0, 360, 480);
  }
  function lk3SheepCv(f) { return lk3Cv('sheep' + f, 34, 30, g => { g.fillStyle = '#3a2f2a'; const l = f ? 2 : 0; g.fillRect(9, 20, 3, 8 - l); g.fillRect(14, 20, 3, 6 + l); g.fillRect(20, 20, 3, 8 - l); g.fillRect(25, 20, 3, 6 + l); g.fillStyle = '#fff'; for (const [cx, cy, r] of [[11, 13, 7], [18, 10, 8], [25, 13, 7], [14, 18, 7], [23, 18, 7]]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); } g.fillStyle = '#e9e4da'; g.beginPath(); g.arc(19, 19, 5, 0, 7); g.fill(); g.fillStyle = '#3a2f2a'; g.beginPath(); g.ellipse(6, 13, 5, 6, -0.2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(3, 11, 2, 2); g.fillStyle = '#f4f0e8'; g.beginPath(); g.arc(8, 7, 3.5, 0, 7); g.fill(); }); }
  function lk3Sheep(x, s, tx, i, inn, now) {
    const mv = Math.abs(tx - s.x); if (mv > 0.6) s.dir = tx < s.x ? 1 : -1; if (inn && !s.inT) s.inT = now; const f = mv > 0.4 && Math.floor(now / 130 + i) % 2 ? 1 : 0, d = s.dir || 1;
    x.fillStyle = 'rgba(20,50,15,.25)'; x.beginPath(); x.ellipse(s.x, s.y + 12, 12, 4, 0, 0, 7); x.fill();
    if (d < 0) { x.save(); x.translate(s.x, 0); x.scale(-1, 1); x.drawImage(lk3SheepCv(f), -17, s.y - 16 - f, 34, 30); x.restore(); } else x.drawImage(lk3SheepCv(f), s.x - 17, s.y - 16 - f, 34, 30);
    if (s.inT && now - s.inT < 600) { const k = (now - s.inT) / 600; x.strokeStyle = `rgba(255,232,120,${1 - k})`; x.lineWidth = 3; x.beginPath(); x.arc(s.x, s.y, 10 + k * 22, 0, 7); x.stroke(); coEmo(x, '✅', s.x, s.y - 18 - k * 14, 14); }
  }
  function lk3Dog(x, id, s, dx, now) {
    const mine = id === me.id, mv = Math.abs(dx - s.x) > 0.5 || Math.abs((s.py || s.y) - s.y) > 0.5; if (Math.abs(dx - s.x) > 0.8) s.dir = dx < s.x ? -1 : 1; s.py = s.y; if (mv) s.mt = now; const run = now - (s.mt || 0) < 160, d = s.dir || 1;
    lk3Ring(x, s.x, s.y + 14, 15, mine ? '#fff' : pcolor(id));
    chx2(x, id, s.x, s.y + 14, 40, { view: 'side', dir: d, anim: run ? 'run' : 'idle', t: now / 1000 });
    coEmo(x, '🐕', s.x - d * 17, s.y + 8 + (run ? Math.sin(now / 60) * 2 : 0), 17);
    if (mine) lk3Me(x, s.x, s.y - 30, now);
  }

  // 🚣 龙舟
  function lk3River(x, off) {
    const c = lk3Cv('river', 360, 480, g => { g.fillStyle = '#2f86c9'; g.fillRect(0, 0, 360, 480); g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 6; i++) g.fillRect(18, i * 80, 324, 34);
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const xx = 44 + lk3H(i) * 250, yy = 14 + i * 30; g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + 12, yy - 5, xx + 26, yy); g.stroke(); }
      for (const bx of [0, 342]) { g.fillStyle = '#4a9a40'; g.fillRect(bx, 0, 18, 480); g.fillStyle = '#e2cf9a'; g.fillRect(bx ? 342 : 15, 0, 3, 480); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(bx ? 340 : 18, 0, 2, 480);
        for (let i = 0; i < 12; i++) { const yy = 20 + i * 40, cx = bx + 9; if (i % 3 === 0) { g.fillStyle = '#2f7d3a'; g.beginPath(); g.arc(cx, yy, 8, 0, 7); g.fill(); g.fillStyle = '#3f9a4c'; g.beginPath(); g.arc(cx - 2, yy - 2, 5, 0, 7); g.fill(); } else if (i % 3 === 1) { g.fillStyle = '#ff5a4a'; g.fillRect(cx - 1, yy - 8, 2, 14); g.beginPath(); g.moveTo(cx + 1, yy - 8); g.lineTo(cx + 8, yy - 5); g.lineTo(cx + 1, yy - 2); g.fill(); } else { g.strokeStyle = '#2f7d3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 3, yy + 4); g.lineTo(cx - 5, yy - 5); g.moveTo(cx, yy + 4); g.lineTo(cx, yy - 7); g.moveTo(cx + 3, yy + 4); g.lineTo(cx + 5, yy - 5); g.stroke(); } } } });
    const o = ((off % 480) + 480) % 480; x.drawImage(c, 0, o - 480, 360, 480); x.drawImage(c, 0, o, 360, 480);
  }
  function lk3Rock(x, px, y, r, now) { const k = (now / 900 + px) % 1; x.strokeStyle = `rgba(255,255,255,${0.55 * (1 - k)})`; x.lineWidth = 2; x.beginPath(); x.ellipse(px, y + r * 0.35, r * (0.9 + k * 0.7), r * (0.45 + k * 0.3), 0, 0, 7); x.stroke(); coEmo(x, '🪨', px, y, r * 1.9); }
  function lk3Boat(x, g, rx, now) { // 已经搬到船的位置、转好角度了
    const v = clamp(rx.v || 0, 0, 12), ids = g.ids || [], n = Math.max(1, ids.length), sp = Math.min(14, 66 / n), ph = (rx.d || 0) * 2.4;
    if (v > 0.3) { x.strokeStyle = `rgba(255,255,255,${Math.min(0.6, 0.15 + v * 0.06)})`; x.lineWidth = 3; x.beginPath(); x.moveTo(-10, 44); x.lineTo(-18 - v * 2, 62 + v * 4); x.moveTo(10, 44); x.lineTo(18 + v * 2, 62 + v * 4); x.stroke(); }
    x.drawImage(lk3Cv('boat', 44, 104, c => { c.translate(22, 52); c.fillStyle = '#8a2418'; c.beginPath(); c.moveTo(0, -50); c.quadraticCurveTo(21, -20, 17, 30); c.quadraticCurveTo(10, 50, 0, 50); c.quadraticCurveTo(-10, 50, -17, 30); c.quadraticCurveTo(-21, -20, 0, -50); c.fill(); c.fillStyle = '#d2443a'; c.beginPath(); c.ellipse(0, 0, 14, 44, 0, 0, 7); c.fill(); c.fillStyle = '#f2c14e'; c.beginPath(); c.ellipse(0, 2, 9, 37, 0, 0, 7); c.fill(); c.fillStyle = '#b8862a'; for (let i = -3; i <= 3; i++) c.fillRect(-9, i * 10, 18, 1.5); c.fillStyle = '#c0392b'; c.beginPath(); c.arc(0, 38, 5, 0, 7); c.fill(); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(0, 38, 3, 0, 7); c.fill(); }), -22, -52, 44, 104);
    ids.forEach((id, i) => { const y = -26 + i * sp, a = Math.sin(ph + i * 0.5), mine = id === me.id; x.strokeStyle = '#7a5226'; x.lineWidth = 2; x.beginPath(); x.moveTo(-5, y); x.lineTo(-19, y + 5 + a * 6); x.moveTo(5, y); x.lineTo(19, y + 5 + a * 6); x.stroke(); if (v > 0.5 && a > 0.6) { x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(-21, y + 12, 2.5, 0, 7); x.arc(21, y + 12, 2.5, 0, 7); x.fill(); }
      x.fillStyle = mine ? '#fff' : pcolor(id); x.beginPath(); x.arc(0, y, mine ? 7 : 6, 0, 7); x.fill(); chx2(x, id, 0, y + 6, 15, { view: 'top', anim: 'idle', t: 0, shadow: false }); });
    coEmo(x, '🐲', 0, -46, 26);
  }
