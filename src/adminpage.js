  // ═════════ ✅ 超级管理那一页：每个游戏打勾（大家看不看得到）+ 0 到 10 分（2026-12-25）═════════
  // Jia Kai：「给我一个 zero to ten，我会打分，零就是 delete，十就是你要一直去 optimize 它的」。在「我」那页按一下就到，不用进房间。
  // 存在哪里：打勾 = party_config 'hidden'（跟以前一样）；分数 = 'featured' 里面的 score: { 游戏: 0 到 10 }。读和写都走 adminedit.js 的 aeCfgIn / aeCommit。
  // 改了先放 asEd（也放一份在手机，app 突然关掉下次打开会接着存），停手半秒才一起存；存以前先重读一次，才不会把别的手机改的盖掉。
  // 这一页是自己一层（#asPg），不在 #ov：房间里有人进来、画面重画，都不会跳回最上面。前缀：as… / .as-
  let asPg = null, asCode = '', asF = 'all', asBy = 'now', asQ = '', asOp = '', asT = 0, asT0 = 0, asBusy = false, asCh = false, asEd = {}, asBad = {};
  const asN = v => (Number.isInteger(v) && v >= 0 && v <= 10 ? v : null);
  const asScores = o => { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) if (k !== '__proto__' && asN(o[k]) != null) r[k] = o[k]; return r; }; // 坏的当没有；这一版不认识的游戏也留着，不要弄丢
  const asCur = k => { const e = asEd[k] || {}, s = admin.score || {}; return { h: 'h' in e ? e.h : admin.hidden.includes(k), s: 's' in e ? e.s : Object.prototype.hasOwnProperty.call(s, k) ? s[k] : null }; };
  const asKeep = () => { try { Object.keys(asEd).length ? store.set('pg.asEd', { at: Date.now(), ed: asEd }) : store.del('pg.asEd'); } catch {} };

  // ── 改 ──
  function asEdit(k, p) {
    asEd[k] = { ...(asEd[k] || {}), ...p }; delete asBad[k]; asCh = true; asKeep();
    const now = Date.now(); if (!asT) asT0 = now; clearTimeout(asT); asT = setTimeout(asFlush, Math.max(0, Math.min(500, asT0 + 2000 - now))); // 一直按也最多等 2 秒
    asPaint(k); asHead();
  }
  function asScore(k, n) { const c = asCur(k), p = { s: n }; if (n === 0) p.h = true; else if (c.s === 0) p.h = false; sfx.tap(); asOp = ''; asEdit(k, p); }
  function asTick(k) { const c = asCur(k), p = { h: !c.h }; if (c.h && c.s === 0) p.s = null; sfx.tap(); asEdit(k, p); } // 0 分的打勾回来 = 还原，变回没打分

  // ── 存 ──
  const asWait = (q, ms) => Promise.race([q, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
  async function asLoad() { try { const { data, error } = await asWait(sb.from('party_config').select('k,v'), 12000); if (error || !Array.isArray(data)) return false; aeCfgIn(data); return true; } catch { return false; } }
  async function asFlush() {
    clearTimeout(asT); asT = 0; const ks = Object.keys(asEd); if (asBusy || !ks.length) return;
    asBusy = true; asHead(); const E = { ...asEd }; let ok = false;
    try {
      if (aeCan() && (await asLoad())) { // 读不到就不写：不知道现在的顺序和精选，写下去会盖掉
        const hid = new Set(admin.hidden), sc = { ...(admin.score || {}) }, p = {};
        for (const k of ks) { const e = E[k]; if ('h' in e) { e.h ? hid.add(k) : hid.delete(k); p.hidden = 1; } if ('s' in e) { if (e.s == null) delete sc[k]; else sc[k] = e.s; p.score = 1; } }
        if (p.hidden) p.hidden = [...hid]; if (p.score) p.score = sc;
        ok = await aeCommit(p, true);
      }
    } catch (e) { console.warn('asFlush', e); }
    asBusy = false; let more = false; const hidd = ks.some(k => 'h' in E[k]);
    for (const k of ks) { if (asEd[k] !== E[k]) { more = true; continue; } if (ok) { delete asEd[k]; delete asBad[k]; } else asBad[k] = 1; } // 存的时候又改了的：留着下一次存
    if (!more) more = Object.keys(asEd).some(k => !asBad[k]);
    asKeep(); ks.forEach(k => asPaint(k)); asHead(); if (aeOn()) { if (hidd && !aeBusy()) aeDraw(); else ks.forEach(aeScored); if (!ok) fx.toast('没有存到，检查网络再试'); } if (!ok) sfx.err();
    if (more && !asT) { asT0 = Date.now(); asT = setTimeout(asFlush, 300); }
  }
  const asAgain = () => { asBad = {}; asFlush(); asAll(); };

  // ── 画面 ──
  function asKeys() {
    const q = asQ.trim().toLowerCase(), rk = k => { const s = asCur(k).s; return s == null ? 0.5 : s || -1; }; // 分数高到低，没打分的在后面，0 分最后
    let L = aeOrder(); if (asBy === 'score') L = L.map((k, i) => [k, i, rk(k)]).sort((a, b) => b[2] - a[2] || a[1] - b[1]).map(a => a[0]);
    return L.filter(k => { const c = asCur(k), g = GAMES[k]; return (asF === 'all' || (asF === 'none' ? c.s == null : c.h)) && (!q || q.split(/\s+/).every(w => (g.name + ' ' + gtags(k).join(' ') + ' ' + k).toLowerCase().includes(w))); });
  }
  const asRowH = k => `<div class="as-r" data-k="${k}"><div class="as-m">${shCov(k)}<div class="as-t"><b>${GAMES[k].name}</b><small></small></div><button class="as-c" role="checkbox" aria-label="${esc(GAMES[k].name)}：大家看得到"><i></i></button><button class="as-s" aria-label="${esc(GAMES[k].name)}：打分"></button></div><div class="as-x"></div></div>`;
  const asRow = k => asPg && asPg.querySelector(`.as-r[data-k="${k}"]`);
  function asPaint(k, el) { // 只改那一行
    const r = el && el.dataset ? el : asRow(k); if (!r) return; const c = asCur(k), op = asOp === k, bad = !!asBad[k], sig = [c.h, c.s, op, bad].join(); if (r._s === sig) return; r._s = sig;
    r.classList.toggle('off', c.h); r.querySelector('small').textContent = c.h ? '大家看不到' : shPpl(GAMES[k]);
    r.querySelector('.as-c').setAttribute('aria-checked', !c.h);
    const s = r.querySelector('.as-s'); s.className = 'as-s ' + (c.s == null ? '' : c.s === 0 ? 'z' : c.s >= 7 ? 'hi' : 'on'); s.textContent = c.s == null ? '打分' : c.s; s.setAttribute('aria-expanded', op);
    r.querySelector('.as-x').innerHTML = (op ? `<div class="as-p">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button data-n="${n}" class="${c.s === n ? 'on' : n ? '' : 'z'}">${n}</button>`).join('')}<button data-n="" class="no">不打</button></div>` : '')
      + (c.s === 0 ? '<div class="as-n"><span>0 = 不要了，已经收起来</span><button data-bk>还原</button></div>' : '') + (bad ? '<div class="as-n bad" role="alert"><span>这个没有存到，检查网络再按</span><button data-rt>再存</button></div>' : '');
  }
  function asAll() { if (asPg) asPg.querySelectorAll('.as-r').forEach(r => asPaint(r.dataset.k, r)); }
  function asHead() { // 上面的状态和每一格的数目
    if (!asPg) return; const all = Object.keys(GAMES).map(asCur), nb = Object.keys(asBad).length, e = asPg.querySelector('#asSt');
    e.textContent = nb ? `${nb} 个没存到` : asBusy || asT ? '正在存' : asCh ? '都存好了' : `${all.length} 个游戏`; e.classList.toggle('bad', !!nb);
    for (const [f, t] of [['all', '全部'], ['none', `没打分 ${all.filter(c => c.s == null).length}`], ['hid', `收起来的 ${all.filter(c => c.h).length}`]]) { const b = asPg.querySelector(`[data-f=${f}]`); b.textContent = t; b.setAttribute('aria-pressed', asF === f); }
    asPg.querySelector('#asBy').textContent = asBy === 'score' ? '分数高到低' : '现在的顺序';
  }
  function asList(top) {
    if (!asPg) return; const L = asKeys(), b = asPg.querySelector('#asL'); asOp = '';
    b.innerHTML = L.length ? L.map(asRowH).join('') : `<p class="as-0">${asQ.trim() ? '找不到，换个字试试' : asF === 'none' ? '全部都打分了' : '没有收起来的游戏'}</p>`; asAll(); asHead(); if (top) asPg.querySelector('.as-b').scrollTop = 0;
  }
  function asOpenRow(k) { // 展开 / 收起打分；上面那一行收起来时，手指按着的这一行不要跑掉
    const r = asRow(k), box = asPg.querySelector('.as-b'), y = r.getBoundingClientRect().top, old = asOp; asOp = old === k ? '' : k; sfx.tap(); if (old && old !== k) asPaint(old); asPaint(k);
    box.scrollTop += r.getBoundingClientRect().top - y; const d = r.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 8; if (asOp && d > 0) box.scrollTop += d;
  }
  function asOpen() {
    if (OFF) return void fx.toast('离线不能改，上网后再来'); if (!aeCan()) return; if (asPg) asShut();
    asCode = code || ''; asCh = false; asOp = ''; asQ = ''; asF = 'all';
    asPg = document.createElement('div'); asPg.id = 'asPg'; asPg.setAttribute('role', 'dialog'); asPg.setAttribute('aria-label', '超级管理');
    asPg.innerHTML = `<div class="as-h"><div class="as-w"><header><button id="asX" aria-label="回去">${shSvg('go')}</button><h1>超级管理</h1><span id="asSt" role="status"></span></header><div class="as-q"><input id="asQ" type="search" placeholder="找游戏" autocomplete="off" aria-label="找游戏"><button id="asBy" aria-label="换排法"></button></div><div class="as-f"><button data-f="all"></button><button data-f="none"></button><button data-f="hid"></button></div></div></div>
      <div class="as-b"><div class="as-w"><p class="as-i">打勾 = 大家看得到。分数只有我和 Claude 用来决定先修哪个。</p><div id="asL"></div></div></div>`;
    document.body.appendChild(asPg); asList(true);
    asPg.querySelector('#asX').onclick = () => { sfx.tap(); asShut(); };
    asPg.querySelector('#asBy').onclick = () => { sfx.tap(); asBy = asBy === 'score' ? 'now' : 'score'; asList(true); };
    asPg.querySelector('.as-f').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { sfx.tap(); asF = b.dataset.f; asList(true); } };
    { const i = asPg.querySelector('#asQ'); let t = 0; i.oninput = () => { clearTimeout(t); t = setTimeout(() => { asQ = i.value; asList(true); }, 120); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; }
    asPg.querySelector('#asL').onclick = e => {
      const b = e.target.closest('button'), r = b && b.closest('.as-r'); if (!r) return; const k = r.dataset.k;
      if (b.classList.contains('as-c') || 'bk' in b.dataset) asTick(k); else if (b.classList.contains('as-s')) asOpenRow(k); else if ('rt' in b.dataset) { sfx.tap(); asAgain(); } else if ('n' in b.dataset) asScore(k, b.dataset.n === '' ? null : +b.dataset.n);
    };
    asLoad().then(ok => { if (ok && asPg && !asCh && !asOp && !asQ) asList(); else asAll(); asHead(); if (Object.keys(asEd).length) asAgain(); });
  }
  function asShut() { if (!asPg) return; asPg.remove(); asPg = null; asOp = ''; asFlush(); asMe(); if (asCh && S && S.phase !== 'play') render(true); }
  function asWatch(inGame) { if (asPg && (inGame || (code || '') !== asCode)) asShut(); } // app.js 的 render：开始玩了 / 换了房间，这一页自己收起来（没存的照样存）

  // ── 「我」那页的入口：开过的手机放在名字和成绩下面，没开过的留在最下面 ──
  function asMe() {
    const t = $('#asTop'), l = $('#asLast'); if (!t || !l) return; const on2 = aeCan();
    t.innerHTML = on2 ? `<button class="gl as-go" id="asGo"><span><b>超级管理</b><small>哪个游戏给大家看，打几分</small></span>${shSvg('go')}</button>` : ''; l.hidden = on2;
    if (on2) $('#asGo').onclick = () => { sfx.tap(); asOpen(); };
  }
  { // 密码对了 / 登出了：入口马上跟着变（admin.ok 在 app.js、auth.js、shell.js 几个地方改，看着它就不用每个地方加一行）
    let v = admin.ok;
    Object.defineProperty(admin, 'ok', { get: () => v, set(x) { const c = v !== x; v = x; if (c) setTimeout(() => {
      asMe(); if (!S) aeDraw(); if (!v) { if (asPg) asShut(); return; }
      try { const o = store.get('pg.asEd', null); if (o && o.ed && Date.now() - o.at < 864e5) for (const k of Object.keys(o.ed)) { const e = o.ed[k], q = {}; if (!aeHas(k) || asEd[k] || !e) continue; if (typeof e.h === 'boolean') q.h = e.h; if ('s' in e && (e.s === null || asN(e.s) != null)) q.s = e.s; if (Object.keys(q).length) asEd[k] = q; } } catch {}
      asFlush(); // 上次没存完就关掉的：接着存
    }, 0); } });
  }
  if (!OFF && !S) { const r = store.get('pg.aeCfg', null); if (Array.isArray(r) && !admin.order) aeCfgIn(r); } // 一打开就用上次的排版，网络回来再换新的（不会先看到默认的顺序再跳）
  document.addEventListener('visibilitychange', () => { if (document.hidden && asT) asFlush(); }); // 切去别的 app：不等半秒，马上存
  window.addEventListener('online', () => { if (Object.keys(asBad).length) asAgain(); });
