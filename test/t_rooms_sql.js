// 🏠 docs/audit_rooms_draft.sql（第一段）和 docs/audit_rooms2_draft.sql（第二段）：旧版和新版 app 都照旧能玩，新的规矩有守住，退得回去。PGLITE=<package> node test/t_rooms_sql.js。不碰真的数据库
const fs = require('fs'), path = require('path'); let bad = 0; const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : JSON.stringify(x)); };
if (!process.env.PGLITE) { console.log('SKIP：没有给 PGLITE'); process.exit(0); }
const rd = f => fs.readFileSync(path.join(__dirname, '../docs', f), 'utf8').replace(/\r\n/g, '\n'), undo = f => rd(f).match(/\/\* UNDO-BEGIN\n([\s\S]*?)UNDO-END/)[1];
const ONE = 'audit_rooms_draft.sql', TWO = 'audit_rooms2_draft.sql';
// 旧的函数只是照样子做的假的：真的内容不在 repo。shape = 回传的样子有几种，每种都要包得起来
const PRE = shape => `
  do $$ begin create role anon; create role authenticated; exception when duplicate_object then null; end $$;
  create table public.ndg_rooms (code text primary key, state ${shape ? 'json' : 'jsonb'}, ver int, updated_at timestamptz default now());
  create table public.ndg_players (code text${shape ? ' references public.ndg_rooms on delete cascade' : ''}, pid text, name text, primary key (code, pid));
  alter table ndg_rooms enable row level security; alter table ndg_players enable row level security;
  create policy "all ok" on ndg_rooms for all to anon, authenticated using (true) with check (true); create policy "all ok" on ndg_players for all to anon, authenticated using (true) with check (true);
  grant select, insert, update, delete on ndg_rooms, ndg_players to anon, authenticated; create publication supabase_realtime for table ndg_rooms, ndg_players;
  create function party_super(pw text) returns boolean language ${shape ? 'sql stable' : 'plpgsql'} security definer set search_path = public as $$ ${shape ? "select pw in ('right', 'tok-0123456789012345678901234567')" : "begin return pw in ('right', 'tok-0123456789012345678901234567'); end"} $$;
  create table cfg (k text primary key, v jsonb); create table fb (id int primary key, d boolean); insert into fb values (1, false);
  create function party_admin_set(pw text, key text, val jsonb) returns boolean language plpgsql security definer set search_path = public as $$ begin if not party_super(pw) then return false; end if; insert into cfg values (key, val) on conflict (k) do update set v = excluded.v; return true; end $$;
  create function party_feedback_done(pw text, fid int, d boolean) returns void language plpgsql security definer set search_path = public as $$ begin if party_super(pw) then update fb set d = party_feedback_done.d where id = fid; end if; end $$;
  create function party_feedback_list(pw text) returns ${shape ? 'table (id int, d boolean)' : 'setof fb'} language sql stable security definer set search_path = public as $$ select id, d from fb where party_super(pw) $$;
  create function jk_login(p_name text, p_pw text) returns ${shape ? 'json' : 'jsonb'} language plpgsql security definer set search_path = public as $$ begin if p_pw <> 'pw' then raise exception '名字或密码不对'; end if; return json_build_object('id', 'old-' || p_name, 'name', p_name, 'token', 't'); end $$;`;
(async () => {
  const { PGlite } = await import('file:///' + path.join(process.env.PGLITE, 'dist/index.js').replace(/\\/g, '/'));
  for (const shape of [0, 1]) {
    const pg = new PGlite(); await pg.exec(PRE(shape)); const tag = shape ? '（另一种样子）' : ''; const ok = (t, c, x) => say(t + tag, c, x);
    const own = async (s, a) => (await pg.query(s, a)).rows, call = (s, a, ip, h) => pg.transaction(async t => { // 一次请求 = 一个 transaction，跟真的 PostgREST 一样：报错就全部退回
      await t.query("select set_config('request.headers', $1, true)", [JSON.stringify({ 'cf-connecting-ip': ip || '1.1.1.1', ...h })]); await t.exec('set local role anon'); return (await t.query(s, a)).rows; }).catch(e => 'ERR ' + e.message);
    // 一台手机：neo = 新版 app（会写明哪间房、我是谁）。每一步就是 app 真的会送的那一句
    const phone = (pid, neo) => { const h = c => (neo ? { 'x-room': c, 'x-pid': pid } : {}), q = (c, s, a) => call(s, a, '2.2.2.2', h(c)), st = (c, n) => JSON.stringify({ v: 4, code: c, hostId: pid, players: [{ id: pid, name: 'n' }], n: n || 0 }); return {
      make: c => q(c, 'insert into ndg_rooms (code, state, ver) values ($1, $2, 1)', [c, st(c)]), see: c => q(c, 'select state, ver from ndg_rooms where code = $1', [c]), all: () => q('ABCD', 'select code from ndg_rooms'), names: c => q(c, 'select pid, name from ndg_players where code = $1', [c]), allNames: () => q('ABCD', 'select code from ndg_players'),
      join: c => q(c, 'insert into ndg_players (code, pid, name) values ($1, $2, $3) on conflict (code, pid) do update set name = excluded.name', [c, pid, 'n']), save: (c, base, state) => q(c, 'update ndg_rooms set state = $1, ver = $2, updated_at = now() where code = $3 and ver = $4 returning ver', [state || JSON.stringify({ hostId: 'aaaa', players: [], t: base }), base + 1, c, base]),
      out: (c, p) => q(c, 'delete from ndg_players where code = $1 and pid = $2', [c, p || pid]), clear: c => q(c, 'delete from ndg_players where code = $1', [c]), close: c => q(c, 'delete from ndg_rooms where code = $1', [c]) }; };
    const has = async c => (await own('select 1 from ndg_rooms where code = $1', [c])).length === 1, seats = async c => (await own('select pid from ndg_players where code = $1 order by pid', [c])).map(r => r.pid).join();
    const night = async (nm, neoA, neoB, c) => { const a = phone('aaaa', neoA), b = phone('bbbb', neoB), r = []; const e = async (x, f) => { const v = await x; r.push(f(v) ? 1 : v); };
      await e(a.make(c), v => Array.isArray(v)); await e(a.make(c), v => /duplicate/.test(v)); await e(a.see(c), v => v.length === 1); await e(a.join(c), Array.isArray); await e(b.see(c), v => v.length === 1); await e(b.join(c), Array.isArray); await e(b.join(c), Array.isArray); await e(b.names(c), v => v.length === 2);
      await e(a.save(c, 1), v => v[0].ver === 2); await e(b.save(c, 2), v => v[0].ver === 3); await e(a.save(c, 2), v => v.length === 0); await e(b.out(c), Array.isArray); r.push(await seats(c) === 'aaaa' ? 1 : 'left'); await b.join(c); await e(a.out(c, 'bbbb'), Array.isArray); r.push(await seats(c) === 'aaaa' ? 1 : 'kick'); await e(a.clear(c), Array.isArray); await e(a.close(c), Array.isArray); r.push(!(await has(c)) ? 1 : 'close');
      ok(nm + '：开房、进房、出手、离开、请出去、关房间都照旧', r.every(x => x === 1), r); };
    const hall = async (nm, neo) => { const a = phone('hhhh', neo); await own("delete from ndg_rooms where code = 'HALL'"); const r = [await a.make('HALL'), await a.join('HALL'), await a.save('HALL', 1)]; await own("update ndg_rooms set state = '{\"v\":1}' where code = 'HALL'"); const b = phone('iiii', neo), v = (await b.see('HALL'))[0].ver; r.push(await b.save('HALL', v)); ok(nm + '：大厅不在或太旧，第一个进来的人重新开', r.every(x => typeof x !== 'string') && r[3].length === 1, r); await a.close('HALL'); ok(nm + '：大厅关不掉', await has('HALL')); };

    // ── 第一段 ──
    await night('还没跑 SQL，新版 app', 1, 1, 'PREN'); await own("insert into ndg_rooms values ('LIVE', '{\"players\":[]}', 7), ('BUSY', '{\"players\":[]}', 3)"); const b0 = JSON.stringify(await own('select * from ndg_rooms order by code')); const fns = () => own("select proname, pronamespace::regnamespace::text s, md5(prosrc) m from pg_proc where proname ~ '^(jk_|party_)' order by 1, 2"), f0 = JSON.stringify(await fns());
    await pg.exec(rd(ONE)); ok('第一段跑完，房间一行都没变', b0 === JSON.stringify(await own('select * from ndg_rooms order by code')));
    await night('第一段之后，旧版 app', 0, 0, 'OLDA'); await night('第一段之后，新版 app', 1, 1, 'NEWA'); await night('第一段之后，新版房主 + 旧版朋友', 1, 0, 'MIXA'); await hall('旧版 app', 0); await hall('新版 app', 1);
    const s = phone('ssss', 0); for (const c of ['LIVE', 'BUSY']) await s.join(c);
    let r = [await call('delete from ndg_rooms'), await call('delete from ndg_players'), await call('update ndg_rooms set ver = ver + 1'), await call("update ndg_players set name = 'x'")]; ok('一次只能动一间房', r.every(x => /一次只能动一间房/.test(x)) && await has('LIVE') && await has('BUSY'), r);
    r = [await s.save('LIVE', 7, '[]'), await s.save('LIVE', 7, '{"players":1}'), await s.save('LIVE', 7, JSON.stringify({ players: [], x: 'y'.repeat(1100000) })), await call("update ndg_rooms set ver = 99999 where code = 'LIVE'"), await call("insert into ndg_rooms values ('a b', '{\"players\":[]}', 1)"), await call("insert into ndg_players values ('NONE', 'zzzz', 'z')"), await call("insert into ndg_players values ('LIVE', 'z z', 'z')")]; ok('样子不对、没有的房间：不收', r.every(x => /^ERR .*样子不对/.test(x)), r);
    await own('delete from ndg_players'); ok('SQL 编辑器整理很多间照旧可以', true);

    // ── 次数 ──
    const sup = (pw, ip, h) => call('select party_super($1) r', [pw], ip, h).then(x => (typeof x === 'string' ? x : x[0].r)), log = (pw, ip) => call("select to_jsonb(jk_login('ming', $1)) ->> 'id' r", [pw], ip).then(x => (typeof x === 'string' ? x : x[0].r)), many = async (n, f) => { let l; for (let i = 0; i < n; i++) l = await f(); return l; }, stop = x => /试太多次/.test(x);
    r = await sup('right', '9.9.9.1'); ok('超级密码：对的对、错的错', r === true && await sup('no', '9.9.9.2') === false, r); ok('读得到是哪个网络', (await own('select last_value::int v from jk_guard.ip_from'))[0].v === 1);
    ok('试 20 次之后要等，这时候打对也不讲', await many(19, () => sup('no', '9.9.9.2')) === false && stop(await sup('no', '9.9.9.2')) && stop(await sup('right', '9.9.9.2')));
    ok('别的网络不受影响', await sup('right', '9.9.9.3') === true); ok('登入钥匙不算次数', await sup('tok-0123456789012345678901234567', '9.9.9.2') === true);
    ok('打对过的网络：朋友一直打错，他还是进得去', await many(100, () => sup('no', '9.9.9.1')) === false && await sup('right', '9.9.9.1') === true); ok('可是也有上限', stop(await many(105, () => sup('no', '9.9.9.1'))));
    ok('打对很多次不会被算', await many(60, () => sup('right', '9.9.9.4')) === true);
    const set = (pw, ip) => call("select party_admin_set($1, 'hidden', '[1]') r", [pw], ip), list = (pw, ip) => call('select * from party_feedback_list($1)', [pw], ip), dn = (pw, ip) => call('select party_feedback_done($1, 1, true)', [pw], ip);
    ok('管理的三个函数照旧', (await set('right', '9.9.9.5'))[0].r === true && (await list('right', '9.9.9.5')).length === 1 && Array.isArray(await dn('right', '9.9.9.5')) && (await own('select d from fb'))[0].d === true && (await set('no', '9.9.9.6'))[0].r === false && (await list('no', '9.9.9.6')).length === 0);
    await many(18, () => list('no', '9.9.9.6')); ok('从哪个函数试都算在一起', stop(await set('no', '9.9.9.6')) && stop(await dn('no', '9.9.9.6')) && stop(await sup('no', '9.9.9.6')));
    ok('旧户口：对的照旧，错的讲原来那句', await log('pw', '9.9.8.1') === 'old-ming' && await log('x', '9.9.8.1') === 'ERR 名字或密码不对'); ok('报错退回，次数还是记着', stop(await many(39, () => log('x', '9.9.8.1'))) && stop(await log('pw', '9.9.8.1')) && await log('pw', '9.9.8.2') === 'old-ming');
    ok('读不到网络：不限制，不会锁到全部人', await many(50, () => sup('no', '', { 'cf-connecting-ip': '' })) === false); ok('手机碰不到里面的东西', /permission denied/.test(await call("select jk_guard.party_super('right')")) && /permission denied/.test(await call('select * from jk_guard.ok')));
    await own("do $$ declare x record; begin for x in select sequencename n from pg_sequences where schemaname = 'jk_guard' and sequencename ~ '^(login|super)' and last_value > 1 loop perform setval('jk_guard.' || x.n, (select last_value from pg_sequences where schemaname = 'jk_guard' and sequencename = x.n) - 1000); end loop; end $$"); ok('过了 10 分钟又可以', await sup('right', '9.9.9.2') === true && await log('pw', '9.9.8.1') === 'old-ming');

    // ── 第二段 ──
    let e = ''; try { await pg.exec(rd(TWO)); } catch (x) { e = x.message; } await pg.exec('rollback'); ok('还有旧版 app 在用：第二段自己停下来', /还有旧版/.test(e) && (await own('select count(*)::int n from pg_policies'))[0].n === 2, e);
    await own("select setval('jk_guard.old_app', extract(epoch from now() - interval '2 days')::bigint)"); await pg.exec(rd(TWO)); await night('第二段之后，新版 app', 1, 1, 'NEWB'); await hall('第二段之后，新版 app', 1);
    const a = phone('aaaa', 1), x = phone('ssss', 1), o = phone('ssss', 0); await a.make('MINE'); await a.join('MINE'); await a.save('MINE', 1);
    r = [await o.all(), await o.allNames(), await o.see('MINE'), await x.all(), await x.allNames()]; ok('没写明房间就什么都看不到，也列不出全部房间', r.every(v => v.length === 0), r);
    r = [await x.save('MINE', 2), await call("update ndg_rooms set state = '{\"players\":[]}', ver = 3 where code = 'MINE' returning ver", [], '', { 'x-room': 'LIVE', 'x-pid': 'aaaa' })]; await x.close('MINE'); await x.clear('MINE'); await x.out('MINE', 'aaaa'); await o.close('MINE'); await o.clear('MINE'); ok('不在里面的人改不到、关不掉、请不走别人', r.every(v => v.length === 0) && await has('MINE') && await seats('MINE') === 'aaaa' && (await own("select ver from ndg_rooms where code = 'MINE'"))[0].ver === 2, r);
    r = await call("insert into ndg_players values ('MINE', 'cccc', 'c')", [], '', { 'x-room': 'MINE', 'x-pid': 'ssss' }); ok('不可以帮别人报名', /row-level security/.test(r), r); await x.join('MINE'); r = await x.save('MINE', 2); await x.close('MINE'); await x.out('MINE', 'aaaa'); ok('进来的朋友可以出手，可是关不掉、请不走别人', r.length === 1 && await has('MINE') && await seats('MINE') === 'aaaa,ssss', r); ok('数据库不再广播房间', (await own('select 1 from pg_publication_tables')).length === 0);

    // ── 退回 ──
    e = ''; try { await pg.exec(undo(ONE)); } catch (x) { e = x.message; } await pg.exec('rollback'); ok('第二段还在，第一段不给退', /先退回第二段/.test(e), e);
    await pg.exec(undo(TWO)); await night('退回第二段，旧版 app', 0, 0, 'OLDC'); ok('原来的规矩和广播都回来', (await own("select 1 from pg_policies where policyname = 'all ok'")).length === 2 && (await own('select 1 from pg_publication_tables')).length === 2);
    await pg.exec(undo(ONE)); ok('退回第一段，函数跟原来一模一样', f0 === JSON.stringify(await fns()) && (await own("select 1 from pg_namespace where nspname = 'jk_guard'")).length === 0); await night('全部退回，旧版 app', 0, 0, 'OLDD'); ok('退回后登入照旧', await sup('right') === true && await log('pw') === 'old-ming'); await pg.close();
  }
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message, e.stack); process.exit(1); });
