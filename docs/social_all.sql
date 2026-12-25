-- 🎉 朋友局：登入 + 挑战，一份跑完（2026-12-25）。还没有跑过。只在 jk-party 这个 project 跑，不要跑在别的 project。
--
-- 怎样跑：Supabase → jk-party → SQL Editor → 整份贴进去 → Run。看到 Success 就好了。
-- 有红字 = 整份都没有生效，什么都没变，截图给 AI 就好。跑第二次会说「已经有了」，也是什么都没变。
--
-- 会加什么：
--   1. 账号：每个 email 一个名字、一个人物。名字不能跟别人一样。
--   2. 旧成绩接过来：记住「哪个号码是谁的」。旧的名字户口要旧密码对才接得到。
--   3. 排行榜：同一个人用过几台手机，成绩加在一起看。
--   4. 挑战：朋友一起做俯卧撑、跑步，谁做了多少，最后谁给谁多少（只算数，钱不经过这里）。
--
-- 不会动什么：
--   • 现在的房间、成绩、排行、旧户口、超级密码：一行都不改，一个都不删。
--   • 现在的 app：跑完照样玩，看不出不同。要等 AI 打开开关，新功能才出现。
--
-- 不要了怎样退回：先叫 AI 关开关（资料留着）。真的要拿干净才跑 social_undo.sql。
--
-- 谁看得到、谁改得到：
--   • 手机不能直接写这些表，只能叫下面写好的函数，而且只能改自己的。
--   • 放多少钱、谁给谁，只有参加那个挑战的人看得到。
--
-- 不要改这一份：它是从 social_sql_draft.sql 和 challenge_sql_draft.sql 拼出来的（node test/mk_social_all.js）。

begin;

-- ═════════════ 第一部分：账号 ═════════════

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
grant select (id, name, ch, cv) on public.pp_people to authenticated; -- 只看得到自己那一行；没有写的权限，也没有写的 policy
create policy pp_people_mine on public.pp_people for select to authenticated using (id = (select auth.uid()));

-- 函数：先全部关掉，再只开手机要用的
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname like 'pp\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('pp_me', 'pp_start', 'pp_save', 'pp_link', 'pp_link_old') then execute format('grant execute on function %s to authenticated', f.sig); end if;
    if f.proname in ('pp_stat_board', 'pp_match_board', 'pp_admin_free') then execute format('grant execute on function %s to anon, authenticated', f.sig); end if;
  end loop;
end $$;

-- ═════════════ 第二部分：挑战 ═════════════

-- ───────── 表 ─────────
create table public.ch_challenges (
  id bigint generated always as identity primary key,
  code text not null unique,
  owner uuid not null references public.pp_people (id),
  kind text not null check (kind in ('push', 'run')),        -- push = 俯卧撑，run = 跑步
  target int not null check (target > 0),                     -- 每天几下 / 每天几米
  days int not null check (days between 1 and 60),
  start_on date not null,
  amount int not null check (amount between 100 and 20000),   -- 每人放多少，单位是仙：RM1 到 RM200
  state text not null default 'open' check (state in ('open', 'live', 'void')), -- open = 等大家同意，live = 开始了，void = 取消
  vis text not null default 'in' check (vis in ('all', 'in')), -- all = 登入了的人都看得到进度，in = 只有参加的人
  v int not null default 1,                                   -- 条件改过几次；改了大家要重新同意
  started_at timestamptz,
  barred uuid[] not null default '{}',                        -- 被请出去的人，不能用同一个链接回来
  at timestamptz not null default now()
);
create index ch_challenges_owner on public.ch_challenges (owner);
create index ch_challenges_vis on public.ch_challenges (id desc) where vis = 'all' and state = 'live';
create table public.ch_members (
  ch bigint not null references public.ch_challenges (id) on delete cascade,
  uid uuid not null references public.pp_people (id),
  seat int not null,                                          -- 加入的先后
  agreed_v int not null,                                      -- 同意的是第几版条件
  amount int not null check (amount between 100 and 20000),   -- 他同意放多少
  at timestamptz not null default now(),
  primary key (ch, uid), unique (ch, seat)
);
create index ch_members_uid on public.ch_members (uid);
create table public.ch_proofs (
  id uuid primary key,                                        -- 手机给的号码：网络不好重送也只算一次
  ch bigint not null references public.ch_challenges (id) on delete cascade,
  uid uuid not null references public.pp_people (id),
  src text not null check (src in ('cam', 'gps', 'app')),     -- 镜头数的 / GPS 量的 / 别的 app 的（要朋友确认）
  started_at timestamptz not null,
  day date,                                                   -- 算哪一天；空 = 开始了还没做完
  value int check (value > 0),                                -- 几下 / 几米
  secs int check (secs > 0),
  by_uid uuid references public.pp_people (id),               -- 谁确认的（只有 app 要）
  note text check (char_length(note) <= 24),
  check (by_uid is null or by_uid <> uid)
);
create index ch_proofs_day on public.ch_proofs (ch, uid, day);
create index ch_proofs_uid on public.ch_proofs (uid);
create index ch_proofs_by on public.ch_proofs (by_uid);

-- ───────── 时间 ─────────
create function public.ch_now() returns timestamptz language sql stable set search_path = '' as $$ select now() $$;
create function public.ch_day(t timestamptz) returns date language sql immutable set search_path = '' as $$ select (t at time zone 'Asia/Kuala_Lumpur')::date $$;

-- ───────── 分钱（只用整数的仙）─────────
create function public.ch_share(amt int, days int, d int) returns int language sql immutable set search_path = '' as
$$ select amt / days + case when d <= amt % days then 1 else 0 end $$;

-- done 是摊平的：第 d 天第 i 个人 = done[(d-1)*n + i]，只放已经结束的天
create function public.ch_nets(amts int[], days int, done boolean[], out lost int[], out got int[]) language plpgsql immutable set search_path = '' as $$
declare n int := cardinality(amts); d int; i int; j int; w int; pot int; s int;
begin
  lost := array_fill(0, array[n]); got := array_fill(0, array[n]);
  for d in 1 .. coalesce(cardinality(done), 0) / n loop
    w := 0; for i in 1 .. n loop if done[(d - 1) * n + i] then w := w + 1; end if; end loop;
    if w = 0 or w = n then continue; end if;                  -- 没有人做 / 大家都做：不用分
    pot := 0;
    for i in 1 .. n loop if not done[(d - 1) * n + i] then s := public.ch_share(amts[i], days, d); lost[i] := lost[i] + s; pot := pot + s; end if; end loop;
    j := 0;
    for i in 1 .. n loop if done[(d - 1) * n + i] then
      got[i] := got[i] + pot / w + case when (j - (d - 1) % w + w) % w < pot % w then 1 else 0 end; j := j + 1;
    end if; end loop;
  end loop;
end $$;

-- 最少次数的「谁给谁」。from / to 是第几个人，从 0 开始
create function public.ch_transfers(net int[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  id int[]; n int; full_m int; m int; q int; i int; b int; a int; c int; s int; sm int[]; best int[]; pick int[]; v int[] := net; grp int[] := '{}'; out_j jsonb := '[]';
begin
  select array_agg(x order by x) into id from generate_subscripts(net, 1) x where net[x] <> 0;
  n := coalesce(cardinality(id), 0); if n = 0 then return out_j; end if;
  if (select sum(x) from unnest(net) x) <> 0 then raise exception 'net does not add up to 0'; end if;
  full_m := (1 << n) - 1; sm := array_fill(0, array[full_m + 1]); best := sm; pick := sm;     -- 位置都 +1
  for m in 1 .. full_m loop
    b := -1;
    for i in 0 .. n - 1 loop if (m >> i) & 1 = 1 then
      q := m # (1 << i); sm[m + 1] := sm[q + 1] + net[id[i + 1]];
      if best[q + 1] > b then b := best[q + 1]; pick[m + 1] := i; end if;
    end if; end loop;
    best[m + 1] := b + case when sm[m + 1] = 0 then 1 else 0 end;
  end loop;
  m := full_m;
  while m > 0 loop
    i := pick[m + 1]; grp := grp || id[i + 1]; m := m # (1 << i);
    if sm[m + 1] = 0 then                                     -- 这一组刚好互相抵掉：欠最多的先给要收最多的
      loop
        select x into a from unnest(grp) x where v[x] < 0 order by v[x], x limit 1;
        exit when a is null;
        select x into c from unnest(grp) x where v[x] > 0 order by v[x] desc, x limit 1;
        s := least(-v[a], v[c]); v[a] := v[a] + s; v[c] := v[c] - s;
        out_j := out_j || jsonb_build_object('from', a - 1, 'to', c - 1, 'sen', s);
      end loop;
      grp := '{}';
    end if;
  end loop;
  return out_j;
end $$;

-- ───────── 里面用的小函数（外面叫不到）─────────
create function public.ch_me() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := (select auth.uid());
begin
  if u is null then raise exception '要先登入'; end if;
  if not exists (select 1 from public.pp_people where id = u) then raise exception '先写你的名字'; end if;
  return u;
end $$;

create function public.ch_check(p_kind text, p_target int, p_days int, p_start date, p_amount int) returns void language plpgsql stable set search_path = '' as $$
begin
  if p_kind is null or p_kind not in ('push', 'run') then raise exception '选俯卧撑或跑步'; end if;
  if p_kind = 'push' and (p_target is null or p_target not between 5 and 1000) then raise exception '俯卧撑每天 5 到 1000 下'; end if;
  if p_kind = 'run' and (p_target is null or p_target not between 500 and 42000) then raise exception '跑步每天 0.5 到 42 公里'; end if;
  if p_days is null or p_days not between 1 and 60 then raise exception '天数 1 到 60 天'; end if;
  if p_amount is null or p_amount not between 100 and 20000 then raise exception '每人 RM1 到 RM200'; end if;
  if p_start is null or p_start < public.ch_day(public.ch_now()) then raise exception '开始日期已经过了，改一个日期'; end if;
  if p_start > public.ch_day(public.ch_now()) + 60 then raise exception '开始日期太远了'; end if;
end $$;

-- 整个挑战现在的样子。画面看到的数字全部从这里来
create function public.ch_state(p_id bigint, p_uid uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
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
      'vals', case when c.state = 'live' then (select jsonb_agg(coalesce((select sum(p.value) from public.ch_proofs p where p.ch = c.id and p.uid = m.uid and p.day = c.start_on + (d - 1) and (p.src <> 'app' or p.by_uid is not null)), 0) order by d) from generate_series(1, c.days) d) else '[]'::jsonb end) order by m.i)
    into ppl from (select mm.*, (row_number() over (order by mm.seat))::int as i from public.ch_members mm where mm.ch = c.id) m join public.pp_people pe on pe.id = m.uid;
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'who', array_position(u, p.uid) - 1, 'd', p.day - c.start_on + 1, 'value', p.value, 'secs', p.secs, 'note', p.note, 'by', array_position(u, p.by_uid) - 1, 'open', p.by_uid is null and today <= p.day + 1) order by p.day, p.started_at, p.id), '[]')
    into claims from public.ch_proofs p where p.ch = c.id and p.src = 'app';
  return jsonb_build_object('code', c.code, 'kind', c.kind, 'target', c.target, 'days', c.days, 'start', c.start_on, 'amount', c.amount, 'state', c.state, 'vis', c.vis, 'v', c.v,
    'today', today, 'day', today - c.start_on + 1, 'over', over_d, 'final', fin, 'me', coalesce(array_position(u, p_uid) - 1, -1), 'owner', array_position(u, c.owner) - 1, 'people', ppl, 'claims', claims, 'pay', pay);
end $$;

-- 给没有参加的人看的那一份：钱、谁给谁、别的 app 的记录全部拿掉，只留进度
create function public.ch_look(s jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select (s - array['amount', 'pay', 'claims', 'me', 'final', 'v']) || jsonb_build_object('me', -1, 'watch', true, 'people',
    (select jsonb_agg(jsonb_build_object('seat', p -> 'seat', 'name', p -> 'name', 'ch', p -> 'ch', 'cv', p -> 'cv', 'vals', p -> 'vals') order by i) from jsonb_array_elements(s -> 'people') with ordinality x (p, i)))
$$;

-- 找挑战 + 锁住那一行：两个人同时按也不会乱
create function public.ch_find(p_code text) returns public.ch_challenges language plpgsql security definer set search_path = '' as $$
declare c public.ch_challenges;
begin
  select * into c from public.ch_challenges where code = upper(trim(p_code)) and state <> 'void' for update;
  if not found then raise exception '找不到这个挑战'; end if;
  return c;
end $$;

create function public.ch_live(p_code text, p_uid uuid) returns public.ch_challenges language plpgsql security definer set search_path = '' as $$
declare c public.ch_challenges := public.ch_find(p_code); t date := public.ch_day(public.ch_now());
begin
  if not exists (select 1 from public.ch_members where ch = c.id and uid = p_uid) then raise exception '你不在这个挑战里'; end if;
  if c.state <> 'live' or t < c.start_on then raise exception '挑战还没开始'; end if;
  if t > c.start_on + c.days - 1 then raise exception '挑战已经结束了'; end if;
  return c;
end $$;

-- ───────── 手机叫的函数 ─────────
create function public.ch_name(p_name text, p_ch text default null, p_cv int default null) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); nm text := public.pp_clean(p_name);
begin
  if u is null then raise exception '要先登入'; end if;
  if nm = '' then raise exception '先写你的名字'; end if;
  if exists (select 1 from public.ch_members a join public.ch_members b on b.ch = a.ch and b.uid <> a.uid join public.pp_people x on x.id = b.uid where a.uid = u and x.name = nm) then raise exception '一起挑战的朋友已经用这个名字'; end if;
  begin
    insert into public.pp_people (id, name, ch, cv) values (u, nm, case when p_ch ~ '^[^<>"''&\\]{0,24}$' then p_ch else '' end, case when p_cv between 0 and 40 then p_cv end) on conflict (id) do update set name = excluded.name, ch = case when excluded.ch = '' then public.pp_people.ch else excluded.ch end, cv = case when excluded.ch = '' then public.pp_people.cv else excluded.cv end;
  exception when unique_violation then raise exception '这个名字有人用了，加一个字'; end;
  return nm;
end $$;

create function public.ch_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); nm text; h text; hv int;
begin
  if u is null then raise exception '要先登入'; end if;
  select name, ch, cv into nm, h, hv from public.pp_people where id = u;
  return jsonb_build_object('name', nm, 'ch', h, 'cv', hv, 'list', coalesce((select jsonb_agg(public.ch_state(x.id, u) order by x.id desc) from (select c.id from public.ch_challenges c join public.ch_members m on m.ch = c.id where m.uid = u and c.state <> 'void' order by c.id desc limit 20) x), '[]'));
end $$;

create function public.ch_get(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.ch_me(); c public.ch_challenges;
begin
  select * into c from public.ch_challenges where code = upper(trim(p_code)) and state <> 'void';
  if not found then raise exception '找不到这个挑战'; end if;
  if c.state <> 'open' and not exists (select 1 from public.ch_members where ch = c.id and uid = u) then
    if c.vis = 'all' and not u = any (c.barred) then return public.ch_look(public.ch_state(c.id, u)); end if;
    raise exception '这个挑战已经开始了，不能再加入';
  end if;
  return public.ch_state(c.id, u);
end $$;

-- 别人的挑战：开始了（结束后再留 3 天）、开的人选了「大家看得到」、自己没有参加
create function public.ch_public() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.ch_me(); t date := public.ch_day(public.ch_now());
begin
  return coalesce((select jsonb_agg(public.ch_look(public.ch_state(x.id, u)) order by x.id desc) from (
    select c.id from public.ch_challenges c where c.state = 'live' and c.vis = 'all' and c.start_on + c.days + 2 >= t and not u = any (c.barred)
      and not exists (select 1 from public.ch_members m where m.ch = c.id and m.uid = u) order by c.id desc limit 20) x), '[]');
end $$;

create function public.ch_create(p_kind text, p_target int, p_days int, p_start date, p_amount int, p_vis text default 'in') returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); b bytea := uuid_send(gen_random_uuid()); cd text := ''; k int; cid bigint;
begin
  perform public.ch_check(p_kind, p_target, p_days, p_start, p_amount);
  if p_vis is null or p_vis not in ('all', 'in') then raise exception '选谁看得到'; end if;
  perform 1 from public.pp_people where id = u for no key update;
  if (select count(*) from public.ch_challenges where owner = u and at > now() - interval '1 day') >= 20 then raise exception '今天开太多挑战了，明天再开'; end if;
  if (select count(*) from public.ch_challenges where owner = u and state = 'open') >= 10 then raise exception '你还有太多没开始的挑战，先取消几个'; end if;
  foreach k in array array[0, 1, 2, 3, 4, 5, 9, 10] loop cd := cd || substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', get_byte(b, k) % 31 + 1, 1); end loop;
  insert into public.ch_challenges (code, owner, kind, target, days, start_on, amount, vis) values (cd, u, p_kind, p_target, p_days, p_start, p_amount, p_vis) returning id into cid;
  insert into public.ch_members (ch, uid, seat, agreed_v, amount) values (cid, u, 1, 1, p_amount);
  return public.ch_state(cid, u);
end $$;

create function public.ch_edit(p_code text, p_kind text, p_target int, p_days int, p_start date, p_amount int, p_vis text default 'in') returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); c public.ch_challenges := public.ch_find(p_code);
begin
  if c.owner <> u then raise exception '只有开挑战的人可以改'; end if;
  if c.state <> 'open' then raise exception '已经开始了，条件不能改'; end if;
  perform public.ch_check(p_kind, p_target, p_days, p_start, p_amount);
  if p_vis is null or p_vis not in ('all', 'in') then raise exception '选谁看得到'; end if;
  update public.ch_challenges set kind = p_kind, target = p_target, days = p_days, start_on = p_start, amount = p_amount, vis = p_vis, v = v + 1 where id = c.id;
  update public.ch_members set agreed_v = c.v + 1, amount = p_amount where ch = c.id and uid = u; -- 其他人要重新同意
  return public.ch_state(c.id, u);
end $$;

-- 加入 = 同意。手机要说出他看到的是第几版、多少钱；跟现在的不一样就不算
create function public.ch_join(p_code text, p_v int, p_amount int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); c public.ch_challenges := public.ch_find(p_code);
begin
  if c.state <> 'open' then raise exception '这个挑战已经开始了，不能再加入'; end if;
  if u = any (c.barred) then raise exception '你不能加入这个挑战'; end if;
  if p_v is distinct from c.v or p_amount is distinct from c.amount then raise exception '条件刚刚改了，再看一次'; end if;
  if not exists (select 1 from public.ch_members where ch = c.id and uid = u) and (select count(*) from public.ch_members where ch = c.id) >= 10 then raise exception '满了，最多 10 个人'; end if;
  if exists (select 1 from public.ch_members m join public.pp_people x on x.id = m.uid where m.ch = c.id and m.uid <> u and x.name = (select name from public.pp_people where id = u)) then raise exception '这里已经有人用你的名字，先改名字'; end if;
  insert into public.ch_members (ch, uid, seat, agreed_v, amount) values (c.id, u, (select max(seat) + 1 from public.ch_members where ch = c.id), c.v, c.amount)
    on conflict (ch, uid) do update set agreed_v = excluded.agreed_v, amount = excluded.amount;
  return public.ch_state(c.id, u);
end $$;

-- 开始前离开（自己）/ 请出去（开挑战的人）。p_seat 空 = 自己离开
create function public.ch_out(p_code text, p_seat int default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); c public.ch_challenges := public.ch_find(p_code); t uuid := u;
begin
  if c.state <> 'open' then raise exception '已经开始了，不能离开'; end if;
  if p_seat is not null then
    if c.owner <> u then raise exception '只有开挑战的人可以请人出去'; end if;
    select uid into t from public.ch_members where ch = c.id and seat = p_seat;
  end if;
  if t = c.owner then raise exception '开挑战的人不能离开，可以取消挑战'; end if;
  delete from public.ch_members where ch = c.id and uid = t;
  if found and t <> u then update public.ch_challenges set barred = barred || t where id = c.id; end if;
  return case when t = u then null else public.ch_state(c.id, u) end;
end $$;

create function public.ch_cancel(p_code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); c public.ch_challenges := public.ch_find(p_code);
begin
  if c.owner <> u then raise exception '只有开挑战的人可以取消'; end if;
  if c.state <> 'open' then raise exception '已经开始了，不能取消'; end if;
  update public.ch_challenges set state = 'void' where id = c.id; return true;
end $$;

create function public.ch_start(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); c public.ch_challenges := public.ch_find(p_code);
begin
  if c.owner <> u then raise exception '只有开挑战的人可以按开始'; end if;
  if c.state = 'live' then return public.ch_state(c.id, u); end if;
  if (select count(*) from public.ch_members where ch = c.id) < 2 then raise exception '最少要 2 个人'; end if;
  if exists (select 1 from public.ch_members where ch = c.id and (agreed_v <> c.v or amount <> c.amount)) then raise exception '还有人没同意'; end if;
  if c.start_on < public.ch_day(public.ch_now()) then raise exception '开始日期已经过了，改一个日期'; end if;
  if c.start_on = public.ch_day(public.ch_now()) and (public.ch_now() at time zone 'Asia/Kuala_Lumpur')::time >= time '18:00' then raise exception '今天太晚了，改成明天开始'; end if;
  update public.ch_challenges set state = 'live', started_at = public.ch_now() where id = c.id;
  return public.ch_state(c.id, u);
end $$;

-- 开始做：服务器先记下时间，之后才知道手机讲的「做了几分钟」有没有可能
create function public.ch_begin(p_code text, p_id uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); c public.ch_challenges := public.ch_live(p_code, u);
begin
  if p_id is null then raise exception '没有号码'; end if;
  if (select count(*) from public.ch_proofs where ch = c.id and uid = u and started_at > public.ch_now() - interval '1 day') >= 100 then raise exception '今天开始太多次了'; end if;
  insert into public.ch_proofs (id, ch, uid, src, started_at) values (p_id, c.id, u, case c.kind when 'push' then 'cam' else 'gps' end, public.ch_now()) on conflict (id) do nothing;
  return true;
end $$;

-- 做完：只能存自己开始的那一次，只能存一次。算做完的那一天；过了半夜又迟过 10 分钟才送到就不算。同一个人同一段时间只算一次
create function public.ch_save(p_id uuid, p_value int, p_secs int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); p public.ch_proofs; c public.ch_challenges; t timestamptz := public.ch_now(); dd date;
begin
  select * into p from public.ch_proofs where id = p_id and uid = u and src <> 'app' for update;
  if not found then raise exception '找不到这一次的记录'; end if;
  select * into c from public.ch_challenges where id = p.ch;
  if p.day is not null then return public.ch_state(c.id, u); end if;   -- 重送：当作已经存好
  if p_value is null or p_value < 1 or p_secs is null or p_secs < 1 then raise exception '没有做到东西，不用存'; end if;
  if p_secs > extract(epoch from t - p.started_at) + 5 or t - p.started_at > interval '12 hours' then raise exception '时间不对，这一次不能算'; end if;
  if c.kind = 'push' and (p_value > 2000 or p_value > p_secs * 2) then raise exception '做得太快了，这一次不能算'; end if;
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

-- 用别的 app 跑的：先记着，另一个参加的人确认了才算
create function public.ch_claim(p_code text, p_id uuid, p_value int, p_secs int, p_note text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); c public.ch_challenges := public.ch_live(p_code, u); t date := public.ch_day(public.ch_now());
begin
  if c.kind <> 'run' then raise exception '只有跑步可以用别的 app'; end if;
  if p_id is null or p_value is null or p_value not between 100 and 60000 or p_secs is null or p_secs not between 30 and 43200 then raise exception '距离或时间不对'; end if;
  if p_value > p_secs * 6.5 then raise exception '太快了，不像跑步'; end if;
  if exists (select 1 from public.ch_proofs where id = p_id) then return public.ch_state(c.id, u); end if;
  if (select count(*) from public.ch_proofs where ch = c.id and uid = u and src = 'app' and day = t) >= 5 then raise exception '今天送太多次了'; end if;
  insert into public.ch_proofs (id, ch, uid, src, started_at, day, value, secs, note) values (p_id, c.id, u, 'app', public.ch_now(), t, p_value, p_secs, left(trim(coalesce(p_note, '')), 24));
  return public.ch_state(c.id, u);
end $$;

create function public.ch_confirm(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := public.ch_me(); p public.ch_proofs;
begin
  select * into p from public.ch_proofs where id = p_id and src = 'app' for update;
  if not found or not exists (select 1 from public.ch_members where ch = p.ch and uid = u) then raise exception '找不到这一次的记录'; end if;
  if p.uid = u then raise exception '不能确认自己的，要别人确认'; end if;
  if p.by_uid is null then
    if public.ch_day(public.ch_now()) > p.day + 1 then raise exception '过了一天，不能再确认'; end if;
    update public.ch_proofs set by_uid = u where id = p.id;
  end if;
  return public.ch_state(p.ch, u);
end $$;

-- ───────── 谁看得到 ─────────
create function public.ch_in(p_ch bigint) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.ch_members where ch = p_ch and uid = (select auth.uid())) $$;
create function public.ch_knows(p_uid uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select p_uid = (select auth.uid()) or exists (select 1 from public.ch_members a join public.ch_members b on a.ch = b.ch where a.uid = p_uid and b.uid = (select auth.uid())) $$;

alter table public.pp_people enable row level security;
alter table public.ch_challenges enable row level security;
alter table public.ch_members enable row level security;
alter table public.ch_proofs enable row level security;
create policy pp_people_read on public.pp_people for select to authenticated using (public.ch_knows(id));
create policy ch_challenges_read on public.ch_challenges for select to authenticated using (public.ch_in(id));
create policy ch_members_read on public.ch_members for select to authenticated using (public.ch_in(ch));
create policy ch_proofs_read on public.ch_proofs for select to authenticated using (public.ch_in(ch));
-- 没有写的 policy，也不给写的权限：手机只能经过上面的函数
revoke all on public.pp_people, public.ch_challenges, public.ch_members, public.ch_proofs from public, anon, authenticated;
revoke all on sequence public.ch_challenges_id_seq from public, anon, authenticated;
grant select (id, name, ch, cv) on public.pp_people to authenticated;   -- 一起挑战的人看得到彼此的名字和人物，别的栏位看不到
grant select on public.ch_challenges, public.ch_members, public.ch_proofs to authenticated;

-- 函数：先全部关掉，再只开手机要用的给「登入了的人」
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname like 'ch\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('ch_name', 'ch_list', 'ch_public', 'ch_get', 'ch_create', 'ch_edit', 'ch_join', 'ch_out', 'ch_cancel', 'ch_start', 'ch_begin', 'ch_save', 'ch_claim', 'ch_confirm', 'ch_in', 'ch_knows') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;

commit;
