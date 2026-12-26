-- 🏠 房间的新规矩，第二段（草稿，还没有在真的数据库跑）
-- 什么时候跑：第一段跑了、新版 app（ROOM_ON.key = true）上线了、而且一天内没有旧版 app 在存房间。还有旧版就会自己停下来，什么都不改。
-- 规矩：
--   1. 每个请求要写明「哪一间房、我是谁」（app 自己放在请求头 x-room、x-pid，没有多一趟来回）。
--   2. 只看得到写明的那一间；在名单上的人才可以改；只有房主可以关房间、请人出去；自己可以离开。
--   3. 房间变了由 app 自己通知（房间频道），数据库不再广播这两张表。
begin;
set local lock_timeout = '5s';
do $$ begin
  if to_timestamp((select last_value from jk_guard.old_app)) > now() - interval '24 hours' then raise exception '一天内还有旧版 app 在用，过几天再跑'; end if;
end $$;

create table jk_guard.old_policy as select tablename::text t, policyname::text n, permissive::text p, roles::text[] r, cmd::text c, qual q, with_check w from pg_policies where schemaname = 'public' and tablename in ('ndg_rooms', 'ndg_players');
create table jk_guard.old_pub as select tablename::text t from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename in ('ndg_rooms', 'ndg_players');
do $$ declare x record; begin
  for x in select * from jk_guard.old_policy loop execute format('drop policy %I on public.%I', x.n, x.t); end loop;
  for x in select * from jk_guard.old_pub loop execute format('alter publication supabase_realtime drop table public.%I', x.t); end loop;
end $$;

create function public.ndg_hdr(k text) returns text language sql stable set search_path = '' as $$ select nullif(current_setting('request.headers', true), '')::json ->> k $$;
alter table public.ndg_rooms enable row level security;
alter table public.ndg_players enable row level security;

create policy ndg_r_see on public.ndg_rooms for select to anon, authenticated using (code = (select public.ndg_hdr('x-room')));
create policy ndg_r_new on public.ndg_rooms for insert to anon, authenticated with check (code = (select public.ndg_hdr('x-room')) and state ->> 'hostId' = (select public.ndg_hdr('x-pid')));
create policy ndg_r_upd on public.ndg_rooms for update to anon, authenticated
  using (code = (select public.ndg_hdr('x-room')) and (code = 'HALL' or exists (select 1 from public.ndg_players p where p.code = ndg_rooms.code and p.pid = (select public.ndg_hdr('x-pid')))))
  with check (code = (select public.ndg_hdr('x-room')));
create policy ndg_r_del on public.ndg_rooms for delete to anon, authenticated using (code = (select public.ndg_hdr('x-room')) and code <> 'HALL' and state ->> 'hostId' = (select public.ndg_hdr('x-pid')));

create policy ndg_p_see on public.ndg_players for select to anon, authenticated using (code = (select public.ndg_hdr('x-room')));
create policy ndg_p_new on public.ndg_players for insert to anon, authenticated with check (code = (select public.ndg_hdr('x-room')) and pid = (select public.ndg_hdr('x-pid')));
create policy ndg_p_upd on public.ndg_players for update to anon, authenticated using (code = (select public.ndg_hdr('x-room')) and pid = (select public.ndg_hdr('x-pid'))) with check (code = (select public.ndg_hdr('x-room')) and pid = (select public.ndg_hdr('x-pid')));
create policy ndg_p_del on public.ndg_players for delete to anon, authenticated
  using (code = (select public.ndg_hdr('x-room')) and (pid = (select public.ndg_hdr('x-pid')) or exists (select 1 from public.ndg_rooms r where r.code = ndg_players.code and r.state ->> 'hostId' = (select public.ndg_hdr('x-pid')))));
notify pgrst, 'reload schema';
commit;

/* UNDO-BEGIN
begin;
do $$ declare x record; begin
  for x in select tablename t, policyname n from pg_policies where schemaname = 'public' and tablename in ('ndg_rooms', 'ndg_players') loop execute format('drop policy %I on public.%I', x.n, x.t); end loop;
  for x in select * from jk_guard.old_policy loop
    execute format('create policy %I on public.%I as %s for %s to %s', x.n, x.t, x.p, x.c, (select string_agg(quote_ident(y), ', ') from unnest(x.r) y)) || coalesce(' using (' || x.q || ')', '') || coalesce(' with check (' || x.w || ')', '');
  end loop;
  for x in select * from jk_guard.old_pub loop execute format('alter publication supabase_realtime add table public.%I', x.t); end loop;
end $$;
drop table jk_guard.old_policy, jk_guard.old_pub;
drop function public.ndg_hdr(text);
notify pgrst, 'reload schema';
commit;
UNDO-END */
