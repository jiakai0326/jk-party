// JK 派对 v4：大厅 + 多个游戏（网络：Supabase。房间存在服务器，房主切去 WhatsApp 也不会掉）
(() => {
  const _q = s => atob(s).split('').reverse().join(''), SB_URL = _q('b2MuZXNhYmFwdXMuenRla2JwYWZwbHlka3djYW14eWUvLzpzcHR0aA=='), SB_KEY = ['dGkweFpCZ01fd0tjRXRH', 'clZNSGVMMllmelNSVHRwbw==', 'X2VsYmFoc2lsYnVwX2Jz'].map(_q).reverse().join('');
  { const P = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype; if (P && !P.roundRect) P.roundRect = function (x, y, w, h, r) { r = Math.max(0, Math.min(+(Array.isArray(r) ? r[0] : r) || 0, Math.abs(w) / 2, Math.abs(h) / 2)); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); }; } // iOS 15 没有 roundRect，少了它很多游戏的画面会停
  const MAX = 12, VER = 4;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const app = $('#app');
  const ov = document.createElement('div'); ov.id = 'ov'; document.body.appendChild(ov); // 弹出来的那几张放这里，不跟游戏画面一起重画
  const NS = (() => { try { const a = (new URLSearchParams(location.search).get('as') || '').replace(/\W/g, ''); return a ? a + ':' : ''; } catch { return ''; } })(); // ?as=xx：同一个浏览器开第二个身份（测试用）
  const store = {
    m: new Map(), // 手机不给存（空间满了、浏览器关掉储存）：先放在这里，关网页之前都还在。不然做完的挑战没送出去就没有了，也没有讲
    get(k, d) { try { const v = store.m.has(k) ? store.m.get(k) : localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { const s = JSON.stringify(v); try { localStorage.setItem(NS + k, s); store.m.delete(k); } catch { store.m.set(k, s); } },
    del(k) { store.m.delete(k); try { localStorage.removeItem(NS + k); } catch {} },
  };
  const uid = () => Math.random().toString(36).slice(2, 10);
  const CHARS = ['🦊', '🐼', '🐸', '🐵', '🦁', '🐯', '🐷', '🐙', '🦄', '🐲', '👻', '🤖', '👽', '🐔', '🐧', '🦈', '🐶', '🐱', '🐰', '🐨', '🦖', '🐝', '🥷', '🧙', '🤠', '🧛', '🦸', '🧟', '🎅', '👸']; // 新来的人随机抽一个（都认得，会变成留下来的人物）。人物名单在 chx.js 的 CHX，加减主角不用改这里
  const me = { id: store.get('pg.pid', null) || uid(), name: store.get('pg.name', ''), ch: store.get('pg.ch', ''), cv: store.get('pg.cv', null) }; // cv = 自己选的颜色（第几种），null = 自动
  if (!me.ch || typeof me.ch !== 'string') { me.ch = CHARS[Math.floor(Math.random() * CHARS.length)]; store.set('pg.ch', me.ch); }
  store.set('pg.pid', me.id);
  let acct = store.get('pg.acct', null); // 有户口：{id, name, token}
  if (acct) { me.id = acct.id; me.name = acct.name; }

  // 房间的线断了，隔多久再接（线和频道各有一个钟，都用这个）。原本 1、2、5、10 秒：频道第一次看的时候线还没开好，要 3 秒才回到房间；网络晚一点点才好，要 8 秒。
  // 线还没通 = 头 4 秒看密一点（0.4 秒），之后 1 秒一次（线本来就一直是 1 秒拨一次；频道那个只是看一眼，不用网络）。线通了 = 这一次就会加入，后面要等 11 秒（加入最多等 10 秒）：太快再加入一次，supabase-js 会把自己当成重复的，整个退出房间。第一次（n = 1）= 线好好的，只有服务器把房间关掉：1 秒就接，跟原本一样
  let rtOff = 0; const RT_WAIT = n => { if (sb && sb.realtime && sb.realtime.isConnected()) { rtOff = 0; return n > 1 ? 11000 : 1000; } rtOff = rtOff || Date.now(); return Date.now() - rtOff < 4000 ? 400 : 1000; }; const RT_BEAT = 10000; // 线「假活着」（没报错可是收不到）只有心跳看得出来：没有回应，下一次心跳就重开。默认 30 秒一次 = 30 到 60 秒才知道，10 秒一次 = 10 到 20 秒
  // supabase-js 2.49.4 的错：正在加入房间、还没有回，线又断了，旧的计时器留着，之后怎样加入都当作没有回，这台手机一直收不到服务器的讯息，要重开网页才好。线一断就把它清掉
  const rtFix = c => { const j = c && c.joinPush; if (j && j.timeoutTimer) { clearTimeout(j.timeoutTimer); j.timeoutTimer = undefined; } };
  const sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY, { realtime: { reconnectAfterMs: RT_WAIT, heartbeatIntervalMs: RT_BEAT }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }) /* 这个 client 永远是没登入的身份。不关 detectSessionInUrl：从 Google / 信里的链接回来那次它会先吃掉网址里的登入（auth-js 2.69.1 默认 true，还会清掉 # 后面）*/ : null;
  // ✈️ 离线模式（src/offline.js 决定）：服务器在这台手机里，只能一台手机对电脑玩
  const OFF = window.__jkOff || '';
  const offSet = on => { try { on ? localStorage.setItem('pg.offline', '1') : localStorage.removeItem('pg.offline'); } catch {} location.href = location.pathname; };
  const OFF_CAM = ['cam', 'pong', 'hao', 'bow', 'hoop', 'zap']; // 要镜头 / 认手的：要上网载模型，离线不放
  const OFF_BOT = ['ndg', 'liar', 'maid', 'uno', 'ladder', 'numbomb', 'tug', 'balloon', 'angpao', 'wheel', 'seven', 'chairs']; // 两个人起，但电脑会玩
  const offOK = k => !!GAMES[k] && !OFF_CAM.includes(k) && (GAMES[k].min <= 1 || OFF_BOT.includes(k));
  if (!window.__jkTest && 'serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {} } // 没网也打得开
  const GAMES = {};      // 每个游戏自己登记
  let role = null;       // 'host' | 'guest'
  let S = null, ver = 0, rows = [], online = new Set(), V = null;
  let chan = null, poll = null, code = null, busy = false, hostGoneSince = 0;
  let netMsg = '';
  let ui = {};           // 只在自己手机的画面状态
  // 超级管理：收起来的游戏（大家都看不到）+ feedback。密码存在自己手机，对不对由 Supabase 决定
  const admin = { hidden: [], feat: null, pw: '', fb: null, ok: false }; // ok = 这支手机打对过超级密码
  try { admin.pw = localStorage.getItem('jkp_pw') || ''; } catch {}
  const pwOk = async pw => { try { const { data } = await sb.rpc('party_super', { pw }); return data === true; } catch { return false; } };
  // 用超级管理的户口登入 = 自动是超级管理，不用打密码（对不对一样由 Supabase 决定）
  async function adminAuto() {
    if (!sb) return false;
    if (acct && acct.token && (await pwOk(acct.token))) { admin.pw = acct.token; admin.ok = true; admin.byAcct = true; if (S) render(true); return true; }
    let pw = ''; try { pw = localStorage.getItem('jkp_pw') || ''; } catch {}
    if (pw && (await pwOk(pw))) { admin.pw = pw; admin.ok = true; admin.byAcct = false; if (S) render(true); return true; }
    admin.ok = false; admin.byAcct = false; admin.pw = pw; return false;
  }
  async function adminPw() {
    if (admin.ok && admin.pw) return true;
    if (await adminAuto()) return true;
    const pw = (prompt('🔑 超级密码') || '').trim(); if (!pw) return false;
    if (!(await pwOk(pw))) { fx.toast('密码不对'); sfx.err(); return false; }
    admin.pw = pw; admin.ok = true; admin.byAcct = false; try { localStorage.setItem('jkp_pw', pw); } catch {} if (S) render(true); return true;
  }
  async function adminLoadCfg() { try { const { data } = await sb.from('party_config').select('k,v'); aeCfgIn(data); } catch {} } // 读进来的东西在 adminedit.js 里整理（收起、精选、顺序、大卡）
  async function adminLoadFb() { try { const { data } = await sb.rpc('party_feedback_list', { pw: admin.pw }); admin.fb = data || []; } catch { admin.fb = []; } render(true); }
  if (sb) { adminLoadCfg(); setInterval(adminLoadCfg, 60000); setTimeout(adminAuto, 0); } // 记住的密码还对不对

  const COLORS = ['#f2c14e', '#5ec8f2', '#f2708f', '#7fe08a', '#b99cff', '#ff9d5c', '#4fe3cf', '#ff7b7b', '#cfe35a', '#8fb0ff', '#ffc6ec', '#e8e4da'];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sign = n => (n > 0 ? '+' + n : String(n));
  // 房间资料、名单、别人手机传来的消息：进来先走这里，后面每个游戏的画面都不用自己再防。
  // netClean：字照样显示，只是不会变成网页的东西（像标签的 < 换成全形；引号和 = 一起出现的字，引号换成弯的）。只在有这种字才换，平常什么都不改
  const NC_X = /<(?=[a-z!\/?])/gi;
  const ncStr = s => { if (s.indexOf('<') >= 0) s = s.replace(NC_X, '＜'); if (s.indexOf('=') >= 0 && (s.indexOf('"') >= 0 || s.indexOf("'") >= 0)) s = s.replace(/"/g, '”').replace(/'/g, '’'); return s; };
  function netClean(v, n = 0) {
    if (typeof v === 'string') return ncStr(v); if (!v || typeof v !== 'object') return v; if (n > 40) return null;
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { const x = v[i]; if (typeof x === 'string' || (x && typeof x === 'object')) v[i] = netClean(x, n + 1); } return v; }
    if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) return v;
    for (const k of Object.keys(v)) { const x = v[k], q = ncStr(k); if (q !== k || k === '__proto__') { delete v[k]; if (k !== '__proto__') v[q] = netClean(x, n + 1); } else if (typeof x === 'string' || (x && typeof x === 'object')) v[k] = netClean(x, n + 1); }
    return v;
  }
  // stOK：房间资料的样子对不对。不对的不拿来画（一份坏的会让房间里每个人都卡住）
  const isO = x => !!x && typeof x === 'object' && !Array.isArray(x), stOK = st => isO(st) && typeof st.hostId === 'string' && Array.isArray(st.players) && st.players.every(p => isO(p) && typeof p.id === 'string') && isO(st.opts) && !!st.g && typeof st.g === 'object';
  const P = () => (V || S || { players: [] }).players;
  const pname = id => (P().find(p => p.id === id) || {}).name || '?';
  const pidx = id => Math.max(0, P().findIndex(p => p.id === id));
  const pcolor = id => COLORS[pidx(id) % COLORS.length];
  const isBot = id => (id || '').startsWith('bot');
  const isNear = id => isOn(id) || (awOn[id] && Date.now() - awOn[id] < 8000 && rows.some(r => r.pid === id)); /* 自己按离开的人没有报名那一行：不用等他 */ // 刚刚才闪断的人还算在：不要按开始的那一秒刚好断一下就没得玩
  const HALL = 'HALL'; // 大家默认都进这个大厅
  // 房间自己出的题目（房主在大厅打字加的）
  const myWords = st => { const t = String(((st.opts || {}).custom || {}).words || ''); return [...new Set(t.split(/[,，、。;；\n]/.test(t) ? /[,，、。;；\n]+/ : /\s+/).map(w => w.trim().slice(0, 10)).filter(Boolean))]; };
  const wordsBox = V => `<label>自己出题（用空格或逗号分开；词里面有空格就全部用逗号分）</label><div class="wbox"><textarea id="wordsIn" rows="2" maxlength="600" placeholder="例如：Jia Kai 打麻将 塞车 老板骂人">${esc(((V.opts || {}).custom || {}).words || '')}</textarea><button class="btn sm gold" id="wordsSave">保存</button></div><p class="hint">现在有 ${myWords(V).length} 个自己的词</p>`;
  const isOn = id => id === me.id || online.has(id) || isBot(id);
  const pchar = id => { const p = P().find(x => x.id === id); return p ? (p.ch ? (chxKey[p.ch] ? chxKey[p.ch].k : chxOf(id).k) : p.bot ? '🤖' : '') : ''; };
  const avatar = (id, cls = '', inner) => { const ch = inner == null ? pchar(id) : ''; return `<span class="av ${cls} ${ch ? 'chr ' + chxCls(id) : ''} ${isOn(id) ? '' : 'off'}" data-mv="${esc(id)}" style="--c:${pcolor(id)}">${inner != null ? inner : ch || esc(pname(id).slice(0, 1))}</span>`; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 横放时左边、右边的刘海占几像素（没有 = 0）：铺满画面的 canvas 上，靠边的字要自己退进去。nzAt(0) 左、nzAt(1) 右；每 0.3 秒最多量一次
  let nzT = 0, nzV = [0, 0]; const nzAt = i => { if (innerWidth <= innerHeight) return 0; const n = Date.now(); if (Math.abs(n - nzT) > 300) { nzT = n; const c = getComputedStyle(document.documentElement); nzV = ['--zl', '--zr'].map(k => parseFloat(c.getPropertyValue(k)) || 0); } return nzV[i]; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  // 分队：开始前的准备画面每人可以选红 / 蓝（st.pickTeam[id] = 0 红 | 1 蓝，st.pickAt 记什么时候选）。没选的补进人少的那队，两队人数差不超过 1（红队可以多 1 个）；还是不平均就搬最后选的人。
  // 回传 [红, 蓝, 红, 蓝…]，各游戏照旧用 index % 2 分队（0 = 红）。没人选：真人先排、再电脑，一样一红一蓝轮流。
  const teamOrder = (st, ids) => {
    const pk = st.pickTeam || {}, T = [[], []], free = [];
    shuffle(ids).forEach(id => (pk[id] === 0 || pk[id] === 1 ? T[pk[id]] : free).push(id));
    const at = st.pickAt || {}; T.forEach(t => t.sort((x, y) => (at[x] || 0) - (at[y] || 0))); // 先选的排前面：人太多要搬人时，搬最后选的
    if (!T[0].length && !T[1].length) return [...shuffle(ids.filter(id => !isBot(id))), ...shuffle(ids.filter(isBot))];
    free.sort((a, b) => isBot(a) - isBot(b)).forEach(id => T[T[0].length <= T[1].length ? 0 : 1].push(id));
    while (T[0].length - T[1].length > 1) T[1].push(T[0].pop());
    while (T[1].length > T[0].length) T[0].push(T[1].pop());
    T.forEach(t => t.sort((a, b) => isBot(a) - isBot(b)));
    const out = []; T[0].forEach((id, i) => { out.push(id); if (T[1][i]) out.push(T[1][i]); }); return out;
  };
  const lobbyTeams = (st, ids) => { const o = teamOrder(st, ids); return [o.filter((_, i) => i % 2 === 0), o.filter((_, i) => i % 2 === 1)]; };
  const TEAM_ON = { shoot: st => !!gopt(st, 'shoot').teams, snake: st => { const o = gopt(st, 'snake'); return o.mode === 'land' && !!o.teams; }, blast: st => !!gopt(st, 'blast').teams, tug: () => true, code: () => true, bball: () => true };
  const teamOn = (st, k) => { const G = GAMES[k]; return !!(G && (G.teamOn ? G.teamOn(st) : TEAM_ON[k] && TEAM_ON[k](st))); }; // 新游戏要分队就加 GAMES.x.teamOn = st => true
  const gopt = (st, game) => ({ ...(GAMES[game].defaults || {}), ...((st.opts || {})[game] || {}) });
  function rng32(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ───────── 首页 ─────────
  const uiGlass = on => { if (document.body.classList.contains('glass') === !!on) return; document.body.classList.toggle('glass', !!on); window.NT.apply(); /* 状态栏颜色：白天 / 晚上 / 游戏里（tpl.html 的 NT）*/ }; // 🪟 游戏外面 = 玻璃；进游戏 = 原本的深色
  function home(err = '') { // 首页 = 外壳（shell.js：大厅 / 游戏 / 开房间 / 挑战 / 我）
    uiGlass(true);
    joinN++; leaveRoom(true); invalidate(); ov.innerHTML = ''; shErr = err;
    if (OFF) { let k = ''; try { k = sessionStorage.getItem('pg.offGame') || ''; sessionStorage.removeItem('pg.offGame'); } catch {} if (k && offOK(k) && (acct || me.name)) return openRoom(k); } // 在游戏页按了「离线跟电脑玩」
    shellDraw();
    newsHome((new URLSearchParams(location.search).get('room') || '')); // 🆕 新版第一次打开：弹「更新了什么」（news.js）
  }

  // ───────── 排行榜 + 我的战绩 ─────────
  const BOARD = [
    ['race', '🪢 Swing 比快', r => (+r.v).toFixed(2) + ' 秒'], ['survive', '🪢 Swing 撑最久', r => (+r.v).toFixed(1) + ' 秒'],
    ['snake', '🐍 贪吃蛇 最长', r => r.v + ' 节'], ['land', '🐍 占地盘 最多', r => r.v + '%'],
    ['shoot', '🔫 大乱斗 总击杀', r => r.v + ' 杀'], ['mini', '🎪 小游戏 冠军', r => r.v + ' 次'],
    ['mind', '🧠 心有灵犀 最高', r => '第 ' + r.v + ' 关'], ['tug', '💪 拔河 胜场', r => r.v + ' 胜'],
    ['spy', '🕵️ 谁是卧底 胜场', r => r.v + ' 胜'], ['avalon', '🛡️ 阿瓦隆 胜场', r => r.v + ' 胜'],
    ['ndg', '🍄 牛冬菇 总赢', r => sign(+r.v)], ['banluck', '🃏 Ban Luck 总赢', r => sign(+r.v)],
  ];
  // 在房间里打开的整页（排行、数据表）：pgK 记打开时是第几局。大家按开始、或者下一局开了，就带他回去（render 里），不然大家一直等他，他不知道
  const pgKey = () => (S ? (S.phase === 'play' ? S.gid || 0 : 'l') + ':' + (S.rdy ? S.rdy.at : '') : '');
  const pgIn = k => { ui.page = k; ui.pgK = pgKey(); };
  const pgCall = () => !!S && /^(board|stats)$/.test(ui.page) && (S.phase === 'play' || !!S.rdy) && ui.pgK !== pgKey();
  // 排行榜 / 数据表共用的外框：载入中也有返回；等太久、没网要讲（不可以写「还没有人上榜」）；等的时候走开了，回来的那一份不要画
  let bdSeq = 0; const bdShow = (ttl, body) => { app.innerHTML = `<div class="top"><button class="ib" id="bk">←</button><b class="ttl">${ttl}</b><span></span></div>${body}`; $('#bk').onclick = () => { bdSeq++; ui.page = null; code ? render(true) : home(); }; };
  async function bdAsk(page, ttl, wait, again, qs) { // 回答案；null = 走开了，或已经画了「载不到」
    const at = ++bdSeq; bdShow(ttl, `<div class="center"><div class="spin"></div><p>${wait}</p></div>`); const r = await Promise.all(qs.map(q => netRace(q))); if (at !== bdSeq || ui.page !== page) return null; const e = r[0].error; if (!e) return r;
    bdShow(ttl, `<section class="panel"><p class="err">${netErr(e) ? '网络不通，还没载到。' : '暂时载不到，等一下再看。之前的成绩都还在。'}</p><button class="btn" id="bdRe">再试</button></section>`); $('#bdRe').onclick = () => { sfx.tap(); again(); }; return null;
  }
  async function boardPage() {
    pgIn('board'); uiGlass(true); app.className = 'sh-bd'; window.scrollTo(0, 0); invalidate(); ov.innerHTML = ''; const ttl = '各个游戏的最高纪录';
    const got = await bdAsk('board', ttl, '载入排行榜…', boardPage, [sb.rpc('jk_board'), acct ? sb.rpc('jk_mine', { p_token: acct.token }) : { data: null }]); if (!got) return; const [b, m] = got;
    const B = b.data || {}, M = m.data;
    const tab = ui.btab || BOARD[0][0];
    const cur = BOARD.find(x => x[0] === tab) || BOARD[0];
    const list = B[cur[0]] || [];
    bdShow(ttl, `
      ${M ? `<section class="panel"><div class="lbl">我的战绩</div><div class="mystats">${BOARD.map(([k, t, f]) => (M[k] != null ? `<div><span>${t}</span><b>${f({ v: M[k] })}</b></div>` : '')).join('') || '<p class="hint">还没有记录，去玩一局</p>'}</div></section>` : acct ? '' : `<p class="hint center">${AUTH.user() ? '这里是旧户口（以前用名字和密码登入）的纪录。你以前有的话，去「我」按「接旧成绩」' : '登入之后，这里会有你自己的战绩'}</p>`}
      <div class="tabs">${BOARD.map(([k, t]) => `<button class="tab ${k === cur[0] ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>
      <section class="panel">${list.length ? list.map((r, i) => `<div class="line ${acct && r.name === acct.name ? 'meRow' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} ${esc(r.name)}</span><b>${cur[2](r)}</b></div>`).join('') : `<p class="hint">还没有人上榜${acct ? '，第一个就是你' : ''}</p>`}</section>`);
    $$('[data-tab]').forEach(el => (el.onclick = () => { ui.btab = el.dataset.tab; boardPage(); }));
  }

  // 记成绩（有户口才记；同一局只记一次）
  const recorded = new Set();
  // 📮 成绩要送到为止：打完那一刻断网 / 锁屏 / 切去 WhatsApp，先记在手机（pg.outbox），有网再送。服务器按 key 只算一次，多送也没事（没有按 key 只算一次的不可以放进来）。
  // 旧户口的最高纪录（jk_record）也放这里：多记一个 u = 哪个户口的，钥匙（p_token）不存，送的那一刻才拿现在登入的；户口不是 u 就先放着，不会送到别人名下。
  // 一条 = { k, fn, a, at, n, u }。最多 80 条（一局可能两三条）、留 3 天、服务器连续不收 8 次就不要了。换了人登入：前一个人的先放着，不用别人的登入去送。
  const OBX = { busy: false, ok: {} };
  const boxGet = () => { const l = store.get('pg.outbox', []); return Array.isArray(l) ? l.filter(x => x && x.k && x.fn && x.a && Date.now() - x.at < 2592e5) : []; };
  const boxSet = l => { if (l.length) store.set('pg.outbox', l.slice(-80)); else store.del('pg.outbox'); };
  const boxMine = q => (q.fn === 'jk_record' ? !!(acct && acct.token && q.u === acct.id) : q.a.p_pid === me.id);
  function boxSend(k, fn, a, done, u) { // done() = 服务器收到了
    if (OFF) { Promise.resolve(sb.rpc(fn, a)).then(({ error }) => { if (!error) done(); }, () => {}); return; }
    OBX.ok[k] = done; boxSet([...boxGet().filter(x => x.k !== k), { k, fn, a, at: Date.now(), n: 0, ...(u ? { u } : null) }]); boxFlush();
  }
  async function boxFlush() {
    if (OBX.busy || OFF || !sb) return; OBX.busy = true; const bad = new Set();
    try {
      for (let x; (x = boxGet().find(q => !bad.has(q.k) && boxMine(q))); ) {
        const tk = x.u && acct.token, { error } = await netRace(sb.rpc(x.fn, x.u ? { p_token: tk, ...x.a } : x.a));
        if (x.u && error && /重新登入/.test(error.message)) { bad.add(x.k); if (acct && acct.token === tk) { acct = null; store.del('pg.acct'); fx.toast('登入过期了，回首页重新登入才会记成绩'); } continue; } // 钥匙过期：不重送。这一条留着（最多 3 天），同一个户口再登入才送
        if (netErr(error)) break; // 没网：全部留着，等下一次
        if (error && x.n < 7) { bad.add(x.k); boxSet(boxGet().map(q => (q.k === x.k ? { ...q, n: q.n + 1 } : q))); continue; } // 服务器一时出错：下一轮再试
        boxSet(boxGet().filter(q => q.k !== x.k)); const f = OBX.ok[x.k]; delete OBX.ok[x.k]; if (f && !error) f(x.at);
      }
    } catch (e) { console.warn('outbox', e); } finally { OBX.busy = false; }
  }
  { const kick = () => { if (!document.hidden && boxGet().length) boxFlush(); }; window.addEventListener('online', kick); document.addEventListener('visibilitychange', kick); setInterval(kick, 15000); setTimeout(kick, 4000); }
  // 每个人的数据表：不用登录（手机自己的玩家 id；有登录就是账号 id）。一局结束，自己的手机记自己的名次；服务器按 key 只算一次
  const srSaw = { c: null, k: [] }, rKey = r => r.gid + ':' + r.t; // 进房间时已经在那里的那几局：太久以前的不算。在我面前打完的一定算，不看手机时间（有人的手机时间快了二十分钟，成绩就一直不见）
  function statRec(V) {
    dpSee(V); if (busy || Sreal) return; // 还没真的存到的那一份不算：撞了会重做（时间不一样就算两次），断网会退回去。存好以后 save() 会再叫一次
    const L = V.res ? [V.res, ...(V.res.old || [])] : []; if (srSaw.c !== V.code) { srSaw.c = V.code; srSaw.k = L.map(rKey); }
    if (sb) for (const r of L) { // old = 前面几局：锁屏、断网时别人又打完一局，回来还补得到自己那局
      if (!r.ids || !r.ids.includes(me.id) || (srSaw.k.includes(rKey(r)) && Date.now() - r.t > 10 * 60 * 1000)) continue; gouRateLate(V, r);
      const k = `${V.code}:${r.gid}:${r.t}:${me.id}`; if (recorded.has(k)) continue; recorded.add(k);
      boxSend(k, 'party_stat_add', { p_pid: me.id, p_name: me.name || '', p_game: r.game, p_rank: r.rank[me.id] || 0, p_key: k }, at => dpMine(k, r.game, r.rank[me.id] || 0, at)); dpPlay({ code: V.code, res: r });
    }
  }
  // 📊 每个人的数据表
  async function statsPage() {
    if (ui.sgame === '@hook') return gouRatePage(); // 🪝 勾勾乐评分（g_hook_rate.js）
    pgIn('stats'); uiGlass(true); app.className = 'sh-bd'; invalidate(); ov.innerHTML = ''; window.scrollTo(0, 0);
    const got = await bdAsk('stats', '朋友排行', '载入数据表…', statsPage, [sb.rpc('party_stat_board', { p_game: null })]); if (!got) return;
    const rows = got[0].data || [], P = {}; dpRows(rows);
    rows.forEach(r => { const p = P[r.pid] || (P[r.pid] = { pid: r.pid, name: r.name, g: [], at: '' }); p.g.push(r); if ((r.last_at || '') >= p.at) { p.at = r.last_at || ''; p.name = r.name || p.name; } });
    const gf = ui.sgame || '', sum = (g, k) => g.reduce((t, r) => t + r[k], 0);
    const list = Object.values(P).map(p => { const g = gf ? p.g.filter(r => r.game === gf) : p.g; return { ...p, plays: sum(g, 'plays'), wins: sum(g, 'wins'), top3: sum(g, 'top3'), pts: sum(g, 'pts') }; }).filter(p => p.plays > 0).sort((a, b) => b.pts - a.pts || b.wins - a.wins || b.plays - a.plays);
    const played = {}; rows.forEach(r => (played[r.game] = (played[r.game] || 0) + r.plays));
    const games = Object.keys(played).filter(k => GAMES[k]).sort((a, b) => played[b] - played[a]);
    const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '0%'), gn = k => (GAMES[k] ? GAMES[k].icon + ' ' + GAMES[k].name : esc(k));
    const best = p => { const g = dpBest(p.g); return g ? `最强：${gn(g.game)}（${pct(g.wins, g.plays)} 拿第一）` : ''; };
    bdShow('朋友排行', `
      <p class="hint st-intro">每玩完一局自动记。点一个人，看他每个游戏。</p>
      <div class="tabs st-games"><button class="tab ${gf ? '' : 'on'}" data-sg="">全部游戏</button><button class="tab" data-sg="@hook">🪝 勾勾乐评分</button>${games.map(k => `<button class="tab ${k === gf ? 'on' : ''}" data-sg="${k}">${gn(k)}</button>`).join('')}</div>
      ${!list.length ? '<section class="panel"><p class="hint">还没有记录，玩完一局就会出现。</p></section>' : `<section class="panel st-list">
        <div class="st-row st-head"><span></span><span>名字</span><span>玩</span><span>赢</span><span>赢的%</span><span>分</span></div>
        ${list.map((p, i) => `<details class="st-p ${p.pid === me.id ? 'me' : ''}"><summary class="st-row"><span>${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="nm">${esc(p.name || '没写名字')}${p.pid === me.id ? ' <em>你</em>' : ''}</span><span>${p.plays}</span><span>${p.wins}</span><span>${pct(p.wins, p.plays)}</span><b>${p.pts}</b></summary>
          <div class="st-more">${best(p) ? `<p class="st-best">${best(p)}</p>` : ''}${p.g.slice().sort((a, b) => b.plays - a.plays).map(r => `<div class="st-g"><span>${gn(r.game)}</span><small>${r.plays} 局 · 🥇${r.wins} · 前三 ${r.top3}</small><b>${pct(r.wins, r.plays)}</b></div>`).join('')}</div></details>`).join('')}
      </section>`}`);
    $$('[data-sg]').forEach(el => (el.onclick = () => { ui.sgame = el.dataset.sg; statsPage(); }));
  }
  function record(game, kind, value, extra, key) {
    if (!acct || recorded.has(key) || value == null || isNaN(value)) return;
    recorded.add(key); boxSend(acct.id + '|' + key, 'jk_record', { p_game: game, p_kind: kind, p_value: value, p_extra: extra || {}, p_key: key }, () => {}, acct.id);
  }

  // ───────── 服务器 ─────────
  function newCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    return Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
  }
  function loading(msg) { V = null; netMsg = msg; render(); }

  // 进房间 / 开房间：网络一下子不通不要马上放弃（以前失败一次就回首页，还给一行英文）。安静地再试几次，画面写清楚在做什么。
  // joinN：每按一次进房间 / 回首页就 +1；旧的那一次看到号码变了就自己停（连按两下不会进两次、不会连两条线）。
  let joinN = 0;
  const JOIN_WAIT = [0, 700, 1500, 3000];
  const NET_SORRY = '连不到服务器。看一下网络（Wi-Fi / 流量），再按一次';
  async function netTry(make, what, my) { // make() 做一次请求；只有「网络问题」才再试，服务器讲不可以的不再试。回 { stop } = 这一次已经被取消
    let r;
    for (let i = 0; i < JOIN_WAIT.length; i++) {
      if (i) { loading(`${what}… 网络不太好，再试一次（${i}/${JOIN_WAIT.length - 1}）`); await new Promise(z => setTimeout(z, JOIN_WAIT[i])); if (my !== joinN) return { stop: true }; }
      r = await netRace(make()); if (my !== joinN) return { stop: true };
      r.tries = i; if (!netErr(r.error)) return r;
    }
    return r;
  }
  async function createRoom(o = {}) { // o：{game 先选好的游戏, pub 大厅看得到、可以直接进（ONLINE 看 st.pub）, then 进去之后做什么}
    if (!sb) return home('联机工具载入失败'); if (AUTH.gate(() => createRoom(o), { mk: { game: o.game || '', pub: o.pub } })) return; // 👤 要先登入（auth.js；开关没开 = 不挡）
    if (code) goOut(''); const my = ++joinN; loading('正在开房间…');
    for (let i = 0; i < 6; i++) {
      const c = OFF ? 'OF' + newCode().slice(2) : newCode();
      const st = { v: VER, code: c, hostId: me.id, startChips: 100, players: [{ id: me.id, name: me.name, chips: 100, ch: me.ch }], game: o.game || 'ndg', phase: 'lobby', g: {}, gid: 0, opts: {}, pick: null, night: {}, last: null, ...(o.pub ? { pub: 1 } : {}) };
      const r = await netTry(() => sb.from('ndg_rooms').insert({ code: c, state: st, ver: 1 }), '正在开房间', my); if (r.stop) return;
      let error = r.error;
      if (error && error.code === '23505' && r.tries) { // 再试的时候说「已经有了」：多半是第一次其实开成功、只是回条丢了 → 是我开的就直接进去，不要再开第二间
        const q = await netRace(sb.from('ndg_rooms').select('state').eq('code', c).maybeSingle()); if (my !== joinN) return;
        if (q.data && q.data.state && q.data.state.hostId === me.id && q.data.state.players.length === 1) error = null;
      }
      if (!error) { await joinRoom(c, my); if (OFF && code === c) for (let i = 1; i <= 2; i++) await save(st => { st.players.push({ id: 'bot' + uid(), name: '电脑 ' + i, chips: st.startChips, bot: true }); }); if (o.then && code === c) o.then(); return; }
      if (error.code !== '23505') return home(netErr(error) ? NET_SORRY : '开房间失败：' + error.message);
    }
    home('开房间失败，再试一次');
  }

  async function joinRoom(c, keep) {
    if (!sb) return home('联机工具载入失败'); if (AUTH.gate(() => joinRoom(c), { room: c })) return;
    if (code) goOut(c); offS.delete(c); const my = keep || ++joinN; loading('进入房间 ' + c + '…');
    const { data, error, stop } = await netTry(() => sb.from('ndg_rooms').select('state,ver').eq('code', c).maybeSingle(), '进入房间 ' + c, my); if (stop) return;
    if (error) return home(netErr(error) ? NET_SORRY : '进不了房间：' + error.message);
    if (c === HALL && (!data || !stOK(data.state) || data.state.v !== VER)) { // 大厅不在 / 是旧版：重新开一个（谁先到谁当房主）
      const st = { v: VER, code: HALL, hostId: me.id, startChips: 100, players: [{ id: me.id, name: me.name, chips: 100, ch: me.ch }], game: 'ndg', phase: 'lobby', g: {}, gid: 0, opts: {}, pick: null, night: {}, wins: {}, last: null };
      const r = await netTry(() => (data ? sb.from('ndg_rooms').update({ state: st, ver: (data.ver || 0) + 1 }).eq('code', HALL) : sb.from('ndg_rooms').insert({ code: HALL, state: st, ver: 1 })), '进入大厅', my); if (r.stop) return;
      if (r.error && r.error.code !== '23505') return home(netErr(r.error) ? NET_SORRY : '开大厅失败：' + r.error.message);
      return joinRoom(HALL, my);
    }
    const lk = auRoom() === c, was = lk || store.get('pg.lastRoom', null) === c, gone = () => { store.del('pg.lastRoom'); if (lk) history.replaceState(null, '', location.pathname); }; // 从链接来、房间没有了：拿掉网址的房间码，不然一直停在「朋友叫你进房间」
    if (!data) { gone(); return home(was ? '这个房间已经关了。叫朋友再发一个，或者自己开一间' : '找不到房间 ' + c + '。可能已经关了，房间码对吗？'); }
    if (isO(data.state) && data.state.v !== VER) { gone(); return home('这个房间是旧版开的，请开一个新房间'); }
    if (!stOK(data.state)) { gone(); return home('这个房间坏了，请开一个新房间'); }
    const known = data.state.players.some(p => p.id === me.id);
    if (!known && c !== HALL && data.state.players.length >= MAX) { // 名单满了：里面有些人可能早就按「离开」走了，看报名那一张才算
      const { data: rw, stop: s3 } = await netTry(() => sb.from('ndg_players').select('pid,name').eq('code', c), '进入房间 ' + c, my); if (s3) return;
      if (!rw || seatN(data.state, rw) >= MAX) return home(ROOM_FULL);
    }
    const { error: e2, stop: s2 } = await netTry(() => sb.from('ndg_players').upsert({ code: c, pid: me.id, name: me.name }), '进入房间 ' + c, my); if (s2) return; // 报名：同一个人报几次都只有一行
    if (e2) return home(netErr(e2) ? NET_SORRY : '加入失败：' + e2.message);
    code = c; atJoin = performance.now();
    store.set('pg.lastRoom', c);
    history.replaceState(null, '', location.pathname + '?room=' + c);
    netMsg = '';
    applyState(data.state, data.ver);
    await loadRows(); seenAt = Date.now(); if (my !== joinN || code !== c) return; // 等名单的时候又按了别的：这一次不要再连线
    subscribe();
    if (role === 'host') syncPlayers();
  }

  const ROOM_FULL = '房间满了（最多 ' + MAX + ' 人）', seatIn = (st, rw, p) => isBot(p.id) || p.id === st.hostId || rw.some(x => x.pid === p.id); // 真的还占着位的人：电脑、房主、报名还在的（按离开的人没有报名了）
  const seatN = (st, rw) => st.players.filter(p => seatIn(st, rw, p)).length;
  let noSeat = 0; // 两个人同一秒抢最后一个位：没抢到的那个要讲清楚，不可以留在里面看得到、玩不到
  const hallFull = () => online.has(S.hostId) && S.players.filter(p => isOn(p.id)).length >= MAX; // 大厅：断线的人一分钟会被收走、位子会空出来，所以只算真的在的；房主不在就不可以赶人，不然没有人进得来
  setInterval(async () => {
    if (!S || !code || role === 'host' || S.players.some(p => p.id === me.id) || !rows.some(x => x.pid === me.id) || !(code === HALL ? hallFull() : seatN(S, rows) >= MAX)) { noSeat = 0; return; }
    if (++noSeat < 4) return; noSeat = 0; const c = code; await netRace(sb.from('ndg_players').delete().eq('code', c).eq('pid', me.id)); if (code === c) { store.del('pg.lastRoom'); home(c === HALL ? '大厅满了（最多 ' + MAX + ' 人）。等一下再进，或者自己开一间' : ROOM_FULL); }
  }, 2000);
  let rowN = 0, rowMin = 0; // 第几次问名单。请人出去以后，之前问的那几次才回来 = 旧的，不可以用（会把他加回来）
  async function loadRows() {
    const c = code, n = ++rowN;
    const { data } = await netRace(sb.from('ndg_players').select('pid,name').eq('code', c)); /* 没有回音：6 秒就算了，不然进房间时一直停在这里，线都没连 */
    if (data && c === code && n > rowMin) { rowMin = n; rows = netClean(data); }
  }
  // 名单上没有我了 = 房主把我请出去（房间还在、别人还在）。以前会留在画面里当「幽灵」：看得到大家、麦也还通，可是玩不到
  let seenAt = 0, goneAt = 0;
  const rowGone = () => rows.length > 0 && !rows.some(r => r.pid === me.id);
  async function checkRow() {
    if (!rowGone()) { seenAt = Date.now(); goneAt = 0; return true; } // 名单上有我才算「看到过」，两次检查同时跑也不会误会
    // 房主自己，或者在大厅锁屏太久被自动收走的人：补报名就好，不用赶回首页
    if (role === 'host' || (code === HALL && Date.now() - seenAt > 45000 && !(S && S.out || []).includes(me.id))) { await sb.from('ndg_players').upsert({ code, pid: me.id, name: me.name }); return true; }
    if (!(S && S.out || []).includes(me.id)) { // 房主请人会记在 S.out。没有记 = 是我自己另一台手机按了离开：等 4 秒再看一次（请人是先拿掉名单、再写 out），还是没有就补报名，留在房间
      const now = Date.now(); if (!goneAt || now - goneAt > 20000) { goneAt = now; setTimeout(refresh, 4200); }
      if (now - goneAt > 4000) { goneAt = 0; await sb.from('ndg_players').upsert({ code, pid: me.id, name: me.name }); } return true;
    }
    goneAt = 0; store.del('pg.lastRoom'); home('房主把你请出房间了'); return false;
  }
  async function refresh() {
    if (!code) return;
    const c = code, v0 = ver;
    const { data, error } = await sb.from('ndg_rooms').select('state,ver').eq('code', c).maybeSingle();
    if (code !== c || error) return; // 没网 / 服务器一下子没回：不是房间关了，留在房间里等下一次（以前断网几秒、刚解锁手机就被踢回首页）
    if (!data) return roomEnd('房间已经关了');
    if (!busy && (data.ver > ver || (data.ver !== ver && ver === v0))) applyState(data.state, data.ver); // 问的时候别人刚好存了新的、已经先到：这份是旧的，不要（以前会盖回去，画面退回上一步，最久四秒）
    await loadRows();
    if (code !== c) return;
    if (!(await checkRow()) || code !== c) return;
    if (role === 'host') syncPlayers(); else render();
  }

  const roomEnd = t => { store.del('pg.lastRoom'); history.replaceState(null, '', location.pathname); home(t); }; // 房间没有了：网址的房间码也拿掉，不然首页写「房主关了房间」，下面又叫他进同一间
  function subscribe() {
    let subN = 0; const c0 = code, here = () => code === c0; // 已经离开这间房：晚到的消息不可以再画（以前会把首页盖成一直转圈）
    chan = sb.channel('room-' + code, { config: { presence: { key: me.id }, broadcast: { self: false } } });
    { const tr = chan.track.bind(chan); chan.track = m => tr(document.hidden ? { ...m, hid: 1 } : m); } // 画面关着的时候，不管谁更新在线资料（麦克风也会更新），都带着「画面关了」
    chan
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ndg_rooms', filter: 'code=eq.' + code }, p => {
        if (here() && p.new && p.new.ver > ver) applyState(p.new.state, p.new.ver, 1);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'ndg_rooms' }, p => {
        if (here() && p.old && p.old.code === code) roomEnd('房主关了房间');
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ndg_players', filter: 'code=eq.' + code }, async () => {
        await loadRows();
        if (!here()) return;
        if (rowGone()) setTimeout(refresh, 700); // 等一下再问：可能是整间房刚好在关
        if (role === 'host') syncPlayers(); else render();
      })
      .on('broadcast', { event: 'g' }, ({ payload }) => netIn(payload, 1))
      .on('broadcast', { event: 'e' }, ({ payload }) => { if (payload) fx.emoji(payload.e, pname(payload.id), pcolor(payload.id)); })
      .on('broadcast', { event: 'h' }, ({ payload }) => micHearIn(payload)) // 🎤 对方手机回报：真的听到没有
      .on('broadcast', { event: 'v' }, ({ payload }) => micRelayIn(payload)) // 🎤 直连不上的声音
      .on('presence', { event: 'sync' }, () => { if (!here()) return; const ps = chan.presenceState(); online = new Set(Object.keys(ps)); if (S && online.has(S.hostId)) hostGoneSince = 0; netSolo = online.size === 1 && (ps[me.id] || []).length === 1; awPres(ps); micPres(ps); p2pDial(); render(); })
      .subscribe(status => {
        if (!here()) return;
        if (status === 'SUBSCRIBED') { chan.track(awMeta()); if (subN++) p2pMine(); if (netMsg) { netMsg = ''; render(); } refresh(); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { rtFix(chan); p2p.drop = (p2p.drop || 0) + 1; netMsg = '网络不稳，重连中…'; render(); }
      });
    poll = setInterval(() => { refresh(); p2pDial(); }, 4000);
    p2pStart();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  // 大画面模式的快速通道：手机直接连到大画面（同一个 wifi 很快），连不到就走服务器
  const fast = { peer: null, conn: null, key: '' };
  function loadPeer() {
    if (window.Peer) return Promise.resolve(true);
    return new Promise(res => { const s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = () => res(true); s.onerror = () => { s.remove(); res(false); }; /* 拿不到就拿掉，不然没网时每试一次就多一个 */ document.head.appendChild(s); });
  }
  async function fastStart(asScreen, onMsg) {
    const key = code + (asScreen ? ':scr' : ':pad');
    if (fast.key === key) return;
    fastStop(); fast.key = key;
    if (!(await loadPeer()) || fast.key !== key) return;
    const id = 'jkparty-' + code + '-scr';
    try {
      if (asScreen) {
        fast.peer = new Peer(id, { debug: 0 });
        fast.peer.on('connection', c => c.on('data', m => { if (isO(m)) onMsg(netClean(m)); }));
      } else {
        fast.peer = new Peer({ debug: 0 });
        fast.peer.on('open', () => { fast.conn = fast.peer.connect(id, { reliable: false }); });
      }
      fast.peer.on('error', () => {});
    } catch {}
  }
  function fastStop() { try { fast.peer && fast.peer.destroy(); } catch {} fast.peer = null; fast.conn = null; fast.key = ''; }
  function fastSend(payload) { try { if (fast.conn && fast.conn.open) fast.conn.send(payload); } catch {} bcast(payload); }
  // 免费服务器整个项目一秒最多 100 条（每个收到的人都算一条），超过就会被踢 → 断线、大家看到不一样。
  // 所以：每个人的消息先排队，按人数决定多久打包成「一条」发出去；位置这类只留最新那个。
  const NET_BUDGET = 70, POS_T = new Set(['hm', 'pp', 'pb', 'ps', 'fm', 'fc', 'su','ss', 'km', 'kball', 'fi', 'fs', 'fp', 'ip', 'sl', 'sfm', 'az', 'tx', 'bp', 'tb', 'ti']);
  let outQ = [], outAt = 0, outTimer = null, netSolo = false; // netSolo = 名单说房间里真的只有这一页（自己跟电脑玩）：位置没有人收，就不送（以前一秒 17 包，手机的网络一直醒着）。别的讯息照送；有人进来，下一条位置马上就有
  function netPeers() { return Math.max(1, online.size || (S ? S.players.filter(p => !p.bot).length : 1)); }
  function netGap() { if (p2pAll()) return 33; const n = netPeers(); return n <= 1 ? 60 : Math.max(50, Math.ceil(1000 * n * (n - 1) / NET_BUDGET)); }
  const posKey = m => (m.t && (POS_T.has(m.t) || (m.t === 'bm' && 'x' in m)) ? m.t + ':' + (m.id || '') : null); // 位置这类：只要最新那个
  function bcast(payload) {
    if (!chan || !payload || (netSolo && online.size === 1 && (POS_T.has(payload.t) || payload.t === 'gom'))) return;
    const k = posKey(payload);
    const i = k ? outQ.findIndex(q => q.k === k) : -1;
    if (i >= 0) outQ[i].p = payload; else outQ.push({ k, p: payload });
    if (!outTimer) outTimer = setTimeout(netFlush, Math.max(0, outAt + netGap() - Date.now()));
  }
  function netFlush() {
    outTimer = null; if (!chan || !outQ.length) { outQ = []; return; }
    const b = outQ.map(q => q.p); outQ = []; outAt = Date.now();
    netOut({ b });
  }
  // ───── 直连（WebRTC）：手机跟手机直接讲，不用绕去服务器，快很多；连不到的人才走服务器 ─────
  const p2p = { peer: null, conns: {}, dial: {}, pend: {}, tries: {}, inPend: {}, gone: {}, ret: {}, hey: {}, room: '', ok: false }, netSeen = Object.create(null), netTop = Object.create(null);
  const p2pWait = n => Math.min(120000, 9000 * Math.pow(2, n || 0)); // 9s → 18s → 36s → 72s → 最多 2 分钟
  let netSeq = Math.floor(Math.random() * 1e9);
  const p2pId = pid => 'jkp4-' + String(code).replace(/[^a-zA-Z0-9]/g, '') + '-' + [...String(pid)].map(c => (/[a-zA-Z0-9]/.test(c) ? c : 'x' + c.charCodeAt(0).toString(36))).join('');
  const p2pPeers = () => [...online].filter(id => id !== me.id);
  const p2pOK = id => { const c = p2p.conns[id]; return !!(c && c.open && !(c._bk && p2pDown(c))); }; // 线断着、可是看到他在（_bk）= 直连死了：重打好以前当作直连不到，也走服务器。他切去别的 App 不算（没有 _bk），别人照样快
  const p2pAll = () => { const hs = p2pPeers(); return hs.length > 0 && hs.every(p2pOK); };
  function p2pWire(c, pid) {
    c.on('open', () => { try { const pc = c.peerConnection; pc.addEventListener('iceconnectionstatechange', () => { if (!/^(connected|completed)$/.test(pc.iceConnectionState)) c._bad = Date.now(); else c._bk = 0; if (p2p.conns[pid] === c && p2pDown(c)) p2pHey(pid); }); } catch { c._bad = Infinity; }
      const old = p2p.conns[pid]; p2p.conns[pid] = c; p2p.tries[pid] = 0; if (p2p.pend[pid] === c) delete p2p.pend[pid]; if (p2p.inPend[pid] === c) delete p2p.inPend[pid]; if (old && old !== c) { try { old.close(); } catch {} } if (S) render(); });
    c.on('open', () => p2pAsk(c)); c.on('data', d => p2pGot(c, d));
    const gone = () => { if (p2p.conns[pid] === c) { delete p2p.conns[pid]; if (S) render(); } };
    c.on('close', gone); c.on('error', gone);
  }
  // 名单上突然没有这个人：可能只是房间的线（Supabase）断了一下、几秒就回来，直连还好好的。以前马上把直连挂掉 → 他三四秒什么都听不到（2026-12-26 量过）。
  // 现在：线一直都通着的，先留最多 12 秒；他回来还是同一页（名单上的 pg 一样）就继续用。线断过、换了一页（重开网页）、旧版本没有 pg → 照旧马上挂掉重打
  const p2pPg = Math.random().toString(36).slice(2, 10), p2pKept = pid => !!(p2p.gone[pid] && p2p.gone[pid].keep);
  function p2pSweep() {
    const cut = (pid, c, o) => { if (c && p2p.conns[pid] === c) { delete p2p.conns[pid]; try { c.close(); } catch {} } if (o && mic.out[pid] === o) { delete mic.out[pid]; delete mic.st[pid]; try { o.close(); } catch {} } };
    for (const pid of new Set([...Object.keys(p2p.conns), ...Object.keys(mic.out), ...Object.keys(p2p.gone)])) {
      const c = p2p.conns[pid], o = mic.out[pid], g = p2p.gone[pid], pg = (MV.pres[pid] || {}).pg;
      if (online.has(pid)) { if (c && pg) c._pg = pg; if (g) { delete p2p.gone[pid]; if (g.keep && pg !== g.pg) cut(pid, g.c, g.o); if (!g.keep || pg !== g.pg) p2p.ret[pid] = 3; } continue; }
      const good = !!(c && c.open && c._pg && !(Date.now() - (c._bad || 0) < 40000) && (!o || mic.st[pid] === 'ok'));
      if (!g) p2p.gone[pid] = { at: Date.now(), c, o, pg: c && c._pg, keep: good }; else if (g.keep && (!good || Date.now() - g.at > 12000)) g.keep = false;
      if (!p2pKept(pid)) cut(pid, c, o);
    }
  }
  // 断网半分钟再回来：旧的线会一直停在 disconnected，手机不会说它死了，也不会自己好（2026-12-26 量过，一分钟后还是这样）→ 声音和游戏都一直经服务器。
  // 只看「断了多久」就重打也不行：他只是切去别的 App，回来线会自己通。所以要先看到「他回来了」（他又回报、又更新名单，或我自己的房间线接回来），再等 4 秒，线还是断的才重打
  const p2pDown = c => !!(c && c.peerConnection && c.peerConnection.iceConnectionState === 'disconnected');
  function p2pBack(pid) { // 看到他回来了：断着的线记下时间。他还切在别的 App（au 2）不算，等他真的回来才开始数
    const hid = (MV.pres[pid] || {}).au === 2; let n = 0;
    for (const [c, b] of [[p2p.conns[pid], 1], [mic.out[pid], 2]]) if (hid) { if (c) c._bk = 0; } else if (p2pDown(c) && !c._bk) { c._bk = Date.now(); n = 1; if (b === 1 || c._dAt) p2p.ret[pid] |= b; }
    if (n) { netAgain(); setTimeout(p2pDial, 4100); }
  }
  const p2pDead = c => !!(c && c._bk && Date.now() - c._bk > 4000 && p2pDown(c));
  // 他一回来就重打的那一通，可能刚好碰到他在换介绍人那条线，丢了，没有人接：以前要再等 11 到 14 秒（声音）、18 到 22 秒（资料线）。
  // 现在 4 秒还没有人接就马上再打一次。他回来一次，声音和资料各只多打这一次（p2p.ret：1 资料 2 声音，用掉就没有），原本下一轮的时间不变，所以不会一直打
  const p2pOnce = (nc, pid, b) => { if (p2p.ret[pid] & b) { p2p.ret[pid] &= ~b; nc._re = Date.now(); setTimeout(p2pDial, 4100); } };
  const p2pLost = nc => !!(nc && nc._re && Date.now() - nc._re > 4000 && (nc.peerConnection || {}).signalingState === 'have-local-offer'); // 已经有回答、正在接的不算
  // 我自己回来了（房间线接回来、网络回来）：换了网络地址的话，跟 PeerJS 的那条线会死掉可是不会讲，打出去、打进来都没有人收到。1.5 秒后还有人没有直连就换一条新的（要比 4 秒的重打早，不然刚打出去的会跟旧的那条一起丢掉），接好会自己重打（只换介绍人那条，通着的声音和资料线不受影响）
  function p2pMine() {
    p2p.mineAt = Date.now(); p2pPeers().forEach(p2pBack); clearTimeout(p2p.mineT); const peer = p2p.peer;
    p2p.mineT = setTimeout(() => { if (p2p.peer !== peer || !peer || peer.destroyed || peer.disconnected || !p2p.ok) return; if (p2pPeers().some(id => { const c = p2p.conns[id]; return !(c && c.open) || p2pDown(c); })) try { peer.disconnect(); } catch {} }, 1500);
  }
  function p2pDial() { // 两个人里 id 比较小的那个负责打过去
    if (!p2p.ok || !p2p.peer || p2p.peer.destroyed || !code) return;
    p2pSweep();
    for (const pid of p2pPeers()) {
      const c = p2p.conns[pid], ag = !!p2p.dial[pid] && p2pLost(p2p.pend[pid]); if ((c && c.open && !p2pDead(c)) || me.id > pid || (!ag && Date.now() - (p2p.dial[pid] || 0) < p2pWait(p2p.tries[pid]))) continue;
      if (!ag) { if (p2p.dial[pid]) p2p.tries[pid] = (p2p.tries[pid] || 0) + 1; p2p.dial[pid] = Date.now(); }
      const old = p2p.pend[pid]; if (old && !old.open) { try { old.close(); } catch {} } // 上一条没接通：挂掉再打
      try { const nc = p2p.peer.connect(p2pId(pid), { reliable: true, serialization: 'json', metadata: { pid: me.id } }); if (nc) { p2p.pend[pid] = nc; p2pWire(nc, pid); if (!ag) p2pOnce(nc, pid, 1); } } catch {}
    }
    try { micSync(); } catch {} // 开着麦：新来的人也打给他
  }
  async function p2pStart() {
    if (OFF) return; // 离线：只有自己
    const room = code; if (!room || p2p.room === room) return; p2pStop(); p2p.room = room;
    for (let n = 0; !(await loadPeer()); n++) { // 进房间那一刻网络抖一下：以前就整场没有直连。现在隔 3、6、12…最多 30 秒再载一次
      p2p.err = 'PeerJS 载入失败'; await new Promise(r => setTimeout(r, Math.min(30000, 3000 * Math.pow(2, n)))); if (p2p.room !== room || code !== room) return;
    }
    if (p2p.room !== room || code !== room) return;
    let re = 0, rn = 0, rt = 0; // rn = 跟 PeerJS 服务器断线后试了几次
    const mk = () => { try {
      const peer = (p2p.peer = new Peer(p2pId(me.id), { debug: 0 }));
      peer.on('open', () => { if (p2p.peer !== peer) return; p2p.ok = true; p2p.err = ''; if (rn) { p2p.tries = {}; p2p.dial = {}; mic.tries = {}; for (const c of Object.values(mic.out)) if (!c.open) c._t = 0; } rn = 0; p2pDial(); }); // 接回来：之前断网时加长的等待全部归零，还没有人接的那几通马上重打（多半跟旧的那条线一起丢了）
      peer.on('connection', c => { const pid = c.metadata && c.metadata.pid; if (!pid) return; const old = p2p.inPend[pid]; if (old && old !== c && !old.open) { try { old.close(); } catch {} } p2p.inPend[pid] = c; p2pWire(c, pid); });
      peer.on('call', c => micOnCall(c)); // 🎤 有人开麦
      // 断线：第一次马上接，之后隔 1、2、4…最多 15 秒。以前没有等：没网络时 WebSocket 一开就断，变成一秒重连几十上百次（手机烫）
      const again = () => { clearTimeout(rt); rt = 0; if (p2p.peer !== peer || peer.destroyed || !peer.disconnected) return; try { peer.reconnect(); } catch {} };
      peer.on('disconnected', () => { if (p2p.peer !== peer || rt) return; rt = setTimeout(again, rn ? Math.min(15000, 1000 * Math.pow(2, rn - 1)) : 0); rn++; });
      p2p.redo = again; // 网络回来 / 回到这个画面：不用等
      peer.on('error', e => { p2p.err = (e && (e.type || e.message)) || 'error';
        // 重开网页：旧的那一页还没让出这个号码（unavailable-id）→ 以前就整场没有直连。现在等一下再试，最多 5 次，越等越久，旧的先关掉
        if (e && e.type === 'unavailable-id' && p2p.peer === peer && re < 5) setTimeout(() => { if (p2p.peer !== peer || p2p.room !== room || code !== room) return; try { peer.destroy(); } catch {} mk(); }, 2500 * ++re); });
    } catch {} };
    mk();
  }
  window.addEventListener('online', () => { if (p2p.redo) p2p.redo(); p2pMine(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && p2p.redo) p2p.redo(); });
  function p2pStop() { try { micReset(); } catch {} try { p2p.peer && p2p.peer.destroy(); } catch {} p2p.peer = null; p2p.conns = {}; p2p.dial = {}; p2p.pend = {}; p2p.tries = {}; p2p.inPend = {}; p2p.gone = {}; p2p.ret = {}; p2p.hey = {}; netKept = []; netSlowQ = []; clearTimeout(netSlowT); netSlowT = 0; netSlowZ.clear(); p2p.room = ''; p2p.ok = false; }
  function netOut(body) { // 直连到的人走直连；有人直连不到才再走服务器（收到两次的会被丢掉）
    if (!chan) return; const pkt = { f: me.id, q: ++netSeq, ...body }, hs = p2pPeers(); let miss = !hs.length, sus = 0;
    for (const id of hs) { const c = p2p.conns[id]; if (c && c.open) { try { c.send(pkt); } catch { miss = true; } } if (!p2pOK(id)) miss = true; else if (c._sd && !p2pDown(c)) sus = 1; }
    p2p.txAt = Date.now(); p2pWatch();
    if (body.b && S) { const L = body.b.filter(m => m && NET_KEEP.has(S.game + ':' + m.t)); if (L.length) { netKept.push([Date.now(), pkt.q, netKey(), L]); if (netKept.length > 40) netKept.splice(0, 20); } }
    if (miss) { try { chan.send({ type: 'broadcast', event: 'g', payload: pkt }); } catch {} } else if (sus && body.b) netSlow(pkt);
  }
  // 👂 直连死了，手机自己要五秒才写断，那几秒别人停在原地。所以玩的时候自己听：平常一直有讯息、或我一直在送，他突然 0.6 秒没有声音 → 经直连问一声「在吗」（pi），他的手机马上答（po）。
  // 有答 = 他只是站着不动，没有事，服务器 0 条。没有答 = 线多半死了：经服务器讲一声「我听不到你」（跟补送同一条，多一个 z = 听不到谁）。
  // 听到有人讲听不到我（_sd）= 他还在，可是我的直连他收不到 → 我送给他的同时走服务器（netSlow），一直到直连有答为止。我自己听不到他，不会自己开始送：他可能整个断网，送了也没有人收。
  // 真的写断了（p2pDown）就交回给原本的做法（_bk）。旧版的手机不会答，也没有问过我（_pp），不会被怀疑。
  const P2P_Q = 600, P2P_W = 700; let ckT = 0, ckAt = 0, ckG = 0, ckG0 = 0;
  const p2pAsk = c => { c._pi = c._pi || Date.now(); c._pa = Date.now(); try { c.send({ f: me.id, b: [], pi: c._pa }); } catch {} };
  function p2pGot(c, d) {
    const now = Date.now(); c._rn = now - (c._rx || 0) > 500 ? 1 : (c._rn || 0) + 1; c._rx = now; c._pi = c._sq = 0;
    if (isO(d) && d.pi) { c._pp = 1; try { c.send({ f: me.id, b: [], po: d.pi }); } catch {} return; }
    if (isO(d) && d.po) { c._pp = 1; c._rn = 0; c._sd = 0; const r = now - d.po; if (r >= 0 && r < 20000) c._rt = Math.max(r, (c._rt || 0) * 0.9); return; } // 有答 = 两边都通；_rt = 来回要多久，慢的网络等久一点才怀疑
    p2pWatch(); netIn(d);
  }
  const p2pWatch = () => { if (!ckT) { ckAt = Date.now(); ckT = setTimeout(p2pCheck, 200); } }; // 有人在送才看，大家都安静就停，不会一直醒着
  function p2pCheck() {
    ckT = 0; const now = Date.now(), late = now - ckAt > 600, tx = now - (p2p.txAt || 0) < 600, bad = [], me1 = p2pMe(); let on = 0; ckAt = now; // late：我自己的画面卡住了，不是他没有声音
    if (!chan || document.hidden || !S || S.phase !== 'play') return; if (ckG !== S.gid) { ckG = S.gid; ckG0 = now; } const load = now - ckG0 < 3000; // 刚开局大家的手机在载地图，会卡一两秒
    for (const id of p2pPeers()) {
      const c = p2p.conns[id]; if (!c || !c.open || !c._pp) continue;
      if (late || load || awHid[id] || (MV.pres[id] || {}).au === 2 || p2pDown(c)) { if (!late) c._sd = c._rn = 0; c._pi = c._sq = 0; c._rx = now; if (tx || late) on = 1; continue; }
      if (c._sq || c._sd) { on = 1; if (now - c._pa > 700) p2pAsk(c); if (!c._sd && (me1 ? c._nn < 9 && now - c._nt > 450 : c._nn < 3 && now - c._nt > 1100)) bad.push(id); } // 直连通了没有：一直问到有答。讲了没有人回（他刚好断网）：再讲两次
      else if (c._pi) { on = 1; if (now - c._pi > Math.max(P2P_W, (c._rt || 0) * 2 + 300)) { c._sq = now; c._nn = 0; bad.push(id); } }
      else if (tx || c._rn >= 5) { on = 1; if (now - c._rx > P2P_Q) p2pAsk(c); }
    }
    if (bad.length) p2pTell(bad); if (on) { ckT = setTimeout(p2pCheck, 200); }
  }
  // 直连的人全部一起没有声音 = 多半是我自己换了网络（Wi-Fi 变流量），不是他们。那时候别人讲「听不到你」我收不到（房间的线还没接回来），以前要等手机写断，别人看我停五秒。
  // 所以：讲「听不到你们」讲密一点（0.45 秒一次，最多 9 次），服务器说收到了 = 我的网络是通的，马上开始经服务器多送一份，跟 p2pTold 一样，直连有答或写断就停。没有收到 = 我还没有网络，不送
  const p2pMe = () => { let n = 0; for (const id of p2pPeers()) { const c = p2p.conns[id]; if (!c || !c.open || !c._pp || awHid[id] || (MV.pres[id] || {}).au === 2) continue; if (!c._sq && !c._sd && !p2pDown(c)) return false; n++; } return n > 0; };
  function p2pTell(ids) {
    for (const id of ids) { const c = p2p.conns[id]; c._nt = Date.now(); c._nn = (c._nn || 0) + 1; } const to = chan; let r; try { r = chan.send({ type: 'broadcast', event: 'g', payload: { f: me.id, q: ++netSeq, r: [], z: ids } }); } catch {}
    if (p2pMe()) Promise.resolve(r).then(ok => { if (ok !== 'ok' || chan !== to || !p2pMe()) return; let n = 0; for (const id of ids) { const c = p2p.conns[id]; if (c && c._sq && !c._sd && !p2pDown(c)) { c._sd = Date.now(); n = 1; } } if (n) for (const [q, b] of netHold(netKey())) netSlow({ q, b }); }, () => {});
  }
  function p2pTold(id, ack) { // 他经服务器讲：听不到我（z）；或他回我「我还在」（y，不用再回，不然两边会一直回来回去）
    const c = p2p.conns[id], now = Date.now(); if (!c || !c.open || !c._pp || p2pDown(c) || document.hidden || (ack ? !c._sq || c._sd : now - (c._st || 0) < 900)) return;
    if (!c._sd) { p2pAsk(c); p2pWatch(); } c._sd = now; if (!ack) { c._st = now; netSlowZ.add(id); }
    for (const [q, b] of netHold(netKey())) netSlow({ q, b }); netSlowGo(); // 他还在：刚才那几下打中、抢到一起补，放在同一包
  }
  // 怀疑的那几秒：直连照样送（别人不可以变慢），服务器照人数算好的间隔送一包，位置只留最新。每一下带原本的号码，两边都收到不会算两次。存档（s）不用，数据库会通知；相机的图太大，不送
  let netSlowQ = [], netSlowT = 0, netSlowAt = 0; const netSlowZ = new Set();
  function netSlow(pkt) {
    for (const m of pkt.b) { if (!m || m.t === 'fc' || netSlowQ.some(x => x[1] === m)) continue; const k = posKey(m); if (k) netSlowQ = netSlowQ.filter(x => x[2] !== k); netSlowQ.push([pkt.q, m, k]); } if (netSlowQ.length) netSlowGo();
  }
  function netSlowGo() {
    if (netSlowT) return; const n = netPeers(), gap = Math.max(50, Math.ceil(1000 * n * (n - 1) / NET_BUDGET)), w = netSlowAt + gap - Date.now(); // 第一包：人多时大家错开一点，不要同一刻一起挤
    netSlowT = setTimeout(() => { netSlowT = 0; netSlowAt = Date.now(); const u = [], z = [...netSlowZ]; netSlowZ.clear(); netSlowQ.sort((a, b) => a[0] - b[0]); for (const [q, m] of netSlowQ) { const l = u[u.length - 1]; if (l && l[0] === q) l[1].push(m); else u.push([q, [m]]); } netSlowQ = [];
      if (chan && (u.length || z.length)) try { chan.send({ type: 'broadcast', event: 'g', payload: { f: me.id, q: ++netSeq, k: netKey(), b: [], u, y: z } }); } catch {} }, w > 0 ? w : Math.random() * Math.min(gap, 400));
  }
  // 📮 直连死了要五秒左右手机才知道，那几秒送的还在旧的线里，重打就不见了。会影响输赢、大家看到不一样的那几种（打中、抢到、谁倒下）留 8 秒，
  // 知道线断了、他回来了、我回来了的时候，经服务器再给一次（很多下包成一条）。每一下带原本的号码 q，收过的不会算两次；换了一局 / 一回合的不要。位置不用留：下一个就补上。旧版看不懂 r，当作没有。
  // 加新的：迟几秒到也没关系的才可以放（子弹、丢东西、跟时间有关的不要）；自己会再送的不用放（rush、blast、crew、mozzie）
  const NET_KEEP = new Set('hook:gox hook:goi street:sfh street:sfko brawl:bh brawl:bk brawl:bw brawl:bc tetris:tg mole:mh mole:mw flap:fd snake:sd shoot:kill draw:ds draw:dc draw:du draw:dg mini:mp tug:tg cam:fk hao:hk hao:hpk zap:zph zap:zpm snipe:zjd snipe:zjp snipe:zjpi snipe:zjrvd horde:hrh horde:hre hide:hidp hide:hidh bond:bndx bond:bnds bond:bnde'.split(' '));
  let netKept = []; const netKey = () => { const g = S && S.phase === 'play' && S.g; return g ? [S.game, S.gid, g.seed, g.round, g.stage, g.rn, g.ph].join() : ''; };
  const netHold = k => (k ? netKept.filter(x => x[2] === k && Date.now() - x[0] < 8000 && (x[4] = (x[4] || 0) + 1) < 4).map(x => [x[1], x[3]]) : []);
  let netAg = 0; function netAgain() { // 同一刻几条线一起断：只送一条。每一下最多再给三次，不会一直送
    if (netAg) return; netAg = 1; Promise.resolve().then(() => { netAg = 0; if (!chan) return; const k = netKey(), L = netHold(k);
      try { chan.send({ type: 'broadcast', event: 'g', payload: { f: me.id, q: ++netSeq, k, r: L } }); } catch {} });
  }
  function p2pHey(pid) { // 我跟他的线断了：我还在的话讲一声（顺便补送），他那边就知道是线死了、不是我走了。以前只等「他回来」：断一两秒换了网络（Wi-Fi 变流量），回来的时候线还没写断，就没有人重打
    if (document.hidden) return; if (Date.now() - (p2p.hey[pid] || 0) < 12000) p2pBack(pid);
    netAgain(); if (Date.now() - (p2p.mineAt || 0) < 20000) { p2pMine(); p2p.mineAt = 0; } // 我刚换了网络：那时候线还没写断，跟介绍人的那条没有换到，现在换（不换的话重打的没有人收到）
  }
  function netIn(pkt, srv) {
    if (!isO(pkt)) return;
    if (typeof pkt.f === 'string' && pkt.q) { const s = netSeen[pkt.f] || (netSeen[pkt.f] = []); if (s.includes(pkt.q)) return; s.push(pkt.q); if (s.length > 1500) s.splice(0, 500); } // 记久一点：断着的线自己接回来，会把十几秒前的再送一次
    if (srv && pkt.f !== me.id) for (const L of [pkt.z, pkt.y]) if (Array.isArray(L) && L.includes(me.id)) p2pTold(pkt.f, L === pkt.y);
    if (Array.isArray(pkt.u)) { let t = 0; const same = pkt.k === netKey(); /* 换了一局、一回合：迟到的打中不要，位置照收 */ for (const x of pkt.u) if (Array.isArray(x) && Array.isArray(x[1]) && (same || x[1].every(m => isO(m) && posKey(m)))) { t = Math.max(t, +x[0] || 0); netIn({ f: pkt.f, q: x[0], b: x[1] }); } if (t && typeof pkt.f === 'string') netTop[pkt.f] = t; return; }
    if (Array.isArray(pkt.r)) { if (srv && pkt.f !== me.id) { p2p.hey[pkt.f] = Date.now(); p2pBack(pkt.f); } if (pkt.r.length && pkt.k === netKey()) for (const x of pkt.r) if (Array.isArray(x) && Array.isArray(x[1])) netIn({ f: pkt.f, q: x[0], b: x[1] }); return; }
    if (pkt.s) { if (pkt.s.c !== code) return; if (pkt.s.pv) { if (pkt.s.v === ver + 1) provShow(pkt.s.st); } else if (pkt.s.v > ver) applyState(pkt.s.st, pkt.s.v, 1); return; } // 新状态：比等数据库通知快
    if (pkt.e) { fx.emoji(pkt.e.e, pname(pkt.e.id), pcolor(pkt.e.id)); return; }
    const G = S && S.phase === 'play' && GAMES[S.game]; if (!G || !G.onMsg) return;
    const old = netTop[pkt.f] - pkt.q, dead = old > 0 && old < 3000; // 直连自己接回来，会把旧的位置一次倒出来：服务器已经给过更新的，旧位置不要，不然他会退回去一下
    for (const m of Array.isArray(pkt.b) ? pkt.b : [pkt]) { try { if (isO(m) && !(dead && posKey(m))) G.onMsg(netClean(m)); } catch (e) { console.error(e); } }
  }
  // 免费服务器一秒最多 100 条消息：人越多，每个人发得越慢
  const netHz = n => clamp(Math.floor(64 / Math.max(1, n)), 4, 12);
  let lastEmoji = 0;
  function sendEmoji(e) {
    const now = Date.now(); if (now - lastEmoji < 600) return; lastEmoji = now;
    fx.emoji(e, me.name, pcolor(me.id));
    if (chan) { try { chan.send({ type: 'broadcast', event: 'e', payload: { id: me.id, e } }); } catch {} }
  }
  function leaveRoom(keepLast) {
    if (chan) { try { sb.removeChannel(chan); } catch {} }
    chan = null; clearInterval(poll); poll = null; clearTimeout(outTimer); outTimer = null; outQ = []; p2pStop();
    clearTimeout(provT); provT = null; Sreal = null;
    code = null; S = null; V = null; rows = []; online = new Set(); netSolo = false; role = null; ui = {}; hostGoneSince = 0; // 上一间的房主不见多久，不可以算到新的房间
    if (!keepLast) store.del('pg.lastRoom');
    if (typeof stopAllGames === 'function') stopAllGames(); peekReset(''); // 翻开过的牌也忘掉：下一间房的局号又从 1 开始，会当成同一副牌，一发下来就是翻开的
  }

  // ⏱ 房间的钟：每部手机的时间可能差几十秒（自己调过、没有自动对时）。写进房间状态的时间（g.at、g.end、g.st0…）和拿来比的「现在」一律用 rNow()，不可以用 Date.now()。
  // 每次存房间都带一个 clk（那一刻房间几点）。别人收到就知道自己差多少：路上一定会慢一点，所以取最大的那次 = 最准。旧版手机不会更新 clk，同一个 clk 只看一次。
  let ckOff = 0, ckHas = 0, ckLow = 0, ckLast = 0, ckRoom = null;
  const rNow = () => (ckJump(), Date.now() + ckOff);
  // 玩到一半手机自动对时，Date 会突然跳几十秒（performance 不会跳）：跳多少就补回多少，房间几点不变。以前往前跳的人一存，全部人的倒数都少 40 秒。
  // 锁屏回来多出来的时间，分不出是睡掉的还是跳的（iPhone 锁屏时 performance 会停）：先不动，等别人送来的时间再对（ckAsk），对好之前不写 clk 给别人。
  let ckD = Date.now() - performance.now(), ckHid = false, ckAsk = null;
  function ckMove(k) { ckOff -= k; if (ckHas) store.set('pg.clk', { c: code, o: ckOff }); for (const [v, r] of atMap) atMap.set(v, r + k); for (const n of ['pg.at', 'pg.tk']) { const o = store.get(n, null); if (o) store.set(n, Object.fromEntries(Object.entries(o).map(([v, r]) => [v, r + k]))); } }
  function ckJump() { const d = Date.now() - performance.now(), k = d - ckD, hid = ckHid; ckHid = !!document.hidden; if (Math.abs(k) < 1500) return; ckD = d; if (k > 0 && hid) ckAsk = { t: performance.now(), m: -Infinity }; else ckMove(k); }
  function ckIn() { if (ckRoom === code) return; const o = store.get('pg.clk', null); ckRoom = code; ckLast = ckLow = 0; ckHas = o && o.c === code && isFinite(o.o) ? 1 : 0; ckOff = ckHas ? +o.o : 0; } // 重开网页：接着用自己记着的
  function ckSee(st, live) { // live = 别人刚刚才送来的；从数据库读的可能是很久以前存的，只能当「至少差这么多」
    ckIn(); ckJump(); const c = st && st.clk; if (!(c > 0) || c === ckLast) return; ckLast = c; const d = Math.round(c - Date.now()), was = ckOff;
    if (ckAsk && live) { ckAsk.m = Math.max(ckAsk.m, d); if (performance.now() - ckAsk.t > 2500) { const m = ckAsk.m; ckAsk = null; if (ckOff - m > 1500) return ckMove(ckOff - m); } } // 刚醒来头两秒收到的是睡着时积下来的，不可以当真
    if (ckHas) ckOff = Math.max(ckOff, d); else if (live) { ckOff = ckLow ? Math.max(ckOff, d) : d; ckHas = 1; } else if (d > ckOff) { ckOff = d; ckLow = 1; } else return;
    if (ckHas && (ckOff !== was || !was)) store.set('pg.clk', { c: code, o: ckOff });
  }
  function ckPut(st) { ckIn(); ckJump(); if (ckAsk && st.clk) return; if (ckHas || st.hostId === me.id) { if (!ckHas) { ckHas = 1; store.set('pg.clk', { c: code, o: ckOff }); } st.clk = rNow(); } } // 还不知道房间几点的人不可以乱写。没有钟也只有房主可以开：房主是旧版时没有钟，时间快的客人先存一次，大家会跟着他快 40 秒

  // 「先给你看」：房主一改就直接传给大家先画出来，不用等数据库（那一下要 0.2 秒）。真的存进去之后会再对一次；1.5 秒没对上就退回去。
  let Sreal = null, provT = null;
  function provDrop() { clearTimeout(provT); provT = null; if (Sreal) { S = Sreal; Sreal = null; return true; } return false; }
  function provShow(st) { if (busy || !S || !stOK(st)) return; ckSee(st, 1); if (!Sreal) Sreal = S; S = netClean(st); clearTimeout(provT); provT = setTimeout(() => { if (provDrop()) render(); }, 1500); netDraw(); }
  const netDraw = () => { try { render(); } catch (e) { console.error(e); } }; // 别人传来的那份画不出来：留在上一个画面，等下一份。以前会整个停住，进房间的人一直转圈
  function applyState(st, v, live) {
    if (!stOK(st)) return; ckSee(st, live);
    clearTimeout(provT); provT = null; Sreal = null;
    if (S && S.phase !== 'play') atJoin = -1e9; // 在大厅就进来了：接下来开始的都是亲眼看到的
    const was = role; S = netClean(st); ver = v;
    role = S.hostId === me.id ? 'host' : 'guest';
    if (was && was !== role) invalidate(); // 换了房主：整个重画一次，新房主的手机才会接手计时、帮电脑出手
    netDraw();
  }

  // 网络抖一下：同一份再送几次（0.4 / 1.2 / 2.5 秒），不要一失败就把人家刚按的丢掉。一次最多等 6 秒，不然换 wifi 时会永远卡在「存着」、之后什么都按不动
  const netErr = e => !!e && (!e.code || /fetch|network|load failed|timeout/i.test(e.message || ''));
  const netRace = p => { let t; return Promise.race([Promise.resolve(p).catch(e => ({ data: null, error: { message: String(e) } })), new Promise(r => (t = setTimeout(() => r({ data: null, error: { message: 'timeout' } }), 6000)))]).finally(() => clearTimeout(t)); };
  const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(q => [q, x[q]])) : x)); // 数据库会换栏位的次序，所以排好再对
  let netToast = 0, netFail = 0, svLost = 0; // svLost：太多人同时按，抢了 12 次都没存到的次数
  // 改状态 → 写回服务器（同时有人改就拿新的再做一次）
  async function save(mutate) {
    if (!S || !code) return false;
    const nf = netFail, c0 = code; while (busy) { await new Promise(r => setTimeout(r, 40)); }
    if (!S || code !== c0 || nf !== netFail) return false; // 等的时候换了房间：这一下是上一间的，不可以改到新的房间。断网时，排在后面的（多半是计时器）不要一个一个再等四秒
    busy = true; provDrop();
    try {
      for (let tries = 0; tries < 12; tries++) {
        const next = JSON.parse(JSON.stringify(S)), base = ver, c = code, prev = S;
        if (mutate(next) === false) { if (tries) render(); return false; } ckPut(next);
        { const sk = chxSkins(next.players, next.phase === 'lobby'); for (const p of next.players) if (p.ch || p.bot) p.sk = sk[p.id]; } // 每个人的人物和颜色：分好就跟着房间走，同一个人物自动不同颜色
        { const was = role; S = next; role = S.hostId === me.id ? 'host' : 'guest'; if (was && was !== role) invalidate(); } render(); // 自己先看到（不用等服务器），冲突了下面会拿新的重做
        if (!tries && (p2pAll() || window.__jkProv)) { try { const js = JSON.stringify(next); if (js.length < 40000) netOut({ s: { c, v: base + 1, st: next, pv: 1 } }); } catch {} }
        let data, error, again = false;
        for (const w of [0, 400, 1200, 2500]) {
          if (w) { again = true; await new Promise(r => setTimeout(r, w)); if (code !== c) return false; }
          ({ data, error } = await netRace(sb.from('ndg_rooms').update({ state: next, ver: base + 1, updated_at: new Date().toISOString() }).eq('code', c).eq('ver', base).select('ver')));
          if (code !== c) return false;
          if (!netErr(error)) break;
        }
        if (error) { // 真的送不出去：画面退回去（不要骗人说按到了），讲一次就好
          netFail++; if (Date.now() - netToast > 5000) { netToast = Date.now(); fx.toast(netErr(error) ? '📶 网络断了一下，刚才那下没送到，再按一次' : '存不进去：' + error.message); }
          if (ver === base) { S = prev; role = S.hostId === me.id ? 'host' : 'guest'; ver = base - 1; render(); } refresh(); return false;
        }
        if (data && data.length) { if (base + 1 >= ver) { ver = base + 1; S = next; } try { const js = JSON.stringify(next); if (js.length < 40000) netOut({ s: { c, v: base + 1, st: next } }); } catch {} return true; }
        await new Promise(r => setTimeout(r, 60 + Math.random() * 160));
        const fresh = await netRace(sb.from('ndg_rooms').select('state,ver').eq('code', c).maybeSingle());
        if (code !== c) return false;
        if (again && fresh.data && fresh.data.ver === base + 1 && canon(fresh.data.state) === canon(next)) { S = netClean(fresh.data.state); ver = base + 1; return true; } // 其实上一次已经存到，只是回条丢了：不要再做一次
        if (!fresh.data && ver === base) S = prev; // 拿不到新的：从没改过的那份再做，不可以叠上去变成按两次
        if (fresh.data) { S = stOK(fresh.data.state) ? netClean(fresh.data.state) : prev; /* 坏的那份：用没坏的盖回去 */ ver = fresh.data.ver; role = S.hostId === me.id ? 'host' : 'guest'; }
      }
      svLost++; fx.toast('太多人同时按，再按一次');
      return false;
    } finally { busy = false; try { if (S && code) statRec(S); } catch (e) { console.error(e); } }
  }

  // 一定要存进去的（这局结束、谁倒下了）：断网就每秒再试，直到存到、这局换了、或 keep() 说不用了。普通的 save 失败一次就算了，计时器不会再叫第二次
  async function saveSure(mutate, keep) {
    const c = code, gid = S && S.gid;
    for (;;) {
      let no = false; const ok = await save(st => { const r = st.gid !== gid ? false : mutate(st); no = r === false; return r; });
      if (ok || no) return ok;
      await new Promise(r => setTimeout(r, 1000));
      if (code !== c || !S || S.gid !== gid || S.phase !== 'play' || (keep && !keep())) return false;
    }
  }

  // 同样一定要存进去，但是「加一分、扣一条命」这种做两次就错的：每一次带一个号码，已经算过的不会再算
  function saveOne(mutate, keep) {
    const k = Math.random().toString(36).slice(2, 8);
    return saveSure(st => { const g = st.g; if (!g || (g.sk || []).includes(k) || mutate(st) === false) return false; g.sk = [...(g.sk || []).slice(-9), k]; }, keep);
  }

  // 报名的人还没进 players 的，房主帮他们加进去
  function syncPlayers() {
    if (!S) return;
    const need = rows.some(r => { const p = S.players.find(x => x.id === r.pid); return !p || p.name !== r.name; });
    if (!need) return render();
    save(st => {
      let ch = false;
      for (const r of rows) {
        const p = st.players.find(x => x.id === r.pid);
        if (p) { if (p.name !== r.name) { p.name = r.name; ch = true; } }
        else { if (st.players.length >= MAX) { const i = st.players.findIndex(q => !seatIn(st, rows, q) && !isOn(q.id) && !(st.phase === 'play' && ((st.g || {}).ids || []).includes(q.id))); if (i >= 0) st.players.splice(i, 1); } // 满了：让早就走掉的人把位子让出来
          if (st.players.length >= MAX) continue; st.players.push({ id: r.pid, name: r.name, chips: st.startChips }); if (st.out) st.out = st.out.filter(x => x !== r.pid); ch = true; }
      }
      return ch;
    });
  }

  // 同名的人：第二个显示「阿明 2」，不然对阵表、选队、排行看不出是谁。只改画面，不写回房间（旧版手机会一直改回来），战绩照用他自己的名字
  const nmUniq = L => { const all = new Set(L.map(p => p.name)), saw = new Set(); return L.map(p => { let n = p.name; if (saw.has(n)) { const b = isBot(p.id) ? '电脑' : n; let k = isBot(p.id) ? 1 : 2; while (all.has(b + ' ' + k)) k++; n = b + ' ' + k; all.add(n); } saw.add(n); return n; }); };
  function viewFor(pid) {
    const nm = nmUniq(S.players), players = S.players.map((p, i) => ({ ...p, name: nm[i], online: isOn(p.id) }));
    const base = { ...S, players, you: pid };
    if (S.phase === 'play' && GAMES[S.game]) { try { base.g = GAMES[S.game].view(S, pid); } catch (e) { console.error(e); base.broken = true; } }
    return base;
  }

  // 今晚排行：每个游戏的前三名拿 3 / 2 / 1 分
  // 比分模式：同一个游戏连玩几局，每局赢的人 +1（团队赢就整队 +1）
  function matchWin(st, ids) {
    const m = st.match; if (!m || m.game !== st.game || m.gid === st.gid || !ids.length) return;
    m.gid = st.gid; ids.forEach(id => { m.score[id] = (m.score[id] || 0) + 1; });
    m.last = ids.slice(); if (m.n && m.round >= m.n) m.done = true;
  }
  // 🏆 对决模式：随机几个小游戏连着玩，每场照名次拿分（第一 5、第二 3、第三 2、其他有上榜的 1），最后看总分
  const CUP_POOL = ['fruit', 'stack', 'catch', 'tiles', 'dino', 'miner', 'eye', 'sprint', 'redlight', 'archery', 'brawl', 'snake', 'flap', 'mole', 'slope', 'sumo', 'tetris', 'chairs', 'balloon', 'quiz', 'emoji', 'guessnum', 'seven', 'mini', 'shoot', 'rps', 'numbomb', 'slap', 'angpao', 'wall', 'crown'];
  const CUP_PTS = [5, 3, 2];
  function cupWin(st, ids, team) {
    const c = st.cup; if (!c || c.done || c.fin || c.games[c.i] !== st.game || !ids.length) return;
    c.fin = true; c.last = {};
    ids.forEach((id, i) => { const p = team ? 3 : CUP_PTS[i] || 1; c.last[id] = p; c.score[id] = (c.score[id] || 0) + p; });
  }
  function seatIds(st, max) { // 这一局谁上场：在线的人照坐位排。坐不下先请电脑让位（先跟电脑玩、朋友后来才到，朋友不会变成旁边看）
    const L = st.players.map(p => p.id).filter(isNear); for (let i = L.length - 1; i >= 0 && L.length > max; i--) if (isBot(L[i])) L.splice(i, 1); return L.slice(0, max);
  }
  function cupBegin(st) { // 开这一场（人数不够的游戏就跳过）
    const c = st.cup; if (!c) return false;
    for (; c.i < c.games.length; c.i++) {
      const G2 = GAMES[c.games[c.i]], ids = seatIds(st, G2 ? G2.max : 0) /* 跟 start 一样：按下一场的那一秒刚好闪断的人，照样有得玩 */; if (!G2 || ids.length < G2.min) continue;
      st.game = c.games[c.i]; st.phase = 'play'; st.gid = (st.gid || 0) + 1; c.fin = false; c.last = null; st.match = null;
      st.plays = st.plays || {}; st.plays[st.game] = (st.plays[st.game] || 0) + 1; st.g = G2.start(st, ids); return true;
    }
    c.done = true; c.fin = false; st.phase = 'lobby'; st.g = {}; return true;
  }
  function award(st, all) {
    matchWin(st, all.slice(0, 1)); cupWin(st, all);
    st.night = st.night || {};
    const ids = all.filter(id => !isBot(id)); // 今晚的分：真人里面排
    ids.slice(0, 3).forEach((id, i) => { st.night[id] = (st.night[id] || 0) + 3 - i; });
    if (ids[0] && ids[0] === all[0]) { st.wins = st.wins || {}; st.wins[ids[0]] = (st.wins[ids[0]] || 0) + 1; } // 拿第一的次数
    st.last = { game: st.game, top: ids.slice(0, 3) };
    stampRes(st, Object.fromEntries(ids.map(id => [id, all.indexOf(id) + 1]))); // 数据表记真的名次：电脑赢了，真人不可以写第一
  }
  // 这一局的结果（每个人的手机各自记自己的进数据表）：rank 1 = 第一 / 赢的那队，0 = 有玩没名次
  const resWho = (k, g) => (k === 'gomoku' || k === 'c4' ? g.p : k === 'street' ? g.pair : k === 'avalon' ? g.order : k === 'uno' || k === 'big2' ? g.seats : g.ids); // 真的有下场的人：旁边看的、排队等的不算；这几个游戏的名单不叫 ids
  function stampRes(st, rank) { const ids = ((st.g && resWho(st.game, st.g)) || Object.keys(rank)).filter(id => !isBot(id)); Object.keys(rank).forEach(id => { if (!isBot(id) && !ids.includes(id)) ids.push(id); }); const { old = [], ...was } = st.res || {}; st.res = { game: st.game, gid: st.gid || 0, t: Date.now(), ids, rank, old: (was.gid && (was.gid !== st.gid || Date.now() - was.t > 3000) ? [was, ...old] : old).slice(0, 3) }; } // old = 前面三局，给锁屏的人补；同一局马上再盖一次的（台球杯）不留

  const awardTeam = (st, ids, pts = 2) => { if (!(pts > 0)) return stampRes(st, {}); /* 合作拿 0 分 = 有玩，不是大家赢 */ matchWin(st, ids); cupWin(st, ids, true); st.night = st.night || {}; ids.forEach(id => { if (!isBot(id)) st.night[id] = (st.night[id] || 0) + pts; }); st.last = { game: st.game, top: ids.slice(0, 3) }; stampRes(st, Object.fromEntries(ids.map(id => [id, 1]))); };

  // 删名单 / 删房间：网络抖一下就再送，回「有没有问题」
  async function netDel(make) { let r; for (const w of [0, 500, 1500]) { if (w) await new Promise(z => setTimeout(z, w)); r = await netRace(make()); if (!netErr(r.error)) break; } return r.error; }
  // 我走了：报名那一行慢慢拿掉（没网就等一下再送），画面不用等。不拿掉的话，大家一直看到他「不在线」、还占一个位
  const offS = new Set();
  async function rowOff(c) { const id = me.id; offS.add(c); for (const w of [0, 3000, 8000, 20000, 60000]) { if (w) await new Promise(z => setTimeout(z, w)); if (!offS.has(c)) return; /* 又进来了 */ if (!(await netDel(() => sb.from('ndg_players').delete().eq('code', c).eq('pid', id)))) break; } offS.delete(c); }
  function goOut(to) { const c = code, stay = role === 'host' && c !== HALL; leaveRoom(); if (c !== to && !stay) rowOff(c); } // 从这间直接去另一间：先好好离开，不然两间都有他（线也开着两条）。房主走开，房间照旧留着

  // ───────── 大厅操作（房主） ─────────
  const lobby = {
    chips(v) {
      const n = clamp(Math.round(+v) || 100, 1, 100000);
      save(st => { st.startChips = n; st.players.forEach(p => (p.chips = n)); });
    },
    bot() {
      save(st => {
        if (st.players.length >= MAX) return false;
        let n = 1; while (st.players.some(p => p.name === '电脑 ' + n)) n++; // 请走电脑 1 再加：不可以有两个电脑 2
        st.players.push({ id: 'bot' + uid(), name: '电脑 ' + n, chips: st.startChips, bot: true });
      });
    },
    async kick(id) {
      if (id === S.hostId) return;
      if (!isBot(id)) { const c = code, bad = await netDel(() => sb.from('ndg_players').delete().eq('code', c).eq('pid', id)); if (code !== c) return; if (bad) return fx.toast('📶 网络不好，还没请 ' + pname(id) + ' 出去，再按一次'); /* 名单没拿掉就只改房间：四秒后他又被加回来 */ rowMin = rowN; rows = rows.filter(r => r.pid !== id); }
      save(st => { st.players = st.players.filter(p => p.id !== id); if (!isBot(id)) st.out = [...(st.out || []).filter(x => x !== id), id].slice(-30); }); // out = 房主请出去的人：他锁着屏的话，醒来看这个就知道不是被大厅自动收走的
    },
    cupStart(n) { save(st => { if (st.phase !== 'lobby') return false; const on = st.players.map(p => p.id).filter(isNear).length, ok = shuffle(CUP_POOL.filter(k => GAMES[k] && !admin.hidden.includes(k) && on >= GAMES[k].min)); if (ok.length < 2) return false; st.cup = { games: ok.slice(0, Math.min(+n || 5, ok.length)), i: 0, score: {}, done: false, fin: false, n0: Date.now() }; return cupBegin(st); }); },
    cupNext() { const i = S && S.cup ? S.cup.i : -1; save(st => { const c = st.cup; if (!c || c.done || c.i !== i /* 连按两下：第二下不算，不然会跳过一场 */) return false; c.i += 1; return cupBegin(st); }); },
    cupEnd() { save(st => { if (!st.cup) return false; st.cup = null; if (st.phase === 'play') { st.phase = 'lobby'; st.g = {}; } }); },
    match(n) { save(st => { st.match = n ? { game: st.game, n: +n, round: 0, score: {}, done: false } : null; }); },
    pickGame(g) { if (S.game !== g) save(st => { st.game = g; st.rdy = null; }); },
    ready() { // 房主按开始：先叫大家按「准备好」（只有自己一个真人就直接开）
      const G = GAMES[S.game];
      if (S.players.filter(p => isOn(p.id)).length < G.min) return fx.toast(G.name + ' 至少要 ' + G.min + ' 个在线的人');
      if (rdyNeed(S).length <= 1) return lobby.start();
      if (rmPreAll(S)) return lobby.start(); // 大家在房间里都先按了「准备好了」
      save(st => { if (st.phase !== 'lobby') return false; st.rdy = { at: Date.now(), ok: { ...rmPreOk(st), [me.id]: 1 } }; });
    },
    rdyOk() { save(st => { if (!st.rdy) return false; st.rdy.ok = { ...(st.rdy.ok || {}), [me.id]: 1 }; }); },
    rdyCancel() { save(st => { st.rdy = null; }); },
    async pickTeam(t) { // pickAt = 第几个选的（不用手机的时间：每台差几十秒，会搬错人）
      const ok = await save(st => { if (st.phase !== 'lobby') return false; const at = st.pickAt || {}; st.pickTeam = { ...(st.pickTeam || {}), [me.id]: t }; st.pickAt = { ...at, [me.id]: Math.max(0, ...Object.values(at).map(Number).filter(Number.isFinite)) + 1 }; });
      if (!ok && S && S.phase === 'play') fx.toast('已经开始了，这局来不及换队'); // 同一秒房主按了开始
    },
    opt(game, k, v) { save(st => { st.opts[game] = { ...(st.opts[game] || {}), [k]: v }; }); },
    optToggle(game, k, id) { const no = !!((S.opts[game] || {})[k] || {})[id]; save(st => { const o = { ...(st.opts[game] || {}) }, m = { ...(o[k] || {}) }; if (no) delete m[id]; else m[id] = true; o[k] = m; st.opts[game] = o; }); },
    spin() {
      const on2 = S.players.filter(p => isOn(p.id)).length, keys = featList().filter(k => on2 >= GAMES[k].min && on2 <= GAMES[k].max && (!OFF || offOK(k))); // 离线：只抽跟电脑玩得到的
      if (!keys.length) { sfx.err(); return fx.toast(`现在 ${on2} 个人，精选里没有游戏可以抽，自己选一个`); }
      const g = keys[Math.floor(Math.random() * keys.length)];
      save(st => { st.game = g; st.pick = { game: g, n: (st.pick ? st.pick.n : 0) + 1 }; });
    },
    start() {
      const G = GAMES[S.game];
      if (S.players.filter(p => isOn(p.id)).length < G.min) return fx.toast(G.name + ' 至少要 ' + G.min + ' 个在线的人');
      const g0 = S.gid || 0;
      return save(st => {
        const G2 = GAMES[st.game]; if ((st.gid || 0) !== g0) return false; // 连按两下、自动开始和「直接开始」撞在一起：只开一局
        const ids = seatIds(st, G2.max); // 不在线的人不发牌
        if (ids.length < G2.min) return false;
        st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.rdy = null;
        st.recent = [st.game, ...(st.recent || []).filter(k => k !== st.game)].slice(0, 8); st.plays = st.plays || {}; st.plays[st.game] = (st.plays[st.game] || 0) + 1;
        const m = st.match; if (m && m.game === st.game) { if (m.done) Object.assign(m, { round: 0, score: {}, done: false, last: null }); m.round++; }
        st.g = G2.start(st, ids);
        if (G2.chips) st.g.chips0 = Object.fromEntries(st.players.map(p => [p.id, p.chips]));
      });
    },
    toLobby() {
      save(st => {
        const G = GAMES[st.game];
        if (G && G.chips && st.g && st.g.chips0) { // 牌局：这次赢最多的三个人拿分
          const g = st.g, all = st.players.filter(p => g.chips0[p.id] != null).map(p => [p.id, p.chips - g.chips0[p.id]]), d = all.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), r = st.res, had = r && r.gid === st.gid && r.game === st.game; // had：大老二每一手打完已经算了，不要再算一次
          if (!had && all.some(x => x[1])) { // 筹码都没有动 = 一手都没打完，不算
            g.ids = all.filter(x => x[1] || [...(g.ids || []), ...(g.inRound || []), g.banker].includes(x[0])).map(x => x[0]); // 输的人、庄家也有玩
            if (d.length) award(st, d.map(x => x[0])); else stampRes(st, {});
          }
        }
        st.phase = 'lobby'; st.g = {};
      });
    },
    resetChips() {
      if (!confirm('全部人的筹码回到 ' + S.startChips + '？')) return;
      save(st => st.players.forEach(p => (p.chips = st.startChips)));
    },
    resetNight() { if (confirm('今晚排行清零？')) save(st => { st.night = {}; st.wins = {}; st.last = null; }); },
    async close() {
      if (!confirm('关掉这个房间？大家会被请出去。')) return;
      const c = code;
      for (const t of ['ndg_players', 'ndg_rooms']) { const bad = await netDel(() => sb.from(t).delete().eq('code', c)); if (code !== c) return; if (bad) return fx.toast('📶 网络不好，房间还没关掉，再按一次'); }
      store.del('pg.lastRoom'); history.replaceState(null, '', location.pathname);
      home();
    },
    setChar(ch, cv) { if (!chxKey[ch] && ch !== me.ch) return; const by = cv !== undefined; if (by || ch !== me.ch) me.cv = by ? cv : null; me.ch = ch; store.set('pg.ch', ch); store.set('pg.cv', me.cv); AUTH.face(); if (S) save(st => { const p = st.players.find(x => x.id === me.id), w = me.cv == null ? undefined : me.cv; if (!p || (p.ch === ch && p.cw === w && (w == null || !by))) return false; if (p.ch !== ch || w != null) delete p.sk; p.ch = ch; p.cw = w; }); }, // cv = 自己选的颜色；没给 = 照旧
    takeover() { const h0 = S && S.hostId; save(st => { if (st.hostId !== h0) return false; /* 两个人同一秒按：先到的那个当，后面的不可以抢走 */ // 名单上还没有我（旧的人全部断线、没有房主帮我加）：先坐下来再当房主。满了就让一个断线的人让位，正在玩那一局的不动
      if (!st.players.some(p => p.id === me.id)) { if (st.players.length >= MAX) { const i = st.players.findIndex(p => !isOn(p.id) && !(st.phase === 'play' && ((st.g || {}).ids || []).includes(p.id))); if (i < 0) return false; st.players.splice(i, 1); } st.players.push({ id: me.id, name: me.name, chips: st.startChips, ch: me.ch }); }
      st.hostId = me.id; st.hostReq = null; }); },
    // 抢房主：房主 10 秒没回就给你
    async requestHost() { let who = ''; const ok = await save(st => { who = ''; if (st.hostId === me.id) return false; if (st.hostReq && st.hostReq.id !== me.id && hrAge(st.hostReq) < 12000) { who = st.hostReq.id; return false; } st.hostReq = { id: me.id, at: Date.now() }; }); if (ok) fx.toast('已经问房主了，10 秒没回就是你当房主'); else if (who) fx.toast(pname(who) + ' 已经在问房主了，等一下再按'); },
    answerHost(yes) { save(st => { const r = st.hostReq; if (!r || st.hostId !== me.id) return false; st.hostReq = null; if (yes && st.players.some(p => p.id === r.id)) st.hostId = r.id; else st.hostNo = { id: r.id, at: Date.now() }; }); },
    async superHost() { // 超级密码：马上拿房主（密码只在 Supabase 里面对，网页里没有）
      if (!(await adminPw())) return;
      save(st => { st.hostId = me.id; st.hostReq = null; }); sfx.big(); fx.toast('🔑 你现在是房主'); ui.menu = false; render(true);
    },
    async adminOpen() { if (!(await adminPw())) return; ui.menu = false; ui.admin = true; admin.fb = null; render('ov'); adminLoadFb(); },
    setGameState(k) { return aeCycle(k); }, // 普通 → ⭐ 精选 → 🙈 收起 → 普通（存法在 adminedit.js，顺序和大卡不会被盖掉）
    async fbDone(id, d) { await sb.rpc('party_feedback_done', { pw: admin.pw, fid: id, d }); adminLoadFb(); },
    async feedback(was = '') { // 💬 打字那张 + 自动带在哪里（fb.js）
      const g = S && GAMES[S.game], r0 = await fbSheet(was); if (!r0) return; let [msg, wh] = r0; const raw = msg;
      let yang = false; if (fbOdd(msg)) { const r = await fbSwear(); if (r === 'edit') return lobby.feedback(raw); if (!r) { fbWas = raw; return; } yang = true; msg = '【yang 过】' + msg; } // 🐑 fb.js
      let error; try { ({ error } = await sb.from('party_feedback').insert({ msg: (msg.slice(0, 600) + '\n' + wh).slice(0, 1000), game: g ? g.name : '', name: ((code ? pname(me.id) : me.name) || '').slice(0, 60) })); } catch (e) { error = e; }
      if (error) { fbWas = raw; fx.toast('没送出去，字还在，再按一次 💬'); return; } sfx.ok(); fx.toast(yang ? '收到了，你 yang 过的哦 🐑' : '收到了，谢谢 🙏');
    },
    async giveHost(id) { if (!isOn(id)) return fx.toast(pname(id) + ' 不在线，不能当房主'); if (await save(st => { if (st.hostId !== me.id || !st.players.some(p => p.id === id)) return false; st.hostId = id; })) fx.toast(pname(id) + ' 现在是房主'); },
    async leave() {
      if (code) rowOff(code); // 不等服务器：网络慢的时候以前按了没反应
      leaveRoom(false); history.replaceState(null, '', location.pathname); home();
    },
    exit() { leaveRoom(true); /* 记住这间：首页才有「回到刚才的房间」，不然没有房间码就回不去 */ history.replaceState(null, '', location.pathname); home(); }, // 房主先走开，房间还在
  };

  const isSpidey = () => S && ['spiderman', 'shuaideman'].includes(((S.players.find(p => p.id === me.id) || {}).name || '').trim().toLowerCase());
  let chOk = ''; // 房间里已经写好的「我的角色」。写好了又变 = 我另一台手机换的，跟着它；不可以再写回去，不然两台一直抢，每秒存一次，大家看到他一直换人
  setInterval(() => { if (!S || busy || !me.ch) return; const p = S.players.find(x => x.id === me.id); if (!p) return; const w = p.cw == null ? null : p.cw, k = [code, me.id, me.ch, me.cv].join('|'); if (p.ch === me.ch && w === me.cv) { chOk = k; return; }
    if (chOk === k && chxKey[p.ch]) { me.ch = p.ch; me.cv = w; store.set('pg.ch', me.ch); store.set('pg.cv', me.cv); render(); } else lobby.setChar(me.ch); }, 2500); // 我的角色还没写进房间就补上
  // 有人问了多久：r.at 是他手机的时间，别人的手机快一分钟就会以为早就过了（房主看不到，直接被换掉）。所以别人从自己看到的那一刻开始算；刚进房间就在的那个才看 r.at
  let hrQ = { c: '', k: '', t: 0 };
  // 房主说不给：n.at 是房主手机的时间，两台手机的时间差几秒就看不到「不给」，等的那张卡自己不见、一句话都没有。一样从自己看到的那一刻开始算
  let hnQ = { c: '', k: '', t: 0 };
  function hnAge(n) { const k = n ? n.id + n.at : ''; if (hnQ.c !== code || hnQ.k !== k) hnQ = { c: code, k, t: n && hnQ.c !== code ? n.at : Date.now() }; return n ? Math.abs(Date.now() - hnQ.t) : 0; }
  function hrAge(r) { const k = r ? r.id + r.at : ''; if (hrQ.c !== code || hrQ.k !== k) hrQ = { c: code, k, t: r && (r.id === me.id || hrQ.c !== code) ? r.at : Date.now() }; return r ? Date.now() - hrQ.t : 0; }
  setInterval(() => { // 抢房主倒数
    if (!S) return; const r = S.hostReq, age = hrAge(r); if (!r) return;
    const left = Math.max(0, Math.ceil((10000 - age) / 1000));
    $$('.hrLeft').forEach(e => (e.textContent = left));
    if (r.id === me.id && Date.now() - r.at >= 10000) save(st => { const q = st.hostReq; if (!q || q.id !== me.id || Date.now() - q.at < 10000) return false; st.hostId = me.id; st.hostReq = null; });
    if (!S.players.some(p => p.id === r.id) && role === 'host') save(st => { st.hostReq = null; });
  }, 300);
  function hostGone() {
    if (!S || role === 'host') return false;
    if (online.has(S.hostId)) { hostGoneSince = 0; return false; }
    if (!hostGoneSince) hostGoneSince = Date.now();
    return Date.now() - hostGoneSince > 30000;
  }
  setInterval(() => { if (S && role === 'guest' && !online.has(S.hostId)) render(); }, 10000);
  const offSince = {};
  setInterval(() => {
    if (!S || code !== HALL) return; if (online.has(S.hostId)) hostGoneSince = 0; // 他回来了：下次不见从头算（玩的时候没有人叫 hostGone()，以前一直是第一次闪断的时间，第二次一闪就换人）
    // 房主不在 15 秒：在线的人里面 id 最小的那个自动当房主
    if (role === 'guest' && !online.has(S.hostId)) {
      if (!hostGoneSince) hostGoneSince = Date.now();
      const on = [...online].sort(), first = on.find(id => S.players.some(p => p.id === id)) || on.find(id => rows.some(r => r.pid === id)); // 名单上的人全部断线了：换刚进来、还没有人帮他加进名单的人，不然没有房主就永远加不进
      if (Date.now() - hostGoneSince > 10000 && first === me.id) lobby.takeover();
    }
    // 房主：大厅里离线超过 1 分钟的人请出去（不然名单一直变长）
    if (role === 'host' && S.phase === 'lobby') {
      const now = Date.now(), gone = [];
      for (const p of S.players) { if (isOn(p.id)) delete offSince[p.id]; else if (!offSince[p.id]) offSince[p.id] = now; else if (now - offSince[p.id] > 60000) gone.push(p.id); }
      if (gone.length) { gone.forEach(id => { delete offSince[id]; sb.from('ndg_players').delete().eq('code', HALL).eq('pid', id).then(() => {}); }); rows = rows.filter(r => !gone.includes(r.pid)); save(st => { st.players = st.players.filter(p => !gone.includes(p.id)); }); }
    }
  }, 5000);

  // ═════════ 音效（全部现场合成，不用下载）═════════
  const sfx = (() => {
    let ctx = null, master = null, nbuf = null, muted = store.get('pg.mute', false);
    let bad = false, stale = false, chk = 0, okAt = 0, madeAt = 0, tapAt = -1e9, seenT = -1, seenAt = 0, hush = null, resAt = 0, redo = 0, made = 0, kicked = false, awayAt = 0, away = false, mvT = 0; // bad = 上次碰画面之后去看，声音没有真的在走
    let wantAt = 0, lookT = 0, lookC = null, lookN = -1, miss = 0, offAt = 0; const altOn = () => Date.now() - (+store.get('pg.sndWav', 0) || 0) < 2592e5; // 他按「没听到」换了后路、说听到了：记三天
    const IOS = !!window.__jkIOS || /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    function ac(force) {
      if (IOS && document.hidden) return null; // 切出去了：不要在后面又叫醒它
      if (!ctx) {
        try {
          ctx = new (window.AudioContext || window.webkitAudioContext)(); madeAt = performance.now(); made++; master = ctx.createGain(); master.gain.value = IOS && window.__jkRec ? 1.7 : 1; // 开着麦：iPhone 当成在讲电话，别的声音会变小声（WebKit 236219）→ 自己大声一点，后面有 limiter 不会破
          const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -12; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12; // 电话喇叭小：整体大声一点，太大的压住不破音
          master.connect(lim); lim.connect(ctx.destination);
        } catch { ctx = null; return null; }
      }
      if (ctx.state !== 'running' && (force || performance.now() - resAt > 250)) { resAt = performance.now(); ctx.resume().catch(() => {}); } // iPhone：suspended / interrupted 都要叫醒
      return ctx;
    }
    // ── 后路：AudioContext 完全不动的时候（真 iPhone 2026-12-25 12:22），音效先算成一小段 WAV，用普通的 <audio> 放。同一种音效只算一次。
    // 平时完全不开。手指碰画面的那一下先把 4 个 <audio> 解锁好（prime），之后不用手指也放得出
    let wav = false, forced = false, pool = [], wq = [], wb = null, soon = 0, wn = 0, wok = 0, werr = 0, wbad = 0, wat = [], wlast = {}; const wurl = new Map(), WR = 24000;
    if (IOS && altOn()) wav = forced = true;
    function wavOf(chs, n) { // 16 位 WAV；后面没声音的那一段剪掉
      const C = chs.length; let e = n; while (e > 1200 && chs.every(d => Math.abs(d[e - 1]) < 0.0015)) e--; const v = new DataView(new ArrayBuffer(44 + e * 2 * C)), s = (o, x) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
      s(0, 'RIFF'); v.setUint32(4, 36 + e * 2 * C, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, C, true); v.setUint32(24, WR, true); v.setUint32(28, WR * 2 * C, true); v.setUint16(32, 2 * C, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, e * 2 * C, true);
      for (let i = 0, o = 44; i < e; i++) for (let k = 0; k < C; k++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, chs[k][i])) * 32767, true); return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }));
    }
    function prime() { // 一定要在真的手指那一下里面叫
      if (!IOS) return; const u = pool.length ? '' : wavOf([new Float32Array(1200)], 1200);
      while (pool.length < 4) { const a = document.createElement('audio'); a.setAttribute('playsinline', ''); a.setAttribute('x-webkit-airplay', 'deny'); a.preload = 'auto'; a.src = u; a._at = 0; a._ok = 0; pool.push(a); }
      for (const a of pool) if (!a._ok) { try { a.play().then(() => { a._ok = 1; }, () => {}); } catch {} }
    }
    function wavGo() { const o = ctx; wav = true; ctx = master = nbuf = null; bad = stale = false; miss = redo = 0; clearTimeout(chk); chk = 0; if (o) try { o.close().catch(() => {}); } catch {} sndPill(''); hushOn(); }
    function wavOff() { wav = forced = false; wbad = 0; for (const a of pool) if (!a.paused) a.pause(); }
    function wplay(url, tmp) {
      const now = performance.now(); wat = wat.filter(x => now - x < 1000); if (wat.length >= 12 || document.hidden || muted) { if (tmp) URL.revokeObjectURL(url); return; } wat.push(now); // 一秒最多 12 个，不会烫
      const free = pool.filter(a => a.paused || a.ended), a = free.find(a => a._u === url) || free.sort((x, y) => x._at - y._at)[0] || pool.slice().sort((x, y) => x._at - y._at)[0]; if (!a) return;
      if (a._u !== url) { if (a._tmp) URL.revokeObjectURL(a._u); a.src = url; a._u = url; a._tmp = tmp; } else a.currentTime = 0; a._at = now; wn++;
      const no = () => { werr++; if (++wbad >= 3) sndPill('dead'); };
      try { a.play().then(() => { a._ok = 1; setTimeout(() => { if (a._at !== now) return; if (a.currentTime > 0) { wok++; wbad = 0; } else no(); }, 250); }, e => { if (a._at === now && (!e || e.name !== 'AbortError')) no(); }); } catch { no(); }
    }
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    function woff(ch, len) { const c = new OAC(ch, Math.ceil(WR * len), WR), l = c.createDynamicsCompressor(), m = c.createGain(); l.threshold.value = -12; l.knee.value = 8; l.ratio.value = 12; l.attack.value = 0.002; l.release.value = 0.12; m.connect(l); l.connect(c.destination); return { c, out: m }; }
    const wrun = (o, f) => o.c.startRendering().then(b => { const d = []; for (let i = 0; i < b.numberOfChannels; i++) d.push(b.getChannelData(i)); f(wavOf(d, b.length)); }).catch(() => { werr++; });
    function wflush() { // 同一下叫的几个音合成一段
      soon = 0; const q = wq, b = wb; wq = []; wb = null; if (b) wrun(b, u => wplay(u, true)); if (!q.length) return;
      const k = q.map(x => x.k).join('|'), now = performance.now(); if (now - (wlast[k] || -1e9) < 45) return; wlast[k] = now; const h = wurl.get(k); if (h) { wurl.delete(k); wurl.set(k, h); return wplay(h); }
      const o = woff(1, Math.min(4, Math.max(...q.map(x => x.end)) + 0.03)); for (const x of q) x.f(o.c, o.out);
      wrun(o, u => { wurl.set(k, u); if (wurl.size > 60) { const [k0, u0] = wurl.entries().next().value; wurl.delete(k0); delete wlast[k0]; if (!pool.some(a => a._u === u0)) URL.revokeObjectURL(u0); } wplay(u); });
    }
    const wsoon = () => { if (!soon) { soon = 1; Promise.resolve().then(wflush); } }, wr = x => (x ? Math.round(Math.log2(x) * 5) : 0); // 差一点点的（随机高低、大小声）当同一个，才存得住
    function wput(end, k, f) { if (!pool.length || document.hidden) return; wq.push({ end, k, f }); wsoon(); }
    // 游戏想出声的时候顺便看一下：声音有没有真的在走。连续两次没有 = 没声音，出小牌子（snd.js）。没人出声就不看，不费电
    function want() {
      const now = performance.now(); wantAt = now; if (lookT || (wav && !muted)) return;
      if (muted ? offAt && now - offAt > 8000 : now - okAt < 3000) return;
      lookC = ctx; lookN = ctx ? ctx.currentTime : -1; lookT = setTimeout(look, 900);
    }
    function look() {
      lookT = 0; const c = ctx, now = performance.now(); if (document.hidden) { miss = 0; sndPill(''); return; }
      if (muted) { if (!offAt) offAt = now; sndPill(now - offAt < 8000 ? 'off' : ''); }
      else if (c && c === lookC && c.state === 'running' && c.currentTime !== lookN) { okAt = now; bad = false; miss = redo = 0; sndPill(''); return; }
      else if (c === lookC && ++miss >= 2) { bad = true; sndPill('dead'); }
      if (now - wantAt < 8000) { lookC = c; lookN = c ? c.currentTime : -1; lookT = setTimeout(look, 900); } else { miss = 0; sndPill(''); }
    }
    // 还没叫醒的时候不要一直排队，不然醒来那一下全部一起响
    function live() { const c = ac(); return c && (c.state === 'running' || performance.now() - tapAt < 1500) ? c : null; }
    // iPhone 锁屏、切出去、开关麦之后，会说自己在跑（running）可是时间不动，整场没声音，叫也叫不醒：只能换一个新的
    function renew() { const o = ctx; redo++; miss = 0; kicked = false; if (IOS) { if (hush) hush.pause(); micDrop(); } /* 先把旧的全部真的停掉，再开新的：2026-12-25 真 iPhone 换了新的还是「running 可是时间不动」 */ clearTimeout(lookT); lookT = 0; ctx = master = nbuf = null; bad = stale = unlocked = false; okAt = 0; seenT = -1; clearTimeout(chk); chk = 0; if (o) { try { o.close().catch(() => {}); } catch {} }
      if (IOS && navigator.audioSession && !window.__jkRec && !window.__jkMic) try { navigator.audioSession.type = 'auto'; navigator.audioSession.type = 'playback'; } catch {} } // 同样的字再写一次手机不理：先换开再换回来，才会真的重新设定
    function kick() { const c = ctx; if (c) try { c.suspend().catch(() => {}); c.resume().catch(() => {}); } catch {} }
    function check() {
      const c = ctx, now = performance.now(); if (!c || chk || (!bad && c.state === 'running' && now - okAt < 2000)) return;
      const t0 = c.currentTime; chk = setTimeout(() => { chk = 0; if (c !== ctx || document.hidden) return; bad = c.state !== 'running' || c.currentTime === t0; if (!bad) { okAt = performance.now(); redo = 0; sndPill(''); } else if (!kicked) { kicked = 1; kick(); check(); } else if (pool.length && !stale) { if (kicked === 2) wavGo(); else { kicked = 2; check(); } } }, 450); // 不动：先停一下再开；连看两次还是不动（慢的手机醒得久）才走后路
    }
    // iPhone：放一段没声音的音乐垫底，手机就当这一页在「播放」，静音键开着也有声音。2026-12-25 起不只旧版：新版靠 audioSession 也有人回报没声音。开麦、关音效、切出去就停（不抢麦、不费电）
    function hushOn() {
      if (!IOS) return;
      if (window.__jkRec || muted || document.hidden) { if (hush && !hush.paused) hush.pause(); return; }
      if (!hush) {
        const n = 40000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o, x) => { for (let i = 0; i < x.length; i++) b[o + i] = x.charCodeAt(i); };
        s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
        hush = document.createElement('audio'); hush.setAttribute('playsinline', ''); hush.setAttribute('x-webkit-airplay', 'deny'); hush.loop = true; hush.src = 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b));
      }
      if (hush.paused) { try { hush.play().catch(() => {}); } catch {} }
    }
    // iPhone 解锁：在手指碰的那一刻放一个没声音的音，之后才可以出声；也叫系统当它是「播放」，静音键开着也有声音
    let unlocked = false;
    function unlock(e) {
      // 开麦时（window.__jkRec）不能是 playback：iPhone 会报 InvalidStateError「AudioSession category is not compatible with audio capture」
      try { const want = window.__jkRec ? 'play-and-record' : 'playback'; if (navigator.audioSession && navigator.audioSession.type !== want) navigator.audioSession.type = want; } catch {}
      if (document.hidden) { okAt = 0; if (hush && !hush.paused) hush.pause(); if (IOS) { away = true; awayAt = Date.now(); if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); } return; } // iPhone：在后面还开着的声音，回来会「说在跑、时间也在走，可是没声音」，看不出来（WebKit 276687 / 291892）→ 走之前自己停
      if (away) { away = false; if (!forced) { wav = false; stale = true; } if (hush) hushOn(); } // 回来先叫醒旧的，第一次真的碰画面再换新的
      const ua = navigator.userActivation, real = !!e && e.type !== 'pointerdown' && (!ua || ua.isActive || !!window.__jkCap); /* __jkCap = 真的拿着麦：手机不用手指也给开声音 */ // iPhone 只认放开手指那一下
      if (e && ctx) { const now = performance.now(); if (ctx.currentTime !== seenT) { seenT = ctx.currentTime; seenAt = now; } else if (ctx.state === 'running' && now - seenAt > 900) bad = true; } // 跟上次碰画面时一样 = 没在走，这一下就换
      if (real && ctx && (bad || stale) && performance.now() - madeAt > (stale ? 1200 : 1200 * 2 ** Math.min(redo, 4))) { if (bad) prime(); renew(); } // 换了还是不行：越等越久，不会一直换
      tapAt = performance.now(); if (e && e.type !== 'pointerdown') hushOn();
      if (wav) { if (real) prime(); return; }
      const c = ac(true); if (!c) return;
      if (!unlocked || c.state !== 'running') {
        try { const b = c.createBuffer(1, 1, 22050), src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); src.start(0); unlocked = c.state === 'running'; } catch {}
      }
      if (e && !e.nochk) check();
    }
    function tone(f, d, { type = 'sine', v = 0.15, at = 0, to = 0, a = 0.006 } = {}) {
      want(); if (muted) return; if (wav) return wput(at + d, `t${type[1]}${wr(f)},${wr(to)},${wr(d)},${wr(v)},${Math.round(at * 25)}`, (c, m) => toneAt(c, m, f, d, type, v, at, to, a));
      const c = live(); if (c) toneAt(c, master, f, d, type, v, at, to, a);
    }
    function toneAt(c, m, f, d, type, v, at, to, a) {
      const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(m); o.start(t); o.stop(t + d + 0.03);
    }
    function noise(d, { v = 0.2, at = 0, f = 2000, q = 1, type = 'bandpass', to = 0 } = {}) {
      want(); if (muted) return; if (wav) return wput(at + d, `n${type[0]}${wr(f)},${wr(to)},${wr(d)},${wr(v)},${Math.round(at * 25)}`, (c, m) => noiseAt(c, m, d, v, at, f, q, type, to));
      const c = live(); if (c) noiseAt(c, master, d, v, at, f, q, type, to);
    }
    function noiseAt(c, m, d, v, at, f, q, type, to) {
      if (!nbuf) { nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const ch = nbuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
      const t = c.currentTime + at, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
      s.buffer = nbuf; s.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(fl); fl.connect(g); g.connect(m); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.03);
    }
    const R = n => Math.random() * n;
    return {
      unlock,
      stale() { stale = true; }, // 开 / 关麦换了声音模式：下一次碰画面就换新的
      quiet() { if (hush && !hush.paused) hush.pause(); }, // 要开麦了：垫底的先停
      moved() { // 开麦 / 关麦 / 麦重拿：手机换了声音路线，旧的会没声音。拿着麦、或刚刚碰过画面 = 现在就换新的；不然等下一次碰画面
        if (!IOS || wav) return; const ua = navigator.userActivation; clearTimeout(mvT);
        if (!window.__jkCap && !(ua && ua.isActive)) { stale = true; return; }
        renew(); ac(true); want(); mvT = setTimeout(() => { stale = true; want(); }, 900); // 路线还会再动一下：下一次碰画面再换一次保险，之后就不换了
      },
      bus() { want(); if (muted) return null; if (wav) { if (!pool.length || document.hidden) return null; wsoon(); return wb || (wb = woff(2, 2.2)); } const c = live(); return c && { c, out: master }; }, // 有自己声音的游戏也走这一条，才会一起解锁、一起修
      get ctx() { return ctx; },
      wake() { offAt = -1e9; if (muted) { muted = false; store.set('pg.mute', false); } if (!forced) wavOff(); prime(); if (!wav && (!ctx || performance.now() - madeAt > 300)) renew(); unlock({ type: 'click' }); this.ok(); }, // 小牌子点一下
      info() { const c = ctx; return { st: c ? c.state : '没有', ct: c ? c.currentTime : 0, sr: c ? c.sampleRate : 0, go: !!c && c.state === 'running' && c.currentTime > 0, as: navigator.audioSession ? navigator.audioSession.type : '旧版', hush: hush && !hush.paused ? '开' : '关', ht: hush ? hush.currentTime : 0, he: hush && hush.error ? hush.error.code : 0, on: [hush, ...pool].filter(a => a && !a.paused).length, wav, wn, wok, werr, made, muted, away: awayAt ? Math.round((Date.now() - awayAt) / 1000) : -1 }; },
      keep(ok) { if (forced) { store.set('pg.sndWav', ok ? Date.now() : 0); if (!ok) { wavOff(); stale = true; } } }, // 听到了才记住后路；没听到就换回原来的
      fix(n) { // 菜单「没有声音？」：换新的、放一段大声的，再看它有没有真的在走；还是不动就自己走后路。n = 他说没听到 → iPhone 直接走后路（普通 <audio>）
        muted = false; store.set('pg.mute', false); offAt = -1e9; wavOff(); prime(); if (n && IOS) { wavGo(); forced = true; } else renew(); unlock({ type: 'click', nochk: 1 });
        const ding = () => { this.big(); noise(0.25, { f: 1800, v: 0.5, at: 0.7 }); }, wait = ms => new Promise(r => setTimeout(r, ms)), k0 = wok; ding();
        const go = () => { const c = ctx, t0 = c ? c.currentTime : 0; return wait(300).then(() => (wav ? wok > k0 : !!c && c === ctx && c.state === 'running' && c.currentTime > t0)); }; let was = null;
        return wait(700).then(go).then(ok => { if (ok || wav || !ctx) return ok; kicked = true; kick(); ding(); return wait(400).then(go).then(k => { if (k) return k; was = { ct: ctx ? ctx.currentTime : 0, st: ctx ? ctx.state : '没有' }; if (!pool.length) { bad = true; return k; } wavGo(); ding(); return wait(500).then(go); }); }).then(ok => ({ ...this.info(), ok, go: ok && !wav, was, kicked }));
      },
      card(at = 0) { noise(0.09, { v: 0.28, f: 3400, q: 0.7, to: 1300, at }); },
      flip(at = 0) { noise(0.045, { v: 0.22, f: 5000, at }); tone(950, 0.04, { v: 0.05, type: 'triangle', at }); },
      chip(at = 0) { tone(2300 + R(600), 0.08, { v: 0.1, type: 'triangle', at }); tone(3500 + R(700), 0.05, { v: 0.06, at: at + 0.014 }); },
      dice() { for (let i = 0; i < 7; i++) noise(0.035, { at: i * 0.075 + R(0.02), f: 1500 + R(900), v: 0.25, q: 2 }); },
      win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { type: 'triangle', v: 0.16, at: i * 0.085 })); },
      big() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.24, { type: 'triangle', v: 0.16, at: i * 0.08 })); [2093, 2637, 3136].forEach((f, i) => tone(f, 0.5, { v: 0.05, at: 0.5 + i * 0.06 })); },
      lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.24, { type: 'sawtooth', v: 0.07, at: i * 0.15 })); },
      tick() { tone(880, 0.05, { type: 'square', v: 0.05 }); },
      go() { tone(1320, 0.28, { type: 'square', v: 0.07 }); },
      pop() { tone(480, 0.09, { to: 1250, v: 0.14 }); },
      tap() { tone(720, 0.03, { type: 'triangle', v: 0.08 }); },
      ok() { tone(880, 0.08, { v: 0.1 }); tone(1320, 0.14, { v: 0.1, at: 0.07 }); },
      err() { tone(170, 0.2, { type: 'square', v: 0.09 }); tone(120, 0.25, { type: 'square', v: 0.09, at: 0.12 }); },
      boom() { noise(0.55, { f: 220, type: 'lowpass', v: 0.6 }); tone(95, 0.45, { to: 38, v: 0.35 }); },
      shoot() { noise(0.07, { f: 2600, v: 0.13, to: 500 }); },
      hit() { tone(190, 0.1, { type: 'square', v: 0.1, to: 80 }); },
      eat() { tone(640, 0.07, { to: 1020, v: 0.1, type: 'triangle' }); },
      die() { tone(420, 0.45, { to: 55, type: 'sawtooth', v: 0.13 }); },
      whoosh(at = 0) { noise(0.32, { f: 500, to: 2600, v: 0.13, q: 0.6, at }); },
      rope() { tone(300, 0.07, { to: 620, v: 0.08, type: 'triangle' }); },
      // 🪝 勾勾乐每一下的声音（v = 多大声：自己的 1，旁边别人的小声）：短、干净，跟画面同一格出
      gThrow(v = 1) { noise(0.11, { f: 900, to: 3400, v: 0.13 * v, q: 0.7 }); tone(560, 0.07, { to: 240, v: 0.07 * v, type: 'triangle' }); }, // 甩出去
      gCatch(v = 1) { tone(1650, 0.045, { type: 'triangle', v: 0.16 * v, a: 0.002 }); noise(0.04, { f: 3800, v: 0.14 * v, q: 0.8 }); tone(170, 0.15, { to: 62, v: 0.34 * v }); tone(300, 0.1, { to: 640, v: 0.08 * v, type: 'triangle', at: 0.04 }); }, // 扣住：金属一声 + 闷的一下 + 绳子绷紧
      gPunch(v = 1, big = 0) { tone(big ? 130 : 165, 0.13, { to: 50, v: 0.34 * v }); tone(big ? 420 : 520, 0.06, { to: 210, v: 0.13 * v, type: 'triangle' }); /* 电话喇叭放不出低音：加一点中音 */ noise(0.055, { f: big ? 700 : 950, type: 'lowpass', v: 0.3 * v }); if (big) noise(0.035, { f: 3200, v: 0.16 * v, q: 0.7 }); }, // 打中（big = 连招）
      gLand(v = 1) { tone(110, 0.09, { to: 55, v: 0.16 * v }); noise(0.05, { f: 420, type: 'lowpass', v: 0.12 * v }); }, // 被拉到面前停住
      clack(v = 1) { v = Math.max(0.05, Math.min(1, v)); tone(2000 + R(400), 0.03, { type: 'triangle', v: 0.04 + 0.16 * v, a: 0.002 }); noise(0.022, { f: 4200, v: 0.03 + 0.2 * v, q: 0.8 }); }, // 🎱 球碰球
      cush(v = 1) { v = Math.max(0.05, Math.min(1, v)); tone(150, 0.09, { to: 70, v: 0.04 + 0.16 * v }); noise(0.05, { f: 520, type: 'lowpass', v: 0.03 + 0.1 * v }); }, // 🎱 吃库
      pocket() { tone(210, 0.16, { to: 80, v: 0.2 }); noise(0.2, { f: 320, type: 'lowpass', v: 0.3, to: 120 }); tone(120, 0.1, { v: 0.12, at: 0.12, to: 60 }); }, // 🎱 进袋
      cue(v = 1) { v = Math.max(0.1, Math.min(1, v)); tone(1100, 0.03, { type: 'triangle', v: 0.05 + 0.12 * v, a: 0.002, to: 700 }); noise(0.03, { f: 1900, v: 0.05 + 0.14 * v }); }, // 🎱 出杆
      fart(v = 1) { const f = 70 + R(50); tone(f, 0.32 + R(0.15), { type: 'sawtooth', v: 0.13 * v, to: f * (0.55 + R(0.3)) }); tone(f * 1.5, 0.18, { type: 'square', v: 0.04 * v, to: f, at: 0.03 }); noise(0.3, { f: 260, type: 'lowpass', v: 0.25 * v, to: 120 }); },
      drum() { tone(140, 0.12, { to: 60, v: 0.3 }); },
      toggle() { muted = !muted; offAt = -1e9; if (muted) sndPill(''); store.set('pg.mute', muted); if (!muted) this.ok(); return muted; },
      get muted() { return muted; },
    };
  })();
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(ev, e => sfx.unlock(e), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { sfx.unlock(); });

  // ═════════ 动画小工具 ═════════
  const fx = (() => {
    const seen = new Map();
    const layer = document.createElement('div'); layer.id = 'fx'; document.body.appendChild(layer);
    // 第一次看到这个时刻 = 0；之后 = 过了多少毫秒。重画页面时动画可以接下去，不会重头来
    const t = key => { const now = performance.now(); if (!seen.has(key)) { seen.set(key, now); return 0; } return now - seen.get(key); };
    // 跟 t 一样，但是记在手机里：玩到一半重开网页，时间接着走，不会从头倒数
    const tk = key => {
      if (!seen.has(key)) { const o = store.get('pg.tk', {}) || {}, d = Date.now() - o[key]; if (d >= 0 && d < 36e5) seen.set(key, performance.now() - d); else { t(key); store.set('pg.tk', Object.fromEntries([...Object.entries(o).slice(-7), [key, Date.now()]])); } }
      return t(key);
    };
    const once = key => { if (seen.has(key)) return false; seen.set(key, performance.now()); return true; };
    const el = (key, extra = '') => `style="--el:-${Math.round(t(key))}ms;${extra}"`;
    const rectOf = x => { const e = typeof x === 'string' ? document.querySelector(x) : x; if (!e) return null; const r = e.getBoundingClientRect(); return r.width || r.height ? r : null; };
    const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
    function fly(from, to, n = 4, { cls = 'flychip', dur = 460, gap = 45, snd = true, text = '' } = {}) {
      const a = rectOf(from), b = rectOf(to); if (!a || !b) return;
      for (let i = 0; i < n; i++) {
        const d = document.createElement('i'); d.className = cls; d.textContent = text; layer.appendChild(d);
        const j = k => (Math.random() - 0.5) * k;
        const sx = a.left + a.width / 2 + j(16), sy = a.top + a.height / 2 + j(10), ex = b.left + b.width / 2 + j(10), ey = b.top + b.height / 2 + j(8);
        const mx = (sx + ex) / 2 + j(50), my = Math.min(sy, ey) - 24 - Math.random() * 36;
        const an = d.animate([
          { transform: `translate(${sx}px,${sy}px) scale(.5)`, opacity: 0 },
          { transform: `translate(${(sx * 2 + mx) / 3}px,${(sy * 2 + my) / 3}px) scale(1)`, opacity: 1, offset: 0.18 },
          { transform: `translate(${mx}px,${my}px) scale(1.15)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${ex}px,${ey}px) scale(.7)`, opacity: 1 },
        ], { duration: dur, delay: i * gap, easing: 'cubic-bezier(.35,.6,.35,1)', fill: 'both' });
        an.onfinish = () => d.remove();
        if (snd) setTimeout(() => sfx.chip(), dur + i * gap - 50);
      }
    }
    function confetti(n = 70) {
      const cols = ['#ffe08a', '#d9b46a', '#d2443a', '#63d08f', '#5ec8f2', '#fff'];
      const W = innerWidth, H = innerHeight;
      for (let i = 0; i < n; i++) {
        const d = document.createElement('i'); d.className = 'conf'; d.style.background = cols[i % cols.length]; layer.appendChild(d);
        const x = Math.random() * W, dx = (Math.random() - 0.5) * 160, r = Math.random() * 900 - 450;
        const an = d.animate([{ transform: `translate(${x}px,-20px) rotate(0)`, opacity: 1 }, { transform: `translate(${x + dx}px,${H + 30}px) rotate(${r}deg)`, opacity: 0.9 }], { duration: 1500 + Math.random() * 1300, delay: Math.random() * 350, easing: 'cubic-bezier(.2,.5,.6,1)', fill: 'both' });
        an.onfinish = () => d.remove();
      }
    }
    function emoji(e, name, color) {
      const d = document.createElement('div'); d.className = 'emo'; d.innerHTML = `<b></b><span></span>`; d.firstChild.textContent = e; d.lastChild.textContent = name || ''; d.lastChild.style.color = color || '#fff';
      layer.appendChild(d);
      const x = innerWidth * (0.12 + Math.random() * 0.76), sway = (Math.random() - 0.5) * 80;
      const an = d.animate([{ transform: `translate(${x}px,${innerHeight - 90}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x + sway / 2}px,${innerHeight * 0.6}px) scale(1.25)`, opacity: 1, offset: 0.25 }, { transform: `translate(${x + sway}px,${innerHeight * 0.22}px) scale(1)`, opacity: 0 }], { duration: 2300, easing: 'ease-out', fill: 'both' });
      an.onfinish = () => d.remove();
      sfx.pop();
    }
    let toastEl = null, toastT = 0;
    function toast(msg, ms = 2600) {
      if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; layer.appendChild(toastEl); }
      toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms);
    }
    function flash(color = 'rgba(210,68,58,.45)') {
      const d = document.createElement('i'); d.className = 'flash'; d.style.background = color; layer.appendChild(d);
      d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'both' }).onfinish = () => d.remove();
    }
    function shake(target = '#app') { const e = document.querySelector(target); if (e) e.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' }], { duration: 320 }); vib(60); }
    // 派牌：有 .dealt 的牌从牌堆飞到自己的位置
    function deal(origin) {
      const o = rectOf(origin); if (!o) return;
      document.querySelectorAll('.dealt').forEach(e => { const r = e.getBoundingClientRect(); e.style.setProperty('--dx', Math.round(o.left + o.width / 2 - r.left - r.width / 2) + 'px'); e.style.setProperty('--dy', Math.round(o.top + o.height / 2 - r.top - r.height / 2) + 'px'); });
    }
    function pop(target, text, cls = '') { // 一个数字从某个地方浮上去
      const r = rectOf(target); if (!r) return;
      const d = document.createElement('b'); d.className = 'poptx ' + cls; d.textContent = text; layer.appendChild(d);
      const x = Math.round(r.left + r.width / 2), y = Math.round(r.top);
      d.animate([{ transform: `translate(${x}px,${y + 6}px) translate(-50%,-50%) scale(.6)`, opacity: 0 }, { transform: `translate(${x}px,${y - 12}px) translate(-50%,-50%) scale(1.2)`, opacity: 1, offset: 0.22 }, { transform: `translate(${x}px,${y - 20}px) translate(-50%,-50%) scale(1)`, opacity: 1, offset: 0.7 }, { transform: `translate(${x}px,${y - 38}px) translate(-50%,-50%) scale(1)`, opacity: 0 }], { duration: 1250, fill: 'both' }).onfinish = () => d.remove();
    }
    function banner(html, ms = 1100) { // 桌子上面的横幅
      const d = document.createElement('div'); d.className = 'payban'; d.innerHTML = html; layer.appendChild(d);
      d.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.08)', opacity: 1, offset: 0.16 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.82 }, { transform: 'translate(-50%,-70%) scale(1)', opacity: 0 }], { duration: ms, fill: 'both' }).onfinish = () => d.remove();
    }
    const big = (text, cls = '') => { // 屏幕中间跳一个大字
      const d = document.createElement('div'); d.className = 'bigword ' + cls; d.textContent = text; layer.appendChild(d);
      d.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%,-60%) scale(1)', opacity: 0 }], { duration: 1500, fill: 'both' }).onfinish = () => d.remove();
    };
    const cd = (key, ms) => performance.now() + ms - tk(key); // 倒数 ms 之后开打的那一刻；重开网页也一样
    return { t, tk, cd, once, el, fly, pop, banner, confetti, emoji, toast, flash, shake, deal, vib, big, del: key => seen.delete(key), reset: () => seen.clear() };
  })();

  // 房间里的时间（几时开始、几时轮到）是别人的手机写的，手机的时钟可以差几十秒，直接跟自己的 Date.now() 比会锁住按钮或马上时间到。
  // myAt(v, lead) = 换成这台手机的时间：第一次看到它就当作「现在 + lead」（lead = 写的时候说好多久以后）。差不到 2.5 秒就照原本的；刚进房 / 重开网页看到的是旧的，只防太未来
  const atMap = new Map(); let atJoin = -1e9;
  const myAt = (v, lead = 0) => {
    if (!v) return v; ckJump(); let r = atMap.get(v); if (r != null) return r;
    const o = store.get('pg.at', {}) || {}, n = Date.now() + lead;
    if (o[v] != null) r = Math.min(o[v], n); else { r = performance.now() - atJoin < 4000 ? Math.min(v, n) : Math.abs(n - v) < 2500 ? v : n; if (r !== v) store.set('pg.at', Object.fromEntries([...Object.entries(o).slice(-7), [v, r]])); }
    if (atMap.size > 300) atMap.clear(); atMap.set(v, r); return r;
  };
  document.addEventListener('visibilitychange', () => { ckJump(); if (!document.hidden) atJoin = performance.now(); }); // 刚打开屏幕：看到的多半是旧的，照原本的算

  // 玩到一半重开网页：自己的分数、死活、位置放在手机里，回来接着玩。一间房只记最后一局，同一局才拿得到；一秒最多写一次
  // 去别间玩一局再回来也要接得上：换了房间先把上一间那份搬去旁边（pg.relO，最多两间），平常每秒只写这一间的
  const rel = { at: -1e9, c: null,
    put(k, f, now) { const n = performance.now(); if (!now && n - rel.at < 1000 && n >= rel.at) return; rel.at = n; if (rel.c !== code) { rel.c = code; const o = store.get('pg.rel', null); if (o && o.c && o.c !== code) store.set('pg.relO', [...(store.get('pg.relO', null) || []).filter(x => x.c !== o.c && x.c !== code), o].slice(-2)); } store.set('pg.rel', { c: code, k, d: f() }); },
    get(k) { const ok = o => o && o.k === k && (!o.c || o.c === code) && o.d, o = store.get('pg.rel', null); if (ok(o)) return o.d; const p = (store.get('pg.relO', null) || []).find(ok); return p ? p.d : null; } };

  const SUIT = { S: '♠', H: '♥', D: '♦', C: '♣' };
  const RANK = r => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[r] || String(r));
  // ───────── 牌面（真的扑克牌排版，眯牌看得到「几边」） ─────────
  const PIPS = {
    2: [[50, 18], [50, 82]],
    3: [[50, 18], [50, 50], [50, 82]],
    4: [[28, 18], [72, 18], [28, 82], [72, 82]],
    5: [[28, 18], [72, 18], [50, 50], [28, 82], [72, 82]],
    6: [[28, 18], [72, 18], [28, 50], [72, 50], [28, 82], [72, 82]],
    7: [[28, 18], [72, 18], [50, 34], [28, 50], [72, 50], [28, 82], [72, 82]],
    8: [[28, 18], [72, 18], [50, 34], [28, 50], [72, 50], [50, 66], [28, 82], [72, 82]],
    9: [[28, 18], [72, 18], [28, 39], [72, 39], [50, 50], [28, 61], [72, 61], [28, 82], [72, 82]],
    10: [[28, 18], [72, 18], [50, 29], [28, 39], [72, 39], [28, 61], [72, 61], [50, 71], [28, 82], [72, 82]],
  };
  function faceInner(c) {
    if (c.j) return `<div class="jk"><span>J<br>O<br>K<br>E<br>R</span><b>★</b><span class="r">J<br>O<br>K<br>E<br>R</span></div>`;
    const s = SUIT[c.s], r = RANK(c.r);
    const idx = `<div class="ix tl"><b>${r}</b><i>${s}</i></div><div class="ix br"><b>${r}</b><i>${s}</i></div>`;
    let mid;
    if (c.r === 1) mid = `<div class="ace ${NDG.isBigA(c) ? 'big' : ''}">${s}</div>`;
    else if (c.r >= 11) mid = `<div class="court"><b>${r}</b><i>${s}</i><em>${{ 11: '♞', 12: '♛', 13: '♚' }[c.r]}</em></div>`;
    else mid = PIPS[c.r].map(([x0, y]) => { const x = x0 === 28 ? 33 : x0 === 72 ? 67 : x0; return `<i class="pip" style="left:${x}%;top:${y}%;${y > 50 ? 'transform:translate(-50%,-50%) rotate(180deg)' : ''}">${s}</i>`; }).join('');
    return idx + mid;
  }
  function faceHTML(c, w, cls = '') {
    if (!c) return `<div class="pc back ${cls}" style="--w:${w}px"></div>`;
    const color = c.j ? 'jkr' : c.s === 'H' || c.s === 'D' ? 'red' : 'blk';
    return `<div class="pc ${color} ${!c.j && NDG.isBigA(c) ? 'biga' : ''} ${cls}" style="--w:${w}px">${faceInner(c)}</div>`;
  }

  // ───────── 眯牌 ─────────
  let peeked = {};   // 自己已经翻开的牌
  let peekKey = '';
  function peekReset(k) { if (k !== peekKey) { peeked = {}; peekKey = k; } }
  function clipRect(w, h, M, n, keepPositive) {
    // 长方形 ∩ 半平面，回传多边形顶点
    const pts = [[0, 0], [w, 0], [w, h], [0, h]];
    const side = p => ((p[0] - M[0]) * n[0] + (p[1] - M[1]) * n[1]) * (keepPositive ? 1 : -1);
    const out = [];
    for (let i = 0; i < 4; i++) {
      const a = pts[i], b = pts[(i + 1) % 4], sa = side(a), sb = side(b);
      if (sa >= 0) out.push(a);
      if ((sa >= 0) !== (sb >= 0)) {
        const t = sa / (sa - sb);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }
  const poly = pts => (pts.length ? `polygon(${pts.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',')})` : 'polygon(0 0,0 0,0 0)');
  function mountSqueeze(el) {
    const id = el.dataset.id;
    const back = el.querySelector('.cover'), flap = el.querySelector('.flap');
    let S = null, lastTap = 0;
    const box = () => el.getBoundingClientRect();
    const reset = () => { back.style.clipPath = ''; flap.style.clipPath = 'polygon(0 0,0 0,0 0)'; flap.style.transform = ''; };
    const reveal = () => {
      peeked[id] = true;
      el.classList.add('open', 'flipnow');
      back.style.clipPath = 'polygon(0 0,0 0,0 0)'; flap.style.clipPath = 'polygon(0 0,0 0,0 0)';
      fx.vib(20); sfx.flip();
      setTimeout(peekHook, 50);
    };
    el.addEventListener('pointerdown', e => {
      if (peeked[id]) return;
      const now = Date.now();
      if (now - lastTap < 300) { reveal(); return; }
      lastTap = now;
      const r = box(), w = r.width, h = r.height;
      let x = e.clientX - r.left, y = e.clientY - r.top;
      // 从最近的边或角开始掀
      const nearX = x < w * 0.3 ? 0 : x > w * 0.7 ? w : null;
      const nearY = y < h * 0.25 ? 0 : y > h * 0.75 ? h : null;
      if (nearX !== null && nearY !== null) { x = nearX; y = nearY; }
      else {
        const d = [[y, 'top'], [h - y, 'bottom'], [x, 'left'], [w - x, 'right']].sort((a, b) => a[0] - b[0])[0][1];
        if (d === 'top') y = 0; else if (d === 'bottom') y = h; else if (d === 'left') x = 0; else x = w;
      }
      S = { x, y, ox: e.clientX - r.left - x, oy: e.clientY - r.top - y, w, h };
      el.setPointerCapture(e.pointerId);
      el.classList.add('peeling');
    });
    el.addEventListener('pointermove', e => {
      if (!S) return;
      const r = box();
      const C = [e.clientX - r.left - S.ox, e.clientY - r.top - S.oy];
      const dx = S.x - C[0], dy = S.y - C[1], len = Math.hypot(dx, dy);
      if (len < 3) return reset();
      const n = [dx / len, dy / len], M = [(S.x + C[0]) / 2, (S.y + C[1]) / 2];
      back.style.clipPath = poly(clipRect(S.w, S.h, M, n, false));
      flap.style.clipPath = poly(clipRect(S.w, S.h, M, n, true));
      const k = 2 * (M[0] * n[0] + M[1] * n[1]);
      flap.style.transform = `matrix(${1 - 2 * n[0] * n[0]},${-2 * n[0] * n[1]},${-2 * n[0] * n[1]},${1 - 2 * n[1] * n[1]},${k * n[0]},${k * n[1]})`;
      S.len = len;
    });
    const end = () => {
      if (!S) return;
      const far = (S.len || 0) > Math.max(S.w, S.h) * 1.15;
      el.classList.remove('peeling');
      S = null;
      if (far) reveal(); else reset();
      if (pendingRender) render();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  function squeezeHTML(c, w, forceOpen) {
    const open = forceOpen || peeked[c.id];
    return `<div class="sq ${open ? 'open' : ''}" data-id="${c.id}" style="--w:${w}px">
      ${faceHTML(c, w)}
      <div class="pc back cover" style="--w:${w}px"></div>
      <div class="pc under flap" style="--w:${w}px"></div>
    </div>`;
  }


  // ═════════ 牌桌（牛冬菇和 Ban Luck 共用）═════════
  // 对手沿着椭圆桌子的上半圈坐；自己在下面
  function seatPos(i, n) {
    if (n >= 7) { // 人多：坐满整张桌子一圈（下面中间留给自己），每个人直排：头像、牌、牌型
      const a = ((238 - 296 * (i / (n - 1))) * Math.PI) / 180;
      return [50 + 41 * Math.cos(a), 50 - 41 * Math.sin(a)];
    }
    const a = ((n === 1 ? 90 : 205 - 230 * (i / (n - 1))) * Math.PI) / 180;
    return [50 + 42 * Math.cos(a), 44 - 38 * Math.sin(a)];
  }
  function seatHTML(i, n, id, { cls = '', badge = '', cards = '', tag = '', mini = '', av = '' } = {}) {
    const [x, y] = seatPos(i, n), side = n >= 7 ? 'st ring' : x < 19 ? 'sl' : x > 81 ? 'sr' : 'st';
    const p = P().find(q => q.id === id) || { name: '?', chips: 0 };
    return `<div class="seat ${side} ${cls}" data-seat="${esc(id)}" style="left:${x}%;top:${y}%">
      <div class="who">${avatar(id, av)}${badge}<div class="nm">${esc(p.name)}</div>${n <= 8 ? `<div class="ch">${p.chips}</div>` : ''}</div>
      <div class="crd"><div class="mini" ${mini}>${cards}</div>${tag}</div></div>`;
  }
  const miniW = n => (n <= 3 ? 27 : n <= 5 ? 23 : n <= 8 ? 19 : 16);
  function handW(n) { // 我的牌多大：5 张 = 上 2 下 3
    const vw = Math.min(innerWidth, 560), maxH = clamp(innerHeight * 0.27, 128, 236);
    if (n >= 5) return Math.floor(Math.min((maxH - 6) / 2 / 1.4, (vw - 56) / 3, 86));
    return Math.floor(Math.min(maxH / 1.4, (vw - 40 - (Math.max(n, 1) - 1) * 8) / Math.max(n, 2.4), 96));
  }
  function handHTML(cards, { open, top, bottom, newFrom = 99, eo } = {}) {
    const n = cards.length, W = handW(n);
    const idx = Object.fromEntries(cards.map((c, i) => [c.id, i]));
    const one = c => { const i = idx[c.id]; const nw = i >= newFrom; return `<span class="hc ${nw ? (eo ? 'dealt2' : 'dealt') : ''}" style="--d:${nw ? (i - newFrom) * 110 : 0}ms${nw && eo ? ';--eo:' + -Math.round(eo(i)) + 'ms' : ''}">${squeezeHTML(c, W, open)}</span>`; };
    if (n >= 5) {
      const t = top || cards.slice(3, 5), b = bottom || cards.slice(0, 3);
      return `<div class="hrow">${t.map(one).join('')}</div><div class="hrow">${b.map(one).join('')}</div>`;
    }
    return `<div class="hrow">${cards.map(one).join('')}</div>`;
  }
  function zoomHTML(pid, cards, label, extra = '') {
    const W = Math.min(74, Math.floor((Math.min(innerWidth, 440) - 80) / Math.max(3, Math.min(cards.length, 5))));
    return `<div class="zoom" id="zoomBg"><div class="zbox">
      <div class="zt">${avatar(pid)}<b>${esc(pname(pid))}</b>${label ? `<span class="lab">${esc(label)}</span>` : ''}</div>
      <div class="zhand">${cards.map(c => faceHTML(c, W)).join('')}</div>${extra}
      <p class="hint center">点任何地方关掉</p></div></div>`;
  }
  // 结算榜：第一名排最上面，输的人先付钱进池，赢的人照名次拿钱
  function showdownHTML({ title, rows, note, pot, you, quick }) {
    const n = rows.length, H = innerHeight - 44 - 84 - 56 - (note ? 30 : 0);
    const rh = clamp(Math.floor(H / n), 34, 60), cw = clamp(Math.floor(rh * 0.5), 15, 30);
    const T0 = 760 + n * 60; let wi = 0;
    return `<div class="sdsheet ${quick ? 'quick' : ''}" ${quick ? `style="--el:-${Math.round(fx.t('sheet:' + quick))}ms"` : ''}><div class="show-h"><b>${title}</b><span class="pot" id="pot"><i class="coin"></i>${pot || ''}</span><button class="pill" id="showHide">看桌子</button></div>
      <div class="show-l">${rows.map((r, i) => {
        const dd = quick ? 260 + i * 70 : r.delta > 0 ? T0 + 620 + wi++ * 380 + 400 : r.delta < 0 ? T0 + 420 : T0;
        return `<div class="srow ${r.id === you ? 'me' : ''} ${i === 0 && r.delta > 0 ? 'first' : ''}" data-pid="${esc(r.id)}" style="--i:${i};--rh:${rh}px;--dd:${dd}ms">
          <span class="rk">${i + 1}</span>${avatar(r.id, 'sm')}<span class="snm">${esc(pname(r.id))}<small>${esc(r.label || '')}</small></span>
          <span class="scards">${r.cards(cw)}</span>
          <b class="dl ${r.delta > 0 ? 'up' : r.delta < 0 ? 'dn' : ''}">${sign(r.delta)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</b></div>`;
      }).join('')}</div>${note ? `<p class="show-n">${note}</p>` : ''}</div>`;
  }
  function showdownFx(key, rows, you) {
    if (!fx.once('sd:' + key)) return;
    const n = rows.length, T0 = 760 + n * 60, sel = id => `.srow[data-pid="${id}"] .dl`;
    sfx.whoosh(0.4);
    const losers = rows.filter(r => r.delta < 0), winners = rows.filter(r => r.delta > 0);
    setTimeout(() => losers.forEach(r => fx.fly(sel(r.id), '#pot', 3, { gap: 60 })), T0);
    winners.forEach((r, i) => setTimeout(() => {
      fx.fly('#pot', sel(r.id), i === 0 ? 9 : 4);
      if (r.id === you) { setTimeout(() => (i === 0 ? sfx.big() : sfx.win()), 420); if (i === 0) setTimeout(() => fx.confetti(), 380); fx.vib(40); }
    }, T0 + 620 + i * 380));
    const mine = rows.find(r => r.id === you);
    if (mine && mine.delta < 0) setTimeout(() => sfx.lose(), T0 + 500);
  }

  // 结算动画（在桌子上）：第一名先收钱，输给他的人筹码全部飞过去；然后第二、第三；剩下的一起
  function payFx(key, order, duels, you, done) {
    if (!fx.once('pay:' + key)) return;
    const sel = id => (id === you ? '#meAv' : `[data-seat="${id}"] .av`);
    const unspot = () => $$('.spot').forEach(e => e.classList.remove('spot'));
    const wins = order.map(id => ({ id, pays: duels.filter(d => d.win === id) })).filter(w => w.pays.length);
    const steps = wins.slice(0, 3).map(w => [w]); if (wins.length > 3) steps.push(wins.slice(3));
    const MED = ['🥇 第一名', '🥈 第二名', '🥉 第三名'];
    let t = 1000; setTimeout(() => sfx.drum(), 560); setTimeout(() => sfx.drum(), 740);
    steps.forEach((grp, si) => {
      const solo = grp.length === 1;
      setTimeout(() => {
        unspot(); let nsnd = 0;
        grp.forEach(w => {
          const tot = w.pays.reduce((s, d) => s + d.amt, 0);
          if (solo) { const el = $(w.id === you ? '.meh' : `[data-seat="${w.id}"]`); if (el) el.classList.add('spot'); }
          w.pays.forEach(d => { fx.fly(sel(d.lose), sel(w.id), solo ? clamp(d.mult + 1, 2, 4) : 1, { gap: 55, dur: 540, snd: nsnd++ < 6 }); if (solo) fx.pop(sel(d.lose), '-' + d.amt, 'dn'); });
          setTimeout(() => fx.pop(sel(w.id), '+' + tot, 'up big'), 560);
          if (w.id === you) setTimeout(() => { if (si === 0) { sfx.big(); fx.confetti(); } else sfx.win(); fx.vib(40); }, 520);
          if (solo) fx.banner(`<b>${MED[si]}</b><span>${esc(pname(w.id))}</span><i>${w.pays.length} 个人给他钱　+${tot}</i>`, si === 0 ? 1450 : 1100);
        });
        if (!solo) fx.banner(`<span>其他人互相结算</span>`, 900);
      }, t);
      t += si === 0 ? 1550 : solo ? 1180 : 950;
    });
    setTimeout(() => { unspot(); done(); }, t + 120);
  }

  const NDG_RULES = `<div class="zoom" id="rulesX"><div class="rules" onclick="event.stopPropagation()"><h3>📜 牛冬菇规则</h3>
    <p><b>每一关</b>：每两个人互相比，赢的拿 底注 × 倍数。</p>
    <p><b>第一关 比大小</b>：大的赢。同样号码撞就比花色 黑桃 > 红心 > 梅花 > 方块，小的赔双倍（底注 2：9♦ 赔 9♠ 4 块；A 撞 A 赔 2×2×2 = 8 块）。鬼牌就是黑桃 A；鬼牌撞到真的黑桃 A，鬼牌赔 底注×3×2（底注 2 = 12）。鬼牌撞鬼牌：两个人剪刀石头布，输的赔 12。</p>
    <p><b>第二关 看点数</b>：3 张加起来取个位。</p>
    <p><b>第三关 凑十</b>：自己排，下面 3 张凑 10 / 20 / 30，上面 2 张算点数。上面的 3 可以当 6。十点 ×2，对子 ×3，鬼牌 + 公仔（J Q K，10 不算）最大 ×5。真的十点撞有鬼牌的十点，真的赢，鬼牌赔 底注×2×2（底注 2 = 8）。</p>
    <p><b>第四关 公牌</b>：手上的鬼牌换新牌。翻 2 张公牌，从 7 张里面自己挑 5 张，比扑克组合。</p>
    <button class="btn gold" id="rulesOk" onclick="this.closest('.zoom').click()">知道了</button></div></div>`;
  // ═════════ 牛冬菇 ═════════
  const SHOW = [0, 1, 3, 5, 5];
  const STAGE_NAME = ['', '第一关 比大小', '第二关 看点数', '第三关 凑十', '第四关 公牌'];
  const ndgCanAuto = (o, id) => o.auto === 'all' || (o.auto === 'pick' && !!(o.autoIds || {})[id]);
  function ndgRoll(st, ids) {
    const g = st.g;
    g.round = (g.round || 0) + 1;
    g.inRound = ids;
    const fixed = +(gopt(st, 'ndg').ante || 0); // 房主可以定底注，或者丢骰子
    if (fixed > 0) { g.dice = []; g.ante = fixed; } else { const r = NDG.rollAnte(); g.dice = r.dice; g.ante = r.ante; }
    g.deck = NDG.newDeck(ids.length > 10 ? 2 : 1);
    g.hands = {}; g.community = []; g.result = null; g.roundDelta = {}; g.open = {}; g.swapped = {}; g.swapIdx = {}; g.arr = {}; g.rps = null;
    ids.forEach(id => (g.roundDelta[id] = 0));
    g.stage = 0; g.phase = 'dice';
  }
  function ndgSettle(st) {
    const g = st.g;
    const ps = g.inRound.map(id => ({ id, hand: g.hands[id], arr: g.stage >= 3 ? (g.arr || {})[id] : undefined }));
    const r = NDG.stageSettle(g.stage, ps, g.community, g.ante);
    for (const [id, d] of Object.entries(r.delta)) {
      const p = st.players.find(x => x.id === id); if (p) p.chips += d;
      g.roundDelta[id] = (g.roundDelta[id] || 0) + d;
    }
    g.result = { stage: g.stage, delta: r.delta, duels: r.duels, evals: r.evals };
    g.phase = g.stage === 4 ? 'end' : 'reveal';
    const rp = g.stage === 1 && r.duels.find(d => d.rps); // 鬼牌撞鬼牌：两个人剪刀石头布
    if (rp) { g.rps = { a: rp.a, b: rp.b, p: {}, n: 0, last: null }; g.phase = 'rps'; g.at = rNow(); }
  }
  const RPS = ['✊', '✌️', '✋'], RPS_N = ['石头', '剪刀', '布'];
  function ndgRps(st, id, k) {
    const g = st.g, r = g.rps;
    if (g.phase !== 'rps' || !r || (id !== r.a && id !== r.b) || r.p[id] != null || !(k >= 0 && k <= 2)) return false;
    r.p[id] = k;
    if (r.p[r.a] == null || r.p[r.b] == null) return;
    const x = r.p[r.a], y = r.p[r.b];
    r.last = { a: x, b: y }; r.n += 1;
    if (x === y) { r.p = {}; return; } // 一样就再来
    const aWin = (x + 1) % 3 === y; // 石头赢剪刀、剪刀赢布、布赢石头
    const win = aWin ? r.a : r.b, lose = aWin ? r.b : r.a, amt = g.ante * 6;
    for (const [id2, d] of [[win, amt], [lose, -amt]]) { const p = st.players.find(q => q.id === id2); if (p) p.chips += d; g.roundDelta[id2] = (g.roundDelta[id2] || 0) + d; g.result.delta[id2] = (g.result.delta[id2] || 0) + d; }
    g.result.duels.push({ win, lose, amt, mult: 6, why: '鬼牌撞鬼牌，剪刀石头布输的赔 ×3×2' });
    r.win = win; g.phase = 'reveal'; g.at = rNow();
  }
  // 一个人开牌：马上亮给全部人看。全部人开了就自动算
  function ndgOpen(st, id, arr) {
    const g = st.g;
    if (g.phase !== 'deal' || !g.inRound.includes(id)) return false;
    g.open = g.open || {};
    if (g.open[id]) return false;
    g.open[id] = true;
    if (Array.isArray(arr) && arr.length === (g.stage === 3 ? 3 : g.stage === 4 ? 5 : -1)) { g.arr = g.arr || {}; g.arr[id] = arr; } // 第三关：下面 3 张；第四关：自己挑的 5 张
    if (g.inRound.every(x => g.open[x])) ndgSettle(st);
  }
  let ndgT = 0;
  GAMES.ndg = {
    icon: '🍄', name: '牛冬菇', sub: '骰子定底注，四关比输赢', how: '自己眯牌，翻完就亮给大家看。第三关自己排：下面 3 张要凑成 10 / 20 / 30。全部人开了就自动算筹码。', tags: ['牌局'], color: '#c8322b', min: 2, max: 12, chips: true, full: true,
    defaults: { auto: 'none', ante: 0 },
    settings(V) {
      const o = gopt(V, 'ndg'), seg = [['none', '没有人（自己排）'], ['pick', '指定的人'], ['all', '全部人']];
      const an = +(o.ante || 0);
      return `<label>底注</label><div class="seg">${[[0, '🎲 丢骰子'], [2, '2'], [5, '5'], [10, '10'], [20, '20']].map(([k, t]) => `<button class="${an === k ? 'on' : ''}" data-opt="ndg:ante:${k}">${t}</button>`).join('')}</div>
        <label>第三关凑十，谁有「帮我自动排」按钮</label><div class="seg">${seg.map(([k, t]) => `<button class="${o.auto === k ? 'on' : ''}" data-opt="ndg:auto:${k}">${t}</button>`).join('')}</div>
        ${o.auto === 'pick' ? `<div class="pickp">${V.players.filter(p => !p.bot).map(p => `<button class="pill ${(o.autoIds || {})[p.id] ? 'on' : ''}" data-optt="ndg:autoIds:${esc(p.id)}">${(o.autoIds || {})[p.id] ? '✓ ' : ''}${esc(p.name)}</button>`).join('')}</div><p class="hint">点名字给他按钮。玩的时候点他的位子也可以改。</p>` : ''}`;
    },
    start(st, ids) { st.g = { t0: rNow() }; ndgRoll(st, ids); return st.g; },
    stop() { clearInterval(ndgT); ndgT = 0; },
    record(V) { const g = V.g; if (g.phase === 'end' && g.roundDelta && g.roundDelta[V.you] != null) record('ndg', 'round', g.roundDelta[V.you], { ante: g.ante }, `ndg:${V.code}:${g.t0}:${g.round}`); },
    view(st, pid) {
      const g = st.g;
      const showN = g.phase === 'reveal' || g.phase === 'end' || g.phase === 'comm1' || g.phase === 'rps' ? SHOW[g.stage] : SHOW[Math.max(0, g.stage - 1)];
      const open = g.phase === 'deal' ? g.open || {} : {};
      const hands = {};
      const hid = id => (g.stage === 4 && (g.phase === 'comm1' || g.phase === 'deal') ? (g.swapIdx || {})[id] || [] : []); // 第四关换来的新牌，开牌前别人看不到
      for (const [id, h] of Object.entries(g.hands || {})) hands[id] = id === pid || open[id] ? h : h.map((c, i) => (i < showN && !hid(id).includes(i) ? c : null));
      const { deck, ...rest } = g;
      return { ...rest, hands };
    },
    acts: {
      roll() { save(st => { if (st.g.phase !== 'end') return false; ndgRoll(st, st.players.map(p => p.id).slice(0, 12)); }); },
      deal() {
        save(st => {
          const g = st.g;
          if (!(g.phase === 'dice' || g.phase === 'reveal' || g.phase === 'comm1')) return false;
          const draw = () => { let c = g.deck.shift(); while (c && c.j) { g.deck.push(c); c = g.deck.shift(); } return c; }; // 公牌 / 换牌不要鬼
          g.result = null;
          if (g.phase === 'comm1') { g.community.push(draw()); g.phase = 'deal'; }
          else if (g.stage === 3) { // 进第四关：手上的鬼牌换一张，翻第一张公牌
            g.stage = 4; g.swapped = {};
            g.swapIdx = {};
            g.inRound.forEach(id => { g.hands[id] = g.hands[id].map((c, i) => { if (!c.j) return c; g.swapped[id] = (g.swapped[id] || 0) + 1; (g.swapIdx[id] = g.swapIdx[id] || []).push(i); return draw(); }); });
            g.community = [draw()];
            g.phase = 'comm1';
            return;
          } else {
            const add = [1, 2, 2][g.stage] || 0;
            g.stage += 1;
            g.inRound.forEach(id => { g.hands[id] = [...(g.hands[id] || []), ...g.deck.splice(0, add)]; });
            g.phase = 'deal';
          }
          g.open = {}; g.arr = {}; g.at = rNow();
        });
      },
      open(arr) { save(st => ndgOpen(st, me.id, arr)); },
      reveal() { save(st => { if (st.g.phase !== 'deal') return false; ndgSettle(st); }); },
      rps(k) { save(st => ndgRps(st, me.id, k)); },
      rpsSkip() { save(st => { const r = st.g.rps; if (st.g.phase !== 'rps') return false; for (const id of [r.a, r.b]) if (r.p[id] == null) return ndgRps(st, id, Math.floor(Math.random() * 3)); }); },
    },
    onPeek() {
      if (!S || S.phase !== 'play' || S.game !== 'ndg') return;
      const g = S.g, h = g.hands[me.id] || [];
      if (g.phase === 'deal' && h.length && h.every(c => peeked[c.id]) && !(g.open || {})[me.id]) { if (g.stage >= 3) render(); else this.acts.open(); } // 第三关自己排、第四关自己按开牌
    },
    render(V) {
      const g = V.g, isHost = role === 'host', A = this.acts, O = gopt(V, 'ndg');
      const K = `ndg:${V.gid}:${g.round}`, pk = `${K}:${g.stage}:${g.phase}`;
      peekReset(K);
      if (ui.pk !== pk) { ui.pk = pk; ui.hideShow = false; ui.wantSheet = false; ui.pick = []; ui.zoom = null; ui.arr = null; ui.sel = null; }
      const R = g.result, showRes = g.phase === 'reveal' || g.phase === 'end';
      const paying = showRes && !!R && ui.paid !== pk && fx.t(pk + ':pay0') < 9000; // 桌子上还在一名一名收钱
      const others = g.inRound.filter(id => id !== V.you), inMe = g.inRound.includes(V.you);
      const opened = g.open || {}, waitOpen = g.inRound.filter(id => !opened[id]), arrs = g.arr || {};
      const newFrom = g.phase === 'deal' ? [99, 0, 1, 3, 99][g.stage] : 99;
      const mw = miniW(others.length) - (g.stage >= 3 && others.length > 3 ? 3 : 0);
      // 一个人现在亮出来的牌型（开了就算得出来）
      const evOf = id => (showRes && R ? R.evals[id] : g.phase === 'deal' && opened[id] && (g.hands[id] || []).every(Boolean) ? NDG.evalOne(g.stage, g.hands[id], g.community, g.stage === 3 ? arrs[id] : undefined) : null);
      // 第三关：下面 3 张 + 上面 2 张 的排法
      const layout = (id, h, ev) => {
        if (g.stage !== 3 || h.length < 5 || h.some(c => !c)) return null;
        const by = Object.fromEntries(h.map(c => [c.id, c]));
        const b = ev && ev.bottom && ev.bottom.length ? ev.bottom : arrs[id]; if (!b) return null;
        return { bottom: b.map(i => by[i]), top: h.filter(c => !b.includes(c.id)) };
      };
      const seats = others.map((id, i) => {
        const h = g.hands[id] || [], ev = evOf(id), d = R && R.delta[id];
        const isOpen = g.phase === 'deal' && opened[id];
        let tag = '';
        if (g.phase === 'deal') tag = isOpen ? `<div class="tg2 ok popin" style="--eo:-${Math.round(fx.t(pk + ':ot:' + id))}ms">${esc((ev && ev.label) || '开了')}</div>` : `<div class="tg2 dim">眯牌中</div>`;
        else if (ev && showRes) tag = `<div class="tg2">${esc(ev.label || '')}${d && !paying ? ` <b class="${d > 0 ? 'up' : 'dn'}">${sign(d)}</b>` : ''}</div>`;
        const lay = (isOpen || showRes) && layout(id, h, ev), list = lay ? [...lay.bottom, 'gap', ...lay.top] : h;
        return seatHTML(i, others.length, id, {
          cls: isOpen ? 'opened' : '', tag, mini: isOpen ? `style="--eo:-${Math.round(fx.t(pk + ':o:' + id))}ms"` : '',
          cards: list.map((c, k) => (c === 'gap' ? '<i class="mgap"></i>' : `<span class="mc ${k >= newFrom && !isOpen ? 'dealt' : ''}" style="--d:${k >= newFrom ? 120 + i * 60 + (k - newFrom) * 70 : 0}ms">${faceHTML(c, mw, 'sm')}</span>`)).join(''),
        });
      }).join('');
      const dice = g.dice.map(d => `<div class="die d${d}">${'<i></i>'.repeat(d)}</div>`).join(g.dice.length === 2 ? '<span class="plus">+</span>' : '');
      const newComm = i => (g.phase === 'comm1' && i === 0) || (g.phase === 'deal' && g.stage === 4 && i === 1);
      const sw = g.stage === 4 && g.swapped ? Object.keys(g.swapped) : [];
      const sitting = V.players.filter(p => !g.inRound.includes(p.id));
      const center = `<div class="tc">
        <div class="tc-st">第 ${g.round} 局　${g.phase === 'dice' ? (g.dice.length ? '摇骰子定底注' : '房主定的底注') : STAGE_NAME[g.stage]}</div>
        <div class="tc-row">${g.dice.length ? `<div class="dice ${g.phase === 'dice' ? 'rolling' : ''}">${dice}</div>` : ''}<div class="ante ${g.phase === 'dice' ? 'pop' : ''}">底注<b>${g.ante}</b></div></div>
        <div class="tc-cards"><div class="deck" id="deck"></div>${g.community.map((c, i) => `<span class="cc ${newComm(i) ? 'flipin' : ''}">${faceHTML(c, 42, 'sm')}</span>`).join('')}</div>
        ${sw.length && (g.phase === 'comm1' || g.phase === 'deal') ? `<div class="tc-n">鬼牌换新牌：${sw.map(id => esc(pname(id))).join('、')}</div>` : ''}
        ${sitting.length ? `<div class="tc-n">下一局加入：${sitting.map(p => esc(p.name)).join('、')}</div>` : ''}
      </div>`;
      // 我的牌
      const myH = g.hands[V.you] || [], myEv = inMe ? evOf(V.you) : null, myD = R && R.delta[V.you];
      const allPeeked = myH.length && myH.every(c => peeked[c.id]);
      const myOpen = !!opened[V.you] || showRes;
      // 第三关自己排：点两张牌换位置。ui.arr = [上, 上, 下, 下, 下]
      const arranging = inMe && g.phase === 'deal' && g.stage === 3 && !opened[V.you] && allPeeked && myH.length === 5;
      let hand = '', arrEv = null, arrBest = null, tipTx = '', picking = false, pickEv = null, pickBest = null;
      if (arranging) {
        if (!ui.arr || ui.arr.length !== 5 || ui.arr.some(id => !myH.find(c => c.id === id))) ui.arr = [3, 4, 0, 1, 2].map(i => myH[i].id);
        const by = Object.fromEntries(myH.map(c => [c.id, c])), W = handW(5);
        arrEv = NDG.evalOne(3, myH, [], ui.arr.slice(2)); arrBest = NDG.evalOne(3, myH, []);
        const one = id => `<button class="hc arrc ${ui.sel === id ? 'sel' : ''}" data-arr="${esc(id)}">${faceHTML(by[id], W)}</button>`;
        hand = `<div class="hrow">${ui.arr.slice(0, 2).map(one).join('')}</div><div class="hrow arrb ${arrEv.cat ? 'ok' : ''}">${ui.arr.slice(2).map(one).join('')}</div>`;
        const bs = ui.arr.slice(2).map(id => by[id]), sum = bs.some(c => c.j) ? null : bs.reduce((s, c) => s + NDG.pt(c.r), 0);
        tipTx = arrEv.cat ? `下面凑成了 ✓　上面：${arrEv.label}` : `下面 3 张要凑 10 / 20 / 30${sum != null ? `，现在 ${sum}` : ''}`;
      } else if (inMe && g.phase === 'deal' && g.stage === 4 && !opened[V.you] && allPeeked && g.community.length === 2) {
        // 第四关：手上 5 张 + 2 张公牌，自己挑 5 张
        picking = true;
        const all7 = [...myH, ...g.community], ok = id => all7.some(c => c.id === id);
        ui.pick = (ui.pick || []).filter(ok);
        const W = handW(5), one = c => `<button class="hc arrc ${ui.pick.includes(c.id) ? 'sel' : ''}" data-p4="${esc(c.id)}">${faceHTML(c, W)}</button>`;
        hand = `<div class="hrow p4c"><span>公牌</span>${g.community.map(one).join('')}</div><div class="hrow">${myH.slice(0, 2).map(one).join('')}</div><div class="hrow">${myH.slice(2).map(one).join('')}</div>`;
        pickEv = ui.pick.length === 5 ? NDG.evalOne(4, myH, g.community, ui.pick) : null; pickBest = NDG.evalOne(4, myH, g.community);
        tipTx = ui.pick.length === 5 ? `你挑的：${pickEv.label}` : `从 7 张里面挑 5 张（已经挑 ${ui.pick.length} 张）`;
      } else if (inMe && myH.length) {
        const lay = myOpen && layout(V.you, myH, myEv);
        hand = lay ? handHTML(myH, { open: true, top: lay.top, bottom: lay.bottom }) : handHTML(myH, { open: myOpen, newFrom });
      }
      const meP = V.players.find(p => p.id === V.you) || { chips: 0 };
      const mep = inMe ? `<div class="mep">
          <div class="meh"><span id="meAv">${avatar(V.you)}</span><b>${esc(pname(V.you))}</b><span class="ch">${meP.chips}</span>
            ${myEv && myOpen && myEv.label ? `<span class="lab">${esc(myEv.label)}</span>` : ''}${myD != null && showRes && !paying ? `<span class="mdl ${myD > 0 ? 'up' : myD < 0 ? 'dn' : ''}">${sign(myD)}</span>` : ''}
            ${picking ? `<span class="tip ${pickEv ? 'ok' : ''}">${esc(tipTx)}</span>` : arranging ? `<span class="tip ${arrEv.cat ? 'ok' : ''}">${esc(tipTx)}</span>` : !myOpen && myH.some(c => !peeked[c.id]) ? `<span class="tip">按住牌边慢慢拉开，点两下直接翻</span>` : ''}</div>
          ${g.stage === 4 && g.community.length && myH.length && !picking ? `<div class="mycomm"><span>公牌</span>${g.community.map(c => faceHTML(c, 46, 'sm')).join('')}<span>+ 你的 5 张，挑最好的 5 张比</span></div>` : ''}
          <div class="hand">${hand || '<span class="hint">等发牌</span>'}</div>
        </div>` : `<div class="mep"><p class="hint center">这局你在旁边看，下一局自动加入</p></div>`;
      // 下面的按钮
      let bar = '', act = null;
      if (g.phase === 'deal') {
        if (arranging) {
          bar = arrEv.cat ? `<button class="btn gold big" id="arrGo">排好了，丢上桌</button>`
            : arrBest.cat ? `<div class="wait">点两张牌换位置<small>下面 3 张凑成 10 / 20 / 30，上面 2 张才算点数</small></div>`
            : `<button class="btn big" id="arrGo">这手凑不成，直接丢上桌</button>`;
          const links = [];
          if (ndgCanAuto(O, V.you) && arrBest.cat && !(arrEv.cat && arrEv.score.join() === arrBest.score.join())) links.push(`<button class="link" id="arrAuto">帮我自动排</button>`);
          if (!arrEv.cat && arrBest.cat) links.push(`<button class="link" id="arrGive">凑不到，当没有</button>`);
          if (links.length) bar += `<div class="links">${links.join('')}</div>`;
        } else if (picking) {
          bar = pickEv ? `<button class="btn gold big" id="open4">用这 5 张开牌（${esc(pickEv.label)}）</button>` : `<div class="wait">点 5 张牌<small>手上的和公牌都可以挑，挑最大的组合</small></div>`;
          if (ndgCanAuto(O, V.you) && !(pickEv && pickEv.score.join() === pickBest.score.join())) bar += `<div class="links"><button class="link" id="pickAuto">帮我挑最好的</button></div>`;
        } else if (inMe && !opened[V.you]) bar = `<div class="wait">翻开你的 ${myH.length} 张牌<small>${g.stage === 4 ? '翻完按「开牌」，跟 2 张公牌一起比' : '全部翻完就自动亮给大家看'}</small></div>`;
        else bar = `<div class="wait">等 ${waitOpen.length} 个人开牌<small>${waitOpen.map(id => esc(pname(id))).join('、')}</small></div>`;
        if (isHost && waitOpen.some(id => id !== V.you && !isBot(id))) bar += `<button class="link" id="forceOpen">不等了，直接开牌</button>`;
      } else if (isHost) {
        act = { dice: ['deal', '发牌'], reveal: ['deal', g.stage === 3 ? '翻第一张公牌' : '下一关，再发 2 张'], comm1: ['deal', '翻第二张公牌'], end: ['roll', '下一局'] }[g.phase];
        bar = act ? `<button class="btn gold big" id="gact">${act[1]}</button>` : '';
        if (g.phase === 'end' || g.phase === 'dice') { const an = +(O.ante || 0); bar = `<div class="antebar"><span>${g.phase === 'end' ? '下一局' : '这局'}底注</span>${[[0, '🎲'], [2, '2'], [5, '5'], [10, '10'], [20, '20']].map(([k, t]) => `<button class="${an === k ? 'on' : ''}" data-ante="${k}">${t}</button>`).join('')}</div>` + bar; }
      } else bar = `<div class="wait">${{ dice: '等房主发牌', reveal: '等房主进下一关', comm1: '等房主翻第二张公牌', end: '等房主开下一局', rps: '' }[g.phase]}</div>`;
      // 鬼牌撞鬼牌：剪刀石头布
      let rpsBox = '';
      if (g.phase === 'rps' && g.rps) {
        const r = g.rps, mine = V.you === r.a || V.you === r.b, picked = r.p[V.you] != null;
        rpsBox = `<div class="rpsbox"><b>🃏 鬼牌撞鬼牌！</b><span>${esc(pname(r.a))} VS ${esc(pname(r.b))}　剪刀石头布，输的赔 ${g.ante * 6}</span>${r.last ? `<em>上一把：${RPS[r.last.a]} 对 ${RPS[r.last.b]}，一样，再来！</em>` : ''}</div>`;
        bar = mine && !picked ? `<div class="rpsb">${RPS.map((e, k) => `<button class="nohold" data-rps="${k}">${e}<small>${RPS_N[k]}</small></button>`).join('')}</div>`
          : `<div class="wait">${mine ? '你出了 ' + RPS[r.p[V.you]] + '，等对方' : `等 ${esc(pname(r.a))} 和 ${esc(pname(r.b))} 剪刀石头布`}</div>${isHost ? '<button class="link" id="rpsSkip">他们不动，帮他们随便出</button>' : ''}`;
      }
      // 结算：先在桌子上一名一名收钱，再出结算榜
      let sheet = '', rows = null;
      if (showRes && R) {
        const end = g.phase === 'end';
        rows = g.inRound.map(id => {
          const ev = R.evals[id] || {}, h = (g.hands[id] || []).filter(Boolean), lay = layout(id, h, ev);
          const list = lay ? [...lay.bottom, 'gap', ...lay.top] : h;
          return { id, label: ev.label, stage: R.delta[id], delta: end ? g.roundDelta[id] : R.delta[id], sub: end ? '这关 ' + sign(R.delta[id]) : '', cards: cw => list.map(c => (c === 'gap' ? '<i class="sgap"></i>' : c ? faceHTML(c, cw, 'sm') : '')).join('') };
        }).sort((a, b) => b.delta - a.delta);
        if (paying && isHost) bar = `<div class="wait">算钱中…</div>`;
        if (!paying && (end ? !ui.hideShow : ui.wantSheet)) sheet = showdownHTML({ title: end ? `第 ${g.round} 局 总结算` : STAGE_NAME[g.stage] + ' 结算', rows, you: V.you, pot: '底注 ' + g.ante, quick: pk, note: end ? '🧧 红包那一层在 TNG 自己玩：输的人准备双倍，分 2 封，赢家抽 1 封' : '' });
      }
      let zoom = '';
      if (ui.zoom && g.hands[ui.zoom]) {
        const ev = evOf(ui.zoom), zid = ui.zoom;
        const extra = (g.community.length ? `<div class="zcomm">公牌 ${g.community.map(c => faceHTML(c, 40, 'sm')).join('')}</div>` : '')
          + (isHost && !isBot(zid) && O.auto !== 'all' ? `<button class="pill ${ndgCanAuto(O, zid) ? 'on' : ''}" id="zAuto">${ndgCanAuto(O, zid) ? '✓ 他有「帮我自动排」按钮（点一下拿掉）' : '给他「帮我自动排」按钮'}</button>` : '');
        zoom = zoomHTML(zid, g.hands[zid], ev ? ev.label : '', extra);
      }
      const html = `<div class="smain" style="--el:-${Math.round(fx.t(pk))}ms">
          <div class="tbl ${others.length >= 7 ? 'tight' : ''} ${paying ? 'paying' : ''}"><div class="felt"></div><button class="pill rulesbtn" id="ndgRules">📜 规则</button>${center}${seats}${showRes && !paying && !sheet ? `<button class="pill back" id="showHide">${g.phase === 'end' ? '看结算' : '看这关谁赢谁输'}</button>` : ''}${rpsBox}</div>
          ${mep}${sheet}
        </div>
        <div class="bar">${bar}</div>${zoom}${ui.ndgRules ? NDG_RULES : ''}`;
      return {
        html, bind() {
          if (act && !paying) on('gact', A[act[0]]);
          const go = () => { sfx.card(); fx.vib(20); A.open(ui.arr.slice(2)); };
          on('arrGo', go);
          on('arrGive', () => confirm('其实这手牌凑得成。确定当没有？') && go());
          on('arrAuto', () => { const b = arrBest.bottom; ui.arr = [...myH.filter(c => !b.includes(c.id)).map(c => c.id), ...b]; ui.sel = null; sfx.card(); render(); });
          $$('[data-arr]').forEach(el => (el.onclick = () => {
            const id = el.dataset.arr;
            if (!ui.sel) ui.sel = id; else if (ui.sel === id) ui.sel = null;
            else { const a = ui.arr.indexOf(ui.sel), b = ui.arr.indexOf(id); [ui.arr[a], ui.arr[b]] = [ui.arr[b], ui.arr[a]]; ui.sel = null; sfx.card(); }
            sfx.tap(); render();
          }));
          on('forceOpen', () => confirm('还没开牌：' + waitOpen.map(pname).join('、') + '。直接开？') && A.reveal());
          on('showHide', () => { if (g.phase === 'end') ui.hideShow = !ui.hideShow; else ui.wantSheet = !ui.wantSheet; render(); });
          on('open4', () => { if (!ui.pick || ui.pick.length !== 5) return; sfx.card(); sfx.flip(0.06); fx.vib(30); A.open(ui.pick.slice()); });
          on('ndgRules', () => { ui.ndgRules = true; render(); }); on('rulesX', () => { ui.ndgRules = false; render(); });
          $$('[data-ante]').forEach(b => (b.onclick = () => { sfx.tap(); save(st => { st.opts.ndg = { ...(st.opts.ndg || {}), ante: +b.dataset.ante }; if (st.g.phase === 'dice') { const k = +b.dataset.ante; if (k > 0) { st.g.dice = []; st.g.ante = k; } else { const r = NDG.rollAnte(); st.g.dice = r.dice; st.g.ante = r.ante; } } }); }));
          on('pickAuto', () => { ui.pick = pickBest.used.slice(); sfx.card(); render(); });
          $$('[data-p4]').forEach(el => (el.onclick = () => { const id = el.dataset.p4; ui.pick = ui.pick || []; if (ui.pick.includes(id)) ui.pick = ui.pick.filter(x => x !== id); else if (ui.pick.length < 5) ui.pick.push(id); else return fx.toast('最多 5 张，先点掉一张'); sfx.tap(); render(); }));
          $$('[data-rps]').forEach(b => (b.onclick = () => { sfx.pop(); fx.vib(20); A.rps(+b.dataset.rps); }));
          on('rpsSkip', A.rpsSkip);
          if (g.phase === 'rps' && fx.once(pk + ':rps')) { sfx.drum(); fx.shake(); }
          $$('[data-seat]').forEach(el => (el.onclick = () => { ui.zoom = el.dataset.seat; render(); }));
          on('zoomBg', () => { ui.zoom = null; render(); });
          const za = $('#zAuto'); if (za) za.onclick = e => { e.stopPropagation(); const id = ui.zoom, has = ndgCanAuto(O, id); save(st => { const o = { ...(st.opts.ndg || {}) }, m = { ...(o.autoIds || {}) }; if (has) delete m[id]; else m[id] = true; o.auto = 'pick'; o.autoIds = m; st.opts.ndg = o; }); };
          fx.deal('#deck');
          if (fx.once(pk + ':snd')) {
            if (g.phase === 'dice') sfx.dice();
            if (g.phase === 'deal' && newFrom < 99) for (let i = 0; i < Math.min(7, g.inRound.length + 1); i++) sfx.card(0.1 + i * 0.08);
            if (g.phase === 'comm1' || (g.phase === 'deal' && g.stage === 4)) sfx.flip(0.15);
          }
          others.forEach(id => { if (g.phase === 'deal' && opened[id] && fx.once(pk + ':os:' + id)) { sfx.card(); sfx.flip(0.08); } });
          // 牌都翻过了（例如第四关没有新牌）：等一下就自动亮牌
          if (g.phase === 'deal' && inMe && !opened[V.you] && allPeeked && g.stage < 3 && fx.once(pk + ':auto')) setTimeout(() => { if (ui.pk === pk) A.open(); }, g.stage === 4 ? 1300 : 300);
          if (paying) payFx(pk, rows.slice().sort((a, b) => b.stage - a.stage).map(r => r.id), R.duels, V.you, () => { ui.paid = pk; const mine = rows.find(r => r.id === V.you); if (mine && mine.stage < 0) sfx.lose(); render(); });
          // 电脑一个一个开牌（房主的手机帮它们开）
          if (isHost && !ndgT) ndgT = setInterval(() => {
            const s = S && S.phase === 'play' && S.game === 'ndg' && S.g;
            if (s && s.phase === 'rps' && rNow() - (s.at || 0) > 1500) for (const id of [s.rps.a, s.rps.b]) if (isBot(id) && s.rps.p[id] == null) return save(st => ndgRps(st, id, Math.floor(Math.random() * 3)));
            if (!s || s.phase !== 'deal') return;
            const bots = s.inRound.filter(isBot), due = bots.filter((id, k) => !(s.open || {})[id] && rNow() - (s.at || 0) > 1300 + k * 600);
            if (due.length) save(st => { let ok = false; for (const id of due) if (ndgOpen(st, id) !== false) ok = true; return ok ? undefined : false; });
          }, 400);
        },
      };
    },
  };

  // ═════════ Ban Luck（21 点）═════════
  // g: { round, banker, bet, ids(闲家), deck, hands, ph:'players'|'banker'|'done', done:{}, opened:{pid:{m,d,label}}, delta }
  function blOpen(st, id) {
    const g = st.g;
    if (g.opened[id]) return;
    const pe = BL.evalHand(g.hands[id]), be = BL.evalHand(g.hands[g.banker]);
    const m = BL.versus(pe, be), d = m * g.bet;
    g.opened[id] = { m, d, label: pe.label };
    g.delta[id] += d; g.delta[g.banker] -= d;
    const p = st.players.find(x => x.id === id); if (p) p.chips += d;
    const b = st.players.find(x => x.id === g.banker); if (b) b.chips -= d;
  }
  function blNew(st, banker, ids) {
    const g = st.g;
    g.round = (g.round || 0) + 1;
    g.banker = banker;
    g.ids = ids.filter(id => id !== banker);
    g.bet = gopt(st, 'banluck').bet;
    g.deck = NDG.newDeck(ids.length > 7 ? 2 : 1, false);
    g.hands = {}; g.done = {}; g.opened = {}; g.delta = {}; g.note = '';
    [...g.ids, banker].forEach(id => (g.hands[id] = g.deck.splice(0, 2)));
    g.ids.forEach(id => (g.delta[id] = 0)); g.delta[banker] = 0;
    const be = BL.evalHand(g.hands[banker]);
    if (BL.isSpecialDeal(be)) { // 庄家一来就 Ban Luck / Ban Ban：全部直接开
      g.note = '庄家 ' + be.label + '，全部直接开';
      g.ids.forEach(id => blOpen(st, id));
      g.ph = 'done';
      return;
    }
    g.ids.forEach(id => { if (BL.isSpecialDeal(BL.evalHand(g.hands[id]))) { g.done[id] = true; blOpen(st, id); } });
    g.ids.forEach(id => { // 电脑：17 才停
      if (!isBot(id) || g.done[id]) return;
      while (g.hands[id].length < 5 && BL.total(g.hands[id]) < 17) g.hands[id].push(g.deck.shift());
      g.done[id] = true;
    });
    g.ph = g.ids.every(id => g.done[id]) ? 'banker' : 'players';
    if (g.ids.every(id => g.opened[id])) g.ph = 'done';
  }
  GAMES.banluck = {
    icon: '🃏', name: 'Ban Luck', sub: '21 点，一个人当庄', how: '闲家要牌或停。庄家可以点人「开他」，够 16 可以全开。', tags: ['牌局'], color: '#2f8f5f', min: 2, max: 12, chips: true, full: true,
    defaults: { bet: 10 },
    start(st, ids) { st.g = { t0: rNow() }; blNew(st, st.hostId, ids); return st.g; },
    record(V) { const g = V.g; if (g.ph === 'done' && g.delta && g.delta[V.you] != null) record('banluck', V.you === g.banker ? 'banker' : 'player', g.delta[V.you], { bet: g.bet }, `bl:${V.code}:${g.t0}:${g.round}`); },
    settings(V) { const o = gopt(V, 'banluck'); return `<label>每注多少筹码</label><div class="seg">${[5, 10, 20, 50].map(n => `<button class="${o.bet === n ? 'on' : ''}" data-opt="banluck:bet:${n}">${n}</button>`).join('')}</div>`; },
    view(st, pid) {
      const g = st.g, hands = {}, all = g.ph === 'done';
      for (const [id, h] of Object.entries(g.hands)) hands[id] = id === pid || all || g.opened[id] ? h : h.map(() => null);
      const { deck, ...rest } = g;
      return { ...rest, hands };
    },
    acts: {
      hit() {
        save(st => {
          const g = st.g, h = g.hands[me.id];
          if (!h || h.length >= 5) return false;
          if (me.id === g.banker) { if (g.ph !== 'banker') return false; }
          else if (g.ph !== 'players' || g.done[me.id]) return false;
          h.push(g.deck.shift());
          const t = BL.total(h);
          if (me.id === g.banker) {
            if (t > 21 || h.length === 5) { g.ids.forEach(id => blOpen(st, id)); g.ph = 'done'; }
          } else if (t >= 21 || h.length === 5) {
            g.done[me.id] = true;
            if (g.ids.every(id => g.done[id])) g.ph = 'banker';
          }
        });
      },
      stand() {
        save(st => {
          const g = st.g;
          if (g.ph !== 'players' || g.done[me.id] || !BL.canStand(g.hands[me.id])) return false;
          g.done[me.id] = true;
          if (g.ids.every(id => g.done[id])) g.ph = 'banker';
        });
      },
      open(id) { save(st => { const g = st.g; if (g.ph !== 'banker' || me.id !== g.banker) return false; blOpen(st, id); if (g.ids.every(x => g.opened[x])) g.ph = 'done'; }); },
      openAll() { save(st => { const g = st.g; if (g.ph !== 'banker' || me.id !== g.banker || !BL.canStand(g.hands[g.banker])) return false; g.ids.forEach(id => blOpen(st, id)); g.ph = 'done'; }); },
      next() { save(st => { if (st.g.ph !== 'done') return false; const ids = st.players.map(p => p.id).slice(0, 12); blNew(st, ids.includes(st.g.banker) && !isBot(st.g.banker) ? st.g.banker : st.hostId, ids); }); },
      becomeBanker() { save(st => { if (st.g.ph !== 'done') return false; blNew(st, me.id, st.players.map(p => p.id).slice(0, 12)); }); },
      forceNext() { save(st => { const g = st.g; if (g.ph !== 'players') return false; g.ids.forEach(id => (g.done[id] = true)); g.ph = 'banker'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host';
      const K = `bl:${V.gid}:${g.round}`, pk = `${K}:${g.ph}`;
      peekReset(K);
      if (ui.pk !== pk) { ui.pk = pk; ui.hideShow = false; ui.zoom = null; }
      const iBank = V.you === g.banker, inGame = iBank || g.ids.includes(V.you), all = g.ph === 'done';
      const others = [g.banker, ...g.ids].filter(id => id !== V.you);
      const mw = miniW(others.length);
      const eo = (id, k) => Math.round(fx.t(`${K}:c:${id}:${k}`));
      const seats = others.map((id, i) => {
        const h = g.hands[id] || [], op = g.opened[id];
        let tag = '';
        if (op) tag = `<div class="tg2 popin" style="--eo:-${Math.round(fx.t(`${K}:op:${id}`))}ms">${esc(op.label)} <b class="${op.d > 0 ? 'up' : op.d < 0 ? 'dn' : ''}">${sign(op.d)}</b></div>`;
        else if (id === g.banker) tag = all ? `<div class="tg2">${esc(BL.evalHand(h).label)}</div>` : '';
        else if (g.ph === 'players') tag = `<div class="tg2 ${g.done[id] ? 'ok' : 'dim'}">${g.done[id] ? '够了' : '要牌中'}</div>`;
        const canOpen = iBank && g.ph === 'banker' && id !== g.banker && !op;
        return seatHTML(i, others.length, id, {
          cls: canOpen ? 'pick' : '', av: id === g.banker ? 'banker' : '', badge: id === g.banker ? '<i class="crown">庄</i>' : '',
          tag: tag + (canOpen ? '<div class="openme">开他</div>' : ''),
          cards: h.map((c, k) => (k < 2 ? `<span class="mc dealt" style="--d:${120 + i * 60 + k * 70}ms">` : `<span class="mc dealt2" style="--eo:-${eo(id, k)}ms">`) + faceHTML(c, mw, 'sm') + '</span>').join(''),
        });
      }).join('');
      const center = `<div class="tc">
        <div class="tc-st">第 ${g.round} 局　${{ players: '闲家要牌', banker: '庄家回合', done: '这局完了' }[g.ph]}</div>
        <div class="tc-row"><div class="ante">每注<b>${g.bet}</b></div></div>
        <div class="tc-cards"><div class="deck" id="deck"></div></div>
        ${g.note ? `<div class="tc-n gold">${esc(g.note)}</div>` : ''}
      </div>`;
      const myH = g.hands[V.you] || [], myE = myH.length ? BL.evalHand(myH) : null, myOp = g.opened[V.you];
      const myDelta = myOp ? myOp.d : iBank && all ? g.delta[V.you] : null;
      const meP = V.players.find(p => p.id === V.you) || { chips: 0 };
      const seen = myH.length && myH.every(c => peeked[c.id] || all || myOp);
      const mep = inGame ? `<div class="mep">
          <div class="meh"><span id="meAv">${avatar(V.you, iBank ? 'banker' : '')}</span><b>${esc(pname(V.you))}${iBank ? '（庄）' : ''}</b><span class="ch">${meP.chips}</span>
            ${seen ? `<span class="lab">${esc(myE.label)}</span>` : ''}${myDelta != null ? `<span class="mdl ${myDelta > 0 ? 'up' : myDelta < 0 ? 'dn' : ''}">${sign(myDelta)}</span>` : ''}
            ${!seen ? `<span class="tip">慢慢眯，点两下直接翻</span>` : ''}</div>
          <div class="hand">${handHTML(myH, { open: all || !!myOp, newFrom: 0, eo: i => (i < 2 ? fx.t(K) - i * 110 : fx.t(`${K}:c:${V.you}:${i}`)) })}</div>
        </div>` : `<div class="mep"><p class="hint center">这局你在旁边看，下一局自动加入</p></div>`;
      const can = BL.canStand(myH);
      let bar = '';
      if (inGame && !iBank && g.ph === 'players' && !g.done[V.you]) bar = `<div class="row2"><button class="btn gold big" id="hit">要牌</button><button class="btn big ${can ? '' : 'dis'}" id="stand">${can ? '够了' : '不够 16'}</button></div>`;
      else if (iBank && g.ph === 'banker') bar = `<div class="row2"><button class="btn gold big" id="hit">要牌</button><button class="btn big ${can ? '' : 'dis'}" id="openAll">${can ? '全开' : '不够 16'}</button></div><div class="wait sm">点上面的人可以先开他</div>`;
      else if (all) bar = `<div class="row2">${iBank || isHost ? `<button class="btn gold big" id="next">下一局</button>` : ''}<button class="btn big" id="becomeBanker">我来当庄</button></div>`;
      else bar = `<div class="wait">${g.ph === 'players' ? '等其他人要牌' : '等庄家开牌'}</div>${isHost && g.ph === 'players' ? `<button class="link" id="forceNext">有人不动？直接到庄家回合</button>` : ''}`;
      let sheet = '', rows = null;
      if (all) {
        rows = [g.banker, ...g.ids].map(id => {
          const h = (g.hands[id] || []).filter(Boolean);
          return { id, label: (id === g.banker ? '庄 ' : '') + (g.opened[id] ? g.opened[id].label : BL.evalHand(h).label), delta: g.delta[id], cards: cw => h.map(c => faceHTML(c, cw, 'sm')).join('') };
        }).sort((a, b) => b.delta - a.delta);
        if (!ui.hideShow) sheet = showdownHTML({ title: `第 ${g.round} 局 结算`, rows, you: V.you, pot: '每注 ' + g.bet });
      }
      let zoom = '';
      if (ui.zoom && g.hands[ui.zoom] && g.hands[ui.zoom][0]) zoom = zoomHTML(ui.zoom, g.hands[ui.zoom], g.opened[ui.zoom] ? g.opened[ui.zoom].label : BL.evalHand(g.hands[ui.zoom]).label);
      const html = `<div class="smain" style="--el:-${Math.round(fx.t(K))}ms">
          <div class="tbl ${others.length >= 9 ? 'tight' : ''}"><div class="felt"></div>${center}${seats}${all && ui.hideShow ? `<button class="pill back" id="showHide">看结算</button>` : ''}</div>
          ${mep}${sheet}
        </div>
        <div class="bar">${bar}</div>${zoom}`;
      return {
        html, bind() {
          on('hit', () => { sfx.card(); A.hit(); }); on('stand', () => can && A.stand()); on('openAll', () => can && A.openAll());
          on('next', A.next); on('becomeBanker', A.becomeBanker); on('forceNext', A.forceNext);
          on('showHide', () => { ui.hideShow = !ui.hideShow; render(); });
          $$('[data-seat]').forEach(el => (el.onclick = () => {
            const id = el.dataset.seat;
            if (iBank && g.ph === 'banker' && id !== g.banker && !g.opened[id]) return A.open(id);
            if (g.hands[id] && g.hands[id][0]) { ui.zoom = id; render(); }
          }));
          on('zoomBg', () => { ui.zoom = null; render(); });
          fx.deal('#deck');
          if (fx.once(K + ':snd')) for (let i = 0; i < Math.min(8, others.length * 2 + 2); i++) sfx.card(0.1 + i * 0.07);
          // 有人被开：筹码在庄家和他之间飞
          Object.entries(g.opened).forEach(([id, op]) => {
            if (!fx.once(`${K}:opfx:${id}`) || all) return;
            const el = x => (x === V.you ? '#meAv' : `[data-seat="${x}"] .av`);
            sfx.flip();
            if (op.d > 0) fx.fly(el(g.banker), el(id), 5); else if (op.d < 0) fx.fly(el(id), el(g.banker), 5);
            const mine = id === V.you ? op.d : iBank ? -op.d : 0;
            if (mine > 0) setTimeout(() => sfx.win(), 450); else if (mine < 0) setTimeout(() => sfx.lose(), 450);
          });
          if (rows && !ui.hideShow) showdownFx(pk, rows, V.you);
        },
      };
    },
  };

  function seatXY(i, n) { const a = Math.PI * (1.1 - (n === 1 ? 0.6 : (i / (n - 1)) * 1.2)); return [50 + 44 * Math.cos(a), 47 - 44 * Math.sin(a)]; }
  // ═════════ Avalon 阿瓦隆 ═════════
  // g: { order, roles, leader, quest, results[], team[], votes{}, rejects, qcards{}, ph, hist[], winner, why, shot }
  function avNextLeader(g) { g.leader = (g.leader + 1) % g.order.length; g.team = []; g.votes = {}; g.qcards = {}; g.ph = 'team'; }
  function avBots(st) {
    const g = st.g;
    // 电脑：队长随便选、投票都同意、任务好人成功 / 坏人失败
    const L = g.order[g.leader];
    if (g.ph === 'team' && L.startsWith('bot')) {
      const need = AV.TEAM[g.order.length][g.quest];
      g.team = AV.shuffle(g.order).slice(0, need); g.votes = {}; g.ph = 'vote';
    }
    if (g.ph === 'vote') g.order.forEach(id => { if (id.startsWith('bot') && g.votes[id] == null) g.votes[id] = true; });
    if (g.ph === 'quest') g.team.forEach(id => { if (id.startsWith('bot') && g.qcards[id] == null) g.qcards[id] = AV.ROLE[g.roles[id]].good; });
    if (g.ph === 'assassin') {
      const a = g.order.find(id => g.roles[id] === 'assassin');
      if (a.startsWith('bot')) avShoot(g, AV.shuffle(g.order.filter(id => AV.ROLE[g.roles[id]].good))[0]);
    }
  }
  function avResolve(st) {
    const g = st.g, n = g.order.length;
    for (let guard = 0; guard < 20; guard++) {
      avBots(st);
      if (g.ph === 'vote' && g.order.every(id => g.votes[id] != null)) {
        const yes = g.order.filter(id => g.votes[id]).length;
        const ok = yes * 2 > n;
        g.hist.push({ quest: g.quest, leader: g.order[g.leader], team: g.team.slice(), votes: { ...g.votes }, ok });
        if (ok) { g.rejects = 0; g.qcards = {}; g.ph = 'quest'; }
        else {
          g.rejects += 1;
          if (g.rejects >= 5) { g.ph = 'over'; g.winner = 'evil'; g.why = '连续 5 次组队被否决'; return; }
          avNextLeader(g);
        }
        continue;
      }
      if (g.ph === 'quest' && g.team.every(id => g.qcards[id] != null)) {
        const fails = g.team.filter(id => g.qcards[id] === false).length;
        const ok = fails < AV.failsNeeded(n, g.quest);
        g.results.push({ ok, fails });
        const h = g.hist[g.hist.length - 1]; if (h) h.fails = fails;
        const good = g.results.filter(r => r.ok).length, bad = g.results.length - good;
        if (bad >= 3) { g.ph = 'over'; g.winner = 'evil'; g.why = '三个任务失败'; return; }
        if (good >= 3) { g.ph = 'assassin'; continue; }
        g.quest += 1; avNextLeader(g);
        continue;
      }
      return;
    }
  }
  function avShoot(g, target) {
    g.shot = target;
    g.ph = 'over';
    if (g.roles[target] === 'merlin') { g.winner = 'evil'; g.why = '刺客杀中梅林'; }
    else { g.winner = 'good'; g.why = '三个任务成功，刺客没杀中梅林'; }
  }
  function avAward(st) { const g = st.g; if (g.ph !== 'over' || g.awarded) return; g.awarded = true; awardTeam(st, g.order.filter(id => AV.ROLE[g.roles[id]].good === (g.winner === 'good'))); }
  GAMES.avalon = {
    icon: '🛡️', name: '阿瓦隆', sub: '好人找坏人，坏人搞破坏', how: '队长选人出任务，大家投票。坏人偷偷让任务失败。最后刺客可以杀梅林翻盘。', tags: ['派对'], color: '#3f6fd1', min: 5, max: 10, chips: false,
    defaults: { percival: true, morgana: true, mordred: false, oberon: false },
    settings(V) { const o = gopt(V, 'avalon'); return `<label>加哪些角色（梅林和刺客一定有）</label><div class="seg">${[['percival', '派西维尔'], ['morgana', '莫甘娜'], ['mordred', '莫德雷德'], ['oberon', '奥伯伦']].map(([k, n]) => `<button class="${o[k] ? 'on' : ''}" data-opt="avalon:${k}:${!o[k]}">${n}</button>`).join('')}</div>`; },
    start(st, ids) {
      const order = AV.shuffle(ids);
      st.g = { order, roles: AV.deal(order, gopt(st, 'avalon')), leader: Math.floor(Math.random() * order.length), quest: 0, results: [], team: [], votes: {}, rejects: 0, qcards: {}, ph: 'roles', hist: [], game: Date.now() };
      return st.g;
    },
    record(V) { const g = V.g; if (g.ph === 'over' && g.myRole) record('avalon', (AV.ROLE[g.myRole].good ? 'good' : 'evil') === g.winner ? 'win' : 'lose', 1, { role: g.myRole }, `av:${V.code}:${g.game}`); },
    view(st, pid) {
      const g = st.g;
      const over = g.ph === 'over';
      const roles = over ? g.roles : { [pid]: g.roles[pid] };
      const votesDone = g.ph !== 'vote';
      return { ...g, roles, myRole: g.roles[pid], know: g.roles[pid] ? AV.knows(g.roles, pid) : [], votes: votesDone ? g.votes : Object.fromEntries(Object.keys(g.votes).map(k => [k, 'x'])), qcards: {} , qdone: Object.keys(g.qcards) };
    },
    acts: {
      begin() { save(st => { if (st.g.ph !== 'roles') return false; st.g.ph = 'team'; avResolve(st); avAward(st); }); },
      toggle(id) {
        const g = S.g, need = AV.TEAM[g.order.length][g.quest];
        let t = ui.team || [];
        t = t.includes(id) ? t.filter(x => x !== id) : t.length < need ? [...t, id] : t;
        ui.team = t; render();
      },
      propose() {
        const team = ui.team || [];
        save(st => {
          const g = st.g;
          if (g.ph !== 'team' || g.order[g.leader] !== me.id || team.length !== AV.TEAM[g.order.length][g.quest]) return false;
          g.team = team.slice(); g.votes = {}; g.ph = 'vote';
          avResolve(st); avAward(st);
        });
        ui.team = [];
      },
      vote(yes) { save(st => { const g = st.g; if (g.ph !== 'vote' || !g.order.includes(me.id)) return false; g.votes[me.id] = yes; avResolve(st); avAward(st); }); },
      quest(ok) {
        save(st => {
          const g = st.g;
          if (g.ph !== 'quest' || !g.team.includes(me.id)) return false;
          g.qcards[me.id] = AV.ROLE[g.roles[me.id]].good ? true : ok; // 好人只能成功
          avResolve(st); avAward(st);
        });
      },
      shoot(id) { save(st => { const g = st.g; if (g.ph !== 'assassin' || g.roles[me.id] !== 'assassin') return false; avShoot(g, id); avAward(st); }); },
      again() { lobby.start(); },
    },
    render(V) {
      if (fx.once('av:i:' + V.gid)) { ui.showRole = false; ui.team = []; } // 新的一局：身份卡先盖着；上一局选到一半的队员不可以带过来
      const g = V.g, A = this.acts, n = g.order.length;
      const sizes = AV.TEAM[n];
      const L = g.order[g.leader];
      const myRole = g.myRole, R = myRole && AV.ROLE[myRole];
      const knowMap = ui.showRole ? Object.fromEntries((g.know || []).map(k => [k.pid, k.as])) : {};
      const others = g.order.filter(id => id !== V.you);
      const picking = g.ph === 'team' && L === V.you;
      const team = picking ? ui.team || [] : g.team;
      const shooting = g.ph === 'assassin' && myRole === 'assassin';
      const lastVote = g.hist.length ? g.hist[g.hist.length - 1] : null;
      const showVotes = lastVote && (g.ph === 'team' || g.ph === 'quest') ? lastVote.votes : null;
      const seat = (id, x, y) => {
        const p = V.players.find(q => q.id === id) || { name: '?' };
        const roleTag = g.ph === 'over' ? `<div class="tagR ${AV.ROLE[g.roles[id]].good ? '' : 'evil'}">${AV.ROLE[g.roles[id]].name}</div>` : knowMap[id] ? `<div class="tagR ${knowMap[id].includes('坏') ? 'evil' : ''}">${knowMap[id]}</div>` : '';
        const voted = g.ph === 'vote' && g.votes[id] != null ? '<div class="tagR">已投</div>' : '';
        const vshow = showVotes ? `<div class="tagR ${showVotes[id] ? 'yes' : 'no'}">${showVotes[id] ? '同意' : '反对'}</div>` : '';
        const qd = g.ph === 'quest' && g.team.includes(id) ? `<div class="tagR">${g.qdone.includes(id) ? '已出任务' : '任务中…'}</div>` : '';
        const canTap = (picking || (shooting && id !== V.you));
        return `<div class="seat2 ${canTap ? 'pick' : ''} ${team.includes(id) ? 'onteam' : ''} ${g.shot === id ? 'shot' : ''}" data-av="${esc(id)}" style="left:${x}%;top:${y}%">
          ${avatar(id, '', id === L ? '👑' : null)}
          <div class="nm">${esc(p.name)}${id === V.you ? '（你）' : ''}</div>
          ${team.includes(id) ? '<div class="tagR team">⚔ 出任务</div>' : ''}${roleTag}${voted}${vshow}${qd}
        </div>`;
      };
      const seats = others.map((id, i) => { const [x, y] = seatXY(i, others.length); return seat(id, x, y); }).join('');
      const track = sizes.map((s, i) => {
        const r = g.results[i];
        const two = AV.failsNeeded(n, i) === 2;
        return `<div class="qc ${r ? (r.ok ? 'ok' : 'bad') : i === g.quest && g.ph !== 'over' ? 'cur' : ''}"><b>${r ? (r.ok ? '✓' : '✗') : s}</b>${two ? '<i>要 2 失败</i>' : ''}${r && r.fails ? `<i>${r.fails} 失败</i>` : ''}</div>`;
      }).join('');
      const center = `<div class="center2">
        <div class="st">${g.ph === 'over' ? (g.winner === 'good' ? '🛡️ 好人赢了' : '🗡️ 坏人赢了') : `第 ${g.quest + 1} 个任务 · 要 ${sizes[g.quest]} 人`}</div>
        <div class="track">${track}</div>
        <div class="rej">否决 ${'●'.repeat(g.rejects)}${'○'.repeat(5 - g.rejects)}</div>
        <div class="st">队长 👑 ${esc(pname(L))}</div></div>`;
      // 我的身份卡：按着才看得到
      const roleCard = myRole ? `<div class="rolecard ${ui.showRole ? 'show' : ''} ${R.good ? 'good' : 'evil'}" id="roleCard">
          ${ui.showRole ? `<b>${R.name}</b><span>${R.good ? '好人阵营' : '坏人阵营'}</span><p>${R.tip}</p>${g.know.length ? `<div class="kn">${g.know.map(k => `${esc(pname(k.pid))}：${k.as}`).join('<br>')}</div>` : ''}` : `<b>身份卡</b><span>按一下看，再按一下盖起来</span>`}
        </div>` : `<p class="hint center">你这局在旁边看</p>`;
      let act = '';
      if (g.ph === 'roles') act = role === 'host' ? `<p class="hint center">大家先偷偷看自己的身份</p><button class="btn gold big" id="begin">大家看好了 · 开始</button>` : `<p class="wait">偷偷看你的身份，等房主开始</p>`;
      else if (g.ph === 'team') act = picking ? `<p class="hint center">你是队长：点上面的人选 ${sizes[g.quest]} 个出任务（可以选自己）</p>
          <div class="row2"><button class="btn ${team.includes(V.you) ? 'gold' : ''}" id="pickMe">${team.includes(V.you) ? '✓ 我也去' : '我也去'}</button><button class="btn gold big ${team.length === sizes[g.quest] ? '' : 'dis'}" id="propose">提议这队（${team.length}/${sizes[g.quest]}）</button></div>`
        : `<p class="wait">等队长 ${esc(pname(L))} 选人…</p>`;
      else if (g.ph === 'vote') act = g.order.includes(V.you) ? (g.votes[V.you] != null ? `<p class="wait">你投了，等其他人（${Object.keys(g.votes).length}/${n}）</p>` : `<p class="hint center">同意这队去做任务吗？</p><div class="row2"><button class="btn gold big" id="yes">同意</button><button class="btn big" id="no">反对</button></div>`) : '';
      else if (g.ph === 'quest') act = g.team.includes(V.you) ? (g.qdone.includes(V.you) ? `<p class="wait">交了，等其他队员</p>` : `<p class="hint center">偷偷选：</p><div class="row2"><button class="btn gold big" id="qok">任务成功</button>${R && !R.good ? `<button class="btn big evilbtn" id="qfail">任务失败</button>` : ''}</div>`) : `<p class="wait">等出任务的人…</p>`;
      else if (g.ph === 'assassin') act = shooting ? `<p class="hint center">好人赢了三个任务。你是刺客：点上面你觉得是梅林的人</p>` : `<p class="wait">好人赢了三个任务！等刺客找梅林…</p>`;
      else if (g.ph === 'over') act = `<p class="hint center">${esc(g.why)}${g.shot ? ` · 刺客杀了 ${esc(pname(g.shot))}（${AV.ROLE[g.roles[g.shot]].name}）` : ''}</p>${role === 'host' ? `<button class="btn gold big" id="again">再来一局（重新发身份）</button>` : ''}`;
      const hist = g.hist.length ? `<section class="panel"><button class="link" id="hist">${ui.hist ? '收起' : '看'}投票记录（${g.hist.length}）</button>${ui.hist ? g.hist.slice().reverse().map(h => `<div class="line col"><span>任务 ${h.quest + 1} · 队长 ${esc(pname(h.leader))} · ${h.ok ? '通过' : '否决'}${h.fails != null ? ` · ${h.fails} 个失败` : ''}</span><small>队：${h.team.map(pname).map(esc).join('、')}<br>同意：${Object.keys(h.votes).filter(k => h.votes[k]).map(pname).map(esc).join('、') || '—'}</small></div>`).join('') : ''}</section>` : '';
      const html = `<div class="tablewrap"><div class="felt">${center}</div>${seats}</div>
        <section class="myseat">${roleCard}</section>
        <section class="actions">${act}</section>${hist}`;
      return {
        html, bind() {
          on('roleCard', () => { ui.showRole = !ui.showRole; render(); });
          on('begin', A.begin); on('propose', () => (ui.team || []).length === sizes[g.quest] && A.propose());
          on('pickMe', () => A.toggle(V.you));
          on('yes', () => A.vote(true)); on('no', () => A.vote(false));
          on('qok', () => A.quest(true)); on('qfail', () => A.quest(false));
          on('again', A.again); on('hist', () => { ui.hist = !ui.hist; render(); });
          $$('[data-av]').forEach(el => (el.onclick = () => {
            const id = el.dataset.av;
            if (picking) A.toggle(id);
            else if (shooting && confirm('确定刺杀 ' + pname(id) + '？')) A.shoot(id);
          }));
        },
      };
    },
  };

  // ═════════ Swing 荡秋千 ═════════
  // 按住：甩绳勾住前面的点；放手：飞出去。
  // 比快：先到终点赢。比撑最久：后面有火墙追，离第一名太远也会被烧，最后死的人赢。
  const SW = (() => {
    const G = 1500, FLOOR = 760, REACH = 380, FINISH = 9000, GAP = 1600;
    function course(seed, type) {
      const r = rng32(seed), pts = [];
      let x = 260;
      const end = type === 'race' ? FINISH + 400 : 90000;
      while (x < end) {
        const hard = Math.min(1, x / 20000);
        pts.push({ x, y: 90 + r() * (170 + hard * 60) });
        x += 150 + r() * (90 + hard * 140);
      }
      pts.saws = []; // 转动的电锯，越后面越多、越会动
      for (let i = 2; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], hard = Math.min(1, a.x / 15000);
        if (r() > 0.28 + hard * 0.4) continue;
        const low = r() < 0.6;
        pts.saws.push({ x: (a.x + b.x) / 2, y: low ? 470 + r() * 170 : 330 + r() * 110, r: 24 + r() * 16, amp: r() < 0.3 + hard * 0.5 ? 50 + r() * 110 : 0, sp: 1 + r() * 1.5, ph: r() * 6.28 });
      }
      return pts;
    }
    function hang(b, pts, x) {
      let i = pts.findIndex(p => p.x >= x); if (i < 0) i = 0;
      const p = pts[i];
      Object.assign(b, { a: i, x: p.x - 110, y: p.y + 120, vx: 0, vy: 0, auto: true, inv: 1.5, L: Math.hypot(110, 120) });
    }
    function newBody(pts) { const b = { a: -1, L: 0, out: false, fin: false, t: 0, best: 0, cp: 0, dead: 0, lives: 3 }; hang(b, pts, 0); return b; }
    function pick(b, pts) {
      let best = -1, bs = 1e9;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (p.x < b.x - 30) continue;
        if (p.x > b.x + REACH) break;
        const d = Math.hypot(p.x - b.x, p.y - b.y);
        if (d > REACH || p.y > b.y + 120) continue;
        const s = d - (p.x - b.x) * 0.6; // 偏爱前面
        if (s < bs) { bs = s; best = i; }
      }
      return best;
    }
    // 纯物理：自己和别人的影子都用同一套，所以别人的动作看起来是连续的
    function move(b, hold, pts, dt) {
      let ev = 0;
      if (hold) b.auto = false;
      if (hold && b.a < 0) { const i = pick(b, pts); if (i >= 0) { b.a = i; b.L = Math.max(70, Math.hypot(pts[i].x - b.x, pts[i].y - b.y)); b.vx += 140; ev = 1; } }
      if (!hold && b.a >= 0 && !b.auto) { b.a = -1; b.vx *= 1.04; ev = 2; }
      b.vy += G * dt;
      b.vx *= 1 - 0.05 * dt; b.vy *= 1 - 0.05 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.a >= 0 && pts[b.a]) {
        const p = pts[b.a];
        b.L = Math.max(70, b.L - 45 * dt);
        const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
        if (d > b.L) {
          const nx = dx / d, ny = dy / d;
          b.x = p.x + nx * b.L; b.y = p.y + ny * b.L;
          const vr = b.vx * nx + b.vy * ny;
          if (vr > 0) { b.vx -= vr * nx; b.vy -= vr * ny; }
        }
      }
      const sp = Math.hypot(b.vx, b.vy); if (sp > 1600) { b.vx *= 1600 / sp; b.vy *= 1600 / sp; }
      if (b.y < -400) b.vy = Math.max(b.vy, 0);
      return ev;
    }
    const sawY = (s, t) => s.y + (s.amp ? Math.sin(t * s.sp + s.ph) * s.amp : 0);
    function step(b, hold, pts, dt, type, wallX) {
      if (b.out || b.fin) return 0;
      b.t += dt;
      if (b.dead > 0) { b.dead -= dt; if (b.dead <= 0) { hang(b, pts, type === 'survive' && wallX != null ? Math.max(b.cp, wallX + 320) : b.cp); return 3; } return 0; }
      const ev = move(b, hold, pts, dt);
      b.best = Math.max(b.best, b.x);
      if (b.a >= 0 && pts[b.a].x > b.cp) b.cp = pts[b.a].x;
      if (type === 'race' && b.x >= FINISH) { b.fin = true; return 5; }
      if (b.inv > 0) b.inv -= dt;
      let why = '';
      if (!(b.inv > 0)) for (const s of pts.saws) {
        if (s.x < b.x - 80) continue; if (s.x > b.x + 80) break;
        if (Math.hypot(b.x - s.x, b.y - sawY(s, b.t)) < s.r + 14) { why = 'saw'; break; }
      }
      if (b.y > FLOOR) why = 'lava';
      if (type === 'survive' && wallX != null && b.x < wallX) why = 'wall';
      if (why) {
        b.why = why; b.a = -1;
        if (type === 'race') b.dead = 1.2;
        else if (why === 'wall' || --b.lives <= 0) b.out = true; // 比撑最久：3 条命，被火墙追到直接出局
        else b.dead = 1;
        return 4;
      }
      return ev;
    }
    const wallBase = t => -900 + 150 * t + 2.2 * t * t;
    return { course, newBody, move, step, sawY, wallBase, pick, FLOOR, FINISH, GAP, REACH };
  })();
  const WHY = { saw: '撞到电锯', lava: '掉进岩浆', wall: '被火墙追到' };

  let sw = null, swSeq = 0;
  function swStop() { fastStop(); if (sw) { cancelAnimationFrame(sw.raf); window.removeEventListener('keydown', sw.kd); window.removeEventListener('keyup', sw.ku); sw = null; } }
  function swRank(g) {
    const res = g.results || {};
    return g.ids.slice().sort((a, b) => {
      const A = res[a], B = res[b];
      if (!A || !B) return A ? -1 : B ? 1 : 0;
      if (g.type === 'race') { if (A.fin !== B.fin) return A.fin ? -1 : 1; return A.fin ? A.t - B.t : B.dist - A.dist; }
      return B.t - A.t || B.dist - A.dist;
    });
  }
  function swFinish(st) { const g = st.g; if (g.ph === 'done') return; g.ph = 'done'; const rk = swRank(g); if (g.ids.length > 1) award(st, rk);
    if (g.series) { const P = [10, 7, 5, 4, 3, 2, 1]; g.gain = {}; rk.forEach((id, i) => { const p = P[i] || 1; g.gain[id] = p; g.series.pts[id] = (g.series.pts[id] || 0) + p; }); if (g.series.n >= g.series.total) g.series.done = true; } } // 积分赛：每局照名次拿分

  function swSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed;
    if (sw && sw.key === key) return sw;
    swStop();
    const canvas = document.createElement('canvas');
    const pts = SW.course(g.seed, g.type), screen = g.mode === 'screen';
    sw = { key, canvas, raf: 0, pts, bodies: {}, inputs: {}, ghosts: {}, trail: {}, lastSend: 0, force: false, reported: false, local: fx.cd('swing:' + key, 3600), wall: -900, watch: null, cdn: 4, stat: {}, lastQ: {}, fz: 0, ssAt: 0, stars: Array.from({ length: 60 }, () => [Math.random(), Math.random() * 0.6, Math.random()]) };
    const sim = screen ? (role === 'host' ? g.ids : []) : g.ids.includes(me.id) ? [me.id] : [];
    const old = rel.get('swing:' + key) || {}; sim.forEach(id => (sw.bodies[id] = Object.assign(SW.newBody(pts), old[id]))); // 重开网页：荡到哪里接着荡
    if (!screen) g.ids.forEach(id => { if (id !== me.id) sw.ghosts[id] = { b: SW.newBody(pts), h: 0, ox: 0, oy: 0, at: performance.now() }; });
    sw.kd = e => { if (e.code === 'Space') { e.preventDefault(); swHold(true); } };
    sw.ku = e => { if (e.code === 'Space') swHold(false); };
    window.addEventListener('keydown', sw.kd); window.addEventListener('keyup', sw.ku);
    let last = performance.now();
    const loop = now => {
      if (!sw || sw.key !== key) return;
      sw.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      const G2 = S && S.g; if (!G2 || G2.seed !== g.seed) return;
      try { swTick(G2, now, dt); swDraw(G2, now); } catch (e) { console.error(e); }
    };
    sw.raf = requestAnimationFrame(loop);
    return sw;
  }
  function swHold(d) {
    if (!sw || !S || !S.g) return;
    const g = S.g;
    if (g.mode === 'phone') { if (sw.bodies[me.id] && !!sw.inputs[me.id] !== d) { sw.inputs[me.id] = d; sw.force = true; } }
    else if (g.ids.includes(me.id) && sw.padDown !== d) { sw.padDown = d; fastSend({ t: 'in', id: me.id, d, q: ++swSeq + Date.now() * 100 }); }
  }

  function swTick(g, now, dt) {
    const type = g.type, tt = (now - sw.local) / 1000, started = tt >= 0;
    const c = Math.ceil(-tt);
    if (c !== sw.cdn && c >= 0 && c <= 3) { sw.cdn = c; if (c > 0) sfx.tick(); else sfx.go(); }
    if (!started || g.ph !== 'run') return;
    const alive = [...Object.values(sw.bodies), ...Object.values(sw.ghosts).map(x => x.b)].filter(b => !b.out && !b.fin);
    if (type === 'survive') {
      const lead = Math.max(0, ...alive.map(b => b.x));
      const target = Math.max(SW.wallBase(tt), lead - SW.GAP);
      if (target > sw.wall) sw.wall = Math.min(target, sw.wall + 1000 * dt);
    }
    const wall = type === 'survive' ? sw.wall : null;
    for (const [id, b] of Object.entries(sw.bodies)) {
      for (let k = 0; k < 2; k++) {
        const ev = SW.step(b, !!sw.inputs[id], sw.pts, dt / 2, type, wall);
        if (!ev) continue;
        const mine = id === me.id || g.mode === 'screen';
        if (ev === 1 && mine) sfx.rope();
        if (ev === 4) { sfx.die(); if (id === me.id) { fx.shake('.cv'); fx.flash(); } sw.force = true; }
        if (ev === 5) { sfx.big(); if (id === me.id) fx.confetti(); sw.force = true; }
        if (ev === 3) sw.force = true;
      }
      const tr = sw.trail[id] || (sw.trail[id] = []); tr.push([b.x, b.y]); if (tr.length > 14) tr.shift();
    }
    for (const gh of Object.values(sw.ghosts)) {
      const b = gh.b;
      if (!b.out && !b.fin && !(b.dead > 0)) { SW.move(b, gh.h, sw.pts, dt / 2); SW.move(b, gh.h, sw.pts, dt / 2); b.t += dt; b.best = Math.max(b.best, b.x); if (b.y > SW.FLOOR + 200) b.y = SW.FLOOR + 200; }
      const k = Math.exp(-dt * 9); gh.ox *= k; gh.oy *= k;
      if (type === 'survive' && !b.out && b.x < sw.wall - 30 && now - gh.at > 3000) { b.out = true; b.why = 'wall'; } // 断线的人也会被火墙烧掉（在线的人由他自己的手机决定）
    }
    // 比撑最久：只剩我一个 = 我赢
    const meB = sw.bodies[me.id];
    if (type === 'survive' && g.mode === 'phone' && meB && !meB.out && !meB.fin && g.ids.length > 1) {
      if (g.ids.every(id => id === me.id || (g.results || {})[id] || (sw.ghosts[id] && sw.ghosts[id].b.out))) { meB.fin = true; meB.won = true; sfx.big(); fx.confetti(); sw.force = true; }
    }
    if (type === 'survive' && g.mode === 'screen' && role === 'host' && g.ids.length > 1) {
      const live = Object.entries(sw.bodies).filter(([, b]) => !b.out && !b.fin);
      if (live.length === 1) { live[0][1].fin = true; live[0][1].won = true; sfx.big(); }
    }
    // 发自己的位置：按下 / 放手马上发，平时慢慢发
    if (g.mode === 'phone' && meB) {
      const hb = g.ids.length <= 4 ? 220 : g.ids.length <= 8 ? 400 : 650;
      if ((sw.force && now - sw.lastSend > 80) || now - sw.lastSend > (meB.out || meB.fin ? 1500 : hb)) {
        sw.force = false; sw.lastSend = now;
        bcast({ t: 'p', id: me.id, x: Math.round(meB.x), y: Math.round(meB.y), vx: Math.round(meB.vx), vy: Math.round(meB.vy), a: meB.a, L: Math.round(meB.L), h: sw.inputs[me.id] ? 1 : 0, au: meB.auto ? 1 : 0, bt: +meB.t.toFixed(2), bs: Math.round(meB.best), f: (meB.out ? 1 : 0) | (meB.fin ? 2 : 0) | (meB.dead > 0 ? 4 : 0), w: meB.why || '' });
      }
    }
    if (g.mode === 'screen' && role === 'host' && now - sw.ssAt > 500) {
      sw.ssAt = now;
      bcast({ t: 'ss', s: Object.fromEntries(Object.entries(sw.bodies).map(([id, b]) => [id, [Math.round(b.best / 10), (b.out ? 1 : 0) | (b.fin ? 2 : 0) | (b.dead > 0 ? 4 : 0)]])) });
    }
    rel.put('swing:' + sw.key, () => sw.bodies);
    // 交成绩
    const done = b => b.out || b.fin || b.t > (type === 'race' ? 150 : 400);
    const mine = Object.entries(sw.bodies);
    if (!sw.reported && mine.length && mine.every(([, b]) => done(b))) {
      sw.reported = true;
      const out = Object.fromEntries(mine.map(([id, b]) => [id, { t: Math.round(b.t * 100) / 100, dist: Math.round(b.best), fin: !!b.fin, out: !!b.out, won: !!b.won, why: b.why || '' }]));
      saveSure(st => { const gg = st.g; if (gg.seed !== g.seed || gg.ph === 'done') return false; gg.results = { ...out, ...(gg.results || {}) }; if (gg.ids.every(id => gg.results[id])) swFinish(st); });
    }
    // 房主：有人断线没交成绩，帮他补上，不要卡住大家
    if (role === 'host' && g.mode === 'phone' && now - sw.fz > 1000) {
      sw.fz = now;
      const res = g.results || {}, pending = g.ids.filter(id => !res[id]);
      const gone = id => { const gh = sw.ghosts[id]; return gh && (gh.b.out || (tt > 6 && now - gh.at > 9000)); };
      if (pending.length && pending.every(gone) && (!meB || sw.reported)) {
        sw.goneT = sw.goneT || now;
        if (now - sw.goneT > 3000) {
          sw.goneT = 0;
          const fill = Object.fromEntries(pending.map(id => { const b = sw.ghosts[id].b; return [id, { t: Math.round(b.t * 100) / 100, dist: Math.round(b.best), fin: false, out: true, why: b.why || '' }]; }));
          save(st => { const gg = st.g; if (gg.seed !== g.seed || gg.ph === 'done') return false; gg.results = { ...fill, ...(gg.results || {}) }; swFinish(st); });
        }
      } else sw.goneT = 0;
    }
  }

  function swDraw(g, now) {
    const c = sw.canvas, ctx = c.getContext('2d');
    const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const scale = H / 820, tt = (now - sw.local) / 1000, started = tt >= 0, type = g.type, res = g.results || {};
    const list = [];
    for (const [id, b] of Object.entries(sw.bodies)) list.push({ id, x: b.x, y: b.y, a: b.a, out: b.out, fin: b.fin, dead: b.dead > 0, vx: b.vx, vy: b.vy, inv: b.inv > 0, hold: !!sw.inputs[id], mine: id === me.id });
    for (const [id, gh] of Object.entries(sw.ghosts)) { const b = gh.b; list.push({ id, x: b.x + gh.ox, y: b.y + gh.oy, a: b.a, out: b.out, fin: b.fin, dead: b.dead > 0, vx: b.vx, vy: b.vy, hold: !!gh.h, ghost: true }); }
    const meB = sw.bodies[me.id], meAlive = meB && !meB.out && !meB.fin;
    const live = list.filter(p => !p.out && !p.fin && !p.dead);
    if (!meAlive && live.length) sw.watch = live.find(p => p.id === sw.watch) ? sw.watch : live.slice().sort((a, b) => b.x - a.x)[0].id;
    const watched = !meAlive && live.find(p => p.id === sw.watch);
    const fx0 = g.mode === 'phone' && meAlive ? meB.x + clamp(meB.vx * 0.12, -40, 90) : watched ? watched.x : Math.max(80, ...list.filter(p => !p.out).map(p => p.x), 80);
    sw.cam = sw.cam == null ? fx0 : sw.cam + (fx0 - sw.cam) * 0.18;
    const camX = sw.cam - (W / scale) * (g.mode === 'screen' ? 0.55 : 0.32), VW = W / scale;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lk2SwingBg(ctx, W, H); // 背景和人的样子在 look_2.js
    ctx.save(); ctx.scale(scale, scale); ctx.translate(-camX, 0);
    for (const [par, col, h0] of [[0.75, 'rgba(255,255,255,.035)', 500], [0.5, 'rgba(255,255,255,.05)', 590]]) {
      ctx.fillStyle = col;
      const off = camX * par;
      for (let i = Math.floor((camX - off) / 420) - 1; i < Math.floor((camX - off) / 420) + 6; i++) { const bx = i * 420 + off; ctx.beginPath(); ctx.moveTo(bx, 820); ctx.lineTo(bx + 210, h0 + ((i * 37) % 3) * 45); ctx.lineTo(bx + 420, 820); ctx.fill(); }
    }
    // 岩浆
    const lg = ctx.createLinearGradient(0, SW.FLOOR - 30, 0, 820); lg.addColorStop(0, 'rgba(255,120,40,0)'); lg.addColorStop(0.35, '#ff7a2a'); lg.addColorStop(1, '#7a1f12');
    ctx.fillStyle = lg; ctx.fillRect(camX - 50, SW.FLOOR - 30, VW + 100, 120);
    ctx.fillStyle = '#ffb347';
    for (let x = Math.floor(camX / 46) * 46; x < camX + VW + 46; x += 46) { ctx.beginPath(); ctx.arc(x + 23, SW.FLOOR + 6 + Math.sin(now / 280 + x) * 4, 15, Math.PI, 0); ctx.fill(); }
    if (type === 'race') for (let y = 0; y < SW.FLOOR; y += 30) { ctx.fillStyle = (y / 30) % 2 ? '#fff' : '#111'; ctx.fillRect(SW.FINISH, y, 14, 30); ctx.fillStyle = (y / 30) % 2 ? '#111' : '#fff'; ctx.fillRect(SW.FINISH + 14, y, 14, 30); }
    // 电锯
    const tNow = meB ? meB.t : Math.max(0, tt);
    for (const s of sw.pts.saws) {
      if (s.x < camX - 80) continue; if (s.x > camX + VW + 80) break;
      const y = SW.sawY(s, tNow);
      if (s.amp) { ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(s.x, s.y - s.amp); ctx.lineTo(s.x, s.y + s.amp); ctx.stroke(); }
      ctx.save(); ctx.translate(s.x, y); ctx.rotate(now / 110);
      ctx.fillStyle = '#d5dae3'; ctx.beginPath();
      for (let k = 0; k < 16; k++) { const ang = (k / 16) * Math.PI * 2, rr = k % 2 ? s.r * 0.76 : s.r; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
      ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c8322b'; ctx.beginPath(); ctx.arc(0, 0, s.r * 0.32, 0, 7); ctx.fill();
      ctx.restore();
    }
    // 勾点（我下一个会勾到的会亮）
    const aim = meAlive && meB.a < 0 ? SW.pick(meB, sw.pts) : -1;
    for (let i = 0; i < sw.pts.length; i++) {
      const p = sw.pts[i];
      if (p.x < camX - 50) continue; if (p.x > camX + VW + 50) break;
      if (i === aim) { ctx.strokeStyle = 'rgba(246,226,168,.5)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(meB.x, meB.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(246,226,168,.25)'; ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 3; ctx.stroke();
    }
    // 火墙
    if (type === 'survive' && started) {
      const wx = sw.wall;
      const wg = ctx.createLinearGradient(wx - 500, 0, wx + 40, 0); wg.addColorStop(0, '#5a0d08'); wg.addColorStop(0.8, '#d2301c'); wg.addColorStop(0.95, '#ffb347'); wg.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = wg; ctx.fillRect(Math.min(camX - 50, wx - 500), -50, wx + 40 - Math.min(camX - 50, wx - 500), 900);
      ctx.fillStyle = '#ffd36b';
      for (let y = 0; y < 820; y += 40) { ctx.beginPath(); ctx.arc(wx + 8 + Math.sin(now / 150 + y) * 12, y + 20, 22, -Math.PI / 2, Math.PI / 2); ctx.fill(); }
    }
    // 人
    for (const p of list.sort((a, b) => (a.mine ? 1 : 0) - (b.mine ? 1 : 0))) {
      if (p.dead || p.out) continue;
      const col = pcolor(p.id);
      const tr = sw.trail[p.id];
      if (tr) for (let i = 0; i < tr.length; i++) { ctx.globalAlpha = (i / tr.length) * 0.35; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(tr[i][0], tr[i][1], 5 + (i / tr.length) * 9, 0, 7); ctx.fill(); }
      ctx.globalAlpha = p.ghost ? 0.78 : p.inv && Math.floor(now / 100) % 2 ? 0.4 : 1;
      if (p.a >= 0 && sw.pts[p.a]) { ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(sw.pts[p.a].x, sw.pts[p.a].y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
      lk2Head(ctx, p.id, p.x, p.y, 17, 'ok', clamp(p.vx / 900, -0.5, 0.5)); if (p.mine) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p.x, p.y, 18.5, 0, 7); ctx.stroke(); }
      ctx.fillStyle = '#fff'; ctx.font = '600 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(pname(p.id), p.x, p.y - 28);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // 上面：进度条 + 我的数字
    ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '700 15px sans-serif';
    const ref = meB || (watched && sw.ghosts[watched.id] && sw.ghosts[watched.id].b);
    if (type === 'race') {
      const x0 = 14 + nzAt(0), x1 = W - 14 - nzAt(1), y = 14;
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      for (const p of list) { ctx.fillStyle = pcolor(p.id); ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * clamp((p.fin ? SW.FINISH : p.x) / SW.FINISH, 0, 1), y, p.mine ? 7 : 5, 0, 7); ctx.fill(); if (p.mine) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); } }
      ctx.fillStyle = '#fff'; if (ref) ctx.fillText(`${Math.max(0, Math.round((SW.FINISH - ref.best) / 10))} 米到终点　${ref.t.toFixed(1)} 秒`, 14 + nzAt(0), 28);
    } else {
      const left = list.filter(p => !p.out && !res[p.id]).length;
      if (ref) ctx.fillText(`${meB ? '❤️'.repeat(Math.max(0, meB.lives)) + '　' : ''}${ref.t.toFixed(1)} 秒　${Math.round(ref.best / 10)} 米`, 14 + nzAt(0), 12);
      ctx.textAlign = 'right'; ctx.fillStyle = '#ffd36b'; ctx.fillText(`还剩 ${Math.max(left, meAlive ? 1 : 0)} 人`, W - 14 - nzAt(1), 12);
      if (meAlive) { const d = meB.x - sw.wall; if (d < 420) { ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a7a'; ctx.font = '800 17px sans-serif'; ctx.fillText('🔥 火墙追上来了，快荡！', W / 2, 40); } }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!started) {
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffe08a'; ctx.font = '900 96px sans-serif'; ctx.fillText(Math.ceil(-tt), W / 2, H / 2 - 20);
      ctx.font = '600 15px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(type === 'race' ? '比快：先到终点赢' : '撑最久：3 条命，落后会被火墙烧，最后死的人赢', W / 2, H / 2 + 60);
      ctx.fillText('按住 = 甩绳勾住　放手 = 飞出去', W / 2, H / 2 + 86);
    } else if (tt < 0.7) { ctx.fillStyle = '#ffe08a'; ctx.font = '900 96px sans-serif'; ctx.fillText('GO', W / 2, H / 2 - 20); }
    if (meB && g.ph === 'run') {
      ctx.font = '800 22px sans-serif';
      if (meB.dead > 0) { ctx.fillStyle = '#ff9a7a'; ctx.fillText(`${WHY[meB.why] || '死了'}${type === 'survive' ? '，剩 ' + meB.lives + ' 条命' : '，回到检查点'}`, W / 2, H * 0.4); }
      else if (meB.won) { ctx.fillStyle = '#a6f0c0'; ctx.fillText(`🏆 你撑到最后！${meB.t.toFixed(1)} 秒`, W / 2, H * 0.36); }
      else if (meB.out) { ctx.fillStyle = '#ff9a7a'; ctx.fillText(`${WHY[meB.why] || '出局'}，撑了 ${meB.t.toFixed(1)} 秒`, W / 2, H * 0.36); }
      else if (meB.fin) { ctx.fillStyle = '#a6f0c0'; ctx.fillText(`到终点！${meB.t.toFixed(2)} 秒`, W / 2, H * 0.36); }
      else if (started && meB.auto && meB.t < 4) { ctx.fillStyle = '#ffe08a'; ctx.font = '700 17px sans-serif'; ctx.fillText('放手就飞出去，再按住勾下一个', W / 2, H * 0.62); }
    }
    if (watched && g.mode === 'phone' && g.ph === 'run') { ctx.fillStyle = '#cfe8d6'; ctx.font = '600 14px sans-serif'; ctx.fillText(`👀 在看 ${pname(watched.id)}（点画面换人）`, W / 2, H - 22); }
  }

  GAMES.swing = {
    icon: '🪢', name: 'Swing 荡秋千', sub: '按住甩绳，放手飞出去', how: '按住屏幕甩绳勾住，放手就飞。小心电锯和岩浆。', tags: ['动作'], color: '#3d7bd9', min: 1, max: 12, chips: false, full: true,
    defaults: { mode: 'phone', type: 'survive', rounds: 1 },
    settings(V) {
      const o = gopt(V, 'swing');
      return `<label>比什么</label><div class="seg"><button class="${o.type === 'survive' ? 'on' : ''}" data-opt="swing:type:survive">🔥 撑最久（火墙追）</button><button class="${o.type === 'race' ? 'on' : ''}" data-opt="swing:type:race">🏁 比快到终点</button></div>
        <label>局数</label><div class="seg">${[1, 3, 5].map(n => `<button class="${(+o.rounds || 1) === n ? 'on' : ''}" data-opt="swing:rounds:${n}">${n === 1 ? '一局定输赢' : `🏆 积分赛 ${n} 局`}</button>`).join('')}</div>${+o.rounds > 1 ? '<p class="hint">每局照名次拿分：第 1 名 10 分、第 2 名 7、第 3 名 5、第 4 名 4…… 打完看总分冠军。</p>' : ''}
        <label>画面</label><div class="seg"><button class="${o.mode === 'phone' ? 'on' : ''}" data-opt="swing:mode:phone">📱 各自看手机</button><button class="${o.mode === 'screen' ? 'on' : ''}" data-opt="swing:mode:screen">📺 这台当大画面</button></div>
        ${o.mode === 'screen' ? `<p class="hint">大画面：你这台放画面，不用玩。朋友用手机当按钮。</p>` : ''}`;
    },
    start(st, ids) {
      const o = gopt(st, 'swing');
      let players = ids.filter(id => !isBot(id));
      if (o.mode === 'screen' && players.length > 1) players = players.filter(id => id !== st.hostId);
      const prev = st.game === 'swing' && st.g && st.g.series && !st.g.series.done && st.g.series.total === (+o.rounds || 1) ? st.g.series : null;
      const series = (+o.rounds || 1) > 1 ? (prev ? { ...prev, pts: { ...prev.pts }, n: prev.n + 1 } : { total: +o.rounds, n: 1, pts: {} }) : null;
      return { mode: o.mode, type: o.type, seed: Math.floor(Math.random() * 1e9), ids: players, results: {}, ph: 'run', series };
    },
    view(st) { return st.g; },
    stop: swStop,
    record(V) {
      const g = V.g, r = g.results && g.results[V.you];
      if (!r) return;
      if (g.type === 'race') { if (r.fin) record('swing', 'race', r.t, { mode: g.mode }, `swing:${V.code}:${g.seed}`); }
      else record('swing', 'survive', r.t, { mode: g.mode, dist: r.dist }, `swing:${V.code}:${g.seed}`);
    },
    onMsg(m) {
      if (!sw || !S || !S.g) return;
      const g = S.g;
      if (m.t === 'p' && sw.ghosts[m.id]) {
        const gh = sw.ghosts[m.id], b = gh.b;
        const rx = b.x + gh.ox, ry = b.y + gh.oy;
        Object.assign(b, { x: m.x, y: m.y, vx: m.vx, vy: m.vy, a: m.a, L: m.L, auto: !!m.au, t: m.bt, best: Math.max(b.best, m.bs || 0), out: !!(m.f & 1), fin: !!(m.f & 2), dead: m.f & 4 ? 1 : 0, why: m.w });
        gh.h = m.h; gh.ox = rx - m.x; gh.oy = ry - m.y; gh.at = performance.now();
        if (Math.hypot(gh.ox, gh.oy) > 450) gh.ox = gh.oy = 0;
      }
      if (m.t === 'in' && g.mode === 'screen' && role === 'host') {
        if (m.q != null && m.q <= (sw.lastQ[m.id] || 0)) return; // 快速通道和服务器都会到，只用先到的
        if (m.q != null) sw.lastQ[m.id] = m.q;
        sw.inputs[m.id] = m.d;
      }
      if (m.t === 'ss') { const old = sw.stat[me.id]; sw.stat = m.s; const mine = m.s[me.id]; if (mine && old && (mine[1] & 5) && !(old[1] & 5)) { fx.vib(200); sfx.die(); } if (ui.swStat !== JSON.stringify(mine)) { ui.swStat = JSON.stringify(mine); render(); } }
    },
    render(V) {
      const g = V.g, screen = g.mode === 'screen', isScreen = screen && role === 'host', player = g.ids.includes(V.you);
      const res = g.results || {}, rank = swRank(g), done = g.ph === 'done';
      const fmt = r => (g.type === 'race' ? (r.fin ? r.t.toFixed(2) + ' 秒' : '没到，' + Math.round(r.dist / 10) + ' 米') : r.t.toFixed(1) + ' 秒');
      const end = done ? `<div class="endcard"><h3>${g.type === 'race' ? '🏁 比快' : '🔥 撑最久'}</h3><div class="sub">${g.type === 'race' ? '最快到终点的人赢' : '最后死的人赢'}</div>
        ${rank.map((id, i) => { const r = res[id] || { t: 0, dist: 0 }; return `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}<small>${r.won ? '撑到最后' : WHY[r.why] || ''}</small></span><b>${fmt(r)}</b></div>`; }).join('')}
        ${g.series ? `<div class="sub" style="margin-top:10px">🏆 积分赛 第 ${g.series.n}/${g.series.total} 局${g.series.done ? '　打完了！' : ''}</div>${Object.keys(g.series.pts).sort((a, b) => g.series.pts[b] - g.series.pts[a]).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${g.series.done && i === 0 ? '👑' : i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}<small>这局 +${(g.gain || {})[id] || 0}</small></span><b>${g.series.pts[id]} 分</b></div>`).join('')}` : ''}
        <div style="flex:1"></div>
        ${role === 'host' ? `<button class="btn gold big" id="swAgain">${g.series ? (g.series.done ? '开新的积分赛' : `下一局（第 ${g.series.n + 1}/${g.series.total} 局）`) : '再来一局（新地图）'}</button><button class="btn" id="swLobby">回大厅换游戏</button>` : `<div class="wait">等房主开下一局</div>`}</div>` : '';
      let body;
      if (screen && !isScreen) {
        const s = (sw && sw.stat[V.you]) || [0, 0];
        body = `<div class="pad">${player ? `<button class="holdbtn giant nohold" id="hold">按住 = 甩绳<small>看大画面　${s[1] & 1 ? '你出局了' : s[1] & 2 ? '你完成了' : s[0] + ' 米'}</small></button>` : `<p class="hint center">这局你在旁边看大画面</p>`}${end}</div>`;
      } else {
        body = `<div class="cv" id="swcv">${end}</div>${player && !isScreen && !done ? `<button class="holdbtn nohold" id="hold">按住 = 甩绳<small>放手 = 飞出去</small></button>` : ''}`;
      }
      return {
        html: body, bind() {
          const s = swSetup(V);
          const cv = $('#swcv');
          if (cv) { cv.insertBefore(s.canvas, cv.firstChild); }
          if (screen) fastStart(isScreen, m => GAMES.swing.onMsg(m));
          const hold = $('#hold');
          const down = e => { if (e) e.preventDefault(); const h = $('#hold'); if (h) h.classList.add('down'); swHold(true); };
          const up = () => { const h = $('#hold'); if (h) h.classList.remove('down'); swHold(false); };
          if (hold) { hold.addEventListener('pointerdown', e => { try { hold.setPointerCapture(e.pointerId); } catch {} down(e); }); hold.addEventListener('pointerup', up); hold.addEventListener('pointercancel', up); }
          if (!s.bound) {
            s.bound = true;
            s.canvas.addEventListener('pointerdown', e => {
              const meB = sw && sw.bodies[me.id];
              if (meB && !meB.out && !meB.fin) { try { s.canvas.setPointerCapture(e.pointerId); } catch {} return down(e); }
              const ids = Object.keys(sw.ghosts).filter(id => !sw.ghosts[id].b.out && !sw.ghosts[id].b.fin);
              if (ids.length) sw.watch = ids[(ids.indexOf(sw.watch) + 1) % ids.length];
            });
            s.canvas.addEventListener('pointerup', up); s.canvas.addEventListener('pointercancel', up);
          }
          on('swAgain', lobby.start); on('swLobby', lobby.toLobby);
          if (done && fx.once('swdone:' + s.key)) { if (g.series && g.series.done) { const top = Object.keys(g.series.pts).sort((a, b) => g.series.pts[b] - g.series.pts[a])[0]; if (top === V.you) { sfx.big(); fx.confetti(); fx.banner && fx.banner('👑 积分赛总冠军！'); return; } } const i = rank.indexOf(V.you); if (i === 0 && g.ids.length > 1) { sfx.big(); fx.confetti(); } else if (i >= 0) sfx.win(); }
        },
      };
    },
  };

  // ═════════ 大乱斗 射击 ═════════
  // 每个人自己手机跑自己的人：左手摇杆走路，右手摇杆瞄准（按着就一直开枪）。
  // 被打中由「被打的人」自己算，所以没有人可以说自己没死。
  const SH = (() => {
    const R = 16, SPEED = 235, BSPEED = 950, DMG = 25, CD = 0.22, LIFE = 0.75;
    function map(seed, n) {
      const W = 1300 + Math.max(0, n - 4) * 90, H = 860 + Math.max(0, n - 4) * 55;
      const r = rng32(seed), walls = [[0, 0, W, 20], [0, H - 20, W, 20], [0, 0, 20, H], [W - 20, 0, 20, H]];
      for (let i = 0; i < 9 + n; i++) { const w = 50 + r() * 170, h = 50 + r() * 170; walls.push([60 + r() * (W - w - 120), 60 + r() * (H - h - 120), w, h]); }
      const spawns = [];
      for (let k = 0; spawns.length < 18 && k < 800; k++) {
        const x = 60 + r() * (W - 120), y = 60 + r() * (H - 120);
        if (!walls.some(w => x > w[0] - 30 && x < w[0] + w[2] + 30 && y > w[1] - 30 && y < w[1] + w[3] + 30)) spawns.push([x, y]);
      }
      return { W, H, walls, spawns };
    }
    const blocked = (walls, x, y, r) => walls.some(w => x + r > w[0] && x - r < w[0] + w[2] && y + r > w[1] && y - r < w[1] + w[3]);
    function move(b, walls, dx, dy, dt) {
      const nx = b.x + dx * SPEED * dt, ny = b.y + dy * SPEED * dt;
      if (!blocked(walls, nx, b.y, R)) b.x = nx;
      if (!blocked(walls, b.x, ny, R)) b.y = ny;
    }
    const inWall = (walls, x, y) => walls.some(w => x > w[0] && x < w[0] + w[2] && y > w[1] && y < w[1] + w[3]);
    return { R, SPEED, BSPEED, DMG, CD, LIFE, map, move, inWall };
  })();

  let sh = null;
  function shStop() { if (sh) { cancelAnimationFrame(sh.raf); window.removeEventListener('keydown', sh.kd); window.removeEventListener('keyup', sh.ku); sh = null; } }
  const shTeam = (g, id) => (g.teams ? g.ids.indexOf(id) % 2 : -1);
  const shCol = (g, id) => (g.teams ? (shTeam(g, id) ? '#5ec8f2' : '#ff7b7b') : pcolor(id));
  const shFoe = (g, a, b) => a !== b && (!g.teams || shTeam(g, a) !== shTeam(g, b));
  function shRank(g) { const r = g.results || {}; return g.ids.slice().sort((a, b) => ((r[b] || {}).k || 0) - ((r[a] || {}).k || 0) || ((r[a] || {}).d || 0) - ((r[b] || {}).d || 0)); }
  function shEveryone() {
    const list = Object.values(sh.mine).map(b => ({ id: b.id, x: b.x, y: b.y, alive: b.alive }));
    for (const [id, o] of Object.entries(sh.others)) if (!sh.mine[id]) list.push({ id, x: o.x, y: o.y, alive: o.al });
    return list;
  }
  function shSpawn(b) {
    const foes = shEveryone().filter(o => o.id !== b.id && o.alive);
    let best = sh.map.spawns[0], bd = -1;
    for (const s of sh.map.spawns) { const d = Math.min(9999, ...foes.map(o => Math.hypot(o.x - s[0], o.y - s[1]))) + Math.random() * 150; if (d > bd) { bd = d; best = s; } }
    Object.assign(b, { x: best[0], y: best[1], hp: 100, alive: true, respawn: 0, inv: 1.2 });
  }

  function shSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed;
    if (sh && sh.key === key) return sh;
    shStop();
    const canvas = document.createElement('canvas');
    sh = { key, canvas, raf: 0, map: SH.map(g.seed, g.ids.length), local: fx.cd('shoot:' + key, 3600), mine: {}, others: {}, bullets: [], kills: {}, deaths: {}, feed: [], sent: 0, outShots: [], stickL: null, stickR: null, keys: {}, mouse: null, ended: false, cdn: 4, sparks: [], tl: {}, tlAt: 0 };
    g.ids.forEach(id => { sh.kills[id] = 0; sh.deaths[id] = 0; });
    const mineIds = [me.id, ...(role === 'host' ? g.ids.filter(isBot) : [])].filter(id => g.ids.includes(id));
    mineIds.forEach(id => { const s = sh.map.spawns[(g.ids.indexOf(id) * 5 + 1) % sh.map.spawns.length]; sh.mine[id] = { id, ang: 0, cd: 0, bot: isBot(id), x: s[0], y: s[1], hp: 100, alive: true, respawn: 0, inv: 0 }; });
    const old = rel.get('shoot:' + key); if (old) { shTally(old.l || {}); for (const id in old.m) if (sh.mine[id]) { const [x, y, hp] = old.m[id]; Object.assign(sh.mine[id], { x, y, hp, alive: hp > 0, respawn: hp > 0 ? 0 : 2 }); } } // 重开网页：几杀几死、血、位置接着
    const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width]; };
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {}
      const [x, y, w] = pos(e);
      if (e.pointerType === 'mouse') { sh.mouseDown = true; sh.mouse = [x, y]; return; }
      const st = { id: e.pointerId, ox: x, oy: y, x, y };
      if (x < w / 2) sh.stickL = st; else sh.stickR = st;
    });
    canvas.addEventListener('pointermove', e => {
      const [x, y] = pos(e);
      if (e.pointerType === 'mouse') { sh.mouse = [x, y]; return; }
      for (const s of [sh.stickL, sh.stickR]) if (s && s.id === e.pointerId) { s.x = x; s.y = y; }
    });
    const up = e => {
      if (e.pointerType === 'mouse') { sh.mouseDown = false; return; }
      if (sh.stickL && sh.stickL.id === e.pointerId) sh.stickL = null;
      if (sh.stickR && sh.stickR.id === e.pointerId) sh.stickR = null;
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    sh.kd = e => { sh.keys[e.key.toLowerCase()] = true; }; sh.ku = e => { sh.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', sh.kd); window.addEventListener('keyup', sh.ku);
    let last = performance.now();
    const loop = now => {
      if (!sh || sh.key !== key) return;
      sh.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      const G2 = S && S.g; if (!G2 || G2.seed !== g.seed) return;
      try {
        const left = sh.local + G2.dur * 1000 - now, c = Math.ceil((sh.local - now) / 1000);
        if (c !== sh.cdn && c >= 0 && c <= 3) { sh.cdn = c; if (c > 0) sfx.tick(); else sfx.go(); }
        if (now >= sh.local && left > 0 && G2.ph === 'run') { shTick(G2, dt, now); rel.put('shoot:' + key, shKeep); if (now - sh.tlAt > 2500) { sh.tlAt = now; const l = {}; for (const id in sh.mine) if (sh.tl[id]) l[id] = sh.tl[id]; if (Object.keys(l).length) bcast({ t: 'skt', l }); } /* 断网漏掉的击倒：每 2.5 秒讲一次总数 */ }
        if (left <= 0 && !sh.ended && (role === 'host' || left < -6000)) { // 时间到：房主交成绩（房主不在就别人代交）
          sh.ended = true;
          const out = Object.fromEntries(G2.ids.map(id => [id, { k: sh.kills[id] || 0, d: sh.deaths[id] || 0 }]));
          saveSure(st => {
            const gg = st.g; if (gg.seed !== G2.seed || gg.ph === 'done') return false;
            gg.results = out; gg.ph = 'done';
            if (gg.ids.length > 1) { if (gg.teams) { const sc = [0, 1].map(t => gg.ids.filter(id => shTeam(gg, id) === t).reduce((s, id) => s + out[id].k, 0)); gg.score = sc; if (sc[0] !== sc[1]) awardTeam(st, gg.ids.filter(id => shTeam(gg, id) === (sc[0] > sc[1] ? 0 : 1))); else stampRes(st, {}); } else award(st, shRank(gg)); }
          });
        }
        shDraw(G2, now, left);
      } catch (e) { console.error(e); }
    };
    sh.raf = requestAnimationFrame(loop);
    return sh;
  }

  function shFire(b) {
    if (b.cd > 0 || !b.alive) return;
    b.cd = b.bot ? 0.5 : SH.CD;
    const a = b.ang + (b.bot ? (Math.random() - 0.5) * 0.3 : 0);
    const x = b.x + Math.cos(a) * 22, y = b.y + Math.sin(a) * 22;
    sh.bullets.push({ x, y, vx: Math.cos(a) * SH.BSPEED, vy: Math.sin(a) * SH.BSPEED, o: b.id, life: SH.LIFE });
    sh.outShots.push([b.id, Math.round(x), Math.round(y), +a.toFixed(2), performance.now()]);
    if (b.id === me.id) sfx.shoot();
  }
  const shKeep = () => ({ l: sh.tl, m: Object.fromEntries(Object.values(sh.mine).map(b => [b.id, [Math.round(b.x), Math.round(b.y), b.alive ? b.hp : 0]])) });
  // 谁被谁打倒几次（sh.tl[倒下的人][打的人]）：倒下的人的手机说了算，讯息带的是「总共几次」，漏了几条，下一条就补齐，也不会算两次
  function shTally(l) { for (const v in l) { const a = sh.tl[v] = sh.tl[v] || {}; for (const k in l[v]) a[k] = Math.max(a[k] || 0, l[v][k]); } const K = {}, D = {}; for (const v in sh.tl) for (const k in sh.tl[v]) { const n = sh.tl[v][k]; D[v] = (D[v] || 0) + n; if (k !== v) K[k] = (K[k] || 0) + n; } Object.assign(sh.kills, K); Object.assign(sh.deaths, D); }
  function shDie(victim, killer, n) {
    const k0 = killer || victim; shTally({ [victim]: { [k0]: n || ((sh.tl[victim] || {})[k0] || 0) + 1 } });
    sh.feed.unshift({ k: killer, v: victim, at: performance.now() }); sh.feed = sh.feed.slice(0, 4);
    if (killer === me.id) { sfx.ok(); fx.big('+1 杀'); fx.vib(30); }
    if (victim === me.id) { sfx.die(); fx.shake('.cv'); fx.flash(); }
  }

  function shTick(g, dt, now) {
    const walls = sh.map.walls;
    for (const b of Object.values(sh.mine)) {
      b.cd -= dt; if (b.inv > 0) b.inv -= dt;
      if (!b.alive) { b.respawn -= dt; if (b.respawn <= 0) shSpawn(b); continue; }
      if (b.bot) {
        const foes = shEveryone().filter(o => o.alive && shFoe(g, b.id, o.id));
        let t = null, td = 1e9; for (const o of foes) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < td) { td = d; t = o; } }
        if (t) {
          b.ang = Math.atan2(t.y - b.y, t.x - b.x);
          const side = b.id.charCodeAt(4) % 2 ? 1 : -1, fwd = td > 260 ? 1 : td < 160 ? -0.6 : 0;
          const dx = Math.cos(b.ang) * fwd - Math.sin(b.ang) * side * 0.7, dy = Math.sin(b.ang) * fwd + Math.cos(b.ang) * side * 0.7, n = Math.hypot(dx, dy) || 1;
          SH.move(b, walls, (dx / n) * 0.7, (dy / n) * 0.7, dt);
          if (td < 500) shFire(b);
        }
        continue;
      }
      let mx = 0, my = 0;
      const L = sh.stickL; if (L) { const dx = L.x - L.ox, dy = L.y - L.oy, d = Math.hypot(dx, dy); if (d > 6) { const k = Math.min(1, d / 46); mx = (dx / d) * k; my = (dy / d) * k; } }
      const K = sh.keys; mx += (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0); my += (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
      const n = Math.hypot(mx, my); if (n > 1) { mx /= n; my /= n; }
      SH.move(b, walls, mx, my, dt);
      const Rr = sh.stickR;
      if (Rr) { const dx = Rr.x - Rr.ox, dy = Rr.y - Rr.oy; if (Math.hypot(dx, dy) > 8) { b.ang = Math.atan2(dy, dx); shFire(b); } }
      else if (sh.mouse) { const c = sh.canvas; b.ang = Math.atan2(sh.mouse[1] - c.clientHeight / 2, sh.mouse[0] - c.clientWidth / 2); if (sh.mouseDown || K[' ']) shFire(b); }
      else if (n > 0.2) b.ang = Math.atan2(my, mx);
    }
    for (const bl of sh.bullets) {
      bl.x += bl.vx * dt; bl.y += bl.vy * dt; bl.life -= dt;
      if (SH.inWall(walls, bl.x, bl.y)) { bl.life = 0; sh.sparks.push({ x: bl.x, y: bl.y, t: 0.15 }); continue; }
      for (const b of Object.values(sh.mine)) {
        if (!b.alive || b.inv > 0 || !shFoe(g, bl.o, b.id)) continue;
        if (Math.hypot(bl.x - b.x, bl.y - b.y) < SH.R + 4) {
          bl.life = 0; b.hp -= SH.DMG; sh.sparks.push({ x: bl.x, y: bl.y, t: 0.2 });
          if (b.id === me.id) { sfx.hit(); fx.vib(20); }
          if (b.hp <= 0) { b.alive = false; b.respawn = 2; shDie(b.id, bl.o); bcast({ t: 'kill', k: bl.o, v: b.id, n: sh.tl[b.id][bl.o] }); }
          break;
        }
      }
      if (bl.life > 0) for (const [id, o] of Object.entries(sh.others)) {
        if (sh.mine[id] || !o.al || !shFoe(g, bl.o, id)) continue;
        if (Math.hypot(bl.x - o.x, bl.y - o.y) < SH.R + 4) { bl.life = 0; sh.sparks.push({ x: bl.x, y: bl.y, t: 0.2 }); break; } // 画面上消失，伤害由他自己算
      }
    }
    sh.bullets = sh.bullets.filter(b => b.life > 0);
    sh.sparks = sh.sparks.filter(s => (s.t -= dt) > 0);
    sh.iv = 1000 / netHz(g.ids.length);
    if (now - sh.sent > sh.iv) { // 位置和这段时间开的枪合成一条消息
      sh.sent = now;
      bcast({ t: 'sp', b: Object.values(sh.mine).map(b => [b.id, Math.round(b.x), Math.round(b.y), +b.ang.toFixed(2), b.hp, b.alive ? 1 : 0]), s: sh.outShots.map(s => [s[0], s[1], s[2], s[3], Math.round(now - s[4])]) });
      sh.outShots = [];
    }
  }

  function shDraw(g, now, left) {
    const c = sh.canvas, ctx = c.getContext('2d');
    const Wd = c.clientWidth, Hd = c.clientHeight; if (!Wd || !Hd) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(Wd * dpr) || c.height !== Math.round(Hd * dpr)) { c.width = Math.round(Wd * dpr); c.height = Math.round(Hd * dpr); }
    const meB = sh.mine[me.id], M = sh.map, scale = Math.min(Wd, Hd * 0.8) / 720;
    const fx0 = meB ? meB.x : M.W / 2, fy0 = meB ? meB.y : M.H / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#080c0a'; ctx.fillRect(0, 0, Wd, Hd);
    ctx.save(); ctx.translate(Wd / 2, Hd / 2); ctx.scale(scale, scale); ctx.translate(-fx0, -fy0);
    ctx.fillStyle = '#16221b'; ctx.fillRect(0, 0, M.W, M.H);
    ctx.strokeStyle = 'rgba(255,255,255,.045)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= M.W; x += 50) { ctx.moveTo(x, 0); ctx.lineTo(x, M.H); }
    for (let y = 0; y <= M.H; y += 50) { ctx.moveTo(0, y); ctx.lineTo(M.W, y); }
    ctx.stroke();
    for (const w of M.walls) { ctx.fillStyle = '#4c3a27'; ctx.fillRect(w[0], w[1], w[2], w[3]); ctx.fillStyle = '#6b5236'; ctx.fillRect(w[0], w[1], w[2], 8); ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2; ctx.strokeRect(w[0] + 1, w[1] + 1, w[2] - 2, w[3] - 2); }
    for (const b of sh.bullets) { ctx.strokeStyle = 'rgba(255,226,138,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, 7); ctx.fill(); }
    for (const s of sh.sparks) { ctx.fillStyle = `rgba(255,200,120,${s.t * 4})`; ctx.beginPath(); ctx.arc(s.x, s.y, 14 - s.t * 40, 0, 7); ctx.fill(); }
    const draw = (id, x, y, a, hp, alive, inv) => {
      if (!alive) { ctx.globalAlpha = 0.35; ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💀', x, y + 8); ctx.globalAlpha = 1; return; }
      const col = shCol(g, id);
      ctx.globalAlpha = inv > 0 && Math.floor(now / 100) % 2 ? 0.4 : 1;
      ctx.strokeStyle = '#e8e4da'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 27, y + Math.sin(a) * 27); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, SH.R, 0, 7); ctx.fill();
      if (id === me.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.fillStyle = '#111'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pname(id).slice(0, 1), x, y + 1);
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 20, y - 32, 40, 5); ctx.fillStyle = hp > 50 ? '#63d08f' : hp > 25 ? '#f0c04d' : '#f0685c'; ctx.fillRect(x - 20, y - 32, (40 * Math.max(0, hp)) / 100, 5);
      ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.fillText(pname(id), x, y - 42);
      ctx.globalAlpha = 1;
    };
    for (const [id, o] of Object.entries(sh.others)) {
      if (sh.mine[id]) continue;
      const k = Math.min(1, (now - o.at) / (sh.iv || 120));
      draw(id, o.px + (o.x - o.px) * k, o.py + (o.y - o.py) * k, o.a, o.hp, o.al, 0);
    }
    for (const b of Object.values(sh.mine)) draw(b.id, b.x, b.y, b.ang, b.hp, b.alive, b.inv);
    ctx.restore();
    // 画面外的人：边上画一个箭头，知道他们在哪里
    const offs = [...Object.entries(sh.others).filter(([id, o]) => !sh.mine[id] && o.al).map(([id, o]) => [id, o.x, o.y]), ...Object.values(sh.mine).filter(b => b.id !== me.id && b.alive).map(b => [b.id, b.x, b.y])];
    for (const [id, x, y] of offs) {
      const sx = Wd / 2 + (x - fx0) * scale, sy = Hd / 2 + (y - fy0) * scale;
      if (sx > 14 && sx < Wd - 14 && sy > 58 && sy < Hd - 14) continue;
      const ax = clamp(sx, 20, Wd - 20), ay = clamp(sy, 64, Hd - 20), an = Math.atan2(sy - ay, sx - ax);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(an); ctx.globalAlpha = 0.85; ctx.fillStyle = shCol(g, id);
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -8); ctx.lineTo(-3, 0); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff'; ctx.font = '600 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pname(id).slice(0, 4), clamp(ax - Math.cos(an) * 20, 22, Wd - 22), clamp(ay - Math.sin(an) * 16, 70, Hd - 14)); ctx.globalAlpha = 1;
    }
    for (const s of [sh.stickL, sh.stickR]) {
      if (!s) continue;
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.ox, s.oy, 46, 0, 7); ctx.stroke();
      const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy), k = d > 46 ? 46 / d : 1;
      ctx.fillStyle = s === sh.stickR ? 'rgba(240,104,92,.75)' : 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(s.ox + dx * k, s.oy + dy * k, 22, 0, 7); ctx.fill();
    }
    ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.font = '700 15px sans-serif'; ctx.fillStyle = '#fff';
    const secs = Math.max(0, Math.ceil(left / 1000));
    ctx.fillText(`⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}　${sh.kills[me.id] || 0} 杀 ${sh.deaths[me.id] || 0} 死`, 12 + nzAt(0), 10);
    ctx.textAlign = 'right'; ctx.font = '600 12px sans-serif';
    if (g.teams) { const sc = [0, 1].map(t => g.ids.filter(id => shTeam(g, id) === t).reduce((s, id) => s + (sh.kills[id] || 0), 0)); ctx.font = '800 16px sans-serif'; ctx.fillStyle = '#ff7b7b'; ctx.fillText(`红 ${sc[0]}`, Wd - 70 - nzAt(1), 10); ctx.fillStyle = '#5ec8f2'; ctx.fillText(`蓝 ${sc[1]}`, Wd - 12 - nzAt(1), 10); }
    else g.ids.slice().sort((a, b) => (sh.kills[b] || 0) - (sh.kills[a] || 0)).slice(0, 3).forEach((id, i) => { ctx.fillStyle = id === me.id ? '#ffe08a' : '#ddd'; ctx.fillText(`${i + 1}. ${pname(id)} ${sh.kills[id] || 0}`, Wd - 12 - nzAt(1), 10 + i * 16); });
    ctx.textAlign = 'left'; ctx.font = '12px sans-serif';
    sh.feed.filter(f => now - f.at < 4000).forEach((f, i) => { ctx.fillStyle = f.v === me.id ? '#ff9a7a' : f.k === me.id ? '#a6f0c0' : '#cfe8d6'; ctx.fillText(`${pname(f.k)} 🔫 ${pname(f.v)}`, 12 + nzAt(0), 34 + i * 16); });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (meB && !meB.alive && left > 0) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, Wd, Hd); ctx.fillStyle = '#ff9a7a'; ctx.font = '800 22px sans-serif'; ctx.fillText(`被打死了，${Math.max(0, meB.respawn).toFixed(1)} 秒后复活`, Wd / 2, Hd / 2); }
    if (now < sh.local) {
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, Wd, Hd); ctx.fillStyle = '#ffe08a'; ctx.font = '900 96px sans-serif'; ctx.fillText(Math.ceil((sh.local - now) / 1000), Wd / 2, Hd / 2 - 20);
      ctx.font = '600 15px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('左手：走路　　右手：瞄准，按着就开枪', Wd / 2, Hd / 2 + 60);
      if (g.teams && meB) { ctx.font = '800 20px sans-serif'; ctx.fillStyle = shCol(g, me.id); ctx.fillText(`你是${shTeam(g, me.id) ? '蓝' : '红'}队`, Wd / 2, Hd / 2 + 92); }
    }
    if (left <= 0 && g.ph !== 'done') { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, Wd, Hd); ctx.fillStyle = '#ffe08a'; ctx.font = '900 34px sans-serif'; ctx.fillText('时间到', Wd / 2, Hd / 2); }
  }

  GAMES.shoot = {
    icon: '🔫', name: '大乱斗', sub: '左手走路，右手开枪', how: '2 分钟内看谁杀最多。被打死 2 秒后复活。可以分红蓝两队。', tags: ['动作', '合作'], color: '#5a9a4a', min: 1, max: 12, chips: false, full: true,
    defaults: { teams: false, dur: 120 },
    settings(V) { const o = gopt(V, 'shoot'); return `<label>怎么打</label><div class="seg"><button class="${!o.teams ? 'on' : ''}" data-opt="shoot:teams:false">各打各的</button><button class="${o.teams ? 'on' : ''}" data-opt="shoot:teams:true">红蓝两队</button></div><label>打多久</label><div class="seg">${[60, 120, 180].map(d => `<button class="${o.dur === d ? 'on' : ''}" data-opt="shoot:dur:${d}">${d / 60} 分钟</button>`).join('')}</div>`; },
    start(st, ids) { const o = gopt(st, 'shoot'); return { seed: Math.floor(Math.random() * 1e9), ids: o.teams ? teamOrder(st, ids) : ids, dur: o.dur, teams: !!o.teams && ids.length > 1, results: {}, ph: 'run' }; },
    view(st) { return st.g; },
    stop: shStop,
    record(V) {
      const g = V.g, r = g.results && g.results[V.you];
      if (!r || g.ph !== 'done') return;
      const best = Math.max(...Object.values(g.results).map(x => x.k));
      record('shoot', 'kills', r.k, { d: r.d, won: r.k === best && best > 0 }, `shoot:${V.code}:${g.seed}`);
    },
    onMsg(m) {
      if (!sh) return;
      const now = performance.now();
      if (m.t === 'sp') {
        for (const [id, x, y, a, hp, al] of m.b) { if (sh.mine[id]) continue; const o = sh.others[id]; sh.others[id] = { x, y, a, hp, al, px: o ? o.px + (o.x - o.px) * Math.min(1, (now - o.at) / (sh.iv || 120)) : x, py: o ? o.py + (o.y - o.py) * Math.min(1, (now - o.at) / (sh.iv || 120)) : y, at: now }; }
        for (const [id, x, y, a, age] of m.s || []) { if (sh.mine[id]) continue; const t = Math.min(0.3, age / 1000), vx = Math.cos(a) * SH.BSPEED, vy = Math.sin(a) * SH.BSPEED; sh.bullets.push({ x: x + vx * t, y: y + vy * t, vx, vy, o: id, life: SH.LIFE - t }); }
      }
      if (m.t === 'kill') shDie(m.v, m.k, m.n); if (m.t === 'skt') shTally(m.l);
    },
    render(V) {
      const g = V.g, res = g.results || {}, rank = shRank(g), done = g.ph === 'done';
      const top = g.teams && g.score ? (g.score[0] === g.score[1] ? '平手' : (g.score[0] > g.score[1] ? '🔴 红队' : '🔵 蓝队') + '赢了') : '';
      const end = done ? `<div class="endcard"><h3>${g.teams ? top : '🔫 成绩'}</h3><div class="sub">${g.teams ? `红 ${g.score[0]} 杀　蓝 ${g.score[1]} 杀` : '杀最多的人赢'}</div>
        ${rank.map((id, i) => { const r = res[id] || { k: 0, d: 0 }; return `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${g.teams ? '' : ['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="av sm" data-w="${id}" style="--c:${shCol(g, id)}">${esc(pname(id).slice(0, 1))}</span><span>${esc(pname(id))}</span><b>${r.k} 杀 <small>${r.d} 死</small></b></div>`; }).join('')}
        <div style="flex:1"></div>
        ${role === 'host' ? `<button class="btn gold big" id="shAgain">再来一局（新地图）</button><button class="btn" id="shLobby">回大厅换游戏</button>` : `<div class="wait">等房主开下一局</div>`}</div>` : '';
      return {
        html: `<div class="cv" id="shcv">${end}</div>`, bind() {
          const s = shSetup(V);
          const cv = $('#shcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          on('shAgain', lobby.start); on('shLobby', lobby.toLobby);
          if (done && fx.once('shdone:' + s.key)) { if (rank[0] === V.you && g.ids.length > 1) { sfx.big(); fx.confetti(); } else sfx.win(); }
        },
      };
    },
  };

  // ═════════ 贪吃蛇（多人）═════════
  // 模式一「吃到最长」：吃了变长，头撞到别人的身体就死。
  // 模式二「占格子」：从一个格子开始，走过的格子马上变成你的墙。头撞到别人的墙就死，你的格子全部消失，过 2 秒重新出来。
  //   own[格子] = 第几个玩家 + 1。自己（和队友）的格子可以走。
  // 每个人的蛇由自己的手机决定（所以转弯没有延迟），别人的蛇是照他们发来的路线画的。
  const SN = (() => {
    const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], L = 'URDL', TICK = 0.135;
    const enc = cells => { // 头的位置 + 往尾巴走的方向和格数
      if (!cells.length) return '';
      let s = cells[0][0] + ',' + cells[0][1] + ';', pd = -1, n = 0;
      for (let i = 1; i < cells.length; i++) {
        const dx = cells[i][0] - cells[i - 1][0], dy = cells[i][1] - cells[i - 1][1];
        const d = dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : dy === -1 ? 0 : -1;
        if (d < 0) continue;
        if (d === pd) n++; else { if (pd >= 0) s += L[pd] + n; pd = d; n = 1; }
      }
      if (pd >= 0) s += L[pd] + n;
      return s;
    };
    const dec = s => {
      if (!s) return [];
      const [h, rest] = s.split(';'); let [x, y] = h.split(',').map(Number);
      const out = [[x, y]], re = /([URDL])(\d+)/g; let m;
      while ((m = re.exec(rest || ''))) { const d = L.indexOf(m[1]); for (let k = 0; k < +m[2]; k++) { x += DX[d]; y += DY[d]; out.push([x, y]); } }
      return out;
    };
    // 圈地：从边界淹进来淹不到的格子，都变成我的
    function capture(own, N, val, trail) {
      const mark = new Uint8Array(N * N), stack = [];
      for (let i = 0; i < N * N; i++) if (own[i] === val) mark[i] = 1;
      for (const i of trail) mark[i] = 1;
      const seed = i => { if (!mark[i]) { mark[i] = 2; stack.push(i); } };
      for (let k = 0; k < N; k++) { seed(k); seed((N - 1) * N + k); seed(k * N); seed(k * N + N - 1); }
      while (stack.length) {
        const i = stack.pop(), x = i % N, y = (i / N) | 0;
        if (x > 0) seed(i - 1); if (x < N - 1) seed(i + 1); if (y > 0) seed(i - N); if (y < N - 1) seed(i + N);
      }
      const got = [];
      for (let i = 0; i < N * N; i++) if (mark[i] !== 2 && own[i] !== val) got.push(i);
      return got;
    }
    const rle = a => { const out = []; let v = a[0], n = 0; for (let i = 0; i < a.length; i++) { if (a[i] === v) n++; else { out.push(v, n); v = a[i]; n = 1; } } out.push(v, n); return out; };
    const unrle = (r, a) => { let i = 0; for (let k = 0; k < r.length; k += 2) for (let n = 0; n < r[k + 1]; n++) a[i++] = r[k]; };
    const foodPos = (seed, N, i, k) => { const r = rng32(seed + i * 7919 + k * 104729); r(); return [1 + Math.floor(r() * (N - 2)), 1 + Math.floor(r() * (N - 2))]; };
    return { DX, DY, TICK, enc, dec, capture, rle, unrle, foodPos };
  })();
  const TEAMCOL = ['#ff7b7b', '#5ec8f2'];

  let sn = null;
  function snStop() { if (sn) { cancelAnimationFrame(sn.raf); window.removeEventListener('keydown', sn.kd); sn = null; } }
  const snVal = (g, id) => (g.teams ? (g.ids.indexOf(id) % 2) + 1 : g.ids.indexOf(id) + 1);
  const snCol = (g, id) => (g.teams ? TEAMCOL[g.ids.indexOf(id) % 2] : pcolor(id));
  const snValCol = (g, v) => (g.teams ? TEAMCOL[v - 1] : pcolor(g.ids[v - 1]));
  const snFoe = (g, a, b) => a !== b && (!g.teams || snVal(g, a) !== snVal(g, b));
  const snP = (g, id) => g.ids.indexOf(id) + 1;
  // 生存模式：走过的格子都是墙（自己的、队友的也会撞死）。255 = 石头。回传：撞到谁的墙（自己 / 石头 = 'x'）
  const ROCK = 255;
  const snWall = (g, id, i) => { const o = sn.own[i]; if (!o) return null; if (o === ROCK || o === snP(g, id)) return 'x'; return g.ids[o - 1] || 'x'; };
  const snWrap = (N, v) => (v + N) % N; // 生存模式：从左边出去，右边出来
  function snRank(g) { const r = g.results || {}; if (g.mode === 'land') return g.ids.slice().sort((a, b) => ((r[b] || {}).t || 0) - ((r[a] || {}).t || 0) || ((r[b] || {}).v || 0) - ((r[a] || {}).v || 0)); return g.ids.slice().sort((a, b) => ((r[b] || {}).v || 0) - ((r[a] || {}).v || 0) || ((r[b] || {}).k || 0) - ((r[a] || {}).k || 0)); }

  function snSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed;
    if (sn && sn.key === key) return sn;
    snStop();
    const canvas = document.createElement('canvas'), N = g.N;
    sn = { key, canvas, raf: 0, N, local: fx.cd('snake:' + key, 3600), acc: 0, tick: 0, mine: {}, rem: {}, own: new Uint8Array(N * N), foods: [], foodAt: new Map(), drops: new Map(), best: {}, kills: {}, eat: [], eatD: [], out: {}, claim: {}, lastClaim: performance.now() + 3600, forceEnd: false, lastSend: 0, dirty: false, mapAt: 0, recent: [], cdn: 4, cam: null, ended: false, mini: document.createElement('canvas'), miniAt: 0, feed: [] };
    g.ids.forEach(id => { sn.best[id] = 0; sn.kills[id] = 0; });
    if (g.mode === 'grow') for (let i = 0; i < g.food; i++) snPlaceFood(g, i, 0);
    if (g.mode === 'land') { // 石头障碍：同一个种子，大家的地图一样；出生点附近不放
      const r = rng32(g.seed ^ 0x5bd1), n = g.ids.length, near = (x, y) => g.ids.some((id, i) => { const a = (i / n) * Math.PI * 2, R = N * 0.34, sx = Math.round(N / 2 + Math.cos(a) * R), sy = Math.round(N / 2 + Math.sin(a) * R); return Math.abs(sx - x) + Math.abs(sy - y) < 6; });
      const shapes = [[[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]];
      for (let k = 0; k < Math.round(N * N / 70); k++) { const x = Math.floor(r() * N), y = Math.floor(r() * N), sh = shapes[Math.floor(r() * shapes.length)]; if (near(x, y)) continue; for (const [dx, dy] of sh) { const xx = (x + dx) % N, yy = (y + dy) % N; sn.own[yy * N + xx] = ROCK; } }
    }
    const mineIds = [me.id, ...(role === 'host' ? g.ids.filter(isBot) : [])].filter(id => g.ids.includes(id));
    mineIds.forEach(id => { sn.mine[id] = { id, cells: [], dir: 1, q: [], alive: false, respawn: 0, inv: 0, grow: 0, best: 0, bot: isBot(id), first: true }; });
    g.ids.forEach(id => { if (!sn.mine[id]) sn.rem[id] = { cells: [], dir: 1, alive: false, at: 0 }; });
    const old = rel.get('snake:' + key); // 重开网页：地图上的墙、几节、几杀、谁出局了接着；出局的不会又活
    if (old) { SN.unrle(old.o, sn.own); Object.assign(sn, { best: old.b, kills: old.k, out: old.u }); for (const id in old.m) if (sn.mine[id]) { Object.assign(sn.mine[id], old.m[id], { q: [], bot: isBot(id) }); if (sn.mine[id].alive) sn.mine[id].inv = 12; } old.f.forEach((k, i) => k && sn.foods[i] && snPlaceFood(g, i, k)); }
    // 滑动转弯
    let o = null;
    const turn = d => { const s = sn && sn.mine[me.id]; if (!s) return; const last = s.q.length ? s.q[s.q.length - 1] : s.dir; if (d === last || (d + 2) % 4 === last) return; if (s.q.length < 2) s.q.push(d); };
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} o = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointermove', e => {
      if (!o) return;
      const dx = e.clientX - o[0], dy = e.clientY - o[1];
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      o = [e.clientX, e.clientY];
    });
    const up = () => { o = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    sn.kd = e => { const d = { arrowup: 0, w: 0, arrowright: 1, d: 1, arrowdown: 2, s: 2, arrowleft: 3, a: 3 }[e.key.toLowerCase()]; if (d != null) { e.preventDefault(); turn(d); } };
    window.addEventListener('keydown', sn.kd);
    let last = performance.now();
    const loop = now => {
      if (!sn || sn.key !== key) return;
      sn.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const G2 = S && S.g; if (!G2 || G2.seed !== g.seed) return;
      try {
        const left = sn.local + G2.dur * 1000 - now, c = Math.ceil((sn.local - now) / 1000);
        if (c !== sn.cdn && c >= 0 && c <= 3) { sn.cdn = c; if (c > 0) sfx.tick(); else sfx.go(); }
        if (now >= sn.local && left > 0 && G2.ph === 'run' && !sn.forceEnd) {
          sn.acc += dt;
          while (sn.acc >= SN.TICK) { sn.acc -= SN.TICK; snTick(G2, now); }
          rel.put('snake:' + key, () => ({ o: SN.rle(sn.own), b: sn.best, k: sn.kills, u: sn.out, f: sn.foods.map(f => f.k), m: sn.mine }));
          snNet(G2, now);
        }
        // 占格子：5 秒没有人占到新格子（地图满了 / 大家都被围住）就提早结束
        if (G2.mode === 'land' && role === 'host' && G2.ph === 'run' && now >= sn.local + 1500) {
          const alive = G2.ids.filter(id => sn.out[id] == null);
          const over = G2.ids.length > 1 ? (G2.teams ? new Set(alive.map(id => snVal(G2, id))).size <= 1 : alive.length <= 1) : alive.length === 0;
          if (over) { if (!sn.overAt) sn.overAt = now; else if (now - sn.overAt > 1200) sn.forceEnd = true; } // 只剩最后一个（一队）：赢了
          if (now - sn.lastClaim > 6000) sn.forceEnd = true;
        }
        if ((left <= 0 || sn.forceEnd) && !sn.ended && (role === 'host' || left < -6000)) {
          sn.ended = true;
          const tot = N * N, pct = snPct(G2);
          const out = Object.fromEntries(G2.ids.map(id => [id, G2.mode === 'land' ? { v: pct(id), k: sn.kills[id] || 0, t: sn.out[id] == null ? 1e9 : Math.round(sn.out[id]) } : { v: Math.max(sn.best[id] || 0, (sn.mine[id] || {}).best || 0), k: sn.kills[id] || 0 }]));
          saveSure(st => {
            const gg = st.g; if (gg.seed !== G2.seed || gg.ph === 'done') return false;
            gg.results = out; gg.ph = 'done';
            if (gg.ids.length > 1) {
              if (gg.teams && gg.mode === 'land') { const al = gg.ids.filter(id => out[id].t >= 1e9), tv = al.length ? snVal(gg, al[0]) : 0; gg.score = [out[gg.ids[0]].v, out[gg.ids[1]].v]; gg.winT = al.length && al.every(id => snVal(gg, id) === tv) ? tv : 0; if (gg.winT) awardTeam(st, gg.ids.filter(id => snVal(gg, id) === gg.winT)); else stampRes(st, {}); }
              else if (gg.teams) { const a = out[gg.ids[0]].v, b = out[gg.ids[1]].v; gg.score = [a, b]; if (a !== b) awardTeam(st, gg.ids.filter(id => snVal(gg, id) === (a > b ? 1 : 2))); else stampRes(st, {}); }
              else award(st, snRank(gg));
            }
          });
        }
        snDraw(G2, now, left);
      } catch (e) { console.error(e); }
    };
    sn.raf = requestAnimationFrame(loop);
    return sn;
  }

  function snPct(g) { // 每个人（或每队）占了几 %
    const tot = sn.N * sn.N, cnt = {};
    for (let i = 0; i < tot; i++) { const o = sn.own[i]; if (o && o !== ROCK) { const k = g.teams ? 't' + snVal(g, g.ids[o - 1]) : o; cnt[k] = (cnt[k] || 0) + 1; } }
    return id => Math.round(((cnt[g.teams ? 't' + snVal(g, id) : snP(g, id)] || 0) / tot) * 1000) / 10;
  }
  function snClaim(p, i) { sn.own[i] = p; (sn.claim[p] = sn.claim[p] || []).push(i); sn.lastClaim = performance.now(); sn.dirty = true; }
  function snClear(p) { for (let i = 0; i < sn.own.length; i++) if (sn.own[i] === p) sn.own[i] = 0; delete sn.claim[p]; sn.recent = sn.recent.filter(r => r.p !== p); }
  function snPlaceFood(g, i, k) {
    const old = sn.foods[i]; if (old) sn.foodAt.delete(old.x + ',' + old.y);
    let [x, y] = SN.foodPos(g.seed, sn.N, i, k);
    sn.foods[i] = { x, y, k };
    sn.foodAt.set(x + ',' + y, i);
  }
  function snAll() { // 每条活着的蛇
    const out = [];
    for (const s of Object.values(sn.mine)) if (s.alive) out.push(s);
    for (const [id, r] of Object.entries(sn.rem)) if (r.alive && r.cells.length) out.push({ id, cells: r.cells, rem: true });
    return out;
  }
  function snOccupied(g, x, y, selfId) { // 这格有没有别人的身体（或线）；有就回传是谁的
    for (const o of snAll()) {
      if (o.id === selfId) continue;
      for (const c of g.mode === 'land' ? o.cells.slice(0, 1) : o.cells) if (c[0] === x && c[1] === y) return o.id;
    }
    return null;
  }
  function snSpawn(g, s) {
    const N = sn.N, r = () => Math.random();
    s.alive = true; s.q = []; s.grow = 0; s.inv = 12; s.respawn = 0;
    if (g.mode === 'grow') {
      for (let k = 0; k < 60; k++) {
        const x = 6 + Math.floor(r() * (N - 12)), y = 6 + Math.floor(r() * (N - 12));
        const d = Math.abs(x - N / 2) > Math.abs(y - N / 2) ? (x < N / 2 ? 1 : 3) : y < N / 2 ? 2 : 0;
        const cells = [0, 1, 2, 3].map(i => [x - SN.DX[d] * i, y - SN.DY[d] * i]);
        if (cells.every(c => !snOccupied(g, c[0], c[1], s.id)) || k === 59) { s.cells = cells; s.dir = d; break; }
      }
    } else {
      const p = snP(g, s.id); let x, y;
      if (s.first) { // 开局：大家围成一圈
        const idx = g.ids.indexOf(s.id), n = g.ids.length, a = (idx / n) * Math.PI * 2, R = N * 0.34;
        x = clamp(Math.round(N / 2 + Math.cos(a) * R), 2, N - 3); y = clamp(Math.round(N / 2 + Math.sin(a) * R), 2, N - 3);
      } else { // 复活：找一个周围最空的格子
        let best = -1;
        for (let k = 0; k < 90; k++) {
          const cx = 2 + Math.floor(r() * (N - 4)), cy = 2 + Math.floor(r() * (N - 4)); let free = 0;
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (!sn.own[(cy + dy) * N + cx + dx]) free++;
          if (sn.own[cy * N + cx] || snOccupied(g, cx, cy, s.id)) free = -1;
          if (free > best) { best = free; x = cx; y = cy; }
        }
        if (best < 0) { s.respawn = 8; s.alive = false; return; } // 没有空位，等一下再试
      }
      if (!sn.own[y * N + x]) snClaim(p, y * N + x);
      s.cells = [[x, y]]; s.dir = Math.abs(x - N / 2) > Math.abs(y - N / 2) ? (x < N / 2 ? 1 : 3) : y < N / 2 ? 2 : 0;
    }
    s.first = false; s.ph = s.cells[0]; s.pt = s.cells[s.cells.length - 1]; sn.dirty = true;
  }
  function snDie(g, s, by) {
    s.alive = false; s.respawn = g.mode === 'land' ? 1e9 : 15; // 占格子：死了就出局，不复活；走过的墙留着
    const c = SN.enc(s.cells);
    if (g.mode === 'grow') snDrops(s.cells);
    s.cells = [];
    snDeath(s.id, by); s.dn = (s.dn || 0) + 1; s.by = by || '';
    bcast({ t: 'sd', id: s.id, by, c: g.mode === 'grow' ? c : '', n: s.dn });
    sn.dirty = true;
  }
  function snDrops(cells) { for (let i = 1; i < cells.length; i += 2) sn.drops.set(cells[i][0] + ',' + cells[i][1], 1); }
  function snDeath(id, by) {
    if (sn.out[id] == null) sn.out[id] = performance.now() - sn.local; // 几时出局
    if (by && by !== id) sn.kills[by] = (sn.kills[by] || 0) + 1;
    sn.feed.unshift({ k: by, v: id, at: performance.now() }); sn.feed = sn.feed.slice(0, 3);
    if (id === me.id) { sfx.die(); fx.shake('.cv'); fx.flash(); }
    else if (by === me.id) { sfx.ok(); fx.big('+1'); fx.vib(30); }
  }

  function snBot(g, s) {
    const N = sn.N, h = s.cells[0];
    const W2 = g.mode === 'land' ? v => snWrap(N, v) : v => v;
    const pass = (x, y) => { x = W2(x); y = W2(y); return x >= 0 && y >= 0 && x < N && y < N && !(g.mode === 'land' && snWall(g, s.id, y * N + x)); };
    const safe = d => { const x = h[0] + SN.DX[d], y = h[1] + SN.DY[d]; if (!pass(x, y)) return false; const o = snOccupied(g, x, y, s.id); return !o || !snFoe(g, s.id, o); };
    const opts = [s.dir, (s.dir + 1) % 4, (s.dir + 3) % 4].filter(safe);
    if (!opts.length) return;
    let want = null;
    if (g.mode === 'grow') {
      let bd = 14; for (const f of [...sn.foods, ...[...sn.drops.keys()].slice(0, 30).map(k => { const [x, y] = k.split(',').map(Number); return { x, y }; })]) { const d = Math.abs(f.x - h[0]) + Math.abs(f.y - h[1]); if (d < bd) { bd = d; want = f; } }
    } else { // 占格子：往空的地方走；附近没有空格就找最近的空格
      const free = (x, y) => pass(x, y) && !sn.own[W2(y) * N + W2(x)];
      const sc = d => { const x = h[0] + SN.DX[d], y = h[1] + SN.DY[d]; let v = free(x, y) ? 3 : 0; for (const e of [d, (d + 1) % 4, (d + 3) % 4]) if (free(x + SN.DX[e], y + SN.DY[e])) v += 1; else if (!pass(x + SN.DX[e], y + SN.DY[e])) v -= 0.4; return v + (d === s.dir ? 0.5 : 0) + Math.random() * 0.7; };
      const scored = opts.map(d => [sc(d), d]).sort((a, b) => b[0] - a[0]);
      if (scored[0][0] >= 3) { if (scored[0][1] !== s.dir) sn.dirty = true; s.dir = scored[0][1]; return; }
      const seen = new Set([h[1] * N + h[0]]); let q = opts.map(d => [W2(h[0] + SN.DX[d]), W2(h[1] + SN.DY[d]), d]); q.forEach(c => seen.add(c[1] * N + c[0]));
      for (let k = 0; k < q.length && k < 400 && !want; k++) { const [x, y, d0] = q[k]; if (free(x, y)) { want = { d: d0 }; break; } for (let e = 0; e < 4; e++) { const nx = W2(x + SN.DX[e]), ny = W2(y + SN.DY[e]); if (pass(nx, ny) && !seen.has(ny * N + nx)) { seen.add(ny * N + nx); q.push([nx, ny, d0]); } } }
      if (want) { if (want.d !== s.dir) sn.dirty = true; s.dir = want.d; return; }
    }
    if (want) opts.sort((a, b) => Math.abs(h[0] + SN.DX[a] - want.x) + Math.abs(h[1] + SN.DY[a] - want.y) - (Math.abs(h[0] + SN.DX[b] - want.x) + Math.abs(h[1] + SN.DY[b] - want.y)));
    else if (Math.random() < 0.08 && opts.length > 1) opts.reverse();
    if (opts[0] !== s.dir) sn.dirty = true;
    s.dir = opts[0];
  }

  function snTick(g, now) {
    const N = sn.N;
    sn.tick++;
    // 别人的蛇：照他最后的方向继续往前画
    for (const [id, r] of Object.entries(sn.rem)) {
      if (!r.alive || !r.cells.length || now - r.at > 2500) continue;
      const h = r.cells[0]; let x = h[0] + SN.DX[r.dir], y = h[1] + SN.DY[r.dir];
      if (g.mode === 'land') { x = snWrap(N, x); y = snWrap(N, y); }
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      r.ph = h; r.pt = r.cells[r.cells.length - 1];
      if (g.mode === 'grow') { r.cells.unshift([x, y]); r.cells.pop(); }
      else if (!snWall(g, id, y * N + x)) r.cells = [[x, y]]; // 前面是墙：他一定会转弯（或者死），先不要画过去
    }
    for (const s of Object.values(sn.mine)) {
      if (!s.alive) { if (--s.respawn <= 0) snSpawn(g, s); continue; }
      if (s.inv > 0) s.inv--;
      if (s.bot) snBot(g, s);
      else while (s.q.length) { const d = s.q.shift(); if ((d + 2) % 4 !== s.dir && d !== s.dir) { s.dir = d; sn.dirty = true; break; } }
      const h = s.cells[0]; let x = h[0] + SN.DX[s.dir], y = h[1] + SN.DY[s.dir];
      if (g.mode === 'land') { x = snWrap(N, x); y = snWrap(N, y); }
      if (x < 0 || y < 0 || x >= N || y >= N) { snDie(g, s, null); continue; }
      const hit = snOccupied(g, x, y, s.id);
      if (hit && snFoe(g, s.id, hit) && !(s.inv > 0)) { snDie(g, s, hit); continue; }
      s.ph = h; s.pt = s.cells[s.cells.length - 1];
      if (g.mode === 'grow') {
        s.cells.unshift([x, y]);
        if (s.grow > 0) s.grow--; else s.cells.pop();
        const k = x + ',' + y, fi = sn.foodAt.get(k);
        if (fi != null) { const f = sn.foods[fi]; sn.eat.push([fi, f.k]); snPlaceFood(g, fi, f.k + 1); s.grow++; sn.dirty = true; if (s.id === me.id) sfx.eat(); }
        if (sn.drops.has(k)) { sn.drops.delete(k); sn.eatD.push(k); s.grow++; sn.dirty = true; if (s.id === me.id) sfx.eat(); }
        s.best = Math.max(s.best, s.cells.length + s.grow);
      } else {
        const idx = y * N + x, wall = snWall(g, s.id, idx);
        if (wall) { snDie(g, s, wall === 'x' ? null : wall); continue; }
        s.cells = [[x, y]];
        if (!sn.own[idx]) { snClaim(snP(g, s.id), idx); s.best = (s.best || 0) + 1; }
      }
    }
  }
  function snNet(g, now) {
    const hb = g.ids.length <= 6 ? 600 : 1000;
    const iv = g.mode === 'land' ? Math.max(125, 1000 / netHz(g.ids.length)) : 110;
    if ((sn.dirty && now - sn.lastSend > iv) || now - sn.lastSend > hb) {
      sn.dirty = false; sn.lastSend = now;
      const m = { t: 'sn', s: Object.values(sn.mine).map(s => [s.id, SN.enc(s.cells), s.dir, s.alive ? 1 : 0, s.best, s.dn || 0, s.by || '']) };
      if (sn.eat.length) { m.e = sn.eat; sn.eat = []; }
      if (sn.eatD.length) { m.d = sn.eatD; sn.eatD = []; }
      const cl = Object.entries(sn.claim); if (cl.length) { m.c = cl.map(([p, c]) => [+p, c]); for (const [p, c] of m.c) sn.recent.push({ p, cells: c, at: now }); sn.claim = {}; sn.recent = sn.recent.filter(r => now - r.at < 2500); }
      bcast(m);
    }
    if (g.mode === 'land' && role === 'host' && now - sn.mapAt > 5000) { sn.mapAt = now; bcast({ t: 'map', m: SN.rle(sn.own) }); } // 房主每 5 秒对一次地图
  }

  function snDraw(g, now, left) {
    const c = sn.canvas, ctx = c.getContext('2d');
    const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const N = sn.N, cs = clamp(Math.min(W, H) / Math.min(N, 34), 7, 28), f = clamp(sn.acc / SN.TICK, 0, 1), started = now >= sn.local; // 看得到大半张地图（小地图就整张）
    const lerp = (a, b) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const meS = sn.mine[me.id];
    const headOf = s => (s.cells.length ? (s.ph && Math.abs(s.ph[0] - s.cells[0][0]) + Math.abs(s.ph[1] - s.cells[0][1]) > 1 ? s.cells[0] : lerp(s.ph || s.cells[0], s.cells[0])) : null); // 穿墙那一下不要拉线
    let focus = meS && meS.alive ? headOf(meS) : null;
    if (!focus) focus = sn.cam || [N / 2, N / 2];
    sn.cam = sn.cam ? [sn.cam[0] + (focus[0] - sn.cam[0]) * 0.2, sn.cam[1] + (focus[1] - sn.cam[1]) * 0.2] : focus;
    const MW = N * cs, whole = MW <= W + 1 && MW <= H + 1;
    const ox = MW <= W ? (W - MW) / 2 : clamp(W / 2 - (sn.cam[0] + 0.5) * cs, W - MW - 14, 14), oy = MW <= H ? (H - MW) / 2 : clamp(H / 2 - (sn.cam[1] + 0.5) * cs, H - MW - 14, 14);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#07090c'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(ox, oy);
    ctx.fillStyle = '#10151c'; ctx.fillRect(0, 0, N * cs, N * cs);
    const x0 = Math.max(0, Math.floor(-ox / cs)), x1 = Math.min(N - 1, Math.ceil((W - ox) / cs)), y0 = Math.max(0, Math.floor(-oy / cs)), y1 = Math.min(N - 1, Math.ceil((H - oy) / cs));
    if (g.mode === 'land') for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = sn.own[y * N + x]; if (v === ROCK) { ctx.globalAlpha = 1; ctx.fillStyle = '#56626e'; ctx.fillRect(x * cs, y * cs, cs + 0.5, cs + 0.5); ctx.fillStyle = '#7a8794'; ctx.fillRect(x * cs + 1, y * cs + 1, cs - 2, cs * 0.4); } else if (v) { ctx.fillStyle = snCol(g, g.ids[v - 1]); ctx.globalAlpha = v === snP(g, me.id) ? 0.9 : 0.68; ctx.fillRect(x * cs + 0.5, y * cs + 0.5, cs - 1, cs - 1); } }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.04)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = x0; x <= x1 + 1; x++) { ctx.moveTo(x * cs, y0 * cs); ctx.lineTo(x * cs, (y1 + 1) * cs); }
    for (let y = y0; y <= y1 + 1; y++) { ctx.moveTo(x0 * cs, y * cs); ctx.lineTo((x1 + 1) * cs, y * cs); }
    ctx.stroke();
    ctx.strokeStyle = g.mode === 'land' ? '#3fc1c9' : '#d2443a'; ctx.lineWidth = 4; if (g.mode === 'land') ctx.setLineDash([10, 8]); ctx.strokeRect(-2, -2, N * cs + 4, N * cs + 4); ctx.setLineDash([]);
    if (g.mode === 'grow') {
      const pulse = 0.5 + Math.sin(now / 200) * 0.08;
      for (const fd of sn.foods) { if (fd.x < x0 - 1 || fd.x > x1 + 1 || fd.y < y0 - 1 || fd.y > y1 + 1) continue; ctx.fillStyle = '#ffd36b'; ctx.beginPath(); ctx.arc((fd.x + 0.5) * cs, (fd.y + 0.5) * cs, cs * 0.32 * (0.9 + pulse * 0.25), 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ff9d5c';
      for (const k of sn.drops.keys()) { const [x, y] = k.split(',').map(Number); if (x < x0 || x > x1 || y < y0 || y > y1) continue; ctx.beginPath(); ctx.arc((x + 0.5) * cs, (y + 0.5) * cs, cs * 0.22, 0, 7); ctx.fill(); }
    }
    const all = [...Object.values(sn.mine).filter(s => s.alive), ...Object.entries(sn.rem).filter(([, r]) => r.alive && r.cells.length).map(([id, r]) => ({ id, cells: r.cells, ph: r.ph, pt: r.pt, dir: r.dir, rem: true }))];
    for (const s of all.sort((a, b) => (a.id === me.id ? 1 : 0) - (b.id === me.id ? 1 : 0))) {
      const col = snCol(g, s.id), hd = headOf(s), L = s.cells.length;
      const P = p => [(p[0] + 0.5) * cs, (p[1] + 0.5) * cs];
      ctx.globalAlpha = s.inv > 0 && Math.floor(now / 100) % 2 ? 0.45 : 1;
      if (L > 1 || g.mode === 'grow') {
        ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.lineWidth = g.mode === 'land' ? cs * 0.42 : cs * 0.78;
        ctx.beginPath(); ctx.moveTo(...P(hd));
        for (let i = 1; i < L; i++) ctx.lineTo(...P(s.cells[i]));
        if (g.mode === 'grow' && s.pt && !s.grow) ctx.lineTo(...P(lerp(s.pt, s.cells[L - 1])));
        ctx.stroke();
      }
      const [hx, hy] = P(hd), d = s.dir || 0;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(hx, hy, cs * (g.mode === 'land' ? 0.46 : 0.5), 0, 7); ctx.fill();
      if (s.id === me.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); }
      const ex = SN.DX[d] * cs * 0.16, ey = SN.DY[d] * cs * 0.16, px = SN.DY[d] * cs * 0.2, py = -SN.DX[d] * cs * 0.2;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + ex + px, hy + ey + py, cs * 0.13, 0, 7); ctx.arc(hx + ex - px, hy + ey - py, cs * 0.13, 0, 7); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hx + ex * 1.4 + px, hy + ey * 1.4 + py, cs * 0.06, 0, 7); ctx.arc(hx + ex * 1.4 - px, hy + ey * 1.4 - py, cs * 0.06, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '600 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(pname(s.id), hx, hy - cs * 0.75);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // 小地图
    if (now - sn.miniAt > 400) {
      sn.miniAt = now; const m = sn.mini, k = 2; m.width = m.height = N * k; const mc = m.getContext('2d');
      mc.fillStyle = 'rgba(0,0,0,.55)'; mc.fillRect(0, 0, N * k, N * k);
      if (g.mode === 'land') for (let i = 0; i < N * N; i++) if (sn.own[i]) { mc.fillStyle = sn.own[i] === ROCK ? '#56626e' : snCol(g, g.ids[sn.own[i] - 1]); mc.fillRect((i % N) * k, ((i / N) | 0) * k, k, k); }
      for (const s of all) { mc.fillStyle = s.id === me.id ? '#fff' : snCol(g, s.id); for (const cc of g.mode === 'grow' ? s.cells : s.cells.slice(0, 1)) mc.fillRect(cc[0] * k - (g.mode === 'land' ? 1 : 0), cc[1] * k - (g.mode === 'land' ? 1 : 0), g.mode === 'land' ? k + 2 : k, g.mode === 'land' ? k + 2 : k); }
    }
    const ms = Math.min(96, W * 0.24); if (!whole) { ctx.globalAlpha = 0.9; ctx.drawImage(sn.mini, W - ms - 10 - nzAt(1), H - ms - 10, ms, ms); ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1; ctx.strokeRect(W - ms - 10 - nzAt(1), H - ms - 10, ms, ms); }
    // 上面的字
    ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.font = '700 15px sans-serif'; ctx.fillStyle = '#fff';
    const secs = Math.max(0, Math.ceil(left / 1000)), tot = N * N;
    let score = id => (sn.mine[id] ? sn.mine[id].best : sn.best[id] || 0), unit = '节';
    if (g.mode === 'land') { if (now - (sn.pctAt || 0) > 300) { sn.pctAt = now; sn.pct = snPct(g); } score = sn.pct; unit = '%'; }
    const hs = `⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}　${g.mode === 'grow' ? '最长 ' + score(me.id) + ' 节' : '还剩 ' + g.ids.filter(id => sn.out[id] == null).length + ' 人　我的格子 ' + score(me.id) + '%'}`, hn = g.teams ? 0 : Math.min(4, g.ids.length), hw = ctx.measureText(hs).width + 20; // 深蓝玻璃底：什么地图上字都看得到
    ctx.fillStyle = 'rgba(13,23,56,.74)'; ctx.beginPath(); ctx.roundRect(6 + nzAt(0), 5, hw, 27, 13); if (hn) ctx.roundRect(W - 122 - nzAt(1), 5, 116, hn * 16 + 9, 12); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(hs, 16 + nzAt(0), 11);
    ctx.textAlign = 'right'; ctx.font = '600 12px sans-serif';
    if (g.teams) { ctx.font = '800 16px sans-serif'; ctx.fillStyle = TEAMCOL[0]; ctx.fillText(`红 ${score(g.ids[0])}%`, W - 84 - nzAt(1), 10); ctx.fillStyle = TEAMCOL[1]; ctx.fillText(`蓝 ${score(g.ids[1])}%`, W - 12 - nzAt(1), 10); }
    else g.ids.slice().sort((a, b) => score(b) - score(a)).slice(0, 4).forEach((id, i) => { ctx.fillStyle = id === me.id ? '#ffe08a' : snCol(g, id); ctx.fillText(`${i + 1}. ${pname(id)} ${score(id)}${unit}`, W - 14 - nzAt(1), 11 + i * 16, 100); });
    ctx.textAlign = 'left'; ctx.font = '12px sans-serif';
    sn.feed.filter(x => now - x.at < 4000).forEach((x, i) => { ctx.fillStyle = x.v === me.id ? '#ff9a7a' : x.k === me.id ? '#a6f0c0' : '#cfe8d6'; ctx.fillText(x.k ? `${pname(x.k)} 干掉了 ${pname(x.v)}` : `${pname(x.v)} 撞墙了`, 12 + nzAt(0), 34 + i * 16); });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (meS && !meS.alive && started && left > 0) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#ff9a7a'; ctx.font = '800 22px sans-serif'; if (g.mode === 'land') { const al = g.ids.filter(id => sn.out[id] == null).length; ctx.fillText('你出局了', W / 2, H / 2); ctx.font = '600 14px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(`还有 ${al} 个人在跑，看他们`, W / 2, H / 2 + 28); } else ctx.fillText(`死了，${Math.max(0, meS.respawn * SN.TICK).toFixed(1)} 秒后复活`, W / 2, H / 2); }
    if (!started) {
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#ffe08a'; ctx.font = '900 96px sans-serif'; ctx.fillText(Math.ceil((sn.local - now) / 1000), W / 2, H / 2 - 30);
      ctx.font = '600 15px sans-serif'; ctx.fillStyle = '#fff';
      ctx.fillText('在屏幕上滑动来转弯', W / 2, H / 2 + 50);
      ctx.fillText(g.mode === 'grow' ? '吃豆变长，头撞到别人的身体就死' : '身体走过就是墙（自己的也会撞死）。边边可以穿过去，活到最后的赢', W / 2, H / 2 + 76);
      if (g.teams && meS) { ctx.font = '800 20px sans-serif'; ctx.fillStyle = snCol(g, me.id); ctx.fillText(`你是${snVal(g, me.id) === 1 ? '红' : '蓝'}队`, W / 2, H / 2 + 108); }
    }
    if ((left <= 0 || sn.forceEnd) && g.ph !== 'done') { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#ffe08a'; ctx.font = '900 34px sans-serif'; ctx.fillText(left <= 0 ? '时间到' : '格子占完了', W / 2, H / 2); }
  }

  GAMES.snake = {
    icon: '🐍', name: '贪吃蛇', sub: '吃到最长，或者生存到最后', how: '在屏幕上滑动转弯。两种玩法：吃豆变长（死了会复活，最长的赢）；或者生存（身体走过就变墙，撞到任何墙、自己的也算就出局；地图有石头，从边边出去会从对面出来；活到最后的赢）。', tags: ['动作', '合作'], color: '#3fae6b', min: 1, max: 12, chips: false, full: true,
    defaults: { mode: 'grow', teams: false, cut: false, dur: 120 },
    settings(V) {
      const o = gopt(V, 'snake');
      return `<label>玩法</label><div class="seg"><button class="${o.mode === 'grow' ? 'on' : ''}" data-opt="snake:mode:grow">🍡 吃到最长</button><button class="${o.mode === 'land' ? 'on' : ''}" data-opt="snake:mode:land">🧱 生存</button></div>
        ${o.mode === 'land' ? `<label>分队</label><div class="seg"><button class="${!o.teams ? 'on' : ''}" data-opt="snake:teams:false">各占各的</button><button class="${o.teams ? 'on' : ''}" data-opt="snake:teams:true">红蓝两队一起占</button></div>` : ''}
        <label>玩多久</label><div class="seg">${[90, 120, 180].map(d => `<button class="${o.dur === d ? 'on' : ''}" data-opt="snake:dur:${d}">${d} 秒</button>`).join('')}</div>`;
    },
    start(st, ids) {
      const o = gopt(st, 'snake'), n = ids.length, teams = o.mode === 'land' && !!o.teams && n > 1;
      return { seed: Math.floor(Math.random() * 1e9), ids: teams ? teamOrder(st, ids) : ids, mode: o.mode, teams, dur: o.dur, N: o.mode === 'land' ? Math.min(60, 24 + n * 3) : 32 + n * 2, food: 16 + n * 6, results: {}, ph: 'run' };
    },
    view(st) { return st.g; },
    stop: snStop,
    record(V) { const g = V.g, r = g.results && g.results[V.you]; if (r && g.ph === 'done') record('snake', g.mode === 'land' ? 'land' : 'len', r.v, { k: r.k }, `snake:${V.code}:${g.seed}`); },
    onMsg(m) {
      if (!sn || !S || !S.g) return;
      const g = S.g, now = performance.now();
      if (m.t === 'sn') {
        for (const [id, c, dir, al, best, dn, by] of m.s) { const r = sn.rem[id]; if (!r) continue; const old = r.cells[0];
          // 他死了几次（dn）：比我知道的多 = 「sd」那一条我没收到 → 现在补记（出局时间、谁撞的），只补一次
          if (dn != null) { if (r.dn == null) { r.dn = dn; if (dn > 0 && !al && g.mode === 'land' && sn.out[id] == null) sn.out[id] = now - sn.local; } else if (dn > r.dn) { r.dn = dn; snDeath(id, by || null); } } r.cells = SN.dec(c); r.dir = dir; r.alive = !!al; r.at = now; r.ph = old && r.cells[0] && Math.abs(old[0] - r.cells[0][0]) + Math.abs(old[1] - r.cells[0][1]) <= 2 ? old : r.cells[0]; r.pt = r.cells[r.cells.length - 1]; sn.best[id] = best; }
        for (const [i, k] of m.e || []) if (sn.foods[i] && sn.foods[i].k === k) snPlaceFood(g, i, k + 1);
        for (const k of m.d || []) sn.drops.delete(k);
        for (const [p, c] of m.c || []) { for (const i of c) sn.own[i] = p; sn.lastClaim = now; }
      }
      if (m.t === 'sd') { const r = sn.rem[m.id]; if (m.n != null && r) { if (m.n <= (r.dn || 0)) return; r.dn = m.n; } // 已经从位置消息知道了：不算第二次
        if (m.c) snDrops(SN.dec(m.c)); if (r) { r.alive = false; r.cells = []; } snDeath(m.id, m.by); }
      if (m.t === 'map' && role !== 'host') { SN.unrle(m.m, sn.own); sn.recent = sn.recent.filter(r => now - r.at < 2000); for (const r of sn.recent) for (const i of r.cells) sn.own[i] = r.p; }
    },
    render(V) {
      const g = V.g, res = g.results || {}, rank = snRank(g), done = g.ph === 'done', unit = g.mode === 'land' ? '%' : ' 节';
      const title = g.mode === 'land' && done ? (g.teams ? (g.winT ? (g.winT === 1 ? '🔴 红队' : '🔵 蓝队') + '活到最后' : '平手') : `🏆 ${esc(pname(rank[0]))} 活到最后`) : g.teams && g.score ? (g.score[0] === g.score[1] ? '平手' : (g.score[0] > g.score[1] ? '🔴 红队' : '🔵 蓝队') + '赢了') : g.mode === 'land' ? '🧱 格子最多' : '🐍 最长的蛇';
      const end = done ? `<div class="endcard"><h3>${title}</h3><div class="sub">${g.mode === 'land' ? '身体走过就是墙，活越久排越前' : g.teams ? `红 ${g.score[0]}%　蓝 ${g.score[1]}%` : '长到最长的人赢'}</div>
        ${rank.map((id, i) => { const r = res[id] || { v: 0, k: 0 }; return `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${g.teams ? '' : ['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="av sm" data-w="${id}" style="--c:${snCol(g, id)}">${esc(pname(id).slice(0, 1))}</span><span>${esc(pname(id))}</span><b>${g.mode === 'land' ? (r.t >= 1e9 ? '活到最后' : Math.round(r.t / 1000) + ' 秒出局') + ' · ' + r.v + '%' : g.teams ? '' : r.v + unit} <small>${r.k} 杀</small></b></div>`; }).join('')}
        <div style="flex:1"></div>
        ${role === 'host' ? `<button class="btn gold big" id="snAgain">再来一局</button><button class="btn" id="snLobby">回大厅换游戏</button>` : `<div class="wait">等房主开下一局</div>`}</div>` : '';
      return {
        html: `<div class="cv" id="sncv">${end}</div>`, bind() {
          const s = snSetup(V);
          const cv = $('#sncv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          on('snAgain', lobby.start); on('snLobby', lobby.toLobby);
          if (done && fx.once('sndone:' + s.key)) { if (rank[0] === V.you && g.ids.length > 1) { sfx.big(); fx.confetti(); } else sfx.win(); }
        },
      };
    },
  };

  // ═════════ 心有灵犀（合作）═════════
  // 每个人手上有几张 1–100 的数字牌。不准讲话，大家要从小到大把牌出完。
  // 有人出了牌，但别人手上还有更小的 → 扣一条命。
  function mindDeal(g) {
    const nums = shuffle(Array.from({ length: 100 }, (_, i) => i + 1));
    g.hands = {}; g.ids.forEach(id => (g.hands[id] = nums.splice(0, g.level).sort((a, b) => (g.down ? b - a : a - b))));
    g.pile = []; g.bad = null; g.vote = null; g.thrown = null; g.ph = 'play'; g.at = rNow();
  }
  function mindPlay(st, pid) {
    const g = st.g, h = g.hands[pid];
    if (g.ph !== 'play' || !h || !h.length) return false;
    const n = h.shift();
    g.pile.push({ n, by: pid }); g.at = rNow();
    const low = [];
    const early = c => (g.down ? c > n : c < n); // 倒过来模式：从大到小
    for (const id of g.ids) { const keep = []; for (const c of g.hands[id]) (early(c) ? low : keep).push(early(c) ? { id, n: c } : c); g.hands[id] = keep; }
    if (low.length) { g.lives -= 1; g.bad = { by: pid, n, low, k: (g.bad ? g.bad.k : 0) + 1 }; } else g.bad = g.bad ? { ...g.bad, old: true } : null;
    g.vote = null;
    mindCheck(st);
  }
  function mindCheck(st) { // 命用完 / 这关出完了
    const g = st.g;
    if (g.lives <= 0) { g.ph = 'over'; g.win = false; g.reached = g.level - 1; mindAward(st); }
    else if (g.ids.every(id => !g.hands[id].length)) {
      g.reached = g.level;
      if (g.level >= g.maxLevel) { g.ph = 'over'; g.win = true; mindAward(st); }
      else {
        g.ph = 'lvl'; g.bonus = '';
        if (g.level % 3 === 0 && g.lives < 5) { g.lives += 1; g.bonus += '奖励一条命 ❤️　'; }
        if (g.useStars && [2, 5, 8].includes(g.level) && g.stars < 3) { g.stars += 1; g.bonus += '奖励一支飞镖 ⭐　'; }
      }
    }
  }
  // ⭐ 飞镖：有人提议，全部人同意 → 每个人把手上最小（倒过来就是最大）的一张丢出来给大家看
  function mindStar(st) {
    const g = st.g; if (!g.vote || g.stars <= 0) return false;
    g.stars -= 1; g.thrown = [];
    for (const id of g.ids) if (g.hands[id].length) g.thrown.push({ id, n: g.hands[id].shift() });
    g.vote = null; g.starN = (g.starN || 0) + 1; g.at = rNow();
    mindCheck(st);
  }
  const mindVoters = g => g.ids.filter(id => !isBot(id) && g.hands[id].length);
  function mindAward(st) { const g = st.g; st.mindBest = Math.max(st.mindBest || 0, g.reached || 0); if (g.ids.length > 1 && (g.win || g.reached >= 3)) awardTeam(st, g.ids, g.win ? 3 : 1); }
  let mindT = 0;
  GAMES.mind = {
    icon: '🧠', name: '心有灵犀', sub: '全部人一队，不准讲话', how: '大家一起从小到大出牌。不准讲话、不准打暗号，只能靠感觉等。出错扣一条命。', tags: ['合作', '派对'], color: '#8a5cf0', min: 2, max: 12, chips: false, full: true,
    defaults: { order: 'up', stars: true },
    settings(V) {
      const o = gopt(V, 'mind');
      return `<label>顺序</label><div class="seg"><button class="${o.order !== 'down' ? 'on' : ''}" data-opt="mind:order:up">从小到大（原本的）</button><button class="${o.order === 'down' ? 'on' : ''}" data-opt="mind:order:down">倒过来：从大到小</button></div>
        <label>⭐ 飞镖</label><div class="seg"><button class="${o.stars ? 'on' : ''}" data-opt="mind:stars:true">有（卡住时全部人丢最小的一张）</button><button class="${!o.stars ? 'on' : ''}" data-opt="mind:stars:false">没有</button></div>
        ${V.mindBest ? `<p class="hint">这个房间的纪录：第 ${V.mindBest} 关</p>` : ''}`;
    },
    start(st, ids) {
      const o = gopt(st, 'mind'), n = ids.length, g = { ids, level: 1, maxLevel: Math.min(8, Math.floor(96 / n)), lives: clamp(n, 2, 5), down: o.order === 'down', useStars: o.stars !== false, stars: o.stars !== false ? 1 : 0, best0: st.mindBest || 0, t0: rNow() };
      st.g = g; mindDeal(g); return g;
    },
    view(st, pid) { const g = st.g; return { ...g, hands: Object.fromEntries(g.ids.map(id => [id, id === pid || g.ph === 'over' ? g.hands[id] : g.hands[id].length])) }; },
    stop() { clearInterval(mindT); mindT = 0; },
    record(V) { const g = V.g; if (g.ph === 'over' && g.ids.includes(V.you)) record('mind', 'level', g.reached, { win: !!g.win, n: g.ids.length }, `mind:${V.code}:${g.t0}`); },
    acts: {
      play() { save(st => mindPlay(st, me.id)); },
      next() { save(st => { const g = st.g; if (g.ph !== 'lvl') return false; g.level += 1; mindDeal(g); }); },
      star() { save(st => { const g = st.g; if (g.ph !== 'play' || g.stars <= 0 || g.vote || !g.hands[me.id] || !g.hands[me.id].length) return false; g.vote = { by: me.id, ok: { [me.id]: 1 } }; if (mindVoters(g).every(id => g.vote.ok[id])) mindStar(st); }); },
      agree() { save(st => { const g = st.g; if (g.ph !== 'play' || !g.vote) return false; g.vote.ok[me.id] = 1; if (mindVoters(g).every(id => g.vote.ok[id])) mindStar(st); }); },
      nope() { save(st => { const g = st.g; if (!g.vote) return false; g.vote = null; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, mine = Array.isArray(g.hands[V.you]) ? g.hands[V.you] : [], inGame = g.ids.includes(V.you);
      const top = g.pile.length ? g.pile[g.pile.length - 1] : null, K = `mind:${V.gid}:${g.level}`;
      const others = g.ids.filter(id => id !== V.you);
      const cnt = id => (Array.isArray(g.hands[id]) ? g.hands[id].length : g.hands[id]);
      const mates = others.map(id => `<div class="mate ${cnt(id) ? '' : 'empty'}">${avatar(id)}<span>${esc(pname(id))}</span><div class="mcards">${g.ph === 'over' && Array.isArray(g.hands[id]) ? g.hands[id].map(n => `<i class="nc sm">${n}</i>`).join('') : '<i class="nb"></i>'.repeat(cnt(id)) || '<em>出完了</em>'}</div></div>`).join('');
      const bad = g.bad && !g.bad.old ? `<div class="badbox" style="--eo:-${Math.round(fx.t(K + ':bad:' + g.bad.k))}ms"><b>${esc(pname(g.bad.by))} 出了 ${g.bad.n}，太早了！</b><span>${g.bad.low.map(l => `${esc(pname(l.id))} 还有 ${l.n}`).join('，')}。扣一条命。</span></div>` : '';
      let mid;
      if (g.ph === 'over') mid = `<div class="mind-over"><h3>${g.win ? '🎉 全部过关！' : '💔 命用完了'}</h3><p>你们一起过了 ${g.reached} 关${g.win ? '，太有默契了' : `（一共 ${g.maxLevel} 关）`}</p>${g.reached > (g.best0 || 0) ? '<p class="rec">🏆 打破房间纪录！</p>' : g.best0 ? `<p class="hint">房间纪录：第 ${g.best0} 关</p>` : ''}</div>`;
      else if (g.ph === 'lvl') mid = `<div class="mind-over"><h3>第 ${g.level} 关 过了！</h3><p>${g.bonus || ''}下一关每人 ${g.level + 1} 张牌</p></div>`;
      else mid = `<div class="pile">${top ? `<div class="nc big" style="--eo:-${Math.round(fx.t(K + ':p:' + g.pile.length))}ms">${top.n}</div><span>${esc(pname(top.by))} 出的</span>` : `<div class="nc big ghost">${g.down ? '100' : '0'}</div><span>还没有人出牌。${g.down ? '最大' : '最小'}的人先出</span>`}
          <div class="hist">${g.pile.slice(-7, -1).map(p => `<i class="nc sm">${p.n}</i>`).join('')}</div></div>`;
      let bar;
      if (g.ph === 'play') {
        bar = inGame ? (mine.length ? `<button class="btn gold big" id="mPlay">出 ${mine[0]}</button>` : `<div class="wait">你的牌出完了，看队友的</div>`) : `<div class="wait">这局你在旁边看</div>`;
        if (g.vote && inGame && mine.length && !g.vote.ok[V.you]) bar = `<div class="row2"><button class="btn gold big" id="mAgree">⭐ 同意丢</button><button class="btn big" id="mNope">不要</button></div>`;
        else if (g.vote && g.vote.ok[V.you]) bar += `<button class="link" id="mNope">取消飞镖</button>`;
        else if (inGame && mine.length && g.stars > 0) bar += `<button class="link" id="mStar">⭐ 卡住了？提议用飞镖（剩 ${g.stars} 支）</button>`;
      }
      else if (g.ph === 'lvl') bar = `<button class="btn gold big" id="mNext">下一关</button>`;
      else bar = role === 'host' ? `<div class="row2"><button class="btn gold big" id="mAgain">再来一次</button><button class="btn big" id="mdLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      const html = `<div class="smain mind">
          <div class="mind-h"><b>第 ${g.level} 关</b><span>共 ${g.maxLevel} 关</span><span class="lives">${'❤️'.repeat(Math.max(0, g.lives))}${'🖤'.repeat(Math.max(0, clamp(g.ids.length, 2, 5) - g.lives))}</span>${g.useStars ? `<span class="stars">${'⭐'.repeat(g.stars || 0) || '<i>没有飞镖</i>'}</span>` : ''}</div>
          ${g.down ? '<div class="mind-mode">倒过来模式：从大到小出！</div>' : ''}
          <div class="mates">${mates}</div>
          <div class="mind-mid">${mid}${bad}${g.thrown && g.ph === 'play' && !g.pile.slice(-1).some(p => p.at > 0) ? `<div class="thrown" style="--eo:-${Math.round(fx.t(K + ':st:' + g.starN))}ms"><b>⭐ 飞镖！大家丢出：</b>${g.thrown.map(t => `<span>${esc(pname(t.id))} <i class="nc sm">${t.n}</i></span>`).join('')}</div>` : ''}
            ${g.vote ? `<div class="votebox"><b>⭐ ${esc(pname(g.vote.by))} 想用飞镖</b><span>全部人同意 → 每个人丢掉${g.down ? '最大' : '最小'}的一张（大家看得到）</span><em>${mindVoters(g).map(id => (g.vote.ok[id] ? '✓' : '…') + esc(pname(id))).join('　')}</em></div>` : ''}</div>
          <div class="mind-rule">不准讲话，不准打暗号。觉得轮到自己${g.down ? '最大' : '最小'}就出。</div>
          <div class="myn">${mine.map((n, i) => `<button class="nc ${i === 0 && g.ph === 'play' ? 'next' : ''}" ${i === 0 ? 'id="mCard"' : ''}>${n}</button>`).join('')}</div>
        </div><div class="bar">${bar}</div>`;
      return {
        html, bind() {
          const play = () => { sfx.card(); A.play(); };
          on('mPlay', play); on('mCard', () => g.ph === 'play' && play()); on('mNext', A.next); on('mStar', () => { sfx.pop(); A.star(); }); on('mAgree', () => { sfx.ok(); A.agree(); }); on('mNope', A.nope); on('mAgain', lobby.start); on('mdLobby', lobby.toLobby);
          if (g.pile.length && fx.once(K + ':ps:' + g.pile.length) && top.by !== V.you) sfx.card();
          if (g.vote && fx.once(K + ':v:' + g.vote.by + (g.starN || 0))) { sfx.drum(); fx.vib(40); }
          if (g.starN && fx.once(K + ':star:' + g.starN)) { sfx.whoosh(); fx.flash('rgba(246,226,168,.35)'); }
          if (g.bad && !g.bad.old && fx.once(K + ':bs:' + g.bad.k)) { sfx.err(); fx.shake(); fx.flash(); }
          if (g.ph === 'lvl' && fx.once(K + ':lvl')) sfx.win();
          if (g.ph === 'over' && fx.once(K + ':over')) { if (g.win) { sfx.big(); fx.confetti(); } else sfx.lose(); }
          // 电脑队友：数字越小出得越快（房主的手机帮它们出）
          if (role === 'host' && !mindT) mindT = setInterval(() => {
            const s = S && S.phase === 'play' && S.game === 'mind' && S.g; if (!s || s.ph !== 'play') return;
            if (s.vote) return;
            const topN = s.pile.length ? s.pile[s.pile.length - 1].n : s.down ? 101 : 0, gap = c => (s.down ? topN - c : c - topN);
            let best = null; for (const id of s.ids) if (isBot(id) && s.hands[id].length && (!best || gap(s.hands[id][0]) < gap(s.hands[best][0]))) best = id;
            if (best && rNow() - s.at > 900 + gap(s.hands[best][0]) * 260) save(st => mindPlay(st, best));
          }, 500);
        },
      };
    },
  };

  // ═════════ 谁是卧底 ═════════
  // 大部分人拿到同一个词（平民），卧底拿到很像的另一个词。轮流形容，然后投票抓卧底。
  const SPY_WORDS = [['椰浆饭', '鸡饭'], ['肉骨茶', '药材鸡汤'], ['拉茶', '奶茶'], ['榴莲', '菠萝蜜'], ['Grab', 'Foodpanda'], ['TNG', 'GrabPay'], ['云顶', '金马仑'], ['槟城', '马六甲'], ['炒粿条', '福建面'], ['沙爹', '烧烤'], ['咖喱面', '叻沙'], ['Milo', '阿华田'], ['亚航', '马航'], ['双子塔', 'KL Tower'], ['农历新年', '中秋节'], ['红包', '礼物'], ['麻将', '扑克牌'], ['羽球', '乒乓'], ['Shopee', 'Lazada'], ['抖音', '小红书'], ['WhatsApp', '微信'], ['Netflix', 'YouTube'], ['苹果手机', '三星手机'], ['老板', '经理'], ['男朋友', '老公'], ['女朋友', '老婆'], ['牙医', '医生'], ['警察', '保安'], ['厕所', '冲凉房'], ['冷气', '风扇'], ['摩托', '脚车'], ['巴士', 'LRT'], ['戏院', 'KTV'], ['火锅', '烧烤'], ['寿司', '饭团'], ['珍珠奶茶', '咖啡'], ['披萨', '汉堡'], ['薯条', '薯片'], ['西瓜', '哈密瓜'], ['蚊子', '苍蝇'], ['猫', '老虎'], ['结婚', '订婚'], ['加班', '开会'], ['发薪日', '花红'], ['健身房', '瑜伽课'], ['刷牙', '洗脸'], ['眼镜', '隐形眼镜'], ['雨伞', '雨衣'], ['Mamak', 'Kopitiam'], ['夜市', '巴刹'], ['游泳', '潜水'], ['钢琴', '吉他'], ['牙刷', '梳子'], ['枕头', '抱枕'], ['拖鞋', '人字拖'], ['泡面', '米粉'], ['生日', '周年纪念'], ['驾照', '护照'], ['银行', 'ATM'], ['充电宝', '充电器']];
  const spyRole = r => ({ c: '平民', s: '卧底', b: '白板' }[r]);
  function spyCheck(st) { // 卧底全部出局 → 平民赢；卧底人数 ≥ 平民 → 卧底赢
    const g = st.g, live = g.ids.filter(id => g.alive[id]);
    const bad = live.filter(id => g.roles[id] !== 'c').length, good = live.length - bad;
    if (bad === 0) g.winner = 'c'; else if (bad >= good) g.winner = 's'; else return false;
    g.ph = 'over';
    if (g.ids.length > 1) awardTeam(st, g.ids.filter(id => (g.roles[id] === 'c') === (g.winner === 'c')));
    return true;
  }
  function spyTally(st) {
    const g = st.g, cnt = {};
    Object.values(g.votes).forEach(t => (cnt[t] = (cnt[t] || 0) + 1));
    const max = Math.max(...Object.values(cnt)), top = Object.keys(cnt).filter(k => cnt[k] === max);
    g.tally = cnt;
    if (top.length > 1) { g.lastOut = { tie: top }; g.ph = 'out'; return; }
    g.alive[top[0]] = false; g.lastOut = { id: top[0], role: g.roles[top[0]] };
    if (!spyCheck(st)) g.ph = 'out';
  }
  GAMES.spy = {
    icon: '🕵️', name: '谁是卧底', sub: '形容你的词，抓出卧底', how: '每个人拿一个词，卧底的词不一样。轮流用一句话形容，不能直接讲出来。然后投票。', tags: ['派对'], color: '#d98a2b', min: 3, max: 12, chips: false,
    defaults: { blank: false },
    settings(V) { const o = gopt(V, 'spy'); return `<label>加一个白板（没有词，要装懂）</label><div class="seg"><button class="${!o.blank ? 'on' : ''}" data-opt="spy:blank:false">不要</button><button class="${o.blank ? 'on' : ''}" data-opt="spy:blank:true">要（6 人以上）</button></div>`; },
    start(st, ids) {
      const n = ids.length, o = gopt(st, 'spy');
      const pair = SPY_WORDS[kt.fresh(st, 'spy', SPY_WORDS.length)[0]], flip = Math.random() < 0.5;
      const nSpy = n <= 5 ? 1 : n <= 8 ? 2 : 3, order = shuffle(ids), roles = {};
      order.forEach((id, i) => (roles[id] = i < nSpy ? 's' : o.blank && n >= 6 && i === nSpy ? 'b' : 'c'));
      return { ids, words: flip ? [pair[1], pair[0]] : pair, roles, alive: Object.fromEntries(ids.map(id => [id, true])), round: 1, order: shuffle(ids), ph: 'word', votes: {}, lastOut: null, t0: rNow(), nSpy };
    },
    view(st, pid) {
      const g = st.g, over = g.ph === 'over';
      const r = g.roles[pid];
      return { ...g, roles: over ? g.roles : {}, words: over ? g.words : null, myWord: r === 'c' ? g.words[0] : r === 's' ? g.words[1] : r === 'b' ? '' : null, myRole: over ? r : r === 'b' ? 'b' : null, votes: g.ph === 'vote' ? Object.fromEntries(Object.keys(g.votes).map(k => [k, k === pid ? g.votes[k] : 'x'])) : g.votes };
    },
    record(V) { const g = V.g; if (g.ph === 'over' && g.roles[V.you]) record('spy', (g.roles[V.you] === 'c') === (g.winner === 'c') ? 'win' : 'lose', 1, { role: g.roles[V.you] }, `spy:${V.code}:${g.t0}`); },
    acts: {
      begin() { save(st => { if (st.g.ph !== 'word') return false; st.g.ph = 'talk'; }); },
      toVote() { save(st => { const g = st.g; if (g.ph !== 'talk') return false; g.ph = 'vote'; g.votes = {}; const live = g.ids.filter(id => g.alive[id]); live.forEach(id => { if (isBot(id)) { const o = live.filter(x => x !== id); g.votes[id] = o[Math.floor(Math.random() * o.length)]; } }); if (live.every(id => g.votes[id])) spyTally(st); }); },
      vote(t) { save(st => { const g = st.g; if (g.ph !== 'vote' || !g.alive[me.id] || !g.alive[t] || t === me.id) return false; g.votes[me.id] = t; if (g.ids.filter(id => g.alive[id]).every(id => g.votes[id])) spyTally(st); }); },
      force() { save(st => { const g = st.g; if (g.ph !== 'vote' || !Object.keys(g.votes).length) return false; spyTally(st); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'out') return false; g.round += 1; g.ph = 'talk'; g.votes = {}; const live = g.order.filter(id => g.alive[id]); g.order = [...live.slice(1), live[0], ...g.order.filter(id => !g.alive[id])]; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', inGame = g.ids.includes(V.you), alive = inGame && g.alive[V.you];
      const live = g.ids.filter(id => g.alive[id]), K = `spy:${V.gid}:${g.round}:${g.ph}`;
      if (fx.once('spy:init:' + V.gid)) ui.showWord = false;
      const card = inGame ? `<div class="rolecard ${ui.showWord ? 'show good' : ''}" id="wordCard">${ui.showWord ? (g.myWord ? `<span>你的词</span><b>${esc(g.myWord)}</b><p>你不知道自己是平民还是卧底。听别人怎么形容。</p>` : `<span>你是白板</span><b>没有词</b><p>听别人讲什么，装成你也知道。</p>`) : `<b>你的词</b><span>按一下看，再按一下盖起来。不要给别人看到</span>`}</div>` : `<p class="hint center">这局你在旁边看</p>`;
      const grid = (pick, tag) => `<div class="pgrid">${g.order.map(id => `<button class="pcell ${g.alive[id] || g.ph === 'over' ? '' : 'dead'} ${pick && pick(id) ? 'can' : ''} ${g.votes[V.you] === id ? 'chosen' : ''}" data-v="${esc(id)}">${avatar(id, 'lg')}<span>${esc(pname(id))}${id === V.you ? '（你）' : ''}</span>${tag ? tag(id) : ''}</button>`).join('')}</div>`;
      let body = '', bar = '';
      if (g.ph === 'word') {
        body = `<div class="spy-t">偷偷看你的词</div>${card}<p class="hint center">${g.ids.length} 个人里有 ${g.nSpy} 个卧底。</p>`;
        bar = isHost ? `<button class="btn gold big" id="sBegin">大家看好了，开始</button>` : `<div class="wait">看好你的词，等房主开始</div>`;
      } else if (g.ph === 'talk') {
        body = `<div class="spy-t">第 ${g.round} 轮：照顺序，每人用一句话形容</div><p class="hint center">不能直接讲出那个词，也不能讲别人讲过的。</p>
          <div class="order">${g.order.filter(id => g.alive[id]).map((id, i) => `<div class="oline">${i + 1}${avatar(id, 'sm')}<span>${esc(pname(id))}</span></div>`).join('')}</div>${card}`;
        bar = isHost ? `<button class="btn gold big" id="sVote">都讲完了，投票</button>` : `<div class="wait">讲完之后，房主会开始投票</div>`;
      } else if (g.ph === 'vote') {
        const done = live.filter(id => g.votes[id]).length;
        body = `<div class="spy-t">谁是卧底？点一个人投他</div>${grid(id => alive && g.alive[id] && id !== V.you, id => (g.votes[id] ? '<i class="vt">投了</i>' : ''))}<p class="hint center">${done} / ${live.length} 人投了${alive ? '' : '。你已经出局，不能投'}</p>`;
        bar = alive && !g.votes[V.you] ? `<div class="wait">点上面的人投票</div>` : `<div class="wait">等其他人投票</div>`;
        if (isHost && done > 0) bar += `<button class="link" id="sForce">不等了，直接算票</button>`;
      } else if (g.ph === 'out') {
        const o = g.lastOut;
        body = `<div class="spy-t">${o.tie ? '平票，没有人出局' : `${esc(pname(o.id))} 出局了`}</div>
          ${o.tie ? `<p class="hint center">${o.tie.map(pname).map(esc).join('、')} 同票。再讲一轮。</p>` : `<div class="outbox ${o.role === 'c' ? 'good' : 'evil'}">${avatar(o.id, 'lg')}<b>他是${spyRole(o.role)}</b><span>${o.role === 'c' ? '抓错人了，卧底还在' : '抓到一个！还有卧底'}</span></div>`}
          ${grid(null, id => (g.tally && g.tally[id] ? `<i class="vt">${g.tally[id]} 票</i>` : ''))}`;
        bar = isHost ? `<button class="btn gold big" id="sNext">下一轮</button>` : `<div class="wait">等房主开下一轮</div>`;
      } else {
        const won = inGame && (g.roles[V.you] === 'c') === (g.winner === 'c');
        body = `<div class="spy-t big">${g.winner === 'c' ? '🎉 平民赢了' : '🕵️ 卧底赢了'}</div><p class="hint center">平民的词：<b>${esc(g.words[0])}</b>　卧底的词：<b>${esc(g.words[1])}</b></p>
          ${grid(null, id => `<i class="vt ${g.roles[id] === 'c' ? '' : 'evil'}">${spyRole(g.roles[id])}</i>`)}${inGame ? `<p class="hint center">${won ? '你赢了' : '你输了'}</p>` : ''}`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="sAgain">再来一局</button><button class="btn big" id="sLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      }
      return {
        html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          on('wordCard', () => { ui.showWord = !ui.showWord; sfx.flip(); render(); });
          on('sBegin', A.begin); on('sVote', A.toVote); on('sForce', A.force); on('sNext', A.next); on('sAgain', lobby.start); on('sLobby', lobby.toLobby);
          if (g.ph === 'vote' && alive) $$('.pcell.can').forEach(el => (el.onclick = () => { sfx.tap(); A.vote(el.dataset.v); }));
          if (fx.once(K)) { if (g.ph === 'out') (g.lastOut.tie ? sfx.err() : g.lastOut.role === 'c' ? sfx.lose() : sfx.win()); if (g.ph === 'vote') sfx.drum(); if (g.ph === 'over') { const won = inGame && (g.roles[V.you] === 'c') === (g.winner === 'c'); if (won) { sfx.big(); fx.confetti(); } else sfx.lose(); } }
        },
      };
    },
  };

  // ═════════ 派对小游戏（5 个小比赛连着玩）═════════
  // 每个小游戏都在自己手机上计时，所以网络慢也公平。玩完交成绩，照名次拿分。
  const MINI = {
    react: { icon: '⚡', name: '反应王', how: '屏幕一变绿就点。太早点算犯规。', low: true, fmt: v => (v >= 9000 ? '犯规' : Math.round(v) + ' 毫秒'), bot: () => 230 + Math.random() * 260, worst: 9999 },
    tap: { icon: '👆', name: '手速王', how: '6 秒内点越多下越好。', fmt: v => v + ' 下', bot: () => 24 + Math.floor(Math.random() * 30), worst: 0 },
    timer: { icon: '⏱', name: '读秒', how: '心里数到 7.00 秒就按停。时间跑一下会藏起来。', low: true, fmt: v => '差 ' + (+v).toFixed(2) + ' 秒', bot: () => Math.random() * 1.6, worst: 9 },
    mole: { icon: '🐹', name: '打地鼠', how: '10 秒内打越多越好。', fmt: v => v + ' 只', bot: () => 7 + Math.floor(Math.random() * 10), worst: 0 },
    memory: { icon: '🔢', name: '记数字', how: '给你看 3 秒，然后照着打出来。', fmt: v => '对 ' + Math.floor(v) + ' 个', bot: () => Math.floor(3 + Math.random() * 5) + Math.random() * 0.1, worst: 0 },
  };
  const MINI_PTS = [10, 7, 5, 4, 3, 2, 1, 1, 1, 1, 1, 1];
  function miniScore(st, force) {
    const g = st.g, M = MINI[g.seq[g.idx]];
    if (g.ph !== 'play') return false;
    if (!force && !g.ids.filter(id => !isBot(id)).every(id => g.res[id] != null)) return;
    g.ids.forEach(id => { if (g.res[id] == null) g.res[id] = isBot(id) ? M.bot() : M.worst; });
    const order = g.ids.slice().sort((a, b) => (M.low ? g.res[a] - g.res[b] : g.res[b] - g.res[a]));
    g.last = order.map((id, i) => ({ id, v: g.res[id], p: MINI_PTS[i] || 1 }));
    g.last.forEach(x => (g.pts[x.id] = (g.pts[x.id] || 0) + x.p));
    g.ph = 'score';
  }
  const miniRank = g => g.ids.slice().sort((a, b) => (g.pts[b] || 0) - (g.pts[a] || 0));

  let mg = null;
  let mgLive = { key: '', n: {} }; // 每个人玩到哪里（大家互相看得到）
  const mgProg = () => { const d = mg.d; return mg.type === 'tap' || mg.type === 'mole' ? d.n || 0 : mg.type === 'memory' ? (d.inp || '').length : 0; };
  function mgRvText(g, type, id) {
    const M = MINI[type];
    if (g.res[id] != null) return M.fmt(g.res[id]);
    const n = id === me.id && mg && mg.ph === 'play' ? mgProg() : mgLive.n[id];
    if (type === 'tap') return (n || 0) + ' 下';
    if (type === 'mole') return (n || 0) + ' 只';
    if (type === 'memory') return n ? '打了 ' + n + ' 个' : '在记…';
    return type === 'react' ? '等…' : '在数…';
  }
  function mgShare(now) { // 每 0.35 秒告诉大家我点到几下了；房主顺便帮电脑报
    if (!S || !S.g || now - (mg.sent || 0) < 350) return;
    const out = {}, d = mg.d, el = now - (mg.t0 || now);
    const put = (id, v) => { if (mgLive.n[id] !== v) out[id] = mgLive.n[id] = v; };
    if (mg.ph === 'play') put(me.id, mgProg());
    if (role === 'host' && mg.bot) for (const [id, T] of Object.entries(mg.bot)) put(id, mg.type === 'tap' ? Math.floor(T * clamp(el / 6000, 0, 1)) : mg.type === 'mole' ? Math.floor(T * clamp(el / 10000, 0, 1)) : mg.type === 'memory' ? Math.floor(clamp((el - 3500) / 700, 0, 7)) : 0);
    if (Object.keys(out).length) { mg.sent = now; bcast({ t: 'mp', k: mg.key, n: out }); }
  }
  function mgRivals() { // 把下面那排人的字更新一下
    const g = S && S.game === 'mini' && S.g; if (!g || g.ph !== 'play') return;
    const type = g.seq[g.idx]; const cur = id => (id === me.id && mg && mg.ph === 'play' ? mgProg() : mgLive.n[id] || 0); let top = 0; for (const id of g.ids) top = Math.max(top, cur(id));
    document.querySelectorAll('[data-rv]').forEach(e => { const id = e.dataset.rv, t = mgRvText(g, type, id), i = e.lastChild; if (i.textContent !== t) { i.textContent = t; if (g.res[id] == null) e.firstChild.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 150 }); } e.classList.toggle('lead', (type === 'tap' || type === 'mole') && top > 0 && cur(id) === top && g.res[id] == null); });
  }
  function mgStop() { if (mg) { clearInterval(mg.iv); mg = null; } }
  function mgFinish(val) {
    if (!mg || mg.ph === 'done') return;
    mg.ph = 'done'; mg.val = val; sfx.ok(); mgPaint();
    const key = mg.key;
    const bots = role === 'host' && mg.bot ? { ...mg.bot } : {};
    saveSure(st => { const g = st.g; if (st.game !== 'mini' || g.ph !== 'play' || `${st.gid}:${g.idx}` !== key || g.res[me.id] != null) return false; g.res[me.id] = val; for (const [id, v] of Object.entries(bots)) if (g.res[id] == null && g.ids.includes(id)) g.res[id] = v; miniScore(st); });
  }
  function mgTick() {
    if (!mg) return;
    const now = performance.now(), d = mg.d, box = document.querySelector('#mgbox');
    mgRivals();
    if (mg.ph === 'play' || mg.ph === 'done') mgShare(now);
    if (mg.ph === 'intro') {
      const c = Math.ceil((mg.at - now) / 1000);
      if (c !== mg.c) { mg.c = c; if (c > 0) sfx.tick(); const e = document.querySelector('#mgcd'); if (e) e.textContent = Math.max(1, c); }
      if (now >= mg.at) {
        mg.ph = 'play'; mg.t0 = now; sfx.go();
        if (mg.type === 'react') d.go = now + 1400 + Math.random() * 3200;
        if (mg.type === 'tap') { d.end = now + 6000; d.n = 0; }
        if (mg.type === 'timer') d.t0 = now;
        if (mg.type === 'mole') { d.end = now + 10000; d.n = 0; d.cell = -1; d.next = now + 300; }
        if (mg.type === 'memory') { d.num = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join(''); d.hide = now + 3000; d.inp = ''; }
        mgPaint();
      }
      return;
    }
    if (mg.ph !== 'play') return;
    const set = (sel, txt) => { const e = box && box.querySelector(sel); if (e) e.textContent = txt; };
    if (mg.type === 'react') {
      if (!d.green && now >= d.go) { d.green = true; d.t0 = now; sfx.go(); mgPaint(); }
      if (d.green && now - d.t0 > 3000) mgFinish(3000);
    } else if (mg.type === 'tap') {
      set('#mgt', Math.max(0, (d.end - now) / 1000).toFixed(1));
      if (now >= d.end) mgFinish(d.n);
    } else if (mg.type === 'timer') {
      const el = (now - d.t0) / 1000;
      set('#mgt', el < 2.5 ? el.toFixed(2) : '?.??');
      if (el > 14) mgFinish(7);
    } else if (mg.type === 'mole') {
      set('#mgt', Math.max(0, (d.end - now) / 1000).toFixed(1));
      if (now >= d.next) { let c; do c = Math.floor(Math.random() * 12); while (c === d.cell); d.cell = c; const left = (d.end - now) / 10000; d.next = now + 420 + left * 330; mgPaint(); }
      if (now >= d.end) mgFinish(d.n);
    } else if (mg.type === 'memory') {
      if (!d.typing && now >= d.hide) { d.typing = true; d.t0 = now; mgPaint(); }
      if (d.typing && now - d.t0 > 20000) mgFinish(mgMemScore());
    }
  }
  function mgMemScore() { const d = mg.d; let ok = 0; for (let i = 0; i < d.num.length; i++) if (d.inp[i] === d.num[i]) ok++; return ok + clamp((20 - (performance.now() - d.t0) / 1000) / 100, 0, 0.2); }
  function mgPaint() {
    const box = document.querySelector('#mgbox'); if (!box || !mg) return;
    const M = MINI[mg.type], d = mg.d;
    if (mg.ph === 'intro') { box.className = 'mg'; box.innerHTML = `<div class="mg-i">${M.icon}</div><h3>${M.name}</h3><p>${M.how}</p><div class="mg-cd" id="mgcd">${Math.max(1, Math.ceil((mg.at - performance.now()) / 1000))}</div>`; return; }
    if (mg.ph === 'done') { box.className = 'mg done'; box.innerHTML = `<div class="mg-i">${M.icon}</div><h3>你的成绩</h3><div class="mg-val">${M.fmt(mg.val)}</div><p>等其他人玩完</p>`; return; }
    if (mg.type === 'react') {
      box.className = 'mg react nohold ' + (d.green ? 'green' : 'red');
      box.innerHTML = `<h3>${d.green ? '点！' : '等绿色…'}</h3>`;
      box.onpointerdown = e => { e.preventDefault(); if (mg.ph !== 'play') return; if (!d.green) { sfx.err(); fx.shake('#mgbox'); mgFinish(9999); } else mgFinish(performance.now() - d.t0); };
    } else if (mg.type === 'tap') {
      box.className = 'mg tapg nohold';
      box.innerHTML = `<div class="mg-t">剩 <b id="mgt">6.0</b> 秒</div><div class="mg-big" id="mgn">${d.n}</div><p>狂点这里</p>`;
      box.onpointerdown = e => { e.preventDefault(); if (mg.ph !== 'play') return; d.n++; const n = box.querySelector('#mgn'); if (n) { n.textContent = d.n; n.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 90 }); } sfx.tap(); };
    } else if (mg.type === 'timer') {
      box.className = 'mg timer nohold';
      box.innerHTML = `<p>数到 7.00 秒就按</p><div class="mg-big" id="mgt">0.00</div><button class="btn gold big" id="mgstop">停！</button>`;
      box.onpointerdown = null;
      box.querySelector('#mgstop').onpointerdown = e => { e.preventDefault(); if (mg.ph === 'play') mgFinish(Math.abs((performance.now() - d.t0) / 1000 - 7)); };
    } else if (mg.type === 'mole') {
      box.className = 'mg mole nohold';
      box.innerHTML = `<div class="mg-t">剩 <b id="mgt">10.0</b> 秒　打到 <b>${d.n}</b> 只</div><div class="holes">${Array.from({ length: 12 }, (_, i) => `<button class="hole ${i === d.cell ? 'up' : ''}" data-h="${i}">${i === d.cell ? '🐹' : ''}</button>`).join('')}</div>`;
      box.onpointerdown = e => { const h = e.target.closest('[data-h]'); if (!h || mg.ph !== 'play') return; e.preventDefault(); if (+h.dataset.h === d.cell) { d.n++; d.cell = -1; d.next = Math.min(d.next, performance.now() + 180); sfx.pop(); fx.vib(15); mgPaint(); } };
    } else if (mg.type === 'memory') {
      box.className = 'mg memory';
      if (!d.typing) { box.innerHTML = `<p>记住这串数字</p><div class="mg-num">${d.num}</div>`; box.onpointerdown = null; return; }
      box.innerHTML = `<p>照着打出来</p><div class="mg-num inp">${d.inp.padEnd(7, '·')}</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>`;
      box.onpointerdown = e => {
        const b = e.target.closest('[data-k]'); if (!b || mg.ph !== 'play') return; e.preventDefault();
        const k = b.dataset.k; sfx.tap();
        if (k === '⌫') d.inp = d.inp.slice(0, -1); else if (k === '✓') return mgFinish(mgMemScore()); else if (d.inp.length < 7) d.inp += k;
        if (d.inp.length === 7) return mgFinish(mgMemScore());
        mgPaint();
      };
    }
  }

  GAMES.mini = {
    icon: '🎪', name: '派对小游戏', sub: '5 个小比赛连着玩', how: '反应、手速、读秒、打地鼠、记数字。每个小游戏照名次拿分，最后看总分。', tags: ['派对'], color: '#e0569b', min: 1, max: 12, chips: false, full: true,
    start(st, ids) { return { ids, seq: shuffle(Object.keys(MINI)), idx: 0, ph: 'play', res: {}, pts: {}, last: null, t0: Date.now() }; },
    view(st) { return st.g; },
    stop: mgStop,
    onMsg(m) { if (m.t === 'mp' && S && S.g && m.k === mgLive.key) for (const [id, v] of Object.entries(m.n)) if (id !== me.id) mgLive.n[id] = v; },
    record(V) { const g = V.g; if (g.ph === 'over' && g.ids.includes(V.you)) record('mini', miniRank(g)[0] === V.you && g.ids.length > 1 ? 'win' : 'play', g.pts[V.you] || 0, {}, `mini:${V.code}:${g.t0}`); },
    acts: {
      force() { save(st => miniScore(st, true)); },
      next() { save(st => { const g = st.g; if (g.ph !== 'score') return false; if (g.idx >= g.seq.length - 1) { g.ph = 'over'; if (g.ids.length > 1) award(st, miniRank(g)); } else { g.idx += 1; g.res = {}; g.ph = 'play'; } }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', type = g.seq[g.idx], M = MINI[type], inGame = g.ids.includes(V.you);
      const key = `${V.gid}:${g.idx}`;
      if (mgLive.key !== key || mgLive.c !== V.code) mgLive = { key, c: V.code, n: {} }; // 每间房的局号都从 1 开始
      const head = `<div class="mini-h"><b>${M.icon} ${M.name}</b><span>第 ${g.idx + 1} / ${g.seq.length} 个</span></div>`;
      let main, bar;
      if (g.ph === 'play') {
        const doneN = g.ids.filter(id => !isBot(id) && g.res[id] != null).length, humans = g.ids.filter(id => !isBot(id)).length;
        main = `${inGame ? `<div class="mg" id="mgbox"></div>` : `<div class="mg"><p>这局你在旁边看</p></div>`}<div class="rivals">${g.ids.map(id => `<span class="rv ${g.res[id] != null ? 'ok' : ''} ${id === V.you ? 'me' : ''}" data-rv="${esc(id)}">${avatar(id, 'sm')}<small>${esc(pname(id))}</small><i>${esc(mgRvText(g, type, id))}</i></span>`).join('')}</div>`;
        bar = `<div class="wait">${doneN} / ${humans} 个人玩完了</div>${isHost && doneN > 0 && doneN < humans ? `<button class="link" id="miForce">不等了，直接算分</button>` : ''}`;
      } else if (g.ph === 'score') {
        main = `<div class="mini-list">${g.last.map((x, i) => `<div class="erow ${x.id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(x.id, 'sm')}<span>${esc(pname(x.id))}<small>${M.fmt(x.v)}</small></span><b>+${x.p} <small>共 ${g.pts[x.id]}</small></b></div>`).join('')}</div>`;
        bar = isHost ? `<button class="btn gold big" id="miNext">${g.idx >= g.seq.length - 1 ? '看总成绩' : '下一个小游戏'}</button>` : `<div class="wait">等房主按下一个</div>`;
      } else {
        const rank = miniRank(g);
        main = `<div class="mini-list"><h3 class="podium">🏆 ${esc(pname(rank[0]))} 赢了</h3>${rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.pts[id] || 0} 分</b></div>`).join('')}</div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="miAgain">再来一轮</button><button class="btn big" id="miLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      }
      return {
        html: `<div class="smain mini">${g.ph === 'over' ? '' : head}${main}</div><div class="bar">${bar}</div>`,
        bind() {
          on('miForce', A.force); on('miNext', A.next); on('miAgain', lobby.start); on('miLobby', lobby.toLobby);
          if (g.ph === 'play' && inGame) {
            if (g.res[V.you] != null && (!mg || mg.key !== key)) { mgStop(); mg = { key, type, ph: 'done', val: g.res[V.you], d: {}, iv: 0 }; } // 重新整理页面：已经交过成绩
            else if (!mg || mg.key !== key) { mgStop(); mg = { key, type, ph: 'intro', at: performance.now() + 3200, val: null, d: {}, c: 9, bot: isHost ? Object.fromEntries(g.ids.filter(isBot).map(id => [id, M.bot()])) : null }; mg.iv = setInterval(mgTick, 40); }
            mgPaint();
          } else { mgStop(); if (g.ph === 'play' && !mgLive.iv) { const k = key; mgLive.iv = setInterval(() => { if (mgLive.key !== k || !S || S.game !== 'mini' || S.g.ph !== 'play') { clearInterval(mgLive.iv); mgLive.iv = 0; } else mgRivals(); }, 300); } } // 在旁边看的人也看得到大家的进度
          if (g.ph === 'score' && fx.once('mi:' + key + ':s')) { const i = g.last.findIndex(x => x.id === V.you); if (i === 0 && g.ids.length > 1) { sfx.win(); fx.confetti(40); } else sfx.pop(); }
          if (g.ph === 'over' && fx.once('mi:' + V.gid + ':o')) { if (miniRank(g)[0] === V.you && g.ids.length > 1) { sfx.big(); fx.confetti(); } else sfx.win(); }
        },
      };
    },
  };

  // ═════════ 拔河（红蓝两队）═════════
  // 全队一起狂点。每个人的手机数自己点了几下，每 0.3 秒告诉大家一次。
  let tg = null;
  function tgStop() { if (tg) { clearInterval(tg.iv); tg = null; } }
  const tgTeam = (g, id) => g.ids.indexOf(id) % 2;
  const TG_WIN = 20; // 平均每人领先 20 下就赢
  function tgPos(g, n) {
    const t = [0, 1].map(k => { const m = g.ids.filter(id => tgTeam(g, id) === k); return m.reduce((s, id) => s + (n[id] || 0), 0) / Math.max(1, m.length); });
    return { pos: clamp((t[1] - t[0]) / TG_WIN, -1, 1), t };
  }
  function tgTick() {
    if (!tg || !S || S.phase !== 'play' || S.game !== 'tug') return;
    const g = S.g, now = performance.now(), el = (now - tg.local) / 1000, set = (id, v) => { const e = document.querySelector('#' + id); if (e && e.textContent !== String(v)) e.textContent = v; };
    const c = Math.ceil(-el);
    if (c !== tg.c && c >= 0 && c <= 3) { tg.c = c; if (c > 0) sfx.tick(); else sfx.go(); }
    const cd = document.querySelector('#tgCd'); if (cd) { cd.textContent = el < 0 ? Math.max(1, c) : el < 0.8 ? '拉！' : ''; cd.style.display = el < 0.8 && g.ph === 'run' ? '' : 'none'; }
    if (g.ph !== 'run') return;
    const run = el >= 0 && el < g.dur;
    if (run && role === 'host') for (const id of g.ids) if (isBot(id)) { tg.bot[id] = Math.max(tg.bot[id] || 0, tg.n[id] || 0) + (4.5 + ((id.charCodeAt(5) || 0) % 4) + Math.random() * 2) * 0.05; tg.n[id] = Math.floor(tg.bot[id]); }
    const { pos, t } = tgPos(g, tg.n);
    tg.show += (pos - tg.show) * 0.25;
    const flag = document.querySelector('#tgFlag'); if (flag) flag.style.left = 50 + tg.show * 44 + '%';
    set('tgA', Math.round(t[0] * 10) / 10); set('tgB', Math.round(t[1] * 10) / 10); set('tgT', Math.max(0, g.dur - Math.max(0, el)).toFixed(1)); set('tgMe', tg.n[me.id] || 0);
    document.querySelectorAll('[data-tv]').forEach(e => { const v = String(tg.n[e.dataset.tv] || 0), i = e.lastChild; if (i.textContent !== v) { i.textContent = v; e.firstChild.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 160 }); } });
    if (run && now - tg.sent > 300) { // 只发有变的
      const out = {}; for (const id of [me.id, ...(role === 'host' ? g.ids.filter(isBot) : [])]) if ((tg.n[id] || 0) !== (tg.last[id] || 0)) out[id] = tg.last[id] = tg.n[id] || 0;
      if (Object.keys(out).length) { tg.sent = now; bcast({ t: 'tg', n: out }); }
    }
    if (run) rel.put('tug:' + tg.key, () => tg.n);
    const over = Math.abs(pos) >= 1 || el >= g.dur;
    if (over && !tg.ended && (role === 'host' || el > g.dur + 6)) {
      tg.ended = true;
      const taps = { ...tg.n }, w = pos === 0 ? -1 : pos < 0 ? 0 : 1;
      saveSure(st => { const gg = st.g; if (gg.seed !== g.seed || gg.ph === 'done') return false; gg.ph = 'done'; gg.winner = w; gg.taps = taps; if (w >= 0) awardTeam(st, gg.ids.filter(id => tgTeam(gg, id) === w)); else stampRes(st, {}); });
    }
  }
  GAMES.tug = {
    icon: '💪', name: '拔河', sub: '红蓝两队，全队狂点', how: '分成红蓝两队，一起狂点屏幕。把旗子拉到自己那边就赢。', tags: ['合作', '派对'], color: '#e04a4a', min: 2, max: 12, chips: false, full: true,
    start(st, ids) { return { ids: teamOrder(st, ids), seed: Math.floor(Math.random() * 1e9), ph: 'run', dur: 25, winner: null, taps: null }; },
    view(st) { return st.g; },
    stop: tgStop,
    record(V) { const g = V.g; if (g.ph === 'done' && g.ids.includes(V.you) && g.winner >= 0) record('tug', tgTeam(g, V.you) === g.winner ? 'win' : 'lose', (g.taps || {})[V.you] || 0, {}, `tug:${V.code}:${g.seed}`); },
    onMsg(m) { if (tg && m.t === 'tg') for (const [id, v] of Object.entries(m.n)) if (id !== me.id) tg.n[id] = Math.max(tg.n[id] || 0, v); },
    render(V) {
      const g = V.g, inGame = g.ids.includes(V.you), my = inGame ? tgTeam(g, V.you) : -1, done = g.ph === 'done';
      const team = k => g.ids.filter(id => tgTeam(g, id) === k);
      const tm = (k, name) => `<div class="tt ${k ? 'blue' : 'red'} ${my === k ? 'mine' : ''}"><b>${name}${my === k ? '（你这队）' : ''}</b><div class="tavs">${team(k).map(id => `<span class="tav ${id === V.you ? 'me' : ''}" data-tv="${esc(id)}"><span class="av sm" data-w="${id}" style="--c:${TEAMCOL[k]}">${esc(pname(id).slice(0, 1))}</span><small>${esc(pname(id).slice(0, 4))}</small><i>0</i></span>`).join('')}</div><em>平均 <i id="${k ? 'tgB' : 'tgA'}">0</i> 下</em></div>`;
      const taps = g.taps || {};
      const end = done ? `<div class="endcard"><h3>${g.winner < 0 ? '平手' : (g.winner ? '🔵 蓝队' : '🔴 红队') + '赢了'}</h3><div class="sub">点最多的人是 MVP</div>
        ${g.ids.slice().sort((a, b) => (taps[b] || 0) - (taps[a] || 0)).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${i === 0 ? '⭐' : i + 1}</span><span class="av sm" data-w="${id}" style="--c:${TEAMCOL[tgTeam(g, id)]}">${esc(pname(id).slice(0, 1))}</span><span>${esc(pname(id))}</span><b>${taps[id] || 0} 下</b></div>`).join('')}
        <div style="flex:1"></div>${role === 'host' ? `<button class="btn gold big" id="tgAgain">再来一局（重新分队）</button><button class="btn" id="tgLobby">回大厅换游戏</button>` : `<div class="wait">等房主开下一局</div>`}</div>` : '';
      return {
        html: `<div class="smain tug">
            <div class="tug-h">剩 <b id="tgT">${g.dur}.0</b> 秒</div>
            <div class="tug-teams">${tm(0, '红队')}${tm(1, '蓝队')}</div>
            <div class="rope"><i class="goal l"></i><i class="goal r"></i><i class="rope-line"></i><i class="rope-mid"></i><span class="rope-flag" id="tgFlag">🚩</span></div>
            <div class="tug-cd" id="tgCd"></div>${end}
          </div>
          <div class="bar">${inGame && !done ? `<button class="tapbtn nohold ${my ? 'blue' : 'red'}" id="tgTap">拉！<small>你点了 <i id="tgMe">0</i> 下</small></button>` : done ? '' : `<div class="wait">这局你在旁边看</div>`}</div>`,
        bind() {
          const key = V.gid + ':' + g.seed;
          if (!tg || tg.key !== key) { tgStop(); tg = { key, local: fx.cd('tug:' + key, 3600), n: rel.get('tug:' + key) || {}, last: {}, bot: {}, sent: 0, show: 0, c: 9, ended: false }; tg.iv = setInterval(tgTick, 50); }
          const b = $('#tgTap');
          if (b) b.onpointerdown = e => { e.preventDefault(); const el = (performance.now() - tg.local) / 1000; if (el < 0 || el > g.dur || S.g.ph !== 'run') return; tg.n[me.id] = (tg.n[me.id] || 0) + 1; sfx.tap(); b.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1)' }], { duration: 80 }); };
          on('tgAgain', lobby.start); on('tgLobby', lobby.toLobby);
          if (done && fx.once('tgdone:' + key)) { if (my === g.winner) { sfx.big(); fx.confetti(); } else sfx.lose(); }
          tgTick();
        },
      };
    },
  };

  // ═════════ 大话骰（吹牛）═════════
  // 每人 5 粒骰子，只有自己看得到。轮流叫「全场至少有 N 个 X 点」，一定要比上家叫得大；不信就喊「开！」。
  // 1 点是百搭（可以当任何点数）。开出来够数 = 喊开的人输；不够 = 叫的人输。输的人给赢的人筹码。
  const lrDie = (d, cls = '') => `<div class="die d${d} ${cls}">${'<i></i>'.repeat(d)}</div>`;
  const lrCount = (g, f) => g.ids.reduce((s, id) => s + g.dice[id].filter(d => d === f || (f !== 1 && d === 1)).length, 0);
  const lrHigher = (bid, n, f) => !bid || n > bid.n || (n === bid.n && f > bid.f);
  function lrRoll(st, first) {
    const g = st.g;
    g.round = (g.round || 0) + 1; g.dice = {};
    g.ids.forEach(id => (g.dice[id] = Array.from({ length: 5 }, () => 1 + Math.floor(Math.random() * 6)).sort((a, b) => a - b)));
    g.turn = Math.max(0, g.ids.indexOf(first)); g.bid = null; g.hist = []; g.res = null; g.ph = 'bid'; g.at = rNow();
  }
  function lrBid(st, id, n, f) {
    const g = st.g; n = Math.round(n); f = Math.round(f);
    if (g.ph !== 'bid' || g.ids[g.turn] !== id || !(f >= 1 && f <= 6) || n < 1 || n > g.ids.length * 5 || !lrHigher(g.bid, n, f)) return false;
    g.bid = { n, f, by: id }; g.hist.push(g.bid); if (g.hist.length > 6) g.hist.shift();
    g.turn = (g.turn + 1) % g.ids.length; g.at = rNow();
  }
  function lrOpen(st, id) {
    const g = st.g;
    if (g.ph !== 'bid' || g.ids[g.turn] !== id || !g.bid) return false;
    const total = lrCount(g, g.bid.f), ok = total >= g.bid.n; // ok = 真的有那么多
    const loser = ok ? id : g.bid.by, winner = ok ? g.bid.by : id;
    const pl = st.players.find(p => p.id === loser), pw = st.players.find(p => p.id === winner);
    if (pl && pw) { pl.chips -= g.bet; pw.chips += g.bet; }
    g.lost[loser] = (g.lost[loser] || 0) + 1;
    g.res = { total, ok, loser, winner, by: id }; g.ph = 'show'; g.at = rNow();
  }
  // 电脑：照自己的骰子估全场有几个
  function lrBot(st, id) {
    const g = st.g, mine = g.dice[id], others = (g.ids.length - 1) * 5;
    const have = f => mine.filter(d => d === f || (f !== 1 && d === 1)).length, exp = f => have(f) + others / (f === 1 ? 6 : 3);
    if (g.bid && g.bid.n > exp(g.bid.f) + 0.6 + Math.random() * 1.6) return lrOpen(st, id);
    let best = null;
    for (let f = 1; f <= 6; f++) { // 找一个最「安全」的叫法：只比上家大一点
      let n = g.bid ? (f > g.bid.f ? g.bid.n : g.bid.n + 1) : Math.max(1, Math.round(exp(f) - 1 - Math.random() * 2));
      n = Math.max(n, 1); const risk = n - exp(f) + Math.random() * 0.8;
      if (n <= g.ids.length * 5 && (!best || risk < best.risk)) best = { n, f, risk };
    }
    if (!best || (g.bid && best.risk > 2.2)) return g.bid ? lrOpen(st, id) : lrBid(st, id, 1, 2);
    return lrBid(st, id, best.n, best.f);
  }
  let lrT = 0;
  GAMES.liar = {
    icon: '🎲', name: '大话骰', sub: '吹牛喊点数，不信就开', how: '每人 5 粒骰子，只有自己看得到。轮流叫「全场至少有几个几点」，要比上家大。不信就喊开。1 点是百搭。输的人给赢的人筹码。', tags: ['牌局', '派对'], color: '#b8562b', min: 2, max: 12, chips: true, full: true,
    defaults: { bet: 10 },
    settings(V) { const o = gopt(V, 'liar'); return `<label>输一次给多少筹码</label><div class="seg">${[5, 10, 20, 50].map(b => `<button class="${o.bet === b ? 'on' : ''}" data-opt="liar:bet:${b}">${b}</button>`).join('')}</div>`; },
    start(st, ids) { st.g = { ids, bet: gopt(st, 'liar').bet || 10, lost: {}, round: 0, t0: rNow() }; lrRoll(st, ids[Math.floor(Math.random() * ids.length)]); return st.g; },
    stop() { clearInterval(lrT); lrT = 0; },
    view(st, pid) { const g = st.g; return g.ph === 'show' ? g : { ...g, dice: Object.fromEntries(g.ids.map(id => [id, id === pid ? g.dice[id] : null])) }; },
    acts: {
      bid(n, f) { save(st => lrBid(st, me.id, n, f)); },
      open() { save(st => lrOpen(st, me.id)); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; lrRoll(st, g.res.loser); }); },
      skip() { const w = S.g.ids[S.g.turn]; /* 按的时候轮到谁：他刚好自己叫了，就不可以帮下一个人叫 */ save(st => { const g = st.g; if (g.ph !== 'bid' || g.ids[g.turn] !== w) return false; return lrBot(st, w); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', n = g.ids.length, K = `liar:${V.gid}:${g.round}`;
      const cur = g.ids[g.turn], myTurn = g.ph === 'bid' && cur === V.you, inGame = g.ids.includes(V.you), show = g.ph === 'show', R = g.res;
      if (ui.lrK !== K + ':' + (g.bid ? g.bid.n + '.' + g.bid.f : '0')) { // 上家叫了新的：我的选择跳到「刚好比他大一点」
        ui.lrK = K + ':' + (g.bid ? g.bid.n + '.' + g.bid.f : '0');
        ui.lrN = g.bid ? (g.bid.f < 6 ? g.bid.n : g.bid.n + 1) : Math.max(1, Math.round(n * 0.9)); ui.lrF = g.bid ? (g.bid.f < 6 ? g.bid.f + 1 : 2) : 2;
      }
      const maxN = n * 5; ui.lrN = clamp(ui.lrN, 1, maxN);
      const okBid = lrHigher(g.bid, ui.lrN, ui.lrF);
      const hit = (id, d) => show && (d === g.bid.f || (g.bid.f !== 1 && d === 1));
      const seats = g.ids.map((id, i) => {
        const ds = g.dice[id], st = show ? (id === R.loser ? 'lose' : id === R.winner ? 'win' : '') : id === cur ? 'turn' : '';
        const last = g.hist.filter(h => h.by === id).pop();
        return `<div class="lr-p ${st} ${id === V.you ? 'me' : ''}" data-lr="${esc(id)}" style="--i:${i}">
          <span class="lr-av">${avatar(id, 'sm')}</span><div class="lr-n"><b>${esc(pname(id))}</b><small>${(V.players.find(p => p.id === id) || {}).chips ?? ''}${g.lost[id] ? ' · 输 ' + g.lost[id] + ' 次' : ''}</small></div>
          <div class="lr-d">${show && ds ? ds.map(d => lrDie(d, hit(id, d) ? 'hit' : 'dim')).join('') : !show && last ? `<span class="lr-say ${g.bid && g.bid.by === id ? 'now' : ''}">${last.n} 个 ${lrDie(last.f)}</span>` : !show && id === cur ? '<span class="lr-think">在想…</span>' : ''}</div></div>`;
      }).join('');
      const mid = show
        ? `<div class="lr-mid show" style="--eo:-${Math.round(fx.t(K + ':show'))}ms"><small>${esc(pname(R.by))} 喊开！${esc(pname(g.bid.by))} 叫的是 ${g.bid.n} 个 ${lrDie(g.bid.f)}</small><b class="${R.ok ? 'ok' : 'no'}">全场有 ${R.total} 个</b><span>${R.ok ? '真的有！' : '没有那么多！'}${esc(pname(R.loser))} 输 ${g.bet}，给 ${esc(pname(R.winner))}</span></div>`
        : `<div class="lr-mid">${g.bid ? `<small>${esc(pname(g.bid.by))} 叫</small><b class="popin" style="--eo:-${Math.round(fx.t(ui.lrK))}ms">${g.bid.n} 个 ${lrDie(g.bid.f, 'lg')}</b>` : `<small>第 ${g.round} 局　全场 ${maxN} 粒骰子</small><b class="first">${esc(pname(cur))} 先叫</b>`}<span>1 点是百搭　输一次 ${g.bet}</span></div>`;
      const mine = inGame && g.dice[V.you] ? `<div class="lr-mine ${g.ph === 'bid' ? 'rolling' : ''}" style="--el:-${Math.round(fx.t(K))}ms">${g.dice[V.you].map(d => lrDie(d, 'lg ' + (hit(V.you, d) ? 'hit' : ''))).join('')}</div>` : '';
      let bar;
      if (show) bar = isHost ? `<button class="btn gold big" id="lrNext">下一局（${esc(pname(R.loser))} 先叫）</button>` : `<div class="wait">等房主开下一局</div>`;
      else if (myTurn) bar = `<div class="lr-pick">
          <div class="lr-step"><button id="lrM" class="nohold">−</button><b>${ui.lrN}</b><button id="lrP" class="nohold">+</button><span>个</span></div>
          <div class="lr-faces">${[2, 3, 4, 5, 6, 1].map(f => `<button class="${ui.lrF === f ? 'on' : ''}" data-lrf="${f}">${lrDie(f)}</button>`).join('')}</div>
        </div><div class="row2"><button class="btn gold big" id="lrBid" ${okBid ? '' : 'disabled'}>${okBid ? `叫 ${ui.lrN} 个 ${ui.lrF} 点` : '要比上家大'}</button>${g.bid ? `<button class="btn big red" id="lrOpen">开！</button>` : ''}</div>`;
      else bar = `<div class="wait">${inGame ? '' : '这局你在旁边看。'}等 ${esc(pname(cur))} 叫<small>${g.bid ? '轮到你时，可以叫更大，或者喊开' : ''}</small></div>${isHost && !isBot(cur) ? `<button class="link" id="lrSkip">他不动，帮他叫</button>` : ''}`;
      return {
        html: `<div class="smain liar"><div class="lr-list ${n > 8 ? 'tight' : ''}">${seats}</div>${mid}${mine}</div><div class="bar">${bar}</div>`,
        bind() {
          on('lrM', () => { ui.lrN = Math.max(1, ui.lrN - 1); sfx.tap(); render(); }); on('lrP', () => { ui.lrN = Math.min(maxN, ui.lrN + 1); sfx.tap(); render(); });
          $$('[data-lrf]').forEach(b => (b.onclick = () => { ui.lrF = +b.dataset.lrf; sfx.tap(); render(); }));
          on('lrBid', () => { if (okBid) { sfx.chip(); A.bid(ui.lrN, ui.lrF); } }); on('lrOpen', () => { sfx.boom(); A.open(); });
          on('lrNext', A.next); on('lrSkip', A.skip);
          const foc = $('.lr-p.lose') || $('.lr-p.turn'); if (foc && foc.scrollIntoView) foc.scrollIntoView({ block: 'nearest' });
          if (g.ph === 'bid' && fx.once(K + ':roll')) sfx.dice();
          if (g.ph === 'bid' && g.bid && fx.once(ui.lrK + ':s') && g.bid.by !== V.you) sfx.chip();
          if (myTurn && fx.once(ui.lrK + ':me')) { fx.vib(60); sfx.tick(); }
          if (show && fx.once(K + ':res')) {
            sfx.drum(); fx.shake();
            setTimeout(() => { fx.fly(`[data-lr="${R.loser}"] .lr-av`, `[data-lr="${R.winner}"] .lr-av`, 4, { gap: 70, dur: 600 }); fx.pop(`[data-lr="${R.loser}"] .lr-av`, '-' + g.bet, 'dn big'); setTimeout(() => fx.pop(`[data-lr="${R.winner}"] .lr-av`, '+' + g.bet, 'up big'), 600); if (R.winner === V.you) { sfx.win(); fx.confetti(40); } else if (R.loser === V.you) { sfx.lose(); fx.flash(); } }, 900);
          }
          // 电脑轮到就自己叫（房主的手机帮它们）
          if (isHost && !lrT) lrT = setInterval(() => {
            const s = S && S.phase === 'play' && S.game === 'liar' && S.g; if (!s || s.ph !== 'bid') return;
            const id = s.ids[s.turn]; if (isBot(id) && rNow() - s.at > 1400 + (s.round * 7 + s.turn * 13) % 9 * 150) save(st => (st.g.ph === 'bid' && st.g.ids[st.g.turn] === id ? lrBot(st, id) : false));
          }, 400);
        },
      };
    },
  };

  // ═════════ 炸弹传递 ═════════
  // 炸弹在一个人手上，点别人的头像丢过去。没有人知道几时爆。爆的时候在谁手上，谁就出局。剩最后一个人赢。
  function bmRound(st, first) {
    const g = st.g, n = g.alive.length;
    g.round = (g.round || 0) + 1; g.ph = 'run'; g.holder = first; g.prev = null; g.passes = 0;
    g.at = rNow(); // 每台手机自己倒数 3 秒（不靠手机的时钟，免得有人时间不准）
    g.boomAt = rNow() + 3200 + 7000 + Math.random() * (n > 6 ? 13000 : n > 3 ? 10000 : 8000);
  }
  function bmPass(st, from, to) {
    const g = st.g;
    if (g.ph !== 'run' || g.holder !== from || from === to || !g.alive.includes(to)) return false;
    if (to === g.prev && g.alive.length > 2) return false; // 不可以马上丢回给刚丢给你的人
    g.prev = from; g.holder = to; g.at = rNow(); g.passes += 1;
  }
  function bmBoom(st) {
    const g = st.g;
    if (g.ph !== 'run') return false;
    g.dead = g.holder; g.alive = g.alive.filter(id => id !== g.dead); g.out.push(g.dead); g.ph = 'boom'; g.at = rNow();
    if (g.alive.length <= 1) { g.out.push(...g.alive); g.rank = g.out.slice().reverse(); if (g.ids.length > 1) award(st, g.rank); }
  }
  let bmT = 0, bmTick = 0; const bmS = {};
  GAMES.bomb = {
    icon: '💣', name: '炸弹传递', sub: '快丢给别人，爆了就出局', how: '炸弹在你手上就点别人的头像丢过去。没有人知道几时爆，爆的时候在谁手上谁出局。剩最后一个人赢。', tags: ['派对'], color: '#d9442b', min: 2, max: 12, chips: false, full: true,
    start(st, ids) { st.g = { ids, alive: ids.slice(), out: [], round: 0, t0: rNow() }; bmRound(st, ids[Math.floor(Math.random() * ids.length)]); return st.g; },
    stop() { clearInterval(bmT); clearInterval(bmTick); bmT = bmTick = 0; },
    view(st) { const { boomAt, ...g } = st.g; return g; }, // 画面不知道几时爆
    acts: {
      pass(to) { save(st => bmPass(st, me.id, to)); },
      next() { save(st => { const g = st.g; if (g.ph !== 'boom' || g.alive.length <= 1) return false; bmRound(st, g.alive[Math.floor(Math.random() * g.alive.length)]); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', K = `bomb:${V.gid}:${g.round}`;
      const over = g.ph === 'boom' && g.alive.length <= 1, mine = g.ph === 'run' && g.holder === V.you, amAlive = g.alive.includes(V.you);
      const cant = id => id === V.you || !g.alive.includes(id) || (id === g.prev && g.alive.length > 2);
      const ppl = g.ids.map(id => {
        const dead = !g.alive.includes(id), has = g.ph === 'run' && g.holder === id;
        return `<button class="bm-p nohold ${dead ? 'dead' : ''} ${has ? 'has' : ''} ${id === V.you ? 'me' : ''} ${mine && !cant(id) ? 'can' : ''} ${g.ph === 'boom' && g.dead === id ? 'boom' : ''}" data-bm="${esc(id)}">
          <span class="bm-av">${avatar(id)}${has ? `<i class="bm-b" style="--eo:-${Math.round(fx.t(K + ':h:' + g.passes))}ms">💣</i>` : ''}${dead ? '<i class="bm-x">💥</i>' : ''}</span><small>${esc(pname(id))}</small></button>`;
      }).join('');
      let top, bar;
      if (over) {
        top = `<div class="bm-top"><h3>🏆 ${esc(pname(g.rank[0]))} 活到最后</h3></div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="bmAgain">再来一局</button><button class="btn big" id="bmLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      } else if (g.ph === 'boom') {
        top = `<div class="bm-top"><h3>💥 ${esc(pname(g.dead))} 被炸了</h3><p>还剩 ${g.alive.length} 个人</p></div>`;
        bar = `<div class="wait">下一颗炸弹马上来…</div>`;
      } else {
        top = `<div class="bm-top ${mine ? 'mine' : ''}"><h3 id="bmH">${mine ? '💣 在你手上！快丢！' : `炸弹在 ${esc(pname(g.holder))} 手上`}</h3><p>${mine ? '点一个人丢过去' + (g.prev && g.alive.length > 2 ? `（不可以丢回给 ${esc(pname(g.prev))}）` : '') : amAlive ? '小心，随时会丢给你' : '你出局了，看他们玩'}</p></div>`;
        bar = `<div class="wait">第 ${g.round} 颗　还剩 ${g.alive.length} 个人　传了 ${g.passes} 次</div>`;
      }
      const list = over ? `<div class="mini-list">${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${i === 0 ? '没被炸' : '第 ' + (g.rank.length - i) + ' 个被炸'}</b></div>`).join('')}</div>` : `<div class="bm-grid ${g.ids.length > 8 ? 'tight' : ''}">${ppl}</div>`;
      return {
        html: `<div class="smain bomb ${mine ? 'hot' : ''}" id="bmMain">${top}${list}<div class="bm-cd" id="bmCd"></div></div><div class="bar">${bar}</div>`,
        bind() {
          on('bmAgain', lobby.start); on('bmLobby', lobby.toLobby);
          $$('[data-bm]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); const to = b.dataset.bm; if (!mine || cant(to) || fx.t(K) < 3200 || fx.t(K + ':h:' + g.passes) < 350) return; sfx.whoosh(); fx.vib(20); b.classList.add('sent'); A.pass(to); }));
          if (g.ph === 'run' && fx.once(K + ':p:' + g.passes) && g.passes > 0) { if (mine) { sfx.err(); fx.vib([80, 40, 80]); fx.flash('rgba(217,68,43,.35)'); } else sfx.whoosh(); }
          if (g.ph === 'boom' && fx.once(K + ':boom')) { sfx.boom(); fx.shake(); fx.flash('rgba(255,160,60,.6)'); fx.vib(g.dead === V.you ? 400 : 120); if (over) setTimeout(() => { if (g.rank[0] === V.you) { sfx.big(); fx.confetti(); } else sfx.win(); }, 900); }
          // 倒数 + 滴答声越来越快（不代表真的快爆了，只是吓你）
          if (!bmTick) bmTick = setInterval(() => {
            const s = S && S.phase === 'play' && S.game === 'bomb' && S.g, cd = $('#bmCd'); if (!s || !cd) return;
            const el0 = fx.t(`bomb:${S.gid}:${s.round}`), left = 3200 - el0, c = Math.ceil(left / 1000);
            cd.textContent = s.ph === 'run' && left > 0 ? c : ''; cd.style.display = s.ph === 'run' && left > 0 ? '' : 'none';
            if (s.ph !== 'run') return;
            if (left > 0) { if (c !== bmS.c) { bmS.c = c; sfx.tick(); } return; }
            const el = el0 - 3200, gap = clamp(900 - el / 22, 170, 900);
            if (rNow() - (bmS.last || 0) > gap) { bmS.last = rNow(); sfx.tick(); const m = $('#bmMain'); if (m) m.style.setProperty('--heat', clamp(el / 20000, 0, 1).toFixed(2)); }
          }, 60);
          // 房主：到时间就爆；电脑拿到炸弹会丢；爆完 3 秒开下一颗
          if (isHost && !bmT) bmT = setInterval(() => {
            const s = S && S.phase === 'play' && S.game === 'bomb' && S.g; if (!s) return;
            const now = rNow(), k = `${S.gid}:${s.round}:${s.ph}:${s.passes}`;
            if (bmS.k !== k) { bmS.k = k; bmS.t = now; } // 这一手是几时开始的（用房主自己的时间）
            const held = now - bmS.t, begun = fx.t(`bomb:${S.gid}:${s.round}`) > 3200;
            if (s.ph === 'run' && now >= s.boomAt) return save(st => bmBoom(st));
            if (s.ph === 'run' && isBot(s.holder) && begun && held > 700 + ((s.passes * 37) % 10) * 130) {
              const c = s.alive.filter(id => id !== s.holder && !(id === s.prev && s.alive.length > 2)); const to = c[Math.floor(Math.random() * c.length)], from = s.holder;
              if (to) save(st => bmPass(st, from, to));
            }
            if (s.ph === 'boom' && s.alive.length > 1 && held > 3000) save(st => { const gg = st.g; if (gg.ph !== 'boom' || gg.alive.length <= 1) return false; bmRound(st, gg.alive[Math.floor(Math.random() * gg.alive.length)]); });
          }, 200);
        },
      };
    },
  };

  // ═════════ 你画我猜 ═════════
  // 轮流一个人画，其他人打字猜。越早猜到分越高；有人猜到，画的人也有分。
  // 笔画用广播直接传（不存进房间），所以画的时候大家即时看到。
  const DG_WORDS = ('榴莲 椰浆饭 肉骨茶 沙爹 珍珠奶茶 汉堡 披萨 冰淇淋 西瓜 香蕉 鸡蛋 面包 火锅 寿司 月饼 粽子 咖啡 啤酒 蛋糕 棒棒糖 薯条 辣椒 菠萝 椰子 方便面 '
    + '老虎 大象 长颈鹿 猴子 企鹅 蛇 乌龟 蝴蝶 鲨鱼 章鱼 猫 狗 猪 兔子 鸭子 蜘蛛 蚊子 恐龙 熊猫 鳄鱼 蜗牛 蝙蝠 '
    + '雨伞 眼镜 手机 电脑 电视 冰箱 风扇 冷气 钥匙 牙刷 马桶 剪刀 灯泡 吉他 钢琴 足球 篮球 羽毛球 自行车 摩托车 飞机 火车 轮船 火箭 红绿灯 书包 帽子 拖鞋 手表 戒指 蜡烛 气球 风筝 麻将 骰子 扑克牌 红包 灯笼 鞭炮 口罩 耳机 相机 梯子 锤子 行李箱 钱包 '
    + '双峰塔 金字塔 长城 彩虹 闪电 火山 瀑布 沙滩 椰子树 月亮 太阳 星星 雪人 游泳池 医院 学校 厕所 电梯 夜市 '
    + '警察 医生 厨师 外卖员 僵尸 鬼 外星人 美人鱼 超人 圣诞老人 新娘 婴儿 睡觉 跑步 游泳 钓鱼 唱歌 跳舞 自拍 刷牙 塞车 加班 打麻将 拔河 放屁 流鼻涕 掉头发 谈恋爱').split(' ');
  const DG_COL = ['#1b1b1b', '#e23b2e', '#2b7fd9', '#2fa85a', '#f2b824', '#8a4a1e', '#ffffff'];
  const dgNorm = s => String(s || '').trim().replace(/\s+/g, '').toLowerCase();
  const dgDrawer = g => g.order[g.di];
  function dgRound(st) {
    const g = st.g, mine = shuffle(myWords(st).filter(w => !g.used.includes(w))), pool = shuffle(DG_WORDS.filter(w => !g.used.includes(w)));
    g.rno = (g.rno || 0) + 1; g.ph = 'pick'; g.opts = [...mine.slice(0, 2), ...pool].slice(0, 3); g.word = null; g.got = {}; g.gain = {}; g.at = rNow();
  }
  function dgEnd(st) { const g = st.g; if (g.ph !== 'draw') return false; g.ph = 'show'; g.at = rNow(); }
  function dgGot(st, id) {
    const g = st.g, dr = dgDrawer(g);
    if (g.ph !== 'draw' || id === dr || g.got[id] || !g.ids.includes(id)) return false;
    const k = Object.keys(g.got).length, p = Math.max(3, 10 - k * 2);
    g.got[id] = k + 1; g.pts[id] = (g.pts[id] || 0) + p; g.gain[id] = p; g.pts[dr] = (g.pts[dr] || 0) + 2; g.gain[dr] = (g.gain[dr] || 0) + 2;
    if (g.ids.filter(x => x !== dr).every(x => g.got[x])) dgEnd(st);
  }
  function dgNext(st) {
    const g = st.g; if (g.ph !== 'show' && g.ph !== 'pick') return false;
    if (g.di >= g.order.length - 1) { g.ph = 'over'; if (g.ids.length > 1) award(st, dgRank(g)); } else { g.di += 1; dgRound(st); }
  }
  const dgRank = g => g.ids.slice().sort((a, b) => (g.pts[b] || 0) - (g.pts[a] || 0));
  let dg = null;
  function dgStop() { if (dg) { clearInterval(dg.iv); dg = null; } }
  function dgSeg(s, from) { // 把一笔从第 from 个点开始画上去
    const c = dg.ctx, p = s.p; c.strokeStyle = c.fillStyle = DG_COL[s.c] || '#1b1b1b'; c.lineWidth = s.w; c.lineCap = c.lineJoin = 'round';
    if (p.length === 2) { c.beginPath(); c.arc(p[0], p[1], s.w / 2, 0, 7); c.fill(); return; }
    c.beginPath(); const i0 = Math.max(0, from - 2); c.moveTo(p[i0], p[i0 + 1]); for (let i = i0 + 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke();
  }
  function dgRedraw() { dg.ctx.fillStyle = '#fff'; dg.ctx.fillRect(0, 0, 600, 600); dg.strokes.forEach(s => s && dgSeg(s, 0)); }
  function dgFeed(tx, cls = '') { if (!dg) return; dg.feed.push({ tx, cls }); if (dg.feed.length > 30) dg.feed.shift(); dg.feedV++; }
  function dgSetup(V) {
    const g = V.g, key = V.gid + ':' + g.rno;
    if (dg && dg.game === V.gid) { if (dg.key !== key) { dg.key = key; dg.strokes = []; dg.sentTo = 0; dg.seen = {}; dg.local = 0; dg.bot = null; dg.ask = 0; dg.full = false; dg.pre = false; dgRedraw(); dgFeed('—— 第 ' + g.rno + ' 轮 ——', 'sys'); } return dg; }
    dgStop();
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 600; canvas.className = 'dg-cv';
    dg = { game: V.gid, key, canvas, ctx: canvas.getContext('2d'), strokes: [], cur: null, sentTo: 0, col: 0, w: 5, feed: [], feedV: 0, seen: {}, local: 0, bot: null, ask: 0, askAt: 0, full: false, pre: false, last: {} };
    dgRedraw();
    const pos = e => { const r = canvas.getBoundingClientRect(); return [Math.round(clamp(((e.clientX - r.left) / r.width) * 600, 0, 600)), Math.round(clamp(((e.clientY - r.top) / r.height) * 600, 0, 600))]; };
    const mine = () => S && S.phase === 'play' && S.game === 'draw' && S.g.ph === 'draw' && dgDrawer(S.g) === me.id;
    canvas.onpointerdown = e => { if (!mine()) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} const [x, y] = pos(e); if (!dg.full && !dg.pre) { dg.full = true; bcast({ t: 'dc' }); } /* 重开网页，旧的画还没拿回来就画了：大家一起从空的开始 */ dg.cur = { c: dg.col, w: dg.col === 6 ? 28 : dg.w, p: [x, y] }; dg.strokes.push(dg.cur); dg.sentTo = 0; dg.curNew = true; dgSeg(dg.cur, 0); };
    canvas.onpointermove = e => { if (!dg.cur || !mine()) return; e.preventDefault(); const [x, y] = pos(e), p = dg.cur.p, n = p.length; if (Math.abs(x - p[n - 2]) + Math.abs(y - p[n - 1]) < 3) return; p.push(x, y); dgSeg(dg.cur, n); };
    canvas.onpointerup = canvas.onpointercancel = () => { if (dg.cur) { dgSend(); dg.cur = null; } };
    dg.iv = setInterval(dgTick, 120);
    return dg;
  }
  function dgSend() { // 把这一笔还没传的点传出去
    const s = dg.cur; if (!s || (s.p.length <= dg.sentTo && !dg.curNew)) return;
    dg.full = true; bcast({ t: 'ds', i: dg.strokes.length - 1, c: s.c, w: s.w, n: dg.curNew ? 1 : 0, p: s.p.slice(dg.sentTo) }); dg.sentTo = s.p.length; dg.curNew = false;
  }
  // 画只走广播，断网和重开网页会漏：开头没看到「选词」的（重开 / 中途进来）就去问一份；画的人每 4 秒讲一次「我有几笔」，跟我的不一样也去问。画的人自己重开，就问其他人拿回来
  const dgN = () => [dg.strokes.length, dg.strokes.length ? (dg.strokes[dg.strokes.length - 1] || { p: [] }).p.length : 0], dgAll = () => bcast({ t: 'da', k: dg.key, s: dg.strokes.map(s => (s ? [s.c, s.w, s.p] : [0, 5, []])) });
  function dgAsk(now) { if (now - dg.askAt < 1500) return; dg.askAt = now; dg.ask++; bcast({ t: 'dq', k: dg.key, d: dgDrawer(S.g) === me.id ? 1 : 0 }); }
  function dgSync(now, amDr) {
    if (!dg.full) { if (dg.pre || dg.ask >= 4) dg.full = true; else dgAsk(now); return; }
    if (amDr && !dg.cur && now - (dg.beat || 0) > 4000) { dg.beat = now; const [n, m] = dgN(); bcast({ t: 'dh', k: dg.key, n, m }); }
  }
  function dgTick() {
    const g = S && S.phase === 'play' && S.game === 'draw' && S.g; if (!dg || !g) return;
    const now = performance.now(), dr = dgDrawer(g), amDr = dr === me.id, set = (sel, v, html) => { const e = $(sel); if (e && dg.last[sel] !== v) { dg.last[sel] = v; if (html) e.innerHTML = v; else e.textContent = v; } };
    if (amDr && dg.cur) dgSend();
    if (g.ph === 'pick') { dg.pre = true; if (!dg.pickAt || dg.pickK !== dg.key) { dg.pickK = dg.key; dg.pickAt = now; } if (amDr && now - dg.pickAt > ((($('#dgOwn') || {}).value || '').trim() ? 45000 : 20000)) { dg.pickAt += 3000; /* 刚好断网送不出去：3 秒后再试 */ save(st => { const gg = st.g; if (gg.ph !== 'pick' || dgDrawer(gg) !== me.id) return false; gg.word = gg.opts[0]; gg.used.push(gg.word); gg.ph = 'draw'; gg.at = rNow(); }); } return; }
    if (g.ph !== 'draw') return;
    if (!dg.local) dg.local = dg.pre || !g.at ? now : now - clamp(rNow() - g.at, 0, g.dur * 1000); // 重开网页的：时间接着算，不是重新 70 秒
    dgSync(now, amDr);
    const el = (now - dg.local) / 1000, left = Math.max(0, g.dur - el);
    set('#dgT', String(Math.ceil(left)));
    if (!amDr) { const w = g.word || '', show = [el > g.dur * 0.45, el > g.dur * 0.72 && w.length > 2]; set('#dgW', [...w].map((ch, i) => ((i === 0 && show[0]) || (i === w.length - 1 && show[1]) ? ch : '＿')).join(' ') + `（${w.length} 个字）`); }
    for (const id of g.ids) if (g.got[id] && !dg.seen[id]) { dg.seen[id] = 1; dgFeed(`✓ ${pname(id)} 猜到了！`, 'ok'); sfx.ok(); }
    set('#dgPpl', g.ids.filter(id => id !== dr).map(id => `<span class="${g.got[id] ? 'ok' : ''}">${avatar(id, 'sm')}<i>${g.got[id] ? '✓' : ''}</i></span>`).join(''), true);
    set('#dgFeed', dg.feed.slice(-5).map(f => `<p class="${f.cls}">${esc(f.tx)}</p>`).join(''), true);
    const box = $('#dgBox'); if (box) box.classList.toggle('got', !!g.got[me.id]);
    if (left <= 0 && (role === 'host' || amDr || el > g.dur + 6) && fx.once('dgend:' + dg.key)) { const n = g.rno; saveSure(st => (st.g.rno !== n ? false : dgEnd(st))); }
    if (role === 'host') { // 电脑有时会猜到
      if (!dg.bot) dg.bot = Object.fromEntries(g.ids.filter(isBot).map(id => [id, Math.random() < 0.7 ? 14 + Math.random() * 45 : 1e9]));
      for (const [id, t] of Object.entries(dg.bot)) if (el > t && !g.got[id]) { dg.bot[id] = 1e9; save(st => dgGot(st, id)); }
    }
  }
  GAMES.draw = {
    icon: '🎨', name: '你画我猜', sub: '一个人画，大家抢着猜', how: '轮流一个人画，其他人打字猜。越早猜到分越高；有人猜到，画的人也有分。每个人画一次。', tags: ['派对'], color: '#3aa0c8', min: 2, max: 12, chips: false, full: true,
    defaults: { dur: 70 },
    settings(V) { const o = gopt(V, 'draw'); return `<label>每一轮画多久</label><div class="seg">${[45, 70, 100].map(d => `<button class="${o.dur === d ? 'on' : ''}" data-opt="draw:dur:${d}">${d} 秒</button>`).join('')}</div>${wordsBox(V)}`; },
    start(st, ids) { st.g = { ids, order: shuffle(ids.filter(id => !isBot(id))), di: 0, dur: gopt(st, 'draw').dur || 70, pts: {}, used: [], rno: 0, t0: rNow() }; dgRound(st); return st.g; },
    stop: dgStop,
    view(st, pid) { const g = st.g, see = pid === dgDrawer(g) || g.ph === 'show' || g.ph === 'over'; return { ...g, word: see ? g.word : null, opts: pid === dgDrawer(g) ? g.opts : null }; },
    onMsg(m) {
      if (!dg) return;
      if (m.t === 'ds') { let s = dg.strokes[m.i]; if (!s || m.n) s = dg.strokes[m.i] = { c: m.c, w: m.w, p: [] }; const from = s.p.length; s.p.push(...m.p); dgSeg(s, from); }
      if (m.t === 'du') { dg.strokes.pop(); dgRedraw(); }
      if (m.t === 'dc') { dg.strokes = []; dgRedraw(); }
      if (m.t === 'dg') { dgFeed(`${pname(m.id)}：${String(m.tx).slice(0, 14)}`); }
      const amDr = S && S.g && dgDrawer(S.g) === me.id, on = S && S.g && S.g.ph === 'draw';
      if (m.t === 'dq' && on && (!m.k || m.k === dg.key) && (m.d ? !amDr && dg.strokes.length && S.g.ids.find(id => id !== dgDrawer(S.g) && !isBot(id) && online.has(id)) === me.id : amDr && dg.full && (m.k || dg.strokes.length))) dgAll();
      if (m.t === 'dh' && on && m.k === dg.key && !amDr) { const [n, l] = dgN(); if (n !== m.n || l !== m.m) dgAsk(performance.now()); }
      if (m.t === 'da' && on && m.k === dg.key && (!amDr || (!dg.full && !dg.strokes.length))) { dg.strokes = m.s.map(([c, w, p]) => ({ c, w, p })); dg.full = true; dgRedraw(); }
    },
    acts: {
      pick(w, own) { w = String(w || '').trim().slice(0, 10); if (!w) return; save(st => { const g = st.g; if (g.ph !== 'pick' || dgDrawer(g) !== me.id || (!g.opts.includes(w) && !own)) return false; g.word = w; g.used.push(w); g.ph = 'draw'; g.at = rNow(); }); },
      got() { save(st => dgGot(st, me.id)); },
      next() { save(st => dgNext(st)); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', dr = dgDrawer(g), amDr = dr === V.you, inGame = g.ids.includes(V.you);
      const head = `<div class="dg-h"><span class="dg-t" id="dgT">${g.ph === 'draw' ? g.dur : ''}</span><b id="dgW">${g.ph === 'pick' ? '选词中…' : amDr || g.ph === 'show' ? esc(g.word || '') : ''}</b><span class="dg-who">第 ${g.rno} / ${g.order.length} 轮　${esc(pname(dr))} 画</span></div>`;
      let body, bar;
      if (g.ph === 'over') {
        const rank = dgRank(g);
        body = `<div class="mini-list"><h3 class="podium">🏆 ${esc(pname(rank[0]))} 赢了</h3>${rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.pts[id] || 0} 分</b></div>`).join('')}</div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="dgAgain">再来一轮</button><button class="btn big" id="dgLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      } else if (g.ph === 'pick') {
        body = amDr ? `<div class="dg-pick"><h3>你来画！选一个词</h3>${g.opts.map(w => `<button class="btn big" data-dgw="${esc(w)}">${esc(w)}</button>`).join('')}<div class="dg-own"><input id="dgOwn" maxlength="10" placeholder="或者自己出题…" autocomplete="off"><button class="btn" id="dgOwnGo">用这个</button></div><p class="hint center">20 秒没选就自动选第一个</p></div>` : `<div class="dg-pick"><div class="dg-big">🎨</div><h3>${esc(pname(dr))} 在选词</h3><p class="hint center">准备好，等一下抢着猜</p></div>`;
        bar = `<div class="wait">${amDr ? '只可以画图，不可以写字' : '猜到越早，分越高'}</div>${isHost && !amDr ? `<button class="link" id="dgSkip">他不在，跳过他</button>` : ''}`;
      } else {
        const tools = amDr && g.ph === 'draw' ? `<div class="dg-tools">${DG_COL.map((c, i) => `<button class="dg-c nohold" data-dgc="${i}" style="--c:${c}">${i === 6 ? '擦' : ''}</button>`).join('')}<button class="dg-b nohold" id="dgW1">细</button><button class="dg-b nohold" id="dgW2">粗</button><button class="dg-b nohold" id="dgUndo">↩</button><button class="dg-b nohold" id="dgClr">清</button></div>` : '';
        const res = g.ph === 'show' ? `<div class="dg-res">${g.ids.filter(id => g.gain[id]).sort((a, b) => g.gain[b] - g.gain[a]).map(id => `<span>${avatar(id, 'sm')}<i>+${g.gain[id]}</i></span>`).join('') || '<em>没有人猜到</em>'}</div>` : `<div class="dg-feed" id="dgFeed"></div><div class="dg-ppl" id="dgPpl"></div>`;
        // 猜的人：打字的格子放在画的上面（键盘弹出来也看得到画）
        const inp = g.ph === 'draw' && !amDr && inGame ? `<div class="dg-in" id="dgBox"><input id="dgIn" maxlength="12" placeholder="猜是什么…" autocomplete="off" enterkeyhint="send"><button class="btn gold" id="dgSend">猜</button><div class="dg-ok">✓ 你猜到了！等其他人</div></div>` : '';
        body = `${inp}<div class="dg-board ${amDr && g.ph === 'draw' ? 'mine' : ''}" id="dgBoard"></div>${tools}${res}`;
        if (g.ph === 'show') bar = isHost ? `<button class="btn gold big" id="dgNext">${g.di >= g.order.length - 1 ? '看总成绩' : '下一个人画'}</button>` : `<div class="wait">答案是「${esc(g.word || '')}」</div>`;
        else bar = amDr ? `<div class="wait">你在画「${esc(g.word || '')}」<small>不可以写字、不可以讲出来</small></div>` : inGame ? `<div class="wait">越早猜到，分越高</div>` : `<div class="wait">这局你在旁边看</div>`;
      }
      return {
        html: `<div class="smain draw">${g.ph === 'over' ? '' : head}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          const d = dgSetup(V), bd = $('#dgBoard'); if (bd) bd.appendChild(d.canvas);
          d.last = {};
          on('dgOwnGo', () => { const v = ($('#dgOwn') || {}).value || ''; if (!v.trim()) return fx.toast('先打一个词'); sfx.ok(); A.pick(v, true); });
          $$('[data-dgw]').forEach(b => (b.onclick = () => { sfx.ok(); A.pick(b.dataset.dgw); }));
          const paint = () => $$('[data-dgc]').forEach(b => b.classList.toggle('on', +b.dataset.dgc === d.col)); paint();
          $$('[data-dgc]').forEach(b => (b.onpointerdown = () => { d.col = +b.dataset.dgc; paint(); sfx.tap(); }));
          const wsel = () => { const a = $('#dgW1'), b = $('#dgW2'); if (a) { a.classList.toggle('on', d.w === 5); b.classList.toggle('on', d.w === 12); } }; wsel();
          on('dgW1', () => { d.w = 5; wsel(); }); on('dgW2', () => { d.w = 12; wsel(); });
          on('dgUndo', () => { d.strokes.pop(); dgRedraw(); bcast({ t: 'du' }); }); on('dgClr', () => { d.strokes = []; dgRedraw(); bcast({ t: 'dc' }); });
          const send = () => {
            const inp = $('#dgIn'); if (!inp) return; const tx = dgNorm(inp.value); if (!tx) return; inp.value = '';
            const w = dgNorm(S.g.word);
            if (tx === w || (w.length > 1 && tx.includes(w))) { sfx.win(); fx.confetti(30); dgFeed('✓ 你猜对了！', 'ok'); d.seen[me.id] = 1; A.got(); inp.blur(); }
            else { const near = [...tx].filter(ch => w.includes(ch)).length >= Math.max(1, Math.ceil(w.length / 2)); dgFeed(`你：${tx}${near ? '（很接近了！）' : ''}`, near ? 'near' : ''); bcast({ t: 'dg', id: me.id, tx }); sfx.tap(); }
          };
          on('dgSend', send); const inp = $('#dgIn'); if (inp) inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
          on('dgNext', A.next); on('dgSkip', () => confirm('跳过 ' + pname(dr) + '？') && A.next()); on('dgAgain', lobby.start); on('dgLobby', lobby.toLobby);
          if (g.ph === 'draw' && fx.once('dg:' + d.key + ':go')) sfx.go();
          if (g.ph === 'show' && fx.once('dg:' + d.key + ':show')) { sfx.flip(); if (g.gain[V.you]) sfx.win(); }
          if (g.ph === 'over' && fx.once('dg:' + V.gid + ':over')) { if (dgRank(g)[0] === V.you && g.ids.length > 1) { sfx.big(); fx.confetti(); } else sfx.win(); }
          if (isHost && g.ph === 'show' && fx.once('dg:' + d.key + ':auto')) setTimeout(() => { if (S && S.game === 'draw' && S.g.ph === 'show' && S.g.rno === g.rno) A.next(); }, 6000);
          dgTick();
        },
      };
    },
  };

  // ═════════ 飞飞鸟大乱斗 ═════════
  // 点一下飞一下，穿过水管。全部人同时飞同一条路，看得到别人的鸟。飞最远的赢。
  // 每台手机只算自己的鸟（网络慢也不会冤枉死），别人的鸟照同一个物理自己推算。
  const FL = { G: 1500, UP: -440, R: 13, H: 640, GAPX: 250, FIRST: 560, PW: 58 };
  FL.x = t => 150 * t + 2.2 * t * t; // 越飞越快
  FL.pipes = seed => { const r = rng32(seed), out = []; let c = 320; for (let i = 0; i < 500; i++) { c = clamp(c + (r() - 0.5) * 330, 150, 490); out.push({ x: FL.FIRST + i * FL.GAPX, c, gap: Math.max(128, 195 - i * 1.6) }); } return out; };
  FL.hit = (pipes, x, y) => {
    if (y + FL.R >= FL.H) return true;
    const i = Math.floor((x + FL.R - FL.FIRST) / FL.GAPX); if (i < 0) return false;
    for (const p of [pipes[i], pipes[i + 1]]) if (p && x + FL.R > p.x && x - FL.R < p.x + FL.PW && (y - FL.R < p.c - p.gap / 2 || y + FL.R > p.c + p.gap / 2)) return true;
    return false;
  };
  FL.score = x => Math.max(0, Math.floor((x - FL.FIRST - FL.PW) / FL.GAPX) + 1);
  let fl = null;
  function flStop() { if (fl) { cancelAnimationFrame(fl.raf); window.removeEventListener('keydown', fl.kd); fl = null; } }
  const flRank = g => g.ids.slice().sort((a, b) => ((g.results || {})[b] || 0) - ((g.results || {})[a] || 0));
  function flFlap() {
    if (!fl || !fl.me || !fl.me.alive || performance.now() < fl.local) return;
    fl.me.vy = FL.UP; fl.me.go = true; sfx.tap(); bcast({ t: 'fp', id: me.id, y: Math.round(fl.me.y), vy: FL.UP }); fl.sent = performance.now();
  }
  function flSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed;
    if (fl && fl.key === key) return fl;
    flStop();
    const canvas = document.createElement('canvas');
    fl = { key, canvas, local: fx.cd('flap:' + key, 3600), pipes: FL.pipes(g.seed), me: g.ids.includes(me.id) ? { y: 300, vy: 0, alive: true, x: 0 } : null, rem: {}, bots: {}, dead: {}, sent: 0, botSent: 0, ended: false, c: 9, last: performance.now(), stars: Array.from({ length: 40 }, () => [Math.random(), Math.random() * 0.7, Math.random()]) };
    const el0 = (performance.now() - fl.local) / 1000, old = rel.get('flap:' + key); // 重开网页：谁撞了、飞多远都还在；自己还没撞就从洞口中间接着飞，先给 1.5 秒
    if (el0 > 0) {
      const x0 = FL.x(el0), p = fl.pipes[Math.max(0, Math.floor((x0 - FL.R - FL.FIRST - FL.PW) / FL.GAPX) + 1)]; if (old) fl.dead = old;
      if (fl.me && fl.dead[me.id] != null) { fl.me.alive = false; fl.me.x = fl.dead[me.id]; bcast({ t: 'fd', id: me.id, x: fl.me.x }); } else if (fl.me && p) { fl.me.y = p.c; fl.safe = performance.now() + 1500; }
      for (const id of g.ids) if (id !== me.id && fl.dead[id] == null) fl.rem[id] = { y: p ? p.c : 300, vy: 0, at: performance.now(), lx: x0 };
    }
    if (role === 'host' && el0 <= 0) g.ids.filter(isBot).forEach((id, i) => (fl.bots[id] = { y: 300 + (i % 5) * 14 - 28, vy: 0, alive: true, x: 0, off: (Math.random() - 0.5) * 26, bad: 0, seen: -1, skill: 0.02 + Math.random() * 0.05 }));
    canvas.onpointerdown = e => { e.preventDefault(); flFlap(); };
    fl.kd = e => { if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); flFlap(); } }; window.addEventListener('keydown', fl.kd);
    const loop = () => {
      if (!fl || fl.key !== key) return;
      const G = S && S.phase === 'play' && S.game === 'flap' && S.g; if (!G) return;
      const now = performance.now(), dt = Math.min(0.034, (now - fl.last) / 1000); fl.last = now;
      const t = Math.max(0, (now - fl.local) / 1000), x = FL.x(t);
      const c = Math.ceil((fl.local - now) / 1000); if (c !== fl.c && c >= 0 && c <= 3) { fl.c = c; if (c > 0) sfx.tick(); else sfx.go(); }
      if (now >= fl.local && G.ph === 'run') {
        const step = (b, mine) => {
          b.vy += FL.G * dt; b.y += b.vy * dt; if (b.y < FL.R) { b.y = FL.R; b.vy = 0; }
          if (FL.hit(fl.pipes, x, b.y)) { b.alive = false; b.x = x; fl.dead[mine ? me.id : b.id] = x; rel.put('flap:' + key, () => fl.dead, 1); return true; }
        };
        rel.put('flap:' + key, () => fl.dead);
        if (fl.me && fl.me.alive && !fl.me.go && (t < 1.3 || now < fl.safe)) { /* 开始 1.3 秒内还没点：先浮着，不会一开始就掉下去 */ }
        else if (fl.me && fl.me.alive) {
          if (step(fl.me, true)) { sfx.die(); fx.shake('#flcv'); fx.vib(120); bcast({ t: 'fd', id: me.id, x: Math.round(x) }); }
          else if (now - fl.sent > 900) { fl.sent = now; bcast({ t: 'fp', id: me.id, y: Math.round(fl.me.y), vy: Math.round(fl.me.vy) }); }
        }
        if (role === 'host') for (const id of G.ids) if (isBot(id) && !fl.bots[id] && fl.dead[id] == null) { const p = fl.pipes[Math.max(0, Math.floor((x - FL.R - FL.FIRST - FL.PW) / FL.GAPX) + 1)]; fl.bots[id] = { y: p.c, vy: 0, alive: true, x: 0, off: 0, bad: 0, seen: -1, skill: 0.045 }; } // 刚接手当房主：还没撞的电脑换我来飞（从下一个洞口中间接下去）
        if (role !== 'host') for (const id in fl.bots) delete fl.bots[id];
        for (const [id, b] of Object.entries(fl.bots)) { // 电脑：低过洞口中间就飞一下，偶尔会失误
          if (!b.alive) continue; b.id = id;
          const i = Math.max(0, Math.floor((x - FL.R - FL.FIRST - FL.PW) / FL.GAPX) + 1), p = fl.pipes[i];
          if (i !== b.seen) { b.seen = i; if (Math.random() < b.skill + i * 0.004) b.bad = now + 420; }
          if (now > b.bad && b.y > p.c + 20 + b.off && b.vy > -120) b.vy = FL.UP;
          if (step(b, false)) bcast({ t: 'fd', id, x: Math.round(x) });
        }
        if (role === 'host' && now - fl.botSent > 170 && Object.keys(fl.bots).length) { fl.botSent = now; bcast({ t: 'fb', b: Object.entries(fl.bots).filter(([, b]) => b.alive).map(([id, b]) => [id, Math.round(b.y), Math.round(b.vy)]) }); }
        // 全部人都撞了（或者 6 秒没消息）：房主算成绩
        const alive = id => (id === me.id ? fl.me && fl.me.alive : fl.bots[id] ? fl.bots[id].alive : fl.dead[id] == null && fl.rem[id] && now - fl.rem[id].at < 6000);
        if (role === 'host' && !fl.ended && t > 1.5 && !G.ids.some(alive)) {
          fl.ended = true; const res = Object.fromEntries(G.ids.map(id => [id, Math.round(fl.dead[id] != null ? fl.dead[id] : fl.rem[id] ? fl.rem[id].lx || 0 : 0)]));
          setTimeout(() => saveSure(st => { const gg = st.g; if (st.game !== 'flap' || gg.seed !== G.seed || gg.ph === 'done') return false; gg.ph = 'done'; gg.results = res; if (gg.ids.length > 1) award(st, flRank(gg)); }), 1100);
        }
      }
      flDraw(G, now, t, x);
      fl.raf = requestAnimationFrame(loop);
    };
    fl.raf = requestAnimationFrame(loop);
    return fl;
  }
  function flDraw(g, now, t, x) {
    const c = fl.canvas, ctx = c.getContext('2d'), W = c.clientWidth, Hc = c.clientHeight; if (!W || !Hc) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(Hc * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(Hc * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sc = Hc / (FL.H + 40), bx = Math.min(W * 0.3, 150), X = wx => bx + (wx - x) * sc, Y = wy => wy * sc;
    lk2FlapBg(ctx, W, Hc, Math.round(Y(FL.H))); // 背景、水管、鸟的样子在 look_2.js
    const i0 = Math.max(0, Math.floor((x - bx / sc - FL.FIRST) / FL.GAPX) - 1);
    for (let i = i0; i < i0 + 8; i++) { // 水管
      const p = fl.pipes[i]; if (!p) break; const px = X(p.x), pw = FL.PW * sc; if (px > W + 10) break;
      const top = Y(p.c - p.gap / 2), bot = Y(p.c + p.gap / 2);
      lk2Pipe(ctx, px, pw, top, bot, Y(FL.H), sc);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `700 ${Math.round(13 * sc)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, px + pw / 2, bot + 34 * sc);
    }
    const bird = (id, wx, wy, vy, alive, mine) => {
      const px = X(wx), py = Y(Math.min(wy, FL.H - FL.R)), r = FL.R * sc * (mine ? 1.15 : 1); if (px < -30 || px > W + 30) return;
      ctx.save(); ctx.translate(px, py); ctx.globalAlpha = mine ? 1 : alive ? 0.62 : 0.3;
      if (!mine && g.ids.length <= 6) { ctx.fillStyle = '#fff'; ctx.font = '600 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(pname(id).slice(0, 5), 0, -r - 4); }
      ctx.rotate(alive ? clamp(vy / 700, -0.5, 1.1) : 1.5);
      lk2Bird(ctx, id, r, alive, mine, now, fl.key);
      ctx.restore();
    };
    let aliveN = 0;
    for (const id of g.ids) {
      if (id === me.id) continue;
      const b = fl.bots[id], r = fl.rem[id], dx = fl.dead[id];
      if (dx != null) { bird(id, dx, FL.H - FL.R, 0, false, false); continue; }
      if (b) { aliveN++; bird(id, x, b.y, b.vy, true, false); }
      else if (r) { const tau = (now - r.at) / 1000; aliveN++; bird(id, x, clamp(r.y + r.vy * tau + 0.5 * FL.G * tau * tau, FL.R, FL.H - FL.R), r.vy + FL.G * tau, true, false); }
      else if (now < fl.local + 1500) { aliveN++; bird(id, x, 300, 0, true, false); }
    }
    if (fl.me) { if (fl.me.alive) aliveN++; bird(me.id, fl.me.alive ? x : fl.me.x, now < fl.local ? 300 + Math.sin(now / 200) * 8 : fl.me.y, fl.me.vy, fl.me.alive, true); if (now < fl.local) fl.me.y = 300 + Math.sin(now / 200) * 8; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    const myX = fl.me && !fl.me.alive ? fl.me.x : x, sco = FL.score(myX);
    ctx.font = '900 46px sans-serif'; ctx.strokeText(sco, W / 2, 14); ctx.fillText(sco, W / 2, 14);
    ctx.font = '600 13px sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#cfe8d6'; ctx.fillText(`还在飞 ${aliveN} / ${g.ids.length}`, W - 12 - nzAt(1), 14);
    ctx.textAlign = 'center';
    if (now < fl.local) { ctx.font = '900 84px sans-serif'; ctx.fillStyle = '#ffe08a'; ctx.textBaseline = 'middle'; ctx.strokeText(Math.max(1, Math.ceil((fl.local - now) / 1000)), W / 2, Hc * 0.4); ctx.fillText(Math.max(1, Math.ceil((fl.local - now) / 1000)), W / 2, Hc * 0.4); ctx.font = '600 15px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('点屏幕飞一下，穿过水管', W / 2, Hc * 0.4 + 64); }
    else if (fl.me && !fl.me.alive && g.ph === 'run') { ctx.font = '800 20px sans-serif'; ctx.fillStyle = '#ff9a7a'; ctx.textBaseline = 'middle'; ctx.strokeText(`你撞了，过了 ${sco} 根。看他们飞`, W / 2, Hc * 0.24); ctx.fillText(`你撞了，过了 ${sco} 根。看他们飞`, W / 2, Hc * 0.24); }
  }
  GAMES.flap = {
    icon: '🐤', name: '飞飞鸟', sub: '点一下飞一下，看谁飞最远', how: '点屏幕飞一下，穿过水管。全部人同时飞同一条路，看得到别人的鸟。撞到就出局，飞最远的赢。', tags: ['动作'], color: '#e0a92b', min: 1, max: 12, chips: false, full: true,
    start(st, ids) { return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'run', results: null }; },
    view(st) { return st.g; },
    stop: flStop,
    onMsg(m) {
      if (!fl) return; const now = performance.now(), x = FL.x(Math.max(0, (now - fl.local) / 1000));
      if (m.t === 'fp' && m.id !== me.id) fl.rem[m.id] = { y: m.y, vy: m.vy, at: now, lx: x };
      if (m.t === 'fb' && role !== 'host') for (const [id, y, vy] of m.b) fl.rem[id] = { y, vy, at: now, lx: x };
      if (m.t === 'fd' && m.id !== me.id && !(role === 'host' && fl.bots[m.id])) { if (fl.dead[m.id] == null) { fl.dead[m.id] = m.x; rel.put('flap:' + fl.key, () => fl.dead, 1); sfx.pop(); } }
    },
    render(V) {
      const g = V.g, done = g.ph === 'done', res = g.results || {}, rank = flRank(g);
      const end = done ? `<div class="endcard"><h3>🏆 ${esc(pname(rank[0]))} 飞最远</h3><div class="sub">过了几根水管</div>
        ${rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${FL.score(res[id] || 0)} 根</b></div>`).join('')}
        <div style="flex:1"></div>${role === 'host' ? `<button class="btn gold big" id="flAgain">再来一局</button><button class="btn" id="flLobby">回大厅换游戏</button>` : `<div class="wait">等房主开下一局</div>`}</div>` : '';
      return {
        html: `<div class="cv" id="flcv">${end}</div>`, bind() {
          const s = flSetup(V), cv = $('#flcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          on('flAgain', lobby.start); on('flLobby', lobby.toLobby);
          if (done && fx.once('fldone:' + s.key)) { if (rank[0] === V.you && g.ids.length > 1) { sfx.big(); fx.confetti(); } else sfx.win(); }
        },
      };
    },
  };

  // ═════════ 红蓝密码（两队猜词对战）═════════
  // 桌上 25 个词。每队一个队长，只有队长知道哪些词是自己队的。队长给「一个词 + 一个数字」当线索，队员照线索点词。
  // 点到自己队的继续猜；点到路人或对方的，回合结束；点到炸弹词，整队马上输。先把自己队的词全部找出来的赢。
  const CD_WORDS = ('苹果 香蕉 西瓜 榴莲 椰子 辣椒 鸡蛋 面包 咖啡 奶茶 啤酒 冰块 火锅 寿司 月饼 蛋糕 巧克力 盐 糖 米饭 '
    + '老虎 大象 猴子 企鹅 蛇 乌龟 蝴蝶 鲨鱼 章鱼 猫 狗 猪 兔子 鸭子 蜘蛛 蚊子 恐龙 熊猫 鳄鱼 蝙蝠 老鼠 蜜蜂 马 牛 鹰 '
    + '雨伞 眼镜 手机 电脑 电视 冰箱 风扇 钥匙 牙刷 马桶 剪刀 灯泡 吉他 钢琴 足球 篮球 飞机 火车 轮船 火箭 汽车 巴士 '
    + '书包 帽子 拖鞋 手表 戒指 蜡烛 气球 风筝 麻将 骰子 红包 灯笼 鞭炮 口罩 耳机 相机 梯子 锤子 钱包 镜子 枕头 地图 '
    + '医院 学校 厕所 电梯 夜市 机场 银行 监狱 教堂 庙 沙滩 森林 沙漠 火山 瀑布 岛 桥 城堡 农场 动物园 戏院 '
    + '月亮 太阳 星星 彩虹 闪电 雪 雨 风 云 海 河 山 火 冰 金 银 钻石 石头 '
    + '警察 医生 厨师 老师 司机 国王 公主 海盗 忍者 僵尸 鬼 外星人 超人 小偷 新娘 婴儿 老板 歌手 '
    + '心 眼睛 牙齿 骨头 血 头发 手 脚 梦 时间 音乐 电影 游戏 魔术 婚礼 假期 考试 比赛 战争 秘密 密码 网络 电 油').split(' ');
  const cdTeamIds = (g, t) => g.ids.filter(id => g.team[id] === t);
  const cdLeft = (g, t) => g.key.filter((k, i) => k === t && !g.rev[i]).length;
  function cdWin(st, t, why) { const g = st.g; g.ph = 'over'; g.winner = t; g.why = why; awardTeam(st, cdTeamIds(g, t)); }
  function cdClue(st, id, w, n) {
    const g = st.g; w = String(w || '').trim().slice(0, 10); n = clamp(Math.round(n) || 1, 1, 9);
    if (g.ph !== 'clue' || g.cap[g.turn] !== id || !w) return false;
    if (g.words.some(x => x === w)) return false; // 线索不可以是桌上的词
    g.clue = { w, n }; g.left = n + 1; g.ph = 'guess'; g.hist.push({ t: g.turn, w, n }); g.at = rNow();
  }
  function cdPass(st) { const g = st.g; g.turn = 1 - g.turn; g.ph = 'clue'; g.clue = null; g.at = rNow(); }
  function cdGuess(st, id, i) {
    const g = st.g;
    if (g.ph !== 'guess' || g.team[id] !== g.turn || id === g.cap[g.turn] || g.rev[i] || i < 0 || i > 24) return false;
    g.rev[i] = true; g.lastPick = { i, by: id, k: g.key[i], n: (g.lastPick ? g.lastPick.n : 0) + 1 };
    const k = g.key[i];
    if (k === 3) return cdWin(st, 1 - g.turn, 'bomb');
    if (!cdLeft(g, 0)) return cdWin(st, 0, 'all');
    if (!cdLeft(g, 1)) return cdWin(st, 1, 'all');
    if (k !== g.turn) return cdPass(st);
    g.left -= 1; if (g.left <= 0) cdPass(st);
  }
  let cdT = 0;
  GAMES.code = {
    icon: '🕶️', name: '红蓝密码', sub: '两队猜词，队长给线索', how: '分红蓝两队，每队一个队长。队长看得到哪些词是自己队的，给「一个词 + 数字」当线索；队员照线索点词。先找完自己队的词就赢，点到炸弹词马上输。', tags: ['合作', '派对'], color: '#7a4fd6', settings(V) { return wordsBox(V); }, min: 4, max: 12, chips: false, full: true,
    start(st, ids) {
      const order = teamOrder(st, ids); // 照准备画面选的队；真人先排，队长尽量是真人
      const team = {}; order.forEach((id, i) => (team[id] = i % 2));
      const first = Math.random() < 0.5 ? 0 : 1, key = shuffle([...Array(9).fill(first), ...Array(8).fill(1 - first), ...Array(7).fill(2), 3]);
      return { ids: order, team, cap: [order[0], order[1]], words: shuffle([...shuffle(myWords(st)).slice(0, 12), ...shuffle(CD_WORDS)].filter((w, i, a) => a.indexOf(w) === i).slice(0, 25)), key, rev: Array(25).fill(false), turn: first, first, ph: 'clue', clue: null, left: 0, hist: [], winner: null, at: rNow(), t0: rNow() };
    },
    stop() { clearInterval(cdT); cdT = 0; },
    view(st, pid) { const g = st.g, all = g.ph === 'over' || g.cap.includes(pid); return { ...g, rem: [cdLeft(g, 0), cdLeft(g, 1)], key: g.key.map((k, i) => (all || g.rev[i] ? k : null)) }; },
    acts: {
      clue(w, n) { save(st => cdClue(st, me.id, w, n)); },
      guess(i) { save(st => cdGuess(st, me.id, i)); },
      pass() { save(st => { const g = st.g; if (g.ph !== 'guess' || g.team[me.id] !== g.turn || me.id === g.cap[g.turn]) return false; cdPass(st); }); },
      skip() { const t = S.g.turn, h = S.g.ph; /* 他们刚好自己停了 / 给了线索，就不可以再跳一次 */ save(st => { const g = st.g; if (g.ph === 'over' || g.turn !== t || g.ph !== h) return false; cdPass(st); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', my = g.team[V.you], inGame = my != null, amCap = g.cap.includes(V.you), over = g.ph === 'over';
      const myTurn = inGame && my === g.turn, K = `code:${V.gid}`, TN = ['红队', '蓝队'], TC = ['red', 'blue'];
      if (ui.cdK !== K + ':' + g.hist.length + ':' + g.ph) { ui.cdK = K + ':' + g.hist.length + ':' + g.ph; ui.cdSel = -1; }
      if (ui.cdN == null) ui.cdN = 2;
      const canPick = !over && g.ph === 'guess' && myTurn && !amCap;
      const cards = g.words.map((w, i) => {
        const k = g.key[i], rev = g.rev[i], cls = k == null ? '' : ['red', 'blue', 'neu', 'bomb'][k];
        return `<button class="cd-c nohold ${rev ? 'rev' : ''} ${cls} ${ui.cdSel === i ? 'sel' : ''} ${w.length > 2 ? 'long' : ''}" data-cd="${i}" ${rev ? `style="--eo:-${Math.round(fx.t(K + ':r:' + i))}ms"` : ''}><span>${esc(w)}</span>${k === 3 && (rev || amCap || over) ? '<i>💣</i>' : ''}</button>`;
      }).join('');
      const tm = t => `<div class="cd-t ${TC[t]} ${g.turn === t && !over ? 'on' : ''} ${my === t ? 'mine' : ''}"><b>${TN[t]}　剩 ${g.rem[t]}</b><span>${cdTeamIds(g, t).map(id => `<i class="${id === g.cap[t] ? 'cap' : ''} ${id === V.you ? 'me' : ''}">${id === g.cap[t] ? '👑' : ''}${esc(pname(id))}</i>`).join('')}</span></div>`;
      let mid, bar;
      if (over) mid = `<div class="cd-mid ${TC[g.winner]}"><b>${g.winner === 0 ? '🔴 红队' : '🔵 蓝队'}赢了！</b><span>${g.why === 'bomb' ? '对方点到了炸弹词 💣' : '全部找到了'}</span></div>`;
      else if (g.ph === 'clue') mid = `<div class="cd-mid ${TC[g.turn]}"><span>${TN[g.turn]}队长 ${esc(pname(g.cap[g.turn]))} 在想线索…</span></div>`;
      else mid = `<div class="cd-mid ${TC[g.turn]}"><span>${TN[g.turn]}的线索</span><b class="popin" style="--eo:-${Math.round(fx.t(ui.cdK))}ms">${esc(g.clue.w)}　${g.clue.n}</b><span>还可以猜 ${g.left} 次</span></div>`;
      if (over) bar = isHost ? `<div class="row2"><button class="btn gold big" id="cdAgain">再来一局（重新分队）</button><button class="btn big" id="cdLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      else if (g.ph === 'clue' && myTurn && amCap) bar = `<div class="cd-in"><input id="cdW" maxlength="8" placeholder="线索（一个词）" autocomplete="off" value="${esc(ui.cdW || '')}"><div class="lr-step"><button id="cdM" class="nohold">−</button><b id="cdNv">${ui.cdN}</b><button id="cdP" class="nohold">+</button></div></div><button class="btn gold big" id="cdGo">给线索</button><p class="hint center">数字 = 这个线索指几个词。不可以直接讲桌上的词。</p>`;
      else if (canPick) bar = ui.cdSel >= 0 ? `<div class="row2"><button class="btn gold big" id="cdPick">就是「${esc(g.words[ui.cdSel])}」</button><button class="btn big" id="cdEnd">不猜了</button></div>` : `<div class="wait">点一个词<small>跟队友商量好再点</small></div><button class="link" id="cdEnd">不猜了，换对方</button>`;
      else bar = `<div class="wait">${!inGame ? '这局你在旁边看' : g.ph === 'clue' ? (myTurn ? '等你们队长给线索' : '对方队长在想线索') : myTurn ? '你是队长：看队员猜，不可以给提示' : '对方在猜'}</div>${isHost ? `<button class="link" id="cdSkip">卡住了，跳过这回合</button>` : ''}`;
      return {
        html: `<div class="smain code ${amCap || over ? 'key' : ''}"><div class="cd-teams">${tm(0)}${tm(1)}</div>${mid}<div class="cd-grid ${canPick ? 'pick' : ''}">${cards}</div>${amCap && !over ? '<p class="cd-tip">你是队长，看得到颜色：红 / 蓝 / 灰是路人 / 💣 是炸弹词</p>' : ''}</div><div class="bar">${bar}</div>`,
        bind() {
          on('cdAgain', lobby.start); on('cdLobby', lobby.toLobby); on('cdSkip', () => confirm('跳过这个回合？') && A.skip());
          const w = $('#cdW'); if (w) w.oninput = () => (ui.cdW = w.value);
          const nv = d => { ui.cdN = clamp(ui.cdN + d, 1, 9); const e = $('#cdNv'); if (e) e.textContent = ui.cdN; sfx.tap(); };
          on('cdM', () => nv(-1)); on('cdP', () => nv(1));
          on('cdGo', () => { const tx = (ui.cdW || '').trim(); if (!tx) return fx.toast('先打一个词当线索'); if (g.words.includes(tx)) return fx.toast('不可以用桌上的词'); ui.cdW = ''; sfx.ok(); A.clue(tx, ui.cdN); });
          $$('[data-cd]').forEach(b => (b.onclick = () => { const i = +b.dataset.cd; if (!canPick || g.rev[i]) return; ui.cdSel = ui.cdSel === i ? -1 : i; sfx.tap(); render(); }));
          on('cdPick', () => { const i = ui.cdSel; ui.cdSel = -1; if (i >= 0) { sfx.flip(); A.guess(i); } }); on('cdEnd', A.pass);
          if (g.lastPick && fx.once(K + ':p:' + g.lastPick.n)) { const k = g.lastPick.k; if (k === 3) { sfx.boom(); fx.shake(); fx.flash(); } else if (k === g.team[g.lastPick.by]) sfx.ok(); else sfx.err(); }
          if (g.ph === 'guess' && fx.once(ui.cdK + ':c')) sfx.go();
          if (myTurn && !over && fx.once(ui.cdK + ':me') && (g.ph === 'clue') === amCap) fx.vib(50);
          if (over && fx.once(K + ':over')) setTimeout(() => { if (my === g.winner) { sfx.big(); fx.confetti(); } else sfx.lose(); }, 500);
          // 电脑：当队长就乱给线索；整队没有真人队员就乱猜一个（只是让游戏走得下去）
          if (isHost && !cdT) cdT = setInterval(() => {
            const s = S && S.phase === 'play' && S.game === 'code' && S.g; if (!s || s.ph === 'over' || rNow() - s.at < 2200) return;
            const cap = s.cap[s.turn], guessers = cdTeamIds(s, s.turn).filter(id => id !== cap);
            if (s.ph === 'clue' && isBot(cap)) save(st => cdClue(st, cap, '随便猜', 1));
            else if (s.ph === 'guess' && guessers.every(isBot) && guessers.length) { const free = s.rev.map((r, i) => (r ? -1 : i)).filter(i => i >= 0), i = free[Math.floor(Math.random() * free.length)]; save(st => (st.g.ph === 'guess' && st.g.left === 1 ? cdPass(st) : cdGuess(st, guessers[0], i))); }
          }, 700);
        },
      };
    },
  };

  // ═════════ 手忙脚乱（全部人合作）═════════
  // 每个人手机上有几个机关，还会收到一个指令（例如「咖喱锅 调到 3」）。但那个机关多半在别人的手机上，所以要大声喊。
  // 做对 +1；超时或乱按（没人要的）= 全队扣一条命。通关模式：每关有时间限制，要在时间内做够数量，越后面机关越多、越难念、越快。
  // 房主的手机当裁判：谁按了什么用广播告诉房主，房主对答案、发新指令。
  const CW_NAMES = ['拉茶机', '咖喱锅', 'Roti 铁板', '冰块桶', 'Milo 恐龙', '椰浆饭锅', '沙爹炭火', '煎蛋锅', '榴莲刀', '吊扇', '收银机', '蚊香', '冷气', '大喇叭', '电视球赛', '辣椒酱', '炒粿条锅', '肉骨茶煲', '叉烧炉', '豆浆机', '洗碗槽', '抽油烟机', '霓虹招牌', '外卖铃', '收音机', '鱼缸', '炸鸡油锅', '蒸笼', '咖啡乌', '奶茶摇摇杯', '糖浆', '煤气桶', 'WiFi', '打包机', '筷子桶', '小费箱', '招财猫', '灭蚊灯', '卡拉 OK', '刨冰机', '烧水壶', '烤面包机', '门铃', '捕鼠器', '发电机', '老板的茶', '椰子机', '榨蔗机'];
  // 难念的名字（第 3 关开始混进来）
  const CW_HARD = ['四十四只石狮子', '黑化肥发灰', '红鲤鱼绿鲤鱼', '吃葡萄不吐皮', '粉红凤凰飞', '牛郎恋刘娘', '螺丝刀扭螺丝', '炸酱面拌面酱', '八百标兵奔北坡', '司机四十四', '灰飞机飞灰', '六十六头牛', '石室诗士', '扁担宽板凳长', '九十九只酒', '刘奶奶买榴莲', '十四是十四', '蓝教练女教练', '鹅过河河渡鹅', '喇嘛和哑巴', '炖冻豆腐', '施氏食狮', '老六捞牛油', '飞鸟飞鸟非飞鸟'];
  const CW_DIR = ['上', '右', '下', '左'], CW_DIRI = ['⬆', '➡', '⬇', '⬅'], CW_COL = ['红', '黄', '蓝', '绿'], CW_COLC = ['#e5483b', '#f2c230', '#2f7fe0', '#3cb562'];
  const CW_TYPES1 = ['btn', 'sw', 'dial', 'dir'], CW_TYPES2 = ['color', 'slide'], CW_TYPES3 = ['hold', 'tap3'];
  const CW_LIVES = 5, CW_STAGE_T = 60;
  const cwText = (c, v) => ({
    btn: `${['拍一下', '按', '敲一下'][c.k % 3]}【${c.name}】`, sw: `${v ? '打开' : '关掉'}【${c.name}】`, dial: `【${c.name}】调到 ${v}`, slide: `把【${c.name}】拉到 ${v}`,
    dir: `把【${c.name}】转到「${CW_DIR[v]}」`, color: `把【${c.name}】换成${CW_COL[v]}色`, hold: `按住【${c.name}】不要放`, tap3: `连按【${c.name}】三下`,
  }[c.type]);
  const cwOnce = t => t === 'btn' || t === 'hold' || t === 'tap3'; // 按了就算，没有「状态」
  function cwOrder(g, id) { // 给一个人发新指令：随便挑一个机关，要它变成跟现在不一样的样子
    const busy = new Set(Object.values(g.ord).map(o => o && o.cid)), all = Object.keys(g.ctl).filter(c => !busy.has(c));
    const other = all.filter(c => g.ctl[c].own !== id), pool = other.length && Math.random() < 0.85 ? other : all; // 多半是别人手机上的机关
    const cid = pool[Math.floor(Math.random() * pool.length)], c = g.ctl[cid]; if (!c) return;
    const cur = g.vals[cid], pickNot = n => shuffle([...Array(n).keys()].filter(v => v !== cur))[0];
    const val = cwOnce(c.type) ? 1 : c.type === 'sw' ? (cur ? 0 : 1) : c.type === 'dial' ? shuffle([1, 2, 3].filter(v => v !== cur))[0] : c.type === 'slide' ? pickNot(5) : pickNot(4);
    g.seq = (g.seq || 0) + 1;
    const dur = g.mode === 'stage' ? Math.max(4.5, 12 - (g.stage - 1) * 1.1 - g.lvl * 0.3) : Math.max(5, 13 - g.lvl * 1.1);
    g.ord[id] = { n: g.seq, cid, val, tx: cwText(c, val), dur };
  }
  const cwPer = g => (g.mode === 'stage' ? Math.min(8, 3 + g.stage) : 4);
  const cwNeed = s => 8 + s * 2;
  function cwSetup(g) { // 发机关：通关模式越后面每人越多机关、越多种、越难念
    const s = g.mode === 'stage' ? g.stage : 2, per = cwPer(g);
    const types = [...CW_TYPES1, ...(s >= 2 ? CW_TYPES2 : []), ...(s >= 3 || g.mode !== 'stage' ? CW_TYPES3 : [])];
    const hard = g.mode === 'stage' && s >= 3, names = shuffle(hard ? [...CW_NAMES, ...CW_HARD, ...CW_HARD] : CW_NAMES), ctl = {}, panel = {}, vals = {}; let k = 0;
    g.ids.forEach(id => {
      panel[id] = []; const ts = shuffle(types.slice());
      for (let j = 0; j < per; j++) { const cid = 'c' + k, type = ts[j % ts.length]; ctl[cid] = { own: id, name: names[k % names.length], type, k }; vals[cid] = type === 'dial' ? 1 : 0; panel[id].push(cid); k++; }
      panel[id] = shuffle(panel[id]);
    });
    Object.assign(g, { ctl, panel, vals, ord: {}, got: 0, lvl: 0, need: g.mode === 'stage' ? cwNeed(g.stage) : 0, st0: rNow() + 1500, tl: g.mode === 'stage' ? CW_STAGE_T : 0 });
    g.humans.forEach(id => { if (!coGone(g, id)) cwOrder(g, id); });
  }
  let cw = null;
  function cwStop() { if (cw) { clearInterval(cw.iv); clearTimeout(cw.holdT); cw = null; } }
  function cwAct(cid, val) { // 我按了我的机关
    if (!cw) return; if (!cwOnce(S.g.ctl[cid].type)) cw.my[cid] = val; sfx.tap(); fx.vib(15);
    if (role === 'host') { cwHost(cid, val, me.id); return; }
    const m = { t: 'cw', c: cid, v: val, by: me.id, n: ++cw.an }; bcast(m);
    if (S.g.ak) cw.pend.push({ m, at: performance.now(), k: 0 }); // 房主是新版（会回「收到」）才补发
  }
  const cwWait = () => Math.max(900, netGap() * 2.2 + 400); // 一来一回最久要多久（人多的时候消息是排队打包发的）
  function cwResend(now) { // 没收到「收到」：再发，最多 2 次
    for (const p of cw.pend) if (now - p.at > cwWait()) { p.at = now; p.k++; p.m.r = p.k; bcast(p.m); }
    cw.pend = cw.pend.filter(p => p.k < 2 || now - p.at < cwWait());
  }
  function cwLoseLife(st, g) { g.lives -= 1; if (g.lives <= 0) cwOver(st, g, 'life'); }
  function cwOver(st, g, why) {
    g.ph = 'over'; g.why = why; g.ord = {};
    st.crewBest = Math.max(st.crewBest || 0, g.mode === 'stage' ? g.stage - 1 : 0);
    if (g.ids.length > 1 && (g.mode === 'stage' ? g.stage > 1 : g.score >= 8)) awardTeam(st, g.ids, g.mode === 'stage' ? Math.min(3, g.stage - 1) : g.score >= 30 ? 3 : g.score >= 16 ? 2 : 1);
  }
  function cwHost(cid, val, by, late) { // 裁判：有人按了机关（late = 这一条是补发的）
    const s = S && S.phase === 'play' && S.game === 'crew' && S.g; if (!cw || !s || s.ph !== 'run' || !s.ctl[cid]) return;
    if (!cwOnce(s.ctl[cid].type)) cw.vals[cid] = val;
    const hit = Object.entries(s.ord).filter(([, o]) => o && o.cid === cid && o.val === val && !cw.doneN.has(o.n));
    if (!hit.length) { // 乱按：没有人要这个 → 全队扣一条命，记在犯错榜（同一个人 1.2 秒内只扣一次，免得手滑连按）
      if (isBot(by) || coGone(s, by)) return;
      if (late) { save(st => { if (st.g.ph !== 'run') return false; Object.assign(st.g.vals, cw.vals); }); return; } // 补发的到的时候指令已经换了：不是他乱按，不扣命
      const now = rNow(); if (now - (cw.errAt[by] || 0) < 1200) { save(st => { Object.assign(st.g.vals, cw.vals); }); return; }
      cw.errAt[by] = now;
      save(st => { const g = st.g; if (g.ph !== 'run') return false; Object.assign(g.vals, cw.vals); g.err = g.err || {}; g.err[by] = (g.err[by] || 0) + 1; g.oops = { by, tx: cwText(g.ctl[cid], val), n: (g.oops ? g.oops.n : 0) + 1 }; cwLoseLife(st, g); });
      return;
    }
    hit.forEach(([, o]) => cw.doneN.add(o.n));
    save(st => {
      const g = st.g; if (g.ph !== 'run') return false; let ok = false;
      Object.assign(g.vals, cw.vals);
      for (const [id, o] of hit) if (g.ord[id] && g.ord[id].n === o.n) { ok = true; g.score += 1; g.got = (g.got || 0) + 1; g.okBy = g.okBy || {}; if (!isBot(by)) g.okBy[by] = (g.okBy[by] || 0) + 1; g.last = { tx: o.tx, by, for: id, ok: true, n: o.n }; if (g.got % Math.max(4, g.humans.length * 2) === 0) g.lvl += 1; cwOrder(g, id); }
      if (ok && g.mode === 'stage' && g.got >= g.need) { g.ph = 'clear'; g.ord = {}; g.left = Math.max(0, Math.round(g.tl - (rNow() - g.st0) / 1000)); st.crewBest = Math.max(st.crewBest || 0, g.stage); if (g.ids.length > 1) awardTeam(st, g.ids, 1); }
      return ok ? undefined : false;
    });
  }
  function cwTick() {
    const s = S && S.phase === 'play' && S.game === 'crew' && S.g; if (!cw || !s) return;
    const now = performance.now(), o = s.ord[me.id];
    if (cw.pend.length) { if (s.ph === 'run') cwResend(now); else cw.pend = []; }
    if (o && s.ph === 'run') { // 我的指令的倒数条
      if (cw.ordN !== o.n) { cw.ordN = o.n; cw.ordAt = now; }
      const left = clamp(1 - (now - cw.ordAt) / (o.dur * 1000), 0, 1), bar = $('#cwBar');
      if (bar) { bar.style.transform = `scaleX(${left})`; bar.classList.toggle('hot', left < 0.3); }
      if (left < 0.3 && now - (cw.beep || 0) > 450) { cw.beep = now; sfx.tick(); }
    }
    if (s.ph === 'run' && s.mode === 'stage') { const t = $('#cwTime'); if (t) { const l = Math.min(s.tl, Math.max(0, Math.ceil(s.tl - (rNow() - s.st0) / 1000))); t.textContent = `⏱ ${l}s`; t.classList.toggle('hot', l <= 10); } }
    if (s.ph === 'run') { // 提示 / 闪 / 乱按的字：时间到了要重画
      const sig = (o && now - cw.ordAt > o.dur * 750 ? 'h' + o.n : '') + Object.values(s.ord).filter(x => x && s.ctl[x.cid] && s.ctl[x.cid].own === me.id && fx.t(cw.key + ':o:' + x.n) / 1000 > x.dur * 0.8).map(x => x.n).join(',') + (s.oops && fx.t(cw.key + ':x:' + s.oops.n) < 2500 ? 'x' + s.oops.n : '');
      if (sig !== cw.sig) { cw.sig = sig; render(); }
    }
    if (role !== 'host' || s.ph !== 'run') return;
    if (s.mode === 'stage' && rNow() - s.st0 > s.tl * 1000 && !cw.timeUp) { cw.timeUp = s.stage; save(st => { const g = st.g; if (g.ph !== 'run' || g.stage !== s.stage) return false; cwOver(st, g, 'time'); }); return; }
    for (const id of s.humans) { // 裁判：计时；超时扣命。电脑的机关由房主帮忙按
      const od = s.ord[id]; if (!od) continue;
      if (!cw.seen[id] || cw.seen[id].n !== od.n) cw.seen[id] = { n: od.n, at: now, bot: 1800 + Math.random() * 2600 };
      const el = now - cw.seen[id].at, c = s.ctl[od.cid];
      if (c && (isBot(c.own) || coGone(s, c.own)) && el > cw.seen[id].bot && !cw.doneN.has(od.n)) { cwHost(od.cid, od.val, c.own); continue; } // 机关在电脑 / 不在的人那边：房主帮按
      if (el > od.dur * 1000 + 400 && !cw.doneN.has(od.n)) {
        cw.doneN.add(od.n);
        save(st => { const g = st.g; if (g.ph !== 'run' || !g.ord[id] || g.ord[id].n !== od.n) return false; Object.assign(g.vals, cw.vals); g.last = { tx: od.tx, for: id, ok: false, n: od.n }; cwLoseLife(st, g); if (g.ph === 'run') cwOrder(g, id); });
      }
    }
  }
  GAMES.crew = {
    icon: '🍳', name: '手忙脚乱', sub: '全部人合作，互相喊指令', how: '每个人有几个机关（按钮、开关、旋钮、方向、颜色、拉杆、按住、连按），还会收到一个指令。但要按的机关多半在别人手机上，所以要大声喊！做对 +1；超时或乱按（没人要的）全队扣一条命。快没时间才会提示机关在谁那边。通关模式：每关 60 秒内要做够数量，第 1 关每人 4 个机关、做 10 个，越后面机关越多（最多 8 个）、越多种、名字越难念、越快。最后看谁帮最多、谁乱按最多。', tags: ['合作', '派对'], color: '#e07a2b', min: 2, max: 12, chips: false, full: true,
    defaults: { mode: 'stage' },
    settings(V) { const o = gopt(V, 'crew'), stg = o.mode === 'stage'; return `<label>玩法</label><div class="seg"><button class="${stg ? 'on' : ''}" data-opt="crew:mode:stage">🏁 通关模式</button><button class="${!stg ? 'on' : ''}" data-opt="crew:mode:free">♾️ 一直玩到命没了</button></div><p class="hint">${stg ? `每关 ${CW_STAGE_T} 秒内要做够数量（第 1 关：每人 4 个机关，做 10 个）。越后面机关越多、越多种、名字越难念（第 3 关开始有绕口令）。${V.crewBest ? `最远过到第 ${V.crewBest} 关。` : ''}` : '一直玩，看全队撑到几分。'}乱按和超时都扣命（${CW_LIVES} 条）。</p>`; },
    start(st, ids) {
      const stage = gopt(st, 'crew').mode !== 'free';
      const g = { ids, humans: ids.filter(id => !isBot(id)), ord: {}, lives: CW_LIVES, score: 0, lvl: 0, seq: 0, ph: 'run', last: null, err: {}, okBy: {}, got: 0, mode: stage ? 'stage' : 'free', stage: 1, t0: rNow(), ak: 1 };
      cwSetup(g); return g;
    },
    acts: { nextStage() { save(st => { const g = st.g; if (g.ph !== 'clear') return false; g.stage += 1; cwSetup(g); g.ph = 'run'; g.lives = CW_LIVES; g.last = null; g.oops = null; }); } },
    stop: cwStop,
    view(st) { return st.g; },
    onMsg(m) {
      if (!cw) return;
      if (m.t === 'cwk' && m.by === me.id) cw.pend = cw.pend.filter(p => p.m.n !== m.n); // 房主收到了
      if (m.t !== 'cw' || role !== 'host') return;
      if (m.n != null) { const k = m.by + ':' + m.n, dup = cw.got.has(k); cw.got.add(k); bcast({ t: 'cwk', by: m.by, n: m.n }); if (dup) return; } // 同一次按只算一次；每次都回「收到」
      cwHost(m.c, m.v, m.by, m.r > 0);
    },
    render(V) {
      const g = V.g, isHost = role === 'host', inGame = g.ids.includes(V.you), o = g.ord[V.you], over = g.ph === 'over', K = `crew:${V.gid}`;
      if (!cw || cw.key !== K) { cwStop(); cw = { key: K, my: {}, vals: {}, doneN: new Set(), seen: {}, ordN: 0, ordAt: 0, errAt: {}, taps: {}, an: Math.floor(Math.random() * 1e6) * 1000, pend: [], got: new Set() }; cw.iv = setInterval(cwTick, 60); }
      const val = cid => (cw.my[cid] != null ? cw.my[cid] : g.vals[cid]);
      const ctlHTML = cid => {
        const c = g.ctl[cid], v = val(cid);
        const w = c.type === 'btn' ? `<button class="cw-btn nohold" data-cw="${cid}" data-v="1">按</button>`
          : c.type === 'sw' ? `<button class="cw-sw nohold ${v ? 'on' : ''}" data-cw="${cid}" data-v="${v ? 0 : 1}"><i></i><span>${v ? '开着' : '关着'}</span></button>`
          : c.type === 'dial' ? `<div class="cw-dial">${[1, 2, 3].map(n => `<button class="nohold ${v === n ? 'on' : ''}" data-cw="${cid}" data-v="${n}">${n}</button>`).join('')}</div>`
          : c.type === 'dir' ? `<div class="cw-dir">${[0, 1, 2, 3].map(n => `<button class="nohold d${n} ${v === n ? 'on' : ''}" data-cw="${cid}" data-v="${n}">${CW_DIRI[n]}</button>`).join('')}</div>`
          : c.type === 'color' ? `<div class="cw-col">${[0, 1, 2, 3].map(n => `<button class="nohold ${v === n ? 'on' : ''}" style="--c:${CW_COLC[n]}" data-cw="${cid}" data-v="${n}">${CW_COL[n]}</button>`).join('')}</div>`
          : c.type === 'slide' ? `<div class="cw-sl"><input type="range" min="0" max="4" step="1" value="${v}" data-cws="${cid}" aria-label="${esc(c.name)}"><span>${[0, 1, 2, 3, 4].map(n => `<i class="${v === n ? 'on' : ''}">${n}</i>`).join('')}</span></div>`
          : c.type === 'hold' ? `<button class="cw-hold nohold" data-cwh="${cid}"><i></i><span>按住</span></button>`
          : `<button class="cw-btn t3 nohold" data-cwt="${cid}">连按<small>${'●'.repeat((cw.taps[cid] && performance.now() - cw.taps[cid].at < 1200) ? cw.taps[cid].n : 0).padEnd(3, '○')}</small></button>`;
        return `<div class="cw-c ${c.type} ${glow.has(cid) ? 'glow' : ''}"><b>${esc(c.name)}</b>${w}</div>`;
      };
      const L = g.last, lastHTML = L ? `<div class="cw-last ${L.ok ? 'ok' : 'no'}" style="--eo:-${Math.round(fx.t(K + ':l:' + L.n))}ms">${L.ok ? `✓ ${esc(pname(L.by))} 做了：${esc(L.tx)}` : `✗ 超时 -❤️：${esc(L.tx)}`}</div>` : '<div class="cw-last">开始！看到指令就大声喊出来</div>';
      const timeLeft = g.mode === 'stage' && g.ph === 'run' ? Math.min(g.tl, Math.max(0, Math.ceil(g.tl - (rNow() - g.st0) / 1000))) : 0;
      const head = `<div class="cw-h"><span class="lives">${'❤️'.repeat(Math.max(0, g.lives))}${'🖤'.repeat(Math.max(0, CW_LIVES - g.lives))}</span><b>${g.mode === 'stage' ? `第 ${g.stage} 关　${g.got || 0}/${g.need}` : g.score + ' 分'}</b>${g.mode === 'stage' && g.ph === 'run' ? `<span id="cwTime" class="cw-time">⏱ ${timeLeft}s</span>` : `<span>速度 ${g.lvl + 1}</span>`}</div>`;
      const errs = Object.entries(g.err || {}).sort((a, b) => b[1] - a[1]), oks = Object.entries(g.okBy || {}).sort((a, b) => b[1] - a[1]);
      const board = `<div class="cw-board"><div><small>✅ 帮最多</small>${oks.slice(0, 3).map(([id, n]) => `<span>${esc(pname(id))} <b>${n}</b></span>`).join('') || '<span>-</span>'}</div><div><small>🙈 乱按最多</small>${errs.slice(0, 3).map(([id, n]) => `<span>${esc(pname(id))} <b>${n}</b></span>`).join('') || '<span>没有人 👍</span>'}</div></div>`;
      const OO = g.oops, oopsHTML = OO && fx.t(K + ':x:' + OO.n) < 2500 ? `<div class="cw-last no">🙈 ${esc(pname(OO.by))} 乱按：${esc(OO.tx)}　-❤️</div>` : '';
      // 提示：快没时间（剩 1/4）才告诉我机关在谁那边；更晚的时候，那个机关在主人手机上会闪
      const hintOwner = o && g.ctl[o.cid] ? g.ctl[o.cid].own : null, myAge = o ? fx.t(K + ':o:' + o.n) / 1000 : 0;
      const hintHTML = o && hintOwner && myAge > o.dur * 0.75 ? `<div class="cw-hint">💡 快没时间！在 ${hintOwner === V.you ? '<b>你自己</b>' : `<b>${esc(pname(hintOwner))}</b>`} 的手机上</div>` : '';
      const glow = new Set(Object.values(g.ord).filter(x => x && g.ctl[x.cid] && g.ctl[x.cid].own === V.you && fx.t(K + ':o:' + x.n) / 1000 > x.dur * 0.8).map(x => x.cid));
      const per = inGame && g.panel[V.you] ? g.panel[V.you].length : 4;
      let body, bar;
      if (g.ph === 'clear') {
        const nx = { ...g, stage: g.stage + 1 };
        body = `<div class="mind-over"><h3>🎉 第 ${g.stage} 关过了！</h3><p>还剩 ${g.left || 0} 秒。下一关：每人 ${cwPer(nx)} 个机关，${CW_STAGE_T} 秒内要做 ${cwNeed(g.stage + 1)} 个${g.stage + 1 === 2 ? '，多了颜色和拉杆' : g.stage + 1 === 3 ? '，多了按住和连按，名字开始变绕口令 😵' : '，更快'}</p>${board}</div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="cwNext">下一关 ▶</button><button class="btn big" id="cwLobby">回大厅</button></div>` : `<div class="wait">等房主开下一关</div>`;
      } else if (over) {
        body = `<div class="mind-over"><h3>${g.why === 'time' ? '⏰ 时间到！' : '💥 厨房炸了'}</h3><p>${g.mode === 'stage' ? `你们过到第 <b>${g.stage - 1}</b> 关（第 ${g.stage} 关做了 ${g.got || 0}/${g.need}）` : `你们一起撑到 <b>${g.score}</b> 分（速度 ${g.lvl + 1}）`}</p><p class="hint">${g.mode === 'stage' ? (V.crewBest ? `最远纪录：第 ${V.crewBest} 关` : '') : g.score >= 30 ? '神级默契！' : g.score >= 16 ? '很可以了，再来挑战 30 分' : '喊大声一点，再来'}</p>${board}</div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="cwAgain">再来一次</button><button class="btn big" id="cwLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      } else {
        body = `${inGame && o ? `<div class="cw-ord" style="--eo:-${Math.round(fx.t(K + ':o:' + o.n))}ms"><small>你的指令（喊出来！）</small><b>${esc(o.tx)}</b><div class="cw-bar"><i id="cwBar"></i></div></div>` : `<div class="cw-ord"><small>${inGame ? '' : '这局你在旁边看'}</small></div>`}
          ${hintHTML}${oopsHTML || lastHTML}<div class="cw-panel n${per}">${inGame ? g.panel[V.you].map(ctlHTML).join('') : ''}</div>`;
        bar = `<div class="wait">听到别人喊就帮他按。乱按会扣命 🙈</div>`;
      }
      return {
        html: `<div class="smain crew">${head}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          on('cwAgain', lobby.start); on('cwLobby', lobby.toLobby); on('cwNext', GAMES.crew.acts.nextStage);
          const run = () => S.g && S.g.ph === 'run';
          $$('[data-cw]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); if (!run()) return; const cid = b.dataset.cw, v = +b.dataset.v; cwAct(cid, v); if (g.ctl[cid].type === 'btn') b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 140 }); else render(); }));
          $$('[data-cws]').forEach(r => { r.oninput = () => { const sp = r.nextElementSibling; if (sp) [...sp.children].forEach((x, i) => x.classList.toggle('on', i === +r.value)); }; r.onchange = () => { if (run()) cwAct(r.dataset.cws, +r.value); r.blur(); render(); }; });
          $$('[data-cwh]').forEach(b => { // 按住 1.5 秒才算
            const up = () => { clearTimeout(cw.holdT); b.classList.remove('holding'); };
            b.onpointerdown = e => { e.preventDefault(); if (!run()) return; try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('holding'); sfx.tap(); clearTimeout(cw.holdT); cw.holdT = setTimeout(() => { b.classList.remove('holding'); cwAct(b.dataset.cwh, 1); fx.vib(40); }, 1500); };
            b.onpointerup = b.onpointercancel = b.onlostpointercapture = up;
          });
          $$('[data-cwt]').forEach(b => (b.onpointerdown = e => { // 1.2 秒内连按三下才算
            e.preventDefault(); if (!run()) return; const cid = b.dataset.cwt, now = performance.now(), t = cw.taps[cid] && now - cw.taps[cid].at < 1200 ? cw.taps[cid] : { n: 0 };
            t.n += 1; t.at = now; cw.taps[cid] = t; sfx.tap(); b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 120 });
            if (t.n >= 3) { cw.taps[cid] = null; cwAct(cid, 1); } render(); }));
          if (L && fx.once(K + ':ls:' + L.n)) { if (L.ok) { sfx.ok(); if (L.for === V.you) fx.vib(30); } else { sfx.err(); fx.shake(); fx.flash(); } }
          if (o && fx.once(K + ':os:' + o.n)) sfx.pop();
          if (OO && fx.once(K + ':xs:' + OO.n)) { sfx.err(); fx.flash(); if (OO.by === V.you) fx.vib([60, 40, 60]); }
          if (g.ph === 'clear' && fx.once(K + ':clr:' + g.stage)) { sfx.big(); fx.confetti(); }
          if (over && fx.once(K + ':over')) { sfx.boom(); setTimeout(() => (g.mode === 'stage' ? g.stage > 2 : g.score >= 16) ? (sfx.big(), fx.confetti()) : sfx.lose(), 700); }
          for (const cid of Object.keys(cw.my)) if (g.vals[cid] === cw.my[cid]) delete cw.my[cid]; // 房间已经记下来了
          cwTick();
        },
      };
    },
  };

  // ═════════ 炸翻天（放炸弹，可以分队）═════════
  // 格子地图。左手方向键走路，右手放炸弹。炸弹 2 秒后十字爆开，炸掉箱子、炸死人（自己也会）。箱子里有道具。
  // 60 秒后地图从外面一圈一圈缩小。活到最后的人（或队）赢。
  // 每台手机只管自己：自己走、自己放炸弹、自己判断有没有被炸到；别人的位置和炸弹用广播同步。
  const BX = { STEP: 0.17, FUSE: 2200, FIRE: 480, DX: [0, 1, 0, -1], DY: [-1, 0, 1, 0], SHRINK: 60000, RING: 5000 };
  let bl = null;
  function blStop() { if (bl) { cancelAnimationFrame(bl.raf); window.removeEventListener('keydown', bl.kd); window.removeEventListener('keyup', bl.ku); bl = null; } }
  const blTeam = (g, id) => (g.teams ? g.ids.indexOf(id) % 2 : -1);
  const blCol = (g, id) => (g.teams ? TEAMCOL[blTeam(g, id)] : pcolor(id));
  const blRank = g => g.ids.slice().sort((a, b) => ((g.results || {})[b] || { t: 0 }).t - ((g.results || {})[a] || { t: 0 }).t || ((g.results || {})[b] || { k: 0 }).k - ((g.results || {})[a] || { k: 0 }).k);
  function blSpawns(W, H) { const xs = W > 11 ? [1, 6, 11] : [1, 9], ys = W > 11 ? [1, 5, 11, 15] : [1, 6, 11], out = []; for (const y of ys) for (const x of xs) out.push(y * W + x); return out; }
  function blSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed;
    if (bl && bl.key === key) return bl;
    blStop();
    const W = g.W, H = g.H, r = rng32(g.seed), grid = new Uint8Array(W * H), pwAt = {}, sp = blSpawns(W, H);
    const safe = new Set(); g.ids.forEach((id, i) => { const c = sp[i % sp.length], x = c % W, y = (c / W) | 0; for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) safe.add((y + dy) * W + x + dx); });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, a = r(), b = r();
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || (x % 2 === 0 && y % 2 === 0)) grid[i] = 1;
      else if (!safe.has(i) && a < 0.7) { grid[i] = 2; if (b < 0.17) pwAt[i] = 'b'; else if (b < 0.36) pwAt[i] = 'r'; }
    }
    const ent = (id, i) => ({ id, c: sp[i % sp.length], pc: sp[i % sp.length], dir: -1, want: -1, alive: true, nb: 1, r: 2 });
    bl = { key, W, H, grid, pwAt, pw: new Map(), bombs: new Map(), fires: [], seq: 0, canvas: document.createElement('canvas'), local: fx.cd('blast:' + key, 3600), acc: 0, last: performance.now(), ring: 0,
      me: g.ids.includes(me.id) ? ent(me.id, g.ids.indexOf(me.id)) : null, rem: {}, bots: {}, dead: {}, kills: {}, told: [], sent: 0, sentK: '', botSent: 0, botK: {}, ended: false, endAt: 0, c: 9, keys: {} };
    g.ids.forEach((id, i) => { if (id === me.id) return; if (role === 'host' && isBot(id)) bl.bots[id] = ent(id, i); else bl.rem[id] = { ...ent(id, i), at: performance.now() }; });
    blBack(rel.get('blast:' + key));
    const kmap = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
    bl.kd = e => { if (e.key in kmap) { e.preventDefault(); bl.keys[e.key] = 1; if (bl.me) bl.me.want = kmap[e.key]; } if (e.key === ' ') { e.preventDefault(); blDrop(bl.me); } };
    bl.ku = e => { if (e.key in kmap) { delete bl.keys[e.key]; if (bl.me && bl.me.want === kmap[e.key]) bl.me.want = -1; } };
    window.addEventListener('keydown', bl.kd); window.addEventListener('keyup', bl.ku);
    const loop = () => {
      if (!bl || bl.key !== key) return;
      const G = S && S.phase === 'play' && S.game === 'blast' && S.g; if (!G) return;
      const now = performance.now(), dt = Math.min(0.1, (now - bl.last) / 1000); bl.last = now; const tg = now - bl.local;
      const c = Math.ceil(-tg / 1000); if (c !== bl.c && c >= 0 && c <= 3) { bl.c = c; if (c > 0) sfx.tick(); else sfx.go(); }
      if (tg >= 0 && G.ph === 'run') {
        bl.acc += dt; while (bl.acc >= BX.STEP) { bl.acc -= BX.STEP; blStep(G, tg); }
        blFrame(G, tg, now);
      }
      blDraw(G, now, tg);
      bl.raf = requestAnimationFrame(loop);
    };
    bl.raf = requestAnimationFrame(loop);
    return bl;
  }
  // 重开网页：箱子、炸弹、道具、谁死了、自己（和房主的电脑）在哪一格都接着，不会死了又活
  const blKeep = () => { const e = x => [x.c, x.nb, x.r, x.alive ? 1 : 0]; return { g: [...bl.grid].join(''), w: [...bl.pw], b: [...bl.bombs.values()], d: bl.dead, k: bl.kills, e: Object.fromEntries([bl.me, ...Object.values(bl.bots), ...Object.values(bl.rem)].filter(Boolean).map(x => [x.id, e(x)])) }; };
  function blBack(o) {
    if (!o || !o.g || o.g.length !== bl.grid.length) return;
    for (let i = 0; i < o.g.length; i++) { bl.grid[i] = +o.g[i]; if (bl.grid[i] !== 2) delete bl.pwAt[i]; }
    bl.pw = new Map(o.w); bl.bombs = new Map(o.b.map(b => [b.id, b])); bl.dead = o.d; bl.kills = o.k; bl.seq = Math.floor(performance.now()) % 1e6 + 1000;
    for (const [id, [c, nb, r, al]] of Object.entries(o.e)) { const x = bl.me && id === me.id ? bl.me : bl.bots[id] || bl.rem[id]; if (x) { Object.assign(x, { c, pc: c, nb, r, alive: !!al }); if (!al && bl.dead[id] && x !== bl.rem[id]) bl.told.push({ m: { t: 'bd', id, by: bl.dead[id].by, at: bl.dead[id].t }, n: 0, at: performance.now() }); } }
  }
  const BL_RESEND = [1000, 2000, 4000, 8000];
  // 活了多久：有收到「他死了」就用那个时间；一直没消息的人（关屏幕 / 断线 / 那条消息不见了）算到最后一次有消息为止，不可以算「没死」
  const blLived = (id, now) => { const d = bl.dead[id], r = bl.rem[id]; return d ? d.t : r && now - r.at > 6000 ? Math.max(0, Math.round(r.at - bl.local)) : 999999; };
  const blBombAt = c => { for (const b of bl.bombs.values()) if (b.c === c) return b; return null; };
  const blFree = c => bl.grid[c] === 0 && !blBombAt(c);
  const blNext = (c, d) => c + BX.DX[d] + BX.DY[d] * bl.W;
  function blRay(c, r, fn) { // 十字的每一格；fn 回 true = 被挡住
    fn(c, true);
    for (let d = 0; d < 4; d++) for (let k = 1, x = c; k <= r; k++) { x = blNext(x, d); if (bl.grid[x] === 1) break; if (fn(x, false) || bl.grid[x] === 2) break; }
  }
  function blDrop(e) { // 放炸弹
    if (!bl || !e || !e.alive || performance.now() < bl.local || blBombAt(e.c)) return;
    let n = 0; for (const b of bl.bombs.values()) if (b.own === e.id) n++; if (n >= e.nb) return;
    const id = e.id + ':' + ++bl.seq, at = performance.now() - bl.local + BX.FUSE;
    bl.bombs.set(id, { id, c: e.c, own: e.id, r: e.r, at }); bcast({ t: 'bb', n: id, c: e.c, own: e.id, r: e.r, e: Math.round(at) });
    if (e === bl.me) { sfx.pop(); fx.vib(15); }
  }
  function blExplode(b, tg) {
    bl.bombs.delete(b.id); const cells = [];
    blRay(b.c, b.r, x => {
      cells.push(x);
      if (bl.grid[x] === 2) { bl.grid[x] = 0; if (bl.pwAt[x]) { bl.pw.set(x, bl.pwAt[x]); delete bl.pwAt[x]; } return true; }
      if (bl.pw.has(x) && x !== b.c) bl.pw.delete(x);
      const o = blBombAt(x); if (o && o !== b) o.at = Math.min(o.at, tg + 60); // 连环爆
      return false;
    });
    bl.fires.push({ cells, until: tg + BX.FIRE, own: b.own });
    if (!bl.boomAt || tg - bl.boomAt > 90) { bl.boomAt = tg; sfx.boom(); }
  }
  function blKill(G, e, by, tg) {
    if (!e.alive) return; e.alive = false; bl.dead[e.id] = { t: Math.round(tg), by };
    if (by && by !== e.id) bl.kills[by] = (bl.kills[by] || 0) + 1;
    const m = { t: 'bd', id: e.id, by, at: Math.round(tg) }; bcast(m); bl.told.push({ m, n: 0, at: performance.now() }); // 这一条不见了，别人会以为他还活着（结果会写「没死」）→ blFrame 会再补发
    rel.put('blast:' + bl.key, blKeep, 1);
    if (e === bl.me) { sfx.die(); fx.shake('#blcv'); fx.vib(200); fx.flash(); }
  }
  function blMove(e) { // 走一格：想走的方向走得通就走，走不通就停
    e.pc = e.c; if (!e.alive) return;
    const d = e.want; e.dir = d;
    if (d >= 0 && blFree(blNext(e.c, d))) e.c = blNext(e.c, d);
    const p = bl.pw.get(e.c); if (p) { bl.pw.delete(e.c); if (p === 'b') e.nb = Math.min(5, e.nb + 1); else e.r = Math.min(7, e.r + 1); bcast({ t: 'bp', c: e.c }); if (e === bl.me) { sfx.eat(); fx.vib(20); } }
  }
  function blDanger(extra) { const z = new Set(); const add = (c, r) => blRay(c, r, x => { z.add(x); return false; }); for (const b of bl.bombs.values()) add(b.c, b.r); for (const f of bl.fires) f.cells.forEach(x => z.add(x)); if (extra) add(extra.c, extra.r); return z; }
  function blPath(from, goal, pass, max = 60) { // 最近的目标：回第一步的方向（-1 = 没有路；-2 = 就在这里）
    if (goal(from)) return -2;
    const seen = new Set([from]), q = []; for (let d = 0; d < 4; d++) { const n = blNext(from, d); if (pass(n)) { seen.add(n); q.push([n, d]); } }
    for (let i = 0; i < q.length && i < max; i++) { const [c, d0] = q[i]; if (goal(c)) return d0; for (let d = 0; d < 4; d++) { const n = blNext(c, d); if (!seen.has(n) && pass(n)) { seen.add(n); q.push([n, d0]); } } }
    return -1;
  }
  function blBot(G, e, tg) {
    // 开头 15 秒电脑只炸箱子，不追人（给大家时间学怎么玩）
    const dz = blDanger(), foes = tg < 15000 ? [] : [bl.me, ...Object.values(bl.rem), ...Object.values(bl.bots)].filter(o => o && o.alive && o.id !== e.id && (!G.teams || blTeam(G, o.id) !== blTeam(G, e.id)));
    if (dz.has(e.c)) { const d = blPath(e.c, c => !dz.has(c), blFree, 80); e.want = d >= 0 ? d : -1; return; } // 先逃命
    const near = c => { for (let d = 0; d < 4; d++) if (bl.grid[blNext(c, d)] === 2) return true; return false; };
    let foeNear = false; blRay(e.c, e.r, x => { if (foes.some(o => o.c === x)) foeNear = true; return false; });
    if ((near(e.c) || foeNear) && tg > (e.cool || 0) && Math.random() < (foeNear ? 0.8 : 0.35)) { // 放了炸弹有地方躲才放；放完休息一下
      const dz2 = blDanger({ c: e.c, r: e.r }), d = blPath(e.c, c => !dz2.has(c), c => blFree(c), 40);
      if (d >= 0) { blDrop(e); e.cool = tg + 2600 + Math.random() * 2400; e.want = d; return; }
    }
    const safeStep = c => blFree(c) && !dz.has(c);
    let d = blPath(e.c, c => bl.pw.has(c), safeStep, 30);
    if (d < 0) d = blPath(e.c, c => near(c) || foes.some(o => o.c === c), safeStep, 120);
    if (d === -2 || d === -1) { const o = [0, 1, 2, 3].filter(k => safeStep(blNext(e.c, k))); d = o.length && Math.random() < 0.5 ? o[Math.floor(Math.random() * o.length)] : -1; }
    e.want = d;
  }
  function blRole() { // 换房主：电脑交给新房主来算（从大家看到的那一格接下去）；我不再是房主就改成听别人的
    const h = role === 'host', from = h ? bl.rem : bl.bots, to = h ? bl.bots : bl.rem;
    for (const [id, e] of Object.entries(from)) if (isBot(id)) { delete from[id]; to[id] = { ...e, pc: e.c, dir: -1, want: -1, at: performance.now() }; }
  }
  function blStep(G, tg) {
    blRole();
    if (bl.me) blMove(bl.me);
    for (const b of Object.values(bl.bots)) { if (b.alive) blBot(G, b, tg); blMove(b); }
    for (const r of Object.values(bl.rem)) { r.pc = r.c; if (r.alive && r.dir >= 0 && blFree(blNext(r.c, r.dir)) && performance.now() - r.at < 1500) r.c = blNext(r.c, r.dir); }
    const now = performance.now(), m = bl.me;
    if (m && m.alive) { const k = m.dir + ':' + (m.c !== m.pc); // 只有转弯 / 停下 / 开始走才发，不然每 0.8 秒报一次位置
      if (k !== bl.sentK || now - bl.sent > 800) { bl.sentK = k; bl.sent = now; bcast({ t: 'bm', id: m.id, c: m.c, d: m.dir }); } }
    if (role === 'host') { const out = []; for (const b of Object.values(bl.bots)) { const k = b.dir + ':' + (b.c !== b.pc); if (b.alive && (k !== bl.botK[b.id] || now - bl.botSent > 800)) { bl.botK[b.id] = k; out.push([b.id, b.c, b.dir]); } } if (out.length) { bl.botSent = now; bcast({ t: 'bM', b: out }); } }
  }
  function blFrame(G, tg, now) {
    for (const b of [...bl.bombs.values()]) if (tg >= b.at && bl.bombs.has(b.id)) blExplode(b, tg);
    bl.fires = bl.fires.filter(f => f.until > tg);
    const ring = tg > BX.SHRINK ? Math.floor((tg - BX.SHRINK) / BX.RING) + 1 : 0; // 地图缩小
    if (ring > bl.ring) { bl.ring = ring; sfx.whoosh(); for (let y = 0; y < bl.H; y++) for (let x = 0; x < bl.W; x++) if (Math.min(x, y, bl.W - 1 - x, bl.H - 1 - y) <= ring) { const i = y * bl.W + x; if (bl.grid[i] !== 1) { bl.grid[i] = 1; bl.pw.delete(i); const b = blBombAt(i); if (b) bl.bombs.delete(b.id); } } }
    for (const e of [bl.me, ...Object.values(bl.bots)]) {
      if (!e || !e.alive) continue;
      if (bl.grid[e.c] === 1) { blKill(G, e, null, tg); continue; }
      const f = bl.fires.find(f => f.cells.includes(e.c)); if (f) blKill(G, e, f.own, tg);
    }
    for (const d of bl.told) if (now - d.at > BL_RESEND[Math.min(d.n, BL_RESEND.length - 1)]) { d.at = now; d.n++; bcast(d.m); } // 「谁死了」补发：1、2、4 秒后，之后每 8 秒一次（一条很小，收过的人不会算第二次）
    rel.put('blast:' + bl.key, blKeep);
    if (role !== 'host' || bl.ended) return;
    const alive = G.ids.filter(id => !bl.dead[id] && (id === me.id || bl.bots[id] || (bl.rem[id] && now - bl.rem[id].at < 6000)));
    const done = G.ids.length > 1 ? (G.teams ? new Set(alive.map(id => blTeam(G, id))).size <= 1 : alive.length <= 1) : alive.length === 0;
    if (!done && tg < 125000) { bl.endAt = 0; return; }
    if (!bl.endAt) { bl.endAt = now; return; }
    if (now - bl.endAt < 1300) return;
    bl.ended = true;
    const res = Object.fromEntries(G.ids.map(id => [id, { t: blLived(id, now), k: bl.kills[id] || 0 }]));
    saveSure(st => { const gg = st.g; if (st.game !== 'blast' || gg.seed !== G.seed || gg.ph === 'done') return false; gg.ph = 'done'; gg.results = res; const rk = blRank(gg); gg.winT = gg.teams && res[rk[0]].t === 999999 ? blTeam(gg, rk[0]) : -1; if (gg.ids.length > 1) { if (gg.teams) { if (gg.winT >= 0) awardTeam(st, gg.ids.filter(id => blTeam(gg, id) === gg.winT)); else stampRes(st, {}); } else award(st, rk); } });
  }
  function blDraw(g, now, tg) {
    const c = bl.canvas, ctx = c.getContext('2d'), Wc = c.clientWidth, Hc = c.clientHeight; if (!Wc || !Hc) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(Wc * dpr) || c.height !== Math.round(Hc * dpr)) { c.width = Math.round(Wc * dpr); c.height = Math.round(Hc * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0b100e'; ctx.fillRect(0, 0, Wc, Hc);
    const W = bl.W, H = bl.H, top = 26, cs = Math.floor(Math.min(Wc / W, (Hc - top) / H)), ox = Math.round((Wc - cs * W) / 2), oy = top + Math.round((Hc - top - cs * H) / 2);
    const X = i => ox + (i % W) * cs, Y = i => oy + ((i / W) | 0) * cs;
    for (let i = 0; i < W * H; i++) {
      const x = X(i), y = Y(i), t = bl.grid[i], xx = i % W, yy = (i / W) | 0;
      if (t === 1) { const lava = bl.ring && Math.min(xx, yy, W - 1 - xx, H - 1 - yy) <= bl.ring && Math.min(xx, yy, W - 1 - xx, H - 1 - yy) > 0; ctx.fillStyle = lava ? '#5a211c' : '#3d4750'; ctx.fillRect(x, y, cs, cs); ctx.fillStyle = lava ? '#8a3a2c' : '#566370'; ctx.fillRect(x + 1, y + 1, cs - 2, cs * 0.42); }
      else { ctx.fillStyle = (xx + yy) % 2 ? '#1a2a22' : '#1e3027'; ctx.fillRect(x, y, cs, cs); if (t === 2) { ctx.fillStyle = '#a8743a'; ctx.fillRect(x + 1.5, y + 1.5, cs - 3, cs - 3); ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 2; ctx.strokeRect(x + 3.5, y + 3.5, cs - 7, cs - 7); ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + cs - 4, y + cs - 4); ctx.stroke(); } }
    }
    const warn = tg + 3000 > BX.SHRINK ? Math.floor((tg + 3000 - BX.SHRINK) / BX.RING) + 1 : 0; // 3 秒内要缩的那一圈闪红
    if (warn > bl.ring && Math.floor(now / 250) % 2) { ctx.fillStyle = 'rgba(226,59,46,.28)'; for (let i = 0; i < W * H; i++) { const xx = i % W, yy = (i / W) | 0; if (bl.grid[i] !== 1 && Math.min(xx, yy, W - 1 - xx, H - 1 - yy) === warn) ctx.fillRect(X(i), Y(i), cs, cs); } }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${Math.round(cs * 0.56)}px sans-serif`;
    for (const [i, p] of bl.pw) { ctx.fillStyle = p === 'b' ? '#2b4f7a' : '#7a3a1c'; ctx.beginPath(); ctx.arc(X(i) + cs / 2, Y(i) + cs / 2, cs * 0.4, 0, 7); ctx.fill(); ctx.fillText(p === 'b' ? '💣' : '🔥', X(i) + cs / 2, Y(i) + cs / 2 + 1); }
    for (const b of bl.bombs.values()) { const k = clamp(1 - (b.at - tg) / BX.FUSE, 0, 1), s = 0.3 + 0.07 * Math.sin(now / (130 - k * 80)); ctx.fillStyle = k > 0.75 ? '#b3261c' : '#111'; ctx.beginPath(); ctx.arc(X(b.c) + cs / 2, Y(b.c) + cs / 2 + 1, cs * s, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(X(b.c) + cs * 0.68, Y(b.c) + cs * 0.24, cs * 0.09, 0, 7); ctx.fill(); }
    for (const f of bl.fires) { const a = clamp((f.until - tg) / BX.FIRE, 0, 1); for (const i of f.cells) { ctx.fillStyle = `rgba(255,${Math.round(120 + a * 110)},40,${0.35 + a * 0.6})`; ctx.fillRect(X(i) + 1, Y(i) + 1, cs - 2, cs - 2); ctx.fillStyle = `rgba(255,245,200,${a * 0.8})`; ctx.fillRect(X(i) + cs * 0.28, Y(i) + cs * 0.28, cs * 0.44, cs * 0.44); } }
    const f = clamp(bl.acc / BX.STEP, 0, 1);
    const man = (e, mine) => {
      if (!e.alive) return;
      const px = X(e.pc) + (X(e.c) - X(e.pc)) * f + cs / 2, py = Y(e.pc) + (Y(e.c) - Y(e.pc)) * f + cs / 2, r = cs * 0.38;
      ctx.fillStyle = blCol(g, e.id); ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
      ctx.strokeStyle = mine ? '#ffe08a' : 'rgba(0,0,0,.55)'; ctx.lineWidth = mine ? 3 : 1.5; ctx.stroke();
      ctx.fillStyle = '#10100c'; ctx.font = `800 ${Math.round(cs * 0.4)}px sans-serif`; ctx.fillText(pname(e.id).slice(0, 1), px, py + 1);
      if (mine && tg < 4000) { ctx.fillStyle = '#ffe08a'; ctx.font = '800 12px sans-serif'; ctx.fillText('▼ 你', px, py - r - 9); }
    };
    for (const e of Object.values(bl.rem)) man(e, false);
    for (const e of Object.values(bl.bots)) man(e, false);
    if (bl.me) man(bl.me, true);
    const aliveN = g.ids.filter(id => !bl.dead[id]).length, secs = Math.max(0, Math.floor(tg / 1000));
    ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.font = '700 13px sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(`⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}　还剩 ${aliveN} 人${tg > BX.SHRINK - 8000 && tg < BX.SHRINK ? '　地图快缩了！' : bl.ring ? '　地图在缩！' : ''}`, 10 + nzAt(0), 6);
    if (bl.me) { ctx.textAlign = 'right'; ctx.fillStyle = '#ffe08a'; ctx.fillText(`💣×${bl.me.nb}　🔥×${bl.me.r}　${bl.kills[me.id] || 0} 杀`, Wc - 10 - nzAt(1), 6); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    if (tg < 0) { const n = Math.max(1, Math.ceil(-tg / 1000)); ctx.font = '900 96px sans-serif'; ctx.fillStyle = '#ffe08a'; ctx.strokeText(n, Wc / 2, Hc * 0.42); ctx.fillText(n, Wc / 2, Hc * 0.42); ctx.font = '700 15px sans-serif'; ctx.fillStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeText('左手走路，右手放炸弹。炸箱子拿道具', Wc / 2, Hc * 0.42 + 70); ctx.fillText('左手走路，右手放炸弹。炸箱子拿道具', Wc / 2, Hc * 0.42 + 70); }
    else if (bl.me && !bl.me.alive && g.ph === 'run') { ctx.font = '800 22px sans-serif'; ctx.fillStyle = '#ff9a7a'; ctx.strokeText('你被炸了，看他们打', Wc / 2, top + 30); ctx.fillText('你被炸了，看他们打', Wc / 2, top + 30); }
  }
  GAMES.blast = {
    icon: '🧨', name: '炸翻天', sub: '放炸弹炸箱子、炸对手', how: '左手方向键走路，右手放炸弹。炸弹 2 秒后十字爆开，自己也会被炸。炸箱子拿道具（多一颗 💣、火更长 🔥）。60 秒后地图开始缩小。活到最后的赢。', tags: ['动作', '合作'], color: '#c8452b', min: 1, max: 12, chips: false, full: true,
    defaults: { teams: false },
    settings(V) { const o = gopt(V, 'blast'); return `<label>怎样分</label><div class="seg"><button class="${!o.teams ? 'on' : ''}" data-opt="blast:teams:false">每个人自己打</button><button class="${o.teams ? 'on' : ''}" data-opt="blast:teams:true">红蓝两队</button></div>`; },
    start(st, ids) { const big = ids.length > 6; return { ids: teamOrder(st, ids), seed: Math.floor(Math.random() * 1e9), W: big ? 13 : 11, H: big ? 17 : 13, teams: !!gopt(st, 'blast').teams && ids.length > 1, ph: 'run', results: null }; },
    view(st) { return st.g; },
    stop: blStop,
    onMsg(m) {
      if (!bl) return; const now = performance.now(), tg = now - bl.local;
      const upd = (id, c, d) => { const r = bl.rem[id]; if (!r || !r.alive) return; if (r.c !== c) { const adj = Math.abs((r.c % bl.W) - (c % bl.W)) + Math.abs(((r.c / bl.W) | 0) - ((c / bl.W) | 0)) === 1; r.pc = adj ? r.c : c; r.c = c; } r.dir = d; r.at = now; };
      if (m.t === 'bm' && m.id !== me.id) upd(m.id, m.c, m.d);
      if (m.t === 'bM' && role !== 'host') for (const [id, c, d] of m.b) upd(id, c, d);
      if (m.t === 'bb' && !bl.bombs.has(m.n) && m.own !== me.id && !bl.bots[m.own]) bl.bombs.set(m.n, { id: m.n, c: m.c, own: m.own, r: m.r, at: Math.max(m.e, tg + 250) });
      if (m.t === 'bp') bl.pw.delete(m.c);
      if (m.t === 'bd' && m.id !== me.id && !bl.bots[m.id]) { if (!bl.dead[m.id]) { bl.dead[m.id] = { t: m.at, by: m.by }; if (m.by && m.by !== m.id) bl.kills[m.by] = (bl.kills[m.by] || 0) + 1; if (bl.rem[m.id]) bl.rem[m.id].alive = false; if (m.by === me.id) { sfx.hit(); fx.toast('你炸到 ' + pname(m.id) + ' 了！'); } } }
    },
    render(V) {
      const g = V.g, done = g.ph === 'done', res = g.results || {}, rank = blRank(g), inGame = g.ids.includes(V.you);
      const title = !done ? '' : g.teams ? (g.winT < 0 ? '平手' : (g.winT ? '🔵 蓝队' : '🔴 红队') + '赢了') : `🏆 ${esc(pname(rank[0]))} 活到最后`;
      const end = done ? `<div class="endcard"><h3>${title}</h3><div class="sub">活越久排越前</div>
        ${rank.map((id, i) => { const r = res[id] || { t: 0, k: 0 }; return `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${g.teams ? '' : ['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="av sm" data-w="${id}" style="--c:${blCol(g, id)}">${esc(pname(id).slice(0, 1))}</span><span>${esc(pname(id))}</span><b>${r.t >= 999999 ? '没死' : Math.round(r.t / 1000) + ' 秒'} <small>${r.k} 杀</small></b></div>`; }).join('')}
        <div style="flex:1"></div>${role === 'host' ? `<button class="btn gold big" id="blAgain">再来一局</button><button class="btn" id="blLobby">回大厅换游戏</button>` : `<div class="wait">等房主开下一局</div>`}</div>` : '';
      return {
        html: `<div class="cv" id="blcv">${end}</div>${inGame && !done ? `<div class="bl-pad"><div class="bl-dp nohold" id="blDp"><i class="u">▲</i><i class="r">▶</i><i class="d">▼</i><i class="l">◀</i></div><button class="bl-bomb nohold" id="blBomb">💣<small>放炸弹</small></button></div>` : ''}`,
        bind() {
          const s = blSetup(V), cv = $('#blcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          on('blAgain', lobby.start); on('blLobby', lobby.toLobby);
          const dp = $('#blDp'), bb = $('#blBomb');
          if (dp) { // 手指在方向盘上滑到哪边就往哪边走，放手就停
            const set = e => { const r = dp.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy) < 10 ? -1 : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; if (s.me) s.me.want = d; dp.dataset.d = d; };
            dp.onpointerdown = e => { e.preventDefault(); try { dp.setPointerCapture(e.pointerId); } catch {} set(e); };
            dp.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') set(e); };
            dp.onpointerup = dp.onpointercancel = () => { if (s.me) s.me.want = -1; dp.dataset.d = -1; };
          }
          if (bb) bb.onpointerdown = e => { e.preventDefault(); blDrop(s.me); bb.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 120 }); };
          if (done && fx.once('bldone:' + s.key)) { const win = g.teams ? blTeam(g, V.you) === g.winT : rank[0] === V.you; if (win && g.ids.length > 1) { sfx.big(); fx.confetti(); } else sfx.win(); }
        },
      };
    },
  };

  // ═════════ 瞎子聋子哑巴（三人一队传话）═════════
  // 每队三个人：🤐 哑巴看得到词，不可以出声，只可以比划；🙉 聋子塞住耳朵，只看哑巴比划，再用讲的告诉瞎子（不可以讲那个词）；
  // 🙈 瞎子闭眼睛，听聋子讲，大声猜。猜对了哑巴按「对了」。时间内猜越多越好。每队轮流上，角色每轮换。
  // 计时只看哑巴的手机（他按开始、他的手机倒数），别人的手机跟着显示。
  const BD_EXTRA = '跳绳 打喷嚏 刷牙 洗澡 开车 骑脚车 放风筝 打羽毛球 踢足球 打篮球 游泳 钓鱼 煮饭 炒菜 吃面 喝奶茶 自拍 跳舞 唱 K 打麻将 搓麻将 睡觉 打呼 起床 跑步 爬山 拍照 拔河 打架 抱抱 求婚 结婚 生气 哭 大笑 害羞 偷吃 塞车 迟到 加班 开会 看戏 玩手机 发红包 收红包 舞狮 放鞭炮 洗碗 晒衣服 扫地 拖地 剪头发 化妆 量体重 打针 吃药 看牙医 抓痒 被蚊子咬 踩到狗屎 走钢索 当僵尸 猴子 大猩猩 企鹅 袋鼠 青蛙 蛇 鸡 鸭 猫 狗 大象 兔子 螃蟹 章鱼 恐龙 鸵鸟 孔雀 乌龟 蜜蜂 蚊子'.split(' ');
  const BD_ROLE = { m: ['🤐', '哑巴'], d: ['🙉', '聋子'], b: ['🙈', '瞎子'] };
  const bdTeam = (g, t) => g.teams[t];
  function bdRoles(g, t) { // 这一轮这队谁是什么：哑巴、聋子、瞎子（多出来的人也当瞎子）
    const m = g.teams[t], k = (g.turnN[t] || 0) % m.length, rot = [...m.slice(k), ...m.slice(0, k)], r = {};
    rot.forEach((id, i) => (r[id] = i === 0 ? 'm' : i === 1 && rot.length >= 3 ? 'd' : 'b'));
    return r;
  }
  function bdWord(g) { const w = g.pool[g.pi % g.pool.length]; g.pi += 1; return w; }
  function bdNextTurn(st) {
    const g = st.g;
    g.turnN[g.cur] = (g.turnN[g.cur] || 0) + 1;
    g.cur = (g.cur + 1) % g.teams.length; if (g.cur === 0) g.round += 1;
    if (g.round > g.rounds) { g.ph = 'over'; const best = Math.max(...g.score); const win = g.score.map((s, i) => (s === best ? i : -1)).filter(i => i >= 0); if (g.teams.length > 1 && win.length === 1) awardTeam(st, g.teams[win[0]]); else if (g.teams.length === 1 && g.score[0] >= 8) awardTeam(st, g.teams[0], 2); else stampRes(st, {}); return; }
    g.ph = 'ready'; g.word = null; g.got = []; g.skip = 0; g.at = rNow();
  }
  let bd = null;
  function bdStop() { if (bd) { clearInterval(bd.iv); bd = null; } }
  GAMES.blind = {
    icon: '🙈', name: '瞎子聋子哑巴', sub: '三人一队传话，越传越乱', how: '三个人一队：哑巴看词只可以比划，聋子塞住耳朵看哑巴比划再讲给瞎子听，瞎子闭眼睛大声猜。时间内猜越多越好，角色每轮换。要大家在一起（或开视频）玩。', tags: ['合作', '派对'], color: '#4fa36b', min: 2, max: 12, chips: false, full: true,
    defaults: { dur: 60, rounds: 3 },
    settings(V) {
      const o = gopt(V, 'blind');
      return `<label>每队每次多久</label><div class="seg">${[45, 60, 90].map(d => `<button class="${o.dur === d ? 'on' : ''}" data-opt="blind:dur:${d}">${d} 秒</button>`).join('')}</div>
        <label>每队上几次（每次换角色）</label><div class="seg">${[2, 3, 4].map(d => `<button class="${o.rounds === d ? 'on' : ''}" data-opt="blind:rounds:${d}">${d} 次</button>`).join('')}</div>${wordsBox(V)}`;
    },
    start(st, ids) {
      const hs = shuffle(ids.filter(id => !isBot(id))), nT = Math.max(1, Math.floor(hs.length / 3)), teams = Array.from({ length: nT }, () => []);
      hs.forEach((id, i) => teams[i % nT].push(id));
      const o = gopt(st, 'blind');
      return { ids: hs, teams, score: teams.map(() => 0), turnN: {}, cur: 0, round: 1, rounds: o.rounds || 3, dur: o.dur || 60, pool: shuffle([...new Set([...shuffle(myWords(st)), ...shuffle([...BD_EXTRA, ...DG_WORDS])])]), pi: 0, ph: 'ready', word: null, got: [], skip: 0, at: rNow(), t0: rNow() };
    },
    stop: bdStop,
    view(st) { return st.g; },
    acts: {
      go() { save(st => { const g = st.g; if (g.ph !== 'ready') return false; g.ph = 'run'; g.word = bdWord(g); g.got = []; g.skip = 0; g.at = rNow(); }); },
      ok() { save(st => { const g = st.g; if (g.ph !== 'run') return false; g.got.push({ w: g.word, ok: 1 }); g.score[g.cur] += 1; g.word = bdWord(g); }); },
      skip() { save(st => { const g = st.g; if (g.ph !== 'run') return false; g.got.push({ w: g.word, ok: 0 }); g.skip += 1; g.word = bdWord(g); }); },
      end() { save(st => { const g = st.g; if (g.ph !== 'run') return false; g.ph = 'done'; g.at = rNow(); }); },
      next() { save(st => { if (st.g.ph !== 'done') return false; bdNextTurn(st); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', K = `blind:${V.gid}:${g.cur}:${g.turnN[g.cur] || 0}`;
      const roles = g.ph === 'over' ? {} : bdRoles(g, g.cur), myRole = roles[V.you], onTeam = g.teams.findIndex(t => t.includes(V.you)), playing = !!myRole;
      const mute = Object.keys(roles).find(id => roles[id] === 'm');
      const TC = ['#e23b2e', '#2b7fd9', '#2fa85a', '#e0a92b'];
      const board = `<div class="bd-sc">${g.teams.map((t, i) => `<div class="bd-t ${i === g.cur && g.ph !== 'over' ? 'on' : ''} ${i === onTeam ? 'mine' : ''}" style="--tc:${TC[i % 4]}"><b>第 ${i + 1} 队　${g.score[i]} 分</b><span>${t.map(id => esc(pname(id))).join('、')}</span></div>`).join('')}</div>`;
      const who = `<div class="bd-who">${Object.entries(roles).map(([id, r]) => `<span class="${id === V.you ? 'me' : ''}">${BD_ROLE[r][0]} ${esc(pname(id))}</span>`).join('')}</div>`;
      let body, bar = '';
      if (g.ph === 'over') {
        const order = g.teams.map((t, i) => i).sort((a, b) => g.score[b] - g.score[a]);
        body = `<div class="mini-list"><h3 class="podium">${g.teams.length > 1 ? `🏆 第 ${order[0] + 1} 队赢了` : `一共猜到 ${g.score[0]} 个`}</h3>${order.map((i, k) => `<div class="erow ${i === onTeam ? 'me' : ''}" style="--i:${k}"><span class="rk">${['🥇', '🥈', '🥉'][k] || k + 1}</span><span>${g.teams[i].map(id => esc(pname(id))).join('、')}</span><b>${g.score[i]} 个</b></div>`).join('')}</div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="bdAgain">再来一局（重新分队）</button><button class="btn big" id="bdLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      } else if (g.ph === 'ready') {
        const r = myRole;
        body = `<div class="bd-card ${r || 'watch'}"><small>第 ${g.round} / ${g.rounds} 轮 · 轮到第 ${g.cur + 1} 队</small>${who}
          ${r ? `<div class="bd-me"><i>${BD_ROLE[r][0]}</i><b>你是${BD_ROLE[r][1]}</b><p>${r === 'm' ? '你会看到词。不可以出声，只可以比划给聋子看。猜对了你按「对了」。' : r === 'd' ? '塞住耳朵（或戴耳机放大声）。只看哑巴比划，然后用讲的告诉瞎子，不可以讲到那个词。' : '闭上眼睛（或转过身）。听聋子讲，大声猜！'}</p></div>` : '<p class="bd-watch">你这次在旁边看。等一下词会出现在你的手机，看他们乱传就好笑了 😂</p>'}</div>`;
        bar = myRole === 'm' ? `<button class="btn gold big" id="bdGo">大家准备好了，开始！（${g.dur} 秒）</button>` : `<div class="wait">等哑巴 ${esc(pname(mute))} 按开始</div>${isHost && !myRole ? '<button class="link" id="bdForce">他不在，跳过这队</button>' : ''}`;
      } else {
        const showWord = myRole === 'm' || !playing || g.ph === 'done';
        const list = `<div class="bd-got">${g.got.slice(-8).map(x => `<span class="${x.ok ? 'ok' : 'no'}">${x.ok ? '✓' : '✗'} ${esc(x.w)}</span>`).join('')}</div>`;
        if (g.ph === 'done') body = `<div class="bd-card"><small>第 ${g.cur + 1} 队这次猜到</small><div class="bd-big">${g.got.filter(x => x.ok).length} 个</div>${list}</div>`;
        else body = `<div class="bd-card run ${myRole || 'watch'}"><div class="bd-time"><b id="bdT">${g.dur}</b><span>秒</span></div>${who}
          ${showWord ? `<div class="bd-word popin" style="--eo:-${Math.round(fx.t(K + ':w:' + g.pi))}ms">${esc(g.word || '')}</div>` : myRole === 'd' ? '<div class="bd-hide">🙉<b>看哑巴比划</b><span>不要听！看完讲给瞎子听</span></div>' : '<div class="bd-hide dark">🙈<b>闭上眼睛</b><span>听聋子讲，大声猜</span></div>'}
          <div class="bd-n">已经猜到 <b>${g.got.filter(x => x.ok).length}</b> 个</div>${showWord ? list : ''}</div>`;
        if (g.ph === 'done') bar = isHost || myRole === 'm' ? `<button class="btn gold big" id="bdNext">下一队</button>` : `<div class="wait">等下一队</div>`;
        else bar = myRole === 'm' ? `<div class="row2"><button class="btn gold big" id="bdOk">✓ 对了</button><button class="btn big" id="bdSkip">跳过</button></div>` : `<div class="wait">${playing ? '加油！' : `第 ${g.cur + 1} 队在玩`}</div>`;
      }
      return {
        html: `<div class="smain blind">${board}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          on('bdAgain', lobby.start); on('bdLobby', lobby.toLobby); on('bdGo', () => { sfx.go(); A.go(); }); on('bdNext', A.next);
          on('bdOk', () => { sfx.ok(); fx.vib(30); A.ok(); }); on('bdSkip', () => { sfx.tap(); A.skip(); });
          on('bdForce', () => confirm('跳过这一队？') && save(st => { if (st.g.ph !== 'ready' || st.g.cur !== g.cur || st.g.round !== g.round) return false; /* 哑巴刚好按了开始：不跳 */ bdNextTurn(st); }));
          if (g.ph === 'run' && g.got.length && fx.once(K + ':g:' + g.got.length)) { const l = g.got[g.got.length - 1]; if (l.ok) { sfx.ok(); if (myRole) fx.confetti(14); } else sfx.err(); }
          if (g.ph === 'done' && fx.once(K + ':done')) sfx.boom();
          if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
          // 计时：每台手机自己数（从看到「开始」那一刻）。哑巴的手机时间到就结束；房主多等几秒当后备
          if (!bd || bd.k !== K) { bdStop(); bd = { k: K }; bd.iv = setInterval(() => {
            const s = S && S.phase === 'play' && S.game === 'blind' && S.g; if (!s || s.ph !== 'run') return;
            const left = Math.max(0, s.dur - fx.t(K + ':run') / 1000), e = $('#bdT');
            if (e) { e.textContent = Math.ceil(left); e.parentNode.classList.toggle('hot', left < 10); }
            if (left < 10 && left > 0 && Math.ceil(left) !== bd.c) { bd.c = Math.ceil(left); sfx.tick(); }
            const r = bdRoles(s, s.cur), mm = Object.keys(r).find(id => r[id] === 'm');
            if (left <= 0 && (mm === me.id || (role === 'host' && fx.t(K + ':run') / 1000 > s.dur + 5)) && fx.once(K + ':end')) A.end();
          }, 250); }
          if (g.ph === 'run') fx.t(K + ':run');
        },
      };
    },
  };

  // ═════════ 想一样（默契大考验）═════════
  // 大家同时看到一个问题，各自打一个答案。跟你答一样的人越多，你拿越多分（每多一个人一样 +1）。
  // 没有人跟你一样 = 0 分。房主可以把意思一样的答案合在一起。也可以自己出题。
  const SM_Q = [
    ['说一种水果', '榴莲 香蕉 苹果 西瓜 芒果 山竹'], ['马来西亚最好吃的早餐', '椰浆饭 Roti 面包 肉骨茶 炒粿条 咖椰吐司'], ['一个颜色', '红 蓝 黑 白 绿 黄'],
    ['一种动物', '狗 猫 老虎 熊猫 猴子 大象'], ['一个数字（1 到 10）', '7 3 1 8 5 10'], ['一种交通工具', '车 摩托 飞机 巴士 Grab 火车'],
    ['周末最想去哪里', '睡觉 海边 云顶 商场 吃东西 KL'], ['一个超级英雄', '蜘蛛侠 钢铁侠 超人 蝙蝠侠 美国队长 雷神'], ['喝什么饮料', '奶茶 咖啡 美禄 Teh Tarik 啤酒 水'],
    ['一个国家', '日本 台湾 泰国 韩国 新加坡 中国'], ['最怕什么动物', '蛇 蟑螂 蜘蛛 老鼠 狗 蚊子'], ['一种运动', '羽毛球 足球 篮球 游泳 跑步 健身'],
    ['一个节日', '新年 圣诞节 中秋 开斋节 情人节 生日'], ['一种快餐店', 'KFC 麦当劳 Pizza Hut 汉堡王 Subway Marry Brown'], ['手机里最常用的 app', 'WhatsApp Instagram TikTok YouTube Shopee 微信'],
    ['一种零食', '薯片 巧克力 饼干 花生 鱿鱼丝 糖果'], ['一个城市', '吉隆坡 槟城 新山 怡保 新加坡 东京'], ['一种天气', '下雨 太阳 热 阴天 打雷 刮风'],
    ['一个身体部位', '手 眼睛 头 脚 鼻子 嘴巴'], ['一种乐器', '吉他 钢琴 鼓 小提琴 二胡 笛子'], ['最想要的超能力', '飞 隐身 瞬间移动 读心 时间暂停 有钱'],
    ['一种面', '云吞面 炒面 拉面 板面 咖喱面 意大利面'], ['一个卡通人物', '小叮当 蜡笔小新 米老鼠 皮卡丘 海绵宝宝 Hello Kitty'], ['睡前最后做的事', '玩手机 刷牙 看剧 冲凉 祈祷 听歌'],
    ['一种鸟', '鸡 鸽子 乌鸦 老鹰 鹦鹉 企鹅'], ['一个家电', '冰箱 冷气 电视 洗衣机 风扇 电饭锅'], ['最常讲的一个字（口头禅）', '哦 啦 lah 好 真的 哇'],
    ['一个星座', '天蝎 狮子 白羊 双鱼 处女 巨蟹'], ['一种海鲜', '虾 螃蟹 鱼 鱿鱼 蚝 龙虾'], ['考试前一晚做什么', '读书 睡觉 打游戏 拜拜 哭 通宵'],
  ];
  const smNorm = s => String(s || '').trim().toLowerCase().replace(/[\s.,!?。，！？~]+/g, '');
  function smGroups(g) { // 答案分组（房主合并过的跟着合）
    const by = {};
    for (const id of g.ids) { const a = g.ans[id]; if (a == null) continue; let k = smNorm(a); while (g.merge[k]) k = g.merge[k]; (by[k] = by[k] || { k, show: a, ids: [] }).ids.push(id); }
    return Object.values(by).sort((a, b) => b.ids.length - a.ids.length);
  }
  function smScore(st) {
    const g = st.g; g.gain = {};
    for (const grp of smGroups(g)) for (const id of grp.ids) { const p = grp.ids.length - 1; g.gain[id] = p; }
  }
  function smNew(st, q) {
    const g = st.g; g.qi += 1;
    if (q) g.q = { t: q, bot: [] };
    else { const c = SM_Q[g.order[(g.qi - 1) % g.order.length]]; g.q = { t: c[0], bot: c[1].split(' ') }; }
    g.ans = {}; g.merge = {}; g.gain = null; g.ph = 'ask'; g.at = rNow();
  }
  function smShow(st) {
    const g = st.g; if (g.ph !== 'ask') return false;
    g.ids.filter(isBot).forEach(id => { if (g.ans[id] == null && g.q.bot.length) g.ans[id] = g.q.bot[Math.floor(Math.pow(Math.random(), 1.6) * g.q.bot.length)]; });
    g.ph = 'show'; smScore(st); g.at = rNow();
  }
  function smBank(st) { const g = st.g; for (const [id, p] of Object.entries(g.gain || {})) g.pts[id] = (g.pts[id] || 0) + p; }
  let smT = 0;
  GAMES.same = {
    icon: '🤝', name: '想一样', sub: '跟最多人答一样的赢', how: '大家看到同一个问题，各自偷偷打一个答案。跟你答一样的人越多，你拿越多分；没有人跟你一样就 0 分。考验你们有多懂对方。', tags: ['派对', '合作'], color: '#d9578a', min: 2, max: 12, chips: false, full: true,
    defaults: { n: 8 },
    settings(V) { const o = gopt(V, 'same'); return `<label>几题</label><div class="seg">${[5, 8, 12].map(d => `<button class="${o.n === d ? 'on' : ''}" data-opt="same:n:${d}">${d} 题</button>`).join('')}</div><p class="hint">玩的时候房主也可以自己出题。</p>`; },
    start(st, ids) { st.g = { ids, n: gopt(st, 'same').n || 8, order: kt.fresh(st, 'same', SM_Q.length, Math.min(SM_Q.length, 20)), qi: 0, pts: {}, t0: rNow() }; smNew(st); return st.g; },
    stop() { clearInterval(smT); smT = 0; },
    view(st, pid) { const g = st.g; return g.ph === 'ask' ? { ...g, ans: Object.fromEntries(Object.keys(g.ans).map(id => [id, id === pid ? g.ans[id] : '?'])) } : g; },
    acts: {
      ans(a) { a = String(a || '').trim().slice(0, 12); if (!a) return; save(st => { const g = st.g; if (g.ph !== 'ask' || !g.ids.includes(me.id)) return false; g.ans[me.id] = a; if (g.ids.filter(id => !isBot(id)).every(id => g.ans[id] != null)) smShow(st); }); },
      show() { save(st => smShow(st)); },
      merge(a, b) { save(st => { const g = st.g; if (g.ph !== 'show' || a === b) return false; g.merge[a] = b; smScore(st); }); },
      next(q) { save(st => { const g = st.g; if (g.ph !== 'show') return false; smBank(st); if (g.qi >= g.n && !q) { g.ph = 'over'; if (g.ids.length > 1) award(st, g.ids.slice().sort((x, y) => (g.pts[y] || 0) - (g.pts[x] || 0))); } else smNew(st, q); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', K = `same:${V.gid}:${g.qi}`, inGame = g.ids.includes(V.you), mine = g.ans[V.you];
      const tot = id => (g.pts[id] || 0) + (g.ph === 'show' && g.gain ? g.gain[id] || 0 : 0);
      let body, bar;
      if (g.ph === 'over') {
        const r = g.ids.slice().sort((a, b) => (g.pts[b] || 0) - (g.pts[a] || 0));
        body = `<div class="mini-list"><h3 class="podium">🤝 ${esc(pname(r[0]))} 最懂大家</h3>${r.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.pts[id] || 0} 分</b></div>`).join('')}</div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="smAgain">再来一局</button><button class="btn big" id="smLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      } else if (g.ph === 'ask') {
        const done = g.ids.filter(id => g.ans[id] != null && !isBot(id)).length, hum = g.ids.filter(id => !isBot(id)).length;
        body = `<div class="sm-q popin" style="--eo:-${Math.round(fx.t(K))}ms"><small>第 ${g.qi} / ${g.n} 题</small><b>${esc(g.q.t)}</b><span>想一想大家会答什么</span></div>
          <div class="sm-ppl">${g.ids.map(id => `<span class="${g.ans[id] != null ? 'ok' : ''}">${avatar(id, 'sm')}<i>${g.ans[id] != null ? '✓' : '…'}</i></span>`).join('')}</div>
          ${mine != null ? `<div class="sm-mine">你答了「${esc(mine)}」<small>等其他人（${done} / ${hum}）</small></div>` : ''}`;
        bar = inGame && mine == null ? `<div class="dg-in"><input id="smIn" maxlength="12" placeholder="你的答案" autocomplete="off" enterkeyhint="send"><button class="btn gold" id="smGo">交</button></div>` : `<div class="wait">${inGame ? '等其他人' : '这局你在旁边看'}</div>${isHost ? '<button class="link" id="smShow">不等了，直接开答案</button>' : ''}`;
      } else {
        const gs = smGroups(g);
        body = `<div class="sm-q"><small>第 ${g.qi} / ${g.n} 题</small><b>${esc(g.q.t)}</b></div>
          <div class="sm-gs">${gs.map((grp, i) => `<button class="sm-g ${grp.ids.length > 1 ? 'hit' : ''} ${ui.smSel === grp.k ? 'sel' : ''} ${grp.ids.includes(V.you) ? 'mine' : ''}" data-smg="${esc(grp.k)}" style="--i:${i}"><b>${esc(grp.show)}</b><em>${grp.ids.length > 1 ? '+' + (grp.ids.length - 1) + ' 分' : '没人一样'}</em><span>${grp.ids.map(id => esc(pname(id))).join('、')}</span></button>`).join('')}</div>
          ${isHost ? `<p class="hint center">${ui.smSel ? '再点另一个答案，把它们合成一样' : '意思一样的答案？点一个，再点另一个就合在一起'}</p>` : ''}
          <div class="sm-tot">${g.ids.slice().sort((a, b) => tot(b) - tot(a)).map(id => `<span class="${id === V.you ? 'me' : ''}">${esc(pname(id))} <b>${tot(id)}</b></span>`).join('')}</div>`;
        bar = isHost ? `<button class="btn gold big" id="smNext">${g.qi >= g.n ? '看总分' : '下一题'}</button><div class="dg-own"><input id="smOwn" maxlength="20" placeholder="或者自己出下一题…" autocomplete="off"><button class="btn" id="smOwnGo">出这题</button></div>` : `<div class="wait">等房主出下一题</div>`;
      }
      return {
        html: `<div class="smain same">${body}</div><div class="bar">${bar}</div>`,
        bind() {
          on('smAgain', lobby.start); on('smLobby', lobby.toLobby); on('smShow', A.show);
          const send = () => { const i = $('#smIn'); if (!i || !i.value.trim()) return; sfx.ok(); const v = i.value; i.blur(); A.ans(v); };
          on('smGo', send); const i = $('#smIn'); if (i) i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
          on('smNext', () => { ui.smSel = null; A.next(); });
          on('smOwnGo', () => { const v = (($('#smOwn') || {}).value || '').trim(); if (!v) return fx.toast('先打题目'); ui.smSel = null; A.next(v); });
          $$('[data-smg]').forEach(b => (b.onclick = () => { if (!isHost) return; const k = b.dataset.smg; if (!ui.smSel) ui.smSel = k; else if (ui.smSel === k) ui.smSel = null; else { const a = ui.smSel; ui.smSel = null; A.merge(a, k); } sfx.tap(); render(); }));
          if (g.ph === 'ask' && fx.once(K + ':q')) sfx.pop();
          if (g.ph === 'show' && fx.once(K + ':s')) { sfx.flip(); if ((g.gain || {})[V.you] > 0) setTimeout(() => { sfx.win(); fx.confetti(20); }, 400); }
          if (g.ph === 'over' && fx.once(K + ':o')) { sfx.big(); fx.confetti(); }
          if (isHost && !smT) smT = setInterval(() => { const s = S && S.phase === 'play' && S.game === 'same' && S.g; if (s && s.ph === 'ask' && s.ids.every(isBot)) save(st => smShow(st)); }, 1500);
        },
      };
    },
  };

  // ═════════ 一起数数（合作）═════════
  // 大家一起从 1 数到目标数字。谁都可以按，但不准讲好顺序。两个人同一个号码一起按 = 撞了，扣一条命，从 1 重来。
  // 同一个人不可以连续数两次。数到目标就过关，下一关目标更大。
  function ctLevel(g) { g.count = 0; g.hist = []; g.last = null; g.target = g.base + (g.level - 1) * 2; g.at = rNow(); g.ph = 'play'; }
  function ctTap(st, id, k) {
    const g = st.g;
    if (g.ph !== 'play' || !g.ids.includes(id)) return false;
    if (g.last === id && g.count === k - 1) return false; // 自己刚刚数过，不算
    if (g.count >= k) { // 这个号码已经有人数了 → 撞
      const other = (g.hist.find(h => h.k === k) || {}).by;
      g.lives -= 1; g.crash = { a: other, b: id, k, n: (g.crash ? g.crash.n : 0) + 1 };
      if (g.lives <= 0) { g.ph = 'over'; g.reached = g.level - 1; st.countBest = Math.max(st.countBest || 0, g.reached); if (g.reached >= 2 && g.ids.length > 1) awardTeam(st, g.ids, g.reached >= 5 ? 3 : 1); return; }
      g.count = 0; g.hist = []; g.last = null; g.at = rNow(); return;
    }
    if (k !== g.count + 1) return false;
    g.count = k; g.last = id; g.hist.push({ k, by: id }); if (g.hist.length > 40) g.hist.shift(); g.at = rNow();
    if (g.count >= g.target) { g.reached = g.level; st.countBest = Math.max(st.countBest || 0, g.level); g.ph = 'lvl'; if (g.level % 3 === 0 && g.lives < 5) { g.lives += 1; g.bonus = true; } else g.bonus = false; }
  }
  let ctT = 0;
  GAMES.count = {
    icon: '🔢', name: '一起数数', sub: '全部一队，不准商量谁先数', how: '大家一起从 1 数到目标。谁都可以按「数」，但两个人同时按同一个号码就撞了，扣命从 1 重来。同一个人不可以连续数。不准讲好顺序，只能靠感觉。', tags: ['合作', '派对'], color: '#2b9bd9', min: 2, max: 12, chips: false, full: true,
    settings(V) { return V.countBest ? `<p class="hint">这个房间的纪录：第 ${V.countBest} 关</p>` : ''; },
    start(st, ids) { const g = { ids, level: 1, lives: 3, base: Math.max(8, ids.length + 4), best0: st.countBest || 0, t0: rNow() }; st.g = g; ctLevel(g); return g; },
    stop() { clearInterval(ctT); ctT = 0; },
    view(st) { return st.g; },
    acts: {
      tap(k) { save(st => ctTap(st, me.id, k)); },
      next() { save(st => { const g = st.g; if (g.ph !== 'lvl') return false; g.level += 1; ctLevel(g); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', K = `count:${V.gid}:${g.level}`, inGame = g.ids.includes(V.you), next = g.count + 1;
      const recent = g.hist.slice(-6);
      let body, bar;
      const head = `<div class="mind-h"><b>第 ${g.level} 关</b><span>数到 ${g.target}</span><span class="lives">${'❤️'.repeat(Math.max(0, g.lives))}${'🖤'.repeat(Math.max(0, 3 - g.lives))}</span></div>`;
      if (g.ph === 'over') {
        body = `<div class="mind-over"><h3>💥 撞完了</h3><p>你们一起过了 ${g.reached} 关</p>${g.reached > (g.best0 || 0) ? '<p class="rec">🏆 打破房间纪录！</p>' : g.best0 ? `<p class="hint">房间纪录：第 ${g.best0} 关</p>` : ''}</div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="ctAgain">再来一次</button><button class="btn big" id="ctLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      } else if (g.ph === 'lvl') {
        body = `<div class="mind-over"><h3>🎉 数到 ${g.target} 了！</h3><p>${g.bonus ? '奖励一条命 ❤️　' : ''}下一关要数到 ${g.target + 2}</p></div>`;
        bar = `<button class="btn gold big" id="ctNext">下一关</button>`;
      } else {
        const crashNow = g.crash && fx.t(K + ':c:' + g.crash.n) < 2500;
        body = `<div class="ct-big"><b class="popin" style="--eo:-${Math.round(fx.t(K + ':n:' + g.count + ':' + (g.crash ? g.crash.n : 0)))}ms">${g.count || '—'}</b><span>${g.count ? `${esc(pname(g.last))} 数的` : '谁先数 1？'}</span><div class="ct-bar"><i style="width:${(g.count / g.target) * 100}%"></i></div><small>${g.count} / ${g.target}</small></div>
          ${crashNow ? `<div class="badbox"><b>💥 ${esc(pname(g.crash.a))} 和 ${esc(pname(g.crash.b))} 一起数 ${g.crash.k}！</b><span>扣一条命，从 1 重来</span></div>` : ''}
          <div class="ct-hist">${recent.map(h => `<span>${h.k} ${esc(pname(h.by))}</span>`).join('')}</div>
          <div class="mind-rule">不准讲话，不准讲好顺序。觉得没人要数就按。</div>`;
        const blocked = g.last === V.you;
        bar = inGame ? `<button class="ct-btn nohold ${blocked ? 'off' : ''}" id="ctTap">${blocked ? '你刚刚数过，等别人' : `数 ${next}`}</button>` : `<div class="wait">这局你在旁边看</div>`;
      }
      return {
        html: `<div class="smain mind count">${head}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          on('ctAgain', lobby.start); on('ctLobby', lobby.toLobby); on('ctNext', A.next);
          const b = $('#ctTap'); if (b) b.onpointerdown = e => { e.preventDefault(); if (g.last === V.you) return sfx.err(); sfx.tap(); fx.vib(25); A.tap(next); };
          if (g.count && fx.once(K + ':s:' + g.count + ':' + (g.crash ? g.crash.n : 0)) && g.last !== V.you) sfx.pop();
          if (g.crash && fx.once(K + ':cs:' + g.crash.n)) { sfx.boom(); fx.shake(); fx.flash(); fx.vib(200); }
          if (g.ph === 'lvl' && fx.once(K + ':lvl')) { sfx.big(); fx.confetti(); }
          if (g.ph === 'over' && fx.once(K + ':over')) sfx.lose();
          // 电脑队友：隔一段随机时间数一下（有时会撞）
          if (isHost && !ctT) ctT = setInterval(() => {
            const s = S && S.phase === 'play' && S.game === 'count' && S.g; if (!s || s.ph !== 'play') return;
            const bots = s.ids.filter(id => isBot(id) && id !== s.last); if (!bots.length || Math.random() > 0.18) return;
            if (rNow() - s.at < 900) return;
            const id = bots[Math.floor(Math.random() * bots.length)], k = s.count + 1; save(st => ctTap(st, id, k));
          }, 300);
        },
      };
    },
  };

  // ═════════ 同频（合作猜刻度）═════════
  // 每轮一个人当「出题人」：他看得到目标在 0–100 的哪里（例如「冷 ←→ 热」的 73）。他打一个线索（例如「冷气房」）。
  // 其他人拖滑杆猜位置，全部按确定后开答案。大家越接近，全队分越多。轮流当出题人。
  const WV_PAIRS = [['冷', '热'], ['难吃', '好吃'], ['便宜', '贵'], ['没用', '超有用'], ['很丑', '很美'], ['安静', '吵'], ['小', '大'], ['慢', '快'], ['健康', '不健康'], ['无聊', '好玩'],
    ['软', '硬'], ['普通', '奇怪'], ['老土', '潮'], ['容易', '难'], ['安全', '危险'], ['小孩玩的', '大人玩的'], ['不香', '超香'], ['弱', '强'], ['低调', '高调'], ['讨厌', '喜欢'],
    ['不痛', '超痛'], ['短命', '长命'], ['正经', '搞笑'], ['平民', '有钱人'], ['旧', '新'], ['臭', '香'], ['乖', '坏'], ['不浪漫', '超浪漫'], ['城市', '乡下'], ['早上', '半夜']];
  const wvPts = d => (d <= 5 ? 4 : d <= 12 ? 3 : d <= 20 ? 2 : d <= 30 ? 1 : 0);
  function wvRound(st) {
    const g = st.g, pr = WV_PAIRS[g.order[g.ri % g.order.length]];
    g.ri += 1; g.giver = g.humans[(g.ri - 1) % g.humans.length]; g.pair = pr; g.target = 4 + Math.floor(Math.random() * 93);
    g.clue = null; g.guess = {}; g.lock = {}; g.ph = 'clue'; g.at = rNow();
  }
  function wvReveal(st) {
    const g = st.g; if (g.ph !== 'guess') return false;
    const gs = g.ids.filter(id => id !== g.giver && g.guess[id] != null);
    const avg = gs.length ? Math.round(gs.reduce((s, id) => s + g.guess[id], 0) / gs.length) : 50;
    g.avg = avg; g.gain = wvPts(Math.abs(avg - g.target)); g.score += g.gain; g.best = {};
    for (const id of gs) g.best[id] = Math.abs(g.guess[id] - g.target);
    g.ph = 'show'; g.at = rNow();
  }
  GAMES.wave = {
    icon: '📡', name: '同频', sub: '一个出线索，全队猜刻度', how: '出题人看得到目标在刻度的哪里（例如 冷 ←→ 热 的 73），打一个线索。其他人拖滑杆猜位置，大家平均越接近目标，全队分越多。轮流出题。', tags: ['合作', '派对'], color: '#7a4fd6', min: 2, max: 12, chips: false, full: true,
    defaults: { n: 8 },
    settings(V) { const o = gopt(V, 'wave'); return `<label>几轮</label><div class="seg">${[6, 8, 12].map(d => `<button class="${o.n === d ? 'on' : ''}" data-opt="wave:n:${d}">${d} 轮</button>`).join('')}</div>`; },
    start(st, ids) { const hs = shuffle(ids.filter(id => !isBot(id))); st.g = { ids, humans: hs.length ? hs : ids, n: gopt(st, 'wave').n || 8, ri: 0, order: kt.fresh(st, 'wave', WV_PAIRS.length, Math.min(WV_PAIRS.length, 20)), score: 0, t0: rNow() }; wvRound(st); return st.g; },
    view(st, pid) { const g = st.g; return g.ph === 'show' || g.ph === 'over' || pid === g.giver ? g : { ...g, target: null }; },
    acts: {
      clue(t) { t = String(t || '').trim().slice(0, 16); if (!t) return; save(st => { const g = st.g; if (g.ph !== 'clue' || g.giver !== me.id) return false; g.clue = t; g.ph = 'guess'; g.at = rNow(); }); },
      lock(v) { save(st => { const g = st.g; if (g.ph !== 'guess' || me.id === g.giver) return false; g.guess[me.id] = clamp(Math.round(v), 0, 100); g.lock[me.id] = 1; const need = g.ids.filter(id => id !== g.giver && !isBot(id)); g.ids.filter(isBot).forEach(id => { if (g.guess[id] == null) g.guess[id] = clamp(Math.round((g.target ?? 50) + (Math.random() - 0.5) * 50), 0, 100); }); if (need.every(id => g.lock[id])) wvReveal(st); }); },
      reveal() { save(st => wvReveal(st)); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.ri >= g.n) { g.ph = 'over'; st.waveBest = Math.max(st.waveBest || 0, g.score); if (g.ids.length > 1 && g.score >= g.n * 2) awardTeam(st, g.ids, g.score >= g.n * 3 ? 3 : 1); } else wvRound(st); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', K = `wave:${V.gid}:${g.ri}`, amG = g.giver === V.you, inGame = g.ids.includes(V.you);
      if (ui.wvK !== K) { ui.wvK = K; ui.wv = 50; }
      const mark = (v, cls, lab) => `<i class="wv-m ${cls}" style="left:${v}%"><em>${lab || ''}</em></i>`;
      const others = g.ids.filter(id => id !== g.giver);
      let scale = `<div class="wv-scale"><span>${esc(g.pair[0])}</span><div class="wv-track" id="wvTrack">`;
      if (g.target != null && (amG || g.ph === 'show')) scale += `<i class="wv-zone" style="left:${g.target}%"></i>${mark(g.target, 'tgt', '🎯')}`;
      if (g.ph === 'show') { scale += others.filter(id => g.guess[id] != null).map(id => mark(g.guess[id], 'g', esc(pname(id).slice(0, 2)))).join('') + mark(g.avg, 'avg', '平均'); }
      else if (!amG && g.ph === 'guess' && inGame) scale += mark(ui.wv, 'me', '你');
      scale += `</div><span>${esc(g.pair[1])}</span></div>`;
      let body, bar;
      const head = `<div class="mind-h"><b>第 ${Math.min(g.ri, g.n)} / ${g.n} 轮</b><span>全队 ${g.score} 分</span><span>出题：${esc(pname(g.giver))}</span></div>`;
      if (g.ph === 'over') {
        body = `<div class="mind-over"><h3>📡 全队 ${g.score} 分</h3><p>满分 ${g.n * 4}。${g.score >= g.n * 3 ? '你们根本同一个脑！' : g.score >= g.n * 2 ? '很有默契' : '再多玩几次就同频了'}</p>${V.waveBest ? `<p class="hint">房间纪录：${V.waveBest} 分</p>` : ''}</div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="wvAgain">再来一局</button><button class="btn big" id="wvLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      } else if (g.ph === 'clue') {
        body = `${scale}<div class="wv-msg">${amG ? `目标在 <b>${g.target}</b>（🎯）。打一个线索，让大家猜到这个位置。<br><small>例如 冷 ←→ 热 的 80，可以打「火锅」</small>` : `${esc(pname(g.giver))} 在想线索…`}</div>`;
        bar = amG ? `<div class="dg-in"><input id="wvIn" maxlength="16" placeholder="你的线索" autocomplete="off" enterkeyhint="send"><button class="btn gold" id="wvGo">出题</button></div>` : `<div class="wait">等出题人</div>`;
      } else if (g.ph === 'guess') {
        const locked = g.lock[V.you], waitN = others.filter(id => !isBot(id) && !g.lock[id]).length;
        body = `<div class="wv-clue"><small>${esc(pname(g.giver))} 的线索</small><b>${esc(g.clue)}</b></div>${scale}<div class="wv-msg">${amG ? '看大家猜，不可以提示！' : locked ? `你猜 ${g.guess[V.you]}，等其他人（还有 ${waitN} 个）` : '拖滑杆到你觉得的位置，按确定'}</div>
          <div class="wv-ppl">${others.map(id => `<span class="${g.lock[id] || isBot(id) ? 'ok' : ''}">${avatar(id, 'sm')}</span>`).join('')}</div>`;
        bar = !amG && inGame && !locked ? `<input type="range" min="0" max="100" value="${ui.wv}" id="wvR" class="wv-range"><button class="btn gold big" id="wvLock">确定：${ui.wv}</button>` : `<div class="wait">等大家猜</div>${isHost ? '<button class="link" id="wvShow">不等了，开答案</button>' : ''}`;
      } else {
        const close = others.filter(id => g.best[id] != null).sort((a, b) => g.best[a] - g.best[b])[0];
        body = `<div class="wv-clue"><small>线索</small><b>${esc(g.clue)}</b></div>${scale}<div class="wv-res"><b>+${g.gain}</b><span>目标 ${g.target}，大家平均 ${g.avg}（差 ${Math.abs(g.avg - g.target)}）</span>${close ? `<em>最准：${esc(pname(close))}（差 ${g.best[close]}）</em>` : ''}</div>`;
        bar = isHost || amG ? `<button class="btn gold big" id="wvNext">${g.ri >= g.n ? '看总分' : '下一轮'}</button>` : `<div class="wait">等下一轮</div>`;
      }
      return {
        html: `<div class="smain mind wave">${head}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          on('wvAgain', lobby.start); on('wvLobby', lobby.toLobby); on('wvShow', A.reveal); on('wvNext', A.next);
          const go = () => { const v = (($('#wvIn') || {}).value || '').trim(); if (!v) return fx.toast('先打线索'); sfx.ok(); A.clue(v); };
          on('wvGo', go); const i = $('#wvIn'); if (i) i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
          const r = $('#wvR'); if (r) r.oninput = () => { ui.wv = +r.value; const m = $('.wv-m.me'); if (m) m.style.left = ui.wv + '%'; const b = $('#wvLock'); if (b) b.textContent = '确定：' + ui.wv; };
          on('wvLock', () => { sfx.ok(); A.lock(ui.wv); });
          if (g.ph === 'show' && fx.once(K + ':s')) { sfx.flip(); setTimeout(() => { if (g.gain >= 3) { sfx.big(); fx.confetti(); } else if (g.gain) sfx.win(); else sfx.lose(); }, 400); }
          if (g.ph === 'over' && fx.once(K + ':o')) sfx.big();
          if (g.ph === 'guess' && fx.once(K + ':g')) sfx.pop();
        },
      };
    },
  };

  // ═════════ 大老二（4 个人）═════════
  // 52 张，每人 13 张。大小：3 < 4 < … < K < A < 2；花色：方块 < 梅花 < 红心 < 黑桃。
  // 拿到方块 3 的人先出，第一手要有方块 3。可以出：单张、对子、三条、5 张（顺子 < 同花 < 葫芦 < 四条带一 < 同花顺）。
  // 要出一样张数、比上家大；不要就「过」。其他三个人都过，最后出的人重新随便出。先出完的赢，其他人照剩几张赔。
  const B2_R = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 1, 2], B2_S = ['D', 'C', 'H', 'S'];
  const b2v = c => B2_R.indexOf(c.r) * 4 + B2_S.indexOf(c.s); // 一张牌的大小（0 = 方块 3，51 = 黑桃 2）
  const b2rk = c => B2_R.indexOf(c.r);
  const B2_FIVE = ['', '顺子', '同花', '葫芦', '四条', '同花顺'];
  function b2Combo(cs) { // 认这几张是什么牌型；不行就 null。key 越大越大
    const n = cs.length, v = cs.map(b2v).sort((a, b) => a - b), r = cs.map(b2rk).sort((a, b) => a - b);
    if (n === 1) return { n, t: 0, key: v[0], name: '单张' };
    if (n === 2 && r[0] === r[1]) return { n, t: 0, key: v[1], name: '对子' };
    if (n === 3 && r[0] === r[2]) return { n, t: 0, key: v[2], name: '三条' };
    if (n !== 5) return null;
    const flush = cs.every(c => c.s === cs[0].s), uniq = new Set(r).size === 5;
    // 顺子：连着的 5 张，2 也可以放（J-Q-K-A-2、A-2-3-4-5、2-3-4-5-6 都算）
    const rs = r.join(), straight = uniq && (r[4] - r[0] === 4 || rs === '0,1,2,11,12' || rs === '0,1,2,3,12');
    const cnt = {}; r.forEach(x => (cnt[x] = (cnt[x] || 0) + 1)); const g = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    if (straight && flush) return { n, t: 5, key: v[4], name: '同花顺' };
    if (g[0][1] === 4) return { n, t: 4, key: +g[0][0], name: '四条' };
    if (g[0][1] === 3 && g[1][1] === 2) return { n, t: 3, key: +g[0][0], name: '葫芦' };
    if (flush) return { n, t: 2, key: B2_S.indexOf(cs[0].s) * 100 + v[4], name: '同花' };
    if (straight) return { n, t: 1, key: v[4], name: '顺子' };
    return null;
  }
  const b2Beats = (a, b) => !b || (a.n === b.n && (a.t > b.t || (a.t === b.t && a.key > b.key)));
  function b2Options(hand, need) { // 手上全部可以出的组合（电脑和「提示」用）
    const out = [], by = {}; hand.forEach(c => (by[b2rk(c)] = by[b2rk(c)] || []).push(c));
    const add = cs => { const k = b2Combo(cs); if (k && b2Beats(k, need)) out.push({ cs, k }); };
    if (!need || need.n === 1) hand.forEach(c => add([c]));
    if (!need || need.n === 2) Object.values(by).forEach(g => { for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) add([g[i], g[j]]); });
    if (!need || need.n === 3) Object.values(by).forEach(g => { if (g.length >= 3) add(g.slice(0, 3)); });
    if (!need || need.n === 5) {
      const ranks = Object.keys(by).map(Number).sort((a, b) => a - b);
      for (const seq of [...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(lo => [0, 1, 2, 3, 4].map(d => lo + d)), [11, 12, 0, 1, 2], [12, 0, 1, 2, 3]]) { const run = seq.map(k => by[k]); if (run.every(Boolean)) { add(run.map(g => g[0])); add(run.map(g => g[g.length - 1])); } }
      for (const s of B2_S) { const f = hand.filter(c => c.s === s).sort((a, b) => b2v(a) - b2v(b)); if (f.length >= 5) { add(f.slice(0, 5)); add(f.slice(-5)); } }
      const trips = Object.values(by).filter(g => g.length >= 3), pairs = Object.values(by).filter(g => g.length >= 2);
      for (const t of trips) for (const p of pairs) if (b2rk(p[0]) !== b2rk(t[0])) add([...t.slice(0, 3), ...p.slice(0, 2)]);
      for (const q of Object.values(by).filter(g => g.length === 4)) { const k = hand.find(c => b2rk(c) !== b2rk(q[0])); if (k) add([...q, k]); }
    }
    return out.sort((a, b) => a.k.t - b.k.t || a.k.key - b.k.key);
  }
  const b2Sort = (h, mode) => h.slice().sort((a, b) => (mode === 's' ? B2_S.indexOf(a.s) - B2_S.indexOf(b.s) || b2v(a) - b2v(b) : b2v(a) - b2v(b)));
  function b2Deal(st) {
    const g = st.g, deck = shuffle(ALL52_B2.map(c => ({ ...c })));
    g.hands = {}; g.seats.forEach((id, i) => (g.hands[id] = b2Sort(deck.slice(i * 13, i * 13 + 13))));
    g.turn = g.seats.findIndex(id => g.hands[id].some(c => c.r === 3 && c.s === 'D'));
    g.last = null; g.lastBy = null; g.passes = 0; g.first = true; g.ph = 'play'; g.res = null; g.log = []; g.at = rNow(); g.round = (g.round || 0) + 1;
  }
  const ALL52_B2 = []; for (const s of B2_S) for (let r = 1; r <= 13; r++) ALL52_B2.push({ id: s + r, r, s });
  function b2Play(st, id, ids) {
    const g = st.g; if (g.ph !== 'play' || g.seats[g.turn] !== id) return false;
    const h = g.hands[id], cs = ids.map(x => h.find(c => c.id === x)); if (cs.some(c => !c) || new Set(ids).size !== ids.length) return false;
    const k = b2Combo(cs); if (!k) return false;
    if (g.first && !cs.some(c => c.r === 3 && c.s === 'D')) return false; // 第一手要有方块 3
    if (g.last && !b2Beats(k, g.last)) return false;
    g.hands[id] = h.filter(c => !ids.includes(c.id));
    g.last = { ...k, cards: b2Sort(cs) }; g.lastBy = id; g.passes = 0; g.first = false; g.n = (g.n || 0) + 1;
    g.log.push({ by: id, name: k.name }); if (g.log.length > 8) g.log.shift();
    if (!g.hands[id].length) return b2End(st, id);
    g.turn = (g.turn + 1) % g.seats.length; g.at = rNow();
  }
  function b2Pass(st, id) {
    const g = st.g; if (g.ph !== 'play' || g.seats[g.turn] !== id || !g.last) return false; // 自己先出时不可以过
    g.passes += 1; g.turn = (g.turn + 1) % g.seats.length; g.at = rNow(); g.passN = (g.passN || 0) + 1;
    if (g.passes >= g.seats.length - 1) { g.last = null; g.passes = 0; g.turn = g.seats.indexOf(g.lastBy); g.clearN = (g.clearN || 0) + 1; } // 其他人都过：最后出的人重新随便出
  }
  function b2End(st, win) {
    const g = st.g; g.ph = 'end'; g.res = { win, pay: {} };
    let tot = 0;
    for (const id of g.seats) {
      if (id === win) continue;
      const n = g.hands[id].length, m = n === 13 ? 3 : n >= 10 ? 2 : 1, amt = n * m * g.bet;
      g.res.pay[id] = { n, m, amt }; tot += amt;
      const p = st.players.find(q => q.id === id); if (p) p.chips -= amt;
    }
    const pw = st.players.find(q => q.id === win); if (pw) pw.chips += tot; g.res.tot = tot;
    g.score[win] = (g.score[win] || 0) + 1;
    award(st, g.seats.slice().sort((a, b) => g.hands[a].length - g.hands[b].length));
  }
  function b2Bot(st, id) { // 电脑：出得起最小的；自己先出就出最小的组合（手上剩很少就出大的）
    const g = st.g, h = g.hands[id];
    let opts = b2Options(h, g.last);
    if (g.first) opts = opts.filter(o => o.cs.some(c => c.r === 3 && c.s === 'D'));
    if (!opts.length) return b2Pass(st, id);
    if (g.last && g.lastBy && g.hands[g.lastBy].length > 3 && opts[0].k.key > 40 && Math.random() < 0.5) return b2Pass(st, id); // 不要太早丢 2
    let pick = opts[0];
    if (!g.last) { const five = opts.filter(o => o.k.n === 5), pair = opts.filter(o => o.k.n === 2); if (five.length && Math.random() < 0.6) pick = five[0]; else if (pair.length && Math.random() < 0.5) pick = pair[0]; }
    return b2Play(st, id, pick.cs.map(c => c.id));
  }
  let b2T = 0;
  GAMES.big2 = {
    icon: '🂡', name: '大老二', sub: '4 个人，先出完的赢', how: '每人 13 张。3 最小、2 最大；花色 黑桃 > 红心 > 梅花 > 方块。拿到方块 3 的先出。出单张、对子、三条或 5 张牌型，要比上家大；不要就过。先出完的赢，其他人照剩几张赔（10 张以上 ×2，13 张 ×3）。', tags: ['牌局'], color: '#2b6fc0', min: 1, max: 12, chips: true, full: true,
    defaults: { bet: 1 },
    settings(V) { const o = gopt(V, 'big2'); return `<label>每剩一张牌赔多少</label><div class="seg">${[1, 2, 5, 10].map(b => `<button class="${o.bet === b ? 'on' : ''}" data-opt="big2:bet:${b}">${b}</button>`).join('')}</div><p class="hint">只有 4 个位子：在线的前 4 个人玩，不够 4 个就电脑补。</p>`; },
    start(st, ids) {
      const hs = ids.filter(id => !isBot(id)), bots = ids.filter(isBot), seats = [...hs, ...bots].slice(0, 4);
      let k = 0; while (seats.length < 4) { const id = 'bot' + Math.random().toString(36).slice(2, 9); seats.push(id); st.players.push({ id, name: '电脑 ' + (++k + bots.length), chips: st.startChips || 100, bot: true }); }
      st.g = { seats, bet: gopt(st, 'big2').bet || 1, score: {}, t0: rNow() }; b2Deal(st); return st.g;
    },
    stop() { clearInterval(b2T); b2T = 0; },
    view(st, pid) { const g = st.g; return g.ph === 'end' ? g : { ...g, hands: Object.fromEntries(g.seats.map(id => [id, id === pid ? g.hands[id] : g.hands[id].length])) }; },
    acts: {
      play(ids) { save(st => b2Play(st, me.id, ids)); },
      pass() { save(st => b2Pass(st, me.id)); },
      again() { save(st => { if (st.g.ph !== 'end') return false; b2Deal(st); }); },
      skip() { const w = S.g.seats[S.g.turn]; /* 按的时候轮到谁：他刚好自己出了，就不可以帮下一个人出 */ save(st => { const g = st.g; if (g.ph !== 'play' || g.seats[g.turn] !== w) return false; return b2Bot(st, w); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', K = `big2:${V.gid}:${g.round}`, mi = g.seats.indexOf(V.you), inGame = mi >= 0;
      const mine = inGame && Array.isArray(g.hands[V.you]) ? b2Sort(g.hands[V.you], ui.b2s) : [];
      const cnt = id => (Array.isArray(g.hands[id]) ? g.hands[id].length : g.hands[id]);
      if (ui.b2K !== K) { ui.b2K = K; ui.b2sel = []; }
      ui.b2sel = (ui.b2sel || []).filter(id => mine.some(c => c.id === id));
      const cur = g.seats[g.turn], myTurn = g.ph === 'play' && cur === V.you;
      const selCs = ui.b2sel.map(id => mine.find(c => c.id === id)), selK = selCs.length ? b2Combo(selCs) : null;
      const okPlay = myTurn && selK && b2Beats(selK, g.last) && (!g.first || selCs.some(c => c.r === 3 && c.s === 'D'));
      // 别人：左、上、右（从我开始顺时针）
      const rel = k => g.seats[((inGame ? mi : 0) + k) % 4];
      const seat = (id, pos) => { const n = cnt(id), p = V.players.find(q => q.id === id) || {}; return `<div class="b2s ${pos} ${id === cur && g.ph === 'play' ? 'turn' : ''} ${g.res && g.res.win === id ? 'win' : ''}">${avatar(id, 'sm')}<b>${esc(pname(id))}</b><span class="b2n ${n <= 3 && g.ph === 'play' ? 'low' : ''}">🂠 ${n}</span><small>${p.chips ?? ''}</small>${g.ph === 'end' && g.res.pay[id] ? `<em class="dn">-${g.res.pay[id].amt}</em>` : g.ph === 'end' && g.res.win === id ? `<em class="up">+${g.res.tot}</em>` : ''}${g.ph === 'end' ? `<div class="b2left">${(g.hands[id] || []).map(c => faceHTML(c, 20, 'sm')).join('')}</div>` : ''}</div>`; };
      const L = g.last, mid = L ? `<div class="b2mid popin" style="--eo:-${Math.round(fx.t(K + ':p:' + g.n))}ms"><small>${esc(pname(g.lastBy))} 出 ${L.name}</small><div class="b2cards">${L.cards.map(c => faceHTML(c, 42, 'sm')).join('')}</div></div>`
        : `<div class="b2mid"><small>${g.ph === 'end' ? '' : g.first ? `${esc(pname(cur))} 有方块 3，先出（要有方块 3）` : `${esc(pname(cur))} 随便出`}</small></div>`;
      const table = `<div class="b2tbl">${inGame ? '' : seat(rel(0), 'bot')}${seat(rel(1), 'r')}${seat(rel(2), 't')}${seat(rel(3), 'l')}${mid}</div>`;
      const W = 62;
      // 可以出的组合：直接点就选好（不用一张一张找）
      let opts = myTurn ? b2Options(mine, g.last) : []; if (g.first) opts = opts.filter(x => x.cs.some(c => c.r === 3 && c.s === 'D'));
      const lbl = c => `<i class="${c.s === 'H' || c.s === 'D' ? 'rd' : ''}">${RANK(c.r)}${SUIT[c.s]}</i>`, grp = {};
      opts.forEach(o => { (grp[o.k.name] = grp[o.k.name] || []).push(o); });
      const chips = myTurn ? `<div class="b2opts">${opts.length ? Object.entries(grp).map(([nm, arr]) => arr.slice(0, nm === '单张' ? 4 : 3).map(o => `<button class="b2o nohold ${o.cs.every(c => ui.b2sel.includes(c.id)) && o.cs.length === ui.b2sel.length ? 'on' : ''}" data-b2o="${o.cs.map(c => c.id).join(',')}"><small>${nm}</small>${o.cs.map(lbl).join('')}</button>`).join('')).join('') : `<span class="b2none">${g.last ? '没有比得过的牌，按「过」' : ''}</span>`}</div>` : '';
      const hand = inGame ? chips + `<div class="b2hand">${mine.map(c => `<button class="b2c nohold ${ui.b2sel.includes(c.id) ? 'sel' : ''}" data-b2="${c.id}">${faceHTML(c, W)}</button>`).join('')}</div>` : '';
      let bar;
      if (g.ph === 'end') {
        const p = g.res.pay[V.you];
        bar = `<div class="b2res">${g.res.win === V.you ? `🏆 你赢了！+${g.res.tot}` : `${esc(pname(g.res.win))} 出完了${p ? `　你剩 ${p.n} 张${p.m > 1 ? ' ×' + p.m : ''}，赔 ${p.amt}` : ''}`}</div>` + (isHost ? `<div class="row2"><button class="btn gold big" id="b2Again">再来一局</button><button class="btn big" id="b2Lobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`);
      } else if (myTurn) {
        bar = `<div class="b2tip ${selK ? (okPlay ? 'ok' : 'no') : ''}">${selK ? (okPlay ? selK.name : g.first && !selCs.some(c => c.r === 3 && c.s === 'D') ? '第一手要有方块 3' : `${selK.name}，但是比不过`) : selCs.length ? '这几张不是牌型' : g.last ? `要比 ${L.name} 大` : '轮到你，随便出'}</div>
          <div class="row2"><button class="btn gold big" id="b2Go" ${okPlay ? '' : 'disabled'}>出牌</button><button class="btn big" id="b2Hint">💡 提示</button>${g.last ? '<button class="btn big" id="b2Pass">过</button>' : ''}</div><div class="links">${ui.b2sel.length ? '<button class="link" id="b2Clr">全部放下</button>' : ''}<button class="link" id="b2Sort">${ui.b2s === 's' ? '按大小排' : '按花色排'}</button></div>`;
      } else bar = `<div class="wait">${inGame ? '' : '这局你在旁边看。'}等 ${esc(pname(cur))} 出牌</div>${inGame ? `<div class="links"><button class="link" id="b2Sort">${ui.b2s === 's' ? '按大小排' : '按花色排'}</button></div>` : ''}${isHost && !isBot(cur) ? '<button class="link" id="b2Skip">他不动，帮他出</button>' : ''}`;
      return {
        html: `<div class="smain big2">${table}${hand}</div><div class="bar">${bar}</div>`,
        bind() {
          $$('[data-b2]').forEach(b => (b.onclick = () => { const id = b.dataset.b2;
            // 聪明选：轮到我、还没选、桌上是对子 / 三条 / 五张 → 点一张就帮你配好最小的那组
            if (myTurn && !ui.b2sel.length && g.last && g.last.n > 1) { const o = opts.find(x => x.cs.some(c => c.id === id)); if (o) { ui.b2sel = o.cs.map(c => c.id); sfx.tap(); render(); return; } }
            ui.b2sel = ui.b2sel.includes(id) ? ui.b2sel.filter(x => x !== id) : [...ui.b2sel, id]; sfx.tap(); render(); }));
          $$('[data-b2o]').forEach(b => (b.onclick = () => { const ids = b.dataset.b2o.split(','); ui.b2sel = ui.b2sel.length === ids.length && ids.every(x => ui.b2sel.includes(x)) ? [] : ids; sfx.tap(); render(); }));
          on('b2Clr', () => { ui.b2sel = []; render(); });
          on('b2Go', () => { if (!okPlay) return; sfx.card(); fx.vib(20); const ids = ui.b2sel.slice(); ui.b2sel = []; A.play(ids); });
          on('b2Pass', () => { sfx.tap(); ui.b2sel = []; A.pass(); });
          on('b2Sort', () => { ui.b2s = ui.b2s === 's' ? '' : 's'; render(); });
          on('b2Hint', () => { let o = b2Options(mine, g.last); if (g.first) o = o.filter(x => x.cs.some(c => c.r === 3 && c.s === 'D')); if (!o.length) return fx.toast(g.last ? '没有比得过的，按「过」' : '…'); const i = (ui.b2h = ((ui.b2h || 0) + 1) % o.length); ui.b2sel = o[i].cs.map(c => c.id); render(); });
          on('b2Again', A.again); on('b2Lobby', lobby.toLobby); on('b2Skip', A.skip);
          if (g.n && fx.once(K + ':s:' + g.n)) { sfx.card(); if (L && L.n === 5) sfx.whoosh(); if (L && L.t >= 4) { fx.shake(); sfx.boom(); } }
          if (g.passN && fx.once(K + ':ps:' + g.passN)) sfx.tap();
          if (g.clearN && fx.once(K + ':cl:' + g.clearN)) sfx.flip();
          if (myTurn && fx.once(K + ':me:' + (g.n || 0) + ':' + (g.passN || 0))) fx.vib(40);
          if (g.ph === 'end' && fx.once(K + ':end')) { if (g.res.win === V.you) { sfx.big(); fx.confetti(); } else sfx.lose(); }
          if (isHost && !b2T) b2T = setInterval(() => {
            const s = S && S.phase === 'play' && S.game === 'big2' && S.g; if (!s || s.ph !== 'play') return;
            const id = s.seats[s.turn]; if (isBot(id) && rNow() - s.at > 1100 + Math.random() * 500) save(st => (st.g.ph === 'play' && st.g.seats[st.g.turn] === id ? b2Bot(st, id) : false));
          }, 400);
        },
      };
    },
  };

  // ═════════ 屁屁泳圈 ═════════
  // 大家坐在同一个游泳圈上。按住 💨 就放屁：屁往外喷，泳圈就往反方向推（前面的人放 → 往后；后面的人放 → 往前；左右一起放 → 抵消）。
  // 每个人只可以在自己那一格里面左右移动。撞到石头 / 刺墙泳圈会转。
  // 合作：一关一关过，时间内到终点。两队比赛：两个泳圈抢先到终点，可以互撞。
  // 网络：每个人只送自己的「位置 + 有没有在放屁」；房主算泳圈的物理，0.1 秒广播一次；大家用同样的物理自己补中间。
  const FT = { R: 58, P: 330, DRAG: 1.15, ADRAG: 1.6, SEAT_V: 150, GD: 0.34, GR: 0.4, MAXSEAT: 6, W: 470 };
  const FT_ANI = ['🐷', '🐶', '🐱', '🐸', '🐵', '🐰', '🐼', '🦊', '🐨', '🐯', '🐮', '🐔'];
  // 机关：💣水雷 🐊鳄鱼 🦈鲨鱼 ⚡电门 🌀漩涡中心 🌵刺墙 🚧夹门 🌀风车 🐡河豚 = 会死；🪵木头 🪨石头 = 弹开；🌬️侧风 / 🌊急流 = 推你；⏫加速板 🌶️辣椒 ⭐星星 = 好东西
  const D0 = { L: 6000, w: 300, cur: 26, rocks: 6, logs: 0, pools: 0, spikes: false, mines: 4, gates: 0, sharks: 0, chili: 3, rapids: 2, drag: 1, walls: 0, spins: 0, winds: 0, boosts: 0, fish: 0, sp: 1 };
  const FT_MAPS = [
    { name: '小河漂漂', icon: '🏞️', L: 5000, rocks: 8, mines: 4, rapids: 2, boosts: 2 },
    { name: '鳄鱼湾', icon: '🐊', L: 6500, w: 290, logs: 5, spikes: true, mines: 5, rapids: 3, boosts: 2 },
    { name: '漩涡谷', icon: '🌀', L: 7000, pools: 7, mines: 6, rapids: 3, gates: 1, logs: 2, boosts: 2 },
    { name: '风车湖', icon: '🎡', L: 7000, w: 310, spins: 5, winds: 3, mines: 5, rapids: 3, drag: 0.8, boosts: 2 },
    { name: '冰湖电门', icon: '⚡', L: 7500, w: 310, cur: 0, rocks: 12, gates: 6, mines: 6, spins: 2, pools: 1, drag: 0.35, rapids: 2 },
    { name: '鲨鱼海', icon: '🦈', L: 8000, w: 320, cur: 18, sharks: 7, mines: 8, gates: 3, walls: 2, rapids: 4, pools: 2, drag: 0.8, chili: 4 },
    { name: '狂风峡', icon: '🌪️', L: 8500, w: 280, winds: 6, walls: 4, spikes: true, rapids: 4, mines: 6, logs: 3, chili: 4 },
    { name: '河豚礁', icon: '🐡', L: 8500, w: 310, fish: 11, spins: 4, sharks: 3, mines: 6, rapids: 4, pools: 2, chili: 4 },
    { name: '夹门地狱', icon: '🚧', L: 9000, w: 290, walls: 8, spins: 4, gates: 4, pools: 3, logs: 4, spikes: true, mines: 6, rapids: 5, chili: 4 },
    { name: '大魔王', icon: '👹', L: 10000, w: 270, walls: 5, spins: 5, gates: 4, pools: 4, logs: 4, spikes: true, mines: 9, rapids: 6, sharks: 4, fish: 6, winds: 3, chili: 5, sp: 1.15 },
    { name: '石头迷宫', icon: '🪨', L: 9000, w: 340, cur: 14, rocks: 34, mines: 8, logs: 3, rapids: 3, gates: 2, chili: 4, boosts: 3 },
    { name: '鳄鱼急流', icon: '🐊', L: 9500, w: 280, logs: 8, spikes: true, rapids: 9, winds: 3, mines: 7, sharks: 2, chili: 5, boosts: 3, sp: 1.1 },
    { name: '电鳗夜河', icon: '🌙', L: 10000, w: 300, cur: 8, gates: 10, fish: 8, mines: 8, pools: 3, rocks: 8, drag: 0.55, chili: 5, sp: 1.15 },
    { name: '台风漩涡海', icon: '🌪️', L: 10500, w: 330, pools: 9, spins: 7, winds: 6, sharks: 4, mines: 8, rapids: 4, chili: 5, sp: 1.2 },
    { name: '屁王之路', icon: '👑', L: 12000, w: 260, walls: 7, spins: 6, gates: 6, pools: 5, logs: 5, spikes: true, mines: 12, rapids: 7, sharks: 6, fish: 8, winds: 5, rocks: 10, chili: 6, sp: 1.3 },
  ].map(m => ({ ...D0, ...m }));
  // 新玩法用的河：⭐ 抢星星（90 秒拿最多星星）、♾️ 无尽漂流（越走越难，看能漂多远）
  const FT_SP = {
    star: { ...D0, name: '星星湖', icon: '⭐', L: 9000, w: 360, cur: 12, rocks: 10, mines: 7, pools: 2, spins: 2, rapids: 2, chili: 4, boosts: 3, stars: 30, seed: 2001 },
    endless: { ...D0, name: '无尽河', icon: '♾️', L: 60000, w: 300, rocks: 50, logs: 14, pools: 16, mines: 60, gates: 14, sharks: 14, walls: 14, spins: 14, winds: 10, fish: 18, rapids: 22, chili: 24, boosts: 14, stars: 15, ramp: 1, seed: 3001 },
  };
  const FT_STAR_T = 90;
  const ftKey = g => (g.mode === 'star' || g.mode === 'endless' ? g.mode : g.map);
  const ftMapInfo = g => (typeof ftKey(g) === 'string' ? FT_SP[ftKey(g)] : FT_MAPS[g.map]);
  const ftWrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const ftMap = (mi, hell) => { const m = { ...(typeof mi === 'string' ? FT_SP[mi] : FT_MAPS[mi]) }; if (hell) { for (const k of ['rocks', 'logs', 'pools', 'mines', 'gates', 'sharks', 'walls', 'spins', 'winds', 'fish', 'rapids']) m[k] = Math.round(m[k] * 1.5 + (m[k] ? 1 : 0)); m.w = Math.round(m.w * 0.86); m.sp *= 1.3; m.chili = Math.max(2, m.chili - 1); m.boosts = Math.max(0, m.boosts - 1); m.hell = true; } return m; };
  const FT_LIVES = 3, FT_HELL_LIVES = 1, FT_DEAD = 1.7;
  const FT_WHY = { bank: '💥 撞到岸边了！', spike: '🌵 撞到刺了！', whirl: '🌀 被漩涡吸走！', mine: '💣 碰到水雷！', croc: '🐊 被鳄鱼咬！', shark: '🦈 被鲨鱼咬！', zap: '⚡ 被电到了！', wall: '🚧 被夹门夹到！', spin: '🎡 被风车打到！', fish: '🐡 被河豚刺到！' };
  function ftCourse(mi, hell) { // 地图：河道中线、宽度、石头、木头、漩涡（同一张地图大家算出来一样）
    const m = ftMap(mi, hell), r = rng32((m.seed || 9000 + mi * 77) + (hell ? 5 : 0)), U = () => (m.ramp ? Math.sqrt(r()) : r()), F = f => (m.ramp ? Math.sqrt(f) : f), c = { m, L: m.L, rocks: [], logs: [], pools: [], mines: [], chili: [], gates: [], sharks: [], walls: [], spins: [], winds: [], boosts: [], fish: [], stars: [], cps: Array.from({ length: Math.floor((m.L - 400) / 900) }, (_, k) => -(k + 1) * 900), rapids: [] };
    const ph = [r() * 6, r() * 6, r() * 6];
    c.cx = y => 160 * Math.sin(y * 0.0011 + ph[0]) * Math.min(1, -y / 700) + 70 * Math.sin(y * 0.0029 + ph[1]);
    c.hw = y => m.w + 45 * Math.sin(y * 0.002 + ph[2]);
    const free = (x, y, rad) => c.rocks.concat(c.pools, c.mines, c.chili, c.spins, c.fish, c.boosts, c.stars).every(o => Math.hypot(o.x - x, o.y - y) > o.r + rad + 2 * FT.R);
    const nearCp = (y, d) => y > -900 || c.cps.some(cp => Math.abs(cp - y) < d); // 起点和 🚩 附近留空，复活不会马上死
    for (let i = 0, k = 0; i < m.rocks && k < 400; k++) { const y = -500 - U() * (m.L - 800), rad = 26 + r() * 30, x = c.cx(y) + (r() - 0.5) * 1.5 * (c.hw(y) - rad); if (free(x, y, rad)) { c.rocks.push({ x, y, r: rad }); i++; } }
    for (let i = 0, k = 0; i < m.pools && k < 400; k++) { const y = -700 - U() * (m.L - 1100), x = c.cx(y) + (r() - 0.5) * c.hw(y), rad = 95 + r() * 40; if (!nearCp(y, rad + 120) && free(x, y, rad)) { c.pools.push({ x, y, r: rad, s: r() < 0.5 ? 1 : -1 }); i++; } }
    for (let i = 0; i < m.logs; i++) { const y = -800 - F((i + 0.5) / m.logs) * (m.L - 1200); c.logs.push({ y, amp: c.hw(y) * 0.75, sp: 0.55 + r() * 0.5, ph: r() * 6, len: 150 + r() * 70 }); }
    const put = (arr, n, rad, pre) => { for (let i = 0, k = 0; i < n && k < 800; k++) { const y = -650 - U() * (m.L - 950); if (nearCp(y, rad + 150)) continue; const x2 = c.cx(y) + (r() - 0.5) * 1.7 * (c.hw(y) - rad - 20), x = x2; if (free(x, y, rad)) { arr.push({ x, y, r: rad, id: pre + i }); i++; } } };
    for (let i = 0; i < m.rapids; i++) { const y0 = -900 - F((i + 0.3 + r() * 0.4) / m.rapids) * (m.L - 1500); c.rapids.push({ y0, y1: y0 - 200 - r() * 90, f: 400 }); }
    // 横向的东西（夹门、侧风、急流、电门）平均分开，不要叠在一起
    const slots = []; for (let i = 0; i < m.walls; i++) slots.push('w'); for (let i = 0; i < m.winds; i++) slots.push('d');
    slots.sort(() => r() - 0.5).forEach((kd, i) => { let y = -1300 - F((i + 0.5) / slots.length) * (m.L - 1900) + (r() - 0.5) * 120; if (nearCp(y, 330)) y -= 450;
      if (kd === 'w') c.walls.push({ y, gap: (m.hell ? 160 : 185) + r() * 30, amp: c.hw(y) * 0.55, sp: (0.5 + r() * 0.5) * m.sp, ph: r() * 6 });
      else c.winds.push({ y0: y + 160, y1: y - 160, f: (r() < 0.5 ? -1 : 1) * (240 + r() * 80) * (m.hell ? 1.2 : 1) }); });
    put(c.spins, m.spins, 125, 'p'); c.spins.forEach(o => { o.len = 105 + r() * 30; o.sp = (r() < 0.5 ? -1 : 1) * (1 + r() * 0.8) * m.sp; o.ph = r() * 6; o.x = clamp(o.x, c.cx(o.y) - c.hw(o.y) + o.len + 20, c.cx(o.y) + c.hw(o.y) - o.len - 20); });
    put(c.fish, m.fish, 40, 'f'); c.fish.forEach(o => { o.per = (2.6 + r() * 1.4) / m.sp; o.ph = r() * 4; });
    put(c.boosts, m.boosts, 42, 'b');
    put(c.mines, m.mines, 17, 'm'); put(c.chili, m.chili, 22, 'c');
    put(c.stars, m.stars || 3, 20, 's'); // ⭐ 每关 3 颗，放在危险的地方附近

    for (let i = 0; i < m.gates; i++) { const y = -1000 - F((i + 0.5) / m.gates) * (m.L - 1500); c.gates.push({ y, per: 3.4 + r() * 1.2, on: 1.4 + r() * 0.5, ph: r() * 4 }); }
    for (let i = 0; i < m.sharks; i++) { const y0 = -900 - F((i + 0.5) / m.sharks) * (m.L - 1300); c.sharks.push({ y0, ax: c.hw(y0) * 0.72, ay: 110 + r() * 70, sp: 0.6 + r() * 0.45, ph: r() * 6 }); }
    return c;
  }
  const ftWallX = (c, w, t) => c.cx(w.y) + Math.sin(t * w.sp + w.ph) * w.amp;
  const ftFishR = (f, t) => 16 + 34 * Math.max(0, Math.sin(((t + f.ph) / f.per) * Math.PI * 2));
  const ftSegD = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy, u = clamp(((px - ax) * vx + (py - ay) * vy) / l, 0, 1); return Math.hypot(px - ax - u * vx, py - ay - u * vy); };
  const ftShark = (c, s, t) => { const a = t * s.sp * c.m.sp + s.ph; return { x: c.cx(s.y0) + Math.sin(a) * s.ax, y: s.y0 + Math.sin(2 * a) * s.ay * 0.5, dir: Math.cos(a) >= 0 ? 1 : -1 }; };
  const ftGate = (g, t) => { const u = (((t + g.ph) % g.per) + g.per) % g.per; return u < g.on ? 2 : u > g.per - 0.7 ? 1 : 0; }; // 2 = 有电，1 = 快要有电
  function ftHazard(c, ring, t, gone) { // 房主才判断死没死
    const m = c.m, R = FT.R;
    for (const o of c.chili) if (!gone.has(o.id) && Math.hypot(o.x - ring.x, o.y - ring.y) < o.r + R) return { chili: o.id };
    { const cx = c.cx(ring.y), hw = c.hw(ring.y); if (Math.abs(ring.x - cx) > hw - R - 2) return { why: m.spikes ? 'spike' : 'bank' }; }
    for (const p of c.pools) if (Math.hypot(p.x - ring.x, p.y - ring.y) < p.r * 0.22) return { why: 'whirl' };
    for (const o of c.mines) if (!gone.has(o.id) && Math.hypot(o.x - ring.x, o.y - ring.y) < o.r + R * 0.85) return { why: 'mine', key: o.id };
    if (m.spikes) for (const l of c.logs) if (Math.abs(l.y - ring.y) < 18 + R + 3) { const lx = ftLogX(c, l, t); for (let k = -2; k <= 2; k++) if (Math.hypot(lx + (k * l.len) / 4 - ring.x, l.y - ring.y) < 18 + R + 3) return { why: 'croc' }; }
    for (const s of c.sharks) { const p = ftShark(c, s, t); if (Math.hypot(p.x - ring.x, p.y - ring.y) < 30 + R * 0.8) return { why: 'shark' }; }
    for (const g of c.gates) if (Math.abs(g.y - ring.y) < R * 0.6 && ftGate(g, t) === 2) return { why: 'zap' };
    for (const o of c.stars) if (!gone.has(o.id) && Math.hypot(o.x - ring.x, o.y - ring.y) < o.r + R) return { star: o.id };
    for (const w of c.walls) if (Math.abs(w.y - ring.y) < 14 + R * 0.75 && Math.abs(ring.x - ftWallX(c, w, t)) > w.gap / 2 - R * 0.75) return { why: 'wall' };
    for (const o of c.spins) if (Math.abs(o.y - ring.y) < o.len + R) { const a = t * o.sp + o.ph, dx = Math.cos(a) * o.len, dy = Math.sin(a) * o.len; if (ftSegD(ring.x, ring.y, o.x - dx, o.y - dy, o.x + dx, o.y + dy) < 9 + R * 0.8) return { why: 'spin' }; }
    for (const f of c.fish) if (Math.hypot(f.x - ring.x, f.y - ring.y) < ftFishR(f, t) + R * 0.8) return { why: 'fish' };
    return null;
  }
  const ftLogX = (c, l, t) => c.cx(l.y) + Math.sin(t * l.sp + l.ph) * l.amp;
  // 一个泳圈走一小步。seats = [{a: 在圈上的角度(相对), f: 有没有放屁}]
  function ftStep(c, ring, seats, t, dt, others) {
    const m = c.m;
    let fx2 = 0, fy2 = 0;
    const nf = seats.filter(s => s.f).length, P = FT.P * (0.45 + (0.9 * nf) / Math.max(1, seats.length)) * (ring.buff > 0 ? 1.8 : 1); ring.nf = nf; if (ring.buff) ring.buff = Math.max(0, ring.buff - dt); if (ring.inv) ring.inv = Math.max(0, ring.inv - dt);
    for (const s of seats) if (s.f) { const a = ring.th + s.a; fx2 -= Math.cos(a) * P; fy2 -= Math.sin(a) * P; ring.om += (s.tw || 0) * 0.9 * dt; }
    fy2 -= m.cur; // 河水往前流
    for (const rp of c.rapids) if (ring.y < rp.y0 && ring.y > rp.y1) fy2 += rp.f * (m.hell ? 1.12 : 1);
    for (const wd of c.winds) if (ring.y < wd.y0 && ring.y > wd.y1) fx2 += wd.f; // 侧风
    if (ring.bcd) ring.bcd = Math.max(0, ring.bcd - dt); else for (const b of c.boosts) if (Math.hypot(b.x - ring.x, b.y - ring.y) < b.r + FT.R * 0.5) { ring.vy -= 420; ring.bcd = 1.2; ring.boosted = 1; } // 急流往回冲，要几个人一起放才上得去
    for (const p of c.pools) { const dx = ring.x - p.x, dy = ring.y - p.y, d = Math.hypot(dx, dy); if (d < p.r + FT.R * 0.5) { const k = 1 - d / (p.r + FT.R); fx2 += (-dy / d * p.s * 300 - dx / d * 330) * k; fy2 += (dx / d * p.s * 300 - dy / d * 330) * k; ring.om += p.s * 3.2 * k * dt; } }
    const drag = FT.DRAG * m.drag;
    ring.vx += (fx2 - ring.vx * drag) * dt; ring.vy += (fy2 - ring.vy * drag) * dt;
    ring.om -= ring.om * FT.ADRAG * Math.max(0.4, m.drag) * dt;
    ring.x += ring.vx * dt; ring.y += ring.vy * dt; ring.th += ring.om * dt;
    let hit = 0;
    // 河岸
    const cx = c.cx(ring.y), hw = c.hw(ring.y);
    for (const side of [-1, 1]) {
      const edge = cx + side * hw, over = side * (ring.x - edge) + FT.R;
      if (over > 0) {
        ring.x -= side * over; const vn = ring.vx * side;
        if (vn > 0) { ring.vx -= side * vn * (m.spikes ? 2.1 : 1.45); ring.om += -side * ring.vy * 0.012; hit = m.spikes ? 2 : Math.max(hit, vn > 60 ? 1 : 0); if (m.spikes) { ring.vy *= 0.55; ring.stun = 0.6; } }
      }
    }
    if (ring.y > 120) { ring.y = 120; ring.vy = Math.min(0, ring.vy); }
    // 石头、木头、别的泳圈
    const bump = (ox, oy, orad, ovx = 0, ovy = 0, e = 0.5) => {
      const dx = ring.x - ox, dy = ring.y - oy, d = Math.hypot(dx, dy), min = orad + FT.R; if (d >= min || d === 0) return false;
      const nx = dx / d, ny = dy / d; ring.x += nx * (min - d); ring.y += ny * (min - d);
      const rv = (ring.vx - ovx) * nx + (ring.vy - ovy) * ny; if (rv < 0) { ring.vx -= (1 + e) * rv * nx; ring.vy -= (1 + e) * rv * ny; ring.om += ((ring.vx - ovx) * -ny + (ring.vy - ovy) * nx) * 0.01; }
      return rv < -40;
    };
    for (const o of c.rocks) if (Math.abs(o.y - ring.y) < 200 && bump(o.x, o.y, o.r)) hit = Math.max(hit, 1);
    for (const l of c.logs) if (Math.abs(l.y - ring.y) < 150) { const lx = ftLogX(c, l, t), lv = Math.cos(t * l.sp + l.ph) * l.amp * l.sp; for (let k = -2; k <= 2; k++) if (bump(lx + (k * l.len) / 4, l.y, 18, lv, 0, 0.6)) hit = Math.max(hit, 1); }
    for (const o of others || []) if (o !== ring && bump(o.x, o.y, FT.R, o.vx, o.vy, 0.8)) hit = Math.max(hit, 1);
    if (ring.stun) ring.stun = Math.max(0, ring.stun - dt);
    return hit;
  }
  let ft = null;
  function ftStop() { if (ft) { cancelAnimationFrame(ft.raf); clearInterval(ft.iv); window.removeEventListener('keydown', ft.kd); window.removeEventListener('keyup', ft.ku); ft = null; } }
  const ftRingOf = (g, id) => g.rings.findIndex(r => r.ids.includes(id));
  const ftSeatA = (n, i) => -Math.PI / 2 + Math.PI + (i / n) * Math.PI * 2; // 第一个位子在后面（下面）
  const ftNewRing = (k, n, coop, hell) => ({ x: n > 1 ? (k ? 110 : -110) : 0, y: 0, vx: 0, vy: 0, th: 0, om: 0, dead: 0, inv: 0, lives: coop ? (hell ? FT_HELL_LIVES : FT_LIVES) : 0, cp: 0, buff: 0, out: false });
  function ftSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed;
    if (ft && ft.key === key) return ft;
    ftStop();
    const c = ftCourse(ftKey(g), g.hell), canvas = document.createElement('canvas');
    ft = { key, c, canvas, rings: g.rings.map((r, k) => ftNewRing(k, g.rings.length, g.mode !== 'vs', g.hell)), gone: new Set(), inp: {}, my: { off: 0, f: false, gas: 1, dir: 0, tw: 0 }, sent: 0, sentK: '', snap: 0, done: {}, ended: false, puffs: [], pops: [], c0: 9, last: performance.now(), hitAt: 0, botGas: {}, botOff: {} };
    g.rings.forEach(r => r.ids.forEach(id => (ft.inp[id] = { off: 0, f: false, tw: 0 })));
    const old = role === 'host' && rel.get('fart:' + key); if (old) { old.r.forEach((r, k) => ft.rings[k] && Object.assign(ft.rings[k], r, { cor: null })); old.g.forEach(id => ft.gone.add(id)); ft.done = old.d; } // 房主重开网页：漂到哪里、几条命、星星接着
    const kmap = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 };
    ft.kd = e => { if (e.key in kmap) { ft.my.dir = kmap[e.key]; e.preventDefault(); } if (e.key === ' ' || e.key === 'ArrowUp') { ft.my.hold = true; e.preventDefault(); } };
    ft.ku = e => { if (e.key in kmap && ft.my.dir === kmap[e.key]) ft.my.dir = 0; if (e.key === ' ' || e.key === 'ArrowUp') ft.my.hold = false; };
    window.addEventListener('keydown', ft.kd); window.addEventListener('keyup', ft.ku);
    const loop = () => { if (!ft || ft.key !== key) return; ftFrame(); ft.raf = requestAnimationFrame(loop); };
    ft.raf = requestAnimationFrame(loop);
    return ft;
  }
  function ftSeats(g, k) { // 这个泳圈每个位子现在的状态
    const ids = g.rings[k].ids, n = ids.length;
    return ids.map((id, i) => { const p = id === me.id ? ft.my : ft.inp[id] || {}; return { id, a: ftSeatA(n, i) + (p.off || 0), f: !!p.f, tw: p.tw || 0 }; });
  }
  function ftBot(g, k, id, i, t, dt) { // 电脑：转到「背对要去的方向」的位置，对了就放屁
    const ring = ft.rings[k], c = ft.c, n = g.rings[k].ids.length;
    let ty = ring.y - 320, tx = c.cx(ty);
    if (g.mode === 'star') { const sg = c.stars.filter(o => !ft.gone.has(o.id) && o.y < ring.y + 60 && o.y > ring.y - 650).sort((a, b) => Math.hypot(a.x - ring.x, a.y - ring.y) - Math.hypot(b.x - ring.x, b.y - ring.y))[0]; if (sg) { tx = sg.x; ty = Math.min(sg.y, ring.y - 120); } } // 抢星星：电脑去拿最近的
    const haz = [...c.mines.filter(o => !ft.gone.has(o.id)), ...c.pools.map(p => ({ x: p.x, y: p.y, r: p.r * 0.5 })), ...c.sharks.map(s => ({ ...ftShark(c, s, t), r: 60 })), ...c.rocks, ...c.spins.map(o => ({ x: o.x, y: o.y, r: o.len })), ...c.fish.map(f => ({ x: f.x, y: f.y, r: 50 }))];
    let best = null; for (const o of haz) { const dy = ring.y - o.y; if (dy > 40 && dy < 420 && (!best || o.y > best.y)) { const lx = ring.x + (tx - ring.x) * (dy / 320); if (Math.abs(lx - o.x) < o.r + FT.R + 30) best = o; } }
    if (best) { const side = Math.sign(ring.x - best.x) || 1, hw = c.hw(ty) - FT.R - 20; tx = clamp(best.x + side * (best.r + FT.R + 70), c.cx(ty) - hw, c.cx(ty) + hw); }
    const wl = c.walls.find(w => ring.y - w.y > 30 && ring.y - w.y < 380); if (wl) tx = ftWallX(c, wl, t + 0.6); // 夹门：对准缺口
    const gateWait = c.gates.some(g => ring.y - g.y > 20 && ring.y - g.y < 260 && ftGate(g, t) + ftGate(g, t + 1.1) > 0);
    const da = Math.atan2(ty - ring.y, tx - ring.x), want = da + Math.PI; // 屁要往后喷
    const home = ftSeatA(n, i) + ring.th;
    const diff = ftWrap(want - home), p = ft.inp[id]; p.off = ftWrap(p.off + clamp(ftWrap(diff - p.off), -1, 1) * 0.12); // 整个圈都可以走
    const now = Math.atan2(Math.sin(home + p.off - want), Math.cos(home + p.off - want));
    const gas = (ft.botGas[id] = ft.botGas[id] ?? 1);
    p.f = !gateWait && Math.abs(now) < 0.75 && gas > 0.05 && !(!p.f && gas < 0.5);
    ft.botGas[id] = clamp(gas + (p.f ? (ring.buff > 0 ? 0 : -FT.GD) : FT.GR) * dt, 0, 1);
  }
  function ftFrame() {
    const G = S && S.phase === 'play' && S.game === 'fart' && S.g; if (!G || !ft) return;
    const now = performance.now(), dt = Math.min(0.05, (now - ft.last) / 1000); ft.last = now;
    const K = `fart:${S.gid}:${G.seed}`, el = fx.tk(K) / 1000 - 3.2, run = el >= 0 && G.ph === 'run';
    const cc = Math.ceil(-el); if (cc !== ft.c0 && cc >= 0 && cc <= 3) { ft.c0 = cc; if (cc > 0) sfx.tick(); else sfx.go(); }
    const mk = ftRingOf(G, me.id), my = ft.my;
    // 我自己：移动位置、放屁、屁气
    if (mk >= 0) {
      const n = G.rings[mk].ids.length;
      if (my.dir) my.off = ftWrap(my.off + my.dir * FT.SEAT_V * (Math.PI / 180) * dt); // 整个圈都可以走，没有限制
      const home = ftSeatA(n, G.rings[mk].ids.indexOf(me.id)) + ft.rings[mk].th;
      if (my.joy != null) { const d = Math.atan2(Math.sin(my.joy - home - my.off), Math.cos(my.joy - home - my.off)), st2 = 30 * dt; my.off = ftWrap(my.off + clamp(d, -st2, st2)); } // 走最短的那一边 // 摇杆：拖去哪个方向，自己就坐到圈的那一边
      
      const mr = ft.rings[mk], want = run && my.hold && my.gas > 0.02 && !ft.done[mk] && !mr.dead && !mr.out;
      if (want && !my.f) { my.tw = (Math.random() - 0.5) * 1.6; sfx.fart(); fx.vib(30); }
      my.f = want; my.gas = clamp(my.gas + (my.f ? (mr.buff > 0 ? 0 : -FT.GD) : FT.GR) * dt, 0, 1);
      if (my.f && Math.random() < dt * 14) ftPuff(mk, ftSeats(G, mk).find(s => s.id === me.id));
      const k2 = `${Math.round(my.off * 20)}:${my.f ? 1 : 0}`;
      if (k2 !== ft.sentK || now - ft.sent > (my.f ? 400 : 1500)) { ft.sentK = k2; ft.sent = now; bcast({ t: 'fi', id: me.id, o: Math.round(my.off * 100) / 100, f: my.f ? 1 : 0, w: Math.round(my.tw * 10) / 10 }); }
      const gb = $('#ftGas'); if (gb) gb.style.setProperty('--g', my.gas.toFixed(2));
    }
    // 电脑（房主算）
    if (role === 'host' && run) G.rings.forEach((r, k) => r.ids.forEach((id, i) => { if (isBot(id) && !ft.done[k] && !ft.rings[k].dead && !ft.rings[k].out) { ftBot(G, k, id, i, el, dt); if (ft.inp[id].f && Math.random() < dt * 8) ftPuff(k, ftSeats(G, k)[i]); } }));
    // 物理：大家都算（房主的算数，别人的会被房主的位置慢慢拉回去）
    if (run) {
      const steps = Math.ceil(dt / 0.017), h2 = dt / steps;
      for (let s = 0; s < steps; s++) G.rings.forEach((r, k) => {
        const ring = ft.rings[k];
        if (ft.done[k] || ring.out) { ring.vx *= 0.9; ring.vy *= 0.9; return; }
        if (ring.dead > 0) { ring.dead -= h2; if (ring.dead <= 0) { if (role !== 'host') ring.dead = 0.02; else if (G.mode !== 'vs' && ring.lives <= 0) { ring.dead = 0; ring.out = true; } else ftRespawn(ring); } return; }
        const hit = ftStep(ft.c, ft.rings[k], ftSeats(G, k), el, h2, ft.rings); ring.far = Math.max(ring.far || 0, -ring.y);
        if (hit && k === mk && now - ft.hitAt > 500) { ft.hitAt = now; if (hit === 2) { sfx.err(); fx.vib(120); fx.flash('rgba(255,80,80,.35)'); } else { sfx.hit(); fx.vib(40); } }
      });
      for (const r of ft.rings) if (r.cor) { const a = Math.min(1, dt * 3); for (const k of ['x', 'y', 'th']) { r[k] += r.cor[k] * a; r.cor[k] *= 1 - a; } }
    }
    // 房主：判断死亡 / 吃辣椒
    if (role === 'host' && run) G.rings.forEach((rg, k) => {
      const r = ft.rings[k]; if (ft.done[k] || r.out || r.dead > 0) return;
      r.cp = Math.max(r.cp || 0, ft.c.cps.filter(y => r.y < y).length);
      const hz = ftHazard(ft.c, r, el, ft.gone); if (!hz) return;
      if (hz.chili || hz.star) { const ev = hz.chili ? { t: 'fd', k, c: hz.chili } : { t: 'fd', k, s: hz.star }; bcast(ev); ftEvt(ev); return; }
      if (r.inv > 0) return;
      const ev = { t: 'fd', k, why: hz.why, key: hz.key, l: G.mode !== 'vs' ? r.lives - 1 : 0 }; bcast(ev); ftEvt(ev);
    });
    // 房主：广播泳圈 + 电脑的位置；看谁到终点
    if (role === 'host' && G.ph === 'run') {
      if (run && !ft.ended) rel.put('fart:' + ft.key, () => ({ r: ft.rings, g: [...ft.gone], d: ft.done }));
      if (now - ft.snap > 100) { ft.snap = now; bcast({ t: 'fs', e: Math.round(el * 1000), r: ft.rings.map(r => [r.x, r.y, r.vx, r.vy, r.th, r.om, r.dead, r.inv, r.lives, r.cp, r.buff, r.out ? 1 : 0].map(v => Math.round(v * 100) / 100)), g: [...ft.gone], b: Object.fromEntries(G.rings.flatMap(r => r.ids).filter(isBot).map(id => [id, [Math.round(ft.inp[id].off * 100) / 100, ft.inp[id].f ? 1 : 0]])) }); }
      if (run) G.rings.forEach((r, k) => { if (!ft.done[k] && ft.rings[k].y < -ft.c.L) { ft.done[k] = Math.round(el * 10) / 10; sfx.big(); } });
      const timeUp = G.mode === 'star' && el >= FT_STAR_T, all = G.rings.every((r, k) => ft.done[k] || ft.rings[k].out), first = G.mode === 'vs' && G.rings.some((r, k) => ft.done[k]);
      if (!ft.ended && (timeUp || all || first)) {
        ft.ended = true; const stars = [...ft.gone].filter(id => id[0] === 's').length, lives = ft.rings.map(r => r.lives), times = G.rings.map((r, k) => ft.done[k] || null), prog = ft.rings.map(r => Math.round(clamp(-r.y / ft.c.L, 0, 1) * 100)), dist = Math.round(Math.max(...ft.rings.map(r => Math.max(r.far || 0, -r.y))) / 10);
        setTimeout(() => saveSure(st => {
          const g = st.g; if (st.game !== 'fart' || g.seed !== G.seed || g.ph !== 'run') return false;
          g.ph = 'done'; g.times = times; g.prog = prog; g.lives = lives; g.stars = stars; g.dist = dist;
          if (g.mode === 'star') { g.rec = stars > (st.fartStarBest || 0); st.fartStarBest = Math.max(st.fartStarBest || 0, stars); if (stars > 0) awardTeam(st, g.ids, g.rec ? 2 : 1); }
          else if (g.mode === 'endless') { g.rec = dist > (st.fartEndBest || 0); st.fartEndBest = Math.max(st.fartEndBest || 0, dist); if (dist > 50) awardTeam(st, g.ids, g.rec ? 2 : 1); }
          else if (g.mode === 'coop') { g.clear = times.some(Boolean); if (g.clear) { const sk = g.map + (g.hell ? 'h' : ''); st.fartStars = { ...(st.fartStars || {}), [sk]: Math.max((st.fartStars || {})[sk] || 0, g.stars) }; if (g.hell) st.fartHell = Math.max(st.fartHell || 0, g.map + 1); else st.fartBest = Math.max(st.fartBest || 0, g.map + 1); g.best = g.hell ? st.fartHell : st.fartBest; if (g.ids.length > 1) awardTeam(st, g.rings.flatMap(r => r.ids), 2); } }
          else { const w = times.findIndex(Boolean); g.win = w; if (w >= 0) awardTeam(st, g.rings[w].ids); }
        }), 1400);
      }
    }
    ftDraw(G, el, mk);
  }
  function ftRespawn(r) { const y = r.cp ? ft.c.cps[r.cp - 1] : 0; Object.assign(r, { x: ft.c.cx(y), y, vx: 0, vy: 0, th: 0, om: 0, dead: 0, inv: 2.2, cor: null }); }
  function ftEvt(ev) { // 死掉 / 吃辣椒（大家一起看）
    const G = S && S.g, r = ft && ft.rings[ev.k]; if (!r || !G) return;
    const mine = ftRingOf(G, me.id) === ev.k;
    if (ev.s) { if (ft.gone.has(ev.s)) return; ft.gone.add(ev.s); ft.pops.push({ x: r.x, y: r.y - 70, t: 0, w: '⭐ 拿到星星！', big: 1 }); sfx.win(); if (mine) fx.vib(50); return; }
    if (ev.c) { if (ft.gone.has(ev.c)) return; ft.gone.add(ev.c); r.buff = 4; ft.pops.push({ x: r.x, y: r.y - 70, t: 0, w: '🌶️ 辣椒屁 ×2！', big: 1 }); if (mine) { sfx.win(); fx.vib(60); } else sfx.pop(); return; }
    if (r.dead > 0) return;
    if (ev.key) ft.gone.add(ev.key);
    r.dead = FT_DEAD; r.vx = r.vy = 0; if (G.mode !== 'vs') r.lives = ev.l;
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = 80 + Math.random() * 220; ft.puffs.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: Math.random() * 0.3, s: 12 + Math.random() * 16, col: ev.why === 'zap' ? '#fff27a' : ev.why === 'mine' ? '#ff9a3c' : '#ffffff' }); }
    ft.pops.push({ x: r.x, y: r.y - 80, t: 0, w: FT_WHY[ev.why] || '💥', big: 1 });
    if (G.mode !== 'vs') ft.pops.push({ x: r.x, y: r.y - 40, t: -0.3, w: ev.l > 0 ? `还剩 ${'❤️'.repeat(ev.l)}` : '💀 没命了', big: 1 });
    if (mine) { ev.why === 'zap' ? sfx.shoot() : sfx.boom(); fx.shake('#ftcv'); fx.flash(ev.why === 'zap' ? 'rgba(255,240,120,.45)' : 'rgba(255,80,60,.45)'); fx.vib([200, 60, 200]); } else sfx.hit();
  }
  function ftPuff(k, s) { if (!s) return; const r = ft.rings[k], a = r.th + s.a; ft.puffs.push({ x: r.x + Math.cos(a) * FT.R * 1.25, y: r.y + Math.sin(a) * FT.R * 1.25, vx: Math.cos(a) * 140 + r.vx * 0.5, vy: Math.sin(a) * 140 + r.vy * 0.5, t: 0, s: 10 + Math.random() * 10 }); if (ft.puffs.length > 140) ft.puffs.shift(); }
  function ftDraw(G, el, mk) {
    const cv = ft.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const c = ft.c, me2 = ft.rings[Math.max(0, mk)], sc = Math.min(W / FT.W, 1.2), camY = me2.y - (H * 0.18) / sc, camX = me2.x * 0.6 + c.cx(me2.y) * 0.4;
    const X = x => W / 2 + (x - camX) * sc, Y = y => H / 2 + (y - camY) * sc, t = Math.max(0, el);
    // 岸
    ctx.fillStyle = c.m.drag < 0.5 ? '#cfe6f2' : '#6f9a4a'; ctx.fillRect(0, 0, W, H);
    const y0 = camY - H / 2 / sc - 40, y1 = camY + H / 2 / sc + 40, step = 24;
    ctx.beginPath(); for (let y = y0; y <= y1; y += step) ctx.lineTo(X(c.cx(y) - c.hw(y)), Y(y)); for (let y = y1; y >= y0; y -= step) ctx.lineTo(X(c.cx(y) + c.hw(y)), Y(y)); ctx.closePath();
    const water = c.m.drag < 0.5 ? '#9fd4ee' : '#2f8fd0'; ctx.fillStyle = water; ctx.fill();
    // 水流的线
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2;
    for (let y = Math.floor(y0 / 90) * 90; y < y1; y += 90) for (let k = -3; k <= 3; k++) { const yy = y - ((t * c.m.cur * 2) % 90), xx = c.cx(yy) + k * 95 + ((y / 90) % 2) * 40; ctx.beginPath(); ctx.moveTo(X(xx - 18), Y(yy)); ctx.quadraticCurveTo(X(xx), Y(yy - 10), X(xx + 18), Y(yy)); ctx.stroke(); }
    ctx.restore();
    // 急流
    for (const rp of c.rapids) if (rp.y1 < y1 && rp.y0 > y0) { ctx.save(); ctx.beginPath(); for (let y = rp.y1; y <= rp.y0; y += 20) ctx.lineTo(X(c.cx(y) - c.hw(y)), Y(y)); for (let y = rp.y0; y >= rp.y1; y -= 20) ctx.lineTo(X(c.cx(y) + c.hw(y)), Y(y)); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; const off = (t * 160) % 60; for (let y = rp.y1 + off; y < rp.y0; y += 60) for (let k = -3; k <= 3; k++) { const xx = c.cx(y) + k * 80; ctx.beginPath(); ctx.moveTo(X(xx - 14), Y(y - 10)); ctx.lineTo(X(xx), Y(y + 4)); ctx.lineTo(X(xx + 14), Y(y - 10)); ctx.stroke(); }
      ctx.restore(); const my2 = (rp.y0 + rp.y1) / 2; ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3; ctx.strokeText('🌊 急流！大家一起放', X(c.cx(my2)), Y(rp.y1) - 8); ctx.fillText('🌊 急流！大家一起放', X(c.cx(my2)), Y(rp.y1) - 8); }
    // 刺墙
    const edge = side => { ctx.beginPath(); for (let y = y0; y <= y1; y += step) ctx.lineTo(X(c.cx(y) + side * c.hw(y)), Y(y)); ctx.strokeStyle = c.m.spikes ? '#c0508e' : '#c9603f'; ctx.lineWidth = c.m.spikes ? 14 : 9; ctx.stroke();
      if (c.m.spikes) { ctx.fillStyle = '#fff4f8'; for (let y = Math.floor(y0 / 30) * 30; y <= y1; y += 30) { const ex = c.cx(y) + side * c.hw(y); ctx.beginPath(); ctx.moveTo(X(ex), Y(y - 8)); ctx.lineTo(X(ex - side * 18), Y(y)); ctx.lineTo(X(ex), Y(y + 8)); ctx.fill(); } } };
    edge(-1); edge(1);
    // 终点
    const fy = -c.L; if (fy > y0 && fy < y1) { const hw = c.hw(fy), cx = c.cx(fy); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#111'; ctx.fillRect(X(cx - hw + (i * hw * 2) / 16), Y(fy) + j * 10 * sc, (hw * 2 * sc) / 16 + 1, 10 * sc); } ctx.fillStyle = '#fff'; ctx.font = '900 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🏁 终点', X(cx), Y(fy) - 14); }
    // 漩涡
    for (const p of c.pools) if (p.y > y0 - p.r && p.y < y1 + p.r) { ctx.save(); ctx.translate(X(p.x), Y(p.y)); ctx.rotate(t * p.s * 2); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.strokeStyle = `rgba(255,255,255,${0.5 - i * 0.1})`; ctx.lineWidth = 4; ctx.arc(0, 0, p.r * sc * (0.3 + i * 0.22), i, i + 4.2); ctx.stroke(); } ctx.fillStyle = 'rgba(10,30,60,.6)'; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.24 * sc, 0, 7); ctx.fill(); ctx.restore(); }
    // 石头
    for (const o of c.rocks) if (o.y > y0 - 80 && o.y < y1 + 80) { ctx.fillStyle = '#6b6f76'; ctx.beginPath(); ctx.arc(X(o.x), Y(o.y), o.r * sc, 0, 7); ctx.fill(); ctx.fillStyle = '#8f949b'; ctx.beginPath(); ctx.arc(X(o.x) - o.r * sc * 0.25, Y(o.y) - o.r * sc * 0.25, o.r * sc * 0.55, 0, 7); ctx.fill(); }
    // 检查点
    c.cps.forEach((y, i) => { if (y < y0 || y > y1) return; const hw = c.hw(y), cx = c.cx(y); ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(cx - hw), Y(y)); ctx.lineTo(X(cx + hw), Y(y)); ctx.stroke(); ctx.setLineDash([]); ctx.font = `${Math.round(30 * sc)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('🚩', X(cx - hw + 20), Y(y)); ctx.fillText('🚩', X(cx + hw - 20), Y(y)); });
    // 电门
    for (const g of c.gates) if (g.y > y0 && g.y < y1) { const st = ftGate(g, t), hw = c.hw(g.y), cx = c.cx(g.y), xa = X(cx - hw), xb = X(cx + hw), yy = Y(g.y);
      if (st === 2) { ctx.strokeStyle = '#fff27a'; ctx.lineWidth = 5; ctx.shadowColor = '#fff27a'; ctx.shadowBlur = 16; ctx.beginPath(); for (let x = xa, i = 0; x <= xb; x += 14, i++) ctx.lineTo(x, yy + (i % 2 ? -7 : 7) * Math.random() * 1.4); ctx.stroke(); ctx.shadowBlur = 0; }
      else { ctx.strokeStyle = st === 1 && Math.floor(performance.now() / 120) % 2 ? 'rgba(255,90,70,.9)' : 'rgba(255,255,255,.25)'; ctx.lineWidth = 3; ctx.setLineDash([6, 10]); ctx.beginPath(); ctx.moveTo(xa, yy); ctx.lineTo(xb, yy); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = '#444b55'; for (const xx of [xa, xb]) { ctx.beginPath(); ctx.arc(xx, yy, 13 * sc + 4, 0, 7); ctx.fill(); } ctx.font = `${Math.round(18 * sc + 6)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⚡', xa, yy); ctx.fillText('⚡', xb, yy); }
    // 水雷 / 辣椒
    const bob = Math.sin(performance.now() / 300) * 3;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const o of c.mines) if (!ft.gone.has(o.id) && o.y > y0 && o.y < y1) { ctx.fillStyle = 'rgba(255,60,60,.18)'; ctx.beginPath(); ctx.arc(X(o.x), Y(o.y), (o.r + 14) * sc, 0, 7); ctx.fill(); ctx.font = `${Math.round(o.r * 2.3 * sc)}px sans-serif`; ctx.fillText('💣', X(o.x), Y(o.y) + bob); }
    for (const o of c.chili) if (!ft.gone.has(o.id) && o.y > y0 && o.y < y1) { ctx.fillStyle = 'rgba(255,200,60,.35)'; ctx.beginPath(); ctx.arc(X(o.x), Y(o.y), (o.r + 8 + bob) * sc, 0, 7); ctx.fill(); ctx.font = `${Math.round(o.r * 1.9 * sc)}px sans-serif`; ctx.fillText('🌶️', X(o.x), Y(o.y) - bob); }
    // 鲨鱼
    for (const sk of c.sharks) { const p = ftShark(c, sk, t); if (p.y < y0 - 60 || p.y > y1 + 60) continue; ctx.fillStyle = 'rgba(20,40,70,.35)'; ctx.beginPath(); ctx.ellipse(X(p.x), Y(p.y) + 8, 40 * sc, 16 * sc, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(X(p.x), Y(p.y)); ctx.scale(-p.dir, 1); ctx.font = `${Math.round(60 * sc)}px sans-serif`; ctx.fillText('🦈', 0, 0); ctx.restore(); }
    // 侧风
    for (const wd of c.winds) if (wd.y1 < y1 && wd.y0 > y0) { ctx.save(); ctx.beginPath(); for (let y = wd.y1; y <= wd.y0; y += 20) ctx.lineTo(X(c.cx(y) - c.hw(y)), Y(y)); for (let y = wd.y0; y >= wd.y1; y -= 20) ctx.lineTo(X(c.cx(y) + c.hw(y)), Y(y)); ctx.closePath(); ctx.fillStyle = 'rgba(200,230,255,.14)'; ctx.fill(); ctx.clip();
      const dir = Math.sign(wd.f), off = (t * 220) % 120; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5; for (let y = wd.y1 + 20; y < wd.y0; y += 46) for (let k = -4; k <= 4; k++) { const xx = c.cx(y) + k * 120 + dir * off + ((y / 46) % 2) * 50; ctx.beginPath(); ctx.moveTo(X(xx - dir * 30), Y(y)); ctx.lineTo(X(xx + dir * 10), Y(y)); ctx.lineTo(X(xx), Y(y - 7)); ctx.moveTo(X(xx + dir * 10), Y(y)); ctx.lineTo(X(xx), Y(y + 7)); ctx.stroke(); }
      ctx.restore(); ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3; const lb = dir > 0 ? '🌬️ 侧风 →' : '← 侧风 🌬️'; ctx.strokeText(lb, X(c.cx(wd.y1)), Y(wd.y1) - 8); ctx.fillText(lb, X(c.cx(wd.y1)), Y(wd.y1) - 8); }
    // 加速板
    for (const b of c.boosts) if (b.y > y0 - 60 && b.y < y1 + 60) { ctx.fillStyle = 'rgba(255,214,60,.35)'; ctx.beginPath(); ctx.arc(X(b.x), Y(b.y), b.r * sc, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffd63c'; ctx.lineWidth = 4; const o2 = ((t * 2) % 1) * 14; for (let i = 0; i < 2; i++) { const yy = Y(b.y + 12 - i * 18 - o2); ctx.beginPath(); ctx.moveTo(X(b.x - 16), yy + 8 * sc); ctx.lineTo(X(b.x), yy - 4 * sc); ctx.lineTo(X(b.x + 16), yy + 8 * sc); ctx.stroke(); } }
    // 星星
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const o of c.stars) if (!ft.gone.has(o.id) && o.y > y0 && o.y < y1) { ctx.save(); ctx.translate(X(o.x), Y(o.y)); ctx.rotate(Math.sin(performance.now() / 300) * 0.3); ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 18; ctx.font = `${Math.round(40 * sc)}px sans-serif`; ctx.fillText('⭐', 0, 0); ctx.restore(); }
    // 河豚
    for (const f of c.fish) if (f.y > y0 - 80 && f.y < y1 + 80) { const rr4 = ftFishR(f, t); ctx.fillStyle = rr4 > 30 ? 'rgba(255,90,60,.25)' : 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(X(f.x), Y(f.y), (rr4 + 6) * sc, 0, 7); ctx.fill(); ctx.font = `${Math.round(rr4 * 2 * sc)}px sans-serif`; ctx.fillText('🐡', X(f.x), Y(f.y)); }
    // 风车（会转的棍子）
    for (const o of c.spins) if (o.y > y0 - o.len && o.y < y1 + o.len) { const a = t * o.sp + o.ph; ctx.save(); ctx.translate(X(o.x), Y(o.y)); ctx.rotate(a); ctx.fillStyle = '#d9443b'; ctx.fillRect(-o.len * sc, -9 * sc, o.len * 2 * sc, 18 * sc); ctx.fillStyle = '#fff'; for (let i = -o.len; i < o.len; i += 36) ctx.fillRect(i * sc, -9 * sc, 14 * sc, 18 * sc); ctx.restore(); ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(X(o.x), Y(o.y), 14 * sc, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd63c'; ctx.beginPath(); ctx.arc(X(o.x), Y(o.y), 6 * sc, 0, 7); ctx.fill(); }
    // 夹门：整条河是墙，只有一个会左右移动的缺口
    for (const w of c.walls) if (w.y > y0 - 30 && w.y < y1 + 30) { const gx = ftWallX(c, w, t), hw = c.hw(w.y), cx = c.cx(w.y), yy = Y(w.y), th2 = 24 * sc;
      ctx.fillStyle = '#5a4a3c'; ctx.fillRect(X(cx - hw - 20), yy - th2 / 2, (gx - w.gap / 2 - (cx - hw - 20)) * sc, th2); ctx.fillRect(X(gx + w.gap / 2), yy - th2 / 2, (cx + hw + 20 - (gx + w.gap / 2)) * sc, th2);
      ctx.fillStyle = '#ffd63c'; for (const ex of [gx - w.gap / 2, gx + w.gap / 2]) { ctx.beginPath(); ctx.arc(X(ex), yy, 9 * sc, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#e9e2d0'; for (let x = cx - hw; x < cx + hw; x += 26) if (Math.abs(x - gx) > w.gap / 2 + 6) { ctx.beginPath(); ctx.moveTo(X(x), yy - th2 / 2); ctx.lineTo(X(x + 7), yy - th2 / 2 - 8 * sc); ctx.lineTo(X(x + 14), yy - th2 / 2); ctx.fill(); } }
    // 木头 / 鳄鱼
    for (const l of c.logs) if (l.y > y0 && l.y < y1) { const lx = ftLogX(c, l, t); ctx.fillStyle = c.m.spikes ? '#4f8a3a' : '#8a5a2b'; ctx.beginPath(); ctx.roundRect(X(lx - l.len / 2), Y(l.y - 18), l.len * sc, 36 * sc, 18 * sc); ctx.fill(); if (c.m.spikes) { ctx.fillStyle = '#fff'; ctx.font = `${Math.round(26 * sc)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🐊', X(lx + l.len / 2 - 14), Y(l.y)); } }
    // 屁
    for (const p of ft.puffs) { p.t += 1 / 60; p.x += p.vx / 60; p.y += p.vy / 60; p.vx *= 0.95; p.vy *= 0.95; }
    ft.puffs = ft.puffs.filter(p => p.t < 1.1);
    for (const p of ft.puffs) { ctx.globalAlpha = 0.55 * (1 - p.t); ctx.fillStyle = p.col || '#b8e04a'; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), (p.s + p.t * 26) * sc, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    // 泳圈 + 人
    G.rings.forEach((rg, k) => {
      const r = ft.rings[k], px = X(r.x), py = Y(r.y), seats = ftSeats(G, k);
      if (r.out) { ctx.font = '800 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('💀 出局', px, py); return; }
      const sink = r.dead > 0 ? Math.max(0.15, r.dead / FT_DEAD) : 1, R = FT.R * sc * sink;
      ctx.save(); ctx.globalAlpha = r.inv > 0 && Math.floor(performance.now() / 110) % 2 ? 0.35 : sink;
      if (r.buff > 0) { ctx.fillStyle = `rgba(255,140,40,${0.25 + 0.15 * Math.sin(performance.now() / 80)})`; ctx.beginPath(); ctx.arc(px, py, R * 1.55, 0, 7); ctx.fill(); }
      ctx.save(); ctx.translate(px, py); ctx.rotate(r.th + (r.dead > 0 ? (FT_DEAD - r.dead) * 6 : 0));
      ctx.lineWidth = R * 0.42; ctx.strokeStyle = G.mode === 'vs' ? TEAMCOL[k] : '#ff8a3c'; ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#fff'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(0, 0, R * 0.8, (i / 8) * 6.283, (i / 8) * 6.283 + 0.3); ctx.stroke(); }
      ctx.restore();
      for (const s of seats) {
        const a = r.th + s.a, sx = px + Math.cos(a) * R * 0.8, sy = py + Math.sin(a) * R * 0.8, mine = s.id === me.id, rr = R * (mine ? 0.34 : 0.3);
        if (s.f) { ctx.fillStyle = r.buff > 0 ? '#ff9a3c' : '#b8e04a'; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * rr * 1.6, sy + Math.sin(a) * rr * 1.6, rr * (0.8 + Math.random() * 0.5), 0, 7); ctx.fill(); }
        ctx.fillStyle = pcolor(s.id); ctx.beginPath(); ctx.arc(sx, sy, rr * 1.12, 0, 7); ctx.fill();
        ctx.lineWidth = mine ? 3 : 1.5; ctx.strokeStyle = mine ? '#fff' : 'rgba(0,0,0,.45)'; ctx.stroke();
        const wob = s.f ? Math.sin(performance.now() / 40) * 0.12 : 0;
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(wob); ctx.font = `${Math.round(rr * 1.55)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(FT_ANI[G.ids.indexOf(s.id) % FT_ANI.length], 0, rr * 0.08); ctx.restore();
        ctx.font = `700 ${Math.max(10, Math.round(rr * 0.62))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.65)'; const nm = mine ? '我' : pname(s.id).slice(0, 4); const ny = sy + Math.sin(a) * rr * 0.2 + rr * 1.15; ctx.strokeText(nm, sx, ny); ctx.fillStyle = '#fff'; ctx.fillText(nm, sx, ny);
        if (s.f && Math.random() < 0.06) ft.pops.push({ x: (sx - W / 2) / sc + camX + Math.cos(a) * 40, y: (sy - H / 2) / sc + camY + Math.sin(a) * 40, t: 0, w: ['噗', '噗噗', '卟～', '咘'][Math.floor(Math.random() * 4)] });
        if (mine) { // 屁会喷去哪里
          ctx.strokeStyle = 'rgba(246,226,168,.85)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); ctx.lineTo(sx + Math.cos(a) * rr * 3.2, sy + Math.sin(a) * rr * 3.2); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      ctx.restore();
      if (ft.done[k]) { ctx.fillStyle = '#fff'; ctx.font = '800 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('到了！', px, py - R - 10); }
    });
    // 上面：时间 + 进度
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '800 14px sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    const tt = G.mode === 'star' ? `⏱ 剩 ${Math.max(0, Math.ceil(FT_STAR_T - t))} 秒` : G.mode === 'endless' ? `📏 ${Math.round(Math.max(...ft.rings.map(r => r.far || 0)) / 10)} 米` : `⏱ ${t.toFixed(1)}`;
    ctx.strokeText(tt, 10 + nzAt(0), 10); ctx.fillText(tt, 10 + nzAt(0), 10);
    { const rr2 = ft.rings[Math.max(0, mk)]; if (rr2.nf >= 2) { ctx.textAlign = 'center'; ctx.font = `900 ${18 + rr2.nf * 3}px sans-serif`; ctx.fillStyle = rr2.nf >= 3 ? '#ffb13c' : '#d8f56a'; const tx3 = `💨×${rr2.nf} 合力！`; ctx.strokeText(tx3, W / 2, 14); ctx.fillText(tx3, W / 2, 14); ctx.textAlign = 'left'; ctx.font = '800 14px sans-serif'; ctx.fillStyle = '#fff'; } }
    { const ns = [...ft.gone].filter(id => id[0] === 's').length; ctx.font = '15px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(G.mode === 'star' || G.mode === 'endless' ? `⭐ × ${ns}` : '⭐'.repeat(ns) + '☆'.repeat(Math.max(0, 3 - ns)), 10 + nzAt(0), 52); ctx.font = '800 14px sans-serif'; }
    if (G.hell) { ctx.textAlign = 'right'; ctx.font = '900 14px sans-serif'; ctx.fillStyle = '#ff5a4a'; ctx.strokeText('😈 地狱', W - 10 - nzAt(1), 40); ctx.fillText('😈 地狱', W - 10 - nzAt(1), 40); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.font = '800 14px sans-serif'; }
    if (G.mode !== 'vs') { const lv = ft.rings[Math.max(0, mk)].lives; ctx.font = '16px sans-serif'; ctx.fillText('❤️'.repeat(Math.max(0, lv)) + '🖤'.repeat(Math.max(0, (G.hell ? FT_HELL_LIVES : FT_LIVES) - lv)), 10 + nzAt(0), 30); }
    const bw = Math.min(160, W * 0.4); if (G.mode !== 'endless') ft.rings.forEach((r, k) => { const p = clamp(-r.y / c.L, 0, 1), yy = 12 + k * 12; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(W - bw - 10 - nzAt(1), yy, bw, 8); ctx.fillStyle = G.mode === 'vs' ? TEAMCOL[k] : '#ff8a3c'; ctx.fillRect(W - bw - 10 - nzAt(1), yy, bw * p, 8); if (k === mk) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 1.5; ctx.strokeRect(W - bw - 10 - nzAt(1), yy, bw, 8); } });
    if (el < 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 84px sans-serif'; ctx.fillStyle = '#ffe08a'; ctx.lineWidth = 6; const n = Math.max(1, Math.ceil(-el)); ctx.strokeText(n, W / 2, H * 0.35); ctx.fillText(n, W / 2, H * 0.35);
      const tips = ['按住 💨 = 放屁，泳圈往反方向走', '◀ ▶ / 摇杆：整个圈随便走，背对要去的方向才放', G.mode === 'star' ? `⭐ ${FT_STAR_T} 秒内拿最多星星！` : G.mode === 'endless' ? '♾️ 没有终点，越后面越难，看能漂多远' : '碰到岸边 💣🐊🦈⚡ 会死！急流要一起放'], ty0 = H * 0.35 + 62; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(W / 2 - 160, ty0 - 16, 320, tips.length * 22 + 12, 12); ctx.fill(); ctx.font = '700 14px sans-serif'; ctx.fillStyle = '#fff'; tips.forEach((tp, i) => ctx.fillText(tp, W / 2, ty0 + i * 22)); }
    // 噗！字
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (const p of ft.pops) { p.t += 1 / 60; if (p.t < 0) continue; const life = p.big ? 1.8 : 1; ctx.globalAlpha = Math.max(0, Math.min(1, (life - p.t) * 2)); ctx.font = `900 ${Math.round((p.big ? 22 : 18) + Math.min(p.t, 0.4) * 12)}px sans-serif`; ctx.lineWidth = 4; ctx.strokeStyle = '#2b3d10'; ctx.strokeText(p.w, X(p.x), Y(p.y) - p.t * 30); ctx.fillStyle = p.big ? '#fff' : '#d8f56a'; ctx.fillText(p.w, X(p.x), Y(p.y) - p.t * 30); } ctx.globalAlpha = 1; ft.pops = ft.pops.filter(p => p.t < (p.big ? 1.8 : 1));
  }
  function ftLocal(V) { // 过关记录也存在这台手机 / 电脑，refresh 或换房主都不会不见
    const L = store.get('jkp_fart', { b: 0, h: 0, s: {} }); L.s = L.s || {};
    if (V) { L.b = Math.max(L.b || 0, V.fartBest || 0); L.h = Math.max(L.h || 0, V.fartHell || 0); L.sb = Math.max(L.sb || 0, V.fartStarBest || 0); L.eb = Math.max(L.eb || 0, V.fartEndBest || 0); for (const k in V.fartStars || {}) L.s[k] = Math.max(L.s[k] || 0, V.fartStars[k]); store.set('jkp_fart', L); }
    return L;
  }
  GAMES.fart = {
    icon: '💨', name: '屁屁泳圈', sub: '大家放屁推同一个泳圈', how: '大家坐在同一个游泳圈上。按住 💨 放屁，屁往外喷，泳圈就往反方向走：后面的人放会往前，前面的人放会往后，左右一起放会抵消。左右键 / 摇杆可以绕着整个圈走到任何位置。四种玩法：🤝 合作闯关（15 关，3 条命，有地狱模式）、⭐ 抢星星（90 秒拿最多星星）、♾️ 无尽漂流（没有终点，越后面越难，看能漂多远）、⚔️ 两队比赛（谁先到终点）。', tags: ['合作', '动作', '派对'], color: '#8ab83a', min: 1, max: 12, chips: false, full: true, fresh: true,
    defaults: { mode: 'coop', map: 0, hell: 0 },
    settings(V) {
      const L = ftLocal(V), o = gopt(V, 'fart'), md = ['vs', 'star', 'endless'].includes(o.mode) ? o.mode : 'coop', vs = md === 'vs', hell = !!o.hell && md === 'coop', best = hell ? L.h : L.b, stars = L.s;
      const mb = (k, t) => `<button class="${md === k ? 'on' : ''}" data-opt="fart:mode:${k}">${t}</button>`;
      const maps = md === 'coop' || vs ? `<label>${vs ? '地图' : '从哪一关开始'}</label><div class="seg wrap">${FT_MAPS.map((m, i) => { const sn = stars[i + (hell ? 'h' : '')] || 0; return `<button class="${(+o.map || 0) === i ? 'on' : ''}" data-opt="fart:map:${i}" ${!vs && i > best ? 'disabled' : ''}>${m.icon} ${i + 1}. ${m.name}${!vs && sn ? ` <small>${'⭐'.repeat(sn)}</small>` : ''}</button>`; }).join('')}</div>` : '';
      const hint = vs ? '两个泳圈一起跑，可以互撞，先到终点那队赢。死了回到上一个 🚩 再来。'
        : md === 'star' ? `大家一起在星星湖拿星星，${FT_STAR_T} 秒内拿越多越好。湖里有 30 颗 ⭐，也有水雷和漩涡，3 条命。${L.sb ? ` 最高纪录：⭐ ${L.sb} 颗` : ''}`
        : md === 'endless' ? `没有终点的河，越往下漂机关越多越快。3 条命，死光了就看漂了多远。${L.eb ? ` 最远纪录：${L.eb} 米` : ''}`
        : `2 个人就可以玩（1 个人电脑陪你）。一个人放屁很弱，几个人同时放才有力。15 关一关比一关难：💣🐊🦈⚡🌀🚧🎡🐡 和岸边碰到就死，回上一个 🚩。🌶️ 屁力加倍，⏫ 加速，每关有 3 颗 ⭐ 可以拿。${hell ? '😈 地狱：1 条命，机关多一半、更快、河更窄。' : ''}${best ? ` 已经过到第 ${best} 关` : ''}`;
      return `<label>玩法</label><div class="seg wrap">${mb('coop', '🤝 合作闯关')}${mb('star', '⭐ 抢星星')}${mb('endless', '♾️ 无尽漂流')}${mb('vs', '⚔️ 两队比赛')}</div>
        ${md === 'coop' ? `<label>难度</label><div class="seg"><button class="${!hell ? 'on' : ''}" data-opt="fart:hell:0">😀 普通（3 条命）</button><button class="${hell ? 'on' : ''}" data-opt="fart:hell:1">😈 地狱（1 条命）</button></div>` : ''}
        ${maps}<p class="hint">${hint}</p>`;
    },
    start(st, ids) {
      const o = gopt(st, 'fart'), mode = o.mode === 'vs' ? (ids.length > 1 ? 'vs' : 'coop') : ['star', 'endless'].includes(o.mode) ? o.mode : 'coop', hs = shuffle(ids.filter(id => !isBot(id))), bs = ids.filter(isBot);
      const nR = mode === 'vs' ? 2 : Math.max(1, Math.ceil(hs.length / 6)), rings = Array.from({ length: nR }, () => ({ ids: [] }));
      hs.forEach((id, i) => rings[i % nR].ids.push(id)); bs.forEach(id => { const r = rings.slice().sort((a, b) => a.ids.length - b.ids.length)[0]; if (r.ids.length < 6) r.ids.push(id); });
      let k = 0; const minN = mode === 'vs' ? Math.max(...rings.map(r => r.ids.length)) : 2; // 最少 2 个人就可以玩；比赛时人少那队电脑补齐
      for (const r of rings) while (r.ids.length < Math.min(6, minN)) { const id = 'bot' + Math.random().toString(36).slice(2, 9); r.ids.push(id); st.players.push({ id, name: '电脑 ' + (++k + bs.length), chips: st.startChips || 100, bot: true }); }
      const hell = mode === 'coop' && +o.hell === 1, map = clamp(+(o.map || 0), 0, mode === 'vs' ? FT_MAPS.length - 1 : Math.min(FT_MAPS.length - 1, (L => hell ? L.h : L.b)(ftLocal(st))));
      return { mode, map, hell, rings, ids: rings.flatMap(r => r.ids), seed: Math.floor(Math.random() * 1e9), ph: 'run', times: null, best: st.fartBest || 0 };
    },
    view(st) { return st.g; },
    stop: ftStop,
    onMsg(m) {
      if (!ft) return;
      if (m.t === 'fd' && role !== 'host') ftEvt(m);
      if (m.t === 'fi' && m.id !== me.id && ft.inp[m.id]) Object.assign(ft.inp[m.id], { off: m.o, f: !!m.f, tw: m.w || 0 });
      if (m.t === 'fs' && role !== 'host') {
        if (m.g) m.g.forEach(id => ft.gone.add(id));
        m.r.forEach((v, k) => { const r = ft.rings[k]; if (!r) return; const lag = 0.06;
          const wasDead = r.dead > 0; r.inv = v[7]; r.lives = v[8]; r.cp = v[9]; r.buff = v[10]; r.out = !!v[11];
          if (v[6] > 0) { if (!wasDead) r.dead = v[6]; r.cor = null; return; }
          if (wasDead) { Object.assign(r, { dead: 0, x: v[0], y: v[1], vx: v[2], vy: v[3], th: v[4], om: v[5], cor: null }); return; } r.cor = { x: v[0] + v[2] * lag - r.x, y: v[1] + v[3] * lag - r.y, th: v[4] + v[5] * lag - r.th }; if (Math.hypot(r.cor.x, r.cor.y) > 160) { r.x += r.cor.x; r.y += r.cor.y; r.cor.x = r.cor.y = 0; } r.vx = v[2]; r.vy = v[3]; r.om = v[5]; });
        for (const [id, [o, f]] of Object.entries(m.b || {})) if (ft.inp[id]) { ft.inp[id].off = o; if (f && !ft.inp[id].f) sfx.fart(0.5); ft.inp[id].f = !!f; }
      }
    },
    render(V) {
      ftLocal(V);
      const g = V.g, done = g.ph === 'done', mk = g.rings.findIndex(r => r.ids.includes(V.you));
      let end = '';
      if (done) {
        const m = FT_MAPS[g.map], isHost = role === 'host';
        if (g.mode === 'star' || g.mode === 'endless') { const L2 = ftLocal(V), star = g.mode === 'star'; end = `<div class="endcard"><h3>${star ? `⭐ 拿到 ${g.stars} 颗星星！` : `♾️ 漂了 ${g.dist} 米！`}</h3><div class="sub">${g.rec ? '🏆 新纪录！' : `纪录：${star ? '⭐ ' + (L2.sb || 0) + ' 颗' : (L2.eb || 0) + ' 米'}`}${star ? '' : `　⭐ × ${g.stars}`}</div>
          ${g.rings.map((r, k) => `<div class="erow"><span class="rk">${k + 1}</span><span>${r.ids.map(id => esc(pname(id))).join('、')}</span></div>`).join('')}
          <div style="flex:1"></div>${isHost ? `<button class="btn gold big" id="ftAgain">再来一次</button><button class="btn" id="ftLobby">回大厅</button>` : '<div class="wait">等房主</div>'}</div>`; }
        else if (g.mode === 'coop') end = `<div class="endcard"><h3>${g.clear ? `🎉 第 ${g.map + 1} 关「${m.name}」过了！` : '💀 命都没了，没有到终点'}</h3><div class="sub">${g.hell ? '😈 地狱模式　' : ''}${'⭐'.repeat(g.stars || 0)}${'☆'.repeat(3 - (g.stars || 0))}　${g.clear ? g.times.filter(Boolean).map(t => `${t} 秒`).join('　') + `　剩 ${'❤️'.repeat(Math.max(0, ...(g.lives || [0])))}` : `最远走到 ${Math.max(...(g.prog || [0]))}%`}</div>
          ${g.rings.map((r, k) => `<div class="erow"><span class="rk">${k + 1}</span><span>${r.ids.map(id => esc(pname(id))).join('、')}</span><b>${g.times[k] ? g.times[k] + ' 秒' : (g.prog || [])[k] + '%'}</b></div>`).join('')}
          <div style="flex:1"></div>${isHost ? `${g.clear && g.map < FT_MAPS.length - 1 ? `<button class="btn gold big" id="ftNext">下一关：${FT_MAPS[g.map + 1].icon} ${FT_MAPS[g.map + 1].name}</button><button class="btn" id="ftAgain">再玩这一关</button>` : `<button class="btn gold big" id="ftAgain">${g.clear ? '全部通关！再来' : '再试一次'}</button>`}<button class="btn" id="ftLobby">回大厅</button>` : '<div class="wait">等房主</div>'}</div>`;
        else end = `<div class="endcard"><h3>${g.win >= 0 ? (g.win ? '🔵 蓝队' : '🔴 红队') + '先到终点！' : '平手'}</h3><div class="sub">${FT_MAPS[g.map].icon} ${FT_MAPS[g.map].name}</div>
          ${g.rings.map((r, k) => `<div class="erow ${k === mk ? 'me' : ''}"><span class="rk">${k === g.win ? '🏆' : ''}</span><span class="av sm" style="--c:${TEAMCOL[k]}">${k ? '蓝' : '红'}</span><span>${r.ids.map(id => esc(pname(id))).join('、')}</span><b>${g.times[k] ? g.times[k] + ' 秒' : (g.prog || [])[k] + '%'}</b></div>`).join('')}
          <div style="flex:1"></div>${isHost ? `<button class="btn gold big" id="ftAgain">再比一次（重新分队）</button><button class="btn" id="ftLobby">回大厅</button>` : '<div class="wait">等房主</div>'}</div>`;
      }
      return {
        html: `<div class="cv" id="ftcv">${end}</div>${mk >= 0 && !done ? `<div class="ft-pad"><div class="ft-joy" id="ftJoy"><div class="ft-ring"></div><b id="ftKnob"></b><small>摇杆：推哪边<br>就坐去哪边</small></div><button class="ft-go nohold" id="ftGo"><i id="ftGas"></i><span>💨</span><small>按住放屁</small></button></div>` : ''}`,
        bind() {
          const s = ftSetup(V), cv = $('#ftcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          on('ftAgain', lobby.start); on('ftLobby', lobby.toLobby);
          on('ftNext', () => save(st => { st.opts.fart = { ...(st.opts.fart || {}), map: st.g.map + 1, mode: 'coop' }; }) && setTimeout(lobby.start, 400));
          const hold = (el, down, up) => { if (!el) return; el.onpointerdown = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} down(); el.classList.add('on'); }; el.onpointerup = el.onpointercancel = el.onlostpointercapture = () => { up(); el.classList.remove('on'); }; };
          hold($('#ftGo'), () => (s.my.hold = true), () => (s.my.hold = false));
          const joy = $('#ftJoy'); if (joy) { const mv = e => { const b = joy.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2); const d = Math.hypot(dx, dy), k = Math.min(1, 38 / (d || 1)), kn = $('#ftKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; if (d > 8) s.my.joy = Math.atan2(dy, dx); };
            joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} joy.classList.add('on'); mv(e); }; joy.onpointermove = e => { if (joy.classList.contains('on')) mv(e); };
            joy.onpointerup = joy.onpointercancel = joy.onlostpointercapture = () => { joy.classList.remove('on'); s.my.joy = null; const kn = $('#ftKnob'); if (kn) kn.style.transform = ''; }; }
          if (done && fx.once('ftdone:' + s.key)) { const win = g.mode === 'coop' ? g.clear : g.mode === 'vs' ? g.win === mk : g.rec || g.stars > 0; if (win) { sfx.big(); fx.confetti(); } else sfx.lose(); }
        },
      };
    },
  };

  // ═════════ 变色龙 ═════════
  // 大家看到同一个主题的 16 个词，系统偷偷圈一个。变色龙不知道是哪个。
  // 每人写一个跟秘密词有关的词 → 一起翻开 → 投票抓变色龙 → 抓到了变色龙还可以猜词翻盘。
  const CHAM_TOPICS = [
    ['马来西亚美食', '椰浆饭,炒粿条,肉骨茶,叻沙,沙爹,印度煎饼,海南鸡饭,云吞面,咖喱面,煎蕊,罗惹,板面,福建面,虾面,炒米粉,肉干'],
    ['水果', '榴莲,山竹,红毛丹,芒果,香蕉,西瓜,菠萝,木瓜,龙眼,荔枝,菠萝蜜,番石榴,火龙果,橙,苹果,葡萄'],
    ['马来西亚地方', '槟城,马六甲,怡保,新山,云顶,金马仑,兰卡威,沙巴,砂拉越,吉隆坡,布城,关丹,波德申,昔加末,太平,麻坡'],
    ['动物', '猫,狗,老虎,大象,猴子,蛇,鳄鱼,企鹅,熊猫,长颈鹿,狮子,兔子,猪,鸡,乌龟,蚊子'],
    ['职业', '医生,老师,警察,厨师,律师,司机,护士,会计,消防员,飞行员,理发师,建筑师,销售员,网红,保安,牙医'],
    ['办公室', '老板,开会,加班,打卡,Excel,打印机,咖啡,KPI,年终花红,请假,同事,电邮,迟到,Zoom,报告,下午茶'],
    ['家里的东西', '冰箱,冷气,沙发,电视,床,风扇,洗衣机,马桶,镜子,窗帘,电饭锅,拖鞋,枕头,遥控器,扫把,蚊帐'],
    ['运动', '羽球,足球,篮球,游泳,跑步,乒乓,保龄球,高尔夫,网球,瑜伽,拳击,健身,单车,排球,爬山,潜水'],
    ['交通', '摩托,巴士,LRT,MRT,德士,Grab,飞机,船,脚车,火车,卡车,救护车,跑车,直升机,电动车,滑板'],
    ['节日', '农历新年,开斋节,屠妖节,圣诞节,中秋节,端午节,情人节,国庆日,元宵节,清明节,万圣节,生日,结婚,周年纪念,毕业,除夕'],
    ['饮料', '拉茶,美禄,Kopi O,薏米水,椰水,啤酒,可乐,珍珠奶茶,白咖啡,酸梅汤,甘蔗水,豆奶,红酒,柠檬茶,奶昔,矿泉水'],
    ['国家', '日本,韩国,泰国,新加坡,中国,美国,英国,澳洲,印度,法国,意大利,越南,台湾,印尼,德国,土耳其'],
    ['手机 App', 'WhatsApp,抖音,Instagram,Facebook,YouTube,Shopee,Grab,TNG,Netflix,Spotify,Google Map,Waze,小红书,Telegram,LinkedIn,Lazada'],
    ['学校', '班长,考试,功课,校长,食堂,校服,体育课,放学,补习,毕业,迟到,黑板,课本,周会,罚站,假期'],
    ['婚礼', '新娘,新郎,婚纱,喜帖,红包,敬酒,伴娘,伴郎,蛋糕,戒指,喜宴,接新娘,拍婚照,蜜月,司仪,饮茶'],
    ['身体', '眼睛,鼻子,耳朵,嘴巴,头发,手指,脚,肚子,牙齿,膝盖,肩膀,脖子,屁股,眉毛,心脏,指甲'],
    ['天气和大自然', '下雨,打雷,太阳,彩虹,台风,烟霾,海,山,瀑布,沙滩,森林,河,雪,月亮,星星,地震'],
    ['购物', 'Shopee,优惠券,购物车,快递,退货,打折,信用卡,分期,双十一,直播带货,免运费,评价,现金,收据,试穿,排队'],
    ['电影类型', '恐怖片,爱情片,动作片,喜剧,动画,科幻,纪录片,武侠,警匪,韩剧,港剧,灾难片,悬疑,歌舞,战争片,僵尸片'],
    ['夜市', '鸡排,烤肠,炸香蕉,煎蕊,夜市灯,讨价还价,二手衣,手机壳,椰子,章鱼烧,糖葫芦,炒面,玩具,风筝,蚵仔煎,冰淇淋'],
  ].map(([t, w]) => ({ t, w: w.split(',') }));
  const CHAM_BOT = ['常见', '喜欢', '很多人', '好', '有时候', '小时候', '马来西亚', '周末'];
  function chamTally(st) {
    const g = st.g, cnt = {};
    Object.values(g.votes).forEach(t => (cnt[t] = (cnt[t] || 0) + 1));
    const max = Math.max(...Object.values(cnt)), top = Object.keys(cnt).filter(k => cnt[k] === max);
    g.tally = cnt;
    if (top.length > 1 || top[0] !== g.cham) { g.accused = top.length > 1 ? null : top[0]; chamEnd(st, 'c'); return; } // 平票或抓错 → 变色龙赢
    g.accused = g.cham; g.ph = 'guess';
    if (isBot(g.cham)) { g.guess = Math.floor(Math.random() * 16); chamEnd(st, g.guess === g.secret ? 'c' : 't'); }
  }
  function chamEnd(st, w) {
    const g = st.g; g.ph = 'over'; g.winner = w;
    const team = w === 'c' ? [g.cham] : g.ids.filter(id => id !== g.cham);
    g.score = g.score || {};
    team.forEach(id => (g.score[id] = (g.score[id] || 0) + (w === 'c' ? 2 : 1)));
    if (g.ids.length > 1) awardTeam(st, team);
  }
  GAMES.cham = {
    icon: '🦎', name: '变色龙', sub: '大家知道秘密词，只有变色龙不知道', how: '大家看到同一个主题的 16 个词，系统圈了一个秘密词，只有变色龙不知道是哪个。每人写一个跟秘密词有关的词：太明显会被变色龙猜到，太偏会被当成变色龙。然后投票。抓到变色龙的话，他还可以猜秘密词翻盘。', tags: ['派对', '猜词', '心机'], color: '#4caf6a', min: 3, max: 12, chips: false, fresh: true,
    defaults: { mode: 'type' },
    settings(V) { const o = gopt(V, 'cham'); return `<label>怎么讲提示</label><div class="seg"><button class="${o.mode !== 'talk' ? 'on' : ''}" data-opt="cham:mode:type">📱 手机打字，一起翻开</button><button class="${o.mode === 'talk' ? 'on' : ''}" data-opt="cham:mode:talk">🗣️ 面对面轮流讲</button></div>`; },
    start(st, ids) {
      const ti = kt.fresh(st, 'cham', CHAM_TOPICS.length)[0], o = gopt(st, 'cham');
      return { ids, ti, secret: Math.floor(Math.random() * 16), cham: ids[Math.floor(Math.random() * ids.length)], order: shuffle(ids), ph: 'look', clues: {}, votes: {}, mode: o.mode === 'talk' ? 'talk' : 'type', t0: rNow(), score: (st.g && st.g.score && st.game === 'cham') ? st.g.score : {} };
    },
    view(st, pid) {
      const g = st.g, over = g.ph === 'over' || g.ph === 'guess', isC = g.cham === pid, allIn = g.ph !== 'clue';
      return { ...g, secret: isC && !(g.ph === 'over') ? -1 : g.secret, cham: over ? g.cham : isC ? pid : null, clues: allIn ? g.clues : Object.fromEntries(Object.keys(g.clues).map(k => [k, k === pid ? g.clues[k] : '✓'])), votes: g.ph === 'vote' ? Object.fromEntries(Object.keys(g.votes).map(k => [k, k === pid ? g.votes[k] : 'x'])) : g.votes };
    },
    acts: {
      begin() { save(st => { const g = st.g; if (g.ph !== 'look') return false; g.ph = g.mode === 'talk' ? 'talk' : 'clue'; g.ids.filter(isBot).forEach(id => (g.clues[id] = id === g.cham ? CHAM_BOT[Math.floor(Math.random() * CHAM_BOT.length)] : CHAM_BOT[Math.floor(Math.random() * CHAM_BOT.length)])); }); },
      clue(w) { save(st => { const g = st.g; if (g.ph !== 'clue' || !g.ids.includes(me.id)) return false; g.clues[me.id] = w.slice(0, 16); if (g.ids.every(id => g.clues[id])) g.ph = 'vote'; }); },
      toVote() { save(st => { const g = st.g; if (g.ph !== 'clue' && g.ph !== 'talk') return false; g.ph = 'vote'; }); },
      vote(t) { save(st => { const g = st.g; if (g.ph !== 'vote' || !g.ids.includes(me.id) || t === me.id) return false; g.votes[me.id] = t; g.ids.filter(isBot).forEach(id => { if (!g.votes[id]) { const o = g.ids.filter(x => x !== id); g.votes[id] = o[Math.floor(Math.random() * o.length)]; } }); if (g.ids.every(id => g.votes[id])) chamTally(st); }); },
      force() { save(st => { const g = st.g; if (g.ph !== 'vote' || !Object.keys(g.votes).length) return false; chamTally(st); }); },
      guess(i) { save(st => { const g = st.g; if (g.ph !== 'guess' || g.cham !== me.id) return false; g.guess = i; chamEnd(st, i === g.secret ? 'c' : 't'); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', inGame = g.ids.includes(V.you), T = CHAM_TOPICS[g.ti], amC = g.cham === V.you;
      const K = `cham:${V.gid}:${g.t0}:${g.ph}`;
      if (fx.once('cham:init:' + g.t0)) { ui.chamShow = false; ui.chamClue = ''; }
      const grid = (click) => `<div class="cham-grid">${T.w.map((w, i) => `<button class="cg ${g.secret === i && (!amC || g.ph === 'over') && (ui.chamShow || g.ph === 'over' || !inGame) ? 'sec' : ''} ${g.ph === 'over' && g.guess === i ? 'gs' : ''} ${click ? 'can' : ''}" data-cg="${i}"><i>${'ABCD'[i % 4]}${Math.floor(i / 4) + 1}</i>${esc(w)}</button>`).join('')}</div>`;
      const card = inGame ? `<div class="rolecard ${ui.chamShow ? 'show ' + (amC ? 'evil' : 'good') : ''}" id="chamCard">${ui.chamShow ? (amC ? `<span>你是</span><b>🦎 变色龙</b><p>你不知道秘密词。听别人讲什么，装成你知道。</p>` : `<span>秘密词</span><b>${esc(T.w[g.secret])}</b><p>格子里亮起来的那个。不要讲太明显！</p>`) : `<b>看你的身份</b><span>按一下看，再按一下盖起来</span>`}</div>` : '';
      const pcell = (id, tag, can) => `<button class="pcell ${can ? 'can' : ''} ${g.votes[V.you] === id ? 'chosen' : ''}" data-v="${esc(id)}">${avatar(id, 'lg')}<span>${esc(pname(id))}${id === V.you ? '（你）' : ''}</span>${tag || ''}</button>`;
      const clueOf = id => (g.clues[id] && g.clues[id] !== '✓' ? `<i class="vt clue">${esc(g.clues[id])}</i>` : '');
      let body = `<div class="spy-t">主题：${esc(T.t)}</div>`, bar = '';
      if (g.ph === 'look') {
        body += `${card}${grid()}<p class="hint center">${g.ids.length} 个人里面有 1 只变色龙</p>`;
        bar = isHost ? `<button class="btn gold big" id="cBegin">大家看好了，开始</button>` : `<div class="wait">看你的身份，等房主开始</div>`;
      } else if (g.ph === 'clue') {
        const mine = g.clues[V.you], done = g.ids.filter(id => g.clues[id]).length;
        body += `${card}${grid()}${inGame ? (mine ? `<p class="hint center">你写了「<b>${esc(mine)}</b>」，等其他人（${done}/${g.ids.length}）</p>` : `<div class="cham-in"><input id="cClue" maxlength="16" placeholder="写一个跟秘密词有关的词" value="${esc(ui.chamClue || '')}" autocomplete="off"><button class="btn gold" id="cSend">交</button></div>`) : ''}
          <div class="pgrid">${g.order.map(id => pcell(id, g.clues[id] ? '<i class="vt">写好了</i>' : '')).join('')}</div>`;
        bar = isHost && done > 0 ? `<button class="link" id="cForce">不等了，直接投票</button>` : `<div class="wait">全部人写好就一起翻开</div>`;
      } else if (g.ph === 'talk') {
        body += `${card}${grid()}<div class="spy-t">照顺序，每人讲一个词</div><div class="order">${g.order.map((id, i) => `<div class="oline">${i + 1}${avatar(id, 'sm')}<span>${esc(pname(id))}</span></div>`).join('')}</div>`;
        bar = isHost ? `<button class="btn gold big" id="cVote">讲完了，投票</button>` : `<div class="wait">讲完房主会开始投票</div>`;
      } else if (g.ph === 'vote') {
        const done = g.ids.filter(id => g.votes[id]).length;
        body += `${grid()}<div class="spy-t">谁是变色龙？</div><div class="pgrid">${g.order.map(id => pcell(id, clueOf(id) + (g.votes[id] ? '<i class="vt">投了</i>' : ''), inGame && id !== V.you)).join('')}</div><p class="hint center">${done}/${g.ids.length} 人投了</p>`;
        bar = isHost && done > 0 ? `<button class="link" id="cForce2">不等了，直接算票</button>` : `<div class="wait">点上面的人投票</div>`;
      } else if (g.ph === 'guess') {
        body += `<div class="outbox evil">${avatar(g.cham, 'lg')}<b>抓到了！${esc(pname(g.cham))} 是变色龙</b><span>${amC ? '最后机会：点你觉得是秘密词的格子' : '他还可以猜秘密词翻盘…'}</span></div>${amC ? grid(true) : grid()}`;
        bar = `<div class="wait">${amC ? '猜中就是你赢' : '等变色龙猜'}</div>`;
      } else {
        const cw = g.winner === 'c', won = inGame && (amC === cw);
        body += `<div class="spy-t big">${cw ? '🦎 变色龙赢了' : '🎉 大家赢了'}</div><p class="hint center">${g.accused === g.cham ? (g.guess === g.secret ? '被抓到，可是猜中了秘密词，翻盘！' : '被抓到，也猜错了秘密词') : g.accused ? `抓错人了，${esc(pname(g.accused))} 不是变色龙` : '平票，变色龙逃掉了'}　秘密词是「<b>${esc(T.w[g.secret])}</b>」</p>
          ${grid()}<div class="pgrid">${g.order.map(id => pcell(id, clueOf(id) + (id === g.cham ? '<i class="vt evil">🦎</i>' : '') + (g.tally && g.tally[id] ? `<i class="vt">${g.tally[id]} 票</i>` : ''))).join('')}</div>${inGame ? `<p class="hint center">${won ? '你赢了' : '你输了'}</p>` : ''}`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="cAgain">再来一局</button><button class="btn big" id="cLobby">回大厅</button></div>` : `<div class="wait">等房主开下一局</div>`;
      }
      return {
        html: `<div class="spy cham">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          on('chamCard', () => { ui.chamShow = !ui.chamShow; sfx.flip(); render(true); });
          on('cBegin', A.begin); on('cVote', A.toVote); on('cForce', A.toVote); on('cForce2', A.force); on('cAgain', lobby.start); on('cLobby', lobby.toLobby);
          const inp = $('#cClue'); if (inp) { inp.oninput = () => (ui.chamClue = inp.value); const send = () => { const v = inp.value.trim(); if (!v) return fx.toast('写一个词'); sfx.ok(); inp.blur(); A.clue(v); }; on('cSend', send); inp.onkeydown = e => { if (e.key === 'Enter') send(); }; }
          if (g.ph === 'vote' && inGame) $$('.pcell.can').forEach(el => (el.onclick = () => { sfx.tap(); A.vote(el.dataset.v); }));
          if (g.ph === 'guess' && amC) $$('.cg.can').forEach(el => (el.onclick = () => { sfx.tap(); A.guess(+el.dataset.cg); }));
          if (fx.once(K)) { if (g.ph === 'vote') sfx.drum(); if (g.ph === 'guess') sfx.boom(); if (g.ph === 'over') { const won = inGame && (amC === (g.winner === 'c')); if (won) { sfx.big(); fx.confetti(); } else sfx.lose(); } }
        },
      };
    },
  };

  // ═════════ 太空内鬼（Imposter）═════════
  // 船员到处做任务；内鬼偷偷杀人。看到尸体可以报警，或者去餐厅按紧急按钮开会，大家投票把可疑的人丢出去。
  // 船员：任务全部做完 或者 内鬼全部被丢出去 → 赢。内鬼：人数 ≥ 船员 → 赢。
  // 网络：每个人自己算自己的位置，0.1 秒广播一次；杀人、报警、任务、投票写进房间状态。电脑由房主算。
  const IM = { W: 1600, H: 1100, R: 20, SPD: 210, KILL: 75, REPORT: 110, USE: 70, CD: 20, VIS: 250, IVIS: 360, TASK: 2.4, MEET: 60, N_TASK: 4 };
  const IM_ROOMS = [
    { n: '餐厅', x: 600, y: 80, w: 400, h: 320, c: '#3a4a63' },
    { n: '引擎室', x: 90, y: 340, w: 310, h: 310, c: '#4a3d3a' },
    { n: '导航室', x: 1200, y: 340, w: 310, h: 310, c: '#2f4a4d' },
    { n: '医疗室', x: 330, y: 720, w: 300, h: 260, c: '#3d4f40' },
    { n: '电力室', x: 970, y: 720, w: 300, h: 260, c: '#4d4630' },
    { n: '仓库', x: 650, y: 760, w: 300, h: 280, c: '#45394d' },
  ];
  const IM_HALL = [[390, 440, 820, 120], [735, 390, 130, 380], [425, 550, 120, 180], [1055, 550, 120, 180], [620, 790, 40, 110], [940, 790, 40, 110]];
  const IM_WALK = [...IM_ROOMS.map(r => [r.x, r.y, r.w, r.h]), ...IM_HALL];
  const IM_TASKS = [
    { n: '倒垃圾', x: 640, y: 120 }, { n: '下载资料', x: 960, y: 130 },
    { n: '加满燃料', x: 140, y: 400 }, { n: '调引擎', x: 340, y: 600 },
    { n: '导航校准', x: 1450, y: 400 }, { n: '清理小行星', x: 1260, y: 600 },
    { n: '身体扫描', x: 380, y: 930 }, { n: '检查样本', x: 590, y: 760 },
    { n: '接电线', x: 1010, y: 760 }, { n: '调电压', x: 1230, y: 930 },
    { n: '搬货箱', x: 690, y: 1000 }, { n: '清理过滤器', x: 910, y: 800 },
  ];
  const IM_BTN = { x: 800, y: 240 }; // 紧急按钮
  const imInside = (x, y, r) => IM_WALK.some(([rx, ry, rw, rh]) => x - r >= rx - 1 && x + r <= rx + rw + 1 && y - r >= ry - 1 && y + r <= ry + rh + 1);
  const imPt = (x, y) => IM_WALK.some(([rx, ry, rw, rh]) => x >= rx && x <= rx + rw && y >= ry && y <= ry + rh);
  const imOK = (x, y) => imPt(x, y) && [0, 1, 2, 3, 4, 5, 6, 7].every(k => imPt(x + Math.cos(k * 0.785) * IM.R, y + Math.sin(k * 0.785) * IM.R)); // 身体每一边都要在地板上（可以跨两个房间）
  const imSpawn = (i, n) => { const a = (i / Math.max(1, n)) * Math.PI * 2; return { x: IM_BTN.x + Math.cos(a) * 110, y: IM_BTN.y + 20 + Math.sin(a) * 70 }; };
  let im = null;
  function imStop() { if (im) { cancelAnimationFrame(im.raf); window.removeEventListener('keydown', im.kd); window.removeEventListener('keyup', im.ku); im = null; } }
  function imCheck(st) { // 看谁赢
    const g = st.g, alive = g.ids.filter(id => !g.dead[id] && !g.out[id]);
    const imps = alive.filter(id => g.imp.includes(id)).length, crew = alive.length - imps;
    const tot = g.ids.filter(id => !g.imp.includes(id)).reduce((a, id) => a + g.tasks[id].length, 0), dn = g.ids.filter(id => !g.imp.includes(id)).reduce((a, id) => a + Object.keys(g.done[id] || {}).length, 0);
    let w = null;
    if (imps === 0) w = 'crew'; else if (imps >= crew) w = 'imp'; else if (tot && dn >= tot) w = 'crew';
    if (!w) return false;
    g.ph = 'over'; g.winner = w; g.why = imps === 0 ? '内鬼全部被丢出去了' : w === 'imp' ? '内鬼人数够了，船员打不过' : '任务全部做完了！';
    if (g.ids.length > 1) awardTeam(st, g.ids.filter(id => g.imp.includes(id) === (w === 'imp')));
    return true;
  }
  function imTally(st) {
    const g = st.g, cnt = {};
    Object.values(g.votes).forEach(t => (cnt[t] = (cnt[t] || 0) + 1));
    const max = Math.max(0, ...Object.values(cnt)), top = Object.keys(cnt).filter(k => cnt[k] === max);
    g.tally = cnt;
    if (!max || top.length > 1 || top[0] === 'skip') g.eject = { skip: true, tie: top.length > 1 };
    else { g.out[top[0]] = true; g.eject = { id: top[0], imp: g.imp.includes(top[0]) }; }
    g.ph = 'eject'; g.ejAt = rNow();
    imCheck(st);
  }
  function imMeet(st, by, body) {
    const g = st.g; if (g.ph !== 'play') return false;
    g.ph = 'meet'; g.meet = { by, body: body || null, at: rNow(), end: rNow() + IM.MEET * 1000 }; g.votes = {};
    // 开会时尸体清掉
    Object.keys(g.dead).forEach(id => (g.dead[id].gone = true));
  }
  function imSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed;
    if (im && im.key === key) return im;
    imStop();
    const canvas = document.createElement('canvas'), i = g.ids.indexOf(me.id), sp = imSpawn(i, g.ids.length);
    im = { key, canvas, pos: {}, me: { x: sp.x, y: sp.y, vx: 0, vy: 0, joy: null, kx: 0, ky: 0 }, round: g.round, last: performance.now(), sent: 0, task: null, prog: 0, killAt: performance.now() + 12000, bots: {}, botT: {}, snap: 0, flash: 0 };
    g.ids.forEach((id, k) => (im.pos[id] = imSpawn(k, g.ids.length)));
    const km = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
    im.keys = {};
    im.kd = e => { if (km[e.key]) { im.keys[e.key] = 1; e.preventDefault(); } if (e.key === ' ' || e.key === 'e') im.useKey = true; };
    im.ku = e => { if (km[e.key]) delete im.keys[e.key]; if (e.key === ' ' || e.key === 'e') im.useKey = false; };
    window.addEventListener('keydown', im.kd); window.addEventListener('keyup', im.ku);
    const loop = () => { if (!im || im.key !== key) return; imFrame(); im.raf = requestAnimationFrame(loop); };
    im.raf = requestAnimationFrame(loop);
    return im;
  }
  const imAlive = (g, id) => !g.dead[id] && !g.out[id];
  function imNear(g, x, y, filt, maxD) { let best = null, bd = maxD; for (const id of g.ids) { if (!filt(id)) continue; const p = id === me.id ? im.me : im.pos[id]; if (!p) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = id; } } return best; }
  function imMove(p, dx, dy, dt) {
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    const nx = p.x + dx * IM.SPD * dt, ny = p.y + dy * IM.SPD * dt;
    if (imOK(nx, p.y)) p.x = nx; if (imOK(p.x, ny)) p.y = ny; else if (dy && !dx) { for (const s2 of [6, -6, 12, -12]) if (imOK(p.x + s2, ny)) { p.x += s2 * 0.5; break; } } // 卡在门口会自己滑进去
  }
  function imFrame() {
    const G = S && S.phase === 'play' && S.game === 'imp' && S.g; if (!G || !im) return;
    const now = performance.now(), dt = Math.min(0.05, (now - im.last) / 1000); im.last = now;
    if (G.round !== im.round) { im.round = G.round; G.ids.forEach((id, k) => { const s2 = imSpawn(k, G.ids.length); im.pos[id] = { ...s2 }; if (id === me.id) Object.assign(im.me, s2); }); im.killAt = now + IM.CD * 1000 * 0.6; im.task = null; im.bots = {}; }
    const inG = G.ids.includes(me.id), alive = inG && imAlive(G, me.id), ghost = inG && !alive, isImp = G.imp.includes(me.id), play = G.ph === 'play';
    // 自己走路
    if (inG && play) {
      let dx = 0, dy = 0; for (const k in im.keys) { const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[k]; dx += v[0]; dy += v[1]; }
      if (im.me.joy) { dx = im.me.joy.x; dy = im.me.joy.y; }
      if (im.task) { dx = dy = 0; }
      if (dx || dy) { if (ghost) { im.me.x = clamp(im.me.x + dx * IM.SPD * 1.2 * dt, 40, IM.W - 40); im.me.y = clamp(im.me.y + dy * IM.SPD * 1.2 * dt, 40, IM.H - 40); } else imMove(im.me, dx, dy, dt); im.me.face = dx < 0 ? -1 : dx > 0 ? 1 : im.me.face; }
      if (now - im.sent > 100) { im.sent = now; bcast({ t: 'ip', id: me.id, x: Math.round(im.me.x), y: Math.round(im.me.y), f: im.me.face || 1 }); }
      // 做任务（按住）
      if (im.task != null) { const t = IM_TASKS[im.task]; if (Math.hypot(t.x - im.me.x, t.y - im.me.y) > IM.USE + 10 || !im.holding) { im.task = null; im.prog = 0; } else { im.prog += dt / IM.TASK; if (im.prog >= 1) { const ti = im.task; im.task = null; im.prog = 0; sfx.ok(); fx.vib(40); save(st => { const g = st.g; if (g.ph !== 'play' || !g.tasks[me.id] || !g.tasks[me.id].includes(ti)) return false; g.done[me.id] = { ...(g.done[me.id] || {}), [ti]: 1 }; imCheck(st); }); } } }
    }
    // 房主：电脑
    if (role === 'host' && play) imBots(G, dt, now);
    if (role === 'host' && G.ph === 'meet' && G.meet && rNow() > G.meet.end && fx.once('imend:' + G.meet.at)) saveSure(st => { if (st.g.ph !== 'meet' || st.g.meet.at !== G.meet.at) return false; imTally(st); });
    if (role === 'host' && G.ph === 'eject' && rNow() - G.ejAt > 5000 && fx.once('imej:' + G.ejAt)) saveSure(st => { const g = st.g; if (g.ph !== 'eject' || g.ejAt !== G.ejAt) return false; g.ph = 'play'; g.round += 1; g.votes = {}; g.meet = null; });
    // 按钮状态
    if (inG && play) imButtons(G, alive, isImp, now);
    imDraw(G, alive, ghost, isImp, now);
  }
  function imButtons(G, alive, isImp, now) {
    const me2 = im.me, task = alive || !isImp ? (G.tasks[me.id] || []).find(ti => !(G.done[me.id] || {})[ti] && Math.hypot(IM_TASKS[ti].x - me2.x, IM_TASKS[ti].y - me2.y) < IM.USE) : undefined;
    const em = alive && Math.hypot(IM_BTN.x - me2.x, IM_BTN.y - me2.y) < IM.USE + 10 && !(G.emUsed || {})[me.id];
    const body = alive ? Object.keys(G.dead).find(id => !G.dead[id].gone && Math.hypot(G.dead[id].x - me2.x, G.dead[id].y - me2.y) < IM.REPORT) : null;
    const victim = alive && isImp ? imNear(G, me2.x, me2.y, id => id !== me.id && imAlive(G, id) && !G.imp.includes(id), IM.KILL) : null;
    const cd = Math.max(0, Math.ceil((im.killAt - now) / 1000));
    im.can = { task: !isImp ? task : undefined, em, body, victim: cd ? null : victim };
    const set = (id, on, txt) => { const b = $(id); if (!b) return; b.classList.toggle('off', !on); if (txt != null && b.dataset.t !== txt) { b.dataset.t = txt; b.querySelector('small').textContent = txt; } };
    set('#imUse', im.can.task != null || em || (isImp && task != null), im.can.task != null ? IM_TASKS[im.can.task].n : em ? '紧急按钮' : isImp && task != null ? '假装做任务' : '使用');
    set('#imRep', !!body, '报警');
    set('#imKill', !!im.can.victim, cd ? `${cd} 秒` : '杀');
    const pb = $('#imProg'); if (pb) pb.style.setProperty('--p', (im.task != null ? im.prog : 0).toFixed(2));
  }
  function imBots(G, dt, now) {
    for (const id of G.ids) {
      if (!isBot(id) || !imAlive(G, id) && G.imp.includes(id)) continue;
      const p = im.pos[id] || (im.pos[id] = imSpawn(G.ids.indexOf(id), G.ids.length)), b = im.bots[id] || (im.bots[id] = { tgt: null, wait: 0, path: [] }), alive = imAlive(G, id), imp = G.imp.includes(id);
      if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0 && b.doing != null) { const ti = b.doing; b.doing = null; save(st => { const g = st.g; if (g.ph !== 'play') return false; g.done[id] = { ...(g.done[id] || {}), [ti]: 1 }; imCheck(st); }); } continue; }
      if (!b.tgt) { // 选下一个地方
        if (!imp) { const left = (G.tasks[id] || []).filter(ti => !(G.done[id] || {})[ti]); if (left.length) { const ti = left[0]; b.tgt = { x: IM_TASKS[ti].x, y: IM_TASKS[ti].y, ti }; } else { const r = IM_ROOMS[Math.floor(Math.random() * IM_ROOMS.length)]; b.tgt = { x: r.x + r.w / 2, y: r.y + r.h / 2 }; } }
        else { const r = IM_ROOMS[Math.floor(Math.random() * IM_ROOMS.length)]; b.tgt = { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
        b.path = imPath(p, b.tgt);
      }
      // 照路线走（先走去走廊中心再进房间）
      const wp = b.path[0] || b.tgt, dx = wp.x - p.x, dy = wp.y - p.y, d = Math.hypot(dx, dy);
      if (d < 8) { if (b.path.length) b.path.shift(); else { if (b.tgt.ti != null) { b.wait = IM.TASK + Math.random(); b.doing = b.tgt.ti; } else b.wait = 1 + Math.random() * 2; b.tgt = null; } }
      else if (alive || !imp) { const ox = p.x, oy = p.y; imMove(p, dx / d, dy / d, dt); if (Math.hypot(p.x - ox, p.y - oy) < 0.5) { p.x += dx / d * IM.SPD * dt; p.y += dy / d * IM.SPD * dt; } }
      // 电脑内鬼：旁边没人看的时候杀
      if (imp && alive && now > (b.killAt || 15000 + now * 0)) {
        const v = G.ids.find(o => o !== id && imAlive(G, o) && !G.imp.includes(o) && Math.hypot((o === me.id ? im.me : im.pos[o] || {}).x - p.x, (o === me.id ? im.me : im.pos[o] || {}).y - p.y) < IM.KILL);
        if (v) { const wit = G.ids.filter(o => o !== id && o !== v && imAlive(G, o) && Math.hypot((o === me.id ? im.me : im.pos[o] || {}).x - p.x, (o === me.id ? im.me : im.pos[o] || {}).y - p.y) < IM.VIS).length; if (!wit) { b.killAt = now + IM.CD * 1000; const vp = v === me.id ? im.me : im.pos[v]; save(st => { const g = st.g; if (g.ph !== 'play' || !imAlive(g, v)) return false; g.dead[v] = { x: Math.round(vp.x), y: Math.round(vp.y) }; imCheck(st); }); } }
      }
      if (!b.killAt) b.killAt = now + IM.CD * 1000;
      // 电脑船员：看到尸体会报警
      if (!imp && alive) { const body = Object.keys(G.dead).find(o => !G.dead[o].gone && Math.hypot(G.dead[o].x - p.x, G.dead[o].y - p.y) < IM.REPORT); if (body && !b.saw) { b.saw = body; setTimeout(() => save(st => (st.game === 'imp' && st.g.seed === G.seed ? imMeet(st, id, body) : false)), 900 + Math.random() * 900); } }
    }
    if (now - im.snap > 120) { im.snap = now; const bp = {}; G.ids.filter(isBot).forEach(id => { const p = im.pos[id]; if (p) bp[id] = [Math.round(p.x), Math.round(p.y)]; }); if (Object.keys(bp).length) bcast({ t: 'ib', b: bp }); }
  }
  function imPath(p, t) { // 简单路线：先去最近的走廊点，再去走廊中线，再进目标房间
    const hub = { x: 800, y: 500 }, nodes = [{ x: 485, y: 500 }, { x: 1115, y: 500 }, hub, { x: 800, y: 420 }, { x: 800, y: 790 }, { x: 485, y: 720 }, { x: 1115, y: 720 }];
    const near = q => nodes.reduce((a, n) => (Math.hypot(n.x - q.x, n.y - q.y) < Math.hypot(a.x - q.x, a.y - q.y) ? n : a));
    const a = near(p), b = near(t);
    return a === b ? [a] : [a, hub, b];
  }
  function imDraw(G, alive, ghost, isImp, now) {
    const cv = im.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const inG = G.ids.includes(me.id), m = inG ? im.me : { x: 800, y: 550 }, sc = inG ? Math.min(1.15, Math.max(0.7, W / 520)) : Math.min(W / IM.W, H / IM.H);
    const X = x => W / 2 + (x - m.x) * sc, Y = y => H / 2 + (y - m.y) * sc;
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(0, 0, W, H);
    // 星星背景
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 60; i++) { const sx = ((i * 137.5 - m.x * 0.2) % W + W) % W, sy = ((i * 91.3 - m.y * 0.2) % H + H) % H; ctx.fillRect(sx, sy, 1.5, 1.5); }
    // 地板
    ctx.fillStyle = '#2b3240'; for (const [x, y, w, h] of IM_HALL) ctx.fillRect(X(x), Y(y), w * sc, h * sc);
    for (const r of IM_ROOMS) { ctx.fillStyle = r.c; ctx.fillRect(X(r.x), Y(r.y), r.w * sc, r.h * sc); ctx.strokeStyle = '#8fa3c0'; ctx.lineWidth = 3; ctx.strokeRect(X(r.x), Y(r.y), r.w * sc, r.h * sc); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = `800 ${Math.round(18 * sc)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(r.n, X(r.x + r.w / 2), Y(r.y + 26)); }
    for (const [x, y, w, h] of IM_HALL) { ctx.fillStyle = '#2b3240'; ctx.fillRect(X(x) + 3, Y(y) + 3, w * sc - 6, h * sc - 6); }
    // 紧急按钮
    ctx.fillStyle = '#7a1f1f'; ctx.beginPath(); ctx.arc(X(IM_BTN.x), Y(IM_BTN.y), 30 * sc, 0, 7); ctx.fill(); ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(X(IM_BTN.x), Y(IM_BTN.y) - 3 * sc, 20 * sc, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(11 * sc)}px sans-serif`; ctx.fillText('紧急', X(IM_BTN.x), Y(IM_BTN.y) - 3 * sc);
    // 任务点（只显示自己的）
    const myT = G.tasks[me.id] || [], myD = G.done[me.id] || {};
    IM_TASKS.forEach((t, i) => { const mine = myT.includes(i) && !myD[i]; ctx.fillStyle = mine ? '#ffd23c' : 'rgba(255,255,255,.12)'; ctx.fillRect(X(t.x) - 14 * sc, Y(t.y) - 14 * sc, 28 * sc, 28 * sc); if (mine && !isImp) { ctx.fillStyle = '#1a1a1a'; ctx.font = `900 ${Math.round(18 * sc)}px sans-serif`; ctx.fillText('!', X(t.x), Y(t.y) + 1); const bob = Math.sin(now / 250) * 4; ctx.fillStyle = '#ffd23c'; ctx.font = `700 ${Math.round(12 * sc)}px sans-serif`; ctx.fillText(t.n, X(t.x), Y(t.y) - 26 * sc + bob); } });
    // 尸体
    for (const id in G.dead) { const d = G.dead[id]; if (d.gone) continue; ctx.fillStyle = pcolor(id); ctx.beginPath(); ctx.ellipse(X(d.x), Y(d.y) + 6 * sc, 20 * sc, 11 * sc, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(X(d.x) - 3 * sc, Y(d.y) - 12 * sc, 6 * sc, 14 * sc); ctx.font = `${Math.round(16 * sc)}px sans-serif`; ctx.fillText('🦴', X(d.x) + 14 * sc, Y(d.y) - 4 * sc); }
    // 人
    const drawP = (id, p, ghostly) => { const x = X(p.x), y = Y(p.y), r = IM.R * sc, f = p.f || p.face || 1;
      ctx.globalAlpha = ghostly ? 0.45 : 1; ctx.fillStyle = pcolor(id); ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.2, 0, 0, 7); ctx.fill(); ctx.fillRect(x - f * r * 1.15, y - r * 0.4, r * 0.45 * f, r * 0.9);
      ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.ellipse(x + f * r * 0.35, y - r * 0.35, r * 0.6, r * 0.38, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2; ctx.stroke();
      const nm = id === me.id ? '我' : pname(id).slice(0, 6); ctx.font = `700 ${Math.round(12 * sc)}px sans-serif`; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(nm, x, y - r * 1.3); ctx.fillStyle = isImp && G.imp.includes(id) ? '#ff6b6b' : '#fff'; ctx.fillText(nm, x, y - r * 1.3); ctx.textBaseline = 'middle'; ctx.globalAlpha = 1; };
    for (const id of G.ids) { if (id === me.id) continue; const p = im.pos[id]; if (!p) continue; const dead = !imAlive(G, id); if (dead && !(ghost || !inG)) continue; if (G.out[id]) continue; drawP(id, p, dead); }
    if (inG && !G.out[me.id]) drawP(me.id, im.me, ghost);
    // 视野（活着的人只看得到身边）
    if (inG && alive) { const vr = (isImp ? IM.IVIS : IM.VIS) * sc, gx = X(im.me.x), gy = Y(im.me.y); const gr = ctx.createRadialGradient(gx, gy, vr * 0.75, gx, gy, vr); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.93)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
    // 上面：任务进度
    const crew = G.ids.filter(id => !G.imp.includes(id)), tot = crew.reduce((a, id) => a + G.tasks[id].length, 0), dn = crew.reduce((a, id) => a + Object.keys(G.done[id] || {}).length, 0);
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(10 + nzAt(0), 10, Math.min(220, W - 20), 22); ctx.fillStyle = '#4ad66d'; ctx.fillRect(12 + nzAt(0), 12, (Math.min(220, W - 20) - 4) * (tot ? dn / tot : 0), 18); ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`全部任务 ${dn}/${tot}`, 16 + nzAt(0), 21);
    ctx.textAlign = 'right'; ctx.font = '800 13px sans-serif'; ctx.fillStyle = isImp ? '#ff6b6b' : ghost ? '#bbb' : '#7fd6ff'; ctx.fillText(isImp ? (alive ? '😈 你是内鬼' : '😈 内鬼（死了）') : ghost ? '👻 你死了，还可以做任务' : inG ? '🧑‍🚀 你是船员' : '👀 旁观', W - 10 - nzAt(1), 21); ctx.textAlign = 'center';
    if (im.flash > 0) { im.flash -= 0.02; ctx.fillStyle = `rgba(200,0,0,${im.flash})`; ctx.fillRect(0, 0, W, H); }
  }
  GAMES.imp = {
    icon: '👽', name: '太空内鬼', sub: '做任务、抓内鬼，内鬼偷偷杀人', how: '大家在太空船上走来走去做任务（黄色 ! 的地方按住「使用」）。里面有内鬼会偷偷杀人。看到尸体按「报警」，或者去餐厅按紧急按钮开会，大家投票丢一个人出去。船员把任务做完、或者丢出全部内鬼就赢；内鬼杀到人数跟船员一样就赢。左边摇杆走路。', tags: ['动作', '心机', '派对'], color: '#c0392b', min: 3, max: 12, chips: false, full: true, fresh: true,
    defaults: { imps: 0 },
    settings(V) { const o = gopt(V, 'imp'); return `<label>内鬼几个</label><div class="seg"><button class="${!o.imps ? 'on' : ''}" data-opt="imp:imps:0">自动（7 人以上 2 个）</button><button class="${o.imps === 1 ? 'on' : ''}" data-opt="imp:imps:1">1 个</button><button class="${o.imps === 2 ? 'on' : ''}" data-opt="imp:imps:2">2 个</button><button class="${o.imps === 3 ? 'on' : ''}" data-opt="imp:imps:3">3 个</button></div><p class="hint">人不够 4 个电脑会补。每个船员 ${IM.N_TASK} 个任务；每人一次紧急按钮；内鬼杀人冷却 ${IM.CD} 秒。</p>`; },
    start(st, ids) {
      ids = ids.slice(); let k = 0; while (ids.length < 4) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      const o = gopt(st, 'imp'), n = o.imps ? Math.min(o.imps, Math.floor((ids.length - 1) / 2)) : ids.length >= 7 ? 2 : 1, sh = shuffle(ids), imp = sh.slice(0, n);
      const tasks = {}; ids.forEach(id => (tasks[id] = imp.includes(id) ? shuffle([...IM_TASKS.keys()]).slice(0, 3) : shuffle([...IM_TASKS.keys()]).slice(0, IM.N_TASK)));
      return { ids, imp, nImp: imp.length, tasks, done: {}, dead: {}, out: {}, emUsed: {}, votes: {}, ph: 'reveal', round: 0, seed: Math.floor(Math.random() * 1e9), t0: rNow() };
    },
    view(st, pid) {
      const g = st.g, over = g.ph === 'over', mine = g.imp.includes(pid);
      return { ...g, imp: over || mine ? g.imp : [], votes: g.ph === 'meet' ? Object.fromEntries(Object.keys(g.votes).map(k => [k, k === pid ? g.votes[k] : 'x'])) : g.votes };
    },
    stop: imStop,
    onMsg(m) {
      if (!im) return;
      if (m.t === 'ip' && m.id !== me.id) im.pos[m.id] = { x: m.x, y: m.y, f: m.f };
      if (m.t === 'ib' && role !== 'host') for (const [id, [x, y]] of Object.entries(m.b)) im.pos[id] = { x, y, f: x < ((im.pos[id] || {}).x || x) ? -1 : 1 };
    },
    acts: {
      go() { save(st => { if (st.g.ph !== 'reveal') return false; st.g.ph = 'play'; st.g.round = 1; }); },
      kill(v) { const p = v === me.id ? im.me : im.pos[v]; if (!p) return; im.killAt = performance.now() + IM.CD * 1000; Object.assign(im.me, { x: p.x, y: p.y }); sfx.boom(); fx.vib(120); save(st => { const g = st.g; if (g.ph !== 'play' || !g.imp.includes(me.id) || !imAlive(g, v) || g.imp.includes(v)) return false; g.dead[v] = { x: Math.round(p.x), y: Math.round(p.y) }; imCheck(st); }); },
      report(body) { save(st => imMeet(st, me.id, body)); },
      emergency() { save(st => { if ((st.g.emUsed || {})[me.id]) return false; st.g.emUsed = { ...(st.g.emUsed || {}), [me.id]: 1 }; return imMeet(st, me.id, null); }); },
      vote(t) { save(st => { const g = st.g; if (g.ph !== 'meet' || !imAlive(g, me.id)) return false; g.votes[me.id] = t; g.ids.filter(id => isBot(id) && imAlive(g, id) && !g.votes[id]).forEach(id => { const r = Math.random(), opts = g.ids.filter(o => o !== id && imAlive(g, o)); g.votes[id] = r < 0.55 ? 'skip' : g.meet.body && g.imp.includes(id) ? 'skip' : opts[Math.floor(Math.random() * opts.length)]; }); if (g.ids.filter(id => imAlive(g, id)).every(id => g.votes[id])) imTally(st); }); },
      endMeet() { save(st => { if (st.g.ph !== 'meet') return false; imTally(st); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isHost = role === 'host', inG = g.ids.includes(V.you), isImp = g.imp.includes(V.you), alive = inG && imAlive(g, V.you);
      const K = `imp:${V.gid}:${g.t0}:${g.ph}:${g.round}`;
      let html = '';
      if (g.ph === 'reveal') {
        html = `<div class="spy"><div class="imrev ${isImp ? 'evil' : 'good'}">${inG ? (isImp ? `<b>😈 你是内鬼</b><p>偷偷杀人，不要被抓到。可以假装做任务。${g.imp.length > 1 ? `<br>你的同伴：${g.imp.filter(i => i !== V.you).map(i => esc(pname(i))).join('、')}` : ''}</p>` : `<b>🧑‍🚀 你是船员</b><p>去黄色 ! 的地方做任务。有 ${g.nImp} 个内鬼在船上，看到尸体就报警！</p>`) : '<b>👀 你在旁边看</b>'}</div></div><div class="startbar"><div>${isHost ? `<button class="btn gold big" id="imGo">大家看好了，出发</button>` : '<div class="wait">等房主出发</div>'}</div></div>`;
      } else if (g.ph === 'play') {
        html = `<div class="cv" id="imcv"></div>${inG ? `<div class="ft-pad im-pad"><div class="ft-joy" id="imJoy"><div class="ft-ring"></div><b id="imKnob"></b><small>摇杆走路</small></div><div class="im-btns"><button class="im-b off" id="imUse"><i id="imProg"></i>✋<small>使用</small></button><button class="im-b rep off" id="imRep">📢<small>报警</small></button>${isImp && alive ? `<button class="im-b kill off" id="imKill">🔪<small>杀</small></button>` : ''}</div></div>` : ''}`;
      } else if (g.ph === 'meet') {
        const live = g.ids.filter(id => imAlive(g, id)), done = live.filter(id => g.votes[id]).length, left = Math.max(0, Math.ceil((g.meet.end - rNow()) / 1000));
        html = `<div class="spy"><div class="spy-t big">${g.meet.body ? `📢 ${esc(pname(g.meet.by))} 发现了 ${esc(pname(g.meet.body))} 的尸体！` : `🚨 ${esc(pname(g.meet.by))} 按了紧急按钮`}</div><p class="hint center">讨论一下，然后投票。<b class="hrLeft2" data-end="${g.meet.end}">${left}</b> 秒　${done}/${live.length} 人投了</p>
          <div class="pgrid">${g.ids.filter(id => !g.out[id]).map(id => `<button class="pcell ${imAlive(g, id) ? '' : 'dead'} ${alive && imAlive(g, id) && id !== V.you ? 'can' : ''} ${g.votes[V.you] === id ? 'chosen' : ''}" data-v="${esc(id)}">${avatar(id, 'lg')}<span>${esc(pname(id))}${id === V.you ? '（你）' : ''}</span>${imAlive(g, id) ? (g.votes[id] ? '<i class="vt">投了</i>' : '') : '<i class="vt evil">死了</i>'}${isImp && g.imp.includes(id) ? '<i class="vt evil">内鬼</i>' : ''}</button>`).join('')}</div>
          ${alive ? `<button class="btn ${g.votes[V.you] === 'skip' ? 'gold' : ''}" id="imSkip" style="margin:10px auto;display:block">跳过，不丢人</button>` : '<p class="hint center">你死了，不能投票，也不要讲话哦 🤫</p>'}</div>
          <div class="startbar"><div>${isHost ? `<button class="link" id="imEnd">不等了，直接算票</button>` : '<div class="wait">投票中…</div>'}</div></div>`;
      } else if (g.ph === 'eject') {
        const e = g.eject || {};
        html = `<div class="spy imeject"><div class="ejspace">${e.skip ? `<b>${e.tie ? '平票' : '大家跳过'}，没有人被丢出去</b>` : `<div class="ejp">${avatar(e.id, 'lg')}</div><b>${esc(pname(e.id))} 被丢出太空船</b><span>${e.imp ? '😈 他是内鬼！' : '😇 他不是内鬼…'}</span>`}</div><div class="pgrid">${g.ids.filter(id => g.tally && g.tally[id]).map(id => `<div class="pcell">${avatar(id, 'lg')}<span>${esc(pname(id))}</span><i class="vt">${g.tally[id]} 票</i></div>`).join('')}${g.tally && g.tally.skip ? `<div class="pcell"><span class="av lg">⏭️</span><span>跳过</span><i class="vt">${g.tally.skip} 票</i></div>` : ''}</div></div>`;
      } else {
        const cw = g.winner === 'crew', won = inG && isImp !== cw;
        html = `<div class="spy"><div class="spy-t big">${cw ? '🧑‍🚀 船员赢了' : '😈 内鬼赢了'}</div><p class="hint center">${esc(g.why || '')}</p><div class="pgrid">${g.ids.map(id => `<div class="pcell ${imAlive(g, id) ? '' : 'dead'}">${avatar(id, 'lg')}<span>${esc(pname(id))}</span><i class="vt ${g.imp.includes(id) ? 'evil' : ''}">${g.imp.includes(id) ? '内鬼' : '船员'}</i></div>`).join('')}</div>${inG ? `<p class="hint center">${won ? '你赢了' : '你输了'}</p>` : ''}</div>
          <div class="startbar"><div>${isHost ? `<div class="row2"><button class="btn gold big" id="imAgain">再来一局</button><button class="btn big" id="imLobby">回大厅</button></div>` : '<div class="wait">等房主开下一局</div>'}</div></div>`;
      }
      return {
        html,
        bind() {
          on('imGo', A.go); on('imAgain', lobby.start); on('imLobby', lobby.toLobby); on('imEnd', A.endMeet); on('imSkip', () => { sfx.tap(); A.vote('skip'); });
          if (g.ph === 'meet' && alive) $$('.pcell.can').forEach(el => (el.onclick = () => { sfx.tap(); A.vote(el.dataset.v); }));
          if (g.ph === 'meet') { const tick = () => { const el = $('.hrLeft2'); if (!el) return; el.textContent = Math.max(0, Math.ceil((+el.dataset.end - rNow()) / 1000)); setTimeout(tick, 500); }; tick(); }
          if (g.ph === 'play' || g.ph === 'meet' || g.ph === 'eject') { const s = imSetup(V), cv = $('#imcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
            const joy = $('#imJoy'); if (joy) { const mv = e => { const b = joy.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, 38 / (d || 1)), kn = $('#imKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.me.joy = d > 8 ? { x: (dx / Math.max(d, 38)), y: (dy / Math.max(d, 38)) } : null; };
              joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} joy.classList.add('on'); mv(e); }; joy.onpointermove = e => { if (joy.classList.contains('on')) mv(e); };
              joy.onpointerup = joy.onpointercancel = joy.onlostpointercapture = () => { joy.classList.remove('on'); s.me.joy = null; const kn = $('#imKnob'); if (kn) kn.style.transform = ''; }; }
            const use = $('#imUse'); if (use) { use.onpointerdown = e => { e.preventDefault(); const c = s.can || {}; if (c.task != null) { s.task = c.task; s.prog = 0; s.holding = true; sfx.tap(); } else if (c.em) { A.emergency(); } else fx.toast(isImp ? '内鬼不用真的做任务' : '走到黄色 ! 那边再按'); }; use.onpointerup = use.onpointercancel = use.onpointerleave = () => { s.holding = false; }; }
            on('imRep', () => { const c = s.can || {}; if (c.body) { sfx.boom(); A.report(c.body); } });
            on('imKill', () => { const c = s.can || {}; if (c.victim) A.kill(c.victim); }); }
          if (fx.once(K)) { if (g.ph === 'meet') { sfx.drum(); fx.flash('rgba(255,60,60,.35)'); fx.vib([100, 50, 100]); } if (g.ph === 'eject') g.eject && !g.eject.skip ? sfx.whoosh() : sfx.err(); if (g.ph === 'over') { const won = inG && isImp !== (g.winner === 'crew'); if (won) { sfx.big(); fx.confetti(); } else sfx.lose(); } if (g.ph === 'play' && g.round > 1) sfx.go(); }
          if (g.ph === 'play' && inG && g.dead[V.you] && fx.once('imdie:' + g.t0)) { sfx.die(); fx.vib(300); if (im) im.flash = 0.7; fx.toast('你被杀了！现在是鬼，还可以做任务'); }
        },
      };
    },
  };

  // ═════════ 小工具：投票 / 打字 / 结束按钮（给很多派对游戏共用）═════════
  const kt = {
    // 不重复抽题：记住这个房间用过的题号，全部用完才重来
    fresh(st, key, len, n = 1) {
      st.used = st.used || {}; let u = (st.used[key] || []).filter(i => i < len);
      let pool = [...Array(len).keys()].filter(i => !u.includes(i));
      if (pool.length < n) { u = u.slice(-Math.floor(len / 3)); pool = [...Array(len).keys()].filter(i => !u.includes(i)); }
      const out = shuffle(pool).slice(0, n); st.used[key] = u.concat(out).slice(-len); return out;
    },
    pick: a => a[Math.floor(Math.random() * a.length)],
    norm: s => String(s || '').toLowerCase().replace(/[\s.,!?！？。，、'"“”]/g, ''),
    humans: ids => ids.filter(id => !isBot(id)),
    tally(votes) { const cnt = {}; Object.values(votes).forEach(t => (cnt[t] = (cnt[t] || 0) + 1)); const max = Math.max(0, ...Object.values(cnt)); return { cnt, max, top: Object.keys(cnt).filter(k => cnt[k] === max) }; },
    hideVotes: (votes, pid) => Object.fromEntries(Object.keys(votes || {}).map(k => [k, k === pid ? votes[k] : 'x'])),
    cell: (V, id, o = {}) => `<button class="pcell ${o.can ? 'can' : ''} ${o.on ? 'chosen' : ''} ${o.dead ? 'dead' : ''}" data-v="${esc(id)}">${avatar(id, 'lg')}<span>${esc(pname(id))}${id === V.you ? '（你）' : ''}</span>${o.tag || ''}</button>`,
    grid: (V, ids, f) => `<div class="pgrid">${ids.map(id => kt.cell(V, id, f ? f(id) || {} : {})).join('')}</div>`,
    inp: (id, ph, btn = '交', max = 24) => `<div class="cham-in"><input id="${id}" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(ui['kv_' + id] || '')}" autocomplete="off"><button class="btn gold" id="${id}Go">${btn}</button></div>`,
    bindInp(id, fn) { const el = $('#' + id); if (!el) return; el.oninput = () => (ui['kv_' + id] = el.value); const go = () => { const v = el.value.trim(); if (!v) return fx.toast('先写一点东西'); ui['kv_' + id] = ''; sfx.ok(); el.blur(); fn(v); }; on(id + 'Go', go); el.onkeydown = e => { if (e.key === 'Enter') go(); }; },
    endBar: (pre) => role === 'host' ? `<div class="row2"><button class="btn gold big" id="${pre}Again">再来一局</button><button class="btn big" id="${pre}Lobby">回大厅</button></div>` : '<div class="wait">等房主开下一局</div>',
    hostBtn: (id, txt, wait) => role === 'host' ? `<button class="btn gold big" id="${id}">${txt}</button>` : `<div class="wait">${wait || '等房主'}</div>`,
    bindEnd(pre) { on(pre + 'Again', lobby.start); on(pre + 'Lobby', lobby.toLobby); },
    timer: end => `<b class="ktT" data-end="${end}">${Math.max(0, Math.ceil((end - rNow()) / 1000))}</b>`,
    tick() { const els = $$('.ktT'); if (!els.length) return; els.forEach(el => { const s = Math.max(0, Math.ceil((+el.dataset.end - rNow()) / 1000)); el.textContent = s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s; }); },
    scoreRows: (V, sc) => Object.entries(sc || {}).sort((a, b) => b[1] - a[1]).map(([id, p], i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${p} 分</b></div>`).join(''),
    fxOnce(K, f) { if (fx.once(K)) f(); },
  };
  setInterval(() => kt.tick(), 500);
  // 共用词库（变色龙的 20 个主题，每个 16 个词）
  const KT_WORDS = () => CHAM_TOPICS.flatMap(t => t.w.map(w => ({ w, t: t.t })));

  // ═════════ 别撞词（Just One）═════════
  // 一个人猜词，其他人各写一个提示。写一样的提示会互相抵消。全队合作猜 10 张。
  GAMES.just = {
    icon: '💥', name: '别撞词', sub: '全队写提示，撞到一样的会消失', how: '轮流一个人猜。其他人看到秘密词，各写一个提示词。两个人写一样的话，那两个提示都会消失，所以要猜别人会写什么然后避开。猜的人只看到剩下的提示。全队一起猜 10 张，看拿几分。', tags: ['合作', '猜词', '派对'], color: '#e67e22', min: 3, max: 12, chips: false, fresh: true,
    start(st, ids) {
      const hs = kt.humans(ids), deck = shuffle(KT_WORDS()).slice(0, 13);
      return { ids: hs, deck, card: 0, total: 10, done: 0, score: 0, gi: 0, ph: 'clue', clues: {}, guess: null, ok: null, log: [], t0: rNow() };
    },
    view(st, pid) {
      const g = st.g, gu = g.ids[g.gi % g.ids.length], me2 = pid === gu, w = g.deck[g.card];
      const showC = g.ph !== 'clue';
      return { ...g, word: me2 && g.ph !== 'show' ? null : w, guesser: gu, clues: showC ? (me2 && g.ph === 'guess' ? Object.fromEntries(Object.entries(g.clues).filter(([, c]) => !g.dup.includes(kt.norm(c)))) : g.clues) : Object.fromEntries(Object.keys(g.clues).map(k => [k, k === pid ? g.clues[k] : '✓'])) };
    },
    acts: {
      clue(c) { save(st => { const g = st.g, gu = g.ids[g.gi % g.ids.length]; if (g.ph !== 'clue' || me.id === gu || !g.ids.includes(me.id)) return false; g.clues[me.id] = c.slice(0, 16); if (g.ids.filter(id => id !== gu).every(id => g.clues[id])) justReveal(g); }); },
      force() { save(st => { const g = st.g; if (g.ph !== 'clue' || !Object.keys(g.clues).length) return false; justReveal(g); }); },
      guess(w) { save(st => { const g = st.g, gu = g.ids[g.gi % g.ids.length]; if (g.ph !== 'guess' || me.id !== gu) return false; g.guess = w; g.ok = w === null ? null : kt.norm(w) === kt.norm(g.deck[g.card].w); justScore(g); }); },
      fix() { save(st => { const g = st.g; if (g.ph !== 'show' || g.ok) return false; g.ok = true; g.score += 1; if (g.lost) { g.lost = 0; g.done -= 1; } g.log[g.log.length - 1].ok = true; }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; g.card += 1; g.gi += 1; g.clues = {}; g.guess = null; g.ok = null; g.lost = 0; g.ph = g.done >= g.total ? 'over' : 'clue'; if (g.ph === 'over' && g.ids.length > 1) awardTeam(st, g.ids, Math.max(0, g.score - 4)); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), amG = V.you === g.guesser, K = `just:${g.t0}:${g.card}:${g.ph}`;
      const head = `<div class="spy-t">第 ${Math.min(g.done + 1, g.total)} / ${g.total} 张　得分 ${g.score}</div><p class="hint center">这张是 ${esc(pname(g.guesser))} 猜</p>`;
      const clueList = (showDup) => `<div class="pgrid">${Object.entries(g.clues).map(([id, c]) => { const dup = g.dup && g.dup.includes(kt.norm(c)); return `<div class="pcell ${dup && showDup ? 'dead' : ''}">${avatar(id, 'lg')}<span>${esc(pname(id))}</span><i class="vt clue">${dup && showDup ? '<s>' + esc(c) + '</s> 撞了' : esc(c)}</i></div>`; }).join('')}</div>`;
      let body = head, bar = '';
      if (g.ph === 'clue') {
        const others = g.ids.filter(id => id !== g.guesser), n = others.filter(id => g.clues[id]).length;
        body += amG ? `<div class="bigq">🙈 不要看别人的手机<br><small>大家在帮你写提示（${n}/${others.length}）</small></div>` : `<div class="bigw">${esc(g.word.w)}<small>${esc(g.word.t)}</small></div>${g.clues[V.you] ? `<p class="hint center">你写了「<b>${esc(g.clues[V.you])}</b>」，等其他人（${n}/${others.length}）</p>` : inG ? kt.inp('jClue', '写一个提示词（不能是这个词本身）', '交', 16) : ''}`;
        bar = role === 'host' && n ? `<button class="link" id="jForce">不等了，直接给他看</button>` : `<div class="wait">写好就会自动给 ${esc(pname(g.guesser))} 看</div>`;
      } else if (g.ph === 'guess') {
        body += amG ? `<div class="spy-t">你的提示：</div>${clueList(false)}${Object.keys(g.clues).length ? '' : '<p class="hint center">全部撞了 😂 没有提示</p>'}${kt.inp('jGuess', '你觉得是什么？', '猜')}<button class="link" id="jPass">不知道，跳过</button>` : `<div class="bigw">${esc(g.word.w)}</div>${clueList(true)}<p class="hint center">等 ${esc(pname(g.guesser))} 猜…</p>`;
      } else if (g.ph === 'show') {
        body += `<div class="bigw ${g.ok ? 'ok' : 'no'}">${esc(g.deck[g.card].w)}<small>${g.guess == null ? '跳过了' : `${esc(pname(g.guesser))} 猜「${esc(g.guess)}」`} ${g.ok ? '✅ 对了！' : g.guess == null ? '' : '❌ 不对，多丢一张'}</small></div>${clueList(true)}${!g.ok && g.guess != null && role === 'host' ? '<button class="link" id="jFix">其实意思一样，算对</button>' : ''}`;
        bar = kt.hostBtn('jNext', '下一张', '等房主下一张');
      } else {
        const r = g.score >= 10 ? '完美！你们是心灵感应 🤯' : g.score >= 8 ? '超强默契 🔥' : g.score >= 6 ? '不错哦 👍' : g.score >= 4 ? '还可以，再来' : '你们是不是不熟 😂';
        body = `<div class="spy-t big">🎉 ${g.score} / ${g.total} 分</div><p class="hint center">${r}</p><div class="klist">${g.log.map(l => `<div class="erow"><span class="rk">${l.ok ? '✅' : '❌'}</span><span>${esc(l.w)}</span><b>${esc(pname(l.by))}</b></div>`).join('')}</div>`;
        bar = kt.endBar('j');
      }
      return {
        html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          kt.bindInp('jClue', A.clue); kt.bindInp('jGuess', A.guess); on('jPass', () => A.guess(null)); on('jForce', A.force); on('jNext', A.next); on('jFix', A.fix); kt.bindEnd('j');
          kt.fxOnce(K, () => { if (g.ph === 'guess' && amG) { sfx.drum(); fx.vib(60); } if (g.ph === 'show') g.ok ? (sfx.win(), fx.confetti()) : sfx.lose(); if (g.ph === 'over') g.score >= 6 ? (sfx.big(), fx.confetti()) : sfx.lose(); });
        },
      };
    },
  };
  function justReveal(g) { const c = Object.values(g.clues).map(kt.norm), dup = c.filter((x, i) => c.indexOf(x) !== i); g.dup = [...new Set(dup.concat(c.filter(x => x === kt.norm(g.deck[g.card].w))))]; g.ph = 'guess'; }
  function justScore(g) { g.ph = 'show'; g.done += 1; if (g.ok) g.score += 1; else if (g.guess != null) { g.done += 1; g.lost = 1; } g.log.push({ w: g.deck[g.card].w, by: g.ids[g.gi % g.ids.length], ok: g.ok }); g.done = Math.min(g.done, g.total); }

  // ═════════ 内鬼（Insider）═════════
  // 主持人知道答案，大家问「是 / 不是」问题猜词。里面有一个内鬼也知道答案，偷偷带方向。猜到之后抓内鬼。
  GAMES.insider = {
    icon: '🤫', name: '内鬼', sub: '20 个问题猜词，里面有人偷偷知道答案', how: '一个主持人知道秘密词，大家问「是不是」的问题来猜（面对面讲）。其中一个内鬼也知道答案，要偷偷把大家带去对的方向，又不能太明显。时间内猜到的话，大家投票抓内鬼。抓到 = 大家赢；抓错 = 内鬼赢；时间到还没猜到 = 全部人输。', tags: ['心机', '猜词', '派对'], color: '#8e44ad', min: 4, max: 12, chips: false, fresh: true,
    defaults: { mins: 4 },
    settings(V) { const o = gopt(V, 'insider'); return `<label>几分钟猜</label><div class="seg">${[3, 4, 5, 6].map(m => `<button class="${(o.mins || 4) === m ? 'on' : ''}" data-opt="insider:mins:${m}">${m} 分钟</button>`).join('')}</div>`; },
    start(st, ids) {
      const hs = shuffle(kt.humans(ids)), o = gopt(st, 'insider');
      return { ids: hs, master: hs[0], ins: hs[1], w: kt.pick(KT_WORDS()), ph: 'look', mins: o.mins || 4, votes: {}, t0: rNow() };
    },
    view(st, pid) { const g = st.g, over = g.ph === 'over'; return { ...g, w: over || pid === g.master || pid === g.ins ? g.w : null, ins: over ? g.ins : pid === g.ins ? pid : null, votes: g.ph === 'vote' ? kt.hideVotes(g.votes, pid) : g.votes }; },
    acts: {
      go() { save(st => { const g = st.g; if (g.ph !== 'look') return false; g.ph = 'ask'; g.end = rNow() + g.mins * 60000; }); },
      got(by) { save(st => { const g = st.g; if (g.ph !== 'ask') return false; g.by = by; g.ph = 'vote'; g.votes = {}; }); },
      fail() { save(st => { const g = st.g; if (g.ph !== 'ask') return false; g.ph = 'over'; g.res = 'fail'; stampRes(st, {}); }); },
      vote(t) { save(st => { const g = st.g; if (g.ph !== 'vote' || t === me.id || !g.ids.includes(me.id)) return false; g.votes[me.id] = t; if (g.ids.every(id => g.votes[id])) insTally(st); }); },
      force() { save(st => { if (st.g.ph !== 'vote' || !Object.keys(st.g.votes).length) return false; insTally(st); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), amM = V.you === g.master, amI = g.ins === V.you, K = `ins:${g.t0}:${g.ph}`;
      if (fx.once('ins:i:' + g.t0)) ui.insShow = false;
      const card = inG ? `<div class="rolecard ${ui.insShow ? 'show ' + (amI ? 'evil' : 'good') : ''}" id="insCard">${ui.insShow ? (amM ? `<span>你是主持人 🎤 答案是</span><b>${esc(g.w.w)}</b><p>大家问你问题，你只能答「是」「不是」「不知道」。有人猜中就按下面的按钮。</p>` : amI ? `<span>你是内鬼 🤫 答案是</span><b>${esc(g.w.w)}</b><p>偷偷带大家去对的方向，不要被发现！</p>` : `<span>你是平民</span><b>❓</b><p>问主持人「是不是」的问题，把词猜出来。小心有内鬼。</p>`) : `<b>看你的身份</b><span>按一下看，再按一下盖起来</span>`}</div>` : '';
      let body = '', bar = '';
      if (g.ph === 'look') { body = `<div class="spy-t">🎤 主持人：${esc(pname(g.master))}</div>${card}`; bar = kt.hostBtn('iGo', '开始计时', '等房主开始'); }
      else if (g.ph === 'ask') {
        body = `<div class="spy-t">⏱ ${kt.timer(g.end)}</div><p class="hint center">问 ${esc(pname(g.master))}「是不是…？」</p>${card}${amM ? `<div class="spy-t">谁猜中了？</div>${kt.grid(V, g.ids.filter(id => id !== g.master), () => ({ can: true }))}<button class="link" id="iFail">时间到，没人猜到</button>` : ''}`;
        bar = '<div class="wait">猜中了，主持人会按</div>';
      } else if (g.ph === 'vote') {
        const n = g.ids.filter(id => g.votes[id]).length;
        body = `<div class="spy-t">✅ ${esc(pname(g.by))} 猜中了「${esc(g.w ? g.w.w : '？')}」</div><div class="spy-t">现在：谁是内鬼？</div>${kt.grid(V, g.ids, id => ({ can: inG && id !== V.you, on: g.votes[V.you] === id, tag: (g.votes[id] ? '<i class="vt">投了</i>' : '') + (id === g.master ? '<i class="vt">主持</i>' : '') }))}<p class="hint center">${n}/${g.ids.length} 投了</p>`;
        bar = role === 'host' && n ? '<button class="link" id="iForce">不等了，直接算票</button>' : '<div class="wait">投票中</div>';
      } else {
        const r = g.res, txt = r === 'fail' ? '⏰ 时间到，全部人输' : r === 'caught' ? '🎉 抓到内鬼，大家赢' : '🤫 抓错了，内鬼赢';
        body = `<div class="spy-t big">${txt}</div><p class="hint center">答案是「<b>${esc(g.w.w)}</b>」　内鬼是 <b>${esc(pname(g.ins))}</b></p>${kt.grid(V, g.ids, id => ({ tag: (id === g.ins ? '<i class="vt evil">内鬼</i>' : '') + (id === g.master ? '<i class="vt">主持</i>' : '') + (g.tally && g.tally[id] ? `<i class="vt">${g.tally[id]} 票</i>` : '') }))}`;
        bar = kt.endBar('i');
      }
      return {
        html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          on('insCard', () => { ui.insShow = !ui.insShow; sfx.flip(); render(true); });
          on('iGo', A.go); on('iFail', A.fail); on('iForce', A.force); kt.bindEnd('i');
          if (g.ph === 'ask' && amM) $$('.pcell.can').forEach(el => (el.onclick = () => { sfx.win(); A.got(el.dataset.v); }));
          if (g.ph === 'vote') $$('.pcell.can').forEach(el => (el.onclick = () => { sfx.tap(); A.vote(el.dataset.v); }));
          if (g.ph === 'ask' && amM && rNow() > g.end && fx.once('insto:' + g.t0)) A.fail();
          kt.fxOnce(K, () => { if (g.ph === 'ask') sfx.go(); if (g.ph === 'vote') sfx.drum(); if (g.ph === 'over') g.res === 'caught' ? (sfx.big(), fx.confetti()) : sfx.lose(); });
        },
      };
    },
  };
  function insTally(st) { const g = st.g, t = kt.tally(g.votes); g.tally = t.cnt; g.ph = 'over'; g.res = t.top.length === 1 && t.top[0] === g.ins ? 'caught' : 'miss'; if (g.ids.length > 1) awardTeam(st, g.res === 'caught' ? g.ids.filter(id => id !== g.ins) : [g.ins]); }

  // ═════════ 我是谁（顶在头上那种）═════════
  GAMES.whoami = {
    icon: '🤔', name: '我是谁', sub: '大家看得到你的词，只有你看不到', how: '每个人有一个词，别人都看得到，只有你自己看不到。轮流问大家「我是不是…？」，大家只能答是或不是（面对面讲）。觉得知道了就在手机打答案。越快猜到名次越高。', tags: ['猜词', '派对'], color: '#16a085', min: 2, max: 12, chips: false, fresh: true,
    start(st, ids) { const hs = kt.humans(ids), ws = shuffle(KT_WORDS()); return { ids: hs, w: Object.fromEntries(hs.map((id, i) => [id, ws[i]])), got: {}, tries: {}, ph: 'play', t0: rNow(), order: shuffle(hs) }; },
    view(st, pid) { const g = st.g; return { ...g, w: g.ph === 'over' ? g.w : Object.fromEntries(Object.entries(g.w).map(([k, v]) => [k, k === pid && !g.got[k] ? { w: '？', t: v.t } : v])) }; },
    acts: {
      guess(x) { save(st => { const g = st.g; if (g.ph !== 'play' || g.got[me.id] || !g.w[me.id]) return false; g.tries[me.id] = (g.tries[me.id] || 0) + 1; if (kt.norm(x) === kt.norm(g.w[me.id].w)) { g.got[me.id] = Object.keys(g.got).length + 1; if (g.ids.every(id => g.got[id])) whoEnd(st); } else { g.last = { id: me.id, x }; } }); },
      ok(id) { save(st => { const g = st.g; if (g.ph !== 'play' || g.got[id]) return false; g.got[id] = Object.keys(g.got).length + 1; if (g.ids.every(i => g.got[i])) whoEnd(st); }); },
      end() { save(st => { if (st.g.ph !== 'play') return false; whoEnd(st); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), mine = g.got[V.you], K = `who:${g.t0}:${g.ph}:${Object.keys(g.got).length}`;
      let body = '', bar = '';
      if (g.ph === 'play') {
        body = `<div class="spy-t">${mine ? `🎉 你猜到了！第 ${mine} 名` : '你的词大家都看得到 👀'}</div>${inG && !mine ? `<div class="bigw">？<small>提示：是「${esc(g.w[V.you].t)}」类</small></div>${kt.inp('wGuess', '我是…？', '猜')}${g.last && g.last.id === V.you ? `<p class="hint center">「${esc(g.last.x)}」不对，再问问看</p>` : ''}` : ''}
          <div class="pgrid">${g.order.map(id => `<div class="pcell ${g.got[id] ? 'done' : ''}">${avatar(id, 'lg')}<span>${esc(pname(id))}${id === V.you ? '（你）' : ''}</span><i class="vt clue">${id === V.you && !g.got[id] ? '？？？' : esc(g.w[id].w)}</i>${g.got[id] ? `<i class="vt">第 ${g.got[id]} 名</i>` : id !== V.you && role === 'host' ? `<i class="vt can2" data-ok="${esc(id)}">算他对</i>` : ''}</div>`).join('')}</div>`;
        bar = role === 'host' ? '<button class="link" id="wEnd">结束这局</button>' : '<div class="wait">问大家：我是不是…？</div>';
      } else {
        body = `<div class="spy-t big">🏁 结束</div><div class="klist">${g.ids.slice().sort((a, b) => (g.got[a] || 99) - (g.got[b] || 99)).map(id => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${g.got[id] || '–'}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${esc(g.w[id].w)}</b></div>`).join('')}</div>`;
        bar = kt.endBar('w');
      }
      return {
        html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() { kt.bindInp('wGuess', A.guess); on('wEnd', A.end); kt.bindEnd('w'); $$('[data-ok]').forEach(el => (el.onclick = () => A.ok(el.dataset.ok))); kt.fxOnce(K, () => { if (g.ph === 'over') sfx.big(); else if (Object.keys(g.got).length) sfx.win(); if (mine && fx.once('whome:' + g.t0)) fx.confetti(); }); },
      };
    },
  };
  function whoEnd(st) { const g = st.g; g.ph = 'over'; const rk = g.ids.filter(id => g.got[id]).sort((a, b) => g.got[a] - g.got[b]); if (rk.length) award(st, rk); else stampRes(st, {}); }

  // ═════════ 间谍在哪里（Spyfall）═════════
  const SPYF = [['医院', '医生,护士,病人,访客,清洁工,药剂师'], ['飞机', '机长,空姐,乘客,小孩,保安,厨师'], ['学校', '老师,学生,校长,保安,食堂阿姨,家长'], ['夜市', '小贩,顾客,保安,网红,小偷,情侣'], ['婚宴', '新娘,新郎,司仪,伴娘,亲戚,侍应'], ['电影院', '观众,售票员,情侣,清洁工,小孩,保安'], ['健身房', '教练,会员,前台,大只佬,新手,清洁工'], ['银行', '经理,柜员,保安,顾客,抢劫犯,清洁工'], ['海边', '救生员,游客,小贩,渔夫,小孩,冲浪的'], ['警察局', '警察,犯人,律师,报案的人,队长,记者'], ['KTV', '麦霸,服务生,醉鬼,生日的人,收银员,害羞的人'], ['巴刹', '鱼贩,菜贩,阿姨,猪肉佬,小孩,收钱的'], ['公司年会', '老板,HR,新人,司仪,得奖的,喝醉的'], ['理发店', '理发师,顾客,学徒,老板,等的人,洗头的'], ['机场', '海关,旅客,机师,行李员,保安,接机的'], ['游轮', '船长,厨师,游客,歌手,服务生,赌客'], ['动物园', '饲养员,游客,小孩,兽医,卖票的,猴子'], ['太空站', '宇航员,科学家,工程师,外星人,指挥官,医生'], ['餐厅厨房', '主厨,洗碗工,服务生,老板,送货员,试菜的'], ['火车', '司机,检票员,乘客,小贩,睡觉的,学生'], ['寺庙', '和尚,香客,游客,算命的,卖香的,小孩'], ['马拉松', '跑手,裁判,观众,医护,赞助商,摄影师'], ['购物中心', '保安,导购,顾客,停车的,小孩,清洁工'], ['游乐园', '工作人员,游客,小丑,小孩,情侣,卖气球的']].map(([n, r]) => ({ n, r: r.split(',') }));
  GAMES.spyf = {
    icon: '📍', name: '间谍在哪里', sub: '大家在同一个地方，间谍不知道是哪里', how: '大家拿到同一个地点和自己的身份，只有间谍不知道在哪里。轮流互相问问题（面对面讲），回答要证明你知道地点，又不能讲太明显。觉得谁是间谍就投票；间谍觉得知道地点了可以直接猜，猜中就赢。', tags: ['心机', '猜词', '派对'], color: '#2c3e50', min: 3, max: 12, chips: false, fresh: true,
    defaults: { mins: 6 },
    settings(V) { const o = gopt(V, 'spyf'); return `<label>几分钟</label><div class="seg">${[4, 6, 8].map(m => `<button class="${(o.mins || 6) === m ? 'on' : ''}" data-opt="spyf:mins:${m}">${m} 分钟</button>`).join('')}</div>`; },
    start(st, ids) { const hs = kt.humans(ids), li = kt.fresh(st, 'spyf', SPYF.length)[0], spy = kt.pick(hs), rs = shuffle(SPYF[li].r.slice()); return { ids: hs, li, spy, roles: Object.fromEntries(hs.map((id, i) => [id, rs[i % rs.length]])), ph: 'look', mins: gopt(st, 'spyf').mins || 6, votes: {}, t0: rNow(), first: kt.pick(hs) }; },
    view(st, pid) { const g = st.g, over = g.ph === 'over'; return { ...g, li: over || pid !== g.spy ? g.li : -1, spy: over ? g.spy : pid === g.spy ? pid : null, roles: over ? g.roles : { [pid]: g.roles[pid] }, votes: g.ph === 'vote' ? kt.hideVotes(g.votes, pid) : g.votes }; },
    acts: {
      go() { save(st => { const g = st.g; if (g.ph !== 'look') return false; g.ph = 'talk'; g.end = rNow() + g.mins * 60000; }); },
      toVote() { save(st => { const g = st.g; if (g.ph !== 'talk') return false; g.ph = 'vote'; g.votes = {}; }); },
      vote(t) { save(st => { const g = st.g; if (g.ph !== 'vote' || t === me.id || !g.ids.includes(me.id)) return false; g.votes[me.id] = t; if (g.ids.every(id => g.votes[id])) spyfTally(st); }); },
      force() { save(st => { if (st.g.ph !== 'vote' || !Object.keys(st.g.votes).length) return false; spyfTally(st); }); },
      spyGo() { save(st => { const g = st.g; if (g.spy !== me.id || (g.ph !== 'talk' && g.ph !== 'vote')) return false; g.ph = 'guess'; g.self = 1; }); },
      guess(i) { save(st => { const g = st.g; if (g.ph !== 'guess' || g.spy !== me.id) return false; g.guess = i; spyfEnd(st, i === g.li ? 'spy' : 'crew'); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), amS = g.spy === V.you, K = `spyf:${g.t0}:${g.ph}`;
      if (fx.once('spyf:i:' + g.t0)) ui.sfShow = false;
      const card = inG ? `<div class="rolecard ${ui.sfShow ? 'show ' + (amS ? 'evil' : 'good') : ''}" id="sfCard">${ui.sfShow ? (amS ? `<span>你是</span><b>🕵️ 间谍</b><p>你不知道地点。听大家讲，装成你知道。猜到了可以直接按「我知道在哪里」。</p>` : `<span>地点</span><b>📍 ${esc(SPYF[g.li].n)}</b><p>你的身份：${esc(g.roles[V.you])}</p>`) : `<b>看你的身份</b><span>按一下看，再按一下盖起来</span>`}</div>` : '';
      const locs = click => `<div class="cham-grid">${SPYF.map((l, i) => `<button class="cg ${click ? 'can' : ''} ${g.ph === 'over' && i === g.li ? 'sec' : ''} ${g.ph === 'over' && g.guess === i ? 'gs' : ''}" data-cg="${i}">${esc(l.n)}</button>`).join('')}</div>`;
      let body = '', bar = '';
      if (g.ph === 'look') { body = `${card}<p class="hint center">可能的地点（${SPYF.length} 个）</p>${locs()}`; bar = kt.hostBtn('sfGo', '开始计时', '等房主开始'); }
      else if (g.ph === 'talk') { body = `<div class="spy-t">⏱ ${kt.timer(g.end)}</div><p class="hint center">${esc(pname(g.first))} 先问一个人问题，被问的人回答后再问下一个</p>${card}${amS ? '<button class="btn" id="sfSpy" style="display:block;margin:10px auto">🕵️ 我知道在哪里了！</button>' : ''}${locs()}`; bar = kt.hostBtn('sfVote', '开始投票抓间谍', '时间到或房主开投票'); }
      else if (g.ph === 'vote') { const n = g.ids.filter(id => g.votes[id]).length; body = `<div class="spy-t">谁是间谍？</div>${kt.grid(V, g.ids, id => ({ can: inG && id !== V.you, on: g.votes[V.you] === id, tag: g.votes[id] ? '<i class="vt">投了</i>' : '' }))}<p class="hint center">${n}/${g.ids.length} 投了</p>${amS ? '<button class="btn" id="sfSpy" style="display:block;margin:10px auto">🕵️ 我知道在哪里了！</button>' : ''}`; bar = role === 'host' && n ? '<button class="link" id="sfForce">不等了，直接算票</button>' : '<div class="wait">投票中</div>'; }
      else if (g.ph === 'guess') { body = `<div class="spy-t">${g.self ? '🕵️ 间谍要猜地点了！' : `抓到了！${esc(pname(g.spy || ''))} 是间谍`}</div><p class="hint center">${amS ? '点你觉得的地点' : '猜中就是间谍赢'}</p>${locs(amS)}`; bar = '<div class="wait">等间谍猜</div>'; }
      else { const sw = g.win === 'spy'; body = `<div class="spy-t big">${sw ? '🕵️ 间谍赢了' : '🎉 大家赢了'}</div><p class="hint center">地点是「<b>${esc(SPYF[g.li].n)}</b>」，间谍是 <b>${esc(pname(g.spy))}</b>${g.guess != null ? `，他猜「${esc(SPYF[g.guess].n)}」` : ''}</p>${kt.grid(V, g.ids, id => ({ tag: `<i class="vt ${id === g.spy ? 'evil' : ''}">${id === g.spy ? '间谍' : esc(g.roles[id])}</i>` + (g.tally && g.tally[id] ? `<i class="vt">${g.tally[id]} 票</i>` : '') }))}`; bar = kt.endBar('sf'); }
      return {
        html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          on('sfCard', () => { ui.sfShow = !ui.sfShow; sfx.flip(); render(true); });
          on('sfGo', A.go); on('sfVote', A.toVote); on('sfForce', A.force); on('sfSpy', A.spyGo); kt.bindEnd('sf');
          if (g.ph === 'vote') $$('.pcell.can').forEach(el => (el.onclick = () => { sfx.tap(); A.vote(el.dataset.v); }));
          if (g.ph === 'guess' && amS) $$('.cg.can').forEach(el => (el.onclick = () => A.guess(+el.dataset.cg)));
          if (g.ph === 'talk' && role === 'host' && rNow() > g.end && fx.once('sfto:' + g.t0)) A.toVote();
          kt.fxOnce(K, () => { if (g.ph === 'talk') sfx.go(); if (g.ph === 'vote' || g.ph === 'guess') sfx.drum(); if (g.ph === 'over') { const w = inG && (amS === (g.win === 'spy')); w ? (sfx.big(), fx.confetti()) : sfx.lose(); } });
        },
      };
    },
  };
  function spyfTally(st) { const g = st.g, t = kt.tally(g.votes); g.tally = t.cnt; if (t.top.length === 1 && t.top[0] === g.spy) g.ph = 'guess'; else spyfEnd(st, 'spy'); }
  function spyfEnd(st, w) { const g = st.g; g.ph = 'over'; g.win = w; if (g.ids.length > 1) awardTeam(st, w === 'spy' ? [g.spy] : g.ids.filter(id => id !== g.spy)); }

  // ═════════ 谁最可能 ═════════
  const LIKELY = '迟到最多,最先结婚,最会花钱,最怕老婆/老公,半夜还在吃宵夜,中万字票,当网红,被骗钱,在 KTV 抢麦,喝醉了打电话给前任,第一个睡着,买东西不看价钱,去旅行忘记带护照,变成老板,养十只猫,最会讲大话,哭着看完电影,在群组潜水不讲话,一天刷抖音 8 个钟,把公司的东西带回家,最会讨价还价,去健身房只拍照,吃榴莲吃到吐,忘记朋友生日,被老板骂哭,半夜两点还在回工作信息,第一个退休,搬去国外住,做直播带货,买了跑车,参加选美,被警察拦下来,忘记关煤气,在婚礼上致辞哭,打麻将输最多,做菜把厨房烧掉,一个人去旅行,被狗追,跟陌生人聊一整晚,买比特币,当上议员,在 IG 发最多自拍,开会时睡着,去算命,迷路最多次,点外卖最多,周末都在睡觉,先生小孩,唱歌最难听,跳舞最好看,最怕鬼'.split(',');
  const WYR = '永远不能吃榴莲 / 永远不能吃辣,有钱但没朋友 / 有朋友但没钱,会飞 / 会隐身,回到过去 / 去到未来,每天塞车两小时 / 每天加班两小时,住在槟城 / 住在吉隆坡,只能吃椰浆饭 / 只能吃炒粿条,不能用手机一个月 / 不能洗澡一个礼拜,老板是你的前任 / 同事是你的前任,知道自己什么时候死 / 知道自己怎么死,永远 25 岁 / 永远很有钱,不能讲话一天 / 讲什么都要唱出来,住海边 / 住山上,猫 / 狗,早上 5 点起床 / 晚上 3 点才睡,中 100 万但要搬去北极 / 留在马来西亚月薪 5000,所有人听到你心里想什么 / 你听到所有人心里想什么,一辈子没有冷气 / 一辈子没有 Wi-Fi,只能穿拖鞋 / 只能穿高跟鞋,去 Mamak / 去 Starbucks,吃一碗蟑螂炒饭得 1 万 / 不吃,跟偶像吃饭 / 拿 RM5000,不能用 WhatsApp / 不能用抖音,每次笑都放屁 / 每次放屁都笑,做一年总理 / 做一年网红,打麻将 / 打羽球,只能看恐怖片 / 只能看爱情片,当猫 / 当狗,夏天 / 下雨天,讲真话一天 / 讲假话一天,忘记所有人名字 / 忘记所有人生日,住在没有窗的房 / 住在没有门的房,做老板 / 做打工仔,吃榴莲配啤酒 / 喝牛奶配榴莲,回到 10 岁 / 直接到 60 岁'.split(',').map(x => x.split(' / '));
  const TRUTH = '你最近一次哭是为什么？,你手机里最尴尬的照片是什么？,你暗恋过这里的人吗？,你做过最丢脸的事？,你骗过父母最大的谎是什么？,你最讨厌的同事/同学是谁（不讲名字，形容）？,你最后一次说谎是什么时候？,你钱包里现在有多少钱？,你最怕什么？,你做过最疯狂的事？,你第一次约会去哪里？,你最想删掉的一条讯息是什么？,你有没有偷看过别人手机？,你曾经因为什么被骂得最惨？,如果可以换一个人生活一天，你选谁？,你在洗澡时会唱什么歌？,你最后悔的一件事？,你最奇怪的习惯是什么？,你一个月花最多钱在什么？,你有没有假装生病不去上班/上课？,你觉得这里谁最会讲大话？,你最想跟这里谁去旅行？,你的手机解锁密码有没有意义？,你最近一次放屁是在哪里？,你有没有在别人背后讲过这里的人？'.split(',');
  const DARE = '用最搞笑的声音读出你最后一条讯息,学一种动物叫 10 秒,做 10 个深蹲,给左边的人按摩肩膀 30 秒,用屁股写自己的名字,表演你老板生气的样子,唱一首儿歌,让右边的人帮你拍一张丑照,讲一个冷笑话（没人笑就再讲一个）,用三种语言说「我爱你」,模仿这里其中一个人，大家猜是谁,闭眼睛让人喂你吃一样东西,发一个 emoji 给你最后聊天的人（不解释）,单脚站 30 秒,用歌剧的方式讲你今天做了什么,做一个最丑的鬼脸拍照,学猫咪撒娇对其中一个人,背对大家跳 15 秒舞,讲一段绕口令,用手机最大声播你最近听的歌,大笑 20 秒不能停,学 Mamak 老板点单,扮演新闻主播报告现在的情况,倒着讲你的全名,赞美每个人一句'.split(',');
  const QUIP = '老板最怕听到的一句话,马来西亚最没用的发明,如果榴莲会讲话，它会讲,外星人来马来西亚第一个去的地方,最不适合在婚礼讲的话,新的国定假日应该叫,Mamak 新菜单的名字,你的人生电影名字,最烂的约会地点,如果猫统治世界，第一条法律是,最不该发在公司群组的讯息,塞车的时候最好做的事,最没用的超能力,你的手机最怕你搜索,如果钱会讲话，它会对你讲,下一个 TikTok 爆红挑战,医生最不该讲的话,给 10 年后的自己一句话,开斋节最想收到的礼物,最烂的店名,不应该放进 Nasi Lemak 的东西,如果 Grab 司机是超级英雄，他的名字是,老妈最常讲的一句话,最尴尬的手机铃声,最不适合用在求婚的东西,年终花红最没用的礼物,KTV 最不该唱的歌,如果蚊子会道歉，它会讲,最奇怪的冰淇淋口味,面试时最不该讲的话'.split(',');
  function kvRound(st, list, key) { const g = st.g; g.qi = g.q.shift(); g.votes = {}; g.ph = 'ask'; g.round += 1; }
  // 谁最可能
  GAMES.likely = {
    icon: '👉', name: '谁最可能', sub: '大家投票，谁最可能做这件事', how: '每题问「这里谁最可能…？」，大家偷偷投一个人，然后一起揭晓。投中最多人那个的人拿 1 分（你跟大家想一样）。被投最多的人拿到这题的称号 😂', tags: ['派对'], color: '#e84393', min: 3, max: 12, chips: false, fresh: true,
    start(st, ids) { const q = kt.fresh(st, 'likely', LIKELY.length, 10); return { ids, q, qi: q.shift(), round: 1, total: 10, votes: {}, ph: 'ask', score: {}, titles: {}, t0: rNow() }; },
    view(st, pid) { const g = st.g; return { ...g, votes: g.ph === 'ask' ? kt.hideVotes(g.votes, pid) : g.votes }; },
    acts: {
      vote(t) { save(st => { const g = st.g; if (g.ph !== 'ask' || !g.ids.includes(me.id)) return false; g.votes[me.id] = t; g.ids.filter(id => isBot(id) && !g.votes[id]).forEach(id => (g.votes[id] = kt.pick(g.ids))); if (g.ids.every(id => g.votes[id])) likeShow(g); }); },
      force() { save(st => { if (st.g.ph !== 'ask' || !Object.keys(st.g.votes).length) return false; likeShow(st.g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.round >= g.total || !g.q.length) { g.ph = 'over'; const rk = Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a]); if (rk.length) award(st, rk); return; } kvRound(st); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), K = `lk:${g.t0}:${g.round}:${g.ph}`;
      let body = '', bar = '';
      if (g.ph === 'ask') { const n = g.ids.filter(id => g.votes[id]).length; body = `<div class="spy-t">第 ${g.round}/${g.total} 题</div><div class="bigq">这里谁最可能…<br><b>${esc(LIKELY[g.qi])}</b>？</div>${kt.grid(V, g.ids, id => ({ can: inG, on: g.votes[V.you] === id, tag: g.votes[id] ? '<i class="vt">投了</i>' : '' }))}<p class="hint center">${n}/${g.ids.length} 投了（可以投自己）</p>`; bar = role === 'host' && n ? '<button class="link" id="lkForce">不等了，揭晓</button>' : '<div class="wait">投好会自动揭晓</div>'; }
      else if (g.ph === 'show') { body = `<div class="bigq">最可能 <b>${esc(LIKELY[g.qi])}</b> 的是…</div><div class="spy-t big">${g.win.map(id => esc(pname(id))).join('、')} 🏆</div>${kt.grid(V, g.ids.slice().sort((a, b) => (g.tally[b] || 0) - (g.tally[a] || 0)), id => ({ tag: `<i class="vt">${g.tally[id] || 0} 票</i>` + Object.entries(g.votes).filter(([, t]) => t === id).map(([v]) => avatar(v, 'xs')).join('') }))}<div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.hostBtn('lkNext', g.round >= g.total ? '看总分' : '下一题'); }
      else { body = `<div class="spy-t big">🏁 谁最懂大家</div><div class="klist">${kt.scoreRows(V, g.score)}</div><div class="spy-t">称号</div><div class="klist">${Object.entries(g.titles).map(([id, t]) => `<div class="erow">${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${t.slice(0, 3).map(esc).join('、')}</b></div>`).join('')}</div>`; bar = kt.endBar('lk'); }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { if (g.ph === 'ask' && inG) $$('.pcell.can').forEach(el => (el.onclick = () => { sfx.tap(); A.vote(el.dataset.v); })); on('lkForce', A.force); on('lkNext', A.next); kt.bindEnd('lk'); kt.fxOnce(K, () => { if (g.ph === 'show') { sfx.drum(); setTimeout(() => sfx.big(), 400); } if (g.ph === 'over') { sfx.big(); fx.confetti(); } }); } };
    },
  };
  function likeShow(g) { const t = kt.tally(g.votes); g.tally = t.cnt; g.win = t.top; g.ph = 'show'; Object.entries(g.votes).forEach(([v, x]) => { if (t.top.includes(x)) g.score[v] = (g.score[v] || 0) + 1; else g.score[v] = g.score[v] || 0; }); t.top.forEach(id => (g.titles[id] = [...(g.titles[id] || []), LIKELY[g.qi]])); }

  // ═════════ 二选一 ═════════
  GAMES.wyr = {
    icon: '⚖️', name: '二选一', sub: '你会选哪个？跟大部分人一样就拿分', how: '每题两个选择，大家偷偷选。揭晓之后，选了多数那边的人拿 1 分；如果你是唯一一个选另一边的，要解释为什么 😂 超级管理可以按「✍️ 这题我来出」自己出题。', tags: ['派对'], color: '#0984e3', min: 2, max: 12, chips: false, fresh: true,
    defaults: { n: 10 },
    settings(V) { const o = gopt(V, 'wyr'); return `<label>几题</label><div class="seg">${[5, 10, 15, 20].map(n => `<button class="${(o.n || 10) === n ? 'on' : ''}" data-opt="wyr:n:${n}">${n} 题</button>`).join('')}</div><p class="hint">题目不会跟之前玩过的重复。超级管理玩的时候每一题都可以按「✍️ 这题我来出」换成自己的题。</p>`; },
    start(st, ids) { const n = +gopt(st, 'wyr').n || 10, q = kt.fresh(st, 'wyr', WYR.length, n); return { ids, q, qi: q.shift(), round: 1, total: n, votes: {}, ph: 'ask', score: {}, t0: rNow() }; },
    view(st, pid) { const g = st.g; return { ...g, votes: g.ph === 'ask' ? kt.hideVotes(g.votes, pid) : g.votes }; },
    acts: {
      vote(t) { save(st => { const g = st.g; if (g.ph !== 'ask' || !g.ids.includes(me.id)) return false; g.votes[me.id] = t; g.ids.filter(id => isBot(id) && !g.votes[id]).forEach(id => (g.votes[id] = Math.random() < 0.5 ? 'a' : 'b')); if (g.ids.every(id => g.votes[id])) wyrShow(g); }); },
      force() { save(st => { if (st.g.ph !== 'ask' || !Object.keys(st.g.votes).length) return false; wyrShow(st.g); }); },
      async mine() { // ✍️ 这题我来出（只有超级管理）
        if (!admin.ok && !(await adminPw())) return;
        const t = (prompt('✍️ 打你的两个选择，中间用 / 隔开\n例子：吃榴莲 / 吃臭豆腐') || '').trim(); if (!t) return;
        const [a, b] = t.split(/\s*[\/／|]\s*|\s+还是\s+|\s+or\s+/i).map(x => x.trim()).filter(Boolean);
        if (!a || !b) { fx.toast('要两个选择，中间放 /'); return; }
        save(st => { const g = st.g; if (g.ph === 'over') return false; g.nq = { a: a.slice(0, 60), b: b.slice(0, 60), by: me.id }; }); sfx.ok(); fx.toast('✍️ 收到，下一题就是你出的');
      },
      skip() { save(st => { const g = st.g; if (g.ph !== 'ask') return false; g.cq = null; g.votes = {}; g.qi = kt.fresh(st, 'wyr', WYR.length)[0]; }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; g.cq = null; if (g.nq) { g.cq = g.nq; g.nq = null; g.votes = {}; g.ph = 'ask'; g.round += 1; g.total = Math.max(g.total, g.round); return; } if (g.round >= g.total || !g.q.length) { g.ph = 'over'; const rk = Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a]); if (rk.length) award(st, rk); return; } kvRound(st); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), Q = g.cq ? [g.cq.a, g.cq.b] : WYR[g.qi], K = `wy:${g.t0}:${g.round}:${g.ph}`, my = g.votes[V.you];
      let body = '', bar = '';
      if (g.ph === 'ask' || g.ph === 'show') {
        const sh = g.ph === 'show', ca = sh ? g.ids.filter(id => g.votes[id] === 'a') : [], cb = sh ? g.ids.filter(id => g.votes[id] === 'b') : [], tot = Math.max(1, ca.length + cb.length);
        const opt = (k, txt, who) => `<button class="wyr ${k} ${my === k ? 'on' : ''} ${sh && g.maj && g.maj !== k ? 'lose' : ''}" data-w="${k}"><b>${esc(txt)}</b>${sh ? `<i style="--p:${who.length / tot}"></i><span>${Math.round((who.length / tot) * 100)}%　${who.map(id => avatar(id, 'xs')).join('')}</span>` : ''}</button>`;
        body = `<div class="spy-t">第 ${g.round}/${g.total} 题：你会选…</div>${opt('a', Q[0], ca)}<div class="wyr-or">还是</div>${opt('b', Q[1], cb)}${sh ? (g.solo ? `<p class="hint center">😂 只有 <b>${esc(pname(g.solo))}</b> 选那边，请解释！</p>` : '') + (admin.ok ? `<div class="row center" style="justify-content:center"><button class="pill" id="wyMine">✍️ ${g.nq ? '改下一题' : '下一题我来出'}</button></div>` : '') : `<p class="hint center">${g.ids.filter(id => g.votes[id]).length}/${g.ids.length} 选了</p>${admin.ok || role === 'host' ? `<div class="row center" style="gap:8px;justify-content:center">${admin.ok ? `<button class="pill" id="wyMine">✍️ ${g.nq ? '改下一题' : '下一题我来出'}</button>` : ''}${role === 'host' ? '<button class="pill" id="wySkip">⏭ 换一题</button>' : ''}</div>` : ''}`}`;
        bar = sh ? kt.hostBtn('wyNext', g.round >= g.total && !g.nq ? '看总分' : '下一题') : role === 'host' && Object.keys(g.votes).length ? '<button class="link" id="wyForce">不等了，揭晓</button>' : '<div class="wait">选好会自动揭晓</div>';
      } else { body = `<div class="spy-t big">🏁 跟大家最合拍的人</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.endBar('wy'); }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { if (g.ph === 'ask' && inG) $$('.wyr').forEach(el => (el.onclick = () => { sfx.tap(); A.vote(el.dataset.w); })); on('wyForce', A.force); on('wyNext', A.next); on('wyMine', A.mine); on('wySkip', A.skip); kt.bindEnd('wy'); kt.fxOnce(K, () => { if (g.ph === 'show') sfx.drum(); if (g.ph === 'over') { sfx.big(); fx.confetti(); } }); } };
    },
  };
  function wyrShow(g) { const a = Object.values(g.votes).filter(v => v === 'a').length, b = Object.values(g.votes).filter(v => v === 'b').length; g.maj = a === b ? null : a > b ? 'a' : 'b'; g.ph = 'show'; Object.entries(g.votes).forEach(([id, v]) => (g.score[id] = (g.score[id] || 0) + (g.maj === null || v === g.maj ? 1 : 0))); const mn = a === 1 && b > 1 ? 'a' : b === 1 && a > 1 ? 'b' : null; g.solo = mn ? Object.keys(g.votes).find(id => g.votes[id] === mn) : null; }

  // ═════════ 真心话大冒险 ═════════
  GAMES.tod = {
    icon: '🍾', name: '真心话大冒险', sub: '转瓶子，选真心话还是大冒险', how: '房主转瓶子，转到谁谁就要选「真心话」或「大冒险」，手机会出题目。不想做的可以喝一杯 / 跳过（大家决定惩罚）。', tags: ['派对'], color: '#d63031', min: 2, max: 12, chips: false, fresh: true,
    start(st, ids) { return { ids: kt.humans(ids).length >= 2 ? kt.humans(ids) : ids, ph: 'spin', who: null, kind: null, q: null, n: 0, t0: rNow(), cnt: {} }; },
    view: st => st.g,
    acts: {
      spin() { save(st => { const g = st.g; if (g.ph !== 'spin') return false; const pool = g.ids.filter(id => id !== g.who); g.who = kt.pick(pool.length ? pool : g.ids); g.ph = 'choose'; g.n += 1; g.cnt[g.who] = (g.cnt[g.who] || 0) + 1; }); },
      pick(k) { save(st => { const g = st.g; if (g.ph !== 'choose' || (me.id !== g.who && role !== 'host')) return false; g.kind = k; g.q = k === 't' ? TRUTH[kt.fresh(st, 'truth', TRUTH.length)[0]] : DARE[kt.fresh(st, 'dare', DARE.length)[0]]; g.ph = 'do'; }); },
      swap() { save(st => { const g = st.g; if (g.ph !== 'do') return false; g.q = g.kind === 't' ? TRUTH[kt.fresh(st, 'truth', TRUTH.length)[0]] : DARE[kt.fresh(st, 'dare', DARE.length)[0]]; }); },
      done() { save(st => { const g = st.g; if (g.ph !== 'do') return false; g.ph = 'spin'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, isW = V.you === g.who, K = `tod:${g.t0}:${g.n}:${g.ph}`;
      let body = '', bar = '';
      const ring = `<div class="todring">${g.ids.map((id, i) => { const a = (i / g.ids.length) * 360; return `<div class="todp ${id === g.who ? 'on' : ''}" style="transform:rotate(${a}deg) translateY(-118px) rotate(${-a}deg)">${avatar(id, 'lg')}<span>${esc(pname(id).slice(0, 5))}</span></div>`; }).join('')}<div class="bottle" style="transform:rotate(${g.who ? (g.ids.indexOf(g.who) / g.ids.length) * 360 + 360 * (3 + (g.n % 3)) : 0}deg)">🍾</div></div>`;
      if (g.ph === 'spin') { body = `${ring}<p class="hint center">第 ${g.n + 1} 轮</p>`; bar = kt.hostBtn('tdSpin', '🍾 转瓶子', '等房主转瓶子'); }
      else if (g.ph === 'choose') { body = `${ring}<div class="spy-t big">${esc(pname(g.who))}！</div>`; bar = isW || role === 'host' ? `<div class="row2"><button class="btn gold big" id="tdT">😳 真心话</button><button class="btn big" id="tdD">🔥 大冒险</button></div>` : `<div class="wait">等 ${esc(pname(g.who))} 选</div>`; }
      else { body = `<div class="spy-t">${esc(pname(g.who))} 选了 ${g.kind === 't' ? '😳 真心话' : '🔥 大冒险'}</div><div class="bigq todq ${g.kind}">${esc(g.q)}</div>`; bar = role === 'host' || isW ? `<div class="row2"><button class="btn gold big" id="tdDone">✅ 做完了</button><button class="btn big" id="tdSwap">🔄 换一题</button></div>` : '<div class="wait">看他做 😂</div>'; }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div><button class="link" id="tdEnd">回大厅</button></div>`, bind() { on('tdSpin', A.spin); on('tdT', () => A.pick('t')); on('tdD', () => A.pick('d')); on('tdDone', A.done); on('tdSwap', A.swap); on('tdEnd', () => role === 'host' ? lobby.toLobby() : fx.toast('房主才可以')); kt.fxOnce(K, () => { if (g.ph === 'choose') { sfx.whoosh(); setTimeout(() => sfx.big(), 900); if (isW) fx.vib([100, 60, 100]); } if (g.ph === 'do') sfx.flip(); }); } };
    },
  };

  // ═════════ 神回复 ═════════
  GAMES.quip = {
    icon: '😂', name: '神回复', sub: '大家回答同一题，投最好笑的', how: '每题大家用手机写一个最好笑的答案（不会显示名字），然后大家投最好笑的（不能投自己）。拿最多票的人得分。5 题之后看谁是神回复之王。', tags: ['派对'], color: '#fdcb6e', min: 3, max: 12, chips: false, fresh: true,
    start(st, ids) { const hs = kt.humans(ids), q = kt.fresh(st, 'quip', QUIP.length, 5); return { ids: hs, q, qi: q.shift(), round: 1, total: 5, ans: {}, votes: {}, ph: 'write', score: {}, t0: rNow(), best: [] }; },
    view(st, pid) { const g = st.g; return { ...g, ans: g.ph === 'write' ? kt.hideVotes(g.ans, pid) : g.ph === 'vote' ? Object.fromEntries(Object.entries(g.ans).map(([k, v]) => [k, v])) : g.ans, votes: g.ph === 'vote' ? kt.hideVotes(g.votes, pid) : g.votes }; },
    acts: {
      ans(x) { save(st => { const g = st.g; if (g.ph !== 'write' || !g.ids.includes(me.id)) return false; g.ans[me.id] = x.slice(0, 60); if (g.ids.every(id => g.ans[id])) { g.ph = 'vote'; g.order = shuffle(Object.keys(g.ans)); } }); },
      force() { save(st => { const g = st.g; if (g.ph !== 'write' || Object.keys(g.ans).length < 2) return false; g.ph = 'vote'; g.order = shuffle(Object.keys(g.ans)); }); },
      vote(t) { save(st => { const g = st.g; if (g.ph !== 'vote' || t === me.id || !g.ids.includes(me.id)) return false; g.votes[me.id] = t; if (g.ids.every(id => g.votes[id] || !g.ans[id] && false) && g.ids.filter(id => g.votes[id]).length >= g.ids.length) quipShow(g); }); },
      force2() { save(st => { if (st.g.ph !== 'vote' || !Object.keys(st.g.votes).length) return false; quipShow(st.g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.round >= g.total || !g.q.length) { g.ph = 'over'; const rk = Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a]); if (rk.length) award(st, rk); return; } g.qi = g.q.shift(); g.round += 1; g.ans = {}; g.votes = {}; g.ph = 'write'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), K = `qp:${g.t0}:${g.round}:${g.ph}`, Q = QUIP[g.qi];
      let body = '', bar = '';
      if (g.ph === 'write') { const n = Object.keys(g.ans).length; body = `<div class="spy-t">第 ${g.round}/${g.total} 题</div><div class="bigq"><b>${esc(Q)}</b>……</div>${inG ? (g.ans[V.you] ? `<p class="hint center">你写了：「${esc(g.ans[V.you])}」，等其他人（${n}/${g.ids.length}）</p>` : kt.inp('qAns', '写一个最好笑的答案', '交', 60)) : ''}`; bar = role === 'host' && n >= 2 ? '<button class="link" id="qForce">不等了，开始投票</button>' : '<div class="wait">全部人写好就开始投票</div>'; }
      else if (g.ph === 'vote') { const n = Object.keys(g.votes).length; body = `<div class="bigq"><b>${esc(Q)}</b>……</div><div class="quips">${g.order.map(id => `<button class="quipa ${id === V.you ? 'mine' : 'can'} ${g.votes[V.you] === id ? 'on' : ''}" data-q="${esc(id)}">${esc(g.ans[id])}${id === V.you ? '<small>（你的）</small>' : ''}</button>`).join('')}</div><p class="hint center">点最好笑的 ${n}/${g.ids.length}</p>`; bar = role === 'host' && n ? '<button class="link" id="qForce2">不等了，揭晓</button>' : '<div class="wait">投票中</div>'; }
      else if (g.ph === 'show') { body = `<div class="bigq"><b>${esc(Q)}</b>……</div><div class="quips">${g.order.slice().sort((a, b) => (g.tally[b] || 0) - (g.tally[a] || 0)).map((id, i) => `<div class="quipa ${i === 0 && g.tally[id] ? 'win' : ''}">${esc(g.ans[id])}<small>— ${esc(pname(id))}　${g.tally[id] || 0} 票 ${i === 0 && g.tally[id] ? '👑' : ''}</small></div>`).join('')}</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.hostBtn('qNext', g.round >= g.total ? '看总分' : '下一题'); }
      else { body = `<div class="spy-t big">👑 神回复之王</div><div class="klist">${kt.scoreRows(V, g.score)}</div>${g.best.length ? `<div class="spy-t">今晚最好笑</div><div class="quips">${g.best.slice(0, 3).map(b => `<div class="quipa win">${esc(b.a)}<small>「${esc(b.q)}」— ${esc(pname(b.id))}</small></div>`).join('')}</div>` : ''}`; bar = kt.endBar('q'); }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { kt.bindInp('qAns', A.ans); on('qForce', A.force); on('qForce2', A.force2); on('qNext', A.next); kt.bindEnd('q'); if (g.ph === 'vote' && inG) $$('.quipa.can').forEach(el => (el.onclick = () => { sfx.tap(); A.vote(el.dataset.q); })); kt.fxOnce(K, () => { if (g.ph === 'vote') sfx.drum(); if (g.ph === 'show') sfx.big(); if (g.ph === 'over') { sfx.big(); fx.confetti(); } }); } };
    },
  };
  function quipShow(g) { const t = kt.tally(g.votes); g.tally = t.cnt; g.ph = 'show'; Object.entries(t.cnt).forEach(([id, n]) => (g.score[id] = (g.score[id] || 0) + n * 100)); g.ids.forEach(id => (g.score[id] = g.score[id] || 0)); if (t.top.length && t.max) t.top.forEach(id => g.best.push({ id, a: g.ans[id], q: QUIP[g.qi], n: t.max })); g.best.sort((a, b) => b.n - a.n); }

  // ═════════ 题库（抢答 / 吹牛大王共用）═════════
  const QB = [
    ['马来西亚有几个州？', '13', '11,14,16'], ['双子塔有几层？', '88', '101,72,66'], ['马来西亚独立是哪一年？', '1957', '1963,1945,1965'], ['马来西亚的国花是？', '大红花', '兰花,茉莉花,莲花'],
    ['马来西亚国庆日是几月几号？', '8月31日', '9月16日,8月15日,10月1日'], ['马来西亚日（Malaysia Day）是几月几号？', '9月16日', '8月31日,7月22日,6月3日'], ['兰卡威在哪个州？', '吉打', '玻璃市,槟城,霹雳'], ['金马仑高原在哪个州？', '彭亨', '霹雳,吉兰丹,雪兰莪'],
    ['沙巴最高的山叫什么？', '京那巴鲁山', '云顶山,大汉山,金马仑山'], ['马六甲海峡在马来西亚和哪个国家之间？', '印尼', '泰国,新加坡,菲律宾'], ['茨厂街在哪个城市？', '吉隆坡', '槟城,怡保,马六甲'], ['椰浆饭的饭是用什么煮的？', '椰浆', '牛奶,鸡汤,班兰水'],
    ['Milo 是哪家公司的？', '雀巢', '可口可乐,联合利华,达能'], ['Proton 是哪个国家的车？', '马来西亚', '日本,韩国,中国'], ['哪个城市叫「狮城」？', '新加坡', '香港,曼谷,雅加达'], ['马来西亚的钱叫什么？', '令吉', '泰铢,卢比,比索'],
    ['一年有几个星期？', '52', '48,50,56'], ['地球上最大的海洋是？', '太平洋', '大西洋,印度洋,北冰洋'], ['世界上最高的山是？', '珠穆朗玛峰', 'K2,富士山,京那巴鲁山'], ['人体最大的器官是？', '皮肤', '肝,肺,大脑'],
    ['水的化学式是？', 'H2O', 'CO2,O2,NaCl'], ['蜘蛛有几只脚？', '8', '6,10,12'], ['章鱼有几颗心脏？', '3', '1,2,4'], ['奥运会几年一次？', '4', '2,3,5'],
    ['一打是几个？', '12', '10,6,20'], ['篮球一队有几个人在场上？', '5', '6,7,4'], ['足球一队有几个人在场上？', '11', '10,9,12'], ['太阳系最大的行星是？', '木星', '土星,地球,海王星'],
    ['离太阳最近的行星是？', '水星', '金星,火星,地球'], ['陆地上跑最快的动物是？', '猎豹', '狮子,马,鸵鸟'], ['日本的首都是？', '东京', '大阪,京都,横滨'], ['澳洲的首都是？', '堪培拉', '悉尼,墨尔本,珀斯'],
    ['标准钢琴有几个琴键？', '88', '76,92,100'], ['成年人（包括智齿）一共几颗牙？', '32', '28,30,36'], ['羽球比赛一局打到几分？', '21', '15,11,25'], ['一个钟头有几秒？', '3600', '360,6000,1800'],
    ['下面哪个是哺乳动物？', '鲸鱼', '鲨鱼,鳄鱼,企鹅'], ['世界上最大的动物是？', '蓝鲸', '大象,鲸鲨,长颈鹿'], ['第一个踏上月球的人是？', '阿姆斯特朗', '加加林,奥尔德林,哥伦布'], ['足球比赛上半场几分钟？', '45', '40,30,60'],
    ['斑马毛底下的皮肤是什么颜色？', '黑色', '白色,粉红色,灰色'], ['哪个器官负责过滤血液、制造尿？', '肾', '肝,胃,胰'], ['冰在几度开始融化？', '0°C', '4°C,-4°C,10°C'], ['1 公斤是几克？', '1000', '100,500,10000'],
    ['小丑鱼住在什么里面？', '海葵', '珊瑚,贝壳,海草'], ['世界上最小的鸟是？', '蜂鸟', '麻雀,金丝雀,翠鸟'], ['Instagram 属于哪家公司？', 'Meta', 'Google,Apple,微软'], ['彩虹有几种颜色？', '7', '6,5,8'],
    ['生肖一共有几个？', '12', '10,11,13'], ['中秋节习惯吃什么？', '月饼', '汤圆,粽子,年糕'], ['端午节习惯吃什么？', '粽子', '月饼,汤圆,年糕'], ['ABO 血型一共几型？', '4', '3,5,6'],
    ['世界上最大的热沙漠是？', '撒哈拉沙漠', '戈壁沙漠,阿拉伯沙漠,卡拉哈里沙漠'], ['熊猫主要吃什么？', '竹子', '香蕉,鱼,草'], ['光一秒大约走几公里？', '30 万', '3 万,300 万,3000'], ['莎士比亚是哪国人？', '英国', '法国,美国,意大利'],
    ['电话通常说是谁发明的？', '贝尔', '爱迪生,特斯拉,牛顿'], ['槟城大桥连接槟岛和哪里？', '威省', '吉打,霹雳,兰卡威'], ['企鹅主要住在哪个半球？', '南半球', '北半球,赤道,两边一样多'], ['人的心脏有几个腔？', '4', '2,3,6'],
  ].map(([q, a, o]) => ({ q, a, o: o.split(',') }));

  // ═════════ 抢答知识王 ═════════
  GAMES.quiz = {
    icon: '🧠', name: '抢答知识王', sub: '四选一，答对又快的拿最多分', how: '每题 15 秒，四个选择。答对拿分，越快答对分越高（最多 1000 分）。10 题后看谁最厉害。', tags: ['派对', '猜词'], color: '#6c5ce7', min: 1, max: 12, chips: false, fresh: true,
    start(st, ids) { const q = kt.fresh(st, 'quiz', QB.length, 10); return { ids, q, round: 0, total: 10, ph: 'ask', ans: {}, score: {}, t0: rNow(), ...quizQ(q[0]) }; },
    view(st, pid) { const g = st.g; return { ...g, ans: g.ph === 'ask' ? kt.hideVotes(g.ans, pid) : g.ans }; },
    acts: {
      ans(i) { const t = rNow() - S.g.at; /* 按下去那一刻就算好：跟别人撞在一起重存，不会变慢 */ save(st => { const g = st.g; if (g.ph !== 'ask' || g.ans[me.id] || !g.ids.includes(me.id)) return false; g.ans[me.id] = { i, t }; quizBots(g); if (g.ids.every(id => g.ans[id])) quizShow(g); }); },
      show() { save(st => { if (st.g.ph !== 'ask') return false; quizBots(st.g, true); quizShow(st.g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; g.round += 1; if (g.round >= g.total) { g.ph = 'over'; const rk = Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a]); if (rk.length) award(st, rk); return; } Object.assign(g, quizQ(g.q[g.round])); g.ans = {}; g.ph = 'ask'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), Q = QB[g.qi], K = `qz:${g.t0}:${g.round}:${g.ph}`, my = g.ans[V.you];
      let body = '', bar = '';
      if (g.ph === 'over') { body = `<div class="spy-t big">🧠 知识王</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.endBar('qz'); }
      else {
        const sh = g.ph === 'show';
        body = `<div class="spy-t">第 ${g.round + 1}/${g.total} 题　${sh ? '' : '⏱ ' + kt.timer(g.at + 15000)}</div><div class="bigq"><b>${esc(Q.q)}</b></div><div class="qopts">${g.opts.map((o, i) => `<button class="qo q${i} ${my && my.i === i ? 'on' : ''} ${sh ? (i === g.ok ? 'ok' : 'no') : ''}" data-qo="${i}"><b>${'ABCD'[i]}</b>${esc(o)}${sh ? `<span>${Object.entries(g.ans).filter(([, a]) => a.i === i).map(([id]) => avatar(id, 'xs')).join('')}</span>` : ''}</button>`).join('')}</div>
          ${sh ? `<div class="klist">${kt.scoreRows(V, g.score)}</div>` : `<p class="hint center">${Object.keys(g.ans).length}/${g.ids.length} 答了</p>`}`;
        bar = sh ? kt.hostBtn('qzNext', g.round + 1 >= g.total ? '看总分' : '下一题') : role === 'host' ? '<button class="link" id="qzShow">不等了，公布答案</button>' : '<div class="wait">快答！</div>';
      }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { if (g.ph === 'ask' && inG && !my) $$('.qo').forEach(el => (el.onclick = () => { sfx.tap(); fx.vib(20); A.ans(+el.dataset.qo); })); on('qzShow', A.show); on('qzNext', A.next); kt.bindEnd('qz'); if (g.ph === 'ask' && role === 'host') { const k2 = 'qzto:' + g.t0 + ':' + g.round; clearTimeout(ui.qzT); ui.qzT = setTimeout(() => { if (S && S.game === 'quiz' && S.g && S.g.t0 === g.t0 && S.g.ph === 'ask' && S.g.round === g.round && fx.once(k2)) A.show(); /* 一定是同一局：回大厅换了别的游戏、换了房间，这一下还会响 */ }, Math.max(0, g.at + 15500 - rNow())); } kt.fxOnce(K, () => { if (g.ph === 'ask') sfx.tick(); if (g.ph === 'show') (my && my.i === g.ok ? (sfx.win(), fx.vib(50)) : sfx.lose()); if (g.ph === 'over') { sfx.big(); fx.confetti(); } }); } };
    },
  };
  function quizQ(qi) { const Q = QB[qi], opts = shuffle([Q.a, ...Q.o]); return { qi, opts, ok: opts.indexOf(Q.a), at: rNow() }; }
  function quizBots(g, all) { g.ids.filter(id => isBot(id) && !g.ans[id]).forEach(id => (g.ans[id] = { i: Math.random() < 0.55 ? g.ok : Math.floor(Math.random() * 4), t: 3000 + Math.random() * 9000 })); }
  function quizShow(g) { g.ph = 'show'; g.ids.forEach(id => (g.score[id] = g.score[id] || 0)); Object.entries(g.ans).forEach(([id, a]) => { if (a.i === g.ok) g.score[id] += Math.round(1000 - Math.min(15000, a.t) / 30); }); }

  // ═════════ 吹牛大王（Fibbage）═════════
  GAMES.fib = {
    icon: '🤥', name: '吹牛大王', sub: '编一个假答案骗大家', how: '每题是一个冷知识，大家先编一个假答案（越像真的越好）。然后真答案和全部假答案混在一起，大家选你觉得是真的那个。选中真答案 +1000，有人选中你的假答案，每人 +500 给你。', tags: ['派对', '心机', '猜词'], color: '#e17055', min: 3, max: 12, chips: false, fresh: true,
    start(st, ids) { const q = kt.fresh(st, 'quiz', QB.length, 6); return { ids: kt.humans(ids), q, round: 0, total: 6, qi: q[0], ph: 'lie', lies: {}, picks: {}, score: {}, t0: rNow() }; },
    view(st, pid) { const g = st.g; return { ...g, lies: g.ph === 'lie' ? kt.hideVotes(g.lies, pid) : g.lies, picks: g.ph === 'pick' ? kt.hideVotes(g.picks, pid) : g.picks }; },
    acts: {
      lie(x) { save(st => { const g = st.g, Q = QB[g.qi]; if (g.ph !== 'lie' || !g.ids.includes(me.id)) return false; if (kt.norm(x) === kt.norm(Q.a)) { g.hit = me.id; } g.lies[me.id] = x.slice(0, 30); if (g.ids.every(id => g.lies[id])) fibPick(g); }); },
      force() { save(st => { const g = st.g; if (g.ph !== 'lie' || !Object.keys(g.lies).length) return false; fibPick(g); }); },
      pick(k) { save(st => { const g = st.g; if (g.ph !== 'pick' || !g.ids.includes(me.id) || k === me.id) return false; g.picks[me.id] = k; if (g.ids.every(id => g.picks[id])) fibShow(g); }); },
      force2() { save(st => { if (st.g.ph !== 'pick' || !Object.keys(st.g.picks).length) return false; fibShow(st.g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; g.round += 1; if (g.round >= g.total) { g.ph = 'over'; const rk = Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a]); if (rk.length) award(st, rk); return; } g.qi = g.q[g.round]; g.lies = {}; g.picks = {}; g.hit = null; g.ph = 'lie'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), Q = QB[g.qi], K = `fb:${g.t0}:${g.round}:${g.ph}`;
      let body = '', bar = '';
      const qq = `<div class="bigq"><b>${esc(Q.q.replace(/[？?]$/, ''))}</b>？</div>`;
      if (g.ph === 'lie') { const n = Object.keys(g.lies).length; body = `<div class="spy-t">第 ${g.round + 1}/${g.total} 题　先编一个假答案</div>${qq}${inG ? (g.lies[V.you] ? `<p class="hint center">你编了「${esc(g.lies[V.you])}」等其他人（${n}/${g.ids.length}）</p>` : kt.inp('fLie', '编一个像真的答案', '交', 30)) : ''}`; bar = role === 'host' && n ? '<button class="link" id="fForce">不等了</button>' : '<div class="wait">编好就开始选</div>'; }
      else if (g.ph === 'pick') { const n = Object.keys(g.picks).length; body = `${qq}<div class="spy-t">哪个是真的？</div><div class="quips">${g.opts.map(o => `<button class="quipa ${o.k === V.you ? 'mine' : 'can'} ${g.picks[V.you] === o.k ? 'on' : ''}" data-k="${esc(o.k)}">${esc(o.t)}${o.k === V.you ? '<small>（你编的）</small>' : ''}</button>`).join('')}</div><p class="hint center">${n}/${g.ids.length} 选了</p>`; bar = role === 'host' && n ? '<button class="link" id="fForce2">不等了，揭晓</button>' : '<div class="wait">选一个</div>'; }
      else if (g.ph === 'show') { body = `${qq}<div class="quips">${g.opts.map(o => `<div class="quipa ${o.k === '_t' ? 'win' : ''}">${esc(o.t)}<small>${o.k === '_t' ? '✅ 真答案' : `🤥 ${o.ks.map(pname).map(esc).join('、')} 编的`}　${Object.entries(g.picks).filter(([, p]) => p === o.k).map(([id]) => avatar(id, 'xs')).join('')}</small></div>`).join('')}</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.hostBtn('fNext', g.round + 1 >= g.total ? '看总分' : '下一题'); }
      else { body = `<div class="spy-t big">🤥 吹牛大王</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.endBar('f'); }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { kt.bindInp('fLie', A.lie); on('fForce', A.force); on('fForce2', A.force2); on('fNext', A.next); kt.bindEnd('f'); if (g.ph === 'pick' && inG) $$('.quipa.can').forEach(el => (el.onclick = () => { sfx.tap(); A.pick(el.dataset.k); })); kt.fxOnce(K, () => { if (g.ph === 'pick') sfx.drum(); if (g.ph === 'show') sfx.big(); if (g.ph === 'over') { sfx.big(); fx.confetti(); } }); } };
    },
  };
  function fibPick(g) { const Q = QB[g.qi], m = {}; Object.entries(g.lies).forEach(([id, t]) => { const n = kt.norm(t); if (n === kt.norm(Q.a)) return; (m[n] = m[n] || { t, ks: [] }).ks.push(id); }); const opts = [{ k: '_t', t: Q.a, ks: [] }, ...Object.values(m).map(o => ({ k: o.ks[0], t: o.t, ks: o.ks }))]; if (opts.length < 3) Q.o.slice(0, 3 - opts.length + 1).forEach((t, i) => opts.push({ k: '_f' + i, t, ks: [] })); g.opts = shuffle(opts); g.ph = 'pick'; }
  function fibShow(g) { g.ph = 'show'; g.ids.forEach(id => (g.score[id] = g.score[id] || 0)); Object.entries(g.picks).forEach(([id, k]) => { if (k === '_t') g.score[id] += 1000; else { const o = g.opts.find(x => x.k === k); if (o) o.ks.forEach(a => a !== id && (g.score[a] = (g.score[a] || 0) + 500)); } }); }

  // ═════════ 传话画画（Gartic Phone）═════════
  GAMES.gartic = {
    icon: '📞', name: '传话画画', sub: '写一句 → 画出来 → 猜回来，越传越歪', how: '每个人先写一句好笑的话。传给下一个人画出来，再下一个人看画写回一句话，一直传下去。最后一起看每一串怎么从开头变成最后 😂', tags: ['派对', '猜词'], color: '#00b894', min: 3, max: 12, chips: false, fresh: true,
    start(st, ids) { const hs = kt.humans(ids), n = hs.length; return { ids: hs, n, step: 0, steps: Math.min(n, 8), chains: hs.map(() => []), sub: {}, ph: 'play', show: 0, t0: rNow() }; },
    view(st, pid) { const g = st.g; if (g.ph !== 'play') return g; const i = g.ids.indexOf(pid), ci = i < 0 ? -1 : (i - g.step + g.n * 10) % g.n; return { ...g, chains: null, prev: ci >= 0 && g.step ? g.chains[ci][g.step - 1] : null, ci }; },
    acts: {
      sub(v) { save(st => { const g = st.g; if (g.ph !== 'play') return false; const i = g.ids.indexOf(me.id); if (i < 0 || g.sub[me.id]) return false; const ci = (i - g.step + g.n * 10) % g.n; g.chains[ci][g.step] = { by: me.id, v }; g.sub[me.id] = 1; if (g.ids.every(id => g.sub[id])) garNext(g); }); },
      force() { const s = S.g.step; /* 最后一个人刚好交了：不可以连下一步也跳掉 */ save(st => { const g = st.g; if (g.ph !== 'play' || g.step !== s) return false; g.ids.forEach((id, i) => { const ci = (i - g.step + g.n * 10) % g.n; if (!g.chains[ci][g.step]) g.chains[ci][g.step] = { by: id, v: g.step % 2 ? '' : '（没写）' }; }); garNext(g); }); },
      showNext() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.show + 1 >= g.n) g.ph = 'over'; else g.show += 1; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), K = `gar:${g.t0}:${g.step}:${g.ph}:${g.show}`, draw = g.step % 2 === 1;
      let body = '', bar = '';
      if (g.ph === 'play') {
        const done = g.ids.filter(id => g.sub[id]).length;
        body = `<div class="spy-t">第 ${g.step + 1}/${g.steps} 步：${g.step === 0 ? '写一句好笑的话' : draw ? '把这句话画出来' : '这幅画是什么？写一句'}</div>`;
        if (!inG) body += '<p class="hint center">你在旁边看</p>';
        else if (g.sub[V.you]) body += `<p class="hint center">交了！等其他人（${done}/${g.n}）</p>`;
        else if (g.step === 0) body += kt.inp('gTxt', '例如：老板在 Mamak 跳舞', '交', 40);
        else if (draw) body += `<div class="bigq"><b>${esc(g.prev ? g.prev.v : '')}</b></div><div class="gpad"><canvas id="gCv" width="320" height="320"></canvas></div><div class="gtools">${['#111', '#e74c3c', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad', '#fff'].map((c, i) => `<button class="gc ${(ui.gCol || 0) === i ? 'on' : ''}" data-gc="${i}" style="background:${c}"></button>`).join('')}<button class="btn sm" id="gUndo">↶</button></div><button class="btn gold big" id="gSend" style="width:100%">画好了，交</button>`;
        else body += `<div class="gpad"><img src="${g.prev ? g.prev.v : ''}" alt=""></div>${kt.inp('gTxt', '你觉得画的是什么？', '交', 40)}`;
        bar = role === 'host' && done ? '<button class="link" id="gForce">不等了，下一步</button>' : '<div class="wait">大家一起做</div>';
      } else if (g.ph === 'show') {
        const c = g.chains[g.show];
        body = `<div class="spy-t">第 ${g.show + 1}/${g.n} 串（${esc(pname(c[0].by))} 开头）</div><div class="gchain">${c.map((x, i) => `<div class="gstep">${avatar(x.by, 'sm')}<span>${esc(pname(x.by))}</span>${i % 2 ? (x.v ? `<img src="${x.v}">` : '<i>（没画）</i>') : `<b>${esc(x.v)}</b>`}</div>`).join('')}</div>`;
        bar = kt.hostBtn('gShow', g.show + 1 >= g.n ? '看完了' : '看下一串');
      } else { body = '<div class="spy-t big">😂 全部看完了</div><p class="hint center">再玩一次会更歪</p>'; bar = kt.endBar('g'); }
      return {
        html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          kt.bindInp('gTxt', A.sub); on('gForce', A.force); on('gShow', A.showNext); kt.bindEnd('g');
          const cv = $('#gCv'); if (cv) { const ctx = cv.getContext('2d'), key = 'gar:' + g.t0 + ':' + g.step; if (ui.gKey !== key) { ui.gKey = key; ui.gStrokes = []; } const cols = ['#111', '#e74c3c', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad', '#fff'];
            const redraw = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 320, 320); ctx.lineCap = ctx.lineJoin = 'round'; ui.gStrokes.forEach(s => { ctx.strokeStyle = cols[s.c]; ctx.lineWidth = s.c === 6 ? 22 : 5; ctx.beginPath(); s.p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (s.p.length === 1) ctx.lineTo(s.p[0][0] + 0.1, s.p[0][1]); ctx.stroke(); }); };
            redraw(); let cur = null; const pos = e => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 320, ((e.clientY - r.top) / r.height) * 320]; };
            cv.onpointerdown = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {} cur = { c: ui.gCol || 0, p: [pos(e)] }; ui.gStrokes.push(cur); redraw(); };
            cv.onpointermove = e => { if (!cur) return; cur.p.push(pos(e)); redraw(); }; cv.onpointerup = cv.onpointercancel = () => (cur = null);
            $$('[data-gc]').forEach(b => (b.onclick = () => { ui.gCol = +b.dataset.gc; $$('[data-gc]').forEach(x => x.classList.toggle('on', x === b)); }));
            on('gUndo', () => { ui.gStrokes.pop(); redraw(); });
            on('gSend', () => { const sm = document.createElement('canvas'); sm.width = sm.height = 200; sm.getContext('2d').drawImage(cv, 0, 0, 200, 200); A.sub(sm.toDataURL('image/jpeg', 0.6)); sfx.ok(); }); }
          kt.fxOnce(K, () => { if (g.ph === 'show') sfx.flip(); if (g.ph === 'over') { sfx.big(); fx.confetti(); } });
        },
      };
    },
  };
  function garNext(g) { g.step += 1; g.sub = {}; if (g.step >= g.steps) { g.ph = 'show'; g.show = 0; } }

  // ═════════ 狼人杀 ═════════
  const WW_R = { w: '🐺 狼人', s: '🔮 预言家', h: '🧪 女巫', v: '🧑 平民' };
  GAMES.wolf = {
    icon: '🐺', name: '狼人杀', sub: '天黑请闭眼，手机当法官', how: '每个人偷偷拿身份：狼人晚上一起选一个人杀；预言家每晚查一个人是好人还是狼；女巫有一瓶救药和一瓶毒药。白天大家讨论，投票处决一个人。狼人全死好人赢；狼人人数 ≥ 好人，狼人赢。手机自动当法官。', tags: ['心机', '派对'], color: '#34495e', min: 5, max: 12, chips: false, fresh: true,
    start(st, ids) {
      const hs = shuffle(ids.slice()), n = hs.length, nw = n >= 9 ? 3 : n >= 7 ? 2 : 1, roles = {};
      hs.forEach((id, i) => (roles[id] = i < nw ? 'w' : i === nw ? 's' : i === nw + 1 && n >= 6 ? 'h' : 'v'));
      return { ids: ids.slice(), nw, roles, alive: Object.fromEntries(ids.map(id => [id, 1])), day: 1, ph: 'role', wv: {}, seen: {}, potion: { save: 1, kill: 1 }, votes: {}, log: [], t0: rNow() };
    },
    view(st, pid) {
      const g = st.g, r = g.roles[pid], over = g.ph === 'over', wolf = r === 'w';
      return { ...g, roles: over ? g.roles : Object.fromEntries(Object.entries(g.roles).filter(([k, v]) => k === pid || (wolf && v === 'w'))), wv: wolf ? g.wv : {}, seen: r === 's' ? g.seen : {}, victim: r === 'h' || wolf ? g.victim : null, votes: g.ph === 'vote' ? kt.hideVotes(g.votes, pid) : g.votes };
    },
    acts: {
      night() { save(st => { const g = st.g; if (g.ph !== 'role' && g.ph !== 'result') return false; wwNight(st); }); },
      wolf(t) { save(st => { const g = st.g; if (g.ph !== 'n_w' || g.roles[me.id] !== 'w' || !g.alive[me.id]) return false; g.wv[me.id] = t; const ws = g.ids.filter(id => g.roles[id] === 'w' && g.alive[id]); ws.filter(isBot).forEach(b => (g.wv[b] = g.wv[b] || t)); if (ws.every(id => g.wv[id])) { const tt = kt.tally(g.wv); g.victim = kt.pick(tt.top); wwStep(st, 'n_s'); } }); },
      seer(t) { save(st => { const g = st.g; if (g.ph !== 'n_s' || g.roles[me.id] !== 's') return false; g.seen[t] = g.roles[t] === 'w' ? 'w' : 'g'; g.lastSeen = t; wwStep(st, 'n_h'); }); },
      seerOk() { save(st => { const g = st.g; if (g.ph !== 'n_s2' || g.roles[me.id] !== 's') return false; wwStep(st, 'n_h'); }); },
      witch(a, t) { save(st => { const g = st.g; if (g.ph !== 'n_h' || g.roles[me.id] !== 'h') return false; if (a === 'save' && g.potion.save) { g.potion.save = 0; g.saved = 1; } if (a === 'kill' && g.potion.kill && t) { g.potion.kill = 0; g.poison = t; } wwDawn(st); }); },
      toVote() { save(st => { const g = st.g; if (g.ph !== 'day') return false; g.ph = 'vote'; g.votes = {}; }); },
      vote(t) { save(st => { const g = st.g; if (g.ph !== 'vote' || !g.alive[me.id]) return false; g.votes[me.id] = t; g.ids.filter(id => isBot(id) && g.alive[id] && !g.votes[id]).forEach(id => { const o = g.ids.filter(x => g.alive[x] && x !== id && !(g.roles[id] === 'w' && g.roles[x] === 'w')); g.votes[id] = kt.pick(o); }); if (g.ids.filter(id => g.alive[id]).every(id => g.votes[id])) wwTally(st); }); },
      force() { save(st => { if (st.g.ph !== 'vote' || !Object.keys(st.g.votes).length) return false; wwTally(st); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), my = g.roles[V.you], alive = inG && g.alive[V.you], K = `ww:${g.t0}:${g.day}:${g.ph}`;
      if (fx.once('ww:i:' + g.t0)) ui.wwShow = false;
      const card = inG ? `<div class="rolecard ${ui.wwShow ? 'show ' + (my === 'w' ? 'evil' : 'good') : ''}" id="wwCard">${ui.wwShow ? `<span>你的身份</span><b>${WW_R[my]}</b><p>${my === 'w' ? `同伴：${g.ids.filter(id => g.roles[id] === 'w' && id !== V.you).map(pname).map(esc).join('、') || '只有你'}` : my === 's' ? `查过：${Object.entries(g.seen).map(([id, r]) => `${esc(pname(id))}${r === 'w' ? '🐺' : '😇'}`).join('、') || '还没有'}` : my === 'h' ? `救药 ${g.potion.save ? '✅' : '❌'}　毒药 ${g.potion.kill ? '✅' : '❌'}` : '找出狼人！'}</p>` : '<b>看你的身份</b><span>按一下看，再按一下盖起来</span>'}</div>` : '';
      const live = g.ids.filter(id => g.alive[id]);
      let body = `<div class="spy-t">第 ${g.day} 天</div>`, bar = '';
      const dark = t => `<div class="night">🌙 天黑了<br><small>${t}</small></div>`;
      if (g.ph === 'role') { body += card + `<p class="hint center">${g.nw} 匹狼</p>`; bar = kt.hostBtn('wwN', '🌙 天黑请闭眼', '看好身份等天黑'); }
      else if (g.ph === 'n_w') { body += my === 'w' && alive ? `<div class="spy-t">🐺 狼人请选今晚杀谁</div>${kt.grid(V, live, id => ({ can: true, on: g.wv[V.you] === id, tag: Object.entries(g.wv).filter(([, t]) => t === id).map(([w]) => avatar(w, 'xs')).join('') }))}` : dark('狼人在选人…'); }
      else if (g.ph === 'n_s') { body += my === 's' && alive ? `<div class="spy-t">🔮 预言家，查一个人</div>${kt.grid(V, live.filter(id => id !== V.you), id => ({ can: !g.seen[id], tag: g.seen[id] ? `<i class="vt">${g.seen[id] === 'w' ? '🐺' : '😇'}</i>` : '' }))}` : dark('预言家在查人…'); }
      else if (g.ph === 'n_s2') { body += my === 's' ? `<div class="spy-t">${esc(pname(g.lastSeen))} 是 ${g.seen[g.lastSeen] === 'w' ? '🐺 狼人！' : '😇 好人'}</div><button class="btn gold big" id="wwSOk">知道了</button>` : dark('预言家在看结果…'); }
      else if (g.ph === 'n_h') { body += my === 'h' && alive ? `<div class="spy-t">🧪 女巫：今晚 ${g.victim ? esc(pname(g.victim)) + ' 被杀了' : '没有人被杀'}</div>${g.potion.save && g.victim ? '<button class="btn gold" id="wwSave" style="display:block;margin:8px auto">用救药救他</button>' : ''}${g.potion.kill ? `<p class="hint center">或者毒一个人：</p>${kt.grid(V, live.filter(id => id !== V.you), () => ({ can: true }))}` : ''}<button class="btn" id="wwNone" style="display:block;margin:8px auto">什么都不做</button>` : dark('女巫在想…'); }
      else if (g.ph === 'day') { body += `<div class="spy-t big">☀️ 天亮了</div><p class="hint center">${g.dead && g.dead.length ? `昨晚死了：${g.dead.map(pname).map(esc).join('、')}` : '昨晚是平安夜，没有人死'}</p>${card}${kt.grid(V, g.ids, id => ({ dead: !g.alive[id] }))}<p class="hint center">大家讨论谁是狼人</p>`; bar = kt.hostBtn('wwV', '开始投票', '讨论完房主会开始投票'); }
      else if (g.ph === 'vote') { const n = live.filter(id => g.votes[id]).length; body += `<div class="spy-t">投票处决谁？</div>${kt.grid(V, live, id => ({ can: alive && id !== V.you, on: g.votes[V.you] === id, tag: g.votes[id] ? '<i class="vt">投了</i>' : '' }))}<p class="hint center">${n}/${live.length} 投了${alive ? '' : '（你死了不能投）'}</p>`; bar = role === 'host' && n ? '<button class="link" id="wwF">不等了，算票</button>' : '<div class="wait">投票中</div>'; }
      else if (g.ph === 'result') { body += `<div class="spy-t">${g.out ? `${esc(pname(g.out))} 被处决了` : '平票，没有人被处决'}</div>${card}${kt.grid(V, g.ids, id => ({ dead: !g.alive[id], tag: g.tally && g.tally[id] ? `<i class="vt">${g.tally[id]} 票</i>` : '' }))}`; bar = kt.hostBtn('wwN', '🌙 天黑请闭眼', '等天黑'); }
      else { body = `<div class="spy-t big">${g.win === 'w' ? '🐺 狼人赢了' : '😇 好人赢了'}</div>${kt.grid(V, g.ids, id => ({ dead: !g.alive[id], tag: `<i class="vt ${g.roles[id] === 'w' ? 'evil' : ''}">${WW_R[g.roles[id]]}</i>` }))}`; bar = kt.endBar('ww'); }
      return {
        html: `<div class="spy ${g.ph.startsWith('n_') ? 'isnight' : ''}">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          on('wwCard', () => { ui.wwShow = !ui.wwShow; sfx.flip(); render(true); });
          on('wwN', A.night); on('wwV', A.toVote); on('wwF', A.force); on('wwSOk', A.seerOk); on('wwSave', () => A.witch('save')); on('wwNone', () => A.witch('none')); kt.bindEnd('ww');
          $$('.pcell.can').forEach(el => (el.onclick = () => { sfx.tap(); const t = el.dataset.v; if (g.ph === 'n_w') A.wolf(t); else if (g.ph === 'n_s') A.seer(t); else if (g.ph === 'n_h') A.witch('kill', t); else if (g.ph === 'vote') A.vote(t); }));
          if (role === 'host') wwBotTurn(g);
          kt.fxOnce(K, () => { if (g.ph === 'n_w') { sfx.drum(); } if (g.ph === 'day') sfx.go(); if (g.ph === 'result') sfx.boom(); if (g.ph === 'over') { const w = inG && ((my === 'w') === (g.win === 'w')); w ? (sfx.big(), fx.confetti()) : sfx.lose(); } });
        },
      };
    },
  };
  function wwNight(st) { const g = st.g; g.wv = {}; g.victim = null; g.saved = 0; g.poison = null; wwStep(st, 'n_w'); }
  function wwStep(st, ph) { // 跳过已经死掉的角色
    const g = st.g, has = r => g.ids.some(id => g.roles[id] === r && g.alive[id]);
    if (ph === 'n_w') { g.ph = 'n_w'; return; }
    if (ph === 'n_s') { if (has('s')) { g.ph = 'n_s'; return; } ph = 'n_h'; }
    if (ph === 'n_h') { if (has('h') && (g.potion.save || g.potion.kill)) { g.ph = 'n_h'; return; } wwDawn(st); }
  }
  function wwDawn(st) { const g = st.g, dead = []; if (g.victim && !g.saved) dead.push(g.victim); if (g.poison && !dead.includes(g.poison)) dead.push(g.poison); dead.forEach(id => (g.alive[id] = 0)); g.dead = dead; g.ph = 'day'; wwCheck(st); }
  function wwTally(st) { const g = st.g, t = kt.tally(g.votes); g.tally = t.cnt; g.out = t.top.length === 1 ? t.top[0] : null; if (g.out) g.alive[g.out] = 0; g.ph = 'result'; g.day += 1; wwCheck(st); }
  function wwCheck(st) { const g = st.g, live = g.ids.filter(id => g.alive[id]), w = live.filter(id => g.roles[id] === 'w').length; if (!w) g.win = 'g'; else if (w >= live.length - w) g.win = 'w'; else return; g.ph = 'over'; if (g.ids.length > 1) awardTeam(st, g.ids.filter(id => (g.roles[id] === 'w') === (g.win === 'w'))); }
  function wwBotTurn(g) { // 电脑的夜晚动作（房主算）
    const k = `wwb:${g.t0}:${g.day}:${g.ph}`; if (!fx.once(k)) return;
    setTimeout(() => save(st => {
      const G = st.g; if (st.game !== 'wolf' || !G.alive || G.t0 !== g.t0) return false; const live = G.ids.filter(id => G.alive[id]);
      if (G.ph === 'n_w') { const ws = live.filter(id => G.roles[id] === 'w'); if (!ws.every(isBot)) return false; ws.filter(isBot).forEach(id => (G.wv[id] = G.wv[ws.find(x => !isBot(x))] || kt.pick(live.filter(x => G.roles[x] !== 'w')))); if (ws.every(id => G.wv[id])) { G.victim = kt.pick(kt.tally(G.wv).top); wwStep(st, 'n_s'); } return; }
      if (G.ph === 'n_s') { const s = live.find(id => G.roles[id] === 's'); if (!s || !isBot(s)) return false; const t = kt.pick(live.filter(x => x !== s)); G.seen[t] = G.roles[t] === 'w' ? 'w' : 'g'; wwStep(st, 'n_h'); return; }
      if (G.ph === 'n_h') { const h = live.find(id => G.roles[id] === 'h'); if (!h || !isBot(h)) return false; if (G.potion.save && G.victim && Math.random() < 0.5) { G.potion.save = 0; G.saved = 1; } wwDawn(st); return; }
      return false;
    }), 1500 + Math.random() * 1500);
  }

  // ═════════ 鱼虾蟹 ═════════
  const HOO = ['🐟', '🦐', '🦀', '🐓', '🎃', '🦌'], HOO_N = ['鱼', '虾', '蟹', '鸡', '葫芦', '鹿'];
  GAMES.hoo = {
    icon: '🦀', name: '鱼虾蟹', sub: '押图案，三粒骰子开出来', how: '每局大家把筹码押在 6 个图案上（可以押很多个）。房主摇三粒骰子：开出一个你押的图案，赔 1 倍；开出两个赔 2 倍；三个赔 3 倍。没开到就输掉。', tags: ['运气', '牌局'], color: '#c0392b', min: 1, max: 12, chips: true, fresh: true,
    start(st, ids) { return { ids, bets: {}, ph: 'bet', dice: null, n: 0, t0: rNow(), hist: [] }; },
    view: st => st.g,
    acts: {
      bet(s, amt) { save(st => { const g = st.g; if (g.ph !== 'bet' || !g.ids.includes(me.id)) return false; const p = st.players.find(x => x.id === me.id), mine = g.bets[me.id] || {}, used = Object.values(mine).reduce((a, b) => a + b, 0); if (amt > 0 && used + amt > p.chips) return false; mine[s] = Math.max(0, (mine[s] || 0) + amt); if (!mine[s]) delete mine[s]; g.bets[me.id] = mine; }); },
      clear() { save(st => { const g = st.g; if (g.ph !== 'bet') return false; delete g.bets[me.id]; }); },
      roll() { save(st => { const g = st.g; if (g.ph !== 'bet') return false; g.ids.filter(isBot).forEach(id => (g.bets[id] = { [Math.floor(Math.random() * 6)]: 10 * (1 + Math.floor(Math.random() * 3)) })); g.dice = [0, 0, 0].map(() => Math.floor(Math.random() * 6)); g.res = {}; Object.entries(g.bets).forEach(([id, b]) => { let d = 0; Object.entries(b).forEach(([s, a]) => { const k = g.dice.filter(x => x === +s).length; d += k ? a * k : -a; }); g.res[id] = d; const p = st.players.find(x => x.id === id); if (p) p.chips += d; }); g.ph = 'show'; g.n += 1; g.hist.unshift(g.dice); g.hist = g.hist.slice(0, 8); }); },
      again() { save(st => { const g = st.g; if (g.ph !== 'show') return false; g.ph = 'bet'; g.bets = {}; g.dice = null; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), mine = g.bets[V.you] || {}, p = V.players.find(x => x.id === V.you) || { chips: 0 }, used = Object.values(mine).reduce((a, b) => a + b, 0), K = `hoo:${g.t0}:${g.n}:${g.ph}`;
      const amt = ui.hooAmt || 10;
      const board = `<div class="hoob">${HOO.map((e, i) => { const tot = Object.values(g.bets).reduce((a, b) => a + (b[i] || 0), 0), hit = g.dice ? g.dice.filter(x => x === i).length : 0; return `<button class="hoos ${hit ? 'hit' : ''}" data-h="${i}"><span>${e}</span><small>${HOO_N[i]}</small>${mine[i] ? `<i class="mybet">${mine[i]}</i>` : ''}${tot ? `<em>全部 ${tot}</em>` : ''}${hit ? `<b class="hx">×${hit}</b>` : ''}</button>`; }).join('')}</div>`;
      let body = `<div class="spy-t">${g.ph === 'show' ? '开！' : '下注'}　你有 ${p.chips} 筹码${used ? `（押了 ${used}）` : ''}</div>`, bar = '';
      if (g.ph === 'bet') { body += `${board}<div class="seg">${[10, 50, 100].map(a => `<button class="${amt === a ? 'on' : ''}" data-amt="${a}">每下 ${a}</button>`).join('')}</div><p class="hint center">点图案押注，长按 / 再点「清掉」重来</p>${used ? '<button class="link" id="hooClr">清掉我的</button>' : ''}`; bar = kt.hostBtn('hooRoll', '🎲 摇骰子开', '等房主摇'); }
      else { body += `<div class="hood">${g.dice.map(d => `<span>${HOO[d]}</span>`).join('')}</div>${board}<div class="klist">${Object.entries(g.res).sort((a, b) => b[1] - a[1]).map(([id, d]) => `<div class="erow ${id === V.you ? 'me' : ''}">${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b class="${d >= 0 ? 'win' : 'lose'}">${d >= 0 ? '+' : ''}${d}</b></div>`).join('')}</div>`; bar = role === 'host' ? `<div class="row2"><button class="btn gold big" id="hooAg">再来一局</button><button class="btn big" id="hooLobby">回大厅</button></div>` : '<div class="wait">等房主开下一局</div>'; }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { if (g.ph === 'bet' && inG) $$('.hoos').forEach(el => (el.onclick = () => { sfx.chip(); A.bet(+el.dataset.h, amt); })); $$('[data-amt]').forEach(b => (b.onclick = () => { ui.hooAmt = +b.dataset.amt; render(true); })); on('hooClr', A.clear); on('hooRoll', A.roll); on('hooAg', A.again); on('hooLobby', lobby.toLobby); kt.fxOnce(K, () => { if (g.ph === 'show') { sfx.dice(); const d = g.res && g.res[V.you]; setTimeout(() => (d > 0 ? (sfx.win(), fx.confetti()) : d < 0 ? sfx.lose() : null), 500); } }); } };
    },
  };

  // ═════════ 心脏病（拍桌）═════════
  GAMES.slap = {
    icon: '✋', name: '心脏病', sub: '牌和数字一样就快拍！', how: '牌一张一张翻，同时会数 A、2、3…K。翻出来的牌跟数到的数字一样，大家快拍！最慢拍的人、或者拍错的人扣分。40 张牌之后扣分最少的赢。', tags: ['动作', '牌局', '派对'], color: '#e74c3c', min: 2, max: 12, chips: false, fresh: true,
    start(st, ids) { const deck = []; for (let k = 0; k < 40; k++) deck.push(1 + Math.floor(Math.random() * 13)); for (let k = 0; k < 40; k += 5) deck[k + 2] = ((k + 2) % 13) + 1; return { ids, deck, i: -1, ph: 'play', slaps: {}, pen: {}, t0: rNow(), log: '' }; },
    view: st => st.g,
    acts: {
      flip() { save(st => { const g = st.g; if (g.ph !== 'play') return false; if (g.i >= 0) slapJudge(g); g.i += 1; g.slaps = {}; g.at = rNow(); if (g.i >= g.deck.length) { g.ph = 'over'; const rk = g.ids.slice().sort((a, b) => (g.pen[a] || 0) - (g.pen[b] || 0)); award(st, rk); } }); },
      slap() { const g = S.g, t = rNow() - (g.at || 0); save(st => { const G = st.g; if (G.ph !== 'play' || G.i < 0 || G.slaps[me.id] != null) return false; G.slaps[me.id] = t; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), K = `slap:${g.t0}:${g.i}:${g.ph}`;
      const card = g.i >= 0 && g.i < g.deck.length ? g.deck[g.i] : null, cnt = g.i >= 0 ? (g.i % 13) + 1 : null, RN = r => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[r] || r);
      let body = '', bar = '';
      if (g.ph === 'play') { body = `<div class="spy-t">第 ${g.i + 1}/${g.deck.length} 张　${g.log ? esc(g.log) : ''}</div><div class="slapz"><div class="slapc">${card ? `<b>${RN(card)}</b>` : '🂠'}</div><div class="slapn">数到<br><b>${cnt ? RN(cnt) : '-'}</b></div></div>${inG ? `<button class="slapbtn ${g.slaps[V.you] != null ? 'done' : ''}" id="slapGo">✋ 拍！</button>` : ''}<div class="klist">${g.ids.slice().sort((a, b) => (g.pen[a] || 0) - (g.pen[b] || 0)).map(id => `<div class="erow">${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.slaps[id] != null ? '✋ ' : ''}扣 ${g.pen[id] || 0}</b></div>`).join('')}</div>`; bar = role === 'host' ? '' : '<div class="wait">房主的手机在翻牌</div>'; }
      else { body = `<div class="spy-t big">🏁 扣分最少的赢</div><div class="klist">${g.ids.slice().sort((a, b) => (g.pen[a] || 0) - (g.pen[b] || 0)).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>扣 ${g.pen[id] || 0}</b></div>`).join('')}</div>`; bar = kt.endBar('sl'); }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { const b = $('#slapGo'); if (b) b.onpointerdown = e => { e.preventDefault(); sfx.hit(); fx.vib(40); A.slap(); }; kt.bindEnd('sl'); if (g.ph === 'play' && role === 'host') { clearTimeout(ui.slapT); ui.slapT = setTimeout(() => { if (S && S.game === 'slap' && S.g.ph === 'play' && S.g.i === g.i) A.flip(); }, g.i < 0 ? 1500 : 1700 + Math.random() * 700); } kt.fxOnce(K, () => { if (g.ph === 'play' && g.i >= 0) sfx.card(); if (g.ph === 'over') { sfx.big(); fx.confetti(); } }); } };
    },
  };
  function slapJudge(g) { // 上一张：该拍不拍 / 不该拍乱拍 / 最慢拍
    const card = g.deck[g.i], cnt = (g.i % 13) + 1, should = card === cnt, sl = Object.entries(g.slaps);
    g.ids.filter(isBot).forEach(id => { if (should && Math.random() < 0.85) g.slaps[id] = 400 + Math.random() * 900; });
    const all = Object.entries(g.slaps);
    if (should) { const miss = g.ids.filter(id => g.slaps[id] == null); let loser = miss; if (!miss.length && all.length) loser = [all.sort((a, b) => b[1] - a[1])[0][0]]; loser.forEach(id => (g.pen[id] = (g.pen[id] || 0) + 1)); g.log = loser.length ? `${loser.map(pname).join('、')} 太慢 -1` : ''; }
    else if (all.length) { all.forEach(([id]) => (g.pen[id] = (g.pen[id] || 0) + 1)); g.log = `${all.map(([id]) => pname(id)).join('、')} 乱拍 -1`; }
    else g.log = '';
  }

  // ═════════ 抽乌龟 ═════════
  GAMES.maid = {
    icon: '🐢', name: '抽乌龟', sub: '抽别人的牌凑对子，最后拿到乌龟的输', how: '牌里面藏了一张乌龟（鬼牌）。一样数字的两张就丢掉。轮流抽下一个人的一张牌（看不到）。牌出完的人就安全，最后手上拿着乌龟的人输。', tags: ['牌局', '运气'], color: '#27ae60', min: 2, max: 8, chips: false, fresh: true,
    start(st, ids) { ids = ids.slice(); let k = 0; while (ids.length < 3) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      const deck = []; for (let r = 1; r <= 13; r++) deck.push(r, r); deck.push(0); const d = shuffle(deck), hands = Object.fromEntries(ids.map(id => [id, []])); d.forEach((c, i) => hands[ids[i % ids.length]].push(c)); ids.forEach(id => (hands[id] = maidPairs(hands[id])));
      const g = { ids, hands, turn: 0, safe: [], ph: 'play', t0: rNow(), last: null }; maidSkip(g); return g; },
    view(st, pid) { const g = st.g; return { ...g, hands: Object.fromEntries(Object.entries(g.hands).map(([k, h]) => [k, k === pid || g.ph === 'over' ? h : h.map(() => -1)])) }; },
    acts: { draw(i) { save(st => { const g = st.g; if (g.ph !== 'play' || g.ids[g.turn] !== me.id) return false; maidDraw(st, me.id, i); }); } },
    render(V) {
      const g = V.g, A = this.acts, cur = g.ids[g.turn], from = g.ph === 'play' ? maidFrom(g) : null, myT = cur === V.you, K = `maid:${g.t0}:${g.turn}:${g.ph}:${(g.hands[V.you] || []).length}`;
      const RN = r => (r === 0 ? '🐢' : ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[r] || r));
      let body = '', bar = '';
      if (g.ph === 'play') {
        body = `<div class="spy-t">${myT ? `轮到你：抽 ${esc(pname(from))} 的一张` : `${esc(pname(cur))} 在抽 ${esc(pname(from))} 的牌`}</div>${g.last ? `<p class="hint center">${esc(pname(g.last.by))} 抽了 ${esc(pname(g.last.from))} 的牌${g.last.pair ? '，凑到一对丢掉 ✨' : ''}</p>` : ''}
          <div class="maidrow">${g.ids.map(id => `<div class="maidp ${id === cur ? 'on' : ''} ${g.safe.includes(id) ? 'safe' : ''}">${avatar(id, 'sm')}<span>${esc(pname(id).slice(0, 5))}</span><b>${g.safe.includes(id) ? '安全' : g.hands[id].length + ' 张'}</b></div>`).join('')}</div>
          ${myT ? `<div class="maidh">${g.hands[from].map((_, i) => `<button class="mcard back" data-mi="${i}">?</button>`).join('')}</div>` : ''}
          <div class="spy-t">你的牌</div><div class="maidh mine">${(g.hands[V.you] || []).map(c => `<span class="mcard ${c === 0 ? 'turtle' : ''}">${RN(c)}</span>`).join('') || '<p class="hint">没牌了，你安全 🎉</p>'}</div>`;
        bar = '<div class="wait">牌出完就安全</div>';
      } else { body = `<div class="spy-t big">🐢 ${esc(pname(g.loser))} 拿着乌龟，输了！</div><div class="klist">${g.safe.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>安全</b></div>`).join('')}<div class="erow">${avatar(g.loser, 'sm')}<span>${esc(pname(g.loser))}</span><b>🐢</b></div></div>`; bar = kt.endBar('md'); }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { if (myT) $$('[data-mi]').forEach(el => (el.onclick = () => { sfx.card(); A.draw(+el.dataset.mi); })); kt.bindEnd('md'); if (role === 'host' && g.ph === 'play' && isBot(cur)) { clearTimeout(ui.maidT); ui.maidT = setTimeout(() => save(st => { const G = st.g; if (G.ph !== 'play' || G.ids[G.turn] !== cur) return false; maidDraw(st, cur, Math.floor(Math.random() * G.hands[maidFrom(G)].length)); }), 1100); } kt.fxOnce(K, () => { if (g.ph === 'over') (g.loser === V.you ? sfx.lose() : (sfx.big(), fx.confetti())); else if (myT) { sfx.tick(); fx.vib(30); } }); } };
    },
  };
  function maidPairs(h) { const c = {}; h.forEach(x => (c[x] = (c[x] || 0) + 1)); const out = []; Object.entries(c).forEach(([x, n]) => { if (n % 2) out.push(+x); }); return shuffle(out); }
  function maidFrom(g) { const n = g.ids.length; for (let k = 1; k < n; k++) { const id = g.ids[(g.turn + k) % n]; if (!g.safe.includes(id) && g.hands[id].length) return id; } return null; }
  function maidSkip(g) { const n = g.ids.length; g.ids.forEach(id => { if (!g.hands[id].length && !g.safe.includes(id)) g.safe.push(id); }); for (let k = 0; k < n && (g.safe.includes(g.ids[g.turn]) || !g.hands[g.ids[g.turn]].length); k++) g.turn = (g.turn + 1) % n; }
  function maidDraw(st, who, i) {
    const g = st.g, from = maidFrom(g); if (!from) return false; const h = g.hands[from]; i = clamp(i, 0, h.length - 1); const c = h.splice(i, 1)[0], mine = g.hands[who], j = mine.indexOf(c);
    let pair = false; if (c !== 0 && j >= 0) { mine.splice(j, 1); pair = true; } else { mine.push(c); g.hands[who] = shuffle(mine); }
    g.last = { by: who, from, pair };
    [from, who].forEach(id => { if (!g.hands[id].length && !g.safe.includes(id)) g.safe.push(id); });
    const left = g.ids.filter(id => !g.safe.includes(id));
    if (left.length <= 1) { g.ph = 'over'; g.loser = left[0] || g.ids.find(id => g.hands[id].includes(0)); award(st, g.safe.slice()); return; }
    g.turn = (g.turn + 1) % g.ids.length; maidSkip(g);
  }

  // ═════════ 两人棋：五子棋 / 四子棋（共用）═════════
  function duoStart(st, ids) { ids = ids.slice(); if (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑', chips: st.startChips || 100, bot: true }); } const p = shuffle(ids.slice(0, 2)); return { p, ids, turn: 0, ph: 'play', t0: rNow(), win: null, last: null }; }
  function duoBar(V, g, pre) { return g.ph === 'over' ? kt.endBar(pre) : `<div class="wait">${g.p[g.turn] === V.you ? '轮到你' : `等 ${esc(pname(g.p[g.turn]))}`}</div>`; }
  function duoHead(V, g, sym) { return `<div class="duo">${g.p.map((id, i) => `<div class="duop ${g.ph === 'play' && g.turn === i ? 'on' : ''} ${g.win === id ? 'won' : ''}">${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${sym[i]}</b></div>`).join('<i>VS</i>')}</div>${g.ph === 'over' ? `<div class="spy-t big">${g.win ? `🏆 ${esc(pname(g.win))} 赢了` : '平手'}</div>` : ''}`; }
  // 五子棋
  const GO_N = 13;
  function goLine(b, i, who) { const x = i % GO_N, y = (i / GO_N) | 0; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let n = 1; for (const s of [1, -1]) { let k = 1; while (true) { const xx = x + dx * k * s, yy = y + dy * k * s; if (xx < 0 || yy < 0 || xx >= GO_N || yy >= GO_N || b[yy * GO_N + xx] !== who) break; n++; k++; } } if (n >= 5) return true; } return false; }
  function goBot(b, me2) { // 简单 AI：给每格打分（自己连 / 挡对方）
    let best = -1, bs = -1; const op = 1 - me2;
    for (let i = 0; i < b.length; i++) { if (b[i] !== -1) continue; const x = i % GO_N, y = (i / GO_N) | 0; let sc = 0, near = 0;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (const who of [me2, op]) { let n = 0, open = 0; for (const s of [1, -1]) { let k = 1; while (true) { const xx = x + dx * k * s, yy = y + dy * k * s; if (xx < 0 || yy < 0 || xx >= GO_N || yy >= GO_N) break; const v = b[yy * GO_N + xx]; if (v === who) { n++; k++; } else { if (v === -1) open++; break; } } } sc += (who === me2 ? 1.1 : 1) * ([0, 10, 100, 1000, 100000][Math.min(4, n)] * (open + 1)); }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < GO_N && yy < GO_N && b[yy * GO_N + xx] !== -1) near++; }
      if (!near && b.some(v => v !== -1)) continue; sc += Math.random() * 5; if (sc > bs) { bs = sc; best = i; } }
    return best < 0 ? (GO_N * GO_N) >> 1 : best;
  }
  GAMES.gomoku = {
    icon: '⚫', name: '五子棋', sub: '两个人，先连五个赢', how: '黑白轮流下，横、直、斜先连成五个的赢。一个人也可以跟电脑玩，其他人在旁边看。', tags: ['牌局'], color: '#7f8c8d', min: 1, max: 12, chips: false, fresh: true,
    start(st, ids) { return { ...duoStart(st, ids), b: Array(GO_N * GO_N).fill(-1) }; },
    view: st => st.g,
    acts: { put(i) { save(st => { const g = st.g; if (g.ph !== 'play' || g.p[g.turn] !== me.id || g.b[i] !== -1) return false; goPut(st, i); }); } },
    render(V) {
      const g = V.g, A = this.acts, myT = g.ph === 'play' && g.p[g.turn] === V.you, K = `go:${g.t0}:${g.b.filter(v => v >= 0).length}`;
      const body = `${duoHead(V, g, ['⚫', '⚪'])}<div class="gob" style="--n:${GO_N}">${g.b.map((v, i) => `<button class="gcell ${v >= 0 ? 's' + v : ''} ${g.last === i ? 'last' : ''} ${myT && v < 0 ? 'can' : ''}" data-i="${i}"></button>`).join('')}</div>`;
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${duoBar(V, g, 'go')}</div></div>`, bind() { if (myT) $$('.gcell.can').forEach(el => (el.onclick = () => { sfx.chip(); A.put(+el.dataset.i); })); kt.bindEnd('go'); if (role === 'host' && g.ph === 'play' && isBot(g.p[g.turn])) { clearTimeout(ui.goT); ui.goT = setTimeout(() => save(st => { const G = st.g; if (G.ph !== 'play' || !isBot(G.p[G.turn])) return false; goPut(st, goBot(G.b, G.turn)); }), 600); } kt.fxOnce(K + g.ph, () => { if (g.ph === 'over') g.win === V.you ? (sfx.big(), fx.confetti()) : sfx.lose(); }); } };
    },
  };
  function goPut(st, i) { const g = st.g; g.b[i] = g.turn; g.last = i; if (goLine(g.b, i, g.turn)) { g.ph = 'over'; g.win = g.p[g.turn]; award(st, [g.win]); return; } if (!g.b.includes(-1)) { g.ph = 'over'; stampRes(st, {}); return; } g.turn = 1 - g.turn; }
  // 四子棋
  const C4W = 7, C4H = 6;
  function c4Drop(b, c) { for (let r = C4H - 1; r >= 0; r--) if (b[r * C4W + c] === -1) return r * C4W + c; return -1; }
  function c4Win(b, i, w) { const x = i % C4W, y = (i / C4W) | 0; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let n = 1; for (const s of [1, -1]) { let k = 1; while (true) { const xx = x + dx * k * s, yy = y + dy * k * s; if (xx < 0 || yy < 0 || xx >= C4W || yy >= C4H || b[yy * C4W + xx] !== w) break; n++; k++; } } if (n >= 4) return true; } return false; }
  function c4Bot(b, me2) { const cols = [3, 2, 4, 1, 5, 0, 6].filter(c => c4Drop(b, c) >= 0); for (const who of [me2, 1 - me2]) for (const c of cols) { const i = c4Drop(b, c), bb = b.slice(); bb[i] = who; if (c4Win(bb, i, who)) return c; } const safe = cols.filter(c => { const i = c4Drop(b, c), bb = b.slice(); bb[i] = me2; const j = i - C4W; if (j < 0) return true; bb[j] = 1 - me2; return !c4Win(bb, j, 1 - me2); }); const pool = safe.length ? safe : cols; return Math.random() < 0.6 ? pool[0] : kt.pick(pool); }
  GAMES.c4 = {
    icon: '🔴', name: '四子棋', sub: '丢棋子下去，先连四个赢', how: '轮流把棋子丢进一列，棋子会掉到最下面。横、直、斜先连成四个的赢。一个人可以跟电脑玩。', tags: ['牌局'], color: '#d35400', min: 1, max: 12, chips: false, fresh: true,
    start(st, ids) { return { ...duoStart(st, ids), b: Array(C4W * C4H).fill(-1) }; },
    view: st => st.g,
    acts: { drop(c) { save(st => { const g = st.g; if (g.ph !== 'play' || g.p[g.turn] !== me.id) return false; const i = c4Drop(g.b, c); if (i < 0) return false; c4Put(st, i); }); } },
    render(V) {
      const g = V.g, A = this.acts, myT = g.ph === 'play' && g.p[g.turn] === V.you, K = `c4:${g.t0}:${g.b.filter(v => v >= 0).length}${g.ph}`;
      const body = `${duoHead(V, g, ['🔴', '🟡'])}<div class="c4b">${g.b.map((v, i) => `<button class="c4c ${v >= 0 ? 'p' + v : ''} ${g.last === i ? 'last' : ''}" data-c="${i % C4W}"></button>`).join('')}</div>`;
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${duoBar(V, g, 'c4')}</div></div>`, bind() { if (myT) $$('.c4c').forEach(el => (el.onclick = () => { sfx.chip(); A.drop(+el.dataset.c); })); kt.bindEnd('c4'); if (role === 'host' && g.ph === 'play' && isBot(g.p[g.turn])) { clearTimeout(ui.c4T); ui.c4T = setTimeout(() => save(st => { const G = st.g; if (G.ph !== 'play' || !isBot(G.p[G.turn])) return false; c4Put(st, c4Drop(G.b, c4Bot(G.b, G.turn))); }), 700); } kt.fxOnce(K, () => { if (g.ph === 'over') g.win === V.you ? (sfx.big(), fx.confetti()) : sfx.lose(); else if (g.last != null) sfx.card(); }); } };
    },
  };
  function c4Put(st, i) { const g = st.g; g.b[i] = g.turn; g.last = i; if (c4Win(g.b, i, g.turn)) { g.ph = 'over'; g.win = g.p[g.turn]; award(st, [g.win]); return; } if (!g.b.includes(-1)) { g.ph = 'over'; stampRes(st, {}); return; } g.turn = 1 - g.turn; }

  // ═════════ 翻牌记忆 ═════════
  const MEM_E = ['🐶', '🐱', '🐼', '🦊', '🐸', '🐵', '🐷', '🦁', '🐙', '🦄', '🍉', '🍕', '🍔', '🌶️', '🚗', '⚽', '🎸', '🍩'];
  GAMES.memory = {
    icon: '🃏', name: '翻牌记忆', sub: '翻两张一样就拿走，记性好的赢', how: '牌全部盖着。轮流翻两张：一样就拿走，还可以再翻；不一样就盖回去换下一个人。大家都看得到翻了什么，记住位置！拿最多对的赢。', tags: ['派对'], color: '#a29bfe', min: 1, max: 8, chips: false, fresh: true,
    start(st, ids) { const n = ids.length <= 2 ? 8 : 10, cards = shuffle([...shuffle(MEM_E).slice(0, n), ...[]].flatMap(e => [e, e])); return { ids: shuffle(ids.slice()), cards, got: {}, open: [], turn: 0, score: {}, ph: 'play', t0: rNow(), seen: {} }; },
    view(st, pid) { const g = st.g; return { ...g, cards: g.cards.map((c, i) => (g.got[i] != null || g.open.includes(i) || g.ph === 'over' ? c : null)) }; },
    acts: { flip(i) { save(st => { const g = st.g; if (g.ph !== 'play' || g.ids[g.turn] !== me.id || g.open.length >= 2 || g.got[i] != null || g.open.includes(i)) return false; memFlip(st, i); }); } },
    render(V) {
      const g = V.g, A = this.acts, cur = g.ids[g.turn], myT = g.ph === 'play' && cur === V.you && g.open.length < 2, K = `mem:${g.t0}:${g.open.join(',')}:${Object.keys(g.got).length}:${g.ph}`;
      const body = `<div class="spy-t">${g.ph === 'over' ? '🏁 结束' : myT ? '轮到你：翻两张' : `${esc(pname(cur))} 在翻`}</div><div class="memb" style="--c:${g.cards.length > 16 ? 5 : 4}">${g.cards.map((c, i) => `<button class="memc ${c ? 'up' : ''} ${g.got[i] != null ? 'got' : ''} ${myT && !c ? 'can' : ''}" data-i="${i}">${c || ''}</button>`).join('')}</div><div class="klist">${g.ids.slice().sort((a, b) => (g.score[b] || 0) - (g.score[a] || 0)).map(id => `<div class="erow ${id === cur ? 'me' : ''}">${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.score[id] || 0} 对</b></div>`).join('')}</div>`;
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${g.ph === 'over' ? kt.endBar('mm') : '<div class="wait">记住位置！</div>'}</div></div>`, bind() { if (myT) $$('.memc.can').forEach(el => (el.onclick = () => { sfx.flip(); A.flip(+el.dataset.i); })); kt.bindEnd('mm'); if (role === 'host' && g.ph === 'play') { if (g.open.length === 2) { clearTimeout(ui.memT); ui.memT = setTimeout(() => save(st => { const G = st.g; if (st.game !== 'memory' || !G || G.t0 !== g.t0 || !G.open || G.open.length !== 2) return false; G.open = []; G.turn = (G.turn + 1) % G.ids.length; }), 1300); } else if (isBot(cur)) { clearTimeout(ui.memT); ui.memT = setTimeout(() => save(st => { const G = st.g; if (st.game !== 'memory' || !G || G.t0 !== g.t0 || G.ph !== 'play' || G.ids[G.turn] !== cur || G.open.length >= 2) return false; const left = G.cards.map((_, i) => i).filter(i => G.got[i] == null && !G.open.includes(i)); let pick = null; if (G.open.length === 1) { const c = G.cards[G.open[0]]; pick = left.find(i => G.seen[i] && G.cards[i] === c && Math.random() < 0.7); } memFlip(st, pick != null ? pick : kt.pick(left)); }), 800); } } kt.fxOnce(K, () => { if (g.ph === 'over') { sfx.big(); fx.confetti(); } else if (g.open.length === 0 && Object.keys(g.got).length) sfx.win(); }); } };
    },
  };
  function memFlip(st, i) { const g = st.g; g.open.push(i); g.seen[i] = 1; if (g.open.length === 2) { const [a, b] = g.open; if (g.cards[a] === g.cards[b]) { const who = g.ids[g.turn]; g.got[a] = g.got[b] = who; g.score[who] = (g.score[who] || 0) + 1; g.open = []; if (Object.keys(g.got).length >= g.cards.length) { g.ph = 'over'; const rk = g.ids.slice().sort((x, y) => (g.score[y] || 0) - (g.score[x] || 0)); award(st, rk); } } } }

  // ═════════ 数字炸弹 ═════════
  GAMES.numbomb = {
    icon: '💣', name: '数字炸弹', sub: '1 到 100 有一个炸弹，猜中就爆', how: '系统偷偷选一个 1–100 的数字当炸弹。轮流猜一个数字，范围会越缩越小。谁猜中炸弹谁就爆炸（接受惩罚 😂）。', tags: ['派对', '运气'], color: '#2d3436', min: 2, max: 12, chips: false, fresh: true,
    start(st, ids) { return { ids: shuffle(ids.slice()), bomb: 2 + Math.floor(Math.random() * 98), lo: 1, hi: 100, turn: 0, ph: 'play', hist: [], t0: rNow() }; },
    view(st) { const g = st.g; return { ...g, bomb: g.ph === 'over' ? g.bomb : null }; },
    acts: { guess(n) { save(st => { const g = st.g; if (g.ph !== 'play' || g.ids[g.turn] !== me.id) return false; nbGuess(st, n); }); } },
    render(V) {
      const g = V.g, A = this.acts, cur = g.ids[g.turn], myT = g.ph === 'play' && cur === V.you, K = `nb:${g.t0}:${g.hist.length}:${g.ph}`;
      let body = `<div class="nbr">${g.ph === 'over' ? `💥 <b>${g.bomb}</b>` : `<b>${g.lo}</b> ～ <b>${g.hi}</b>`}</div>`;
      if (g.ph === 'play') body += `<div class="spy-t">${myT ? '轮到你，选一个数字' : `${esc(pname(cur))} 在选…`}</div>${myT ? `<div class="nbgrid">${Array.from({ length: g.hi - g.lo + 1 }, (_, k) => g.lo + k).map(n => `<button class="nbn" data-n="${n}">${n}</button>`).join('')}</div>` : ''}`;
      else body += `<div class="spy-t big">💥 ${esc(pname(g.boom))} 爆炸了！</div><p class="hint center">接受惩罚吧 😂</p>`;
      body += `<div class="klist">${g.hist.slice().reverse().map(h => `<div class="erow">${avatar(h.id, 'sm')}<span>${esc(pname(h.id))}</span><b>${h.n}</b></div>`).join('')}</div>`;
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${g.ph === 'over' ? kt.endBar('nb') : '<div class="wait">不要踩到炸弹</div>'}</div></div>`, bind() { if (myT) $$('.nbn').forEach(el => (el.onclick = () => { sfx.tap(); A.guess(+el.dataset.n); })); kt.bindEnd('nb'); if (role === 'host' && g.ph === 'play' && isBot(cur)) { clearTimeout(ui.nbT); ui.nbT = setTimeout(() => save(st => { const G = st.g; if (G.ph !== 'play' || G.ids[G.turn] !== cur) return false; nbGuess(st, G.lo + Math.floor(Math.random() * (G.hi - G.lo + 1))); }), 900); } kt.fxOnce(K, () => { if (g.ph === 'over') { sfx.boom(); fx.shake('.spy'); fx.vib([200, 80, 300]); } else if (g.hist.length) { sfx.tick(); } }); } };
    },
  };
  function nbGuess(st, n) { const g = st.g; n = clamp(n, g.lo, g.hi); g.hist.push({ id: g.ids[g.turn], n }); if (n === g.bomb) { g.ph = 'over'; g.boom = g.ids[g.turn]; award(st, g.ids.filter(id => id !== g.boom)); return; } if (n < g.bomb) g.lo = n + 1; else g.hi = n - 1; if (g.lo === g.hi) { g.turn = (g.turn + 1) % g.ids.length; g.ph = 'over'; g.boom = g.ids[g.turn]; g.hist.push({ id: g.boom, n: g.bomb }); award(st, g.ids.filter(id => id !== g.boom)); return; } g.turn = (g.turn + 1) % g.ids.length; }

  // ═════════ 石头剪刀布大赛 ═════════
  const RPS_E = { r: '✊', p: '✋', s: '✌️' }, RPS_B = { r: 's', p: 'r', s: 'p' };
  GAMES.rps = {
    icon: '✊', name: '剪刀石头布大赛', sub: '全部人一起出，赢越多人分越高', how: '每轮全部人一起出拳。你赢几个人就拿几分，输的不扣分。7 轮之后看谁最会猜人心。', tags: ['派对', '运气'], color: '#fd79a8', min: 2, max: 12, chips: false, fresh: true,
    start(st, ids) { return { ids, round: 1, total: 7, picks: {}, ph: 'pick', score: {}, t0: rNow() }; },
    view(st, pid) { const g = st.g; return { ...g, picks: g.ph === 'pick' ? kt.hideVotes(g.picks, pid) : g.picks }; },
    acts: {
      pick(k) { save(st => { const g = st.g; if (g.ph !== 'pick' || !g.ids.includes(me.id)) return false; g.picks[me.id] = k; g.ids.filter(id => isBot(id) && !g.picks[id]).forEach(id => (g.picks[id] = kt.pick(['r', 'p', 's']))); if (g.ids.every(id => g.picks[id])) rpsShow(g); }); },
      force() { save(st => { if (st.g.ph !== 'pick' || Object.keys(st.g.picks).length < 2) return false; rpsShow(st.g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.round >= g.total) { g.ph = 'over'; const rk = Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a]); award(st, rk); return; } g.round += 1; g.picks = {}; g.ph = 'pick'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, inG = g.ids.includes(V.you), my = g.picks[V.you], K = `rps:${g.t0}:${g.round}:${g.ph}`;
      let body = `<div class="spy-t">第 ${g.round}/${g.total} 轮</div>`, bar = '';
      if (g.ph === 'pick') { body += inG ? `<div class="rpsb">${['r', 'p', 's'].map(k => `<button class="rpsx ${my === k ? 'on' : ''}" data-k="${k}">${RPS_E[k]}</button>`).join('')}</div>` : ''; body += `<p class="hint center">${Object.keys(g.picks).length}/${g.ids.length} 出了</p>`; bar = role === 'host' && Object.keys(g.picks).length >= 2 ? '<button class="link" id="rpF">不等了，开</button>' : '<div class="wait">全部出了就开</div>'; }
      else if (g.ph === 'show') { body += `<div class="pgrid">${g.ids.map(id => `<div class="pcell">${avatar(id, 'lg')}<span>${esc(pname(id))}</span><i class="vt rpsv">${RPS_E[g.picks[id]] || '…'}</i><i class="vt">+${g.gain[id] || 0}</i></div>`).join('')}</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.hostBtn('rpN', g.round >= g.total ? '看总分' : '下一轮'); }
      else { body = `<div class="spy-t big">✊ 猜拳王</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.endBar('rp'); }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { $$('.rpsx').forEach(el => (el.onclick = () => { sfx.tap(); A.pick(el.dataset.k); })); on('rpF', A.force); on('rpN', A.next); kt.bindEnd('rp'); kt.fxOnce(K, () => { if (g.ph === 'show') { sfx.drum(); setTimeout(() => (g.gain[V.you] ? sfx.win() : sfx.lose()), 400); } if (g.ph === 'over') { sfx.big(); fx.confetti(); } }); } };
    },
  };
  function rpsShow(g) { g.ph = 'show'; g.gain = {}; const ids = Object.keys(g.picks); ids.forEach(a => { g.gain[a] = ids.filter(b => RPS_B[g.picks[a]] === g.picks[b]).length; g.score[a] = (g.score[a] || 0) + g.gain[a]; }); g.ids.forEach(id => (g.score[id] = g.score[id] || 0)); }

  // ═════════ 交叉线索 ═════════
  GAMES.cross = {
    icon: '🔠', name: '交叉线索', sub: '一个词提示一个格子，全队合作', how: '桌上一个 4×4 格子：横排 4 个词、直排 4 个词。每人拿到一张秘密坐标（例如 B3），要写一个词同时连到那一横和那一直（例如「香蕉」+「黄色」→「芒果」）。其他人点格子猜。全队一起看能猜中几格。', tags: ['合作', '猜词'], color: '#00cec9', min: 2, max: 10, chips: false, fresh: true,
    start(st, ids) { const hs = kt.humans(ids), w = shuffle(KT_WORDS()).slice(0, 8).map(x => x.w), deck = shuffle([...Array(16).keys()]); return { ids: hs, rows: w.slice(0, 4), cols: w.slice(4), deck, done: {}, miss: {}, turn: 0, ph: 'clue', clue: null, pick: null, t0: rNow(), cur: deck.pop() }; },
    view(st, pid) { const g = st.g, giver = g.ids[g.turn % g.ids.length]; return { ...g, cur: pid === giver || g.ph === 'show' || g.ph === 'over' ? g.cur : null, deck: g.deck.length }; },
    acts: {
      clue(c) { save(st => { const g = st.g; if (g.ph !== 'clue' || g.ids[g.turn % g.ids.length] !== me.id) return false; g.clue = c.slice(0, 16); g.ph = 'guess'; }); },
      pick(i) { save(st => { const g = st.g; if (g.ph !== 'guess' || g.ids[g.turn % g.ids.length] === me.id || g.done[i] != null) return false; g.pick = i; g.by = me.id; g.ok = i === g.cur; if (g.ok) g.done[i] = g.clue; else g.miss[g.cur] = 1; g.ph = 'show'; }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (!g.deck.length) { g.ph = 'over'; if (g.ids.length > 1) awardTeam(st, g.ids, Math.max(0, Object.keys(g.done).length - 8)); return; } g.cur = g.deck.pop(); g.turn += 1; g.clue = null; g.pick = null; g.ph = 'clue'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, giver = g.ids[g.turn % g.ids.length], amG = giver === V.you, K = `cr:${g.t0}:${g.turn}:${g.ph}`, nm = i => 'ABCD'[i % 4] + ((i / 4 | 0) + 1);
      const board = can => `<div class="crb"><i></i>${g.rows.map((w, c) => `<b class="crh">${'ABCD'[c]}<br>${esc(w)}</b>`).join('')}${g.cols.map((w, r) => `<b class="crh side">${r + 1}<br>${esc(w)}</b>${[0, 1, 2, 3].map(c => { const i = r * 4 + c; return `<button class="crc ${g.done[i] != null ? 'ok' : ''} ${g.miss[i] ? 'miss' : ''} ${g.cur === i && (amG || g.ph !== 'clue' && g.ph !== 'guess') ? 'mine' : ''} ${can && g.done[i] == null ? 'can' : ''} ${g.pick === i ? 'pk' : ''}" data-i="${i}">${g.done[i] != null ? esc(g.done[i]) : nm(i)}</button>`; }).join('')}`).join('')}</div>`;
      let body = `<div class="spy-t">得分 ${Object.keys(g.done).length}　剩 ${g.deck} 张</div>`, bar = '';
      if (g.ph === 'clue') { body += amG ? `<div class="bigq">你的坐标：<b>${nm(g.cur)}</b>（${esc(g.rows[g.cur % 4])} + ${esc(g.cols[g.cur / 4 | 0])}）</div>${kt.inp('crC', '写一个词同时连到这两个', '交', 16)}${board(false)}` : `<p class="hint center">等 ${esc(pname(giver))} 写提示</p>${board(false)}`; bar = '<div class="wait">一个词，不能讲坐标</div>'; }
      else if (g.ph === 'guess') { body += `<div class="bigq">${esc(pname(giver))} 的提示：<b>${esc(g.clue)}</b></div>${board(!amG)}`; bar = `<div class="wait">${amG ? '等大家猜（谁点都算）' : '一起讨论，点你们觉得的格子'}</div>`; }
      else if (g.ph === 'show') { body += `<div class="bigq">「${esc(g.clue)}」是 <b>${nm(g.cur)}</b>　${g.ok ? '✅ 猜中！' : `❌ ${esc(pname(g.by))} 点了 ${nm(g.pick)}`}</div>${board(false)}`; bar = kt.hostBtn('crN', g.deck ? '下一张' : '看结果'); }
      else { const n = Object.keys(g.done).length; body = `<div class="spy-t big">🔠 ${n} / 16 格</div><p class="hint center">${n >= 14 ? '超神默契 🤯' : n >= 10 ? '很强！' : n >= 7 ? '还不错' : '多练习 😂'}</p>${board(false)}`; bar = kt.endBar('cr'); }
      return { html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() { kt.bindInp('crC', A.clue); $$('.crc.can').forEach(el => (el.onclick = () => { sfx.tap(); A.pick(+el.dataset.i); })); on('crN', A.next); kt.bindEnd('cr'); kt.fxOnce(K, () => { if (g.ph === 'show') g.ok ? (sfx.win(), fx.confetti()) : sfx.lose(); if (g.ph === 'guess') sfx.drum(); if (g.ph === 'over') sfx.big(); }); } };
    },
  };

  // ═════════ 妙语说书人（emoji 版 Dixit）═════════
  const DX_E = '🌙,🌊,🔥,🗝️,🕰️,🎈,🐋,🦋,🌵,🏰,🚀,👑,💔,🎭,🌈,🍄,🐉,🕯️,🎪,⚓,🌻,🧊,🎁,🦉,🌪️,🪞,🎻,🍷,🏝️,👻,🐌,🌋,🪐,💎,🧸,🎲,🦩,🍀,📦,🧭,🪁,🌸,🐢,🎃,🦀,⛄,🌌,🕸️'.split(',');
  const dxCard = r => [kt.pick(DX_E), kt.pick(DX_E), kt.pick(DX_E)].join('');
  GAMES.dixit = {
    icon: '🎨', name: '妙语说书人', sub: '用一句话形容你的图，刚好一半人猜中最高分', how: '每人手上有 5 张 emoji 图。说书人选一张，讲一句话（可以很抽象）。其他人从自己手上选一张最像那句话的。全部混在一起，大家猜哪张是说书人的。全部人都猜中或者都没猜中：说书人 0 分，其他人 2 分；有人中有人没中：说书人和猜中的 3 分。你的图被别人选到，每票 +1。', tags: ['猜词', '派对'], color: '#e84393', min: 3, max: 10, chips: false, fresh: true,
    start(st, ids) { const hs = kt.humans(ids); return { ids: hs, hands: Object.fromEntries(hs.map(id => [id, Array.from({ length: 5 }, dxCard)])), teller: 0, round: 1, total: Math.min(hs.length * 2, 8), ph: 'tell', clue: null, sub: {}, votes: {}, score: {}, t0: rNow() }; },
    view(st, pid) { const g = st.g; return { ...g, hands: { [pid]: g.hands[pid] }, sub: g.ph === 'show' ? g.sub : g.ph === 'vote' ? Object.fromEntries(Object.entries(g.sub).map(([k, v]) => [k, v])) : kt.hideVotes(g.sub, pid), votes: g.ph === 'vote' ? kt.hideVotes(g.votes, pid) : g.votes }; },
    acts: {
      tell(card, clue) { save(st => { const g = st.g, t = g.ids[g.teller]; if (g.ph !== 'tell' || me.id !== t) return false; g.sub[t] = card; g.clue = clue.slice(0, 40); g.ph = 'pick'; }); },
      pick(card) { save(st => { const g = st.g; if (g.ph !== 'pick' || g.ids[g.teller] === me.id || !g.ids.includes(me.id)) return false; g.sub[me.id] = card; if (g.ids.every(id => g.sub[id])) { g.order = shuffle(Object.keys(g.sub)); g.ph = 'vote'; } }); },
      vote(k) { save(st => { const g = st.g; if (g.ph !== 'vote' || g.ids[g.teller] === me.id || k === me.id || !g.ids.includes(me.id)) return false; g.votes[me.id] = k; if (g.ids.filter(id => id !== g.ids[g.teller]).every(id => g.votes[id])) dxScore(g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; Object.entries(g.sub).forEach(([id, c]) => { const h = g.hands[id], j = h.indexOf(c); if (j >= 0) h[j] = dxCard(); }); if (g.round >= g.total) { g.ph = 'over'; award(st, Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a])); return; } g.round += 1; g.teller = (g.teller + 1) % g.ids.length; g.sub = {}; g.votes = {}; g.clue = null; g.ph = 'tell'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, t = g.ids[g.teller], amT = t === V.you, inG = g.ids.includes(V.you), hand = (g.hands[V.you] || []), K = `dx:${g.t0}:${g.round}:${g.ph}`;
      const cards = (list, cls, attr) => `<div class="dxh">${list.map(c => `<button class="dxc ${cls || ''} ${ui.dxPick === c[0] ? 'on' : ''}" data-dx="${esc(c[0])}" ${attr || ''}>${c[1]}${c[2] || ''}</button>`).join('')}</div>`;
      let body = `<div class="spy-t">第 ${g.round}/${g.total} 轮　说书人：${esc(pname(t))}</div>`, bar = '';
      if (g.ph === 'tell') { body += amT ? `<p class="hint center">选一张，然后写一句话形容它</p>${cards(hand.map(c => [c, c]), 'can')}${kt.inp('dxC', '一句话，可以很抽象', '讲', 40)}` : `<p class="hint center">等 ${esc(pname(t))} 选图讲故事…</p>${cards(hand.map(c => [c, c]))}`; bar = '<div class="wait">不要太明显也不要太难</div>'; }
      else if (g.ph === 'pick') { body += `<div class="bigq">「<b>${esc(g.clue)}</b>」</div>${amT || !inG ? `<p class="hint center">大家在选最像的图（${Object.keys(g.sub).length}/${g.ids.length}）</p>` : g.sub[V.you] ? `<p class="hint center">选好了，等其他人</p>` : `<p class="hint center">从你的手牌选一张最像这句话的</p>${cards(hand.map(c => [c, c]), 'can')}`}`; bar = '<div class="wait">骗大家选你的！</div>'; }
      else if (g.ph === 'vote') { body += `<div class="bigq">「<b>${esc(g.clue)}</b>」</div><p class="hint center">${amT ? '大家在猜哪张是你的' : '哪张是说书人的？'}</p>${cards(g.order.map(id => [id, g.sub[id], id === V.you ? '<small>你的</small>' : '']), amT ? '' : 'can')}`; bar = '<div class="wait">投票中</div>'; }
      else if (g.ph === 'show') { body += `<div class="bigq">「<b>${esc(g.clue)}</b>」</div>${cards(g.order.map(id => [id, g.sub[id], `<small>${id === t ? '📖 说书人 ' : ''}${esc(pname(id))}　${Object.entries(g.votes).filter(([, v]) => v === id).map(([v]) => avatar(v, 'xs')).join('')}</small>`]), 'show')}<div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.hostBtn('dxN', g.round >= g.total ? '看总分' : '下一轮'); }
      else { body = `<div class="spy-t big">🎨 说书大王</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.endBar('dx'); }
      return {
        html: `<div class="spy">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          if (fx.once('dxp:' + K)) ui.dxPick = null;
          $$('.dxc.can').forEach(el => (el.onclick = () => { sfx.tap(); const k = el.dataset.dx; if (g.ph === 'tell') { ui.dxPick = k; $$('.dxc').forEach(x => x.classList.toggle('on', x === el)); } else if (g.ph === 'pick') A.pick(k); else if (g.ph === 'vote' && k !== V.you) A.vote(k); }));
          kt.bindInp('dxC', c => { if (!ui.dxPick) return fx.toast('先选一张图'); A.tell(ui.dxPick, c); }); on('dxN', A.next); kt.bindEnd('dx');
          kt.fxOnce(K, () => { if (g.ph === 'vote') sfx.drum(); if (g.ph === 'show') sfx.big(); if (g.ph === 'over') { sfx.big(); fx.confetti(); } });
        },
      };
    },
  };
  function dxScore(g) { const t = g.ids[g.teller], others = g.ids.filter(id => id !== t), hit = others.filter(id => g.votes[id] === t); g.ids.forEach(id => (g.score[id] = g.score[id] || 0)); if (hit.length === 0 || hit.length === others.length) others.forEach(id => (g.score[id] += 2)); else { g.score[t] += 3; hit.forEach(id => (g.score[id] += 3)); } Object.values(g.votes).forEach(v => { if (v !== t) g.score[v] += 1; }); g.ph = 'show'; }

  // ═════════ 碰碰车相扑 ═════════
  // 房主算全部车的物理；大家只送摇杆方向。圆台会越来越小，掉下去就出局，最后一个赢。
  const SU = { R0: 330, R1: 140, SHRINK: 50, CAR: 24, ACC: 900, DRAG: 1.6, DASH: 520, DCD: 2.2 };
  let su = null;
  function suStop() { if (su) { cancelAnimationFrame(su.raf); window.removeEventListener('keydown', su.kd); window.removeEventListener('keyup', su.ku); su = null; } }
  function suSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (su && su.key === key) return su; suStop();
    const canvas = document.createElement('canvas');
    su = { key, canvas, cars: {}, inp: {}, my: { x: 0, y: 0, dash: 0 }, sent: 0, sentK: '', snap: 0, last: performance.now(), out: [], ended: false, dcd: 0, keys: {} };
    g.ids.forEach((id, i) => { const a = (i / g.ids.length) * Math.PI * 2; su.cars[id] = { x: Math.cos(a) * 200, y: Math.sin(a) * 200, vx: 0, vy: 0, tx: Math.cos(a) * 200, ty: Math.sin(a) * 200, out: false }; su.inp[id] = { x: 0, y: 0 }; });
    const old = rel.get('sumo:' + key); if (old) { su.out = old.o; for (const id in old.c) if (su.cars[id]) { const [x, y, o] = old.c[id]; Object.assign(su.cars[id], { x, y, tx: x, ty: y, out: !!o }); } } // 重开网页：掉下去的不会回来
    const km = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
    su.kd = e => { if (km[e.key]) { su.keys[e.key] = km[e.key]; e.preventDefault(); } if (e.key === ' ') su.my.dash = 1; };
    su.ku = e => { delete su.keys[e.key]; };
    window.addEventListener('keydown', su.kd); window.addEventListener('keyup', su.ku);
    const loop = () => { if (!su || su.key !== key) return; suFrame(); su.raf = requestAnimationFrame(loop); }; su.raf = requestAnimationFrame(loop);
    return su;
  }
  function suFrame() {
    const G = S && S.phase === 'play' && S.game === 'sumo' && S.g; if (!G || !su) return;
    const now = performance.now(), dt = Math.min(0.05, (now - su.last) / 1000); su.last = now;
    const el = fx.tk('sumo:' + G.seed) / 1000 - 3.2, run = el >= 0 && G.ph === 'play', Rr = Math.max(SU.R1, SU.R0 - Math.max(0, el - 8) * SU.SHRINK / 10);
    // 我的输入
    if (G.ids.includes(me.id)) { let dx = 0, dy = 0; Object.values(su.keys).forEach(v => { dx += v[0]; dy += v[1]; }); if (su.my.joy) { dx = su.my.joy.x; dy = su.my.joy.y; } su.my.x = dx; su.my.y = dy; su.dcd = Math.max(0, su.dcd - dt);
      const dash = su.my.dash && !su.dcd ? 1 : 0; if (su.my.dash) { su.my.dash = 0; if (dash) { su.dcd = SU.DCD; sfx.whoosh(); fx.vib(30); } }
      const k = `${Math.round(dx * 10)}:${Math.round(dy * 10)}`; if (k !== su.sentK || dash || now - su.sent > 600) { su.sentK = k; su.sent = now; if (role === 'host') Object.assign(su.inp[me.id], { x: dx, y: dy, d: dash || su.inp[me.id].d }); else bcast({ t: 'su', id: me.id, x: Math.round(dx * 100) / 100, y: Math.round(dy * 100) / 100, d: dash }); } }
    if (role === 'host' && run) suSim(G, dt, Rr, el);
    if (run) rel.put('sumo:' + su.key, suKeep);
    // 别人：往房主的位置慢慢靠
    if (role !== 'host') for (const c of Object.values(su.cars)) { const a = Math.min(1, dt * 12); c.x += (c.tx - c.x) * a; c.y += (c.ty - c.y) * a; }
    suDraw(G, el, Rr);
  }
  const suKeep = () => ({ o: su.out, c: Object.fromEntries(Object.entries(su.cars).map(([id, c]) => [id, [Math.round(c.x), Math.round(c.y), c.out ? 1 : 0]])) });
  function suSim(G, dt, Rr, el) {
    const ids = G.ids.filter(id => !su.cars[id].out);
    ids.filter(isBot).forEach(id => { const c = su.cars[id], tgt = ids.filter(o => o !== id).map(o => su.cars[o]).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; let dx = -c.x, dy = -c.y; if (tgt) { dx = tgt.x - c.x + (-c.x) * 0.4; dy = tgt.y - c.y + (-c.y) * 0.4; } if (Math.hypot(c.x, c.y) > Rr * 0.75) { dx = -c.x; dy = -c.y; } const l = Math.hypot(dx, dy) || 1; su.inp[id] = { x: dx / l, y: dy / l, d: tgt && Math.hypot(tgt.x - c.x, tgt.y - c.y) < 90 && Math.random() < 0.03 ? 1 : 0 }; });
    for (const id of ids) { const c = su.cars[id], p = su.inp[id] || {}; const l = Math.hypot(p.x || 0, p.y || 0), ux = l > 1 ? p.x / l : p.x || 0, uy = l > 1 ? p.y / l : p.y || 0; c.vx += ux * SU.ACC * dt; c.vy += uy * SU.ACC * dt; if (p.d) { const dl = Math.hypot(ux, uy) || 1; c.vx += (ux / dl) * SU.DASH; c.vy += (uy / dl) * SU.DASH; p.d = 0; } c.vx -= c.vx * SU.DRAG * dt; c.vy -= c.vy * SU.DRAG * dt; c.x += c.vx * dt; c.y += c.vy * dt; }
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = su.cars[ids[i]], b = su.cars[ids[j]], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = SU.CAR * 2; if (d < m && d > 0) { const nx = dx / d, ny = dy / d, ov = (m - d) / 2; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov; const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { const imp = -1.5 * rv; a.vx -= imp * nx * 0.5 * 1.3; a.vy -= imp * ny * 0.5 * 1.3; b.vx += imp * nx * 0.5 * 1.3; b.vy += imp * ny * 0.5 * 1.3; if (-rv > 150) bcast({ t: 'sb' }), sfx.hit(); } } }
    for (const id of ids) { const c = su.cars[id]; if (Math.hypot(c.x, c.y) > Rr + SU.CAR * 0.4) { c.out = true; su.out.push(id); rel.put('sumo:' + su.key, suKeep, 1); bcast({ t: 'so', id }); sfx.boom(); } }
    if (performance.now() - su.snap > 66) { su.snap = performance.now(); bcast({ t: 'ss', c: Object.fromEntries(G.ids.map(id => { const c = su.cars[id]; return [id, [Math.round(c.x), Math.round(c.y), c.out ? 1 : 0]]; })) }); }
    const alive = G.ids.filter(id => !su.cars[id].out);
    if (!su.ended && (alive.length <= 1 && G.ids.length > 1 || alive.length === 0)) { su.ended = true; const rank = [...alive, ...su.out.slice().reverse()]; setTimeout(() => saveSure(st => { const g = st.g; if (g.ph !== 'play' || g.seed !== G.seed) return false; g.ph = 'over'; g.rank = rank; award(st, rank); }), 1200); }
  }
  function suDraw(G, el, Rr) {
    const cv = su.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sc = Math.min(W, H) / (SU.R0 * 2 + 60), X = x => W / 2 + x * sc, Y = y => H / 2 + y * sc;
    ctx.fillStyle = '#0d1b2a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1f3b57'; ctx.beginPath(); ctx.arc(X(0), Y(0), SU.R0 * sc, 0, 7); ctx.fill();
    const gr = ctx.createRadialGradient(X(0), Y(0), 0, X(0), Y(0), Rr * sc); gr.addColorStop(0, '#d9f0ff'); gr.addColorStop(1, '#8fc4e8'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X(0), Y(0), Rr * sc, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e74c3c'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.arc(X(0), Y(0), Rr * sc, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    for (const id of G.ids) { const c = su.cars[id]; if (!c || c.out) continue; const x = X(c.x), y = Y(c.y), r = SU.CAR * sc; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.35, r, r * 0.7, 0, 0, 7); ctx.fill(); ctx.fillStyle = pcolor(id); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.lineWidth = id === me.id ? 4 : 2; ctx.strokeStyle = id === me.id ? '#fff' : 'rgba(0,0,0,.5)'; ctx.stroke(); ctx.fillStyle = '#111'; ctx.font = `900 ${Math.round(r)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(id === me.id ? '我' : pname(id).slice(0, 1), x, y + 1); }
    ctx.fillStyle = '#fff'; ctx.font = '800 14px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(`还剩 ${G.ids.filter(id => su.cars[id] && !su.cars[id].out).length} 台`, 10 + nzAt(0), 10);
    if (el < 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 80px sans-serif'; ctx.fillStyle = '#ffe08a'; ctx.fillText(Math.ceil(-el), W / 2, H / 2); }
    if (su.dcd > 0) { const b = $('#suDash'); if (b) b.style.setProperty('--p', (1 - su.dcd / SU.DCD).toFixed(2)); }
  }
  GAMES.sumo = {
    icon: '🚗', name: '碰碰车相扑', sub: '把别人撞下台，最后一台赢', how: '每人一台碰碰车在冰台上。摇杆开车，按「冲」可以冲一下撞人。台会越来越小，掉下去就出局，最后留在台上的赢。', tags: ['动作', '派对'], color: '#0097e6', min: 1, max: 12, chips: false, full: true, fresh: true,
    start(st, ids) { ids = ids.slice(); let k = 0; while (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); } return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', t0: Date.now() }; },
    view: st => st.g, stop: suStop,
    onMsg(m) { if (!su) return; if (m.t === 'su' && role === 'host' && su.inp[m.id]) Object.assign(su.inp[m.id], { x: m.x, y: m.y, d: m.d || su.inp[m.id].d }); if (m.t === 'ss' && role !== 'host') for (const [id, [x, y, o]] of Object.entries(m.c)) { const c = su.cars[id]; if (!c) continue; c.tx = x; c.ty = y; if (o && !c.out) { c.out = true; su.out.push(id); } /* 等下换我当房主也要排得出名次 */ } if (m.t === 'so') { sfx.boom(); if (m.id === me.id) { fx.vib(300); fx.toast('你掉下去了！'); } } if (m.t === 'sb') sfx.hit(); },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over';
      const end = done ? `<div class="endcard"><h3>🏆 ${esc(pname(g.rank[0]))} 赢了</h3>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="suAgain">再来一局</button><button class="btn" id="suLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="sucv">${end}</div>${inG && !done ? `<div class="ft-pad"><div class="ft-joy" id="suJoy"><div class="ft-ring"></div><b id="suKnob"></b><small>摇杆开车</small></div><button class="ft-go nohold" id="suDash"><i style="width:calc(var(--p,1)*100%)"></i><span>💨</span><small>冲！</small></button></div>` : ''}`,
        bind() {
          const s = suSetup(V), cv = $('#sucv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          on('suAgain', lobby.start); on('suLobby', lobby.toLobby);
          const joy = $('#suJoy'); if (joy) { const mv = e => { const b = joy.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, 38 / (d || 1)), kn = $('#suKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.my.joy = d > 8 ? { x: dx / Math.max(d, 38), y: dy / Math.max(d, 38) } : null; }; joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} joy.classList.add('on'); mv(e); }; joy.onpointermove = e => { if (joy.classList.contains('on')) mv(e); }; joy.onpointerup = joy.onpointercancel = joy.onlostpointercapture = () => { joy.classList.remove('on'); s.my.joy = null; const kn = $('#suKnob'); if (kn) kn.style.transform = ''; }; }
          const d = $('#suDash'); if (d) d.onpointerdown = e => { e.preventDefault(); s.my.dash = 1; };
          if (done && fx.once('sudone:' + g.seed)) g.rank[0] === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };

  // ═════════ 方块大战 ═════════
  const TT_P = [[[0, 1], [1, 1], [2, 1], [3, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]]];
  const TT_C = ['#00cec9', '#fdcb6e', '#a29bfe', '#0984e3', '#e17055', '#00b894', '#d63031', '#636e72'];
  let tt = null;
  function ttStop() { if (tt) { cancelAnimationFrame(tt.raf); window.removeEventListener('keydown', tt.kd); tt = null; } }
  function ttSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (tt && tt.key === key) return tt; ttStop();
    tt = { key, canvas: document.createElement('canvas'), b: Array(200).fill(-1), bag: [], cur: null, x: 3, y: 0, rot: 0, fall: 0, lines: 0, sent: 0, garb: 0, dead: false, last: performance.now(), opp: {}, bsent: 0, lock: 0 };
    tt.kd = e => { const m = { ArrowLeft: () => ttMove(-1), ArrowRight: () => ttMove(1), ArrowUp: () => ttRot(), ArrowDown: () => ttDrop(false), ' ': () => ttDrop(true) }[e.key]; if (m && !tt.dead) { m(); e.preventDefault(); } };
    window.addEventListener('keydown', tt.kd); const old = rel.get('tetris:' + key); if (old) Object.assign(tt, old); else ttNext(); if ((g.dead || {})[me.id]) tt.dead = true; // 重开网页：叠到哪里、几行接着；出局了还是出局
    const loop = () => { if (!tt || tt.key !== key) return; ttFrame(); tt.raf = requestAnimationFrame(loop); }; tt.raf = requestAnimationFrame(loop);
    return tt;
  }
  const ttCells = (p, rot, x, y) => TT_P[p].map(([cx, cy]) => { let a = cx, b = cy; const n = p === 0 ? 4 : p === 1 ? 2 : 3; for (let r = 0; r < rot; r++) { const t = a; a = n - 1 - b; b = t; } return [x + a, y + b]; });
  const ttFits = (p, rot, x, y) => ttCells(p, rot, x, y).every(([a, b]) => a >= 0 && a < 10 && b < 20 && (b < 0 || tt.b[b * 10 + a] < 0));
  function ttNext() { if (!tt.bag.length) tt.bag = shuffle([0, 1, 2, 3, 4, 5, 6]); tt.cur = tt.bag.pop(); tt.x = 3; tt.y = -1; tt.rot = 0; if (!ttFits(tt.cur, 0, 3, -1)) ttDie(); }
  function ttMove(d) { if (ttFits(tt.cur, tt.rot, tt.x + d, tt.y)) { tt.x += d; sfx.tap(); } }
  function ttRot() { const r = (tt.rot + 1) % 4; for (const k of [0, -1, 1, -2, 2]) if (ttFits(tt.cur, r, tt.x + k, tt.y)) { tt.x += k; tt.rot = r; sfx.tap(); return; } }
  function ttDrop(hard) { if (hard) { while (ttFits(tt.cur, tt.rot, tt.x, tt.y + 1)) tt.y++; ttLock(); sfx.chip(); } else if (ttFits(tt.cur, tt.rot, tt.x, tt.y + 1)) tt.y++; else ttLock(); }
  function ttLock() {
    if (tt.dead) return; for (const [a, b] of ttCells(tt.cur, tt.rot, tt.x, tt.y)) { if (b < 0) return ttDie(); tt.b[b * 10 + a] = tt.cur; }
    let n = 0; for (let r = 19; r >= 0; r--) { if (tt.b.slice(r * 10, r * 10 + 10).every(v => v >= 0)) { tt.b.splice(r * 10, 10); tt.b.unshift(...Array(10).fill(-1)); n++; r++; } }
    if (n) { tt.lines += n; sfx.win(); fx.vib(40); const atk = n === 4 ? 4 : n - 1; let rem = atk; if (tt.garb) { const c = Math.min(tt.garb, rem); tt.garb -= c; rem -= c; } if (rem > 0) { const G = S.g, tg = G.ids.filter(id => id !== me.id && !(G.dead || {})[id]); if (tg.length) { const to = kt.pick(tg); tt.sent += rem; bcast({ t: 'tg', to, n: rem, from: me.id }); } } }
    if (tt.garb) { const k = Math.min(tt.garb, 8); tt.garb -= k; const hole = Math.floor(Math.random() * 10); for (let i = 0; i < k; i++) { tt.b.splice(0, 10); const row = Array(10).fill(7); row[hole] = -1; tt.b.push(...row); } sfx.hit(); fx.shake('#ttcv'); }
    ttNext();
  }
  function ttDie() { if (tt.dead) return; tt.dead = true; sfx.die(); fx.vib(300); save(st => ttOut(st, me.id, tt ? tt.lines : 0)); }
  function ttOut(st, id, lines) { const g = st.g; if (g.ph !== 'play') return false; g.dead = g.dead || {}; if (g.dead[id]) return false; g.dead[id] = Object.keys(g.dead).length + 1; g.lines = { ...(g.lines || {}), [id]: lines }; const alive = g.ids.filter(id => !g.dead[id]); if (alive.length <= (g.ids.length > 1 ? 1 : 0)) { g.ph = 'over'; g.rank = [...alive, ...g.ids.filter(id => g.dead[id]).sort((a, b) => g.dead[b] - g.dead[a])]; award(st, g.rank); } }
  function ttFrame() {
    const G = S && S.phase === 'play' && S.game === 'tetris' && S.g; if (!G || !tt) return;
    const now = performance.now(), dt = Math.min(0.05, (now - tt.last) / 1000); tt.last = now;
    const el = fx.tk('tt:' + G.seed) / 1000 - 3.2, inG = G.ids.includes(me.id); if (inG && el >= 0 && G.ph === 'play') rel.put('tetris:' + tt.key, () => { const { b, bag, cur, x, y, rot, lines, sent, garb, dead } = tt; return { b, bag, cur, x, y, rot, lines, sent, garb, dead }; });
    if (inG && el >= 0 && !tt.dead && G.ph === 'play') { const spd = Math.max(0.12, 0.8 - el / 150 - tt.lines * 0.01); tt.fall += dt; if (tt.soft) tt.fall += dt * 8; if (tt.fall > spd) { tt.fall = 0; ttDrop(false); } if (now - tt.bsent > 500) { tt.bsent = now; const h = []; for (let c = 0; c < 10; c++) { let r = 0; while (r < 20 && tt.b[r * 10 + c] < 0) r++; h.push(20 - r); } bcast({ t: 'tb', id: me.id, h, l: tt.lines }); } }
    ttDraw(G, el);
  }
  function ttDraw(G, el) {
    const cv = tt.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } const opp = G.ids.filter(id => id !== me.id);
    // 方块一秒才掉一格：跟上一张一样就不画（手机不发热）
    const sig = [cv.width, cv.height, tt.x, tt.y, tt.rot, tt.cur, tt.lines, tt.sent, tt.garb, tt.dead, el < 0 ? Math.ceil(-el) : '', tt.b.join(''), ...opp.slice(0, 8).map(id => { const o = tt.opp[id]; return `${id}${pname(id)}${pcolor(id)}${(G.dead || {})[id] || ''}/${o ? o.h + '/' + o.l : ''}`; })].join('|');
    if (sig === tt.sig) return; tt.sig = sig;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#10131c'; ctx.fillRect(0, 0, W, H);
    const top = opp.length ? 74 : 8, cs = Math.floor(Math.min((W - 90) / 10, (H - top - 10) / 20)), ox = Math.floor((W - cs * 10) / 2) - 30, oy = top;
    // 对手迷你
    opp.slice(0, 8).forEach((id, i) => { const o = tt.opp[id] || { h: Array(10).fill(0) }, x0 = 8 + nzAt(0) + i * ((W - nzAt(0) - nzAt(1)) / Math.min(8, opp.length)), mw = 3; ctx.fillStyle = (G.dead || {})[id] ? '#3a1f1f' : '#1d2333'; ctx.fillRect(x0, 6, mw * 10 + 4, 44); ctx.fillStyle = pcolor(id); o.h.forEach((h, c) => ctx.fillRect(x0 + 2 + c * mw, 48 - h * 2, mw - 0.5, h * 2)); ctx.fillStyle = '#fff'; ctx.font = '700 10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(pname(id).slice(0, 5) + ((G.dead || {})[id] ? ' 💀' : ''), x0 + mw * 10 + 6, 18); ctx.fillText((o.l || 0) + ' 行', x0 + mw * 10 + 6, 32); });
    ctx.fillStyle = '#1b2030'; ctx.fillRect(ox, oy, cs * 10, cs * 20);
    const cell = (a, b, c, al) => { if (b < 0) return; ctx.globalAlpha = al || 1; ctx.fillStyle = TT_C[c]; ctx.fillRect(ox + a * cs + 1, oy + b * cs + 1, cs - 2, cs - 2); ctx.globalAlpha = 1; };
    tt.b.forEach((v, i) => v >= 0 && cell(i % 10, (i / 10) | 0, v));
    if (!tt.dead && tt.cur != null) { let gy = tt.y; while (ttFits(tt.cur, tt.rot, tt.x, gy + 1)) gy++; ttCells(tt.cur, tt.rot, tt.x, gy).forEach(([a, b]) => cell(a, b, tt.cur, 0.25)); ttCells(tt.cur, tt.rot, tt.x, tt.y).forEach(([a, b]) => cell(a, b, tt.cur)); }
    // 右边：行数、垃圾
    const rx = ox + cs * 10 + 10; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.font = '800 14px sans-serif'; ctx.fillText(`${tt.lines} 行`, rx, oy + 18); ctx.font = '700 11px sans-serif'; ctx.fillText(`送出 ${tt.sent}`, rx, oy + 38);
    if (tt.garb) { ctx.fillStyle = '#e74c3c'; ctx.fillRect(rx, oy + cs * 20 - tt.garb * cs, 8, tt.garb * cs); ctx.fillText(`+${tt.garb}`, rx + 12, oy + cs * 20 - 4); }
    if (tt.dead) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(ox, oy, cs * 10, cs * 20); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '900 22px sans-serif'; ctx.fillText('💀 爆了', ox + cs * 5, oy + cs * 10); }
    if (el < 0) { ctx.fillStyle = '#ffe08a'; ctx.textAlign = 'center'; ctx.font = '900 70px sans-serif'; ctx.fillText(Math.ceil(-el), W / 2, H / 2); }
  }
  GAMES.tetris = {
    icon: '🧱', name: '方块大战', sub: '消行塞垃圾给别人，最后活着的赢', how: '每人自己玩俄罗斯方块。一次消 2 行以上，会把垃圾行塞去别人那边（消 4 行塞 4 行！）。方块堆到顶就爆，最后一个还活着的赢。按钮：◀ ▶ 移动，⟳ 转，▼ 慢慢下，⤓ 直接掉。', tags: ['动作'], color: '#6c5ce7', min: 1, max: 12, chips: false, full: true, fresh: true,
    start(st, ids) { return { ids: kt.humans(ids).length ? kt.humans(ids) : ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', dead: {}, t0: Date.now() }; },
    view: st => st.g, stop: ttStop,
    onMsg(m) { if (!tt) return; if (m.t === 'tg' && m.to === me.id && !tt.dead) { tt.garb += m.n; sfx.err(); fx.toast(`${pname(m.from)} 塞了 ${m.n} 行给你！`); } if (m.t === 'tb') tt.opp[m.id] = { h: m.h, l: m.l }; },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over';
      const end = done ? `<div class="endcard"><h3>🏆 ${esc(pname(g.rank[0]))} 赢了</h3>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${(g.lines || {})[id] != null ? g.lines[id] + ' 行' : ''}</b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="ttAgain">再来一局</button><button class="btn" id="ttLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="ttcv">${end}</div>${inG && !done ? `<div class="ttpad"><button data-tt="l">◀</button><button data-tt="r">▶</button><button data-tt="rot">⟳</button><button data-tt="soft">▼</button><button data-tt="hard" class="hd">⤓</button></div>` : ''}`,
        bind() {
          const s = ttSetup(V), cv = $('#ttcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild); on('ttAgain', lobby.start); on('ttLobby', lobby.toLobby);
          $$('[data-tt]').forEach(b => { const k = b.dataset.tt; let rep = null; const act = () => { if (tt !== s || s.dead || fx.t('tt:' + g.seed) < 3200) return; if (k === 'l') ttMove(-1); if (k === 'r') ttMove(1); if (k === 'rot') ttRot(); if (k === 'hard') ttDrop(true); }; b.onpointerdown = e => { e.preventDefault(); if (k === 'soft') { s.soft = true; return; } act(); clearTimeout(rep); if (k === 'l' || k === 'r') rep = setTimeout(function r() { if (tt !== s || !b.isConnected) return; /* 按着的时候打完了：按钮不见了，不会有「放开」，下一局方块会自己一直跑 */ act(); rep = setTimeout(r, 60); }, 220); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { clearTimeout(rep); if (k === 'soft') s.soft = false; }; });
          if (done && fx.once('ttdone:' + g.seed)) g.rank[0] === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };

  // ═════════ 打地鼠 ═════════
  // 地鼠什么时候出来、出在哪里，用房间的种子算，大家看到一样；谁先打到由房主决定。
  function moleList(seed) { const r = rng32(seed), out = []; let t = 0.3; while (t < 44) { const k = r(); out.push({ i: out.length, h: Math.floor(r() * 9), t, d: 0.8 + r() * 0.6, k: k < 0.13 ? 'bomb' : k < 0.2 ? 'gold' : 'mole' }); t += 0.28 + r() * 0.45; } return out; }
  let mo = null;
  GAMES.mole = {
    icon: '🐹', name: '打地鼠', sub: '大家抢同一个洞，最快的拿分', how: '9 个洞，地鼠一直冒出来。大家看到同一只地鼠，谁先打到谁拿分！金色地鼠 +3，炸弹 -2。45 秒后分数最高的赢。', tags: ['动作', '派对'], color: '#b8860b', min: 1, max: 12, chips: false, fresh: true,
    start(st, ids) { return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', t0: Date.now() }; },
    view: st => st.g,
    stop() { if (mo) { clearInterval(mo.iv); mo = null; } },
    onMsg(m) { if (!mo) return; if (m.t === 'mh' && role === 'host') moClaim(m.m, m.id); if (m.t === 'mw') moApply(m.m, m.by); },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), key = V.gid + ':' + g.seed;
      if (!mo || mo.key !== key) { if (mo) clearInterval(mo.iv); mo = { key, list: moleList(g.seed), got: {}, score: {}, ended: false, ...rel.get('mole:' + key) }; /* 重开网页：分数、打过哪几只接着 */ mo.iv = setInterval(() => moTick(), 50); }
      if (g.ph === 'over') { const rk = g.rank || []; return { html: `<div class="spy"><div class="spy-t big">🐹 打地鼠王</div><div class="klist">${rk.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${(g.score || {})[id] || 0} 分</b></div>`).join('')}</div></div><div class="startbar"><div>${kt.endBar('mo')}</div></div>`, bind() { kt.bindEnd('mo'); if (fx.once('modone:' + g.seed)) rk[0] === V.you ? (sfx.big(), fx.confetti()) : sfx.lose(); } }; }
      return {
        html: `<div class="spy"><div class="spy-t">⏱ <span id="moT">45</span>　我 <b id="moMe">0</b> 分</div><div class="moleb">${Array.from({ length: 9 }, (_, i) => `<button class="hole" data-h="${i}"><span class="mol"></span></button>`).join('')}</div><div class="klist" id="moSc"></div></div>`,
        bind() { $$('.hole').forEach(b => (b.onpointerdown = e => { e.preventDefault(); if (!inG) return; const m = b.dataset.m; if (m == null || m === '') return; const id = +m; if (mo.got[id]) return; mo.got[id] = 'me?'; b.classList.add('hit'); sfx.hit(); fx.vib(20); if (role === 'host') moClaim(id, me.id); else bcast({ t: 'mh', m: id, id: me.id }); })); moTick(); },
      };
    },
  };
  function moTick() {
    const G = S && S.phase === 'play' && S.game === 'mole' && S.g; if (!G || !mo) return;
    const el = fx.tk('mo:' + G.seed) / 1000 - 3, left = Math.max(0, Math.ceil(45 - el)); if (G.ph === 'play') rel.put('mole:' + mo.key, () => ({ got: Object.fromEntries(Object.entries(mo.got).filter(e => e[1] === true)), applied: mo.applied || {}, score: mo.score }));
    const tEl = $('#moT'); if (tEl) tEl.textContent = el < 0 ? `${Math.ceil(-el)}…` : left;
    $$('.hole').forEach(b => { const h = +b.dataset.h, m = mo.list.find(x => x.h === h && el >= x.t && el < x.t + x.d && mo.got[x.i] !== true && typeof mo.got[x.i] !== 'string'); const sp = b.querySelector('.mol'); if (m) { b.dataset.m = m.i; b.className = 'hole up ' + m.k; sp.textContent = m.k === 'bomb' ? '💣' : m.k === 'gold' ? '🌟' : '🐹'; } else { b.dataset.m = ''; if (!b.classList.contains('hit') || Math.random() < 0.2) b.className = 'hole'; sp.textContent = ''; } });
    const me2 = $('#moMe'); if (me2) me2.textContent = mo.score[me.id] || 0;
    const sc = $('#moSc'); if (sc) { const html = G.ids.slice().sort((a, b) => (mo.score[b] || 0) - (mo.score[a] || 0)).map(id => `<div class="erow noanim">${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${mo.score[id] || 0}</b></div>`).join(''); if (sc.dataset.h !== html) { sc.dataset.h = html; sc.innerHTML = html; } }
    if (role === 'host') { G.ids.filter(isBot).forEach(id => { const m = mo.list.find(x => el >= x.t + 0.35 && el < x.t + x.d && !mo.got[x.i] && x.k !== 'bomb'); if (m && Math.random() < 0.06) moClaim(m.i, id); }); if (el > 45 && !mo.ended) { mo.ended = true; const sc2 = { ...mo.score }; saveSure(st => { const g = st.g; if (g.ph !== 'play' || g.seed !== G.seed) return false; g.ph = 'over'; g.score = sc2; g.rank = g.ids.slice().sort((a, b) => (sc2[b] || 0) - (sc2[a] || 0)); award(st, g.rank); }); } }
  }
  function moClaim(i, by) { if (mo.got[i] === true) return; mo.got[i] = true; moApply(i, by); bcast({ t: 'mw', m: i, by }); }
  function moApply(i, by) { const m = mo.list[i]; mo.got[i] = true; if (mo.applied && mo.applied[i]) return; (mo.applied = mo.applied || {})[i] = by; mo.score[by] = (mo.score[by] || 0) + (m.k === 'gold' ? 3 : m.k === 'bomb' ? -2 : 1); if (by === me.id) { if (m.k === 'bomb') { sfx.boom(); fx.vib(200); } else sfx.ok(); } }

  // ═════════ 滚球冲冲冲（Slope）═════════
  // 球一直往前滚，越来越快。左右闪开红色方块、不要掉进洞或掉出跑道。大家同一条跑道，看谁滚最远。
  // 跑道用房间的种子算，大家一样；每个人自己算自己的球，0.15 秒广播一次位置（可以看到别人的影子球）。
  const SL = { LANES: 5, HALF: 2.5, V0: 9, VMAX: 30, ACC: 0.32, STEER: 9, VIEW: 70, CAMH: 1.9 };
  // 跑道（第二版）：先定一条一定走得过去的主路（两格宽），再在旁边放洞和方块。
  // 主路换边的时候，留「看到 0.25 秒 + 横移要的时间」再乘余裕（slack，越远越少，最少还有 1.35 倍）的空地。改数字后跑 node test/t_slope_path.js，死路要 0 条。
  const slOff = (seed, z) => (Math.sin(z * 0.021 + (seed % 7)) * 2.2 + Math.sin(z * 0.0071 + (seed % 3)) * 3 - Math.sin(seed % 7) * 2.2 - Math.sin(seed % 3) * 3) * Math.min(1, z / 150); // 整行往左右偏多少；起点在正中间
  const slV = z => Math.min(SL.VMAX, Math.sqrt(SL.V0 * SL.V0 + 2 * SL.ACC * (z + (z * z) / 1800))); // 滚到 z 米时多快
  const slTr = new Map(); // 种子 → 已经铺好的跑道（一段一段往前铺，大家铺出来一样）
  function slRow2(seed, z) {
    let t = slTr.get(seed); if (!t) { if (slTr.size > 3) slTr.clear(); slTr.set(seed, (t = { r: rng32(seed * 13 + 5), rows: [], c: 1, nar: 0 })); }
    while (t.rows.length <= z + 1) slSeg(seed, t);
    return t.rows[Math.max(0, z)];
  }
  function slSeg(seed, t) { // 铺一段：换边的空地 → 关口（只开主路那两格）→ 一小段直路
    const r = t.r, z0 = t.rows.length, d = Math.min(1, z0 / 1400), v = slV(z0), all = SL.LANES;
    const add = (lo, hi, kind) => { // lo～hi 这几格一定空；kind：'gate' 旁边全是洞、'wall' 旁边全是方块、其他 = 旁边随便放
      const z = t.rows.length, tiles = [], blocks = []; let nb = r() < 0.07 + d * 0.16 ? (d > 0.4 && r() < d * 0.5 ? 2 : 1) : 0; const at = Math.floor(r() * all);
      for (let l = 0; l < all; l++) { const x = r(), safe = l >= lo && l <= hi; tiles.push(safe || !(kind === 'gate' || (t.nar > 0 && (l === 0 || l === all - 1)) || (kind !== 'wall' && z > 34 && x < 0.014 + d * 0.076))); }
      for (let i = 0; i < all; i++) { const l = (at + i) % all; if (l >= lo && l <= hi || !tiles[l]) continue; if (kind === 'wall') blocks.push(l); else if (kind !== 'gate' && nb > 0 && z > 20) { blocks.push(l); nb--; } }
      t.rows.push({ off: slOff(seed, z), tiles, blocks, c: lo });
    };
    if (!z0) { for (let i = 0; i < 16; i++) add(0, all - 1); return; }
    let nar = Math.max(0, t.nar - 1); if (!nar && z0 > 120 && r() < 0.12 + d * 0.16) nar = 2 + Math.floor(r() * 3); // 窄路：左右各少一格，连几段
    const lo = nar ? 1 : 0, hi = nar ? all - 3 : all - 2, opts = []; for (let c = lo; c <= hi; c++) { const k = Math.abs(c - t.c); for (let i = 0; i < (k === 0 ? 1 : k === 1 ? 4 : k === 2 ? 3 : 1); i++) opts.push(c); }
    const c = opts[Math.floor(r() * opts.length)], k = Math.abs(c - t.c), slack = 2.3 - d * 0.95;
    const free = Math.max(4, Math.ceil(v * (0.25 + (k + 0.6) / SL.STEER) * slack));
    for (let i = 0; i < free; i++) add(Math.min(t.c, c), Math.max(t.c, c) + 1);
    t.nar = nar; t.c = c; const x = r();
    if (z0 > 45 && x < 0.42 + d * 0.23) for (let i = 0, n = 2 + Math.floor(r() * (1 + d * 3)); i < n; i++) add(c, c + 1, 'gate'); else if (z0 > 60 && x < 0.72 + d * 0.15) add(c, c + 1, 'wall');
    for (let i = 0, n = Math.round(v * (0.45 - d * 0.3)); i < n; i++) add(c, c + 1);
  }
  function slRow(seed, z) { // 旧的跑道（第 z 行：哪些格子有地板、哪里有方块、整行往左右偏多少）：前后两行没有连起来，有时没有路。只留给旧版手机开的那一局（g.tv 没有写），大家才同一条
    const r = rng32(seed * 7 + z * 131 + 17), d = Math.min(1, z / 1400);
    const off = (Math.sin(z * 0.021 + (seed % 7)) * 2.2 + Math.sin(z * 0.0071 + (seed % 3)) * 3 - Math.sin(seed % 7) * 2.2 - Math.sin(seed % 3) * 3) * Math.min(1, z / 150); // 起点在正中间
    const narrow = z > 120 && Math.sin(z * 0.013 + seed % 11) > 0.6 - d * 0.5 ? 1 : 0;
    const tiles = [], blocks = [];
    for (let l = 0; l < SL.LANES; l++) {
      let on = !(narrow && (l === 0 || l === SL.LANES - 1));
      if (z > 30 && on && r() < 0.012 + d * 0.05) on = false; // 小洞
      tiles.push(on);
    }
    if (z > 40 && z % 37 < 2 + d * 3 && r() < 0.5 + d * 0.3) { const keep = Math.floor(r() * SL.LANES); tiles.forEach((_, l) => { if (l !== keep && l !== keep + 1) tiles[l] = false; }); } // 大洞，只留一条路
    if (z > 25 && r() < 0.06 + d * 0.12) { const l = Math.floor(r() * SL.LANES); if (tiles[l]) blocks.push(l); if (d > 0.4 && r() < d * 0.5) { const l2 = Math.floor(r() * SL.LANES); if (tiles[l2] && l2 !== l) blocks.push(l2); } }
    if (!tiles.some(Boolean)) tiles[2] = true;
    // 保证至少有一格可以过（没有方块的地板）
    if (!tiles.some((t, l) => t && !blocks.includes(l))) blocks.length = 0;
    return { off, tiles, blocks };
  }
  const slBot = (row, x) => { const a = row.off - SL.HALF + row.c + 0.45, b = a + 1.1; return x < a ? a : x > b ? b : x; }; // 电脑想去的地方：主路里面最近的位置
  let sl = null;
  function slStop() { if (sl) { cancelAnimationFrame(sl.raf); window.removeEventListener('keydown', sl.kd); window.removeEventListener('keyup', sl.ku); sl = null; } }
  function slSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (sl && sl.key === key) return sl; slStop();
    sl = { key, canvas: document.createElement('canvas'), rows: new Map(), v2: g.tv === 2, me: { z: 0, x: 0, vx: 0, v: SL.V0, dead: false, fall: 0, roll: 0 }, dir: 0, others: {}, bots: {}, last: performance.now(), sent: 0, saved: false };
    g.ids.filter(isBot).forEach(id => (sl.bots[id] = { z: 0, x: 0, vx: 0, v: SL.V0, dead: false, skill: (g.tv === 2 ? 0.5 : 0.6) + Math.random() * 0.35 }));
    const old = rel.get('slope:' + key), mr = (g.res || {})[me.id]; if (old) Object.assign(sl.me, old, { hold: performance.now() + 1200 }); if (mr != null) Object.assign(sl.me, { z: mr, dead: sl.me.dead || 'hole' }); else if (sl.me.dead && g.ids.includes(me.id)) setTimeout(() => sl && sl.key === key && slSave(g, Math.floor(sl.me.z)), 50); // 重开网页：从那里接着滚（先停 1.2 秒），掉下去的不会又活
    sl.kd = e => { if (e.key === 'ArrowLeft' || e.key === 'a') sl.kl = 1; if (e.key === 'ArrowRight' || e.key === 'd') sl.kr = 1; };
    sl.ku = e => { if (e.key === 'ArrowLeft' || e.key === 'a') sl.kl = 0; if (e.key === 'ArrowRight' || e.key === 'd') sl.kr = 0; };
    window.addEventListener('keydown', sl.kd); window.addEventListener('keyup', sl.ku);
    const loop = () => { if (!sl || sl.key !== key) return; slFrame(); sl.raf = requestAnimationFrame(loop); }; sl.raf = requestAnimationFrame(loop);
    return sl;
  }
  const slR = (seed, z) => { if (sl.v2) return slRow2(seed, z); let r = sl.rows.get(z); if (!r) { r = slRow(seed, z); sl.rows.set(z, r); if (sl.rows.size > 400) sl.rows.delete(sl.rows.keys().next().value); } return r; };
  function slStep(seed, b, steer, dt) { // 一颗球走一步，回传 'hole' | 'block' | null。切成小步：手机一秒 30 张也不会一步跨过洞
    for (let n = Math.max(1, Math.ceil(dt / 0.0125)), h = dt / n; n > 0; n--) { const hit = slStep1(seed, b, steer, h); if (hit) return hit; }
    return null;
  }
  function slStep1(seed, b, steer, dt) {
    b.v = Math.min(SL.VMAX, b.v + SL.ACC * dt * (1 + b.z / 900)); b.z += b.v * dt;
    b.vx += (steer * SL.STEER - b.vx) * Math.min(1, dt * 10); b.x += b.vx * dt;
    const zi = Math.floor(b.z), f = b.z - zi, row = slR(seed, zi), nx = slR(seed, zi + 1), lx = b.x - row.off - (nx.off - row.off) * f + SL.HALF; // 跟画出来的斜边一样
    const on = (r, x) => { const l = Math.floor(x); return l >= 0 && l < SL.LANES && r.tiles[l]; }, E = 0.16; // 球只擦到边不算掉：左右前后都宽一点
    if (!on(row, lx - E) && !on(row, lx + E) && !(f < E && zi > 0 && on(slR(seed, zi - 1), lx)) && !(f > 1 - E && on(nx, lx))) return 'hole';
    const u = lx - Math.floor(lx); if (row.blocks.includes(Math.floor(lx)) && u > 0.06 && u < 0.94 && f > 0.22 && f < 0.88) return 'block';
    return null;
  }
  function slFrame() {
    const G = S && S.phase === 'play' && S.game === 'slope' && S.g; if (!G || !sl) return;
    const now = performance.now(), dt = Math.min(0.04, (now - sl.last) / 1000); sl.last = now;
    const el = fx.tk('slope:' + G.seed) / 1000 - 3.2, inG = G.ids.includes(me.id), m = sl.me;
    if (inG && el >= 0 && !m.dead && !(now < m.hold)) {
      const steer = (sl.kr || sl.dir > 0 ? 1 : 0) - (sl.kl || sl.dir < 0 ? 1 : 0);
      const hit = slStep(G.seed, m, steer, dt); m.roll += m.v * dt;
      if (hit) { m.dead = hit; m.fall = 0; sfx[hit === 'block' ? 'boom' : 'die'](); fx.vib(hit === 'block' ? [120, 40, 200] : 300); if (hit === 'block') fx.shake('#slcv'); slSave(G, Math.floor(m.z)); }
      rel.put('slope:' + sl.key, () => ({ z: m.z, x: m.x, v: m.v, dead: m.dead }), hit);
      if (now - sl.sent > 150) { sl.sent = now; bcast({ t: 'sl', id: me.id, z: Math.round(m.z * 10) / 10, x: Math.round(m.x * 100) / 100, d: m.dead ? 1 : 0 }); }
    }
    if (m.dead) { m.fall += dt; if (m.dead === 'hole') m.y = -m.fall * m.fall * 9; }
    // 房主：电脑球
    if (role === 'host' && el >= 0) for (const [id, b] of Object.entries(sl.bots)) { const o = sl.others[id]; if (o && o.z > b.z + 2) { b.z = o.z; b.x = o.x; b.dead = (G.res || {})[id] != null ? 'hole' : false; } /* 刚接手当房主：从大家看到的位置接下去，不是从起点重来 */ if (b.dead) continue; const ahead = [1, 2, 3, 4].map(k => slR(G.seed, Math.floor(b.z) + k)); const row = ahead[Math.min(3, Math.floor(b.v / 8))], cur = slR(G.seed, Math.floor(b.z)); let best = null, bd = 99; row.tiles.forEach((t, l) => { if (!t || row.blocks.includes(l)) return; const x = l - SL.HALF + 0.5 + row.off, d = Math.abs(x - b.x); if (d < bd) { bd = d; best = x; } }); const want = sl.v2 ? slBot(row, b.x) : best == null ? b.x : best; const steer = Math.random() > b.skill * 1.03 ? (Math.random() < 0.5 ? -1 : 1) : Math.abs(want - b.x) < 0.15 ? 0 : Math.sign(want - b.x); const hit = slStep(G.seed, b, steer, dt); if (hit) { b.dead = hit; slSave(G, Math.floor(b.z), id); } if (!b.sent || now - b.sent > 200) { b.sent = now; bcast({ t: 'sl', id, z: Math.round(b.z * 10) / 10, x: Math.round(b.x * 100) / 100, d: b.dead ? 1 : 0 }); } sl.others[id] = { z: b.z, x: b.x, d: !!b.dead }; }
    slDraw(G, el);
  }
  function slSave(G, dist, id) { id = id || me.id; saveSure(st => (st.g.seed !== G.seed ? false : slOut(st, id, dist))); }
  function slOut(st, id, dist) { const g = st.g; if (g.ph !== 'play' || (g.res || {})[id] != null) return false; g.res = { ...(g.res || {}), [id]: dist }; if (g.ids.every(x => g.res[x] != null)) { g.ph = 'over'; const rk = g.ids.slice().sort((a, b) => g.res[b] - g.res[a]); award(st, rk); st.slopeBest = Math.max(st.slopeBest || 0, g.res[rk[0]]); g.best = st.slopeBest; } }
  function slDraw(G, el) {
    const cv = sl.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const m = sl.me, camZ = m.z - 4.2, camX = m.x * 0.85, hor = H * 0.34, F = Math.min(W, H * 1.2) * 0.9;
    const P = (x, y, z) => { const dz = Math.max(0.05, z - camZ); return [W / 2 + ((x - camX) * F) / dz, hor + ((SL.CAMH - y) * F) / dz]; };
    // 天空
    const sky = ctx.createLinearGradient(0, 0, 0, hor); sky.addColorStop(0, '#05010f'); sky.addColorStop(1, '#2a0a3a'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0a0412'; ctx.fillRect(0, hor, W, H - hor);
    ctx.strokeStyle = 'rgba(255,60,180,.25)'; ctx.lineWidth = 1; for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * W * 0.15, H); ctx.lineTo(W / 2 + i * 8, hor); ctx.stroke(); }
    // 跑道：从远画到近
    const z0 = Math.floor(camZ) + 1, z1 = z0 + SL.VIEW;
    for (let z = z1; z >= z0; z--) {
      const row = slR(G.seed, z), fade = 1 - (z - camZ) / SL.VIEW;
      for (let l = 0; l < SL.LANES; l++) {
        if (!row.tiles[l]) continue; const x0 = l - SL.HALF + row.off, x1 = x0 + 1, next = slR(G.seed, z + 1), nx = next.off - row.off;
        const a = P(x0, 0, z), b = P(x1, 0, z), c = P(x1 + nx, 0, z + 1), d = P(x0 + nx, 0, z + 1);
        ctx.fillStyle = `rgba(${20 + 30 * fade},${180 * fade + 40},${90 * fade + 30},1)`; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = `rgba(160,255,190,${0.55 * fade + 0.1})`; ctx.lineWidth = 1.2; ctx.stroke();
      }
      for (const l of row.blocks) { // 红色方块
        const x0 = l - SL.HALF + row.off + 0.12, x1 = x0 + 0.76, zz = z + 0.25, h = 0.7;
        const fa = P(x0, 0, zz), fb = P(x1, 0, zz), fc = P(x1, h, zz), fd = P(x0, h, zz), ta = P(x0, h, zz + 0.6), tb = P(x1, h, zz + 0.6);
        ctx.fillStyle = '#ff2a6d'; ctx.beginPath(); ctx.moveTo(...fd); ctx.lineTo(...fc); ctx.lineTo(...tb); ctx.lineTo(...ta); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c4004c'; ctx.beginPath(); ctx.moveTo(...fa); ctx.lineTo(...fb); ctx.lineTo(...fc); ctx.lineTo(...fd); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ff9cc4'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      // 别人的影子球
      for (const [id, o] of Object.entries(sl.others)) { if (o.d || Math.floor(o.z) !== z || id === me.id || o.z - camZ < 2.2) continue; const [bx, by] = P(o.x, 0.35, o.z), r = (0.35 * F) / Math.max(0.3, o.z - camZ); ctx.globalAlpha = 0.5; ctx.fillStyle = pcolor(id); ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.font = `700 ${clamp(Math.round(r * 0.6), 9, 14)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(pname(id).slice(0, 4), bx, by - r - 4); }
    }
    // 我的球
    if (G.ids.includes(me.id)) { const [bx, by] = P(m.x, 0.35 + (m.y || 0), m.z), r = (0.35 * F) / Math.max(0.3, m.z - camZ); const gl = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r); gl.addColorStop(0, '#eaffef'); gl.addColorStop(1, '#19d36b'); ctx.shadowColor = '#3dff8f'; ctx.shadowBlur = 18; ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(bx, by, r * (m.dead === 'block' ? 1 + m.fall : 1), 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(0,80,30,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(bx, by, r * Math.abs(Math.cos(m.roll * 2)), r, 0, 0, 7); ctx.stroke(); }
    // 上面：距离 + 排名
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'; ctx.font = '900 22px sans-serif'; ctx.fillText(`${Math.floor(m.z)} m`, 12 + nzAt(0), 10); ctx.font = '700 12px sans-serif'; ctx.fillStyle = '#9ff'; ctx.fillText(`速度 ${Math.round(m.v * 3.6)} km/h`, 12 + nzAt(0), 36);
    const list = [[me.id, m.z, m.dead], ...Object.entries(sl.others).map(([id, o]) => [id, o.z, o.d])].filter(([id]) => G.ids.includes(id)).sort((a, b) => b[1] - a[1]);
    ctx.textAlign = 'right'; list.slice(0, 6).forEach(([id, z, d], i) => { ctx.fillStyle = id === me.id ? '#ffe08a' : '#fff'; ctx.font = '700 12px sans-serif'; ctx.fillText(`${i + 1}. ${pname(id).slice(0, 6)} ${Math.floor(z)}m${d ? ' 💀' : ''}`, W - 10 - nzAt(1), 10 + i * 16); });
    if (el < 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 80px sans-serif'; ctx.fillStyle = '#3dff8f'; ctx.fillText(Math.ceil(-el), W / 2, H * 0.5); ctx.font = '700 14px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('按住左边 / 右边闪开红色方块和洞', W / 2, H * 0.5 + 60); }
    if (m.dead) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, H * 0.4, W, 70); ctx.fillStyle = '#fff'; ctx.font = '900 24px sans-serif'; ctx.fillText(`${m.dead === 'block' ? '💥 撞到了' : '🕳️ 掉下去了'}　${Math.floor(m.z)} m`, W / 2, H * 0.4 + 26); ctx.font = '700 13px sans-serif'; ctx.fillText('等其他人滚完…', W / 2, H * 0.4 + 52); }
  }
  GAMES.slope = {
    icon: '🟢', name: '滚球冲冲冲', sub: '球越滚越快，闪开障碍，看谁最远', how: '大家同一条跑道。球会一直往前滚，越来越快。按住左边或右边闪开红色方块，不要掉进洞、不要滚出跑道。你看得到别人的影子球。最后看谁滚最远。（横过来玩更爽）', tags: ['动作'], color: '#19d36b', min: 1, max: 12, chips: false, full: true, fresh: true,
    start(st, ids) { return { ids, seed: Math.floor(Math.random() * 1e6), tv: 2, ph: 'play', res: {}, t0: Date.now(), best: st.slopeBest || 0 }; },
    view: st => st.g, stop: slStop,
    onMsg(m) { if (sl && m.t === 'sl' && m.id !== me.id) sl.others[m.id] = { z: m.z, x: m.x, d: !!m.d }; },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over';
      const end = done ? `<div class="endcard"><h3>🟢 ${esc(pname(Object.keys(g.res).sort((a, b) => g.res[b] - g.res[a])[0]))} 滚最远</h3><div class="sub">房间纪录 ${V.slopeBest || 0} m</div>${g.ids.slice().sort((a, b) => g.res[b] - g.res[a]).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.res[id]} m</b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="slAgain">再滚一次</button><button class="btn" id="slLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="slcv">${end}</div>${inG && !done ? '<div class="sl-pad"><button class="sl-b" id="slL">◀</button><button class="sl-b" id="slR">▶</button></div>' : ''}`,
        bind() {
          const s = slSetup(V), cv = $('#slcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild); on('slAgain', lobby.start); on('slLobby', lobby.toLobby);
          const hold = (id, d) => { const b = $(id); if (!b) return; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} s.dir = d; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (s.dir === d) s.dir = 0; b.classList.remove('on'); }; };
          hold('#slL', -1); hold('#slR', 1);
          // 点画面左半边 / 右半边也可以
          s.canvas.onpointerdown = e => { const r = s.canvas.getBoundingClientRect(); s.dir = e.clientX < r.left + r.width / 2 ? -1 : 1; try { s.canvas.setPointerCapture(e.pointerId); } catch {} }; s.canvas.onpointerup = s.canvas.onpointercancel = () => (s.dir = 0);
          if (done && fx.once('sldone:' + g.seed)) { const top = Object.keys(g.res).sort((a, b) => g.res[b] - g.res[a])[0]; top === V.you ? (sfx.big(), fx.confetti()) : sfx.lose(); }
        },
      };
    },
  };

  // ═════════ 天台大乱斗（跳 + 打）═════════
  // 城市天台上跳来跳去互打。被打越多（%越高）就飞越远，掉下天台扣一条命。最后还有命的赢。
  // 网络：每人自己算自己的身体；打中别人时送「击中」给对方，对方自己飞出去（被打的人说了算）。电脑由房主算。
  const BR = { G: 2300, SPD: 360, JMP: 860, JMP2: 760, W: 1600, DEAD: 1150, LIVES: 3, PCD: 0.32, REACH: 62, PW: 26, PH: 56, INV: 2 };
  const BR_PLAT = [[-40, 340, 640, 1], [380, 260, 540, 1], [720, 230, 660, 1], [1010, 280, 580, 1], [1360, 290, 620, 1], [170, 150, 450, 0], [560, 170, 400, 0], [890, 150, 470, 0], [1190, 170, 410, 0], [760, 120, 290, 0]];
  let br = null;
  function brStop() { if (br) { cancelAnimationFrame(br.raf); window.removeEventListener('keydown', br.kd); window.removeEventListener('keyup', br.ku); br = null; } }
  const brSpawn = i => ({ x: 200 + ((i * 337) % 1200), y: 150, vx: 0, vy: 0, face: 1, air: 0, jumps: 0, dmg: 0, inv: BR.INV, punch: 0, pcd: 0, gun: 0, kx: 0 });
  function brSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (br && br.key === key) return br; brStop();
    br = { key, canvas: document.createElement('canvas'), me: brSpawn(g.ids.indexOf(me.id)), pos: {}, bots: {}, bul: [], crates: {}, keys: {}, last: performance.now(), sent: 0, hitBy: null, fx: [], nextCrate: 9 };
    g.ids.forEach((id, i) => { br.pos[id] = brSpawn(i); if (isBot(id)) br.bots[id] = { ...brSpawn(i), think: 0, tgt: null }; });
    const old = rel.get('brawl:' + key); if (old) for (const id in old) { const p = id === me.id ? br.me : br.bots[id]; if (p) [p.x, p.y, p.dmg] = old[id]; } // 重开网页：受伤 % 和位置接着，不会满血
    br.kd = e => { br.keys[e.key] = 1; if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') { br.jumpQ = 1; e.preventDefault(); } if (e.key === 'j' || e.key === 'f') br.hitQ = 1; };
    br.ku = e => { delete br.keys[e.key]; };
    window.addEventListener('keydown', br.kd); window.addEventListener('keyup', br.ku);
    const loop = () => { if (!br || br.key !== key) return; brFrame(); br.raf = requestAnimationFrame(loop); }; br.raf = requestAnimationFrame(loop);
    return br;
  }
  function brPhys(p, dir, jump, dt) { // 一个人走一步：走路、跳、重力、站在天台上
    const ctrl = p.kx > 0 ? 0.25 : 1; p.kx = Math.max(0, p.kx - dt);
    const tv = dir * BR.SPD; p.vx += (tv - p.vx) * Math.min(1, dt * (p.air ? 6 : 14) * ctrl);
    if (jump && p.jumps < 2) { p.vy = -(p.jumps ? BR.JMP2 : BR.JMP); p.jumps++; p.air = 1; }
    const oy = p.y; p.vy += BR.G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.air = 1;
    if (p.vy >= 0) for (const [x, w, top] of BR_PLAT) if (p.x > x - 6 && p.x < x + w + 6 && oy <= top + 1 && p.y >= top) { p.y = top; p.vy = 0; p.air = 0; p.jumps = 0; break; }
    if (dir) p.face = dir;
    p.inv = Math.max(0, p.inv - dt); p.punch = Math.max(0, p.punch - dt); p.pcd = Math.max(0, p.pcd - dt);
  }
  const brOut = p => p.y > BR.DEAD || p.x < -380 || p.x > BR.W + 380 || p.y < -900;
  function brKnock(p, from, dmg, kb) { if (p.inv > 0) return; p.dmg += dmg; const k = (kb || 260) + p.dmg * 7.5; p.vx = from * k; p.vy = -(220 + p.dmg * 4.2); p.kx = 0.25 + p.dmg / 300; p.air = 1; }
  function brAttack(att, G, isBotAtt, by) { // 拳头 / 子弹：找前面的人
    const res = []; for (const id of G.ids) { if (id === by || !(G.lives[id] > 0)) continue; const t = id === me.id ? br.me : br.bots[id] || br.pos[id]; if (!t) continue; const dx = (t.x - att.x) * att.face, dy = Math.abs(t.y - att.y); if (dx > -8 && dx < BR.REACH && dy < 46) res.push(id); } return res;
  }
  function brHitSend(to, from, dmg, kb) { if (to === me.id) { brKnock(br.me, from, dmg, kb); br.hitBy = null; return; } if (br.bots[to] && role === 'host') { brKnock(br.bots[to], from, dmg, kb); return; } bcast({ t: 'bh', to, f: from, d: dmg, k: kb, by: me.id }); }
  function brNet(p, m) { // 别人的位置：记下「要去哪里」和速度，画的时候顺顺地追过去（不会一格一格跳）
    const now = performance.now(), dtn = Math.min(0.4, Math.max(0.02, (now - (p.nt || now - 60)) / 1000));
    if (p.tx != null && Math.hypot(m.x - p.tx, m.y - p.ty) < 500) { p.nvx = (m.x - p.tx) / dtn; p.nvy = (m.y - p.ty) / dtn; } else { p.nvx = p.nvy = 0; p.x = m.x; p.y = m.y; }
    p.tx = m.x; p.ty = m.y; p.nt = now;
  }
  function brSmooth(dt) { const now = performance.now(); for (const [id, p] of Object.entries(br.pos)) { if (id === me.id || p.tx == null || (br.bots[id] && role === 'host')) continue; const age = Math.min(0.12, (now - p.nt) / 1000), gx = p.tx + (p.nvx || 0) * age, gy = p.ty + (p.nvy || 0) * age, k = Math.min(1, dt * 22); p.x += (gx - p.x) * k; p.y += (gy - p.y) * k; if (p.hitT > 0) p.hitT -= dt; } }
  function brFrame() {
    const G = S && S.phase === 'play' && S.game === 'brawl' && S.g; if (!G || !br) return;
    const now = performance.now(), dt = Math.min(0.033, (now - br.last) / 1000); br.last = now;
    if (br.stop > 0) { br.stop -= dt; brDraw(G, fx.tk('brawl:' + G.seed) / 1000 - 3.2); return; } // 打中的一瞬间停一下，才有「打到」的感觉
    brSmooth(dt); br.shk = Math.max(0, (br.shk || 0) - dt);
    const el = fx.tk('brawl:' + G.seed) / 1000 - 3.2, inG = G.ids.includes(me.id), alive = inG && G.lives[me.id] > 0, m = br.me, run = el >= 0 && G.ph === 'play';
    if (run) rel.put('brawl:' + br.key, () => Object.fromEntries([[me.id, br.me], ...Object.entries(br.bots)].map(([id, p]) => [id, [Math.round(p.x), Math.round(p.y), Math.round(p.dmg)]])));
    if (alive && run) {
      const kd = br.keys, dir = (kd.ArrowRight || kd.d || br.dir > 0 ? 1 : 0) - (kd.ArrowLeft || kd.a || br.dir < 0 ? 1 : 0);
      brPhys(m, dir, br.jumpQ, dt); if (br.jumpQ) sfx.tap(); br.jumpQ = 0;
      if (br.hitQ && !m.pcd) { m.pcd = BR.PCD; m.punch = 0.16; br.hitQ = 0; if (m.gun > 0) { m.gun--; const b = { x: m.x + m.face * 20, y: m.y - 32, vx: m.face * 1300, by: me.id, t: 0 }; br.bul.push(b); bcast({ t: 'bb', x: Math.round(b.x), y: Math.round(b.y), vx: b.vx, by: me.id }); sfx.shoot(); } else { const hits = brAttack(m, G, false, me.id); hits.forEach(id => { brHitSend(id, m.face, 9, 240); const t = br.pos[id]; if (t && !br.bots[id]) { t.hitT = 0.18; if (t.tx != null) { t.x += m.face * 26; t.y -= 10; } } }); if (hits.length) { sfx.hit(); fx.vib(40); br.stop = 0.07; br.shk = 0.2; br.fx.push({ x: m.x + m.face * 46, y: m.y - 36, t: 0, big: 1 }); } else sfx.whoosh(); } bcast({ t: 'bp', id: me.id }); } br.hitQ = 0;
      // 捡箱子
      for (const [cid, c] of Object.entries(br.crates)) if (!c.taken && Math.abs(c.x - m.x) < 34 && Math.abs(c.y - m.y) < 50) { c.taken = 1; if (role === 'host') brPick(cid, me.id); else bcast({ t: 'bk', c: cid, by: me.id }); }
      if (brOut(m)) { sfx.die(); fx.vib(300); const by = m.lastBy; Object.assign(m, brSpawn(Math.floor(Math.random() * 6)), { x: 800, y: -100 }); saveOne(st => { const g = st.g; if (g.ph !== 'play' || !(g.lives[me.id] > 0)) return false; g.lives[me.id]--; if (by && by !== me.id) g.ko[by] = (g.ko[by] || 0) + 1; brEnd(st); }); }
      if (now - br.sent > 40) { br.sent = now; bcast({ t: 'bm', id: me.id, x: Math.round(m.x), y: Math.round(m.y), f: m.face, d: Math.round(m.dmg), p: m.punch > 0 ? 1 : 0, a: m.air, g: m.gun, i: m.inv > 0 ? 1 : 0 }); }
    }
    // 子弹
    for (const b of br.bul) { b.x += b.vx * dt; b.t += dt; if (b.by === me.id || (role === 'host' && br.bots[b.by])) for (const id of G.ids) { if (id === b.by || !(G.lives[id] > 0)) continue; const t = id === me.id ? m : br.bots[id] || br.pos[id]; if (t && Math.abs(t.x - b.x) < 20 && b.y > t.y - BR.PH && b.y < t.y) { b.t = 9; const att = br.bots[b.by] || m; if (br.bots[b.by]) { if (id === me.id) brKnock(m, Math.sign(b.vx), 6, 200); else if (br.bots[id]) brKnock(br.bots[id], Math.sign(b.vx), 6, 200); else bcast({ t: 'bh', to: id, f: Math.sign(b.vx), d: 6, k: 200, by: b.by }); } else brHitSend(id, Math.sign(b.vx), 6, 200); sfx.hit(); break; } } }
    br.bul = br.bul.filter(b => b.t < 1.4);
    if (role === 'host') for (const id of G.ids) if (isBot(id) && !br.bots[id]) { const p = br.pos[id] || brSpawn(0); br.bots[id] = { ...brSpawn(0), x: p.x, y: p.y, face: p.face || 1, dmg: p.dmg || 0, gun: p.g || 0, think: 0, tgt: null }; } // 刚接手当房主：电脑换我来算（从大家看到的位置接下去）
    if (role === 'host' && run) brBots(G, dt, now, el);
    brDraw(G, el);
  }
  function brPick(cid, by) { const c = br.crates[cid]; if (!c || c.won) return; c.won = by; c.taken = 1; bcast({ t: 'bw', c: cid, by, k: c.k }); brGive(by, c.k); }
  function brGive(by, k) { const p = by === me.id ? br.me : br.bots[by]; if (!p) return; if (k === 'gun') { p.gun = 6; } else if (k === 'heal') p.dmg = Math.max(0, p.dmg - 40); else if (k === 'boot') { p.inv = 4; } if (by === me.id) { sfx.ok(); fx.toast(k === 'gun' ? '🔫 拿到枪！按「打」开枪（6 发）' : k === 'heal' ? '❤️ 伤害 -40%' : '⭐ 无敌 4 秒'); } }
  function brBots(G, dt, now, el) {
    for (const [id, b] of Object.entries(br.bots)) {
      if (!(G.lives[id] > 0)) continue;
      b.think -= dt; if (b.think <= 0) { b.think = 0.3 + Math.random() * 0.3; const live = G.ids.filter(o => o !== id && G.lives[o] > 0); b.tgt = live.map(o => [o, o === me.id ? br.me : br.bots[o] || br.pos[o]]).filter(([, p]) => p).sort((x, y) => Math.abs(x[1].x - b.x) - Math.abs(y[1].x - b.x))[0]; }
      let dir = 0, jump = 0; const t = b.tgt && b.tgt[1];
      if (t) { const dx = t.x - b.x; dir = Math.abs(dx) > 40 ? Math.sign(dx) : 0; if (t.y < b.y - 60 && !b.air && Math.random() < 0.08) jump = 1; if (Math.abs(dx) < 50 && Math.abs(t.y - b.y) < 40 && !b.pcd && Math.random() < 0.25) { b.face = Math.sign(dx) || b.face; b.pcd = BR.PCD * 1.4; b.punch = 0.16; brAttack(b, G, true, id).forEach(v => { if (v === me.id) { brKnock(br.me, b.face, 9, 240); br.me.lastBy = id; } else if (br.bots[v]) { brKnock(br.bots[v], b.face, 9, 240); br.bots[v].lastBy = id; } else bcast({ t: 'bh', to: v, f: b.face, d: 9, k: 240, by: id }); }); bcast({ t: 'bp', id }); } }
      // 前面没地板就跳
      if (!b.air && dir) { const ahead = b.x + dir * 60; if (!BR_PLAT.some(([x, w, top]) => ahead > x && ahead < x + w && top >= b.y - 5 && top < b.y + 200)) jump = 1; }
      if (b.x < 120) dir = 1; if (b.x > BR.W - 120) dir = -1;
      if (b.air && b.vy > 300 && b.jumps < 2 && b.y > 600) jump = 1;
      brPhys(b, dir, jump, dt);
      if (brOut(b)) { const by = b.lastBy; Object.assign(b, brSpawn(3), { x: 800, y: -100 }); saveOne(st => { const g = st.g; if (g.ph !== 'play' || !(g.lives[id] > 0)) return false; g.lives[id]--; if (by) g.ko[by] = (g.ko[by] || 0) + 1; brEnd(st); }); }
      br.pos[id] = b;
      if (!b.sent || now - b.sent > 50) { b.sent = now; bcast({ t: 'bm', id, x: Math.round(b.x), y: Math.round(b.y), f: b.face, d: Math.round(b.dmg), p: b.punch > 0 ? 1 : 0, a: b.air, g: b.gun, i: b.inv > 0 ? 1 : 0 }); }
    }
    // 箱子从天上掉
    if (el > br.nextCrate) { br.nextCrate = el + 7 + Math.random() * 5; const p = kt.pick(BR_PLAT), cid = 'c' + Math.floor(el * 10), k = kt.pick(['gun', 'gun', 'heal', 'boot']); const c = { x: p[0] + 30 + Math.random() * (p[1] - 60), y: p[2], k }; br.crates[cid] = c; bcast({ t: 'bc', c: cid, x: Math.round(c.x), y: c.y, k }); }
    for (const [cid, c] of Object.entries(br.crates)) if (!c.taken) for (const [id, b] of Object.entries(br.bots)) if (G.lives[id] > 0 && Math.abs(c.x - b.x) < 34 && Math.abs(c.y - b.y) < 50) brPick(cid, id);
  }
  function brEnd(st) { const g = st.g, live = g.ids.filter(id => g.lives[id] > 0); if (live.length > 1 || g.ids.length < 2 && live.length) return; g.ph = 'over'; g.win = live[0] || null; const rk = g.ids.slice().sort((a, b) => (g.lives[b] || 0) - (g.lives[a] || 0) || (g.ko[b] || 0) - (g.ko[a] || 0)); g.rank = rk; award(st, rk); }
  function brDraw(G, el) {
    const cv = br.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 镜头：包住全部活着的人
    const ps = G.ids.filter(id => G.lives[id] > 0).map(id => (id === me.id ? br.me : br.pos[id])).filter(Boolean);
    let x0 = Math.min(...ps.map(p => p.x)) - 220, x1 = Math.max(...ps.map(p => p.x)) + 220, y0 = Math.min(...ps.map(p => p.y)) - 260, y1 = Math.max(...ps.map(p => p.y)) + 200; if (x1 - x0 < 760) { const c = (x0 + x1) / 2; x0 = c - 380; x1 = c + 380; } if (y1 - y0 < 520) { const c = (y0 + y1) / 2; y0 = c - 260; y1 = c + 260; }
    const sc = Math.min(W / (x1 - x0), H / (y1 - y0), 1.3), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    br.cam = br.cam || { sc, cx, cy }; br.cam.sc += (sc - br.cam.sc) * 0.08; br.cam.cx += (cx - br.cam.cx) * 0.08; br.cam.cy += (cy - br.cam.cy) * 0.08;
    const shk = br.shk > 0 ? br.shk * 60 : 0, shx = (Math.random() - 0.5) * shk, shy = (Math.random() - 0.5) * shk;
    const S2 = br.cam.sc, X = x => W / 2 + (x - br.cam.cx) * S2 + shx, Y = y => H / 2 + (y - br.cam.cy) * S2 + shy;
    // 城市夜景（画一次存成图，跟着镜头慢慢移）
    { const bg = lk5City(W, H), ox = Math.max(0, Math.min(1, br.cam.cx / BR.W)) * (bg.width - W); lk5Blit(ctx, bg, -ox, 0, bg.width, bg.height); }
    // 天台
    for (const [x, w, top, big] of BR_PLAT) { if (big) { ctx.fillStyle = '#2b2d42'; ctx.fillRect(X(x), Y(top), w * S2, (1300 - top) * S2); ctx.fillStyle = '#ffd166'; for (let wx = x + 20; wx < x + w - 20; wx += 46) for (let wy = top + 40; wy < 1200; wy += 60) if (((wx * 7 + wy * 3) | 0) % 5) ctx.fillRect(X(wx), Y(wy), 18 * S2, 24 * S2); ctx.fillStyle = '#8d99ae'; ctx.fillRect(X(x) - 4, Y(top) - 6 * S2, w * S2 + 8, 10 * S2); } else { ctx.fillStyle = '#6c757d'; ctx.fillRect(X(x), Y(top), w * S2, 14 * S2); ctx.fillStyle = '#495057'; ctx.fillRect(X(x + 10), Y(top + 14), 6 * S2, 120 * S2); ctx.fillRect(X(x + w - 16), Y(top + 14), 6 * S2, 120 * S2); } }
    // 箱子
    for (const c of Object.values(br.crates)) if (!c.taken) { ctx.fillStyle = '#b07d3a'; ctx.fillRect(X(c.x - 18), Y(c.y - 36), 36 * S2, 36 * S2); ctx.font = `${Math.round(22 * S2)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.k === 'gun' ? '🔫' : c.k === 'heal' ? '❤️' : '⭐', X(c.x), Y(c.y - 18)); }
    // 子弹
    ctx.fillStyle = '#ffe066'; for (const b of br.bul) ctx.fillRect(X(b.x) - 6, Y(b.y) - 2, 12, 4);
    lk5BrWarm(br, G.ids, 84 * 1.35 * dpr * Math.min(W / 760, H / 520, 1.3)); // 镜头最近的时候的大小
    // 人
    for (const id of G.ids) { if (!(G.lives[id] > 0)) continue; const p = id === me.id ? br.me : br.pos[id]; if (!p) continue; const x = X(p.x), y = Y(p.y), s = S2 * 1.35, f = p.face || 1;
      const prot = id === me.id ? p.inv > 0 : role === 'host' && br.bots[id] ? br.bots[id].inv > 0 : !!p.i; // 只有「刚复活 / 无敌」才闪，平时是实心的
      ctx.globalAlpha = prot ? 0.72 + 0.28 * Math.sin(performance.now() / 60) : 1;
      if (prot) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 38 * s, 40 * s, 0, 7); ctx.stroke(); }
      lk5BrMan(ctx, id, p, x, y, s, p.punch > 0 || p.p, el < 0 ? 2 : 1);
      if (p.gun > 0 || p.g > 0) { ctx.font = `${Math.round(18 * s)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🔫', x + f * 22 * s, y - 34 * s); }
      ctx.globalAlpha = 1; const dmg = Math.round(p.dmg != null ? p.dmg : p.d || 0); ctx.font = `800 ${Math.max(10, Math.round(13 * s))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const tag = `${id === me.id ? '我' : pname(id).slice(0, 5)} ${dmg}%`; ctx.strokeText(tag, x, y - 76 * s); ctx.fillStyle = dmg > 100 ? '#ff6b6b' : dmg > 50 ? '#ffd166' : '#fff'; ctx.fillText(tag, x, y - 76 * s); ctx.textBaseline = 'middle'; }
    for (const e of br.fx) { e.t += 0.03; ctx.globalAlpha = Math.max(0, 1 - e.t * 2); if (e.big) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), (14 + e.t * 110) * S2, 0, 7); ctx.stroke(); } ctx.font = `900 ${Math.round((e.big ? 44 : 26) * S2)}px sans-serif`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText('💥', X(e.x), Y(e.y)); } ctx.globalAlpha = 1; br.fx = br.fx.filter(e => e.t < 0.5);
    // 上面：命
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '700 12px sans-serif'; G.ids.forEach((id, i) => { ctx.fillStyle = pcolor(id); ctx.fillText(`${pname(id).slice(0, 5)} ${'❤️'.repeat(Math.max(0, G.lives[id] || 0))}${(G.ko || {})[id] ? ' 💀' + G.ko[id] : ''}`, 8 + nzAt(0) + (i % 3) * ((W - nzAt(0) - nzAt(1)) / 3), 6 + Math.floor(i / 3) * 16); });
    if (br.red > 0) { br.red -= 0.016; ctx.fillStyle = `rgba(255,40,40,${Math.min(0.35, br.red)})`; ctx.fillRect(0, 0, W, H); }
    if (el < 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 80px sans-serif'; ctx.fillStyle = '#ffd166'; ctx.fillText(Math.ceil(-el), W / 2, H / 2); }
    if (G.ids.includes(me.id) && !(G.lives[me.id] > 0) && G.ph === 'play') { ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '900 20px sans-serif'; ctx.fillText('💀 你出局了，在旁边看', W / 2, H * 0.3); }
  }
  GAMES.brawl = {
    icon: '🥊', name: '天台大乱斗', sub: '城市天台上跳来跳去互打', how: '大家在城市天台上，◀ ▶ 走路，「跳」可以跳两段，「打」出拳。被打越多（头上的 % 越高）就会飞越远，掉下天台扣一条命。天上会掉箱子：🔫 枪、❤️ 补血、⭐ 无敌。每人 3 条命，最后还活着的赢。横过来玩更好打！', tags: ['动作', '派对'], color: '#ef476f', min: 1, max: 8, chips: false, full: true, fresh: true,
    start(st, ids) { ids = ids.slice(); let k = 0; while (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); } return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', lives: Object.fromEntries(ids.map(id => [id, BR.LIVES])), ko: {}, t0: Date.now() }; },
    view: st => st.g, stop: brStop,
    onMsg(m) {
      if (!br) return;
      if (m.t === 'bm' && role !== 'host' && br.bots[m.id]) delete br.bots[m.id]; // 电脑是房主在算，别人只是照着画
      if (m.t === 'bm' && m.id !== me.id && !br.bots[m.id]) { const p = br.pos[m.id] || (br.pos[m.id] = {}); brNet(p, m); Object.assign(p, { face: m.f, d: m.d, dmg: m.d, p: m.p, air: m.a, g: m.g, i: m.i, inv: 0 }); }
      if (m.t === 'bm' && role !== 'host' && br.bots[m.id] === undefined && m.id.startsWith('bot')) { const p = br.pos[m.id] || (br.pos[m.id] = {}); brNet(p, m); Object.assign(p, { face: m.f, dmg: m.d, p: m.p, g: m.g, i: m.i, inv: 0 }); }
      if (m.t === 'bh') { if (m.to === me.id) { brKnock(br.me, m.f, m.d, m.k); br.me.lastBy = m.by; sfx.hit(); fx.vib(70); br.shk = 0.28; br.red = 0.25; br.fx.push({ x: br.me.x, y: br.me.y - 40, t: 0, big: 1 }); } else if (role === 'host' && br.bots[m.to]) { brKnock(br.bots[m.to], m.f, m.d, m.k); br.bots[m.to].lastBy = m.by; } }
      if (m.t === 'bb') br.bul.push({ x: m.x, y: m.y, vx: m.vx, by: m.by, t: 0 });
      if (m.t === 'bp') sfx.tap();
      if (m.t === 'bc') br.crates[m.c] = { x: m.x, y: m.y, k: m.k };
      if (m.t === 'bk' && role === 'host') brPick(m.c, m.by);
      if (m.t === 'bw') { const c = br.crates[m.c]; if (c) { c.taken = 1; c.won = m.by; } if (m.by === me.id) brGive(me.id, m.k); }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over';
      const end = done ? `<div class="endcard"><h3>🥊 ${g.win ? esc(pname(g.win)) + ' 赢了' : '平手'}</h3>${(g.rank || []).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${'❤️'.repeat(Math.max(0, g.lives[id] || 0))} 打下 ${g.ko[id] || 0} 次</b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="brAgain">再打一局</button><button class="btn" id="brLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="brcv">${end}</div>${inG && !done ? '<div class="br-pad"><div class="br-l"><button class="br-b" id="brL">◀</button><button class="br-b" id="brR">▶</button></div><div class="br-r"><button class="br-b jump" id="brJ">⤴<small>跳</small></button><button class="br-b hit" id="brH">👊<small>打</small></button></div></div>' : ''}`,
        bind() {
          const s = brSetup(V), cv = $('#brcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild); on('brAgain', lobby.start); on('brLobby', lobby.toLobby);
          const hold = (id, d) => { const b = $(id); if (!b) return; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} s.dir = d; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (s.dir === d) s.dir = 0; b.classList.remove('on'); }; };
          hold('#brL', -1); hold('#brR', 1);
          const tap = (id, f) => { const b = $(id); if (b) b.onpointerdown = e => { e.preventDefault(); f(); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); }; };
          tap('#brJ', () => (s.jumpQ = 1)); tap('#brH', () => (s.hitQ = 1));
          if (done && fx.once('brdone:' + g.seed)) g.win === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };

  // ═════════ 篮球传奇 ═════════
  // 侧面看的篮球，红队对蓝队（1v1 / 2v2 / 3v3）。按住「投」看力量条，在绿色区放手最准。空中靠近篮框会扣篮。没球的时候「抢」可以抄球，「跳」可以盖帽。
  // 网络：每人自己算自己走路跳；球由房主算（谁拿球、投出去飞到哪、进没进），0.05 秒广播一次。
  const KB = { W: 1400, FLOOR: 600, SPD: 340, JMP: 860, G: 2300, RIMY: 330, RIMR: 36, HOOP: [110, 1290], WIN: 11, TIME: 150, THREE: 430 };
  let kb = null;
  function kbStop() { if (kb) { cancelAnimationFrame(kb.raf); window.removeEventListener('keydown', kb.kd); window.removeEventListener('keyup', kb.ku); kb = null; } }
  const kbTeam = (g, id) => (g.red.includes(id) ? 0 : 1); // 红队往右边篮框攻（HOOP[1]）
  function kbSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (kb && kb.key === key) return kb; kbStop();
    kb = { key, canvas: document.createElement('canvas'), pos: {}, bots: {}, ball: { h: null, x: 700, y: 200, vx: 0, vy: 0, shot: null }, me: null, last: performance.now(), sent: 0, snap: 0, keys: {}, charge: null, fx: [], cd: 0 };
    g.ids.forEach(id => { const t = kbTeam(g, id), p = { x: t ? 900 + Math.random() * 200 : 300 + Math.random() * 200, y: KB.FLOOR, vx: 0, vy: 0, face: t ? -1 : 1, air: 0 }; kb.pos[id] = p; if (isBot(id)) kb.bots[id] = { ...p, think: 0, scd: 0 }; if (id === me.id) kb.me = { ...p }; });
    kbReset(g, Math.random() < 0.5 ? 0 : 1);
    kb.kd = e => { kb.keys[e.key] = 1; if (e.key === 'ArrowUp' || e.key === 'w') { kb.jumpQ = 1; e.preventDefault(); } if (e.key === ' ' && kb.charge == null) { kb.charge = performance.now(); e.preventDefault(); } };
    kb.ku = e => { delete kb.keys[e.key]; if (e.key === ' ') kbRelease(); };
    window.addEventListener('keydown', kb.kd); window.addEventListener('keyup', kb.ku);
    const loop = () => { if (!kb || kb.key !== key) return; kbFrame(); kb.raf = requestAnimationFrame(loop); }; kb.raf = requestAnimationFrame(loop);
    return kb;
  }
  function kbReset(g, team) { const b = kb.ball, ids = g.ids.filter(id => kbTeam(g, id) === team); b.h = kt.pick(ids); b.shot = null; b.vx = b.vy = 0; b.lock = 0.6; }
  const kbP = id => (id === me.id && kb.me ? kb.me : kb.bots[id] || kb.pos[id]);
  const kbPower = t0 => { const t = ((performance.now() - t0) / 900) % 2; return t > 1 ? 2 - t : t; }; // 0→1→0 来回
  function kbRelease() { if (!kb || kb.charge == null) return; const p = kbPower(kb.charge); kb.charge = null; const G = S.g, m = kb.me; if (!m || kb.ball.h !== me.id) return; const msg = { t: 'kt', id: me.id, x: Math.round(m.x), y: Math.round(m.y), p: Math.round(p * 100) / 100, air: m.air }; if (role === 'host') kbShoot(G, msg); else bcast(msg); sfx.whoosh(); }
  function kbAct() { // 「投/抢」按钮：有球 = 开始蓄力；没球 = 抢
    if (!kb.me) return; if (kb.ball.h === me.id) { kb.charge = performance.now(); return; }
    if (kb.cd > 0) return; kb.cd = 0.6; const msg = { t: 'kp', id: me.id, x: kb.me.x, y: kb.me.y }; if (role === 'host') kbSteal(S.g, msg); else bcast(msg); sfx.tap();
  }
  function kbPhys(p, dir, jump, dt) { p.vx += (dir * KB.SPD - p.vx) * Math.min(1, dt * 12); if (jump && !p.air) { p.vy = -KB.JMP; p.air = 1; } p.vy += KB.G * dt; p.x = clamp(p.x + p.vx * dt, 30, KB.W - 30); p.y += p.vy * dt; if (p.y >= KB.FLOOR) { p.y = KB.FLOOR; p.vy = 0; p.air = 0; } if (dir) p.face = dir; }
  function kbShoot(G, m) { // 房主：算出手
    const b = kb.ball; if (b.h !== m.id || G.ph !== 'play') return; const team = kbTeam(G, m.id), hx = KB.HOOP[1 - team === 0 ? 0 : 1] , tx = KB.HOOP[team ? 0 : 1];
    const sx = m.x + (tx > m.x ? 18 : -18), sy = m.y - 92, dist = Math.abs(tx - sx), three = Math.abs(tx - m.x) > KB.THREE;
    // 扣篮：在空中而且很靠近
    if (m.air && dist < 130) { b.h = null; b.x = tx; b.y = KB.RIMY - 10; b.vx = 0; b.vy = 300; b.shot = { by: m.id, team, pts: 2, dunk: 1, t: 0 }; bcast({ t: 'kd', id: m.id }); kbScore(G, team, 2, m.id, true); return; }
    const err = Math.abs(m.p - 0.82), q = err < 0.08 ? 0 : err < 0.2 ? 1 : 2; // 0 = 完美
    const T = 0.85 + dist / 1500, aimX = tx + (q === 0 ? (Math.random() - 0.5) * 16 : (Math.random() - 0.5) * (q === 1 ? 70 : 170)) + (dist > 700 ? (Math.random() - 0.5) * 60 : 0);
    b.h = null; b.x = sx; b.y = sy; b.vx = (aimX - sx) / T; b.vy = (KB.RIMY - 18 - sy - 0.5 * KB.G * T * T) / T; b.shot = { by: m.id, team, pts: three ? 3 : 2, t: 0, q };
    bcast({ t: 'kq', q, id: m.id });
  }
  function kbSteal(G, m) { const b = kb.ball; if (!b.h || kbTeam(G, b.h) === kbTeam(G, m.id) || b.lock > 0) return; const h = kbP(b.h); if (!h || Math.abs(h.x - m.x) > 70 || Math.abs(h.y - m.y) > 80) return; if (Math.random() < 0.38) { b.h = m.id; b.lock = 0.8; bcast({ t: 'kst', id: m.id }); sfx.ok(); } }
  function kbScore(G, team, pts, by, dunk) {
    kb.scored = 1; bcast({ t: 'ksc', team, pts, by, dunk: dunk ? 1 : 0 }); kbScoredFx(team, pts, by, dunk);
    saveOne(st => { const g = st.g; if (g.ph !== 'play') return false; g.score[team] += pts; g.pts = { ...(g.pts || {}), [by]: ((g.pts || {})[by] || 0) + pts }; if (g.score[team] >= KB.WIN) kbEnd(st); });
    setTimeout(() => { if (kb) { kbReset(S.g, 1 - team); kb.scored = 0; } }, 1300);
  }
  function kbScoredFx(team, pts, by, dunk) { kb.fx.push({ t: 0, txt: `${dunk ? '🔥 扣篮！' : pts === 3 ? '🎯 三分！' : '🏀 进了！'} +${pts}`, c: team ? '#4dabf7' : '#ff6b6b' }); sfx.big(); if (by === me.id) { fx.confetti(); fx.vib([60, 40, 60]); } }
  function kbEnd(st) { const g = st.g; g.ph = 'over'; g.win = g.score[0] === g.score[1] ? -1 : g.score[0] > g.score[1] ? 0 : 1; if (g.win >= 0) awardTeam(st, g.win ? g.blue : g.red); else stampRes(st, {}); }
  function kbBall(G, dt) { // 房主：球的物理
    const b = kb.ball; b.lock = Math.max(0, (b.lock || 0) - dt);
    if (b.h) { const p = kbP(b.h); if (p) { b.x = p.x + (p.face || 1) * 22; b.y = p.y - 50 + Math.abs(Math.sin(performance.now() / 160)) * (p.air ? 0 : 28); } return; }
    const oy = b.y; b.vy += KB.G * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.shot) b.shot.t += dt;
    // 篮框：两边铁框是小圆点，篮板挡住
    for (const hx of KB.HOOP) { const dirIn = hx < 700 ? 1 : -1, board = hx - dirIn * 14;
      if (Math.abs(b.x - board) < 10 && b.y > KB.RIMY - 120 && b.y < KB.RIMY + 10) { b.vx = -b.vx * 0.6; b.x = board + Math.sign(b.x - board || dirIn) * 11; sfx.tap(); }
      for (const rx of [hx - KB.RIMR, hx + KB.RIMR]) { const dx = b.x - rx, dy = b.y - KB.RIMY, d = Math.hypot(dx, dy); if (d < 16 && d > 0) { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; sfx.tap(); } b.x = rx + nx * 16; b.y = KB.RIMY + ny * 16; } }
      // 进球：往下穿过框
      if (b.shot && !kb.scored && oy < KB.RIMY && b.y >= KB.RIMY && Math.abs(b.x - hx) < KB.RIMR - 8) { const team = hx === KB.HOOP[1] ? 0 : 1; kbScore(G, team, team === b.shot.team ? b.shot.pts : 2, b.shot.by); b.shot = null; }
    }
    if (b.y > KB.FLOOR - 12) { b.y = KB.FLOOR - 12; b.vy = -Math.abs(b.vy) * 0.62; b.vx *= 0.85; if (Math.abs(b.vy) < 80) b.vy = 0; if (b.shot && b.shot.t > 0.3) b.shot = null; }
    if (b.x < 15 || b.x > KB.W - 15) { b.vx = -b.vx * 0.7; b.x = clamp(b.x, 15, KB.W - 15); }
    // 盖帽：对方在空中、手碰到刚出手的球
    if (b.shot && b.shot.t < 0.5) for (const id of G.ids) { if (kbTeam(G, id) === b.shot.team) continue; const p = kbP(id); if (p && p.air && Math.abs(p.x - b.x) < 38 && b.y > p.y - 150 && b.y < p.y - 60) { b.vx = -b.vx * 0.5 + (Math.random() - 0.5) * 200; b.vy = 200; b.shot = null; bcast({ t: 'kbk', id }); kb.fx.push({ t: 0, txt: '🖐️ 盖帽！', c: '#fff' }); sfx.boom(); break; } }
    // 捡球
    if (!b.shot && !kb.scored) for (const id of G.ids) { const p = kbP(id); if (p && Math.abs(p.x - b.x) < 40 && b.y > p.y - 120 && b.y < p.y + 10) { b.h = id; b.lock = 0.4; break; } }
  }
  function kbBots(G, dt) {
    const b = kb.ball;
    for (const [id, p] of Object.entries(kb.bots)) {
      const team = kbTeam(G, id), tx = KB.HOOP[team ? 0 : 1], myX = tx; p.scd = Math.max(0, p.scd - dt); let dir = 0, jump = 0;
      if (b.h === id) { const d = tx - p.x; if (Math.abs(d) > 260 + Math.random() * 120) dir = Math.sign(d); else if (!p.scd) { p.scd = 2; p.face = Math.sign(d); const close = Math.abs(d) < 160; if (close && !p.air) { jump = 1; setTimeout(() => kb && kb.ball.h === id && kbShoot(G, { id, x: p.x, y: p.y, p: 0.82, air: 1 }), 220); } else kbShoot(G, { id, x: p.x, y: p.y, p: 0.82 + (Math.random() - 0.5) * 0.35 }); } }
      else { const tgt = b.h ? kbP(b.h) : b; if (tgt) { const d = tgt.x - p.x; dir = Math.abs(d) > 30 ? Math.sign(d) : 0; if (b.h && kbTeam(G, b.h) !== team && Math.abs(d) < 60 && !p.scd) { p.scd = 0.9; kbSteal(G, { id, x: p.x, y: p.y }); } if (b.shot && b.shot.team !== team && b.shot.t < 0.2 && Math.abs(b.x - p.x) < 120 && Math.random() < 0.5) jump = 1; if (!b.h && b.y < p.y - 140 && Math.abs(d) < 60) jump = 1; } }
      kbPhys(p, dir, jump, dt); kb.pos[id] = p;
    }
  }
  function kbFrame() {
    const G = S && S.phase === 'play' && S.game === 'bball' && S.g; if (!G || !kb) return;
    const now = performance.now(), dt = Math.min(0.033, (now - kb.last) / 1000); kb.last = now; kb.cd = Math.max(0, kb.cd - dt);
    const el = fx.tk('kb:' + G.seed) / 1000 - 3.2, run = el >= 0 && G.ph === 'play', inG = G.ids.includes(me.id);
    if (inG && run && kb.me) { const k = kb.keys, dir = (k.ArrowRight || k.d || kb.dir > 0 ? 1 : 0) - (k.ArrowLeft || k.a || kb.dir < 0 ? 1 : 0); kbPhys(kb.me, kb.charge != null && !kb.me.air ? dir * 0.3 : dir, kb.jumpQ, dt); kb.jumpQ = 0; if (now - kb.sent > 50) { kb.sent = now; bcast({ t: 'km', id: me.id, x: Math.round(kb.me.x), y: Math.round(kb.me.y), f: kb.me.face, a: kb.me.air }); } }
    if (role === 'host' && run) { kbBots(G, dt); kbBall(G, dt); if (now - kb.snap > 50) { kb.snap = now; const b = kb.ball; bcast({ t: 'kball', h: b.h, x: Math.round(b.x), y: Math.round(b.y) }); }
      if (el > KB.TIME && !kb.timeUp) { kb.timeUp = 1; saveSure(st => { if (st.g.ph !== 'play') return false; kbEnd(st); }); } }
    if (role !== 'host' && kb.ball.h && kbP(kb.ball.h)) { const p = kbP(kb.ball.h); kb.ball.dx = p.x + (p.face || 1) * 22; kb.ball.dy = p.y - 50; }
    const pb = $('#kbPow'); if (pb) { const p = kb.charge != null ? kbPower(kb.charge) : 0; pb.style.setProperty('--p', p.toFixed(2)); pb.classList.toggle('show', kb.charge != null); }
    const ab = $('#kbAct'); if (ab) { const has = kb.ball.h === me.id, t = has ? '投' : '抢'; if (ab.dataset.t !== t) { ab.dataset.t = t; ab.querySelector('small').textContent = has ? '按住投篮' : '抢球'; ab.querySelector('span').textContent = has ? '🏀' : '✋'; } }
    kbDraw(G, el);
  }
  function kbDraw(G, el) {
    const cv = kb.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 镜头：跟着球，看得到大约 900 宽
    const b = kb.ball, bx = role === 'host' || !b.h ? b.x : b.dx || b.x, by = role === 'host' || !b.h ? b.y : b.dy || b.y;
    const viewW = Math.min(KB.W, Math.max(W > H ? 900 : 620, W * 1.1)), sc = Math.min(W / viewW, H / 560); kb.camX = kb.camX == null ? bx : kb.camX + (clamp(bx, viewW / 2, KB.W - viewW / 2) - kb.camX) * 0.08;
    const X = x => W / 2 + (x - kb.camX) * sc, Y = y => H * (W > H ? 0.92 : 0.86) - (KB.FLOOR - y) * sc;
    lk5KbWarm(kb, G.ids, 124 * sc * dpr, id => kbTeam(G, id));
    { const yf = Y(KB.FLOOR), bg = lk5Arena(W, H, sc, yf, KB); lk5Blit(ctx, bg, X(-400), 0, bg.width / bg.q, bg.height / bg.q); } // 球馆（画一次存成图）
    // 篮框
    for (const [i, hx] of KB.HOOP.entries()) { const d = hx < 700 ? 1 : -1, bd = hx - d * 14; ctx.fillStyle = '#ddd'; ctx.fillRect(X(bd - d * 60), Y(KB.FLOOR), 8 * sc, -(KB.FLOOR - KB.RIMY + 90) * sc); ctx.fillStyle = '#fff'; ctx.fillRect(X(bd) - 4 * sc, Y(KB.RIMY - 120), 8 * sc, 130 * sc); ctx.strokeStyle = i ? '#ff6b6b' : '#4dabf7'; ctx.lineWidth = 3; ctx.strokeRect(X(bd) - 4 * sc, Y(KB.RIMY - 120), 8 * sc, 130 * sc);
      ctx.strokeStyle = '#ff6a00'; ctx.lineWidth = 5 * sc; ctx.beginPath(); ctx.moveTo(X(hx - KB.RIMR), Y(KB.RIMY)); ctx.lineTo(X(hx + KB.RIMR), Y(KB.RIMY)); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(X(hx + k * 11), Y(KB.RIMY)); ctx.lineTo(X(hx + k * 6), Y(KB.RIMY + 46)); ctx.stroke(); } }
    // 人（大头）
    for (const id of G.ids) { const p = kbP(id); if (!p) continue; const x = X(p.x), y = Y(p.y), s = sc, f = p.face || 1, col = kbTeam(G, id) ? '#1971c2' : '#e03131';
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, Y(KB.FLOOR), 22 * s, 6 * s, 0, 0, 7); ctx.fill();
      lk5KbMan(ctx, id, p, x, y, s, kbTeam(G, id), kb.ball.h === id, id === me.id && kb.charge != null); ctx.textAlign = 'center';
      ctx.font = `800 ${Math.max(10, Math.round(12 * s))}px sans-serif`; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.6)'; const nm = id === me.id ? '我' : pname(id).slice(0, 5); ctx.strokeText(nm, x, y - 132 * s); ctx.fillStyle = id === me.id ? '#ffd43b' : '#fff'; ctx.fillText(nm, x, y - 132 * s); ctx.textBaseline = 'middle';
      if (id === me.id && kb.charge != null) { const pw = kbPower(kb.charge); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x + 32 * s, y - 120 * s, 10 * s, 70 * s); ctx.fillStyle = 'rgba(80,220,120,.6)'; ctx.fillRect(x + 32 * s, y - 120 * s + 70 * s * (1 - 0.9), 10 * s, 70 * s * 0.16); ctx.fillStyle = Math.abs(pw - 0.82) < 0.08 ? '#51cf66' : '#ffd43b'; ctx.fillRect(x + 32 * s, y - 50 * s - 70 * s * pw, 10 * s, 4 * s); } }
    // 球
    ctx.fillStyle = '#ff8c1a'; ctx.beginPath(); ctx.arc(X(bx), Y(by), 13 * sc, 0, 7); ctx.fill(); ctx.strokeStyle = '#7a3b00'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(bx), Y(by), 13 * sc, 0, 7); ctx.moveTo(X(bx) - 13 * sc, Y(by)); ctx.lineTo(X(bx) + 13 * sc, Y(by)); ctx.stroke();
    // 比分
    const left = Math.max(0, Math.ceil(KB.TIME - Math.max(0, el))); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(W / 2 - 100, 6, 200, 40); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 22px sans-serif'; ctx.fillStyle = '#ff6b6b'; ctx.fillText(G.score[0], W / 2 - 60, 26); ctx.fillStyle = '#4dabf7'; ctx.fillText(G.score[1], W / 2 + 60, 26); ctx.fillStyle = '#fff'; ctx.font = '700 13px sans-serif'; ctx.fillText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}　先到 ${KB.WIN}`, W / 2, 26);
    ctx.font = '700 11px sans-serif'; ctx.fillText(`你是${kbTeam(G, me.id) ? '🔵 蓝队（往左投）' : '🔴 红队（往右投）'}`, W / 2, 56);
    for (const e of kb.fx) { e.t += 0.016; const al = Math.max(0, 1 - e.t / 1.2); if (e.t < 0.35) { ctx.fillStyle = e.c; ctx.globalAlpha = al * 0.25 * (1 - e.t / 0.35); ctx.fillRect(0, H * 0.3 - 34, W, 52); } ctx.globalAlpha = al; lk5Txt(ctx, e, W / 2, H * 0.3 - e.t * 30, dpr); } ctx.globalAlpha = 1; kb.fx = kb.fx.filter(e => e.t < 1.2);
    if (el < 0) { ctx.font = '900 80px sans-serif'; ctx.fillStyle = '#ffd43b'; ctx.fillText(Math.ceil(-el), W / 2, H / 2); }
  }
  GAMES.bball = {
    icon: '🏀', name: '篮球传奇', sub: '红队对蓝队，投篮、扣篮、盖帽', how: '侧面看的篮球，红队往右边投，蓝队往左边投。有球的时候按住「🏀 投」，旁边会有力量条，在绿色那格放手最准；在空中靠近篮框按就会扣篮。没球的时候「✋ 抢」可以抄球，对方投篮时「跳」可以盖帽。三分线外进球 3 分，先到 11 分或时间到分数高的队赢。', tags: ['动作', '派对'], color: '#f08c00', min: 1, max: 6, chips: false, full: true, fresh: true,
    start(st, ids) { ids = teamOrder(st, ids); let k = 0; const add = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }; while (ids.length < 2 || ids.length % 2) add(); const red = ids.filter((_, i) => i % 2 === 0), blue = ids.filter((_, i) => i % 2 === 1); return { ids, red, blue, seed: Math.floor(Math.random() * 1e9), ph: 'play', score: [0, 0], pts: {}, t0: Date.now() }; },
    view: st => st.g, stop: kbStop,
    onMsg(m) {
      if (!kb) return;
      if (m.t === 'km' && m.id !== me.id) { const p = kb.pos[m.id] || (kb.pos[m.id] = {}); p.vx = (m.x - (p.x || m.x)) * 20; Object.assign(p, { x: m.x, y: m.y, face: m.f, air: m.a }); }
      if (m.t === 'kball' && role !== 'host') Object.assign(kb.ball, { h: m.h, x: m.x, y: m.y });
      if (role === 'host') { if (m.t === 'kt') kbShoot(S.g, m); if (m.t === 'kp') kbSteal(S.g, m); }
      if (m.t === 'ksc' && role !== 'host') kbScoredFx(m.team, m.pts, m.by, m.dunk);
      if (m.t === 'kbk') { kb.fx.push({ t: 0, txt: '🖐️ 盖帽！', c: '#fff' }); sfx.boom(); }
      if (m.t === 'kst') { sfx.ok(); if (m.id === me.id) fx.toast('✋ 抢到了！'); }
      if (m.t === 'kq' && m.id === me.id) fx.toast(m.q === 0 ? '✨ 完美出手！' : m.q === 1 ? '还不错' : '偏了…');
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over';
      const end = done ? `<div class="endcard"><h3>${g.win < 0 ? '平手' : g.win ? '🔵 蓝队赢了' : '🔴 红队赢了'}　${g.score[0]} : ${g.score[1]}</h3>${g.ids.slice().sort((a, b) => ((g.pts || {})[b] || 0) - ((g.pts || {})[a] || 0)).map(id => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${g.red.includes(id) ? '🔴' : '🔵'}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${(g.pts || {})[id] || 0} 分</b></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="kbAgain">再打一场（重新分队）</button><button class="btn" id="kbLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="kbcv">${end}<div class="kbpow" id="kbPow"><i></i></div></div>${inG && !done ? '<div class="br-pad"><div class="br-l"><button class="br-b" id="kbL">◀</button><button class="br-b" id="kbR">▶</button></div><div class="br-r"><button class="br-b jump" id="kbJ">⤴<small>跳</small></button><button class="br-b shoot" id="kbAct"><span>🏀</span><small>按住投篮</small></button></div></div>' : ''}`,
        bind() {
          const s = kbSetup(V), cv = $('#kbcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild); on('kbAgain', lobby.start); on('kbLobby', lobby.toLobby);
          const hold = (id, d) => { const b = $(id); if (!b) return; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} s.dir = d; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (s.dir === d) s.dir = 0; b.classList.remove('on'); }; };
          hold('#kbL', -1); hold('#kbR', 1);
          const j = $('#kbJ'); if (j) j.onpointerdown = e => { e.preventDefault(); s.jumpQ = 1; };
          const a = $('#kbAct'); if (a) { a.onpointerdown = e => { e.preventDefault(); try { a.setPointerCapture(e.pointerId); } catch {} a.classList.add('on'); kbAct(); }; a.onpointerup = a.onpointercancel = () => { a.classList.remove('on'); kbRelease(); }; }
          if (done && fx.once('kbdone:' + g.seed)) { const won = (g.win === 0 && g.red.includes(V.you)) || (g.win === 1 && g.blue.includes(V.you)); won ? (sfx.big(), fx.confetti()) : sfx.lose(); }
        },
      };
    },
  };

  // ═════════ 街头格斗（1 对 1）═════════
  // 两个人在街上打，血条、大招格、三局两胜。键盘：A D 走、W 跳（空中再按二段跳）、S 打（连按三下连招）、E 大招；
  // 连按两下 A / D：往后闪 / 往前冲撞。按住「后」= 挡。手机有按钮。其他人在旁边看，赢的人留下打下一个。
  // 网络：两个人各自算自己的身体；打中对方时送「打中」，对方自己扣血、被打飞。电脑由房主算。
  const SF = { W: 1000, FLOOR: 560, G: 2500, JMP: 900, JMP2: 780, HP: 100, TIME: 60, WINS: 2 };
  // 四种招式（跟人物无关：打的人 = 自己选的人物；这里只有速度、力气、大招）。atk = 撞下去时的动作
  const SF_CH = [
    { k: 'pig', n: '重拳派', c: '#e88a6b', spd: 0.85, pow: 1.25, prj: '🍉', pn: '西瓜', atk: 'punch' },
    { k: 'chick', n: '快脚派', c: '#f2c14e', spd: 1.25, pow: 0.85, prj: '🥚', pn: '鸡蛋', atk: 'kick' },
    { k: 'kid', n: '街头派', c: '#6fbf73', spd: 1.05, pow: 1, prj: '🍅', pn: '番茄', atk: 'kick' },
    { k: 'gma', n: '拖鞋派', c: '#a78bfa', spd: 0.95, pow: 1.1, prj: '🧦', pn: '拖鞋', atk: 'throw' },
  ];
  // 格子打法：地上 9 格、上面 2 层。← → 一次走一格；↑ 跳高一层（再按一次上两层）；在空中按 ↓ 或往前 = 斜斜撞下去（唯一的攻击）。
  // 每撞中一次存能量，能量满了可以放 POWER（地上一整排冲击波，只有跳到最高那层才闪得开）。
  const SG = { N: 9, CW: 100, X0: 100, LH: 120, HANG: 0.55, MOVE: 0.11, DASH: 3, DMG: 10, PW: 26, E_HIT: 25, E_GOT: 10 };
  const sgX = c => SG.X0 + c * SG.CW, sgY = lv => SF.FLOOR - lv * SG.LH;
  let sf = null;
  function sfStop() { if (sf) { cancelAnimationFrame(sf.raf); window.removeEventListener('keydown', sf.kd); sf = null; } }
  const sfBody = (side, ch) => { const c = side ? 6 : 2; return { c, lv: 0, x: sgX(c), y: SF.FLOOR, face: side ? -1 : 1, hp: SF.HP, mt: 0, st: 'idle', t: 0, hang: 0, cd: 0, stun: 0, ch, combo: 0, air: 0 }; };
  function sfSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (sf && sf.key === key) return sf; sfStop();
    sf = { key, round: g.round, canvas: document.createElement('canvas'), body: {}, last: performance.now(), sent: 0, prj: [], fx: [], ended: false, bot: {} };
    g.pair.forEach((id, i) => (sf.body[id] = sfBody(i, g.ch[id] || 0)));
    const old = rel.get('street:' + key + ':' + g.round); if (old) for (const id in old) if (sf.body[id]) { const [c, hp, mt] = old[id]; Object.assign(sf.body[id], { c, x: sgX(c), hp, mt }); } // 重开网页：血和能量接着
    const km = { a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r', w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', ' ': 'p', e: 'p', enter: 'p' };
    sf.kd = e => { const k = km[e.key.toLowerCase()]; if (!k || e.repeat) return; e.preventDefault(); sfIn(k); };
    window.addEventListener('keydown', sf.kd);
    const loop = () => { if (!sf || sf.key !== key) return; sfFrame(); sf.raf = requestAnimationFrame(loop); }; sf.raf = requestAnimationFrame(loop);
    return sf;
  }
  function sfIn(a) { sf.q = a; }
  const sfOpp = (G, id) => G.pair.find(x => x !== id);
  function sfAct(b, a, G, id) { // 一个按键 = 一个动作
    if (b.stun > 0 || b.st === 'ko' || b.cd > 0) return;
    const o = sf.body[sfOpp(G, id)], C = SF_CH[b.ch];
    const fwd = o ? (Math.sign(o.c - b.c) || b.face) : b.face;
    // 在空中按「下」或「往对方那边」= 斜斜撞下去（唯一的攻击）
    if (b.lv > 0 && (a === 'd' || (a === 'l' && fwd < 0) || (a === 'r' && fwd > 0))) return sfDive(b, o, G, id, C, fwd);
    if (a === 'l' || a === 'r') { const d = a === 'l' ? -1 : 1, nc = b.c + d; if (nc < 0 || nc >= SG.N || (o && o.c === nc && o.lv === b.lv)) return; b.c = nc; b.cd = SG.MOVE / C.spd; b.st = b.lv ? 'jump' : 'walk'; b.t = 0; sfx.tap(); return; }
    if (a === 'u') { if (b.lv < 2) { b.lv++; b.hang = SG.HANG; b.cd = 0.08; b.st = 'jump'; b.t = 0; sfx.tap(); } return; }
    if (a === 'd') return; // 在地上按下没用，要先跳
    if (a === 'p' && b.mt >= 100) { b.mt = 0; b.st = 'throw'; b.t = 0; b.cd = 0.5; const dir = o ? Math.sign(o.c - b.c) || b.face : b.face; b.face = dir; sf.prj.push({ x: sgX(b.c), y: SF.FLOOR - 70, vx: dir * 900, by: id, e: C.prj, t: 0, hit: false, wave: 1 }); bcast({ t: 'sfp', x: sgX(b.c), y: SF.FLOOR - 70, vx: dir * 900, by: id, e: C.prj }); sfx.big(); fx.flash('rgba(90,215,255,.35)');
      if (o && o.lv <= 1 && o.st !== 'ko') setTimeout(() => sf && sfSendHit(sfOpp(G, id), Math.round(SG.PW * C.pow), 3, dir, id), Math.abs(o.c - b.c) * 100); }
  }
  function sfDive(b, o, G, id, C, dir) { // 从高处斜斜撞下去：一层走两格，路上碰到对面就撞飞他
    const L = b.lv, dist = L * 2; b.face = dir; b.st = 'tackle'; b.t = 0; b.cd = 0.3; sfx.whoosh();
    let hit = false, nc = b.c; for (let k = 1; k <= dist; k++) { const c2 = b.c + dir * k; if (c2 < 0 || c2 >= SG.N) break; const lvHere = Math.ceil(L * (dist - k) / dist); if (o && o.c === c2 && o.st !== 'ko' && o.lv <= lvHere) { hit = true; break; } nc = c2; }
    b.c = nc; b.lv = 0; b.hang = 0;
    if (hit) { b.mt = Math.min(100, b.mt + SG.E_HIT); sfSendHit(sfOpp(G, id), Math.round(SG.DMG * (0.7 + 0.5 * L) * C.pow), 1 + L, dir, id); sf.fx.push({ x: sgX(b.c + dir * 0.5), y: SF.FLOOR - 70, t: 0, e: '💥' }); }
  }
  function sfSendHit(to, dmg, push, dir, by) { if (to === me.id || (sf.bot[to] && role === 'host') || (role === 'host' && isBot(to))) sfTakeHit(to, { d: dmg, p: push, f: dir, by }); else bcast({ t: 'sfh', to, d: dmg, p: push, f: dir, by, r: S.g.round }); sfx.hit(); if (sf) sf.stop = 0.08; if (by === me.id) { fx.vib(45); fx.shake('#sfcv'); } }
  function sfTakeHit(id, h) { // 被撞（只有自己 / 房主替电脑算）
    const b = sf.body[id]; if (!b || b.st === 'ko') return;
    let wall = 0, nc = b.c; for (let k = 0; k < h.p; k++) { const c2 = nc + h.f; if (c2 < 0 || c2 >= SG.N) { wall = 1; break; } nc = c2; }
    b.c = nc; b.lv = 0; b.hp -= h.d + (wall ? 5 : 0); b.stun = 0.4; b.st = 'hurt'; b.t = 0; b.mt = Math.min(100, b.mt + SG.E_GOT);
    if (wall) sf.fx.push({ x: sgX(b.c), y: SF.FLOOR - 60, t: 0, e: '🧱' });
    if (id === me.id) { fx.vib(wall ? [80, 40, 120] : 50); if (wall || h.d > 15) fx.shake('#sfcv'); }
    if (b.hp <= 0 && !sf.ended) { b.hp = 0; b.st = 'ko'; b.stun = 99; sf.ended = true; sfx.boom(); const G = S.g, w = sfOpp(G, id), rd = G.round; saveSure(st => sfRoundEnd(st, w, rd)); bcast({ t: 'sfko', id, r: rd }); }
  }
  function sfRoundEnd(st, w, rd) { const g = st.g; if (g.ph !== 'fight' || g.round !== rd || g.roundWin[rd]) return false; g.roundWin[g.round] = w; g.wins[w] = (g.wins[w] || 0) + 1; if (g.wins[w] >= SF.WINS) { g.ph = 'over'; g.win = w; award(st, [w, sfOpp(g, w)]); st.streetKing = { id: w, n: (st.streetKing && st.streetKing.id === w ? st.streetKing.n : 0) + 1 }; } else { g.ph = 'between'; g.next = Date.now(); } }
  function sfTick(b, dt, G, id) { // 计时、掉下来、画面位置慢慢靠过去
    b.t += dt; b.cd = Math.max(0, b.cd - dt); b.stun = Math.max(0, b.stun - dt);
    if (b.lv > 0) { b.hang -= dt; if (b.hang <= 0) { b.lv--; b.hang = 0.22; } }
    const o = sf.body[sfOpp(G, id)]; if (o && b.st !== 'tackle' && b.st !== 'ko') b.face = o.c > b.c ? 1 : o.c < b.c ? -1 : b.face;
    if (b.st !== 'ko' && b.st !== 'idle' && b.t > (b.st === 'hurt' ? 0.4 : 0.3)) b.st = b.lv ? 'jump' : 'idle';
    b.air = b.lv > 0 ? 1 : 0; const tx = sgX(b.c), ty = sgY(b.lv), k = Math.min(1, dt * (b.st === 'tackle' ? 30 : 16)); b.x += (tx - b.x) * k; b.y += (ty - b.y) * k;
  }
  function sfBot(b, G, id, dt) { const o = sf.body[sfOpp(G, id)]; if (!o || b.cd > 0 || b.stun > 0) return; const bt = sf.bot[id] || (sf.bot[id] = { th: 0.4 }); bt.th -= dt; if (bt.th > 0) return; bt.th = 0.22 + Math.random() * 0.35;
    const d = o.c - b.c, ad = Math.abs(d), r = Math.random();
    if (b.mt >= 100 && o.lv <= 1 && r < 0.6) return sfAct(b, 'p', G, id);
    if (o.lv > 0 && ad <= o.lv * 2 && b.lv < o.lv && r < 0.35) return sfAct(b, 'u', G, id); // 闪
    if (b.lv > 0 && ad <= b.lv * 2 && o.lv <= b.lv && r < 0.75) return sfAct(b, 'd', G, id); // 撞下去
    if (b.lv < 2 && ad <= 4 && r < 0.7) return sfAct(b, 'u', G, id); // 先跳高
    if (ad > 1) return sfAct(b, d > 0 ? 'r' : 'l', G, id);
    if (r < 0.3) sfAct(b, d > 0 ? 'l' : 'r', G, id); }
  function sfFrame() {
    const G = S && S.phase === 'play' && S.game === 'street' && S.g; if (!G || !sf) return;
    const now = performance.now(), dt = Math.min(0.033, (now - sf.last) / 1000); sf.last = now;
    if (sf.stop > 0) { sf.stop -= dt; sfDraw(G, fx.tk('sf:' + G.seed + ':' + G.round) / 1000 - 2.4); return; }
    if (G.round !== sf.round) { sf.round = G.round; G.pair.forEach((id, i) => (sf.body[id] = sfBody(i, G.ch[id] || 0))); sf.ended = false; sf.prj = []; sf.bot = {}; }
    const el = fx.tk('sf:' + G.seed + ':' + G.round) / 1000 - 2.4, fight = el >= 0 && G.ph === 'fight' && !sf.ended, mine = G.pair.includes(me.id) ? me.id : null;
    if (mine) { const b = sf.body[mine]; if (fight && sf.q) sfAct(b, sf.q, G, mine); sf.q = null; sfTick(b, dt, G, mine); if (now - sf.sent > 40) { sf.sent = now; bcast({ t: 'sfm', id: mine, c: b.c, lv: b.lv, f: b.face, s: b.st, hp: b.hp, m: b.mt }); } }
    if (role === 'host') for (const id of G.pair) if (isBot(id)) { const b = sf.body[id]; if (fight) sfBot(b, G, id, dt); sfTick(b, dt, G, id); if (!b.sent || now - b.sent > 50) { b.sent = now; bcast({ t: 'sfm', id, c: b.c, lv: b.lv, f: b.face, s: b.st, hp: b.hp, m: b.mt }); } }
    for (const id of G.pair) { if (id === mine || (isBot(id) && role === 'host')) continue; const b = sf.body[id]; if (b) sfTick(b, dt, G, id); }
    for (const p of sf.prj) { p.x += p.vx * dt; p.t += dt; } sf.prj = sf.prj.filter(p => p.t < 1.4);
    if (role === 'host' && G.ph === 'fight' && el > SF.TIME && !sf.ended) { sf.ended = true; const [a, b2] = G.pair, w = (sf.body[a].hp >= sf.body[b2].hp) ? a : b2, rd = G.round; saveSure(st => sfRoundEnd(st, w, rd)); }
    if (role === 'host' && G.ph === 'between' && Date.now() - myAt(G.next) > 2600 && fx.once('sfnext:' + G.seed + ':' + G.round)) saveSure(st => { const g = st.g; if (g.ph !== 'between' || g.round !== G.round) return false; g.round += 1; g.ph = 'fight'; });
    if (fight) rel.put('street:' + sf.key + ':' + G.round, () => Object.fromEntries(G.pair.map(id => [id, [sf.body[id].c, sf.body[id].hp, sf.body[id].mt]])));
    const pb = $('#sfPw'); if (pb && mine) { const full = sf.body[mine].mt >= 100; pb.classList.toggle('ready', full); pb.style.setProperty('--p', (sf.body[mine].mt / 100).toFixed(2)); }
    sfDraw(G, el);
  }
  // 画面 sfDraw、选招式的小画布 sfPickLoop 在 skin1.js
  GAMES.street = {
    icon: '🥋', name: '街头格斗', sub: '一对一街头打架，三局两胜', how: '一对一，三局两胜。只有四个方向：← → 一次走一格；↑ 跳高一层（再按一次跳更高）。攻击只有一种：在空中按 ↓ 或往对方那边按，就会斜斜撞下去（跳一层冲 2 格、两层冲 4 格，越高撞越痛）。在地上撞不到人，要先跳。被撞的时候跳高可以闪。每撞中一次存能量，满了按 POWER 放大招：一整排冲击波，只有跳到最高那层才闪得开。把人撞到墙会多扣血。键盘：W A S D 或方向键，空白键 / E 放 POWER。其他人在旁边看，赢的人留下打下一个。', tags: ['动作', '派对'], color: '#2f9e44', min: 1, max: 12, chips: false, full: true, fresh: true,
    defaults: {},
    start(st, ids) {
      ids = ids.slice(); let k = 0; if (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      const prev = st.game === 'street' && st.g && st.g.queue ? st.g : null; let queue = prev ? prev.queue.filter(id => ids.includes(id)) : shuffle(ids.slice()); ids.forEach(id => !queue.includes(id) && queue.push(id));
      let pair; if (prev && prev.win && ids.includes(prev.win)) { const ch = queue.filter(id => id !== prev.win); pair = [prev.win, ch[0]]; queue = [...ch.slice(1), ch[0], prev.win].filter((v, i, a) => a.indexOf(v) === i); } else { pair = queue.slice(0, 2); queue = [...queue.slice(2), ...pair]; }
      const ch = {}; pair.forEach((id, i) => (ch[id] = prev && prev.ch && prev.ch[id] != null ? prev.ch[id] : isBot(id) ? Math.floor(Math.random() * SF_CH.length) : i));
      return { ids, pair, queue, ch, ph: 'pick', picked: {}, round: 1, wins: {}, roundWin: {}, seed: Math.floor(Math.random() * 1e9), t0: Date.now() };
    },
    view: st => st.g, stop: sfStop,
    acts: {
      pick(c) { save(st => { const g = st.g; if (g.ph !== 'pick' || !g.pair.includes(me.id)) return false; g.ch[me.id] = c; g.picked[me.id] = 1; if (g.pair.every(id => g.picked[id] || isBot(id))) g.ph = 'fight'; }); },
      go() { save(st => { const g = st.g; if (g.ph !== 'pick') return false; g.ph = 'fight'; }); },
    },
    onMsg(m) {
      if (!sf) return;
      if (m.t === 'sfm' && m.id !== me.id && !(role === 'host' && isBot(m.id))) { const b = sf.body[m.id]; if (b) { if (b.st !== m.s) b.t = 0; Object.assign(b, { c: m.c, lv: m.lv, hang: 1, face: m.f, st: m.s, hp: m.hp, mt: m.m }); } }
      if ((m.t === 'sfh' || m.t === 'sfko') && m.r && S.g && m.r !== S.g.round) return; // 上一回合迟到的：不要（以前「倒下」晚到，下一回合两个人都打不到，一直卡着）
      if (m.t === 'sfh' && (m.to === me.id || (role === 'host' && isBot(m.to)))) sfTakeHit(m.to, m);
      if (m.t === 'sfh') sfx.hit();
      if (m.t === 'sfp' && m.by !== me.id) sf.prj.push({ x: m.x, y: m.y, vx: m.vx, by: m.by, e: m.e, t: 0, hit: false });
      if (m.t === 'sfko') { sf.ended = true; sfx.boom(); const b = sf.body[m.id]; if (b) { b.st = 'ko'; b.t = 0; } }
    },
    render(V) {
      const g = V.g, A = this.acts, inPair = g.pair.includes(V.you);
      if (g.ph === 'pick') {
        const my = g.ch[V.you];
        return { html: `<div class="spy"><div class="sfvs">${g.pair.map((id, i) => `<div style="--c:${pcolor(id)}"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""><b>${esc(pname(id))}</b></div>`).join('<i>VS</i>')}</div>${V.streetKing ? `<p class="hint center">👑 擂台王：${esc(pname(V.streetKing.id))}（连赢 ${V.streetKing.n} 场）</p>` : ''}${inPair ? `<div class="spy-t">选你的招式</div><div class="sfch">${SF_CH.map((c, i) => `<button class="sfc ${my === i ? 'on' : ''}" data-c="${i}" style="--c:${c.c}"><canvas></canvas><span>${c.n}</span><small>速度 ${'●'.repeat(Math.round(c.spd * 3))}<br>力气 ${'●'.repeat(Math.round(c.pow * 3))}<br>大招 ${c.pn}</small></button>`).join('')}</div>${g.picked[V.you] ? '<p class="hint center">选好了，等对手</p>' : ''}` : `<p class="hint center">你在旁边看，下一场换你（排队：${g.queue.filter(id => !g.pair.includes(id)).map(pname).map(esc).join(' → ')}）</p>`}
          <div class="klist"><div class="erow"><span>← →</span><b>一次走一格</b></div><div class="erow"><span>↑</span><b>跳高一层（两下更高）</b></div><div class="erow"><span>空中 ↓ / 往前</span><b>斜斜撞下去（越高撞越痛，存能量）</b></div><div class="erow"><span>⚡ POWER</span><b>能量满了放大招（空白键 / E）</b></div></div></div>
          <div class="startbar"><div>${role === 'host' ? '<button class="btn gold big" id="sfGo">开打（没选的用默认）</button>' : '<div class="wait">两个人选好就开打</div>'}</div></div>`,
          bind() { $$('.sfvs img').forEach((e, i) => chxImgSoon(g.pair[i], 220, i ? 'angry' : 'smug', u => { e.src = u; })); /* 叫 Worker 画：当场画两张大头像，旧手机一按开始会停一秒 */ if (inPair) { $$('.sfc').forEach(b => (b.onclick = () => { sfx.tap(); A.pick(+b.dataset.c); })); requestAnimationFrame(sfPickLoop); } on('sfGo', A.go); } };
      }
      const done = g.ph === 'over';
      const end = done ? `<div class="endcard"><h3>🏆 ${esc(pname(g.win))} 赢了</h3><div class="sub">${g.pair.map(id => `${esc(pname(id))} ${g.wins[id] || 0}`).join(' : ')}${V.streetKing && V.streetKing.id === g.win && V.streetKing.n > 1 ? `　连赢 ${V.streetKing.n} 场！` : ''}</div><p class="hint">下一场：${esc(pname(g.win))} 🆚 ${esc(pname(g.queue.find(id => id !== g.win && !g.pair.includes(id)) || g.pair.find(id => id !== g.win)))}</p><div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="sfNext">下一场</button><button class="btn" id="sfLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="sfcv">${end}</div>${inPair && !done ? '<div class="sgpad"><div class="sgx"><button class="sgk u" data-k="u">▲</button><button class="sgk l" data-k="l">◀</button><button class="sgk d" data-k="d">▼<small>撞</small></button><button class="sgk r" data-k="r">▶</button></div><button class="sgpw" id="sfPw"><i></i><b>⚡</b><small>POWER</small></button></div>' : ''}`,
        bind() {
          const s = sfSetup(V), cv = $('#sfcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild); on('sfNext', lobby.start); on('sfLobby', lobby.toLobby);
          $$('.sgk').forEach(el => (el.onpointerdown = e => { e.preventDefault(); sfIn(el.dataset.k); el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 110); }));
          const pw = $('#sfPw'); if (pw) pw.onpointerdown = e => { e.preventDefault(); sfIn('p'); };
          if (g.ph === 'fight' && fx.once('sfr:' + g.seed + ':' + g.round)) sfx.drum();
          if (done && fx.once('sfdone:' + g.seed)) g.win === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };

  // ═════════ 小游戏引擎（一玩就会的手速小游戏共用）═════════
  // 每个人在自己手机玩同一个关卡（同一个 seed），分数每半秒广播一次，右上角看得到大家的分数。
  // 结束时每个人把成绩交给房主，房主写进房间。电脑的分数大家用同一条公式算，不用传。
  let az = null;
  function azStop() { if (az) { cancelAnimationFrame(az.raf); window.removeEventListener('keydown', az.kd); window.removeEventListener('keyup', az.ku); az = null; } }
  const azSkill = (g, id) => 0.45 + rng32(g.seed + g.ids.indexOf(id) * 7919 + 13)() * 0.5;
  function azBot(spec, g, id, t) {
    const k = azSkill(g, id), lim = spec.dur || spec.cap || 90, dieAt = spec.dur ? 1e9 : Math.min(lim, 10 + k * 45), tt = Math.max(0, Math.min(t, dieAt, lim));
    const r = spec.bot ? spec.bot(k, tt, g) : { sc: Math.floor(k * (spec.botRate || 1) * tt) };
    return { sc: r.sc, p: r.p || 0, d: r.done || t >= dieAt ? 1 : 0 };
  }
  const azPop = (x, y, w, col = '#fff', big) => { if (az) az.pops.push({ x, y, w, col, t: 0, big }); };
  const azBurst = (x, y, col, n = 10, sp = 170) => { if (!az) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.3 + Math.random() * 0.7); az.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.35 + Math.random() * 0.4, col, r: 2 + Math.random() * 3.5 }); } if (az.parts.length > 260) az.parts.splice(0, az.parts.length - 260); };
  const azShake = (a = 8) => { if (az) az.shake = Math.max(az.shake, a); };
  const azE = (ctx, e, x, y, size, rot = 0, flip) => { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1); ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, 0, 0); ctx.restore(); };
  const azT = (ctx, w, x, y, font, col = '#fff', align = 'center', stroke = 'rgba(0,0,0,.65)') => { ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle'; if (stroke) { ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.strokeText(w, x, y); } ctx.fillStyle = col; ctx.fillText(w, x, y); };
  const azRR = (ctx, x, y, w, h, r, fill, stroke, lw = 2) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };
  const azRank = g => g.ids.slice().sort((a, b) => ((g.res || {})[b] || 0) - ((g.res || {})[a] || 0));
  const azGoal = (spec, g) => Math.round(spec.goal(g));

  function azSetup(V, key, spec) {
    const g = V.g, K = V.gid + ':' + g.seed;
    if (az && az.key === K) return az;
    azStop();
    const canvas = document.createElement('canvas'), VW = spec.vw || 360, VH = spec.vh || 560;
    const old = rel.get('az:' + K), keep = old && (old.over || spec.keep) ? old : null; // 重开网页：交过成绩的不可以再玩一次；spec.keep 的游戏接着玩
    az = { key: K, gk: key, canvas, raf: 0, local: keep || spec.keep ? fx.cd('az:' + K, 3400) : performance.now() + 3400, oth: {}, fin: {}, sent: 0, ended: false, cdn: 4, parts: [], pops: [], shake: 0, VW, VH, mine: g.ids.includes(me.id), inp: { x: VW / 2, y: VH / 2, down: false, taps: [], path: [], keys: {}, kp: [], rel: false } };
    az.s = Object.assign({ score: 0, dead: false, done: false, over: false }, spec.init({ rnd: rng32(g.seed), g, o: g.o || {}, VW, VH, n: g.ids.length }) || {});
    if (keep) Object.assign(az.s, spec.keep ? keep : { score: keep.score, over: true, dead: keep.dead, done: keep.done });
    const I = az.inp, toV = e => { const r = canvas.getBoundingClientRect(), sc = Math.min(r.width / VW, r.height / VH); return [(e.clientX - r.left - (r.width - VW * sc) / 2) / sc, (e.clientY - r.top - (r.height - VH * sc) / 2) / sc]; };
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} const [x, y] = toV(e); I.x = x; I.y = y; I.down = true; I.pid = e.pointerId; I.taps.push({ x, y }); I.path = [[x, y]]; });
    canvas.addEventListener('pointermove', e => { if (I.down && e.pointerId !== I.pid) return; const [x, y] = toV(e); I.x = x; I.y = y; if (I.down) I.path.push([x, y]); });
    const up = e => { if (e.pointerId === I.pid) { I.down = false; I.rel = true; } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    az.kd = e => { const k = e.key.toLowerCase(); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if (!I.keys[k]) I.kp.push(k); I.keys[k] = true; }; az.ku = e => { I.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', az.kd); window.addEventListener('keyup', az.ku);
    let last = performance.now();
    const loop = now => {
      if (!az || az.key !== K) return; az.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.034, (now - last) / 1000); last = now;
      const G = S && S.g; if (!G || G.seed !== g.seed) return;
      try {
        const s = az.s, t = (now - az.local) / 1000, c = Math.ceil(-t);
        if (c !== az.cdn && c >= 0 && c <= 3) { az.cdn = c; if (c > 0) sfx.tick(); else sfx.go(); }
        const running = t >= 0 && G.ph === 'run';
        if (running && az.mine && !s.over) {
          spec.tick(s, dt, I, t);
          if (s.dead || s.done || (spec.dur && t >= spec.dur) || t >= (spec.cap || 120)) { s.over = true; if (s.dead) { sfx.die(); azShake(12); fx.vib([120, 60, 120]); } else sfx.win(); }
          if (spec.keep || s.over) rel.put('az:' + K, () => (spec.keep ? s : { score: s.score, over: s.over, dead: s.dead, done: s.done }), s.over); // 函数存不进去，会自己略过
        }
        I.taps = []; I.kp = []; I.rel = false; if (I.path.length > 1) I.path = I.path.slice(-1); if (!I.down) I.path = [];
        if (running && az.mine && now - az.sent > 450) { az.sent = now; bcast({ t: 'az', id: me.id, sc: s.score, p: spec.pub ? spec.pub(s) : 0, d: s.over ? 1 : 0 }); if (s.over) bcast({ t: 'azf', id: me.id, sc: s.score }); }
        if (role === 'host' && running && !az.ended) azHost(G, spec, t);
        azDraw(G, spec, now, t, dt);
      } catch (e) { console.error(e); }
    };
    az.raf = requestAnimationFrame(loop);
    return az;
  }
  function azHost(G, spec, t) { // 房主：大家都交成绩了（或者时间到了）就结算
    const hs = G.ids.filter(id => !isBot(id)), s = az.s, lim = spec.dur || spec.cap || 120;
    if (az.mine && s.over) az.fin[me.id] = s.score;
    const got = hs.filter(id => az.fin[id] != null), waiting = hs.filter(id => az.fin[id] == null && isOn(id));
    if (!((got.length && !waiting.length) || t > lim + 5)) return;
    az.ended = true;
    const res = {}; G.ids.forEach(id => { res[id] = isBot(id) ? azBot(spec, G, id, spec.dur || 1e9).sc : az.fin[id] != null ? az.fin[id] : (az.oth[id] || {}).sc || 0; });
    setTimeout(() => saveSure(st => {
      const gg = st.g; if (!gg || gg.seed !== G.seed || gg.ph !== 'run') return false;
      gg.res = res; gg.ph = 'done';
      if (spec.coop) { gg.tot = Object.values(res).reduce((a, b) => a + b, 0); gg.goal = azGoal(spec, gg); gg.win = gg.tot >= gg.goal; if (gg.win && gg.ids.length > 1) awardTeam(st, gg.ids, 2); }
      else if (gg.ids.length > 1) award(st, azRank(gg));
    }), 1000);
  }
  function azDraw(G, spec, now, t, dt) {
    const c = az.canvas, ctx = c.getContext('2d'), Wd = c.clientWidth, Hd = c.clientHeight; if (!Wd || !Hd) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(Wd * dpr) || c.height !== Math.round(Hd * dpr)) { c.width = Math.round(Wd * dpr); c.height = Math.round(Hd * dpr); }
    const { VW, VH, s } = az, sc = Math.min(Wd / VW, Hd / VH), ox = (Wd - VW * sc) / 2, oy = (Hd - VH * sc) / 2;
    az.shake = Math.max(0, az.shake - dt * 40); const sx = (Math.random() - 0.5) * az.shake, sy = (Math.random() - 0.5) * az.shake;
    const tt = Math.max(0, t), ids = G.ids, lim = spec.dur || spec.cap || 120;
    const board = ids.map(id => { if (id === me.id && az.mine) return { id, sc: s.score, p: spec.pub ? spec.pub(s) : 0, d: s.over ? 1 : 0 }; if (isBot(id)) return { id, ...azBot(spec, G, id, tt) }; const o = az.oth[id] || {}; return { id, sc: o.sc || 0, p: o.p || 0, d: o.d || 0 }; });
    const env = { t: tt, now, board, team: board.reduce((a, b) => a + b.sc, 0), g: G, left: Math.max(0, lim - tt), run: t >= 0 && !s.over };
    if (spec.same) { const q = env.run && G.ph === 'run' && !az.parts.length && !az.pops.length && !az.shake && spec.same(s, env), k = q ? [c.width, c.height, q, Math.ceil(env.left), board.map(b => pname(b.id) + b.sc + b.d)].join() : ''; if (k && k === az.qk) return; az.qk = k; } // 跟上一格一模一样就不用重画（手机不发热）
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#07090d'; if (spec.bg) { const bx = ox + Math.abs(sx), by = oy + Math.abs(sy); if (by > 0) { ctx.fillRect(0, 0, Wd, by + 1); ctx.fillRect(0, Hd - by - 1, Wd, by + 1); } if (bx > 0) { ctx.fillRect(0, 0, bx + 1, Hd); ctx.fillRect(Wd - bx - 1, 0, bx + 1, Hd); } } else ctx.fillRect(0, 0, Wd, Hd); // bg = 游戏自己会盖满整张：只涂旁边的黑边，不涂两次
    ctx.save(); ctx.translate(ox + sx, oy + sy); ctx.scale(sc, sc); ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
    spec.draw(ctx, s, env);
    for (const p of az.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; az.parts = az.parts.filter(p => p.t < p.life);
    for (const p of az.pops) { p.t += dt; ctx.globalAlpha = Math.max(0, Math.min(1, (0.9 - p.t) * 3)); azT(ctx, p.w, p.x, p.y - p.t * 46, `900 ${p.big ? 26 : 17}px sans-serif`, p.col); } ctx.globalAlpha = 1; az.pops = az.pops.filter(p => p.t < 0.9);
    // 上面：分数、时间、大家的分数
    const fmt = spec.fmt || (v => String(v));
    if (!spec.noScore) azT(ctx, fmt(s.score), 12, 24, '900 24px sans-serif', '#ffe08a', 'left');
    if (spec.dur) { const l = Math.max(0, Math.ceil(spec.dur - tt)); azT(ctx, `⏱ ${l}`, VW / 2, 22, '800 16px sans-serif', l <= 5 ? '#ff6b5a' : '#fff'); }
    if (spec.coop) { const goal = azGoal(spec, G), k = clamp(env.team / goal, 0, 1); azRR(ctx, 12, 42, VW - 24, 12, 6, 'rgba(0,0,0,.5)'); azRR(ctx, 12, 42, (VW - 24) * k, 12, 6, k >= 1 ? '#63d08f' : '#f6c453'); azT(ctx, `全队 ${fmt(env.team)} / ${fmt(goal)}`, VW / 2, 66, '700 12px sans-serif'); }
    else if (ids.length > 1) board.slice().sort((a, b) => b.sc - a.sc).slice(0, 5).forEach((b, i) => azT(ctx, `${b.d ? '✓ ' : ''}${pname(b.id).slice(0, 6)} ${fmt(b.sc)}`, VW - 8, 14 + i * 15, `${b.id === me.id ? 800 : 600} 11px sans-serif`, b.id === me.id ? '#ffe08a' : '#e6e6e6', 'right'));
    if (t < 0) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, VW, VH); azT(ctx, String(Math.max(1, Math.ceil(-t))), VW / 2, VH * 0.34, '900 96px sans-serif', '#ffe08a'); azT(ctx, `${spec.icon} ${spec.name}`, VW / 2, VH * 0.34 + 78, '800 20px sans-serif'); (spec.tip || []).forEach((w, i) => azT(ctx, w, VW / 2, VH * 0.34 + 112 + i * 24, '600 14px sans-serif', '#eee')); if (!az.mine) azT(ctx, '这局你在旁边看', VW / 2, VH - 40, '600 14px sans-serif', '#ffb'); }
    else if (s.over && G.ph === 'run') { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, VW, VH); azT(ctx, s.dead ? '💥 结束！' : '⏰ 完成！', VW / 2, VH * 0.36, '900 34px sans-serif', '#ffe08a'); azT(ctx, fmt(s.score), VW / 2, VH * 0.36 + 50, '900 30px sans-serif'); azT(ctx, '等其他人…', VW / 2, VH * 0.36 + 90, '600 14px sans-serif', '#ccc'); }
    ctx.restore();
  }
  function azDef(key, spec) {
    GAMES[key] = {
      spec, icon: spec.icon, name: spec.name, sub: spec.sub, how: spec.how, tags: spec.tags, color: spec.color, min: spec.min || 1, max: 12, chips: false, full: true, fresh: true,
      defaults: spec.defaults, settings: spec.settings,
      start(st, ids) { return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'run', res: {}, o: spec.defaults ? gopt(st, key) : {}, n: ids.length }; },
      view(st) { return st.g; },
      stop() { if (az && az.gk === key) azStop(); },
      onMsg(m) { if (!az || az.gk !== key) return; if (m.t === 'az' && m.id !== me.id) az.oth[m.id] = m; if (m.t === 'azf' && role === 'host' && az.fin[m.id] == null) az.fin[m.id] = m.sc; },
      render(V) {
        const g = V.g, done = g.ph === 'done', rank = azRank(g), fmt = spec.fmt || (v => v + (spec.unit || ' 分'));
        const end = done ? `<div class="endcard"><h3>${spec.coop ? (g.win ? '🎉 全队过关！' : '😵 差一点点') : `${spec.icon} ${spec.name}`}</h3><div class="sub">${spec.coop ? `全队 ${fmt(g.tot)} / 目标 ${fmt(g.goal)}` : spec.endSub || '分数最高的人赢'}</div>
          ${rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${spec.coop ? '' : ['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${fmt(g.res[id] || 0)}</b></div>`).join('')}
          <div style="flex:1"></div>${role === 'host' ? `<button class="btn gold big" id="azAgain">再来一局</button><button class="btn" id="azLobby">回大厅换游戏</button>` : '<div class="wait">等房主开下一局</div>'}</div>` : '';
        return {
          html: `<div class="cv" id="azcv">${end}</div>`,
          bind() {
            const a = azSetup(V, key, spec), cv = $('#azcv'); if (cv) cv.insertBefore(a.canvas, cv.firstChild);
            on('azAgain', lobby.start); on('azLobby', lobby.toLobby);
            if (done && fx.once('azdone:' + a.key)) { if (spec.coop ? g.win : rank[0] === V.you && g.ids.length > 1) { sfx.big(); fx.confetti(); } else sfx.win(); }
          },
        };
      },
    };
  }

  // ───────── 🍉 切水果 ─────────
  azDef('fruit', {
    bg: 1,
    icon: '🍉', name: '切水果', sub: '手指划过去切，别切到炸弹', how: '水果从下面飞上来，手指划过去就切开，一刀切越多越高分。切到炸弹 💣 扣 5 分。45 秒内看谁切最多。', tags: ['动作', '小游戏', '对战'], color: '#e84d5b', dur: 45, botRate: 1.1,
    tip: ['手指划过水果就切开', '一刀切 3 个以上有加分，💣 不要碰'],
    init: ({ rnd }) => ({ rnd, items: [], next: 0.6, trail: [], cut: 0, cutT: 0 }),
    tick(s, dt, I, t) {
      const F = ['🍉', '🍎', '🍊', '🍍', '🥝', '🍑', '🥭', '🍓', '🥥'], C = { '🍉': '#ff5a6a', '🍎': '#ff4a4a', '🍊': '#ffa53c', '🍍': '#ffd84a', '🥝': '#9ad84a', '🍑': '#ffb09a', '🥭': '#ffb53c', '🍓': '#ff4a6a', '🥥': '#f5f0e6' };
      if (t >= s.next) { s.next = t + Math.max(0.45, 1.05 - t * 0.012); const n = 1 + Math.floor(s.rnd() * (t > 20 ? 4 : 3)); for (let i = 0; i < n; i++) { const bomb = s.rnd() < 0.13, x = 50 + s.rnd() * 260; s.items.push({ e: bomb ? '💣' : F[Math.floor(s.rnd() * F.length)], bomb, x, y: 590, vx: (180 - x) * (0.4 + s.rnd() * 0.5), vy: -(610 + s.rnd() * 150), r: 0, vr: (s.rnd() - 0.5) * 6, c: C }); } }
      for (const f of s.items) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 620 * dt; f.r += f.vr * dt; }
      if (I.down && I.path.length > 1) { const [[x0, y0], [x1, y1]] = [I.path[0], I.path[I.path.length - 1]]; s.trail.push([x1, y1, t]);
        for (const f of s.items) { if (f.hit) continue; const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, k = clamp(((f.x - x0) * dx + (f.y - y0) * dy) / L, 0, 1); if (Math.hypot(f.x - x0 - dx * k, f.y - y0 - dy * k) < 30) { f.hit = true; lk2Cut(f, dx, dy);
          if (f.bomb) { s.score = Math.max(0, s.score - 5); azPop(f.x, f.y, '-5 💥', '#ff6b5a', 1); azBurst(f.x, f.y, '#ffb03c', 26, 300); azShake(14); sfx.boom(); fx.vib(120); }
          else { s.cut = t - s.cutT < 0.35 ? s.cut + 1 : 1; s.cutT = t; const add = s.cut >= 3 ? 2 : 1; s.score += add; azPop(f.x, f.y, s.cut >= 3 ? `连切 ×${s.cut}  +${add}` : '+1', s.cut >= 3 ? '#ffd84a' : '#fff'); azBurst(f.x, f.y, f.c[f.e] || '#fff', 12); sfx.pop(); } } } }
      s.trail = s.trail.filter(p => t - p[2] < 0.18); s.items = s.items.filter(f => !f.hit && f.y < 620);
    },
    draw(ctx, s, env) { lk2FruitDraw(ctx, s, env); // 画面在 look_2.js
    },
  });

  // ───────── 🏗️ 叠高楼 ─────────
  azDef('stack', {
    bg: 1,
    icon: '🏗️', name: '叠高楼', sub: '看准了点一下，叠越高越好', how: '方块左右移动，点一下就放下去。没对准的部分会被切掉，方块越来越小；完全没叠到就结束。对得很准有奖励，方块会变回大一点。看谁叠最高。', tags: ['动作', '小游戏', '对战'], color: '#4aa3df', cap: 90, botRate: 0.75, unit: ' 层',
    tip: ['方块移到正上方就点一下', '对得准 = 完美，方块变大'],
    fmt: v => v + ' 层',
    init: () => ({ blocks: [{ x: 110, w: 140 }], cur: { x: 0, w: 140, dir: 1 }, cam: 0, falls: [], perfect: 0 }),
    tick(s, dt, I, t) {
      const c = s.cur, top = s.blocks[s.blocks.length - 1], sp = 150 + Math.min(260, s.score * 9);
      c.x += c.dir * sp * dt; if (c.x < -20) { c.x = -20; c.dir = 1; } if (c.x + c.w > 380) { c.x = 380 - c.w; c.dir = -1; }
      if (I.taps.length || I.kp.includes(' ')) {
        const l = Math.max(c.x, top.x), r = Math.min(c.x + c.w, top.x + top.w), w = r - l;
        if (w <= 0) { s.dead = true; s.falls.push({ x: c.x, w: c.w, y: 0, vy: 0, lv: s.blocks.length }); return; }
        const perf = Math.abs(c.x - top.x) < 5; let nb = { x: l, w };
        if (perf) { s.perfect++; nb = { x: top.x, w: Math.min(140, top.w + (s.perfect >= 2 ? 8 : 0)) }; azPop(180, 150, s.perfect >= 2 ? `完美 ×${s.perfect}！` : '完美！', '#ffd84a', 1); sfx.ok(); azBurst(nb.x + nb.w / 2, 190, '#ffd84a', 14); }
        else { s.perfect = 0; s.falls.push(c.x < top.x ? { x: c.x, w: top.x - c.x, y: 0, vy: 0, lv: s.blocks.length } : { x: r, w: c.x + c.w - r, y: 0, vy: 0, lv: s.blocks.length }); sfx.tap(); }
        s.blocks.push(nb); s.score = s.blocks.length - 1; fx.vib(15);
        s.cur = { x: s.score % 2 ? 380 - nb.w : -20, w: nb.w, dir: s.score % 2 ? -1 : 1 };
      }
      s.cam += (Math.max(0, s.blocks.length - 6) * 30 - s.cam) * Math.min(1, dt * 6);
      for (const f of s.falls) { f.vy += 900 * dt; f.y += f.vy * dt; } s.falls = s.falls.filter(f => f.y < 700);
    },
    draw(ctx, s, env) { lk1Stack(ctx, s, env); },
  });

  // ───────── 🧧 接红包 ─────────
  azDef('catch', {
    bg: 1,
    icon: '🧧', name: '接红包', sub: '拖着篮子接红包，躲炸弹', how: '手指左右拖动篮子。接到 🧧 +1、🍊 +1、💰 +3；接到 💣 扣 3 分还会晕一下。越后面掉越快。40 秒看谁接最多。', tags: ['动作', '小游戏', '对战'], color: '#d2443a', dur: 40, botRate: 1.5,
    tip: ['手指按着左右拖篮子', '🧧 🍊 💰 要接，💣 要躲'],
    init: ({ rnd }) => ({ rnd, bx: 180, items: [], next: 0.4, stun: 0 }),
    tick(s, dt, I, t) {
      s.stun = Math.max(0, s.stun - dt);
      if (!s.stun) { if (I.down) s.bx += (clamp(I.x, 36, 324) - s.bx) * Math.min(1, dt * 22); s.bx = clamp(s.bx + ((I.keys.arrowright || I.keys.d ? 1 : 0) - (I.keys.arrowleft || I.keys.a ? 1 : 0)) * 420 * dt, 36, 324); }
      if (t >= s.next) { s.next = t + Math.max(0.2, 0.62 - t * 0.011); const r = s.rnd(), e = r < 0.17 ? '💣' : r < 0.25 ? '💰' : r < 0.6 ? '🧧' : '🍊'; s.items.push({ e, x: 30 + s.rnd() * 300, y: -30, vy: 190 + t * 6 + s.rnd() * 80, r: (s.rnd() - 0.5) * 0.6 }); }
      for (const f of s.items) { f.y += f.vy * dt; if (!f.got && f.y > 468 && f.y < 512 && Math.abs(f.x - s.bx) < 44) { f.got = true;
        if (f.e === '💣') { s.score = Math.max(0, s.score - 3); s.stun = 0.7; azPop(f.x, 450, '-3', '#ff6b5a', 1); azBurst(f.x, 480, '#ffb03c', 22, 260); azShake(12); sfx.boom(); fx.vib(100); }
        else { const add = f.e === '💰' ? 3 : 1; s.score += add; azPop(f.x, 450, '+' + add, add > 1 ? '#ffd84a' : '#fff', add > 1); azBurst(f.x, 480, f.e === '🍊' ? '#ffa53c' : '#ff5a4a', 8); sfx.pop(); } } }
      s.items = s.items.filter(f => !f.got && f.y < 600);
    },
    draw(ctx, s, env) { lk2CatchDraw(ctx, s, env); // 画面在 look_2.js
    },
  });

  // ───────── 🎹 别踩白块 ─────────
  azDef('tiles', {
    bg: 1,
    icon: '🎹', name: '别踩白块', sub: '只踩黑色的，越来越快', how: '黑色方块一直往下掉，每个都要点到。点到白色的、或者漏掉一个黑色的就结束。越后面越快，看谁点最多。电脑可以用 D F J K。', tags: ['动作', '小游戏', '对战'], color: '#555b66', cap: 75, botRate: 2.6, unit: ' 块',
    tip: ['只点黑色的方块', '点到白色 / 漏掉一个 = 结束'], fmt: v => v + ' 块',
    init: ({ rnd }) => ({ rnd, rows: [], off: 0, n: 0, bad: null }),
    tick(s, dt, I, t) {
      const H = 130, sp = 230 + t * 11; s.off += sp * dt;
      while (s.n * H - s.off < 0) s.rows.push({ i: s.n++, c: Math.floor(s.rnd() * 4), hit: false });
      const Y = r => s.off - r.i * H - H; // 这一排的上面那条边
      const taps = I.taps.map(p => ({ col: Math.floor(clamp(p.x, 0, 359) / 90), y: p.y }));
      for (const k of I.kp) { const col = 'dfjk'.indexOf(k); if (col >= 0) { const low = s.rows.find(r => !r.hit); taps.push({ col, y: low ? Y(low) + H / 2 : 0 }); } }
      for (const tp of taps) { const r = s.rows.find(r => tp.y >= Y(r) - 14 && tp.y < Y(r) + H + 14 && !r.hit && r.c === tp.col) || s.rows.find(r => tp.y >= Y(r) && tp.y < Y(r) + H);
        if (r && r.c === tp.col && !r.hit) { r.hit = true; s.score++; sfx.tap(); fx.vib(8); azBurst(tp.col * 90 + 45, Y(r) + H / 2, '#8fd3ff', 6, 120); }
        else if (r && r.c !== tp.col) { s.bad = { col: tp.col, i: r.i }; s.dead = true; return; } }
      for (const r of s.rows) if (!r.hit && Y(r) > 560) { s.bad = { col: r.c, i: r.i }; s.dead = true; s.off -= 120; return; }
      s.rows = s.rows.filter(r => Y(r) < 600);
    },
    draw(ctx, s, env) { lk1Tiles(ctx, s, env); },
  });

  // ───────── 🦖 小恐龙快跑 ─────────
  azDef('dino', {
    keep: 1,
    bg: 1,
    icon: '🦖', name: '小恐龙快跑', sub: '点一下跳，可以二段跳', how: '恐龙自己跑，点一下跳过仙人掌 🌵，在空中可以再跳一次。飞鸟 🦅 飞得低就跳过去，飞得高就不要跳。撞到就结束，越跑越快，看谁跑最远。', tags: ['动作', '小游戏', '对战'], color: '#6aa84f', cap: 90, botRate: 9, unit: ' 米',
    tip: ['点一下 = 跳，空中再点 = 二段跳', '🌵 跳过去，高的 🦅 不要跳'], fmt: v => v + ' 米',
    init: ({ rnd }) => ({ rnd, y: 0, vy: 0, jumps: 0, obs: [], next: 1.2, dist: 0, leg: 0 }),
    tick(s, dt, I, t) {
      const sp = 250 + Math.min(330, t * 7); s.dist += sp * dt; s.score = Math.floor(s.dist / 25); s.leg += dt * sp / 30;
      if ((I.taps.length || I.kp.includes(' ') || I.kp.includes('arrowup')) && s.jumps < 2) { s.vy = s.jumps ? 520 : 600; s.jumps++; sfx.tap(); azBurst(70, 400 - s.y, '#d9c7a0', 5, 80); }
      s.vy -= 1700 * dt; s.y = Math.max(0, s.y + s.vy * dt); if (s.y === 0) { s.vy = 0; s.jumps = 0; }
      if (t >= s.next) { s.next = t + Math.max(0.75, 1.5 - t * 0.012) + s.rnd() * 0.7; const r = s.rnd(); s.obs.push(r < 0.62 ? { e: '🌵', x: 400, h: 0, w: 22, t: 44 } : r < 0.82 ? { e: '🌵', x: 400, h: 0, w: 40, t: 44, two: 1 } : r < 0.92 ? { e: '🦅', x: 400, h: 12, w: 26, t: 34 } : { e: '🦅', x: 400, h: 92, w: 26, t: 34 }); }
      for (const o of s.obs) { o.x -= sp * dt; if (Math.abs(o.x - 70) < o.w / 2 + 14 && s.y < o.h + o.t - 6 && s.y + 44 > o.h + 6) { s.dead = true; azBurst(70, 380 - s.y, '#ff6b5a', 20, 260); } }
      s.obs = s.obs.filter(o => o.x > -50);
    },
    draw(ctx, s, env) { lk2DinoDraw(ctx, s, env); // 画面在 look_2.js
    },
  });

  // ───────── ⛏️ 黄金矿工 ─────────
  azDef('miner', {
    bg: 1,
    icon: '⛏️', name: '黄金矿工', sub: '看准角度放钩子，抓金子', how: '钩子会左右摆，看准了点一下放下去。抓到的东西越重拉越慢：大金块 5 分、小金块 2 分、钻石 💎 8 分（很轻）、石头 🪨 1 分（很重，浪费时间）、礼物 🎁 随机。45 秒看谁抓最多。', tags: ['小游戏', '对战', '运气'], color: '#c9972e', dur: 45, botRate: 0.85,
    tip: ['钩子指着金子的时候点一下', '💎 最值钱，🪨 浪费时间'],
    init: ({ rnd }) => { const s = { rnd, ang: 0, at: 0, len: 40, st: 'swing', got: null, items: [] }; s.fill = () => { for (let i = 0; i < 9; i++) { const r = rnd(), k = r < 0.3 ? ['🟡', 5, 22, 0.35] : r < 0.6 ? ['🟡', 2, 13, 0.75] : r < 0.75 ? ['💎', 8, 13, 1.1] : r < 0.93 ? ['🪨', 1, 20, 0.28] : ['🎁', 0, 15, 0.8]; s.items.push({ e: k[0], v: k[1], r: k[2], sp: k[3], x: 30 + rnd() * 300, y: 200 + rnd() * 320 }); } }; s.fill(); return s; },
    tick(s, dt, I, t) {
      const ox = 180, oy = 96;
      if (s.st === 'swing') { s.at += dt; s.ang = Math.sin(s.at * 1.9) * 1.2; if (I.taps.length || I.kp.includes(' ')) { s.st = 'out'; sfx.whoosh(); } }
      else if (s.st === 'out') { s.len += 520 * dt; const hx = ox + Math.sin(s.ang) * s.len, hy = oy + Math.cos(s.ang) * s.len; const it = s.items.find(i => Math.hypot(i.x - hx, i.y - hy) < i.r + 8); if (it) { s.got = it; s.st = 'back'; sfx.hit(); fx.vib(20); } else if (hx < 0 || hx > 360 || hy > 560) s.st = 'back'; }
      else { s.len -= 520 * (s.got ? s.got.sp : 1.6) * dt; if (s.got) { s.got.x = ox + Math.sin(s.ang) * (s.len + s.got.r); s.got.y = oy + Math.cos(s.ang) * (s.len + s.got.r); }
        if (s.len <= 40) { s.len = 40; s.st = 'swing'; if (s.got) { const v = s.got.v || 1 + Math.floor(s.rnd() * 10); s.score += v; azPop(180, 70, '+' + v, v >= 5 ? '#ffd84a' : '#fff', v >= 5); azBurst(180, 96, '#ffd84a', v * 2); v >= 5 ? sfx.ok() : sfx.pop(); s.items = s.items.filter(i => i !== s.got); s.got = null; if (s.items.filter(i => i.e !== '🪨').length < 3) s.fill(); } } }
    },
    draw(ctx, s, env) {
      lk5Blit(ctx, lk5Mine(), 0, 0, 360, 560); // 矿洞（画一次存成图）
      for (const i of s.items) { if (i.e === '🟡') lk5Gold(ctx, i.x, i.y, i.r, env.t); else azE(ctx, i.e, i.x, i.y, i.r * 2.2); }
      const hx = 180 + Math.sin(s.ang) * s.len, hy = 96 + Math.cos(s.ang) * s.len; ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(180, 96); ctx.lineTo(hx, hy); ctx.stroke();
      lk5Claw(ctx, hx, hy, s.ang, !!s.got); lk5Miner(ctx, s, env.t);
    },
  });

  // ═════════ 更多小游戏（用 g_akit.js 的引擎）═════════
  const azRaceFmt = v => (v >= 1000 ? ((100000 - v) / 1000).toFixed(2) + ' 秒' : v + ' 米');
  function azTrack(ctx, env, myM, e) { // 直的跑道：每个人一条，从下面跑到上面
    const B = env.board, n = B.length, lw = Math.min(70, 336 / n), x0 = 180 - (lw * n) / 2;
    ctx.fillStyle = '#b5523a'; ctx.fillRect(x0 - 4, 96, lw * n + 8, 396);
    B.forEach((b, i) => { const x = x0 + i * lw, mine = b.id === me.id, m = mine ? myM : b.sc >= 1000 ? 100 : b.p || 0;
      ctx.fillStyle = i % 2 ? '#c8644a' : '#d06e52'; ctx.fillRect(x, 100, lw, 388); if (mine) { ctx.fillStyle = 'rgba(246,226,168,.22)'; ctx.fillRect(x, 100, lw, 388); }
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.strokeRect(x, 100, lw, 388);
      azE(ctx, m >= 100 ? '🏁' : mine ? e : '🏃', x + lw / 2, 470 - clamp(m, 0, 100) * 3.5, Math.min(34, lw * 0.8), 0, false);
      azT(ctx, pname(b.id).slice(0, 3), x + lw / 2, 500, `${mine ? 800 : 600} 10px sans-serif`, mine ? '#ffe08a' : '#fff'); });
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#111' : '#fff'; ctx.fillRect(x0 + (i * lw * n) / 12, 106, (lw * n) / 12 + 1, 8); }
  }

  // ───────── 👀 眼力王 ─────────
  azDef('eye', {
    bg: 1,
    icon: '👀', name: '眼力王', sub: '找出颜色不一样的那一格', how: '一堆格子里面有一格颜色有一点点不一样，找到就点它。越后面格子越多、颜色越像。点错会卡 0.6 秒。40 秒看谁找到最多。', tags: ['小游戏', '对战'], color: '#9b59b6', dur: 40, botRate: 0.75, unit: ' 关',
    tip: ['找出颜色不一样的那一格', '点错会卡一下'], fmt: v => v + ' 关',
    init: ({ rnd }) => { const s = { rnd, frz: 0, born: 0 }; s.next = t => { const lv = s.score || 0, n = Math.min(7, 2 + Math.floor((lv + 1) / 2)); s.n = n; s.odd = Math.floor(rnd() * n * n); s.h = Math.floor(rnd() * 360); s.d = Math.max(4, 22 - lv * 1.2) * (rnd() < 0.5 ? 1 : -1); s.born = t; }; s.next(0); return s; },
    tick(s, dt, I, t) {
      s.frz = Math.max(0, s.frz - dt); if (s.frz) return;
      for (const p of I.taps) { const cs = 320 / s.n, cx = Math.floor((p.x - 20) / cs), cy = Math.floor((p.y - 140) / cs); if (cx < 0 || cy < 0 || cx >= s.n || cy >= s.n) continue;
        if (cy * s.n + cx === s.odd) { s.score++; azPop(p.x, p.y - 20, '✓', '#8dffb8', 1); azBurst(p.x, p.y, `hsl(${s.h},70%,60%)`, 12); sfx.ok(); s.next(t); }
        else { s.frz = 0.6; azShake(8); sfx.err(); fx.vib(40); azPop(p.x, p.y - 20, '✗', '#ff6b5a', 1); } break; }
    },
    same: (s, env) => (s.lk1 && s.lk1.sc === s.score && !s.frz && env.t - s.born > 0.3 && !(env.now - s.lk1.at < 1100) ? s.born + '|' + s.score + '|' + s.odd : ''),
    draw(ctx, s, env) { lk1Eye(ctx, s, env); },
  });

  // ───────── 🏃 百米冲刺 ─────────
  azDef('sprint', {
    keep: 1,
    bg: 1,
    icon: '🏃', name: '百米冲刺', sub: '左右左右一直按，看谁最快', how: '左脚、右脚轮流按（屏幕左半边 / 右半边，电脑用 ← →），按越快跑越快。同一边连按两次会绊倒变慢。先跑完 100 米的赢。', tags: ['动作', '小游戏', '对战'], color: '#e07a2b', cap: 30, fmt: azRaceFmt, endSub: '最快到终点的人赢',
    tip: ['左、右、左、右 轮流按', '同一边连按会绊倒'],
    bot: (k, t) => { const v = 4.6 + k * 3.6, m = Math.min(100, v * t); return m >= 100 ? { sc: 100000 - Math.round(100000 / v), p: 100, done: 1 } : { sc: Math.floor(m), p: m }; },
    pub: s => Math.round(s.m),
    init: () => ({ m: 0, v: 0, side: '', step: 0, trip: 0 }),
    tick(s, dt, I, t) {
      const hits = I.taps.map(p => (p.x < 180 ? 'L' : 'R')); for (const k of I.kp) { if (k === 'arrowleft' || k === 'a') hits.push('L'); if (k === 'arrowright' || k === 'd') hits.push('R'); }
      for (const h of hits) { if (h !== s.side) { s.v = Math.min(13, s.v + 1.45); s.step++; sfx.tap(); fx.vib(6); } else { s.v *= 0.55; s.trip = 0.4; sfx.err(); azPop(180, 300, '绊倒！换脚', '#ff9a7a'); } s.side = h; }
      s.trip = Math.max(0, s.trip - dt); s.v *= 1 - Math.min(1, 1.5 * dt); s.m += s.v * dt;
      if (s.m >= 100) { s.m = 100; s.done = true; s.score = 100000 - Math.round(t * 1000); azBurst(180, 110, '#ffd84a', 30, 260); } else s.score = Math.floor(s.m);
    },
    draw(ctx, s, env) {
      lk3Track(ctx, env, s.m, { st: s.trip ? 'trip' : s.v > 0.6 ? 'run' : 'idle', k: 0.4 - s.trip, v: s.v });
      const nx = s.side === 'L' ? 'R' : s.side === 'R' ? 'L' : '';
      [['L', 90], ['R', 270]].forEach(([k, x]) => { azRR(ctx, x - 80, 512, 160, 44, 14, nx === k || !nx ? '#ffe08a' : 'rgba(0,0,0,.35)'); azT(ctx, k === 'L' ? '🦶 左' : '右 🦶', x, 534, '900 18px sans-serif', nx === k || !nx ? '#2a1a08' : '#aaa', 'center', null); });
      azT(ctx, `${s.v.toFixed(1)} m/s`, 180, 84, '700 12px sans-serif', '#fff');
    },
  });

  // ───────── 🚦 一二三木头人 ─────────
  const rlSched = seed => { const r = rng32(seed + 99), a = []; let t = 0; while (t < 70) { const g = 1.4 + r() * 2.8, red = 1.4 + r() * 1.6; a.push([t, t + g, t + g + 0.38, t + g + 0.38 + red]); t += g + 0.38 + red; } return a; };
  const rlState = (sch, t) => { const c = sch.find(x => t < x[3]) || sch[sch.length - 1]; return t < c[1] ? ['green', (t - c[0]) / (c[1] - c[0])] : t < c[2] ? ['warn', 1] : ['red', t - c[2]]; };
  azDef('redlight', {
    keep: 1,
    bg: 1,
    icon: '🚦', name: '一二三木头人', sub: '按住就跑，她回头就不要动', how: '按住屏幕就往前跑，放开就停。她念「一二三木头人」的时候可以跑；她一回头（变红）你还在动，就被抓到，退后 25 米。先到 100 米的赢。', tags: ['动作', '小游戏', '对战', '派对'], color: '#27ae60', cap: 60, fmt: azRaceFmt, endSub: '最快到终点的人赢',
    tip: ['按住 = 跑，放开 = 停', '她回头（变红）还在动 = 退后 25 米'],
    bot: (k, t) => { const v = 2.2 + k * 2.6, m = Math.min(100, v * t); return m >= 100 ? { sc: 100000 - Math.round(100000 / v), p: 100, done: 1 } : { sc: Math.floor(m), p: m }; },
    pub: s => Math.round(s.m),
    init: ({ g }) => ({ sch: rlSched(g.seed), m: 0, frz: 0, st: 'green', k: 0, caught: 0 }),
    tick(s, dt, I, t) {
      const [st, k] = rlState(s.sch, t); if (st !== s.st) { if (st === 'red') sfx.err(); if (st === 'green') sfx.go(); } s.st = st; s.k = k;
      s.frz = Math.max(0, s.frz - dt); const run = (I.down || I.keys[' ']) && !s.frz; s.run = run;
      if (run) { s.m += 9.5 * dt; if (st === 'red' && k > 0.16) { s.m = Math.max(0, s.m - 25); s.frz = 1.1; s.caught++; azShake(14); azPop(180, 280, '被抓到！-25 米', '#ff6b5a', 1); sfx.boom(); fx.vib([150, 60, 150]); } }
      if (s.m >= 100) { s.m = 100; s.done = true; s.score = 100000 - Math.round(t * 1000); azBurst(180, 110, '#ffd84a', 30, 260); } else s.score = Math.floor(s.m);
    },
    draw(ctx, s, env) {
      const red = s.st === 'red', warn = s.st === 'warn';
      lk3Track(ctx, env, s.m, { red: 1, stop: red, st: s.frz ? 'caught' : s.run ? 'run' : 'idle', k: 1.1 - s.frz, v: 0 }); lk3Giant(ctx, s.st, env.now);
      const chant = '一二三木头人', nC = red || warn ? chant.length : Math.floor(s.k * chant.length);
      azT(ctx, red ? '不要动！' : chant.slice(0, nC) + (warn ? '！' : '…'), 110, 62, `900 ${red ? 26 : 20}px sans-serif`, red ? '#ff8a7a' : '#fff', 'left');
      ctx.beginPath(); ctx.arc(22, 62, 10, 0, 7); ctx.fillStyle = red ? '#ff4a3a' : warn ? '#ffc53a' : '#4ade80'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      azRR(ctx, 60, 512, 240, 44, 14, s.run ? '#ffe08a' : 'rgba(0,0,0,.4)'); azT(ctx, s.frz ? '😱 被抓到了…' : '按住这里跑', 180, 534, '900 17px sans-serif', s.run ? '#2a1a08' : '#ddd', 'center', null);
    },
  });

  // ───────── 👹 一起打大魔王（合作）─────────
  azDef('boss', {
    keep: 1,
    icon: '👹', name: '一起打大魔王', sub: '全队合作，60 秒内打死它', how: '大魔王会在三条路之间走来走去。点它所在的那条路，你就跳过去打它。地上出现红色警告就快走开，不然被砸到扣一颗心；心没了要躺 3 秒。全队的伤害加起来，60 秒内把血打完就赢。', tags: ['合作', '动作', '小游戏'], color: '#8e44ad', dur: 60, coop: true, botRate: 1.5,
    goal: g => g.ids.reduce((a, id) => a + (isBot(id) ? 45 : 120), 0),
    tip: ['点大魔王那条路 = 跳过去打它', '地上变红就快走开！全队一起打'],
    pub: s => s.lane + 1,
    init: ({ g }) => ({ r1: rng32(g.seed + 1), r2: rng32(g.seed + 2), lane: 1, bl: 1, bx: 180, mv: 2, sl: 3.2, slam: null, hp: 3, down: 0, inv: 0, hitT: 0 }),
    tick(s, dt, I, t) {
      if (t >= s.mv) { s.mv = t + 1.3 + s.r1() * 1.5; s.bl = (s.bl + 1 + Math.floor(s.r1() * 2)) % 3; }
      s.bx += (60 + s.bl * 120 - s.bx) * Math.min(1, dt * 7);
      if (!s.slam && t >= s.sl) { const a = s.r2() < 0.7 ? s.bl : Math.floor(s.r2() * 3), ls = [a]; if (t > 30) ls.push((a + 1 + Math.floor(s.r2() * 2)) % 3); s.slam = { ls, at: t + 0.9 }; sfx.tick(); }
      if (s.slam && t >= s.slam.at) { if (s.slam.ls.includes(s.lane) && !s.down && s.inv <= 0) { s.hp--; s.inv = 1; azShake(14); sfx.boom(); fx.vib(120); azPop(60 + s.lane * 120, 420, '-❤️', '#ff6b5a', 1); if (s.hp <= 0) s.down = 3; } s.slam.ls.forEach(l => azBurst(60 + l * 120, 470, '#ff6b3c', 14, 220)); s.sl = t + Math.max(1.1, 2.3 - t * 0.02) + s.r2() * 0.8; s.slam = null; }
      s.inv = Math.max(0, s.inv - dt); s.hitT = Math.max(0, s.hitT - dt);
      if (s.down) { s.down = Math.max(0, s.down - dt); if (!s.down) { s.hp = 2; s.inv = 1.2; } return; }
      const hit = () => { if (s.lane === s.bl) { s.score++; s.hitT = 0.12; azPop(s.bx + (Math.random() - 0.5) * 60, 230, '-1', '#ffd84a'); azBurst(s.bx, 200, '#c58cff', 4, 140); sfx.tap(); fx.vib(8); } };
      for (const p of I.taps) { s.lane = clamp(Math.floor(p.x / 120), 0, 2); hit(); }
      for (const k of I.kp) { if (k === 'arrowleft' || k === 'a') s.lane = Math.max(0, s.lane - 1); if (k === 'arrowright' || k === 'd') s.lane = Math.min(2, s.lane + 1); if (k === ' ') hit(); }
    },
    draw(ctx, s, env) {
      const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#2a1440'); g.addColorStop(1, '#120a1c'); ctx.fillStyle = g; ctx.fillRect(0, 0, 360, 560);
      for (let l = 0; l < 3; l++) { ctx.fillStyle = l % 2 ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.06)'; ctx.fillRect(l * 120, 90, 120, 470); if (s.slam && s.slam.ls.includes(l)) { ctx.fillStyle = `rgba(255,50,40,${0.25 + 0.25 * Math.sin(env.now / 50)})`; ctx.fillRect(l * 120, 90, 120, 470); azT(ctx, '⚠️', 60 + l * 120, 330, '40px sans-serif'); } }
      const dead = env.team >= azGoal(GAMES.boss.spec, env.g); if (dead && env.run) s.done = true; { const by = 190 + Math.sin(env.now / 300) * 8, rg = ctx.createRadialGradient(s.bx, by, 10, s.bx, by, 90); rg.addColorStop(0, s.hitT ? 'rgba(255,220,120,.55)' : 'rgba(200,90,255,.4)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(s.bx - 100, by - 100, 200, 200); azE(ctx, dead ? '💀' : s.hitT ? '😡' : '👹', s.bx, by, s.hitT ? 124 : 112, s.hitT ? 0.08 : 0); }
      env.board.forEach((b, i) => { if (b.id === me.id || !b.p) return; const x = 60 + (b.p - 1) * 120 + ((i % 3) - 1) * 26; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(x, 520, 13, 0, 7); ctx.fillStyle = pcolor(b.id); ctx.fill(); azT(ctx, pname(b.id).slice(0, 1), x, 521, '800 12px sans-serif', '#111', 'center', null); ctx.globalAlpha = 1; });
      ctx.globalAlpha = s.inv && Math.floor(env.now / 90) % 2 ? 0.4 : 1; azE(ctx, s.down ? '😵' : '🧙', 60 + s.lane * 120, 450, 54); ctx.globalAlpha = 1;
      azT(ctx, s.down ? `躺 ${s.down.toFixed(1)} 秒` : '❤️'.repeat(s.hp) + '🖤'.repeat(3 - s.hp), 60 + s.lane * 120, 404, '14px sans-serif');
      azT(ctx, `你打了 ${s.score}`, 12, 24, '900 18px sans-serif', '#ffe08a', 'left');
    },
    noScore: true,
  });

  // ───────── 🥁 节奏鼓（合作）─────────
  azDef('drum', {
    icon: '🥁', name: '节奏鼓', sub: '全队合作，跟着拍子打鼓', how: '鼓从上面掉下来，掉到线的时候点那一条路（电脑用 J K L 或 ← ↓ →）。打得准 +3，差一点 +1，连续打中 10 个以上每下多 1 分。全队的分数加起来到目标就过关。', tags: ['合作', '小游戏', '动作'], color: '#e67e22', dur: 45, coop: true, botRate: 3,
    goal: g => g.ids.reduce((a, id) => a + (isBot(id) ? 70 : 150), 0),
    tip: ['鼓掉到线的时候，点那一条路', '全队的分数加起来要到目标'],
    init: ({ rnd }) => { const notes = []; for (let t = 2; t < 44; t += t < 16 ? 0.52 : 0.39) { const l = Math.floor(rnd() * 3); notes.push({ t, l }); if (rnd() < 0.14) notes.push({ t, l: (l + 1 + Math.floor(rnd() * 2)) % 3 }); } return { notes, combo: 0, glow: [0, 0, 0], msg: '', msgT: 0 }; },
    tick(s, dt, I, t) {
      const hits = I.taps.map(p => clamp(Math.floor(p.x / 120), 0, 2)); for (const k of I.kp) { const i = ['j', 'k', 'l'].indexOf(k), j = ['arrowleft', 'arrowdown', 'arrowright'].indexOf(k); if (i >= 0) hits.push(i); if (j >= 0) hits.push(j); }
      for (const l of hits) { s.glow[l] = 0.15; const n = s.notes.find(n => !n.hit && !n.miss && n.l === l && Math.abs(n.t - t) < 0.2);
        if (n) { n.hit = true; const perf = Math.abs(n.t - t) < 0.085; s.combo++; const add = (perf ? 3 : 1) + (s.combo >= 10 ? 1 : 0); s.score += add; s.msg = perf ? '完美！' : '不错'; s.msgT = 0.4; azBurst(60 + l * 120, 450, perf ? '#ffd84a' : '#8fd3ff', perf ? 14 : 7); perf ? sfx.ok() : sfx.tap(); fx.vib(10); } else { s.combo = 0; sfx.tap(); } }
      for (const n of s.notes) if (!n.hit && !n.miss && t > n.t + 0.2) { n.miss = true; s.combo = 0; s.msg = '漏了'; s.msgT = 0.4; }
      s.glow = s.glow.map(v => Math.max(0, v - dt)); s.msgT = Math.max(0, s.msgT - dt);
    },
    draw(ctx, s, env) {
      ctx.fillStyle = '#1b130c'; ctx.fillRect(0, 0, 360, 560); const C = ['#ff7b6b', '#ffd35a', '#6bc5ff'];
      for (let l = 0; l < 3; l++) { ctx.fillStyle = s.glow[l] ? C[l] + '55' : l % 2 ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.06)'; ctx.fillRect(l * 120, 86, 120, 474); ctx.beginPath(); ctx.arc(60 + l * 120, 450, 40, 0, 7); ctx.strokeStyle = C[l]; ctx.lineWidth = s.glow[l] ? 8 : 4; ctx.stroke(); azT(ctx, 'JKL'[l], 60 + l * 120, 520, '700 13px sans-serif', 'rgba(255,255,255,.35)', 'center', null); }
      for (const n of s.notes) { if (n.hit) continue; const y = 450 - (n.t - env.t) * 270; if (y < 70 || y > 600) continue; ctx.globalAlpha = n.miss ? 0.3 : 1; ctx.beginPath(); ctx.arc(60 + n.l * 120, y, 32, 0, 7); ctx.fillStyle = C[n.l]; ctx.fill(); azE(ctx, '🥁', 60 + n.l * 120, y, 34); ctx.globalAlpha = 1; }
      if (s.msgT) azT(ctx, s.msg, 180, 360, '900 24px sans-serif', s.msg === '漏了' ? '#ff8a7a' : '#ffd84a');
      if (s.combo >= 3) azT(ctx, `连击 ${s.combo}${s.combo >= 10 ? ' 🔥' : ''}`, 180, 392, '800 15px sans-serif');
    },
  });

  // ───────── 🎯 射箭 ─────────
  azDef('archery', {
    icon: '🎯', name: '射箭', sub: '点两下：先定左右，再定上下', how: '每人 8 支箭。准星先左右扫，点一下定住；再上下扫，再点一下就射出去。越靠近靶心越高分（最高 10 分），越后面准星越快，后面 4 支箭靶还会动。总分最高的赢。', tags: ['小游戏', '对战'], color: '#c0392b', cap: 80, endSub: '8 支箭，总分最高的人赢',
    tip: ['点第一下：定左右', '点第二下：定上下，射！'],
    bot: (k, t) => { const n = Math.min(8, Math.floor(t / 4)); return { sc: Math.round(n * (4 + k * 6)), done: n >= 8 }; },
    init: ({ rnd }) => ({ rnd, n: 0, ph: 'x', a: rnd() * 6, ax: 0, ay: 0, fly: 0, shots: [], last: null }),
    tick(s, dt, I, t) {
      const sp = 2.2 + s.n * 0.32, tx = 180 + (s.n >= 4 ? Math.sin(t * 1.3) * 45 : 0); s.tx = tx;
      if (s.ph === 'x' || s.ph === 'y') { s.a += sp * dt; const v = Math.sin(s.a); if (s.ph === 'x') s.ax = 180 + v * 160; else s.ay = 230 + v * 160;
        if (I.taps.length || I.kp.includes(' ')) { sfx.tap(); if (s.ph === 'x') { s.ph = 'y'; s.a = s.rnd() * 6; } else { s.ph = 'fly'; s.fly = 0.32; sfx.whoosh(); } } }
      else if (s.ph === 'fly') { s.fly -= dt; if (s.fly <= 0) { const d = Math.hypot(s.ax - tx, s.ay - 230), pts = Math.max(0, 10 - Math.floor(d / 12.5)); s.score += pts; s.shots.push({ dx: s.ax - tx, dy: s.ay - 230 }); azPop(s.ax, s.ay - 24, pts ? '+' + pts : '脱靶', pts >= 9 ? '#ffd84a' : '#fff', pts >= 9); if (pts >= 9) { azBurst(s.ax, s.ay, '#ffd84a', 20); sfx.ok(); } else sfx.hit(); fx.vib(20); s.n++; if (s.n >= 8) s.done = true; else { s.ph = 'x'; s.a = s.rnd() * 6; } } }
    },
    draw(ctx, s, env) {
      const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#9ed6f5'); g.addColorStop(0.75, '#d8f0c0'); g.addColorStop(1, '#7fb85a'); ctx.fillStyle = g; ctx.fillRect(0, 0, 360, 560);
      const tx = s.tx || 180; ['#fff', '#222', '#3b8ee0', '#e5483b', '#f2c230'].forEach((c, i) => { ctx.beginPath(); ctx.arc(tx, 230, 125 - i * 25, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.stroke(); });
      for (const p of s.shots) { ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(tx + p.dx, 230 + p.dy, 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx + p.dx, 230 + p.dy); ctx.lineTo(tx + p.dx + 10, 230 + p.dy + 22); ctx.stroke(); }
      if (s.ph !== 'fly' && !s.over) { ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(s.ax, 60); ctx.lineTo(s.ax, 400); ctx.stroke(); if (s.ph === 'y') { ctx.beginPath(); ctx.moveTo(10, s.ay); ctx.lineTo(350, s.ay); ctx.stroke(); } ctx.setLineDash([]); }
      if (s.ph === 'fly') { const k = 1 - s.fly / 0.32; azE(ctx, '🏹', 180 + (s.ax - 180) * k, 500 + (s.ay - 500) * k, 30, -0.8); }
      azE(ctx, '🏹', 180, 500, 54, -0.8); azT(ctx, `还有 ${8 - s.n} 支箭`, 180, 544, '700 13px sans-serif', '#234');
      azT(ctx, s.ph === 'x' ? '点一下：定左右' : s.ph === 'y' ? '再点一下：定上下' : '', 180, 430, '800 15px sans-serif', '#fff');
    },
  });

  // ═════════ 一玩就会的派对游戏（第二批）═════════
  // 房主的手机当裁判：倒数、帮电脑出手都在 hostLoop 里做
  const ptT = {}, ptDone = new Set();
  function hostLoop(game, fn, ms = 250) {
    if (ptT[game]) return;
    ptT[game] = setInterval(() => { const s = S && S.phase === 'play' && S.game === game && S.g; if (!s) { clearInterval(ptT[game]); ptT[game] = null; return; } if (role === 'host') { ptGid = S.gid; try { fn(s, rNow()); } catch (e) { console.error(e); } } }, ms);
  }
  let ptGid = 0;
  const ptOnce = (k0, f) => { const k = code + '|' + ptGid + '|' + k0; /* 每间房的局号都从 1 开始：要带房间码，不然换了房间会当成做过了 */ if (ptDone.has(k)) return; ptDone.add(k); if (ptDone.size > 400) ptDone.clear(); const n = netFail + svLost, p = f(); if (p && p.then) p.then(ok => { if (!ok && netFail + svLost !== n) setTimeout(() => ptDone.delete(k), 1000); }); }; // 断网没存到、太多人同时按抢不到：一秒后让计时器再叫一次，不然全部人停在这里
  const ptRow = (V, ids, cur, tag) => `<div class="pt-row">${ids.map(id => `<div class="pt-p ${id === cur ? 'cur' : ''}">${avatar(id, 'sm')}<span>${esc(pname(id))}${id === V.you ? '（你）' : ''}</span>${tag ? tag(id) : ''}</div>`).join('')}</div>`;

  // ───────── 🎈 吹气球 ─────────
  const blPop = () => 6 + Math.floor(Math.random() * 18);
  function blPump(st, id, n) {
    const g = st.g; if (g.ph !== 'play' || g.ids[g.turn] !== id) return false;
    g.pumps += n; g.k = (g.k || 0) + 1; g.last = { by: id, n, k: g.k }; g.at = rNow();
    if (g.pumps >= g.pop) { g.pops[id] = (g.pops[id] || 0) + 1; g.ph = 'boom'; g.loser = id; } else g.turn = (g.turn + 1) % g.ids.length;
  }
  GAMES.balloon = {
    icon: '🎈', name: '吹气球', sub: '轮流打气，爆在谁手上谁输', how: '大家轮流帮同一个气球打气，轮到你可以打 1、2 或 3 下。没有人知道气球几下会爆——爆在谁手上，谁就记一次。打完全部气球，爆最少次的人赢。', tags: ['派对', '博弈', '运气'], color: '#ff5a7a', min: 2, max: 12, chips: false, fresh: true,
    defaults: { n: 5 },
    settings(V) { const o = gopt(V, 'balloon'); return `<label>几个气球</label><div class="seg">${[3, 5, 8].map(n => `<button class="${o.n === n ? 'on' : ''}" data-opt="balloon:n:${n}">${n} 个</button>`).join('')}</div>`; },
    start(st, ids) { return { ids: shuffle(ids), total: +gopt(st, 'balloon').n || 5, round: 1, turn: 0, pumps: 0, pop: blPop(), pops: {}, ph: 'play', last: null, at: rNow() }; },
    view(st) { const g = st.g; return { ...g, pop: g.ph === 'play' ? 0 : g.pop }; },
    acts: { pump(n) { save(st => blPump(st, me.id, n)); } },
    render(V) {
      const g = V.g, A = this.acts, cur = g.ids[g.turn], mine = cur === V.you && g.ph === 'play', K = `bl:${V.gid}`;
      hostLoop('balloon', (s, now) => {
        if (s.ph === 'play') { const c = s.ids[s.turn]; if (isBot(c) && now - s.at > 1100) ptOnce(`${K}:b:${s.k || 0}:${s.round}`, () => save(st => blPump(st, c, st.g.pumps > 14 ? 1 : 1 + Math.floor(Math.random() * 3)))); else if (!isBot(c) && now - s.at > 15000) ptOnce(`${K}:afk:${s.k || 0}:${s.round}`, () => save(st => blPump(st, c, 1))); }
        if (s.ph === 'boom' && now - s.at > 2800) ptOnce(`${K}:n:${s.round}`, () => save(st => { const q = st.g; if (q.ph !== 'boom') return false;
          if (q.round >= q.total) { q.ph = 'over'; award(st, q.ids.slice().sort((a, b) => (q.pops[a] || 0) - (q.pops[b] || 0))); return; }
          q.round++; q.pumps = 0; q.pop = blPop(); q.turn = q.ids.indexOf(q.loser); q.ph = 'play'; q.last = null; q.at = rNow(); }));
      });
      const tag = id => `<i class="pt-x">${'💥'.repeat(g.pops[id] || 0)}</i>`;
      let body, bar;
      if (g.ph === 'over') { const rk = g.ids.slice().sort((a, b) => (g.pops[a] || 0) - (g.pops[b] || 0)); body = `<div class="spy-t big">🏆 ${esc(pname(rk[0]))} 最稳！</div><div class="klist">${rk.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>爆 ${g.pops[id] || 0} 次</b></div>`).join('')}</div>`; bar = kt.endBar('bl'); }
      else {
        const boom = g.ph === 'boom', sc = Math.min(2.3, 0.55 + g.pumps * 0.075);
        body = `<div class="spy-t">第 ${g.round}/${g.total} 个气球　已经打了 <b>${g.pumps}</b> 下</div>
          <div class="bl-stage">${boom ? `<div class="bl-boom">💥</div><p class="bl-msg">爆了！<b>${esc(pname(g.loser))}</b> 中招（第 ${g.pop} 下就会爆）</p>` : `<div class="bl-b" style="--s:${sc};--w:${Math.max(0.25, 1.4 - g.pumps * 0.06)}s"><i></i></div>`}</div>
          ${g.last && !boom ? `<p class="hint center">${esc(pname(g.last.by))} 打了 ${g.last.n} 下</p>` : ''}${ptRow(V, g.ids, boom ? g.loser : cur, tag)}`;
        bar = boom ? '<div class="wait">换一个新的气球…</div>' : mine ? `<div class="row3">${[1, 2, 3].map(n => `<button class="btn gold big" data-blp="${n}">打 ${n} 下</button>`).join('')}</div>` : `<div class="wait">等 ${esc(pname(cur))} 打气…</div>`;
      }
      return { html: `<div class="spy balloon">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        $$('[data-blp]').forEach(b => (b.onclick = () => { sfx.tap(); fx.vib(20); A.pump(+b.dataset.blp); })); kt.bindEnd('bl');
        if (g.last && fx.once(K + ':p:' + g.round + ':' + g.last.k)) sfx.whoosh();
        if (g.ph === 'boom' && fx.once(K + ':boom:' + g.round)) { sfx.boom(); fx.shake(); fx.flash('rgba(255,90,120,.5)'); if (g.loser === V.you) fx.vib([200, 80, 200]); }
        if (mine && fx.once(K + ':me:' + g.round + ':' + (g.k || 0))) fx.vib(30);
        if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
      } };
    },
  };

  // ───────── 🪑 抢凳子 ─────────
  const chLocal = { early: 0, stop: {} };
  function chSeat(st, id) {
    const g = st.g; if (g.ph !== 'grab' || !g.alive.includes(id) || g.seats.includes(id) || g.seats.length >= g.alive.length - 1) return false;
    g.seats.push(id); if (g.seats.length >= g.alive.length - 1) { g.losers = g.alive.filter(x => !g.seats.includes(x)); g.ph = 'out'; g.at = rNow(); }
  }
  GAMES.chairs = {
    icon: '🪑', name: '抢凳子', sub: '音乐一停就抢，慢的人出局', how: '凳子永远比人少一张。音乐响的时候不可以按；音乐一停，马上按「抢！」。最慢的那个人没有凳子，出局。音乐还没停就按 = 抢跑，要罚等 1.2 秒。剩最后一个人就赢。', tags: ['派对', '动作', '小游戏'], color: '#f39c12', min: 2, max: 12, chips: false, fresh: true,
    start(st, ids) { return { ids, alive: ids.slice(), seats: [], ph: 'music', round: 1, at: rNow(), out: [], losers: [] }; },
    view(st) { return st.g; },
    acts: { grab() { save(st => chSeat(st, me.id)); } },
    render(V) {
      const g = V.g, A = this.acts, K = `ch:${code}:${V.gid}`, alive = g.alive.includes(V.you), sat = g.seats.includes(V.you);
      hostLoop('chairs', (s, now) => {
        if (s.ph === 'music') { const k = K + ':' + s.round; chLocal.stop[k] = chLocal.stop[k] || s.at + 3000 + Math.random() * 4500; if (now >= chLocal.stop[k]) ptOnce(k + ':g', () => save(st => { const q = st.g; if (q.ph !== 'music') return false; q.ph = 'grab'; q.seats = []; q.at = rNow(); })); }
        if (s.ph === 'grab') { s.alive.filter(id => isBot(id) && !s.seats.includes(id)).forEach((id, i) => { if (now - s.at > 420 + ((id.charCodeAt(4) * 37 + s.round * 91) % 700)) ptOnce(`${K}:${s.round}:${id}`, () => save(st => chSeat(st, id))); });
          if (now - s.at > 6000) ptOnce(`${K}:${s.round}:to`, () => save(st => { const q = st.g; if (q.ph !== 'grab') return false; if (!q.seats.length) { q.ph = 'music'; q.at = rNow(); q.round++; return; } q.losers = q.alive.filter(x => !q.seats.includes(x)); q.ph = 'out'; q.at = rNow(); })); }
        if (s.ph === 'out' && now - s.at > 2600) ptOnce(`${K}:${s.round}:nx`, () => save(st => { const q = st.g; if (q.ph !== 'out') return false; q.alive = q.alive.filter(x => !q.losers.includes(x)); q.out.push(...q.losers);
          if (q.alive.length <= 1) { q.ph = 'over'; award(st, [...q.alive, ...q.out.slice().reverse()]); return; } q.round++; q.ph = 'music'; q.seats = []; q.at = rNow(); }));
      });
      const nCh = Math.max(1, g.alive.length - 1), locked = g.ph === 'grab' && chLocal.early === K + ':' + g.round && rNow() - g.at < 1200;
      let body, bar;
      if (g.ph === 'over') { const rk = [...g.alive, ...g.out.slice().reverse()]; body = `<div class="spy-t big">🏆 ${esc(pname(rk[0]))} 抢到最后一张！</div><div class="klist">${rk.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span></div>`).join('')}</div>`; bar = kt.endBar('ch'); }
      else {
        const ring = g.ph === 'music' ? `<div class="ch-ring spin">${g.alive.map((id, i) => `<div class="ch-o" style="--a:${(i / g.alive.length) * 360}deg">${avatar(id, 'sm')}</div>`).join('')}<div class="ch-mid">${'🪑'.repeat(Math.min(nCh, 6))}<small>${nCh} 张凳子</small></div></div>`
          : `<div class="ch-seats">${Array.from({ length: nCh }, (_, i) => `<div class="ch-s ${g.seats[i] ? 'on' : ''}">🪑${g.seats[i] ? avatar(g.seats[i], 'sm') : ''}</div>`).join('')}</div>`;
        body = `<div class="spy-t">第 ${g.round} 轮　${g.alive.length} 个人抢 ${nCh} 张凳子</div>${ring}
          <p class="ch-msg ${g.ph}">${g.ph === 'music' ? '🎵 音乐响着… 不要按！' : g.ph === 'grab' ? '🔴 音乐停了！！抢！！' : `😵 ${g.losers.map(id => esc(pname(id))).join('、')} 没有凳子，出局`}</p>
          ${g.out.length ? `<p class="hint center">出局：${g.out.map(id => esc(pname(id))).join('、')}</p>` : ''}`;
        bar = !alive ? `<div class="wait">${g.ids.includes(V.you) ? '你出局了，看他们抢' : '这局你在旁边看'}</div>` : g.ph === 'out' ? '<div class="wait">下一轮…</div>' : sat ? '<div class="wait">✅ 你坐到了！</div>' : `<button class="btn big ch-go ${g.ph === 'grab' && !locked ? 'hot' : ''} nohold" id="chGo" ${locked ? 'disabled' : ''}>${locked ? '抢跑！罚等…' : '抢！'}</button>`;
      }
      return { html: `<div class="spy chairs">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        kt.bindEnd('ch');
        const b = $('#chGo'); if (b) b.onpointerdown = e => { e.preventDefault(); const s = S.g; if (s.ph === 'music') { chLocal.early = K + ':' + s.round; sfx.err(); fx.toast('抢跑！音乐停了要罚等'); fx.vib(60); return; } if (chLocal.early === K + ':' + s.round && rNow() - s.at < 1200) return; sfx.tap(); fx.vib(30); A.grab(); };
        if (locked) setTimeout(() => render(true), 1250 - (rNow() - g.at));
        if (g.ph === 'grab' && fx.once(K + ':g:' + g.round)) { sfx.go(); fx.flash('rgba(255,80,60,.35)'); fx.vib(80); }
        if (g.ph === 'out' && fx.once(K + ':o:' + g.round)) { if (g.losers.includes(V.you)) { sfx.lose(); fx.shake(); } else sfx.ok(); }
        if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
      } };
    },
  };

  // ───────── 🧧 抢红包 ─────────
  function apSplit(n) { const cuts = Array.from({ length: n - 1 }, () => 1 + Math.floor(Math.random() * 99)).sort((a, b) => a - b), out = []; let p = 0; for (const c of [...cuts, 100]) { out.push(Math.max(1, c - p)); p = c; } return shuffle(out); }
  function apShow(g) { const ids = Object.keys(g.got), mx = Math.max(...ids.map(id => g.got[id])), mn = Math.min(...ids.map(id => g.got[id])); g.best = ids.find(id => g.got[id] === mx); g.worst = ids.slice().reverse().find(id => g.got[id] === mn); ids.forEach(id => (g.sum[id] = (g.sum[id] || 0) + g.got[id])); g.dare = kt.pick(DARE); g.ph = 'show'; g.at = rNow(); }
  function apOpen(st, id) { const g = st.g; if (g.ph !== 'open' || !g.ids.includes(id) || g.got[id] != null) return false; g.got[id] = g.parts[Object.keys(g.got).length]; if (Object.keys(g.got).length >= g.ids.length) apShow(g); }
  GAMES.angpao = {
    icon: '🧧', name: '抢红包', sub: '拼手气，最少的那个要受罚', how: '每一轮发一个 100 块的拼手气红包，大家按「開」来抢，每个人抢到多少是随机的。手气最差的那个人要做一个大冒险。抢完全部红包，加起来最多钱的人赢。', tags: ['派对', '运气'], color: '#d63031', min: 2, max: 12, chips: false, fresh: true,
    defaults: { n: 5 },
    settings(V) { const o = gopt(V, 'angpao'); return `<label>几个红包</label><div class="seg">${[3, 5, 8].map(n => `<button class="${o.n === n ? 'on' : ''}" data-opt="angpao:n:${n}">${n} 个</button>`).join('')}</div>`; },
    start(st, ids) { return { ids, total: +gopt(st, 'angpao').n || 5, round: 1, ph: 'open', parts: apSplit(ids.length), got: {}, sum: {}, at: rNow() }; },
    view(st) { const g = st.g; return { ...g, parts: null }; },
    acts: {
      open() { save(st => apOpen(st, me.id)); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.round >= g.total) { g.ph = 'over'; award(st, Object.keys(g.sum).sort((a, b) => g.sum[b] - g.sum[a])); return; } g.round++; g.ph = 'open'; g.parts = apSplit(g.ids.length); g.got = {}; g.at = rNow(); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, K = `ap:${V.gid}:${g.round}`, inG = g.ids.includes(V.you), my = g.got[V.you];
      hostLoop('angpao', (s, now) => { if (s.ph !== 'open') return; const k = `ap:${V.gid}:${s.round}`;
        s.ids.filter(id => isBot(id) && s.got[id] == null).forEach(id => { if (now - s.at > 700 + ((id.charCodeAt(5) * 53 + s.round * 17) % 2200)) ptOnce(k + id, () => save(st => apOpen(st, id))); });
        if (now - s.at > 10000) ptOnce(k + 'to', () => save(st => { const q = st.g; if (q.ph !== 'open') return false; q.ids.forEach(id => { if (q.got[id] == null) q.got[id] = q.parts[Object.keys(q.got).length]; }); apShow(q); })); });
      let body, bar;
      if (g.ph === 'open') {
        body = `<div class="spy-t">第 ${g.round}/${g.total} 个红包　拼手气 RM100</div><div class="ap-pkt ${my != null ? 'opened' : ''}"><div class="ap-top"></div>${my != null ? `<div class="ap-amt"><small>你抢到</small><b>RM ${my}</b></div>` : inG ? '<button class="ap-open nohold" id="apOpen">開</button>' : '<div class="ap-amt"><small>这局你在旁边看</small></div>'}<div class="ap-fu">福</div></div>
          <p class="hint center">${Object.keys(g.got).length}/${g.ids.length} 个人抢了</p>`;
        bar = `<div class="wait">${my != null ? '等其他人抢…' : '快按「開」！'}</div>`;
      } else if (g.ph === 'show') {
        const rk = Object.keys(g.got).sort((a, b) => g.got[b] - g.got[a]);
        body = `<div class="spy-t">第 ${g.round}/${g.total} 个红包</div><div class="klist">${rk.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}">${avatar(id, 'sm')}<span>${esc(pname(id))}${id === g.best ? ' <i class="ap-tag best">👑 手气最佳</i>' : ''}${id === g.worst && rk.length > 1 ? ' <i class="ap-tag worst">💩 最差</i>' : ''}</span><b>RM ${g.got[id]}</b></div>`).join('')}</div>
          ${rk.length > 1 ? `<div class="ap-dare"><small>💩 ${esc(pname(g.worst))} 要做：</small><b>${esc(g.dare)}</b></div>` : ''}
          <p class="hint center">总共：${Object.keys(g.sum).sort((a, b) => g.sum[b] - g.sum[a]).map(id => `${esc(pname(id))} ${g.sum[id]}`).join('　')}</p>`;
        bar = kt.hostBtn('apNext', g.round >= g.total ? '看总成绩' : '发下一个红包 🧧', '等房主发下一个');
      } else { body = `<div class="spy-t big">🏆 最有钱的人</div><div class="klist">${Object.keys(g.sum).sort((a, b) => g.sum[b] - g.sum[a]).map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>RM ${g.sum[id]}</b></div>`).join('')}</div>`; bar = kt.endBar('ap'); }
      return { html: `<div class="spy angpao">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        const o = $('#apOpen'); if (o) o.onpointerdown = e => { e.preventDefault(); sfx.tap(); fx.vib(30); A.open(); };
        on('apNext', A.next); kt.bindEnd('ap');
        if (my != null && g.ph === 'open' && fx.once(K + ':my')) { sfx.win(); fx.vib(40); }
        if (g.ph === 'show' && fx.once(K + ':show')) { sfx.drum(); if (g.best === V.you) fx.confetti(); if (g.worst === V.you && g.ids.length > 1) fx.shake(); }
        if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
      } };
    },
  };

  // ───────── 🤝 分还是抢 ─────────
  function spPair(g) { const o = shuffle(g.ids); g.pairs = []; for (let i = 0; i + 1 < o.length; i += 2) g.pairs.push([o[i], o[i + 1]]); g.solo = o.length % 2 ? o[o.length - 1] : null; g.pick = {}; g.gain = {}; g.ph = 'pick'; g.at = rNow(); }
  function spResolve(g) { g.pairs.forEach(([a, b]) => { const x = g.pick[a], y = g.pick[b]; const ga = x === 's' && y === 's' ? 5 : x === 't' && y === 's' ? 10 : 0, gb = x === 's' && y === 's' ? 5 : y === 't' && x === 's' ? 10 : 0; g.gain[a] = ga; g.gain[b] = gb; }); if (g.solo) g.gain[g.solo] = 3; Object.keys(g.gain).forEach(id => (g.score[id] = (g.score[id] || 0) + g.gain[id])); g.ph = 'show'; }
  GAMES.split = {
    icon: '🤝', name: '分还是抢', sub: '相信他，还是抢光光？', how: '每一轮两个人一组，中间有 10 块。两个人偷偷选「分」或者「抢」：都选分 → 一人 5 块；一个分一个抢 → 抢的人全拿 10 块；都选抢 → 两个人都 0。选之前可以谈判、可以骗人。每轮换对手，5 轮后最多钱的赢。', tags: ['博弈', '心机', '派对'], color: '#00b894', min: 2, max: 12, chips: false, fresh: true,
    start(st, ids) { const g = { ids, round: 1, total: 5, score: {} }; spPair(g); return g; },
    view(st, pid) { const g = st.g; return { ...g, pick: g.ph === 'pick' ? kt.hideVotes(g.pick, pid) : g.pick }; },
    acts: {
      pick(v) { save(st => { const g = st.g; if (g.ph !== 'pick' || !g.pairs.some(p => p.includes(me.id)) || g.pick[me.id]) return false; g.pick[me.id] = v; g.pairs.flat().filter(id => isBot(id) && !g.pick[id]).forEach(id => (g.pick[id] = Math.random() < 0.65 ? 's' : 't')); if (g.pairs.flat().every(id => g.pick[id])) spResolve(g); }); },
      force() { save(st => { const g = st.g; if (g.ph !== 'pick') return false; g.pairs.flat().forEach(id => { if (!g.pick[id]) g.pick[id] = 's'; }); spResolve(g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.round >= g.total) { g.ph = 'over'; award(st, Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a])); return; } g.round++; spPair(g); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, K = `sp:${V.gid}:${g.round}`, pair = g.pairs.find(p => p.includes(V.you)), mate = pair && pair.find(id => id !== V.you), my = g.pick[V.you];
      let body, bar;
      if (g.ph === 'pick') {
        body = `<div class="spy-t">第 ${g.round}/${g.total} 轮</div>${pair ? `<div class="sp-vs">${avatar(V.you, 'lg')}<div class="sp-pot">💰<b>10</b></div>${avatar(mate, 'lg')}</div><p class="center">这轮你跟 <b>${esc(pname(mate))}</b> 一组。先谈判！可以骗人 😏</p>
          <div class="sp-btns"><button class="sp-b s ${my === 's' ? 'on' : ''}" data-sp="s" ${my ? 'disabled' : ''}><span>🤝</span><b>分</b><small>一人一半</small></button><button class="sp-b t ${my === 't' ? 'on' : ''}" data-sp="t" ${my ? 'disabled' : ''}><span>😈</span><b>抢</b><small>全部拿走</small></button></div>` : `<p class="center sp-solo">${g.solo === V.you ? '这轮你轮空，白拿 3 块 😎' : '这局你在旁边看'}</p>`}
          <p class="hint center">${g.pairs.flat().filter(id => g.pick[id]).length}/${g.pairs.flat().length} 个人选好了</p>`;
        bar = my ? '<div class="wait">选好了，等其他人…</div>' : role === 'host' && Object.keys(g.pick).length ? '<button class="link" id="spForce">不等了，开</button>' : '<div class="wait">大家选好会自动开</div>';
      } else if (g.ph === 'show') {
        const face = v => (v === 't' ? '<i class="sp-f t">😈 抢</i>' : '<i class="sp-f s">🤝 分</i>');
        body = `<div class="spy-t">第 ${g.round}/${g.total} 轮 开！</div>${g.pairs.map(([a, b], i) => `<div class="sp-res" style="--i:${i}"><div>${avatar(a, 'sm')}<b>${esc(pname(a))}</b>${face(g.pick[a])}<em class="${g.gain[a] ? 'up' : 'dn'}">+${g.gain[a]}</em></div><span>vs</span><div>${avatar(b, 'sm')}<b>${esc(pname(b))}</b>${face(g.pick[b])}<em class="${g.gain[b] ? 'up' : 'dn'}">+${g.gain[b]}</em></div></div>`).join('')}
          ${g.solo ? `<p class="hint center">${esc(pname(g.solo))} 轮空 +3</p>` : ''}<div class="klist">${kt.scoreRows(V, g.score)}</div>`;
        bar = kt.hostBtn('spNext', g.round >= g.total ? '看总成绩' : '下一轮（换对手）');
      } else { body = `<div class="spy-t big">🏆 最后的赢家</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.endBar('sp'); }
      return { html: `<div class="spy split">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        $$('[data-sp]').forEach(b => (b.onclick = () => { sfx.tap(); A.pick(b.dataset.sp); })); on('spForce', A.force); on('spNext', A.next); kt.bindEnd('sp');
        if (g.ph === 'show' && fx.once(K + ':show')) { sfx.drum(); if (pair) { const gn = g.gain[V.you]; if (gn === 10) fx.confetti(); else if (!gn) fx.shake(); } }
        if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
      } };
    },
  };

  // ───────── 👏 拍七 ─────────
  const svNeed = (n, b) => n % b === 0 || String(n).includes(String(b));
  function svGo(st, id, act) {
    const g = st.g; if (g.ph !== 'play' || g.alive[g.turn] !== id) return false;
    const need = svNeed(g.n, g.base), ok = act !== 'slow' && (act === 'clap') === need;
    g.k = (g.k || 0) + 1; g.last = { id, n: g.n, act, ok, need, k: g.k };
    if (!ok) { g.lives[id]--; if (g.lives[id] <= 0) { g.out.push(id); g.alive = g.alive.filter(x => x !== id); g.turn--; } }
    if (g.alive.length <= 1) { g.ph = 'over'; award(st, [...g.alive, ...g.out.slice().reverse()]); return; }
    g.n++; g.turn = (g.turn + 1 + g.alive.length) % g.alive.length; g.dur = Math.max(1800, 5200 - g.n * 70); g.at = rNow();
  }
  GAMES.seven = {
    icon: '👏', name: '拍七', sub: '轮流数数，遇到 7 就要拍', how: '大家轮流数 1、2、3…轮到你的时候：数字是 7 的倍数（7、14、21…）或者里面有 7（17、27、70…）就要按「拍」，其他的按「数」。按错或者太慢就扣一条命，每人 2 条命。越数越快，剩最后一个人赢。', tags: ['派对', '小游戏'], color: '#e17055', min: 2, max: 12, chips: false, fresh: true,
    defaults: { base: 7 },
    settings(V) { const o = gopt(V, 'seven'); return `<label>拍哪个数字</label><div class="seg">${[3, 7].map(n => `<button class="${o.base === n ? 'on' : ''}" data-opt="seven:base:${n}">拍 ${n}${n === 3 ? '（比较常拍）' : ''}</button>`).join('')}</div>`; },
    start(st, ids) { const o = shuffle(ids); return { ids: o, alive: o.slice(), lives: Object.fromEntries(o.map(id => [id, 2])), turn: 0, n: 1, base: +gopt(st, 'seven').base || 7, ph: 'play', at: rNow() + 1500, dur: 5200, out: [], last: null }; },
    view(st) { return st.g; },
    acts: { go(a) { save(st => svGo(st, me.id, a)); } },
    render(V) {
      const g = V.g, A = this.acts, K = `sv:${V.gid}`, cur = g.alive[g.turn], mine = cur === V.you && g.ph === 'play';
      hostLoop('seven', (s, now) => { if (s.ph !== 'play') return; const c = s.alive[s.turn], k = `${K}:${s.k || 0}`;
        if (isBot(c) && now - s.at > 650 + ((s.n * 131) % 700)) ptOnce(k + 'b', () => save(st => svGo(st, c, (Math.random() < 0.9) === svNeed(st.g.n, st.g.base) ? 'clap' : 'say')));
        else if (now - s.at > s.dur + 350) ptOnce(k + 't', () => save(st => svGo(st, c, 'slow'))); }, 150);
      const L = g.last, tag = id => `<i class="pt-x">${g.lives[id] > 0 ? '❤️'.repeat(g.lives[id]) : '💀'}</i>`;
      let body, bar;
      if (g.ph === 'over') { const rk = [...g.alive, ...g.out.slice().reverse()]; body = `<div class="spy-t big">🏆 ${esc(pname(rk[0]))} 数到最后！</div><p class="hint center">一共数到 ${g.n}</p><div class="klist">${rk.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span></div>`).join('')}</div>`; bar = kt.endBar('sv'); }
      else {
        body = `<div class="spy-t">拍 ${g.base}：${g.base} 的倍数、或者有 ${g.base} 的数字要拍</div>
          <div class="sv-card ${mine ? 'mine' : ''}" style="--eo:-${Math.round(fx.t(K + ':n:' + g.n))}ms"><small>${mine ? '轮到你！' : `轮到 ${esc(pname(cur))}`}</small><b>${g.n}</b><div class="sv-bar"><i style="animation-duration:${g.dur}ms;animation-delay:${Math.min(0, g.at - rNow())}ms"></i></div></div>
          ${L ? `<p class="sv-last ${L.ok ? 'ok' : 'no'}">${L.ok ? '✓' : '✗'} ${esc(pname(L.id))} ${L.act === 'slow' ? '太慢了' : L.act === 'clap' ? `在 ${L.n} 拍了` : `数了 ${L.n}`}${L.ok ? '' : `（${L.n} ${L.need ? '应该拍' : '不用拍'}）-❤️`}</p>` : '<p class="sv-last">开始！</p>'}${ptRow(V, g.ids, cur, tag)}`;
        bar = mine ? `<div class="row2"><button class="btn big sv-say nohold" data-sv="say">数「${g.n}」</button><button class="btn gold big nohold" data-sv="clap">👏 拍！</button></div>` : `<div class="wait">${g.ids.includes(V.you) && !g.alive.includes(V.you) ? '你出局了' : `等 ${esc(pname(cur))}…`}</div>`;
      }
      return { html: `<div class="spy seven">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        $$('[data-sv]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); fx.vib(20); A.go(b.dataset.sv); })); kt.bindEnd('sv');
        if (L && fx.once(K + ':l:' + L.k)) { if (L.ok) (L.act === 'clap' ? sfx.ok : sfx.tap)(); else { sfx.err(); fx.shake(); if (L.id === V.you) fx.vib([120, 60, 120]); } }
        if (mine && fx.once(K + ':me:' + (g.k || 0))) fx.vib(30);
        if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
      } };
    },
  };

  // ───────── 🎡 大转盘 ─────────
  const WH_COL = ['#e5483b', '#f2a230', '#f2c230', '#3cb562', '#2f9fe0', '#6a5ad0', '#d04a9a', '#40c0b0', '#c0803a', '#8a8f98', '#ff7b9a', '#7fd04a'];
  GAMES.wheel = {
    icon: '🎡', name: '大转盘', sub: '转到谁，谁请客 / 受罚', how: '转盘上是大家的名字，房主按「转！」，指针停在谁，就是谁。可以只选人（谁请客、谁去买水），也可以选人 + 抽一个大冒险。想转几次都可以。', tags: ['派对', '运气'], color: '#a29bfe', min: 2, max: 12, chips: false, fresh: true,
    defaults: { mode: 'dare' },
    settings(V) { const o = gopt(V, 'wheel'); return `<label>转到的人要</label><div class="seg"><button class="${o.mode === 'dare' ? 'on' : ''}" data-opt="wheel:mode:dare">做一个大冒险</button><button class="${o.mode === 'who' ? 'on' : ''}" data-opt="wheel:mode:who">只选人（请客 / 跑腿）</button></div>`; },
    start(st, ids) { return { ids, mode: gopt(st, 'wheel').mode, n: 0, tgt: -1, rot: 0, prev: 0, dare: '', at: 0, hit: {} }; },
    view(st) { return st.g; },
    acts: { spin() { save(st => { const g = st.g; if (rNow() - g.at < 4600) return false; const N = g.ids.length, seg = 360 / N, i = Math.floor(Math.random() * N); g.n++; g.tgt = i; g.prev = g.rot; const want = (360 - (i * seg + seg / 2) + (Math.random() - 0.5) * seg * 0.7 + 360) % 360; g.rot = g.rot - (g.rot % 360) + 360 * 5 + want; g.dare = g.mode === 'dare' ? kt.pick(DARE) : ''; g.at = rNow(); g.hit[g.ids[i]] = (g.hit[g.ids[i]] || 0) + 1; }); } },
    render(V) {
      const g = V.g, A = this.acts, K = `wh:${V.gid}:${g.n}`, N = g.ids.length, seg = 360 / N, spinning = g.n && rNow() - g.at < 4400, who = g.tgt >= 0 ? g.ids[g.tgt] : null;
      const grad = g.ids.map((id, i) => `${WH_COL[i % WH_COL.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',');
      const body = `<div class="wh-wrap"><div class="wh-ptr">▼</div><div class="wh" id="whEl" style="background:conic-gradient(${grad});transform:rotate(${g.rot}deg)">${g.ids.map((id, i) => `<span style="transform:rotate(${i * seg + seg / 2}deg) translateY(-104px)"><b>${esc(pname(id).slice(0, 5))}</b></span>`).join('')}<i></i></div></div>
        ${who && !spinning ? `<div class="wh-res popin"><small>转到了</small><b>${esc(pname(who))}</b>${g.dare ? `<p>${esc(g.dare)}</p>` : ''}</div>` : `<p class="hint center">${spinning ? '转转转…' : '房主按「转！」'}</p>`}
        ${Object.keys(g.hit).length && !spinning ? `<p class="hint center">中奖次数：${Object.entries(g.hit).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${esc(pname(id))} ×${n}`).join('　')}</p>` : ''}`;
      const bar = role === 'host' ? `<div class="row2"><button class="btn gold big" id="whSpin" ${spinning ? 'disabled' : ''}>${g.n ? '再转一次 🎡' : '转！🎡'}</button><button class="btn big" id="whLobby">回大厅</button></div>` : '<div class="wait">等房主转</div>';
      return { html: `<div class="spy wheel">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        on('whSpin', () => { sfx.tap(); A.spin(); }); on('whLobby', lobby.toLobby);
        const el = $('#whEl');
        if (g.n && spinning && el) { const left = 4400 - (rNow() - g.at); if (fx.once(K + ':spin')) { sfx.whoosh(); let i = 0; const tick = () => { if (i++ < 22 && S && S.g && S.g.n === g.n) { sfx.tick(); setTimeout(tick, 60 + i * i * 0.75); } }; tick(); }
          el.animate([{ transform: `rotate(${g.prev}deg)` }, { transform: `rotate(${g.rot}deg)` }], { duration: 4200, easing: 'cubic-bezier(.12,.75,.2,1)', delay: -(4200 - Math.min(4200, left - 200)), fill: 'both' });
          setTimeout(() => render(true), Math.max(50, left + 30)); }
        if (who && !spinning && fx.once(K + ':res')) { sfx.big(); if (who === V.you) { fx.shake(); fx.vib([200, 80, 200]); } else fx.confetti(); }
      } };
    },
  };

  // ═════════ 一玩就会的派对游戏（第三批）═════════

  // ───────── 🌈 UNO 变色牌 ─────────
  const UN_SYM = { s: '⊘', r: '⇄', d: '+2', w: '★', f: '+4' }, UN_CN = { r: '红', y: '黄', g: '绿', b: '蓝' };
  function unDeck() { const d = []; let n = 0; for (const c of 'rygb') { d.push({ c, v: '0', id: 'u' + n++ }); for (let k = 0; k < 2; k++) for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 's', 'r', 'd']) d.push({ c, v, id: 'u' + n++ }); } for (let k = 0; k < 4; k++) { d.push({ c: 'w', v: 'w', id: 'u' + n++ }); d.push({ c: 'w', v: 'f', id: 'u' + n++ }); } return shuffle(d); }
  const unOk = (g, c) => c.c === 'w' || c.c === g.color || c.v === g.top.v;
  function unDraw(g, id, n) { for (let i = 0; i < n; i++) { if (!g.deck.length) { g.deck = shuffle(g.disc); g.disc = []; } const c = g.deck.pop(); if (c) g.hands[id].push(c); } }
  const unNext = (g, step = 1) => { const n = g.seats.length; g.turn = (((g.turn + g.dir * step) % n) + n) % n; g.drew = null; g.at = rNow(); };
  function unPlay(st, id, cid, col) {
    const g = st.g; if (g.ph !== 'play' || g.seats[g.turn] !== id) return false;
    const h = g.hands[id], c = h.find(x => x.id === cid); if (!c || !unOk(g, c) || (c.c === 'w' && !UN_CN[col])) return false;
    g.hands[id] = h.filter(x => x.id !== cid); g.disc.push(g.top); g.top = c; g.color = c.c === 'w' ? col : c.c; g.k = (g.k || 0) + 1; g.last = { id, t: 'play', k: g.k };
    if (!g.hands[id].length) { g.ph = 'over'; g.win = id; award(st, g.seats.slice().sort((a, b) => g.hands[a].length - g.hands[b].length)); return; }
    if (g.hands[id].length === 1) g.uno = { id, k: g.k };
    const n = g.seats.length, nx = g.seats[(((g.turn + g.dir) % n) + n) % n];
    if (c.v === 'r') { g.dir *= -1; unNext(g, n === 2 ? 2 : 1); } else if (c.v === 's') unNext(g, 2); else if (c.v === 'd') { unDraw(g, nx, 2); g.last.hit = [nx, 2]; unNext(g, 2); } else if (c.v === 'f') { unDraw(g, nx, 4); g.last.hit = [nx, 4]; unNext(g, 2); } else unNext(g);
  }
  function unTake(st, id) { const g = st.g; if (g.ph !== 'play' || g.seats[g.turn] !== id || g.drew === id) return false; unDraw(g, id, 1); g.k = (g.k || 0) + 1; g.last = { id, t: 'draw', k: g.k }; const c = g.hands[id][g.hands[id].length - 1]; if (c && unOk(g, c)) { g.drew = id; g.at = rNow(); } else unNext(g); }
  function unPass(st, id) { const g = st.g; if (g.ph !== 'play' || g.seats[g.turn] !== id || g.drew !== id) return false; g.k = (g.k || 0) + 1; g.last = { id, t: 'pass', k: g.k }; unNext(g); }
  const unCard = (c, cls = '', attr = '') => `<button class="un-c c-${c.c} ${cls}" ${attr}><i>${UN_SYM[c.v] || c.v}</i><b>${UN_SYM[c.v] || c.v}</b><i>${UN_SYM[c.v] || c.v}</i></button>`;
  GAMES.uno = {
    icon: '🌈', name: 'UNO 变色牌', sub: '颜色或数字一样就出，先出完的赢', how: '每人 7 张牌。轮到你：出一张跟桌上「颜色一样」或「数字 / 符号一样」的牌。没有就摸一张。⊘ 下一个人跳过；⇄ 换方向；+2 下一个人摸 2 张并跳过；★ 可以随时出，自己选颜色；+4 选颜色 + 下一个人摸 4 张。先出完全部牌的人赢。', tags: ['牌局', '派对', '对战'], color: '#e74c3c', min: 2, max: 8, chips: false, fresh: true,
    start(st, ids) { const deck = unDeck(), seats = shuffle(ids), hands = {}; seats.forEach(id => (hands[id] = deck.splice(0, 7))); const ti = deck.findIndex(c => /\d/.test(c.v)), top = deck.splice(ti, 1)[0]; return { seats, hands, deck, disc: [], top, color: top.c, turn: 0, dir: 1, ph: 'play', at: rNow() + 800, drew: null, last: null }; },
    view(st, pid) { const g = st.g; return { ...g, deck: g.deck.length, disc: 0, hands: Object.fromEntries(g.seats.map(id => [id, id === pid || g.ph === 'over' ? g.hands[id] : g.hands[id].length])) }; },
    acts: { play(cid, col) { save(st => unPlay(st, me.id, cid, col)); }, take() { save(st => unTake(st, me.id)); }, pass() { save(st => unPass(st, me.id)); } },
    render(V) {
      const g = V.g, A = this.acts, K = `un:${V.gid}`, cur = g.seats[g.turn], mine = cur === V.you && g.ph === 'play', hand = Array.isArray(g.hands[V.you]) ? g.hands[V.you] : [];
      hostLoop('uno', (s, now) => { if (s.ph !== 'play') return; const c = s.seats[s.turn], bot = isBot(c); if (now - s.at < (bot ? 1100 : 25000)) return;
        ptOnce(`un:${s.k || 0}:${c}:${s.drew || ''}`, () => save(st => { const q = st.g, h = q.hands[c], ok = h.filter(x => unOk(q, x)).sort((a, b) => (a.c === 'w') - (b.c === 'w'));
          if (bot && ok.length) { const cnt = {}; h.forEach(x => { if (x.c !== 'w') cnt[x.c] = (cnt[x.c] || 0) + 1; }); return unPlay(st, c, ok[0].id, Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || 'r'); }
          return q.drew === c ? unPass(st, c) : unTake(st, c); })); });
      const cnt = id => (Array.isArray(g.hands[id]) ? g.hands[id].length : g.hands[id]), tag = id => `<i class="pt-x un-n ${cnt(id) === 1 ? 'one' : ''}">${cnt(id)} 张</i>`;
      const sorted = hand.slice().sort((a, b) => 'rygbw'.indexOf(a.c) - 'rygbw'.indexOf(b.c) || a.v.localeCompare(b.v)), L = g.last;
      let body, bar;
      if (g.ph === 'over') { const rk = g.seats.slice().sort((a, b) => cnt(a) - cnt(b)); body = `<div class="spy-t big">🏆 ${esc(pname(g.win))} 出完了！</div><div class="klist">${rk.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>剩 ${cnt(id)} 张</b></div>`).join('')}</div>`; bar = kt.endBar('un'); }
      else {
        const pick = ui.unPick && hand.some(c => c.id === ui.unPick) && mine ? ui.unPick : null;
        body = `${ptRow(V, g.seats, cur, tag)}
          <div class="un-mid c-${g.color}"><div class="un-deck"><i></i><small>还有 ${g.deck}</small></div>${unCard(g.top, 'top popin', `style="--eo:-${Math.round(fx.t(K + ':t:' + (g.k || 0)))}ms" disabled`)}<div class="un-col"><span>${g.dir > 0 ? '↻' : '↺'}</span><b>${UN_CN[g.color]}色</b></div></div>
          <p class="hint center un-last">${L ? `${esc(pname(L.id))} ${L.t === 'play' ? '出牌' : L.t === 'draw' ? '摸了一张' : '过'}${L.hit ? `，${esc(pname(L.hit[0]))} 摸 ${L.hit[1]} 张 😱` : ''}` : '开始！'}</p>
          ${pick ? `<div class="un-pick"><small>选一个颜色</small><div>${'rygb'.split('').map(c => `<button class="c-${c}" data-unc="${c}">${UN_CN[c]}</button>`).join('')}</div></div>` : ''}
          <div class="un-hand ${mine ? 'myturn' : ''}">${sorted.map(c => unCard(c, `${mine && unOk(g, c) ? 'ok' : ''} ${pick === c.id ? 'sel' : ''} nohold`, `data-un="${c.id}"`)).join('')}</div>`;
        bar = mine ? (g.drew === V.you ? `<div class="row2"><div class="wait">摸到的可以出</div><button class="btn big" id="unPass">不出，过</button></div>` : `<div class="row2"><div class="wait"><b>轮到你！</b>点亮的牌可以出</div><button class="btn gold big" id="unTake">摸一张</button></div>`) : `<div class="wait">${g.seats.includes(V.you) ? '' : '这局你在旁边看。'}等 ${esc(pname(cur))} 出牌…</div>`;
      }
      return { html: `<div class="spy uno">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        $$('[data-un]').forEach(b => (b.onclick = () => { if (!mine) return; const c = hand.find(x => x.id === b.dataset.un); if (!c || !unOk(g, c)) { sfx.err(); fx.toast('这张不能出：要颜色一样或数字一样'); return; } sfx.card(); if (c.c === 'w') { ui.unPick = c.id; render(true); } else { ui.unPick = null; A.play(c.id); } }));
        $$('[data-unc]').forEach(b => (b.onclick = () => { const id = ui.unPick; ui.unPick = null; sfx.card(); A.play(id, b.dataset.unc); }));
        on('unTake', () => { sfx.card(); A.take(); }); on('unPass', () => { sfx.tap(); A.pass(); }); kt.bindEnd('un');
        if (L && fx.once(K + ':l:' + L.k)) { sfx.card(); if (L.hit) { sfx.boom(); if (L.hit[0] === V.you) { fx.shake(); fx.vib(120); } } }
        if (g.uno && fx.once(K + ':uno:' + g.uno.k)) { fx.big(`${pname(g.uno.id)}：UNO！`); sfx.win(); }
        if (mine && fx.once(K + ':me:' + (g.k || 0))) fx.vib(30);
        if (g.ph === 'over' && fx.once(K + ':over')) { if (g.win === V.you) { sfx.big(); fx.confetti(); } else sfx.lose(); }
      } };
    },
  };

  // ───────── 🐍 蛇梯棋 ─────────
  const LD_N = 64, LD_UP = { 3: 19, 8: 26, 15: 30, 22: 41, 36: 52, 44: 59 }, LD_DN = { 62: 40, 56: 33, 47: 25, 38: 16, 28: 9, 21: 5 };
  const ldXY = n => { const i = Math.max(1, n) - 1, r = Math.floor(i / 8), c = r % 2 ? 7 - (i % 8) : i % 8; return [c + 0.5, 7 - r + 0.5]; };
  function ldRoll(st, id) {
    const g = st.g; if (g.ph !== 'play' || g.ids[g.turn] !== id || rNow() - g.at < 1300) return false;
    const die = 1 + Math.floor(Math.random() * 6), from = g.pos[id], to = Math.min(LD_N, from + die), via = LD_UP[to] || LD_DN[to] || 0;
    g.pos[id] = via || to; g.k = (g.k || 0) + 1; g.last = { id, die, from, to, via, k: g.k }; g.at = rNow();
    if (g.pos[id] >= LD_N) { g.ph = 'over'; g.win = id; award(st, g.ids.slice().sort((a, b) => g.pos[b] - g.pos[a])); return; }
    if (die !== 6) g.turn = (g.turn + 1) % g.ids.length;
  }
  GAMES.ladder = {
    icon: '🐍', name: '蛇梯棋', sub: '丢骰子，爬梯子，小心蛇', how: '轮流丢骰子往前走。走到梯子 🪜 下面就爬上去；走到蛇头 🐍 就滑下来。丢到 6 可以再丢一次。先走到 64 格的人赢。完全靠运气，谁都可以赢。', tags: ['运气', '派对', '牌局'], color: '#27ae60', min: 2, max: 8, chips: false, fresh: true,
    start(st, ids) { const o = shuffle(ids); return { ids: o, pos: Object.fromEntries(o.map(id => [id, 0])), turn: 0, ph: 'play', at: rNow() - 500, last: null }; },
    view(st) { return st.g; },
    acts: { roll() { save(st => ldRoll(st, me.id)); } },
    render(V) {
      const g = V.g, A = this.acts, K = `ld:${V.gid}`, cur = g.ids[g.turn], mine = cur === V.you && g.ph === 'play', L = g.last;
      hostLoop('ladder', (s, now) => { if (s.ph !== 'play') return; const c = s.ids[s.turn]; if (now - s.at > (isBot(c) ? 1900 : 15000)) ptOnce(`ld:${s.k || 0}`, () => save(st => ldRoll(st, c))); });
      const cells = Array.from({ length: 64 }, (_, i) => { const row = Math.floor(i / 8), col = i % 8, r = 7 - row, n = r * 8 + (r % 2 ? 7 - col : col) + 1; return `<div class="ld-c ${(row + col) % 2 ? 'a' : ''} ${LD_UP[n] ? 'up' : ''} ${LD_DN[n] ? 'dn' : ''}">${n === 64 ? '🏁' : n}</div>`; }).join('');
      const lines = Object.entries(LD_UP).map(([a, b]) => { const [x1, y1] = ldXY(+a), [x2, y2] = ldXY(b); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b8894a" stroke-width=".2" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f6e2a8" stroke-width=".07" stroke-dasharray=".04 .26"/>`; }).join('') +
        Object.entries(LD_DN).map(([a, b]) => { const [x1, y1] = ldXY(+a), [x2, y2] = ldXY(b), mx = (x1 + x2) / 2 + (y2 - y1) * 0.25, my = (y1 + y2) / 2 - (x2 - x1) * 0.25; return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="#2f9a4a" stroke-width=".17" stroke-linecap="round"/><path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="#d8f56a" stroke-width=".05" stroke-dasharray=".14 .2"/><text x="${x1}" y="${y1 + 0.18}" font-size=".42" text-anchor="middle">🐍</text>`; }).join('');
      const toks = g.ids.map((id, i) => { const [x, y] = ldXY(g.pos[id]), n = g.ids.filter(o => g.pos[o] === g.pos[id]), j = n.indexOf(id); return `<div class="ld-t ${id === cur ? 'cur' : ''}" data-ldt="${esc(id)}" style="left:${(x + (j - (n.length - 1) / 2) * 0.28) * 12.5}%;top:${y * 12.5}%;--c:${pcolor(id)}">${esc(pname(id).slice(0, 1))}</div>`; }).join('');
      const tag = id => `<i class="pt-x">${g.pos[id]} 格</i>`;
      let body, bar;
      body = `${g.ph === 'over' ? `<div class="spy-t big">🏆 ${esc(pname(g.win))} 到终点了！</div>` : ''}<div class="ld-board">${cells}<svg viewBox="0 0 8 8">${lines}</svg>${toks}</div>
        <div class="ld-info"><div class="ld-die ${L ? 'roll' : ''}" style="--eo:-${L ? Math.round(fx.t(K + ':d:' + L.k)) : 0}ms">${L ? ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][L.die - 1] : '🎲'}</div><p>${L ? `${esc(pname(L.id))} 丢到 <b>${L.die}</b>${L.via ? (L.via > L.to ? '，爬梯子上去 🪜🎉' : '，踩到蛇滑下来 🐍😱') : ''}${L.die === 6 && g.ph === 'play' ? '，再丢一次！' : ''}` : '丢骰子开始！'}</p></div>${ptRow(V, g.ids, cur, tag)}`;
      bar = g.ph === 'over' ? kt.endBar('ld') : mine ? '<button class="btn gold big" id="ldRoll">🎲 丢骰子</button>' : `<div class="wait">等 ${esc(pname(cur))} 丢骰子…</div>`;
      return { html: `<div class="spy ladder">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        on('ldRoll', () => { sfx.dice ? sfx.dice() : sfx.tap(); fx.vib(30); A.roll(); }); kt.bindEnd('ld');
        if (L && fx.once(K + ':mv:' + L.k)) { const el = $$('[data-ldt]').find(e => e.dataset.ldt === L.id), P = n => { const [x, y] = ldXY(n); return { left: x * 12.5 + '%', top: y * 12.5 + '%' }; };
          if (el) el.animate(L.via ? [{ ...P(L.from), offset: 0 }, { ...P(L.to), offset: 0.5 }, { ...P(L.to), offset: 0.62 }, { ...P(L.via), offset: 1 }] : [P(L.from), P(L.to)], { duration: L.via ? 1250 : 600, easing: 'ease-in-out' });
          sfx.tap(); if (L.via) setTimeout(() => (L.via > L.to ? sfx.win() : sfx.lose()), 650); if (L.via && L.id === V.you) fx.vib(L.via > L.to ? 40 : [120, 60, 120]); }
        if (mine && fx.once(K + ':me:' + (g.k || 0))) fx.vib(30);
        if (g.ph === 'over' && fx.once(K + ':over')) { if (g.win === V.you) { sfx.big(); fx.confetti(); } else sfx.win(); }
      } };
    },
  };

  // ───────── 🎭 你比我猜 ─────────
  function cdWord(st, g) { const pool = [...myWords(st), ...DG_WORDS].filter(w => !g.used.includes(w)); const w = kt.pick(pool.length ? pool : DG_WORDS); g.used.push(w); g.word = w; }
  GAMES.charades = {
    icon: '🎭', name: '你比我猜', sub: '一个人比动作，其他人大声猜', how: '轮流上场。上场的人手机会出现一个词，只可以比动作、不可以讲话，其他人大声猜。猜对了他就按「✓ 猜对了」换下一个词，太难可以跳过。每人 60 秒，看谁的词被猜对最多。', tags: ['派对', '猜词', '合作'], color: '#fd79a8', min: 2, max: 12, chips: false, fresh: true,
    settings(V) { return wordsBox(V); },
    start(st, ids) { const hs = shuffle(kt.humans(ids)); return { ids: hs.length ? hs : ids, ti: 0, ph: 'ready', n: {}, used: [], word: '', end: 0 }; },
    view(st, pid) { const g = st.g; return { ...g, word: g.ids[g.ti] === pid ? g.word : '' }; },
    acts: {
      go() { save(st => { const g = st.g; if (g.ph !== 'ready' || (g.ids[g.ti] !== me.id && role !== 'host')) return false; g.ph = 'go'; g.end = rNow() + 60000; cdWord(st, g); }); },
      ok(v) { save(st => { const g = st.g, a = g.ids[g.ti]; if (g.ph !== 'go' || a !== me.id) return false; if (v) g.n[a] = (g.n[a] || 0) + 1; g.k = (g.k || 0) + 1; g.hit = v ? g.k : g.hit; cdWord(st, g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'sum') return false; if (g.ti + 1 >= g.ids.length) { g.ph = 'over'; award(st, g.ids.slice().sort((a, b) => (g.n[b] || 0) - (g.n[a] || 0))); return; } g.ti++; g.ph = 'ready'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, K = `cd:${V.gid}:${g.ti}`, actor = g.ids[g.ti], am = actor === V.you;
      hostLoop('charades', (s, now) => { if (s.ph === 'go' && now >= s.end) ptOnce(`cd:${s.ti}`, () => save(st => { if (st.g.ph !== 'go') return false; st.g.ph = 'sum'; st.g.word = ''; })); });
      let body, bar;
      if (g.ph === 'ready') { body = `<div class="spy-t">第 ${g.ti + 1}/${g.ids.length} 个上场</div><div class="cd-card"><small>上场的是</small><b>${esc(pname(actor))}</b><p>${am ? '准备好就按开始。只可以比动作，不可以讲话！' : '他比动作，你们大声猜！'}</p></div>`; bar = am || role === 'host' ? '<button class="btn gold big" id="cdGo">开始 60 秒</button>' : `<div class="wait">等 ${esc(pname(actor))} 按开始</div>`; }
      else if (g.ph === 'go') { body = `<div class="spy-t">⏱ ${kt.timer(g.end)}　猜对 <b>${g.n[actor] || 0}</b> 个</div>${am ? `<div class="cd-card word popin" style="--eo:-${Math.round(fx.t(K + ':w:' + (g.k || 0)))}ms"><small>比这个（不可以讲话）</small><b>${esc(g.word)}</b></div>` : `<div class="cd-card"><small>🎭 ${esc(pname(actor))} 在比</small><b>大声猜！</b><p>猜对了他会按下一个</p></div>`}`;
        bar = am ? '<div class="row2"><button class="btn big" id="cdSkip">⏭ 跳过</button><button class="btn gold big" id="cdOk">✓ 猜对了</button></div>' : '<div class="wait">看他比，大声猜</div>'; }
      else if (g.ph === 'sum') { body = `<div class="cd-card"><small>⏰ 时间到</small><b>${esc(pname(actor))} 被猜对 ${g.n[actor] || 0} 个</b></div><div class="klist">${kt.scoreRows(V, Object.fromEntries(g.ids.slice(0, g.ti + 1).map(id => [id, g.n[id] || 0])))}</div>`; bar = kt.hostBtn('cdNext', g.ti + 1 >= g.ids.length ? '看总成绩' : `下一个：${esc(pname(g.ids[g.ti + 1]))}`); }
      else { body = `<div class="spy-t big">🏆 最会比的人</div><div class="klist">${kt.scoreRows(V, Object.fromEntries(g.ids.map(id => [id, g.n[id] || 0])))}</div>`; bar = kt.endBar('cd'); }
      return { html: `<div class="spy charades">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        on('cdGo', () => { sfx.go(); A.go(); }); on('cdOk', () => { sfx.ok(); fx.vib(30); A.ok(true); }); on('cdSkip', () => { sfx.tap(); A.ok(false); }); on('cdNext', A.next); kt.bindEnd('cd');
        if (g.hit && fx.once(K + ':h:' + g.hit)) sfx.ok();
        if (g.ph === 'sum' && fx.once(K + ':sum')) sfx.drum();
        if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
      } };
    },
  };

  // ───────── 🤥 两真一假 ─────────
  GAMES.truth2 = {
    icon: '🤥', name: '两真一假', sub: '写三件事，一件是假的，让大家猜', how: '每个人写三件关于自己的事：两件真的、一件假的。然后轮流公开，其他人猜哪一件是假的。猜对的人 +1 分；你骗到几个人，你就加几分。越离谱的真话越好骗。', tags: ['派对', '心机'], color: '#e84393', min: 3, max: 12, chips: false, fresh: true,
    start(st, ids) { const hs = kt.humans(ids); return { ids: hs, ph: 'write', st: {}, order: [], oi: 0, votes: {}, score: Object.fromEntries(hs.map(id => [id, 0])) }; },
    view(st, pid) { const g = st.g, hide = id => (g.ph === 'write' ? id !== pid : g.ph === 'vote' || (g.ph !== 'over' && g.order.indexOf(id) > g.oi)); return { ...g, st: Object.fromEntries(Object.entries(g.st).map(([id, x]) => [id, g.ph === 'write' && id !== pid ? { done: 1 } : { s: x.s, lie: hide(id) && id !== pid ? -1 : x.lie }])), votes: g.ph === 'vote' ? kt.hideVotes(g.votes, pid) : g.votes }; },
    acts: {
      submit(s, lie) { save(st => { const g = st.g; if (g.ph !== 'write' || !g.ids.includes(me.id)) return false; g.st[me.id] = { s: s.map(x => x.slice(0, 40)), lie }; if (g.ids.every(id => g.st[id])) { g.ph = 'vote'; g.order = shuffle(g.ids); g.oi = 0; g.votes = {}; } }); },
      force() { save(st => { const g = st.g; if (g.ph !== 'write' || Object.keys(g.st).length < 2) return false; g.ids = g.ids.filter(id => g.st[id]); g.ph = 'vote'; g.order = shuffle(g.ids); g.oi = 0; g.votes = {}; }); },
      vote(i) { save(st => { const g = st.g, au = g.order[g.oi]; if (g.ph !== 'vote' || me.id === au || !g.ids.includes(me.id) || g.votes[me.id] != null) return false; g.votes[me.id] = i; if (g.ids.filter(id => id !== au).every(id => g.votes[id] != null)) t2Show(g); }); },
      show() { save(st => { if (st.g.ph !== 'vote' || !Object.keys(st.g.votes).length) return false; t2Show(st.g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.oi + 1 >= g.order.length) { g.ph = 'over'; award(st, Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a])); return; } g.oi++; g.votes = {}; g.ph = 'vote'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, K = `t2:${V.gid}:${g.oi}`, inG = g.ids.includes(V.you), au = g.order[g.oi], S3 = au && g.st[au] ? g.st[au].s : [];
      let body, bar; ui.t2 = ui.t2 || ['', '', '']; if (ui.t2lie == null) ui.t2lie = 2;
      if (g.ph === 'write') {
        const mineDone = g.st[V.you];
        body = `<div class="spy-t">写三件关于你自己的事</div>${mineDone || !inG ? `<p class="center">${inG ? '✅ 写好了，等其他人…' : '这局你在旁边看'}</p>` : `<div class="t2-in">${[0, 1, 2].map(i => `<div class="t2-r ${ui.t2lie === i ? 'lie' : ''}"><button class="t2-m" data-t2m="${i}">${ui.t2lie === i ? '假 🤥' : '真'}</button><input id="t2i${i}" maxlength="40" placeholder="${['例如：我吃过鳄鱼肉', '例如：我小学拿过第一名', '例如：我见过杨紫琼'][i]}" value="${esc(ui.t2[i])}" autocomplete="off"></div>`).join('')}</div><p class="hint center">点左边的按钮选哪一件是<b>假的</b>（只可以一件）</p>`}
          <p class="hint center">${Object.keys(g.st).length}/${g.ids.length} 个人写好了</p>`;
        bar = mineDone || !inG ? (role === 'host' && Object.keys(g.st).length >= 2 ? '<button class="link" id="t2Force">不等了，开始猜</button>' : '<div class="wait">等大家写好</div>') : '<button class="btn gold big" id="t2Go">写好了</button>';
      } else if (g.ph === 'vote' || g.ph === 'show') {
        const sh = g.ph === 'show', lie = g.st[au].lie, my = g.votes[V.you], can = !sh && inG && au !== V.you && my == null;
        body = `<div class="spy-t">第 ${g.oi + 1}/${g.order.length} 个：<b>${esc(pname(au))}</b> 说…</div>${S3.map((t, i) => `<button class="t2-s ${can ? 'can' : ''} ${my === i ? 'on' : ''} ${sh && lie === i ? 'lie' : sh ? 'true' : ''}" data-t2v="${i}" style="--i:${i}"><b>${esc(t)}</b>${sh ? `<span>${lie === i ? '🤥 假的！' : '✓ 真的'}　${g.ids.filter(id => g.votes[id] === i).map(id => avatar(id, 'xs')).join('')}</span>` : ''}</button>`).join('')}
          <p class="hint center">${sh ? `${g.fooled ? `${esc(pname(au))} 骗到 ${g.fooled} 个人 +${g.fooled}` : '没有人被骗 😅'}` : au === V.you ? '这是你的，装作没事 😶' : my != null ? '选好了，等其他人…' : '哪一件是假的？'}</p>${sh ? `<div class="klist">${kt.scoreRows(V, g.score)}</div>` : ''}`;
        bar = sh ? kt.hostBtn('t2Next', g.oi + 1 >= g.order.length ? '看总成绩' : '下一个人') : role === 'host' && Object.keys(g.votes).length ? '<button class="link" id="t2Show">不等了，揭晓</button>' : '<div class="wait">大家猜完会自动揭晓</div>';
      } else { body = `<div class="spy-t big">🏆 最会骗 / 最会猜</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.endBar('t2'); }
      return { html: `<div class="spy truth2">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        [0, 1, 2].forEach(i => { const el = $('#t2i' + i); if (el) el.oninput = () => (ui.t2[i] = el.value); });
        $$('[data-t2m]').forEach(b => (b.onclick = () => { ui.t2lie = +b.dataset.t2m; sfx.tap(); const ae = document.activeElement; if (ae && ae.blur) ae.blur(); render(true); }));
        on('t2Go', () => { const s = ui.t2.map(x => x.trim()); if (s.some(x => !x)) return fx.toast('三件都要写'); sfx.ok(); A.submit(s, ui.t2lie); ui.t2 = ['', '', '']; ui.t2lie = 2; });
        $$('[data-t2v]').forEach(b => (b.onclick = () => { if (g.ph !== 'vote' || au === V.you || g.votes[V.you] != null || !inG) return; sfx.tap(); A.vote(+b.dataset.t2v); }));
        on('t2Force', A.force); on('t2Show', A.show); on('t2Next', A.next); kt.bindEnd('t2');
        if (g.ph === 'show' && fx.once(K + ':show')) { sfx.drum(); if (au !== V.you && g.votes[V.you] === g.st[au].lie) fx.confetti(); }
        if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
      } };
    },
  };
  function t2Show(g) { const au = g.order[g.oi], lie = g.st[au].lie; let fooled = 0; Object.entries(g.votes).forEach(([id, v]) => { if (v === lie) g.score[id] = (g.score[id] || 0) + 1; else fooled++; }); g.score[au] = (g.score[au] || 0) + fooled; g.fooled = fooled; g.ph = 'show'; }

  // ───────── 😀 Emoji 猜词 ─────────
  const EMO = [['🕷️🧑', '蜘蛛侠', '电影', 'spiderman'], ['🦇🧑', '蝙蝠侠', '电影', 'batman'], ['🧊👸⛄', '冰雪奇缘', '电影', 'frozen'], ['🦁👑', '狮子王', '电影'], ['🚢🧊💔', '泰坦尼克号', '电影', '铁达尼'], ['🧙‍♂️⚡👓', '哈利波特', '电影'], ['🐼🥋', '功夫熊猫', '电影'], ['🤖🚗', '变形金刚', '电影'], ['🦖🏞️', '侏罗纪公园', '电影', '侏罗纪'], ['🐠🔍', '海底总动员', '电影'], ['🧸🤠🚀', '玩具总动员', '电影'], ['🐵🐷👨‍🦲🐴', '西游记', '故事'], ['💍🌋', '魔戒', '电影', '指环王'], ['🏠🎈', '飞屋环游记', '电影'], ['🐀👨‍🍳', '料理鼠王', '电影'], ['🔨⚡', '雷神', '电影'], ['💚👹', '史瑞克', '电影', '怪物史莱克'], ['👸🍎😴', '白雪公主', '故事'], ['🧜‍♀️🌊', '美人鱼', '故事', '小美人鱼'], ['🐷🐷🐷🐺', '三只小猪', '故事'],
    ['🥥🍚', '椰浆饭', '吃的', 'nasi lemak'], ['🍖🦴🍵', '肉骨茶', '吃的'], ['🐔🍚', '鸡饭', '吃的', '海南鸡饭'], ['🧋', '珍珠奶茶', '吃的', '奶茶'], ['🔥🍲', '火锅', '吃的'], ['🥚🥧', '蛋挞', '吃的'], ['🦐🍜', '虾面', '吃的'], ['🍣', '寿司', '吃的'], ['🥟', '饺子', '吃的', '水饺'], ['🧊🍧🫘', '红豆冰', '吃的', 'abc', '杂雪'], ['🍢🥜', '沙爹', '吃的', 'satay'], ['🦀🌶️', '辣椒螃蟹', '吃的'], ['👑🍈', '榴莲', '吃的', '猫山王'], ['🌙🥮', '月饼', '吃的'], ['🍌🔥', '炸香蕉', '吃的', 'pisang goreng', '香蕉炸'],
    ['🐴🐴🐯🐯', '马马虎虎', '成语'], ['🐔✈️🐕🦘', '鸡飞狗跳', '成语'], ['🐑➡️🐯👄', '羊入虎口', '成语'], ['🖌️🐍➕🦶', '画蛇添足', '成语'], ['🐮🎹', '对牛弹琴', '成语'], ['🐸🕳️', '井底之蛙', '成语'], ['🦊🐯', '狐假虎威', '成语'], ['1️⃣🏹2️⃣🦅', '一箭双雕', '成语'], ['💧🪨🕳️', '水滴石穿', '成语'], ['7️⃣👄8️⃣👅', '七嘴八舌', '成语'], ['🐴🏁🏆', '马到成功', '成语'], ['🌊🔥', '水深火热', '成语'], ['👀✋⬇️', '眼高手低', '成语'], ['🐯🗣️🧍🧍🧍', '三人成虎', '成语'], ['🐭👀📏', '鼠目寸光', '成语'], ['🐉✈️🐦💃', '龙飞凤舞', '成语'], ['❤️🌸💥', '心花怒放', '成语'], ['🧊❄️🏔️1️⃣📐', '冰山一角', '成语'],
    ['🗼🥐', '巴黎', '地方'], ['🗽🍎', '纽约', '地方'], ['🗻🍣🌸', '日本', '地方'], ['🐨🦘', '澳洲', '地方', '澳大利亚'], ['🦁🐟⛲', '新加坡', '地方'], ['🏢🏢🌉', '双子塔', '地方', 'klcc'], ['☁️🎰⛰️', '云顶', '地方'], ['🏝️🦅', '兰卡威', '地方', '浮罗交怡'], ['🍓🍵⛰️', '金马仑', '地方'], ['🐒🕳️🌈🪜', '黑风洞', '地方'], ['🐘🙏🛺', '泰国', '地方'], ['🐼🧱🏯', '中国', '地方', '长城'],
    ['🚗🚗🚗😤', '塞车', '生活'], ['😴📱⏰', '赖床', '生活', '迟到'], ['🀄🀄🀄', '打麻将', '生活', '麻将'], ['🎤🍺🌃', '唱k', '生活', 'ktv', '卡拉ok'], ['💸🛒📦', '网购', '生活', '买东西'], ['👨‍💼😡🗯️', '老板骂人', '生活', '被骂'], ['🧧🍊🧨', '农历新年', '生活', '新年', '过年'], ['🎂🕯️🎁', '生日', '生活'], ['💍👰🤵', '结婚', '生活', '婚礼']];
  const emoOk = (q, x) => { const n = kt.norm(x); return [q[1], ...q.slice(3)].some(a => n.includes(kt.norm(a))); };
  function emoShow(g) { g.ph = 'show'; }
  GAMES.emoji = {
    icon: '😀', name: 'Emoji 猜词', sub: '看表情符号猜是什么，抢答', how: '画面上出现几个 emoji，猜它是什么（电影、吃的、成语、地方…）。打出答案，第一个答对 +3 分，后面答对的 +1 分。每题 25 秒，过一半时间会给提示。一共 8 题。', tags: ['猜词', '派对'], color: '#fdcb6e', min: 1, max: 12, chips: false, fresh: true,
    start(st, ids) { const q = kt.fresh(st, 'emoji', EMO.length, 8); return { ids, q, round: 1, total: 8, qi: q[0], ph: 'ask', ok: {}, end: rNow() + 26500, score: Object.fromEntries(ids.map(id => [id, 0])) }; },
    view(st) { return st.g; },
    acts: {
      ans(x) { if (!emoOk(EMO[S.g.qi], x)) { sfx.err(); fx.toast('不对，再想想'); fx.shake('.em-q'); return; } save(st => emoHit(st, me.id)); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.round >= g.total) { g.ph = 'over'; award(st, Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a])); return; } g.round++; g.qi = g.q[g.round - 1]; g.ok = {}; g.ph = 'ask'; g.end = rNow() + 25000; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, K = `em:${V.gid}:${g.round}`, Q = EMO[g.qi], inG = g.ids.includes(V.you), got = g.ok[V.you];
      hostLoop('emoji', (s, now) => { if (s.ph !== 'ask') return; const k = `em:${s.round}`;
        s.ids.filter(id => isBot(id) && !s.ok[id]).forEach(id => { const r = rng32(s.qi * 31 + id.charCodeAt(4) * 7 + s.round)(); if (r < 0.6 && now > s.end - 25000 + 5000 + r * 25000) ptOnce(k + id, () => save(st => emoHit(st, id))); });
        if (now >= s.end) ptOnce(k + 'end', () => save(st => { if (st.g.ph !== 'ask') return false; emoShow(st.g); })); });
      const hint = rNow() > g.end - 12500;
      let body, bar;
      if (g.ph === 'ask') { body = `<div class="spy-t">第 ${g.round}/${g.total} 题　⏱ ${kt.timer(g.end)}</div><div class="em-q popin">${Q[0]}</div><p class="em-hint">${hint ? `提示：${Q[2]}，${[...Q[1]].length} 个字` : '猜猜这是什么？'}</p>
          ${got ? `<p class="center em-got">✅ 答对了！${got === 1 ? '第一个 +3' : '+1'}</p>` : inG ? kt.inp('emIn', '打答案…', '答') : ''}<p class="hint center">${Object.keys(g.ok).length ? '答对：' + Object.keys(g.ok).sort((a, b) => g.ok[a] - g.ok[b]).map(id => esc(pname(id))).join('、') : '还没有人答对'}</p>`;
        bar = '<div class="wait">第一个答对 +3，后面 +1</div>'; }
      else if (g.ph === 'show') { body = `<div class="spy-t">第 ${g.round}/${g.total} 题</div><div class="em-q">${Q[0]}</div><div class="em-ans popin">${esc(Q[1])}</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.hostBtn('emNext', g.round >= g.total ? '看总成绩' : '下一题'); }
      else { body = `<div class="spy-t big">🏆 Emoji 大师</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.endBar('em'); }
      return { html: `<div class="spy emoji">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        kt.bindInp('emIn', A.ans); on('emNext', A.next); kt.bindEnd('em');
        if (g.ph === 'ask' && !hint) setTimeout(() => render(), Math.max(100, g.end - 12400 - rNow()));
        if (got && fx.once(K + ':got')) { sfx.win(); if (got === 1) fx.confetti(); }
        if (g.ph === 'show' && fx.once(K + ':show')) sfx.drum();
        if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
      } };
    },
  };
  function emoHit(st, id) { const g = st.g; if (g.ph !== 'ask' || !g.ids.includes(id) || g.ok[id]) return false; const n = Object.keys(g.ok).length + 1; g.ok[id] = n; g.score[id] = (g.score[id] || 0) + (n === 1 ? 3 : 1); if (g.ids.filter(x => !isBot(x)).every(x => g.ok[x])) emoShow(g); }

  // ───────── 🔢 猜数字（谁最接近）─────────
  const GN = [['双子塔有几层？', 88, '层'], ['双子塔有多高？', 452, '米'], ['吉隆坡塔有多高？', 421, '米'], ['默迪卡 118 大楼有多高？', 679, '米'], ['哈利法塔（世界最高楼）有多高？', 828, '米'], ['台北 101 有多高？', 508, '米'], ['京那巴鲁山（神山）有多高？', 4095, '米'], ['珠穆朗玛峰有多高？', 8849, '米'], ['马来西亚哪一年独立？', 1957, '年'], ['马来西亚哪一年成立（Malaysia Day）？', 1963, '年'], ['新加坡哪一年独立？', 1965, '年'], ['人类哪一年第一次登上月球？', 1969, '年'], ['第一部 iPhone 哪一年推出？', 2007, '年'], ['泰坦尼克号哪一年沉没？', 1912, '年'], ['第二次世界大战哪一年结束？', 1945, '年'],
    ['一个成年人有几块骨头？', 206, '块'], ['成年人有几颗牙（包括智齿）？', 32, '颗'], ['人有几对染色体？', 23, '对'], ['钢琴有几个键？', 88, '个'], ['一副扑克牌（包括两张鬼牌）有几张？', 54, '张'], ['魔术方块（3×3）一共有几个小色块？', 54, '个'], ['围棋棋盘有几个交叉点？', 361, '个'], ['元素周期表有几个元素？', 118, '个'], ['全马拉松大约几公里？', 42, '公里'], ['一场足球赛正常是几分钟？', 90, '分钟'], ['篮球框离地有多高？', 305, '厘米'], ['标准游泳池（奥运）有多长？', 50, '米'], ['羽毛球一局打到几分？', 21, '分'], ['斯诺克开局有几粒红球？', 15, '粒'], ['保龄球有几个瓶？', 10, '个'],
    ['一天有几分钟？', 1440, '分钟'], ['一个礼拜有几个小时？', 168, '小时'], ['一年有几个礼拜（大约）？', 52, '个'], ['一英里大约几米？', 1609, '米'], ['地球到月球大约几万公里？', 38, '万公里'], ['地球赤道一圈大约几万公里？', 4, '万公里'], ['光从太阳到地球大约要几分钟？', 8, '分钟'], ['太阳系有几颗行星？', 8, '颗'], ['章鱼有几颗心脏？', 3, '颗'], ['长颈鹿的脖子有几节颈椎？', 7, '节'], ['马来西亚国旗有几条红白条纹？', 14, '条'], ['马来西亚有几个州（不算联邦直辖区）？', 13, '个'], ['十二生肖转一轮要几年？', 12, '年'], ['国际象棋棋盘有几格？', 64, '格'], ['英文有几个字母？', 26, '个'], ['中国象棋一方开局有几个棋子？', 16, '个']];
  function gnShow(g) { const A = GN[g.qi][1], rk = Object.keys(g.ans).sort((a, b) => Math.abs(g.ans[a] - A) - Math.abs(g.ans[b] - A)); g.gain = {}; rk.forEach((id, i) => { const d = Math.abs(g.ans[id] - A), same = i > 0 && Math.abs(g.ans[rk[0]] - A) === d; g.gain[id] = (i === 0 || same ? 3 : i === 1 ? 1 : 0) + (d === 0 ? 2 : 0); g.score[id] = (g.score[id] || 0) + g.gain[id]; }); g.rk = rk; g.ph = 'show'; }
  GAMES.guessnum = {
    icon: '🔢', name: '猜数字', sub: '问一个数字，谁猜得最接近', how: '每题问一个数字（双子塔多高？一天有几分钟？）。大家偷偷打一个数字，最接近的 +3 分，第二接近 +1 分，完全猜中再 +2 分。不用知道答案，敢猜就可以。一共 6 题。', tags: ['派对', '猜词', '博弈'], color: '#0984e3', min: 1, max: 12, chips: false, fresh: true,
    start(st, ids) { const q = kt.fresh(st, 'gnum', GN.length, 6); return { ids, q, round: 1, total: 6, qi: q[0], ph: 'ask', ans: {}, score: Object.fromEntries(ids.map(id => [id, 0])) }; },
    view(st, pid) { const g = st.g; return { ...g, ans: g.ph === 'ask' ? kt.hideVotes(g.ans, pid) : g.ans }; },
    acts: {
      ans(x) { const n = parseFloat(String(x).replace(/[, ]/g, '')); if (isNaN(n)) { fx.toast('要打数字'); return; } save(st => { const g = st.g; if (g.ph !== 'ask' || !g.ids.includes(me.id) || g.ans[me.id] != null) return false; g.ans[me.id] = n; const A = GN[g.qi][1]; g.ids.filter(id => isBot(id) && g.ans[id] == null).forEach(id => (g.ans[id] = Math.max(1, Math.round(A * (0.55 + Math.random() * 0.9))))); if (g.ids.every(id => g.ans[id] != null)) gnShow(g); }); },
      force() { save(st => { if (st.g.ph !== 'ask' || !Object.keys(st.g.ans).length) return false; gnShow(st.g); }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'show') return false; if (g.round >= g.total) { g.ph = 'over'; award(st, Object.keys(g.score).sort((a, b) => g.score[b] - g.score[a])); return; } g.round++; g.qi = g.q[g.round - 1]; g.ans = {}; g.ph = 'ask'; }); },
    },
    render(V) {
      const g = V.g, A = this.acts, K = `gn:${V.gid}:${g.round}`, Q = GN[g.qi], inG = g.ids.includes(V.you), my = g.ans[V.you];
      let body, bar;
      if (g.ph === 'ask') { body = `<div class="spy-t">第 ${g.round}/${g.total} 题</div><div class="gn-q popin"><b>${esc(Q[0])}</b><small>单位：${Q[2]}</small></div>${my != null ? `<p class="center em-got">你猜 <b>${my}</b> ${Q[2]}，等其他人…</p>` : inG ? `<div class="cham-in"><input id="gnIn" type="text" inputmode="decimal" maxlength="9" placeholder="打一个数字" value="${esc(ui.kv_gnIn || '')}" autocomplete="off"><button class="btn gold" id="gnInGo">猜</button></div>` : ''}<p class="hint center">${Object.keys(g.ans).length}/${g.ids.length} 个人猜了</p>`;
        bar = role === 'host' && Object.keys(g.ans).length ? '<button class="link" id="gnForce">不等了，开</button>' : '<div class="wait">不知道也没关系，敢猜就好</div>'; }
      else if (g.ph === 'show') { const ansV = Q[1], mx = Math.max(ansV, ...g.rk.map(id => g.ans[id])) || 1;
        body = `<div class="spy-t">${esc(Q[0])}</div><div class="gn-a popin"><small>答案</small><b>${ansV}</b> ${Q[2]}</div><div class="gn-list">${g.rk.map((id, i) => `<div class="gn-r ${id === V.you ? 'me' : ''}" style="--i:${i}">${avatar(id, 'sm')}<span>${esc(pname(id))}</span><div class="gn-bar"><i style="width:${Math.max(3, (Math.min(g.ans[id], mx) / mx) * 100)}%"></i><u style="left:${(ansV / mx) * 100}%"></u></div><b>${g.ans[id]}</b><em>${g.gain[id] ? '+' + g.gain[id] : ''}</em></div>`).join('')}</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`;
        bar = kt.hostBtn('gnNext', g.round >= g.total ? '看总成绩' : '下一题'); }
      else { body = `<div class="spy-t big">🏆 最会猜的人</div><div class="klist">${kt.scoreRows(V, g.score)}</div>`; bar = kt.endBar('gn'); }
      return { html: `<div class="spy guessnum">${body}</div><div class="startbar"><div>${bar}</div></div>`, bind() {
        kt.bindInp('gnIn', A.ans); on('gnForce', A.force); on('gnNext', A.next); kt.bindEnd('gn');
        if (g.ph === 'show' && fx.once(K + ':show')) { sfx.drum(); if (g.rk[0] === V.you) fx.confetti(); }
        if (g.ph === 'over' && fx.once(K + ':over')) { sfx.big(); fx.confetti(); }
      } };
    },
  };

  // ───────── 多一点题目（2026-12 加）：放在各个游戏后面，直接加进原本的题库 ─────────
  LIKELY.push(...`忘记朋友生日,在群组里已读不回,半夜三点还在打游戏,把车钥匙锁在车里,第一个在婚礼上哭,在 mamak 坐最久,讲电话讲到手机没电,被 Grab 司机投诉,买了东西又退货,把手机掉进马桶,一个人去旅行,做直播卖东西,在公司睡觉被老板抓到,当上部长,搬去国外住,养一只鳄鱼,忘记自己车停在哪里,一天喝五杯咖啡,在 Shopee 买最多东西,收到最多红包,先秃头,参加真人秀,变成网红后又被网暴,讲笑话没人笑,在 KTV 唱到破音,发错讯息给老板,吃最多辣,迷路,在飞机上睡到流口水,第一个结婚又第一个离婚,开 cafe,打麻将赢最多,被狗追,半夜点外卖,把别人的饮料喝掉,最晚回复讯息,在群里发最多贴图,哭着说我再也不喝酒了,中马票还是继续上班,去当和尚 / 尼姑,在健身房只拍照不运动,存不到钱,一直换手机,穿睡衣出门,对着镜子练习讲话,偷偷看前任的 IG,被骗去买保险,最怕蟑螂,最会砍价,把衣服穿反出门,吃自助餐吃到回本,迟交功课 / 报告,在电影院睡着,搞错开会时间,先当爸爸 / 妈妈,在 TikTok 爆红,买错尺寸的衣服,半路车没油,在路边吃东西被拍,一个人吃火锅,跟陌生人聊到变朋友,做菜把厨房烧掉,最爱自拍,在婚宴上抢麦唱歌,收集最多鞋子,半夜还在回工作讯息,被老婆 / 老公没收信用卡,最会躺平,先去火星`.split(','));
  WYR.push(...`每天只睡 4 小时 / 每天要睡 12 小时,永远不能用冷气 / 永远不能用 WiFi,跟老板一起去旅行 / 跟前任一起去旅行,只能讲华语 / 只能讲英文,吃一辈子 mamak / 吃一辈子麦当劳,住在山上 / 住在海边,没有车 / 没有手机,中一百万但要秃头 / 维持现在,每天下雨 / 每天大太阳,知道自己什么时候死 / 知道自己怎样死,当老板很累 / 当员工很闲,一辈子单身很有钱 / 结婚很穷,不能喝咖啡 / 不能喝茶,跟猫讲话 / 跟狗讲话,永远 18 岁 / 永远很有钱,每次讲话都要唱 / 每次走路都要跳,周末加班 / 平日早上五点起床,能看到别人在想什么 / 别人看不到你,不能看 YouTube / 不能用 WhatsApp,吃榴莲配啤酒 / 吃辣椒配牛奶,在家工作一辈子 / 在办公室一辈子,有一个很吵的邻居 / 有一个很臭的邻居,去日本 / 去韩国,当总理一天 / 当亿万富翁一天,不能洗头一个月 / 不能刷牙一个礼拜,跟偶像吃饭 / 跟偶像拍照,每天塞车 / 每天挤 LRT,会讲所有语言 / 会玩所有乐器,当猫 / 当狗,手机永远 10% 电 / WiFi 永远很慢,吃不胖 / 不用睡觉,被困在 IKEA / 被困在 Mid Valley,穿西装去海边 / 穿拖鞋去婚宴,唱歌很好听 / 跳舞很好看,大声打喷嚏 / 大声打嗝,住大房子很远 / 住小房子很近,做饭 / 洗碗,没有冷气的夏天 / 没有热水的冬天,永远迟到 10 分钟 / 永远早到 1 小时,当一天隐形人 / 飞一天,只能吃甜 / 只能吃咸,忘记所有密码 / 忘记所有人名字,工作很爽钱很少 / 工作很烂钱很多,有私人司机 / 有私人厨师,回到小学 / 直接退休,看恐怖片 / 坐云霄飞车,头发永远乱 / 衣服永远皱,跟 10 只小鸭打 / 跟 1 只大鸭打,一辈子不能吃饭 / 一辈子不能吃面,在演唱会最前面 / 在家看直播,永远赢猜拳 / 永远赢抽奖,手机屏幕裂 / 手机没有声音,每天跑步 5 公里 / 每天不能坐下 2 小时,住在没有 Grab 的地方 / 住在没有 7-Eleven 的地方,讲真话会打嗝 / 讲大话会脸红,在婚礼上滑倒 / 在面试时放屁,换一个名字 / 换一张脸,知道全部考试答案 / 知道全部马票号码,当 YouTuber / 当医生,有很多朋友但很少见 / 有一个朋友天天见,全身蚊子咬 / 一直打嗝一天,下班后被老板打电话 / 半夜被邻居吵醒,一辈子不能吃榴莲 / 一辈子要每天吃榴莲,把所有聊天记录公开 / 把所有搜索记录公开,去太空 / 去深海,当一天老师 / 当一天学生,老了很有钱 / 年轻时很有钱`.split(',').map(x => x.split(' / ')));
  TRUTH.push(...`你最怕什么？,你偷偷喜欢过朋友的另一半吗？,你最后一次说别人坏话是说谁（形容就好）？,你做过最贵又最后悔的购物？,你手机里最后一个搜索是什么？,你最想删掉的一张照片？,你有没有假装生病不去上班 / 上课？,你最讨厌自己的哪一点？,你小时候最丢脸的外号？,你最长多久没洗澡？,你有偷看过别人的手机吗？,你最想跟这里哪一个人交换人生？,你哭得最惨的一次分手？,你做过最幼稚的事？,你最后一次撒谎骗这里的人是什么？,你存款有没有超过五位数？,你最常在网上看什么？,你做过最疯狂的事？,你暗恋最久的人维持了多久？,你最怕被父母知道的事？,你最近一次被骂是为什么？,你最想对老板说什么？,你有没有偷偷哭过在厕所？,你有没有收过很烂的礼物还假装喜欢？,如果明天世界末日，你今晚想做什么？,你最后悔没跟谁说的一句话？,你第一次喝醉是几岁？做了什么？,你有没有放屁然后赖给别人？,你最不能接受另一半做什么？,你觉得这里谁最会讲大话？,你最想再见一次的人是谁？,你最奇怪的习惯？,你最近一次很生气是为什么？,你在网上吵过架吗？为了什么？,你小时候想做什么工作？,你觉得自己哪里最帅 / 最美？,你最想偷偷改掉的一个坏习惯？,你最近一次说「我没事」其实有事是什么时候？,你最不想让人看到的 app？,你曾经为了谁改变过自己？,你最怕的一种动物？,你最想收到的礼物？,你曾经被别人拒绝过吗？,你最尴尬的一次约会？,你最常幻想什么？,你会为了一百万做什么丢脸的事？,你最想重来的一天？,你有没有偷偷拿过公司 / 学校的东西？,你最后一次说「我爱你」是对谁？,你觉得这里谁最可能变有钱？,你最受不了朋友哪种行为？,你最想学会的一个技能？,你人生最大的遗憾？,你有没有一个秘密只有一个人知道？,你的 Google 搜索历史最怪的一条？,你最想出国去哪里住？,你最常对自己说的谎？,你有没有暗中比较过自己和朋友？,你最近一次真心笑到流眼泪是什么事？,你最想对十年前的自己说什么？`.split(','));
  DARE.push(...`用华语、英文、马来文各说一次「我爱你」,模仿这里一个人讲话 30 秒，让大家猜是谁,打电话给一个朋友唱生日快乐,用最慢的速度吃一块东西,闭眼睛画一只猫给大家看,倒着念自己的电话号码（不用全部）,讲一段新闻主播开场白,用一只脚站 30 秒,做一个最丑的鬼脸让大家拍照,跟一个人对看 20 秒不准笑,用动作表演一部电影让大家猜,说出左边那个人的三个优点,把手机最近一张照片给大家看,用 rap 介绍自己,学婴儿哭 10 秒,做 15 个开合跳,用歌剧的声音点外卖,让大家在你脸上画一个记号（可以洗的）,把鞋子穿反走一圈,给右边的人一个真心的赞美,用屁股坐着转一圈,表演你早上起床的样子,用马来话讲一个笑话,在群组发一个「我好想你们」,学鸡叫 3 次,用很深情的声音读一段说明书,摆一个 pose 直到下一轮,讲一个你最近的糗事,跟大家分享你手机最后一首听的歌,用三个 emoji 形容自己,假装你在拍洗发水广告,用舌头碰鼻子（试试看）,对着墙壁道歉 10 秒,用最快速度说「吃葡萄不吐葡萄皮」三次,让左边的人帮你选一个头像用一天,学一个明星走路,模仿一个老师上课,做一个 10 秒的 TikTok 舞,讲一个鬼故事开头,当 10 秒的机器人,用夸张的方式介绍你身上的衣服,用一种口音讲 30 秒,假装在相亲介绍自己,站起来唱国歌第一句,跟大家比腕力一次,讲出你最近买的最没用的东西,用三句话推销你的拖鞋,假装打喷嚏 5 次,表演吃到很辣的东西`.split(','));
  QUIP.push(...`Mamak 老板半夜最怕的事,如果猫当老板，第一条规定是,结婚请帖上不应该写的一句话,Grab 司机最常说的一句话,最不适合当宠物的东西,最烂的生日礼物,开会时最不应该说的话,如果马来西亚有一个新的国宝，应该是,你的墓碑上会写什么,最难吃的冰淇淋口味,新的 Shopee 节日应该叫,老师最怕学生问的问题,如果你是榴莲，你会对买你的人说,最不适合在第一次约会说的话,下一个流行的手机功能,最烂的乐队名字,超级英雄最没用的超能力,外卖迟到最好的借口,如果 LRT 会讲话，它会抱怨什么,最奇怪的 kopitiam 饮料,父母最常讲的一句话,办公室最没用的会议主题,最不想在电梯里听到的话,一本书最烂的书名,新年最尴尬的亲戚问题,如果蚊子会道歉，它会说,健身教练最不应该说的话,周一早上最真实的心情,一句可以吓跑所有人的开场白,如果你可以禁止一样东西，你会禁止,最奇怪的州属特产,机器人最想要的假期,最不适合当闹钟的声音,下一个国民运动应该是,最有礼貌的骂人方式,你家的 WiFi 应该叫什么名字,如果你的屁会讲话，它会说,最烂的 Airbnb 评价,婚礼上最不该放的歌,一个只有马来西亚人懂的笑话,最失败的发明,如果明天放假，理由应该是,一句会让老板加你薪水的话,外星人给地球的第一封信写,你的自传第一句,最诡异的 KTV 歌名,最不该刺在身上的字,手机最没用的 app,一个保证会失败的生意`.split(','));
  QB.push(...[
    ['一年有几天（不是闰年）？', '365', '360,366,364'], ['一个礼拜有几个小时？', '168', '144,172,160'], ['水在多少度沸腾（海平面）？', '100°C', '90°C,80°C,120°C'],
    ['地球上最大的海洋是？', '太平洋', '大西洋,印度洋,北冰洋'], ['世界上最高的山是？', '珠穆朗玛峰', '京那巴鲁山,富士山,乞力马扎罗山'], ['长颈鹿的脖子有几节颈椎？', '7', '12,20,3'],
    ['章鱼有几颗心脏？', '3', '1,2,8'], ['蜘蛛有几只脚？', '8', '6,10,12'], ['彩虹有几个颜色？', '7', '5,6,9'],
    ['一打是几个？', '12', '10,6,20'], ['日本的首都是？', '东京', '大阪,京都,横滨'], ['澳洲的首都是？', '堪培拉', '悉尼,墨尔本,布里斯班'],
    ['泰国的首都是？', '曼谷', '清迈,普吉,芭提雅'], ['韩国的首都是？', '首尔', '釜山,仁川,大邱'],
    ['马来西亚的货币是？', '令吉', '新元,泰铢,盾'], ['新加坡的货币是？', '新加坡元', '令吉,港币,泰铢'], ['砂拉越的首府是？', '古晋', '美里,诗巫,民都鲁'],
    ['沙巴的首府是？', '亚庇', '山打根,斗湖,古达'], ['槟城的首府是？', '乔治市', '北海,大山脚,峇六拜'], ['柔佛的首府是？', '新山', '麻坡,峇株巴辖,居銮'],
    ['霹雳的首府是？', '怡保', '太平,安顺,红土坎'], ['彭亨的首府是？', '关丹', '文冬,而连突,劳勿'], ['登嘉楼的首府是？', '瓜拉登嘉楼', '甘马挽,龙运,马江'],
    ['吉兰丹的首府是？', '哥打巴鲁', '巴西富地,话望生,丹那美拉'], ['森美兰的首府是？', '芙蓉', '波德申,淡边,马口'], ['雪兰莪的首府是？', '莎阿南', '巴生,八打灵再也,梳邦再也'],
    ['人体最大的器官是？', '皮肤', '肝,肺,心脏'], ['成年人有几颗牙（包括智齿）？', '32', '28,30,36'], ['人体有几块骨头（成年人）？', '206', '106,300,186'],
    ['光的速度大约每秒几公里？', '30 万', '3 万,300 万,3 千'], ['太阳系最大的行星是？', '木星', '土星,地球,海王星'], ['离太阳最近的行星是？', '水星', '金星,火星,地球'],
    ['「红色星球」是指？', '火星', '金星,木星,水星'], ['钻石是什么元素组成的？', '碳', '铁,硅,金'], ['H₂O 是什么？', '水', '氢气,盐,氧气'],
    ['一个足球队上场有几个人？', '11', '9,10,12'], ['篮球一队上场几个人？', '5', '6,7,4'], ['羽毛球名将李宗伟是哪国人？', '马来西亚', '中国,印尼,丹麦'],
    ['奥运会几年办一次？', '4 年', '2 年,3 年,5 年'], ['国际象棋棋盘有几格？', '64', '81,100,49'], ['一副扑克牌（不算鬼牌）有几张？', '52', '54,48,56'],
    ['麻将一共有几张牌（不算花牌）？', '136', '144,108,152'], ['蒙娜丽莎是谁画的？', '达芬奇', '毕加索,梵高,米开朗基罗'], ['《西游记》里孙悟空的武器是？', '金箍棒', '九齿钉耙,降妖宝杖,青龙偃月刀'],
    ['三国里「桃园三结义」没有谁？', '曹操', '刘备,关羽,张飞'], ['熊猫主要吃什么？', '竹子', '鱼,水果,蜂蜜'], ['世界上最快的陆地动物是？', '猎豹', '狮子,马,羚羊'],
    ['蜜蜂酿的是？', '蜂蜜', '牛奶,糖浆,果酱'], ['企鹅住在哪个半球比较多？', '南半球', '北半球,赤道,两边一样'], ['一只猫通常有几条胡须（每边大概）？', '12', '3,30,50'],
    ['手机的「Wi-Fi」用的是什么？', '无线电波', '光纤,电线,声波'], ['电脑键盘最常见的排列叫？', 'QWERTY', 'ABCDEF,AZERTY,DVORAK'], ['Facebook 的创办人是？', '扎克伯格', '马斯克,比尔盖茨,乔布斯'],
    ['苹果公司的创办人之一是？', '乔布斯', '比尔盖茨,贝索斯,马云'], ['特斯拉的老板是？', '马斯克', '库克,贝索斯,扎克伯格'], ['亚马逊（Amazon）的创办人是？', '贝索斯', '马云,马斯克,佩奇'],
    ['马来西亚国旗叫什么？', 'Jalur Gemilang', 'Sang Saka,Union Jack,Majulah'], ['马来西亚国旗有几条红白条纹？', '14', '13,12,16'], ['马来西亚国歌叫？', 'Negaraku', 'Majulah Singapura,Indonesia Raya,Tanah Airku'],
    ['吉隆坡塔大约多高？', '421 米', '300 米,600 米,252 米'], ['马来西亚最长的河是？', '拉让江', '彭亨河,霹雳河,巴生河'], ['「Nasi Lemak」的 lemak 是什么意思？', '油腻 / 椰浆浓郁', '辣,甜,香'],
    ['拉茶（Teh Tarik）的「Tarik」意思是？', '拉', '甜,热,倒'], ['马来西亚哪个州被叫做「稻米之仓」？', '吉打', '吉兰丹,玻璃市,霹雳'], ['「Cendol」的绿色是用什么叶子？', '班兰叶', '香蕉叶,薄荷,茶叶'],
    ['一公里有几米？', '1000', '100,10000,500'], ['一公斤有几克？', '1000', '100,500,10000'], ['10 的平方是？', '100', '20,1000,50'],
    ['最小的质数是？', '2', '1,3,0'], ['三角形内角加起来几度？', '180', '90,360,270'], ['一个小时有几秒？', '3600', '360,6000,1200'],
    ['世界上人口最多的国家（2023 年起）是？', '印度', '中国,美国,印尼'], ['世界上面积最大的国家是？', '俄罗斯', '加拿大,中国,美国'], ['埃菲尔铁塔在哪个城市？', '巴黎', '伦敦,罗马,柏林'],
    ['自由女神像在哪个城市？', '纽约', '洛杉矶,华盛顿,芝加哥'], ['金字塔在哪个国家最有名？', '埃及', '墨西哥,印度,希腊'], ['袋鼠是哪个国家的代表动物？', '澳洲', '新西兰,南非,巴西'],
  ].map(([q, a, o]) => ({ q, a, o: o.split(',') })));
  SM_Q.push(
    ['一种早餐', '面包 椰浆饭 咖啡 鸡蛋 粥 Roti'], ['一个国家', '日本 中国 美国 泰国 韩国 新加坡'], ['宵夜吃什么', 'Mamak 泡面 炒粿条 麦当劳 沙爹 粥'],
    ['一种运动', '羽毛球 篮球 足球 游泳 跑步 乒乓'], ['一个明星', '周杰伦 刘德华 李宗伟 成龙 Taylor Swift 杨紫琼'], ['一种零食', '薯片 巧克力 饼干 Mamee 糖果 花生'],
    ['一种天气', '下雨 热 阴天 晴天 打雷 刮风'], ['一个 app', 'WhatsApp TikTok YouTube Instagram Shopee Grab'], ['一种饮料品牌', '可口可乐 美禄 百事 喜茶 Starbucks 维他奶'],
    ['一个节日', '新年 圣诞节 开斋节 中秋节 屠妖节 国庆日'], ['一种乐器', '钢琴 吉他 鼓 小提琴 笛子 二胡'], ['一个身体部位', '手 头 眼睛 脚 鼻子 嘴巴'],
    ['一种虫', '蚊子 蟑螂 蚂蚁 苍蝇 蜜蜂 蝴蝶'], ['一种花', '玫瑰 向日葵 大红花 兰花 莲花 茉莉'], ['一种家电', '冰箱 电视 冷气 洗衣机 风扇 电饭锅'],
    ['一个形状', '圆形 三角形 正方形 心形 星形 长方形'], ['一种海鲜', '虾 螃蟹 鱼 鱿鱼 生蚝 蛤'], ['一种面', '云吞面 板面 炒面 拉面 咖喱面 意大利面'],
    ['一个卡通人物', '米老鼠 哆啦A梦 皮卡丘 海绵宝宝 Hello Kitty 蜡笔小新'], ['一种职业', '医生 老师 律师 警察 厨师 工程师'], ['一个月份', '十二月 一月 八月 二月 五月 十月'],
    ['一种鞋子', '拖鞋 球鞋 皮鞋 高跟鞋 凉鞋 靴子'], ['一种车子品牌', 'Proton Perodua Honda Toyota BMW Tesla'], ['一种动物叫声', '汪汪 喵 哞 咩 嘎嘎 喔喔'],
    ['去海边会带什么', '泳衣 防晒 毛巾 拖鞋 太阳眼镜 帽子'], ['一个游戏', '大老二 麻将 UNO 象棋 王者荣耀 Minecraft'], ['一种调味料', '盐 糖 酱油 辣椒 胡椒 味精'],
    ['一个电影类型', '恐怖 喜剧 爱情 动作 动画 科幻'], ['一种甜品', '冰淇淋 蛋糕 Cendol ABC 布丁 糖水'], ['手机最常用的 emoji', '😂 ❤️ 👍 🙏 😭 🤣'],
  );
  CHAM_TOPICS.push(...[
    ['动物', '猫,狗,老虎,狮子,大象,熊猫,猴子,长颈鹿,企鹅,袋鼠,鳄鱼,兔子,马,牛,猪,蛇'],
    ['工作', '医生,老师,律师,警察,厨师,工程师,护士,司机,会计,设计师,歌手,演员,农夫,消防员,飞行员,理发师'],
    ['运动', '羽毛球,篮球,足球,游泳,跑步,乒乓,网球,高尔夫,拳击,瑜伽,排球,保龄球,滑板,骑脚车,攀岩,潜水'],
    ['电影 / 动画角色', '蜘蛛侠,钢铁侠,超人,蝙蝠侠,哆啦A梦,皮卡丘,海绵宝宝,米老鼠,孙悟空,哈利波特,艾莎,辛巴,史瑞克,蜡笔小新,柯南,鸣人'],
    ['家里的东西', '冰箱,电视,沙发,床,枕头,风扇,冷气,电饭锅,镜子,牙刷,毛巾,时钟,窗帘,拖鞋,桌子,椅子'],
    ['饮料', '拉茶,美禄,咖啡,奶茶,可乐,啤酒,椰水,甘蔗水,豆浆,柠檬茶,果汁,白开水,薏米水,凉茶,冰淇淋苏打,酸梅汁'],
    ['国家', '日本,韩国,泰国,中国,美国,英国,法国,澳洲,印度,印尼,新加坡,越南,德国,意大利,巴西,埃及'],
    ['节日', '农历新年,圣诞节,开斋节,屠妖节,中秋节,端午节,国庆日,情人节,母亲节,父亲节,万圣节,清明节,元宵节,卫塞节,教师节,儿童节'],
    ['衣服配件', 'T恤,裤子,裙子,帽子,眼镜,手表,项链,戒指,皮带,袜子,鞋子,外套,围巾,手套,包包,耳环'],
    ['交通工具', '车,摩托,巴士,火车,LRT,飞机,船,脚车,Grab,德士,货车,直升机,滑板车,电动车,渡轮,缆车'],
  ].map(([t, w]) => ({ t, w: w.split(',') })));
  SPY_WORDS.push(['海南鸡饭', '烧腊饭'], ['炒粿条', '炒米粉'], ['咖椰吐司', '花生吐司'], ['Shopee', 'Lazada'], ['麦当劳', 'KFC'], ['星巴克', 'Zus Coffee'], ['WhatsApp', 'Telegram'], ['Instagram', 'TikTok'], ['猫', '狗'], ['老虎', '狮子'],
    ['医生', '护士'], ['老师', '补习老师'], ['羽毛球', '网球'], ['篮球', '排球'], ['游泳', '潜水'], ['婚礼', '订婚'], ['生日', '周年纪念'], ['飞机', '直升机'], ['LRT', 'MRT'], ['火锅', 'steamboat 自助'],
    ['冰淇淋', '雪糕棒'], ['蛋糕', '面包'], ['巧克力', '糖果'], ['咖啡', '茶'], ['啤酒', '红酒'], ['眼镜', '太阳眼镜'], ['手表', '手环'], ['雨伞', '雨衣'], ['枕头', '抱枕'], ['电影院', 'KTV'],
    ['海边', '游泳池'], ['云顶', '福隆港'], ['兰卡威', '刁曼岛'], ['新山', '新加坡'], ['日本', '韩国'], ['泰国', '越南'], ['哆啦A梦', '蜡笔小新'], ['蜘蛛侠', '蝙蝠侠'], ['周杰伦', '林俊杰'], ['iPhone', 'Samsung'],
    ['牙刷', '牙线'], ['洗发水', '沐浴露'], ['蟑螂', '蚂蚁'], ['蚊子', '苍蝇'], ['榴莲', '猫山王'], ['菠萝', '凤梨酥'], ['烧鸡翼', '炸鸡'], ['沙爹', '烤肉'], ['Roti Canai', 'Thosai'], ['肉干', '肉松']);
  WV_PAIRS.push(['无聊', '好玩'], ['难', '容易'], ['危险', '安全'], ['老土', '潮'], ['普通', '奇怪'], ['臭', '香'], ['软', '硬'], ['轻', '重'], ['旧', '新'], ['短', '长'],
    ['累', '有精神'], ['伤心', '开心'], ['不重要', '很重要'], ['不浪漫', '很浪漫'], ['可怕', '可爱'], ['低调', '高调'], ['不辣', '很辣'], ['小孩玩的', '大人玩的'], ['一次就够', '天天都要'], ['讨厌', '最爱'],
    ['马来西亚味', '外国味'], ['懒', '勤劳'], ['乱', '整齐'], ['冷门', '大家都知道'], ['不值得', '超值得'], ['坏人', '好人'], ['简单', '复杂'], ['省钱', '烧钱'], ['土', '高级'], ['正常', '疯狂']);
  // ── 再加一批知识题（2026-12）──
  QB.push(...[
    ['「Boleh」是什么意思？', '可以', '不可以,谢谢,再见'], ['「Tapau」是什么意思？', '打包', '在这里吃,加辣,不要冰'], ['「Kopi O」是什么？', '黑咖啡加糖', '咖啡加炼奶,白咖啡,咖啡加淡奶'], ['「Kopi C」加的是什么奶？', '淡奶', '炼奶,鲜奶,椰奶'],
    ['「Teh O Ais Limau」是什么？', '冰柠檬茶', '冰奶茶,热柠檬茶,冰咖啡'], ['点饮料说「Kosong」是什么意思？', '不加糖', '加冰,加奶,加倍'], ['马来西亚的紧急电话号码是？', '999', '911,110,100'], ['马来西亚的国际电话区号是？', '+60', '+65,+66,+62'],
    ['马来西亚汽车靠哪一边行驶？', '左边', '右边,中间,都可以'], ['MyKad 是什么？', '身份证', '驾照,护照,信用卡'], ['马来西亚的国兽是？', '马来亚虎', '犀鸟,大象,马来熊'], ['榴莲「猫山王」的品种代号是？', 'D197', 'D24,D101,D13'],
    ['热浪岛（Redang）在哪个州？', '登嘉楼', '彭亨,柔佛,吉兰丹'], ['刁曼岛属于哪个州？', '彭亨', '柔佛,登嘉楼,雪兰莪'], ['仙本那（Semporna）在哪个州？', '沙巴', '砂拉越,柔佛,纳闽'], ['姆鲁洞（Mulu）在哪个州？', '砂拉越', '沙巴,彭亨,霹雳'],
    ['怡保最有名的饮料是？', '白咖啡', '拉茶,薏米水,凉茶'], ['槟城的旧名是？', '槟榔屿', '淡马锡,满剌加,巴生港'], ['KLIA 是什么？', '吉隆坡国际机场', '吉隆坡火车站,一所大学,一个商场'], ['亚航（AirAsia）的创办人之一是？', '东尼费南德斯', '郭鹤年,林梧桐,杨忠礼'],
    ['云顶的创办人是？', '林梧桐', '郭鹤年,李深静,陈志远'], ['被称为「糖王」的马来西亚富豪是？', '郭鹤年', '林梧桐,杨忠礼,郑鸿标'], ['杨紫琼凭哪部电影拿奥斯卡影后？', '妈的多重宇宙', '卧虎藏龙,尚气,摘金奇缘'], ['歌手梁静茹是哪国人？', '马来西亚', '新加坡,台湾,中国'],
    ['歌手光良和品冠来自哪里？', '马来西亚', '新加坡,台湾,香港'], ['羽毛球的球有几根羽毛？', '16', '12,14,18'], ['汤姆斯杯是哪项运动的比赛？', '羽毛球', '网球,乒乓球,足球'], ['世界杯足球赛几年一次？', '4 年', '2 年,3 年,5 年'],
    ['NBA 一场比赛分几节？', '4 节', '2 节,3 节,5 节'], ['高尔夫球一场标准打几个洞？', '18', '9,12,24'], ['网球里「Love」代表几分？', '0 分', '1 分,15 分,平手'], ['乒乓球一局打到几分？', '11', '21,15,7'], ['F1 一支车队每场派几辆车？', '2', '1,3,4'],
    ['人体最长的骨头是？', '大腿骨', '脊椎,手臂骨,肋骨'], ['人的血型没有哪一种？', 'C 型', 'A 型,B 型,O 型'], ['哪一种动物不是哺乳类？', '企鹅', '海豚,蝙蝠,鲸鱼'], ['哪个星球的环最明显？', '土星', '木星,火星,金星'],
    ['月亮绕地球一圈大约多久？', '一个月', '一天,一个礼拜,一年'], ['彩虹最外面一圈是什么颜色？', '红色', '紫色,蓝色,黄色'], ['光的三原色不包括哪一个？', '黄', '红,绿,蓝'], ['世界上最大的热沙漠是？', '撒哈拉沙漠', '戈壁沙漠,阿拉伯沙漠,塔克拉玛干'],
    ['世界上最小的国家是？', '梵蒂冈', '摩纳哥,新加坡,马尔代夫'], ['哪个国家的形状像一只靴子？', '意大利', '西班牙,希腊,葡萄牙'], ['「刺身」是什么？', '生鱼片', '饭团,紫菜,酱油'], ['泡菜（Kimchi）是哪国的食物？', '韩国', '日本,中国,越南'],
    ['Tom Yum 是哪国的汤？', '泰国', '越南,印尼,菲律宾'], ['「Pho」是哪国的面？', '越南', '泰国,日本,韩国'], ['披萨起源于哪个国家？', '意大利', '美国,法国,希腊'], ['微信（WeChat）是哪家公司的？', '腾讯', '阿里巴巴,百度,字节跳动'],
    ['TikTok 的母公司是？', '字节跳动', '腾讯,Meta,谷歌'], ['Instagram 属于哪家公司？', 'Meta', '谷歌,苹果,微软'], ['YouTube 属于哪家公司？', '谷歌', 'Meta,亚马逊,苹果'], ['ChatGPT 是哪家公司做的？', 'OpenAI', '谷歌,Meta,苹果'], ['Claude 是哪家公司做的 AI？', 'Anthropic', 'OpenAI,谷歌,微软'],
    ['键盘「Ctrl + C」是做什么？', '复制', '粘贴,剪切,撤销'], ['1 GB 大约等于多少 MB？', '1000', '10,100,100 万'], ['二维码的英文叫？', 'QR Code', 'Bar Code,PIN Code,Zip Code'],
    ['十二生肖排第一的是？', '鼠', '牛,龙,虎'], ['十二生肖里没有哪一种动物？', '猫', '兔,羊,猴'], ['端午节吃什么？', '粽子', '月饼,汤圆,年糕'], ['冬至吃什么？', '汤圆', '粽子,月饼,年糕'], ['中秋节是农历几月十五？', '八月', '七月,九月,正月'],
    ['包红包的时候，钱通常避开哪个数字？', '4', '6,8,2'], ['麻将里「东南西北」叫什么牌？', '风牌', '箭牌,花牌,万子'], ['象棋里「马」走什么字？', '日', '田,口,十'], ['象棋里「象」走什么字？', '田', '日,口,十'],
    ['《三国演义》里「卧龙」是谁？', '诸葛亮', '周瑜,司马懿,庞统'], ['《西游记》里猪八戒的武器是？', '九齿钉耙', '金箍棒,降妖宝杖,芭蕉扇'], ['孙悟空一个筋斗云可以翻多远？', '十万八千里', '一千里,一万里,十万里'],
  ].map(([q, a, o]) => ({ q, a, o: o.split(',') })));

  // ═════════ 杀人游戏（头上号码）═════════
  // 每个人头上有一个号码。按住「偷看」才看得到别人的号码，但偷看的时候你的号码也露出来（只有同时在偷看的人看得到）。
  // 记住别人的号码，打出来按开枪就打死他。打错会卡 3 秒；开枪会让你的号码露 2 秒给大家看。活到最后的人赢。
  let kk = null;
  const KK_HIDE = 9;
  function kkStop() { if (kk) { clearInterval(kk.iv); clearInterval(kk.bot); kk = null; } }
  function kkSetPeek(on) {
    if (!kk || kk.me === on) return; kk.me = on; kk.myLast = rNow(); kk.peek[me.id] = on ? rNow() : 0;
    bcast({ t: 'kp', id: me.id, p: on ? 1 : 0 }); if (on) sfx.tap(); render();
  }
  const kkPeeking = id => !!(kk && kk.peek[id] && rNow() - kk.peek[id] < 2600);
  function kkShoot(st, by, n) { // 房间里算：打中谁
    const g = st.g; if (g.ph !== 'run' || !g.alive[by] || (g.lock[by] || 0) > rNow()) return false;
    const tgt = Object.keys(g.num).find(id => g.num[id] === n && g.alive[id] && id !== by);
    g.sn = (g.sn || 0) + 1; g.exp[by] = rNow() + 2000;
    if (tgt) { g.alive[tgt] = false; g.kills[by] = (g.kills[by] || 0) + 1; g.shot = { by, n, hit: tgt, k: g.sn }; g.order.push(tgt); }
    else { g.lock[by] = rNow() + 3000; g.shot = { by, n, hit: null, k: g.sn }; g.miss[by] = (g.miss[by] || 0) + 1; }
    const live = g.ids.filter(id => g.alive[id]);
    if (live.length <= 1) { g.ph = 'over'; g.win = live[0] || by; award(st, [g.win, ...g.order.slice().reverse()]); }
  }
  function kkBots() { // 房主帮电脑：偶尔偷看，看到号码过一阵子开枪（有时候记错）
    const s = S && S.phase === 'play' && S.game === 'kill' && S.g; if (!kk || !s || s.ph !== 'run' || role !== 'host') return;
    const now = rNow();
    // 躲太久（KK_HIDE 秒没偷看）→ 号码自动露 1.5 秒，不能一直躲
    for (const id of s.ids.filter(x => s.alive[x])) {
      if (kkPeeking(id)) kk.last[id] = now;
      const last = Math.max(kk.last[id] || 0, (s.exp[id] || 0) - 2000, s.t0 + 3000);
      if (now - last > KK_HIDE * 1000) { kk.last[id] = now; save(st => { const g = st.g; if (g.ph !== 'run' || !g.alive[id]) return false; g.exp[id] = rNow() + 1500; g.xn = (g.xn || 0) + 1; g.xid = id; }); }
    }
    for (const id of s.ids.filter(x => isBot(x) && s.alive[x])) {
      const b = (kk.bm[id] = kk.bm[id] || { seen: {}, next: now + 1500 + Math.random() * 3000 });
      if (now > b.next) { const on = !kkPeeking(id) && Math.random() < 0.6; kk.peek[id] = on ? now : 0; bcast({ t: 'kp', id, p: on ? 1 : 0 }); b.next = now + (on ? 1500 + Math.random() * 2000 : 2000 + Math.random() * 3500); render(); }
      for (const o of s.ids) if (o !== id && s.alive[o] && ((kkPeeking(id) && kkPeeking(o)) || (s.exp[o] || 0) > now)) b.seen[o] = b.seen[o] || now;
      const ready = Object.entries(b.seen).find(([o, t]) => s.alive[o] && now - t > 1500 + Math.random() * 2000);
      if (ready && (s.lock[id] || 0) < now && Math.random() < 0.15) {
        const [o] = ready; delete b.seen[o]; let n = s.num[o];
        if (Math.random() < 0.18) n = String((+n + 1 + Math.floor(Math.random() * 8)) % 10 ** s.dig).padStart(s.dig, '1'); // 记错了
        save(st => kkShoot(st, id, n));
      }
    }
  }
  GAMES.kill = {
    icon: '🔢', name: '杀人游戏', sub: '头上有号码，被看到就会被打死', how: '每个人头上有一个号码。按住「👀 偷看」才看得到别人的号码——但你偷看的时候，你的号码也露出来给同时在偷看的人看！记住别人的号码，用键盘打出来按 🔫 开枪就打死他。打错卡 3 秒；开枪会让你的号码露 2 秒给全部人看；躲太久（9 秒没偷看）号码也会自己露出来。要防守（不给人看）、要偷看、要快打号码。活到最后的人赢。', tags: ['动作', '派对', '心机'], color: '#c0392b', min: 2, max: 12, chips: false, fresh: true,
    defaults: { dig: 3 },
    settings(V) { const o = gopt(V, 'kill'); return `<label>号码几位</label><div class="seg">${[[2, '2 位（简单）'], [3, '3 位'], [4, '4 位（难）']].map(([d, t]) => `<button class="${(+o.dig || 3) === d ? 'on' : ''}" data-opt="kill:dig:${d}">${t}</button>`).join('')}</div><p class="hint">偷看 = 你看得到别人，别人也看得到你。开枪会暴露自己 2 秒。打错卡 3 秒。</p>`; },
    start(st, ids) {
      const dig = clamp(+gopt(st, 'kill').dig || 3, 2, 4), lo = 10 ** (dig - 1), used = new Set(), num = {};
      ids.forEach(id => { let n; do n = String(lo + Math.floor(Math.random() * (9 * lo))); while (used.has(n)); used.add(n); num[id] = n; });
      return { ids, num, dig, alive: Object.fromEntries(ids.map(id => [id, true])), lock: {}, exp: {}, kills: {}, miss: {}, order: [], ph: 'run', t0: rNow() };
    },
    view(st) { return st.g; },
    stop: kkStop,
    onMsg(m) { if (m.t === 'kp' && kk && m.id !== me.id) { kk.peek[m.id] = m.p ? rNow() : 0; render(); } },
    acts: { shoot(n) { save(st => kkShoot(st, me.id, n)); } },
    render(V) {
      const g = V.g, K = `kill:${V.gid}`, inG = g.ids.includes(V.you), amAlive = inG && g.alive[V.you], now = rNow();
      if (!kk || kk.key !== K) {
        kkStop(); kk = { key: K, peek: {}, me: false, typed: '', bm: {}, last: {}, myLast: rNow() };
        kk.iv = setInterval(() => { if (!kk) return; if (kk.me) bcast({ t: 'kp', id: me.id, p: 1 }), (kk.peek[me.id] = rNow()); render(); }, 1000); // 偷看中：每秒告诉大家一次；也让过期的画面更新
        kk.bot = setInterval(kkBots, 250);
      }
      if (!amAlive && kk.me) { kk.me = false; kk.peek[me.id] = 0; }
      const meSee = amAlive && kk.me, over = g.ph === 'over';
      const cell = id => {
        const dead = !g.alive[id], mine = id === V.you, exposed = (g.exp[id] || 0) > now, shown = over || dead || mine || exposed || (meSee && kkPeeking(id));
        const peek = kkPeeking(id) && !dead;
        return `<div class="kk-p ${dead ? 'dead' : ''} ${mine ? 'me' : ''} ${peek ? 'peek' : ''} ${exposed && !dead ? 'exp' : ''}">${avatar(id, 'sm')}<b>${esc(pname(id))}${mine ? '（你）' : ''}</b><span class="kk-n">${dead ? `💀 ${g.num[id]}` : shown ? g.num[id] : '🛡️ ' + '•'.repeat(g.dig)}</span><small>${dead ? '死了' : peek ? '👀 在偷看' : exposed ? '🔫 刚开枪' : '躲着'}${g.kills[id] ? `　🔪×${g.kills[id]}` : ''}</small></div>`;
      };
      const L = g.shot, shotHTML = L && now - (kk['st' + L.k] || (kk['st' + L.k] = now)) < 3500 ? `<div class="kk-shot ${L.hit ? 'hit' : 'miss'}">${L.hit ? `💥 ${esc(pname(L.by))} 打死了 ${esc(pname(L.hit))}（${L.n}）` : `💨 ${esc(pname(L.by))} 打 ${L.n}，没有这个号码！卡 3 秒`}</div>` : '';
      const lockLeft = Math.max(0, (g.lock[V.you] || 0) - now);
      let body, bar;
      if (over) {
        body = `<div class="spy-t big">${g.win === V.you ? '🏆 你活到最后！' : `🏆 ${esc(pname(g.win))} 活到最后`}</div><div class="kk-grid">${g.ids.map(cell).join('')}</div>
          <div class="klist">${g.ids.slice().sort((a, b) => (g.kills[b] || 0) - (g.kills[a] || 0)).map(id => `<div class="erow"><span>${esc(pname(id))}</span><b>🔪 ${g.kills[id] || 0}　❌ ${g.miss[id] || 0}</b></div>`).join('')}</div>`;
        bar = kt.endBar('kk');
      } else {
        const pad = amAlive ? `<div class="kk-type ${lockLeft ? 'lock' : ''}">${lockLeft ? `⛔ 打错了，${Math.ceil(lockLeft / 1000)} 秒后才能再开枪` : (kk.typed || '').padEnd(g.dig, '_').split('').join(' ')}</div>
          <div class="kk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="nohold" data-kd="${n}">${n}</button>`).join('')}<button class="nohold" data-kd="x">⌫</button><button class="nohold" data-kd="0">0</button><button class="nohold kk-fire" data-kd="f" ${kk.typed.length === g.dig && !lockLeft ? '' : 'disabled'}>🔫</button></div>` : `<p class="hint center">${inG ? '💀 你死了，在旁边看' : '这局你在旁边看'}</p>`;
        body = `${amAlive ? `<div class="kk-me ${kk.me ? 'open' : ''}"><small>你的号码</small><b>${g.num[V.you]}</b><span>${kk.me ? '👀 你在偷看 —— 偷看的人也看得到你！' : (g.exp[V.you] || 0) > now ? '⚠️ 你的号码露出来了！' : (() => { const left = Math.ceil(KK_HIDE - (now - Math.max(kk.myLast, g.t0 + 3000)) / 1000); return left <= 4 && left > 0 ? `⏳ 躲太久了，${left} 秒后号码会露出来` : '🛡️ 躲着，没人看得到你'; })()}</span></div>` : ''}${shotHTML}<div class="kk-grid">${g.ids.filter(id => id !== V.you).map(cell).join('')}</div>${pad}`;
        bar = amAlive ? `<button class="btn big kk-eye nohold ${kk.me ? 'on' : ''}" id="kkEye">${kk.me ? '👀 偷看中（放开就躲）' : '👀 按住偷看'}</button>` : '<div class="wait">等这局结束</div>';
      }
      return {
        html: `<div class="spy kill">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          kt.bindEnd('kk');
          const eye = $('#kkEye'); if (eye) { eye.onpointerdown = e => { e.preventDefault(); try { eye.setPointerCapture(e.pointerId); } catch {} kkSetPeek(true); }; eye.onpointerup = eye.onpointercancel = eye.onlostpointercapture = () => kkSetPeek(false); }
          $$('[data-kd]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); const d = b.dataset.kd;
            if (d === 'x') kk.typed = kk.typed.slice(0, -1);
            else if (d === 'f') { if (kk.typed.length === g.dig && (S.g.lock[me.id] || 0) < rNow()) { sfx.shoot(); fx.vib(40); GAMES.kill.acts.shoot(kk.typed); kk.typed = ''; } }
            else if (kk.typed.length < g.dig) { kk.typed += d; sfx.tap(); }
            render(); }));
          if (L && fx.once(K + ':s:' + L.k)) { if (L.hit === V.you) { sfx.boom(); fx.flash('rgba(255,40,40,.6)'); fx.shake(); fx.vib([200, 80, 200]); } else if (L.hit) sfx.hit(); else if (L.by === V.you) { sfx.err(); fx.vib([60, 40, 60]); } }
          if (over && fx.once(K + ':over')) { if (g.win === V.you) { sfx.big(); fx.confetti(); } else sfx.lose(); }
        },
      };
    },
  };

  // ═════════ 拆炸弹（全部人合作，要讲话）═════════
  // 一个人是拆弹手，只有他看得到炸弹；其他人只看得到说明书（每人拿不一样的几页）。拆弹手讲他看到什么，大家翻说明书告诉他怎样拆。
  // 剪错 / 按错 = 一个 ❌，3 个 ❌ 或时间到就爆炸。一关比一关多模块、更少时间。每关换人当拆弹手。
  const DF_WC = ['红', '黄', '蓝', '白', '黑'], DF_WCC = { 红: '#e5483b', 黄: '#f2c230', 蓝: '#2f7fe0', 白: '#f2f2f2', 黑: '#222' };
  const DF_BC = ['红', '蓝', '黄', '白'], DF_BCC = { 红: '#e5483b', 蓝: '#2f7fe0', 黄: '#f2c230', 白: '#eeeeee' }, DF_BW = ['引爆', '按住', '中止', '按我'];
  const DF_COLS = ['🍄🌙⭐🔺🌀🎈☂️', '🦋🍄🔔🍀⭐⚓🎲', '🧲🪐🌙🦴🍀🌵🔺', '🎯💎🌀🧩🦋🪁🎲', '🔔🪁🌵☂️💎🦴🧲', '⚓🎈🎯🪐🧩🌀🍄'].map(s => [...s.matchAll(/\p{Extended_Pictographic}️?/gu)].map(m => m[0]));
  const DF_RULES = [
    ['3 条线', '没有红线 → 剪第 2 条', '最后一条是白 → 剪最后一条', '不然 → 剪第 1 条'],
    ['4 条线', '红线超过 1 条 → 剪最后一条红线', '没有黄线 → 剪第 3 条', '不然 → 剪第 1 条'],
    ['5 条线', '最后一条是黑 → 剪第 4 条', '刚好 1 条蓝线 → 剪那条蓝线', '不然 → 剪第 2 条'],
    ['6 条线', '没有黄线 → 剪第 3 条', '白线超过 2 条 → 剪最后一条白线', '不然 → 剪最后一条'],
  ];
  function dfWireAns(ws) { // 照说明书算要剪哪一条（从 0 开始）
    const n = ws.length, cnt = c => ws.filter(w => w === c).length, last = c => ws.lastIndexOf(c);
    if (n === 3) return !cnt('红') ? 1 : ws[2] === '白' ? 2 : 0;
    if (n === 4) return cnt('红') > 1 ? last('红') : !cnt('黄') ? 2 : 0;
    if (n === 5) return ws[4] === '黑' ? 3 : cnt('蓝') === 1 ? ws.indexOf('蓝') : 1;
    return !cnt('黄') ? 2 : cnt('白') > 2 ? last('白') : 5;
  }
  function dfLevel(g) { // 照关卡做一个新炸弹
    const L = g.lvl, hs = g.ids, def = hs[(L - 1) % hs.length];
    const mods = ['wires', ...(L >= 2 ? ['btn'] : []), ...(L >= 3 ? ['sym'] : [])];
    const nW = clamp(3 + Math.floor((L - 1) / 1.5) + Math.floor(Math.random() * 2), 3, 6), wires = Array.from({ length: nW }, () => kt.pick(DF_WC));
    let sym = null; for (let t = 0; t < 50 && !sym; t++) { const ci = Math.floor(Math.random() * DF_COLS.length), four = shuffle(DF_COLS[ci].slice()).slice(0, 4); if (DF_COLS.filter(c => four.every(s => c.includes(s))).length === 1) sym = { show: shuffle(four.slice()), order: DF_COLS[ci].filter(s => four.includes(s)) }; }
    const readers = hs.filter(id => id !== def), man = {}; readers.forEach(id => (man[id] = []));
    mods.forEach((m, i) => { if (readers.length) man[readers[i % readers.length]].push(m); });
    if (readers.length > mods.length) readers.slice(mods.length).forEach((id, i) => man[id].push(mods[i % mods.length])); // 人多：多出来的人也拿一页（可以互相对答案）
    Object.assign(g, { def, mods, man, ph: 'run', strikes: 0, cut: [], wires, wAns: dfWireAns(wires), btn: { c: kt.pick(DF_BC), w: kt.pick(DF_BW) }, sym, symN: 0, done: {}, lastX: null, st0: rNow() + 1200, tl: Math.max(70, 90 + (Math.min(L, 3) - 1) * 15 - Math.max(0, L - 3) * 10), boom: null });
  }
  function dfStrike(g, why) { g.strikes += 1; g.sn = (g.sn || 0) + 1; g.lastX = why; if (g.strikes >= 3) { g.ph = 'boom'; g.boom = 'x'; } }
  function dfCheck(st, g) { if (g.mods.every(m => g.done[m])) { g.ph = 'clear'; g.best = Math.max(g.best || 0, g.lvl); st.defuseBest = Math.max(st.defuseBest || 0, g.lvl); awardTeam(st, g.ids, 1); } }
  const dfAct = f => save(st => { const g = st.g; if (st.game !== 'defuse' || g.ph !== 'run' || g.def !== me.id) return false; return f(st, g); });
  let dfT = null, dfLocal = { taps: 0, key: '' };
  GAMES.defuse = {
    icon: '💣', name: '拆炸弹', sub: '一个人看炸弹，其他人看说明书', how: '每关一个人当拆弹手，只有他看得到炸弹；其他人只拿到说明书（每人不一样的几页），看不到炸弹。拆弹手要讲他看到什么（几条线、什么颜色、按钮写什么、什么符号），拿说明书的人找出答案告诉他。剪错 / 按错一次 = ❌，3 个 ❌ 或时间到就爆炸。第 1 关只有剪线，第 2 关加按钮，第 3 关加符号，越后面时间越少。每关换人当拆弹手。', tags: ['合作', '派对'], color: '#c0392b', min: 2, max: 12, chips: false, fresh: true,
    start(st, ids) { const hs = shuffle(kt.humans(ids)); const g = { ids: hs.length ? hs : ids, lvl: 1, t0: rNow(), tab: Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 4))) }; dfLevel(g); return g; },
    view(st) { return st.g; },
    stop() { clearInterval(dfT); dfT = null; },
    acts: {
      cut(i) { dfAct((st, g) => { if (g.done.wires || g.cut.includes(i)) return false; g.cut.push(i); if (i === g.wAns) { g.done.wires = true; dfCheck(st, g); } else dfStrike(g, `剪错了第 ${i + 1} 条`); }); },
      btn(n) { dfAct((st, g) => { if (g.done.btn) return false; const ok = g.tab[DF_BC.indexOf(g.btn.c)][DF_BW.indexOf(g.btn.w)]; if (n === ok) { g.done.btn = true; dfCheck(st, g); } else dfStrike(g, `按钮按了 ${n} 下，不对`); }); },
      sym(s) { dfAct((st, g) => { if (g.done.sym) return false; if (g.sym.order[g.symN] === s) { g.symN += 1; if (g.symN >= 4) { g.done.sym = true; dfCheck(st, g); } } else { g.symN = 0; dfStrike(g, `按错符号 ${s}，要从头按`); } }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'clear') return false; g.lvl += 1; dfLevel(g); }); },
      retry() { save(st => { const g = st.g; if (g.ph !== 'boom') return false; dfLevel(g); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, K = `df:${V.gid}:${g.lvl}:${g.st0}`, amDef = g.def === V.you, inG = g.ids.includes(V.you), isHost = role === 'host';
      if (dfLocal.key !== K) dfLocal = { taps: 0, key: K };
      if (isHost && !dfT) dfT = setInterval(() => { const s = S && S.phase === 'play' && S.game === 'defuse' && S.g; if (!s) return; const t = $('#dfTime'); const left = Math.min(s.tl, Math.max(0, Math.ceil(s.tl - (rNow() - s.st0) / 1000))); if (t) { t.textContent = `⏱ ${left}`; t.classList.toggle('hot', left <= 15); } if (s.ph === 'run' && left <= 0) save(st => { const g = st.g; if (g.ph !== 'run' || rNow() - g.st0 < g.tl * 1000) return false; g.ph = 'boom'; g.boom = 't'; }); }, 250);
      if (!isHost && !dfT) dfT = setInterval(() => { const s = S && S.phase === 'play' && S.game === 'defuse' && S.g; if (!s) return; const t = $('#dfTime'); if (t) { const left = Math.min(s.tl, Math.max(0, Math.ceil(s.tl - (rNow() - s.st0) / 1000))); t.textContent = `⏱ ${left}`; t.classList.toggle('hot', left <= 15); } }, 250);
      const left = Math.min(g.tl, Math.max(0, Math.ceil(g.tl - (rNow() - g.st0) / 1000)));
      const head = `<div class="df-h"><span>第 ${g.lvl} 关</span><b id="dfTime" class="${left <= 15 ? 'hot' : ''}">⏱ ${left}</b><span>${'❌'.repeat(g.strikes)}${'⬜'.repeat(Math.max(0, 3 - g.strikes))}</span></div>`;
      const modName = { wires: '✂️ 剪线', btn: '🔴 大按钮', sym: '🔣 符号' };
      const status = `<div class="df-mods">${g.mods.map(m => `<span class="${g.done[m] ? 'ok' : ''}">${g.done[m] ? '✅' : '⏳'} ${modName[m]}</span>`).join('')}</div>`;
      const lastX = g.lastX && g.sn && fx.t(K + ':x:' + g.sn) < 3000 ? `<div class="df-x">💥 ${esc(g.lastX)}</div>` : '';
      let body = '', bar = '';
      if (g.ph === 'run') {
        if (amDef) {
          const wiresH = g.mods.includes('wires') ? `<div class="df-mod ${g.done.wires ? 'done' : ''}"><h4>✂️ 剪线 <small>（剪对一条就好）</small></h4>${g.wires.map((w, i) => `<div class="df-wire ${g.cut.includes(i) ? 'cut' : ''}"><i>${i + 1}</i><span style="--c:${DF_WCC[w]}"></span><b>${w}</b>${g.done.wires || g.cut.includes(i) ? '' : `<button class="pill nohold" data-dfc="${i}">✂️ 剪</button>`}</div>`).join('')}</div>` : '';
          const btnH = g.mods.includes('btn') ? `<div class="df-mod ${g.done.btn ? 'done' : ''}"><h4>🔴 大按钮</h4><div class="df-btnrow"><button class="df-big nohold" id="dfTap" style="--c:${DF_BCC[g.btn.c]}" ${g.done.btn ? 'disabled' : ''}><b>${g.btn.w}</b></button><div class="df-btnside"><span>${g.done.btn ? '✅ 搞定' : `已经按了 <b>${dfLocal.taps}</b> 下`}</span>${g.done.btn ? '' : `<button class="pill" id="dfOk" ${dfLocal.taps ? '' : 'disabled'}>确定</button><button class="link" id="dfClr">重来</button>`}</div></div></div>` : '';
          const symH = g.mods.includes('sym') ? `<div class="df-mod ${g.done.sym ? 'done' : ''}"><h4>🔣 符号 <small>（要照顺序按）</small></h4><div class="df-sym">${g.sym.show.map(s => { const on = g.sym.order.indexOf(s) < g.symN; return `<button class="nohold ${on ? 'on' : ''}" data-dfs="${s}" ${g.done.sym || on ? 'disabled' : ''}>${s}</button>`; }).join('')}</div></div>` : '';
          body = `${head}${lastX}<p class="df-role">💣 你是拆弹手！讲你看到什么，叫大家查说明书。<b>不要自己乱猜。</b></p>${wiresH}${btnH}${symH}`;
        } else {
          const mine = (g.man[V.you] || []), sec = {
            wires: `<div class="df-man"><h4>📖 剪线</h4><p class="hint">问拆弹手有几条线、什么颜色（从上到下）。从上往下看，第一个对的就照做。</p>${DF_RULES.map(r => `<div class="df-rule"><b>${r[0]}</b>${r.slice(1).map(x => `<span>${x}</span>`).join('')}</div>`).join('')}</div>`,
            btn: `<div class="df-man"><h4>📖 大按钮</h4><p class="hint">问拆弹手按钮什么颜色、写什么字，查表看要按几下，再按「确定」。</p><table class="df-tab"><tr><th></th>${DF_BW.map(w => `<th>${w}</th>`).join('')}</tr>${DF_BC.map((c, i) => `<tr><th><i style="--c:${DF_BCC[c]}"></i>${c}</th>${g.tab[i].map(n => `<td>${n}</td>`).join('')}</tr>`).join('')}</table></div>`,
            sym: `<div class="df-man"><h4>📖 符号</h4><p class="hint">问拆弹手 4 个符号是什么。找有全部 4 个的那一列，照那一列从上到下的顺序按。</p><div class="df-cols">${DF_COLS.map((c, i) => `<div><small>${i + 1}</small>${c.map(s => `<span>${s}</span>`).join('')}</div>`).join('')}</div></div>`,
          };
          body = `${head}${lastX}${status}<p class="df-role">📖 ${inG ? `拆弹手是 <b>${esc(pname(g.def))}</b>。你看不到炸弹，只有说明书 —— 听他讲，告诉他怎样拆！` : '这局你在旁边看'}</p>${inG ? mine.map(m => sec[m]).join('') || '<p class="hint center">你这关没有拿到说明书，帮忙听和喊！</p>' : ''}`;
        }
        bar = `<div class="wait">${amDef ? '剪错 / 按错一次就一个 ❌' : '大声讲！时间不多'}</div>`;
      } else if (g.ph === 'clear') {
        body = `${head}<div class="mind-over"><h3>🎉 第 ${g.lvl} 关拆掉了！</h3><p>还剩 ${left} 秒。下一关拆弹手：<b>${esc(pname(g.ids[g.lvl % g.ids.length]))}</b>${g.lvl === 1 ? '，多了大按钮' : g.lvl === 2 ? '，多了符号' : '，时间更少'}</p>${V.defuseBest ? `<p class="hint">最远纪录：第 ${V.defuseBest} 关</p>` : ''}</div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="dfNext">下一关 ▶</button><button class="btn big" id="dfLobby">回大厅</button></div>` : '<div class="wait">等房主开下一关</div>';
      } else {
        const why = g.boom === 't' ? '时间到了' : '3 个 ❌';
        const ans = `剪第 ${g.wAns + 1} 条${g.mods.includes('btn') ? `；按钮按 ${g.tab[DF_BC.indexOf(g.btn.c)][DF_BW.indexOf(g.btn.w)]} 下` : ''}${g.mods.includes('sym') ? `；符号顺序 ${g.sym.order.join(' ')}` : ''}`;
        body = `${head}<div class="mind-over"><h3>💥 BOOM！${why}</h3><p>答案：${ans}</p><p class="hint">你们拆到第 ${g.lvl} 关${V.defuseBest ? `，最远纪录第 ${V.defuseBest} 关` : ''}</p></div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="dfRetry">这关再来</button><button class="btn big" id="dfAgain">从第 1 关</button></div><button class="link" id="dfLobby">回大厅</button>` : '<div class="wait">等房主</div>';
      }
      return {
        html: `<div class="spy defuse">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          $$('[data-dfc]').forEach(b => (b.onclick = () => { if (confirm(`剪第 ${+b.dataset.dfc + 1} 条？`)) { sfx.tap(); A.cut(+b.dataset.dfc); } }));
          const tap = $('#dfTap'); if (tap) tap.onpointerdown = e => { e.preventDefault(); if (g.done.btn) return; dfLocal.taps += 1; sfx.tap(); fx.vib(20); render(true); };
          on('dfOk', () => { const n = dfLocal.taps; dfLocal.taps = 0; A.btn(n); }); on('dfClr', () => { dfLocal.taps = 0; render(true); });
          $$('[data-dfs]').forEach(b => (b.onclick = () => { sfx.tap(); A.sym(b.dataset.dfs); }));
          on('dfNext', A.next); on('dfRetry', A.retry); on('dfAgain', lobby.start); on('dfLobby', lobby.toLobby);
          if (g.sn && fx.once(K + ':xs:' + g.sn)) { sfx.err(); fx.shake(); fx.flash('rgba(255,60,60,.4)'); fx.vib([100, 50, 100]); }
          if (g.ph === 'clear' && fx.once(K + ':clr')) { sfx.big(); fx.confetti(); }
          if (g.ph === 'boom' && fx.once(K + ':boom')) { sfx.boom(); fx.shake(); fx.flash('rgba(255,120,0,.6)'); fx.vib([300, 100, 300]); }
          for (const m of g.mods) if (g.done[m] && fx.once(K + ':d:' + m)) sfx.ok();
        },
      };
    },
  };

  // ═════════ 接龙密码（全部人合作，要讲话）═════════
  // 密码锁要照顺序按几个符号。每个人只知道自己的符号，和「我在谁后面」（或「我在谁前面」）。
  // 大家要讲出来排好顺序，然后轮流按自己的符号。看不到别人按了什么，只看到锁上亮了几格。按错 = ❌，而且要从头按。
  const CH_SYM = ['🍌', '🍉', '🍎', '🍇', '🍓', '🍍', '🥭', '🍒', '🐶', '🐱', '🐸', '🐷', '🐵', '🦊', '🐼', '🐔', '🥥', '🌽'];
  const CH_NAME = { '🍌': '香蕉', '🍉': '西瓜', '🍎': '苹果', '🍇': '葡萄', '🍓': '草莓', '🍍': '菠萝', '🥭': '芒果', '🍒': '樱桃', '🐶': '狗', '🐱': '猫', '🐸': '青蛙', '🐷': '猪', '🐵': '猴子', '🦊': '狐狸', '🐼': '熊猫', '🐔': '鸡', '🥥': '椰子', '🌽': '玉米' };
  // 线索的种类（越后面的关越绕）。每一种：怎么讲 + 怎么判断对不对。pos = 每个符号排第几（0 开始）
  const CH_CL = {
    first: { say: () => '是 <em>第一个</em>', ok: (p, c) => p[c.s] === 0 },
    last: { say: () => '是 <em>最后一个</em>', ok: (p, c, n) => p[c.s] === n - 1 },
    nth: { say: c => `是 <em>第 ${c.k + 1} 个</em>`, ok: (p, c) => p[c.s] === c.k },
    adjA: { say: (c, nm) => `紧接在 <em>${nm(c.x)}</em> 后面`, ok: (p, c) => p[c.s] === p[c.x] + 1 },
    adjB: { say: (c, nm) => `紧接在 <em>${nm(c.x)}</em> 前面`, ok: (p, c) => p[c.s] === p[c.x] - 1 },
    aft: { say: (c, nm) => `在 <em>${nm(c.x)}</em> 后面<small>（不一定紧接着）</small>`, ok: (p, c) => p[c.s] > p[c.x] },
    bef: { say: (c, nm) => `在 <em>${nm(c.x)}</em> 前面<small>（不一定紧接着）</small>`, ok: (p, c) => p[c.s] < p[c.x] },
    next: { say: (c, nm) => `在 <em>${nm(c.x)}</em> 旁边<small>（不知道前还是后）</small>`, ok: (p, c) => Math.abs(p[c.s] - p[c.x]) === 1 },
    notNext: { say: (c, nm) => `<em>不在</em> ${nm(c.x)} 旁边`, ok: (p, c) => Math.abs(p[c.s] - p[c.x]) !== 1 },
    gap: { say: (c, nm) => `和 <em>${nm(c.x)}</em> 中间隔 <em>${c.k} 个</em>`, ok: (p, c) => Math.abs(p[c.s] - p[c.x]) === c.k + 1 },
    notEnd: { say: () => '<em>不是</em>第一个，也<em>不是</em>最后一个', ok: (p, c, n) => p[c.s] > 0 && p[c.s] < n - 1 },
    half: { say: c => `在 <em>${c.k ? '后' : '前'}半段</em>`, ok: (p, c, n) => (c.k ? p[c.s] >= n / 2 : p[c.s] < n / 2) },
  };
  const CH_POOL = [null, ['adjA'], ['adjA', 'adjB', 'last'], ['aft', 'bef', 'next', 'adjA', 'adjB', 'nth'], ['aft', 'bef', 'next', 'gap', 'notEnd', 'half', 'notNext', 'adjA'], ['aft', 'bef', 'next', 'gap', 'notEnd', 'half', 'notNext']];
  const chEff = g => g.lvl + (g.hard ? 2 : 0), chN = e => [0, 4, 5, 5, 6, 6, 7, 7, 8][Math.min(8, e)];
  function chCount(code, clues, cap = 2) { // 有几种排法符合全部线索（数到 cap 就停）
    const n = code.length, pos = {}, used = Array(n).fill(false); let cnt = 0;
    const ready = clues.map(c => [c, c.x ? [c.s, c.x] : [c.s]]);
    const rec = i => { if (cnt >= cap) return; if (i === n) { cnt++; return; } const s = code[i];
      for (let k = 0; k < n; k++) { if (used[k]) continue; pos[s] = k; used[k] = true; let ok = true;
        for (const [c, need] of ready) { if (!need.includes(s)) continue; if (need.some(q => pos[q] == null)) continue; if (!CH_CL[c.t].ok(pos, c, n)) { ok = false; break; } }
        if (ok) rec(i + 1); used[k] = false; pos[s] = null; } };
    code.forEach(q => (pos[q] = null)); rec(0); return cnt;
  }
  function chMake(code, types) { // 随机出一条「真的」线索
    const n = code.length, pos = Object.fromEntries(code.map((q, i) => [q, i])), s = code[Math.floor(Math.random() * n)], t = types[Math.floor(Math.random() * types.length)], others = code.filter(q => q !== s), c = { t, s };
    if (['adjA', 'adjB', 'aft', 'bef', 'next', 'notNext', 'gap'].includes(t)) {
      const d = q => pos[s] - pos[q], fit = others.filter(q => (t === 'adjA' ? d(q) === 1 : t === 'adjB' ? d(q) === -1 : t === 'aft' ? d(q) > 0 : t === 'bef' ? d(q) < 0 : t === 'next' ? Math.abs(d(q)) === 1 : t === 'notNext' ? Math.abs(d(q)) > 1 : Math.abs(d(q)) > 1));
      if (!fit.length) return null; c.x = fit[Math.floor(Math.random() * fit.length)]; if (t === 'gap') c.k = Math.abs(d(c.x)) - 1;
    } else if (t === 'nth') c.k = pos[s]; else if (t === 'half') c.k = pos[s] >= n / 2 ? 1 : 0; else if (!CH_CL[t].ok(pos, c, n)) return null;
    return c;
  }
  function chLevel(g) {
    const e = chEff(g), n = chN(e), pool = shuffle(CH_SYM.slice()), code = pool.slice(0, n), act = coAct(g), hs = shuffle(act.slice()); // 不在的人这一关不拿符号和线索
    const own = code.map((_, i) => hs[i % hs.length]), types = CH_POOL[Math.min(5, e)];
    let clues = [];
    if (e === 1) clues = code.map((s, i) => (i ? { t: 'adjA', s, x: code[i - 1] } : { t: 'first', s }));
    else {
      // 先每个符号给一条，再一条一条加，加到「只剩一种排法」为止。太直接的（第几个）尽量少给，才要动脑
      for (let tries = 0; tries < 30; tries++) {
        clues = []; const key = c => c.t + c.s + (c.x || '') + (c.k == null ? '' : c.k), seen = new Set(); let guard = 0;
        const add = ts => { for (let k = 0; k < 40; k++) { const c = chMake(code, ts); if (c && !seen.has(key(c)) && !seen.has(c.t + (c.x || '') + c.s)) { seen.add(key(c)); clues.push(c); return true; } } return false; };
        for (const s of code) { for (let k = 0; k < 30; k++) { const c = chMake(code, types); if (c && c.s === s && !seen.has(key(c))) { seen.add(key(c)); clues.push(c); break; } } }
        while (chCount(code, clues) > 1 && guard++ < 14) add(guard > 9 ? ['adjA', 'adjB', 'nth'] : types);
        if (chCount(code, clues) === 1 && clues.length <= n + 5) break;
        if (tries === 29) clues = code.map((s, i) => (i ? { t: 'adjA', s, x: code[i - 1] } : { t: 'first', s }));
      }
    }
    // 第 5 关的难度开始：线索不一定在「本人」手上，可能是别人拿着讲你的符号
    const hold = c => { const me2 = own[code.indexOf(c.s)]; if (e < 5 || act.length < 2 || Math.random() < 0.35) return me2; const o = act.filter(id => id !== me2); return o[Math.floor(Math.random() * o.length)]; };
    const cl = {}; g.ids.forEach(id => (cl[id] = [])); shuffle(clues).forEach(c => cl[hold(c)].push(c));
    const keys = {}; g.ids.forEach(id => { const mine = code.filter((_, i) => own[i] === id), deco = e >= 3 ? pool.slice(n, n + 4).sort(() => Math.random() - 0.5).slice(0, Math.min(2, e - 2)) : []; keys[id] = shuffle([...mine, ...deco]); });
    Object.assign(g, { code, own, cl, keys, prog: 0, strikes: 0, bad: null, ph: 'run', st0: rNow() + 1500, tl: 30 + n * 7 + (e >= 3 ? 30 : 0) + (e >= 5 ? 25 : 0), boom: null }); delete g.clue;
  }
  let chT = null;
  GAMES.chain = {
    icon: '🔐', name: '接龙密码', sub: '每人只知道一点点，要讲出顺序', how: '密码锁要照顺序按几个符号。每个人只知道自己的符号，和线索「我在 🍉 后面」或「我是第一个」。大家讲出来排好顺序，然后轮流按自己的符号。你看不到别人按了什么，只看到锁亮了几格，所以要喊「到我了！」。按错一次 = ❌，而且全部从头按；3 个 ❌ 或时间到就失败。越后面线索越绕：「不一定紧接着」「在谁旁边但不知道前后」「中间隔 2 个」「不在谁旁边」，要大家一起推才排得出来；再后面，讲你的线索可能在别人手上。想直接烧脑可以在设置选「🧠 烧脑」。', tags: ['合作', '派对'], color: '#6c5ce7', min: 2, max: 12, chips: false, fresh: true,
    settings(V) { const o = gopt(V, 'chain'); return `<label>难度</label><div class="seg"><button class="${o.hard ? '' : 'on'}" data-opt="chain:hard:0">普通（慢慢变难）</button><button class="${o.hard ? 'on' : ''}" data-opt="chain:hard:1">🧠 烧脑（一开始就很绕）</button></div><p class="hint">烧脑：线索不会直接告诉你顺序，要大家一起推。${V.chainBest ? `最远纪录第 ${V.chainBest} 关。` : ''}</p>`; },
    start(st, ids) { const hs = kt.humans(ids), o = gopt(st, 'chain'); const g = { ids: hs.length ? hs : ids, lvl: 1, t0: rNow(), hard: o.hard && o.hard !== '0' ? 1 : 0 }; chLevel(g); return g; },
    view(st) { return st.g; },
    stop() { clearInterval(chT); chT = null; },
    acts: {
      press(s) { save(st => { const g = st.g; if (st.game !== 'chain' || g.ph !== 'run' || !g.ids.includes(me.id)) return false; g.pn = (g.pn || 0) + 1;
        if (g.code[g.prog] === s && g.own[g.prog] === me.id) { g.prog += 1; g.ok = g.pn; if (g.prog >= g.code.length) { g.ph = 'clear'; st.chainBest = Math.max(st.chainBest || 0, g.lvl); awardTeam(st, g.ids, 1); } }
        else { g.strikes += 1; g.prog = 0; g.bad = { n: g.pn, by: me.id }; if (g.strikes >= 3) { g.ph = 'boom'; g.boom = 'x'; } } }); },
      next() { save(st => { const g = st.g; if (g.ph !== 'clear') return false; g.lvl += 1; chLevel(g); }); },
      retry() { save(st => { const g = st.g; if (g.ph !== 'boom') return false; chLevel(g); }); },
    },
    render(V) {
      const g = V.g, A = this.acts, K = `ch:${V.gid}:${g.lvl}:${g.st0}`, inG = g.ids.includes(V.you), isHost = role === 'host';
      if (!chT) chT = setInterval(() => { const s = S && S.phase === 'play' && S.game === 'chain' && S.g; if (!s) return; const left = Math.min(s.tl, Math.max(0, Math.ceil(s.tl - (rNow() - s.st0) / 1000))), t = $('#chTime'); if (t) { t.textContent = `⏱ ${left}`; t.classList.toggle('hot', left <= 10); } if (role === 'host' && s.ph === 'run' && left <= 0) save(st => { const g = st.g; if (g.ph !== 'run' || rNow() - g.st0 < g.tl * 1000) return false; g.ph = 'boom'; g.boom = 't'; }); }, 250);
      const left = Math.min(g.tl, Math.max(0, Math.ceil(g.tl - (rNow() - g.st0) / 1000))), n = g.code.length;
      const lock = `<div class="ch-lock ${g.ph}">${g.code.map((_, i) => `<i class="${i < g.prog || g.ph === 'clear' ? 'on' : ''}"></i>`).join('')}</div>`;
      const head = `<div class="df-h"><span>第 ${g.lvl} 关 · ${n} 格</span><b id="chTime" class="${left <= 10 ? 'hot' : ''}">⏱ ${left}</b><span>${'❌'.repeat(g.strikes)}${'⬜'.repeat(Math.max(0, 3 - g.strikes))}</span></div>`;
      const B = g.bad, badH = B && fx.t(K + ':b:' + B.n) < 2500 ? `<div class="df-x">❌ ${esc(pname(B.by))} 按错了！全部从头按</div>` : '';
      const nm = s => `${s} ${CH_NAME[s] || ''}`;
      let body, bar;
      if (g.ph === 'run') {
        const myS = g.code.filter((s, i) => g.own[i] === V.you);
        const clues = (g.cl[V.you] || []).map(c => `<div class="ch-clue ${myS.includes(c.s) ? '' : 'oth'}"><b>${c.s}</b><span>${myS.includes(c.s) ? '我' : CH_NAME[c.s] || ''} ${CH_CL[c.t].say(c, nm)}</span></div>`).join('') || '<div class="ch-clue oth"><span>这关你没有线索，帮大家记和排</span></div>';
        body = `${head}${lock}${badH}${inG ? `<div class="ch-clues"><small>只有你知道（讲出来！）</small>${clues}</div><div class="ch-keys">${(g.keys[V.you] || []).map(s => `<button class="nohold" data-chk="${s}"><b>${s}</b><small>${CH_NAME[s] || ''}</small></button>`).join('')}</div>` : '<p class="hint center">这局你在旁边看</p>'}`;
        bar = `<div class="wait">${chEff(g) >= 5 ? '有些线索讲的是别人的符号。全部念出来一起推！' : chEff(g) >= 3 ? '线索不会直接讲顺序，要推。键盘上有假的符号！' : '排好顺序，轮到你就按，喊「到我了」'}</div>`;
      } else if (g.ph === 'clear') {
        body = `${head}${lock}<div class="mind-over"><h3>🔓 开了！第 ${g.lvl} 关过了</h3><p>顺序：${g.code.join(' → ')}</p><p class="hint">下一关 ${chN(chEff(g) + 1)} 格${chEff(g) + 1 === 2 ? '，有「紧接在谁前面」' : chEff(g) + 1 === 3 ? '，线索开始要推（不一定紧接着、在谁旁边），键盘有假的符号' : chEff(g) + 1 === 4 ? '，多了「中间隔几个」「不在谁旁边」' : chEff(g) + 1 === 5 ? '，线索可能在别人手上' : ''}${V.chainBest ? `　最远纪录：第 ${V.chainBest} 关` : ''}</p></div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="chNext">下一关 ▶</button><button class="btn big" id="chLobby">回大厅</button></div>` : '<div class="wait">等房主开下一关</div>';
      } else {
        body = `${head}${lock}<div class="mind-over"><h3>🔒 失败：${g.boom === 't' ? '时间到了' : '3 个 ❌'}</h3><p>正确顺序：${g.code.map((s, i) => `${s}<small>(${esc(pname(g.own[i]))})</small>`).join(' → ')}</p><p class="hint">你们到第 ${g.lvl} 关${V.chainBest ? `，最远纪录第 ${V.chainBest} 关` : ''}</p></div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="chRetry">这关再来</button><button class="btn big" id="chAgain">从第 1 关</button></div><button class="link" id="chLobby">回大厅</button>` : '<div class="wait">等房主</div>';
      }
      return {
        html: `<div class="spy chain">${body}</div><div class="startbar"><div>${bar}</div></div>`,
        bind() {
          $$('[data-chk]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); sfx.tap(); fx.vib(20); b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 140 }); A.press(b.dataset.chk); }));
          on('chNext', A.next); on('chRetry', A.retry); on('chAgain', lobby.start); on('chLobby', lobby.toLobby);
          if (g.ok && fx.once(K + ':ok:' + g.ok)) { sfx.ok(); }
          if (B && fx.once(K + ':bs:' + B.n)) { sfx.err(); fx.shake(); fx.flash('rgba(255,60,60,.4)'); if (B.by === V.you) fx.vib([100, 50, 100]); }
          if (g.ph === 'clear' && fx.once(K + ':clr')) { sfx.big(); fx.confetti(); }
          if (g.ph === 'boom' && fx.once(K + ':boom')) { sfx.lose(); fx.shake(); }
        },
      };
    },
  };

  // ═════════ 合作通关（第三批）：喊来喊去 + 摇手机 / 斜手机 ═════════
  // 全部都是「全队一起过关」：一关一关越来越难，没过可以再试同一关。房主的手机当裁判。
  // ───────── 手机的动作感应（摇、斜）─────────
  const mot = { gx: 0, gy: 0, b0: null, has: false, asked: false, last: 0, onShake: null, bound: false };
  function moBind() {
    if (mot.bound) return; mot.bound = true;
    window.addEventListener('deviceorientation', e => { // 斜手机：gamma = 左右，beta = 前后（拿着的角度当作「平」）
      if (e.gamma == null || e.beta == null) return; if (!mot.has) { mot.has = true; setTimeout(() => S && render(), 0); }
      if (mot.b0 == null) mot.b0 = clamp(e.beta, -20, 75);
      mot.gx = clamp(e.gamma / 22, -1, 1); mot.gy = clamp((e.beta - mot.b0) / 22, -1, 1);
    });
    window.addEventListener('devicemotion', e => { // 摇手机：加速度突然很大 = 摇了一下
      const a = e.acceleration, g = e.accelerationIncludingGravity; let m;
      if (a && a.x != null) m = Math.hypot(a.x, a.y, a.z); else if (g && g.x != null) m = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.8); else return;
      if (!mot.hasM) { mot.hasM = true; setTimeout(() => S && render(), 0); }
      const now = performance.now();
      if (m > 13 && now - mot.last > 170) { mot.last = now; if (mot.onShake) mot.onShake(); }
    });
  }
  const moNeedAsk = () => !mot.asked && !mot.has && !mot.hasM && typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function'; // iPhone 要先按一下同意
  async function moAsk() {
    try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch {}
    try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission(); } catch {}
    mot.asked = true; mot.b0 = null; moBind();
  }
  const moBtn = txt => (moNeedAsk() ? `<button class="pill gold" id="moAsk">📱 ${txt}</button>` : '');

  // ───────── 通关游戏共用 ─────────
  let co = null;
  function coStop() { if (co) { clearInterval(co.iv); cancelAnimationFrame(co.raf); mot.onShake = null; co = null; } }
  const coS = gk => (S && S.phase === 'play' && S.game === gk && S.g) || null;
  function coInit(gk, V, ms, tick, frame) { // 每个游戏自己的小时钟（tick）和画面（frame）
    const K = gk + ':' + V.gid; if (co && co.key === K) return co;
    coStop(); co = { key: K, gk, at: {} }; moBind();
    const mine = co;
    co.iv = setInterval(() => { const s = coS(gk); if (s && co === mine) { const k = s.stage + ':' + s.try; const sk = [code, K, k].join('|');
      if (mine.sk !== k) { mine.rx = null; mine.sk = k; const o = role === 'host' && store.get('pg.coRx', null); if (o && o.k === sk && Math.abs(Date.now() - o.t) < 60000) mine.rx = { ...o.rx, at: performance.now() }; } /* co.rx 一定是这一关的（接手当房主会从它接下去）。房主重开网页：从自己手机记着的那一份接下去 */
      if (role === 'host' && mine.rx && Date.now() - (mine.sv || 0) > 1000) { mine.sv = Date.now(); store.set('pg.coRx', { k: sk, t: mine.sv, rx: mine.rx }); }
      try { tick(s); } catch (e) { console.error(e); } } }, ms);
    if (frame) { const loop = () => { if (co !== mine) return; mine.raf = requestAnimationFrame(loop); const s = coS(gk); if (s) { try { frame(s); } catch (e) { console.error(e); } } }; loop(); }
    return co;
  }
  const coHead = (g, mid) => `<div class="cw-h"><span class="lives">${'❤️'.repeat(Math.max(0, g.lives))}${'🖤'.repeat(Math.max(0, g.L - g.lives))}</span><b>第 ${g.stage} 关${mid ? `　<i id="coMid">${mid}</i>` : ''}</b><span id="coTime" class="cw-time"></span></div>`;
  const coTimeLeft = g => Math.min(g.tl, Math.max(0, Math.ceil(g.tl - (rNow() - g.st0) / 1000)));
  function coShowTime(l) { const t = $('#coTime'); if (t) { t.textContent = `⏱ ${l}s`; t.classList.toggle('hot', l <= 10); } }
  const coBoard = g => { const errs = Object.entries(g.err || {}).sort((a, b) => b[1] - a[1]), oks = Object.entries(g.okBy || {}).sort((a, b) => b[1] - a[1]); return oks.length || errs.length ? `<div class="cw-board"><div><small>✅ 帮最多</small>${oks.slice(0, 3).map(([id, n]) => `<span>${esc(pname(id))} <b>${n}</b></span>`).join('') || '<span>-</span>'}</div><div><small>🙈 出错最多</small>${errs.slice(0, 3).map(([id, n]) => `<span>${esc(pname(id))} <b>${n}</b></span>`).join('') || '<span>没有人 👍</span>'}</div></div>` : ''; };
  function coEnd(V, g, key, t) { // 过关 / 失败的画面
    const isHost = role === 'host', best = (V.best || {})[key];
    if (g.ph === 'clear') return { body: `<div class="mind-over"><h3>🎉 第 ${g.stage} 关过了！</h3><p>${t.next || ''}</p>${coBoard(g)}</div>`, bar: isHost ? `<div class="row2"><button class="btn gold big" id="coNext">下一关 ▶</button><button class="btn big" id="coLobby">回大厅</button></div>` : `<div class="wait">等房主开下一关</div>` };
    return { body: `<div class="mind-over"><h3>${g.why === 'time' ? '⏰ 时间到！' : t.over}</h3><p>卡在第 <b>${g.stage}</b> 关${best ? `　最远纪录：过了第 ${best} 关` : ''}</p><p class="hint">${t.tip || ''}</p>${coBoard(g)}</div>`, bar: isHost ? `<div class="row2"><button class="btn gold big" id="coRetry">再试第 ${g.stage} 关</button><button class="btn big" id="coLobby">回大厅</button></div>` : `<div class="wait">等房主按再试一次</div>` };
  }
  function coBindEnd(key, g, K) {
    on('coNext', GAMES[key].acts.next); on('coRetry', GAMES[key].acts.retry); on('coLobby', lobby.toLobby);
    on('moAsk', async () => { await moAsk(); render(true); });
    if (g.ph === 'clear' && fx.once(K + ':clr:' + g.stage + ':' + (g.try || 0))) { sfx.big(); fx.confetti(); }
    if (g.ph === 'over' && fx.once(K + ':over:' + g.stage + ':' + (g.try || 0))) { sfx.boom(); fx.shake(); setTimeout(() => sfx.lose(), 600); }
  }
  function coClear(st, g, key) { g.ph = 'clear'; st.best = st.best || {}; st.best[key] = Math.max(st.best[key] || 0, g.stage); if (g.ids.length > 1) awardTeam(st, g.ids, 1); }
  function coOver(st, g, why) { g.ph = 'over'; g.why = why; }
  function coHurt(st, g, by) { g.lives -= 1; if (by && !isBot(by)) { g.err = g.err || {}; g.err[by] = (g.err[by] || 0) + 1; } if (g.lives <= 0) coOver(st, g, 'life'); }
  // 合作游戏里「不在的人」（g.off，房主在 away.js 里记）：少一个人照样过得了关，他回来就接回去
  function coGone(g, id) { return !!(g && g.off && g.off[id]); }
  function coAct(g) { const h = g.humans || g.ids.filter(id => !isBot(id)), a = h.filter(id => !coGone(g, id)); return a.length ? a : h; }
  // 两种位置（左边 / 右边、左右 / 上下）照「现在在的人」排：本来在的人尽量不换；只剩一个人就两种都给他
  const coSplit = (old, ids, a, b, ab) => { const o = {}, n = { [a]: 0, [b]: 0 }, put = (id, s) => { o[id] = s; n[s]++; }; if (ids.length === 1) return { [ids[0]]: ab }; ids.forEach(id => { if (old[id] === a || old[id] === b) put(id, old[id]); }); ids.forEach(id => { if (!o[id]) put(id, n[a] <= n[b] ? a : b); }); if (ids.length && (!n[a] || !n[b])) o[ids[ids.length - 1]] = n[a] ? b : a; return o; };
  // 不在的人手上的东西分给在的人（先给最少的；有人已经有一样的就不用再给）；回来的人从最多的那个人拿一些
  function coHand(m, gone, here, was) {
    const by = d => here.slice().sort((a, b) => (m[a].length - m[b].length) * d)[0]; here.forEach(id => { if (!m[id]) m[id] = []; });
    for (const id of Object.keys(m)) if (gone(id)) { const l = m[id]; m[id] = []; l.forEach(x => { if (!here.some(h => m[h].includes(x))) m[by(1)].push(x); }); }
    for (const id of here) if (was(id) && !m[id].length) for (let t = by(-1); m[t].length > m[id].length + 1; t = by(-1)) m[id].push(m[t].pop());
  }
  const coNew = (ids, setup, L = 3) => { const g = { ids, humans: ids.filter(id => !isBot(id)), stage: 1, L, lives: L, ph: 'run', okBy: {}, err: {}, try: 0 }; setup(g); return g; };
  const coActs = setup => ({
    next() { save(st => { const g = st.g; if (g.ph !== 'clear') return false; g.stage += 1; g.lives = g.L; g.try = 0; setup(g); g.ph = 'run'; }); },
    retry() { save(st => { const g = st.g; if (g.ph !== 'over') return false; g.lives = g.L; g.try = (g.try || 0) + 1; setup(g); g.ph = 'run'; }); },
  });
  const coCanvas = (id, w, h) => { const c = $('#' + id); if (!c) return null; const dpr = Math.min(2, window.devicePixelRatio || 1), cw2 = c.clientWidth || w; if (c.width !== Math.round(cw2 * dpr)) { c.width = Math.round(cw2 * dpr); c.height = Math.round(cw2 * h / w * dpr); } const x = c.getContext('2d'); x.setTransform(c.width / w, 0, 0, c.width / w, 0, 0); return x; };
  const coEmo = (x, e, cx, cy, size) => { x.font = `${size}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, cx, cy); };

  // ───────── 🫱 找搭档：两个人手机上有同一个图，喊出来，一起按住 ─────────
  const PR_EASY = ['🍉', '🍌', '🍎', '🍇', '🍓', '🍍', '🐶', '🐱', '🐰', '🦊', '🐼', '🐸', '🐵', '🐔', '🐧', '⚽', '🏀', '🎾', '🎱', '🎲', '🚗', '🚌', '✈️', '🚀', '⛵', '🌙', '⭐', '🔥', '🌈', '☂️', '🎸', '🥁', '📷', '🔑', '💡', '🎁', '👑', '💎', '🧲', '🧸', '🍔', '🍕', '🍩', '🍦', '🌵', '🌻', '🍄', '🐙', '🦋', '🐢', '🦀', '🐝', '🧦', '👓', '🎩', '⏰', '📌', '✂️', '🔔', '🧊'];
  const PR_HARD = [
    ['🍎', '🍏', '🍐', '🍊', '🍋', '🍑', '🍒', '🍓', '🫐', '🥝', '🍅', '🥭', '🍈', '🍉', '🍇', '🥥', '🍍', '🍌', '🌶️', '🥕', '🌽', '🥔', '🧅', '🧄', '🥦', '🥬', '🥒', '🍆', '🫑', '🥑'],
    ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '😌', '😔', '😪'],
    ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🛵', '🏍️', '🚲', '🛴', '🚂', '🚆', '🚇', '🚊', '🚁', '🛩️', '✈️', '🚀', '🛶', '⛵', '🚤', '🛳️', '⛴️', '🚢'],
    ['🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘', '🕙', '🕚', '🕛', '🕜', '🕝', '🕞', '🕟', '🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘', '⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '🟤', '⚫'],
  ];
  const PR_T = 60, prNeed = s => 5 + s, prPer = (s, n) => (n > 8 ? 4 : Math.min(9, 5 + s));
  const prHardName = ['', '', '全部是蔬菜水果', '全部是表情脸', '全部是车船飞机', '时钟、月亮、箭头、圆点'];
  function prPool(g) { const s = g.stage, need = g.ids.length * prPer(s, g.ids.length) + 6; let p = s <= 1 ? PR_EASY.slice() : PR_HARD[(s - 2) % PR_HARD.length].slice(); for (let i = 1; p.length < need && s > 1 && i < PR_HARD.length; i++) p = [...new Set([...p, ...PR_HARD[(s - 2 + i) % PR_HARD.length]])]; if (p.length < need) p = [...new Set([...p, ...PR_EASY])]; return p; }
  function prAddPair(g) { // 新的一对：挑两个人（第 3 关开始有时候三个人），各换一张牌成同一个图
    const inPair = new Set(g.pairs.flatMap(p => p.m)), free = shuffle(g.ids.filter(id => !inPair.has(id))), rest = shuffle(g.ids.filter(id => inPair.has(id)));
    const order = [...free, ...rest], k = g.stage >= 3 && g.ids.length >= 3 && Math.random() < 0.35 ? 3 : 2, m = order.slice(0, Math.min(k, g.ids.length));
    if (m.length < 2 || !m.some(id => !isBot(id) && !coGone(g, id))) { const hh = coAct(g); if (!hh.length) return; const h = shuffle(hh)[0]; if (!m.includes(h)) m[0] = h; if (m.length < 2) return; }
    const used = new Set(Object.values(g.hand).flat()), pairS = new Set(g.pairs.map(p => p.s)), sym = shuffle(prPool(g).filter(x => !used.has(x)))[0]; if (!sym) return;
    for (const id of m) { const h = g.hand[id], idx = shuffle(h.map((x, i) => i).filter(i => !pairS.has(h[i])))[0]; if (idx == null) return; h[idx] = sym; }
    g.seq = (g.seq || 0) + 1; g.pairs.push({ n: g.seq, s: sym, m });
  }
  function prSetup(g) {
    const n = g.ids.length, per = prPer(g.stage, n), pool = shuffle(prPool(g)); let k = 0;
    g.hand = {}; g.ids.forEach(id => { g.hand[id] = pool.slice(k, k + per); k += per; });
    g.pairs = []; g.seq = 0; g.got = 0; g.need = prNeed(g.stage); g.st0 = rNow() + 1500; g.tl = PR_T; g.last = null; g.oops = null;
    const P = clamp(Math.floor(n / 2), 1, 3); for (let i = 0; i < P; i++) prAddPair(g);
  }
  function prHold(id, s, d) { // 裁判：有人按住 / 放开一张牌
    const g = coS('pair'); if (!co || !g || g.ph !== 'run' || rNow() < g.st0) return;
    co.holds = co.holds || {}; co.errAt = co.errAt || {};
    if (!d) { if (co.holds[id] === s) delete co.holds[id]; return; }
    if (!(g.hand[id] || []).includes(s)) return;
    const p = g.pairs.find(x => x.s === s && x.m.includes(id));
    if (!p) { // 这张没有搭档 → 乱按
      const now = rNow(); if (isBot(id) || now - (co.errAt[id] || 0) < 1200) return; co.errAt[id] = now;
      save(st => { const q = st.g; if (q.ph !== 'run') return false; q.oops = { n: (q.oops ? q.oops.n : 0) + 1, by: id, s }; coHurt(st, q, id); });
      return;
    }
    co.holds[id] = s;
    if (!p.m.every(x => co.holds[x] === s) || co.doneP === p.n) return;
    co.doneP = p.n; p.m.forEach(x => delete co.holds[x]);
    save(st => {
      const q = st.g, pp = q.pairs.find(x => x.n === p.n); if (q.ph !== 'run' || !pp) return false;
      q.pairs = q.pairs.filter(x => x.n !== p.n); q.got += 1; pp.m.forEach(x => { if (!isBot(x)) q.okBy[x] = (q.okBy[x] || 0) + 1; });
      const used = new Set(Object.values(q.hand).flat()), fresh = shuffle(prPool(q).filter(x => !used.has(x)));
      pp.m.forEach((x, i) => { const h = q.hand[x], j = h.indexOf(pp.s); if (j >= 0) h[j] = fresh[i] || h[j]; if (q.stage >= 4) q.hand[x] = shuffle(h); });
      q.last = { n: pp.n, s: pp.s, m: pp.m };
      if (q.got >= q.need) { q.pairs = []; coClear(st, q, 'pair'); } else prAddPair(q);
    });
  }
  function prTick(g) {
    if (g.ph !== 'run') return; const l = coTimeLeft(g); coShowTime(l);
    const sig = g.pairs.filter(p => p.m.includes(me.id) && fx.t(co.key + ':p:' + p.n) > 14000).map(p => p.n).join(',') + (g.oops && fx.t(co.key + ':x:' + g.oops.n) < 2500 ? 'x' : '');
    if (sig !== co.sig) { co.sig = sig; render(); }
    if (role !== 'host' || rNow() < g.st0) return;
    if (rNow() - g.st0 > g.tl * 1000) { ptGid = S.gid; ptOnce(`pr:to:${g.stage}:${g.try}`, () => save(st => { const q = st.g; if (q.ph !== 'run') return false; coOver(st, q, 'time'); })); return; }
    for (const p of g.pairs) for (const id of p.m) if ((isBot(id) || coGone(g, id)) && !(co.holds || {})[id]) { co.at['b' + p.n + id] = co.at['b' + p.n + id] || rNow() + 1500 + Math.random() * 2000; if (rNow() > co.at['b' + p.n + id]) prHold(id, p.s, 1); } // 电脑自己按住
  }
  function prSend(s, d) { if (role === 'host') prHold(me.id, s, d); else bcast({ t: 'pr', id: me.id, s, d }); }
  const prSetupFn = g => prSetup(g);
  GAMES.pair = {
    icon: '🫱', name: '找搭档', sub: '喊出你有什么图，两个人一起按住', how: '每个人手机上有几张图。全场只有几个图是「两支手机都有」的。大声喊你有什么（「谁有西瓜？」），找到一样的，两个人同时按住那张图就过。按到没有搭档的图 = 乱按，全队扣一条命。60 秒内要找够对数才过关。越后面图越多、越像（全部是水果、全部是表情脸、全部是时钟…），还会有要三个人一起按的。', tags: ['合作', '派对'], color: '#e0568f', min: 2, max: 12, chips: false, full: true, fresh: 2,
    settings(V) { return `<p class="hint">第 1 关 60 秒找 6 对。越后面图越像，要讲很清楚才分得出来。${(V.best || {}).pair ? `最远过了第 ${V.best.pair} 关。` : ''}</p>`; },
    start(st, ids) { return coNew(ids, prSetupFn); },
    acts: coActs(prSetupFn),
    stop() { if (co && co.gk === 'pair') coStop(); },
    view(st) { return st.g; },
    onMsg(m) { if (m.t === 'pr' && role === 'host') prHold(m.id, m.s, m.d); },
    render(V) {
      const g = V.g, inGame = g.ids.includes(V.you), K = `pair:${V.gid}`; coInit('pair', V, 100, prTick);
      let body, bar;
      if (g.ph !== 'run') ({ body, bar } = coEnd(V, g, 'pair', { next: `下一关：每人 ${prPer(g.stage + 1, g.ids.length)} 张图，要找 ${prNeed(g.stage + 1)} 对${prHardName[Math.min(5, g.stage + 1)] ? '，' + prHardName[Math.min(5, g.stage + 1)] + ' 😵' : ''}`, over: '💔 命用完了', tip: '先喊清楚再按，不要自己猜' }));
      else {
        const hand = inGame ? g.hand[V.you] : [], mine = new Map(g.pairs.filter(p => p.m.includes(V.you)).map(p => [p.s, p]));
        const L = g.last, O = g.oops, msg = O && fx.t(K + ':x:' + O.n) < 2500 ? `<div class="cw-last no">🙈 ${esc(pname(O.by))} 乱按了 ${O.s}　-❤️</div>` : L ? `<div class="cw-last ok">✓ ${L.m.map(x => esc(pname(x))).join(' + ')} 找到 ${L.s}</div>` : `<div class="cw-last">${rNow() < g.st0 ? '准备…' : '喊出你有什么图！'}</div>`;
        body = `${msg}<div class="pr-grid n${hand.length}">${hand.map(s => { const p = mine.get(s), hint = p && fx.t(K + ':p:' + p.n) > 14000, bot = p && p.m.some(isBot); return `<button class="pr-c nohold ${co.hold === s ? 'held' : ''} ${hint ? 'glow' : ''}" data-pr="${s}"><span>${s}</span>${p && p.m.length > 2 ? '<i>要 3 个人</i>' : ''}${hint && bot ? '<i>电脑按住了</i>' : ''}<em>等搭档…</em></button>`; }).join('')}</div>${inGame ? '' : '<p class="hint center">这局你在旁边看</p>'}`;
        bar = `<div class="wait">${g.stage >= 2 && prHardName[Math.min(5, g.stage)] ? '这关' + prHardName[Math.min(5, g.stage)] + '。' : ''}找到一样的，两个人一起按住</div>`;
      }
      return {
        html: `<div class="smain crew co">${coHead(g, `${g.got}/${g.need} 对`)}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          coBindEnd('pair', g, K);
          const up = () => { if (co && co.hold) { const s = co.hold; co.hold = null; prSend(s, 0); $$('.pr-c.held').forEach(b => b.classList.remove('held')); } };
          if (!co.upB) { co.upB = true; const mine = co, h = () => { if (co === mine) up(); else { window.removeEventListener('pointerup', h); window.removeEventListener('pointercancel', h); } }; window.addEventListener('pointerup', h); window.addEventListener('pointercancel', h); }
          $$('[data-pr]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); if (g.ph !== 'run' || rNow() < g.st0) return; up(); co.hold = b.dataset.pr; b.classList.add('held'); sfx.tap(); fx.vib(15); prSend(co.hold, 1); }));
          if (g.last && fx.once(K + ':ls:' + g.stage + ':' + g.try + ':' + g.last.n)) { sfx.ok(); if (g.last.m.includes(V.you)) { fx.vib(40); co.hold = null; } }
          if (g.oops && fx.once(K + ':xs:' + g.stage + ':' + g.try + ':' + g.oops.n)) { sfx.err(); fx.flash(); fx.shake(); if (g.oops.by === V.you) { fx.vib([60, 40, 60]); co.hold = null; } }
          prTick(g);
        },
      };
    },
  };

  // ───────── 🍔 汉堡流水线：一个人看单子喊，材料在大家手机上，照顺序放 ─────────
  const BG_ING = [['🥬', '生菜'], ['🍅', '番茄'], ['🧀', '芝士'], ['🥩', '牛肉'], ['🍳', '煎蛋'], ['🥓', '培根'], ['🧅', '洋葱'], ['🥒', '黄瓜'], ['🍄', '蘑菇'], ['🌶️', '辣椒'], ['🐟', '鱼排'], ['🍗', '鸡排'], ['🥑', '牛油果'], ['🍍', '黄梨']];
  const BG_T = 70, bgLen = s => Math.min(7, 2 + s), bgNeed = s => 3 + s, bgTypes = (s, n) => Math.min(BG_ING.length, Math.max(4 + 2 * s, n * 3));
  function bgOrder(g) { g.seq = (g.seq || 0) + 1; const hs = coAct(g), w = hs[(g.seq + (g.wo || 0)) % hs.length]; g.ord = { n: g.seq, w, items: Array.from({ length: bgLen(g.stage) }, () => g.types[Math.floor(Math.random() * g.types.length)]) }; g.done = 0; }
  function bgSetup(g) {
    const n = g.ids.length, T = bgTypes(g.stage, n), per = clamp(Math.ceil(T / n), n <= 4 ? 3 : 2, 6);
    g.types = shuffle(BG_ING.map((x, i) => i)).slice(0, T); g.have = {}; const order = shuffle(g.ids); let k = 0;
    order.forEach(id => (g.have[id] = []));
    for (let r = 0; r < per; r++) for (const id of order) { let t = g.types[k % T], guard = 0; while (g.have[id].includes(t) && guard++ < T) t = g.types[++k % T]; g.have[id].push(t); k++; }
    g.got = 0; g.need = bgNeed(g.stage); g.st0 = rNow() + 1500; g.tl = BG_T; g.last = null; g.seq = 0; g.wo = Math.floor(Math.random() * 12); bgOrder(g);
  }
  function bgTap(id, i) { // 裁判：有人放了一样材料
    const g = coS('burger'); if (!co || !g || g.ph !== 'run' || rNow() < g.st0 || !(g.have[id] || []).includes(i)) return;
    co.errAt = co.errAt || {}; const want = g.ord.items[g.done], n = g.ord.n, d0 = g.done;
    if (i !== want) { const now = rNow(); if (now - (co.errAt[id] || 0) < 900) return; co.errAt[id] = now; }
    else { if (co.okKey === n + ':' + d0) return; co.okKey = n + ':' + d0; }
    save(st => {
      const q = st.g; if (q.ph !== 'run' || q.ord.n !== n || q.done !== d0) return false;
      if (i !== want) { q.last = { k: (q.last ? q.last.k : 0) + 1, ok: false, by: id, i }; q.done = 0; coHurt(st, q, id); return; }
      q.done += 1; if (!isBot(id)) q.okBy[id] = (q.okBy[id] || 0) + 1; q.last = { k: (q.last ? q.last.k : 0) + 1, ok: true, by: id, i, full: q.done >= q.ord.items.length };
      if (q.done >= q.ord.items.length) { q.got += 1; if (q.got >= q.need) coClear(st, q, 'burger'); else bgOrder(q); }
    });
  }
  function bgTick(g) {
    if (g.ph !== 'run') return; coShowTime(coTimeLeft(g));
    if (role !== 'host' || rNow() < g.st0) return;
    if (rNow() - g.st0 > g.tl * 1000) { ptGid = S.gid; ptOnce(`bg:to:${g.stage}:${g.try}`, () => save(st => { const q = st.g; if (q.ph !== 'run') return false; coOver(st, q, 'time'); })); return; }
    const want = g.ord.items[g.done], own = g.ids.filter(id => g.have[id].includes(want)); // 这样材料只有电脑（或者不在的人）有 → 房主帮他放
    if (own.length && own.every(id => isBot(id) || coGone(g, id))) { const k = 'b' + g.ord.n + ':' + g.done; co.at[k] = co.at[k] || rNow() + 900 + Math.random() * 900; if (rNow() > co.at[k]) bgTap(own[0], want); }
  }
  const bgSetupFn = g => bgSetup(g);
  GAMES.burger = {
    icon: '🍔', name: '汉堡流水线', sub: '一个人喊单，大家照顺序放材料', how: '每张单只有一个人看得到（轮流当点菜员）。点菜员要从下到上大声喊：「生菜！牛肉！芝士！」材料分散在大家手机上，轮到你的材料就按。放错一样 = 整个汉堡倒掉重做，全队扣一条命。70 秒内做够几个汉堡就过关。越后面汉堡越高、材料越多种，第 3 关开始单子只写字、按钮只有图。', tags: ['合作', '派对'], color: '#d98a2b', min: 2, max: 12, chips: false, full: true, fresh: 2,
    settings(V) { return `<p class="hint">第 1 关：3 层的汉堡，70 秒做 4 个。每过一关多一层。${(V.best || {}).burger ? `最远过了第 ${V.best.burger} 关。` : ''}</p>`; },
    start(st, ids) { return coNew(ids, bgSetupFn); },
    acts: coActs(bgSetupFn),
    stop() { if (co && co.gk === 'burger') coStop(); },
    view(st) { return st.g; },
    onMsg(m) { if (m.t === 'bg' && role === 'host') bgTap(m.id, m.i); },
    render(V) {
      const g = V.g, inGame = g.ids.includes(V.you), K = `burger:${V.gid}`; coInit('burger', V, 120, bgTick);
      let body, bar;
      if (g.ph !== 'run') ({ body, bar } = coEnd(V, g, 'burger', { next: `下一关：${bgLen(g.stage + 1)} 层的汉堡，要做 ${bgNeed(g.stage + 1)} 个${g.stage + 1 === 3 ? '。单子只写字，按钮只有图 😵' : ''}`, over: '💥 厨房关门了', tip: '点菜员一样一样慢慢喊，喊完一样等有人放了再喊下一样' }));
      else {
        const o = g.ord, isW = o.w === V.you, words = g.stage >= 3, L = g.last;
        const stack = `<div class="bg-stack"><i class="bun top ${g.done >= o.items.length ? 'on' : ''}">🍞</i>${o.items.map((t, j) => `<i class="${j < g.done ? 'on' : ''}">${j < g.done ? BG_ING[t][0] : isW ? '' : '?'}</i>`).reverse().join('')}<i class="bun on">🍞</i></div>`;
        const ticket = isW ? `<div class="bg-tk"><small>你是点菜员！从下到上喊出来 👇（只有你看得到）</small><ol>${o.items.map((t, j) => `<li class="${j < g.done ? 'done' : j === g.done ? 'cur' : ''}">${words ? BG_ING[t][1] : BG_ING[t][0] + ' ' + BG_ING[t][1]}</li>`).join('')}</ol></div>` : `<div class="bg-tk other"><small>点菜员</small><b>${avatar(o.w, 'sm')} ${esc(pname(o.w))}</b><small>听他喊，轮到你的材料就按</small></div>`;
        const msg = L ? `<div class="cw-last ${L.ok ? 'ok' : 'no'}">${L.ok ? (L.full ? `🍔 做好一个！` : `✓ ${esc(pname(L.by))} 放了 ${BG_ING[L.i][0]}`) : `✗ ${esc(pname(L.by))} 放错 ${BG_ING[L.i][0]}，倒掉重做　-❤️`}</div>` : `<div class="cw-last">${rNow() < g.st0 ? '准备…' : '开工！'}</div>`;
        body = `<div class="bg-top">${ticket}${stack}</div>${msg}<div class="bg-ing n${inGame ? g.have[V.you].length : 0}">${inGame ? g.have[V.you].map(t => `<button class="nohold" data-bg="${t}"><span>${BG_ING[t][0]}</span>${words ? '' : `<small>${BG_ING[t][1]}</small>`}</button>`).join('') : '<p class="hint center">这局你在旁边看</p>'}</div>`;
        bar = `<div class="wait">放错会整个倒掉。不确定就问清楚再按</div>`;
      }
      return {
        html: `<div class="smain crew co">${coHead(g, `${g.got}/${g.need} 个`)}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          coBindEnd('burger', g, K);
          $$('[data-bg]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); if (g.ph !== 'run' || rNow() < g.st0) return; const i = +b.dataset.bg; sfx.tap(); fx.vib(15); b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 140 }); if (role === 'host') bgTap(me.id, i); else bcast({ t: 'bg', id: me.id, i }); }));
          const L = g.last; if (L && fx.once(K + ':l:' + g.stage + ':' + g.try + ':' + L.k)) { if (L.ok) { L.full ? sfx.win() : sfx.ok(); } else { sfx.err(); fx.flash(); fx.shake(); if (L.by === V.you) fx.vib([60, 40, 60]); } }
          if (g.ord && g.ord.w === V.you && g.ph === 'run' && fx.once(K + ':w:' + g.stage + ':' + g.try + ':' + g.ord.n)) { sfx.pop(); fx.vib(30); }
          bgTick(g);
        },
      };
    },
  };

  // ───────── 🚕 盲人司机：司机看不到路，其他人看得到，喊左喊右 ─────────
  const TX_KIND = [['🕳️', '大坑'], ['🐄', '牛'], ['🚧', '路障']];
  const txLen = s => 22 + s * 6, txV = s => 1.5 + s * 0.22;
  function txRows(seed, stage) { // 每一排哪条线有东西（-1 = 没有）。永远留一条线可以走
    const rnd = rng32(seed), len = txLen(stage), rows = [];
    for (let r = 0; r < len; r++) {
      const row = [-1, -1, -1];
      if (r >= 3 && r % 2 === 1 && rnd() < Math.min(0.95, 0.6 + stage * 0.06)) {
        const two = rnd() < Math.min(0.7, 0.25 + stage * 0.08), a = Math.floor(rnd() * 3); row[a] = Math.floor(rnd() * 3);
        if (two) { const b = (a + 1 + Math.floor(rnd() * 2)) % 3; row[b] = Math.floor(rnd() * 3); }
      }
      rows.push(row);
    }
    return rows;
  }
  function txSetup(g) {
    const hs = coAct(g); g.driver = hs[(g.stage - 1 + (g.rot || 0)) % hs.length]; g.seed = Math.floor(Math.random() * 1e9); g.len = txLen(g.stage);
    g.navs = hs.filter(id => id !== g.driver); g.hit = null; g.st0 = rNow() + 3000;
  }
  const txSee = (g, pid) => { const i = g.navs.indexOf(pid), n = g.navs.length; return !n ? (pid === g.driver ? [0, 1, 2] : []) : i < 0 ? [] : [0, 1, 2].filter(k => k % n === i % 3 || (n > 3 && k === i % 3)); }; // 我看得到哪几种障碍
  function txHostTick(g) {
    const now = performance.now(), key = g.stage + ':' + g.try;
    if (!co.t || co.t.key !== key) { const o = co.rx, d = o ? o.d : -1.5; co.t = { key, d, lane: o ? o.l : 1, last: now, sent: 0, chk: Math.max(0, Math.floor(d) + 1), rows: txRows(g.seed, g.stage) }; } // co.rx = 半路接手当房主：从大家看到的地方接下去，不是从头开
    const t = co.t, dt = Math.min(0.2, (now - t.last) / 1000); t.last = now;
    if (g.ph !== 'run' || rNow() < g.st0) return;
    t.d += txV(g.stage) * dt;
    while (t.chk < g.len && t.d >= t.chk) { // 车开到这一排了
      const r = t.chk++, k = t.rows[r][t.lane];
      if (k >= 0) saveOne(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== key) return false; q.hit = { n: (q.hit ? q.hit.n : 0) + 1, r, k }; coHurt(st, q, q.driver); });
    }
    if (t.d >= g.len + 0.5 && !t.fin) { t.fin = true; saveSure(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== key) return false; q.okBy[q.driver] = (q.okBy[q.driver] || 0) + 1; coClear(st, q, 'taxi'); }); }
    if (now - t.sent > 200) { t.sent = now; bcast({ t: 'tx', d: +t.d.toFixed(2), l: t.lane }); co.rx = { d: t.d, l: t.lane, at: now }; }
  }
  function txTick(g) { if (role === 'host') txHostTick(g); }
  function txLane(l) { l = clamp(l, 0, 2); co.myLane = l; if (role === 'host') { if (co.t) co.t.lane = l; } else bcast({ t: 'txl', l }); }
  function txFrame(g) {
    const x = coCanvas('txCv', 360, 440); if (!x) return;
    const rx = co.rx || { d: -1.5, l: 1, at: performance.now() }, run = g.ph === 'run' && rNow() >= g.st0;
    const d = role === 'host' && co.t ? co.t.d : rx.d + (run ? txV(g.stage) * Math.min(0.6, (performance.now() - rx.at) / 1000) : 0);
    const isD = g.driver === me.id, lane = isD && co.myLane != null ? co.myLane : role === 'host' && co.t ? co.t.lane : rx.l, see = txSee(g, me.id);
    if (!co.rows || co.rowsK !== g.seed) { co.rows = txRows(g.seed, g.stage); co.rowsK = g.seed; }
    const RH = 70, carY = 372, LW = 100, X0 = 30, yOf = r => carY - (r - d) * RH;
    x.fillStyle = isD && g.navs.length ? '#0d0d12' : '#2b2f36'; x.fillRect(0, 0, 360, 440);
    x.fillStyle = isD && g.navs.length ? '#15151c' : '#3a3f48'; x.fillRect(X0, 0, 300, 440);
    x.strokeStyle = isD && g.navs.length ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.55)'; x.lineWidth = 4; x.setLineDash([26, 26]); x.lineDashOffset = -((d * RH) % 52);
    for (const lx of [X0 + LW, X0 + 2 * LW]) { x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx, 440); x.stroke(); }
    x.setLineDash([]); x.fillStyle = '#f2c14e'; x.fillRect(X0 - 5, 0, 5, 440); x.fillRect(X0 + 300, 0, 5, 440);
    const fy = yOf(g.len); if (fy > -30 && fy < 470) { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#fff' : '#111'; x.fillRect(X0 + i * 25, fy - 10, 25, 10); x.fillStyle = i % 2 ? '#111' : '#fff'; x.fillRect(X0 + i * 25, fy, 25, 10); } }
    if (!(isD && g.navs.length)) for (let r = Math.max(0, Math.floor(d) - 1); r < Math.min(g.len, d + 7); r++) { const row = co.rows[r]; for (let l = 0; l < 3; l++) if (row[l] >= 0 && see.includes(row[l]) && r >= (co.t ? 0 : 0)) { const y = yOf(r); if (y < carY + 30) coEmo(x, TX_KIND[row[l]][0], X0 + l * LW + 50, y, 46); } }
    else { x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '700 17px sans-serif'; x.textAlign = 'center'; x.fillText('你看不到路 🙈', 180, 120); x.font = '14px sans-serif'; x.fillStyle = 'rgba(255,255,255,.5)'; x.fillText('听他们喊：左！右！', 180, 148); }
    const cx = X0 + lane * LW + 50; co.cx = co.cx == null ? cx : co.cx + (cx - co.cx) * 0.35;
    const hitAge = g.hit ? fx.t(co.key + ':h:' + g.stage + ':' + g.try + ':' + g.hit.n) : 9999;
    x.save(); x.translate(co.cx, carY); if (hitAge < 500) x.rotate(Math.sin(hitAge / 30) * 0.3); coEmo(x, '🚕', 0, 0, 54); x.restore();
    if (hitAge < 700 && g.hit) { coEmo(x, '💥', co.cx, carY - 30, 50); }
    if (rNow() < g.st0 && g.ph === 'run') { x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 170, 360, 90); x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.max(1, Math.ceil((g.st0 - rNow()) / 1000))), 180, 215); }
    const mid = $('#coMid'); if (mid) mid.textContent = `${clamp(Math.round(d / g.len * 100), 0, 100)}%`;
  }
  const txSetupFn = g => txSetup(g);
  GAMES.taxi = {
    icon: '🚕', name: '盲人司机', sub: '司机看不到路，大家喊左喊右', how: '每一关轮一个人当司机。司机的画面一片黑，看不到路上的东西，只能按左、右换线。其他人看得到障碍，但每个人只看到其中几种（你看到坑，他看到牛…），所以每个人都要喊！撞到一次扣一条命（3 条），开到终点就过关。越后面车越快、障碍越多。只有 2 个人的话，另一个人看到全部。', tags: ['合作', '派对', '动作'], color: '#e0b21f', min: 2, max: 12, chips: false, full: true, fresh: 2,
    settings(V) { return `<p class="hint">司机每关换人。坐车的人记得：你看得到的，别人可能看不到。${(V.best || {}).taxi ? `最远过了第 ${V.best.taxi} 关。` : ''}</p>`; },
    start(st, ids) { const rot = Math.floor(Math.random() * 12); return coNew(ids, g => { if (g.rot == null) g.rot = rot; txSetup(g); }); },
    acts: coActs(txSetupFn),
    stop() { if (co && co.gk === 'taxi') coStop(); },
    view(st) { return st.g; },
    onMsg(m) { if (m.t === 'tx' && role !== 'host' && co && co.gk === 'taxi') co.t = null, co.rx = { d: m.d, l: m.l, at: performance.now() }; if (m.t === 'txl' && role === 'host' && co && co.t) co.t.lane = clamp(m.l | 0, 0, 2); },
    render(V) {
      const g = V.g, K = `taxi:${V.gid}`, isD = g.driver === V.you, see = txSee(g, V.you); coInit('taxi', V, 50, txTick, txFrame);
      let body, bar;
      if (g.ph !== 'run') ({ body, bar } = coEnd(V, g, 'taxi', { next: `下一关换人开车，车更快、路上东西更多`, over: '💥 车撞烂了', tip: '坐车的人：早一点喊，讲清楚「左、中、右」哪条线' }));
      else {
        body = `<div class="tx-who">${avatar(g.driver, 'sm')} <b>${esc(pname(g.driver))}</b> 开车${isD ? '（就是你！）' : ''}</div><canvas id="txCv" class="co-cv"></canvas>`;
        bar = isD ? `<div class="tx-btns"><button class="btn big nohold" id="txL">◀ 左</button><button class="btn big nohold" id="txR">右 ▶</button></div>` : `<div class="wait">${see.length ? `你看得到：${see.map(k => TX_KIND[k][0] + TX_KIND[k][1]).join('、')}${g.navs.length > 1 ? '（别的东西别人才看得到）' : ''}。喊给司机听！` : '这局你在旁边看'}</div>`;
      }
      return {
        html: `<div class="smain crew co">${coHead(g, '0%')}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          coBindEnd('taxi', g, K);
          const cur = () => (co.myLane != null ? co.myLane : co.t ? co.t.lane : co.rx ? co.rx.l : 1);
          const mv = dl => e => { e.preventDefault(); if (g.ph !== 'run') return; txLane(cur() + dl); sfx.tap(); fx.vib(12); };
          const l = $('#txL'), r = $('#txR'); if (l) l.onpointerdown = mv(-1); if (r) r.onpointerdown = mv(1);
          if (fx.once(K + ':new:' + g.stage + ':' + g.try)) { co.myLane = null; co.cx = null; co.rx = null; }
          if (g.hit && fx.once(K + ':hs:' + g.stage + ':' + g.try + ':' + g.hit.n)) { sfx.boom(); fx.shake(); fx.flash(); fx.vib([80, 40, 80]); }
        },
      };
    },
  };

  // ───────── 🚣 龙舟：只有一个人看得到石头，其他人摇手机划船 ─────────
  const BO_T = 70, boLen = s => 80 + s * 20;
  function boRocks(seed, stage) { const rnd = rng32(seed), len = boLen(stage), gap = Math.max(5.5, 10.5 - stage), out = []; for (let d = 14; d < len - 6; d += gap * (0.8 + rnd() * 0.5)) { out.push({ d, x: [-0.62, 0, 0.62][Math.floor(rnd() * 3)] + (rnd() - 0.5) * 0.2, r: 0.26 }); if (stage >= 3 && rnd() < 0.3) out.push({ d: d + 0.5, x: (rnd() - 0.5) * 1.6, r: 0.2 }); } return out; }
  function boSetup(g) {
    const hs = coAct(g); g.look = hs[(g.stage - 1 + (g.rot || 0)) % hs.length]; g.seed = Math.floor(Math.random() * 1e9); g.len = boLen(g.stage); g.tl = BO_T; g.st0 = rNow() + 3000; g.hit = null;
    const rowers = g.ids.filter(id => id !== g.look && !coGone(g, id)); g.side = {};
    if (!rowers.length) g.side[g.look] = 'B'; else if (rowers.length === 1) g.side[rowers[0]] = 'B'; else shuffle(rowers).forEach((id, i) => (g.side[id] = i % 2 ? 'R' : 'L'));
  }
  function boHostTick(g) {
    const now = performance.now(), key = g.stage + ':' + g.try;
    if (!co.b || co.b.key !== key) co.b = { key, x: (co.rx || {}).x || 0, d: (co.rx || {}).d || 0, v: 0, u: 0, inv: 0, /* co.rx = 半路接手当房主：从大家看到的地方接下去 */ L: 0, R: 0, last: now, sent: 0, rocks: boRocks(g.seed, g.stage), botAt: 0 };
    const b = co.b, dt = Math.min(0.2, (now - b.last) / 1000); b.last = now;
    if (g.ph !== 'run' || rNow() < g.st0) return;
    const cnt = s => Math.max(1, Object.values(g.side).filter(v => v === s || v === 'B').length);
    if (now - b.botAt > 380) { // 电脑：往安全的方向划
      b.botAt = now; const nx = b.rocks.find(r => r.d > b.d - 0.5 && r.d < b.d + 12 && Math.abs(r.x - b.x) < r.r + 0.34), tgt = nx ? (nx.x > 0.2 ? nx.x - 0.62 : nx.x < -0.2 ? nx.x + 0.62 : b.x >= nx.x ? 0.62 : -0.62) : clamp(b.x, -0.55, 0.55);
      for (const [id, s] of Object.entries(g.side)) if (isBot(id)) { if ((s === 'L' || s === 'B') && b.x < tgt + 0.08) b.L++; if ((s === 'R' || s === 'B') && b.x > tgt - 0.08) b.R++; }
    }
    const nL = b.L / cnt('L'), nR = b.R / cnt('R'); b.L = 0; b.R = 0;
    b.v += (nL + nR) * 0.85; b.u += (nL - nR) * 0.34; // 左边划 → 船往右
    b.v *= Math.exp(-0.85 * dt); b.u *= Math.exp(-2.4 * dt);
    if (g.stage >= 3) b.u += Math.sin(b.d / 13 + g.seed) * 0.16 * dt * Math.min(2, g.stage - 2); // 水流
    b.d += b.v * dt; b.x += b.u * dt; b.inv = Math.max(0, b.inv - dt);
    if (Math.abs(b.x) > 0.9) { b.x = clamp(b.x, -0.9, 0.9); b.u = 0; b.v *= Math.exp(-2.5 * dt); }
    if (b.inv <= 0) for (const r of b.rocks) if (Math.abs(r.d - b.d) < 0.9 && Math.abs(r.x - b.x) < r.r + 0.13) { b.inv = 1.6; b.v = 0; b.u = b.x < r.x ? -0.9 : 0.9; saveOne(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== key) return false; q.hit = { n: (q.hit ? q.hit.n : 0) + 1 }; coHurt(st, q, null); }); break; }
    if (b.d >= g.len && !b.fin) { b.fin = true; saveSure(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== key) return false; coClear(st, q, 'boat'); }); }
    else if (rNow() - g.st0 > g.tl * 1000 && !b.fin) { b.fin = true; saveSure(st => { const q = st.g; if (q.ph !== 'run' || q.stage + ':' + q.try !== key) return false; coOver(st, q, 'time'); }); }
    if (now - b.sent > 200) { b.sent = now; const p = { t: 'bp', d: +b.d.toFixed(2), x: +b.x.toFixed(3), v: +b.v.toFixed(2), u: +b.u.toFixed(2), i: b.inv > 0 ? 1 : 0 }; bcast(p); co.rx = { ...p, at: now }; }
  }
  function boStroke(s) { // 我划了一下
    const g = coS('boat'); if (!co || !g || g.ph !== 'run' || rNow() < g.st0) return;
    co.pend = co.pend || { L: 0, R: 0 }; if (co.pend[s] < 4) co.pend[s]++; co.n = (co.n || 0) + 1; co.lastS = performance.now(); co.lastSide = s; sfx.tap();
    const p = $(s === 'R' ? '#boR' : '#boL') || $('#boL'); if (p) p.animate([{ transform: 'scale(.94) rotate(' + (s === 'R' ? 8 : -8) + 'deg)' }, { transform: 'none' }], { duration: 160 });
  }
  function boTick(g) {
    if (g.ph === 'run') coShowTime(coTimeLeft(g));
    if (co.pend && (co.pend.L || co.pend.R) && performance.now() - (co.sentS || 0) > 280) { // 攒起来一起送，免得讯息太多
      co.sentS = performance.now(); const p = co.pend; co.pend = { L: 0, R: 0 };
      if (role === 'host') { if (co.b) { co.b.L += p.L; co.b.R += p.R; } } else bcast({ t: 'bo', id: me.id, l: p.L, r: p.R });
    }
    if (role === 'host') boHostTick(g);
    const sp = $('#boSpd'), rx = co.rx; if (sp && rx) sp.style.transform = `scaleX(${clamp(rx.v / 7, 0, 1)})`;
  }
  function boFrame(g) {
    const x = coCanvas('boCv', 360, 400); if (!x) return;
    const rx = co.rx || { d: 0, x: 0, v: 0, u: 0, at: performance.now(), i: 0 }, run = g.ph === 'run' && rNow() >= g.st0, age = run ? Math.min(0.5, (performance.now() - rx.at) / 1000) : 0;
    const d = rx.d + rx.v * age, bx = clamp(rx.x + rx.u * age, -0.9, 0.9), U = 26, boatY = 330, yOf = dd => boatY - (dd - d) * U, xOf = xx => 180 + xx * 150;
    if (!co.rocks || co.rocksK !== g.seed) { co.rocks = boRocks(g.seed, g.stage); co.rocksK = g.seed; }
    x.fillStyle = '#3f7d3a'; x.fillRect(0, 0, 360, 400); x.fillStyle = '#2f86c9'; x.fillRect(18, 0, 324, 400);
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { const yy = ((i * 60 + d * U) % 480) - 40, xx = 50 + ((i * 97) % 260); x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 28, yy); x.stroke(); }
    const fy = yOf(g.len); if (fy > -20) { for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#fff' : '#d2443a'; x.fillRect(18 + i * 25, fy - 8, 25, 12); } x.fillStyle = '#fff'; x.font = '900 18px sans-serif'; x.textAlign = 'center'; x.fillText('终点', 180, fy - 20); }
    for (const r of co.rocks) { const y = yOf(r.d); if (y > -30 && y < 430) coEmo(x, '🪨', xOf(r.x), y, r.r * 150 * 1.9); }
    x.save(); x.translate(xOf(bx), boatY); x.rotate(clamp(rx.u * 0.5, -0.5, 0.5)); if (rx.i && Math.floor(performance.now() / 120) % 2) x.globalAlpha = 0.4;
    x.fillStyle = '#c0392b'; x.beginPath(); x.ellipse(0, 0, 17, 46, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#f2c14e'; x.beginPath(); x.ellipse(0, 0, 9, 36, 0, 0, Math.PI * 2); x.fill(); coEmo(x, '🐲', 0, -44, 26); x.restore();
    if (rNow() < g.st0 && g.ph === 'run') { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, 150, 360, 90); x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.max(1, Math.ceil((g.st0 - rNow()) / 1000))), 180, 195); }
    const mid = $('#coMid'); if (mid) mid.textContent = `${clamp(Math.round(d / g.len * 100), 0, 100)}%`;
  }
  const boSetupFn = g => boSetup(g);
  GAMES.boat = {
    icon: '🚣', name: '龙舟', sub: '摇手机划船，只有舵手看得到石头', how: '每一关轮一个人当舵手，只有舵手看得到河和石头。其他人分左边、右边，摇手机（或者狂按）就是划一下。左边划，船会往右；右边划，船会往左；两边一起划才直直冲。舵手要喊：「左边划！右边停！一起划！」撞石头扣一条命（3 条），70 秒内划到终点就过关。越后面石头越多、河越长，第 3 关开始有水流。', tags: ['合作', '派对', '动作'], color: '#2f86c9', min: 2, max: 12, chips: false, full: true, fresh: 2,
    settings(V) { return `<p class="hint">iPhone 第一次要按一下「打开摇一摇」。摇不到也可以直接按大按钮。${(V.best || {}).boat ? `最远过了第 ${V.best.boat} 关。` : ''}</p>`; },
    start(st, ids) { const rot = Math.floor(Math.random() * 12); return coNew(ids, g => { if (g.rot == null) g.rot = rot; boSetup(g); }); },
    acts: coActs(boSetupFn),
    stop() { if (co && co.gk === 'boat') coStop(); },
    view(st) { return st.g; },
    onMsg(m) { if (m.t === 'bp' && role !== 'host' && co && co.gk === 'boat') co.b = null, co.rx = { ...m, at: performance.now() }; if (m.t === 'bo' && role === 'host' && co && co.b) { co.b.L += clamp(m.l | 0, 0, 4); co.b.R += clamp(m.r | 0, 0, 4); } },
    render(V) {
      const g = V.g, K = `boat:${V.gid}`, isL = g.look === V.you, side = g.side[V.you]; coInit('boat', V, 50, boTick, boFrame);
      let body, bar;
      if (g.ph !== 'run') ({ body, bar } = coEnd(V, g, 'boat', { next: `下一关换人当舵手，河更长、石头更多${g.stage + 1 === 3 ? '，还有水流会把船推歪' : ''}`, over: '💥 船撞沉了', tip: '舵手记得：要船往右，就叫左边划' }));
      else {
        const who = `<div class="tx-who">${avatar(g.look, 'sm')} <b>${esc(pname(g.look))}</b> 是舵手${isL ? '（就是你！只有你看得到）' : '，听他喊'}</div>`;
        const pads = side === 'B' ? `<div class="bo-pads two"><button class="bo-pad nohold" id="boL">🚣<b>左桨</b><small>船往右 ➡</small></button><button class="bo-pad nohold" id="boR">🚣<b>右桨</b><small>⬅ 船往左</small></button></div>` : side ? `<div class="bo-pads"><button class="bo-pad nohold ${side}" id="${side === 'R' ? 'boR' : 'boL'}">🚣<b>你在${side === 'L' ? '左边' : '右边'}</b><small>摇手机或者狂按 = 划</small></button></div>` : '';
        body = `${who}${isL ? `<canvas id="boCv" class="co-cv bo"></canvas><div class="cw-last">${side ? '' : '喊：左边划（船往右）／右边划（船往左）／一起划'}</div>` : `<div class="bo-blind"><span>🌊</span><b>你看不到河</b><small>${side === 'L' ? '舵手喊「左边划」就是叫你' : side === 'R' ? '舵手喊「右边划」就是叫你' : ''}</small><div class="bo-spd"><i id="boSpd"></i></div><small>船速</small></div>`}${pads}`;
        bar = `<div class="wait">${(side === 'L' || side === 'R' ? moBtn('打开摇一摇') : '') || (side && side !== 'B' ? '摇一下 = 划一下' : isL && !side ? '你不用划，专心看路' : '')}</div>`;
      }
      return {
        html: `<div class="smain crew co">${coHead(g, '0%')}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          coBindEnd('boat', g, K);
          const l = $('#boL'), r = $('#boR'); if (l) l.onpointerdown = e => { e.preventDefault(); boStroke('L'); }; if (r) r.onpointerdown = e => { e.preventDefault(); boStroke('R'); };
          mot.onShake = side === 'L' || side === 'R' ? () => boStroke(side) : null;
          if (fx.once(K + ':new:' + g.stage + ':' + g.try)) { co.rx = null; co.pend = { L: 0, R: 0 }; }
          if (g.hit && fx.once(K + ':hs:' + g.stage + ':' + g.try + ':' + g.hit.n)) { sfx.boom(); fx.shake(); fx.flash(); fx.vib([80, 40, 80]); }
        },
      };
    },
  };

  // ───────── 🎱 一起滚球：有人管左右、有人管上下，一起把球滚进洞 ─────────
  const TI_MAPS = [
    ['S........', '.........', '..###....', '.........', '....o....', '.........', '....###..', '.........', '..o......', '.........', '........G'],
    ['S...#....', '....#....', '....#..o.', '.........', '.####....', '.....o...', '....####.', '.........', '.o..#....', '....#....', '....#...G'],
    ['S..#.....', '...#.o...', '...#.....', '...#..##.', '.........', '.o.###...', '.........', '###...#o.', '......#..', '.o....#..', '......#.G'],
    ['S........', '#######..', '.......o.', '..o......', '..#######', '.........', '.o.....o.', '#######..', '.........', '.o...o...', 'G........'],
    ['S.#...#..', '..#.o.#..', '..#...#..', '......#..', '.o#......', '..#..o#..', '..#...#.o', '......#..', '.o#...#..', '..#.o....', '..#...#.G'],
    ['S..o...o.', '.....o...', '.o.......', '...o..o..', '.o...o...', '...o...o.', '.o...o...', '...o...o.', '.o...o...', '...o.....', '.....o..G'],
  ];
  const TI_W = 9, TI_H = 11, TI_R = 0.3, tiMap = s => TI_MAPS[(s - 1) % TI_MAPS.length], tiT = s => Math.max(35, 75 - Math.floor((s - 1) / TI_MAPS.length) * 15);
  const tiFind = (m, ch) => { for (let y = 0; y < TI_H; y++) { const x = m[y].indexOf(ch); if (x >= 0) return { x: x + 0.5, y: y + 0.5 }; } return { x: 0.5, y: 0.5 }; };
  function tiSetup(g) { g.axis = {}; const hs = shuffle(coAct(g)); if (hs.length === 1) g.axis[hs[0]] = 'xy'; else hs.forEach((id, i) => (g.axis[id] = i % 2 ? 'y' : 'x')); g.tl = tiT(g.stage); g.st0 = rNow() + 3000; g.fall = null; }
  function tiHostTick(g) {
    const now = performance.now(), key = g.stage + ':' + g.try, m = tiMap(g.stage);
    if (!co.q || co.q.key !== key) { const s = co.rx || tiFind(m, 'S'); co.q = { key, x: s.x, y: s.y, vx: 0, vy: 0, last: now, sent: 0, in: {}, dead: s.k ? 1.1 : 0 }; } // co.rx = 半路接手当房主：球从大家看到的地方接下去
    const q = co.q, dt = Math.min(0.05, (now - q.last) / 1000); q.last = now;
    if (g.ph !== 'run' || rNow() < g.st0) return;
    if (co.myV) q.in[me.id] = { ...co.myV, at: now };
    let ax = 0, ay = 0, nx = 0, ny = 0;
    for (const [id, a] of Object.entries(g.axis)) { const i = q.in[id]; const v = i && now - i.at < 1500 ? i : { x: 0, y: 0 }; if (a !== 'y') { ax += v.x; nx++; } if (a !== 'x') { ay += v.y; ny++; } }
    ax = nx ? ax / nx : 0; ay = ny ? ay / ny : 0;
    if (q.dead > 0) { q.dead -= dt; if (q.dead <= 0) { const s = tiFind(m, 'S'); Object.assign(q, { x: s.x, y: s.y, vx: 0, vy: 0 }); } }
    else {
      q.vx += ax * 9 * dt; q.vy += ay * 9 * dt; const f = Math.exp(-1.5 * dt); q.vx *= f; q.vy *= f; const sp = Math.hypot(q.vx, q.vy); if (sp > 5.5) { q.vx *= 5.5 / sp; q.vy *= 5.5 / sp; }
      const wall = (x, y) => { for (let cy = Math.floor(y - TI_R); cy <= Math.floor(y + TI_R); cy++) for (let cx = Math.floor(x - TI_R); cx <= Math.floor(x + TI_R); cx++) if (cx < 0 || cy < 0 || cx >= TI_W || cy >= TI_H || m[cy][cx] === '#') return true; return false; };
      const x2 = q.x + q.vx * dt; if (wall(x2, q.y)) q.vx *= -0.35; else q.x = x2;
      const y2 = q.y + q.vy * dt; if (wall(q.x, y2)) q.vy *= -0.35; else q.y = y2;
      const cx = Math.floor(q.x), cy = Math.floor(q.y), c = m[cy][cx], dc = Math.hypot(q.x - cx - 0.5, q.y - cy - 0.5);
      if (c === 'o' && dc < 0.36) { q.dead = 1.1; q.vx = q.vy = 0; q.x = cx + 0.5; q.y = cy + 0.5; saveOne(st => { const s = st.g; if (s.ph !== 'run' || s.stage + ':' + s.try !== key) return false; s.fall = { n: (s.fall ? s.fall.n : 0) + 1 }; coHurt(st, s, null); }); }
      else if (c === 'G' && dc < 0.4 && !q.fin) { q.fin = true; saveSure(st => { const s = st.g; if (s.ph !== 'run' || s.stage + ':' + s.try !== key) return false; coClear(st, s, 'tilt'); }); }
    }
    if (rNow() - g.st0 > g.tl * 1000 && !q.fin) { q.fin = true; saveSure(st => { const s = st.g; if (s.ph !== 'run' || s.stage + ':' + s.try !== key) return false; coOver(st, s, 'time'); }); }
    if (now - q.sent > 110) { q.sent = now; const p = { t: 'tb', x: +q.x.toFixed(3), y: +q.y.toFixed(3), vx: +q.vx.toFixed(2), vy: +q.vy.toFixed(2), k: q.dead > 0 ? 1 : 0, ax: +ax.toFixed(2), ay: +ay.toFixed(2) }; bcast(p); co.rx = { ...p, at: now }; }
  }
  function tiTick(g) {
    if (g.ph === 'run') coShowTime(coTimeLeft(g));
    const a = g.axis[me.id]; if (a) { // 我的方向：手指按着的时候听手指，不然听手机斜的角度
      const pad = co.pad, v = pad ? { x: pad.x, y: pad.y } : mot.has ? { x: mot.gx, y: mot.gy } : { x: 0, y: 0 };
      if (Math.abs(v.x) < 0.12) v.x = 0; if (Math.abs(v.y) < 0.12) v.y = 0;
      if (a === 'x') v.y = 0; if (a === 'y') v.x = 0; co.myV = v;
      const now = performance.now(), ls = co.lastV || { x: 9, y: 9, at: 0 };
      if (role !== 'host' && (Math.abs(ls.x - v.x) + Math.abs(ls.y - v.y) > 0.06 || now - ls.at > 600) && now - ls.at > 120) { co.lastV = { ...v, at: now }; bcast({ t: 'ti', id: me.id, x: +v.x.toFixed(2), y: +v.y.toFixed(2) }); }
      const k = $('#tiKnob'); if (k) k.style.transform = `translate(${v.x * 42}px,${v.y * 42}px)`;
    }
    if (role === 'host') tiHostTick(g);
  }
  function tiFrame(g) {
    const x = coCanvas('tiCv', 360, 440); if (!x) return; const m = tiMap(g.stage), C = 40;
    x.fillStyle = '#c99a5b'; x.fillRect(0, 0, 360, 440); x.strokeStyle = 'rgba(0,0,0,.06)'; x.lineWidth = 1;
    for (let i = 1; i < TI_W; i++) { x.beginPath(); x.moveTo(i * C, 0); x.lineTo(i * C, 440); x.stroke(); } for (let i = 1; i < TI_H; i++) { x.beginPath(); x.moveTo(0, i * C); x.lineTo(360, i * C); x.stroke(); }
    for (let cy = 0; cy < TI_H; cy++) for (let cx = 0; cx < TI_W; cx++) { const c = m[cy][cx], px = cx * C, py = cy * C;
      if (c === '#') { x.fillStyle = '#5a3a1c'; x.fillRect(px, py, C, C); x.fillStyle = '#7a5230'; x.fillRect(px + 2, py + 2, C - 4, C - 8); }
      else if (c === 'o') { x.fillStyle = '#1a120a'; x.beginPath(); x.arc(px + 20, py + 20, 15, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(px + 20, py + 22, 11, 0, 7); x.fill(); }
      else if (c === 'G') { x.fillStyle = '#1f8f55'; x.beginPath(); x.arc(px + 20, py + 20, 17, 0, 7); x.fill(); coEmo(x, '🏁', px + 20, py + 20, 22); }
      else if (c === 'S') { x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(px + 20, py + 20, 14, 0, 7); x.stroke(); } }
    const s0 = tiFind(m, 'S'), rx = co.rx || { x: s0.x, y: s0.y, vx: 0, vy: 0, k: 0, ax: 0, ay: 0, at: performance.now() }, age = Math.min(0.25, (performance.now() - rx.at) / 1000);
    const tx = role === 'host' && co.q ? co.q.x : rx.x + rx.vx * age, ty = role === 'host' && co.q ? co.q.y : rx.y + rx.vy * age;
    if (!co.ball) co.ball = { x: tx, y: ty }; co.ball.x += (tx - co.ball.x) * 0.4; co.ball.y += (ty - co.ball.y) * 0.4;
    const bx = co.ball.x * C, by = co.ball.y * C, rr = rx.k ? 6 : TI_R * C;
    x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.arc(bx + 3, by + 4, rr, 0, 7); x.fill();
    const gr = x.createRadialGradient(bx - 4, by - 5, 2, bx, by, rr); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#c9d2dc'); x.fillStyle = gr; x.beginPath(); x.arc(bx, by, rr, 0, 7); x.fill();
    if (Math.abs(rx.ax) + Math.abs(rx.ay) > 0.1 && !rx.k) { x.strokeStyle = '#d2443a'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + rx.ax * 34, by + rx.ay * 34); x.stroke(); }
    if (rNow() < g.st0 && g.ph === 'run') { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, 170, 360, 90); x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.max(1, Math.ceil((g.st0 - rNow()) / 1000))), 180, 215); }
  }
  const tiSetupFn = g => tiSetup(g);
  GAMES.tilt = {
    icon: '🎱', name: '一起滚球', sub: '有人管左右，有人管上下', how: '大家看同一块木板，要把球滚进绿色的终点，不能掉进黑洞（掉一次扣一条命，3 条）。但是每个人只管一个方向：有人只能左右，有人只能上下。同一个方向有两个人的话，取中间（一个往左一个往右 = 不动）。把手机斜向哪边，球就往哪边滚；也可以用手指拖画面下面的圆钮。时间内滚到终点就过关，一共 6 张地图，越后面洞越多。', tags: ['合作', '派对', '动作'], color: '#b9793a', min: 2, max: 12, chips: false, full: true, fresh: 2,
    settings(V) { return `<p class="hint">iPhone 第一次要按一下「打开倾斜」。不想斜手机可以用手指拖圆钮。${(V.best || {}).tilt ? `最远过了第 ${V.best.tilt} 关。` : ''}</p>`; },
    start(st, ids) { return coNew(ids, tiSetupFn); },
    acts: coActs(tiSetupFn),
    stop() { if (co && co.gk === 'tilt') coStop(); },
    view(st) { return st.g; },
    onMsg(m) { if (m.t === 'tb' && role !== 'host' && co && co.gk === 'tilt') co.q = null, co.rx = { ...m, at: performance.now() }; if (m.t === 'ti' && role === 'host' && co && co.q) co.q.in[m.id] = { x: clamp(+m.x || 0, -1, 1), y: clamp(+m.y || 0, -1, 1), at: performance.now() }; },
    render(V) {
      const g = V.g, K = `tilt:${V.gid}`, a = g.axis[V.you]; coInit('tilt', V, 33, tiTick, tiFrame);
      let body, bar;
      if (g.ph !== 'run') ({ body, bar } = coEnd(V, g, 'tilt', { next: `下一张地图更难，方向会重新分`, over: '🕳️ 球掉光了', tip: '一个人指挥，其他人听口令慢慢斜' }));
      else {
        const xs = Object.entries(g.axis).filter(([, v]) => v !== 'y').map(([id]) => esc(pname(id))), ys = Object.entries(g.axis).filter(([, v]) => v !== 'x').map(([id]) => esc(pname(id)));
        body = `<canvas id="tiCv" class="co-cv ti"></canvas><div class="ti-ctl"><div class="ti-who"><span>↔ 左右：<b>${xs.join('、')}</b></span><span>↕ 上下：<b>${ys.join('、')}</b></span></div>${a ? `<div class="ti-pad nohold ${a}" id="tiPad"><i id="tiKnob"></i><small>${a === 'x' ? '你管 ← 左右 →' : a === 'y' ? '你管 ↑ 上下 ↓' : '你管全部方向'}</small></div>` : '<p class="hint center">这局你在旁边看</p>'}</div>`;
        bar = `<div class="wait">${moBtn('打开倾斜') || (a ? '斜手机，或者拖圆钮' + (mot.has ? '　<button class="pill" id="tiCal">把现在的角度当作平</button>' : '') : '')}</div>`;
      }
      return {
        html: `<div class="smain crew co">${coHead(g, '')}${body}</div><div class="bar">${bar}</div>`,
        bind() {
          coBindEnd('tilt', g, K);
          on('tiCal', () => { mot.b0 = null; fx.toast('好，现在这个角度就是平的'); });
          const pad = $('#tiPad');
          if (pad) { const set = e => { const r = pad.getBoundingClientRect(); co.pad = { x: clamp((e.clientX - r.left - r.width / 2) / 46, -1, 1), y: clamp((e.clientY - r.top - r.height / 2) / 46, -1, 1) }; };
            pad.onpointerdown = e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch {} set(e); }; pad.onpointermove = e => { if (co.pad) set(e); }; pad.onpointerup = pad.onpointercancel = () => { co.pad = null; }; }
          if (fx.once(K + ':new:' + g.stage + ':' + g.try)) { co.rx = null; co.ball = null; co.pad = null; }
          if (g.fall && fx.once(K + ':fs:' + g.stage + ':' + g.try + ':' + g.fall.n)) { sfx.err(); fx.shake(); fx.vib([60, 40, 60]); }
        },
      };
    },
  };

  // ═══ MAIN ═══
  if (!chxKey[me.ch]) { me.ch = chxOf(me.ch).k; store.set('pg.ch', me.ch); } // 存着的人物已经拿掉、也没写在 CHX_OLD：换一个
  // ═════════ 画面总管 ═════════
  const on = (id, fn) => { const el = $('#' + id); if (el) el.onclick = fn; };
  function peekHook() { const G = S && GAMES[S.game]; if (G && G.onPeek) G.onPeek(); }
  let pendingRender = false, spinning = false, lastHTML = '', lastScr = '', lastOv = '', rdyFired = 0;
  function invalidate() { lastHTML = ''; lastOv = ''; lobT = null; }
  // 大厅只换有变的地方：以前有人进来 / 断线 / 按一下，整个大厅（八十几个游戏）重来，手指刚好按着的那格会换掉 = 白按、闪一下。
  // 拿「上次的样子」和「新的样子」对，不看画面上自己加的记号（搜索藏起来的、开麦的）；对不上就老实整块换。
  let lobT = null;
  const htmlT = h => { const t = document.createElement('template'); t.innerHTML = h; return t.content; };
  const nkey = n => (n.nodeType === 1 ? n.id || n.dataset.game || n.dataset.pp || n.dataset.cat || '' : '');
  function domPatch(live, was, now) {
    const L = [...live.childNodes], W = [...was.childNodes], N = [...now.childNodes]; if (L.length !== W.length) { live.replaceChildren(...N.map(n => n.cloneNode(true))); return; }
    const byKey = new Map(), plain = [], used = new Set(); W.forEach((w, i) => { const k = nkey(w); if (k && !byKey.has(k)) byKey.set(k, i); else plain.push(i); });
    const out = N.map(n => {
      const k = nkey(n); let i = -1; if (k) { if (byKey.has(k)) i = byKey.get(k); } else { const j = plain.findIndex(q => W[q].nodeName === n.nodeName); if (j >= 0) i = plain.splice(j, 1)[0]; }
      if (i < 0 || used.has(i) || W[i].nodeName !== n.nodeName) return n.cloneNode(true);
      used.add(i); const l = L[i], w = W[i]; if (w.isEqualNode(n)) return l;
      if (n.nodeType !== 1) { l.data = n.data; return l; }
      for (const a of [...w.attributes]) if (!n.hasAttribute(a.name)) l.removeAttribute(a.name);
      for (const a of [...n.attributes]) if (w.getAttribute(a.name) !== a.value) { l.setAttribute(a.name, a.value); if (a.name === 'value' && l !== document.activeElement) l.value = a.value; }
      domPatch(l, w, n); return l;
    });
    L.forEach((l, i) => { if (!used.has(i)) l.remove(); });
    let at = live.firstChild; for (const o of out) { if (o === at) at = at.nextSibling; else live.insertBefore(o, at); }
  }
  function stopAllGames() { for (const g of Object.values(GAMES)) if (g.stop) { try { g.stop(); } catch {} } fx.reset(); invalidate(); }
  const EMOJIS = ['😂', '🔥', '💀', '👏', '🤡', '😭', '🧧', '🫵'];
  const CATS = ['⭐ 精选', '合作', '🕘 最近', '全部', '对战', '小游戏', '派对', '牌局', '猜词', '心机', '博弈', '动作', '运气'];
  // 默认的精选（超级管理可以改）
  const gmNew = k => !!(GAMES[k] && GAMES[k].born && Date.now() - Date.parse(GAMES[k].born) < 14 * 864e5); // 新游戏：写 born: '2026-12-28'（上线那天），两个星期里有「新」，还没排过位置的会在最上面
  const FEAT_DEFAULT = ['crew', 'pair', 'burger', 'taxi', 'boat', 'tilt', 'defuse', 'chain', 'kill', 'fart', 'spy', 'draw', 'redlight', 'boss', 'balloon', 'chairs', 'wyr', 'wolf', 'imp', 'street', 'swing', 'sprint', 'ndg'];
  const DEF_CAT = () => (window.__jkTest || OFF ? '全部' : '⭐ 精选'); // 离线：游戏不多，直接看全部 // 自动测试的时候直接看全部
  const HERO = { escape: '旗舰 · 烧脑合作' }; // 大厅里占一整行的大卡（排在精选最前面）
  const featList = raw => { if (admin.order) return aeFeat(raw); const base = (admin.feat || FEAT_DEFAULT).filter(k => !HERO[k]), nw = Object.keys(GAMES).filter(k => GAMES[k].fresh === 3 && !base.includes(k) && !HERO[k]); return [...Object.keys(HERO), ...base.slice(0, 1), ...nw, ...base.slice(1)].filter(k => GAMES[k] && (raw || !admin.hidden.includes(k))); }; // 这一版新加的游戏先放在精选前面
  if (!OFF && !S) { const r = store.get('pg.aeCfg', null); if (Array.isArray(r) && !admin.order) try { aeCfgIn(r); } catch (e) { console.warn('aeCfg', e); } } // 一打开就用上次的排版，网络回来再换新的（不会先看到默认的顺序再跳）。要放在 HERO 后面
  const TAG_MORE = { 对战: 'hao pong cam shoot snake brawl hook street bball sumo tetris slope swing flap tug kill gomoku c4 rps slap big2', 小游戏: 'hoop dunk mini mole flap slope tetris rps numbomb memory slap', 博弈: 'liar ndg banluck hoo numbomb kill wolf avalon' };
  const gtags = k => [...GAMES[k].tags, ...Object.keys(TAG_MORE).filter(t => TAG_MORE[t].split(' ').includes(k))];
  const gameShown = (k, cat, V) => (cat === '全部' ? true : cat === '⭐ 精选' ? false : cat === '🕘 最近' ? (V.recent || []).includes(k) : gtags(k).includes(cat));
  function gameFilter() { // 搜索：不管在哪个分类，全部游戏一起找
    const gs = $('#gSearch'); if (!gs) return; ui.q = gs.value.trim(); const q = ui.q.toLowerCase(), num = /^\d+$/.test(q) ? +q : null, cat = ui.cat || DEF_CAT(); let shown = 0;
    $$('#allTiles .gt').forEach(t => { const ok = q ? (num != null ? num >= +t.dataset.min && num <= +t.dataset.max : q.split(/\s+/).every(w => t.dataset.s.includes(w))) : t.dataset.show === '1'; t.classList.toggle('hide', !ok); if (ok) shown++; });
    const nn = $('.gnone'); if (nn) { nn.classList.toggle('hide', shown > 0); nn.textContent = q ? '找不到，换个字试试' : cat === '🕘 最近' ? '还没有玩过，玩了就会出现在这里' : '这里还没有游戏'; }
    const c = $('#gClear'); if (c) c.classList.toggle('hide', !q);
  }

  function inviteHTML(V) {
    const link = location.origin + location.pathname + (V.code === 'HALL' ? '' : '?room=' + V.code), hall = V.code === 'HALL';
    return `<div class="sheetbg" id="ivBg"><div class="sheet" id="ivBox">
      <div class="sh-h"><b>叫朋友来</b><button class="ib" id="ivX" aria-label="关掉">×</button></div>
      ${hall ? `<p class="hint">朋友打开链接，进大厅就看到你们。</p>` : `<div class="iv-code"><small>房间码</small><b>${esc(V.code)}</b></div>`}
      ${hall || OFF ? '' : `<div class="mn-c iv-pub">${pubHTML('ivPub')}</div>`}
      <button class="btn gold" id="copy">复制链接</button>
      <a class="btn wa" href="https://wa.me/?text=${encodeURIComponent((hall ? '来玩朋友局，进大厅就看到我们：' : '来玩朋友局，点进来：') + link)}" target="_blank" rel="noopener">发 WhatsApp</a>
      ${hall ? `<button class="btn" id="privRoom">开一个只有我们的私人房间</button>` : ''}${hall || OFF ? '' : clListH()}
    </div></div>`;
  }
  // 换人物：大厅、游戏里都可以；按「就是你了」整个房间马上看到。大厅 / 游戏换了画面就自己关
  function charOpen() { const wh = () => S && (S.phase === 'play' ? S.game : S.phase), at = wh(); COV.tag = 1; try { chxPick({ cur: me.id, cw: me.cv, taken: P().filter(p => p.id !== me.id).map(p => ({ id: p.id, n: p.name, c: pcolor(p.id) })), alive: () => !!S && wh() === at, ok: (k, v) => { lobby.setChar(k, v); render('ov'); } }); } finally { COV.tag = 0; } gfxWake(); }

  const cupRank = V => { const c = V.cup; return V.players.map(p => [p.id, c.score[p.id] || 0]).sort((a, b) => b[1] - a[1]); };
  function cupBar(V, inGame) { // 对决模式：上面一条总分；一场打完弹出名次；全部打完出冠军
    const c = V.cup; if (!c) return ''; const isHost = role === 'host', n = c.games.length, sc = cupRank(V), top = sc[0] ? sc[0][1] : 0;
    const row = (lim, big) => sc.filter(x => x[1] > 0 || !isBot(x[0])).slice(0, lim).map(([id, v], i) => `<div class="cup-r ${i === 0 && v ? 'lead' : ''}"><i>${(k => (v && k < 3 ? ['🥇', '🥈', '🥉'][k] : k + 1))(sc.findIndex(x => x[1] === v))}</i>${avatar(id, big ? '' : 'sm')}<span>${esc(pname(id))}</span>${c.last && c.last[id] ? `<em>+${c.last[id]}</em>` : ''}<b>${v}</b></div>`).join('');
    if (c.done) { const champs = sc.filter(x => x[1] === top && top > 0).map(x => esc(pname(x[0]))).join('、'); return `<div class="sheetbg still" id="cupBg"><div class="sheet still cup-sheet"><div class="cup-h"><span>🏆</span><b>${champs || '没有人'} 是今晚最厉害的！</b><small>${n} 场对决打完了</small></div><div class="cup-list">${row(12, true)}</div>${isHost ? `<div class="row2"><button class="btn gold big" id="cupAgain">再来一轮</button><button class="btn big" id="cupClose">关掉</button></div>` : '<p class="hint center">等房主</p>'}</div></div>`; }
    if (inGame && c.fin) { const G2 = GAMES[c.games[c.i + 1]]; return `<div class="sheetbg still cup-over"><div class="sheet still cup-sheet"><div class="cup-h"><b>第 ${c.i + 1}/${n} 场打完</b><small>${GAMES[V.game].icon} ${GAMES[V.game].name}</small></div><div class="cup-list">${row(8, true)}</div>${isHost ? `<button class="btn gold big" id="cupNext">${c.i + 1 >= n ? '看谁是冠军 🏆' : `下一场 ▶${G2 ? '　' + G2.icon + ' ' + G2.name : ''}`}</button>` : `<p class="hint center">等房主按下一场</p>`}</div></div>`; }
    if (inGame) return `<div class="cup-chip">🏆 对决 ${c.i + 1}/${n}${sc[0] && top ? `　领先：${esc(pname(sc[0][0]))} ${top}` : ''}</div>`;
    return `<div class="mbar cupbar"><b>🏆 对决进行中 ${Math.min(n, c.i + 1)}/${n}</b>${sc.filter(x => x[1] > 0).slice(0, 6).map(([id, v]) => `<span class="${v === top ? 'lead' : ''}">${esc(pname(id))} <i>${v}</i></span>`).join('')}${isHost ? `<button class="pill gold" id="cupNext">继续下一场 ▶</button><button class="pill" id="cupClose">结束对决</button>` : ''}</div>`;
  }
  function cupSheetHTML(V) { const on2 = V.players.filter(p => p.online).length, ok = CUP_POOL.filter(k => GAMES[k] && !admin.hidden.includes(k) && on2 >= GAMES[k].min).length;
    return `<div class="sheetbg" id="cpBg"><div class="sheet cup-sheet" id="cpBox"><div class="sh-h"><b>🏆 对决模式</b><button class="ib" id="cpX" aria-label="关掉">×</button></div><p class="gs-how">随机抽几个小游戏连着玩。每一场：第一名 <b>5 分</b>、第二名 <b>3 分</b>、第三名 <b>2 分</b>、其他有上榜的 1 分。全部打完，总分最高的就是今晚最厉害的。</p><label>要打几场？</label><div class="seg">${[5, 7, 10].map(k => `<button class="${(ui.cupN || 5) === k ? 'on' : ''}" data-cupn="${k}">${k} 场</button>`).join('')}</div><p class="hint">现在 ${on2} 个人在线，有 ${ok} 个游戏可以抽。抽到什么开始了才知道。</p><div class="gs-go"><button class="btn gold big" id="cupGo" ${on2 < 2 ? 'disabled' : ''}>${on2 < 2 ? '至少要 2 个人' : '开始对决'}</button></div></div></div>`; }
  function matchBar(V) { // 比分模式的比分条
    const m = V.match; if (!m || m.game !== V.game) return '';
    const ids = V.players.map(p => p.id), sc = ids.map(id => [id, m.score[id] || 0]).sort((a, b) => b[1] - a[1]), top = sc[0] && sc[0][1];
    const lead = sc.filter(x => x[1] === top && top > 0);
    return `<div class="mbar ${m.done ? 'done' : ''}"><b>${m.done ? `🏆 ${lead.map(x => esc(pname(x[0]))).join('、')} 赢了比分赛！` : m.n && m.n < 99 && m.round > m.n ? '🏁 比分赛 加赛' : `🏁 比分赛 第 ${Math.max(1, m.round)}${m.n && m.n < 99 ? '/' + m.n : ''} 局`}</b>${sc.filter(x => x[1] > 0 || !isBot(x[0])).slice(0, 8).map(([id, v]) => `<span class="${v === top && top ? 'lead' : ''} ${(m.last || []).includes(id) && !m.done ? 'new' : ''}">${esc(pname(id))} <i>${v}</i></span>`).join('')}</div>`;
  }

  // 规则一句一行（照句号切；太短的规则就不切）
  // 不可以用 (?<=…)：iOS 16.4 以前的 Safari 看不懂，整份程式都不跑，app 开不了
  const howHTML = how => { const s = (String(how || '').match(/[^。！？]*[。！？]?/g) || []).map(x => x.trim()).filter(Boolean); return s.length < 3 || /<\w/.test(how) ? `<p>${how}</p>` : `<ul class="howl">${s.map(x => `<li>${x.replace(/。$/, '')}</li>`).join('')}</ul>`; };
  const rdyNeed = V => V.players.filter(p => !isBot(p.id) && isNear(p.id)).map(p => p.id); // 要按「准备好」的人：在线的真人
  const rdyAll = V => rdyNeed(V).every(id => (V.rdy.ok || {})[id]);
  const rdyLess = V => Math.max(0, GAMES[V.game].min - V.players.filter(p => isOn(p.id)).length); // 还差几个在线的人
  function hostReqHTML() { // 抢房主的提示
    const n = S && S.hostNo, no = hnAge(n); if (n && n.id === me.id && no < 8000 && fx.once('hn' + n.at)) { fx.toast('房主说不给 😅'); sfx.err(); }
    const r = S && S.hostReq, age = r ? hrAge(r) : 0; if (!r || age > 15000) return '';
    const left = `<b class="hrLeft">${Math.max(0, Math.ceil((10000 - age) / 1000))}</b>`;
    if (role === 'host') return `<div class="hreq host"><div>👑 <b>${esc(pname(r.id))}</b> 想当房主</div><small>${left} 秒内不回就自动给他</small><div class="hrb"><button class="btn gold" id="hrYes">给他</button><button class="btn" id="hrNo">不给</button></div></div>`;
    if (r.id === me.id) return `<div class="hreq"><div>👑 等房主回答…</div><small>${left} 秒后没回就是你</small></div>`;
    return '';
  }
  function spinAnim(target) {
    if ((ui.cat || DEF_CAT()) !== '⭐ 精选' || ui.q || !ui.pkOn) { ui.cat = '⭐ 精选'; ui.q = ''; ui.pkOn = true; ui.gs = null; render(true); }
    const tiles = $$('#allTiles .gt:not(.hide)');
    const keys = tiles.map(c => c.dataset.game), end = keys.indexOf(target);
    if (end < 0) return;
    spinning = true; const c0 = code, gone = () => !S || code !== c0, off = () => gone() || S.phase !== 'lobby'; // 转到一半离开房间：不可以再画房间（首页会变成「载入中…」）；转到一半开始了：马上停，去玩
    const N = 16, L = keys.length, at = j => (((end - N + j) % L) + L) % L; // 只转 16 格，最后停在选中的那个
    let j = 0;
    const step = () => {
      if (off()) { spinning = false; if (!gone()) { ui.pkOn = false; render(true); } return; }
      tiles.forEach(c => c.classList.remove('pk'));
      const t = tiles[at(j)]; t.classList.add('pk'); sfx.tick();
      if (j === 0 && t.scrollIntoView) tiles[end].scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (j >= N) { sfx.win(); spinning = false; setTimeout(() => { if (gone()) return; ui.pkOn = false; if (!off()) ui.gs = target; render(true); }, 600); return; }
      j++;
      setTimeout(step, 60 + j * 10);
    };
    step();
  }

  // 手机键盘：跟着「看得到的高度」走（iPhone 键盘出来不会自己缩画面）
  const vv = window.visualViewport;
  const kbFit = () => {
    if (!vv) return;
    const r = document.documentElement, ae = document.activeElement, typingNow = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA');
    const open = typingNow && vv.height < window.innerHeight - 80;
    r.style.setProperty('--vvh', (open ? Math.round(vv.height) : window.innerHeight) + 'px');
    r.style.setProperty('--vvt', (open ? Math.round(vv.offsetTop) : 0) + 'px');
    r.classList.toggle('kb', !!open);
    if (open && ae.scrollIntoView) setTimeout(() => ae.scrollIntoView({ block: 'nearest' }), 30);
  };
  if (vv) { vv.addEventListener('resize', kbFit); vv.addEventListener('scroll', kbFit); }
  document.addEventListener('focusin', () => { setTimeout(kbFit, 50); setTimeout(kbFit, 350); });
  document.addEventListener('focusout', () => setTimeout(kbFit, 120));
  new MutationObserver(() => { const b = document.getElementById('nl-badge-frame'); if (b) b.remove(); }).observe(document.body, { childList: true });
  let typingWait = false;
  document.addEventListener('focusout', () => setTimeout(() => { if (typingWait) render(); }, 60));
  // 👆 房间和游戏里：手指按着一个按钮，刚好别人动作，整块重画会把那一格换掉 = 白按（准备单、投票、选答案）。
  // 同一题 / 同一段、那个按钮还在 → 等放开、按到了才画（shCalm，最多 1.5 秒）。换题、换人出牌、开始、结束 → 照旧马上画，不会把这一下算去下一题。
  let rmEl = null, rmElK = '', rmF = 0;
  const rmSl = e => e.tagName === 'INPUT' && e.type === 'range' && !!e.onchange; // 拉的那种（飞船的拉杆）：拉到一半换掉 = 白拉。拉到第几格跟现在是第几个指令没有关系，所以只看还是不是同一关
  const rmKeyOf = e => { const g = S && S.phase === 'play' && S.g; return S ? JSON.stringify([code, S.phase, S.game, S.gid, S.hostId, S.rdy && S.rdy.at, g ? (rmSl(e) ? [g.ph, g.stage, g.round] : Object.values(g).filter(v => v === null || typeof v !== 'object')) : 0]) : ''; };
  function rmPress(e) { // 只管「按一下」的按钮（onclick）和拉杆；摇杆、按着不放的那些不等
    if (MV.sheet && MV.sheet.contains(e.target)) { rmEl = null; return e.target !== MV.sheet; } // 开麦单不在 app / ov 里面：按着就等，换的是它自己（mic.js 的 micSheetDraw），房间照画
    let t = e.target; if (!rmSl(t)) while (t && t !== document && !t.onclick) t = t.parentElement;
    if (!t || t === document || (/^(CANVAS|INPUT|TEXTAREA)$/.test(t.tagName) && !rmSl(t)) || t.classList.contains('sheetbg') || !(app.contains(t) || ov.contains(t))) return false;
    rmEl = t; rmElK = rmKeyOf(t); return true;
  }
  const rmStill = h => { const e = rmEl, D = x => Object.keys(x.dataset); return [...htmlT(h).querySelectorAll(e.tagName)].some(x => x.id === e.id && !x.disabled === !e.disabled && (x.id || D(x).length ? D(x).every(k => x.dataset[k] === e.dataset[k]) : x.className === e.className && x.textContent === e.textContent)); };
  function render(force) {
    if (S) olSync(); // 🟢 谁在线：换房间 / 开始 / 结束都会到这里（online.js）
    if (pgCall()) { ui.page = null; invalidate(); fx.toast(S.phase === 'play' ? '开始玩了' : '房主要开始了，按准备好'); }
    if (ui.page) return; // 在看排行榜 / 数据表：房间画面先不画，不然会盖掉
    if ((document.querySelector('.sq.peeling') || spinning || aeBusy()) && !force) { pendingRender = true; return; }
    pendingRender = false;
    newsBar(); newsCheck(); // 「有新版」那条：游戏中收起来。一回到房间也看要不要问（10 分钟最多一次）：10 分钟的闹钟响在玩的时候就不问，一局接一局的人一个多小时都不知道有新版
    if (S) V = viewFor(me.id);
    if (!V) {
      app.className = ''; invalidate(); ov.innerHTML = '';
      app.innerHTML = `<div class="center"><div class="spin"></div><p>${esc(netMsg || '载入中…')}</p><button class="btn ghost" id="back">回首页</button></div>`;
      on('back', () => home());
      return;
    }
    const isHost = role === 'host', G = GAMES[V.game] || GAMES.ndg, inGame = V.phase === 'play'; fbSeen(V, inGame);
    uiGlass(!inGame); asWatch(inGame);
    if (inGame) { ui.gs = null; ui.iv = false; ui.pkOn = false; }
    for (const [k, g] of Object.entries(GAMES)) if (g.stop && !(inGame && k === V.game)) g.stop();
    let body = '', bind = null, full = false, spinTo = null;
    if (!inGame) {
      const pn = V.pick ? V.pick.n : 0;
      if (ui.pickN == null) ui.pickN = pn; else if (pn > ui.pickN) { ui.pickN = pn; spinTo = V.pick.game; } else if (pn < ui.pickN) { ui.pickN = pn; ui.gs = null; } // 变少 = 没网退回去了（或换了房间）：不要再转，那张没选到的卡收起来
    } else {
      try {
        if (V.broken) throw new Error('broken');
        const r = G.render(V); body = r.html; bind = r.bind; full = !!G.full;
      } catch (e) {
        console.error(e);
        body = `<section class="panel"><p class="err">这一局的画面出了问题。</p>${isHost ? `<button class="btn gold" id="mLobby">回大厅重新开始</button>` : `<p class="hint">请房主回大厅重新开始。</p>`}</section>`;
      }
    }
    const meP = V.players.find(p => p.id === V.you);
    // 在旁边看的人（这局没有你）：房主可以直接结束；房主不在了可以接手
    const watching = inGame && S.g && !JSON.stringify(S.g).includes(me.id);
    const watchBar = !watching ? '' : `<div class="note watch"><span>这局你在旁边看</span>${isHost ? '<button class="pill" id="wEnd">结束这局，回大厅</button>' : !online.has(S.hostId) ? '<button class="pill" id="wTake">房主不在了，我来当房主</button>' : ''}</div>`;
    const top = `<div class="top">
        <button class="roomchip" id="menuBtn"><i>房间</i>${esc(V.code)}${p2pAll() ? '<em class="fastdot" title="手机直连，最快">⚡</em>' : ''}</button>
        <b class="ttl">${inGame ? G.icon + ' ' + G.name : '大厅'}</b>
        <span class="tr">${inGame && G.chips && meP ? `<span class="mych"><i class="coin"></i>${meP.chips}</span>` : ''}${full ? `<button class="ib rot" id="rotBtn" aria-label="横屏">${document.fullscreenElement ? '⤢' : '📱↔'}</button>` : ''}<button class="mic-chip" id="micChip" hidden></button><button class="ib mic" id="micBtn" aria-label="开麦">🎤<i class="mic-lv"></i></button><button class="ib" id="emoBtn" aria-label="表情">😀</button>${inGame && !OFF ? '<button class="ib fbk" id="fbBtn" aria-label="写 feedback">💬</button>' : ''}<button class="ib" id="menuBtn2" aria-label="菜单">☰</button></span>
      </div>${ui.emo ? `<div class="emobar">${EMOJIS.map(e => `<button data-emo="${e}">${e}</button>`).join('')}</div>` : ''}${netMsg ? `<div class="note">${esc(netMsg)}</div>` : ''}${watchBar}${matchBar(V)}${cupBar(V, inGame)}`;
    const html = inGame ? `<div class="${full ? 'stage' : 'page'}">${top}${body}</div>${hostReqHTML()}` : `<div class="page rm-page">${lobbyHTML(V, `${netMsg ? `<div class="note">${esc(netMsg)}</div>` : ''}${matchBar(V)}${cupBar(V, false)}`)}</div>${hostReqHTML()}`; // 房间的上面那排在 room.js 的封面上
    // 弹出来的那几张（准备、游戏说明、菜单、超级管理…）放在 #ov，跟游戏画面分开画：开关菜单不会把整个游戏重来；画面更新时同一张不会再滑上来（以前要点三下才关得掉）
    const sheets = `${!inGame ? rdyHTML(V) : ''}${!inGame && ui.gs ? gameSheetHTML(V) : ''}${!inGame && ui.cup && !V.cup ? cupSheetHTML(V) : ''}${!inGame && ui.iv ? inviteHTML(V) : ''}${ui.menu ? menuHTML(V, inGame, G) : ''}${ui.admin ? adminHTML() : ''}`;
    if (inGame && G.record) { try { G.record(V); } catch (e) { console.error(e); } }
    try { statRec(V); } catch (e) { console.error(e); }
    if (!inGame && V.rdy && isHost && rdyAll(V) && !rdyLess(V) && rdyFired !== V.rdy.at) { // 全部人准备好：房主自动开始。人不够就等人回来；没存到（断网、刚好有人走）两秒后再来，不可以停在「马上开始」
      const at = (rdyFired = V.rdy.at), still = () => S && S.rdy && S.rdy.at === at && S.phase === 'lobby'; setTimeout(async () => { if (still() && !(await lobby.start())) setTimeout(() => { if (still()) { rdyFired = 0; render(); } }, 2000); }, 450); }
    const doMain = force === 'ov' && !spinTo ? false : !!force || !!spinTo /* 刚好抽到现在这个游戏：画面没变也要转给大家看，不然像按了没反应 */ || html !== lastHTML, doOv = !!force || sheets !== lastOv;
    if (!doMain && !doOv) return;
    if (shHeld && rmEl && rmEl.isConnected && !spinTo && rmElK === rmKeyOf(rmEl) && (app.contains(rmEl) ? doMain && rmStill(html) : ov.contains(rmEl) && doOv && rmStill(sheets))) { // 记着要画什么：true 最大，'ov' 最小
      rmF = force === true || rmF === true ? true : rmF === 0 ? force || 'any' : rmF === force ? force : 'any';
      const c = code; return shCalm('rm', () => { const f = rmF; rmF = 0; if (S && code === c) render(f === 'any' ? undefined : f); });
    }
    if (rmF === true) force = true; rmF = 0;
    // 正在打字：先不要重画（重画会把输入格换掉，手机键盘就收起来 / 出不来）。打完（离开输入格）再画
    const ae = document.activeElement, typingIn = (box, h) => ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA') && ae.type !== 'range' && ae.id && box.contains(ae) && h.includes(`id="${ae.id}"`);
    if ((doMain && typingIn(app, html)) || (doOv && typingIn(ov, sheets))) { typingWait = true; return; }
    typingWait = false;
    if (doMain) {
      lastHTML = html;
      // 重画不要让画面跳：记住滑到哪里（整页 + 横排），画完放回去
      const scr = inGame ? 'g' + V.gid : ui.pkOn ? 'pick' : 'lobby', keep = scr === lastScr, sy = window.scrollY;
      const KEEP = ['.cats', '.nrow'], pos = keep ? KEEP.map(q => { const e = $(q); return e ? [e.scrollLeft, e.scrollTop] : null; }) : [];
      lastScr = scr;
      app.className = (full ? 'full' : '') + (keep ? '' : ' enter');
      const nt = !inGame && !aeOn() ? htmlT(html) : null; // 大厅、别人那边来的更新：只换有变的
      if (nt && lobT && keep && !force) domPatch(app, lobT, nt); else app.innerHTML = html;
      lobT = nt;
      if (keep) { KEEP.forEach((q, i) => { const e = $(q); if (e && pos[i]) { e.scrollLeft = pos[i][0]; e.scrollTop = pos[i][1]; } }); if (window.scrollY !== sy) window.scrollTo(0, sy); } else window.scrollTo(0, 0);
      $$('.sq:not(.open)').forEach(mountSqueeze);
      if (inGame) hudEnd(V); // 🏆 结算画面加领奖台（hud.js）
    }
    if (!ui.gs) ui.gsAnim = null;
    if (doOv) { // 刚才已经开着的那张：不再播滑上来、滑到哪里照旧
      lastOv = sheets;
      const was = {}; $$('#ov .sheet').forEach(e => (was[e.id] = e.scrollTop));
      ov.innerHTML = sheets;
      $$('#ov .sheetbg').forEach(b => { const sh = b.querySelector('.sheet'); if (sh && was[sh.id] != null) { b.classList.add('still'); sh.classList.add('still'); sh.scrollTop = was[sh.id]; } });
    }
    // 上面那排
    const menu = v => { ui.menu = v; render('ov'); };
    on('menuBtn', () => menu(true)); on('menuBtn2', () => menu(true)); on('menuX', () => menu(false));
    on('menuBg', e => { if (e.target.id === 'menuBg') menu(false); });
    on('fbBtn', () => lobby.feedback()); on('emoBtn', () => { ui.emo = !ui.emo; render(true); });
    on('micBtn', micToggle); micPaint(); // 🎤 的样子不写在 HTML 里：别人开关麦不用重画整个游戏
    on('rotBtn', async () => { // 横屏：全屏 + 锁横向（Android 可以；iPhone 不给锁，就提示自己转）
      try { if (document.fullscreenElement) { await document.exitFullscreen(); try { screen.orientation.unlock(); } catch {} render(true); return; } await (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement); await screen.orientation.lock('landscape'); render(true); }
      catch { fx.toast('把手机横过来就可以（iPhone 要先关掉「竖屏锁定」）'); } });
    $$('[data-emo]').forEach(b => (b.onclick = () => sendEmoji(b.dataset.emo)));
    on('mSound', () => { sfx.toggle(); render('ov'); });
    on('mLobby', () => { ui.menu = false; lobby.toLobby(); });
    on('mBoard', () => { ui.menu = false; boardPage(); }); on('mStats', () => { ui.menu = false; statsPage(); });
    $$('[data-gh2]').forEach(b => (b.onclick = () => { if (confirm('让 ' + pname(b.dataset.gh2) + ' 当房主？')) { ui.menu = false; lobby.giveHost(b.dataset.gh2); } }));
    on('wEnd', () => { if (confirm('结束这一局，大家回大厅？')) lobby.toLobby(); }); on('wTake', lobby.takeover);
    on('mChips', lobby.resetChips); on('mNight', lobby.resetNight); on('mExit', lobby.exit); on('mClose', lobby.close);
    on('lReq', lobby.requestHost); on('lSuper', lobby.superHost);
    on('mChar', () => { ui.menu = false; render('ov'); charOpen(); }); on('mPw', async () => { if (await adminPw()) fx.toast('🔑 超级管理开了'); });
    on('cupOpen', () => { ui.cup = true; render('ov'); }); on('cpX', () => { ui.cup = false; render('ov'); }); on('cpBg', e => { if (e.target.id === 'cpBg') { ui.cup = false; render('ov'); } });
    $$('[data-cupn]').forEach(b => (b.onclick = () => { ui.cupN = +b.dataset.cupn; sfx.tap(); render('ov'); }));
    on('cupGo', () => { sfx.go(); const n = ui.cupN || 5; ui.cup = false; ui.gs = null; lobby.cupStart(n); }); on('cupNext', () => { sfx.tap(); lobby.cupNext(); }); on('cupClose', lobby.cupEnd); on('cupAgain', () => { const n = V.cup ? V.cup.games.length : 5; lobby.cupEnd(); setTimeout(() => lobby.cupStart(n), 700); });
    { const c = V.cup; if (c) { const K = 'cup:' + c.n0; if (inGame && !c.fin && fx.once(K + ':g:' + c.i)) fx.toast(`🏆 第 ${c.i + 1}/${c.games.length} 场：${G.icon} ${G.name}`); if (c.fin && fx.once(K + ':f:' + c.i)) sfx.win(); if (c.done && fx.once(K + ':done')) { sfx.big(); fx.confetti(); } } }
    on('mNews', () => { ui.menu = false; render('ov'); newsAll(); });
    on('mFb', () => { ui.menu = false; render('ov'); lobby.feedback(); }); on('mAdmin', lobby.adminOpen); on('mScore', () => { ui.menu = false; render('ov'); asOpen(); });
    on('adX', () => { ui.admin = false; render('ov'); }); on('adBg', e => { if (e.target.id === 'adBg') { ui.admin = false; render('ov'); } });
    $$('[data-gst]').forEach(b => (b.onclick = () => lobby.setGameState(b.dataset.gst)));
    $$('[data-fbd]').forEach(b => (b.onclick = () => lobby.fbDone(+b.dataset.fbd, b.dataset.v === '1')));
    on('mReq', () => { ui.menu = false; lobby.requestHost(); }); on('mSuper', () => { ui.menu = false; render('ov'); lobby.superHost(); });
    on('hrYes', () => lobby.answerHost(true)); on('hrNo', () => lobby.answerHost(false));
    on('mTake', () => { ui.menu = false; lobby.takeover(); }); on('takeover', lobby.takeover);
    if (!inGame) {
      const link = location.origin + location.pathname + (V.code === 'HALL' ? '' : '?room=' + V.code);
      on('copy', () => { const done = () => { fx.toast('链接复制了，丢进群'); sfx.ok(); }; if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, () => fx.toast(link)); else fx.toast(link); });
      on('privRoom', () => { if (confirm('开一个只有你们的私人房间？')) createRoom(); });
      on('bot', lobby.bot); on('bot2', lobby.bot); on('start', () => { sfx.tap(); ui.gs = null; lobby.ready(); render(); });
      on('rdyOk', () => { sfx.ok(); lobby.rdyOk(); }); on('rdyGo', () => { sfx.go(); lobby.start(); }); on('rdyX', lobby.rdyCancel);
      $$('[data-pt]').forEach(b => (b.onclick = () => { sfx.tap(); lobby.pickTeam(+b.dataset.pt); })); on('spin', lobby.spin);
      $$('[data-game]').forEach(b => (b.onclick = () => { sfx.tap(); ui.gs = b.dataset.game; ui.gsMore = ui.gsHow = null; if (isHost) lobby.pickGame(ui.gs); render('ov'); })); // 不再跳去最上面：原地弹出来
      const gsClose = () => { ui.gs = null; render(); };
      on('gsX', gsClose); on('gsBg', e => { if (e.target.id === 'gsBg') gsClose(); });
      on('invite', () => { ui.iv = true; render('ov'); }); on('ivX', () => { ui.iv = false; render('ov'); }); on('ivBg', e => { if (e.target.id === 'ivBg') { ui.iv = false; render('ov'); } });
      $$('[data-pp]').forEach(b => (b.onclick = () => { const id = b.dataset.pp; if (id === me.id) charOpen(); else if (isHost && !isBot(id) && id !== V.hostId && confirm('让 ' + pname(id) + ' 当房主？')) lobby.giveHost(id); }));
      $$('[data-cat]').forEach(b => (b.onclick = () => { ui.cat = b.dataset.cat; ui.q = ''; render(true); }));
      const gs = $('#gSearch'); if (gs) { gs.oninput = gameFilter; gameFilter(); } on('gClear', () => { const g2 = $('#gSearch'); if (g2) { g2.value = ''; gameFilter(); g2.focus(); } });
      $$('[data-kick]').forEach(b => (b.onclick = e => { e.stopPropagation(); const id = b.dataset.kick; if (isBot(id) || confirm('请 ' + pname(id) + ' 出去？')) lobby.kick(id); }));
      $$('[data-chips]').forEach(b => (b.onclick = () => lobby.chips(b.dataset.chips)));
      $$('[data-match]').forEach(b => (b.onclick = () => { sfx.tap(); lobby.match(+b.dataset.match); }));
      $$('[data-optt]').forEach(b => (b.onclick = () => { const [g, k, id] = b.dataset.optt.split(':'); lobby.optToggle(g, k, id); }));
      on('wordsSave', () => { const t = ($('#wordsIn') || {}).value || ''; lobby.opt('custom', 'words', t.slice(0, 600)); fx.toast('保存了 ' + t.split(/[,，、。;；\n]/.test(t) ? /[,，、。;；\n]+/ : /\s+/).filter(Boolean).length + ' 个词'); sfx.ok(); });
      $$('[data-opt]').forEach(b => (b.onclick = () => { const [g, k, v] = b.dataset.opt.split(':'); lobby.opt(g, k, v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v); }));
      aeBind(); // ✏️ 超级管理编辑排版（adminedit.js）
    } else if (fx.once('go:' + V.code + ':' + V.gid)) sfx.go();
    if (bind && doMain) { try { bind(); } catch (e) { console.error(e); } }
    rmBind(inGame, isHost);
    if (inGame) gfxWake(); // 成绩卡 / 菜单开了或收了：下面的游戏马上知道
    if (spinTo && doMain) spinAnim(spinTo);
  }

  // 手机长按：不要跳出选字、翻译、菜单
  const typing = e => e.target && e.target.closest && e.target.closest('input,textarea');
  document.addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });
  document.addEventListener('selectstart', e => { if (!typing(e)) e.preventDefault(); });
  // 按一下才算的按钮（只有 onclick）不可以挡：挡了 touchstart，手机就不会给 click，用手指按永远没反应（UNO 的牌、锄大地的牌、拆弹的剪线）。电脑的滑鼠没有这件事，所以以前看不出来
  const tapOnly = (e, n) => { let t = e.target; while (t !== n && !t.onclick && !t.onpointerdown) t = t.parentElement; return n.tagName !== 'CANVAS' && !!t.onclick && !t.onpointerdown; };
  document.addEventListener('touchstart', e => { const n = e.target.closest && e.target.closest('.nohold,canvas'); if (n && e.cancelable && !tapOnly(e, n)) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault());
  let rsT = 0;
  window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { if (S) { invalidate(); render(); } }, 180); });

  window.__party = { x: n => eval(n), az: () => az, ft: () => ft, im: () => im, sl: () => sl, br: () => br, kb: () => kb, sf: () => sf, slRow,  bl: () => bl, cw: () => cw, sw: () => sw, sn: () => sn, sh: () => sh, state: () => S, view: () => V, me, lobby, GAMES, save, fx, sfx, ui: () => ui, peeked: () => peeked };
  const qRoom = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  // 一打开就是大厅（看到谁在线）；重新整理的时候还在房间里（网址有房间码）就回到那个房间
  const lastR = store.get('pg.lastRoom', null);
  const go0 = () => auBoot(() => chBoot(() => { // 👤 登入（auth.js）；🤝 挑战的链接 ?chal= 先看（chal.js）；没有就照旧
  if (sb && me.name && qRoom && qRoom === lastR && (!OFF || qRoom.startsWith('OF'))) joinRoom(qRoom);
  else home();
  }));
  // 🚪 先到的登入页（early.js）已经在画面上：接过来，写好的字、按过的按钮都接着用。hold = 他正在写，先不换画面，只补画人物，等他按按钮才 go + fill
  const EL = window.__early;
  if (EL && EL.on && auOn() && !auUser()) EL.main({ go() { ui.page = null; go0(); }, hold() { ui.page = 'auth'; const c = app.querySelector('.au-hero canvas'); if (c) auPaint(c); }, fill(s, id) {
    if (ui.page !== 'auth') return; Object.assign(au, { email: s.email, typo: s.typo, reg: s.reg, open: s.open, name: s.name }); if (s.two) auPw(); else if (s.open) auPage();
    for (const [k, v] of [['#auE', s.e], ['#auN', s.name], ['#auP', s.p], ['#auErr', s.err]]) { const e = $(k); if (e && v) e[k === '#auErr' ? 'textContent' : 'value'] = v; } if (s.show && $('#auP')) { $('#auP').type = 'text'; $('#auEye').textContent = '藏'; }
    const f = s.at && $('#' + s.at); if (f) { f.focus(); try { f.setSelectionRange(...s.r); } catch {} } const b = id && $('#' + id); if (b) b.click(); } });
  else { if (EL) EL.end(); go0(); }
})();

