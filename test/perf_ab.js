// 新旧两版同一时间轮流量（一人 25 格，来回很多次），电脑忙不忙两边一样：NEW=新.html OLD=旧.html GPU=1 [MAP=] [MODE=duel] node test/perf_ab.js x [land]
const fresh = html => { process.env.HTML = html; delete require.cache[require.resolve('./lib')]; return require('./lib'); };
const setup = async (L) => { const { boot, client, sleep, done } = L;
  const LAND = process.argv[3] === 'land', V = LAND ? { width: 844, height: 390 } : { width: 390, height: 760 };
  await boot({ lat: 5 }); const c = await client('Jia'), cdp = await c.page.context().newCDPSession(c.page), until = async (f, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await sleep(60); } throw Error('setup too slow: ' + f); };
  await cdp.send('Emulation.setDeviceMetricsOverride', { ...V, deviceScaleFactor: 3, mobile: true });
  const seed = n => c.ev(n => { let sd = n; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; }, n); // 人物、钩子、出生点都是随机的：一开始就固定
  await c.ev(() => window.__party.lobby.setChar(window.__party.x('CHARS')[0]));
  await c.ev(() => window.__party.lobby.pickGame('hook')); await until(async () => (await c.st()).game === 'hook'); await sleep(300); const MAP = process.env.MAP || 'forest'; if (process.env.MODE === 'duel') { await c.ev(m => { window.__party.lobby.opt('hook', 'mode', 'duel'); window.__party.lobby.opt('hook', 'map', m); }, MAP); await sleep(500); } /* MODE=duel MAP=my：单挑赛 4 格、借地图的样子（旧版没有样子 = 平地） */ else { await c.ev(m => window.__party.lobby.opt('hook', 'map', m), MAP); await until(() => c.has('[data-opt="hook:map:' + MAP + '"].on')); }
  for (let i = 1; i <= 7; i++) { await seed(1000 + i * 77); await c.ev(() => window.__party.lobby.bot()); await until(async () => (await c.st()).players.length === i + 1); }
  await seed(4242); await c.ev(() => { const G = window.__party.x('GOU'); G.R_TIME = 900; G.SLOW = 1e9; G.IT_FIRST = G.EG_FIRST = 1e9; window.__party.lobby.start(); }); await until(() => c.has('[data-gouhero="tie"]')); await sleep(300);
  await c.ev(() => window.__party.x('gouPickHero')('tie')); await until(async () => (await c.st()).g.ph === 'play'); await until(() => c.ev(() => window.__party.x('gouLive')() && !!window.__party.x('gou').r3)); await sleep(1500);
  if (process.env.LEAD) await c.ev(() => window.__party.save(st => { st.g.ko = { [st.g.ids[1]]: 2 }; })); // 有人领先：徽章一起量
  await c.ev(() => { // 停掉自己的循环，换假时钟
    const g = window.__party.x('gou'), real = performance.now.bind(performance); g.key; cancelAnimationFrame(g.raf); let vt = 1e6, sd = 7; performance.now = () => vt; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const R = g.r3.renderer, rr = R.render.bind(R), frame = window.__party.x('gouFrame'), G = window.__party.x('gouG')(), P = window.__P = { ms: [], gl: [], calls: 0, tris: 0, n: 0 }; let glt = 0; R.render = (a, b) => { const s = real(); rr(a, b); glt = real() - s; P.calls += R.info.render.calls; P.tris += R.info.render.triangles; };
    G.ids.forEach((id, i) => { const b = id === window.__party.me.id ? g.me : g.bots[id]; Object.assign(b, { x: 700 + Math.cos(i * 0.785) * 330, y: 550 + Math.sin(i * 0.785) * 330, hp: 100, vx: 0, vy: 0, face: 0, think: 0, hcd: 1, pcd: 0.5, fcd: 2, ccd: 5, stun: 0, pull: null, wind: null, eat: null, inv: 0, spd: 0, sh: 0, shT: 0, cl: 0, hitT: 0, tgt: null }); }); g.hooks = []; g.fx = [];
    window.__run = n => { const g = window.__party.x('gou'); for (let i = 0; i < n; i++) { cancelAnimationFrame(g.raf); vt += 1000 / 60; const k = P.n++; g.joy = { x: Math.cos(k / 40), y: Math.sin(k / 53) }; g.me.hp = 100; for (const b of Object.values(g.bots)) b.hp = 100; g.G0 = g.G0 || window.__party.x('gouG')().ids.slice(); g.G0.forEach((id, i) => { const b = id === window.__party.me.id ? g.me : g.bots[id], q = i * 0.785 + k / 240; if (b) { b.x = 700 + Math.cos(q) * 230; b.y = 550 + Math.sin(q) * 230; b.pull = null; } }); const s = real(); frame(); P.ms.push(real() - s); P.gl.push(glt); } };
  });
  await c.ev(() => window.__run(60)); return { c, done }; };
(async () => {
  const A = []; for (const w of ['OLD', 'NEW']) { const h = process.env[w], L = fresh(h); process.env.HTML = h; A.push({ w, ...(await setup(L)), ms: [], gl: [], ov: [] }); }
  const N = +(process.env.N || 60); for (let i = 0; i < N; i++) for (const a of i % 2 ? A : A.slice().reverse()) { const r = await a.c.ev(() => { const P = window.__P; P.ms = []; P.gl = []; P.calls = P.tris = 0; window.__run(25); return [P.ms, P.gl, P.calls, P.tris]; }); a.ms.push(...r[0]); a.gl.push(...r[1]); a.calls = (a.calls || 0) + r[2]; a.tris = (a.tris || 0) + r[3]; }
  const q = (a, k) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * k)].toFixed(2); for (const a of A) { console.log(a.w, 'frames', a.ms.length, 'ms p10', q(a.ms, 0.1), 'p25', q(a.ms, 0.25), 'median', q(a.ms, 0.5), 'p90', q(a.ms, 0.9), 'p99', q(a.ms, 0.99), 'mean', (a.ms.reduce((x, y) => x + y) / a.ms.length).toFixed(2), '| gl median', q(a.gl, 0.5), '| draws', (a.calls / a.ms.length).toFixed(1), 'tris', Math.round(a.tris / a.ms.length)); await a.done(); }
  process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
