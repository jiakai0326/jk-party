  // ═════════ 📈 大家的数据：「我」页、点朋友的个人卡、大厅「朋友今天」（2026-12-25）═════════
  // 数字全部来自服务器已经存的：party_stats（每个人每个游戏几局、赢几局、上次几时）、party_matches（勾勾乐评分）、挑战（chal.js 问好的）。没有的就不显示，不可以编。
  // 一次读完放在手机（pg.dp），「我」页和个人卡 5 分钟、大厅 10 分钟内不再问服务器；自己玩完一局直接加在手机这一份，也不用重读。
  // DP_ON.life = 还没存的那几样（每天几局、连续几天有来、跟谁一起、一局几分钟）。要先跑 docs/data_sql_draft.sql 才可以开；关着 = 不送、不问、不显示。
  const DP_ON = { life: true }; if (window.__dpOn) Object.assign(DP_ON, window.__dpOn);
  const DP_ME = 3e5, DP_HALL = 6e5, DP_BAD = 6e4, dp = { v: null, p: null, bad: 0, badH: 0, gid: null, t0: 0 };
  const dpHas = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(GAMES, k), dpLife = () => DP_ON.life && !!AUTH.user();
  // v = { at 几时读的, hat 评分几时读的, who 谁读的, rows: [[pid, 名字, 游戏, 局, 赢, 前三, 分, 上次]], hook: [[pid, 场, 评分, 最高]], mine 旧户口的纪录, life, keys 已经加过的局 }
  function dpV() { if (!dp.v) { const v = store.get('pg.dp', null); dp.v = v && Array.isArray(v.rows) && Array.isArray(v.hook) ? v : { at: 0, hat: 0, who: '', rows: [], hook: [], mine: null, life: null, keys: [] }; } return dp.v; }
  const dpLf = () => { const v = dpV(); return dpLife() && v.who === me.id ? v.life : null; }; // 「这 7 天、跟谁玩、今天赢过」是一个人自己的：换了人登入、新的还没载到，不可以拿上一个人的来写
  const dpKeep = () => store.set('pg.dp', dp.v), dpNew = (at, ttl) => at > 0 && at <= Date.now() && Date.now() - at < ttl;
  const dpRow = r => [String(r.pid), String(r.name || ''), String(r.game), +r.plays || 0, +r.wins || 0, +r.top3 || 0, +r.pts || 0, r.last_at || ''];
  function dpLoad(ttl) { // 不够新才问；同时叫几次只问一次；问不到就用旧的，一分钟后才再试
    const v = dpV(), own = v.who === me.id, t = Date.now(), a = t - dp.bad > DP_BAD && (!own || !dpNew(v.at, ttl)), b = t - dp.badH > DP_BAD && (!own || !dpNew(v.hat, ttl)); if (dp.p) return dp.p; if (OFF || !sb || !(a || b)) return Promise.resolve(v);
    const who = me.id, ask = (on, q) => (on ? Promise.resolve().then(q).catch(() => null) : null), ok = r => r && !r.error;
    dp.p = Promise.all([ask(a, () => sb.rpc('party_stat_board', { p_game: null })), ask(b, () => sb.rpc('party_match_board', { p_game: 'hook' })), ask(a && acct, () => sb.rpc('jk_mine', { p_token: acct.token })), ask(a && dpLife(), () => auClient().rpc('pp_life'))]).then(([s, h, m, l]) => {
      dp.p = null; if (who !== me.id) return AUTH.on && !AUTH.user() ? dpV() : dpLoad(ttl); /* 路上换了人登入：替现在这个人再问 */ if (!own) { v.mine = v.life = null; v.at = v.hat = 0; } v.who = who;
      if (a) { if (ok(s) && Array.isArray(s.data)) { v.rows = s.data.map(dpRow); v.at = Date.now(); } else dp.bad = Date.now(); if (ok(m)) v.mine = m.data || null; if (ok(l)) v.life = l.data || null; }
      if (b) { if (ok(h) && Array.isArray(h.data)) { v.hook = h.data.map(r => [String(r.pid), +r.n || 0, +r.rating || 0, +r.best || 0]); v.hat = Date.now(); } else dp.badH = Date.now(); }
      dpKeep(); return v;
    });
    return dp.p;
  }
  const dpRows = L => { const v = dpV(); if (v.who !== me.id || !Array.isArray(L)) return; v.rows = L.map(dpRow); v.at = Date.now(); dp.bad = 0; dpKeep(); }; // 「朋友排行」全部那页刚读到的：「我」页也用这一份，两页的数字才会一样
  function dpMine(k, game, rank, at) { // 自己刚玩完、服务器收到了：手机这一份也加上去（重开网页会再送一次，服务器不重复算，这里也不可以）
    const v = dpV(); if (v.who !== me.id || !v.at || v.keys.includes(k)) return; v.keys = [...v.keys, k].slice(-12); if (at < v.at) { v.at = 1; return dpKeep(); } /* 第一次送的回条不见、重送才成功，中间又读过排行：那份可能已经算了这一局。不自己加，下次打开重读 */
    let r = v.rows.find(x => x[0] === me.id && x[2] === game); if (!r) v.rows.push((r = [me.id, me.name || '', game, 0, 0, 0, 0, ''])); r[3]++; if (rank === 1) r[4]++; if (rank >= 1 && rank <= 3) { r[5]++; r[6] += 4 - rank; } r[7] = new Date().toISOString(); dpKeep();
  }
  const dpHookOld = () => { const v = dpV(); v.hat = 0; }; // 自己刚打完一场勾勾乐：下次打开才重读评分

  // ── 算 ──
  function dpList() { // 每个人加起来，分数高的在前面
    const P = new Map(); for (const [id, name, k, plays, wins, , pts, last] of dpV().rows) { let p = P.get(id); if (!p) P.set(id, (p = { id, name, plays: 0, wins: 0, pts: 0, last: '', g: [] })); p.plays += plays; p.wins += wins; p.pts += pts; if (last >= p.last) { p.last = last; p.name = name || p.name; } if (dpHas(k) && plays > 0) p.g.push({ k, plays, wins, last }); }
    const L = [...P.values()].filter(p => p.plays > 0).sort((x, y) => y.pts - x.pts || y.wins - x.wins || y.plays - x.plays); L.forEach((p, i) => { p.no = i + 1; p.g.sort((a, b) => b.plays - a.plays || b.wins - a.wins); }); return L;
  }
  const dpBest = g => g.filter(r => r.plays >= 2 && r.wins).sort((a, b) => b.wins / (b.plays + 2) - a.wins / (a.plays + 2) || b.plays - a.plays)[0] || null; // 最厉害：赢的比例，玩得太少的打折（2 局全赢不会赢过 20 局赢 16 局）
  function dpHook(id) { const H = dpV().hook, r = H.find(x => x[0] === id); if (!r || !r[1]) return null; const need = Math.max(0, 3 - r[1]); return { n: r[1], rate: r[2], best: r[3], need, no: need ? 0 : H.filter(x => x[1] >= 3).findIndex(x => x[0] === id) + 1 }; } // 跟评分页一样：3 场才有名次
  const dpOk = p => (p.ok == null ? p.done >= chTd.v.x.goal : p.ok); // 照真的米数看有没有做到，不是照画面上取两位的公里
  function dpChal(name) { // 现在这个挑战（挑战页问好的那一份，不另外问）。name = 朋友；不写 = 自己
    const v = chTd.v, u = chAvail() && chAu().user(); if (!v || !u || v.u !== u.id || v.on !== chToday()) return null; const p = v.x.ppl.find(q => (name == null ? q.me : !q.me && q.name === name)); return p ? { st: p.st || 0, ok: dpOk(p) } : null;
  }
  const dpDay = t => new Date(Date.parse(t) + 8 * 36e5).toISOString().slice(0, 10); // 马来西亚的哪一天
  function dpAgo(t) { const d = chNowT() - Date.parse(t), m = Math.floor(d / 6e4); if (!isFinite(d)) return ''; if (m < 2) return '刚刚'; if (m < 60) return m + ' 分钟前'; if (dpDay(t) === chToday()) return Math.floor(m / 60) + ' 小时前'; const n = Math.round((Date.parse(chToday()) - Date.parse(dpDay(t))) / 864e5); return n < 2 ? '昨天' : n < 60 ? n + ' 天前' : ''; }
  function dpToday() { // 朋友今天：谁做完挑战、谁玩了什么。赢了没有：全部局都赢 = 最后那局一定赢，才写「赢了」；其他只写「玩了」
    const on = chToday(), out = [], seen = new Set(), c = dpChal(), byN = new Map(), did = new Set(c ? chTd.v.x.ppl.filter(dpOk).map(p => p.name) : []); // 做完挑战的人只写一行
    for (const p of dpList()) { byN.set(p.name, p.id); if (p.id === me.id) continue; const g = p.g.filter(r => Date.parse(r.last) && dpDay(r.last) === on).sort((a, b) => (a.last < b.last ? 1 : -1)); if (g.length) { seen.add(p.id); if (!did.has(p.name)) out.push({ id: p.id, name: p.name, t: g[0].last, s: `${g[0].wins === g[0].plays ? '赢了' : '玩了'}${GAMES[g[0].k].name}${g.length > 1 ? `，还玩了 ${g.length - 1} 个` : ''}` }); } }
    out.sort((a, b) => (a.t < b.t ? 1 : -1)); const done = c ? chTd.v.x.ppl.filter(p => !p.me && dpOk(p)).map(p => ({ id: byN.get(p.name) || '', name: p.name, u: p, s: '做完今天的挑战' })) : [];
    const lf = dpLf(); if (lf && Array.isArray(lf.today)) for (const w of lf.today) { const o = out.find(x => x.id === w.pid); if (o && dpHas(w.game)) o.s = '赢了' + GAMES[w.game].name; } // 开了才有：今天赢过的
    return { n: seen.size, L: [...done.slice(0, 2), ...out].slice(0, 3) };
  }

  // ── 画（全部是不会动的 HTML / SVG）──
  const dpN = v => (v > 9999 ? (v / 1e4).toFixed(1) + '万' : String(v)), dpPct = r => Math.round((100 * r.wins) / r.plays);
  function dpFaceU(id, name) { const o = shPeople().find(u => u.id === id); if (o) return o; const L = dpLf() || {}, f = [...(L.mates || []), ...(L.today || [])].find(x => x.pid === id && x.ch) || (dpChal() && chTd.v.x.ppl.find(p => p.name === name && p.ch)); return f ? { id, ch: f.ch, cv: f.cv } : null; } // 知道他的人物才画，不知道就写第一个字
  const dpFace = (id, name) => { const u = id === me.id ? shMe() : dpFaceU(id, name); return u ? shAv(u) : shLet(name); };
  function dpSum(p, rank) { // 大结论：赢几成 + 几局
    const c = 2 * Math.PI * 42, q = p.wins / p.plays, few = p.plays < 5;
    return `<div class="gl dp-sum"><div class="dp-ring" role="img" aria-label="${p.plays} 局赢 ${p.wins} 局"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/>${p.wins ? `<circle class="v" cx="50" cy="50" r="42" stroke-dasharray="${(c * q).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 50 50)"/>` : ''}</svg><b>${few ? `${p.wins}/${p.plays}` : dpPct(p) + '%'}</b><small>赢</small></div>
      <div class="dp-big"><b>${dpN(p.plays)}<i>局</i></b><span>赢了 ${dpN(p.wins)} 局</span>${rank > 1 ? `<span class="no">朋友里第 ${p.no} 名</span>` : ''}</div></div>`;
  }
  const dpTile = (k, tag, sub) => `<button class="sh-gc" data-shg="${k}">${shCov(k)}<u class="dp-tag">${tag}</u><span class="tx"><b>${GAMES[k].name}</b><small>${sub}</small></span></button>`;
  function dpPop(not) { const n = {}; dpV().rows.forEach(r => { if (r[0] !== me.id) n[r[2]] = (n[r[2]] || 0) + r[3]; }); const ks = shKeys().filter(k => !not.includes(k)), hot = ks.filter(k => n[k]).sort((a, b) => n[b] - n[a]); return { hot, all: [...hot, ...shFeat().filter(k => ks.includes(k) && !n[k])] }; } // 朋友最常玩、我还没玩过的
  function dpTiles(p, mine) {
    const b = dpBest(p.g), m = p.g[0], T = []; if (b) T.push(dpTile(b.k, b.k === m.k ? '最厉害、最常玩' : '最厉害', `${b.plays} 局赢 ${b.wins}`)); if (m && (!b || b.k !== m.k)) T.push(dpTile(m.k, '最常玩', `玩了 ${m.plays} 局`));
    if (mine) { const k = dpPop(p.g.map(r => r.k)).hot[0]; if (k) T.push(dpTile(k, '还没试过', '朋友常玩')); } return T.length ? `<div class="dp-g3 n${T.length}">${T.join('')}</div>` : '';
  }
  function dpTwo(id, name, mine) { // 勾勾乐评分、挑战
    const h = dpHook(id), c = dpChal(mine ? null : name), T = [], el = (go, t, big, s) => (mine ? `<button class="gl dp-t" data-dpgo="${go}"><small>${t}</small><b>${big}</b><span>${s}</span></button>` : `<div class="gl dp-t"><small>${t}</small><b>${big}</b><span>${s}</span></div>`);
    if (h) T.push(el('hook', '勾勾乐评分', `${h.rate.toFixed(1)}<i>${gouGrade(h.rate)} 级</i>`, h.need ? `再打 ${h.need} 场上榜` : `第 ${h.no} 名，最高 ${h.best.toFixed(1)}`)); if (c && (c.st || mine)) T.push(el('chal', '挑战', c.st ? `${c.st}<i>天连续</i>` : '今天开始', c.ok ? '今天做完了' : '今天还没做完'));
    return T.length ? `<div class="dp-2 n${T.length}">${T.join('')}</div>` : '';
  }
  function dpBars(g) { // 常玩的游戏：长 = 玩几局，深色 = 赢的
    const L = g.slice(0, 4), top = L[0] && L[0].plays; if (L.length < 2) return ''; return `${shH('常玩的游戏', '<small><i class="dp-key"></i>赢的</small>')}<div class="gl dp-bars">${L.map(r => `<button data-shg="${r.k}"><span><b>${GAMES[r.k].name}</b><em>${r.plays} 局，赢 ${r.wins}</em></span><i style="width:${Math.max(6, (100 * r.plays) / top).toFixed(1)}%">${r.wins ? `<u style="width:${((100 * r.wins) / r.plays).toFixed(1)}%"></u>` : ''}</i></button>`).join('')}</div>`;
  }
  function dpLifeH() { // 这 7 天、连续几天有来、最常跟谁玩（DP_ON.life 开了才有）
    const l = dpLf(); if (!l || !Array.isArray(l.days)) return ''; const by = Object.fromEntries(l.days.map(d => [d.d, +d.n || 0])), D = Array.from({ length: 14 }, (_, i) => by[chToday(i - 13)] || 0), was = D.slice(0, 7).reduce((a, b) => a + b, 0), W = D.slice(7), now = W.reduce((a, b) => a + b, 0), top = Math.max(1, ...W), M = (l.mates || []).slice(0, 3); if (!now && !was) return '';
    const wd = i => '日一二三四五六'[new Date(chToday(i - 6) + 'T00:00:00Z').getUTCDay()];
    return `<div class="gl dp-wk"><div class="hd"><b>这 7 天 ${now} 局</b><span>${was ? (now === was ? '跟前 7 天一样' : `比前 7 天${now > was ? '多' : '少'} ${Math.abs(now - was)} 局`) : ''}</span></div><div class="bs">${W.map((n, i) => `<div class="${i === 6 ? 't' : ''}"><em>${n || ''}</em><i style="height:${n ? Math.max(6, Math.round((56 * n) / top)) : 2}px"></i><small>${i === 6 ? '今天' : wd(i)}</small></div>`).join('')}</div>${l.streak > 1 ? `<p>连续 <b>${l.streak} 天</b>有来</p>` : ''}</div>
      ${M.length ? `${shH('最常一起玩')}<div class="gl sh-rks">${M.map(q => `<button class="sh-rk" data-pu="${esc(q.pid)}">${dpFace(q.pid, q.name)}<b>${esc(q.name)}</b><strong>${+q.n || 0} 局</strong></button>`).join('')}</div>` : ''}`;
  }
  function dpNext() { // 还没玩过：下一步玩什么（朋友最常玩的；没有就精选）
    const P = dpPop([]), L = P.all.slice(0, 3); return `${shH('下一步玩什么', P.hot.length ? '<small>朋友最常玩</small>' : '')}<div class="sh-gg dp-nx">${L.map((k, i) => shCard(k, !i)).join('')}</div><p class="gl-mu cen dp-hint">玩完第一局，这里就有你的成绩</p>`;
  }
  // 「我」页：[上面我自己的, 下面朋友排行]。分两块，中间留给别的东西
  function dpMeH() {
    const v = dpV(), L = dpList(), p = L.find(q => q.id === me.id), rec = v.who === me.id && v.mine ? BOARD.filter(([k]) => v.mine[k] != null) : [];
    if (!v.at && !L.length) return dp.bad ? ['<p class="gl-mu cen sh-no">成绩暂时载不到，等一下再看</p>', ''] : ['<div class="gl dp-sum wait"></div>', ''];
    const row = q => { const my = q.id === me.id, t = my ? 'div' : 'button'; return `<${t} class="sh-rk ${my ? 'me' : ''}" ${my ? '' : `data-pu="${esc(q.id)}"`}><em>${q.no}</em>${dpFace(q.id, q.name)}<b>${my ? '你' : esc(q.name || '朋友')}</b><strong>${dpN(q.pts)} 分</strong></${t}>`; };
    return [p ? dpSum(p, L.length) + dpTiles(p, 1) + dpTwo(me.id, me.name, 1) + dpLifeH() + dpBars(p.g) : dpNext() + dpTwo(me.id, me.name, 1),
      `${rec.length ? shH('我的纪录') + `<div class="gl sh-rec">${rec.map(([k, t, f]) => `<div><span>${t}</span><b>${f({ v: v.mine[k] })}</b></div>`).join('')}</div>` : ''}${L.length ? `${shH('朋友排行', '<button id="shAllS">全部</button>')}<div class="gl sh-rks">${L.slice(0, 5).map(row).join('')}${p && p.no > 5 ? row(p) : ''}</div>` : ''}`];
  }
  const dpMeUp = () => shCalm('dpMe', dpMeGo), dpTdUp = () => shCalm('dpTd', dpTdGo); // 手指按着就等放开才换（shell.js）
  function dpMeGo() { const a = $('#shStT'), b = $('#shStat'); if (!a || !b || !shAlive() || shT !== 'me') return; const [x, y] = dpMeH(); if (a._h !== x) { a.innerHTML = a._h = x; dpBind(a); } if (b._h !== y) { b.innerHTML = b._h = y; dpBind(b); } }
  function dpBind(box) {
    shBindGames(box); box.querySelectorAll('[data-pu]').forEach(b => (b.onclick = () => { sfx.tap(); shPerson(b.dataset.pu); })); const a = box.querySelector('#shAllS'); if (a) a.onclick = () => { ui.sgame = ''; statsPage(); };
    box.querySelectorAll('[data-dpgo]').forEach(b => (b.onclick = () => { sfx.tap(); if (b.dataset.dpgo === 'hook') { ui.sgame = '@hook'; statsPage(); } else shGo('chal'); }));
  }
  function dpMe() { shGet(() => CHAL.today(), null); dpMeUp(); dpLoad(DP_ME).then(dpMeUp); }

  // 个人卡：点大厅的人、排行榜的人、朋友今天的人
  const dpCardH = id => { const L = dpList(), p = L.find(q => q.id === id), l = dpLf(), m = l && (l.mates || []).find(q => q.pid === id); return p ? `${dpSum(p, L.length)}${m && m.n ? `<p class="dp-tog">你们一起玩过 <b>${+m.n} 局</b></p>` : ''}${dpTiles(p)}${dpTwo(id, p.name)}` : dpTwo(id, (shPeople().find(u => u.id === id) || {}).name) + (dpV().at ? '<p class="gl-mu cen sh-no">还没有成绩，叫他一起玩一局</p>' : dp.bad ? '<p class="gl-mu cen sh-no">成绩暂时载不到，等一下再看</p>' : ''); };
  function dpCard(id) { const up = () => { const e = $('#dpPc'); if (!e || e.dataset.id !== id) return; const h = dpCardH(id); if (e._h !== h) { e.innerHTML = e._h = h; shBindGames(e); } }; up(); dpLoad(DP_ME).then(() => shCalm('dpCard', up)); spCard(id); }

  // 大厅：朋友今天
  function dpTodayH() { const T = OFF ? { L: [] } : dpToday(); return T.L.length ? `${shH('朋友今天', T.n > 1 ? `<small>${T.n} 个人玩过</small>` : '')}<div class="gl sh-rks dp-td">${T.L.map(r => `<button class="sh-rk" ${r.id ? `data-pu="${esc(r.id)}"` : 'data-dpgo="chal"'}>${r.u && r.u.ch ? shAv({ id: r.id, ch: r.u.ch, cv: r.u.cv }) : dpFace(r.id, r.name)}<span><b>${esc(r.name || '朋友')}</b><small>${r.s}</small></span>${r.t ? `<em>${dpAgo(r.t)}</em>` : '<em class="ok">✓</em>'}</button>`).join('')}</div>` : ''; }
  function dpSolo() { // 新来的人、朋友今天也没有人玩：大厅不要空空的，给他几个自己一个人就能玩的
    if (OFF || !dpNew(dpV().at, 864e5) || dpV().who !== me.id || dpList().some(p => p.id === me.id)) return ''; const L = shFeat().filter(k => GAMES[k].min <= 1 && shKeys().includes(k)).slice(0, 3); return L.length ? `${shH('先自己玩一局', '<small>不用等朋友</small>')}<div class="sh-gg dp-nx">${L.map((k, i) => shCard(k, !i)).join('')}</div>` : '';
  }
  function dpTdGo() { const e = $('#dpTd'); if (!e || !shAlive() || shT !== 'hall') return; const td = dpTodayH(), h = td || dpSolo(), c = $('#shTd'), top = !!h && !td && !shGet(() => CHAL.today() || CHAL.next(), null); if (c && !!e._top !== top) { top ? c.previousElementSibling.before(e) : c.after(e); e._top = top; } /* 没有挑战才放在「今天的挑战」上面；有份的，今天做了没比较重要，不可以被推到下面 */ if ((e._h || '') === h) return; e.innerHTML = e._h = h; dpBind(e); }
  function dpHall() { dpTdUp(); dpLoad(DP_HALL).then(dpTdUp); }
  setTimeout(() => { try { CHAL.on(() => { dpTdUp(); dpMeUp(); }); } catch {} }, 0);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && shAlive()) shT === 'hall' ? dpHall() : shT === 'me' && dpMe(); }); // 放着很久才回来：太旧就重新问（没过几分钟的不会问）

  // ── 开关后面：每一局送一行（谁、什么游戏、第几名、几分钟、几个人）。只有登入的人，存自己的 ──
  function dpSee(V) { if (!DP_ON.life || !V || V.phase !== 'play') { if (V) dp.gid = V.gid || 0; return; } if (dp.gid != null && dp.gid !== V.gid) dp.t0 = Date.now(); dp.gid = V.gid; } // 看到它开始才算得出几分钟；玩到一半才打开的不算
  function dpPlay(V) { const r = V.res; if (!dpLife()) return; const s = dp.t0 && r.t > dp.t0 ? Math.round((r.t - dp.t0) / 1000) : 0; dp.t0 = 0; try { auClient().rpc('pp_play_add', { p_m: `${V.code}:${r.gid}:${r.t}`, p_game: r.game, p_rank: r.rank[me.id] || 0, p_secs: s > 0 && s < 7200 ? s : null, p_n: r.ids.length }).then(() => {}, () => {}); } catch {} }
