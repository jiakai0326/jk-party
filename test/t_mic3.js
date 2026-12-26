// 🎤 三到六个人一起开麦：开麦到每一个人真的听到要几秒、哪一对听不到、断网 / 锁屏 / 进出 / 换房主之后回来要几秒（2026-12-26）。量法看 lib_mic3.js 最上面。
// 用法：node test/t_mic3.js <same|step|away|block|cpu|noise>。只在 GitHub 跑。
const L = require('./lib_mic3'); if (!L.root(__filename)) return;
const { sleep, until, room, micAll, pull, pairs, sum, span, end } = L, A = process.argv[2] || 'same', arg = process.argv.slice(3);
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; }, J = JSON.stringify, now = () => Date.now();
const limit = (P, s) => P.every(x => x.s != null && x.s <= s), secs = L_ => L_.toFixed(1);
const info = c => c.ev(() => { const x = window.__party.x, m = x('mic'), MV = x('MV'), I = window.__ids; const by = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [I[k] || k.slice(0, 4), v])); return { st: by(m.st), tries: by(m.tries), hr: by(Object.fromEntries(Object.entries(MV.hr).map(([k, v]) => [k, v.c]))), out: Object.keys(m.out).length, inc: Object.keys(m.inc).length, rel: !!x('MR.proc'), chip: (document.getElementById('micChip') || {}).textContent }; });
const dump = async (cs, t) => { for (const c of cs) console.log('   ', t, c.name, c.hz, J(await info(c).catch(e => String(e).slice(0, 80)))); };
const T = {
  async same() { // 全部人同一秒开麦
    for (const [n, o] of [[2, {}], [3, {}], [4, {}], [6, {}], [6, {}], [6, { now: 1 }]]) { const cs = await room(n, o), t0 = await micAll(cs); await sleep(22000); await pull(cs);
      const P = pairs(cs, t0), S = span(cs, t0 + 12000, now()), r = await L.srvRate(cs, t0, t0 + 8000); say(`同一秒开 ${n} 个人${o.now ? '（刚进房间就按）' : ''}：每一对 6 秒内真的听到`, limit(P, 6), sum(P)); console.log('     直连先好', cs.fast, '· 12 秒后', J(S), '· 服务器一秒几条', J(r)); if (!limit(P, 6) || S.worst > 1.5) await dump(cs, '状态'); await end(cs); } },
  async step() { // 一个一个加入 → 有人没开麦只是听 → 走了再进来 → 换房主 → 开始和结束一局
    const n = 6, cs = await room(n), at = {}; for (const c of cs.slice(0, 5)) { at[c.i] = await micAll([c], 200); await sleep(4000); } await sleep(6000); await pull(cs);
    const spk = (S, X) => S.i < 5, P = pairs(cs, S => at[S.i], Infinity, spk); say('一个一个开（第 6 个人只是听）：每一对 6 秒内听到', limit(P, 6), sum(P)); const only = pairs(cs, S => at[S.i], Infinity, (S, X) => S.i < 5 && X.i === 5); console.log('     只是听的人', sum(only)); if (!limit(P, 6)) await dump(cs, '状态');
    // 讲着的人走了再进来，再开麦
    const c = cs[2]; await c.pull(); let t = now(); await c.page.goto('about:blank'); await sleep(6000); await pull(cs.filter(x => x !== c)); console.log('     走了 6 秒，别的人之间', J(span(cs.filter(x => x !== c), t, now(), spk)));
    await c.enter(cs.code); await L.know(cs); const tin = now(); await sleep(9000); await pull(cs); const Q = pairs(cs, tin, Infinity, (S, X) => X === c && S.i < 5 && S !== c); say('走了再进来：6 秒内听到开着麦的每一个人', limit(Q, 6), sum(Q)); if (!limit(Q, 6)) await dump(cs, '状态');
    t = await micAll([c]); await sleep(14000); await pull(cs); const R = pairs(cs, t, Infinity, S => S === c); say('走了再进来的人开麦：6 秒内每个人听到', limit(R, 6), sum(R)); if (!limit(R, 6)) await dump(cs, '状态');
    // 换房主
    t = now(); await cs[0].ev(id => window.__party.lobby.giveHost(id), cs[1].id); await sleep(6000); await pull(cs); let s = span(cs, t, now(), spk); say('换房主：声音没有断', s.worst < 1.5, J(s));
    // 开始、结束一局
    t = now(); await cs[1].ev(() => window.__party.lobby.pickGame('ndg')); await sleep(400); await cs[1].ev(() => window.__party.lobby.start()); await sleep(9000); const ph = await cs[1].ev(() => window.__party.state().phase); await cs[1].ev(() => window.__party.lobby.toLobby()); await sleep(6000); await pull(cs); s = span(cs, t, now(), spk); say('开始和结束一局：声音没有断', s.worst < 1.5 && ph === 'play', ph + ' ' + J(s));
    // 房主整个走掉（别人接手）
    const h = cs[1]; t = now(); await h.pull(); await h.page.goto('about:blank'); await sleep(22000); const rest = cs.filter(x => x !== h); await pull(rest); s = span(rest, t, now(), spk); say('房主走掉，别人接手：剩下的人声音没有断', s.worst < 1.5, J(s)); await end(cs); },
  async away() { const only = arg[0]; // 四个人都开着麦，第 2 个人出事
    const one = async (nm, go, back, gone) => { const cs = await room(4), c = cs[1]; await micAll(cs); await sleep(14000); await pull(cs); const ts = now(), pre = span(cs, ts - 3000, ts); await go(c); await sleep(gone * 1000); await pull(cs.filter(x => x !== c)); const mid = span(cs.filter(x => x !== c), ts, now()); await back(c); const t0 = now(); await sleep(45000); await pull(cs);
      const In = pairs(cs, t0, Infinity, (S, X) => X === c), Out = pairs(cs, t0, Infinity, S => S === c), late = span(cs, t0 + 30000, now()); say(`${nm}：回来 8 秒内听到大家`, limit(In, 8), sum(In)); say(`${nm}：回来 8 秒内大家听到他`, limit(Out, 8), sum(Out)); console.log('     出事前', J(pre), '· 别的人之间', J(mid), '· 回来 30 秒后', J(late)); if (!limit(In, 8) || !limit(Out, 8) || late.worst > 1.5) await dump(cs, '状态'); await end(cs); };
    const hide = on => c => c.ev(on => { if (on) Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); else delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }, on);
    const frz = async (c, on) => { const d = c.cdp || (c.cdp = await c.page.context().newCDPSession(c.page)); await d.send('Page.setWebLifecycleState', { state: on ? 'frozen' : 'active' }); };
    const K = { lock: () => one('锁屏 20 秒（网页停住）', async c => { await hide(true)(c); await sleep(200); await frz(c, true); }, async c => { await frz(c, false); await hide(false)(c); }, 20),
      wa: () => one('切去 WhatsApp 10 秒（网页还在跑，声音被停）', async c => { await hide(true)(c); await c.ev(() => { const k = window.__party.x('MR').ctx; if (k) k.suspend(); }); }, hide(false), 10),
      cut5: () => one('断网 5 秒', c => c.cut(true), c => c.cut(false), 5), cut30: () => one('断网 30 秒', c => c.cut(true), async c => { c.cut(false); await sleep(300); c.kick(); }, 30),
      link5: () => one('Wi-Fi 关掉 5 秒', c => c.link(false), c => c.link(true), 5), link30: () => one('Wi-Fi 关掉 30 秒', c => c.link(false), async c => { c.link(true); await sleep(300); c.kick(); }, 30) };
    for (const k of only ? only.split('+') : Object.keys(K)) await K[k](); },
  async block() { // 直连不通
    const go = async (nm, n, prep, o = {}) => { L.reset(); for (let i = 0; i < n; i++) prep(i); const cs = await room(n, { ...o, now: 1 }); await sleep(3000); const t0 = await micAll(cs); await sleep(25000); await pull(cs); const P = pairs(cs, t0), S = span(cs, t0 + 12000, now()), r = await L.srvRate(cs, t0 + 12000, t0 + 24000), r0 = await L.srvRate(cs, t0, t0 + 8000); say(`${nm}（${n} 个人）：每一对 6 秒内听到`, limit(P, 6), sum(P)); console.log('     12 秒后', J(S), '· 服务器一秒几条：头 8 秒', J(r0), '之后', J(r)); if (!limit(P, 6) || S.worst > 1.5) await dump(cs, '状态'); await end(cs); };
    const X = (i, s) => require('child_process').execFileSync('bash', ['-c', `ip netns exec p${i} iptables -A OUTPUT ${s} -j DROP`]);
    await go('一对直连不通', 4, i => { if (i === 1) X(1, '-d 10.77.0.12'); if (i === 2) X(2, '-d 10.77.0.11'); }); await go('一对直连不通', 6, i => { if (i === 1) X(1, '-d 10.77.0.12'); if (i === 2) X(2, '-d 10.77.0.11'); });
    for (const n of [3, 6]) await go('全部直连不通', n, i => X(i, '-p udp -d 10.77.0.0/24')); await go('PeerJS 也连不到', 6, () => {}, { noPeer: 1 }); },
  async cpu() { // 每台手机用多少 CPU、收发几包
    for (const n of [2, 3, 4, 6]) { const cs = await room(n), row = async (nm, s = 10) => { await Promise.all(cs.map(c => c.ev(() => { window.__h.on = false; }))); const a = L.use(cs); await sleep(s * 1000); console.log(`cpu ${n} 人 ${nm}`, J(L.useDiff(a, L.use(cs)))); await Promise.all(cs.map(c => c.ev(() => { window.__h.on = true; }))); }; await sleep(25000);
      await row('没有人开麦'); await micAll(cs); await sleep(12000); const amp = async f => { for (const c of cs) await c.ev(a => window.__h.set(a, 0), f(c)); await sleep(2500); };
      await row('全部在讲'); await amp(c => c.i ? 0 : 0.12); await row('一个在讲'); await amp(() => 0); await row('开着，没人讲'); await dump(cs.slice(0, 1), '状态'); await end(cs); } },
  async noise() { // 有杂音没人讲话：音量条一秒改几次、画面重画几次
    const cs = await room(2); await micAll(cs); await sleep(9000); const c = cs[0]; await c.ev(() => { window.__h.on = false; const o = window.__party.x('micPaint'); });
    for (const z of [0, 0.001, 0.002, 0.004, 0.006, 0.008, 0.01, 0.012, 0.015, 0.02, 0]) { for (const x of cs) await x.ev(z => window.__h.set(0, z), z); await sleep(3000); await c.b.startTracing(c.page, { categories: ['devtools.timeline'] }); const u = L.use([c]), n0 = await c.ev(() => window.__h.lvSets); await sleep(8000); const d = L.useDiff(u, L.use([c])), n1 = await c.ev(() => window.__h.lvSets), ev = JSON.parse((await c.b.stopTracing()).toString()).traceEvents, k = q => +(ev.filter(e => e.name === q && e.ph !== 'E').length / 8).toFixed(1);
      console.log(`noise ${z}`, J({ 音量条一秒改: +((n1 - n0) / 8).toFixed(1), Paint: k('Paint'), Commit: k('Commit'), Style: k('UpdateLayoutTree'), DrawFrame: k('DrawFrame'), cpuMs: d.cpuMs, renderer: d.renderer, gpu: d['gpu-process'], 讲话灯: await c.ev(() => [...document.querySelectorAll('.mv-talk')].length) })); } await end(cs); },
};
(async () => { await L.boot(6); await T[A](); await L.quit(); console.log('ERRORS', J(L.errs)); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0); })().catch(e => { console.log('FAIL crash', String(e && e.stack || e).slice(0, 900)); process.exit(1); });
