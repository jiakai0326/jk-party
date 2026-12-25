// 👤 账号的 SQL 草稿：真的跑得动吗、冒充 / 偷成绩 / 改别人的挡得住吗、跟挑战那份会不会撞。
// 用装在记忆体里的 Postgres：PGLITE=<解开的 package 文件夹> node test/t_social_sql.js。没有就跳过。不碰真的数据库。同一套攻击跑两次：只有账号的草稿、跟挑战拼在一起的 docs/social_all.sql。
const fs = require('fs'), path = require('path');
let bad = 0, tag = ''; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + tag + t, ok ? '' : JSON.stringify(x)); };
if (!process.env.PGLITE) { console.log('SKIP：没有给 PGLITE'); process.exit(0); }
const rd = f => fs.readFileSync(path.join(__dirname, '../docs', f), 'utf8');
const U = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
(async () => {
  const { PGlite } = await import('file:///' + path.join(process.env.PGLITE, 'dist/index.js').replace(/\\/g, '/'));
  const fresh = async () => { const pg = new PGlite(); await pg.exec(`create schema auth; create schema extensions; create table auth.users (id uuid primary key); create role anon; create role authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$; grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on sequences to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;`);
    await pg.exec(rd('stats_sql_draft.sql')); await pg.exec(rd('match_sql_draft.sql')); // 已经在线上的两份
    await pg.exec(`create table jk_fake (id uuid default gen_random_uuid(), name text, pw text, token text); alter table jk_fake enable row level security; revoke all on jk_fake from anon, authenticated;
      create function jk_login(p_name text, p_pw text) returns json language plpgsql security definer set search_path = public as $$ declare r jk_fake; begin select * into r from jk_fake where name = p_name and pw = p_pw; if not found then raise exception '名字或密码不对'; end if; return json_build_object('id', r.id, 'name', r.name, 'token', r.token); end $$;
      create function party_super(pw text) returns boolean language sql security definer set search_path = public as $$ select pw = 'super' $$;
      insert into jk_fake (name, pw, token) values ('Jenson', 'old1', 'tokJ'), ('Wai Hao', 'old2', 'tokW');`); return pg; }; // 旧户口的表：假的，只有「用 jk_login 会回 id / name / token」是照 app 现在的用法
  const run = async draft => {
  const pg = await fresh(), snap = async () => JSON.stringify((await pg.query(`select c.oid::regclass::text n, coalesce(c.relacl::text, '') || c.relrowsecurity a from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname in ('public', 'auth') and c.relname !~ '^(pp|ch)_' union all select p.oid::regprocedure::text, coalesce(p.proacl::text, '') || md5(p.prosrc) from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname in ('public', 'auth') and p.proname !~ '^(pp|ch)_' order by 1`)).rows);
  const st = (pid, name, game, rank, k) => pg.query('select party_stat_add($1,$2,$3,$4,$5)', [pid, name, game, rank, k]), mt = (pid, name, sc, k) => pg.query("select party_match_add($1,$2,'hook',$3,'{\"hit\":2}',$4)", [pid, name, sc, k]);
  const J = (await pg.query("select id::text from jk_fake where name = 'Jenson'")).rows[0].id;
  for (let i = 0; i < 5; i++) await st('aaaa1111', '小明', 'tug', 1, 'k' + i); await st('bbbb2222', '小明电脑', 'tug', 2, 'kb'); await st(J, 'Jenson', 'uno', 1, 'kj'); await mt('aaaa1111', '小明', 8, 'm1'); await mt('bbbb2222', '小明电脑', 6, 'm2');
  const raw = async () => JSON.stringify((await pg.query('select * from party_stats order by pid, game')).rows), before = await snap(), rows0 = await raw();
  await pg.exec(draft); say('the draft runs from start to end', true); say('nothing that exists today was changed', before === await snap()); say('old results: not one row changed', rows0 === await raw());
  let e2 = ''; try { await pg.exec(draft); } catch (e) { e2 = e.message; } await pg.exec('rollback'); say('running it twice stops, breaks nothing', /already exists/.test(e2) && rows0 === await raw(), e2);
  const as = async (role, u, f) => { await pg.exec(`select set_config('request.uid', '${u || ''}', false); set role ${role};`); try { return { d: await f() }; } catch (e) { return { err: e.message }; } finally { await pg.exec('reset role'); } };
  const fn = (n, f, a = {}, role = 'authenticated') => as(role, n ? U(n) : '', async () => { const k = Object.keys(a); return (await pg.query(`select public.${f}(${k.map((x, i) => `${x} => $${i + 1}`).join(', ')}) r`, k.map(x => a[x]))).rows[0].r; }), q = (n, s, role = 'authenticated') => as(role, n ? U(n) : '', async () => (await pg.query(s)).rows);
  // 平常的路
  say('first time: no profile yet', (await fn(1, 'pp_me')).d === null); let r = await fn(1, 'pp_start', { p_name: ' 小明 ', p_ch: '🦊', p_cv: 2, p_pid: 'aaaa1111' });
  say('first login keeps the number of this phone', r.d && r.d.pid === 'aaaa1111' && r.d.name === '小明' && !r.d.taken, r); say('pressing twice changes nothing', (await fn(1, 'pp_start', { p_name: '别的', p_pid: 'cccc3333' })).d.name === '小明');
  r = await fn(1, 'pp_link', { p_pid: 'bbbb2222' }); say('second phone: main number stays, its old results are added', r.d.pid === 'aaaa1111' && r.d.phones === 2, r);
  const B = (await q(0, "select * from public.pp_stat_board('tug')", 'anon')).d; say('board: one line with both added up', B.length === 1 && B[0].plays === 6 && B[0].wins === 5 && B[0].pts === 17 && B[0].name === '小明' && B[0].pid === 'aaaa1111', B);
  const M = (await q(0, "select * from public.pp_match_board('hook')", 'anon')).d; say('match board: added up', M.length === 1 && +M[0].n === 2 && +M[0].rating === 7 && M[0].d.hit === 4, M);
  await st('zzzz9999', '没登入', 'tug', 3, 'kz'); say('people without an account are still on the board', (await q(0, 'select * from public.pp_stat_board()', 'anon')).d.some(x => x.pid === 'zzzz9999' && x.name === '没登入'));
  // 偷成绩
  r = await fn(2, 'pp_start', { p_name: '坏人', p_pid: 'aaaa1111' }); say('a taken phone number: refused, gets a new one', r.d.taken === true && r.d.pid !== 'aaaa1111' && /^p[0-9a-f]{32}$/.test(r.d.pid), r); say('... same with pp_link', (await fn(2, 'pp_link', { p_pid: 'bbbb2222' })).d.taken === true);
  r = await fn(2, 'pp_link', { p_pid: J }); say('old account number without password: ignored', r.d.phones === 0 && !(await pg.query('select 1 from pp_pids where pid = $1', [J])).rows.length, r); r = await fn(3, 'pp_start', { p_name: '坏人三', p_pid: J }); say('... also at first login', r.d.pid !== J, r);
  say('old account, wrong password: refused', /名字或密码不对/.test((await fn(2, 'pp_link_old', { p_name: 'Jenson', p_pw: 'x' })).err)); say('old account, a made-up key: asks for the password', (await fn(2, 'pp_link_old', { p_token: 'tokJ' })).d.need_pw === true);
  r = await fn(4, 'pp_start', { p_name: 'Jenson', p_pid: 'dddd4444' }); r = await fn(4, 'pp_link_old', { p_name: 'Jenson', p_pw: 'old1' }); say('old account, right password: main number = old one, key comes back', r.d.pid === J && r.d.old.token === 'tokJ' && r.d.old.id === J, r);
  say('nobody else gets the same old account, even with the password', /别的 email/.test((await fn(2, 'pp_link_old', { p_name: 'Jenson', p_pw: 'old1' })).err)); say('one old account per person', /另一个旧户口/.test((await fn(4, 'pp_link_old', { p_name: 'Wai Hao', p_pw: 'old2' })).err)); say('... and a failed try leaves nothing behind', (await pg.query("select count(*)::int n from pp_pids where how = 'old'")).rows[0].n === 1);
  say("the old key is only in the owner's answer", !JSON.stringify([(await fn(2, 'pp_me')).d, (await fn(1, 'pp_me')).d]).includes('tokJ'));
  for (let i = 0; i < 8; i++) r = await fn(2, 'pp_link', { p_pid: 'grab' + i }); say('at most 6 phones per person', r.d.full === true && r.d.phones === 6, r);
  // 冒充：名字
  for (const [t, nm] of [['same', '小明'], ['spaces', '小 明'], ['capital letters', 'JENSON'], ['invisible letter', 'Jen\u200bson'], ['wide space', 'Jen\u3000son'], ['hangul filler', 'Jenson\u3164'], ['right-to-left mark', '\u202eJenson']]) say('taking a name: ' + t, /有人用了/.test((await fn(2, 'pp_save', { p_name: nm })).err || ''), nm);
  say('new account with a taken name: refused, nothing left', /有人用了/.test((await fn(5, 'pp_start', { p_name: 'jenson' })).err) && (await fn(5, 'pp_me')).d === null); say('empty / invisible name: refused', /先写/.test((await fn(5, 'pp_start', { p_name: '\u200b \u3164' })).err)); say('bad character text: refused', !!(await fn(2, 'pp_save', { p_ch: '"><img>' })).err);
  r = await fn(2, 'pp_save', { p_name: '阿坏', p_ch: '🐼', p_cv: 1 }); say('changing my own works and only mine', r.d.name === '阿坏' && (await fn(1, 'pp_me')).d.name === '小明' && (await fn(1, 'pp_me')).d.ch === '🦊', r);
  // 直接碰表 / 没登入
  for (const s of ["update public.pp_people set name = 'x'", "insert into public.pp_people (id, name) values (gen_random_uuid(), 'x')", 'delete from public.pp_people', "update public.pp_pids set uid = '" + U(2) + "'", "insert into public.pp_pids values ('eeee5555', '" + U(2) + "', 'phone')", 'select * from public.pp_pids', 'select * from public.pp_old', 'truncate public.pp_people cascade']) for (const role of ['authenticated', 'anon']) say(`${role}: ${s.slice(0, 44)}`, /permission denied/.test((await q(2, s, role)).err || ''));
  say('only my own row can be read', (await q(2, 'select name from public.pp_people')).d.map(x => x.name).join() === '阿坏'); say('not logged in: no rows at all', /permission denied/.test((await q(0, 'select * from public.pp_people', 'anon')).err));
  for (const f of ['pp_me()', "pp_start('x')", "pp_save('x')", "pp_link('eeee5555')", "pp_link_old('Jenson','old1')"]) say('not logged in: ' + f, /permission denied/.test((await q(0, 'select public.' + f, 'anon')).err || '')); say('logged in without a number: refused', /要先登入/.test((await q(0, 'select public.pp_me()')).err));
  for (const f of ["pp_view('" + U(4) + "')", "pp_old_by_token('tokJ')", 'pp_uid()', "pp_clean('x')"]) say('inside function: ' + f.slice(0, 20), /permission denied/.test((await q(2, 'select public.' + f)).err || ''));
  // 超级管理拿回来
  say('admin tool needs the password', /密码不对/.test((await fn(2, 'pp_admin_free', { pw: 'x', p_pid: 'aaaa1111' })).err)); say('... null is not a password', /密码不对/.test((await fn(2, 'pp_admin_free', { pw: null, p_pid: 'aaaa1111' })).err)); r = await fn(0, 'pp_admin_free', { pw: 'super', p_pid: 'grab0' }, 'anon'); say('a grabbed number can be taken back', r.d === '阿坏', r); say('... and the real owner gets it', (await fn(4, 'pp_link', { p_pid: 'grab0' })).d.phones === 2);
  r = await fn(0, 'pp_admin_free', { pw: 'super', p_pid: 'aaaa1111' }, 'anon'); r = await fn(1, 'pp_me'); say('taking away a main number gives him a new one', r.d && r.d.pid !== 'aaaa1111' && r.d.pid.length === 33, r); say('all this time the old results did not change', JSON.stringify((await pg.query("select * from party_stats where pid <> 'zzzz9999' order by pid, game")).rows) === rows0);
  const defs = (await pg.query("select p.proname from pg_proc p where proname like 'pp\\_%' and prosecdef and (proconfig is null or not proconfig::text like '%search_path%')")).rows; say('every definer function has a fixed search_path', !defs.length, defs);
  // 看得懂钥匙之后（真的跑之前要补的那一行）
  await pg.exec("create or replace function public.pp_old_by_token(p_token text) returns jsonb language sql stable set search_path = '' as $$ select jsonb_build_object('id', id, 'name', name, 'token', token) from public.jk_fake where token = p_token $$"); await fn(6, 'pp_start', { p_name: 'Wai Hao' }); r = await fn(6, 'pp_link_old', { p_token: 'tokW' }); say('with the key looked up: linked without a password', r.d.old && r.d.old.name === 'Wai Hao', r); say('... a wrong key still asks for the password', (await fn(3, 'pp_link_old', { p_token: 'nope' })).d.need_pw === true);
  if (!tag) return;
  // 两份共用一张名字表：挑战那边也不能冒充
  say('one name table only', (await pg.query("select count(*)::int n from pg_class where relname in ('pp_people', 'ch_people') and relkind = 'r'")).rows[0].n === 1);
  const day = (await pg.query('select (public.ch_day(now()) + 2)::text d')).rows[0].d, mk = await fn(4, 'ch_create', { p_kind: 'push', p_target: 20, p_days: 3, p_start: day, p_amount: 500 }); say('the account name is the name in the challenge', mk.d && mk.d.people[0].name === 'Jenson', mk);
  say('ch_name: a taken name is refused', /有人用了/.test((await fn(2, 'ch_name', { p_name: 'jen\u200bson' })).err || '')); say('ch_name: nobody without a login', /permission denied/.test((await q(0, "select public.ch_name('x')", 'anon')).err || ''));
  const jn = await fn(2, 'ch_join', { p_code: mk.d.code, p_v: 1, p_amount: 500 }); say('a friend joins', jn.d && jn.d.people.length === 2, jn); const see = (await q(2, 'select id, name from public.pp_people order by name')).d; say('he reads names of people in his challenge, nobody else', see.length === 2 && !see.some(x => x.name === '小明'), see);
  for (const s of ['select pid from public.pp_people', 'select * from public.pp_people', "update public.pp_people set name = 'x'", 'select * from public.pp_old']) say('still locked: ' + s.slice(0, 40), /permission denied/.test((await q(2, s)).err || ''));
  // 先从挑战登记名字、后来才接成绩的人
  say('named by the challenge first: fine', (await fn(7, 'ch_name', { p_name: '阿七' })).d === '阿七'); r = await fn(7, 'pp_start', { p_name: '阿七', p_pid: 'gggg7777' }); say('... then his phone number is linked as usual', r.d && r.d.pid === 'gggg7777', r);
  };
  await run(rd('social_sql_draft.sql')); tag = '[all] '; const all = rd('social_all.sql'); say('docs/social_all.sql is up to date (node test/mk_social_all.js)', all.replace(/\r/g, '') === require('./mk_social_all')()); await run(all);
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL t_social_sql', String(e.stack || e).slice(0, 900)); process.exit(1); });
