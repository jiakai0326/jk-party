// ✈️ 让网页没网也打得开（2026-12-16）。只存：这一页、联机工具、3D 工具。房间资料不经过这里。
// 页面：先上网拿最新的，拿不到才用存起来的那份（所以有网的时候永远是最新版）。
// unpkg / jsdelivr / Google 字体：网址里有版本号，存一次一直用。
const C = 'jkp-v1';
const PRE = ['https://unpkg.com/@supabase/supabase-js@2.49.4/dist/umd/supabase.js', 'https://unpkg.com/three@0.158.0/build/three.min.js'];
self.addEventListener('install', e => {
  self.skipWaiting();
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
      e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put('./index.html', cp)); } return res; })
        .catch(() => caches.open(C).then(c => c.match('./index.html')).then(m => m || Response.error())));
    }
    return;
  }
  if (/^(unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {
    e.respondWith(caches.open(C).then(c => c.match(r.url).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r.url, res.clone()); return res; }))));
  }
});
