-- 📈 朋友局：每一局、每一天的数据（草稿，2026-12-25）。还没有跑过。只在 jk-party 跑，要先跑过 social_all.sql。
-- 存什么、为什么、会不会变重、谁看得到：docs/data_plan.md。跑完才把 src/data.js 的 DP_ON.life 改成 true。
--
-- 只加新的：2 张表、2 个函数、1 个索引。旧的成绩、排行、房间一行都不改。退回在最下面。
-- 手机不能直接读写这两张表，只能叫函数；是谁由登入决定（auth.uid()），不可以帮别人存。

begin;

create table public.pp_plays (                                -- 一局一个人一行
  uid uuid not null references public.pp_people (id) on delete cascade,
  m text not null,                                            -- 哪一局：房间码:第几局:结束时间。同一局的人一样，才知道谁跟谁一起玩
  game text not null default '',                              -- 空 = 以前的局（只知道有玩，不知道玩什么）
  rank smallint,                                              -- 第几名，0 = 没有名次，空 = 不知道
  secs smallint,                                              -- 玩了几秒，空 = 不知道
  n smallint,                                                 -- 几个真人
  at timestamptz not null default now(),
  primary key (uid, m)
);
create index pp_plays_m on public.pp_plays (m);
create index pp_plays_at on public.pp_plays (at);
create table public.pp_days (                                 -- 哪一天来过（马来西亚的日期），一天一行
  uid uuid not null references public.pp_people (id) on delete cascade,
  day date not null,
  primary key (uid, day)
);
create index party_stat_keys_pid on public.party_stat_keys (split_part(k, ':', 4), at); -- 旧的「同一局只算一次」名单里本来就有 房间:局:时间:谁，靠它把以前的局接过来

alter table public.pp_plays enable row level security;        -- 没有 policy = 手机直接读写都不行
alter table public.pp_days enable row level security;
revoke all on public.pp_plays, public.pp_days from public, anon, authenticated;

-- 玩完一局：存自己的一行。重送不会多一行
create function public.pp_play_add(p_m text, p_game text, p_rank int default null, p_secs int default null, p_n int default null) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.pp_uid(); t timestamptz;
begin
  if p_m is null or p_m !~ '^[A-Z]{4}:[0-9]{1,6}:[0-9]{13}$' or p_game is null or p_game !~ '^[A-Za-z0-9_]{1,24}$' then return; end if;
  t := to_timestamp(split_part(p_m, ':', 3)::bigint / 1000.0);
  if t < now() - interval '1 day' or t > now() + interval '10 minutes' or not exists (select 1 from public.pp_people where id = u) then return; end if;
  if (select count(*) from public.pp_plays where uid = u and at > now() - interval '1 day') >= 400 then return; end if;   -- 乱送的人塞不满
  insert into public.pp_plays (uid, m, game, rank, secs, n) values (u, p_m, p_game, case when p_rank between 0 and 99 then p_rank end, case when p_secs between 1 and 7200 then p_secs end, case when p_n between 1 and 99 then p_n end)
    on conflict (uid, m) do update set game = excluded.game, rank = excluded.rank, secs = excluded.secs, n = excluded.n where public.pp_plays.game = ''; -- 先从旧名单接过来的，补上玩什么
end $$;

-- 打开「我」页 / 大厅：记今天来过 + 一次给完。每天第一次顺便把以前的局接过来（90 天内）
create function public.pp_life() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.pp_uid(); d date := (now() at time zone 'Asia/Kuala_Lumpur')::date; d0 timestamptz := d::timestamp at time zone 'Asia/Kuala_Lumpur'; k int;
begin
  if not exists (select 1 from public.pp_people where id = u) then return null; end if;
  insert into public.pp_days (uid, day) values (u, d) on conflict do nothing; get diagnostics k = row_count;
  if k = 1 then
    insert into public.pp_plays (uid, m, at) select u, split_part(s.k, ':', 1) || ':' || split_part(s.k, ':', 2) || ':' || split_part(s.k, ':', 3), s.at
      from public.pp_pids q join public.party_stat_keys s on split_part(s.k, ':', 4) = q.pid where q.uid = u and s.at > now() - interval '90 days' and s.k ~ '^[A-Z]{4}:[0-9]{1,6}:[0-9]{13}:[^:]+$' on conflict do nothing;
  end if;
  return jsonb_build_object(
    'days', (select coalesce(jsonb_agg(jsonb_build_object('d', x.dd, 'n', x.n, 's', x.s) order by x.dd), '[]') from
      (select (p.at at time zone 'Asia/Kuala_Lumpur')::date dd, count(*) n, sum(p.secs) s from public.pp_plays p where p.uid = u and p.at >= d0 - interval '13 days' group by 1) x),
    'streak', (with a as (select day from public.pp_days where uid = u union select (p.at at time zone 'Asia/Kuala_Lumpur')::date from public.pp_plays p where p.uid = u)
      select count(*) from (select day, row_number() over (order by day desc) rn from a where day <= d) z where z.day = d - (z.rn::int - 1)),
    'mates', (select coalesce(jsonb_agg(jsonb_build_object('pid', e.pid, 'name', e.name, 'ch', e.ch, 'cv', e.cv, 'n', y.n) order by y.n desc, e.name), '[]') from
      (select b.uid, count(*) n from public.pp_plays a join public.pp_plays b on b.m = a.m and b.uid <> a.uid where a.uid = u and a.at > now() - interval '90 days' group by b.uid order by 2 desc limit 30) y join public.pp_people e on e.id = y.uid),
    'today', (select coalesce(jsonb_agg(jsonb_build_object('pid', e.pid, 'name', e.name, 'ch', e.ch, 'cv', e.cv, 'game', w.game, 'at', w.at) order by w.at desc), '[]') from
      (select * from (select distinct on (p.uid) p.uid, p.game, p.at from public.pp_plays p where p.at >= d0 and p.rank = 1 and p.n > 1 and p.game <> '' and p.uid <> u order by p.uid, p.at desc) v order by v.at desc limit 10) w join public.pp_people e on e.id = w.uid));
end $$;

revoke all on function public.pp_play_add(text, text, int, int, int), public.pp_life() from public, anon, authenticated;
grant execute on function public.pp_play_add(text, text, int, int, int), public.pp_life() to authenticated;

commit;

-- ═════════════ 退回 ═════════════
-- 先叫 AI 把 DP_ON.life 关掉、上线了，才跑下面这几行。拿掉的只有这份加的（每一局、每一天的记录会没有）；旧的成绩和排行不变。
-- begin;
-- drop function if exists public.pp_life();
-- drop function if exists public.pp_play_add(text, text, int, int, int);
-- drop table if exists public.pp_days;
-- drop table if exists public.pp_plays;
-- drop index if exists public.party_stat_keys_pid;
-- commit;
