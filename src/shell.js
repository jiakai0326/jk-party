  // ═════════ 🏠 外壳：大厅 / 游戏 / 开房间 / 挑战 / 我（社交 app 的首页，2026-12-25）═════════
  // 首页整页都在这里画；app.js 的 home() 只收拾干净再叫 shellDraw()。进了房间就是 app.js 的 render()。
  // 别人做的东西（ONLINE 谁在线、AUTH 登入、COVER 封面、CHAL 挑战）有真的就用真的，没有就用下面很小的替身。不可以出现假的人、假的数字。
  let shT = 'hall', shErr = '', shCodeV = '', shSeq = 0, shCat = '', shQ = '', shFind = false, shMore = false, shOrder = [];
  const shGet = (f, d) => { try { return f() || d; } catch { return d; } };
  const shOnl = () => (window.__jkTest && window.__onl) || shGet(() => ONLINE, null) || window.ONLINE || SH_ONL, shAuth = () => shGet(() => AUTH, null) || window.AUTH || null, shCovr = () => shGet(() => COVER, null) || window.COVER || null, shChal = () => shGet(() => CHAL, null) || window.CHAL || null;
  const SH_ONL = { list: () => [], set() {}, on() {} }; // 替身：不知道别人在不在，就只显示自己
  const shAu = () => { const A = shAuth(); return A && A.on && !A.guest ? A : null; }; // 账号开着没有（选了「先不登入，直接玩」的人：照旧写名字）
  const shAlive = () => !code && !!document.querySelector('.sh');
  const shIc = { hall: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', games: '<path d="M7 8h10a5 5 0 015 5c0 4-1 6-3 6s-3-3-5-3h-4c-2 0-3 3-5 3s-3-2-3-6a5 5 0 015-5z"/>', chal: '<path d="M13 2L5 13h5l-1 9 9-12h-6z"/>', me: '<path d="M12 12a4.500 4.500 0 100-9 4.500 4.500 0 000 9zm-9 9c0-5 4-7 9-7s9 2 9 7z"/>', find: '<path d="M10.500 3a7.500 7.500 0 015.900 12.100l4.700 4.700-1.800 1.800-4.700-4.700A7.500 7.500 0 1110.500 3zm0 2.600a4.900 4.900 0 100 9.800 4.900 4.900 0 000-9.800z"/>', go: '<path d="M9 5l7 7-7 7-1.800-1.800L12.400 12 7.200 6.800z"/>' };
  const shSvg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${shIc[k]}</svg>`;

  // ── KLCC 广场（颜色全部跟 --g-*，黑夜模式只换颜色）──
  const shScene = (() => {
    const T = x => { let p = ''; for (const [w, y, h] of [[46, 150, 90], [42, 110, 42], [36, 78, 34], [28, 54, 26], [18, 38, 18], [8, 20, 20]]) p += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="3" fill="var(--g-tower)"/>`; for (let y = 60; y < 222; y += 9) { const w = y < 78 ? 26 : y < 110 ? 36 : y < 150 ? 42 : 46; p += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="2.4" fill="var(--g-line)"/>`; } return p + `<rect x="${x - 1.5}" y="-8" width="3" height="34" fill="var(--g-tower)"/>`; };
    const far = [[-60, 44, 58], [0, 38, 70], [42, 30, 98], [76, 40, 56], [268, 34, 64], [306, 36, 104], [346, 46, 76], [400, 40, 60]].map(([x, w, h]) => `<rect x="${x}" y="${232 - h}" width="${w}" height="${h}" rx="3" fill="var(--g-far)"/>`).join('');
    const tr = [[-46, 206, 0.9], [22, 204, 1], [368, 202, 1.05], [92, 204, 0.7], [300, 204, 0.7], [436, 206, 0.9]].map(([x, y, k]) => `<g transform="translate(${x},${y}) scale(${k})"><rect x="-3" y="0" width="6" height="26" fill="var(--sh-trunk)"/><circle r="20" cy="-6" fill="var(--g-tree)"/><circle r="13" cx="-12" cy="4" fill="var(--g-tree2)"/></g>`).join('');
    return `<svg class="sh-sc" viewBox="0 0 390 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="195" cy="150" r="72" fill="var(--g-sun)"/>${far}${T(150)}${T(240)}<rect x="172" y="128" width="46" height="7" fill="var(--g-tower)"/><path d="M178 135l17 34 17-34" fill="none" stroke="var(--g-tower)" stroke-width="4"/>${tr}<path d="M-120 226Q195 204 510 226V340H-120z" fill="var(--g-grass)"/><ellipse cx="195" cy="284" rx="184" ry="46" fill="var(--g-plaza)"/><ellipse cx="195" cy="284" rx="128" ry="29" fill="none" stroke="var(--g-plaza2)" stroke-width="5"/></svg>`;
  })();

  // ── 站着的人：平常是一张画好的图（不重画）；每几秒只有一个人动一下，一秒 10 张。看不见就停 ──
  const shFigs = new Map(); let shJobs = [], shJobT = 0, shActT = 0, shPaints = 0; // shPaints：画了几次（测试看这个数字）
  function shPaint(f, an, t, ok) { // ok：没画过就叫 Worker 画，好了叫 ok()，现在先回传 false
    const cv = f.cv, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false; const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr), g = cv.getContext('2d');
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const o = { anim: an, t, view: 'front' }; if (ok) { if (!chx2Soon(g, f.who, w / 2, h - 7, h * 0.74, o, ok)) return false; } else { chxBudT = performance.now(); chxBud = 99; chx2(g, f.who, w / 2, h - 7, h * 0.74, o); } shPaints++; return true;
  }
  const shRest = (f, ok) => shPaint(f, f.me ? 'cheer' : 'idle', f.me ? 0.58 : 0.8, ok);
  const shIn = f => { if (f.cv.isConnected) { shRest(f); f.cv.classList.add('in'); } };
  function shJobGo() { shJobT = 0; const f = shJobs.shift(); if (f && f.cv.isConnected) { try { if (shRest(f, () => shIn(f))) f.cv.classList.add('in'); } catch (e) { console.warn('shell fig', e); } } if (shJobs.length) shJobT = setTimeout(shJobGo, 16); }
  function shFig(key, cv, who, mine) { const f = { cv, who, me: !!mine }; shFigs.set(key, f); shJobs = shJobs.filter(j => j.cv !== cv); if (mine) shJobs.unshift(f); else shJobs.push(f); if (!shJobT) shJobT = setTimeout(shJobGo, 0); shAct(); return f; }
  const shBusy = () => document.hidden || !!ov.firstChild || !!document.querySelector('.chx-pk,#newsLay');
  function shAct() { // 排下一次「有人动一下」
    if (shActT || document.hidden) return;
    shActT = setTimeout(() => {
      shActT = 0; if (!shAlive()) return;
      const L = [...shFigs.values()].filter(f => { if (!f.cv.isConnected || !f.cv.width) return false; const r = f.cv.getBoundingClientRect(); return r.bottom > 40 && r.top < innerHeight - 60; });
      if (shBusy() || !L.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return shAct();
      const f = L[Math.floor(Math.random() * L.length)], an = f.me ? 'cheer' : 'wave', N = f.me ? 7 : 11, seq = shSeq, at = i => ((f.me ? 0.58 : 0) + i / 10) % (f.me ? 0.72 : 1.1); let i = 0;
      const st = () => { shActT = 0; if (seq !== shSeq || !f.cv.isConnected || document.hidden) return shAct(); if (i++ < N) { shPaint(f, an, at(i)); shActT = setTimeout(st, 100); } else { shRest(f); shAct(); } };
      if (chxWkBad) return st(); let left = 1; const one = () => { if (!--left) { if (shActT) return; st(); } }; const u = chxCv(2), g = u.getContext('2d'), k = Math.min(2, window.devicePixelRatio || 1), h = f.cv.clientHeight; g.setTransform(k, 0, 0, k, 0, 0); // 这几张先叫 Worker 画好才开始动，滑的时候不会顿
      for (let j = 1; j <= N && !chxWkBad; j++) { left++; if (chx2Soon(g, f.who, -999, 0, h * 0.74, { anim: an, t: at(j), view: 'front' }, one)) left--; } one();
    }, 4200);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(shActT); shActT = 0; } else if (shAlive()) shAct(); });
  window.addEventListener('resize', () => { if (!shAlive()) return; clearTimeout(shFigs.t); shFigs.t = setTimeout(() => { if (!shAlive()) return; shFigs.forEach((f, k) => { if (f.cv && f.cv.isConnected) shFig(k, f.cv, f.who, f.me); }); }, 200); });

  // ── 👆 手指按着的时候不换列表 ──
  // 列表自己会更新（谁在线、朋友的运动、挑战）。手指刚按下去、还没放开，那一格被换成新的，iPhone 就当作没按到。所以按着的时候先记住，放开、按到了才换。
  // shCalm(哪一块, 怎样换)：没按着 = 马上换；按着 = 同一块只留最后一次。开始滑、放开、按着超过 1.5 秒都会换，不会一直不更新
  const shLate = new Map(); let shHeld = false, shHeldT = 0;
  const shLateGo = () => { shHeld = false; clearTimeout(shHeldT); const L = [...shLate.values()]; shLate.clear(); for (const f of L) try { f(); } catch (e) { console.error(e); } };
  function shCalm(k, f) { if (shHeld) return void shLate.set(k, f); shLate.delete(k); f(); }
  { const on = (t, f) => window.addEventListener(t, f, { capture: true, passive: true }), wait = ms => { clearTimeout(shHeldT); shHeldT = setTimeout(shLateGo, ms); };
    on('pointerdown', e => { if (code && !rmPress(e)) return; shHeld = true; wait(1500); }); on('pointercancel', shLateGo);
    on('pointerup', () => { if (shHeld) wait(350); }); on('click', () => { if (!shHeld && !shLate.size) return; shHeld = false; wait(0); }); } // 放开以后 click 才来：按钮自己做完事，再换列表

  // ── 小零件 ──
  const shWho = u => chxVar(u.ch || u.id, u.cv), shAv = (u, c = '') => `<span class="cxi sh-av ${c} ${chxCls(shWho(u))}"></span>`, shMe = () => ({ id: me.id, name: me.name, ch: me.ch, cv: me.cv });
  const shLet = n => `<span class="sh-av let">${esc([...String(n || '友')][0] || '友')}</span>`;
  const shPpl = g => (g.min === g.max ? `${g.min} 人` : `${g.min}–${g.max} 人`);
  const shCov = (k, big) => { const g = GAMES[k], c = shCovr(), u = c && c.url ? shGet(() => c.url(k), '') : ''; return `<span class="sh-cov${big ? ' big' : ''}" style="--gc:${g ? g.color : 'var(--g-pr)'}"><i>${g ? g.icon : '🏠'}</i>${u ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</span>`; };
  const shFeat = () => featList(); // 精选：跟房间里「换游戏」同一份、同一个顺序（Jia Kai 在编辑里排的），最上面是大卡
  const shKeys = () => { const f = shFeat(), at = k => { const i = f.indexOf(k); return i < 0 ? 999 : i; }; return aeSort(Object.keys(GAMES).filter(k => !(aeOn() ? asCur(k).h : admin.hidden.includes(k)) && (!OFF || offOK(k))).sort((a, b) => at(a) - at(b))); };
  const shCard = (k, w, e) => { const g = GAMES[k]; return `<button class="sh-gc${w ? ' w wide' : ''}" data-shg="${k}"${e ? ` data-game="${k}"` : ''}>${shCov(k, w)}${gmNew(k) ? '<u class="dp-tag nw">新</u>' : ''}${e ? aeBadge(k) : ''}<span class="tx"><b>${g.name}</b><small>${shPpl(g)}</small></span></button>`; };
  const shH = (t, r = '') => `<div class="gl-h2"><span>${t}</span>${r}</div>`;
  function shSheet(html, cls = '') { ov.innerHTML = `<div class="sh-bg"><div class="sh-sheet ${cls}" role="dialog" aria-modal="true"><button class="sh-x" data-x aria-label="关掉">×</button>${html}</div></div>`; ov.firstChild.onclick = e => { if (e.target === ov.firstChild || e.target.closest('[data-x]')) shShut(); }; }
  const shShut = () => { ov.innerHTML = ''; };

  // ── 要名字 / 要登入才可以做的事 ──
  function shNeed(cb) {
    if (shAu()) return cb(); // 账号开着：不用问名字。进房间 / 开房间自己会先叫登入（auth.js 的门）
    if (acct) return cb(); const el = $('#nm');
    const take = i => { const n = i.value.trim(); if (!n) { i.placeholder = '先写你的名字，才进得去'; i.focus(); i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake'); return false; } me.name = n; store.set('pg.name', n); return true; };
    if (el) return void (take(el) && cb()); if (me.name) return cb();
    shSheet(`<h3>你叫什么名字？</h3><p class="gl-mu">朋友会看到这个名字</p><input id="nm" class="sh-in" maxlength="12" placeholder="例如：Jia Kai"><button class="gl-btn" id="nmOk">好了</button>`);
    const i = $('#nm'), ok = () => { if (take(i)) { shShut(); cb(); } }; $('#nmOk').onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') ok(); }; i.focus();
  }
  const shOpenOK = () => store.get('pg.roomOpen', true) !== false;
  function openRoom(k, then) { createRoom({ game: k && GAMES[k] ? k : '', pub: shOpenOK(), then }); }
  const shLink = () => location.origin + location.pathname;
  function shCopy(t) { const ok = () => { fx.toast('链接复制了，发给朋友'); sfx.ok(); }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => fx.toast(t)); else fx.toast(t); }
  // 我在哪里：ONLINE 自己从房间算；这里只多讲一句「在挑战页」
  let shTold = 'hall';
  function shTell() { const at = shT === 'chal' ? 'chal' : 'hall'; if (at === shTold) return; shTold = at; try { shOnl().set({ at }); } catch {} }

  // ── 大厅 ──
  function shPeople() { // 别人（没有我），先来的站稳，不会换来换去
    if (OFF) return []; const L = shGet(() => shOnl().list(), []), by = new Map(); for (const u of L) if (u && u.id && u.id !== me.id && !by.has(u.id)) by.set(u.id, u);
    shOrder = shOrder.filter(i => by.has(i)); for (const i of by.keys()) if (!shOrder.includes(i)) shOrder.push(i); return shOrder.map(i => by.get(i));
  }
  const shDo = u => (u.at === 'game' ? '玩' + ((GAMES[u.game] || {}).name || '游戏') : u.at === 'chal' ? (CH_ON.sport ? '在运动' : '在做挑战') : u.at === 'room' || u.room ? '在房间' : '');
  // 站的位置：[左右 %, 离广场底几像素, 身高]。人少站中间，人多两边错开；最多 6 个人 + 我，其他缩成「还有 N 人」
  const SH_AT = { a: [7.5, 66, 82], b: [20, 136, 74], c: [34, 62, 84], d: [66, 62, 84], e: [80, 136, 74], f: [92.5, 66, 82], c1: [30, 66, 94], d1: [70, 66, 94] }, SH_SET = ['', 'd1', 'c1 d1', 'c d e', 'c d e b', 'c d e b f', 'c d e b f a'];
  function shRooms(L) { // 开着的房间：只从真的在线的人算出来
    const R = {}; for (const u of L) if (u.room) { // 有房间码 = 房主开放了（私人房间不会送房间码）
      const r = R[u.room] || (R[u.room] = { code: u.room, us: [], game: '', n: 0, need: 0, at: '', host: null }); if (u.host) r.host = u; r.us.push(u); r.game = u.game || r.game; r.n = Math.max(r.n, +u.n || 0, r.us.length); r.need = Math.max(r.need, +u.need || 0); if (u.at === 'game') r.at = 'game'; }
    return Object.values(R).sort((a, b) => b.n - a.n);
  }
  function shRoomCard(r) {
    const g = GAMES[r.game], hall = r.code === HALL, nm = r.us.slice(0, 2).map(u => esc(u.name || '朋友')).join('、');
    const sub = r.host && !hall ? `${esc(r.host.name || '朋友')} 开的，${r.at === 'game' ? '在玩了' : r.need ? `还差 ${r.need} 个` : r.n + ' 个人'}` : !r.us.length ? '谁都可以进，进去等朋友' : `${nm}${r.n > 2 ? ' 等 ' + r.n + ' 人' : ''}${r.at === 'game' ? '，在玩了' : r.need ? `，还差 ${r.need} 个` : ' 在里面'}`;
    return `<div class="gl sh-rm">${r.us.length && g ? shCov(r.game) : `<span class="sh-cov" style="--gc:var(--g-pr)"><i>🏙️</i></span>`}<div class="tx"><b>${hall ? '公共房间' : g ? g.name : '房间'}</b><span>${sub}</span>${r.us.length ? `<div class="avs">${r.us.slice(0, 5).map(u => shAv(u, 's')).join('')}${'<em></em>'.repeat(Math.min(3, r.need || 0))}</div>` : ''}</div><button class="gl-btn sm" ${hall ? 'id="hall"' : `data-room="${esc(r.code)}"`}>进去</button></div>`;
  }
  function shHallTop(L) { const n = L.length + 1; return `<div><small>${OFF ? '离线模式' : '朋友大厅'}</small><h1 class="gl-h1">${OFF ? '自己玩' : n < 2 ? '只有你在线' : n + ' 人在线'}</h1></div>${OFF ? '' : '<button class="gl-btn sm soft" id="shInv">叫朋友来</button>'}`; }
  function shStage(L) { // 只换有变的人
    const box = $('#shStage'); if (!box) return; const show = L.slice(0, 6), more = L.length - show.length, at = SH_SET[show.length].split(' ');
    const has = {}; box.querySelectorAll('[data-u]').forEach(e => (has[e.dataset.u] = e)); const keep = new Set();
    show.forEach((u, i) => {
      const id = String(u.id), [x, y, h] = SH_AT[at[i]]; let e = has[id]; const who = shWho(u), k = who.vk || who.id; keep.add(id);
      if (!e) { e = document.createElement('button'); e.className = 'sh-p'; e.dataset.u = id; e.innerHTML = '<i class="bub"></i><canvas></canvas><b></b>'; e.onclick = () => { sfx.tap(); shPerson(id); }; box.appendChild(e); }
      e.style.cssText = `left:${x}%;bottom:${y - 26}px;--h:${h}px;z-index:${200 - y}`; e.classList.toggle('L', x < 15); e.classList.toggle('R', x > 85); e.classList.toggle('B', y > 100);
      const d = shDo(u), b = e.firstChild; if (b.textContent !== d) b.textContent = d; b.className = 'bub' + (u.at === 'game' ? ' go' : ''); if (e.lastChild.textContent !== (u.name || '朋友')) e.lastChild.textContent = u.name || '朋友';
      e.setAttribute('aria-label', `${u.name || '朋友'} ${d}`); if (e.dataset.k !== k + h) { e.dataset.k = k + h; shFig(id, e.children[1], who); }
    });
    for (const id in has) if (!keep.has(id)) { has[id].remove(); shFigs.delete(id); }
    let m = $('#shMore'); if (more > 0) { if (!m) { m = document.createElement('button'); m.id = 'shMore'; m.onclick = () => { sfx.tap(); shAll(); }; box.appendChild(m); } m.textContent = `还有 ${more} 人`; } else if (m) m.remove();
    box.classList.toggle('alone', !show.length && !OFF);
  }
  function shHall() {
    const last = store.get('pg.lastRoom', null), L = shPeople(), R = shRooms(L), named = shAu() || acct || me.name;
    const nmBox = named ? '' : `<div class="gl sh-nm"><label for="nm">你叫什么名字？</label><input id="nm" class="sh-in" maxlength="12" placeholder="例如：Jia Kai"></div>`;
    return `<section class="sh-hero">${shScene}<header class="sh-top" id="shTop">${shHallTop(L)}</header>
      <div class="sh-stage" id="shStage"><button class="sh-spot l" data-inv aria-label="叫朋友来"><u>＋</u></button><button class="sh-spot r" data-inv aria-label="叫朋友来"><u>＋</u></button><button class="sh-p meP" id="chBig" aria-label="换人物"><canvas></canvas><b>你</b></button></div></section>
      <div class="sh-body">${shErrH()}${OFF ? `${nmBox}<div class="gl sh-off"><b>${OFF === 'flag' ? '离线模式' : '现在没有网络'}</b><p class="gl-mu">一台手机对电脑玩，不用上网。成绩只记在这台手机。</p><button class="gl-btn" id="offGo">开始玩</button>${last && last.startsWith('OF') ? '<button class="gl-btn soft" id="resume">回到刚才的离线房间</button>' : ''}<button class="sh-lk" id="offOff">有网了？回到联机</button></div>`
      : `${nmBox}${last && last !== HALL && !String(last).startsWith('OF') ? `<button class="gl sh-row1" id="resume"><span>回到刚才的房间 <b>${esc(last)}</b></span>${shSvg('go')}</button>` : ''}
        <div id="shCh" style="display:contents">${shChNote()}</div><div id="shRooms">${shRoomsH(R)}</div>
        <div class="sh-two"><button class="gl-btn soft" id="host">开自己的房间</button><button class="gl-btn soft" id="shCode">输入房间码</button></div>
        ${shH('今天的挑战')}<div id="shTd" style="display:contents">${shToday()}</div><div id="dpTd" style="display:contents"></div>`}</div>`;
  }
  function shRoomsH(R) { const all = R.some(r => r.code === HALL) ? R : [...R, { code: HALL, us: [], n: 0 }], cut = shMore ? all : all.slice(0, 3); if (!cut.some(r => r.code === HALL)) cut[2] = all.find(r => r.code === HALL); return shH('正在开的房间', all.length > 3 ? `<button id="shAllR">${shMore ? '收起来' : `全部 ${all.length} 间`}</button>` : '') + cut.map(shRoomCard).join(''); }
  const shChNote = () => { const C = shChal(), n = C && C.note ? shGet(() => C.note(), null) : null; return n ? `<button class="gl sh-ch soon" data-go="chal"><span class="ic">${shSvg('chal')}</span><span class="tx"><b>${esc(n.t)}</b><span>${esc(n.s)}</span></span></button>` : ''; }; // 我开的挑战大家都同意了：放在房间上面
  const shTdWho = L => { if (!Array.isArray(L) || L.length < 2) return ''; const S = L.slice().sort((a, b) => !!b.me - !!a.me), no = L.filter(p => !p.ok && !p.me); return `<span class="sh-tw"><span class="tw">${S.slice(0, 5).map(p => `<i class="${p.ok ? 'ok' : ''}">${shAv({ id: p.ch ? '' : p.me ? me.ch || p.name : p.name, ch: p.ch, cv: p.cv }, 's')}</i>`).join('')}${L.length > 5 ? `<em>+${L.length - 5}</em>` : ''}</span><b>${L.every(p => p.ok) ? '全部人都做到了' : no.length === 1 ? `${esc(no[0].name)}还没做` : no.length ? `${no.length} 个朋友还没做` : '朋友都做完了，等你'}</b></span>`; }; // 今天谁做了（打勾）、谁还没：不用点进去就看得到
  function shToday() {
    const C = shChal(), d = C && C.today ? shGet(() => C.today(), null) : null; // CHAL.today()：字串 = 直接放；{t 标题, s 一句, p 0..1}
    if (typeof d === 'string' && d) return `<button class="gl sh-ch" data-go="chal">${d}</button>`;
    if (d && (d.t || d.title)) return `<button class="gl sh-ch" data-go="chal"><b>${esc(d.t || d.title)}</b><span>${esc(d.s || d.sub || '')}</span>${d.p != null ? `<i class="bar"><u style="width:${clamp(d.p, 0, 1) * 100}%"></u></i>` : ''}${shTdWho(d.ppl)}</button>`;
    const n = C && C.next ? shGet(() => C.next(), null) : null; if (n) return `<button class="gl sh-ch soon" data-go="chal"><span class="ic">${shSvg('chal')}</span><span class="tx"><b>${esc(n.t)}</b><span>${esc(n.s)}</span></span></button>`;
    return `<button class="gl sh-ch soon" data-go="chal"><span class="ic">${shSvg('chal')}</span><span class="tx"><b>${C && C.live ? '和朋友一起做挑战' : '挑战快来了'}</b><span>${C && C.live ? '点进去看，或者开一个' : '和朋友一起运动，看谁先做完'}</span></span></button>`;
  }
  function shPerson(id) { // 点一个人：在线的（大厅、名单）或不在线的（排行、朋友今天）。成绩那一块在 data.js
    const on = shPeople().find(x => String(x.id) === id), q = on ? null : dpList().find(p => p.id === id), u = on || (q && { id, name: q.name }); if (!u) return;
    const can = !!u.room, g = GAMES[u.game], who = on || dpFaceU(id, u.name), d = !on ? `现在不在线${dpAgo(q.last) ? `，${dpAgo(q.last)}玩过` : ''}` : u.at === 'game' ? `在玩${g ? g.name : '游戏'}` : u.at === 'chal' ? (CH_ON.sport ? '在运动' : '在做挑战') : can ? '在房间等人' : u.at === 'room' ? '在私人房间' : '在大厅';
    shSheet(`<div class="sh-gd"><div class="dp-hd">${who ? '<canvas id="shPcv"></canvas>' : shLet(u.name)}<div><h3>${esc(u.name || '朋友')}</h3><p class="gl-mu">${d}</p></div></div><div id="dpPc" data-id="${esc(id)}"></div></div><div class="sh-ft">${!on ? '<button class="gl-btn" id="pcInv">发链接叫他来</button>' : `<div class="sh-two"><button class="gl-btn" id="pcCall" ${u.nc ? 'disabled' : ''}>${u.nc ? '他不要被叫' : '叫他来'}</button><button class="gl-btn soft" id="${can ? 'pcGo"' : 'pcNo" disabled'}>进他的房间</button></div><p class="gl-mu cen" id="pcNote">${u.nc ? '他关了「可以被叫」，把房间的链接发给他就可以' : `${!can && (u.at === 'room' || u.at === 'game') ? '他在私人房间，要房间码才进得去。' : ''}${code && code !== HALL ? '' : '会先开一个房间。'}他的 app 要开着才收得到，没开着就发链接给他`}</p>`}</div>`, 'gd dp-pf');
    if (who) try { const f = { cv: $('#shPcv'), who: shWho(who) }; shPaint(f, 'wave', 0.3, () => { if (!f.cv.isConnected) return; shPaint(f, 'wave', 0.3); if (f.cv.animate) f.cv.animate([{ opacity: 0 }, { opacity: 1 }], 160); }); } catch {} // 没画过的人叫 Worker 画，好了淡进来：旧手机当场画会停 0.2 到 0.3 秒
    dpCard(id); const iv = $('#pcInv'); if (iv) return void (iv.onclick = () => { sfx.tap(); shInvite(); });
    const go = $('#pcGo'); if (go) go.onclick = () => shNeed(() => { shShut(); joinRoom(u.room); });
    $('#pcCall').onclick = () => shNeed(() => { shShut(); openRoom('', () => { const O = shOnl(); let why = '叫不到他'; if (O.call) { try { why = O.call(u.id); } catch {} } if (!why) return void fx.toast(`叫了 ${u.name}，等他按「进去」`); fx.toast(why + '。发链接给他也可以', 4200); ui.iv = true; render('ov'); }); });
  }
  function shAll() { const L = shPeople(); shSheet(`<h3>在线的人（${L.length + 1}）</h3><div class="sh-ls">${[{ ...shMe(), name: (me.name || '你') + '（你）' }, ...L].map(u => `<button class="sh-li" ${u.id === me.id ? 'disabled' : `data-pu="${esc(u.id)}"`}>${shAv(u)}<span class="tx"><b>${esc(u.name || '朋友')}</b><small>${u.id === me.id ? '在大厅' : shDo(u) || '在大厅'}</small></span></button>`).join('')}</div>`); ov.querySelectorAll('[data-pu]').forEach(b => (b.onclick = () => shPerson(b.dataset.pu))); }
  function shInvite() { const l = shLink(); shSheet(`<h3>叫朋友来</h3><p class="gl-mu">朋友打开链接，就会站在大厅里。</p><button class="gl-btn" id="ivC">复制链接</button><a class="gl-btn soft" href="https://wa.me/?text=${encodeURIComponent('来玩朋友局，我在大厅：' + l)}" target="_blank" rel="noopener">发 WhatsApp</a>`); $('#ivC').onclick = () => shCopy(l); }

  // ── 从朋友的链接进来 ──
  function shLinkIn(room) {
    const named = acct || me.name;
    return `<section class="sh-hero tall">${shScene}<div class="sh-stage"><button class="sh-p meP" id="chBig" aria-label="换人物"><canvas></canvas><b>${named ? esc(me.name) : '你'}</b></button></div></section>
      <div class="sh-body sh-inv">${shErrH()}<div class="gl"><h1 class="gl-h1">${room === HALL ? '进公共房间' : '朋友叫你进房间'}</h1>${room === HALL ? '' : `<div class="cd">${esc(room)}</div>`}<p class="gl-mu" id="invWho"></p>
      ${shAu() ? '' : acct ? `<div class="who2"></div>` : `<input id="nm" class="sh-in" maxlength="12" placeholder="你叫什么名字" aria-label="你的名字" value="${esc(me.name)}">`}<button class="gl-btn big" id="join">进去玩</button><button class="sh-lk" id="noRoom">先不要，去大厅</button></div></div>`;
  }
  async function shLinkWho(room) { if (!sb || OFF) return; try { const { data } = await sb.from('ndg_rooms').select('state').eq('code', room).maybeSingle(), e = $('#invWho'), s = data && data.state; if (!e || !s || !s.players) return; const h = s.players.find(p => p.id === s.hostId), n = s.players.filter(p => !p.bot).length, g = GAMES[s.game]; e.textContent = `${h && h.id !== me.id ? h.name + ' 开的，' : ''}${n} 个人${g ? '，' + (s.phase === 'play' ? '在玩' : '选了') + g.name : ''}`; } catch {} }

  // ── 游戏 ──
  const SH_CATS = ['精选', '对战', '合作', '动作', '派对', '猜词', '牌局', '心机', '小游戏', '全部'];
  function shGrid() {
    const all = shKeys(), q = shQ.trim().toLowerCase(), cat = shCat || SH_CATS[0];
    if (q) { const num = /^\d+$/.test(q) ? +q : null, L = all.filter(k => { const g = GAMES[k]; return num != null ? num >= g.min && num <= g.max : q.split(/\s+/).every(w => (g.name + ' ' + g.sub + ' ' + g.how + ' ' + gtags(k).join(' ') + ' ' + k).toLowerCase().includes(w)); }); return L.length ? `<div class="sh-gg">${L.map(k => shCard(k)).join('')}</div>` : '<p class="gl sh-none">找不到，换个字试试</p>'; }
    const f = shFeat(), L = cat === '全部' ? all : cat === SH_CATS[0] ? all.filter(k => f.includes(k)) : all.filter(k => gtags(k).includes(cat)); // 顺序跟房间里一样：大卡、还没排过的新游戏、然后照排好的
    return aeTop() + (L.length ? `<div class="sh-gg" id="allTiles">${L.map(k => shCard(k, !!HERO[k], 1)).join('')}</div>` : '<p class="gl sh-none">这里还没有游戏</p>') + (cat === SH_CATS[0] && !aeOn() ? `<button class="gl-btn soft sh-wide" data-shc="全部">看全部 ${all.length} 个游戏</button>` : '') + aeTray() + (aeOn() ? aeAct() : '');
  }
  const shChips = () => SH_CATS.map(c => `<button data-shc="${c}" class="${(shCat || SH_CATS[0]) === c && !shQ ? 'on' : ''}">${c}</button>`).join('');
  const shGames = () => `<div class="sh-body sh-pg"><header class="sh-ph"><h1 class="gl-h1">游戏</h1><span class="sh-pb"><span id="shAe"></span><button class="sh-ci" id="shFindB" aria-label="找游戏">${shSvg('find')}</button></span></header>${shErrH()}<input id="shFind" class="sh-in" type="search" placeholder="找游戏：名字、玩法、几个人" autocomplete="off" value="${esc(shQ)}" ${shFind || shQ ? '' : 'hidden'}><div class="sh-tabs" id="shTabs">${shChips()}</div><div id="shGrid">${shGrid()}</div></div>`;
  function shGame(k) { // 一个游戏：说明 + 开房间玩 / 离线玩
    const g = GAMES[k]; if (!g) return;
    shSheet(`${shCov(k, 1)}<div class="sh-gd"><h3>${g.name}</h3><p class="gl-mu">${g.sub}</p><div class="sh-tg"><span>${shPpl(g)}</span>${gtags(k).slice(0, 3).map(t => `<span>${t}</span>`).join('')}</div><div class="gs-how">${howHTML(g.how)}</div></div><div class="sh-ft"><button class="gl-btn" id="gdGo">${OFF ? '开始玩' : '开房间玩'}</button>${!OFF && offOK(k) ? '<button class="gl-btn soft" id="gdOff">离线跟电脑玩</button>' : ''}</div>`, 'gd');
    $('#gdGo').onclick = () => shNeed(() => { shShut(); openRoom(k); });
    const o = $('#gdOff'); if (o) o.onclick = () => shNeed(() => { try { sessionStorage.setItem('pg.offGame', k); } catch {} offSet(true); });
  }

  // ── 开房间 ──
  function shNew() { // 房间码不对：红字写在那一格下面，打过的字还在（以前整页重来，字没有了，红字在最上面）
    const bad = shCodeV && shErr && shErr !== LZ_SORRY ? shErr : '';
    const top = shFeat().filter(k => shKeys().includes(k)).slice(0, 9);
    return `<div class="sh-body sh-pg"><header class="sh-ph"><h1 class="gl-h1">开房间</h1></header>${bad ? '' : shErrH()}
      <div class="gl sh-nw"><b>先开空房</b><p class="gl-mu">进去再选游戏，边等朋友边选。</p><button class="gl-btn" id="host">开房间</button>${OFF ? '' : `<button class="sh-sw" id="shPub" role="switch" aria-checked="${!shOpenOK()}"><span><b>只有有房间码的人能进</b><small>关掉：大厅的人看得到，可以直接进来</small></span><i></i></button>`}</div>
      ${OFF ? '' : `<div class="gl sh-nw"><b>朋友给了房间码？</b><div class="sh-cd"><input id="code" class="sh-in" maxlength="4" placeholder="4 个英文字母" autocapitalize="characters" autocomplete="off" aria-label="房间码" value="${bad ? esc(shCodeV) : ''}"><button class="gl-btn" id="join">进去</button></div><p class="sh-bad" id="cdE" role="alert" ${bad ? '' : 'hidden'}>${esc(bad)}</p></div>`}
      ${shH('选一个马上开', '<button data-go="games">全部游戏</button>')}<div class="sh-g3">${top.map(k => shCard(k)).join('')}</div></div>`;
  }

  // ── 挑战 ──
  const shChalP = () => { const C = shChal(); return C && C.mount ? '<div id="chalBox" class="sh-body sh-pg"></div>' : `<div class="sh-body sh-pg"><header class="sh-ph"><h1 class="gl-h1">挑战</h1></header><div class="sh-soon"><div><h2>快来了</h2><p>和朋友一起运动，互相看到今天谁做完。做好了就会开在这里。</p></div><canvas id="soonCv"></canvas></div><button class="gl-btn soft sh-wide" data-go="games">先去玩游戏</button></div>`; };

  // ── 我 ──
  const shRow = (id, t, s = '', r = shSvg('go')) => `<button class="sh-sr" id="${id}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${r}</button>`;
  function shMeP() {
    const A = shAuth(), au = A && A.on ? A : null, u = au ? au.user() : acct;
    return `<section class="sh-hero mid">${shScene}<header class="sh-top"><span></span><button class="gl-btn sm soft" id="shSkin">换样子</button></header><div class="sh-stage"><button class="sh-p meP" id="chBig" aria-label="换人物"><canvas></canvas></button></div></section>
      <div class="sh-body sh-mb">${shErrH()}${u ? `<h1 class="gl-h1 sh-name who2">${esc(u.name || me.name)}</h1>` : au && !au.guest ? `<h1 class="gl-h1 sh-name">还没登入</h1>` : `<div class="sh-ne"><input id="nm" class="sh-in" maxlength="12" placeholder="你叫什么名字" aria-label="你的名字" value="${esc(me.name)}"></div>`}<p class="gl-mu cen" id="chLn"><b>${chxOf(me.ch).n}</b>${chxOf(me.ch).tag}</p>${OFF ? '' : '<div id="asTop"></div>'}<div id="shStT"></div><div id="shStat"></div>
      ${OFF ? '' : `<h2 class="sh-gt">朋友</h2><div class="gl sh-set"><button class="sh-sw" id="shCallOn" role="switch" aria-checked="${!shGet(() => ONLINE.callOff(), false)}"><span><b>朋友可以叫我</b><small>朋友按「叫他来」，你这里会弹一张小卡。关掉就不会弹</small></span><i></i></button></div>`}
      <h2 class="sh-gt">声音和麦克风</h2><div class="gl sh-set"><button class="sh-sw" id="shSnd" role="switch" aria-checked="${!sfx.muted}"><span><b>音效</b></span><i></i></button>${shRow('shFix', '没有声音？点这里修', '会放一段声音给你听')}<div class="sh-sr"><span><b>麦克风</b><small>进房间后按上面的 🎤 就可以讲话</small></span></div></div><h2 class="sh-gt">画面</h2><div class="gl sh-set">${NT.row()}</div>
      ${OFF ? '' : `<h2 class="sh-gt">账号</h2><div class="gl sh-set">${u ? (au ? shRow('shRen', '改名字', '朋友看到的名字') + (au.hasOld() ? '' : shRow('shOld', '接旧成绩', '以前用名字和密码登入过的人')) : '') + shRow('logout', '登出', au ? esc(u.email || '') : `现在是 ${esc(u.name || '')}`) : au ? shRow('shLogin', '登入', '登入一次就好，成绩会跟着你') : `<details class="sh-ac" ${window.__jkTest || shErr ? 'open' : ''}><summary class="sh-sr"><span><b>登入户口</b><small>登入一次就好，成绩会跟着你</small></span>${shSvg('go')}</summary><div class="in"><input id="aname" class="sh-in" maxlength="12" placeholder="名字（2–12 个字）" autocomplete="username"><input id="apw" class="sh-in" type="password" placeholder="密码（最少 4 个字）" autocomplete="current-password"><div class="sh-two"><button class="gl-btn" id="login">登入</button><button class="gl-btn soft" id="register">注册</button></div></div></details>`}${shRow('boardBtn', '各个游戏的最高纪录')}</div>`}
      <h2 class="sh-gt">帮忙</h2><div class="gl sh-set">${shRow('newsBtn', '更新了什么', `现在是 v${APP_V}`)}${OFF ? shRow('offOff', '回到联机', '有网了就按这里') : shRow('shFb', '写 feedback', '哪里不好玩、想加什么') + shRow('offOn', '离线玩', '没网的时候，一台手机对电脑')}</div>
      ${OFF ? '' : `<div class="gl sh-set last" id="asLast">${shRow('shPw', '超级管理', '要超级密码')}</div>`}<p class="sh-tiny">仅供娱乐，请理性游戏</p></div>`;
  }
  function shRename() { // 账号的名字：大家都不一样，所以要问过服务器才算改好
    shSheet(`<h3>改名字</h3><p class="gl-mu">朋友看到的名字</p><input id="rnm" class="sh-in" maxlength="12" autocomplete="nickname" aria-label="新的名字" value="${esc(me.name)}"><p class="sh-bad" id="rnE" role="alert" hidden></p><button class="gl-btn" id="rnOk">存</button>`);
    const i = $('#rnm'), b = $('#rnOk'), e = $('#rnE'), no = t => { e.textContent = t; e.hidden = false; sfx.err(); };
    b.onclick = async () => { const n = i.value.trim(); if (!n) return no('写你的名字'); b.disabled = true; const r = await AUTH.save({ name: n }); b.disabled = false; if (!i.isConnected) return; if (r.err) return no(r.err); shShut(); fx.toast('名字改好了'); if (shAlive()) shellDraw(); };
    i.onkeydown = ev => { if (ev.key === 'Enter') b.click(); }; i.focus();
  }
  const shErrH = () => (shErr ? `<p class="err">${esc(shErr)}</p>` : '') + (shErr === LZ_SORRY ? '<button class="gl-btn" id="lzAg">再下载一次</button>' : '') + (sb ? '' : '<p class="err">联机工具载入失败，检查网络再重新整理。</p>');

  // ── 画 ──
  function shGo(t) { shErr = shCodeV = ''; shT = t; shellDraw(); window.scrollTo(0, 0); }
  // ⌨️ 键盘出来：iPhone 只会把那一格字移上来，下面的「进去」还在键盘后面。这里把那一格连它的按钮整块移上来（键盘的高度变了才再做一次，自己滑的时候不拉回去）
  let shKbK = '';
  function shKb() {
    const v = window.visualViewport, e = document.activeElement; if (!v || !document.documentElement.classList.contains('kb') || !e || !app.contains(e) || !e.closest('.sh')) { shKbK = ''; return; }
    const k = (e.id || '') + Math.round(v.height); if (k === shKbK) return; shKbK = k; const b = (e.closest('.sh-ne,.in,.gl') || e).getBoundingClientRect(), t = e.getBoundingClientRect(), lo = v.offsetTop + v.height - 12, up = v.offsetTop + 12, d = Math.min(b.bottom - lo, t.top - up); if (d > 0) window.scrollBy(0, Math.ceil(d));
  }
  if (window.visualViewport) for (const ev of ['resize', 'scroll']) window.visualViewport.addEventListener(ev, () => setTimeout(shKb, 60));
  document.addEventListener('focusin', () => setTimeout(shKb, 420)); document.addEventListener('focusout', () => setTimeout(shKb, 180));
  function shellDraw() {
    const room = OFF ? '' : (new URLSearchParams(location.search).get('room') || '').toUpperCase(), nav = (k, t) => `<button data-nav="${k}" class="${shT === k ? 'on' : ''}" ${shT === k ? 'aria-current="page"' : ''}>${shSvg(k)}<span>${t}</span></button>`;
    if (ui.ae && (shT !== 'games' || room)) ui.ae = false; shSeq++; clearTimeout(shActT); shActT = 0; shFigs.clear(); shJobs = []; app.className = 'sh-on';
    app.innerHTML = `<div class="sh ${room ? 'one' : ''}" data-t="${room ? 'link' : shT}"><i class="mecard" hidden></i><main>${room ? shLinkIn(room) : { hall: shHall, games: shGames, new: shNew, chal: shChalP, me: shMeP }[shT]()}</main>${room ? '' : `<nav class="gl-nav" aria-label="主要">${nav('hall', '大厅')}${nav('games', '游戏')}<button data-nav="new" class="add ${shT === 'new' ? 'on' : ''}"><i>＋</i><span>开房间</span></button>${nav('chal', CH_ON.sport ? '运动' : '挑战')}${nav('me', '我')}</nav>`}</div>`;
    { const b = $('#lzAg'); if (b) b.onclick = async () => { b.disabled = true; b.textContent = '重新下载中…'; if (await lzNet()) return location.reload(); b.disabled = false; b.textContent = '再下载一次'; fx.toast('还没有网络，有网再按'); }; }
    shBind(room); shGet(() => olSync((shTold = 'hall'))); shTell(); // olSync：online.js「回到首页」，会清掉上次讲的
  }
  { const f = () => { if (!document.hidden && AUTH.facing()) AUTH.faceNow(); }; window.addEventListener('online', f); document.addEventListener('visibilitychange', f); } // 换了人物还没存到账号：有网就补
  const shLn = () => { const e = $('#chLn'), d = e && chxOf(me.ch); if (e) e.innerHTML = `<b>${d.n}</b>${d.tag}`; }; // 人物的名字和一句介绍
  function shFace(same) { // 别的手机改过名字 / 人物（auth.js 的 auFresh）：只换那几个字和人物。以前整页重画，大厅会再淡入一次，像闪一下
    if (!same) return shellDraw(); shCalm('face', () => {
      if (!shAlive()) return; const c = $('#chBig canvas'), n = $('.sh-name.who2') || $('.sh[data-t="link"] #chBig b'); if (c) shFig('me', c, chxVar(me.ch, me.cv), 1); if (n) n.textContent = me.name; shLn(); $$('.ch-me').forEach(e => chFig(e));
    });
  }
  const shPick = () => { sfx.tap(); chxPick({ cur: chxVar(me.ch, me.cv), cw: me.cv, alive: () => shAlive(), ok: (k, v) => { me.ch = k; me.cv = v; store.set('pg.ch', k); store.set('pg.cv', v); shLn(); const c = $('#chBig canvas'); if (c) shFig('me', c, chxVar(k, v), 1); shGet(() => olSync(1)); AUTH.face(); } }); };
  function shBindRooms() { $$('[data-room]').forEach(b => (b.onclick = () => { sfx.tap(); shNeed(() => joinRoom(b.dataset.room)); })); const h = $('#hall'); if (h) h.onclick = () => { sfx.unlock(); shNeed(() => joinRoom(HALL)); }; const a = $('#shAllR'); if (a) a.onclick = () => { shMore = !shMore; $('#shRooms').innerHTML = shRoomsH(shRooms(shPeople())); shBindRooms(); }; }
  function shBindGames(box) { box.querySelectorAll('[data-shg]').forEach(b => (b.onclick = () => { sfx.tap(); shGame(b.dataset.shg); })); box.querySelectorAll('[data-shc]').forEach(b => (b.onclick = () => { sfx.tap(); shCat = b.dataset.shc; shQ = ''; const f = $('#shFind'); if (f) f.value = ''; shPaintGames(); if (!b.closest('#shTabs')) window.scrollTo(0, 0); })); }
  function shPaintGames() { const t = $('#shTabs'), g = $('#shGrid'); if (!t || !g) return; const x = t.scrollLeft; t.innerHTML = shChips(); t.scrollLeft = x; const o = t.querySelector('.on'); if (o) { const l = o.offsetLeft - 16; if (l < t.scrollLeft || l + o.offsetWidth > t.scrollLeft + t.clientWidth - 30) t.scrollLeft = l - 30; } g.innerHTML = shGrid(); shBindGames(t); shBindGames(g); shAeUp(); }
  function shAeUp() { const e = $('#shAe'); if (!e) return; e.innerHTML = aeCan() && !aeOn() ? '<button class="sh-ed" id="aeEdit">编辑</button>' : ''; const i = $('#shFind'); if (i && aeOn()) { i.value = ''; i.hidden = true; } aeBind(); } // 超级管理才有「编辑」
  function shBind(room) {
    const on = (id, fn) => { const el = $('#' + id); if (el) el.onclick = e => { sfx.unlock(); fn(e); }; }, last = store.get('pg.lastRoom', null);
    $$('[data-nav]').forEach(b => (b.onclick = () => { sfx.tap(); shGo(b.dataset.nav); })); $$('[data-go]').forEach(b => (b.onclick = () => { sfx.tap(); shGo(b.dataset.go); })); $$('[data-inv]').forEach(b => (b.onclick = () => { sfx.tap(); shInvite(); }));
    const c = $('#chBig canvas'); if (c) { shFig('me', c, chxVar(me.ch, me.cv), 1); on('chBig', shPick); on('shSkin', shPick); }
    on('shInv', shInvite); on('host', () => shNeed(() => openRoom(''))); on('offGo', () => shNeed(() => openRoom(''))); on('offOn', () => offSet(true)); on('offOff', () => offSet(false)); on('shCode', () => { shGo('new'); const i = $('#code'); if (i) i.focus(); });
    on('noRoom', () => { history.replaceState(null, '', location.pathname); store.del('pg.lastRoom'); shT = 'hall'; home(); });
    on('join', () => { const v = room || (($('#code') || {}).value || '').trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(v)) { const e = $('#cdE'), i = $('#code'); if (!e) return home('房间码是 4 个英文字母'); e.textContent = v ? '房间码是 4 个英文字母，你打了 ' + v.length + ' 个' : '先打朋友给你的 4 个英文字母'; if (/[^A-Z]/.test(v)) e.textContent = '房间码只有英文字母，A 到 Z'; e.hidden = false; sfx.err(); i.focus(); shKbK = ''; shKb(); return; } shCodeV = room ? '' : v; shNeed(() => joinRoom(v)); }); if (shT === 'new' && !room && shCodeV && shErr) { const e = $('#cdE'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center' }); } { const i = $('#code'); if (i) i.onkeydown = e => { if (e.key === 'Enter') $('#join').click(); }; }
    on('resume', () => shNeed(() => joinRoom(last)));
    if (!room && shT === 'hall') { shStage(shPeople()); shBindRooms(); dpHall(); }
    if (room) shLinkWho(room);
    if (shT === 'games' || shT === 'new') shBindGames(app); if (shT === 'games') shAeUp();
    on('shFindB', () => { const f = $('#shFind'); shFind = f.hidden; f.hidden = !shFind; if (shFind) f.focus(); else if (shQ) { shQ = f.value = ''; shPaintGames(); } }); { const f = $('#shFind'); let t = 0; if (f) f.oninput = () => { clearTimeout(t); t = setTimeout(() => { shQ = f.value; shPaintGames(); }, 120); }; }
    on('shPub', () => { store.set('pg.roomOpen', !shOpenOK()); $('#shPub').setAttribute('aria-checked', !shOpenOK()); sfx.tap(); });
    { const b = $('#chalBox'), s = $('#soonCv'); if (b) { try { shChal().mount(b); } catch (e) { console.error(e); b.innerHTML = '<p class="err">挑战载不到，等一下再试。</p>'; } } if (s) shFig('soon', s, chxVar(me.ch, me.cv), 1); }
    if (!room && shT === 'me') {
      dpMe();
      const i = $('#nm'); if (i) i.onchange = () => { const n = i.value.trim(); if (!n) { i.value = me.name; return; } me.name = n; store.set('pg.name', n); shGet(() => olSync(1)); fx.toast('名字改好了'); };
      on('shCallOn', () => { const v = !ONLINE.callOff(); ONLINE.callOff(v); $('#shCallOn').setAttribute('aria-checked', !v); sfx.tap(); fx.toast(v ? '关了，朋友叫不到你' : '开了，朋友可以叫你'); }); on('shSnd', () => { sfx.toggle(); $('#shSnd').setAttribute('aria-checked', !sfx.muted); }); on('shFix', sndFix);
      on('shFb', () => lobby.feedback()); on('shPw', async () => { if (await adminPw()) asOpen(); }); asMe(); on('newsBtn', newsAll); on('boardBtn', boardPage); on('shLogin', () => shAuth().need(() => home())); on('shRen', shRename); on('shOld', () => AUTH.linkOld());
      const auth = async fn => {
        const n = ($('#aname').value || '').trim(), pw = $('#apw').value || '', { data, error } = await sb.rpc(fn, { p_name: n, p_pw: pw }); if (error) return home((error.message || '').replace(/^.*?:\s*/, '') || '出错了');
        acct = data; store.set('pg.acct', acct); me.id = acct.id; me.name = acct.name; store.set('pg.name', acct.name); store.del('pg.lastRoom'); home(); adminAuto();
      };
      on('login', () => auth('jk_login')); on('register', () => auth('jk_register'));
      on('logout', () => { const A = shAuth(); if (A && A.on) return void A.logout(); acct = null; store.del('pg.acct'); admin.ok = false; admin.byAcct = false; setTimeout(adminAuto, 0); me.id = store.get('pg.pid'); me.name = store.get('pg.name', ''); store.del('pg.lastRoom'); home(); });
    }
  }
  // 有人来 / 走 / 换地方：只换大厅有变的地方（最快半秒一次）
  let shUpT = 0;
  function shUp() { if (shUpT) return; shUpT = setTimeout(() => { shUpT = 0; shCalm('up', shUpGo); }, 500); }
  function shUpGo() { if (!shAlive() || shT !== 'hall' || !$('#shStage') || !$('#shRooms')) return; const L = shPeople(), t = shHallTop(L), h = shRoomsH(shRooms(L)), a = $('#shTop'), b = $('#shRooms'); shStage(L); if (a._h !== t) { a.innerHTML = a._h = t; $('#shInv').onclick = shInvite; } if (b._h !== h) { b.innerHTML = b._h = h; shBindRooms(); } }
  const shTdUp = () => shCalm('td', shTdGo);
  function shTdGo() { if (!shAlive() || shT !== 'hall') return; for (const [e, h] of [[$('#shTd'), shToday()], [$('#shCh'), shChNote()]]) { if (!e || (e._h == null ? e.innerHTML : e._h) === h) continue; e.innerHTML = e._h = h; const b = e.querySelector('[data-go]'); if (b) b.onclick = () => { sfx.tap(); shGo(b.dataset.go); }; } } // 今天的挑战变了：只换那一格
  setTimeout(() => { try { shOnl().on(shUp); } catch {} try { const C = shChal(); if (C && C.on) C.on(shTdUp); } catch {} }, 0);
