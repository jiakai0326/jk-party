// 🌙 做挑战做到一半切走（晚上 6 点后，自由练 11 点后）、又没有网络：提示要讲真的发生的事，不可以全部说成「半夜」。纯 node，不开浏览器。
// node test/t_chal_part.js [第几条]；旧的：WIN_SRC=旧的src
const L = require('./lib_week'), D = require('./lib_days'), only = process.argv[2]; let bad = 0; const say = (n, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + n, ok ? '' : JSON.stringify(x)); };
const day = '2026-12-07T';
// 开一个挑战，几点开始做；回 { p, rep(n) 做 n 下、每下 2.2 秒, away(毫秒) 切走再回来, off/on 断网/有网, end, vals 服务器记的 }
async function mk(at, free) {
  const W = await L.world({ now: D.at(day + '10:00:00') }), p0 = await L.phone(W, 'p0'); await W.run(2500); const uid = (await W.signUp(p0, 'm0@t.test', '小安')).id, pb = await L.phone(W, 'pb'); await W.run(2500); const ub = (await W.signUp(pb, 'm1@t.test', '阿明')).id; await W.wait(pb.x('chSess')()); await W.wait(pb.x('chApi')('ch_list')); await W.wait(p0.x('chSess')()); await W.wait(p0.x('chApi')('ch_list'));
  const ok = (fn, a, u = uid) => { W.chal.clock.fix = W.now; const r = W.chal.rpc(fn, a, 'ch-' + u); if (r.error) throw new Error(fn + ' ' + r.error.message); return r.data; }; const c0 = ok('ch_create', { p_kind: 'push', p_target: 30, p_days: 5, p_start: D.iso(W.now), p_amount: 1000, p_vis: 'in' }); ok('ch_join', { p_code: c0.code, p_v: 1, p_amount: 1000 }, ub); ok('ch_start', { p_code: c0.code }); W.chal.clock.fix = 0;
  W.skip(D.at(day + at) - W.now); const p = await L.phone(W, 'p0'); let o = null; await W.run(4000); const fake = x => { o = x; const e = p.w.document.createElement('div'); e.className = 'ch-full'; p.root.appendChild(e); p.fe = e; return { finish() {} }; }; p.x('(f => { chCam = f; })')(fake);
  const c = await W.wait(p.x('chApi')('ch_get', { p_code: c0.code })); let out = 0; p.x('(f => { window.__cw = f; })'); W.wait(p.x('chWork1')(free ? { kind: 'push', target: 1e9, today: p.x('chToday')(), free: d => (out = d) } : c.data, d => (out = d))); await W.until(() => o, 8000); const e = await W.wait(o.begin()); if (e) throw new Error('开不到 ' + e); const t0 = W.now; let v = 0;
  return { W, p, cutAway: async (ms = 3000) => { W.slow = u => (/_begin/.test(u) ? 2000 : 0); p.show(false); await W.until(() => !p.x('chDraft').all().length, 8000); p.cut = 1; await W.run(ms); W.slow = null; p.show(true); await W.run(500); }, get out() { return out; }, rep: async n => { for (let i = 0; i < n; i++) { await W.run(2200); o.keep(++v, Math.ceil((W.now - t0) / 1000)); } }, away: async ms => { p.show(false); await W.run(ms); p.show(true); await W.run(500); }, net: x => { p.cut = x ? 0 : 1; if (x) p.fire('online'); }, end: async () => { p.fe.remove(); await W.wait(o.end()); await W.run(1500); }, said: () => p.say.join('|'), last: () => p.say[p.say.length - 1] || '', vals: () => (free ? W.chal.F.sp_home(uid, {}).logs || [] : W.chal.F.ch_get(uid, { p_code: c0.code }).people[0].vals) };
}
const T = [
  async () => { // 晚上 8 点做 5 下，切走（送出去了），断网，回来再做 6 下，一直没有网络就按完成
    const a = await mk('20:00:00'); await a.rep(5); await a.cutAway(); await a.rep(6); const mid = a.said(); await a.end();
    say('切走时送出去 5 下', a.vals()[0] === 5, a.vals()); say('没有说成半夜', !/半夜|昨天/.test(a.said()), a.said()); say('讲后面做的 6 下没有存到，前面 5 下存好了', /6 下没有存到/.test(a.last()) && /前面.*存好/.test(a.last()), a.last()); say('还在做的时候就讲：现在没有网络，做了不算', /没有网络/.test(mid), mid); a.net(1); await a.W.run(40000); say('有网络以后：真的只有 5 下（提示没有骗人）', a.vals()[0] === 5, a.vals());
  },
  async () => { // 一样，但是做到一半网络回来了：只算得到有网络以后的
    const a = await mk('20:00:00'); await a.rep(5); await a.cutAway(); await a.rep(20); a.net(1); await a.rep(2); await a.end(); const g = a.vals()[0]; await a.W.run(30000); say('没有说成半夜', !/半夜|昨天/.test(a.said()), a.said()); say('后面的有算到一些，没有多算', g > 5 && g < 27 && a.vals()[0] === g, [g, a.vals()]); say('讲今天一共算到几下，跟服务器一样', new RegExp(`一共 ${g} 下`).test(a.last()), [g, a.said()]);
  },
  async () => { // 过了半夜才没有网络：照旧讲半夜
    const a = await mk('23:59:40'); await a.rep(8); a.net(0); await a.rep(6); await a.end(); say('真的过了半夜：还是讲半夜后的没有存到', /半夜后做的没有存到/.test(a.said()), a.said()); a.net(1); await a.W.run(40000); say('半夜前的有存到', a.vals()[0] > 5, a.vals());
  },
  async () => { // 自由练：晚上 11 点后切走
    const a = await mk('23:10:00', 1); await a.rep(5); await a.cutAway(); await a.rep(6); await a.end(); say('自由练：没有说成半夜', !/半夜|昨天/.test(a.said()), a.said()); say('自由练：讲后面 6 下没有存到', /6 下没有存到/.test(a.last()), a.last());
  },
  async () => { // 切走时送出去了，回条不见，回来也没有网络：不知道送到了没有。服务器其实记了 5 下，后面的 6 下它不会再加上去
    const a = await mk('20:00:00'); await a.rep(5); let one = 1; a.W.lose = u => (/ch_save/.test(u) && one ? ((one = 0), true) : false); a.p.show(false); await a.W.until(() => a.vals()[0] === 5, 5000); a.net(0); await a.W.run(20000); a.p.show(true); await a.W.run(500); await a.rep(6); await a.end(); a.net(1); await a.W.run(60000); const g = a.vals()[0]; say('回条不见：没有重复算', g <= 11 && g >= 5, g); say('没有全部算到就要讲，不可以说全部存好了', g === 11 || (/后面的 6 下没有存到/.test(a.said()) && !/存好刚才的 11 下/.test(a.said())), [g, a.said()]);
  },
  async () => { // 切走时回条不见，回来的头两秒还没有网络，之后就有了（iPhone 解锁常常这样）：后面做的 25 下不可以不见
    const a = await mk('20:00:00'); await a.rep(5); let one = 1; a.W.lose = u => (/ch_save/.test(u) && one ? ((one = 0), true) : false); a.p.show(false); await a.W.until(() => a.vals()[0] === 5, 5000); a.net(0); await a.W.run(20000); a.p.show(true); await a.W.run(500); await a.rep(1); a.net(1); await a.rep(24); await a.end(); await a.W.run(30000); const g = a.vals()[0]; say('回条不见、两秒后有网络：30 下全部算到', g === 30, [g, a.said()]); say('没有吓人', !/没有存到|没有算/.test(a.said()), a.said());
  },
  async () => { // 回条不见、一直没有网络，过了半夜才有：昨天那份少算的要讲
    const a = await mk('23:58:00'); await a.rep(5); let one = 1; a.W.lose = u => (/ch_save/.test(u) && one ? ((one = 0), true) : false); a.p.show(false); await a.W.until(() => a.vals()[0] === 5, 5000); a.net(0); await a.W.run(5000); a.p.show(true); await a.W.run(500); await a.rep(6); const w = D.at('2026-12-08T00:00:03') - a.W.now; if (w > 0) await a.W.run(w); await a.rep(1); a.net(1); await a.rep(8); await a.end(); await a.W.run(20000); say('昨天只记到 5 下：讲后面的 6 下没有存到', a.vals()[0] === 5 && /后面的 6 下没有存到/.test(a.said()), [a.vals(), a.said()]); say('今天的照算', a.vals()[1] >= 8, a.vals());
  },
  async () => { // 根本没有送到（不是回条不见）：有网络以后全部都算，不可以说没有存到
    const a = await mk('20:00:00'); await a.rep(5); a.net(0); await a.away(4000); await a.rep(6); await a.end(); a.net(1); await a.W.run(40000); say('没有送到过：11 下全部算到，没有吓人', a.vals()[0] === 11 && !/没有存到|半夜/.test(a.said()), [a.vals(), a.said()]);
  },
  async () => { // 自由练也一样
    const a = await mk('23:10:00', 1); await a.rep(5); let one = 1; a.W.lose = u => (/sp_save/.test(u) && one ? ((one = 0), true) : false); a.p.show(false); await a.W.run(500); a.net(0); await a.W.run(20000); a.p.show(true); await a.W.run(500); await a.rep(1); a.net(1); await a.rep(24); await a.end(); await a.W.run(30000); const g = a.vals().reduce((s, l) => s + l.v, 0); say('自由练，回条不见、两秒后有网络：30 下全部算到', g === 30, [g, a.said()]);
  },
  async () => { // 切走以后没有网络，一直做到过半夜：半夜前那几下没有存到，也要讲
    const a = await mk('23:58:00'); await a.rep(5); await a.cutAway(); await a.rep(6); const w = D.at('2026-12-08T00:00:05') - a.W.now; if (w > 0) await a.W.run(w); await a.rep(1); const s = a.last(); say('过半夜那一下：讲没有网络时做的 6 下没有存到', /6 下没有存到/.test(s), a.said()); a.net(1); await a.rep(4); await a.end(); await a.W.run(20000); say('昨天 5 下，今天的照算', a.vals()[0] === 5 && a.vals()[1] >= 4, a.vals());
  },
  async () => { // 一直有网络：切走再回来，全部都算，不会吓人
    const a = await mk('20:00:00'); await a.rep(5); await a.away(4000); await a.rep(6); await a.end(); say('有网络：11 下全部算到', a.vals()[0] === 11, [a.vals(), a.said()]); say('没有讲「没有存到」「没有网络」', !/没有存到|没有网络|不通/.test(a.said()), a.said());
  },
];
(async () => { for (let i = 0; i < T.length; i++) if (only == null || +only === i) { console.log('— ' + i); try { await T[i](); } catch (e) { say('第 ' + i + ' 条跑得完', 0, e.stack.split('\n').slice(0, 3)); } } console.log(bad ? 'FAIL ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0); })();
