  // ═════════ 🏆 比赛的规则（2026-12-23 加）═════════
  // 小组赛 / 四强 / 决赛 / 直接淘汰：抽签、排场次、积分、同分怎么比、晋级、轮空、弃权。全部是纯函数：不碰画面、不碰网络、不碰时间，状态是可以存进房间的普通 JSON，别的游戏也可以用。
  // 前缀是 trn / TRN（cup / CUP / .cup- 已经给「🏆 对决模式」用了，不要混）。test/t_trn.js 直接在 node 里跑这个文件。
  //   const T = trnNew(ids, { fmt: 'group' | 'ko', seats: { id: 位置 }, bo: [平常几局, 决赛几局], wo: [弃权时赢的人算几分, 0] }, Math.random)
  //   trnReady(T)                  现在可以马上开打的场次（两个人都知道是谁、都没在打）
  //   trnStart(T, mid)             这一场开始
  //   trnFrame(T, mid, side, [a, b])  打完一局：side 赢，两边各拿几分；回 true = 这一场打完了
  //   trnForfeit(T, mid, side)     side 弃权，对方直接赢
  //   trnTable(T, 组) / trnNext(T, id) / trnState(T, id) / trnRank(T)   给画面用
  // 场次 m：{ id, st: 'g' 小组 | 'q' 八强 | 's' 四强 | 'f' 决赛, gi 第几组, rd 第几轮, p: [id, id], src: [从哪里来, …], ph: 'wait' | 'play' | 'done', w: 哪边赢, fr: [局, 局], pt: [分, 分], wo: 1 = 弃权, bye: 1 = 轮空 }
  const TRN_ST = { g: '小组赛', q: '八强', s: '四强', f: '决赛' }, TRN_GN = ['A 组', 'B 组'];
  // n 个人可以用哪几种赛制（第一个是默认）
  const trnFmts = n => (n < 3 ? ['ko'] : ['group', 'ko']);
  // 赛制长什么样：每一组有哪几个位置 / 第一轮每一场是哪两个位置（null = 轮空）
  function trnPlan(n, fmt) {
    if (fmt === 'group' && n >= 3) { const a = n <= 4 ? n : Math.ceil(n / 2), all = Array.from({ length: n }, (_, i) => i); return { fmt: 'group', n, groups: n <= 4 ? [all] : [all.slice(0, a), all.slice(a)], first: null }; }
    const F = { 2: [[0, 1]], 3: [[0, 1], [2, null]], 4: [[0, 1], [2, 3]], 5: [[0, 1], [2, null], [3, null], [4, null]], 6: [[0, 1], [2, null], [3, 4], [5, null]], 7: [[0, 1], [2, 3], [4, 5], [6, null]], 8: [[0, 1], [2, 3], [4, 5], [6, 7]] };
    return { fmt: 'ko', n, groups: null, first: F[Math.max(2, Math.min(8, n))] };
  }
  const TRN_RR = { 2: [[[0, 1]]], 3: [[[0, 1]], [[1, 2]], [[2, 0]]], 4: [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]] }; // 小组循环：每一轮谁打谁
  function trnSeat(ids, seats, rnd) { // 自己选了位置的先坐（两个人选同一个：排前面的坐），其他人抽签
    const n = ids.length, out = new Array(n).fill(null), rest = [];
    for (const id of ids) { const s = seats ? seats[id] : null; if (Number.isInteger(s) && s >= 0 && s < n && out[s] == null) out[s] = id; else rest.push(id); }
    for (let i = rest.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [rest[i], rest[k]] = [rest[k], rest[i]]; }
    for (let i = 0; i < n; i++) if (out[i] == null) out[i] = rest.pop();
    return out;
  }
  function trnNew(ids, o, rnd) {
    ids = [...new Set(ids)].slice(0, 8); const n = ids.length, fmt = trnFmts(n).includes(o.fmt) ? o.fmt : trnFmts(n)[0], P = trnPlan(n, fmt), seats = trnSeat(ids, o.seats, rnd || Math.random), own = {};
    seats.forEach((id, i) => { if (o.seats && o.seats[id] === i) own[id] = 1; });
    const T = { v: 1, fmt, n, bo: (o.bo || [1, 3]).slice(), wo: (o.wo || [1, 0]).slice(), seats, own, gr: P.groups ? P.groups.map(g => g.map(i => seats[i])) : null, ms: [], fin: [], ph: 'play' };
    const mk = (id, st, x) => T.ms.push({ id, st, gi: -1, rd: 0, p: [null, null], src: null, ph: 'wait', w: -1, fr: [0, 0], pt: [0, 0], wo: 0, bye: 0, ...x });
    if (T.gr) {
      T.gr.forEach((g, gi) => { let k = 0; (TRN_RR[g.length] || []).forEach((rd, r) => rd.forEach(([a, b]) => mk('AB'[gi] + ++k, 'g', { gi, rd: r, p: [g[a], g[b]] }))); });
      if (T.gr.length > 1) { mk('S1', 's', { src: [{ g: 0, r: 0 }, { g: 1, r: 1 }] }); mk('S2', 's', { src: [{ g: 1, r: 0 }, { g: 0, r: 1 }] }); mk('F', 'f', { src: [{ m: 'S1' }, { m: 'S2' }] }); }
      else mk('F', 'f', { src: [{ g: 0, r: 0 }, { g: 0, r: 1 }] });
    } else {
      const F = P.first, st = F.length === 1 ? 'f' : F.length === 2 ? 's' : 'q', nm = i => (st === 'f' ? 'F' : (st === 's' ? 'S' : 'Q') + (i + 1));
      F.forEach(([a, b], i) => mk(nm(i), st, b == null ? { p: [seats[a], null], ph: 'done', w: 0, bye: 1 } : { p: [seats[a], seats[b]] }));
      if (st === 'q') { mk('S1', 's', { src: [{ m: 'Q1' }, { m: 'Q2' }] }); mk('S2', 's', { src: [{ m: 'Q3' }, { m: 'Q4' }] }); }
      if (st !== 'f') mk('F', 'f', { src: [{ m: 'S1' }, { m: 'S2' }] });
    }
    T.ms.sort((a, b) => 'gqsf'.indexOf(a.st) - 'gqsf'.indexOf(b.st) || a.rd - b.rd || a.gi - b.gi);
    trnFill(T); return T;
  }
  const trnM = (T, mid) => T.ms.find(m => m.id === mid) || null;
  const trnBo = (T, m) => (m.st === 'f' ? T.bo[1] : T.bo[0]), trnNeed = (T, m) => Math.floor(trnBo(T, m) / 2) + 1; // 几局、要赢几局
  const trnGDone = (T, gi) => T.ms.every(m => m.gi !== gi || m.ph === 'done');
  // 小组积分表：先比赢几场；两个人一样 → 比他们打的那一场；三个以上一样 → 先比互相打的那几场，再比净胜，再比拿了几分；还是一样 → 抽签时排前面的
  function trnTable(T, gi) {
    const R = T.gr[gi].map((id, i) => ({ id, i, n: 0, w: 0, l: 0, pf: 0, pa: 0 })), by = {}; R.forEach(r => (by[r.id] = r)); const ms = T.ms.filter(m => m.gi === gi && m.ph === 'done');
    for (const m of ms) for (const s of [0, 1]) { const r = by[m.p[s]]; r.n++; if (m.w === s) r.w++; else r.l++; r.pf += m.pt[s]; r.pa += m.pt[1 - s]; }
    const beat = (a, b) => { const m = ms.find(x => x.p.includes(a.id) && x.p.includes(b.id)); return m ? (m.p[m.w] === a.id ? 1 : -1) : 0; };
    const split = (rows, keys) => { // 照第一个标准分堆，同一堆的再用下一个标准
      if (rows.length < 2) return rows; if (rows.length === 2) { const h = beat(rows[0], rows[1]); if (h) return h > 0 ? rows : [rows[1], rows[0]]; }
      if (!keys.length) return rows.sort((a, b) => a.i - b.i);
      const v = new Map(rows.map(r => [r, keys[0](r, rows)])), piles = {}; rows.forEach(r => (piles[v.get(r)] = piles[v.get(r)] || []).push(r));
      return Object.keys(piles).map(Number).sort((a, b) => b - a).flatMap(k => split(piles[k], keys.slice(1)));
    };
    const piles = {}; R.forEach(r => (piles[r.w] = piles[r.w] || []).push(r));
    return Object.keys(piles).map(Number).sort((a, b) => b - a).flatMap(k => split(piles[k], [(r, all) => all.reduce((s, x) => s + (x !== r && beat(r, x) > 0 ? 1 : 0), 0), r => r.pf - r.pa, r => r.pf]));
  }
  function trnFill(T) { // 知道是谁了就填进下一场
    for (const m of T.ms) { if (!m.src || m.ph !== 'wait') continue;
      m.src.forEach((s, i) => { if (m.p[i] != null) return; if (s.m) { const f = trnM(T, s.m); if (f.ph === 'done') m.p[i] = f.p[f.w]; } else if (trnGDone(T, s.g)) m.p[i] = trnTable(T, s.g)[s.r].id; }); }
    if (trnM(T, 'F').ph === 'done') T.ph = 'over';
  }
  function trnReady(T) {
    const busy = new Set(T.ms.filter(m => m.ph === 'play').flatMap(m => m.p)), out = [];
    for (const m of T.ms) { if (m.ph !== 'wait' || m.p[0] == null || m.p[1] == null || busy.has(m.p[0]) || busy.has(m.p[1])) continue; out.push(m); busy.add(m.p[0]); busy.add(m.p[1]); }
    return out;
  }
  function trnStart(T, mid) { const m = trnM(T, mid); if (!m || m.ph !== 'wait' || m.p[0] == null || m.p[1] == null) return false; m.ph = 'play'; return true; }
  function trnEnd(T, m, side) { m.ph = 'done'; m.w = side; T.fin.push(m.id); trnFill(T); }
  function trnFrame(T, mid, side, pts) {
    const m = trnM(T, mid); if (!m || m.ph !== 'play' || (side !== 0 && side !== 1)) return false;
    m.fr[side]++; if (pts) { m.pt[0] += pts[0]; m.pt[1] += pts[1]; }
    if (m.fr[side] < trnNeed(T, m)) return false; trnEnd(T, m, side); return true;
  }
  function trnForfeit(T, mid, side) {
    const m = trnM(T, mid); if (!m || m.ph === 'done' || m.p[0] == null || m.p[1] == null) return false;
    m.wo = 1; m.pt = side ? [T.wo[0], T.wo[1]] : [T.wo[1], T.wo[0]]; trnEnd(T, m, 1 - side); return true;
  }
  // 这个人下一场（或正在打的）：{ m, opp } opp = null 还不知道是谁；没有了 = null
  function trnNext(T, id) { const m = T.ms.find(x => x.ph === 'play' && x.p.includes(id)) || T.ms.find(x => x.ph === 'wait' && x.p.includes(id)); return m ? { m, opp: m.p[m.p[0] === id ? 1 : 0] } : null; }
  // 'play' 在打 | 'next' 知道下一场 | 'wait' 等别人打完才知道有没有出线 | 'out' 淘汰了 | 'champ' 冠军 | 'none' 没参加
  function trnState(T, id) {
    if (!T.seats.includes(id)) return 'none'; const f = trnM(T, 'F'); if (f.ph === 'done' && f.p[f.w] === id) return 'champ';
    const x = trnNext(T, id); if (x) return x.m.ph === 'play' ? 'play' : 'next';
    if (T.ms.some(m => m.st !== 'g' && m.ph === 'done' && m.p.includes(id) && m.p[m.w] !== id)) return 'out';
    const gi = T.gr ? T.gr.findIndex(g => g.includes(id)) : -1; return gi >= 0 && trnGDone(T, gi) ? 'out' : 'wait';
  }
  // 最后名次：冠军、亚军、四强输的并列第 3…；没出线的照小组里赢几场、净胜排
  function trnRank(T) {
    const out = [], put = (ids, r) => ids.forEach(id => { if (id != null && !out.some(x => x.id === id)) out.push({ id, r }); }), los = st => T.ms.filter(m => m.st === st && m.ph === 'done' && !m.bye).map(m => m.p[1 - m.w]), f = trnM(T, 'F');
    if (f.ph === 'done') { put([f.p[f.w]], 1); put([f.p[1 - f.w]], 2); }
    put(los('s'), out.length + 1); put(los('q'), out.length + 1);
    if (T.gr) { const left = T.gr.flatMap((_, gi) => trnTable(T, gi)).filter(r => !out.some(x => x.id === r.id)).sort((a, b) => b.w / (b.n || 1) - a.w / (a.n || 1) || (b.pf - b.pa) - (a.pf - a.pa) || b.pf - a.pf); left.forEach(r => out.push({ id: r.id, r: out.length + 1 })); }
    T.seats.forEach(id => put([id], out.length + 1)); return out;
  }
  // 场次的名字：「A 组第 2 轮」「四强 1」「决赛」；还不知道是谁的位置：「A 组第 1」「八强 2 的赢家」
  const trnName = (T, m) => (m.st === 'g' ? `${T.gr.length > 1 ? TRN_GN[m.gi] : '小组赛'} 第 ${m.rd + 1} 轮` : m.st === 'f' ? '决赛' : `${TRN_ST[m.st]} ${m.id.slice(1)}`);
  const trnFrom = (T, s) => (!s ? '' : s.m ? `${s.m[0] === 'Q' ? '八强' : '四强'} ${s.m.slice(1)} 赢家` : `${T.gr.length > 1 ? TRN_GN[s.g] : '小组'}第 ${s.r + 1}`);
