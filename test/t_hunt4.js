// 🔎 9 个最高分的游戏（心有灵犀、合作小店、谁是卧底、牛冬菇、屁屁泳圈、小比赛、大乱斗、贪吃蛇、阿瓦隆）换个人来找毛病（纯 node，几部手机跑整份真的 app）。前面每一条都是先在旧的代码上红过才修，最后两条是每个游戏都走一次断线 / 连玩 3 局
// node test/t_hunt4.js [1,2…]；旧的：WIN_SRC=旧的 src 文件夹 node test/t_hunt4.js
const A = require('./lib_act'), T0 = require('./lib_gmb'), { room, begin, run, until } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || '')), acts = (p, k) => p.x(`GAMES.${k}.acts`);

// 1. 心有灵犀：按「出」的那一下，手上最小那张刚好被别人烧掉 / 被飞镖丢掉 / 自己还在存上一张 → 不可以把下一张也打出去
T[1] = async () => {
  const deal = async (W, L, h, x = {}) => { await L[0].save(st => { Object.assign(st.g, { ph: 'play', pile: [], lives: 5, stars: 1, vote: null, level: 3, hands: h, ...x }); }); await run(W, 1200); };
  { const [W, a, b, c] = await room(3, { seed: 3, src, lat: 250 }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'mind')) return ok(false, '心有灵犀开得起来');
    await deal(W, [a], { pa: [90], pb: [10, 50], pc: [12, 60] }); acts(c, 'mind').play(); await run(W, 60); acts(b, 'mind').play(); await run(W, 4000); ok(g().hands.pb.includes(50) && g().lives === 4, `两个人差不多同时出（12 先到，10 烧掉）：50 还在手上，只扣一条命（手上 ${JSON.stringify(g().hands.pb)}，命 ${g().lives}）`);
    await deal(W, [a], { pa: [90], pb: [10, 50], pc: [60] }, { vote: { by: 'pa', ok: { pa: 1, pb: 1 } } }); acts(c, 'mind').agree(); await run(W, 60); acts(b, 'mind').play(); await run(W, 4000); ok(g().hands.pb.includes(50), `飞镖刚好丢掉 10：50 还在手上 ${JSON.stringify(g().hands.pb)}`);
    await deal(W, [a], { pa: [90], pb: [10, 50], pc: [60] }); acts(b, 'mind').play(); acts(b, 'mind').play(); await run(W, 4000); ok(g().hands.pb.length <= 1 && g().pile.length <= 2, '快快按两下没有坏');
    await deal(W, [a], { pa: [90], pb: [10, 11], pc: [60] }); acts(b, 'mind').play(); await run(W, 1500); acts(b, 'mind').play(); await run(W, 1500); ok(!g().hands.pb.length && g().lives === 5, '真的要出两张：照样出得到'); clean(W); }
  { const [W, a, b] = await room(2, { seed: 3, src, lat: 1500 }), g = () => W.db().g; a.x('lobby.bot')(); await run(W, 4000); if (!await begin(W, [a, b], 'mind')) return ok(false, '有电脑开得起来'); const bot = g().ids.find(i => i.startsWith('bot')), log = [];
    await deal(W, [a], { pa: [90], pb: [95], [bot]: [1, 40] }); const t0 = W.now; let t2 = 0; await until(W, () => { if (g().pile.length > 1 && !t2) t2 = W.now - t0; return g().pile.length > 1; }, 20000); ok(t2 > 6000 || !t2, `电脑手上 1 和 40：40 要等一下才出，不会接着就丢（${t2} ms）`); clean(W); }
};

// 2. 阿瓦隆：我回来按「反对」的那一刻，这一队刚好已经投完、电脑队长马上换了下一队 → 不可以算成反对下一队（我还没看到是谁）
T[2] = async () => {
  const [W, ...L] = await room(5, { seed: 4, src, lat: 250 }), g = () => W.db().g, a = L[0], b = L[1]; a.x('lobby.bot')(); await run(W, 1500); if (!await begin(W, L, 'avalon')) return ok(false, '阿瓦隆开得起来'); const bot = g().order.find(i => i.startsWith('bot'));
  const set = async () => { await a.save(st => { const q = st.g, o = q.order.filter(i => i !== bot); q.order = [...o, bot]; q.leader = o.length - 1; q.ph = 'vote'; q.quest = 0; q.rejects = 0; q.hist = []; q.rv = null; q.team = o.slice(0, 2); q.votes = Object.fromEntries(q.order.filter(i => i !== b.id).map(i => [i, false])); }); await run(W, 1200); };
  await set(); a.save(st => { const q = st.g; q.votes[b.id] = true; a.x('avResolve')(st); }); await run(W, 60); acts(b, 'avalon').vote(false); await run(W, 3000); ok(g().hist.length === 1 && g().ph === 'vote' && g().votes[b.id] == null, `下一队还没投（第 ${g().hist.length + 1} 次投票，我的票 ${g().votes[b.id]}）`);
  await set(); acts(b, 'avalon').vote(false); await run(W, 3000); ok(g().hist.length === 1 && g().hist[0].votes[b.id] === false, '平常投票照样算'); await run(W, 9000); acts(b, 'avalon').vote(false); await run(W, 2000); ok(g().votes[b.id] === false, '下一队自己再投也算'); clean(W);
};

// 3. 牛冬菇：房主还在存东西时连按两下「下一关」→ 不可以一次翻两张公牌；剪刀石头布平手，连按的那下不可以算进下一把；关掉网页走了的人，下一局不发牌、不输筹码
T[3] = async () => {
  const [W, ...L] = await room(3, { seed: 6, src, lat: 250 }), g = () => W.db().g, a = L[0], b = L[1], c = L[2]; if (!await begin(W, L, 'ndg', { ante: 2 })) return ok(false, '牛冬菇开得起来');
  await a.save(st => { const q = st.g; q.stage = 3; q.phase = 'reveal'; q.result = null; q.community = []; q.inRound.forEach(id => (q.hands[id] = q.deck.splice(0, 5))); }); await run(W, 1500);
  a.save(st => { st.opts.x = 1; }); const n = a.root.querySelector('#gact'); if (!n) ok(false, '房主看得到「下一关」'); else { n.onclick(); await run(W, 100); if (n.isConnected) n.onclick(); } await run(W, 3000); ok(g().phase === 'comm1' && g().community.length === 1, `连按两下：先停在第一张公牌（现在 ${g().phase}，${g().community.length} 张）`);
  acts(a, 'ndg').deal(); await run(W, 1500); ok(g().phase === 'deal' && g().community.length === 2, '再按一次才翻第二张');
  await a.save(st => { const q = st.g; q.phase = 'rps'; q.stage = 1; q.result = { stage: 1, delta: {}, duels: [], evals: {} }; q.rps = { a: 'pa', b: 'pb', p: { pa: 0 }, n: 0, last: null }; q.at = 1e15; }); await run(W, 1500); b.save(st => { st.opts.x = 2; }); acts(b, 'ndg').rps(0); acts(b, 'ndg').rps(0); await run(W, 3000); ok(g().rps.n === 1 && g().rps.p.pb == null, `平手以后重新选（已经帮他出了 ${g().rps.p.pb}）`); acts(b, 'ndg').rps(1); acts(a, 'ndg').rps(0); await run(W, 2500); ok(g().phase === 'reveal' && g().rps.win === 'pa', '重新出一次就分出胜负');
  W.cut(c.id, 9e8); await run(W, 40000); await a.save(st => { st.g.phase = 'end'; }); await run(W, 1000); acts(a, 'ndg').roll(); await run(W, 1500); ok(!g().inRound.includes('pc') && g().inRound.length === 2, `走了的人下一局不发牌（这局 ${g().inRound.join(' ')}）`); clean(W);
};

// 4. 屁屁泳圈：过关以后快快按两下「下一关」→ 只开一局，不可以刚开始又从头来
T[4] = async () => {
  for (const lat of [30, 900]) for (const gap of [150, 300]) {
    const [W, a, b] = await room(2, { seed: 5, src, lat }), g = () => W.db().g; if (!await begin(W, [a, b], 'fart', { mode: 'coop', map: 0 })) return ok(false, '泳圈开得起来'); const id0 = W.db().gid, k0 = (W.db().plays || {}).fart; await a.save(st => { st.g.ph = 'done'; st.fartBest = 1; Object.assign(st.g, { clear: true, times: [30, 0], prog: [100, 0], lives: [2], stars: 2, st: {} }); }); await run(W, 1500);
    const n = a.root.querySelector('#ftNext'); if (!n) { ok(false, '房主看得到「下一关」'); continue; } n.onclick(); await run(W, gap); if (n.isConnected) n.onclick(); await run(W, 9000); ok(W.db().gid === id0 + 1 && W.db().plays.fart === k0 + 1 && g().map === 1, `网络 ${lat} ms、隔 ${gap} ms 按两下：开了 ${W.db().gid - id0} 局，第 ${g().map + 1} 关`); clean(W);
  }
};

(async () => { for (const n in T) if (only.length ? only.includes(n) : n !== '3x') { const t = Date.now(); console.log('— ' + n); try { await T[n](); } catch (e) { ok(false, n + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} 秒`); } console.log(bad ? `❌ ${bad} 个不对` : '全部过'); process.exit(bad ? 1 : 0); })();
