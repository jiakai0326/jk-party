  // ═══ 🤝 挑战：登入的小替身 ═══ 只在 src/auth.js（AUTH）还没有、或 AUTH.on 还没开时用。AUTH 好了、开了，就自动用 AUTH；那时可以把这个文件整个删掉。
  // 接口跟 AUTH 一样：user() / need(cb) / logout()；多两个 AUTH 也要有的：ready() = 等它读完存着的登入，client() = 登入了的 supabase 连线（拿来叫 ch_ 函数）。
  const CHA = (() => {
    let cl = null, u = null;
    const client = () => cl || (cl = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: NS + 'pg.chauth' } }));
    const set = x => (u = x ? { id: x.id, email: x.email || '', name: String((x.user_metadata || {}).name || '').slice(0, 12) } : null);
    const ready = async () => { try { const { data } = await client().auth.getSession(); set(data && data.session && data.session.user); } catch { set(null); } return u; };
    const AE = { user_already_exists: '这个 email 注册过了，按「登入」', email_exists: '这个 email 注册过了，按「登入」', invalid_credentials: 'email 或密码不对', email_not_confirmed: '还没确认 email，去信箱按链接', weak_password: '密码太简单，换长一点的', validation_failed: 'email 写得不对', email_address_invalid: 'email 写得不对', over_request_rate_limit: '试太多次了，等几分钟', over_email_send_rate_limit: '寄信太多了，等一小时再试', signup_disabled: '现在不开放注册' };
    function need(cb, o = {}) {
      if (u) return cb(); let reg = !store.get('pg.chReg', false);
      const draw = () => {
        chShow(`${chTop(reg ? '注册' : '登入')}<div class="ch-hi"><canvas class="ch-me" data-an="wave"></canvas><h1 class="gl-h1">${o.inv ? '朋友叫你一起挑战' : '先认识一下你'}</h1><p>${o.inv ? '登入后先看条件，再决定要不要加入。' : '登入一次就好，下次打开就在。'}</p></div>
          <section class="gl ch-card">${reg ? `<label for="chN">你的名字（朋友看到的）</label><input id="chN" maxlength="12" autocomplete="nickname" placeholder="例如：Jia Kai" value="${esc(me.name || '')}">` : ''}
            <label for="chE">Email</label><input id="chE" type="email" inputmode="email" autocomplete="email" autocapitalize="none" placeholder="you@gmail.com" value="${esc(ui.chE || '')}">
            <label for="chP">密码${reg ? '（最少 8 个字）' : ''}</label><input id="chP" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}">
            <p class="ch-err" id="chErr"></p><button class="gl-btn ch-w" id="chDo">${reg ? '注册' : '登入'}</button></section>
          <button class="ch-link" id="chSw">${reg ? '我有户口了，登入' : '第一次来，注册'}</button>`);
        chTap('chBk', chLeave); chTap('chSw', () => { ui.chE = $('#chE').value; reg = !reg; draw(); });
        const go = b => chBusy(b, async () => {
          const email = $('#chE').value.trim(), password = $('#chP').value, nm = reg ? $('#chN').value.trim() : ''; ui.chE = email; chErr('');
          if (reg && !nm) return chErr('写你的名字'); if (!/^\S+@\S+\.\S+$/.test(email)) return chErr('email 写得不对'); if (reg ? password.length < 8 : !password) return chErr(reg ? '密码最少 8 个字' : '写密码');
          const at = chSeq, { data, error } = await netRace(reg ? client().auth.signUp({ email, password, options: { data: { name: nm }, emailRedirectTo: chUrl(o.inv || 'me') } }) : client().auth.signInWithPassword({ email, password })); if (at !== chSeq) return;
          if (error) return chErr(AE[error.code] || (/already registered/i.test(error.message) ? AE.user_already_exists : /invalid login/i.test(error.message) ? AE.invalid_credentials : netErr(error) ? '网络不通，等一下再试' : '登入不到，等一下再试'));
          store.set('pg.chReg', true);
          if (!data.session) { if (data.user && data.user.identities && !data.user.identities.length) return chErr(AE.user_already_exists); chShow(`${chTop('注册')}<section class="gl ch-emp"><b>去信箱按确认</b><p>我们寄了一封信去<br>${esc(email)}<br>按信里的链接，再回来登入。</p></section><button class="gl-btn ch-w" id="chBack">我按了，登入</button>`); chTap('chBk', chLeave); chTap('chBack', () => { reg = false; draw(); }); return; }
          set(data.session.user); if (nm) u.name = nm; sfx.ok(); cb();
        });
        chTap('chDo', go); $('#chP').onkeydown = e => { if (e.key === 'Enter') go($('#chDo')); };
      }; draw();
    }
    return { user: () => u, need, ready, client, logout: async () => { try { await client().auth.signOut({ scope: 'local' }); } catch {} u = null; } };
  })();
