  // ───────── 📊 勾勾乐：每个人的数据 + 评分（g_hook.js 只在几个地方叫这里） ─────────
  // 怎样数：钩子射出（gof）、打中（gox）、勾到道具（goi）、净化（goc）本来就会送给每个人，所以每支手机都自己数一份，不多送任何消息。
  // 本来就要存的时候（有人倒下 / 一局完 / 整场完）顺便把数字放进 g.rs，谁数得多用谁的 → 房主换人、有人重开网页都接得下去。
  // g.rs[id] = [数了几件事, 出钩, 勾中, 被勾, 最远, 最长连中, 现在连中, 有没有一钩还没结果, 挡掉 / 解掉, 他自己最后一件事是几点（讯息的 z）]
  // 讯息多带三样（旧版没有也可以一起玩）：z = 几点做的，存好的那份已经有这件事就不再数一次（状态常常比讯息先到）；f = 出手的人看到勾了多远，大家记一样；g = 断线的时候打的，不算
  // g.rd = { dn: 被打倒几次, aw: 掉线几局, dr / ar: 上次记在第几局, dw: 单挑赛淘汰轮赢几次, ds: 记到第几轮 }
  const gouRc = { seed: null, by: {}, v: 0 };
  function gouRr(id, z) { // 现在这场、这个人的那一份（多数一件事）。z = 这件事是几点；已经算过 = 没有
    const g = gouG(); if (!g || g.ph !== 'play' || !g.ids.includes(id)) return null;
    if (gouRc.seed !== g.seed) { gouRc.seed = g.seed; gouRc.by = {}; }
    let a = gouRc.by[id]; const b = g.rs && g.rs[id]; if (!a || (b && b[0] > a[0])) a = gouRc.by[id] = b ? b.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0];
    if (Number.isFinite(z)) { if (a[9] && id !== me.id && !isBot(id) && (a[9] - z + 1e8) % 1e8 < 5e7) return null; a[9] = z; } // 电脑的不看：换了房主 = 换了一个时钟
    a[0]++; gouRc.v++; return a;
  }
  const gouRz = () => (gouZ = Math.max(gouZ + 1, Math.round(GOU_T0 + performance.now())) % 1e8);
  // 断线的时候，画面上的人是停在那里的影子，一勾一定中。3.5 秒没听到他（电脑 = 没听到房主）→ 那一下不算；全部人都没声音 = 是我断线，出钩也不算
  const gouRateOff = id => gouGone(isBot(id) && !gou.bots[id] ? S.hostId : id) >= GOU.ASK;
  const gouRateCut = g => { let n = 0; for (const id of g.ids) if (id !== me.id && !isBot(id) && gouIn(g, id)) { if (!gouRateOff(id)) return false; n++; } return n > 0; };
  function gouRateMsg(m, own) { // own = 自己手机（或房主的电脑）送出去的；不是 own = 收到的
    if (!own && (m.id === me.id || (gou && gou.bots[m.id]))) return; let a; const g = gouG();
    if (own && (m.t === 'gof' || m.t === 'goi')) { m.z = gouRz(); if (m.t === 'gof' && g && gouRateCut(g)) m.g = 1; }
    if (m.t === 'gof') { if ((a = gouRr(m.id, m.z))) { if (a[7]) a[6] = 0; a[7] = 0; if (!m.g) { a[1]++; a[7] = 1; } } } // 上一钩没结果 = 没中，连中断掉
    else if (m.t === 'goi') { if (GOU_IT[m.ty] && GOU_IT[m.ty].hook && (a = gouRr(m.id, m.z))) { if (a[7]) a[1]--; a[7] = 0; } } // 这一钩是去勾道具：不算没中
    else if (m.t === 'goc' && !own) gouRateFree(gou && gou.pos[m.id], m.id);
  }
  function gouRateFree(b, id) { if (b && (b.stun > 0 || b.pull || b.eat || b.s || b.e)) { const a = gouRr(id); if (a) a[8]++; } } // ✨ 被勾 / 被吞的时候解掉
  const gouRateFar = (m, t) => Math.round(Math.hypot(t.x - m.x, t.y - m.y) + (m.k === 'h' ? GOU.R * 2 + 10 : 0)); // 送来的点 = 出手的人面前一步
  function gouRateHit(m) { // 打中的那一下（还没扣血之前叫）；👊 不算
    if (m.k !== 'h' && m.k !== 'u') return; const t = gouOf(m.to); if (!t || ((m.to === me.id || gou.bots[m.to]) && (gouSafe(t) || t.hp <= 0))) return;
    if (m.f == null && (m.by === me.id || gou.bots[m.by])) { m.f = gouRateFar(m, t); if (m.to !== me.id && !gou.bots[m.to] && gouRateOff(m.to)) m.g = 1; } // 我（或我的电脑）打的：一起送出去，大家照这个记
    const a = gouRr(m.by, m.z); if (!a) return; if (m.g) { if (a[7]) a[1]--; a[7] = 0; return; } a[7] = 0;
    if (t.sh > 0 || t.cl > 0) { const c = gouRr(m.to); if (c) c[8]++; return; } // 护盾 / 净化挡掉：不算勾中，连中也不断
    a[2]++; a[6]++; a[5] = Math.max(a[5], a[6]); a[4] = Math.max(a[4], Math.min(GOU.H_RANGE + GOU.R, Number.isFinite(m.f) ? m.f : gouRateFar(m, t))); // 没有 f = 旧版的人
    const c = gouRr(m.to); if (c) c[3]++;
  }
  function gouRatePut(g) { // 在 gouRoundEnd / gouOver 里面、改 g 之前叫（可以重复叫）
    g.rs = g.rs || {}; if (gouRc.seed === g.seed) for (const id of g.ids) { const a = gouRc.by[id]; if (a && a[0] > ((g.rs[id] || [0])[0])) g.rs[id] = a.slice(); }
    const d = g.rd = g.rd || { dn: {}, aw: {}, dr: {}, ar: {}, dw: {}, ds: 0 }, R = g.round || 1;
    if (g.prev && d.ds !== g.stage) { d.ds = g.stage; g.prev.forEach(id => (d.dw[id] = (d.dw[id] || 0) + 1)); }
    for (const id of g.ids) { if (!(g.dead || {})[id] || gouLaneOver(g, id) || (g.duel && gouLane(g, id) < 0)) continue;
      if ((g.ff || {})[id] === R) { if (d.ar[id] !== R) { d.ar[id] = R; d.aw[id] = (d.aw[id] || 0) + 1; } } else if (d.dr[id] !== R) { d.dr[id] = R; d.dn[id] = (d.dn[id] || 0) + 1; } }
  }
  // 评分 0–10（一位小数）= 2 有上场 + 2×赢局比例 + 2.2×火力〔每局（打倒 + 0.3×勾中）÷1.3〕+ 2.3×准头〔勾中 ÷（出钩 + 3）÷0.5〕+ 1×没被打倒的局数比例 + 最多 0.5 加分（挡掉、连中、8 米以上）。每个〔〕最多 1。
  // 全部按「每局」算，短的长的一样公平；÷（出钩 + 3）= 只勾一下刚好中不会变 100% 准。输的人最多还有 8 分。掉线走掉的最多 3.9。S ≥ 8.5，A ≥ 6.5，B ≥ 4.5，其他 C。
  function gouRateScore(x, R, away, left) {
    const c = v => clamp(v, 0, 1), s = 2 + 2 * c(x.won / R) + 2.2 * c((x.ko + 0.3 * x.hit) / R / 1.3) + 2.3 * c(x.hit / (x.shot + 3) / 0.5) + c(1 - (x.down + away) / R) + Math.min(0.5, 0.15 * x.save + 0.1 * Math.max(0, x.streak - 1) + (x.far >= 8 ? 0.15 : 0));
    return Math.round(clamp(left ? Math.min(s, 3.9) : s, 0, 10) * 10) / 10;
  }
  const gouGrade = s => (s >= 8.5 ? 'S' : s >= 6.5 ? 'A' : s >= 4.5 ? 'B' : 'C');
  let gouSc = null;
  // 随时可以叫、不改任何东西。rate = 0–100（%），far = 米（50 格 = 1 米），streak = 最长连中几钩。lead = 赢最多局（一样看打倒），killer = 打倒最多，一样多就是 null。
  function gouStat(g) {
    if (!g || !g.ids) return { by: {}, lead: null, killer: null, mvp: null };
    const now = performance.now(); if (gouSc && gouSc.g === g && gouSc.v === gouRc.v && gouSc.ph === g.ph && now - gouSc.t < 500) return gouSc.o; // 每格都叫也不重算
    const over = g.ph === 'over', by = {}, ff = g.ff || {}, W = g.wins || {}, d = g.rd || {}, n = (o, id) => (o && o[id]) || 0, out = {}; let any = false;
    for (const id of g.ids) {
      const s = (g.rs || {})[id], l = !over && gouRc.seed === g.seed && gouRc.by[id], a = (l && (!s || l[0] > s[0]) ? l : s) || GOU_NO; // 整场完了只看存好的，大家看到一样
      let won, R, lm = null;
      if (g.lg) { // 🏆 小组赛：每一场看 ms（打完就记一次），决赛看 wins
        const k = g.ids.indexOf(id), fin = g.fin && g.pairs[0].includes(id), o = fin && g.pairs[0].find(x => x !== id); won = 0; R = 0; for (const m of g.lg.ms) { const s = m[0] === k ? 0 : m[1] === k ? 1 : -1; if (s < 0) continue; R++; lm = m; if (m[2] === s) won++; } lm = lm && lm[4] && g.ids[lm[lm[2]]] !== id; /* 最后一场是掉线输的 */
        if (fin) { won += n(W, id); R += n(W, id) + n(W, o); } if (!over && gouIn(g, id) && !gouLaneOver(g, id)) R += 0.5;
      } else if (g.duel) {
        const fin = g.fin && g.pairs[0].includes(id), o = fin && g.pairs[0].find(x => x !== id);
        won = n(d.dw, id) + (g.prev && d.ds !== g.stage && g.prev.includes(id) ? 1 : 0) + (Object.values(g.pw || {}).includes(id) ? 1 : 0) + (fin ? n(W, id) : 0);
        R = won + (n(g.wl, id) ? 1 : 0) + (fin ? n(W, o) : 0) + (!over && gouIn(g, id) ? 0.5 : 0);
      } else { won = n(W, gouKey(g, id)); R = over ? g.round : (g.round || 1) - 0.5; }
      R = Math.max(1, R); const shot = Math.max(a[1] || 0, a[2] || 0), hit = a[2] || 0, away = n(d.aw, id), left = g.lg ? !!(g.fin && g.pairs[0].includes(id) ? ff[id] : lm || away >= R / 2 && away) : g.duel ? !!ff[id] : !!ff[id] && (away >= R / 2 || ff[id] === g.round);
      const x = by[id] = { shot, hit, rate: shot ? Math.round(100 * hit / shot) : 0, ko: n(g.ko, id), hooked: a[3] || 0, down: n(d.dn, id), far: Math.round((a[4] || 0) / 5) / 10, streak: a[5] || 0, save: a[8] || 0, won, score: 0, grade: 'C' };
      if (g.ph !== 'pick') { x.score = gouRateScore(x, R, away, left); x.grade = gouGrade(x.score); } out[id] = left; if (a[0] || x.ko || x.won || x.down) any = true;
    }
    const top = (ids, f, last) => { let b = null, tie = false; for (const id of ids) { const c = b == null ? 1 : f(by[id], by[b]); if (c > 0) { b = id; tie = false; } else if (c === 0) tie = true; } return tie && !last ? null : b; };
    const inn = g.duel ? g.ids.filter(id => !(g.lost || []).includes(id)) : g.ids, ord = over && (g.rank || []).length ? g.rank.filter(id => by[id]) : g.ids, here = ord.filter(id => !out[id]);
    const lead = any ? top(inn.filter(id => by[id].won || by[id].ko), (x, y) => x.won - y.won || x.ko - y.ko) : null, killer = any ? top(g.ids.filter(id => by[id].ko), (x, y) => x.ko - y.ko) : null;
    const mvp = any ? top(here.length ? here : ord, (x, y) => x.score - y.score || x.ko - y.ko || x.hit - y.hit || x.won - y.won, over) : null; // 全部一样：整场完了给名次最前的，还在打就先没有
    const o = { by, lead, killer, mvp }; gouSc = { g, v: gouRc.v, ph: g.ph, t: now, o }; return o;
  }

  // ── 成绩卡：每个人一行，点了看详细。按钮固定在下面，人多就只有名单可以滑 ──
  let gouRo = null; // 打开的是哪一场的谁
  const gouRateOpen = (g, id) => gouRo === g.seed + ':' + id;
  function gouRateRows(V, g, rk, dot, sub) {
    const S0 = gouStat(g), F = x => [['出钩', x.shot], ['勾中', x.hit], ['命中率', x.shot ? x.rate + '%' : '–'], ['打倒', x.ko], ['赢', x.won + ' 局'], ['被勾', x.hooked], ['倒下', x.down], ['最远', x.far ? x.far + ' 米' : '–'], ['连中', x.streak], ['挡掉', x.save]];
    return `<div class="gr-list ${(g.rank || []).length > 4 ? 'many' : ''}">${(g.rank || []).map((id, i) => { const x = S0.by[id]; if (!x) return ''; return `<button class="gr-row ${id === V.you ? 'me' : ''}" data-gr="${esc(id)}" aria-expanded="false"><span class="rk">${rk(id, i)}</span>${avatar(id, 'sm')}<span class="gr-n"><b>${dot(id)}<u>${esc(pname(id))}</u>${S0.mvp === id ? '<em>MVP</em>' : ''}</b><small>${sub(id)}</small></span><span class="gr-s">${x.score.toFixed(1)}</span><i class="gr-g g${x.grade}">${x.grade}</i></button><div class="gr-more" hidden>${F(x).map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join('')}</div>`; }).join('')}</div><p class="gr-tip">点一个人看详细数据</p>`;
  }
  function gouRateBind(V) {
    const g = V.g; if (!g || g.ph !== 'over') return; gouRateSave(V);
    const all = document.querySelectorAll('[data-gr]'), show = () => all.forEach(x => { const o = gouRateOpen(g, x.dataset.gr); x.classList.toggle('on', o); x.setAttribute('aria-expanded', o); x.nextElementSibling.hidden = !o; });
    show(); // 打开谁不写进 html：不然点一下，下一次更新就整张卡重画、又淡进来一次
    all.forEach(b => (b.onclick = () => { sfx.tap(); const k = g.seed + ':' + b.dataset.gr; gouRo = gouRo === k ? null : k; show(); if (gouRo) b.nextElementSibling.scrollIntoView({ block: 'nearest' }); }));
  }
  // 自己的手机记自己这一场，一场一次（服务器也按 key 只算一次）。等 2 秒：要是「整场完」没存成功、被别人的盖掉，就不记
  let gouRl = null; // 最后看到的那份成绩：2 秒内按了「再来一局」，记这份（第一眼那份可能是还没存成功的）
  function gouRateSave(V) {
    const g0 = gouRl = V.g, seed = g0.seed, room = V.code, k = `${room}:hook:${seed}:${me.id}`; if (!sb || OFF || !g0.ids.includes(me.id) || recorded.has(k)) return; recorded.add(k);
    setTimeout(() => {
      const now = gouG(), g = now && now.seed === seed ? now : gouRl.seed === seed ? gouRl : g0; if (g.ph !== 'over') { recorded.delete(k); return; }
      const a = gouRatePack(g)[me.id]; if (a) gouRateSend(k, a);
    }, 2000);
  }
  // 整场完的时候锁着屏 / 没网，回来已经在打下一场：看不到成绩卡，以前那一场就没有评分（数据表有，评分没有）。所以每个人那一份跟着 st.res 走（前面三场也在），回来自己补（statRec 叫这里）
  const GOU_RK = ['shot', 'hit', 'rate', 'ko', 'hooked', 'down', 'far', 'streak', 'save', 'won', 'rounds', 'win', 'mvp'];
  function gouRatePack(g) { // id → [分, 照 GOU_RK 的次序]：写成一排数字，房间状态才不会变重
    const q = gouStat(g), o = {}; for (const id of g.ids) { const x = q.by[id]; if (isBot(id) || !x) continue; const n = { ...x, rounds: g.round || 1, win: (g.team ? g.winT >= 0 && g.team[id] === g.winT : g.win === id) ? 1 : 0, mvp: q.mvp === id ? 1 : 0 }; o[id] = [x.score, ...GOU_RK.map(f => n[f])]; } return o;
  }
  const gouRateSend = (k, a) => { try { boxSend(k, 'party_match_add', { p_pid: me.id, p_name: me.name || '', p_game: 'hook', p_score: a[0], p_d: Object.fromEntries(GOU_RK.map((f, i) => [f, a[i + 1]])), p_key: k }, dpHookOld); } catch {} };
  function gouRateLate(V, r) { // r = st.res 或前面那几场的一份
    const a = r.hk && r.hk.by[me.id], s = a && r.hk.s, k = `${V.code}:hook:${s}:${me.id}`; if (!a || !sb || OFF || recorded.has(k) || (V.phase === 'play' && V.g && V.g.seed === s)) return; recorded.add(k); gouRateSend(k, a); // 成绩卡还在 = gouRateSave 会记
  }

  // ── 数据表里的「勾勾乐评分」──
  async function gouRatePage() {
    pgIn('stats'); app.className = ''; invalidate(); ov.innerHTML = ''; window.scrollTo(0, 0);
    const back = () => { ui.page = null; code ? render(true) : home(); };
    const show = body => { app.innerHTML = `
      <div class="top"><button class="ib" id="bk">←</button><b class="ttl">📊 每个人的数据表</b><span></span></div>
      <div class="tabs st-games"><button class="tab" data-sg="">全部游戏</button><button class="tab on" data-sg="@hook">🪝 勾勾乐评分</button></div>
      <p class="hint st-intro">每打完一场勾勾乐自动评 0–10 分：赢几局、打倒、准不准、有没有活到最后。评分 = 最近 20 场的平均。</p>${body}`;
      $('#bk').onclick = back; $$('[data-sg]').forEach(el => (el.onclick = () => { ui.sgame = el.dataset.sg; statsPage(); })); };
    const note = t => `<section class="panel"><p class="hint gr-note">${t}</p></section>`;
    if (OFF) return show(note('离线的时候不记评分，有网再来看。'));
    show('<div class="center"><div class="spin"></div><p>载入评分…</p></div>'); const at = app.firstElementChild;
    let r = null; try { r = await netRace(sb.rpc('party_match_board', { p_game: 'hook' })); } catch {} if (app.firstElementChild !== at) return; // 等的时候已经走开
    if (!r || r.error || !Array.isArray(r.data)) return show(note('评分现在拿不到，等一下再来看。之前打的都还在。'));
    // 打满 3 场才有名次，不然一场高分就排第一
    const need = p => Math.max(0, 3 - (+p.n || 0)), A = r.data.map(p => ({ ...p, d: p.d || {} })), L = [...A.filter(p => !need(p)), ...A.filter(need)]; if (!L.length) return show(note('还没有人有评分，去打一场勾勾乐，第一个就是你。'));
    const f1 = v => (+v || 0).toFixed(1);
    show(`<section class="panel st-list"><div class="st-row gr-pr st-head"><span>#</span><span>谁</span><span>评分</span><span>最高</span><span>场</span><span>命中</span><span>打倒</span></div>
      ${L.map((p, i) => `<div class="st-p ${p.pid === me.id ? 'me' : ''}"><div class="st-row gr-pr"><span>${need(p) ? '–' : ['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="nm">${esc(p.name || '？')}${p.pid === me.id ? ' <em>你</em>' : ''}${need(p) ? `<small class="gr-need">再打 ${need(p)} 场上榜</small>` : ''}</span><b>${f1(p.rating)}</b><span>${f1(p.best)}</span><span>${+p.n || 0}</span><span>${+p.d.shot ? Math.round(100 * (+p.d.hit || 0) / +p.d.shot) + '%' : '–'}</span><span>${+p.d.ko || 0}</span></div></div>`).join('')}</section>`);
  }
  (() => { const s = document.createElement('style'); s.textContent = `
.gr-card{overflow:hidden;padding:10px 12px calc(10px + env(safe-area-inset-bottom))}
.gr-card h3{margin:2px 0 0;font-size:24px;flex:none}
.gr-card>.hint{margin:2px 0 6px;text-align:center;flex:none}
.gr-list{flex:0 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:minmax(0,1fr);gap:3px}
.gr-row{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;padding:4px 8px;border:0;border-radius:12px;background:rgba(255,255,255,.05);color:inherit;font:inherit;text-align:left}
.gr-row.me{background:rgba(255,207,61,.15);box-shadow:inset 0 0 0 1px rgba(255,207,61,.45)}
.gr-row.on{background:rgba(255,255,255,.13)}
.gr-row .rk{width:22px;flex:none;text-align:center;font-size:15px}
.gr-n{flex:1;min-width:0;display:block}
.gr-n>b{display:flex;align-items:center;font-size:15px;font-weight:700;line-height:1.25}
.gr-n u{text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gr-n em{flex:none;margin-left:6px;padding:1px 6px;border-radius:99px;background:linear-gradient(180deg,#ffe27a,#f0a500);color:#3a2400;font:900 11px/1.4 var(--fd,sans-serif)}
.gr-n small{display:block;font-size:12px;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gr-s{flex:none;font:900 21px/1 var(--fd,sans-serif);color:var(--gold2);font-variant-numeric:tabular-nums}
.gr-g{flex:none;width:28px;height:28px;border-radius:9px;display:flex;align-items:center;justify-content:center;font:900 17px/1 var(--fd,sans-serif);color:#fff;background:#5c6470}
.gr-g.gS{background:linear-gradient(180deg,#ffd43b,#f08c00);color:#3a1d00}.gr-g.gA{background:#2f9e44}.gr-g.gB{background:#1c7ed6}
.gr-more{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:4px 2px 8px}
.gr-more[hidden]{display:none}
.gr-more span{padding:5px 2px;border-radius:9px;background:rgba(0,0,0,.35);text-align:center}
.gr-more small{display:block;font-size:11px;color:var(--mute)}
.gr-more b{font-size:14px;white-space:nowrap}
.gr-tip{flex:none;margin:5px 0;text-align:center;font-size:12px;color:var(--mute)}
.gr-foot{flex:none;margin-top:auto;display:flex;gap:8px}
.endcard .gr-foot>*{flex:1 1 0;width:auto;margin:0;min-width:0}
.gr-pr{grid-template-columns:26px 1fr 40px 38px 28px 42px 36px;gap:4px;cursor:default}
.gr-need{display:block;font-size:11px;font-weight:400;color:var(--mute)}
.gr-note{padding:14px 4px;text-align:center}
@media (orientation:landscape) and (max-height:560px){
.gr-card{padding:6px calc(12px + env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left))}
.gr-card h3{font-size:19px;margin:0}.gr-card>.hint{margin:0 0 4px;font-size:12px}
.gr-list.many{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-auto-flow:dense}
.gr-row{min-height:44px;padding:2px 8px}
.gr-more{grid-column:1/-1;grid-template-columns:repeat(10,1fr);padding:2px 0 4px}
.gr-tip{display:none}.gr-foot{padding-top:6px}.gr-foot .btn{min-height:44px;padding-top:8px;padding-bottom:8px}
}
`; document.head.appendChild(s); })();
