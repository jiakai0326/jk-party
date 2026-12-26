// 📋 docs/run_2026-12-26.sql：三份 SQL 照顺序一次跑，旧资料不变、每样都用得到、别人偷看不到。PGLITE=<package> node test/t_run_sql.js。不碰真的数据库
const fs = require('fs'), path = require('path'); let bad = 0; const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : JSON.stringify(x)); };
if (!process.env.PGLITE) { console.log('SKIP：没有给 PGLITE'); process.exit(0); }
const rd = f => fs.readFileSync(path.join(__dirname, '../docs', f), 'utf8').replace(/\r\n/g, '\n'), U = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), X = n => 'aaaaaaaa-0000-4000-8000-' + String(n).padStart(12, '0');
(async () => {
  const { PGlite } = await import('file:///' + path.join(process.env.PGLITE, 'dist/index.js').replace(/\\/g, '/')), pg = new PGlite();
  const src = fs.readFileSync(path.join(__dirname, 't_data_sql.js'), 'utf8'), pre = src.match(/await pg\.exec\(`(create schema auth;[\s\S]*?)`\);/)[1]; await pg.exec(pre);
  await pg.exec(rd('stats_sql_draft.sql')); await pg.exec(rd('match_sql_draft.sql')); await pg.exec(rd('social_all.sql'));
  const q = async (n, s, role = 'authenticated') => { await pg.exec(`select set_config('request.uid', '${n ? U(n) : ''}', false); set role ${role}`); try { return { d: (await pg.query(s)).rows }; } catch (e) { return { err: e.message }; } finally { await pg.exec('reset role'); } }, one = async (n, s, role) => { const r = await q(n, 'select ' + s + ' r', role); return r.err || r.d[0].r; };
  for (const [n, nm, pid] of [[1, '小明', 'aaaa1111'], [2, '阿强', 'bbbb2222'], [3, '小安', 'cccc3333']]) await one(n, `pp_start('${nm}', '🦊', null, '${pid}')`);
  const td = (await pg.query('select public.ch_day(now())::text d')).rows[0].d, c0 = await one(1, `ch_create('push', 50, 7, '${td}', 1000, 'in')`); say('先有一个旧挑战', !!(c0 && c0.code), c0);
  await one(2, `ch_join('${c0.code}', 1, 1000)`); const st = await one(1, `ch_start('${c0.code}')`); say('旧挑战开始了', st && st.state === 'live', st);
  const snap = async () => JSON.stringify((await pg.query("select (select jsonb_agg(to_jsonb(c) order by id) from ch_challenges c) c, (select jsonb_agg(to_jsonb(m) order by ch, seat) from ch_members m) m, (select jsonb_agg(to_jsonb(p) order by id) from pp_people p) p")).rows), before = await snap(), g0 = await one(1, `ch_get('${c0.code}')`);
  await pg.exec(rd('run_2026-12-26.sql')); say('三份一次跑完，没有错', true); say('旧的挑战、参加的人、户口一行都没变', before === await snap());
  const g1 = await one(1, `ch_get('${c0.code}')`), cut = g => JSON.stringify({ ...g, people: g.people.map(({ self, ...p }) => p) }); say('旧挑战看到的跟以前一样（只多一串 self）', cut(g0) === cut(g1), [g0, g1]);
  const a = await one(1, `sp_add('${X(1)}', 'push', 60, 300, '${td}')`); say('自己填：存到，算进挑战', a && a.chs && a.chs[0] === c0.code, a); await one(1, `sp_add('${X(1)}', 'push', 60, 300, '${td}')`);
  const g2 = await one(2, `ch_get('${c0.code}')`); say('重送只算一次；别人看得到是自己填的', g2.people[0].vals[0] === 60 && g2.people[0].self[0] === 60, g2.people && g2.people[0]);
  say('游泳没有挑战也能记', !!(await one(3, `sp_add('${X(2)}', 'swim', null, 2400, '${td}', '第一次')`)).id); const h = await one(1, 'sp_home()'); say('朋友今天看得到', h.pals.length === 1 && h.pals[0].name === '小安' && h.pals[0].logs[0].k === 'swim', h);
  const sq = await one(3, `ch_create('squat', 50, 7, '${td}', 1000, 'in')`); say('深蹲的挑战开得到', sq && sq.kind === 'squat', sq);
  const m = 'ABCD:1:' + Date.now(); await one(1, `pp_play_add('${m}', 'hook', 1, 90, 2)`); await one(2, `pp_play_add('${m}', 'hook', 2, 90, 2)`); const l = await one(2, 'pp_life()'); say('每天的数据：几局、连续几天、跟谁玩、朋友今天赢了什么', l.days[0].n === 1 && l.streak === 1 && l.mates[0].name === '小明' && l.today[0].game === 'hook', l);
  for (const t of ['pp_plays', 'pp_days', 'sp_logs', 'ch_proofs']) { const r = await q(3, `select * from public.${t}`); say(`${t}：手机不能直接读`, !!r.err || !r.d.length, r); const w = await q(3, `delete from public.${t}`); say(`${t}：手机不能直接删`, !!w.err, w); }
  for (const f of ['sp_home()', 'pp_life()']) say(`没登入叫不到 ${f}`, /permission|denied|登入/.test(String(await one(0, f, 'anon')))); for (const f of [`sp_list('${U(1)}', '${td}', false)`, `sp_count('${X(1)}')`]) say(`里面用的叫不到 ${f.slice(0, 8)}`, /permission|denied/.test(String(await one(2, f))));
  await one(2, `sp_del('${X(1)}')`); say('删不到别人的', (await pg.query('select count(*)::int n from sp_logs')).rows[0].n === 2);
  let again = ''; try { await pg.exec(rd('run_2026-12-26.sql')); } catch (e) { again = e.message; await pg.exec('rollback'); } say('不小心跑第二次：会停，资料还在', /exists/.test(again) && (await pg.query('select count(*)::int n from sp_logs')).rows[0].n === 2, again);
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
