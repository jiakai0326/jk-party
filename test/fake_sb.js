(() => {
  const post = (p, b) => fetch(p, { method: 'POST', body: JSON.stringify(b) }).then(r => r.json()).catch(e => ({ data: null, error: { message: String(e) } }));
  const Q = table => { const q = { op: 'select', table, filters: [] }; const b = {
    select() { if (q.op === 'select') q.op = 'select'; return b; }, insert(row) { q.op = 'insert'; q.row = row; return b; }, upsert(row) { q.op = 'upsert'; q.row = row; return b; },
    update(row) { q.op = 'update'; q.row = row; return b; }, delete() { q.op = 'delete'; return b; }, eq(k, v) { q.filters.push([k, v]); return b; }, maybeSingle() { q.single = true; return b; },
    then(a, c) { return post('/db', q).then(a, c); } }; return b; };
  // 🤝 挑战的假登入：户口记在 localStorage，跟真的一样重开还在
  const Auth = (o = {}) => { const k = o.storageKey || 'sb-auth', get = () => { try { return o.persistSession ? JSON.parse(localStorage.getItem(k)) : null; } catch { return null; } }, put = s => { if (o.persistSession) s ? localStorage.setItem(k, JSON.stringify(s)) : localStorage.removeItem(k); }, go = fn => a => post('/auth', { fn, a }).then(r => { if (r.data && r.data.session) put(r.data.session); return r; });
    return { token: () => (get() || {}).access_token || null, getSession: () => Promise.resolve({ data: { session: get() }, error: null }), signUp: go('signUp'), signInWithPassword: go('signIn'), signOut() { put(null); return Promise.resolve({ error: null }); }, signInWithOAuth(a) { window.__oauth = a; return Promise.resolve({ data: {}, error: null }); } }; };
  window.supabase = { createClient(url, key, opt) { const auth = Auth((opt || {}).auth); return { auth,
    rpc: (fn, args) => /^ch_/.test(fn) ? (window.__chNet === 'down' ? Promise.resolve({ data: null, error: { message: 'Failed to fetch' } }) : post('/rpc', { fn, args, token: auth.token() })) : (/^party_match_/.test(fn) && window.__matchFail ? (window.__matchFail === 'throw' ? Promise.reject(new Error('Failed to fetch')) : Promise.resolve({ data: null, error: { message: 'boom' } })) : post('/rpc', { fn, args })), from: Q, // __matchFail：假装评分的函数坏了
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
