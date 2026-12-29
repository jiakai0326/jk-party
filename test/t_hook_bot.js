// 🤖 勾勾乐的电脑（纯 node，不开浏览器）：不会站着不动、不射石头、新手还是打得赢；还有「差一点 / 躲开了」和「谁打倒谁」。
// node test/t_hook_bot.js
const { run } = require('./hook_bot.js'), { room } = require('./hook_room.js'); let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log(v ? 'ok  ' : 'BAD ', n, x == null ? '' : JSON.stringify(x)); };
const sum = (st, n, b) => { const S = {}; for (let i = 0; i < n; i++) { const o = run(st, i + 1, b, ['plaza', 'forest', 'canyon', 'klcc'][i % 4]); for (const k in o) S[k] = (S[k] || 0) + o[k]; } return S; };
{ const a = sum('newb', 12, 1); ok('一对一，瞄很歪的新手十场赢七场以上', a.first / 12 >= 0.7, a.first + '/12'); ok('电脑很少站着不动', a.stuck / a.live < 0.2, (a.stuck / a.live).toFixed(2)); ok('电脑会出钩，也不是每次都中', a.botshot > 20 && a.bothit / a.botshot > 0.12 && a.bothit / a.botshot < 0.5, [a.bothit, a.botshot]); ok('每场都打得完', a.over === 12); }
{ const a = sum('newb', 6, 3); ok('三个电脑不会全部挤着不动', a.stuck / a.live < 0.2, (a.stuck / a.live).toFixed(2)); }
{ // 自己摆位置：石头挡着电脑不射；差一点有字；躲开了有字；打倒有播报
  const W = room({ ids: ['pa', 'pb'], opt: { mode: 'ffa', map: 'plaza' }, seed: 5, lat: 20 }), A = W.ph.pa, B = W.ph.pb; A.think = B.think = 1e18; while (W.db.st.g.ph !== 'play' && W.T() < 3e4) W.step(); const G = () => W.db.st.g; while (!A.x('gouLive')() || !B.x('gouLive')()) W.step();
  const put = (c, x, y) => { Object.assign(c.g.me, { x, y, inv: 0, hp: 100, stun: 0, pull: null, hcd: 0, wind: null }); c.g.joy = null; }, txt = c => c.g.fx.filter(e => e.k === 'txt').map(e => e.txt).join('|'), go = n => { for (let i = 0; i < n; i++) W.step(); };
  const rock = A.x('GM').rocks[0]; ok('石头挡在中间 = 看不到', !A.x('gouClear')(rock[0] - rock[2] - 60, rock[1], rock[0] + rock[2] + 60, rock[1])); ok('没有石头 = 看得到', A.x('gouClear')(200, 60, 500, 60));
  const seen = (dy, n = 60) => { put(A, 300, 90); put(B, 560, 90 + dy); go(30); put(A, 300, 90); put(B, 560, 90 + dy); A.g.fx.length = B.g.fx.length = 0; A.x('gouAimStart')('test', null, 'h'); A.g.aim.a = 0; A.g.aim.drag = 1; A.x('gouFire')(); let a = '', b = ''; for (let i = 0; i < n; i++) { W.step(); a += txt(A); b += txt(B); } return [a, b]; };
  const near = seen(66); ok('差一点点：勾的人看到「差一点」', near[0].includes('差一点'), near[0].slice(0, 60)); ok('差一点点：另一个人看到「躲开了」', near[1].includes('躲开了'), near[1].slice(0, 60)); ok('没有扣血', B.g.me.hp === 100);
  B.g.dgC = 0; const hit = seen(0); ok('勾中了不会讲「差一点 / 躲开了」', !/差一点|躲开了/.test(hit[0] + hit[1]) && B.g.me.hp < 100, B.g.me.hp); go(120); B.g.dgC = 0; const far = seen(240); ok('差很远：什么都不讲', !/差一点|躲开了/.test(far[0] + far[1]));
  B.g.me.lastBy = 'pa'; B.g.me.lastK = 'h'; B.g.me.hp = 0; go(20); const fa = A.g.fd, fb = B.g.fd; ok('两只手机都有「谁打倒谁」', !!fa && !!fb && /🪝/.test(fa.L[0].s) && /🪝/.test(fb.L[0].s) && fa.L.length === 1, [fa && fa.L[0], fb && fb.L[0]]); }
console.log('BAD', bad); process.exit(bad ? 1 : 0);
