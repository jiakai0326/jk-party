// 🏎️ 漂移小车：几部手机、200 毫秒延迟的坏情况（2026-12-25 加）。每一项以前都真的会错。
//   reload：跑到一半重新整理 / 房主重新整理 / 晚来的人当房主；finish：冲线那一下刚好断网；rank：冲线的一瞬间名次。  node test/t_kart_qa.js [reload|finish|rank]
const { boot, client, sleep, done } = require('./lib');
const only = process.argv[2], want = k => !only || only === k; let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : typeof x === 'string' ? x : JSON.stringify(x)); if (!ok) bad++; };
const until = async (f, ms = 8000, step = 100) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(step); } return v; };
const id = c => c.ev(() => window.__party.me.id), init = () => { window.__katNo3d = 1; }; // 只测规则，不用 3D
const info = c => c.ev(() => { const P = window.__party, k = P.x('kat'), G = P.x('katG')(); return k && G && { el: +P.x('katEl')(G).toFixed(2), N: k.T.N, me: k.me && { tot: Math.round(k.me.tot), lap: k.me.lapN, fin: k.me.fin }, bots: Object.fromEntries(Object.values(k.bots).map(b => [b.id, Math.round(b.tot)])), pos: Object.fromEntries(Object.values(k.pos).map(b => [b.id, Math.round(b.tot)])), rk: k.rk, ph: G.ph, fin: G.fin || {}, rank: G.rank || null }; });
const cars = (c, o) => c.ev(o => { const P = window.__party, k = P.x('kat'); if (o.hold != null) k.botsOff = k.botsHold = o.hold; if (o.auto != null) k.autoMe = o.auto; const at = (m, [lap, f]) => { P.x('katPut')(m, Math.round(f * k.T.N), 0, 20); m.tot = lap * k.T.N + m.pr; m.lapN = lap; Object.assign(m, { sp: 0, inv: 0, sn: 0 }); }; if (o.me) at(k.me, o.me); if (o.bots) Object.values(k.bots).forEach((b, i) => at(b, [o.bots[0], o.bots[1] - i * 0.03])); }, o);
const race = async (n, o = {}) => { const h = await client('房主', { init }), code = (await h.st()).code, L = [h]; for (let i = 1; i < n; i++) L.push(await client('朋友' + i, { room: code, init })); await until(async () => (await h.st()).players.length === n);
  await h.ev(o => { const d = window.__party.GAMES.kart.defaults; Object.assign(d, { trk: 0, laps: 2 }, o); window.__party.lobby.pickGame('kart'); }, o); await sleep(500); await h.ev(() => window.__party.lobby.start()); for (const c of L) await until(() => info(c)); return { L, code }; };
const close = async L => { for (const c of L) await c.page.context().close(); };
const reload = async c => { await c.page.reload(); await until(async () => (await info(c)), 15000); };
(async () => {
  await boot({ lat: 200 });
  if (want('reload')) {
    const { L: [h, g], code } = await race(2), H = await id(h), A = await id(g); await until(async () => (await info(h)).el > 0.3, 9000);
    await cars(h, { hold: 1, me: [0, 0.3], bots: [0, 0.6] }); await cars(g, { me: [1, 0.5] }); await h.ev(() => { window.__party.x('kat').me.v = 0; }); await sleep(3500);
    const b0 = await info(g); await reload(g); await sleep(1500); const b1 = await info(g), h1 = await info(h);
    say('guest reloads mid-race: the race clock goes on (same as the host)', Math.abs(b1.el - h1.el) < 2.5, { guest: b1.el, host: h1.el });
    say('…and he is back where he was (lap 2), not on the grid', b1.me.lap === 1 && b1.me.tot > b0.me.tot - 80, { before: b0.me, after: b1.me });
    const c0 = await info(h); await reload(h); await cars(h, { hold: 1 }).catch(() => {}); await sleep(1500); const c1 = await info(h), g1 = await info(g);
    say('host reloads: still the same clock', Math.abs(c1.el - g1.el) < 2.5, { host: c1.el, guest: g1.el });
    say('…his own car is back where it was', c1.me.tot > c0.me.tot - 80, { before: c0.me.tot, after: c1.me.tot });
    const ids = Object.keys(c0.bots), all = { ...c1.pos, ...c1.bots }; say('…the computers are back where they were', ids.length === 4 && ids.every(k => all[k] > c0.bots[k] - 80), { before: c0.bots, after: all });
    // 晚来的人：看得到，之后房主走了轮到他，时间不可以从头算
    const w = await client('晚来的', { room: code, init }); await until(() => info(w)); await sleep(2500); const w1 = await info(w), h2 = await info(h);
    say('someone who joins late has the same race clock', Math.abs(w1.el - h2.el) < 2.5, { late: w1.el, host: h2.el }); say('…and only watches', !w1.me);
    await close([h, g, w]);
  }
  if (want('finish')) {
    const { L: [h, g] } = await race(2), A = await id(g); await until(async () => (await info(h)).el > 0.3, 9000);
    await cars(h, { hold: 1, me: [0, 0.3], bots: [0, 0.2] }); await cars(g, { auto: 1, me: [1, 0.96] }); await h.ev(() => { window.__party.x('kat').me.v = 0; });
    await g.page.context().setOffline(true); const f = await until(async () => { const i = await info(g); return i.me.fin && i; }, 9000); say('crossed the line while the network is gone', !!f, f && f.me);
    await sleep(13000); await g.page.context().setOffline(false); await g.ev(() => document.dispatchEvent(new Event('visibilitychange')));
    const ok = await until(async () => { const i = await info(h); return i.fin[A] && i; }, 15000);
    say('network back: his time is saved on every phone', !!ok && ok.fin[A] === f.me.fin, { fin: (await info(h)).fin, mine: f && f.me.fin });
    await close([h, g]);
  }
  if (want('rank')) {
    const { L: [h, g] } = await race(2), H = await id(h), A = await id(g); await until(async () => (await info(h)).el > 0.3, 9000);
    await cars(h, { hold: 1, auto: 1, bots: [0, 0.2], me: [1, 0.96] }); await cars(g, { auto: 0, me: [1, 0.5] }); await until(async () => (await info(g)).fin[H], 9000);
    await h.ev(() => { window.__rk = new Set(); setInterval(() => { const k = window.__party.x('kat'); if (k) window.__rk.add(k.rk[0]); }, 20); }); await cars(g, { auto: 1, me: [1, 0.96] });
    await until(async () => (await info(h)).ph === 'over', 12000); await sleep(600); const a = await info(h), b = await info(g), seen = await h.ev(() => [...window.__rk]);
    say('host finished first, friend second: the friend is never shown first, not even for a moment', seen.length === 1 && seen[0] === H, seen);
    say('both phones: same order, same times, same winner', JSON.stringify(a.rank) === JSON.stringify(b.rank) && JSON.stringify(a.fin) === JSON.stringify(b.fin) && a.rank[0] === H && a.rank[1] === A, a.rank);
    await h.ev(() => window.__party.lobby.start()); await until(async () => (await info(h)).ph === 'play' && (await info(g)).ph === 'play'); await sleep(800); const c = await info(h), d = await info(g);
    say('second race: nothing left over (clock, laps, times)', [c, d].every(i => i.el < 0 && i.me.lap === 0 && i.me.tot < 0 && !i.me.fin && !Object.keys(i.fin).length && !i.rank), [c.el, d.el, c.me, d.me]);
    await close([h, g]);
  }
  const e = (await done([])).filter(x => !/Failed to fetch|ERR_/.test(x)); console.log('ERRORS', JSON.stringify(e)); console.log(bad || e.length ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
