// 房间的线断了多久才回来：用真的 supabase-js 2.49.4（跟 party.html 一样那个），服务器和时钟是假的，一分钟一下子跑完，不碰真的服务器
//   node test/t_rt.js      要上网拿 unpkg 的 supabase-js（只放在记忆里），平常在 GitHub 跑
const vm = require('vm'), fs = require('fs'), path = require('path'); let bad = 0; const say = (n, ok, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (x == null ? '' : ' ' + JSON.stringify(x))); if (!ok) bad++; };
const src = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8'), line = (src.match(/const RT_WAIT = [^\n]+/) || [])[0];
const step = () => new Promise(r => setImmediate(r));
async function go(lib, mine, { net, sock, join, blip }) { // net = 断几毫秒、sock = 第几毫秒发现线死了、join = 加入房间服务器几毫秒才回、blip = 回来以后几毫秒再断一次（300 毫秒）
  let now = 1e12, n = 0, up = 1; const q = new Map(), at = (ms, f, ev) => { q.set(++n, { t: now + Math.max(0, +ms || 0), f, ev }); return n; }, socks = [], log = [], joins = [];
  class WS { constructor() { this.readyState = 0; this.bufferedAmount = 0; socks.push(this); at(up ? 120 : 300, () => { if (this.readyState !== 0) return; if (!up) return this.die(); this.readyState = 1; this.onopen && this.onopen({}); }); }
    die() { if (this.readyState === 3) return; this.readyState = 3; this.onerror && this.onerror({ type: 'error' }); this.onclose && this.onclose({ code: 1006 }); }
    send(s) { if (this.readyState !== 1 || !up) return; const m = JSON.parse(s); if (m.event === 'phx_join') joins.push(now); const re = m.event === 'phx_join' ? join : 60; if (m.event === 'phx_join' || m.event === 'phx_leave' || m.event === 'heartbeat') at(re, () => { if (this.readyState === 1 && up) this.onmessage && this.onmessage({ data: JSON.stringify({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: { postgres_changes: [] } } }) }); }); }
    close() { this.readyState = 3; at(0, () => this.onclose && this.onclose({ code: 1000 })); } }
  Object.assign(WS, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
  class D extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } }
  const box = { console: { log() {}, warn() {}, error() {}, info() {}, debug() {} }, URL, URLSearchParams, TextEncoder, TextDecoder, AbortController, Headers, Request, Response, Blob, WebSocket: WS, Date: D, fetch: async () => ({ ok: !!up, status: 200, body: { cancel: async () => {} }, json: async () => ({}), text: async () => '' }), setTimeout: (f, ms) => at(ms, f), clearTimeout: i => q.delete(i), setInterval: (f, ms) => at(ms, f, ms), clearInterval: i => q.delete(i), queueMicrotask, btoa, atob, crypto, navigator: { userAgent: 'x' } };
  box.self = box.window = box.globalThis = box; vm.createContext(box); vm.runInContext(lib, box);
  vm.runInContext(mine ? line + '; const sb = supabase.createClient("http://x.test", "k", { realtime: { reconnectAfterMs: RT_WAIT }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }); window.sb = sb;' : 'window.sb = supabase.createClient("http://x.test", "k", { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });', box);
  const run = async ms => { const end = now + ms; for (;;) { for (let i = 0; i < 4; i++) await step(); let k = 0, e = null; for (const [i, x] of q) if (x.t <= end && (!e || x.t < e.t)) { e = x; k = i; } if (!e) break; now = Math.max(now, e.t); if (e.ev) e.t = now + e.ev; else q.delete(k); e.f(); } now = end; };
  const ch = box.sb.channel('room-1', { config: { presence: { key: 'a' }, broadcast: { self: false } } }).on('broadcast', { event: 'g' }, () => {}); ch.subscribe(s => log.push([now, s])); await run(8000 + join); const first = log.filter(x => x[1] === 'SUBSCRIBED').length, t0 = now, n0 = socks.length; joins.length = 0; log.length = 0;
  const cut = async (ms, s) => { up = 0; const L = socks.filter(x => x.readyState < 2); at(s, () => L.forEach(x => x.die())); at(ms, () => (up = 1)); }; await cut(net, sock);
  if (blip) at(blip, () => cut(300, 50)); await run(90000); const ok = log.filter(x => x[1] === 'SUBSCRIBED'); return { first, back: ok.length ? ok[0][0] - t0 : -1, last: ok.length ? ok[ok.length - 1][0] - t0 : -1, state: ch.state, joins: joins.length, dial: socks.length - n0, live: socks.filter(x => x.readyState < 2).length };
}
(async () => {
  const r = await fetch('https://unpkg.com/@supabase/supabase-js@2.49.4/dist/umd/supabase.js'); if (!r.ok) throw new Error('拿不到 supabase-js ' + r.status); const lib = await r.text(); say('app.js 有 RT_WAIT', !!line);
  const rows = []; for (const [nm, c] of [['换网络，断 1.5 秒，马上发现', { net: 1500, sock: 100, join: 120 }], ['换网络，断 1.5 秒，回来才发现', { net: 1500, sock: 1800, join: 120 }], ['断 0.3 秒', { net: 300, sock: 50, join: 120 }], ['断 5 秒', { net: 5000, sock: 100, join: 120 }], ['断 12 秒', { net: 12000, sock: 100, join: 120 }], ['断 40 秒', { net: 40000, sock: 100, join: 120 }], ['加入很慢（3 秒才回）', { net: 1500, sock: 100, join: 3000 }], ['加入很慢（9 秒才回）', { net: 1500, sock: 100, join: 9000 }], ['刚回来又断一次', { net: 1500, sock: 100, join: 120, blip: 3500 }], ['加入到一半又断', { net: 1500, sock: 100, join: 2000, blip: 3000 }]]) {
    const a = await go(lib, 0, c), b = await go(lib, 1, c); rows.push(nm + ' ' + a.last + ' → ' + b.last); console.log(`INFO ${nm}：原本 ${JSON.stringify(a)}，现在 ${JSON.stringify(b)}`);
    say(nm + '：最后在房间里', b.first === 1 && b.state === 'joined' && b.live === 1, b.state); say(nm + '：不会比原本慢', a.last < 0 || a.state !== 'joined' || b.last <= a.last + 100, [a.last, b.last]); say(nm + '：没有一直重拨', b.dial <= (c.net > 5000 ? 14 : 9) && b.joins <= 4, [b.dial, b.joins]);
    if (c.net === 1500 && c.join === 120 && !c.blip) say(nm + '：网络回来 1.8 秒内回到房间', b.last - Math.max(c.net, c.sock) < 1800, b.last);
  }
  if (process.env.GITHUB_ACTIONS) console.log('::notice title=RT::' + rows.join('%0A')); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
