  // ═════════ 🧍 平面（2D）游戏里的人：外面选好的那个人物（前缀 ppl）2026-12-24 ═════════
  // 参数跟 chx2 一样。不同的地方：chx2 每一格都把小图放大缩小，手机很吃力；这里每个动作先在旁边（Web Worker）照现在的大小画好，游戏里只是一格对一格搬过去，主线不会停。
  // pplDraw(ctx, 玩家id, x, y脚底, 身高, {anim, t, dir, yaw, view, mood, rot, alpha, ring, shadow, even, dirs})：还没画好先用他上一张；一张都没有（开场头几格）回传 false。
  // pplWarm(ids, 画面上几个像素高, [{anim, ...}])：倒数的时候先画好。名字用 pplTag：同一个名字只画一次字。
  const PPL_CAP = 10e6, PPL_N = { idle: 6, aim: 2, sit: 4, drive: 2, down: 4, fall: 4, sleep: 4, block: 2, dance1: 10, dance2: 10, dance3: 10 };
  const pplSets = new Map(), pplTags = new Map(), pplJobs = [], pplHot = [], pplCur = {}, pplWas = {}; let pplPx = 0, pplBusy = 0, pplUse = 0, pplT = 0, pplSyncAt = 0;
  const pplGrid = H => Math.max(14, Math.round(16 * Math.pow(1.09, Math.round(Math.log(H / 16) / Math.log(1.09))))); // 大小一级一级（9% 一级），镜头远近慢慢动也不会一直重画
  const pplFree = s => { for (const r of s.f.values()) { if (!r.c) continue; pplPx -= r.c.width * r.c.height; if (r.c.close) r.c.close(); else r.c.width = r.c.height = 1; r.c = null; } s.f.clear(); s.idle = null; };
  const pplSweep = () => { pplT = 0; if (performance.now() - pplUse > 15000 && !pplBusy) { pplJobs.length = pplHot.length = 0; for (const s of pplSets.values()) pplFree(s); for (const v of pplBk.values()) v.c.width = v.c.height = 1; pplBk.clear(); pplBkPx = 0; pplSets.clear(); pplTags.clear(); for (const k in pplCur) delete pplCur[k]; for (const k in pplWas) delete pplWas[k]; return; } pplT = setTimeout(pplSweep, 8000); }; // 离开游戏 15 秒：全部放掉
  const pplLive = () => { if (!pplT) pplT = setTimeout(pplSweep, 8000); };
  const pplStore = (s, k, r) => {
    if (!r) { s.f.delete(k); return; } r.S = s.S; s.f.set(k, r); if (!s.idle || k.startsWith('idle')) s.idle = r; pplPx += r.c.width * r.c.height; pplLive();
    if (pplPx > PPL_CAP) for (const [q, v] of [...pplSets].sort((a, b) => a[1].at - b[1].at)) { if (pplPx <= PPL_CAP * 0.8 || pplUse - v.at < 400) break; pplFree(v); pplSets.delete(q); }
  };
  const pplMake = (d, o, f) => { const r = chxDraw(d, o); if (!f) return r; const c = chxCv(r.c.width, r.c.height), g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(r.c, 0, 0); return { c, x: c.width - r.x, y: r.y }; }; // 开不了 Worker 的手机：自己画
  const pplAsk = j => { const { s, k, d, o, f } = j; if (s.f.has(k)) return false; s.f.set(k, {}); // {} = 正在画
    if (chxWkAsk({ k: 'pic', d: d.vk, o, f }, r => { pplBusy--; if (pplSets.get(s.key) !== s) { if (r && r.c.close) r.c.close(); } else pplStore(s, k, r || pplMake(d, o, f)); pplPump(); })) pplBusy++; else pplStore(s, k, pplMake(d, o, f)); return true; };
  const pplPump = () => { while (pplBusy < 2 && (pplHot.length || pplJobs.length)) { if (pplAsk(pplHot.shift() || pplJobs.shift()) && !pplBusy) { setTimeout(pplPump, 30); return; } } };
  // o + 第几格 -> 哪一张
  const pplPic = (d, S, an, fr, n, o) => {
    const A = CHX_AN[an], N = o.dirs || 12, top = o.view === 'top', w = o.yaw == null ? -1 : ((Math.round(o.yaw / 6.28319 * N) % N) + N) % N, mir = w >= 0 ? w > N / 2 : o.dir === -1, f = mir && !o.step, yaw = w >= 0 ? (mir ? N - w : w) * 6.28319 / N : o.view === 'front' ? 0.25 : o.view === 'back' ? 2.84 : top ? 0.6 : 1, sk = d.vk + '|' + S + (top ? 't' : '') + (o.even ? 'e' : '');
    let s = pplSets.get(sk); if (!s) pplSets.set(sk, (s = { key: sk, S, f: new Map(), idle: null, at: 0 })); s.at = pplUse; const aim = o.aim ? Math.round(o.aim * 3) / 3 : 0;
    return { s, d, f, mir, n, an, fr, yaw, aim, k: an + fr + (f ? 'L' : 'R') + Math.round(yaw * 10) + (o.mood || '') + (aim ? '^' + aim : '') };
  };
  const pplFull = (j, S, o) => { const A = CHX_AN[j.an]; j.o = { lod: S >= 200 ? 0 : 1, yaw: j.yaw, el: o.view === 'top' ? 0.85 : 0.1, anim: j.an, k: j.fr / j.n, t: 0, mood: o.mood || A.m || 'ok', bl: A.shut && !o.mood ? 2 : 0, S, aim: j.aim, even: o.even ? 1 : 0 }; return j; };
  const pplFrames = an => PPL_N[an] || (CHX_AN[an].loop ? 8 : Math.max(3, Math.round(CHX_AN[an].d * 12)));
  function pplDraw(ctx, who, x, y, h, o) {
    if (!(h > 1)) return false; const d = chxOf(who), m = ctx.getTransform(), z = Math.hypot(m.a, m.b), H = h * z, id = who.id || who, now = performance.now(), an = CHX_AN[o.anim] ? o.anim : 'idle', A = CHX_AN[an], n = pplFrames(an), t = o.t || 0; pplUse = now;
    const st = o.step || 1.1; let S = pplCur[id]; if (!S || H / S > st || S / H > st) S = pplCur[id] = pplGrid(H);
    const k = A.loop ? ((t / A.d) % 1 + 1) % 1 : Math.max(0, Math.min(1, t / A.d)), fr = A.loop ? Math.floor(k * n) % n : Math.round(k * n), j = pplPic(d, S, an, fr, n, o); let r = j.s.f.get(j.k);
    if (!r) { if (pplBusy >= 2) { if (pplHot.length < 12 && !pplHot.some(q => q.k === j.k && q.s === j.s)) pplHot.push(pplFull(j, S, o)); } else if (chxWkGet() || now - pplSyncAt > 120) { pplSyncAt = now; pplAsk(pplFull(j, S, o)); r = j.s.f.get(j.k); } } // 现在就要的排在前面
    if (r && r.c) pplWas[id] = r; else { r = pplWas[id]; if (!r || !r.c) r = j.s.idle; bgkMiss.n++; } // 还不是要的那一格：外面在存图的就先不存
    if (o.shadow !== false) { ctx.fillStyle = 'rgba(28,18,56,.28)'; ctx.beginPath(); ctx.ellipse(x, y, h * 0.24, h * (o.view === 'top' ? 0.17 : 0.06), 0, 0, 6.2832); ctx.fill(); }
    if (o.ring) { ctx.strokeStyle = o.ring; ctx.lineWidth = Math.max(1.5, h * 0.035); ctx.beginPath(); ctx.ellipse(x, y, h * 0.28, h * (o.view === 'top' ? 0.2 : 0.075), 0, 0, 6.2832); ctx.stroke(); }
    if (!r || !r.c) return false; const al = ctx.globalAlpha; if (o.alpha != null) ctx.globalAlpha = al * o.alpha;
    const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, rot = (o.rot || 0) + (m.b ? Math.atan2(m.b, m.a) : 0);
    const sk = o.step ? H / r.S : 1, mx = o.step && j.mir ? -sk : sk; // o.step：镜头一直远近的游戏，大小差这么多倍才重画，中间放大缩小搬（不然旁边的 Worker 一直在画，手机会热）
    if (rot) { const c = Math.cos(rot), q = Math.sin(rot), u = H * 0.45, c0 = m.a / z, q0 = m.b / z; ctx.setTransform(c * mx, q * mx, -q * sk, c * sk, X + q0 * u, Y - c0 * u); ctx.drawImage(r.c, -r.x, u / sk - r.y); } else if (o.step) { ctx.setTransform(mx, 0, 0, sk, X, Y); ctx.drawImage(r.c, -r.x, -r.y); } else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(r.c, Math.round(X - r.x), Math.round(Y - r.y)); }
    ctx.setTransform(m); if (o.alpha != null) ctx.globalAlpha = al; return true;
  }
  // 倒数的时候先画好。px = 画面上几个像素高；jobs = [{anim, view, yaws: [..], both: 1（左右都要）, ...}]
  function pplWarm(ids, px, jobs) {
    const S = pplGrid(px); pplUse = performance.now(); pplLive(); for (const q of jobs) for (const id of ids) { if (!CHX_AN[q.anim]) continue; const d = chxOf(id), n = pplFrames(q.anim), last = CHX_AN[q.anim].loop ? n - 1 : n;
      for (const v of q.yaws ? q.yaws.map(yaw => ({ ...q, yaw })) : q.both ? [q, { ...q, dir: -1 }] : [q]) for (let fr = 0; fr <= (q.one ? 0 : last); fr++) pplJobs.push(pplFull(pplPic(d, S, q.anim, fr, n, v), S, v)); }
    if (pplJobs.length > 900) pplJobs.length = 900; pplPump();
  }
  // 名字牌（小胶囊，左边一点是自己的颜色；样子跟 bgkTag 一样）：每个名字只画一次，之后是搬图。x, y = 正中间。回传宽度
  function pplTag(ctx, txt, x, y, size, col, mine, tc) {
    const m = ctx.getTransform(), z = Math.max(8, Math.round(size * m.a * 2) / 2), k = txt + '|' + col + z + (mine ? 1 : 0) + (tc || ''); pplUse = performance.now(); let c = pplTags.get(k);
    if (!c) { let g = chxCv(2).getContext('2d'); g.font = `800 ${z}px sans-serif`; c = chxCv(Math.ceil(g.measureText(txt).width + z * 1.5) + 4, Math.ceil(z * 1.45) + 4); g = c.getContext('2d'); bgkTag(g, txt, c.width / 2, c.height / 2, z, col, mine, tc); if (pplTags.size > 200) pplTags.clear(); pplTags.set(k, c); pplLive(); }
    if (m.b) ctx.drawImage(c, x - c.width / 2 / m.a, y - c.height / 2 / m.a, c.width / m.a, c.height / m.a); else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, Math.round(m.a * x + m.e - c.width / 2), Math.round(m.d * y + m.f - c.height / 2)); ctx.setTransform(m); } return c.width / m.a;
  }
  // 会一直画的小东西（车身、箱子、头像格、字）：照现在的大小画一次存起来，key 一样就只是搬图。(x, y) = 基准点；l t r b = 往左、上、右、下多大。draw(g) 里 (0,0) 就是基准点
  // 里面有头像、图还没载好（bgkMiss 变了）就这一格照画、不存。大小会慢慢变的东西先用 pplQ 把大小分级，不然每一格都重画
  const pplBk = new Map(); let pplBkPx = 0; const pplQ = v => Math.pow(1.05, Math.round(Math.log(v) / Math.log(1.05)));
  function pplGet(key, z, l, t, r, b, draw) {
    const k = key + '|' + z.toFixed(3); let c = pplBk.get(k); pplUse = performance.now();
    if (c) { if (pplUse - c.at > 1000) { c.at = pplUse; pplBk.delete(k); pplBk.set(k, c); } return c; }
    c = { c: chxCv(Math.ceil((l + r) * z) + 2, Math.ceil((t + b) * z) + 2), x: Math.round(l * z) + 1, y: Math.round(t * z) + 1, at: pplUse }; const g = c.c.getContext('2d'), n = bgkMiss.n; g.setTransform(z, 0, 0, z, c.x, c.y); g.lineJoin = g.lineCap = 'round'; draw(g);
    if (bgkMiss.n === n) { pplBk.set(k, c); pplBkPx += c.c.width * c.c.height; pplLive(); for (const [q, v] of pplBk) { if (pplBkPx < 5e6) break; if (q === k) continue; pplBkPx -= v.c.width * v.c.height; v.c.width = v.c.height = 1; pplBk.delete(q); } }
    return c;
  }
  function pplBake(ctx, key, x, y, l, t, r, b, draw) {
    const m = ctx.getTransform(), c = pplGet(key, m.a, l, t, r, b, draw); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c.c, Math.round(m.a * x + m.e) - c.x, Math.round(m.a * y + m.f) - c.y); ctx.setTransform(m);
  }
  // 只有头（跟 bgkHead 一样的参数）：照现在的大小存一张，没有歪、没有压扁就一格对一格搬
  function pplHead(ctx, id, x, y, H, o = {}) {
    const m = ctx.getTransform(), z = Math.hypot(m.a, m.b), S = pplQ(H * z), d = chxOf(id), dir = o.dir === -1 ? -1 : 1, c = pplGet('hd' + d.vk + (o.mood || 'ok') + dir + (o.yaw == null ? '' : o.yaw) + '|' + S.toFixed(1), 1, S * 0.95, S * 1.7, S * 0.95, S * 0.35, g => bgkHead(g, id, 0, 0, S, { wk: 1, mood: o.mood, yaw: o.yaw, dir }));
    const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, rot = (o.rot || 0) + (m.b ? Math.atan2(m.b, m.a) : 0), sx = o.sx || 1, sy = o.sy || 1;
    if (Math.abs(rot) < 0.03 && Math.abs(sx - 1) < 0.03 && Math.abs(sy - 1) < 0.03) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c.c, Math.round(X) - c.x, Math.round(Y) - c.y); }
    else { const a = Math.cos(rot), q = Math.sin(rot), u = S / 2, a0 = m.a / z, q0 = m.b / z; ctx.setTransform(a * sx, q * sx, -q * sy, a * sy, X + q0 * u, Y - a0 * u); ctx.drawImage(c.c, -c.x, u - c.y); }
    ctx.setTransform(m);
  }
