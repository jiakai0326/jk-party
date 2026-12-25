  // ═════════ 🤝 挑战（2026-12-25）═════════
  // 几个朋友说好每天做一件事（俯卧撑 / 跑步）、每人放多少钱；没做的那天，那天的份分给有做的人。
  // 钱不经过 app：这里只记「同意放多少」和「最后谁给谁」，朋友自己结。以后真的要收钱，接在 ch_state 回来的 people[].net / pay 后面就好，画面不用改算法。
  // 数字全部是服务器算的（docs/challenge_sql_draft.sql）；测试用 test/fake_chal.js。分钱规则 chal_split.js，数俯卧撑和量跑步 chal_count.js，镜头画面 chal_cam.js，跑步画面 chal_run.js。
  const CH_ON = {
    chal: false,     // 挑战开不开放。数据库弄好（跑了 SQL、开了 email 登入）才改 true
    google: false,   // 「用 Gmail 登入」的按钮。Google 登入在 Supabase 设定好才改 true
    loginAll: false, // 整个 app 都要先登入才可以玩。现在派对游戏不用登入
  };
  if (window.__chalOn) Object.assign(CH_ON, window.__chalOn); // 测试用
  const chAvail = () => CH_ON.chal && !OFF && !!sb;
  const CH_K = { push: { i: '💪', n: '俯卧撑', u: '下' }, run: { i: '🏃', n: '跑步', u: '公里' } };
  // 登入用自己的一条连线：派对游戏那条（sb）照旧不登入，不会被影响
  let chCl = null, chU = null, chNm = '', chSeq = 0, chTm = 0;
  const chC = () => chCl || (chCl = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: NS + 'pg.chauth' } }));
  async function chSess() { try { const { data } = await chC().auth.getSession(); chU = (data && data.session && data.session.user) || null; } catch { chU = null; } return chU; }
  async function chApi(fn, a) { // 回 { data } 或 { err: 看得懂的一句, net: 是不是网络问题 }
    const { data, error } = await netRace(chC().rpc(fn, a || {})); if (!error) return { data };
    const m = String(error.message || ''); if (/要先登入|jwt|not authenticated/i.test(m)) { await chSess(); if (!chU) return { err: '要先登入', auth: 1 }; }
    if (/[一-龥]/.test(m)) return { err: m.replace(/^.*?:\s*(?=[一-龥])/, '') };
    return netErr(error) ? { err: '网络不通，等一下再试', net: 1 } : { err: '服务器出错，等一下再试' };
  }
  const chId = () => { try { return crypto.randomUUID(); } catch { const h = [...crypto.getRandomValues(new Uint8Array(16))]; h[6] = (h[6] & 15) | 64; h[8] = (h[8] & 63) | 128; const s = h.map(x => x.toString(16).padStart(2, '0')).join(''); return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`; } };

  // ── 字 ──
  const chKm = m => (m / 1000).toFixed(m % 10 || m % 100 ? 2 : m % 1000 ? 1 : 0), chAmt = (k, v) => (k === 'run' ? chKm(Math.floor(v / 10) * 10) : String(v)); // 往下取：没到就不要写成到了
  const chGoal = c => `${CH_K[c.kind].n} ${chAmt(c.kind, c.target)} ${CH_K[c.kind].u}`, chMin = s => (s < 60 ? s + ' 秒' : Math.round(s / 60) + ' 分钟');
  const chDate = (iso, add = 0) => { const d = new Date(Date.parse(iso + 'T00:00:00Z') + add * 864e5); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
  const chToday = (add = 0) => new Date(Date.now() + 8 * 36e5 + add * 864e5).toISOString().slice(0, 10); // 马来西亚今天
  const chAv = (n, i) => `<span class="av" style="--c:${COLORS[i % COLORS.length]}">${esc(String(n).slice(0, 1))}</span>`;
  const chRing = (pc, ok, inner, w = 11) => { const r = 50 - w / 2 - 1, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pc)); return `<div class="ch-ring ${ok ? 'ok' : ''}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" style="stroke-width:${w}"/>${p > 0 ? `<circle class="f" cx="50" cy="50" r="${r}" style="stroke-width:${w}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - p)).toFixed(2)}"/>` : ''}</svg><div class="in">${inner}</div></div>`; };
  const chCash = t => `<div class="ch-cash"><i>🤝</i><span>${t || '钱不经过 app，这里只算数，朋友自己结。'}</span></div>`;
  const chTop = (t, r = '') => `<div class="top"><button class="ib" id="chBk" aria-label="回去">←</button><b class="ttl">${t}</b>${r || '<span style="width:36px"></span>'}</div>`;
  const chStreak = (c, p) => { const t = Math.min(c.day, c.days); let n = 0; for (let d = (p.vals[t - 1] || 0) >= c.target ? t : t - 1; d >= 1 && p.vals[d - 1] >= c.target; d--) n++; return n; };
  const chPhase = c => (c.state === 'open' ? 'open' : c.day < 1 ? 'soon' : c.day <= c.days ? 'live' : 'end');
  const chUrl = code => location.origin + location.pathname + '?chal=' + code;

  // ── 换画面 ──
  function chShow(html, q) {
    clearTimeout(chTm); chSeq++; if (code) leaveRoom(true); ui.page = 'chal'; app.className = ''; invalidate(); ov.innerHTML = ''; app.innerHTML = `<div class="ch">${html}</div>`; window.scrollTo(0, 0);
    if (q !== undefined) history.replaceState(null, '', location.pathname + (q ? '?chal=' + q : ''));
    return chSeq;
  }
  const chTap = (id, fn) => { const e = $('#' + id); if (e) e.onclick = () => { sfx.tap(); fn(e); }; };
  const chWait = t => chShow(`${chTop('挑战')}<div class="center"><div class="spin"></div><p>${t || '载入中…'}</p></div>`);
  const chErr = t => { const e = $('#chErr'); if (e) e.textContent = t || ''; if (t) sfx.err(); };
  async function chBusy(b, f) { if (!b || b.disabled) return; b.disabled = true; b.classList.add('dis'); try { return await f(); } finally { if (b.isConnected) { b.disabled = false; b.classList.remove('dis'); } } }
  const chLeave = () => { clearTimeout(chTm); chSeq++; ui.page = null; history.replaceState(null, '', location.pathname); home(); };

  // 首页那张卡
  const chCard = () => (chAvail() ? `<button class="ch-card" id="chGo"><span class="ic">🤝</span><span class="tx"><b>朋友挑战</b><small>每天俯卧撑、跑步。没做的，分给有做的</small></span><span class="go">›</span></button>` : '');
  const chCardBind = () => chTap('chGo', () => chOpen('me'));
  // 打开 app 时：链接带 ?chal=；或整个 app 都要登入。go = 原本要做的事
  function chBoot(go) {
    const q = new URLSearchParams(location.search).get('chal') || '';
    if (q === 'try') return chTry(); // 还没有数据库也可以拿真手机试镜头和 GPS（什么都不存）
    if (!chAvail()) return go();
    if (q) return chOpen(q);
    if (!CH_ON.loginAll) return go();
    chWait(); chSess().then(u => (u ? go() : chLogin(go)));
  }
  const chGate = () => { if (!chAvail() || !CH_ON.loginAll || chU) return false; chLogin(() => home()); return true; };
  async function chOpen(q) {
    chWait(); const at = chSeq; await chSess(); if (at !== chSeq) return;
    const next = () => (/^[A-Z2-9]{8}$/i.test(q) ? chDetail(q.toUpperCase()) : chList()); chU ? next() : chLogin(next, q);
  }

  // ── 登入 ──
  const CH_AE = { user_already_exists: '这个 email 注册过了，按「登入」', email_exists: '这个 email 注册过了，按「登入」', invalid_credentials: 'email 或密码不对', email_not_confirmed: '还没确认 email，去信箱按链接', weak_password: '密码太简单，换长一点的', validation_failed: 'email 写得不对', email_address_invalid: 'email 写得不对', over_request_rate_limit: '试太多次了，等几分钟', over_email_send_rate_limit: '寄信太多了，等一小时再试', email_address_not_authorized: '现在寄不出确认信，告诉 Jia Kai', signup_disabled: '现在不开放注册' };
  function chLogin(next, q) {
    let reg = !store.get('pg.chReg', false);
    const draw = () => {
      const invited = q && q !== 'me';
      chShow(`${chTop(reg ? '注册' : '登入')}<h2>${invited ? '朋友叫你一起挑战' : '先认识一下你'}</h2><p class="sub">${invited ? '登入后先看条件，再决定要不要加入。' : CH_ON.loginAll ? '登入后就可以玩。' : '挑战要登入，才知道是谁做的。小游戏照旧不用登入。'}</p>
        <section class="panel">
          ${CH_ON.google ? `<button class="btn ch-g" id="chGg" style="margin-top:0"><svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.6z"/><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-7.9-6.2a24 24 0 0 0 0 21.6l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.2C6.5 42.6 14.6 48 24 48z"/></svg>用 Gmail 登入</button><div class="ch-or">或者用 email</div>` : ''}
          ${reg ? `<label for="chN">你的名字（朋友看到的）</label><input id="chN" maxlength="12" autocomplete="nickname" placeholder="例如：Jia Kai" value="${esc(me.name || '')}">` : ''}
          <label for="chE">Email</label><input id="chE" type="email" inputmode="email" autocomplete="email" autocapitalize="none" placeholder="you@gmail.com" value="${esc(ui.chE || '')}">
          <label for="chP">密码${reg ? '（最少 8 个字，不要用 Gmail 的密码）' : ''}</label><input id="chP" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}">
          <p class="ch-err" id="chErr"></p><button class="btn gold big" id="chDo">${reg ? '注册' : '登入'}</button>
        </section><p class="center"><button class="link" id="chSw">${reg ? '我有户口了，登入' : '第一次来，注册'}</button></p>`);
      chTap('chBk', chLeave); chTap('chSw', () => { ui.chE = $('#chE').value; reg = !reg; draw(); });
      chTap('chGg', b => chBusy(b, async () => { const { error } = await chC().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: chUrl(q || 'me') } }); if (error) chErr('Gmail 登入开不了，用 email 先'); }));
      const go = b => chBusy(b, async () => {
        const email = $('#chE').value.trim(), password = $('#chP').value, nm = reg ? $('#chN').value.trim() : ''; ui.chE = email; chErr('');
        if (reg && !nm) return chErr('写你的名字'); if (!/^\S+@\S+\.\S+$/.test(email)) return chErr('email 写得不对'); if (reg ? password.length < 8 : !password) return chErr(reg ? '密码最少 8 个字' : '写密码');
        const at = chSeq, { data, error } = await netRace(reg ? chC().auth.signUp({ email, password, options: { data: { name: nm }, emailRedirectTo: chUrl(q || 'me') } }) : chC().auth.signInWithPassword({ email, password })); if (at !== chSeq) return;
        if (error) return chErr(CH_AE[error.code] || (/already registered/i.test(error.message) ? CH_AE.user_already_exists : /invalid login/i.test(error.message) ? CH_AE.invalid_credentials : netErr(error) ? '网络不通，等一下再试' : '登入不到，等一下再试'));
        store.set('pg.chReg', true);
        if (!data.session) { if (data.user && data.user.identities && !data.user.identities.length) return chErr(CH_AE.user_already_exists); chShow(`${chTop('注册')}<div class="ch-emp"><i>📮</i><b>去信箱按确认</b><p class="sub">我们寄了一封信去<br>${esc(email)}<br>按信里的链接，再回来登入。</p></div><button class="btn gold big" id="chBack">我按了，登入</button>`); chTap('chBk', chLeave); chTap('chBack', () => { reg = false; draw(); }); return; }
        chU = data.session.user; if (nm) { await chApi('ch_name', { p_name: nm }); chNm = nm; } sfx.ok(); next();
      });
      chTap('chDo', go); $('#chP').onkeydown = e => { if (e.key === 'Enter') go($('#chDo')); };
    }; draw();
  }
  async function chNeedName() { // 用 Gmail 来的人，或注册那一下断网：名字还没存
    const g = chU && chU.user_metadata || {}, n = String(g.name || g.full_name || me.name || '').trim().slice(0, 12); const nm = n || (prompt('朋友看到的名字？') || '').trim().slice(0, 12); if (!nm) return false;
    const r = await chApi('ch_name', { p_name: nm }); if (r.err) return false; chNm = nm; return true;
  }

  // 小窗：写一个名字。ok(名字) 之后做什么
  function chRename(why, ok, more = '') {
    const b = document.createElement('div'); b.className = 'sheetbg'; b.innerHTML = `<div class="sheet"><div class="sh-h"><b>改名字</b><button class="ib" id="chRx" aria-label="关掉">×</button></div>${why ? `<p class="hint">${why}</p>` : ''}<label for="chRn" style="margin-top:12px">朋友看到的名字</label><input id="chRn" maxlength="12" value="${esc(chNm)}"><p class="ch-err" id="chErr3"></p><button class="btn gold big" id="chRs">存</button>${more}</div>`;
    document.body.appendChild(b); const off = () => b.remove(); b.onclick = e => { if (e.target === b) off(); }; b.querySelector('#chRx').onclick = off;
    b.querySelector('#chRs').onclick = e => chBusy(e.currentTarget, async () => { const nm = b.querySelector('#chRn').value.trim(), er = b.querySelector('#chErr3'); if (!nm) { er.textContent = '写你的名字'; return; } const r = await chApi('ch_name', { p_name: nm }); if (r.err) { er.textContent = r.err; sfx.err(); return; } chNm = nm; sfx.ok(); off(); ok(); }); return off;
  }

  // ── 还没送出去的那一次（网络断 / 手机关掉）：先放手机，下次打开自动送 ──
  const chDraft = { get: () => store.get('pg.chDraft', null), set: d => store.set('pg.chDraft', d), del: () => store.del('pg.chDraft') };
  async function chFlush() { // 回 { data } = 送到了；{ net } = 还在手机；{ err } = 不能算
    const d = chDraft.get(); if (!d) return {}; if (!(d.v > 0) || !chU || d.u !== chU.id) { if (!(d.v > 0)) chDraft.del(); return {}; }
    const r = await chApi('ch_save', { p_id: d.id, p_value: Math.round(d.v), p_secs: Math.max(1, Math.ceil(d.s)) });
    if (r.data) { chDraft.del(); return { data: r.data, d }; } if (r.net || r.auth) return { net: 1, d }; chDraft.del(); return { err: r.err, d }; // 服务器说不能算（例如隔天才送到）：丢掉，不要一直重送
  }
  async function chFlushSay() { const r = await chFlush(); if (r.data) fx.toast(`帮你存好刚才的 ${chAmt(r.d.k, r.d.v)} ${CH_K[r.d.k].u}`); else if (r.err) fx.toast(`上次的 ${chAmt(r.d.k, r.d.v)} ${CH_K[r.d.k].u}没有算：${r.err}`, 6000); return r; }

  // ── 我的挑战 ──
  async function chList() {
    chWait(); const at = chSeq; await chFlushSay(); let r = await chApi('ch_list'); if (at !== chSeq) return;
    if (r.auth) return chLogin(chList); if (r.data && !r.data.name) { if (await chNeedName()) r = await chApi('ch_list'); if (at !== chSeq) return; }
    if (r.err) { chShow(`${chTop('挑战')}<div class="ch-emp"><i>📶</i><b>${esc(r.err)}</b></div><button class="btn gold" id="chRe">再试</button>`, 'me'); chTap('chBk', chLeave); chTap('chRe', chList); return; }
    chNm = r.data.name; const L = r.data.list || [], rank = { live: 0, open: 1, soon: 2, end: 3 }, S2 = L.slice().sort((a, b) => rank[chPhase(a)] - rank[chPhase(b)]);
    const it = c => { const ph = chPhase(c), p = c.people[c.me], v = ph === 'live' ? p.vals[c.day - 1] : 0, ok = v >= c.target;
      const [s, e] = ph === 'open' ? [`${c.people.length} 个人 · ${c.people.every(x => x.ok) ? '等开始' : '等大家同意'}`, p.ok ? '' : '看条件'] : ph === 'soon' ? [`${chDate(c.start)} 开始`, ''] : ph === 'live' ? [`第 ${c.day}/${c.days} 天 · ${c.people.length} 个人`, ok ? '<span class="ch-ok">今天做到 ✓</span>' : `还差<br>${chAmt(c.kind, c.target - v)} ${CH_K[c.kind].u}`] : [c.final ? '结束了' : '结束了，等确认', `<span class="${p.net < 0 ? 'ch-bad' : 'ch-ok'}">${CHS.rm(p.net, 1)}</span>`];
      return `<button class="ch-it" data-chc="${c.code}">${chRing(ph === 'live' ? v / c.target : ph === 'end' ? 1 : 0, ok || ph === 'end', CH_K[c.kind].i, 9)}<span class="tx"><b>每天${chGoal(c)}</b><small>${s}</small></span><em>${e}</em></button>`; };
    chShow(`${chTop('挑战', `<button class="pill" id="chMe">${esc(chNm)}</button>`)}
      ${L.length ? S2.map(it).join('') : `<div class="ch-emp"><i>🤝</i><b>跟朋友说好，一起做</b><p class="sub">每人放一点钱，每天做到就拿回。<br>没做的那天，分给有做的人。</p></div>`}
      <button class="btn gold big" id="chNew">＋ 开一个挑战</button>${chCash()}`, 'me');
    chTap('chBk', chLeave); chTap('chNew', () => chForm()); $$('[data-chc]').forEach(b => (b.onclick = () => { sfx.tap(); chDetail(b.dataset.chc); }));
    chTap('chMe', () => { const off = chRename('', chList, '<p class="center"><button class="link" id="chLo">登出</button></p>'); $('#chLo').onclick = async () => { off(); try { await chC().auth.signOut({ scope: 'local' }); } catch {} chU = null; chLeave(); }; });
  }

  // ── 开挑战 / 改条件 ──
  const chRules = c => { const s = CHS.share(c.amount, c.days, c.days); return `<ul class="ch-rules"><li><i>✅</i><span>每天做到，那天的 <b>${CHS.rm(s)}</b> 是你的</span></li><li><i>❌</i><span>没做到，那天的 ${CHS.rm(s)} <b>分给有做到的人</b></span></li><li><i>🤷</i><span>那天没有人做到，大家都拿回</span></li><li><i>${c.kind === 'push' ? '📷' : '📍'}</i><span>${c.kind === 'push' ? '手机镜头帮你数，几次加起来也可以' : 'GPS 量；用别的 app 跑，要朋友确认'}</span></li><li><i>🌙</i><span>马来西亚时间半夜 12 点前要做完</span></li><li><i>🙏</i><span>${c.kind === 'push' ? '次数是手机数的' : '公里是手机量的'}，跟信得过的朋友玩</span></li></ul>`; };
  const chLate = () => new Date(Date.now() + 8 * 36e5).getUTCHours() >= 18; // 晚上 6 点后不能今天开始（跟服务器一样）
  function chForm(c) {
    const lt = chLate(), min = chToday(lt ? 1 : 0);
    const F = c ? { kind: c.kind, target: c.target, days: c.days, start: c.start < min ? min : c.start, amount: c.amount } : { kind: 'push', target: 100, days: 7, start: chToday(1), amount: 1000 }, own = {};
    const T = { push: [30, 50, 100], run: [2000, 3000, 5000] }, D = [7, 14, 30], A = [500, 1000, 2000, 5000];
    const seg = (k, L, f) => `<div class="seg">${L.map(v => `<button data-ch="${k}:${v}" class="${!own[k] && F[k] === v ? 'on' : ''}">${f(v)}</button>`).join('')}<button data-cho="${k}" class="${own[k] || !L.includes(F[k]) ? 'on' : ''}">自己定</button></div>${own[k] || !L.includes(F[k]) ? `<div class="ch-num"><input id="chI_${k}" type="text" inputmode="${k === 'target' && F.kind === 'run' ? 'decimal' : 'numeric'}" value="${k === 'amount' ? F[k] / 100 : k === 'target' && F.kind === 'run' ? F[k] / 1000 : F[k]}"><span>${k === 'amount' ? 'RM' : k === 'days' ? '天' : CH_K[F.kind].u}</span></div>` : ''}`;
    const sum = () => `每人 <b>${CHS.rm(F.amount)}</b>，做 ${F.days} 天。少做一天，少拿回 <b>${CHS.rm(CHS.share(F.amount, F.days, F.days))}</b>。`;
    const draw = () => {
      const y = window.scrollY; chShow(`${chTop(c ? '改条件' : '开一个挑战')}
        <section class="panel"><label>做什么</label><div class="ch-kind">${Object.entries(CH_K).map(([k, x]) => `<button data-ch="kind:${k}" class="${F.kind === k ? 'on' : ''}"><i>${x.i}</i><b>${x.n}</b><small>${k === 'push' ? '镜头帮你数' : 'GPS 帮你量'}</small></button>`).join('')}</div>
          <label>每天多少（${CH_K[F.kind].u}）</label>${seg('target', T[F.kind], v => chAmt(F.kind, v))}
          <label>几天</label>${seg('days', D, v => v)}
          <label>哪一天开始</label><div class="seg">${[[chToday(), '今天'], [chToday(1), '明天']].slice(lt ? 1 : 0).map(([v, t]) => `<button data-ch="start:${v}" class="${!own.start && F.start === v ? 'on' : ''}">${t}</button>`).join('')}<button data-cho="start" class="${own.start || F.start > chToday(1) ? 'on' : ''}">选日期</button></div>${own.start || F.start > chToday(1) ? `<input id="chI_start" type="date" min="${min}" max="${chToday(60)}" value="${F.start}" style="margin-top:8px">` : ''}
          <label>每人放多少（RM）</label>${seg('amount', A, v => v / 100)}
        </section>
        <div class="ch-cash"><i>🧮</i><span id="chSum">${sum()}</span></div>
        <p class="ch-err" id="chErr"></p><button class="btn gold big" id="chMk">${c ? '改好，叫大家再同意' : '开好，叫朋友来'}</button>${chCash()}`); window.scrollTo(0, y);
      chTap('chBk', () => (c ? chDetail(c.code) : chList()));
      $$('[data-ch]').forEach(b => (b.onclick = () => { sfx.tap(); const [k, v] = b.dataset.ch.split(':'); own[k] = 0; F[k] = k === 'kind' || k === 'start' ? v : +v; if (k === 'kind') { F.target = T[v][v === 'push' ? 2 : 1]; own.target = 0; } draw(); }));
      $$('[data-cho]').forEach(b => (b.onclick = () => { sfx.tap(); own[b.dataset.cho] = 1; draw(); const i = $('#chI_' + b.dataset.cho); if (i) { i.focus(); if (i.select) i.select(); } }));
      ['target', 'days', 'amount', 'start'].forEach(k => { const i = $('#chI_' + k); if (i) i.oninput = () => { if (k === 'start') { F.start = i.value; return; } const v = parseFloat(i.value.replace(',', '.')); F[k] = !isFinite(v) ? 0 : k === 'amount' ? Math.round(v * 100) : k === 'target' && F.kind === 'run' ? Math.round(v * 1000) : Math.round(v); if (F.days > 0 && F.amount > 0) $('#chSum').innerHTML = sum(); }; });
      chTap('chMk', b => chBusy(b, async () => { chErr(''); const a = { p_kind: F.kind, p_target: F.target, p_days: F.days, p_start: F.start || null, p_amount: F.amount }, r = await chApi(c ? 'ch_edit' : 'ch_create', c ? { p_code: c.code, ...a } : a); if (r.err) return chErr(r.err); sfx.ok(); chDetail(r.data.code, r.data); }));
    }; draw();
  }

  // ── 一个挑战 ──
  async function chDetail(cd, data) {
    let at, shown = '', was = '', late = false; if (!data) { chWait(); at = chSeq; await chFlushSay(); let r = await chApi('ch_get', { p_code: cd }); if (r.err === '先写你的名字' && (await chNeedName())) r = await chApi('ch_get', { p_code: cd }); if (at !== chSeq) return; if (r.auth) return chLogin(() => chDetail(cd), cd); if (r.err) { chShow(`${chTop('挑战')}<div class="ch-emp"><i>🤔</i><b>${esc(r.err)}</b></div><button class="btn gold" id="chRe">${r.net ? '再试' : '看我的挑战'}</button>`, r.net ? cd : 'me'); chTap('chBk', chLeave); chTap('chRe', () => (r.net ? chDetail(cd) : chList())); return; } data = r.data; }
    const draw = c => { shown = JSON.stringify(c); const y = window.scrollY, ph = chPhase(c), first = !at || !$('.ch-body') || ph !== was; was = ph; at = chShow(`${chTop(ph === 'end' ? '结果' : '每天' + chGoal(c))}<div class="ch-body">${ph === 'open' ? chOpenHTML(c, late || chLate()) : ph === 'end' ? chEndHTML(c) : chLiveHTML(c, ph)}</div>`, c.code); if (!first) window.scrollTo(0, y); bind(c); again(); };
    const again = () => { clearTimeout(chTm); const my = at; chTm = setTimeout(async () => { if (my !== chSeq || !$('.ch-body')) return; if (document.hidden || $('.ch-full')) return again(); const r = await chApi('ch_get', { p_code: cd }); if (my !== chSeq) return; if ($('.ch-full')) return again(); if (r.data && JSON.stringify(r.data) !== shown) draw(r.data); else again(); }, window.__chPoll || 8000); };
    const act = (fn, a) => async b => chBusy(b, async () => { const r = await chApi(fn, a); if (r.err) { fx.toast(r.err); sfx.err(); if (/改了|已经/.test(r.err)) { const g = await chApi('ch_get', { p_code: cd }); if (g.data) draw(g.data); } return null; } sfx.ok(); if (r.data && r.data.people) draw(r.data); return r.data; });
    const bind = c => {
      chTap('chBk', chList);
      chTap('chShare', () => { const l = chUrl(c.code), ok = () => fx.toast('链接复制了，发给朋友'); if (navigator.clipboard) navigator.clipboard.writeText(l).then(ok, () => fx.toast(l)); else fx.toast(l); });
      const yes = b => chBusy(b, async () => { const r = await chApi('ch_join', { p_code: c.code, p_v: c.v, p_amount: c.amount }); if (r.data) { sfx.ok(); draw(r.data); return; } sfx.err(); if (/先改名字/.test(r.err)) { chRename('这里已经有人叫这个名字，换一个，朋友才分得出。', () => { const e = $('#chYes'); if (e) yes(e); }); return; } fx.toast(r.err); if (/改了|已经/.test(r.err)) { const g = await chApi('ch_get', { p_code: cd }); if (g.data) draw(g.data); } }); chTap('chYes', yes);
      chTap('chStart', b => chBusy(b, async () => { const r = await chApi('ch_start', { p_code: c.code }); if (r.data) { sfx.ok(); draw(r.data); return; } sfx.err(); fx.toast(r.err); if (/明天开始/.test(r.err)) { late = true; draw(c); } }));
      chTap('chTmr', act('ch_edit', { p_code: c.code, p_kind: c.kind, p_target: c.target, p_days: c.days, p_start: chToday(1), p_amount: c.amount })); chTap('chEdit', () => chForm(c));
      chTap('chOut', async b => { if (confirm('不参加了？')) { await chBusy(b, () => chApi('ch_out', { p_code: c.code })); chList(); } }); chTap('chVoid', async b => { if (confirm('取消这个挑战？')) { const r = await chBusy(b, () => chApi('ch_cancel', { p_code: c.code })); if (r && r.err) fx.toast(r.err); else chList(); } });
      $$('[data-chx]').forEach(b => (b.onclick = () => { const p = c.people.find(x => x.seat === +b.dataset.chx); if (p && confirm(`请 ${p.name} 出去？出去后不能再加入这个挑战。`)) act('ch_out', { p_code: c.code, p_seat: p.seat })(b); }));
      $$('[data-chf]').forEach(b => (b.onclick = () => { const q = c.claims.find(x => x.id === b.dataset.chf); if (q && confirm(`你看过 ${c.people[q.who].name} 的记录，真的跑了 ${chKm(q.value)} 公里？确认后不能改。`)) act('ch_confirm', { p_id: q.id })(b); }));
      chTap('chDoit', () => chWork(c, draw)); chTap('chOther', () => chClaim(c, draw));
    };
    draw(data);
  }
  const chDots = c => p => `<div class="ch-dots ${c.days > 14 ? 'many' : ''}">${p.vals.map((v, i) => `<i class="${v >= c.target ? 'y' : i < c.over ? 'n' : ''} ${i + 1 === c.day ? 't' : ''}">${v >= c.target ? '✓' : i < c.over ? '✕' : ''}</i>`).join('')}</div>`;
  function chOpenHTML(c, lt) { // 等大家同意。lt = 今天太晚，不能今天开始
    const own = c.me === c.owner, my = c.people[c.me], mine = !!(my && my.ok), wait = c.people.filter(p => !p.ok), late = c.start < c.today, eve = lt && c.start === c.today, wa = `一起挑战：每天${chGoal(c)}，${c.days} 天，每人 ${CHS.rm(c.amount)}。没做的那天分给有做的人。点进来看条件：${chUrl(c.code)}`;
    return `<div class="ch-deal"><div class="hd"><i>${CH_K[c.kind].i}</i><b>每天${chGoal(c)}</b><small>${esc(c.people[c.owner].name)} 开的挑战</small></div>
        <div class="ch-tri"><div><small>做几天</small><b>${c.days} 天</b></div><div><small>开始</small><b>${chDate(c.start)}</b></div><div><small>每人放</small><b style="color:var(--gold2)">${CHS.rm(c.amount)}</b></div></div>${chRules(c)}</div>
      ${mine ? '' : `${chCash()}<button class="btn gold big" id="chYes">我同意，放 ${CHS.rm(c.amount)}</button><p class="hint center">${my ? '条件改过了，要再同意一次。' : '开始后不能改，也不能退出。'}</p>${my ? '<p class="center"><button class="link" id="chOut">不参加了</button></p>' : ''}`}
      <section class="panel"><div class="lbl">谁参加（${c.people.length} 个人）</div>${c.people.map((p, i) => `<div class="ch-p">${chAv(p.name, i)}<span class="nm"><b>${esc(p.name)}${i === c.me ? '<em>你</em>' : ''}</b></span><span class="rt ${p.ok ? 'ch-ok' : 'ch-wt'}">${p.ok ? '同意了 ✓' : '还没同意'}</span>${own && i !== c.me ? `<button class="ib" data-chx="${p.seat}" aria-label="请出去" style="width:44px;height:44px">×</button>` : ''}</div>`).join('')}</section>
      ${mine ? `<a class="btn wa center" href="https://wa.me/?text=${encodeURIComponent(wa)}" target="_blank" rel="noopener">发 WhatsApp 叫朋友</a><button class="btn" id="chShare">复制链接</button>` : ''}
      ${own ? eve ? `<button class="btn gold big" id="chTmr">改成明天开始</button><p class="hint center">晚上 6 点后不能今天开始，不然有人来不及做。改了大家要再同意。</p><div class="row2" style="margin-top:12px"><button class="btn ghost" id="chEdit">改条件</button><button class="btn ghost" id="chVoid">取消挑战</button></div>` : `<button class="btn gold big" id="chStart" ${c.people.length < 2 || wait.length || late ? 'disabled style="opacity:.4"' : ''}>开始挑战</button><p class="hint center">${late ? '开始日期过了，先改条件里的日期。' : c.people.length < 2 ? '最少要 2 个人才能开始。' : wait.length ? `等 ${wait.map(p => esc(p.name)).join('、')} 同意。` : '大家都同意了。开始后条件不能再改。'}</p>
        <div class="row2" style="margin-top:12px"><button class="btn ghost" id="chEdit">改条件</button><button class="btn ghost" id="chVoid">取消挑战</button></div>` : mine ? `<p class="hint center">等 ${esc(c.people[c.owner].name)} 按开始。</p><p class="center"><button class="link" id="chOut">不参加了</button></p>` : ''}
      ${mine ? chCash() : ''}`;
  }
  const chClaims = c => { const L = c.claims.filter(q => q.open); return L.length ? `<section class="panel"><div class="lbl">用别的 app 跑的，要朋友确认</div>${L.map(q => `<div class="ch-p">${chAv(c.people[q.who].name, q.who)}<span class="nm"><b>${chKm(q.value)} 公里 · ${chMin(q.secs)}</b><small>${esc(c.people[q.who].name)} · 第 ${q.d} 天${q.note ? ' · ' + esc(q.note) : ''}</small></span>${q.who === c.me ? '<span class="rt ch-wt">等朋友确认</span>' : `<button class="btn sm gold" data-chf="${q.id}" style="min-height:44px">确认</button>`}</div>`).join('')}<p class="hint">先看过对方的截图，再按确认。算在送出的那一天。隔天半夜 12 点前要确认。</p></section>` : ''; };
  function chLiveHTML(c, ph) { // 开始了：今天
    const p = c.people[c.me], K = CH_K[c.kind], v = ph === 'live' ? p.vals[c.day - 1] : 0, ok = v >= c.target, back = p.amount + p.net, others = c.people.filter((x, i) => i !== c.me && ph === 'live' && x.vals[c.day - 1] >= c.target).length;
    const hero = ph === 'soon' ? `<section class="panel ch-today"><div class="ch-emp" style="padding:8px 0 4px"><i>⏳</i><b>${chDate(c.start)} 开始</b><p class="sub">还有 ${1 - c.day} 天。条件锁好了。</p></div></section>`
      : `<section class="panel ch-today">${chRing(v / c.target, ok, `<b style="${chAmt(c.kind, v).length > 3 ? 'font-size:48px' : ''}">${chAmt(c.kind, v)}</b><small>/ ${chAmt(c.kind, c.target)} ${K.u}</small>`)}<div class="st ${ok ? 'ch-ok' : ''}">${ok ? '今天做到了 ✓' : `今天还差 ${chAmt(c.kind, Math.ceil((c.target - v) / (c.kind === 'run' ? 10 : 1)) * (c.kind === 'run' ? 10 : 1))} ${K.u}`}</div>
        <div class="ch-tri"><div><small>第几天</small><b>${c.day} / ${c.days}</b></div><div><small>连续</small><b>${chStreak(c, p)} 天</b></div><div><small>现在可拿回</small><b class="${p.net < 0 ? 'ch-bad' : 'ch-ok'}">${CHS.rm(back)}</b></div></div>
        <button class="btn ${ok ? '' : 'gold big'}" id="chDoit" style="margin-top:16px">${ok ? '再做一点' : v ? '继续做' : c.kind === 'push' ? '开始做' : '开始跑'}</button>${c.kind === 'run' ? '<button class="link" id="chOther" style="margin-top:6px;min-height:44px">用别的 app 跑了？</button>' : ''}</section>`;
    const row = (x, i) => { const w = ph === 'live' ? x.vals[c.day - 1] : 0, done = w >= c.target; return `<div class="ch-p">${chAv(x.name, i)}<span class="nm"><b>${esc(x.name)}${i === c.me ? '<em>你</em>' : ''}</b>${chDots(c)(x)}</span><span class="rt ${done ? 'ch-ok' : 'ch-wt'}">${ph !== 'live' ? '' : done ? '做到 ✓' : w ? `${chAmt(c.kind, w)} / ${chAmt(c.kind, c.target)}` : '还没做'}<small>${CHS.rm(x.net, 1)}</small></span></div>`; };
    return `${hero}${chClaims(c)}<section class="panel"><div class="lbl">${ph === 'live' ? `今天 ${others + (ok ? 1 : 0)}/${c.people.length} 个人做到` : '谁参加'}</div>${c.people.map(row).join('')}<p class="hint">右边是到昨天为止多拿或少拿的。</p></section>${chCash()}`;
  }
  function chEndHTML(c) { // 结束：谁给谁
    const p = c.people[c.me], days = x => x.vals.filter(v => v >= c.target).length, nm = i => `<span class="${i === c.me ? 'me' : ''}">${i === c.me ? '你' : esc(c.people[i].name)}</span>`, L = c.people.map((x, i) => [x, i]).sort((a, b) => b[0].net - a[0].net || a[1] - b[1]);
    const wa = `挑战结束：每天${chGoal(c)}，${c.days} 天\n${L.map(([x]) => `${x.name}：做到 ${days(x)} 天，拿回 ${CHS.rm(x.amount + x.net)}`).join('\n')}\n${c.pay.length ? c.pay.map(q => `${c.people[q.from].name} 给 ${c.people[q.to].name} ${CHS.rm(q.sen)}`).join('\n') : '没有人要给钱'}`;
    return `${c.final ? '' : `<div class="ch-cash"><i>⏳</i><span>还有跑步等朋友确认，数字可能会变。</span></div>`}<section class="panel ch-res"><div class="lbl">你放 ${CHS.rm(p.amount)}，拿回</div><div class="big">${CHS.rm(p.amount + p.net)}</div><div class="${p.net < 0 ? 'ch-bad' : 'ch-ok'}" style="font-weight:700">${p.net > 0 ? '多拿 ' + CHS.rm(p.net) : p.net < 0 ? '少拿 ' + CHS.rm(-p.net) : '刚好拿回全部'}</div><p class="sub" style="margin-top:8px">${c.days} 天做到 ${days(p)} 天</p></section>
      ${chClaims(c)}<section class="panel"><div class="lbl">谁给谁</div>${c.pay.length ? c.pay.map(q => `<div class="ch-pay">${nm(q.from)}<i class="a"></i>${nm(q.to)}<b>${CHS.rm(q.sen)}</b></div>`).join('') : '<p class="sub">不用给，大家都拿回自己的。</p>'}</section>
      ${chCash('钱不经过 app。照上面的，朋友自己转。')}
      <section class="panel"><div class="lbl">每个人</div>${L.map(([x, i]) => `<div class="ch-p">${chAv(x.name, i)}<span class="nm"><b>${esc(x.name)}${i === c.me ? '<em>你</em>' : ''}</b>${chDots(c)(x)}</span><span class="rt">拿回 ${CHS.rm(x.amount + x.net)}<small class="${x.net < 0 ? 'ch-bad' : x.net ? 'ch-ok' : ''}">${CHS.rm(x.net, 1)}</small></span></div>`).join('')}</section>
      <a class="btn wa center" href="https://wa.me/?text=${encodeURIComponent(wa)}" target="_blank" rel="noopener">发结果到 WhatsApp</a>`;
  }

  // 开始做 → 镜头 / 跑步画面 → 存
  async function chWork(c, draw) {
    const p = c.people[c.me], base = p.vals[c.day - 1] || 0, id = chId();
    const begin = async () => { const r = await chApi('ch_begin', { p_code: c.code, p_id: id }); return r.err || ''; };
    const keep = (v, s) => chDraft.set({ id, code: c.code, k: c.kind, v, s, u: chU.id }); // 每一下都先放手机
    const end = async v => { if (!(v > 0)) { chDraft.del(); return; } const r = await chFlush(); if (r.data) { const q = r.data, w = q.people[q.me].vals[q.day - 1] || 0; if (base < c.target && w >= c.target) { fx.confetti(60); sfx.big(); fx.toast('今天做到了！'); } else { sfx.ok(); fx.toast('存好了'); } draw(q); } else if (r.net) fx.toast('网络不通。先放在手机，下次打开自动送', 4500); else if (r.err) { sfx.err(); fx.toast(r.err, 4500); } };
    if ((await chFlushSay()).net) { fx.toast('网络不通，刚才那次还没送出去。等一下再开始'); return; } (c.kind === 'push' ? chCam : chRun)({ goal: c.target, base, begin, keep, end });
  }
  function chClaim(c, draw) { // 用别的 app 跑的
    const b = document.createElement('div'); b.className = 'sheetbg'; b.innerHTML = `<div class="sheet"><div class="sh-h"><b>用别的 app 跑了</b><button class="ib" id="chCx" aria-label="关掉">×</button></div><p class="hint">写今天跑的，算在今天（送出的那一天）。朋友看过你的截图、按确认，才算。</p>
      <div class="row2" style="margin-top:14px"><div style="flex:1"><label for="chKm">几公里</label><input id="chKm" inputmode="decimal" placeholder="5.2"></div><div style="flex:1"><label for="chMi">几分钟</label><input id="chMi" inputmode="numeric" placeholder="32"></div></div><label for="chAp" style="margin-top:14px">哪个 app</label><input id="chAp" maxlength="24" placeholder="Strava、手表…"><p class="ch-err" id="chErr2"></p><button class="btn gold big" id="chCs">送给朋友确认</button></div>`;
    document.body.appendChild(b); const off = () => b.remove(), id = chId(); b.onclick = e => { if (e.target === b) off(); }; b.querySelector('#chCx').onclick = off;
    b.querySelector('#chCs').onclick = e => chBusy(e.currentTarget, async () => { const n = i => parseFloat((b.querySelector(i).value || '').replace(',', '.')), km = n('#chKm'), mi = n('#chMi'), er = b.querySelector('#chErr2'); if (!(km > 0) || !(mi > 0)) { er.textContent = '写几公里、几分钟'; return; } const r = await chApi('ch_claim', { p_code: c.code, p_id: id, p_value: Math.round(km * 1000), p_secs: Math.round(mi * 60), p_note: b.querySelector('#chAp').value }); if (r.err) { er.textContent = r.err; sfx.err(); return; } sfx.ok(); off(); fx.toast('送出去了，叫朋友确认'); draw(r.data); });
  }
  function chTry() { // ?chal=try：拿真手机试镜头和 GPS。不用登入，什么都不存
    chShow(`${chTop('试一试')}<h2>试镜头和 GPS</h2><p class="sub">不用登入，什么都不会存。</p><button class="ch-it" id="chT1">${chRing(0, 0, '💪', 9)}<span class="tx"><b>试俯卧撑</b><small>看镜头数得准不准</small></span></button><button class="ch-it" id="chT2">${chRing(0, 0, '🏃', 9)}<span class="tx"><b>试跑步</b><small>看距离准不准</small></span></button>`, 'try');
    const o = { base: 0, begin: async () => '', keep() {}, end: async (v, s, t) => fx.toast(v ? `试完了：${t}` : '试完了', 5000) }; chTap('chBk', chLeave); chTap('chT1', () => chCam({ ...o, goal: 20 })); chTap('chT2', () => chRun({ ...o, goal: 1000 }));
  }
  window.addEventListener('online', () => { if (chU && $('.ch-body') && !$('.ch-full')) chFlushSay(); });
