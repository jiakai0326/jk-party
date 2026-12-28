  // ═════════ ✏️ 超级管理：像 iPhone 那样编辑大厅排版（2026-12-22）═════════
  // 长按一个游戏（或按「✏️ 编辑」）→ 游戏会抖：✕ 移除（大家都看不到）、按住拖换位置、☆ 放进精选、点一下设成最上面的大卡。
  // 存在哪里：跟以前一样两行 party_config（只有超级密码写得进）——
  //   hidden   = { list: [收起来的] }
  //   featured 里还有 score: { 游戏: 0 到 10 } = Jia Kai 打的分（adminpage.js），写精选的时候一定要带着
  //   featured = { list: [精选，照顺序], order: [全部游戏的顺序], hero: '大卡的游戏' | '' = 不要大卡 }   ← order / hero 是这次加的，没有就是照默认
  // 以后新加的游戏不在 order 里：这一版新的（fresh 3）排最前面、自动进精选；其它排最后。order 里已经没有的游戏直接跳过。
  // 2026-12-28：外面的「游戏」那页（shell.js）也用同一套：一样的顺序、一样可以编辑，编辑的时候每张卡看得到分数、可以直接打 0 到 10。
  // ui.ae：1 = 在房间里编辑，2 = 在外面的游戏页编辑（换了地方就自己停）
  // 前缀：函数 / 变量 ae…，画面 .ae… / #ae…
  let aeP = null, aeNoClick = 0, aeTouchAt = 0, aeRaf = 0, aeSig = '', aeJobs = 0, aeDirty = {}, aeQ = Promise.resolve(), aeCfgSeen = 0, aeChecked = 0, aeTl = 0, aeHero0 = null, aeFS = new Set(), aeWas = 0;
  try { aeWas = store.get('pg.aeAdm', 0) ? 1 : 0; } catch {}
  const aeCan = () => !!(sb && admin.ok && !OFF); // 离线不能改（改了也存不到大家那里）
  const aeAt = () => (S ? (S.phase !== 'play' ? 1 : 0) : shT === 'games' && shAlive() ? 2 : 0); // 现在的画面可不可以编辑
  const aeOn = () => !!(ui.ae && aeCan() && ui.ae === aeAt());
  const aeDraw = () => { if (S) render(true); else if (aeAt() === 2) shPaintGames(); };
  const aeHid = () => Object.keys(GAMES).filter(k => asCur(k).h); // 收起来的（刚打 0 分、还没存完的也算）
  const aeBusy = () => !!(aeP && aeP.drag); // 正在拖：画面先不要重画
  const aeVib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
  const aeSigNow = () => JSON.stringify([admin.hidden, admin.feat, admin.order || null, admin.hero == null ? null : admin.hero]);
  const aeHas = k => Object.prototype.hasOwnProperty.call(GAMES, k); // 存的东西里的名字：真的是游戏才算
  const aeStrs = a => (Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string'))] : null);

  // 大卡：HERO 是 app.js 的那一个，这里只换里面的内容
  function aeHeroFix() {
    if (!aeHero0) aeHero0 = { ...HERO };
    for (const k of Object.keys(HERO)) delete HERO[k];
    if (admin.hero == null || (admin.hero && !aeHas(admin.hero))) Object.assign(HERO, aeHero0); // 没设过 / 那个游戏已经没有了 → 默认
    else if (admin.hero) HERO[admin.hero] = aeHero0[admin.hero] || '旗舰 · ' + (GAMES[admin.hero].tags[0] || '推荐');
  }
  // 从 party_config 读进来（app.js 的 adminLoadCfg 每分钟叫一次；房间里有人改了也会叫）
  function aeCfgIn(rows) {
    if (OFF) rows = store.get('pg.aeCfg', null); // 离线：用上次上网时的排版
    else if (Array.isArray(rows) && rows.length) store.set('pg.aeCfg', rows.filter(r => r && (r.k === 'hidden' || r.k === 'featured')));
    if (!Array.isArray(rows) || aeBusy() || aeJobs) return; // 自己正在改：先不要被旧的盖掉
    for (const r of rows) {
      const v = (r && r.v) || {};
      if (r && r.k === 'hidden') admin.hidden = aeStrs(v.list) || [];
      if (r && r.k === 'featured') { const o = aeStrs(v.order); admin.feat = aeStrs(v.list); admin.order = o && o.length ? o : null; admin.hero = typeof v.hero === 'string' ? v.hero : null; admin.score = asScores(v.score); }
    }
    aeHeroFix(); asAll(); asHead();
    const sig = aeSigNow();
    if (sig !== aeSig) { aeSig = sig; if (S && S.phase !== 'play') render(); else if (!S) aeDraw(); } // 别人改了排版：大厅马上跟着变
  }
  // 全部游戏现在的顺序
  function aeOrder() {
    const all = Object.keys(GAMES);
    if (admin.order) { const ks = new Set(admin.order), nw = all.filter(k => !ks.has(k)); return [...nw.filter(k => GAMES[k].fresh === 3).reverse() /* 同一天上线的：后加的在前面 */.sort((a, b) => (GAMES[b].born || '').localeCompare(GAMES[a].born || '')), ...admin.order.filter(aeHas), ...nw.filter(k => GAMES[k].fresh !== 3)]; }
    const f = featList(true); return [...f, ...all.filter(k => !f.includes(k))];
  }
  // 有存过顺序时的精选（app.js 的 featList 会转来这里）
  function aeFeat(raw) {
    const ks = new Set(admin.order), ft = new Set(admin.feat || FEAT_DEFAULT);
    return [...Object.keys(HERO), ...aeOrder().filter(k => !HERO[k] && (ks.has(k) ? ft.has(k) : GAMES[k].fresh === 3))].filter(k => aeHas(k) && (raw || !admin.hidden.includes(k)));
  }
  // 大厅的游戏照存过的顺序排（没存过就不动：精选在前、常玩的在前）
  function aeSort(keys) {
    aeFS = new Set(featList(true));
    if (S && S.cfgN && S.cfgN !== aeCfgSeen) { aeCfgSeen = S.cfgN; if (!aeBusy() && !aeJobs) setTimeout(adminLoadCfg, 0); } // 房间里有人改了排版：马上重读
    if (!admin.order) return keys;
    const pos = {}; aeOrder().forEach((k, i) => (pos[k] = i));
    return keys.sort((x, y) => (HERO[x] ? -1 : pos[x]) - (HERO[y] ? -1 : pos[y]));
  }
  const aeDom = () => $$('#allTiles [data-game]').map(t => t.dataset.game);
  function aeMerge(dom, old) { // 画面上的顺序 + 画面上没有的（收起来的…）放回原本前面那个的后面
    const out = dom.slice(), has = new Set(dom);
    old.forEach((k, i) => { if (has.has(k)) return; let j = i - 1; while (j >= 0 && !has.has(old[j])) j--; out.splice(j < 0 ? 0 : out.indexOf(old[j]) + 1, 0, k); has.add(k); });
    return out;
  }
  const aeSnap = () => (admin.order || !$('#allTiles') ? aeOrder() : aeMerge(aeDom(), aeOrder())); // 第一次改：把现在看到的顺序定下来
  const aeList = (order, fs) => order.filter(k => fs.has(k));

  // 先改画面，再排队存进 Supabase（一个一个存，不会后发先到）
  // quiet = 从「超级管理」那一页改的：不重画房间，没存到由那一页自己讲
  const aeSet = (key, val) => { let t = 0; const c = window.AbortController ? new AbortController() : null, q = sb.rpc('party_admin_set', { pw: admin.pw, key, val }), r = c && q.abortSignal ? q.abortSignal(c.signal) : q; return Promise.race([Promise.resolve(r).then(x => x.data === true), new Promise(y => { t = setTimeout(() => { if (c) c.abort(); y(false); }, 15000); })]).finally(() => clearTimeout(t)); }; // 网络卡住 15 秒当没存到，后面的才不会一直等
  function aeCommit(p, quiet) {
    if (!aeCan()) return Promise.resolve(false);
    if ('hidden' in p) { admin.hidden = p.hidden; aeDirty.h = aeTl = 1; }
    for (const k of ['feat', 'order', 'hero']) if (k in p) { admin[k] = p[k]; aeDirty.f = aeTl = 1; }
    if ('score' in p) { admin.score = p.score; aeDirty.f = 1; } // 分数别人看不到：不用叫房间里的人重读
    aeHeroFix(); aeSig = aeSigNow(); if (!quiet) aeDraw();
    aeJobs++;
    return (aeQ = aeQ.then(async () => {
      const d = aeDirty; aeDirty = {}; let ok = true;
      try {
        if (d.h) ok = (await aeSet('hidden', { list: admin.hidden })) && ok;
        if (d.f) { const val = { list: admin.feat }; if (admin.order) val.order = admin.order; if (admin.hero != null) val.hero = admin.hero; if (admin.score && Object.keys(admin.score).length) val.score = admin.score; ok = (await aeSet('featured', val)) && ok; }
      } catch { ok = false; }
      aeJobs--;
      if (!ok) { if (!quiet) { fx.toast('没有存成功（密码可能改了，或者没网）'); sfx.err(); } if (!aeJobs) adminLoadCfg(); return false; }
      if (!aeJobs) { if (aeTl) { aeTl = 0; if (!quiet || !S || S.phase !== 'play') aeTell(); } aeCheck(); } // 正在玩：不动房间，他们一分钟内自己会重读
      return true;
    }));
  }
  // 告诉同一个房间的人「排版改了」：他们马上重读，不用等一分钟
  function aeTell() { if (!S || !code) return; aeCfgSeen = (S.cfgN || 0) + 1; save(st => { st.cfgN = (st.cfgN || 0) + 1; }); }
  // 第一次存完读回来看一次：数据库有没有真的收下顺序
  async function aeCheck() {
    if (aeChecked || !admin.order) return; aeChecked = 1;
    try { const { data } = await sb.from('party_config').select('k,v'); const f = (data || []).find(r => r.k === 'featured'); if (!(f && f.v && Array.isArray(f.v.order) && f.v.order.length)) fx.toast('⚠️ 顺序没有存进数据库，叫 Claude 看 party_admin_set'); } catch {}
  }

  function aeEnter() {
    if (OFF) { fx.toast('✈️ 离线模式不能编辑排版，上网后再改'); return false; }
    if (!aeCan() || !aeAt()) return false;
    const f = document.activeElement; if (f && f.blur && f.id === 'gSearch') f.blur();
    ui.ae = aeAt(); ui.aeK = null; ui.q = ''; ui.gs = null; ui.admin = false; if (ui.ae === 2) { shQ = ''; shFind = false; } aeVib(18); sfx.tap(); aeDraw(); return true;
  }
  function aeExit() { aeUp(true); ui.ae = false; ui.aeK = null; sfx.ok(); aeDraw(); }
  function aeHide(k) {
    if (!aeHas(k) || admin.hidden.includes(k)) return;
    if (ui.aeK === k) ui.aeK = null; sfx.tap();
    aeCommit({ hidden: [...admin.hidden, k] });
    if (S && S.game === k) fx.toast('这个现在选着：换别的游戏后，大家就看不到它了');
  }
  function aeBack(k) { if (asCur(k).s === 0) { asTick(k); aeDraw(); return; } /* 0 分的放回来 = 变回没打分 */ sfx.ok(); aeCommit({ hidden: admin.hidden.filter(x => x !== k) }); }
  function aeStar(k) {
    if (!aeHas(k)) return;
    if (HERO[k]) { fx.toast('👑 大卡一定在精选里'); return; }
    const order = aeSnap(), fs = new Set(featList(true)); fs.has(k) ? fs.delete(k) : fs.add(k); sfx.tap();
    aeCommit({ order, feat: aeList(order, fs) });
  }
  function aeHero(k) { // 设成最上面的大卡 / 不要大卡（变回普通的，还留在精选）
    if (!aeHas(k)) return;
    const order = aeSnap(), fs = new Set(featList(true)); sfx.tap();
    aeCommit({ order, feat: aeList(order, fs), hero: HERO[k] ? '' : k });
  }
  function aeReset() {
    if (!confirm('恢复默认排版？\n顺序、⭐ 精选、最上面的大卡 都变回原本的。\n已移除的游戏不变（在下面点一下就放回来）。')) return;
    ui.aeK = null; aeCommit({ feat: null, order: null, hero: null }); fx.toast('↺ 变回默认排版了');
  }
  function aeCycle(k) { // ⚙️ 超级管理那张表：普通 → ⭐ 精选 → 🙈 收起 → 普通
    if (!aeCan() || !aeHas(k)) return Promise.resolve(false);
    if (admin.hidden.includes(k)) { const order = aeSnap(), fs = new Set(featList(true)); if (!HERO[k]) fs.delete(k); return aeCommit({ hidden: admin.hidden.filter(x => x !== k), order, feat: aeList(order, fs) }); }
    const order = aeSnap(), fs = new Set(featList(true));
    if (fs.has(k)) return aeCommit({ hidden: [...admin.hidden, k] });
    fs.add(k); return aeCommit({ order, feat: aeList(order, fs) });
  }

  // ── 画面 ──
  function aeChip() { return !aeOn() && (aeCan() || (OFF && aeWas)) ? '<button class="cat aecat" id="aeEdit">✏️ 编辑</button>' : ''; }
  function aeTop() { return aeOn() ? '<div class="aebar"><span><b>✏️ 编辑排版</b><small>改了，大家看到的也会跟着变</small></span><button class="btn gold" id="aeDone">完成</button></div>' : ''; }
  function aeBadge(k) {
    if (!aeOn()) return '';
    return `<i class="aex" data-aex="${k}" aria-label="移除">✕</i>${HERO[k] ? '<i class="aes on">👑</i>' : `<i class="aes ${aeFS.has(k) ? 'on' : ''}" data-aes="${k}" aria-label="精选">${aeFS.has(k) ? '⭐' : '☆'}</i>`}${aeSc(k)}`;
  }
  const aeSc = k => { const s = asCur(k).s; return `<i class="aen ${s == null ? '' : s >= 7 ? 'hi' : 'on'} ${asBad[k] ? 'bad' : ''}">${s == null ? '打分' : s}</i>`; }; // 卡上的分数（只有编辑的时候看得到）
  function aeScored(k) { // 打了分 / 存好了：只换那张卡和下面那条，图不会闪
    const t = aeTile(k), n = t && t.querySelector('.aen'); if (n) n.outerHTML = aeSc(k); aeActUp();
  }
  function aeActUp() { const a = $('.aeact'); if (a) { a.outerHTML = aeAct(); aeActBind(); } }
  function aeScoreTap(k, n) { asScore(k, n); if (n === 0) { ui.aeK = null; fx.toast('0 分 = 收起来了，在最下面可以放回来'); aeDraw(); } else aeScored(k); }
  function aeTray() {
    if (!aeOn()) return '';
    const hid = aeHid();
    return `<div class="aetray"><div class="lbl">🗑 已移除的游戏${hid.length ? `（${hid.length} 个）` : ''}</div>${hid.length ? `<p class="hint">点一下就放回来。</p><div class="aetl">${hid.map(k => `<button data-aeback="${k}"><span>${GAMES[k].icon}</span>${GAMES[k].name}<i>＋</i></button>`).join('')}</div>` : '<p class="hint">没有。按游戏角落的 ✕，它就会收来这里，大家都看不到。</p>'}<button class="btn ghost" id="aeReset">↺ 恢复默认排版</button></div>`;
  }
  function aeAct() { // 下面那条：没选 = 怎么用；点了一个游戏 = 它可以做什么
    const k = ui.aeK && aeHas(ui.aeK) && !asCur(ui.aeK).h ? ui.aeK : null;
    const dn = '<button class="btn gold aedone2" id="aeDone2">完成</button>'; // 横屏：上面那条会滑走，完成放在下面
    if (!k) return `<div class="startbar sb2 aeact"><p>按住拖 = 换位置　✕ = 移除　☆ = 放进精选<br>点一下游戏 = 打 0 到 10 分，或设成大卡 👑</p>${dn}</div>`;
    const g = GAMES[k], hero = !!HERO[k], ft = aeFS.has(k), sc = asCur(k).s;
    return `<div class="startbar sb2 aeact" style="--gc:${g.color}"><div class="aeh"><span class="ti">${g.icon}</span><b>${g.name}</b><button class="ib" id="aeSelX" aria-label="不选了">×</button></div><div class="aesr" role="group" aria-label="打分">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button data-aen="${n}" class="${sc === n ? 'on' : n ? '' : 'z'}">${n}</button>`).join('')}<button data-aen="" class="no">不打</button></div>${asBad[k] ? '<p class="aebd">这个分数没有存到，检查网络，再按一次</p>' : ''}<div class="aebs"><button data-aeh="${k}">${hero ? '👑 不当大卡' : '👑 当大卡'}</button>${hero ? '' : `<button data-aes="${k}">${ft ? '⭐ 拿出精选' : '☆ 放进精选'}</button>`}<button class="danger" data-aex="${k}">✕ 移除</button></div>${dn}</div>`;
  }
  function aeAdBtn() { return aeCan() && S && S.phase !== 'play' ? '<button class="btn ghost" id="aeFromAd">✏️ 像 iPhone 那样编辑大厅排版</button>' : ''; }

  // ── 长按 / 拖 ──
  const aeTile = k => $$('#allTiles [data-game]').find(t => t.dataset.game === k);
  function aeDown(k, x, y, touch) {
    aeUp(true);
    aeP = { k, x0: x, y0: y, x, y, touch, drag: false, moved: false };
    aeP.tm = setTimeout(aeHold, aeOn() ? (touch ? 220 : 400) : 500); // 平时长按半秒进编辑；编辑中按住一下就拿起来
  }
  function aeHold() {
    const p = aeP; if (!p || p.drag) return; p.tm = 0;
    if (!aeOn()) { aeNoClick = Date.now() + 900; if (!aeEnter()) { aeP = null; return; } p.entered = true; if (!p.touch) return; } // 手指不用放开，可以接着拖
    aeGrab(p);
  }
  // 格子在画面上的位置（不算抖动 / 动画）
  function aeBox(t, box, br) { const own = t.offsetParent === box; return { l: br.left + t.offsetLeft - (own ? -box.clientLeft : box.offsetLeft), t: br.top + t.offsetTop - (own ? -box.clientTop : box.offsetTop), w: t.offsetWidth, h: t.offsetHeight }; }
  function aeGrab(p) {
    const el = aeTile(p.k), box = el && el.parentNode; if (!el || HERO[p.k] || !aeOn()) return; // 大卡固定在最上面，不拖
    p.drag = true; p.el = el; p.gy = p.y; p.at = Date.now(); p.o0 = aeSnap(); p.d0 = aeDom().join();
    const r = aeBox(el, box, box.getBoundingClientRect());
    p.w = r.w; p.h = r.h; p.ox = clamp(p.x - r.l, 0, r.w); p.oy = clamp(p.y - r.t, 0, r.h);
    el.classList.add('aedrag'); aeVib(12); aeNoClick = Date.now() + 900; aeMoveTo();
    cancelAnimationFrame(aeRaf); aeRaf = requestAnimationFrame(aeTick);
  }
  function aeMoveTo() {
    const p = aeP; if (!p || !p.drag) return;
    const el = p.el, box = el.parentNode; if (!el.isConnected || !box) { aeUp(true); return; }
    const br = box.getBoundingClientRect(), cx = p.x - p.ox + p.w / 2, cy = p.y - p.oy + p.h / 2;
    const tiles = $$('#allTiles [data-game]:not(.hide):not(.wide)');
    const hit = tiles.find(t => { if (t === el) return false; const q = aeBox(t, box, br); return cx > q.l && cx < q.l + q.w && cy > q.t && cy < q.t + q.h; });
    if (hit) { // 拖到别的格子上：插进去，其它的滑过去让位
      const was = new Map(tiles.map(t => [t, aeBox(t, box, br)]));
      if (el.compareDocumentPosition(hit) & 4) hit.after(el); else box.insertBefore(el, hit);
      p.moved = true; sfx.tick();
      for (const t of tiles) { if (t === el || !t.animate) continue; const a = was.get(t), b = aeBox(t, box, br), dx = a.l - b.l, dy = a.t - b.t; if (dx || dy) t.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'translate(0,0)' }], { duration: 170, easing: 'ease-out' }); }
    }
    const r = aeBox(el, box, br);
    el.style.transform = `translate(${Math.round(p.x - p.ox - r.l)}px,${Math.round(p.y - p.oy - r.t)}px) scale(1.08)`;
  }
  function aeTick() { // 拖到上下边：页面自己滑
    const p = aeP; if (!p || !p.drag) return;
    if (Date.now() - p.at > 20000) { aeUp(true); return; } // 20 秒完全没动：当作手已经放开了（放手那一下万一没收到，大厅不会一直停着不更新）
    // 上边 = 贴着顶的那条（搜索 / 分类）下面，下边 = 最下面那条上面。要往那个方向拖过才滑（拿起来的地方刚好在边上不算）
    const gb = $('.gbar') || $('.sh .aebar'), tp = $('.top'), bar = $('.aeact'), gr = gb && gb.getBoundingClientRect(), gs = gb && getComputedStyle(gb), t0 = tp ? Math.max(0, tp.getBoundingClientRect().bottom) : 48;
    const a = gr && gs.position === 'sticky' ? Math.max(t0, Math.min(gr.bottom, (parseFloat(gs.top) || 48) + gr.height)) : t0, b = bar ? bar.getBoundingClientRect().top + 10 : innerHeight, z = Math.min(44, (b - a) * 0.2);
    let v = 0;
    if (p.y < a + z && p.y < p.gy - 8) v = -Math.min(18, 2 + (a + z - p.y) / 3); else if (p.y > b - z && p.y > p.gy + 8) v = Math.min(18, 2 + (p.y - (b - z)) / 3);
    if (v) { const y0 = window.scrollY; window.scrollTo(0, y0 + v); if (window.scrollY !== y0) { p.at = Date.now(); aeMoveTo(); } }
    aeRaf = requestAnimationFrame(aeTick);
  }
  function aeMove(x, y, ev) {
    const p = aeP; if (!p) return; p.x = x; p.y = y; p.at = Date.now();
    if (p.drag) { if (ev && ev.cancelable) ev.preventDefault(); aeMoveTo(); return; }
    const far = Math.hypot(x - p.x0, y - p.y0);
    if (p.touch) { if (far > 9) { clearTimeout(p.tm); aeP = null; } return; } // 手指在滑页面，不是长按
    if (far > 6) { clearTimeout(p.tm); if (aeOn()) aeGrab(p); if (!p.drag) aeP = null; } // 鼠标：编辑中一拖就拿起来
  }
  function aeUp(cancel) {
    const p = aeP; aeP = null; if (!p) return; clearTimeout(p.tm);
    if (!p.drag) { if (p.entered) aeNoClick = Date.now() + 450; return; }
    cancelAnimationFrame(aeRaf); aeNoClick = Date.now() + 450;
    const el = p.el; el.classList.remove('aedrag'); el.style.transform = '';
    const dom = aeDom();
    if (!cancel && el.isConnected && p.moved && dom.join() !== p.d0) { const order = aeMerge(dom, p.o0); sfx.ok(); aeCommit({ order, feat: aeList(order, new Set(featList(true))) }); return; }
    if (!cancel && !p.moved && !p.entered) ui.aeK = p.k; // 按住没拖 = 点一下
    aeDraw();
  }
  function aeTS(e) { if (e.touches.length !== 1) { aeUp(true); return; } aeTouchAt = Date.now(); if (e.target.closest('.aex,.aes')) return; const t = e.touches[0]; aeDown(e.currentTarget.dataset.game, t.clientX, t.clientY, true); aeP.tid = t.identifier; }
  function aeTM(e) { const p = aeP; if (!p || !p.touch) return; const t = [...e.touches].find(q => q.identifier === p.tid); if (t) aeMove(t.clientX, t.clientY, e); }
  function aeTE(e) { aeTouchAt = Date.now(); if (aeP && aeP.touch) aeUp(e.type === 'touchcancel'); }
  function aeMD(e) { if (e.button !== 0 || Date.now() - aeTouchAt < 900 || e.target.closest('.aex,.aes')) return; aeDown(e.currentTarget.dataset.game, e.clientX, e.clientY, false); }
  document.addEventListener('mousemove', e => { if (aeP && !aeP.touch) aeMove(e.clientX, e.clientY, e); });
  document.addEventListener('mouseup', () => { if (aeP && !aeP.touch) aeUp(false); });
  document.addEventListener('click', e => { if (Date.now() < aeNoClick && e.target.closest && e.target.closest('#allTiles')) { e.stopPropagation(); e.preventDefault(); } }, true); // 长按 / 拖完放手那一下不算点
  window.addEventListener('blur', () => aeUp(true));

  // 每次大厅画完都会叫（app.js 的 render）
  function aeBind() {
    if (admin.ok && !OFF && !aeWas) { aeWas = 1; store.set('pg.aeAdm', 1); }
    if (ui.ae && !aeCan()) { ui.ae = false; ui.aeK = null; }
    const lob = $('.lobby') || $('.sh'), on2 = aeOn(); if (lob) lob.classList.toggle('aeon', on2);
    on('aeEdit', () => aeEnter()); on('aeDone', aeExit); on('aeDone2', aeExit); on('aeReset', aeReset); on('aeFromAd', () => { if (aeEnter()) { const b = $('.gbar'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'start' }); } });
    if (!(aeCan() || (OFF && aeWas))) return;
    const tiles = $$('#allTiles [data-game]');
    tiles.forEach(t => { if (t.aeB) return; t.aeB = 1; t.addEventListener('touchstart', aeTS, { passive: true }); t.addEventListener('touchmove', aeTM, { passive: false }); t.addEventListener('touchend', aeTE); t.addEventListener('touchcancel', aeTE); t.addEventListener('mousedown', aeMD); });
    if (!on2) return;
    tiles.forEach(t => { t.classList.toggle('aek', t.dataset.game === ui.aeK); t.onclick = () => { ui.aeK = ui.aeK === t.dataset.game ? null : t.dataset.game; sfx.tap(); tiles.forEach(q => q.classList.toggle('aek', q.dataset.game === ui.aeK)); aeActUp(); }; });
    $$('[data-aeback]').forEach(b => (b.onclick = () => aeBack(b.dataset.aeback)));
    aeActBind();
  }
  function aeActBind() { // 卡上的 ✕ ☆ 和下面那条
    $$('[data-aex]').forEach(b => (b.onclick = e => { e.stopPropagation(); aeHide(b.dataset.aex); }));
    $$('[data-aes]').forEach(b => (b.onclick = e => { e.stopPropagation(); aeStar(b.dataset.aes); }));
    $$('[data-aeh]').forEach(b => (b.onclick = () => aeHero(b.dataset.aeh)));
    $$('[data-aen]').forEach(b => (b.onclick = () => aeScoreTap(ui.aeK, b.dataset.aen === '' ? null : +b.dataset.aen)));
    on('aeDone2', aeExit); on('aeSelX', () => { ui.aeK = null; $$('#allTiles .aek').forEach(q => q.classList.remove('aek')); aeActUp(); });
  }

  { const st = document.createElement('style'); st.textContent = `
.gt{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.cat.aecat{color:var(--gold2);border-color:rgba(217,180,106,.55)}
.aebar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 8px}
.aebar span{display:flex;flex-direction:column;min-width:0}.aebar b{font:800 16px var(--fd);color:var(--gold2)}.aebar small{font-size:11.5px;color:var(--mute)}
.aebar .btn{width:auto;flex:none;margin:0;padding:9px 24px;font:800 15px var(--fd)}
.lobby.aeon .gsearch,.lobby.aeon .seeall{display:none}
.lobby.aeon{padding-bottom:250px}
@keyframes aejig{0%,100%{rotate:-1.4deg}50%{rotate:1.6deg}}
@keyframes aejigw{0%,100%{rotate:-.3deg}50%{rotate:.35deg}}
.lobby.aeon .gt{animation:aejig .3s ease-in-out infinite;opacity:1;overflow:visible}
.lobby.aeon .gt:nth-child(2n){animation-duration:.34s;animation-delay:-.12s}
.lobby.aeon .gt:nth-child(3n){animation-direction:reverse;animation-delay:-.2s}
.lobby.aeon .gt.wide{animation-name:aejigw}
.lobby.aeon .gt:active{transform:none}
.lobby.aeon .gt .nw,.lobby.aeon .gt.sel::after{display:none}
.lobby.aeon .gt.aek{border-color:#fff;box-shadow:0 0 0 2px #fff,0 10px 26px rgba(0,0,0,.5)}
.lobby.aeon .gt.aedrag{animation:none;z-index:40;transition:none;pointer-events:none;border-color:var(--gold2);box-shadow:0 0 0 2px var(--gold2),0 20px 44px rgba(0,0,0,.7)}
.aex,.aes{position:absolute;top:-7px;z-index:2;width:26px;height:26px;border-radius:50%;font:900 13px/25px var(--fb);font-style:normal;text-align:center;box-sizing:border-box}
.aex{left:-5px;background:#3b3632;color:#fff;border:1px solid rgba(255,255,255,.4)}
.aes{right:-5px;background:#211b16;color:var(--mute);border:1px solid rgba(255,255,255,.28);font-size:14px}
.aes.on{background:var(--goldbg);color:#1a1408;border-color:transparent}
.aex::before,.aes::before{content:'';position:absolute}
.aex::before{inset:-7px -12px -12px -3px}.aes::before{inset:-7px -3px -12px -12px}
.gt.wide .aex{left:-4px}.gt.wide .aes{right:-4px}
.aen{position:absolute;right:8px;bottom:8px;z-index:2;min-width:38px;height:34px;padding:0 9px;box-sizing:border-box;border-radius:12px;background:rgba(12,18,38,.78);color:#fff;font:700 13px/34px var(--fb);font-style:normal;text-align:center;box-shadow:0 0 0 1.5px rgba(255,255,255,.55)}
.aen.on,.aen.hi{font-size:20px;font-weight:900}.aen.hi{background:#ffd34d;color:#2a1c00;box-shadow:none}.aen.bad{box-shadow:0 0 0 2.5px #ff5a4a}
.aesr{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;width:100%;max-width:528px}
.startbar.aeact .aesr button{min-height:44px;padding:0;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:#211b16;color:var(--ink);font:800 18px/1 var(--fb)}
.startbar.aeact .aesr .z{color:#ff9a8f}.startbar.aeact .aesr .no{font:700 14px/1 var(--fb);color:var(--mute)}.startbar.aeact .aesr .on{background:var(--goldbg);color:#1a1408;border-color:transparent}
.startbar.aeact .aebd{color:#ff9a8f}
.aetray{margin-top:24px;padding:14px;border:1px dashed rgba(255,255,255,.22);border-radius:16px}
.aetray .lbl{margin:0}.aetray .hint{margin-top:4px}
.aetl{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.aetl button{display:flex;align-items:center;gap:6px;padding:8px 10px 8px 12px;border-radius:99px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.04);color:var(--ink);font:inherit;font-size:13px}
.aetl button i{font-style:normal;font-weight:900;color:var(--gold2)}
.aetray .btn{margin-top:14px;border:1px solid rgba(255,255,255,.14)}
.startbar.sb2.aeact{flex-direction:column;align-items:center;gap:8px;padding-top:22px;background:linear-gradient(180deg,rgba(9,8,7,0),rgba(9,8,7,.97) 20px)}
.startbar.aeact .aedone2{display:none}
.startbar.aeact p{margin:0;font-size:12px;line-height:1.65;color:var(--mute);text-align:center;background:rgba(24,20,17,.96);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:8px 14px}
.startbar.aeact .aeh,.startbar.aeact .aebs{display:flex;align-items:center;gap:8px;width:100%;max-width:528px}
.startbar.aeact .aeh .ti{font-size:24px;line-height:1}.startbar.aeact .aeh b{flex:1;min-width:0;font:800 16px var(--fd);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.startbar.aeact .aebs button{flex:1;min-width:0;padding:12px 4px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:#211b16;color:var(--gold2);font:700 13px var(--fb);white-space:nowrap}
.startbar.aeact .aebs .danger{color:#ff9a8f}
@media (orientation:landscape) and (max-height:500px){.startbar.sb2.aeact{flex-direction:row;justify-content:center;padding-top:18px}.startbar.aeact .aeh{width:auto;flex:1 1 0}.startbar.aeact .aebs{width:auto;flex:2 1 0}.lobby.aeon{padding-bottom:90px}
.lobby.aeon .gbar{position:static}.startbar.aeact .aedone2{display:block;padding:11px 22px;min-width:0;font:800 15px var(--fd);letter-spacing:.06em}}
@media (orientation:landscape) and (max-height:500px){.startbar.aeact .aesr{grid-template-columns:repeat(12,1fr);max-width:none;flex:1 0 100%;order:5;gap:6px}.startbar.aeact .aesr button{min-height:42px;font-size:17px}.startbar.aeact .aebd{order:6}.startbar.aeact .aesr .no{font-size:12px}.startbar.sb2.aeact{flex-wrap:wrap}}
@media (prefers-reduced-motion:reduce){.lobby.aeon .gt{animation:none}}
`; document.head.appendChild(st); }
