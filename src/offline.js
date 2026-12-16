// ✈️ 离线模式（2026-12-16）：没网的时候，把「服务器」放在这台手机里面。
// 跟 Supabase 一样的用法（from / rpc / channel），但资料只存在这台手机（localStorage），所以只能一台手机玩（一个人对电脑）。
// 什么时候用：他按了「✈️ 离线玩」（pg.offline = 1）、联机工具载不到、或手机说没网。
(() => {
  const why = (() => { try { if (localStorage.getItem('pg.offline') === '1') return 'flag'; } catch {} if (!window.supabase) return 'nosb'; if (navigator.onLine === false) return 'nonet'; return ''; })();
  window.__jkOff = why;
  if (!why) return;
  const KEY = 'pg.offdb', clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
  let db; try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (!db || typeof db !== 'object') db = {};
  for (const t of ['ndg_rooms', 'ndg_players', 'party_config', 'party_feedback']) if (!Array.isArray(db[t])) db[t] = [];
  db.stats = db.stats || {}; db.statKeys = db.statKeys || [];
  let saveT = 0; const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { db.statKeys = db.statKeys.slice(-500); localStorage.setItem(KEY, JSON.stringify(db)); } catch {} }, 250); };
  const pk = { ndg_rooms: ['code'], ndg_players: ['code', 'pid'], party_config: ['k'] };
  const match = (r, f) => f.every(([k, v]) => String(r[k]) === String(v));
  const chans = new Set();
  const change = (table, ev, nw, old) => setTimeout(() => chans.forEach(ch => ch._pg(table, ev, clone(nw), clone(old))), 0);
  const ok = data => Promise.resolve({ data, error: null });
  function exec(q) {
    const T = db[q.table] || (db[q.table] = []), f = q.filters;
    if (q.op === 'select') { const r = T.filter(x => match(x, f)).map(clone); return ok(q.single ? r[0] || null : r); }
    if (q.op === 'insert' || q.op === 'upsert') {
      const rows = Array.isArray(q.row) ? q.row : [q.row], keys = pk[q.table];
      for (const row0 of rows) {
        const row = clone(row0), ex = keys && T.find(x => keys.every(k => x[k] === row[k]));
        if (ex && q.op === 'insert') return Promise.resolve({ data: null, error: { message: 'duplicate', code: '23505' } });
        if (ex) { const old = clone(ex); Object.assign(ex, row); change(q.table, 'UPDATE', ex, old); }
        else { if (q.table === 'party_feedback' && row.id == null) row.id = Date.now(); T.push(row); change(q.table, 'INSERT', row, null); }
      }
      persist(); return ok(null);
    }
    if (q.op === 'update') { const r = T.filter(x => match(x, f)); r.forEach(x => { const old = clone(x); Object.assign(x, clone(q.row)); change(q.table, 'UPDATE', x, old); }); persist(); return ok(r.map(x => ({ ver: x.ver }))); }
    if (q.op === 'delete') { const r = T.filter(x => match(x, f)); db[q.table] = T.filter(x => !match(x, f)); r.forEach(x => change(q.table, 'DELETE', null, x)); persist(); return ok(null); }
    return Promise.resolve({ data: null, error: { message: 'bad' } });
  }
  const from = table => { const q = { op: 'select', table, filters: [] }, b = {
    select() { return b; }, insert(row) { q.op = 'insert'; q.row = row; return b; }, upsert(row) { q.op = 'upsert'; q.row = row; return b; },
    update(row) { q.op = 'update'; q.row = row; return b; }, delete() { q.op = 'delete'; return b; },
    eq(k, v) { q.filters.push([k, v]); return b; }, in() { return b; }, order() { return b; }, limit() { return b; }, maybeSingle() { q.single = true; return b; }, single() { q.single = true; return b; },
    then(a, c) { return exec(q).then(a, c); } }; return b; };
  function rpc(fn, a = {}) {
    if (fn === 'party_stat_add') { // 离线也记数据表（只记在这台手机）
      if (!a.p_pid || db.statKeys.includes(a.p_key)) return ok(null); db.statKeys.push(a.p_key);
      const k = a.p_pid + '|' + a.p_game, r = db.stats[k] || (db.stats[k] = { pid: a.p_pid, game: a.p_game, name: '', plays: 0, wins: 0, top3: 0, pts: 0 }), rk = a.p_rank | 0;
      r.name = a.p_name || r.name; r.plays++; r.wins += rk === 1 ? 1 : 0; r.top3 += rk >= 1 && rk <= 3 ? 1 : 0; r.pts += rk >= 1 && rk <= 3 ? 4 - rk : 0; r.last_at = new Date().toISOString();
      persist(); return ok(null);
    }
    if (fn === 'party_stat_board') return ok(Object.values(db.stats).filter(r => !a.p_game || r.game === a.p_game).map(clone));
    if (fn === 'jk_board') return ok([]);
    if (fn === 'jk_record') return ok(true);
    if (fn === 'jk_login' || fn === 'jk_register') return Promise.resolve({ data: null, error: { message: '离线模式不能登入，有网再登' } });
    return ok(null); // 超级密码、feedback 列表这些离线都没有
  }
  function channel(name, cfg) {
    const key = (cfg && cfg.config && cfg.config.presence && cfg.config.presence.key) || 'me', hs = [];
    const ch = {
      on(type, f, cb) { hs.push({ type, f, cb }); return ch; },
      subscribe(cb) { chans.add(ch); setTimeout(() => { cb && cb('SUBSCRIBED'); hs.filter(h => h.type === 'presence').forEach(h => h.cb()); }, 0); return ch; },
      track() { setTimeout(() => hs.filter(h => h.type === 'presence').forEach(h => h.cb()), 0); return Promise.resolve('ok'); },
      untrack() { return Promise.resolve('ok'); },
      presenceState() { return { [key]: [{}] }; },
      send() { return Promise.resolve('ok'); }, // 只有自己一个人，广播没有人收
      unsubscribe() { chans.delete(ch); return Promise.resolve('ok'); },
      _pg(table, ev, nw, old) { hs.filter(h => h.type === 'postgres_changes' && h.f.table === table && (h.f.event === '*' || h.f.event === ev)).forEach(h => { if (h.f.filter) { const [k, v] = h.f.filter.split('=eq.'); const r = nw || old; if (!r || String(r[k]) !== v) return; } h.cb({ new: nw, old }); }); },
    };
    return ch;
  }
  window.supabase = { createClient() { return { from, rpc, channel, removeChannel(ch) { if (ch) chans.delete(ch); return Promise.resolve('ok'); }, removeAllChannels() { chans.clear(); return Promise.resolve([]); } }; } };
})();
