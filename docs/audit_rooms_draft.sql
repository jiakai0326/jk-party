-- 🏠 房间和密码的新规矩，第一段（草稿，还没有在真的数据库跑）
-- 旧版和新版 app 都照旧能玩。跑第二段（docs/audit_rooms2_draft.sql）之前先跑这个。退回：最下面 UNDO。
-- 规矩：
--   1. 手机一次只能动一间房；房间的样子、大小、版本号要对；大厅不能删。SQL 编辑器不受影响。
--   2. 要密码的函数搬进 jk_guard（原来的内容一个字都没改），外面包一层先数次数：同一个网络 10 分钟内试太多次就要等。
--   3. 次数用 sequence 记：就算那次请求报错退回，次数也不会跟着退。别的网络试多少次都不会锁到你。
--   4. 最近 60 天在这个网络打对过超级密码：另外算，上限高很多。登入钥匙（24 个字以上）不算次数。
begin;
set local lock_timeout = '5s';

create schema jk_guard;
revoke all on schema jk_guard from public;

-- ───────── 1. 数次数 ─────────
do $$ declare k text; n int; i int; begin
  foreach k in array array['login', 'super', 'superok'] loop
    n := case k when 'superok' then 64 else 256 end;
    for i in 0 .. n - 1 loop execute format('create sequence jk_guard.%I', k || '_' || i); end loop;
  end loop;
end $$;
create sequence jk_guard.ip_from;   -- 网络地址从哪里读到：1 = cf-connecting-ip，2 = x-forwarded-for，3 = 读不到（读不到就不限制）
create sequence jk_guard.old_app;   -- 旧版 app 最后一次存房间是什么时候（秒）。第二段要看这个
select setval('jk_guard.old_app', extract(epoch from now())::bigint);
create table jk_guard.ok (k text primary key, at timestamptz not null default now()); -- 打对过超级密码的网络，只存打乱过的
alter table jk_guard.ok enable row level security;

create function jk_guard.net() returns text language plpgsql volatile security definer set search_path = '' as $$
declare h jsonb := nullif(current_setting('request.headers', true), '')::jsonb; s text; a inet;
begin
  s := nullif(btrim(h ->> 'cf-connecting-ip'), '');
  if s is not null then perform setval('jk_guard.ip_from', 1);
  else s := nullif(btrim(split_part(h ->> 'x-forwarded-for', ',', 1)), ''); perform setval('jk_guard.ip_from', case when s is null then 3 else 2 end); end if;
  if s is null then return null; end if;
  begin a := s::inet; exception when others then return md5(left(s, 64)); end;
  return md5(case when family(a) = 6 then network(set_masklen(a, 48))::text else host(a) end);
end $$;

-- 先算一次，再去对密码。回传记在哪一格（打对的话 good() 会还回去）；不用算的回 null
create function jk_guard.hit(p_kind text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare nk text; n int := 256; lim int; q text; v bigint; w bigint := floor(extract(epoch from clock_timestamp()) / 600)::bigint * 1000;
begin
  if current_setting('jk.in', true) = '1' then return null; end if;                    -- 同一个请求里面已经算过
  perform set_config('jk.in', '1', true);
  nk := jk_guard.net(); if nk is null then return null; end if;
  lim := case p_kind when 'login' then 40 else 20 end;
  if p_kind = 'super' and exists (select 1 from jk_guard.ok o where o.k = nk and o.at > now() - interval '60 days') then p_kind := 'superok'; n := 64; lim := 200; end if;
  q := format('jk_guard.%I', p_kind || '_' || (('x' || left(nk, 6))::bit(24)::int % n));
  execute 'select last_value from ' || q into v;
  if v < w then perform setval(q, w); v := w; end if;
  if v - w < lim then v := nextval(q); else v := w + lim + 1; end if;                   -- nextval 一次一个，同时来很多也不会数漏
  if v - w > lim then raise exception '试太多次了，过 10 分钟再试'; end if;
  return q || ' ' || nk;
end $$;

create function jk_guard.good(p_q text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare q text := split_part(p_q, ' ', 1); v bigint; nk text := coalesce(nullif(split_part(p_q, ' ', 2), ''), jk_guard.net());
begin
  if q <> '' then execute 'select last_value from ' || q into v; if v % 1000 > 0 then perform setval(q, v - 1); end if; end if;
  if nk is not null then insert into jk_guard.ok as o (k) values (nk) on conflict on constraint ok_pkey do update set at = now() where o.at < now() - interval '1 day'; end if;
end $$;
revoke all on all functions in schema jk_guard from public;

-- 把五个函数搬进去，外面放一个名字、参数、回传都一样的。样子跟想的不一样就整个停下来，什么都不改
do $do$
declare n text; f record; c int; i int; a text; hd text; b text;
begin
  foreach n in array array['jk_login', 'party_super', 'party_admin_set', 'party_feedback_done', 'party_feedback_list'] loop
    select count(*) into c from pg_proc where pronamespace = 'public'::regnamespace and proname = n;
    if c <> 1 then raise exception '% 应该刚好一个，现在有 % 个，先停', n, c; end if;
    select p.oid, p.proargnames, p.pronargs, p.proretset, p.prorettype, p.proargmodes, pg_get_function_arguments(p.oid) args, pg_get_function_identity_arguments(p.oid) ident, pg_get_function_result(p.oid) res
      into f from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = n;
    i := array_position(f.proargnames, case n when 'jk_login' then 'p_pw' else 'pw' end);
    if i is null or f.proargmodes && array['o', 'b', 'v']::"char"[] then raise exception '% 的参数跟想的不一样，先停', n; end if;
    if n = 'party_super' and (f.prorettype <> 'boolean'::regtype or f.proretset) then raise exception 'party_super 的回传跟想的不一样，先停'; end if;
    select string_agg('$' || x, ', ' order by x) into a from generate_series(1, f.pronargs) x;
    execute format('alter function public.%I(%s) set schema jk_guard', n, f.ident);
    execute format('revoke all on function jk_guard.%I(%s) from public, anon, authenticated', n, f.ident);
    hd := format('create function public.%I(%s) returns %s language plpgsql volatile security definer set search_path = '''' as ', n, f.args, f.res);
    if n = 'jk_login' then b := 'begin perform jk_guard.hit(''login''); ';
    elsif n = 'party_super' then b := format('declare q text; r boolean; begin if length($%s) < 24 then q := jk_guard.hit(''super''); end if; r := jk_guard.party_super(%s); if r is true and (q is not null or length($%s) >= 24) then perform jk_guard.good(q); end if; return r; ', i, a, i);
    else b := format('declare q text; begin if length($%s) < 24 then q := jk_guard.hit(''super''); if q is not null and jk_guard.party_super($%s) is true then perform jk_guard.good(q); end if; end if; ', i, i); end if;
    if n <> 'party_super' then
      b := b || case when f.proretset then format('return query select * from jk_guard.%I(%s); ', n, a) when f.prorettype = 'void'::regtype then format('perform jk_guard.%I(%s); ', n, a) else format('return jk_guard.%I(%s); ', n, a) end;
    end if;
    execute hd || quote_literal(b || 'end');
    execute format('revoke all on function public.%I(%s) from public', n, f.ident);
    execute format('grant execute on function public.%I(%s) to anon, authenticated', n, f.ident);
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('grant execute on function public.%I(%s) to service_role', n, f.ident); end if;
  end loop;
end $do$;

-- ───────── 2. 房间 ─────────
-- 只管手机来的（anon / authenticated）；在 SQL 编辑器整理房间不受影响
create function jk_guard.phone() returns boolean language sql stable set search_path = '' as $$ select coalesce(current_setting('role', true), '') in ('anon', 'authenticated') $$;

create function jk_guard.room_row() returns trigger language plpgsql security definer set search_path = '' as $$
declare s jsonb;
begin
  if not jk_guard.phone() then return case tg_op when 'DELETE' then old else new end; end if;
  if tg_op = 'DELETE' then if old.code = 'HALL' then return null; end if; return old; end if;
  if tg_op = 'INSERT' then
    if new.code is null or new.code !~ '^[A-Z]{4}$' or new.ver is distinct from 1 then raise exception '房间的样子不对'; end if;
  else
    if new.code is distinct from old.code or new.ver is distinct from coalesce(old.ver, 0) + 1 then raise exception '房间的样子不对'; end if;
    if nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-room' is null then perform setval('jk_guard.old_app', extract(epoch from now())::bigint); end if;
  end if;
  s := to_jsonb(new.state); if jsonb_typeof(s) is distinct from 'object' or jsonb_typeof(s -> 'players') is distinct from 'array' or pg_column_size(new.state) > 1000000 then raise exception '房间的样子不对'; end if;
  return new;
end $$;
create trigger jk_room_row before insert or update or delete on public.ndg_rooms for each row execute function jk_guard.room_row();

create function jk_guard.player_row() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not jk_guard.phone() then return new; end if;
  if new.pid is null or new.pid !~ '^[A-Za-z0-9_-]{1,64}$' or length(new.name) > 60 or not exists (select 1 from public.ndg_rooms r where r.code = new.code) then raise exception '报名的样子不对'; end if;
  if tg_op = 'UPDATE' then if new.code <> old.code or new.pid <> old.pid then raise exception '报名的样子不对'; end if; return new; end if;
  if (select count(*) from public.ndg_players p where p.code = new.code and p.pid <> new.pid) >= 100 then raise exception '房间满了'; end if;
  return new;
end $$;
create trigger jk_player_row before insert or update on public.ndg_players for each row execute function jk_guard.player_row();

create function jk_guard.one_room() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if jk_guard.phone() and (select count(distinct code) from o) > 1 then raise exception '一次只能动一间房'; end if;
  return null;
end $$;
create trigger jk_one_room_u after update on public.ndg_rooms referencing old table as o for each statement execute function jk_guard.one_room();
create trigger jk_one_room_d after delete on public.ndg_rooms referencing old table as o for each statement execute function jk_guard.one_room();
create trigger jk_one_room_u after update on public.ndg_players referencing old table as o for each statement execute function jk_guard.one_room();
create trigger jk_one_room_d after delete on public.ndg_players referencing old table as o for each statement execute function jk_guard.one_room();
revoke all on all functions in schema jk_guard from public;

notify pgrst, 'reload schema';
commit;

-- 跑完看：
--   select last_value from jk_guard.ip_from;                 有人试过一次超级密码之后看，要是 1
--   select to_timestamp(last_value) from jk_guard.old_app;   旧版 app 最后一次存房间

/* UNDO-BEGIN
begin;
do $$ begin if to_regclass('jk_guard.old_policy') is not null then raise exception '先退回第二段'; end if; end $$;
drop trigger if exists jk_room_row on public.ndg_rooms; drop trigger if exists jk_one_room_u on public.ndg_rooms; drop trigger if exists jk_one_room_d on public.ndg_rooms;
drop trigger if exists jk_player_row on public.ndg_players; drop trigger if exists jk_one_room_u on public.ndg_players; drop trigger if exists jk_one_room_d on public.ndg_players;
do $do$ declare f record; begin
  for f in select p.proname n, pg_get_function_identity_arguments(p.oid) ident from pg_proc p where p.pronamespace = 'jk_guard'::regnamespace and p.proname in ('jk_login', 'party_super', 'party_admin_set', 'party_feedback_done', 'party_feedback_list') loop
    execute format('drop function public.%I(%s)', f.n, f.ident);
    execute format('alter function jk_guard.%I(%s) set schema public', f.n, f.ident);
    execute format('grant execute on function public.%I(%s) to anon, authenticated', f.n, f.ident);
  end loop;
end $do$;
drop schema jk_guard cascade;
notify pgrst, 'reload schema';
commit;
UNDO-END */
