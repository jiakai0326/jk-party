-- 2026-12-24 18:05 已在 jk-party（eyxmacwkdylpfapbketz）跑过（Jia Kai 说可以）。每一场的数据和评分。
-- 每一场的详细数据和评分（先给勾勾乐用，别的游戏以后也可以用）。只加新的，不动旧的表。

create table if not exists party_matches (
  k     text primary key,              -- 同一场同一个人只算一次
  pid   text not null,                 -- 玩家 id（手机或账号）
  game  text not null,                 -- 游戏 key，例如 hook
  name  text not null default '',
  score numeric(4,1) not null,         -- 这一场的评分 0–10
  d     jsonb not null default '{}',   -- 数据，全部是数字，例如 {"shot":12,"hit":7,"ko":3}
  at    timestamptz not null default now()
);
create index if not exists party_matches_gp on party_matches (game, pid, at desc);
alter table party_matches enable row level security;

create or replace function party_match_add(p_pid text, p_name text, p_game text, p_score numeric, p_d jsonb, p_key text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_pid is null or length(p_pid) > 64 or p_game is null or length(p_game) > 24 or p_key is null or length(p_key) > 120
     or p_score is null or p_score < 0 or p_score > 10
     or p_d is null or jsonb_typeof(p_d) <> 'object' or length(p_d::text) > 1000 then return; end if;
  insert into party_matches(k, pid, game, name, score, d)
  values (p_key, p_pid, p_game, left(coalesce(p_name, ''), 24), round(p_score, 1), p_d)
  on conflict (k) do nothing;
end $$;

-- 看评分表：rating = 最近 20 场的平均；d = 每样数据加起来
create or replace function party_match_board(p_game text)
returns table(pid text, name text, n bigint, rating numeric, best numeric, d jsonb)
language sql security definer set search_path = public as $$
  with r as (
    select m.*, row_number() over (partition by m.pid order by m.at desc) rn from party_matches m where m.game = p_game
  ), a as (
    select r.pid, (array_agg(r.name order by r.at desc))[1] name, count(*) n,
           round(avg(r.score) filter (where r.rn <= 20), 1) rating, max(r.score) best
    from r group by r.pid
  ), t as (
    select x.pid, jsonb_object_agg(x.key, x.v) d from (
      select r.pid, e.key, sum((e.value #>> '{}')::numeric) v
      from r cross join lateral jsonb_each(r.d) e where jsonb_typeof(e.value) = 'number' group by r.pid, e.key
    ) x group by x.pid
  )
  select a.pid, a.name, a.n, a.rating, a.best, coalesce(t.d, '{}'::jsonb)
  from a left join t on t.pid = a.pid order by a.rating desc, a.n desc limit 500
$$;

grant execute on function party_match_add(text, text, text, numeric, jsonb, text) to anon, authenticated;
grant execute on function party_match_board(text) to anon, authenticated;
