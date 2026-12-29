// 🔎 今晚大更新的游戏（红蓝密码、Ban Luck、炸翻天、抢皇冠、百米冲刺、荡秋千、8 球、斯诺克、大乱斗、贪吃蛇），换个人来找毛病（纯 node，几部手机跑整份真的 app）。每一条都是先在旧的代码上红过才修
// node test/t_hunt2.js [1,2…]；旧的：WIN_SRC=旧的.js node test/t_hunt2.js
const A = require('./lib_act'), { room, begin, run, until, over } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));

// 1. Ban Luck：当庄的不是房主，轮到庄家的时候他断线 / 锁屏 → 不可以全桌一直等
T[1] = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'banluck')) return ok(false, 'Ban Luck 开得起来');
  const toBanker = async () => { for (let i = 0; i < 12; i++) { await b.x('GAMES.banluck.acts.becomeBanker')(); await run(W, 600); if (g().ph === 'done') continue; await a.x('GAMES.banluck.acts.forceNext')(); await run(W, 600); if (g().ph === 'banker' && g().banker === b.id) return true; await a.save(st => { st.g.ph = 'done'; }); await run(W, 400); } };
  await a.x('GAMES.banluck.acts.forceNext')(); await run(W, 500); await a.save(st => { st.g.ph = 'done'; }); await run(W, 500); ok(await toBanker(), '小美当庄，轮到她');
  W.cut(b.id, 9e8); await run(W, 45000); ok(g().ph === 'done', `庄家断线，45 秒内自动开牌（${g().ph}）`); const sum = Object.values(g().delta).reduce((x, y) => x + y, 0); ok(sum === 0, '筹码加起来还是 0'); clean(W);
};

// 2. Ban Luck：房主和庄家同时按「下一局」，只可以开一局
T[2] = async () => {
  const [W, a, b, c] = await room(3, { seed: 4, src }), g = () => W.db().g, N = a.x('GAMES.banluck.acts'), M = b.x('GAMES.banluck.acts'); if (!await begin(W, [a, b, c], 'banluck')) return ok(false, 'Ban Luck 开得起来');
  let skip = 0, tries = 0; for (let i = 0; i < 60; i++) { await a.save(st => { st.g.ph = 'done'; st.g.banker = b.id; }); await run(W, 900); const r = g().round; N.next(); M.next(); await run(W, 1500); tries++; if (g().round !== r + 1) skip++; }
  ok(!skip, `同时按 ${tries} 次下一局：没有一次跳过一局（跳了 ${skip} 次）`); clean(W);
};

(async () => { for (const k in T) if (!only.length || only.includes(k)) try { await T[k](); } catch (e) { ok(false, `第 ${k} 条跑不完 ` + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(bad ? `❌ ${bad} 个不对` : '✅ 全部对'); process.exit(bad ? 1 : 0); })();
