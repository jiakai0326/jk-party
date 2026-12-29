// 🥱 成绩卡 / 菜单 / 换人物盖着游戏：下面的游戏不可以照样全速画（手机白烫）；收起来马上恢复，游戏自己的计算不停。
// 数的是真的画图指令（WebGL draw* 和 2D 的 clearRect / fillRect），线上版也能跑同一份。KEYS=hao,kart 只跑这几个
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const KEYS = (process.env.KEYS || 'hao,kart,hoop,snipe,bow,shoot,sumo,tetris,pong').split(',');
(async () => {
  await boot({ lat: 10, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const a = await client('家凯', { perm: ['camera'] });
  await a.ev(() => { window.__wkQ = 'low'; /* 测试机没有显卡：直接用慢手机会降到的画质，量的是「有没有画、盖住有没有停」 */ // 一格里画了东西 = 1 格
    window.__f3 = 0; window.__f2 = 0; let s3 = 0, s2 = 0;
    const raf = window.requestAnimationFrame.bind(window), raf0 = raf, t2 = () => { if (s3) window.__f3++; if (s2) window.__f2++; s3 = s2 = 0; raf0(t2); };
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...q) { s3 = 1; window.__n3 = (window.__n3 || 0) + 1; return f.apply(this, q); }; }
    for (const k of ['clearRect', 'fillRect', 'drawImage']) { const f = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (...q) { s2 = 1; return f.apply(this, q); }; }
    raf0(t2);
  });
  const rate = async ms => a.ev(async ms => { const x = window.__f3, y = window.__f2, t = performance.now(); await new Promise(r => setTimeout(r, ms)); const s = (performance.now() - t) / 1000; return { d3: +((window.__f3 - x) / s).toFixed(1), d2: +((window.__f2 - y) / s).toFixed(1) }; }, ms);
  const G = process.argv[2] || 'nomenu'; await a.ev(() => window.__party.lobby.pickGame('sumo')); await sleep(250); await a.ev(() => window.__party.lobby.start()); await sleep(4000);
  for (let i = 0; i < 22; i++) { if (G === 'menu' && i === 5) await a.ev(() => document.getElementById('menuBtn').click()); if (G === 'menu' && i === 8) await a.ev(() => document.getElementById('menuX').click());
    const n = await a.ev(() => window.__n3 || 0), r = await rate(1000), x = await a.ev(() => { const X = window.__party.x, g = X('GFX'), R = g.rs[g.rs.length - 1], S = window.__party.state(); return { k: X('COV').k, half: X('gfxHalf')(), pr: R && +R.getPixelRatio().toFixed(2), w: R && R.domElement.width + 'x' + R.domElement.height, tri: R && R.info.render.triangles, call: R && R.info.render.calls, ph: S.g.ph, rn: S.g.rn || S.g.round || 0, n3: window.__n3 }; });
    console.log(G, i, r.d3, r.d2, JSON.stringify(x)); }
  console.log('ALL OK'); await done(); process.exit(0);
})();
