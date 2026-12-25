// 把两份草稿拼成一份给 Jia Kai 跑的：docs/social_all.sql = 账号 + 挑战，共用一张名字表 pp_people，一次 begin / commit。
// 改 SQL 只改两份草稿，然后跑 node test/mk_social_all.js。t_social_sql.js 会查 social_all.sql 是不是最新的。
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../docs'), rd = f => fs.readFileSync(path.join(D, f), 'utf8').replace(/\r/g, '');
const cut = s => { const a = s.indexOf('\nbegin;\n'), b = s.lastIndexOf('\ncommit;'); if (a < 0 || b < 0) throw new Error('no begin/commit'); return s.slice(a + 8, b).trim(); };
const sub = (s, a, b) => { const n = a instanceof RegExp ? (s.match(new RegExp(a.source, 'g')) || []).length : s.split(a).length - 1; if (n !== 1) throw new Error(n + ' x ' + String(a).slice(0, 60)); return s.replace(a, () => b); };
const HEAD = `-- 🎉 朋友局：登入 + 挑战，一份跑完（2026-12-25）。还没有跑过。只在 jk-party 这个 project 跑，不要跑在别的 project。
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
-- 谁看得到、谁改得到：
--   • 手机不能直接写这些表，只能叫下面写好的函数，而且只能改自己的。
--   • 放多少钱、谁给谁，只有参加那个挑战的人看得到。
--
-- 不要改这一份：它是从 social_sql_draft.sql 和 challenge_sql_draft.sql 拼出来的（node test/mk_social_all.js）。
`;
module.exports = () => {
  const a = cut(rd('social_sql_draft.sql')); let c = cut(rd('challenge_sql_draft.sql'));
  c = sub(c, /create table public\.ch_people \([\s\S]*?\n\);\n(-- 合并：[^\n]*\n)?/, '');
  c = c.replace(/ch_people/g, 'pp_people');
  c = sub(c, "nm text := left(trim(coalesce(p_name, '')), 12);", 'nm text := public.pp_clean(p_name);');
  const ins = /  insert into public\.pp_people \(id, name, ch, cv\) values \(u, nm,[^\n]*\n/, m = c.match(ins); if (!m) throw new Error('ch_name changed');
  c = sub(c, m[0], "  begin\n  " + m[0] + "  exception when unique_violation then raise exception '这个名字有人用了，加一个字'; end;\n");
  c = sub(c, 'grant select on public.pp_people, public.ch_challenges,', 'grant select (id, name, ch, cv) on public.pp_people to authenticated;   -- 一起挑战的人看得到彼此的名字和人物，别的栏位看不到\ngrant select on public.ch_challenges,');
  return `${HEAD}\nbegin;\n\n-- ═════════════ 第一部分：账号 ═════════════\n\n${a}\n\n-- ═════════════ 第二部分：挑战 ═════════════\n\n${c}\n\ncommit;\n`;
};
if (require.main === module) { fs.writeFileSync(path.join(D, 'social_all.sql'), module.exports()); console.log('docs/social_all.sql ok'); }
