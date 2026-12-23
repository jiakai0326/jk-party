// 🏆 比赛规则（src/cup.js）：不用浏览器，直接在 node 里跑。3–8 个人、两种赛制、抽签 / 自己选、同分、轮空、每一轮都有人弃权、全部人都弃权也不会卡住。
const fs = require('fs'), path = require('path');
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; if (!ok || !process.env.Q) console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const N = ['trnFmts', 'trnPlan', 'trnSeat', 'trnNew', 'trnM', 'trnTable', 'trnReady', 'trnStart', 'trnFrame', 'trnForfeit', 'trnNext', 'trnState', 'trnRank', 'trnName', 'trnFrom', 'trnNeed'];
const E = new Function(fs.readFileSync(path.join(__dirname, '..', 'src', 'cup.js'), 'utf8') + '\nreturn {' + N.join(',') + '};')();
const { trnFmts, trnPlan, trnSeat, trnNew, trnM, trnTable, trnReady, trnStart, trnFrame, trnForfeit, trnNext, trnState, trnRank, trnName, trnFrom, trnNeed } = E;
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const ids = n => Array.from({ length: n }, (_, i) => 'p' + i), jc = o => JSON.parse(JSON.stringify(o));

// 打完整个比赛：同时开、随机哪一桌先打完；quit(m) 回 0 / 1 = 那一边弃权。每一步检查没有人同时在两桌、状态存得进 JSON
function run(T, o = {}) {
  let steps = 0, par = 0; const bad = [], met = [];
  while (T.ph !== 'over') {
    if (steps++ > 400) { bad.push('stuck'); break; }
    T = jc(T); const rd = trnReady(T);
    for (const m of rd) { const q = o.quit ? o.quit(m, 'ready') : -1; if (q === 0 || q === 1) { trnForfeit(T, m.id, q); continue; } trnStart(T, m.id); if (m.p[0] === m.p[1]) bad.push('self'); if (m.st === 'g') met.push(m.p.slice().sort().join()); }
    const live = T.ms.filter(m => m.ph === 'play'), who = live.flatMap(m => m.p); if (new Set(who).size !== who.length) bad.push('two tables at once'); par = Math.max(par, live.length);
    if (!live.length) { if (!rd.length && T.ph !== 'over') { bad.push('dead end'); break; } continue; }
    const m = live[Math.floor(rnd() * live.length)], q = o.quit ? o.quit(m, 'play') : -1; if (q === 0 || q === 1) { trnForfeit(T, m.id, q); continue; }
    const w = o.win ? o.win(m) : rnd() < 0.5 ? 0 : 1, a = 1 + Math.floor(rnd() * 7), b = Math.floor(rnd() * a); trnFrame(T, m.id, w, w ? [b, a] : [a, b]);
  }
  return { T, bad, par, met };
}
for (let n = 2; n <= 8; n++) for (const fmt of trnFmts(n)) {
  const bad = []; let par = 0;
  for (let k = 0; k < 200; k++) {
    const T0 = trnNew(ids(n), { fmt, bo: [1, 3] }, rnd); if (T0.seats.slice().sort().join() !== ids(n).join()) bad.push('seats');
    const r = run(T0), T = r.T; bad.push(...r.bad); par = Math.max(par, r.par);
    const f = trnM(T, 'F'), rk = trnRank(T); if (f.ph !== 'done' || Math.max(...f.fr) !== 2) bad.push('final not best of 3');
    if (rk.length !== n || new Set(rk.map(x => x.id)).size !== n || rk[0].r !== 1 || rk[0].id !== f.p[f.w] || rk[1].r !== 2) bad.push('rank ' + JSON.stringify(rk));
    if (rk.some((x, i) => i && x.r < rk[i - 1].r)) bad.push('rank order');
    if (T.gr) { const sz = T.gr.map(g => g.length), want = sz.reduce((s, c) => s + c * (c - 1) / 2, 0); if (new Set(r.met).size !== want || r.met.length !== want) bad.push('round robin'); if (n >= 5 && (T.gr.length !== 2 || Math.abs(sz[0] - sz[1]) > 1)) bad.push('groups');
      if (n >= 5) { const t0 = trnTable(T, 0), t1 = trnTable(T, 1), S1 = trnM(T, 'S1'), S2 = trnM(T, 'S2'); if (S1.p[0] !== t0[0].id || S1.p[1] !== t1[1].id || S2.p[0] !== t1[0].id || S2.p[1] !== t0[1].id) bad.push('semis'); } }
    else { const byes = T.ms.filter(m => m.bye).length, full = n <= 2 ? 2 : n <= 4 ? 4 : 8; if (byes !== full - n) bad.push('byes ' + byes); if (T.ms.filter(m => !m.bye).length !== n - 1) bad.push('n-1 matches'); }
    for (const id of ids(n)) { const s = trnState(T, id); if (s !== (id === rk[0].id ? 'champ' : 'out') || trnNext(T, id)) bad.push('end state ' + s); }
  }
  say(`${n} people, ${fmt}: 200 tournaments reach a champion`, !bad.length, bad.length ? [...new Set(bad)].slice(0, 5).join(' / ') : `up to ${par} tables at once`);
}
// 每一轮都有人弃权（开始前 / 打到一半），还有「全部人都不在」
for (let n = 3; n <= 8; n++) for (const fmt of trnFmts(n)) for (const st of ['g', 'q', 's', 'f']) for (const when of ['ready', 'play']) {
  if (!trnNew(ids(n), { fmt }, rnd).ms.some(m => m.st === st && !m.bye)) continue; const bad = [];
  for (let k = 0; k < 30; k++) { const r = run(trnNew(ids(n), { fmt, wo: [7, 0] }, rnd), { quit: (m, w) => (m.st === st && w === when ? (rnd() < 0.5 ? 0 : 1) : -1) }); bad.push(...r.bad); if (r.T.ms.some(m => m.st === st && !m.bye && !(m.wo === 1 && m.pt[m.w] === 7 && m.pt[1 - m.w] === 0))) bad.push('wo score'); }
  say(`${n} ${fmt}: someone gives up in every ${st} match (${when})`, !bad.length, [...new Set(bad)].join('/'));
}
{ const bad = []; for (let n = 3; n <= 8; n++) for (const fmt of trnFmts(n)) { const r = run(trnNew(ids(n), { fmt }, rnd), { quit: () => 0 }); bad.push(...r.bad); if (trnRank(r.T).length !== n) bad.push('rank'); } say('everybody gone: still ends, no dead end', !bad.length, bad.join('/')); }
// 自己选位置
{ const T = trnNew(ids(8), { fmt: 'group', seats: { p7: 0, p6: 1, p0: 4 } }, rnd); say('own seats are kept', T.seats[0] === 'p7' && T.seats[1] === 'p6' && T.seats[4] === 'p0' && T.own.p7 && T.own.p0 && !T.own.p1);
  const c = trnNew(ids(4), { fmt: 'ko', seats: { p0: 2, p1: 2, p2: 99, p3: -1 } }, rnd); say('two people on one seat / silly seats: first one keeps it, others drawn', c.seats[2] === 'p0' && new Set(c.seats).size === 4 && !c.own.p1);
  const cnt = {}; for (let i = 0; i < 4000; i++) { const s = trnSeat(ids(4), null, Math.random).join(); cnt[s] = (cnt[s] || 0) + 1; } say('draw is fair (24 orders, all about equal)', Object.keys(cnt).length === 24 && Math.max(...Object.values(cnt)) < 260 && Math.min(...Object.values(cnt)) > 90); }
// 同分
const grp = (n, res) => { const T = trnNew(ids(n), { fmt: 'group', seats: Object.fromEntries(ids(n).map((id, i) => [id, i])) }, rnd); for (const [a, b, x, y] of res) { const m = T.ms.find(m => m.st === 'g' && m.p.includes('p' + a) && m.p.includes('p' + b)); trnStart(T, m.id); const w = m.p.indexOf('p' + a); trnFrame(T, m.id, w, w ? [y, x] : [x, y]); } return { T, t: trnTable(T, 0).map(r => r.id).join() }; };
say('two level: the one who won their match is ahead, even with a worse difference', grp(4, [[0, 1, 1, 0], [1, 2, 9, 0], [1, 3, 9, 0], [0, 2, 1, 0], [3, 0, 9, 0], [2, 3, 1, 0]]).t === 'p0,p1,p2,p3', grp(4, [[0, 1, 1, 0], [1, 2, 9, 0], [1, 3, 9, 0], [0, 2, 1, 0], [3, 0, 9, 0], [2, 3, 1, 0]]).t);
say('three level in a circle: difference decides', grp(3, [[0, 1, 5, 4], [1, 2, 7, 1], [2, 0, 3, 2]]).t === 'p1,p0,p2', grp(3, [[0, 1, 5, 4], [1, 2, 7, 1], [2, 0, 3, 2]]).t);
say('circle, same difference: more points scored', grp(3, [[0, 1, 5, 4], [1, 2, 8, 7], [2, 0, 3, 2]]).t === 'p1,p2,p0', grp(3, [[0, 1, 5, 4], [1, 2, 8, 7], [2, 0, 3, 2]]).t);
say('everything the same: draw order, and every phone gets the same order', grp(3, [[0, 1, 5, 4], [1, 2, 5, 4], [2, 0, 5, 4]]).t === 'p0,p1,p2');
// 名次表、下一场、三战两胜
{ const { T } = grp(4, [[0, 1, 5, 2], [2, 3, 5, 1]]); const x = trnNext(T, 'p0'); say('next match is known', x && x.opp === 'p2' && trnState(T, 'p0') === 'next' && trnState(T, 'zz') === 'none', trnName(T, x.m)); say('placeholders', trnFrom(T, trnM(T, 'F').src[0]) === '小组第 1' && trnM(T, 'F').p[0] === null);
  const K = trnNew(ids(5), { fmt: 'ko', seats: Object.fromEntries(ids(5).map((id, i) => [id, i])) }, rnd); say('5 straight knock-out: 3 byes, only 2 tables can start (Q1 + the free semi)', trnReady(K).map(m => m.id).join() === 'Q1,S2', trnReady(K).map(m => m.id).join());
  const F = trnNew(ids(2), { bo: [1, 3] }, rnd); trnStart(F, 'F'); say('best of 3: one frame does not end it', trnFrame(F, 'F', 0, [3, 1]) === false && F.ph === 'play' && trnFrame(F, 'F', 1, [0, 4]) === false && trnFrame(F, 'F', 1, [2, 4]) === true && F.ph === 'over' && trnNeed(F, trnM(F, 'F')) === 2 && trnFrame(F, 'F', 1, [2, 4]) === false && trnForfeit(F, 'F', 0) === false); }
console.log(fails ? fails + ' FAIL' : 'ALL PASS'); process.exit(fails ? 1 : 0);
