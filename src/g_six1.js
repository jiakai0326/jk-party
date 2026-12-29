  // ═══ g_six1.js · 🕶️ 红蓝密码、🃏 Ban Luck、🧨 炸翻天：画面、揭晓、气氛（前缀 s6，样子在 six1.css）═══
  // 规则还在 app.js（GAMES.code / banluck / blast）。人物用 g_talk.js 的 tkMan / tkLive（一秒动 6 下，手机不会热），揭晓照房间的钟一步一步放行：
  // 🤫 结果一算好就存进房间，每部手机都已经有了。还没到那一步，view 给画面的东西里面就没有答案（s6CdNow、s6BlNow）。test/t_six1.js 会查
  const S6_HOLD = 1300, S6_AFT = 1700; // 红蓝密码：点了一个词，多久才翻开；翻开以后大字停多久
  // ───────── 一起喊：气泡、戳人（只送消息，不存房间）─────────
  const s6P = { k: '', p: {}, last: {}, cd: 0, poke: {} };
  function s6Bub(id, text, cls = '') { // 人头上的气泡
    const e = document.querySelector(`[data-tkm="${CSS.escape(id)}"]`), L = document.getElementById('fx'); if (!e || !L || document.hidden) return; const r = e.getBoundingClientRect(); if (!r.width) return;
    const old = s6P.last[id]; if (old) old.remove(); const d = document.createElement('div'); d.className = 's6-bub ' + cls; d.textContent = text; d.style.setProperty('--c', pcolor(id)); L.appendChild(d); s6P.last[id] = d; const w = d.offsetWidth / 2, x = clamp(r.left + r.width / 2, w + 6, innerWidth - w - 6), y = Math.max(30, r.top + r.height * 0.16);
    d.animate([{ transform: `translate(${x}px,${y + 14}px) translate(-50%,-100%) scale(.4)`, opacity: 0 }, { transform: `translate(${x}px,${y - 3}px) translate(-50%,-100%) scale(1.1)`, opacity: 1, offset: 0.12 }, { transform: `translate(${x}px,${y}px) translate(-50%,-100%) scale(1)`, opacity: 1, offset: 0.2 }, { transform: `translate(${x}px,${y}px) translate(-50%,-100%) scale(1)`, opacity: 1, offset: 0.85 }, { transform: `translate(${x}px,${y - 12}px) translate(-50%,-100%) scale(.9)`, opacity: 0 }], { duration: 1900, fill: 'both' }).onfinish = () => { d.remove(); if (s6P.last[id] === d) delete s6P.last[id]; };
  }
  const s6Hop = id => { const e = document.querySelector(`[data-tkm="${CSS.escape(id)}"]`); if (e) e.animate([{ transform: 'none' }, { transform: 'translateY(4px) scale(1.12,.82)' }, { transform: 'translateY(-16px) scale(.92,1.1)' }, { transform: 'scale(1.08,.9)' }, { transform: 'none' }], { duration: 420 }); };
  const S6_OUCH = ['看什么看', '不要戳我', '痒啦！', '再戳翻脸', '我很稳', '专心玩！', '哎哟', '手不要多'];
  function s6Poke(id, k) { s6Hop(id); s6Bub(id, k === 9 ? '够了！！😡' : S6_OUCH[k % S6_OUCH.length]); sfx.pop(); if (id === me.id) tkVib(30); } // 🥚 戳人：他会跳起来骂你，连戳五下就发火
  function s6PokeTap(id) { const n = Date.now(), o = s6P.poke[id] || (s6P.poke[id] = { n: 0, at: 0 }); if (n - o.at < 280) return; if (n - o.at > 3000) o.n = 0; o.at = n; o.n++; const k = o.n >= 5 ? 9 : Math.floor(Math.random() * 8); if (k === 9) o.n = 0; s6Poke(id, k); bcast({ t: 's6p', id: me.id, to: id, k }); }
  const s6Men = () => $$('[data-s6]').forEach(e => (e.onclick = () => s6PokeTap(e.dataset.s6)));
  const s6In = id => !!(S && S.players && S.players.some(p => p.id === id));
  function s6Msg(m) {
    if (!m || m.id === me.id || !s6In(m.id)) return;
    if (m.t === 's6p' && s6In(m.to)) s6Poke(m.to, m.k | 0);
    else if (m.t === 's6f') { if (m.i >= 0 && m.i < 25) s6P.p[m.id] = m.i | 0; else delete s6P.p[m.id]; s6Fing(); }
    else if (m.t === 's6h') s6Hey(m.id);
    else if (m.t === 's6s') s6Yell(m.id, m.k | 0);
  }
  // ═════════ 🕶️ 红蓝密码 ═════════
  function s6CdNow(g, pid, now) { // 现在可以看到什么：刚点的那张还没翻开之前，画面跟没点一样
    const p = g.lastPick, cap = g.cap.includes(pid), left = rev => [0, 1].map(t => g.key.filter((k, i) => k === t && !rev[i]).length);
    if (!p || !p.at || now - p.at >= S6_HOLD) { const all = g.ph === 'over' || cap; return { ...g, rem: left(g.rev), key: g.key.map((k, i) => (all || g.rev[i] ? k : null)) }; }
    const rev = g.rev.map((r, i) => (i === p.i ? false : r)), { winner, why, sc, ...x } = g;
    return { ...x, ph: 'flip', turn: p.tm, clue: p.clue, left: p.left, rev, at: p.at, hist: g.hist.map((h, i) => (i === g.hist.length - 1 ? { ...h, got: p.got } : h)), lastPick: { i: p.i, by: p.by, n: p.n, at: p.at }, rem: left(rev), key: g.key.map((k, i) => (cap || rev[i] ? k : null)) };
  }
  // 电脑：当队长会照类给线索（「动物 2」）；没有真人队员的队，电脑听得懂六成
  const S6_CAT = [['吃的', 0], ['动物', 1], ['用的', 2, 3], ['地方', 4], ['大自然', 5], ['人物', 6]], s6Cat = w => { const r = CD_ROWS.findIndex(L => L.includes(w)), c = S6_CAT.find(c => c.slice(1).includes(r)); return c ? c[0] : ''; };
  function s6BotClue(g, U = Math.random) { // 选「自己的最多、别人的最少」的那一类
    const t = g.turn, C = {}; g.words.forEach((w, i) => { const c = s6Cat(w); if (!c || g.rev[i]) return; const o = C[c] || (C[c] = { c, a: 0, b: 0 }); if (g.key[i] === t) o.a++; else o.b += g.key[i] === 3 ? 2 : g.key[i] === 2 ? 0.5 : 1; });
    const L = Object.values(C).filter(o => o.a && !g.words.includes(o.c)).sort((a, b) => b.a - b.b * 0.8 - (a.a - a.b * 0.8) + (U() - 0.5) * 0.6); return L.length ? [L[0].c, Math.min(3, L[0].a)] : ['随便猜', 1];
  }
  function s6BotGuess(g, U = Math.random) { // 回第几个词；-1 = 不猜了
    const h = g.hist[g.hist.length - 1], free = g.words.map((w, i) => i).filter(i => !g.rev[i]), any = L => L[Math.floor(U() * L.length)]; if (h && (h.got || 0) >= h.n) return -1;
    const cat = free.filter(i => s6Cat(g.words[i]) === g.clue.w); if (cat.length) return any(cat); if (U() < 0.62) return any(free.filter(i => g.key[i] === g.turn)); const i = any(free); return g.key[i] === 3 ? any(free) : i;
  }
  function s6CdBot() { // 只有房主跑
    const s = S && S.phase === 'play' && S.game === 'code' && S.g; if (!s || s.ph === 'over' || role !== 'host' || rNow() - s.at < 3400) return; const cap = s.cap[s.turn], gs = cdTeamIds(s, s.turn).filter(id => id !== cap);
    if (s.ph === 'clue' && isBot(cap)) { const [w, n] = s6BotClue(s); save(st => cdClue(st, cap, w, n)); }
    else if (s.ph === 'guess' && gs.length && gs.every(isBot)) { const i = s6BotGuess(s), k = s.hist.length + ':' + s.rev.filter(Boolean).length; save(st => { const g = st.g; if (g.ph !== 'guess' || g.hist.length + ':' + g.rev.filter(Boolean).length !== k) return false; return i < 0 ? cdPass(st) : cdGuess(st, gs[Math.floor(Math.random() * gs.length)], i); }); }
  }
  function s6Fing() { // 谁的手指指着哪个词（只换那几格，不用整页重画）
    const by = {}; for (const [id, i] of Object.entries(s6P.p)) (by[i] = by[i] || []).push(id); const g = S && S.game === 'code' && S.g; if (!g || !g.team) return;
    $$('.s6-c').forEach(c => { const L = by[c.dataset.cd] || [], f = c.querySelector('em'), ok = L.filter(id => g.team[id] === g.turn).length, h = L.slice(0, 4).map(id => avatar(id, 'sm ' + (g.team[id] === g.turn ? '' : 'foe'))).join(''); if (f && f.dataset.h !== h.length + ':' + L.join()) { f.innerHTML = h; f.dataset.h = h.length + ':' + L.join(); } c.classList.toggle('pt', ok > 0); c.classList.toggle('pt2', ok > 1); });
  }
  function s6Hey(id) { const g = S && S.phase === 'play' && S.game === 'code' && S.g; if (!g || g.ph !== 'clue') return; const c = g.cap[g.turn]; s6Hop(id); s6Bub(id, ['快点啦！', '天要亮了！', '睡着了吗？', '等到花都谢了'][Math.floor(Math.random() * 4)]); if (c === me.id) { tkVib([60, 50, 60]); fx.toast('⏰ ' + pname(id) + ' 在催你！'); sfx.err(); } else sfx.pop(); }
  const S6_KS = [['自己人！', 'g'], ['送给对面！', 'b'], ['路人', 'n'], ['炸弹！！', 'x']];
  function s6CdWin(g) { // 打完的奖：最好的线索、最准的人、帮对面最多的人、踩到炸弹的人
    const L = [], sc = Object.entries(g.sc || {}), top = k => sc.slice().sort((a, b) => b[1][k] - a[1][k])[0], h = g.hist.filter(h => (h.got || 0) >= 2 && h.by).sort((a, b) => b.got - a.got || b.n - a.n)[0], lp = g.lastPick, nm = id => `<b>${esc(pname(id))}</b>`;
    if (g.why === 'bomb' && lp) L.push([lp.by, '💣', `${nm(lp.by)} 一脚踩中「${esc(g.words[lp.i])}」`]); if (h) L.push([h.by, '🧠', `神线索「${esc(h.w)}」，一次中 ${h.got} 个`]); const f = top(1); if (f && f[1][1]) L.push([f[0], '🎁', `${nm(f[0])} 帮对面找了 ${f[1][1]} 个，对面感谢你`]); const o = top(0); if (o && o[1][0] > 1) L.push([o[0], '🎯', `${nm(o[0])} 最准，点中 ${o[1][0]} 个`]); return L.slice(0, 3);
  }
  function s6Code(V, A) {
    const g = V.g, isHost = role === 'host', my = g.team[V.you], inG = my != null, amCap = g.cap.includes(V.you), over = g.ph === 'over', flip = g.ph === 'flip', lp = g.lastPick, el = lp && lp.at ? Math.max(0, rNow() - lp.at) : 1e9, res = !flip && el < S6_HOLD + S6_AFT, wait = Math.max(0, rNow() - g.at), T = g.turn, mine = inG && my === T, TN = ['红队', '蓝队'], TC = ['red', 'blue'], K = `code:${V.gid}`;
    if (flip) tkHush(V); if (ui.cdK !== `${K}:${g.hist.length}:${g.ph}`) { ui.cdK = `${K}:${g.hist.length}:${g.ph}`; ui.cdSel = -1; } if (ui.cdN == null) ui.cdN = 2; if (!ui.cdM || ui.cdMK !== K + g.hist.length) { ui.cdM = []; ui.cdMK = K + g.hist.length; }
    const pk = `${K}:${g.hist.length}:${lp ? lp.n : 0}`; if (s6P.k !== pk) { s6P.k = pk; s6P.p = {}; } // 换人、翻了一张：手指全部收起来
    const canPick = g.ph === 'guess' && mine && !amCap && !res, canFool = g.ph === 'guess' && inG && !mine && !amCap && !res, plan = g.ph === 'clue' && mine && amCap && !res, good = lp && lp.k === lp.tm, h = g.hist[g.hist.length - 1], all = res && good && h && h.got === h.n && h.n > 1, more = res && good && h && h.got > h.n;
    const act = id => { const t = g.team[id], cap = g.cap[t] === id; if (over) return t === g.winner ? ['dance' + (1 + (id.charCodeAt(id.length - 1) % 3)), 'happy'] : g.why === 'bomb' ? ['ko', ''] : ['cry', '']; if (flip) return id === lp.by ? ['idle', 'scared'] : ['idle', 'wow'];
      if (res) { if (good) return t === lp.tm ? ['cheer', 'happy'] : ['idle', 'hurt']; if (lp.k === 2) return id === lp.by ? ['shrug', ''] : ['idle', t === lp.tm ? 'hurt' : 'smug']; return t === lp.tm ? (id === lp.by ? ['cry', ''] : ['idle', 'angry']) : ['cheer', 'happy']; }
      if (g.ph === 'clue') return cap && t === T ? ['idle', 'focus'] : wait > 40000 ? ['sleep', ''] : ['idle', '']; return t !== T ? ['idle', 'smug'] : cap ? ['idle', 'scared'] : ['point', 'focus']; };
    const man = (id, t) => { const [an, md] = act(id); return `<div class="s6-p ${id === g.cap[t] ? 'cap' : ''} ${flip && lp.by === id ? 'by' : ''}" data-s6="${esc(id)}">${id === g.cap[t] ? '<i>🕶️</i>' : ''}${tkMan(id, an, md, g.hist.length + g.ph + (lp ? lp.n : 0))}${tkNm(V, id)}</div>`; };
    const team = t => { const L = cdTeamIds(g, t), n = L.length, tot = t === g.first ? 9 : 8; return `<div class="s6-t ${TC[t]} ${T === t && !over ? 'on' : ''} ${over ? (g.winner === t ? 'win' : 'lose') : ''}"><div class="hd"><b>${TN[t]}${my === t ? '（你）' : ''}</b><u>${Array.from({ length: tot }, (_, i) => `<i class="${i < tot - g.rem[t] ? 'ok' : ''}"></i>`).join('')}</u><em>剩 ${g.rem[t]}</em></div><div class="mn n${n > 4 ? 6 : n > 2 ? 4 : 2}">${[g.cap[t], ...L.filter(id => id !== g.cap[t])].map(id => man(id, t)).join('')}</div></div>`; };
    const cards = g.words.map((w, i) => { const k = g.key[i], rev = g.rev[i], c = k == null ? '' : ['red', 'blue', 'neu', 'bomb'][k]; return `<button class="s6-c nohold ${rev ? 'rev' : ''} ${c} ${ui.cdSel === i || (plan && ui.cdM.includes(i)) ? 'sel' : ''} ${flip && lp.i === i ? 'up' : ''} ${w.length > 3 ? 'xl' : w.length > 2 ? 'long' : ''}" data-cd="${i}" ${rev ? `style="${tkSty(fx.t(K + ':r:' + i))}"` : ''}><span>${esc(w)}</span>${k === 3 && (rev || amCap || over) ? '<i>💣</i>' : ''}<em></em></button>`; }).join('');
    let mid = ''; const past = g.hist.slice(-4, over ? undefined : g.ph === 'clue' ? undefined : -1).map(h => `<i class="${TC[h.t]}">${esc(h.w)} ${h.got || 0}/${h.n}</i>`).join('');
    if (over) mid = `<div class="s6-m ${TC[g.winner]} over"><h3>${TN[g.winner]}赢了！</h3><p>${g.why === 'bomb' ? `${TN[1 - g.winner]}踩到炸弹，自己炸自己` : g.rem[1 - g.winner] > 4 ? '根本是碾压' : g.rem[1 - g.winner] === 1 ? '对面只差一个，好险！' : '自己人全部找到了'}</p></div>`;
    else if (g.ph === 'clue') mid = `<div class="s6-m ${TC[T]}"><p>${TN[T]}队长</p><h3 class="sm">${plan ? '你来给线索！' : `${esc(pname(g.cap[T]))} 在想${wait > 40000 ? '到睡着' : ''}<span class="s6-dot"></span>`}</h3></div>`;
    else mid = `<div class="s6-m ${TC[T]}"><p>${TN[T]}的线索 · 还可以猜 ${g.left} 次</p><h3 class="popin" style="${tkSty(fx.t(`${K}:cl:${g.hist.length}`))}">${esc(g.clue.w)}<b>${g.clue.n}</b></h3></div>`;
    const ov = flip ? `<div class="s6-ov"><div class="fc wait" style="${tkSty(el)}"><p>${esc(pname(lp.by))} 点了</p><b>${esc(g.words[lp.i])}</b><i>是…？</i></div></div>` : res ? `<div class="s6-ov"><div class="fc ${['red', 'blue', 'neu', 'bomb'][lp.k]}" style="${tkSty(el - S6_HOLD)}"><b>${esc(g.words[lp.i])}</b><u class="${S6_KS[good ? 0 : lp.k === 3 ? 3 : lp.k === 2 ? 2 : 1][1]}">${S6_KS[good ? 0 : lp.k === 3 ? 3 : lp.k === 2 ? 2 : 1][0]}</u><p>${good ? (more ? '还多赚一个！' : all ? '线索全中，心电感应' : `${TN[lp.tm]}继续猜`) : lp.k === 3 ? '全队一起飞上天' : lp.k === 2 ? '白点了，换对面' : `${TN[1 - lp.tm]}说谢谢`}</p></div></div>` : '';
    let say = '', btn = '';
    if (over) { const L = s6CdWin(g); btn = `${L.length ? `<div class="s6-aw">${L.map((x, i) => `<div style="--i:${i}">${avatar(x[0], 'sm')}<span>${x[1]} ${x[2]}</span></div>`).join('')}</div>` : ''}${isHost ? `<div class="row2"><button class="btn gold big" id="cdAgain">再来一局</button><button class="btn big" id="cdLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`}`; }
    else if (flip) say = '大家先不要讲话…'; else if (res) say = good ? '漂亮！' : lp.k === 2 ? '唉，可惜' : `${esc(pname(lp.by))}，你是对面派来的吧`;
    else if (plan) btn = `<div class="tk-say">点上面<b class="y">自己队的词</b>，想一个词把它们连起来</div><div class="cd-in"><input id="cdW" maxlength="8" placeholder="线索（一个词）" autocomplete="off" value="${esc(ui.cdW || '')}"><div class="lr-step"><button id="cdM" class="nohold">−</button><b id="cdNv">${ui.cdN}</b><button id="cdP" class="nohold">+</button></div></div><button class="btn gold big" id="cdGo">给线索，大声讲出来</button>`;
    else if (canPick) { say = ui.cdSel >= 0 ? `你指着「<b class="y">${esc(g.words[ui.cdSel])}</b>」，队友看得到` : '👆 点一个词给队友看，吵好了才翻'; btn = `<div class="row2"><button class="btn gold big ${ui.cdSel >= 0 ? '' : 'dis'}" id="cdPick">${ui.cdSel >= 0 ? `翻「${esc(g.words[ui.cdSel])}」` : '先指一个词'}</button><button class="btn big" id="cdEnd">不猜了</button></div>`; }
    else { say = !inG ? '这局你在旁边看' : g.ph === 'clue' ? (mine ? '等你们队长给线索，不要偷看他手机' : amCap ? '对面在想。你也先想好下一个线索' : '对面队长在想，盯着他的眼睛') : mine ? '你是队长：忍住！不可以点头，也不可以叹气' : amCap ? '你们的词，希望他们不要点到炸弹以外的 😏' : '😈 对面在猜。你也可以乱指一个，骗他们点错';
      if (g.ph === 'clue' && !amCap && inG && wait > 15000) btn += `<button class="btn big" id="cdHey">⏰ 催他快点！</button>`; if (isHost) btn += `<button class="link" id="cdSkip">卡住了，跳过这回合</button>`; }
    const L = el < S6_HOLD + S6_AFT ? [[0, () => { tkSnd.roll(1.1); sfx.flip(); tkVib(20); }], [500, () => tkSnd.heart(0.7)], [950, () => tkSnd.heart(1)], [S6_HOLD, () => { if (!lp || lp.k == null) return; const nice = lp.k === lp.tm; if (lp.k === 3) { tkSnd.crack(); sfx.boom(); fx.shake(); fx.flash('rgba(255,120,30,.7)'); tkVib([200, 60, 300]); } else if (nice) { tkSnd.good(); tkVib([30, 40, 30]); if (all || more) { fx.big(more ? '多赚一个！' : '心电感应！'); sfx.big(); fx.confetti(40); } } else if (lp.k === 2) { sfx.err(); tkVib(60); } else { tkSnd.evil(); fx.shake(); tkVib([80, 50, 80]); } }], [S6_HOLD + S6_AFT, null]] : [];
    const L2 = L.length || g.ph !== 'clue' ? [] : [[15000, null], [40000, null]];
    const html = `<div class="tk s6 s6-code ${amCap || over ? 'key' : ''} p-${g.ph} t${over ? g.winner : T}" data-c="${tkC(el, L)}${tkC(wait, L2)}"><div class="tk-sc"><div class="s6-ts">${team(0)}${team(1)}</div>${mid}<div class="s6-g ${canPick || canFool || plan ? 'pick' : ''}">${cards}${ov}</div>${past ? `<div class="s6-h">${past}</div>` : ''}</div><div class="bar tk-bar">${say ? `<div class="tk-say">${say}</div>` : ''}${btn}</div></div>`;
    return { html, bind() {
      tkLive('code', over ? 8 : 0); s6Men(); s6Fing(); if (L.length) tkRun(`${K}:p${lp.n}`, el, L); else tkRun(`${K}:w${g.hist.length}`, wait, L2);
      on('cdAgain', lobby.start); on('cdLobby', lobby.toLobby); on('cdSkip', () => confirm('跳过这个回合？') && A.skip()); on('cdHey', () => { const n = Date.now(); if (n - s6P.cd < 2500) return; s6P.cd = n; s6Hey(me.id); bcast({ t: 's6h', id: me.id }); });
      const w = $('#cdW'); if (w) w.oninput = () => (ui.cdW = w.value); const nv = d => { ui.cdN = clamp(ui.cdN + d, 1, 9); const e = $('#cdNv'); if (e) e.textContent = ui.cdN; sfx.tap(); }; on('cdM', () => nv(-1)); on('cdP', () => nv(1));
      on('cdGo', () => { const tx = (ui.cdW || '').trim(); if (!tx) return fx.toast('先打一个词当线索'); if (g.words.includes(tx)) return fx.toast('不可以用桌上的词'); ui.cdW = ''; sfx.ok(); A.clue(tx, ui.cdN); });
      $$('[data-cd]').forEach(b => (b.onclick = () => { const i = +b.dataset.cd; if (g.rev[i]) return; if (plan) { if (g.key[i] !== my) return sfx.err(); ui.cdM = ui.cdM.includes(i) ? ui.cdM.filter(x => x !== i) : [...ui.cdM, i]; if (ui.cdM.length) ui.cdN = ui.cdM.length; sfx.tap(); return render(); } /* 队长先圈好自己的词，数字自动跟着 */
        if (!canPick && !canFool) return; const off = s6P.p[me.id] === i; if (off) delete s6P.p[me.id]; else s6P.p[me.id] = i; bcast({ t: 's6f', id: me.id, i: off ? -1 : i }); sfx.tap(); tkVib(10); if (canPick) { ui.cdSel = off ? -1 : i; render(); } else s6Fing(); }));
      on('cdPick', () => { const i = ui.cdSel; if (i < 0) return fx.toast('先点一个词'); ui.cdSel = -1; A.guess(i); }); on('cdEnd', A.pass);
      if (g.ph === 'guess' && fx.once(`${K}:c${g.hist.length}`)) { sfx.go(); if (!amCap && mine) fx.vib(50); } if (g.ph === 'clue' && mine && amCap && !res && fx.once(`${K}:me${g.hist.length}`)) { tkSnd.turn(); fx.vib([50, 50, 50]); }
      if (over && !res && fx.once(K + ':over')) { if (my === g.winner) { sfx.big(); fx.confetti(); } else sfx.lose(); } if (isHost && !cdT) cdT = setInterval(s6CdBot, 700);
    } };
  }
