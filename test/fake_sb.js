(() => {
  const post = (p, b) => fetch(p, { method: 'POST', body: JSON.stringify(b) }).then(r => r.json()).catch(e => ({ data: null, error: { message: String(e) } }));
  const Q = table => { const q = { op: 'select', table, filters: [] }; const b = {
    select() { if (q.op === 'select') q.op = 'select'; return b; }, insert(row) { q.op = 'insert'; q.row = row; return b; }, upsert(row) { q.op = 'upsert'; q.row = row; return b; },
    update(row) { q.op = 'update'; q.row = row; return b; }, delete() { q.op = 'delete'; return b; }, eq(k, v) { q.filters.push([k, v]); return b; }, maybeSingle() { q.single = true; return b; },
    then(a, c) { return post('/db', q).then(a, c); } }; return b; };
  // 👤 假登入：户口记在 localStorage（跟真的一样重开还在）。window.__noAuthNet = 登入的服务器连不到；真的 supabase 没网络时 getSession 会回空，但是不会清掉存着的
  const down = () => window.__noAuthNet || !navigator.onLine, DN = { data: { session: null, user: null }, error: { message: 'Failed to fetch' } };
  const Auth = (o = {}) => { let mem = null; /* 真的：不存的 client 也会把登入放在记忆里 */ const k = o.storageKey || 'sb-auth', subs = [], fire = (e, s) => setTimeout(() => subs.forEach(f => f(e, s)), 0), get = () => { try { return o.persistSession ? JSON.parse(localStorage.getItem(k)) : mem; } catch { return null; } }, put = s => { if (o.persistSession) s ? localStorage.setItem(k, JSON.stringify(s)) : localStorage.removeItem(k); else mem = s; }, tok = () => (get() || {}).access_token || null;
    const go = fn => a => (down() ? Promise.resolve(DN) : post('/auth', { fn, a, k, token: tok() }).then(r => { if (r.data && r.data.session) { put(r.data.session); fire('SIGNED_IN', r.data.session); } return r; }));
    let boot = Promise.resolve(); if (o.detectSessionInUrl !== false /* 真的默认是开的 */ && /[#&]access_token=/.test(location.hash)) { const h = new URLSearchParams(location.hash.slice(1)); try { put(JSON.parse(h.get('fake'))); } catch {} boot = Promise.resolve().then(() => { history.replaceState(null, '', location.pathname + location.search); fire(h.get('type') === 'recovery' ? 'PASSWORD_RECOVERY' : 'SIGNED_IN', get()); }); }
    window.__auKick = () => { put(null); fire('SIGNED_OUT', null); }; // 服务器说这个登入作废了
    return { token: tok, onAuthStateChange(f) { subs.push(f); return { data: { subscription: { unsubscribe() {} } } }; }, getSession: () => window.__sessHang ? new Promise(() => {}) /* 网络很慢：一直没回 */ : boot.then(() => (down() ? DN : { data: { session: get() }, error: null })), signUp: go('signUp'), signInWithPassword: go('signIn'), updateUser: go('update'), resetPasswordForEmail: (email, x) => { window.__reset = x; return go('reset')({ email }); },
      signOut() { put(null); fire('SIGNED_OUT', null); return Promise.resolve({ error: null }); }, signInWithOAuth(a) { window.__oauth = a; return Promise.resolve({ data: {}, error: null }); } }; };
  window.supabase = { createClient(url, key, opt) { const auth = Auth((opt || {}).auth); (window.__clients = window.__clients || []).push(((opt || {}).auth || {}).storageKey || ''); (window.__clientOpts = window.__clientOpts || []).push((opt || {}).auth || {}); auth.opt = (opt || {}).auth || {}; return { auth,
    rpc: (fn, args) => /^ch_/.test(fn) ? (window.__chNet === 'err' ? Promise.resolve({ data: null, error: { message: 'Could not query the database for the schema cache. Retrying.', code: 'PGRST002', details: null, hint: null } }) /* 真的 Supabase 一时出错：有号码、没有中文 */ : window.__chNet === 'down' || down() ? Promise.resolve({ data: null, error: { message: 'Failed to fetch' } }) : post('/rpc', { fn, args, token: auth.token() })) : /^pp_/.test(fn) ? (down() ? Promise.resolve({ data: null, error: { message: 'Failed to fetch' } }) : post('/rpc', { fn, args, token: auth.token() })) : (/^party_match_/.test(fn) && window.__matchFail ? (window.__matchFail === 'throw' ? Promise.reject(new Error('Failed to fetch')) : Promise.resolve({ data: null, error: { message: 'boom' } })) : post('/rpc', { fn, args })), from: Q, // __matchFail：假装评分的函数坏了
    channel(name, cfg) { const id = Math.random().toString(36).slice(2), key = cfg.config.presence.key, hs = []; let es, keys = [], metas = {}, all = null;
      const ch = { on(type, f, cb) { hs.push({ type, f, cb }); return ch; },
        subscribe(cb) { es = new EventSource(`/rt?topic=${name}&key=${key}&id=${id}`); es.onmessage = e => { const m = JSON.parse(e.data);
            if (m.t === 'ok') cb && cb('SUBSCRIBED');
            if (m.t === 'presence') { keys = m.keys; metas = m.metas || {}; all = m.all || null; hs.filter(h => h.type === 'presence').forEach(h => h.cb()); }
            if (m.t === 'bc') hs.filter(h => h.type === 'broadcast' && h.f.event === m.event).forEach(h => h.cb({ payload: m.payload }));
            if (m.t === 'pg') hs.filter(h => h.type === 'postgres_changes' && h.f.table === m.table && (h.f.event === '*' || h.f.event === m.ev)).forEach(h => { if (h.f.filter) { const [k, v] = h.f.filter.split('=eq.'); const r = m.new || m.old; if (!r || String(r[k]) !== v) return; } h.cb({ new: m.new, old: m.old }); }); }; return ch; },
        track(meta) { return post('/track', { id, meta }); }, presenceState() { return all || Object.fromEntries(keys.map(k => [k, [metas[k] || {}]])); },
        send(m) { return post('/bc', { id, topic: name, event: m.event, payload: m.payload }); }, _close() { es && es.close(); } }; return ch; },
    removeChannel(ch) { ch._close(); } }; } };
})();
