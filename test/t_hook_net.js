// node test/t_hook_net.js [walk | pull | near]（不写 = 全部）
// 🪝 勾勾乐在网络慢的时候：延迟 150 毫秒、每 20 条有一条卡 0.3 秒（后面的跟着一起到，真的网络就是这样）。看别人走路顺不顺、被我勾回来会不会弹回去
// 时钟是假的，一格一格走；「对方」用游戏自己的身体和讯息（gouMsg / gouHurt / gouTick），只是晚到。拿旧版来量：HTML=旧的 party.html node test/t_hook_net.js
const { boot, client, sleep, done } = require('./lib');
const PART = process.argv[2], part = p => !PART || PART === p; let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
const until = async (f, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return; await sleep(60); } throw Error('太慢：' + f); };
(async () => {
  await boot({ lat: 5 }); const c = await client('家凯'), X = (f, a) => c.ev(f, a);
  await X(() => window.__party.save(st => { st.game = 'hook'; st.opts.hook = { ...(st.opts.hook || {}), mode: 'ffa', map: 'plaza', fill: false, pure: true }; ['小明', '阿强'].forEach((n, i) => st.players.push({ id: 'hum' + (i + 1), name: n, chips: 100 })); })); await sleep(400);
  await X(() => { const x = window.__party.x, G = x('GOU'), on = x('online'), f = () => { on.add('hum1'); on.add('hum2'); }; f(); setInterval(f, 200); G.R_TIME = 9000; G.SLOW = 1e9; window.__party.lobby.start(); }); await until(() => c.has('[data-gouhero="tie"]'));
  await X(() => { window.__party.x('gouPickHero')('tie'); window.__party.save(st => { st.g.ph = 'play'; st.g.t0 = Date.now(); }); }); await until(() => X(() => window.__party.x('gouLive')())); await sleep(300);
  await X(() => { const x = window.__party.x, g = x('gou'), me = window.__party.me, netIn = x('netIn'); cancelAnimationFrame(g.raf); let vt = performance.now() + 50; performance.now = () => vt; let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, F = 1000 / 60;
    // 一条照顺序到的网络：lat 毫秒 + 偶尔卡住（后面的不能超车）
    const net = (lat, stall) => { const Q = []; let last = 0, q = 1e7 + Math.floor(vt); return { put(m) { const at = Math.max(last, vt + lat + (rnd() < stall ? 300 : 0)); last = at; Q.push([at, JSON.stringify({ f: 'hum1', q: ++q, b: [m] })]); }, run() { while (Q.length && Q[0][0] <= vt) netIn(JSON.parse(Q.shift()[1])); } }; };
    const body = (px, py) => Object.assign(x('gouBody')([px, py]), { inv: 0 }), step = () => { vt += F; x('gouFrame')(); cancelAnimationFrame(x('gou').raf); };
    const mk = b => { const m = x('gouMsg')('hum1', b, null); try { x('gouStamp')(m, b, vt); } catch {} return m; }; // 旧版没有 gouStamp
    let tkA = 0, tkB = 0, wait = null; const tick = (b, N, gap) => { if (vt - tkA >= 50) { tkA = vt; wait = mk(b); } if (wait && vt - tkB >= gap - 1) { tkB = vt; N.put(wait); wait = null; } }; // 跟真的一样：每 50 毫秒算一次，排队只留最新那条
    const clean = () => { g.hooks = []; g.fx = []; g.stop = 0; Object.assign(g.me, { x: 200, y: 200, hp: 100, stun: 0, pull: null, wind: null, hcd: 0, inv: 0 }); g.pos.hum1 = body(700, 550); g.pos.hum2 = body(1300, 1000); };
    window.__walk = (gap, lat, stall, ex) => { try { Object.assign(x('GOU_EX'), ex); } catch {} sd = 11; clean(); tkA = tkB = vt; wait = null; const N = net(lat, stall), b = body(300, 550), P = g.pos.hum1; let dir = 0, turn = 0; const vs = [], es = [], tr = []; let px = null, py = 0, freeze = 0, jump = 0, back = 0, n = 0;
      for (let k = 0; k < 60 * 24; k++) { if (vt > turn) { turn = vt + 700 + rnd() * 900; dir = Math.atan2(550 - b.y, 700 - b.x) + (rnd() - 0.5) * 2.4; } b.x += Math.cos(dir) * 270 / 60; b.y += Math.sin(dir) * 270 / 60; b.face = dir; tr.push([b.x, b.y, dir]);
        tick(b, N, gap); N.run(); step();
        const o = tr[tr.length - 1 - Math.round(lat / F)]; if (k < 90) { px = P.x; py = P.y; continue; } const vx = (P.x - px) * 60, vy = (P.y - py) * 60, v = Math.hypot(vx, vy); px = P.x; py = P.y; n++; if (v < 60) freeze++; if (v > 560) jump++; if (vx * Math.cos(o[2]) + vy * Math.sin(o[2]) < -30) back++; vs.push(v); es.push(Math.hypot(P.x - o[0], P.y - o[1])); }
      const m = vs.reduce((a, q) => a + q, 0) / n, s = es.slice().sort((a, q) => a - q); return { stopPct: +(100 * freeze / n).toFixed(1), jumpPct: +(100 * jump / n).toFixed(1), backPct: +(100 * back / n).toFixed(1), wobble: +(Math.sqrt(vs.reduce((a, q) => a + (q - m) ** 2, 0) / n) / 270).toFixed(2), errMed: Math.round(s[n >> 1]), err95: Math.round(s[Math.floor(n * 0.95)]) }; };
    window.__pull = (gap, lat, two) => { clean(); const N = net(lat, 0), b = body(640, 200), P = g.pos.hum1; Object.assign(g.me, { x: 200, y: 200, face: 0 }); P.x = 640; P.y = 200; const IN = []; for (let k = 0; k < 40; k++) { tick(b, N, gap); N.run(); step(); }
      let hit = null; { const d0 = x('p2p').conns; d0.zz = { open: true, send: p => { for (const m of p.b || []) if (m.t === 'gox') hit = m; } }; x('online').add('zz'); } x('gouHitSend')('hum1', me.id, 'h', 35, 258, 200); delete x('p2p').conns.zz; x('online').delete('zz'); IN.push([vt + lat, { ...hit }]); if (two) IN.push([vt + lat, { t: 'gox', to: 'hum1', by: 'hum2', k: 'p', d: 8, x: 0, y: 0, z: (hit.z || 0) + 7 }]); let min = 1e9, back = 0, hp = 0, landed = 0; const h0 = P.hp;
      for (let k = 0; k < 110; k++) { while (IN.length && IN[0][0] <= vt) x('gouHurt')(b, IN.shift()[1]); x('gouTick')(b, F / 1000); tick(b, N, gap); N.run(); step(); const d = Math.hypot(P.x - 200, P.y - 200); if (d < min) min = d; if (min < 90) { landed = landed || k; back = Math.max(back, d - min); } hp = Math.max(hp, P.hp - h0); }
      return { stuck: P.pz == null ? 0 : 1, landMs: Math.round(landed * F), back: Math.round(back), hpUp: hp, end: Math.round(Math.hypot(P.x - 200, P.y - 200)), his: Math.round(Math.hypot(b.x - 200, b.y - 200)) }; };
  });
  if (PART === 'tune') { for (const ex of [{}, { C: 1e9 }, { C: 240 }, { C: 240, R2: 9 }]) { const d = await X(() => ({ ...window.__party.x('GOU_EX') })); for (const a of [[50, 30, 0], [50, 150, 0.05], [430, 150, 0.05]]) console.log(JSON.stringify(ex), a.join(), JSON.stringify(await X(a => window.__walk(...a), [...a, { ...d, ...ex }]))); } }
  if (part('walk')) for (const [nm, gap, lat, st, lim] of [['直连、网络好', 50, 30, 0, { w: 0.3, j: 1, s: 4 }], ['直连、延迟 150 + 常常卡', 50, 150, 0.05, { w: 0.62, j: 4, s: 14 }], ['经服务器（6 个人，0.43 秒一条）、延迟 150', 430, 150, 0.05, { w: 0.62, j: 4, s: 14 }]]) { const r = await X(a => window.__walk(...a), [gap, lat, st]); say(nm + '：别人走路是顺的，不会一顿一顿、不会冲过头', r.wobble <= lim.w && r.jumpPct <= lim.j && r.stopPct <= lim.s, JSON.stringify(r)); }
  if (part('pull')) for (const [nm, gap, lat] of [['直连、延迟 40', 50, 40], ['直连、延迟 150', 50, 150], ['直连、延迟 250', 50, 250], ['经服务器、延迟 150', 430, 150]]) { const r = await X(a => window.__pull(...a), [gap, lat]); say(nm + '：我勾到的人拉到面前就留在面前，不会弹回去', r.back < 25 && r.hpUp <= 0 && r.end < 80, JSON.stringify(r)); }
  if (part('pull')) { const r = await X(() => window.__pull(50, 150, 1)); say('两个人同时打他：听得到他收到了，不会卡在原地等', !r.stuck && r.back < 25 && r.end < 80, JSON.stringify(r)); }
  console.log('BAD', bad, 'ERRORS', JSON.stringify(await done([])));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ERR FAIL', e); process.exit(1); });
