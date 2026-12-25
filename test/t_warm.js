// ⚡ 画法（shader）先在后面准备好（g_cam.js 的 gfxWarm）：开场不用停下来等、玩的时候放进来的新东西晚几格出现但一定会出现、叫一次就要画好的（不在循环里）照旧马上画。
// node test/t_warm.js [snipe,hook]
const { boot, client, sleep, done } = require('./lib'), V = { snipe: 'zj', horde: 'hrd', rush: 'ob', kart: 'kat', hook: 'gou', cam: 'cm', hao: 'hm', bow: 'bw' }, ks = (process.argv[2] || Object.keys(V).join()).split(',');
let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
(async () => {
  await boot({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await client('家凯', { perm: ['camera', 'microphone'] }), until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return Date.now() - t || 1; await sleep(60); } return 0; };
  await c.ev(() => { // 假装是会说「编译好没」的手机（要 300 毫秒才好）；还没好就去问别的 = 整个画面停住，记一次 wait（只算一格一格的循环里；游戏自己开场时画小图的不算）
    const P = WebGL2RenderingContext.prototype, W = window.__W = { wait: 0, link: 0 }, at = new WeakMap(), L = P.linkProgram, X = P.getExtension, slow = p => at.has(p) && performance.now() - at.get(p) < 300; P.linkProgram = function (p) { W.link++; at.set(p, performance.now()); return L.call(this, p); };
    P.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? (window.__nopar ? null : { COMPLETION_STATUS_KHR: 0x91B1 }) : X.call(this, n); };
    for (const f of ['getProgramParameter', 'getProgramInfoLog']) { const G = P[f]; P[f] = function (p, k) { if (k === 0x91B1) return !slow(p); if (slow(p) && window.__party.x('GFX').in) { W.wait++; W.src = (this.getAttachedShaders(p) || []).map(s => (this.getShaderSource(s).match(/#define [A-Z_]+[^\n]*/g) || []).filter(d => !/PRECISION|SHADER_NAME /.test(d)).join(',')).join(' || ').slice(0, 600); at.delete(p); } return G.call(this, p, k); }; }
  });
  for (const k of ks) {
    await c.ev(k => { Object.assign(window.__W, { wait: 0, link: 0, src: undefined }); window.__party.lobby.pickGame(k); }, k); await sleep(200); await c.ev(() => window.__party.lobby.start());
    const v = V[k], up = await until(() => c.ev(v => { const g = window.__party.x(v); return !!(g && g.r3); }, v), 15000), drew = await until(() => c.ev(v => { const g = window.__party.x(v), r = g && g.r3 && g.r3.renderer; if (g) g.ema = 0.016; return !!r && r.info.render.calls > 0; }, v), 6000);
    const n = await c.ev(() => ({ ...window.__W })); say(k + ' opens; the first picture never waits for the compiler', up && drew && n.wait === 0 && n.link > 0, `first picture ${drew} ms after the scene was ready, ` + JSON.stringify(n)); await sleep(2500);
    const q = await c.ev(v => { const g = window.__party.x(v), r = g.r3; if (!r) return null; let off = 0, all = 0; r.scene.traverse(o => { if (o.material) { all++; if (!o.layers.mask) off++; } }); return { all, off, calls: r.renderer.info.render.calls }; }, v); say(k + ' nothing stays hidden', q && q.off === 0 && q.calls > 0, JSON.stringify(q));
    const z = await c.ev(v => new Promise(async res => { // 玩到一半放进两个没见过的东西（同一个新材质）
      const T = THREE, g = window.__party.x(v), r = g.r3; if (!r) return res(null); const W = window.__W, w0 = W.wait, l0 = W.link, m = new T.MeshPhongMaterial({ color: 0xff00ff, transparent: true, side: T.DoubleSide }), a = new T.Mesh(new T.BoxGeometry(), m), b = new T.Mesh(new T.BoxGeometry(), m); a.frustumCulled = b.frustumCulled = false; const grp = new T.Group(); grp.add(a); r.scene.add(grp); r.scene.add(b); let seen = 0; a.onAfterRender = () => { seen |= 1; }; b.onAfterRender = () => { seen |= 2; };
      const t = performance.now(); while (seen !== 3 && performance.now() - t < 6000) { g.ema = 0.016; await new Promise(q => setTimeout(q, 20)); } const o = { seen, wait: W.wait - w0, link: W.link - l0, mask: [a.layers.mask, b.layers.mask], ms: Math.round(performance.now() - t) }; r.scene.remove(grp); r.scene.remove(b); res(o); }), v);
    say(k + ' a new thing in the middle of the game: shows up, no waiting', z && z.seen === 3 && z.wait === 0 && z.link >= 1 && z.mask.every(x => x === 1), JSON.stringify(z));
    await c.ev(() => window.__party.lobby.toLobby()); await sleep(500);
  }
  await c.ev(() => { window.__nopar = 1; window.__party.lobby.pickGame('hook'); }); await sleep(200); await c.ev(() => window.__party.lobby.start()); // 不会说的手机：用旗子等
  say('a phone that cannot tell when it is ready: still draws', await until(() => c.ev(() => { const g = window.__party.x('gou'); return !!(g && g.r3) && g.r3.renderer.info.render.calls > 0; }), 15000)); await c.ev(() => window.__party.lobby.toLobby()); await sleep(400);
  say('drawing once outside the loop is still drawn at once', await c.ev(() => { const T = THREE, r = new T.WebGLRenderer({ preserveDrawingBuffer: true }), s = new T.Scene(), cam = new T.PerspectiveCamera(); r.setSize(8, 8); s.add(new T.Mesh(new T.BoxGeometry(9, 9, 1), new T.MeshBasicMaterial({ color: 0xff0000 }))); cam.position.z = 5; r.render(s, cam); const g = r.getContext(), p = new Uint8Array(4); g.readPixels(4, 4, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); r.dispose(); return p[0] > 200 && p[1] < 50; }));
  const e = await done([c]); console.log(bad ? 'BAD ' + bad : 'all ok'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
