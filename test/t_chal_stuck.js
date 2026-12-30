// 🧷 挑战 / 运动记录：一份送不出去不可以拖住别的、换人登入不可以卡住、关掉表也要讲结果。纯 node，不开浏览器。node test/t_chal_stuck.js；旧的来比：SRC=旧的src
const L = require('./lib_days'), { text } = require('./lib_chdom'); let bad = 0, t = 0; const say = (n, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + n, ok ? '' : typeof x === 'string' ? x : JSON.stringify(x)); };
Object.defineProperty(L.clock, 't', { get: () => t, set: x => (t = x) }); const at = s => (t = L.at(s));
const q = (p, s) => p.box.querySelector(s) || p.body.querySelector(s), press = (p, s) => { const e = q(p, s); if (!e) throw new Error('没有 ' + s + '：' + text(p.box.innerHTML).slice(0, 200)); return e.disabled ? null : e.onclick({ currentTarget: e, target: e }); }, tap = async (p, s) => { await press(p, s); await p.settle(); }, type = (p, s, v) => { const e = q(p, s); e.value = v; if (e.oninput) e.oninput(); }, see = p => text(p.box.innerHTML + p.body.kids.map(k => k.innerHTML).join(' '));
const make = async (n = 2) => { at('2026-12-05T10:00:00'); const be = L.fake(), raw = be.rpc, h = { hook: null }; be.rpc = async (u, fn, a) => { const x = h.hook && (await h.hook(u, fn, a, () => raw(u, fn, a))); return x || raw(u, fn, a); }; const U = await be.users(n); for (const [i, u] of U.entries()) await raw(u, 'ch_name', { p_name: '人' + '甲乙'[i] }); await be.link(U); const P = U.map((u, i) => L.phone(be, { uid: u, name: '人' + '甲乙'[i], pid: 'pid' + i, dom: true })); return { be, raw, h, U, P, logs: async i => (await raw(U[i], 'sp_home', {})).data.logs }; };
const go = async (p, ms) => { for (let i = 0; i < ms / 500; i++) { t += 500; await p.tick(); await p.settle(); } }, done = (p, ms) => { let ok = 0; Promise.resolve(p).then(() => (ok = 1), () => (ok = 1)); return () => ok; };
const form = async (p, k, F) => { await p.app.rec(); await tap(p, '#spGo'); await tap(p, `[data-spk=${k}]`); if (q(p, '#spSelf')) await tap(p, '#spSelf'); for (const i in F) type(p, '#spI_' + i, F[i]); await tap(p, '#spOk'); };
const T = [
  async () => { // 服务器一直不收其中一份（有号码的错），别的照送
    const x = await make(), p = x.P[0]; let first = ''; x.h.hook = async (u, fn, a) => { if (fn !== 'sp_add') return; first = first || a.p_id; if (a.p_id === first) return { data: null, error: { message: 'internal error', code: 'XX000' } }; };
    await p.app.fill('push', 30, 60); say('服务器出错的那一份：留在手机', p.app.draft().length === 1, p.app.draft()); p.net = false; await p.app.fill('squat', 20, 60); await p.app.fill('push', 11, 60); p.net = true; await p.app.flush(); const v = (await x.logs(0)).map(l => l.v).sort().join();
    say('后面两份照样送到，不会被拖住', v === '11,20', v); say('坏的那一份还在手机', p.app.draft().length === 1 && p.app.draft()[0].v === 30, p.app.draft()); p.say.length = 0; let n = 0; const step = async o => { for (let i = 1; i <= 5; i++) { t += 2000; o.keep(i, i * 2); n = i; await new Promise(setImmediate); } }; step.k = 'push'; const r = await p.app.work(null, step); say('可以开始新的运动', !r.err && n === 5, [r, p.say]); say('没有说网络不通', !/网络不通/.test(p.say.join()), p.say); x.h.hook = null; await p.app.flush(); say('服务器好了：全部都有，没有重复', (await x.logs(0)).map(l => l.v).sort((a, b) => a - b).join() === '5,11,20,30' && !p.app.draft().length, [(await x.logs(0)).map(l => l.v), p.app.draft()]);
  },
  async () => { // 真的没有网络：照旧挡住，照旧讲
    const x = await make(), p = x.P[0]; p.net = false; await p.app.fill('push', 30, 60); p.say.length = 0; const step = async () => {}; step.k = 'push'; const r = await p.app.work(null, step); say('真的没有网络：照旧不开始，讲网络不通', !!r.err && /网络不通/.test(p.say.join()), [r, p.say]);
  },
  async () => { // 对时间的时候换了人登入：不可以永远卡住
    const x = await make(), p = x.P[0]; let ok; const wait = new Promise(r => (ok = r)); let one = 1; x.h.hook = async (u, fn) => { if (fn === 'sp_home' && one) { one = 0; await wait; } }; p.app.form(); await p.settle(); p.uid = x.U[1]; ok(); await p.settle(); x.h.hook = null; await go(p, 1000);
    p.app.form(); await p.settle(); const d = done(press(p, '#chMk')); await go(p, 15000); const c = (await x.raw(x.U[1], 'ch_list', {})).data.list; say('换人登入以后按「开好」：开得到，不会永远卡住', d() && c.length === 1, [d(), c.length, text((q(p, '#chErr') || {}).innerHTML || ''), see(p).slice(0, 60)]);
  },
  async () => { // 慢慢送的时候把表关掉，服务器说不收：要讲
    const x = await make(), p = x.P[0]; let ok; const wait = new Promise(r => (ok = r)); x.h.hook = async (u, fn) => { if (fn === 'sp_add') { await wait; return { data: null, error: { message: '一天最多记 30 笔' } }; } }; await form(p, 'push', { v: '30', m: '3' }); p.say.length = 0; press(p, '#spY'); await p.settle(); p.body.kids.slice().forEach(k => k.remove()); ok(); await p.settle(); say('关掉表以后服务器不收：有讲哪一笔、为什么', /30 下/.test(p.say.join()) && /最多记 30 笔/.test(p.say.join()), p.say);
  },
  async () => { // 表还开着：照旧写在表里
    const x = await make(), p = x.P[0]; x.h.hook = async (u, fn) => (fn === 'sp_add' ? { data: null, error: { message: '一天最多记 30 笔' } } : null); await form(p, 'push', { v: '30', m: '3' }); p.say.length = 0; await tap(p, '#spY'); say('表还开着：错写在表里，字还在', /最多记 30 笔/.test(text(q(p, '#spE').innerHTML || q(p, '#spE').textContent)) && q(p, '#spI_v').value === '30' && !p.say.length, [see(p).slice(-200), p.say]);
  },
  async () => { // 连按两下、两台手机一起记：不重复、不少
    const x = await make(), p = x.P[0], p2 = L.phone(x.be, { uid: x.U[0], name: '人甲', pid: 'pid0', dom: true }); await form(p, 'push', { v: '30', m: '3' }); await form(p2, 'push', { v: '40', m: '3' }); press(p, '#spY'); press(p, '#spY'); press(p2, '#spY'); await p.settle(); await p2.settle(); say('连按两下、两台手机同时：刚好两笔', (await x.logs(0)).map(l => l.v).sort().join() === '30,40', await x.logs(0));
  },
  async () => { // 送到了、回条不见，关掉 app 再打开：不重复
    const x = await make(), p = x.P[0]; await form(p, 'push', { v: '30', m: '3' }); p.lose = 1; await tap(p, '#spY'); const p2 = L.phone(x.be, { uid: x.U[0], name: '人甲', pid: 'pid0', dom: true, store: p.store }); await p2.app.rec(); await p2.settle(); say('回条不见、重开 app：一笔，手机里没有剩', (await x.logs(0)).length === 1 && !p2.app.draft().length, [await x.logs(0), p2.app.draft()]);
  },
];
(async () => { for (const [i, f] of T.entries()) if (process.argv[2] == null || +process.argv[2] === i) try { await f(); } catch (e) { say('第 ' + i + ' 条跑得完', 0, String(e.stack).split('\n').slice(0, 3).join(' ')); } console.log(bad ? 'RED ' + bad : 'ALL GREEN'); process.exit(bad ? 1 : 0); })();
