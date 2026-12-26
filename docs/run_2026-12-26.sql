-- 📋 2026-12-26 一次跑的 SQL（jk-party 专用）。三份合起来，每份自己一个 begin/commit：前面的坏了，后面的不会乱改。
-- ① 每天的数据（data_sql_draft）② 深蹲和平板撑（chal_more_draft）③ 运动记录和自己填（sport_sql_draft）。退回的写法在各自的文件最下面。

-- ═══════════ ① 每天的数据（docs/data_sql_draft.sql）═══════════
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

-- ═══════════ ② 深蹲、平板撑（docs/chal_more_draft.sql）═══════════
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

-- ═══════════ ③ 运动记录、没有 camera 自己填（docs/sport_sql_draft.sql）═══════════
begin;

create table public.sp_logs (
  id uuid primary key,                                        -- 手机给的号码：重送也只算一次
  uid uuid not null references public.pp_people (id) on delete cascade,
  kind text not null check (kind in ('push', 'squat', 'plank', 'run', 'swim', 'walk', 'bike', 'ball', 'gym', 'other')),
  name text check (char_length(name) between 1 and 12),       -- 「其他」自己写的名字
  src text not null check (src in ('cam', 'gps', 'self')),    -- 镜头数的 / GPS 量的 / 自己填的
  at timestamptz not null,
  day date,                                                   -- 算哪一天（马来西亚）；空 = 开了镜头还没做完
  value int check (value > 0),                                -- 几下 / 几米 / 平板撑几秒；空 = 只记几分钟
  secs int check (secs > 0),                                  -- 做了多久；空 = 没写
  note text check (char_length(note) <= 24),
  priv boolean not null default false,                        -- 在「只有参加的人看得到」的挑战里做的：别人的记录页看不到
  check ((kind = 'other') = (name is not null)),
  check (day is null or value is not null or secs is not null)
);
create index sp_logs_uid on public.sp_logs (uid, day);
create index sp_logs_day on public.sp_logs (day);
alter table public.sp_logs enable row level security;         -- 没有 policy = 手机直接读写都不行
revoke all on public.sp_logs from public, anon, authenticated;

alter table public.ch_proofs add column log uuid references public.sp_logs (id);
create unique index ch_proofs_log on public.ch_proofs (log, ch);
alter table public.ch_proofs drop constraint ch_proofs_src_check;
alter table public.ch_proofs add constraint ch_proofs_src_check check (src in ('cam', 'gps', 'app', 'self'));

-- ───────── 里面用的（手机叫不到）─────────
create function public.sp_text(p_t text, p_n int) returns text language sql immutable set search_path = '' as -- 拿掉看不见的字，剪短
$$ select nullif(btrim(left(btrim(regexp_replace(regexp_replace(coalesce(p_t, ''), '[\u0001-\u001f\u007f-\u00a0\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u206f\u3000\u3164\ufeff]', ' ', 'g'), ' +', ' ', 'g')), p_n)), '') $$;

-- 自己填的合不合理。p_v / p_s = 这一笔，p_tv / p_ts = 那天同一种已经有多少、那天全部已经几秒
create function public.sp_check(p_kind text, p_v int, p_s int, p_tv bigint, p_ts bigint) returns void language plpgsql immutable set search_path = '' as $$
begin
  if p_kind is null or p_kind not in ('push', 'squat', 'plank', 'run', 'swim', 'walk', 'bike', 'ball', 'gym', 'other') then raise exception '选一种运动'; end if;
  if p_v < 1 or p_s < 1 then raise exception '数字要大过 0'; end if;
  if p_kind in ('push', 'squat') and p_v is null then raise exception '写几下'; end if;
  if p_kind = 'plank' and p_v is null then raise exception '写几分几秒'; end if;
  if p_kind = 'run' and (p_v is null or p_s is null) then raise exception '写几公里和几分钟'; end if;
  if p_kind in ('swim', 'walk', 'bike') and p_v is null and p_s is null then raise exception '写几公里或几分钟'; end if;
  if p_kind in ('ball', 'gym', 'other') and p_s is null then raise exception '写几分钟'; end if;
  if p_s > 43200 then raise exception '一次最多 12 小时'; end if;
  if p_kind = 'push' and p_tv + p_v > 1500 then raise exception '一天俯卧撑超过 1500 下，不像真的。看一下有没有写错'; end if;
  if p_kind = 'squat' and p_tv + p_v > 2000 then raise exception '一天深蹲超过 2000 下，不像真的。看一下有没有写错'; end if;
  if p_kind = 'plank' and p_tv + p_v > 3600 then raise exception '一天平板撑超过 1 小时，不像真的。看一下有没有写错'; end if;
  if p_kind = 'run' and p_tv + p_v > 60000 then raise exception '一天跑超过 60 公里，不像真的。看一下有没有写错'; end if;
  if p_kind = 'walk' and p_tv + p_v > 60000 then raise exception '一天走超过 60 公里，不像真的。看一下有没有写错'; end if;
  if p_kind = 'swim' and p_tv + p_v > 20000 then raise exception '一天游超过 20 公里，不像真的。看一下有没有写错'; end if;
  if p_kind = 'bike' and p_tv + p_v > 300000 then raise exception '一天骑超过 300 公里，不像真的。看一下有没有写错'; end if;
  if p_kind in ('push', 'squat') and p_v > p_s * 2 then raise exception '一秒超过 2 下，太快了。看一下几下和几分钟'; end if;
  if p_kind = 'run' and p_v > p_s * 6.5 then raise exception '比人跑得还快。看一下公里和时间'; end if;
  if p_kind = 'walk' and p_v > p_s * 2.8 then raise exception '走路没有这么快。是跑步的话，记跑步'; end if;
  if p_kind = 'swim' and p_v > p_s * 2.2 then raise exception '比人游得还快。看一下公里和时间'; end if;
  if p_kind = 'bike' and p_v > p_s * 17 then raise exception '骑得太快了，像坐车。看一下公里和时间'; end if;
  if p_ts + coalesce(p_s, 0) > 57600 then raise exception '一天运动超过 16 小时，不像真的。看一下有没有写错'; end if;
end $$;

-- 一个人（p_uid 空 = 全部人）从哪天起的运动 = 记录里的 + 以前在挑战里做的（没有 log 的那些）。p_pub = 给别人看：拿掉 priv
create function public.sp_rows(p_uid uuid, p_from date, p_pub boolean) returns table (id uuid, uid uuid, kind text, name text, src text, value int, secs int, day date, note text, at timestamptz, priv boolean, old boolean) language sql stable security definer set search_path = '' as $$
  select l.id, l.uid, l.kind, l.name, l.src, l.value, l.secs, l.day, l.note, l.at, l.priv, false from public.sp_logs l
    where (p_uid is null or l.uid = p_uid) and l.day >= p_from and not (p_pub and l.priv)
  union all
  select p.id, p.uid, c.kind, null, case p.src when 'app' then 'self' else p.src end, p.value, p.secs, p.day, nullif(p.note, ''), p.started_at, c.vis = 'in', true from public.ch_proofs p join public.ch_challenges c on c.id = p.ch
    where (p_uid is null or p.uid = p_uid) and p.log is null and p.day >= p_from and (p.src <> 'app' or p.by_uid is not null) and not (p_pub and c.vis = 'in')
$$;

-- 一个人的清单（新的在前面）。c = 算进几个挑战
create function public.sp_list(p_uid uuid, p_from date, p_pub boolean) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'k', r.kind, 'n', r.name, 'src', r.src, 'v', r.value, 's', r.secs, 'd', r.day, 't', r.note)
      || case when p_pub then '{}'::jsonb else jsonb_build_object('priv', r.priv, 'old', r.old, 'c', case when r.old then 1 else (select count(*) from public.ch_proofs p where p.log = r.id) end) end
    order by r.day desc, r.at desc, r.id), '[]') from public.sp_rows(p_uid, p_from, p_pub) r
$$;

-- 存好之后回什么：这一笔 + 算进了哪几个挑战
create function public.sp_out(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', l.id, 'k', l.kind, 'n', l.name, 'src', l.src, 'v', l.value, 's', l.secs, 'd', l.day, 't', l.note,
    'chs', coalesce((select jsonb_agg(c.code order by c.id) from public.ch_proofs p join public.ch_challenges c on c.id = p.ch where p.log = l.id), '[]')) from public.sp_logs l where l.id = p_id
$$;

-- 算进正在进行、同一种、那天在里面的挑战。自己填的 started_at 写最早的时间：不会跟镜头那种「同一段时间」撞到
create function public.sp_count(p_id uuid) returns void language sql security definer set search_path = '' as $$
  insert into public.ch_proofs (id, ch, uid, src, started_at, day, value, secs, log)
    select gen_random_uuid(), c.id, l.uid, l.src, case l.src when 'self' then '-infinity'::timestamptz else l.at end, l.day, l.value, l.secs, l.id
      from public.sp_logs l join public.ch_members m on m.uid = l.uid join public.ch_challenges c on c.id = m.ch
      where l.id = p_id and l.value is not null and c.state = 'live' and c.kind = l.kind and l.day between c.start_on and c.start_on + c.days - 1
    on conflict (log, ch) do nothing
$$;

-- ───────── 手机叫的 ─────────
-- 自己填（没有 camera）
create function public.sp_add(p_id uuid, p_kind text, p_value int, p_secs int, p_day date, p_note text default null, p_name text default null, p_priv boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); td date := public.ch_day(public.ch_now()); l public.sp_logs; nm text; s int := p_secs; tv bigint; ts bigint;
begin
  if p_id is null then raise exception '没有号码'; end if;
  perform 1 from public.pp_people where id = u for no key update;    -- 同一个人两台手机同时存：一个一个来
  select * into l from public.sp_logs where id = p_id;
  if found then
    if l.uid <> u or l.src <> 'self' then raise exception '号码不对，再记一次'; end if;
    return public.sp_out(p_id);                                       -- 重送：回第一次存的那一笔
  end if;
  if p_day is null or p_day > td then raise exception '还没到那一天'; end if;
  if p_day < td - 7 then raise exception '只可以补记前 7 天'; end if;
  if p_kind = 'other' then nm := public.sp_text(p_name, 12); if nm is null then raise exception '写什么运动'; end if; end if;
  if p_kind = 'plank' then s := p_value; end if;
  if (select count(*) from public.sp_logs where uid = u and day = p_day) >= 30 then raise exception '一天最多记 30 笔'; end if;
  select coalesce(sum(r.value) filter (where r.kind = p_kind), 0), coalesce(sum(r.secs), 0) into tv, ts from public.sp_rows(u, p_day, false) r where r.day = p_day;
  perform public.sp_check(p_kind, p_value, s, tv, ts);
  insert into public.sp_logs (id, uid, kind, name, src, at, day, value, secs, note, priv)
    values (p_id, u, p_kind, nm, 'self', public.ch_now(), p_day, case when p_kind in ('ball', 'gym', 'other') then null else p_value end, s, public.sp_text(p_note, 24), coalesce(p_priv, false));
  if p_day = td then perform public.sp_count(p_id); end if;          -- 补记的只进记录
  return public.sp_out(p_id);
end $$;

-- 开镜头 / 开始跑：服务器先记下时间，之后才知道手机讲的「做了几分钟」有没有可能（跟 ch_begin 一样）
create function public.sp_begin(p_id uuid, p_kind text) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); t timestamptz := public.ch_now();
begin
  if p_id is null then raise exception '没有号码'; end if;
  if p_kind is null or p_kind not in ('push', 'squat', 'plank', 'run') then raise exception '这种运动要自己填'; end if;
  delete from public.sp_logs where uid = u and day is null and at < t - interval '2 days';   -- 开了没做完的，不用留
  if (select count(*) from public.sp_logs where uid = u and src <> 'self' and at > t - interval '1 day') >= 100 then raise exception '今天开始太多次了'; end if;
  if (select count(*) from public.sp_logs where uid = u and day = public.ch_day(t)) >= 30 then raise exception '一天最多记 30 笔'; end if;
  insert into public.sp_logs (id, uid, kind, src, at) values (p_id, u, p_kind, case p_kind when 'run' then 'gps' else 'cam' end, t) on conflict (id) do nothing;
  return true;
end $$;

-- 做完：检查跟 ch_save 一样，再算进挑战
create function public.sp_save(p_id uuid, p_value int, p_secs int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); l public.sp_logs; t timestamptz := public.ch_now(); dd date;
begin
  perform 1 from public.pp_people where id = u for no key update;
  select * into l from public.sp_logs where id = p_id and uid = u and src <> 'self' for update;
  if not found then raise exception '找不到这一次的记录'; end if;
  if l.day is not null then return public.sp_out(p_id); end if;       -- 重送：当作已经存好
  if p_value is null or p_value < 1 or p_secs is null or p_secs < 1 then raise exception '没有做到东西，不用存'; end if;
  if p_secs > extract(epoch from t - l.at) + 5 or t - l.at > interval '12 hours' then raise exception '时间不对，这一次不能算'; end if;
  if l.kind in ('push', 'squat') and (p_value > 2000 or p_value > p_secs * 2) then raise exception '做得太快了，这一次不能算'; end if;
  if l.kind = 'plank' and (p_value > 7200 or p_value > p_secs + 2) then raise exception '秒数不对，这一次不能算'; end if;
  if l.kind = 'run' and (p_value > 60000 or p_value > p_secs * 6.5) then raise exception '太快了，不像跑步，这一次不能算'; end if;
  dd := public.ch_day(least(t, l.at + make_interval(secs => p_secs)));
  if dd <> public.ch_day(t) and t > l.at + make_interval(secs => p_secs + 600) then raise exception '太迟送到，这一次不能算'; end if;
  if exists (select 1 from public.sp_rows(u, dd - 1, false) q where q.src <> 'self' and q.at < l.at + make_interval(secs => greatest(p_secs - 5, 1)) and l.at < q.at + make_interval(secs => greatest(q.secs - 5, 1))) then raise exception '同一段时间已经算过了'; end if;
  if (select count(*) from public.sp_logs where uid = u and day = dd) >= 30 then raise exception '一天最多记 30 笔'; end if;
  update public.sp_logs set day = dd, value = p_value, secs = p_secs where id = p_id;
  perform public.sp_count(p_id);
  return public.sp_out(p_id);
end $$;

-- 删自己的。算进挑战的，那天过了就不能删（钱的数不可以倒回去变）
create function public.sp_del(p_id uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); td date := public.ch_day(public.ch_now());
begin
  perform 1 from public.pp_people where id = u for no key update;
  if not exists (select 1 from public.sp_logs where id = p_id and uid = u) then
    if exists (select 1 from public.ch_proofs where id = p_id and uid = u) then raise exception '这一次是在挑战里做的，不能删'; end if;
    return true;                                                      -- 已经删了 / 不是你的：什么都不做
  end if;
  if exists (select 1 from public.ch_proofs where log = p_id and day < td) then raise exception '这一笔算进挑战了，那天过了就不能删'; end if;
  delete from public.ch_proofs where log = p_id;
  delete from public.sp_logs where id = p_id;
  return true;
end $$;

-- 打开记录页：我这 30 天的 + 今天谁做了什么
create function public.sp_home() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.ch_me(); td date := public.ch_day(public.ch_now());
begin
  return jsonb_build_object('today', td, 'logs', public.sp_list(u, td - 29, false), 'pals',
    (select coalesce(jsonb_agg(jsonb_build_object('pid', e.pid, 'name', e.name, 'ch', e.ch, 'cv', e.cv, 'logs', public.sp_list(x.uid, td, true)) order by x.at desc, x.uid), '[]')
      from (select r.uid, max(r.at) as at from public.sp_rows(null, td, true) r where r.uid <> u group by r.uid order by 2 desc, 1 limit 30) x join public.pp_people e on e.id = x.uid));
end $$;

-- 点一个朋友：他这 30 天的
create function public.sp_who(p_pid text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.ch_me(); td date := public.ch_day(public.ch_now());
begin
  return (select jsonb_build_object('pid', e.pid, 'name', e.name, 'ch', e.ch, 'cv', e.cv, 'today', td, 'logs', public.sp_list(e.id, td - 29, e.id <> u)) from public.pp_pids q join public.pp_people e on e.id = q.uid where q.pid = p_pid);
end $$;

-- ───────── 挑战：每个人多一串 self（只有参加的人看得到；ch_look 本来就只拿 vals）─────────
create or replace function public.ch_state(p_id bigint, p_uid uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  c public.ch_challenges; u uuid[]; amts int[]; n int; today date := public.ch_day(public.ch_now()); over_d int := 0; done boolean[] := '{}';
  lost int[]; got int[]; net int[]; fin boolean := false; ppl jsonb; claims jsonb; pay jsonb := '[]';
begin
  select * into c from public.ch_challenges where id = p_id;
  select array_agg(uid order by seat), array_agg(amount order by seat), count(*) into u, amts, n from public.ch_members where ch = c.id;
  lost := array_fill(0, array[n]); got := lost;
  if c.state = 'live' then
    over_d := least(c.days, greatest(0, public.ch_day(public.ch_now() - interval '10 minutes') - c.start_on)); -- 半夜后留 10 分钟给刚做完、还在送的
    select coalesce(array_agg(x.ok order by x.d, x.i), '{}') into done from (
      select d, i, coalesce((select sum(p.value) from public.ch_proofs p where p.ch = c.id and p.uid = u[i] and p.day = c.start_on + (d - 1) and (p.src <> 'app' or p.by_uid is not null)), 0) >= c.target as ok
      from generate_series(1, over_d) d, generate_series(1, n) i) x;
    select r.lost, r.got into lost, got from public.ch_nets(amts, c.days, done) r;
    fin := over_d = c.days and not exists (select 1 from public.ch_proofs p where p.ch = c.id and p.src = 'app' and p.by_uid is null and p.day + 1 >= today);
  end if;
  select array_agg(got[i] - lost[i] order by i) into net from generate_series(1, n) i;
  if c.state = 'live' and over_d = c.days then pay := public.ch_transfers(net); end if;
  select jsonb_agg(jsonb_build_object('seat', m.seat, 'name', pe.name, 'ch', pe.ch, 'cv', pe.cv, 'ok', m.agreed_v = c.v, 'amount', m.amount, 'lost', lost[m.i], 'got', got[m.i], 'net', net[m.i],
      'vals', case when c.state = 'live' then (select jsonb_agg(coalesce((select sum(p.value) from public.ch_proofs p where p.ch = c.id and p.uid = m.uid and p.day = c.start_on + (d - 1) and (p.src <> 'app' or p.by_uid is not null)), 0) order by d) from generate_series(1, c.days) d) else '[]'::jsonb end,
      'self', case when c.state = 'live' then (select jsonb_agg(coalesce((select sum(p.value) from public.ch_proofs p where p.ch = c.id and p.uid = m.uid and p.day = c.start_on + (d - 1) and p.src = 'self'), 0) order by d) from generate_series(1, c.days) d) else '[]'::jsonb end) order by m.i)
    into ppl from (select mm.*, (row_number() over (order by mm.seat))::int as i from public.ch_members mm where mm.ch = c.id) m join public.pp_people pe on pe.id = m.uid;
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'who', array_position(u, p.uid) - 1, 'd', p.day - c.start_on + 1, 'value', p.value, 'secs', p.secs, 'note', p.note, 'by', array_position(u, p.by_uid) - 1, 'open', p.by_uid is null and today <= p.day + 1) order by p.day, p.started_at, p.id), '[]')
    into claims from public.ch_proofs p where p.ch = c.id and p.src = 'app';
  return jsonb_build_object('code', c.code, 'kind', c.kind, 'target', c.target, 'days', c.days, 'start', c.start_on, 'amount', c.amount, 'state', c.state, 'vis', c.vis, 'v', c.v,
    'today', today, 'day', today - c.start_on + 1, 'over', over_d, 'final', fin, 'me', coalesce(array_position(u, p_uid) - 1, -1), 'owner', array_position(u, c.owner) - 1, 'people', ppl, 'claims', claims, 'pay', pay);
end $$;

-- 函数：先全部关掉，再只开手机要用的给「登入了的人」
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname like 'sp\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('sp_add', 'sp_begin', 'sp_save', 'sp_del', 'sp_home', 'sp_who') then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;

commit;
