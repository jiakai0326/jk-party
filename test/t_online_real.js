// 🟢 谁在线：用真的 supabase-js（要上网载工具），但 WebSocket 全部接到这里的假 realtime；真的服务器一个字都送不到
const { chromium } = require('playwright'), path = require('path'), start = require('./srv'), sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : x); if (!ok) bad++; };
const until = async (f, ms = 12000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(150); } return v; };
const members = new Set(), tracks = []; let refN = 0, down = false; // 每一个：{ ws, topic, key, jr, meta }
const tx = (m, event, payload) => { try { m.ws.send(JSON.stringify({ topic: m.topic, event, payload, ref: null })); } catch {} };
const diff = (topic, joins, leaves) => { for (const m of members) if (m.topic === topic) tx(m, 'presence_diff', { joins, leaves }); };
const state = topic => { const o = {}; for (const m of members) if (m.topic === topic && m.meta) (o[m.key] = o[m.key] || { metas: [] }).metas.push(m.meta); return o; };
const drop = m => { members.delete(m); if (m.meta) diff(m.topic, {}, { [m.key]: { metas: [m.meta] } }); };
function serve(ws, name) {
  if (down) return ws.close(); const mine = new Set();
  ws.onMessage(raw => { const q = JSON.parse(raw), rep = (status, response = {}) => ws.send(JSON.stringify({ topic: q.topic, event: 'phx_reply', payload: { status, response }, ref: q.ref })), m = [...mine].find(x => x.topic === q.topic);
    if (q.event === 'heartbeat') return rep('ok');
    if (q.event === 'phx_join') { if (m) { mine.delete(m); drop(m); } const n = { ws, name, topic: q.topic, key: q.payload.config.presence.key }; mine.add(n); members.add(n); rep('ok', { postgres_changes: [] }); return tx(n, 'presence_state', state(q.topic)); }
    if (q.event === 'phx_leave') { rep('ok'); if (m) { mine.delete(m); drop(m); } return; }
    if (q.event === 'presence' && m) { rep('ok'); const old = m.meta; m.meta = { phx_ref: 'r' + ++refN, ...q.payload.payload }; tracks.push({ name, key: m.key, at: Date.now() }); return diff(m.topic, { [m.key]: { metas: [m.meta] } }, old ? { [m.key]: { metas: [old] } } : {}); }
  });
  let ghost = 0; ws.onClose(() => { const L = [...mine]; mine.clear(); setTimeout(() => L.forEach(drop), ghost); }); (serve.all = serve.all || new Set()).add({ ws, name, cut(ms) { ghost = ms; ws.close({ code: 1011 }); } });
}
(async () => {
  const srv = await start({ html: process.env.HTML || path.join(__dirname, '..', 'party.html') }), br = await chromium.launch(), leak = [], errs = [];
  const open = async (name, init = '') => { const ctx = await br.newContext({ viewport: { width: 390, height: 760 } }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://localhost:') || /unpkg\.com\/@supabase/.test(u)) return r.continue(); return r.abort(); });
    await p.routeWebSocket(/.*/, ws => { if (!/\/realtime\/v1\/websocket/.test(ws.url())) leak.push(ws.url()); serve(ws, name); });
    await p.addInitScript(`window.__jkTest = 1; localStorage.setItem('pg.name', ${JSON.stringify(JSON.stringify(name))}); localStorage.setItem('pg.hallOk', 'false'); ${init}`); await p.goto('http://localhost:' + srv.port + '/'); await p.waitForSelector('#hall');
    return { p, x: s => p.evaluate(s => window.__party.x(s), s), hide: h => p.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, h) }; };
  const names = async c => (await c.x('ONLINE.list()')).map(p => p.name + ':' + p.at).join();
  const a = await open('小安'), b = await open('小北');
  say('two people see each other', await until(async () => (await names(a)) === '小安:hall,小北:hall' && (await names(b)) === '小北:hall,小安:hall'), (await names(a)) + ' | ' + (await names(b)));
  await b.x("ONLINE.set({ at: 'chal' })"); say('a change arrives', await until(async () => (await names(a)) === '小安:hall,小北:chal'), await names(a));
  await b.hide(true); say('locked: gone, and the connection is closed', await until(async () => (await names(a)) === '小安:hall' && ![...members].some(m => m.name === '小北')), await names(a));
  await b.hide(false); say('back by himself', await until(async () => (await names(a)) === '小安:hall,小北:chal'), await names(a));
  for (let i = 0; i < 5; i++) { await b.hide(true); await b.hide(false); await sleep(120); } say('lock / unlock quickly 5 times: still one line, still there', await until(async () => (await names(a)) === '小安:hall,小北:chal' && [...members].filter(m => m.name === '小北').length === 1, 32000), (await names(a)) + ' ' + [...members].map(m => m.name));
  // 网络断：服务器还留着旧的，新的又连上来
  let two = 0, none = 0; for (const s of serve.all) if (s.name === '小北') s.cut(6000); for (let i = 0; i < 30; i++) { const L = await a.x('ONLINE.list()'), n = L.filter(p => p.name === '小北').length; if (n > 1) two++; if (!n) none++; await sleep(200); }
  say('socket cut, old one still on the server: never two', !two && !none, two + ' ' + none); say('b is connected again', await until(async () => await b.x('ol.up'), 20000));
  const p2 = await b.x("(() => { me.id = 'neu1'; olSync(); return 1; })()"); void p2; say('new id (login): the old one disappears, only one of him', await until(async () => (await a.x('ONLINE.list()')).filter(p => p.name === '小北').map(p => p.id).join() === 'neu1', 34000), await names(a));
  const c = await open('小丙'), kb = tracks.filter(t => t.name === '小北').map(t => t.at); void c; say('never more than 4 sends in 30 s', kb.every(t => kb.filter(u => u >= t && u < t + 29500).length <= 4), kb.map(t => t - kb[0]).join());
  say('nothing went to another websocket', !leak.length, leak.join()); say('no page errors', !errs.length, errs.join(' | '));
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL t_online_real', String(e.stack || e).slice(0, 700)); process.exit(1); });
