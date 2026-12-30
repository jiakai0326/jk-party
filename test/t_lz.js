// 💤 游戏那几包还在后面下载的时候（app.js 开头的 lz*、joinRoom 等到齐那一段）：断线、切去 WhatsApp 再回来、一直断。纯 node，几秒。node test/t_lz.js
// 做法：把 app.js 那几行原封不动拿出来跑，时钟和页面是假的。真的浏览器那份在 t_net1.js
const fs = require('fs'), path = require('path'), src = fs.readFileSync(process.env.SRC || path.join(__dirname, '..', 'src', 'app.js'), 'utf8').replace(/\r\n/g, '\n');
const cutS = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw Error('找不到 ' + (i < 0 ? a : b)); return src.slice(i, j); };
const HEAD = cutS('  var lzO = []', '  const _q = ').replace("'@lzg'", '{ $n: 400, a: [0, 1, 2] }'), JOIN = cutS('    if (!lzIn()) { const w = await lzWait', '    const { error: e2, stop: s2 }');
let bad = 0; const say = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x)); };
// 假的页面：els = 到了哪几包（最后那包可能只有一半）。tick(时间) 每次睡醒以前叫，可以加东西、把时钟拨快（= 手机把整页停住）
const make = tick => {
  const w = { now: 1e6, els: [], other: false, rs: 'loading', toast: [], said: [], out: '', reload: 0, net: true, ss: {}, t0: 1e6 };
  const el = (id, text, full) => ({ id, textContent: text, childNodes: [{ length: text.length }], get nextElementSibling() { const i = w.els.indexOf(this); return w.els[i + 1] || (w.other ? {} : null); }, remove() { w.els = w.els.filter(e => e !== this); } });
  w.add = (id, text) => w.els.push(el(id, text));
  const env = { window: { __elT: 0 }, performance: { now: () => w.now }, Date: { now: () => w.now }, setTimeout: (f, ms) => { setImmediate(() => { w.now += ms; tick && tick(w); f(); }); return 1; },
    document: { get readyState() { return w.rs; }, getElementById: id => w.els.find(e => e.id === id) || null, querySelectorAll: () => w.els }, fx: { toast: s => w.toast.push(s) }, loading: s => w.said.push(s),
    sessionStorage: { getItem: k => (k in w.ss ? w.ss[k] : null), setItem: (k, v) => { w.ss[k] = String(v); }, removeItem: k => { delete w.ss[k]; } }, history: { replaceState() {} }, store: { set() {} }, location: { pathname: '/', reload() { w.reload++; } }, home: s => { w.out = s; }, navigator: { get onLine() { return w.on !== false; } }, fetch: () => (w.net ? Promise.resolve({}) : Promise.reject(Error('x'))), LZ_SORRY: '网络断了一下，游戏没有下载完。' };
  Object.assign(w, Function(...Object.keys(env), HEAD + `; let joinN = 1; const join = async (c, my = 1) => { ${JOIN}; return 'in'; }; return { Lz, lzWait, join, lzO, leave() { joinN++; } };`)(...Object.values(env))); return w;
};
(async () => {
  { const w = make(); w.add('lz0', 'lzT[0]=1;'); w.add('lz1', 'lzT[1]=function(){ret'); let e0 = '', e1 = ''; try { w.Lz(0); } catch (e) { e0 = e.message; } say('前面那包到齐了：可以读', !e0 && w.lzO[0], e0);
    w.other = true; /* 弹出一张卡：接在网页最后面 */ try { w.Lz(1); } catch (e) { e1 = e.message; } say('只到一半的那包：后面有弹出来的卡也不可以读', !w.lzO[1] && w.els.length === 1 && /还没下载好/.test(e1), [e1, w.lzO, w.els.length]); }
  { const w = make(w => { if (w.now > w.t0 + 4000 && !w.els.some(e => e.id === 'lzEnd')) w.add('lzEnd', ''); }); w.add('lz0', 'x'); say('慢一点到齐：进得去', (await w.join('ABCD')) === 'in' && !w.reload, w.out); }
  { let n = 0; const w = make(w => { n++; if (n === 3) w.now += 60000; if (n > 3 && n < 8) w.add('lz' + n, 'xxxx'); if (n === 8) w.add('lzEnd', ''); }); w.add('lz0', 'x'); const r = await w.join('ABCD'); say('下载到一半切去别的 app 一分钟，回来接着下载：不可以当成断了重来', r === 'in' && !w.reload, { reload: w.reload, out: w.out }); }
  { let n = 0; const w = make(w => { if (++n === 3) w.now += 60000; }); w.add('lz0', 'x'); await w.join('ABCD'); say('切走再回来，真的断了：10 秒里面自己重新下载', w.reload === 1 && w.now - w.t0 < 60000 + 10000, { reload: w.reload, ms: w.now - w.t0 }); }
  { const w = make(); w.add('lz0', 'x'); await w.join('ABCD'); say('停住 15 秒：自己重新下载', w.reload === 1 && w.now - w.t0 < 17000, [w.reload, w.now - w.t0]); }
  { const ss = {}; let auto = 0, out = ''; for (let i = 0; i < 6 && !out; i++) { const w = make(); w.ss = ss; w.rs = 'complete'; w.add('lz0', 'x'); await w.join('ABCD'); auto += w.reload; out = w.out; } say('一直断：自己试两次，然后讲清楚', auto === 2 && /没有下载完/.test(out), [auto, out]);
    const w = make(); w.ss = ss; w.rs = 'complete'; w.add('lz0', 'x'); await w.join('ABCD'); say('讲清楚以后他再按「进去玩」：真的再下载一次，不是一直讲同一句', w.reload === 1, [w.reload, w.out]); }
  { const w = make(w => { if (w.now > w.t0 + 1000) w.leave(); }); w.add('lz0', 'x'); await w.join('ABCD'); say('等的时候他按了别的：不会把他拉回去', !w.reload && !w.out, [w.reload, w.out]); }
  for (const [t, k] of [['手机自己知道没网', 'on'], ['手机以为有网，其实连不到', 'net']]) { const w = make(); w[k] = false; w.rs = 'complete'; w.add('lz0', 'x'); await w.join('ABCD'); say(t + '：不重开网页，讲清楚', !w.reload && /没有下载完/.test(w.out), [w.reload, w.out]); }
  console.log(bad ? 'RED ' + bad : 'ALL GREEN'); process.exit(bad ? 1 : 0);
})();
