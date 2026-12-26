// 🧱 别人的字照字显示；房间资料怪怪的，画面也不会停。假服务器
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : typeof x === 'string' ? x : JSON.stringify(x)); if (!ok) bad++; };
const until = async (f, ms = 8000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(100); } return v; };
(async () => {
  const srv = await boot({ lat: 15 }), h = await client('Jia'), code = (await h.st()).code, a = await client('小明', { room: code }); await until(async () => (await h.st()).players.length === 2);
  const room = () => srv.db.ndg_rooms.find(r => r.code === code), id = (await a.st()).players[0].id, T = '1 <u class="zz">2</u>';
  const put = async (state, ver, c = code) => a.ev(async b => { await fetch('/db', { method: 'POST', body: JSON.stringify({ op: 'update', table: 'ndg_rooms', row: { state: b[0], ver: b[1] }, filters: [['code', b[2]]] }) }); }, [state, ver, c]);
  // 字
  const s0 = JSON.parse(JSON.stringify(room().state)); await put({ ...s0, wins: { [id]: T }, night: { [id]: T } }, room().ver + 1);
  say('odd text in the room: shown as text on every phone', await until(async () => (await a.ev(() => document.querySelector('.plist').textContent.includes('1 ＜u'))) && (await h.ev(() => document.querySelector('.plist').textContent.includes('1 ＜u')))) && !(await a.has('.zz')) && !(await h.has('.zz')));
  // 平常的字一个都不改
  say('normal text is untouched', await a.ev(() => { const o = { a: '3 < 5', b: "don't", c: '他说 "好"', d: ['1 + 1 = 2', null, 3, { e: '<3' }], n: 1.5 }, k = JSON.stringify(o); return JSON.stringify(window.__party.x('netClean')(o)) === k; }));
  // 样子不对的房间资料：留在原来的画面，照样用得到
  for (const b of [{}, { ...s0, players: [null] }, { ...s0, opts: null }, { ...s0, players: {} }]) { await put(b, room().ver + 1); await sleep(250); } await sleep(300);
  say('broken room data: both phones still show the room', await a.ev(() => !!document.querySelector('.plist') && window.__party.state().players.length === 2) && await h.ev(() => !!document.querySelector('.plist') && window.__party.state().players.length === 2));
  await h.ev(() => window.__party.lobby.bot()); say('the next change puts it right again', await until(async () => (await a.st()).players.length === 3 && Array.isArray(room().state.players) && room().state.players.length === 3), room().state);
  await h.ev(() => { const f = window.__party.x('netIn'); [5, 'x', { b: 5 }, { b: {} }, { b: [null, 7] }, { f: {}, q: 1 }, { s: 5 }].forEach(p => f(p)); }); say('odd messages are skipped', true);
  // 大厅的资料坏了：下一个进来的人重新开一个
  const H = await client('阿强', { hall: true }); await until(async () => (await H.st()).code === 'HALL'); await H.ev(() => window.__party.lobby.leave()); await sleep(300); const hr = srv.db.ndg_rooms.find(r => r.code === 'HALL'); hr.state = { v: 4 }; hr.ver++;
  const N = await client('小安', { hall: true }); say('broken lobby: the next one in gets a working lobby', await until(async () => (await N.st()).code === 'HALL' && (await N.has('.plist')) && Array.isArray(srv.db.ndg_rooms.find(r => r.code === 'HALL').state.players)));
  // 排行：不认得的游戏
  srv.db.stats = { x: { pid: 'zzzz9999', game: T, name: '甲', plays: 3, wins: 2, top3: 2, pts: 6, last_at: '2026-12-01' } }; await N.ev(() => { window.__party.x('statsPage')(); }); await N.page.waitForSelector('.st-list'); say('results page: a game it does not know is shown as text', !(await N.has('.zz')) && await N.ev(() => document.querySelector('.st-list').textContent.includes('1 <u')));
  // 一台手机两个人轮流登入：上一个人还没接的旧户口、超级密码，不会留给下一个
  const r = await N.ev(async () => { const X = window.__party.x, st = localStorage, calls = window.__calls = []; st.setItem('jkp_pw', 'x'); st.setItem('pg.acct', JSON.stringify({ id: 'old1', name: 'Old', token: 'T' })); X("auApi = async (fn, a) => { window.__calls.push(fn); return { data: { old: true } }; }, auDone = () => {}, auPage = () => {}, 1");
    X('auApply')('uA', 'a@x.y', { name: '甲', pid: 'pppp1111' }); await X('auOldTry')({ user: { id: 'uA' } }, { pid: 'pppp1111' }); const own = calls.length; calls.length = 0; await X('AUTH').logout(); await X('auOldTry')({ user: { id: 'uB' } }, { pid: 'pppp2222' }); return { own, other: calls.length, pw: st.getItem('jkp_pw') }; });
  say('shared phone: his own old account is found, the next person does not get it', r.own === 1 && r.other === 0 && r.pw === null, r);
  const errs = (await done([])).filter(e => !/__none__/.test(e)); say('no errors', !errs.length, errs.slice(0, 4)); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
