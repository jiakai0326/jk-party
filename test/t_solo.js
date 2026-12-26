// 自己跟电脑玩：房间里没有别人，位置就不送（省电）；有人进来，他马上看得到大家在动。node test/t_solo.js
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x == null ? '' : JSON.stringify(x)); };
const until = async (f, ms = 30000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(80); } return v; };
const SPY = () => { window.__sent = {}; const f = window.fetch.bind(window); window.fetch = (u, o) => { try { if (o && typeof o.body === 'string') for (const m of o.body.matchAll(/"t":"(\w+)"/g)) window.__sent[m[1]] = (window.__sent[m[1]] || 0) + 1; } catch {} return f(u, o); }; };
(async () => {
  await boot({ lat: 10 }); const a = await client('家凯', { init: SPY }), X = (c, f, z) => c.ev(f, z), code = (await a.st()).code;
  await X(a, () => window.__party.save(st => { st.game = 'hook'; st.opts.hook = { mode: 'ffa', map: 'plaza' }; for (let i = 0; i < 3; i++) st.players.push({ id: 'bot' + i, name: '电脑' + i, bot: true, chips: 100 }); })); await sleep(500);
  await X(a, () => { const G = window.__party.x('GOU'); G.R_TIME = 9000; G.SLOW = 1e9; window.__party.lobby.start(); }); await until(() => X(a, () => !!document.querySelector('[data-gouhero]')));
  await X(a, () => { window.__party.x('gouPickHero')('tie'); window.__party.save(st => { st.g.ph = 'play'; st.g.t0 = Date.now(); }); }); await until(() => X(a, () => window.__party.x('gouLive')())); await sleep(1500);
  const walk = () => X(a, () => { clearInterval(window.__w); let k = 0; window.__w = setInterval(() => { const g = window.__party.x('gou'); if (g) { k += 0.1; g.joy = { x: Math.cos(k), y: Math.sin(k) }; for (const id in g.bots) g.bots[id].hp = 100; g.me.hp = 100; } }, 100); }); await walk();
  await X(a, () => { window.__sent = {}; }); const p0 = await X(a, () => { const m = window.__party.x('gou').me; return [m.x, m.y]; }); await sleep(3000); const s1 = await X(a, () => window.__sent), p1 = await X(a, () => { const m = window.__party.x('gou').me; return [m.x, m.y]; });
  say('自己一个人：位置一包都不送', !s1.gom, s1); say('自己照样会动', Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 5, [p0, p1]);
  const aid = await X(a, () => window.__party.me.id), b = await client('小明', { room: code }), t0 = Date.now(); const got = await until(() => X(b, aid => { const g = window.__party.x('gou'), p = g && g.pos[aid]; if (!p || p.tx == null) return 0; const k = p.tx + ',' + p.ty; if (!window.__k0) { window.__k0 = k; return 0; } return window.__k0 !== k ? 1 : 0; }, aid), 15000);
  say('有人进来：他看得到我在动', !!got, { 毫秒: Date.now() - t0 }); await sleep(1500); const s2 = await X(a, () => window.__sent.gom || 0); say('有人在的时候位置照样送', s2 > 3, s2);
  const e = await done([a, b]); console.log('ERRORS', JSON.stringify(e || [])); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || (e && e.length) ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
