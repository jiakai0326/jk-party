  // ═════════ 🏃 运动记录（2026-12-26）═════════ 开关 CH_ON.sport（chal.js）。关着 = 跟以前一模一样
  // 「运动」那个 tab 分两边：记录（谁都可以随时记）和 挑战（chal.js）。数字全部是服务器的（docs/sport_sql_draft.sql），合不合理在 sport_rule.js。
  // 登入、小字、曲线的样子、镜头、跑步、还没送出去的那一份，都用挑战那一套（ch*）。颜色只用 --g-*。
  const SP_SRC = { cam: '镜头', gps: 'GPS', self: '自己填' };
  const SP_IT = {
    walk: '<path d="M31 11v11l7 4 1 7M31 22l-5 5-3 6M31 13l-7 5M31 13l7 5"/><circle cx="32" cy="5" r="4.500"/>',
    swim: '<path d="M13 19l12-9 11 9"/><circle cx="46" cy="13" r="4.500"/><path class="ar" d="M5 27c4.500-5 9-5 13.500 0s9 5 13.500 0 9-5 13.500 0 9 5 13.500 0"/>',
    bike: '<circle class="ar" cx="15" cy="24" r="8.500"/><circle class="ar" cx="49" cy="24" r="8.500"/><path d="M15 24l10-13h15l9 13M25 11l8 13M40 11l-2-6h7M21 7h7"/>',
    ball: '<circle class="ar" cx="24" cy="12" r="9.500"/><path d="M31 19l12 12"/><circle cx="50" cy="8" r="4.500"/><path class="ar" d="M16 12h16M24 4v16"/>',
    gym: '<path d="M20 18h24M17 9v18M10 13v10M47 9v18M54 13v10"/>', other: '<path d="M32 8v20M22 18h20"/>',
  };
  const spIco = k => (CH_K[k] ? chIco(k) : `<svg class="ch-ico" viewBox="0 0 64 36" aria-hidden="true">${SP_IT[k]}<path class="fl" d="M3 34h58"/></svg>`);
  const sp = { side: 'rec', u: '', D: null, n: 7, k: 'all', kp: 0, d: '', all: 0 }; // side：rec 记录 / ch 挑战；D：sp_home 回来的；n k d：曲线看几天、哪一种、哪一天
  const spSeg = side => `<div class="ch-seg sp-seg" role="tablist">${[['rec', '记录'], ['ch', '挑战']].map(([k, t]) => `<button role="tab" data-sps="${k}" aria-selected="${k === side}" class="${k === side ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const spSegBind = () => $$('[data-sps]').forEach(b => (b.onclick = () => { if (sp.side === b.dataset.sps && !$('#chRe')) return; sfx.tap(); sp.side = b.dataset.sps; spMount(); }));
  const spMount = () => (!chU ? chDoor() : sp.side === 'ch' ? chList() : spHome());
  document.addEventListener('click', e => { if (CH_ON.sport && e.target.closest && e.target.closest('[data-go="chal"],[data-dpgo="chal"]')) sp.side = 'ch'; }, true); // 大厅那张「今天的挑战」：直接到挑战那边

  // ── 字 ──
  const spN = r => (r.k === 'other' ? r.n || '其他' : SPR.K[r.k].n), spKm = v => chKm(Math.floor(v / 10) * 10) + ' 公里';
  const spV = (k, v) => (SPR.K[k].u === 'rep' ? v + ' 下' : SPR.K[k].u === 'sec' ? chSec(v) : spKm(v));
  const spAmt = r => (r.v == null ? chMin(r.s) : spV(r.k, r.v)), spWhat = r => `${spN(r)} ${spAmt(r)}`;
  const spDay = (d, t) => (d === t ? '今天' : d === SPR.add(t, -1) ? '昨天' : d === SPR.add(t, -2) ? '前天' : chDate(d));
  const spTag = s => `<em class="sp-tg ${s}">${SP_SRC[s]}</em>`;

  // ── 曲线：每天一点。实心 = 镜头 / GPS，空心 = 那天有自己填的 ──
  const spBy = (L, k) => (k !== 'all' && SPR.K[k].u && L.some(r => r.k === k && r.v != null) ? 'v' : 's'), spFmt = (k, by, v) => (by === 's' ? (v < 60 && v ? v + ' 秒' : Math.round(v / 60) + ' 分钟') : spV(k, v));
  function spCurve(L, today, o) { // o：n 几天、k 哪一种、d 看哪一天、who 「他」
    const by = spBy(L, o.k), P = SPR.days(L, today, o.n, o.k, by), mx = Math.max(...P.map(p => p.v)), at = P.find(p => p.d === o.d) || P[P.length - 1], n1 = v => v.toFixed(1), tot = P.reduce((a, p) => a + p.v, 0), me = P.reduce((a, p) => a + p.self, 0);
    const miss = L.filter(r => r.d >= P[0].d && (o.k === 'all' || r.k === o.k) && (by === 's' ? r.s : r.v) == null).length, note = miss ? `<p class="ch-mu">${miss} 笔没写${by === 's' ? '几分钟' : '多少'}，没有算在里面。</p>` : '';
    if (!mx) return `<p class="ch-mu sp-no">这 ${o.n} 天没有${o.k === 'all' ? (miss ? '写几分钟的' : '') : SPR.K[o.k].n}记录。</p>${o.k === 'all' && miss ? note : ''}`;
    const W = 330, L0 = 20, R = 310, top = 16, bot = 132, X = i => L0 + (R - L0) * i / (o.n - 1), Y = v => bot - (bot - top) * v / mx, tk = o.n <= 7 ? P.map((p, i) => i) : [0, 7, 14, 21, 29], wk = d => '日一二三四五六'[new Date(d + 'T00:00:00Z').getUTCDay()];
    return `<div class="sp-now"><b>${spFmt(o.k, by, at.v)}</b><span>${spDay(at.d, today)}${at.self ? (at.self === at.v ? '，自己填' : `，其中自己填 ${spFmt(o.k, by, at.self)}`) : ''}</span></div>
      <svg viewBox="0 0 ${W} 158" role="img" aria-label="${o.n} 天，${P.filter(p => p.v).map(p => spDay(p.d, today) + ' ' + spFmt(o.k, by, p.v)).join('，')}"><path d="M${L0} ${top}H${R}M${L0} ${(top + bot) / 2}H${R}M${L0} ${bot}H${R}" class="gr"/><path d="M${n1(X(P.indexOf(at)))} ${top - 6}V${bot}" class="cu"/>
        <path class="sp-ar" d="M${L0} ${bot}L${P.map((p, i) => n1(X(i)) + ' ' + n1(Y(p.v))).join('L')}L${R} ${bot}Z"/><path class="sp-ln" d="M${P.map((p, i) => n1(X(i)) + ' ' + n1(Y(p.v))).join('L')}"/>
        ${P.map((p, i) => (p.v || p === at ? `<circle class="sp-pt ${p.self ? 'me' : ''}" cx="${n1(X(i))}" cy="${n1(Y(p.v))}" r="${p === at ? 6.5 : o.n > 7 ? 3.5 : 5}"/>` : '')).join('')}
        ${tk.map(i => `<text x="${n1(X(i))}" y="152" text-anchor="middle" class="${P[i] === at ? 'on' : ''}">${P[i].d === today ? '今天' : o.n <= 7 ? '周' + wk(P[i].d) : `${+P[i].d.slice(5, 7)}/${+P[i].d.slice(8)}`}</text>`).join('')}</svg>
      <div class="ch-lgh"><b>${o.n} 天一共 ${spFmt(o.k, by, tot)}</b>${me ? `<span><i class="sp-o"></i>${me === tot ? '全部自己填' : '有自己填的'}</span>` : ''}</div>${note}`;
  }
  const spCvTap = (box, n, today, ok) => { box.onclick = e => { const s = e.target.closest('svg'); if (!s) return; const r = s.getBoundingClientRect(), i = Math.round(((e.clientX - r.left) / r.width * 330 - 20) / 290 * (n - 1)); sfx.tap(); ok(SPR.add(today, Math.max(0, Math.min(n - 1, i)) - n + 1)); }; };

  // ── 记录页 ──
  async function spHome() {
    sp.side = 'rec'; if (sp.D && sp.u === (chU || {}).id) spDraw(); else { sp.D = null; sp.k = 'all'; sp.kp = 0; chWait('', 1); }
    const at = chSeq; await chFlushSay(); let r = await chApi('sp_home'); if (at !== chSeq) return; if (r.auth) return chNeed(spHome);
    if (r.err === '先写你的名字' && (await chNeedName())) { r = await chApi('sp_home'); if (at !== chSeq) return; }
    if (r.err) { if (!sp.D) chBad(r, spHome); return; } const same = sp.D && JSON.stringify(sp.D) === JSON.stringify(r.data) && !$('.ch-pend'); sp.D = r.data; sp.u = chU.id; if (!same) shCalm('ch', () => { if (at === chSeq) spDraw(!!$('#spGo')); });
  }
  const spLock = (r, t) => r.old || (r.c && r.d < t); // 在挑战里做的、算进挑战而那天过了的：不能删
  const spRow = (r, t, mine) => `<div class="ch-p sp-r">${spIco(r.k)}<span class="nm"><b>${esc(spWhat(r))}</b><small>${spTag(r.src)}${[r.v != null && r.s && r.k !== 'plank' ? chMin(r.s) : '', mine && r.c ? '算进挑战' : '', r.t ? esc(r.t) : ''].filter(Boolean).map(x => `<span>${x}</span>`).join('')}</small></span>${mine ? (spLock(r, t) ? '' : `<button class="ch-ib" data-spd="${r.id}" aria-label="删掉 ${esc(spWhat(r))}">×</button>`) : ''}</div>`;
  const spRows = (L, t, mine, d = '') => { return L.map(r => `${r.d === d ? '' : `<h3 class="sp-d">${spDay((d = r.d), t)}</h3>`}${spRow(r, t, mine)}`).join(''); };
  const spPal = p => { const L = p.logs, s = L.slice(0, 3).map(r => `${esc(spWhat(r))} ${spTag(r.src)}`).join('<br>'); return `<button class="ch-p sp-pal" ${p.pid ? `data-spu="${esc(p.pid)}"` : 'disabled'}><span class="av chr ${chxCls(chWho(p))}" style="--c:var(--g-pr)">${esc(String(p.name).slice(0, 1))}</span><span class="nm"><b>${esc(p.name)}</b><small>${s}${L.length > 3 ? `<br>还有 ${L.length - 3} 笔` : ''}</small></span></button>`; };
  function spDraw(keep) {
    const D = sp.D, L = D.logs, T = D.today, ks = [...new Set(L.map(r => r.k))]; if (sp.k !== 'all' && !ks.includes(sp.k)) sp.k = 'all'; const auto = () => { /* 他还没选：「全部」画的是几分钟，全部都没写几分钟就先给他看有数字的那一种，不要一张空的 */ const d0 = SPR.add(T, 1 - sp.n), R = L.filter(r => r.d >= d0), one = R.find(r => r.v != null); sp.k = one && !R.some(r => r.s) ? one.k : 'all'; }; if (!sp.kp) auto(); const cut = !sp.all ? L.slice(0, 6) : keep ? L : L.slice(0, 40), lk = L.some(r => spLock(r, T));
    const cv = () => spCurve(L, T, { n: sp.n, k: sp.k, d: sp.d });
    const at = chShow(`${chTop('挑战', '', 1)}<button class="gl-btn ye ch-w sp-go" id="spGo">记运动</button>${chPend()}
      ${L.length ? `<section class="gl ch-card ch-cv sp-cv"><div class="ch-hd"><h2>我的运动</h2><div class="sp-nd">${[7, 30].map(n => `<button data-spn="${n}" aria-pressed="${sp.n === n}" class="${sp.n === n ? 'on' : ''}">${n} 天</button>`).join('')}</div></div>${ks.length ? `<div class="sp-ks">${['all', ...ks].map(k => `<button data-spc="${k}" aria-pressed="${sp.k === k}" class="${sp.k === k ? 'on' : ''}">${k === 'all' ? '全部' : SPR.K[k].n}</button>`).join('')}</div>` : ''}<div id="spCv">${cv()}</div></section>`
        : `<p class="sp-hi">做了什么都可以记，不用参加挑战。</p><section class="gl ch-card ch-steps"><div class="ch-hd"><h2>怎么记</h2></div><ul class="ch-rules"><li><i>1</i><span>按「记运动」，选做了什么</span></li><li><i>2</i><span>用<b>镜头数</b>，或者<b>自己填</b></span></li><li><i>3</i><span>这里会画出你每天的<b>曲线</b></span></li></ul></section><button class="gl ch-go" data-sps="ch"><span><b>和朋友一起比</b><small>开一个挑战，看谁每天做到</small></span><i>›</i></button>`}
      ${D.pals.length ? `<div class="gl-h2"><span>朋友今天</span><small>${D.pals.length} 个人动了</small></div><section class="gl ch-card">${D.pals.map(spPal).join('')}</section>` : ''}
      ${L.length ? `<div class="gl-h2"><span>我的记录</span><small>30 天 ${L.length} 笔</small></div><section class="gl ch-card" id="spRw">${spRows(cut, T, 1)}${!sp.all && L.length > cut.length ? `<button class="ch-more" id="spAll">看全部 ${L.length} 笔</button>` : ''}</section>${lk ? '<p class="ch-mu c">在挑战里做的，还有算进挑战、那天过了的，不能删。</p>' : ''}` : ''}`, 'me', keep);
    const re = () => { $('#spCv').innerHTML = cv(); tap(); }, tap = () => { const b = $('#spCv'); if (b) spCvTap(b, sp.n, T, d => { sp.d = d; re(); }); }; tap(); chPendBind();
    // 几百笔一次画，旧手机会停 0.2 秒：先画看得到的，下面的一段一段接上去
    const more = (i, n) => { const s = $('#spRw'); if (!s || at !== chSeq || i >= L.length) return; s.insertAdjacentHTML('beforeend', spRows(L.slice(i, i + n), T, 1, L[i - 1].d)); bindX(); setTimeout(() => more(i + n, 60), 30); };
    chTap('spGo', spPick); chTap('spAll', () => { sp.all = 1; $('#spAll').remove(); more(cut.length, 40); });
    const mark = (k, v) => $$(`[data-${k}]`).forEach(x => { const on = x.dataset[k] === String(v); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }), pick = (k, v) => { mark(k, v); re(); }; // 换几天、换运动：只换曲线，下面的记录不用重画
    $$('[data-spn]').forEach(b => (b.onclick = () => { sfx.tap(); sp.n = +b.dataset.spn; sp.d = ''; if (!sp.kp) { auto(); mark('spc', sp.k); } /* 他没选过运动：换了天数要重新挑有数字的那一种。只换曲线，不可以整页重画 */ pick('spn', sp.n); })); $$('[data-spc]').forEach(b => (b.onclick = () => { sfx.tap(); sp.k = b.dataset.spc; sp.kp = 1; pick('spc', sp.k); }));
    $$('[data-spu]').forEach(b => (b.onclick = () => { sfx.tap(); spWho(b.dataset.spu, D.pals.find(p => p.pid === b.dataset.spu)); }));
    const bindX = () => $$('[data-spd]').forEach(b => b.onclick || (b.onclick = async () => { const r = L.find(x => x.id === b.dataset.spd); if (!r || !(await chSure(`删掉「${esc(spWhat(r))}」？`, r.c ? '挑战里的也会拿掉。' : '删了拿不回来。', '删掉', '留着'))) return; chBusy(b, async () => { const q = await chApi('sp_del', { p_id: r.id }); if (q.err) { sfx.err(); return fx.toast(q.err, 4500); } chTd.at = 0; fx.toast('删掉了'); sp.D.logs = L.filter(x => x !== r); if (at === chSeq) spDraw(1); }); })); bindX(); if (sp.all) more(cut.length, 60);
    const again = () => { clearTimeout(chTm); const my = chSeq; chTm = setTimeout(async () => { if (my !== chSeq || !$('#spGo')) return; if (!chSee() || $('.ch-full,.ch-sb')) return again(); const r = await chApi('sp_home'); if (my !== chSeq) return; if (r.data && !$('.ch-full,.ch-sb') && JSON.stringify(r.data) !== JSON.stringify(sp.D)) return shCalm('ch', () => { if (my !== chSeq) return; if ($('.ch-full,.ch-sb')) return again(); sp.D = r.data; spDraw(1); }); again(); }, window.__chPoll || 30000); }; again();
  }

  // ── 记一次：选运动 → 用镜头 / GPS，或自己填 ──
  function spSheet(html) {
    const b = document.createElement('div'); b.className = 'sheetbg ch-sb sp-sb'; b.innerHTML = `<div class="sheet ch-sheet sp-sh" role="dialog" aria-modal="true">${html}</div>`; document.body.appendChild(b);
    const off = () => b.remove(); b.onclick = e => { if (e.target === b && !b.dirty) off(); }; b.querySelector('.sp-x').onclick = off; return { b, off, q: s => b.querySelector(s) };
  }
  const spHd = (t, s = '') => `<div class="ch-hd"><h2>${t}</h2>${s ? `<small>${s}</small>` : ''}<button class="ch-ib sp-x" aria-label="关掉">×</button></div>`;
  function spPick() {
    const S = spSheet(`${spHd('做了什么？')}<div class="sp-sc"><div class="ch-kind sp-kd">${Object.keys(SPR.K).map(k => `<button data-spk="${k}">${spIco(k)}<b>${SPR.K[k].n}</b></button>`).join('')}</div></div>`);
    S.b.querySelectorAll('[data-spk]').forEach(b => (b.onclick = () => { sfx.tap(); S.off(); const k = b.dataset.spk; SPR.K[k].cam ? spHow(k) : spForm(k); }));
  }
  function spHow(k) {
    const K = SPR.K[k], S = spSheet(`${spHd(K.n)}<div class="sp-sc sp-how">${spIco(k)}</div><div class="sp-ft"><button class="gl-btn ye ch-w" id="spCam">${K.cam === 'gps' ? '用 GPS 量' : k === 'plank' ? '用镜头算秒' : '用镜头数'}</button><button class="gl-btn soft ch-w" id="spSelf">${K.cam === 'gps' ? '不用 GPS' : '没有 camera'}，自己填</button></div>`);
    S.q('#spCam').onclick = () => { sfx.tap(); S.off(); spWork(k); }; S.q('#spSelf').onclick = () => { sfx.tap(); S.off(); spForm(k); };
  }
  const spSaid = (d, x) => fx.toast(`存好了：${spWhat(d)}${d.chs && d.chs.length ? '，也算进挑战了' : ''}${x || ''}`, 4000);
  function spWork(k) { // 跟挑战同一个镜头 / GPS 画面，只是没有目标
    chWork({ kind: k, target: 1e9, today: chToday(), free: d => { sfx.ok(); spSaid(d); spHome(); } }, spHome);
  }
  // c = 从挑战页来的（只可以记今天、那一种）；draw = 存好以后画那个挑战
  function spForm(k, c, draw) {
    const K = SPR.K[k], id = chId(), I = (i, t, x = '') => `<div><label for="spI_${i}">${t}</label><input id="spI_${i}" ${x || 'inputmode="decimal"'} autocomplete="off"></div>`, two = (...a) => `<div class="ch-two">${a.join('')}</div>`; let day = '', dayB = null, more = 0; const gap = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5), back = () => { if (dayB != null && chSy) { day = chToday(-dayB); dayB = null; } return day ? gap(chToday(), day) : 0; }; // day = 他按过的那一天（存日期，不存「几天前」：开着过了半夜，按过的不可以自己变成另一天）；'' = 没有按过，跟着今天
    const F = K.u === 'rep' ? two(I('v', '几下', 'inputmode="numeric"'), I('m', '几分钟（可以不写）')) : K.u === 'sec' ? two(I('m', '几分', 'inputmode="numeric"'), I('s', '几秒', 'inputmode="numeric"')) : K.u === 'm' ? two(I('v', '几公里'), I('m', '几分钟')) + (K.need ? '' : '<p class="ch-mu">写一个就可以。</p>') : (k === 'other' ? I('n', '什么运动', `maxlength="${SPR.NAME}" placeholder="跳绳、瑜伽…"`) : '') + I('m', '几分钟');
    const S = spSheet(`${spHd(K.n, K.cam && K.cam !== 'gps' ? '没有 camera，自己填' : '自己填')}<div class="sp-sc" id="spF">${F}${c ? '' : '<label>哪一天</label><div id="spDs"></div>'}${I('t', '一句话（可以不写）', `maxlength="${SPR.NOTE}"`)}</div><div class="sp-ft" id="spFt"><p class="ch-err" id="spE" role="alert"></p><button class="gl-btn ye ch-w" id="spOk">存</button></div>
      <div class="sp-cf" id="spC" hidden><p class="ch-mu" id="spW"></p><p class="sp-yg">请确保你填的是准的，不然 YANG</p><button class="gl-btn ye ch-w" id="spY">准的，存</button><button class="gl-btn soft ch-w" id="spN">回去改</button></div>`), q = S.q;
    S.b.addEventListener('input', () => { S.b.dirty = 1; q('#spE').textContent = ''; }); // 写了字以后，按到旁边不会整个不见
    const up = () => { if (!S.b.isConnected) return; if (back() > 2) more = 1; days(); if (!q('#spC').hidden) cf(); };
    const days = () => { const e = q('#spDs'); if (!e) return; const ago = back(), bt = (n, t) => `<button data-spa="${n}" aria-pressed="${ago === n}" class="${ago === n ? 'on' : ''}">${t}</button>`, sh = n => { const d = chToday(-n); return `${+d.slice(5, 7)}/${+d.slice(8)}`; };
      e.innerHTML = `<div class="ch-seg">${bt(0, '今天')}${bt(1, '昨天')}${bt(2, '前天')}<button data-spa="x" class="${more ? 'on' : ''}">更早</button></div>${more ? `<div class="ch-seg sp-er">${[3, 4, 5, 6, 7].map(n => bt(n, sh(n))).join('')}</div>` : ''}${ago && K.cam ? '<p class="ch-mu">补记的只进记录，不算进挑战。</p>' : ''}`;
      e.querySelectorAll('[data-spa]').forEach(b => (b.onclick = () => { sfx.tap(); S.b.dirty = 1; const v = b.dataset.spa; if (v === 'x') more = 1; const n = v === 'x' ? Math.max(3, back()) : +v; if (v !== 'x') more = n > 2 ? 1 : 0; day = chToday(-n); dayB = chSy ? null : n; /* 手机的时间还没对好：先记几天前，对好了再换成真的日期 */ q('#spE').textContent = ''; days(); })); }; days();
    { const nx = () => setTimeout(() => { if (!S.b.isConnected) return; up(); nx(); }, chMid() * 1000 + 1500); nx(); if (!chSy) chSync().then(up); /* 手机的时间刚动过：先对好 */ const wk = () => { if (!S.b.isConnected) return document.removeEventListener('visibilitychange', wk); if (document.hidden) return; up(); if (!chSy) chSync().then(up); }; document.addEventListener('visibilitychange', wk); /* 锁屏时计时器停住：醒来马上看一次是不是过了半夜 */ } // 过半夜：按钮换成新的，确认页也讲清楚
    const num = (i, int) => { const e = q('#spI_' + i); return e ? chRead(e.value, int) : null; }, err = t => { q('#spE').textContent = t; sfx.err(); };
    const read = () => { // 回 { e 哪里不对 } 或一笔
      const a = num('v', K.u === 'rep'), m = num('m'), s = num('s'); if ([a, m, s].some(x => Number.isNaN(x))) return { e: Number.isNaN(a) && num('v') >= 0 ? '几下只写整数' : '只写数字' }; const n = k === 'other' ? q('#spI_n').value.trim() : null; if (k === 'other' && !n) return { e: '写什么运动' };
      if (back() > 7) return { e: '那天超过 7 天了，选别的日子' };
      const r = { k, n, sy: chSy, d: day || chToday(), t: q('#spI_t').value.trim() || null, v: K.u === 'sec' ? (m == null && s == null ? null : Math.round((m || 0) * 60 + (s || 0))) : K.u && a != null ? Math.round(K.u === 'm' ? a * 1000 : a) : null, s: K.u === 'sec' ? null : m == null ? null : Math.round(m * 60) }; if (K.u === 'sec') r.s = r.v;
      const L = ((sp.u === (chU || {}).id && sp.D && sp.D.logs) || []).filter(x => x.d === r.d), sum = (f, g) => L.filter(g).reduce((x, y) => x + (y[f] || 0), 0);
      return { ...r, e: L.filter(x => !x.old).length >= SPR.MAX ? `一天最多记 ${SPR.MAX} 笔` : SPR.check(k, r.v, r.s, sum('v', x => x.k === k), sum('s', () => true)) };
    };
    const turn = on => { q('#spC').hidden = !on; q('#spF').hidden = q('#spFt').hidden = on; }; let R = null, cfT = '';
    const cf = () => { if (!R.sy && chSy) { const x = read(); if (!x.e) { R = x; cfT = ''; } } /* 按「存」以后才知道手机的日期是错的：换成真的那一天 */ const t = chToday(), old = cfT && cfT !== t && R.d < t; cfT = cfT || t; cf.t = t; q('#spW').innerHTML = `${esc(spWhat(R))}，${spDay(R.d, t)}${old ? `<br><b class="sp-mid">过半夜了。这是${spDay(R.d, t)}的${CH_K[k] ? '，只进记录，不算进挑战' : ''}。今天做的就按「回去改」再存。</b>` : ''}`; }; // 确认页写哪一天。开着过了半夜（cfT = 打开那天）：先讲清楚
    q('#spOk').onclick = () => { R = read(); if (R.e) return err(R.e); sfx.tap(); if (document.activeElement) document.activeElement.blur(); cfT = ''; cf(); turn(true); S.b.querySelector('.sp-sh').scrollTop = 0; };
    q('#spN').onclick = () => { sfx.tap(); turn(false); };
    q('#spY').onclick = e => chBusy(e.currentTarget, async () => { if (cf.t !== chToday()) { sfx.err(); return cf(); } // 刚刚过半夜，他看到的还是「今天」：换好字，再按一次才存
      // 先放手机才送：关掉 app、断网都不会不见
      const d = { id, sp: 1, k, v: R.v || R.s, s: R.s || 1, u: chU.id, tx: spWhat(R) + ' ', add: { p_id: id, p_kind: k, p_value: R.v, p_secs: R.s, p_day: R.d, p_note: R.t, p_name: R.n, p_priv: !!(c && c.vis === 'in') }, ...(chSy ? {} : { raw: { t: Date.now(), n: gap(chToday(), R.d) } }) };
      chDraft.set(d); const at = chSeq, r = await chSend(d), shut = !S.b.isConnected, away = shut && at !== chSeq; /* 慢慢送的时候他自己关掉了表（away = 还去了别页，不要拉他回来） */ if (r.err) { if (shut) { sfx.err(); return fx.toast(`刚才的 ${d.tx}没有存到：${r.err}`, 7000); } turn(false); return err(r.err); } S.off();
      if (r.net) { fx.toast(chNetT(r), 4500); chLater(); return void (away || (c ? draw(c) : spHome())); }
      sfx.ok(); if (!c || away) { spSaid(r.data); sp.d = ''; if (away) sp.D = null; return void (away || spHome()); }
      const was = chNow(c), g = await chApi('ch_get', { p_code: c.code }), z = g.data; spSaid(r.data, r.data.chs.includes(c.code) ? '' : '。没有算进这个挑战'); sp.D = null; if (z) { if (was < c.target && chNow(z) >= c.target) { fx.confetti(60); sfx.big(); } draw(z); }
    });
  }

  // ── 挑战页里：哪一天有多少是自己填的（只有参加的人的那一份有 self）──
  const spSelf = (c, p) => { const L = (p.self || []).map((v, i) => [i + 1, v]).filter(x => x[1]); return CH_ON.sport && L.length ? `<small class="sp-me">自己填：${L.slice(-5).map(([d, v]) => `${d === c.day && chPhase(c) === 'live' ? '今天' : `第 ${d} 天`} ${chVu(c.kind, v)}`).join('、')}${L.length > 5 ? `，前面还有 ${L.length - 5} 天` : ''}</small>` : ''; };

  // ── 点一个朋友：他这 7 天的运动（放在 data.js 那张卡的下面）──
  function spWho(pid, p) { shPerson(pid); if (!$('#dpPc') || $('#dpPc').dataset.id !== pid) { shSheet(`<div class="sh-gd"><h3>${esc(p.name)}</h3><div id="dpPc" data-id="${esc(pid)}"></div></div>`, 'gd dp-pf'); spCard(pid); } }
  async function spCard(id) {
    const a = $('#dpPc'); if (!CH_ON.sport || !chAvail() || !a) return; const e = document.createElement('div'); e.id = 'spPc'; e.className = 'sp-box'; a.after(e); const hd = '<div class="gl-h2"><span>运动</span></div>';
    e.innerHTML = hd + '<p class="gl-mu cen sh-no" role="status">载入中…</p>'; const u = await chSess(); if (!e.isConnected) return; if (!u) return e.remove();
    const r = await chApi('sp_who', { p_pid: id }); if (!e.isConnected) return; if (r.err && !r.auth) { e.innerHTML = `${hd}<p class="gl-mu cen sh-no">${r.net ? '网络不通，他的运动还没载到' : esc(r.err)}</p><button class="gl-btn soft ch-w" id="spRe">再试</button>`; chTap('spRe', () => { e.remove(); spCard(id); }); return; }
    if (!r.data) return e.remove(); const L = r.data.logs, T = r.data.today, o = { n: 7, k: 'all', d: '' };
    e.innerHTML = `${hd}${L.length ? `<section class="gl ch-card ch-cv"><div id="spWc">${spCurve(L, T, o)}</div></section><section class="gl ch-card">${spRows(L.slice(0, 5), T)}</section>` : '<p class="gl-mu cen sh-no">这 30 天没有运动记录</p>'}`;
    const b = e.querySelector('#spWc'); if (b) spCvTap(b, 7, T, d => { o.d = d; b.innerHTML = spCurve(L, T, o); });
  }
