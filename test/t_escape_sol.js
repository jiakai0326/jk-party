// 🔐 密室逃脱：每一间一定解得完（纯 node，不开浏览器）
// 一、出题：6 种房 × 普通 / 烧脑 × 1–6 人 × 很多种子，只看发出去的线索把全部可能试一遍 → 刚好一个解，而且就是答案；线索有发完、操作的人手上没有、同步门没有人拿到自己的指令
// 二、真的玩：几台手机一起，每一间照答案按（跟画面按钮叫的是同一批动作），6 种房都要开到、5 间走完要赢、没有人答错
// node test/t_escape_sol.js [每种几个种子，不写 = 60]
const N = require('./lib_ngt'), { run, until, room, start, errs, same } = N, K = +process.argv[2] || 60; let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK   ' : 'FAIL ') + t + (x == null || x === '' ? '' : '  · ' + x)); }, TS = ['code', 'cipher', 'sym', 'maze', 'wire', 'sync'];
(async () => {
  { const [W, L] = await room(1), X = s => L[0].x(s), gen = X('ezGen'), brute = X('ezBrute'), deal = X('ezDeal'), OPS = X('EZ_OP'), me = L[0].id; let tot = 0;
    for (const t of TS) for (const hard of [false, true]) { const ng = []; let c = 0; for (let n = 1; n <= 6; n++) for (let k = 0; k < (t === 'cipher' && hard ? Math.ceil(K / 4) : K); k++) { const seed = (k * 7919 + n * 104729 + (hard ? 5e8 : 0) + TS.indexOf(t) * 1e7) % 1e9, p = gen(t, seed, hard, n); c++;
        const ids = Array.from({ length: n }, (_, i) => (i ? 'p' + i : me)), g = { ids: ids.slice(), seed, ri: k % 5, dn: k % 3, r: p, types: [t] }; deal({ players: [] }, g); // 没有在线名单 = 照 g.ids 发
        const all = [...new Set(Object.values(g.deal).flat())].sort((a, b) => a - b), seen = { ...p, cards: all.map(i => p.cards[i]) }, need = p.cards.map((c, i) => (c.need ? i : -1)).filter(i => i >= 0), b = brute(seen), why = [];
        if (b.n !== 1) why.push('解 ' + b.n + ' 个'); else if (JSON.stringify(b.sol) !== JSON.stringify(p.sol)) why.push('解跟答案不一样'); if (need.some(i => !all.includes(i))) why.push('有用的线索没发出去');
        if (OPS[t] && (!ids.includes(g.op) || (n > 1 && g.deal[g.op].length))) why.push('操作的人不对'); for (const id of ids) if (!g.deal[id].length && !(OPS[t] && id === g.op) && t !== 'sync') why.push(id + ' 没有线索');
        if (t === 'sync') { for (let b = 0; b < p.nb; b++) if (!ids.includes(g.own[b])) why.push('按钮没有人按'); if (n > 1) for (const id of ids) for (const i of g.deal[id]) if (g.own[p.cards[i].b] === id) why.push('拿到自己的指令'); if (p.sol.some(s => !s.length)) why.push('有一步不用按'); }
        if (why.length) ng.push(`种子 ${seed} ${n} 人：${why.join('、')}`); } tot += c; say(`${t} ${hard ? '烧脑' : '普通'}：${c} 题都刚好一个解`, !ng.length, ng.slice(0, 3).join(' | ')); } console.log('一共', tot, '题'); }
  for (const [n, seed] of [[1, 1], [2, 2], [3, 3], [4, 4], [6, 5]]) for (const hard of [false, true]) { const [W, L] = await room(n, { seed: seed + (hard ? 10 : 0) }), P = Object.fromEntries(L.map(p => [p.id, p])), g = () => W.db().g, done = []; let stuck = '';
    for (const rot of [0, 3]) { const ts = [...TS.slice(rot), ...TS.slice(0, rot)].slice(0, 5); for (const p of L) p.x(`ezForce = ${JSON.stringify(ts)}, 0`); if (!await start(W, L, 'escape', { hard })) { stuck = '开不了'; break; }
      for (let ri = 0; ri < 5 && !stuck; ri++) { if (!await until(W, () => g().ph === 'run' && g().ri === ri && same(W, L), 15000)) { stuck = `到不了第 ${ri + 1} 间`; break; } await run(W, 1700); const q = g(), s = q.r.sol, t = q.r.t, w = P[q.op] || L[ri % n], moved = () => g().ph !== 'run' || g().ri !== ri;
        if (t === 'code' || t === 'cipher') w.x('ezSubmit')(s); else if (t === 'sym') for (let i = 0; i < s.length; i++) { w.x('ezPress')(s[i]); await until(W, () => moved() || g().r.prog === i + 1, 5000); } else if (t === 'maze') for (let i = 1; i < s.length; i++) { const d = s[i] - s[i - 1]; w.x('ezMove')(d === 1 ? 'r' : d === -1 ? 'l' : d > 0 ? 'd' : 'u'); await until(W, () => moved() || g().r.pos === s[i], 5000); }
        else if (t === 'wire') { for (let i = 0; i < s.length; i++) if (s[i]) { w.x('ezFlip')(i, 1); await until(W, () => g().r.on[i] === 1, 5000); } w.x('ezCommit')(); } else for (let k = 0; k < s.length; k++) { for (const b of s[k]) P[q.own[b]].x('ezHold')(b, 50 + b, true); await until(W, () => moved() || g().r.step > k, 9000); for (const b of s[k]) P[q.own[b]].x('ezHold')(b, 50 + b, false); await run(W, 400); }
        if (await until(W, () => moved(), 6000)) done.push(t); else stuck = `第 ${ri + 1} 间 ${t} 没有开`; } if (!stuck && !await until(W, () => g().ph === 'win' && !g().wrong, 5000)) stuck = `没有赢（答错 ${g().wrong}）`; if (stuck) break; await run(W, 6000); }
    say(`${n} 个人 ${hard ? '烧脑' : '普通'}：照答案按，两局 10 间都开、都赢`, !stuck && done.length === 10 && TS.every(t => done.includes(t)), stuck || (errs(W)[0] ? '错误 ' + errs(W)[0] : '')); if (errs(W).length) bad++; }
  console.log(bad ? `=== ${bad} 个没过` : 'PASS 密室逃脱：每一间都解得完'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
