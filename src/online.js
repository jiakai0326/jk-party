  // ═════════ 🟢 谁在线、在做什么、谁的房间开着（2026-12-25）═════════
  // 一条 Supabase realtime presence 频道，不用数据库、不用 SQL。画面只用 ONLINE：
  //   ONLINE.list()      → [{ id, name, ch, cv, at: 'hall'|'game'|'room'|'chal', game, room, open, need, n, host, me }]，自己排第一个（me: true）
  //   ONLINE.on(cb)      → 名单有变才叫 cb(list)；回传一个「不要再叫我」的函数
  //   ONLINE.set({...})  → 自动算的不对时才用，例如挑战页 set({ at: 'chal' })。换房间 / 开始 / 回首页会自动清掉
  //   ONLINE.open(true)  → 房主把这间房放上大厅（写进房间的状态 st.pub，换房主也还在）；false = 收回
  // ⚠️ 名字是别人的手机送来的，长度和类型这里检查过，但画面一定要 esc()。
  // 私人房间（没有 open 过的）不送房间码：房间码就是钥匙。
  // 官方免费版：同一个人 30 秒最多 5 次 presence、整个项目一秒 20 次（supabase.com/docs/guides/realtime/limits）。
  // 所以有变才送、最少隔 2 秒、30 秒最多 3 次（刚连上那一次可以多 1 次；剩下的留给房间自己那条频道）。平常一场游戏大约 2–3 条（进房间、开始、结束）= 每人每分钟不到 1 条；站着不动 = 0 条。
  const OLC = { TOPIC: 'online-1', GAP: 2000, WIN: 30000, MAX: 3, SOON: 300, HOLD: 4000, STALE: 15000, DOG: 20000, CAP: 60, ...(window.__olc || {}) };
  const OL_AT = ['hall', 'chal', 'room', 'game']; // 两台手机一起开：排后面的比较重要
  const ol = { ch: null, key: '', up: false, busy: false, redo: false, sent: [], last: '', tm: 0, who: new Map(), rooms: new Map(), ovr: {}, ctx: '', subs: new Set(), sig: '', my: '', fireT: 0, sweepT: 0, staleT: 0, dogT: 0, dogN: 0 };
  const olDev = (() => { let d = store.get('pg.dev', ''); if (typeof d !== 'string' || !/^\w{4,16}$/.test(d)) store.set('pg.dev', (d = uid())); return d; })(); // 这台手机的号码：重连后旧的自己还没消失，靠它知道是同一台
  const olInt = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : 0);
  const olName = s => [...String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, '').trim()].slice(0, 12).join('');
  const olWant = () => (!OFF && !!sb && !document.hidden && (typeof AUTH === 'undefined' || !AUTH.on || !!AUTH.user()) ? me.id : ''); // 不连 = ''

  // 我现在的样子（从房间状态算，不用每个画面自己报）
  function olMine() {
    const name = olName(me.name || ''); if (!name) return null; // 还没写名字的人：看得到别人，别人看不到他
    const st = S, play = !!st && st.phase === 'play', hall = code === HALL, pub = !!st && (hall || !!st.pub), host = !!st && role === 'host' && !hall;
    const p = { id: me.id, name, ch: chxKey[me.ch] ? me.ch : '', cv: olInt(me.cv, 0, 40) || null, at: !st ? (ui.page === 'chal' ? 'chal' : 'hall') : play ? 'game' : hall ? 'hall' : 'room', game: '', room: pub ? code : '', open: false, need: 0, n: 0, host: host && pub, me: true };
    if (play || p.host) p.game = GAMES[st.game] ? st.game : '';
    if (p.host) { p.n = st.players.filter(x => !x.bot).length; p.need = Math.max(0, ((GAMES[st.game] || {}).min || 1) - st.players.length); p.open = !play && p.n < MAX; } // 人数只有房主报：有人进出时不会全部人一起送
    const o = ol.ovr; for (const k of ['at', 'game', 'room', 'open', 'need', 'n']) if (o[k] != null) p[k] = o[k];
    return p;
  }
  const olPack = p => [p.name, p.ch, p.cv, p.at, p.game, p.room, (p.open ? 1 : 0) + (p.host ? 2 : 0), p.need, p.n];
  // 别人送来的：什么都可能乱写。看不懂就当没有这个人，不可以弄坏画面
  function olRead1(m) {
    const s = m && m.s; if (!Array.isArray(s) || s.length < 12 || s.length > 20 || s[0] !== 1) return null;
    const [, t, dev, nm, ch, cv, at, game, room, fl, need, n] = s;
    if (typeof t !== 'number' || !(t > 0 && t < 1e14) || typeof dev !== 'string' || dev.length > 16 || typeof nm !== 'string' || nm.length > 60 || !OL_AT.includes(at)) return null;
    const name = olName(nm); if (!name) return null;
    const rm = typeof room === 'string' && /^[A-Z]{4}$/.test(room) ? room : '', f = olInt(fl, 0, 3);
    return { t, dev, p: { name, ch: typeof ch === 'string' && ch.length <= 24 && chxKey[ch] ? ch : '', cv: olInt(cv, 0, 40) || null, at, game: typeof game === 'string' && Object.prototype.hasOwnProperty.call(GAMES, game) ? game : '', room: rm, open: !!(f & 1) && at === 'room' && !!rm && rm !== HALL, need: olInt(need, 0, MAX), n: olInt(n, 0, MAX), host: !!(f & 2) && !!rm } };
  }
  function olRead(id, metas) { // 同一个号码可能有几份：同一台手机拿最新的（重连后旧的还没消失）；不同手机拿在玩的那台
    if (typeof id !== 'string' || !id || id.length > 64 || /^(__.*|constructor|prototype)$/.test(id) || /[<>"'&`\\\u0000-\u001f]/.test(id) || !Array.isArray(metas)) return null;
    const dev = new Map(); for (const m of metas.slice(-12)) { const r = olRead1(m), o = r && dev.get(r.dev); if (r && (!o || r.t > o.t)) dev.set(r.dev, r); }
    let b = null; for (const r of dev.values()) if (!b || OL_AT.indexOf(r.p.at) > OL_AT.indexOf(b.p.at) || (r.p.at === b.p.at && r.t > b.t)) b = r;
    return b && { id, ...b.p, me: false };
  }

  // ── 名单 ──
  function olList() {
    const m = olMine(), L = m ? [m] : []; for (const [k, w] of ol.who) if (k !== me.id) L.push({ ...w.p });
    const cnt = {}, seen = new Set(); L.forEach(p => { if (p.room) { cnt[p.room] = (cnt[p.room] || 0) + 1; seen.add(p.room); } });
    L.forEach(p => { if (p.host) ol.rooms.set(p.room, { game: p.game, need: p.need, n: p.n, open: p.open, at: p.at }); }); // 房主刚好锁屏：先用他最后报的
    for (const r of ol.rooms.keys()) if (!seen.has(r)) ol.rooms.delete(r);
    L.forEach(p => { if (p.host || !p.room || p.room === HALL) return; const r = ol.rooms.get(p.room); if (!r) { p.n = cnt[p.room]; return; } p.game = p.game || r.game; p.n = r.n; if (p.at === r.at) { p.need = r.need; p.open = r.open; } });
    return L;
  }
  function olFire() { if (!ol.fireT) ol.fireT = setTimeout(() => { ol.fireT = 0; const L = olList(), s = JSON.stringify(L); if (s === ol.sig) return; ol.sig = s; for (const f of [...ol.subs]) try { f(L); } catch (e) { console.error(e); } }, 120); }
  function olSweep() { clearTimeout(ol.sweepT); ol.sweepT = 0; const now = Date.now(); let nx = 0; for (const [k, w] of ol.who) if (w.gone) { const d = w.gone + OLC.HOLD - now; if (d <= 0) ol.who.delete(k); else nx = nx ? Math.min(nx, d) : d; } if (nx) ol.sweepT = setTimeout(olSweep, nx + 20); olFire(); }
  function olIn(ch) {
    if (ch !== ol.ch) return; let ps; try { ps = ch.presenceState() || {}; } catch { return; }
    const seen = new Set(), now = Date.now();
    for (const k of Object.keys(ps).slice(0, 400)) { if (k === me.id) continue; const p = olRead(k, ps[k]); if (!p) continue; seen.add(k); const w = ol.who.get(k); if (w) { w.p = p; w.gone = 0; } else if (ol.who.size < OLC.CAP) ol.who.set(k, { p, gone: 0 }); }
    for (const [k, w] of ol.who) if (!seen.has(k) && !w.gone) w.gone = now; // 不见了先等 4 秒：换网络 / 看一下 WhatsApp 就回来的，大厅不要闪
    olSweep();
  }

  // ── 送 ──
  const olSoon = ms => { if (!ol.tm) ol.tm = setTimeout(olPush, ms); };
  function olPush() {
    clearTimeout(ol.tm); ol.tm = 0; if (!ol.up || !ol.ch) return;
    const m = olMine(); if (!m) return; const a = olPack(m), sig = JSON.stringify(a); if (sig === ol.last) return;
    const now = Date.now(), Q = (ol.sent = ol.sent.filter(t => t <= now && now - t < OLC.WIN));
    const top = OLC.MAX + (ol.last ? 0 : 1), wait = Math.max(Q.length ? Q[Q.length - 1] + OLC.GAP - now : 0, Q.length >= top ? Q[Q.length - top] + OLC.WIN - now : 0); if (wait > 0) return olSoon(wait);
    Q.push(now); ol.last = sig; const ch = ol.ch, bad = () => { if (ch === ol.ch) { ol.last = ''; olSoon(5000); } };
    try { Promise.resolve(ch.track({ s: [1, now, olDev, ...a] })).then(r => { if (r === 'error' || r === 'timed out') bad(); }, bad); } catch { bad(); }
  }

  // ── 连线：一次只有一条；换身份 / 锁屏就先收掉再开 ──
  function olDog() { if (!ol.dogT) ol.dogT = setTimeout(() => { ol.dogT = 0; if (ol.ch && !ol.up) { ol.dogN++; ol.redo = true; olRun(); } }, OLC.DOG * Math.min(6, 2 ** ol.dogN)); } // 自己接不回来（被服务器关掉）：整条重开，越等越久
  function olJoin(key) {
    const ch = sb.channel(OLC.TOPIC, { config: { presence: { key } } }); ol.ch = ch; ol.key = key; ol.up = false; ol.last = ''; olDog();
    ch.on('presence', { event: 'sync' }, () => olIn(ch)).subscribe(s => {
      if (ch !== ol.ch) return;
      if (s === 'SUBSCRIBED') { ol.up = true; ol.last = ''; ol.dogN = 0; clearTimeout(ol.dogT); ol.dogT = 0; clearTimeout(ol.staleT); ol.staleT = 0; olPush(); return; }
      ol.up = false; olDog(); if (!ol.staleT) ol.staleT = setTimeout(() => { ol.staleT = 0; ol.who.clear(); olFire(); }, OLC.STALE); // 断线太久：名单已经不准，只剩自己
    });
  }
  async function olRun() {
    if (ol.busy) return; ol.busy = true;
    try { for (let i = 0; i < 20; i++) {
      const w = olWant(); if (w === ol.key && !ol.redo) break; ol.redo = false;
      if (ol.ch) { const c = ol.ch; if (w !== ol.key) { ol.who.delete(w); if (w) ol.who.delete(ol.key); } ol.ch = null; ol.key = ''; ol.up = false; ol.last = ''; clearTimeout(ol.dogT); ol.dogT = 0; clearTimeout(ol.staleT); ol.staleT = 0; try { await Promise.race([sb.removeChannel(c), new Promise(r => setTimeout(r, 3000))]); } catch {} continue; }
      if (!w) break; olJoin(w);
    } } catch (e) { ol.ch = null; ol.key = ''; } finally { ol.busy = false; }
  }

  const olCtx = force => { const c = (code || '') + '|' + (S ? S.phase : ''); if (force || c !== ol.ctx) { ol.ctx = c; ol.ovr = {}; } };
  // app 里换房间 / 开始 / 回首页都会经过 render() 或 home()，那里叫这个。没变 = 只比一次字，什么都不送
  function olSync(atHome) {
    if (OFF || !sb) return; olCtx(atHome);
    if (olWant() !== ol.key) olRun();
    const m = olMine(), sig = m ? JSON.stringify(olPack(m)) : ''; if (sig !== ol.my) { ol.my = sig; olFire(); }
    if (m && ol.up && sig !== ol.last) olSoon(OLC.SOON);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) olRun(); else setTimeout(() => olSync(), 300); }); // 锁屏 / 去别的 app：马上收线（别人看到他不见）；回来自动接上
  window.addEventListener('pageshow', e => { if (e.persisted) { ol.redo = true; olRun(); } });

  const ONLINE = {
    list: olList,
    on(cb) { ol.subs.add(cb); return () => ol.subs.delete(cb); },
    set(o) { const v = {}, q = o && typeof o === 'object' ? o : {};
      if ('at' in q) v.at = OL_AT.includes(q.at) ? q.at : null; if ('game' in q) v.game = q.game && GAMES[q.game] ? q.game : q.game == null ? null : ''; if ('room' in q) v.room = q.room == null ? null : /^[A-Z]{4}$/.test(q.room) ? q.room : '';
      if ('open' in q) v.open = q.open == null ? null : !!q.open; for (const k of ['need', 'n']) if (k in q) v[k] = q[k] == null ? null : olInt(q[k], 0, MAX);
      olCtx(); Object.assign(ol.ovr, v); olSync(); },
    open(on = true) { return S && role === 'host' && code !== HALL ? save(st => { if (!!st.pub === !!on) return false; st.pub = on ? 1 : 0; }) : Promise.resolve(false); },
  };
