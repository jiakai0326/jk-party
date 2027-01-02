// ✈️ 破烂航空：不开浏览器，直接在 Node 里跑 src/g_plane.js 的物理 / 电脑队友 / 同步（很快，不占内存）。
// 每个「手机」是一份独立的 g_plane.js（自己的 S、me、role），中间用假的网络连起来：
//  · bcast：照 app.js 的做法排队（位置只留最新），每 gap 毫秒打包送一次，再晚 lat 毫秒到；netFlush = 马上送
//  · save：自己先改（跟 app.js 一样），lat 毫秒后「服务器」照最新状态再做一次，再晚 lat 毫秒大家收到
const fs = require('fs'), path = require('path');
const SRC = process.env.PLN_SRC || path.join(__dirname, '..', 'src'), load = dir => ['g_plane.js', 'g_plane2.js', 'g_plane4.js', 'g_plane5.js', 'g_plane6.js', 'g_plane7.js', 'g_plane8.js', 'g_plane9.js', 'g_plane10.js'].map(f => path.join(dir, f)).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n'), code = load(SRC) + '\n' + (process.env.PLN_PATCH || ''); // 量旧版：旧的 src 没有新文件，就跳过
const isBot = id => (id || '').startsWith('bot'), clone = o => JSON.parse(JSON.stringify(o));
function mkNet(o = {}) {
  const net = { now: 1000, lat: o.lat == null ? 80 : o.lat, gap: o.gap == null ? 50 : o.gap, jit: o.jit || 0, clients: [], q: [], truth: null, sent: 0, saves: 0 };
  net.at = (ms, f) => net.q.push({ t: net.now + ms, f });
  net.tick = (ms = 1000 / 60) => { net.now += ms; const due = net.q.filter(e => e.t <= net.now); net.q = net.q.filter(e => e.t > net.now); due.sort((a, b) => a.t - b.t).forEach(e => e.f()); for (const c of net.clients) { if (c.off) continue; if (c.out.length && net.now - c.outAt >= net.gap) c.flush(); c.frame(); } };
  net.push = () => { for (const c of net.clients) { if (c.off) continue; const st = clone(net.truth), sq = (net.seq = (net.seq || 0) + 1); net.at(net.lat + Math.random() * net.jit, () => { if (c.off || sq < (c.sq || 0)) return; c.sq = sq; /* 旧的状态晚到：不理（真的 app 看版本号） */ c.env.S = st; c.env.role = st.hostId === c.id ? 'host' : 'guest'; c.bind(); }); } };
  net.setOnline = () => { const on = new Set(net.clients.filter(c => !c.off).map(c => c.id)); for (const c of net.clients) c.env.online = new Set(on); };
  return net;
}
function mkClient(net, id, src /* 这部手机用的程式：不写 = 现在这一版（测旧手机和新手机混在一起） */) {
  const seen = new Map(), noop = () => {};
  const c = { id, out: [], outAt: 0, off: false };
  const env = c.env = {
    S: null, me: { id, name: id }, role: 'guest', online: new Set(), POS_T: new Set(), GAMES: {}, isBot, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    pcolor: () => '#f2c14e', pname: x => x, esc: s => String(s), sfx: new Proxy({}, { get: () => noop }),
    fx: { t: k => { if (!seen.has(k)) { seen.set(k, net.now); return 0; } return net.now - seen.get(k); }, once: k => { if (seen.has(k)) return false; seen.set(k, net.now); return true; }, vib: noop, confetti: noop, toast: noop },
    document: { createElement: () => ({ style: {}, getContext: () => null }), head: { appendChild: noop }, getElementById: () => null, querySelectorAll: () => [], querySelector: () => null },
    innerWidth: 390, innerHeight: 760, window: { addEventListener: noop, removeEventListener: noop, devicePixelRatio: 1 }, performance: { now: () => net.now }, requestAnimationFrame: () => 0, cancelAnimationFrame: noop,
    outTimer: null, netGap: () => net.gap, rel: (() => { const m = {}; return { put: (k, f) => (m[k] = f), get: k => m[k] && clone(m[k]()) }; })(), store: { get: (k, d) => d, set: noop }, avatar: () => '', shuffle: a => a, cmLoad3: () => Promise.resolve(false), $$: () => [], netFlush: () => c.flush(), render: noop, rng32: s => { let a = s >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, rNow: () => net.now, hostLoop: noop, ptOnce: (k, f) => f(), setTimeout: (f, ms) => net.at(ms, f), $: () => null, on: noop, lobby: {}, fbLog: noop,
    isOn: pid => pid === id || env.online.has(pid) || isBot(pid), awGone: () => 0,
    awardTeam: (st, ids, pts) => { st.night = st.night || {}; ids.forEach(x => (st.night[x] = (st.night[x] || 0) + pts)); st.awarded = ids.slice(); },
    gopt: (st, k) => ({ ...(env.GAMES[k].defaults || {}), ...((st.opts || {})[k] || {}) }),
    bcast: m => { if (c.off) return; const k = env.POS_T.has(m.t) ? m.t + ':' + (m.id || '') : null, i = k ? c.out.findIndex(q => q.k === k) : -1; if (i >= 0) c.out[i].p = m; else c.out.push({ k, p: m }); },
    save: fn => { if (c.off) return Promise.resolve(false); const next = clone(env.S); if (fn(next) === false) return Promise.resolve(false); env.S = next; env.role = next.hostId === id ? 'host' : 'guest'; net.saves++;
      if (net.fail > 0) { net.fail--; net.failed = (net.failed || 0) + 1; return new Promise(ok => net.at(net.lat, () => { env.S = clone(net.truth); c.bind(); ok(false); })); } // 存不进去：跟 app.js 一样，拿回服务器的样子，回传 false
      net.at(net.lat, () => { const t2 = clone(net.truth); if (fn(t2) === false) return; net.truth = t2; net.push(); }); return Promise.resolve(true); },
  };
  c.flush = () => { if (!c.out.length) return; const b = c.out.map(q => clone(q.p)); c.out = []; c.outAt = net.now; net.sent += net.clients.length - 1;
    for (const o of net.clients) if (o !== c && !o.off) net.at(net.lat + Math.random() * net.jit, () => { if (o.off) return; const G = o.env.S && o.env.S.phase === 'play' && o.env.GAMES.plane; if (G) for (const m of b) G.onMsg(m); }); };
  // 不用 with（会慢 10 倍）：env 里的东西变成里面的变量，外面改 env.S / role / online 时同步进去
  const ks = Object.keys(env), box = new Function('env', `let { ${ks.join(', ')} } = env;\n${src || code}\n; return { ev: n => eval(n), get: { ${ks.map(k => `${k}: () => ${k}`).join(', ')} }, set: { ${ks.map(k => `${k}: v => { ${k} = v; }`).join(', ')} } };`)(env);
  for (const k of ['S', 'role', 'online', 'outTimer']) Object.defineProperty(env, k, { get: box.get[k], set: box.set[k] });
  c.x = box.ev;
  c.bind = () => { const S = env.S; if (S && S.phase === 'play' && S.game === 'plane') c.x('plnSetup')({ g: S.g, gid: S.gid }); };
  c.frame = () => { if (env.S && env.S.phase === 'play' && c.x('pln')) c.x('plnFrame')(); };
  c.h = () => c.x('pln');
  net.clients.push(c); return c;
}
// 开一趟：humans 个真人（各一部手机）+ bots 个电脑；opt = { lv, T, cg, nofk, pl, auto }；全部自动玩
function start(o = {}) {
  const net = mkNet(o), hum = Array.from({ length: o.humans || 1 }, (_, i) => 'p' + (i + 1));
  const st = { code: 'TEST', hostId: hum[0], phase: 'play', game: 'plane', gid: 1, players: hum.map(id => ({ id, name: id })), opts: { plane: { mode: o.tour ? 'tour' : 'free', lv: o.lv || 'mid', len: o.len || 'm', fill: 1, fk: o.nofk ? 0 : 1, air: o.air ? 1 : 0, dm: o.dm ? 1 : 0, jb: o.jb ? 1 : 0 } } };
  for (let i = 0; i < (o.bots || 0); i++) st.players.push({ id: 'bot' + (i + 1), name: '电脑 ' + (i + 1), bot: true });
  const cs = hum.map(id => mkClient(net, id, o.old && o.old.includes(id) ? o.oldCode : '')); net.setOnline(); cs[0].env.S = clone(st); st.g = cs[0].env.GAMES.plane.start(st, st.players.map(p => p.id)); st.g.tu = o.tu ? 1 : 0; cs[0].env.GAMES.plane && cs[0].x('plrSet')(st.g); if (o.seed) st.g.seed = o.seed; cs[0].x('plnGoFly')(st.g); if (o.cg) st.g.cg = o.cg; if (o.pl) st.g.pl = o.pl; if (o.tour) { st.g.tr = o.tour; cs[0].x('plrSet')(st.g); } else if (!o.ev) st.g.ev = { sw: o.jb ? 1 : 0 }; net.truth = st;
  for (const c of cs) { c.env.S = clone(st); c.env.role = st.hostId === c.id ? 'host' : 'guest'; c.bind(); if (o.auto !== false) c.h().auto = 1; }
  return { net, cs, st: () => net.truth, g: () => (cs.find(c => !c.off) || cs[0]).env.S.g };
}
module.exports = { mkNet, mkClient, start, isBot, clone, load };
