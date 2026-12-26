// 👤 假的登入 + 账号函数（跟 docs/social_sql_draft.sql 一样的规则）。只给测试用：srv.js 的 /auth 和 pp_ 函数。
module.exports = (db, old) => {
  // 登入那边照 Supabase Auth 的原码（github.com/supabase/auth，2026-12-25 看的 linking.go / external.go / magic_link.go / verify.go / user.go）：
  //   A.confirm = 「Confirm email」开关。关着（现在）= 一注册就当确认好了（email_confirmed_at 跟 created_at 同一秒），谁的 email 都可以拿去注册。
  //   Google：同一个 email 已经有人 → 接在同一个账号（号码不变）。那个账号「没确认过」→ 拿掉密码和 email 那个身份；「确认过」→ 密码照旧能用。
  //   验证码：没有账号就开一个；没确认过的账号有密码 → 先拿掉。同一个人 60 秒内不可以再寄；打错和过期都回 otp_expired。
  //   换密码：别的手机全部登出，自己留着。
  const A = { users: [], people: {}, pids: {}, olds: {}, mail: [], dead: new Set(), confirm: false, mailDown: '', skew: 0, live: [] }, ok = d => ({ data: d, error: null }), no = (code, message) => ({ data: { user: null, session: null }, error: { code, message: message || code } });
  const iso = () => new Date(Date.now() + A.skew).toISOString(), idn = (u, provider) => u.identities.push({ provider, created_at: iso(), identity_data: { email: u.email, email_verified: provider !== 'email' } });
  const pub = u => ({ id: u.id, email: u.email, created_at: u.created_at, email_confirmed_at: u.ok_at, last_sign_in_at: iso(), user_metadata: u.meta || {}, app_metadata: { providers: (u.identities || []).map(i => i.provider) }, identities: (u.identities || []).map(i => ({ ...i })) });
  let sn = 0; const ses = u => { const r = 'r-' + u.id + '~' + ++sn; A.live.push(r); return { access_token: 'au-' + u.id, refresh_token: r, user: pub(u) }; };
  const clean = s => [...String(s || '').replace(/[\u0000-\u001f\u007f-\u00a0\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u206f\u3000\u3164\ufeff]/g, ' ').replace(/ +/g, ' ').trim()].slice(0, 12).join(''), nk = s => s.replace(/ /g, '').toLowerCase(), err = m => { throw new Error(m); };
  const mk = (email, password, meta, prov = 'email') => { const u = { id: '00000000-0000-4000-8000-' + String(A.users.length + 1).padStart(12, '0'), email, password, meta, created_at: iso(), ok_at: null, identities: [] }; if (prov !== 'email' || !A.confirm) u.ok_at = iso(); idn(u, prov); A.users.push(u); return u; };
  A.mk = mk; A.ses = ses;
  const post = u => { if (A.mailDown) return no(A.mailDown, A.mailDown === 'over_email_send_rate_limit' ? 'email rate limit exceeded' : 'Error sending email'); const left = Math.ceil((60e3 - (Date.now() + A.skew - (u.sent || -1e9))) / 1000); if (left > 0) return no('over_email_send_rate_limit', `For security purposes, you can only request this after ${left} seconds.`); u.sent = Date.now() + A.skew; u.code = String(100000 + Math.floor(Math.random() * 9e5)); A.mail.push(u.email); return ok({ user: null, session: null }); };
  A.auth = (fn, a, token, rt) => {
    const u = A.users.find(x => x.email === a.email);
    if (fn === 'signUp') { if (u && (u.ok_at || !A.confirm)) return A.confirm ? ok({ user: { identities: [] }, session: null }) : no('user_already_exists', 'User already registered'); const n = u || mk(a.email, a.password, a.options && a.options.data); if (A.confirm) { const e = post(n); return e.error ? e : ok({ user: pub(n), session: null }); } return ok({ user: {}, session: ses(n) }); }
    if (fn === 'signIn') return !(u && u.password && u.password === a.password) ? no('invalid_credentials', 'Invalid login credentials') : u.ok_at || !('ok_at' in u) ? ok({ session: ses(u), user: {} }) : no('email_not_confirmed', 'Email not confirmed');
    if (fn === 'otp') { if (u && !u.ok_at) u.password = null; if (!u && a.options && a.options.shouldCreateUser === false) return no('otp_disabled', 'Signups not allowed for otp'); return post(u || mk(a.email, 'temp-' + Math.random(), {})); }
    if (fn === 'verify') { if (!u || a.type !== 'email' || !u.code || u.code !== a.token || Date.now() + A.skew - u.sent > 36e5) return no('otp_expired', 'Token has expired or is invalid'); u.code = null; if (!u.ok_at) u.ok_at = iso(); return ok({ session: ses(u), user: {} }); }
    if (fn === 'reset') { A.mail.push(a.email); return ok({}); }
    if (fn === 'update') { const m = A.users.find(x => 'au-' + x.id === token); if (!m) return no('session_not_found'); if (m.password === a.password) return no('same_password'); m.password = a.password; A.live = A.live.filter(r => !r.startsWith('r-' + m.id + '~') || r === rt); return ok({ user: {} }); }
    if (fn === 'google') { if (!u) return ok(ses(mk(a.email, null, { full_name: a.full_name, name: a.full_name }, 'google'))); if (!u.identities.some(i => i.provider === 'google')) { if (!u.ok_at) { u.password = null; u.identities = []; u.ok_at = iso(); } idn(u, 'google'); } u.meta = { ...u.meta, full_name: a.full_name, name: a.full_name }; return ok(ses(u)); }
    return no('bad');
  };
  const view = u => { const p = A.people[u]; return p ? { ...p, old: A.olds[u] || null, phones: Object.values(A.pids).filter(x => x.uid === u && x.how === 'phone').length } : null; }, phone = p => /^[a-z0-9]{4,10}$/.test(p || '') && /[a-z]/.test(p), taken = (nm, u) => Object.entries(A.people).some(([k, p]) => k !== u && nk(p.name) === nk(nm)) && err('这个名字有人用了，加一个字');
  const F = {
    pp_me: u => view(u),
    pp_start(u, a) { if (A.people[u] && A.people[u].pid) return view(u); const nm = clean(a.p_name) || err('先写你的名字'); taken(nm, u); let pid = null, tk = false; if (phone(a.p_pid)) { if (A.pids[a.p_pid]) tk = true; else { pid = a.p_pid; A.pids[pid] = { uid: u, how: 'phone' }; } } if (!pid) { pid = 'p' + u.replace(/-/g, ''); A.pids[pid] = { uid: u, how: 'new' }; } A.people[u] = { name: nm, ch: a.p_ch || '', cv: a.p_cv == null ? null : a.p_cv, pid }; return { ...view(u), taken: tk }; },
    pp_save(u, a) { const p = A.people[u] || err('先写你的名字'); if (a.p_name != null) { const nm = clean(a.p_name) || err('先写你的名字'); taken(nm, u); p.name = nm; } if (a.p_ch != null) { p.ch = a.p_ch; p.cv = a.p_cv == null ? null : a.p_cv; } return view(u); },
    pp_link(u, a) { A.people[u] || err('先写你的名字'); const q = A.pids[a.p_pid]; if (!phone(a.p_pid) || q && q.uid === u) return view(u); if (q) return { ...view(u), taken: true }; if (view(u).phones >= 6) return { ...view(u), full: true }; A.pids[a.p_pid] = { uid: u, how: 'phone' }; return view(u); },
    pp_link_old(u, a) { A.people[u] || err('先写你的名字'); if (!a.p_pw) return { ...view(u), need_pw: true }; const o = old(a.p_name, a.p_pw) || err('名字或密码不对'), q = A.pids[o.id]; if (q && q.uid !== u) err('这个旧户口已经接在别的 email 上'); A.pids[o.id] = { uid: u, how: 'old' }; A.olds[u] = { id: o.id, name: o.name, token: o.token }; A.people[u].pid = o.id; return view(u); },
  };
  const main = pid => { const q = A.pids[pid]; return q ? A.people[q.uid] : null; };
  A.fold = rows => { const P = {}; rows.forEach(r => { const m = main(r.pid), k = (m ? m.pid : r.pid) + '|' + r.game, o = P[k] || (P[k] = { ...r, pid: m ? m.pid : r.pid, name: m ? m.name : r.name, plays: 0, wins: 0, top3: 0, pts: 0 }); for (const c of ['plays', 'wins', 'top3', 'pts']) o[c] += r[c]; if (r.last_at > o.last_at) o.last_at = r.last_at; }); return Object.values(P); };
  A.rpc = (fn, a, token) => { if (!F[fn]) return { data: null, error: { message: 'no function ' + fn } }; const u = A.users.find(x => 'au-' + x.id === token); if (!u || A.dead.has(u.id)) return { data: null, error: { message: '要先登入' } }; try { return ok(JSON.parse(JSON.stringify(F[fn](u.id, a || {})))); } catch (e) { return { data: null, error: { message: e.message } }; } };
  return A;
};
