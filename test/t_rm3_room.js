// 🚪 换房间那一下：上一间房还没做完的事不可以做到新的房间里（2026-12-27）。假的服务器，纯 node
// node test/t_rm3_room.js
const { world } = require('./lib_room'); let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); };
const go = async (W, p, c) => { p.x('joinRoom')(c); if (!await W.until(() => p.st() && p.x('code') === c, 9000)) throw new Error('进不到 ' + c); };
(async () => {
  { // 网络慢：第一下还在存，第二下在后面排队，人已经走去别的房间
    const W = world({ prov: 0 }), [a] = await W.room(['a', 'b']), A = W.code, [c] = await W.room(['c']), B = W.code; await W.run(1000);
    W.late = (p, q) => (p === a && q.op === 'update' ? 4000 : 0); const r = [];
    a.api.save(st => { st.t1 = 1; }).then(v => r.push(v)); a.api.save(st => { st.t2 = (st.t2 || 0) + 1; st.startChips = 7; }).then(v => r.push(v));
    await W.run(300); a.x('leaveRoom')(); await go(W, a, B); W.late = null; await W.run(9000);
    const s = W.rooms[B].state; say('排队的那一下没有存去新的房间', !s.t2 && s.startChips !== 7, `新房间 t2=${s.t2} 筹码 ${s.startChips}，第一间 t1=${W.rooms[A].state.t1}`);
    say('两下都有回来，不会一直等', r.length === 2, r.join(',')); const ok = await a.save(st => { st.t3 = 1; }); await W.run(500); say('到了新的房间照样存得到', ok === true && W.rooms[B].state.t3 === 1 && c.st().t3 === 1);
    say('没有错误', !W.err.length, W.err[0]);
  }
  { // 房主不见的钟：上一间的房主不见了，到了新的房间要从头算
    const W = world({ prov: 0 }), [a, g] = await W.room(['a', 'g']), A = W.code, [c] = await W.room(['c']), B = W.code; await W.run(500);
    a.dead = 1; for (const x of [...W.chans]) if (x.p === a) W.chans.delete(x); for (const x of W.chans) if (x.name === 'room-' + A) x.hs.filter(h => h.type === 'presence').forEach(h => h.cb());
    await W.run(500); g.x('hostGone()'); await W.run(40000); say('第一间：房主断线，自动换人当', W.rooms[A].state.hostId === 'g');
    let n = 0, m = 0; g.x('leaveRoom')(); g.w.__onR = () => { n++; if (g.x('hostGone()')) m++; }; await go(W, g, B); await W.run(3000);
    say('第二间：房主好好的，没有出现「我来当房主」', n > 0 && !m, `画了 ${n} 次，${m} 次说房主不见了`); say('第二间的房主没有变', W.rooms[B].state.hostId === 'c' && c.st().hostId === 'c');
  }
  { // 🏆 上一间房的今晚排行、比分赛、对决、分队，不可以带去新的房间；回去旧的那间还在
    const W = world({ prov: 0 }), L = await W.room(['a', 'b', 'd', 'e']), A = W.code, [a] = L; await W.run(500);
    await a.save(st => { st.night = { a: 9, b: 4 }; st.wins = { tug: { a: 2 } }; st.game = 'rps'; }); for (const [i, p] of L.entries()) { p.lobby.pickTeam(i < 2 ? 0 : 1); await W.run(600); } a.lobby.cupStart(3); await W.run(1500); await a.save(st => { st.match = { game: 'rps', n: 3, round: 2, score: { a: 2 }, done: false }; }); /* 开对决会关掉比分赛，所以这里自己放回去，两样一起看 */
    const o = W.rooms[A].state; say('第一间：四样都有', o.night.a === 9 && o.match && o.match.score.a === 2 && o.cup && Object.keys(o.pickTeam || {}).length === 4, JSON.stringify([o.night, o.match && o.match.score, !!o.cup, o.pickTeam]));
    for (const p of L) { p.x('leaveRoom')(); await W.run(200); } a.x('createRoom')(); await W.until(() => a.st() && a.x('code') !== A, 6000); const B = a.x('code'); await W.run(800); for (const p of L.slice(1)) await go(W, p, B); await W.run(2000);
    const n = W.rooms[B].state; say('第二间：四样都是空的，每台都一样', n.players.length === 4 && n.phase === 'lobby' && L.every(p => { const s = p.st(); return !Object.keys(s.night || {}).length && !Object.keys(s.wins || {}).length && !s.match && !s.cup && !Object.keys(s.pickTeam || {}).length && !s.last; }), JSON.stringify([n.night, n.wins, n.match, n.cup, n.pickTeam]));
    a.api.save(st => { st.game = 'rps'; }); await W.run(600); a.lobby.match(3); await W.run(800); const m = a.st().match; say('第二间再开比分赛：从 0 比 0 开始', m && m.round === 0 && !Object.keys(m.score).length);
    for (const p of L) p.x('leaveRoom')(); await W.run(500); await go(W, L[1], A); await W.run(1500); const s = L[1].st(); say('回去第一间：分数还在', s.night.a === 9 && s.match.score.a === 2, JSON.stringify([s.night, s.match && s.match.score]));
  }
  console.log(bad ? `=== ${bad} 个没过` : '=== ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
