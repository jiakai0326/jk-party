  // ═════════ 旧的 2D 游戏换新画面：共用的小工具（荡秋千 skin_sw、滚球 skin_sl、飞飞鸟 skin_fl、屁屁泳圈 skin_ft、太空内鬼 skin_im）═════════
  // 人 = chx2 / bgkHead（外面选的那个人物）；背景先画好存着（bgkLayer），每格只搬图。规则、碰撞、网络都在 app.js，这里只画。
  // 对准贴：先照现在的大小存一张（bgkBlit），每一格一对一搬。只给大小不会一直变的东西用
  const sk2Lay = (ctx, o, x, y, w, h) => { const m = ctx.getTransform(); bgkBlit(ctx, o, m.a * x + m.e, m.d * y + m.f, m.a * w / o.w, 1, m.d * h / o.h); };
  const sk2Strip = (ctx, o, off, z, y, W) => { const d = ctx.getTransform().a, w = Math.round(o.w * z * d) / d, h = o.h * z; let a = -Math.round((((off % w) + w) % w) * d) / d; for (; a < W; a += w) sk2Lay(ctx, o, a, y, w, h); return y + h; };
  const sk2Tag = (ctx, q, t, x, y, z, col, mine) => { const m = ctx.getTransform(), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, k = Math.hypot(m.a, m.b), w = (t.length * z * 0.5 + z) * k, h = z * 1.25 * k; if (!mine && q.some(o => Math.abs(o[0] - X) < (o[2] + w) * 0.85 && Math.abs(o[1] - Y) < (o[3] + h) * 0.62)) return; q.push([X, Y, w, h]); pplTag(ctx, t, x, y, z, col, mine); }; // 名字叠在一起就少画一个
  const sk2Tip = (ctx, x, y, size, lines, W) => { ctx.font = `800 ${size}px sans-serif`; const w = Math.min(W - 16, Math.max(...lines.map(t => ctx.measureText(t).width)) + 30), h = lines.length * size * 1.55 + 14; bgkB(ctx, 'rgba(42,27,61,.88)', x - w / 2, y, w, h, 14, 'rgba(255,240,210,.35)', 2); lines.forEach((t, i) => bgkTx(ctx, t, x, y + 7 + size * 1.55 * (i + 0.5), Math.min(size, (size * (w - 20)) / Math.max(1, ctx.measureText(t).width)), i ? '#e8dcf4' : '#fff4d8')); };
  const sk2Go = (ctx, W, H, t, lines) => { // t < 0 倒数；0–0.7 GO
    if (t >= 0.7) return; if (t >= 0) { ctx.save(); ctx.globalAlpha = 1 - Math.max(0, t - 0.4) / 0.3; bgkBig(ctx, 'GO!', W / 2, H * 0.4, 74 + t * 30, '#7dff9a'); ctx.restore(); return; }
    ctx.fillStyle = 'rgba(32,18,60,.28)'; ctx.fillRect(0, 0, W, H); const k = (-t) % 1; bgkBig(ctx, String(Math.max(1, Math.ceil(-t))), W / 2, H * 0.38, 84 + k * k * 30); sk2Tip(ctx, W / 2, H * 0.38 + 66, W > H ? 13 : 14, lines, W); };
  const sk2Hearts = (ctx, x, y, n, max, s = 8) => { for (let i = 0; i < max; i++) bgkHeart(ctx, x + s + i * s * 2.5, y + s, s, i < n ? '#ff4d6d' : '#54407a'); };
  const sk2World = (ctx, o, x0, x1, y, off = 0) => { const d = ctx.getTransform().a, w = Math.round(o.w * d) / d; for (let a = Math.floor((x0 - off) / w) * w + off; a < x1; a += w) sk2Lay(ctx, o, a, y, w, o.h); };
  const bgkGlowBand = (ctx, x0, x1, y0, y1, c, a) => { ctx.fillStyle = bgkG(ctx, 0, y0, 0, y1, 0, bgkA(c, 0), 1, bgkA(c, a)); ctx.fillRect(x0 - 20, y0, x1 - x0 + 40, y1 - y0); };
  const bgkGlowSide = (ctx, x, w, c) => { ctx.fillStyle = bgkG(ctx, x, 0, x + w, 0, 0, bgkA(c, 0.5), 1, bgkA(c, 0)); ctx.fillRect(x, -40, w, 900); };
  // 同样的事，照 ctx 现在的位置和大小贴（没有转的时候才用）；ew, eh = 多贴一点点，接缝才不会有线
  const bgkIn = (ctx, o, x, y, ew = 0, eh = 0) => { const m = ctx.getTransform(); bgkBlit(ctx, o, x * m.a + m.e, y * m.d + m.f, m.a * (o.w + ew) / o.w, 1, m.d * (o.h + eh) / o.h); };
  // 远景合成一张不透明、左右会接回自己的图，每一格只搬一次。lays = [[w, h, art, 放在 y, 画多高, 1 = 横的只放一次（天空）]…]，off = 往右卷了几个画面像素
  function pplScene(ctx, key, W, H, Tw, lays, off, under) {
    const d = ctx.getTransform().a, all = bgkLayer(key + '|' + W + 'x' + H, Tw, H, d, x => { for (const [w0, h, art, y, hz, one] of lays) { const w = one ? h * Tw / hz : w0, n = one ? 1 : Math.max(1, Math.round(Tw / (w * hz / h))), tw = Tw / n, t = bgkCv(tw * d, hz * d), g = t.getContext('2d'); g.scale(tw * d / w, hz * d / h); g.lineJoin = g.lineCap = 'round'; art(g, w, h); for (let i = 0; i < n; i++) x.drawImage(t, i * tw, y, tw + 0.3, hz); t.width = t.height = 1; } if (under) under(x, Tw, H); }, 1);
    const m = ctx.getTransform(), w = all.c.width; ctx.setTransform(1, 0, 0, 1, 0, 0); for (let a = -Math.round((((off * d) % w) + w) % w); a < ctx.canvas.width; a += w) ctx.drawImage(all.c, a, 0); ctx.setTransform(m);
  }
