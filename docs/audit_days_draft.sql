-- ⚠️ 草稿，没有在真的数据库跑过。只在 pglite 跑过（test/t_days_sql.js）。app 不靠它，跑不跑都可以用。
-- 为什么：挑战列表只给最新 20 个。一个人参加超过 20 个，旧的那个还没结束也会从挑战页和大厅不见。
-- 改什么：只改 ch_list 的先后。还没结束的排前面，再到结束了的；还是最多 20 个。
begin;
create or replace function public.ch_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); nm text; h text; hv int;
begin
  if u is null then raise exception '要先登入'; end if;
  select name, ch, cv into nm, h, hv from public.pp_people where id = u;
  return jsonb_build_object('name', nm, 'ch', h, 'cv', hv, 'list', coalesce((select jsonb_agg(public.ch_state(x.id, u) order by x.id desc) from (select c.id from public.ch_challenges c join public.ch_members m on m.ch = c.id where m.uid = u and c.state <> 'void' order by (c.state = 'open' or (c.state = 'live' and c.start_on + c.days >= public.ch_day(public.ch_now()))) desc, c.id desc limit 20) x), '[]'));
end $$;
commit;

-- ───────── undo：换回现在的样子 ─────────
-- begin;
-- create or replace function public.ch_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
-- declare u uuid := (select auth.uid()); nm text; h text; hv int;
-- begin
--   if u is null then raise exception '要先登入'; end if;
--   select name, ch, cv into nm, h, hv from public.pp_people where id = u;
--   return jsonb_build_object('name', nm, 'ch', h, 'cv', hv, 'list', coalesce((select jsonb_agg(public.ch_state(x.id, u) order by x.id desc) from (select c.id from public.ch_challenges c join public.ch_members m on m.ch = c.id where m.uid = u and c.state <> 'void' order by c.id desc limit 20) x), '[]'));
-- end $$;
-- commit;
