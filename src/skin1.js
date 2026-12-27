  // ═════════ 🎨 2D 游戏的画面：🥋 街头格斗（天台、相扑的新画面在 agent/skins，还比线上重，没放）═════════
  // 只有画面：规则、碰撞、网络都在 app.js 原本的地方。人物 = 自己选的那个（chx2），场景工具在 bgk.js。

  // ───────── 🥋 街头格斗：黄昏的老街 ─────────
  // 两层：远的（天空 + 楼，跟着镜头走 0.3）和近的（店屋 + 路，跟着地面走）
  const SFB = { X: -260, Y: -700, W: 1520, H: 1640, G: 452 }; // 近的那层盖住世界哪里；G = 店屋的地面
  function sfFarArt(x, w, h) {
    bgkSky(x, w, h, [0, '#3a2a86', 0.3, '#7d4bb0', 0.52, '#e0688f', 0.7, '#ff9d6e', 0.84, '#ffd58c', 1, '#ffe3a8'], { stars: 46, seed: 4, sun: [w * 0.62, h * 0.72, 46, '#ffd27a'] });
    for (const [a, b, s, c, d] of [[0.16, 0.36, 46, '#ff9f9a', '#a35bb5'], [0.5, 0.2, 34, '#c77fcf', '#6b459f'], [0.84, 0.42, 58, '#ffb79a', '#c46aa6'], [0.36, 0.55, 30, '#ffd0a0', '#e88a8e']]) bgkCloud(x, w * a, h * b, s, c, d);
    bgkCity(x, w, h, h * 0.16, h * 0.4, '#a05a9c', '#ffd98a', 11, { w: 74 }); x.fillStyle = bgkG(x, 0, h * 0.6, 0, h, 0, 'rgba(255,170,130,0)', 1, 'rgba(255,190,140,.55)'); x.fillRect(0, h * 0.6, w, h * 0.4);
    bgkCity(x, w, h, h * 0.08, h * 0.25, '#6e4490', '#ffcf7a', 23, { w: 92 });
  }
  function* sfStreetArt(x) {
    x.translate(-SFB.X, -SFB.Y); const G = SFB.G, L = SFB.X, R = SFB.X + SFB.W, r = rng32(77);
    yield; // 店屋
    const kopi = (q, a, b, w) => { bgkB(q, '#8a4a32', a + 34, b - 46, w - 68, 46, 3, BGK_INK, 3); for (let i = 0; i < 6; i++) bgkL(q, '#6b3626', 2, a + 44 + i * (w - 88) / 5, b - 42, a + 44 + i * (w - 88) / 5, b - 4); bgkB(q, '#f3e3c2', a + 28, b - 54, w - 56, 10, 3, BGK_INK, 3); for (const [i, c] of [[0.24, '#f6f0e4'], [0.36, '#3aa58c'], [0.5, '#f6f0e4'], [0.64, '#e2574c']]) { bgkB(q, c, a + w * i, b - 70, 13, 16, 3, BGK_INK, 2.4); bgkE(q, '#5a2f22', a + w * i + 6.5, b - 69, 4.5, 2); } };
    const barber = (q, a, b, w) => { const cx = a + w - 40; bgkB(q, '#ffffff', cx, b - 116, 14, 62, 6, BGK_INK, 3); q.save(); q.beginPath(); q.rect(cx + 1, b - 112, 12, 54); q.clip(); for (let i = 0; i < 9; i++) bgkL(q, i % 2 ? '#e2574c' : '#3f7fd6', 5, cx - 4, b - 112 + i * 9, cx + 20, b - 122 + i * 9); q.restore(); bgkB(q, '#5a7fb8', a + 44, b - 62, 46, 40, 5, BGK_INK, 3); bgkB(q, '#5a7fb8', a + 40, b - 30, 54, 14, 5, BGK_INK, 3); bgkB(q, '#c9d2e2', a + 62, b - 16, 9, 16, 1, BGK_INK, 2.4); };
    const cloth = (q, a, b, w, gh) => { ['#e2574c', '#f2b642', '#3aa58c', '#8a5bd0', '#ff8fb0', '#3f7fd6'].forEach((c, i) => { const px = a + 30 + i * (w - 60) / 6; bgkB(q, c, px, b - gh * 0.72, (w - 60) / 6 - 5, gh * 0.62, 2, BGK_INK, 2.4); for (let k = 0; k < 4; k++) bgkE(q, bgkLt(c, 0.5), px + 9, b - gh * 0.62 + k * 17, 3); }); };
    [[-270, 290, 520, { c: '#3fa79a', sh: '#e8b04a', sign: '布庄 KAIN', sc: '#7a3f9c', front: cloth }], [18, 272, 470, { c: '#f2c36b', sh: '#2f8f7a', sign: '老街茶室 KOPITIAM', sc: '#2b7a5f', front: kopi }], [288, 244, 548, { c: '#e88a8a', sh: '#4a6fb8', sign: '理发 GUNTING', sc: '#2f5fa8', front: barber }], [530, 268, 486, { c: '#8fb6e6', sh: '#c8553f', sign: '跌打 · 凉茶', sc: '#b8322b' }], [796, 240, 540, { c: '#f0a273', sh: '#5b4a9c', sign: '杂货 RUNCIT', sc: '#a8452f' }], [1034, 260, 480, { c: '#b9d68a', sh: '#a8483f', sign: '唱片 KEDAI LAGU', sc: '#33476f' }]].forEach(([a, w, h, o], i) => bgkShop(x, a, G, w, h, { lit: 1, seed: 40 + i * 13, ...o }));
    yield; // 电线（会摇的灯笼每一格画，这里只有线）
    bgkWire(x, L, -60, 560, -110, 46); bgkWire(x, 520, -90, R, -40, 52);
    yield; // 骑楼地 + 路沿
    x.fillStyle = bgkG(x, 0, G, 0, 505, 0, '#8d6a8e', 1, '#c08a86'); x.fillRect(L, G, SFB.W, 50); for (let a = L; a < R; a += 34) { bgkL(x, 'rgba(60,35,90,.35)', 2, a, G + 2, a - 16, 498); bgkP(x, (Math.round((a - L) / 34) % 2) ? 'rgba(255,214,150,.2)' : 'rgba(90,60,130,.18)', null, 0, q => { q.moveTo(a, G + 2); q.lineTo(a + 34, G + 2); q.lineTo(a + 18, 498); q.lineTo(a - 16, 498); }); } bgkL(x, 'rgba(60,35,90,.35)', 2, L, 474, R, 474);
    x.fillStyle = 'rgba(42,27,61,.35)'; x.fillRect(L, G, SFB.W, 9);
    bgkB(x, '#d9b3a0', L - 5, 496, SFB.W + 10, 9, 0); for (let a = L, i = 0; a < R; a += 62, i++) bgkB(x, i % 2 ? '#f0e4e0' : '#4a3a62', a, 504, 62, 13, 0); bgkL(x, BGK_INK, 3.5, L, 496, R, 496); bgkL(x, BGK_INK, 3.5, L, 518, R, 518);
    yield; // 路：湿湿的，照出店的灯
    x.fillStyle = bgkG(x, 0, 518, 0, 960, 0, '#6b557f', 0.25, '#57467a', 1, '#33285c'); x.fillRect(L, 519, SFB.W, 500);
    for (let i = 0; i < 420; i++) { const a = L + r() * SFB.W, b = 524 + r() * 400, s = 1 + r() * 2.6; x.fillStyle = r() > 0.5 ? 'rgba(255,220,190,.10)' : 'rgba(30,18,60,.20)'; x.beginPath(); x.ellipse(a, b, s * 2.2, s, 0, 0, 7); x.fill(); }
    for (const [a, c] of [[-120, '#ffb0d0'], [150, '#ffd27a'], [410, '#ffb27a'], [660, '#ffd27a'], [910, '#ffc27a'], [1160, '#a8f0d0']]) { x.save(); x.translate(a, 640); x.scale(1, 1.5); bgkGlow(x, 0, 0, 100, c, 0.32); x.restore(); for (let k = 0; k < 6; k++) { x.fillStyle = bgkA(c, 0.13); x.beginPath(); x.ellipse(a + (r() - 0.5) * 90, 600 + k * 24, 34 + r() * 34, 3, 0, 0, 7); x.fill(); } }
    yield; // 打架的场：地上画的格子
    bgkB(x, 'rgba(255,206,120,.12)', 46, 536, 908, 54, 8); for (let c = 0; c < SG.N; c++) { const a = sgX(c); bgkP(x, c % 2 ? 'rgba(255,236,200,.16)' : 'rgba(255,170,110,.18)', 'rgba(255,240,214,.62)', 3, q => { q.moveTo(a - 43, 542); q.lineTo(a + 43, 542); q.lineTo(a + 47, 582); q.lineTo(a - 47, 582); q.closePath(); }); }
    for (const [a, d] of [[62, 1], [938, -1]]) { const z = a - d * 34; bgkB(x, '#ff7a3c', z - 13, 540, 26, 9, 3, BGK_INK, 3); bgkP(x, '#ff7a3c', BGK_INK, 3, q => { q.moveTo(z - 9, 541); q.lineTo(z - 3, 500); q.lineTo(z + 3, 500); q.lineTo(z + 9, 541); q.closePath(); }); bgkB(x, '#ffffff', z - 6, 516, 12, 8, 0); }
    for (let a = L + 10; a < R; a += 150) bgkB(x, 'rgba(255,214,110,.75)', a, 668, 78, 9, 3);
    bgkE(x, '#4a3b6b', 690, 720, 46, 17, BGK_INK, 3.5); for (let i = -2; i < 3; i++) bgkL(x, '#7a679c', 3.5, 690 + i * 15, 709 + Math.abs(i) * 2, 690 + i * 15, 731 - Math.abs(i) * 2);
    yield; // 骑楼下的东西：摩托、桌椅、花盆、箱子、猫
    const moto = (a, b, c) => { for (const d of [-34, 36]) { bgkE(x, '#33285c', a + d, b - 15, 16, 16, BGK_INK, 4); bgkE(x, '#cfc6e2', a + d, b - 15, 7, 7, BGK_INK, 2); } bgkP(x, c, BGK_INK, 3.5, q => { q.moveTo(a - 46, b - 32); q.quadraticCurveTo(a - 20, b - 54, a + 2, b - 34); q.lineTo(a + 16, b - 24); q.lineTo(a + 30, b - 58); q.lineTo(a + 42, b - 56); q.quadraticCurveTo(a + 50, b - 30, a + 36, b - 28); q.quadraticCurveTo(a + 20, b - 6, a - 12, b - 12); q.quadraticCurveTo(a - 40, b - 14, a - 46, b - 32); }); bgkB(x, '#33285c', a - 38, b - 54, 42, 10, 5, BGK_INK, 3); bgkL(x, BGK_INK, 4.5, a + 32, b - 56, a + 24, b - 70); bgkE(x, '#fff0b8', a + 44, b - 48, 6, 6, BGK_INK, 2.4); }; moto(330, 494, '#3aa58c'); moto(1096, 496, '#e2574c');
    const tb = (a, b) => { bgkL(x, BGK_INK, 6, a - 20, b, a + 16, b - 34); bgkL(x, BGK_INK, 6, a + 20, b, a - 16, b - 34); bgkE(x, '#f4ecdf', a, b - 37, 40, 9, BGK_INK, 3.5); bgkB(x, '#e2574c', a - 16, b - 52, 9, 14, 2, BGK_INK, 2); bgkB(x, '#ffffff', a + 4, b - 48, 14, 10, 3, BGK_INK, 2); }; bgkStool(x, 78, 492, 34, '#e2574c'); tb(128, 494); bgkStool(x, 180, 494, 34, '#3f7fd6'); bgkStool(x, 214, 490, 32, '#e2574c');
    for (const [a, c] of [[572, '#c9673f'], [606, '#3f7fd6'], [838, '#c9673f']]) { bgkP(x, c, BGK_INK, 3, q => { q.moveTo(a - 16, 466); q.lineTo(a + 16, 466); q.lineTo(a + 11, 494); q.lineTo(a - 11, 494); q.closePath(); }); bgkBush(x, a, 468, 17, a === 606 ? '#5fc27a' : '#3f9e5a', 2.6); }
    bgkCrate(x, 952, 494, 40); bgkCrate(x, 990, 494, 34, '#b8763f'); bgkCrate(x, 968, 455, 32, '#d99a55'); for (const [a, b, c] of [[958, 420, '#ff8a3c'], [970, 418, '#ff8a3c'], [978, 421, '#ffb03c']]) bgkE(x, c, a, b, 6.5, 6.5, BGK_INK, 2.2);
    bgkCat(x, 706, 492, 23, '#f0a04b'); bgkLamp(x, 262, 500, 236, 1); bgkLamp(x, 776, 500, 236, -1);
    yield; // 整个近景压一点点紫，人才会跳出来（天空那边留透明）
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = bgkG(x, 0, -100, 0, 500, 0, 'rgba(70,40,130,.26)', 0.7, 'rgba(70,35,110,.08)', 1, 'rgba(70,35,110,0)'); x.fillRect(L, SFB.Y, SFB.W, 1210); x.globalCompositeOperation = 'source-over';
  }
  // 大招丢出去的东西
  const sfPrj = (x, e, s) => { const k = BGK_INK, lw = Math.max(2, s * 0.08);
    if (e === '🍉') { bgkE(x, '#3a9e4f', 0, 0, s * 0.62, s * 0.56, k, lw); x.save(); x.beginPath(); x.ellipse(0, 0, s * 0.6, s * 0.54, 0, 0, 7); x.clip(); for (const d of [-0.36, -0.12, 0.14, 0.38]) bgkP(x, null, '#1f6b3a', s * 0.1, q => { q.moveTo(d * s, -s * 0.6); q.quadraticCurveTo(d * s * 1.7, 0, d * s, s * 0.6); }); x.restore(); bgkE(x, 'rgba(255,255,255,.5)', -s * 0.24, -s * 0.28, s * 0.13, s * 0.08); }
    else if (e === '🥚') { bgkP(x, '#fff4e0', k, lw, q => { q.moveTo(0, -s * 0.62); q.bezierCurveTo(s * 0.5, -s * 0.5, s * 0.62, s * 0.5, 0, s * 0.52); q.bezierCurveTo(-s * 0.62, s * 0.5, -s * 0.5, -s * 0.5, 0, -s * 0.62); }); for (const [a, b] of [[-0.15, -0.1], [0.2, 0.15], [-0.05, 0.3], [0.12, -0.28]]) bgkE(x, '#d9a26b', a * s, b * s, s * 0.05); }
    else if (e === '🍅') { bgkE(x, '#ff4d3f', 0, 0, s * 0.6, s * 0.52, k, lw); bgkP(x, '#3a9e4f', k, lw * 0.7, q => bgkStarP(q, 0, -s * 0.44, s * 0.3, s * 0.1, 5)); bgkE(x, 'rgba(255,255,255,.65)', -s * 0.24, -s * 0.12, s * 0.12, s * 0.08); }
    else { bgkE(x, '#5ad1e8', 0, 0, s * 0.66, s * 0.3, k, lw); bgkE(x, '#bdf3ff', 0, 0, s * 0.5, s * 0.2); bgkP(x, null, '#ff5a7a', s * 0.13, q => { q.moveTo(-s * 0.05, -s * 0.24); q.lineTo(s * 0.32, 0); q.lineTo(-s * 0.05, s * 0.24); }); } }; // 拖鞋
  const sfVis = id => sf.vis[id] || (sf.vis[id] = { tr: [], hp: SF.HP, land: 9, air: 0 });
  // 打架的人现在用哪个动作
  function sfPose(b, G, id, el, now) {
    const C = SF_CH[b.ch] || SF_CH[0], v = sfVis(id), t = b.t || 0;
    if (b.st === 'ko') return { anim: 'ko', t, mood: 'ko' };
    if (G.ph === 'between' || G.ph === 'over' || sf.ended) return { anim: G.ph === 'over' ? 'dance1' : 'cheer', t: now / 1000 };
    if (el < 0) return el < -1.2 ? { anim: 'idle', t: now / 1000, mood: 'smug' } : { anim: 'block', t: now / 1000 };
    if (b.st === 'tackle') return { anim: C.atk, t: 0.13 + t * 0.35, rot: 0.42, mood: 'angry' };
    if (b.st === 'hurt') return { anim: 'hit', t: Math.min(0.3, t * 0.8), rot: -0.25 * Math.max(0, 1 - t * 2.5), mood: 'hurt' };
    if (b.st === 'throw') return { anim: 'throw', t: 0.12 + t * 0.9 };
    if (b.lv > 0 || b.y < SF.FLOOR - 26) return b.hang > 0.3 ? { anim: 'jump', t: 0.24 + Math.max(0, 0.55 - b.hang) } : { anim: 'fall', t: now / 1000 };
    if (v.land < 0.26) return { anim: 'land', t: v.land * 1.2 };
    if (Math.abs(b.x - sgX(b.c)) > 9) return { anim: 'run', t: now / 1000 };
    return { anim: 'block', t: now / 1000 };
  }
  // 街景（天空、店屋、灯笼合成一张不透明的）。打完按键列不见、画布变高，要照新的大小重画：一格画一点，画好之前先放大旧的那张来用（两张画的是同一块地方）
  let sfB = null, sfBj = null; // 上一张街景、正在画的那张
  function* sfBgG(key, wx0, wy0, wW, wH, s, dpr) {
    const c = bgkCv(wW * s * dpr, wH * s * dpr), x = c.getContext('2d', { alpha: false }); x.scale(s * dpr, s * dpr); x.lineJoin = x.lineCap = 'round';
      x.translate(-wx0, -wy0); const fk = Math.max((SFB.G - 60 - wy0) / 700, wW * 1.02 / 1100), fw = 1100 * fk; x.fillStyle = '#4a3a6e'; x.fillRect(wx0, wy0, wW, wH); x.save(); x.translate(wx0 + (wW - fw) / 2, SFB.G - 60 - 700 * fk); x.scale(fk, fk); sfFarArt(x, 1100, 700); x.restore(); yield;
      const near = bgkCv(SFB.W * s * dpr, SFB.H * s * dpr), y = near.getContext('2d'); y.scale(s * dpr, s * dpr); y.lineJoin = y.lineCap = 'round'; yield* sfStreetArt(y); yield; x.drawImage(near, SFB.X, SFB.Y, SFB.W, SFB.H); for (const e of [SFB.X, SFB.X + SFB.W]) if (e === SFB.X ? wx0 < e : wx0 + wW > e) { x.save(); x.translate(e * 2, 0); x.scale(-1, 1); x.drawImage(near, SFB.X, SFB.Y, SFB.W, SFB.H); x.restore(); } /* 很宽的手机：两边用翻过来的补满 */ near.width = near.height = 1; x.lineJoin = x.lineCap = 'round';
      for (const [x0, y0, x1, y1, sag, n] of [[SFB.X, -60, 560, -110, 46, 6], [520, -90, SFB.X + SFB.W, -40, 52, 5]]) for (let i = 0; i < n; i++) { const p = bgkOnWire(x0, y0, x1, y1, sag, (i + 0.6) / n); x.save(); x.translate(p[0], p[1]); x.rotate(Math.sin(i * 1.3 + x0) * 0.1); bgkLant(x, 0, 34, 19, i % 2 ? '#ff5a4a' : '#ff9a3c'); x.restore(); } x.fillStyle = bgkG(x, 0, wy0, 0, wy0 + 96 / s, 0, 'rgba(32,18,58,.72)', 1, 'rgba(32,18,58,0)'); x.fillRect(wx0, wy0, wW, 96 / s); 
    return bgkPut(key, c, wW, wH, 1);
  }
  function sfDraw(G, el) {
    const q = bgkFit(sf.canvas); if (!q) return; const [ctx, W, H, dpr] = q, now = performance.now(), dt = Math.min(0.05, (now - (sf.dAt || now)) / 1000); sf.dAt = now; sf.vis = sf.vis || {};
    if (el < 0) { const k = Math.floor(now / 90) % 10, id = G.pair[k & 1]; if (id) bgkFaceIm(id, ['ok', 'hurt', 'angry', 'scared', 'ko'][k >> 1]); } // 血条的头像：倒数的时候先画好
    const s0 = Math.min(Math.max(W / SF.W, H / 1100), H / 620), bs = G.pair.map(id => sf.body[id]).filter(Boolean), over = sf.ended || G.ph === 'between' || G.ph === 'over';
    const s = s0;
    const mid = bs.length ? bs.reduce((a, b) => a + b.x, 0) / bs.length : 500, half = W / s / 2, camX = clamp(mid, Math.min(half, 500), Math.max(SF.W - half, 500)); sf.camX = sf.camX == null ? camX : sf.camX + (camX - sf.camX) * 0.1; const X = x => W / 2 + (x - sf.camX) * s, Y = y => H * 0.8 - (SF.FLOOR - y) * s;
    // 背景
    // 天空、店屋、灯笼合成一张不透明的（没有一层一层叠），每一格只搬一次
    const c0 = Math.min(half, 500), c1 = Math.max(SF.W - half, 500), wx0 = c0 - half, wW = c1 - c0 + 2 * half, wy0 = SF.FLOOR - H * 0.8 / s, wH = H / s, key = 'sfAll' + W + 'x' + H, wr = [wx0, wy0, wW, wH].map(v => Math.round(v)).join(); let all = bgkMem.get(key);
    if (all) bgkLayer(key); else { const o = sfB; if (!sfBj || sfBj.key !== key) sfBj = { key, g: sfBgG(key, wx0, wy0, wW, wH, s, dpr) }; if (o && o.wr === wr && o.o.c.width > 1) { let r = null; const t0 = performance.now(); do r = sfBj.g.next(); while (!r.done && performance.now() - t0 < 6); all = r.done ? r.value : null; } else all = wkRun(sfBj.g); if (all) sfBj = null; }
    if (all) sfB = { wr, o: all };
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (all) ctx.drawImage(all.c, clamp(Math.round(X(wx0) * dpr), sf.canvas.width - all.c.width, 0), 0); else { const w = Math.ceil(wW * s * dpr); ctx.drawImage(sfB.o.c, clamp(Math.round(X(wx0) * dpr), sf.canvas.width - w, 0), 0, w, sf.canvas.height); } ctx.restore();
    ctx.save(); ctx.translate(X(0), Y(0)); ctx.scale(s, s);
    for (let i = 0; i < 5; i++) { const k = (now / 2600 + i / 5) % 1; bgkE(ctx, `rgba(255,240,225,${0.2 * (1 - k)})`, 152 + Math.sin(k * 6 + i) * 9, 384 - k * 120, 6 + k * 17); } // 茶室的热气
    ctx.restore();
    // 围观的 = 在排队的朋友，看到打中会跳起来
    const hot = now < (sf.hot || 0), wat = G.queue.filter(id => !G.pair.includes(id) && P().some(p => p.id === id)).slice(0, 10), wx = i => 500 + (i - (wat.length - 1) / 2) * Math.min(150, 860 / wat.length);
    wat.forEach((id, i) => pplDraw(ctx, id, X(wx(i)), Y(486), 82 * s, { anim: hot || over ? 'cheer' : ['idle', 'dance1', 'idle', 'wave'][i % 4], t: now / 1000 + i * 0.37, view: 'front', dir: wx(i) > 500 ? -1 : 1 }));
    wat.forEach((id, i) => pplTag(ctx, id === me.id ? '你（排队）' : pname(id).slice(0, 5), X(wx(i)), Y(486) + 6, 8.5, pcolor(id), id === me.id));
    for (const id of G.pair) { const b = sf.body[id]; if (b && b.mt >= 100 && b.st !== 'ko') { ctx.save(); ctx.translate(X(b.x), Y(SF.FLOOR)); ctx.scale(1, 0.3); ctx.strokeStyle = `hsla(${(now / 5) % 360},95%,70%,.95)`; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.arc(0, 0, (54 + Math.sin(now / 90) * 6) * s, 0, 7); ctx.stroke(); ctx.restore(); } }
    // 两个人（出招的画在前面）
    const FH = 142, top = 78, rk = id => ((sf.body[id] || {}).st === 'tackle' ? 1 : 0); for (const id of G.pair.slice().sort((a, b) => rk(a) - rk(b))) {
      const b = sf.body[id]; if (!b) continue; const v = sfVis(id), x = X(b.x), y = Y(b.y), air = b.lv > 0 || b.y < SF.FLOOR - 26; if (v.air && !air) { v.land = 0; if (b.st !== 'ko') sf.fx.push({ x: b.x, y: SF.FLOOR, t: 0, e: 'dust' }); } v.air = air; v.land += dt;
      const p = sfPose(b, G, id, el, now), h = FH * s, gy = Y(SF.FLOOR), hk = clamp((SF.FLOOR - b.y) / 300, 0, 0.7); bgkE(ctx, `rgba(28,18,56,${0.42 - hk * 0.35})`, x, gy + 2, h * 0.3 * (1 - hk * 0.5), h * 0.075 * (1 - hk * 0.5));
      if (b.st === 'tackle' || (b.st === 'hurt' && b.t < 0.25)) { v.tr.push([b.x, b.y, p]); if (v.tr.length > 5) v.tr.shift(); } else if (v.tr.length) v.tr.shift();
      v.tr.forEach((t, i) => { if (Math.hypot(t[0] - b.x, t[1] - b.y) > 12) pplDraw(ctx, id, X(t[0]), Y(t[1]), h, { ...t[2], step: 1.12, dir: b.face, alpha: 0.12 + i * 0.07, shadow: false }); });
      if (b.st === 'tackle') { ctx.save(); ctx.translate(x, y - h * 0.5); ctx.scale(b.face, 1); ctx.rotate(0.75); for (const [d, l] of [[-0.34, 1.1], [0, 1.5], [0.32, 1]]) bgkL(ctx, 'rgba(255,255,255,.85)', Math.max(2, 5 * s), -h * (0.5 + l * 0.35), d * h, -h * 0.45, d * h); ctx.restore(); }
      pplDraw(ctx, id, x, y, h, { ...p, step: 1.12, dir: b.face, ring: air || b.st === 'ko' ? null : pcolor(id), shadow: false });
      if (b.st === 'ko' && b.t > 0.6) bgkStars(ctx, x - b.face * h * 0.3, y - h * 0.62, h * 0.3, now / 1000);
      pplTag(ctx, id === me.id ? '你' : pname(id).slice(0, 6), x, Math.max(top + 9, y - h * 1.5), Math.max(11, 15 * s), pcolor(id), id === me.id); }
    // 大招
    for (const p of sf.prj) { const x = X(p.x), y = Y(SF.FLOOR), d = Math.sign(p.vx) || 1, z = 74 * s; ctx.save(); ctx.translate(x, y); ctx.scale(d, 1); for (let i = 0; i < 4; i++) bgkP(ctx, ['rgba(90,215,255,.18)', 'rgba(90,215,255,.35)', 'rgba(150,240,255,.7)', '#ffffff'][i], i === 2 ? BGK_INK : null, 2.4, c => { const k = 1 - i * 0.2, w = z * (1.5 - i * 0.28); c.moveTo(-w, 0); c.quadraticCurveTo(-w * 0.1, -z * 1.9 * k, z * 0.55 * k, -z * 1.55 * k + Math.sin(now / 40) * 3); c.quadraticCurveTo(z * 0.25 * k, -z * 0.7 * k, z * 0.85 * k, 0); c.closePath(); }); ctx.restore();
      ctx.save(); ctx.translate(x + d * z * 0.1, y - z * 0.72); ctx.rotate(p.t * 13 * d); sfPrj(ctx, p.e, z * 0.86); ctx.restore(); for (let i = 1; i < 5; i++) bgkPuff(ctx, x - d * i * z * 0.62, y, z * 0.4, (p.t * 3 + i * 0.2) % 1, '#bdefff'); }
    for (const e of sf.fx) { e.t += 0.025; const k = e.t * 2; if (e.e === 'dust') { bgkPuff(ctx, X(e.x), Y(e.y), 34 * s, k, '#e9d3dc'); continue; } const wall = e.e === '🧱'; if (!e.on) { e.on = 1; sf.hot = now + 900; } bgkHit(ctx, X(e.x), Y(e.y), (wall ? 64 : 54) * s, k, wall ? '#ff8a4a' : '#ffd43b', e.x);
      if (wall) for (let i = 0; i < 6; i++) bgkB(ctx, '#d98a6b', X(e.x) + (i - 2.5) * 20 * s * (1 + k), Y(e.y) - (60 * Math.sin(k * 2.6 + i) - 60 * k) * s, 13 * s, 9 * s, 2, BGK_INK, 1.8); } sf.fx = sf.fx.filter(e => e.t < 0.5);
    if (over) bgkRays(ctx, W, H, W / 2, H * 0.5, 'rgba(255,240,200,.35)', now / 1000);
    // 上面：血条、大招格、时间
    const bw = Math.min(W * 0.5 - 38, 330), bar = (id, side) => { const b = sf.body[id]; if (!b) return; const v = sfVis(id), hp = clamp(b.hp / SF.HP, 0, 1), d = side ? -1 : 1, x0 = side ? W - 8 : 8; v.hp += (b.hp - v.hp) * (b.hp > v.hp ? 1 : Math.min(1, dt * 3)); const lag = clamp(v.hp / SF.HP, 0, 1);
      const lq = Math.ceil(lag * 50) / 50, pw = b.mt >= 100, md = b.st === 'ko' ? 'ko' : b.st === 'hurt' ? 'hurt' : hp < 0.3 ? 'scared' : pw ? 'angry' : 'ok', bx = side ? W - bw - 60 : 0, xb = side ? bw + 52 : 8, m = clamp(b.mt / 100, 0, 1), mw = bw * 0.74;
      const sk = (ctx, y, w, h, c, k = 1) => bgkP(ctx, c, null, 0, z => { z.moveTo(36, y); z.lineTo(36 + (w - 36) * k + 0.01, y); z.lineTo(36 + (w - 36) * k - (k > 0.02 ? 7 : 0), y + h); z.lineTo(36, y + h); z.closePath(); });
      // 框、头像、名字、星星存成一张（很少变）；血和大招格另外一张，分 50 格，有变才重画
      pplBake(ctx, ['sfBar', id, side, W, md, G.wins[id] || 0].join('|'), bx, 0, 0, 0, bw + 60, 70, ctx => {
        ctx.save(); ctx.translate(xb, 0); ctx.scale(d, 1); bgkP(ctx, BGK_INK, 'rgba(255,240,214,.9)', 2, z => { z.moveTo(20, 9); z.lineTo(bw + 5, 9); z.lineTo(bw - 5, 31); z.lineTo(20, 31); z.closePath(); }); sk(ctx, 13, bw, 14, '#4a3570');
        bgkP(ctx, BGK_INK, null, 0, z => { z.moveTo(20, 33); z.lineTo(mw + 4, 33); z.lineTo(mw - 2, 45); z.lineTo(20, 45); z.closePath(); }); sk(ctx, 35, mw, 7, '#3d2f63'); ctx.restore(); bgkFace(ctx, id, xb + d * 20, 28, 20, md, pcolor(id), !side);
        bgkTx(ctx, pname(id).slice(0, 6), xb + d * 44, 56, 12, id === me.id ? '#ffe066' : '#fff', { al: side ? 'right' : 'left' }); for (let i = 0; i < SF.WINS; i++) bgkStar(ctx, xb + d * (bw - 14 - i * 19), 41, 8, i < (G.wins[id] || 0) ? '#ffd43b' : '#6a5590'); });
      { const hq = Math.ceil(hp * 50) / 50, mq = Math.round(m * 25) / 25, hue = pw ? Math.floor(now / 120) % 8 : -1; pplBake(ctx, ['sfHp', side, W, hq, lq, mq, hue].join('|'), bx, 0, 0, 0, bw + 60, 48, ctx => { ctx.save(); ctx.translate(xb, 0); ctx.scale(d, 1); if (lq > hq + 0.005) sk(ctx, 13, bw, 14, '#ffffff', lq); if (hq > 0) sk(ctx, 13, bw, 14, bgkG(ctx, 0, 13, 0, 27, 0, hp > 0.3 ? '#ffe98a' : '#ff9d8a', 1, hp > 0.3 ? '#ff9a2e' : '#e8303a'), hq); if (hq > 0.05) sk(ctx, 14.5, bw, 3, 'rgba(255,255,255,.55)', hq);
      if (mq > 0.02) sk(ctx, 35, mw, 7, pw ? `hsl(${hue * 45},95%,68%)` : '#5ad7ff', mq); ctx.fillStyle = BGK_INK; ctx.beginPath(); for (let i = 1; i < 4; i++) ctx.rect(36 + (mw - 36) * i / 4 - 4, 34, 2, 9); ctx.fill(); ctx.restore(); }); }
      if (pw) pplBake(ctx, 'sfPow', bx + xb + d * (mw * 0.55), 39, 30, 9, 30, 9, ctx => bgkTx(ctx, 'POWER!', 0, 0, 9, '#fff', { w: 900, lw: 3 })); };
    bar(G.pair[0], 0); bar(G.pair[1], 1);
    const left = Math.max(0, Math.ceil(SF.TIME - Math.max(0, el))); pplBake(ctx, 'sfT' + left + G.ph + (el > 0 ? 1 : 0), W / 2, 0, 34, 0, 34, 60, ctx => { const W = 0; bgkP(ctx, left <= 10 && G.ph === 'fight' && el > 0 ? '#e8303a' : '#5b3f9c', BGK_INK, 4, z => { for (let i = 0; i < 6; i++) z.lineTo(W / 2 + Math.cos(i * Math.PI / 3) * 27, 27 + Math.sin(i * Math.PI / 3) * 24); z.closePath(); }); bgkTx(ctx, G.ph === 'fight' ? String(left) : '--', W / 2, 28, 22, '#fff', { w: 900 }); });
    if (G.ph === 'fight' && el < 0) bgkBig(ctx, el < -1.2 ? `第 ${G.round} 局` : '开打！', W / 2, H * 0.4, el < -1.2 ? 50 : 50 + Math.max(0, -el - 0.9) * 120);
    if (over && G.ph !== 'over') bgkBig(ctx, 'K.O.!', W / 2, H * 0.36, 66, '#ff8a5a');
    const pill = (ls, y) => { ctx.font = '700 12px sans-serif'; const w = Math.max(...ls.map(l => ctx.measureText(l).width)) + 22; bgkB(ctx, 'rgba(42,27,61,.8)', W / 2 - w / 2, y, w, ls.length * 17 + 8, 12); ls.forEach((l, i) => bgkTx(ctx, l, W / 2, y + 13 + i * 17, 12, '#ffeec4', { w: 700, s: 0 })); };
    if (G.ph === 'fight' && el > -0.5 && el < 4 && G.round === 1 && G.pair.includes(me.id)) pill(W > 500 ? ['← → 一格一格走　↑ 跳高　在空中按 ↓ 或往前 = 斜斜撞下去'] : ['← → 一格一格走　↑ 跳高', '在空中按 ↓ 或往前 = 斜斜撞下去'], 70);
    if (!over && !G.pair.includes(me.id)) pill([`👀 你在看：${pname(G.pair[0])} VS ${pname(G.pair[1])}`], 70);
  }
  // 选招式的卡：自己的人物在做那一派的招
  let sfPkT = 0, sfPkF = 0; // 只有一个圈在跑（点一次选招会重画整页）；一秒 20 格就够
  function sfPickLoop() { cancelAnimationFrame(sfPkF); const cs = $$('.sfc canvas'); if (!cs.length) return; sfPkF = requestAnimationFrame(sfPickLoop); if (performance.now() - sfPkT < 48 && cs[0].dataset.on) return; sfPkT = performance.now(); cs[0].dataset.on = 1; const now = performance.now() / 1000; cs.forEach((c, i) => { const q = bgkFit(c); if (!q) return; const [x, W, H] = q, C = SF_CH[i], k = (now + i * 0.6) % 2.2, on = k < 0.5; x.clearRect(0, 0, W, H); bgkGlow(x, W / 2, H * 0.5, H * 0.5, C.c, 0.8); if (on) { x.save(); x.translate(W * 0.82, H * 0.5); x.rotate(k * 9); sfPrj(x, C.prj, H * 0.2); x.restore(); } pplDraw(x, me.id, W * 0.45, H * 0.94, H * 0.7, { anim: on ? C.atk : 'block', t: on ? k * 0.8 : now, ring: pcolor(me.id) }); }); }
