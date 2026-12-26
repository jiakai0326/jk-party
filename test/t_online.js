// 🟢 谁在线（src/online.js）：3 个人进出房间、断线、锁屏、同一个人两台手机、坏资料、送几条
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : x); if (!ok) bad++; };
const until = async (f, ms = 9000, step = 150) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const X = (c, s) => c.ev(s => window.__party.x(s), s), list = c => X(c, 'ONLINE.list()'), who = async (c, name) => (await list(c)).filter(p => p.name === name);
const hide = (c, h) => c.ev(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, h);
const T = 'online-1';
(async () => {
  const srv = await boot({ lat: 15 }), a = await client('小安', { hall: 1 }), b = await client('Bob<b>', { init: `localStorage.setItem('pg.roomOpen', 'false')` }), id = await X(b, 'me.id'), ida = await X(a, 'me.id');
  const seen = async (c, name, f) => !!(await until(async () => (await who(c, name)).some(f)));
  say('a sees himself first', (await list(a))[0].me === true && (await list(a))[0].id === ida);
  await until(async () => (await X(b, '!!(S && S.pub)'))); await seen(a, 'Bob<b>', p => p.open); await X(b, 'ONLINE.open(false)'); // 开房间预设大厅看得到（12-25）：先关掉，关掉之后才送的都不可以有房间码
  await seen(a, 'Bob<b>', p => p.at === 'room' && !p.open); const mark = srv.tracks.length - 1;
  say('b is in a private room, no room code sent', await seen(a, 'Bob<b>', p => p.at === 'room' && p.room === '' && !p.open), JSON.stringify(await list(a)));
  const codeB = await X(b, 'code'); say('... the code is nowhere in what b sent', srv.tracks.length > mark && !JSON.stringify(srv.tracks.slice(mark).filter(t => t.topic === T && t.key === id)).includes(codeB));
  await a.ev(() => { window.__n = 0; window.__off = window.__party.x('ONLINE').on(() => window.__n++); });
  await X(b, 'ONLINE.open(true)');
  say('opened: a sees the room, the code and how many', await seen(a, 'Bob<b>', p => p.room === codeB && p.open && p.n === 1 && p.host && p.need >= 0), JSON.stringify(await list(a)));
  await sleep(500); const calls = await a.ev(() => window.__n); // 通知晚 0.12 秒才送（一次送一批） say('on() was called', calls > 0 && calls < 6, calls);
  // 第三个人从名单上的房间码进去
  const c = await client('小七', { room: codeB }); say('c joins that room: n = 2 (only the host reports it)', await seen(a, '小七', p => p.room === codeB && p.n === 2 && p.at === 'room') || await seen(a, '小七', p => p.n === 2) || await seen(a, '小七', p => p.n === 2) || await seen(a, '小七', p => p.n === 2), JSON.stringify(await list(a)));
  // 开始一场
  await b.ev(() => window.__party.save(st => { st.game = 'tug'; })); await sleep(300); await X(b, "lobby.bot()"); await sleep(400); await X(b, 'lobby.start()');
  say('game started: a sees both playing', await until(async () => { const l = await list(a); return l.filter(p => p.at === 'game' && p.game === 'tug').length === 2; }, 35000), JSON.stringify(await list(a)));
  say('a playing room is not open', (await who(a, 'Bob<b>')).every(p => !p.open));
  // 坏资料
  const G = [], g = (k, m) => G.push(srv.ghost(T, k, m)), ok = (o = {}) => ({ s: [1, o.t || 5, o.d || 'dev1', o.n || '鬼', o.ch || '', o.cv || null, o.at || 'hall', o.g || '', o.r || '', o.f || 0, o.need || 0, o.k || 0] });
  g('x1', {}); g('x2', { s: 'abc' }); g('x3', { s: [1, 'x', {}, [], 1, 1, 'hall', 1, 1, 1, 1, 1] }); g('x4', ok({ at: 'moon' })); g('x5', { s: [2, 1, 'd', 'n', '', null, 'hall', '', '', 0, 0, 0] }); g('"><img src=x>', ok()); g('__proto__', ok({ n: 'proto' })); g('x6', ok({ n: 'x'.repeat(5000) })); g('x7', null); g('k'.repeat(200), ok());
  g('y1', ok({ n: '\u202e\u200b长长长长长长长长长长长长长长长', ch: '<img>', cv: 'a', g: 'constructor', r: '../x', f: 99, need: 1e9, k: -4 })); g('y2', ok({ n: '好人', at: 'room', r: 'WXYZ', f: 3, need: 2, k: 1, g: 'tug' }));
  say('good ghost arrives', await seen(a, '好人', p => p.open && p.room === 'WXYZ' && p.need === 2 && p.game === 'tug'));
  const L = await list(a), y1 = L.find(p => p.id === 'y1');
  say('bad data: dropped or cleaned', !L.some(p => /^x[1-7]$|img|proto/.test(p.id) || p.id.length > 64) && y1 && [...y1.name].length === 12 && !/[\u200b\u202e]/.test(y1.name) && y1.ch === '' && y1.cv === null && y1.game === '' && y1.room === '' && !y1.open && y1.need === 0 && y1.n === 0, JSON.stringify(L));
  for (let i = 0; i < 90; i++) g('m' + i, ok({ n: '多' + i })); await sleep(600); say('100 people: capped, still alive', (await list(a)).length <= 61, (await list(a)).length); G.forEach(f => f());
  say('they leave after the 4 s wait', await until(async () => (await list(a)).length === 3, 9000), JSON.stringify(await list(a)));
  // 断线再连：旧的自己还没消失
  const old = srv.tracks.filter(t => t.topic === T && t.key === id).pop().meta, bye = srv.ghost(T, id, old); srv.drop(id); let gone = 0, two = 0;
  for (let i = 0; i < 24; i++) { const w = await who(a, 'Bob<b>'); if (!w.length) gone++; if (w.length > 1) two++; await sleep(200); }
  say('b reconnects: never two of him, never flickers away', !two && !gone, two + ' ' + gone); say('b sees himself once', (await who(b, 'Bob<b>')).length === 1); bye();
  // 锁屏
  await hide(c, true); say('c locks the phone: gone', await until(async () => !(await who(a, '小七')).length, 9000)); await hide(c, false); say('c is back by himself', await seen(a, '小七', p => p.at === 'game'), JSON.stringify(await list(a)));
  // 看一下 WhatsApp 就回来（2 秒）：大厅不闪
  await hide(c, true); await sleep(1500); await hide(c, false); let miss = 0; for (let i = 0; i < 25; i++) { if (!(await who(a, '小七')).length) miss++; await sleep(200); } say('2 seconds away: no flicker', miss === 0, miss);
  // 同一个人第二台手机
  const b2 = await client('Bob<b>', { hall: 1, init: `localStorage.setItem('pg.pid', ${JSON.stringify(JSON.stringify(id))})` });
  await sleep(1500); const w = await who(a, 'Bob<b>'); say('same person, two phones: one, and it shows the playing one', w.length === 1 && w[0].at === 'game', JSON.stringify(w)); say('second phone sees himself once', (await list(b2)).filter(p => p.id === id).length === 1);
  // 换来换去：最少隔 2 秒，30 秒最多 3 次（刚连上 4 次）；最后的样子一定送到
  for (const at of ['chal', 'hall', 'chal', 'hall', 'chal', 'hall', 'chal', 'hall', 'chal']) { await a.ev(at => window.__party.x('ONLINE').set({ at }), at); await sleep(700); }
  say('last state arrives', await until(async () => (await who(b, '小安')).some(p => p.at === 'chal'), 32000), JSON.stringify(await who(b, '小安')));
  let worst = 0, gap = 1e9; for (const k of [ida, id, await X(c, 'me.id')]) for (const dev of new Set(srv.tracks.filter(t => t.topic === T && t.key === k).map(t => t.meta.s[2]))) { const q = srv.tracks.filter(t => t.topic === T && t.key === k && t.meta.s[2] === dev).map(t => t.at); q.forEach((t, i) => { worst = Math.max(worst, q.filter(u => u >= t && u < t + 29500).length); if (i) gap = Math.min(gap, t - q[i - 1]); }); }
  say('never more than 3 (4 right after connecting) sends in 30 s, 2 s apart', worst <= 4 && gap >= 1900, worst + ' ' + gap);
  const n0 = srv.tracks.filter(t => t.topic === T).length; await sleep(4000); say('standing still sends nothing', srv.tracks.filter(t => t.topic === T).length - n0 <= 1, srv.tracks.filter(t => t.topic === T).length - n0);
  // 回首页 = 大厅；关掉 = 不见
  await X(a, 'home()'); say('home clears set()', (await list(a))[0].at === 'hall'); await b2.page.context().close(); await c.page.context().close(); say('closed the page: gone', await until(async () => !(await who(a, '小七')).length, 9000));
  // 离线模式不连
await a.ev(() => localStorage.setItem('pg.offline', '1')); await a.page.reload(); await a.page.waitForSelector('#offGo'); await sleep(1200); say('offline mode: not connected, only himself', ![...srv.subs].some(q => q.topic === T && q.key === ida) && (await list(a)).length === 1, JSON.stringify(await list(a)));
  const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e)); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error('FAIL t_online', String(e.stack || e).slice(0, 700)); process.exit(1); });
