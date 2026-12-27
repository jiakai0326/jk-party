  // ═════════ 合作通关（第四批）：14 个新的配合游戏 ═════════
  // 「按」的那一类共用一套：手机按 → 告诉房主 → 房主判对错。画面的字和按钮每个游戏自己写。
  const CZ = {};
  const czOk = (g, id, text) => { g.got += 1; if (id && !isBot(id)) g.okBy[id] = (g.okBy[id] || 0) + 1; g.last = { k: (g.last ? g.last.k : 0) + 1, ok: true, t: text || '', by: id }; };
  const czBad = (st, g, id, text) => { g.last = { k: (g.last ? g.last.k : 0) + 1, ok: false, t: text || '', by: id }; coHurt(st, g, id); };
  const czSay = (g, text) => { g.last = { k: (g.last ? g.last.k : 0) + 1, ok: true, t: text, soft: 1 }; };
  function czTap(key, id, x) { // 裁判
    const g = coS(key), spec = CZ[key]; if (!co || !g || g.ph !== 'run' || Date.now() < coT0(g)) return;
    co.tapAt = co.tapAt || {}; const now = Date.now(); if (now - (co.tapAt[id + x] || 0) < 350) return; co.tapAt[id + x] = now;
    const stage = g.stage, tr = g.try;
    save(st => { const q = st.g; if (q.ph !== 'run' || q.stage !== stage || q.try !== tr) return false; if (spec.tap(st, q, id, x) === false) return false; if (q.ph === 'run' && q.got >= q.need) coClear(st, q, key); });
  }
  function czSend(key, x) { sfx.tap(); fx.vib(12); if (role === 'host') czTap(key, me.id, x); else bcast({ t: 'cz', k: key, id: me.id, x }); }
  function czTick(key, g) {
    if (g.ph !== 'run') return; coShowTime(coTimeLeft(g)); const spec = CZ[key];
    if (spec.local) spec.local(g);
    if (role !== 'host' || Date.now() < coT0(g)) return;
    if (Date.now() - coT0(g) > g.tl * 1000) { ptGid = S.gid; ptOnce(`cz:${key}:to:${g.stage}:${g.try}`, () => save(st => { const q = st.g; if (q.ph !== 'run') return false; coOver(st, q, 'time'); })); return; }
    if (spec.bot) { const a = spec.bot(g); if (a) { const k = 'b' + JSON.stringify(a) + ':' + (g.last ? g.last.k : 0) + ':' + g.got; co.at[k] = co.at[k] || Date.now() + 900 + Math.random() * 900; if (Date.now() > co.at[k]) { delete co.at[k]; czTap(key, a[0], a[1]); } } }
  }
  function czDef(key, meta, spec) {
    CZ[key] = spec; const setup = g => { g.got = 0; g.last = null; g.st0 = Date.now() + (g.ld = 1200); spec.setup(g); };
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
          const L = g.last, msg = L && L.t ? `<div class="cw-last ${L.soft ? '' : L.ok ? 'ok' : 'no'}">${L.t}</div>` : `<div class="cw-last">${Date.now() < coT0(g) ? '准备…' : spec.say ? spec.say(g, V.you) : '开始！'}</div>`;
          body = msg + spec.body(V, g, V.you, K); bar = `<div class="wait">${spec.hint ? spec.hint(g, V.you) : ''}</div>`;
        }
        return {
          html: `<div class="smain crew co cz-${key}">${coHead(g, spec.mid ? spec.mid(g) : `${g.got}/${g.need}`)}${body}</div><div class="bar">${bar}</div>`,
          bind() {
            coBindEnd(key, g, K);
            $$('[data-cz]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); if (g.ph !== 'run' || Date.now() < coT0(g) || b.disabled) return; if (spec.pre && spec.pre(g, V.you, b.dataset.cz) === false) return; b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 130 }); czSend(key, b.dataset.cz); }));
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
    setup(g) { const K = Math.min(12, 3 + g.stage * 2), cells = shuffle(Array.from({ length: 25 }, (_, i) => i)).slice(0, K); g.cell = cells; const hs = coAct(g); g.seer = cells.map((_, i) => hs[i % hs.length]); g.open = []; g.bad = []; g.need = K; g.tl = 50; g.st0 = Date.now() + (g.ld = 5200); },
    tap(st, g, id, x) { x = +x; if (g.open.includes(x) || g.bad.includes(x)) return false; const i = g.cell.indexOf(x); if (i < 0) { g.bad.push(x); czBad(st, g, id, `✗ ${esc(pname(id))} 按错格　-❤️`); return; } if (g.seer[i] === id && coAct(g).length > 1) return false; g.open.push(x); czOk(g, id, `✓ ${esc(pname(id))} 按对了`); },
    pre(g, you, x) { const i = g.cell.indexOf(+x); if (i >= 0 && g.seer[i] === you && coAct(g).length > 1) { fx.toast('这格是你看到的，要叫别人按'); sfx.err(); return false; } },
    local(g) { const sh = Date.now() < coT0(g) - 1000; if (sh !== co.mmS) { co.mmS = sh; render(); } },
    say: () => '记住你看到的！', hint: () => '你看到的格子自己不能按，讲给别人按', next: s => `下一关：要记 ${Math.min(12, 3 + s * 2)} 格`,
    body(V, g, you) { const show = Date.now() < coT0(g) - 1000;
      return `<div class="df-grid mn mm" style="--n:5">${Array.from({ length: 25 }, (_, i) => { const k = g.cell.indexOf(i), op = g.open.includes(i), bad = g.bad.includes(i), mine = k >= 0 && g.seer[k] === you; return `<button class="nohold ${op ? 'ok' : bad ? 'bad' : show && mine ? 'lit' : ''}" data-cz="${i}" ${op || bad || show ? 'disabled' : ''}>${op ? '✓' : bad ? '✗' : show && mine ? '★' : ''}</button>`; }).join('')}</div>${show ? '<p class="hint center">★ 是你看到的。记住，等下叫别人按</p>' : ''}`; },
  });

  // ═════ 下面 5 个是「一起动」的：房主算，大家看同一个画面 ═════
  const n4Count = (x, g, w, h) => { if (Date.now() < coT0(g) && g.ph === 'run') { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, h / 2 - 45, w, 90); x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.max(1, Math.ceil((coT0(g) - Date.now()) / 1000))), w / 2, h / 2); } };
  const n4Pt = (e, id, w, h) => { const c = $('#' + id); if (!c) return null; const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * w, y: (e.clientY - r.top) / r.height * h }; };
  function n4Def(key, meta, o) {
    const setup = g => { g.st0 = Date.now() + (g.ld = 3000); g.ev = null; o.setup(g); };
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
  const n4Host = (g, init) => { const key = g.stage + ':' + g.try, now = performance.now(); if (!co.h || co.h.key !== key) co.h = { key, last: now, sent: 0, ...init() }; const h = co.h, dt = Math.min(0.1, (now - h.last) / 1000); h.last = now; h.now = now; h.dt = dt; h.run = g.ph === 'run' && Date.now() >= coT0(g); if (h.run && g.tl && Date.now() - coT0(g) > g.tl * 1000 && !h.fin) { h.fin = true; n4End(g.key, !!g.surv); } return h; };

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
      const rx = co.rx, run = g.ph === 'run' && Date.now() >= coT0(g); if (rx) { const age = run ? Math.min(0.25, (performance.now() - rx.at) / 1000) : 0; co.sm = co.sm || []; for (let i = 0; i < g.n; i++) { const tx = rx.b[i * 4] + rx.b[i * 4 + 2] * age, ty = rx.b[i * 4 + 1] + rx.b[i * 4 + 3] * age, s = co.sm[i] || (co.sm[i] = { x: tx, y: ty }); if (Math.abs(ty - s.y) > 150) { s.x = tx; s.y = ty; } s.x += (tx - s.x) * 0.45; s.y += (ty - s.y) * 0.45; const o = g.own[i], mine = o === me.id, low = s.y > 340;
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
  const SK_D = { u: [0, -1, '⬆', '上'], d: [0, 1, '⬇', '下'], l: [-1, 0, '⬅', '左'], r: [1, 0, '➡', '右'] }, SK_W = 12, SK_H = 14;
  n4Def('snakec', { icon: '🐍', name: '一人一个方向', sub: '一条蛇，每个人只能按一个方向', how: '大家一起控制一条蛇，但是每个人手上只有一两个方向键（有人只有「上」，有人只有「左」）。要喊：「左！左！快按左！」吃到够多苹果就过关。撞墙或者咬到自己扣一条命（3 条）。越后面蛇越快，要吃的越多。', color: '#3aa35a', tip: '2 个人的话：一个管上下，一个管左右。', over: '🐍 蛇撞没命了', fail: '选一个人专门喊方向' }, {
    setup(g) { g.key = 'snakec'; g.need = 4 + g.stage * 2; g.tl = 0; const hs = coAct(g); g.dirs = czDeal(hs, shuffle(hs.length === 2 ? ['u', 'l'] : ['u', 'd', 'l', 'r']), 0); if (hs.length === 2) { const [a, b] = hs; const ud = g.dirs[a].includes('u') ? a : b, lr = ud === a ? b : a; g.dirs[ud] = ['u', 'd']; g.dirs[lr] = ['l', 'r']; } if (hs.length === 1) g.dirs[hs[0]] = ['u', 'd', 'l', 'r']; g.got = 0; },
    fresh: () => ({ body: [[5, 9], [5, 10], [5, 11]], dir: 'u', nd: 'u', acc: 0 }),
    apple(h) { for (let i = 0; i < 200; i++) { const a = [Math.floor(Math.random() * SK_W), Math.floor(Math.random() * SK_H)]; if (!h.body.some(b => b[0] === a[0] && b[1] === a[1])) return a; } return [0, 0]; },
    tick(g) { if (role !== 'host') return; const h = n4Host(g, () => { const f = this.fresh(), r = co.rx; if (r) { f.body = Array.from({ length: r.b.length / 2 }, (_, i) => [r.b[i * 2], r.b[i * 2 + 1]]); f.dir = f.nd = r.d; } return { ...f, ap: r ? r.a : this.apple(f), got: r ? r.n : 0, wait: r ? 1.2 : 0 }; }); if (!h.run) return; if (h.wait > 0) { h.wait -= h.dt; return; }
      h.acc += h.dt; const step = Math.max(0.2, 0.46 - g.stage * 0.035); let moved = false;
      while (h.acc >= step) { h.acc -= step; moved = true; h.dir = h.nd; const D = SK_D[h.dir], nx = h.body[0][0] + D[0], ny = h.body[0][1] + D[1];
        if (nx < 0 || ny < 0 || nx >= SK_W || ny >= SK_H || h.body.slice(0, -1).some(b => b[0] === nx && b[1] === ny)) { Object.assign(h, this.fresh()); h.wait = 1.2; n4Hurt('snakec'); break; }
        h.body.unshift([nx, ny]); if (nx === h.ap[0] && ny === h.ap[1]) { h.got++; h.ap = this.apple(h); const n = h.got; if (n >= g.need && !h.fin) { h.fin = true; n4End('snakec', true); } } else h.body.pop(); }
      if (moved || h.now - h.sent > 400) { h.sent = h.now; const p = { t: 'ns', b: h.body.flat(), a: h.ap, n: h.got, d: h.nd }; bcast(p); co.rx = p; } },
    turn(g, id, d) { const h = co.h; if (!h || !(g.dirs[id] || []).includes(d)) return; const D = SK_D[d], C = SK_D[h.dir]; if (D[0] === -C[0] && D[1] === -C[1]) return; h.nd = d; },
    msg(m) { const g = coS('snakec'); if (!g) return; if (m.t === 'ns' && role !== 'host') co.rx = m; if (m.t === 'nt' && role === 'host') this.turn(g, m.id, m.d); },
    frame(g) { const x = coCanvas('n4Cv', 360, 420); if (!x) return; const C = 30; x.fillStyle = '#10301c'; x.fillRect(0, 0, 360, 420); x.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < SK_W; i++) for (let j = 0; j < SK_H; j++) if ((i + j) % 2) x.fillRect(i * C, j * C, C, C);
      const rx = co.rx; if (rx) { x.fillStyle = '#fff'; coEmo(x, '🍎', rx.a[0] * C + 15, rx.a[1] * C + 16, 24); for (let i = rx.b.length / 2 - 1; i >= 0; i--) { x.fillStyle = i ? (i % 2 ? '#5fd37a' : '#4bbf66') : '#f5d90a'; x.beginPath(); x.roundRect(rx.b[i * 2] * C + 2, rx.b[i * 2 + 1] * C + 2, C - 4, C - 4, 8); x.fill(); } const hx = rx.b[0] * C + 15, hy = rx.b[1] * C + 15; x.fillStyle = '#111'; x.font = '900 16px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SK_D[rx.d][2], hx, hy + 1); const mid = $('#coMid'); if (mid) mid.textContent = `🍎 ${rx.n}/${g.need}`; }
      n4Count(x, g, 360, 420); },
    mid: g => `🍎 0/${g.need}`, hint: (g, you) => (g.dirs[you] ? '你只有这' + g.dirs[you].length + '个方向，别的要喊别人按' : '这局你在旁边看'), next: s => `下一关：要吃 ${4 + s * 2} 个，蛇更快，方向重新分`,
    body: (V, g, you) => `<canvas id="n4Cv" class="co-cv n4 sk"></canvas><div class="sk-who">${Object.entries(g.dirs).map(([id, ds]) => `<span>${ds.map(d => SK_D[d][2]).join('')} ${esc(pname(id))}</span>`).join('')}</div><div class="sk-pad">${(g.dirs[you] || []).map(d => `<button class="btn big nohold" data-sk="${d}">${SK_D[d][2]} ${SK_D[d][3]}</button>`).join('')}</div>`,
    bind(V, g) { $$('[data-sk]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); const d = b.dataset.sk; sfx.tap(); fx.vib(12); b.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 120 }); if (role === 'host') this.turn(g, me.id, d); else bcast({ t: 'nt', id: me.id, d }); })); },
  });

  // ───────── 🚀 火箭升空：你的安全范围写在别人手机上 ─────────
  function rkTell(g) { const hs = coAct(g); g.tell = {}; if (hs.length > 1) hs.forEach((id, i) => (g.tell[id] = hs[(i + 1) % hs.length])); } // 谁告诉谁：只在「在的人」里面绕一圈
  n4Def('rocket', { icon: '🚀', name: '火箭升空', sub: '你的安全范围，写在别人的手机上', how: '每个人有一个压力表，数字会自己乱飘，用 ▲ ▼ 把它调回来。问题是：你要保持在多少到多少，只有另一个人的手机上有写！所以要一直问：「我的要多少？」「你的 40 到 60！」全部人都在安全范围里，火箭才会往上飞。有人跑出范围超过 4 秒，扣一条命。范围每几秒会换。飞到 100% 就过关。', color: '#5b6ee1', tip: '一个人玩的话，范围会直接给你看。', over: '💥 火箭爆了', fail: '每次范围换了，马上互相报一次' }, {
    setup(g) { g.key = 'rocket'; g.tl = 80; g.w = Math.max(12, 26 - g.stage * 3); g.zn = 0; this.zones(g); rkTell(g); },
    zones(g) { g.zone = {}; g.humans.forEach(id => (g.zone[id] = 8 + Math.floor(Math.random() * (84 - g.w)))); g.zn++; },
    tick(g) { const now = performance.now(), run = g.ph === 'run' && Date.now() >= coT0(g);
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
    tick(g) { const now = performance.now(), run = g.ph === 'run' && Date.now() >= coT0(g);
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
