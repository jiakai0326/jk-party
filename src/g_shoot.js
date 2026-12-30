  // ═════════ 🔫 大乱斗（GAMES.shoot 在 app.js；这里是规则、电脑、画面。前缀 sh）═════════
  // 每个人自己手机跑自己的人：左手摇杆走路，右手摇杆瞄准（按着就一直开枪）。
  // 被打中由「被打的人」自己算，所以没有人可以说自己没死；扣多少血跟着下一包位置送回去，打的人才跳数字（大家看到的一样）。
  // 地图、道具出现的地方和是什么，全部从 seed 算，不用送；捡走、油桶爆炸才送一条（带第几次），每 2.5 秒再对一次，漏了会补。
  const SHW = [ // 武器：d 伤害 cd 几秒一枪 v 子弹多快 l 飞几秒 n 一次几颗 sp 散多开 am 几发 r 爆炸半径
    { n: '手枪', d: 25, cd: 0.22, v: 950, l: 0.75, rg: 480 },
    { n: '散弹枪', d: 14, cd: 0.62, v: 900, l: 0.33, n6: 6, sp: 0.42, am: 8, rg: 210, tip: '靠近打最痛' },
    { n: '机关枪', d: 11, cd: 0.08, v: 950, l: 0.62, sp: 0.15, am: 60, rg: 420, tip: '按着扫过去' },
    { n: '大炮', d: 72, cd: 0.85, v: 560, l: 1.15, am: 4, r: 98, rg: 430, tip: '打地上也会炸到' }];
  const SHK = { 1: '散弹枪', 2: '机关枪', 3: '大炮', 4: '补血', 5: '护盾', 6: '跑很快', 7: '黄金空投' }, SHKC = { 1: '#ff9f43', 2: '#5ec8f2', 3: '#b38bff', 4: '#ff7b8a', 5: '#6fd3ff', 6: '#ffe066', 7: '#ffd043' };
  const SHB = { R: 15, D: 66, RAD: 118, BACK: 18e3, PAD: 9e3, DROP0: 22e3, DROP: 24e3, REACH: 36, DUCK: 7, DUCKT: 8e3 }; // 油桶、道具几毫秒后再出现、小鸭子
  const SH = { R: 16, SPEED: 235, BSPEED: 950, DMG: 25, CD: 0.22, LIFE: 0.75, map: shMap,
    move(b, walls, dx, dy, dt) { const nx = b.x + dx * SH.SPEED * dt, ny = b.y + dy * SH.SPEED * dt; if (!shBlocked(walls, nx, b.y, SH.R)) b.x = nx; if (!shBlocked(walls, b.x, ny, SH.R)) b.y = ny; },
    inWall: (walls, x, y) => walls.some(w => x > w[0] && x < w[0] + w[2] && y > w[1] && y < w[1] + w[3]) };
  function shBlocked(walls, x, y, r) { for (const w of walls) if (x + r > w[0] && x - r < w[0] + w[2] && y + r > w[1] && y - r < w[1] + w[3]) return true; return false; }
  // 从 a 到 b 的直线有没有被挡（pad = 人的半径，走路用；0 = 看得到、子弹打得到）
  function shClear(ws, x0, y0, x1, y1, pad) {
    const dx = x1 - x0, dy = y1 - y0;
    for (const w of ws) { let a = 0, b = 1; const L = w[0] - pad, R = w[0] + w[2] + pad, T = w[1] - pad, B = w[1] + w[3] + pad;
      if (Math.abs(dx) < 1e-6) { if (x0 <= L || x0 >= R) continue; } else { const p = (L - x0) / dx, q = (R - x0) / dx; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); if (a >= b) continue; }
      if (Math.abs(dy) < 1e-6) { if (y0 <= T || y0 >= B) continue; } else { const p = (T - y0) / dy, q = (B - y0) / dy; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); if (a >= b) continue; }
      return false; }
    return true;
  }
  // 地图：四种样子（草地、夜市、雪地、糖果）× 四种排法（乱放、十字街、大院、一圈）。每一块离别的都有 46 以上，所以一定走得过去
  // walls = 走不过的 [x, y, 宽, 高, 种类]：0、1 高的（挡子弹），2 水池（子弹飞得过）；前面 4 个是边界
  function shMap(seed, n) {
    const W = 1300 + Math.max(0, n - 4) * 90, H = 860 + Math.max(0, n - 4) * 55, r = rng32(seed), walls = [[0, 0, W, 20, 0], [0, H - 20, W, 20, 0], [0, 0, 20, H, 0], [W - 20, 0, 20, H, 0]], hold = [[W / 2 - 62, H / 2 - 62, 124, 124]], GAP = 46;
    const th = Math.floor(r() * 4), ly = Math.floor(r() * 4), R = (a, b) => a + r() * (b - a), hit = (a, b, g) => a[0] < b[0] + b[2] + g && a[0] + a[2] + g > b[0] && a[1] < b[1] + b[3] + g && a[1] + a[3] + g > b[1];
    const add = (...g) => { g = g.map(q => [Math.round(q[0]), Math.round(q[1]), Math.round(q[2]), Math.round(q[3]), q[4]]); if (g.some(q => q[0] < 66 || q[1] < 66 || q[0] + q[2] > W - 66 || q[1] + q[3] > H - 66 || walls.slice(4).some(w => hit(q, w, GAP)) || hold.some(w => hit(q, w, 0)))) return 0; walls.push(...g); return 1; };
    const kind = () => { const q = r(); return q < 0.17 ? 2 : q < 0.6 ? 0 : 1; };
    if (ly === 1) { const cx = Math.round(W / 250), cy = Math.round(H / 215), sx = (W - 120) / cx, sy = (H - 120) / cy; for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) if (r() < 0.86) { const w = R(0.42, 0.72) * sx, h = R(0.4, 0.68) * sy; add([60 + i * sx + R(0.1, 0.9) * (sx - w), 60 + j * sy + R(0.1, 0.9) * (sy - h), w, h, kind()]); } }
    if (ly === 2) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = W / 2 + a * 185, y = H / 2 + b * 150, q = 46, L = 130, k = r() < 0.5 ? 0 : 1; add([a < 0 ? x : x - L, y - q / 2, L, q, k], [x - q / 2, b < 0 ? y : y - L * 0.72, q, L * 0.72, k]); }
    if (ly === 3) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39, w = R(74, 118), h = R(64, 96); add([W / 2 + Math.cos(a) * W * 0.27 - w / 2, H / 2 + Math.sin(a) * H * 0.29 - h / 2, w, h, i % 4 === 1 ? 2 : i % 2]); }
    for (let k = 0, want = 4 + 8 + n; k < 260 && walls.length < want; k++) { const L = r() < 0.18, w = R(56, 200), h = R(56, 170), x = R(66, W - 66 - w), y = R(66, H - 66 - h), t = kind(); if (L && t < 2 && w > 120 && h > 110) add([x, y, w, 50, t], [x, y, 50, h, t]); else add([x, y, w, h, t]); }
    const free = (x, y, g) => !walls.some(w => x > w[0] - g && x < w[0] + w[2] + g && y > w[1] - g && y < w[1] + w[3] + g), far = (l, x, y, d) => l.every(q => Math.hypot(q[0] - x, q[1] - y) >= d), drop = [W / 2, H / 2];
    const some = (N, g, ok, tr = 900) => { const l = []; for (let k = 0; l.length < N && k < tr; k++) { const x = Math.round(R(50, W - 50)), y = Math.round(R(50, H - 50)); if (free(x, y, g) && ok(x, y, l)) l.push([x, y]); } return l; };
    const spawns = some(18, 30, (x, y, l) => far([drop], x, y, 130) && far(l, x, y, 90)); while (spawns.length < 6) spawns.push(...some(1, 30, () => 1), drop);
    const pads = [drop, ...some(4 + Math.ceil(n / 2), 36, (x, y, l) => far([drop], x, y, 200) && far(l, x, y, 215))], barrels = some(3 + Math.floor(n / 3), 52, (x, y, l) => far(pads, x, y, 90) && far(spawns, x, y, 60) && far(l, x, y, 170));
    const dk = some(14, 24, (x, y) => far(pads, x, y, 60) && far(barrels, x, y, 60)).sort((a, b) => Math.min(a[0], W - a[0], a[1], H - a[1]) - Math.min(b[0], W - b[0], b[1], H - b[1]))[0] || spawns[0];
    return { W, H, walls, spawns, pads, barrels, duck: dk, th, ly, tall: walls.filter(w => w[4] !== 2) };
  }
  const shKind = (i, k) => { if (!i) return 7; const r = rng32((parseInt(sh.key.split(':').pop()) || 1) + i * 7919 + k * 104729); r(); const q = r(); return q < 0.2 ? 1 : q < 0.4 ? 2 : q < 0.55 ? 3 : q < 0.77 ? 4 : q < 0.89 ? 5 : 6; };

  let sh = null;
  function shStop() { if (sh) { cancelAnimationFrame(sh.raf); window.removeEventListener('keydown', sh.kd); window.removeEventListener('keyup', sh.ku); sh = null; } }
  const shTeam = (g, id) => (g.teams ? g.ids.indexOf(id) % 2 : -1);
  const shCol = (g, id) => (g.teams ? (shTeam(g, id) ? '#5ec8f2' : '#ff7b7b') : pcolor(id));
  const shFoe = (g, a, b) => a !== b && (!g.teams || shTeam(g, a) !== shTeam(g, b));
  function shRank(g) { const r = g.results || {}; return g.ids.slice().sort((a, b) => ((r[b] || {}).k || 0) - ((r[a] || {}).k || 0) || ((r[a] || {}).d || 0) - ((r[b] || {}).d || 0)); }
  const shOnM = o => !!(o && o.al) && performance.now() - o.at < 20e3; // 20 秒没有消息 = 走了，画面上不画：子弹也不可以被他挡住，电脑也不要一直打他
  function shEveryone() {
    const list = Object.values(sh.mine).map(b => ({ id: b.id, x: b.x, y: b.y, alive: b.alive }));
    for (const [id, o] of Object.entries(sh.others)) if (!sh.mine[id]) list.push({ id, x: o.x, y: o.y, alive: shOnM(o) });
    return list;
  }
  const shAt = id => { const b = sh.mine[id]; if (b) return [b.x, b.y]; const o = sh.others[id]; if (!o) return null; const k = Math.min(1, (performance.now() - o.at) / (sh.iv || 120)); return [o.px + (o.x - o.px) * k, o.py + (o.y - o.py) * k]; };
  function shSpawn(b) {
    const foes = shEveryone().filter(o => o.id !== b.id && o.alive);
    let best = sh.map.spawns[0], bd = -1;
    for (const s of sh.map.spawns) { const d = Math.min(9999, ...foes.map(o => Math.hypot(o.x - s[0], o.y - s[1]))) + Math.random() * 150; if (d > bd) { bd = d; best = s; } }
    Object.assign(b, { x: best[0], y: best[1], hp: 100, alive: true, respawn: 0, inv: 1.2, w: 0, am: 0, sd: 0, fast: 0, path: null, seeT: 0, tgt: null }); shFx('ring', b.x, b.y, 0.4, '#ffffff', 44);
  }
  const shBody = (id, s) => ({ id, ang: 0, cd: 0, bot: isBot(id), x: s[0], y: s[1], hp: 100, alive: true, respawn: 0, inv: 0, w: 0, am: 0, sd: 0, fast: 0 });
  // 特效：{k 种类, x, y, t 过了几秒, d 几秒, c 颜色, r 多大}；太多就丢掉最旧的
  function shFx(k, x, y, d, c, r, o) { if (!sh) return; if (sh.fx.length > 70) sh.fx.shift(); sh.fx.push({ k, x, y, t: 0, d, c, r, s: sh.fxN = (sh.fxN || 0) + 1, ...o }); }
  const shNear = (x, y) => { const m = sh.mine[me.id]; return m ? Math.hypot(m.x - x, m.y - y) : 1e9; };
  const shSay = (t, c, ms = 2200) => { sh.ban = { t, c: c || '#ffe066', at: performance.now(), ms }; };

  function shSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed;
    if (sh && sh.key === key) return sh;
    shStop();
    const canvas = document.createElement('canvas');
    sh = { key, canvas, raf: 0, map: SH.map(g.seed, g.ids.length), local: fx.cd('shoot:' + key, 3600), mine: {}, others: {}, bullets: [], kills: {}, deaths: {}, feed: [], sent: 0, outShots: [], hits: [], stickL: null, stickR: null, keys: {}, mouse: null, ended: false, cdn: 4, tl: {}, tlAt: 0, fx: [], num: [], run: {}, combo: {}, fly: [], hot: {}, shk: 0, zoom: 0, cam: null, sx: 0, sy: 0, duckN: 0, duckTo: 0, duckHop: 0, dropN: -1 };
    sh.pads = sh.map.pads.map((p, i) => ({ x: p[0], y: p[1], k: 0, at: i ? 1500 + i * 1300 : SHB.DROP0 })); sh.bar = sh.map.barrels.map(p => ({ x: p[0], y: p[1], k: 0, at: 0 })); shSolid(0);
    g.ids.forEach(id => { sh.kills[id] = 0; sh.deaths[id] = 0; });
    const mineIds = [me.id, ...(role === 'host' ? g.ids.filter(isBot) : [])].filter(id => g.ids.includes(id));
    mineIds.forEach(id => { sh.mine[id] = shBody(id, sh.map.spawns[(g.ids.indexOf(id) * 5 + 1) % sh.map.spawns.length]); });
    const old = rel.get('shoot:' + key); if (old) { shTally(old.l || {}); shPads(old.p); for (const id in old.m) if (sh.mine[id]) { const [x, y, hp, w, am, sd] = old.m[id]; Object.assign(sh.mine[id], { x, y, hp, alive: hp > 0, respawn: hp > 0 ? 0 : 2, w: w || 0, am: am || 0, sd: sd || 0 }); } } // 重开网页：几杀几死、血、位置、手上的枪接着
    const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width]; };
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {}
      const [x, y, w] = pos(e);
      if (e.pointerType === 'mouse') { sh.mouseDown = true; sh.mouse = [x, y]; return; }
      const st = { id: e.pointerId, ox: x, oy: y, x, y };
      if (x < w / 2) sh.stickL = st; else sh.stickR = st;
    });
    canvas.addEventListener('pointermove', e => {
      const [x, y] = pos(e);
      if (e.pointerType === 'mouse') { sh.mouse = [x, y]; return; }
      for (const s of [sh.stickL, sh.stickR]) if (s && s.id === e.pointerId) { s.x = x; s.y = y; const dx = x - s.ox, dy = y - s.oy, d = Math.hypot(dx, dy); if (d > 62) { s.ox = x - dx / d * 62; s.oy = y - dy / d * 62; } } // 拉太远：圈圈跟着手指走，转方向才不会迟
    });
    const up = e => {
      if (e.pointerType === 'mouse') { sh.mouseDown = false; return; }
      if (sh.stickL && sh.stickL.id === e.pointerId) sh.stickL = null;
      if (sh.stickR && sh.stickR.id === e.pointerId) sh.stickR = null;
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    sh.kd = e => { sh.keys[e.key.toLowerCase()] = true; }; sh.ku = e => { sh.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', sh.kd); window.addEventListener('keyup', sh.ku);
    let last = performance.now();
    const loop = now => {
      if (!sh || sh.key !== key) return;
      sh.raf = requestAnimationFrame(loop);
      if (now - last < 10) return; /* 120 格的手机隔一格才画（= 60 格）：多画一倍只会发烫，90 格照旧 */ const dt = Math.min(0.033, (now - last) / 1000); last = now;
      const G2 = S && S.g; if (!G2 || G2.seed !== g.seed) return;
      try {
        const left = sh.local + G2.dur * 1000 - now, c = Math.ceil((sh.local - now) / 1000), z = Math.ceil(left / 1000);
        if (c !== sh.cdn && c >= 0 && c <= 3) { sh.cdn = c; if (c > 0) sfx.tick(); else sfx.go(); }
        if (z !== sh.z && G2.ph === 'run') { sh.z = z; if (z > 0 && z <= 5) sfx.tick(); if (z === 30 && G2.dur > 60) shSay('最后 30 秒！', '#ff9a7a'); }
        if (now >= sh.local && left > 0 && G2.ph === 'run') { shHost(G2, now); shTick(G2, dt, now); rel.put('shoot:' + key, shKeep); if (now - sh.tlAt > 2500) { sh.tlAt = now; const l = {}; for (const id in sh.mine) if (sh.tl[id]) l[id] = sh.tl[id]; const p = shPadsOut(); if (Object.keys(l).length || p) bcast({ t: 'skt', l, p }); } /* 断网漏掉的击倒、捡走的道具：每 2.5 秒讲一次总数 */ }
        if (left <= 0 && G2.ph === 'run' && now - (sh.fl || -1e9) > 900 && sh.mine[me.id]) { sh.fl = now; const l = {}; for (const id in sh.mine) if (sh.tl[id]) l[id] = sh.tl[id]; bcast({ t: 'skt', l, p: shPadsOut(), f: me.id }); } // 时间到：每部手机再讲一次总数（成绩没出来就每 0.9 秒再讲），房主听到了才算，最后一刻打倒的才不会漏
        if (!sh.ended && (role === 'host' ? endHeard(G2, left, sh.fin) : left < -6000)) { // 时间到：房主交成绩（房主不在就别人代交）
          sh.ended = true;
          const A = sh; saveSure(st => {
            const gg = st.g; if (gg.seed !== G2.seed || gg.ph === 'done') return false;
            const out = Object.fromEntries(G2.ids.map(id => [id, { k: A.kills[id] || 0, d: A.deaths[id] || 0 }])); /* 存的那一刻才数：没网重试的时候可能又收到别人的 */
            gg.results = out; gg.ph = 'done';
            if (gg.ids.length > 1) { if (gg.teams) { const sc = [0, 1].map(t => gg.ids.filter(id => shTeam(gg, id) === t).reduce((s, id) => s + out[id].k, 0)); gg.score = sc; if (sc[0] !== sc[1]) awardTeam(st, gg.ids.filter(id => shTeam(gg, id) === (sc[0] > sc[1] ? 0 : 1))); else stampRes(st, {}); } else award(st, shRank(gg)); }
          });
        }
        shDraw(G2, now, left, dt);
      } catch (e) { console.error(e); }
    };
    sh.raf = requestAnimationFrame(loop);
    return sh;
  }
  // 房主可以交成绩了吗：在的人都讲过总数才算。房主刚断过网、刚重开网页，手上是旧的数字，一回来马上交会算错哪一队赢；一直听不到就等到 5.5 秒（别的手机 6 秒会代交）
  function endHeard(g, left, f = {}) { /* 大乱斗、贪吃蛇共用。f[id] = 他时间到以后讲过总数 */
    const L = g.ids.filter(id => id !== me.id && !isBot(id)); if (!L.length) return left <= 0; if (left > -800) return false;
    return left < -5500 || L.every(id => awGone(id) >= 25) || (L.some(id => f[id]) && L.every(id => f[id] || awGone(id) >= 3));
  }
  // 换了房主：新房主接手电脑（以前房主走了，电脑全部定住）；旧房主回来，电脑还给新的（见 onMsg）
  function shHost(g, now) {
    if (role !== 'host' || now - (sh.adAt || 0) < 500) return; sh.adAt = now;
    for (const id of g.ids) if (isBot(id) && !sh.mine[id]) { const o = sh.others[id]; if (o && now - o.at < 2500) continue; if (!o && now - sh.local < 3000) continue; const b = shBody(id, o ? [o.x, o.y] : sh.map.spawns[0]); if (o) Object.assign(b, { hp: o.hp > 0 ? o.hp : 100, alive: !!o.al, respawn: o.al ? 0 : 2, ang: o.a }); sh.mine[id] = b; delete sh.others[id]; }
  }

  // ── 道具、油桶、小鸭子 ──
  const shNow = now => (now == null ? performance.now() : now) - sh.local;
  const shPadsOut = () => (sh.pads.some(p => p.k) || sh.bar.some(p => p.k) ? [sh.pads.map(p => [p.k, Math.round(p.at)]), sh.bar.map(p => [p.k, Math.round(p.at)])] : undefined);
  function shPads(p) { if (!Array.isArray(p)) return; [sh.pads, sh.bar].forEach((L, j) => (Array.isArray(p[j]) ? p[j] : []).forEach((q, i) => { if (L[i] && Array.isArray(q) && q[0] > L[i].k) { L[i].k = q[0]; L[i].at = +q[1] || 0; } })); shSolid(shNow()); }
  function shSolid(t) { sh.live = sh.bar.map(b => (t >= b.at ? 1 : 0)).join(''); sh.solid = sh.map.walls.concat(sh.bar.filter(b => t >= b.at).map(b => [b.x - 13, b.y - 13, 26, 26, 3])); }
  function shTake(b, i, t) { // 我的人（或我算的电脑）踩到道具
    const p = sh.pads[i], k = shKind(i, p.k); if (k === 4 && b.hp >= 100) return; const n = p.k; p.k++; p.at = t + (i ? SHB.PAD : SHB.DROP); bcast({ t: 'shp', i, k: n, id: b.id, a: Math.round(p.at) });
    if (k <= 3) { b.w = k; b.am = SHW[k].am; } if (k === 4) b.hp = Math.min(100, b.hp + 50); if (k === 5) b.sd = 50; if (k === 6) b.fast = 6; if (k === 7) { b.hp = 100; b.sd = 50; b.w = 3; b.am = 6; b.fast = 4; }
    shGot(b.id, i, k);
  }
  function shGot(id, i, k) { const p = sh.pads[i], c = SHKC[k]; shFx('ring', p.x, p.y, 0.35, c, 40); if (k === 7) { shSay(id === me.id ? '你抢到黄金空投！' : pname(id) + ' 抢到黄金空投！', '#ffd043'); if (id !== me.id) sfx.whoosh(); } if (id === me.id) { sh.tip = { t: k === 7 ? '补满血 + 护盾 + 6 发大炮' : SHK[k] + (SHW[k] && k <= 3 ? '：' + SHW[k].tip : ''), at: performance.now(), c }; sfx.pop(); fx.vib(20); if (k === 7) sfx.win(); } }
  function shBoom(i, k, by, at) { // 油桶炸了：开枪的那台说了算，全部人照着炸，每个人自己扣自己的血
    const b = sh.bar[i]; if (!b || k < b.k) return; b.k = k + 1; b.at = at; shSolid(shNow()); shBlast(b.x, b.y, by, SHB.D, SHB.RAD, 4);
  }
  function shBlast(x, y, by, D, R, w) {
    const g = S.g, d = shNear(x, y); shFx('boom', x, y, 0.5, w === 4 ? '#ff8a3c' : '#ffd43b', R * 0.8); for (let i = 0; i < 5; i++) shFx('puff', x + Math.cos(i * 1.26) * R * 0.4, y + Math.sin(i * 1.26) * R * 0.3, 0.55 + i * 0.05, '#6b5a7d', 26);
    if (d < 520) { sfx.boom(); sh.shk = Math.max(sh.shk, 1 - d / 640); if (d < 260) fx.vib(40); }
    for (const b of Object.values(sh.mine)) { if (!b.alive || b.inv > 0 || !shFoe(g, by, b.id)) continue; const q = Math.hypot(b.x - x, b.y - y) - SH.R; if (q < R && shClear(sh.map.tall, x, y, b.x, b.y, -4)) shHurt(b, Math.round(D * (1 - 0.55 * Math.max(0, q) / R)), by, w, x, y); }
  }
  function shDuck(on) { const now = performance.now(); if (now < sh.duckTo + 12e3 && !on) return; sh.duckN = 0; sh.duckTo = now + SHB.DUCKT; shSay('🦆 小鸭子生气了！子弹全部变鸭子', '#ffe066', 2800); sfx.rope(); setTimeout(() => sfx.rope(), 160); setTimeout(() => sfx.rope(), 320); }

  // ── 开枪、扣血 ──
  function shShots(id, x, y, a, w, age) { // 一枪 = 一颗或好几颗；散开的角度是固定的，每台手机一样
    const W = SHW[w] || SHW[0], n = W.n6 || 1, t = Math.min(0.3, age || 0);
    for (let i = 0; i < n; i++) { const q = a + (n > 1 ? (i / (n - 1) - 0.5) * W.sp : 0), vx = Math.cos(q) * W.v, vy = Math.sin(q) * W.v; sh.bullets.push({ x, y, vx, vy, o: id, w, life: W.l, late: t }); } // late：路上花掉的时间，下一格补走；一小步一小步补，站很近的人不会被跳过去
    sh.hot[id] = performance.now();
  }
  function shFire(b) {
    if (b.cd > 0 || !b.alive) return;
    const W = SHW[b.w || 0]; b.cd = W.cd * (b.bot ? 1.35 : 1); const sp = b.w === 2 ? W.sp : 0, a = b.ang + (Math.random() - 0.5) * sp, w = b.w || 0;
    let x = b.x + Math.cos(a) * 22, y = b.y + Math.sin(a) * 22; if (SH.inWall(sh.map.tall, x, y)) { x = b.x; y = b.y; } // 贴着墙：子弹从身体出来，不会一开枪就没了
    shShots(b.id, x, y, a, w, 0); sh.outShots.push([b.id, Math.round(x), Math.round(y), +a.toFixed(3), performance.now(), w]);
    if (w && --b.am <= 0) { b.w = 0; if (b.id === me.id) { sh.tip = { t: '子弹用完了，换回手枪', at: performance.now(), c: '#ffffff' }; sfx.flip(); } }
    if (b.id === me.id) { if (w === 1) { sfx.shoot(); sfx.gPunch(0.5, 1); sh.shk = Math.max(sh.shk, 0.22); } else if (w === 3) { sfx.drum(); sfx.whoosh(); sh.shk = Math.max(sh.shk, 0.3); } else if (w !== 2 || (sh.mg = !sh.mg)) sfx.shoot(); }
  }
  function shHurt(b, dmg, by, w, x, y) { // 只有这个人自己的手机会叫：扣血，下一包告诉大家谁打了他几点
    let d = dmg; if (b.sd > 0) { const s = Math.min(b.sd, d); b.sd -= s; d -= s; } b.hp -= d; const h = sh.hits.find(q => q[0] === by && q[1] === b.id); if (h) h[2] += dmg; else sh.hits.push([by, b.id, dmg]); shNum(by, b.id, dmg);
    if (b.id === me.id) { sfx.hit(); fx.vib(20); sh.red = 1; sh.redA = Math.atan2(y - b.y, x - b.x); sh.shk = Math.max(sh.shk, 0.18); }
    if (b.hp <= 0) { b.alive = false; b.respawn = 2; shDie(b.id, by, undefined, w); bcast({ t: 'kill', k: by, v: b.id, n: sh.tl[b.id][by], w }); }
  }
  function shNum(by, v, d) { // 我打中别人：头上跳数字（同一个人连着打，加在一起）
    sh.flash = sh.flash || {}; sh.flash[v] = performance.now(); if (by !== me.id) return; const p = shAt(v), o = sh.num.find(q => q.v === v && q.t < 0.45); if (!p) return; if (o) { o.n += d; o.t = 0; o.x = p[0]; o.y = p[1]; } else sh.num.push({ v, n: d, x: p[0], y: p[1], t: 0 });
  }
  const shKeep = () => ({ l: sh.tl, p: shPadsOut(), m: Object.fromEntries(Object.values(sh.mine).map(b => [b.id, [Math.round(b.x), Math.round(b.y), b.alive ? b.hp : 0, b.w, b.am, b.sd]])) });
  // 谁被谁打倒几次（sh.tl[倒下的人][打的人]）：倒下的人的手机说了算，讯息带的是「总共几次」，漏了几条，下一条就补齐，也不会算两次
  function shTally(l) { for (const v in l) { const a = sh.tl[v] = sh.tl[v] || {}; for (const k in l[v]) a[k] = Math.max(a[k] || 0, l[v][k]); } const K = {}, D = {}; for (const v in sh.tl) for (const k in sh.tl[v]) { const n = sh.tl[v][k]; D[v] = (D[v] || 0) + n; if (k !== v) K[k] = (K[k] || 0) + n; } Object.assign(sh.kills, K); Object.assign(sh.deaths, D); }
  function shDie(victim, killer, n, w) {
    const k0 = killer || victim, had = (sh.tl[victim] || {})[k0] || 0, now = performance.now(); shTally({ [victim]: { [k0]: n || had + 1 } }); if (n && n <= had) return; // 补送的：已经知道了
    sh.feed.unshift({ k: killer, v: victim, w: w || 0, at: now }); sh.feed = sh.feed.slice(0, 4);
    const p = shAt(victim), q = killer && shAt(killer), was = sh.run[victim] || 0; sh.run[victim] = 0; const c = sh.combo[k0] || (sh.combo[k0] = { n: 0, at: -1e9 }); c.n = now - c.at < 4500 ? c.n + 1 : 1; c.at = now; if (k0 !== victim) sh.run[k0] = (sh.run[k0] || 0) + 1;
    if (p) { const a = q ? Math.atan2(p[1] - q[1], p[0] - q[0]) : -1.57, col = pcolor(victim); sh.fly.push({ id: victim, x: p[0], y: p[1], vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, t: 0, s: Math.cos(a) < 0 ? -1 : 1 }); shFx('hit', p[0], p[1] - 18, 0.32, '#ffd43b', 34); for (let i = 0; i < 9; i++) shFx('bit', p[0], p[1] - 16, 0.55 + (i % 3) * 0.12, i % 2 ? col : '#ffffff', 4 + (i % 3), { vx: Math.cos(i * 0.7 + a) * (90 + (i * 37) % 120), vy: Math.sin(i * 0.7 + a) * (90 + (i * 53) % 120) }); }
    const N = ['', '', '双杀！', '三杀！！', '四杀！！！'][Math.min(4, c.n)] || '';
    if (killer === me.id && victim !== me.id) { sh.zoom = 1; sfx.ok(); if (c.n > 1) sfx.big(); sh.big = { t: N || '打倒 ' + pname(victim).slice(0, 5), at: now, c: c.n > 1 ? '#ff9a5c' : '#ffe066' }; fx.vib(c.n > 1 ? [40, 40, 60] : 30); }
    else if (c.n >= 3 && k0 !== victim) shSay(pname(killer) + ' ' + N, '#ff9a7a');
    if (was >= 4 && killer && killer !== victim) shSay((killer === me.id ? '你' : pname(killer)) + ' 终结了 ' + pname(victim) + ' 的 ' + was + ' 连杀', '#a6f0c0'); else if (k0 !== victim && sh.run[k0] === 5) shSay((killer === me.id ? '你' : pname(killer)) + ' 连杀 5 个，快去拦住！', '#ffd043');
    if (victim === me.id) { sh.by = { k: killer, w: w || 0 }; sfx.die(); fx.shake('.cv'); fx.flash(); }
  }

  // ── 电脑：会绕路、会捡道具、看到人要一下子才反应、准头有好有坏、打几枪停一下 ──
  function shNav() { // 走得到的格子（26 一格）
    const C = 26, M = sh.map, X = Math.ceil(M.W / C), Y = Math.ceil(M.H / C), ok = new Uint8Array(X * Y), ws = M.walls.concat(M.barrels.map(b => [b[0] - 13, b[1] - 13, 26, 26])); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) ok[j * X + i] = shBlocked(ws, (i + 0.5) * C, (j + 0.5) * C, SH.R + 1) ? 0 : 1; return { C, X, Y, ok, q: new Int32Array(X * Y), pv: new Int32Array(X * Y) };
  }
  function shCell(N, x, y) { const i = clamp(Math.floor(x / N.C), 0, N.X - 1), j = clamp(Math.floor(y / N.C), 0, N.Y - 1); if (N.ok[j * N.X + i]) return j * N.X + i; for (let r = 1; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < N.X && q < N.Y && N.ok[q * N.X + p]) return q * N.X + p; } return -1; }
  function shPath(x0, y0, x1, y1) { // 从目的地往回找，回传要经过的点
    const N = sh.nav || (sh.nav = shNav()), a = shCell(N, x0, y0), b = shCell(N, x1, y1), { X, ok, q, pv, C } = N; if (a < 0 || b < 0) return null; pv.fill(-1); let h = 0, t = 0; q[t++] = b; pv[b] = b;
    while (h < t && pv[a] < 0) { const c = q[h++], i = c % X; if (i + 1 < X && ok[c + 1] && pv[c + 1] < 0) { pv[c + 1] = c; q[t++] = c + 1; } if (i > 0 && ok[c - 1] && pv[c - 1] < 0) { pv[c - 1] = c; q[t++] = c - 1; } if (ok[c + X] && pv[c + X] < 0) { pv[c + X] = c; q[t++] = c + X; } if (c >= X && ok[c - X] && pv[c - X] < 0) { pv[c - X] = c; q[t++] = c - X; } }
    if (pv[a] < 0) return null; const out = []; for (let c = a; c !== b && out.length < 90; ) { c = pv[c]; out.push([(c % X + 0.5) * C, (Math.floor(c / X) + 0.5) * C]); } return out;
  }
  const shHash = id => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; };
  function shBot(g, b, dt, now) {
    const sk = b.sk == null ? (b.sk = 0.25 + (shHash(b.id) % 97) / 97 * 0.55) : b.sk, W = SHW[b.w || 0], T = shNow(now), M = sh.map; b.think = (b.think || 0) - dt;
    if (b.think <= 0) { b.think = 0.3 + Math.random() * 0.15;
      let t = null, td = 1e9; for (const o of shEveryone()) { if (!o.alive || !shFoe(g, b.id, o.id)) continue; const d = Math.hypot(o.x - b.x, o.y - b.y), s = d + (d < 560 && shClear(M.tall, b.x, b.y, o.x, o.y, 0) ? 0 : 320) - (b.tgt === o.id ? 110 : 0); if (s < td) { td = s; t = o; } }
      if ((t && t.id) !== b.tgt) { b.tgt = t && t.id; b.seeT = 0; } const need = b.hp < 50, fight = t && td < 230; let go = null, gd = need ? 700 : b.w ? 260 : 520;
      if (!fight || need) sh.pads.forEach((p, i) => { if (T < p.at) return; const k = shKind(i, p.k), d = Math.hypot(p.x - b.x, p.y - b.y) * (need && (k === 4 || k === 7) ? 0.5 : k === 7 ? 0.45 : k === 4 && b.hp > 80 ? 9 : b.w && k <= 3 ? 2 : 1); if (d < gd) { gd = d; go = p; } });
      b.goal = go; const e = go || t; b.path = e && !shClear(sh.solid, b.x, b.y, e.x, e.y, SH.R + 1) ? shPath(b.x, b.y, e.x, e.y) : null; b.to = e && [e.x, e.y]; }
    const t = b.tgt && shAt(b.tgt), tl = t && (sh.mine[b.tgt] ? sh.mine[b.tgt].alive : shOnM(sh.others[b.tgt])); let see = false, d = 1e9, mx = 0, my = 0;
    if (t && tl) { d = Math.hypot(t[0] - b.x, t[1] - b.y); see = b.lkN && b.lkI === b.tgt ? b.lk : (b.lkI = b.tgt, b.lk = d < 620 && shClear(M.tall, b.x, b.y, t[0], t[1], 0)); b.lkN = ((b.lkN || 0) + 1) % 3; const v = b.tv || (b.tv = { x: t[0], y: t[1], vx: 0, vy: 0 }); if (dt > 0 && v.id === b.tgt) { v.vx += ((t[0] - v.x) / dt - v.vx) * 0.12; v.vy += ((t[1] - v.y) / dt - v.vy) * 0.12; } else v.vx = v.vy = 0; v.id = b.tgt; v.x = t[0]; v.y = t[1]; }
    b.seeT = see ? (b.seeT || 0) + dt : 0;
    let p = b.to; if (b.path) { while (b.path.length > 1 && (Math.hypot(b.path[0][0] - b.x, b.path[0][1] - b.y) < 15 || (b.lkN === 1 && shClear(sh.solid, b.x, b.y, b.path[1][0], b.path[1][1], SH.R + 1)))) b.path.shift(); p = b.path[0] || p; }
    if (see && !b.goal) { // 对打：保持距离，左右闪，隔一下换边
      b.sideT = (b.sideT || 0) - dt; if (b.sideT <= 0) { b.sideT = 0.5 + Math.random() * 0.9; b.side = Math.random() < 0.5 ? -1 : 1; } const rg = W.rg * 0.55, f = d > rg + 50 ? 1 : d < rg - 60 ? -0.7 : 0, q = Math.atan2(t[1] - b.y, t[0] - b.x); mx = Math.cos(q) * f - Math.sin(q) * b.side * 0.85; my = Math.sin(q) * f + Math.cos(q) * b.side * 0.85;
      if (shBlocked(sh.solid, b.x + mx * 26, b.y + my * 26, SH.R)) { if (b.sideT < 0.35) b.side = -b.side; b.sideT = Math.max(b.sideT, 0.4); }
    } else if (p) { mx = p[0] - b.x; my = p[1] - b.y; if (Math.hypot(mx, my) < 6) mx = my = 0; }
    const n = Math.hypot(mx, my); if (n > 1) { mx /= n; my /= n; } const k = Math.min(1, dt * 9); b.mx = (b.mx || 0) + (mx - (b.mx || 0)) * k; b.my = (b.my || 0) + (my - (b.my || 0)) * k; const s = 0.82 * (b.fast > 0 ? 1.35 : 1); SH.move(b, sh.solid, b.mx * s, b.my * s, dt);
    b.errT = (b.errT || 0) - dt; if (b.errT <= 0) { b.errT = 0.25 + Math.random() * 0.3; b.err = (Math.random() - 0.5) * (0.42 - 0.3 * sk); }
    let a = Math.atan2(b.my, b.mx); if (see) { const L = d / W.v * sk; a = Math.atan2(t[1] + b.tv.vy * L - b.y, t[0] + b.tv.vx * L - b.x) + b.err; } else if (n < 0.1) a = b.ang; let da = Math.atan2(Math.sin(a - b.ang), Math.cos(a - b.ang)); b.ang += clamp(da, -8 * dt, 8 * dt);
    b.rest = (b.rest || 0) - dt; if (see && b.rest <= 0 && b.seeT > 0.55 - 0.3 * sk && d < W.rg && Math.abs(da) < 0.3) { if (!(b.burst > 0)) b.burst = 2 + Math.floor(Math.random() * 4) * (b.w === 2 ? 3 : 1); if (b.cd <= 0) { shFire(b); if (--b.burst <= 0) b.rest = 0.35 + Math.random() * 0.55; } }
  }

  function shAim(b, a) { // 手指按不准：差一点点（9 度以内）帮他靠过去六成
    let best = 0.16, r = a; for (const o of shEveryone()) { if (!o.alive || !shFoe(S.g, b.id, o.id)) continue; const d = Math.hypot(o.x - b.x, o.y - b.y); if (d > 540) continue; const q = Math.atan2(o.y - b.y, o.x - b.x) - a, e = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(e) < best && shClear(sh.map.tall, b.x, b.y, o.x, o.y, 0)) { best = Math.abs(e); r = a + e * 0.6; } } return r;
  }
  function shTick(g, dt, now) {
    const M = sh.map, T = shNow(now), D = sh.pads[0]; if (sh.bar.map(b => (T >= b.at ? 1 : 0)).join('') !== sh.live) shSolid(T);
    if (T >= D.at && sh.dropN !== D.k) { sh.dropN = D.k; shSay('黄金空投掉在中间了，快去抢！', '#ffd043', 2600); sfx.go(); shFx('ring', D.x, D.y, 0.6, '#ffd043', 80); }
    for (const b of Object.values(sh.mine)) {
      b.cd -= dt; if (b.inv > 0) b.inv -= dt; if (b.fast > 0) b.fast -= dt;
      if (!b.alive) { b.respawn -= dt; if (b.respawn <= 0) shSpawn(b); continue; }
      for (let i = 0; i < sh.pads.length; i++) { const p = sh.pads[i]; if (T >= p.at && Math.abs(p.x - b.x) < SHB.REACH && Math.abs(p.y - b.y) < SHB.REACH) shTake(b, i, T); }
      if (b.bot) { shBot(g, b, dt, now); continue; }
      let mx = 0, my = 0;
      const L = sh.stickL; if (L) { const dx = L.x - L.ox, dy = L.y - L.oy, d = Math.hypot(dx, dy); if (d > 6) { const k = Math.min(1, d / 46); mx = (dx / d) * k; my = (dy / d) * k; } }
      const K = sh.keys; mx += (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0); my += (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
      const n = Math.hypot(mx, my), f = b.fast > 0 ? 1.35 : 1; if (n > 1) { mx /= n; my /= n; }
      SH.move(b, sh.solid, mx * f, my * f, dt);
      const Rr = sh.stickR;
      if (Rr) { const dx = Rr.x - Rr.ox, dy = Rr.y - Rr.oy; if (Math.hypot(dx, dy) > 8) { b.ang = b.cd <= 0 ? shAim(b, Math.atan2(dy, dx)) : Math.atan2(dy, dx); shFire(b); } }
      else if (sh.mouse) { b.ang = Math.atan2(sh.mouse[1] - sh.sy, sh.mouse[0] - sh.sx); if (sh.mouseDown || K[' ']) shFire(b); }
      else { if (n > 0.2) b.ang = Math.atan2(my, mx); if (K[' ']) { b.ang = shAim(b, b.ang); shFire(b); } }
    }
    for (const bl of sh.bullets) {
      const D = dt + (bl.late || 0), st = Math.max(1, Math.ceil(Math.hypot(bl.vx, bl.vy) * D / 17)), q = D / st, W = SHW[bl.w || 0]; bl.late = 0; // 掉帧的时候分几小步走，不会穿过人
      for (let i = 0; i < st && bl.life > 0; i++) {
        bl.x += bl.vx * q; bl.y += bl.vy * q; bl.life -= q; let end = bl.life <= 0;
        if (SH.inWall(M.tall, bl.x, bl.y)) { end = true; if (!W.r) shFx('spark', bl.x, bl.y, 0.16, '#ffe2a0', 9); }
        if (!end) for (let j = 0; j < sh.bar.length; j++) { const o = sh.bar[j]; if (T >= o.at && Math.hypot(bl.x - o.x, bl.y - o.y) < SHB.R + 4) { end = true; shFx('spark', bl.x, bl.y, 0.16, '#ff9f43', 11); if (sh.mine[bl.o]) { const k = o.k, at = Math.round(T + SHB.BACK); bcast({ t: 'shb', i: j, k, o: bl.o, a: at }); shBoom(j, k, bl.o, at); } break; } }
        if (!end) for (const b of Object.values(sh.mine)) {
          if (!b.alive || b.inv > 0 || !shFoe(g, bl.o, b.id)) continue;
          if (Math.hypot(bl.x - b.x, bl.y - b.y) < SH.R + 4) { end = true; if (!W.r) { shFx('spark', bl.x, bl.y, 0.2, '#ffffff', 13); if (bl.o === me.id) sfx.clack(0.6); shHurt(b, W.d, bl.o, bl.w || 0, bl.x - bl.vx * 0.1, bl.y - bl.vy * 0.1); } break; }
        }
        if (!end) for (const id in sh.others) { const o = sh.others[id]; if (sh.mine[id] || !shOnM(o) || !shFoe(g, bl.o, id)) continue; if (Math.hypot(bl.x - o.x, bl.y - o.y) < SH.R + 4) { end = true; shFx('spark', bl.x, bl.y, 0.2, '#ffffff', 13); if (bl.o === me.id) sfx.clack(0.6); break; } } // 画面上消失，伤害由他自己算
        if (!end && !sh.duckHop && Math.hypot(bl.x - M.duck[0], bl.y - M.duck[1]) < 15) { end = true; sh.duckHop = 0.3; sfx.rope(); if (sh.mine[bl.o] && !sh.mine[bl.o].bot && ++sh.duckN >= SHB.DUCK && now > sh.duckTo + 12e3) { shDuck(1); bcast({ t: 'shq' }); } }
        if (end) { bl.life = 0; if (W.r) shBlast(bl.x, bl.y, bl.o, W.d, W.r, 3); }
      }
    }
    sh.bullets = sh.bullets.filter(b => b.life > 0); if (sh.duckHop) sh.duckHop = Math.max(0, sh.duckHop - dt);
    sh.iv = 1000 / netHz(g.ids.length);
    if (now - sh.sent > sh.iv) { // 位置、这段时间开的枪、谁打中我几点，合成一条消息
      sh.sent = now;
      bcast({ t: 'sp', b: Object.values(sh.mine).map(b => [b.id, Math.round(b.x), Math.round(b.y), +b.ang.toFixed(2), b.hp, b.alive ? 1 : 0, b.w || 0, b.sd > 0 ? Math.ceil(b.sd) : 0, (b.fast > 0 ? 1 : 0) + (b.inv > 0 ? 2 : 0)]), s: sh.outShots.map(s => [s[0], s[1], s[2], s[3], Math.round(now - s[4]), s[5]]), h: sh.hits.length ? sh.hits : undefined });
      sh.outShots = []; sh.hits = [];
    }
  }
  function shMsg(m) {
    if (!sh) return; const now = performance.now();
    if (m.t === 'sp') {
      for (const [id, x, y, a, hp, al, w, sd, fl] of m.b) { if (sh.mine[id]) { if (role === 'host' || !sh.mine[id].bot) continue; delete sh.mine[id]; } const o = sh.others[id], k = o ? Math.min(1, (now - o.at) / (sh.iv || 120)) : 0, far = o && Math.abs(o.x - x) + Math.abs(o.y - y) > 260; sh.others[id] = { x, y, a, hp, al, w: w || 0, sd: sd || 0, fl: fl || 0, px: o && !far ? o.px + (o.x - o.px) * k : x, py: o && !far ? o.py + (o.y - o.py) * k : y, at: now }; } // 复活在别的地方：直接出现，不要滑过去
      for (const [id, x, y, a, age, w] of m.s || []) { if (sh.mine[id]) continue; shShots(id, x, y, a, w || 0, age / 1000); const d = shNear(x, y); if (d < 520 && now - (sh.sndAt || 0) > 90) { sh.sndAt = now; sfx.gLand(0.75 * (1 - d / 560)); } }
      for (const [by, v, d] of m.h || []) if (!sh.mine[v]) shNum(by, v, +d || 0);
    }
    if (m.t === 'kill') shDie(m.v, m.k, m.n, m.w); if (m.t === 'skt') { shTally(m.l || {}); shPads(m.p); if (m.f) (sh.fin = sh.fin || {})[m.f] = 1; }
    if (m.t === 'shp') { const p = sh.pads[m.i]; if (p && m.k >= p.k) { const k = shKind(m.i, m.k); p.k = m.k + 1; p.at = +m.a || 0; shGot(m.id, m.i, k); } }
    if (m.t === 'shb') shBoom(m.i, m.k, m.o, +m.a || 0); if (m.t === 'shq') shDuck(1);
  }

  // ═════════ 画面 ═════════
  // 斜斜往下看：墙有高度（ZH），人站在墙后面会被挡到脚。地图只画一次存成一张图，每格只搬看得到的那一块。
  const SHD = { ZH: 26, MG: 110, H: 66, UP: 14 };
  const SHT = [ // 四种样子：g 地 g2 花纹 o 外面 w 两种墙 [上面, 前面, 样子] p 水
    { n: '草地', g: '#93cf6c', g2: '#86c25f', o: '#5da452', w: [['#d9a867', '#a8733f', 'crate'], ['#4fae5a', '#2f7f48', 'hedge']], p: '#58c3ea' },
    { n: '夜市', g: '#8f84bd', g2: '#8377b1', o: '#4a3d78', w: [['#ff7f6b', '#8d5a3c', 'stall'], ['#c79a63', '#8f6440', 'crate']], p: '#4a7fd0' },
    { n: '雪地', g: '#e4eef8', g2: '#d5e4f3', o: '#a9c6e2', w: [['#b9e6fa', '#7fbfe4', 'ice'], ['#d2a56c', '#9b6f42', 'snow']], p: '#6fb7e6' },
    { n: '糖果', g: '#ffd7e4', g2: '#ffc8da', o: '#ef9dbb', w: [['#e9b26c', '#b97c40', 'cookie'], ['#8a563c', '#603726', 'choc']], p: '#ff8fb0' }];
  function shWall(x, w, th, i) { // 一块墙：影子、前面、上面、花纹
    const [a, b, W, H, t] = w, Z = SHD.ZH, r = rng32(i * 977 + 5), T = SHT[th];
    if (t === 2) { bgkB(x, bgkDk(T.g, 0.28), a - 5, b - 4, W + 10, H + 9, 26, BGK_INK, 3); bgkB(x, T.p, a, b + 3, W, H - 3, 22); x.save(); x.beginPath(); x.roundRect(a, b + 3, W, H - 3, 22); x.clip(); x.fillStyle = bgkA(bgkDk(T.p, 0.4), 0.45); x.fillRect(a, b, W, 13); for (let k = 0; k < W * H / 2600; k++) { const p = a + r() * W, q = b + 18 + r() * (H - 26), z = 12 + r() * 16; bgkL(x, 'rgba(255,255,255,.55)', 3, p, q, p + z, q); } x.restore(); return; }
    const [top, front, st] = T.w[t]; bgkB(x, 'rgba(40,24,70,.24)', a + 5, b + 6, W + 7, H + 5, 9);
    bgkB(x, front, a, b + H - Z - 8, W, Z + 8, 6, BGK_INK, 3); x.save(); x.beginPath(); x.roundRect(a, b + H - Z - 8, W, Z + 8, 6); x.clip(); x.fillStyle = bgkA('#2a1b3d', 0.22); x.fillRect(a, b + H - Z, W, 7);
    if (st === 'crate' || st === 'snow') for (let p = a + 22; p < a + W - 6; p += 24) bgkL(x, bgkA(BGK_INK, 0.4), 2, p, b + H - Z, p, b + H); if (st === 'stall') for (let p = a + 14; p < a + W - 8; p += 20) bgkE(x, ['#ffd043', '#7ddc7a', '#ff8f6b', '#6fd3ff'][Math.floor(r() * 4)], p, b + H - 11, 7, 7, BGK_INK, 1.6); if (st === 'choc') for (let p = a + 28; p < a + W - 6; p += 30) bgkL(x, bgkA('#2a1b3d', 0.4), 2, p, b + H - Z, p, b + H); if (st === 'ice') bgkL(x, 'rgba(255,255,255,.5)', 4, a + 10, b + H - Z + 6, a + 22, b + H - 4); x.restore();
    const y = b - Z, R = st === 'hedge' ? 14 : st === 'choc' || st === 'ice' ? 8 : 5; bgkB(x, top, a, y, W, H, R, BGK_INK, 3.4); x.save(); x.beginPath(); x.roundRect(a + 1.5, y + 1.5, W - 3, H - 3, R); x.clip(); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(a, y, W, 5);
    if (st === 'crate' || st === 'snow') { for (let q = y + 24; q < y + H; q += 24) bgkL(x, bgkA(BGK_INK, 0.24), 2, a, q, a + W, q); for (let k = 0; k < W * H / 1700; k++) { const p = a + r() * W, q = y + r() * H; bgkL(x, bgkA(BGK_INK, 0.14), 2, p, q, p + 14, q); } for (const [p, q] of [[7, 7], [W - 7, 7], [7, H - 7], [W - 7, H - 7]]) bgkE(x, bgkDk(top, 0.4), a + p, y + q, 3); if (st === 'snow') { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(a, y); for (let p = 0; p <= W + 20; p += 20) x.arc(a + p, y + H * 0.34 + (r() - 0.5) * 9, 12, 0, 3.15); x.lineTo(a + W, y); x.fill(); } }
    if (st === 'hedge') for (let k = 0; k < W * H / 210; k++) { const p = a + r() * W, q = y + r() * H; x.fillStyle = r() < 0.5 ? bgkA('#8fe07f', 0.5) : bgkA('#2c7a45', 0.35); x.beginPath(); x.arc(p, q, 4 + r() * 5, 0, 7); x.fill(); if (r() < 0.05) { bgkE(x, '#fff', p, q, 4); bgkE(x, '#ffd043', p, q, 1.8); } }
    if (st === 'stall') { const c = ['#ff7f6b', '#5cc6c0', '#ffc24d', '#b38bff'][Math.floor(r() * 4)]; for (let p = 0, k = 0; p < W; p += 22, k++) { x.fillStyle = k % 2 ? '#fff6e6' : c; x.fillRect(a + p, y, 22.5, H); } x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(a, y, W, H * 0.28); x.fillStyle = 'rgba(60,30,90,.16)'; x.fillRect(a, y + H * 0.66, W, H); }
    if (st === 'ice') { for (let k = 0; k < 2 + W * H / 5200; k++) { const p = a + r() * W, q = y + r() * H; bgkL(x, 'rgba(255,255,255,.75)', 4, p, q, p + 17, q - 17); bgkL(x, 'rgba(255,255,255,.45)', 2.5, p + 9, q + 3, p + 22, q - 10); } }
    if (st === 'cookie') for (let k = 0; k < W * H / 900; k++) { const p = a + 8 + r() * (W - 16), q = y + 8 + r() * (H - 16); bgkE(x, '#6b3f29', p, q, 4.5 + r() * 2.5); bgkE(x, 'rgba(255,255,255,.35)', p - 1.5, q - 2, 1.6); }
    if (st === 'choc') for (let q = 0; q < H; q += 32) for (let p = 0; p < W; p += 32) { bgkB(x, bgkLt(top, 0.13), a + p + 4, y + q + 4, 24, 24, 5); bgkL(x, 'rgba(255,255,255,.22)', 2.4, a + p + 8, y + q + 8, a + p + 22, y + q + 8); }
    x.restore();
  }
  function shGround(x, M) { // 整张地图（连外面一圈）
    const T = SHT[M.th], G = SHD.MG, r = rng32(M.W + M.th * 31 + M.spawns[0][0]); x.fillStyle = T.o; x.fillRect(0, 0, M.W + G * 2, M.H + G * 2); x.translate(G, G);
    for (let k = 0; k < 90; k++) { const s = k % 4, p0 = s < 2 ? r() * (M.W + 160) - 80 : s === 2 ? -30 - r() * 70 : M.W + 30 + r() * 70, q0 = s === 0 ? -40 - r() * 60 : s === 1 ? M.H + 30 + r() * 70 : r() * M.H, z = 15 + r() * 15, p = clamp(p0, z + 4 - G, M.W + G - z - 6), q = clamp(q0, z + 4 - G, M.H + G - z - 8); /* 整个留在图里面，不会被切平 */ bgkE(x, 'rgba(40,24,70,.2)', p + 4, q + 6, z, z * 0.8); bgkE(x, M.th === 1 ? '#6a59a3' : bgkDk(T.o, 0.12 + r() * 0.12), p, q, z, z * 0.92, BGK_INK, 2.4); bgkE(x, bgkA('#ffffff', 0.18), p - z * 0.3, q - z * 0.35, z * 0.4); }
    x.fillStyle = T.g; x.fillRect(0, 0, M.W, M.H);
    if (M.th === 1) { x.strokeStyle = bgkA('#2a1b3d', 0.13); x.lineWidth = 2.5; x.beginPath(); for (let q = 0, j = 0; q <= M.H; q += 40, j++) { x.moveTo(0, q); x.lineTo(M.W, q); for (let p = j % 2 ? 40 : 0; p < M.W; p += 80) { x.moveTo(p, q); x.lineTo(p, q + 40); } } x.stroke(); }
    else for (let q = 0, j = 0; q < M.H; q += 65, j++) for (let p = 0, i = 0; p < M.W; p += 65, i++) if ((i + j) % 2) { x.fillStyle = bgkA(T.g2, 0.75); x.fillRect(p, q, 65, 65); }
    for (let k = 0; k < M.W * M.H / 9000; k++) { const p = 30 + r() * (M.W - 60), q = 30 + r() * (M.H - 60), z = r(); // 地上的小东西
      if (M.th === 0) { if (z < 0.3) for (let i = 0; i < 5; i++) bgkE(x, ['#fff', '#ffd1e6', '#fff3b0'][k % 3], p + Math.cos(i * 1.26) * 4, q + Math.sin(i * 1.26) * 4, 2.6); if (z < 0.3) bgkE(x, '#ffc23c', p, q, 2.4); else for (let i = -1; i < 2; i++) bgkL(x, '#5fa648', 2.4, p + i * 4, q, p + i * 7, q - 9 + Math.abs(i) * 3); }
      else if (M.th === 1) { if (z < 0.5) bgkE(x, bgkA('#ffd98a', 0.1), p, q, 26 + z * 30, 16 + z * 18); else bgkL(x, bgkA('#fff', 0.14), 2, p, q, p + 10, q + 2); }
      else if (M.th === 2) { bgkE(x, bgkA('#9dbbd8', 0.35), p, q, 9 + z * 10, 4 + z * 4); bgkE(x, '#fff', p, q - 2, 9 + z * 10, 4 + z * 4); }
      else { const c = ['#ff8fb0', '#7fd8e8', '#ffd043', '#b38bff'][k % 4], a = z * 6.3; bgkL(x, c, 4, p, q, p + Math.cos(a) * 9, q + Math.sin(a) * 9); } }
    M.pads.forEach((p, i) => { bgkE(x, 'rgba(40,24,70,.2)', p[0], p[1] + 5, i ? 30 : 48, i ? 19 : 31); bgkE(x, i ? '#fff3d6' : '#ffd043', p[0], p[1], i ? 28 : 46, i ? 18 : 30, BGK_INK, 3); bgkE(x, null, p[0], p[1], i ? 20 : 34, i ? 12.5 : 21, i ? '#ffc24d' : '#fff6cf', 3); if (!i) bgkStar(x, p[0], p[1], 13, '#ff8f3c'); });
    [[2, 0], [3, 0], [0, 0]].forEach(([i]) => shWall(x, M.walls[i], M.th, i)); M.walls.slice(4).sort((a, b) => a[1] + a[3] - b[1] - b[3]).forEach((w, i) => shWall(x, w, M.th, i + 9)); shWall(x, M.walls[1], M.th, 1);
    if (M.th === 1) for (let p = 60; p < M.W; p += 90) { bgkE(x, bgkA('#ffd98a', 0.35), p, -10, 15); bgkE(x, ['#ffd043', '#ff8f6b', '#7fe0c0'][(p / 90 | 0) % 3], p, -12, 8, 10, BGK_INK, 2); }
  }
  // 玩具枪：枪柄在 (0,0)，枪口往 +x
  function shGun(x, w) {
    const I = BGK_INK; if (w === 1) { bgkB(x, '#b9763d', -9, -3, 13, 9, 3, I, 2.4); bgkB(x, '#ff9f43', 2, -6, 26, 6, 3, I, 2.4); bgkB(x, '#ffc06b', 2, 0, 26, 6, 3, I, 2.4); }
    else if (w === 2) { bgkB(x, '#3f86c9', -8, -5, 20, 11, 4, I, 2.4); bgkB(x, '#5ec8f2', 10, -4, 20, 8, 3, I, 2.4); bgkE(x, '#ffd043', 3, 0, 5, 5, I, 2); bgkB(x, '#fff', 27, -5, 4, 10, 2, I, 2); }
    else if (w === 3) { bgkB(x, '#8a62e0', -12, -8, 34, 16, 7, I, 2.6); bgkB(x, '#ffd043', 19, -10, 9, 20, 4, I, 2.6); bgkE(x, I, 26, 0, 3, 6); bgkB(x, 'rgba(255,255,255,.4)', -6, -5, 20, 4, 2); }
    else { bgkB(x, '#ff6b5e', -4, -4, 13, 9, 3, I, 2.4); bgkB(x, '#ffe9c9', 7, -3.5, 13, 7, 3, I, 2.4); }
  }
  function shIcon(x, k, s) { // 道具：一颗泡泡里面有图
    const c = SHKC[k]; bgkE(x, bgkDk(c, 0.3), 0, 2, s, s, BGK_INK, 3); bgkE(x, c, 0, 0, s, s); bgkE(x, 'rgba(255,255,255,.34)', 0, -s * 0.12, s * 0.8, s * 0.72); bgkE(x, null, 0, 1, s, s, BGK_INK, 3); x.save();
    if (k <= 3) { x.rotate(-0.4); x.scale(s / 21, s / 21); x.translate(-9, 0); shGun(x, k); }
    if (k === 4) bgkP(x, '#ff4d6a', BGK_INK, 3, q => { q.moveTo(0, s * 0.55); q.bezierCurveTo(-s * 0.95, -s * 0.1, -s * 0.5, -s * 0.75, 0, -s * 0.25); q.bezierCurveTo(s * 0.5, -s * 0.75, s * 0.95, -s * 0.1, 0, s * 0.55); });
    if (k === 5) bgkP(x, '#3f86c9', BGK_INK, 3, q => { q.moveTo(0, -s * 0.6); q.lineTo(s * 0.5, -s * 0.4); q.quadraticCurveTo(s * 0.5, s * 0.35, 0, s * 0.62); q.quadraticCurveTo(-s * 0.5, s * 0.35, -s * 0.5, -s * 0.4); q.closePath(); });
    if (k === 6) bgkP(x, '#ff8f3c', BGK_INK, 3, q => { for (const [a, b] of [[0.15, -0.68], [-0.45, 0.1], [-0.05, 0.1], [-0.15, 0.68], [0.45, -0.12], [0.05, -0.12]]) q.lineTo(a * s, b * s); q.closePath(); });
    if (k === 7) { bgkBox(x, '#ffb52e', -s * 0.52, -s * 0.42, s * 1.04, s * 0.9, 4, 3); bgkStar(x, 0, 0, s * 0.34, '#fff6cf'); } x.restore();
  }
  const shDuckPic = (x, s) => { bgkE(x, '#ffd43b', 0, 0, 11 * s, 8 * s, BGK_INK, 2.4); bgkE(x, '#ffd43b', 7 * s, -9 * s, 6.5 * s, 6.5 * s, BGK_INK, 2.4); bgkB(x, '#ff8f3c', 12 * s, -10 * s, 7 * s, 4.5 * s, 2, BGK_INK, 1.8); bgkE(x, BGK_INK, 8.5 * s, -11 * s, 1.4 * s); bgkE(x, '#ffb52e', -2 * s, -1 * s, 5 * s, 3.6 * s); };
  // 会转的小图：存好一张，转着搬（key 一样就不重画）
  function shSpin(ctx, key, x, y, rot, l, t, r, b, draw, fy) { const m = ctx.getTransform(), c = pplGet(key, m.a, l, t, r, b, draw), C = Math.cos(rot), Q = Math.sin(rot), f = fy ? -1 : 1; ctx.setTransform(C, Q, -Q * f, C * f, m.a * x + m.e, m.a * y + m.f); ctx.drawImage(c.c, -c.x, -c.y); ctx.setTransform(m); }
  function snBigTx(ctx, b, now, W, H) { // 打倒人的大字：在上面三分之一，不会挡住自己
    if (!b || now - b.at > 1000) return; const q = (now - b.at) / 1000, z = Math.min(38, (W - 60) / (b.t.length + 0.5)), k = q < 0.12 ? 1.5 - q / 0.12 * 0.5 : 1, m = ctx.getTransform(), y = H > W ? H * 0.27 : H * 0.3; ctx.globalAlpha = q > 0.75 ? (1 - q) * 4 : 1; if (k > 1) { ctx.translate(W / 2, y); ctx.scale(pplQ(k), pplQ(k)); ctx.translate(-W / 2, -y); } const c = pplGet('snbg' + b.t + b.c + z.toFixed(1), m.a, 160, 40, 160, 40, g => bgkBig(g, b.t, 0, 0, z, b.c)); ctx.drawImage(c.c, W / 2 - c.x / m.a, y - c.y / m.a, c.c.width / m.a, c.c.height / m.a); ctx.setTransform(m); ctx.globalAlpha = 1;
  }
  const shTxt = (ctx, t, x, y, size, c, al = 'center') => { const w = size * t.length + 4, e = 5, h = size * 0.72 + 3; pplBake(ctx, 'shtx' + t + size + c + al, x, y, al === 'left' ? e : al === 'right' ? w : w / 2 + e, h, al === 'right' ? e : al === 'left' ? w : w / 2 + e, h, g => bgkTx(g, t, 0, 0, size, c, { al })); }; // 图刚好包住字：留白也要力气搬

  function shDraw(g, now, left, dt = 0.016) {
    const c = sh.canvas, Wd = c.clientWidth, Hd = c.clientHeight; if (!Wd || !Hd) return; const ctx = sh.ctx || (sh.ctx = c.getContext('2d', { alpha: false }));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(Wd * dpr) || c.height !== Math.round(Hd * dpr)) { c.width = Math.round(Wd * dpr); c.height = Math.round(Hd * dpr); sh.lay = null; }
    const meB = sh.mine[me.id], M = sh.map, T = SHT[M.th], G = SHD.MG, k0 = Math.sqrt(Wd * Hd) / 860, k = k0 * dpr, vw = Wd / k0, vh = Hd / k0, t = now / 1000, Tm = shNow(now); // 直的横的看到一样大的地方
    if (!sh.lay || sh.lay.c.width < 2) { sh.lay = bgkLayer('shmap' + sh.key + M.W + '|' + k.toFixed(4), M.W + G * 2, M.H + G * 2, k, x => shGround(x, M), 1); pplWarm(g.ids, SHD.H * k, [{ anim: 'run', view: 'top', yaws: [0, 1, 2, 3, 4].map(i => i * Math.PI / 4), dirs: 8, even: true, step: 1.1 }, { anim: 'idle', one: 1, view: 'top', yaws: [0, 1, 2, 3, 4].map(i => i * Math.PI / 4), dirs: 8, even: true, step: 1.1 }]); }
    // 镜头：跟着我，瞄准的时候往那边看远一点；不要看太多地图外面，也不要让我跑到手指下面
    const fx0 = meB ? meB.x : M.W / 2, fy0 = meB ? meB.y : M.H / 2, ah = meB && meB.alive && (sh.stickR || sh.mouseDown) ? 46 : 0, fit = (v, L, z) => { const lo = z / 2 - G * 0.8, hi = L + G * 0.8 - z / 2; return lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi); };
    let cx = fit(fx0 + (ah && Math.cos(meB.ang) * ah), M.W, vw), cy = fit(fy0 + (ah && Math.sin(meB.ang) * ah), M.H, vh); cx = clamp(cx, fx0 - vw * 0.34, fx0 + vw * 0.34); cy = clamp(cy, fy0 - vh * (Hd > Wd ? 0.1 : 0.22), fy0 + vh * 0.26);
    if (!sh.cam || Math.hypot(cx - sh.cam[0], cy - sh.cam[1]) > 700) sh.cam = [cx, cy]; else { const q = 1 - Math.exp(-dt * 9); sh.cam[0] += (cx - sh.cam[0]) * q; sh.cam[1] += (cy - sh.cam[1]) * q; }
    sh.shk = Math.max(0, sh.shk - dt * 2.6); sh.zoom = Math.max(0, sh.zoom - dt * 4); const sk = sh.shk * sh.shk * 16, ox = Math.round((sh.cam[0] + Math.sin(now * 0.11) * sk - vw / 2 + G) * k), oy = Math.round((sh.cam[1] + Math.cos(now * 0.13) * sk - vh / 2 + G) * k), L = sh.lay.c, LW = L.width - 1, LH = L.height - 1, cw = c.width, ch = c.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (ox < 0 || oy < 0 || ox + cw > LW || oy + ch > LH) { ctx.fillStyle = T.o; ctx.fillRect(0, 0, cw, ch); }
    { const a = Math.max(0, ox), b = Math.max(0, oy), w = Math.min(LW, ox + cw) - a, h = Math.min(LH, oy + ch) - b; if (w > 0 && h > 0) ctx.drawImage(L, a, b, w, h, a - ox, b - oy, w, h); }
    const tx = G * k - ox, ty = G * k - oy, X0 = (ox / k) - G - 60, X1 = X0 + vw + 120, Y0 = (oy / k) - G - 60, Y1 = Y0 + vh + 150, seen = (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1; ctx.setTransform(k, 0, 0, k, tx, ty); sh.sx = (fx0 * k + tx) / dpr; sh.sy = ((fy0 - SHD.UP) * k + ty) / dpr;
    const duck = now < sh.duckTo;
    sh.pads.forEach((p, i) => { if (Tm < p.at || !seen(p.x, p.y)) return; const kd = shKind(i, p.k), s = i ? 19 : 27, up = 17 + Math.sin(t * 3 + i) * 3; if (!i) bgkGlow(ctx, p.x, p.y - 16, 58, '#ffd043', 0.55); pplBake(ctx, 'shic' + kd + s, p.x, p.y - up, s + 4, s + 4, s + 4, s + 7, x => shIcon(x, kd, s)); });
    { const [x, y] = M.duck, h = sh.duckHop ? Math.sin(sh.duckHop / 0.3 * Math.PI) * 13 : 0; if (seen(x, y)) pplBake(ctx, 'shdk', x, y - h, 15, 20, 22, 12, q => shDuckPic(q, 1)); }
    for (const f of sh.fx) { f.t += dt; if (f.k === 'ring' && f.t < f.d) { const q = f.t / f.d; ctx.globalAlpha = 1 - q; ctx.strokeStyle = f.c; ctx.lineWidth = 6 * (1 - q) + 1; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * (0.3 + q), f.r * (0.3 + q) * 0.64, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; } }
    // 人和油桶：照前后排，后面的先画
    const list = []; sh.bar.forEach((b, i) => { if (Tm >= b.at && seen(b.x, b.y)) list.push({ y: b.y, b }); });
    for (const id in sh.others) { const o = sh.others[id]; if (sh.mine[id] || !shOnM(o)) continue; const q = Math.min(1, (now - o.at) / (sh.iv || 120)), x = o.px + (o.x - o.px) * q, y = o.py + (o.y - o.py) * q; list.push({ id, x, y, a: o.a, hp: o.hp, w: o.w, sd: o.sd, inv: o.fl & 2, fast: o.fl & 1, mv: Math.abs(o.x - o.px) + Math.abs(o.y - o.py) > 3 && q < 1 }); }
    for (const id in sh.mine) { const b = sh.mine[id]; if (!b.alive) continue; const v = b.vis || (b.vis = { x: b.x, y: b.y, m: 0 }); v.m = Math.abs(b.x - v.x) + Math.abs(b.y - v.y) > 0.3 ? 0.12 : v.m - dt; v.x = b.x; v.y = b.y; list.push({ id, x: b.x, y: b.y, a: b.ang, hp: b.hp, w: b.w, sd: b.sd, inv: b.inv > 0, fast: b.fast > 0, mv: v.m > 0 }); }
    list.sort((a, b) => a.y - b.y); const top = sh.top = shTop(g);
    for (const o of list) { if (o.b) { pplBake(ctx, 'shbar', o.b.x, o.b.y, 18, 34, 22, 20, x => { bgkE(x, 'rgba(40,24,70,.28)', 3, 13, 17, 7); bgkB(x, '#e8503f', -14, -24, 28, 38, 7, BGK_INK, 3); bgkB(x, '#ffd043', -14, -11, 28, 11, 0, BGK_INK, 2); bgkE(x, '#ff8a70', 0, -24, 14, 6, BGK_INK, 3); bgkTx(x, '!', 0, -5, 13, BGK_INK, { s: 0, w: 900 }); }); continue; } if (seen(o.x, o.y)) shMan(ctx, g, o, now, t, top, k, tx, ty); }
    for (const f of sh.fly) { f.t += dt; const q = f.t / 0.6; if (q >= 1) continue; const z = Math.sin(q * Math.PI) * 58; pplDraw(ctx, f.id, f.x + f.vx * f.t, f.y + f.vy * f.t + 16 - z, SHD.H, { anim: 'idle', t: 0, view: 'top', yaw: 0, dirs: 8, even: true, step: 1.1, rot: f.s * f.t * 13, shadow: false, alpha: q > 0.7 ? (1 - q) / 0.3 : 1 }); if (q > 0.86 && !f.p) { f.p = 1; shFx('puff', f.x + f.vx * f.t, f.y + f.vy * f.t, 0.4, '#ffffff', 26); } }
    if (sh.fly.length) sh.fly = sh.fly.filter(f => f.t < 0.6);
    const col = duck ? null : {}, wc = [], wq = {}; ctx.lineCap = 'round'; // 子弹：自己颜色的尾巴 + 白心
    for (const b of sh.bullets) { if (!seen(b.x, b.y)) continue; const y = b.y - SHD.UP; if (duck) { shSpin(ctx, 'shdkb', b.x, y, Math.atan2(b.vy, b.vx), 11, 13, 14, 8, q => shDuckPic(q, 0.62), b.vx < 0); continue; } if (b.w === 3) { pplBake(ctx, 'shball', b.x, y, 13, 13, 13, 13, q => { bgkE(q, '#8a62e0', 0, 0, 10, 10, BGK_INK, 3); bgkE(q, 'rgba(255,255,255,.6)', -3, -4, 3.4); }); if ((b.sm = (b.sm || 0) + dt) > 0.05) { b.sm = 0; shFx('puff', b.x - b.vx * 0.02, b.y - b.vy * 0.02, 0.35, '#fff', 13); } continue; }
      const L2 = b.w === 1 ? 0.016 : 0.026, q = col[b.o] || (col[b.o] = shCol(g, b.o)); (wq[b.w === 2 ? q + '|' : q] || (wq[b.w === 2 ? q + '|' : q] = [])).push(b.x - b.vx * L2, y - b.vy * L2, b.x, y); wc.push(b.x - b.vx * 0.01, y - b.vy * 0.01, b.x, y); }
    for (const q in wq) { const v = wq[q], thin = q.endsWith('|'); ctx.strokeStyle = thin ? q.slice(0, -1) : q; ctx.lineWidth = thin ? 5 : 7; ctx.beginPath(); for (let i = 0; i < v.length; i += 4) { ctx.moveTo(v[i], v[i + 1]); ctx.lineTo(v[i + 2], v[i + 3]); } ctx.stroke(); } // 同一个人的子弹一次画完
    if (wc.length) { ctx.strokeStyle = '#fffbe8'; ctx.lineWidth = 2.8; ctx.beginPath(); for (let i = 0; i < wc.length; i += 4) { ctx.moveTo(wc[i], wc[i + 1]); ctx.lineTo(wc[i + 2], wc[i + 3]); } ctx.stroke(); } // 白心一次画完
    for (const f of sh.fx) { const q = f.t / f.d; if (q >= 1 || f.k === 'ring' || !seen(f.x, f.y)) continue; if (f.k === 'spark') { ctx.globalAlpha = 1 - q; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y - SHD.UP, f.r * (0.5 + q * 0.7), 0, 7); ctx.fill(); ctx.globalAlpha = 1; } else if (f.k === 'bit') { ctx.globalAlpha = 1 - q * q; ctx.fillStyle = f.c; const z = Math.sin(q * Math.PI) * 26; ctx.fillRect(f.x + f.vx * f.t - f.r, f.y + f.vy * f.t - z - f.r, f.r * 2, f.r * 2); ctx.globalAlpha = 1; } else if (f.k === 'puff') bgkPuff(ctx, f.x, f.y, f.r, q, f.c); else bgkHit(ctx, f.x, f.y - 6, f.r, q, f.c, f.s); }
    sh.fx = sh.fx.filter(f => f.t < f.d);
    for (const n of sh.num) { n.t += dt; const q = n.t / 0.8, z = n.n >= 60 ? 26 : n.n >= 40 ? 22 : 18; if (q < 1) { ctx.globalAlpha = q > 0.6 ? (1 - q) / 0.4 : 1; shTxt(ctx, String(n.n), n.x + 14, n.y - 62 - 26 * Math.sqrt(q), z, n.n >= 60 ? '#ff8f3c' : '#fff3b0'); ctx.globalAlpha = 1; } } if (sh.num.length) sh.num = sh.num.filter(n => n.t < 0.8);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); shHud(ctx, g, now, left, Wd, Hd, k0, tx / dpr, ty / dpr, list, meB, T, dt);
  }
  const shTop = g => { let b = null, n = 2, tie = 0; for (const id of g.ids) { const q = sh.kills[id] || 0; if (q > n) { n = q; b = id; tie = 0; } else if (q === n) tie = 1; } return tie ? null : b; }; // 杀最多的（3 个以上、没有平手）戴皇冠
  // 跟 pplBake 一样，只是坐标已经知道（k 倍、移 ex ey），而且画布要先换成「一格对一格」：每格几十次，省下问坐标和换坐标的时间
  const shPut = (ctx, k, ex, ey, key, x, y, l, t, r, b, draw) => { const c = pplGet(key, k, l, t, r, b, draw); ctx.drawImage(c.c, Math.round(k * x + ex) - c.x, Math.round(k * y + ey) - c.y); };
  function shMan(ctx, g, o, now, t, top, k, ex, ey) {
    const { id, x, y, a } = o, mine = id === me.id, col = shCol(g, id), hot = (now - (sh.hot[id] || -1e9)) / 1000, hurt = (now - ((sh.flash || {})[id] || -1e9)) / 1000, kick = hot < 0.1 ? (1 - hot / 0.1) * 6 : 0, C = Math.cos(a), Q = Math.sin(a), jx = hurt < 0.12 ? Math.sin(now * 0.09) * 3 : 0, H = pplGrid(SHD.H * k) / k, px = v => Math.round(v * k) / k, /* 人物刚好是存好的那张的大小、对准像素：直接搬，不用缩放 */ up = Q < -0.35, gx = x + jx + C * (15 - kick), gy = y - 11 + Q * (11 - kick * 0.7);
    if (o.fast) { ctx.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { const q = (t * 3 + i / 3) % 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + Math.sin(i * 9) * 10, y + 14 - q * 5, 6 * (1 - q), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    const gun = () => { shSpin(ctx, 'shgun' + (o.w || 0), gx, gy, a, 16, 14, 34, 14, q => shGun(q, o.w || 0), C < 0); if (hot < 0.06) { const m = o.w === 3 ? 30 : 24; pplBake(ctx, 'shmz' + (o.w === 1 ? 1 : 0), gx + C * m, gy + Q * m, 15, 15, 15, 15, q => { const z = o.w === 1 ? 13 : 9; bgkP(q, '#ffb52e', null, 0, p => bgkStarP(p, 0, 0, z, z * 0.5, 6)); bgkP(q, '#fffbe0', null, 0, p => bgkStarP(p, 0, 0, z * 0.6, z * 0.3, 6)); }); } };
    if (up) gun(); const al = o.inv && Math.floor(now / 100) % 2 ? 0.45 : 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); shPut(ctx, k, ex, ey, 'shft' + col + (mine ? 1 : 0), x, y + 16, 28, 21, 28, 21, q => { bgkE(q, 'rgba(28,18,56,.28)', 0, 0, H * 0.24, H * 0.17); bgkE(q, null, 0, 0, H * 0.28, H * 0.2, mine ? '#ffffff' : col, 2.6); if (mine) bgkE(q, null, 0, 0, H * 0.35, H * 0.25, col, 2.5); }); // 影子和圈：先画好，一次搬
    ctx.setTransform(k, 0, 0, k, ex, ey); if (!pplDraw(ctx, id, px(x + jx - C * kick * 0.4), px(y + 16), H, { anim: o.mv ? 'run' : 'idle', t: o.mv ? t * (o.fast ? 1.4 : 1.1) + (shHash(id) % 9) * 0.1 : 0, view: 'top', yaw: Math.PI / 2 - a, dirs: 8, even: true, step: 1.1, shadow: false, alpha: al })) bgkE(ctx, col, x, y - 6, SH.R, SH.R, BGK_INK, 3);
    if (!up) gun(); if (o.sd > 0) { ctx.strokeStyle = 'rgba(111,211,255,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 14, 30, 36, 0, 0, 7); ctx.stroke(); }
    for (const w of sh.map.tall) if (w[1] >= y + 14 && y + 16 <= w[1] + 2 && y + 16 > w[1] - SHD.ZH - 2 && x + 26 > w[0] && x - 26 < w[0] + w[2]) { const L = sh.lay.c, a0 = Math.max(w[0], x - 30), a1 = Math.min(w[0] + w[2], x + 30), G = SHD.MG, sx = Math.round((a0 + G) * k), sy = Math.round((w[1] - SHD.ZH + G) * k), sw = Math.round((a1 - a0) * k), sh2 = Math.round((SHD.ZH + Math.min(20, w[3])) * k); if (sw > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.5; ctx.drawImage(L, sx, sy, sw, sh2, sx + Math.round(ex - G * k), sy + Math.round(ey - G * k), sw, sh2); ctx.globalAlpha = 1; ctx.setTransform(k, 0, 0, k, ex, ey); } } // 站在墙后面：墙的上半块半透明盖回去，看得出在后面，又找得到人
    const hy = y - H * 0.98, hv = Math.ceil(clamp(o.hp, 0, 100) / 5), sv = Math.ceil((o.sd || 0) / 10); ctx.setTransform(1, 0, 0, 1, 0, 0); shPut(ctx, k, ex, ey, 'shhp' + hv + '|' + sv, x, hy, 23, 4, 23, 4, q => { q.fillStyle = BGK_INK; q.fillRect(-23, -4, 46, 8); q.fillStyle = hv > 10 ? '#5fd67f' : hv > 5 ? '#ffc53d' : '#ff5c4d'; q.fillRect(-21, -2, 2.1 * hv, 4); if (sv) { q.fillStyle = '#6fd3ff'; q.fillRect(-21, -2, 4.2 * sv, 2); } }); ctx.setTransform(k, 0, 0, k, ex, ey);
    pplTag(ctx, mine ? '你' : pname(id).slice(0, 5), x, hy - 14, 13, col, mine);
    if (id === top) pplBake(ctx, 'shcrown', x, hy - 32, 15, 13, 15, 10, q => bgkP(q, '#ffd043', BGK_INK, 2.6, p => { p.moveTo(-11, 7); p.lineTo(-13, -6); p.lineTo(-5, 0); p.lineTo(0, -10); p.lineTo(5, 0); p.lineTo(13, -6); p.lineTo(11, 7); p.closePath(); }));
  }
  // 摇杆的圈：存成图，只搬四边（中间是空的，不用搬）
  function shRing(ctx, r, x, y) { const m = ctx.getTransform(), z = m.a, c = pplGet('shst' + r, z, 52, 52, 52, 52, q => { bgkE(q, null, 0, 0, 47, 47, 'rgba(42,27,61,.42)', 8); bgkE(q, null, 0, 0, 47, 47, r ? '#ff9682' : '#ffffff', 3); }), W = c.c.width, H = c.c.height, X = Math.round(z * x + m.e) - c.x, Y = Math.round(z * y + m.f) - c.y, a = Math.floor(W / 2 - 29 * z), b = W - a * 2, d = H - a * 2; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c.c, 0, 0, W, a, X, Y, W, a); ctx.drawImage(c.c, 0, H - a, W, a, X, Y + H - a, W, a); ctx.drawImage(c.c, 0, a, a, d, X, Y + a, a, d); ctx.drawImage(c.c, a + b, a, a, d, X + a + b, Y + a, a, d); ctx.setTransform(m); }
  function shHud(ctx, g, now, left, Wd, Hd, k0, tx, ty, list, meB, T, dt) {
    const n0 = nzAt(0), n1 = nzAt(1), started = now >= sh.local, secs = Math.max(0, Math.ceil(left / 1000)), pill = (key, x, y, w, h, f) => pplBake(ctx, key, x, y, 2, 2, w + 2, h + 2, f);
    // 画面外的人、空投：边上一个箭头
    const D = sh.pads[0], arrow = (x, y, c, name) => { const sx = x * k0 + tx, sy = (y - 20) * k0 + ty; if (sx > 14 && sx < Wd - 14 && sy > 58 && sy < Hd - 14) return; const ax = clamp(sx, 22 + n0, Wd - 22 - n1), ay = clamp(sy, 74, Hd - 22), an = Math.atan2(sy - ay, sx - ax); shSpin(ctx, 'shar' + c, ax, ay, an, 12, 12, 16, 12, q => bgkP(q, c, BGK_INK, 2.6, p => { p.moveTo(13, 0); p.lineTo(-8, -9); p.lineTo(-3, 0); p.lineTo(-8, 9); p.closePath(); })); shTxt(ctx, name, clamp(ax - Math.cos(an) * 24, 26 + n0, Wd - 26 - n1), clamp(ay - Math.sin(an) * 18, 78, Hd - 16), 11, '#ffffff'); };
    for (const o of list) if (o.id && o.id !== me.id) arrow(o.x, o.y, shCol(g, o.id), pname(o.id).slice(0, 4)); if (shNow(now) >= D.at) arrow(D.x, D.y, '#ffd043', '空投');
    for (const [s, r] of [[sh.stickL, 0], [sh.stickR, 1]]) { // 摇杆：没按的时候淡淡一个圈，告诉他手放哪里
      const x = s ? s.ox : r ? Wd - 78 - n1 : 78 + n0, y = s ? s.oy : Hd - 104; if (!s && (sh.mouse || now - sh.local > 9000)) continue; ctx.globalAlpha = s ? 1 : 0.55; shRing(ctx, r, x, y); const dx = s ? s.x - s.ox : 0, dy = s ? s.y - s.oy : 0, d = Math.hypot(dx, dy), q = d > 46 ? 46 / d : 1; pill('shkn' + r, x + dx * q - 23, y + dy * q - 23, 46, 46, p => { bgkE(p, r ? '#ff6b5e' : '#ffffff', 23, 23, 21, 21, BGK_INK, 3); bgkE(p, 'rgba(255,255,255,.45)', 18, 15, 8, 5); if (r) { bgkE(p, null, 23, 24, 8, 8, '#fff', 2.4); bgkE(p, '#fff', 23, 24, 2); } }); ctx.globalAlpha = 1; }
    const kk = sh.kills[me.id] || 0, dd = sh.deaths[me.id] || 0, hot = secs <= 10 && started; pill('shtm' + secs + '|' + kk + '|' + dd, 8 + n0, 7, 168, 28, q => { bgkB(q, hot ? 'rgba(200,50,50,.86)' : 'rgba(13,23,56,.74)', 0, 0, 168, 28, 14); bgkTx(q, `⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 12, 15, 14, '#fff', { al: 'left', s: 0 }); bgkTx(q, `${kk} 杀　${dd} 死`, 156, 15, 13, '#ffe08a', { al: 'right', s: 0 }); });
    if (g.teams) { const sc = [0, 1].map(i => g.ids.reduce((s, id) => s + (shTeam(g, id) === i ? sh.kills[id] || 0 : 0), 0)); pill('shte' + sc, Wd - 132 - n1, 7, 124, 30, q => { bgkB(q, 'rgba(13,23,56,.74)', 0, 0, 124, 28, 14); bgkTx(q, '红 ' + sc[0], 34, 15, 15, '#ff8f8f', { s: 0 }); bgkTx(q, '蓝 ' + sc[1], 90, 15, 15, '#7fd6ff', { s: 0 }); }); }
    else { const r = g.ids.slice().sort((a, b) => (sh.kills[b] || 0) - (sh.kills[a] || 0)).slice(0, 3); pill('shrk' + r.map(id => pname(id) + (sh.kills[id] || 0)).join('|') + g.ids.length, Wd - 128 - n1, 7, 120, 62, q => { bgkB(q, 'rgba(13,23,56,.74)', 0, 0, 120, r.length * 17 + 9, 12); r.forEach((id, i) => { bgkE(q, shCol(g, id), 13, 14 + i * 17, 4.5, 4.5, '#fff', 1); bgkTx(q, pname(id).slice(0, 5), 23, 14 + i * 17, 12, id === me.id ? '#ffe08a' : '#fff', { al: 'left', s: 0, w: 700 }); bgkTx(q, String(sh.kills[id] || 0), 110, 14 + i * 17, 13, '#ffe08a', { al: 'right', s: 0 }); }); }); }
    let i = 0; for (const f of sh.feed) if (now - f.at < 4000) { const c = f.v === me.id ? '#ff9a7a' : f.k === me.id ? '#a6f0c0' : '#ffffff'; let s = f.k ? pname(f.k).slice(0, 5) + ' ' + (['打倒', '喷倒', '扫倒', '轰倒', '炸飞'][f.w] || '打倒') + ' ' + pname(f.v).slice(0, 5) : pname(f.v) + ' 倒下'; if (f.k && f.k === f.v) s = pname(f.v).slice(0, 5) + ' 炸到自己'; shTxt(ctx, s, 14 + n0, 50 + i++ * 18, 12, c, 'left'); }
    if (sh.red > 0) { sh.red -= dt * 2.4; if (sh.red > 0 && meB) { ctx.strokeStyle = ctx.fillStyle = `rgba(255,60,50,${(sh.red * 0.75).toFixed(2)})`; ctx.fillRect(0, 0, Wd, 4); ctx.fillRect(0, Hd - 4, Wd, 4); ctx.fillRect(0, 4, 4, Hd - 8); ctx.fillRect(Wd - 4, 4, 4, Hd - 8); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(sh.sx, sh.sy, 52, sh.redA - 0.4, sh.redA + 0.4); ctx.stroke(); } } // 谁打我：红弧指着那边
    if (meB && meB.alive && meB.w && left > 0) { const W = SHW[meB.w]; pill('sham' + meB.w + '|' + meB.am, Wd / 2 - 62, Hd - 46, 124, 34, q => { bgkB(q, 'rgba(13,23,56,.78)', 0, 0, 124, 32, 16, SHKC[meB.w], 2); q.save(); q.translate(18, 16); q.scale(0.8, 0.8); shGun(q, meB.w); q.restore(); bgkTx(q, W.n, 48, 17, 12, '#fff', { al: 'left', s: 0 }); bgkTx(q, String(meB.am), 112, 17, 15, '#ffe08a', { al: 'right', s: 0 }); }); }
    if (sh.tip && now - sh.tip.at < 1700 && meB) { const q = (now - sh.tip.at) / 1700; ctx.globalAlpha = q > 0.75 ? (1 - q) * 4 : 1; shTxt(ctx, sh.tip.t, clamp(sh.sx, 100, Wd - 100), sh.sy + 58 - 8 * Math.min(1, q * 6), 15, sh.tip.c); ctx.globalAlpha = 1; }
    snBigTx(ctx, sh.big, now, Wd, Hd);
    if (sh.ban && now - sh.ban.at < sh.ban.ms) { const q = (now - sh.ban.at) / sh.ban.ms, z = Math.min(20, (Wd - 40) / (sh.ban.t.length + 1)); ctx.globalAlpha = Math.min(1, q * 12, (1 - q) * 6); const y = Hd > Wd ? 122 : 60; pill('shbn' + sh.ban.t + Wd, Wd / 2 - Wd / 2 + 10, y - 20, Wd - 20, 40, p => { const w = Math.min(Wd - 20, z * (sh.ban.t.length + 2.6)); bgkB(p, 'rgba(42,27,61,.86)', (Wd - 20 - w) / 2, 2, w, 36, 18, sh.ban.c, 2.4); bgkTx(p, sh.ban.t, (Wd - 20) / 2, 21, z, sh.ban.c, { s: 0, w: 900 }); }); ctx.globalAlpha = 1; }
    if (meB && !meB.alive && left > 0 && started) { /* 不盖暗：等的时候看得清楚别人在打，也省力 */ const b = sh.by || {}, y = Hd * 0.36; shTxt(ctx, b.k === me.id ? '你炸到自己了，离油桶远一点' : b.k ? '被 ' + pname(b.k).slice(0, 5) + (b.w === 4 ? ' 炸飞了' : ' 的' + SHW[b.w || 0].n + '打倒') : '倒下了', Wd / 2, y, 21, '#ffb09a'); shTxt(ctx, Math.max(1, Math.ceil(meB.respawn)) + ' 秒后复活', Wd / 2, y + 30, 16, '#ffffff'); }
    if (!started) {
      ctx.fillStyle = 'rgba(30,16,50,.34)'; ctx.fillRect(0, 0, Wd, Hd); /* 大字和说明让开自己：数字在头上，说明在脚下；横的手机不够高，数字放旁边 */ const sx = meB ? sh.sx : Wd / 2, sy = meB ? sh.sy : Hd * 0.5, up = sy - 94 * k0, side = up - 78 < 104, low = side && Wd < 520, x = side && !low ? (sx > 250 ? sx - 150 : sx + 150) : Wd / 2, y = low ? sy + 58 * k0 + 150 : side ? Math.max(134, Math.min(sy, Hd - 150)) : Math.min(Hd * 0.3, up - 78), z = Math.ceil((sh.local - now) / 1000); pplBake(ctx, 'shcd' + z, x, y, 70, 70, 70, 70, q => bgkBig(q, String(z), 0, 0, 96)); shTxt(ctx, T.n + '战场', x, y - 66, 20, '#ffffff');
      if (meB) { shTxt(ctx, '这是你', sx, up - 14, 16, '#ffe08a'); shSpin(ctx, 'shar#ffe08a', sx, up + 1, Math.PI / 2, 12, 12, 16, 12, q => bgkP(q, '#ffe08a', BGK_INK, 2.6, p => { p.moveTo(13, 0); p.lineTo(-8, -9); p.lineTo(-3, 0); p.lineTo(-8, 9); p.closePath(); })); }
      const ty0 = Math.max(Math.min(sy + 58 * k0, Hd - 90), side && !low ? y + 66 : 0), tm = g.teams && meB, mx = Wd > 520 ? 240 : 0; /* 横的：不要压到左右两边的「左手走路、右手瞄准」 */ shTxt(ctx, tm ? `你是${shTeam(g, me.id) ? '蓝' : '红'}队，打倒对面的人` : '打倒最多人的赢', clamp(sx, mx || 130, Wd - (mx || 130)), ty0, 18, tm ? shCol(g, me.id) : '#ffffff'); shTxt(ctx, '踩泡泡拿武器，红色油桶会爆炸', clamp(sx, mx || 118, Wd - (mx || 118)), ty0 + 24, 15, '#ffe08a');
      if (!sh.mouse) { shTxt(ctx, '左手走路', 78 + n0, Hd - 40, 14, '#ffffff'); shTxt(ctx, '右手瞄准开枪', Wd - 78 - n1, Hd - 40, 14, '#ffd0c8'); }
    }
    if (left <= 0 && g.ph !== 'done') { ctx.fillStyle = 'rgba(30,16,50,.5)'; ctx.fillRect(0, 0, Wd, Hd); pplBake(ctx, 'shend', Wd / 2, Hd / 2, 130, 40, 130, 40, q => bgkBig(q, '时间到', 0, 0, 52)); }
  }
