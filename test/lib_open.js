// 慢网络的假服务器：在 srv.js 前面，照慢 4G 一点一点给（全部一起分 200 KB/秒，每次来回 150 ms，新连线多两次来回 = TCP + TLS）。跟 GitHub Pages 一样压缩、有 ETag。
// 用服务器来慢（不用 Chrome 的慢网络），所以 Safari 的引擎也量得到。o：{ html: () => 档案路径, rate, rtt, cut: () => 0 到 1（只给这么多就断线）, live }
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), start = require('./srv');
const ROOT = path.join(__dirname, '..'), NEW = process.env.HTML || path.join(ROOT, 'party.html'), OLD = path.join(ROOT, 'index.html');
module.exports = async (o = {}) => {
  const S = { age: 600, rate: 200e3, rtt: 150, html: () => NEW, cut: () => 0, hits: [], ...o }, back = await start({ html: NEW, live: true }), Q = new Set(), memo = new Map(), seen = new WeakSet();
  const sbJs = zlib.gzipSync(Buffer.concat([fs.readFileSync(path.join(__dirname, 'fake_sb.js')), Buffer.from('\n//' + crypto.randomBytes(24e3).toString('base64'))])); // 真的 supabase.js 压缩后约 35 KB：补到差不多大
  const page = f => { const k = f + fs.statSync(f).mtimeMs; if (!memo.has(k)) { const t = fs.readFileSync(f, 'utf8').replace(/https:\/\/unpkg\.com\/@supabase\/[^"']*(?="><\/script>)/, '/sb.js').replace(/<link[^>]*fonts\.googleapis[^>]*>/g, ''), z = zlib.gzipSync(t, { level: 6 }); memo.set(k, { z, tag: '"' + crypto.createHash('md5').update(z).digest('hex') + '"' }); } return memo.get(k); };
  const tick = setInterval(() => { if (!S.rate) return; let left = S.rate / 50; const L = [...Q]; for (const q of L) { const n = Math.min(Math.ceil(left / L.length), q.b.length - q.at); q.res.write(q.b.subarray(q.at, q.at + n)); q.at += n; if (q.at >= q.end) { Q.delete(q); if (q.end < q.b.length) q.res.socket && q.res.socket.destroy(); else q.res.end(); } } }, 20);
  const send = (res, b, end) => { res.on('close', () => Q.forEach(q => q.res === res && Q.delete(q))); if (!S.rate && end >= b.length) return res.end(b); if (!S.rate) { res.write(b.subarray(0, end)); /* 停 2 秒才断：太快断，慢机器的浏览器会把还没读的丢掉（量过：只剩 52 万字，大厅都起不来），测到的就不是「断在游戏那几包」 */ return setTimeout(() => res.socket && res.socket.destroy(), 2000); } Q.add({ res, b, at: 0, end }); };
  const srv = http.createServer((req, res) => {
    if (S.down) return void req.socket.destroy(); if (S.hang) return void (S.hung = S.hung || []).push(req.socket); // down = 连不到；hang = 连得到可是一直没有回音
    const u = new URL(req.url, 'http://x'), late = S.rtt * (seen.has(req.socket) ? 1 : 3); seen.add(req.socket); S.hits.push(u.pathname);
    const go = () => {
      if (u.pathname === '/' || u.pathname === '/index.html') { const { z, tag } = page(S.html()), c = S.cut(); res.setHeader('etag', tag); res.setHeader('cache-control', 'max-age=' + S.age); if (req.headers['if-none-match'] === tag) { res.writeHead(304); return res.end(); } res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'gzip', 'content-length': z.length }); return send(res, z, c ? Math.floor(z.length * c) : z.length); }
      if (u.pathname === '/sb.js') { res.writeHead(200, { 'content-type': 'text/javascript', 'content-encoding': 'gzip', 'content-length': sbJs.length, 'cache-control': 'max-age=31536000' }); return send(res, sbJs, sbJs.length); }
      if (u.pathname === '/sw.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(fs.readFileSync(path.join(ROOT, 'sw.js'))); }
      const p = http.request({ port: back.port, path: req.url, method: req.method, headers: { ...req.headers, connection: 'close' } }, r => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }); p.on('error', () => res.destroy()); res.on('close', () => p.destroy()); req.pipe(p);
    };
    S.rate || S.rtt ? setTimeout(go, late) : go();
  });
  await new Promise(r => srv.listen(0, r));
  return Object.assign(S, { NEW, OLD, back, db: back.db, url: 'http://localhost:' + srv.address().port + '/', size: f => page(f).z.length, close() { clearInterval(tick); srv.closeAllConnections(); srv.close(); back.close(); } });
};
// 页面里自己记：什么时候看到登入页、大厅，什么时候整个 app 到了（毫秒，从按链接开始算）
module.exports.clock = () => {
  const T = window.__T = {}, vis = s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, mark = (k, f) => { if (!T[k] && f()) { T[k] = -1; requestAnimationFrame(() => setTimeout(() => (T[k] = Math.round(performance.now())), 0)); } };
  const id = setInterval(() => { mark('see', () => vis('#auE') || vis('#auGg')); mark('mail', () => vis('#auE')); mark('two', () => vis('#auP')); mark('hall', () => vis('[data-nav=me]')); if (!T.app && window.__party) T.app = Math.round(performance.now()); }, 25);
};
