  // ═════════ 👤 登入：email / Google，登入一次就一直记住（2026-12-25）═════════
  // 开关全关 = 跟以前一样（自己写名字 + jk_login 旧户口），连登入工具都不会开。开之前要做的事：docs/social_setup.md。SQL：docs/social_sql_draft.sql。
  const AUTH_ON = {
    on: true,      // 登入开着：一打开没登入就叫登入（2026-12-25 对全部人开）。出事就改 false，马上变回以前（写名字就玩）
    must: true,    // 要登入才能进房间（Jia Kai 2026-12-25：「不要给他们这样方便，不然没有 data」）。登入真的坏掉（服务器回错误、没反应）才出现「先直接玩」，看 auBad
    google: true,  // 「用 Google 登入」当主角，email 收在下面。Supabase 和 Google 都设定好才改 true（docs/social_setup.md 第 1 步）
    mail: false,   // 寄得到信给外面的人（自己的 SMTP + 信的模板有 {{ .Token }}，第 2 步）。开了 = 写 email 收 6 个数字就登入，密码收在后面。没开的话忘记密码只能找 Jia Kai
  };
  if (window.__authOn) Object.assign(AUTH_ON, window.__authOn); // 测试用
  // 别的地方只用这些：
  //   AUTH.on        → 开关　　AUTH.user() → null 或 { id, name, email }（没网络也照旧是登入着）
  //   AUTH.need(cb, {inv}) → 没登入就开登入画面，登入好才 cb()；关着的时候直接 cb()
  //   AUTH.logout()  → 登出，回到登入画面
  //   AUTH.save({ name, ch, cv }) → 改自己的名字 / 人物，回 {} 或 { err }
  //   AUTH.linkOld() → 开「接旧的名字户口」画面　　AUTH.hasOld() → 接了没有
  //   AUTH.client()  → 登入着的 supabase（挑战用）　　AUTH.ready() → 等它读完存着的登入
  // me.id = 账号的成绩号码（pid），不是登入的 id：第一次登入的那台手机号码不变，旧成绩就跟着。
  const AU_K = 'pg.auth', auMe = () => store.get('pg.me', null); // pg.me = { id, name, email, pid, ch, cv, old }：自己存一份，没网络也知道是谁
  const auOn = () => AUTH_ON.on && !OFF && !!sb, auUser = () => { const u = auOn() ? auMe() : null; return u && u.id && u.name && u.pid ? u : null; };
  const auGuest = () => { try { return auOn() && !auUser() && sessionStorage.getItem('pg.auGuest') === '1'; } catch { return false; } }; // 登入坏掉、按了「先直接玩」：这次打开都算，重新整理不再问；关掉再开会再叫一次
  // 登入坏了（不是他写错）：给他先玩的路，顺便自己记一行，不用叫人截图。只记错误是什么，不记 email
  function auBad(where, e) {
    if (navigator.onLine === false) return; const first = !au.bad; au.bad = 1; const p = $('#auErr'); if (p && !$('#auSkp')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'au-l'; b.id = 'auSkp'; b.textContent = '登入坏了，这次先直接玩'; p.closest('form').append(b); auTap('auSkp', auSkip); }
    if (first) try { sb.from('party_feedback').insert({ msg: `${where}：${String((e && (e.code || e.message)) || e || '').slice(0, 200)} · v${APP_V} · ${navigator.userAgent.slice(0, 160)}`, game: '👤 登入', name: '' }).then(() => {}, () => {}); } catch {}
  }
  const au = { cl: null, seq: 0, next: null, go: null, inv: '', email: '', reg: !store.get('pg.auSeen', false), rec: false, name: '', p: null, how: '', open: false, typo: '', chal: '' }; // chal = 从挑战链接来、按了返回先看大厅：登入好还是带他去那个挑战。how = 这次怎样登入：pw 密码 / code 验证码 / 空 = Google 或上次登入到一半
  const auHash = () => String(location.hash || ''), auBack = () => /[#&](access_token|error|error_code|error_description)=/.test(auHash());
  // 登入的钥匙自己放。登入工具写不进手机（空间满了）就连读都不读，本来登入着的人会变成没登入：读照旧读，写不进的先放在这里
  const auBox = { m: new Map(), getItem(k) { if (auBox.m.has(k)) return auBox.m.get(k); try { return localStorage.getItem(k); } catch { return null; } }, setItem(k, v) { try { localStorage.setItem(k, v); auBox.m.delete(k); } catch { auBox.m.set(k, v); } }, removeItem(k) { auBox.m.delete(k); try { localStorage.removeItem(k); } catch {} } };
  // 登入工具上网都走这里，补它三样：
  //   1. 换新钥匙时服务器忙（429）或自己坏了（500、520…）：它会当成登入作废，把人登出。改成 503，它就会留着、等一下再换。只有服务器真的说不行（400、401、403、422 而且是 JSON）才算作废
  //   2. 几点过期照这台手机的时间算（服务器给的是真的时间）：手机快几个小时的话，每问一次就换一次钥匙
  //   3. 手机时间慢 / 改过时间：手机以为钥匙还没过期，服务器说过期了。换一把再问一次
  async function auFetch(u, o) {
    const s = String(u), t0 = Date.now(), p0 = performance.now(), r = await fetch(u, o), st = r.status; if (/\/rest\/v1\//.test(s) && typeof chHdr === 'function') chHdr(r, t0, p0); // 回来写着服务器几点：挑战和运动的「今天」照它的（chal.js）
    if (r.ok && /\/auth\/v1\/(token|signup|verify)\b/.test(s)) { const d = await r.json(); if (d) delete d.expires_at; return new Response(JSON.stringify(d), { status: st, headers: { 'content-type': 'application/json' } }); }
    if (!r.ok && /grant_type=refresh_token/.test(s) && !([400, 401, 403, 422].includes(st) && /json/.test(r.headers.get('content-type') || ''))) return new Response('{}', { status: 503 });
    if (st === 401 && /\/rest\/v1\//.test(s) && /jwt expired/i.test(await r.clone().text())) {
      au.rf = au.rf || au.cl.auth.refreshSession().finally(() => (au.rf = null)); const n = await au.rf.catch(() => null), k = n && n.data && n.data.session; // 同时几个一起问：只换一次
      if (k) { const h = new Headers(o.headers); h.set('Authorization', 'Bearer ' + k.access_token); return fetch(u, { ...o, headers: h }); }
    }
    return r;
  }
  function auClient() {
    if (au.cl) return au.cl; au.rec = /[#&]type=recovery/.test(auHash()) && /access_token=/.test(auHash());
    au.cl = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: NS + AU_K, storage: auBox }, global: { fetch: auFetch } });
    au.cl.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') au.rec = true; if (ev === 'SIGNED_OUT') setTimeout(auGone, 0); }); // 里面不可以直接叫 supabase（会互相等）
    return au.cl;
  }
  // 登出：手机里的钥匙马上拿掉，才慢慢告诉服务器。登入工具自己的 signOut 是服务器回了才拿掉：网络慢的时候，这几秒关掉 app，再打开又是上一个人；这几秒换人登入，新的登入会跟着被拿掉
  async function auBye(c) {
    let s = null; const K = NS + AU_K; try { s = JSON.parse(auBox.getItem(K)); } catch {} auBox.removeItem(K); const A = c.auth.admin; if (!s || !s.access_token || !A || !A.signOut) { try { if (!auKept()) await auRace(c.auth.signOut({ scope: 'local' }), 4000); } catch {} return; }
    const at = s.user && s.user.last_sign_in_at;
    try { let t = s.access_token; if (!(s.expires_at * 1000 > Date.now() + 1e4)) { const r = await auFetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SB_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) }); t = r.ok ? (await r.json()).access_token : ''; } if (t) await A.signOut(t, 'local'); } catch {}
    if (!auMe()) try { const n = JSON.parse(auBox.getItem(K)); if (n && n.user && n.user.id === s.user.id && n.user.last_sign_in_at === at) auBox.removeItem(K); } catch {} // 刚好在换新钥匙：换好的那把又存回来了，也拿掉。重新登入的不动
  }
  const auKept = () => !!auBox.getItem(NS + AU_K);
  // 网络很慢时 supabase 的 getSession 会自己等约 30 秒：最多等 AU_T。tell = 要知道是「太慢」(AU_SLOW) 还是「没有登入」(null)；不管哪个都不清掉存着的登入
  const AU_SLOW = { slow: 1 }, AU_T = () => window.__auT || 6000;
  async function auSess(tell) { try { const r = await auRace(auClient().auth.getSession(), AU_T()); if (r && r.error && r.error.message === 'timeout') return tell ? AU_SLOW : null; return (r && r.data && r.data.session) || null; } catch { return null; } }
  // 真的登出了（自己按、别的分页按、服务器说这个登入作废了）。没网络不会到这里：钥匙还在手机，就当还登入着
  function auGone() {
    if (auKept() || !auMe()) return; if (code) { store.del('pg.me'); store.del('pg.acct'); /* me.id 先不动：换了这局就认不出他 */ fx.toast('登入过期了，这局玩完再登入一次'); return; } auClear(); if (ui.page === 'auth') return; const sh = shAlive(); if (sh) { home(); fx.toast('登入过期了，再登入一次'); }
  }
  function auClear() { store.del('pg.me'); store.del('pg.acct'); acct = null; admin.ok = false; admin.byAcct = false; me.id = store.get('pg.pid') || me.id; au.in = false; }
  function auApply(id, email, p) { // p = 服务器的 pp_view
    const o = p.old && p.old.token && String(p.old.id) === p.pid ? p.old : null;
    store.set('pg.me', { id, email, name: p.name, pid: p.pid, ch: p.ch || '', cv: p.cv, old: o ? 1 : 0 });
    { const a = store.get('pg.acct', null); if (a && (!o || a.id !== o.id)) store.set('pg.acct0', { ...a, by: id }); } // 这台手机本来登入着旧户口、还没接：先收好，等他接（by = 谁的：换了人登入就不拿来用）
    acct = o; if (o) { store.set('pg.acct', o); store.del('pg.acct0'); } else store.del('pg.acct');
    const f = auFaceQ(id) || p; auWear(); if (f.ch && chxKey[f.ch]) { me.ch = f.ch; me.cv = f.cv == null ? null : f.cv; store.set('pg.ch', me.ch); store.set('pg.cv', me.cv); }
    store.set('pg.name', me.name); store.set('pg.auSeen', true); store.set('pg.auLast', email); if (acct) adminAuto();
  }
  // 换了人物、账号还没收到（没网、换了马上关掉）：先记着（pg.faceQ），有网再存。没记的话，下次打开会拿账号里旧的那个盖回去，他选的就不见了。最多留一天，不然会盖掉他在别的手机新选的
  function auFaceQ(id) { const q = store.get('pg.faceQ', null); return q && q.id === id && typeof q.ch === 'string' && Date.now() - q.at < 864e5 ? q : null; }
  async function auFaceGo() { const u = auUser(), q = u && auFaceQ(u.id); if (!q || au.fb) return; au.fb = 1; try { const r = await AUTH.save({ ch: q.ch, cv: q.cv }), n = auFaceQ(u.id); if (!r.err && n) { if (n.at === q.at) store.del('pg.faceQ'); else au.ft = setTimeout(auFaceGo, 50); /* 存的时候又换了一个 */ } } finally { au.fb = 0; } }
  function auWear() { const u = auUser(); if (!u) return false; me.id = u.pid; me.name = u.name; au.in = true; return true; }
  // 同一台手机开了两页（点朋友的链接就会多一页），另一页登出或换了人：这一页还拿着上一个人的号码，之后玩的会记错人。重开一次就跟着换。在房间里、开着镜头做运动就先不打断，做完才换
  let auSwT = 0; function auSame() { clearTimeout(auSwT); if (!auOn() || !au.in) return; const u = auUser(); if (u && u.pid === me.id) return; if (code || $('.ch-full')) return void (auSwT = setTimeout(auSame, 4000)); au.in = false; location.reload(); }
  window.addEventListener('storage', e => { if (e.key === NS + 'pg.me' || e.key === null) auSame(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) auSame(); });

  const auRace = (p, ms = 15000) => { let t; return Promise.race([Promise.resolve(p).catch(e => ({ data: null, error: { message: String(e) } })), new Promise(r => (t = setTimeout(() => r({ data: null, error: { message: 'timeout' } }), ms)))]).finally(() => clearTimeout(t)); };
  async function auApi(fn, a) { // 回 { data } 或 { err: 看得懂的一句, net }
    const { data, error } = await auRace(auClient().rpc(fn, a || {}), 9000); if (!error) return { data }; const m = String(error.message || '');
    if (/[一-龥]/.test(m)) return { err: m.replace(/^.*?:\s*(?=[一-龥])/, '') }; return netErr(error) ? { err: navigator.onLine === false ? AU_OFF : '网络不通，等一下再试', net: 1 } : { err: '服务器出错，等一下再试', srv: 1 };
  }
  const AU_E = { user_already_exists: '这个 email 注册过了，直接写密码登入', email_exists: '这个 email 注册过了，直接写密码登入', invalid_credentials: 'email 或密码不对', email_not_confirmed: '还没确认 email，去信箱按链接', weak_password: '密码太简单，换长一点的', same_password: '跟旧密码一样，换一个', validation_failed: 'email 写得不对', email_address_invalid: 'email 写得不对', over_request_rate_limit: '试太多次了，等几分钟', over_email_send_rate_limit: '寄信太多了，等一小时再试', email_address_not_authorized: '现在寄不出信，告诉 Jia Kai', signup_disabled: '现在不开放注册', otp_expired: '这个链接过期了，再寄一次', otp_disabled: '现在不开放注册', reauthentication_needed: '登入太久了，登出再登入一次才可以换', session_expired: '登入过期了，再登入一次' };
  const auErrT = e => AU_E[e.code] || (/already registered/i.test(e.message) ? AU_E.user_already_exists : /invalid login/i.test(e.message) ? AU_E.invalid_credentials : netErr(e) ? (navigator.onLine === false ? AU_OFF : '网络不通，等一下再试') : '登入不到，等一下再试');

  // ── 画面 ──
  const AU_G = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M22 12.200c0-.7-.1-1.400-.2-2H12v3.900h5.600a4.800 4.800 0 01-2 3.100v2.600h3.300C20.900 18 22 15.300 22 12.200z"/><path fill="#34A853" d="M12 22c2.700 0 5-.9 6.900-2.400l-3.300-2.600a6 6 0 01-9-3.200H3.200v2.700A10 10 0 0012 22z"/><path fill="#FBBC05" d="M6.600 13.900a6 6 0 010-3.800V7.400H3.200a10 10 0 000 9.200z"/><path fill="#EA4335" d="M12 6c1.500 0 2.800.5 3.900 1.500l2.900-2.900A10 10 0 003.200 7.400l3.400 2.700A6 6 0 0112 6z"/></svg>';
  const auScene = () => {
    const r = (x, y, w, h, f, q = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="var(--g-${f})"/>`;
    const tower = x => { let p = r(x - 1.5, -8, 3, 34, 'tower', 1); for (const [w, y, h] of [[46, 150, 90], [42, 110, 42], [36, 78, 34], [28, 54, 26], [18, 38, 18], [8, 20, 20]]) p += r(x - w / 2, y, w, h, 'tower'); for (let y = 60; y < 240; y += 9) { const w = y < 78 ? 26 : y < 110 ? 36 : y < 150 ? 42 : 46; p += r(x - w / 2, y, w, 2.4, 'line', 0); } return p; };
    const tree = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><rect x="-3" width="6" height="26" fill="#8a5a3c"/><circle r="20" cy="-6" fill="var(--g-tree)"/><circle r="13" cx="-12" cy="4" fill="var(--g-tree2)"/></g>`;
    return `<svg viewBox="0 0 390 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="auSkyG" x2="0" y2="1"><stop offset="0" stop-color="var(--g-sky1)"/><stop offset=".8" stop-color="var(--g-sky2)"/></linearGradient></defs><rect x="-300" y="-300" width="990" height="630" fill="url(#auSkyG)"/><circle cx="195" cy="150" r="72" fill="var(--g-sun)"/>${[[0, 38, 70], [42, 30, 98], [76, 40, 56], [268, 34, 64], [306, 36, 104], [346, 46, 76]].map(([x, w, h]) => r(x, 240 - h, w, h, 'far')).join('')}${tower(150)}${tower(240)}${r(172, 128, 46, 7, 'tower', 0)}<path d="M178 135l17 34 17-34" fill="none" stroke="var(--g-tower)" stroke-width="4"/>${tree(22, 214, 1)}${tree(368, 212, 1.05)}${tree(92, 216, .7)}${tree(300, 216, .7)}<path d="M-300 236Q195 200 690 236V330H-300z" fill="var(--g-grass)"/><ellipse cx="195" cy="292" rx="172" ry="42" fill="var(--g-plaza)"/><ellipse cx="195" cy="292" rx="120" ry="27" fill="none" stroke="var(--g-plaza2)" stroke-width="5"/></svg>`;
  };
  const AU_CAST = [['🏄', 62, 70, 252, 'wave'], ['🐼', 330, 70, 252, 'wave'], ['😎', 118, 80, 280, 'cheer'], ['🐸', 272, 80, 280, 'wave'], ['🏀', 195, 98, 304, 'cheer']]; // 谁、x、多高、脚在哪（跟背景同一个 390×330）
  function auPaint(cv) { // 人物只画一次，不会一直动：登入画面不可以让手机发热
    const at = au.seq, tk = (cv.auTk = (cv.auTk || 0) + 1), box = cv.parentElement, W = box.clientWidth, H = box.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!W || !H) return;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); const g = cv.getContext('2d'), k = Math.max(W / 390, H / 330), ox = (W - 390 * k) / 2, oy = H - 330 * k; let i = 0;
    // 人物叫 Worker 画（chx2Soon），照次序一个一个放：以前在主线画，旧手机一个要停 0.15 到 0.25 秒，五个一共快 1 秒，刚好是他在写 email 的时候。auTk：转手机会重画，旧的那次不可以再画上去
    const go = () => { if (at !== au.seq || tk !== cv.auTk || !cv.isConnected || i >= AU_CAST.length) return; const [w, x, h, y, an] = AU_CAST[i++], a = [g, chxKey[w] ? w : '🦊', ox + x * k, oy + y * k, h * k, { anim: CHX_AN[an] ? an : 'wave', t: 0.55, view: 'front' }]; try { g.setTransform(d, 0, 0, d, 0, 0); if (!chx2Soon(...a, () => { if (at !== au.seq || tk !== cv.auTk || !cv.isConnected) return; g.setTransform(d, 0, 0, d, 0, 0); chx2(...a); go(); })) return; } catch (e) { console.warn('auth cast', e); } setTimeout(go, 0); }; go();
  }
  let auRz = 0; const auFit = () => { clearTimeout(auRz); auRz = setTimeout(() => { const c = ui.page === 'auth' && app.querySelector('.au-hero canvas'); if (c && (Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) > 0.02)) auPaint(c); }, 180); }; window.addEventListener('resize', auFit); if (window.visualViewport) visualViewport.addEventListener('resize', auFit); // 转手机 / 键盘开了收了（iPhone 的键盘只有 visualViewport 会讲）：比例变了才重画
  // ── 手机的返回：登入每走一步，历史记录多一格（history.state.au = 第几步），按返回就回上一步，第一步才离开 ──
  // 登入好 / 回大厅：先把多出来的格子退掉才走，所以大厅、房间、游戏的返回跟以前一样，网址（?room=、?chal=）也是原本那一格的。
  // 先到的登入页（early.js）和 app.js 各有一份这段程式，共用 window.__auH；au.d 是空的那一份不管事
  const auH = window.__auH || (window.__auH = { p: 0, t: 0 }), auAt = () => +(history.state && history.state.au) || 0;
  function auSync() { // 让历史记录的格数跟画面一样
    if (au.d == null || auH.p) return; const n = auAt();
    if (n < au.d) { for (let i = n + 1; i <= au.d; i++) history.pushState({ au: i }, '', location.href); return; }
    if (n > au.d) { auH.p = 1; clearTimeout(auH.t); auH.t = setTimeout(() => { if (auH.p) { auH.p = 0; auEnd(); } }, 800); return history.go(au.d - n); } auEnd(); // 退格子是慢一拍的：等 popstate；没来也照走
  }
  const auEnd = () => { const f = au.end; if (!f) return; au.end = null; au.d = null; f(); };
  const auLeave = f => { au.end = f; au.d = 0; auSync(); }; // 离开登入才做 f（没有多出来的格子 = 马上做）
  window.addEventListener('popstate', () => {
    if (au.d == null) return; if (auH.p) { auH.p = 0; clearTimeout(auH.t); return auSync(); }
    const n = auAt(); if (ui.page !== 'auth' || n >= au.d) return auSync(); const one = n === au.d - 1, b = au.bk; au.d = n; if ($('#auN')) au.name = $('#auN').value;
    if (one && b && b !== auQuit) return b(); store.del('pg.auOtp'); au.open = n > 0; auPage();
  });
  function auShow(html, o = {}) {
    au.bk = o.back; if (!auUser()) { au.d = o.d != null ? o.d : o.back ? au.d || 0 : Math.max(au.d || 0, o.wait ? 0 : 1); Promise.resolve().then(auSync); } // 登入着（接旧成绩）：跟以前一样，不加格子
    au.seq++; joinN++; if (code) leaveRoom(true); uiGlass(true); ui.page = 'auth'; app.className = ''; invalidate(); ov.innerHTML = '';
    app.innerHTML = `<div class="au ${o.small ? 'sm' : ''}"><div class="au-hero">${auScene()}<canvas></canvas></div><form class="au-b" novalidate>${o.back ? '<button type="button" class="au-bk" id="auBk" aria-label="回去"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' : ''}${html}</form></div>`;
    window.scrollTo(0, 0); const cv = app.querySelector('.au-hero canvas'), at = au.seq; requestAnimationFrame(() => { if (at === au.seq) auPaint(cv); });
    app.querySelector('form').onsubmit = e => { e.preventDefault(); const b = app.querySelector('.au [data-go]'); if (b) b.click(); }; // 键盘的「前往」= 按大按钮
    app.querySelector('form').onkeydown = e => { if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 /* 正在选中文字 */ || e.target.tagName !== 'INPUT') return; const I = [...e.currentTarget.querySelectorAll('input:not([hidden])')], n = I[I.indexOf(e.target) + 1]; if (n && !n.value) { e.preventDefault(); n.focus(); } }; // 键盘的「下一个」：下一格还空着就跳过去，不是交出去（以前写好名字就骂「密码最少 8 个字」）
    if (o.back) auTap('auBk', o.back); return au.seq;
  }
  const auTap = (id, f) => { const e = $('#' + id); if (e) e.onclick = ev => { ev.preventDefault(); sfx.unlock(); sfx.tap(); f(e); }; };
  // 没有网：马上讲，不用等。连上了那句自己换掉，直接再按就可以
  const AU_OFF = '没有网络。连上网再按一次', auOff = () => navigator.onLine === false && (auErr(AU_OFF), true);
  window.addEventListener('online', () => { const e = $('#auErr'); if (e && e.textContent === AU_OFF) e.textContent = '有网络了，再按一次'; });
  const auErr = t => { const e = $('#auErr'); if (e) e.textContent = t || ''; if (t) sfx.err(); };
  async function auBusy(b, f) { if (!b || b.disabled) return; const t = b.innerHTML; b.disabled = true; b.innerHTML = '等一下…'; try { return await f(); } finally { if (b.isConnected) { b.disabled = false; b.innerHTML = t; } } }
  const auBtn = (id, t) => `<p class="au-err" id="auErr" role="alert"></p><button class="gl-btn au-w" id="${id}" data-go>${t}</button>`;
  const auWait = t => auShow(`<h1 class="gl-h1">${t}</h1><p class="au-p">一下就好。</p>`, { wait: 1 });
  const AU_LB = '<button type="button" class="au-l" id="auLb">先回大厅</button>', auLbOff = () => (navigator.onLine === false ? AU_LB : ''); // 登入到一半断网：主画面打开的没有返回键，要有路回大厅。登入还在，有网以后按要登入的东西会接着做。有网可是服务器坏了的，auBad 会给「先直接玩」，不用这个
  function auSlow(again) { auShow(`<h1 class="gl-h1">网络很慢</h1><p class="au-p">还没连上。你的登入还在，不用再打密码。</p>${auBtn('auAg', '再试一次')}${AU_LB}`, { back: auQuit }); auTap('auAg', again); auTap('auLb', auQuit); }
  // 别的 app 里面的小浏览器（WhatsApp / FB / IG）：Google 一定不给登入（403 disallowed_useragent），要换去真的浏览器。iPhone：真的 Safari / Chrome 的名字里有 Safari/，小浏览器没有；加到主画面的也没有，但是它有 standalone，而且走得通
  const auWeb = () => { const u = navigator.userAgent; return /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|WhatsApp|musical_ly|BytedanceWebview|; wv\)/i.test(u) || (/iPhone|iPad|iPod/.test(u) && !/Safari\//.test(u) && !navigator.standalone); };
  const auIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const auRoom = () => { const r = (new URLSearchParams(location.search).get('room') || '').toUpperCase(); return /^[A-Z]{4}$/.test(r) ? r : ''; };
  const auHome = () => location.origin + location.pathname;

  const auSkip = () => { try { sessionStorage.setItem('pg.auGuest', '1'); } catch {} auQuit(); };
  const auQuit = () => { au.seq++; au.next = au.go = null; au.inv = ''; ui.page = null; store.del('pg.auGo'); store.del('pg.auOtp'); au.open = false; auLeave(() => { if (/[?&]chal=/.test(location.search)) au.chal = (/[?&]chal=([A-Z2-9]{8})(&|$)/i.exec(location.search) || ['', ''])[1], history.replaceState(null, '', location.pathname); home(); }); }; // 先不登入：回大厅看看
  // 去 Google 会重开页、去信箱看验证码 iPhone 也可能把页关掉：先记住他本来要做什么（进哪间房 / 哪个挑战 / 开房间），回来接着做。g = 去了 Google
  function auGoSave(g) { const o = au.back && store.get('pg.auGo', null); /* 上次按了取消、再试：还是去原来那里 */ store.set('pg.auGo', { ...(o || { q: au.go && au.go.room ? '?room=' + au.go.room : /[?&](chal|room)=/.test(location.search) ? location.search : au.chal && !(au.go && au.go.mk) ? '?chal=' + au.chal : '', mk: (au.go && au.go.mk) || null }), g: g ? 1 : 0, at: Date.now() }); }
  const AU_DOM = { gmail: 'gmial|gmai|gamil|gmal|gnail|gmil|gmaill|gmali|ggmail', hotmail: 'hotmial|hotmai|hotmal|hotamil', yahoo: 'yaho|yahooo|yhaoo', outlook: 'outlok|outloook|oulook', icloud: 'iclod|icoud|icloude' };
  function auTypo(e) { // 写错的 email 收不到信、以后也拿不回账号：常见的写错先帮他改，再按一次才走
    const [n, d] = e.split('@'), h = d.split('.')[0], k = Object.keys(AU_DOM).find(k => h === k || AU_DOM[k].split('|').includes(h)); if (!k) return e; const tail = d.slice(h.length); return n + '@' + k + (/^\.(con|cm|om|comm|cpm|vom|co)$/.test(tail) || (k === 'gmail' && tail !== '.com') ? '.com' : tail);
  }
  function auPage(err) { // 第 1 步：Google（开了就是主角）或 email
    const G = AUTH_ON.google, web = G && auWeb(), M = AUTH_ON.mail, rm = au.go ? au.go.room || '' : '', inv = rm && rm !== HALL, em = !G || au.open; // em = email 那格打开着
    auShow(`<h1 class="gl-h1">${inv ? '朋友在等你' : au.inv ? '朋友叫你一起挑战' : '进来找朋友玩'}</h1><p class="au-p">${inv ? `登入好就直接进房间 ${esc(rm)}。` : au.inv ? '登入后先看条件，再决定要不要加入。' : '大厅里看到谁在线，一起玩游戏，一起挑战。'}</p>
      ${web ? `<button type="button" class="gl-btn au-w au-big" id="auOut"${em ? '' : ' data-go'}>用 ${auIos() ? 'Safari' : 'Chrome'} 打开</button><p class="au-s au-tip" id="auTip">你在别的 app 里面，Google 不给登入。</p>` : G ? `<button type="button" class="gl-btn au-w au-big au-gg" id="auGg"${em ? '' : ' data-go'}><i>${AU_G}</i>用 Google 登入</button>` : ''}
      ${G && em ? '<div class="au-or">或者用 email</div>' : ''}
      ${em ? `<input id="auE" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" enterkeyhint="next" aria-label="email" placeholder="you@gmail.com" value="${esc(au.email)}">
      <p class="au-err" id="auErr" role="alert"></p><button class="gl-btn au-w${G ? ' soft' : ''}" id="auNx" data-go>${M ? '寄验证码给我' : '下一步'}</button>` : '<p class="au-err" id="auErr" role="alert"></p><button type="button" class="gl-btn soft au-w au-gap" id="auEm">用 email 登入</button>'}
      <p class="au-s">${M && em ? '不用密码，信里有 6 个数字。' : G && !web && !em ? '不用记密码。登入一次就好，下次打开就在。' : '登入一次就好，下次打开就在。'} <a href="privacy.html" style="color:inherit;white-space:nowrap">私隐说明</a></p>${M && em ? '<button type="button" class="au-l" id="auPwL">用密码登入</button>' : ''}${AUTH_ON.must && !au.bad ? '' : `<button type="button" class="au-l" id="auSkp">${au.bad ? '登入坏了，这次先直接玩' : '先不登入，直接玩'}</button>`}${navigator.onLine === false ? '<button type="button" class="au-l" id="auOff">没网？离线玩</button>' : ''}`, { back: auQuit, small: G && em, d: G && em ? 1 : 0 });
    if (err) auErr(err); auTap('auOff', () => auLeave(() => offSet(true))); auTap('auSkp', auSkip); auTap('auOut', auOut);
    auTap('auEm', () => { au.open = true; auPage(); const i = $('#auE'); if (i) i.focus(); });
    const get = () => { const e = $('#auE').value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return auErr('email 写得不对'); const f = auTypo(e); if (f !== e && au.typo !== e) { au.typo = e; $('#auE').value = f; return auErr(`是不是 ${f}？对就再按一次`); } return (au.email = e); };
    auTap('auNx', b => { if (!get() || auOff()) return; if (M) return auBusy(b, () => auSend(0)); auPw(); }); auTap('auPwL', () => { if (get()) auPw(); });
    auTap('auGg', b => auOff() || auBusy(b, async () => { auGoSave(1); /* prompt：每次给他选哪一个 Google，不会静静用错另一个 */ const { error } = await auRace(auClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: auHome(), queryParams: { prompt: 'select_account' } } })); if (error) { auErr('Google 登入开不了，先用 email'); auBad('Google', error); } }));
  }
  function auOut() { // 小浏览器 → 真的浏览器。iPhone：x-safari-https（iOS 17 起可以，16 和有些 app 不给）；安卓：intent。跳不过去就教他自己开，链接先复制好
    const q = new URLSearchParams(location.search); if (au.go && au.go.room) q.set('room', au.go.room); const s = q.toString(), rest = location.host + location.pathname + (s ? '?' + s : ''), url = location.protocol + '//' + rest, ios = auIos(), at = au.seq;
    let ok = false; try { const i = document.createElement('textarea'); i.value = url; i.style.cssText = 'position:fixed;opacity:0'; document.body.append(i); i.select(); ok = document.execCommand('copy'); i.remove(); } catch {}
    try { if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {}); } catch {}
    window.__out = ios ? 'x-safari-' + url : `intent://${rest}#Intent;scheme=${location.protocol.slice(0, -1)};action=android.intent.action.VIEW;end`; if (!window.__jkTest) location.href = window.__out;
    setTimeout(() => { const e = at === au.seq && $('#auTip'); if (e) e.innerHTML = `没有跳过去？按右上角的 <b>⋯</b>，选「${ios ? '在 Safari 打开' : '用浏览器打开'}」。${ok ? `<br>链接也复制好了，可以自己打开 ${ios ? 'Safari' : 'Chrome'} 贴上去。` : ''}`; }, 700);
  }

  // ── 验证码（AUTH_ON.mail）：写 email → 信里 6 个数字 → 打进去就登入。没有账号的会自动开一个 ──
  const AU_LEN = 6, AU_EXP = 36e5, AU_GAP = 60; // 跟 Supabase 的设定一样：6 个数字、1 小时过期、同一个人隔 60 秒才可以再寄
  const auOtp = () => { const o = store.get('pg.auOtp', null); return AUTH_ON.mail && o && o.e && Date.now() - o.at < AU_EXP ? o : null; }; // 去信箱看的时候页被关掉：回来还在写数字那页
  async function auSend(pw, again) { // pw = 1：忘记密码来的，登入后给他换新密码
    const at = au.seq, email = au.email, { error } = await auRace(auClient().auth.signInWithOtp({ email, options: { shouldCreateUser: true } })); if (at !== au.seq) return;
    const w = error && /after (\d+) sec/i.exec(error.message || ''), old = auOtp(); // 刚刚才寄过（换了页又回来）：信已经在路上，照样去写数字
    if (error && !w) { const lim = error.code === 'over_email_send_rate_limit', net = netErr(error); auErr(lim ? '刚刚寄信太多了，等一小时，或者用密码登入' : AU_E[error.code] || (net ? '网络不通，等一下再试' : '现在寄不出信，用密码登入，或者告诉 Jia Kai')); if (lim || !AU_E[error.code]) auBad('寄验证码', error); return; }
    auGoSave(0); store.set('pg.auOtp', { e: email, at: w && old && old.e === email ? old.at : Date.now(), nx: Date.now() + (w ? +w[1] : AU_GAP) * 1000, pw: pw || (again && old && old.pw) || 0 }); auCode(); if (w) auErr('刚刚寄过了，先看信箱里最新那封'); else if (again) fx.toast('再寄了一封，看最新那封');
  }
  function auCode() {
    const o = store.get('pg.auOtp', {}); au.email = o.e;
    auShow(`<h1 class="gl-h1">看信箱，写 6 个数字</h1><p class="au-p">寄去了 <b>${esc(o.e)}</b></p>
      <input id="auC" class="au-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="12" enterkeyhint="go" aria-label="验证码" placeholder="······">
      ${auBtn('auDo', o.pw ? '下一步' : '登入')}<button type="button" class="au-l" id="auRe"></button><p class="au-s au-n0">找不到就看垃圾信。写错 email 就按左上角回去改。</p>${o.pw ? '' : '<button type="button" class="au-l" id="auPwL">收不到？用密码登入</button>'}`, { back: () => { store.del('pg.auOtp'); au.open = true; auPage(); }, small: 1 });
    const at = au.seq, re = $('#auRe'), i = $('#auC'); let last = '', bad = 0;
    const tick = () => { if (at !== au.seq || !re.isConnected) return; const s = Math.ceil((o.nx - Date.now()) / 1000); if (re.dataset.b) return void setTimeout(tick, 1000); re.disabled = s > 0; re.textContent = s > 0 ? `再寄一次（等 ${s} 秒）` : '再寄一次'; if (s > 0) setTimeout(tick, 1000); }; tick(); // 只改这一颗按钮的字，数完就停
    const send = () => auBusy($('#auDo'), async () => {
      const v = i.value.replace(/\D/g, ''); if (v.length < AU_LEN) return auErr('要写 6 个数字'); last = v; auErr('');
      const { data, error } = await auRace(auClient().auth.verifyOtp({ email: o.e, token: v, type: 'email' })); if (at !== au.seq) return;
      if (error || !data || !data.session) { const e = error || {}; // Supabase 打错和过期回的是同一个 otp_expired：用寄出的时间分
        if (e.code === 'otp_expired') { bad++; return auErr(Date.now() - o.at > AU_EXP - 6e4 ? '这个验证码过期了，按「再寄一次」' : bad > 2 ? '还是不对。按「再寄一次」，用新的那封' : '数字不对，看最新那封信'); } const m = auErrT(e); auErr(m); if (!AU_E[e.code]) auBad('验证码', e); return; }
      store.del('pg.auOtp'); au.how = 'code'; if (o.pw) return auNewPw(data.session, 1); await auFinish(data.session);
    });
    i.oninput = () => { const v = i.value.replace(/\D/g, ''); if (v.length === AU_LEN && v !== last) send(); }; auTap('auDo', send); // 写满 6 个 / iPhone 自动填：不用再按
    auTap('auRe', () => { re.dataset.b = 1; re.disabled = true; re.textContent = '寄着…'; auSend(o.pw, 1).finally(() => { if (at === au.seq && re.isConnected) { delete re.dataset.b; tick(); } }); }); auTap('auPwL', () => auPw()); i.focus();
  }
  function auPw(err) { // 密码。没开寄信：第一次来 = 多写一个名字。开了寄信：只留给来过的人当备用（新的人用验证码）
    const M = AUTH_ON.mail, reg = au.reg && !M;
    auShow(`<h1 class="gl-h1">${M ? '用密码登入' : reg ? '第一次来' : '欢迎回来'}</h1><p class="au-p au-em">${esc(au.email)}</p>
      ${M ? '' : `<div class="au-sg" role="tablist"><button type="button" role="tab" aria-selected="${reg}" id="auR1">我是新的</button><button type="button" role="tab" aria-selected="${!reg}" id="auR0">我来过</button></div>`}
      <input type="email" autocomplete="username" value="${esc(au.email)}" hidden readonly>
      ${reg ? `<input id="auN" maxlength="12" autocomplete="nickname" enterkeyhint="next" aria-label="你的名字" placeholder="你的名字，例如 Jia Kai" value="${esc(au.name || me.name || '')}">` : ''}
      <div class="au-pw"><input id="auP" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" enterkeyhint="go" aria-label="密码" placeholder="${reg ? '想一个密码，最少 8 个字' : '密码'}"><button type="button" id="auEye" aria-label="看密码">看</button></div>
      ${auBtn('auDo', reg ? '开始玩' : '登入')}${reg ? '<p class="au-s">不要用 Gmail 的密码，另外想一个。</p>' : M ? '<button type="button" class="au-l" id="auFg">忘记密码？寄验证码给我</button>' : '<p class="au-s" id="auHelp">忘记密码？叫 Jia Kai 帮你。成绩都还在。</p>'}`, { back: () => { if (auOtp()) return auCode(); au.open = true; auPage(); }, small: 1, d: AUTH_ON.google ? 2 : 1 });
    if (err) auErr(err); const flip = v => { if (au.reg === v) return; if ($('#auN')) au.name = $('#auN').value; au.reg = v; auPw(); }; auTap('auR1', () => flip(true)); auTap('auR0', () => flip(false)); auTap('auFg', b => auBusy(b, () => auSend(1)));
    auTap('auEye', b => { const p = $('#auP'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; b.textContent = on ? '藏' : '看'; });
    auTap('auDo', b => { const nm = reg ? olName($('#auN').value) : '', pw = $('#auP').value; auErr(''); if (reg && !nm) return auErr('写你的名字'); if (reg ? pw.length < 8 : !pw) return auErr(reg ? '密码最少 8 个字' : '写密码'); au.name = nm; auBusy(b, () => auSign(pw)); });
  }
  async function auSign(password) {
    const at = au.seq, A = auClient().auth, email = au.email, inn = () => auRace(A.signInWithPassword({ email, password })); let r;
    if (au.reg && !AUTH_ON.mail) { r = await auRace(A.signUp({ email, password, options: { data: { name: au.name }, emailRedirectTo: auHome() } })); if (at !== au.seq) return;
      const had = r.error ? /user_already_exists|email_exists/.test(r.error.code) || /already registered/i.test(r.error.message) : !r.data.session && r.data.user && r.data.user.identities && !r.data.user.identities.length;
      if (had) { r = await inn(); if (at !== au.seq) return; if (r.error && !netErr(r.error)) { au.reg = false; store.set('pg.auSeen', true); return auPw(r.error.code === 'email_not_confirmed' ? AU_E.email_not_confirmed : AU_E.user_already_exists); } } // 上一次其实成功、只是回条丢了；或者他忘了来过
    } else r = await inn();
    if (at !== au.seq) return; if (r.error) { const m = auErrT(r.error); auErr(!AUTH_ON.mail ? m : r.error.code === 'email_not_confirmed' ? '这个 email 还没确认，先用验证码登入一次' : m === AU_E.invalid_credentials ? m + '。第一次来就用验证码' : m); if (!AU_E[r.error.code] && m !== AU_E.user_already_exists && m !== AU_E.invalid_credentials) auBad('登入', r.error); return; } if (!r.data.session) return auMail();
    au.how = 'pw'; store.set('pg.auMine', r.data.session.user.id); await auFinish(r.data.session);
  }
  function auMail() { // 只有「Confirm email 开着、可是 app 的 mail 开关没开」才会到这里
    auShow(`<h1 class="gl-h1">去信箱看一下</h1><p class="au-p">我们寄了一封确认信去<br><b>${esc(au.email)}</b><br>按信里的链接就好。找不到就看垃圾信。</p>${auBtn('auOk', '我按了，登入')}`, { back: () => auPw(), small: 1 });
    auTap('auOk', () => { au.reg = false; auPw(); });
  }
  function auNewPw(s, skip) { // 忘记密码：验证码对了（或从重设密码的信回来）→ 换新密码。Supabase 换密码会顺便登出别的手机
    const e = esc((s.user && s.user.email) || ''); auShow(`<h1 class="gl-h1">换一个新密码</h1><p class="au-p au-em">${e}</p><input type="email" autocomplete="username" value="${e}" hidden readonly><input id="auP" type="password" autocomplete="new-password" enterkeyhint="go" aria-label="新密码" placeholder="最少 8 个字">${auBtn('auDo', '换好，进去玩')}${skip ? '<button type="button" class="au-l" id="auSk">不用密码，直接进去</button>' : ''}`, { small: 1 }); auTap('auSk', b => auBusy(b, () => auFinish(s)));
    auTap('auDo', b => { const pw = $('#auP').value; if (pw.length < 8) return auErr('密码最少 8 个字'); auBusy(b, async () => { const at = au.seq, { error } = await auRace(auClient().auth.updateUser({ password: pw })); if (at !== au.seq) return; if (error && error.code !== 'same_password') return auErr(auErrT(error)); au.rec = false; store.set('pg.auMine', s.user.id); await auFinish(s); }); });
  }

  // ── 这个 email 以前没有确认过是谁的（Confirm email 关着的时候用密码开的）：真的主人第一次用 Google / 验证码进来时问一次。
  // 不问的话，抢先拿他 email 开账号的人，旧密码一直能用（Supabase 当那个账号已经确认过，接上 Google 也不会拿掉密码）。
  const auWeak = u => { const c = Date.parse(u.created_at), k = Date.parse(u.email_confirmed_at); return (u.identities || []).some(i => i.provider === 'email' && Math.abs(Date.parse(i.created_at) - c) < 2000) && k - c < 2000; }; // 一开就「确认好」= 没有真的确认过。这几个时间是服务器写的，手机改不到
  function auMineP(s, p) {
    const n = p && p.name; auShow(`<h1 class="gl-h1">这个账号是你开的吗</h1><p class="au-p"><b>${esc(s.user.email || '')}</b><br>以前有人用这个 email 和密码开过${n ? `，名字叫 <b class="au-nb">${esc(n)}</b>` : ''}。</p>${auBtn('auYes', '是我开的')}<button type="button" class="gl-btn soft au-w au-gap" id="auNo">不是我</button><p class="au-s">按「不是我」：旧密码马上没用，别的手机会登出。</p>`, { small: 1 });
    const ok = () => { store.set('pg.auMine', s.user.id); };
    auTap('auYes', b => auBusy(b, () => { ok(); return auFinish(s); }));
    auTap('auNo', b => auBusy(b, async () => { const at = au.seq, r = crypto.getRandomValues(new Uint8Array(24)), { error } = await auRace(auClient().auth.updateUser({ password: 'Aa1!' + btoa(String.fromCharCode(...r)) })); if (at !== au.seq) return; if (error) return auErr(auErrT(error)); ok(); if (!n) return auFinish(s); auNameP(s, '', '', async nm => { const r = await auApi('pp_save', { p_name: nm }); if (r.err) return r.err; await auFinish(s); }); }));
  }
  const auHide = e => e.replace(/^(.{1,2})[^@]*/, '$1•••');
  function auOtherP(s, old) { // 用 Google / 验证码进来，可是是另一个 email、没有账号：先问，不然成绩会分成两份
    auShow(`<h1 class="gl-h1">这个 email 是新的</h1><p class="au-p"><b>${esc(s.user.email || '')}</b><br>这台手机上次用 <b>${esc(auHide(old))}</b> 登入，以前的成绩在那边。</p>${auBtn('auOldE', '用回上次那个')}<button type="button" class="gl-btn soft au-w au-gap" id="auNewE">开一个新的</button>`, { small: 1 });
    auTap('auOldE', b => auBusy(b, async () => { const at = au.seq; try { await auRace(auClient().auth.signOut({ scope: 'local' }), 4000); } catch {} if (at !== au.seq) return; auBox.removeItem(NS + AU_K); au.email = old; au.how = ''; au.reg = false; au.open = !/@gmail\.com$/.test(old) || !AUTH_ON.google; auPage(`上次是 ${auHide(old)}，选那一个`); }));
    auTap('auNewE', b => auBusy(b, () => { store.del('pg.auLast'); return auFinish(s); }));
  }

  // 登入好了 → 拿自己的资料；第一次就写名字、接这台手机的成绩
  async function auFinish(s) {
    const at = au.seq, u = s.user, r = await auApi('pp_me'); if (at !== au.seq) return;
    if (r.err) { auShow(`<h1 class="gl-h1">差一点</h1><p class="au-p">登入好了，可是拿不到你的资料。</p>${auBtn('auAg', '再试一次')}${auLbOff()}`, { small: 1 }); auTap('auLb', auQuit); auErr(r.err); auBad('拿资料', r.err); auTap('auAg', b => auBusy(b, () => auFinish(s))); return; }
    const now = !(r.data && r.data.pid) && Date.parse(u.last_sign_in_at) - Date.parse(u.created_at) < AU_EXP; // 刚刚才开的账号（收验证码时开的）：就是他自己，不用问
    if (auWeak(u) && !now && au.how !== 'pw' && store.get('pg.auMine', '') !== u.id) return auMineP(s, r.data);
    const last = store.get('pg.auLast', ''); if ((!r.data || !r.data.pid) && au.how !== 'pw' && last && u.email && last !== u.email.toLowerCase()) return auOtherP(s, last);
    if (!r.data || !r.data.pid) { const g = u.user_metadata || {}, n = olName(au.name || g.name || ''); return au.name ? auMake(s, n) : auNameP(s, n || olName(me.name || g.full_name || '')); }
    let p = r.data; const ph = store.get('pg.pid', ''), mark = u.id + '|' + ph;
    if (ph && ph !== p.pid && store.get('pg.auLinked', '') !== mark) { const q = await auApi('pp_link', { p_pid: ph }); if (at !== au.seq) return; if (!q.err) { p = q.data; store.set('pg.auLinked', mark); if (q.data.taken) fx.toast('这台手机以前的成绩在另一个账号，没有接过来', 6000); else if (q.data.full) fx.toast('这个账号已经接了 6 台手机，这台以前的成绩没有接过来', 6000); } } // 第二台手机：原来的成绩也接过来。不成功不挡他玩，下次再试
    await auOldTry(s, p);
  }
  async function auMake(s, name) {
    const at = au.seq, r = await auApi('pp_start', { p_name: name, p_ch: me.ch || '', p_cv: me.cv == null ? null : me.cv, p_pid: store.get('pg.pid', null) }); if (at !== au.seq) return;
    if (r.err) { auNameP(s, name, r.err, null, r.net); if (r.net || r.srv) auBad('开账号', r.err); return; } store.set('pg.auLinked', s.user.id + '|' + store.get('pg.pid', '')); if (r.data.taken) fx.toast('这台手机以前的成绩已经接给别人了，给你一个新的', 6000); await auOldTry(s, r.data);
  }
  function auNameP(s, name, err, save, out) { // Google / 验证码来的人，或名字有人用了。save = 账号已经有了，只是换名字（回错误的一句，或没有）
    auShow(`<h1 class="gl-h1">大家怎么叫你</h1><p class="au-p">朋友在大厅看到的名字。</p><input id="auN" maxlength="12" autocomplete="nickname" enterkeyhint="go" aria-label="你的名字" placeholder="例如 Jia Kai" value="${esc(name || '')}">${auBtn('auDo', '进去玩')}${out ? auLbOff() : ''}`, { small: 1 }); auTap('auLb', auQuit);
    if (err) auErr(err); auTap('auDo', b => { const n = olName($('#auN').value); if (!n) return auErr('写你的名字'); au.name = n; auBusy(b, async () => { if (!save) return auMake(s, n); const at = au.seq, e = await save(n); if (e && at === au.seq) auErr(e); }); });
  }
  async function auOldTry(s, p) { // 这台手机登入着旧的名字户口：先用手机里的钥匙接，不行才问旧密码
    const a0 = store.get('pg.acct0', null), a = store.get('pg.acct', null) || (a0 && (!a0.by || a0.by === s.user.id) ? a0 : null); if (p.old || !a || !a.token || store.get('pg.auSkip', '') === s.user.id) return auDone(s, p);
    const at = au.seq, r = await auApi('pp_link_old', { p_token: a.token }); if (at !== au.seq) return; if (!r.err && r.data && r.data.old) return auDone(s, r.data); if (r.net) return auDone(s, p); // 没网络：下次再接
    auOldP(s, p, a.name, () => { store.set('pg.auSkip', s.user.id); auDone(s, p); });
  }
  function auOldP(s, p, name, skip) {
    auShow(`<h1 class="gl-h1">接回以前的成绩</h1><p class="au-p">写以前的名字户口和密码，那边的成绩就跟着这个账号。</p><input id="auN" maxlength="12" autocapitalize="none" autocomplete="off" aria-label="旧户口的名字" placeholder="旧户口的名字" value="${esc(name || '')}"><input id="auP" type="password" autocomplete="off" enterkeyhint="go" aria-label="旧密码" placeholder="旧密码">${auBtn('auDo', '接过来')}<button type="button" class="au-l" id="auSk">先不要</button>`, { small: 1 });
    auTap('auSk', skip); auTap('auDo', b => { const n = $('#auN').value.trim(), pw = $('#auP').value; if (!n || !pw) return auErr('写名字和密码'); auBusy(b, async () => { const at = au.seq, r = await auApi('pp_link_old', { p_name: n, p_pw: pw }); if (at !== au.seq) return; if (r.err) return auErr(r.err); if (!r.data.old) return auErr('接不到，等一下再试'); fx.toast('以前的成绩接回来了'); auDone(s, r.data); }); });
  }
  function auDone(s, p) {
    auApply(s.user.id, s.user.email || '', p); au.seq++; au.name = au.how = au.typo = ''; au.open = false; store.del('pg.auOtp'); ui.page = null; sfx.ok(); auLeave(() => auGoOn());
  }
  function auGoOn() { // 登入好：接着做他本来要做的事
    const g = store.get('pg.auGo', null), fresh = g && au.back && Date.now() - g.at < 18e5; store.del('pg.auGo'); const cd = au.go ? '' : au.chal; au.go = null; au.chal = '';
    if (fresh && g.mk) { au.next = null; au.back = false; return createRoom({ game: GAMES[g.mk.game] ? g.mk.game : '', pub: !!g.mk.pub }); } au.back = false; // 去 Google 之前按了「开房间」
    if (fresh && /^\?[\w=&-]{1,80}$/.test(g.q || '') && !location.search) { history.replaceState(null, '', location.pathname + g.q); if (!auRoom()) return location.reload(); } // 去 Google 之前是要进哪间房（别的链接，例如挑战：重开一次照原来的路走）
    const f = cd && !location.search && chAvail() ? () => chOpen(cd) : au.next || (() => home()); au.next = null; au.inv = ''; f();
  }

  // ── 每次打开 app（MAIN 叫）。go = 原本要做的事 ──
  function auClean() { // 取消 Google / 登入失败回来：错误写在网址的 ? 和 # 两边。要在登入工具开之前拿掉：留着的话每次重开它都当成登入失败，把人登出；而且 ? 不是空的，就不会带他去原本的房间 / 挑战
    if (!/[?&#]error(_code|_description)?=/.test(location.search + auHash())) return; const s = new URLSearchParams(location.search); for (const k of ['error', 'error_code', 'error_description', 'sb']) s.delete(k); const t = s.toString(); history.replaceState(null, '', location.pathname + (t ? '?' + t : ''));
  }
  function auBoot(go) {
    if (!auOn()) return go(); const had = auWear(), was = store.get('pg.auGo', null); au.back = !!was && Date.now() - was.at < 18e5; const hs = auHash(), bk = auBack() || /[?&]error(_code|_description)?=/.test(location.search); auClean(); if (had && auMe().email) store.set('pg.auLast', auMe().email); // back：去了 Google / 信箱、页重开过，要接着做原本的事
    if (!bk) { if (had) { auClient(); setTimeout(auFresh, 1500); return go(); } // 登入着：马上进去，后面慢慢对资料
      if (/[?&]chal=/.test(location.search)) return go(); // 挑战的链接：chal.js 自己会叫登入，还会写是谁叫你的
      if (auGuest()) return go(); const r = auRoom(); au.next = () => { if (r) joinRoom(r); else go(); }; au.go = r ? { room: r } : null; return auAsk(au.back && was.g ? 'Google 还没登入好，再按一次，或者用 email' : ''); } // 没登入：一打开就叫你登入，不用自己去「我」那边找（Jia Kai 2026-12-25）。按返回可以先看大厅，下次打开再叫
    const q = new URLSearchParams(hs.slice(1)); au.back = true; // 从 Google / 信里的链接回来
    au.next = () => { const r = auRoom(); if (r) joinRoom(r); else go(); }; auClient(); const run = () => { auWait('登入中'); const at = au.seq;
    auSess(1).then(s => { if (at !== au.seq) return; if (/^#.*(error|access_token)/.test(auHash())) history.replaceState(null, '', location.pathname + location.search);
      if (s === AU_SLOW) { if (had) { au.next = null; ui.page = null; return go(); } return auSlow(run); } // 太慢：登入着的先进大厅；还没登入的给他重试
      if (s && au.rec) return auNewPw(s); if (s) return auFinish(s);
      if (had) { au.next = null; ui.page = null; return go(); } const e = q.get('error_code') || ''; auPage(AU_E[e] || '登入没有成功，再试一次'); }); }; run();
  }
  function auAsk(err) { // 要登入了。上次登入到一半（写名字之前关掉）：接着做，不用再打密码
    if (ui.page === 'auth') return; if (!auKept()) return auOtp() ? auCode() : auPage(err);
    const run = () => { auWait('打开中'); const at = au.seq; auSess(1).then(s => { if (at !== au.seq) return; if (s === AU_SLOW) return auSlow(run); if (s) auFinish(s); else if (auOtp()) auCode(); else auPage(err); }); }; run();
  }
  async function auFresh() { // 登入着的人：看看别的手机有没有改过名字 / 人物。没网络就算了
    const u = auUser(); if (!u) return; const s = await auSess(); if (!s) return void (auKept() || auGone()); if (s.user.id !== u.id || code && S && S.phase === 'play') return;
    await auFaceGo(); const face = me.ch + '|' + me.cv, r = await auApi('pp_me'), n = auUser(); if (face !== me.ch + '|' + me.cv || /* 正在换人物：不要盖回旧的 */ r.err || !r.data || !r.data.pid || !n || n.id !== s.user.id) return; if (r.data.pid !== me.id && code) return; const id0 = me.id, was = me.name + me.ch + me.cv + me.id; auApply(s.user.id, s.user.email || '', r.data); olSync(); if (was !== me.name + me.ch + me.cv + me.id && shAlive() && !ov.firstChild) shFace(id0 === me.id);
  }
  // 登入之后排行榜用新的函数：同一个人几个号码加在一起。包一层，叫的人不用改
  if (auOn()) { const f = sb.rpc.bind(sb), M = { party_stat_board: 'pp_stat_board', party_match_board: 'pp_match_board' }; sb.rpc = (n, ...x) => (/^party_(stat|match)_add$/.test(n) && auUser() ? auClient().rpc(n, ...x) : f(M[n] || n, ...x)); } // 登入着的人：用自己的登入送成绩
  const AUTH = {
    get on() { return auOn(); }, get guest() { return auGuest(); }, client: auClient, // guest = 没登入，可是登入坏了、选了先直接玩（照旧写名字）
    user() { const u = auUser(); return u ? { id: u.id, name: u.name, email: u.email } : null; },
    async ready() { if (!auOn()) return null; if (!auUser()) await auSess(); return AUTH.user(); },
    need(cb, o = {}) { if (!auOn() || auUser()) return cb(); au.next = cb; au.go = o.go || null; au.inv = o.inv || ''; au.back = false; /* 现在要做的比之前记住的新 */ auAsk(); },
    gate(cb, go) { if (!auOn() || auUser() || auGuest()) return false; AUTH.need(cb, { go }); return true; }, // 进房间 / 开房间的门：true = 挡住了，登入好会再叫 cb。go = { room } 或 { mk: { game, pub } }：去 Google 会重开页，靠它记得要做什么
    async save(o) { const u = auUser(); if (!u) return { err: '要先登入' }; const a = {}; if (o.name != null) a.p_name = o.name; if (o.ch != null) { a.p_ch = o.ch; a.p_cv = o.cv == null ? null : o.cv; } const r = await auApi('pp_save', a); if (r.err) return r; if (auMe() && auMe().id === u.id) { auApply(u.id, u.email, r.data); olSync(); } return {}; },
    hasOld() { const u = auUser(); return !!(u && u.old); },
    linkOld() { const u = auUser(); if (!u) return; au.next = null; auSess().then(s => { if (!s) return fx.toast('网络不通，等一下再试'); const back = () => { au.seq++; ui.page = null; home(); }, a = store.get('pg.acct0', null); auOldP(s, null, a && (!a.by || a.by === s.user.id) ? a.name : '', back); }); },
    face() { const u = auMe(); if (!auUser() || (!auFaceQ(u.id) && u.ch === me.ch && (u.cv ?? null) === (me.cv ?? null))) return; store.set('pg.faceQ', { id: u.id, ch: me.ch, cv: me.cv ?? null, at: Date.now() }); clearTimeout(au.ft); au.ft = setTimeout(auFaceGo, 800); }, // 换了人物：存去账号，别的手机也跟着。没存到：网络回来、回到 app、下次打开再存
    faceNow: auFaceGo, facing() { const u = auUser(); return !!(u && auFaceQ(u.id)); }, fresh: () => auFresh(),
    async logout() { // 画面马上回登入页；没网络也要登得出。回 false = 他选了先不登出
      const c = auClient(); const left = () => { const u = auUser(); return u ? chDraft.all().filter(d => d.u === u.id) : []; };
      if (left().length) { // 还有做了没送出去的运动：先送。送不到就讲清楚，不然他在别的手机登入会以为不见了
        if (au.lo) return false; au.lo = 1; fx.toast('先把刚才的运动送出去…'); try { await auRace(chSess().then(() => chFlush()), 5000); } finally { au.lo = 0; }
        const n = left().length; if (n && !confirm(`还有 ${n} 次运动没送出去（网络不通）。\n登出的话先留在这台手机，要在这台手机再登入你的户口才会送，挑战过了半夜 12 点就不算那天。\n还是要登出？`)) return false;
      }
      auClear(); store.del('pg.faceQ'); me.ch = CHARS.filter(x => x !== me.ch)[Math.floor(Math.random() * (CHARS.length - 1))] || me.ch; me.cv = null; store.set('pg.ch', me.ch); store.set('pg.cv', null); /* 人物是账号的：不要留给下一个用这台手机开新户口的人。自己再登入会拿回来 */ admin.pw = ''; try { localStorage.removeItem('jkp_pw'); } catch {} /* 超级密码也不留给下一个用这台手机的人 */ try { sessionStorage.removeItem('pg.auGuest'); } catch {} store.del('pg.lastRoom'); store.del('pg.name'); me.name = ''; au.reg = au.open = false; store.del('pg.auOtp'); store.del('pg.auGo'); au.next = au.go = null; if (code) leaveRoom(); history.replaceState(null, '', location.pathname); auPage();
      await auBye(c);
    },
  };
