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

// 2. 屁屁泳圈：按着放屁的人断线了 → 他不可以一直放下去（圈一直被推去一边、结束还变成屁王）；没断的人按着，别人看到他一直在放
T[2] = async () => {
  const [W, a, b, c] = await room(3, { seed: 6, src }); if (!await begin(W, [a, b, c], 'fart', { mode: 'coop', map: 0 })) return ok(false, '屁屁泳圈开得起来');
  await run(W, 4500); const f = (p, id) => p.x(`!!(ft && ft.inp[${JSON.stringify(id)}].f)`), sec = (p, id) => p.x(`((ft.st || {})[${JSON.stringify(id)}] || [0])[0]`);
  A.key(b, ' '); await run(W, 700); ok(f(a, b.id) && f(c, b.id), '按着放屁：别人看得到'); await run(W, 700); ok(f(a, b.id) || b.x('ft.my.gas') < 0.05, '按久一点还是看得到');
  A.key(b, ' ', 1); await run(W, 3000); A.key(b, ' '); await run(W, 500); ok(f(a, b.id), '再按一次也看得到'); W.cut(b.id, 9e8); await run(W, 2500); const s0 = sec(a, b.id); await run(W, 4000);
  ok(!f(a, b.id) && !f(c, b.id), '他断线了：别人那边不再放屁'); ok(sec(a, b.id) - s0 < 0.1, `断线以后不再算他放屁（多了 ${(sec(a, b.id) - s0).toFixed(1)} 秒）`); ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));
};

// 3. 派对小游戏：在旁边看的人锁屏一下，回来已经是下一个小比赛 → 别人的进度还要会动
T[3] = async () => {
  const [W, a, b] = await room(2, { seed: 8, src }); if (!await begin(W, [a, b], 'mini', { n: 7 })) return ok(false, '派对小游戏开得起来');
  const c = await A.phone(W, 'pc', { name: '阿三', src }); c.x('joinRoom')(W.code); await until(W, () => c.st() && c.st().phase === 'play', 8000); await run(W, 1500);
  ok(!W.db().g.ids.includes('pc') && c.x('!!mgLive.iv'), '第三个人在旁边看，进度会动'); const g = () => W.db().g; A.lock(W, c, 25000); [a, b].forEach(p => A.play(W, p)); await run(W, 25500);
  let see = 0, dead = 0; for (let i = 0; i < 150 && g().ph !== 'over'; i++) { const i0 = g().idx, p0 = g().ph; await run(W, 700); const q = c.st().g; if (p0 === 'play' && q.ph === 'play' && q.idx === i0 && i0 > 0) c.x('!!mgLive.iv') ? see++ : dead++; } ok(see > 3 && !dead, `锁屏回来以后，后面几个小比赛的进度都会动（会动 ${see}、停了 ${dead}）`); ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));
};

(async () => { for (const k in T) if (!only.length || only.includes(k)) try { await T[k](); } catch (e) { ok(false, `第 ${k} 条跑不完 ` + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(bad ? `❌ ${bad} 个不对` : '✅ 全部对'); process.exit(bad ? 1 : 0); })();
