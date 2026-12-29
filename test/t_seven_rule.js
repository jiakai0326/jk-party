// 💪🐤🎯🏹 拔河、飞飞鸟、射箭、手势射箭 的新规则：几部手机跑真的 app（纯 node，不开浏览器）
// node test/t_seven_rule.js          全部；node test/t_seven_rule.js tug,flap  只跑这几个
const { room, begin, run, until, host, over, ev, back, card } = require('./lib_act'), only = (process.argv[2] || '').split(',').filter(Boolean); let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); }, T = [], test = (n, f) => T.push([n, f]), G = W => W.db().g;
const go = async (g, n = 3, seed = 3) => { const [W, ...L] = await room(n, { seed }); if (!await begin(W, L, g)) throw new Error('开不起来 ' + g); return [W, L]; };
const clean = (W, g) => say(g + ': 没有报错', !W.err.length, W.err.slice(0, 2).join(' | '));
test('tug', async () => {
  const [W, L] = await go('tug', 4), B = L[1], el = () => B.x('(performance.now() - tg.local) / 1000'), at = async s => { while (el() < s) await run(W, 100); }, hit = () => { const n = B.x('tg.n.pb || 0'); B.x('tgHit')(); return B.x('tg.n.pb') - n; };
  say('tug: 倒数的时候点不算', !hit()); await at(3); say('tug: 平常一下算一下', hit() === 1); await at(7.4); say('tug: 一起喊的时候一下算两下', hit() === 2); await at(10.5); say('tug: 喊完回到一下', hit() === 1); await at(20.6); say('tug: 最后 5 秒一下算两下', hit() === 2);
  const r = B.x('tg.canvas.onpointerdown'), n = B.x('tg.n.pb'); r(ev()); say('tug: 点画面也算', B.x('tg.n.pb') === n + 2); await until(W, () => over(W.db()), 15000); const g = G(W); say('tug: 有点的那队赢', g.ph === 'done' && g.winner === B.x("tgTeam(S.g, 'pb')") && g.win === g.winner, 'winner ' + g.winner); const t = B.x('tg.n.pb'); B.x('tgHit')(); say('tug: 打完再点不算', B.x('tg.n.pb') === t);
  await run(W, 3500); say('tug: 每台结果卡一样', new Set(L.map(p => card(p).replace(/（你）/g, ''))).size === 1, card(B).slice(0, 80)); clean(W, 'tug');
});
test('tug2', async () => { const [W, L] = await go('tug', 2); await until(W, () => over(W.db()), 40000); say('tug: 没有人点 = 平手，不会卡住', G(W).winner === -1 && G(W).win == null); clean(W, 'tug 平手'); });
test('flap', async () => {
  const [W, L] = await go('flap', 3), [A, B, C] = L; await run(W, 3600); const keep = p => p.x('fl.me && (fl.me.y = 300, fl.me.vy = -50, fl.safe = performance.now() + 60000)'); B.x("fl.me.alive = false; fl.me.x = 200; fl.dead.pb = 200; bcast({ t: 'fd', id: 'pb', x: 200 })"); for (let i = 0; i < 5; i++) { keep(A); keep(C); await run(W, 100); }
  B.x('fl.canvas.onpointerdown')(ev(250, 300)); await run(W, 300); say('flap: 撞了的人丢番茄，别人看得到', C.x('fl.tom.length') === 1 && A.x('fl.tom[0].id') === 'pb', C.x('fl.tom.length')); B.x('fl.canvas.onpointerdown')(ev(200, 300)); await run(W, 200); say('flap: 不可以一直丢', C.x('fl.tom.length') === 1);
  if (C.x('fl.me.alive')) { C.x('fl.canvas.onpointerdown')(ev(200, 300)); await run(W, 200); say('flap: 还在飞的人点 = 飞，不是丢', A.x('fl.tom.length') === 1); } for (const p of [A, C]) p.x('fl.safe = 0'); await until(W, () => over(W.db()), 60000); say('flap: 打得完', over(W.db())); say('flap: 番茄不影响距离', G(W).results.pb === 200, JSON.stringify(G(W).results)); clean(W, 'flap');
});
test('archery', async () => {
  const [W, L] = await go('archery', 2), A = L[0]; await run(W, 4200); const land = (n, x, y, tx = 180, t = 5) => { A.x(`(az.s.n = ${n}, azArNext(az.s), az.s.ax = ${x}, az.s.ay = ${y}, az.s.done = false)`); const s = A.x('az.s.score'); A.x(`azArLand(az.s, ${tx}, ${t})`); return A.x('az.s.score') - s; };
  say('archery: 正中 = 10', land(0, 180, 230) === 10); say('archery: 脱靶 = 0', land(1, 20, 60) === 0); A.x('(az.s.n = 2, azArNext(az.s))'); const b = A.x('azArBal(az.s, 5)'); say('archery: 第 3 支射破气球 = 12', land(2, b.x, b.y) === 12); say('archery: 最后一支算两倍', land(7, 180, 230) === 20);
  say('archery: 气球两边大家一样', L[0].x('az.s.side0') === L[1].x('az.s.side0')); L[1].x('az.s.done = true'); say('archery: 打得完', await until(W, () => over(W.db()), 90000)); clean(W, 'archery');
});
test('bow', async () => {
  const [W, L] = await go('bow', 3), [A, B] = L; await run(W, 4500); const who = A.x('lk7BowHitWho'), g = A.x('S.g'), x0 = A.x('lk7BowX')(2, 0), id = who(g, x0, 2.8); say('bow: 射高了会射到站着的朋友', id === 'pb', id); say('bow: 射到靶、射太高、射两人中间都不算', !who(g, x0, 1.5) && !who(g, x0, 3.6) && !who(g, 0, 2.8)); await run(W, 200);
  A.x(`bwLand({ x: ${x0}, y: 2.8, i: 0, seed: S.g.seed, rd: S.g.round }, performance.now())`); await run(W, 1500); say('bow: 射到朋友 0 分，分数存进去', JSON.stringify(G(W).sc.pa) === '[0]', JSON.stringify(G(W).sc)); say('bow: 打得完', await until(W, () => over(W.db()), 220000), G(W).ph); clean(W, 'bow');
});
(async () => { for (const [n, f] of T) { if (only.length && !only.some(k => n.startsWith(k))) continue; try { await f(); } catch (e) { say(n + ': 跑得完', false, e.stack.split('\n').slice(0, 4).join(' | ')); } } console.log(bad ? `\n❌ ${bad} 个不对` : '\n✅ 全部对'); process.exit(bad ? 1 : 0); })();
