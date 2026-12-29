// 🎬 勾勾乐、躲猫猫、搬家的 3D 场景是一格做一点（2026-12-27）：做到一半先看 2D、一半就离开不留东西、做到一半换地图会重来、再开一次照样有 3D。
const { boot, client, sleep, done } = require('./lib'); let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log((v ? 'ok  ' : 'BAD ') + n + (x == null ? '' : ' ' + x)); };
const G = { hook: { v: 'gou', f: 'gouFrame', s: 'gouStop', cv: 'canvas.gou3d' }, hide: { v: 'hid', f: 'hidFrame', s: 'hidStop', cv: '#hidCv canvas' }, movers: { v: 'mvr', f: 'mvrFrame', s: 'mvrStop', cv: 'canvas.mvr3d' } };
(async () => {
  await boot({ lat: 5 }); const c = await client('Jia'); await c.ev(() => window.__party.x('cmLoad3')()); if (process.argv[2]) { const cd = await c.page.context().newCDPSession(c.page); await cd.send('Emulation.setCPUThrottlingRate', { rate: +process.argv[2] }); } // t_step3d.js 6 = 机器慢 6 倍
  const lobby = async k => { await c.ev(k => window.__party.save(st => { st.game = k; st.phase = 'lobby'; st.g = null; st.opts = st.opts || {}; if (k === 'hook') st.opts.hook = { mode: 'ffa', map: 'my' }; }), k); await sleep(700); };
  // 按开始，一有「做到一半」就在同一格里接手，画面的闹钟插不进来
  const half = (q, act) => c.ev(async ([q, act]) => { try { const x = window.__party.x, t = performance.now(); x('GOU').SLOW = 1e9; window.__party.lobby.start(); while (!(x(q.v) && x(q.v).mk3)) { if (performance.now() - t > 20000) return { err: '没有开始做' }; await new Promise(r => setTimeout(r, 0)); }
    const h = x(q.v), F = x(q.f), o = { r3: !!h.r3, cv: document.querySelectorAll(q.cv).length }, R = h.mk3.renderer || h.mk3.r.renderer, gone = () => ({ v: x(q.v) === null, nbk: x('HID_NBK').size, cv: R.domElement.isConnected, raf: 0 }); const pn = performance.now; let vt = pn.call(performance); performance.now = () => (vt += 20); /* 每问一次时间就过 20 毫秒：一格刚好做一步，不看机器快慢 */ try { for (let i = 0; i < 4; i++) F(); } finally { performance.now = pn; } o.still = !!h.mk3; o.r3b = !!h.r3;
    if (act === 'leave') { x(q.s)(); Object.assign(o, gone()); await new Promise(r => setTimeout(r, 600)); o.late = !!h.r3 || R.domElement.isConnected; o.tex = R.info.memory.textures; return o; }
    if (act === 'swap') { if (q.v === 'hid') h.M = x('hidMap')(h.M.kind === 'klcc' ? 'market' : 'klcc', 5); else x('mvrLevel')(x('mvrG')()); }
    let n = 0; while (h.mk3 && n < 3000) { F(); n++; } o.n = n; o.done = !!h.r3 && !h.no3d; o.in = R.domElement.isConnected; o.nbk = x('HID_NBK').size; o.meshes = 0; h.r3.scene.traverse(m => { if (m.isMesh) o.meshes++; }); return o; } catch (e) { return { err: String(e.stack).slice(0, 900) }; } }, [q, act]);
  for (const k in G) { const q = G[k]; await lobby(k);
    const a = await half(q, 'leave'); ok(k + '：做到一半时没有 3D 画布，先看 2D', !a.err && !a.r3 && !a.r3b && a.still && !a.cv, JSON.stringify(a)); ok(k + '：做到一半就离开，什么都没有留下', a.v && !a.nbk && !a.late && !a.tex, JSON.stringify(a));
    await lobby(k); const b = await half(q, ''); ok(k + '：再开一次，3D 做得完、画布放进去了', b.still && b.done && b.in && b.n > 0 && !b.nbk && b.meshes > 3, JSON.stringify(b));
    if (k !== 'hook') { await lobby(k); const d = await half(q, 'swap'); ok(k + '：做到一半换地图，照新的重来', d.still && d.done && d.in && !d.nbk && d.meshes > 3, JSON.stringify(d)); if (k === 'hide') ok('hide：3D 是新地图那张', await c.ev(() => !!window.__party.x('hid').r3.world)); }
    await lobby(k); ok(k + '：回大厅没有 3D 画布', !(await c.has(q.cv.replace('#hidCv canvas', '#hidCv')))); }
  const e = await done([c]); ok('没有报错', !e.length, JSON.stringify(e).slice(0, 600)); console.log('BAD', bad, 'ERRORS', JSON.stringify(e).slice(0, 300)); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('BAD', e.stack); process.exit(1); });
