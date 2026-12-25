// From the tap to the first smooth second, twice in one session. HTML=x.html RATE=4 PLAY=7000 node flow.js hook '{"mode":"ffa","map":"forest"}'
// Real graphics card, CPU slowed RATE times, page runs like a phone (no test flag). Output: one FLOW line per tap + the worst freezes with what was running.
// if (!process.env.TRIAL_SKIP && require('fs').existsSync(__dirname + '/trial_cmd.sh') && !require('fs').existsSync(__dirname + '/tr_done')) { require('child_process').spawnSync('bash', [__dirname + '/trial_cmd.sh'], { stdio: 'inherit' }); process.exit(0); }
const { boot, client, sleep, done } = require('./flib');
const key = process.argv[2] || 'hook', opt = JSON.parse(process.argv[3] || '{}'), RATE = +process.env.RATE || 4, PLAY = +process.env.PLAY || 7000, TH = +process.env.TH || 50, ROUNDS = +process.env.ROUNDS || 2;
const V = { hook: 'gou', kart: 'kat', snipe: 'zj', movers: 'mvr', rush: 'ob', horde: 'hrd', hide: 'hid' }[key], TAG = process.env.TAG || '';
const init = () => {
  const E = window.__E = { raf: [], lt: [], gl: [], tx: [], marks: [], ctx: [], n: {} }, raf0 = window.requestAnimationFrame.bind(window), now = () => performance.now();
  (function tick() { E.raf.push(now()); raf0(tick); })();
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) E.lt.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); } catch {}
  const wrap = (P, cat) => { for (const k in cat) for (const f of cat[k].split(' ')) { const o = P[f]; if (typeof o === 'function') P[f] = function (...a) { const t = now(), r = o.apply(this, a), d = now() - t; E.n[k] = (E.n[k] || 0) + 1; if (f === 'linkProgram') E.gl.push([t, 0, 'link']); if (d > 0.15) E.gl.push([t, d, k]); if (d > 4 && k === 'text') E.tx.push([Math.round(t), Math.round(d), f, this.font, String(a[0]).slice(0, 12)]); return r; }; } };
  const G = { shader: 'compileShader linkProgram getProgramParameter getProgramInfoLog getShaderInfoLog getShaderParameter getActiveUniform getActiveAttrib getUniformLocation getAttribLocation', tex: 'texImage2D texSubImage2D texStorage2D generateMipmap compressedTexImage2D', buf: 'bufferData bufferSubData', draw: 'drawElements drawArrays drawElementsInstanced drawArraysInstanced', glwait: 'getError readPixels finish clientWaitSync getSyncParameter' };
  wrap(WebGL2RenderingContext.prototype, G); wrap(WebGLRenderingContext.prototype, G);
  wrap(CanvasRenderingContext2D.prototype, { text: 'fillText strokeText measureText', c2d: 'drawImage getImageData putImageData fill stroke' });
  wrap(HTMLCanvasElement.prototype, { c2d: 'toDataURL toBlob' });
  const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const t0 = now(), r = gc.call(this, t, ...a), d = now() - t0; if (/webgl/.test(t) && r && !this.__n) { this.__n = 1; E.ctx.push(new WeakRef(r)); E.gl.push([t0, d, 'newctx']); } return r; };
  const ih = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); Object.defineProperty(Element.prototype, 'innerHTML', { get: ih.get, set(v) { const t = now(); ih.set.call(this, v); const d = now() - t; if (d > 0.5) E.gl.push([t, d, 'html']); }, configurable: true });
  const ac = window.AudioContext || window.webkitAudioContext; if (ac) { const d0 = ac.prototype.decodeAudioData; ac.prototype.decodeAudioData = function (...a) { E.n.audio = (E.n.audio || 0) + 1; return d0.apply(this, a); }; }
  for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) { // when a whole picture is really drawn: on the page, not into a texture, not the 1-pixel preparation
    const en = P.enable, di = P.disable, bf = P.bindFramebuffer; P.enable = function (c) { if (c === 0x0C11) this.__sc = 1; return en.call(this, c); }; P.disable = function (c) { if (c === 0x0C11) this.__sc = 0; return di.call(this, c); }; P.bindFramebuffer = function (t, f) { this.__fb = f; return bf.call(this, t, f); };
    for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[f]; P[f] = function (...a) { if (E.want && !this.__sc && !this.__fb && this.canvas.isConnected && this.canvas.width > 1) { E.pic.push([E.want, now()]); E.want = ''; } return o.apply(this, a); }; }
  } E.pic = []; E.want = '';
  window.__mark = n => { E.marks.push([n, now()]); if (/^start/.test(n)) E.want = n.slice(5); };
};
(async () => {
  await boot({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', ...(process.env.SW ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']), '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'] });
  const c = await client('家凯', { raw: 1, init, perm: ['camera', 'microphone'] }), s = await c.page.context().newCDPSession(c.page);
  const until = async (f, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await sleep(50); } return false; };
  console.log('GL', await c.ev(() => { const g = document.createElement('canvas').getContext('webgl2'), d = g && g.getExtension('WEBGL_debug_renderer_info'); const r = g ? g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER) + ' parallel ' + !!g.getExtension('KHR_parallel_shader_compile') : 'none'; g && g.getExtension('WEBGL_lose_context') && g.getExtension('WEBGL_lose_context').loseContext(); return r; }), process.env.HTML);
  await c.ev(([k, o]) => window.__party.save(st => { st.game = k; st.opts = st.opts || {}; st.opts[k] = Object.assign({}, st.opts[k], o); if (k === 'hook' && o.mode !== 'duel') for (let i = 0; i < 3; i++) st.players.push({ id: 'bot' + i, name: '电脑' + i, bot: true, chips: 0 }); }), [key, opt]); await sleep(+process.env.LW || 6500); // the lobby may load the 3D tools here (new build)
  await s.send('Performance.enable'); const PM = [], pm = async n => { const m = Object.fromEntries((await s.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); PM.push([n, m]); };
  await s.send('Profiler.enable'); await s.send('Profiler.setSamplingInterval', { interval: 500 });
  await s.send('Emulation.setCPUThrottlingRate', { rate: RATE }); await sleep(400); await s.send('Profiler.start');
  await c.ev(() => { function __MARK() { const t = performance.now(); while (performance.now() - t < 40); return t; } window.__E.sync = __MARK(); });
  const kb = c.page.keyboard, press = async (k, ms = 60) => { await kb.down(k); await sleep(ms); await kb.up(k); }, mark = n => c.ev(n => window.__mark(n), n);
  const keep = () => c.ev(v => { const P = window.__party; for (const n of ['HRD', 'KAT', 'ZJ', 'OB', 'GOU']) try { P.x(n).SLOW = 1e9; } catch {} if (!window.__keep) window.__keep = setInterval(() => { try { const g = P.x(v); if (g) { g.noForce = 1; g.ema = 0.016; } } catch {} }, 50); }, V);
  for (let r = 1; r <= ROUNDS; r++) {
    await keep(); await pm('start' + r); await c.ev(r => { window.__mark('start' + r); window.__party.lobby.start(); }, r);
    if (key === 'hook') { await until(() => c.has('[data-gouhero="tie"]')); await sleep(2000); await c.ev(r => { window.__mark('pick' + r); window.__party.x('gouPickHero')('tie'); }, r); }
    const ok = await until(() => c.ev(v => { const g = window.__party.x(v); return !!(g && g.r3); }, V), 25000); await mark('3d' + r + (ok ? '' : '_NO')); await sleep(1200); await pm('up' + r); console.log('HID', TAG, key, 'round', r, 'scene ready -> first 3D picture (ms):', await c.ev(() => { try { const g = window.__party.x('GFX'); return g.hid + ' phases ' + g.hidT; } catch { return 'n/a'; } }));
    const T = Date.now(); let i = 0; while (Date.now() - T < PLAY) { await press('wdsa'[i % 4], 250); if (key === 'hook') { await press('k', 150); await press('j'); await press('l', 100); } if (key === 'snipe') { await press(' '); await press('j'); if (i % 3 === 1) await press('g'); } if (key === 'kart') { await press('Shift', 300); await press('e'); } if (key === 'rush') await press(' '); i++; }
    if (key === 'hook' && !process.env.NOKILL) { await c.ev(r => { window.__mark('kill' + r); window.__party.save(st => { const g = st.g, k = window.__party.me.id, v = g.ids.find(i => i !== k); g.ph = 'over'; g.win = k; g.rank = [k, ...g.ids.filter(i => i !== k)]; g.wins = { [k]: 3 }; g.fk = { v, k, h: 1, x: 900, y: 500, kx: 600, ky: 620 }; }); }, r); await sleep(4000); }
    await c.ev(r => { window.__mark('leave' + r); window.__party.lobby.toLobby(); }, r); await sleep(2500);
  }
  await mark('end');
  const { profile: p } = await s.send('Profiler.stop'); await s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  for (let i = 0; i < 2; i++) { await s.send('HeapProfiler.collectGarbage'); await sleep(200); }
  const R = await c.ev(() => { const E = window.__E, l = E.ctx.map(w => w.deref()).filter(Boolean); return { raf: E.raf, lt: E.lt, gl: E.gl, marks: E.marks, pic: E.pic, tx: E.tx, n: E.n, sync: E.sync, ctx: { made: E.ctx.length, live: l.filter(g => !g.isContextLost()).length, held: l.length }, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0 }; });
  const N = new Map(p.nodes.map(n => [n.id, n])); for (const n of p.nodes) for (const k of n.children || []) N.get(k).p = n.id;
  let t = p.startTime; const ts = p.timeDeltas.map(d => (t += d)); const mi = p.samples.findIndex(x => { let n = N.get(x); while (n) { if (n.callFrame.functionName === '__MARK') return true; n = N.get(n.p); } return false; }), off = ts[mi] / 1000 - R.sync;
  const nm = n => n.callFrame.functionName || '(anon:' + n.callFrame.lineNumber + ')';
  const agg = (a, b) => { const self = {}, inc = {}; for (let i = 0; i < ts.length; i++) { const x = ts[i] / 1000 - off; if (x < a || x > b) continue; const d = (p.timeDeltas[i + 1] || 0) / 1000; let n = N.get(p.samples[i]); self[nm(n)] = (self[nm(n)] || 0) + d; const seen = new Set(); while (n) { const k = nm(n); if (!seen.has(k) && !/^\(root|\(program|\(idle/.test(k)) { seen.add(k); inc[k] = (inc[k] || 0) + d; } n = N.get(n.p); } } const top = (o, n) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', '); return [top(self, 7), top(inc, 16)]; };
  const gl = (a, b, k) => R.gl.filter(g => g[0] >= a && g[0] < b && g[2] === k).reduce((n, g) => n + (k === 'link' ? 1 : g[1]), 0), cats = ['shader', 'tex', 'buf', 'text', 'c2d', 'html', 'newctx', 'glwait', 'draw'];
  const fr = R.raf, gaps = fr.slice(1).map((x, i) => [fr[i], x - fr[i]]);
  for (let i = 0; i < R.marks.length - 1; i++) {
    const [name, a] = R.marks[i], b = R.marks[i + 1][1]; if (/^3d|^leave|^end/.test(name) && !/^leave/.test(name)) continue;
    const end = /^(start|pick)/.test(name) ? (R.marks.find((m, j) => j > i && /^(kill|leave)/.test(m[0])) || R.marks[i + 1])[1] : b; // a start runs until the round is left
    const G = gaps.filter(g => g[0] + g[1] > a && g[0] < end); let smooth = -1; const rd = name.replace(/\D/g, ''), px = (R.pic.find(q => q[0] === rd) || [0, -1])[1], from = /^(start|pick)/.test(name) && px > 0 ? Math.max(a, px) : a;
    for (let j = 0; j < G.length; j++) { const t0 = Math.max(a, G[j][0]); if (t0 < from) continue; let ok = 1, k = j; for (; k < G.length && G[k][0] < t0 + 1000; k++) if (G[k][1] > TH) { ok = 0; break; } if (ok && (k < G.length || G.length && G[G.length - 1][0] + G[G.length - 1][1] >= t0 + 1000)) { smooth = t0 - a; break; } }
    const upto = smooth < 0 ? end : a + smooth + 1000, W = G.filter(g => g[0] < upto), long = Math.max(0, ...W.map(g => g[1])), frozen = W.filter(g => g[1] > TH).reduce((n, g) => n + g[1] - 17, 0), n50 = W.filter(g => g[1] > TH).length;
    const m3 = R.marks.find((m, j) => j > i && /^3d/.test(m[0])), t3 = /^(start|pick)/.test(name) && m3 ? ' | 3D up after ' + (m3[1] - a).toFixed(0) : '';
    console.log(`FLOW ${TAG} ${key} ${JSON.stringify(opt)} ${name} | smooth after ${smooth < 0 ? 'NEVER' : smooth.toFixed(0)} ms | first picture ${px < 0 ? '?' : (px - a).toFixed(0)} ms | longest frame ${long.toFixed(0)} ms | frozen ${frozen.toFixed(0)} ms in ${n50} frames${t3} | ` + cats.map(k => k + ' ' + gl(a, upto, k).toFixed(0)).join(' ') + ` links ${gl(a, upto, 'link')} | after smooth: longest ${Math.max(0, ...G.filter(g => g[0] >= upto).map(g => g[1])).toFixed(0)} links ${gl(upto, end, 'link')} shader ${gl(upto, end, 'shader').toFixed(0)}`);
    if (process.env.QUIET) continue;
    for (const g of G.filter(g => g[1] > TH).sort((x, y) => y[1] - x[1]).slice(0, +process.env.TOP || 4).sort((x, y) => x[0] - y[0])) { const [sf, ic] = agg(g[0], g[0] + g[1]); console.log(`   +${(g[0] - a).toFixed(0)} ms: frame ${g[1].toFixed(0)} ms | ` + cats.map(k => k + ' ' + gl(g[0], g[0] + g[1], k).toFixed(0)).join(' ') + ` links ${gl(g[0], g[0] + g[1], 'link')}\n      self: ${sf}\n      incl: ${ic}`); }
  }
  for (let i = 0; i + 1 < PM.length; i += 2) { const a = PM[i][1], b = PM[i + 1][1], d = k => ((b[k] - a[k]) * 1000).toFixed(0); console.log(`PAGE ${TAG} ${key} ${PM[i][0]} -> 3D + 1.2 s: main thread busy ${d('TaskDuration')} ms = script ${d('ScriptDuration')} + layout ${d('LayoutDuration')} (${b.LayoutCount - a.LayoutCount}x) + style ${d('RecalcStyleDuration')} (${b.RecalcStyleCount - a.RecalcStyleCount}x) + rest (paint, GC, compositing) ${((b.TaskDuration - a.TaskDuration - (b.ScriptDuration - a.ScriptDuration) - (b.LayoutDuration - a.LayoutDuration) - (b.RecalcStyleDuration - a.RecalcStyleDuration)) * 1000).toFixed(0)} | nodes ${a.Nodes} -> ${b.Nodes}`); }
  console.log('TEXT', TAG, key, JSON.stringify(R.tx.map(x => [x[0] - Math.round(R.marks[0][1]), ...x.slice(1)]).slice(0, 14)));
  const all = gaps.filter(g => g[0] > R.marks[0][1]).map(g => g[1]).sort((x, y) => x - y);
  console.log(`END ${TAG} ${key} | frames ${all.length} median ${all[all.length >> 1].toFixed(1)} p95 ${all[Math.floor(all.length * 0.95)].toFixed(0)} | contexts ${JSON.stringify(R.ctx)} | heap after ${R.heap} MB | calls ${JSON.stringify(R.n)}`);
  console.log('ERRORS', JSON.stringify(await done([c])));
})().catch(e => { console.log('CRASH', e.stack); process.exit(1); });
