// 🌙 玩一整晚会不会越来越卡：同一页连续玩很多局，量有没有东西一直往上。node test/t_long.js [play|away|hall][:3d|mix][:old][:局数]
// play = 房间 → 游戏 → 成绩 → 再来一局 → 换游戏 → 回大厅再开房间；away = 切出去再回来 10 次、转横直 10 次；hall = 大厅放着 10 分钟（时钟调快）
// old = 拿 index.html 量，只印数字。名字全部是假的
const path = require('path'), fs = require('fs'), ARG = (process.argv[2] || 'play').split(':'), WHAT = ARG[0], OLD = ARG.includes('old'), D3 = !ARG.includes('mix'), NUM = +ARG.find(x => /^\d+$/.test(x)) || 0;
if (OLD) process.env.HTML = path.join(__dirname, '..', 'index.html');
const { boot, client, sleep, done } = require('./lib');
const T0 = Date.now(); let bad = 0; const out = [], put = s => { out.push(s); console.log(s); }, say = (t, ok, x = '') => { if (!ok && !OLD) bad++; put((ok ? 'ok   ' : OLD ? 'old-no ' : 'FAIL ') + t + (ok ? '' : ' ' + (typeof x === 'string' ? x : JSON.stringify(x)))); };
const note = () => { if (process.env.GITHUB_ACTIONS) try { fs.writeFileSync('/proc/' + process.ppid + '/fd/1', '::notice title=LONG ' + process.argv.slice(2).join(' ') + '::' + out.join('\n').replace(/%/g, '%25').replace(/\r?\n/g, '%0A').slice(0, 60000) + '\n'); } catch {} };
const init = `(() => {
  const L = window.__L = { iv: new Map(), raf: 0, rafN: {}, ac: [], gl: [], wk: 0, url: 0, http: {}, mut: 0, F: [] }; window.__wkQ = 'low';
  const si = window.setInterval, ci = window.clearInterval, src = () => (new Error().stack || '').split('\\n').slice(3, 5).map(x => x.trim().replace(/^at /, '').replace(/\\(?http:\\/\\/localhost:\\d+\\/?/, '(')).join(' < ');
  window.setInterval = function (f, ms, ...a) { const id = si.call(window, f, ms, ...a); L.iv.set(id, ms + 'ms ' + src()); return id; }; window.clearInterval = function (id) { L.iv.delete(id); return ci.call(window, id); };
  const ct = window.clearTimeout; window.clearTimeout = function (id) { L.iv.delete(id); return ct.call(window, id); };
  const ra = window.requestAnimationFrame; window.requestAnimationFrame = function (f) { return ra.call(window, t => { L.raf++; const k = f.name || String(f).slice(0, 46).replace(/\\s+/g, ' '); L.rafN[k] = (L.rafN[k] || 0) + 1; f(t); }); };
  let lt = 0; const fr = t => { if (lt) L.F.push(t - lt); if (L.F.length > 4000) L.F.splice(0, 2000); lt = t; ra.call(window, fr); }; ra.call(window, fr);
  for (const k of ['AudioContext', 'webkitAudioContext']) { const A = window[k]; if (A) window[k] = new Proxy(A, { construct(T, a, n) { const c = Reflect.construct(T, a, n); L.ac.push(new WeakRef(c)); return c; } }); }
  const W = window.Worker; window.Worker = new Proxy(W, { construct(T, a, n) { const w = Reflect.construct(T, a, n); L.wk++; const t = w.terminate; let d = 0; w.terminate = function () { if (!d) { d = 1; L.wk--; } return t.call(w); }; return w; } });
  const cu = URL.createObjectURL, ru = URL.revokeObjectURL; URL.createObjectURL = function (b) { L.url++; return cu.call(URL, b); }; URL.revokeObjectURL = function (u) { L.url--; return ru.call(URL, u); };
  const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const r = gc.call(this, t, ...a); if (r && /webgl/.test(t) && !r.__n) { r.__n = { tex: 0, buf: 0, prog: 0 }; L.gl.push(new WeakRef(r)); } return r; };
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (P) for (const [a, b, k] of [['createTexture', 'deleteTexture', 'tex'], ['createBuffer', 'deleteBuffer', 'buf'], ['createProgram', 'deleteProgram', 'prog']]) { const c = P.prototype[a], d = P.prototype[b]; P.prototype[a] = function () { if (this.__n) this.__n[k]++; return c.call(this); }; P.prototype[b] = function (x) { if (x && this.__n) this.__n[k]--; return d.call(this, x); }; }
  const fe = window.fetch; window.fetch = function (u, o) { let k = String(u && u.url || u).replace(/https?:\\/\\/[^/]+/, '').split('?')[0]; try { const b = JSON.parse(o.body); k += ' ' + (b.fn || (b.table ? b.table + ' ' + (b.op || b.act || '') : '')); } catch {} L.http[k] = (L.http[k] || 0) + 1; return fe.apply(this, arguments); };
  document.addEventListener('DOMContentLoaded', () => new MutationObserver(m => { L.mut += m.length; }).observe(document.body, { childList: true, subtree: true }));
})()`;
let endHall = null;
async function hallPage() { // 两个登入了的朋友都在大厅；量第一个
  const { chromium } = require('playwright'), start = require('./srv'), srv = await start({ lat: 5, live: true, html: process.env.HTML || path.join(__dirname, '..', 'party.html') }), B = await chromium.launch({ args: ['--js-flags=--expose-gc'] }), au = srv.db.au, D = srv.chal.db, errs = []; D.more = D.sport = true; D.uniq = true;
  const mk = name => { const u = au.mk('u' + (au.users.length + 1) + '@test.local', 'test-pass-1', {}), r = au.rpc('pp_start', { p_name: name, p_ch: ['🐼', '🐸'][au.users.length % 2], p_cv: 0, p_pid: null }, 'au-' + u.id); if (r.error) throw Error(r.error.message); D.users.push({ id: u.id, email: 'au ' + u.email }); D.people.set(u.id, name); D.face.set(u.id, { ch: au.people[u.id].ch, cv: 0 }); D.pid.set(u.id, au.people[u.id].pid); D.pids.set(au.people[u.id].pid, u.id); return u; };
  const open = async (u, first) => { const p = au.people[u.id], st = { 'pg.auth': au.ses(u), 'pg.me': { id: u.id, email: u.email, name: p.name, pid: p.pid, ch: p.ch, cv: 0, old: 0 }, 'pg.ch': p.ch, 'pg.cv': 0, 'pg.auSeen': true, 'pg.auMine': u.id, 'pg.newsSeen': '99.0.0' }, page = await (await B.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true })).newPage();
    await page.route(q => q.hostname !== 'localhost', r => (r.request().url().includes('unpkg.com') && r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.abort())); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
    await page.addInitScript(`window.__jkTest = 1; if (location.protocol !== 'about:' && !localStorage.getItem('__s')) { localStorage.setItem('__s', 1); const st = ${JSON.stringify(st)}; for (const k in st) localStorage.setItem(k, JSON.stringify(st[k])); }`); if (first) await page.addInitScript(init); await page.goto('http://localhost:' + srv.port + '/'); await page.waitForSelector('[data-nav=chal]', { timeout: 30000 }); return page; };
  const a = mk('阿一'), b = mk('阿二'), page = await open(a, 1); await open(b); await sleep(4000); endHall = async () => { await B.close(); srv.close(); return errs; }; return { page, ev: (f, x) => page.evaluate(f, x) };
}
(async () => {
  if (WHAT !== 'hall') await boot({ lat: 5, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
  const H = WHAT === 'hall' ? await hallPage() : await client('房主', { init, perm: ['camera', 'microphone'] }); H.cdp = await H.page.context().newCDPSession(H.page); await H.cdp.send('Performance.enable'); H.p = s => H.ev(s => window.__party.x(s), s);
  let A = null; const met = async () => Object.fromEntries((await H.cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const evs = async () => { const r = {}; for (const w of ['window', 'document', 'document.body', 'window.visualViewport']) { const o = await H.cdp.send('Runtime.evaluate', { expression: w }), l = (await H.cdp.send('DOMDebugger.getEventListeners', { objectId: o.result.objectId })).listeners; for (const x of l) { const k = w.replace('window.', '') + ':' + x.type + '@' + x.lineNumber + ':' + x.columnNumber; r[k] = (r[k] || 0) + 1; } } return r; };
  // 还活着的东西有几个（先强制回收）：画布几兆、几何、贴图、材质、3D 物件
  const live = async () => { const r = {}; for (const [k, e, f] of [['cvs', 'HTMLCanvasElement', 'a => +(a.reduce((s, c) => s + c.width * c.height * 4, 0) / 1048576).toFixed(1)'], ['cvsN', 'HTMLCanvasElement', 'a => a.length'], ['buf', 'ArrayBuffer', 'a => +(a.reduce((s, c) => s + c.byteLength, 0) / 1048576).toFixed(1)'], ['geo', 'THREE.BufferGeometry', 'a => a.length'], ['tx', 'THREE.Texture', 'a => a.length'], ['mat', 'THREE.Material', 'a => a.length'], ['o3', 'THREE.Object3D', 'a => a.length'], ['det', 'Element', 'a => a.filter(e => !e.isConnected).length'], ['detR', 'Element', `a => { const r = {}; for (const e of a) if (!e.isConnected && !e.parentNode) { const k = e.tagName + (e.id ? '#' + e.id : '') + '.' + String(e.className && e.className.baseVal == null ? e.className : '').slice(0, 24) + '(' + e.getElementsByTagName('*').length + ')'; r[k] = (r[k] || 0) + 1; } return Object.entries(r).sort((a, b) => b[1] - a[1]).slice(0, 14).map(x => x.join('×')).join(' '); }`]]) {
    const o = await H.cdp.send('Runtime.evaluate', { expression: `typeof ${e.split('.')[0]} === 'undefined' ? null : ${e}.prototype`, objectGroup: 'q' }); if (!o.result.objectId) { r[k] = 0; continue; } const q = await H.cdp.send('Runtime.queryObjects', { prototypeObjectId: o.result.objectId, objectGroup: 'q' }); r[k] = (await H.cdp.send('Runtime.callFunctionOn', { objectId: q.objects.objectId, functionDeclaration: `function () { return (${f})(this); }`, returnByValue: true })).result.value; } await H.cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'q' }); return r; };
  const meas = async () => { for (let i = 0; i < 3; i++) { await H.cdp.send('HeapProfiler.collectGarbage'); await sleep(150); } const e = await evs(), m0 = await H.ev(() => { const L = window.__L; L.raf = 0; L.rafN = {}; L.F.length = 0; L.mut = 0; }); await sleep(1500);
    const o = await H.ev(() => { const L = window.__L, f = L.F.slice().sort((a, b) => a - b), ac = L.ac.map(w => w.deref()).filter(Boolean), gl = L.gl.map(w => w.deref()).filter(Boolean), S = window.__party.state(); return { iv: L.iv.size, ivL: [...L.iv.values()], raf: +(L.raf / Math.max(1, L.F.length)).toFixed(2), rafN: L.rafN, ac: ac.filter(c => c.state !== 'closed').length, gl: gl.filter(g => !g.isContextLost()).length, glHeld: gl.length, wk: L.wk, url: L.url, f50: +(f[f.length >> 1] || 0).toFixed(1), f95: +(f[Math.floor(f.length * .95)] || 0).toFixed(1), mut: L.mut, S: S ? JSON.stringify(S).length : 0, ls: JSON.stringify(localStorage).length, dom: document.getElementsByTagName('*').length, sty: document.querySelectorAll('style').length }; });
    const m = await met(); return { heap: +(m.JSHeapUsedSize / 1048576).toFixed(1), nodes: m.Nodes, lis: m.JSEventListeners, aud: m.AudioHandlers, docs: m.Documents, ev: Object.values(e).reduce((a, b) => a + b, 0), evL: e, ...o, ...(await live()) }; };
  const KEYS = ['heap', 'cvs', 'cvsN', 'buf', 'geo', 'tx', 'mat', 'o3', 'det', 'nodes', 'dom', 'lis', 'ev', 'iv', 'raf', 'ac', 'aud', 'gl', 'glHeld', 'wk', 'url', 'sty', 'S', 'ls', 'mut', 'f50', 'f95'], R = [], row = (t, r) => { R.push(r); put(t.padEnd(14) + KEYS.map(k => k + '=' + r[k]).join(' ')); };
  const diff = (a, b) => { const c = {}; for (const x of a.ivL) c[x] = (c[x] || 0) - 1; for (const x of b.ivL) c[x] = (c[x] || 0) + 1; const e = {}; for (const k of new Set([...Object.keys(a.evL), ...Object.keys(b.evL)])) { const d = (b.evL[k] || 0) - (a.evL[k] || 0); if (d) e[k] = d; } return { 计时器: Object.fromEntries(Object.entries(c).filter(x => x[1])), 监听: e, raf: b.rafN }; };
  const fin = async () => { put('BAD ' + bad); put('ERRORS ' + JSON.stringify(endHall ? await endHall() : await done([H]))); note(); process.exit(0); };

  if (WHAT === 'play') {
    const G = D3 ? ['hook', 'kart', 'hide', 'rush', 'hao'] : ['tug', 'shoot', 'quiz', 'snake', 'crew', 'snipe', 'draw', 'blast', 'bomb', 'horde'], N = NUM || (D3 ? 25 : 30), every = 5, GF = {}, ends = [];
    A = await client('阿一', { room: (await H.st()).code, init: "window.__wkQ='low'" }); await sleep(800); await H.click('#bot', 300);
    // 先热身一次（每个游戏第一次会载入自己的东西，不算漏）
    const play = async (k, i) => {
      const again = i >= 0 && i % 5 === 2; if ((await H.st()).phase === 'lobby') { await H.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); } await H.ev(() => window.__party.lobby.start()); await sleep(3600);
      await H.ev(() => { window.__L.F.length = 0; }); const a = await met(); await sleep(1800); const b = await met(), g = await H.ev(() => { const L = window.__L, f = L.F.slice().sort((a, b) => a - b), c = L.gl.map(w => w.deref()).filter(g => g && !g.isContextLost()); return { n: f.length, f50: f[f.length >> 1] || 0, f95: f[Math.floor(f.length * .95)] || 0, gl: c.map(g => g.__n) }; });
      (GF[k] = GF[k] || []).push({ i, js: +((b.ScriptDuration - a.ScriptDuration) * 1000 / Math.max(1, g.n)).toFixed(2), f50: +g.f50.toFixed(0), f95: +g.f95.toFixed(0), tex: g.gl.map(x => x.tex).join('+'), buf: g.gl.map(x => x.buf).join('+'), prog: g.gl.map(x => x.prog).join('+') });
      await H.ev(() => window.__party.save(st => { const g = st.g; if (!g || !g.ids) return false; g.rank = g.rank || g.ids.slice(); g.ph = ['shoot', 'snake', 'tug', 'blast'].includes(st.game) ? 'done' : 'over'; g.win = g.win || g.ids[0]; g.winner = g.winner == null ? 0 : g.winner; g.results = g.results || {}; })); await sleep(1300); if (await H.has('#app .endcard')) ends.push(k);
      if (again) { await H.ev(() => window.__party.lobby.start()); await sleep(2500); } // 再来一局
      await H.ev(() => window.__party.lobby.toLobby()); await sleep(900);
    };
    for (const k of G) await play(k, -1); await sleep(1500); const zero = await meas(); row('热身后', zero);
    for (let i = 0; i < N; i++) { if (Date.now() - T0 > 470000) { put('时间到，只玩了 ' + i + ' 局'); break; } await play(G[i % G.length], i);
      if (i % every === every - 1) { if (i % 10 === 9) { // 回首页再开一间
          await H.p('window.__party.lobby.exit()'); await sleep(700); await H.p('void createRoom()'); await (await H.page.waitForSelector('.lobby', { timeout: 9000 })).dispose(); /* 不放掉的话，测试自己会一直抓着旧的画面 */ await sleep(300); const c = (await H.st()).code; await A.ev(c => window.__party.x('joinRoom')(c), c); await sleep(900); await H.click('#bot', 300); }
        await sleep(1200); row('第 ' + (i + 1) + ' 局后', await meas()); } }
    const last = R[R.length - 1]; put('多了什么：' + JSON.stringify(diff(zero, last))); put('不在画面上可是还活着的：' + last.detR); put('有成绩卡：' + ends.length + ' 次 ' + [...new Set(ends)].join(' '));
    for (const k in GF) put(k + '：' + GF[k].map(x => `#${x.i + 1} js${x.js} ${x.f50}/${x.f95}ms tex${x.tex} buf${x.buf} prog${x.prog}`).join(' | '));
    const up = k => { const v = R.map(r => r[k]); return v.slice(2).every((x, i) => x >= v[i + 1]) && v[v.length - 1] > v[1]; }; put('一直往上的：' + KEYS.filter(up).join(' '));
    for (const k of ['ev', 'iv', 'ac', 'gl', 'wk']) say('玩了 ' + N + ' 局，' + k + ' 没有变多', last[k] <= zero[k], [zero[k], last[k]]);
    await fin();
  }
  if (WHAT === 'away') {
    A = await client('阿一', { room: (await H.st()).code, init: "window.__wkQ='low'" }); await sleep(800); await H.click('#bot', 300);
    const hide = async v => { await H.ev(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event(v ? 'pagehide' : 'pageshow')); }, v); };
    for (const k of ['room', 'hook', 'kart', 'hide']) {
      if (k !== 'room') { await H.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); await H.ev(() => window.__party.lobby.start()); await sleep(4500); }
      const gl = () => H.ev(() => window.__L.gl.map(w => w.deref()).filter(g => g && !g.isContextLost()).map(g => JSON.stringify(g.__n)).join(' ')); const z = await meas(); row(k + ' 开始', z); put('   gl ' + await gl());
      for (let i = 0; i < 10; i++) { await hide(true); await sleep(300); await hide(false); await sleep(450); } await sleep(1500); const v = await meas(); row(k + ' 切出去×10', v); put('   gl ' + await gl()); put('   多了 ' + JSON.stringify(diff(z, v)));
      for (let i = 0; i < 10; i++) { await H.page.setViewportSize(i % 2 ? { width: 390, height: 760 } : { width: 760, height: 390 }); await sleep(500); } await sleep(1500); const w = await meas(); row(k + ' 转×10', w); put('   gl ' + await gl()); put('   多了 ' + JSON.stringify(diff(v, w)));
      for (const q of ['ev', 'iv', 'ac', 'gl', 'wk']) say(k + ' 切出去和转横直以后，' + q + ' 没有变多', w[q] <= z[q], [z[q], v[q], w[q]]); say(k + ' 每格的 rAF 没有变多', w.raf <= z.raf + .3, [z.raf, v.raf, w.raf]);
      if (k !== 'room') { await H.ev(() => window.__party.lobby.toLobby()); await sleep(900); }
    }
    await fin();
  }
  if (WHAT === 'stay') { // 同一局放着打：显卡里的贴图、几何有没有一直往上（人物远近那几级会慢慢补齐，补齐就要停）
    await H.click('#bot', 300); await H.click('#bot', 300); const Q = ['hook', 'kart', 'hide', 'rush'].filter(k => ARG.length < 2 || !ARG.some(x => ['hook', 'kart', 'hide', 'rush'].includes(x)) || ARG.includes(k));
    for (const k of Q) { await H.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); await H.ev(() => window.__party.lobby.start()); await sleep(4000); const L = [];
      for (let i = 0; i <= 8; i++) { await H.cdp.send('HeapProfiler.collectGarbage'); const m = await met(); L.push({ s: 4 + i * 12, heap: +(m.JSHeapUsedSize / 1048576).toFixed(1), nodes: m.Nodes, ...(await H.ev(() => { const g = window.__L.gl.map(w => w.deref()).filter(g => g && !g.isContextLost()), S = window.__party.state(), f = window.__L.F.splice(0).sort((a, b) => a - b); return { ...(g[0] || {}).__n, f50: Math.round(f[f.length >> 1] || 0), ph: S.g && S.g.ph, r: S.g && S.g.round }; })) }); if (i < 8) { for (let j = 0; j < 4; j++) { await H.page.setViewportSize(i >= 4 && j % 2 ? { width: 760, height: 390 } : { width: 390, height: 760 }); await sleep(3000); } } }
      put(k + '（头 5 次没转，后面一直转横直）\n   ' + L.map(x => JSON.stringify(x)).join('\n   ')); await H.page.setViewportSize({ width: 390, height: 760 }); await H.ev(() => window.__party.lobby.toLobby()); await sleep(900); }
    await fin();
  }
  if (WHAT === 'hall') { // 首页放着：登入、挑战、谁在线全部照上线的开关开着；真的时间，不调快（调快连动画也快，重画次数会假）
    const T = [], min = NUM || 8, z = await meas(); row('大厅 开始', z);
    for (let i = 0; i < min; i++) { await H.ev(() => { const L = window.__L; L.http = {}; L.mut = 0; L.raf = 0; L.F.length = 0; }); const a = await met(); await sleep(60000); const b = await met(), r = await H.ev(() => ({ http: window.__L.http, mut: window.__L.mut, raf: window.__L.raf })); T.push({ 分: i + 1, 改画面: r.mut, 问服务器: Object.values(r.http).reduce((x, y) => x + y, 0), rAF每秒: +(r.raf / 60).toFixed(1), 排版每秒: +((b.LayoutCount - a.LayoutCount) / 60).toFixed(1), 算样式每秒: +((b.RecalcStyleCount - a.RecalcStyleCount) / 60).toFixed(1), js每秒毫秒: +((b.ScriptDuration - a.ScriptDuration) * 1000 / 60).toFixed(1), 问什么: r.http }); put(JSON.stringify(T[T.length - 1])); }
    const w = await meas(); row('大厅 ' + min + ' 分后', w); put('   多了 ' + JSON.stringify(diff(z, w))); say('放着：一分钟问服务器没有越来越多', T[T.length - 1].问服务器 <= T[0].问服务器 + 3, T.map(t => t.问服务器)); say('放着：计时器、监听没有变多', w.iv <= z.iv && w.ev <= z.ev, [z.iv, w.iv, z.ev, w.ev]);
    await fin();
  }
})().catch(e => { console.log('CRASH', e.stack); put('FAIL crash ' + e.message); note(); process.exit(1); });
