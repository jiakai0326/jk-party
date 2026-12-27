// 🪝 勾勾乐：不开浏览器，直接在 Node 里跑真的 src/g_hook.js（走路、送位置、猜位置、钩子、打、扣血全部是游戏自己的程式）。
// 每部「手机」是一份独立的 g_hook.js，中间是假的网络：照顺序到、会抖、会丢（丢 = 重送，后面的跟着等）、会整个停几秒再一起到（真的直连和服务器都是这样）。
// 拿旧版来比：GOU_SRC=旧的 g_hook.js
const fs = require('fs'), path = require('path'), SRC = process.env.GOU_SRC || path.join(__dirname, '../src/g_hook.js');
const clone = o => JSON.parse(JSON.stringify(o)), F = 1000 / 60, noop = () => {};
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function phone(net, id, off, src) {
  const seen = noop, any = new Proxy(noop, { get: () => seen }), c = { id, out: [], outAt: -1e9, off };
  const now = () => net.now + off, el = () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, setAttribute: noop, appendChild: noop, addEventListener: noop, getContext: () => null, remove: noop });
  const env = c.env = { S: null, busy: false, Sreal: null, gouRatePack: () => ({}), me: { id, name: id }, role: 'guest', online: new Set(net.ids), POS_T: new Set(), GAMES: {}, isBot: () => false, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), pcolor: () => '#fff', pname: x => x, esc: String, sfx: any, gsn: any,
    fx: { t: () => net.now - net.t0 + 9000 - ((net.late || {})[id] || 0), /* late：这支手机晚几毫秒才看到这一局开始 */ vib: noop, del: noop, once: () => true }, document: { createElement: el, head: { appendChild: noop }, body: { appendChild: noop }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: noop }, window: { addEventListener: noop, removeEventListener: noop, devicePixelRatio: 1 }, navigator: {},
    performance: { now, timeOrigin: 0 }, Date: { now: () => net.now }, requestAnimationFrame: () => 0, cancelAnimationFrame: noop, setTimeout: () => 0, clearTimeout: noop, outTimer: null, netGap: () => net.gap, p2pAll: () => net.gap < 100, p2p: { conns: {} }, netSeq: 0, isOn: () => true,
    store: { get: (k, d) => d, set: noop }, avatar: () => '', shuffle: a => a, cmLoad3: () => new Promise(noop), $: () => null, $$: () => [], save: noop, saveSure: noop, render: noop, on: noop, lobby: {}, gopt: () => ({}), netFlush: () => c.flush(),
    gouRateMsg: noop, gouRateHit: noop, gouRatePut: noop, gouRateRows: () => '', gouKoFrame: () => false, gouKoCard: noop, gouKoWin: noop,
    bcast: m => { const k = m.t === 'gom' ? m.t + ':' + m.id : null, i = k ? c.out.findIndex(q => q.k === k) : -1; if (i >= 0) c.out[i].p = m; else c.out.push({ k, p: m }); } };
  c.flush = () => { if (!c.out.length) return; const b = c.out.map(q => clone(q.p)); c.out = []; c.outAt = net.now; for (const o of net.ph) if (o !== c) net.put(c, o, b); };
  const ks = Object.keys(env); c.x = new Function('env', `let { ${ks.join(', ')} } = env;\n${src}\n; return n => eval(n);`)(env);
  c.x('gouDraw = () => {}, gouAway = () => {}, gouDie = () => {}, 0'); return c;
}
// o = { lat 毫秒, jit 抖多少, loss 丢几成, gap 多久打包一次, stall: [[从, 到, 谁的网络]…], seed }
function match(o = {}) {
  const src = fs.readFileSync(o.src || SRC, 'utf8'), R = rng(o.seed || 7), net = { now: 1e6, gap: o.gap || 33, ids: ['pa', 'pb'], ph: [], q: [], sent: 0, late: o.late }, stall = o.stall || [];
  net.t0 = net.now; const last = {}, blocked = (t, a, b) => { for (const s of stall) if (t >= net.t0 + s[0] && t < net.t0 + s[1] && (!s[2] || s[2] === a.id || s[2] === b.id)) return net.t0 + s[1]; return 0; };
  net.put = (a, b, m) => { net.sent++; let at = net.now + o.lat + R() * (o.jit || 0); if (R() < (o.loss || 0)) at += 200 + 2 * o.lat; const w = blocked(net.now, a, b) || blocked(at, a, b); if (w) at = Math.max(at, w + o.lat * 0.5 + R() * 30); const k = a.id + b.id; at = last[k] = Math.max(at, last[k] || 0); net.q.push([at, b, m]); };
  net.ph = [phone(net, 'pa', 1234.5, src), phone(net, 'pb', 987654.25, src)]; if (o.ex) for (const c of net.ph) Object.assign(c.x('GOU_EX'), o.ex);
  const g = { ids: net.ids, seed: 3, ph: 'play', map: 'flat', pure: 1, hero: {}, picked: {}, items: [], round: 1, dead: {}, wins: {}, ko: {}, rank: [], t0: net.now - 9000 };
  for (const c of net.ph) { c.env.S = 0; c.x('GOU').R_TIME = 1e9; c.x('(s => { S = s; })')({ phase: 'play', game: 'hook', gid: 1, hostId: 'none', g, players: net.ids.map(id => ({ id, name: id })) }); c.g = c.x('gouSetup')({ g, gid: 1 }); c.g.fresh = null; c.me = c.g.me; c.me.inv = 0; c.on = c.x('GAMES').hook; c.frame = c.x('gouFrame'); c.fire = a => { c.x('gouAimStart')('test', null, 'h'); c.x('gouAimDrag')(a); c.x('gouFire')(); }; c.sees = c.g.pos[net.ids.find(i => i !== c.id)]; }
  net.step = () => { net.now += F; const due = net.q.filter(e => e[0] <= net.now); if (due.length) { net.q = net.q.filter(e => e[0] > net.now); due.sort((p, q) => p[0] - q[0]); for (const e of due) for (const m of e[2]) { if (o.tap) o.tap(e[1], m); e[1].on.onMsg(clone(m)); } } for (const c of net.ph) { c.frame(); if (c.out.length && net.now - c.outAt >= net.gap) c.flush(); } };
  return { net, a: net.ph[0], b: net.ph[1], R, t: () => net.now - net.t0 };
}
module.exports = { match, rng, F, SRC };
