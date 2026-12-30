// ✈️ sw.js：没网打得开、有网一定是最新版（纯 node，假的浏览器，几秒）。node test/t_sw.js；旧的来比：SW=旧的 sw.js
const fs = require('fs'), path = require('path'), vm = require('vm'), src = fs.readFileSync(process.env.SW || path.join(__dirname, '..', 'sw.js'), 'utf8');
let bad = 0; const say = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x)); }, flush = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); await new Promise(r => setImmediate(r)); };
class Res { constructor(b, o = {}) { this.b = b; this.status = o.status || 200; this.ok = this.status < 300; this.half = o.half; } clone() { return new Res(this.b, this); } static error() { return new Res('', { status: 599 }); } }
// net(网址) = 这一次上网会怎样；T = 假的时钟（秒表只有 go 才走）
function make(net, q = '') {
  const w = { store: new Map(), hits: [], T: [], now: 0, on: {} }, key = u => (typeof u === 'string' ? u : u.url).replace(/^\.\/index\.html$/, 'PAGE');
  const C = { match: async u => (w.store.has(key(u)) ? new Res(w.store.get(key(u))) : undefined), put: async (u, r) => { if (r.half) throw Error('断了'); w.store.set(key(u), r.b); } };
  const self = { location: { origin: 'https://x.io', search: q, href: 'https://x.io/jk/sw.js' + q }, addEventListener: (n, f) => (w.on[n] = f), skipWaiting() { w.skip = 1; }, clients: { claim() { w.claim = 1; } } };
  vm.runInNewContext(src, { self, caches: { open: async () => C, keys: async () => ['jkp-v1'], delete: async () => {} }, URL, Response: Res, Promise, console, setTimeout: (f, ms, ...a) => { w.T.push([w.now + ms, () => f(...a)]); }, fetch: r => { w.hits.push(typeof r === 'string' ? r : r.url); return w.net(typeof r === 'string' ? r : r.url); } });
  w.net = net; w.go = async ms => { w.now += ms; const L = w.T.filter(t => t[0] <= w.now); w.T = w.T.filter(t => t[0] > w.now); L.forEach(t => t[1]()); await flush(); };
  w.install = async () => { let p; w.on.install({ waitUntil: x => (p = x) }); await p; };
  w.get = async (url = 'https://x.io/jk/', mode = 'navigate') => { const e = { wait: [], request: { method: 'GET', url, mode }, respondWith(p) { e.p = Promise.resolve(p).then(r => (e.res = r), () => (e.res = Res.error())); }, waitUntil: p => e.wait.push(p) }; w.on.fetch(e); await flush(); return e; }; return w;
}
const off = () => Promise.reject(TypeError('Failed to fetch')), page = (b, o) => async () => new Res(b, o), late = () => { let ok; const p = new Promise(r => (ok = r)); return [() => p, ok]; }, NO = r => !!r && r.status === 200 && /没有网/.test(r.b);
(async () => {
  { const w = make(off), e = await w.get('https://x.io/jk/?room=ABCD'); say('没有存过、没网：自己的「没有网」那一页，不是浏览器的错误页', NO(e.res), e.res && e.res.status); say('那一页不会被存起来', !w.store.size, [...w.store.keys()]); }
  { const w = make(off), e = await w.get('https://x.io/jk/', 'cors'); say('程式自己拿网页（不是打开）：没网照旧是错误，不会拿到「没有网」那一页', e.res && !NO(e.res), e.res); }
  { const w = make(off); w.store.set('PAGE', '旧'); const e = await w.get(); say('存过、没网：开存的那份', e.res && e.res.b === '旧', e.res); }
  { const w = make(page('新')); w.store.set('PAGE', '旧'); const e = await w.get(); await Promise.all(e.wait); say('有网：一定是最新的，也存起来', e.res && e.res.b === '新' && w.store.get('PAGE') === '新', [e.res, w.store.get('PAGE')]); say('下载完、存好以前，不会被手机关掉', e.wait.length > 0, e.wait.length); }
  { const [net, ok] = late(), w = make(net); w.store.set('PAGE', '旧'); const e = await w.get(); await w.go(4000); say('慢一点（4 秒）：继续等新的', !e.res, e.res); await w.go(5000); say('一直没有回音：开存的那份，不会一直白的', e.res && e.res.b === '旧', e.res); ok(new Res('新')); await flush(); await Promise.all(e.wait); say('新的后来到了：存起来，下次打开就是新的', w.store.get('PAGE') === '新', w.store.get('PAGE')); }
  { const [net, ok] = late(), w = make(net), e = await w.get(); await w.go(20000); say('没有存过、很慢：继续等，不会说没有网', !e.res, e.res); ok(new Res('新')); await flush(); say('到了就打开', e.res && e.res.b === '新', e.res); }
  { const w = make(page('坏了', { status: 503 })); w.store.set('PAGE', '旧'); let e = await w.get(); say('网站自己坏了：开存的那份', e.res && e.res.b === '旧' && w.store.get('PAGE') === '旧', e.res); w.store.clear(); e = await w.get(); say('网站坏了、没有存过：照旧给它的那页，也不存', e.res && e.res.status === 503 && !w.store.size, e.res); }
  { const w = make(page('一半', { half: 1 })); w.store.set('PAGE', '旧'); const e = await w.get(); await Promise.all(e.wait).catch(() => {}); await flush(); say('下载到一半断：存好的那份不会被盖掉', w.store.get('PAGE') === '旧', w.store.get('PAGE')); }
  { const w = make(page('x')); await w.install(); say('装 sw.js：整页和两个工具都存', w.store.size === 3 && w.store.has('PAGE') && w.skip, [...w.store.keys()]); const l = make(page('x'), '?e'); await l.install(); say('第一次打开先装的 sw.js?e：什么都不下载，不跟游戏抢网络', !l.hits.length && l.skip, l.hits); l.net = off; say('sw.js?e 装了、没网：也有「没有网」那一页', NO((await l.get()).res)); }
  { const w = make(off), e = await w.get('https://x.io/jk/privacy.html'); say('私隐说明：不管它', !e.p); }
  console.log(bad ? 'RED ' + bad : 'ALL GREEN'); process.exit(bad ? 1 : 0);
})();
