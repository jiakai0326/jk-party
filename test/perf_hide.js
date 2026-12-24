// 躲猫猫一格要花多少：跟 perf_hook.js 同一个量法（8 个人、直屏三倍屏、假时钟每格 16.7 毫秒、随机数固定），可以直接跟勾勾乐比
// GPU=1 node test/perf_hide.js <house|market> [land] [hide|seek]      （hide = 我躲着；seek = 我在抓）
const { boot, client, sleep, done } = require('./lib');
(async () => {
  const [, , MAP = 'house', o = '', WHO = 'hide'] = process.argv, LAND = o === 'land', V = LAND ? { width: 844, height: 390 } : { width: 390, height: 760 };
  await boot({ lat: 5 }); const c = await client('Jia'), cdp = await c.page.context().newCDPSession(c.page), until = async (f, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await sleep(60); } throw Error('setup too slow: ' + f); };
  await cdp.send('Emulation.setDeviceMetricsOverride', { ...V, deviceScaleFactor: 3, mobile: true });
  await c.ev(q => { if (q) window.__wkQ = q; }, process.env.Q || ''); await c.ev(() => window.__party.lobby.setChar(window.__party.x('CHARS')[0])); await c.ev(() => window.__party.lobby.pickGame('hide')); await until(async () => (await c.st()).game === 'hide'); await sleep(300);
  await c.ev(m => { let sd = 4242; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; Object.assign(window.__party.GAMES.hide.defaults, { map: m, n: 2, T: 150, fill: 8, diff: 1 }); window.__party.lobby.start(); }, MAP);
  await until(() => c.ev(() => { const h = window.__party.x('hid'); return !!(h && h.r3 && h.r3.world && h.pk); })); await sleep(1500);
  await c.ev(who => { // 停掉自己的循环，换假时钟
    const P0 = window.__party, h = P0.x('hid'), real = performance.now.bind(performance); cancelAnimationFrame(h.raf); let vt = real(), sd = 7; performance.now = () => vt; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; h.last = vt; h.auto = 1;
    if (who === 'seek') { const g = P0.x('hidG')(), id = g.ids.findIndex(x => g.sk[0].includes(x)), k = g.sk[0].indexOf(g.ids[id]); g.sk[0][k] = P0.me.id; }
    const R = h.r3.renderer, rr = R.render.bind(R), frame = P0.x('hidFrame'), P = window.__P = { ms: [], gl: [], calls: 0, tris: 0 }; let glt = 0; R.render = (a, b) => { const s = real(); rr(a, b); glt = real() - s; P.calls += R.info.render.calls; P.tris += R.info.render.triangles; };
    window.__run = n => { for (let i = 0; i < n; i++) { cancelAnimationFrame(h.raf); vt += 1000 / 60; const s = real(); frame(); P.ms.push(real() - s); P.gl.push(glt); } };
  }, WHO);
  for (let i = 0; i < 200 && !(await c.ev(() => window.__party.x('hid').pk.endsWith('seek'))); i++) await c.ev(() => window.__run(20)); for (let i = 0; i < 15; i++) await c.ev(() => window.__run(20)); // 躲完 + 热身 5 秒
  await c.ev(() => { const P = window.__P; P.ms = []; P.gl = []; P.calls = P.tris = 0; }); for (let i = 0; i < 17; i++) await c.ev(() => window.__run(25));
  const r = await c.ev(() => { const P = window.__P, g = window.__party.x('hid'), n = P.ms.length, q = (a, k) => +a.slice().sort((x, y) => x - y)[Math.floor(n * k)].toFixed(2), d = g.r3.renderer.domElement; return { people: window.__party.state().g.ids.length, map: g.M.kind, q: g.r3.world.q, ph: g.pk, frames: n, medMs: q(P.ms, 0.5), p25Ms: q(P.ms, 0.25), p95Ms: q(P.ms, 0.95), maxMs: q(P.ms, 0.999), medGlMs: q(P.gl, 0.5), calls: +(P.calls / n).toFixed(1), tris: Math.round(P.tris / n), px3d: d.width + 'x' + d.height, px2d: g.canvas.width + 'x' + g.canvas.height }; });
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); for (let i = 0; i < 4; i++) await c.ev(() => window.__run(15)); const hp = (await cdp.send('HeapProfiler.stopSampling')).profile, by = {}; let all = 0;
  (function w(n) { const k = n.callFrame.functionName || 'anon:' + n.callFrame.lineNumber; by[k] = (by[k] || 0) + n.selfSize; all += n.selfSize; n.children.forEach(w); })(hp.head); r.kBnew = +(all / 60 / 1024).toFixed(1); r.alloc = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => k + ' ' + (v / 60 / 1024).toFixed(1)).join(' | ');
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); for (let i = 0; i < 12; i++) await c.ev(() => window.__run(15)); const pf = (await cdp.send('Profiler.stop')).profile, self = {}, id = Object.fromEntries(pf.nodes.map(n => [n.id, n])); pf.samples.forEach(s => { const f = id[s].callFrame, k = f.functionName || 'anon:' + f.lineNumber; if (k !== '(idle)') self[k] = (self[k] || 0) + 1; }); const tot = Object.values(self).reduce((a, b) => a + b, 0);
  r.cpu = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => k + ' ' + (v / tot * 100).toFixed(1)).join(' | ');
  console.log(MAP, WHO, LAND ? 'land' : 'port', JSON.stringify(r)); await c.shot(`perf_hide_${MAP}_${WHO}${LAND ? '_land' : ''}`); console.log('ERRORS', await done([]));
})().catch(e => { console.error('ERR', e); process.exit(1); });
