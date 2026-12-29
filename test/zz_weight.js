const { boot, client, sleep } = require('./lib');
(async () => {
  await boot({ lat: 10, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const a = await client('家凯');
  await a.ev(() => { const w = (window.__w = { f: 0, c: 0, t: 0, px: 0 }); let s = 0; const raf = window.requestAnimationFrame.bind(window), tk = () => { if (s) w.f++; s = 0; raf(tk); };
    const P = WebGL2RenderingContext.prototype, W = (k, n) => { const f = P[k]; P[k] = function (...q) { s = 1; w.c++; w.t += n(q) / 3; w.px = this.drawingBufferWidth + 'x' + this.drawingBufferHeight; return f.apply(this, q); }; }; W('drawElements', q => q[1]); W('drawArrays', q => q[2]); W('drawElementsInstanced', q => q[1] * q[4]); W('drawArraysInstanced', q => q[2] * q[3]); raf(tk); });
  for (const k of (process.env.KEYS || 'sumo,kart,hide,horde,street,plane').split(',')) {
    await a.ev(k => window.__party.lobby.pickGame(k), k); await sleep(300); await a.ev(() => window.__party.lobby.start()); 
    for (const at of [6.5, 14, 24]) { await sleep(at === 6.5 ? 6500 : at === 14 ? 4500 : 7000); const r = await a.ev(async () => { const w = window.__w, o = { ...w }, t = performance.now(); await new Promise(r => setTimeout(r, 3000)); const s = (performance.now() - t) / 1000, f = Math.max(1, w.f - o.f); return { fps: +((w.f - o.f) / s).toFixed(1), calls: Math.round((w.c - o.c) / f), tris: Math.round((w.t - o.t) / f), px: w.px }; }); console.log('WEIGHT', k, at + 's', JSON.stringify(r), await a.ev(() => { try { return window.__party.x("typeof su !== 'undefined' && su && su.r3 ? 'q=' + su.r3.W.q + ' el=' + su.w.el.toFixed(1) : ''"); } catch (e) { return String(e); } })); }
    await a.ev(() => window.__party.lobby.toLobby()); await sleep(800);
  } process.exit(0);
})().catch(e => { console.log('WEIGHT crash', e.message); process.exit(1); });
