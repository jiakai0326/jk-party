// 📋 docs/audit_days_draft.sql：参加超过 20 个挑战，还没结束的旧挑战不会从列表不见；undo 回得去。PGLITE=<package> node test/t_days_sql.js。不碰真的数据库
const fs = require('fs'), path = require('path'), L = require('./lib_days'); let bad = 0; const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : JSON.stringify(x)); };
if (!process.env.PGLITE) { console.log('SKIP：没有给 PGLITE'); process.exit(0); }
(async () => {
  const D = 'audit_days_draft.sql', be = await L.real(''), sql = fs.readFileSync(path.join(__dirname, '../docs', D), 'utf8').replace(/\r\n/g, '\n'), undo = sql.split('undo')[1].split('\n').filter(x => /^-- /.test(x)).map(x => x.slice(3)).join('\n'), U = await be.users(2), go = async (u, f, a) => { const r = await be.rpc(U[u], f, a); if (r.error) throw new Error(f + ' ' + r.error.message); return r.data; };
  L.clock.t = L.at('2026-12-01T09:00:00'); for (const [i, n] of ['人甲', '人乙'].entries()) await go(i, 'ch_name', { p_name: n });
  const mk = async days => { const c = await go(0, 'ch_create', { p_kind: 'push', p_target: 10, p_days: days, p_start: L.iso(L.clock.t), p_amount: 1000, p_vis: 'in' }); await go(1, 'ch_join', { p_code: c.code, p_v: 1, p_amount: 1000 }); await go(0, 'ch_start', { p_code: c.code }); await be.pg.query("update public.ch_challenges set at = at - interval '2 days'"); /* 一天最多开 20 个用的是真的时间，这里一次开完 */ return c.code; }, list = async () => (await go(0, 'ch_list', {})).list.map(c => c.code);
  const old = await mk(60); for (let i = 1; i <= 22; i++) { L.clock.t = L.at(L.add('2026-12-01', i) + 'T09:00:00'); await mk(1); }
  const a = await list(); say('现在：还有 37 天的旧挑战不在列表（证明有这个问题）', a.length === 20 && !a.includes(old), a.length);
  await be.pg.exec(sql); const b = await list(); say('草稿：还没结束的在，还是最多 20 个', b.length === 20 && b.includes(old), b.length); await be.pg.exec(sql); say('跑两次也一样', (await list()).join() === b.join());
  await be.pg.exec(undo); say('undo：回到现在的样子', (await list()).join() === a.join());
  const g = (await be.pg.query("select has_function_privilege('anon', 'public.ch_list()', 'execute') a, has_function_privilege('authenticated', 'public.ch_list()', 'execute') b")).rows[0]; say('没登入的人还是不能叫', g.a === false && g.b === true, g);
  // 排行榜、个人数据：6 个人玩 30 天，有送两次的。服务器、手机自己加的、画面用的，跟另外算的一份对
  const r = L.rng(77), O = {}, Q = [0, 1, 2, 3, 4, 5].map(i => 'stat000' + i), P = L.phone(be, { uid: U[0], name: '人甲', pid: Q[0] }); let same = 0, num = 0; P.app.stat.v().who = Q[0]; P.app.stat.v().at = 1;
  for (let d = 0; d < 30; d++) { L.clock.t = L.at(L.add('2027-01-01', d) + 'T21:00:00'); for (let g = 0; g < 6; g++) { const game = r() < 0.5 ? 'uno' : 'hook', key = `ROOM:${d}:${g}`, who = Q.filter(() => r() < 0.7); for (const [i, p] of who.entries()) { const rank = r() < 0.1 ? 0 : i + 1, o = (O[p] = O[p] || {}), x = (o[game] = o[game] || [0, 0, 0, 0]); x[0]++; if (rank === 1) x[1]++; if (rank && rank < 4) { x[2]++; x[3] += [0, 3, 2, 1][rank]; }
    for (let k = r() < 0.2 ? 2 : 1; k > 0; k--) { await be.pg.query('select public.party_stat_add($1, $2, $3, $4, $5)', [p, '名' + p, game, rank, key + ':' + p]); if (p === Q[0]) P.app.stat.mine(key, game, rank); } } }
    const board = (await be.pg.query('select * from public.party_stat_board(null)')).rows.filter(x => O[x.pid]), want = Object.entries(O).flatMap(([p, o]) => Object.entries(o).map(([g, x]) => [p, g, ...x].join())).sort().join('|'), got = board.map(x => [x.pid, x.game, x.plays, x.wins, x.top3, x.pts].join()).sort().join('|'), mine = P.app.stat.v().rows.map(x => [x[0], x[2], x[3], x[4], x[5], x[6]].join()).sort().join('|');
    const V = P.app.stat.v(), keep = V.rows; V.rows = board.map(P.app.stat.row); const sum = p => Object.values(O[p]).reduce((a, x) => a.map((y, j) => y + x[j]), [0, 0, 0, 0]), ls = P.app.stat.list(); const ok = ls.every(p => { const s = sum(p.id); return p.plays === s[0] && p.wins === s[1] && p.pts === s[3]; }) && ls.every((p, i) => !i || ls[i - 1].pts >= p.pts) && ls.length === Object.keys(O).length; V.rows = keep;
    num++; if (got === want && ok && mine === want.split('|').filter(x => x.startsWith(Q[0] + ',')).join('|')) same++; }
  say('排行榜 30 天：服务器、手机自己加的、画面排的，跟另外算的一样', same === num, `${same}/${num}`);
  console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 600)); process.exit(1); });
