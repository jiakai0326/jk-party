  // ═════════ 🔐 密室逃脱：全队一起逃出 5 间上锁的房间 ═════════
  // 每一间的线索拆开分在每个人手机上（g.deal），没有人自己解得出来，要讲出来。
  // 平常画 3D（g_escape3.js）；载不到 three.js 或手机画不动就画这里的平面版，两边用同一份状态、同一组动作。
  // 状态全在 st.g：types 这局 5 间是哪几种、ri 第几间、r 这一间的题（每种题都有出题器，保证只有一个解）、
  // deal 谁拿哪几张线索、op 谁操作、end 倒数到几点（答错 / 提示就把 end 往前扣）。
  // 房主的手机当时钟：时间到、开下一间、「同步门」判谁按住。按住的讯号不进状态，走 bcast（escH / escL）。
  const EZ = { ROOMS: 5, WRONG: 20, HINT: 45, HMAX: 2, DOOR: 3400, MAXP: 6 };
  const EZ_T = {
    code: { n: '保险库', s: '转轮密码锁', tip: '把线索念出来，一起推出 4 位密码。' },
    sym: { n: '标本室', s: '符号机关', tip: '符号要照顺序按。顺序的规则在队友手上。' },
    maze: { n: '通风管', s: '盲走', tip: '走的人看不到陷阱。看图的人看不到他在哪。' },
    wire: { n: '配电室', s: '电闸', tip: '先算好要开哪几个开关，再合闸。' },
    cipher: { n: '档案室', s: '暗号', tip: '把密文翻成数字。对照表被撕成几张。' },
    sync: { n: '气闸舱', s: '同步门', tip: '每一步，对的人同时按住。你的指令在别人手上。' },
  };
  const EZ_OP = { sym: 1, maze: 1 }; // 这两种只有一个人操作，其他人拿线索
  const EZ_STORY = ['电梯动了。上到 B4，走廊的灯闪了一下。', 'B3。墙上有抓痕，有人比你们早来过。', 'B2。广播响了一声，又断了。', 'B1。闻到外面的空气了。还有最后一道门。'];
  const EZ_BC = [['红', '#e5484d'], ['蓝', '#4c7dff'], ['绿', '#30a46c'], ['黄', '#e2b93b'], ['紫', '#9d6be0'], ['橙', '#f76808']];
  const EZ_SW = 'ABCDEF';
  // 原创的抽象符号（自己画的 SVG，每部手机长得一样）。没有名字，玩的人要自己形容
  const EZ_GL = [
    '<path d="M4 20Q20 5 36 20Q20 35 4 20Z"/><circle cx="20" cy="20" r="4.5"/>',
    '<path d="M20 36V12M8 6v8q0 9 12 9t12-9V6"/>',
    '<path d="M8 6h24L8 34h24Z"/>',
    '<circle cx="14" cy="20" r="9"/><circle cx="26" cy="20" r="9"/>',
    '<path d="M5 14l7.5 8l7.5-8l7.5 8l7.5-8M5 26l7.5 8l7.5-8l7.5 8l7.5-8"/>',
    '<path d="M27 5A16 16 0 1 0 27 35A12 12 0 1 1 27 5Z"/><circle cx="29" cy="20" r="2.2"/>',
    '<rect x="6" y="6" width="28" height="28"/><path d="M6 6l28 28M34 6L6 34"/>',
    '<circle cx="20" cy="8" r="4"/><circle cx="8" cy="30" r="4"/><circle cx="32" cy="30" r="4"/><path d="M18 11.5L10 26.5M22 11.5l8 15M12 30h16"/>',
    '<path d="M20 36V5M10 15L20 5l10 10M7 28h26"/>',
    '<path d="M20 4l14 16l-14 16L6 20ZM6 20h28"/>',
    '<path d="M12 4v32M28 4v32M12 12h16M12 20h16M12 28h16"/>',
    '<circle cx="20" cy="12" r="8"/><path d="M20 20v16M20 28h7M20 34h5"/>',
    '<path d="M5 7h30L20 35Z"/><circle cx="20" cy="16" r="3"/>',
    '<path d="M6 20a7 7 0 0 1 14 0a7 7 0 0 0 14 0M20 6v28"/>',
  ];
  const ezG = (i, cls = '') => `<svg class="ez-g ${cls}" viewBox="0 0 40 40" aria-hidden="true">${EZ_GL[i]}</svg>`;
  const ezN = n => Array.from({ length: n }, (_, i) => i);
  const ezBits = m => { let c = 0; for (; m; m >>= 1) c += m & 1; return c; };
  const ezR = seed => { const r = rng32(seed); r.n = n => Math.floor(r() * n); r.pick = a => a[r.n(a.length)]; r.sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = r.n(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; }; return r; };
  let ez = null, ezForce = null; // ezForce：测试用，指定这局是哪几种房间

  // ───────── 出题器（每种都只有一个解；ezBrute 用笨方法全部试一遍来验） ─────────
  // 从一堆「真的」线索里挑出刚好够的一组：all = 全部可能的答案，ok(c, x) = 线索 c 对答案 x 成不成立
  function ezPickClues(r, pool, all, ok, minNeed) {
    let cand = all, set = [];
    for (const c of pool) {
      if (cand.length <= 1) break;
      const nx = cand.filter(x => ok(c, x));
      if (nx.length && nx.length < cand.length && (nx.length <= cand.length * 0.8 || cand.length < 12)) { set.push(c); cand = nx; }
    }
    if (cand.length !== 1) return null;
    for (const c of r.sh(set)) { const rest = set.filter(x => x !== c); if (all.filter(x => rest.every(q => ok(q, x))).length === 1) set = rest; } // 多余的拿掉
    return set.length >= minNeed ? set : null;
  }
  // 🔢 密码锁：4 位数字，线索是一句一句的逻辑
  let ezAll4 = null;
  const ezCodes = () => ezAll4 || (ezAll4 = ezN(10000).map(v => [Math.floor(v / 1000), Math.floor(v / 100) % 10, Math.floor(v / 10) % 10, v % 10]));
  function ezCodeOk(c, d) {
    switch (c.k) {
      case 'par': return d[c.i] % 2 === c.v;
      case 'lt': return d[c.i] < c.v;
      case 'gtv': return d[c.i] > c.v;
      case 'sum': return d[c.i] + d[c.j] === c.v;
      case 'dif': return d[c.i] - d[c.j] === c.v;
      case 'same': return d[c.i] === d[c.j];
      case 'gt': return d[c.i] > d[c.j];
      case 'prod': return d[c.i] * d[c.j] === c.v;
      case 'max': return d.every((x, j) => j === c.i || x < d[c.i]);
      case 'min': return d.every((x, j) => j === c.i || x > d[c.i]);
      case 'nodup': return new Set(d).size === 4;
      case 'pair': return new Set(d).size < 4;
      case 'tot': return d[0] + d[1] + d[2] + d[3] === c.v;
      case 'has': return d.includes(c.v);
      case 'no': return !d.includes(c.v);
      case 'cnt': return d.filter(x => x % 2).length === c.v;
      case 'eq': return d[c.i] === c.v;
    }
    return true;
  }
  const ezP = i => `第 ${i + 1} 位`;
  function ezCodeTxt(c) {
    switch (c.k) {
      case 'par': return `${ezP(c.i)}是${c.v ? '单' : '双'}数`;
      case 'lt': return `${ezP(c.i)}小于 ${c.v}`;
      case 'gtv': return `${ezP(c.i)}大于 ${c.v}`;
      case 'sum': return `${ezP(c.i)} + ${ezP(c.j)} = ${c.v}`;
      case 'dif': return `${ezP(c.i)}比${ezP(c.j)}大 ${c.v}`;
      case 'same': return `${ezP(c.i)}和${ezP(c.j)}一样`;
      case 'gt': return `${ezP(c.i)}比${ezP(c.j)}大`;
      case 'prod': return `${ezP(c.i)} × ${ezP(c.j)} = ${c.v}`;
      case 'max': return `${ezP(c.i)}是最大的`;
      case 'min': return `${ezP(c.i)}是最小的`;
      case 'nodup': return '四个数字都不一样';
      case 'pair': return '有数字重复';
      case 'tot': return `四位加起来是 ${c.v}`;
      case 'has': return `里面有 ${c.v}`;
      case 'no': return `里面没有 ${c.v}`;
      case 'cnt': return `一共有 ${c.v} 个单数`;
      case 'eq': return `${ezP(c.i)}是 ${c.v}`;
    }
    return '';
  }
  function ezGenCode(r, hard) {
    const kinds = hard ? ['par', 'gt', 'sum', 'dif', 'prod', 'tot', 'cnt', 'no', 'max', 'min', 'nodup', 'pair'] : ['par', 'lt', 'gtv', 'sum', 'dif', 'same', 'max', 'min', 'nodup', 'pair', 'has', 'no'];
    for (let tr = 0; ; tr++) {
      const d = ezN(4).map(() => r.n(10)), pool = [];
      for (let i = 0; i < 4; i++) {
        pool.push({ k: 'par', i, v: d[i] % 2 });
        if (d[i] <= 8) pool.push({ k: 'lt', i, v: Math.min(9, d[i] + 1 + r.n(3)) });
        if (d[i] >= 1) pool.push({ k: 'gtv', i, v: Math.max(0, d[i] - 1 - r.n(3)) });
        if (d.every((x, j) => j === i || x < d[i])) pool.push({ k: 'max', i });
        if (d.every((x, j) => j === i || x > d[i])) pool.push({ k: 'min', i });
        for (let j = i + 1; j < 4; j++) {
          pool.push({ k: 'sum', i, j, v: d[i] + d[j] }, { k: 'prod', i, j, v: d[i] * d[j] });
          if (d[i] === d[j]) pool.push({ k: 'same', i, j });
          else { const a = d[i] > d[j] ? i : j, b = a === i ? j : i; pool.push({ k: 'dif', i: a, j: b, v: d[a] - d[b] }, { k: 'gt', i: a, j: b }); }
        }
      }
      pool.push({ k: new Set(d).size === 4 ? 'nodup' : 'pair' }, { k: 'tot', v: d[0] + d[1] + d[2] + d[3] }, { k: 'cnt', v: d.filter(x => x % 2).length });
      [...new Set(d)].forEach(v => pool.push({ k: 'has', v }));
      r.sh(ezN(10).filter(v => !d.includes(v))).slice(0, 3).forEach(v => pool.push({ k: 'no', v }));
      const use = r.sh(pool.filter(c => kinds.includes(c.k))), set = ezPickClues(r, use, ezCodes(), ezCodeOk, tr < 80 ? 4 : 2);
      if (!set || (set.length > 7 && tr < 80)) continue;
      const cards = set.map(c => ({ ...c, need: 1 })), like = (a, b) => a.k === b.k && a.i === b.i && a.j === b.j;
      for (const c of use) { if (cards.length >= 6) break; if (!cards.some(x => like(x, c))) cards.push(c); }
      return { t: 'code', cards, hints: r.sh(ezN(4)).slice(0, 2).map(i => ({ k: 'eq', i, v: d[i] })), sol: d };
    }
  }
  // 🔣 符号机关：面板上几个符号要照顺序按，其中有假的
  const ezArr = {}; // 从 m 个里面照顺序排 n 个的全部排法
  function ezArrange(m, n) {
    const k = m + ':' + n; if (ezArr[k]) return ezArr[k];
    const out = [], cur = [], used = Array(m).fill(false);
    (function go() { if (cur.length === n) { out.push(cur.slice()); return; } for (let i = 0; i < m; i++) if (!used[i]) { used[i] = true; cur.push(i); go(); cur.pop(); used[i] = false; } })();
    return (ezArr[k] = out);
  }
  function ezSymOk(c, x) {
    const a = x.indexOf(c.a), b = c.b == null ? 0 : x.indexOf(c.b);
    if (c.k === 'fake') return a < 0;
    if (a < 0 || b < 0) return false;
    return c.k === 'bef' ? a < b : c.k === 'adj' ? b === a + 1 : c.k === 'gap' ? Math.abs(a - b) === 2 : c.k === 'pos' ? a === c.i : c.k === 'npos' ? a !== c.i : true;
  }
  function ezGenSym(r, hard) {
    const N = hard ? 6 : 5, F = hard ? 2 : 1;
    for (let tr = 0; ; tr++) {
      const gl = r.sh(ezN(EZ_GL.length)).slice(0, N + F), seq = gl.slice(0, N), panel = r.sh(gl), pool = [];
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) { pool.push({ k: 'bef', a: seq[i], b: seq[j] }); if (j === i + 1) pool.push({ k: 'adj', a: seq[i], b: seq[j] }); if (j === i + 2) pool.push(r() < 0.5 ? { k: 'gap', a: seq[i], b: seq[j] } : { k: 'gap', a: seq[j], b: seq[i] }); }
        if (hard) { if (i > 0 && i < N - 1) pool.push({ k: 'npos', a: seq[i], i: r() < 0.5 ? 0 : N - 1 }); } else if (i === 0 || i === N - 1) pool.push({ k: 'pos', a: seq[i], i });
      }
      gl.slice(N).forEach(a => pool.push({ k: 'fake', a }));
      const all = ezArrange(N + F, N).map(ix => ix.map(i => panel[i])), use = r.sh(pool), set = ezPickClues(r, use, all, ezSymOk, tr < 80 ? 4 : 2);
      if (!set || (set.length > (hard ? 8 : 6) && tr < 80)) continue;
      const cards = set.map(c => ({ ...c, need: 1 }));
      for (const c of [...use.filter(c => c.k === 'fake'), ...use]) { if (cards.length >= 5) break; if (!cards.some(x => x.k === c.k && x.a === c.a && x.b === c.b)) cards.push(c); }
      return { t: 'sym', n: N, panel, prog: 0, cards, hints: r.sh(ezN(N)).slice(0, 2).map(i => ({ k: 'pos', a: seq[i], i })), sol: seq };
    }
  }
  // 🧭 盲走：格子里只有一条路走得到出口，其他都是陷阱（加几条死路）
  const ezNb = (W, c) => { const x = c % W, y = Math.floor(c / W), o = []; if (x > 0) o.push(c - 1); if (x < W - 1) o.push(c + 1); if (y > 0) o.push(c - W); if (y < W - 1) o.push(c + W); return o; };
  function ezGenMaze(r, hard) {
    const W = hard ? 6 : 5, lo = hard ? 12 : 9, hi = hard ? 17 : 12;
    for (let tr = 0; ; tr++) {
      const start = r.n(W * W), path = [start], want = lo + r.n(hi - lo + 1);
      while (path.length < want) { // 不碰到自己的路：新的一格只可以贴着上一格
        const cur = path[path.length - 1], opts = ezNb(W, cur).filter(c => !path.includes(c) && ezNb(W, c).every(q => q === cur || !path.includes(q)));
        if (!opts.length) break; path.push(r.pick(opts));
      }
      if (path.length < lo && tr < 400) continue;
      const exit = path[path.length - 1], open = new Set(path); let leaves = 0;
      for (const c of r.sh(ezN(W * W))) { if (leaves >= (hard ? 4 : 3)) break; if (open.has(c)) continue; const on = ezNb(W, c).filter(q => open.has(q)); if (on.length === 1 && on[0] !== exit) { open.add(c); leaves++; } } // 死路：只贴着一格，所以还是只有一条路
      const traps = r.sh(ezN(W * W).filter(c => !open.has(c))), P = 5, cards = ezN(P).map(i => ({ k: 'trap', c: traps.filter((_, j) => j % P === i).sort((a, b) => a - b), need: 1 })).filter(c => c.c.length);
      cards.push({ k: 'exit', c: exit, need: 1 });
      const a = Math.ceil((path.length - 1) / 3);
      return { t: 'maze', w: W, start, pos: start, trail: [start], hit: [], cards, hints: [{ k: 'safe', c: path.slice(1, 1 + a) }, { k: 'safe', c: path.slice(1 + a, 1 + 2 * a), exit }], sol: path };
    }
  }
  // 💡 电闸：每个开关会切换几盏灯，要刚好亮出目标的样子（开关之间互相独立，所以只有一种开法）
  function ezGenWire(r, hard) {
    const N = hard ? 6 : 5, M = 6;
    for (;;) {
      const sw = ezN(N).map(() => r.sh(ezN(M)).slice(0, hard ? 2 + r.n(2) : 2).reduce((m, i) => m | (1 << i), 0)), seen = new Set(); let dup = false;
      for (let s = 0; s < (1 << N) && !dup; s++) { let x = 0; for (let i = 0; i < N; i++) if ((s >> i) & 1) x ^= sw[i]; if (seen.has(x)) dup = true; seen.add(x); }
      if (dup || sw.reduce((a, b) => a | b, 0) !== (1 << M) - 1) continue;
      const on = r.sh(ezN(N)).slice(0, hard ? 3 + r.n(2) : 2 + r.n(2)), tgt = on.reduce((x, i) => x ^ sw[i], 0);
      if (ezBits(tgt) < 2) continue;
      const sol = ezN(N).map(i => (on.includes(i) ? 1 : 0)), off = ezN(N).filter(i => !sol[i]);
      const cards = sw.map((m, i) => ({ k: 'sw', i, m, need: 1 })); cards.push({ k: 'tgt', m: tgt, need: 1 });
      return { t: 'wire', n: N, m: M, on: Array(N).fill(0), cards, hints: [{ k: 'swh', i: r.pick(off), v: 0 }, { k: 'swh', i: r.pick(on), v: 1 }], sol };
    }
  }
  // 📜 暗号：符号 → 数字的对照表撕成几张，翻完还要照规则变一下
  const ezTw = (op, a) => (op === 'rev' ? a.slice().reverse() : op === 'inc' ? a.map(x => (x + 1) % 10) : op === 'dec' ? a.map(x => (x + 9) % 10) : op === 'swap' ? [a[a.length - 1], ...a.slice(1, -1), a[0]] : op === 'rot' ? [...a.slice(1), a[0]] : op === 'unrot' ? [a[a.length - 1], ...a.slice(0, -1)] : a);
  const EZ_INV = { rev: 'rev', inc: 'dec', dec: 'inc', swap: 'swap', rot: 'unrot' };
  const EZ_TWT = { rev: '整串倒过来读', inc: '每个数字加 1（9 变 0）', dec: '每个数字减 1（0 变 9）', swap: '头尾两个数字对调', rot: '把第一个数字搬到最后面' };
  function ezGenCipher(r, hard) {
    const L = hard ? 5 : 4, gl = r.sh(ezN(EZ_GL.length)).slice(0, L * 2), dg = r.sh(ezN(10)).slice(0, L * 2);
    const keys = ezN(L).map(i => r.sh([[gl[2 * i], dg[2 * i]], [gl[2 * i + 1], dg[2 * i + 1]]])), used = r.sh(keys.map(e => e[0])); // 每张表刚好有一格用得到
    let ops = r.sh(Object.keys(EZ_TWT)).slice(0, hard ? 2 : 1); if (ops.includes('inc') && ops.includes('dec')) ops = ['rev', 'inc'];
    const cards = [{ k: 'msg', g: used.map(e => e[0]), need: 1 }, ...keys.map(e => ({ k: 'key', e: r.sh(e), need: 1 })), ...ops.map((op, i) => ({ k: 'tw', op, n: i + 1, of: ops.length, need: 1 }))];
    const sol = ops.reduce((a, op) => ezTw(op, a), used.map(e => e[1]));
    return { t: 'cipher', len: L, cards, hints: r.sh(ezN(L)).slice(0, 2).map(i => ({ k: 'ans', i, v: sol[i] })), sol };
  }
  // ✋ 同步门：几个彩色按钮，每一步要刚好某几个一起按住。每个按钮的指令是一张线索（发给别人）
  function ezGenSync(r, hard, n) {
    const B = clamp(n || 1, 3, 6), L = hard ? 6 : 4, maxS = Math.min(B, hard ? 4 : 3), nRel = hard ? Math.max(1, Math.floor(B / 2)) : 1;
    for (;;) {
      const order = r.sh(ezN(B)), rel = order.slice(0, nRel), base = order.slice(nRel), how = {}; rel.forEach(b => (how[b] = { ref: r.pick(base), f: r() < 0.7 ? 'opp' : 'same' }));
      const steps = ezN(L).map(() => { const s = base.filter(() => r() < 0.45); rel.forEach(b => { if (s.includes(how[b].ref) === (how[b].f === 'same')) s.push(b); }); return s.sort((a, b) => a - b); });
      if (steps.some((s, k) => !s.length || s.length > maxS || (k && s.join() === steps[k - 1].join()))) continue;
      const cnt = ezN(B).map(b => steps.filter(s => s.includes(b)).length); if (cnt.some(c => c < 1 || c > L - 1)) continue;
      const list = b => ezN(L).filter(k => steps[k].includes(b));
      const cards = ezN(B).map(b => (how[b] ? { k: 'btn', b, f: how[b].f, ref: how[b].ref, need: 1 } : { k: 'btn', b, f: 'list', s: list(b), need: 1 }));
      return { t: 'sync', nb: B, len: L, ms: hard ? 2000 : 1500, step: 0, cards, hints: [...rel, ...r.sh(base)].slice(0, 2).map(b => ({ k: 'btnh', b, s: list(b) })), sol: steps };
    }
  }
  const EZ_GEN = { code: ezGenCode, sym: ezGenSym, maze: ezGenMaze, wire: ezGenWire, cipher: ezGenCipher, sync: ezGenSync };
  const ezGen = (type, seed, hard, n) => EZ_GEN[type](ezR(seed), !!hard, n);
  // 笨方法验题：只看线索（不看 p.sol），把全部可能的答案试一遍，回传有几个解和第一个解
  function ezBrute(p) {
    const cs = p.cards; let n = 0, sol = null; const hit = x => { if (!n) sol = x; n++; };
    if (p.t === 'code') ezCodes().forEach(d => { if (cs.every(c => ezCodeOk(c, d))) hit(d); });
    else if (p.t === 'sym') ezArrange(p.panel.length, p.n).forEach(ix => { const x = ix.map(i => p.panel[i]); if (cs.every(c => ezSymOk(c, x))) hit(x); });
    else if (p.t === 'maze') { // 数从起点走到出口、不踩陷阱、不走回头路的走法有几条
      const W = p.w, trap = new Set(cs.filter(c => c.k === 'trap').flatMap(c => c.c)), exit = cs.find(c => c.k === 'exit').c, seen = new Set([p.start]), cur = [p.start];
      (function go(c) { if (c === exit) { hit(cur.slice()); return; } for (const q of ezNb(W, c)) if (!trap.has(q) && !seen.has(q)) { seen.add(q); cur.push(q); go(q); cur.pop(); seen.delete(q); } })(p.start);
    } else if (p.t === 'wire') { const sw = cs.filter(c => c.k === 'sw'), tgt = cs.find(c => c.k === 'tgt').m; for (let s = 0; s < (1 << p.n); s++) { let x = 0; sw.forEach(c => { if ((s >> c.i) & 1) x ^= c.m; }); if (x === tgt) hit(ezN(p.n).map(i => (s >> i) & 1)); } }
    else if (p.t === 'cipher') {
      const msg = cs.find(c => c.k === 'msg').g, ent = cs.filter(c => c.k === 'key').flatMap(c => c.e), ops = cs.filter(c => c.k === 'tw').sort((a, b) => b.n - a.n).map(c => EZ_INV[c.op]), tot = Math.pow(10, p.len);
      for (let v = 0; v < tot; v++) { const a = ezN(p.len).map(i => Math.floor(v / Math.pow(10, p.len - 1 - i)) % 10), raw = ops.reduce((x, op) => ezTw(op, x), a); if (raw.every((d, i) => ent.some(e => e[0] === msg[i] && e[1] === d))) hit(a); }
    } else if (p.t === 'sync') { // 每一步：哪一组按钮符合全部指令
      const per = ezN(p.len).map(k => { const ok = []; for (let s = 0; s < (1 << p.nb); s++) { const inS = b => !!((s >> b) & 1); if (cs.every(c => (c.f === 'list' ? inS(c.b) === c.s.includes(k) : inS(c.b) === (inS(c.ref) === (c.f === 'same'))))) ok.push(ezN(p.nb).filter(inS)); } return ok; });
      n = per.reduce((a, o) => a * o.length, 1); sol = per.map(o => o[0]);
    }
    return { n, sol };
  }

  // ───────── 发线索 ─────────
  const ezOnIds = st => st.players.map(p => p.id).filter(id => !isBot(id) && isOn(id) && awGone(id) < 10).slice(0, EZ.MAXP); // 锁屏的人还算连着，可是看不到线索
  function ezDeal(st, g) {
    const on = ezOnIds(st), keep = g.ids.filter(id => on.includes(id)), ids = [...keep, ...on.filter(id => !keep.includes(id))].slice(0, EZ.MAXP);
    if (ids.length) g.ids = ids; // 掉线的人不发；中途进来的人从这里开始有份
    const p = g.r, n = g.ids.length, r = ezR(g.seed + g.ri * 131 + g.dn * 17 + 5), order = r.sh(g.ids), deal = {};
    g.ids.forEach(id => (deal[id] = []));
    g.op = EZ_OP[p.t] ? g.ids[(g.seed + g.ri + g.dn) % n] : null; // 操作的人每间换一个
    g.own = null;
    const idx = [...r.sh(ezN(p.cards.length).filter(i => p.cards[i].need)), ...r.sh(ezN(p.cards.length).filter(i => !p.cards[i].need))];
    if (p.t === 'sync') { // 按钮照顺序分给大家；每个按钮的指令发给「不是按这个按钮的人」
      g.own = {}; ezN(p.nb).forEach(b => (g.own[b] = g.ids[(b + g.ri + g.dn) % n]));
      p.cards.forEach((c, i) => { let h = g.own[(c.b + 1) % p.nb]; if (h === g.own[c.b] && n > 1) h = g.ids.filter(id => id !== g.own[c.b]).sort((x, y) => deal[x].length - deal[y].length)[0]; deal[h].push(i); });
    } else {
      const hold = g.op && n > 1 ? order.filter(id => id !== g.op) : order; // 操作的人手上是锁，线索给其他人
      idx.forEach((ci, k) => deal[hold[k % hold.length]].push(ci)); // 一定要用到的线索先轮流发，所以不会全在一个人手上
      hold.forEach((h, k) => { if (!deal[h].length) deal[h].push(idx[k % idx.length]); });
    }
    g.deal = deal;
  }
  function ezRoom(st, g) { // 开这一间：出题 + 发线索
    const n = ezOnIds(st).length || g.ids.length;
    g.r = ezGen(g.types[g.ri], g.seed + 1 + g.ri * 977, g.o.hard, n); g.rh = 0; g.rw = 0; g.dn = 0; g.rt0 = Date.now();
    ezDeal(st, g);
  }

  // ───────── 改状态 ─────────
  const ezNow = g => Date.now() + g.rt0 - myAt(g.rt0); // 这一间的时间是开门那台手机写的：换成它的时钟来比，时钟差几十秒的手机开门不会多扣或多送时间
  const ezS = () => (S && S.phase === 'play' && S.game === 'escape' && S.g && S.g.types ? S.g : null);
  const ezBump = (g, ok, t, by) => { g.last = { k: (g.last ? g.last.k : 0) + 1, ok, t, by: by || null, at: Date.now() }; }; // ok：0 错、1 对、2 讲一声
  function ezAct(fn) { const g = ezS(); if (!g || g.ph !== 'run') return; const ri = g.ri; save(st => { const q = st.g; if (!q || !q.types || q.ph !== 'run' || q.ri !== ri) return false; return fn(st, q); }); }
  function ezWrong(g, by, t) { g.end -= EZ.WRONG * 1000; g.wrong++; g.rw++; ezBump(g, 0, t, by); }
  const ezLog = (g, x) => g.log.push({ t: g.r.t, sec: Math.max(0, Math.round((ezNow(g) - g.rt0) / 1000)), w: g.rw, h: g.rh, x: x ? 1 : 0 });
  function ezSolved(st, g, by) {
    ezLog(g); g.left = Math.max(0, g.end - ezNow(g)); ezBump(g, 1, '门开了', by);
    if (g.ri >= EZ.ROOMS - 1) { g.ph = 'win'; awardTeam(st, g.ids); st.best = st.best || {}; st.best.escape = Math.max(st.best.escape || 0, Math.round(g.left / 1000)); } // 赢：全队拿分，记剩下几秒
    else { g.ph = 'door'; g.doorAt = Date.now(); } // 开门的几秒不算时间
  }
  const ezTap = (k, ms = 260) => { const now = performance.now(); ez.tapAt = ez.tapAt || {}; if (now - (ez.tapAt[k] || 0) < ms) return false; ez.tapAt[k] = now; return true; }; // 同一个键连按两下只算一下
  function ezSubmit(d) { d = d.map(Number); const g0 = ezS(), n0 = g0 && g0.wrong; /* 网络慢还没看到「不对」又按一次：只扣一次时间，对的照样开 */ ezAct((st, q) => { if (!q.r.sol || (q.r.t !== 'code' && q.r.t !== 'cipher')) return false; if (d.join('') === q.r.sol.join('')) ezSolved(st, q, me.id); else if (q.wrong !== n0) return false; else ezWrong(q, me.id, `${d.join(' ')} 不对`); }); }
  function ezPress(gl) { const g = ezS(); if (!g || g.r.t !== 'sym') return; const prog = g.r.prog; ezAct((st, q) => { const r = q.r; if (r.t !== 'sym' || r.prog !== prog || (q.ids.length > 1 && q.op !== me.id)) return false; if (r.sol[r.prog] === gl) { r.prog++; if (r.prog >= r.sol.length) ezSolved(st, q, me.id); } else { r.prog = 0; ezWrong(q, me.id, '顺序错了，从头按'); } }); }
  function ezMove(dir) {
    const g = ezS(); if (!g || g.r.t !== 'maze') return; const from = g.r.pos;
    ezAct((st, q) => {
      const r = q.r, W = r.w; if (r.t !== 'maze' || r.pos !== from || (q.ids.length > 1 && q.op !== me.id)) return false;
      const x = r.pos % W, y = Math.floor(r.pos / W), nx = x + (dir === 'l' ? -1 : dir === 'r' ? 1 : 0), ny = y + (dir === 'u' ? -1 : dir === 'd' ? 1 : 0); if (nx < 0 || ny < 0 || nx >= W || ny >= W) return false;
      const c = ny * W + nx, trap = r.cards.some(k => k.k === 'trap' && k.c.includes(c));
      if (trap) { if (!r.hit.includes(c)) r.hit.push(c); r.pos = r.start; r.trail = [r.start]; ezWrong(q, me.id, '踩到陷阱，回到起点'); return; }
      r.pos = c; if (!r.trail.includes(c)) r.trail.push(c);
      if (c === r.sol[r.sol.length - 1]) ezSolved(st, q, me.id);
    });
  }
  function ezFlip(i, v) { ezAct((st, q) => { const r = q.r; if (r.t !== 'wire' || r.on[i] === v) return false; r.on[i] = v; }); }
  function ezCommit() {
    const g0 = ezS(), n0 = g0 && g0.wrong; // 跟 ezSubmit 一样：连按只扣一次
    ezAct((st, q) => {
      const r = q.r; if (r.t !== 'wire') return false;
      let x = 0; r.cards.forEach(c => { if (c.k === 'sw' && r.on[c.i]) x ^= c.m; }); const bad = ezBits(x ^ r.cards.find(c => c.k === 'tgt').m);
      if (!bad) ezSolved(st, q, me.id); else if (q.wrong !== n0) return false; else ezWrong(q, me.id, `跳闸了，有 ${bad} 盏灯不对`);
    });
  }
  function ezHint() { const g = ezS(); if (!g) return; const rh = g.rh; ezAct((st, q) => { if (q.rh !== rh || q.rh >= Math.min(EZ.HMAX, q.r.hints.length)) return false; q.rh++; q.hints++; q.end -= EZ.HINT * 1000; ezBump(q, 2, `用了提示，−${EZ.HINT} 秒`, me.id); }); }
  function ezRedeal() { const g = ezS(); if (!g) return; const dn = g.dn; ezAct((st, q) => { if (q.dn !== dn) return false; q.dn++; ezDeal(st, q); ezBump(q, 2, '线索重新发了，看一下自己的', me.id); }); }
  const ezSol = () => { const g = ezS(); return g && g.r ? { t: g.r.t, sol: g.r.sol, op: g.op, own: g.own, deal: g.deal, ri: g.ri, ph: g.ph } : null; }; // 测试用：这一间的答案

  // ───────── 时钟（每 0.2 秒）：倒数、房主判时间到 / 开下一间 / 同步门 ─────────
  const ezClock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function ezStop() { if (ez) { clearInterval(ez.iv); clearTimeout(ez.endT); ez = null; } ez3Free(); }
  function ezInit(V) {
    const K = 'esc:' + V.code + ':' + V.gid, g = V.g;
    if (!ez || ez.key !== K) { ezStop(); ez = { key: K, hold: {}, hh: {}, once: {}, tapAt: {} }; ez.iv = setInterval(ezTick, 200); }
    const rk = g.ri + ':' + g.ph;
    if (ez.rk !== rk) { ez.rk = rk; ez.hold = {}; ez.hh = {}; ez.lamp = null; ez.pad = null; ez.arm = 0; ez.okSince = 0; ez.badSince = 0; ez.grace = Date.now() + 1500; if (ez.ri !== g.ri) { ez.ri = g.ri; ez.dial = null; } }
  }
  function ezOnce(k, f) { const now = Date.now(); if (now - (ez.once[k] || 0) < 3000) return; ez.once[k] = now; f(); }
  function ezTick() {
    const g = ezS(); if (!g || !ez) return;
    ezPaint(g); ez3Sync(g);
    const now = ezNow(g), boss = role === 'host' || !online.has(S.hostId); // 房主不在：别人晚 5 秒接手
    if (g.ph === 'run') {
      if (now >= g.end + (role === 'host' ? 0 : 5000) && boss) ezOnce('to', () => save(st => { const q = st.g; if (!q || !q.types || q.ph !== 'run' || ezNow(q) < q.end) return false; ezLog(q, 1); q.ph = 'lose'; q.left = 0; stampRes(st, Object.fromEntries(q.ids.map(id => [id, 0]))); }));
      else if (g.r.t === 'sync') { ezHoldSend(g); if (role === 'host') ezSyncJudge(g, Date.now()); }
      if (ez.arm && Date.now() - ez.arm >= 3000) { ez.arm = 0; render(); }
    } else if (g.ph === 'door' && boss && Date.now() - myAt(g.doorAt) >= EZ.DOOR + (role === 'host' ? 0 : 5000)) {
      const ri = g.ri; ezOnce('nx' + ri, () => save(st => { const q = st.g; if (!q || !q.types || q.ph !== 'door' || q.ri !== ri) return false; q.ri++; ezRoom(st, q); q.ph = 'run'; q.end = Date.now() + q.left; }));
    }
  }
  function ezPaint(g) { // 会一直变的东西直接改画面，不整页重画
    const now = ezNow(g), t = $('#ezT');
    if (t) { const ms = g.ph === 'run' ? g.end - now : g.ph === 'lose' ? 0 : g.left || 0; t.textContent = ezClock(ms); t.classList.toggle('hot', g.ph === 'run' && ms < 60000); }
    const L = g.last, m = $('#ezMsg'), T = g.r ? EZ_T[g.r.t] : null;
    if (L) {
      const K = ez.key + ':l:' + L.k, fresh = Math.abs(now - L.at) < 6000;
      if (fx.once(K) && fresh) {
        if (L.ok === 0) { sfx.err(); fx.flash(); fx.shake('.ez'); fx.pop('#ezT', `−${EZ.WRONG} 秒`); if (L.by === me.id) fx.vib([60, 40, 60]); }
        else if (L.ok === 2) { sfx.pop(); fx.pop('#ezT', L.t.includes('提示') ? `−${EZ.HINT} 秒` : '🔁'); }
        else if (g.ph === 'run') sfx.ok();
      }
      if (m) { const show = fresh && fx.t(K + ':t') < 5000 && g.ph === 'run', who = L.by ? esc(pname(L.by)) + '：' : ''; m.className = 'ez-msg ' + (show ? (L.ok === 0 ? 'no' : L.ok === 1 ? 'ok' : 'say') : ''); m.innerHTML = show ? (L.ok === 0 ? `✗ ${who}${esc(L.t)}　−${EZ.WRONG} 秒` : `${who}${esc(L.t)}`) : T ? T.tip : ''; }
    } else if (m && T) { m.className = 'ez-msg'; m.textContent = T.tip; }
    if (m && g.ph !== 'run') { m.className = 'ez-msg'; m.textContent = ''; }
    if (g.ph === 'run' && g.r.t === 'sync') {
      const lp = ez.lamp && now - ez.lamp.at < 2000 ? ez.lamp : null, on = new Set([...(lp ? lp.m : []), ...Object.keys(ez.hold).map(Number)]);
      $$('[data-el]').forEach(e => e.classList.toggle('on', on.has(+e.dataset.el)));
      const ring = $('#ezRing'); if (ring) ring.style.width = Math.round(100 * (lp && lp.p > 0 ? Math.min(1, lp.p + (lp.host ? 0 : (now - lp.at) / g.r.ms)) : 0)) + '%';
      if (ez.pad) ez.pad.querySelectorAll('[data-eh]').forEach(e => e.classList.toggle('on', ez.hold[+e.dataset.eh] != null));
    }
  }
  // 同步门：按住 / 放开告诉房主（不进状态，不然每按一下都要存一次）
  function ezHoldSend(g, force) {
    const h = Object.keys(ez.hold).map(Number), now = Date.now(); if (!force && (!h.length || now - (ez.sentAt || 0) < 450)) return;
    ez.sentAt = now; if (role === 'host') ez.hh[me.id] = { h, at: now }; else bcast({ t: 'escH', id: me.id, h });
  }
  function ezHold(b, pid, down) {
    const g = ezS(); if (!ez || !g || g.ph !== 'run' || g.r.t !== 'sync') return;
    if (down) { if (ez.hold[b] != null) return; ez.hold[b] = pid; sfx.tap(); fx.vib(15); } else { if (ez.hold[b] == null) return; delete ez.hold[b]; }
    ezHoldSend(g, true); ezPaint(g);
  }
  const ezDrop = e => { if (ez && ez.hold) for (const b of Object.keys(ez.hold)) if (!e || e.pointerId == null || ez.hold[b] === e.pointerId) ezHold(+b, 0, false); };
  window.addEventListener('pointerup', ezDrop, true); window.addEventListener('pointercancel', ezDrop, true); window.addEventListener('blur', () => ezDrop());
  POS_T.add('escH'); POS_T.add('escL'); // 排队只留最新那个
  function ezSyncJudge(g, now) { // 房主：现在谁按着，对不对
    const r = g.r, need = r.sol[r.step] || [], held = [];
    for (const [pid, o] of Object.entries(ez.hh)) if (now - o.at < 1600) for (const b of o.h) if (g.own[b] === pid && !held.includes(b)) held.push(b);
    held.sort((a, b) => a - b);
    const bad = held.filter(b => !need.includes(b)), all = !bad.length && need.every(b => held.includes(b)), step = r.step;
    if (bad.length && now >= ez.grace) { // 不该按的人按住超过 1 秒
      ez.badSince = ez.badSince || now;
      if (now - ez.badSince >= 1000) { ez.badSince = 0; ez.grace = now + 2500; const b = bad[0]; ezAct((st, q) => { if (q.r.t !== 'sync' || q.r.step !== step) return false; ezWrong(q, q.own[b], `${EZ_BC[b][0]}色这一步不该按`); }); }
    } else ez.badSince = 0;
    if (all) { // 刚好对的那几个一起按住够久 → 过一步
      ez.okSince = ez.okSince || now;
      if (now - ez.okSince >= r.ms) { ez.okSince = 0; ez.grace = now + 2000; ezAct((st, q) => { if (q.r.t !== 'sync' || q.r.step !== step) return false; q.r.step++; if (q.r.step >= q.r.sol.length) ezSolved(st, q, null); else ezBump(q, 1, `第 ${step + 1} 步过了，换第 ${step + 2} 步`, null); }); }
    } else ez.okSince = 0;
    const p = ez.okSince ? Math.min(1, (now - ez.okSince) / r.ms) : 0, sig = held.join(',') + '|' + (p > 0 ? 1 : 0);
    if (sig !== ez.lsig || now - (ez.lAt || 0) > 600) { ez.lsig = sig; ez.lAt = now; bcast({ t: 'escL', id: me.id, m: held, p: +p.toFixed(2) }); }
    ez.lamp = { m: held, p, at: now, host: 1 };
  }

  // ───────── 画面 ─────────
  const ezLamps = (M, mask, cls = '') => `<span class="ez-lamps ${cls}">${ezN(M).map(i => `<i class="${(mask >> i) & 1 ? 'on' : ''}">${i + 1}</i>`).join('')}</span>`;
  const ezSteps = s => s.map(k => k + 1).join('、');
  function ezCardIn(g, c) { // 一张线索里面写什么
    const p = g.r;
    switch (c.k) {
      case 'adj': return `${ezG(c.a)}<span>按完，马上按</span>${ezG(c.b)}`;
      case 'bef': return `${ezG(c.a)}<span>比</span>${ezG(c.b)}<span>早按</span>`;
      case 'gap': return `${ezG(c.a)}<span>和</span>${ezG(c.b)}<span>中间刚好隔一个</span>`;
      case 'pos': return `${ezG(c.a)}<span>${c.i === 0 ? '最先按' : c.i === p.n - 1 ? '最后按' : `是第 ${c.i + 1} 个按`}</span>`;
      case 'npos': return `${ezG(c.a)}<span>不是${c.i === 0 ? '最先' : '最后'}按的</span>`;
      case 'fake': return `${ezG(c.a)}<span>是假的，不要按</span>`;
      case 'sw': return `<b class="ez-tag">开关 ${EZ_SW[c.i]}</b><span>会动</span>${ezLamps(p.m, c.m)}`;
      case 'tgt': return `<b class="ez-tag g">目标</b><span>要亮</span>${ezLamps(p.m, c.m, 'aim')}`;
      case 'swh': return `<b class="ez-tag">开关 ${EZ_SW[c.i]}</b><span>${c.v ? '要打开' : '不用开，关着'}</span>`;
      case 'msg': return `<b class="ez-tag g">密文</b><span class="ez-gl">${c.g.map(x => ezG(x)).join('')}</span>`;
      case 'key': return `<b class="ez-tag">对照表</b><span class="ez-keys">${c.e.map(e => `<i>${ezG(e[0])}<em>=</em><b>${e[1]}</b></i>`).join('')}</span>`;
      case 'tw': return `<b class="ez-tag g">规则${c.of > 1 ? (c.n === 1 ? '一 · 先做' : '二 · 后做') : ''}</b><span>翻完以后：${EZ_TWT[c.op]}</span>`;
      case 'ans': return `<span>答案的${ezP(c.i)}是 <b class="ez-big">${c.v}</b></span>`;
      case 'btn': case 'btnh': {
        const nm = b => `<b class="ez-bc" style="--c:${EZ_BC[b][1]}">${EZ_BC[b][0]}色</b>`, who = g.own && g.own[c.b] && g.ids.length > 1 ? `<small class="ez-own">${esc(pname(g.own[c.b]))} 按</small>` : '';
        const txt = c.k === 'btnh' || c.f === 'list' ? `第 ${ezSteps(c.s)} 步按住。其他步放手。` : c.f === 'opp' ? `跟${nm(c.ref)}相反：它按就放，它放就按。` : `跟${nm(c.ref)}一样：一起按，一起放。`;
        return `<span>${nm(c.b)}${who}<br>${txt}</span>`;
      }
      case 'safe': return `<span>绿色的格子可以走${c.exit != null ? '，出口也标出来了' : ''}。看大家的地图。</span>`;
    }
    return `<span>${ezCodeTxt(c)}</span>`;
  }
  function ezGrid(p, o) { // 迷宫的格子：o.trap 我知道的陷阱、o.exit 我知道的出口、o.pos 走的人看到自己
    const W = p.w, cell = c => {
      const cls = [], hit = p.hit.includes(c); let tx = '';
      if (o.safe.has(c)) cls.push('safe');
      if (c === p.start) { cls.push('beg'); tx = '起'; }
      if (o.trap.has(c) || hit) { cls.push(hit ? 'hit' : 'trap'); tx = '✕'; }
      if (o.exit === c) { cls.push('ex'); tx = '出'; }
      if (o.pos != null && p.trail.includes(c) && c !== p.start) cls.push('been');
      if (o.pos === c) { cls.push('me'); tx = '●'; }
      return `<b class="${cls.join(' ')}">${tx}</b>`;
    };
    return `<div class="ez-grid w${W} ${o.cls || ''}" style="--w:${W}"><i></i>${ezN(W).map(x => `<i>${EZ_SW[x]}</i>`).join('')}${ezN(W).map(y => `<i>${y + 1}</i>` + ezN(W).map(x => cell(y * W + x)).join('')).join('')}</div>`;
  }
  function ezRunHTML(V) {
    const g = V.g, you = V.you, p = g.r, inG = g.ids.includes(you), solo = g.ids.length < 2, isOp = inG && (solo || g.op === you), host = role === 'host';
    const mine = (g.deal[you] || []).map(i => p.cards[i]), hints = p.hints.slice(0, g.rh), off = g.ids.filter(id => !isOn(id)), opName = g.op ? esc(pname(g.op)) : '';
    // 你的线索
    let clue = '', note = '';
    if (!inG) clue = `<div class="ez-role">你是中途进来的。<br>下一间会发线索给你，先帮忙想。</div>`;
    else if (p.t === 'maze') {
      const safe = new Set(hints.flatMap(h => h.c)), hx = hints.find(h => h.exit != null), ex = mine.find(c => c.k === 'exit');
      if (mine.length) clue = ezGrid(p, { trap: new Set(mine.filter(c => c.k === 'trap').flatMap(c => c.c)), exit: ex ? ex.c : hx ? hx.exit : null, pos: solo ? p.pos : null, safe, cls: solo ? 'solo' : '' }) + `<p class="ez-fine">✕ 是你知道的陷阱${ex ? '，「出」是出口' : '，出口在别人的图上'}。${solo ? '' : '你的图只有一部分。'}</p>`;
      else note = '这一间你来走。你没有地图，听队友讲。';
    } else if (!mine.length) note = '这一间你来操作。你没有线索，听队友讲。';
    else clue = mine.map(c => `<div class="ez-card">${ezCardIn(g, c)}</div>`).join('');
    const pub = hints.length ? `<section class="ez-sec ez-pub"><h4>提示 <small>大家都看到</small></h4>${hints.map(c => `<div class="ez-card pubc">${ezCardIn(g, c)}</div>`).join('')}</section>` : '';
    // 锁
    let lock = '', fine = '';
    if (p.t === 'code' || p.t === 'cipher') {
      const L = p.sol.length; if (!ez.dial || ez.dial.length !== L) ez.dial = Array(L).fill(0);
      lock = `<div class="ez-dials">${ez.dial.map((d, i) => `<div class="ez-dial"><button class="nohold" data-ed="${i}:1" aria-label="加">▲</button><b id="ezD${i}">${d}</b><button class="nohold" data-ed="${i}:-1" aria-label="减">▼</button></div>`).join('')}</div>${inG ? `<button class="btn gold big" id="ezGo">开锁</button>` : ''}`;
      fine = p.t === 'code' ? '谁都可以转。数字 0–9，0 算双数。' : '照密文的顺序翻成数字，再照规则变。';
    } else if (p.t === 'sym') {
      const done = p.sol.slice(0, p.prog);
      lock = `<div class="ez-slots">${p.sol.map((x, i) => `<i class="${i < p.prog ? 'on' : ''}">${i < p.prog ? ezG(x) : i + 1}</i>`).join('')}</div>` + (isOp ? `<div class="ez-panel n${p.panel.length}">${p.panel.map(x => `<button data-ep="${x}" class="${done.includes(x) ? 'on' : ''}" ${done.includes(x) ? 'disabled' : ''}>${ezG(x, 'lg')}</button>`).join('')}</div>` : `<p class="ez-opline">${avatar(g.op, 'sm')}<span><b>${opName}</b> 面前有 ${p.panel.length} 个符号按钮。告诉他先按哪个。</span></p>`);
      fine = `照顺序按 ${p.n} 个。按错就从头来。`;
    } else if (p.t === 'maze') {
      const safe = new Set(hints.flatMap(h => h.c)), hx = hints.find(h => h.exit != null);
      if (isOp && !solo) lock = ezGrid(p, { trap: new Set(), exit: hx ? hx.exit : null, pos: p.pos, safe, cls: 'walk' });
      if (isOp) lock += `<div class="ez-pad"><button data-em="u" class="u" aria-label="上">▲</button><button data-em="l" class="l" aria-label="左">◀</button><button data-em="d" class="d" aria-label="下">▼</button><button data-em="r" class="r" aria-label="右">▶</button></div>`;
      else lock = `<p class="ez-opline">${avatar(g.op, 'sm')}<span><b>${opName}</b> 在走，从「起」出发。走了 ${p.trail.length - 1} 格，踩到 ${p.hit.length} 次。</span></p>`;
      fine = isOp ? '● 是你。踩到陷阱会回到起点。' : '他看不到陷阱，你看不到他在哪。互相讲。';
    } else if (p.t === 'wire') {
      lock = `<div class="ez-sws">${p.on.map((v, i) => `<button class="ez-sw ${v ? 'on' : ''}" data-ew="${i}"><b>${EZ_SW[i]}</b><i></i><small>${v ? '开' : '关'}</small></button>`).join('')}</div><div class="ez-lamprow">${ezLamps(p.m, 0, 'dark')}<small>合闸才知道亮哪几盏</small></div>${inG ? `<button class="btn gold big" id="ezCommit">合闸</button>` : ''}`;
      fine = '两个开关动到同一盏灯 = 抵消，灯又暗掉。';
    } else if (p.t === 'sync') {
      lock = `<div class="ez-steps">${p.sol.map((_, i) => `<i class="${i < p.step ? 'd' : i === p.step ? 'c' : ''}">${i + 1}</i>`).join('')}</div><div class="ez-stepline">现在是<b>第 ${p.step + 1} 步</b>　对的人一起按住 ${p.ms / 1000} 秒</div>${solo ? '' : `<div class="ez-btns">${ezN(p.nb).map(b => `<span class="ez-lamp" data-el="${b}" style="--c:${EZ_BC[b][1]}"><i></i><b>${EZ_BC[b][0]}</b><small>${esc(pname(g.own[b]))}</small></span>`).join('')}</div>`}<div class="ez-ring"><i id="ezRing"></i></div><div id="ezPadSlot"></div>`;
      fine = '不该按的人按住超过 1 秒，扣 20 秒。';
    }
    const who = `<div class="ez-who">${g.ids.map(id => `<span class="${isOn(id) ? '' : 'off'}">${avatar(id, 'sm')}<em>${esc(pname(id))}</em><small>${!solo && g.op === id ? (p.t === 'maze' ? '在走' : '操作') : (g.deal[id] || []).length + ' 张'}</small></span>`).join('')}</div>`;
    const warn = off.length ? `<div class="ez-warn">${off.map(id => esc(pname(id))).join('、')} 掉线了，他手上的线索没人看到。${host ? '按下面「重新发线索」。' : '请房主按「重新发线索」。'}</div>` : '';
    const left = Math.min(EZ.HMAX, p.hints.length) - g.rh, armed = ez.arm && Date.now() - ez.arm < 3000;
    const bar = `<div class="ez-bar">${inG ? `<button class="btn ez-hint ${armed ? 'arm' : ''}" id="ezHint" ${left <= 0 ? 'disabled' : ''}>${left <= 0 ? '这一间的提示用完了' : armed ? `再按一次确认　−${EZ.HINT} 秒` : `提示 <small>−${EZ.HINT} 秒 · 剩 ${left} 次</small>`}</button>` : ''}${host ? `<button class="btn ez-re ${off.length ? 'warn' : ''}" id="ezRe">重新发线索</button>` : ''}</div>`;
    return { html: `<div class="smain ez">${ezHead(g)}<div class="ez-body">${warn}${note ? `<div class="ez-note">${note}</div>` : `<section class="ez-sec ez-mine ${solo && p.t === 'code' ? 'two' : ''}"><h4>你的线索 <small>${solo ? '一个人玩，全部都在这里' : p.t === 'sync' ? '这是别人的指令，告诉他' : '只有你看到，讲给大家听'}</small></h4>${clue}</section>`}${pub}<section class="ez-sec ez-lock"><h4>大家的锁 <small>${EZ_T[p.t].s}</small></h4>${lock}<p class="ez-fine">${fine}</p>${solo ? '' : who}</section></div></div><div class="bar">${bar}</div>`, bind: () => ezBind(V) };
  }
  const ezHead = g => `<div class="ez-h"><div class="ez-fl"><b>B${EZ.ROOMS - g.ri}</b><span class="ez-pips">${ezN(EZ.ROOMS).map(i => `<i class="${i < g.ri || g.ph === 'door' && i === g.ri ? 'd' : i === g.ri ? 'c' : ''}"></i>`).join('')}</span><small>第 ${g.ri + 1}/${EZ.ROOMS} 间</small></div><div class="ez-rm"><b>${EZ_T[g.r.t].n}</b><small>${EZ_T[g.r.t].s}</small></div><div class="ez-clock"><small>剩下</small><b id="ezT">${ezClock(g.ph === 'run' ? g.end - Date.now() : g.left || 0).replace(/./g, c => (c === ':' ? ':' : '–'))}</b></div></div><div class="ez-msg" id="ezMsg"></div>`;
  function ezDoorHTML(V) {
    const g = V.g, lg = g.log[g.log.length - 1] || { sec: 0, w: 0, h: 0 };
    return { html: `<div class="smain ez">${ezHead(g)}<div class="ez-door"><small>B${EZ.ROOMS - g.ri} · ${EZ_T[g.r.t].n}</small><h2>门开了</h2><p>${EZ_STORY[g.ri] || ''}</p><div class="ez-dst"><span>用了 <b>${ezClock(lg.sec * 1000)}</b></span><span>试错 <b>${lg.w}</b></span><span>提示 <b>${lg.h}</b></span></div><em>下一间　B${EZ.ROOMS - g.ri - 1}</em></div></div><div class="bar"><div class="wait">电梯上升中…</div></div>`, bind: () => ezBind(V) };
  }
  function ezEndHTML(V) {
    const g = V.g, win = g.ph === 'win', total = g.o.mins * 60, left = Math.round((g.left || 0) / 1000), cleared = g.log.filter(l => !l.x).length, host = role === 'host';
    const grade = !win ? '' : left >= total * 0.35 && !g.hints && g.wrong <= 2 ? 'S' : left >= total * 0.2 && g.hints <= 1 ? 'A' : 'B';
    const rows = ezN(EZ.ROOMS).map(i => { const l = g.log[i], T = EZ_T[g.types[i]]; return `<div class="ez-lr ${l ? (l.x ? 'x' : 'ok') : 'no'}"><b>B${EZ.ROOMS - i}</b><span>${T.n}<small>${T.s}</small></span>${l ? `<em>${ezClock(l.sec * 1000)}</em><i>${l.x ? '卡在这里' : (l.w ? `错 ${l.w}` : '一次过') + (l.h ? ` · 提示 ${l.h}` : '')}</i>` : '<em>—</em><i>没到</i>'}</div>`; }).join('');
    return { html: `<div class="smain ez"><div class="ez-end ${win ? 'win' : 'lose'}"><small class="ez-kick">${win ? '逃出来了' : '没逃出去'}</small><h2>${win ? '天亮了' : '灯全灭了'}</h2><p>${win ? '你们走出了研究所。' : `电梯停在 B${EZ.ROOMS - g.ri}，还差 ${EZ.ROOMS - cleared} 间。`}</p>
      <div class="ez-stats"><div><b>${win ? ezClock(left * 1000) : `${cleared}/${EZ.ROOMS}`}</b><small>${win ? '剩下时间' : '过了几间'}</small></div><div><b>${g.wrong}</b><small>试错</small></div><div><b>${g.hints}</b><small>提示</small></div><div><b>${win ? grade : ezClock(total * 1000)}</b><small>${win ? '评价' : '总时间'}</small></div></div>
      <div class="ez-log">${rows}</div><div class="ez-team">${g.ids.map(id => `<span>${avatar(id, 'sm')}<em>${esc(pname(id))}</em></span>`).join('')}<small>${g.o.hard ? '烧脑' : '普通'} · ${g.o.mins} 分钟</small></div></div></div>
      <div class="bar">${host ? `<div class="row2"><button class="btn gold big" id="ezAgain">再来一局</button><button class="btn big" id="ezLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`}</div>`, bind: () => ezBind(V) };
  }
  function ezPadEl(g, you) { // 按住的按钮：同一个元素一直留着，画面重画只是搬回去，手指按着不会断
    const mine = ezN(g.r.nb).filter(b => g.own[b] === you), k = g.ri + ':' + g.dn + ':' + mine.join(',');
    if (ez.pad && ez.padK === k) return ez.pad;
    const d = document.createElement('div'); d.className = 'ez-holds';
    d.innerHTML = mine.map(b => `<button class="ez-hold nohold" data-eh="${b}" style="--c:${EZ_BC[b][1]}"><b>${EZ_BC[b][0]}色</b><small>按住</small></button>`).join('') || '<p class="ez-fine">这一间你没有按钮，帮忙喊。</p>';
    d.querySelectorAll('[data-eh]').forEach(el => { const b = +el.dataset.eh; el.onpointerdown = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} ezHold(b, e.pointerId, true); }; el.onpointerup = el.onpointercancel = e => ezHold(b, e.pointerId, false); });
    ez.hold = {}; ez.pad = d; ez.padK = k; return d;
  }
  function ezBind(V) {
    const g = V.g; if (!ez) return;
    on('ezAgain', lobby.start); on('ezLobby', lobby.toLobby);
    if (g.ph === 'win') { if (fx.once(ez.key + ':win')) { sfx.big(); fx.confetti(); } return; }
    if (g.ph === 'lose') { if (fx.once(ez.key + ':lose')) { sfx.lose(); fx.shake('.ez'); } return; }
    if (g.ph === 'door') { if (fx.once(ez.key + ':door:' + g.ri)) sfx.win(); ezPaint(g); return; }
    const p = g.r, inG = g.ids.includes(V.you);
    if (inG) {
      $$('[data-ed]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); const [i, d] = b.dataset.ed.split(':').map(Number); ez.dial[i] = (ez.dial[i] + d + 10) % 10; const el = $('#ezD' + i); if (el) { el.textContent = ez.dial[i]; el.animate([{ transform: `translateY(${d > 0 ? 8 : -8}px)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 110 }); } sfx.tick(); fx.vib(8); }));
      on('ezGo', () => { if (ezTap('go')) ezSubmit(ez.dial.slice()); });
      $$('[data-ep]').forEach(b => (b.onclick = () => { if (ezTap('ep', 120)) { sfx.tap(); ezPress(+b.dataset.ep); } }));
      $$('[data-em]').forEach(b => (b.onclick = () => { if (ezTap('em', 60)) { sfx.tap(); ezMove(b.dataset.em); } }));
      $$('[data-ew]').forEach(b => (b.onclick = () => { const i = +b.dataset.ew; if (ezTap('ew' + i)) { sfx.tap(); ezFlip(i, p.on[i] ? 0 : 1); } }));
      on('ezCommit', () => { if (ezTap('go')) ezCommit(); });
      on('ezHint', () => { if (ez.arm && Date.now() - ez.arm < 3000) { ez.arm = 0; ezHint(); } else { ez.arm = Date.now(); sfx.tap(); render(); } });
      const slot = $('#ezPadSlot'); if (slot && p.t === 'sync') slot.appendChild(ezPadEl(g, V.you));
    }
    on('ezRe', () => { if (ezTap('re')) ezRedeal(); });
    ezPaint(g);
  }

  // 样式写在这里（不动共用的 CSS 文件）
  (() => { const s = document.createElement('style'); s.textContent = `
.ez{padding:6px 12px 0;gap:6px;background:radial-gradient(130% 55% at 50% 0,#18264e 0,var(--bg) 72%)}
.ez-h{flex:none;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;padding:9px 14px;border:1px solid var(--line);border-radius:16px;background:linear-gradient(180deg,var(--panel2),var(--panel))}
.ez-fl{display:flex;flex-direction:column;gap:4px}
.ez-fl b{font:900 24px/1 var(--fd);color:var(--gold2);letter-spacing:.04em}
.ez-fl small{font-size:11px;color:var(--mute);white-space:nowrap}
.ez-pips{display:flex;gap:3px}.ez-pips i{width:12px;height:4px;border-radius:2px;background:var(--line)}.ez-pips i.d{background:var(--gold3)}.ez-pips i.c{background:var(--gold2);box-shadow:0 0 8px rgba(255,224,138,.55)}
.ez-rm{text-align:center;min-width:0}.ez-rm b{display:block;font:900 21px/1.2 var(--fd);color:var(--ink);letter-spacing:.16em;text-indent:.16em;white-space:nowrap}.ez-rm small{font-size:11px;color:var(--mute);letter-spacing:.24em;text-indent:.24em;display:block}
.ez-clock{text-align:right}.ez-clock small{display:block;font-size:10px;color:var(--mute);letter-spacing:.24em}
.ez-clock b{display:inline-block;min-width:66px;font:800 27px/1.1 var(--fb);font-variant-numeric:tabular-nums;color:var(--gold2);letter-spacing:.02em}
.ez-clock b.hot{color:var(--dn);animation:ezPulse 1s ease-in-out infinite}
@keyframes ezPulse{50%{opacity:.55}}
.ez-msg{flex:none;min-height:20px;font-size:13px;line-height:20px;text-align:center;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ez-msg.no{color:var(--dn);font-weight:700}.ez-msg.ok{color:var(--up);font-weight:700}.ez-msg.say{color:var(--gold2);font-weight:700}
.ez-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:10px;padding-bottom:10px;-webkit-overflow-scrolling:touch}
.ez-sec{flex:none;border-radius:16px;padding:11px 12px 12px}
.ez-sec>h4{display:flex;align-items:baseline;gap:8px;font:800 12px var(--fb);letter-spacing:.22em;color:var(--gold);margin-bottom:9px;white-space:nowrap}
.ez-sec>h4 small{font-weight:400;letter-spacing:0;color:var(--mute);font-size:11px;overflow:hidden;text-overflow:ellipsis}
.ez-mine{background:var(--panel);border:1px solid var(--line)}
.ez-lock{background:linear-gradient(180deg,#152248,#111c3e);border:1px solid var(--gold3);box-shadow:inset 0 0 26px rgba(255,207,61,.07)}
.ez-pub{background:rgba(99,208,143,.06);border:1px dashed rgba(99,208,143,.45)}.ez-pub>h4{color:var(--up)}
.ez-card{display:flex;align-items:center;flex-wrap:wrap;gap:6px 9px;min-height:54px;padding:10px 13px;border-radius:12px;background:var(--panel2);border:1px solid var(--line);border-left:3px solid var(--gold);font:700 17px/1.5 var(--fb);color:var(--ink)}
.ez-card+.ez-card{margin-top:8px}
.ez-mine.two{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ez-mine.two>h4{grid-column:1/-1;margin-bottom:3px}.ez-mine.two .ez-card{margin:0;min-height:46px;padding:6px 9px;font-size:14px;line-height:1.35}.ez-card.pubc{border-left-color:var(--up);background:rgba(99,208,143,.07)}
.ez-g{width:34px;height:34px;flex:none;stroke:currentColor;stroke-width:2.6;fill:none;stroke-linecap:round;stroke-linejoin:round;color:var(--gold2)}.ez-g.lg{width:42px;height:42px}
.ez-tag{flex:none;font:800 13px var(--fb);letter-spacing:.06em;padding:3px 9px;border-radius:8px;background:#111d40;border:1px solid var(--line);color:var(--ink)}.ez-tag.g{color:var(--gold2);border-color:var(--gold3)}
.ez-big{font:900 24px var(--fd);color:var(--gold2)}
.ez-bc{display:inline-block;padding:0 8px;border-radius:7px;background:var(--c);color:#fff;font-weight:800;margin:0 3px 0 0}.ez-own{font-size:13px;font-weight:400;color:var(--mute);margin-left:4px}
.ez-gl{display:flex;gap:6px;flex-wrap:wrap}.ez-gl .ez-g{width:38px;height:38px;padding:3px;border-radius:8px;background:#111d40;border:1px solid var(--line)}
.ez-keys{display:flex;gap:8px;flex-wrap:wrap}.ez-keys i{display:flex;align-items:center;gap:5px;font-style:normal;padding:3px 9px 3px 5px;border-radius:9px;background:#111d40;border:1px solid var(--line)}.ez-keys em{font-style:normal;color:var(--mute)}.ez-keys b{font:900 22px var(--fd);color:var(--gold2);min-width:14px;text-align:center}
.ez-lamps{display:inline-flex;gap:5px}.ez-lamps i{width:26px;height:26px;border-radius:50%;font:800 12px/24px var(--fb);font-style:normal;text-align:center;color:var(--dim);border:1px solid var(--line);background:#111d40}
.ez-lamps i.on{background:#263a70;border-color:var(--gold);color:var(--gold2)}.ez-lamps.aim i.on{background:var(--gold2);border-color:var(--gold2);color:#1a140a;box-shadow:0 0 10px rgba(255,224,138,.5)}
.ez-lamps.dark i{width:34px;height:34px;line-height:32px;font-size:13px}
.ez-role{padding:14px;border-radius:12px;border:1px dashed var(--line);color:var(--mute);font-size:15px;line-height:1.7;text-align:center}
.ez-note{flex:none;padding:9px 12px;border-radius:12px;border:1px dashed var(--line);color:var(--mute);font-size:13px;line-height:1.5;text-align:center}
.ez-fine{font-size:12px;color:var(--mute);line-height:1.5;margin-top:9px;text-align:center}
.ez-warn{flex:none;padding:9px 12px;border-radius:12px;background:rgba(240,104,92,.1);border:1px solid rgba(240,104,92,.45);color:#ffc9c2;font-size:13px;line-height:1.5}
.ez-opline{display:flex;align-items:center;gap:9px;padding:10px 12px;border-radius:12px;background:#111d40;border:1px solid var(--line);font-size:14px;line-height:1.5;color:var(--mute)}.ez-opline b{color:var(--ink)}
.ez-who{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:10px;border-top:1px solid var(--line)}
.ez-who span{display:flex;align-items:center;gap:5px;padding:3px 9px 3px 3px;border-radius:99px;background:#111d40;border:1px solid var(--line);font-size:12px;max-width:100%}.ez-who span.off{opacity:.45;border-color:rgba(240,104,92,.6)}
.ez-who em{font-style:normal;color:var(--ink);max-width:76px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ez-who small{color:var(--gold);font-size:11px;white-space:nowrap}
.ez-dials{display:flex;justify-content:center;gap:9px}
.ez-dial{display:flex;flex-direction:column;align-items:stretch;width:58px;border-radius:14px;border:1px solid var(--gold3);background:#101a3b;overflow:hidden}
.ez-dial button{height:44px;border:0;background:transparent;color:var(--gold);font-size:15px}.ez-dial button:active{background:#1d2e5d}
.ez-dial b{height:54px;font:900 36px/54px var(--fd);text-align:center;color:var(--gold2);background:linear-gradient(180deg,#101a3b,#1a2954 50%,#101a3b);border-top:1px solid var(--line);border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums}
.ez-lock .btn.big{margin-top:12px}
.ez-slots{display:flex;justify-content:center;gap:7px;margin-bottom:10px}.ez-slots i{width:44px;height:44px;border-radius:11px;border:1px dashed var(--line);font:700 14px/42px var(--fb);font-style:normal;text-align:center;color:var(--dim);display:flex;align-items:center;justify-content:center}.ez-slots i.on{border:1px solid var(--gold);background:#1b2b57}
.ez-panel{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ez-panel.n8{grid-template-columns:repeat(4,1fr)}
.ez-panel button{height:66px;border-radius:14px;border:1px solid var(--line);background:var(--panel2);display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 #0f1939}.ez-panel button:active{transform:translateY(2px);box-shadow:none}
.ez-panel button.on{background:#1b2b57;border-color:var(--gold);opacity:.5;box-shadow:none}
.ez-grid{display:grid;grid-template-columns:18px repeat(var(--w),1fr);gap:4px;max-width:300px;margin:0 auto}.ez-grid.w6{max-width:320px}.ez-grid.walk{max-width:252px}.ez-grid.w6.walk{max-width:266px}.ez-grid.solo{max-width:270px}
.ez-grid i{font:700 11px/1 var(--fb);font-style:normal;color:var(--dim);display:flex;align-items:center;justify-content:center;min-height:14px}
.ez-grid b{aspect-ratio:1;border-radius:8px;background:#111d40;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font:800 15px var(--fb);color:var(--mute)}
.ez-grid b.safe{background:rgba(99,208,143,.16);border-color:rgba(99,208,143,.55)}
.ez-grid b.been{background:#1d2e5d;border-color:var(--gold3)}
.ez-grid b.beg{color:var(--gold2);border-color:var(--gold3)}
.ez-grid b.trap{background:rgba(240,104,92,.13);border-color:rgba(240,104,92,.5);color:var(--dn)}
.ez-grid b.hit{background:var(--dn);border-color:var(--dn);color:#fff}
.ez-grid b.ex{background:var(--gold2);border-color:var(--gold2);color:#1a140a}
.ez-grid b.me{background:var(--gold);border-color:var(--gold2);color:#1a140a;box-shadow:0 0 12px rgba(255,207,61,.6);font-size:18px}
.ez-pad{display:grid;grid-template-columns:repeat(3,58px);grid-template-rows:repeat(2,48px);gap:6px;justify-content:center;margin-top:10px}
.ez-pad button{border-radius:12px;border:1px solid var(--gold3);background:var(--panel2);color:var(--gold2);font-size:17px;box-shadow:0 3px 0 #0f1939}.ez-pad button:active{transform:translateY(2px);box-shadow:none;background:#1d2e5d}
.ez-pad .u{grid-column:2;grid-row:1}.ez-pad .l{grid-column:1;grid-row:2}.ez-pad .d{grid-column:2;grid-row:2}.ez-pad .r{grid-column:3;grid-row:2}
.ez-sws{display:flex;justify-content:center;gap:7px}
.ez-sw{flex:1;max-width:54px;height:92px;border-radius:13px;border:1px solid var(--line);background:#111d40;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:7px 0;color:var(--mute)}
.ez-sw b{font:900 16px var(--fd);color:var(--ink)}.ez-sw small{font-size:11px}
.ez-sw i{width:18px;height:34px;border-radius:9px;background:#1b2a56;border:1px solid var(--line);position:relative}.ez-sw i:after{content:"";position:absolute;left:2px;right:2px;bottom:2px;height:13px;border-radius:7px;background:var(--dim);transition:transform .15s,background .15s}
.ez-sw.on{border-color:var(--gold);background:#1b2b57}.ez-sw.on small{color:var(--gold2);font-weight:700}.ez-sw.on i:after{transform:translateY(-15px);background:var(--gold2)}
.ez-lamprow{display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:12px}.ez-lamprow small{font-size:11px;color:var(--dim)}
.ez-steps{display:flex;justify-content:center;gap:6px}.ez-steps i{width:30px;height:30px;border-radius:50%;border:1px solid var(--line);font:800 13px/28px var(--fb);font-style:normal;text-align:center;color:var(--dim)}.ez-steps i.d{background:var(--gold3);border-color:var(--gold3);color:#1a140a}.ez-steps i.c{border-color:var(--gold2);color:var(--gold2);box-shadow:0 0 10px rgba(255,224,138,.4)}
.ez-stepline{text-align:center;font-size:13px;color:var(--mute);margin:8px 0 10px}.ez-stepline b{font:900 20px var(--fd);color:var(--gold2);margin:0 4px}
.ez-btns{display:flex;justify-content:center;gap:6px}
.ez-lamp{flex:1;max-width:58px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 2px;border-radius:12px;border:1px solid var(--line);background:#111d40}
.ez-lamp i{width:22px;height:22px;border-radius:50%;border:2px solid var(--c);background:transparent;transition:background .1s,box-shadow .1s}.ez-lamp.on{border-color:var(--c)}.ez-lamp.on i{background:var(--c);box-shadow:0 0 14px var(--c)}
.ez-lamp b{font-size:13px;color:var(--ink)}.ez-lamp small{font-size:10px;color:var(--mute);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ez-ring{height:6px;border-radius:3px;background:#1b2a56;margin:10px 0;overflow:hidden}.ez-ring i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--gold3),var(--gold2));transition:width .2s linear}
.ez-holds{display:flex;gap:8px}
.ez-hold{flex:1;height:78px;border-radius:16px;border:2px solid var(--c);background:color-mix(in srgb,var(--c) 22%,#111d40);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 4px 0 #0f1939}
.ez-hold b{font:900 19px var(--fd)}.ez-hold small{font-size:11px;opacity:.75}
.ez-hold.on{background:var(--c);transform:translateY(3px);box-shadow:0 0 22px var(--c)}
.ez-bar{display:flex;gap:8px}.ez-bar .btn{font-size:14px;padding:12px 8px;min-height:48px}
.ez-hint{flex:1.5}.ez-hint small{font-weight:400;color:var(--mute);font-size:12px}.ez-hint.arm{border-color:var(--gold);color:var(--gold2);background:#1b2b57}
.ez-re{flex:1;color:var(--mute)}.ez-re.warn{border-color:var(--dn);color:#ffc9c2;animation:ezPulse 1.2s ease-in-out infinite}
.ez-door{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:0 18px;animation:ezIn .5s both}
.ez-door>small,.ez-kick{font-size:12px;letter-spacing:.3em;color:var(--gold)}
.ez-door h2,.ez-end h2{font:900 46px/1.15 var(--fd);color:var(--gold2);letter-spacing:.18em;text-indent:.18em}
.ez-door p,.ez-end>p{font-size:15px;line-height:1.7;color:var(--ink);opacity:.85;max-width:300px}
.ez-dst{display:flex;gap:16px;font-size:12px;color:var(--mute);margin-top:6px}.ez-dst b{color:var(--gold2);font-size:15px;margin-left:2px}
.ez-door em{font-style:normal;margin-top:14px;padding:7px 18px;border-radius:99px;border:1px solid var(--gold3);color:var(--gold2);font-size:13px;letter-spacing:.14em;animation:ezPulse 1.4s ease-in-out infinite}
@keyframes ezIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.ez-end{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:14px 2px 10px;animation:ezIn .5s both}
.ez-end.lose h2{color:var(--mute)}.ez-end.lose .ez-kick{color:var(--dn)}
.ez-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;width:100%;margin-top:8px}
.ez-stats div{padding:11px 2px 9px;border-radius:13px;background:var(--panel);border:1px solid var(--line)}.ez-stats b{display:block;font:900 23px/1.1 var(--fd);color:var(--gold2);font-variant-numeric:tabular-nums}.ez-stats small{font-size:11px;color:var(--mute)}
.ez-log{width:100%;border-radius:14px;border:1px solid var(--line);background:var(--panel);overflow:hidden;margin-top:4px}
.ez-lr{display:grid;grid-template-columns:34px 1fr 44px 88px;align-items:center;gap:8px;padding:9px 12px;font-size:13px;text-align:left}.ez-lr+.ez-lr{border-top:1px solid var(--line)}
.ez-lr b{font:900 15px var(--fd);color:var(--gold2)}.ez-lr span{color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ez-lr span small{color:var(--mute);margin-left:6px;font-size:11px}
.ez-lr em{font-style:normal;font-variant-numeric:tabular-nums;color:var(--ink);text-align:right}.ez-lr i{font-style:normal;font-size:12px;color:var(--up);text-align:right;white-space:nowrap}
.ez-lr.x i{color:var(--dn)}.ez-lr.no{opacity:.4}.ez-lr.no i{color:var(--mute)}
.ez-team{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 10px;margin-top:6px;font-size:12px;color:var(--mute)}.ez-team span{display:flex;align-items:center;gap:4px}.ez-team em{font-style:normal;color:var(--ink)}.ez-team small{width:100%}
`; document.head.appendChild(s); })();

  GAMES.escape = {
    icon: '🔐', name: '密室逃脱', sub: '走进去，一起解开，逃出来', tags: ['合作', '派对'], color: '#c9a052', min: 1, max: EZ.MAXP, chips: false, full: true, fresh: 3,
    how: '选一个主题，全队走进同一个密室：看、翻、拿、装、转，一间一间解开，逃出去就赢。隐形字分给每个人的灯，你看得到的别人看不到，要念出来；有些机关要几个人同时按住。卡住按「提示」，先讲去哪里看，再讲怎样想，最后讲答案。时间到可以再加 5 分钟接着解，做好的都还在。还有「快速模式」：5 间上锁的小房间，共用一个倒数。每一间的线索被拆开，分在每个人的手机上：你看到的，别人看不到。把你看到的讲出来，一起推出答案。答错一次扣 20 秒。卡住可以按「提示」，全队都看到，但扣 45 秒，每间最多 2 次。时间到之前逃出第 5 间就赢。',
    defaults: { mode: 'theme', th: 'train', mins: 10, hard: false },
    settings(V) {
      const o = gopt(V, 'escape'), best = (V.best || {}).escape, qk = o.mode === 'quick', md = `<label>玩法</label><div class="seg"><button class="${qk ? '' : 'on'}" data-opt="escape:mode:theme">主题密室</button><button class="${qk ? 'on' : ''}" data-opt="escape:mode:quick">快速模式</button></div>`; if (!qk) return erSetHTML(V, o) + md;
      return `${md}<label>时间</label><div class="seg">${[8, 10, 15].map(n => `<button class="${+o.mins === n ? 'on' : ''}" data-opt="escape:mins:${n}">${n} 分钟</button>`).join('')}</div><label>难度</label><div class="seg"><button class="${!o.hard ? 'on' : ''}" data-opt="escape:hard:false">普通</button><button class="${o.hard ? 'on' : ''}" data-opt="escape:hard:true">烧脑</button></div><p class="hint">2–6 个人最好玩，坐在一起讲出来。一个人也可以试（全部线索都给你看）。${best ? `这个房间的纪录：逃出来还剩 ${ezClock(best * 1000)}。` : ''}</p>`;
    },
    start(st, ids) {
      const o = gopt(st, 'escape'), on = ezOnIds(st), seed = Math.floor(Math.random() * 1e9), now = Date.now(), mins = [8, 10, 15].includes(+o.mins) ? +o.mins : 10;
      if (o.mode !== 'quick' && !ezForce) { const th = ER_TH[o.th] ? o.th : ER_L[0], g = erNew(th, seed, on.length ? on : ids.filter(id => !isBot(id)).slice(0, EZ.MAXP), ER_TH[th].mins); g.rt0 = g.t0 = now; g.end = now + g.mins * 60000 + 1000; return g; }
      const g = { ids: on.length ? on : ids.filter(id => !isBot(id)), seed, o: { mins, hard: !!o.hard }, types: (ezForce || ezR(seed).sh(Object.keys(EZ_T))).slice(0, EZ.ROOMS), ri: 0, ph: 'run', t0: now, end: now + mins * 60000 + 1000, left: 0, wrong: 0, hints: 0, log: [], last: null };
      ezRoom(st, g); return g;
    },
    view: st => st.g, stop() { ezStop(); erStop(); },
    onMsg(m) { if (er) return erMsg(m); if (!ez) return; if (m.t === 'escH' && role === 'host') ez.hh[m.id] = { h: Array.isArray(m.h) ? m.h.map(Number) : [], at: Date.now() }; else if (m.t === 'escL' && role !== 'host') ez.lamp = { m: m.m || [], p: +m.p || 0, at: Date.now() }; },
    render(V) { const g = V.g; if (g.v === 2) return erHTML(V); if (er) erStop(); ezInit(V); const M = ez3Mode(g); if (M) return ez3HTML(V, M); return g.ph === 'win' || g.ph === 'lose' ? ezEndHTML(V) : g.ph === 'door' ? ezDoorHTML(V) : ezRunHTML(V); },
  };
