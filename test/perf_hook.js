// 勾勾乐一格要花多少：8 个人（1 真 + 7 电脑）、草丛森林、直屏三倍屏。时钟换成假的（每格刚好 16.7 毫秒）、随机数固定，连续算 420 格：新旧版打的是同一场，电脑忙不忙都比得准
// GPU=1 node test/perf_hook.js [标签] [land]
const { boot, client, sleep, done } = require('./lib');
(async () => {
  const TAG = process.argv[2] || '', LAND = process.argv[3] === 'land', V = LAND ? { width: 844, height: 390 } : { width: 390, height: 760 };
  await boot({ lat: 5 }); const c = await client('Jia'), cdp = await c.page.context().newCDPSession(c.page), until = async (f, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await sleep(60); } throw Error('setup too slow: ' + f); };
  await cdp.send('Emulation.setDeviceMetricsOverride', { ...V, deviceScaleFactor: 3, mobile: true });
  await c.ev(() => window.__party.lobby.pickGame('hook')); await until(async () => (await c.st()).game === 'hook'); await sleep(300); await c.ev(() => window.__party.lobby.opt('hook', 'map', 'forest')); await until(() => c.has('[data-opt="hook:map:forest"].on'));
  for (let i = 1; i <= 7; i++) { await c.ev(() => window.__party.lobby.bot()); await until(async () => (await c.st()).players.length === i + 1); }
  await c.ev(() => { const G = window.__party.x('GOU'); G.R_TIME = 900; G.SLOW = 1e9; G.IT_FIRST = G.EG_FIRST = 1e9; window.__party.lobby.start(); }); await until(() => c.has('[data-gouhero="tie"]')); await sleep(300);
  await c.ev(() => window.__party.x('gouPickHero')('tie')); await until(async () => (await c.st()).g.ph === 'play'); await until(() => c.ev(() => window.__party.x('gouLive')() && !!window.__party.x('gou').r3)); await sleep(1500);
  await c.ev(() => { // 停掉自己的循环，换假时钟
    const g = window.__party.x('gou'), real = performance.now.bind(performance); g.key; cancelAnimationFrame(g.raf); let vt = real(), sd = 7; performance.now = () => vt; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const R = g.r3.renderer, rr = R.render.bind(R), frame = window.__party.x('gouFrame'), G = window.__party.x('gouG')(), P = window.__P = { ms: [], gl: [], calls: 0, tris: 0, n: 0 }; let glt = 0; R.render = (a, b) => { const s = real(); rr(a, b); glt = real() - s; P.calls += R.info.render.calls; P.tris += R.info.render.triangles; };
    G.ids.forEach((id, i) => { const b = id === window.__party.me.id ? g.me : g.bots[id]; Object.assign(b, { x: 700 + Math.cos(i * 0.785) * 330, y: 550 + Math.sin(i * 0.785) * 330, hp: 100 }); });
    window.__run = n => { const g = window.__party.x('gou'); for (let i = 0; i < n; i++) { cancelAnimationFrame(g.raf); vt += 1000 / 60; const k = P.n++; g.joy = { x: Math.cos(k / 40), y: Math.sin(k / 53) }; g.me.hp = 100; for (const b of Object.values(g.bots)) b.hp = 100; const s = real(); frame(); P.ms.push(real() - s); P.gl.push(glt); } };
  });
  await c.ev(() => { window.__run(60); const P = window.__P; P.ms = []; P.gl = []; P.calls = P.tris = 0; }); // 先热身
  for (let i = 0; i < 12; i++) await c.ev(() => window.__run(25));
  const r = await c.ev(() => { const P = window.__P, g = window.__party.x('gou'), n = P.ms.length, q = (a, k) => +a.slice().sort((x, y) => x - y)[Math.floor(n * k)].toFixed(2), d = g.r3.renderer.domElement; return { people: window.__party.state().g.ids.length, map: window.__party.state().g.map, frames: n, medMs: q(P.ms, 0.5), p25Ms: q(P.ms, 0.25), medGlMs: q(P.gl, 0.5), calls: +(P.calls / n).toFixed(1), tris: Math.round(P.tris / n), px3d: d.width + 'x' + d.height, px2d: g.canvas.width + 'x' + g.canvas.height }; });
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); for (let i = 0; i < 4; i++) await c.ev(() => window.__run(15)); const hp = (await cdp.send('HeapProfiler.stopSampling')).profile, by = {}; let all = 0;
  (function w(n) { const k = n.callFrame.functionName || 'anon:' + n.callFrame.lineNumber; by[k] = (by[k] || 0) + n.selfSize; all += n.selfSize; n.children.forEach(w); })(hp.head); r.kBnew = +(all / 60 / 1024).toFixed(1); r.alloc = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + ' ' + (v / 60 / 1024).toFixed(1)).join(' | ');
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); for (let i = 0; i < 4; i++) await c.ev(() => window.__run(15)); const pf = (await cdp.send('Profiler.stop')).profile, self = {}, id = Object.fromEntries(pf.nodes.map(n => [n.id, n])); pf.samples.forEach(s => { const f = id[s].callFrame, k = f.functionName || 'anon:' + f.lineNumber; if (k !== '(idle)') self[k] = (self[k] || 0) + 1; }); const tot = Object.values(self).reduce((a, b) => a + b, 0);
  r.cpu = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => k + ' ' + (v / tot * 100).toFixed(1)).join(' | ');
  console.log(TAG, LAND ? 'land' : 'port', JSON.stringify(r)); await c.shot('perf_' + TAG + (LAND ? '_land' : '')); console.log('ERRORS', await done([]));
})().catch(e => { console.error('ERR', e); process.exit(1); });
