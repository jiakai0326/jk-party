// 🔎 整晚改过的游戏，换个人来找毛病（纯 node，几部手机跑整份真的 app）。每一条都是先在旧的代码上红过才修
// node test/t_hunt1.js [1,2…]；旧的：WIN_SRC=旧的.js node test/t_hunt1.js
const A = require('./lib_act'), { room, begin, run, until, over } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {};

// 1. 手忙脚乱：房主断线几秒（还是他当房主），那几秒刚好有单子到时间 → 单子不可以永远卡在那里
T[1] = async () => {
  const [W, ...L] = await room(3, { seed: 5, src }); if (!await begin(W, L, 'crew', { mode: 'free' })) return ok(false, '手忙脚乱开得起来');
  await until(W, () => W.db().g.ph === 'run' && Object.keys(W.db().g.ord).length === 3, 20000); await run(W, 800); const g = W.db().g, dur = Math.min(...Object.values(g.ord).map(o => o.dur)) * 1000, n0 = Object.values(g.ord).map(o => o.n), hp = g.hp;
  await run(W, dur - 1500); W.cut(L[0].id, 9000); await run(W, 11000); ok(L[0].x('role') === 'host', '断 9 秒，房主还是他');
  await until(W, () => over(W.db()) || n0.every(n => !Object.values(W.db().g.ord).some(o => o && o.n === n)), 40000);
  const left = Object.values(W.db().g.ord || {}).filter(o => o && n0.includes(o.n)).length; ok(over(W.db()) || !left, `断线时到时间的单子，回来以后会换新的（卡住 ${left} 张，${W.db().g.ph}）`);
  await until(W, () => over(W.db()), 240000); ok(over(W.db()), '没有人按，命扣完会结束'); ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));
};

(async () => { for (const k in T) if (!only.length || only.includes(k)) try { await T[k](); } catch (e) { ok(false, `第 ${k} 条跑不完 ` + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(bad ? `❌ ${bad} 个不对` : '✅ 全部对'); process.exit(bad ? 1 : 0); })();
