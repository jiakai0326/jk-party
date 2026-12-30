// 🔎 勾勾乐、射击、飞机换个人来找毛病（纯 node，几部手机跑整份真的 app）。个别问题都是先在旧的代码上红过才修；每个游戏走一次断线 / 锁屏 / 连玩 3 局用 H5K=hook,shoot,plane node test/t_hunt5.js 8,9,10,11
// node test/t_hunt6.js [1,2…]；旧的：WIN_SRC=旧的 src 文件夹 node test/t_hunt6.js
const A = require('./lib_act'), { room, begin, run, until } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));
const FLY = { mode: 'free', lv: 'easy', len: 'l', fill: 1, fk: 0, air: 0, dm: 0, jb: 0 };
async function fly(o = {}) { // 三个人飞着，机长是 pb
  const [W, a, b, c] = await room(3, { seed: 3, src, ...o }), L = [a, b, c]; if (!await begin(W, L, 'plane', FLY)) return null; await a.save(st => { st.g.cap = ['pb']; a.x('plnGoFly')(st.g); }); if (!await until(W, () => L.every(p => p.x('!!pln && !!pln.w && S.g.ph === "fly" && pln.w.pi === "pb" && pln.w.t > 3')), 60000)) return null; return [W, a, b, c];
}

// 1. 飞机：机长锁屏放口袋（线还连着）→ 几秒后电脑帮他开、别人坐得到机长的位子；他回来只是普通乘客，不会两个人一起开。只看一下讯息 2 秒就回来 → 还是他开
T[1] = async () => {
  for (const [ms, sit] of [[2000, 0], [40000, 1]]) {
    const F = await fly(); if (!F) return ok(false, '飞机飞得起来'); const [W, a, b, c] = F; A.lock(W, b, ms);
    if (!sit) { await run(W, 6000); ok(a.x('pln.w.pi') === 'pb' && !a.x('plnMine(pln, "pb")'), '锁屏 2 秒就回来：还是他开'); clean(W); continue; }
    await run(W, 9000); ok(a.x('plnMine(pln, "pb")'), '机长锁屏 9 秒：电脑帮他开'); c.x('pln.me.x = PLN.PS.x, pln.me.z = PLN.PS.z + 0.9, 0'); await run(W, 400); const k = c.x('(plnAim(pln, "pc") || {}).k'); ok(k === 'fly', `别人走到前面：看得到「开飞机」（${k}）`); c.x('plnPress(1), plnPress(0), 0'); await run(W, 2500); ok(a.x('pln.w.pi') === 'pc' && c.x('pln.w.pi') === 'pc', `坐得下去（机长现在是 ${a.x('pln.w.pi')}）`);
    await run(W, 32000); ok([a, b, c].every(p => p.x('pln.w.pi') === 'pc') && !a.x('plnMine(pln, "pb")'), '他回来：大家看到的机长一样，他自己走路'); clean(W);
  }
};

// 2. 射击：最后 0.1 秒打倒人，讯息还在路上 → 也要算进成绩（以前房主时间一到就算，漏掉这一杀，赢的人会变）
T[2] = async () => {
  for (const lat of [40, 150]) {
    const [W, a, b, c] = await room(3, { seed: 3, src, lat }), L = [a, b, c]; if (!await begin(W, L, 'shoot', { dur: 60, teams: false })) return ok(false, '射击开得起来'); await until(W, () => a.x('!!sh && performance.now() > sh.local'), 9000); const left = p => p.x('sh.local + S.g.dur * 1000 - performance.now()'); c.x('{ const v = sh.mine.pc; v.inv = 0; v.hp = 1; } 0'); await until(W, () => left(c) < 90, 70000); c.x('{ const v = sh.mine.pc; if (v.alive) { v.inv = 0; v.hp = 1; } } 0');
    const dead = c.x('(() => { const v = sh.mine.pc; if (!v.alive) return 0; v.hp = 0; v.alive = false; v.respawn = 2; shDie("pc", "pb", undefined, 0); bcast({ t: "kill", k: "pb", v: "pc", n: sh.tl.pc.pb, w: 0 }); return 1; })()'); await until(W, () => W.db().g.ph === 'done', 15000); await run(W, 2500); const R = W.db().g.results; ok(dead && R.pb.k === 1 && R.pc.d === 1, `网络 ${lat} ms：最后一杀算进去（成绩 ${JSON.stringify(R)}）`); ok(W.stats().every(x => x.plays === 1) && (W.stats().find(x => x.pid === 'pb') || {}).wins === 1, '赢的是他，成绩每人记一次'); clean(W);
  }
};

(async () => { for (const n in T) if (!only.length || only.includes(n)) { const t = Date.now(); console.log('— ' + n); try { await T[n](); } catch (e) { ok(false, n + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} 秒`); } console.log(bad ? `❌ ${bad} 个不对` : '全部过'); process.exit(bad ? 1 : 0); })();
