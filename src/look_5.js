  // ═════════ look_5：天台大乱斗、篮球传奇等的画面（背景画一次存成图，人物用 chx2 的缓存图）═════════
  // 背景：key 一样就拿旧的，不一样（换大小）才重画一次
  function lk5Bg(key, w, h, paint) { const m = lk5Bg.m || (lk5Bg.m = {}), k = key + '|' + w + 'x' + h; let c = m[key]; if (c && c.k === k) return c; c = document.createElement('canvas'); c.k = k; c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); const g = c.getContext('2d'); try { paint(g, c.width, c.height); } catch (e) { console.warn('lk5Bg', e); } m[key] = c; return c; }
  const lk5R = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // 城市夜景：天、月亮、星星、两排楼和亮着的窗（画一次，宽 1.6 倍给镜头左右移）
  function lk5City(W, H) { return lk5Bg('city', Math.round(W * 1.6), H, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0d0b2a'); sky.addColorStop(0.45, '#3a1f5c'); sky.addColorStop(0.78, '#d9604f'); sky.addColorStop(1, '#f4a259'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { g.globalAlpha = 0.35 + lk5R(i) * 0.6; const r = lk5R(i + 200) < 0.2 ? 1.6 : 1; g.fillRect(lk5R(i + 50) * w, lk5R(i + 90) * h * 0.5, r, r); } g.globalAlpha = 1;
    const mx = w * 0.7, my = h * 0.2, mr = Math.min(w, h) * 0.075; g.fillStyle = 'rgba(255,240,200,.14)'; g.beginPath(); g.arc(mx, my, mr * 1.7, 0, 7); g.fill(); g.fillStyle = '#fff1c9'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.fillStyle = 'rgba(214,190,140,.5)'; g.beginPath(); g.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.2, 0, 7); g.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.14, 0, 7); g.fill();
    const row = (n, base, top, col, win, seed) => { const bw = w / n; for (let i = 0; i < n; i++) { const bh = h * (base + lk5R(i + seed) * top), x = i * bw, y = h - bh, ww = bw * 0.86; g.fillStyle = col; g.fillRect(x, y, ww, bh); if (lk5R(i + seed + 7) < 0.4) g.fillRect(x + ww * 0.42, y - h * 0.05, ww * 0.06, h * 0.05); if (lk5R(i + seed + 9) < 0.3) { g.fillRect(x + ww * 0.15, y - h * 0.018, ww * 0.3, h * 0.018); } g.fillStyle = win; const cw = Math.max(2, ww / 7), ch = Math.max(3, cw * 1.3); for (let cx = x + cw; cx < x + ww - cw; cx += cw * 1.7) for (let cy = y + ch; cy < h - ch; cy += ch * 1.8) if (lk5R(cx * 3.1 + cy * 1.7 + seed) < 0.42) g.fillRect(cx, cy, cw, ch); } };
    row(15, 0.28, 0.3, '#3b2a5e', 'rgba(255,214,140,.45)', 11); row(10, 0.14, 0.26, '#1c1532', 'rgba(255,209,102,.8)', 53);
    const fog = g.createLinearGradient(0, h * 0.75, 0, h); fog.addColorStop(0, 'rgba(20,12,40,0)'); fog.addColorStop(1, 'rgba(20,12,40,.75)'); g.fillStyle = fog; g.fillRect(0, h * 0.75, w, h * 0.25);
  }); }
  // 记每个人上一格在哪里，看他有没有在走（远端的人只有位置）
  function lk5Moving(key, x) { const m = lk5Moving.m || (lk5Moving.m = {}), o = m[key] || (m[key] = { x, mv: 0 }); if (Math.abs(x - o.x) > 0.6) o.mv = 6; else if (o.mv > 0) o.mv--; o.x = x; return o.mv > 0; }
  // 天台大乱斗的人：自己选的人物，走 / 跳 / 打 / 被打各有动作
  function lk5BrMan(ctx, id, p, x, y, s, punching) { const f = p.face || 1, t = performance.now() / 1000, hit = p.hitT > 0, mv = lk5Moving('br' + id, p.x), an = hit ? 'hit' : punching ? 'punch' : p.air || p.a ? (p.vy > 60 ? 'fall' : 'jump') : mv ? 'run' : 'idle', A = CHX_AN[an];
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 17 * s, 4.5 * s, 0, 0, 7); ctx.fill();
    chx2(ctx, id, x, y, 84 * s, { anim: an, t: A && !A.loop ? A.d * (an === 'punch' ? 0.55 : 0.4) : t, dir: f, shadow: false, mood: hit ? 'hurt' : punching ? 'angry' : undefined, alpha: ctx.globalAlpha, ring: pcolor(id) });
    if (punching) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x + f * 30 * s, y - 42 * s, 20 * s, f > 0 ? -0.9 : Math.PI - 0.9, f > 0 ? 0.9 : Math.PI + 0.9); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + f * 48 * s, y - 40 * s, 6 * s, 0, 7); ctx.fill(); }
    if (hit) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5 * s; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; ctx.moveTo(x + Math.cos(a) * 24 * s, y - 42 * s + Math.sin(a) * 24 * s); ctx.lineTo(x + Math.cos(a) * 36 * s, y - 42 * s + Math.sin(a) * 36 * s); } ctx.stroke(); }
  }
