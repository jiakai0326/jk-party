// 🧹♻️ 3D 游戏共用一份 WebGL 画面（2026-12-25 改）：同一页里把每个 3D 游戏开了又离开：画面最多开 2 份（有 / 没有抗锯齿）、一直是同一份；
// 离开以后显卡里什么都不剩（模型 0、图片 0、canvas 拿出页面缩成 1×1），设定回到新的；再开同一个游戏不用重新编译画法；旧的借用证不能再画。
// 部分：node test/t_ctx.js a（前 4 个）/ b（后 4 个 + 选角色 + 关掉共用）/ 不写 = 全部。CTX_OLD=1：只量，不判（拿旧版来比）。
const { boot, client, sleep, done } = require('./lib');
const G = { snipe: ['zj', 'zj3Off'], horde: ['hrd', 'hrd3Off'], rush: ['ob', 'ob3Off'], kart: ['kat', 'kat3Off'], hook: ['gou', 'gou3Off'], cam: ['cm'], hao: ['hm'], bow: ['bw'] };
const part = process.argv[2], old = !!process.env.CTX_OLD, ks = Object.keys(G).filter((k, i) => !part || (part === 'a') === (i < 4));
let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : old ? 'old  ' : 'FAIL ') + t, x); };
(async () => {
  await boot({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await client('家凯', { perm: ['camera', 'microphone'] }), logs = []; c.page.on('console', m => logs.push(m.text()));
  await c.ev(() => { window.__wkQ = 'low'; window.__cs = []; window.__links = 0; const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const r = gc.call(this, t, ...a); if (/webgl/.test(t) && r && !this.__n) { this.__n = 1; window.__cs.push(new WeakRef(r)); } return r; };
    for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) { const L = P.linkProgram; P.linkProgram = function (p) { window.__links++; return L.call(this, p); }; } });
  const s = await c.page.context().newCDPSession(c.page), count = async gc => { if (gc) for (let i = 0; i < 2; i++) { await s.send('HeapProfiler.collectGarbage'); await sleep(150); } return c.ev(() => { const l = window.__cs.map(w => w.deref()).filter(Boolean); return { made: window.__cs.length, live: l.filter(g => !g.isContextLost()).length, held: l.length }; }); };
  const pool = () => c.ev(() => { let P; try { P = window.__party.x('GFX').pool; } catch { return null; } if (!P) return null; return Object.entries(P).filter(q => q[1]).map(([k, r]) => { const m = r.info.memory, d = r.domElement; return { k, busy: r.jkBusy, geo: m.geometries, tex: m.textures, w: d.width, h: d.height, inPage: d.isConnected, cls: d.className, prog: r.info.programs.length, shadow: r.shadowMap.enabled, pr: r.getPixelRatio() }; }); });
  const clean = p => !!p && p.every(r => !r.busy && r.geo === 0 && r.tex === 0 && r.w === 1 && r.h === 1 && !r.inPage && !r.cls && !r.shadow && r.pr === 1);
  const is3 = v => c.ev(v => { const q = window.__party.x(v); return !!(q && q.r3 && !q.no3d); }, v), until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(100); } return false; };
  const drawn = v => c.ev(v => { const q = window.__party.x(v), r = q && q.r3 && q.r3.renderer; if (q) q.ema = 0.016; return !!r && r.info.render.calls > 0 && r.domElement.isConnected && r.domElement.width > 1; }, v);
  const go = async k => { await c.ev(k => { window.__links = 0; window.__party.lobby.pickGame(k); }, k); await sleep(200); await c.ev(() => window.__party.lobby.start()); const ok = await until(() => is3(G[k][0]), 15000) && await until(() => drawn(G[k][0]), 8000); await sleep(700); return ok; }, leave = async () => { await c.ev(() => window.__party.lobby.toLobby()); await sleep(500); };
  // 同一张固定的图，在别的游戏用过这份画面之前 / 之后各画一次：每个点都要一样（设定没有留下来）
  const pic = aa => c.ev(async aa => { if (!window.THREE) await window.__party.x('cmLoad3')(); const T = THREE, r = new T.WebGLRenderer({ antialias: aa, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.setSize(200, 200, false); const s = new T.Scene(); s.background = new T.Color(0x224466); s.fog = new T.Fog(0x224466, 5, 30); const cam = new T.PerspectiveCamera(45, 1, 0.1, 100); cam.position.set(0, 3, 8); cam.lookAt(0, 1, 0); s.add(new T.HemisphereLight(0xffffff, 0x8877aa, 1)); const sun = new T.DirectionalLight(0xffffff, 2); sun.position.set(-3, 6, 4); s.add(sun);
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const q = cv.getContext('2d'); q.fillStyle = '#c33'; q.fillRect(0, 0, 32, 32); q.fillStyle = '#3c3'; q.fillRect(0, 0, 16, 16); const tex = new T.CanvasTexture(cv), fl = new T.Mesh(new T.PlaneGeometry(12, 12), new T.MeshLambertMaterial({ map: tex })); fl.rotation.x = -Math.PI / 2; s.add(fl);
    const b = new T.Mesh(new T.BoxGeometry(1.5, 1.5, 1.5), new T.MeshPhongMaterial({ color: 0x55aaff, transparent: true, opacity: 0.6 })); b.position.set(1.5, 1, 0); s.add(b); const sp = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshToonMaterial({ color: 0xffaa33 })); sp.position.set(-1.5, 1, 0); s.add(sp);
    r.render(s, cam); const gl = r.getContext(), p = new Uint8Array(200 * 200 * 4); gl.readPixels(0, 0, 200, 200, gl.RGBA, gl.UNSIGNED_BYTE, p); let h = 0, lit = 0; for (let i = 0; i < p.length; i++) { h = (h * 31 + p[i]) | 0; if (i % 4 === 0 && p[i] !== 0x22) lit++; } [fl.geometry, fl.material, tex, b.geometry, b.material, sp.geometry, sp.material].forEach(o => o.dispose()); r.dispose(); return h + ':' + lit; }, aa);
  const P0 = old ? null : [await pic(false), await pic(true)];
  for (const k of ks) {
    const [v, off] = G[k]; let o = await go(k); const l1 = await c.ev(() => window.__links); say(k + ' opens in 3D and draws', o, 'programs linked ' + l1); await c.ev(v => { window.__old = window.__party.x(v).r3.renderer; }, v); await leave(); let n = await count(), p = await pool();
    say(k + ' left: at most 2 pictures kept, nothing of the game left in them', old ? n.live === 0 : n.live <= 2 && clean(p), JSON.stringify(n) + ' ' + JSON.stringify(p));
    if (off) {
      o = await go(k); const l2 = await c.ev(() => window.__links); say(k + ' opens in 3D again', o); if (!old) say(k + ' second time: same picture, shaders not compiled again', n.made === (await count()).made && l2 < Math.max(1, l1), 'linked first ' + l1 + ', again ' + l2);
      if (!old) say(k + ' the old handle cannot draw into the new game', await c.ev(v => { const r = window.__party.x(v).r3, a = window.__old, n0 = r.renderer.info.render.calls; r.renderer.info.autoReset = false; const c0 = r.renderer.info.render.calls; a.render(r.scene || r.s, r.cam || r.camera || r.c); a.setSize(7, 7); a.dispose(); const same = r.renderer.info.render.calls === c0 && r.renderer.domElement.width !== 7 && a.domElement !== r.renderer.domElement; r.renderer.info.autoReset = true; return same; }, v));
      await c.ev(f => window.__party.x(f)(), off); await sleep(500); n = await count(); p = await pool();
      say(k + ' switched to 2D: picture given back, still playing', (old ? n.live === 0 : n.live <= 2 && clean(p)) && await c.ev(v => !!window.__party.x(v) && !window.__party.x(v).r3, v), JSON.stringify(n) + ' ' + JSON.stringify(p)); await leave();
      if (k === ks[ks.length - 1] || k === 'hook') { say(k + ' after a 2D switch the next game is 3D', await go(k)); await leave(); }
    }
  }
  if (part !== 'a') {
    await c.ev(() => { window.__pk = window.__party.x('chxPick')({ cur: '🦊' }); }); say('character picker in 3D', await until(() => c.ev(() => window.__pk.is3()), 15000)); await sleep(500); await c.ev(() => window.__pk.close()); await sleep(300);
    if (!old) { const m0 = (await count()).made; await c.ev(() => { window.__gfxPool = 0; }); say('sharing switched off: hook still opens', await go('hook')); await leave(); const q = await count(); say('sharing switched off: own picture, released on leaving (the old way)', q.made === m0 + 1 && q.live <= 2, JSON.stringify(q)); say('sharing switched off: the fixed picture is the same as with sharing', (await pic(false)) === P0[0] && (await pic(true)) === P0[1]); await c.ev(() => { window.__gfxPool = null; }); }
  }
  if (!old) { const P1 = [await pic(false), await pic(true)]; say('a fixed picture drawn before and after all the games: every pixel the same (no setting left behind)', P1[0] === P0[0] && P1[1] === P0[1] && +P0[0].split(':')[1] > 2000, JSON.stringify([P0, P1])); }
  const n = await count(true), p = await pool(); say('at the end: only the kept pictures (2 at most), both empty', old ? n.live === 0 : n.live <= 2 && clean(p), JSON.stringify(n) + ' ' + JSON.stringify(p)); say('old renderers are collected (shared materials forgot them)', n.held <= (old ? 1 : 3), JSON.stringify(n));
  if (!old) say('pictures made in total: 2 kinds' + (part !== 'a' ? ' + picker + 1 unshared' : ''), n.made <= (part !== 'a' ? 6 : 2), n.made);
  say('no "too many contexts" warning', !logs.some(t => /Too many active WebGL/.test(t))); say('one release per renderer', logs.filter(t => /INVALID_OPERATION: loseContext/.test(t)).length === 0, logs.filter(t => /loseContext/.test(t)).length);
  const e = await done([c]); console.log(bad && !old ? 'BAD ' + bad : 'all ok'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
