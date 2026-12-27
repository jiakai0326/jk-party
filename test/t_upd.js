// 🆕 上线新版的那一刻：同一间房有人还是旧版、有人已经是新版。几部手机跑整份真的 app，真的按按钮（纯 node，不开浏览器）
// node test/t_upd.js [哪一段：night hook up keep news，空的 = 全部][:旧版是哪一个 commit，没写 = 线上那版 origin/main]
// 旧版不放进 repo：从 git 拿，没有就去 GitHub 拿那一个 commit（GitHub 上的测试机只有最新一个 commit）。拿不到 = 讲一声、只跑不用旧版的那段。UPD_OLD=文件夹 可以直接给
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), R = path.join(__dirname, '..'), H = require('./lib_hookroad'), { ui, hook, see, has, tap, hide } = require('./lib_roomui'), { world } = require('./lib_room');
const [only, ref] = ((process.argv[2] || '') + ':').split(':'); let bad = 0, V = ''; const errs = [], T = [], J = JSON.stringify, test = (k, n, f) => T.push([k, n, f]), cnt = (l, s) => l.filter(x => x.includes(s)).length;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + V + t + (ok || x === undefined ? '' : '  → ' + (typeof x === 'string' ? x : J(x)))); };
process.on('unhandledRejection', e => errs.push(String(e && e.stack).slice(0, 300)));
function oldSrc() {
  if (process.env.UPD_OLD) return process.env.UPD_OLD; const git = (...a) => cp.execFileSync('git', a, { cwd: R, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }), sha = r => { try { return String(git('rev-parse', '--verify', r + '^{commit}')).trim(); } catch { return ''; } };
  const U = 'https://github.com/jiakai0326/jk-party.git'; let c = sha(ref || 'origin/main'); if (!c) { try { git('fetch', '-q', '--depth=1', U, ref || 'main'); c = sha('FETCH_HEAD'); } catch {} } if (!c) return '';
  const d = path.join(os.tmpdir(), 'jk_upd_' + c.slice(0, 10)); if (!fs.existsSync(path.join(d, 'src', 'app.js'))) { fs.mkdirSync(d, { recursive: true }); try { for (const f of String(git('ls-tree', '--name-only', c, 'src/')).trim().split('\n')) { fs.mkdirSync(path.join(d, 'src'), { recursive: true }); fs.writeFileSync(path.join(d, f), git('show', c + ':' + f)); } } catch { return ''; } }
  return path.join(d, 'src');
}
const OLD = oldSrc(), NAME = ['阿明', '阿明', '小美', '阿四'], ID = i => 'p' + 'abcd'[i];
const phone = async (W, id, k) => hook(await W.phone(id, ui(k)));
async function room(n, who, o = {}) { // who = 哪几台是旧版（'a'、'bc'…）
  const W = world(o), L = []; for (let i = 0; i < n; i++) L.push(await phone(W, ID(i), { name: NAME[i], src: who.includes('abcd'[i]) ? OLD : undefined })); L[0].x('createRoom')(); await W.until(() => L[0].st()); await W.run(1500); W.code = L[0].x('code');
  for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await W.run(600); } await W.run(4000); if (L.some(p => !p.st() || p.st().players.length !== n)) throw new Error('人没有到齐'); return [W, ...L];
}
const flat = p => see(p).replace(/\s+/g, ' '), same = L => new Set(L.map(p => p.x('ver') + J(p.st()))).size === 1, hostOf = L => L.filter(p => p.x('role') === 'host'), press = async (W, L) => { for (const p of L) if (has(p, '#rdyOk')) tap(p, '#rdyOk'); await W.run(1800); };

for (const who of ['a', 'bc', 'b', 'ac']) test('night', `一整晚，旧版的是 ${who}`, async () => {
  const [W, a, b, c] = await room(3, who), L = [a, b, c]; a.lobby.pickGame('tug'); await W.run(900); tap(a, '#start'); await W.run(1000);
  for (const p of [b, a, c]) { tap(p, '[data-pt="0"]'); await W.run(700); } await press(W, L); let g = W.db();
  say('选队：先选的留下，搬最后选的', g.phase === 'play' && g.gid === 1 && [0, 2].map(i => g.g.ids[i]).sort().join() === 'pa,pb', [g.phase, g.gid, g.g.ids]); say('开始：三台一样', same(L), L.map(p => p.x('ver')));
  const end = async (h, ids) => { await h.save(st => { h.x('award')(st, ids); }); await W.run(1500); };
  await end(a, ['pb', 'pc', 'pa']); a.lobby.toLobby(); await W.run(1500); say('今晚的分三台一样', J(W.db().night) === '{"pb":3,"pc":2,"pa":1}' && same(L), W.db().night); say('每人记一次', W.calls.length === 3 && new Set(W.calls.map(x => x.p_pid)).size === 3, W.calls.length);
  a.lobby.start(); await W.run(1500); say('再来一局', L.every(p => p.st().phase === 'play') && W.db().gid === 2); await end(a, ['pb', 'pa', 'pc']); a.lobby.toLobby(); await W.run(1500);
  tap(a, '[data-pp="pb"]'); await W.run(1500); say('让 b 当房主', W.db().hostId === 'pb' && hostOf(L).length === 1 && has(b, '#start') && !has(a, '#start'), L.map(p => p.x('role')));
  b.lobby.pickGame('sumo'); await W.run(800); tap(b, '#start'); await W.run(900); await press(W, L); say('新房主开得到', W.db().phase === 'play' && W.db().gid === 3, [W.db().phase, W.db().gid]); await end(b, ['pc', 'pb', 'pa']); b.lobby.toLobby(); await W.run(1500);
  tap(c, '#lReq'); await W.run(1500); say('c 问房主：b 看得到', has(b, '#hrYes'), flat(b).slice(-80)); tap(b, '#hrNo'); await W.run(1500); say('不给：c 知道', cnt(c.said, '不给') === 1, c.said); await W.run(13000); tap(c, '#lReq'); await W.run(1500); tap(b, '#hrYes'); await W.run(1500); say('给：c 是房主', W.db().hostId === 'pc' && hostOf(L).length === 1, W.db().hostId);
  for (const h of [c, a]) { if (h === a) { tap(c, '[data-pp="pa"]'); await W.run(1500); } h.lobby.spin(); await W.run(7000); say(`转盘（${h.id} 转）：三台一样，没有停在转`, same(L) && L.every(p => !p.x('spinning')) && W.db().game === W.db().pick.game, L.map(p => p.x('spinning'))); L.forEach(p => { p.x('ui').gs = null; p.x('render')(true); }); }
  await a.save(st => { st.cup = { games: ['sumo', 'tetris', 'brawl'], i: 0, score: {}, done: false, fin: false, n0: 1 }; return a.x('cupBegin')(st); }); await W.run(1500); await end(a, ['pb', 'pc', 'pa']); say('对决：三台都看到打完', L.every(p => flat(p).includes('第 1/3 场打完')), L.map(p => flat(p).slice(-60))); tap(a, '#cupNext'); await W.run(1500); await end(a, ['pb', 'pa', 'pc']); tap(a, '#cupNext'); await W.run(1500); await end(a, ['pb', 'pa', 'pc']); await W.run(1500);
  say('对决：打完三场，分数三台一样', W.db().cup && W.db().cup.score.pb === 15 && same(L), W.db().cup); await a.save(st => { st.cup = null; st.phase = 'lobby'; st.g = {}; }); await W.run(1000);
  await a.save(st => { st.game = 'sumo'; }); a.lobby.match(3); await W.run(800); for (let i = 0; i < 2; i++) { a.lobby.start(); await W.run(1500); await end(a, ['pb', 'pc', 'pa']); if (i < 1) { a.lobby.toLobby(); await W.run(1200); } } say('比分赛：两场都算', W.db().match && W.db().match.score.pb === 2 && same(L), W.db().match); a.lobby.toLobby(); await W.run(1500);
  const n = {}; W.calls.forEach(x => { n[x.p_pid] = (n[x.p_pid] || 0) + 1; }); say('八局：每个人的数据都是八局，没有算两次', W.keys.size === 24 && ['pa', 'pb', 'pc'].every(i => W.of(i).plays === 8), [W.keys.size, n]); say('同名没有改到房间', W.db().players.map(p => p.name).join() === '阿明,阿明,小美', W.db().players.map(p => p.name)); let sv = 0; W.onSave = () => sv++; await W.run(30000); say('放着不会一直存', sv <= 1, sv);
  a.dead = 1; for (const x of [...W.chans]) if (x.p === a) W.chans.delete(x); for (const x of W.chans) for (const y of x.hs) if (y.type === "presence") y.cb(); await W.run(60000); say('房主不见：另外两台只有一个房主', W.db().hostId !== 'pa' && hostOf([b, c]).length === 1 && same([b, c]), [W.db().hostId, b.x('role'), c.x('role')]); say('没有报错', !W.err.length, W.err.slice(0, 3));
});

for (const who of ['a', 'bc']) test('hook', `勾勾乐，旧版的是 ${who}`, async () => {
  const R0 = H.rng(who.length + 4), W = world({ peer: 1, prov: 1 }), L = [], M = []; W.rpc = (f, a) => { if (f === 'party_match_add') M.push(a); return null; };
  for (let i = 0; i < 3; i++) L.push(await H.phone(W, ID(i), { name: NAME[i], src: who.includes('abc'[i]) ? OLD : undefined })); L[0].x('createRoom')(); await W.until(() => L[0].st()); await W.run(1500); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await W.run(500); } await W.run(6000);
  for (const [i, o] of [{ mode: 'ffa' }, { mode: 'team' }, { mode: 'duel' }].entries()) { if (i) { tap(L[0], '#gouLobby'); await W.run(1000); } await H.begin(W, L, o); const t0 = W.now, seed = W.db().g.seed; let late = 0, d0 = 0; while (W.db().g.ph !== 'over' && W.now - t0 < 600000) { await W.run(100); for (const p of L) H.brain(p, R0); if (W.db().g.ph !== 'play') d0 = W.now + 1200; else if (W.now > d0 && W.now - t0 > 5000) { const E = L.filter(p => p.gou() && p.gou().round === W.db().g.round).map(p => p.el()); if (E.length === 3 && Math.max(...E) - Math.min(...E) > 1) late++; } }
    say(o.mode + '：打得完', W.db().g.ph === 'over', W.db().g.ph); await W.run(9000); const C = L.map(H.card); say(o.mode + '：成绩卡三台一样', new Set(C).size === 1 && C[0].length > 20, C.map(x => x.slice(0, 120))); say(o.mode + '：时间没有差一秒以上', late < 10, late); const m = M.filter(x => x.p_key.includes(':' + seed + ':')), ids = W.db().g.ids.filter(x => x.length === 2); say(o.mode + '：每人一份评分', ids.every(k => new Set(m.filter(x => x.p_pid === k).map(x => x.p_key)).size === 1), m.map(x => x.p_key)); }
  say('没有报错', !W.err.length, W.err.slice(0, 3));
});

for (const [t, from, to] of [['旧 → 新', 1, 0], ['新 → 旧（缓存又给他旧的）', 0, 1]]) test('up', `玩到一半更新，${t}`, async () => {
  const s = v => (v ? OLD : undefined), W = world({}), L = []; for (let i = 0; i < 3; i++) L.push(await phone(W, ID(i), { name: NAME[i], src: s(from) })); L[0].x('createRoom')(); await W.until(() => L[0].st()); await W.run(1500); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await W.run(600); } await W.run(4000);
  const again = async i => { L[i] = await phone(W, ID(i), { name: NAME[i], src: s(to) }); L[i].x('joinRoom')(W.code); await W.run(2500); }; await again(1); say('大厅里更新：回到同一间', L[1].st() && L[1].st().players.length === 3 && same(L));
  L[0].lobby.pickGame('sumo'); await W.run(800); tap(L[0], '#start'); await W.run(800); tap(L[1], '#rdyOk'); await W.run(500); await again(2); say('准备的时候更新：准备单还在', has(L[2], '#rdyOk'), flat(L[2]).slice(-80)); tap(L[2], '#rdyOk'); await W.run(2500); say('自动开始，只开一局', W.db().phase === 'play' && W.db().gid === 1, [W.db().phase, W.db().gid]);
  await again(0); say('玩到一半房主更新：还是房主，还在玩', W.db().hostId === 'pa' && hostOf(L).length === 1 && L[0].st().phase === 'play' && same(L), L.map(p => p.x('role'))); await L[0].save(st => { L[0].x('award')(st, ['pb', 'pc', 'pa']); }); await W.run(1500); const n = W.keys.size; for (const i of [1, 2]) await again(i); await W.run(5000); say('看成绩的时候更新：成绩只算一次', n === 3 && W.keys.size === 3 && ['pa', 'pb', 'pc'].every(i => W.of(i).plays === 1), [n, W.keys.size]); say('今晚的分还在', J(W.db().night) === '{"pb":3,"pc":2,"pa":1}', W.db().night); say('没有报错', !W.err.length, W.err.slice(0, 3));
  const X = world({ peer: 1, prov: 1 }), K = []; for (let i = 0; i < 2; i++) K.push(await H.phone(X, ID(i), { name: NAME[i], src: s(from) })); K[0].x('createRoom')(); await X.until(() => K[0].st()); await X.run(1500); X.code = K[0].x('code'); K[1].x('joinRoom')(X.code); await X.run(6000); await H.begin(X, K); await H.fight(X, K); await X.run(2000); K[1].gou().me.hp = 40; await X.run(1500); K[1].x('gouKeep')();
  K[1] = await H.phone(X, 'pb', { name: NAME[1], src: s(to) }); K[1].x('joinRoom')(X.code); await X.until(() => K[1].gou() && K[1].el() > 0, 9000); await X.run(1500); const m = K[1].gou().me; say('勾勾乐打到一半更新：血照旧，没有倒下', m.hp > 0 && m.hp < 60 && !m.out && X.db().g.round === 1, [m.hp, m.out, X.db().g.round]); say('时间一样', Math.abs(K[0].el() - K[1].el()) < 0.6, K.map(p => p.el())); say('没有报错', !X.err.length, X.err.slice(0, 3));
});

for (const [t, from, to] of [['旧版存、新版读', 1, 0], ['新版存、旧版读', 0, 1]]) test('keep', `没送出去的，${t}`, async () => {
  const s = v => (v ? OLD : undefined), W = world({}), A = await phone(W, 'pa', { name: '阿明', src: s(from) }), B = await phone(W, 'pb', { name: '小美' }); A.x('createRoom')(); await W.until(() => A.st()); await W.run(1500); W.code = A.x('code'); B.x('joinRoom')(W.code); await W.run(5000);
  let drop = 1; W.rpc = (f, a) => (drop && a.p_pid === 'pa' ? { data: null, error: { message: 'Failed to fetch' } } : null); A.lobby.pickGame('sumo'); await W.run(500); A.lobby.start(); await W.run(1500); await A.save(st => { A.x('award')(st, ['pa', 'pb']); }); await W.run(2000);
  const box = JSON.parse(A.ls.get('pg.outbox') || '[]'); say('成绩先放在手机', box.length === 1, box); A.x('chDraft').set({ id: 'd1', sp: 1, k: 'pushup', v: 20, s: 60, u: 'u1', tx: '俯卧撑 20 下 ', add: { p_id: 'd1', p_kind: 'pushup', p_value: 20, p_secs: 60, p_day: '2026-12-26' } }); A.x('chDraft').set({ id: 'd2', code: 'ABCDEFGH', k: 'run', v: 1200, s: 600, u: 'u1' });
  const P = await phone(W, 'pa', { name: '阿明', src: s(to) }); drop = 0; await W.run(30000); say('更新以后自己送到，算一次', W.of('pa').plays === 1 && W.of('pa').wins === 1 && !P.ls.get('pg.outbox'), [W.of('pa'), P.ls.get('pg.outbox')]); const d = P.x('chDraft').all(); say('运动记录两份都还在，读得到', d.length === 2 && d.map(x => x.v).join() === '20,1200' && d[0].add.p_kind === 'pushup', d); say('没有报错', !W.err.length, W.err.slice(0, 3));
});

const NV = (v, st = {}) => ({ w(b) { b.location.replace = u => { st.went = u; }; b.fetch = async u => { if (!/version\.json/.test(u)) return new Promise(() => {}); st.n = (st.n || 0) + 1; st.at = b.Date.now(); return { ok: true, json: async () => ({ v: st.v || v }) }; } } });
test('news', '一直在玩的人，几时知道有新版', async () => {
  const st = {}, W = world({}), a = await phone(W, 'pa', { name: '阿明', ...NV('99.0.0', st) }); a.x('createRoom')(); await W.until(() => a.st()); await W.run(1500); W.code = a.x('code'); a.lobby.pickGame('sumo'); await W.run(300); a.lobby.bot(); await W.run(300); const t0 = W.now; let at = 0;
  for (let i = 0; i < 30 && !at; i++) { a.lobby.start(); await W.run(1000); if (st.n && a.st().phase === 'play' && see(a).includes('有新版')) say('玩的时候不给看', false); await W.run(228000); a.lobby.toLobby(); await W.run(20000); if (see(a).includes('有新版')) at = W.now - t0; } // 一局 4 分钟，中间休息 20 秒
  say('休息的时候就看得到，不用等一个多小时', at && at < 16 * 60000, at ? Math.round(at / 60000) + ' 分钟' : '两个钟头都没有'); await W.run(5000); const n = st.n; for (let i = 0; i < 20; i++) { a.x('render')(true); await W.run(1000); } say('不会一直问', st.n === n && n <= 3, [n, st.n]);
});
test('news', '按更新', async () => { const st = {}, W = world({}), a = await phone(W, 'pa', { name: '阿明', ...NV('99.0.0', st) }); a.x('createRoom')(); await W.until(() => a.st()); await W.run(1500); await a.x('newsCheck')(true); await W.run(300); const b = a.root.kids.find(k => k.id === 'newsBar'); say('那一条有出来', b && !b.hidden && b.textContent.includes('99.0.0')); b.onclick({}); say('带着房间码，回同一间', /[?&]room=/.test(st.went || '') && st.went.includes(a.x('code')), st.went); });

(async () => { if (!OLD) console.log('拿不到旧版（没有网，或 git 里没有）：只跑不用旧版的那段'); else console.log('旧版：' + OLD + '  v' + (/v: '([\d.]+)'/.exec(fs.readFileSync(path.join(OLD, 'news.js'), 'utf8')) || [])[1]);
  for (const [k, n, f] of T) { if (only && only !== 'all' && !k.startsWith(only) && !n.includes(only)) continue; if (!OLD && k !== 'news') continue; console.log('── ' + n); V = ''; try { await f(); } catch (e) { say(n + ' 跑不完', false, e.stack.slice(0, 500)); } }
  const E = errs.filter(e => !/chxImC/.test(e)); if (E.length) say('没有报错', false, E.slice(0, 5)); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0); })();
