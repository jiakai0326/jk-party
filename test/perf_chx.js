// 🧍 共用人物有多重：8 个和 12 个人，3D 和 2D。数的是工作量（CPU 时间、三角形、画几次、每格生多少垃圾），不是 fps，电脑忙的时候也比得准。
// node test/perf_chx.js            用 src/chx.js
// CHX=别的/chx.js node test/perf_chx.js   拿旧版来比（一样的画面、一样的动作）。N=8,12  ONLY=3d|2d  GPU=1 用真的显示卡  JSON=1
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const file = process.env.CHX || path.join(__dirname, '../src/chx.js'), src = fs.readFileSync(file, 'utf8'), three = fs.readFileSync(path.join(__dirname, '../node_modules/three/build/three.min.js'), 'utf8'), NS = (process.env.N || '8,12').split(',').map(Number), only = process.env.ONLY || '';
const html = `<!doctype html><meta charset=utf8><body style="margin:0"><script>${three}</script><script id="chxSrc">const P=()=>[],pcolor=()=>'#ff9f43';
${src}
Object.assign(window,{CHX,chx3,chx2,chx2Warm,chxSpr});</script>`;
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html;charset=utf8'); r.end(html); }).listen(0), b = await chromium.launch({ args: ['--js-flags=--min-semi-space-size=64 --max-semi-space-size=64'].concat(process.env.GPU ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']) }), out = [];
  const open = async () => { const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2 }), pg = await ctx.newPage(), c = await ctx.newCDPSession(pg); pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 600)); }); await c.send('Performance.enable', { timeDomain: 'threadTicks' }); await pg.goto('http://localhost:' + srv.address().port); const met = async () => { const m = (await c.send('Performance.getMetrics')).metrics, g = k => m.find(x => x.name === k).value; return { script: g('ScriptDuration') * 1000, task: g('TaskDuration') * 1000 }; }, heap = async () => (await c.send('Runtime.getHeapUsage')).usedSize, gc = () => c.send('HeapProfiler.collectGarbage'); return { ctx, pg, met, heap, gc }; };
  for (const n of NS) {
    if (only !== '2d') { // 3D：直的手机，人在平常玩的大小（身高大概 100 点 = 200 像素），一半在跑、一半做别的
      const { ctx, pg, met, heap, gc } = await open();
      const load = await pg.evaluate(n => { const T = THREE, r = new T.WebGLRenderer({ antialias: false }); r.setPixelRatio(1.5); r.setSize(390, 760); document.body.appendChild(r.domElement); const s = new T.Scene(), cam = new T.PerspectiveCamera(50, 390 / 760, 0.1, 100); cam.position.set(0, 6.5, 9.5); cam.lookAt(0, 0.6, 0); s.add(new T.HemisphereLight(0xfff4e2, 0x8f86c8, 1.1)); const sun = new T.DirectionalLight(0xfff1dd, 2.4); sun.position.set(-2.4, 4.5, 3.4); s.add(sun);
        const t0 = performance.now(), men = Array.from({ length: n }, (_, i) => { const o = chx3(CHX[i % CHX.length].id, { h: 1.7, lod: 1, ring: '#ff9f43' }); s.add(o.g); return o; }), ms = performance.now() - t0, an = ['run', 'idle', 'run', 'aim', 'walk', 'cheer']; let k = 0; window.gl = { r, s, cam, men };
        const Q = an.map(a => ({ speed: a === 'run' ? 4 : 1.2 }));
        window.step = () => { k++; for (let i = 0; i < n; i++) { const o = men[i], a = i / n * 6.283 + (i % 2 ? 0 : k * 0.012), q = 1.1 + (i % 3) * 0.55; o.g.position.x = Math.cos(a) * q; o.g.position.z = Math.sin(a) * q * 1.4; o.g.rotation.y = -a; o.set(an[i % 6], Q[i % 6]); o.tick(0.0166); } }; window.draw = () => r.render(s, cam); for (let i = 0; i < 60; i++) { step(); draw(); } return ms; }, n);
      await pg.waitForTimeout(3000); // 不急的工作（脸、远的模型）做完
      const info = await pg.evaluate(async () => { for (let i = 0; i < 200; i++) { step(); if (i % 4 === 0) { draw(); await new Promise(r => setTimeout(r, 0)); } } draw(); return { tri: gl.r.info.render.triangles, calls: gl.r.info.render.calls, lv: gl.men.map(o => (o.level ? o.level() : '-')).join('') }; });
      const runs = []; for (let q = 0; q < 3; q++) {
        // 动作：每格 render 一次才知道谁在画面上，所以 tick 和 draw 都跑，只量 tick
        const tick = await pg.evaluate(() => { let t = 0; const N = 240; for (let i = 0; i < N; i++) { if (i % 3 === 0) draw(); const a = performance.now(); step(); t += performance.now() - a; } return t / N; });
        const m0 = await met(); await pg.evaluate(() => { for (let i = 0; i < 90; i++) { step(); draw(); } }); const m1 = await met();
        await gc(); await pg.evaluate(() => { for (let i = 0; i < 20; i++) step(); }); const h0 = await heap(); await pg.evaluate(() => { for (let i = 0; i < 100; i++) step(); }); const h1 = await heap(); await pg.evaluate(() => { for (let i = 0; i < 1; i++) step(); }); const h2 = await heap();
        runs.push({ tick, frame: (m1.task - m0.task) / 90, bytes: Math.max(0, h1 - h0 - (h2 - h1)) / 100 });
      }
      const md = k => runs.map(r => r[k]).sort((a, b) => a - b)[1]; const o = { kind: '3D', n, tris: info.tri, calls: info.calls, tickMs: +md('tick').toFixed(3), frameCpuMs: +md('frame').toFixed(2), bytesPerFrame: Math.round(md('bytes')), loadMs: Math.round(load), levels: info.lv, all: runs.map(r => [r.tick.toFixed(3), r.frame.toFixed(2), Math.round(r.bytes)].join('/')).join(' ') }; out.push(o); console.log(JSON.stringify(o)); await ctx.close();
    }
    if (only !== '3d') { // 2D：2 倍画布，12 个人在跑，身高 74 点
      const { ctx, pg, met, heap, gc } = await open();
      await pg.evaluate(n => { let made = 0; const ce = document.createElement.bind(document); document.createElement = t => { if (t === 'canvas') made++; return ce(t); }; const c = ce('canvas'); c.width = 780; c.height = 1520; c.style.cssText = 'width:390px;height:760px'; document.body.appendChild(c); const g = c.getContext('2d', { willReadFrequently: true }), an = ['run', 'idle', 'run', 'jump', 'walk', 'punch']; let k = 0; window.made = () => made; const O = Array.from({ length: n }, (_, i) => ({ anim: an[i % 6], t: 0, dir: i % 2 ? 1 : -1, ring: '#ff9f43' }));
        window.step = () => { k++; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#a9d58c'; g.fillRect(0, 0, 780, 1520); g.setTransform(2, 0, 0, 2, 0, 0); for (let i = 0; i < n; i++) { const q = O[i]; q.t = (k * 0.0166 + i * 0.13) % (q.anim === 'jump' || q.anim === 'punch' ? 0.8 : 1e9); chx2(g, CHX[i % CHX.length].id, 40 + (k * 0.9 + i * 61.3) % 310, 90 + i * 52.7, 74, q); } g.getImageData(0, 0, 1, 1); }; }, n);
      const st = await pg.evaluate(async () => { const T = [], t0 = performance.now(), m0 = made(); for (let i = 0; i < 240; i++) { await new Promise(r => requestAnimationFrame(r)); const a = performance.now(); step(); T.push(performance.now() - a); } T.sort((a, b) => a - b); return { first4s: { worst: +T[239].toFixed(1), p90: +T[215].toFixed(1), canvases: made() - m0 }, wall: performance.now() - t0 }; });
      await pg.waitForTimeout(2500); await pg.evaluate(() => { for (let i = 0; i < 400; i++) step(); });
      const runs = []; for (let q = 0; q < 3; q++) { const c0 = await pg.evaluate(() => made()), m0 = await met(); await pg.evaluate(async () => { for (let i = 0; i < 90; i++) { step(); if (i % 10 === 9) await new Promise(r => requestAnimationFrame(r)); } }); const m1 = await met(); await gc(); const h0 = await heap(); await pg.evaluate(() => { for (let i = 0; i < 60; i++) step(); }); const h1 = await heap(); runs.push({ frame: (m1.task - m0.task) / 90, bytes: Math.max(0, h1 - h0) / 60, made: (await pg.evaluate(() => made())) - c0 }); }
      const md = k => runs.map(r => r[k]).sort((a, b) => a - b)[1], o = { kind: '2D', n, frameCpuMs: +md('frame').toFixed(2), bytesPerFrame: Math.round(md('bytes')), newCanvasInPlay: md('made'), sprites: await pg.evaluate(() => chxSpr.size), first4s: st.first4s, all: runs.map(r => r.frame.toFixed(2) + '/' + Math.round(r.bytes)).join(' ') }; out.push(o); console.log(JSON.stringify(o)); await ctx.close();
    }
  }
  await b.close(); srv.close(); if (process.env.JSON) console.log(JSON.stringify(out));
})();
