// 私隐页：打得开、手机放得下、不会盖掉「没网也打得开」的那份游戏页
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright'), R = path.join(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { const p = q.url.split('?')[0], f = p === '/' ? 'home' : p.slice(1); if (f === 'home') { r.setHeader('content-type', 'text/html'); return r.end('<title>GAME</title>game'); } if (!['sw.js', 'privacy.html'].includes(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f === 'sw.js' ? 'text/javascript' : 'text/html'); r.end(fs.readFileSync(path.join(R, f))); });
  await new Promise(z => srv.listen(0, z)); const base = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), c = await b.newContext({ viewport: { width: 375, height: 667 } }), p = await c.newPage(); let bad = 0; const say = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x)); };
  await c.route(/unpkg\.com/, r => r.fulfill({ body: '//' })); await p.goto(base); await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(z => navigator.serviceWorker.addEventListener('controllerchange', z, { once: true })); }); await p.reload();
  const cached = () => p.evaluate(async () => (await (await caches.open('jkp-v1')).match('./index.html')).text());
  await p.goto(base + 'privacy.html'); const t = await p.evaluate(() => ({ t: document.title, w: document.documentElement.scrollWidth, x: document.body.innerText })); say('打得开，375 宽放得下', /私隐说明/.test(t.t) && t.w <= 375 && /English/.test(t.x), t.t + t.w); await p.waitForTimeout(400);
  const k = await cached(); say('没网用的那份还是游戏页', /GAME/.test(k), k.slice(0, 80)); await p.screenshot({ path: path.join(R, 'shots', 'priv.png'), fullPage: true });
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
