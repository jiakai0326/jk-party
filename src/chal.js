  // ═════════ 🤝 挑战（2026-12-25）═════════
  // 几个朋友说好每天做一件事（俯卧撑 / 深蹲 / 平板撑 / 跑步）、每人放多少钱；没做的那天，那天的份分给有做的人。
  // 钱不经过 app：这里只记「同意放多少」和「最后谁给谁」，朋友自己结。以后真的要收钱，接在 ch_state 回来的 people[].net / pay 后面就好，画面不用改算法。
  // 数字全部是服务器算的（docs/challenge_sql_draft.sql）；测试用 test/fake_chal.js。
  // 文件：chal_split 分钱、chal_count 数俯卧撑和深蹲、算平板撑、量跑步、chal_login 登入的小替身、chal_curve 曲线、chal_cam 镜头、chal_run 跑步、chal.css。颜色只用 --g-*。
  // 给外壳（HOME）：CHAL.mount(el)、CHAL.today()、CHAL.on(cb)，在这个文件最下面。
  const CH_ON = {
    chal: true,      // 挑战开不开放（2026-12-25 对全部人开）。要登入才能用
    more: true,     // 深蹲、平板撑可不可以开新的。要先在数据库跑 docs/chal_more_draft.sql 才可以改成 true，不然按「开好」会被服务器拒绝
    sport: true,    // 运动记录（sport.js）：「挑战」那个 tab 变成「运动」。要先在数据库跑 docs/sport_sql_draft.sql 才可以改成 true
  };
  if (window.__chalOn) Object.assign(CH_ON, window.__chalOn); // 测试用
  const chAvail = () => CH_ON.chal && !OFF && !!sb;
  // cam = 用镜头；how = 开挑战那页的小字；T / D = 每天多少的三个选择和预设那个
  const CH_K = {
    push: { n: '俯卧撑', u: '下', go: '开镜头做', cam: 1, how: '镜头帮你数', T: [30, 50, 100], D: 100, it: '<path d="M13 15 47 25 57 30M13 15l1 15"/><circle cx="6" cy="10" r="4.500"/><path class="ar" d="M32 3v10m-4-4 4 4 4-4"/>' },
    squat: { n: '深蹲', u: '下', go: '开镜头做', cam: 1, how: '镜头帮你数', T: [30, 50, 100], D: 50, it: '<path d="M30 11 23 21l14 1-3 11M29 13h12"/><circle cx="34" cy="5" r="4.500"/><path class="ar" d="M52 8v14m-4-4 4 4 4-4"/>' },
    plank: { n: '平板撑', u: '秒', go: '开镜头做', cam: 1, how: '镜头帮你算秒', T: [30, 60, 120], D: 60, it: '<path d="M14 20 57 29M14 20v10H6"/><circle cx="7" cy="14" r="4.500"/><circle class="ar" cx="42" cy="10" r="7"/><path class="ar" d="M42 6v4h3"/>' },
    run: { n: '跑步', u: '公里', go: '开始跑', how: 'GPS 帮你量', T: [2000, 3000, 5000], D: 3000, it: '<path d="M35 11 30 20l8 5-2 8M30 20l-5 7-9 1M35 12l-9 1-4 5M35 12l5 6 6-2"/><circle cx="38" cy="5" r="4.500"/><path class="ar" d="M6 12h9M3 19h9"/>' },
  };
  const chKinds = () => Object.keys(CH_K).filter(k => CH_ON.more || k === 'push' || k === 'run'), chIco = k => `<svg class="ch-ico" viewBox="0 0 64 36" aria-hidden="true">${CH_K[k].it}<path class="fl" d="M3 34h58"/></svg>`, chNames = j => chKinds().map(k => CH_K[k].n).join(j); // 开得到的几种
  let chU = null, chNm = '', chSeq = 0, chTm = 0, chIn = 'page', chBox = null; // chIn：'box' = 在外壳的格子里，'page' = 自己一整页（从链接打开）
  const chAu = () => (typeof AUTH !== 'undefined' && AUTH.on ? AUTH : CHA), chC = () => (chAu().client || CHA.client)();
  async function chSess() { const a = chAu(); try { if (a.ready) await a.ready(); chU = a.user(); } catch { chU = null; } return chU; }
  const chNeed = (next, inv) => { const box = chIn === 'box'; chAu().need(async () => { await chSess(); if (box && !(chBox && chBox.isConnected)) { ui.page = null; shT = 'chal'; return home(); } next(); }, { inv }); }; // AUTH 的登入是整页：登入好先回外壳的挑战页，它会自己画
  async function chApi(fn, a) { // 回 { data } 或 { err: 看得懂的一句, net: 是不是网络问题 }
    const id = () => (chAu().user() || {}).id, my = id(), t0 = Date.now(), p0 = performance.now(), { data, error } = await netRace(chC().rpc(fn, a || {})); if (my && id() && id() !== my && /^(ch_list|ch_get|ch_public|sp_home|sp_who)$/.test(fn)) return new Promise(() => {}); /* 路上换了人登入：上一个人的资料不可以画给现在这个人看，也不可以存成他的。那一页已经不在了，不用回 */ if (!error) { if (data) chClk(data.today || (data.list && data.list[0] && data.list[0].today), t0, p0); /* ch_list 的今天写在每个挑战里 */ return { data }; }
    const m = String(error.message || ''); if (/要先登入|jwt|not authenticated/i.test(m)) { await chSess(); if (!chU) return { err: '要先登入', auth: 1 }; }
    if (/[一-龥]/.test(m)) return { err: m.replace(/^.*?:\s*(?=[一-龥])/, '') };
    return netErr(error) ? { err: '网络不通，等一下再试', net: 1 } : { err: '服务器出错，等一下再试', srv: 1 }; // srv = 服务器自己坏了（不是它说「不能算」）
  }
  const chId = () => { try { return crypto.randomUUID(); } catch { const h = [...crypto.getRandomValues(new Uint8Array(16))]; h[6] = (h[6] & 15) | 64; h[8] = (h[8] & 63) | 128; const s = h.map(x => x.toString(16).padStart(2, '0')).join(''); return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`; } };

  // ── 字 ──
  const chKm = m => (m / 1000).toFixed(m % 10 || m % 100 ? 2 : m % 1000 ? 1 : 0), chSec = s => (s < 60 ? `${s} 秒` : `${Math.floor(s / 60)} 分${s % 60 ? ` ${s % 60} 秒` : ''}`), chAmt = (k, v) => (k === 'run' ? chKm(Math.floor(v / 10) * 10) : k === 'plank' ? chSec(v) : String(v)); // 往下取：没到就不要写成到了
  const chVu = (k, v) => (k === 'plank' ? chSec(v) : `${chAmt(k, v)} ${CH_K[k].u}`), chBig = s => (s < 60 ? `${s}<small>秒</small>` : `${Math.floor(s / 60)}<small>分</small>${s % 60}<small>秒</small>`); // 数字带单位；平板撑写「1 分 20 秒」
  const chGoal = c => (c.kind === 'run' ? `每天跑 ${chAmt('run', c.target)} 公里` : c.kind === 'plank' ? `每天平板撑 ${chSec(c.target)}` : `每天 ${c.target} 下${CH_K[c.kind].n}`), chMin = s => (s < 60 ? s + ' 秒' : Math.round(s / 60) + ' 分钟');
  const chLeft = (c, v) => chVu(c.kind, Math.ceil((c.target - v) / (c.kind === 'run' ? 10 : 1)) * (c.kind === 'run' ? 10 : 1)); // 还差多少：往上取
  const chDate = (iso, add = 0) => { const d = new Date(Date.parse(iso + 'T00:00:00Z') + add * 864e5); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
  const chDay = t => new Date(t + 8 * 36e5).toISOString().slice(0, 10), chNowT = () => (chJump(), Date.now() + chOff), chToday = (add = 0) => chDay(chNowT() + add * 864e5); // chNowT = 服务器现在几点；chToday = 马来西亚今天
  // ⏰ 手机的时间不可以信：快几个小时，下午就变成「晚上 6 点后」；错一天，自己填的会记错日子。这个文件和 sport.js 要「现在几点」一律用 chNowT()，不可以用 Date.now()。
  // chOff = 服务器的时间减手机的时间（毫秒）。从三个地方知道：① 每次问服务器，回来写着几点（auth.js 的 auFetch 叫 chHdr）② 自己网页的 version.json 写着几点（chSync）③ 都没有就看服务器说的「今天」是几号（chClk）。
  // chSy = 上次对好之后，手机的时间有没有动过（1 = 没有）。锁屏时 performance 会停，分不出是睡掉的还是有人调过，所以要再对一次。
  let chOff = 0, chSy = 0, chD = Date.now() - performance.now(), chHid = false, chSyP = null;
  function chFit(lo, hi, day) { // 差多少一定在 lo 到 hi 之间：现在的合就不动。day = 只知道几号：半夜前后 15 分钟只是钟快一点慢一点，不算；差更多就整天整天地移
    const g = day ? 9e5 : 0; if (chOff < lo - g || chOff > hi + g) { const c = lo > g ? lo : hi < -g ? hi : 0; chOff = !c ? 0 : !day ? (hi - lo < 6e4 ? Math.round((lo + hi) / 2) : c) : c > 0 ? Math.ceil(lo / 864e5) * 864e5 : Math.floor(hi / 864e5) * 864e5; } if (!day && hi - lo < 6e4) chSy = 1;
  }
  const chAsk0 = (t0, p0) => Math.min(t0, Date.now() - (performance.now() - p0)); // 几点问的（照手机现在的钟）。服务器是在问的时候和收到的时候中间写的：锁屏过夜才收到，中间很长，就不会拿来乱改
  function chClk(t, t0 = Date.now(), p0 = performance.now()) { if (typeof t !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(t)) return; chJump(); const a = Date.parse(t) - 288e5; chFit(a - Date.now(), a + 864e5 - 1 - chAsk0(t0, p0), 1); }
  function chHdr(r, t0, p0) { const a = Date.parse((r && r.headers.get('date')) || ''); if (!(a > 0)) return; chJump(); chFit(a - Date.now(), a + 1000 - chAsk0(t0, p0)); }
  function chJump(fg) { // 手机的时间自己跳了（Date 跳，performance 不会）。fg = 正在运动，屏幕一定开着
    const d = Date.now() - performance.now(), k = d - chD, hid = chHid; chHid = typeof document !== 'undefined' && !!document.hidden; if (Math.abs(k) < 1500) return; chD = d; chSy = 0;
    if (k < 0) chOff = hid && chOff < 0 && chOff - k < 2000 && -k > -chOff / 2 ? 0 : chOff - k; /* 往回只会是有人调过。本来快的、切出去再回来就往回了 = 调准了 */ else if (fg && !hid) chOff -= k;
  }
  const chGone = p => Promise.race([p, new Promise(r => setTimeout(() => r({ gone: 1 }), 9000))]); // chApi 问到一半换了人登入就永远不回：后面还有东西在等的（对时间、开镜头）最多等 9 秒，不然那颗按钮以后都按不到
  const chSync = () => chJump() || (chSy ? Promise.resolve(true) : chSyP || (chSyP = (async () => { // 对一次时间。回 true = 知道真的今天是几号
    if (!OFF && !window.__jkTest && /^https?:$/.test(location.protocol)) { const t0 = Date.now(), p0 = performance.now(); try { const r = await Promise.race([fetch('version.json?t=' + t0, { cache: 'no-store' }), new Promise(r => setTimeout(r, 4000))]); if (r && r.ok) chHdr(r, t0, p0); } catch {} }
    return !!chSy || !!(chU && (await chGone(chApi('sp_home'))).data);
  })().finally(() => (chSyP = null))));
  const chWho = (p, mine) => chxVar(p.ch || (mine ? me.ch : p.name), p.ch ? p.cv : mine ? me.cv : 0); // 他自己的人物；没存过就照名字分一个
  const chAv = (c, i, cls = '') => { const p = c.people[i]; return `<span class="av chr ${cls} ${chxCls(chWho(p, i === c.me))}" style="--c:${chCol(c, i)}">${esc(String(p.name).slice(0, 1))}</span>`; };
  const chCash = t => `<p class="ch-cash">${t || '钱不经过 app，这里只算数，朋友自己结。'}</p>`;
  const chTop = (t, r = '', top) => (CH_ON.sport && top && chIn === 'box' ? `<header class="ch-top"><h1 class="gl-h1">运动</h1>${r}</header>${spSeg(sp.side)}` : `<header class="ch-top">${top && chIn === 'box' ? '' : '<button class="ch-ib" id="chBk" aria-label="回去"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>'}<h1 class="gl-h1">${t}</h1>${r}</header>`);
  const chStreak = (c, p) => { const t = Math.min(c.day, c.days); let n = 0; for (let d = (p.vals[t - 1] || 0) >= c.target ? t : t - 1; d >= 1 && p.vals[d - 1] >= c.target; d--) n++; return n; };
  const chPhase = c => (c.state === 'open' ? 'open' : c.day < 1 ? 'soon' : c.day <= c.days ? 'live' : 'end');
  const chNow = c => (chPhase(c) === 'live' && c.me >= 0 ? c.people[c.me].vals[c.day - 1] || 0 : 0), chDone = c => c.people.filter(p => chPhase(c) === 'live' && p.vals[c.day - 1] >= c.target).length;
  const chReady = c => !c.watch && c.state === 'open' && c.me === c.owner && c.people.length > 1 && c.people.every(p => p.ok); // 我开的、大家都同意了：就等我按开始
  const chReadyT = c => (c.start < c.today || (c.start === c.today && chLate()) ? '大家都同意了，先改开始日期' : '大家都同意了，按开始'), chReadyS = c => `${chGoal(c)}，${c.people.length - 1} 个朋友在等你`;
  const chUrl = code => location.origin + location.pathname + '?chal=' + code;

  // ── 换画面 ──
  const chScr = () => { for (let e = chIn === 'box' && chBox; e && e !== document.body && e !== document.documentElement; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight) return e; return document.scrollingElement || document.documentElement; };
  const chSee = () => { const e = $('.ch'); return !document.hidden && !!e && e.getClientRects().length > 0; }; // 看不见就不要问服务器
  function chShow(html, q, keep) { // keep = 数字更新，不要跳回最上面
    clearTimeout(chTm); chSeq++; if (chIn === 'box' && !(chBox && chBox.isConnected)) return chSeq; // 已经换去别的页：不要盖掉人家
    const y = keep ? chScr().scrollTop : 0; uiGlass(true);
    if (chIn === 'box') chBox.innerHTML = `<div class="ch in">${html}</div>`;
    else { if (code) leaveRoom(true); ui.page = 'chal'; app.className = ''; invalidate(); ov.innerHTML = ''; app.innerHTML = `<div class="ch">${html}</div>`; if (q !== undefined) history.replaceState(null, '', location.pathname + (q ? '?chal=' + q : '')); }
    chScr().scrollTop = y; $$('.ch-me').forEach(e => chFig(e)); if (CH_ON.sport) spSegBind(); return chSeq;
  }
  function chFit1(cv, g, w, h, dpr, y, pic) { // 有帽子、长耳朵的比较高：头顶碰到边，就画在高一点的纸上再缩小，不可以切掉（同一张图，不用重算）
    const hit = (G, W, n) => { const d = G.getImageData(0, 0, W, n).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) return (i >> 2) / W | 0; return -1; }; if (hit(g, cv.width, 1) < 0) return;
    const up = Math.ceil(h * 0.5), c = document.createElement('canvas'); c.width = cv.width; c.height = Math.round((h + up) * dpr); const G = c.getContext('2d'); G.setTransform(dpr, 0, 0, dpr, 0, 0); pic(chx2, G, up); const t = hit(G, c.width, Math.round(up * dpr)); if (t < 0) return; const s = (y - 2) / (y + up - t / dpr);
    g.clearRect(0, 0, w, h); g.drawImage(c, w / 2 * (1 - s), y - (y + up) * s, w * s, (h + up) * s);
  }
  function chFig(cv, ok) { // 自己的人物：画一次就好，不会一直动（省电）。没画过的叫 Worker 画，按进来不会停一下；画好再淡进来
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(3, window.devicePixelRatio || 1); if (!w || !h) return; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const late = ok === 1, an = cv.dataset.an || 'wave', ch = an === 'cheer', y = h - 10, pic = (f, G, up) => f(G, chxVar(me.ch, me.cv), w / 2, y + up, h * (ch ? 0.7 : 0.76), { anim: an, t: ch ? 0.32 : 0.2, view: 'front', even: 1 }, () => { if (cv.isConnected) chFig(cv, 1); });
    try { if (pic(late ? chx2 : chx2Soon, g, 0) !== false) chFit1(cv, g, w, h, dpr, y, pic); } catch (e) { console.warn('chal figure', e); } if (late && cv.animate) cv.animate([{ opacity: 0 }, { opacity: 1 }], 160);
  }
  // 打的数字：空的 = null，看不懂 = NaN（要讲，不可以自己变小）。1,000 = 一千；5,2 = 5.2；int = 只收整数
  const chRead = (s, int) => { s = String(s).trim().replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 65248)).replace(/，/g, ',').replace(/[．。]/g, '.'); if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ''); else if (!int) s = s.replace(',', '.'); return s === '' ? null : (int ? /^\d+$/ : /^\d+(\.\d+)?$/).test(s) ? +s : NaN; };
  const chTap = (id, fn) => { const e = $('#' + id); if (e) e.onclick = () => { sfx.tap(); fn(e); }; };
  const chWait = (t, top) => chShow(`${chTop('挑战', '', top)}<div class="ch-load"><i></i><p>${t || '载入中…'}</p></div>`);
  const chErr = t => { const e = $('#chErr'); if (e) e.textContent = t || ''; if (t) sfx.err(); };
  async function chBusy(b, f) { if (!b || b.disabled) return; b.disabled = true; b.classList.add('dis'); try { return await f(); } finally { if (b.isConnected) { b.disabled = false; b.classList.remove('dis'); } } }
  const chSure = (t, s, y, n) => new Promise(ok => { // 要他想清楚才按的（取消、退出、删掉）：按钮写会发生什么，不用浏览器那种「取消 / 好」
    if ($('#chSy')) return ok(false); /* 连按两下：只开一张 */ const b = document.createElement('div'); b.className = 'sheetbg ch-sb'; b.innerHTML = `<div class="sheet ch-sheet" role="alertdialog" aria-modal="true"><h2>${t}</h2>${s ? `<p class="ch-mu">${s}</p>` : ''}<button class="gl-btn ch-w" id="chSy">${y}</button><button class="gl-btn soft ch-w" id="chSn">${n}</button></div>`;
    document.body.appendChild(b); const end = v => { b.remove(); ok(v); }; b.onclick = e => { if (e.target === b) end(false); }; b.querySelector('#chSy').onclick = () => { sfx.tap(); end(true); }; b.querySelector('#chSn').onclick = () => { sfx.tap(); end(false); };
  });
  const chLeave = () => { if (chIn === 'box') return CHAL.mount(chBox); clearTimeout(chTm); chSeq++; ui.page = null; history.replaceState(null, '', location.pathname); home(); };
  const chEmp = (t, s, btn = '') => `<section class="gl ch-emp"><b>${t}</b>${s ? `<p>${s}</p>` : ''}</section>${btn}`;
  let chBadGo = null; // 没网的那一页：网络回来自己再试，不用他按
  const chBad = (r, retry, q) => { chBadGo = r.net ? retry : null; // q = 从链接来的：码不对要讲下一步
    const nx = !q || r.net ? '' : /开始了/.test(r.err) ? '开始了就不能再加人。叫朋友下次早一点发给你，或者自己开一个。' : /你不能加入/.test(r.err) ? '开的人把你请出去了，问一下他，或者自己开一个。' : /找不到/.test(r.err) ? '链接可能少了几个字，或者朋友取消了。跟朋友再拿一次链接，或者自己开一个。' : '';
    chShow(`${chTop('挑战', '', !q)}${chEmp(esc(r.err), nx)}${nx ? '<button class="gl-btn ye ch-w" id="chNew3">自己开一个</button>' : ''}<button class="gl-btn ${nx ? 'soft ' : ''}ch-w" id="chRe">${r.net ? '再试' : '看我的挑战'}</button>`, r.net && q ? q : 'me');
    chTap('chBk', chLeave); chTap('chRe', () => (r.net ? retry() : chU ? chList() : chNeed(chList))); chTap('chNew3', () => (chU ? chForm() : chNeed(() => chForm())));
  };

  // 首页那张卡（外壳还没好的时候用）
  const chCard = () => (chAvail() ? `<button class="gl ch-go" id="chGo"><span><b>朋友挑战</b><small>每天${chNames('、')}。没做的，分给有做的</small></span><i>›</i></button>` : '');
  const chCardBind = () => chTap('chGo', () => chOpen('me'));
  // 打开 app 时：链接带 ?chal=。go = 原本要做的事
  function chBoot(go) {
    const q = new URLSearchParams(location.search).get('chal') || '';
    if (q === 'try') return chTry(); // 还没有数据库也可以拿真手机试镜头和 GPS（什么都不存）
    return q && chAvail() ? chOpen(q) : go();
  }
  async function chOpen(q) {
    chIn = 'page'; const cd = /^[A-Z2-9]{8}$/i.test(q) ? q.toUpperCase() : ''; chWait('', !cd); const at = chSeq; await chSess(); if (at !== chSeq) return;
    if (!cd && q !== 'me') return chBad({ err: '找不到这个挑战' }, null, q); // 码少了字：先讲，不用先登入
    const next = () => (cd ? chDetail(cd) : chList()); chU ? next() : chNeed(next, cd);
  }
  async function chNeedName() { // 第一次进挑战：名字还没存（AUTH 有名字就用它的）
    const nm = String((chU && chU.name) || me.name || '').trim().slice(0, 12) || (prompt('朋友看到的名字？') || '').trim().slice(0, 12); if (!nm) return false;
    const r = await chApi('ch_name', chNmArg(nm)); if (r.err) return false; chNm = nm; return true;
  }
  const chNmArg = n => ({ p_name: n, p_ch: me.ch || null, p_cv: Number.isInteger(me.cv) ? me.cv : null }); // 名字 + 人物，朋友的画面才看得到你的人物

  // 小窗：写一个名字。ok(名字) 之后做什么
  function chRename(why, ok, more = '') {
    const b = document.createElement('div'); b.className = 'sheetbg ch-sb'; b.innerHTML = `<div class="sheet ch-sheet"><div class="ch-hd"><h2>改名字</h2><button class="ch-ib" id="chRx" aria-label="关掉">×</button></div>${why ? `<p class="ch-mu">${why}</p>` : ''}<label for="chRn">朋友看到的名字</label><input id="chRn" maxlength="12" value="${esc(chNm)}"><p class="ch-err" id="chErr3"></p><button class="gl-btn ch-w" id="chRs">存</button>${more}</div>`;
    document.body.appendChild(b); const off = () => b.remove(); b.onclick = e => { if (e.target === b) off(); }; b.querySelector('#chRx').onclick = off;
    b.querySelector('#chRs').onclick = e => chBusy(e.currentTarget, async () => { const nm = b.querySelector('#chRn').value.trim(), er = b.querySelector('#chErr3'); if (!nm) { er.textContent = '写你的名字'; return; } const r = await chApi('ch_name', chNmArg(nm)); if (r.err) { er.textContent = r.err; sfx.err(); return; } chNm = nm; sfx.ok(); off(); ok(); }); return off;
  }

  // ── 还没送出去的那一次（网络断 / 手机关掉）：先放手机，下次打开自动送 ──
  const chDraft = { // 可以不只一份（做到一半过了半夜，会分成昨天和今天）
    all: () => [].concat(store.get('pg.chDraft', null) || []).filter(d => d && d.v > 0), put: L => (L.length ? store.set('pg.chDraft', L.length > 1 ? L : L[0]) : store.del('pg.chDraft')),
    set(d) { chDraft.put([...chDraft.all().filter(x => x.id !== d.id), d]); }, del(id) { chDraft.put(chDraft.all().filter(x => x.id !== id)); }, mine: () => { const a = chAu().user(); return chDraft.all().filter(d => chU && d.u === chU.id && (!a || a.id === d.u)); },
  };
  // 正在做的那一份只有做的那一页可以送：同一个浏览器开了第二页（例如朋友发的链接），那一页不可以先送出去，不然服务器记了前半段，后面做的全部不算。页面关掉，锁自己会放开
  const chMy = new Set(), chHold = id => { if (!navigator.locks) return () => {}; let off; const p = new Promise(r => (off = r)); chMy.add(id); navigator.locks.request('pg.ch:' + id, () => p).catch(() => {}); return () => off(); }; // 放开要等一下才生效，所以 chMy 不拿掉
  const chHeld = async () => { try { return new Set((await navigator.locks.query()).held.map(l => l.name).filter(n => n.startsWith('pg.ch:')).map(n => n.slice(6)).filter(i => !chMy.has(i))); } catch { return new Set(); } };
  // 服务器同一份只记第一次：上次其实送到了、只是回条不见，之后又加的那些它不会再算。所以送过一次、之后又变多的（d.sv = 第一次送的时候是多少），看它真的记了多少，回「少了多少」（0 = 全部都算）。看不出来就当全部都算
  const chSv = {}, chLack = (d, q) => { const v = Math.round(d.v); if (d.sv == null || !(v > d.sv)) return 0; const me = q.people && q.people[q.me], n = d.sp ? v - q.v : d.b != null && me ? d.b + v - (me.vals[q.day - 1 - Math.round((Date.parse(q.today) - Date.parse(d.dy)) / 864e5)] || 0) : 0; return n > (d.k === 'run' ? 1 : 0) ? Math.min(v - d.sv, n) : 0; };
  async function chSend(d) { // 回 { data } = 送到了；{ net } = 还在手机；{ err } = 不能算
    if (((chAu().user() || {}).id || '') !== d.u) return { net: 1, auth: 1, d }; // chU 是上次看的，换人登入时会慢一步：现在登入的不是做的那个人就不送，等他自己登入
    if (d.add && d.raw && (await chSync())) { const { raw, ...x } = d; d = { ...x, add: { ...d.add, p_day: chDay(raw.t + chOff - raw.n * 864e5) } }; chDraft.set(d); } /* 填的时候还不知道手机的时间准不准：现在知道了，换成真的那一天 */
    let r = d.add ? await chApi('sp_add', d.add) : await chApi(d.sp ? 'sp_save' : 'ch_save', { p_id: d.id, p_value: Math.round(d.v), p_secs: Math.max(1, Math.ceil(d.s)) });
    for (let i = 0, a = d.add; a && i < 3 && /还没到那一天/.test(r.err || ''); i++) r = await chApi('sp_add', (a = { ...a, p_day: chDay(Date.parse(a.p_day) - 864e5) })); // 手机的时间快了，把今天写成明天：真的是今天做的，往前一天再送，不可以丢掉
    if (r.data) { chDraft.del(d.id); chTd.at = 0; return { data: r.data, d, lk: chLack(d, r.data) }; } if (r.net && chSv[d.id] == null) chSv[d.id] = Math.round(d.v); if (r.net || r.auth) return { net: 1, auth: r.auth, d };
    if (r.srv) { d.at = d.at || Date.now(); if (Date.now() - d.at < 36 * 36e5) { chDraft.set(d); return { net: 1, srv: 1, d }; } } // 服务器一时出错（真的 Supabase 会回有号码的错）：做了的不可以就这样丢，留着再送；一天半还是不行才放弃
    chDraft.del(d.id); return { err: r.err, d }; // 服务器说不能算（例如隔天才送到）：丢掉，不要一直重送
  }
  async function chFlush(say) { // 全部送。回最后那一份的结果；有一份送不出去就回 net
    if ($('.ch-full')) return {}; let out = {}; const T = [], hd = await chHeld(); // 正在做的那一份不要送
    for (const d of chDraft.mine()) { if (hd.has(d.id)) { out = { ...out, held: 1 }; continue; } const r = await chSend(d), n = d.tx || chVu(d.k, d.v); out = r; if (r.data && r.lk) T.push(`${r.lk < Math.round(d.v) ? `帮你存好刚才的 ${chVu(d.k, Math.round(d.v) - r.lk)}，` : ''}后面的 ${chVu(d.k, r.lk)}没有存到`); else if (r.data) T.push(`帮你存好刚才的 ${n}${d.add && CH_K[d.k] && d.add.p_day < chToday() ? '，只进记录，不算进挑战' : ''}`); else if (r.err) T.push(`上次的 ${n}没有算：${r.err}`); if (r.net && !r.srv) break; /* srv = 只是这一份服务器一时不收：后面的照送，不可以被它拖住一天半 */ }
    if (say && T.length) fx.toast(T.join('。'), 6000); if (chDraft.mine().length) chLater(); else $$('.ch-pend').forEach(e => e.remove()); return out;
  }
  const chFlushSay = () => chFlush(1);
  let chLt = 0; const chLater = () => { clearTimeout(chLt); chLt = setTimeout(() => { if (!chU || !chDraft.mine().length) return; document.hidden || $('.ch-full') ? chLater() : chFlushSay().then(chTdTell); }, window.__chPoll ? 1500 : 15000); }; // 有网络就自己送，不用他记得回来按
  const chNetT = r => (r.auth ? '登入过期了。做的还在这台手机，重新登入就会自动送' : (r.srv ? '服务器出错。' : '网络不通。') + chKeepT()); // 不是网络的事就不可以叫人等
  const chKeepT = () => (store.m.has('pg.chDraft') ? '手机满了，存不进去。先不要关掉这一页，有网络会自动送' : '先放在手机，有网络会自动送'); // 真的有放进手机才可以说放好了
  const chPend = () => { const L = chDraft.mine(); return L.length ? `<section class="gl ch-card ch-pend"><b>${L.map(d => esc(d.tx ? d.tx.trim() : chVu(d.k, d.v))).join('、')}还没送出去</b><p class="ch-mu">${store.m.has('pg.chDraft') ? '手机满了，存不进去。先不要关掉这一页，有网络会自动送' : '在这台手机里，没有不见。有网络会自动送'}。半夜 12 点前要送到才算今天${CH_ON.sport ? '的挑战' : ''}。</p><button class="gl-btn sm" id="chSend">现在送</button></section>` : ''; };
  const chPendBind = () => chTap('chSend', b => chBusy(b, async () => { const r = await chFlushSay(); if (r.net) fx.toast(r.srv ? '服务器出错，等一下再试' : '还是没有网络，等一下再试'); else if (r.held) fx.toast('另一页还在做这一次，做完会自己送', 4000); }));

  // ── 共用的几块：今天的大卡、每个人 ──
  const chNum = (a, b) => `<div class="n ${/[分秒]/.test(a + b) ? 'tm' : (a + b).length > 9 ? 'xs' : (a + b).length > 6 ? 's' : ''}"><b id="chV">${a}</b><small>/${b}</small></div>`;
  function chHero(c) { // 蓝色大卡
    const ph = chPhase(c), K = CH_K[c.kind], v = chNow(c), ok = ph === 'live' && v >= c.target, my = c.people[c.me], agr = c.people.filter(p => p.ok).length;
    const [n, p, btn] = ph === 'live' ? [chNum(chAmt(c.kind, v), chAmt(c.kind, c.target)), ok ? '今天做到了 ✓' : `今天还差 ${chLeft(c, v)}`, `<button class="gl-btn ${ok ? 'soft' : 'ye'} ch-w" id="chDoit">${ok ? (c.kind === 'run' ? '再跑一点' : '再做一点') : v && c.kind === 'run' ? '继续跑' : K.go}</button>`]
      : ph === 'soon' ? [`<div class="n s"><b>还有 ${1 - c.day} 天</b></div>`, `${chDate(c.start)} 开始，条件锁好了`, '']
      : [chNum(agr, c.people.length), my.ok ? (chReady(c) ? chReadyT(c) : agr === c.people.length ? '大家都同意了' : '个人同意了') : '等你看条件', `<button class="gl-btn ye ch-w" data-chc="${c.code}">${chReady(c) ? '去开始' : my.ok ? '去看看' : '看条件'}</button>`];
    return `<section class="ch-hero ${ok ? 'ok' : ''}"><div class="tp"><div class="l"><span>${chGoal(c)}</span>${n}<p>${p}</p></div><canvas class="ch-me" data-an="${ok ? 'cheer' : 'wave'}"></canvas></div>${btn}${ph === 'live' && CH_ON.sport ? `<button class="ch-link on" id="chSelf">${c.kind === 'run' ? '不用 GPS' : '没有 camera'}，自己填</button>` : ph === 'live' && c.kind === 'run' ? '<button class="ch-link on" id="chOther">用别的 app 跑了？</button>' : ''}</section>`;
  }
  const chDots = (c, p) => `<div class="ch-dots ${c.days > 10 ? 'many' : ''}">${p.vals.map((v, i) => `<i class="${v >= c.target ? 'y' : i < c.over ? 'n' : ''} ${i + 1 === c.day ? 't' : ''}">${v >= c.target ? '✓' : i < c.over ? '✕' : ''}</i>`).join('')}</div>`;
  function chRows(c, dots) { // 每个人：今天做了没、连续几天、多拿 / 少拿多少。别人的挑战没有钱
    const ph = chPhase(c), T = chLast(c), L = c.people.map((p, i) => i).sort((a, b) => chSum(c.people[b], T) - chSum(c.people[a], T) || a - b);
    return L.map(i => { const p = c.people[i], v = ph === 'live' ? p.vals[c.day - 1] : 0, done = v >= c.target, st = chStreak(c, p), tdy = ph !== 'live' ? '' : done ? '<span class="ch-ok">今天做完了</span>' : v ? `今天 ${chAmt(c.kind, v)}/${chAmt(c.kind, c.target)}` : '今天还没做';
      return `<div class="ch-p">${chAv(c, i)}<span class="nm"><b>${esc(p.name)}${i === c.me ? '<em>你</em>' : ''}</b><small>${[st ? `连续 ${st} 天` : '', tdy].filter(Boolean).join('，') || '还没开始'}</small>${ph === 'live' ? `<span class="ch-pb ${done ? 'ok' : ''}"><span style="width:${Math.round(Math.min(1, v / c.target) * 100)}%"></span></span>` : ''}${dots ? chDots(c, p) + spSelf(c, p) : ''}</span>${c.watch ? '' : `<span class="rt ${p.net < 0 ? 'ch-bad' : p.net ? 'ch-ok' : ''}">${CHS.rm(p.net, 1)}</span>`}</div>`; }).join('');
  }
  function chWhos(c) { // 今天谁做完了、谁还没做：头像排一排，一眼看到要去叫谁
    if (chPhase(c) !== 'live') return ''; const no = [], ok = []; c.people.forEach((p, i) => (p.vals[c.day - 1] >= c.target ? ok : no).push(i)); const row = (L, k, t) => (L.length ? `<div class="ch-who ${k}"><small>${t} ${L.length}</small><span class="ch-avs">${L.slice(0, 7).map(i => chAv(c, i, 'sm')).join('')}${L.length > 7 ? `<em>+${L.length - 7}</em>` : ''}</span></div>` : '');
    return `<div class="ch-whos">${no.length ? row(no, 'no', '还没做') : '<div class="ch-who all"><small>今天全部人都做到了</small></div>'}${row(ok, 'ok', '做完了')}</div>`;
  }
  // 结束了、我还没看过结果的：大厅和挑战页最上面讲一次，看过就收起来（记在这台手机）。超过 7 天的不讲
  const chEndGot = () => { const v = store.get('pg.chEnd', null); return v && chU && v.u === chU.id ? v.L : []; }, chEndNew = c => !c.watch && !!c.people[c.me] && chPhase(c) === 'end' && c.over >= c.days && c.day - c.days <= 7 && !chEndGot().includes(c.code);
  const chEndSaw = c => { if (chU && chEndNew(c)) store.set('pg.chEnd', { u: chU.id, L: [...chEndGot(), c.code].slice(-40) }); };
  const chEndS = c => { const L = c.pay.filter(q => q.from === c.me || q.to === c.me), out = c.people[c.me].net < 0, sum = CHS.rm(L.reduce((a, q) => a + q.sen, 0)), who = L.length === 1 ? c.people[out ? L[0].to : L[0].from].name : L.length + ' 个人'; return !L.length ? (c.pay.length ? '你不用给，也不用收' : '不用给，大家都拿回自己的') : out ? `你要给${who} ${sum}` : `${who}要给你 ${sum}`; }; // 数字全部是服务器算好的
  const chItem = c => { // 列表里的一条
    const ph = chPhase(c), p = c.people[c.me], v = chNow(c), n = c.people.length;
    const [s, e] = c.watch ? [ph === 'end' ? `${esc(c.people[c.owner].name)} 开的，结束了` : `${esc(c.people[c.owner].name)} 开的，第 ${c.day}/${c.days} 天`, ph === 'live' ? `${chDone(c)}/${n}<br>今天做到` : ''] : ph === 'open' ? [`${n} 个人，${c.people.every(x => x.ok) ? '等开始' : '等大家同意'}`, p.ok ? '' : '看条件'] : ph === 'soon' ? [`${chDate(c.start)} 开始`, ''] : ph === 'live' ? [`第 ${c.day}/${c.days} 天，${n} 个人`, v >= c.target ? '<span class="ch-ok">做到了 ✓</span>' : `还差<br>${chLeft(c, v)}`] : c.over < c.days ? ['结束了，正在算最后一天', ''] : [c.final ? '结束了' : '结束了，等确认', p.net ? `<span class="${p.net < 0 ? 'ch-bad' : 'ch-ok'}">${p.net < 0 ? '少拿' : '多拿'}<br>${CHS.rm(Math.abs(p.net))}</span>` : '拿回<br>全部'];
    return `<button class="gl ch-it" data-chc="${c.code}"><span class="tx"><b>${chGoal(c)}</b><small>${s}</small><span class="ch-avs">${c.people.slice(0, 5).map((x, i) => chAv(c, i, 'sm')).join('')}${n > 5 ? `<em>+${n - 5}</em>` : ''}</span></span><em>${e}</em></button>`; };

  // ── 挑战的第一页 ──
  const chPickHero = L => { const rk = c => { const ph = chPhase(c); return ph === 'live' ? (chNow(c) < c.target ? 0 : 1) : ph === 'open' ? (c.people[c.me].ok ? 3 : 2) : ph === 'soon' ? 4 : 9; }, S2 = L.slice().sort((a, b) => rk(a) - rk(b)); return S2.length && rk(S2[0]) < 9 ? S2[0] : null; };
  async function chList() {
    if (CH_ON.sport) sp.side = 'ch';
    chWait('', 1); const at = chSeq; await chFlushSay(); let r = await chApi('ch_list'); if (at !== chSeq) return;
    if (r.auth) return chNeed(chList); if (r.data && !r.data.name) { if (await chNeedName()) r = await chApi('ch_list'); if (at !== chSeq) return; }
    if (r.err) return chBad(r, chList);
    const pub = await chApi('ch_public'); if (at !== chSeq) return; chNm = r.data.name || '';
    if (chNm && ((r.data.ch || null) !== (me.ch || null) || (r.data.cv ?? null) !== (Number.isInteger(me.cv) ? me.cv : null))) { if (chAu() === CHA || !r.data.ch || AUTH.facing()) chApi('ch_name', chNmArg(chNm)); else AUTH.fresh(); } // 换了人物：朋友那边也换。不是在这支手机换的 = 别的手机换了，跟着换，不可以把旧的写回去
    chDraw({ list: r.data.list || [], pub: pub.data || [] });
  }
  function chDraw(D) {
    let at, shown = ''; const draw = keep => {
      shown = JSON.stringify(D); const L = D.list, h = chPickHero(L), live = h && chPhase(h) === 'live', rd = L.filter(c => c !== h && chReady(c)), rest = L.filter(c => c !== h && !rd.includes(c)), on = rest.filter(c => chPhase(c) !== 'end'), old = rest.filter(c => chPhase(c) === 'end'), ed = old.filter(chEndNew); chTdSet(L);
      const own = chAu() === CHA ? `<button class="ch-link" id="chMe">${esc(chNm)}，改名字或登出</button>` : '';
      at = chShow(`${chTop('挑战', '<button class="gl-btn sm soft" id="chNew">开一个挑战</button>', 1)}${rd.map(c => `<section class="gl ch-card ch-note" role="status"><h2>${chReadyT(c)}</h2><p class="ch-mu">${chReadyS(c)}</p><button class="gl-btn ye ch-w" data-chc="${c.code}">去开始</button></section>`).join('')}${ed.map(c => `<section class="gl ch-card ch-note" role="status"><h2>挑战结束了</h2><p class="ch-mu">${chGoal(c)}，${c.days} 天</p><p class="ch-you">${esc(chEndS(c))}</p><button class="gl-btn ye ch-w" data-chc="${c.code}">看结果</button></section>`).join('')}${chPend()}
        ${h ? chHero(h) : `<section class="ch-hero"><div class="tp"><div class="l"><span>${L.length ? '现在没有挑战' : '第一个挑战'}</span><div class="n s"><b>跟朋友<br>一起做</b></div></div><canvas class="ch-me" data-an="wave"></canvas></div><p class="ch-sl">每人放一点钱，每天做到就拿回。没做的那天，分给有做的人。</p><button class="gl-btn ye ch-w" id="chNew2">开一个挑战</button></section>${L.length ? '' : `<section class="gl ch-card ch-steps"><div class="ch-hd"><h2>怎么玩</h2></div><ul class="ch-rules"><li><i>1</i><span>选 <b>${chNames('</b>、<b>')}</b>，定每天做多少、几天</span></li><li><i>2</i><span>把链接发给朋友，大家同意了才开始</span></li><li><i>3</i><span>每天用手机数。这里看得到<b>谁做了、谁还没做</b></span></li></ul></section>`}`}
        ${live ? `${chCurve(h)}<section class="gl ch-card"><div class="ch-hd"><h2>今天 ${chDone(h)}/${h.people.length} 个人做到</h2><small>第 ${h.day}/${h.days} 天</small></div>${chWhos(h)}${chRows(h)}<p class="ch-mu">右边是到昨天为止多拿或少拿的。</p><button class="ch-more" data-chc="${h.code}">看每一天</button></section>` : ''}
        ${on.length ? `<div class="gl-h2">${h ? '我的其他挑战' : '我的挑战'}</div>${on.map(chItem).join('')}` : ''}
        ${D.pub.length ? `<div class="gl-h2">看别人的挑战<small>${D.pub.length} 个</small></div>${D.pub.map(chItem).join('')}` : ''}
        ${old.length ? `<div class="gl-h2">结束了的</div>${old.map(chItem).join('')}` : ''}${chCash()}${own}`, 'me', keep); bind(h); again();
    };
    const again = () => { clearTimeout(chTm); const my = at; chTm = setTimeout(async () => { if (my !== chSeq || !$('.ch')) return; if (!chSee() || $('.ch-full,.ch-sb')) return again(); const r = await chApi('ch_list'), p = await chApi('ch_public'); if (my !== chSeq) return; if (r.data && !$('.ch-full,.ch-sb')) { D = { list: r.data.list || [], pub: p.data || D.pub }; if (JSON.stringify(D) !== shown) return shCalm('ch', () => { if (my !== chSeq) return; $('.ch-full,.ch-sb') ? again() : draw(1); }); } again(); }, window.__chPoll || 20000); };
    const put = c => { D.list = D.list.map(x => (x.code === c.code ? c : x)); draw(1); };
    const bind = h => {
      chPendBind(); chTap('chBk', chLeave); chTap('chNew', () => chForm()); chTap('chNew2', () => chForm()); $$('.ch [data-chc]').forEach(b => (b.onclick = () => { sfx.tap(); chDetail(b.dataset.chc); }));
      if (h) { chCvBind(h); chTap('chDoit', () => chWork(h, put)); chTap('chOther', () => chClaim(h, put)); chTap('chSelf', () => spForm(h.kind, h, put)); }
      chTap('chMe', () => { const off = chRename('', chList, '<button class="ch-link" id="chLo">登出</button>'); $('#chLo').onclick = async () => { off(); if ((await chAu().logout()) === false) return; chU = null; chTdSet([]); chIn === 'box' ? CHAL.mount(chBox) : chLeave(); }; });
    };
    draw();
  }

  // ── 开挑战 / 改条件 ──
  const CH_VIS = { all: '大家看得到', in: '只有参加的人' };
  const chRules = c => { const s = CHS.share(c.amount, c.days, c.days); return `<ul class="ch-rules"><li><i>✅</i><span>每天做到，那天的 <b>${CHS.rm(s)}</b> 是你的</span></li><li><i>❌</i><span>没做到，那天的 ${CHS.rm(s)} <b>分给有做到的人</b></span></li><li><i>🤷</i><span>那天没有人做到，大家都拿回</span></li><li><i>${CH_K[c.kind].cam ? '📷' : '📍'}</i><span>${c.kind === 'plank' ? '手机镜头帮你算秒，身体直才算，几次加起来也可以' : CH_K[c.kind].cam ? '手机镜头帮你数，几次加起来也可以' : CH_ON.sport ? '手机 GPS 帮你量' : 'GPS 量；用别的 app 跑，要朋友确认'}</span></li>${CH_ON.sport ? `<li><i>✍️</i><span>${CH_K[c.kind].cam ? '没有 camera 可以自己填' : '不用 GPS 也可以自己填'}，马上算。参加的人看得到哪天是自己填的</span></li>` : ''}<li><i>🌙</i><span>马来西亚时间半夜 12 点前要做完</span></li><li><i>${c.vis === 'all' ? '👀' : '🔒'}</i><span>${c.vis === 'all' ? '<b>大家看得到</b>你们的进度和曲线，看不到镜头画面和多少钱' : '<b>只有参加的人</b>看得到'}</span></li><li><i>🙏</i><span>${c.kind === 'plank' ? '秒数是手机算的' : CH_K[c.kind].cam ? '次数是手机数的' : '公里是手机量的'}，跟信得过的朋友玩</span></li></ul>`; };
  const chLate = () => new Date(chNowT() + 8 * 36e5).getUTCHours() >= 18; // 晚上 6 点后不能今天开始（跟服务器一样）
  function chForm(c, like) { // c = 改这个的条件；like = 照别人的开一个
    let lost = null, had = null, day = chToday(), lt = chLate(), min = chToday(lt ? 1 : 0), rel = !c; const o = c || like; // rel = 日期是按「今天 / 明天」来的（过了半夜要跟着变）
    const F = { kind: 'push', target: 100, days: 7, start: chToday(1), amount: 1000, vis: 'all' }, own = {}; if (o) Object.assign(F, { kind: o.kind, target: o.target, days: o.days }); if (c) Object.assign(F, { start: c.start < min ? min : c.start, amount: c.amount, vis: c.vis });
    const kinds = chKinds(); if (!kinds.includes(F.kind)) kinds.push(F.kind); /* 照别人的开 */ const D = [7, 14, 30], A = [500, 1000, 2000, 5000];
    const seg = (k, L, f) => `<div class="ch-seg">${L.map(v => `<button data-ch="${k}:${v}" class="${!own[k] && F[k] === v ? 'on' : ''}">${f(v)}</button>`).join('')}<button data-cho="${k}" class="${own[k] || !L.includes(F[k]) ? 'on' : ''}">自己定</button></div>${own[k] || !L.includes(F[k]) ? `<div class="ch-num"><input id="chI_${k}" type="text" inputmode="${k === 'target' && F.kind === 'run' ? 'decimal' : 'numeric'}" value="${k === 'amount' ? F[k] / 100 : k === 'target' && F.kind === 'run' ? F[k] / 1000 : F[k]}"><span>${k === 'amount' ? 'RM' : k === 'days' ? '天' : CH_K[F.kind].u}</span></div>` : ''}`;
    const sum = () => `每人 <b>${CHS.rm(F.amount)}</b>，做 ${F.days} 天。少做一天，少拿回 <b>${CHS.rm(CHS.share(F.amount, F.days, F.days))}</b>。`;
    const stB = () => `${[[chToday(), '今天'], [chToday(1), '明天']].slice(lt ? 1 : 0).map(([v, t]) => `<button data-ch="start:${v}" class="${!own.start && F.start === v ? 'on' : ''}">${t}</button>`).join('')}<button data-cho="start" class="${own.start || F.start > chToday(1) ? 'on' : ''}">选日期</button>`;
    const roll = () => { // 这一页开着过了半夜 / 晚上 6 点：今天、明天换成新的。只换那一排，正在打的字不动。回：选的那天还可以用吗
      const d = chToday(), l = chLate(), w = F.start; if (d === day && l === lt) return true; if (d !== day && rel && !own.start) F.start = chToday(w === day ? 0 : 1); day = d; lt = l; min = chToday(lt ? 1 : 0); const ok = !w || F.start >= min; if (!ok) F.start = min;
      const i = $('#chI_start'), e = $('#chSt'); if (i) { i.min = min; i.max = chToday(60); if (F.start !== w) i.value = F.start; } if (e) { e.innerHTML = stB(); tap(s => e.querySelectorAll(s)); } return ok;
    };
    const tap = all => {
      all('[data-ch]').forEach(b => (b.onclick = () => { sfx.tap(); const [k, v] = b.dataset.ch.split(':'); own[k] = 0; if (k === 'start') rel = true; F[k] = /^(kind|start|vis)$/.test(k) ? v : +v; if (k === 'kind') { F.target = CH_K[v].D; own.target = 0; } draw(1); }));
      all('[data-cho]').forEach(b => (b.onclick = () => { sfx.tap(); own[b.dataset.cho] = 1; draw(1); const i = $('#chI_' + b.dataset.cho); if (i) { i.focus(); if (i.select) i.select(); } }));
    };
    const draw = keep => {
      roll(); const at = chShow(`${chTop(c ? '改条件' : '开一个挑战')}
        <section class="gl ch-card"><label>做什么</label><div class="ch-kind n${kinds.length}">${kinds.map(k => `<button data-ch="kind:${k}" class="${F.kind === k ? 'on' : ''}" aria-pressed="${F.kind === k}">${chIco(k)}<b>${CH_K[k].n}</b><small>${CH_K[k].how}</small></button>`).join('')}</div>
          <label>每天多少${F.kind === 'plank' ? '' : `（${CH_K[F.kind].u}）`}</label>${seg('target', CH_K[F.kind].T, v => chAmt(F.kind, v))}
          <label>几天</label>${seg('days', D, v => v)}
          <label>哪一天开始</label><div class="ch-seg" id="chSt">${stB()}</div>${own.start || F.start > chToday(1) ? `<input id="chI_start" type="date" min="${min}" max="${chToday(60)}" value="${F.start}" style="margin-top:8px">` : ''}
          <label>每人放多少（RM）</label>${seg('amount', A, v => v / 100)}
          <label>谁看得到</label><div class="ch-seg">${Object.entries(CH_VIS).map(([k, t]) => `<button data-ch="vis:${k}" class="${F.vis === k ? 'on' : ''}">${t}</button>`).join('')}</div><p class="ch-mu">${F.vis === 'all' ? '朋友看得到进度和曲线，看不到镜头画面和多少钱。' : '别人看不到这个挑战。'}</p>
        </section>
        <p class="ch-sum" id="chSum">${sum()}</p>
        <p class="ch-err" id="chErr"></p><button class="gl-btn ye ch-w" id="chMk">${c ? '改好，叫大家再同意' : '开好，叫朋友来'}</button>${chCash()}`, undefined, keep);
      chTap('chBk', () => (c ? chDetail(c.code) : chList()));
      tap($$); const again = () => { clearTimeout(chTm); chTm = setTimeout(() => { if (at !== chSeq || !$('#chMk')) return; roll(); again(); }, 20000); if (!chSy) chSync().then(() => { if (at === chSeq && $('#chMk')) roll(); }); /* 手机的时间刚调过：马上对一次 */ }; again();
      ['target', 'days', 'amount', 'start'].forEach(k => { const i = $('#chI_' + k); if (i) i.oninput = () => { if (k === 'start') { F.start = i.value; return; } const v = chRead(i.value, k === 'days' || (k === 'target' && F.kind !== 'run')); F[k] = !(v > 0) ? 0 : k === 'amount' ? Math.round(v * 100) : k === 'target' && F.kind === 'run' ? Math.round(v * 100) * 10 : Math.round(v); if (F.days > 0 && F.amount > 0) $('#chSum').innerHTML = sum(); }; });
      chTap('chMk', b => chBusy(b, async () => { chErr(''); if (!chSy) await chSync(); if (!roll()) return chErr(`开始日期换成 ${chDate(F.start)}，没问题就再按一次`); const a = { p_kind: F.kind, p_target: F.target, p_days: F.days, p_start: F.start || null, p_amount: F.amount, p_vis: F.vis }; let e = c || had; if (lost && !e) { /* 上一次可能已经开好了，只是回条没有到：先找，找到就用那一个，不多开 */ const l = await chApi('ch_list'); if (l.err) return chErr(l.err); e = (l.data.list || []).find(x => x.state === 'open' && x.me === x.owner && x.people.length === 1 && x.kind === lost.p_kind && x.target === lost.p_target && x.days === lost.p_days && x.amount === lost.p_amount && x.vis === lost.p_vis && (!lost.p_start || x.start === lost.p_start)); had = e; if (e && JSON.stringify(a) === JSON.stringify(lost)) { sfx.ok(); return chDetail(e.code, e); } } const r = await chApi(e ? 'ch_edit' : 'ch_create', e ? { p_code: e.code, ...a } : a); if (r.err) { if (!e) lost = r.net ? a : null; return chErr(r.err); } sfx.ok(); chDetail(r.data.code, r.data); }));
    }; draw();
  }

  // ── 一个挑战 ──
  async function chDetail(cd, data) {
    let at, shown = '', was = '', late = '', ver = 0, rdy = null, top = 0; // top = 1：跳回最上面（那一句在最上面）
    if (!data) {
      chWait(); at = chSeq; await chFlushSay(); let r = await chApi('ch_get', { p_code: cd }); if (r.err === '先写你的名字' && (await chNeedName())) r = await chApi('ch_get', { p_code: cd }); if (at !== chSeq) return;
      if (r.auth) return chNeed(() => chDetail(cd), cd); if (r.err) return chBad(r, () => chDetail(cd), cd); data = r.data;
    }
    const draw = c => { shown = JSON.stringify(c); const ph = chPhase(c), rd = chReady(c), first = !at || !$('.ch-body') || ph !== was || top || (rd && rdy === false); if (rd && rdy === false) sfx.ok(); was = ph; rdy = rd; top = 0; if (ver && c.v !== ver && ph === 'open' && c.me !== c.owner) fx.toast('条件改了，看清楚再同意', 5000); ver = c.v; if (ph === 'end') chEndSaw(c); chTdOne(c); at = chShow(`${chTop(c.watch ? `${esc(c.people[c.owner].name)} 的挑战` : ph === 'end' ? '结果' : ph === 'open' ? '看条件' : ph === 'soon' ? '快开始了' : '今天')}<div class="ch-body">${c.watch ? chWatchHTML(c, ph) : ph === 'open' ? chOpenHTML(c, late === c.today || chLate()) : ph === 'end' ? chEndHTML(c) : chLiveHTML(c, ph)}</div>`, c.code, !first); bind(c); again(); };
    const again = () => { clearTimeout(chTm); const my = at; chTm = setTimeout(async () => { if (my !== chSeq || !$('.ch-body')) return; if (!chSee() || $('.ch-full,.ch-sb')) return again(); const r = await chApi('ch_get', { p_code: cd }); if (my !== chSeq) return; if ($('.ch-full,.ch-sb')) return again(); if (r.data && JSON.stringify(r.data) !== shown) shCalm('ch', () => { if (my === chSeq) $('.ch-full,.ch-sb') ? again() : draw(r.data); }); else if (r.err && !r.net && !r.srv && !r.auth) chBad(r, () => chDetail(cd), cd); /* 开的人取消了：讲出来，不要一直停在「等大家同意」 */ else again(); }, window.__chPoll || 8000); };
    const act = (fn, a) => async b => chBusy(b, async () => { const r = await chApi(fn, typeof a === 'function' ? a() : a); if (r.err) { fx.toast(r.err); sfx.err(); if (/改了|已经/.test(r.err)) { const g = await chApi('ch_get', { p_code: cd }); if (g.data) draw(g.data); } return null; } sfx.ok(); if (r.data && r.data.people) draw(r.data); return r.data || true; });
    const bind = c => {
      chPendBind(); chTap('chBk', chList); chCvBind(c); chTap('chLike', () => chForm(null, c));
      chTap('chShare', () => { const l = chUrl(c.code), ok = () => fx.toast('链接复制了，发给朋友'); if (navigator.clipboard) navigator.clipboard.writeText(l).then(ok, () => fx.toast(l)); else fx.toast(l); });
      const yes = b => chBusy(b, async () => { const r = await chApi('ch_join', { p_code: c.code, p_v: c.v, p_amount: c.amount }); if (r.data) { sfx.ok(); top = 1; draw(r.data); return; } sfx.err(); if (/先改名字/.test(r.err)) { chRename('这里已经有人叫这个名字，换一个，朋友才分得出。', () => { const e = $('#chYes'); if (e) yes(e); }); return; } fx.toast(r.err); if (/改了|已经/.test(r.err)) { const g = await chApi('ch_get', { p_code: cd }); if (g.data) draw(g.data); } }); chTap('chYes', yes);
      chTap('chStart', b => chBusy(b, async () => { const r = await chApi('ch_start', { p_code: c.code }); if (r.data) { sfx.ok(); draw(r.data); return; } sfx.err(); fx.toast(r.err); if (/明天开始/.test(r.err)) { late = c.today; draw(c); } }));
      chTap('chTmr', act('ch_edit', () => ({ p_code: c.code, p_kind: c.kind, p_target: c.target, p_days: c.days, p_start: chToday(1), p_amount: c.amount, p_vis: c.vis }))); chTap('chEdit', () => chForm(c));
      chTap('chOut', async b => { if ((await chSure('不参加这个挑战了？', '还没开始，退出不用给钱。', '不参加了', '留下来')) && (await act('ch_out', { p_code: c.code })(b))) chList(); }); chTap('chVoid', async b => { if (await chSure('取消这个挑战？', c.people.length > 1 ? '大家都会看不到它，不用给钱。' : '取消了就没有了，要再开一个。', '取消挑战', '留着')) { const r = await chBusy(b, () => chApi('ch_cancel', { p_code: c.code })); if (r && r.err) { fx.toast(r.err); sfx.err(); if (/已经/.test(r.err)) { const g = await chApi('ch_get', { p_code: cd }); if (g.data) draw(g.data); } } else chList(); } });
      $$('[data-chx]').forEach(b => (b.onclick = async () => { const p = c.people.find(x => x.seat === +b.dataset.chx); if (p && (await chSure(`请 ${esc(p.name)} 出去？`, '出去后不能再加入这个挑战。', '请他出去', '留着'))) act('ch_out', { p_code: c.code, p_seat: p.seat })(b); }));
      $$('[data-chf]').forEach(b => (b.onclick = async () => { const q = c.claims.find(x => x.id === b.dataset.chf); if (q && (await chSure(`${esc(c.people[q.who].name)} 真的跑了 ${chKm(q.value)} 公里？`, '先看过截图。确认后不能改。', '看过了，确认', '还没看'))) act('ch_confirm', { p_id: q.id })(b); }));
      chTap('chDoit', () => chWork(c, draw)); chTap('chOther', () => chClaim(c, draw)); chTap('chSelf', () => spForm(c.kind, c, draw));
    };
    draw(data);
  }
  const chTri = L => `<div class="ch-tri">${L.map(([a, b, x]) => `<div><small>${a}</small><b class="${x || ''}">${b}</b></div>`).join('')}</div>`;
  const chWaBtn = (t, s) => `<a class="gl-btn ch-w ch-wa" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">${s}</a>`;
  function chOpenHTML(c, lt) { // 等大家同意。lt = 今天太晚，不能今天开始
    const own = c.me === c.owner, my = c.people[c.me], mine = !!(my && my.ok), wait = c.people.filter(p => !p.ok), late = c.start < c.today, eve = lt && c.start === c.today, wa = `一起挑战：${chGoal(c)}，${c.days} 天，每人 ${CHS.rm(c.amount)}。没做的那天分给有做的人。现在不用付钱，做完朋友自己结。点进来看条件：${chUrl(c.code)}`;
    const all = chReady(c), by = esc(c.people[c.owner].name), names = wait.map(p => esc(p.name)).join('、');
    const send = mine ? `${chWaBtn(wa, '发 WhatsApp 叫朋友')}<button class="gl-btn soft ch-w" id="chShare">复制链接</button>` : '', solo = own && mine && c.people.length < 2 && !late && !eve; // solo：刚开好，只有自己
    const go = !own ? '' : eve || (late && all) ? `<button class="gl-btn ye ch-w" id="chTmr">改成明天开始</button><p class="ch-mu c">${late ? '开始日期过了。' : '晚上 6 点后不能今天开始，不然有人来不及做。'}改了大家要再同意。</p>` : `<button class="gl-btn ye ch-w" id="chStart" ${c.people.length < 2 || wait.length || late ? 'disabled' : ''}>开始挑战</button><p class="ch-mu c">${late ? '开始日期过了，先改条件里的日期。' : c.people.length < 2 ? '最少要 2 个人才能开始。' : wait.length ? `等 ${names} 同意。` : '大家都同意了。开始后条件不能再改。'}</p>`;
    const note = all ? `<section class="gl ch-card ch-note" role="status"><h2>${chReadyT(c)}</h2>${go}</section>` : mine && !own ? `<section class="gl ch-card ch-note" role="status"><h2>${wait.length ? '加入了，等大家同意' : '加入了，大家都同意了'}</h2><p class="ch-mu">${late ? `开始日期过了，叫 ${by} 改日期。` : wait.length ? `还没同意：${names}` : `等 ${by} 按开始。`}</p></section>` : solo ? `<section class="gl ch-card ch-note" role="status"><h2>开好了，叫朋友来</h2>${send}</section>` : ''; // 下一步是什么，放最上面
    const two = '<div class="ch-two"><button class="gl-btn soft" id="chEdit">改条件</button><button class="gl-btn soft" id="chVoid">取消挑战</button></div>', out = '<button class="ch-link" id="chOut">不参加了</button>';
    return `${note}<section class="gl ch-card ch-deal"><h2>${chGoal(c)}</h2><p class="ch-mu">${by} 开的挑战</p>${chTri([['做几天', c.days + ' 天'], ['开始', chDate(c.start)], ['每人放', CHS.rm(c.amount), 'pr']])}${chRules(c)}</section>
      ${mine ? '' : `<div class="gl ch-yes"><button class="gl-btn ye ch-w" id="chYes">我同意，放 ${CHS.rm(c.amount)}</button><p class="ch-mu c">现在不用付钱。${my ? '条件改过了，要再同意一次。' : '开始后不能改，也不能退出。'}</p></div>${my ? out : ''}`}
      <section class="gl ch-card"><div class="ch-hd"><h2>谁参加</h2><small>${c.people.length} 个人</small></div>${c.people.map((p, i) => `<div class="ch-p">${chAv(c, i)}<span class="nm"><b>${esc(p.name)}${i === c.me ? '<em>你</em>' : ''}</b><small class="${p.ok ? 'ch-ok' : ''}">${p.ok ? '同意了 ✓' : '还没同意'}</small></span>${own && i !== c.me ? `<button class="ch-ib" data-chx="${p.seat}" aria-label="请出去">×</button>` : ''}</div>`).join('')}</section>
      ${all ? '' : go}
      ${solo ? '' : send}${own ? two : mine ? out : ''}${chCash()}`;
  }
  const chClaims = c => { const L = c.claims.filter(q => q.open); return L.length ? `<section class="gl ch-card"><div class="ch-hd"><h2>用别的 app 跑的</h2><small>要朋友确认</small></div>${L.map(q => `<div class="ch-p">${chAv(c, q.who)}<span class="nm"><b>${chKm(q.value)} 公里，${chMin(q.secs)}</b><small>${esc(c.people[q.who].name)}，第 ${q.d} 天${q.note ? '，' + esc(q.note) : ''}</small></span>${q.who === c.me ? '<span class="rt ch-wt">等朋友确认</span>' : `<button class="gl-btn sm" data-chf="${q.id}">确认</button>`}</div>`).join('')}<p class="ch-mu">先看过对方的截图，再按确认。算在送出的那一天。隔天半夜 12 点前要确认。</p></section>` : ''; };
  function chLiveHTML(c, ph) { // 开始了：今天
    const p = c.people[c.me], back = p.amount + p.net;
    return `${chPend()}${chHero(c)}<section class="gl ch-card">${chTri([['第几天', ph === 'live' ? `${c.day} / ${c.days}` : `共 ${c.days} 天`], ['连续', chStreak(c, p) + ' 天'], ['现在可拿回', CHS.rm(back), p.net < 0 ? 'ch-bad' : 'ch-ok']])}</section>${chClaims(c)}${ph === 'live' ? chCurve(c) : ''}
      <section class="gl ch-card"><div class="ch-hd"><h2>${ph === 'live' ? `今天 ${chDone(c)}/${c.people.length} 个人做到` : '谁参加'}</h2></div>${chRows(c, 1)}${ph === 'live' ? '<p class="ch-mu">右边是到昨天为止多拿或少拿的。</p>' : ''}</section>${chCash()}`;
  }
  function chWatchHTML(c, ph) { // 看别人的：进度和曲线。没有钱、没有镜头画面（服务器也不会送来）
    return `<section class="gl ch-card ch-deal"><h2>${chGoal(c)}</h2><p class="ch-mu">你在看，没有参加</p>${chTri([['第几天', ph === 'end' ? '结束了' : ph === 'soon' ? chDate(c.start) + '开始' : `${c.day} / ${c.days}`], ['几个人', c.people.length], ['今天做到', ph === 'live' ? `${chDone(c)} 个` : '–']])}</section>
      ${ph === 'soon' ? '' : chCurve(c)}<section class="gl ch-card"><div class="ch-hd"><h2>每个人</h2></div>${chRows(c, 1)}</section><button class="gl-btn ye ch-w" id="chLike">我也开一个这样的</button>`;
  }
  function chEndHTML(c) { // 结束：谁给谁
    if (c.over < c.days) return `${chPend()}${chEmp('正在算最后一天', '半夜后等 10 分钟，让最后一刻做完的人送到。12 点 10 分再来看，谁给谁会在这里。')}${chCurve(c)}${chCash()}`; // 这时候的数字还没算最后一天，给了会错
    const p = c.people[c.me], days = x => x.vals.filter(v => v >= c.target).length, nm = i => { const n = i === c.me ? '你' : c.people[i].name; return `<span class="w ${[...n].reduce((a, x) => a + (x < 'Ā' ? 0.6 : 1), 0) < 4.6 ? 's' : ''}">${chAv(c, i, 'sm')}<b>${esc(n)}</b></span>`; } /* s：短名字不缩，长的才换行 */, L = c.people.map((x, i) => [x, i]).sort((a, b) => b[0].net - a[0].net || a[1] - b[1]);
    const wa = `挑战结束：${chGoal(c)}，${c.days} 天\n${L.map(([x]) => `${x.name}：做到 ${days(x)} 天，拿回 ${CHS.rm(x.amount + x.net)}`).join('\n')}\n${c.pay.length ? c.pay.map(q => `${c.people[q.from].name} 给 ${c.people[q.to].name} ${CHS.rm(q.sen)}`).join('\n') + '\n钱不经过 app，朋友自己转。' : '没有人要给钱'}`, mp = c.pay.filter(q => q.from === c.me || q.to === c.me), say = mp.length ? `${p.net < 0 ? '你要给' : '你会收到'} ${mp.map(q => `${esc(c.people[p.net < 0 ? q.to : q.from].name)}${p.net < 0 ? '' : ' 给的'} <b>${CHS.rm(q.sen)}</b>`).join('、')}` : c.pay.length ? '你不用给，也不用收。' : '';
    return `${c.final ? '' : '<p class="ch-sum">还有跑步等朋友确认，数字可能会变。</p>'}<section class="ch-hero ${p.net >= 0 ? 'ok' : ''}"><div class="tp"><div class="l"><span>你放 ${CHS.rm(p.amount)}，拿回</span><div class="n s"><b>${CHS.rm(p.amount + p.net)}</b></div><p>${p.net > 0 ? '多拿 ' + CHS.rm(p.net) : p.net < 0 ? '少拿 ' + CHS.rm(-p.net) : '刚好拿回全部'}<br>${c.days} 天做到 ${days(p)} 天</p></div><canvas class="ch-me" data-an="${p.net >= 0 ? 'cheer' : 'wave'}"></canvas></div></section>
      ${chClaims(c)}<section class="gl ch-card"><div class="ch-hd"><h2>谁给谁</h2></div>${say ? `<p class="ch-you">${say}</p>` : ''}${c.pay.length ? c.pay.map(q => `<div class="ch-pay">${nm(q.from)}<i>给</i>${nm(q.to)}<strong>${CHS.rm(q.sen)}</strong></div>`).join('') : '<p class="ch-mu">不用给，大家都拿回自己的。</p>'}</section>
      ${chCash('钱不经过 app，一开始也没有人付过。照上面的转一次就好。')}${chCurve(c)}
      <section class="gl ch-card"><div class="ch-hd"><h2>每个人</h2></div>${L.map(([x, i]) => `<div class="ch-p">${chAv(c, i)}<span class="nm"><b>${esc(x.name)}${i === c.me ? '<em>你</em>' : ''}</b><small>做到 ${days(x)} 天，拿回 ${CHS.rm(x.amount + x.net)}</small>${chDots(c, x)}${spSelf(c, x)}</span><span class="rt ${x.net < 0 ? 'ch-bad' : x.net ? 'ch-ok' : ''}">${CHS.rm(x.net, 1)}</span></div>`).join('')}</section>
      ${chWaBtn(wa, '发结果到 WhatsApp')}`;
  }

  // 开始做 → 镜头 / 跑步画面 → 存
  // 半夜前最后一下：服务器用「它收到开始的时间 + 做了几秒」算哪一天。手机的钟慢一秒，或者秒数往上取，就会过了 12 点，整份变成今天的，昨天当作没做（会输钱）。
  // 所以离半夜不到 1 分钟的，少报几秒，让它一定落在手机写的那一天；最少要报 chMinS，不然服务器会说太快（跟 ch_save、sp_save 的上限一样）
  const CH_MID = 60, chMid = () => (864e5 - (chNowT() + 288e5) % 864e5) / 1000, chMinS = (k, v) => (k === 'run' ? Math.ceil(v / 6.5) : k === 'plank' ? v - 2 : Math.ceil(v / 2));
  let chWk = 0;
  async function chWork(c, draw) {
    if (chWk || $('.ch-full')) return; chWk = 1; try { await chWork1(c, draw); } finally { chWk = 0; } // 连按两下不会开两个镜头
  }
  async function chWork1(c, draw) {
    const w = await chFlushSay(); if (w.net && !w.srv) { fx.toast(w.auth ? chNetT(w) : '网络不通，刚才那次还没送出去。等一下再开始'); return; }
    if (c.today !== chToday() && !c.free) { const g = await chGone(chApi('ch_get', { p_code: c.code })); if (g.gone) return; if (g.data) { c = g.data; draw(c); if (chPhase(c) !== 'live') return; } } // 画面放着过了半夜：先换成今天的
    let id = chId(), day = chToday(), off = 0, s0 = 0, pv = 0, ps = 0, pt = 0, wait = 0, late = 0, cut = 0, on = 0, fin = 0, mid = 99, ui = null, aw = 0, tell = 0, tb = c.free ? 0 : c.people[c.me].vals[c.day - 1] || 0, /* aw：现在这一份是切走才分开的，不是过半夜；tell：回来要讲一次没有网络；tb：这一份以前，今天已经有多少 */ free = chHold(id); // off / s0 = 今天这一份从第几下、第几秒开始算
    const o = { goal: c.target, base: c.free ? 0 : c.people[c.me].vals[c.day - 1] || 0 }, first = () => c.free ? chApi('sp_begin', { p_id: id, p_kind: c.kind }) : chApi('ch_begin', { p_code: c.code, p_id: id });
    // 半夜那一下没有网络：服务器从连得到那一刻才开始算时间，前面做的比它看到的时间多，全部送会说「太快了 / 秒数不对」整份不收。所以最多送它会收的（跟 ch_save、sp_save 的上限一样）
    const most = s => (c.kind === 'run' ? Math.floor(s * 6.5) : c.kind === 'plank' ? Math.floor(s) + 1 : Math.floor(s) * 2);
    const put = () => { if (!(pv > off) || wait || late) return; const s = Math.max(1, ps - s0), m = off ? most(s) : 1e9, v = Math.min(pv - off, m); cut = pv - off > m ? v : 0; chDraft.set({ id, code: c.code, k: c.kind, v, s: mid < CH_MID ? Math.min(s, Math.max(1, chMinS(c.kind, v), Math.floor(s - CH_MID + mid))) : s, u: chU.id, ...(c.free ? { sp: 1 } : { b: tb, dy: day }), ...(chSv[id] == null ? {} : { sv: chSv[id] }) }); };
    const old = async () => { const hd = await chHeld(); for (const d of chDraft.mine()) if (d.id !== id && !hd.has(d.id)) { const r = await chSend(d); if (r.err) fx.toast(`半夜前的 ${d.tx || chVu(d.k, d.v)}没有算：${r.err}`, 7000); else if (r.lk) fx.toast(`半夜前的只存到 ${chVu(d.k, Math.round(d.v) - r.lk)}，后面的 ${chVu(d.k, r.lk)}没有存到`, 7000); if (r.net && !r.srv) return; } }; // 半夜前那一份：有网络就马上送，不要等做完（服务器只等 10 分钟）
    const next = async s => { // 过了半夜：后面的另外开一份算今天。没网络就下一下再试
      wait = 1; const r = await first(); wait = 0; if (r.data) { s0 = Math.max(s, ps + (performance.now() - pt) / 1000 - 3); /* 3 不可以改大：服务器只让 5 秒，前后进位最多多报 1 秒，「开始」去的路上又会少算一点。以前是 4，休息到过半夜、网络慢一下、做完马上按完成，就整份不收 */ late = 0; put(); return void (fin ? chFlushSay().then(chTdTell) /* 已经按了完成：半夜后那几下没有人会再送，现在就送 */ : old()); } /* 服务器从收到那一刻才开始算时间：半夜前后休息、锁屏、网络慢的那几秒不可以算进来，不然它会说「时间不对」，后面全部不见 */ if (r.net || r.srv || r.auth) { late = 1; if (fin && !aw) fx.toast('网络不通，半夜后做的没有存到', 7000); /* 过了半夜马上按完成，这时才知道没网络：要讲 */ return; }
      late = 2; if (ui) ui.finish(); fx.toast(`${aw ? '前面的存好了。后面做的' : '昨天的存好了。半夜后的'}没有算：${r.err}`, 6000);
    };
    // 晚上做到一半锁屏 / 切出去：可能过了半夜很久才回来，服务器只等 10 分钟，昨天做的就不算了（会输钱）。所以一离开就先把做到的送出去，回来后面的另外开一份。
    // 锁屏时回条常常收不到：不知道送到了没有，就先不分，回来再送一次同一份（服务器同一份只算一次），一定要知道送到了才开新的。
    let fly = null, dub = 0, got = null; const part = async () => {
      if (!on || fin || wait || late || !(pv > off) || !(dub || chMid() < (c.free ? 3600 : 21600))) return; const d = chDraft.mine().find(x => x.id === id), was = id; if (!d) return;
      dub = 1; const r = await chSend({ ...d }); if (id !== was) return; /* 回来已经过了半夜，另外开了一份 */ if (!r.data) { if (r.err) dub = 0; put(); return; }
      dub = 0; got = r.data; off += d.v - r.lk; /* 它没有算的，放进后面那一份 */ if (!c.free && got.today === day) tb = got.people[got.me].vals[got.day - 1] || 0; aw = 1; late = 1; free(); id = chId(); free = chHold(id); await next(ps); if (late === 1) tell = 1;
    }, away = () => { if (!fly && (document.hidden || dub)) fly = part().finally(() => (fly = null)); };
    o.begin = async () => { const e = (await first()).err || ''; if (!e) { on = 1; day = chToday(); /* 「开始」回来才知道真的几点 */ } return e; };
    o.keep = (v, s) => { // 每一下都先放手机
      chJump(1); if (chToday() > day) { const no = aw && late === 1 ? pv - off : 0; day = chToday(); off = pv; aw = dub = tell = tb = 0; o.base = -off; free(); id = chId(); free = chHold(id); old(); fx.toast(no > 0 ? `过半夜了，现在重新算今天。没有网络时做的 ${chVu(c.kind, no)}没有存到` : '过半夜了。前面的算昨天，现在重新算今天', no > 0 ? 7000 : 5000); next(ps); } else if (late === 1 && !wait) next(ps);
      pv = v; ps = s; pt = performance.now(); mid = chMid(); put(); if (dub) away(); /* 切走时送的那一份不知道到了没有：一有网络就问清楚，后面做的才会另外算 */ if (tell && !document.hidden) { tell = 0; if (late === 1) fx.toast('前面的存好了。现在没有网络，做的要等有网络才开始算', 6000); }
    };
    o.end = async () => {
      document.removeEventListener('visibilitychange', away); if (fly) await fly; free(); fin = 1; const nt = off && pv > off && late === 1 ? (aw ? `切走以后做的 ${chVu(c.kind, pv - off)}没有存到，前面的存好了` : '半夜后做的没有存到') : cut && !aw ? `半夜后没有网络的那一段算不到，今天只存到 ${chVu(c.kind, Math.floor(cut))}` : cut ? `没有网络的那一段算不到，${c.free ? '后面' : '切走以后'}只存到 ${chVu(c.kind, Math.floor(cut))}` : '';
      if (on && !pv) fx.toast('还没有数到，所以没有存', 3500);
      if (got && !chDraft.mine().length && !nt) { sfx.ok(); if (c.free) c.free(got); else { fx.toast('存好了'); draw(got); } return; } /* 离开的时候已经全部送好了 */
      if (!chDraft.mine().length) { if (got && !c.free) draw(got); /* 前面那一份送到了：画面要看得到 */ if (nt) fx.toast('网络不通，' + nt, 7000); return; }
      const b = Math.max(0, o.base), r = await chFlush(); if (r.data && c.free) c.free(r.data); else if (r.data) { const q = r.data, w = q.people[q.me].vals[q.day - 1] || 0; if (b < c.target && w >= c.target) { fx.confetti(60); sfx.big(); fx.toast('今天做到了！'); } else { sfx.ok(); fx.toast('存好了'); } draw(q); } else if (r.net) { fx.toast(chNetT(r), 4500); draw(c); } else if (r.err) { sfx.err(); fx.toast(r.err, 4500); }
      if (r.lk) fx.toast(`只存到 ${chVu(c.kind, Math.round(r.d.v) - r.lk)}，后面的 ${chVu(c.kind, r.lk)}没有存到`, 7000); else if (cut && aw && r.data && !c.free) fx.toast(`没有网络的那一段算不到，今天一共 ${chVu(c.kind, r.data.people[r.data.me].vals[r.data.day - 1] || 0)}`, 7000); else if (nt && (r.data || r.net)) fx.toast(r.auth ? `${chNetT(r)}。${nt}` : r.net ? `网络不通。前面的${chKeepT()}。${nt}` : nt, 7000); // 放最后：提示一次只有一句，先讲会被「存好了」盖掉
    };
    document.addEventListener('visibilitychange', away); o.k = c.kind; ui = (CH_K[c.kind].cam ? chCam : chRun)(o); if (c.free && $('.ch-full')) $('.ch-full').classList.add('sp-free'); // 随时记的没有目标：不画那一条
  }
  function chClaim(c, draw) { // 用别的 app 跑的
    const b = document.createElement('div'); b.className = 'sheetbg ch-sb'; b.innerHTML = `<div class="sheet ch-sheet"><div class="ch-hd"><h2>用别的 app 跑了</h2><button class="ch-ib" id="chCx" aria-label="关掉">×</button></div><p class="ch-mu">写今天跑的，算在今天（送出的那一天）。朋友看过你的截图、按确认，才算。</p>
      <div class="ch-two"><div><label for="chKm">几公里</label><input id="chKm" inputmode="decimal" placeholder="5.2"></div><div><label for="chMi">几分钟</label><input id="chMi" inputmode="numeric" placeholder="32"></div></div><label for="chAp">哪个 app</label><input id="chAp" maxlength="24" placeholder="Strava、手表…"><p class="ch-err" id="chErr2"></p><button class="gl-btn ch-w" id="chCs">送给朋友确认</button></div>`;
    document.body.appendChild(b); const off = () => b.remove(), id = chId(); b.onclick = e => { if (e.target === b) off(); }; b.querySelector('#chCx').onclick = off;
    b.querySelector('#chCs').onclick = e => chBusy(e.currentTarget, async () => { const n = i => chRead(b.querySelector(i).value), km = n('#chKm'), mi = n('#chMi'), er = b.querySelector('#chErr2'); if (!(km > 0) || !(mi > 0)) { er.textContent = '写几公里、几分钟'; return; } const r = await chApi('ch_claim', { p_code: c.code, p_id: id, p_value: Math.round(km * 1000), p_secs: Math.round(mi * 60), p_note: b.querySelector('#chAp').value }); if (r.err) { er.textContent = r.err; sfx.err(); return; } sfx.ok(); off(); fx.toast('送出去了，叫朋友确认'); draw(r.data); });
  }
  function chTry() { // ?chal=try：拿真手机试镜头和 GPS。不用登入，什么都不存
    chIn = 'page'; chShow(`${chTop('试一试')}<p class="ch-mu">不用登入，什么都不会存。</p><button class="gl ch-it" id="chT1"><span class="tx"><b>试俯卧撑</b><small>看镜头数得准不准</small></span><em>开始</em></button><button class="gl ch-it" id="chT3"><span class="tx"><b>试深蹲</b><small>看镜头数得准不准</small></span><em>开始</em></button><button class="gl ch-it" id="chT4"><span class="tx"><b>试平板撑</b><small>看镜头算秒准不准</small></span><em>开始</em></button><button class="gl ch-it" id="chT2"><span class="tx"><b>试跑步</b><small>看距离准不准</small></span><em>开始</em></button>`, 'try');
    const o = { base: 0, begin: async () => '', keep() {}, end: async (v, s, t) => fx.toast(v ? `试完了：${t}` : '试完了', 5000) }; chTap('chBk', chLeave); chTap('chT1', () => chCam({ ...o, k: 'push', goal: 20 })); chTap('chT3', () => chCam({ ...o, k: 'squat', goal: 20 })); chTap('chT4', () => chCam({ ...o, k: 'plank', goal: 60 })); chTap('chT2', () => chRun({ ...o, goal: 1000 }));
  }
  { const kick = async () => { chJump(); if (document.hidden) return; if (chBadGo && navigator.onLine !== false) { const f = chBadGo; chBadGo = null; if ($('#chRe')) f(); } if (chU && !chSy) chSync().then(chTdTell); if (chU && chDraft.mine().length) await chFlushSay(); chTdTell(); /* 放着很久才回来：大厅那一格重新问，不要还是昨天的 */ }; window.addEventListener('online', kick); document.addEventListener('visibilitychange', kick); }

  // ═══ 给外壳（HOME）用的 ═══
  //   CHAL.mount(el)  把挑战页放进 el（el 拿掉或藏起来就自己停；再进来再叫一次）。没开放 = 「快来了」
  //   CHAL.today()    大厅那一格：null 或 { title, unit, done, goal, day, days, code, s 一句话, p 0..1, ppl: [{ name, ch, cv, done, st 连续几天, me }] }，done / goal 是今天的数（俯卧撑、深蹲 = 几下，平板撑 = 秒，跑步 = 公里）
  //   CHAL.note()     大厅最上面那一句：null 或 { t, s }（我开的挑战大家都同意了，等我按开始；或者条件改了，等我再同意；或者挑战结束了，我还没看结果）
  //   CHAL.next()     没有今天的挑战时那一格写什么：null 或 { t, s }（有份、还没开始：在等谁、几号开始）
  //   CHAL.on(cb)     上面的数字变了会叫 cb；回传「不要再叫」的函数
  //   CHAL.open(code) 直接看那一个挑战
  const chTd = { v: store.get('pg.chToday', null), r: null, n: null, L: null, Lu: '', w: '', o: 0, at: 0, tm: 0, mt: 0, cb: new Set() }; // L = 上次问到的全部挑战，Lu = 是谁的，w = 上次是帮谁问的，o = 上次算出来手机差几天
  function chTdSet(L) {
    chTd.L = L; chTd.w = chTd.Lu = chU ? chU.id : ''; clearTimeout(chTd.mt); if (L.length) chTd.mt = setTimeout(() => { chTd.at = 0; chTdTell(); }, chMid() * 1000 + 1500); // 开着大厅过半夜：换成今天的
    const q = L.find(chReady) || L.find(chAsk), ed = q ? null : L.find(chEndNew), r = q ? chTdRdy(q) : ed && chU ? { u: chU.id, c: ed.code, t: '挑战结束了，看结果', s: `${chGoal(ed)}，${chEndS(ed)}` } : null, h = chPickHero(L), w = h && chU && !(q && q.code === h.code) ? chTdWait(h) : null, ch = JSON.stringify([r, w]) !== JSON.stringify([chTd.r, chTd.n]); chTd.r = r; chTd.n = w;
    const c = h && chPhase(h) === 'live' ? h : null; clearTimeout(chTd.tm); if (!q && L.some(chWaitMe)) chTdLater(); else if (L.some(chWaitHim) || (c && c.people.some(p => p.vals[c.day - 1] < c.target))) chTdLater(6e4); // 我同意了、等别人按开始的也是：不然他按了，我停在大厅不知道，第一天就没做。 停在大厅：我开的还在等人，半分钟问一次，齐了就跳出来；开始了、今天还有人没做到，一分钟问一次，看得到朋友刚刚做完。全部做到就不问
    const f = v => (c.kind === 'run' ? Math.floor(v / 10) / 100 : v); chTd.at = Date.now();
    const n = c && chU ? { u: chU.id, on: c.today, x: { title: chGoal(c), unit: CH_K[c.kind].u, done: f(chNow(c)), goal: f(c.target), day: c.day, days: c.days, code: c.code, s: `今天 ${c.kind === 'plank' ? `${chSec(chNow(c))}/${chSec(c.target)}` : `${f(chNow(c))}/${f(c.target)} ${CH_K[c.kind].u}`}，第 ${c.day}/${c.days} 天`, p: Math.min(1, chNow(c) / c.target), ppl: c.people.map((p, i) => ({ name: p.name, ch: p.ch, cv: p.cv, done: f(p.vals[c.day - 1]), ok: p.vals[c.day - 1] >= c.target, st: chStreak(c, p), me: i === c.me })) } } : null;
    const of = chTd.o !== chOff; chTd.o = chOff; if (JSON.stringify(n) === JSON.stringify(chTd.v)) return void ((ch || of) && chTdTell()); /* 内容一样，可是手机的日期刚刚改对了：大厅那一格要重新画 */ chTd.v = n; n ? store.set('pg.chToday', n) : store.del('pg.chToday'); chTdTell();
  }
  const chTdWait = c => { const ph = chPhase(c), no = c.people.filter(p => !p.ok).map(p => p.name); return ph !== 'open' && ph !== 'soon' ? null : { u: chU.id, t: chGoal(c), s: ph === 'soon' ? `${chDate(c.start)} 开始，${c.people.length} 个人` : c.people.length < 2 ? '还没有人加入，发链接叫朋友' : no.length ? `等 ${no.length > 2 ? no.length + ' 个人' : no.join('、')} 同意` : `等 ${c.people[c.owner].name} 按开始` }; }; // 有份、还没开始的：大厅写在等什么
  const chWaitMe = c => !c.watch && c.state === 'open' && c.me === c.owner && !chReady(c), chWaitHim = c => !c.watch && c.state === 'open' && c.me !== c.owner && !!c.people[c.me] /* 只是点链接看条件的还没有份 */, chAsk = c => chWaitHim(c) && !c.people[c.me].ok, // chAsk：条件改了（例如晚上改成明天开始），等我再同意
    chTdRdy = c => (chU ? { u: chU.id, c: c.code, ...(chAsk(c) ? { t: '条件改了，要你再同意', s: `${chGoal(c)}，你同意了才可以开始` } : { t: chReadyT(c), s: chReadyS(c) }) } : null);
  const chTdLater = ms => { clearTimeout(chTd.tm); chTd.tm = setTimeout(() => { chTdLater(ms); const e = $('#shCh'); if (e && !document.hidden && e.parentElement.getClientRects().length) chTdGet(); }, window.__chPoll || ms || 30000); }; // 不在大厅就不问；没有要等的，chTdSet 会停掉
  const chTdOne = c => { if (!c.watch && chTd.L && chU && chTd.Lu === chU.id) { const at = chTd.at; chTdSet(chTd.L.some(x => x.code === c.code) ? chTd.L.map(x => (x.code === c.code ? c : x)) : [c, ...chTd.L]); chTd.at = at; return; } if (chReady(c) || chAsk(c)) { chTd.r = chTdRdy(c); clearTimeout(chTd.tm); } else { if (chTd.r && chTd.r.c === c.code) chTd.r = null; if (chWaitMe(c)) chTdLater(); } }; // 在那一个挑战里看到的：大厅也跟着换
  const chTdTell = () => chTd.cb.forEach(f => { try { f(); } catch (e) { console.warn('CHAL.on', e); } });
  async function chTdGet() { chTd.at = Date.now(); const had = chAu().user(); chTd.w = had ? had.id : ''; if (!(await chSess())) return chTdSet([]); chTd.w = chU.id; if (!had && chTd.v) chTdTell(); /* 刚读完存着的登入：先拿上次的给大厅画 */ if (chDraft.mine().length) await chFlushSay(); /* 没进挑战页也要送 */ const r = await chApi('ch_list'); if (r.data) chTdSet(r.data.list || []); else if (!r.auth) chTdLater(); /* 没问到：停在大厅时半分钟再问一次 */ }
  const chDoor = () => { chShow(`${chTop('挑战', '', 1)}<section class="ch-hero"><div class="tp"><div class="l"><span>每天一点点</span><div class="n s"><b>跟朋友<br>一起做</b></div></div><canvas class="ch-me" data-an="wave"></canvas></div><p class="ch-sl">${CH_ON.sport ? '登入一次，就可以记运动，也看得到大家今天做了什么。' : '登入一次，就看得到大家的挑战。'}</p><button class="gl-btn ye ch-w" id="chIn">登入</button></section>`); chTap('chIn', () => chNeed(CH_ON.sport ? spMount : chList)); };
  const chSoon = () => chShow(`${chTop('挑战', '', 1)}<section class="ch-hero"><div class="tp"><div class="l"><span>跟朋友一起做</span><div class="n s"><b>快来了</b></div></div><canvas class="ch-me" data-an="cheer"></canvas></div><p class="ch-sl">我们还在试，好了这里就会打开。</p></section>
    <section class="gl ch-card"><ol class="ch-step"><li><b>说好每天做多少</b><span>${chNames('、')}，几天，每人放多少</span></li><li><b>手机帮你数</b><span>俯卧撑用镜头，跑步用 GPS。影片不会离开手机</span></li><li><b>没做的，分给有做的</b><span>钱不经过 app，这里只算数，朋友自己结</span></li></ol></section>`);
  const CHAL = {
    async mount(el) { chIn = 'box'; chBox = el; if (!chAvail()) return void chSoon(); chWait('', 1); const at = chSeq; await chSess(); if (at !== chSeq) return; chU ? (CH_ON.sport ? spMount() : chList()) : chDoor(); },
    today() { if (!chAvail()) return null; const u = chAu().user(); if ((Math.abs(Date.now() - chTd.at) > 6e4 /* 手机时间往回调过：不可以等到追上才问 */ || chTd.w !== (u ? u.id : '')) && !document.hidden) chTdGet(); const v = chTd.v; return v && v.on === chToday() && u && u.id === v.u ? v.x : null; }, // 换了人 / 登出了就不拿旧的
    note() { const r = chTd.r, u = chAu().user(); return r && u && u.id === r.u && chAvail() ? r : null; },
    next() { const n = chTd.n, u = chAu().user(); return n && u && u.id === n.u && chAvail() ? n : null; },
    get live() { return !!chAvail(); }, // 开放了没有：没开放时外壳写「快来了」
    on(cb) { chTd.cb.add(cb); return () => chTd.cb.delete(cb); },
    open: code => chOpen(code),
  };
  if (window.__jkTest) window.__CHAL = CHAL;
