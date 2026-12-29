// 🪶 3D 游戏一张画有多重（2026-12-30）：手机发烫、掉帧多半是一次画太多三角形。这里守着：谁把画面弄重了就红。
// 用法：node test/t_weight.js plane,sumo   不写 = 全部。量法：直接数 WebGL 每一格真的画了几个三角形、画几次（影子也算）。
// 新的 3D 游戏：在 G 加一行 [低画质最多几个, 中画质最多几个（0 = 没有分画质）, 低画质最多画几次]。要调高之前，先看能不能做轻（目标：低 4 万、中 8 万以下；上限多留一点，因为人站得近不近会差几千）：
//   观众、球、灯泡这些很多个的：少切几刀；wkProp 用 wkThin 照画质换；平的地用 hidThinGround；远的不画描边。
const { boot, client, sleep, done } = require('./lib');
const G = { plane: [45000, 95000, 85], sumo: [45000, 75000, 90], movers: [40000, 85000, 80], street: [48000, 60000, 70], wall: [40000, 55000, 60], hide: [40000, 65000, 90], 'escape.sym': [45000, 0, 80], 'escape.code': [40000, 0, 80], 'escape.wire': [30000, 0, 90], kart: [30000, 0, 80], rush: [30000, 0, 120], horde: [20000, 0, 90], snipe: [25000, 0, 110], cam: [20000, 0, 110], hao: [20000, 0, 170], bow: [15000, 0, 60], hook: [40000, 0, 80] };
const HOOK = () => { const W = (window.__w = { t: 0, c: 0, u: 0, n: 0, f: [] }), P = WebGL2RenderingContext.prototype, w = (k, n) => { const f = P[k]; P[k] = function (...q) { W.u = 1; W.c++; W.t += n(q) / 3; return f.apply(this, q); }; };
  w('drawElements', q => q[1]); w('drawArrays', q => q[2]); w('drawElementsInstanced', q => q[1] * q[4]); w('drawArraysInstanced', q => q[2] * q[3]); const tk = () => { if (W.u && ++W.n) W.f.push([Math.round(W.t), W.c]); W.u = W.t = W.c = 0; requestAnimationFrame(tk); }; requestAnimationFrame(tk); };
let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); }, med = a => a.sort((x, y) => x - y)[a.length >> 1];
(async () => {
  await boot({ lat: 10, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const c = await client('阿明', { init: HOOK, perm: ['camera', 'microphone'] }); for (let i = 0; i < 5; i++) await c.click('#bot', 150); await c.ev(() => window.__party.x('cmLoad3')());
  // 先等画满 12 格：开场、换画质的头几格还没选好粗细，GitHub 很慢，几格就占掉 1.5 秒（躲猫猫量到过 28 万，下一次就是 2.8 万）
  // 等到真的在画，再量几次；一次 = 1.5 秒里每一格的中间数。回传最重的那次
  const look = async (n, ms) => { const L = []; await c.ev(() => { window.__w.n = 0; }); for (const t = Date.now(); Date.now() - t < ms && L.length < n; ) { await c.ev(() => { for (const s of ['.sf-c[data-c="2"]', '[data-plncg=hen]']) { const e = document.querySelector(s); if (e && !e.zz) { e.zz = 1; e.click(); } } window.__w.f.length = 0; }); await sleep(1500);
      const r = await c.ev(() => { const R = window.__party.x('GFX').rs, r = R[R.length - 1]; return r && !r.jkWait && window.__w.n - window.__w.f.length >= 12 ? window.__w.f.slice() : []; }); if (r.length && Math.max(...r.map(v => v[0])) > 100) L.push([med(r.map(v => v[0])), med(r.map(v => v[1]))]); } return L.length ? [Math.max(...L.map(v => v[0])), Math.max(...L.map(v => v[1])), L.length, L.map(v => v.join('/'))] : null; };
  for (const n of (process.argv[2] || Object.keys(G).join()).split(',')) { const [lo, mid, dr] = G[n], [k, rm] = n.split('.');
    await c.ev(([k, rm]) => { if (rm) { window.__ezT = [rm]; window.__party.x('ezForce = window.__ezT'); } window.__wkQ = 'low'; window.__ez3Q = 'low'; window.__ez3Wait = 60000; window.__party.x('store').set('ez3lv', 3); window.__party.save(s => { s.opts = s.opts || {}; if (k === 'plane') s.opts.plane = { mode: 'free', len: 's', lv: 'mid', fill: 4, fk: 0, air: 0, dm: 0, jb: 0 }; }); window.__party.lobby.pickGame(k); }, [k, rm]); await sleep(300); await c.ev(() => window.__party.lobby.start());
    const a = await look(n === 'plane' ? 14 : 4, 60000); /* 飞机先选货，飞起来才最重：量久一点 */ console.log('     ', n, a && a[3].join(' ')); say(`${n} 低画质：三角形 ${a && a[0]}（最多 ${lo}）`, !!a && a[0] <= lo, !!a && a[0] <= lo ? '' : a && a[3].join(' ')); say(`${n} 低画质：一张画 ${a && a[1]} 次（最多 ${dr}）`, !!a && a[1] <= dr);
    if (mid && a) { await c.ev(() => { window.__wkQ = 'medium'; }); await sleep(2500); const b = await look(3, 30000); console.log('     ', n, '中', b && b[3].join(' ')); say(`${n} 换去中画质：三角形 ${b && b[0]}（最多 ${mid}）`, !!b && b[0] <= mid); }
    await c.ev(() => window.__party.lobby.toLobby()); await sleep(600); }
  const e = await done([c]); say('没有错误', !e.length, e.slice(0, 3).join(' | ')); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
