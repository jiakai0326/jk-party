-- ↩️ 退回 social_all.sql：把它加的东西全部拿掉，数据库变回跑之前的样子。只在 jk-party 跑。
--
-- 平常不用跑这份。要停新功能，叫 AI 关掉开关就好，资料会留着。
-- ⚠️ 跑了就找不回来：大家在新账号里写的名字、接旧成绩的记录、全部挑战（谁做了多少、谁给谁多少）都会没有。
-- 不会动：旧的成绩、排行、旧户口、房间。登入的 email 名单在 Supabase 的 Authentication 里，也不会动。
-- 先叫 AI 关开关、上线了，才跑这份。
-- 不要改这一份：node test/mk_social_all.js 拼出来的。

begin;
drop table if exists public.ch_proofs cascade;
drop table if exists public.ch_members cascade;
drop table if exists public.ch_challenges cascade;
drop table if exists public.pp_old cascade;
drop table if exists public.pp_pids cascade;
drop table if exists public.pp_people cascade;
drop function if exists public.pp_uid;
drop function if exists public.pp_clean;
drop function if exists public.pp_view;
drop function if exists public.pp_old_by_token;
drop function if exists public.pp_me;
drop function if exists public.pp_start;
drop function if exists public.pp_save;
drop function if exists public.pp_link;
drop function if exists public.pp_link_old;
drop function if exists public.pp_stat_board;
drop function if exists public.pp_match_board;
drop function if exists public.pp_admin_free;
drop function if exists public.ch_now;
drop function if exists public.ch_day;
drop function if exists public.ch_share;
drop function if exists public.ch_nets;
drop function if exists public.ch_transfers;
drop function if exists public.ch_me;
drop function if exists public.ch_check;
drop function if exists public.ch_state;
drop function if exists public.ch_look;
drop function if exists public.ch_find;
drop function if exists public.ch_live;
drop function if exists public.ch_name;
drop function if exists public.ch_list;
drop function if exists public.ch_get;
drop function if exists public.ch_public;
drop function if exists public.ch_create;
drop function if exists public.ch_edit;
drop function if exists public.ch_join;
drop function if exists public.ch_out;
drop function if exists public.ch_cancel;
drop function if exists public.ch_start;
drop function if exists public.ch_begin;
drop function if exists public.ch_save;
drop function if exists public.ch_claim;
drop function if exists public.ch_confirm;
drop function if exists public.ch_in;
drop function if exists public.ch_knows;
commit;
