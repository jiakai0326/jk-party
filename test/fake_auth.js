// 👤 假的登入 + 账号函数（跟 docs/social_sql_draft.sql 一样的规则）。只给测试用：srv.js 的 /auth 和 pp_ 函数。
module.exports = (db, old) => {
  const A = { users: [], people: {}, pids: {}, olds: {}, mail: [], dead: new Set() }, ok = d => ({ data: d, error: null }), no = (code, message) => ({ data: { user: null, session: null }, error: { code, message: message || code } });
  const ses = u => ({ access_token: 'au-' + u.id, refresh_token: 'r-' + u.id, user: { id: u.id, email: u.email, user_metadata: u.meta || {}, identities: [{}] } });
  const clean = s => [...String(s || '').replace(/[\u0000-\u001f\u007f-\u00a0\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u206f\u3000\u3164\ufeff]/g, ' ').replace(/ +/g, ' ').trim()].slice(0, 12).join(''), nk = s => s.replace(/ /g, '').toLowerCase(), err = m => { throw new Error(m); };
  const mk = (email, password, meta) => { const u = { id: '00000000-0000-4000-8000-' + String(A.users.length + 1).padStart(12, '0'), email, password, meta }; A.users.push(u); return u; };
  A.mk = mk; A.ses = ses;
  A.auth = (fn, a, token) => {
    const u = A.users.find(x => x.email === a.email);
    if (fn === 'signUp') { if (u) return no('user_already_exists', 'User already registered'); return ok({ user: {}, session: ses(mk(a.email, a.password, a.options && a.options.data)) }); }
    if (fn === 'signIn') return u && u.password === a.password ? ok({ session: ses(u), user: {} }) : no('invalid_credentials', 'Invalid login credentials');
    if (fn === 'reset') { A.mail.push(a.email); return ok({}); }
    if (fn === 'update') { const m = A.users.find(x => 'au-' + x.id === token); if (!m) return no('session_not_found'); m.password = a.password; return ok({ user: {} }); }
    if (fn === 'google') { const g = u || mk(a.email, null, { full_name: a.full_name }); return ok(ses(g)); }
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
