// 🧹 上一局 / 上一间房留下的东西，不可以跑进新的一局（2026-12-27）。几部手机真的跑，纯 node
// node test/t_left_misc.js  全部；node test/t_left_misc.js quiz,imp  只跑这几段；WIN_SRC=旧的 src 可以跑旧版
const N = require('./lib_ngt'), A = require('./lib_act'), { world } = require('./lib_room'), { ui, hook } = require('./lib_roomui'), { run, until, start, has, tap } = N, only = (process.argv[2] || '').split(',').filter(Boolean); let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); };
const open = async (W, L) => { const c0 = W.code; L[0].x('createRoom')(); if (!await until(W, () => L[0].st() && L[0].x('code') !== c0, 9000)) throw new Error('开不到房'); await run(W, 800); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await run(W, 400); } await until(W, () => L.every(p => p.st() && p.st().code === W.code && p.st().players.length === L.length), 12000); await run(W, 500); };
const mk = async (n, seed = 5, k = {}) => { A.seed(seed); N.B.seed(seed); const W = world({ prov: 0 }), L = []; for (let i = 0; i < n; i++) L.push(await N.phone(W, N.ID(i), k)); await open(W, L); return [W, ...L]; };
const bots = async (W, p, n) => { for (let i = 0; i < n; i++) { p.lobby.bot(); await run(W, 500); } };
const T = {
  async quiz() { // 抢答的 15 秒：回大厅换别的游戏 / 去别间再开，旧的那一下不可以帮新的公布答案
    { const [W, a, b] = await mk(2); await start(W, [a, b], 'quiz'); a.x('GAMES.quiz.acts.show()'); await run(W, 500); a.x('GAMES.quiz.acts.next()'); await run(W, 3000); const r = W.db().g.round, ok = await start(W, [a, b], 'guessnum'); let ph = ''; for (let i = 0; i < 28; i++) { await run(W, 500); if (W.db().g.ph !== 'ask') ph = ph || i / 2 + ' 秒后变成 ' + W.db().g.ph; }
      say('抢答玩到第 2 题回大厅，换猜数字：不会自己公布', r === 1 && ok && W.db().game === 'guessnum' && !ph, ph); say('抢答换猜数字：没有错误', !N.errs(W).length, N.errs(W)[0]); }
    { const [W, a, b] = await mk(2); await start(W, [a, b], 'quiz'); await run(W, 4000); for (const p of [a, b]) p.lobby.exit(); await run(W, 500); await open(W, [a, b]); const ok = await start(W, [a, b], 'quiz'), t0 = W.now, at = W.db().g.at; await until(W, () => W.db().g.ph !== 'ask', 20000); const s = (W.now - at) / 1000; say('抢答玩到一半去别间再玩：第 1 题一样有 15 秒', ok && s > 14.5, s.toFixed(1) + ' 秒公布'); }
  },
  async imp() { // 内鬼的电脑看到尸体，1 到 2 秒后才报警
    const [W, a] = await mk(1); await bots(W, a, 5); if (!await start(W, [a], 'imp')) throw new Error('开不了'); a.x('GAMES.imp.acts.go()'); await until(W, () => a.x('!!im'), 5000); const g = W.db().g, bs = g.ids.filter(i => /^bot/.test(i) && !g.imp.includes(i)); await a.save(st => { const p = a.x('im.pos')[bs[0]]; st.g.dead = { [bs[1]]: { x: p.x, y: p.y } }; }); const saw = await until(W, () => Object.values(a.x('im.bots')).some(b => b.saw), 5000);
    a.lobby.toLobby(); await run(W, 200); a.lobby.start(); await until(W, () => W.db().phase === 'play' && a.st().phase === 'play', 1500); a.x('GAMES.imp.acts.go()'); const id2 = W.db().gid; let ph = ''; for (let i = 0; i < 25; i++) { await run(W, 100); if (i > 3 && W.db().g.ph !== 'play') ph = ph || W.db().g.ph + ' ' + JSON.stringify(W.db().g.meet); } say('内鬼：上一局的报警不会跑进新的一局', saw && id2 === 2 && !ph, ph || (saw ? '' : '电脑没有看到尸体')); await a.save(st => { const p = a.x('im.pos')[bs[0]]; if (st.g.imp.includes(bs[0])) st.g.imp = [bs[2]]; st.g.dead = { [bs[1]]: { x: p.x, y: p.y } }; }); say('内鬼：同一局的报警照样有', await until(W, () => W.db().g.ph === 'meet', 6000)); say('内鬼：没有错误', !N.errs(W).length, N.errs(W)[0]);
  },
  async wolf() { // 狼人的电脑晚上 1.5 到 3 秒才动
    let n = 0, m = 0, why = ''; for (let s = 1; s <= 6; s++) { const [W, a] = await mk(1, s); await bots(W, a, 5); const go = async () => { a.lobby.start(); await until(W, () => W.db().phase === 'play' && W.db().g.ph === 'role', 3000); await a.save(st => { const g = st.g, w = Object.keys(g.roles).find(i => g.roles[i] === 'w' && i === a.id); if (w) { const o = g.ids.find(i => g.roles[i] !== 'w'); g.roles[i0] = g.roles[o]; g.roles[o] = 'w'; } }); tap(a, '#wwN'); await until(W, () => W.db().g.ph === 'n_w', 2000); }, i0 = a.id;
      await a.save(st => { st.game = 'wolf'; }); await go(); await run(W, 300); a.lobby.toLobby(); await run(W, 200); await go(); const t = W.now; await until(W, () => W.db().g.ph !== 'n_w', 5000); n++; if (W.db().g.ph === 'n_w') say('狼人：电脑自己会动', false); if (W.now - t < 1350) { m++; why = (W.now - t) + ' 毫秒就动'; } if (N.errs(W).length) say('狼人：没有错误', false, N.errs(W)[0]); }
    say('狼人：上一局的电脑不会在新的一局先动', !m, `${n} 场里 ${m} 场，${why}`);
  },
  async away() { // 他 20 秒前从 A 房去了 B 房当房主；我现在才过去，他刚好闪断一秒
    let n = 0; const got = []; for (let i = 0; i < 6; i++) { const [W, c, g, x] = await mk(3), c1 = W.code; x.lobby.exit(); await run(W, 300); x.x('createRoom')(); await until(W, () => x.st() && x.x('code') !== c1, 9000); const c2 = x.x('code'); await run(W, 20000 + i * 170);
      for (const q of W.chans) if (q.p === x) q.meta0 = q.meta, q.meta = null; g.lobby.exit(); g.x('joinRoom')(c2); await until(W, () => g.st() && g.x('code') === c2, 5000); await run(W, 3000); if (W.rooms[c2].state.hostId !== x.id) got.push(i); n++; }
    say('刚到别间，房主闪断 3 秒：不会马上换人', !got.length, `${n} 次里 ${got.length} 次马上被换掉`);
  },
  async hall() { // 公开大厅玩到一半，房主闪断两次、中间隔一分钟：第二次不可以马上换人（要连续不见 10 秒才换）
    A.seed(5); N.B.seed(5); const W = world({ prov: 0 }), L = []; for (let i = 0; i < 3; i++) L.push(await N.phone(W, N.ID(i))); for (const p of L) { p.x('joinRoom')('HALL'); await until(W, () => p.st() && p.x('code') === 'HALL', 9000); await run(W, 800); } W.code = 'HALL'; const h = L.find(p => p.x('role') === 'host'), ok = await start(W, L, 'tetris');
    const blip = async ms => { const c = [...W.chans].find(q => q.p === h && q.name === 'room-HALL'), m = c.meta, see = () => { for (const q of W.chans) if (q.name === c.name) q.hs.filter(x => x.type === 'presence').forEach(x => x.cb()); }; c.meta = null; see(); await run(W, ms); c.meta = m; see(); await run(W, 200); };
    await blip(6000); const a1 = W.db().hostId; await run(W, 60000); await blip(6000); const a2 = W.db().hostId; await run(W, 3000); await blip(21000); say('公开大厅：房主第二次闪断 6 秒不会换人，真的不见 20 秒就会换', ok && a1 === h.id && a2 === h.id && W.db().hostId !== h.id, [h.id, a1, a2, W.db().hostId].join(' → '));
  },
  async mini() { // 小题：第二间一开始，别人的次数是空的
    const [W, a, b] = await mk(2); const one = async () => { await start(W, [a, b], 'mini'); }; const M = a.x('GAMES.mini'), s0 = M.start; M.start = (st, ids) => { const g = s0(st, ids); g.seq = ['tap', ...g.seq.filter(x => x !== 'tap')]; return g; }; await one(); await run(W, 3600); for (let i = 0; i < 12; i++) { b.x('mg && (mg.d.n = (mg.d.n || 0) + 1), 0'); await run(W, 150); } const n1 = a.x('mgLive.n')[b.id]; for (const p of [a, b]) p.lobby.exit(); await run(W, 500); await open(W, [a, b]); await one(); const n2 = a.x('mgLive.n')[b.id] || 0;
    say('小题：第二间一开始，看不到上一间的次数', n1 > 3 && !n2, `上一间 ${n1} 下，第二间一开始 ${n2} 下`);
  },
  async bomb() { // 炸弹：换房间后，电脑拿到要等一下才丢；声音和热度照样有
    const [W, a] = await mk(1); await bots(W, a, 3); let t = []; for (let r = 0; r < 2; r++) { await start(W, [a], 'bomb'); await a.save(st => { st.g.holder = st.g.ids.find(i => i !== a.id); st.g.boomAt = W.now + 60000; }); const t0 = W.now; let h = ''; const hold = []; for (let k = 0, at = W.now; W.now - t0 < 12000; k++) { await run(W, 50); const g = W.db().g; if (g.passes !== h) { if (h !== '') hold.push(W.now - at); h = g.passes; at = W.now; } if (g.holder === a.id) { a.x(`GAMES.bomb.acts.pass(${JSON.stringify(g.ids.find(i => i !== a.id && i !== g.prev))})`); await run(W, 200); } } t.push([Math.min(...hold.slice(1)), hold[0], a.x('rNow() - bmS.last')]); a.lobby.exit(); await run(W, 300); await open(W, [a]); await bots(W, a, 3); }
    say('炸弹：第二间的电脑丢炸弹跟第一间一样慢', t[1][1] > 2500 && t[1][0] >= 200 && Math.abs(t[0][1] - t[1][1]) < 900, JSON.stringify(t));
  },
  async hud() { // 领奖台：第二间同样的人、同样的名次，赢的人也要跳
    A.seed(5); const W = world({ prov: 0 }), a = await W.phone('pa', ui()); hook(a); a.x('createRoom')(); await until(W, () => a.st(), 9000); W.code = a.x('code'); await run(W, 500); const c1 = W.code, out = []; const card = () => { const k = { cls: [], kids: [] }, E = { classList: { contains: c => k.cls.includes(c), add: c => k.cls.push(c) }, querySelector: s => (s === 'h3' ? { textContent: '🏆 赢了', after: e => k.kids.push(e) } : null), querySelectorAll: () => [], children: [], prepend: e => k.kids.push(e) }; const D = a.w.document, q0 = D.querySelector; D.querySelector = s => (s === '#app .endcard' ? E : q0.call(D, s)); a.x('hudEnd')({ gid: 1, code: a.x('code'), g: { rank: ['pa'] }, players: [{ id: 'pa' }] }); D.querySelector = q0; return (k.kids[0] || {}).className; };
    out.push(card(), card()); a.lobby.exit(); await run(W, 300); a.x('createRoom')(); await until(W, () => a.st() && a.x('code') !== c1, 9000); out.push(card()); say('领奖台：重画不会再跳，第二间会跳', out[0] === 'he-pod' && out[1] === 'he-pod still' && out[2] === 'he-pod', out.join(' | '));
  },
};
(async () => { for (const k in T) { if (only.length && !only.includes(k)) continue; try { await T[k](); } catch (e) { say(k, false, e.stack.split('\n').slice(0, 3).join(' | ')); } } console.log(bad ? `=== ${bad} 个没过` : '=== ALL OK'); process.exit(bad ? 1 : 0); })();
