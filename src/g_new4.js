  // ═════════ 合作通关（第四批）：14 个新的配合游戏 ═════════
  // 「按」的那一类共用一套：手机按 → 告诉房主 → 房主判对错。画面的字和按钮每个游戏自己写。
  const CZ = {};
  const czOk = (g, id, text) => { g.got += 1; if (id && !isBot(id)) g.okBy[id] = (g.okBy[id] || 0) + 1; g.last = { k: (g.last ? g.last.k : 0) + 1, ok: true, t: text || '', by: id }; };
  const czBad = (st, g, id, text) => { g.last = { k: (g.last ? g.last.k : 0) + 1, ok: false, t: text || '', by: id }; coHurt(st, g, id); };
  const czSay = (g, text) => { g.last = { k: (g.last ? g.last.k : 0) + 1, ok: true, t: text, soft: 1 }; };
  function czTap(key, id, x) { // 裁判
    const g = coS(key), spec = CZ[key]; if (!co || !g || g.ph !== 'run' || rNow() < g.st0) return;
    co.tapAt = co.tapAt || {}; const now = rNow(); if (now - (co.tapAt[id + x] || 0) < 350) return; co.tapAt[id + x] = now;
    const stage = g.stage, tr = g.try;
    save(st => { const q = st.g; if (q.ph !== 'run' || q.stage !== stage || q.try !== tr) return false; if (spec.tap(st, q, id, x) === false) return false; if (q.ph === 'run' && q.got >= q.need) coClear(st, q, key); });
  }
  function czSend(key, x) { sfx.tap(); fx.vib(12); if (role === 'host') czTap(key, me.id, x); else bcast({ t: 'cz', k: key, id: me.id, x }); }
  function czTick(key, g) {
    if (g.ph !== 'run') return; coShowTime(coTimeLeft(g)); const spec = CZ[key];
    if (spec.local) spec.local(g);
    if (role !== 'host' || rNow() < g.st0) return;
    if (rNow() - g.st0 > g.tl * 1000) { ptGid = S.gid; ptOnce(`cz:${key}:to:${g.stage}:${g.try}`, () => save(st => { const q = st.g; if (q.ph !== 'run') return false; coOver(st, q, 'time'); })); return; }
    if (spec.bot) { const a = spec.bot(g); if (a) { const k = 'b' + JSON.stringify(a) + ':' + (g.last ? g.last.k : 0) + ':' + g.got; co.at[k] = co.at[k] || rNow() + 900 + Math.random() * 900; if (rNow() > co.at[k]) { delete co.at[k]; czTap(key, a[0], a[1]); } } }
  }
  function czDef(key, meta, spec) {
    CZ[key] = spec; const setup = g => { g.got = 0; g.last = null; g.st0 = rNow() + 1200; spec.setup(g); };
    GAMES[key] = {
      ...meta, tags: ['合作', '派对'], min: 2, max: 12, chips: false, full: true, fresh: 3,
      settings(V) { return `<p class="hint">${meta.tip || ''}${(V.best || {})[key] ? ` 最远过了第 ${V.best[key]} 关。` : ''}</p>`; },
      start(st, ids) { return coNew(ids, setup); }, acts: coActs(setup), stop() { if (co && co.gk === key) coStop(); }, view(st) { return st.g; },
      onMsg(m) { if (m.t === 'cz' && m.k === key && role === 'host') czTap(key, m.id, m.x); },
      render(V) {
        const g = V.g, K = `${key}:${V.gid}`; coInit(key, V, 120, g2 => czTick(key, g2));
        let body, bar;
        if (g.ph !== 'run') ({ body, bar } = coEnd(V, g, key, { next: spec.next ? spec.next(g.stage + 1, g) : '下一关更难', over: meta.over || '💔 命用完了', tip: meta.fail || '' }));
        else {
          const L = g.last, msg = L && L.t ? `<div class="cw-last ${L.soft ? '' : L.ok ? 'ok' : 'no'}">${L.t}</div>` : `<div class="cw-last">${rNow() < g.st0 ? '准备…' : spec.say ? spec.say(g, V.you) : '开始！'}</div>`;
          body = msg + spec.body(V, g, V.you, K); bar = `<div class="wait">${spec.hint ? spec.hint(g, V.you) : ''}</div>`;
        }
        return {
          html: `<div class="smain crew co cz-${key}">${coHead(g, spec.mid ? spec.mid(g) : `${g.got}/${g.need}`)}${body}</div><div class="bar">${bar}</div>`,
          bind() {
            coBindEnd(key, g, K);
            $$('[data-cz]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); if (g.ph !== 'run' || rNow() < g.st0 || b.disabled) return; if (spec.pre && spec.pre(g, V.you, b.dataset.cz) === false) return; b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 130 }); czSend(key, b.dataset.cz); }));
            const L = g.last; if (L && fx.once(K + ':l:' + g.stage + ':' + g.try + ':' + L.k)) { if (L.soft) sfx.pop(); else if (L.ok) sfx.ok(); else { sfx.err(); fx.flash(); fx.shake(); if (L.by === V.you) fx.vib([60, 40, 60]); } }
            czTick(key, g);
          },
        };
      },
    };
  }
  const czWho = (g, id, role2, you) => `<div class="tx-who">${avatar(id, 'sm')} <b>${esc(pname(id))}</b> ${role2}${id === you ? '（就是你！）' : ''}</div>`;
  const czDeal = (ids, items, per) => { const have = {}; ids.forEach(id => (have[id] = [])); const order = shuffle(ids); items.forEach((x, i) => have[order[i % order.length]].push(x)); if (per) { let k = 0; for (const id of order) while (have[id].length < per) have[id].push(items[k++ % items.length]); } return have; };
  const czDealOn = (g, items, per) => { const ids = g.ids.filter(id => !coGone(g, id)), have = czDeal(ids, items, ids.length <= 2 ? 0 : per); g.ids.forEach(id => (have[id] = have[id] || [])); return have; }; // 只发给在的人
  const czBotOr = (g, own) => { const o = own[0]; return o && (isBot(o) || own.every(id => isBot(id) || coGone(g, id))) ? o : null; }; // 电脑、或者不在的人：房主帮他按
  const czRot = (g, n = 0) => { const hs = coAct(g); return hs[(g.stage - 1 + (g.rot || 0) + (g.rn || 0) + n) % hs.length]; }; // 轮到谁：只从在的人里面挑

  // ───────── 🔢 数字接力：数字分散在大家手机上，照顺序按 ─────────
  czDef('seq', { icon: '🔢', name: '数字接力', sub: '数字在大家手机上，照顺序一个一个按', how: '一堆数字分散在大家的手机上。要全队照顺序（从小到大，后面的关会变成从大到小）一个一个按完。所以要喊：「我有 7！谁有 8？」按错顺序全队扣一条命。越后面数字越多、越乱。', color: '#3d8bd9', tip: '第 1 关是 1 到 12。', fail: '按之前先喊你的数字' }, {
    setup(g) { const s = g.stage, n = Math.min(24, 9 + s * 3 + Math.max(0, g.ids.length - 3)), pool = s === 1 ? Array.from({ length: n }, (_, i) => i + 1) : shuffle(Array.from({ length: 99 }, (_, i) => i + 1)).slice(0, n); g.desc = s >= 3 && s % 2 === 1; g.seq = pool.sort((a, b) => (g.desc ? b - a : a - b)); g.have = czDeal(g.ids, shuffle(g.seq)); g.done = 0; g.need = n; g.tl = 40 + n * 2; },
    tap(st, g, id, x) { x = +x; if (!(g.have[id] || []).includes(x) || g.seq.indexOf(x) < g.done) return false; if (x === g.seq[g.done]) { g.done++; czOk(g, id, `✓ ${esc(pname(id))} 按了 ${x}`); } else czBad(st, g, id, `✗ ${esc(pname(id))} 按了 ${x}，还没轮到　-❤️`); },
    bot(g) { const x = g.seq[g.done], o = czBotOr(g, g.ids.filter(id => g.have[id].includes(x))); return o ? [o, x] : null; },
    say: g => (g.desc ? '这关从大到小！' : '从小到大，喊出来！'), hint: g => (g.desc ? '⬇ 从大到小' : '⬆ 从小到大') + '，按错扣命',
    next: s => `下一关：${Math.min(24, 9 + s * 3)} 个数字${s >= 2 ? '，不是连号的' : ''}${s >= 3 && s % 2 === 1 ? '，而且从大到小' : ''}`,
    body: (V, g, you) => `<div class="cz-grid c3">${(g.have[you] || []).slice().sort((a, b) => a - b).map(x => `<button class="cz-b nohold ${g.seq.indexOf(x) < g.done ? 'done' : ''}" data-cz="${x}" ${g.seq.indexOf(x) < g.done ? 'disabled' : ''}>${x}</button>`).join('') || '<p class="hint center">这局你在旁边看</p>'}</div>`,
  });

  // ───────── 🧮 凑数：大家的牌加起来刚好等于目标 ─────────
  czDef('sum', { icon: '🧮', name: '凑数', sub: '每人几张数字牌，加起来要刚好', how: '画面上有一个目标数字。每个人手上有几张数字牌，按一下就加进去，再按一下拿回来。全队加起来刚好等于目标就过一题。你只看到自己加了什么和现在的总数，所以要讲：「我加 7，你再加 5」。时间内凑够题数就过关。后面的关数字更大，还有负数。', color: '#2aa198', tip: '没有扣命，只有时间。', over: '⏰ 时间到！', fail: '一个人指挥，其他人报自己有什么牌' }, {
    setup(g) { g.L = 3; g.lives = 3; g.need = 3 + g.stage; g.tl = 70; this.round(g); },
    hand(g) { const s = g.stage, mx = s === 1 ? 9 : s === 2 ? 15 : 25; return Array.from({ length: g.ids.length > 6 ? 3 : 4 }, () => (s >= 3 && Math.random() < 0.25 ? -1 : 1) * (1 + Math.floor(Math.random() * mx))); },
    round(g) { const s = g.stage; g.cards = {}; g.on = {}; g.ids.forEach(id => { g.cards[id] = coGone(g, id) ? [] : this.hand(g); g.on[id] = []; }); // 不在的人不发牌（不然答案要用到他的牌）
      const pick = shuffle(g.ids.flatMap(id => g.cards[id].map((v, i) => [id, i, v]))).slice(0, clamp(2 + Math.floor(s / 2) + Math.floor(g.ids.length / 2), 2, 7)); g.sol = pick.map(p => [p[0], p[1]]); g.target = pick.reduce((a, p) => a + p[2], 0); g.rn = (g.rn || 0) + 1; },
    tap(st, g, id, x) { const i = +x, c = g.cards[id]; if (!c || c[i] == null) return false; const on = g.on[id], j = on.indexOf(i); if (j >= 0) on.splice(j, 1); else on.push(i);
      const tot = g.ids.reduce((a, p) => a + g.on[p].reduce((b, k) => b + g.cards[p][k], 0), 0); if (tot === g.target && g.ids.some(p => g.on[p].length)) { czOk(g, id, `🎯 刚好 ${g.target}！`); if (g.got < g.need) this.round(g); } },
    bot(g) { for (const [id, i] of g.sol) if (isBot(id) && !g.on[id].includes(i)) return [id, i]; for (const id of g.ids) if (isBot(id)) for (const i of g.on[id]) if (!g.sol.some(s => s[0] === id && s[1] === i)) return [id, i]; return null; },
    say: () => '加起来要刚好！', hint: () => '按一下加进去，再按一下拿回来', next: s => `下一关：数字更大${s >= 3 ? '，还有负数' : ''}，要凑 ${3 + s} 题`,
    body(V, g, you) { const tot = g.ids.reduce((a, p) => a + g.on[p].reduce((b, k) => b + g.cards[p][k], 0), 0), c = g.cards[you] || [], on = g.on[you] || [], d = tot - g.target;
      return `<div class="sum-top"><div><small>目标</small><b>${g.target}</b></div><div class="${d === 0 ? 'ok' : d > 0 ? 'over' : ''}"><small>现在${d > 0 ? '（太多）' : d < 0 ? '（不够）' : ''}</small><b>${tot}</b></div></div><div class="cz-grid c2">${c.map((v, i) => `<button class="cz-b nohold ${on.includes(i) ? 'on' : ''}" data-cz="${i}">${v > 0 ? '+' + v : v}</button>`).join('') || '<p class="hint center">这局你在旁边看</p>'}</div>`; },
  });

  // ───────── 🎨 调色盘：只有一个人知道要什么颜色 ─────────
  const MX_C = { R: ['红', '#e5484d'], Y: ['黄', '#f5d90a'], B: ['蓝', '#3e63dd'], W: ['白', '#f4f4f4'], K: ['黑', '#1b1b1b'] };
  const MX_R = [['橙色', 'RY', '#f76808'], ['绿色', 'BY', '#30a46c'], ['紫色', 'BR', '#8e4ec6'], ['粉红色', 'RW', '#f9a8c4'], ['浅蓝色', 'BW', '#96c7f2'], ['灰色', 'KW', '#8b8d98'], ['浅黄色', 'WY', '#fff3a3'], ['深红色', 'KR', '#7a1c22'], ['深蓝色', 'BK', '#1a2a6c'], ['咖啡色', 'BRY', '#7c4a2d'], ['墨绿色', 'BKY', '#1d4d3a'], ['粉紫色', 'BRW', '#c9a3e6'], ['土黄色', 'KRY', '#9a6b1f'], ['浅绿色', 'BWY', '#a6e3b8']];
  czDef('mix', { icon: '🎨', name: '调色盘', sub: '只有一个人知道要调什么颜色', how: '每题只有一个人（轮流当画家）知道要调出什么颜色，比如「紫色」。红、黄、蓝、白、黑五桶颜料分散在大家手机上，按一下倒进去，再按一下拿出来。画家要喊出颜色，大家自己想要加哪几种（紫色 = 红 + 蓝）。画家觉得对了就按「调好了」。调错扣一条命。后面的关要三种颜色一起调。', color: '#8e4ec6', tip: '橙 = 红 + 黄，绿 = 黄 + 蓝，紫 = 红 + 蓝。', fail: '不确定就先讨论，画家不要急着按' }, {
    setup(g) { g.need = 4 + g.stage; g.tl = 75; g.own = czDealOn(g, shuffle(Object.keys(MX_C)), 1); this.round(g); },
    round(g) { const pool = MX_R.map((r, i) => i).filter(i => (g.stage <= 1 ? MX_R[i][1].length === 2 && i < 6 : g.stage === 2 ? MX_R[i][1].length === 2 : true) && i !== g.tgt); g.tgt = pool[Math.floor(Math.random() * pool.length)]; g.pot = []; g.rn = (g.rn || 0) + 1; g.who = czRot(g); },
    tap(st, g, id, x) { if (x === 'go') { if (id !== g.who) return false; const p = g.pot.slice().sort().join(''), R = MX_R[g.tgt]; if (p === R[1]) { czOk(g, id, `🎨 ${R[0]} 调对了！`); if (g.got < g.need) this.round(g); } else { czBad(st, g, id, `✗ 调错了！${R[0]} 是 ${[...R[1]].map(c => MX_C[c][0]).join(' + ')}　-❤️`); if (g.ph === 'run') this.round(g); } return; }
      if (!(g.own[id] || []).includes(x)) return false; const j = g.pot.indexOf(x); if (j >= 0) g.pot.splice(j, 1); else g.pot.push(x); },
    bot(g) { const R = MX_R[g.tgt][1]; for (const id of g.ids) if (isBot(id)) for (const c of g.own[id]) if (R.includes(c) !== g.pot.includes(c) && !g.ids.some(h => !isBot(h) && g.own[h].includes(c))) return [id, c]; return null; },
    say: (g, you) => (g.who === you ? '你是画家，喊出颜色！' : '听画家喊'), hint: (g, you) => (g.who === you ? '大家加好了才按「调好了」' : '按你的颜料倒进去，再按拿出来'), next: s => (s >= 3 ? '下一关：有要三种颜料一起调的颜色' : '下一关：更多种颜色'),
    body(V, g, you) { const R = MX_R[g.tgt], isW = g.who === you, own = g.own[you] || [];
      return `${czWho(g, g.who, '是画家', you)}<div class="mx-top">${isW ? `<div class="mx-tgt" style="--c:${R[2]}"><small>要调出（只有你看到）</small><b>${R[0]}</b></div>` : `<div class="mx-tgt q"><small>要调什么？</small><b>问画家</b></div>`}<div class="mx-pot"><small>锅里现在有</small><div>${g.pot.map(c => `<i style="background:${MX_C[c][1]}">${MX_C[c][0]}</i>`).join('') || '<em>空的</em>'}</div></div></div>
        <div class="cz-grid c${Math.max(2, Math.min(3, own.length))}">${own.map(c => `<button class="cz-b mx nohold ${g.pot.includes(c) ? 'on' : ''}" style="--c:${MX_C[c][1]};--ink:${c === 'W' || c === 'Y' ? '#222' : '#fff'}" data-cz="${c}">${MX_C[c][0]}<small>${g.pot.includes(c) ? '在锅里' : '倒进去'}</small></button>`).join('')}</div>${isW ? `<button class="btn gold big nohold" data-cz="go">调好了！</button>` : ''}`; },
  });

  // ───────── 🔐 密码锁：线索在别人手机上，只有一个人能按 ─────────
  czDef('lock', { icon: '🔐', name: '密码锁', sub: '线索在大家手机上，只有锁匠能按', how: '每题一个人当锁匠（轮流），只有他有键盘。密码的线索分散在其他人的手机上：「第 2 位是 7」「第 1 位比第 3 位大 2」。大家把线索念出来，一起推出密码，锁匠按进去。按错一次扣一条命。后面的关密码更长，线索要算。', color: '#c08a2b', tip: '第 1 关是 3 位数的密码，线索直接告诉你。', fail: '一条一条念，锁匠复述一次再按' }, {
    setup(g) { g.need = 2 + g.stage; g.tl = 80; this.round(g); },
    round(g) { const s = g.stage, L = s === 1 ? 3 : s <= 3 ? 4 : 5; g.rn = (g.rn || 0) + 1; g.who = czRot(g); g.code = Array.from({ length: L }, () => Math.floor(Math.random() * 10)); g.inp = [];
      const clues = [], anchor = Math.floor(Math.random() * L);
      for (let i = 0; i < L; i++) { if (s === 1 || i === anchor) clues.push(`第 ${i + 1} 位是 ${g.code[i]}`); else { const j = s >= 3 && Math.random() < 0.5 ? (i + 1 + Math.floor(Math.random() * (L - 1))) % L : anchor, d = g.code[i] - g.code[j]; clues.push(d === 0 ? `第 ${i + 1} 位跟第 ${j + 1} 位一样` : `第 ${i + 1} 位比第 ${j + 1} 位${d > 0 ? '大' : '小'} ${Math.abs(d)}`); } }
      const tell = coAct(g).filter(id => id !== g.who); g.clue = {}; g.ids.forEach(id => (g.clue[id] = [])); shuffle(clues).forEach((c, i) => g.clue[tell.length ? tell[i % tell.length] : g.who].push(c)); },
    tap(st, g, id, x) { if (id !== g.who) return false; if (x === 'del') { g.inp.pop(); return; } if (g.inp.length >= g.code.length) return false; g.inp.push(+x); if (g.inp.length < g.code.length) return;
      if (g.inp.join('') === g.code.join('')) { czOk(g, id, `🔓 开了！密码是 ${g.code.join('')}`); if (g.got < g.need) this.round(g); } else { czBad(st, g, id, `✗ ${g.inp.join('')} 不对　-❤️`); g.inp = []; } },
    say: (g, you) => (g.who === you ? '你是锁匠，叫大家念线索！' : '把你的线索念出来！'), hint: (g, you) => (g.who === you ? '按满就会自动试，错了扣命' : '你没有键盘，只能讲'), next: s => `下一关：${s === 1 ? 3 : s <= 3 ? 4 : 5} 位数${s >= 2 ? '，线索要算' : ''}`,
    body(V, g, you) { const isW = g.who === you, cl = g.clue[you] || [];
      return `${czWho(g, g.who, '是锁匠', you)}<div class="lk-code">${g.code.map((_, i) => `<i class="${g.inp[i] != null ? 'on' : ''}">${g.inp[i] != null ? g.inp[i] : ''}</i>`).join('')}</div>${cl.length ? `<div class="lk-clue"><small>你的线索（只有你看到）</small>${cl.map(c => `<p>${c}</p>`).join('')}</div>` : isW ? '' : '<p class="hint center">这题你没有线索，帮忙算</p>'}${isW ? `<div class="lk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button class="nohold" data-cz="${d}">${d}</button>`).join('')}<button class="nohold" data-cz="del">⌫</button><button class="nohold" data-cz="0">0</button><i></i></div>` : ''}`; },
  });

  // ───────── 🔍 找不同：每个人的画面只有一格不一样 ─────────
  czDef('diff', { icon: '🔍', name: '找不同', sub: '大家的画面只有一格不一样，讲出来找', how: '每个人手机上有一样的一盘图，只有一格是每个人都不一样的。你自己看不出来，要跟别人对：「第二排第三个你是什么？」找到那一格，谁按都可以。按错一格全队扣一条命。越后面格子越多、图越像。', color: '#d9534f', tip: '第 1 关是 3×3。', fail: '一排一排念，不要猜' }, {
    setup(g) { g.need = 3 + g.stage; g.tl = 70; this.round(g); },
    round(g) { const s = g.stage, N = s === 1 ? 3 : s <= 3 ? 4 : 5, pool = shuffle((s <= 1 ? PR_EASY : PR_HARD[(s - 2) % PR_HARD.length]).slice()); g.N = N; g.grid = pool.slice(0, N * N); if (g.grid.length < N * N) g.grid = g.grid.concat(shuffle(PR_EASY).slice(0, N * N - g.grid.length)); g.odd = Math.floor(Math.random() * N * N); const alt = pool.slice(N * N).concat(shuffle(PR_EASY)).filter(x => !g.grid.includes(x)); g.alt = {}; g.ids.forEach((id, i) => (g.alt[id] = alt[i % alt.length])); g.rn = (g.rn || 0) + 1; },
    tap(st, g, id, x) { if (+x === g.odd) { czOk(g, id, `✓ ${esc(pname(id))} 找到了！`); if (g.got < g.need) this.round(g); } else czBad(st, g, id, `✗ ${esc(pname(id))} 按错格　-❤️`); },
    wait: g => (g.humans.length > 1 && coAct(g).length < 2 ? 4000 : 16000), // 只剩一个人就没有人可以对：快点提示
    local(g) { const k = co.key + ':df:' + g.stage + ':' + g.try + ':' + g.rn, h = fx.t(k) > this.wait(g); if (h !== co.dfH) { co.dfH = h; render(); } },
    say: () => '哪一格你们不一样？', hint: () => '找到不一样的那一格，谁按都可以', next: s => `下一关：${s === 1 ? '3×3' : s <= 3 ? '4×4' : '5×5'}，图更像`,
    body: (V, g, you, K) => `<div class="df-grid" style="--n:${g.N}">${g.grid.map((e, i) => `<button class="nohold ${i === g.odd && fx.t(K + ':df:' + g.stage + ':' + g.try + ':' + g.rn) > CZ.diff.wait(g) ? 'glow' : ''}" data-cz="${i}">${i === g.odd ? g.alt[you] || e : e}</button>`).join('')}</div>`,
  });

  // ───────── 📦 快递分拣：谁收什么只有他自己知道 ─────────
  const ST_SH = [['⭐', '🌙', '☀️', '☁️', '⚡', '❄️', '🔥', '💧', '🍀', '🌸', '🍄', '🌵'], ['🔺', '🔻', '◀️', '▶️', '🔼', '🔽', '⏫', '⏬', '⏪', '⏩', '🔷', '🔶'], ['🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘', '🕙', '🕚', '🕛']];
  czDef('sort', { icon: '📦', name: '快递分拣', sub: '谁收什么包裹，只有他自己知道', how: '每个人都是一个收货点，收什么图案的包裹只有自己看得到。你手上会一直有包裹，要问：「谁收星星？」然后按那个人把包裹丢过去。丢错人全队扣一条命。第 2 关开始，每送几个大家收的图案会重新换。后面的图案越来越像。', color: '#b9793a', tip: '电脑收什么会直接写出来。', fail: '每个人先报自己收什么' }, {
    setup(g) { g.need = 6 + g.stage * 2; g.tl = 60; g.par = {}; this.bins(g); g.ids.forEach(id => this.give(g, id)); },
    bins(g) { const sh = shuffle(ST_SH[Math.min(2, Math.floor((g.stage - 1) / 2))].slice()); g.bin = {}; g.ids.forEach((id, i) => (g.bin[id] = sh[i % sh.length])); g.bn = (g.bn || 0) + 1; },
    give(g, id) { const o = shuffle(g.ids.filter(x => x !== id))[0]; g.par[id] = g.bin[o]; },
    tap(st, g, id, x) { if (!g.ids.includes(x) || x === id || !g.par[id]) return false; if (g.bin[x] === g.par[id]) { czOk(g, id, `📦 ${esc(pname(id))} → ${esc(pname(x))} ${g.par[id]}`); if (g.stage >= 2 && g.got % 4 === 0 && g.got < g.need) { this.bins(g); g.ids.forEach(p => this.give(g, p)); g.last.t = '🔀 大家收的图案换了！'; g.last.soft = 1; } else this.give(g, id); } else { czBad(st, g, id, `✗ ${esc(pname(id))} 丢错人　-❤️`); this.give(g, id); } },
    bot(g) { const id = g.ids.find(isBot); if (!id) return null; const o = g.ids.find(x => x !== id && g.bin[x] === g.par[id]); return o && Math.random() < 0.25 ? [id, o] : null; },
    say: () => '先问清楚谁收什么！', hint: () => '按一个人 = 把包裹丢给他', next: s => `下一关：要送 ${6 + s * 2} 个${s >= 2 ? '，每送 4 个会换图案' : ''}`,
    body: (V, g, you) => `<div class="st-top"><div class="st-mine"><small>你收（只有你看到）</small><b>${g.bin[you] || '-'}</b></div><div class="st-par"><small>你手上的包裹</small><b>📦 ${g.par[you] || ''}</b></div></div><div class="cz-grid c${g.ids.length > 5 ? 3 : 2}">${g.ids.filter(id => id !== you).map(id => `<button class="cz-b st nohold" data-cz="${esc(id)}">${avatar(id, 'lg')}<small>${esc(pname(id))}${isBot(id) || coGone(g, id) ? ' 收 ' + g.bin[id] : ''}</small></button>`).join('')}</div>`,
  });

  // ───────── 💣 扫雷指挥：挖的人看不到炸弹 ─────────
  czDef('mine', { icon: '💣', name: '扫雷指挥', sub: '挖的人看不到炸弹，大家指挥', how: '每一关轮一个人挖宝。挖的人看到的是一片空地，其他人才看得到宝藏 💎 和炸弹 💣（每个人只看到其中几个炸弹）。大家要指挥：「第三排第二个是宝藏！」「右上角不要按！」挖到炸弹扣一条命，把宝藏全部挖完就过关。越后面炸弹越多。', color: '#6b7a3a', tip: '格子是 5×5。', over: '💥 炸到没命了', fail: '指挥的人讲「第几排第几个」' }, {
    setup(g) { const s = g.stage, cells = shuffle(Array.from({ length: 25 }, (_, i) => i)), K = Math.min(6, 2 + s), B = Math.min(12, 4 + s * 2); g.who = czRot(g); g.gem = cells.slice(0, K); g.bomb = cells.slice(K, K + B); g.open = []; g.need = K; g.tl = 60; g.navs = coAct(g).filter(id => id !== g.who); },
    tap(st, g, id, x) { x = +x; if (id !== g.who || g.open.includes(x)) return false; g.open.push(x); if (g.gem.includes(x)) czOk(g, id, '💎 挖到了！'); else if (g.bomb.includes(x)) czBad(st, g, id, '💥 炸弹！　-❤️'); else czSay(g, '空的'); },
    say: (g, you) => (g.who === you ? '你来挖，听大家指挥！' : '告诉他哪里可以挖！'), hint: (g, you) => (g.who === you ? '你看不到炸弹' : g.navs.length > 1 ? '你只看到一部分炸弹，别人看到别的' : '只有你看得到'), next: s => `下一关换人挖，${Math.min(6, 2 + s)} 个宝藏、${Math.min(12, 4 + s * 2)} 个炸弹`,
    body(V, g, you) { const isW = g.who === you, ni = g.navs.indexOf(you), all = !g.navs.length || ni < 0 && !isW;
      return `${czWho(g, g.who, '在挖', you)}<div class="df-grid mn" style="--n:5">${Array.from({ length: 25 }, (_, i) => { const op = g.open.includes(i), gem = g.gem.includes(i), bi = g.bomb.indexOf(i), seeB = bi >= 0 && (all || (!isW && bi % g.navs.length === ni) || (isW && !g.navs.length)), seeG = gem && (!isW || !g.navs.length);
        return `<button class="nohold ${op ? 'op' : ''}" data-cz="${i}" ${isW && !op ? '' : 'disabled'}>${op ? (gem ? '💎' : bi >= 0 ? '💥' : '') : seeG ? '<span class="gh">💎</span>' : seeB ? '<span class="gh">💣</span>' : ''}</button>`; }).join('')}</div>`; },
  });

  // ───────── 🚦 跟着闪：一起记住顺序，轮到你的颜色才按 ─────────
  const SM_C = [['红', '#e5484d'], ['蓝', '#3e63dd'], ['绿', '#30a46c'], ['黄', '#f5d90a'], ['紫', '#8e4ec6'], ['橙', '#f76808']];
  czDef('simon', { icon: '🚦', name: '跟着闪', sub: '记住闪的顺序，轮到你的颜色才按', how: '画面会一个一个闪颜色，大家一起记住顺序，闪完就看不到了。颜色按钮分散在大家手机上，要照刚才的顺序按回去，轮到你的颜色你才按。按错一个全队扣一条命，然后重新闪一次。后面的关越闪越长。', color: '#30a46c', tip: '第 1 关闪 4 个。', fail: '闪的时候大家一起念出来' }, {
    setup(g) { g.need = 2 + g.stage; g.tl = 90; const C = clamp(3 + Math.floor(g.stage / 2), Math.min(4, Math.max(3, g.ids.length)), 6); g.cs = shuffle(SM_C.map((c, i) => i)).slice(0, C); g.own = czDeal(g.ids, g.cs, g.ids.length <= 2 ? 0 : 1); this.round(g); },
    round(g) { g.sq = Array.from({ length: Math.min(9, 3 + g.stage) }, () => g.cs[Math.floor(Math.random() * g.cs.length)]); g.done = 0; g.rn = (g.rn || 0) + 1; },
    tap(st, g, id, x) { x = +x; if (!(g.own[id] || []).includes(x)) return false; if (x === g.sq[g.done]) { g.done++; if (g.done >= g.sq.length) { czOk(g, id, '✓ 全对！'); if (g.got < g.need) this.round(g); } else czSay(g, `${g.done}/${g.sq.length}`); } else { czBad(st, g, id, `✗ ${esc(pname(id))} 按错，重新闪一次　-❤️`); g.done = 0; g.rn++; } },
    showing: (g, K) => Math.floor((fx.t(K + ':sm:' + g.stage + ':' + g.try + ':' + g.rn) - 900) / 750),
    local(g) { const i = this.showing(g, co.key); if (i !== co.smI) { co.smI = i; if (i >= 0 && i < g.sq.length) sfx.pop(); if (i <= g.sq.length) render(); } },
    pre(g) { return CZ.simon.showing(g, co.key) >= g.sq.length; },
    bot(g) { if (this.showing(g, co.key) < g.sq.length) return null; const x = g.sq[g.done], o = czBotOr(g, g.ids.filter(id => g.own[id].includes(x))); return o ? [o, x] : null; },
    say: () => '看好了！', hint: (g) => '闪完才可以按', next: s => `下一关：闪 ${Math.min(9, 3 + s)} 个`,
    body(V, g, you, K) { const i = this.showing(g, K), show = i < g.sq.length, c = show && i >= 0 ? SM_C[g.sq[i]] : null, own = g.own[you] || [];
      return `<div class="sm-show ${c ? 'on' : ''}" style="--c:${c ? c[1] : '#222'}">${show ? (c ? `<b>${c[0]}</b><small>第 ${i + 1} 个</small>` : '<b>注意看…</b>') : `<b>${g.done}/${g.sq.length}</b><small>照刚才的顺序按回去</small>`}</div><div class="cz-grid c${Math.max(2, Math.min(3, own.length))}">${own.map(x => `<button class="cz-b mx nohold" style="--c:${SM_C[x][1]};--ink:${x === 3 ? '#222' : '#fff'}" data-cz="${x}" ${show ? 'disabled' : ''}>${SM_C[x][0]}</button>`).join('')}</div>`; },
  });

  // ───────── 🧠 你看我按：你看到的格子，只能叫别人按 ─────────
  czDef('memo', { icon: '🧠', name: '你看我按', sub: '你看到的格子自己不能按，要叫别人按', how: '开始的 4 秒，每个人会看到几格亮起来（每个人看到的不一样），然后全部盖掉。规则是：你看到的格子，你自己不能按，一定要讲给别人按：「第二排第四个！」按到不是亮过的格子，全队扣一条命。全部找出来就过关。越后面要记的越多。', color: '#5b6ee1', tip: '格子是 5×5，先看 4 秒。', fail: '先记好「第几排第几个」再讲' }, {
    setup(g) { const K = Math.min(12, 3 + g.stage * 2), cells = shuffle(Array.from({ length: 25 }, (_, i) => i)).slice(0, K); g.cell = cells; const hs = coAct(g); g.seer = cells.map((_, i) => hs[i % hs.length]); g.open = []; g.bad = []; g.need = K; g.tl = 50; g.st0 = rNow() + 5200; },
    tap(st, g, id, x) { x = +x; if (g.open.includes(x) || g.bad.includes(x)) return false; const i = g.cell.indexOf(x); if (i < 0) { g.bad.push(x); czBad(st, g, id, `✗ ${esc(pname(id))} 按错格　-❤️`); return; } if (g.seer[i] === id && coAct(g).length > 1) return false; g.open.push(x); czOk(g, id, `✓ ${esc(pname(id))} 按对了`); },
    pre(g, you, x) { const i = g.cell.indexOf(+x); if (i >= 0 && g.seer[i] === you && coAct(g).length > 1) { fx.toast('这格是你看到的，要叫别人按'); sfx.err(); return false; } },
    local(g) { const sh = rNow() < g.st0 - 1000; if (sh !== co.mmS) { co.mmS = sh; render(); } },
    say: () => '记住你看到的！', hint: () => '你看到的格子自己不能按，讲给别人按', next: s => `下一关：要记 ${Math.min(12, 3 + s * 2)} 格`,
    body(V, g, you) { const show = rNow() < g.st0 - 1000;
      return `<div class="df-grid mn mm" style="--n:5">${Array.from({ length: 25 }, (_, i) => { const k = g.cell.indexOf(i), op = g.open.includes(i), bad = g.bad.includes(i), mine = k >= 0 && g.seer[k] === you; return `<button class="nohold ${op ? 'ok' : bad ? 'bad' : show && mine ? 'lit' : ''}" data-cz="${i}" ${op || bad || show ? 'disabled' : ''}>${op ? '✓' : bad ? '✗' : show && mine ? '★' : ''}</button>`; }).join('')}</div>${show ? '<p class="hint center">★ 是你看到的。记住，等下叫别人按</p>' : ''}`; },
  });

  // ═════ 下面 5 个是「一起动」的：房主算，大家看同一个画面 ═════
  const n4Count = (x, g, w, h) => { if (rNow() < g.st0 && g.ph === 'run') { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, h / 2 - 45, w, 90); x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.max(1, Math.ceil((g.st0 - rNow()) / 1000))), w / 2, h / 2); } };
  const n4Pt = (e, id, w, h) => { const c = $('#' + id); if (!c) return null; const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * w, y: (e.clientY - r.top) / r.height * h }; };
  function n4Def(key, meta, o) {
    const setup = g => { g.st0 = rNow() + 3000; g.ev = null; o.setup(g); };
    GAMES[key] = { ...meta, tags: ['合作', '派对', '动作'], min: 2, max: 12, chips: false, full: true, fresh: 3,
      settings(V) { return `<p class="hint">${meta.tip || ''}${(V.best || {})[key] ? ` 最远过了第 ${V.best[key]} 关。` : ''}</p>`; },
      start(st, ids) { return coNew(ids, setup); }, acts: coActs(setup), stop() { if (co && co.gk === key) coStop(); }, view(st) { return st.g; },
      onMsg(m) { if (co && co.gk === key) { if (role !== 'host') co.h = null; o.msg(m); } }, // 我不是房主：旧的那份丢掉，下次接手就从 co.rx（大家看到的）接下去
      render(V) {
        const g = V.g, K = `${key}:${V.gid}`; coInit(key, V, o.ms || 50, g2 => { if (g2.ph === 'run' && g2.tl) coShowTime(coTimeLeft(g2)); o.tick(g2); }, o.frame ? g2 => o.frame(g2) : null);
        let body, bar;
        if (g.ph !== 'run') ({ body, bar } = coEnd(V, g, key, { next: o.next ? o.next(g.stage + 1) : '下一关更难', over: meta.over || '💔 命用完了', tip: meta.fail || '' }));
        else { body = o.body(V, g, V.you); bar = `<div class="wait">${o.hint ? o.hint(g, V.you) : ''}</div>`; }
        return { html: `<div class="smain crew co n4-${key}">${coHead(g, o.mid ? o.mid(g) : '')}${body}</div><div class="bar">${bar}</div>`,
          bind() { coBindEnd(key, g, K); if (fx.once(K + ':new:' + g.stage + ':' + g.try)) { co.rx = null; co.h = null; o.reset && o.reset(); } if (g.ev && fx.once(K + ':ev:' + g.stage + ':' + g.try + ':' + g.ev.n)) { sfx.err(); fx.shake(); fx.flash(); fx.vib([60, 40, 60]); } o.bind && o.bind(V, g, V.you); } };
      } };
  }
  const n4Key = () => (S && S.g ? S.g.stage + ':' + S.g.try : ''); // 补存的时候已经是下一关了就不算
  const n4Hurt = (key, why, k = n4Key()) => saveOne(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== k) return false; q.ev = { n: (q.ev ? q.ev.n : 0) + 1, why }; coHurt(st, q, null); });
  const n4End = (key, win, k = n4Key()) => saveSure(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== k) return false; if (win) coClear(st, q, key); else coOver(st, q, 'time'); });
  const n4Host = (g, init) => { const key = g.stage + ':' + g.try, now = performance.now(); if (!co.h || co.h.key !== key) co.h = { key, last: now, sent: 0, ...init() }; const h = co.h, dt = Math.min(0.1, (now - h.last) / 1000); h.last = now; h.now = now; h.dt = dt; h.run = g.ph === 'run' && rNow() >= g.st0; if (h.run && g.tl && rNow() - g.st0 > g.tl * 1000 && !h.fin) { h.fin = true; n4End(g.key, !!g.surv); } return h; };

  // ───────── 🎈 托气球：只有自己颜色的气球才拍得到 ─────────
  n4Def('keepup', { icon: '🎈', name: '托气球', sub: '气球不能掉地上，只能拍自己颜色的', how: '大家看同一个画面，气球一直往下掉。点一下气球就会把它拍上去，但是你只拍得动自己颜色的气球（气球上有你的角色）。别人的快掉了，要喊他！气球碰到地上扣一条命（3 条），撑到时间结束就过关。越后面气球越多、掉越快，还有风。', color: '#e0568f', tip: '点气球旁边一点也算。', over: '🎈 气球掉光了', fail: '看到别人的气球快掉，马上喊名字' }, {
    setup(g) { const on = g.ids.filter(id => !coGone(g, id)); g.tl = 35 + g.stage * 3; g.surv = 1; g.key = 'keepup'; g.n = clamp(coAct(g).length + Math.floor(g.stage / 2), 2, 9); g.own = Array.from({ length: g.n }, (_, i) => on[i % on.length]); },
    init: g => ({ b: g.own.map((o, i) => ({ x: 40 + (i * 97) % 280, y: 60 + (i * 53) % 120, vx: 0, vy: 0 })) }),
    tick(g) { if (role !== 'host') return; const h = n4Host(g, () => this.init(g)); if (!h.run) return; const G = 34 + g.stage * 9, wind = g.stage >= 3 ? Math.sin(h.now / 2300) * 26 : 0;
      h.b.forEach((b, i) => { b.vy = Math.min(b.vy + G * h.dt, 150); b.vx += (wind - b.vx) * h.dt * 0.8; b.x += b.vx * h.dt; b.y += b.vy * h.dt; if (b.x < 24) { b.x = 24; b.vx = Math.abs(b.vx); } if (b.x > 336) { b.x = 336; b.vx = -Math.abs(b.vx); } if (b.y < 24) { b.y = 24; b.vy = 20; }
        if ((isBot(g.own[i]) || awGone(g.own[i]) > 0) && b.y > 250 + ((i * 37) % 90) && b.vy > 0) { b.vy = -150; b.vx = (Math.random() - 0.5) * 80; }
        if (b.y > 452) { b.y = 40; b.vy = 0; b.x = 40 + Math.random() * 280; n4Hurt('keepup'); } });
      if (h.now - h.sent > 90) { h.sent = h.now; const p = { t: 'ku', b: h.b.flatMap(b => [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy)]) }; bcast(p); co.rx = { ...p, at: h.now }; } },
    hit(g, id, x, y) { const h = co.h; if (!h || !h.run) return; let best = -1, bd = 70; h.b.forEach((b, i) => { if (g.own[i] !== id) return; const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { const b = h.b[best]; b.vy = -165; b.vx = clamp((b.x - x) * 2.2, -70, 70) + (Math.random() - 0.5) * 30; h.sent = 0; } },
    msg(m) { const g = coS('keepup'); if (!g) return; if (m.t === 'ku' && role !== 'host') co.rx = { ...m, at: performance.now() }; if (m.t === 'kh' && role === 'host') this.hit(g, m.id, m.x, m.y); },
    frame(g) { const x = coCanvas('n4Cv', 360, 480); if (!x) return; x.fillStyle = '#1c2a4a'; x.fillRect(0, 0, 360, 480); x.fillStyle = '#7a2a2a'; x.fillRect(0, 462, 360, 18); x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '12px sans-serif'; x.textAlign = 'center'; x.fillText('碰到这里就破', 180, 474);
      const rx = co.rx, run = g.ph === 'run' && rNow() >= g.st0; if (rx) { const age = run ? Math.min(0.25, (performance.now() - rx.at) / 1000) : 0; co.sm = co.sm || []; for (let i = 0; i < g.n; i++) { const tx = rx.b[i * 4] + rx.b[i * 4 + 2] * age, ty = rx.b[i * 4 + 1] + rx.b[i * 4 + 3] * age, s = co.sm[i] || (co.sm[i] = { x: tx, y: ty }); if (Math.abs(ty - s.y) > 150) { s.x = tx; s.y = ty; } s.x += (tx - s.x) * 0.45; s.y += (ty - s.y) * 0.45; const o = g.own[i], mine = o === me.id, low = s.y > 340;
        x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.beginPath(); x.moveTo(s.x, s.y + 26); x.lineTo(s.x + 3, s.y + 52); x.stroke();
        x.globalAlpha = mine ? 1 : 0.82; x.fillStyle = pcolor(o); x.beginPath(); x.ellipse(s.x, s.y, 25, 29, 0, 0, 7); x.fill(); x.globalAlpha = 1; if (mine) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(); } if (low && Math.floor(performance.now() / 160) % 2) { x.strokeStyle = '#ff4040'; x.lineWidth = 4; x.beginPath(); x.ellipse(s.x, s.y, 31, 35, 0, 0, 7); x.stroke(); }
        coEmo(x, pchar(o) || pname(o).slice(0, 1), s.x, s.y + 1, 24); x.fillStyle = '#000'; } }
      for (const p of co.pops || []) { p.t += 0.05; x.globalAlpha = Math.max(0, 1 - p.t); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(p.x, p.y, 10 + p.t * 40, 0, 7); x.stroke(); x.globalAlpha = 1; } co.pops = (co.pops || []).filter(p => p.t < 1); n4Count(x, g, 360, 480); },
    reset() { co.sm = null; }, hint: () => '只拍得动有白边的（你的）气球', next: s => `下一关：气球更多、掉更快${s >= 3 ? '，还有风' : ''}`, mid: () => '撑住！',
    body: () => `<canvas id="n4Cv" class="co-cv n4"></canvas>`,
    bind(V, g) { const c = $('#n4Cv'); if (c) c.onpointerdown = e => { e.preventDefault(); const p = n4Pt(e, 'n4Cv', 360, 480); if (!p || g.ph !== 'run') return; (co.pops = co.pops || []).push({ x: p.x, y: p.y, t: 0 }); sfx.pop(); if (role === 'host') this.hit(g, me.id, p.x, p.y); else bcast({ t: 'kh', id: me.id, x: Math.round(p.x), y: Math.round(p.y) }); }; },
  });

  // ───────── 🐑 赶羊：每个人是一只狗，一起把羊赶进羊圈 ─────────
  n4Def('herd', { icon: '🐑', name: '赶羊', sub: '每个人是一只狗，一起把羊赶进圈', how: '大家看同一片草地。手指按着画面，你的狗就跟着手指跑。羊看到狗会跑开，所以要几只狗一起包抄，把羊全部赶进上面的羊圈。时间内全部赶进去就过关。一个人乱冲，羊就会散开！越后面羊越多、跑越快。', color: '#5aa84a', tip: '羊圈的门在下面那一边。', over: '⏰ 羊还没赶完', fail: '分工：有人守左边，有人守右边，慢慢推上去' }, {
    setup(g) { g.tl = 60; g.key = 'herd'; g.n = Math.min(16, 4 + g.stage * 2); },
    init: g => ({ s: Array.from({ length: g.n }, (_, i) => { const r = co.rx && co.rx.s, k = i * 3; return r && r.length > k + 2 ? { x: r[k], y: r[k + 1], vx: 0, vy: 0, in: r[k + 2] ? 1 + (i * 29) % 99 : 0 } : { x: 50 + (i * 71) % 260, y: 250 + (i * 43) % 180, vx: 0, vy: 0, in: 0 }; }), d: Object.fromEntries(g.ids.map((id, i) => [id, { x: 60 + (i * 80) % 240, y: 440 }])) }),
    tick(g) { const now = performance.now(); if (co.my && now - (co.sentD || 0) > 110 && role !== 'host') { co.sentD = now; bcast({ t: 'hd', id: me.id, x: Math.round(co.my.x), y: Math.round(co.my.y) }); }
      if (role !== 'host') return; const h = n4Host(g, () => this.init(g)); if (co.my) h.d[me.id] = { ...co.my }; g.humans.forEach((id, i) => { if (coGone(g, id)) delete h.d[id]; else if (!h.d[id]) h.d[id] = { x: 60 + (i * 80) % 240, y: 440 }; }); /* 不在的人的狗先收起来（站着不动会挡住羊） */ if (!h.run) return; const sp = 62 + g.stage * 9;
      for (const [id, d] of Object.entries(h.d)) if (isBot(id)) { const t = h.s.filter(s => !s.in).sort((a, b) => b.y - a.y)[0]; if (t) { const gx = t.x + (t.x - 180) * 0.25, gy = t.y + 46; d.x += clamp(gx - d.x, -1, 1) * 90 * h.dt; d.y += clamp(gy - d.y, -1, 1) * 90 * h.dt; } }
      const dogs = Object.values(h.d); let left = 0;
      for (const s of h.s) { if (s.in) { s.x += (180 + ((s.in * 37) % 80) - 40 - s.x) * h.dt * 2; s.y += (48 - s.y) * h.dt * 2; continue; } left++; let fx2 = (Math.random() - 0.5) * 30, fy = (Math.random() - 0.5) * 30;
        for (const d of dogs) { const dx = s.x - d.x, dy = s.y - d.y, dist = Math.hypot(dx, dy) || 1; if (dist < 95) { const f = (95 - dist) / 95 * 520; fx2 += dx / dist * f; fy += dy / dist * f; } }
        for (const o of h.s) { if (o === s || o.in) continue; const dx = s.x - o.x, dy = s.y - o.y, dist = Math.hypot(dx, dy) || 1; if (dist < 22) { fx2 += dx / dist * 90; fy += dy / dist * 90; } }
        s.vx += fx2 * h.dt; s.vy += fy * h.dt; const f = Math.exp(-2.6 * h.dt); s.vx *= f; s.vy *= f; const v = Math.hypot(s.vx, s.vy); if (v > sp) { s.vx *= sp / v; s.vy *= sp / v; } s.x += s.vx * h.dt; s.y += s.vy * h.dt;
        if (s.x < 14) { s.x = 14; s.vx = Math.abs(s.vx); } if (s.x > 346) { s.x = 346; s.vx = -Math.abs(s.vx); } if (s.y > 466) { s.y = 466; s.vy = -Math.abs(s.vy); }
        if (s.y < 96) { if (s.x > 130 && s.x < 230) { if (s.y < 84) { s.in = 1 + Math.floor(Math.random() * 99); sfx.ok(); } } else { s.y = 96; s.vy = Math.abs(s.vy); } } }
      if (!left && !h.fin) { h.fin = true; n4End('herd', true); }
      if (h.now - h.sent > 110) { h.sent = h.now; const p = { t: 'hs', s: h.s.flatMap(s => [Math.round(s.x), Math.round(s.y), s.in ? 1 : 0]), d: Object.entries(h.d).flatMap(([id, d]) => [id, Math.round(d.x), Math.round(d.y)]) }; bcast(p); co.rx = { ...p, at: h.now }; } },
    msg(m) { if (m.t === 'hs' && role !== 'host') co.rx = { ...m, at: performance.now() }; if (m.t === 'hd' && role === 'host' && co.h) co.h.d[m.id] = { x: clamp(+m.x || 0, 0, 360), y: clamp(+m.y || 0, 0, 480) }; },
    frame(g) { const x = coCanvas('n4Cv', 360, 480); if (!x) return; x.fillStyle = '#4f9a3f'; x.fillRect(0, 0, 360, 480); x.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 30; i++) x.fillRect((i * 67) % 350, 100 + (i * 131) % 370, 6, 2);
      x.fillStyle = '#c9a36a'; x.fillRect(100, 8, 160, 82); x.strokeStyle = '#6b4a22'; x.lineWidth = 6; x.beginPath(); x.moveTo(130, 90); x.lineTo(100, 90); x.lineTo(100, 8); x.lineTo(260, 8); x.lineTo(260, 90); x.lineTo(230, 90); x.stroke(); x.fillStyle = '#3b2a12'; x.font = '700 12px sans-serif'; x.textAlign = 'center'; x.fillText('羊圈　⬆ 门在这里', 180, 104);
      const rx = co.rx; if (rx) { co.sm = co.sm || []; let inn = 0; for (let i = 0; i < rx.s.length / 3; i++) { const tx = rx.s[i * 3], ty = rx.s[i * 3 + 1], s = co.sm[i] || (co.sm[i] = { x: tx, y: ty }); s.x += (tx - s.x) * 0.3; s.y += (ty - s.y) * 0.3; if (rx.s[i * 3 + 2]) inn++; coEmo(x, '🐑', s.x, s.y, 24); }
        for (let i = 0; i < rx.d.length / 3; i++) { const id = rx.d[i * 3]; let dx = rx.d[i * 3 + 1], dy = rx.d[i * 3 + 2]; if (id === me.id && co.my) { dx = co.my.x; dy = co.my.y; } const k = 'd' + id, s = co.sm[k] || (co.sm[k] = { x: dx, y: dy }); s.x += (dx - s.x) * 0.5; s.y += (dy - s.y) * 0.5; x.fillStyle = pcolor(id); x.beginPath(); x.arc(s.x, s.y, 16, 0, 7); x.fill(); if (id === me.id) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(); } coEmo(x, '🐕', s.x, s.y, 20); }
        const mid = $('#coMid'); if (mid) mid.textContent = `${inn}/${g.n} 只`; }
      n4Count(x, g, 360, 480); },
    reset() { co.sm = null; co.my = null; }, hint: () => '手指按着拖，你的狗跟着跑（白边的是你）', next: s => `下一关：${Math.min(16, 4 + s * 2)} 只羊，跑更快`, mid: g => `0/${g.n} 只`,
    body: () => `<canvas id="n4Cv" class="co-cv n4"></canvas>`,
    bind() { const c = $('#n4Cv'); if (!c) return; const mv = e => { const p = n4Pt(e, 'n4Cv', 360, 480); if (p) co.my = { x: clamp(p.x, 8, 352), y: clamp(p.y - 30, 8, 472) }; }; c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} co.drag = 1; mv(e); }; c.onpointermove = e => { if (co.drag) mv(e); }; c.onpointerup = c.onpointercancel = () => { co.drag = 0; }; },
  });

  // ───────── 🐍 一人一个方向：一条蛇，每个人只管一个方向 ─────────
  // 房主一格一格算（co.h），每一步送 'ns'（s = 一步几秒，手机照它把蛇画顺）。房间里只有：谁管哪边 dirs、第五个人开始的刹车 / 剪刀 pw、石头 rk、换手换了几次 swn、刚刚怎样撞的 ev.why
  const SK_D = { u: [0, -1, '⬆', '上', '#ffb52e'], d: [0, 1, '⬇', '下', '#3cc4ff'], l: [-1, 0, '⬅', '左', '#ff86a4'], r: [1, 0, '➡', '右', '#9be35c'] }, SK_O = { u: 'd', d: 'u', l: 'r', r: 'l' }, SK_W = 12, SK_H = 14;
  const SK_C = 27, SK_X = 18, SK_Y = 31, SK_VW = 360, SK_VH = 440, SK_GR = 0.3, SK_P = { b: ['🛑', '刹车', 9], c: ['✂️', '剪尾巴', 12] }; // SK_GR：快撞到的时候多等几秒，差一点点还救得回来（网络慢的人才公平）
  const skStep = s => Math.max(0.2, 0.46 - s * 0.035), skWho = (g, d) => Object.keys(g.dirs).filter(id => (g.dirs[id] || []).includes(d));
  function skHit(g, body, d, n = 1) { // 照这个方向走 n 格会撞到什么
    const D = SK_D[d], x = body[0][0] + D[0] * n, y = body[0][1] + D[1] * n; if (x < 0 || y < 0 || x >= SK_W || y >= SK_H) return 'wall'; if ((g.rk || []).some(r => r[0] === x && r[1] === y)) return 'rock'; return body.slice(0, -n).some(b => b[0] === x && b[1] === y) ? 'self' : '';
  }
  function skDeal(g, old) { // 分方向。old = 换手：尽量每个人都拿到不一样的
    const hs = coAct(g), all = ['u', 'd', 'l', 'r']; g.pw = {}; if (hs.length === 1) { g.dirs = { [hs[0]]: all }; return; }
    if (hs.length === 2) { const [a, b] = old ? ((old[hs[0]] || []).includes('u') ? [hs[1], hs[0]] : hs) : shuffle(hs); g.dirs = { [a]: ['u', 'd'], [b]: ['l', 'r'] }; return; }
    let m, o; for (let i = 0; i < 40; i++) { o = shuffle(hs); m = {}; hs.forEach(id => (m[id] = [])); shuffle(all).forEach((d, k) => m[o[k % o.length]].push(d)); if (!old || !hs.some(id => (old[id] || []).some(d => m[id].includes(d)))) break; }
    o.slice(4).forEach((id, k) => { if (k < 2) g.pw[id] = 'bc'[k]; else m[id].push(all[k % 4]); }); g.dirs = m; // 第 5 个人刹车、第 6 个剪刀，再多就两个人管同一边
  }
  function skRocks(s) { const L = [], n = s < 3 ? 0 : Math.min(6, (s - 2) * 2); for (let i = 0; i < 400 && L.length < n; i++) { const x = 2 + Math.floor(Math.random() * 8), y = 2 + Math.floor(Math.random() * 10); if (x === 5 || (x > 3 && x < 7 && y > 5) || L.some(r => Math.abs(r[0] - x) < 2 && Math.abs(r[1] - y) < 2)) continue; L.push([x, y]); } return L; } // 不会黏在一起、不会挡住出发的路
  const skSwaps = g => (g.stage < 2 ? [] : g.stage < 5 ? [Math.ceil(g.need / 2)] : [Math.round(g.need / 3), Math.round(g.need * 2 / 3)]); // 吃到第几个就换手
  const skOk = (q, ok) => { q.okBy = q.okBy || {}; for (const id in ok) q.okBy[id] = (q.okBy[id] || 0) + ok[id]; };
  n4Def('snakec', { icon: '🐍', name: '一人一个方向', sub: '一条蛇，每个人只能按一个方向', how: `<p>大家坐在同一条蛇上，可是每个人手上只有一两个方向键。要喊：<b>「左！左！快按左！」</b></p><p>吃到够多苹果就过关。撞墙、撞石头、咬到自己扣一条命（3 条）。</p><p><b>快撞到的时候</b>蛇会停一下下，赶快按还救得回来。</p><p><b>🔀 换手：</b>第 2 关开始，吃到一半方向会重新分，看清楚自己变成哪一边。</p><p><b>金苹果</b>算两个，<b>爱心</b>加一条命，几秒就不见。</p><p><b>5 个人以上：</b>有人拿刹车（蛇慢下来），有人拿剪刀（尾巴变短）。</p>`, color: '#3aa35a', tip: '2 个人的话：一个管上下，一个管左右。', over: '🐍 蛇撞没命了', fail: '选一个人专门喊方向' }, {
    setup(g) { g.key = 'snakec'; g.need = 4 + g.stage * 2; g.tl = 0; skDeal(g); g.got = 0; g.swn = 0; g.sw = null; g.rk = skRocks(g.stage); },
    fresh: g => ({ body: Array.from({ length: clamp(coAct(g).length + 1, 3, 5) }, (_, i) => [5, 9 + i]), dir: 'u', q: [], acc: 0, gr: 0, sl: 0 }),
    apple(g, h) { const e = g.stage < 3 ? 1 : 0; for (let i = 0; i < 300; i++) { const a = [e + Math.floor(Math.random() * (SK_W - e * 2)), e + Math.floor(Math.random() * (SK_H - e * 2))]; if (Math.abs(a[0] - h.body[0][0]) + Math.abs(a[1] - h.body[0][1]) > 2 && ![...h.body, ...(g.rk || []), h.ap || [], h.sp ? [h.sp[1], h.sp[2]] : []].some(b => b[0] === a[0] && b[1] === a[1])) return a; } return [0, 0]; }, // 前两关不会长在墙边
    cast(h) { h.sent = h.now; h.pk = 0; const r = v => Math.round(v * 100) / 100, p = { t: 'ns', b: h.body.flat(), a: h.ap, n: h.got, d: h.dir, q: h.q.map(x => x[0]), s: r(h.s || 0.4), k: h.k, w: h.wait > 0 ? r(h.wait) : 0, sp: h.sp ? [h.sp[0], h.sp[1], h.sp[2], r(h.sp[3])] : 0, m: h.ms || 0, p: h.pr || 0, g: h.gr > 0 ? 1 : 0, sl: h.sl > 0 ? 1 : 0, o: h.lost || 0, c: [r(h.cd.b || 0), r(h.cd.c || 0)] }; bcast(p); co.rx = p; },
    say(h, k, id) { h.ms = [(h.ms ? h.ms[0] : 0) + 1, k, id || '']; h.pk = 1; },
    tick(g) { if (role !== 'host') return; const h = n4Host(g, () => { const f = this.fresh(g), r = co.rx; if (r) { f.body = Array.from({ length: r.b.length / 2 }, (_, i) => [r.b[i * 2], r.b[i * 2 + 1]]); f.dir = r.d; f.k = r.k || 0; f.ms = r.m || 0; f.pr = r.p || 0; if (r.sp) f.sp = r.sp.slice(); } return { k: 0, cd: {}, ok: {}, ...f, ap: r ? r.a : this.apple(g, f), got: r ? r.n : 0, wait: r ? 1.2 : 0 }; });
      if (!h.run) { if (g.ph === 'run' && h.now - h.sent > 400) this.cast(h); return; } if (h.fin) return; { const o = Object.keys(g.dirs).find(id => !isBot(id) && id !== me.id && !awLive(id) && !coGone(g, id) && g.dirs[id].some(d => skWho(g, d).length < 2)); /* 管这边的人刚断线、锁屏：蛇停下来等他，15 秒后方向分给别人（away.js）再走，不会白白撞死 */ h.lt = o ? (h.lt || 0) + h.dt : 0; if (h.lt > 1) { h.lost = o; if (h.now - h.sent > 400) this.cast(h); return; } if (h.lost) { h.lost = 0; h.q = []; h.wait = 1.5; } }
      for (const k in h.cd) h.cd[k] = Math.max(0, h.cd[k] - h.dt);
      if (h.swp) { if ((g.swn || 0) < h.swp) return; h.swp = 0; h.q = []; h.wait = 2.8; this.cast(h); return; } if (h.wait > 0) { h.wait -= h.dt; if (h.wait <= 0 || h.pk || h.now - h.sent > 300) this.cast(h); return; }
      if (h.sl > 0) h.sl -= h.dt; if (h.sp && (h.sp[3] -= h.dt) <= 0) { h.sp = null; h.pk = 1; } h.acc += h.dt; const step = (h.s = skStep(g.stage) * (h.sl > 0 ? 1.9 : 1)); let mv = false;
      while (h.acc >= step) { const nd = h.q.length ? h.q[0][0] : h.dir, hit = skHit(g, h.body, nd); if (hit) { if (h.gr < SK_GR) { if (!h.gr) h.pk = 1; h.gr += h.dt; h.acc = step; break; } return this.crash(g, h, nd, hit); }
        if (h.gr > 0 && h.q.length) { this.say(h, 'save', h.q[0][1]); h.ok[h.q[0][1]] = (h.ok[h.q[0][1]] || 0) + 1; } h.gr = 0; h.acc -= step; mv = true; h.k++; if (h.q.length) { const [d, id] = h.q.shift(); h.dir = d; h.tb = [id, h.now]; }
        const D = SK_D[h.dir], nx = h.body[0][0] + D[0], ny = h.body[0][1] + D[1], at = p => p && p[0] === nx && p[1] === ny; h.body.unshift([nx, ny]); let ate = 0; if (at(h.ap)) { ate = 1; h.ap = null; h.ap = this.apple(g, h); }
        else if (h.sp && at([h.sp[1], h.sp[2]])) { if (h.sp[0] === 'g') { ate = 2; this.say(h, 'gold'); } else { this.say(h, 'heart'); const k = n4Key(); saveOne(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== k || q.lives >= q.L) return false; q.lives += 1; }); } h.sp = null; } if (!ate) h.body.pop();
        if (ate) { const o = h.got; h.got += ate; if (h.tb && h.now - h.tb[1] < 4000) h.ok[h.tb[0]] = (h.ok[h.tb[0]] || 0) + 1; if (h.got >= g.need) { h.fin = true; const k = n4Key(), ok = h.ok; saveSure(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== k) return false; skOk(q, ok); coClear(st, q, 'snakec'); }); break; }
          if (!h.sp && Math.floor(h.got / 3) > Math.floor(o / 3)) { const e = g.lives < g.L && !h.hv && Math.random() < 0.6; if (e) h.hv = 1; const a = this.apple(g, h); h.sp = [e ? 'h' : 'g', a[0], a[1], 8]; }
          const n = g.swn || 0, P = skSwaps(g); if (n < P.length && h.got >= P[n] && coAct(g).length > 1) { h.swp = n + 1; const k = n4Key(); saveOne(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== k || (q.swn || 0) !== n) return false; skDeal(q, q.dirs); q.swn = n + 1; q.sw = { n: n + 1, at: rNow() }; }); break; } } }
      if (mv || h.pk || h.now - h.sent > 400) this.cast(h); },
    crash(g, h, d, hit) { // 撞了：讲清楚本来谁可以救
      const by = h.q.length ? h.q[0][1] : null, w = Object.keys(SK_D).filter(x => x !== SK_O[h.dir] && x !== d && !skHit(g, h.body, x)).map(x => [x, skWho(g, x)[0] || '']), ok = h.ok, k = n4Key(); Object.assign(h, this.fresh(g), { k: h.k + 1, wait: 2.6, sp: null, ok: {}, tb: null }); if (h.body.some(b => b[0] === h.ap[0] && b[1] === h.ap[1])) h.ap = this.apple(g, h); this.cast(h);
      saveOne(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== k) return false; q.ev = { n: (q.ev ? q.ev.n : 0) + 1, why: { k: hit, d, by, w } }; skOk(q, ok); coHurt(st, q, by); }); },
    turn(g, id, d) { const h = co.h; if (!h || !h.cd || g.ph !== 'run') return; if (SK_P[d]) { if ((g.pw || {})[id] !== d || h.cd[d] > 0 || h.wait > 0 || !h.run) return; h.cd[d] = SK_P[d][2]; if (d === 'b') h.sl = 3; else h.body.length = Math.max(3, h.body.length - 3); h.ok[id] = (h.ok[id] || 0) + 1; this.say(h, d, id); return; }
      if (!(g.dirs[id] || []).includes(d)) return; h.pr = [id, d, (h.pr ? h.pr[2] : 0) + 1]; h.pk = 1; if (h.gr > 0) h.q = []; if (h.q.length > 1) h.q.pop(); const l = h.q.length ? h.q[h.q.length - 1][0] : h.dir; if (d !== l && d !== SK_O[l]) h.q.push([d, id]); }, // 记得住两下：一格里面连按「左、上」两个都算
    msg(m) { const g = coS('snakec'); if (!g) return; if (m.t === 'ns' && role !== 'host') co.rx = m; if (m.t === 'nt' && role === 'host') this.turn(g, m.id, m.d); }, reset() { co.skV = null; co.skBn = null; },
    frame(g) { const x = coCanvas('n4Cv', SK_VW, SK_VH); if (x) skDraw(x, g); },
    mid: g => `🍎 0/${g.need}`, hint: (g, you) => { const l = g.dirs[you] || [], p = (g.pw || {})[you]; return l.length ? `你只管 ${l.map(d => SK_D[d][3]).join('、')}，别的要喊别人按` : p === 'b' ? '快撞到就按刹车，大家多一点时间' : p === 'c' ? '蛇太长就剪短，帮大家看路' : '这局你在旁边看，帮忙喊'; }, next: s => `下一关：要吃 ${4 + s * 2} 个，蛇更快${s === 2 ? '，中间会 🔀 换手' : s === 3 ? '，草地上有石头' : '，方向重新分'}`,
    body: (V, g, you) => `<canvas id="n4Cv" class="co-cv n4 sk"></canvas><div class="sk-pad">${['l', 'u', 'd', 'r'].filter(d => (g.dirs[you] || []).includes(d)).map(d => `<button class="sk-b nohold ${d}" data-sk="${d}" style="--k:${SK_D[d][4]}"><i></i><b>${SK_D[d][3]}</b></button>`).join('')}${(g.pw || {})[you] ? `<button class="sk-b pw nohold" data-sk="${g.pw[you]}" style="--k:#fff0c8"><u>${SK_P[g.pw[you]][0]}</u><b>${SK_P[g.pw[you]][1]}</b><s id="skCd"></s></button>` : ''}</div>`,
    bind(V, g) { $$('[data-sk]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); const d = b.dataset.sk; sfx.tap(); fx.vib(12); b.animate([{ transform: 'scale(.93)' }, { transform: 'scale(1)' }], { duration: 120 }); if (SK_D[d]) skHop(me.id, d); if (role === 'host') this.turn(coS('snakec') || g, me.id, d); else bcast({ t: 'nt', id: me.id, d }); })); },
  });
  // ── 画面：草地、木栅栏（四边写着谁管）、一条会看苹果的蛇，大家坐在上面 ──
  const skHop = (id, d) => { co.skHp = co.skHp || {}; const o = co.skHp[id], t = performance.now(); if (o && o[1] === d && t - o[0] < 350) return; co.skHp[id] = [t, d]; }; // 谁刚刚按了哪边：他在蛇上跳一下
  const skBan = (a, b, c, ms) => { co.skBn = { a, b, c, t: performance.now(), ms: ms || 1500 }; };
  function skBack(g) { // 不会动的都画在一张图上，换手才重画
    const dpr = Math.min(2, window.devicePixelRatio || 1), names = {}; for (const d in SK_D) names[d] = skWho(g, d).map(id => { const n = pname(id); return n.slice(0, /[^\x00-\x7f]/.test(n) ? 6 : 9); }).join('、'); const k = [JSON.stringify(names), JSON.stringify(g.rk || []), g.stage, dpr].join('|'); if (co.skGk === k) return co.skG; co.skGk = k; const c = co.skG || (co.skG = document.createElement('canvas')); c.width = SK_VW * dpr; c.height = SK_VH * dpr; const x = c.getContext('2d'), R = rng32(g.stage * 97 + 5), C = SK_C, W = SK_W * C, H = SK_H * C; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    let q = x.createLinearGradient(0, 0, 0, SK_VH); q.addColorStop(0, '#a86a3c'); q.addColorStop(1, '#7c4726'); x.fillStyle = q; x.fillRect(0, 0, SK_VW, SK_VH); x.fillStyle = 'rgba(60,26,12,.28)'; for (let i = 0; i < 24; i++) x.fillRect(i * 15 + 6, 0, 1.5, SK_Y - 5), x.fillRect(i * 15 + 6, SK_VH - SK_Y + 5, 1.5, SK_Y); for (let i = 0; i < 28; i++) x.fillRect(0, SK_Y + i * 15, SK_X - 4, 1.5), x.fillRect(SK_VW - SK_X + 4, SK_Y + i * 15, SK_X, 1.5);
    x.fillStyle = '#4a2814'; x.beginPath(); x.roundRect(SK_X - 5, SK_Y - 5, W + 10, H + 10, 9); x.fill(); x.save(); x.translate(SK_X, SK_Y); x.beginPath(); x.roundRect(0, 0, W, H, 5); x.clip(); for (let i = 0; i < SK_W; i++) for (let j = 0; j < SK_H; j++) { x.fillStyle = (i + j) % 2 ? '#8fd05a' : '#9bda66'; x.fillRect(i * C, j * C, C, C); }
    for (let i = 0; i < 46; i++) { const a = R() * W, b = R() * H; if (R() < 0.68) { x.strokeStyle = 'rgba(52,130,44,.5)'; x.lineWidth = 1.6; x.lineCap = 'round'; x.beginPath(); for (const s of [-3, 0, 3]) { x.moveTo(a + s * 0.5, b); x.lineTo(a + s, b - 5 + Math.abs(s) * 0.5); } x.stroke(); } else { const f = ['#fff', '#ffe27a', '#ffb3cc'][Math.floor(R() * 3)]; x.fillStyle = f; for (let n = 0; n < 5; n++) { x.beginPath(); x.arc(a + Math.cos(n * 1.257) * 2.6, b + Math.sin(n * 1.257) * 2.6, 1.8, 0, 7); x.fill(); } x.fillStyle = '#f59a1c'; x.beginPath(); x.arc(a, b, 1.6, 0, 7); x.fill(); } }
    q = x.createLinearGradient(0, 0, 0, 16); q.addColorStop(0, 'rgba(30,60,16,.4)'); q.addColorStop(1, 'rgba(30,60,16,0)'); x.fillStyle = q; x.fillRect(0, 0, W, 16); q = x.createLinearGradient(0, 0, 10, 0); q.addColorStop(0, 'rgba(30,60,16,.3)'); q.addColorStop(1, 'rgba(30,60,16,0)'); x.fillStyle = q; x.fillRect(0, 0, 10, H);
    for (const [a, b] of g.rk || []) { const X = (a + 0.5) * C, Y = (b + 0.5) * C; x.fillStyle = 'rgba(30,50,20,.35)'; x.beginPath(); x.ellipse(X + 1, Y + 9, 14, 6, 0, 0, 7); x.fill(); const P = [[-13, 7], [-11, -4], [-4, -12], [6, -11], [13, -2], [12, 8], [0, 11]]; x.fillStyle = '#6f7487'; x.strokeStyle = '#3f4356'; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X + p[0], Y + p[1])); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#a7adc0'; x.beginPath(); x.moveTo(X - 9, Y - 3); x.lineTo(X - 3, Y - 10); x.lineTo(X + 5, Y - 9); x.lineTo(X + 2, Y - 2); x.closePath(); x.fill(); }
    x.restore(); x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [d, X, Y, a, L] of [['u', SK_VW / 2, 13, 0, 250], ['d', SK_VW / 2, SK_VH - 13, 0, 250], ['l', 7.5, SK_VH / 2, -Math.PI / 2, 300], ['r', SK_VW - 7.5, SK_VH / 2, Math.PI / 2, 300]]) { const s = d === 'u' || d === 'd', f = s ? 15 : 11.5, t = `${SK_D[d][3]}　${names[d]}`; x.save(); x.translate(X, Y); x.rotate(a); x.font = `900 ${f}px "Noto Sans SC","PingFang SC",sans-serif`; const w = Math.min(L, x.measureText(t).width + 22), h = s ? 21 : 15; x.fillStyle = SK_D[d][4]; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, h / 2); x.fill(); x.fillStyle = '#2b1608'; x.fillText(t, 0, 0.5, L - 14); x.restore(); } return c;
  }
  function skFruit(x, k, X, Y, t, l) { // 苹果、金苹果、爱心
    const b = Math.sin(t * 3.2 + X) * 1.4, S = k === 'a' ? 1 : 1.08 + Math.sin(t * 6) * 0.06; x.fillStyle = 'rgba(28,60,18,.32)'; x.beginPath(); x.ellipse(X, Y + 11, 9, 3.6, 0, 0, 7); x.fill(); if (l != null) { x.strokeStyle = 'rgba(40,24,8,.35)'; x.lineWidth = 3.5; x.beginPath(); x.arc(X, Y, 16.5, 0, 7); x.stroke(); x.strokeStyle = k === 'h' ? '#ff5b7e' : '#fff3b0'; x.beginPath(); x.arc(X, Y, 16.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(l / 8, 0, 1)); x.stroke(); if (l < 2.5 && Math.floor(t * 7) % 2) return; }
    x.save(); x.translate(X, Y - 1 + b); x.scale(S, S); x.lineJoin = 'round'; if (k === 'h') { x.fillStyle = '#ff4d74'; x.strokeStyle = '#8c1434'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 10); x.bezierCurveTo(-15, -1, -9, -13, 0, -5); x.bezierCurveTo(9, -13, 15, -1, 0, 10); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-4.5, -4, 2.6, 1.7, -0.6, 0, 7); x.fill(); x.restore(); return; }
    const [c, d, o] = k === 'g' ? ['#ffd034', '#f0a012', '#8a4d06'] : ['#f2413c', '#c4202c', '#6d0f18']; x.fillStyle = c; x.strokeStyle = o; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -5); x.bezierCurveTo(-5, -10, -12, -7, -11, 1); x.bezierCurveTo(-10, 8, -5, 11, 0, 9); x.bezierCurveTo(5, 11, 10, 8, 11, 1); x.bezierCurveTo(12, -7, 5, -10, 0, -5); x.fill(); x.stroke(); x.fillStyle = d; x.beginPath(); x.ellipse(3.5, 3.5, 5, 4, -0.5, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(-5, -3, 2.4, 3.2, 0.5, 0, 7); x.fill();
    x.strokeStyle = '#5a3414'; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -5); x.quadraticCurveTo(0, -9, 2, -12); x.stroke(); x.fillStyle = '#4fae3c'; x.beginPath(); x.ellipse(6, -10.5, 5, 2.6, -0.4, 0, 7); x.fill(); x.restore();
  }
  function skDraw(x, g) {
    const now = performance.now(), t = now / 1000, C = SK_C, rx = co.rx, px = v => SK_X + (v + 0.5) * C, py = v => SK_Y + (v + 0.5) * C; x.drawImage(skBack(g), 0, 0, SK_VW, SK_VH); const my = [...(g.dirs[me.id] || []).map(d => SK_D[d][3]), ...((g.pw || {})[me.id] ? [SK_P[g.pw[me.id]][1]] : [])].join('、'), txt = (s, X, Y, f, c, w) => { x.font = `900 ${f}px "Noto Sans SC","PingFang SC",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = f * 0.22; x.strokeStyle = 'rgba(38,16,6,.9)'; x.strokeText(s, X, Y, w); x.fillStyle = c; x.fillText(s, X, Y, w); };
    const ek = g.stage + ':' + g.try + ':' + (g.ev ? g.ev.n : 0); if (co.skE !== ek) { if (co.skE && g.ev && g.ev.why && co.skE.split(':').slice(0, 2).join() === ek.split(':').slice(0, 2).join()) { const w = g.ev.why, a = { wall: '撞墙了！', rock: '撞到石头！', self: '咬到自己！' }[w.k] || '撞了！'; skBan('💥 ' + a, w.by ? `${pname(w.by)} 按了 ${SK_D[w.d][3]}` : w.w && w.w.length ? '没有人按：' + w.w.map(q => `${SK_D[q[0]][3]}（${q[1] ? pname(q[1]) : '?'}）`).join(' ') : '没有路走了', 'bad', 2500); } co.skE = ek; } if (!rx) return;
    let v = co.skV; if (!v) v = co.skV = { rx, cur: rx.b, prev: rx.b, at: 0, ha: -Math.PI / 2, pf: [], n: rx.n };
    if (v.rx !== rx) { const o = v.rx; if (rx.b[0] !== v.cur[0] || rx.b[1] !== v.cur[1]) { v.prev = Math.abs(rx.b[0] - v.cur[0]) + Math.abs(rx.b[1] - v.cur[1]) === 1 ? v.cur : rx.b; v.cur = rx.b; v.at = now; } else if (rx.b.length !== v.cur.length) { v.cur = v.prev = rx.b; }
      if (rx.n > o.n) { sfx.eat(); fx.vib(14); v.pf.push({ x: px(rx.b[0]), y: py(rx.b[1]), t: now, s: '+' + (rx.n - o.n) }); } if (rx.p && (!o.p || o.p[2] !== rx.p[2])) skHop(rx.p[0], rx.p[1]); if (rx.g && !o.g) { sfx.tick(); fx.vib(18); }
      if (rx.m && (!o.m || o.m[0] !== rx.m[0])) { const [, k, id] = rx.m, n = id ? pname(id) : ''; if (k === 'save') { skBan(`🦸 ${n} 救了大家！`, '', 'win', 1300); sfx.ok(); } else if (k === 'gold') { skBan('金苹果！+2', '', 'win', 1200); sfx.win(); } else if (k === 'heart') { skBan('❤️ 多一条命', '', 'win', 1300); sfx.win(); } else if (SK_P[k]) { skBan(`${SK_P[k][0]} ${n} ${k === 'b' ? '踩刹车！' : '剪了尾巴！'}`, '', 'win', 1200); k === 'b' ? sfx.rope() : sfx.flip(); } } v.rx = rx; const mid = $('#coMid'); if (mid) mid.textContent = `🍎 ${rx.n}/${g.need}`; const cd = $('#skCd'), p = (g.pw || {})[me.id]; if (cd && p) { const l = rx.c ? rx.c[p === 'b' ? 0 : 1] : 0; cd.style.transform = `scaleY(${(l / SK_P[p][2]).toFixed(2)})`; } }
    const dt = Math.min(0.05, (now - (v.t || now)) / 1000), c = v.cur, n = c.length / 2, u = v.at && !rx.w ? clamp((now - v.at) / 1000 / (rx.s || 0.4), 0, 1) : 1, P = []; v.t = now; const c1 = n > 1 ? 2 : 0, pl = v.prev.length === c.length ? v.prev.slice(-2) : c.slice(-2); P.push([px(c[c1] + (c[0] - c[c1]) * u), py(c[c1 + 1] + (c[1] - c[c1 + 1]) * u)]); for (let i = 1; i < n; i++) P.push([px(c[i * 2]), py(c[i * 2 + 1])]); if (n > 1) P.push([px(pl[0] + (c[n * 2 - 2] - pl[0]) * u), py(pl[1] + (c[n * 2 - 1] - pl[1]) * u)]);
    let len = 0; const cum = [0]; for (let i = 1; i < P.length; i++) cum.push((len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))); const at = q => { q = clamp(q, 0, len); let i = 1; while (i < P.length - 1 && cum[i] < q) i++; const L = cum[i] - cum[i - 1] || 1, k = clamp((q - cum[i - 1]) / L, 0, 1), a = P[i - 1], b = P[i] || a; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[0] - b[0], a[1] - b[1]]; };
    const body = []; for (let i = 0; i < n; i++) body.push([c[i * 2], c[i * 2 + 1]]); const nd = (rx.q && rx.q[0]) || rx.d, run = g.ph === 'run' && rNow() >= g.st0 && !rx.w && !rx.o, near = run ? (skHit(g, body, nd) ? 1 : skHit(g, body, nd, 2) ? 2 : 0) : 0, D = SK_D[rx.d], hot = near === 1;
    if (hot) { const X = SK_X + (c[0] + SK_D[nd][0]) * C, Y = SK_Y + (c[1] + SK_D[nd][1]) * C; x.fillStyle = `rgba(255,50,40,${(0.45 + 0.3 * Math.sin(t * 22)).toFixed(2)})`; x.beginPath(); x.roundRect(X + 1, Y + 1, C - 2, C - 2, 6); x.fill(); }
    if (rx.a) skFruit(x, 'a', px(rx.a[0]), py(rx.a[1]), t); if (rx.sp) skFruit(x, rx.sp[0], px(rx.sp[1]), py(rx.sp[2]), t, rx.sp[3]);
    const cut = Math.max(0, len - C * 0.9), line = (w, col, dash) => { x.lineWidth = w; x.strokeStyle = col; x.lineCap = dash ? 'butt' : 'round'; x.lineJoin = 'round'; x.setLineDash(dash || []); x.beginPath(); x.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length && cum[i] < cut; i++) x.lineTo(P[i][0], P[i][1]); const e = at(cut); x.lineTo(e[0], e[1]); x.stroke(); }, tail = (r, col) => { x.fillStyle = col; x.beginPath(); for (let i = 1; i <= 6; i++) { const e = at(cut + (len - cut) * i / 6), R = r * (1 - i * 0.115); x.moveTo(e[0] + R, e[1]); x.arc(e[0], e[1], R, 0, 7); } x.fill(); }, K = rx.sl ? ['#1f5f8c', '#5fc4ee', 'rgba(24,104,160,.5)', 'rgba(220,248,255,.55)'] : ['#1c6a35', '#4fcf6b', 'rgba(20,120,54,.5)', 'rgba(214,255,190,.6)'];
    x.save(); x.translate(1, 5); line(21, 'rgba(30,64,18,.28)'); x.restore(); line(25, K[0]); tail(12.5, K[0]); line(20, K[1]); tail(10, K[1]); line(20, K[2], [8, 14]); x.save(); x.translate(-2.5, -4); line(4, K[3]); x.restore(); x.setLineDash([]);
    const men = g.ids.filter(id => (g.dirs[id] || []).length || (g.pw || {})[id]).map((id, i) => [id, C * (1.35 + i)]).filter(q => q[1] < len + 3).map(q => [q[0], at(q[1])]).sort((a, b) => a[1][1] - b[1][1]), hp = co.skHp || {}, bub = []; for (const [id, e] of men) { const h = hp[id], k = h ? (now - h[0]) / 360 : 9, y = e[1] + 6 - (k < 1 ? Math.sin(k * Math.PI) * 15 : 0); if (Math.abs(e[2]) > 0.5) (v.f = v.f || {})[id] = e[2] > 0 ? 1 : -1; chx2(x, id, e[0], y, 38, { wk: 2, even: true, shadow: false, anim: 'sit', mood: hot ? 'scared' : undefined, t: t + e[1] % 3, view: 'side', dir: (v.f || {})[id] || 1 }); if (h && now - h[0] < 750) bub.push([e[0], y - 45, h[1]]); }
    { const w = P[0], T = Math.atan2(D[1], D[0]); let q = T - v.ha; q = Math.atan2(Math.sin(q), Math.cos(q)); v.ha += q * Math.min(1, dt * 20); const f = rx.a ? Math.hypot(px(rx.a[0]) - w[0], py(rx.a[1]) - w[1]) : 99, op = f < C * 1.7 ? 1 : 0, sh = hot ? Math.sin(t * 60) * 1.3 : 0; x.save(); x.translate(w[0] + sh, w[1]); x.rotate(v.ha); if (!op && Math.sin(t * 2.6) > 0.55) { x.strokeStyle = '#e8324e'; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(15, 0); x.lineTo(23, 0); x.lineTo(27, -3); x.moveTo(23, 0); x.lineTo(27, 3); x.stroke(); }
      x.fillStyle = K[1]; x.strokeStyle = K[0]; x.lineWidth = 2.6; x.beginPath(); x.ellipse(1, 0, 17.5, 15, 0, 0, 7); x.fill(); x.stroke(); if (op) { x.fillStyle = '#7c1626'; x.beginPath(); x.ellipse(13, 0, 6.5, 8, 0, 0, 7); x.fill(); x.fillStyle = '#ff7f93'; x.beginPath(); x.ellipse(12, 0, 3.4, 4.6, 0, 0, 7); x.fill(); } else { x.fillStyle = K[0]; for (const s of [-1, 1]) { x.beginPath(); x.arc(14, s * 3.2, 1.3, 0, 7); x.fill(); } } x.fillStyle = 'rgba(255,120,150,.6)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(6.5, s * 11.5, 3.2, 2, 0, 0, 7); x.fill(); }
      const er = hot ? 7.2 : 6, pr = hot ? 2.1 : 3.3, a = rx.a ? Math.atan2(py(rx.a[1]) - w[1], px(rx.a[0]) - w[0]) - v.ha : 0; for (const s of [-1, 1]) { x.fillStyle = '#fff'; x.strokeStyle = K[0]; x.lineWidth = 1.8; x.beginPath(); x.arc(-1, s * 7.2, er, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#1b1020'; x.beginPath(); x.arc(-1 + (hot ? 0 : Math.cos(a) * 2.2), s * 7.2 + (hot ? 0 : Math.sin(a) * 2.2), pr, 0, 7); x.fill(); } x.restore(); if (hot) txt('!', w[0], w[1] - 27, 30, '#ff5a4a'); }
    for (const id in hp) { const [h, d] = hp[id], k = (now - h) / 420; if (k > 1) continue; x.globalAlpha = 1 - k; x.fillStyle = SK_D[d][4]; const a = SK_X - 5, b = SK_Y - 5, W = SK_W * C + 10, H = SK_H * C + 10; if (d === 'u') x.fillRect(a, b - 4, W, 9); else if (d === 'd') x.fillRect(a, b + H - 5, W, 9); else if (d === 'l') x.fillRect(a - 4, b, 9, H); else x.fillRect(a + W - 5, b, 9, H); x.globalAlpha = 1; if (!men.some(m => m[0] === id)) bub.push([d === 'l' ? 44 : d === 'r' ? SK_VW - 44 : SK_VW / 2, d === 'u' ? 52 : d === 'd' ? SK_VH - 52 : SK_VH / 2, d]); }
    for (const [X, Y, d] of bub) { const Q = clamp(X, 30, SK_VW - 30), Z = Math.max(16, Y); x.fillStyle = SK_D[d][4]; x.strokeStyle = '#2b1608'; x.lineWidth = 2; x.beginPath(); x.roundRect(Q - 19, Z - 13, 38, 25, 9); x.fill(); x.stroke(); x.fillStyle = '#2b1608'; x.font = '900 17px "Noto Sans SC","PingFang SC",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SK_D[d][3] + '！', Q + 3, Z); }
    v.pf = v.pf.filter(p => now - p.t < 800); for (const p of v.pf) { const k = (now - p.t) / 800; x.globalAlpha = 1 - k * k; txt(p.s, p.x, p.y - 20 - k * 26, 26, '#ffe45c'); x.fillStyle = '#ffe45c'; for (let i = 0; i < 8; i++) { const a = i * 0.785, r = 10 + k * 26; x.beginPath(); x.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 3 * (1 - k), 0, 7); x.fill(); } x.globalAlpha = 1; }
    const L = (g.st0 - rNow()) / 1000, sw = g.sw && rx.w && !g.dead && rNow() - g.sw.at < 3400 ? 1 : 0; if (g.ph !== 'run') return; if (L > 0 || sw) { x.fillStyle = 'rgba(26,14,6,.52)'; x.fillRect(SK_X, SK_Y, SK_W * C, SK_H * C); const m = SK_VH / 2; if (sw) { txt('🔀 换手！', SK_VW / 2, m - 66, 40, '#ffe45c'); if (fx.once('skSw:' + g.stage + ':' + g.try + ':' + g.sw.n + ':' + g.st0)) { sfx.whoosh(); fx.vib([30, 40, 30]); } } else txt(String(Math.max(1, Math.ceil(L))), SK_VW / 2, m - 66, 64, '#fff'); txt(my ? '你管' : '帮忙喊！', SK_VW / 2, m - 14, 20, '#fff'); if (my) { x.font = '900 46px sans-serif'; txt(my, SK_VW / 2, m + 26, 46, (g.dirs[me.id] || []).length ? SK_D[g.dirs[me.id][0]][4] : '#fff0c8', 300); } return; }
    if (rx.o) { x.fillStyle = 'rgba(26,14,6,.5)'; x.fillRect(SK_X, SK_Y, SK_W * C, SK_H * C); txt(`📡 ${pname(rx.o)} 断线了`, SK_VW / 2, SK_VH / 2 - 16, 27, '#fff', 290); txt('蛇停下来等，等一下分给别人按', SK_VW / 2, SK_VH / 2 + 20, 16, '#ffe45c', 290); return; } const B = co.skBn; if (B && now - B.t < B.ms) { const k = (now - B.t) / B.ms, a = Math.min(1, k * 9, (1 - k) * 6), h = B.b ? 74 : 46, Y = SK_VH * 0.3 - (1 - Math.min(1, k * 9)) * 10; x.globalAlpha = a; x.fillStyle = B.c === 'bad' ? 'rgba(150,24,30,.92)' : 'rgba(34,18,60,.86)'; x.beginPath(); x.roundRect(26, Y - h / 2, SK_VW - 52, h, 18); x.fill(); txt(B.a, SK_VW / 2, B.b ? Y - 15 : Y, 25, '#fff', 290); if (B.b) txt(B.b, SK_VW / 2, Y + 17, 17, '#ffe45c', 290); x.globalAlpha = 1; } if (rx.w && L <= 0 && rx.w < 1.6) txt('准备', SK_VW / 2, SK_VH * 0.55, 34, '#fff');
  }

  // ───────── 🚀 火箭升空：你的安全范围写在别人手机上 ─────────
  function rkTell(g) { const hs = coAct(g); g.tell = {}; if (hs.length > 1) hs.forEach((id, i) => (g.tell[id] = hs[(i + 1) % hs.length])); } // 谁告诉谁：只在「在的人」里面绕一圈
  n4Def('rocket', { icon: '🚀', name: '火箭升空', sub: '你的安全范围，写在别人的手机上', how: '每个人有一个压力表，数字会自己乱飘，用 ▲ ▼ 把它调回来。问题是：你要保持在多少到多少，只有另一个人的手机上有写！所以要一直问：「我的要多少？」「你的 40 到 60！」全部人都在安全范围里，火箭才会往上飞。有人跑出范围超过 4 秒，扣一条命。范围每几秒会换。飞到 100% 就过关。', color: '#5b6ee1', tip: '一个人玩的话，范围会直接给你看。', over: '💥 火箭爆了', fail: '每次范围换了，马上互相报一次' }, {
    setup(g) { g.key = 'rocket'; g.tl = 80; g.w = Math.max(12, 26 - g.stage * 3); g.zn = 0; this.zones(g); rkTell(g); },
    zones(g) { g.zone = {}; g.humans.forEach(id => (g.zone[id] = 8 + Math.floor(Math.random() * (84 - g.w)))); g.zn++; },
    tick(g) { const now = performance.now(), run = g.ph === 'run' && rNow() >= g.st0;
      if (g.zone[me.id] != null) { co.v = co.v == null ? 50 : co.v; const dt = Math.min(0.1, (now - (co.lt || now)) / 1000); co.lt = now; if (run) { co.dr = (co.dr || 0) + (Math.random() - 0.5) * 60 * dt; co.dr = clamp(co.dr, -9 - g.stage * 2, 9 + g.stage * 2); co.v = clamp(co.v + co.dr * dt, 0, 100); if (co.v <= 0 || co.v >= 100) co.dr *= -0.5; }
        const lo = g.zone[me.id], ok = co.v >= lo && co.v <= lo + g.w ? 1 : 0; co.okMe = ok; const el = $('#rkV'); if (el) el.textContent = Math.round(co.v); const nd = $('#rkN'); if (nd) nd.style.top = (100 - co.v) + '%';
        if (now - (co.sentR || 0) > 350) { co.sentR = now; if (role === 'host') { if (co.h) co.h.ok[me.id] = { ok, at: now }; } else bcast({ t: 'rk', id: me.id, ok }); } }
      if (role === 'host') { const h = n4Host(g, () => ({ alt: co.rx ? co.rx.a : 0, ok: {}, bad: {}, zt: 0 })); if (h.run) { const hs = coAct(g), oks = hs.filter(id => { const o = h.ok[id]; return o && o.ok && h.now - o.at < 1500; }); /* 不在的人不算（不然火箭永远不飞，还一直扣命） */ const frac = oks.length / hs.length; h.alt += h.dt * (frac === 1 ? 2.6 : frac >= 0.5 ? 0.5 : 0);
          for (const id of hs) { if (oks.includes(id) || awGone(id) > 0) h.bad[id] = 0; else { h.bad[id] = (h.bad[id] || 0) + h.dt; if (h.bad[id] > 4) { h.bad[id] = 0; n4Hurt('rocket'); } } }
          h.zt += h.dt; if (h.zt > Math.max(7, 13 - g.stage)) { h.zt = 0; save(st => { const q = st.g; if (q.ph !== 'run') return false; this.zones(q); }); }
          if (h.alt >= 100 && !h.fin) { h.fin = true; n4End('rocket', true); } }
        if (h.now - h.sent > 250) { h.sent = h.now; const p = { t: 'rh', a: Math.round(h.alt), o: g.humans.map(id => { const o = h.ok[id]; return o && o.ok && h.now - o.at < 1500 ? 1 : 0; }) }; bcast(p); co.rx = p; } }
      const rx = co.rx; if (rx) { const f = $('#rkF'); if (f) f.style.height = clamp(rx.a, 0, 100) + '%'; const mid = $('#coMid'); if (mid) mid.textContent = clamp(rx.a, 0, 100) + '%'; g.humans.forEach((id, i) => { const e = $(`[data-rko="${i}"]`); if (e) e.className = rx.o[i] ? 'ok' : 'no'; }); } },
    msg(m) { if (m.t === 'rh' && role !== 'host') co.rx = m; if (m.t === 'rk' && role === 'host' && co.h) co.h.ok[m.id] = { ok: m.ok, at: performance.now() }; },
    reset() { co.v = 50; co.dr = 0; }, mid: () => '0%', hint: () => '全部人都在范围里，火箭才会飞', next: s => `下一关：安全范围更窄，飘更快`,
    body(V, g, you) { const t = g.tell[you], solo = coAct(g).length < 2, mine = g.zone[you] != null;
      return `<div class="rkt"><div class="rkt-sky"><i id="rkF"></i><span>🚀</span></div><div class="rkt-main">${mine ? `<div class="rkt-g"><div class="rkt-bar"><i id="rkN"></i>${solo ? `<em style="top:${100 - g.zone[you] - g.w}%;height:${g.w}%"></em>` : ''}</div><div class="rkt-num"><small>你的压力</small><b id="rkV">50</b></div></div>` : '<p class="hint center">这局你在旁边看</p>'}
        ${t && !solo ? `<div class="rkt-tell"><small>告诉 ${avatar(t, 'sm')} <b>${esc(pname(t))}</b>（只有你看到）</small><b>${g.zone[t]} 到 ${g.zone[t] + g.w}</b></div>` : ''}<div class="rkt-all">${g.humans.map((id, i) => `<i data-rko="${i}" class="no">${avatar(id, 'sm')}</i>`).join('')}</div></div></div>${mine ? `<div class="tx-btns"><button class="btn big nohold" id="rkD">▼ 降</button><button class="btn big nohold" id="rkU">▲ 升</button></div>` : ''}`; },
    bind(V, g) { const adj = d => e => { e.preventDefault(); co.v = clamp((co.v == null ? 50 : co.v) + d, 0, 100); co.dr = (co.dr || 0) * 0.5; sfx.tap(); fx.vib(10); }; const u = $('#rkU'), d = $('#rkD'); if (u) u.onpointerdown = adj(4); if (d) d.onpointerdown = adj(-4); if (fx.once(`rk:${V.gid}:${g.stage}:${g.try}:z${g.zn}`) && g.zn > 1) { sfx.pop(); fx.toast('🔀 安全范围换了！快问'); } },
  });

  // ───────── 🪢 跳大绳：全部人一起跳，一个人绊到就扣命 ─────────
  n4Def('rope', { icon: '🪢', name: '跳大绳', sub: '绳子甩过来，全部人一起跳', how: '绳子一圈一圈甩过来，绳子到脚下的时候要刚好在空中。点画面（或者把手机往上甩一下）就是跳。有一个人被绊到，全队扣一条命（3 条）。全队一起跳够圈数就过关。越后面绳子越快，还会忽快忽慢。大家一起喊「一、二、跳！」', color: '#d9a82b', tip: '跳起来在空中大概半秒。', over: '🪢 被绊倒太多次', fail: '看绳子，不要看别人' }, {
    setup(g) { g.key = 'rope'; g.tl = 0; g.L = g.lives = Math.min(6, 2 + g.humans.length); g.need = 8 + g.stage * 4; g.per = Math.max(0.85, 1.6 - g.stage * 0.12); g.seed = Math.floor(Math.random() * 1e9); },
    perAt: (g, k) => (g.stage >= 3 ? g.per * (0.8 + ((Math.sin(k * 12.9898 + g.seed) * 43758.5453) % 1 + 1) % 1 * 0.5) : g.per),
    phase(g) { const now = performance.now(); if (role === 'host') { const h = co.h; if (!h) return null; return { k: h.k, f: h.f }; } const rx = co.rx; if (!rx) return null; let k = rx.k, f = rx.f + (now - rx.at) / 1000 / this.perAt(g, rx.k); while (f >= 1) { f -= 1; k++; } return { k, f }; },
    tick(g) { const now = performance.now(), run = g.ph === 'run' && rNow() >= g.st0;
      if (role === 'host') { const h = n4Host(g, () => (co.rx ? { k: co.rx.k, f: co.rx.f } : { k: 0, f: 0.56 })); if (h.run && !h.fin) { h.f += h.dt / this.perAt(g, h.k); if (h.f >= 1) { h.f -= 1; h.k++; if (h.k > g.need) { h.fin = true; n4End('rope', true); } } } if (h.now - h.sent > 300) { h.sent = h.now; const p = { t: 'rp', k: h.k, f: +h.f.toFixed(3) }; bcast(p); co.rx = { ...p, at: h.now }; } }
      const ph = this.phase(g); if (!ph || !run || !g.ids.includes(me.id)) return; const air = co.jt && now - co.jt < 520; if (now - (co.rt || now) > 700) co.lk = null; co.rt = now; // 绳子到脚下 = f 过 0.5。手机刚睡醒：中间甩过的不算他绊到
      if (co.lk == null) { co.lk = ph.k; co.lf = ph.f; } if ((ph.k === co.lk && co.lf < 0.5 && ph.f >= 0.5) || (ph.k > co.lk && co.lf < 0.5)) { if (!air && !(co.safe > now)) { co.safe = now + 1500; co.trip = now; sfx.err(); fx.vib([80, 40, 80]); if (role === 'host') n4Hurt('rope'); else bcast({ t: 'rm', id: me.id }); } else if (air) sfx.ok(); }
      co.lk = ph.k; co.lf = ph.f; },
    jump() { const now = performance.now(); if (co.jt && now - co.jt < 560) return; co.jt = now; sfx.tap(); fx.vib(15); bcast({ t: 'rj', id: me.id }); },
    msg(m) { if (m.t === 'rp' && role !== 'host') co.rx = { ...m, at: performance.now() }; if (m.t === 'rj') (co.oj = co.oj || {})[m.id] = performance.now(); if (m.t === 'rm' && role === 'host') { const now = performance.now(); co.trips = co.trips || {}; if (now - (co.trips[m.id] || 0) > 1200) { co.trips[m.id] = now; n4Hurt('rope'); } } },
    frame(g) { const x = coCanvas('n4Cv', 360, 380); if (!x) return; const now = performance.now(), ph = this.phase(g) || { k: 0, f: 0.56 }; x.fillStyle = '#263a5e'; x.fillRect(0, 0, 360, 380); x.fillStyle = '#3d6b3a'; x.fillRect(0, 300, 360, 80);
      const ang = ph.f * Math.PI * 2, ry = 170 - Math.cos(ang) * 132, front = Math.sin(ang) > 0, rope = () => { x.strokeStyle = front ? '#f5d90a' : '#a8901c'; x.lineWidth = front ? 6 : 4; x.beginPath(); x.moveTo(14, 170); x.quadraticCurveTo(180, ry * 2 - 170, 346, 170); x.stroke(); };
      if (!front) rope(); const n = g.ids.length, gap = Math.min(54, 300 / n);
      g.ids.forEach((id, i) => { const jt = id === me.id ? co.jt : isBot(id) ? (ph.f > 0.3 && ph.f < 0.62 ? now - 200 : 0) : (co.oj || {})[id], t = jt ? (now - jt) / 520 : 9, up = t < 1 ? Math.sin(t * Math.PI) * 62 : 0, px = 180 + (i - (n - 1) / 2) * gap, py = 298 - up, trip = id === me.id && co.trip && now - co.trip < 700;
        x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(px, 302, 16 - up / 8, 5, 0, 0, 7); x.fill(); x.fillStyle = pcolor(id); x.beginPath(); x.arc(px, py - 20, 19, 0, 7); x.fill(); if (id === me.id) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(); } coEmo(x, trip ? '😵' : pchar(id) || pname(id).slice(0, 1), px, py - 19, 22); });
      if (front) rope(); coEmo(x, '🧍', 10, 180, 30); coEmo(x, '🧍', 350, 180, 30);
      const mid = $('#coMid'); if (mid) mid.textContent = `${Math.min(ph.k, g.need)}/${g.need} 圈`; n4Count(x, g, 360, 380); },
    reset() { co.lk = null; co.jt = 0; co.oj = {}; }, mid: g => `0/${g.need} 圈`, hint: () => '绳子到脚下的时候要在空中', next: s => `下一关：${8 + s * 4} 圈，绳子更快${s >= 3 ? '，忽快忽慢' : ''}`,
    body: (V, g, you) => `<canvas id="n4Cv" class="co-cv n4 rp"></canvas>${g.ids.includes(you) ? `<button class="bo-pad nohold rp-j" id="rpJ">⬆<b>跳！</b><small>点这里，或者把手机往上甩</small></button>` : ''}`,
    bind() { const j = $('#rpJ'), c = $('#n4Cv'); const f = e => { e.preventDefault(); this.jump(); }; if (j) j.onpointerdown = f; if (c) c.onpointerdown = f; mot.onShake = () => this.jump(); },
  });
