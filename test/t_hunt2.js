// 🔎 今晚大更新的游戏（红蓝密码、Ban Luck、炸翻天、抢皇冠、百米冲刺、荡秋千、8 球、斯诺克、大乱斗、贪吃蛇），换个人来找毛病（纯 node，几部手机跑整份真的 app）。每一条都是先在旧的代码上红过才修
// node test/t_hunt2.js [1,2…]；旧的：WIN_SRC=旧的.js node test/t_hunt2.js
const A = require('./lib_act'), { room, begin, run, until, over } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));

// 1. Ban Luck：当庄的不是房主，轮到庄家的时候他断线 / 锁屏 → 不可以全桌一直等
T[1] = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'banluck')) return ok(false, 'Ban Luck 开得起来');
  const toBanker = async () => { for (let i = 0; i < 12; i++) { await b.x('GAMES.banluck.acts.becomeBanker')(); await run(W, 600); if (g().ph === 'done') continue; await a.x('GAMES.banluck.acts.forceNext')(); await run(W, 600); if (g().ph === 'banker' && g().banker === b.id) return true; await a.save(st => { st.g.ph = 'done'; }); await run(W, 400); } };
  await a.x('GAMES.banluck.acts.forceNext')(); await run(W, 500); await a.save(st => { st.g.ph = 'done'; }); await run(W, 500); ok(await toBanker(), '小美当庄，轮到她');
  W.cut(b.id, 9e8); await run(W, 45000); ok(g().ph === 'done', `庄家断线，45 秒内自动开牌（${g().ph}）`); const sum = Object.values(g().delta).reduce((x, y) => x + y, 0); ok(sum === 0, '筹码加起来还是 0'); clean(W);
};

// 2. Ban Luck：房主和庄家同时按「下一局」，只可以开一局
T[2] = async () => {
  const [W, a, b, c] = await room(3, { seed: 4, src }), g = () => W.db().g, N = a.x('GAMES.banluck.acts'), M = b.x('GAMES.banluck.acts'); if (!await begin(W, [a, b, c], 'banluck')) return ok(false, 'Ban Luck 开得起来');
  let skip = 0, tries = 0; for (let i = 0; i < 60; i++) { await a.save(st => { st.g.ph = 'done'; st.g.banker = b.id; }); await run(W, 900); const r = g().round; N.next(); M.next(); await run(W, 1500); tries++; if (g().round !== r + 1) skip++; }
  ok(!skip, `同时按 ${tries} 次下一局：没有一次跳过一局（跳了 ${skip} 次）`); clean(W);
};

// 3. 炸翻天：中途进来看的人、断网几秒的人，箱子要跟大家一样（以前他的手机上箱子还在，看到别人穿过箱子，自己被看不见的箱子挡住）
T[3] = async () => {
  const [W, a, b, c] = await room(3, { seed: 9, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'blast')) return ok(false, '炸翻天开得起来');
  await run(W, 5000); const box = p => p.x('[...bl.grid].join("")'), dif = (p, q) => { const x = box(p), y = box(q); let n = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++; return n; }, imm = p => p.x('if (bl && bl.me) bl.me.inv = 1; 0');
  const hit = async n => { for (let i = 0; i < n; i++) { const cells = a.x('[...bl.grid].map((v, i) => v === 2 ? i : -1).filter(i => i >= 0)'); if (!cells.length) return; const at = Math.round(a.x('performance.now() - bl.local')) + 2200, m = { t: 'bb', n: a.id + ':x' + W.now, c: cells[Math.floor(i * 7.7) % cells.length], own: a.id, r: 2, e: at }; for (const p of [a, b, c]) if (!p.cut) p.x(`bl.bombs.set(${JSON.stringify(m.n)}, { id: ${JSON.stringify(m.n)}, c: ${m.c}, own: ${JSON.stringify(m.own)}, r: 2, at: ${at} })`); await run(W, 400); } };
  for (const p of [a, b, c]) p.x('blKill = () => {}'); W.cut(b.id, 7000); b.cut = 1; await hit(12); await run(W, 9000); ok(g().ph === 'run', '还在玩'); ok(!dif(a, b), `断网 7 秒回来：箱子跟房主一样（差 ${dif(a, b)} 格）`);
  const d = await A.phone(W, 'pd', { name: '阿观', src }); d.x('joinRoom')(W.code); await until(W, () => d.x('!!bl'), 8000); await run(W, 7000); ok(!dif(a, d), `中途进来看的人：箱子跟房主一样（差 ${dif(a, d)} 格）`); clean(W);
};

// 4. 8 球：轮到的人切去看讯息（画面关了，线还连着）→ 跟断线一样，电脑帮他打，不可以一直等
T[4] = async () => {
  const [W, a, b] = await room(2, { seed: 12, src }), g = () => W.db().g; if (!await begin(W, [a, b], 'pool8')) return ok(false, '8 球开得起来'); await run(W, 3000);
  const who = () => a.x('tqShooter(tqG())'); if (who() !== b.id) { await a.save(st => { st.g.turn = 1 - st.g.turn; }); await run(W, 1500); } ok(who() === b.id, '轮到小美'); const n = g().n; A.lock(W, b, 120000); await run(W, 32000); ok(g().n > n, `她画面关了半分钟：有人帮她打（第 ${n} 杆 → 第 ${g().n} 杆）`); clean(W);
};

// 5. 连玩 3 局：按键的 listener、计时器回大厅就要清干净，每局每个人只记一次成绩、只有一个赢家
T[5] = async () => {
  for (const [k, o] of [['blast', {}], ['sprint', {}], ['swing', { type: 'survive', rounds: 1 }], ['brawl', {}], ['shoot', { dur: 60 }], ['snake', { dur: 90 }]]) {
    const [W, ...L] = await room(3, { seed: 21, src }), cnt = p => W.q.filter(e => e.p === p).length, key = p => Object.values(p.keys).reduce((x, s) => x + s.size, 0); await run(W, 5000); const n0 = Math.max(...L.map(cnt)); let end = 0;
    for (let r = 0; r < 3; r++) { if (!await begin(W, L, k, o)) break; L.forEach(p => A.play(W, p)); if (await until(W, () => over(W.db()), 400000)) end++; L.forEach(A.idle); await run(W, 4000); A.host(L).x('lobby.toLobby')(); await run(W, 9000); }
    const st = W.stats().filter(x => x.game === k); ok(end === 3 && L.every(p => !key(p) && cnt(p) <= n0 + 3), `${k} 连玩 3 局都会完，没有剩下的计时器`); ok(st.length === 3 && st.every(x => x.plays === 3) && st.reduce((x, y) => x + y.wins, 0) === 3, `${k} 每局每人记一次成绩 ${st.map(x => x.plays + '/' + x.wins).join(' ')}`); if (W.err.length) clean(W);
  }
};

(async () => { for (const k in T) if (!only.length || only.includes(k)) try { await T[k](); } catch (e) { ok(false, `第 ${k} 条跑不完 ` + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(bad ? `❌ ${bad} 个不对` : '✅ 全部对'); process.exit(bad ? 1 : 0); })();
