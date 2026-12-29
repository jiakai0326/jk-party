  // ═══ g_five1.js · 👀 眼力王、🎨 你画我猜、🎲 大话骰、🤝 想一样：画面、揭晓、气氛（前缀 f1，样子在 five1.css）═══
  // 规则还在 app.js（azDef('eye') / GAMES.draw / liar / same）。人物用 g_talk.js 的 tkMan / tkLive（一秒动 6 下），戳人、气泡用 g_six1.js 的 s6Bub / s6PokeTap。
  // 🤫 大话骰、想一样：结果一算好就存进房间。还没掀到那一杯、还没翻到那个答案，view 给画面的东西里面就没有（f1LrNow、f1SmNow）。test/t_five1.js 会查
  // ───────── 一起喊（只送消息，不存房间）─────────
  const F1_YL = {
    liar: ['吹牛！！', '开他！开他！', '真的啦！', '怕了吧？', '再叫大一点！', '喝！喝！喝！', '再来！', '快点啦！'],
    draw: ['这是什么鬼 😂', '像！！', '画清楚点！', '我知道了 😏', '很简单啊', '笑死我了', '看清楚啦！', '很近了！', '不是啦！', '灵魂画手！'],
    same: ['快点啦！', '想太久了吧', '跟我一样啊！', '我就知道！', '你们很奇怪', '默契满分！'],
  };
  let f1Y = {}, f1YAt = 0, f1YCd = 0;
  function f1Yell(id, k) { // 2.6 秒里面有一半的人喊同一句 = 全场一起喊
    const L = S && S.phase === 'play' && F1_YL[S.game], t = L && L[k]; if (!t) return; s6Hop(id); s6Bub(id, t, 'lg'); tkTone(300 + (id.charCodeAt(id.length - 1) % 9) * 32, 0.12, 0.16, { to: 520, w: 'triangle' });
    const n = Date.now(), key = S.game + k, o = (f1Y[key] = f1Y[key] || {}); o[id] = n; const W = Object.keys(o).filter(x => n - o[x] < 2600), hum = S.players.filter(p => !isBot(p.id) && isOn(p.id)).length; if (W.length < Math.max(2, Math.ceil(hum / 2)) || n - f1YAt < 3500) return; f1YAt = n; f1Y = {};
    fx.big(t); sfx.big(); fx.shake(); tkVib([40, 40, 40, 40, 90]); $$('[data-tkm]').forEach((e, i) => setTimeout(() => s6Hop(e.dataset.tkm), i * 45));
  }
  const f1Bar = (game, ks) => `<div class="f1-y">${ks.map(k => `<button class="nohold" data-f1y="${k}">${F1_YL[game][k]}</button>`).join('')}</div>`;
  const f1Say = k => { const n = Date.now(); if (n - f1YCd < 350) return; f1YCd = n; f1Yell(me.id, k); bcast({ t: 'f1y', id: me.id, k }); };
  const f1Bind = () => { $$('[data-f1y]').forEach(b => (b.onclick = () => f1Say(+b.dataset.f1y))); s6Men(); };
  function f1Msg(m) { if (!m || m.id === me.id || !s6In(m.id)) return; if (m.t === 'f1y') f1Yell(m.id, m.k | 0); else if (m.t === 's6p') s6Msg(m); }
  const f1Nm = id => `<b>${esc(pname(id))}</b>`, f1Aw = L => (L.length ? `<div class="s6-aw">${L.map((x, i) => `<div style="--i:${i}">${avatar(x[0], 'sm')}<span>${x[1]} ${x[2]}</span></div>`).join('')}</div>` : '');
  const f1Top = (o, min) => { const e = Object.entries(o || {}).filter(x => x[1] >= min && pname(x[0]) !== '?').sort((a, b) => b[1] - a[1])[0]; return e || null; }; // 谁最多（走掉的人不算）

  const f1Pod = (V, r) => `<div class="f1-pod">${[1, 0, 2].filter(i => r[i]).map(i => `<div class="r${i}" data-s6="${esc(r[i])}">${tkMan(r[i], ['cheer', 'wave', 'cry'][r.length < 3 && i ? 2 : i], ['happy', 'smug', 'hurt'][i], 'pod' + V.gid)}<u>${['🥇', '🥈', '🥉'][i]} ${esc(pname(r[i]))}</u></div>`).join('')}</div>`; // 结尾：前三名站台

  // ═════════ 🎲 大话骰 ═════════
  const F1_OP = 1300, F1_DARE = ['大喊三声「我是吹牛王」', '学一种动物叫', '夸赢的人三句', '用唱的讲一句话', '做一个最丑的鬼脸', '帮赢的人捶背 10 秒', '讲一个冷笑话', '下一局只可以用气音讲话', '学赢的人讲话', '站起来转三圈', '喝一口水，不可以笑', '对着左边的人说「你今天很帅」'];
  function f1LrPl(g) { // 掀杯子的次序：喊开的人先，叫的那个人最后
    const i = Math.max(0, g.ids.indexOf(g.res.by)), b = g.bid.by, L = [...g.ids.slice(i), ...g.ids.slice(0, i)].filter(id => id !== b); if (g.ids.includes(b)) L.push(b); const st = clamp(6400 / Math.max(1, L.length), 480, 1050); return { L, st, end: F1_OP + L.length * st + 500 };
  }
  const f1LrHit = (g, id) => (g.dice[id] || []).filter(d => d === g.bid.f || (g.bid.f !== 1 && d === 1)).length;
  function f1LrNow(g, pid, now, sk) { // 还没掀到的杯子、输赢、谁输几次都不给画面
    const mask = up => Object.fromEntries(g.ids.map(id => [id, id === pid || up.includes(id) ? g.dice[id] : null])); if (g.ph !== 'show') return { ...g, dice: mask([]) };
    const P = f1LrPl(g), el = Math.max(0, now - g.at); if (!g.at || el >= P.end || sk === g.t0 + ':' + g.round) return { ...g, up: g.ids };
    const up = P.L.slice(0, clamp(Math.floor((el - F1_OP) / P.st) + 1, 0, P.L.length)), { sc, res, ...x } = g; return { ...x, ph: 'open', up, dice: mask(up), lost: g.lost0 || {}, res: { by: res.by } };
  }
  function f1LrRec(st) { // 开了：记谁抓到、谁吹牛被抓、谁连赢（结尾的称号用）
    const g = st.g, R = g.res, sc = (g.sc = g.sc || {}), s = id => sc[id] || (sc[id] = { eye: 0, lie: 0, run: 0 }); s(R.winner).run++; s(R.loser).run = 0; if (!R.ok) { s(R.by).eye++; s(g.bid.by).lie++; }
  }
  const f1LrRisk = (b, n) => { const e = (n * 5) / (b.f === 1 ? 6 : 3), k = b.n - e; return k <= -1 ? ['r0', '很稳'] : k <= 0.7 ? ['r1', '有可能'] : k <= 2.2 ? ['r2', '有点悬'] : ['r3', '牛皮吹破了']; }; // 只看全场几粒骰子，跟谁手上有什么没有关系
  function f1LrWin(g) { // 开完的话：这一局好笑的事 + 今晚的称号
    const L = [], b = g.bid, R = g.res, own = f1LrHit(g, b.by), d = R.total - b.n; if (!R.ok && !own && g.dice[b.by]) L.push([b.by, '😂', `${f1Nm(b.by)} 手上一粒 ${b.f} 都没有，也敢叫`]); else if (!d) L.push([b.by, '🎯', `刚刚好 ${b.n} 个，${f1Nm(b.by)} 算过的吧`]); else if (d >= 3) L.push([R.by, '🤕', `多了 ${d} 个，${f1Nm(R.by)} 喊开喊到脸痛`]); else if (d === -1) L.push([b.by, '😭', `${f1Nm(b.by)} 就差一粒`]); else if (d <= -4) L.push([b.by, '🐂', `差 ${-d} 粒，${f1Nm(b.by)} 吹牛不用打草稿`]);
    const by = k => f1Top(Object.fromEntries(Object.entries(g.sc || {}).map(([id, s]) => [id, s[k]])), k === 'run' ? 3 : 2), r = by('run'), e = by('eye'), l = by('lie'), w = f1Top(g.lost, 3); if (r) L.push([r[0], '🔥', `${f1Nm(r[0])} 连赢 ${r[1]} 次，谁来挡他`]); if (w) L.push([w[0], '🍺', `${f1Nm(w[0])} 输了 ${w[1]} 次，走路都歪了`]); if (l) L.push([l[0], '🐂', `吹牛大王 ${f1Nm(l[0])}，被抓 ${l[1]} 次`]); if (e) L.push([e[0], '👁️', `火眼金睛 ${f1Nm(e[0])}，抓到 ${e[1]} 次`]); return L.slice(0, 2);
  }
  function f1Lr(V, A) {
    const g = V.g, isHost = role === 'host', n = g.ids.length, K = `liar:${V.gid}:${g.round}`, b = g.bid, R = g.res, open = g.ph === 'open', show = g.ph === 'show', bidding = g.ph === 'bid', cur = g.ids[g.turn], myTurn = bidding && cur === V.you, inG = g.ids.includes(V.you), P = open || show ? f1LrPl(g) : null, el = P ? Math.max(0, rNow() - g.at) : 0, wait = bidding ? Math.max(0, rNow() - g.at) : 0, up = g.up || [], sk = g.t0 + ':' + g.round;
    if (open) { V.players = V.players.map(p => (g.c0 && g.c0[p.id] != null ? { ...p, chips: g.c0[p.id] } : p)); tkHush(V); }
    if (ui.lrK !== K + ':' + (b ? b.n + '.' + b.f : '0')) { ui.lrK = K + ':' + (b ? b.n + '.' + b.f : '0'); ui.lrN = b ? (b.f < 6 ? b.n : b.n + 1) : Math.max(1, Math.round(n * 0.9)); ui.lrF = b ? (b.f < 6 ? b.f + 1 : 2) : 2; } // 上家叫了新的：我的选择跳到「刚好比他大一点」
    const maxN = n * 5; ui.lrN = clamp(ui.lrN, 1, maxN); const okBid = lrHigher(b, ui.lrN, ui.lrF), hit = d => d === b.f || (b.f !== 1 && d === 1), cnt = b && P ? up.reduce((s, id) => s + f1LrHit(g, id), 0) : 0, risk = b ? f1LrRisk(b, n) : null, chip = id => (V.players.find(p => p.id === id) || {}).chips ?? '';
    const lost = id => (g.lost || {})[id] || 0, drunk = id => Math.min(3, Math.floor(lost(id) / 2)), act = id => { const D = drunk(id);
      if (show) return id === R.winner ? ['dance' + (1 + (g.round % 3)), 'happy'] : id === R.loser ? (D > 1 ? ['ko', ''] : ['cry', 'hurt']) : ['cheer', 'happy']; if (open) return id === R.by ? ['point', 'angry'] : id === b.by ? ['idle', 'scared'] : ['idle', 'wow'];
      if (id === cur) return wait > 35000 ? ['sleep', ''] : ['idle', 'focus']; if (b && id === b.by) return ['idle', 'smug']; return ['idle', risk && risk[0] === 'r3' ? 'wow' : D > 1 ? 'hurt' : '']; };
    const man = id => { const [an, md] = act(id); return `<div class="mw d${show || open ? 0 : drunk(id)}">${tkMan(id, an, md, K + g.ph)}</div>`; }, beer = id => (lost(id) ? `<i class="br">🍺${lost(id) > 1 ? lost(id) : ''}</i>` : ''), said = id => (g.hist || []).filter(h => h.by === id).pop();
    const cls = id => `${show ? (id === R.loser ? 'lose' : id === R.winner ? 'win' : '') : bidding && id === cur ? 'turn' : ''} ${b && b.by === id && !show ? 'now' : ''} ${up.includes(id) ? 'up' : ''}`, tag = id => { const h = f1LrHit(g, id); return `<em class="ht ${h ? '' : 'z'}">${h ? '+' + h : '没有'}</em>`; };
    const cup = id => { const ds = up.includes(id) && g.dice[id]; if (ds) return `<div class="cp op">${ds.map(d => lrDie(d, hit(d) ? 'hit' : 'dim')).join('')}${tag(id)}</div>`; const h = !P && said(id); return `<div class="cp">${h ? `<span class="sy ${b && b.by === id ? 'now' : ''}">${h.n} 个 ${lrDie(h.f)}</span>` : bidding && id === cur ? '<span class="sy th">在想…</span>' : '<i class="f1-cup"></i>'}</div>`; };
    const oth = g.ids.filter(id => id !== V.you || !inG), m = oth.length, big = m > 8 ? 's' : m > 4 ? 'm' : m > 3 ? 'l' : m > 2 ? 'x' : 'xx', seats = oth.map(id => `<div class="f1-q ${cls(id)}" data-lr="${esc(id)}" data-s6="${esc(id)}">${beer(id)}${man(id)}${tkNm(V, id)}${cup(id)}</div>`).join('');
    const mine = inG && g.dice[V.you] ? `<div class="f1-me ${cls(V.you)}" data-lr="${esc(V.you)}"><div class="mm" data-s6="${esc(V.you)}">${beer(V.you)}${man(V.you)}</div><div class="md"><p><b>你的骰子</b><span>只有你看得到</span><i class="ch">${chip(V.you)}</i></p><div class="lr-mine ${bidding ? 'rolling' : ''}" style="--el:-${Math.round(fx.t(K))}ms">${g.dice[V.you].map((d, i) => lrDie(d, 'lg ' + (b && P ? (up.includes(V.you) ? (hit(d) ? 'hit' : 'dim') : '') : b && myTurn && hit(d) ? 'hit' : ''))).join('')}</div></div></div>` : '';
    let mid; if (show) { const d = R.total - b.n; mid = `<div class="f1-mid end ${R.ok ? 'ok' : 'no'}"><h3 style="${tkSty(el - P.end)}">${R.ok ? '真的有！' : '吹牛！'}</h3><div class="p">叫 ${b.n} 个 ${lrDie(b.f)}　全场 <b>${R.total}</b> 个${d > 0 ? `，多 ${d}` : d < 0 ? `，差 ${-d}` : '，刚好'}</div><span>${esc(pname(R.loser))} 输 ${g.bet} 给 ${esc(pname(R.winner))}</span></div>`; }
    else if (open) mid = `<div class="f1-mid op ${cnt >= b.n ? 'full' : ''}"><div class="p">${esc(pname(g.bid.by))} 叫 ${b.n} 个 ${lrDie(b.f)}</div><h3>${up.length ? `<i class="popin" style="${tkSty(el - F1_OP - (up.length - 1) * P.st)}">${cnt}</i><small>/ ${b.n}</small>` : '开！！'}</h3><u><i style="width:${Math.min(100, Math.round(cnt / b.n * 100))}%"></i></u><span>${!up.length ? '掀杯子…' : cnt >= b.n ? '够了！真的有！' : up.length === P.L.length ? '不够！！' : `还有 ${P.L.length - up.length} 杯`}</span></div>`;
    else mid = b ? `<div class="f1-mid"><div class="p">${esc(pname(b.by))} 叫</div><h3 class="popin" style="${tkSty(fx.t(ui.lrK))}">${b.n} 个 ${lrDie(b.f, 'lg')}</h3><span><em class="rk ${risk[0]}">${risk[1]}</em>全场 ${maxN} 粒 · 1 是百搭</span></div>` : `<div class="f1-mid"><div class="p">第 ${g.round} 局 · 全场 ${maxN} 粒骰子</div><h3 class="sm">${myTurn ? '你先叫！' : `${esc(pname(cur))} 先叫`}</h3><span>1 是百搭 · 输一次 ${g.bet}</span></div>`;
    const yell = f1Bar('liar', show ? [5, 6] : open ? [0, 2] : myTurn ? [3] : b && b.by === V.you ? [2, 3] : b ? [0, 1, 4] : [4, 7]);
    let bar; if (show) { const nx = isHost || V.you === R.loser; bar = `${f1Aw(f1LrWin(g))}<div class="tk-say f1-dr">罚 ${esc(pname(R.loser))}：<b class="y">${F1_DARE[(Math.round(g.t0 / 1000) + g.round * 5) % F1_DARE.length]}</b></div>${nx ? `<button class="btn gold big" id="lrNext">下一局（${R.loser === V.you ? '你' : esc(pname(R.loser))}先叫）</button>` : `<div class="wait">等 ${esc(pname(R.loser))} 罚完，开下一局</div>`}`; }
    else if (open) bar = `<div class="tk-say">${esc(pname(R.by))} 喊开了！一杯一杯掀</div><button class="link" id="lrSk">不等了，直接看结果</button>`;
    else if (myTurn) bar = `<div class="lr-pick"><div class="lr-step"><button id="lrM" class="nohold">−</button><b>${ui.lrN}</b><button id="lrP" class="nohold">+</button><span>个</span></div><div class="lr-faces">${[2, 3, 4, 5, 6, 1].map(f => `<button class="${ui.lrF === f ? 'on' : ''}" data-lrf="${f}">${lrDie(f)}</button>`).join('')}</div></div><div class="row2"><button class="btn gold big" id="lrBid" ${okBid ? '' : 'disabled'}>${okBid ? `叫 ${ui.lrN} 个 ${ui.lrF}` : '要比上家大'}</button>${b ? `<button class="btn big f1-op" id="lrOpen">开！</button>` : ''}</div>`;
    else bar = `<div class="wait">${inG ? '' : '这局你在旁边看。'}等 ${esc(pname(cur))} 叫<small>${b && inG ? '轮到你：叫更大，或者喊开' : '讲大声一点，看他会不会心虚'}</small></div>${isHost && !isBot(cur) ? `<button class="link" id="lrSkip">他不动，帮他叫</button>` : ''}`;
    const L = P ? [[0, () => { fx.big('开！！'); sfx.boom(); fx.shake(); tkVib([60, 40, 120]); tkSnd.roll(1.1); }], ...P.L.map((id, i) => [F1_OP + i * P.st, () => { sfx.flip(); const c = P.L.slice(0, i + 1).reduce((s, q) => s + f1LrHit(g, q), 0), h = f1LrHit(g, id); if (h) { tkTone(360 + c * 34, 0.22, 0.17, { w: 'triangle' }); tkVib(20); } else tkSnd.heart(0.6); if (c >= b.n && c - h < b.n) { fx.big('够了！'); tkSnd.good(); } }]), [P.end, () => { if (!show) return; const e = x => `[data-lr="${CSS.escape(x)}"] .tk-man`; if (!R.ok) fx.big('吹牛！！'); fx.shake(); fx.fly(e(R.loser), e(R.winner), 5, { gap: 70, dur: 600 }); if (R.winner === V.you) { sfx.win(); fx.confetti(40); tkVib([30, 40, 30]); } else if (R.loser === V.you) { sfx.lose(); fx.flash(); tkVib([120, 60, 160]); } else sfx.drum(); }]] : [], L2 = P ? [] : [[35000, null]];
    const html = `<div class="tk f1 f1-lr p-${g.ph}" data-c="${tkC(el, L)}${tkC(wait, L2)}"><div class="tk-sc"><div class="f1-pl ${big}">${seats}</div>${mid}${mine}${yell}</div><div class="bar tk-bar">${bar}</div></div>`;
    return { html, bind() {
      tkLive('liar', show ? 14 : 0); f1Bind(); if (P && !(show && ui.f1Sk === sk)) tkRun(`${K}:o`, el, L); else if (!P) tkRun(`${K}:w${ui.lrK}`, wait, L2);
      on('lrM', () => { ui.lrN = Math.max(1, ui.lrN - 1); sfx.tap(); render(); }); on('lrP', () => { ui.lrN = Math.min(maxN, ui.lrN + 1); sfx.tap(); render(); }); $$('[data-lrf]').forEach(x => (x.onclick = () => { ui.lrF = +x.dataset.lrf; sfx.tap(); render(); }));
      on('lrBid', () => { if (okBid) { sfx.chip(); A.bid(ui.lrN, ui.lrF); } }); on('lrOpen', () => { A.open(); }); on('lrNext', A.next); on('lrSkip', A.skip); on('lrSk', () => { ui.f1Sk = sk; render(); });
      if (bidding && fx.once(K + ':roll')) sfx.dice(); if (bidding && b && fx.once(ui.lrK + ':s')) { if (b.by !== V.you) sfx.chip(); s6Hop(b.by); s6Bub(b.by, `${b.n} 个 ${b.f}！`, 'lg'); if (risk[0] === 'r3') { sfx.err(); tkVib(30); } } if (myTurn && fx.once(ui.lrK + ':me')) { fx.vib(60); tkSnd.turn(); }
      if (isHost && !lrT) lrT = setInterval(() => { // 电脑轮到就自己叫（房主的手机帮它们）；有人叫太大，电脑也会起哄
        const s = S && S.phase === 'play' && S.game === 'liar' && S.g; if (!s || s.ph !== 'bid') return; const bk = `f1b:${S.gid}:${s.round}:${s.bid ? s.bid.n + '.' + s.bid.f : 0}`, bots = s.ids.filter(q => isBot(q) && s.bid && q !== s.bid.by);
        if (bots.length && f1LrRisk(s.bid, s.ids.length)[0] > 'r1' && rNow() - s.at > 700 && fx.once(bk) && Math.random() < 0.6) { const q = bots[Math.floor(Math.random() * bots.length)], k = [0, 1, 0, 4][Math.floor(Math.random() * 4)]; f1Yell(q, k); bcast({ t: 'f1y', id: q, k }); }
        const id = s.ids[s.turn]; if (isBot(id) && rNow() - s.at > 1400 + (s.round * 7 + s.turn * 13) % 9 * 150) save(st => (st.g.ph === 'bid' && st.g.ids[st.g.turn] === id ? lrBot(st, id) : false)); }, 400);
    } };
  }

  // ═════════ 🤝 想一样 ═════════
  // 「谁最…」的题：不用打字，点一个人。答案存成 @编号
  const SM_WHO = ['谁最会迟到', '谁手机最常没电', '谁最爱自拍', '谁最会放飞机', '谁吃最多', '谁睡最晚', '谁最容易哭', '谁讲话最大声', '谁最会撒娇', '谁最小气', '谁以后会最有钱', '谁开车最可怕', '谁最多秘密', '谁最会讲冷笑话', '谁最久才回讯息', '谁喝醉最好笑', '谁最像小孩子', '谁最怕鬼', '谁最会抢着买单', '谁最适合一起被困在荒岛', '谁唱歌最难听', '谁最懒', '谁最会装没事', '谁最多前任'];
  const F1_S0 = 1100, f1SmTx = (g, a) => (g.q.who && String(a)[0] === '@' ? pname(String(a).slice(1)) : a), f1SmWho = a => String(a).slice(1);
  function f1SmQ(st, g) { // 每两题来一题「谁最…」（三个人以上才有）
    if (g.ids.length < 3 || g.qi % 2) return null; if (!g.wo) g.wo = kt.fresh(st, 'samewho', SM_WHO.length, 12); return { t: SM_WHO[g.wo[(g.qi / 2 - 1) % g.wo.length]], who: 1, bot: [] };
  }
  function f1SmPl(g) { const G = smGroups(g).reverse(), n = G.length, st = clamp(6500 / Math.max(1, n), 620, 1250), at = G.map((_, i) => F1_S0 + i * st + (i === n - 1 && n > 1 ? 600 : 0)); return { G, at, end: (n ? at[n - 1] : F1_S0) + 1000 }; } // 人最少的先翻，最多的最后
  function f1SmNow(g, pid, now, sk) { // 还没翻到的答案、多少分都不给画面
    const hide = f => Object.fromEntries(Object.keys(g.ans).map(id => [id, id === pid || f(id) ? g.ans[id] : '?'])); if (g.ph === 'ask') return { ...g, ans: hide(() => false) };
    if (g.ph !== 'show') return g; const P = f1SmPl(g), el = Math.max(0, now - g.at); if (!g.at || el >= P.end || sk === g.t0 + ':' + g.qi) return g;
    const up = P.G.filter((_, i) => el >= P.at[i]).flatMap(x => x.ids), { pr, ln, all, ...x } = g; return { ...x, ph: 'flip', up, gain: null, ans: hide(id => up.includes(id)) };
  }
  function f1SmRec(g) { // 算分的时候顺便记：谁跟谁一样几次、谁自己一个人几次、被指几次
    const pr = (g.pr = g.pr || {}), ln = (g.ln = g.ln || {}), G = smGroups(g), h = g.ids.filter(id => !isBot(id)); for (const x of G) { if (x.ids.length === 1) ln[x.ids[0]] = (ln[x.ids[0]] || 0) + 1; for (let i = 0; i < x.ids.length; i++) for (let j = i + 1; j < x.ids.length; j++) { const k = [x.ids[i], x.ids[j]].sort().join('|'); pr[k] = (pr[k] || 0) + 1; } if (g.q.who && x.ids.length > 1) { const w = (g.wh = g.wh || {}), id = f1SmWho(x.show); if (!w[id] || w[id][0] < x.ids.length) w[id] = [x.ids.length, g.q.t]; } }
    if (G.length === 1 && G[0].ids.length === g.ids.length && h.length > 1) g.all = (g.all || 0) + 1;
  }
  function f1SmWin(g) {
    const L = [], p = Object.entries(g.pr || {}).filter(([k, v]) => v > 1 && k.split('|').every(id => pname(id) !== '?')).sort((a, b) => b[1] - a[1])[0]; if (p) { const [a, b] = p[0].split('|'); L.push([a, '💞', `最有默契：${f1Nm(a)} 和 ${f1Nm(b)}，一样 ${p[1]} 次`]); } const w = Object.entries(g.wh || {}).filter(x => pname(x[0]) !== '?').sort((a, b) => b[1][0] - a[1][0])[0]; if (w) L.push([w[0], '👉', `${f1Nm(w[0])}：${w[1][0]} 个人说他「${esc(w[1][1].replace(/^谁/, ''))}」`]);
    const l = f1Top(g.ln, 2); if (l) L.push([l[0], '👽', `${f1Nm(l[0])} 有 ${l[1]} 次没人跟他一样，外星人吧`]); if (g.all) L.push([g.ids[0], '🎆', `全部人一样 ${g.all} 次`]); return L.slice(0, 3);
  }
  function f1Sm(V, A) {
    const g = V.g, isHost = role === 'host', K = `same:${V.gid}:${g.qi}`, inG = g.ids.includes(V.you), mine = g.ans[V.you], ask = g.ph === 'ask', flip = g.ph === 'flip', show = g.ph === 'show', who = !!g.q.who, sk = g.t0 + ':' + g.qi, el = flip || show ? Math.max(0, rNow() - g.at) : 0, wait = ask ? Math.max(0, rNow() - g.at) : 0, n = g.ids.length;
    if (g.ph === 'over') {
      const r = g.ids.slice().sort((a, b) => (g.pts[b] || 0) - (g.pts[a] || 0)), aw = f1SmWin(g);
      return { html: `<div class="smain same f1-end"><div class="mini-list"><h3 class="podium">🤝 ${esc(pname(r[0]))} 最懂大家</h3>${f1Pod(V, r)}${r.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.pts[id] || 0} 分</b></div>`).join('')}${f1Aw(aw)}</div></div><div class="bar">${isHost ? `<div class="row2"><button class="btn gold big" id="smAgain">再来一局</button><button class="btn big" id="smLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`}</div>`,
        bind() { tkLive('same', 10); s6Men(); on('smAgain', lobby.start); on('smLobby', lobby.toLobby); if (fx.once(K + ':o')) { sfx.big(); fx.confetti(); } } };
    }
    const P = flip || show ? f1SmPl(flip ? { ...g, ids: g.up } : g) : null, tot = id => (g.pts[id] || 0) + (show && g.gain ? g.gain[id] || 0 : 0), big = n > 8 ? 's' : n > 6 ? 'm' : n > 4 ? 'l' : n === 3 ? 'x' : 'xx'; if (ask && ui.smK !== K) { ui.smK = K; ui.smW = ''; ui.smSel = null; }
    const pick = ask && who && inG && mine == null, man = (id, an, md, x = '', at = '') => `<div class="f1-q ${x}" ${at || `data-s6="${esc(id)}"`}>${tkMan(id, an, md, K + g.ph + an)}${tkNm(V, id)}</div>`;
    const q = `<div class="f1-sq ${who ? 'wq' : ''} popin" style="${tkSty(fx.t(K))}"><small>第 ${g.qi} / ${g.n} 题${who ? ' · 点一个人' : ''}</small><b>${esc(g.q.t)}</b>${ask ? `<span>${who ? '想想大家会指谁' : '想一想大家会答什么'}</span>` : ''}</div>`;
    let mid, bar, L = [], L2 = [];
    if (ask) {
      const hum = g.ids.filter(id => !isBot(id)), done = hum.filter(id => g.ans[id] != null).length; L2 = [[25000, null]];
      mid = `<div class="f1-pl ${big} ${pick ? 'can' : ''}">${g.ids.map(id => { const ok = g.ans[id] != null || isBot(id); return man(id, !ok && wait > 25000 ? 'sleep' : 'idle', ok ? 'smug' : 'focus', `${ok ? 'ok' : ''} ${pick && ui.smW === id ? 'sel' : ''}`, pick ? `data-smw="${esc(id)}"` : '').replace('</div>', `<i class="st">${ok ? '✓' : '…'}</i></div>`); }).join('')}</div>${mine != null ? `<div class="f1-mn"><small>你答了</small><b>${esc(f1SmTx(g, mine))}</b></div>` : ''}`;
      bar = pick ? `<button class="btn gold big ${ui.smW ? '' : 'dis'}" id="smGo">${ui.smW ? `就是${ui.smW === V.you ? '我自己' : ' ' + esc(pname(ui.smW))}！` : '先点一个人'}</button>` : inG && mine == null ? `<div class="dg-in"><input id="smIn" maxlength="12" placeholder="你的答案" autocomplete="off" enterkeyhint="send"><button class="btn gold" id="smGo">交</button></div>` : `<div class="wait">${inG ? `等其他人（${done} / ${hum.length}）` : '这局你在旁边看'}</div>${f1Bar('same', [0, 1])}${isHost ? '<button class="link" id="smShow">不等了，直接开答案</button>' : ''}`;
    } else {
      const G = P.G.slice().reverse(), left = flip ? g.ids.filter(id => g.ans[id] != null && !g.up.includes(id)) : [], full = !flip && G.length === 1 && n > 2 && G[0].ids.length === n, cn = G.length + (left.length ? 1 : 0), mc = cn > 4 || (cn > 2 && n > 6) ? 'k2' : cn < 3 ? 'k1' : '';
      const card = (x, i) => { const m = x.ids.length, hot = m > 1, t = f1SmWho(x.show), c = `${hot ? 'hit' : 'lone'} ${x.ids.includes(V.you) ? 'mine' : ''} ${ui.smSel === x.k ? 'sel' : ''} ${m > 3 ? 'wide' : ''}`; const em = `<em>${hot ? '+' + (m - 1) : '没人一样'}</em>`;
        if (who) return `<button class="f1-g w ${c}" data-smg="${esc(x.k)}">${tkMan(t, hot ? 'hit' : 'idle', hot ? 'wow' : 'smug', K + 'w' + m)}<span class="tx"><b>${esc(f1SmTx(g, x.show))}</b><u>${x.ids.map(id => avatar(id, 'sm')).join('')}</u></span>${em}</button>`;
        return `<button class="f1-g ${c}" data-smg="${esc(x.k)}"><span class="tx"><b>${esc(x.show)}</b>${em}</span><span class="mn m${m > 5 ? 6 : m > 3 ? 4 : 2}">${x.ids.map(id => `<i>${tkMan(id, hot ? (full || i === 0 ? 'dance' + (1 + (id.charCodeAt(id.length - 1) % 3)) : 'cheer') : 'cry', hot ? 'happy' : 'hurt', K + 's')}${tkNm(V, id)}</i>`).join('')}</span></button>`; };
      mid = `<div class="f1-gs ${mc} ${who ? 'wq' : ''}">${left.length ? `<div class="f1-g wt"><span class="tx"><b>？？？</b></span>${left.length > 5 || mc === 'k2' ? `<u>${left.map(id => avatar(id, 'sm')).join('')}</u>` : `<span class="mn m${left.length > 3 ? 4 : 2}">${left.map(id => `<i>${tkMan(id, 'idle', 'smug', K + 'w')}${tkNm(V, id)}</i>`).join('')}</span>`}</div>` : ''}${G.map(card).join('')}${!G.length && show ? '<div class="wait">这题没有人答</div>' : ''}</div>`;
      if (show) mid += `<div class="f1-tt">${g.ids.slice().sort((a, b) => tot(b) - tot(a)).map(id => `<span class="${id === V.you ? 'me' : ''}">${esc(pname(id))} <b>${tot(id)}</b></span>`).join('')}</div>`;
      bar = flip ? `<div class="tk-say">一个一个翻…</div><button class="link" id="smSk">不等了，直接看结果</button>` : `${f1Bar('same', [3, 4, 5])}${isHost ? `${G.length > 1 && !who ? `<div class="tk-say sm">${ui.smSel ? '再点另一个答案，合在一起' : '意思一样？点一个，再点另一个就合起来'}</div>` : ''}<button class="btn gold big" id="smNext">${g.qi >= g.n ? '看总分' : '下一题'}</button><div class="dg-own"><input id="smOwn" maxlength="20" placeholder="或者自己出下一题…" autocomplete="off"><button class="btn" id="smOwnGo">出这题</button></div>` : `<div class="wait">等房主出下一题</div>`}`;
      const PP = flip ? f1SmPl(S && S.g && S.g.ph === 'show' ? S.g : g) : P, N = PP.G.length; L = [[0, () => { tkSnd.roll(1); tkVib(20); }], ...PP.G.map((x, i) => [PP.at[i], () => { const m = x.ids.length, last = i === N - 1, t = who ? f1SmWho(x.show) : ''; sfx.flip(); if (m === 1) { tkTone(300, 0.25, 0.14, { to: 170, w: 'triangle' }); if (x.ids[0] === V.you) tkVib(80); return; } tkTone(420 + i * 60, 0.3, 0.16, { w: 'triangle' });
        if (m === n && n > 2) { fx.big('全部一样！！'); sfx.big(); fx.confetti(70); fx.shake(); tkVib([40, 40, 40, 40, 120]); } else if (last && who && m > 1) { fx.big(`就是 ${pname(t)}！`); sfx.boom(); fx.shake(); if (t === V.you) { fx.flash('rgba(255,215,94,.5)'); tkVib([80, 50, 160]); } } }]), [PP.end, () => { if ((g.gain || {})[V.you] > 0) { sfx.win(); fx.confetti(20); tkVib([30, 40, 30]); } else if (inG && mine != null) sfx.lose(); }]];
    }
    const html = `<div class="tk f1 f1-sm p-${g.ph}" data-c="${tkC(el, L)}${tkC(wait, L2)}"><div class="tk-sc">${q}${mid}</div><div class="bar tk-bar">${bar}</div></div>`;
    return { html, bind() {
      tkLive('same', show ? 12 : 0); f1Bind(); if (L.length && !(show && ui.f1Sk === sk)) tkRun(`${K}:o`, el, L); else if (ask) tkRun(`${K}:w`, wait, L2);
      on('smShow', A.show); on('smSk', () => { ui.f1Sk = sk; render(); }); $$('[data-smw]').forEach(b => (b.onclick = () => { ui.smW = b.dataset.smw; sfx.tap(); tkVib(10); render(); }));
      const send = () => { if (pick) { if (!ui.smW) return fx.toast('先点一个人'); sfx.ok(); return A.ans('@' + ui.smW); } const i = $('#smIn'); if (!i || !i.value.trim()) return; sfx.ok(); const v = i.value.replace(/^@+/, ''); i.blur(); A.ans(v); };
      on('smGo', send); const i = $('#smIn'); if (i) i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
      on('smNext', () => { ui.smSel = null; A.next(); }); on('smOwnGo', () => { const v = (($('#smOwn') || {}).value || '').trim(); if (!v) return fx.toast('先打题目'); ui.smSel = null; A.next(v); });
      $$('[data-smg]').forEach(b => (b.onclick = () => { if (!isHost || !show || who) return; const k = b.dataset.smg; if (!ui.smSel) ui.smSel = k; else if (ui.smSel === k) ui.smSel = null; else { const a = ui.smSel; ui.smSel = null; A.merge(a, k); } sfx.tap(); render(); }));
      if (ask && fx.once(K + ':q')) { sfx.pop(); if (who) tkSnd.turn(); }
      if (isHost && !smT) smT = setInterval(() => { const s = S && S.phase === 'play' && S.game === 'same' && S.g; if (s && s.ph === 'ask' && s.ids.every(isBot)) save(st => smShow(st)); }, 1500);
    } };
  }

  // ═════════ 🎨 你画我猜 ═════════
  // 猜错的话会冒在他头上（大家看得到）；打完重播一次怎样画的；最后有画展，可以点爱心
  const f1Pc = { k: '', a: {}, wr: [], pt: 0, ask: 0, sn: {} }; // a = 每一轮的笔画（这部手机看到的），wr = 这一轮猜错的
  const f1PcOn = gid => { if (f1Pc.k !== gid) { clearInterval(f1Pc.pt); Object.assign(f1Pc, { k: gid, a: {}, wr: [], pt: 0, ask: 0, sn: {} }); } };
  function f1DgKeep(gid, n) { f1PcOn(gid); if (dg && dg.strokes.some(Boolean)) f1Pc.a[n] = dg.strokes.filter(Boolean).map(s => ({ c: s.c, w: s.w, p: s.p })); } // 一轮完了：留着给画展
  function f1DgWrong(id, tx) { f1PcOn(S.gid); const t = String(tx).slice(0, 12); f1Pc.wr.push({ id, tx: t }); if (f1Pc.wr.length > 40) f1Pc.wr.shift(); s6Bub(id, t); s6Hop(id); if (document.documentElement.classList.contains('kb')) f1DgFly(pname(id) + '：' + t); }
  function f1DgFly(t) { const b = $('#dgBoard'); if (!b || document.hidden) return; const d = document.createElement('div'); d.className = 'f1-fly'; d.textContent = t; b.appendChild(d); const w = b.clientWidth; d.animate([{ transform: `translateX(${w}px)` }, { transform: 'translateX(-110%)' }], { duration: 4200 }).onfinish = () => d.remove(); } // 键盘开着看不到人：猜错的字从画的下面飘过去
  function f1DgTick(g, dr, left) { // 每 0.12 秒：谁猜到了（正在打字的时候不重画整页，只换这几格）
    $$('.f1-dm [data-tkm]').forEach(c => { const id = c.dataset.tkm, ok = !!g.got[id], an = id === dr ? 'idle' : ok ? 'cheer' : 'idle', md = id === dr ? (left < 10 ? 'scared' : 'focus') : ok ? 'happy' : left < 10 ? 'scared' : ''; if (c.dataset.an !== an) c.dataset.an = an; if (c.dataset.md !== md) c.dataset.md = md; const q = c.parentNode; if (q && q.classList && !!q.classList.contains('ok') !== ok) q.classList.toggle('ok', ok); });
    const t = $('#dgT'), c = Math.ceil(left); if (t && t.classList) t.classList.toggle('hot', left < 10); if (left < 6 && left > 0 && f1Pc.c !== c) { f1Pc.c = c; sfx.tick(); }
  }
  function f1DgInk(x, L, k = 1, upto = 1e9) { // 把笔画画到别的画布（画展、重播）
    x.fillStyle = '#fff'; x.fillRect(0, 0, 600 * k, 600 * k); x.lineCap = x.lineJoin = 'round'; let n = 0; for (const s of L) { const p = s.p; if (n >= upto || !p.length) break; x.strokeStyle = x.fillStyle = DG_COL[s.c] || '#1b1b1b'; x.lineWidth = s.w * k; x.beginPath(); if (p.length === 2) { x.arc(p[0] * k, p[1] * k, s.w * k / 2, 0, 7); x.fill(); } else { x.moveTo(p[0] * k, p[1] * k); for (let i = 2; i < p.length && n + i / 2 < upto; i += 2) x.lineTo(p[i] * k, p[i + 1] * k); x.stroke(); } n += p.length / 2; }
  }
  function f1DgPlay() { // 重播：两秒多看完整张画怎样来的
    clearInterval(f1Pc.pt); if (!dg || !dg.strokes.some(Boolean)) return; const L = dg.strokes.filter(Boolean), tot = L.reduce((a, s) => a + s.p.length / 2, 0), key = dg.key, t0 = performance.now(), ms = clamp(tot * 6, 900, 2600);
    f1Pc.pt = setInterval(() => { if (!dg || dg.key !== key || !S || !S.g || S.g.ph !== 'show') { clearInterval(f1Pc.pt); if (dg) dgRedraw(); return; } const k = (performance.now() - t0) / ms; if (k >= 1) { clearInterval(f1Pc.pt); return dgRedraw(); } f1DgInk(dg.ctx, L, 1, Math.max(1, Math.floor(k * tot))); }, 40);
  }
  const f1DgBad = w => { const seen = new Set(), z = x => [...x.tx].filter(ch => String(w).includes(ch)).length; return f1Pc.wr.filter(x => !seen.has(x.tx) && seen.add(x.tx)).sort((a, b) => z(a) - z(b) || b.tx.length - a.tx.length).slice(0, 3); }; // 最离谱的三个：跟答案一个字都不像的先
  function f1DgMsg(m) { // 画展：重开过网页的人没有前面的画，跟别人要
    if (!S || !S.g || S.game !== 'draw') return; if (m.t === 'f1q' && f1Pc.k === S.gid && f1Pc.a[m.n]) { const n = m.n, gid = S.gid, t0 = Date.now(); setTimeout(() => { if (S && S.gid === gid && f1Pc.a[n] && !(f1Pc.sn[n] >= t0)) { f1Pc.sn[n] = Date.now(); bcast({ t: 'f1a', g: gid, n, s: f1Pc.a[n].map(s => [s.c, s.w, s.p]) }); } }, Math.max(0, S.g.ids.indexOf(me.id)) * 260); } /* 有这张画的人照次序答，前面的人答了就不用再答 */
    if (m.t === 'f1a' && m.g === S.gid) f1Pc.sn[m.n] = Date.now();
    if (m.t === 'f1a' && m.g === S.gid && Array.isArray(m.s) && !f1Pc.a[m.n]) { f1PcOn(S.gid); f1Pc.a[m.n] = m.s.map(([c, w, p]) => ({ c, w, p })); f1DgGal(); }
  }
  function f1DgGal() { $$('[data-f1p]').forEach(c => { const L = f1Pc.a[c.dataset.f1p]; if (!c.getContext || !L) return; c.width = c.height = 300; f1DgInk(c.getContext('2d'), L, 0.5); if (c.parentNode && c.parentNode.classList) c.parentNode.classList.add('has'); }); }
  function f1Dg(V, A) {
    const g = V.g, isHost = role === 'host', dr = dgDrawer(g), amDr = dr === V.you, inG = g.ids.includes(V.you), K = `dg:${V.gid}:${g.rno}`, show = g.ph === 'show', pick = g.ph === 'pick', drawing = g.ph === 'draw', gs = g.ids.filter(id => id !== dr), n = g.ids.length; f1PcOn(V.gid);
    if (g.ph === 'over') {
      const rank = dgRank(g), lk = g.lk || {}, cnt = i => Object.values(lk).filter(x => x === i).length, log = (g.log || []).filter(x => x.w), best = log.slice().sort((a, b) => cnt(b.n) - cnt(a.n))[0], top = best && cnt(best.n) ? best : null;
      return { html: `<div class="smain draw f1-end"><div class="mini-list"><h3 class="podium">🏆 ${esc(pname(rank[0]))} 赢了</h3>${f1Pod(V, rank)}${rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.pts[id] || 0} 分</b></div>`).join('')}</div>${log.length ? `<div class="f1-gal"><h4>🖼️ 画展 <small>${top ? `灵魂画手：${esc(pname(top.d))}` : '点爱心，选出灵魂画手'}</small></h4><div class="ls">${log.map(x => `<button class="fr ${lk[V.you] === x.n ? 'on' : ''} ${top && top.n === x.n ? 'top' : ''}" data-dgl="${x.n}"><span class="pc"><canvas data-f1p="${x.n}"></canvas></span><b>${esc(x.w)}</b><small>${esc(pname(x.d))} · ${x.k ? x.k + ' 人猜到' : '没人看懂'}</small><i>❤️ ${cnt(x.n)}</i></button>`).join('')}</div></div>` : ''}</div><div class="bar">${isHost ? `<div class="row2"><button class="btn gold big" id="dgAgain">再来一轮</button><button class="btn big" id="dgLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`}</div>`,
        bind() { dgSetup(V); tkLive('draw', 10); s6Men(); on('dgAgain', lobby.start); on('dgLobby', lobby.toLobby); f1DgGal(); $$('[data-dgl]').forEach(b => (b.onclick = () => { const i = +b.dataset.dgl, x = log.find(q => q.n === i); if (!inG || !x) return; if (x.d === V.you) return fx.toast('不可以选自己画的'); sfx.pop(); tkVib(15); A.like(i); }));
          if (f1Pc.ask !== V.gid) { f1Pc.ask = V.gid; log.filter(x => !f1Pc.a[x.n]).forEach((x, i) => setTimeout(() => { if (S && S.gid === V.gid && S.g.ph === 'over' && !f1Pc.a[x.n]) bcast({ t: 'f1q', id: me.id, n: x.n }); }, 400 + i * 700)); }
          if (fx.once('dg:' + V.gid + ':over')) { if (rank[0] === V.you && n > 1) { sfx.big(); fx.confetti(); } else sfx.win(); } } };
    }
    const el = show ? Math.max(0, rNow() - g.at) : 0, big = n > 8 ? 's' : n > 5 ? 'm' : 'l', gotN = Object.keys(g.got).length;
    const head = `<div class="f1-dh"><span class="t" id="dgT">${drawing ? g.dur : ''}</span><b id="dgW">${pick ? '选词中…' : amDr || show ? esc(g.word || '') : ''}</b><span class="w">第 ${g.rno} / ${g.order.length} 轮<br>${amDr ? '你' : esc(pname(dr))}画</span></div>`;
    const act = id => (show ? (id === dr ? (gotN ? ['cheer', 'happy'] : ['shrug', '']) : g.got[id] ? ['cheer', 'happy'] : ['cry', 'hurt']) : pick ? (id === dr ? ['idle', 'focus'] : ['idle', '']) : g.got[id] ? ['cheer', 'happy'] : ['idle', id === dr ? 'focus' : '']);
    const men = `<div class="f1-dm ${big}">${[dr, ...gs].map(id => { const [an, md] = act(id); return `<div class="f1-q ${id === dr ? 'dr' : ''} ${g.got[id] ? 'ok' : ''}" data-s6="${esc(id)}">${tkMan(id, an, md, K + g.ph)}${tkNm(V, id)}${id === dr ? '<i class="st b">🖌️</i>' : '<i class="st">✓</i>'}${show && g.gain[id] ? `<i class="gn popin">+${g.gain[id]}</i>` : ''}</div>`; }).join('')}</div>`;
    let body, bar; const yl = amDr ? [6, 7, 8] : g.got[V.you] ? [3, 4, 5] : [0, 1, 2];
    if (pick) {
      body = amDr ? `<div class="f1-pk me"><h3>你来画！选一个词</h3>${g.opts.map((w, i) => `<button class="btn big" data-dgw="${esc(w)}" style="--i:${i}">${esc(w)}</button>`).join('')}<div class="dg-own"><input id="dgOwn" maxlength="10" placeholder="或者自己出题…" autocomplete="off"><button class="btn" id="dgOwnGo">用这个</button></div></div>` : `<div class="f1-pk w"><div class="em">🎨</div><h3>${esc(pname(dr))} 在选词</h3><p>${g.rno > 1 ? '下一张画马上来' : '准备好，等一下抢着猜'}</p></div>`;
      bar = `<div class="wait">${amDr ? '只可以画图，不可以写字。20 秒没选就用第一个' : '越早猜到，分越高'}</div>${isHost && !amDr ? `<button class="link" id="dgSkip">他不在，跳过他</button>` : ''}`;
    } else {
      const tools = amDr && drawing ? `<div class="dg-tools">${DG_COL.map((c, i) => `<button class="dg-c nohold" data-dgc="${i}" style="--c:${c}">${i === 6 ? '擦' : ''}</button>`).join('')}<span class="sp"></span><button class="dg-b nohold" id="dgW1">细</button><button class="dg-b nohold" id="dgW2">粗</button><button class="dg-b nohold" id="dgUndo">↩</button><button class="dg-b nohold" id="dgClr">清</button></div>` : '';
      const inp = drawing && !amDr && inG ? `<div class="dg-in" id="dgBox"><input id="dgIn" maxlength="12" placeholder="猜是什么…" autocomplete="off" enterkeyhint="send"><button class="btn gold" id="dgSend">猜</button><div class="dg-ok">✓ 你猜到了！看其他人乱猜</div></div>` : '', bad = show ? f1DgBad(g.word) : [];
      body = `${inp}<div class="dg-board ${amDr && drawing ? 'mine' : ''}" id="dgBoard">${show ? `<div class="f1-an" style="${tkSty(el)}"><small>${gotN === gs.length ? '全部猜到！' : gotN ? `${gotN} 个人猜到` : '没有人看得懂'}</small><b>${esc(g.word || '')}</b></div>` : ''}</div>${tools}`;
      if (show) bar = `${bad.length ? `<div class="f1-bad"><small>最离谱的答案</small>${bad.map(x => `<span>${avatar(x.id, 'sm')}「${esc(x.tx)}」</span>`).join('')}</div>` : ''}${isHost ? `<button class="btn gold big" id="dgNext">${g.di >= g.order.length - 1 ? '看画展和总成绩' : '下一个人画'}</button>` : `<div class="wait">${g.di >= g.order.length - 1 ? '等一下看画展' : '等一下换人画'}</div>`}`;
      else bar = `${amDr ? '<div class="wait sm">不可以写字、不可以讲出来</div>' : ''}${inG ? f1Bar('draw', yl) : '<div class="wait">这局你在旁边看</div>'}<div class="dg-feed" id="dgFeed"></div>`;
    }
    return { html: `<div class="tk f1 f1-dg p-${g.ph} ${amDr ? 'am' : ''}"><div class="tk-sc">${head}${body}${men}</div><div class="bar tk-bar">${bar}</div></div>`, bind() {
      const d = dgSetup(V), bd = $('#dgBoard'); if (bd) bd.insertBefore(d.canvas, bd.firstChild); d.last = {}; tkLive('draw', 0); f1Bind();
      on('dgOwnGo', () => { const v = ($('#dgOwn') || {}).value || ''; if (!v.trim()) return fx.toast('先打一个词'); sfx.ok(); A.pick(v, true); }); $$('[data-dgw]').forEach(b => (b.onclick = () => { sfx.ok(); A.pick(b.dataset.dgw); }));
      const paint = () => $$('[data-dgc]').forEach(b => b.classList.toggle('on', +b.dataset.dgc === d.col)); paint(); $$('[data-dgc]').forEach(b => (b.onpointerdown = () => { d.col = +b.dataset.dgc; paint(); sfx.tap(); }));
      const wsel = () => { const a = $('#dgW1'), b = $('#dgW2'); if (a) { a.classList.toggle('on', d.w === 5); b.classList.toggle('on', d.w === 12); } }; wsel(); on('dgW1', () => { d.w = 5; wsel(); }); on('dgW2', () => { d.w = 12; wsel(); });
      on('dgUndo', () => { d.strokes.pop(); dgRedraw(); bcast({ t: 'du' }); }); on('dgClr', () => { d.strokes = []; dgRedraw(); bcast({ t: 'dc' }); });
      const send = () => { const inp = $('#dgIn'); if (!inp) return; const tx = dgNorm(inp.value); if (!tx) return; inp.value = ''; const w = dgNorm(S.g.word);
        if (tx === w || (w.length > 1 && tx.includes(w))) { sfx.win(); fx.confetti(30); tkVib([30, 40, 30]); dgFeed('✓ 你猜对了！', 'ok'); d.seen[me.id] = 1; A.got(); inp.blur(); }
        else { const near = [...tx].filter(ch => w.includes(ch)).length >= Math.max(1, Math.ceil(w.length / 2)); dgFeed(`你：${tx}${near ? '（很接近了！）' : ''}`, near ? 'near' : ''); inp.placeholder = near ? `「${tx}」很接近了！` : `不是「${tx}」`; if (near) tkVib(40); f1DgWrong(me.id, tx); bcast({ t: 'dg', id: me.id, tx }); sfx.tap(); } };
      on('dgSend', send); const inp = $('#dgIn'); if (inp) inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
      on('dgNext', A.next); on('dgSkip', () => confirm('跳过 ' + pname(dr) + '？') && A.next());
      if (drawing && fx.once('dg:' + d.key + ':go')) { sfx.go(); f1Pc.wr = []; }
      if (show && fx.once('dg:' + d.key + ':show')) { f1DgKeep(V.gid, g.rno); sfx.flip(); if (el < 3000) f1DgPlay(); if (!gotN) { tkSnd.evil(); fx.shake(); } else if (g.gain[V.you]) { sfx.win(); if (gotN === gs.length) fx.confetti(30); } }
      if (isHost && show && fx.once('dg:' + d.key + ':auto')) setTimeout(() => { if (S && S.game === 'draw' && S.g.ph === 'show' && S.g.rno === g.rno) A.next(); }, 7500);
      dgTick();
    } };
  }

  // ═════════ 👀 眼力王 ═════════
  // 三种格子轮流来：颜色、朋友的脸（表情不一样）、字（己 / 已）。连中 4 个 = 把自己的脸糊在大家的格子上，点两下拍走
  const F1_ZI = '大太 土士 未末 己已 人入 干千 鸟乌 免兔 拆折 住往 王玉 田由 间问 晴睛 辛幸 今令 贝见 且旦 名各 木本 天夭 狼狠 竟竞 壁璧 喝渴 侯候 牛午'.split(' '), F1_MD = [['ok', 'wow'], ['happy', 'angry'], ['happy', 'wow'], ['focus', 'scared'], ['ok', 'ko'], ['angry', 'wow'], ['smug', 'hurt'], ['happy', 'ko'], ['angry', 'ko']], F1_GAG = ['看我看我～', '找不到吧', '哈喽～', '挡住你！', '慢慢来啊', '嘿嘿嘿'], F1_MIS = ['看清楚！', '眼花了？', '不是那格', '哎哟'];
  const f1EyL = (W, H) => { if (W > H) { const w = Math.min(H - 60, W * 0.5); return { x: (W - w) / 2, y: 42, w, land: 1 }; } return { x: 14, y: 100, w: W - 28 }; };
  function f1EyFit(z, w, h) { if (w > h) { z.VH = 400; z.VW = Math.round(clamp(400 * w / h, 480, 1000)); } else { z.VW = 360; z.VH = Math.round(clamp(360 * h / w, 540, 760)); } }
  function f1EyNext(s, t) {
    const lv = s.lv++, r = s.rnd, pk = a => a[Math.floor(r() * a.length)]; s.k = lv > 2 && lv % 4 === 3 ? 'face' : lv > 4 && lv % 4 === 1 ? 'zi' : 'col'; s.n = s.k === 'col' ? Math.min(6, 2 + Math.floor((lv + 1) / 2)) : s.k === 'face' ? (lv > 14 ? 4 : 3) : Math.min(6, 4 + Math.floor(lv / 9)); s.odd = Math.floor(r() * s.n * s.n);
    s.h = Math.floor(r() * 360); s.d = Math.max(4.5, 22 - lv * 1.1) * (r() < 0.5 ? 1 : -1); s.who = pk(s.ids); const a = s.k === 'zi' ? [...pk(F1_ZI)] : pk(F1_MD); s.ab = r() < 0.5 ? a : [a[1], a[0]]; s.born = t;
  }
  function f1EyInit(rnd, g) { const s = { rnd, ids: g.ids.slice(), lv: 0, frz: 0, run: 0, best: 0, miss: 0, gag: [], bt: {}, look: [0, 0] }; f1EyNext(s, 0); return s; }
  function f1EyGag(id) { const s = az && az.s; if (!s || s.over || !s.gag || s.gag.length > 1) return; const L = f1EyL(az.VW, az.VH); const cs = L.w / s.n, j = () => (Math.random() - 0.5) * 40; /* 刚好糊在答案上面 */ s.gag.push({ id, x: clamp(L.x + (s.odd % s.n + 0.5) * cs + j(), L.x + 66, L.x + L.w - 66), y: clamp(L.y + (Math.floor(s.odd / s.n) + 0.5) * cs + j(), L.y + 92, L.y + L.w - 66), t: 0, hp: 2, w: F1_GAG[Math.floor(Math.random() * F1_GAG.length)] }); sfx.pop(); tkVib(30); }
  function f1EyMsg(m) { const g = S && S.g; if (m.t === 'f1e' && m.id !== me.id && g && g.ids.includes(m.id) && az.mine && performance.now() > az.local) f1EyGag(m.id); }
  function f1EyTick(s, dt, I, t) {
    s.frz = Math.max(0, s.frz - dt); const L = f1EyL(az.VW, az.VH), G = S && S.g, left = 40 - t; for (const q of s.gag) q.t += dt * (q.hp ? 1 : 0); s.gag = s.gag.filter(q => q.t < 2.6 && q.hp > 0); if (left <= 10 && !s.last) { s.last = 1; fx.big('最后 10 秒，两倍分！'); sfx.go(); }
    if (G) for (const id of G.ids) if (isBot(id)) { const k = Math.floor(azBot(GAMES.eye.spec, G, id, t).sc / 8); if (k > (s.bt[id] || 0)) { s.bt[id] = k; if (!s.gag.length) f1EyGag(id); } } // 电脑也会糊你
    for (const p of I.taps) {
      const q = s.gag.slice().reverse().find(q => Math.hypot(p.x - q.x, p.y - q.y) < 76); if (q) { q.hp--; q.t = Math.min(q.t, 1.6); azShake(5); sfx.gPunch(0.6, 1); tkVib(20); azPop(p.x, p.y - 24, q.hp ? '啪！' : '走开！', '#ffe08a', 1); if (!q.hp) azBurst(q.x, q.y, '#ffd75e', 14, 240); continue; }
      if (s.frz) continue; const cs = L.w / s.n, cx = Math.floor((p.x - L.x) / cs), cy = Math.floor((p.y - L.y) / cs); if (cx < 0 || cy < 0 || cx >= s.n || cy >= s.n) continue; s.look = [clamp((p.x - az.VW / 2) / 120, -1, 1), clamp((p.y - L.y) / 200, 0.2, 1)];
      if (cy * s.n + cx === s.odd) { const add = left <= 10 ? 2 : 1; s.score += add; s.run++; s.best = Math.max(s.best, s.run); azPop(clamp(p.x, 62, az.VW - 62), p.y - 20, s.run > 2 ? `连中 ${s.run}！` : add > 1 ? '+2' : '✓', s.run > 2 ? '#ffe08a' : '#8dffb8', 1); azBurst(p.x, p.y, s.k === 'col' ? `hsl(${s.h},70%,60%)` : '#ffd75e', 12); sfx.ok(); tkTone(480 + Math.min(12, s.run) * 45, 0.16, 0.1, { w: 'triangle' });
        if (s.run % 4 === 0 && G && G.ids.length > 1) { bcast({ t: 'f1e', id: me.id }); azPop(az.VW / 2, L.land ? L.y + 30 : L.y + L.w + 34, '糊他们一脸！', '#ff9ad5', 1); sfx.whoosh(); s.thr = performance.now(); } f1EyNext(s, t); }
      else { s.frz = 0.6; s.run = 0; s.miss++; azShake(8); sfx.err(); fx.vib(40); azPop(p.x, p.y - 20, F1_MIS[Math.floor(Math.random() * F1_MIS.length)], '#ff8a7a', 1); } break;
    }
  }
  const f1EyPub = s => Math.min(99, s.miss) + 100 * s.best, f1EySame = (s, env) => (!s.frz && !s.gag.length && env.t - s.born > 0.35 ? s.lv + '|' + s.run + '|' + Math.floor(env.now / 170) : '');
  let f1EyC = null; function f1EyBg(ctx, W, H, L) { // 舞台和框：画一次存成图
    const m = ctx.getTransform(), w = Math.ceil(W * m.a), h = Math.ceil(H * m.a), k = w + 'x' + h; if (!f1EyC || f1EyC.k !== k) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.scale(m.a, m.a); let q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#3b1d6e'); q.addColorStop(0.5, '#5a2a94'); q.addColorStop(1, '#25124c'); g.fillStyle = q; g.fillRect(0, 0, W, H);
      for (let i = -4; i <= 4; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(255,214,120,.05)'; g.beginPath(); g.moveTo(W / 2, -40); g.lineTo(W / 2 + i * W * 0.24 - W * 0.09, H); g.lineTo(W / 2 + i * W * 0.24 + W * 0.09, H); g.fill(); } q = g.createRadialGradient(W / 2, L.y + L.w / 2, 40, W / 2, L.y + L.w / 2, L.w); q.addColorStop(0, 'rgba(255,190,255,.35)'); q.addColorStop(1, 'rgba(255,190,255,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
      const fy = L.land ? H - 34 : H - 26; g.fillStyle = '#1a0d38'; g.fillRect(0, fy, W, H - fy); g.fillStyle = 'rgba(255,214,120,.55)'; g.fillRect(0, fy, W, 2.5); azRR(g, L.x - 9, L.y - 4, L.w + 18, L.w + 16, 24, '#170a30'); azRR(g, L.x - 9, L.y - 9, L.w + 18, L.w + 18, 24, '#ffb52e'); azRR(g, L.x - 9, L.y - 9, L.w + 18, L.w + 13, 24, '#ffdf7e'); azRR(g, L.x - 3, L.y - 3, L.w + 6, L.w + 6, 18, '#1d0f3a'); f1EyC = { k, c }; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(f1EyC.c, Math.round(m.e), Math.round(m.f)); ctx.setTransform(m);
  }
  function f1EyPpl(ctx, B, x, y, w, h, q, s, A = B) { /* A = 全部人：横放分两边站，第一名和高度要一起算 */ // 大家站在柱子上：分越多站越高
    const n = B.length; if (!n) return; const cw = Math.min(w / n, 92), x0 = x + (w - cw * n) / 2, top = Math.max(...A.map(b => b.sc)), mx = Math.max(6, top), bh = Math.min(h * 0.55, cw * 1.35), ph = h - bh - 16;
    B.forEach((b, i) => { const cx = x0 + cw * (i + 0.5), pt = 22 + (ph - 22) * (b.sc / mx), py = y + h - pt, me2 = b.id === me.id, lead = b.sc > 0 && b.sc === top, bad = me2 && s.frz > 0, c = pcolor(b.id); azRR(ctx, cx - cw * 0.43, py, cw * 0.86, pt + 8, Math.min(9, cw / 6), me2 ? '#ffd75e' : '#4a2c86', me2 ? '#fff2b8' : 'rgba(255,255,255,.28)', 1.5); ctx.fillStyle = c; ctx.fillRect(cx - cw * 0.43 + 2, py + 2, cw * 0.86 - 4, 3.5);
      chx2(ctx, b.id, cx, py + 1, bh, { anim: bad ? 'hit' : lead ? 'wave' : 'idle', t: bad ? 0.15 : q * 0.17 + i * 0.4, view: 'front', mood: bad ? 'hurt' : lead ? 'happy' : 'focus', wk: 2, shadow: false }); if (lead) azE(ctx, '👑', cx, py - bh * 1.04, Math.min(18, cw * 0.32));
      azT(ctx, String(b.sc), cx, py + 14, `900 ${Math.min(15, cw * 0.32)}px sans-serif`, me2 ? '#3a2404' : '#fff', 'center', null); if (pt > 34 && cw > 30) azT(ctx, pname(b.id).replace(/\s+/g, '').slice(0, cw > 60 ? 5 : 3), cx, py + 28, `700 ${Math.min(11, cw * 0.24)}px sans-serif`, me2 ? '#5a3a08' : '#d9c9ff', 'center', null); });
  }
  function f1EyDraw(ctx, s, env) {
    const W = az.VW, H = az.VH, L = f1EyL(W, H), cs = L.w / s.n, k = Math.min(1, (env.t - s.born) * 6 + 0.3), q = Math.floor(env.now / 170), B = env.board, hot = env.left <= 10 && env.t > 0; f1EyBg(ctx, W, H, L);
    if (!L.land) { const by = L.y - 8, bl = q % 22 === 0; for (const e of [-1, 1]) { const x = W / 2 + e * 27; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, by); ctx.clip(); ctx.fillStyle = '#2a1550'; ctx.beginPath(); ctx.arc(x, by - 10, 27, 0, 7); ctx.fill(); ctx.fillStyle = bl || s.frz ? '#8b5bd6' : '#fff'; ctx.beginPath(); ctx.arc(x, by - 10, 23, 0, 7); ctx.fill(); if (!bl && !s.frz) { ctx.fillStyle = '#1a0d38'; ctx.beginPath(); ctx.arc(x + s.look[0] * 9, by - 12 + s.look[1] * 5, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + s.look[0] * 9 - 4, by - 17 + s.look[1] * 5, 3.6, 0, 7); ctx.fill(); } else { ctx.strokeStyle = '#1a0d38'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(x, by - 18, 13, 0.4, 2.74); ctx.stroke(); } ctx.restore(); } } /* 框上面探出两只大眼睛，跟着你的手指看 */
    const rr = Math.min(15, cs / 5), gp = Math.min(3, cs * 0.05); for (let i = 0; i < s.n * s.n && env.t > 0; i++) { const g = (cs - gp * 2) * (1 - k) / 2, x = L.x + (i % s.n) * cs + gp + g, y = L.y + Math.floor(i / s.n) * cs + gp + g, w = (cs - gp * 2) * k, odd = i === s.odd;
      if (s.k === 'col') { const l = 50 + (odd ? s.d : 0); azRR(ctx, x, y, w, w, rr, `hsl(${s.h},62%,${l}%)`); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(x + rr * 0.7, y + 2.5, w - rr * 1.4, 3); }
      else if (s.k === 'face') { azRR(ctx, x, y, w, w, rr, '#ffe9bd'); pplHead(ctx, s.who, x + w / 2, y + w * 0.88, w * 0.57, { mood: s.ab[odd ? 1 : 0] }); }
      else { azRR(ctx, x, y, w, w, rr, '#fff6dd'); azT(ctx, s.ab[odd ? 1 : 0], x + w / 2, y + w * 0.53, `900 ${Math.round(w * 0.62)}px "PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif`, '#2a1550', 'center', null); } }
    if (s.frz) azRR(ctx, L.x - 3, L.y - 3, L.w + 6, L.w + 6, 18, 'rgba(255,50,60,.3)');
    if (hot && q % 4 < 2) azRR(ctx, L.x - 6, L.y - 6, L.w + 12, L.w + 12, 21, null, '#ff5a6a', 5); azT(ctx, s.k === 'face' ? '哪个表情不一样？' : s.k === 'zi' ? '哪个字不一样？' : '哪格颜色不一样？', L.land ? L.x / 2 + 18 : 12, L.land ? 60 : 50, `800 ${L.land ? 17 : 12}px sans-serif`, '#e6d6ff', L.land ? 'center' : 'left', null); azT(ctx, `${s.score} 分`, L.land ? L.x / 2 + 18 : 12, L.land ? 30 : 24, '900 24px sans-serif', '#ffe08a', L.land ? 'center' : 'left'); if (hot) azT(ctx, '×2', L.land ? W / 2 + 46 : W - 14, L.land ? 22 : 50, '900 22px sans-serif', '#ff9ad5', L.land ? 'center' : 'right');
    if (s.run > 1) azT(ctx, `🔥 连中 ${s.run}`, L.land ? L.x / 2 + 18 : W - 12, L.land ? 86 : 24, '900 15px sans-serif', '#ffe08a', L.land ? 'center' : 'right');
    if (L.land) { const h = Math.ceil(B.length / 2), y = 104; f1EyPpl(ctx, B.slice(0, h), 44, y, L.x - 62, H - y - 4, q, s, B); f1EyPpl(ctx, B.slice(h), L.x + L.w + 18, y, W - L.x - L.w - 62, H - y - 4, q, s, B); } else f1EyPpl(ctx, B, 8, L.y + L.w + 18, W - 16, H - L.y - L.w - 22, q, s);
    for (const g of s.gag) { const a = Math.min(1, g.t * 7), z = a * (g.t > 2.4 ? Math.max(0.1, (2.6 - g.t) * 5) : 1), wb = Math.sin(g.t * 11) * 6; ctx.fillStyle = 'rgba(255,215,94,.95)'; ctx.beginPath(); ctx.arc(g.x, g.y, 74 * z, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#2a1550'; ctx.stroke(); pplHead(ctx, g.id, g.x + wb, g.y + 47 * z, 78, { mood: g.hp < 2 ? 'hurt' : 'happy' }); azT(ctx, g.hp < 2 ? '再拍一下！' : g.w, clamp(g.x, 60, W - 60), g.y - 84 * z, '900 17px sans-serif', '#fff'); }
  }
  function f1EySay(g, id, i) { // 结尾的称号
    const v = g.res[id] || 0, o = id === me.id && az && az.mine ? f1EyPub(az.s) : az && az.oth[id] ? az.oth[id].p | 0 : -1, ms = o % 100, bs = Math.floor(o / 100), n = g.ids.length; if (!v) return '眼睛还没打开'; if (o >= 0) { if (ms >= 6) return `乱点王，点错 ${ms} 次`; if (bs >= 10) return `鹰眼，一口气连中 ${bs} 个`; if (!ms && v > 5) return '一次都没点错'; } if (!i) return n > 1 ? '眼睛里装了放大镜' : '好眼力！'; if (i === n - 1 && n > 2) return '建议去配眼镜'; return bs >= 5 ? `连中过 ${bs} 个` : ['', '差一点点', '看得很认真', '眼睛有点累'][i] || '眼睛有点累';
  }
