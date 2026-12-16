-- 草稿（2026-12-16）：每个人的游戏数据表。还没跑，要 Jia Kai 看过说可以才在 jk-party（eyxmacwkdylpfapbketz）跑。
-- 不用登录：用手机上的玩家 id（pg.pid）；有登录的人用账号 id，换手机也跟着走。
-- 只开两个函数给网页用，表本身不开放直接读写。

create table if not exists party_stats (
  pid     text not null,              -- 玩家 id（手机或账号）
  game    text not null,              -- 游戏 key，例如 dunk / hook / tug
  name    text not null default '',   -- 最后用的名字
  plays   int  not null default 0,    -- 玩了几局
  wins    int  not null default 0,    -- 第一名（或赢的那队）几次
  top3    int  not null default 0,    -- 前三几次
  pts     int  not null default 0,    -- 分数：第一 3、第二 2、第三 1
  last_at timestamptz not null default now(),
  primary key (pid, game)
);
alter table party_stats enable row level security;

-- 同一局同一个人只算一次（网路重试不会重复加）
create table if not exists party_stat_keys (k text primary key, at timestamptz not null default now());
alter table party_stat_keys enable row level security;

create or replace function party_stat_add(p_pid text, p_name text, p_game text, p_rank int, p_key text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_pid is null or length(p_pid) > 64 or p_game is null or length(p_game) > 24 or p_key is null or length(p_key) > 120 then return; end if;
  insert into party_stat_keys(k) values (p_key) on conflict do nothing;
  if not found then return; end if;
  insert into party_stats(pid, game, name, plays, wins, top3, pts, last_at)
  values (p_pid, p_game, left(coalesce(p_name, ''), 24), 1,
          (p_rank = 1)::int, (p_rank between 1 and 3)::int,
          case when p_rank between 1 and 3 then 4 - p_rank else 0 end, now())
  on conflict (pid, game) do update set
    name = excluded.name, plays = party_stats.plays + 1, wins = party_stats.wins + excluded.wins,
    top3 = party_stats.top3 + excluded.top3, pts = party_stats.pts + excluded.pts, last_at = now();
end $$;

-- 看数据表：全部人（或一个游戏）的战绩
create or replace function party_stat_board(p_game text default null)
returns table(pid text, name text, game text, plays int, wins int, top3 int, pts int, last_at timestamptz)
language sql security definer set search_path = public as $$
  select pid, name, game, plays, wins, top3, pts, last_at from party_stats
  where p_game is null or game = p_game order by pts desc, wins desc limit 1000
$$;

grant execute on function party_stat_add(text, text, text, int, text) to anon, authenticated;
grant execute on function party_stat_board(text) to anon, authenticated;
