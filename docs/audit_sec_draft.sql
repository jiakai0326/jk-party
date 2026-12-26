-- 草稿，没有跑过。只给 jk-party 用。要 Jia Kai 点头才跑。先跑 docs/run_2026-12-26.sql，新版 app（登入的人用自己的登入送成绩）上线一两天后再跑这份。
-- 做什么：成绩只收样子对的；登入的人用自己的登入送；一个号码一天最多 400 局。旧的成绩一行都不动，没登入的朋友照样记。
begin;

create or replace function public.party_stat_add(p_pid text, p_name text, p_game text, p_rank int, p_key text) returns void language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  if p_pid is null or p_pid !~ '^[A-Za-z0-9_-]{1,64}$' or p_game is null or p_game !~ '^[A-Za-z0-9_]{1,24}$' or p_key is null or length(p_key) > 120
     or p_key !~ '^[A-Z]{4}:[0-9]{1,6}:[0-9]{13}:[^:]+$' or split_part(p_key, ':', 4) <> p_pid then return; end if;
  select uid into o from public.pp_pids where pid = p_pid; if found and o is distinct from auth.uid() then return; end if;
  if (select count(*) from party_stat_keys where split_part(k, ':', 4) = p_pid and at > now() - interval '1 day') >= 400 then return; end if;
  insert into party_stat_keys(k) values (p_key) on conflict do nothing;
  if not found then return; end if;
  insert into party_stats(pid, game, name, plays, wins, top3, pts, last_at)
  values (p_pid, p_game, left(coalesce(p_name, ''), 24), 1, coalesce((p_rank = 1)::int, 0), coalesce((p_rank between 1 and 3)::int, 0), case when p_rank between 1 and 3 then 4 - p_rank else 0 end, now())
  on conflict (pid, game) do update set
    name = excluded.name, plays = party_stats.plays + 1, wins = party_stats.wins + excluded.wins,
    top3 = party_stats.top3 + excluded.top3, pts = party_stats.pts + excluded.pts, last_at = now();
end $$;

create or replace function public.party_match_add(p_pid text, p_name text, p_game text, p_score numeric, p_d jsonb, p_key text) returns void language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  if p_pid is null or p_pid !~ '^[A-Za-z0-9_-]{1,64}$' or p_game is null or p_game !~ '^[A-Za-z0-9_]{1,24}$' or p_key is null or length(p_key) > 120 or right(p_key, length(p_pid) + 1) <> ':' || p_pid
     or p_score is null or p_score < 0 or p_score > 10
     or p_d is null or jsonb_typeof(p_d) <> 'object' or length(p_d::text) > 1000 then return; end if;
  select uid into o from public.pp_pids where pid = p_pid; if found and o is distinct from auth.uid() then return; end if;
  if (select count(*) from party_matches where game = p_game and pid = p_pid and at > now() - interval '1 day') >= 400 then return; end if;
  insert into party_matches(k, pid, game, name, score, d)
  values (p_key, p_pid, p_game, left(coalesce(p_name, ''), 24), round(p_score, 1), p_d)
  on conflict (k) do nothing;
end $$;

commit;

-- 退回：再跑一次 docs/stats_sql_draft.sql 的 party_stat_add 和 docs/match_sql_draft.sql 的 party_match_add（两个都是 create or replace，资料不会动）。
