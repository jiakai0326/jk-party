// 👑 玩到一半房主整支手机不见了（关 app、锁屏、没网）：新房主要从大家看到的地方接下去，电脑也要有人控制。
// 纯 node，不开浏览器（test/lib_room.js：几部手机跑整份真的 app，假的服务器和时间）。旧版：电脑站着不动，合作游戏从头开。
// node test/t_host.js [游戏…]    HOST_SRC=旧的 src 资料夹：换来跑旧版看它红
const { world } = require('./lib_room'); let bad = 0; const only = process.argv.slice(2), src = process.env.HOST_SRC;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
// 画面照真的画（html 不看），requestAnimationFrame 用假的时钟
const real = p => { p.w.URL = { createObjectURL: () => 'blob:x', revokeObjectURL() {} }; p.w.requestAnimationFrame = f => p.w.setTimeout(() => f(p.w.performance.now()), 40); p.w.cancelAnimationFrame = n => p.w.clearTimeout(n);
  p.x(`render = () => { if (ui.page || !S) return; V = viewFor(me.id); const on = V.phase === 'play'; for (const [k, g] of Object.entries(GAMES)) if (g.stop && !(on && k === V.game)) g.stop(); if (on) { const r = GAMES[V.game].render(V); if (r.html !== lastHTML) { lastHTML = r.html; if (r.bind) r.bind(); } } statRec(V); }`); };
// t = 房主算、送给大家的那种讯息；v = 从里面读出「走到哪里」（数字，越大越后面；没有 = 只看有没有送）；n = 几个电脑；set = 开局后改房间
const G = {
  brawl: { t: 'bm', bot: 1, n: 1 }, blast: { t: 'bM', n: 1 }, flap: { t: 'fb', n: 3, pre: 7000 },
  tug: { t: 'tg', n: 2, set: 'g.dur = 60', v: (m, st) => Math.min(...st.g.ids.filter(i => i.startsWith('bot')).map(i => m.n[i] ?? 1e9)) },
  slope: { t: 'sl', bot: 1, n: 1, v: m => m.z, pre: 7000, out: (m, st) => (st.g.res || {})[m.id] != null },
  taxi: { t: 'tx', n: 1, v: m => m.d, set: 'g.lives = 99' }, boat: { t: 'bp', n: 2, v: m => m.d, pre: 14000, set: 'g.lives = 99' },
  tilt: { t: 'tb', n: 1, v: m => m.x + m.y, push: "co.pad = { x: 0.35, y: 0.35 }", pre: 5200 },
  snakec: { t: 'ns', n: 1, v: m => m.n, put: "co.h && (co.h.got = 3)", pre: 5000 },
  rocket: { t: 'rh', n: 1, v: m => m.a, put: "co.h && co.h.alt < 40 && (co.h.alt = 40)", pre: 5000 },
  rope: { t: 'rp', n: 1, v: m => m.k + m.f }, herd: { t: 'hs', n: 2, v: m => m.s.filter((x, i) => i % 3 === 2 && x).length, put: "co.h && co.h.s.slice(0, 3).forEach(s => { s.in = s.in || 5; s.x = 180; s.y = 48; })", pre: 6000 },
};
(async () => {
  for (const [g, c] of Object.entries(G)) { if (only.length && !only.includes(g)) continue; for (let go = 1; go <= 8; go++) {
    const k = src ? { src } : {}, W = world({ prov: 1, lat: 40 }), L = await W.room(['pa', 'pb', 'pc'], { pa: k, pb: k, pc: k }); L.forEach(real); const [h, a] = L, log = [];
    W.onSrv = (id, m) => { for (const e of (m.payload || {}).b || []) if (e && e.t === c.t && (!c.bot || String(e.id).startsWith('bot')) && (c.t !== 'tg' || Object.keys(e.n).some(i => i.startsWith('bot')))) log.push([W.now, id, e]); };
    for (let i = 0; i < c.n; i++) { h.lobby.bot(); await W.run(300); }
    await h.save(st => { st.game = g; }); await W.run(300); h.lobby.start(); await W.run(800);
    if (c.set) await h.save(st => { new Function('g', c.set)(st.g); });
    if (c.push) for (const p of L) p.x(c.push);
    if (c.put) { await W.run(3500); h.x(c.put); }
    await W.run(c.pre || 9000); const st = W.db(), last = log.filter(e => e[1] === 'pa').pop(), at = W.now; if (go < 8 && (!last || at - last[0] > 1000 || (c.out && c.out(last[2], st)))) continue; // 房主还没走，电脑就已经输了 / 这一关已经完了：没有东西可以接，再开一局
    h.dead = 1; for (const x of [...W.chans]) if (x.p === h) W.chans.delete(x); for (const x of W.chans) for (const y of x.hs) if (y.type === 'presence') y.cb(); // 整支手机不见了
    const took = await W.until(() => W.db().hostId !== 'pa', 20000), t1 = W.now; await W.run(3000); const nw = log.filter(e => e[1] === W.db().hostId && e[0] >= at);
    say(`${g}: somebody else is host within 15 s`, took && t1 - at < 15000, ((t1 - at) / 1000).toFixed(1) + ' s');
    say(`${g}: the new host runs it (${c.t})`, !!last && nw.length >= (c.v ? 1 : 5), `old ${log.filter(e => e[1] === 'pa').length}, new ${nw.length}`);
    if (c.v) { const x = last ? c.v(last[2], st) : NaN, y = nw[0] ? c.v(nw[0][2], st) : NaN; say(`${g}: goes on from where everybody was, not from the start`, x > 0 && y >= x - 1, `${(+x).toFixed(2)} -> ${(+y).toFixed(2)}`); }
    say(`${g}: no errors`, !W.err.length, W.err.slice(0, 2).join(' ## ')); break;
  } }
  if (!only.length || only.includes('back')) for (const g of ['brawl', 'blast', 'taxi', 'rope']) { // 房主断网 30 秒，有人接手了他才回来：只可以有一个房主，不可以把旧的盖上去
    const c = G[g], k = src ? { src } : {}, W = world({ prov: 1, lat: 40 }), L = await W.room(['pa', 'pb', 'pc'], { pa: k, pb: k, pc: k }); L.forEach(real); const [h, a, b] = L, log = []; W.onSrv = (id, m) => { for (const e of (m.payload || {}).b || []) if (e && e.t === c.t && (!c.bot || String(e.id).startsWith('bot'))) log.push([W.now, id, e]); };
    for (let i = 0; i < c.n; i++) { h.lobby.bot(); await W.run(300); }
    await h.save(st => { st.game = g; }); await W.run(300); h.lobby.start(); await W.run(6000); W.cut('pa', 30000); const t0 = W.now; await W.run(29900); const ver = W.rooms[W.code].ver, mid = W.db().hostId; await W.run(5000); const t1 = W.now; await W.run(5000);
    say(`back ${g}: one host only, and the old one listens`, mid !== 'pa' && W.db().hostId === mid && L.every(p => p.st().hostId === mid) && h.x('role') === 'guest', L.map(p => p.x('role')).join(' '));
    say(`back ${g}: the old host does not send his old copy any more, the room does not go back`, !log.some(e => e[1] === 'pa' && e[0] > t1) && W.rooms[W.code].ver >= ver && L.every(p => p.st().g.seed === W.db().g.seed), `old host sent ${log.filter(e => e[1] === 'pa' && e[0] > t0 + 30000).length}`);
    say(`back ${g}: no errors`, !W.err.length, W.err.slice(0, 2).join(' ## '));
  }
  if (!only.length || only.includes('reload')) for (const g of ['taxi', 'boat', 'rope', 'rocket']) { // 房主自己重开网页，几秒就回来（没有换人）：他从自己手机记着的地方接下去
    const c = G[g], k = src ? { src } : {}, W = world({ prov: 1, lat: 40 }), L = await W.room(['pa', 'pb', 'pc'], { pa: k, pb: k, pc: k }); L.forEach(real); const [h] = L, log = []; W.onSrv = (id, m) => { for (const e of (m.payload || {}).b || []) if (e && e.t === c.t && id === 'pa') log.push(e); };
    h.lobby.bot(); await W.run(300); await h.save(st => { st.game = g; }); await W.run(300); h.lobby.start(); if (c.set) { await W.run(800); await h.save(st => { new Function('g', c.set)(st.g); }); } /* 跟上面一样给够命，不然重开之前车就撞完了，没有东西可以接 */ if (c.put) { await W.run(4500); h.x(c.put); } await W.run(c.pre || 9000); const x = c.v(log[log.length - 1]), n = log.length; const p = await W.phone('pa', k); real(p); p.x('joinRoom')(W.code); await W.run(4000); const y = log[n] ? c.v(log[n]) : NaN;
    say(`reload ${g}: the host reloads the page, the team goes on from (nearly) the same place`, W.db().hostId === 'pa' && x > 0 && y >= x - 3, `${(+x).toFixed(2)} -> ${(+y).toFixed(2)}`); say(`reload ${g}: no errors`, !W.err.length, W.err.slice(0, 2).join(' ## '));
  }
  if (!only.length || only.includes('two')) for (const gap of [0, 20, 90]) { // 两个人差不多同时变房主：只有一个存得进去，另一个听他的
    const k = src ? { src } : {}, W = world({ prov: 1, lat: 40 }), L = await W.room(['pa', 'pb', 'pc'], { pa: k, pb: k, pc: k }); L.forEach(real); const [h, a, b] = L; await h.save(st => { st.game = 'taxi'; }); h.lobby.start(); await W.run(5000); h.dead = 1; for (const x of [...W.chans]) if (x.p === h) W.chans.delete(x);
    const take = p => p.x("(old => save(st => { if (st.hostId !== old) return false; st.hostId = me.id; st.hostReq = null; }))")('pa'); let ok = []; take(a).then(r => ok.push(r)); await W.run(gap); take(b).then(r => ok.push(r)); await W.run(4000);
    say(`two take over ${gap} ms apart: one host, everybody agrees`, [a, b].filter(p => p.x('role') === 'host').length === 1 && a.st().hostId === W.db().hostId && b.st().hostId === W.db().hostId && a.x('ver') === b.x('ver'), JSON.stringify([ok, W.db().hostId]));
  }
  console.log(bad ? `FAIL ${bad}` : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
