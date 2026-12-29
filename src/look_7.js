  // ═════════ look_7：拔河、射箭、飞飞鸟、手势射箭 的画面（前缀 lk7；只画，不碰输赢）═════════
  // 背景画一次存成图，每格只搬图；人物用 pplDraw（外面选的那个，动作先在旁边的 Worker 画好）。
  const lk7F = {}; // 上一格几时画的：120Hz 的手机也只画 60 格
  const lk7Skip = (k, now, ms = 12) => { if (now - (lk7F[k] || 0) < ms) return true; lk7F[k] = now; return false; };
  // 大字：同一句、同一个大小只画一次
  const lk7Big = (ctx, t, x, y, size, c = '#ffe066') => { const w = size * (0.62 + [...t].reduce((s, q) => s + (q.charCodeAt(0) > 255 ? 1.05 : 0.62), 0)) / 2; pplBake(ctx, 'l7b' + t + size + c, x, y, w, size * 0.8, w, size * 0.8, g => bgkBig(g, t, 0, 0, size, c)); };
  const lk7Nm = (id, n) => pname(id).replace(/\s+/g, '').slice(0, n);
  // 有白边黑框的字（手势射箭右上角、提示）：同一句只画一次
  const lk7Txt = (ctx, t, x, y, font, c, al, bl) => { const size = +/(\d+)px/.exec(font)[1], w = size * (1 + [...t].reduce((s, q) => s + (q.charCodeAt(0) > 255 ? 1.1 : 0.66), 0)); pplBake(ctx, 'l7t' + t + font + c + al + bl, x, y, al === 'left' ? 4 : al === 'right' ? w : w / 2, size * 1.4 + 4, al === 'right' ? 4 : al === 'left' ? w : w / 2, size * 1.4 + 4, g => { g.font = font; g.textAlign = al; g.textBaseline = bl; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(t, 0, 0); g.fillStyle = c; g.fillText(t, 0, 0); }); };
  // 小牌子：半透明底 + 字（同一句只画一次）
  const lk7Pill = (ctx, t, x, y, size, c = '#fff', bg = 'rgba(42,27,61,.78)') => { const w = size * (1 + [...t].reduce((s, q) => s + (q.charCodeAt(0) > 255 ? 1.04 : 0.62), 0)) / 2; pplBake(ctx, 'l7p' + t + size + c + bg, x, y, w, size, w, size, g => { bgkB(g, bg, -w + 1, -size * 0.8, w * 2 - 2, size * 1.6, size * 0.8); g.font = `800 ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, 0, size * 0.06); }); };
  const lk7Arrow = (g, L, c = '#ff5a4a') => { bgkL(g, BGK_INK, 5, -L, 0, 0, 0); bgkL(g, '#c98a4b', 2.6, -L, 0, 0, 0); bgkP(g, '#e8eef4', BGK_INK, 1.4, q => { q.moveTo(7, 0); q.lineTo(-3, -4); q.lineTo(-3, 4); q.closePath(); }); for (const d of [-1, 1]) bgkP(g, c, BGK_INK, 1.4, q => { q.moveTo(-L + 11, 0); q.lineTo(-L + 6, d * 6); q.lineTo(-L - 5, d * 6); q.lineTo(-L, 0); q.closePath(); }); }; // 箭尖在 (0,0)，朝右

  // ───────── 💪 拔河：运动会，中间一摊烂泥 ─────────
  function lk7TugBg(x, W, H, gy) {
    bgkSky(x, W, H, [0, '#3f9fe8', 0.4, '#8fd4f7', 0.62, '#e6f7e2', 1, '#e6f7e2'], { sun: [W * 0.82, gy * 0.2, Math.min(34, W * 0.07), '#fff0b0'], seed: 4 });
    for (const [a, b, s] of [[0.16, 0.24, 26], [0.56, 0.14, 20], [0.94, 0.36, 24]]) bgkCloud(x, W * a, gy * b, s, '#ffffff', '#cfe6f5');
    const sh = Math.min(W > H * 1.3 ? 76 : 130, gy * 0.27), sy = gy - 34 - sh; for (let a = 20; a < W + 40; a += 62) bgkTree(x, a, sy + 12, 58 + (a * 7) % 18, { c: a % 4 ? '#4fae6a' : '#3f9a5a', lw: 2.4 });
    lk3Crowd(x, 0, sy, W, sh); x.fillStyle = '#f4f0e4'; x.fillRect(0, sy + sh, W, 9); x.fillStyle = BGK_INK; x.fillRect(0, sy - 3, W, 3); x.fillRect(0, sy + sh + 9, W, 2.4);
    for (let a = 0; a < W; a += 46) { const c = a < W / 2 ? '#ff6b5a' : '#4fb8f0'; bgkP(x, c, BGK_INK, 2, q => { q.moveTo(a, sy + sh); q.lineTo(a + 46, sy + sh); q.lineTo(a + 46, sy + sh + 9); q.quadraticCurveTo(a + 23, sy + sh + 24, a, sy + sh + 9); q.closePath(); }); }
    const fy = Math.max(12, sy - 40); bgkWire(x, -6, fy, W + 6, fy, 12, BGK_INK, 2); for (let i = 0; i < 13; i++) { const [px, py] = bgkOnWire(-6, fy, W + 6, fy, 12, (i + 0.5) / 13); bgkP(x, ['#ff6b5a', '#ffd84a', '#5ac8ff', '#8dffb8'][i % 4], BGK_INK, 1.6, q => { q.moveTo(px - 8, py); q.lineTo(px + 8, py); q.lineTo(px, py + 15); q.closePath(); }); }
    const g0 = sy + sh + 22; x.fillStyle = bgkG(x, 0, g0, 0, H, 0, '#8fd46a', 0.4, '#6fbe52', 1, '#4a9a40'); x.fillRect(0, g0, W, H - g0); x.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i < 6; i += 2) x.fillRect(i * W / 6, g0, W / 6, H - g0);
    x.fillStyle = bgkG(x, 0, 0, W, 0, 0, 'rgba(255,70,60,.3)', 0.42, 'rgba(255,70,60,0)', 0.58, 'rgba(50,150,255,0)', 1, 'rgba(50,150,255,.32)'); x.fillRect(0, g0, W, H - g0);
    const r = rng32(9); for (let i = 0; i < 22; i++) bgkTuft(x, r() * W, gy + 24 + r() * Math.max(10, H - gy - 30), 9, i % 2 ? '#4f9f43' : '#8fdc6e');
  }
  const lk7Mud = (ctx, x, y, w) => pplBake(ctx, 'l7mud' + w, x, y, w + 12, w * 0.34 + 10, w + 12, w * 0.4 + 14, g => { bgkE(g, '#5a7f34', 0, 2, w + 7, w * 0.34 + 6); bgkE(g, '#8a5a34', 0, 0, w, w * 0.32, BGK_INK, 3); bgkE(g, '#6f4526', 2, 3, w * 0.86, w * 0.24); bgkE(g, '#a8744a', -w * 0.3, -w * 0.12, w * 0.22, w * 0.05); for (const [a, b, s] of [[0.3, 0.06, 0.09], [-0.42, 0.1, 0.07], [0.02, -0.12, 0.06]]) bgkE(g, '#9a683e', w * a, w * b, w * s, w * s * 0.7, '#5a3820', 1.6); });
  const lk7Duck = (ctx, x, y, s, d = 1) => { const w = s * 1.5; pplBake(ctx, 'l7duck' + s + d, x, y, w, w, w, s * 0.6, g => { g.scale(d, 1); bgkP(g, '#ffd43b', BGK_INK, 2, q => { q.moveTo(-s, -s * 0.5); q.quadraticCurveTo(-s * 0.9, s * 0.3, 0, s * 0.3); q.quadraticCurveTo(s * 0.8, s * 0.3, s * 0.7, -s * 0.3); q.quadraticCurveTo(-s * 0.2, -s * 0.5, -s, -s * 0.5); q.closePath(); }); bgkE(g, '#ffd43b', s * 0.5, -s * 0.72, s * 0.42, s * 0.42, BGK_INK, 2); bgkP(g, '#ff8a3c', BGK_INK, 1.6, q => { q.moveTo(s * 0.86, -s * 0.8); q.lineTo(s * 1.24, -s * 0.62); q.lineTo(s * 0.86, -s * 0.5); q.closePath(); }); bgkE(g, BGK_INK, s * 0.6, -s * 0.82, s * 0.08); }); };
  // o = { g, n: 每人几下, show: 绳子在哪（-1 红赢 … 1 蓝赢）, run, fin: 结束几秒了（没结束 = null）, win: 0 红 1 蓝 -1 平手 }
  function lk7Tug(cv, o, now) {
    if (lk7Skip('tug', now)) return; const f = bgkFit(cv); if (!f) return; const [ctx, W, H, dpr] = f, g = o.g, T = now / 1000, land = W > H * 1.3, by = land ? 104 : Math.round(H * 0.17), gy = Math.round(H - by), L = tg.look || (tg.look = { p: {}, k: '' }), dt = Math.min(0.05, (now - (L.at || now)) / 1000); L.at = now;
    const teams = [0, 1].map(k => g.ids.filter(id => tgTeam(g, id) === k)), big = Math.max(teams[0].length, teams[1].length), pit = Math.round(clamp(W * 0.1, 34, 60)), h = Math.round(Math.min(H * (land ? 0.36 : 0.27), big <= 2 ? 118 : big <= 4 ? 98 : 82, W * 0.27)), D = pit + h * 0.42, sp = Math.min(h * 0.62, Math.max(12, (W / 2 - D - h * 0.5) / Math.max(1, big - 1)));
    if (L.k !== h + '|' + g.ids.length) { L.k = h + '|' + g.ids.length; for (const k of [0, 1]) pplWarm(teams[k], h * dpr, [{ anim: 'pull', dir: k ? -1 : 1 }, { anim: 'idle', dir: k ? -1 : 1 }, { anim: 'pull', dir: k ? -1 : 1, mood: 'scared' }, { anim: 'cheer', dir: k ? -1 : 1 }, { anim: 'fall', dir: k ? -1 : 1 }, { anim: 'down', dir: k ? -1 : 1 }]); }
    bgkBlit(ctx, bgkLayer('lk7tug' + W + 'x' + H + '|' + gy, W, H, dpr, x => lk7TugBg(x, W, H, gy), 1), 0, 0, 1, dpr);
    const fin = o.fin, s = o.show, shk = o.run ? Math.sin(now / 37) * Math.min(1.6, 0.5 + Math.abs(s) * 1.4) : 0, px = Math.round(W / 2 - s * D * 0.8), rx = px + s * D + shk, loser = o.win < 0 ? -1 : 1 - o.win, my = gy - h * 0.02, ry = gy - h * 0.43;
    lk7Mud(ctx, px, gy + 2, pit); if (fin == null || fin < 0.45) lk7Duck(ctx, px + pit * 0.42, gy + 1 + Math.sin(T * 2.2) * 1.5, 8, Math.sin(T * 0.5) > 0 ? 1 : -1);
    const at = [], put = (k, i, id) => { const sd = k ? 1 : -1, r = i % 2, bx = rx + sd * (D + i * sp), n = o.n[id] || 0, p = L.p[id] || (L.p[id] = { n, kick: 0, ph: i * 0.37, rate: 0 }); if (n !== p.n) { p.kick = 1; p.rate += (n - p.n) * 0.5; p.n = n; } p.kick = Math.max(0, p.kick - dt * 7); p.rate *= Math.pow(0.2, dt); p.ph += dt * (0.55 + Math.min(1.5, p.rate * 0.3));
      let x = bx + sd * p.kick * 3.5, y = gy + (r ? 15 : -7), a = o.run ? 'pull' : 'idle', t = o.run ? p.ph : T + i * 0.4, m, rot = 0;
      if (o.run && s * (k ? -1 : 1) > 0.5) m = 'scared';
      if (fin != null) { if (loser === k) { const q = clamp((fin - 0.1 - i * 0.06) / 0.42, 0, 1); x = bx + (px + sd * (i * pit * 0.34 - pit * 0.2) - bx) * q; y += (gy - y + (r ? 9 : 2)) * q - Math.sin(q * Math.PI) * h * 0.4; a = q < 1 ? 'fall' : 'down'; t = T + i * 0.3; rot = q < 1 ? sd * q * -0.9 : 0; if (q >= 1 && !p.wet) { p.wet = now; if (!L.wet) { L.wet = 1; sfx.gLand(1); sfx.fart(0.7); fx.vib(60); } } } else if (loser < 0) { const q = Math.min(1, fin / 0.3); x += sd * 26 * q; a = q < 1 ? 'fall' : 'down'; t = T + i * 0.3; } else { a = fin < 0.4 ? 'pull' : 'cheer'; x += sd * Math.min(1, fin / 0.3) * 10; t = T + i * 0.17; } }
      at.push({ id, k, i, x, y, a, t, m, rot, n, p, sd }); };
    teams.forEach((l, k) => l.forEach((id, i) => put(k, i, id))); at.sort((a, b) => a.y - b.y || b.i - a.i);
    const top = [0, 1].map(k => teams[k].reduce((b, id) => ((o.n[id] || 0) > (o.n[b] || 0) ? id : b), teams[k][0]));
    const rope = () => { const end = k => { const l = teams[k].length; return rx + (k ? 1 : -1) * (D + (l - 1) * sp + h * 0.42); }, cut = fin != null, sag = cut ? Math.min(1, fin * 3) * h * 0.36 : o.run ? 0 : h * 0.09, line = (a, b, y1) => { for (const [c, w, ds] of [[BGK_INK, 8.5, null], ['#e0b46c', 5.4, null], ['#a87838', 5.4, [4, 7]]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(ds || []); ctx.lineDashOffset = -s * D; ctx.beginPath(); ctx.moveTo(a, ry); ctx.quadraticCurveTo((a + b) / 2, ry + sag * 2, b, y1); ctx.stroke(); } ctx.setLineDash([]); };
      ctx.lineCap = 'round'; if (cut && loser < 0) { line(end(0), rx - 34, gy - 4); line(rx + 34, end(1), ry); } else line(end(0), end(1), ry); if (!(cut && loser < 0)) { const w = Math.sin(T * 5) * 0.12 - clamp(s, -1, 1) * 0.35; ctx.save(); ctx.translate(rx, ry + sag); ctx.rotate(w); bgkP(ctx, '#ff4d4d', BGK_INK, 2.4, q => { q.moveTo(-7, -4); q.lineTo(7, -4); q.lineTo(5, 9); q.lineTo(13, 27); q.lineTo(1, 22); q.lineTo(-10, 28); q.lineTo(-5, 9); q.closePath(); }); ctx.restore(); } };
    let roped = 0; for (const q of at) { if (!roped && q.y > gy) { roped = 1; rope(); } const mine = q.id === me.id; if (o.run && q.p.rate > 1.2) bgkPuff(ctx, q.x - q.sd * h * 0.12, q.y, h * 0.11, (T * 2.1 + q.i * 0.3) % 1, '#e6d3a8', q.sd > 0 ? -1 : 1);
      pplDraw(ctx, q.id, q.x, q.y, h, { anim: q.a, t: q.t, dir: q.k ? -1 : 1, mood: q.m, rot: q.rot, ring: mine && fin == null ? '#ffe066' : undefined }); } if (!roped) rope();
    for (const q of at) { const mine = q.id === me.id, k = q.p.wet ? (now - q.p.wet) / 700 : 9; if (k < 1) { bgkPuff(ctx, q.x, gy, h * 0.34, k, '#7a4c2a'); bgkPuff(ctx, q.x, gy - 4, h * 0.22, Math.min(1, k * 1.3), '#a8744a'); } if (q.p.wet && k > 0.3) bgkStars(ctx, q.x, q.y - h * 0.8, h * 0.2, T + q.i, 2);
      if (fin == null && (mine || sp >= 38 || q.id === top[q.k])) { const ty = q.y - h * 1.02 - (sp < 38 && !mine ? 16 : 0) - (q.i % 2 && sp < 60 ? 13 : 0); pplTag(ctx, mine ? '你' : lk7Nm(q.id, 4), clamp(q.x, 32, W - 32), ty, 11, TEAMCOL[q.k], mine); if (o.run && q.n > 4 && q.id === top[q.k]) lk2E(ctx, '🔥', q.x, ty - 15 + Math.sin(T * 6) * 1.5, 15); } }
    if (fin != null && fin > 0.5 && loser >= 0) lk7Duck(ctx, px, gy - h * 0.95 + Math.sin(T * 4) * 2, 11, loser ? -1 : 1);
    if (fin != null && fin > 0.35) lk7Big(ctx, loser < 0 ? '绳子断了！' : (o.win ? '蓝队' : '红队') + '赢了！', W / 2, Math.max(land ? 40 : 70, gy - h * 1.9), land ? 40 : 46, loser < 0 ? '#ffe066' : o.win ? '#7fd6ff' : '#ff9a8a');
  }

  // ───────── 🎯 射箭：草地靶场（azDef 的 360×560 坐标；横的时候两边也画满，朋友站两边）─────────
  function lk7ArchBg(x, W, H, ox, oy, sc) {
    const hz = oy + 318 * sc, cx = ox + 180 * sc; bgkSky(x, W, H, [0, '#4aa6ea', 0.35, '#9bdaf8', 0.56, '#eaf8e4', 1, '#eaf8e4'], { sun: [cx + 120 * sc, oy + 74 * sc, 24 * sc, '#fff0b0'], seed: 8 });
    for (const [a, b, s] of [[0.1, 0.12, 24], [0.5, 0.07, 18], [0.9, 0.2, 22]]) bgkCloud(x, W * a, H * b, s * Math.min(1.5, Math.max(1, sc)), '#ffffff', '#cfe6f5');
    const r = rng32(21), hill = (c, h, w) => bgkP(x, c, null, 0, q => { q.moveTo(0, hz + 4); for (let a = -w; a < W + w; a += w) { const t = h * (0.6 + r() * 0.5); q.quadraticCurveTo(a + w / 2, hz - t * 2, a + w, hz - t * 0.3); } q.lineTo(W, hz + 4); q.closePath(); }); hill('#a7d9b4', 58 * sc, 150 * sc); hill('#7cc48a', 34 * sc, 110 * sc);
    for (let a = 14 * sc; a < W; a += (34 + r() * 22) * sc) bgkTree(x, a, hz + 4 * sc, (44 + r() * 22) * sc, { c: r() < 0.5 ? '#4fae6a' : '#3f9a5a', lw: 2 });
    x.fillStyle = bgkG(x, 0, hz, 0, H, 0, '#93d86c', 0.35, '#72c053', 1, '#4a9a40'); x.fillRect(0, hz, W, H - hz);
    bgkP(x, 'rgba(255,255,255,.16)', null, 0, q => { q.moveTo(cx - 92 * sc, hz); q.lineTo(cx + 92 * sc, hz); q.lineTo(cx + 260 * sc, H); q.lineTo(cx - 260 * sc, H); q.closePath(); }); for (const d of [-1, 1]) bgkL(x, 'rgba(255,255,255,.75)', 3, cx + d * 92 * sc, hz, cx + d * 260 * sc, H);
    x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, oy + 486 * sc, W, 4 * sc);
    for (let i = 0; i < 26; i++) bgkTuft(x, r() * W, hz + 24 * sc + r() * (H - hz - 30 * sc), 8 * sc, i % 2 ? '#4f9f43' : '#a8e688'); for (let i = 0; i < 9; i++) { const a = r() * W, b = hz + 40 * sc + r() * (H - hz - 50 * sc); bgkE(x, ['#fff', '#ffd84a', '#ff9ad5'][i % 3], a, b, 3 * sc); bgkE(x, '#ffb03c', a, b, 1.3 * sc); }
  }
  const lk7Target = (ctx, x, y, rot) => { const paint = g => { for (const d of [-1, 1]) { bgkL(g, BGK_INK, 13, d * 62, 60, d * 92, 186); bgkL(g, '#a8703c', 8, d * 62, 60, d * 92, 186); } bgkE(g, '#c79a4a', 0, 4, 134, 134, BGK_INK, 4); bgkE(g, '#e6c271', 0, 0, 131, 131); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; bgkL(g, '#b88a3a', 2, Math.cos(a) * 126, Math.sin(a) * 126, Math.cos(a + 0.05) * 132, Math.sin(a + 0.05) * 132); } ['#ffffff', '#33304a', '#3b9ae8', '#f0503f', '#ffd23a'].forEach((c, i) => { const q = 125 - i * 25; bgkE(g, c, 0, 0, q, q, 'rgba(42,27,61,.55)', 1.6); bgkE(g, null, 0, 0, q - 12.5, q - 12.5, i === 1 ? 'rgba(255,255,255,.35)' : 'rgba(42,27,61,.25)', 1); }); bgkP(g, 'rgba(255,255,255,.18)', null, 0, q => { q.arc(0, 0, 124, 3.5, 5.6); q.quadraticCurveTo(10, -60, -100, -40); q.closePath(); }); bgkTx(g, '10', 0, 1, 11, '#7a4a10', { s: 0 }); };
    if (rot) { const o = pplGet('l7tg', ctx.getTransform().a, 138, 138, 138, 196, paint); ctx.save(); ctx.translate(x, y + 150); ctx.rotate(rot); ctx.translate(0, -150); const m = ctx.getTransform(), z = Math.hypot(m.a, m.b); ctx.drawImage(o.c, -o.x / z, -o.y / z, o.c.width / z, o.c.height / z); ctx.restore(); } else pplBake(ctx, 'l7tg', x, y, 138, 138, 138, 196, paint); };
  const lk7Stuck = (ctx, x, y, c, gold) => pplBake(ctx, 'l7st' + c + (gold ? 1 : 0), x, y, 6, 6, 20, 32, g => { bgkE(g, 'rgba(42,27,61,.4)', 1, 2, 4, 3); g.rotate(1.12); bgkL(g, BGK_INK, 5, 0, 0, 22, 0); bgkL(g, gold ? '#ffd43b' : '#c98a4b', 2.6, 0, 0, 22, 0); bgkP(g, gold ? '#ffd43b' : c, BGK_INK, 1.6, q => { q.moveTo(15, 0); q.lineTo(19, -6); q.lineTo(28, -6); q.lineTo(24, 0); q.lineTo(28, 6); q.lineTo(19, 6); q.closePath(); }); });
  const lk7Balloon = (ctx, x, y, r, c = '#ff5a8a') => pplBake(ctx, 'l7bl' + r + c, x, y, r + 4, r * 1.2 + 4, r + 4, r * 2.6, g => { bgkP(g, null, 'rgba(42,27,61,.7)', 1.6, q => { q.moveTo(0, r * 1.25); q.quadraticCurveTo(r * 0.4, r * 1.8, 0, r * 2.4); }); bgkP(g, c, BGK_INK, 2, q => { q.moveTo(-4, r * 1.35); q.lineTo(4, r * 1.35); q.lineTo(0, r * 1.05); q.closePath(); }); bgkE(g, c, 0, 0, r, r * 1.16, BGK_INK, 2.4); bgkE(g, 'rgba(255,255,255,.6)', -r * 0.36, -r * 0.45, r * 0.2, r * 0.32, null, 0, 0.5); });
  // 站在旁边的朋友：射到好的会跳，脱靶会哭；第一名头上有皇冠。W = 每边可以站多宽
  function lk7ArchPals(ctx, s, env, list, xs, y, h) {
    const T = env.now / 1000, best = Math.max(1, ...env.board.map(b => b.sc)); s.see = s.see || {};
    list.forEach((b, i) => { const q = s.see[b.id] || (s.see[b.id] = { sc: b.sc, at: -1e9, d: 0 }); if (b.sc !== q.sc) { q.d = b.sc - q.sc; q.sc = b.sc; q.at = env.now; } const x = xs[i], k = (env.now - q.at) / 1000, good = k < 1.3 && q.d >= 9;
      pplDraw(ctx, b.id, x, y, h, { anim: good ? 'cheer' : k < 0.9 ? 'wave' : 'idle', t: T + i * 0.4, view: 'front' }); pplTag(ctx, `${lk7Nm(b.id, 3)} ${b.sc}`, x, y + 12 + (list.length > 2 && h < 60 && i % 2 ? 15 : 0), 10, pcolor(b.id)); if (k < 1.4) s.busy = 1;
      if (b.sc >= best) lk2E(ctx, '👑', x, y - h - 5, 15); else if (b.d) lk2E(ctx, '✅', x + h * 0.3, y - h * 0.9, 11);
      if (k < 1) { ctx.globalAlpha = Math.min(1, (1 - k) * 3); lk7Big(ctx, '+' + q.d, x, y - h - 14 - k * 16, q.d >= 9 ? 20 : 15, q.d >= 9 ? '#ffe066' : '#ffffff'); ctx.globalAlpha = 1; } });
  }
  const lk7Xs = (n, x0, x1) => Array.from({ length: n }, (_, i) => (n < 2 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1)));
  function lk7ArchSide(ctx, f, s, env) { // 整张画布的底 + （横的时候）两边的朋友
    const { W, H, ox, oy, sc, dpr } = f, cx = ctx; let c = s.scn; if (!c) c = s.scn = document.createElement('canvas'); if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); s.scAt = 0; }
    if (env.now - (s.scAt || 0) >= (s.busy ? 40 : 80)) { s.scAt = env.now; ctx = c.getContext('2d', { alpha: false }); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); lk7ArchScene(ctx, f, s, env); } cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(c, 0, 0); cx.restore();
  }
  function lk7ArchScene(ctx, f, s, env) {
    const { W, H, ox, oy, sc, dpr } = f; bgkBlit(ctx, bgkLayer('l7ar' + W + 'x' + H, W, H, dpr, x => lk7ArchBg(x, W, H, ox, oy, sc), 1), 0, 0, 1, dpr);
    if (s.wide === undefined || s.wk !== W + 'x' + H) { s.wk = W + 'x' + H; s.wide = ox > 110; const hs = (s.wide ? Math.min(104 * sc, ox * 0.36) : 56 * sc) * dpr; pplWarm(env.board.filter(b => b.id !== me.id).map(b => b.id), hs, [{ anim: 'idle', view: 'front' }, { anim: 'cheer', view: 'front' }, { anim: 'wave', view: 'front' }]); pplWarm([me.id], 116 * sc * dpr, [{ anim: 'aim', view: 'back', one: 1 }, { anim: 'cheer', view: 'front' }]); }
    const o = env.board.filter(b => b.id !== me.id).slice(0, 6); s.busy = 0;
    if (!s.wide) { const L = o.filter((_, i) => i % 2 === 0), R = o.filter((_, i) => i % 2), sp = n => (n > 2 ? 26 : 34); ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc); lk7ArchPals(ctx, s, env, L, lk7Xs(L.length, L.length < 2 ? 70 : sp(L.length), L.length < 2 ? 70 : 112), 488, 56); lk7ArchPals(ctx, s, env, R, lk7Xs(R.length, R.length < 2 ? 290 : 248, R.length < 2 ? 290 : 360 - sp(R.length)), 488, 56); ctx.restore(); return; }
    const h = Math.min(104 * sc, ox * 0.36), y = oy + 486 * sc, L = o.filter((_, i) => i % 2 === 0), R = o.filter((_, i) => i % 2), a0 = Math.max(34, nzAt(0) + 30), a1 = Math.max(34, nzAt(1) + 30);
    lk7ArchPals(ctx, s, env, L, lk7Xs(L.length, a0 + (L.length < 3 ? ox * 0.12 : 0), ox - 26), y, h); lk7ArchPals(ctx, s, env, R, lk7Xs(R.length, W - ox + 26, W - a1 - (R.length < 3 ? ox * 0.12 : 0)), y, h);
  }
  function lk7Arch(ctx, s, env) {
    const T = env.now / 1000, tx = s.tx || 180, gold = s.n >= 7, wob = s.hitAt ? Math.max(0, 1 - (env.now - s.hitAt) / 260) : 0; lk7Target(ctx, tx, 230, wob ? Math.sin(env.now / 22) * 0.03 * wob : 0);
    const c = env.g.ids.includes(me.id) ? pcolor(me.id) : '#ff5a4a'; for (const p of s.shots) if (!p.off) lk7Stuck(ctx, tx + p.dx, 230 + p.dy, c, p.gold);
    if (s.bal) { const b = azArBal(s, env.t); lk7Balloon(ctx, b.x, b.y, 17); }
    // 瞄准线：先上下一条，再左右一条
    if (s.ph !== 'fly' && !s.over && env.t > 0) { const ln = (a, b, d, e, on) => { bgkL(ctx, 'rgba(42,27,61,.45)', 5, a, b, d, e); bgkL(ctx, on ? '#fff' : '#ffe066', 2.4, a, b, d, e); }; ln(s.ax, 74, s.ax, 400, s.ph === 'x'); if (s.ph === 'y') { ln(8, s.ay, 352, s.ay, 1); bgkE(ctx, null, s.ax, s.ay, 12, 12, BGK_INK, 5); bgkE(ctx, null, s.ax, s.ay, 12, 12, '#ff4d4d', 2.6); } }
    // 我：背对着，拉弓；射中跳起来，脱靶低头
    if (env.g.ids.includes(me.id)) { const r = s.re && env.now - s.re.at < 900 ? s.re : null, x = 180 + (s.ph === 'fly' ? 0 : (s.ax - 180) * 0.05), y = 540, pull = s.ph === 'y' ? 1 : s.ph === 'fly' ? 0 : 0.45;
      pplDraw(ctx, me.id, x, y, 116, r ? { anim: r.p >= 9 ? 'cheer' : r.p ? 'idle' : 'cry', t: T, view: 'front', mood: r.p && r.p < 9 ? 'happy' : undefined } : { anim: 'aim', t: 0, view: 'back' });
      if (!r) { const bx = x - 30, by = y - 78, an = Math.atan2(230 - by, tx - bx) + 1.5708, g = gold; lk7Bow(ctx, bx, by, an * 0.5, pull, g ? '#ffd43b' : '#c8743a', s.ph !== 'fly' ? (g ? '#ffd43b' : c) : null); } if (env.board.length > 1 && s.score > 0 && env.board.every(b => b.sc <= s.score)) lk2E(ctx, '👑', x, y - 128, 20); }
    if (s.ph === 'fly') { const k = 1 - s.fly / 0.32, x = 160 + (s.ax - 160) * k, y = 440 + (s.ay - 440) * k - Math.sin(k * Math.PI) * 26, z = 1.5 - k * 0.8; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(s.ay - 440 - Math.cos(k * Math.PI) * 80, s.ax - 160)); ctx.scale(z, z); if (gold) bgkGlow(ctx, -10, 0, 34, '#ffd43b', 0.8); lk7Arrow(ctx, 40, gold ? '#ffd43b' : c); ctx.restore(); }
    // 字：还有几支、要几环才赢
    const o = env.board.filter(b => b.id !== me.id).sort((a, b) => b.sc - a.sc)[0], gap = o ? o.sc - s.score : 0; if (s.over) { lk7Big(ctx, `射完了！${s.score} 分`, 180, 58, 26); return; } if (env.t <= 0) return;
    lk7Pill(ctx, gold ? '✨ 最后一支 · 黄金箭 算两倍' : `第 ${s.n + 1} / 8 支${s.n >= 4 ? ' · 靶会动' : ''}`, 180, 62, 13, gold ? '#2a1b3d' : '#fff', gold ? '#ffe066' : 'rgba(42,27,61,.78)'); const nm = o && lk7Nm(o.id, 4);
    if (s.bal) lk7Pill(ctx, '🎈 打爆气球 +12', 180, 88, 12, '#fff', '#e0417a'); else if (o && gold && gap >= 0) { const nd = Math.floor(gap / 2) + 1; lk7Pill(ctx, nd <= 10 ? `要 ${nd} 环以上才赢 ${nm}` : `${nm} 领先 ${gap} 分`, 180, 88, 12, '#fff', '#d8382f'); } else if (o && s.n) lk7Pill(ctx, gap > 0 ? `落后 ${nm} ${gap} 分` : gap < 0 ? `你领先 ${-gap} 分` : `跟 ${nm} 平手`, 180, 88, 12);
    if (!s.n || s.ph === 'y' && s.n < 2) lk7Pill(ctx, s.ph === 'x' ? '👆 点一下：定左右' : '👆 再点一下：射！', 180, 392, 14);
  }

  // ───────── 🐤 飞飞鸟：自己的人物背着小翅膀飞；朋友排在后面（同一条路，晚一点点到，不会叠成一团）─────────
  const lk7Wing = (ctx, x, y, h, up, c) => { const m = ctx.getTransform(), z = Math.hypot(m.a, m.b), o = pplGet('l7wg' + h.toFixed(1) + up + c, z, h * 0.62, h * 0.5, h * 0.2, h * 0.5, g => { const d = up ? -1 : 0.75; bgkP(g, '#ffffff', BGK_INK, Math.max(1.6, h * 0.04), q => { q.moveTo(0, h * 0.06); q.quadraticCurveTo(-h * 0.2, h * 0.4 * d, -h * 0.56, h * 0.42 * d); q.quadraticCurveTo(-h * 0.5, h * 0.26 * d, -h * 0.42, h * 0.2 * d); q.quadraticCurveTo(-h * 0.42, h * 0.1 * d, -h * 0.3, h * 0.06 * d); q.quadraticCurveTo(-h * 0.2, -h * 0.02 * d, 0, -h * 0.06); q.closePath(); }); bgkL(g, c, Math.max(1.4, h * 0.035), -h * 0.1, h * 0.12 * d, -h * 0.38, h * 0.32 * d); }); ctx.drawImage(o.c, x - o.x / z, y - o.y / z, o.c.width / z, o.c.height / z); };
  function lk7Flyer(ctx, id, x, y, h, vy, now, mine, ko) { // (x, y) = 会撞到的圈的正中间
    const c = pcolor(id), T = now / 1000, rot = ko == null ? clamp(vy / 1300, -0.28, 0.5) : ko, up = ko == null ? (vy < -60 ? (now / 70 | 0) % 2 : 1) : 1; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); lk7Wing(ctx, -h * 0.12, -h * 0.02, h, up, c); ctx.restore();
    pplDraw(ctx, id, x, y + h * 0.47, h, { anim: ko != null ? 'hit' : vy < 40 ? 'jump' : 'fall', t: ko != null ? 0.1 : vy < 40 ? 0.12 : T, rot, shadow: false }); if (mine && ko == null) { const w = Math.sin(T * 7) * 1.5; pplBake(ctx, 'l7you', x, y - h * 0.62 + w, 13, 16, 13, 4, g => { bgkP(g, '#ffe066', BGK_INK, 1.8, q => { q.moveTo(-6, -4); q.lineTo(6, -4); q.lineTo(0, 3); q.closePath(); }); bgkB(g, '#ffe066', -11, -15, 22, 12, 5, BGK_INK, 1.8); g.fillStyle = '#ffe066'; g.fillRect(-4, -5, 8, 3); g.fillStyle = BGK_INK; g.font = '900 9px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('你', 0, -8.6); }); }
  }
  function lk7FlapFront(ctx, W, Hc, gy, off, sc, dpr) { // 地面和小草往后跑（一小条图，重复贴）
    const w = 240, h = Hc - gy, o = bgkLayer('l7fg' + h, w, h + 14, dpr, x => { x.translate(0, 14); for (let i = 0; i < 9; i++) bgkTuft(x, 14 + i * 27, 3, 12 + (i * 5) % 7, i % 2 ? '#5fae4a' : '#8fdc6e'); x.fillStyle = '#8fd66a'; x.fillRect(0, 0, w, 9); x.fillStyle = '#5aa83f'; for (let i = 0; i < 12; i++) bgkP(x, '#8fd66a', null, 0, q => q.arc(10 + i * 20, 8, 7, 0, 3.15)); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, 0, w, 2); });
    const s = ((off % w) + w) % w; for (let a = -s; a < W; a += w) bgkBlit(ctx, o, a, gy - 14, 1, dpr);
  }
  const lk7Splat = (ctx, x, y, r, k) => pplBake(ctx, 'l7sp' + r + k, x, y, r * 1.5, r * 1.4, r * 1.5, r * 2.2, g => { const q0 = rng32(k * 31 + 5), pts = 11; for (const [c, m] of [['#a81f1a', 1.08], ['#f0402f', 0.98]]) bgkP(g, c, null, 0, q => { const u = rng32(k * 31 + 5); for (let i = 0; i < pts; i++) { const a = i / pts * 6.283, d = r * m * (i % 2 ? 0.62 : 0.95 + u() * 0.35); q.lineTo(Math.cos(a) * d, Math.sin(a) * d); } q.closePath(); }); for (const d of [-0.4, 0.05, 0.5]) bgkP(g, '#f0402f', null, 0, q => q.roundRect(d * r - r * 0.08, 0, r * 0.17, r * (1 + q0() * 0.9), r * 0.08)); for (let i = 0; i < 7; i++) bgkE(g, '#ffe08a', (q0() - 0.5) * r, (q0() - 0.5) * r, r * 0.07, r * 0.045); bgkE(g, 'rgba(255,255,255,.5)', -r * 0.3, -r * 0.35, r * 0.16, r * 0.09, null, 0, -0.5); });
  // 上面一排：谁还在飞，谁撞在第几根
  const lk7FlapRow = (ctx, g, W, y) => { const n = g.ids.length, st = Math.min(32, (W - 30) / n), x0 = -(n - 1) * st / 2, sc = g.ids.map(id => (fl.dead[id] != null ? FL.score(fl.dead[id]) : -1)); pplBake(ctx, 'l7ff' + g.ids.join() + sc.join() + st, W / 2, y, 16 - x0, 16, 16 - x0, 20, q => g.ids.forEach((id, i) => { const k = sc[i]; q.save(); q.translate(x0 + i * st, 0); if (k >= 0) q.globalAlpha = 0.55; bgkFace(q, id, 0, 0, 12, k >= 0 ? 'ko' : 'ok'); q.globalAlpha = 1; if (k >= 0) bgkTx(q, String(k), 0, 11, 11, '#ff9a7a'); q.restore(); })); };

  // ───────── 🏹 手势射箭：朋友站在草堆上看你射，右下角是自己在拉弓 ─────────
  // 弓：画在 (0,0) 手的地方，朝上；pull 0–1；arrow = 箭的颜色（没有 = 不画箭）。射箭和手势射箭共用
  function lk7Bow(ctx, x, y, an, pull, wood, arrow) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.lineCap = 'round'; for (const [c, w] of [[BGK_INK, 9], [wood, 5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-40, 12); ctx.quadraticCurveTo(-20, -14, 0, -12); ctx.quadraticCurveTo(20, -14, 40, 12); ctx.stroke(); }
    bgkL(ctx, '#fff', 1.6, -40, 12, 0, 12 + pull * 22, 40, 12); if (arrow) { ctx.translate(0, -26 + pull * 22); ctx.rotate(-1.5708); lk7Arrow(ctx, 44, arrow); } ctx.restore();
  }
  // 草堆上面最多站 7 个：分数高的先。回传每个人在世界里的 x（米），射到人要用
  const lk7BowIds = G => G.ids.filter(id => id !== me.id).slice(0, 7), lk7BowX = (n, i) => (n < 2 ? 0 : -1.32 + 2.64 * i / (n - 1));
  function lk7BowPals(cx, G, v, now) { // 朋友那一排存成一张图，一秒更新 12 次（有人在跳：25 次），每格只搬图
    if (G.ids.length < 2) return; const k = v.f / BW.D, z = cx.getTransform().a, x0 = Math.max(0, Math.round(v.W / 2 - 1.75 * k)), y1 = Math.round(v.P(0, BW.BALE_H, -BW.D).y + 32), w = Math.round((v.W - x0 * 2) * z), hh = Math.round(y1 * z); if (w < 2 || hh < 2) return; const o = bw.pl || (bw.pl = { c: document.createElement('canvas'), at: 0, busy: 0 }); if (o.c.width !== w || o.c.height !== hh) { o.c.width = w; o.c.height = hh; o.at = 0; }
    if (now - o.at >= (o.busy ? 40 : 80)) { o.at = now; const g = o.c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, hh); g.setTransform(z, 0, 0, z, -x0 * z, 0); o.busy = lk7BowPals2(g, G, v, now); }
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(o.c, Math.round(x0 * z), 0); cx.restore();
  }
  function lk7BowPals2(ctx, G, v, now) { let busy = 0;
    const ids = lk7BowIds(G), n = ids.length, T = now / 1000, k = v.f / BW.D, h = Math.min(0.86 * k, 96, v.P(0, BW.BALE_H, -BW.D).y - 20), see = bw.see || (bw.see = {}), top = Math.max(1, ...G.ids.map(id => bwTotal(G, id))), dpr = ctx.getTransform().a;
    if (bw.wm !== Math.round(h)) { bw.wm = Math.round(h); pplWarm(ids, h * dpr, [{ anim: 'idle', view: 'front' }, { anim: 'cheer', view: 'front' }, { anim: 'cry', view: 'front' }]); if (G.ids.includes(me.id)) pplWarm([me.id], 104 * dpr, [{ anim: 'aim', view: 'back', one: 1 }, { anim: 'cheer', view: 'front' }]); }
    ids.forEach((id, i) => {
      const s = bwShots(G, id), q = see[id] || (see[id] = { n: s.length, rd: G.round, at: -1e9, p: 0, hit: -1e9 }); if (q.rd !== G.round) { q.rd = G.round; q.n = 0; } if (s.length > q.n) { q.n = s.length; q.p = s[s.length - 1]; q.at = now; }
      const p = v.P(lk7BowX(n, i), BW.BALE_H, -BW.D), t = (now - q.at) / 1000, ht = (now - q.hit) / 1000; if (t < 1.4 || ht < 1.6) busy = 1; const hop = ht < 0.5 ? Math.sin(ht / 0.5 * Math.PI) * h * 0.4 : 0;
      pplDraw(ctx, id, p.x, p.y - hop, h, { anim: ht < 1.6 ? 'cry' : t < 1.4 ? (q.p >= 7 ? 'cheer' : q.p ? 'idle' : 'cry') : 'idle', t: T + i * 0.37, view: 'front', mood: ht < 1.6 ? 'hurt' : undefined, even: true, rot: ht < 0.5 ? ht * 12.566 : 0 });
      if (ht < 1.6) bgkStars(ctx, p.x, p.y - h * 1.02, h * 0.24, T, 3); else if (bwTotal(G, id) >= top) lk2E(ctx, '👑', p.x, p.y - h - 7, 15);
      pplTag(ctx, lk7Nm(id, 3), p.x, p.y + 7 + (i % 2 && 2.64 * k / Math.max(1, n - 1) < 50 ? 14 : 0), 10, pcolor(id)); if (t < 1.1) { ctx.globalAlpha = Math.min(1, (1.1 - t) * 3); lk7Big(ctx, q.p ? '+' + q.p : '✕', p.x, p.y - h - 16 - t * 14, q.p >= 8 ? 20 : 15, q.p >= 8 ? '#ffe066' : q.p ? '#ffffff' : '#ff9a8a'); ctx.globalAlpha = 1; }
    }); return busy;
  }
  function lk7BowHitWho(G, x, y) { const ids = lk7BowIds(G), n = ids.length; if (y < BW.BALE_H + 0.05 || y > BW.BALE_H + 0.86) return null; const i = ids.findIndex((_, k) => Math.abs(x - lk7BowX(n, k)) < 0.17); return i < 0 ? null : ids[i]; } // 射高了，射到站着的人
  function lk7BowOuch(id, by) { // 彩蛋：射到朋友（0 分，朋友哇哇叫）
    if (!bw) return; const q = bw.see && bw.see[id]; if (q) q.hit = performance.now(); sfx.pop(); if (id === me.id) { fx.toast(`🏹 ${lk7Nm(by, 6)} 射到你了！哎哟`); fx.vib([40, 40, 40]); } else if (by !== me.id) fx.toast(`🏹 ${lk7Nm(by, 6)} 射到 ${lk7Nm(id, 6)} 了！`);
  }
  function lk7BowMe(ctx, G, x, y, pull, now) { // 我自己：平常背对着拉弓，射完转过来
    const l = bw.mine[bw.mine.length - 1], r = l && !bw.fly && !bw.draw && now - l.at < 1100 ? l : null, h = 104; pplDraw(ctx, me.id, x, y, h, r ? { anim: r.pts >= 7 ? 'cheer' : r.pts ? 'idle' : 'cry', t: now / 1000, view: 'front', mood: r.pts && r.pts < 7 ? 'happy' : undefined, even: true } : { anim: 'aim', t: 0, view: 'back', even: true });
    if (!r) { ctx.save(); ctx.translate(x - 24, y - 68); ctx.scale(0.78, 0.78); lk7Bow(ctx, 0, 0, -0.12, pull, '#c8743a', bw.fly || bw.myN >= BW.N ? null : pcolor(me.id)); ctx.restore(); }
  }
  // 分数板：有变才重画。最多 6 个人，自己一定在里面
  function lk7BowBoard(ctx, G, x, y) {
    let rk = G.ids.slice().sort((a, b) => bwWins(G, b) - bwWins(G, a) || bwTotal(G, b) - bwTotal(G, a)); const all = rk, mx = bw.view.H < 420 ? 5 : 4; if (rk.length > mx) { rk = rk.slice(0, mx); if (G.ids.includes(me.id) && !rk.includes(me.id)) rk[mx - 1] = me.id; }
    const w = 152, rh = 27, key = 'l7bb' + rk.map(id => id + all.indexOf(id) + ':' + bwWins(G, id) + ':' + bwShots(G, id).join('.')).join('|');
    pplBake(ctx, key, x, y, 0, 0, w, rh * rk.length, g => rk.forEach((id, i) => { const mine = id === me.id, t = i * rh, s = bwShots(G, id), c = mine ? '#2a1b3d' : '#fff'; bgkB(g, mine ? '#ffe066' : 'rgba(42,27,61,.72)', 1, t + 1, w - 2, 24, 12, mine ? BGK_INK : null, 1.6); bgkFace(g, id, 14, t + 13, 10, 'ok');
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '800 12px sans-serif'; g.fillStyle = c; g.fillText(mine ? '你' : lk7Nm(id, 3), 28, t + 13.5); for (let k = 0; k < BW.WINS; k++) bgkE(g, k < bwWins(G, id) ? '#ff5a3c' : 'rgba(128,120,150,.45)', 74 + k * 11, t + 13, 4, 4, mine ? BGK_INK : '#fff', 1.2);
      for (let k = 0; k < BW.N; k++) bgkE(g, k >= s.length ? 'rgba(128,120,150,.45)' : s[k] >= 9 ? '#ffc21a' : s[k] >= 7 ? '#f0503f' : s[k] >= 5 ? '#3b9ae8' : s[k] ? '#33304a' : '#fff', 96 + k * 7, t + 13, 2.8, 2.8); g.textAlign = 'right'; g.font = '900 14px sans-serif'; g.fillStyle = c; g.fillText(String(bwTotal(G, id)), w - 8, t + 13.5); }));
  }
  function lk7BowNeed(G) { // 最后一支：要几环才赢这一局
    if (G.ids.length < 2 || bw.fly || bw.myN !== BW.N - 1) return ''; const o = G.ids.filter(id => id !== me.id).sort((a, b) => bwTotal(G, b) - bwTotal(G, a))[0], gap = bwTotal(G, o) - bwTotal(G, me.id), nm = lk7Nm(o, 4); return gap < 0 ? `最后一支！你领先 ${nm} ${-gap} 环` : gap + 1 <= 10 ? `最后一支！要 ${gap + 1} 环才赢 ${nm}` : `最后一支！${nm} 领先 ${gap} 环`;
  }
