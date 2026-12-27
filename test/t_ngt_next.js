// ⏭ 同一间房马上再来一局：上一局手指还按着、还在跑的东西，不可以跑进新的一局。真按钮、真画格，纯 node
// node test/t_ngt_next.js        全部；node test/t_ngt_next.js tetris  只跑这几个
const { room, begin, run, until, host, over } = require('./lib_act'), only = (process.argv[2] || '').split(',').filter(Boolean); let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); };
const T = {
  async tetris() { // 赢的那个人还按着 ◀，对手就出局了：按钮不见了，手机不会再说「放开」
    const [W, a, b] = await room(2, { seed: 3 }); await begin(W, [a, b], 'tetris'); await run(W, 5000); const btn = a.root.querySelector('[data-tt="l"]'); btn.onpointerdown({ preventDefault() {} }); await run(W, 600); say('方块：按着 ◀ 会一直往左（证明测试有用）', a.x('tt.x') < 3, a.x('tt.x'));
    b.x('ttDie(), 0'); if (!await until(W, () => over(W.db()), 8000)) throw new Error('没有结束'); await run(W, 1500); const g0 = W.db().gid; host([a, b]).lobby.start(); await until(W, () => W.db().gid > g0 && a.st().gid > g0, 6000); await run(W, 5000); const xs = []; for (let i = 0; i < 12; i++) { xs.push(a.x('tt.x')); await run(W, 150); } say('方块：再来一局，没有人按，方块不会自己往左跑', xs.every(x => x === 3), xs.join());
    if (W.err.filter(x => /ttMove|ttRot/.test(x)).length) say('方块：没有错误', false, W.err[0].slice(0, 200));
  },
};
(async () => { for (const k in T) { if (only.length && !only.includes(k)) continue; try { await T[k](); } catch (e) { say(k, false, e.stack.split('\n').slice(0, 3).join(' | ')); } } console.log(bad ? `=== ${bad} 个没过` : '=== ALL OK'); process.exit(bad ? 1 : 0); })();
