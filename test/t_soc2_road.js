// 👥 登入以后的社交页整条路：换人登入会不会混到、排行载不到有没有讲、人物在两支手机、记录页开着过半夜。纯 node，不开浏览器。
// node test/t_soc2_road.js [mix|board|call|face|day]。登入那几段要登入工具（lib_acct.js）
const { world } = require('./lib_acct'), only = process.argv[2] || '', run = n => !only || only === n; let bad = 0; const say = (n, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + n, ok ? '' : typeof x === 'string' ? x.slice(0, 400) : JSON.stringify(x)); };
const text = h => String(h || '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), J = JSON.stringify;
const row = (pid, name, game, plays, wins, pts, at) => ({ pid, name, game, plays, wins, top3: wins, pts, last_at: new Date(at).toISOString() });
const errs = W => say('  没有程序错误', !W.err.length, W.err.slice(0, 3).join(' | '));

async function mix() { // 小安登出，小白在同一台手机登入：不可以看到小安的东西
  const W = await world(), a = await W.phone('a'), day = (n = 0) => new Date(W.now + 288e5 + n * 864e5).toISOString().slice(0, 10); let who = {}, rows = [];
  W.rpc = fn => (fn === 'pp_stat_board' ? { data: rows, error: null } : fn === 'pp_match_board' ? { data: [], error: null } : null);
  const an = await W.signUp(a, 'an@test.local', '小安'), pa = a.x('me').id; who[an.id] = { days: [{ d: day(), n: 7 }, { d: day(-1), n: 4 }], streak: 5, mates: [{ pid: 'pc', name: '小陈', ch: '', n: 33 }], today: [] }; W.life = u => who[u] || null;
  rows = [row(pa, '小安', 'hook', 11, 6, 20, W.now), row('pc', '小陈', 'hook', 40, 20, 90, W.now - 6e4)];
  await W.wait(a.x('dpLoad')(1)); say('小安自己：这 7 天 11 局、跟小陈玩过 33 局', /这 7 天 11 局/.test(text(a.x('dpLifeH()'))) && /一起玩过 33 局/.test(text(a.x('dpCardH')('pc'))), text(a.x('dpLifeH()')));
  await W.wait(a.x('AUTH').logout()); await W.run(500); W.slow = u => (/pp_life/.test(u) ? 4000 : 0); const ba = await W.signUp(a, 'bai@test.local', '小白'), pb = a.x('me').id; rows = [...rows, row(pb, '小白', 'kart', 3, 1, 5, W.now)];
  say('换了小白：新的号码', pb !== pa && ba.id !== an.id); const see = () => text(a.x('dpMeH')().join(' ')) + ' ' + text(a.x('dpLifeH()')) + ' ' + text(a.x('dpCardH')('pc'));
  say('还没载到：不可以把小安的「这 7 天」「最常一起玩」写成小白的', !/11 局|33 局|连续/.test(see()), see()); const q = a.x('dpLoad')(3e5); await W.run(300); say('  载入中也没有', !/11 局|33 局|连续/.test(see()), see()); await W.wait(q); say('  载到了：小白自己的', /3 局/.test(see()) && !/11 局|33 局|连续/.test(see()), see());
  // 小安的那一次还在路上就换人
  W.slow = null; await W.wait(a.x('AUTH').logout()); await W.run(300); await W.signIn(a, 'an@test.local'); say('小安再登入：回到小安', a.x('me').id === pa && a.x('me').name === '小安'); a.x('dpV()').at = 0; W.slow = u => (/pp_life/.test(u) ? 3000 : 0); a.x('dpLoad')(1); await W.run(100); await W.wait(a.x('AUTH').logout()); await W.signIn(a, 'bai@test.local'); const p2 = a.x('dpLoad')(3e5); W.slow = null; await W.run(8000); await W.wait(p2);
  say('小安的资料还在路上就换成小白：小白的一定会去问', a.x('dpV()').who === pb && a.x('dpV()').at > 0, [a.x('dpV()').who, pb]); errs(W);
}

async function board() { // 排行、最高纪录：没网 / 服务器慢 / 等的时候走开
  const W = await world(), a = await W.phone('a'); let mode = '', rows = []; await W.signUp(a, 'an@test.local', '小安'); const id = a.x('me').id;
  rows = [row(id, '小安', 'hook', 4, 2, 9, W.now)]; W.rpc = fn => (mode === 'bad' && /board/.test(fn) ? { data: null, error: { message: 'oops', code: '500' } } : fn === 'pp_stat_board' ? { data: rows, error: null } : fn === 'jk_board' ? { data: { race: [{ name: '小陈', v: 9 }] }, error: null } : fn === 'pp_match_board' ? { data: [], error: null } : null);
  const see = () => text(a.html()), go = async (f, ms = 9000) => { a.x(`void ${f}()`); await W.run(ms); };
  await go('boardPage'); say('最高纪录：有网看得到', /小陈/.test(see()), see()); await go('statsPage'); say('朋友排行：有网看得到', /小安/.test(see()), see());
  for (const [n, f] of [['最高纪录', 'boardPage'], ['朋友排行', 'statsPage']]) {
    a.cut = true; await go(f); say(`${n}：没有网络，写网络不通，不可以写「还没有人」「还没开好」`, /网络/.test(see()) && !/还没有人|还没开好|第一个就是你/.test(see()), see()); say('  有「再试」和返回', /id="bk"/.test(a.html()) && /id="bdRe"/.test(a.html())); a.cut = false;
    mode = 'bad'; await go(f); say(`${n}：服务器出错，讲载不到，不可以写还没有人上榜`, /载不到/.test(see()) && !/还没有人|第一个就是你/.test(see()), see()); mode = '';
    a.x(`void ${f}()`); say(`  ${n}：载入的时候也有返回`, /id="bk"/.test(a.html()), see()); await W.run(5000); say('  有网再开就好了', /小陈|小安/.test(see()), see());
    a.x(`void ${f}()`); a.x('ui').page = null; a.app.innerHTML = '<b>房间</b>'; await W.run(5000); say(`  ${n}：等的时候进了房间，不可以盖掉房间的画面`, see() === '房间', see());
  }
  // 同一个数字：排行看到新的，回「我」也要一样
  rows = [row(id, '小安', 'hook', 4, 2, 9, W.now)]; a.x('dpV()').at = 0; await W.wait(a.x('dpLoad')(1)); say('「我」页 4 局', /4 局/.test(text(a.x('dpMeH')()[0]))); rows = [row(id, '小安', 'hook', 9, 5, 21, W.now)]; await go('statsPage'); say('朋友排行：9 局', / 9 /.test(see()), see()); await W.wait(a.x('dpLoad')(3e5)); say('回「我」页：跟排行一样是 9 局', /9 局/.test(text(a.x('dpMeH')()[0])), text(a.x('dpMeH')()[0])); errs(W);
}

async function call() { // 在看排行榜的时候，朋友叫他来玩：按「进去」要真的看到房间
  const W = await world(), h = await W.phone('h'), a = await W.phone('a'); await W.signUp(h, 'chen@test.local', '小陈'); await W.signUp(a, 'an@test.local', '小安'); W.rpc = fn => (/board/.test(fn) ? { data: fn === 'jk_board' ? {} : [], error: null } : null);
  await W.wait(h.x('createRoom')({})); await W.run(1500); const room = h.x('code'); say('小陈开了房间', /^[A-Z]{4}$/.test(room || ''), room);
  for (const f of ['boardPage', 'statsPage']) { a.x(`void ${f}()`); await W.run(1500); const btn = {}, el = { isConnected: true, style: {}, setAttribute() {}, remove() {}, querySelector: s => (btn[s] = btn[s] || {}) }; a.x('cl').el = el; a.x('cl').cur = { id: 'x', name: '小陈', room, game: '', t: W.now }; a.x('clDraw')('card'); btn['#clGo'].onclick(); await W.run(4000);
    say(`在看${f === 'boardPage' ? '最高纪录' : '朋友排行'}时按「进去」：进了房间，画面也是房间（不是还停在排行榜）`, a.x('code') === room && !a.x('ui').page, [a.x('code'), a.x('ui').page]); a.x('leaveRoom')(); }
  errs(W);
}

async function face() { // 人物：没网时换、两支手机
  const W = await world(), CK = ['🐼', '🐸'], C = W.chal, r0 = C.rpc; C.rpc = (fn, a, t) => { const r = r0(fn, a, t), p = W.au.people[t.slice(3)]; if (fn === 'ch_name' && !r.error && p && a.p_ch) { p.ch = a.p_ch; p.cv = a.p_cv == null ? null : a.p_cv; } return r; }; // 真的数据库：挑战和账号是同一张表（social_all.sql 的 ch_name）
  const a = await W.phone('a'), u = await W.signUp(a, 'an@test.local', '小安'), P = () => W.au.people[u.id], set = (p, c) => p.x('lobby').setChar(c, null), ks = Object.keys(a.x('chxKey')).filter(k => k !== a.x('me').ch), [X, Y, Z] = ks; void CK;
  set(a, X); await W.run(2000); say('有网换人物：账号跟着换', P().ch === X, P().ch);
  a.cut = true; set(a, Y); await W.run(3000); W.skip(6e4); a.cut = false; const a2 = await W.phone('a'); await W.run(4000); say('没网时换了人物，关掉再开：还是他换的那个', a2.x('me').ch === Y, [a2.x('me').ch, X, Y]); say('  有网以后账号也换了', P().ch === Y, P().ch);
  set(a2, Z); W.skip(200); const a3 = await W.phone('a'); await W.run(4000); say('换了马上关掉 app：还是他换的那个', a3.x('me').ch === Z && P().ch === Z, [a3.x('me').ch, P().ch]);
  a3.cut = true; set(a3, X); await W.run(3000); a3.cut = false; a3.fire('online'); await W.run(3000); say('没网时换的，网络一回来就存', P().ch === X, P().ch);
  W.slow = u => (/pp_save/.test(u) ? 2500 : 0); set(a3, Z); await W.run(1200); set(a3, Y); await W.run(9000); W.slow = null; say('网络慢，连换两个：最后那个才算', a3.x('me').ch === Y && P().ch === Y, [a3.x('me').ch, P().ch, Y]); set(a3, X); await W.run(2500);
  // 第二支手机一直开着，不知道第一支换了
  const b = await W.phone('b'); await W.signIn(b, 'an@test.local'); await W.run(3000); say('第二支手机：同一个人物', b.x('me').ch === X, b.x('me').ch); set(a3, Y); await W.run(2500); say('第一支换了', P().ch === Y && b.x('me').ch === X);
  b.x('chIn = "box"; chBox = document.createElement("div")'.split(';')[0]); const box = { innerHTML: '', isConnected: true, dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} }, querySelector: () => null, querySelectorAll: () => [], getClientRects: () => [1], addEventListener() {}, appendChild() {} }; b.x('(e => { chBox = e; })')(box); await W.wait(b.x('chList')()); await W.run(3000);
  say('第二支打开挑战页：不可以把第一支换的人物改回旧的', P().ch === Y, [P().ch, X, Y]); say('  第二支自己跟着换成新的', b.x('me').ch === Y, b.x('me').ch); errs(W);
}

async function day() { // 自己填一笔，开着过半夜：按过的那一天不可以自己变
  const L = require('./lib_days'); let t = 0; Object.defineProperty(L.clock, 't', { get: () => t, set: x => (t = x) }); const at = s => (t = L.at(s)), q = (p, s) => p.box.querySelector(s) || p.body.querySelector(s), tap = async (p, s) => { const e = q(p, s); if (!e) throw new Error('no ' + s); await e.onclick({ currentTarget: e, target: e }); await p.settle(); }, type = (p, s, v) => { const e = q(p, s); e.value = v; if (e.oninput) e.oninput(); };
  for (const [n, press, want, lbl] of [['昨天', ['1'], '2026-12-04', /前天/], ['前天', ['2'], '2026-12-03', /12\/3/], ['更早的 12/1', ['x', '4'], '2026-12-01', /12\/1/], ['没有按过（今天）', [], '2026-12-06', /今天/]]) for (const wake of [1, 0]) {
    at('2026-12-05T23:58:00'); const be = L.fake(), U = await be.users(1); await be.rpc(U[0], 'ch_name', { p_name: '人甲' }); await be.link(U); const p = L.phone(be, { uid: U[0], name: '人甲', pid: 'pid0', dom: true }); await p.app.rec(); await tap(p, '#spGo'); await tap(p, '[data-spk=push]'); if (q(p, '#spSelf')) await tap(p, '#spSelf'); type(p, '#spI_v', '20'); type(p, '#spI_m', '5'); for (const x of press) await tap(p, `[data-spa="${x}"]`);
    at('2026-12-06T00:01:00'); if (wake) { await p.tick(); await p.settle(); const on = [...q(p, '#spDs').querySelectorAll('[data-spa]')].filter(b => /\bon\b/.test(b.className)).map(b => text(b.innerHTML)); say(`按了${n}，过半夜：亮的按钮换成对的`, on.some(x => lbl.test(x)), on); }
    await tap(p, '#spOk'); if (q(p, '#spC').hidden) { say(`按了${n}，过半夜才存`, false, text(q(p, '#spE').innerHTML || q(p, '#spE').textContent)); continue; } await tap(p, '#spY'); const D = (await be.rpc(U[0], 'sp_home', {})).data, d = D.logs[0] && D.logs[0].d; say(`按了${n}，过半夜才存${wake ? '' : '（没有醒来过）'}：记在 ${want}`, d === want, d); }
}

(async () => { for (const [n, f] of [['mix', mix], ['board', board], ['call', call], ['face', face], ['day', day]]) if (run(n)) { console.log('== ' + n); await f(); } console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0); })().catch(e => { console.error('FAIL t_soc2_road', String(e.stack || e).slice(0, 900)); process.exit(1); });
