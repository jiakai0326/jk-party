// 🦵 深蹲、平板撑的 SQL 草稿（docs/chal_more_draft.sql）：跑得动吗、旧的挑战有没有变、退回得了吗、跟假服务器（db.more）一样吗。
// 用装在记忆体里的 Postgres：PGLITE=<解开的 package 文件夹> node test/t_chal_more_sql.js。没有就跳过。不碰真的数据库。
const fs = require('fs'), path = require('path'), mkFake = require('./fake_chal');
let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
if (!process.env.PGLITE) { console.log('SKIP：没有给 PGLITE'); process.exit(0); }
const doc = f => fs.readFileSync(path.join(__dirname, '../docs', f), 'utf8'), U = [1, 2].map(i => '00000000-0000-4000-8000-' + String(i).padStart(12, '0'));
const undo = () => doc('chal_more_draft.sql').split('-- UNDO-BEGIN\n')[1].split('-- UNDO-END')[0].replace(/^-- ?/gm, '');
async function fresh(PGlite) { // 一个全新的、跟现在一样的数据库
  const pg = new PGlite();
  await pg.exec(`create schema auth; create table auth.users (id uuid primary key); create role anon; create role authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on sequences to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated; create schema extensions;`);
  for (const f of ['stats_sql_draft.sql', 'match_sql_draft.sql', 'social_all.sql']) await pg.exec(doc(f));
  await pg.exec(`create or replace function public.ch_now() returns timestamptz language sql stable set search_path = '' as $$ select current_setting('test.now')::timestamptz $$;`);
  for (const u of U) await pg.query('insert into auth.users values ($1)', [u]);
  const q = async s => (await pg.query(s)).rows;
  return { pg,
    fns: () => q("select p.proname, pg_get_functiondef(p.oid) d, p.proacl::text a from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1, 2"),
    cons: () => q("select conname, pg_get_constraintdef(oid) d from pg_constraint where conrelid = 'public.ch_challenges'::regclass order by 1"),
    rows: async () => JSON.stringify([await q('select * from public.ch_challenges order by id'), await q('select * from public.ch_proofs order by id'), await q('select * from public.ch_members order by ch, seat')]) };
}
(async () => {
  const { PGlite } = await import('file:///' + path.join(process.env.PGLITE, 'dist/index.js').replace(/\\/g, '/')), D = await fresh(PGlite), { pg } = D, fake = mkFake(); fake.db.uniq = true;
  for (const u of U) fake.auth('signUp', { email: u.slice(-2) + '@t.test', password: 'secret1' });
  const defs = async () => JSON.stringify([await D.fns(), await D.cons()]);
  let t = Date.parse('2026-12-25T10:00:00+08:00'); const codes = {}, uid = n => 'aaaaaaaa-0000-4000-8000-' + String(n).padStart(12, '0');
  const sql = async (u, fn, a, role = 'authenticated') => {
    await pg.exec(`select set_config('request.uid', '${u || ''}', false), set_config('test.now', '${new Date(t).toISOString()}', false); set role ${role};`);
    try { const k = Object.keys(a); return { data: (await pg.query(`select public.${fn}(${k.map((x, i) => `${x} => $${i + 1}`).join(', ')}) r`, k.map(x => a[x]))).rows[0].r }; } catch (e) { return { err: e.message }; } finally { await pg.exec('reset role'); }
  };
  const norm = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : k === 'code' ? 0 : v));
  let diff = 0, steps = 0;
  const both = async (i, fn, a) => { // 同一步送去两边；回错误的字，或资料
    fake.clock.fix = t; const c = a.p_code && codes[a.p_code], b = fake.rpc(fn, { ...a, ...(c ? { p_code: c.f } : {}) }, 'ch-' + U[i]), s = await sql(U[i], fn, { ...a, ...(c ? { p_code: c.s } : {}) }); steps++;
    const x = s.err ? 'E ' + s.err : norm(s.data), y = b.error ? 'E ' + b.error.message : norm(b.data); if (x !== y) { diff++; if (diff < 4) console.log('  differs at', fn, JSON.stringify(a), '\n   sql ', x.slice(0, 700), '\n   fake', y.slice(0, 700)); }
    return s.err || Object.assign({}, s.data, { fk: b.data && b.data.code });
  };
  const mk = async (k, kind, target) => {
    const r = await both(0, 'ch_create', { p_kind: kind, p_target: target, p_days: 3, p_start: new Date(t + 288e5).toISOString().slice(0, 10), p_amount: 1000 }); if (typeof r === 'string') return r;
    codes[k] = { s: r.code, f: r.fk }; await both(1, 'ch_join', { p_code: k, p_v: 1, p_amount: 1000 }); return both(0, 'ch_start', { p_code: k });
  };
  for (const i of [0, 1]) await both(i, 'ch_name', { p_name: ['阿一', '阿二'][i] });

  // 今天的数据库：新的两种开不到
  say('before: squat and plank are refused', (await mk('x', 'squat', 50)) === '选俯卧撑或跑步' && (await mk('x', 'plank', 60)) === '选俯卧撑或跑步');
  await mk('P', 'push', 20); await mk('R', 'run', 2000); await both(0, 'ch_begin', { p_code: 'P', p_id: uid(1) }); t += 6e4; await both(0, 'ch_save', { p_id: uid(1), p_value: 20, p_secs: 50 });
  await both(1, 'ch_begin', { p_code: 'P', p_id: uid(2) }); // 做到一半的时候跑 SQL
  const f0 = await D.fns(), d0 = await defs(), r0 = await D.rows(); await pg.exec(doc('chal_more_draft.sql')); fake.db.more = true; const f1 = await D.fns(), d1 = await defs();
  say('the draft runs; not one row of the old challenges changed', (await D.rows()) === r0);
  const ch = f1.filter(f => !f0.some(g => g.d === f.d)).map(f => f.proname), acl = L => JSON.stringify(L.map(f => [f.proname, f.a]));
  say('only 3 functions changed, permissions the same', ch.join() === 'ch_begin,ch_check,ch_save' && acl(f0) === acl(f1), ch.join());
  await pg.exec(doc('chal_more_draft.sql')); say('running it twice does no harm', (await defs()) === d1 && (await D.rows()) === r0);
  t += 6e4; const h = await both(1, 'ch_save', { p_id: uid(2), p_value: 21, p_secs: 50 }); say('push-ups started before the SQL can still be saved', !!h.people && h.people[1].vals[0] === 21, typeof h === 'string' ? h : '');

  // 新的两种
  say('squat challenge starts', (await mk('S', 'squat', 50)).state === 'live'); say('plank challenge starts', (await mk('L', 'plank', 80)).state === 'live');
  await both(0, 'ch_begin', { p_code: 'S', p_id: uid(10) }); t += 3e5;
  say('squats too fast: refused', /太快/.test(await both(0, 'ch_save', { p_id: uid(10), p_value: 121, p_secs: 60 }))); say('50 squats in 100 s: counted', (await both(0, 'ch_save', { p_id: uid(10), p_value: 50, p_secs: 100 })).people[0].vals[0] === 50);
  await both(0, 'ch_begin', { p_code: 'L', p_id: uid(21) }); t += 3e5;
  say('plank longer than the time spent: refused', /秒数不对/.test(await both(0, 'ch_save', { p_id: uid(21), p_value: 104, p_secs: 100 }))); say('plank 80 s in 100 s: counted', (await both(0, 'ch_save', { p_id: uid(21), p_value: 80, p_secs: 100 })).people[0].vals[0] === 80);
  say('source is written as camera', (await pg.query("select string_agg(distinct p.src, ',') s from public.ch_proofs p join public.ch_challenges c on c.id = p.ch where c.kind in ('squat', 'plank')")).rows[0].s === 'cam');
  for (const [k, v, ok] of [['squat', 4, 0], ['squat', 5, 1], ['squat', 1000, 1], ['squat', 1001, 0], ['plank', 9, 0], ['plank', 10, 1], ['plank', 3600, 1], ['plank', 3601, 0], ['swim', 50, 0], ['push', 4, 0], ['run', 100, 0]]) {
    const r = await both(1, 'ch_create', { p_kind: k, p_target: v, p_days: 2, p_start: '2026-12-26', p_amount: 1000 }); say(`limits: ${k} ${v} ${ok ? 'allowed' : 'refused'}`, ok ? !!r.code : typeof r === 'string', typeof r === 'string' ? r : '');
  }
  t = Date.parse('2026-12-29T09:00:00+08:00'); for (const k of ['P', 'S', 'L']) await both(1, 'ch_get', { p_code: k }); for (const i of [0, 1]) await both(i, 'ch_list', {});
  say(`SQL and fake server answered the same, ${steps} steps`, diff === 0, diff ? diff + ' differ' : ''); say('not logged in: still nothing', !!(await sql('', 'ch_list', {}, 'anon')).err);

  // 退回：有新的挑战时要自己停住；没有新挑战的数据库（另外开一个全新的）就完全变回原来
  const r1 = await D.rows(); let e1 = ''; try { await pg.exec(undo()); } catch (e) { e1 = e.message; await pg.exec('rollback'); }
  say('undo stops by itself when someone has a squat or plank challenge, nothing changed', /先不要退回/.test(e1) && (await defs()) === d1 && (await D.rows()) === r1, e1);
  const E = await fresh(PGlite), of = async () => JSON.stringify([await E.fns(), await E.cons()]), a = await of(); await E.pg.exec(doc('chal_more_draft.sql')); const b = await of(); await E.pg.exec(undo());
  say('undo with no new challenges: exactly as before', a !== b && (await of()) === a);
  console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message.slice(0, 900)); process.exit(1); });
