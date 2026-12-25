// 🤝 挑战：SQL 草稿真的跑得动吗、跟假服务器一样吗、别人偷看 / 偷写挡得住吗。
// 用装在记忆体里的 Postgres（pglite，不在这个 repo 的依赖里）：PGLITE=<解开的 package 文件夹> node test/t_chal_sql.js。没有就跳过。不碰真的数据库。
const fs = require('fs'), path = require('path'), C = require('../src/chal_split.js'), fake = require('./fake_chal')();
let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
if (!process.env.PGLITE) { console.log('SKIP：没有给 PGLITE'); process.exit(0); }
(async () => {
  const { PGlite } = await import('file:///' + path.join(process.env.PGLITE, 'dist/index.js').replace(/\\/g, '/')), pg = new PGlite();
  // 跟 Supabase 一样的环境：auth.users、auth.uid()、三个角色、预设把 public 的东西开给 anon / authenticated
  await pg.exec(`create schema auth; create table auth.users (id uuid primary key); create role anon; create role authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on sequences to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;`);
  await pg.exec(fs.readFileSync(path.join(__dirname, '../docs/challenge_sql_draft.sql'), 'utf8')); say('the draft runs from start to end', true);
  await pg.exec(`create or replace function public.ch_now() returns timestamptz language sql stable set search_path = '' as $$ select current_setting('test.now')::timestamptz $$;`);
  // 分钱：两边算 400 次
  let sd = 11; const rnd = n => { sd = (sd * 48271) % 2147483647; return sd % n; }; let okN = true, okT = true;
  for (let k = 0; k < 400; k++) {
    const n = 2 + rnd(6), days = 1 + rnd(20), am = Array.from({ length: n }, () => 100 + rnd(3000)), done = Array.from({ length: rnd(days + 1) }, () => Array.from({ length: n }, () => rnd(3) > 0)), j = C.nets(am, days, done);
    const r = (await pg.query('select lost, got, (select public.ch_transfers(array_agg(got[i] - lost[i] order by i)) from generate_subscripts(got, 1) i) t from public.ch_nets($1::int[], $2, $3::boolean[])', [am, days, done.flat()])).rows[0];
    if (JSON.stringify([r.lost, r.got]) !== JSON.stringify([j.lost, j.got])) okN = false; if (JSON.stringify(r.t.map(x => [x.from, x.to, x.sen])) !== JSON.stringify(C.transfers(j.net).map(x => [x.from, x.to, x.sen]))) okT = false;
  }
  say('split: SQL = JavaScript, 400 random challenges', okN); say('who pays whom: SQL = JavaScript', okT);
  const p10 = Date.now(); await pg.query('select public.ch_transfers($1::int[])', [[-9, -8, -7, -6, -5, 5, 6, 7, 8, 9]]); say('ten people is fast', Date.now() - p10 < 2000, Date.now() - p10 + ' ms');

  // 同一串动作送去两边，每一步的回答都要一样
  const U = [1, 2, 3, 4].map(i => '00000000-0000-4000-8000-' + String(i).padStart(12, '0')); for (const u of U) { await pg.query('insert into auth.users values ($1)', [u]); fake.auth('signUp', { email: u.slice(-2) + '@t.test', password: 'secret1' }); }
  let t = Date.parse('2026-12-25T10:00:00+08:00'); const codes = {}, uid = n => 'aaaaaaaa-0000-4000-8000-' + String(n).padStart(12, '0');
  const asRole = async (role, u, f) => { await pg.exec(`select set_config('request.uid', '${u || ''}', false), set_config('test.now', '${new Date(t).toISOString()}', false); set role ${role};`); try { return { data: await f() }; } catch (e) { return { err: e.message }; } finally { await pg.exec('reset role'); } };
  const sql = (u, fn, a, role = 'authenticated') => asRole(role, u, async () => { const k = Object.keys(a); return (await pg.query(`select public.${fn}(${k.map((x, i) => `${x} => $${i + 1}`).join(', ')}) r`, k.map(x => a[x]))).rows[0].r; });
  const norm = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : k === 'code' ? 0 : v));
  let diff = 0, steps = 0; const both = async (i, fn, a) => {
    fake.clock.fix = t; const b = fake.rpc(fn, { ...a, ...(a.p_code ? { p_code: codes[a.p_code].f } : {}) }, 'ch-' + U[i]), s = await sql(U[i], fn, { ...a, ...(a.p_code ? { p_code: codes[a.p_code].s } : {}) }); steps++;
    const x = s.err ? 'E ' + s.err : norm(s.data), y = b.error ? 'E ' + b.error.message : norm(b.data); if (x !== y) { diff++; if (diff < 4) console.log('  differs at', fn, JSON.stringify(a), '\n   sql ', x.slice(0, 900), '\n   fake', y.slice(0, 900)); }
    return { s, b };
  };
  const last = r => r.s.err || r.s.data;
  say('no name yet: refused', last(await both(0, 'ch_create', { p_kind: 'push', p_target: 100, p_days: 3, p_start: '2026-12-25', p_amount: 1000 })) === '先写你的名字');
  for (let i = 0; i < 4; i++) await both(i, 'ch_name', { p_name: ['阿一', '阿二', '阿三', '阿四'][i] });
  const mk = async (k, a) => { const r = await both(0, 'ch_create', a); codes[k] = { s: r.s.data.code, f: r.b.data.code }; return r.s.data; };
  await both(0, 'ch_create', { p_kind: 'push', p_target: 100, p_days: 3, p_start: '2026-12-24', p_amount: 1000 }); await both(0, 'ch_create', { p_kind: 'push', p_target: 100, p_days: 3, p_start: '2026-12-25', p_amount: 99999 }); await both(0, 'ch_create', { p_kind: 'swim', p_target: 100, p_days: 3, p_start: '2026-12-25', p_amount: 1000 });
  await mk('A', { p_kind: 'run', p_target: 3000, p_days: 3, p_start: '2026-12-25', p_amount: 1000 }); say('code is 8 letters', /^[A-HJKMNP-Z2-9]{8}$/.test(codes.A.s), codes.A.s);
  say('cannot start alone', last(await both(0, 'ch_start', { p_code: 'A' })) === '最少要 2 个人');
  await both(1, 'ch_get', { p_code: 'A' }); say('wrong amount is not agreement', /改了/.test(last(await both(1, 'ch_join', { p_code: 'A', p_v: 1, p_amount: 500 }))));
  await both(1, 'ch_join', { p_code: 'A', p_v: 1, p_amount: 1000 }); await both(2, 'ch_join', { p_code: 'A', p_v: 1, p_amount: 1000 });
  say('only the creator can change terms', /只有开挑战/.test(last(await both(1, 'ch_edit', { p_code: 'A', p_kind: 'run', p_target: 1000, p_days: 3, p_start: '2026-12-25', p_amount: 1000 }))));
  await both(0, 'ch_edit', { p_code: 'A', p_kind: 'run', p_target: 2000, p_days: 4, p_start: '2026-12-25', p_amount: 1001 });
  say('changed terms: everyone has to agree again', last(await both(0, 'ch_start', { p_code: 'A' })) === '还有人没同意');
  await both(1, 'ch_join', { p_code: 'A', p_v: 2, p_amount: 1001 }); await both(2, 'ch_join', { p_code: 'A', p_v: 2, p_amount: 1001 }); await both(3, 'ch_join', { p_code: 'A', p_v: 2, p_amount: 1001 }); await both(0, 'ch_out', { p_code: 'A', p_seat: 4 }); say('removed person cannot come back with the same link', /不能加入/.test(last(await both(3, 'ch_join', { p_code: 'A', p_v: 2, p_amount: 1001 })))); await both(2, 'ch_out', { p_code: 'A' }); await both(3, 'ch_name', { p_name: '阿二' }); say('leaving by yourself: may come back', last(await both(2, 'ch_join', { p_code: 'A', p_v: 2, p_amount: 1001 })).people.length === 3); say('cannot rename to the name of a friend in there', /已经用这个名字/.test(last(await both(2, 'ch_name', { p_name: '阿二' })))); await both(3, 'ch_name', { p_name: '阿四' }); await both(1, 'ch_start', { p_code: 'A' });
  say('starts when all agreed', last(await both(0, 'ch_start', { p_code: 'A' })).state === 'live');
  say('terms are locked after the start', /不能改/.test(last(await both(0, 'ch_edit', { p_code: 'A', p_kind: 'run', p_target: 1000, p_days: 3, p_start: '2026-12-25', p_amount: 100 }))) && /不能取消/.test(last(await both(0, 'ch_cancel', { p_code: 'A' }))) && /不能离开/.test(last(await both(1, 'ch_out', { p_code: 'A' }))));
  say('outsider cannot see a running challenge', /不能再加入/.test(last(await both(3, 'ch_get', { p_code: 'A' }))));
  // 第 1 天：阿一用 GPS，阿二用别的 app（阿三确认），阿三没跑
  await both(0, 'ch_begin', { p_code: 'A', p_id: uid(1) }); say('time claimed before it passed: refused', /时间不对/.test(last(await both(0, 'ch_save', { p_id: uid(1), p_value: 2100, p_secs: 900 }))));
  t += 16 * 6e4; say('driving speed: refused', /太快/.test(last(await both(0, 'ch_save', { p_id: uid(1), p_value: 9000, p_secs: 900 }))));
  say('cannot save under someone else\'s run', /找不到/.test(last(await both(1, 'ch_save', { p_id: uid(1), p_value: 2100, p_secs: 900 }))));
  await both(0, 'ch_save', { p_id: uid(1), p_value: 1500, p_secs: 600 }); say('sent twice counts once', last(await both(0, 'ch_save', { p_id: uid(1), p_value: 1500, p_secs: 600 })).people[0].vals[0] === 1500);
  await both(0, 'ch_begin', { p_code: 'A', p_id: uid(2) }); t += 5 * 6e4; say('two runs in one day add up', last(await both(0, 'ch_save', { p_id: uid(2), p_value: 700, p_secs: 280 })).people[0].vals[0] === 2200);
  say('claim does not count yet', last(await both(1, 'ch_claim', { p_code: 'A', p_id: uid(3), p_value: 2500, p_secs: 1000, p_note: 'Strava' })).people[1].vals[0] === 0);
  say('cannot confirm your own', /别人确认/.test(last(await both(1, 'ch_confirm', { p_id: uid(3) })))); await both(3, 'ch_confirm', { p_id: uid(3) });
  t = Date.parse('2026-12-26T09:00:00+08:00'); say('after a confirm it counts', last(await both(2, 'ch_confirm', { p_id: uid(3) })).people[1].vals[0] === 2500);
  let g = last(await both(0, 'ch_get', { p_code: 'A' })); say('day 1: the one who missed pays the two who ran', g.over === 1 && g.people.map(p => p.net).join() === '126,125,-251', g.people.map(p => p.net).join());
  // 第 2 天没有人跑；半夜前跑完、半夜后才送到，算第 2 天
  t = Date.parse('2026-12-26T23:50:00+08:00'); await both(2, 'ch_begin', { p_code: 'A', p_id: uid(4) }); t = Date.parse('2026-12-27T00:03:00+08:00'); g = last(await both(2, 'ch_save', { p_id: uid(4), p_value: 1200, p_secs: 500 })); say('finished before midnight, sent after: counts for that day', g.people[2].vals.join() === '0,1200,0,0', g.people[2].vals.join());
  t = Date.parse('2026-12-27T00:05:00+08:00'); say('the day stays open for 10 minutes', last(await both(0, 'ch_get', { p_code: 'A' })).over === 1); t = Date.parse('2026-12-27T00:11:00+08:00'); g = last(await both(0, 'ch_get', { p_code: 'A' })); say('nobody finished day 2: nothing moves', g.over === 2 && g.people.map(p => p.net).join() === '126,125,-251');
  await both(2, 'ch_begin', { p_code: 'A', p_id: uid(5) }); t += 15 * 6e4; await both(2, 'ch_save', { p_id: uid(5), p_value: 2000, p_secs: 880 });
  t = Date.parse('2026-12-28T23:30:00+08:00'); await both(1, 'ch_claim', { p_code: 'A', p_id: uid(6), p_value: 5000, p_secs: 1700, p_note: '' }); t = Date.parse('2026-12-29T08:00:00+08:00'); g = last(await both(1, 'ch_get', { p_code: 'A' })); say('ended, one run still waits for a friend: not final', g.over === 4 && !g.final && g.pay.length > 0);
  say('no more proof after the end', /已经结束/.test(last(await both(0, 'ch_begin', { p_code: 'A', p_id: uid(7) })))); g = last(await both(0, 'ch_confirm', { p_id: uid(6) })); say('confirmed: final, adds up to 0', g.final && g.people.reduce((s, p) => s + p.net, 0) === 0, JSON.stringify(g.people.map(p => p.net)) + ' ' + JSON.stringify(g.pay));
  t = Date.parse('2027-01-02T09:00:00+08:00'); await mk('N', { p_kind: 'push', p_target: 20, p_days: 2, p_start: '2027-01-03', p_amount: 1000 }); await both(3, 'ch_name', { p_name: '阿二' }); await both(1, 'ch_join', { p_code: 'N', p_v: 1, p_amount: 1000 }); say('same name as someone in there: rename first', /先改名字/.test(last(await both(3, 'ch_join', { p_code: 'N', p_v: 1, p_amount: 1000 })))); await both(3, 'ch_name', { p_name: '阿四' }); say('after the rename: in', last(await both(3, 'ch_join', { p_code: 'N', p_v: 1, p_amount: 1000 })).people.length === 3);
  // 乱来：200 步随便按，两边每一步都要一样
  t = Date.parse('2027-01-02T12:00:00+08:00'); await mk('B', { p_kind: 'push', p_target: 40, p_days: 7, p_start: '2027-01-02', p_amount: 1000 }); for (const i of [1, 2, 3]) await both(i, 'ch_join', { p_code: 'B', p_v: 1, p_amount: 1000 }); await both(0, 'ch_start', { p_code: 'B' }); let nid = 100; const mine = [[], [], [], []];
  for (let k = 0; k < 200; k++) { const i = rnd(4), w = rnd(5); t += rnd(90) * 6e4; if (w < 2) { mine[i].push(uid(++nid)); await both(i, 'ch_begin', { p_code: 'B', p_id: uid(nid) }); } else if (w < 4 && mine[i].length) await both(i, 'ch_save', { p_id: mine[i][rnd(mine[i].length)], p_value: 1 + rnd(60), p_secs: 1 + rnd(90) }); else await both(i, 'ch_get', { p_code: 'B' }); }
  for (let i = 0; i < 4; i++) await both(i, 'ch_list', {}); say('SQL and fake server answered the same, ' + steps + ' steps', diff === 0, diff ? diff + ' differ' : '');

  // 检查过的漏洞，一个一个再试
  t = Date.parse('2027-03-01T17:59:00+08:00'); await mk('L', { p_kind: 'push', p_target: 20, p_days: 2, p_start: '2027-03-01', p_amount: 1000 }); await both(1, 'ch_join', { p_code: 'L', p_v: 1, p_amount: 1000 }); await both(3, 'ch_join', { p_code: 'L', p_v: 1, p_amount: 1000 });
  t = Date.parse('2027-03-01T18:00:00+08:00'); say('18:00 or later: cannot start today', /改成明天开始/.test(last(await both(0, 'ch_start', { p_code: 'L' })))); await both(0, 'ch_edit', { p_code: 'L', p_kind: 'push', p_target: 20, p_days: 2, p_start: '2027-03-02', p_amount: 1000 }); say('moved to tomorrow: everyone agrees again', /没同意/.test(last(await both(0, 'ch_start', { p_code: 'L' })))); await both(1, 'ch_join', { p_code: 'L', p_v: 2, p_amount: 1000 }); await both(3, 'ch_join', { p_code: 'L', p_v: 2, p_amount: 1000 }); say('then it starts, in the evening too', last(await both(0, 'ch_start', { p_code: 'L' })).state === 'live');
  t = Date.parse('2027-03-02T22:00:00+08:00'); await both(0, 'ch_begin', { p_code: 'L', p_id: uid(901) }); await both(1, 'ch_begin', { p_code: 'L', p_id: uid(902) }); t = Date.parse('2027-03-02T23:30:00+08:00'); g = last(await both(1, 'ch_save', { p_id: uid(902), p_value: 20, p_secs: 60 })); say('sent late on the same day: counts', g.people[1].vals.join() === '20,0'); t = Date.parse('2027-03-03T08:00:00+08:00'); say('done yesterday, sent this morning: refused, not counted for today', /太迟送到/.test(last(await both(0, 'ch_save', { p_id: uid(901), p_value: 20, p_secs: 60 }))) && last(await both(0, 'ch_get', { p_code: 'L' })).people[0].vals.join() === '0,0');
  for (const n of [903, 904, 905]) await both(0, 'ch_begin', { p_code: 'L', p_id: uid(n) }); t += 3e4; await both(0, 'ch_save', { p_id: uid(903), p_value: 10, p_secs: 30 }); say('two at the same time: only one counts', /同一段时间/.test(last(await both(0, 'ch_save', { p_id: uid(904), p_value: 10, p_secs: 30 })))); t += 2e3; await both(0, 'ch_begin', { p_code: 'L', p_id: uid(906) }); t += 3e4; say('one after the other: both count', last(await both(0, 'ch_save', { p_id: uid(906), p_value: 10, p_secs: 30 })).people[0].vals[1] === 20);
  let made = 0, stop = ''; for (let k = 0; k < 25; k++) { const r = await both(3, 'ch_create', { p_kind: 'push', p_target: 20, p_days: 2, p_start: '2027-03-09', p_amount: 1000 }); if (r.s.err) { stop = r.s.err; break; } made++; codes.Z = { s: r.s.data.code, f: r.b.data.code }; await both(3, 'ch_cancel', { p_code: 'Z' }); } say('20 new challenges a day, then no more', made === 20 && /明天再开/.test(stop), made); say('SQL and fake server still the same, ' + steps + ' steps', diff === 0);
  await pg.query('delete from auth.users where id = $1', [U[2]]); say('a login can be deleted, the friends keep their record', last(await both(0, 'ch_get', { p_code: 'A' })).people.length === 3); await pg.query('insert into auth.users values ($1)', [U[2]]);
  say('phones cannot use the number counter', (await pg.query("select has_sequence_privilege('anon', 'public.ch_challenges_id_seq', 'usage') or has_sequence_privilege('authenticated', 'public.ch_challenges_id_seq', 'usage,select') x")).rows[0].x === false);

  // 权限
  const q = (role, u, s) => asRole(role, u, async () => (await pg.query(s)).rows);
  await mk('P', { p_kind: 'push', p_target: 40, p_days: 7, p_start: '2027-03-20', p_amount: 1000 });
  say('not logged in: no reading, no calling', !!(await q('anon', '', 'select * from public.ch_challenges')).err && !!(await sql('', 'ch_list', {}, 'anon')).err);
  const cnt = async (u, tb) => (await q('authenticated', u, `select count(*)::int n from public.${tb}`)).data[0].n; say('people only read challenges they are in', (await cnt(U[2], 'ch_challenges')) === 2 && (await cnt(U[0], 'ch_challenges')) === 5 && (await cnt(U[1], 'ch_proofs')) > 0, [await cnt(U[2], 'ch_challenges'), await cnt(U[0], 'ch_challenges')].join());
  const X = '00000000-0000-4000-8000-000000000009'; await pg.query('insert into auth.users values ($1)', [X]); let see = 0; for (const tb of ['ch_people', 'ch_challenges', 'ch_members', 'ch_proofs']) see += await cnt(X, tb); say('a stranger reads nothing', see === 0, see);
  const wr = ["insert into public.ch_proofs (id, ch, uid, src, started_at, day, value, secs) values (gen_random_uuid(), 1, '" + U[0] + "', 'cam', now(), now()::date, 100, 100)", 'update public.ch_challenges set amount = 100', 'update public.ch_proofs set value = 999', 'delete from public.ch_proofs', 'update public.ch_members set amount = 100', "update public.ch_people set name = 'x'"]; let w = 0; for (const s of wr) if (/permission denied/.test((await q('authenticated', U[0], s)).err || '')) w++; say('phones cannot write any table directly', w === wr.length, w + '/' + wr.length);
  let inn = 0; const I = ["public.ch_state(1, '" + U[0] + "')", "public.ch_find('X')", "public.ch_live('X', '" + U[0] + "')", 'public.ch_now()', 'public.ch_me()']; for (const s of I) if (/permission denied/.test((await q('authenticated', X, 'select ' + s)).err || '')) inn++; say('inside functions cannot be called from a phone', inn === I.length, inn + '/' + I.length);
  await pg.close(); console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message, e.position || '', e.where || ''); process.exit(1); });
