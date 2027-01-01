// 🔐 主题密室：每个主题 × 1–6 人 × 很多种子，一定解得完（纯 node，不开浏览器）
// 一、每一题只看线索把全部可能试一遍 → 刚好一个解，而且就是答案
// 二、从开始一直解到逃出去：每一步只可以用「现在走得到、打得开、看得到」的东西。线索看不到就不可以用答案。东西、机关、线索都要真的走得到（地图格子）
// 三、中间一直有人乱按、乱拿、乱给、走掉、回来，还是解得完（没有死路）；走掉的人手上的东西一定回到拿得到的地方
// node test/t_esc4_sol.js [每个主题每种人数几个种子，不写 = 40] [只跑哪个主题]
const N = require('./lib_ngt'), { room, errs } = N, K = +process.argv[2] || 40, ONLY = process.argv[3]; let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK   ' : 'FAIL ') + t + (x == null || x === '' ? '' : '  · ' + x)); };
const rng = s => () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
(async () => {
  const [W0, L] = await room(1, { seed: 5 }), X = s => L[0].x(s), TH = X('ER_TH'), mk = X('erNew'), wof = X('erW'), Do = X('erDo'), people = X('erPeople'), goals = X('erGoals'), stand = X('erStand'), flood = X('erFlood'), grid = X('erGrid'), cellAt = X('erCellAt'), reachZ = X('erReach'), hid = X('erHid'), lk = X('erLk'), inside = X('erIn'), cap = X('erCap'), needN = X('erNeedN'), held = X('erMine1'), who = X('erWho'), inkN = X('erInkN');
  const NOW = Date.now(); let tot = 0, uq = 0; const MC = new Map(); // 同一张地图（同样的门开着）走得到哪里只算一次
  function play(th, seed, n, mess) { // 回 '' = 解完，不然回哪里卡住
    const R = rng(seed * 31 + n * 7 + (mess ? 3 : 0)), pick = a => a[Math.floor(R() * a.length)], P = Array.from({ length: n }, (_, i) => 'p' + i), g = mk(th, seed, P, 20), W = wof(g), st = W.st; g.end = NOW + 1e9; let open = 0, cnt = 0, steps = 0;
    for (const p of W.props) if (!p.n) return '没有名字 ' + p.id; for (const s of W.steps) { if (s.hg && s.hg.join() !== W.P[s.id].code.join()) return '提示的符号不是答案 ' + s.id; if (s.h.length !== 3 || s.h.some(x => !x || /undefined|NaN/.test(x))) return '提示不完整 ' + s.id; if (!W.P[s.id] && !W.grp[s.id] && !W.all[s.id]) return '目标没有对到东西 ' + s.id; }
    for (const p of W.props) if (/^(code|slot|sw|valve|tune|pick|walk)$/.test(p.a) && !W.cl[p.id]) return '没有写线索在哪 ' + p.id;
    const pv0 = () => { const G = grid(W, g); return flood(G, cellAt(G, st[0], st[1])); };
    for (let t = 0; t < 900; t++) {
      if (g.ph === 'win') return { steps, par: open / Math.max(1, cnt) };
      if (mess && R() < 0.35) { const p = pick(W.props), v = pick(['open', 'try', 'put', 'get', 'tog', 'press', 'set', 'tune', 'turn', 'pick', 'fall', 'take', 'back', 'give', 'hint', 'held', 'lev']), me = pick(g.eyes); let a = Math.floor(R() * 4), b = Math.floor(R() * 4); const it = pick(Object.keys(W.items)); if (v === 'try') { a = (p.code || []).map(() => 0); b = g.wrong; if (p.code && a.join() === p.code.join()) continue; } if (v === 'put') b = it; if (v === 'take') { a = it; } if (v === 'back') a = it; if (v === 'give') { a = it; b = pick(P); } if (v === 'tog') b = a % 2; if (v === 'pick' && a === p.hit) continue; if (v === 'tune' && a === p.fq) continue; if (v === 'held') { a = [pick(W.props).id]; if (g.eyes.length < 2) continue; } Do(W, g, me, v, v === 'hint' ? pick(W.steps).id : v === 'held' ? (pick(Object.keys(W.grp).concat('x'))) : p.id, a, b); continue; }
      if (mess && R() < 0.05) { const here = P.filter(() => R() < 0.6); if (here.length) { const h0 = Object.keys(g.it).filter(i => P.includes(g.it[i]) && !here.includes(g.it[i])); people(W, g, here); for (const i of h0) if (g.it[i] != null) return '走掉的人还拿着 ' + i; for (const i in g.it) if (g.it[i] !== 'x' && g.it[i] !== '@' && !g.eyes.includes(g.it[i])) return '东西在不在的人手上 ' + i; } continue; }
      const E = g.eyes, me = pick(E), GR = grid(W, g), ck = MC.get(GR) || MC.set(GR, { pv: pv0(), at: new Map() }).get(GR), pv = ck.pv, zs = reachZ(W, g, 0), can = p => !hid(g, p) && zs.has(p.zi), at = ck.at, walk = p => { if (!at.has(p.id)) { const s = stand(W, g, p, pv); at.set(p.id, !!s && s.d < 1.75); } return at.get(p.id); };
      for (const p of W.props) if (can(p) && !walk(p)) return `走不到 ${p.id}（${p.n}）`; for (const p of W.props) if (!zs.has(p.zi) && p.sol && at.get('!' + p.id) == null && (at.set('!' + p.id, 1), stand(W, g, p, pv) || { d: 9 }).d < 0.7) return `门没开就碰得到 ${p.id}`;
      const gs = goals(W, g); open += gs.length; cnt++; if (!gs.length) return '没有目标'; for (const s of gs) { const p = W.P[s.id] || W.grp[s.id]; if (p && p.has && !p.has.some(i => W.props.some(q => (q.key === i || (q.acc || []).includes(i)) && !g.f[q.id])) && !W.steps.some(q => q.need.includes(s.id) && !g.f[q.id])) return `目标 ${s.id} 里面的东西已经没有用了，还叫人去开`; if (p && p.a) { const l = lk(g, p); if (l && W.steps.some(q => q.id === l)) return `目标 ${s.id} 出现了，可是还锁着（${l}）`; } }
      const sees = id => { const p = W.P[id]; if (!can(p) || !walk(p) || lk(g, p)) return false; if (p.a === 'box' && !g.f[id]) return false; if ((p.a === 'slot' || p.a === 'code') && !g.f[id]) return false; if (p.a === 'note' && !p.pg) return false; for (let i = 0; i < inkN(p); i++) if (!E.includes(who(W, g, p, i))) return false; return true; }, know = k => (W.cl[k] || []).every(sees);
      const A = []; const give = i => { const h = g.it[i]; return E.includes(h) ? h : null; };
      for (const p of W.props) { if (!can(p)) continue; const f = g.f[p.id];
        if (p.has && f) for (const i of inside(W, g, p.id)) { const q = E.filter(x => held(W, g, x).length < cap(g)); if (q.length) A.push(() => Do(W, g, pick(q), 'take', p.id, i)); }
        if (p.a === 'bell' ? g.f[p.grp] : f) continue; if (lk(g, p)) continue;
        if (p.a === 'box') { if (!p.key) A.push(() => Do(W, g, me, 'open', p.id)); else { const h = give(p.key); if (h) { A.push(() => Do(W, g, h, 'open', p.id)); } } }
        else if (p.a === 'code') { if (know(p.id)) A.push(() => Do(W, g, me, 'try', p.id, p.code.slice(), g.wrong)); }
        else if (p.a === 'slot') { if (!know(p.id)) continue; const s = g.p[p.id] || Array(p.ns).fill(0), so = p.so ? p.so : p.sol3 ? p.sol3.map(i => p.acc[i]) : p.acc.slice(0, p.ns), w = s.findIndex((x, i) => x && x !== so[i]); if (w >= 0) { const q = E.filter(x => held(W, g, x).length < cap(g)); if (q.length) A.push(() => Do(W, g, pick(q), 'get', p.id, w)); } else { const i = s.findIndex((x, k) => !x && give(so[k])); if (i >= 0) A.push(() => Do(W, g, give(so[i]), 'put', p.id, i, so[i])); } }
        else if (p.a === 'sw') { if (know(p.id)) { const on = g.p[p.id] || 0; for (let i = 0; i < p.sw.m.length; i++) if (((on >> i) & 1) !== ((p.sw.s >> i) & 1)) A.push(() => Do(W, g, me, 'tog', p.id, i, (p.sw.s >> i) & 1)); } }
        else if (p.a === 'valve') { if (know(p.id)) { const s = g.p[p.id] || [0, 0, 0]; for (let i = 0; i < 3; i++) if (s[i] !== p.val.x[i]) A.push(() => Do(W, g, me, 'set', p.id, i, p.val.x[i])); } }
        else if (p.a === 'tune') { if (know(p.id)) A.push(() => Do(W, g, me, 'tune', p.id, p.fq)); } else if (p.a === 'pick') { if (know(p.id)) A.push(() => Do(W, g, me, 'pick', p.id, p.hit)); } else if (p.a === 'walk') { if (know(p.id)) A.push(() => Do(W, g, me, 'cross', p.id)); } else if (p.a === 'lev') A.push(() => Do(W, g, me, 'lev', p.id));
        else if (p.a === 'bell') { const q = W.grp[p.grp]; if (!lk(g, q) && know(p.grp) && q.sol[g.p[p.grp] || 0] === p.i) A.push(() => Do(W, g, me, 'press', p.id, g.p[p.grp] || 0)); }
        else if (p.a === 'dir') { const q = W.grp[p.grp]; if (!g.f[p.grp] && !lk(g, q) && know(p.grp) && (g.p[p.id] || 0) !== q.want[p.id]) A.push(() => Do(W, g, me, 'turn', p.id, 0, g.p[p.id] || 0)); } }
      for (const k in W.grp) { const h = W.grp[k]; if (h.a !== 'hold' || g.f[k] || lk(g, h)) continue; const ps = h.ps.filter(i => can(W.P[i]) && walk(W.P[i])); if (ps.length >= needN(g, h)) A.push(() => Do(W, g, me, 'held', k, ps.slice(0, needN(g, h)))); }
      if (!A.length) { // 手满了又用不到：放回去，别人再拿
        const all = E.flatMap(x => held(W, g, x).map(i => [x, i])); if (all.length && Object.keys(W.items).some(i => g.it[i] == null)) { const [x, i] = pick(all); Do(W, g, x, 'back', null, i); continue; } return `卡住了：${gs.map(s => s.id).join('、')}（${n} 人，手上 ${all.map(a => a[1]).join(' ')}）`; }
      steps++; if (pick(A)() === false) return '动作没有成功';
    }
    return '太久：' + goals(W, g).map(s => s.id).join();
  }
  // 新手怎样读：四选三的排顺序，「红色不在左边」不可以也读成「红色用不到」（2027-01-02 查到一半的题会这样变成不只一个答案）
  { const mkR = X('ezR'), Ord = X('erOrd'), T = X('erOrdT'), H = X('erOrdH'), ok = X('erOrdOk'), NM = ['甲', '乙', '丙', '丁', '戊'], ng = [], nh = []; let c = 0; for (const [m, k, lo, hi] of [[4, 3, 3, 5], [5, 4, 4, 6], [4, 4, 3, 6]]) for (let s = 0; s < K * 5; s++) { c++; const o = Ord(mkR(s * 7 + 3), m, k, lo, hi), S = ['前面', ['第一', '第二', '第三', '第四'].slice(0, k)], tx = o.set.map(q => T(q, NM.slice(0, m), S)), one = o.all.filter(x => o.set.every((q, i) => (q.k === 'N' && !tx[i].includes('要用') && x.indexOf(q.a) < 0) || ok(q, x))); if (one.length !== 1) ng.push(`${m} 选 ${k} 种子 ${s}：${one.length} 个`); if (m > k) { const un = [...Array(m).keys()].filter(a => !o.x.includes(a)), xs = o.set.filter(q => q.k === 'X').map(q => q.a), said = new Set(o.set.flatMap(q => [q.a, q.b]).filter(a => a != null)), no = xs.length ? xs : [...Array(m).keys()].filter(a => !said.has(a)); if (no.join() !== un.join() || /讲「用不到」/.test(H(o.set, '个')) !== tx.some(t => t.includes('用不到'))) nh.push(`${m} 选 ${k} 种子 ${s}`); } }
    say(`排顺序：照字面读也只有一个答案（${c} 题）`, !ng.length, ng.slice(0, 3).join(' | ')); say('排顺序：提示讲的「没有念到的那个用不到」每一题都对', !nh.length, nh.slice(0, 3).join(' | ')); }
  for (const th of Object.keys(TH)) { if (ONLY && ONLY !== th) continue;
    { const ng = []; for (let k = 0; k < K * 6; k++) { const W = wof({ th, seed: (k * 7919 + 17) % 1e9 }); for (const [n, all, ok, sol] of W.chk) { uq++; const s = all.filter(ok); if (s.length !== 1 || JSON.stringify(s[0]) !== JSON.stringify(sol)) ng.push(`种子 ${k * 7919 + 17} ${n}：${s.length} 个解`); } } say(`${TH[th].n}：每一题刚好一个解（${K * 6} 个种子）`, !ng.length, ng.slice(0, 3).join(' | ')); }
    for (let n = 1; n <= 6; n++) { const ng = []; let par = 0, c = 0; for (let k = 0; k < K; k++) for (const m of [0, 1]) { const seed = (k * 104729 + n * 7919) % 1e9, x = play(th, seed, n, m); tot++; if (typeof x === 'string') ng.push(`种子 ${seed}${m ? '（乱按）' : ''}：${x}`); else if (!m) { par += x.par; c++; } } say(`${TH[th].n} ${n} 人：${K} 个种子照解、${K} 个一直有人乱按和走掉，都逃出去`, !ng.length, ng.slice(0, 3).join(' | ') || `平均 ${(par / c).toFixed(1)} 个目标可以同时做`); }
  }
  if (errs(W0).length) { bad++; console.log('FAIL', errs(W0)[0]); }
  console.log(`一共 ${tot} 局、${uq} 题`); console.log(bad ? `=== ${bad} 个没过` : 'PASS 主题密室：每一局都逃得出去'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
