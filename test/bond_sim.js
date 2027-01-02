// 🪢 绑在一起：不开浏览器，直接在 Node 里跑 src/g_bond.js 的物理 / 电脑队友 / 同步（很快，不占内存）。
// 每个「手机」是一份独立的 g_bond.js（自己的 S、me、role），中间用假的网络连起来：
//  · bcast：照 app.js 的做法排队（位置只留最新），每 gap 毫秒打包送一次，再晚 lat 毫秒到；netFlush = 马上送
//  · save：自己先改（跟 app.js 一样），lat 毫秒后「服务器」照最新状态再做一次，再晚 lat 毫秒大家收到
const fs = require('fs'), path = require('path');
const code = ['g_bond.js', 'g_bond_lv.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
const isBot = id => (id || '').startsWith('bot'), clone = o => JSON.parse(JSON.stringify(o));
function mkNet(o = {}) {
  const net = { now: 1000, lat: o.lat == null ? 80 : o.lat, gap: o.gap == null ? 50 : o.gap, jit: o.jit || 0, clients: [], q: [], truth: null, sent: 0, saves: 0 };
  net.at = (ms, f) => net.q.push({ t: net.now + ms, f });
  net.tick = (ms = 1000 / 60) => { net.now += ms; const due = net.q.filter(e => e.t <= net.now); net.q = net.q.filter(e => e.t > net.now); due.sort((a, b) => a.t - b.t).forEach(e => e.f()); for (const c of net.clients) { if (c.off || c.slp > net.now) continue; if (c.zq && c.zq.length) { const z = c.zq; c.zq = []; z.forEach(f => f()); } /* 锁屏醒来：压着的讯息一起到 */ if (c.out.length && net.now - c.outAt >= net.gap) c.flush(); c.frame(); } };
  net.push = () => { for (const c of net.clients) { if (c.off) continue; const st = clone(net.truth); net.at(net.lat + Math.random() * net.jit, function go() { if (c.off) return; if (c.slp > net.now) { c.zq.push(go); return; } c.env.S = st; c.env.role = st.hostId === c.id ? 'host' : 'guest'; c.bind(); }); } };
  net.setOnline = () => { const on = new Set(net.clients.filter(c => !c.off).map(c => c.id)); for (const c of net.clients) c.env.online = new Set(on); };
  return net;
}
function mkClient(net, id) {
  const seen = new Map(), noop = () => {};
  const c = { id, out: [], outAt: 0, off: false };
  const env = c.env = {
    S: null, me: { id, name: id }, role: 'guest', online: new Set(), POS_T: new Set(), GAMES: {}, isBot, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    pcolor: () => '#f2c14e', pname: x => x, esc: s => String(s), sfx: new Proxy({}, { get: () => noop }),
    fx: { t: k => { if (!seen.has(k)) { seen.set(k, net.now); return 0; } return net.now - seen.get(k); }, once: k => { if (seen.has(k)) return false; seen.set(k, net.now); return true; }, vib: noop, confetti: noop, toast: noop },
    document: { createElement: () => ({ style: {}, getContext: () => null }), head: { appendChild: noop }, getElementById: () => null, querySelectorAll: () => [], querySelector: () => null },
    window: { addEventListener: noop, removeEventListener: noop, devicePixelRatio: 1 }, performance: { now: () => net.now }, requestAnimationFrame: () => 0, cancelAnimationFrame: noop,
    store: (m => ({ get: (k, d) => (m.has(k) ? JSON.parse(m.get(k)) : d), set: (k, v) => m.set(k, JSON.stringify(v)) }))(new Map()), outTimer: null, netFlush: () => c.flush(), render: noop, bndDraw: noop, $: () => null, on: noop, lobby: {},
    isOn: pid => pid === id || env.online.has(pid) || isBot(pid),
    awGone: pid => { const o = net.clients.find(q => q.id === pid); return pid !== id && o && o.slp > net.now ? (net.now - o.slpAt) / 1000 : 0; }, // 锁屏：线还连着（online 有他），只是画面关了
    awardTeam: (st, ids, pts) => { st.night = st.night || {}; ids.forEach(x => (st.night[x] = (st.night[x] || 0) + pts)); st.awarded = ids.slice(); },
    gopt: (st, k) => ({ ...(env.GAMES[k].defaults || {}), ...((st.opts || {})[k] || {}) }),
    bcast: m => { if (c.off) return; const k = env.POS_T.has(m.t) ? m.t + ':' + (m.id || '') : null, i = k ? c.out.findIndex(q => q.k === k) : -1; if (i >= 0) c.out[i].p = m; else c.out.push({ k, p: m }); },
    save: fn => { if (c.off) return Promise.resolve(false); const next = clone(env.S); if (fn(next) === false) return Promise.resolve(false); env.S = next; env.role = next.hostId === id ? 'host' : 'guest'; net.saves++;
      net.at(net.lat, () => { const t2 = clone(net.truth); if (fn(t2) === false) return; net.truth = t2; net.push(); }); return Promise.resolve(true); },
    saveSure: (fn, keep) => { if (!c.off) return env.save(fn); net.at(1000, () => { if (env.S && env.S.phase === 'play' && (!keep || keep())) env.saveSure(fn, keep); }); return Promise.resolve(false); }, saveOne: (fn, keep) => env.saveSure(fn, keep), // 断网：每秒再存（跟 app.js 一样）
  };
  c.flush = () => { if (!c.out.length) return; const b = c.out.map(q => clone(q.p)); c.out = []; c.outAt = net.now; net.sent += net.clients.length - 1;
    for (const o of net.clients) if (o !== c && !o.off) net.at(net.lat + Math.random() * net.jit, function go() { if (o.off) return; if (o.slp > net.now) { o.zq.push(go); return; } const G = o.env.S && o.env.S.phase === 'play' && o.env.GAMES.bond; if (G) for (const m of b) G.onMsg(m); }); };
  c.x = new Function('env', 'with (env) {\n' + code + '\n; return n => eval(n); }')(env);
  c.bind = () => { const S = env.S; if (S && S.phase === 'play' && S.game === 'bond') c.x('bndSetup')({ g: S.g, gid: S.gid }); };
  c.frame = () => { if (env.S && env.S.phase === 'play' && c.x('bnd')) c.x('bndFrame')(); };
  c.bnd = () => c.x('bnd');
  c.lock = ms => { c.slpAt = net.now; c.slp = net.now + ms; c.zq = []; };
  net.clients.push(c); return c;
}
// 开一局：humans 个真人（各一部手机）+ bots 个电脑；opt = { lv, min2 }；全部自动玩
function start(o = {}) {
  const net = mkNet(o), hum = Array.from({ length: o.humans || 1 }, (_, i) => 'p' + (i + 1));
  const st = { code: 'TEST', hostId: hum[0], phase: 'play', game: 'bond', gid: 1, players: hum.map(id => ({ id, name: id })), opts: { bond: { lv: o.lv || 1, min2: o.min2 ? 1 : 0 } } };
  for (let i = 0; i < (o.bots || 0); i++) st.players.push({ id: 'bot' + (i + 1), name: '电脑 ' + (i + 1), bot: true });
  const cs = hum.map(id => mkClient(net, id)); net.setOnline();
  cs[0].env.S = clone(st); st.g = cs[0].env.GAMES.bond.start(st, st.players.map(p => p.id)); net.truth = st;
  for (const c of cs) { c.env.S = clone(st); c.env.role = st.hostId === c.id ? 'host' : 'guest'; c.bind(); if (o.auto !== false) c.bnd().auto = 1; }
  return { net, cs, st: () => net.truth, g: () => (cs.find(c => !c.off) || cs[0]).env.S.g };
}
// 第 i 部手机重开网页：gap 毫秒后才回来，游戏里的东西全部忘记（只有服务器的状态）
function reload(R, i, gap = 1500) {
  const { net, cs } = R, old = cs[i], auto = old.bnd() ? old.bnd().auto : 1; old.off = true; net.setOnline();
  net.at(gap, () => { const c = mkClient(net, old.id); net.clients = net.clients.filter(q => q !== old); cs[i] = c; c.env.S = clone(net.truth); c.env.role = net.truth.hostId === c.id ? 'host' : 'guest'; net.setOnline(); c.bind(); if (c.bnd()) { c.bnd().auto = auto; c.bnd().strict = 1; c.bnd().gag = 1; } });
}
module.exports = { mkNet, mkClient, start, isBot, reload };
