  // ═════════ 👤 登入：email / Google，登入一次就一直记住（2026-12-25）═════════
  // 开关全关 = 跟以前一样（自己写名字 + jk_login 旧户口），连登入工具都不会开。开之前要做的事：docs/social_setup.md。SQL：docs/social_sql_draft.sql。
  const AUTH_ON = {
    on: true,      // 登入开着：一打开没登入就叫登入（2026-12-25 对全部人开）。出事就改 false，马上变回以前（写名字就玩）
    must: true,    // 要登入才能进房间（Jia Kai 2026-12-25：「不要给他们这样方便，不然没有 data」）。登入真的坏掉（服务器回错误、没反应）才出现「先直接玩」，看 auBad
    google: false, // 「用 Google 登入」按钮。Supabase 和 Google 都设定好才改 true
    mail: false,   // 寄得到信给外面的人（自己的 SMTP 设定好）。没有的话不显示「忘记密码」：Supabase 自带的寄信只寄给 project 里面的人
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
  const au = { cl: null, seq: 0, next: null, go: null, inv: '', email: '', reg: !store.get('pg.auSeen', false), rec: false, name: '', p: null };
  const auHash = () => String(location.hash || ''), auBack = () => /[#&](access_token|error|error_code|error_description)=/.test(auHash());
  function auClient() {
    if (au.cl) return au.cl; au.rec = /[#&]type=recovery/.test(auHash()) && /access_token=/.test(auHash());
    au.cl = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: NS + AU_K } });
    au.cl.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') au.rec = true; if (ev === 'SIGNED_OUT') setTimeout(auGone, 0); }); // 里面不可以直接叫 supabase（会互相等）
    return au.cl;
  }
  const auKept = () => { try { return !!localStorage.getItem(NS + AU_K); } catch { return false; } };
  // 网络很慢时 supabase 的 getSession 会自己等约 30 秒：最多等 AU_T。tell = 要知道是「太慢」(AU_SLOW) 还是「没有登入」(null)；不管哪个都不清掉存着的登入
  const AU_SLOW = { slow: 1 }, AU_T = () => window.__auT || 6000;
  async function auSess(tell) { try { const r = await auRace(auClient().auth.getSession(), AU_T()); if (r && r.error && r.error.message === 'timeout') return tell ? AU_SLOW : null; return (r && r.data && r.data.session) || null; } catch { return null; } }
  // 真的登出了（自己按、别的分页按、服务器说这个登入作废了）。没网络不会到这里：钥匙还在手机，就当还登入着
  function auGone() {
    if (auKept() || !auMe()) return; if (code) { store.del('pg.me'); store.del('pg.acct'); /* me.id 先不动：换了这局就认不出他 */ fx.toast('登入过期了，这局玩完再登入一次'); return; } auClear(); if (ui.page === 'auth') return; const sh = shAlive(); if (sh) { home(); fx.toast('登入过期了，再登入一次'); }
  }
  function auClear() { store.del('pg.me'); store.del('pg.acct'); acct = null; admin.ok = false; admin.byAcct = false; me.id = store.get('pg.pid') || me.id; }
  function auApply(id, email, p) { // p = 服务器的 pp_view
    const o = p.old && p.old.token && String(p.old.id) === p.pid ? p.old : null;
    store.set('pg.me', { id, email, name: p.name, pid: p.pid, ch: p.ch || '', cv: p.cv, old: o ? 1 : 0 });
    { const a = store.get('pg.acct', null); if (a && (!o || a.id !== o.id)) store.set('pg.acct0', a); } // 这台手机本来登入着旧户口、还没接：先收好，等他接
    acct = o; if (o) { store.set('pg.acct', o); store.del('pg.acct0'); } else store.del('pg.acct');
    auWear(); if (p.ch && chxKey[p.ch]) { me.ch = p.ch; me.cv = p.cv == null ? null : p.cv; store.set('pg.ch', me.ch); store.set('pg.cv', me.cv); }
    store.set('pg.name', me.name); store.set('pg.auSeen', true); if (acct) adminAuto();
  }
  function auWear() { const u = auUser(); if (!u) return false; me.id = u.pid; me.name = u.name; return true; }

  const auRace = (p, ms = 15000) => { let t; return Promise.race([Promise.resolve(p).catch(e => ({ data: null, error: { message: String(e) } })), new Promise(r => (t = setTimeout(() => r({ data: null, error: { message: 'timeout' } }), ms)))]).finally(() => clearTimeout(t)); };
  async function auApi(fn, a) { // 回 { data } 或 { err: 看得懂的一句, net }
    const { data, error } = await auRace(auClient().rpc(fn, a || {}), 9000); if (!error) return { data }; const m = String(error.message || '');
    if (/[一-龥]/.test(m)) return { err: m.replace(/^.*?:\s*(?=[一-龥])/, '') }; return netErr(error) ? { err: '网络不通，等一下再试', net: 1 } : { err: '服务器出错，等一下再试', srv: 1 };
  }
  const AU_E = { user_already_exists: '这个 email 注册过了，直接写密码登入', email_exists: '这个 email 注册过了，直接写密码登入', invalid_credentials: 'email 或密码不对', email_not_confirmed: '还没确认 email，去信箱按链接', weak_password: '密码太简单，换长一点的', same_password: '跟旧密码一样，换一个', validation_failed: 'email 写得不对', email_address_invalid: 'email 写得不对', over_request_rate_limit: '试太多次了，等几分钟', over_email_send_rate_limit: '寄信太多了，等一小时再试', email_address_not_authorized: '现在寄不出信，告诉 Jia Kai', signup_disabled: '现在不开放注册', otp_expired: '这个链接过期了，再寄一次', session_expired: '登入过期了，再登入一次' };
  const auErrT = e => AU_E[e.code] || (/already registered/i.test(e.message) ? AU_E.user_already_exists : /invalid login/i.test(e.message) ? AU_E.invalid_credentials : netErr(e) ? '网络不通，等一下再试' : '登入不到，等一下再试');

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
    const at = au.seq, box = cv.parentElement, W = box.clientWidth, H = box.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!W || !H) return;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); const g = cv.getContext('2d'), k = Math.max(W / 390, H / 330), ox = (W - 390 * k) / 2, oy = H - 330 * k; let i = 0;
    const go = () => { if (at !== au.seq || !cv.isConnected || i >= AU_CAST.length) return; const [w, x, h, y, an] = AU_CAST[i++]; try { g.setTransform(d, 0, 0, d, 0, 0); chx2(g, chxKey[w] ? w : '🦊', ox + x * k, oy + y * k, h * k, { anim: CHX_AN[an] ? an : 'wave', t: 0.55, view: 'front' }); } catch (e) { console.warn('auth cast', e); } setTimeout(go, 0); }; go();
  }
  let auRz = 0; window.addEventListener('resize', () => { clearTimeout(auRz); auRz = setTimeout(() => { const c = ui.page === 'auth' && app.querySelector('.au-hero canvas'); if (c && (Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) > 0.02)) auPaint(c); }, 180); }); // 转手机 / 键盘开了：比例变了才重画
  function auShow(html, o = {}) {
    au.seq++; joinN++; if (code) leaveRoom(true); uiGlass(true); ui.page = 'auth'; app.className = ''; invalidate(); ov.innerHTML = '';
    app.innerHTML = `<div class="au ${o.small ? 'sm' : ''}"><div class="au-hero">${auScene()}<canvas></canvas></div><form class="au-b" novalidate>${o.back ? '<button type="button" class="au-bk" id="auBk" aria-label="回去"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' : ''}${html}</form></div>`;
    window.scrollTo(0, 0); const cv = app.querySelector('.au-hero canvas'), at = au.seq; requestAnimationFrame(() => { if (at === au.seq) auPaint(cv); });
    app.querySelector('form').onsubmit = e => { e.preventDefault(); const b = app.querySelector('.au [data-go]'); if (b) b.click(); }; // 键盘的「前往」= 按大按钮
    if (o.back) auTap('auBk', o.back); return au.seq;
  }
  const auTap = (id, f) => { const e = $('#' + id); if (e) e.onclick = ev => { ev.preventDefault(); sfx.unlock(); sfx.tap(); f(e); }; };
  const auErr = t => { const e = $('#auErr'); if (e) e.textContent = t || ''; if (t) sfx.err(); };
  async function auBusy(b, f) { if (!b || b.disabled) return; const t = b.innerHTML; b.disabled = true; b.innerHTML = '等一下…'; try { return await f(); } finally { if (b.isConnected) { b.disabled = false; b.innerHTML = t; } } }
  const auBtn = (id, t) => `<p class="au-err" id="auErr" role="alert"></p><button class="gl-btn au-w" id="${id}" data-go>${t}</button>`;
  const auWait = t => auShow(`<h1 class="gl-h1">${t}</h1><p class="au-p">一下就好。</p>`);
  function auSlow(again) { auShow(`<h1 class="gl-h1">网络很慢</h1><p class="au-p">还没连上。你的登入还在，不用再打密码。</p>${auBtn('auAg', '再试一次')}<button type="button" class="au-l" id="auLb">先回大厅</button>`, { back: auQuit }); auTap('auAg', again); auTap('auLb', auQuit); }
  const auWeb = () => /FBAN|FBAV|Instagram|Line\/|MicroMessenger|; wv\)/i.test(navigator.userAgent); // 别的 app 里面的小浏览器：Google 不给登入
  const auRoom = () => { const r = (new URLSearchParams(location.search).get('room') || '').toUpperCase(); return /^[A-Z]{4}$/.test(r) ? r : ''; };
  const auHome = () => location.origin + location.pathname;

  const auSkip = () => { try { sessionStorage.setItem('pg.auGuest', '1'); } catch {} auQuit(); };
  const auQuit = () => { au.seq++; au.next = au.go = null; au.inv = ''; ui.page = null; store.del('pg.auGo'); if (/[?&]chal=/.test(location.search)) history.replaceState(null, '', location.pathname); home(); }; // 先不登入：回大厅看看
  function auPage(err) { // 第 1 步：Google 或 email
    const g = AUTH_ON.google && !auWeb(), rm = au.go ? au.go.room || '' : '', inv = rm && rm !== HALL;
    auShow(`<h1 class="gl-h1">${inv ? '朋友在等你' : au.inv ? '朋友叫你一起挑战' : '进来找朋友玩'}</h1><p class="au-p">${inv ? `登入好就直接进房间 ${esc(rm)}。` : au.inv ? '登入后先看条件，再决定要不要加入。' : '大厅里看到谁在线，一起玩游戏，一起挑战。'}</p>
      ${g ? `<button type="button" class="gl-btn soft au-w" id="auGg">${AU_G}用 Google 登入</button><div class="au-or">或者用 email</div>` : ''}
      <input id="auE" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" enterkeyhint="next" aria-label="email" placeholder="you@gmail.com" value="${esc(au.email)}">
      ${auBtn('auNx', '下一步')}<p class="au-s">登入一次就好，下次打开就在。${AUTH_ON.google && !g ? '想用 Google：右上角选「用浏览器打开」。' : ''}</p>${AUTH_ON.must && !au.bad ? '' : `<button type="button" class="au-l" id="auSkp">${au.bad ? '登入坏了，这次先直接玩' : '先不登入，直接玩'}</button>`}${navigator.onLine === false ? '<button type="button" class="au-l" id="auOff">没网？离线玩</button>' : ''}`, { back: auQuit });
    if (err) auErr(err); auTap('auOff', () => offSet(true)); auTap('auSkp', auSkip);
    auTap('auNx', () => { const e = $('#auE').value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return auErr('email 写得不对'); au.email = e; auPw(); });
    auTap('auGg', b => auBusy(b, async () => { const o = au.back && store.get('pg.auGo', null); /* 上次按了取消、再试：还是去原来那里 */ store.set('pg.auGo', { ...(o || { q: au.go && au.go.room ? '?room=' + au.go.room : /[?&]chal=/.test(location.search) ? location.search : '', mk: (au.go && au.go.mk) || null }), at: Date.now() }); const { error } = await auRace(auClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: auHome() } })); if (error) { auErr('Google 登入开不了，先用 email'); auBad('Google', error); } }));
  }
  function auPw(err) { // 第 2 步：密码。第一次来 = 多写一个名字
    const reg = au.reg;
    auShow(`<h1 class="gl-h1">${reg ? '第一次来' : '欢迎回来'}</h1><p class="au-p au-em">${esc(au.email)}</p>
      <div class="au-sg" role="tablist"><button type="button" role="tab" aria-selected="${reg}" id="auR1">我是新的</button><button type="button" role="tab" aria-selected="${!reg}" id="auR0">我来过</button></div>
      <input type="email" autocomplete="username" value="${esc(au.email)}" hidden readonly>
      ${reg ? `<input id="auN" maxlength="12" autocomplete="nickname" enterkeyhint="next" aria-label="你的名字" placeholder="你的名字，例如 Jia Kai" value="${esc(au.name || me.name || '')}">` : ''}
      <div class="au-pw"><input id="auP" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" enterkeyhint="go" aria-label="密码" placeholder="${reg ? '想一个密码，最少 8 个字' : '密码'}"><button type="button" id="auEye" aria-label="看密码">看</button></div>
      ${auBtn('auDo', reg ? '开始玩' : '登入')}${reg ? '<p class="au-s">不要用 Gmail 的密码，另外想一个。</p>' : AUTH_ON.mail ? '<button type="button" class="au-l" id="auFg">忘记密码</button>' : '<p class="au-s">忘记密码就找 Jia Kai。</p>'}`, { back: () => auPage(), small: 1 });
    if (err) auErr(err); const flip = v => { if (au.reg === v) return; if ($('#auN')) au.name = $('#auN').value; au.reg = v; auPw(); }; auTap('auR1', () => flip(true)); auTap('auR0', () => flip(false)); auTap('auFg', auForgot);
    auTap('auEye', b => { const p = $('#auP'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; b.textContent = on ? '藏' : '看'; });
    auTap('auDo', b => { const nm = reg ? olName($('#auN').value) : '', pw = $('#auP').value; auErr(''); if (reg && !nm) return auErr('写你的名字'); if (reg ? pw.length < 8 : !pw) return auErr(reg ? '密码最少 8 个字' : '写密码'); au.name = nm; auBusy(b, () => auSign(pw)); });
  }
  async function auSign(password) {
    const at = au.seq, A = auClient().auth, email = au.email, inn = () => auRace(A.signInWithPassword({ email, password })); let r;
    if (au.reg) { r = await auRace(A.signUp({ email, password, options: { data: { name: au.name }, emailRedirectTo: auHome() } })); if (at !== au.seq) return;
      const had = r.error ? /user_already_exists|email_exists/.test(r.error.code) || /already registered/i.test(r.error.message) : !r.data.session && r.data.user && r.data.user.identities && !r.data.user.identities.length;
      if (had) { r = await inn(); if (at !== au.seq) return; if (r.error && !netErr(r.error)) { au.reg = false; store.set('pg.auSeen', true); return auPw(r.error.code === 'email_not_confirmed' ? AU_E.email_not_confirmed : AU_E.user_already_exists); } } // 上一次其实成功、只是回条丢了；或者他忘了来过
    } else r = await inn();
    if (at !== au.seq) return; if (r.error) { const m = auErrT(r.error); auErr(m); if (!AU_E[r.error.code] && m !== AU_E.user_already_exists && m !== AU_E.invalid_credentials) auBad('登入', r.error); return; } if (!r.data.session) return auMail('confirm');
    await auFinish(r.data.session);
  }
  function auMail(why) {
    auShow(`<h1 class="gl-h1">去信箱看一下</h1><p class="au-p">${why === 'confirm' ? '我们寄了一封确认信去' : '如果这个 email 有账号，会收到一封改密码的信：'}<br><b>${esc(au.email)}</b><br>按信里的链接就好。找不到就看垃圾信。</p>${auBtn('auOk', why === 'confirm' ? '我按了，登入' : '知道了')}`, { back: () => auPw(), small: 1 });
    auTap('auOk', () => { au.reg = false; auPw(); });
  }
  const auForgot = () => auBusy($('#auFg'), async () => { const at = au.seq, { error } = await auRace(auClient().auth.resetPasswordForEmail(au.email, { redirectTo: auHome() })); if (at !== au.seq) return; if (error) return auErr(auErrT(error)); auMail('reset'); });
  function auNewPw(s) { // 从「忘记密码」的信回来
    auShow(`<h1 class="gl-h1">换一个新密码</h1><p class="au-p">${esc((s.user && s.user.email) || '')}</p><input type="email" autocomplete="username" value="${esc((s.user && s.user.email) || '')}" hidden readonly><input id="auP" type="password" autocomplete="new-password" enterkeyhint="go" aria-label="新密码" placeholder="最少 8 个字">${auBtn('auDo', '换好，进去玩')}`, { small: 1 });
    auTap('auDo', b => { const pw = $('#auP').value; if (pw.length < 8) return auErr('密码最少 8 个字'); auBusy(b, async () => { const at = au.seq, { error } = await auRace(auClient().auth.updateUser({ password: pw })); if (at !== au.seq) return; if (error && error.code !== 'same_password') return auErr(auErrT(error)); au.rec = false; await auFinish(s); }); });
  }

  // 登入好了 → 拿自己的资料；第一次就写名字、接这台手机的成绩
  async function auFinish(s) {
    const at = au.seq, u = s.user, r = await auApi('pp_me'); if (at !== au.seq) return;
    if (r.err) { auShow(`<h1 class="gl-h1">差一点</h1><p class="au-p">登入好了，可是拿不到你的资料。</p>${auBtn('auAg', '再试一次')}`, { small: 1 }); auErr(r.err); auBad('拿资料', r.err); auTap('auAg', b => auBusy(b, () => auFinish(s))); return; }
    if (!r.data || !r.data.pid) { const g = u.user_metadata || {}, n = olName(au.name || g.name || ''); return au.name ? auMake(s, n) : auNameP(s, n || olName(me.name || g.full_name || '')); }
    let p = r.data; const ph = store.get('pg.pid', ''), mark = u.id + '|' + ph;
    if (ph && ph !== p.pid && store.get('pg.auLinked', '') !== mark) { const q = await auApi('pp_link', { p_pid: ph }); if (at !== au.seq) return; if (!q.err) { p = q.data; store.set('pg.auLinked', mark); } } // 第二台手机：原来的成绩也接过来。不成功不挡他玩，下次再试
    await auOldTry(s, p);
  }
  async function auMake(s, name) {
    const at = au.seq, r = await auApi('pp_start', { p_name: name, p_ch: me.ch || '', p_cv: me.cv == null ? null : me.cv, p_pid: store.get('pg.pid', null) }); if (at !== au.seq) return;
    if (r.err) { auNameP(s, name, r.err); if (r.net || r.srv) auBad('开账号', r.err); return; } store.set('pg.auLinked', s.user.id + '|' + store.get('pg.pid', '')); if (r.data.taken) fx.toast('这台手机以前的成绩已经接给别人了，给你一个新的', 6000); await auOldTry(s, r.data);
  }
  function auNameP(s, name, err) { // Google 来的人，或名字有人用了
    auShow(`<h1 class="gl-h1">大家怎么叫你</h1><p class="au-p">朋友在大厅看到的名字。</p><input id="auN" maxlength="12" autocomplete="nickname" enterkeyhint="go" aria-label="你的名字" placeholder="例如 Jia Kai" value="${esc(name || '')}">${auBtn('auDo', '进去玩')}`, { small: 1 });
    if (err) auErr(err); auTap('auDo', b => { const n = olName($('#auN').value); if (!n) return auErr('写你的名字'); au.name = n; auBusy(b, () => auMake(s, n)); });
  }
  async function auOldTry(s, p) { // 这台手机登入着旧的名字户口：先用手机里的钥匙接，不行才问旧密码
    const a = store.get('pg.acct', null) || store.get('pg.acct0', null); if (p.old || !a || !a.token || store.get('pg.auSkip', '') === s.user.id) return auDone(s, p);
    const at = au.seq, r = await auApi('pp_link_old', { p_token: a.token }); if (at !== au.seq) return; if (!r.err && r.data && r.data.old) return auDone(s, r.data); if (r.net) return auDone(s, p); // 没网络：下次再接
    auOldP(s, p, a.name, () => { store.set('pg.auSkip', s.user.id); auDone(s, p); });
  }
  function auOldP(s, p, name, skip) {
    auShow(`<h1 class="gl-h1">接回以前的成绩</h1><p class="au-p">写以前的名字户口和密码，那边的成绩就跟着这个账号。</p><input id="auN" maxlength="12" autocapitalize="none" autocomplete="off" aria-label="旧户口的名字" placeholder="旧户口的名字" value="${esc(name || '')}"><input id="auP" type="password" autocomplete="off" enterkeyhint="go" aria-label="旧密码" placeholder="旧密码">${auBtn('auDo', '接过来')}<button type="button" class="au-l" id="auSk">先不要</button>`, { small: 1 });
    auTap('auSk', skip); auTap('auDo', b => { const n = $('#auN').value.trim(), pw = $('#auP').value; if (!n || !pw) return auErr('写名字和密码'); auBusy(b, async () => { const at = au.seq, r = await auApi('pp_link_old', { p_name: n, p_pw: pw }); if (at !== au.seq) return; if (r.err) return auErr(r.err); if (!r.data.old) return auErr('接不到，等一下再试'); fx.toast('以前的成绩接回来了'); auDone(s, r.data); }); });
  }
  function auDone(s, p) {
    auApply(s.user.id, s.user.email || '', p); au.seq++; au.name = ''; ui.page = null; sfx.ok();
    const g = store.get('pg.auGo', null), fresh = g && Date.now() - g.at < 18e5; store.del('pg.auGo'); au.go = null;
    if (fresh && g.mk && au.back) { au.next = null; au.back = false; return createRoom({ game: GAMES[g.mk.game] ? g.mk.game : '', pub: !!g.mk.pub }); } au.back = false; // 去 Google 之前按了「开房间」
    if (fresh && /^\?[\w=&-]{1,80}$/.test(g.q || '') && !location.search) { history.replaceState(null, '', location.pathname + g.q); if (!auRoom()) return location.reload(); } // 去 Google 之前是要进哪间房（别的链接，例如挑战：重开一次照原来的路走）
    const f = au.next || (() => home()); au.next = null; au.inv = ''; f();
  }

  // ── 每次打开 app（MAIN 叫）。go = 原本要做的事 ──
  function auBoot(go) {
    if (!auOn()) return go(); const had = auWear();
    if (!auBack()) { if (had) { auClient(); setTimeout(auFresh, 1500); return go(); } // 登入着：马上进去，后面慢慢对资料
      if (/[?&]chal=/.test(location.search)) return go(); // 挑战的链接：chal.js 自己会叫登入，还会写是谁叫你的
      if (auGuest()) return go(); const r = auRoom(); au.next = () => { if (r) joinRoom(r); else go(); }; au.go = r ? { room: r } : null; return auAsk(); } // 没登入：一打开就叫你登入，不用自己去「我」那边找（Jia Kai 2026-12-25）。按返回可以先看大厅，下次打开再叫
    const q = new URLSearchParams(auHash().slice(1)); au.back = true; // 从 Google / 信里的链接回来
    au.next = () => { const r = auRoom(); if (r) joinRoom(r); else go(); }; auClient(); const run = () => { auWait('登入中'); const at = au.seq;
    auSess(1).then(s => { if (at !== au.seq) return; if (/^#.*(error|access_token)/.test(auHash())) history.replaceState(null, '', location.pathname + location.search);
      if (s === AU_SLOW) { if (had) { au.next = null; ui.page = null; return go(); } return auSlow(run); } // 太慢：登入着的先进大厅；还没登入的给他重试
      if (s && au.rec) return auNewPw(s); if (s) return auFinish(s);
      if (had) { au.next = null; ui.page = null; return go(); } const e = q.get('error_code') || ''; auPage(AU_E[e] || '登入没有成功，再试一次'); }); }; run();
  }
  function auAsk() { // 要登入了。上次登入到一半（写名字之前关掉）：接着做，不用再打密码
    if (ui.page === 'auth') return; if (!auKept()) return auPage();
    const run = () => { auWait('打开中'); const at = au.seq; auSess(1).then(s => { if (at !== au.seq) return; if (s === AU_SLOW) return auSlow(run); if (s) auFinish(s); else auPage(); }); }; run();
  }
  async function auFresh() { // 登入着的人：看看别的手机有没有改过名字 / 人物。没网络就算了
    const u = auUser(); if (!u) return; const s = await auSess(); if (!s) return void (auKept() || auGone()); if (s.user.id !== u.id || code && S && S.phase === 'play') return;
    const face = me.ch + '|' + me.cv, r = await auApi('pp_me'), n = auUser(); if (face !== me.ch + '|' + me.cv || /* 正在换人物：不要盖回旧的 */ r.err || !r.data || !r.data.pid || !n || n.id !== s.user.id) return; if (r.data.pid !== me.id && code) return; const was = me.name + me.ch + me.cv + me.id; auApply(s.user.id, s.user.email || '', r.data); olSync(); if (was !== me.name + me.ch + me.cv + me.id && shAlive() && !ov.firstChild) shellDraw();
  }
  // 登入之后排行榜用新的函数：同一个人几个号码加在一起。包一层，叫的人不用改
  if (auOn()) { const f = sb.rpc.bind(sb), M = { party_stat_board: 'pp_stat_board', party_match_board: 'pp_match_board' }; sb.rpc = (n, ...x) => f(M[n] || n, ...x); }
  const AUTH = {
    get on() { return auOn(); }, get guest() { return auGuest(); }, client: auClient, // guest = 没登入，可是登入坏了、选了先直接玩（照旧写名字）
    user() { const u = auUser(); return u ? { id: u.id, name: u.name, email: u.email } : null; },
    async ready() { if (!auOn()) return null; if (!auUser()) await auSess(); return AUTH.user(); },
    need(cb, o = {}) { if (!auOn() || auUser()) return cb(); au.next = cb; au.go = o.go || null; au.inv = o.inv || ''; auAsk(); },
    gate(cb, go) { if (!auOn() || auUser() || auGuest()) return false; AUTH.need(cb, { go }); return true; }, // 进房间 / 开房间的门：true = 挡住了，登入好会再叫 cb。go = { room } 或 { mk: { game, pub } }：去 Google 会重开页，靠它记得要做什么
    async save(o) { const u = auUser(); if (!u) return { err: '要先登入' }; const a = {}; if (o.name != null) a.p_name = o.name; if (o.ch != null) { a.p_ch = o.ch; a.p_cv = o.cv == null ? null : o.cv; } const r = await auApi('pp_save', a); if (r.err) return r; if (auMe() && auMe().id === u.id) { auApply(u.id, u.email, r.data); olSync(); } return {}; },
    hasOld() { const u = auUser(); return !!(u && u.old); },
    linkOld() { const u = auUser(); if (!u) return; au.next = null; auSess().then(s => { if (!s) return fx.toast('网络不通，等一下再试'); const back = () => { au.seq++; ui.page = null; home(); }, a = store.get('pg.acct0', null); auOldP(s, null, a ? a.name : '', back); }); },
    face() { const u = auMe(); if (!auUser() || (u.ch === me.ch && (u.cv ?? null) === (me.cv ?? null))) return; clearTimeout(au.ft); au.ft = setTimeout(() => AUTH.save({ ch: me.ch, cv: me.cv }), 800); }, // 换了人物：存去账号，别的手机也跟着。没存到就算了，下次再换再存
    async logout() { // 画面马上回登入页；没网络也要登得出
      const c = auClient(); auClear(); try { sessionStorage.removeItem('pg.auGuest'); } catch {} store.del('pg.lastRoom'); store.del('pg.name'); me.name = ''; au.reg = false; au.next = au.go = null; if (code) leaveRoom(); history.replaceState(null, '', location.pathname); auPage();
      try { await auRace(c.auth.signOut({ scope: 'local' }), 4000); } catch {} if (!auMe()) try { localStorage.removeItem(NS + AU_K); } catch {}
    },
  };
