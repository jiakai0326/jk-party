// 很多人同一秒一直按：房主计时器那一下存不进去，过后要自己再试，不可以永远停在那一页（2026-12-29 破烂航空 9 个人卡在选货）
// node test/t_crowd.js（纯 node）
const { room, begin, run, until } = require('./lib_act'); let bad = 0; const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); };
(async () => {
  const [W, ...L] = await room(3, { seed: 5 }); say('开得起来', await begin(W, L, 'plane', { mode: 'free', len: 's', air: 0, dm: 0 })); const R = Object.values(W.rooms)[0], left = () => R.state.g.at - W.now;
  await until(W, () => R.state.g.ph !== 'pick' || W.now >= R.state.g.at - 400, 60000); say('时间快到，还在选货', R.state.g.ph === 'pick', R.state.g.ph);
  for (let t = 0; t < 14000; t += 10) { R.ver++; await W.run(10); } /* 14 秒里每 10 毫秒有人存一次：12 次都抢不到 */ say('抢不到：还没换', R.state.g.ph === 'pick', R.state.g.ph);
  say('不挤了：自己换去下一页', await until(W, () => R.state.g.ph !== 'pick', 8000), R.state.g.ph); await run(W, 1500); say('三台都一样', L.every(p => p.st().g.ph === R.state.g.ph), L.map(p => p.st().g.ph).join());
  console.log(bad ? `\n❌ ${bad} 个不对` : '\n✅ 全部对'); process.exit(bad ? 1 : 0);
})();
