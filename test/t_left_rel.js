// 🔁 A 房玩到一半，去 B 房玩同一个游戏，再回来 A 房：自己记的进度（方块的板、蛇吃到几节、搬家房主搬了几样…）还在（2026-12-27）。纯 node
// node test/t_left_rel.js  全部；node test/t_left_rel.js tetris,snake  只跑这几个；WIN_SRC=旧的 src 可以跑旧版
const N = require('./lib_ngt'), A = require('./lib_act'), { world } = require('./lib_room'), { run, until, hands, calm, over, start } = N, only = (process.argv[2] || '').split(',').filter(Boolean); let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); };
// n = 要几个真人；get = 进度（数字，回来不可以变少）；min = 至少玩到这么多才算测到
// slack：最后那不到一秒还没记下来的
const G = {
  tetris: { n: 2, get: 'tt ? tt.b.filter(v => v >= 0).length + tt.lines * 10 : -1', min: 8, ms: 20000 },
  snake: { n: 1, get: 'sn ? Object.values(sn.mine).reduce((a, s) => a + s.best, 0) : -1', min: 20, ms: 9000 },
  mole: { n: 2, get: 'mo ? (mo.score[me.id] || 0) : -1', min: 1, ms: 14000 },
  tug: { n: 2, get: 'tg ? (tg.n[me.id] || 0) : -1', min: 3, ms: 7000 },
  movers: { n: 1, get: 'mvr ? mvr.it.filter(o => o.st === 4).length : -1', min: 3, ms: 14000, auto: 1, slack: 2 },
};
const open = async (W, L) => { const c0 = W.code; L[0].x('createRoom')(); if (!await until(W, () => L[0].st() && L[0].x('code') !== c0, 9000)) throw new Error('开不到房'); await run(W, 800); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await run(W, 400); } await until(W, () => L.every(p => p.st() && p.st().players.length === L.length), 12000); };
(async () => {
  for (const g in G) { if (only.length && !only.includes(g)) continue; const o = G[g]; try {
    A.seed(5); N.B.seed(5); const W = world({ prov: 0 }), L = []; for (let i = 0; i < o.n; i++) L.push(await N.phone(W, N.ID(i))); const q = L[L.length - 1]; await open(W, L); const c1 = W.code; if (o.n === 1) for (let i = 0; i < 2; i++) { q.lobby.bot(); await run(W, 500); }
    if (!await start(W, L, g)) throw new Error('开不了'); o.auto ? q.x('mvr.auto = 1') : hands(W, q, 1); await run(W, o.ms); await until(W, () => q.x(o.get) >= o.min, 20000); calm(L); await run(W, 1200); const a = q.x(o.get), live = !over(W.db());
    q.lobby.exit(); await run(W, 400); W.code = null; q.x('createRoom')(); await until(W, () => q.st() && q.x('code') !== c1, 9000); W.code = q.x('code'); await run(W, 500); for (let i = 0; i < 2; i++) { q.lobby.bot(); await run(W, 400); }
    const ok2 = await start(W, [q], g); await run(W, 6000); q.lobby.exit(); await run(W, 300); W.code = c1; q.x('joinRoom')(c1); await until(W, () => q.st() && q.x('code') === c1, 9000); await run(W, 600); const b = q.x(o.get);
    say(`${g}：去别间玩同一个再回来，进度还在`, live && ok2 && a >= o.min && !over(W.db()) && b >= a - (o.slack || 0), `${a} → ${b}${live ? '' : '（走之前就打完了）'}${over(W.db()) ? '（回来时打完了）' : ''}`); const e = N.errs(W).filter(x => !/乱按/.test(x)); if (e.length) say(g + '：没有错误', false, e[0]);
  } catch (e) { say(g, false, e.stack.split('\n').slice(0, 3).join(' | ')); } }
  if (!only.length) { // 走过很多间：旧的不会越存越多；平常一秒最多写一次
    A.seed(6); N.B.seed(6); const W = world({ prov: 0 }), q = await N.phone(W, 'pa'); let n = 0, m = 0; for (let r = 0; r < 5; r++) { const c0 = q.x('code'); q.x('createRoom')(); await until(W, () => q.st() && q.x('code') !== c0, 9000); W.code = q.x('code'); await run(W, 400); q.lobby.bot(); await run(W, 400); await start(W, [q], 'mole'); await run(W, 5000); const set = q.ls.set; if (r === 4) { q.ls.set = function (k, v) { if (/pg\.rel/.test(k)) n++; return set.call(this, k, v); }; await run(W, 3000); q.ls.set = set; } q.lobby.exit(); await run(W, 300); }
    m = (JSON.parse(q.ls.get('pg.relO') || '[]')).length; say('走过 5 间房：旁边最多留两间，一秒最多写一次', m === 2 && n >= 2 && n <= 3, `留 ${m} 间，3 秒写 ${n} 次`);
  }
  console.log(bad ? `=== ${bad} 个没过` : '=== ALL OK'); process.exit(bad ? 1 : 0);
})();
