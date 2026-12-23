// 🌡️ 降温（2026-12-24）：所有 3D 游戏共用的一份（g_cam.js 的 GFX + wk.js 的 wkAuto）。
// 看：画面倍数最高 2、网页在后台不画、慢了先降倍数 → 再降模型 / 影子 → 最后一秒 30 格、热了才掉的会回来、开麦先降一级、省电模式（永远 30 格）不乱降、30 格时整个画面一起隔一格。
// 部分：node test/t_gfx.js a（算法，喂假的帧时间）/ b（真的开勾勾乐）/ 不写 = 全部。电脑是软件画图，快慢只能看相对。
const { boot, client, sleep, done } = require('./lib');
const part = process.argv[2]; let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
(async () => {
  await boot({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await client('家凯'), until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(100); } return false; };
  say('tests: auto step-down is off unless asked', await c.ev(() => window.__party.x('gfxOn')() === false));
  await c.ev(() => { window.__gfxOn = 1; Object.defineProperty(window, 'devicePixelRatio', { value: 3, configurable: true }); }); // 当成 3 倍屏的手机
  if (part !== 'b') {
    const R = await c.ev(() => {
      const x = window.__party.x, out = {};
      const run = (flat, saved) => { // 一台新的手机
        x('wkQs = null'); if (saved) localStorage.setItem('jkWkQ', JSON.stringify(saved)); else localStorage.removeItem('jkWkQ'); window.__gfxMic = 0;
        const A = x('wkSaved')(), W = { noq: flat ? 1 : 0, q: '', quality(q) { this.q = q; return this; } }, r = { pr: 0, setPixelRatio(v) { this.pr = v; } }, log = [];
        const go = (fps, secs) => { let t = 0, v; while (t < secs) { const f = Math.min(A.half ? 30 : 60, typeof fps === 'function' ? fps(A) : fps), dt = 1 / f; v = x('wkAuto')(W, r, dt); t += dt; const k = [v, r.pr, A.half ? 30 : 60].join('/'); if (log[log.length - 1] !== k) log.push(k); if (v === '2d') break; } return v; };
        return { A, go, log, r };
      };
      { const m = run(0); m.go(12, 60); out.slowMap = m.log.join(' > '); }
      { const m = run(1); m.go(12, 60); out.slowOld = m.log.join(' > '); }
      { const m = run(0); m.go(A => A.half ? 60 : 40, 60); out.soft = m.log.join(' > '); out.softSaved = localStorage.getItem('jkWkQ'); }
      { const m = run(0); m.go(60, 70); const up = m.log.join(' > '); m.go(A => A.e <= 1 ? 35 : 60, 8); const cap1 = m.A.cap, i1 = m.A.i, n1 = m.A.need; m.go(60, 25); const i2 = m.A.i; m.go(A => A.e <= 1 ? 35 : 60, 8); const n2 = m.A.need, i3 = m.A.i; m.go(60, 30); const i4 = m.A.i; m.go(60, 30); out.heat = { up, cap1, i1, n1, i2, n2, i3, i4, i5: m.A.i, saved: JSON.parse(localStorage.getItem('jkWkQ')).i }; }
      { const m = run(1); m.go(60, 5); const p0 = m.r.pr; window.__gfxMic = 1; m.go(60, 4); const p1 = m.r.pr, q1 = m.A.q; window.__gfxMic = 0; m.go(60, 4); out.mic = { p0, p1, q1, p2: m.r.pr, cap: m.A.cap, saved: localStorage.getItem('jkWkQ') }; }
      { const m = run(0); m.go(30, 40); out.lpm = { log: m.log.join(' > '), lock: m.A.lock, i: m.A.i }; m.go(60, 10); out.lpm.unlock = m.A.lock; }
      { const m = run(0, { v: 2, i: 5, t: Date.now() }); m.go(A => A.half ? 60 : 40, 40); out.again = { log: m.log.join(' > '), i: m.A.i, cap: m.A.cap }; }
      { const m = run(0, { v: 2, i: 5, t: Date.now() }); m.go(60, 60); out.better = { log: m.log.join(' > '), i: m.A.i }; }
      { const m = run(0); window.__wkQ = 'low'; m.go(12, 20); out.fixed = m.log.join(' > ') + ' half=' + m.A.half; window.__wkQ = undefined; }
      x('wkQs = null'); localStorage.removeItem('jkWkQ'); return out;
    });
    say('slow (map game): resolution first, then detail / shadows, then 30 fps, then 2D', R.slowMap === 'medium/1.5/60 > medium/1.15/60 > low/1.25/60 > low/1.25/30 > low/1/30 > low/0.75/30 > 2d/0.75/30', R.slowMap);
    say('slow (old game, no map quality): resolution only goes down, then 30 fps', R.slowOld === 'medium/1.5/60 > medium/1.15/60 > low/1.15/30 > low/1/30 > low/0.75/30 > 2d/0.75/30', R.slowOld);
    say('cannot reach 60 (40 fps): steps down, ends locked at a steady 30', /low\/1\.25\/30$/.test(R.soft) && !/2d/.test(R.soft), R.soft + ' ' + R.softSaved);
    const H = R.heat; say('smooth phone goes up one level, never above 1.5x on a phone', /high\/1\.5\/60$/.test(H.up) && !/\/2\//.test(H.up), H.up);
    say('got slow after a minute (hot): steps down, not remembered as a weak phone', H.i1 === 2 && H.cap1 === 0 && H.saved === 1, JSON.stringify(H));
    say('cool again: steps back up; every drop makes it wait twice as long', H.i2 === 1 && H.n1 === 12 && H.n2 === 24 && H.i3 === 2 && H.i4 === 2 && H.i5 === 1, JSON.stringify(H));
    say('mic on: one step lower within seconds, back when the mic is off, nothing remembered', R.mic.p0 === 1.5 && R.mic.p1 === 1.15 && R.mic.p2 === 1.5 && R.mic.cap === 0 && !R.mic.saved, JSON.stringify(R.mic));
    say('power-saving mode (always 30 fps): quality is put back, not stepped down', R.lpm.lock === 1 && R.lpm.i <= 2 && R.lpm.unlock === 0 && !/low/.test(R.lpm.log), JSON.stringify(R.lpm));
    say('next visit: tries one level up once, comes back at once if still slow', /^low\/1\.25\/30 > low\/1\.25\/60 > low\/1\.25\/30$/.test(R.again.log) && R.again.cap === 5, JSON.stringify(R.again));
    say('next visit on a cooler phone: climbs back', R.better.i === 1, JSON.stringify(R.better));
    say('quality fixed by a test (__wkQ): no stepping, no 30 fps', R.fixed === 'low/1/60 half=0' || R.fixed === 'low/1.25/60 half=0', R.fixed);
  }
  if (part !== 'a') {
    const s = await c.page.context().newCDPSession(c.page), logs = []; c.page.on('console', m => logs.push(m.text()));
    await c.ev(() => { window.__party.x('wkQs = null'); localStorage.removeItem('jkWkQ'); window.__gfxMic = 0; window.__party.lobby.pickGame('hook'); }); await sleep(200); await c.ev(() => window.__party.lobby.start());
    say('hook opens in 3D', await until(() => c.ev(() => { const g = window.__party.x('gou'); return !!(g && g.r3); }), 15000)); await sleep(1500);
    const info = () => c.ev(() => { const x = window.__party.x, g = x('gou'), r = g && g.r3 && g.r3.renderer, A = x('wkSaved')(), G = x('GFX'); return { on: !!r, w: r ? r.domElement.width : 0, pr: r ? r.getPixelRatio() : 0, i: A.i, e: A.e, half: A.half, fps: Math.round(A.fps || 0), live: G.rs.length, skip: G.skip, frame: r ? r.info.render.frame : 0, mic: A.mic }; });
    const rate = ms => c.ev(ms => new Promise(res => { let n = 0; const t0 = performance.now(), f = t => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else res(Math.round(n * 1000 / (performance.now() - t0))); }; requestAnimationFrame(f); }), ms);
    let a = await info(); say('one live renderer, game asked 1.5x', a.live === 1 && a.pr <= 1.5, JSON.stringify(a));
    say('pixel ratio is capped at 2', await c.ev(() => { const r = window.__party.x('gou').r3.renderer; r.setPixelRatio(3); const v = r.getPixelRatio(); r.setPixelRatio(1.5); return v <= 2 && r.getPixelRatio() <= 1.5; }));
    // 网页在后台：不画
    const f0 = (await info()).frame; await c.ev(() => Object.defineProperty(document, 'hidden', { get: () => true, configurable: true })); await sleep(300); const f1 = (await info()).frame; await sleep(600); const f2 = (await info()).frame;
    await c.ev(() => { delete document.hidden; }); await sleep(500); const f3 = (await info()).frame; say('page hidden: nothing is drawn; visible again: draws', f2 === f1 && f3 > f2, [f0, f1, f2, f3].join());
    // 开麦：马上降一级；关麦回来（用真的 mic.on）
    await sleep(2500); const m0 = await info(); await c.ev(() => { window.__gfxMic = null; window.__party.x('mic').on = true; }); const micDown = await until(async () => (await info()).w < m0.w, 9000), m1 = await info();
    await c.ev(() => { window.__party.x('mic').on = false; }); const micUp = await until(async () => (await info()).mic === 0, 9000), m2 = await info(); await c.ev(() => { window.__gfxMic = 0; });
    say('mic on: the picture gets one step smaller by itself; mic off: back', micDown && micUp && m1.e === m0.e + 1 && m2.w >= m0.w, [m0.w, m1.w, m2.w, m0.e, m1.e].join());
    // 手机很慢（CPU 放慢 6 倍）：自己一级一级降，降到一秒 30 格
    await s.send('Emulation.setCPUThrottlingRate', { rate: 6 }); const b0 = await info(); const stepped = await until(async () => (await info()).i > b0.i, 25000), b1 = await info(); say('slow for a few seconds: steps down by itself', stepped, JSON.stringify(b1));
    const half = await until(async () => (await info()).half === 1, 40000), b2 = await info(); say('still slow: ends at 30 fps mode (or the game went 2D first)', half || !b2.on, JSON.stringify(b2));
    await s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    if (b2.on) {
      await c.ev(() => { const A = window.__party.x('wkSaved')(); A.half = 1; A.skip = 99; }); await sleep(300); const k0 = (await info()).skip, r30 = await rate(2000), k1 = (await info()).skip; // 钉在 30 格量一下
      say('30 fps mode: the whole page loop runs every other frame', r30 <= 34 && k1 > k0, 'rate ' + r30 + ' skipped ' + (k1 - k0));
      say('30 fps mode: a cancelled frame does not run', await c.ev(() => new Promise(res => { let hit = 0; const id = requestAnimationFrame(() => { hit = 1; }); cancelAnimationFrame(id); setTimeout(() => res(id < 0 && !hit), 300); })));
      say('still playing in 3D, no 2D switch from the governor', await c.ev(() => !!window.__party.x('gou').r3));
    }
    await c.ev(() => window.__party.lobby.toLobby()); await sleep(700); a = await info(); const rl = await rate(1500);
    say('left the game: no renderer left, lobby is not held at 30', a.live === 0 && await c.ev(() => window.__party.x('gfxHalf')() === false), JSON.stringify(a) + ' lobby rate ' + rl);
    await c.ev(() => { window.__party.x('wkQs = null'); localStorage.removeItem('jkWkQ'); });
  }
  const e = await done([c]); console.log(bad ? 'BAD ' + bad : 'all ok'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
