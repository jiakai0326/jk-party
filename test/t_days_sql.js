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
  console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 600)); process.exit(1); });
