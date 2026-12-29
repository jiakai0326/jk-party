// 🏆 谁赢谁输、今晚排行、个人数据：几部手机跑整份 app，不开浏览器（test/lib_room.js）。node test/t_win.js [只跑名字有这几个字的]
// WIN_SRC=旧的 src 文件夹 可以拿旧版来比（修好以前这里会红）
const { world, clone } = require('./lib_room'); const only = process.argv[2] || ''; let bad = 0, nErr = [];
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t + (ok || x === undefined ? '' : '  → ' + (typeof x === 'string' ? x : JSON.stringify(x)))); };
const T = [], test = (n, f) => T.push([n, f]), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), srt = a => (a || []).slice().sort();
const bots = n => st => { for (let i = 0; i < n; i++) st.players.push({ id: 'bot' + i, name: '电脑 ' + (i + 1), chips: st.startChips || 100, bot: true }); };
async function go(W, a, k, opt) { if (a.st().phase !== 'lobby') { a.lobby.toLobby(); await W.run(700); } a.lobby.pickGame(k); await W.run(400); if (opt) { await a.save(st => { st.opts[k] = { ...(st.opts[k] || {}), ...opt }; }); await W.run(200); } a.lobby.start(); await W.run(900); if (W.db().phase !== 'play' || W.db().game !== k) throw new Error('开不到 ' + k); }
const R = W => { const r = W.db().res; return r && { ids: srt(r.ids), rank: r.rank, gid: r.gid, game: r.game }; };

test('撞在一起存：一局只可以算一次', async () => {
  for (const m of ['没有人撞', '别人刚好也存了东西', '两部手机一起讲打完', '回条丢了']) for (const prov of [0, 1]) {
    const W = world({ prov }), [a, b] = await W.room(['pa', 'pb', 'pc']); await go(W, a, 'tug'); const end = p => p.api.save(st => { if (st.g.ph === 'done') return false; st.g.ph = 'done'; p.x('award')(st, ['pb', 'pa', 'pc']); });
    if (m === '别人刚好也存了东西') b.api.save(st => { st.zz = 1; }); if (m === '两部手机一起讲打完') end(b); if (m === '回条丢了') a.lose = 1; end(a); await W.run(12000);
    const n = ['pa', 'pb', 'pc'].map(i => W.of(i)); say(`${m}（先给大家看 ${prov ? '开' : '关'}）：每人 1 局，只有第一名赢 1`, eq(n.map(x => x.plays), [1, 1, 1]) && eq(n.map(x => x.wins), [0, 1, 0]), n); say(`${m}：今晚的分只加一次`, eq(W.db().night, { pb: 3, pa: 2, pc: 1 }), W.db().night); nErr.push(...W.err);
  }
});
test('存不进去的结果不可以算', async () => {
  const W = world(), [a, b] = await W.room(['pa', 'pb']); await go(W, a, 'tug'); a.cut = 1; a.api.save(st => { st.g.ph = 'done'; a.x('award')(st, ['pa', 'pb']); }); await W.run(9000); a.cut = 0; await W.run(20000);
  say('断网时自己以为赢了，其实没有存到：不算', W.of('pa').plays === (W.db().res ? 1 : 0), { of: W.of('pa'), res: W.db().res || null }); say('大家的次数一样', W.of('pa').plays === W.of('pb').plays, [W.of('pa'), W.of('pb')]); nErr.push(...W.err);
});
test('断网打完会补送，重开网页不会多算', async () => {
  const W = world(), [a, b, c] = await W.room(['pa', 'pb', 'pc']); await go(W, a, 'tug'); W.cut('pc', 15000); await W.run(500); await a.save(st => { st.g.ph = 'done'; a.x('award')(st, ['pc', 'pa', 'pb']); }); await W.run(40000);
  say('断网的人回来：成绩有补', eq(W.of('pc'), { plays: 1, wins: 1 }), W.of('pc')); await W.reload('pc'); await W.reload('pa'); await W.run(5000); say('重开网页：还是 1 局', W.of('pc').plays === 1 && W.of('pa').plays === 1, [W.of('pc'), W.of('pa')]); nErr.push(...W.err);
});
test('锁屏的时候别人又打完一局：前面那局不可以不见', async () => {
  const W = world(), [a, b, c] = await W.room(['pa', 'pb', 'pc']); await go(W, a, 'tug'); W.cut('pc', 60000); await W.run(1500); await a.save(st => { st.g.ph = 'done'; a.x('award')(st, ['pc', 'pa', 'pb']); }); await W.run(20000);
  await go(W, a, 'sumo'); say('第二局开始时他不在，没有他', !W.db().g.ids.includes('pc'), W.db().g.ids); await a.save(st => { st.g.ph = 'over'; a.x('award')(st, ['pa', 'pb']); }); await W.run(60000); say('他回来：第一局有补，第二局没有', eq([W.of('pc', 'tug'), W.of('pc', 'sumo')], [{ plays: 1, wins: 1 }, { plays: 0, wins: 0 }]), W.stats());
  for (let i = 0; i < 6; i++) { await go(W, a, 'tug'); await a.save(st => { st.g.ph = 'done'; a.x('award')(st, ['pb', 'pa', 'pc']); }); await W.run(1500); } say('连打很多局：不多不少', W.of('pa').plays === 8 && W.of('pb').plays === 8 && W.of('pc').plays === 7, W.stats()); say('记住的不会越来越多', JSON.stringify(W.db().res).length < 900, JSON.stringify(W.db().res).length);
  await W.reload('pb'); await W.run(4000); say('重开网页：不多算', W.of('pb').plays === 8, W.of('pb')); await W.run(15 * 60000); const n = W.calls.length; await W.reload('pa'); await W.run(4000); say('很久以前打完的，再进来不会再送', W.calls.length === n, W.calls.slice(n)); nErr.push(...W.err);
});
test('同一局的结果马上再盖一次（台球杯）：只算一次', async () => { const W = world(), [a] = await W.room(['pa', 'pb']); await go(W, a, 'pool8'); await a.save(st => { a.x('award')(st, ['pa', 'pb']); const t = st.res.t; a.x('stampRes')(st, { pa: 1, pb: 2 }); st.res.t = t + 5; }); await W.run(2000); say('每人 1 局', W.of('pa').plays === 1 && W.of('pb').plays === 1, W.stats()); nErr.push(...W.err); });
test('阿瓦隆：输的人也有玩', async () => {
  const W = world(), L = await W.room(['pa', 'pb', 'pc', 'pd', 'pe']), a = L[0]; await go(W, a, 'avalon'); const ro = W.db().g.roles, evil = Object.keys(ro).filter(i => !a.x('AV').ROLE[ro[i]].good);
  await a.save(st => { st.g.ph = 'over'; st.g.winner = 'evil'; a.x('avAward')(st); }); await W.run(1500); const all = L.map(p => [p.id, W.of(p.id)]); say('五个人都有 1 局', all.every(x => x[1].plays === 1), all); say('只有坏人赢', all.every(x => x[1].wins === (evil.includes(x[0]) ? 1 : 0)), { evil, all }); nErr.push(...W.err);
});
test('牌局：输的人、庄家、没有人赢', async () => {
  const W = world(), [a] = await W.room(['pa', 'pb', 'pc']); await go(W, a, 'banluck', { bet: 10 });
  await a.save(st => { const g = st.g, d = { pa: 0, pb: 0, pc: 0 }; g.ids.forEach((id, i) => { d[id] = 10 * (i + 1); d[g.banker] -= d[id]; }); st.players.forEach(p => { p.chips = g.chips0[p.id] + d[p.id]; }); g.ph = 'done'; }); await W.run(300); const g = W.db().g, bk = g.banker; a.lobby.toLobby(); await W.run(1500);
  say('Ban Luck：三个人都有 1 局，庄家输了也有', ['pa', 'pb', 'pc'].every(i => W.of(i).plays === 1) && W.of(bk).wins === 0, { bk, s: ['pa', 'pb', 'pc'].map(i => W.of(i)) }); say('赢最多的那个人赢 1', W.of(g.ids[1]).wins === 1 && W.of(g.ids[0]).wins === 0, W.stats());
  await go(W, a, 'ndg'); await a.save(st => { const c = st.g.chips0; st.players.forEach((p, i) => { p.chips = c[p.id] + [30, -10, -20][i]; }); }); a.lobby.toLobby(); await W.run(1500); say('牛冬菇：输的两个人也有 1 局', ['pa', 'pb', 'pc'].every(i => W.of(i, 'ndg').plays === 1) && W.of('pa', 'ndg').wins === 1 && W.of('pb', 'ndg').wins === 0, W.stats().filter(r => r.game === 'ndg'));
  await go(W, a, 'hoo'); const nt = clone(W.db().night); await a.save(st => { st.players.forEach(p => { p.chips -= 10; }); }); a.lobby.toLobby(); await W.run(1500); say('鱼虾蟹全部人输：有玩 1 局，没有人赢，今晚不加分', ['pa', 'pb', 'pc'].every(i => eq(W.of(i, 'hoo'), { plays: 1, wins: 0 })) && eq(W.db().night, nt), W.stats().filter(r => r.game === 'hoo'));
  await go(W, a, 'ndg'); const r0 = W.db().res.gid; a.lobby.toLobby(); await W.run(1500); say('牌局还没有打完一手就回大厅：不算', W.db().res.gid === r0 && W.of('pb', 'ndg').plays === 1, R(W)); nErr.push(...W.err);
});
test('大老二：回大厅不可以多算一局', async () => {
  const W = world(), [a] = await W.room(['pa', 'pb', 'pc', 'pd']); await go(W, a, 'big2'); await a.save(st => { const g = st.g; g.hands.pb = []; g.hands.pa = g.hands.pa.slice(0, 2); g.hands.pc = g.hands.pc.slice(0, 5); g.hands.pd = g.hands.pd.slice(0, 9); a.x('b2End')(st, 'pb'); }); await W.run(1500); const n = clone(W.db().night); say('打完一手：每人 1 局', W.of('pb').plays === 1 && W.of('pd').plays === 1, W.stats());
  a.lobby.toLobby(); await W.run(1500); say('回大厅：还是 1 局、赢 1', eq(W.of('pb'), { plays: 1, wins: 1 }), W.of('pb')); say('回大厅：今晚的分没有再加', eq(W.db().night, n), [n, W.db().night]);
  await go(W, a, 'big2'); for (const w of ['pa', 'pb']) { await a.save(st => { const g = st.g; if (g.ph === 'end') a.x('b2Deal')(st); g.hands[w] = []; a.x('b2End')(st, w); }); await W.run(1200); } a.lobby.toLobby(); await W.run(1200); say('连打两手：多 2 局', W.of('pa').plays === 3, W.of('pa')); nErr.push(...W.err);
});
test('旁边看的人不算玩了一局', async () => {
  const W = world(), [a] = await W.room(['pa', 'pb', 'pc', 'pd']);
  for (const [k, who, fin] of [['gomoku', g => g.p, (st, x) => { const g = st.g; for (let i = 0; i < 4; i++) g.b[i] = 0; g.turn = 0; x('goPut')(st, 4); }], ['c4', g => g.p, (st, x) => { const g = st.g; [35, 36, 37].forEach(i => { g.b[i] = 0; }); g.turn = 0; x('c4Put')(st, 38); }], ['street', g => g.pair, (st, x) => { const g = st.g; g.ph = 'fight'; g.round = 3; g.wins = { [g.pair[0]]: 2 }; x('sfRoundEnd')(st, g.pair[0], 3); }]]) {
    await go(W, a, k); const w = who(W.db().g); await a.save(st => fin(st, a.x)); await W.run(1500); const P = ['pa', 'pb', 'pc', 'pd'].filter(i => W.of(i, k).plays); say(`${k}：只有下场的两个人有 1 局`, eq(srt(P), srt(w)) && W.of(w[0], k).wins === 1 && W.of(w[1], k).wins === 0, { w, P });
  } nErr.push(...W.err);
});
test('电脑赢了，真人不是第一', async () => {
  const W = world(), [a] = await W.room(['pa', 'pb']); await a.save(bots(2)); await W.run(300); await go(W, a, 'sumo'); await a.save(st => { st.g.ph = 'over'; a.x('award')(st, ['bot0', 'pb', 'bot1', 'pa']); }); await W.run(1500);
  say('电脑第一、我第二和第四：没有人赢', eq(R(W).rank, { pb: 2, pa: 4 }) && W.of('pb').wins === 0 && W.of('pa').wins === 0, R(W)); say('都有 1 局，电脑没有', W.of('pa').plays === 1 && W.of('pb').plays === 1 && !W.stats().some(r => /^bot/.test(r.pid)), W.stats()); say('今晚的分照旧：真人里面排 3 和 2', eq(W.db().night, { pb: 3, pa: 2 }), W.db().night); say('🥇 次数没有加', !(W.db().wins || {}).pb, W.db().wins);
  await go(W, a, 'sumo'); await a.save(st => { a.x('award')(st, ['pa', 'bot0', 'pb']); }); await W.run(1500); say('真的赢电脑：算赢，🥇 +1', W.of('pa').wins === 1 && W.db().wins.pa === 1 && R(W).rank.pb === 3, [R(W), W.db().wins]); nErr.push(...W.err);
});
test('合作拿 0 分：不是大家赢', async () => {
  const W = world(), [a] = await W.room(['pa', 'pb', 'pc']); for (const [k, pts, win] of [['just', 0, 0], ['cross', 0, 0], ['just', 2, 1]]) { await go(W, a, k); const n = clone(W.db().night || {}), b0 = W.of('pa', k); await a.save(st => { st.g.ph = 'over'; a.x('awardTeam')(st, st.g.ids, pts); }); await W.run(1500); const b = W.of('pa', k); say(`${k} ${pts} 分：有玩，${win ? '算赢' : '不算赢'}`, b.plays === b0.plays + 1 && b.wins === b0.wins + win, [b0, b]); say(`${k}：今晚每人加 ${pts}`, (W.db().night.pb || 0) === (n.pb || 0) + pts, W.db().night); } nErr.push(...W.err);
});
test('平手 / 没有人赢：有玩一局，没有人赢', async () => {
  const W = world(), [a] = await W.room(['pa', 'pb', 'pc', 'pd']), F = {
    gomoku: (st, x) => { const g = st.g, n = g.b.length; for (let i = 0; i < n; i++) { const r = (i / 15) | 0, c = i % 15; g.b[i] = ((c + 2 * (r % 2 ? 1 : 0) + ((r / 2) | 0)) >> 1) & 1; } g.b[0] = -1; g.turn = 0; x('goPut')(st, 0); },
    c4: (st, x) => { const g = st.g; for (let i = 0; i < g.b.length; i++) g.b[i] = (((i % 7) >> 1) + ((i / 7) | 0)) & 1; g.b[0] = -1; g.turn = 0; x('c4Put')(st, 0); },
    insider: (st, x) => { x('AWAY').insider(Object.assign(st, { g: Object.assign(st.g, { ph: 'ask', end: 1 }) }), () => false); }, bball: (st, x) => { st.g.score = [4, 4]; x('kbEnd')(st); }, whoami: (st, x) => { st.g.got = {}; x('whoEnd')(st); },
    blind: (st, x) => { const g = st.g; g.teams = [['pa', 'pb'], ['pc', 'pd']]; g.score = [3, 3]; g.cur = 1; g.round = g.rounds; x('bdNextTurn')(st); },
    snipe: (st, x) => { const g = st.g; g.team = { pa: 0, pb: 0, pc: 1, pd: 1 }; g.wins = { 0: 1, 1: 1 }; x('zjOver')(st); }, hook: (st, x) => { const g = st.g; g.duel = 0; g.team = { pa: 0, pb: 0, pc: 1, pd: 1 }; g.wins = { 0: 1, 1: 1 }; x('gouOver')(st); } };
  for (const k of Object.keys(F)) { await go(W, a, k); const who = srt(W.db().g.p || W.db().g.ids).filter(i => !/^bot/.test(i)), n = clone(W.db().night || {}); await a.save(st => F[k](st, a.x)); await W.run(1500); const g = W.db().g, P = ['pa', 'pb', 'pc', 'pd'].filter(i => W.of(i, k).plays); say(`${k}：平手真的打完了`, g.ph === 'over', g.ph); say(`${k}：玩的人都有 1 局，没有人赢，今晚不加分`, eq(P, who) && P.every(i => W.of(i, k).wins === 0) && eq(W.db().night || {}, n), { who, P, night: W.db().night }); }
  // 动作类的平手在画面的循环里，这里直接看程式：平手那一条路有没有记
  const src = ['app.js', 'g_shoot.js', 'g_snake.js'].map(f => require('path').join(process.env.WIN_SRC || __dirname + '/../src', f)).filter(f => require('fs').existsSync(f)).map(f => require('fs').readFileSync(f, 'utf8')).join('\n'), /* 大乱斗、贪吃蛇搬去自己的文件了 */ has = (t, re) => say(`${t}：平手也有记`, re.test(src)); has('拔河', /if \(w >= 0\) awardTeam\([^;]*; else stampRes\(st, \{\}\)/); has('枪战组队', /if \(sc\[0\] !== sc\[1\]\) awardTeam\([^;]*; else stampRes\(st, \{\}\)/); has('贪吃蛇抢地盘组队', /if \(gg\.winT\) awardTeam\([^;]*; else stampRes\(st, \{\}\)/); has('贪吃蛇组队', /if \(a !== b\) awardTeam\([^;]*; else stampRes\(st, \{\}\)/); has('炸弹组队', /if \(gg\.winT >= 0\) awardTeam\([^;]*; else stampRes\(st, \{\}\)/); nErr.push(...W.err);
});
test('数字炸弹：只剩一个数字也要算', async () => {
  const W = world(), [a, b, c] = await W.room(['pa', 'pb', 'pc']); await go(W, a, 'numbomb'); await a.save(st => { const g = st.g; g.lo = 5; g.hi = 6; g.bomb = 6; g.turn = 0; a.x('nbGuess')(st, 5); }); await W.run(1500); const g = W.db().g; say('轮到的人一定踩到，游戏结束', g.ph === 'over' && g.boom === g.ids[1], g); const o = g.ids.filter(i => i !== g.boom); say('三个人都有 1 局，踩到的没有赢', ['pa', 'pb', 'pc'].every(i => W.of(i).plays === 1) && W.of(g.boom).wins === 0 && W.of(o[0]).wins === 1, W.stats()); say('今晚有加分，踩到的没有', !!W.db().night && W.db().night[o[0]] === 3 && !W.db().night[g.boom], W.db().night); nErr.push(...W.err);
});
test('每个游戏：下场的真人都有，电脑没有', async () => {
  const W = world(), [a] = await W.room(['pa', 'pb', 'pc', 'pd', 'pe', 'pf']); await a.save(bots(2)); await W.run(500); const G = a.api.GAMES, miss = []; let n = 0;
  for (const k of Object.keys(G)) { const st = clone(a.st()), H = ['pa', 'pb', 'pc', 'pd', 'pe', 'pf'], ids = [...H, 'bot0', 'bot1'].slice(0, G[k].max); st.game = k; st.gid = 9; st.phase = 'play'; st.g = G[k].start(st, ids); const two = { gomoku: 'p', c4: 'p', street: 'pair' }[k], want = two ? st.g[two].filter(i => !/^bot/.test(i)) : ids.filter(i => H.includes(i)).slice(0, k === 'big2' ? 4 : 99), w = want[0] || 'bot0'; a.x('awardTeam')(st, [w]); n++; if (G[k].chips && k !== 'big2') continue; if (!eq(srt(st.res.ids), srt(want))) miss.push([k, st.res.ids.length, want.length]); }
  say(`${n} 个游戏的参加名单`, !miss.length && n > 100, miss); nErr.push(...W.err);
});
test('打一半回大厅：不算', async () => { const W = world(), [a] = await W.room(['pa', 'pb']); for (const k of ['sumo', 'tug', 'hook', 'quiz', 'gomoku']) { await go(W, a, k); a.lobby.toLobby(); await W.run(700); } say('没有成绩，没有加分', !W.stats().length && !Object.keys(W.db().night || {}).length, [W.stats(), W.db().night]); nErr.push(...W.err); });

const bar = p => String(p.x('cupBar')(p.x('viewFor')(p.id), p.st().phase === 'play')).replace(/<button[\s\S]*?<\/button>|<p class="hint[\s\S]*?<\/p>/g, '').replace(/<svg[\s\S]*?<\/svg>|<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const tap = p => { if (/id="cupNext"/.test(p.x('cupBar')(p.x('viewFor')(p.id), p.st().phase === 'play'))) p.lobby.cupNext(); };
const same = (W, L, t) => { const s = L.map(p => JSON.stringify([p.st().cup, p.st().night, bar(p)])); say(t + '：每台手机一样', s.every(x => x === s[0]), L.map(bar)); };
const cup = async (W, a, games) => { await a.save(st => { st.cup = { games, i: 0, score: {}, done: false, fin: false, n0: 1 }; return a.x('cupBegin')(st); }); await W.run(700); };
const fin = async (W, p, ids, team) => { await p.save(st => { st.g.ph = 'over'; p.x(team ? 'awardTeam' : 'award')(st, ids); }); await W.run(800); };
test('对决模式：整套', async () => {
  const W = world(), L = await W.room(['pa', 'pb', 'pc', 'pd']), [a, b, c, d] = L; await cup(W, a, ['fruit', 'shoot', 'dino', 'stack', 'eye']); await fin(W, a, ['pb', 'pa', 'pc', 'pd']); say('第一场 5 3 2 1', eq(W.db().cup.score, { pb: 5, pa: 3, pc: 2, pd: 1 }), W.db().cup.score); same(W, L, '第一场打完');
  await fin(W, a, ['pd', 'pa']); say('同一场讲两次打完：只算一次', eq(W.db().cup.score, { pb: 5, pa: 3, pc: 2, pd: 1 }), W.db().cup.score);
  tap(a); tap(a); await W.run(1200); say('连按两下：只跳一场（第一下以后按钮就不见了）', W.db().cup.i === 1 && W.db().game === 'shoot', W.db().cup.i); await fin(W, a, ['pc', 'pd'], 1); say('组队赢每人 3', eq(W.db().cup.score, { pb: 5, pa: 3, pc: 5, pd: 4 }), W.db().cup.score); say('同分的名次一样（都是第一）', (bar(a).match(/🥇/g) || []).length === 2, bar(a));
  W.cut('pd', 20000); a.lobby.cupNext(); await W.run(1000); await fin(W, a, ['pa', 'pb', 'pc']); await W.run(25000); same(W, L, '有人断线 20 秒再回来'); say('断线的人分数还在', W.db().cup.score.pd === 4, W.db().cup.score);
  const s0 = clone(W.db().cup.score); await b.save(st => { st.hostId = 'pb'; }); await W.run(1200); b.lobby.cupNext(); await W.run(1000); say('换了房主：新房主可以按下一场', W.db().cup.i === 3 && eq(W.db().cup.score, s0), W.db().cup); same(W, L, '换房主');
  c.x('leaveRoom')(true); await W.run(1500); await b.save(st => { st.players = st.players.filter(p => p.id !== 'pc'); }); await fin(W, b, ['pb', 'pa', 'pd']); same(W, [a, b, d], '有人中途走'); say('走的人不在榜上', !/undefined|\?/.test(bar(a)), bar(a));
  b.lobby.cupNext(); await W.run(900); await fin(W, b, ['pa', 'pb', 'pd']); b.lobby.cupNext(); await W.run(900); const S = W.db().cup; say('打完五场：结束，回大厅', S.done && W.db().phase === 'lobby', S); same(W, [a, b, d], '冠军'); const T0 = Object.entries(S.score).filter(x => x[0] !== 'pc'), top = Math.max(...T0.map(x => x[1])); say('冠军是总分最高的（同分就一起）', T0.filter(x => x[1] === top).every(x => bar(a).split('是今晚')[0].includes(W.db().players.find(p => p.id === x[0]).name)), [bar(a), S.score]);
  await W.run(500); b.lobby.cupStart(5); await W.run(900); const z = W.db().cup; say('再来一轮：分数从 0', !z.done && z.i === 0 && !Object.keys(z.score).length && W.db().phase === 'play', z); nErr.push(...W.err);
});
test('对决模式：平手、跳过、中途换', async () => {
  const W = world(), L = await W.room(['pa', 'pb']), [a] = L; await cup(W, a, ['fruit', 'mini', 'numbomb', 'dino']); await a.save(st => { st.g.ph = 'over'; }); a.lobby.toLobby(); await W.run(700); say('这场没有人得分：回大厅还可以继续', /对决进行中/.test(bar(a)), bar(a)); a.lobby.cupNext(); await W.run(800); say('下一场开了', W.db().cup.i >= 1 && W.db().phase === 'play', W.db().cup);
  const g0 = W.db().game; a.lobby.toLobby(); await W.run(500); a.lobby.pickGame('tug'); await W.run(300); a.lobby.start(); await W.run(700); await fin(W, a, ['pa', 'pb']); say('中途玩别的游戏：对决不加分', !Object.keys(W.db().cup.score).length, W.db().cup.score); a.lobby.toLobby(); await W.run(500);
  await a.save(st => { st.cup.games = ['fruit', 'avalon', 'dino']; st.cup.i = 0; }); await W.run(300); a.lobby.cupNext(); await W.run(800); say('人数不够的游戏跳过', W.db().game === 'dino' && W.db().cup.i === 2, W.db().game); same(W, L, '跳过'); await fin(W, a, ['pb', 'pa']); a.lobby.cupNext(); await W.run(800); say('最后一场打完就结束', W.db().cup.done && W.db().cup.score.pb === 5, W.db().cup); a.lobby.cupEnd(); await W.run(500); say('关掉', !W.db().cup); nErr.push(...W.err);
});
test('今晚排行：换名字、换角色、同名、离开再回来、过半夜', async () => {
  const W = world({ now: Date.parse('2026-12-26T23:58:00+08:00') }), L = await W.room(['pa', 'pb', 'pc'], { pa: { name: '小明' }, pb: { name: '小明' } }), [a, b] = L; await go(W, a, 'tug'); await fin(W, a, ['pa', 'pb', 'pc']); say('同名：分开算', eq(W.db().night, { pa: 3, pb: 2, pc: 1 }) && W.of('pa').wins === 1 && W.of('pb').wins === 0, W.db().night);
  await b.save(st => { const p = st.players.find(q => q.id === 'pb'); p.name = '新名字'; p.ch = '🐼'; }); await W.run(400); await W.run(180000); a.lobby.toLobby(); await W.run(600); await go(W, a, 'tug'); await fin(W, a, ['pb', 'pa', 'pc']); say('换了名字和角色、过了半夜：加在同一个人', eq(W.db().night, { pa: 5, pb: 5, pc: 2 }), W.db().night); say('🥇 次数', eq(W.db().wins, { pa: 1, pb: 1 }), W.db().wins);
  b.x('leaveRoom')(true); await W.run(2000); await W.reload('pb'); await W.run(1500); say('离开再回来：分数还在', W.db().night.pb === 5 && W.db().players.some(p => p.id === 'pb'), W.db().night); const s = L.filter(p => p !== b).map(p => JSON.stringify(p.st().night)); say('每台手机一样', s.every(x => x === JSON.stringify(W.db().night)), s); nErr.push(...W.err);
});
test('比分赛：每台手机一样，撞了不会多算', async () => {
  const W = world(), L = await W.room(['pa', 'pb', 'pc']), [a, b] = L; a.lobby.pickGame('sumo'); await W.run(300); a.lobby.match(3); await W.run(300); for (const w of ['pa', 'pb', 'pa']) { await go(W, a, 'sumo'); b.api.save(st => { st.zz = (st.zz || 0) + 1; }); await fin(W, a, [w, 'pc']); } const m = W.db().match; say('2 比 1，打完', eq(m.score, { pa: 2, pb: 1 }) && m.done && m.round === 3, m); const s = L.map(p => JSON.stringify(p.st().match)); say('每台手机一样', s.every(x => x === s[0])); say('个人数据也是 2 比 1，三局', W.of('pa').wins === 2 && W.of('pb').wins === 1 && W.of('pc').plays === 3, W.stats()); nErr.push(...W.err);
});
test('数据页、个人卡、手机自己加的那一份：数字一样', async () => {
  const W = world(), L = await W.room(['pa', 'pb']), [a, b] = L; for (const p of L) p.x('dpLoad')(0); await W.run(1500); for (const w of [['pa', 'pb'], ['pb', 'pa'], ['pa', 'pb']]) { await go(W, a, 'sumo'); b.api.save(st => { st.zz = (st.zz || 0) + 1; }); await fin(W, a, w); } await W.run(3000);
  for (const p of L) { const m = p.x('dpList')().find(q => q.id === p.id), s = W.of(p.id); say(`${p.id}：「我」页跟服务器一样`, !!m && m.plays === s.plays && m.wins === s.wins && s.plays === 3, [m, s]); p.x('dp').v.at = 0; p.x('dpLoad')(0); await W.run(1500); const q = p.x('dpList')().find(z => z.id === p.id); say(`${p.id}：重新读也一样`, q && q.plays === 3 && q.wins === s.wins, q); } nErr.push(...W.err);
});
(async () => { for (const [n, f] of T) { if (only && !n.includes(only)) continue; console.log('── ' + n); try { await f(); } catch (e) { say(n + ' 跑不完', false, String(e && e.stack).split('\n').slice(0, 4).join(' | ')); } } nErr = [...new Set(nErr)]; if (nErr.length) bad++; console.log('BAD', bad, 'ERRORS', JSON.stringify(nErr.slice(0, 5))); process.exit(bad ? 1 : 0); })();
