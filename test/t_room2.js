// 🏠 房间整条路：几部手机跑整份真的 app，真的按按钮、看画面写什么（纯 node，不开浏览器：lib_room.js 假服务器 + lib_roomui.js 小画面）
// node test/t_room2.js [只跑名字有这几个字的]    WIN_SRC=旧的 src 文件夹：拿旧版来比（修好以前这里会红）
const { world } = require('./lib_room'), { ui, hook, see, has, tap, hide } = require('./lib_roomui'), only = process.argv[2] || ''; let bad = 0; const errs = [];
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t + (ok || x === undefined ? '' : '  → ' + (typeof x === 'string' ? x : JSON.stringify(x)))); };
const T = [], test = (n, f) => T.push([n, f]), NAME = ['阿一', '阿二', '阿三', '阿四', '阿五', '阿六', '阿七', '阿八'], cnt = (l, s) => l.filter(x => x.includes(s)).length;
process.on('unhandledRejection', e => errs.push(String(e && e.stack).slice(0, 300)));
const phone = async (W, id, k) => hook(await W.phone(id, ui(k)));
async function room(n, o = {}) { const W = world(o), L = []; for (let i = 0; i < n; i++) L.push(await phone(W, 'p' + 'abcdefgh'[i], { name: NAME[i], skew: (o.skew || [])[i] })); L[0].x('createRoom')(); await W.until(() => L[0].st()); await W.run(1500); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await W.run(600); } await W.run(4000); if (L.some(p => !p.st() || p.st().players.length !== n)) throw new Error('人没有到齐'); return [W, ...L]; }
const off = (W, id, ms) => { W.cut(id, ms); }; // 断网 ms 毫秒（8 秒后名单上才不见）

test('晚到的旧答案', async () => { // 每 4 秒问一次服务器；问的时候刚好有人存了新的，新的先到、旧的后到
  const [W, a, b] = await room(2); W.late = (p, q) => (p === b && q.op === 'select' && q.table === 'ndg_rooms' ? 400 : 0); let was = 0, n = 0;
  for (let i = 0; i < 50; i++) { await a.save(st => { st.zz = i; }); for (let k = 0; k < 12; k++) { await W.run(60); const v = b.x('ver'); if (v < was) n++; was = v; } } say('画面不会退回上一步', n === 0, n + ' 次'); await W.run(6000); say('最后两台一样', b.st().zz === 49, b.st().zz);
});
test('同一个人两台手机', async () => {
  const [W, a, b] = await room(2), b2 = await phone(W, 'pb2', { ls: new Map([['pg.pid', '"pb"'], ['pg.name', '"阿二"'], ['pg.ch', '"🐼"']]) }); b2.x('joinRoom')(W.code); await W.run(9000); let n = 0; W.onSave = () => n++; await W.run(60000);
  say('人物不同：不会一直抢着存', n <= 1, '一分钟存了 ' + n + ' 次'); say('两台一样', b.x('me').ch === b2.x('me').ch && W.db().players.find(p => p.id === 'pb').ch === b.x('me').ch, [b.x('me').ch, b2.x('me').ch]); const ks = Object.keys(b.x('chxKey')), k = ks.find(q => q !== b.x('me').ch); b.lobby.setChar(k); await W.run(9000);
  say('一台换人物，另一台跟着', b2.x('me').ch === k && W.db().players.find(p => p.id === 'pb').ch === k, [k, b2.x('me').ch]); b2.cut = 1; const k2 = ks.find(q => q !== k); b2.lobby.setChar(k2); await W.run(9000); b2.cut = 0; await W.run(12000); say('换的时候断网：有网了自己补上', W.db().players.find(p => p.id === 'pb').ch === k2, W.db().players);
});
test('准备单：有人掉线', async () => {
  const [W, a, b, c] = await room(3); a.lobby.pickGame('spy'); await W.run(800); tap(a, '#start'); await W.run(900); off(W, 'pc', 40000); await W.run(200); tap(b, '#rdyOk'); await W.run(26000);
  say('人不够：不会写「马上开始」', W.db().phase === 'lobby' && !see(b).includes('马上开始') && see(b).includes('还差 1 个人'), see(b).slice(-60)); await W.run(20000); if (has(c, '#rdyOk')) tap(c, '#rdyOk'); await W.run(6000); say('他回来、按了准备好：自己开始', W.db().phase === 'play', see(b).slice(-60)); say('只开一局', W.db().gid === 1, W.db().gid);
  const [X, d, e] = await room(2); d.lobby.pickGame('sumo'); await X.run(800); tap(d, '#start'); await X.run(900); tap(e, '#rdyOk'); await X.run(250); d.cut = 1; await X.run(9000); say('房主那一下断网：没有开始', X.db().phase === 'lobby'); d.cut = 0; await X.run(12000); say('有网了自己再开始', X.db().phase === 'play' && X.db().gid === 1, [X.db().phase, see(d).slice(-60)]);
});
test('准备单：有人按离开', async () => {
  const [W, a, b, c] = await room(3); a.lobby.pickGame('sumo'); await W.run(800); tap(a, '#start'); await W.run(900); tap(b, '#rdyOk'); await W.run(300); c.lobby.leave(); await W.run(3500); say('不用等走掉的人', W.db().phase === 'play', see(a).slice(-60)); say('走掉的人不在这一局', !JSON.stringify(W.db().g).includes('pc'), W.db().g);
});
test('连按两下开始', async () => {
  const [W, a, b] = await room(2, { db: 500 }); a.lobby.pickGame('sumo'); await W.run(1500); tap(a, '#start'); await W.run(1500); a.lobby.match(5); await W.run(20); const e = a.root.querySelector('#rdyGo'); e.onclick(); await W.run(120); e.onclick(); await W.run(4000); say('网络慢：只开一局', W.db().gid === 1 && W.db().match.round === 1, [W.db().gid, W.db().match]);
  a.lobby.match(5); await W.run(20); a.lobby.start(); a.lobby.start(); await W.run(4000); say('再来一局也一样', W.db().gid === 2, W.db().gid); await W.run(4000); a.lobby.start(); await W.run(3000); say('下一局照样开得到', W.db().gid === 3, W.db().gid);
});
test('准备好了：连按、一起按', async () => {
  const [W, a, b] = await room(2, { db: 600 }), on = () => a.x('rmPre')(W.db(), 'pb'); b.lobby.pickTeam(1); await W.run(30); tap(b, '#rmRdy'); await W.run(200); tap(b, '#rmRdy'); await W.run(5000); say('网络慢连按两下：还是准备好了', on(), W.db().pre); tap(b, '#rmRdy'); await W.run(3000); say('看到准备好了再按：取消', !on(), W.db().pre);
  const [X, ...L] = await room(8, { lat: 90 }); for (const p of L.slice(1)) tap(p, '#rmRdy'); await X.run(12000); say('七个人同一秒按：全部都有', Object.keys(X.db().pre).length === 7 && L.every(p => !p.said.length), [X.db().pre, L.map(p => p.said)]); say('房主看到大家都好了', see(L[0]).includes('大家都准备好了'), see(L[0]).slice(-60));
});
test('一起按当房主', async () => {
  const [W, a, b, c] = await room(3); a.dead = 1; for (const x of [...W.chans]) if (x.p === a) W.chans.delete(x); await W.run(200); b.lobby.takeover(); await W.run(20); c.lobby.takeover(); await W.run(3000); say('先按的那个当，不会一个抢一个', W.db().hostId === 'pb', W.db().hostId); say('只有一个房主', [b, c].filter(p => p.x('role') === 'host').length === 1);
});
test('想当房主', async () => {
  const [W, a, b, c] = await room(3); tap(b, '#lReq'); await W.run(1500); tap(c, '#lReq'); await W.run(1000); say('第二个人：不会骗他已经问了', !cnt(c.said, '已经问房主了') && cnt(c.said, '阿二 已经在问'), c.said); say('第一个人：问了', cnt(b.said, '已经问房主了') === 1, b.said); tap(a, '#hrYes'); await W.run(1000); say('给他：他是房主', W.db().hostId === 'pb' && see(b).includes('换游戏'));
  for (const s of [20000, -20000, 0]) { const [X, d, e] = await room(2, { skew: [0, s] }); tap(e, '#lReq'); await X.run(1500); tap(d, '#hrNo'); await X.run(1500); say(`房主说不给，手机时间差 ${s / 1000} 秒：看得到`, cnt(e.said, '不给') === 1, e.said); await X.run(20000); say('只讲一次', cnt(e.said, '不给') === 1, e.said); }
  const [Y, f, g] = await room(2); g.cut = 1; tap(g, '#lReq'); await Y.run(9000); say('断网：不会说已经问了', !cnt(g.said, '已经问') && cnt(g.said, '网络') === 1, g.said);
});
test('让别人当房主', async () => {
  const [W, a, b, c] = await room(3); a.cut = 1; tap(a, '[data-pp="pb"]'); await W.run(12000); say('没存到：不会说换好了', !cnt(a.said, '现在是房主') && cnt(a.said, '网络') === 1, a.said); a.cut = 0; await W.run(6000); a.said.length = 0; tap(a, '[data-pp="pb"]'); await W.run(1500); say('存到了才讲', cnt(a.said, '阿二 现在是房主') === 1 && W.db().hostId === 'pb', a.said);
  c.cut = 1; c.cutOff = 1; off(W, 'pc', 60000); await W.run(12000); b.said.length = 0; tap(b, '[data-pp="pc"]'); await W.run(1500); say('不在线的人不可以当', W.db().hostId === 'pb' && cnt(b.said, '不在线') === 1, [W.db().hostId, b.said]);
});
test('请人出去：网络抖一下', async () => {
  const [W, a, b, c] = await room(3); a.cut = 1; tap(a, '[data-kick="pc"]'); await W.run(300); a.cut = 0; await W.run(12000); say('真的请出去了，不会又跑回来', !W.db().players.some(p => p.id === 'pc') && !c.st(), W.db().players.map(p => p.id)); a.cut = 1; tap(a, '[data-kick="pb"]'); await W.run(12000); say('一直没网：讲一声，人还在', cnt(a.said, '还没请 阿二 出去') === 1 && a.st().players.some(p => p.id === 'pb'), a.said);
});
test('关掉房间：没网', async () => {
  const [W, a, b] = await room(2); a.cut = 1; a.lobby.close(); await W.run(9000); say('没关到：留在房间，讲一声', !!a.st() && cnt(a.said, '还没关掉') === 1, [a.said, see(a).slice(0, 60)]); a.cut = 0; await W.run(5000); a.lobby.close(); await W.run(3000); say('再按：真的关了', !W.rooms[W.code] && !a.st() && !b.st()); say('房主的首页没有「回到刚才的房间」', !see(a).includes('回到刚才的房间'), see(a).slice(0, 80));
  say('朋友：写关了，不会又叫他进同一间', see(b).includes('房主关了房间') && !see(b).includes('朋友叫你进房间') && !see(b).includes(W.code), see(b).slice(0, 80));
  const [X, c, d] = await room(2); d.cut = 1; await X.run(300); c.lobby.close(); await X.run(3000); d.cut = 0; await X.run(8000); say('断网的朋友回来：一样', see(d).includes('房间已经关了') && !see(d).includes(X.code), see(d).slice(0, 80));
});
test('离开：没网、网络慢', async () => {
  const [W, a, b, c] = await room(3); b.cut = 1; b.lobby.leave(); await W.run(30); say('马上回首页，不用等', !b.st() && see(b).includes('大厅'), see(b).slice(0, 60)); await W.run(5000); b.cut = 0; await W.run(25000); say('有网了补拿掉名字', !W.rows.some(r => r.pid === 'pb'), W.rows); b.x('joinRoom')(W.code); await W.run(6000); say('再进来照样可以', !!b.st() && W.rows.some(r => r.pid === 'pb')); b.cut = 1; b.lobby.leave(); await W.run(1000); b.cut = 0; b.x('joinRoom')(W.code); await W.run(40000); say('离开了马上又进来：不会被自己踢掉', !!b.st() && W.rows.some(r => r.pid === 'pb') && b.x('code') === W.code, see(b).slice(0, 80));
});
test('房主回首页再进来', async () => {
  const [W, a] = await room(1); a.lobby.exit(); await W.run(1500); say('首页有「回到刚才的房间」', see(a).includes('回到刚才的房间 ' + W.code), see(a).slice(0, 100)); tap(a, '#resume'); await W.run(3000); say('按了回得去，还是房主', a.x('code') === W.code && a.x('role') === 'host', see(a).slice(0, 80));
});
test('从大厅开私人房间', async () => {
  const W = world({}), a = await phone(W, 'pa', { name: '阿一' }), b = await phone(W, 'pb', { name: '阿二' }); a.x('joinRoom')('HALL'); await W.run(3000); b.x('joinRoom')('HALL'); await W.run(5000); tap(b, '#invite'); tap(b, '#privRoom'); await W.run(9000); const cs = [...W.chans].filter(c => c.p === b).map(c => c.name);
  say('大厅不会还有他', !a.x('online').has('pb') && !W.rows.some(r => r.code === 'HALL' && r.pid === 'pb'), [...a.x('online')]); say('只连一间', cs.filter(n => n.startsWith('room-')).length === 1 && b.x('code') !== 'HALL', cs); let n = 0; W.late = (p, q) => (p === b && q.op === 'select' && q.table === 'ndg_rooms' && n++, 0); await W.run(20000); say('不会问服务器问两份', n <= 6, n + ' 次');
});
test('被叫：别间房、房间已经关了', async () => {
  const W = world({}), a = await phone(W, 'pa', { name: '阿一' }), b = await phone(W, 'pb', { name: '阿二' }), c = await phone(W, 'pc', { name: '阿三' }); await W.run(3000); b.x('createRoom')(); await W.run(4000); const old = b.x('code'); c.x('joinRoom')(old); a.x('createRoom')(); await W.run(6000); tap(a, '#invite'); await W.run(300); say('看得到谁在线', see(a).includes('阿三 在别的房间'), see(a).slice(-160)); say('叫得到', a.x('ONLINE').call('pc') === ''); await W.run(800); say('阿三看到卡', see(c).includes('阿一 叫你玩'), see(c).slice(-60)); tap(c, '#clGo'); await W.run(4000);
  say('进了新的房间', c.x('code') === a.x('code') && see(a).includes('阿三'), c.x('code')); say('旧的那间没有他占位', !W.rows.some(r => r.code === old && r.pid === 'pc'), W.rows); const k = a.x('code'); await W.run(20000); a.x('ONLINE').call('pb'); await W.run(800); a.lobby.close(); await W.run(1500); tap(b, '#clGo'); await W.run(2500); say('去到时已经关了：讲得通', see(b).includes('找不到房间 ' + k + '。可能已经关了，房间码对吗'), see(b).slice(0, 80));
});
test('在看排行，大家开始了', async () => {
  for (const pg of ['statsPage', 'boardPage']) { const [W, a, b] = await room(2); W.rpc = f => (/board/.test(f) ? { data: f === 'jk_board' ? {} : [], error: null } : null); b.x(pg)(); await W.run(1500); say(pg + '：打开着，房间有更新不会盖掉', b.x('ui').page && has(b, '#bk'), see(b).slice(0, 60)); a.lobby.pickGame('sumo'); await W.run(800); say('还没开始：照样看', !!b.x('ui').page);
    tap(a, '#start'); await W.run(1200); say('房主按开始：带他回去按准备好', has(b, '#rdyOk') && cnt(b.said, '房主要开始了') === 1, [see(b).slice(0, 60), b.said]); tap(b, '#rdyOk'); await W.run(2500); b.x(pg)(); await W.run(1500); say('玩到一半自己打开：不会马上被带走', !!b.x('ui').page); a.lobby.start(); await W.run(1500); say('下一局开了：带他回去', !b.x('ui').page && cnt(b.said, '开始玩了') === 1 && see(b).includes('碰碰车') !== null && b.app.innerHTML.includes('menuBtn'), see(b).slice(0, 60)); }
  const [X, c, d] = await room(2); d.cut = 1; d.x('statsPage')(); await X.run(100); say('载入中也有返回', has(d, '#bk')); tap(d, '#bk'); await X.run(4000); say('返回以后，晚到的资料不会盖掉房间', see(d).includes('准备好了'), see(d).slice(0, 80));
});
test('刚按了东西就离开', async () => { // 自己刚存的那份，晚一点才从服务器传回来：以前会把人拉回一个没有连线的空房间
  let n = 0; const L = []; for (let i = 0; i < 13; i++) { const [W, a, b] = await room(2, { lat: 60 }); tap(b, '#rmRdy'); await W.run(i * 25); b.lobby.leave(); await W.run(2500); if (b.st() || !see(b).includes('大厅')) { n++; L.push(i * 25); } } say('留在首页，不会又跳回房间', !n, '离开前 ' + L.join('、') + ' 毫秒按的');
});
test('进房间时名单没有回音', async () => {
  const W = world({}), a = await phone(W, 'pa', { name: '阿一' }); await W.run(500); W.late = (p, q) => (q.op === 'select' && q.table === 'ndg_players' ? 60000 : 0); a.x('createRoom')(); await W.run(9000); say('照样连得到房间的线', [...W.chans].some(c => c.p === a && c.name.startsWith('room-')), [...W.chans].map(c => c.name));
});
test('手机里存着上次的排版：打开 app', async () => { // 2026-12-28 做到一半时太早读，整个 app 开不了；GitHub 先抓到，没有上线
  const W = world({}), a = await phone(W, 'pa', { name: '阿一' }); await W.run(500); a.ls.set('pg.aeCfg', JSON.stringify([{ k: 'featured', v: { list: ['crew', 'hook'], order: ['crew', 'hook', 'kart'], hero: 'hook', score: { hook: 9 } } }, { k: 'hidden', v: { list: ['uno'] } }]));
  const c = await phone(W, 'pa', { store: a.ls }); say('开得到，第一眼就是上次的排版', c.x('shKeys()[0]') === 'hook' && !c.x('shKeys()').includes('uno') && c.x('admin.order.length') === 3); a.ls.set('pg.aeCfg', '[{"k":"featured","v":{"order":5,"hero":{},"list":"x"}},null]'); const d = await phone(W, 'pa', { store: a.ls }); say('存坏了也开得到', d.x('shKeys().length') > 50);
});
(async () => { for (const [n, f] of T) if (n.includes(only)) { console.log('── ' + n); try { await f(); } catch (e) { say(n + ' 跑不完', false, e.stack.slice(0, 400)); } } if (errs.length) say('没有报错', false, errs.slice(0, 5)); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0); })();
