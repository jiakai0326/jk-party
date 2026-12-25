-- 👤 账号（草稿 2026-12-25）：还没有在真的数据库跑过。Jia Kai 看过、说可以，才在 jk-party 那个 project 跑。
-- 只加新的 pp_ 表和函数，不改派对游戏原来的表和函数，也不改旧的成绩（一行都不搬、不删）。
--
-- 用一句话讲：
--   • 每个 email 一个账号：名字、人物、一个「成绩号码」（pid）。名字不能跟别人一样。
--   • 旧成绩都还记在原来的号码下面。这里只多记一张「哪个号码是谁的」，看排行时才加在一起，所以接错了可以还原。
--   • 手机不能直接写表，只能叫下面的函数，而且只能改自己的。
--   • 旧的名字户口（jk_login）：一定要旧密码对才接得到。
--   • 手机自己的号码：本来就没有密码，而且排行榜看得到，所以没有办法证明。规矩是「先接先得、一个号码只能给一个人、一个人最多 6 个」，被人抢了超级管理可以拿回来（pp_admin_free）。

begin;

-- ───────── 1. 表 ─────────
create table public.pp_people (
  id uuid primary key,                                        -- email / Google 登入的人的号码（auth.uid()）。特地不连去 auth.users：删登入户口不会弄掉成绩
  name text not null default '' check (char_length(name) between 1 and 12),
  nkey text generated always as (lower(replace(name, ' ', ''))) stored unique, -- 「Jia Kai」和「jiakai」算同一个名字
  ch text not null default '' check (ch ~ '^[^<>"''&\\]{0,24}$'), -- 人物
  cv int check (cv between 0 and 40),                         -- 第几种颜色，空 = 自动
  pid text not null default '',                               -- 主要的成绩号码。app 里的 me.id 就是它，换手机也跟着走
  at timestamptz not null default now()
);
create table public.pp_pids (                                 -- 哪个成绩号码是谁的
  pid text primary key check (pid ~ '^[A-Za-z0-9_-]{1,64}$'),
  uid uuid not null references public.pp_people (id) on delete cascade,
  how text not null check (how in ('new', 'phone', 'old')),   -- new = 新开的，phone = 手机原来的，old = 旧的名字户口（有密码）
  at timestamptz not null default now()
);
create index pp_pids_uid on public.pp_pids (uid);
create table public.pp_old (                                  -- 旧户口的钥匙：换手机时还给他本人，旧排行榜才能继续记。只有函数看得到
  uid uuid primary key references public.pp_people (id) on delete cascade,
  acct jsonb not null
);

-- ───────── 2. 里面用的小函数（外面叫不到）─────────
create function public.pp_uid() returns uuid language plpgsql stable set search_path = '' as $$
declare u uuid := (select auth.uid());
begin if u is null then raise exception '要先登入'; end if; return u; end $$;

create function public.pp_clean(p_name text) returns text language sql immutable set search_path = '' as   -- 拿掉看不见的字（不然可以做一个看起来一样的名字）
$$ select left(btrim(regexp_replace(regexp_replace(coalesce(p_name, ''), '[\u0001-\u001f\u007f-\u00a0\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u2000-\u200f\u2028-\u202f\u205f-\u206f\u2800\u3000\u3164\ufe00-\ufe0f\ufeff\uffa0]', ' ', 'g'), ' +', ' ', 'g')), 12) $$;

create function public.pp_view(p_uid uuid) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('name', p.name, 'ch', p.ch, 'cv', p.cv, 'pid', p.pid, 'old', (select o.acct from public.pp_old o where o.uid = p.id),
     'phones', (select count(*) from public.pp_pids q where q.uid = p.id and q.how = 'phone')) from public.pp_people p where p.id = p_uid $$;

-- 旧户口只看钥匙（手机里还登入着的人不用再打密码）。
-- ⚠️ 草稿不知道旧户口的表叫什么，所以现在一律回「不知道」= 要打旧密码。看过真的 jk_login 之后，只要换这一个函数里面的一行。
create function public.pp_old_by_token(p_token text) returns jsonb language sql stable set search_path = '' as $$ select null::jsonb $$;

-- ───────── 3. 手机叫的函数（要登入）─────────
create function public.pp_me() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin return public.pp_view(public.pp_uid()); end $$;         -- 还没写名字 = 空

-- 第一次登入：写名字 + 接这台手机原来的号码。号码已经是别人的 / 不像手机的号码 → 给一个新的
create function public.pp_start(p_name text, p_ch text default '', p_cv int default null, p_pid text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.pp_uid(); nm text := public.pp_clean(p_name); n int; np text; taken boolean := false;
begin
  if exists (select 1 from public.pp_people where id = u and pid <> '') then return public.pp_view(u); end if;    -- 按两下 / 重送：照旧
  if nm = '' then raise exception '先写你的名字'; end if;
  begin
    insert into public.pp_people (id, name, ch, cv) values (u, nm, coalesce(p_ch, ''), p_cv) on conflict (id) do update set name = excluded.name, ch = excluded.ch, cv = excluded.cv;
    if (select pid from public.pp_people where id = u) <> '' then return public.pp_view(u); end if;     -- 刚好同一秒按了两次
  exception when unique_violation then
    raise exception '这个名字有人用了，加一个字';
  end;
  if p_pid ~ '^[a-z0-9]{4,10}$' and p_pid ~ '[a-z]' then
    insert into public.pp_pids (pid, uid, how) values (p_pid, u, 'phone') on conflict (pid) do nothing; get diagnostics n = row_count;
    if n = 1 then np := p_pid; else taken := true; end if;
  end if;
  if np is null then np := 'p' || replace(gen_random_uuid()::text, '-', ''); insert into public.pp_pids (pid, uid, how) values (np, u, 'new'); end if;
  update public.pp_people set pid = np where id = u;
  return public.pp_view(u) || jsonb_build_object('taken', taken);
end $$;

-- 改自己的名字 / 人物。没有写「改谁的」这个参数，所以改不到别人
create function public.pp_save(p_name text default null, p_ch text default null, p_cv int default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.pp_uid(); nm text := public.pp_clean(p_name);
begin
  if p_name is not null and nm = '' then raise exception '先写你的名字'; end if;
  begin
    update public.pp_people set name = case when p_name is null then name else nm end, ch = coalesce(p_ch, ch), cv = case when p_ch is null then cv else p_cv end where id = u;
  exception when unique_violation then raise exception '这个名字有人用了，加一个字'; end;
  if not found then raise exception '先写你的名字'; end if;
  return public.pp_view(u);
end $$;

-- 在第二台手机登入：把那台手机原来的成绩也接过来
create function public.pp_link(p_pid text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.pp_uid(); own uuid;
begin
  perform 1 from public.pp_people where id = u for update; if not found then raise exception '先写你的名字'; end if;
  if p_pid is null or p_pid !~ '^[a-z0-9]{4,10}$' or p_pid !~ '[a-z]' then return public.pp_view(u); end if;   -- 旧户口的号码不走这里，要密码
  select uid into own from public.pp_pids where pid = p_pid;
  if own = u then return public.pp_view(u); end if;
  if own is not null then return public.pp_view(u) || jsonb_build_object('taken', true); end if;
  if (select count(*) from public.pp_pids where uid = u and how = 'phone') >= 6 then return public.pp_view(u) || jsonb_build_object('full', true); end if;
  insert into public.pp_pids (pid, uid, how) values (p_pid, u, 'phone') on conflict (pid) do nothing;
  if not found then return public.pp_view(u) || jsonb_build_object('taken', true); end if;
  return public.pp_view(u);
end $$;

-- 接旧的名字户口：给旧密码（或手机里的钥匙）。对了，主要号码就换成旧户口的，旧排行榜继续记
create function public.pp_link_old(p_name text default null, p_pw text default null, p_token text default null) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := public.pp_uid(); a jsonb; oid text; own uuid;
begin
  perform 1 from public.pp_people where id = u for update; if not found then raise exception '先写你的名字'; end if;
  if p_token is not null and p_token <> '' then a := public.pp_old_by_token(p_token); end if;
  if a is null then
    if coalesce(p_pw, '') = '' then return public.pp_view(u) || jsonb_build_object('need_pw', true); end if;
    a := to_jsonb(public.jk_login(p_name => p_name, p_pw => p_pw));                    -- 密码不对，jk_login 自己会停在这里
  end if;
  oid := a ->> 'id'; if oid is null or oid !~ '^[A-Za-z0-9_-]{1,64}$' then raise exception '旧户口的名字或密码不对'; end if;
  if exists (select 1 from public.pp_pids where uid = u and how = 'old' and pid <> oid) then raise exception '你已经接了另一个旧户口'; end if;
  insert into public.pp_pids (pid, uid, how) values (oid, u, 'old') on conflict (pid) do nothing;
  select uid into own from public.pp_pids where pid = oid;
  if own <> u then raise exception '这个旧户口已经接在别的 email 上'; end if;
  insert into public.pp_old (uid, acct) values (u, jsonb_build_object('id', a -> 'id', 'name', a -> 'name', 'token', a -> 'token')) on conflict (uid) do update set acct = excluded.acct;
  update public.pp_people set pid = oid where id = u;
  return public.pp_view(u);
end $$;

-- ───────── 4. 排行榜：跟原来的一样，只是同一个人的几个号码加在一起，名字用现在的 ─────────
create function public.pp_stat_board(p_game text default null) returns table (pid text, name text, game text, plays int, wins int, top3 int, pts int, last_at timestamptz) language sql stable security definer set search_path = '' as $$
  select x.pid, coalesce(max(x.pname), (array_agg(x.name order by x.last_at desc))[1]), x.game, sum(x.plays)::int, sum(x.wins)::int, sum(x.top3)::int, sum(x.pts)::int, max(x.last_at)
  from (select coalesce(p.pid, s.pid) as pid, p.name as pname, s.name, s.game, s.plays, s.wins, s.top3, s.pts, s.last_at
        from public.party_stats s left join public.pp_pids q on q.pid = s.pid left join public.pp_people p on p.id = q.uid where p_game is null or s.game = p_game) x
  group by x.pid, x.game order by 7 desc, 5 desc limit 1000 $$;

create function public.pp_match_board(p_game text) returns table (pid text, name text, n bigint, rating numeric, best numeric, d jsonb) language sql stable security definer set search_path = '' as $$
  with r as (
    select m.*, row_number() over (partition by m.who order by m.at desc) rn from (
      select coalesce(p.pid, t.pid) as who, p.name as pname, t.name, t.score, t.d, t.at from public.party_matches t left join public.pp_pids q on q.pid = t.pid left join public.pp_people p on p.id = q.uid where t.game = p_game) m
  ), a as (
    select r.who, coalesce(max(r.pname), (array_agg(r.name order by r.at desc))[1]) as nm, count(*) as n, round(avg(r.score) filter (where r.rn <= 20), 1) as rating, max(r.score) as best from r group by r.who
  ), t as (
    select x.who, jsonb_object_agg(x.key, x.v) as d from (select r.who, e.key, sum((e.value #>> '{}')::numeric) as v from r cross join lateral jsonb_each(r.d) e where jsonb_typeof(e.value) = 'number' group by r.who, e.key) x group by x.who
  )
  select a.who, a.nm, a.n, a.rating, a.best, coalesce(t.d, '{}'::jsonb) from a left join t on t.who = a.who order by a.rating desc, a.n desc limit 500 $$;

-- ───────── 5. 超级管理：有人接错 / 抢了别人的号码，拿回来（用原来的超级密码）─────────
create function public.pp_admin_free(pw text, p_pid text) returns text language plpgsql security definer set search_path = public, extensions as $$
declare q public.pp_pids; nm text; np text;
begin
  if public.party_super(pw) is not true then raise exception '密码不对'; end if;
  select * into q from public.pp_pids where pid = p_pid for update; if not found then return null; end if;
  select name into nm from public.pp_people where id = q.uid;
  delete from public.pp_pids where pid = p_pid; if q.how = 'old' then delete from public.pp_old where uid = q.uid; end if;
  if exists (select 1 from public.pp_people where id = q.uid and pid = p_pid) then
    np := 'p' || replace(gen_random_uuid()::text, '-', ''); insert into public.pp_pids (pid, uid, how) values (np, q.uid, 'new'); update public.pp_people set pid = np where id = q.uid;
  end if;
  return nm;                                                   -- 回传刚才是谁拿着
end $$;

-- ───────── 6. 锁 ─────────
alter table public.pp_people enable row level security;
alter table public.pp_pids enable row level security;
alter table public.pp_old enable row level security;
revoke all on public.pp_people, public.pp_pids, public.pp_old from public, anon, authenticated;
grant select on public.pp_people to authenticated;             -- 只看得到自己那一行；没有写的权限，也没有写的 policy
create policy pp_people_mine on public.pp_people for select to authenticated using (id = (select auth.uid()));

-- 函数：先全部关掉，再只开手机要用的
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname like 'pp\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('pp_me', 'pp_start', 'pp_save', 'pp_link', 'pp_link_old') then execute format('grant execute on function %s to authenticated', f.sig); end if;
    if f.proname in ('pp_stat_board', 'pp_match_board', 'pp_admin_free') then execute format('grant execute on function %s to anon, authenticated', f.sig); end if;
  end loop;
end $$;

commit;

-- ───────── 跟挑战共用一张名字表 ─────────
-- 挑战的草稿（docs/challenge_sql_draft.sql）不改也可以跑，两边不会撞。最好共用：先跑这一份，再跑挑战那份，挑战那份只改两样：
--   ① 删掉「create table public.ch_people (…);」   ② 其他的 ch_people 全部换成 pp_people
-- test/t_social_sql.js 会照这样做一次，确定跑得过。
