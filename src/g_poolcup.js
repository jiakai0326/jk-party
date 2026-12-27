  // ═════════ 🏆 8 球 / 斯诺克的比赛（2026-12-23 加）═════════
  // 3–8 个人：抽签 / 自己选位置 → 小组赛（或直接淘汰）→ 四强 → 决赛。规则在 cup.js（trn…），打球在 g_pool.js（tq…），这里（tqc…）管：设定、准备画面选位置、抽签动画、赛程页、小球台、几桌同时开、看别桌、弃权、冠军画面。
  // 房间状态：st.g = { cup: 1, kind, ids, nm 名字, seed, o 每一桌的设定, T = trnNew(…), tb: { 场次: tqNewGame(…) }, ph: 'draw' | 'play' | 'over', q }
  //  · 出杆照旧：出杆的人自己算、自己存，只是存进 tb[场次]。别的事（开桌、电脑出杆、超时、弃权、下一局）由「管事的」做：房主在线 = 房主；不在 = 房间里第一个在线的人（tqcBoss）。每次存都会先看这一桌是不是还在同一杆，所以两台手机同时管也不会算两次。
  //  · 每台手机一次只完整画一桌（tq）；其他桌画成小球台（tqcMini），球也会滚，但只用已经收到的那一杆算，不多花网络。
  //  · 网络：一杆存一次（每个人收两份），瞄准走 bcast（人多自动变慢）。4 桌 8 个人大概每秒 10–40 条，预算 70。
  const TQC_DEF = { mode: 'nor', fmt: 'auto', pair: 'rand', fill: 4, bo: 1, fin: 3, ctm: 30, cred: 6, lim: 10 }, TQC_H = 46, TQC_W = 118; // 上面那排小球台的高（直屏）/ 宽（横屏）
  const TQC_T = { DRAW: 900, ONE: 420, HOLD: 2000, GAP: 9000, OVER: 4200, FRAME: 5200, AWAY: 35000, LEFT: 1500, THINK: 750, AIM: 900 }; // 毫秒：抽签、两场之间、打完停多久、断线等多久才算弃权
  const tqcT = k => (window.__tqcT && window.__tqcT[k] != null ? window.__tqcT[k] : TQC_T[k]);
  const TQC_EMO = ['👏', '🔥', '😂', '😱', '🎯'];
  let tqc = null; // { seed, kind, tab: 'table' | 'board', view: 场次, rt: 每一桌的时间, off: 谁几时开始不在, mini: 小球台 … }
  const tqcG = () => { const g = tqGame(); return g && g.cup ? g : null; };
  const tqcView = () => (tqc && tqc.view) || '';
  const tqcName = id => { const p = P().find(x => x.id === id); if (p) return p.name; const g = tqGame(); return (g && g.nm && g.nm[id]) || '?'; }; // 走掉的人不在名单里了：用开打时记下的名字
  const tqcHum = id => !!id && !isBot(id);
  const tqcBoss = () => { if (!S) return ''; if (S.hostId === me.id || online.has(S.hostId)) return S.hostId; const p = S.players.find(x => tqcHum(x.id) && !x.bot && isOn(x.id)); return p ? p.id : ''; };
  const tqcIn = (st, o) => { const on = st.players.map(p => p.id).filter(isNear /* 按开始的那一秒刚好闪断的人也算：不然整场杯赛都没有他，位子给了电脑 */), hum = on.filter(tqcHum); return (+o.fill ? [...hum, ...on.filter(isBot).slice(0, Math.max(0, +o.fill - hum.length))] : [...hum, ...on.filter(isBot)]).slice(0, 8); }; // 谁参加：真人先，房间里原本的电脑只拿来补到选的人数（选「不补」= 房间里的电脑都算）
  const tqcCount = (st, o) => clamp(Math.max(tqcIn(st, o).length, +o.fill || 0), 3, 8);
  const tqcFmt = (o, n) => (o.fmt === 'group' || o.fmt === 'ko' ? o.fmt : n <= 4 ? 'ko' : 'group');
  const tqcFmtName = (n, f) => (n <= 4 ? (f === 'group' ? '小联赛 + 决赛' : '四强 + 决赛') : f === 'group' ? '小组赛 + 四强' : '直接淘汰');
  const tqcFmtText = (n, f) => (f === 'group' ? (n <= 4 ? `${n} 个人每个人都打一次，前两名进决赛` : `${n} 个人分两组，组里每个人都打一次；每组前两名进四强，再打决赛`) : n === 3 ? '3 个人：先打一场四强，一个人轮空直接进决赛' : n === 4 ? '4 个人：两场四强同时打，赢的进决赛' : `${n} 个人：输一场就出局${n < 8 ? `，${8 - n} 个人第一轮轮空` : ''}，八强 → 四强 → 决赛`);

  // ── 设定（房主）──
  const tqcModeSeg = (key, o, seg) => `<label>怎么玩</label>${seg('mode', o.mode === 'cup' ? 'cup' : 'nor', [['nor', '普通一局'], ['cup', '🏆 比赛']])}`;
  function tqcSettings(V, key, o, seg) {
    const sn = key === 'snooker', n = tqcCount(V, o), f = tqcFmt(o, n), on = tqcIn(V, o).filter(tqcHum).length;
    return `<label>人不够，电脑补到几个人</label>${seg('fill', +o.fill, [[0, '不补'], [4, '4 人'], [6, '6 人'], [8, '8 人']])}
<div class="tqc-sum"><b>${n} 个人</b><span>${tqcFmtText(n, f)}${n > on ? `（${on} 个真人 + ${n - on} 个电脑）` : ''}</span></div>
<label>赛制</label>${seg('fmt', f, trnFmts(n).map(k => [k, tqcFmtName(n, k)]))}
<label>对手怎么来</label>${seg('pair', o.pair, [['rand', '🎲 随机抽签'], ['self', '👆 自己选位置']])}
<label>平常一场</label>${seg('bo', +o.bo, [[1, '1 局'], [3, '3 战 2 胜']])}<label>决赛</label>${seg('fin', +o.fin, [[1, '1 局'], [3, '3 战 2 胜'], [5, '5 战 3 胜']])}
${sn ? `<label>红球几颗</label>${seg('cred', +o.cred, [[6, '6 颗（快）'], [10, '10 颗'], [15, '15 颗（正式）']])}` : ''}<label>每一杆限时</label>${seg('ctm', +o.ctm, [[20, '20 秒'], [30, '30 秒'], [45, '45 秒']])}
<label>一局最多打多久（决赛不限）</label>${seg('lim', +o.lim, [[6, '6 分钟'], [10, '10 分钟'], [0, '不限']])}
<label>电脑多厉害</label>${seg('lv', +o.lv, [[0, '简单'], [1, '普通'], [2, '厉害']])}<label>瞄准线</label>${seg('guide', +o.guide, [[2, '长'], [1, '短'], [0, '没有']])}${sn ? '' : `<label>黑 8 要先指定袋</label>${seg('call', +o.call, [[0, '不用'], [1, '要']])}`}
<p class="hint">几桌同时打，没轮到的人可以看别桌。断线太久算弃权，比赛照样继续。${o.pair === 'self' ? '按「开始」以后，大家在准备画面点位置坐下；没坐的抽签补。' : ''}</p>`;
  }

  // ── 位置的排法：准备画面、抽签动画共用。slot(i) 回那一格里面的 HTML ──
  function tqcSeats(P, slot) {
    if (P.groups) return `<div class="tqc-gs n${P.groups.length}">${P.groups.map((g, gi) => `<div class="tqc-gp g${gi}" data-tqcgp="${gi}"><h6>${P.groups.length > 1 ? TRN_GN[gi] : '小联赛'}</h6>${g.map(slot).join('')}</div>`).join('')}</div>`;
    return `<div class="tqc-ps">${P.first.map(([a, b], i) => `<div class="tqc-pr"><h6>${P.first.length > 2 ? '八强' : P.first.length > 1 ? '四强' : '决赛'} ${P.first.length > 1 ? i + 1 : ''}</h6>${slot(a)}${b == null ? '<div class="tqc-bye">轮空，直接晋级</div>' : `<i class="tqc-vsi">VS</i>${slot(b)}`}</div>`).join('')}</div>`;
  }
  // 准备画面：说明 + 自己选位置（房主可以搬任何人：先点名字，再点位置）
  let tqcSel = '';
  function tqcSeatMap(st, n) { const s = st.tqSeat || {}, out = {}, used = new Set(), inn = tqcIn(st, gopt(st, st.game)); for (const p of st.players) { const k = s[p.id]; if (inn.includes(p.id) && Number.isInteger(k) && k >= 0 && k < n && !used.has(k)) { used.add(k); out[p.id] = k; } } return out; }
  function tqcRdy(V, key) {
    const o = gopt(V, key), n = tqcCount(V, o), f = tqcFmt(o, n), P0 = trnPlan(n, f), host = role === 'host';
    let h = `<div class="tqc-sum rdy"><b>🏆 ${tqcFmtName(n, f)}</b><span>${tqcFmtText(n, f)}。${+o.fin > 1 ? `决赛 ${o.fin} 战 ${(+o.fin + 1) / 2} 胜，` : ''}每一杆 ${o.ctm} 秒。</span></div>`;
    if (o.pair !== 'self') return h + `<p class="hint">🎲 对手随机抽签，等下大家一起看。</p>`;
    const seat = tqcSeatMap(V, n), at = {}; Object.keys(seat).forEach(id => (at[seat[id]] = id)); if (!host) tqcSel = '';
    h += `<div class="rdy-lbl">选位置：点一个空位坐下${host ? '（你是房主：先点名字，再点位置，可以帮别人换）' : ''}</div><div class="tqc-pick">${tqcSeats(P0, i => { const id = at[i]; return `<button class="tqc-sl ${id ? 'full' : ''} ${id === V.you ? 'me' : ''} ${id && id === tqcSel ? 'sel' : ''}" data-tqcslot="${i}">${id ? `${avatar(id, 'sm')}<b>${esc(pname(id))}</b>` : '<i>＋</i><b>空位</b>'}</button>`; })}</div>`;
    const inn = tqcIn(V, o), free = inn.filter(id => seat[id] == null).map(id => V.players.find(p => p.id === id));
    return h + `<div class="tqc-free">${free.length ? '<span>还没坐：</span>' + free.map(p => `<button class="${p.id === tqcSel ? 'sel' : ''}" data-tqcsel="${esc(p.id)}">${avatar(p.id, 'xs')}${esc(p.name)}</button>`).join('') : '<span>大家都坐好了</span>'}</div><p class="hint">没坐的人抽签补进空位${n > inn.length ? '，剩下的位置给电脑' : ''}。</p>`;
  }
  function tqcSit(i) { // 点了一个位置
    const st0 = S, key = st0.game, o = gopt(st0, key), n = tqcCount(st0, o), seat = tqcSeatMap(st0, n), host = role === 'host', who = Object.keys(seat).find(id => seat[id] === i), mv = host && tqcSel ? tqcSel : '';
    if (who && !mv) { if (who === me.id) { sfx.tap(); return save(st => { const s = { ...(st.tqSeat || {}) }; delete s[me.id]; st.tqSeat = s; }); } if (host) { tqcSel = who; sfx.tap(); return render(true); } fx.toast('这个位置有人了'); sfx.err(); return; }
    const id = mv || me.id; if (mv && who === mv) { tqcSel = ''; return render(true); }
    tqcSel = ''; sfx.ok(); let full = 0; save(st => { full = 0; if (st.phase !== 'lobby') return false; const s = tqcSeatMap(st, n), h = Object.keys(s).find(x => s[x] === i), from = s[id]; if (h && h !== id) { if (role !== 'host') { full = 1; return false; } if (from != null) s[h] = from; else delete s[h]; } s[id] = i; st.tqSeat = s; }).then(ok => { if (!ok && S && (full || S.phase === 'play')) { sfx.err(); fx.toast(full ? '慢了一点，这个位置有人了' : '已经开始了，来不及换位置'); } }); // 同一秒两个人抢、或刚好开始：讲一声
  }

  // ── 开始：补电脑、抽签 ──
  function tqcNew(st, ids, key, o) {
    const sn = key === 'snooker', n = tqcCount(st, o), used = new Set(st.players.map(p => p.name)); ids = tqcIn(st, o);
    let k = 1; while (ids.length < n) { while (used.has('电脑 ' + k)) k++; used.add('电脑 ' + k); const id = 'bot' + Math.random().toString(36).slice(2, 9); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); ids.push(id); }
    const pick = (v, list, d) => (list.includes(+v) ? +v : d), seats = o.pair === 'self' ? tqcSeatMap(st, n) : null; st.tqSeat = null;
    const T = trnNew(ids, { fmt: tqcFmt(o, n), seats, bo: [pick(o.bo, [1, 3], 1), pick(o.fin, [1, 3, 5], 3)], wo: sn ? [30, 0] : [7, 0] }, Math.random);
    return { cup: 1, kind: key, ids, nm: (nm => Object.fromEntries(ids.map(id => [id, nm[st.players.findIndex(p => p.id === id)] || '?'])))(nmUniq(st.players)), seed: Math.floor(Math.random() * 1e9), T, tb: {}, ph: 'draw', q: 0,
      o: { lv: pick(o.lv, [0, 1, 2], 1), guide: pick(o.guide, [0, 1, 2], 2), timer: pick(o.ctm, [20, 30, 45], 30), call: sn ? 0 : +o.call ? 1 : 0, reds: pick(o.cred, [6, 10, 15], 6), lim: pick(o.lim, [0, 6, 10], 10) } };
  }
  // 这一局打了多久（毫秒）：从自己手机看到开局那一刻算。g.t0 是开桌那台的时间，每台手机差几十秒，「剩几分」就不一样，换人管的时候会提早结束。中途才进来的才看 g.t0
  const tqcEl0 = new Map(), tqcEl = g => { let t = tqcEl0.get(g.seed); if (t == null) { const n = Date.now(); if (tqcEl0.size > 60) tqcEl0.clear(); t = g.n ? Math.min(n, g.t0) : n; tqcEl0.set(g.seed, t); } return Date.now() - t; };
  function tqcTb(C, m) { // 开一局新的：第一局随机开球，之后轮流
    const k = m.fr[0] + m.fr[1], prev = C.tb[m.id], first = k && prev && prev.o1 != null ? 1 - prev.o1 : null, g = tqNewGame(C.kind, [[m.p[0]], [m.p[1]]], { ...C.o }, Math.random, first); g.o1 = g.turn; g.t0 = Date.now(); return g;
  }
  const tqcPts = g => { // 这一局每边拿几分：斯诺克 = 分数；8 球 = 打进几颗自己的球（赢的人至少比对方多 1）
    if (g.kind === 'snooker') { const s = g.sc.slice(); if (s[g.win] <= s[1 - g.win]) s[g.win] = s[1 - g.win] + 1; return s; }
    const c = [0, 1].map(i => { const my = tqMine8(g, i); return my < 0 ? 0 : 7 - tqLeft(g.b, my ? 9 : 1, my ? 15 : 7); }); c[g.win] = Math.max(c[g.win], c[1 - g.win] + 1); return c;
  };
  function tqcOver(st, mid) { const C = st.g, g = C.tb[mid]; if (!g || g.ph !== 'over' || g.cnt) return; g.cnt = 1; trnFrame(C.T, mid, g.win, tqcPts(g)); tqcFin(st); }
  function tqcFin(st) { // 冠军出来了：记分
    const C = st.g; if (C.T.ph !== 'over' || C.ph === 'over') return; C.ph = 'over'; const rk = trnRank(C.T), res = Object.fromEntries(rk.filter(x => tqcHum(x.id)).map(x => [x.id, x.r]));
    if (tqcHum(rk[0].id)) award(st, rk.map(x => x.id)); stampRes(st, res); // 电脑拿冠军：只记名次，不加今晚的分
  }
  function tqcTrim(C) { const keep = new Set(C.T.fin.slice(-2)); for (const k of Object.keys(C.tb)) { const m = trnM(C.T, k); if (!m || (m.ph === 'done' && !keep.has(k))) delete C.tb[k]; } } // 打完很久的桌子不用一直传
  // 一个人玩：每一杆只在手机里，重开网页会从头来 → 另外记一份在手机
  const TQC_SK = 'pg.tqcup';
  function tqcKeep(g) { g.q = (g.q || 0) + 1; try { localStorage.setItem(TQC_SK, JSON.stringify(g)); } catch {} }
  function tqcBack(C) { if (!tqLocal()) return C; try { const g = JSON.parse(localStorage.getItem(TQC_SK) || 'null'); if (g && g.seed === C.seed && g.kind === C.kind && (g.q || 0) > (C.q || 0)) { S.g = g; return g; } } catch {} return C; }

  // ── 每台手机：时间 + 管事 ──
  function tqcSetup(C) {
    if (tqc && tqc.seed === C.seed && tqc.kind === C.kind) return tqc;
    tqcStop(); const now = performance.now();
    tqc = { seed: C.seed, kind: C.kind, tab: 'board', view: '', at: now, drawAt: now, rt: {}, off: {}, rdy: {}, mini: {}, skip: {}, mine: '', turn: '', busy: false, over: null, vs: '', drawn: -1, iv: 0, raf: 0, sy: 0 };
    tqc.iv = setInterval(() => { try { tqcTick(); } catch (e) { if (tqc && !tqc.err) { tqc.err = 1; console.error(e); } } }, window.__tqFast ? 60 : 200);
    const X = tqc, loop = t => { if (tqc !== X) return; X.raf = requestAnimationFrame(loop); try { tqcMinis(t); } catch (e) { if (!X.err) { X.err = 1; console.error(e); } } }; X.raf = requestAnimationFrame(loop);
    return tqc;
  }
  function tqcStop(kind) { if (!tqc || (kind && tqc.kind !== kind)) return; clearInterval(tqc.iv); cancelAnimationFrame(tqc.raf); tqc = null; }
  const tqcMy = C => C.T.ms.find(m => m.ph === 'play' && C.tb[m.id] && m.p.includes(me.id)) || null;
  const tqcBots = m => m.p.every(isBot);
  function tqcGo(tab, view) { if (!tqc) return; tqc.tab = tab; if (view) tqc.view = view; render(true); }
  function tqcAct(fn, bad) { if (!tqc) return; const X = tqc; X.busy = true; const done = ok => { X.busy = false; if (!ok && bad) bad(); }; tqSave(fn).then(done, () => done(false)); } // bad：没存成功 → 等下再试
  function tqcGone(id, now) { // 不在多久了（毫秒）；0 = 在
    if (isBot(id)) return 0; const left = !S.players.some(p => p.id === id); if (!left && isOn(id)) { delete tqc.off[id]; return 0; }
    if (!tqc.off[id]) tqc.off[id] = now; const t = now - tqc.off[id] + 1; return left && t > tqcT('LEFT') ? 1e9 : t;
  }
  function tqcTick() {
    const C = tqcG(), X = tqc; if (!C || !X || C.seed !== X.seed) return; const now = performance.now(), T = C.T;
    if (C.ph === 'draw') tqcDrawTick(C, now);
    for (const m of T.ms) { // 每一桌：几时轮到这一杆
      const g = C.tb[m.id]; if (!g || m.ph !== 'play') continue; tqcEl(g); const k = g.seed + ':' + g.n, r = X.rt[m.id];
      if (!r || r.k !== k) X.rt[m.id] = { k, at: now, go: now + (X.fast || window.__tqFast ? 0 : (r && g.shot && g.shot.n === g.n - 1 ? g.shot.ms : 0) + 250), bot: null, asked: 0 };
    }
    for (const id of T.seats) tqcGone(id, now); // 谁几时开始不在：一直记着，不用等轮到他
    for (const m of trnReady(T)) if (!X.rdy[m.id]) X.rdy[m.id] = now;
    if (X.tab === 'table' && tq && tq.shown && tq.shown.ph === 'over' && !tq.sim) { // 看的这一桌打完了：停一下再回赛程
      const k = X.view + ':' + tq.shown.seed; if (!X.over || X.over.k !== k) X.over = { k, at: now }; const m = trnM(T, X.view);
      if (m && m.ph === 'done' && now - X.over.at > tqcT('OVER')) { X.sy = 0; tqcGo('board'); }
    }
    tqcPaint(C, now);
    const boss = tqcBoss() === me.id; if (X.boss !== boss) { X.boss = boss; X.bossAt = now; if (X.tab === 'board') render(true); }
    if (boss && !X.busy && (role === 'host' || now - X.bossAt > 2500)) tqcRun(C, now);
  }
  // 管事的那台手机：一次只做一件事
  function tqcRun(C, now) {
    const X = tqc, T = C.T, O = C.o;
    if (C.ph === 'draw') { if (now - X.drawAt > tqcDrawMs(C)) tqcOpen(C, trnReady(T)); return; }
    if (C.ph !== 'play') return;
    // 弃权：断线太久 / 离开房间
    for (const m of T.ms) { if (m.ph === 'done' || m.p[0] == null || m.p[1] == null) continue; if (m.ph === 'wait' && !(X.rdy[m.id] && now - X.rdy[m.id] > tqcT('GAP'))) continue;
      const a = tqcGone(m.p[0], now), b = tqcGone(m.p[1], now), side = a >= b ? 0 : 1; if (Math.max(a, b) <= tqcT('AWAY')) continue; const mid = m.id, id = m.p[side];
      return tqcAct(st => { const D = st.g; if (!D || !D.cup || D.seed !== X.seed || !trnForfeit(D.T, mid, side)) return false; const g = D.tb[mid]; if (g) { g.ph = 'over'; g.win = 1 - side; g.n++; g.shot = null; g.cnt = 1; g.fl = ''; g.msg = `@${side} ${st.players.some(p => p.id === id) ? '断线太久' : '离开了'}，算弃权。@${1 - side} 赢`; } tqcFin(st); }); }
    // 可以开的桌子
    const rd = trnReady(T).filter(m => X.now || tqcBots(m) && now - X.rdy[m.id] > 1500 || now - X.rdy[m.id] > tqcT('GAP')); if (rd.length) { X.now = 0; return tqcOpen(C, rd); } X.now = 0;
    for (const m of T.ms) {
      const g = C.tb[m.id], r = X.rt[m.id]; if (m.ph !== 'play' || !g || !r) continue; const mid = m.id, T2 = tqT(g.kind), n0 = g.n, seed = g.seed, same = st => { const D = st.g, G = D && D.cup && D.tb[mid]; return st.phase === 'play' && G && G.seed === seed && G.n === n0 ? G : null; };
      if (g.ph === 'over') { // 几局几胜：开下一局
        if (now - r.go < (X.skip[mid] ? 0 : tqcT('FRAME'))) continue; const ng = tqcTb(C, m); return tqcAct(st => { const G = same(st), M = G && trnM(st.g.T, mid); if (!G || G.ph !== 'over' || M.ph !== 'play') return false; st.g.tb[mid] = ng; });
      }
      if (X.skip[mid] && tqcBots(m)) { tqcSkipRun(C, m, g); if (X.busy) return; continue; }
      if (now < r.go) continue;
      const lead = O.lim && m.st !== 'f' && tqcEl(g) > O.lim * 60000 ? tqcLead(g) : -1; // 时间到：现在领先的人赢；一样多就打到有人领先
      if (lead >= 0) return tqcAct(st => { const G = same(st); if (!G || G.ph !== 'play') return false; G.ph = 'over'; G.win = lead; G.n++; G.shot = null; G.fl = ''; G.msg = `时间到！@${lead} 领先，赢了`; tqcOver(st, mid); });
      const id = tqShooter(g), bb = tqcBots(m);
      if (isBot(id)) {
        if (!r.bot) { if (now - r.go < tqcT('THINK') * (bb ? 0.5 : 1)) continue; let sh = null; try { sh = tqBotShot(T2, g, O.lv, Math.random); } catch (e) { console.error(e); }
          if (!sh) sh = { cx: g.b[0][0], cy: g.b[0][1], dx: 1, dy: 0, v: T2.vmax * 0.4, a: 0, b: 0, call: 0 };
          r.bot = { sh, at: now }; const a = { t: 'tqa', id, n: g.n, dx: sh.dx, dy: sh.dy, pw: 0.25 + 0.5 * tqP(T2, sh.v), cx: sh.cx, cy: sh.cy, sa: 0, sb: 0, c: sh.call }; if (tq && X.tab === 'table' && X.view === mid) { tq.rem = { ...a, at: now }; tq.dirty = 1; } if (tqOthers()) bcast(a); return; } // 一次只想一杆：几桌电脑不要挤在同一格
        if (now - r.bot.at < tqcT('AIM') * (bb ? 0.6 : 1) || r.bot.sent) continue;
        r.bot.sent = 1; const sh = r.bot.sh; sh.by = id; const res = tqPlay(T2, g, sh); if (res.res.bad) { r.bot = null; continue; }
        return tqcAct(st => { const G = same(st); if (!G || G.ph !== 'play') return false; st.g.tb[mid] = JSON.parse(JSON.stringify(res.g)); if (res.g.ph === 'over') tqcOver(st, mid); }, () => { r.bot = null; });
      }
      if (O.timer && !tqcGone(id, now) && now - r.go > (O.timer + 2.5) * 1000 && !r.asked) { r.asked = 1; return tqcAct(st => { const G = same(st); if (!G || G.ph !== 'play') return false; tqForce(T2, G, 'time'); if (G.ph === 'over') tqcOver(st, mid); }, () => { r.asked = 0; }); }
    }
  }
  function tqcOpen(C, list) {
    const X = tqc, made = list.map(m => [m.id, tqcTb(C, m)]);
    tqcAct(st => { const D = st.g; if (!D || !D.cup || D.seed !== X.seed || st.phase !== 'play' || D.ph === 'over') return false; let ok = D.ph === 'draw'; D.ph = 'play'; for (const [mid, g] of made) if (trnStart(D.T, mid)) { D.tb[mid] = g; g.t0 = Date.now(); ok = true; } if (!ok) return false; tqcTrim(D); });
  }
  const tqcLead = g => { if (g.kind === 'snooker') return g.sc[0] === g.sc[1] ? -1 : g.sc[0] > g.sc[1] ? 0 : 1; if (g.grp == null) return -1; const l = [0, 1].map(i => { const my = tqMine8(g, i); return tqLeft(g.b, my ? 9 : 1, my ? 15 : 7); }); return l[0] === l[1] ? -1 : l[0] < l[1] ? 0 : 1; };
  // ⏩ 只有电脑在打的那一桌：不看了，直接算完（一次算一点点，画面不会卡住）
  function tqcSkipRun(C, m, g0) {
    const X = tqc, mid = m.id; let k = X.skip[mid]; if (typeof k !== 'object' || k.seed !== g0.seed) k = X.skip[mid] = { seed: g0.seed, g: JSON.parse(JSON.stringify(g0)), c: 0 };
    const t0 = performance.now(), T2 = tqT(g0.kind); while (k.g.ph === 'play' && performance.now() - t0 < 24) { const sh = tqBotShot(T2, k.g, C.o.lv, Math.random); if (!sh || k.c++ > 300) { tqForce(T2, k.g, 'quit', Math.random() < 0.5 ? 0 : 1); break; } sh.by = tqShooter(k.g); k.g = tqPlay(T2, k.g, sh).g; }
    if (k.g.ph !== 'over') return; const g = k.g; g.shot = null; X.skip[mid] = 1;
    tqcAct(st => { const D = st.g, G = D && D.cup && D.tb[mid]; if (!G || G.seed !== g.seed || G.ph !== 'play') return false; D.tb[mid] = g; tqcOver(st, mid); });
  }

  // ── 小球台：别桌现在的球（会滚）──
  const TQC_MW = 200, TQC_MH = 108; // 小球台图的大小（再用 CSS 缩）
  function tqcMinis(t) {
    const C = tqcG(), X = tqc; if (!C || !X) return; const els = $$('canvas[data-tqcm]'); if (!els.length || t - (X.mt || 0) < 30) return; const dt = Math.min(0.12, (t - (X.mt || t)) / 1000); X.mt = t;
    const by = {}; els.forEach(e => (by[e.dataset.tqcm] = by[e.dataset.tqcm] || []).push(e));
    for (const mid in by) {
      const g = C.tb[mid]; if (!g) continue; let M = X.mini[mid]; const T = tqT(g.kind);
      if (!M || M.seed !== g.seed) M = X.mini[mid] = { seed: g.seed, n: g.n, lay: tqCopy(g.b), sim: null, d: 1 };
      if (M.n !== g.n) { const sh = g.shot; if (sh && !window.__tqFast && g.n === sh.n + 1 && M.n === sh.n) { M.sim = tqSimNew(T, M.sim ? tqLayOf(M.sim.B) : M.lay.map((p, i) => (i === 0 ? [sh.cx, sh.cy] : p)), sh); M.acc = 0; } else { M.sim = null; M.lay = tqCopy(g.b); } M.to = tqCopy(g.b); M.n = g.n; M.d = 1; }
      if (M.sim) { M.acc += dt; let k = Math.min(30, Math.floor(M.acc / TQ.DT)); M.acc -= k * TQ.DT; while (k-- > 0 && !M.sim.done) { tqStep(M.sim); M.sim.snd.length = 0; } M.d = 1; if (M.sim.done) { M.sim = null; M.lay = M.to; } }
      const lay = M.d ? (M.sim ? tqLayOf(M.sim.B) : M.lay) : null;
      for (const cv of by[mid]) { if (!M.d && cv._t) continue; cv._t = 1; tqcMiniDraw(cv, T, lay || (M.sim ? tqLayOf(M.sim.B) : M.lay)); }
      M.d = 0;
    }
  }
  const tqcBg = {};
  function tqcMiniDraw(cv, T, lay) {
    if (cv.width !== TQC_MW) { cv.width = TQC_MW; cv.height = TQC_MH; } const m = 9, k = (TQC_MW - 2 * m) / T.L, r = Math.max(3, T.R * k * 1.3), c = cv.getContext('2d');
    let bg = tqcBg[T.kind]; if (!bg) { bg = tqcBg[T.kind] = document.createElement('canvas'); bg.width = TQC_MW; bg.height = TQC_MH; const b = bg.getContext('2d'), w = T.W * k, y = (TQC_MH - w) / 2; b.fillStyle = '#2a1b11'; b.beginPath(); b.roundRect ? b.roundRect(0, 0, TQC_MW, TQC_MH, 10) : b.rect(0, 0, TQC_MW, TQC_MH); b.fill();
      const gr = b.createRadialGradient(TQC_MW / 2, TQC_MH / 2, 8, TQC_MW / 2, TQC_MH / 2, TQC_MW * 0.6); gr.addColorStop(0, T.sn ? '#1b9a54' : '#168a70'); gr.addColorStop(1, T.sn ? '#0e6a36' : '#0c5a48'); b.fillStyle = gr; b.fillRect(m, y, TQC_MW - 2 * m, w);
      b.strokeStyle = 'rgba(255,255,255,.2)'; b.lineWidth = 1; b.beginPath(); b.moveTo(m + T.bx * k, y); b.lineTo(m + T.bx * k, y + w); b.stroke(); b.fillStyle = '#060504'; for (const p of T.pk) { b.beginPath(); b.arc(m + Math.max(0, Math.min(T.L, p.x)) * k, y + Math.max(0, Math.min(T.W, p.y)) * k, 5, 0, 6.2832); b.fill(); } }
    c.drawImage(bg, 0, 0); const y0 = (TQC_MH - T.W * k) / 2;
    for (let i = lay.length - 1; i >= 0; i--) { const p = lay[i]; if (!p) continue; const x = m + p[0] * k, y = y0 + p[1] * k; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(x + 0.8, y + 1, r, 0, 6.2832); c.fill(); c.fillStyle = tqColor(T, i); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); if (!T.sn && i > 8) { c.fillStyle = '#f4f1e6'; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); c.fillStyle = tqColor(T, i); c.fillRect(x - r * 0.88, y - r * 0.48, r * 1.76, r * 0.96); } c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, 6.2832); c.fill(); }
  }

  // ── 会一直变的字：直接改，不重画整页 ──
  const tqcSet = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
  function tqcScore(C, m, i) { // 现在这一桌的分：斯诺克 = 分数，8 球 = 打进几颗；几局几胜就先写局数
    const g = C.tb[m.id]; if (m.ph === 'wait') return ''; const bo = trnBo(C.T, m) > 1; if (m.ph === 'done') return bo ? m.fr[i] : m.wo ? (m.w === i ? '胜' : '弃') : m.pt[i]; if (!g) return ''; let s = 0; if (g.kind === 'snooker') s = g.sc[i]; else { const my = tqMine8(g, i); s = my < 0 ? 0 : 7 - tqLeft(g.b, my ? 9 : 1, my ? 15 : 7); } return bo ? `${m.fr[i]}<small>(${s})</small>` : s;
  }
  function tqcPaint(C, now) {
    const X = tqc, T = C.T, live = T.ms.filter(m => m.ph === 'play' && C.tb[m.id]);
    const strip = $('#tqcStrip');
    if (strip) { const vm = trnM(T, X.view), list = live.slice(); if (vm && !list.includes(vm) && C.tb[vm.id]) list.unshift(vm); const mine = tqcMy(C); list.sort((a, b) => (b === mine) - (a === mine)); const k = list.map(m => m.id).join() + '|' + X.view + '|' + (mine ? mine.id : '');
      if (strip._k !== k) { strip._k = k; strip.innerHTML = `<button class="tqc-map" data-tqcgo="board"><b>🏆</b>赛程</button>` + list.map(m => `<button class="tqc-chip ${m.id === X.view ? 'on' : ''}" data-tqcv="${m.id}"><canvas data-tqcm="${m.id}"></canvas><span data-tqcs="${m.id}"></span></button>`).join(''); }
      $$('#tqcStrip [data-tqcs]').forEach(e => { const m = trnM(T, e.dataset.tqcs), g = C.tb[m.id]; tqcSet(e, (m === mine ? '<em>我的桌</em>' : '') + [0, 1].map(i => `<b class="${m.ph === 'play' && g && g.ph === 'play' && g.turn === i ? 't' : ''}">${esc(tqcName(m.p[i]))}<i>${tqcScore(C, m, i)}</i></b>`).join('')); }); }
    $$('.tqc-live [data-tqcs2]').forEach(e => { const [mid, i] = e.dataset.tqcs2.split(':'), m = trnM(T, mid); tqcSet(e, String(tqcScore(C, m, +i))); });
    $$('.tqc-live [data-tqct]').forEach(e => { const g = C.tb[e.dataset.tqct]; if (g) tqcSet(e, g.ph === 'play' ? `轮到 ${esc(tqcName(tqShooter(g)))}` : '这一局打完了'); });
    const cd = $('#tqcCd'); if (cd) { const mid = cd.dataset.m, at = X.rdy[mid], s = at ? Math.max(0, Math.ceil((tqcT('GAP') - (now - at)) / 1000)) : -1; tqcSet(cd, s < 0 ? '' : s ? `${s} 秒后开始` : '马上开始…'); }
    const clk = $('#tqcClk'); { const g = C.tb[X.view], m = trnM(T, X.view); if (clk) { let h = ''; if (g && m && m.ph === 'play' && g.ph === 'play' && C.o.lim && m.st !== 'f') { const s = Math.max(0, Math.round(C.o.lim * 60 - tqcEl(g) / 1000)); h = s ? `剩 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '时间到'; } else if (m && trnBo(T, m) > 1) h = `第 ${m.fr[0] + m.fr[1] + (g && g.ph === 'over' ? 0 : 1)} 局 · ${m.fr[0]} : ${m.fr[1]}`; tqcSet(clk, h); } }
    const off = $('#tqcOff'); { const m = trnM(T, X.view); let h = ''; for (const x of live) for (const id of x.p) { const t = tqcGone(id, now); if (x === m && t > 1200 && t < 1e8) h = `📵 ${esc(tqcName(id))} 断线了，再等 ${Math.max(0, Math.ceil((tqcT('AWAY') - t) / 1000))} 秒`; } if (off) { tqcSet(off, h); off.classList.toggle('on', !!h); } }
    // 「你下一场」：正在看别桌的时候提醒；轮到我出杆 → 带我回去
    const mm = tqcMy(C); if (mm) { const g = C.tb[mm.id], k = g.seed + ':' + g.n; if (g.ph === 'play' && tqShooter(g) === me.id && X.turn !== k) { X.turn = k; if (X.tab !== 'table' || X.view !== mm.id) { fx.toast('🎱 轮到你了'); sfx.ok(); fx.vib(40); tqcGo('table', mm.id); } } }
    const vs = $('#tqcVs'); if (vs) { const g = C.tb[X.view], m = trnM(T, X.view); if (g && m && g.n === 0 && g.ph === 'play' && X.vs !== g.seed) { X.vs = g.seed; vs.innerHTML = `<small>${trnName(T, m)}${trnBo(T, m) > 1 ? ` · 第 ${m.fr[0] + m.fr[1] + 1} 局` : ''}</small><div>${[0, 1].map(i => `<span>${avatar(m.p[i], 'lg')}<b>${esc(tqcName(m.p[i]))}</b></span>`).join('<i>VS</i>')}</div>`; vs.classList.remove('go'); void vs.offsetWidth; vs.classList.add('go'); if (m.p.includes(me.id)) sfx.go(); } }
  }

  // ── 抽签动画：每一格跳名字，一格一格停下来 ──
  const tqcOrder = T => T.seats.map((_, i) => i).filter(i => !T.own[T.seats[i]]); // 要抽的位置（自己选的先亮）
  const tqcDrawMs = C => tqcT('DRAW') + tqcOrder(C.T).length * tqcT('ONE') + tqcT('HOLD');
  const tqcSlotIn = (T, i) => { const id = T.seats[i]; return `${avatar(id, 'sm')}<b>${esc(tqcName(id))}</b>${T.own[id] ? '<em>自己选</em>' : ''}`; };
  const tqcSlot = (T, i, open) => `<div class="tqc-sl ${open ? 'in' : ''} ${open && T.seats[i] === me.id ? 'me' : ''}" data-tqcd="${i}">${open ? tqcSlotIn(T, i) : '<i>?</i><b class="roll"></b>'}</div>`;
  const tqcDrawnN = now => clamp(Math.floor((now - tqc.drawAt - tqcT('DRAW')) / Math.max(1, tqcT('ONE'))) + 1, 0, 99);
  function tqcDrawTick(C, now) {
    const X = tqc, T = C.T, ord = tqcOrder(T), n = Math.min(ord.length, tqcDrawnN(now)); if (!$('#tqcDraw')) return;
    ord.forEach((i, k) => { const el = $(`#tqcDraw [data-tqcd="${i}"]`); if (!el || el.classList.contains('in')) return;
      if (k < n) { el.innerHTML = tqcSlotIn(T, i); el.classList.add('in', 'pop'); if (T.seats[i] === me.id) { el.classList.add('me'); fx.vib(30); } }
      else { const b = el.querySelector('.roll'), left = ord.slice(n).map(j => T.seats[j]); if (b) b.textContent = tqcName(left[Math.floor(Math.random() * left.length)]); } });
    if (n !== X.drawn) { X.drawn = n; if (n) (n >= ord.length ? sfx.win : sfx.pop)(); const t = $('#tqcDrawT'); if (n >= ord.length && t) t.textContent = '对阵出来了！'; }
  }

  // ── 赛程页 ──
  const tqcSrc = (T, m, i) => (m.p[i] != null ? esc(tqcName(m.p[i])) : m.bye ? '轮空' : trnFrom(T, m.src && m.src[i]));
  function tqcBox(C, m) { const T = C.T, me1 = m.p.includes(me.id);
    return `<div class="tqc-bx st-${m.st} x-${m.ph} ${me1 ? 'me' : ''}" ${m.ph === 'play' ? `data-tqcv="${m.id}"` : ''}><h6>${m.st === 'f' ? '🏆 决赛' : trnName(T, m)}${m.ph === 'play' ? '<em>正在打</em>' : ''}</h6>${(m.bye ? [0] : [0, 1]).map(i => `<div class="${m.ph === 'done' ? (m.w === i ? 'w' : 'l') : ''} ${m.p[i] == null ? 'tbd' : ''}">${m.p[i] != null ? avatar(m.p[i], 'xs') : '<i class="tqc-q">?</i>'}<span>${tqcSrc(T, m, i)}</span><b>${m.ph === 'done' && !m.bye ? tqcScore(C, m, i) : ''}</b></div>`).join('')}${m.bye ? '<div class="tbd"><span>轮空</span></div>' : ''}</div>`; }
  function tqcTree(C) { const T = C.T, node = m => { const kids = (m.src || []).filter(s => s.m).map(s => trnM(T, s.m)); return `<div class="tqc-n">${tqcBox(C, m)}${kids.length ? `<div class="tqc-k">${kids.map(node).join('')}</div>` : ''}</div>`; };
    return `<section class="tqc-tree">${node(trnM(T, 'F'))}</section>`; }
  function tqcGroups(C) { const T = C.T; if (!T.gr) return ''; const sn = C.kind === 'snooker';
    return `<section class="tqc-tabs n${T.gr.length}">${T.gr.map((g, gi) => { const rows = trnTable(T, gi), any = rows.some(r => r.n), ms = T.ms.filter(m => m.gi === gi);
      return `<div class="tqc-gp g${gi}"><h6>${T.gr.length > 1 ? TRN_GN[gi] : '小联赛'}<small>前两名${T.gr.length > 1 ? '进四强' : '进决赛'}</small></h6><div class="tqc-tr hd"><i></i><span></span><u>胜</u><u>负</u><u>${sn ? '净分' : '净球'}</u></div>${rows.map((r, i) => `<div class="tqc-tr ${any && i < 2 ? 'q' : ''} ${r.id === me.id ? 'me' : ''}"><i>${i + 1}</i><span>${avatar(r.id, 'xs')}<b>${esc(tqcName(r.id))}</b></span><u>${r.w}</u><u>${r.l}</u><u>${r.pf - r.pa > 0 ? '+' : ''}${r.pf - r.pa}</u></div>`).join('')}
<div class="tqc-fx">${ms.map(m => `<div class="x-${m.ph} ${m.p.includes(me.id) ? 'me' : ''}" ${m.ph === 'play' ? `data-tqcv="${m.id}"` : ''}><span class="${m.w === 0 ? 'w' : ''}">${esc(tqcName(m.p[0]))}</span><b>${m.ph === 'done' ? `${tqcScore(C, m, 0)} : ${tqcScore(C, m, 1)}` : m.ph === 'play' ? '进行中' : '—'}</b><span class="${m.w === 1 ? 'w' : ''}">${esc(tqcName(m.p[1]))}</span></div>`).join('')}</div></div>`; }).join('')}</section>`; }
  function tqcBanner(C) { // 你现在怎样、下一场对谁
    const T = C.T, s = trnState(T, me.id), x = trnNext(T, me.id), vs = opp => `<div class="tqc-duel"><span>${avatar(me.id, 'lg')}<b>${esc(tqcName(me.id))}</b></span><i>VS</i><span>${opp ? avatar(opp, 'lg') : '<i class="tqc-q lg">?</i>'}<b>${opp ? esc(tqcName(opp)) : '还不知道'}</b></span></div>`;
    if (s === 'play') return `<section class="tqc-ban hot"><small>${trnName(T, x.m)}</small><h4>你正在打</h4>${vs(x.opp)}<button class="btn gold" data-tqcv="${x.m.id}">回我的桌</button></section>`;
    if (s === 'next') { const rd = trnReady(T).includes(x.m), ob = x.opp && T.ms.find(m => m.ph === 'play' && m.p.includes(x.opp)); let sub = '';
      if (x.opp && rd) sub = `<p id="tqcCd" data-m="${x.m.id}"></p>`; else if (ob) sub = `<p>等 ${esc(tqcName(x.opp))} 打完上一场</p>`; else if (!x.opp) { const src = x.m.src[x.m.p[0] === me.id ? 1 : 0]; sub = `<p>等${src.m ? '另一场' : TRN_GN[src.g]}打完</p>`; }
      return `<section class="tqc-ban next"><small>${trnName(T, x.m)}${trnBo(T, x.m) > 1 ? ` · ${trnBo(T, x.m)} 战 ${trnNeed(T, x.m)} 胜` : ''}</small><h4>${x.opp ? `你下一场对 <b>${esc(tqcName(x.opp))}</b>` : '你晋级了！'}</h4>${vs(x.opp)}${sub}</section>`; }
    const rows = T.gr ? T.gr.findIndex(g => g.includes(me.id)) : -1, pos = rows >= 0 ? trnTable(T, rows).findIndex(r => r.id === me.id) + 1 : 0;
    if (s === 'wait') return `<section class="tqc-ban"><small>小组赛</small><h4>你打完了，现在小组第 ${pos}</h4><p>等同组的人打完，前两名晋级</p></section>`;
    if (s === 'out') { const L = T.ms.filter(m => m.ph === 'done' && m.p.includes(me.id) && m.st !== 'g').pop(); return `<section class="tqc-ban out"><small>${L ? `${TRN_ST[L.st]}止步` : `小组第 ${pos}`}</small><h4>你的比赛结束了</h4><p>可以看别人打，按表情给他们打气</p></section>`; }
    return `<section class="tqc-ban"><h4>👀 你在旁边看</h4><p>点一桌就可以看他们打</p></section>`;
  }
  function tqcLive(C) { const T = C.T, live = T.ms.filter(m => m.ph === 'play' && C.tb[m.id]), boss = tqcBoss() === me.id; if (!live.length) return '';
    return `<section class="tqc-sec"><h5>正在打 · 点进去看</h5><div class="tqc-lv n${Math.min(live.length, 4)}">${live.map(m => `<div class="tqc-live ${m.p.includes(me.id) ? 'me' : ''}" data-tqcv="${m.id}"><h6>${trnName(T, m)}</h6><canvas data-tqcm="${m.id}"></canvas>${[0, 1].map(i => `<div class="r">${avatar(m.p[i], 'xs')}<span>${esc(tqcName(m.p[i]))}</span><b data-tqcs2="${m.id}:${i}"></b></div>`).join('')}<small data-tqct="${m.id}"></small>${boss && tqcBots(m) ? `<button class="tqc-ff" data-tqcskip="${m.id}">⏩ 直接看结果</button>` : ''}</div>`).join('')}</div></section>`; }
  function tqcBoard(C) { const T = C.T, ko = !T.gr || T.gr.every((_, i) => trnGDone(T, i)), rd = trnReady(T), a = tqcTree(C), b = tqcGroups(C);
    const other = rd.filter(m => !m.p.includes(me.id)); // 接下来别人的场次
    return `<div class="tqc-l">${tqcBanner(C)}${tqcLive(C)}${other.length ? `<section class="tqc-sec"><h5>接下来</h5>${other.map(m => `<div class="tqc-nx">${avatar(m.p[0], 'xs')}<span>${esc(tqcName(m.p[0]))}</span><i>${trnName(T, m)}</i><span>${esc(tqcName(m.p[1]))}</span>${avatar(m.p[1], 'xs')}</div>`).join('')}</section>` : ''}${tqcBoss() === me.id && rd.length && C.ph === 'play' ? '<button class="btn ghost" data-tqcnow="1">⏩ 不等了，马上开始下一场</button>' : ''}</div><div class="tqc-r">${ko ? a + b : b + a}</div>`; }
  function tqcChamp(C) { const T = C.T, rk = trnRank(T), F = trnM(T, 'F'), w = rk[0].id, boss = tqcBoss() === me.id, thirds = rk.filter(x => x.r === 3);
    return `<div class="tqc-l"><section class="tqc-win"><div class="ray"></div><small>${C.kind === 'snooker' ? '🔴 斯诺克' : '🎱 8 球'} 冠军</small><div class="cupi">🏆</div><div class="wn">${avatar(w, 'lg')}</div><h2>${esc(tqcName(w))}</h2><p>决赛 ${F.wo ? '对方弃权' : `${tqcScore(C, F, F.w)} : ${tqcScore(C, F, 1 - F.w)}`}${w === me.id ? ' · 恭喜你！' : ''}</p></section>
<section class="tqc-pod"><div class="p2"><i>🥈</i>${avatar(rk[1].id)}<b>${esc(tqcName(rk[1].id))}</b></div>${thirds.map(x => `<div class="p3"><i>🥉</i>${avatar(x.id)}<b>${esc(tqcName(x.id))}</b></div>`).join('')}</section>
${boss ? '<div class="tqc-end"><button class="btn gold big" id="tqcAgain">再来一场比赛</button><button class="btn" id="tqcLobby">回大厅</button></div>' : `<div class="wait">等房主 ${esc(tqcName(S.hostId))} 开下一场</div>`}</div><div class="tqc-r">${tqcTree(C)}${tqcGroups(C)}</div>`; }

  // ── 画面：抽签 / 一桌 / 赛程 / 冠军 ──
  function tqcRender(V) {
    let C = V.g; const fresh = !tqc || tqc.seed !== C.seed; if (fresh) C = tqcBack(C); const X = tqcSetup(C), T = C.T, meta = GAMES[C.kind];
    const mm = tqcMy(C); if (mm) { const k = mm.id + ':' + C.tb[mm.id].seed; if (X.mine !== k) { X.mine = k; X.tab = 'table'; X.view = mm.id; } } // 我的场次开了：带我过去
    if (X.tab === 'table' && !C.tb[X.view]) X.tab = 'board';
    if (C.ph === 'draw') { tqStop(); const P0 = trnPlan(T.n, T.fmt), all = tqcDrawnN(performance.now()), ord = tqcOrder(T);
      return { html: `<div class="cv tqc-page draw" id="tqcDraw"><div class="tqc-dh"><div class="cupi">🏆</div><h2>${meta.name}比赛</h2><p>${tqcFmtName(T.n, T.fmt)} · ${T.n} 个人</p><b id="tqcDrawT">${ord.length ? '抽签中…' : '对阵出来了！'}</b></div>${tqcSeats(P0, i => tqcSlot(T, i, !!T.own[T.seats[i]]))}</div>`, bind() { if (all) tqcDrawTick(C, performance.now()); } }; }
    if (X.tab === 'table') { const g = C.tb[X.view], s = tqSetup(g), sh = s.shown || g, m = trnM(T, X.view); let end = '';
      if (sh.ph === 'over' && sh.seed === g.seed) { const w = m.p[sh.win], done = m.ph === 'done', up = m.st === 'g' ? '小组赛 +1 胜' : m.st === 'q' ? '进四强！' : m.st === 's' ? '进决赛！' : '拿下冠军！', bo = trnBo(T, m) > 1, p = tqcPts(sh);
        end = `<div class="tqc-res"><small>${trnName(T, m)}</small>${avatar(w, 'lg')}<h3>${esc(tqcName(w))} ${done ? '赢了' : '赢这一局'}</h3><div class="sc">${bo ? `${m.fr[0]} : ${m.fr[1]}` : m.wo ? '对方弃权' : `${p[0]} : ${p[1]}`}</div><p>${tqText(sh, sh.msg)}</p><b>${done ? up : '下一局马上开始'}</b></div>`; }
      return { html: `<div class="cv cup" id="tqCv" data-s="${g.seed}">${TQ_HUD}${TQ_CTL}<div class="tqc-strip" id="tqcStrip"></div><div class="tqc-clk" id="tqcClk"></div><div class="tqc-off" id="tqcOff"></div><div class="tqc-emo">${TQC_EMO.map(e => `<button data-tqcemo="${e}">${e}</button>`).join('')}</div><div class="tqc-vs" id="tqcVs"></div>${end}</div>`,
        bind() { const box = $('#tqCv'); if (box && tq) { box.insertBefore(tq.cv, box.firstChild); tq.M = null; tq.dirty = 1; } tqBindDom(); tqHud(); tqcPaint(C, performance.now()); } }; }
    tqStop(); const over = C.ph === 'over';
    if (over && !X.champ) { X.champ = 1; X.sy = 0; if (!fresh) { const w = trnRank(T)[0].id; sfx.big(); fx.confetti(); if (w === me.id) setTimeout(() => fx.confetti(), 900); } }
    return { html: `<div class="cv tqc-page ${over ? 'champ' : 'board'}" id="tqcPage">${over ? tqcChamp(C) : tqcBoard(C)}</div>`, bind() { const p = $('#tqcPage'); if (p) { p.scrollTop = X.sy; p.onscroll = () => { X.sy = p.scrollTop; }; } on('tqcAgain', async () => { if (gopt(S, S.game).pair === 'self' && rdyNeed(S).length > 1) { await lobby.toLobby(); setTimeout(() => lobby.ready(), 500); } else lobby.start(); }); on('tqcLobby', lobby.toLobby); tqcPaint(C, performance.now()); } };
  }
  (() => { const s = document.createElement('style'); s.textContent = `
.tqc-sum{display:flex;flex-direction:column;gap:3px;margin:10px 0 2px;padding:10px 13px;border-radius:13px;background:linear-gradient(120deg,rgba(255,207,61,.16),rgba(255,207,61,.04));border:1px solid var(--hair2)}
.tqc-sum b{font:900 16px var(--fd);color:var(--gold2)}.tqc-sum span{font-size:13px;line-height:1.5;color:var(--ink)}.tqc-sum.rdy{margin-top:12px}
.tqc-gs{display:grid;gap:9px}.tqc-gs.n2{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.tqc-gp{--gc2:#e0b45c;min-width:0;padding:9px;border-radius:16px;background:linear-gradient(180deg,color-mix(in srgb,var(--gc2) 16%,#152249),#142045 60%);border:1px solid color-mix(in srgb,var(--gc2) 34%,transparent);box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
.tqc-gp.g1{--gc2:#5fb7ec}
.tqc-gp h6,.tqc-pr h6{display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin:0 2px 7px;font:900 15px var(--fd);color:var(--gc2,var(--gold2));letter-spacing:.04em}
.tqc-gp h6 small{font:600 10.5px var(--fb);color:var(--mute);letter-spacing:0}
.tqc-ps{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px}
.tqc-pr{min-width:0;padding:9px;border-radius:16px;background:linear-gradient(180deg,#1b2b57,#142147);border:1px solid var(--hair2)}
.tqc-vsi{display:block;text-align:center;font:900 11px var(--fd);color:var(--dim);margin:-2px 0 4px}
.tqc-bye{height:42px;border-radius:12px;border:1px dashed var(--hair2);display:grid;place-items:center;font-size:12px;color:var(--mute)}
.tqc-sl{position:relative;display:flex;align-items:center;gap:8px;width:100%;height:42px;box-sizing:border-box;margin-bottom:6px;padding:0 9px;border-radius:12px;border:1px solid var(--hair);background:rgba(16,27,61,.55);color:var(--ink);font:inherit;text-align:left;overflow:hidden}
.tqc-gp .tqc-sl:last-child,.tqc-pr .tqc-sl:last-child{margin-bottom:0}
.tqc-sl b{min-width:0;flex:1;font:700 14px var(--fb);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tqc-sl>i{width:24px;height:24px;flex:none;border-radius:50%;display:grid;place-items:center;font:900 13px var(--fd);color:var(--gold);background:rgba(255,207,61,.12);box-shadow:inset 0 0 0 1px rgba(255,207,61,.35)}
.tqc-sl em{font:700 9.5px var(--fb);color:var(--gold2);opacity:.8}
.tqc-sl .roll{color:var(--mute);filter:blur(.6px);opacity:.75}
button.tqc-sl:not(.full){border-style:dashed;border-color:var(--hair2)}button.tqc-sl:not(.full) b{color:var(--mute);font-weight:600}
.tqc-sl.me{border-color:var(--gold);background:rgba(255,207,61,.17)}.tqc-sl.me b{color:var(--gold2)}
.tqc-sl.sel,.tqc-free .sel{box-shadow:0 0 0 2px #5fb7ec}
.tqc-sl.pop{animation:tqcPop .42s cubic-bezier(.2,1.6,.4,1)}
@keyframes tqcPop{0%{transform:scale(.8);background:rgba(255,224,138,.6)}100%{transform:none}}
.tqc-free{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:9px;font-size:12px;color:var(--mute)}
.tqc-free button{display:inline-flex;align-items:center;gap:4px;padding:5px 11px 5px 5px;border-radius:99px;border:1px solid var(--hair2);background:var(--panel2);color:var(--ink);font:600 13px var(--fb)}
.tqc-page{overflow:auto!important;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding:10px calc(12px + env(safe-area-inset-right)) calc(18px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));background:radial-gradient(90% 46% at 50% 0,rgba(255,207,61,.17),transparent 70%),radial-gradient(120% 70% at 50% 110%,rgba(18,122,99,.24),transparent 70%),#101b3c!important}
.tqc-page section{margin:0 0 12px}
.tqc-page h5{margin:0 2px 7px;font:700 12.5px var(--fb);color:var(--mute);letter-spacing:.05em}
.tqc-dh{text-align:center;padding:12px 0 16px}.tqc-dh .cupi{font-size:48px;line-height:1;filter:drop-shadow(0 8px 18px rgba(255,207,61,.45))}
.tqc-dh h2{margin:6px 0 0;font:900 28px var(--fd);color:var(--gold2);letter-spacing:.06em}.tqc-dh p{margin:3px 0 0;font-size:13px;color:var(--mute)}
.tqc-dh>b{display:inline-block;margin-top:11px;padding:6px 18px;border-radius:99px;background:rgba(255,207,61,.14);border:1px solid rgba(255,207,61,.4);font:800 14px var(--fb);color:var(--gold2)}
.tqc-ban{position:relative;text-align:center;padding:12px 12px 13px;border-radius:20px;border:1px solid var(--hair2);background:linear-gradient(180deg,#1a2954,#142045);box-shadow:0 14px 30px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.06)}
.tqc-ban.next,.tqc-ban.hot{border-color:rgba(255,207,61,.6);background:radial-gradient(90% 120% at 50% 0,rgba(255,207,61,.24),transparent 75%),#152248}
.tqc-ban small{font:700 12px var(--fb);color:var(--gold);letter-spacing:.06em}
.tqc-ban h4{margin:3px 0 0;font:900 19px var(--fd);color:var(--ink);letter-spacing:.02em}.tqc-ban h4 b{color:var(--gold2)}
.tqc-ban p{margin:7px 0 0;font-size:13px;color:var(--mute)}.tqc-ban #tqcCd{font-weight:800;color:var(--gold2)}
.tqc-ban .btn{margin-top:11px;padding:10px}
.tqc-duel{display:flex;align-items:center;justify-content:center;gap:20px;margin-top:11px}
.tqc-duel>span{width:104px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px}.tqc-duel span b{max-width:100%;font:700 13px var(--fb);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tqc-duel>i{font:900 22px var(--fd);color:var(--gold);font-style:italic}
.tqc-q{width:20px;height:20px;flex:none;border-radius:50%;display:inline-grid;place-items:center;font:800 11px var(--fb);color:var(--dim);background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px var(--hair2)}.tqc-q.lg{width:46px;height:46px;font-size:20px}
.tqc-lv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px}.tqc-lv.n1{grid-template-columns:minmax(0,1fr)}
.tqc-live{position:relative;min-width:0;padding:8px;border-radius:16px;border:1px solid var(--hair2);background:linear-gradient(180deg,#1a2853,#142045);box-shadow:0 8px 20px rgba(0,0,0,.3);cursor:pointer}
.tqc-live:active{transform:scale(.98)}.tqc-live.me{border-color:var(--gold)}
.tqc-live h6{margin:0 1px 5px;font:700 11px var(--fb);color:var(--gold);white-space:nowrap}.tqc-live h6::before{content:'';display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:#e2574a;vertical-align:1px;animation:tqcLive 1.4s infinite}
@keyframes tqcLive{50%{opacity:.25}}
.tqc-page .tqc-live canvas{position:static!important;inset:auto;width:100%!important;height:auto!important;aspect-ratio:200/108;border-radius:8px;touch-action:auto;pointer-events:none;display:block;margin-bottom:5px}
.tqc-live .r{display:flex;align-items:center;gap:5px;height:23px;font-size:13px}.tqc-live .r span:not(.av){flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}.tqc-live .r b{font:900 15px var(--fd);color:var(--gold2)}.tqc-live .r b small{font-size:11px;color:var(--mute);margin-left:2px}
.tqc-live>small{display:block;margin-top:2px;font-size:11px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tqc-ff{width:100%;margin-top:6px;height:32px;border-radius:10px;border:1px solid var(--hair2);background:rgba(255,207,61,.12);color:var(--gold2);font:700 12px var(--fb)}
.tqc-nx{display:flex;align-items:center;gap:7px;height:38px;padding:0 10px;margin-bottom:5px;border-radius:12px;background:rgba(255,255,255,.035);border:1px solid var(--hair);font-size:13px;font-weight:600}
.tqc-nx span:not(.av){flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tqc-nx span:not(.av):nth-of-type(3),.tqc-nx i+span{text-align:right}.tqc-nx i{font:600 10.5px var(--fb);color:var(--mute);white-space:nowrap}
.tqc-tabs{display:grid;gap:9px}.tqc-tabs.n2{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.tqc-tr{display:grid;grid-template-columns:14px minmax(0,1fr) 16px 16px 28px;align-items:center;gap:2px;height:27px;padding:0 4px;border-radius:8px;font-size:12.5px;font-variant-numeric:tabular-nums}
.tqc-tr.hd{height:16px}.tqc-tr.hd u{font-size:10px;color:var(--dim)}
.tqc-tr i{font:800 11px var(--fb);color:var(--dim)}.tqc-tr span:not(.av){min-width:0;display:flex;align-items:center;gap:3px}.tqc-tr span b{min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tqc-tr u{text-decoration:none;text-align:right;color:var(--mute)}.tqc-tr u:nth-of-type(1){color:var(--ink);font-weight:800}
.tqc-tr.q i{color:var(--gc2)}.tqc-tr.q{background:color-mix(in srgb,var(--gc2) 11%,transparent)}.tqc-tr.me b{color:var(--gold2)}.tqc-tr+.tqc-tr{margin-top:2px}
.tqc-fx{margin-top:8px;padding-top:7px;border-top:1px solid var(--hair)}
.tqc-fx>div{display:grid;grid-template-columns:minmax(0,1fr) 48px minmax(0,1fr);align-items:center;height:22px;font-size:11.5px;color:var(--mute)}.tqc-fx span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tqc-fx span:first-child{text-align:right}.tqc-fx b{text-align:center;font:700 11.5px var(--fb);color:var(--dim)}
.tqc-fx .x-done b{color:var(--ink)}.tqc-fx .w{color:var(--gold2);font-weight:700}.tqc-fx .x-play b{color:#ff9d8f}.tqc-fx .x-play{cursor:pointer}
.tqc-tree{padding:4px 0 2px}
.tqc-n{display:flex;flex-direction:column;align-items:center;min-width:0;width:100%}
.tqc-k{position:relative;display:flex;width:100%;margin-top:11px;padding-top:11px}
.tqc-k::before{content:'';position:absolute;left:50%;top:-11px;height:11px;border-left:1.5px solid rgba(255,207,61,.45)}
.tqc-k>.tqc-n{position:relative;flex:1 1 0;padding:0 3px;box-sizing:border-box}
.tqc-k>.tqc-n::before{content:'';position:absolute;top:-11px;height:11px;left:50%;border-left:1.5px solid rgba(255,207,61,.45)}
.tqc-k>.tqc-n::after{content:'';position:absolute;top:-11px;border-top:1.5px solid rgba(255,207,61,.45);left:50%;right:0}.tqc-k>.tqc-n:last-child::after{left:0;right:50%}
.tqc-bx{width:100%;max-width:178px;box-sizing:border-box;padding:6px 7px;border-radius:13px;border:1px solid var(--hair2);background:linear-gradient(180deg,#1b2b57,#142147);box-shadow:0 6px 16px rgba(0,0,0,.3)}
.tqc-bx.st-f{max-width:216px;padding:9px 11px;border-color:rgba(255,207,61,.65);background:radial-gradient(100% 120% at 50% 0,rgba(255,207,61,.26),transparent 80%),#16244b}
.tqc-bx.x-play{border-color:#d2675b;cursor:pointer}.tqc-bx.me{box-shadow:0 0 0 1.5px rgba(255,207,61,.6)}
.tqc-bx h6{display:flex;justify-content:space-between;margin:0 0 3px;font:700 10.5px var(--fb);color:var(--gold);white-space:nowrap}.tqc-bx.st-f h6{font:900 14px var(--fd);color:var(--gold2);margin-bottom:5px}.tqc-bx h6 em{font-style:normal;color:#ff9d8f}
.tqc-bx>div{display:flex;align-items:center;gap:4px;height:24px;font-size:12px}.tqc-bx.st-f>div{height:28px;font-size:14px}
.tqc-bx>div span:not(.av){flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}.tqc-bx>div b{font:900 13px var(--fd);color:var(--mute)}
.tqc-bx .w span:not(.av),.tqc-bx .w b{color:var(--gold2)}.tqc-bx .l{opacity:.5}.tqc-bx .tbd span{color:var(--dim)!important;font-weight:500!important;font-size:11px}
.tqc-win{position:relative;overflow:hidden;text-align:center;padding:16px 12px 16px;border-radius:24px;border:1px solid rgba(255,207,61,.6);background:radial-gradient(90% 80% at 50% 34%,rgba(255,224,138,.34),rgba(255,207,61,.07) 60%,transparent),#152147}
.tqc-win>*{position:relative}.tqc-win .ray{position:absolute;left:50%;top:44%;width:720px;height:720px;margin:-360px;background:repeating-conic-gradient(rgba(255,224,138,.13) 0 9deg,transparent 9deg 22deg);-webkit-mask:radial-gradient(circle,#000 10%,transparent 62%);mask:radial-gradient(circle,#000 10%,transparent 62%);animation:tqcRay 40s linear infinite}
@keyframes tqcRay{to{transform:rotate(360deg)}}
.tqc-win small{font:800 13px var(--fb);color:var(--gold);letter-spacing:.1em}.tqc-win .cupi{font-size:44px;line-height:1;margin:7px 0 -7px;z-index:2;filter:drop-shadow(0 5px 12px rgba(0,0,0,.6))}
.tqc-win .wn .av{width:104px;height:104px;font-size:60px;box-shadow:0 0 0 4px var(--gold2),0 0 0 9px rgba(255,207,61,.25),0 16px 40px rgba(0,0,0,.55)}
.tqc-win h2{margin:13px 0 0;font:900 30px var(--fd);color:var(--gold2)}.tqc-win p{margin:2px 0 0;font-size:14px;color:var(--ink)}
.tqc-pod{display:flex;justify-content:center;gap:9px}.tqc-pod>div{flex:1 1 0;max-width:130px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:9px 5px;border-radius:15px;background:rgba(255,255,255,.04);border:1px solid var(--hair)}.tqc-pod .p2{border-color:rgba(220,226,235,.35)}.tqc-pod i{font-style:normal;font-size:17px;line-height:1}.tqc-pod b{max-width:100%;font:700 13px var(--fb);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tqc-end{margin-bottom:14px}
#tqCv.cup .tq-pow,#tqCv.cup .tq-fine{top:142px}
.tqc-strip{position:absolute;left:0;right:0;top:94px;height:44px;z-index:3;display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;padding:0 calc(6px + env(safe-area-inset-right)) 0 calc(6px + env(safe-area-inset-left));scrollbar-width:none}.tqc-strip::-webkit-scrollbar{display:none}
.tqc-map{flex:none;width:46px;height:44px;padding:0;border-radius:12px;border:1px solid rgba(255,207,61,.5);background:linear-gradient(180deg,#30240f,#16244b);color:var(--gold2);font:700 10.5px/1.1 var(--fb)}.tqc-map b{display:block;font-size:17px;line-height:1.15}
.tqc-chip{flex:1 0 126px;max-width:200px;height:44px;box-sizing:border-box;display:flex;align-items:center;gap:6px;padding:3px 7px 3px 3px;border-radius:12px;border:1px solid var(--hair2);background:rgba(24,38,79,.94);color:var(--ink);text-align:left;position:relative}
.tqc-chip.on{border-color:var(--gold);background:#1d2e5d}
.tqc-strip canvas{position:static!important;inset:auto;flex:none;width:62px!important;height:34px!important;border-radius:6px;pointer-events:none}
.tqc-chip span{flex:1;min-width:0;display:block;font-size:11px;line-height:15px}.tqc-chip span b{display:flex;gap:4px;justify-content:space-between;font-weight:600;color:var(--mute);white-space:nowrap;overflow:hidden}.tqc-chip span b.t{color:var(--ink)}.tqc-chip span b.t::before{content:'';flex:none;width:4px;height:4px;margin:5.5px 0 0 -1px;border-radius:50%;background:var(--gold2)}.tqc-chip span b i{margin-left:auto;font-style:normal;font-weight:800;color:var(--gold2)}.tqc-chip span b i small{font-weight:600;font-size:9.5px;color:var(--mute)}
.tqc-chip em{position:absolute;left:5px;top:-1px;padding:0 5px;border-radius:0 0 6px 6px;background:var(--gold);color:#1a1408;font:800 9px/13px var(--fb)}
.tqc-clk{position:absolute;left:50%;bottom:59px;transform:translateX(-50%);z-index:3;padding:1px 10px;border-radius:99px;background:rgba(17,28,63,.82);font:700 11px/16px var(--fb);color:var(--gold2);white-space:nowrap;pointer-events:none}.tqc-clk:empty{display:none}
.tqc-off{position:absolute;left:50%;top:150px;transform:translateX(-50%);z-index:5;display:none;padding:7px 14px;border-radius:99px;background:#3a1a14;border:1px solid #a5483c;color:#ffd0c8;font:700 13px var(--fb);white-space:nowrap}.tqc-off.on{display:block}
.tqc-emo{display:none}
#tqCv.cup:not(.play) .tq-tip,#tqCv.cup:not(.play) .tq-bar{display:none}
#tqCv.cup:not(.play) .tqc-emo{position:absolute;left:0;right:0;bottom:calc(5px + env(safe-area-inset-bottom));z-index:4;display:flex;justify-content:center;gap:9px}
.tqc-emo button{width:46px;height:44px;border-radius:14px;border:1px solid var(--hair2);background:rgba(26,41,84,.92);font-size:22px;line-height:1}.tqc-emo button:active{transform:scale(1.25)}
.tqc-vs{position:absolute;inset:0;z-index:7;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(16,27,61,.9) 28%,rgba(16,27,61,.9) 72%,transparent)}
.tqc-vs.go{display:flex;animation:tqcVs 2.3s both}@keyframes tqcVs{0%{opacity:0}10%,78%{opacity:1}100%{opacity:0;visibility:hidden}}
.tqc-vs small{font:800 15px var(--fb);color:var(--gold2);letter-spacing:.08em}
.tqc-vs div{display:flex;align-items:center;gap:22px}.tqc-vs div>span{width:112px;display:flex;flex-direction:column;align-items:center;gap:9px;animation:tqcL .45s cubic-bezier(.2,1.3,.4,1) both}.tqc-vs div>span:last-child{animation-name:tqcR}
@keyframes tqcL{0%{transform:translateX(-130px)}}@keyframes tqcR{0%{transform:translateX(130px)}}
.tqc-vs .av{width:74px;height:74px;font-size:42px}.tqc-vs b{max-width:112px;font:800 17px var(--fb);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tqc-vs i{font:900 italic 36px var(--fd);color:var(--gold2);text-shadow:0 3px 14px rgba(255,207,61,.5)}
.tqc-res{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:6;width:min(290px,82vw);box-sizing:border-box;padding:15px 16px 16px;border-radius:22px;text-align:center;background:radial-gradient(100% 80% at 50% 0,rgba(255,207,61,.3),transparent 75%),rgba(22,35,74,.96);border:1px solid rgba(255,207,61,.6);box-shadow:0 24px 60px rgba(0,0,0,.6);animation:tqcRes .4s cubic-bezier(.2,1.4,.4,1)}
@keyframes tqcRes{0%{transform:translate(-50%,-50%) scale(.75);opacity:0}}
.tqc-res small{display:block;margin-bottom:9px;font:700 12px var(--fb);color:var(--gold)}.tqc-res .av{width:64px;height:64px;font-size:36px;box-shadow:0 0 0 3px var(--gold2),0 10px 24px rgba(0,0,0,.5)}
.tqc-res h3{margin:9px 0 0;font:900 21px var(--fd);color:var(--gold2)}.tqc-res .sc{font:900 26px var(--fd);color:var(--ink)}.tqc-res p{margin:3px 0 9px;font-size:12px;line-height:1.45;color:var(--mute)}.tqc-res>b{display:inline-block;padding:5px 15px;border-radius:99px;background:var(--goldbg);color:#1d1508;font:800 13px var(--fb)}
@media (orientation:portrait){.tqc-bx.st-q .av{display:none}.tqc-bx.st-q{padding:6px}.tqc-bx.st-q h6 em{display:none}.tqc-page.draw{display:flex;flex-direction:column;justify-content:safe center;gap:8px;padding-bottom:9vh}.tqc-page.draw .cupi{font-size:64px}.tqc-page.draw h2{font-size:32px}.tqc-page.draw .tqc-sl{height:52px;margin-bottom:8px}.tqc-page.draw .tqc-sl b{font-size:15px}.tqc-page.draw .tqc-gp,.tqc-page.draw .tqc-pr{padding:11px}.tqc-page.draw .tqc-bye{height:52px}}
@media (orientation:landscape) and (max-height:560px){
.tqc-page.board,.tqc-page.champ{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:0 16px;align-items:start}
.tqc-page.board .tqc-tree,.tqc-page.champ .tqc-tree{max-width:560px;margin-left:auto;margin-right:auto}
#tqcDraw{display:flex;align-items:center;gap:20px}#tqcDraw .tqc-dh{flex:0 0 220px;padding:0}#tqcDraw .tqc-gs,#tqcDraw .tqc-ps{flex:1;min-width:0}#tqcDraw .tqc-ps:has(.tqc-pr:nth-child(3)){grid-template-columns:repeat(4,minmax(0,1fr))}#tqcDraw .tqc-sl{height:40px}
.tqc-win{padding:10px}.tqc-win .cupi{font-size:32px;margin:3px 0 -5px}.tqc-win .wn .av{width:76px;height:76px;font-size:44px}.tqc-win h2{margin-top:9px;font-size:24px}
#tqCv.cup .tq-pow,#tqCv.cup .tq-fine{top:48px}
.tqc-strip{left:auto;right:calc(58px + env(safe-area-inset-right));top:48px;bottom:4px;height:auto;width:108px;flex-direction:column;padding:0;overflow-x:hidden;overflow-y:auto}
.tqc-map{width:108px;height:30px}.tqc-map b{display:inline;font-size:14px;margin-right:4px}
.tqc-chip{flex:none;width:108px;height:76px;flex-direction:column;gap:2px;padding:3px}.tqc-chip span{width:98px;flex:none;line-height:14px}.tqc-strip canvas{width:72px!important;height:39px!important}
.tqc-clk{left:calc(29% - 30px);bottom:3px}
.tqc-off{top:56px}
#tqCv.cup:not(.play) .tqc-emo{left:calc(6px + env(safe-area-inset-left));right:auto;top:50px;bottom:6px;flex-direction:column;justify-content:center;gap:6px}.tqc-emo button{height:42px}
.tqc-vs{gap:6px}.tqc-res{padding:9px 14px 11px;width:300px}.tqc-res small{margin-bottom:5px}.tqc-res .av{width:46px;height:46px;font-size:26px}.tqc-res h3{margin-top:5px;font-size:18px}.tqc-res .sc{font-size:21px}.tqc-res p{margin-bottom:6px}
}
`; document.head.appendChild(s); })();
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-tqcslot],[data-tqcsel],[data-tqcskip],[data-tqcnow],[data-tqcgo],[data-tqcemo],[data-tqcv]'); if (!b || !S) return; const d = b.dataset;
    if (d.tqcslot != null) return void tqcSit(+d.tqcslot);
    if (d.tqcsel != null) { if (role === 'host') { tqcSel = tqcSel === d.tqcsel ? '' : d.tqcsel; sfx.tap(); render(true); } else if (d.tqcsel === me.id) fx.toast('点上面一个空位就坐下'); return; }
    const C = tqcG(); if (!C || !tqc) return;
    if (d.tqcskip) { tqc.skip[d.tqcskip] = 1; b.textContent = '算着…'; b.disabled = true; sfx.tap(); return; }
    if (d.tqcnow) { tqc.now = 1; sfx.go(); return; }
    if (d.tqcgo) { sfx.tap(); tqcGo(d.tqcgo); return; }
    if (d.tqcemo) { if (tqLocal()) fx.emoji(d.tqcemo, me.name, pcolor(me.id)); else sendEmoji(d.tqcemo); return; }
    if (d.tqcv && C.tb[d.tqcv]) { sfx.tap(); tqcGo('table', d.tqcv); }
  });
