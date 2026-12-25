-- 🤝 挑战（草稿 2026-12-25）：还没有在任何数据库跑过。Jia Kai 看过、说可以，才在 jk-party 那个 project 跑。
-- 只加新的 ch_ 表和函数，不动派对游戏原来的表。
--
-- 用一句话讲：
--   • 钱不经过这里。这里只记「每个人同意放多少」和「最后谁给谁多少」，朋友自己结。
--   • 开挑战的人选「大家看得到」或「只有参加的人」。选大家看得到：登入了的人可以看进度和曲线，看不到放多少钱、谁给谁、别的 app 的记录；没有镜头画面（从来不送上来）。
--   • 不是自己参加的，直接读表什么都读不到，只能经过 ch_public / ch_get 拿到已经拿掉钱的那一份。开始前的挑战不会出现在大家的列表，要有链接。
--   • 手机不能直接写表，只能叫下面的函数；做了多少只能记在自己名下；一开始就不能改条件。
--   • 有没有做到那天的数、分多少钱，由这里算。但「做了几下、跑了几米」是手机报上来的，这里只挡时间和速度不可能的；会改程式的人骗得过，所以只适合信得过的朋友。
--   • 一天 = 马来西亚时间半夜 12 点到半夜 12 点。
-- 分钱规则跟 src/chal_split.js 一样，改一边要改两边（test/t_chal_sql.js 会对）。

begin;

-- ───────── 表 ─────────
create table public.ch_people (
  id uuid primary key,                                        -- 登入的人的号码。特地不连去 auth.users：删登入户口不会被挡，也不会弄掉朋友的记录
  name text not null check (char_length(name) between 1 and 12),
  ch text not null default '' check (ch ~ '^[^<>"''&\\]{0,24}$'), -- 他的人物，朋友的画面才画得出来（跟 pp_people 一样的规矩）
  cv int check (cv between 0 and 40),                         -- 人物的第几种颜色，空 = 自动
  at timestamptz not null default now()
);
-- 合并：社交那边的 profile 表（docs/social_sql_draft.sql）好了，就不要 ch_people：删掉上面这张，其他的 ch_people 全部换成 pp_people（栏位一样）。soc_auth 的 test/t_social_sql.js 会照这样跑一次。
create table public.ch_challenges (
  id bigint generated always as identity primary key,
  code text not null unique,
  owner uuid not null references public.ch_people (id),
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
  uid uuid not null references public.ch_people (id),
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
  uid uuid not null references public.ch_people (id),
  src text not null check (src in ('cam', 'gps', 'app')),     -- 镜头数的 / GPS 量的 / 别的 app 的（要朋友确认）
  started_at timestamptz not null,
  day date,                                                   -- 算哪一天；空 = 开始了还没做完
  value int check (value > 0),                                -- 几下 / 几米
  secs int check (secs > 0),
  by_uid uuid references public.ch_people (id),               -- 谁确认的（只有 app 要）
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
  if not exists (select 1 from public.ch_people where id = u) then raise exception '先写你的名字'; end if;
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
    into ppl from (select mm.*, (row_number() over (order by mm.seat))::int as i from public.ch_members mm where mm.ch = c.id) m join public.ch_people pe on pe.id = m.uid;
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
declare u uuid := (select auth.uid()); nm text := left(trim(coalesce(p_name, '')), 12);
begin
  if u is null then raise exception '要先登入'; end if;
  if nm = '' then raise exception '先写你的名字'; end if;
  if exists (select 1 from public.ch_members a join public.ch_members b on b.ch = a.ch and b.uid <> a.uid join public.ch_people x on x.id = b.uid where a.uid = u and x.name = nm) then raise exception '一起挑战的朋友已经用这个名字'; end if;
  insert into public.ch_people (id, name, ch, cv) values (u, nm, case when p_ch ~ '^[^<>"''&\\]{0,24}$' then p_ch else '' end, case when p_cv between 0 and 40 then p_cv end) on conflict (id) do update set name = excluded.name, ch = case when excluded.ch = '' then public.ch_people.ch else excluded.ch end, cv = case when excluded.ch = '' then public.ch_people.cv else excluded.cv end;
  return nm;
end $$;

create function public.ch_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); nm text; h text; hv int;
begin
  if u is null then raise exception '要先登入'; end if;
  select name, ch, cv into nm, h, hv from public.ch_people where id = u;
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
  perform 1 from public.ch_people where id = u for no key update;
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
  if exists (select 1 from public.ch_members m join public.ch_people x on x.id = m.uid where m.ch = c.id and m.uid <> u and x.name = (select name from public.ch_people where id = u)) then raise exception '这里已经有人用你的名字，先改名字'; end if;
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

alter table public.ch_people enable row level security;
alter table public.ch_challenges enable row level security;
alter table public.ch_members enable row level security;
alter table public.ch_proofs enable row level security;
create policy ch_people_read on public.ch_people for select to authenticated using (public.ch_knows(id));
create policy ch_challenges_read on public.ch_challenges for select to authenticated using (public.ch_in(id));
create policy ch_members_read on public.ch_members for select to authenticated using (public.ch_in(ch));
create policy ch_proofs_read on public.ch_proofs for select to authenticated using (public.ch_in(ch));
-- 没有写的 policy，也不给写的权限：手机只能经过上面的函数
revoke all on public.ch_people, public.ch_challenges, public.ch_members, public.ch_proofs from public, anon, authenticated;
revoke all on sequence public.ch_challenges_id_seq from public, anon, authenticated;
grant select on public.ch_people, public.ch_challenges, public.ch_members, public.ch_proofs to authenticated;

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

-- ───────── 不要了、全部拿掉（会删掉所有挑战记录）─────────
-- drop table public.ch_proofs, public.ch_members, public.ch_challenges, public.ch_people cascade;
-- 然后把 ch_ 开头的函数一个一个 drop function。
