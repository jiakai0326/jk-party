  // ───────── 👑 抢皇冠：11×11 的棋盘，轮流走一步或放一道墙，先踩到中间的皇冠就赢 ─────────
  // 2–4 颗棋。5–8 个人就两个人共用一颗、轮流走（gp[座位] = 谁，hc[座位] = 这颗棋走过几次 → 现在轮到谁）。
  // 房间里只存棋盘：pos 每颗棋在哪一格、w 放了的墙 [[哪里, 谁放的]]、left 每颗棋剩几道墙、t 轮到哪颗棋、k 第几手、at 这一手几点开始。没有别的讯息，重开网页就接得上。
  // 墙的号码 = 直的 100 + y*10 + x：放在 (x,y) 右下那个角，长两格。规则（krMoves、krWallOk、krPlay）只有一份，谁按就在谁的手机算，存之前再对一次第几手。
  // 电脑、断线的人、时间到：房主帮他走（krHost）。画面：画布，没有东西在动的时候一秒只画几次，手机不会热。
  const KR = { N: 11, C: 60, T0: 1900, SHOW: 3600, COL: ['#ff5a5f', '#2f8bff', '#1fb978', '#a35bff'], CN: ['红', '蓝', '绿', '紫'], SIDE: { 2: [0, 2], 3: [0, 1, 3], 4: [0, 1, 2, 3] }, ST: [115, 55, 5, 65], D: [[0, -1], [1, 0], [0, 1], [-1, 0]], WALLS: { 2: 8, 3: 6, 4: 5 }, BL: 0.12, BP: [0.35, 0.15, 0.08] };
  let kr = null;
  // ── 规则 ──
  function krGrid(w) { // 每一格四边有没有墙：1 上 2 右 4 下 8 左
    const B = new Uint8Array(121); for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) B[y * 11 + x] = (y ? 0 : 1) | (x < 10 ? 0 : 2) | (y < 10 ? 0 : 4) | (x ? 0 : 8);
    for (const e of w) krPut(B, e[0]); return B;
  }
  function krPut(B, c) { const x = c % 10, y = Math.floor(c / 10) % 10, i = y * 11 + x; if (c < 100) { B[i] |= 4; B[i + 1] |= 4; B[i + 11] |= 1; B[i + 12] |= 1; } else { B[i] |= 2; B[i + 11] |= 2; B[i + 1] |= 8; B[i + 12] |= 8; } }
  function krDist(B) { // 每一格离皇冠几步（不算别的棋）；走不到 = 99
    const D = new Uint8Array(121).fill(99), Q = [KR.C]; D[KR.C] = 0; for (let h = 0; h < Q.length; h++) { const i = Q[h], b = B[i], d = D[i] + 1; if (!(b & 1) && D[i - 11] > d) { D[i - 11] = d; Q.push(i - 11); } if (!(b & 2) && D[i + 1] > d) { D[i + 1] = d; Q.push(i + 1); } if (!(b & 4) && D[i + 11] > d) { D[i + 11] = d; Q.push(i + 11); } if (!(b & 8) && D[i - 1] > d) { D[i - 1] = d; Q.push(i - 1); } } return D;
  }
  function krMoves(G, s, B) { // 走得到的格子：旁边一格；有人站着就跳过去，后面不能站就往两边
    B = B || krGrid(G.w); const at = G.pos[s], out = [], S = [-11, 1, 11, -1], has = i => G.pos.includes(i), add = i => { if (!out.includes(i)) out.push(i); };
    for (let d = 0; d < 4; d++) { if (B[at] & (1 << d)) continue; const j = at + S[d]; if (!has(j)) { add(j); continue; } if (!(B[j] & (1 << d)) && !has(j + S[d])) { add(j + S[d]); continue; } for (const e of [(d + 1) % 4, (d + 3) % 4]) if (!(B[j] & (1 << e)) && !has(j + S[e])) add(j + S[e]); }
    return out;
  }
  function krWallWhy(G, c, B, out) { // 这道墙可以放吗？'' = 可以。out.D = 放了以后每一格离皇冠几步
    if (!Number.isInteger(c) || c < 0 || c > 199) return '放不到'; const o = c < 100 ? 0 : 100, x = c % 10, st = o ? 10 : 1, a = c - o;
    for (const [q] of G.w) if (q === c || q === (o ? a : a + 100) || (q === c - st && (o ? a >= 10 : x > 0)) || (q === c + st && (o ? a < 90 : x < 9))) return '碰到别的墙';
    const b = Uint8Array.from(B || krGrid(G.w)); krPut(b, c); const D = krDist(b); if (out) { out.D = D; out.B = b; } return G.pos.some(p => D[p] === 99) ? '会把人封死' : '';
  }
  const krCtl = (G, s = G.t) => { const p = G.gp[s]; return p[(G.hc[s] || 0) % p.length]; }; // 这颗棋现在轮到谁
  const krSeat = (G, id) => G.gp.findIndex(p => p.includes(id));
  function krThreat(G, B) { // 下一步就踩得到皇冠的人 → [[谁, 还要过几手, 最后一个挡得到的是谁（没有 = -1）]]。从现在轮到的人算起，自己不算
    B = B || krGrid(G.w); const n = G.pos.length, out = []; for (let j = 1; j < n; j++) { const s = (G.t + j) % n; if (!krMoves(G, s, B).includes(KR.C)) continue; let b = -1; for (let i = j - 1; i >= 0; i--) { const q = (G.t + i) % n; if (G.left[q] > 0) { b = q; break; } } out.push([s, j, b]); } return out;
  }
  function krStops(G, s, B) { for (let c = 0; c < 200; c++) { const o = {}; if (!krWallWhy(G, c, B, o) && !krMoves(G, s, o.B).includes(KR.C)) return true; } return false; } // 有没有一道墙挡得住他
  function krPlay(st, a, now) { // 走一手：{m: 格子} / {w: 墙} / {p: 1}（没得走）。不可以就回 false
    const G = st.g, s = G.t, n = G.pos.length, B = krGrid(G.w), id = krCtl(G); if (G.ph !== 'play' || G.st !== 'go') return false;
    const nx = (s + 1) % n, one = G.left[s] > 0 && nx !== s && krMoves(G, nx, B).includes(KR.C); let job = false;
    if (a.m != null) { if (!krMoves(G, s, B).includes(a.m)) return false; if (one && a.m !== KR.C) job = krStops(G, nx, B); G.last = { k: 'm', s, a: G.pos[s], b: a.m }; G.pos[s] = a.m; }
    else if (a.w != null) { const o = {}; if (!(G.left[s] > 0) || krWallWhy(G, a.w, B, o)) return false; if (one && krMoves(G, nx, o.B).includes(KR.C)) job = krStops(G, nx, B); { const D = krDist(B), A = G.sa = G.sa || {}, ad = (i, k, v) => ((A[i] = A[i] || [0, 0])[k] += v); G.pos.forEach((p, q) => { const u = o.D[p] - D[p]; if (q !== s && u > 0) { ad(id, 0, u); ad(krCtl(G, q), 1, u); } }); } G.w.push([a.w, s]); G.left[s]--; G.last = { k: 'w', s, c: a.w }; }
    else if (a.p) { if (krMoves(G, s, B).length || krAnyWall(G, s, B)) return false; G.last = { k: 'p', s }; } else return false;
    G.k++; G.tc++; G.hc[s] = (G.hc[s] || 0) + 1; G.at = now; if (G.pos[s] === KR.C) return krWon(st, s, now); G.job = job ? [id, nx] : null; // 只差他一个可以挡，他没有挡
    if (G.tc >= G.cap) { const D = krDist(krGrid(G.w)), m = Math.min(...G.pos.map(p => D[p])); G.job = null; for (let j = 1; j <= n; j++) { const q = (s + j) % n; if (D[G.pos[q]] === m) return krWon(st, q, now, 1); } }
    G.t = nx; return true;
  }
  const krAnyWall = (G, s, B) => { if (!(G.left[s] > 0)) return false; for (let c = 0; c < 200; c++) if (!krWallWhy(G, c, B)) return true; return false; };
  function krWon(st, s, now, cap) {
    const G = st.g, D = krDist(krGrid(G.w)), by = G.pos.map((p, i) => i).sort((a, b) => (b === s) - (a === s) || D[G.pos[a]] - D[G.pos[b]] || G.left[b] - G.left[a]); G.rw[s]++; G.st = 'show'; G.win = s; G.cp = cap ? 1 : 0; if (G.job && G.job[1] !== s) G.job = null; G.at = now;
    if (G.rw[s] >= G.need) { G.ph = 'over'; const f = by.slice().sort((a, b) => G.rw[b] - G.rw[a] || by.indexOf(a) - by.indexOf(b)); G.so = f; if (G.gp.some(p => p.length > 1)) awardTeam(st, G.gp[s].slice()); else award(st, f.map(i => G.gp[i][0])); }
    return true;
  }
  function krRound(G, first, now) { const n = G.gp.length, S = KR.SIDE[n]; if (!G.rd) G.f0 = first; G.rd++; G.pos = S.map(q => KR.ST[q]); G.w = []; G.left = S.map(() => KR.WALLS[n]); G.t = first; G.k++; G.tc = 0; G.cap = n * 45; G.st = 'go'; G.last = null; G.job = null; G.win = null; G.at = now + KR.T0; }
  // ── 电脑 ──
  function krBot(G, U = Math.random) {
    const s = G.t, n = G.pos.length, B = krGrid(G.w), D = krDist(B), M = krMoves(G, s, B), mine = D[G.pos[s]]; if (M.includes(KR.C)) return { m: KR.C };
    const wall = (t, must) => { let best = null, bs = must ? -99 : 1.4; for (let c = 0; c < 200; c++) { const o = {}; if (krWallWhy(G, c, B, o)) continue; if (must && krMoves(G, t, o.B).includes(KR.C)) continue; let v = (o.D[G.pos[t]] - D[G.pos[t]]) * 1.15 - (o.D[G.pos[s]] - mine) * 1.3 + U() * 0.7; for (let q = 0; q < n; q++) if (q !== s && q !== t) v += (o.D[G.pos[q]] - D[G.pos[q]]) * 0.25; if (v > bs) { bs = v; best = c; } } return best; };
    if (G.left[s] > 0) {
      const th = krThreat(G, B)[0]; if (th) { let other = 0; for (let j = 1; j < th[1]; j++) if (G.left[(s + j) % n] > 0) other = 1; if (other ? U() < 0.5 : U() >= KR.BL) { const c = wall(th[0], 1); if (c != null) return { w: c }; } } // 后面还有人可以挡：一半的时候留给他。只剩自己：偶尔也会忘记（KR.BL），不然一局太久
      else { let t = -1; for (let j = 1; j < n; j++) { const q = (s + j) % n; if (t < 0 || D[G.pos[q]] < D[G.pos[t]]) t = q; } const lead = D[G.pos[t]], p = lead <= 2 ? KR.BP[0] : lead <= 3 ? KR.BP[1] : lead < mine ? KR.BP[2] : 0.04; if (U() < p) { const c = wall(t, 0); if (c != null) return { w: c }; } }
    }
    return krStep(G, B, D, M, U) || { p: 1 };
  }
  function krStep(G, B, D, M, U = Math.random) { // 走最近的路；没有路走就随便放一道墙
    B = B || krGrid(G.w); D = D || krDist(B); M = M || krMoves(G, G.t, B); if (M.length) return { m: M.map(i => [D[i] + U() * 0.5, i]).sort((a, b) => a[0] - b[0])[0][1] };
    if (G.left[G.t] > 0) for (let c = 0; c < 200; c++) if (!krWallWhy(G, c, B)) return { w: c }; return null;
  }
  function krHost(G, now) {
    if (G.v !== 1) return; const n = G.pos.length, k = G.k, go = (key, f) => ptOnce(`kr:${key}`, () => save(st => (st.game === 'crown' && st.g.k === k && st.g.ph === 'play' ? f(st) : false)));
    if (G.ph !== 'play') return; if (G.st === 'show') { if (now - G.at > KR.SHOW) go('n' + k, st => (st.g.st === 'show' ? krRound(st.g, (st.g.f0 + st.g.rd) % n, rNow()) : false)); return; } // 一局一局换人先走
    const id = krCtl(G), t = now - G.at, bot = isBot(id), gone = !bot && (!isOn(id) || awGone(id) >= AWAY_S); /* 锁屏放口袋：线还连着，也算不在 */ if (t < 0) return;
    if (bot ? t > 750 + (k * 7919 % 900) : gone ? t > 4000 : t > G.tl * 1000 + 900) go('t' + k + (bot || gone ? 'b' : ''), st => (st.g.st === 'go' ? krPlay(st, (bot || gone ? krBot(st.g) : krStep(st.g)) || { p: 1 }, rNow()) : false));
  }
  // ── 手机这边 ──
  const krG = () => { const s = S; return s && s.phase === 'play' && s.game === 'crown' && s.g && s.g.v === 1 ? s.g : null; };
  const krMine = G => !!G && G.ph === 'play' && G.st === 'go' && krCtl(G) === me.id;
  // 每个人都看到自己在下面：把棋盘转 r 次
  const krRot = (x, y, r, m) => { for (; r > 0; r--) [x, y] = [y, m - x]; return [x, y]; }, krInv = (x, y, r, m) => { for (; r > 0; r--) [x, y] = [m - y, x]; return [x, y]; };
  const krCell = i => { const [x, y] = krRot(i % 11, Math.floor(i / 11), kr.r, 10); return [kr.x0 + (x + 0.5) * kr.c, kr.y0 + (y + 0.5) * kr.c]; };
  const krWv = c => { const [x, y] = krRot(c % 10, Math.floor(c / 10) % 10, kr.r, 9); return [x, y, (c >= 100) !== (kr.r % 2 === 1)]; }, krWc = (x, y, v) => { const [a, b] = krInv(x, y, kr.r, 9); return ((v !== (kr.r % 2 === 1)) ? 100 : 0) + b * 10 + a; };
  // ── 😡 大家的反应：被挡的人骂、放墙的人偷笑、被踩头的人叫；不轮到你也可以点棋盘「指」给大家看、喊话（只送消息，不存房间）──
  const KR_SAY = ['挡他！', '放过我啦！', '快点走！'], krSay = (i, tx, mood, an, ms = 1700) => { if (kr && i >= 0) { kr.re[i] = { tx, mood, an, at: performance.now(), ms }; kr.dirty = 1; } };
  function krMood(G) { // 谁快到了、谁要紧张：换手的时候算一次
    const go = G.ph === 'play' && G.st === 'go', B = krGrid(G.w), th = go ? krThreat(G, B) : [], win = go && krMoves(G, G.t, B).includes(KR.C), hot = th.map(x => x[0]); if (win) hot.push(G.t); kr.hot = hot.length; kr.md = G.pos.map((_, i) => (!hot.length ? '' : hot.includes(i) ? 'smug' : 'scared')); if (hot.length && kr.hk !== G.k) { kr.hk = G.k; tkSnd.heart(0.7); }
  }
  function krReact(G, L) {
    const pick = a => a[G.k % a.length]; if (L.k === 'w') { const A = krDist(krGrid(G.w.slice(0, -1))), B = krDist(krGrid(G.w)), U = G.pos.map((p, i) => (i === L.s ? 0 : B[p] - A[p])), m = Math.max(...U), q = U.indexOf(m); if (m < 1) return krSay(L.s, pick(['先放着', '嗯…']), '', 'idle'); const near = A[G.pos[q]] <= 1;
      krSay(L.s, near ? '想得美！' : pick(['嘿嘿', '不好意思～', '慢慢走']), 'smug', 'cheer'); krSay(q, `${m > 3 ? '太狠了！！' : pick(['喂！', '又是我？', '你等着！'])} +${m}`, m > 3 ? 'hurt' : 'angry', m > 3 ? 'cry' : 'idle', 2100); if (near || m > 3) { if (m > 3) fx.big(`太狠了！+${m} 步`); else fx.big('挡住了！'); fx.shake('#krCv'); if (G.gp[q].includes(me.id)) tkVib([60, 40, 60]); } }
    else if (L.k === 'm' && Math.abs(L.a - L.b) !== 1 && Math.abs(L.a - L.b) !== 11) { const ax = L.a % 11, ay = Math.floor(L.a / 11), bx = L.b % 11, by = Math.floor(L.b / 11), q = G.pos.findIndex((p, i) => i !== L.s && Math.abs(p % 11 - ax) + Math.abs(Math.floor(p / 11) - ay) === 1 && Math.abs(p % 11 - bx) + Math.abs(Math.floor(p / 11) - by) === 1); krSay(q, pick(['踩我头！', '我的头！', '借过也讲一声']), 'hurt', 'idle', 1900); }
  }
  function krMsg(m) {
    const G = krG(); if (!kr || !G || !m || !s6In(m.id)) return; const P = performance.now();
    if (m.t === 'krp' && m.i >= 0 && m.i < 121) { const i = m.i | 0; kr.fg[m.id] = { i, at: P }; kr.dirty = 1; if (i === KR.C && !G.pos.includes(i)) { kr.cj = P; if (++kr.cn % 5 === 0) { fx.big('👑 不要乱摸！'); fx.confetti(30); sfx.big(); } else sfx.pop(); } else sfx.tick(); } /* 🥚 一直戳皇冠 */
    if (m.t === 'krs' && KR_SAY[m.k]) { krSay(krSeat(G, m.id), KR_SAY[m.k], m.k === 1 ? 'scared' : 'angry', 'idle'); sfx.pop(); }
  }
  const krSend = m => { const P = performance.now(); if (!kr || P - kr.sy < 380 || !s6In(me.id)) return; kr.sy = P; m.id = me.id; krMsg(m); bcast(m); };
  function krStop() { if (!kr) return; cancelAnimationFrame(kr.raf); removeEventListener('keydown', kr.kd); kr.canvas.remove(); kr.canvas.width = kr.canvas.height = 1; if (kr.base) kr.base.width = kr.base.height = 1; kr = null; }
  function krSetup(V) {
    const g = V.g, key = code + ':' + V.gid + ':' + g.seed; if (kr && kr.key === key) return kr; krStop(); const q = krSeat(g, V.you);
    const s = (kr = { key, canvas: document.createElement('canvas'), r: q < 0 ? 0 : KR.SIDE[g.gp.length][q], k: g.k, rd: g.rd, vis: g.pos.map(p => ({ a: p, b: p, t: 1, j: 0, f: 0 })), drop: null, gh: null, t0: performance.now(), next: 0, W: 0, H: 0, hud: '', ctl: '', tip: '', dirty: 1, puff: [], said: '', re: [], fg: {}, md: [], hot: 0, cj: 0, cn: 0, sy: 0 }); s.canvas.className = 'kr-c';
    s.kd = e => { const k = (e.key || '').toLowerCase(), G = krG(); if (!krMine(G) || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName || ''))) return; const a = { arrowup: [0, -1], arrowright: [1, 0], arrowdown: [0, 1], arrowleft: [-1, 0] }[k];
      if (a) { e.preventDefault(); if (s.gh) return krGo(s.gh.x + a[0], s.gh.y + a[1]); const [x, y] = krRot(G.pos[G.t] % 11, Math.floor(G.pos[G.t] / 11), s.r, 10), M = krMoves(G, G.t).map(i => [i, ...krRot(i % 11, Math.floor(i / 11), s.r, 10)]), t = M.filter(m => (m[1] - x) * a[0] + (m[2] - y) * a[1] > 0).sort((p, o) => Math.abs((p[1] - x) * a[1] + (p[2] - y) * a[0]) - Math.abs((o[1] - x) * a[1] + (o[2] - y) * a[0]))[0]; if (t && !e.repeat) krAct({ m: t[0] }); return; }
      if (e.repeat) return; if (k === 'w') krPick(); else if (k === 'r') krTurn(); else if (k === 'enter' && s.gh) { e.preventDefault(); krDrop(); } else if (k === 'escape') krNo(); }; addEventListener('keydown', s.kd);
    const loop = () => { if (!kr || kr.key !== key) return; try { krFrame(); } catch (e) { console.error(e); } if (kr && kr.key === key) kr.raf = requestAnimationFrame(loop); }; s.raf = requestAnimationFrame(loop); return s;
  }
  function krAct(a) { // 我走一手
    const G = krG(); if (!krMine(G) || kr.busy === G.k || rNow() < G.at - 300) return; const k = G.k; kr.busy = k; kr.gh = null; kr.dirty = 1; fx.vib && fx.vib(12);
    save(st => (st.game === 'crown' && st.g.k === k && krCtl(st.g) === me.id ? krPlay(st, a, rNow()) : false)).then(ok => { if (!ok && kr && kr.busy === k) { kr.busy = -1; kr.dirty = 1; kr.ctl = ''; } });
  }
  function krPick() { // 拿一道墙：先放在走最前面的人前面，再拖
    const G = krG(); if (!krMine(G) || kr.gh || !(G.left[G.t] > 0)) return; const B = krGrid(G.w), D = krDist(B), th = krThreat(G, B)[0]; let t = th ? th[0] : -1, best = null, bs = -99; if (t < 0) G.pos.forEach((p, i) => { if (i !== G.t && (t < 0 || D[p] < D[G.pos[t]])) t = i; });
    const px = G.pos[t] % 11, py = Math.floor(G.pos[t] / 11); for (let c = 0; c < 200; c++) { const x = c % 10, y = Math.floor(c / 10) % 10; if (Math.abs(x + 0.5 - px) > 1.6 || Math.abs(y + 0.5 - py) > 1.6) continue; const o = {}; if (krWallWhy(G, c, B, o)) continue; const v = o.D[G.pos[t]] - Math.abs(x + 0.5 - px) * 0.1 - Math.abs(y + 0.5 - py) * 0.1; if (v > bs) { bs = v; best = c; } }
    if (best == null) best = 44; const [x, y, v] = krWv(best); kr.gh = { x, y, v }; kr.dirty = 1; sfx.pop(); krHud(G, rNow());
  }
  function krGo(x, y) { const h = kr.gh, a = clamp(Math.round(x), 0, 9), b = clamp(Math.round(y), 0, 9); if (h.x === a && h.y === b) return; h.x = a; h.y = b; kr.dirty = 1; sfx.tick(); krHud(krG(), rNow()); }
  function krTurn() { if (!kr || !kr.gh) return; kr.gh.v = !kr.gh.v; kr.dirty = 1; sfx.tap(); krHud(krG(), rNow()); }
  function krNo() { if (!kr || !kr.gh) return; kr.gh = null; kr.dirty = 1; sfx.tap(); krHud(krG(), rNow()); }
  function krDrop() { const G = krG(), h = kr && kr.gh; if (!h || !krMine(G)) return; const c = krWc(h.x, h.y, h.v), w = krWallWhy(G, c); if (w) { sfx.err(); return fx.vib && fx.vib([30, 40, 30]); } /* 上面红色那句已经讲了为什么 */ krAct({ w: c }); }
  function krBind(s) {
    const c = s.canvas; let id = null, d = null; const pt = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.onpointerdown = e => { const G = krG(); if (G && G.ph === 'play' && !krMine(G)) { const [a, b] = pt(e), X = Math.floor((a - s.x0) / s.c), Y = Math.floor((b - s.y0) / s.c); if (X >= 0 && Y >= 0 && X < 11 && Y < 11) { const [q, z] = krInv(X, Y, s.r, 10); krSend({ t: 'krp', i: z * 11 + q }); } return; } if (!krMine(G) || id != null) return; e.preventDefault && e.preventDefault(); id = e.pointerId; const [x, y] = pt(e); d = { x, y, m: 0, gx: s.gh ? s.gh.x : 0, gy: s.gh ? s.gh.y : 0 }; try { c.setPointerCapture(id); } catch {} };
    c.onpointermove = e => { if (e.pointerId !== id || !d) return; const [x, y] = pt(e), G = krG(); if (Math.hypot(x - d.x, y - d.y) > 9) d.m = 1; if (d.m && s.gh && krMine(G)) krGo(d.gx + (x - d.x) / s.c, d.gy + (y - d.y) / s.c); };
    c.onpointerup = c.onpointercancel = e => { if (e.pointerId !== id) return; id = null; const q = d, G = krG(); d = null; if (!q || q.m || e.type === 'pointercancel' || !krMine(G)) return;
      const X = (q.x - s.x0) / s.c, Y = (q.y - s.y0) / s.c; if (X < -0.4 || Y < -0.4 || X > 11.4 || Y > 11.4) return;
      if (s.gh) return krGo(X - 1, Y - 1); let b = null, bd = 0.85; for (const m of krMoves(G, G.t)) { const [a, z] = krRot(m % 11, Math.floor(m / 11), s.r, 10), h = Math.hypot(a + 0.5 - X, z + 0.5 - Y); if (h < bd) { bd = h; b = m; } } if (b != null) return krAct({ m: b });
      if (G.left[G.t] > 0) { const fx0 = Math.abs(X - Math.round(X)), fy0 = Math.abs(Y - Math.round(Y)); s.gh = { x: clamp(Math.round(X - 1), 0, 9), y: clamp(Math.round(Y - 1), 0, 9), v: fx0 < fy0 }; s.dirty = 1; sfx.pop(); krHud(G, rNow()); } }; // 点别的地方 = 想在那里放墙（还要按「放下」才算）
    const C = $('#krCtl'); if (C) C.onclick = e => { const b = e.target && e.target.closest && e.target.closest('button'); if (!b || !b.dataset) return; if (b.dataset.s) return krSend({ t: 'krs', k: +b.dataset.s }); ({ w: krPick, t: krTurn, y: krDrop, n: krNo }[b.dataset.k] || (() => {}))(); };
  }
  // ── 上面和下面的字 ──
  function krHud(G, now) {
    if (!kr || !G) return; const B = krGrid(G.w), D = krDist(B), n = G.gp.length, cur = krCtl(G), mine = krMine(G) && now >= G.at - 300, my = krSeat(G, me.id), go = G.ph === 'play' && G.st === 'go', h = kr.gh, put = (id, k, html) => { if (kr[k] === html) return; kr[k] = html; const e = $('#' + id); if (e) e.innerHTML = html; };
    let gd = null, why = ''; if (h && mine) { const o = {}; why = krWallWhy(G, krWc(h.x, h.y, h.v), B, o); if (!why) gd = o.D; }
    { const e = $('#krTop'); if (e && e.className !== 'kr-top n' + n) e.className = 'kr-top n' + n; }
    put('krTop', 'hud', G.gp.map((p, s) => { const d = D[G.pos[s]], up = gd ? gd[G.pos[s]] - d : 0, on = go && G.t === s, c = krCtl(G, s), L = p.length > 1 ? [c, ...p.filter(i => i !== c)] : p; return `<div class="kr-p ${on ? 'on' : ''} ${G.st === 'show' && G.win === s ? 'won' : ''}" style="--k:${KR.COL[s]}">${L.map((id, i) => avatar(id, i ? 'sm x2' : 'sm')).join('')}<div><span>${esc(pname(c))}</span><u>🧱${G.left[s]}${G.need > 1 ? ` 👑${G.rw[s]}` : ''}</u></div><b>${G.pos[s] === KR.C ? '👑' : d + (up > 0 ? `<i>+${up}</i>` : '') + '<small>步</small>'}</b>${on ? '<em><i id="krBar"></i></em>' : ''}</div>`; }).join(''));
    const th = go ? krThreat(G, B) : [], t0 = th[0], win = go && krMoves(G, G.t, B).includes(KR.C), nm = s => `<q style="--k:${KR.COL[s]}">${esc(pname(krCtl(G, s)))}</q>`; let tip = '', cls = '';
    if (G.st === 'show') { tip = G.cp ? `走太久了，${nm(G.win)} 最近，算他赢` : G.job ? `😭 ${esc(pname(G.job[0]))} 只有一个任务：挡住他` : `${nm(G.win)} 踩到皇冠了！`; cls = 'gold'; }
    else if (mine) {
      if (h) { tip = why ? `${why}，换个地方` : '拖去你要的地方，再按「放下」'; cls = why ? 'bad' : 'me'; }
      else if (win) { tip = '👑 踩上去就赢了！'; cls = 'gold'; } else if (t0 && t0[2] === G.t) { tip = `🚨 只剩你挡得住 ${nm(t0[0])}！`; cls = 'bad'; } else if (t0 && t0[2] >= 0) { tip = `⚠️ ${nm(t0[0])} 下一步就到，后面 ${nm(t0[2])} 还可以挡`; cls = 'me'; }
      else tip = G.left[G.t] > 0 ? '轮到你：点亮的格子走一步，或者放一道墙' : '轮到你：点亮的格子走一步', cls = cls || 'me';
    } else if (t0 && t0[2] === G.t) { tip = `🚨 ${nm(G.t)} 只有一个任务：挡住 ${nm(t0[0])}`; cls = 'bad'; } else tip = go ? (now < G.at ? `第 ${G.rd} 局：${nm(G.t)} 先走` : win ? `👑 ${nm(G.t)} 一步就到皇冠了` : `等 ${nm(G.t)}${my === G.t ? '（跟你同一颗棋）' : ''}`) : '';
    put('krTip', 'tip', `<span class="${cls}">${tip}</span>`);
    put('krCtl', 'ctl', !mine || kr.busy === G.k ? (go && !mine && my >= 0 && now >= G.at ? `<div class="kr-say"><p>点棋盘 = 指给大家看</p>${KR_SAY.map((t, i) => `<button data-s="${i}">${t}</button>`).join('')}</div>` : '') : h ? `<button data-k="n" class="g">✕ 不放</button><button data-k="t" class="g">↻ 转</button><button data-k="y" class="ok ${why ? 'off' : ''}">✓ 放下</button>` : G.left[G.t] > 0 ? `<button data-k="w" class="w">🧱 放墙<small>剩 ${G.left[G.t]} 道</small></button>` : '<p>墙用完了，只能走</p>');
  }
  // ── 每一格 ──
  function krFrame() {
    const s = kr, G = krG(), cv = $('#krCv'), P = performance.now(); if (!G || !cv || !s.canvas.isConnected) return; if (document.hidden) return; const now = rNow();
    const W = cv.clientWidth, H = cv.clientHeight; if (W !== s.W || H !== s.H) krSize(cv, W, H, G);
    if (G.k !== s.k) krNew(G); const move = s.vis.some(v => v.t < 1) || (s.drop && s.drop.t < 1) || s.puff.length || G.st === 'show' || s.re.some(q => q && P - q.at < 320) || P - s.cj < 500;
    if (P - (s.hudT || 0) > 220) { s.hudT = P; krHud(G, now); const b = $('#krBar'); if (b && G.st === 'go') { const u = clamp(1 - (now - G.at) / (G.tl * 1000), 0, 1); b.style.transform = `scaleX(${u.toFixed(3)})`; if (krMine(G) && u < 0.25 && u > 0 && s.beep !== Math.ceil(u * G.tl)) { s.beep = Math.ceil(u * G.tl); sfx.tick(); } } if (krMine(G) && s.gh == null && s.said !== G.k && now >= G.at - 300) { s.said = G.k; s.dirty = 1; sfx.ok(); fx.vib && fx.vib(30); } }
    if (!s.dirty && P < s.next) return; s.dirty = 0; const dt = Math.min(0.1, (P - (s.pt || P)) / 1000); s.pt = P; s.next = P + (move ? 15 : krMine(G) ? 60 : 110); // 没有东西在动：一秒画几次就好
    krDraw(G, P / 1000, dt);
  }
  function krNew(G) { // 别人（或我）走了一手
    const s = kr, L = G.last, far = G.k !== s.k + 1 || G.rd !== s.rd; s.k = G.k; s.dirty = 1; s.hudT = 0; if (s.busy !== G.k) s.busy = -1; if (!krMine(G)) s.gh = null; if (s.gh && !krMine(G)) s.gh = null;
    krMood(G); if (far) s.re = []; else if (L && G.st !== 'show') krReact(G, L); s.fg = {};
    if (far) { s.rd = G.rd; s.gh = null; s.drop = null; s.vis = G.pos.map(p => ({ a: p, b: p, t: 1, j: 0, f: 0 })); if (G.st !== 'show') return; }
    else if (L && L.k === 'm') { const d = Math.abs(L.a - L.b), j = d === 1 || d === 11 ? 0 : 1; s.vis[L.s] = { a: L.a, b: L.b, t: 0, j, f: 0 }; j ? sfx.whoosh() : sfx.tap(); }
    else if (L && L.k === 'w') { s.drop = { c: L.c, t: 0 }; }
    if (G.st === 'show' && fx.once('krWin:' + s.key + ':' + G.rd)) { const w = G.gp[G.win].includes(me.id); setTimeout(() => { if (!kr || kr !== s) return; w ? (sfx.big(), fx.confetti()) : krSeat(G, me.id) < 0 ? sfx.win() : sfx.lose(); }, 420); }
  }
  function krSize(cv, W, H, G) {
    const s = kr, ls = W > H * 1.12; cv.classList.toggle('ls', (s.ls = ls)); s.W = W; s.H = H; const d = (s.d = Math.min(2, window.devicePixelRatio || 1)); s.canvas.width = Math.max(1, Math.round(W * d)); s.canvas.height = Math.max(1, Math.round(H * d));
    const top = ls ? 21 : 112, bot = ls ? 3 : 104, S = Math.max(120, Math.min(ls ? W - 360 : W - 8, H - top - bot)); s.S = S; s.c = S / 11.8; s.x0 = (W - s.c * 11) / 2; s.y0 = top + (H - top - bot - S) * 0.4 + s.c * 0.4; krBase(G); s.dirty = 1;
  }
  const krRR = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
  function krBase(G) { // 不会动的：花园、石头边、地砖。只在换大小的时候画一次
    const s = kr, b = s.base || (s.base = document.createElement('canvas')), x = b.getContext('2d'), c = s.c, W = s.W, H = s.H, R = rng32(4711), X = s.x0, Y = s.y0, L = c * 11, m = c * 0.36; b.width = s.canvas.width; b.height = s.canvas.height; x.setTransform(s.d, 0, 0, s.d, 0, 0);
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3f9a68'); g.addColorStop(0.5, '#6cbf6a'); g.addColorStop(1, '#2f7f5c'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,220,.06)'; for (let i = 0; i < W / (c * 1.6) + 1; i += 2) x.fillRect(i * c * 1.6, 0, c * 1.6, H); // 割过的草地
    for (let i = 0; i < 70; i++) { const a = R() * W, e = R() * H; x.strokeStyle = R() < 0.5 ? 'rgba(20,80,50,.28)' : 'rgba(210,255,170,.3)'; x.lineWidth = 1.4; x.beginPath(); for (const k of [-3, 0, 3]) { x.moveTo(a + k * 0.5, e); x.lineTo(a + k * 1.3, e - 5 - R() * 3); } x.stroke(); }
    for (let i = 0; i < 34; i++) { const a = R() * W, e = R() * H, q = ['#ffd6e6', '#fff3b0', '#ffffff', '#ffb3a7'][i % 4]; x.fillStyle = q; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(a + Math.cos(k * 1.257) * 2.6, e + Math.sin(k * 1.257) * 2.6, 1.9, 0, 7); x.fill(); } x.fillStyle = '#f2a51f'; x.beginPath(); x.arc(a, e, 1.5, 0, 7); x.fill(); }
    const bush = (a, e, r) => { x.fillStyle = 'rgba(12,50,40,.28)'; x.beginPath(); x.ellipse(a, e + r * 0.62, r * 1.25, r * 0.5, 0, 0, 7); x.fill(); for (const [p, q, z, k] of [[-0.6, 0.2, 0.7, '#2b7a4b'], [0.6, 0.2, 0.7, '#2b7a4b'], [0, -0.1, 0.95, '#379257'], [-0.25, -0.35, 0.55, '#56b46a'], [0.35, -0.2, 0.38, '#56b46a']]) { x.fillStyle = k; x.beginPath(); x.arc(a + p * r, e + q * r, z * r, 0, 7); x.fill(); } };
    for (const [a, e, r] of [[0.02, Y - c * 1.1, 1], [0.97, Y - c * 0.9, 0.85], [0.03, Y + L + c * 1.2, 0.9], [0.98, Y + L + c * 1.3, 1.05], [0.3, Y + L + c * 1.7, 0.6], [0.72, Y - c * 1.5, 0.55]]) bush(a * W, e, r * c * 0.95);
    // 石头台：影子、厚度、边
    x.fillStyle = 'rgba(10,40,40,.35)'; krRR(x, X - m + 2, Y - m + c * 0.4, L + 2 * m - 4, L + 2 * m, c * 0.5); x.fill(); x.fillStyle = '#8a5a43'; krRR(x, X - m, Y - m + c * 0.2, L + 2 * m, L + 2 * m, c * 0.46); x.fill(); const f = x.createLinearGradient(0, Y - m, 0, Y + L + m); f.addColorStop(0, '#e0a070'); f.addColorStop(1, '#b8734f'); x.fillStyle = f; krRR(x, X - m, Y - m, L + 2 * m, L + 2 * m, c * 0.46); x.fill(); x.strokeStyle = 'rgba(255,240,210,.55)'; x.lineWidth = 1.5; krRR(x, X - m + 1.5, Y - m + 1.5, L + 2 * m - 3, L + 2 * m - 3, c * 0.42); x.stroke(); x.fillStyle = '#7d4b3c'; krRR(x, X - c * 0.06, Y - c * 0.06, L + c * 0.12, L + c * 0.12, c * 0.16); x.fill();
    const sd = KR.SIDE[G.gp.length], own = {}; sd.forEach((q, i) => (own[KR.ST[q]] = KR.COL[i])); const i0 = c * 0.055;
    for (let i = 0; i < 121; i++) { const [a, e] = krRot(i % 11, Math.floor(i / 11), s.r, 10), px = X + a * c + i0, py = Y + e * c + i0, w = c - 2 * i0, ring = Math.max(Math.abs(a - 5), Math.abs(e - 5)), v = (R() - 0.5) * 6, base = ring <= 1 ? ((a + e) % 2 ? [255, 214, 130] : [250, 200, 108]) : (a + e) % 2 ? [252, 236, 206] : [243, 220, 182];
      x.fillStyle = `rgb(${base.map(k => Math.round((k + v) * 0.8)).join()})`; krRR(x, px, py, w, w, c * 0.14); x.fill(); x.fillStyle = `rgb(${base.map(k => Math.min(255, Math.round(k + v))).join()})`; krRR(x, px, py, w, w - c * 0.07, c * 0.14); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; krRR(x, px + w * 0.12, py + w * 0.07, w * 0.76, w * 0.07, w * 0.03); x.fill();
      if (own[i]) { x.globalAlpha = 0.42; x.fillStyle = own[i]; krRR(x, px, py, w, w - c * 0.07, c * 0.14); x.fill(); x.globalAlpha = 1; } }
    const [cx, cy] = krCell(KR.C), r = c * 0.46; x.fillStyle = '#9c1f3c'; krRR(x, cx - r, cy - r + c * 0.05, r * 2, r * 2, c * 0.16); x.fill(); x.fillStyle = '#d8345a'; krRR(x, cx - r, cy - r, r * 2, r * 2, c * 0.16); x.fill(); x.strokeStyle = '#ffd76a'; x.lineWidth = Math.max(1.5, c * 0.06); krRR(x, cx - r * 0.82, cy - r * 0.82, r * 1.64, r * 1.64, c * 0.12); x.stroke();
  }
  function krCrown(x, a, b, r, t) { // 皇冠：中心 (a,b)，半宽 r
    x.save(); x.translate(a, b); x.fillStyle = 'rgba(70,10,30,.3)'; x.beginPath(); x.ellipse(0, r * 0.72, r * 0.9, r * 0.24, 0, 0, 7); x.fill(); x.translate(0, Math.sin(t * 2.2) * r * 0.07);
    const g = x.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, '#f0a020'); g.addColorStop(0.45, '#ffe88a'); g.addColorStop(1, '#e58a12'); x.fillStyle = g; x.strokeStyle = '#7a3c0c'; x.lineWidth = Math.max(1.2, r * 0.09); x.lineJoin = 'round'; x.beginPath(); x.moveTo(-r * 0.78, r * 0.5); x.lineTo(-r, -r * 0.4); x.lineTo(-r * 0.46, r * 0.02); x.lineTo(0, -r * 0.8); x.lineTo(r * 0.46, r * 0.02); x.lineTo(r, -r * 0.4); x.lineTo(r * 0.78, r * 0.5); x.quadraticCurveTo(0, r * 0.76, -r * 0.78, r * 0.5); x.closePath(); x.fill(); x.stroke();
    for (const [p, q, c] of [[-1, -0.44, '#ff6b8a'], [0, -0.86, '#6fd6ff'], [1, -0.44, '#ff6b8a']]) { x.fillStyle = c; x.beginPath(); x.arc(p * r, q * r, r * 0.16, 0, 7); x.fill(); x.stroke(); } x.fillStyle = '#e8365d'; x.beginPath(); x.arc(0, r * 0.32, r * 0.15, 0, 7); x.fill(); x.fillStyle = '#3fa7ff'; for (const p of [-0.45, 0.45]) { x.beginPath(); x.arc(p * r, r * 0.27, r * 0.1, 0, 7); x.fill(); }
    const k = (t * 0.45) % 1; if (k < 0.3) { const q = Math.sin(k / 0.3 * Math.PI) * r * 0.34; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(r * 0.3, -r * 0.3 - q); x.lineTo(r * 0.3 + q * 0.22, -r * 0.3 - q * 0.22); x.lineTo(r * 0.3 + q, -r * 0.3); x.lineTo(r * 0.3 + q * 0.22, -r * 0.3 + q * 0.22); x.lineTo(r * 0.3, -r * 0.3 + q); x.lineTo(r * 0.3 - q * 0.22, -r * 0.3 + q * 0.22); x.lineTo(r * 0.3 - q, -r * 0.3); x.lineTo(r * 0.3 - q * 0.22, -r * 0.3 - q * 0.22); x.closePath(); x.fill(); } x.restore();
  }
  function krWallAt(x, vx, vy, v, col, up, al, mark) { // 一道墙：积木，有厚度。up = 离地多高（掉下来的时候）
    const c = kr.c, t = c * 0.25, e = c * 0.27, l = c * 2 - c * 0.12, cx = kr.x0 + (vx + 1) * c, cy = kr.y0 + (vy + 1) * c, w = v ? t : l, h = v ? l : t, a = cx - w / 2, b = cy - h / 2; x.save(); x.globalAlpha = al; const dk = chxMix(col, '#2a1b3d', 0.42), lt = chxMix(col, '#ffffff', 0.3);
    x.fillStyle = 'rgba(40,16,40,.3)'; krRR(x, a + c * 0.05, b + c * 0.08, w, h, t * 0.4); x.fill(); x.translate(0, -up); x.fillStyle = dk; krRR(x, a, b - e * 0.2, w, h + e * 0.2, t * 0.38); x.fill(); x.fillStyle = col; krRR(x, a, b - e, w, h, t * 0.38); x.fill(); x.strokeStyle = mark ? '#fff' : '#2a1b3d'; x.lineWidth = mark ? 2.2 : Math.max(1, c * 0.035); krRR(x, a, b - e, w, h + e, t * 0.38); x.stroke();
    x.fillStyle = lt; if (v) krRR(x, a + t * 0.18, b - e + t * 0.25, t * 0.24, h - t * 0.5, t * 0.1); else krRR(x, a + t * 0.25, b - e + t * 0.16, w - t * 0.5, t * 0.24, t * 0.1); x.fill(); x.fillStyle = dk; x.globalAlpha = al * 0.5; for (const k of [0.25, 0.5, 0.75]) v ? x.fillRect(a + 1, b - e + h * k, t - 2, 1.4) : x.fillRect(a + w * k, b - e + 1, 1.4, t + e - 3); x.restore();
  }
  function krDraw(G, t, dt) {
    const s = kr, x = s.canvas.getContext('2d'), c = s.c, B = krGrid(G.w), mine = krMine(G) && rNow() >= G.at - 300 && s.busy !== G.k; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(s.base, 0, 0); x.setTransform(s.d, 0, 0, s.d, 0, 0);
    if (mine && !s.gh) { const p = 0.5 + 0.5 * Math.sin(t * 5); for (const i of krMoves(G, G.t, B)) { const [a, b] = krCell(i), w = c * 0.44; x.fillStyle = `rgba(64,214,120,${0.42 + p * 0.24})`; krRR(x, a - w, b - w, w * 2, w * 2, c * 0.14); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); if (i !== KR.C) { x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, c * (0.11 + p * 0.03), 0, 7); x.fill(); } } }
    const L = []; for (const [w, by] of G.w) { const [a, b, v] = krWv(w); let up = 0; if (s.drop && s.drop.c === w && s.drop.t < 1) { const u = (s.drop.t = Math.min(1, s.drop.t + dt / 0.34)); up = c * 1.6 * (1 - u) * (1 - u) * (u < 1 ? 1 : 0); if (u >= 0.92 && !s.drop.h) { s.drop.h = 1; sfx.clack(); fx.vib && fx.vib(15); for (let i = 0; i < 8; i++) s.puff.push({ x: s.x0 + (a + 1 + (v ? 0 : (i / 3.5 - 1))) * c, y: s.y0 + (b + 1 + (v ? (i / 3.5 - 1) : 0)) * c, vx: (i % 2 ? 1 : -1) * 22, t: 0 }); } } L.push([s.y0 + (b + (v ? 1.95 : 1.1)) * c, () => krWallAt(x, a, b, v, KR.COL[by], up, 1)]); }
    const show = G.st === 'show', h = c * 1.64, P = performance.now(), say = []; let crownAt = null;
    G.pos.forEach((p, i) => { const v = s.vis[i] || (s.vis[i] = { a: p, b: p, t: 1 }); if (v.b !== p) { v.a = v.b = p; v.t = 1; } if (v.t < 1) v.t = Math.min(1, v.t + dt / (v.j ? 0.42 : 0.34)); const [ax, ay] = krCell(v.a), [bx, by] = krCell(v.b), u = v.t * v.t * (3 - 2 * v.t), X = ax + (bx - ax) * u, Y = ay + (by - ay) * u + c * 0.3, hop = v.t < 1 ? Math.sin(v.t * Math.PI) * c * (v.j ? 0.75 : 0.16) : 0, on = !show && G.t === i && G.ph === 'play', won = show && G.win === i && v.t >= 1, dx = bx - ax, dy = by - ay;
      if (won && !G.cp) crownAt = [X, Y - h * 1.0, c * 0.36, Y]; L.push([Y, () => { const col = KR.COL[i]; x.fillStyle = 'rgba(40,16,40,.3)'; x.beginPath(); x.ellipse(X, Y + c * 0.06, c * 0.42, c * 0.2, 0, 0, 7); x.fill(); x.fillStyle = chxMix(col, '#2a1b3d', 0.4); x.beginPath(); x.ellipse(X, Y + c * 0.02, c * 0.4, c * 0.19, 0, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.ellipse(X, Y - c * 0.05, c * 0.4, c * 0.19, 0, 0, 7); x.fill(); x.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.65)'; x.lineWidth = on ? 2.4 : 1.2; x.stroke();
        const id = show ? krCtl({ gp: G.gp, hc: G.hc.map((k, z) => (z === i && k ? k - 1 : k)) }, i) : krCtl(G, i); const q = s.re[i], rq = q && !show && P - q.at < q.ms ? q : null; if (rq) say.push([X, Y - h * 1.08 - c * 0.3 - (P - rq.at < 160 ? (1 - (P - rq.at) / 160) * -8 : 0), rq.tx, col]); chx2(x, id, X, Y - c * 0.05 - hop, h, { mood: show ? (won ? 'happy' : 'hurt') : rq ? rq.mood : s.md[i] || '', anim: v.t < 1 ? (v.j ? 'jump' : 'run') : show ? (won ? 'cheer' : 'cry') : rq ? rq.an : 'idle', t: v.t < 1 ? v.t * 0.5 : rq ? (P - rq.at) / 1000 : t + i * 0.7, yaw: v.t < 1 && Math.hypot(dx, dy) > 1 ? Math.atan2(dx, dy) : 0.25, shadow: false, wk: 1 });
        if (on && v.t >= 1 && !rq) { const z = Y - h * 1.22 + Math.sin(t * 5) * 2; x.fillStyle = '#fff'; x.strokeStyle = '#2a1b3d'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(X - 6, z - 7); x.lineTo(X + 6, z - 7); x.lineTo(X, z + 2); x.closePath(); x.fill(); x.stroke(); } if (G.gp[i].includes(me.id) && !show) { x.font = `800 ${Math.max(10, c * 0.34)}px sans-serif`; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = '#2a1b3d'; x.strokeText('你', X, Y + c * 0.3); x.fillStyle = '#fff'; x.fillText('你', X, Y + c * 0.3); } }]); });
    const [cx, cy] = krCell(KR.C); if (!crownAt) L.push([cy + c * 0.1, () => { const u = clamp((P - s.cj) / 460, 0, 1); krCrown(x, cx, cy - c * 0.06 - Math.sin(u * Math.PI) * c * 0.8, c * 0.36, t); }]); else L.push([crownAt[3] + 1, () => krCrown(x, crownAt[0], crownAt[1] - c * 0.12, crownAt[2], t)]);
    L.sort((a, b) => a[0] - b[0]).forEach(o => o[1]());
    for (const [id, f] of Object.entries(s.fg)) { const u = P - f.at; if (u > 2600) { delete s.fg[id]; continue; } const [a, b] = krCell(f.i), q = krSeat(G, id), col = KR.COL[q] || '#fff', w = c * (0.46 + 0.05 * Math.sin(u / 90)); x.strokeStyle = '#fff'; x.lineWidth = 5; krRR(x, a - w, b - w, w * 2, w * 2, c * 0.16); x.stroke(); x.strokeStyle = col; x.lineWidth = 3; x.stroke(); say.push([a, b - c * 0.85 + Math.abs(Math.sin(u / 170)) * -5, `👇 ${pname(id).slice(0, 5)}`, col]); }
    if (s.hot && !show) { x.strokeStyle = `rgba(255,50,60,${0.35 + 0.35 * Math.sin(t * 6)})`; x.lineWidth = c * 0.2; krRR(x, s.x0 - c * 0.3, s.y0 - c * 0.3, c * 11.6, c * 11.6, c * 0.42); x.stroke(); }
    for (const [a, b, tx, col] of say) { const w = tx.length * 7 + 14; pplTag(x, tx, clamp(a, w, s.W - w), Math.max(12, b), 14, col, 1); }
    if (s.gh && mine) { const g = s.gh, w = krWallWhy(G, krWc(g.x, g.y, g.v), B); krWallAt(x, g.x, g.y, g.v, w ? '#8b8794' : KR.COL[G.t], c * 0.12, w ? 0.72 : 0.95, 1); if (w) { x.strokeStyle = '#ff3b4e'; x.lineWidth = 3.5; const a = s.x0 + (g.x + 1) * c, b = s.y0 + (g.y + 1) * c - c * 0.2, r = c * 0.24; x.beginPath(); x.moveTo(a - r, b - r); x.lineTo(a + r, b + r); x.moveTo(a + r, b - r); x.lineTo(a - r, b + r); x.stroke(); } }
    for (const p of s.puff) { p.t += dt; const u = p.t / 0.42; if (u >= 1) continue; x.fillStyle = `rgba(255,248,226,${0.7 * (1 - u)})`; x.beginPath(); x.arc(p.x + p.vx * p.t, p.y - 8 * u, c * (0.08 + 0.12 * u), 0, 7); x.fill(); } s.puff = s.puff.filter(p => p.t < 0.42);
  }
  { const css = `#krCv{background:#3f9a68}.kr-c{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.kr-top{position:absolute;z-index:3;left:6px;right:6px;top:8px;display:flex;gap:5px;pointer-events:none;font-variant-numeric:tabular-nums}
.kr-p{position:relative;flex:1 1 0;min-width:0;display:flex;align-items:center;gap:4px;padding:5px 6px 7px 4px;border-radius:15px;background:rgba(18,29,65,.72);border:2px solid var(--k);color:#fff;overflow:hidden;opacity:.86}.kr-p .av{flex:none;width:28px;height:28px}.kr-p .x2{width:20px;height:20px;margin-left:-12px;align-self:flex-end}.kr-p div{flex:1;min-width:0}.kr-p span:not(.av){display:block;font:800 13px/1.2 var(--fd);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kr-p u{display:block;text-decoration:none;font:800 12px/1.3 var(--fd);white-space:nowrap}
.kr-p b{flex:none;font:900 19px/1 var(--fd);color:#ffe27a}.kr-p b small{font-size:11px;margin-left:1px;opacity:.85}.kr-p b i{font-style:normal;font-size:14px;color:#8dffb0}.kr-p.on{opacity:1;background:var(--k);box-shadow:0 0 0 2px #fff,0 6px 18px rgba(10,6,40,.4)}.kr-p.on b{color:#fff}.kr-p.won{opacity:1;box-shadow:0 0 0 2px #ffe27a}.kr-p em{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(10,8,40,.4)}.kr-p em i{display:block;height:100%;background:#fff;transform-origin:0 50%;transition:transform .24s linear}
.kr-top.n4 .kr-p{flex-wrap:wrap;gap:1px 3px;padding-right:3px}.kr-top.n4 .av{width:24px;height:24px}.kr-top.n4 .x2{width:16px;height:16px;margin-left:-11px}.kr-top.n4 .kr-p div{flex:1 1 18px}.kr-top.n4 .kr-p b{font-size:16px}
.kr-tip{position:absolute;z-index:3;left:8px;right:8px;top:74px;text-align:center;pointer-events:none}.kr-tip span{display:inline-block;max-width:100%;padding:6px 13px;border-radius:16px;background:rgba(18,20,62,.78);border:1px solid var(--hair2);color:#fff;font:800 14px/1.3 var(--fd)}.kr-tip .me{background:rgba(20,120,74,.94)}.kr-tip .bad{background:rgba(200,40,54,.95)}.kr-tip .gold{background:#ffd45a;color:#40200c}.kr-tip q{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom;box-sizing:border-box;quotes:none;padding:0 5px;border-radius:7px;background:var(--k);color:#fff}
.kr-ctl{position:absolute;z-index:4;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:10px;pointer-events:none}.kr-ctl button{pointer-events:auto;height:64px;padding:0 18px;border-radius:21px;border:1.5px solid rgba(255,255,255,.6);font:900 18px/1.1 var(--fd);color:#fff;-webkit-tap-highlight-color:transparent;touch-action:manipulation;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 8px 20px rgba(10,6,40,.35)}.kr-ctl button:active{transform:scale(.96)}.kr-say{display:flex;flex-wrap:wrap;justify-content:center;gap:7px}.kr-say p{flex-basis:100%;text-align:center;font-size:13px!important;padding:3px 10px!important;background:none!important;text-shadow:0 1px 4px rgba(0,30,10,.8)}.kr-ctl .kr-say button{height:42px;padding:0 13px;border-radius:21px;font-size:15px;background:linear-gradient(180deg,#5a74c4,#2b3c86)}.ls .kr-ctl .kr-say button{height:38px}.kr-aw{margin-top:9px;font:700 14px/1.5 var(--fd);color:#ffe9b0;text-align:center}.kr-ctl .w{min-width:200px;background:linear-gradient(180deg,#ff9a5c,#e2573c);font-size:21px}.kr-ctl small{display:block;font:700 13px/1.4 var(--fd)}.kr-ctl .g{background:linear-gradient(180deg,#5a74c4,#2b3c86)}.kr-ctl .ok{flex:1;max-width:200px;background:linear-gradient(180deg,#37cf7c,#159a55);font-size:21px}.kr-ctl .off{filter:grayscale(1);opacity:.7}.kr-ctl p{margin:0;padding:10px 16px;border-radius:16px;background:rgba(18,20,62,.7);color:#fff;font:800 15px/1.3 var(--fd)}
.ls .kr-top{right:auto;width:164px;left:calc(8px + env(safe-area-inset-left));flex-direction:column}.ls .kr-p{flex:none}.ls .kr-tip{left:auto;width:164px;right:calc(8px + env(safe-area-inset-right));top:10px}.ls .kr-ctl{left:auto;width:164px;right:calc(8px + env(safe-area-inset-right));flex-direction:column}.ls .kr-ctl button{width:100%;min-width:0;max-width:none;flex:none;height:56px}
.kr-end{animation-name:krEnd!important}@keyframes krEnd{from{opacity:0;visibility:hidden}to{opacity:1;visibility:visible}}.kr-job{margin:12px 0 0;padding:11px 14px;border-radius:15px;background:rgba(255,212,90,.16);border:1px solid rgba(255,212,90,.5);font:800 15px/1.45 var(--fd);color:#ffe9b0;text-align:center}`; const e = document.createElement('style'); e.textContent = css; document.head.appendChild(e); }
  const krAw = g => { const A = Object.entries(g.sa || {}), top = k => A.slice().sort((a, b) => b[1][k] - a[1][k])[0], a = top(0), b = top(1), L = []; if (a && a[1][0] > 1) L.push(`🧱 ${esc(pname(a[0]))} 最狠，害人多走 ${a[1][0]} 步`); if (b && b[1][1] > 1) L.push(`😭 ${esc(pname(b[0]))} 最惨，被挡 ${b[1][1]} 步`); return L.length ? `<div class="kr-aw">${L.join('<br>')}</div>` : ''; };
  // ── 登记 ──
  function krGroups(ids) { const n = ids.length <= 4 ? ids.length : 4, k = ids.length === 6 ? 3 : n, g = Array.from({ length: k }, () => []); ids.forEach((id, i) => g[i % k].push(id)); return g; } // 6 个人 = 3 颗棋，每颗两个人，最公平
  GAMES.crown = {
    icon: '👑', name: '抢皇冠', sub: '走一步，还是放墙挡别人？', tags: ['对战', '派对'], color: '#e0a02c', min: 1, max: 8, chips: false, full: true, fresh: 3, born: '2026-12-28',
    how: `<p>皇冠在正中间，<b>谁先踩到谁赢</b>。</p>
<p><b>轮到你，两样选一样：</b></p>
<p>① <b>走一步</b>：点亮的格子。前面有人就从他头上跳过去。</p>
<p>② <b>放一道墙</b>：按「放墙」，拖去要的地方，按「放下」。墙长两格，放了就不能拿走。</p>
<p>墙<b>不可以把人完全封死</b>，一定要留一条路。</p>
<p>上面的数字 = 每个人还差几步。有人只差一步的时候，<b>下面的人一定要挡</b>，不然就输了。</p>
<p><b>5 到 8 个人：</b>两个人共用一颗棋，轮流走。</p>
<p>不轮到你也可以点棋盘，<b>指给大家看</b>放哪里。</p>
<p>一个人也能玩，电脑会陪你。</p>`,
    defaults: { need: 1, tl: 20, fill: 'auto' },
    settings(V) {
      const o = gopt(V, 'crown'), b = (k, v, t, on) => `<button class="${on ? 'on' : ''}" data-opt="crown:${k}:${v}">${t}</button>`, N = V.players.length;
      return `${N === 2 || N === 3 ? `<label>几颗棋</label><div class="seg">${b('fill', 'auto', `${N} 颗`, o.fill !== 'four')}${b('fill', 'four', '电脑补到 4 颗', o.fill === 'four')}</div>` : ''}<label>几局</label><div class="seg">${[1, 2, 3].map(n => b('need', n, n === 1 ? '一局定胜负' : `先赢 ${n} 局`, +o.need === n)).join('')}</div><label>一手想多久</label><div class="seg">${[12, 20, 40].map(n => b('tl', n, n + ' 秒', +o.tl === n)).join('')}</div>${N > 4 ? `<p class="hint">${N} 个人：两个人共用一颗棋，轮流走。</p>` : ''}`;
    },
    start(st, ids) {
      ids = shuffle(ids.slice(0, 8)); const o = gopt(st, 'crown'), used = new Set(st.players.map(p => p.name)); let k = 0; const want = ids.length === 1 || o.fill === 'four' ? 4 : 2; while (ids.length < want) { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); ids.push(id); }
      const gp = krGroups(ids), G = { v: 1, ids, gp, hc: gp.map(() => 0), rw: gp.map(() => 0), need: clamp(+o.need || 1, 1, 3), tl: clamp(+o.tl || 20, 5, 60), seed: Math.floor(Math.random() * 1e9), rd: 0, k: 0, ph: 'play', so: null }; krRound(G, Math.floor(Math.random() * gp.length), rNow()); return G;
    },
    view: st => st.g, stop: krStop, onMsg: m => { if (m && m.id !== me.id) krMsg(m); },
    render(V) {
      const g = V.g, done = g.ph === 'over', md = ['🥇', '🥈', '🥉'], late = done ? Math.max(0, KR.SHOW - 400 - (rNow() - g.at)) : 0, D = done ? krDist(krGrid(g.w)) : null, w = id => esc(pname(id)) + (id === V.you ? '（你）' : '');
      const end = done ? `<div class="endcard kr-end" style="animation-delay:${kr && kr.late != null ? kr.late : late}ms"><h3>👑 ${g.gp[g.win].map(id => esc(pname(id))).join('、')} 抢到皇冠</h3><p class="sub">${g.need > 1 ? `先赢 ${g.need} 局 · 打了 ${g.rd} 局` : `走了 ${g.tc} 手 · 放了 ${g.w.length} 道墙`}</p>${g.so.map((s, i) => `<div class="erow ${g.gp[s].includes(V.you) ? 'me' : ''}" style="--i:${i}"><span class="rk">${md[i] || i + 1}</span>${g.gp[s].map(id => avatar(id, 'sm')).join('')}<span>${g.gp[s].map(w).join('、')}</span><b>${g.need > 1 ? `${g.rw[s]} 局` : s === g.win ? '👑' : `差 ${D[g.pos[s]]} 步`}</b></div>`).join('')}${g.job ? `<div class="kr-job">😭 ${esc(pname(g.job[0]))} 只有一个任务：挡住 ${esc(g.gp[g.win].map(id => pname(id)).join('、'))}</div>` : ''}${krAw(g)}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="krAgain">再来一局</button><button class="btn" id="krLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="krCv"><div class="kr-top" id="krTop"></div><div class="kr-tip" id="krTip"></div><div class="kr-ctl" id="krCtl"></div>${end}</div>`,
        bind() { const s = krSetup(V), cv = $('#krCv'); if (done && s.late == null) s.late = late; if (cv) { cv.classList.toggle('ls', !!s.ls); cv.insertBefore(s.canvas, cv.firstChild); } s.hud = s.ctl = s.tip = ''; s.hudT = 0; s.dirty = 1; krMood(g); krBind(s); on('krAgain', lobby.start); on('krLobby', lobby.toLobby); hostLoop('crown', krHost, 200); },
      };
    },
  };
