// ✈️ 让网页没网也打得开（2026-12-16）。只存：这一页、联机工具、3D 工具。房间资料不经过这里。
// 页面：先上网拿最新的，拿不到才用存起来的那份（所以有网的时候永远是最新版）。
// unpkg / jsdelivr / Google 字体：网址里有版本号，存一次一直用。
const C = 'jkp-v1';
const PRE = ['https://unpkg.com/@supabase/supabase-js@2.49.4/dist/umd/supabase.js', 'https://unpkg.com/three@0.158.0/build/three.min.js'];
// 第一次打开，页面还在下载时先装的是 sw.js?e（src/early.js）：什么都不下载，只为了没网时看得到 NO 那一页。整页到齐以后 app.js 照旧装 sw.js，那时才存整份
const LITE = !!self.location.search;
// 还没有存过、又没有网：给这一页，不要掉去浏览器自己的错误页。真的连得到（拿得到 version.json）才重开，网址不变，所以房间和挑战的链接还在。这一页不会存起来
const NO = `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>朋友局 · JK 派对</title>
<style>body{margin:0;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;box-sizing:border-box;text-align:center;background:#7cbfff;color:#0d1b3d;font:17px/1.6 -apple-system,system-ui,sans-serif}b{font-size:26px}p{margin:0;max-width:19em}button{margin-top:10px;min-height:52px;padding:0 34px;border:0;border-radius:26px;background:#1f55ee;color:#fff;font:700 18px/1 -apple-system,system-ui,sans-serif}@media(prefers-color-scheme:dark){body{background:#070b22;color:#fff}}</style>
<b>没有网</b><p id="t">游戏还没有下载完，要有网才打得开。连上了会自己再试，不用关掉。</p><button id="b">再试一次</button>
<script>var T=document.getElementById('t'),on=0;function go(me){if(on)return;on=1;if(me)T.textContent='正在试…';var d=0,f=function(ok){if(d)return;d=1;on=0;if(ok)location.reload();else if(me)T.textContent='还是没有网。连上了会自己再试，不用关掉。'};setTimeout(f,8000);fetch('version.json?'+Date.now(),{cache:'no-store'}).then(function(r){f(r.ok)},function(){f()})}
document.getElementById('b').onclick=function(){go(1)};addEventListener('online',function(){go()});document.addEventListener('visibilitychange',function(){if(!document.hidden)go()});setInterval(function(){if(!document.hidden)go()},4000)</script>`;
self.addEventListener('install', e => {
  self.skipWaiting(); if (LITE) return;
  e.waitUntil(caches.open(C).then(c => Promise.all([
    fetch('./', { cache: 'reload' }).then(r => r.ok && c.put('./index.html', r)).catch(() => {}),
    ...PRE.map(u => fetch(u).then(r => r.ok && c.put(u, r)).catch(() => {})),
  ])));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (/\/privacy\.html$/.test(u.pathname)) return; // 私隐说明是另外一页：不可以存成没网时的游戏页
  if (u.origin === self.location.origin) {
    if (r.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname)) {
      let put; const net = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); put = caches.open(C).then(c => c.put('./index.html', cp)); } return res; });
      const old = () => caches.open(C).then(c => c.match('./index.html')).catch(() => null);
      e.waitUntil(net.then(() => put).catch(() => {})); // 存到完才可以睡：网络慢的时候下载很久
      // 8 秒完全没有回音（连着 WiFi 可是没有网）或网站自己坏了（5xx）：有存就先开存的，不要一直白的。新的到了照样存起来，下次就是新的
      e.respondWith(Promise.race([net, new Promise(z => setTimeout(z, 8000))]).catch(() => null).then(async res => (res && res.status < 500 ? res : (await old()) || res || net))
        .catch(() => r.mode !== 'navigate' ? Response.error() : new Response(NO, { headers: { 'content-type': 'text/html; charset=utf-8' } })));
    }
    return;
  }
  if (/^(unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {
    e.respondWith(caches.open(C).then(c => c.match(r.url).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r.url, res.clone()); return res; }))));
  }
});
