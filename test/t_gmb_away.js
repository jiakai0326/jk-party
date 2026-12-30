// 📡 玩到一半人不见了，其他人不会永远等他（纯 node，不开浏览器）。node test/t_gmb_away.js [哪几段]
const T = require('./lib_gmb'); let bad = 0; const ok = (n, c, x) => { console.log((c ? '✅ ' : '❌ ') + n + (c || x === undefined ? '' : '　' + x)); if (!c) bad = 1; };
const only = process.argv.slice(2), want = k => !only.length || only.includes(k), NO = /force|skip|End$|Show$|Force$/i; // 不按「不等了」：看它自己会不会过
(async () => {
  // 一、等着他投票 / 出牌的人被请出去，然后房主刚好重开网页
  if (want('kick')) for (const [k, n, ph] of [['avalon', 5, 'vote'], ['uno', 4, 'play'], ['wolf', 6, 'n_s'], ['likely', 4, 'ask'], ['liar', 4, 'bid'], ['dixit', 4, 'tell'], ['gomoku', 2, 'play']]) {
    T.seed(7); const [W, ...L] = await T.room(n); await T.begin(W, L, k); const g = () => W.db().g; await W.until(() => g().ph === ph, 100); for (let i = 0; i < 160 /* 乱按的，要给够时间走到那里 */ && g().ph !== ph; i++) { for (const p of L) T.mash(p, NO); await W.run(500); }
    if (g().ph !== ph) { ok(`${k}：走到「${ph}」`, 0, g().ph); continue; }
    const q = g(), cur = k === 'wolf' ? q.ids.find(id => q.roles[id] === 's') : ph === 'tell' ? q.ids[q.teller] : q.turn != null ? (q.seats || q.p || q.ids)[q.turn] : null, H = T.host(L); let v = L.find(p => p.id === cur && p !== H) || L.find(p => p !== H); if (cur === H.id && q.turn != null) { await H.save(st => { const s = st.g; s.turn = (s.turn + 1) % (s.seats || s.p || s.ids).length; }); await W.run(300); const s = g(); v = L.find(p => p.id === (s.seats || s.p || s.ids)[s.turn]); } if (cur === H.id && ph === 'tell') { await H.save(st => { st.g.teller = (st.g.teller + 1) % st.g.ids.length; }); await W.run(300); v = L.find(p => p.id === g().ids[g().teller]); }
    H.lobby.kick(v.id); await W.run(2500); const rest = L.filter(p => p !== v).map(p => p); rest[rest.indexOf(H)] = await T.back(W, H.id); const now = () => JSON.stringify(W.db().phase === 'play' ? { ...g(), at: 0 } : 0); let last = now(), t = W.now, gap = 0; const t0 = W.now;
    while (W.now - t0 < 60000 && !T.over(T.host(rest))) { for (const p of rest) { T.mash(p, NO); if (k === 'avalon') { const e = T.keys(p, NO).find(e => e.id === 'propose'); if (e && p.x('(ui.team || []).length === AV.TEAM[S.g.order.length][S.g.quest]')) T.press(p, e); } } /* 队长乱按会选了又取消，停很久是他自己，不是在等不见的人：人数够了就派出去 */ await W.run(500); const j = now(); if (j !== last) { last = j; t = W.now; } gap = Math.max(gap, W.now - t); if (gap > 40000) break; }
    ok(`${k}：轮到的人被请出去、房主重开网页，会自己接下去（最久停 ${Math.round(gap / 1000)} 秒）`, gap < 30000, `停在 ${g().ph}`);
  }
  console.log(bad ? '有红的' : '全部过'); process.exit(bad);
})().catch(e => { console.log('❌ 跑不完', e.stack); process.exit(1); });
