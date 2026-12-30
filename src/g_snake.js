  // ═════════ 🐍 贪吃蛇（GAMES.snake、SN 在 app.js；这里是跑动、豆子、电脑、画面。前缀 sn）═════════
  // 每个人的蛇由自己的手机决定（转弯没有延迟）；别人的蛇照他们发来的路线继续画。每条蛇自己算时间，加速的那条就走快一点。
  // 豆子在哪里、是哪一种、什么时候下豆子雨、大金苹果出在哪里，全部从 seed 算；吃掉才送一条（第几颗、第几次），房主每 5 秒再对一次，漏了会补。
  const SNB = { RATE: 1.65, MIN: 7, LOSE: 3, EV0: 20, EV: 25, CD: 30 }; // 加速快几倍、最短几节才可以加速、每几格掉一节、第几秒开始有事、每几秒一次、彩虹蛇隔多久才可以再来
  const SNK = [null, { n: '金豆 +5', c: '#ffd043' }, { n: '辣椒：免费加速', c: '#ff6b4a' }, { n: '磁铁：豆子飞过来', c: '#5ec8f2' }, { n: '幽灵：可以穿过别人', c: '#d9c8ff' }, { n: '大金苹果 +12', c: '#ffd043' }];
  const snKind = (g, i, k) => { if (i >= g.food) return 5; const r = rng32(g.seed + i * 6151 + k * 92821 + 77); r(); const q = r(); return q < 0.045 ? 1 : q < 0.085 ? 2 : q < 0.11 ? 3 : q < 0.14 ? 4 : 0; };
  const snEvs = g => { const o = []; for (let j = 0; SNB.EV0 + j * SNB.EV < g.dur - 8; j++) { const r = rng32(g.seed + 5003 * (j + 1)); r(); o.push({ at: (SNB.EV0 + j * SNB.EV) * 1000, rain: (g.seed + j) % 2 === 0, x: 7 + Math.floor(r() * (g.N - 14)), y: 7 + Math.floor(r() * (g.N - 14)) }); } return o; };
  const snK = (x, y) => x + ',' + y;

  let sn = null;
  function snStop() { if (sn) { cancelAnimationFrame(sn.raf); window.removeEventListener('keydown', sn.kd); window.removeEventListener('keyup', sn.ku); sn = null; } }
  const snVal = (g, id) => (g.teams ? (g.ids.indexOf(id) % 2) + 1 : g.ids.indexOf(id) + 1);
  const snCol = (g, id) => (g.teams ? TEAMCOL[g.ids.indexOf(id) % 2] : pcolor(id));
  const snFoe = (g, a, b) => a !== b && (!g.teams || snVal(g, a) !== snVal(g, b));
  const snP = (g, id) => g.ids.indexOf(id) + 1;
  // 生存模式：走过的格子都是墙（自己的、队友的也会撞死）。255 = 石头。回传：撞到谁的墙（自己 / 石头 = 'x'）
  const ROCK = 255;
  const snWall = (g, id, i) => { const o = sn.own[i]; if (!o) return null; if (o === ROCK || o === snP(g, id)) return 'x'; return g.ids[o - 1] || 'x'; };
  const snWrap = (N, v) => (v + N) % N; // 生存模式：从左边出去，右边出来
  function snRank(g) { const r = g.results || {}; if (g.mode === 'land') return g.ids.slice().sort((a, b) => ((r[b] || {}).t || 0) - ((r[a] || {}).t || 0) || ((r[b] || {}).v || 0) - ((r[a] || {}).v || 0)); return g.ids.slice().sort((a, b) => ((r[b] || {}).v || 0) - ((r[a] || {}).v || 0) || ((r[b] || {}).k || 0) - ((r[a] || {}).k || 0)); }
  const snSay = (t, c, ms = 2200) => { sn.ban = { t, c: c || '#ffe066', at: performance.now(), ms }; };
  function snFx(k, x, y, d, c, r, o) { if (sn.fx.length > 80) sn.fx.shift(); sn.fx.push({ k, x, y, t: 0, d, c, r, ...o }); }

  function snSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed;
    if (sn && sn.key === key) return sn;
    snStop();
    const canvas = document.createElement('canvas'), N = g.N, grow = g.mode === 'grow';
    sn = { key, canvas, raf: 0, N, local: fx.cd('snake:' + key, 3600), mine: {}, rem: {}, own: new Uint8Array(N * N), foods: [], foodAt: new Map(), drops: new Map(), gone: new Map(), best: {}, kills: {}, eat: [], eatD: [], newD: [], out: {}, claim: {}, lastClaim: performance.now() + 3600, forceEnd: false, lastSend: 0, dirty: false, mapAt: 0, recent: [], cdn: 4, cam: null, ended: false, mini: document.createElement('canvas'), miniAt: 0, feed: [], fx: [], fr: 0, bp: null, bk: 0, evs: grow ? snEvs(g) : [], ev: 0, top: null, topAt: 0 };
    g.ids.forEach(id => { sn.best[id] = 0; sn.kills[id] = 0; });
    if (grow) { for (let i = 0; i < g.food; i++) snPlaceFood(g, i, 0); for (const e of sn.evs) if (!e.rain) sn.foods.push({ x: e.x, y: e.y, k: 0, kd: 5, at: e.at }); } // 大金苹果排在后面，时间到才放上去
    if (g.mode === 'land') { // 石头障碍：同一个种子，大家的地图一样；出生点附近不放
      const r = rng32(g.seed ^ 0x5bd1), n = g.ids.length, near = (x, y) => g.ids.some((id, i) => { const a = (i / n) * Math.PI * 2, R = N * 0.34, sx = Math.round(N / 2 + Math.cos(a) * R), sy = Math.round(N / 2 + Math.sin(a) * R); return Math.abs(sx - x) + Math.abs(sy - y) < 6; });
      const shapes = [[[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]];
      for (let k = 0; k < Math.round(N * N / 70); k++) { const x = Math.floor(r() * N), y = Math.floor(r() * N), sh = shapes[Math.floor(r() * shapes.length)]; if (near(x, y)) continue; for (const [dx, dy] of sh) { const xx = (x + dx) % N, yy = (y + dy) % N; sn.own[yy * N + xx] = ROCK; } }
    }
    const mineIds = [me.id, ...(role === 'host' ? g.ids.filter(isBot) : [])].filter(id => g.ids.includes(id));
    mineIds.forEach(id => { sn.mine[id] = snBody(id); });
    g.ids.forEach(id => { if (!sn.mine[id]) sn.rem[id] = { cells: [], dir: 1, alive: false, at: 0, acc: 0, fl: 0 }; });
    const old = rel.get('snake:' + key); // 重开网页：地图上的墙、几节、几杀、谁出局了接着；出局的不会又活
    if (old) { SN.unrle(old.o, sn.own); Object.assign(sn, { best: old.b, kills: old.k, out: old.u }); for (const id in old.m) if (sn.mine[id]) { Object.assign(sn.mine[id], old.m[id], { q: [], gu: [], hold: 0, bot: isBot(id) }); if (sn.mine[id].alive) sn.mine[id].inv = 12; } old.f.forEach((k, i) => k && sn.foods[i] && snPlaceFood(g, i, k)); }
    { const t = performance.now() - sn.local; while (sn.evs[sn.ev] && sn.evs[sn.ev].rain && sn.evs[sn.ev].at < t - 1500) sn.ev++; } // 中途进来：下过的豆子雨不补
    const turn = d => { const s = sn && sn.mine[me.id]; if (!s) return; const last = s.q.length ? s.q[s.q.length - 1] : s.dir; if (d === last || (d + 2) % 4 === last) return; if (s.q.length < 2) { s.q.push(d); if (s.alive) sfx.clack(0.05); } };
    // 滑动转弯；左下角的闪电（或者第二只手指）按着 = 加速
    let o = null; const inB = e => { const r = canvas.getBoundingClientRect(), b = sn && sn.btn; return grow && b && Math.hypot(e.clientX - r.left - b[0], e.clientY - r.top - b[1]) < 48; };
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} if (!sn) return; if (inB(e) || (o && grow && sn.bp == null)) { sn.bp = e.pointerId; return; } o = [e.clientX, e.clientY, e.pointerId]; });
    canvas.addEventListener('pointermove', e => {
      if (!o || o[2] !== e.pointerId) return;
      const dx = e.clientX - o[0], dy = e.clientY - o[1];
      if (Math.abs(dx) < 13 && Math.abs(dy) < 13) return;
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      o = [e.clientX, e.clientY, e.pointerId];
    });
    const up = e => { if (sn && sn.bp === e.pointerId) sn.bp = null; if (o && o[2] === e.pointerId) o = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    sn.kd = e => { if (e.key === ' ' || e.key === 'Shift') { sn.bk = 1; return; } const d = { arrowup: 0, w: 0, arrowright: 1, d: 1, arrowdown: 2, s: 2, arrowleft: 3, a: 3 }[e.key.toLowerCase()]; if (d != null) { e.preventDefault(); turn(d); } };
    sn.ku = e => { if (e.key === ' ' || e.key === 'Shift') sn.bk = 0; };
    window.addEventListener('keydown', sn.kd); window.addEventListener('keyup', sn.ku);
    let last = performance.now();
    const loop = now => {
      if (!sn || sn.key !== key) return;
      sn.raf = requestAnimationFrame(loop);
      if (now - last < 10) return; /* 120 格的手机隔一格才画（= 60 格）：多画一倍只会发烫，90 格照旧 */ const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const G2 = S && S.g; if (!G2 || G2.seed !== g.seed) return;
      try {
        const left = sn.local + G2.dur * 1000 - now, c = Math.ceil((sn.local - now) / 1000), z = Math.ceil(left / 1000);
        if (c !== sn.cdn && c >= 0 && c <= 3) { sn.cdn = c; if (c > 0) sfx.tick(); else sfx.go(); }
        if (z !== sn.z && G2.ph === 'run') { sn.z = z; if (z > 0 && z <= 5 && grow) sfx.tick(); if (z === 20 && grow) snSay('最后 20 秒！', '#ff9a7a'); }
        if (now >= sn.local && left > 0 && G2.ph === 'run' && !sn.forceEnd) {
          snHost(G2, now); snTick(G2, now, dt);
          rel.put('snake:' + key, () => ({ o: SN.rle(sn.own), b: sn.best, k: sn.kills, u: sn.out, f: sn.foods.map(f => f.k), m: sn.mine }));
          snNet(G2, now);
        }
        // 占格子：5 秒没有人占到新格子（地图满了 / 大家都被围住）就提早结束
        if (G2.mode === 'land' && G2.ph === 'run' && now >= sn.local) for (const id in sn.rem) { const r = sn.rem[id]; if (isBot(id)) continue; r.ab = (r.ab || 0) + dt; if (role === 'host' && r.ab > AWAY_S && (awGone(id) >= 3 || r.ab > AWAY_S * 2) && sn.out[id] == null) sn.out[id] = Math.max(0, r.at - sn.local); } // 只有自己的手机会讲「我撞到了」：走掉的人永远不会死，以前会算他活到最后。用画格加时间，房主自己锁屏回来不会以为全部人都走了；名单上他还好好的 = 可能是我自己断网，多等一倍
        if (G2.mode === 'land' && role === 'host' && G2.ph === 'run' && now >= sn.local + 1500) {
          const alive = G2.ids.filter(id => sn.out[id] == null);
          const over = G2.ids.length > 1 ? (G2.teams ? new Set(alive.map(id => snVal(G2, id))).size <= 1 : alive.length <= 1) : alive.length === 0;
          if (over) { if (!sn.overAt) sn.overAt = now; else if (now - sn.overAt > 1200) sn.forceEnd = true; } // 只剩最后一个（一队）：赢了
          if (now - sn.lastClaim > 6000 && alive.every(id => sn.mine[id] || now - (sn.rem[id] || { at: 0 }).at < 2500)) sn.forceEnd = true; // 活着的人都有听到、真的没有人占到才算；听不到 = 我断网或刚醒来
        }
        if (left <= 0 && G2.ph === 'run' && now - (sn.fl || -1e9) > 900 && sn.mine[me.id]) { sn.fl = now; snNet(G2, now, 1); } // 时间到：每部手机再讲一次自己的总数（成绩没出来就再讲），房主听到了才算
        if (!sn.ended && (role === 'host' ? sn.forceEnd || endHeard(G2, left, sn.fin) : left < -6000)) {
          sn.ended = true; const A = sn, early = sn.forceEnd && left > 0;
          const pct = snPct(G2);
          const out = Object.fromEntries(G2.ids.map(id => [id, G2.mode === 'land' ? { v: pct(id), k: sn.kills[id] || 0, t: sn.out[id] == null ? 1e9 : Math.round(sn.out[id]) } : { v: Math.max(sn.best[id] || 0, (sn.mine[id] || {}).best || 0), k: sn.kills[id] || 0 }]));
          saveSure(st => {
            const gg = st.g; if (gg.seed !== G2.seed || gg.ph === 'done') return false;
            if (early && st.hostId !== me.id) { A.ended = A.forceEnd = false; A.overAt = 0; A.lastClaim = performance.now(); return false; } /* 我不在的时候换了房主：大家还在玩，不是我说结束就结束 */
            gg.results = out; gg.ph = 'done';
            if (gg.ids.length > 1) {
              if (gg.teams && gg.mode === 'land') { const al = gg.ids.filter(id => out[id].t >= 1e9), tv = al.length ? snVal(gg, al[0]) : 0; gg.score = [out[gg.ids[0]].v, out[gg.ids[1]].v]; gg.winT = al.length && al.every(id => snVal(gg, id) === tv) ? tv : 0; if (gg.winT) awardTeam(st, gg.ids.filter(id => snVal(gg, id) === gg.winT)); else stampRes(st, {}); }
              else if (gg.teams) { const a = out[gg.ids[0]].v, b = out[gg.ids[1]].v; gg.score = [a, b]; if (a !== b) awardTeam(st, gg.ids.filter(id => snVal(gg, id) === (a > b ? 1 : 2))); else stampRes(st, {}); }
              else award(st, snRank(gg));
            }
          });
        }
        snDraw(G2, now, left, dt);
      } catch (e) { console.error(e); }
    };
    sn.raf = requestAnimationFrame(loop);
    return sn;
  }
  const snBody = id => ({ id, cells: [], dir: 1, q: [], alive: false, respawn: 0, inv: 0, grow: 0, best: 0, bot: isBot(id), first: true, acc: 0, gu: [], mag: 0, gh: 0, ch: 0, rb: 0, rbc: 0 });
  // 换了房主：新房主接手电脑的蛇（以前房主走了，电脑全部停住）；旧房主回来就还给新的（见 snMsg）
  function snHost(g, now) {
    if (role !== 'host' || now - (sn.adAt || 0) < 500) return; sn.adAt = now;
    for (const id of g.ids) { const r = sn.rem[id]; if (!isBot(id) || !r || now - Math.max(r.at, sn.local) < 3000) continue; const s = snBody(id); Object.assign(s, { cells: r.cells, dir: r.dir, alive: r.alive && r.cells.length > 0, best: sn.best[id] || 0, dn: r.dn || 0, first: !r.at, respawn: g.mode === 'land' && sn.out[id] != null ? 1e9 : 3 }); if (s.alive) { s.ph = s.cells[0]; s.pt = s.cells[s.cells.length - 1]; } sn.mine[id] = s; delete sn.rem[id]; }
  }

  function snPct(g) { // 每个人（或每队）占了几 %
    const tot = sn.N * sn.N, cnt = {};
    for (let i = 0; i < tot; i++) { const o = sn.own[i]; if (o && o !== ROCK) { const k = g.teams ? 't' + snVal(g, g.ids[o - 1]) : o; cnt[k] = (cnt[k] || 0) + 1; } }
    return id => Math.round(((cnt[g.teams ? 't' + snVal(g, id) : snP(g, id)] || 0) / tot) * 1000) / 10;
  }
  function snClaim(p, i) { sn.own[i] = p; (sn.claim[p] = sn.claim[p] || []).push(i); sn.lastClaim = performance.now(); sn.dirty = true; }

  // ── 豆子 ──
  const snAp = (f, on, i) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = snK(f.x + a, f.y + b); if (on) { if (!sn.foodAt.has(k)) sn.foodAt.set(k, i); } else if (sn.foodAt.get(k) === i) { sn.foodAt.delete(k); snRe(f.x + a, f.y + b, i); } } }; // 大苹果占 3×3 格
  function snRe(x, y, not) { for (let j = 0; j < sn.foods.length; j++) { const q = sn.foods[j]; if (j !== not && q && q.kd !== 5 && q.x === x && q.y === y) { sn.foodAt.set(snK(x, y), j); return; } } } // 两颗豆叠在同一格：吃掉一颗，另一颗还吃得到（以前会变成吃不到的豆）
  function snPlaceFood(g, i, k) {
    const f = sn.foods[i]; if (f && f.kd === 5) { f.k = k; f.on = 0; if (k) snAp(f, 0, i); return; } // 大苹果只有一次
    const [x, y] = SN.foodPos(g.seed, sn.N, i, k); sn.foods[i] = { x, y, k, kd: snKind(g, i, k) };
    if (f && sn.foodAt.get(snK(f.x, f.y)) === i) { sn.foodAt.delete(snK(f.x, f.y)); snRe(f.x, f.y, i); }
    sn.foodAt.set(snK(x, y), i);
  }
  function snDrops(cells, c) { for (let i = 1; i < cells.length; i += 2) sn.drops.set(snK(cells[i][0], cells[i][1]), { x: cells[i][0], y: cells[i][1], c: c || '#ff9d5c' }); }
  function snEv(g, T) { // 20 秒开始，每 25 秒一次：豆子雨 / 大金苹果
    const e = sn.evs[sn.ev]; if (!e || T < e.at) return; sn.ev++; sn.evA = { x: e.x, y: e.y, at: performance.now(), rain: e.rain }; sfx.go();
    if (e.rain) { const r = rng32(g.seed + sn.ev * 31337), now = performance.now(); r(); for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 5.6, x = clamp(Math.round(e.x + Math.cos(a) * d), 1, sn.N - 2), y = clamp(Math.round(e.y + Math.sin(a) * d), 1, sn.N - 2), k = snK(x, y); if (now - (sn.gone.get(k) || -1e9) < 2000) continue; if (!sn.drops.has(k)) sn.drops.set(k, { x, y, c: ['#ff8fb0', '#7fd8e8', '#ffd043', '#a6e07a'][i % 4], in: now + i * 28 }); } snSay('下豆子雨了，快过去吃！', '#7fe0ff', 2600); }
    else { const i = sn.foods.findIndex(f => f.kd === 5 && f.at === e.at), f = sn.foods[i]; if (f && !f.k) { f.on = 1; snAp(f, 1, i); if (T - e.at < 3000) snSay('大金苹果出现了！+12', '#ffd043', 2600); } }
  }
  function snYum(g, s, n, x, y, c) { // 吃到：身体鼓一下、音越吃越高
    s.grow += n; sn.dirty = true; const now = performance.now(), mine = s.id === me.id; s.cb = now - (s.cbAt || 0) < 1300 ? (s.cb || 0) + 1 : 0; s.cbAt = now; if (s.gu.length < 6) s.gu.push(0); snFx('pop', x, y, 0.28, c, 0.75); if (mine) { sfx.eat(s.cb); if (n > 1 || s.cb % 5 === 4) snFx('num', x, y - 1, 0.8, '#fff3b0', n > 1 ? 26 : 19, { t0: n > 1 ? '+' + n : '连吃 ' + (s.cb + 1) }); }
  }
  function snEat(g, s, i, far) {
    const f = sn.foods[i], k = f.kd, mine = s.id === me.id; sn.eat.push([i, f.k]); if (far) snFx('fly', f.x, f.y, 0.2, SNK[k] ? SNK[k].c : SND.BC[i % 5], 0.3, { id: s.id }); snYum(g, s, k === 5 ? 12 : k === 1 ? 5 : 1, f.x, f.y, k ? SNK[k].c : SND.BC[i % 5]);
    if (k === 2) s.ch = 5; if (k === 3) s.mag = 5; if (k === 4) s.gh = 6; if (k && mine) { sn.tip = { t: SNK[k].n, c: SNK[k].c, at: performance.now() }; sfx.pop(); fx.vib(20); } if (k === 5) { if (mine) sfx.win(); snSay((mine ? '你' : pname(s.id)) + ' 吃到大金苹果！', '#ffd043'); }
    snPlaceFood(g, i, f.k + 1);
  }
  function snEatD(g, s, k, far) { const d = sn.drops.get(k); sn.drops.delete(k); sn.eatD.push(k); if (far) snFx('fly', d.x, d.y, 0.2, d.c, 0.24, { id: s.id }); snYum(g, s, 1, d.x, d.y, d.c); }

  // ── 出生、撞到 ──
  function snAll() { // 每条活着的蛇
    const out = [];
    for (const s of Object.values(sn.mine)) if (s.alive) out.push(s);
    for (const [id, r] of Object.entries(sn.rem)) if (r.alive && r.cells.length) out.push({ id, cells: r.cells, rem: true });
    return out;
  }
  function snOccupied(g, x, y, selfId) { // 这格有没有别人的身体（或线）；有就回传是谁的
    for (const o of snAll()) {
      if (o.id === selfId) continue;
      for (let i = 0, n = g.mode === 'land' ? 1 : o.cells.length; i < n; i++) if (o.cells[i][0] === x && o.cells[i][1] === y) return o.id;
    }
    return null;
  }
  function snSpawn(g, s) {
    const N = sn.N, r = () => Math.random();
    Object.assign(s, { alive: true, q: [], grow: 0, inv: 12, respawn: 0, gu: [], hold: 0, mag: 0, gh: 0, ch: 0, rb: 0, bt: 0 });
    if (g.mode === 'grow') {
      for (let k = 0; k < 60; k++) {
        const x = 6 + Math.floor(r() * (N - 12)), y = 6 + Math.floor(r() * (N - 12));
        const d = Math.abs(x - N / 2) > Math.abs(y - N / 2) ? (x < N / 2 ? 1 : 3) : y < N / 2 ? 2 : 0;
        const cells = [0, 1, 2, 3].map(i => [x - SN.DX[d] * i, y - SN.DY[d] * i]);
        if (cells.every(c => !snOccupied(g, c[0], c[1], s.id)) || k === 59) { s.cells = cells; s.dir = d; break; }
      }
    } else { // 开局：大家围成一圈
      const p = snP(g, s.id), idx = g.ids.indexOf(s.id), n = g.ids.length, a = (idx / n) * Math.PI * 2, R = N * 0.34, x = clamp(Math.round(N / 2 + Math.cos(a) * R), 2, N - 3), y = clamp(Math.round(N / 2 + Math.sin(a) * R), 2, N - 3);
      if (!sn.own[y * N + x]) snClaim(p, y * N + x);
      s.cells = [[x, y]]; s.dir = Math.abs(x - N / 2) > Math.abs(y - N / 2) ? (x < N / 2 ? 1 : 3) : y < N / 2 ? 2 : 0;
    }
    s.first = false; s.ph = s.cells[0]; s.pt = s.cells[s.cells.length - 1]; sn.dirty = true;
  }
  function snDie(g, s, by) {
    s.alive = false; s.respawn = g.mode === 'land' ? 1e9 : 15; // 占格子：死了就出局，不复活；走过的墙留着
    const c = SN.enc(s.cells), was = s.cells;
    if (g.mode === 'grow') snDrops(s.cells, snCol(g, s.id));
    s.cells = [];
    snDeath(s.id, by, was); s.dn = (s.dn || 0) + 1; s.by = by || '';
    bcast({ t: 'sd', id: s.id, by, c: g.mode === 'grow' ? c : '', n: s.dn });
    sn.dirty = true;
  }
  function snDeath(id, by, cells) {
    if (sn.out[id] == null) sn.out[id] = performance.now() - sn.local; // 几时出局
    if (by && by !== id) sn.kills[by] = (sn.kills[by] || 0) + 1;
    sn.feed.unshift({ k: by, v: id, at: performance.now() }); sn.feed = sn.feed.slice(0, 3);
    if (cells && cells.length) { const c = snCol(S.g, id), [x, y] = cells[0]; snFx('hit', x, y, 0.36, '#ffd43b', 1.7); for (let i = 0; i < Math.min(14, 5 + cells.length); i++) { const q = cells[Math.floor(i * cells.length / 14)] || cells[0]; snFx('bit', q[0], q[1], 0.5 + (i % 4) * 0.08, i % 3 ? c : '#ffffff', 0.2 + (i % 3) * 0.06, { vx: Math.cos(i * 2.4) * (3 + i % 4), vy: Math.sin(i * 2.4) * (3 + i % 4) }); } }
    if (id === me.id) { sn.by = by; sfx.die(); fx.shake('.cv'); fx.flash(); }
    else if (by === me.id) { sfx.ok(); sfx.gPunch(0.6, 1); sn.big = { t: '干掉 ' + pname(id).slice(0, 5), at: performance.now(), c: '#ffe066' }; fx.vib([30, 30, 50]); }
  }

  // ── 电脑：先看哪边不会走进死路，再去吃；吃大的会加速 ──
  function snOcc(g) { // 这一刻哪一格有身体（几条电脑共用一张）
    if (sn.ocF === sn.fr && sn.oc) return sn.oc; sn.ocF = sn.fr; const N = sn.N, a = sn.oc && sn.oc.length === N * N ? sn.oc.fill(0) : (sn.oc = new Uint8Array(N * N)); for (const o of snAll()) { const p = snP(g, o.id); for (let i = 0, n = g.mode === 'land' ? 1 : o.cells.length; i < n; i++) { const c = o.cells[i]; if (c[0] >= 0 && c[1] >= 0 && c[0] < N && c[1] < N) a[c[1] * N + c[0]] = p; } } return a;
  }
  function snRoom(g, s, x, y, max) { // 从这格走进去，还有几格可以走
    const N = sn.N, land = g.mode === 'land', oc = snOcc(g), p = snP(g, s.id), seen = sn.sm && sn.sm.length === N * N ? sn.sm : (sn.sm = new Uint32Array(N * N)), tag = sn.sg = (sn.sg || 0) + 1, q = [y * N + x]; seen[q[0]] = tag;
    for (let h = 0; h < q.length && q.length < max; h++) { const i = q[h], a = i % N, b = (i / N) | 0; for (let d = 0; d < 4; d++) { let u = a + SN.DX[d], v = b + SN.DY[d]; if (land) { u = snWrap(N, u); v = snWrap(N, v); } else if (u < 0 || v < 0 || u >= N || v >= N) continue; const j = v * N + u; if (seen[j] === tag || (land ? sn.own[j] : oc[j] && oc[j] !== p)) continue; seen[j] = tag; q.push(j); } }
    return q.length;
  }
  function snBot(g, s) {
    const N = sn.N, h = s.cells[0], land = g.mode === 'land', sk = s.sk == null ? (s.sk = 0.2 + (shHash(s.id) % 89) / 89 * 0.5) : s.sk, W2 = land ? v => snWrap(N, v) : v => v; s.wb = 0;
    const safe = d => { const x = W2(h[0] + SN.DX[d]), y = W2(h[1] + SN.DY[d]); if (x < 0 || y < 0 || x >= N || y >= N || (land && snWall(g, s.id, y * N + x))) return false; const o = snOccupied(g, x, y, s.id); return !o || !snFoe(g, s.id, o); };
    let opts = [s.dir, (s.dir + 1) % 4, (s.dir + 3) % 4].filter(safe); if (!opts.length) return;
    if (opts.length > 1 && Math.random() < 0.45 + sk * 0.45) { const max = land ? 30 + Math.round(sk * 80) : 45, rm = opts.map(d => snRoom(g, s, W2(h[0] + SN.DX[d]), W2(h[1] + SN.DY[d]), max)), top = Math.max(...rm); opts = opts.filter((d, i) => rm[i] >= top * 0.8); } // 走进去会被困住的不要
    if (!land && opts.includes(s.dir) && Math.random() < 0.55 - sk * 0.5) return; // 有时候发呆，直直走
    let want = null;
    if (!land) {
      let bd = 6 + sk * 6, big = 0; const see = (f, w, b) => { const d = (Math.abs(f.x - h[0]) + Math.abs(f.y - h[1])) * w; if (d < bd && (f.x !== h[0] || f.y !== h[1])) { bd = d; want = f; big = b; } };
      for (const f of sn.foods) if (f.kd !== 5 || f.on) see(f, f.kd === 5 ? 0.35 : f.kd ? 0.55 : 1, f.kd === 5 || f.kd === 1); let n = 0; for (const f of sn.drops.values()) { if (n++ > 60) break; see(f, 0.85, 0); }
      if (want && big && s.cells.length > 14 && Math.abs(want.x - h[0]) + Math.abs(want.y - h[1]) > 3 && sk > 0.45) s.wb = 1;
      if (want) { const D = d => Math.abs(h[0] + SN.DX[d] - want.x) + Math.abs(h[1] + SN.DY[d] - want.y); opts.sort((a, b) => D(a) - D(b)); } else if (Math.random() < 0.08) opts.reverse();
    } else { // 生存：贴着墙走最省位子，不要把自己切成两半
      const wall = d => { let v = d === s.dir ? 0.6 : 0; const x = h[0] + SN.DX[d], y = h[1] + SN.DY[d]; for (let e = 0; e < 4; e++) if (sn.own[W2(y + SN.DY[e]) * N + W2(x + SN.DX[e])]) v += 0.5 * sk; return v + Math.random() * 0.8; }; const sc = {}; for (const d of opts) sc[d] = wall(d); opts.sort((a, b) => sc[b] - sc[a]);
    }
    if (opts[0] !== s.dir) sn.dirty = true;
    s.dir = opts[0];
  }

  // ── 每一格 ──
  function snTick(g, now, dt) {
    const N = sn.N, land = g.mode === 'land'; sn.fr++; if (!land) { snEv(g, now - sn.local); if (sn.gone.size > 60) sn.gone.clear(); }
    // 别人的蛇：照他最后的方向继续往前画
    for (const id in sn.rem) { const r = sn.rem[id]; r.acc = (r.acc || 0) + dt * (r.fl & 1 ? SNB.RATE : 1); for (; r.acc >= SN.TICK; r.acc -= SN.TICK) {
      if (!r.alive || !r.cells.length || now - r.at > 2500) continue;
      const h = r.cells[0]; let x = h[0] + SN.DX[r.dir], y = h[1] + SN.DY[r.dir];
      if (land) { x = snWrap(N, x); y = snWrap(N, y); }
      if (x < 0 || y < 0 || x >= N || y >= N) { r.ph = h; r.pt = r.cells[r.cells.length - 1]; continue; }
      if (!land) { r.ph = h; r.pt = r.cells[r.cells.length - 1]; r.cells.unshift([x, y]); r.cells.pop(); }
      else if (!snWall(g, id, y * N + x)) { r.ph = h; r.cells = [[x, y]]; } else r.ph = h; // 前面是墙：他一定会转弯（或者死），先不要画过去
    } }
    for (const s of Object.values(sn.mine)) {
      for (const k of ['mag', 'gh', 'ch', 'rb', 'rbc']) if (s[k] > 0) s[k] = Math.max(0, s[k] - dt);
      const free = s.ch > 0 || s.rb > 0; s.bo = !land && s.alive && (free || ((s.bot ? s.wb : sn.bp != null || sn.bk) && s.cells.length > SNB.MIN)) ? 1 : 0;
      const fl = s.bo | (s.mag > 0 ? 2 : 0) | (s.gh > 0 ? 4 : 0) | (s.rb > 0 ? 8 : 0) | (s.ch > 0 ? 16 : 0); if (fl !== (s.fl || 0)) { if (s.id === me.id && s.bo && !(s.fl & 1)) sfx.whoosh(); s.fl = fl; sn.dirty = true; }
      s.acc = (s.acc || 0) + dt * (s.bo ? SNB.RATE : 1); if (s.hold && s.q.length) s.acc = Math.max(s.acc, SN.TICK); // 差一点撞到、刚好转了：马上走
      while (s.acc >= SN.TICK) { s.acc -= SN.TICK; snStep(g, s, land, N, free); }
    }
  }
  function snStep(g, s, land, N, free) {
    if (!s.alive) { if (--s.respawn <= 0) snSpawn(g, s); return; }
    if (s.inv > 0) s.inv--;
    if (s.bot) snBot(g, s);
    else while (s.q.length) { const d = s.q.shift(); if ((d + 2) % 4 !== s.dir && d !== s.dir) { s.dir = d; sn.dirty = true; break; } }
    const h = s.cells[0], L = s.cells.length; let x = h[0] + SN.DX[s.dir], y = h[1] + SN.DY[s.dir];
    if (land) { x = snWrap(N, x); y = snWrap(N, y); }
    let bad = 0, by = null; if (x < 0 || y < 0 || x >= N || y >= N) bad = 1; else { const hit = snOccupied(g, x, y, s.id); if (hit && snFoe(g, s.id, hit) && !(s.inv > 0) && !(s.gh > 0)) { bad = 1; by = hit; s.rk = 0; } else if (land) { const w = snWall(g, s.id, y * N + x); if (w) { bad = 1; by = w === 'x' ? null : w; s.rk = sn.own[y * N + x] === ROCK ? 2 : 1; } } }
    if (bad) { if (!s.bot && !s.hold) { s.hold = 1; s.ph = h; s.pt = s.cells[L - 1]; s.acc += SN.TICK * 0.2; return; } snDie(g, s, by); return; } // 撞到之前多给 0.1 秒：最后一刻转弯救得回来
    s.hold = 0; s.ph = h; s.pt = s.cells[L - 1];
    if (land) { s.cells = [[x, y]]; const i = y * N + x; if (!sn.own[i]) { snClaim(snP(g, s.id), i); s.best = (s.best || 0) + 1; } return; }
    if (!s.bot && L >= 12 && s.rbc <= 0) { const a = s.cells[L - 1], b = s.cells[L - 2]; if ((a[0] === x && a[1] === y) || (b[0] === x && b[1] === y)) { s.rb = 10; s.rbc = SNB.CD; snBow(s.id); } } // 🥚 咬到自己的尾巴
    s.cells.unshift([x, y]);
    if (s.grow > 0) s.grow--; else s.cells.pop();
    if (s.bo && !free && (s.bt = (s.bt || 0) + 1) % SNB.LOSE === 0 && s.cells.length > SNB.MIN) { const [a, b] = s.cells.pop(), k = snK(a, b); if (!sn.drops.has(k) && !sn.foodAt.has(k)) { sn.drops.set(k, { x: a, y: b, c: snCol(g, s.id) }); sn.newD.push([a, b, snP(g, s.id)]); } sn.dirty = true; } // 加速：尾巴一直掉豆
    const k = snK(x, y), fi = sn.foodAt.get(k); if (fi != null) snEat(g, s, fi); if (sn.drops.has(k)) snEatD(g, s, k);
    if (s.mag > 0) { for (let i = 0; i < sn.foods.length; i++) { const f = sn.foods[i]; if (f.kd !== 5 && Math.hypot(f.x - x, f.y - y) < 2.7) snEat(g, s, i, 1); } for (const [q, d] of sn.drops) if (Math.hypot(d.x - x, d.y - y) < 2.7) snEatD(g, s, q, 1); }
    s.best = Math.max(s.best, s.cells.length + s.grow);
  }
  function snBow(id) { snSay((id === me.id ? '你' : pname(id)) + ' 咬到自己的尾巴，变成彩虹蛇！', '#ffb3f0', 2800); if (id === me.id) { sfx.big(); fx.vib([30, 30, 30, 30, 60]); } else sfx.win(); }
  function snNet(g, now, fin) { /* fin：时间到，讲最后的总数 */
    const hb = g.ids.length <= 6 ? 600 : 1000;
    const iv = g.mode === 'land' ? Math.max(125, 1000 / netHz(g.ids.length)) : 110;
    if (fin || (sn.dirty && now - sn.lastSend > iv) || now - sn.lastSend > hb) {
      sn.dirty = false; sn.lastSend = now;
      const m = { t: 'sn', s: Object.values(sn.mine).map(s => [s.id, SN.enc(s.cells), s.dir, s.alive ? 1 : 0, s.best, s.dn || 0, s.by || '', s.fl || 0]) };
      if (sn.eat.length) { m.e = sn.eat; sn.eat = []; }
      if (sn.eatD.length) { m.d = sn.eatD; sn.eatD = []; }
      if (sn.newD.length) { m.n = sn.newD; sn.newD = []; }
      const cl = Object.entries(sn.claim); if (cl.length) { m.c = cl.map(([p, c]) => [+p, c]); for (const [p, c] of m.c) sn.recent.push({ p, cells: c, at: now }); sn.claim = {}; sn.recent = sn.recent.filter(r => now - r.at < 2500); }
      if (fin) { m.f = me.id; if (g.mode === 'land') m.o = SN.rle(sn.own); }
      bcast(m);
    }
    if (role === 'host' && now - sn.mapAt > 5000) { sn.mapAt = now; bcast(g.mode === 'land' ? { t: 'map', m: SN.rle(sn.own) } : { t: 'sf', f: sn.foods.map(f => f.k) }); } // 房主每 5 秒对一次地图 / 豆子
  }
  function snMsg(m) {
    if (!sn || !S || !S.g) return;
    const g = S.g, now = performance.now();
    if (m.t === 'sn') {
      for (const [id, c, dir, al, best, dn, by, fl] of m.s) { if (sn.mine[id] && sn.mine[id].bot && role !== 'host') { sn.rem[id] = { cells: [], dir, alive: false, at: 0, acc: 0, fl: 0, dn: sn.mine[id].dn || 0 }; delete sn.mine[id]; } const r = sn.rem[id]; if (!r) continue; const old = r.cells[0], was = r.cells;
        // 他死了几次（dn）：比我知道的多 = 「sd」那一条我没收到 → 现在补记（出局时间、谁撞的），只补一次
        if (dn != null) { if (r.dn == null) { r.dn = dn; if (dn > 0 && !al && g.mode === 'land' && sn.out[id] == null) sn.out[id] = now - sn.local; } else if (dn > r.dn) { r.dn = dn; snDeath(id, by || null, was); } } r.ab = 0; if (al && g.mode === 'land' && dn === r.dn && sn.out[id] != null) delete sn.out[id]; /* 只是锁屏，回来了 */ r.cells = SN.dec(c); r.dir = dir; r.alive = !!al; r.at = now; r.ph = old && r.cells[0] && Math.abs(old[0] - r.cells[0][0]) + Math.abs(old[1] - r.cells[0][1]) <= 2 ? old : r.cells[0]; r.pt = r.cells[r.cells.length - 1]; sn.best[id] = best; if ((fl & 8) && !(r.fl & 8)) snBow(id); r.fl = fl || 0; }
      for (const [i, k] of m.e || []) { const f = sn.foods[i]; if (f && f.k === k) { const q = f.kd; snFx('pop', f.x, f.y, 0.28, q ? SNK[q].c : SND.BC[i % 5], q === 5 ? 2 : 0.7); if (q === 5) { const o = m.s.find(s => s[2] != null && Math.hypot(...(SN.dec(s[1])[0] || [99, 99]).map((v, j) => v - (j ? f.y : f.x))) < 5); if (o) snSay(pname(o[0]) + ' 吃到大金苹果！', '#ffd043'); } snPlaceFood(g, i, k + 1); } }
      for (const k of m.d || []) { sn.gone.set(k, now); sn.drops.delete(k); }
      for (const [x, y, p] of m.n || []) sn.drops.set(snK(x, y), { x, y, c: snCol(g, g.ids[p - 1]) });
      for (const [p, c] of m.c || []) { for (const i of c) sn.own[i] = p; sn.lastClaim = now; }
      if (m.f) { (sn.fin = sn.fin || {})[m.f] = 1; if (m.o) { const o = sn.own.slice(); SN.unrle(m.o, o); for (let i = 0; i < o.length; i++) if (!sn.own[i]) sn.own[i] = o[i]; sn.dirty = true; } } // 最后的地图：我断网时没看到的格子补上
    }
    if (m.t === 'sf' && Array.isArray(m.f)) m.f.forEach((k, i) => { const f = sn.foods[i]; if (f && k > f.k && now - sn.local > 3000) snPlaceFood(g, i, k); });
    if (m.t === 'sd') { const r = sn.rem[m.id]; if (m.n != null && r) { if (m.n <= (r.dn || 0)) return; r.dn = m.n; } // 已经从位置消息知道了：不算第二次
      const c = m.c ? SN.dec(m.c) : r ? r.cells : []; if (m.c) snDrops(c, snCol(g, m.id)); if (r) { r.alive = false; r.cells = []; } snDeath(m.id, m.by, c); }
    if (m.t === 'map' && role !== 'host') { SN.unrle(m.m, sn.own); sn.recent = sn.recent.filter(r => now - r.at < 2000); for (const r of sn.recent) for (const i of r.cells) sn.own[i] = r.p; }
  }

  // ═════════ 画面（单位 = 一格）═════════
  const SND = { MG: 5, BC: ['#ff7b8a', '#ffb347', '#7fd8e8', '#b38bff', '#ff9fd0'] };
  const SNT = [{ n: '草地', g: '#8fce6e', g2: '#84c262', o: '#559a4e', w: '#d9a867' }, { n: '沙滩', g: '#f6dfa4', g2: '#eed391', o: '#54b9d6', w: '#ff8f6b' }, { n: '星空', g: '#5b5aa6', g2: '#52519a', o: '#2f2b66', w: '#ffd043' }, { n: '蛋糕', g: '#ffe3ec', g2: '#ffd3e1', o: '#c98a5b', w: '#ff8fb0' }], SNL = { n: '生存', g: '#4b5588', g2: '#444d7d', o: '#262b52', w: '#63e0d8' };
  const snStar = (x, a, b, s, c) => { bgkP(x, c, BGK_INK, 0.11, q => bgkStarP(q, a, b, s, s * 0.52, 5)); bgkE(x, 'rgba(255,255,255,.75)', a - s * 0.2, b - s * 0.24, s * 0.15); }; // 这里的单位是「一格」，bgkStar 的线太粗
  function snGround(x, N, T, land, seed) {
    const G = SND.MG, r = rng32(seed + 9); x.fillStyle = T.o; x.fillRect(0, 0, N + G * 2, N + G * 2); x.translate(G, G);
    if (!land) for (let i = 0; i < 90; i++) { const a = Math.floor(r() * 4), p = r() * (N + 8) - 4, q = a % 2 ? N + 1.8 + r() * 3 : -1.8 - r() * 3, z = 0.5 + r() * 0.8, u = clamp(a < 2 ? p : q, z + 0.2 - G, N + G - z - 0.3), v = clamp(a < 2 ? q : p, z + 0.2 - G, N + G - z - 0.4); if (T === SNT[2]) { bgkE(x, bgkA('#ffffff', 0.35 + r() * 0.6), u, v, z * 0.12); continue; } if (T === SNT[1]) { bgkL(x, 'rgba(255,255,255,.55)', 0.14, u, v, u + z * 1.5, v); continue; } bgkE(x, 'rgba(40,24,70,.2)', u + 0.2, v + 0.3, z, z * 0.8); bgkE(x, bgkDk(T.o, 0.06 + r() * 0.14), u, v, z, z * 0.9, BGK_INK, 0.14); bgkE(x, 'rgba(255,255,255,.2)', u - z * 0.3, v - z * 0.35, z * 0.35); }
    x.fillStyle = 'rgba(40,24,70,.3)'; x.fillRect(-1, -0.6, N + 2.3, N + 2); x.fillStyle = T.g; x.fillRect(0, 0, N, N); x.fillStyle = T.g2; for (let j = 0; j < N; j += 2) for (let i = (j / 2) % 2 ? 2 : 0; i < N; i += 4) x.fillRect(i, j, Math.min(2, N - i), Math.min(2, N - j));
    if (land) { x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 0.06; x.beginPath(); for (let i = 1; i < N; i++) { x.moveTo(i, 0); x.lineTo(i, N); x.moveTo(0, i); x.lineTo(N, i); } x.stroke(); x.lineCap = 'butt'; for (const [w, c, d] of [[0.62, BGK_INK, []], [0.36, T.w, [1.1, 0.8]]]) { x.setLineDash(d); x.strokeStyle = c; x.lineWidth = w; x.strokeRect(-0.35, -0.35, N + 0.7, N + 0.7); } x.setLineDash([]); return; } // 边边是可以穿过去的门：虚线
    for (let i = 0; i < N * N / 16; i++) { const u = 1 + r() * (N - 2), v = 1 + r() * (N - 2), z = r();
      if (T === SNT[0]) { if (z < 0.3) { for (let k = 0; k < 5; k++) bgkE(x, ['#ffffff', '#ffd1e6', '#fff3b0'][i % 3], u + Math.cos(k * 1.26) * 0.17, v + Math.sin(k * 1.26) * 0.17, 0.11); bgkE(x, '#ffc23c', u, v, 0.1); } else for (let k = -1; k < 2; k++) bgkL(x, '#6cb052', 0.1, u + k * 0.18, v, u + k * 0.32, v - 0.4 + Math.abs(k) * 0.12); }
      else if (T === SNT[1]) { if (z < 0.1) bgkP(x, 'rgba(214,150,96,.38)', null, 0, q => bgkStarP(q, u, v, 0.46, 0.24, 5, z * 40)); else if (z < 0.24) { for (let k = 0; k < 3; k++) bgkL(x, 'rgba(190,146,74,.3)', 0.1, u, v + k * 0.34, u + 0.9 + z * 3, v + k * 0.34 - 0.08); } else bgkE(x, bgkA('#c9a55f', 0.45), u, v, 0.07); }
      else if (T === SNT[2]) { if (z < 0.12) bgkGlow(x, u, v, 1.4, '#b9b4ff', 0.3); bgkE(x, bgkA('#ffffff', 0.25 + z * 0.5), u, v, 0.04 + z * 0.06); if (z > 0.93) bgkP(x, 'rgba(255,233,160,.4)', null, 0, q => bgkStarP(q, u, v, 0.26, 0.1, 4)); }
      else { const a = z * 6.3; bgkL(x, bgkA(['#ff8fb0', '#7fd8e8', '#ffd043', '#b38bff'][i % 4], 0.7), 0.13, u, v, u + Math.cos(a) * 0.3, v + Math.sin(a) * 0.3); } }
    const bar = (a, b, w, h) => { bgkB(x, T.w, a, b, w, h, 0.34, BGK_INK, 0.14); x.save(); x.beginPath(); x.roundRect(a + 0.07, b + 0.07, w - 0.14, h - 0.14, 0.3); x.clip(); const L = Math.max(w, h); for (let i = 0; i < L; i += 1.6) { x.fillStyle = 'rgba(255,255,255,.34)'; if (w > h) x.fillRect(a + i, b, 0.8, h); else x.fillRect(a, b + i, w, 0.8); } x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(a, b, w, w > h ? 0.18 : h); x.restore(); }; bar(-0.9, -0.9, N + 1.8, 0.9); bar(-0.9, N, N + 1.8, 0.9); bar(-0.9, -0.3, 0.9, N + 0.6); bar(N, -0.3, 0.9, N + 0.6);
  }
  function snFoodPic(x, k, c) {
    if (k === 0) { bgkE(x, 'rgba(40,24,70,.25)', 0.05, 0.22, 0.32, 0.2); bgkE(x, c, 0, 0, 0.34, 0.34, BGK_INK, 0.11); bgkE(x, 'rgba(255,255,255,.75)', -0.11, -0.12, 0.1, 0.07); }
    if (k === 1) { bgkE(x, 'rgba(255,208,67,.35)', 0, 0, 0.75); snStar(x, 0, 0, 0.6, '#ffd043'); }
    if (k === 2) { bgkP(x, '#ff4d3a', BGK_INK, 0.12, q => { q.moveTo(-0.35, -0.38); q.quadraticCurveTo(0.45, -0.45, 0.42, 0.1); q.quadraticCurveTo(0.35, 0.55, -0.15, 0.6); q.quadraticCurveTo(0.12, 0.2, -0.35, -0.1); q.closePath(); }); bgkL(x, '#4fae5a', 0.16, -0.35, -0.26, -0.55, -0.5); bgkL(x, 'rgba(255,255,255,.7)', 0.08, 0.05, -0.25, 0.22, 0.02); }
    if (k === 3) { for (const [w, c2] of [[0.42, BGK_INK], [0.24, '#ff5c5c']]) { x.strokeStyle = c2; x.lineWidth = w; x.lineCap = 'butt'; x.beginPath(); x.moveTo(-0.32, w > 0.3 ? 0.52 : 0.45); x.lineTo(-0.32, 0); x.arc(0, 0, 0.32, Math.PI, 0); x.lineTo(0.32, w > 0.3 ? 0.52 : 0.45); x.stroke(); } bgkB(x, '#ffffff', -0.44, 0.22, 0.24, 0.24); bgkB(x, '#ffffff', 0.2, 0.22, 0.24, 0.24); }
    if (k === 4) { bgkP(x, '#f3edff', BGK_INK, 0.11, q => { q.arc(0, -0.08, 0.44, Math.PI, 0); q.lineTo(0.44, 0.48); q.quadraticCurveTo(0.3, 0.28, 0.15, 0.48); q.quadraticCurveTo(0, 0.28, -0.15, 0.48); q.quadraticCurveTo(-0.3, 0.28, -0.44, 0.48); q.closePath(); }); bgkE(x, BGK_INK, -0.15, -0.08, 0.07, 0.1); bgkE(x, BGK_INK, 0.17, -0.08, 0.07, 0.1); }
    if (k === 5) { bgkE(x, 'rgba(40,24,70,.3)', 0.1, 1, 1.15, 0.45); bgkP(x, '#ffc52e', BGK_INK, 0.16, q => { q.moveTo(0, -0.75); q.bezierCurveTo(0.7, -1.25, 1.55, -0.6, 1.2, 0.3); q.bezierCurveTo(0.95, 1.1, 0.35, 1.25, 0, 1.02); q.bezierCurveTo(-0.35, 1.25, -0.95, 1.1, -1.2, 0.3); q.bezierCurveTo(-1.55, -0.6, -0.7, -1.25, 0, -0.75); }); bgkL(x, '#7a4a2c', 0.2, 0, -0.75, 0.12, -1.25); bgkE(x, '#5fc06a', 0.45, -1.15, 0.34, 0.17, BGK_INK, 0.09, -0.4); bgkE(x, 'rgba(255,255,255,.7)', -0.62, -0.35, 0.2, 0.32, null, 0, 0.5); }
  }
  function snCell(x, i, v, g) { // 生存：一格墙（只有变了才重画）
    const N = sn.N, a = i % N, b = (i / N) | 0; x.clearRect(a, b, 1, 1); if (!v) return; const c = v === ROCK ? '#8d93b8' : snCol(g, g.ids[v - 1]); x.fillStyle = bgkDk(c, 0.5); x.beginPath(); x.roundRect(a + 0.03, b + 0.03, 0.94, 0.94, 0.2); x.fill(); x.fillStyle = c; x.beginPath(); x.roundRect(a + 0.08, b + 0.06, 0.84, 0.72, 0.17); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.roundRect(a + 0.17, b + 0.13, 0.66, 0.15, 0.07); x.fill(); if (v === ROCK) { x.fillStyle = 'rgba(42,27,61,.3)'; x.fillRect(a + 0.3, b + 0.42, 0.18, 0.1); x.fillRect(a + 0.58, b + 0.54, 0.16, 0.1); }
  }

  function snDraw(g, now, left, dt = 0.016) {
    const c = sn.canvas, W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; const ctx = sn.ctx || (sn.ctx = c.getContext('2d', { alpha: false }));
    const dpr = Math.min(2, window.devicePixelRatio || 1), land = g.mode === 'land', N = sn.N, t = now / 1000, n0 = nzAt(0), n1 = nzAt(1), started = now >= sn.local;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); sn.lay = null; }
    const cs0 = land ? clamp(Math.min(W, H - 70) / Math.min(N + 1.6, 44), 7, 28) : clamp(Math.sqrt(W * H) / 36, 10, 20), q = Math.max(4, Math.round(cs0 * dpr)), cs = q / dpr, T = land ? SNL : SNT[g.seed % 4], G = SND.MG; // 直的横的看到一样多格
    if (!sn.lay || sn.lay.c.width < 2) sn.lay = bgkLayer('snmap' + sn.key + '|' + q, N + G * 2, N + G * 2, q, x => snGround(x, N, T, land, g.seed), 1);
    if (!sn.warm) { sn.warm = 1; const x = document.createElement('canvas').getContext('2d'), hh = 2.1 * q; let i = 0; for (const id of g.ids) for (const d of [0, 1, 2, 3]) for (const mood of id === me.id ? ['ok', 'happy', 'scared'] : ['ok', 'happy']) setTimeout(() => { try { pplHead(x, id, 0, 0, hh, { mood, yaw: SNY[d] }); } catch {} }, 60 + i++ * 22); }
    const meS = sn.mine[me.id], far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 2, ff = s => (s.hold ? 1 : clamp((s.acc || 0) / SN.TICK, 0, 1)), lerp = (a, b, f) => (far(a, b) ? b : [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]), headOf = s => (s.cells.length ? lerp(s.ph || s.cells[0], s.cells[0], ff(s)) : null); // 穿墙那一下不要拉线
    let focus = meS && meS.alive ? headOf(meS) : null; if (!focus && land && started) { const o = snAll().find(s => s.cells.length); if (o) focus = o.cells[0]; } if (!focus) focus = sn.cam || [N / 2, N / 2]; // 出局了：镜头跟着还在跑的人
    if (!sn.cam || Math.hypot(focus[0] - sn.cam[0], focus[1] - sn.cam[1]) > N * 0.6) sn.cam = focus.slice(); else { const e = 1 - Math.exp(-dt * 12); sn.cam = [sn.cam[0] + (focus[0] - sn.cam[0]) * e, sn.cam[1] + (focus[1] - sn.cam[1]) * e]; }
    const MW = N * cs, whole = MW <= W + 1 && MW <= H + 1, fit = (V, v, a, b) => (MW + a + b <= V ? (V - MW + a - b) / 2 : clamp(V / 2 - (v + 0.5) * cs, V - MW - b, a)), ox = Math.round(fit(W, sn.cam[0], 16 + n0, 16 + n1) * dpr), oy = Math.round(fit(H, sn.cam[1], 74, land ? 16 : 84) * dpr), Lc = sn.lay.c, LW = Lc.width - 1, LH = Lc.height - 1, cw = c.width, ch = c.height, sx = G * q - ox, sy = G * q - oy; // 最上面、最下面那几排不会被字和按钮挡到
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (sx < 0 || sy < 0 || sx + cw > LW || sy + ch > LH) { ctx.fillStyle = T.o; ctx.fillRect(0, 0, cw, ch); }
    { const a = Math.max(0, sx), b = Math.max(0, sy), w = Math.min(LW, sx + cw) - a, h = Math.min(LH, sy + ch) - b; if (w > 0 && h > 0) ctx.drawImage(Lc, a, b, w, h, a - sx, b - sy, w, h); }
    if (land) { if (!sn.wl || sn.wl.width !== N * q) { sn.wl = document.createElement('canvas'); sn.wl.width = sn.wl.height = N * q; sn.wx = sn.wl.getContext('2d'); sn.wx.setTransform(q, 0, 0, q, 0, 0); sn.sh = new Uint8Array(N * N); } for (let i = 0; i < N * N; i++) if (sn.own[i] !== sn.sh[i]) { sn.sh[i] = sn.own[i]; snCell(sn.wx, i, sn.own[i], g); } ctx.drawImage(sn.wl, ox, oy); }
    const x0 = -ox / q - 2, x1 = (cw - ox) / q + 1, y0 = -oy / q - 2, y1 = (ch - oy) / q + 2, seen = (x, y) => x > x0 && x < x1 && y > y0 && y < y1; ctx.setTransform(q, 0, 0, q, ox, oy); ctx.lineJoin = ctx.lineCap = 'round';
    if (!land) {
      const bf = {}, put = (k, r, x, y, f) => { const c = bf[k] || (bf[k] = pplGet(k, q, r, r, r, r, f)); ctx.drawImage(c.c, Math.round(q * x + ox) - c.x, Math.round(q * y + oy) - c.y); }; ctx.setTransform(1, 0, 0, 1, 0, 0); // 一种豆子一格只找一次图，一次搬完
      for (const d of sn.drops.values()) { if (!seen(d.x, d.y)) continue; const e = d.in ? clamp((now - d.in) / 300, 0, 1) : 1; if (e <= 0) continue; put('snd' + d.c, 0.5, d.x + 0.5, d.y + 0.5 - (1 - e) * 5, x => { x.scale(0.8, 0.8); snFoodPic(x, 0, d.c); }); }
      for (let i = 0; i < sn.foods.length; i++) { const f = sn.foods[i]; if ((f.kd === 5 && !f.on) || !seen(f.x, f.y)) continue; if (f.kd === 5) { ctx.setTransform(q, 0, 0, q, ox, oy); bgkGlow(ctx, f.x + 0.5, f.y + 0.5, 3, '#ffd043', 0.5); ctx.setTransform(1, 0, 0, 1, 0, 0); } put(f.kd ? 'snf' + f.kd : SNFK[i % 5], f.kd === 5 ? 1.7 : 0.8, f.x + 0.5, f.y + 0.5 + (f.kd ? Math.sin(t * 4 + i) * 0.12 : 0), x => snFoodPic(x, f.kd, SND.BC[i % 5])); }
      ctx.setTransform(q, 0, 0, q, ox, oy);
    }
    let best = null; if (!land) { let v = 9; for (const id of g.ids) { const b = sn.mine[id] ? sn.mine[id].best : sn.best[id] || 0; if (b > v) { v = b; best = id; } } if (best !== sn.top) { if (best === me.id && sn.top && now - sn.topAt > 8000) { snSay('你现在最长！', '#a6f0c0', 1600); sfx.ok(); } sn.top = best; sn.topAt = now; } }
    const all = []; for (const s of Object.values(sn.mine)) if (s.alive) all.push(s); for (const id in sn.rem) { const r = sn.rem[id]; if (r.alive && r.cells.length) { r.id = id; all.push(r); } } all.sort((a, b) => (a.id === me.id ? 1 : 0) - (b.id === me.id ? 1 : 0));
    for (const s of all) snSnake(ctx, g, s, now, t, dt, headOf(s), s.pt && !far(s.pt, s.cells[s.cells.length - 1]) && !s.grow ? lerp(s.pt, s.cells[s.cells.length - 1], ff(s)) : null, land, best, cs, seen);
    for (const f of sn.fx) { f.t += dt; const e = f.t / f.d; if (e >= 1 || !seen(f.x, f.y)) continue; const x = f.x + 0.5, y = f.y + 0.5;
      if (f.k === 'pop') { ctx.globalAlpha = 1 - e; ctx.strokeStyle = f.c; ctx.lineWidth = 0.2 * (1 - e) + 0.03; ctx.beginPath(); ctx.arc(x, y, f.r * (0.4 + e), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; } else if (f.k === 'fly') { const s = all.find(s => s.id === f.id), h = s && headOf(s); if (h) { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(x + (h[0] - f.x) * e, y + (h[1] - f.y) * e, f.r, 0, 7); ctx.fill(); } }
      else if (f.k === 'bit') { ctx.globalAlpha = 1 - e * e; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(x + f.vx * f.t, y + f.vy * f.t, f.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } else if (f.k === 'hit') { const m = ctx.getTransform(); ctx.setTransform(dpr, 0, 0, dpr, ox, oy); bgkHit(ctx, x * cs, y * cs, f.r * cs, e, f.c, 1); ctx.setTransform(m); } }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); for (const f of sn.fx) if (f.k === 'num' && f.t < f.d) shTxt(ctx, f.t0, (f.x + 0.5) * cs + ox / dpr, (f.y + 0.5) * cs + oy / dpr - 20 * f.t, f.r, f.c); sn.fx = sn.fx.filter(f => f.t < f.d);
    snHud(ctx, g, now, left, W, H, cs, ox / dpr, oy / dpr, all, meS, T, land, whole, n0, n1, started, best);
  }
  const SNFK = ['snf00', 'snf01', 'snf02', 'snf03', 'snf04'];
  const SNY = [0.42, 0.95, 0, -0.95]; // 头朝上、右、下、左：都看得到脸，才认得出是谁（往哪里走看身体就知道）
  function snSnake(ctx, g, s, now, t, dt, hd, tl, land, best, cs, seen) {
    const col = snCol(g, s.id), mine = s.id === me.id, L = s.cells.length, hx = hd[0] + 0.5, hy = hd[1] + 0.5, fl = s.fl || 0, al = (s.inv > 0 && Math.floor(now / 100) % 2) || fl & 4 ? 0.5 : 1; let vis = seen(hd[0], hd[1]);
    if (!land) {
      const P = [[hx, hy]]; for (let i = 1; i < L; i++) { const c = s.cells[i], p = s.cells[i - 1], n = i < L - 1 ? s.cells[i + 1] : null; if (!vis && !(i % 6) && seen(c[0], c[1])) vis = 1; if (n && n[0] - c[0] === c[0] - p[0] && n[1] - c[1] === c[1] - p[1]) continue; P.push([c[0] + 0.5, c[1] + 0.5]); } if (tl) P.push([tl[0] + 0.5, tl[1] + 0.5]); // 直的一段只留两头
      if (vis) { const w = 0.74 + Math.min(0.24, L / 400), n = P.length; ctx.globalAlpha = al; ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); // 转弯是圆的
        for (let i = 1; i < n - 1; i++) { const a = P[i - 1], b = P[i], d = P[i + 1], r = Math.min(0.5, Math.hypot(a[0] - b[0], a[1] - b[1]) * (i > 1 ? 0.5 : 1), Math.hypot(d[0] - b[0], d[1] - b[1]) * (i < n - 2 ? 0.5 : 1)); if (r < 0.05) ctx.lineTo(b[0], b[1]); else ctx.arcTo(b[0], b[1], d[0], d[1], r); } ctx.lineTo(P[n - 1][0], P[n - 1][1]);
        if (fl & 1) { ctx.strokeStyle = bgkA(fl & 16 ? '#ff8f3c' : '#ffffff', 0.45); ctx.lineWidth = w + 0.62 + Math.sin(t * 22) * 0.1; ctx.stroke(); } ctx.strokeStyle = mine ? '#ffffff' : BGK_INK; ctx.lineWidth = w + (mine ? 0.34 : 0.22); ctx.stroke(); if (mine) { ctx.strokeStyle = BGK_INK; ctx.lineWidth = w + 0.14; ctx.stroke(); }
        if (fl & 8) { for (let i = 0; i < 6; i++) { ctx.strokeStyle = ['#ff6b6b', '#ffb347', '#ffe066', '#7ddc7a', '#6fd3ff', '#c69cff'][i]; ctx.lineWidth = w; ctx.lineCap = 'butt'; ctx.setLineDash([0.72, 3.48]); ctx.lineDashOffset = -i * 0.7 + t * 5; ctx.stroke(); } ctx.setLineDash([]); ctx.lineCap = 'round'; }
        else { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = w * 0.4; ctx.setLineDash([0.02, 1.98]); ctx.lineDashOffset = -1.2; ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; }
        if (s.gu && s.gu.length) { ctx.fillStyle = col; for (let i = 0; i < s.gu.length; i++) { s.gu[i] += dt * 26; const c = s.cells[Math.floor(s.gu[i])]; if (c) { ctx.beginPath(); ctx.arc(c[0] + 0.5, c[1] + 0.5, w * 0.66, 0, 7); ctx.fill(); } } s.gu = s.gu.filter(v => v < L); } } // 吃下去的豆在身体里面滑过去
    }
    if (!vis) return; const d = s.q && s.q.length ? s.q[0] : s.dir || 0, hh = land ? 2.3 : 2.1, eat = now - (s.cbAt || 0) < 350; ctx.globalAlpha = al;
    if (fl & 2) { ctx.strokeStyle = 'rgba(94,200,242,.7)'; ctx.lineWidth = 0.12; ctx.beginPath(); ctx.arc(hx, hy, 2.9 - (t * 3 % 1) * 2, 0, 7); ctx.stroke(); }
    ctx.fillStyle = col; ctx.strokeStyle = mine ? '#ffffff' : BGK_INK; ctx.lineWidth = 0.16; ctx.beginPath(); ctx.arc(hx, hy, 0.62, 0, 7); ctx.fill(); ctx.stroke(); pplHead(ctx, s.id, hx, hy + hh * 0.42, hh, { mood: s.hold ? 'scared' : eat && !s.rem ? 'happy' : 'ok', yaw: SNY[d] }); ctx.globalAlpha = 1;
    pplTag(ctx, mine ? '你' : pname(s.id).slice(0, 5), hx, hy - hh * 0.55 - 15 / cs, 11.5 / cs, col, mine); if (s.id === best) pplBake(ctx, 'sncrown', hx, hy - hh * 0.55 - 30 / cs, 1, 0.9, 1, 0.7, x => { x.scale(0.07, 0.07); bgkP(x, '#ffd043', BGK_INK, 2.6, p => { p.moveTo(-11, 7); p.lineTo(-13, -6); p.lineTo(-5, 0); p.lineTo(0, -10); p.lineTo(5, 0); p.lineTo(13, -6); p.lineTo(11, 7); p.closePath(); }); });
  }
  function snMini(g, land, all) { // 小地图（0.4 秒画一次）
    const N = sn.N, m = sn.mini, k = 2; m.width = m.height = N * k; const x = m.getContext('2d'); x.fillStyle = 'rgba(13,23,56,.72)'; x.fillRect(0, 0, N * k, N * k);
    if (land) for (let i = 0; i < N * N; i++) if (sn.own[i]) { x.fillStyle = sn.own[i] === ROCK ? '#8d93b8' : snCol(g, g.ids[sn.own[i] - 1]); x.fillRect((i % N) * k, ((i / N) | 0) * k, k, k); }
    if (!land) { x.fillStyle = '#ffd043'; for (const f of sn.foods) if (f.on) x.fillRect(f.x * k - 3, f.y * k - 3, 8, 8); x.fillStyle = 'rgba(255,255,255,.5)'; for (const d of sn.drops.values()) x.fillRect(d.x * k, d.y * k, k, k); }
    for (const s of all) { const c = s.id === me.id ? '#ffffff' : snCol(g, s.id); x.fillStyle = c; if (!land) for (const q of s.cells) x.fillRect(q[0] * k, q[1] * k, k, k); const h = s.cells[0]; x.fillRect(h[0] * k - 1, h[1] * k - 1, k + 2, k + 2); }
  }
  function snHud(ctx, g, now, left, W, H, cs, ox, oy, all, meS, T, land, whole, n0, n1, started, best) {
    const pill = (key, x, y, w, h, f) => pplBake(ctx, key, x, y, 2, 2, w + 2, h + 2, f), secs = Math.max(0, Math.ceil(left / 1000));
    let score = id => (sn.mine[id] ? sn.mine[id].best : sn.best[id] || 0), unit = ''; if (land) { if (now - (sn.pctAt || 0) > 300) { sn.pctAt = now; sn.pct = snPct(g); } score = sn.pct; unit = '%'; }
    const e = sn.evA; if (e && now - e.at < 9000 && meS && meS.alive) { const x = (e.x + 0.5) * cs + ox, y = (e.y + 0.5) * cs + oy; if (x < 14 || x > W - 14 || y < 70 || y > H - 14) { const ax = clamp(x, 24 + n0, W - 24 - n1), ay = clamp(y, 84, H - 24); shSpin(ctx, 'snar' + (e.rain ? 1 : 0), ax, ay, Math.atan2(y - ay, x - ax), 12, 12, 16, 12, q => bgkP(q, e.rain ? '#7fe0ff' : '#ffd043', BGK_INK, 2.6, p => { p.moveTo(13, 0); p.lineTo(-8, -9); p.lineTo(-3, 0); p.lineTo(-8, 9); p.closePath(); })); shTxt(ctx, e.rain ? '豆子雨' : '大苹果', clamp(ax, 38 + n0, W - 38 - n1), ay + (ay > H / 2 ? -20 : 20), 12, e.rain ? '#7fe0ff' : '#ffd043'); } } // 有事的地方：边上一个箭头
    const cur = meS && meS.alive ? meS.cells.length + meS.grow : 0, hs = land ? '还剩 ' + g.ids.filter(id => sn.out[id] == null).length + ' 人　我 ' + score(me.id) + '%' : '现在 ' + cur + '　最长 ' + score(me.id), hot = secs <= 10 && started; pill('sntm' + secs + hs, 8 + n0, 7, 200, 30, q => { bgkB(q, hot ? 'rgba(200,50,50,.86)' : 'rgba(13,23,56,.74)', 0, 0, 196, 28, 14); bgkTx(q, `⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 12, 15, 14, '#fff', { al: 'left', s: 0 }); bgkTx(q, hs, 184, 15, 12.5, '#ffe08a', { al: 'right', s: 0 }); });
    if (g.teams) pill('snte' + score(g.ids[0]) + '|' + score(g.ids[1]), W - 142 - n1, 7, 134, 30, q => { bgkB(q, 'rgba(13,23,56,.74)', 0, 0, 134, 28, 14); bgkTx(q, '红 ' + score(g.ids[0]) + '%', 36, 15, 13, '#ff8f8f', { s: 0 }); bgkTx(q, '蓝 ' + score(g.ids[1]) + '%', 98, 15, 13, '#7fd6ff', { s: 0 }); });
    else { const r = g.ids.slice().sort((a, b) => score(b) - score(a)).slice(0, 3); pill('snrk' + r.map(id => pname(id) + score(id)).join('|'), W - 128 - n1, 7, 120, 62, q => { bgkB(q, 'rgba(13,23,56,.74)', 0, 0, 120, r.length * 17 + 9, 12); r.forEach((id, i) => { bgkE(q, snCol(g, id), 13, 14 + i * 17, 4.5, 4.5, '#fff', 1); bgkTx(q, pname(id).slice(0, 5), 23, 14 + i * 17, 12, id === me.id ? '#ffe08a' : '#fff', { al: 'left', s: 0, w: 700 }); bgkTx(q, score(id) + unit, 112, 14 + i * 17, 12.5, '#ffe08a', { al: 'right', s: 0 }); }); }); }
    let i = 0; for (const x of sn.feed) if (now - x.at < 4000) shTxt(ctx, x.k ? pname(x.k).slice(0, 5) + ' 干掉 ' + pname(x.v).slice(0, 5) : pname(x.v).slice(0, 5) + ' 撞墙了', 14 + n0, 50 + i++ * 18, 12, x.v === me.id ? '#ff9a7a' : x.k === me.id ? '#a6f0c0' : '#ffffff', 'left');
    if (now - sn.miniAt > 400) { sn.miniAt = now; snMini(g, land, all); } const ms = Math.min(92, W * 0.23, H * 0.26); if (!whole) { const x = W - ms - 10 - n1, y = H - ms - 10; ctx.globalAlpha = 0.92; ctx.drawImage(sn.mini, x, y, ms, ms); ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, ms, ms); }
    if (!land) { const on = meS && meS.bo ? 1 : 0, ok = meS && meS.alive && (meS.cells.length > SNB.MIN || on), x = 54 + n0, y = H - 58; sn.btn = [x, y]; ctx.globalAlpha = ok ? 1 : 0.5; pill('snbt' + on, x - 38, y - 38, 76, 76, q => { bgkE(q, 'rgba(42,27,61,.4)', 38, 42, 35); bgkE(q, on ? '#ff8f3c' : '#ffd043', 38, 38, on ? 33 : 35, on ? 33 : 35, BGK_INK, 3.4); bgkE(q, 'rgba(255,255,255,.4)', 38, 28, 24, 14); bgkP(q, '#ffffff', BGK_INK, 3, p => { for (const [a, b] of [[3, -21], [-13, 4], [-2, 4], [-4, 21], [13, -4], [2, -4]]) p.lineTo(38 + a, 37 + b); p.closePath(); }); }); ctx.globalAlpha = 1; }
    const hp = meS && meS.alive && all.length && meS.ph ? [(meS.cells[0][0] + 0.5) * cs + ox, (meS.cells[0][1] + 0.5) * cs + oy] : null; if (sn.tip && hp && now - sn.tip.at < 1700) { const q = (now - sn.tip.at) / 1700; ctx.globalAlpha = q > 0.75 ? (1 - q) * 4 : 1; shTxt(ctx, sn.tip.t, clamp(hp[0], 90, W - 90), hp[1] + 40, 15, sn.tip.c); ctx.globalAlpha = 1; }
    snBigTx(ctx, sn.big, now, W, H);
    if (sn.ban && now - sn.ban.at < sn.ban.ms) { const q = (now - sn.ban.at) / sn.ban.ms, z = Math.min(20, (W - 40) / (sn.ban.t.length + 1)); ctx.globalAlpha = Math.min(1, q * 12, (1 - q) * 6); pill('shbn' + sn.ban.t + W, 10, (H > W ? 122 : 60) - 20, W - 20, 40, p => { const w = Math.min(W - 20, z * (sn.ban.t.length + 2.6)); bgkB(p, 'rgba(42,27,61,.86)', (W - 20 - w) / 2, 2, w, 36, 18, sn.ban.c, 2.4); bgkTx(p, sn.ban.t, (W - 20) / 2, 21, z, sn.ban.c, { s: 0, w: 900 }); }); ctx.globalAlpha = 1; }
    const dim = a => { ctx.fillStyle = `rgba(30,16,50,${a})`; ctx.fillRect(0, 0, W, H); };
    if (meS && !meS.alive && started && left > 0 && !sn.forceEnd) { const y = H * 0.36; if (land) { shTxt(ctx, '你出局了', W / 2, y, 24, '#ffb09a'); shTxt(ctx, meS.by /* 跟着这条蛇存：重开网页还讲得对 */ ? '撞到 ' + pname(meS.by).slice(0, 5) + (meS.rk ? ' 的墙' : '') : meS.rk === 2 ? '撞到石头' : g.teams ? '撞到自己队的墙' : '撞到自己的墙', W / 2, y + 30, 17, '#ffe08a'); shTxt(ctx, `还有 ${g.ids.filter(id => sn.out[id] == null).length} 个人在跑，看他们`, W / 2, y + 56, 15, '#ffffff'); } else { dim(0.34); shTxt(ctx, sn.by ? '撞到 ' + pname(sn.by).slice(0, 5) + ' 了' : '撞墙了', W / 2, y, 22, '#ffb09a'); shTxt(ctx, Math.max(1, Math.ceil(meS.respawn * SN.TICK)) + ' 秒后复活', W / 2, y + 30, 16, '#ffffff'); } }
    if (!started) {
      dim(0.34); const y = H * 0.3, z = Math.ceil((sn.local - now) / 1000); pplBake(ctx, 'shcd' + z, W / 2, y, 70, 70, 70, 70, q => bgkBig(q, String(z), 0, 0, 96)); shTxt(ctx, '滑动屏幕来转弯', W / 2, y + 74, 19, '#ffffff');
      const L = land ? ['走过的地方会变墙，自己的也会撞死', '边边可以穿过去，活到最后的赢'] : ['吃豆变长，最长的赢，撞到别人就死', '按着左下角的闪电会加速，尾巴会掉豆']; L.forEach((s, i) => shTxt(ctx, s, W / 2, y + 104 + i * 24, 15, '#ffe08a')); if (g.teams && meS) shTxt(ctx, `你是${snVal(g, me.id) === 1 ? '红' : '蓝'}队`, W / 2, y + 160, 20, snCol(g, me.id));
      if (meS) { const up = H > W, hx = up ? W / 2 : W / 2 - 150, hy = up ? y + (g.teams ? 236 : 208) : y + 12; bgkE(ctx, snCol(g, me.id), hx, hy - 16, 27, 27, '#ffffff', 3); pplHead(ctx, me.id, hx, hy, 42, { mood: 'happy' }); shTxt(ctx, '这是你', hx, hy + 26, 16, '#ffffff'); }
    }
    if ((left <= 0 || sn.forceEnd) && g.ph !== 'done') { dim(0.5); const s = left <= 0 ? '时间到' : '结束了'; pplBake(ctx, 'snend' + s, W / 2, H / 2, 130, 40, 130, 40, q => bgkBig(q, s, 0, 0, 52)); }
  }
