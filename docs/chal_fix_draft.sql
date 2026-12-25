-- ⚠️ 草稿，没有跑过，也没有在真的数据库测过。要跑之前：test/fake_chal.js 和 test/t_chal_sql.js 要一起改、跑绿，chal.js 里「半夜 12 点前要送到才算今天」那句也要改。
-- 为什么：晚上做完刚好没网络、手机关掉，隔天早上才打开，现在会说「太迟送到，这一次不能算」，做了的 100 下就没了。
-- 改什么：只改 ch_save。那一次是服务器昨天就记了开始的，隔天中午 12 点前送到，还是算昨天。
-- 不改的：最后一天还是只等 10 分钟（结果已经给大家看了，钱的数不可以再变）。
begin;
create or replace function public.ch_save(p_id uuid, p_value int, p_secs int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); p public.ch_proofs; c public.ch_challenges; t timestamptz := public.ch_now(); dd date;
begin
  select * into p from public.ch_proofs where id = p_id and uid = u and src <> 'app' for update;
  if not found then raise exception '找不到这一次的记录'; end if;
  select * into c from public.ch_challenges where id = p.ch;
  if p.day is not null then return public.ch_state(c.id, u); end if;   -- 重送：当作已经存好
  if p_value is null or p_value < 1 or p_secs is null or p_secs < 1 then raise exception '没有做到东西，不用存'; end if;
  if p_secs > extract(epoch from t - p.started_at) + 5 or t - p.started_at > interval '36 hours' then raise exception '时间不对，这一次不能算'; end if;
  if c.kind = 'push' and (p_value > 2000 or p_value > p_secs * 2) then raise exception '做得太快了，这一次不能算'; end if;
  if c.kind = 'run' and (p_value > 60000 or p_value > p_secs * 6.5) then raise exception '太快了，不像跑步，这一次不能算'; end if;
  dd := public.ch_day(least(t, p.started_at + make_interval(secs => p_secs)));
  if dd <> public.ch_day(t) and t > p.started_at + make_interval(secs => p_secs + 600)
     and (dd >= c.start_on + c.days - 1 or (t at time zone 'Asia/Kuala_Lumpur') >= (dd + 1) + time '12:00') then raise exception '太迟送到，这一次不能算'; end if;
  perform 1 from public.ch_members where ch = p.ch and uid = u for no key update;
  if exists (select 1 from public.ch_proofs q where q.ch = p.ch and q.uid = u and q.src <> 'app' and q.day is not null
      and q.started_at < p.started_at + make_interval(secs => greatest(p_secs - 5, 1)) and p.started_at < q.started_at + make_interval(secs => greatest(q.secs - 5, 1))) then raise exception '同一段时间已经算过了'; end if;
  if dd < c.start_on or dd > c.start_on + c.days - 1 then raise exception '挑战已经结束了'; end if;
  update public.ch_proofs set day = dd, value = p_value, secs = p_secs where id = p.id;
  return public.ch_state(c.id, u);
end $$;
commit;

-- ───────── undo：换回现在的样子 ─────────
-- begin;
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
