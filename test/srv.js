// 假的 Supabase：内存表 + SSE 当 realtime。只给测试用。
const http = require('http'), fs = require('fs'), path = require('path');
module.exports = function start({ lat = 0, html, live }) { // live：照上线的开关跑。平常的测试先关掉登入和挑战（登入的画面由 t_auth、t_try、t_on 测），不然每个测试都会先看到登入页
  const page = () => { const t = fs.readFileSync(html, 'utf8'); return live ? t : t.replace(/<script/, '<script>window.__authOn = window.__authOn || { on: false }; window.__chalOn = window.__chalOn || { chal: false };</script><script'); };
  // 照真的 Supabase 免费版：送一条 = 1 + 每个收到的人 1，过去一分钟平均一秒超过 100 条 → 房间的线全部关掉，降下来才接得回来。平常不开（LIM.on）
  const LIM = { on: 0, max: 100, b: [], kicks: [] }, full = topic => { const now = Date.now(), n = 1 + [...subs].filter(s => s.topic === topic).length - 1; LIM.b.push([now, n]); while (LIM.b.length && LIM.b[0][0] < now - 60000) LIM.b.shift(); const len = Math.min(60, Math.max(1, (now - LIM.on) / 1000)), avg = LIM.b.reduce((a, x) => a + x[1], 0) / len; LIM.avg = Math.round(avg); if (len < 10 || avg <= LIM.max) return false; LIM.b.pop(); if (now - (LIM.kicks[LIM.kicks.length - 1] || 0) > 2500) { LIM.kicks.push(now); for (const s of [...subs]) if (s.topic === topic) s.res.end(); } return true; };
  const db = { ndg_rooms: [], ndg_players: [], party_config: [], party_feedback: [], users: {} }, subs = new Set(), tracks = [], bcs = [];
  const chal = require('./fake_chal')(); // 🤝 挑战
  const pk = { ndg_rooms: ['code'], ndg_players: ['code', 'pid'], party_config: ['k'] };
  const emit = (topic, msg, except) => { for (const s of subs) if (s.topic === topic && s !== except) setTimeout(() => { try { s.res.write('data: ' + JSON.stringify(msg) + '\n\n'); } catch {} }, lat); };
  const presMsg = topic => { const on = [...subs].filter(s => s.topic === topic && s.tracked); return ({ t: 'presence', keys: [...new Set(on.map(s => s.key))], metas: Object.fromEntries(on.map(s => [s.key, s.meta || {}])), ...(topic.startsWith('online') ? { all: on.reduce((o, s) => ((o[s.key] = o[s.key] || []).push(s.meta || {}), o), Object.create(null)) } : {}) }); }, pres = topic => emit(topic, presMsg(topic));
  const change = (table, ev, nw, old) => { for (const s of subs) setTimeout(() => { try { s.res.write('data: ' + JSON.stringify({ t: 'pg', table, ev, new: nw, old }) + '\n\n'); } catch {} }, lat + 30); };
  const match = (r, f) => f.every(([k, v]) => String(r[k]) === String(v));
  const rpc = (fn, a) => {
    const adm = pw => pw === 'test123' || pw === 'tok-shuaideman';
    if (fn === 'party_super') return adm(a.pw);
    if (fn === 'jk_register' || fn === 'jk_login') { const u = db.users[a.p_name] || (db.users[a.p_name] = { id: 'u-' + a.p_name, name: a.p_name, token: 'tok-' + a.p_name }); return { ok: true, ...u }; }
    if (fn === 'party_stat_add') { db.statKeys = db.statKeys || new Set(); db.stats = db.stats || {}; if (!a.p_pid || db.statKeys.has(a.p_key)) return null; db.statKeys.add(a.p_key); const k = a.p_pid + '|' + a.p_game, r = db.stats[k] || (db.stats[k] = { pid: a.p_pid, game: a.p_game, name: '', plays: 0, wins: 0, top3: 0, pts: 0 }), rk = a.p_rank | 0; r.name = a.p_name; r.plays++; r.wins += rk === 1 ? 1 : 0; r.top3 += rk >= 1 && rk <= 3 ? 1 : 0; r.pts += rk >= 1 && rk <= 3 ? 4 - rk : 0; r.last_at = new Date().toISOString(); return null; }
    if (fn === 'party_stat_board') return Object.values(db.stats || {}).filter(r => !a.p_game || r.game === a.p_game);
    if (fn === 'party_match_add') { // 跟 docs/match_sql_draft.sql 一样的规则
      const M = db.matches || (db.matches = new Map()), d = a.p_d; db.matchCalls = (db.matchCalls || 0) + 1;
      if (!a.p_pid || a.p_pid.length > 64 || !a.p_game || !a.p_key || a.p_key.length > 120 || !(a.p_score >= 0 && a.p_score <= 10) || !d || typeof d !== 'object' || Array.isArray(d) || JSON.stringify(d).length > 1000 || M.has(a.p_key)) return null;
      M.set(a.p_key, { k: a.p_key, pid: a.p_pid, game: a.p_game, name: String(a.p_name || '').slice(0, 24), score: Math.round(a.p_score * 10) / 10, d, at: M.size }); return null; }
    if (fn === 'party_match_board') { const P = {}; [...(db.matches || new Map()).values()].filter(r => r.game === a.p_game).sort((x, y) => y.at - x.at).forEach(r => (P[r.pid] = P[r.pid] || []).push(r));
      return Object.values(P).map(L => { const l = L.slice(0, 20), d = {}; L.forEach(r => Object.entries(r.d).forEach(([k, v]) => { if (typeof v === 'number') d[k] = (d[k] || 0) + v; })); return { pid: L[0].pid, name: L[0].name, n: L.length, rating: Math.round(l.reduce((t, r) => t + r.score, 0) / l.length * 10) / 10, best: Math.max(...L.map(r => r.score)), d }; }).sort((x, y) => y.rating - x.rating || y.n - x.n); }
    if (fn === 'jk_board') return []; if (fn === 'jk_mine') return null; if (fn === 'jk_record') return true;
    if (fn === 'party_admin_set') { if (!adm(a.pw)) return false; db.party_config = db.party_config.filter(r => r.k !== a.key); db.party_config.push({ k: a.key, v: a.val }); return true; }
    if (fn === 'party_feedback_list') return adm(a.pw) ? db.party_feedback : [];
    if (fn === 'party_feedback_done') { const f = db.party_feedback.find(x => x.id === a.fid); if (f) f.done = a.d; return true; }
    return null;
  };
  const au = db.au = require('./fake_auth')(db, (n, pw) => { const u = db.users[n]; return u && (u.pw || 'pw1234') === pw ? u : null; }); // 👤 登入
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/' || u.pathname === '/index.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(page()); }
    if (u.pathname === '/version.json') { const f = path.join(path.dirname(html), 'version.json'), ok = fs.existsSync(f); res.writeHead(ok ? 200 : 404, { 'content-type': 'application/json' }); return res.end(ok ? fs.readFileSync(f) : '{}'); } // 🆕 有新版的提示问这个（news.js）
    if (/^\/covers\/[a-z0-9_]+\.webp$/.test(u.pathname)) { const f = path.join(path.dirname(html), u.pathname), ok = fs.existsSync(f); res.writeHead(ok ? 200 : 404, { 'content-type': 'image/webp' }); return res.end(ok ? fs.readFileSync(f) : ''); } // 游戏封面
    if (u.pathname === '/fake-sb.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(fs.readFileSync(path.join(__dirname, 'fake_sb.js'))); }
    if (u.pathname === '/rt') { res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' }); const s = { res, topic: u.searchParams.get('topic'), key: u.searchParams.get('key'), tracked: false, id: u.searchParams.get('id') }; subs.add(s); res.write('data: {"t":"ok"}\n\n'); if (s.topic.startsWith('online')) res.write('data: ' + JSON.stringify(presMsg(s.topic)) + '\n\n'); /* 真的 Supabase 一连上就给名单（还没写名字的人也看得到别人） */ req.on('close', () => { subs.delete(s); pres(s.topic); }); return; }
    let body = ''; req.on('data', d => (body += d)); req.on('end', () => {
      const b = body ? JSON.parse(body) : {}, json = o => setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); }, lat);
      if (u.pathname === '/track') { const s = [...subs].filter(x => x.id === b.id).pop(); /* 断网 30 秒后重连：旧的那条还没收掉，要登记在新的那条上，不然旧的一收，名单就永远没有他 */ if (s) { s.tracked = true; s.meta = b.meta || {}; tracks.push({ topic: s.topic, key: s.key, at: Date.now(), meta: s.meta }); pres(s.topic); } return json({}); }
      if (u.pathname === '/bc') { const s = [...subs].find(x => x.id === b.id); if (LIM.on && full(b.topic)) return json({ error: { message: '429' } }); if (b.event === 'call') bcs.push({ topic: b.topic, key: s && s.key, at: Date.now(), payload: b.payload }); emit(b.topic, { t: 'bc', event: b.event, payload: b.payload }, s); return json({}); }
      if (u.pathname === '/auth' && !/chauth$/.test(b.k || '')) return json(au.auth(b.fn, b.a || {}, b.token, b.rt)); // AUTH 开着：一个登入，挑战也用它
      if (u.pathname === '/rpc' && /^(ch|sp)_/.test(b.fn) && /^au-/.test(b.token || '')) { // 共用名字表（docs/social_all.sql）
        const id = b.token.slice(3), D = chal.db; if (!au.users.some(x => x.id === id) || au.dead.has(id)) return json({ data: null, error: { message: '要先登入' } }); D.uniq = true; for (const x of au.users) if (!D.users.some(y => y.id === x.id)) D.users.push({ id: x.id, email: 'au ' + x.email }); for (const [k, p] of Object.entries(au.people)) { D.people.set(k, p.name); D.face.set(k, { ch: p.ch, cv: p.cv }); D.pid.set(k, p.pid); } for (const [k, q] of Object.entries(au.pids)) D.pids.set(k, q.uid);
        const r = chal.rpc(b.fn, b.args, 'ch-' + id); if (b.fn === 'ch_name' && !r.error) { const p = au.people[id] || (au.people[id] = { pid: '' }), f = D.face.get(id) || {}; Object.assign(p, { name: D.people.get(id), ch: f.ch || '', cv: f.cv ?? null }); } return json(r); }
      if (u.pathname === '/rpc' && b.fn === 'pp_stat_board') return json({ data: au.fold(rpc('party_stat_board', b.args || {})), error: null });
      if (u.pathname === '/rpc' && b.fn === 'pp_match_board') return json({ data: rpc('party_match_board', b.args || {}), error: null });
      if (u.pathname === '/rpc' && /^pp_/.test(b.fn)) return json(au.rpc(b.fn, b.args, b.token));
      if (u.pathname === '/auth') return json(chal.auth(b.fn, b.a || {}));
      if (u.pathname === '/rpc' && /^(ch|sp)_/.test(b.fn)) return json(chal.rpc(b.fn, b.args, b.token));
      if (u.pathname === '/rpc') return json({ data: rpc(b.fn, b.args || {}), error: null });
      if (u.pathname === '/db' && /^(ch|sp)_/.test(b.table)) return json({ data: null, error: { message: 'permission denied for table ' + b.table, code: '42501' } }); // 挑战的表：手机不能直接写
      if (u.pathname === '/db') {
        const T = db[b.table] || (db[b.table] = []), f = b.filters || [];
        if (b.op === 'select') { const r = T.filter(x => match(x, f)); return json({ data: b.single ? r[0] || null : r, error: null }); }
        if (b.op === 'insert' || b.op === 'upsert') { const keys = pk[b.table], ex = keys && T.find(x => keys.every(k => x[k] === b.row[k])); if (ex && b.op === 'insert') return json({ data: null, error: { message: 'duplicate', code: '23505' } }); if (ex) { const old = { ...ex }; Object.assign(ex, b.row); change(b.table, 'UPDATE', ex, old); } else { if (b.table === 'party_feedback') b.row.id = T.length + 1; T.push(b.row); change(b.table, 'INSERT', b.row, null); } return json({ data: null, error: null }); }
        if (b.op === 'update') { const r = T.filter(x => match(x, f)); r.forEach(x => { const old = { ...x }; Object.assign(x, b.row); change(b.table, 'UPDATE', JSON.parse(JSON.stringify(x)), old); }); return json({ data: r.map(x => ({ ver: x.ver })), error: null }); }
        if (b.op === 'delete') { const r = T.filter(x => match(x, f)); db[b.table] = T.filter(x => !match(x, f)); r.forEach(x => change(b.table, 'DELETE', null, x)); return json({ data: null, error: null }); }
      }
      json({ error: { message: 'bad' } });
    });
  });
  return new Promise(r => srv.listen(0, () => r({ port: srv.address().port, close: () => srv.close(), LIM, db, chal, tracks, bcs, subs, ghost: (topic, key, meta) => { const s = { res: { write() {}, end() {} }, topic, key, tracked: true, id: 'g' + Math.random(), meta }; subs.add(s); pres(topic); return () => { subs.delete(s); pres(topic); }; }, // ghost：一个假的人 / 坏资料 / 断线后还没消失的旧的自己
    drop: key => { for (const s of [...subs]) if (s.key === key) s.res.end(); } })));
};
