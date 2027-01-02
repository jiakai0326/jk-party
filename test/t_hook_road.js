// 🪝 勾勾乐整条路：几部手机真的按按钮、真的打（纯 node，不开浏览器）。node test/t_hook_road.js [名字的一部分]   WIN_SRC=旧的 src 可以对比
// 看的是：换局、整场完、再来一场的时候，有人断网、锁屏、同一秒倒下，大家看到的一样不一样、分数记对不对。招式和伤害在 hook_sim / t_hook_net
const H = require('./lib_hookroad'), { room, begin, fight, brain, lock, wake, card, rng, see, has, tap } = H, only = process.argv[2] || '';
let bad = 0; const errs = [], T = [], test = (n, f) => T.push([n, f]), J = JSON.stringify, say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, ok || x == null ? '' : typeof x === 'string' ? x : J(x)); };
const die = (p, by) => { const m = p.gou().me; m.inv = 0; m.hp = 0; m.lastBy = by; m.lastK = 'h'; }, rate = W => { const M = []; W.rpc = (f, a) => { if (f === 'party_match_add') M.push(a); return null; }; return M; };
const go = async (W, L, o) => { await begin(W, L, o); await fight(W, L); await W.run(2000); };

test('倒下那一刻断网', async () => {
  for (const prov of [0, 1]) for (const ms of [3000, 6000]) { const [W, a, b] = await room(2, { prov }), t = `${prov ? '先看到再存' : '存好才看到'}、断 ${ms / 1000} 秒：`; await go(W, [a, b]); a.gou().me.hp = 40; W.cut('pb', ms); await W.run(30); die(b, 'pa');
    let up = 0, full = 0, cd = [null, null], back = 0, r2 = 0; const t0 = W.now, seen = [0, 0];
    while (W.now - t0 < ms + 7000) { await W.run(50); if (W.db().g.round === 1) { if (b.gou().round === 1 && !b.gou().me.out && W.now - t0 > 200) up++; if (a.gou().round === 1 && a.gou().me.hp > 40) full++; } else if ((r2 = r2 || W.now) && W.now - r2 > 300 /* 存好的回条要一点时间才到 */) [a, b].forEach((p, i) => { if (p.gou().round === 2 && cd[i] == null && !seen[i]) { seen[i] = 1; cd[i] = p.el(); } }); if (W.db().g.round > 2) back = 1; }
    say(t + '倒下的人不会又站起来', !up, up + ' 格'); say(t + '打赢的人血不会自己补满', !full, full + ' 格'); say(t + '下一局大家都看到 3 2 1', cd.every(v => v != null && v < -2.5), cd); say(t + '最后时间一样', Math.abs(a.el() - b.el()) < 0.3 && W.db().g.round === 2 && !back, [a.el(), b.el(), W.db().g.round]); errs.push(...W.err); }
});
test('有人倒下，别人马上看到', async () => {
  for (const [who, o] of [['真人', {}], ['电脑', { mode: 'team' }]]) { const [W, a, b, c] = await room(3, { db: 700 }); await go(W, [a, b, c], o); const id = who === '真人' ? 'pb' : W.db().g.ids.find(i => i.startsWith('bot')), m = who === '真人' ? b.gou().me : a.gou().bots[id]; let up = 0; m.inv = 0; m.hp = 0; m.lastBy = 'pa'; m.sent = 0; await W.run(200); for (let i = 0; i < 8; i++) { await W.run(50); if (!c.x('gouOf')(id).out) up++; } say(who + '：倒下以后没有又站起来', !up, up + ' 次'); errs.push(...W.err); }
});
test('刚倒下还没存到就重开网页', async () => {
  for (const n of [2, 3]) { const [W, ...L] = await room(n, { db: 900 }), b = L[1]; await go(W, L); die(b, 'pa'); await W.run(200); b.x('gouKeep')(); W.db(); const ok0 = !(W.db().g.dead || {}).pb && W.db().g.round === 1, q = await H.phone(W, 'pb', { name: '阿二' }); q.x('joinRoom')(W.code); await W.run(9000); const g = W.db().g;
    say(n + ' 个人：重开的那一刻真的还没存到', ok0); say(n + ' 个人：回来还是倒下，打倒算一次', (n === 2 ? g.round === 2 && g.wins.pa === 1 : g.round === 1 && g.dead.pb === 1) && g.ko.pa === 1, [g.round, g.wins, g.dead, g.ko, q.gou().me.hp]); errs.push(...W.err); }
});
test('按准备、开打的时候', async () => {
  const clk = async (W, L, t) => { await W.until(() => W.db().g.ph === 'play', 20000); await W.run(400); const E = L.map(p => p.el()); say(t + '大家都有 3 2 1', Math.max(...E) < -2.5, E); say(t + '时间一样', Math.max(...E) - Math.min(...E) < 0.3, E); errs.push(...W.err); };
  for (const prov of [0, 1]) { const [W, a, b, c] = await room(3, { prov }); await begin(W, [a, b, c], {}, false); [b, c].forEach(p => tap(p, '#gouGo')); await W.run(1500); W.cut('pa', 3000); await W.run(30); a.x('gouGo')(a.st().g); await clk(W, [a, b, c], `房主按「不等了」刚好断网${prov ? '（先看到）' : ''}：`); }
  const [X, ...L] = await room(3); await begin(X, L, {}, false); let n = 9; L.forEach(p => tap(p, '#gouGo')); await X.until(() => X.db().g.picked && L.every(p => X.db().g.picked[p.id]), 9000); const sv = () => { if (n-- > 0 && X.db().g.ph === 'pick') { L[1].api.save(st => { st.t9 = n; }); L[2].api.save(st => { st.t8 = n; }); L[1].w.setTimeout(sv, 150); } }; sv(); await clk(X, L, '房主要开打，别人一直在存：'); // 撞在一起：房主先看到开打，又退回准备画面
});
test('同时把对方打倒，刚好是最后一局', async () => {
  for (const prov of [0, 1]) for (const gap of [0, 20, 60]) { const [W, a, b] = await room(2, { prov }), t = `差 ${gap} 毫秒${prov ? '（先看到）' : ''}：`; await go(W, [a, b]); await a.save(st => { st.g.wins = { pa: 2, pb: 2 }; }); await W.run(1000); die(a, 'pb'); await W.run(gap); die(b, 'pa'); await W.run(1200); const g = W.db().g;
    say(t + '只有一个人赢', g.ph === 'over' && !!g.win && g.wins[g.win] === 3, g.wins); say(t + '最后一击演的是真的倒下那个', [a, b].every(p => p.gou().kof && p.gou().kof.fk.v === g.fk.v), [g.fk.v, [a, b].map(p => p.gou().kof && p.gou().kof.fk.v)]); await W.run(6000); say(t + '成绩卡一样', card(a) === card(b) && card(a).includes('赢了'), [card(a).slice(0, 40), card(b).slice(0, 40)]); errs.push(...W.err); }
});
test('打完的时候不在，回来已经开下一场', async () => {
  for (const how of ['锁屏', '断网']) { const [W, a, b, c] = await room(3), M = rate(W); await go(W, [a, b, c]); await a.save(st => { st.g.wins = { pa: 2 }; }); await W.run(500); const seed = W.db().g.seed; how === '锁屏' ? lock(W, c, 24000) : W.cut('pc', 24000); await W.run(500); die(b, 'pa'); await W.until(() => W.db().g.ph === 'over', 20000); await W.run(4000); const res = W.db().res.hk; tap(a, '#gouAgain'); for (let i = 0; i < 300; i++) { await W.run(100); wake(W); }
    const m = M.filter(x => x.p_key.includes(':' + seed + ':')), k = id => m.filter(x => x.p_pid === id); say(how + '：三个人都有数据表', new Set(W.calls.map(x => x.p_pid)).size === 3, W.calls.length); say(how + '：三个人都有评分，每人一次', ['pa', 'pb', 'pc'].every(id => k(id).length === 1), m.map(x => x.p_pid));
    say(how + '：评分的栏位跟平常一样', !!k('pc')[0] && J(Object.keys(k('pc')[0].p_d).sort()) === J(Object.keys(k('pa')[0].p_d).sort()) && k('pa')[0].p_d.win === 1 && k('pc')[0].p_d.win === 0 && k("pa")[0].p_d.rounds === k("pc")[0].p_d.rounds, m.map(x => x.p_d)); say(how + '：房间状态没有变重', J(res || {}).length < 260, J(res || {}).length); errs.push(...W.err); }
});
test('单挑赛决赛两个人一起掉线', async () => {
  const [W, ...L] = await room(3); await go(W, L, { mode: 'duel', fmt: 'ko' }); await L[0].save(st => { const g = st.g, x = g.ids.find(i => !g.pairs[0].includes(i)); g.pairs = [g.pairs[0]]; Object.assign(g, { fin: 1, stage: 2, lost: [x], dead: { [x]: 1 }, round: 2, pw: {} }); }); await fight(W, L); await W.run(6000); const F = W.db().g.pairs[0], who = W.db().g.lost[0]; for (const id of F) W.cut(id, 60000); await W.until(() => W.db().g.ph === 'over', 40000); await W.run(1500); const st = W.db();
  say('成绩卡写平手', st.g.win == null && card(W.ph[who]).includes('平手'), card(W.ph[who]).slice(0, 60)); say('今晚的分也没有人拿第一', !Object.keys(st.night || {}).length && !Object.values(st.res.rank).includes(1), [st.night, st.res.rank]); say('三个人都算有玩', st.res.ids.length === 3); errs.push(...W.err);
});
test('房间里本来有电脑', async () => { const [W, a] = await room(1); a.lobby.bot(); await W.run(500); await begin(W, [a], { mode: 'team' }); const L = W.db().players.map(p => p.name); say('没有两个一样名字的电脑', new Set(L).size === L.length && L.length === 4, L); errs.push(...W.err); });
test('真的打三场，换模式，中间有人断网、锁屏、换房主', async () => {
  for (const [n, seed, skew] of [[2, 3, [0, 40000]], [5, 8, [0, -30000, 25000, 0, 0]]]) { const R = rng(seed), [W, ...L] = await room(n, { skew, prov: n % 2 }), M = rate(W), G = () => W.db().g; await L[0].save(st => { st.game = 'hook'; }); await W.run(200); L[0].lobby.match(5); await W.run(300); let cards = 0, late = 0, diff = 0;
    for (const [i, o] of [{ mode: 'ffa' }, { mode: 'team' }, { mode: 'duel', fmt: 'ko' }].entries()) { const h = L.find(p => p.x('role') === 'host'); if (i) { tap(h, '#gouLobby'); await W.run(800); } await begin(W, [h, ...L.filter(p => p !== h)], o, false); const t0 = W.now; let next = W.now + 9000, k = 0, d0 = 0;
      while (G().ph !== 'over' && W.now - t0 < 600000) { await W.run(100); wake(W); for (const p of L) if (!p.hid) brain(p, R); if (W.now > next && k < 3) { const p = L[(k + i) % n]; next = W.now + 14000; [() => W.cut(p.id, 3000), () => lock(W, p, 2500), () => { const q = L.find(x => x.x('role') === 'host'), o2 = L.find(x => x !== q); q.lobby.giveHost(o2.id); }][k++](); d0 = W.now + 6000; }
        if (G().ph === 'play' && W.now > d0) { const E = L.filter(p => p.gou() && p.gou().round === G().round).map(p => p.el()); if (E.length === n && Math.max(...E) - Math.min(...E) > 1) late++; } }
      await W.run(9000); wake(W); if (new Set(L.map(card)).size === 1 && card(L[0]).length > 20) cards++; else diff = L.map(p => card(p).slice(0, 80)); }
    say(n + ' 个人：三场的成绩卡，每台手机一样', cards === 3, diff || cards); say(n + ' 个人：时间没有差一秒以上', late < 10, late); const per = (A, id) => new Set(A.filter(x => x.p_pid === id).map(x => x.p_key)).size; say(n + ' 个人：三场都记到，每人每场一次', L.every(p => per(W.calls, p.id) === 3 && per(M, p.id) === 3), L.map(p => [p.id, per(W.calls, p.id), per(M, p.id)])); say(n + ' 个人：比分记到第 3 局', W.db().match.round === 3 && L.every(p => see(p).includes(see(L[0]).includes('第 3') ? '第 3' : '')), W.db().match); errs.push(...W.err); }
});
(async () => { for (const [n, f] of T) if (n.includes(only)) { console.log('── ' + n); try { await f(); } catch (e) { say(n + ' 跑不完', false, e.stack.slice(0, 400)); } } const E = errs.filter(e => !/chxImC/.test(e)); /* 小画面没有真的画布，人物头像画不出来：不是这里要看的 */ if (E.length) say('没有报错', false, E.slice(0, 5)); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0); })();
