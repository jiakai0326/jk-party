-- ⚠️ 草稿，没有在真的数据库跑过。Jia Kai 说可以才跑。
-- 做什么：挑战多收两种运动：squat = 深蹲（几下）、plank = 平板撑（几秒）。只放宽，不改旧的规则：
--   · 俯卧撑、跑步的规则一个字都没有改；现有的挑战、记录、钱，一行都不会动。
--   · 只换 1 个检查（ch_challenges.kind）和 3 个函数（ch_check 条件、ch_begin 开始、ch_save 存）。权限照旧（create or replace 不会动权限）。
-- 先后：① 先上线会看新运动的 app（开关 more 关着）② 跑这一份 ③ 才把 src/chal.js 的 CH_ON.more 改成 true 再上线。
--   反过来的话：手机还开着旧 app 的人，看到深蹲的挑战那页会坏。
-- 如果先跑过 docs/chal_fix_draft.sql（隔天早上才送到也算），这里的 ch_save 会把它盖掉，要先合起来才跑。
-- 测试：PGLITE=<pglite 的文件夹> node test/t_chal_more_sql.js（记忆体里的 Postgres；跑这份、退回、跟假服务器一步一步对）。
begin;

alter table public.ch_challenges drop constraint if exists ch_challenges_kind_check;
alter table public.ch_challenges add constraint ch_challenges_kind_check check (kind in ('push', 'squat', 'plank', 'run'));

create or replace function public.ch_check(p_kind text, p_target int, p_days int, p_start date, p_amount int) returns void language plpgsql stable set search_path = '' as $$
begin
  if p_kind is null or p_kind not in ('push', 'squat', 'plank', 'run') then raise exception '选一种运动'; end if;
  if p_kind = 'push' and (p_target is null or p_target not between 5 and 1000) then raise exception '俯卧撑每天 5 到 1000 下'; end if;
  if p_kind = 'squat' and (p_target is null or p_target not between 5 and 1000) then raise exception '深蹲每天 5 到 1000 下'; end if;
  if p_kind = 'plank' and (p_target is null or p_target not between 10 and 3600) then raise exception '平板撑每天 10 秒到 1 小时'; end if;
  if p_kind = 'run' and (p_target is null or p_target not between 500 and 42000) then raise exception '跑步每天 0.5 到 42 公里'; end if;
  if p_days is null or p_days not between 1 and 60 then raise exception '天数 1 到 60 天'; end if;
  if p_amount is null or p_amount not between 100 and 20000 then raise exception '每人 RM1 到 RM200'; end if;
  if p_start is null or p_start < public.ch_day(public.ch_now()) then raise exception '开始日期已经过了，改一个日期'; end if;
  if p_start > public.ch_day(public.ch_now()) + 60 then raise exception '开始日期太远了'; end if;
end $$;

create or replace function public.ch_begin(p_code text, p_id uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); c public.ch_challenges := public.ch_live(p_code, u);
begin
  if p_id is null then raise exception '没有号码'; end if;
  if (select count(*) from public.ch_proofs where ch = c.id and uid = u and started_at > public.ch_now() - interval '1 day') >= 100 then raise exception '今天开始太多次了'; end if;
  insert into public.ch_proofs (id, ch, uid, src, started_at) values (p_id, c.id, u, case c.kind when 'run' then 'gps' else 'cam' end, public.ch_now()) on conflict (id) do nothing;
  return true;
end $$;

create or replace function public.ch_save(p_id uuid, p_value int, p_secs int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); p public.ch_proofs; c public.ch_challenges; t timestamptz := public.ch_now(); dd date;
begin
  select * into p from public.ch_proofs where id = p_id and uid = u and src <> 'app' for update;
  if not found then raise exception '找不到这一次的记录'; end if;
  select * into c from public.ch_challenges where id = p.ch;
  if p.day is not null then return public.ch_state(c.id, u); end if;   -- 重送：当作已经存好
  if p_value is null or p_value < 1 or p_secs is null or p_secs < 1 then raise exception '没有做到东西，不用存'; end if;
  if p_secs > extract(epoch from t - p.started_at) + 5 or t - p.started_at > interval '12 hours' then raise exception '时间不对，这一次不能算'; end if;
  if c.kind in ('push', 'squat') and (p_value > 2000 or p_value > p_secs * 2) then raise exception '做得太快了，这一次不能算'; end if;
  if c.kind = 'plank' and (p_value > 7200 or p_value > p_secs + 2) then raise exception '秒数不对，这一次不能算'; end if;
  if c.kind = 'run' and (p_value > 60000 or p_value > p_secs * 6.5) then raise exception '太快了，不像跑步，这一次不能算'; end if;
  dd := public.ch_day(least(t, p.started_at + make_interval(secs => p_secs)));
  if dd <> public.ch_day(t) and t > p.started_at + make_interval(secs => p_secs + 600) then raise exception '太迟送到，这一次不能算'; end if;
  perform 1 from public.ch_members where ch = p.ch and uid = u for no key update;
  if exists (select 1 from public.ch_proofs q where q.ch = p.ch and q.uid = u and q.src <> 'app' and q.day is not null
      and q.started_at < p.started_at + make_interval(secs => greatest(p_secs - 5, 1)) and p.started_at < q.started_at + make_interval(secs => greatest(q.secs - 5, 1))) then raise exception '同一段时间已经算过了'; end if;
  if dd < c.start_on or dd > c.start_on + c.days - 1 then raise exception '挑战已经结束了'; end if;
  update public.ch_proofs set day = dd, value = p_value, secs = p_secs where id = p.id;
  return public.ch_state(c.id, u);
end $$;

commit;

-- ───────── undo：换回现在的样子 ─────────
-- 平常要停，把 CH_ON.more 改回 false 就好，已经开的深蹲、平板撑会照样做完。
-- 真的要退回：已经有深蹲 / 平板撑的挑战时，这一段会自己停住、什么都不改（不会删任何人的记录）。
-- UNDO-BEGIN
-- begin;
-- do $$ begin if exists (select 1 from public.ch_challenges where kind not in ('push', 'run')) then raise exception '已经有深蹲或平板撑的挑战，先不要退回'; end if; end $$;
-- alter table public.ch_challenges drop constraint if exists ch_challenges_kind_check;
-- alter table public.ch_challenges add constraint ch_challenges_kind_check check (kind in ('push', 'run'));
--
-- create or replace function public.ch_check(p_kind text, p_target int, p_days int, p_start date, p_amount int) returns void language plpgsql stable set search_path = '' as $$
-- begin
--   if p_kind is null or p_kind not in ('push', 'run') then raise exception '选俯卧撑或跑步'; end if;
--   if p_kind = 'push' and (p_target is null or p_target not between 5 and 1000) then raise exception '俯卧撑每天 5 到 1000 下'; end if;
--   if p_kind = 'run' and (p_target is null or p_target not between 500 and 42000) then raise exception '跑步每天 0.5 到 42 公里'; end if;
--   if p_days is null or p_days not between 1 and 60 then raise exception '天数 1 到 60 天'; end if;
--   if p_amount is null or p_amount not between 100 and 20000 then raise exception '每人 RM1 到 RM200'; end if;
--   if p_start is null or p_start < public.ch_day(public.ch_now()) then raise exception '开始日期已经过了，改一个日期'; end if;
--   if p_start > public.ch_day(public.ch_now()) + 60 then raise exception '开始日期太远了'; end if;
-- end $$;
--
-- create or replace function public.ch_begin(p_code text, p_id uuid) returns boolean language plpgsql security definer set search_path = '' as $$
-- declare u uuid := public.ch_me(); c public.ch_challenges := public.ch_live(p_code, u);
-- begin
--   if p_id is null then raise exception '没有号码'; end if;
--   if (select count(*) from public.ch_proofs where ch = c.id and uid = u and started_at > public.ch_now() - interval '1 day') >= 100 then raise exception '今天开始太多次了'; end if;
--   insert into public.ch_proofs (id, ch, uid, src, started_at) values (p_id, c.id, u, case c.kind when 'push' then 'cam' else 'gps' end, public.ch_now()) on conflict (id) do nothing;
--   return true;
-- end $$;
--
-- create or replace function public.ch_save(p_id uuid, p_value int, p_secs int) returns jsonb language plpgsql security definer set search_path = '' as $$
-- declare u uuid := public.ch_me(); p public.ch_proofs; c public.ch_challenges; t timestamptz := public.ch_now(); dd date;
-- begin
--   select * into p from public.ch_proofs where id = p_id and uid = u and src <> 'app' for update;
--   if not found then raise exception '找不到这一次的记录'; end if;
--   select * into c from public.ch_challenges where id = p.ch;
--   if p.day is not null then return public.ch_state(c.id, u); end if;   -- 重送：当作已经存好
--   if p_value is null or p_value < 1 or p_secs is null or p_secs < 1 then raise exception '没有做到东西，不用存'; end if;
--   if p_secs > extract(epoch from t - p.started_at) + 5 or t - p.started_at > interval '12 hours' then raise exception '时间不对，这一次不能算'; end if;
--   if c.kind = 'push' and (p_value > 2000 or p_value > p_secs * 2) then raise exception '做得太快了，这一次不能算'; end if;
--   if c.kind = 'run' and (p_value > 60000 or p_value > p_secs * 6.5) then raise exception '太快了，不像跑步，这一次不能算'; end if;
--   dd := public.ch_day(least(t, p.started_at + make_interval(secs => p_secs)));
--   if dd <> public.ch_day(t) and t > p.started_at + make_interval(secs => p_secs + 600) then raise exception '太迟送到，这一次不能算'; end if;
--   perform 1 from public.ch_members where ch = p.ch and uid = u for no key update;
--   if exists (select 1 from public.ch_proofs q where q.ch = p.ch and q.uid = u and q.src <> 'app' and q.day is not null
--       and q.started_at < p.started_at + make_interval(secs => greatest(p_secs - 5, 1)) and p.started_at < q.started_at + make_interval(secs => greatest(q.secs - 5, 1))) then raise exception '同一段时间已经算过了'; end if;
--   if dd < c.start_on or dd > c.start_on + c.days - 1 then raise exception '挑战已经结束了'; end if;
--   update public.ch_proofs set day = dd, value = p_value, secs = p_secs where id = p.id;
--   return public.ch_state(c.id, u);
-- end $$;
-- commit;
-- UNDO-END
