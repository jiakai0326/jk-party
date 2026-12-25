// 🌡️ 降温（所有 3D 游戏共用：g_cam.js 的 GFX + wk.js 的 wkAuto）在真的浏览器里：倍数、开麦、慢了自己降、30 格、120 格的荧幕只画 60、离开后大厅不受影响。
// 规矩本身（什么时候该降、卡一下不降）在 test/sim_gfx.js，不开浏览器。电脑是软件画图，快慢只能看相对。
const { boot, client, sleep, done } = require('./lib'); let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
(async () => {
  await boot({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await client('家凯'), s = await c.page.context().newCDPSession(c.page), until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(100); } return false; };
  say('tests: auto step-down is off unless asked', await c.ev(() => window.__party.x('gfxOn')() === false));
  await c.ev(() => { // 当成 3 倍屏的手机。时间是假的：一格一格往前推（荧幕 __hz 格，一格的工作要 __ms 毫秒），所以这台电脑多忙都不影响结果
    window.__gfxOn = 1; window.__gfxMic = 0; Object.defineProperty(window, 'devicePixelRatio', { value: 3, configurable: true });
    window.__hz = 60; window.__ms = 2; let q = [], id = 0; window.requestAnimationFrame = f => { q.push([++id, f]); return id; }; window.cancelAnimationFrame = i => { q = q.filter(e => e[0] !== i); };
    let vt = performance.now(); performance.now = () => vt; window.__drew = 0; const ch = new MessageChannel(); ch.port2.onmessage = () => {
      const p = 1000 / window.__hz; window.__drew = 0; const l = q; q = []; for (const [, f] of l) try { f(vt); } catch (e) { console.error(e); }
      vt += p * Math.max(1, Math.ceil((window.__drew ? window.__ms : 0) / p - 0.01)); setTimeout(() => ch.port1.postMessage(0), 0);
    }; ch.port1.postMessage(0);
  });
  await c.ev(() => window.__party.lobby.pickGame('hook')); await sleep(200); await c.ev(() => window.__party.lobby.start());
  say('hook opens in 3D', await until(() => c.ev(() => { const g = window.__party.x('gou'); return !!(g && g.r3); }), 15000));
  await c.ev(() => { const r = window.__party.x('gou').r3.renderer, f = r.render, tick = window.__party.x('gfxTick'); window.__nr = 0; r.render = function (...a) { window.__nr++; window.__drew = 1; if (window.__light) return tick(r); return f.apply(this, a); }; }); // __light：不真的画（快），其他都是真的
  const info = () => c.ev(() => { const x = window.__party.x, g = x('gou'), r = g && g.r3 && g.r3.renderer, A = x('wkSaved')(1), G = x('GFX'); return { on: !!r, w: r ? r.domElement.width : 0, pr: r ? r.getPixelRatio() : 0, i: A.i, half: x('wkHalf'), fps: Math.round(A.fps || 0), live: G.rs.length, fast: G.fast, skip: G.skip, mic: A.mic }; });
  const vwait = (ms, f = '0') => c.ev(async ([ms, f]) => { const t = performance.now(), A = () => window.__party.x('wkSaved')(1); while (performance.now() - t < ms) { if (eval(f)) return true; await new Promise(r => setTimeout(r, 5)); } return !!eval(f); }, [ms, f]); // 等假时间
  const rate = ms => c.ev(async ms => { const a = window.__nr, t = performance.now(); while (performance.now() - t < ms) await new Promise(r => setTimeout(r, 5)); return Math.round((window.__nr - a) * 1000 / (performance.now() - t)); }, ms);
  const soft = await c.ev(() => window.__party.x('skSoft')()); let a = await info(); say('one live renderer, 1.5x on a 3x phone (1.4x when there is no graphics card)', a.live === 1 && a.pr === (soft ? 1.4 : 1.5), JSON.stringify(a) + ' soft ' + soft);
  say('pixel ratio is capped at 2', await c.ev(() => { const r = window.__party.x('gou').r3.renderer; window.__party.x('wkSaved')(1); r.setPixelRatio(3); const v = r.getPixelRatio(); r.setPixelRatio(1.5); return v <= 2 && r.getPixelRatio() === 1.5; }));
  await c.ev(() => { window.__light = 1; }); await vwait(15000); a = await info(); const r60 = await rate(2000); say('good phone: nothing changes', a.pr === 1.5 && !a.half && a.skip === 0 && r60 >= 58, JSON.stringify(a) + ' rate ' + r60);
  const PR = "window.__party.x('gou').r3.renderer.getPixelRatio()";
  await c.ev(() => { window.__gfxMic = 2; }); say('own mic on: a quarter fewer pixels', await vwait(6000, PR + ' < 1.31'), JSON.stringify(await info()));
  await c.ev(() => { window.__gfxMic = 0; }); say('mic off: back', await vwait(6000, PR + ' === 1.5'));
  await c.ev(() => { window.__hz = 120; }); await vwait(2000); const r120 = await rate(3000); a = await info(); say('120 Hz screen: draws 60, not 120', a.fast > 40 && r120 >= 57 && r120 <= 63 && a.pr === 1.5, 'rate ' + r120 + ' ' + JSON.stringify(a));
  await c.ev(() => { window.__hz = 90; }); await vwait(2000); const r90 = await rate(3000); say('90 Hz screen: left alone', r90 >= 87, 'rate ' + r90);
  await c.ev(() => { window.__hz = 60; }); await vwait(3000);
  await c.ev(() => { window.__ms = 33; }); const lpm = await vwait(40000, "A().lock === 1"); a = await info(); say('always exactly 30 (power saving): sharp picture kept', lpm && a.pr === 1.5 && !a.half, JSON.stringify(a));
  await c.ev(() => { window.__ms = 45; }); const half = await vwait(40000, "window.__party.x('wkHalf') === 1"); a = await info(); say('slow for many seconds: 30 fps mode', half, JSON.stringify(a));
  await c.ev(() => { window.__ms = 4; }); await vwait(300); const k0 = (await info()).skip, r30 = await rate(2000), k1 = (await info()).skip; say('30 fps mode: the whole page loop runs every other frame', r30 <= 31 && r30 >= 29 && k1 > k0, 'rate ' + r30 + ' skipped ' + (k1 - k0));
  say('30 fps mode: a cancelled frame does not run', await c.ev(() => new Promise(res => { let hit = 0; const id = requestAnimationFrame(() => { hit = 1; }); cancelAnimationFrame(id); setTimeout(() => res(id < 0 && !hit), 300); })));
  say('still playing in 3D', await c.ev(() => !!window.__party.x('gou').r3));
  await c.ev(() => window.__party.lobby.toLobby()); await sleep(700); a = await info(); say('left the game: no renderer left, lobby is not held at 30', a.live === 0 && !a.half && await c.ev(() => new Promise(res => { let n = 0; const t0 = performance.now(), f = () => { n++; if (performance.now() - t0 < 1500) requestAnimationFrame(f); else res(n > 80); }; requestAnimationFrame(f); })), JSON.stringify(a));
  const e = await done([c]); console.log(bad ? 'BAD ' + bad : 'all ok'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
