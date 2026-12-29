// 🔧 12-30 修的小毛病（纯 node，几部手机跑整份真的 app）。每一条都是先在旧的代码上红过才修
// node test/t_fix30.js [1,2…]；旧的：WIN_SRC=旧的src node test/t_fix30.js
const H = require('./lib_hookroad'), only = (process.argv[2] || '').split(',').filter(Boolean);
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {};

// 勾勾乐：n 部手机打到一半，不会自己长道具、大家站着不动；drop = 房主放一个道具，at = 把人搬去那里
const pic = p => p.x('chxDraw = () => ({ c: { width: 1, height: 1 }, x: 0, y: 0 }), chxImg = () => "", chxImgSoon = () => {}, 0'); // 头像不用画
const hook = async (n, o) => {
  const [W, ...L] = await H.room(n, { peer: 0, ...o }); /* 不直连：断线时漏掉的讯息不会补到 */ L.forEach(pic); W.err.length = 0; await H.begin(W, L, { pure: false }); await H.fight(W, L); for (const p of L) p.x('GOU.R_TIME = 9000, GOU.IT_EVERY = GOU.EG_EVERY = 1e9, gou.itT = gou.egT = 1e9, 0');
  const it = () => (W.db().g.items || []).map(x => x.i), at = (p, x, y) => p.x(`Object.assign(gou.me, { x: ${x}, y: ${y}, hp: 50 }), 0`), hp = p => Math.round(p.gou().me.hp);
  const drop = async (x, y) => { await H_host(L).save(st => { st.g.itN = (st.g.itN || 0) + 1; st.g.items = [...(st.g.items || []), { i: st.g.itN, ty: 'heal', x, y }]; }); await W.run(600); }; L.forEach((p, i) => at(p, 200 + i * 150, 1000)); return { W, L, it, at, hp, drop };
}, H_host = L => L.find(p => !p.dead && !p.cut && p.x('role') === 'host');

// 1. 有人捡道具，房主刚好断网几秒（还是他当房主）→ 回来以后道具不可以还在：别人不可以再捡一次，重开网页也看不到
T[1] = async () => {
  const { W, L: [a, b, c], it, at, hp, drop } = await hook(3, { seed: 3 }); await drop(700, 120); ok(it().length === 1, '地上有一个道具');
  W.cut(a.id, 5000); await W.run(300); at(b, 700, 120); await W.run(400); ok(hp(b) > 80, `房主断线，他捡到了（血 ${hp(b)}）`); at(b, 200, 900); await W.run(9000); ok(a.x('role') === 'host', '断 5 秒，房主还是他'); ok(!it().length, `房主回来以后，道具从房间里拿掉（剩 ${it().length} 个）`);
  const p = await H.phone(W, c.id, { name: '阿三' }); pic(p); p.x('joinRoom')(W.code); await W.run(5000); p.x('GOU.R_TIME = 9000, 0'); at(p, 700, 120); await W.run(500); ok(hp(p) < 60, `重开网页的人不可以再捡一次（血 ${hp(p)}）`); at(a, 700, 120); await W.run(400); ok(hp(a) < 60, `房主也不可以再捡（血 ${hp(a)}）`); ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));
};
// 2. 房主自己捡的那一下断网 → 回来以后也要拿掉
T[2] = async () => {
  const { W, L: [a, b], it, at, hp, drop } = await hook(2, { seed: 4 }); await drop(700, 120); W.cut(a.id, 6000); at(a, 700, 120); await W.run(400); ok(hp(a) > 80, '房主断线时自己捡到'); at(a, 200, 900); await W.run(16000);
  ok(!it().length, `回来以后道具拿掉（剩 ${it().length} 个）`); at(b, 700, 120); await W.run(500); ok(hp(b) < 60, `别人不可以再捡一次（血 ${hp(b)}）`); ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));
};
// 3. 房主断线不回来，换人当房主 → 新房主会拿掉
T[3] = async () => {
  const { W, L: [a, b, c], it, at, hp, drop } = await hook(3, { seed: 5 }); await drop(700, 120); W.cut(a.id, 9e8); await W.run(300); at(c, 700, 120); await W.run(400); ok(hp(c) > 80, '房主断线，他捡到了 '); at(c, 200, 900);
  await W.until(() => W.db().hostId !== a.id, 60000); await W.run(4000); ok(W.db().hostId !== a.id, '换人当房主'); ok(!it().length, `道具拿掉了（剩 ${it().length} 个）`); ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));
};
// 4. 没有断线：捡了马上拿掉，不会多送讯息
T[4] = async () => {
  const { W, L: [a, b], it, at, hp, drop } = await hook(2, { seed: 6 }); let n = 0; await drop(700, 120); for (const p of [a, b]) p.x('GAMES').hook.onMsg = (f => m => { if (m.t === 'gok') n++; return f(m); })(p.x('GAMES').hook.onMsg); at(b, 700, 120); await W.run(1000); ok(hp(b) > 80 && !it().length, '捡到，马上拿掉'); await W.run(5000); ok(!n, '没有多送讯息'); await drop(500, 120); ok(it().length === 1, '下一个道具照样出来'); at(a, 500, 120); await W.run(1000); ok(!it().length && hp(a) > 80, '下一个也捡得到'); ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));
};

(async () => { for (const k in T) if (!only.length || only.includes(k)) try { await T[k](); } catch (e) { ok(false, `第 ${k} 条跑不完 ` + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(bad ? `❌ ${bad} 个不对` : '✅ 全部对'); process.exit(bad ? 1 : 0); })();
