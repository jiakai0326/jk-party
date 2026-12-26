// 🏃 运动记录的 SQL 草稿（docs/sport_sql_draft.sql）：跑得动吗、挑战的钱有没有算对、重送、半夜、不能改别人的、退回得了吗、跟假服务器（db.sport）一样吗。
// 用装在记忆体里的 Postgres：PGLITE=<解开的 package 文件夹> node test/t_sport_sql.js。没有就跳过。不碰真的数据库。两台手机真的同一秒存：test/t_sport_race.js
const fs = require('fs'), path = require('path'), mkFake = require('./fake_chal'), R = require('../src/sport_rule.js');
let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : x); };
if (!process.env.PGLITE) { console.log('SKIP：没有给 PGLITE'); process.exit(0); }
const doc = f => fs.readFileSync(path.join(__dirname, '../docs', f), 'utf8').replace(/\r\n/g, '\n'), U = [1, 2, 3].map(i => '00000000-0000-4000-8000-' + String(i).padStart(12, '0'));
const undo = () => doc('sport_sql_draft.sql').split('-- UNDO-BEGIN\n')[1].split('-- UNDO-END')[0].replace(/^-- ?/gm, '');
async function fresh(PGlite, more = true) {
  const pg = new PGlite();
  await pg.exec(`create schema auth; create table auth.users (id uuid primary key); create role anon; create role authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on sequences to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated; create schema extensions;`);
  for (const f of ['stats_sql_draft.sql', 'match_sql_draft.sql', 'social_all.sql', ...(more ? ['chal_more_draft.sql'] : [])]) await pg.exec(doc(f));
  await pg.exec(`create or replace function public.ch_now() returns timestamptz language sql stable set search_path = '' as $$ select current_setting('test.now')::timestamptz $$;`);
  for (const u of U) await pg.query('insert into auth.users values ($1)', [u]);
  const q = async s => (await pg.query(s)).rows;
  return { pg, q, all: async () => JSON.stringify([ // 数据库长什么样：函数、权限、表、限制、索引、policy
    await q("select p.proname, pg_get_functiondef(p.oid) d, p.proacl::text a from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1, 2"),
    await q("select conrelid::regclass::text t, conname, pg_get_constraintdef(oid) d from pg_constraint where connamespace = 'public'::regnamespace and contype <> 'n' order by 1, 2"),
    await q("select table_name, column_name, data_type, is_nullable from information_schema.columns where table_schema = 'public' order by 1, 2"),
    await q("select indexdef from pg_indexes where schemaname = 'public' order by 1"), await q("select tablename, policyname, qual from pg_policies order by 1, 2"),
    await q("select relname, relrowsecurity, relacl::text from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1")]) };
}
(async () => {
  const { PGlite } = await import('file:///' + path.join(process.env.PGLITE, 'dist/index.js').replace(/\\/g, '/')), D = await fresh(PGlite), { pg, q } = D, fake = mkFake(); fake.db.uniq = true; fake.db.more = true;
  for (const u of U) fake.auth('signUp', { email: u.slice(-2) + '@t.test', password: 'secret1' });
  let t = Date.parse('2026-12-25T10:00:00+08:00'), nid = 0; const codes = {}, id = () => 'aaaaaaaa-0000-4000-8000-' + String(++nid).padStart(12, '0'), day = n => new Date(t + 288e5 + (n || 0) * 864e5).toISOString().slice(0, 10);
  const sql = async (u, fn, a, role = 'authenticated') => {
    await pg.exec(`select set_config('request.uid', '${u || ''}', false), set_config('test.now', '${new Date(t).toISOString()}', false); set role ${role};`);
    try { const k = Object.keys(a); return { data: (await pg.query(`select public.${fn}(${k.map((x, i) => `${x} => $${i + 1}`).join(', ')}) r`, k.map(x => a[x]))).rows[0].r }; } catch (e) { return { err: e.message }; } finally { await pg.exec('reset role'); }
  };
  const name = Object.create(null), norm = o => JSON.stringify(o, (k, v) => (k === 'code' ? 0 : k === 'chs' ? v.map(c => name[c] || c) : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
  let diff = 0, steps = 0;
  const both = async (i, fn, a = {}) => {
    fake.clock.fix = t; const c = a.p_code && codes[a.p_code], b = fake.rpc(fn, { ...a, ...(c ? { p_code: c.f } : {}) }, 'ch-' + U[i]), s = await sql(U[i], fn, { ...a, ...(c ? { p_code: c.s } : {}) }); steps++;
    const x = s.err ? 'E ' + s.err : norm(s.data), y = b.error ? 'E ' + b.error.message : norm(b.data); if (x !== y) { diff++; if (diff < 5) console.log('  differs at', fn, JSON.stringify(a), '\n   sql ', x.slice(0, 900), '\n   fake', y.slice(0, 900)); }
    if (s.err) return s.err; return s.data && typeof s.data === 'object' && !Array.isArray(s.data) ? Object.assign({}, s.data, { fk: b.data && b.data.code }) : s.data;
  };
  const mk = async (k, kind, target, o = {}) => {
    const r = await both(0, 'ch_create', { p_kind: kind, p_target: target, p_days: o.days || 2, p_start: day(o.at), p_amount: 1000, ...(o.vis ? { p_vis: o.vis } : {}) }); if (typeof r === 'string') return r;
    codes[k] = { s: r.code, f: r.fk }; name[r.code] = name[r.fk] = k; await both(1, 'ch_join', { p_code: k, p_v: 1, p_amount: 1000 }); return both(0, 'ch_start', { p_code: k });
  };
  const add = (i, k, v, s, d = 0, x = {}) => both(i, 'sp_add', { p_id: x.id || id(), p_kind: k, p_value: v, p_secs: s, p_day: day(d), ...(x.t !== undefined ? { p_note: x.t } : {}), ...(x.n !== undefined ? { p_name: x.n } : {}), ...(x.priv ? { p_priv: true } : {}) });
  const vals = async (k, i = 0) => (await both(i, 'ch_get', { p_code: k })).people.map(p => p.vals.join('/') + (p.self ? ' self ' + p.self.join('/') : '')).join(' | ');
  const cam = async (i, k, v, s, wait) => { const x = id(); await both(i, 'sp_begin', { p_id: x, p_kind: k }); t += wait * 1000; return both(i, 'sp_save', { p_id: x, p_value: v, p_secs: s }); };
  for (const i of [0, 1, 2]) { await both(i, 'ch_name', { p_name: ['阿一', '阿二', '阿三'][i] }); await pg.query("update public.pp_people set pid = $2 where id = $1", [U[i], 'pid' + i]); await pg.query("insert into public.pp_pids (pid, uid, how) values ($1, $2, 'new')", ['pid' + i, U[i]]); fake.db.pids.set('pid' + i, U[i]); fake.db.pid.set(U[i], 'pid' + i); }

  // ── 跑 SQL：旧的挑战和钱一点都没变 ──
  await mk('A', 'push', 20); await mk('R', 'run', 2000); const oldId = id(), halfId = id(), appId = id();
  await both(0, 'ch_begin', { p_code: 'A', p_id: oldId }); t += 6e4; await both(0, 'ch_save', { p_id: oldId, p_value: 12, p_secs: 50 });
  await both(1, 'ch_begin', { p_code: 'A', p_id: halfId }); await both(1, 'ch_claim', { p_code: 'R', p_id: appId, p_value: 2500, p_secs: 900, p_note: 'watch' });
  const proofs = async () => JSON.stringify(await q('select id, ch, uid, src, started_at, day, value, secs, by_uid, note from public.ch_proofs order by id')), strip = o => JSON.stringify(o, (k, v) => (k === 'self' || k === 'fk' ? undefined : v)), look = async i => strip((await sql(U[i], 'ch_list', {})).data);
  const p0 = await proofs(), l0 = await look(0), fn0 = JSON.parse(await D.all())[0]; await pg.exec(doc('sport_sql_draft.sql')); fake.db.sport = true; const fn1 = JSON.parse(await D.all())[0];
  say('the draft runs after chal_more; old records and money the same', (await proofs()) === p0 && (await look(0)) === l0);
  const ch = fn1.filter(f => !fn0.some(g => g.d === f.d)).map(f => f.proname); say('only ch_state changed, the rest are new sp_ ones', ch.filter(n => !/^sp_/.test(n)).join() === 'ch_state' && ch.length === 13, ch.join()); say('old permissions the same', fn0.every(f => fn1.find(g => g.proname === f.proname && g.a === f.a)));
  { let e = ''; try { await pg.exec(doc('sport_sql_draft.sql')); } catch (x) { e = x.message; await pg.exec('rollback'); } say('running it twice stops by itself', /already exists/.test(e) && (await proofs()) === p0, e); }
  t += 6e4; say('push-ups started before the SQL can still be saved', (await both(1, 'ch_save', { p_id: halfId, p_value: 9, p_secs: 50 })).people?.[1].vals[0] === 9);
  say('old "other app" run still waits for a friend', (await both(0, 'ch_get', { p_code: 'R' })).claims[0].open === true && (await vals('R')) === '0/0 self 0/0 | 0/0 self 0/0'); await both(0, 'ch_confirm', { p_id: appId }); say('and counts once confirmed', /2500/.test(await vals('R')));

  // ── 自己填 ──
  await mk('B', 'push', 30); const one = id(), a1 = await add(0, 'push', 15, 120, 0, { id: one, t: '  早上\u200b做的  ' });
  say('filled in by hand: counts in both push challenges at once', a1.chs?.length === 2 && a1.src === 'self' && a1.t === '早上 做的', JSON.stringify(a1)); say('A shows 12 camera + 15 by hand', (await vals('A')) === '27/0 self 15/0 | 9/0 self 0/0', await vals('A'));
  await add(0, 'push', 99, 300, 0, { id: one }); say('sending the same one again changes nothing', (await vals('A')).startsWith('27/0') && (await vals('B')).startsWith('15/0') && (await both(0, 'sp_home')).logs.filter(l => l.id === one).length === 1);
  say('someone else cannot reuse that number', /号码不对/.test(await add(1, 'push', 5, null, 0, { id: one })));
  { const b = await add(0, 'push', 40, 200, -1); say('yesterday goes only into the records', b.chs?.length === 0 && (await vals('A')).startsWith('27/0'), JSON.stringify(b)); }
  say('7 days back ok, 8 not, tomorrow not', !!(await add(0, 'gym', null, 3600, -7)).id && /前 7 天/.test(await add(0, 'gym', null, 3600, -8)) && /还没到/.test(await add(0, 'gym', null, 3600, 1)));
  { const s = await add(0, 'swim', 1000, null), w = await add(1, 'swim', null, 1800), o = await add(0, 'other', 5, 600, 0, { n: '  跳绳  ' }); say('swim: km or minutes; other: own name, minutes only', s.v === 1000 && s.s === null && w.s === 1800 && w.v === null && o.n === '跳绳' && o.v === null && s.chs.length === 0, JSON.stringify([s, w, o])); }
  say('other without a name: refused', /写什么运动/.test(await add(0, 'other', null, 600, 0, { n: ' \u200b ' }))); { const l = await add(1, 'other', null, 60, 0, { n: '一二三四五六七八九十一二三', t: 'x'.repeat(40) }); say('long name and note are cut', l.n.length === 12 && l.t.length === 24, JSON.stringify(l)); }
  // 合理检查：SQL、假服务器、手机上的同一张表都要一样
  { const G = [['push', 1500, null], ['push', 1501, null], ['push', 2000, 3000], ['push', 61, 30], ['push', 60, 30], ['push', null, 60], ['push', 0, 60], ['push', -5, null], ['squat', 2000, null], ['squat', 2001, null], ['squat', 100, 49], ['plank', 3600, null], ['plank', 3601, null], ['plank', null, 60], ['run', 5000, null], ['run', null, 1800], ['run', 5000, 700], ['run', 5000, 770], ['run', 60001, 43200], ['run', 60000, 36000], ['walk', 3000, 1000], ['walk', 3000, 1200], ['walk', null, 1800], ['walk', null, null], ['swim', 1000, 400], ['swim', 1000, 500], ['swim', 20001, null], ['bike', 20000, 1000], ['bike', 20000, 1200], ['bike', 300001, null], ['ball', null, null], ['ball', 9, 7200], ['gym', null, 43200], ['gym', null, 43201], ['gym', null, 0], ['push', 2147483647, 2147483647], ['run', 2147483647, 2147483647], ['gym', null, 2147483647], ['other', null, 60], ['yoga', null, 60], [null, null, 60]];
    let n = 0; for (const [k, v, s] of G) { const r = await both(2, 'sp_add', { p_id: 'bbbbbbbb-0000-4000-8000-' + String(++n).padStart(12, '0'), p_kind: k, p_value: v, p_secs: s, p_day: day(-3), p_name: '跳舞' }), want = R.check(k, v, k === 'plank' ? v : s, 0, 0); if ((typeof r === 'string' ? r : '') !== want) say(`limit ${k} ${v} ${s}`, false, JSON.stringify(r) + ' want ' + want); if (typeof r !== 'string') await both(2, 'sp_del', { p_id: r.id }); } say(`${G.length} limits: SQL and the phone say the same words`, true); }
  { await add(2, 'push', 1000, null, -4); say('the day limit counts what is already there', /1500/.test(await add(2, 'push', 501, null, -4)) && !!(await add(2, 'push', 500, null, -4)).id); await add(2, 'gym', null, 40000, -4); say('16 hours a day at most', /16 小时/.test(await add(2, 'ball', null, 20000, -4))); }
  { for (let i = 0; i < 30; i++) await add(2, 'walk', null, 60, -5); say('30 a day, the 31st is refused, other days fine', /30 笔/.test(await add(2, 'walk', null, 60, -5)) && !!(await add(2, 'walk', null, 60, -6)).id); }

  // ── 镜头 / GPS ──
  { const r = await cam(0, 'push', 10, 40, 60); say('camera from the record page: into the record and both challenges, not "by hand"', r.src === 'cam' && r.chs.length === 2 && (await vals('A')).startsWith('37/0 self 15/0'), JSON.stringify(r) + await vals('A')); await both(0, 'sp_save', { p_id: r.id, p_value: 90, p_secs: 50 }); say('sent twice: counted once', (await vals('A')).startsWith('37/0')); }
  say('faster than the clock: refused', /时间不对/.test(await cam(0, 'push', 10, 90, 30)) && /太快/.test(await cam(0, 'squat', 50, 20, 60)) && /秒数不对/.test(await cam(0, 'plank', 60, 40, 60)) && /不像跑步/.test(await cam(1, 'run', 3000, 100, 200)));
  { const x = id(), y = id(); await both(1, 'ch_begin', { p_code: 'A', p_id: x }); await both(1, 'sp_begin', { p_id: y, p_kind: 'push' }); t += 12e4; await both(1, 'ch_save', { p_id: x, p_value: 11, p_secs: 100 }); say('the same minutes in the challenge and in the record: only once', /同一段时间/.test(await both(1, 'sp_save', { p_id: y, p_value: 11, p_secs: 100 })) && (await vals('A')).includes('| 20/0'), await vals('A')); }
  { const x = id(), y = id(); await both(1, 'sp_begin', { p_id: y, p_kind: 'push' }); await both(1, 'ch_begin', { p_code: 'A', p_id: x }); t += 12e4; await both(1, 'sp_save', { p_id: y, p_value: 7, p_secs: 100 }); say('and the other way round', /同一段时间/.test(await both(1, 'ch_save', { p_id: x, p_value: 7, p_secs: 100 })) && (await vals('A')).includes('| 27/0'), await vals('A')); }
  { const x = id(); await both(0, 'ch_begin', { p_code: 'A', p_id: x }); t += 6e4; const r = await both(0, 'ch_save', { p_id: x, p_value: 3, p_secs: 30 }); say('by hand does not block the camera', r.people?.[0].vals[0] === 40, JSON.stringify(r).slice(0, 200)); }
  say('swimming has no camera', /自己填/.test(await both(0, 'sp_begin', { p_id: id(), p_kind: 'swim' })));

  // ── 谁看得到 ──
  { const h = await both(1, 'sp_home'), me = h.logs.map(l => l.src + l.v), p = h.pals.find(x => x.pid === 'pid0'); say('done in a challenge shows in my records', h.logs.some(l => l.old && l.v === 11) && me.includes('self2500')); say('friends see what I did today, but not what I did inside a private challenge', !!p && p.logs.some(l => l.v === 15) && !p.logs.some(l => l.v === 12) && !('priv' in p.logs[0]) && !JSON.stringify(h).includes(U[0]), JSON.stringify(p)); }
  { const v = id(); await add(1, 'push', 6, null, 0, { id: v, priv: true }); const w = await both(0, 'sp_who', { p_pid: 'pid1' }), m = await both(1, 'sp_who', { p_pid: 'pid1' }); say('filled in inside a private challenge: only I see it in the records', !w.logs.some(l => l.id === v) && m.logs.some(l => l.id === v)); say('no such person: nothing', (await both(0, 'sp_who', { p_pid: 'nobody' })) === null); await both(1, 'sp_del', { p_id: v }); }
  { await mk('O', 'squat', 20, { vis: 'all' }); await add(1, 'squat', 20, null); const s = await both(2, 'ch_get', { p_code: 'O' }); say('watchers see progress only: no money, no "by hand"', s.watch === true && !('amount' in s) && !('self' in s.people[0]) && s.people[1].vals[0] === 20, JSON.stringify(s).slice(0, 300)); }
  const none = async (role, u) => { let n = 0; for (const s of ['select * from public.sp_logs', "insert into public.sp_logs (id, uid, kind, src, at, day, secs) values (gen_random_uuid(), '" + U[1] + "', 'gym', 'self', now(), current_date, 60)", 'update public.sp_logs set secs = 1', 'delete from public.sp_logs', "update public.ch_proofs set value = 9999", `select public.sp_count('${one}')`, `select public.sp_list('${U[0]}', '2020-01-01', false)`, `select public.sp_out('${one}')`, "select * from public.sp_rows(null, '2020-01-01', false)"]) { await pg.exec(`select set_config('request.uid', '${u}', false); set role ${role}`); try { await pg.query(s); } catch (e) { if (/permission denied/.test(e.message)) n++; } await pg.exec('reset role'); } return n; };
  say('phones cannot touch the tables or the inside functions', (await none('authenticated', U[1])) === 9 && (await none('anon', '')) === 9); { let n = 0; for (const f of ['sp_home', 'sp_add', 'sp_del', 'sp_save', 'sp_begin', 'sp_who']) { const a = { sp_home: {}, sp_who: { p_pid: 'pid0' }, sp_del: { p_id: one }, sp_begin: { p_id: id(), p_kind: 'push' }, sp_save: { p_id: one, p_value: 1, p_secs: 1 }, sp_add: { p_id: id(), p_kind: 'gym', p_value: null, p_secs: 60, p_day: day() } }[f]; if (/permission denied/.test((await sql('', f, a, 'anon')).err || '') && /要先登入/.test((await sql('', f, a)).err || '')) n++; } say('not logged in: nothing works', n === 6, n); }
  { const c = (await q("select count(*)::int c from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'sp\\_%' and not ('search_path=\"\"' = any (p.proconfig))"))[0].c; say('every new function has its search_path pinned', c === 0, c); }

  // ── 删 ──
  say("deleting someone else's does nothing", (await both(1, 'sp_del', { p_id: one })) === true && (await vals('A')).startsWith('40/0')); { const x = await add(0, 'push', 5, null); say('delete mine today: out of the challenge too', (await vals('A')).startsWith('45/0') && (await both(0, 'sp_del', { p_id: x.id })) === true && (await vals('A')).startsWith('40/0') && (await both(0, 'sp_del', { p_id: x.id })) === true); }
  say('done inside a challenge: cannot delete, says why', /在挑战里做的/.test(await both(0, 'sp_del', { p_id: oldId })));

  // ── 半夜 ──
  t = Date.parse('2026-12-25T23:59:00+08:00'); { const x = id(), y = id(); await both(1, 'sp_begin', { p_id: x, p_kind: 'push' }); t = Date.parse('2026-12-26T00:05:00+08:00'); const r = await both(1, 'sp_save', { p_id: x, p_value: 8, p_secs: 50 }); say('finished at 23:59, sent at 00:05: counts for the day before, in the challenge too', r.d === '2026-12-25' && r.chs.length === 2 && (await vals('A')).includes('| 35/0'), JSON.stringify(r) + await vals('A'));
    await both(1, 'sp_begin', { p_id: y, p_kind: 'push' }); t = Date.parse('2026-12-27T00:30:00+08:00'); }
  t = Date.parse('2026-12-26T00:12:00+08:00'); const m0 = (await both(0, 'ch_get', { p_code: 'B' })).people.map(p => p.net).join(); { const x = await add(1, 'push', 100, null, -1); say('after midnight "yesterday" does not change the money', x.chs?.length === 0 && (await both(0, 'ch_get', { p_code: 'B' })).people.map(p => p.net).join() === m0); }
  say('counted and the day is over: cannot delete', /那天过了就不能删/.test(await both(0, 'sp_del', { p_id: one })) && (await vals('A')).startsWith('40/0'));
  t = Date.parse('2026-12-26T09:00:00+08:00'); await add(0, 'push', 30, null); t = Date.parse('2026-12-27T09:00:00+08:00');
  { const s = await both(0, 'ch_get', { p_code: 'B' }), v = s.people.map(p => p.vals.join('/')).join(' | '); say('money of B: day 1 both missed, day 2 only the first did it', s.final === true && s.people[0].net === -s.people[1].net && s.people[0].net > 0, v + ' ' + JSON.stringify(s.pay)); const T = await sql(U[0], 'ch_get', { p_code: codes.A.s }); say('money of A: both did day 1, only the first did day 2', T.data.people.map(p => p.net).join() === '500,-500', T.data.people.map(p => p.vals + ':' + p.net).join(' ')); }
  { const x = await add(0, 'push', 25, null); say('challenge over: only in the records', x.chs?.length === 0); }
  for (const i of [0, 1, 2]) { await both(i, 'sp_home'); await both(i, 'ch_list'); } say(`SQL and fake server answered the same, ${steps} steps`, diff === 0, diff + ' differ');

  // ── 退回 ──
  const before = await proofs(), d1 = await D.all(); let e1 = ''; try { await pg.exec(undo()); } catch (e) { e1 = e.message; await pg.exec('rollback'); } say('undo stops when by-hand ones are in a challenge, nothing changed', /先不要退回/.test(e1) && (await proofs()) === before && (await D.all()) === d1, e1);
  for (const more of [true, false]) { const E = await fresh(PGlite, more), a = await E.all(); await E.pg.exec(doc('sport_sql_draft.sql')); const b = await E.all(); await E.pg.exec(undo()); const c = await E.all(); say(`undo ${more ? 'after chal_more' : 'without chal_more'}: exactly as before`, a !== b && c === a); if (!more) { await E.pg.exec(doc('sport_sql_draft.sql')); await E.pg.exec(doc('chal_more_draft.sql')); say('running chal_more after it also works', true); } }
  console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', (e.stack || e.message).slice(0, 1200)); process.exit(1); });
