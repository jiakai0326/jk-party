// 🚪 进房间 / 开房间的那一下网络不通：不要马上放弃（2026-12-25 加）。旧版：失败一次就回首页，还给一行英文 = FAIL
//   安静地再试、画面写在做什么；真的不通才讲人话；连按两下不会进两次；开房间回条丢了不会开出第二间。
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms = 8000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(80); } return v; };
(async () => {
  const srv = await boot({ lat: 30 }); const h = await client('Jia'), code = (await h.st()).code, a = await client('小明', { room: code }), id = await a.ev(() => window.__party.me.id);
  await until(async () => (await h.st()).players.length === 2); await sleep(300);
  let mode = '', n = 0;
  await a.page.route('**/db', async r => { let q = {}; try { q = JSON.parse(r.request().postData()); } catch {} if (!mode) return r.fallback();
    const sel = q.op === 'select' && q.table === 'ndg_rooms', up = q.op === 'upsert' && q.table === 'ndg_players', ins = q.op === 'insert' && q.table === 'ndg_rooms';
    if (mode === 'sel2' && sel) return ++n <= 2 ? r.abort() : r.fallback(); if (mode === 'up2' && up) return ++n <= 2 ? r.abort() : r.fallback(); if (mode === 'dead') return r.abort();
    if (mode === 'ins2' && ins) return ++n <= 2 ? r.abort() : r.fallback(); if (mode === 'inslost' && ins) { if (++n === 1) { await r.fetch(); return r.abort(); } return r.fallback(); } return r.fallback(); });
  // 记下画面上出现过的字、连了几条线
  await a.ev(() => { window.__txt = []; setInterval(() => { const p = document.querySelector('.center p'); if (p && window.__txt[window.__txt.length - 1] !== p.textContent) window.__txt.push(p.textContent); }, 30); window.__es = 0; const O = window.EventSource; window.EventSource = function (u) { window.__es++; return new O(u); }; });
  const home = async () => { await a.ev(() => window.__party.x('home')()); await a.page.waitForSelector('#join'); await a.ev(() => { window.__txt.length = 0; window.__es = 0; }); };
  const inRoom = () => until(async () => (await a.has('.lobby')) && (await a.ev(() => window.__party.state() && window.__party.state().code)), 15000);
  const rowsOf = c => srv.db.ndg_players.filter(r => r.code === c && r.pid === id).length, pageErr = () => a.ev(() => { const e = document.querySelector('.err'); return e ? e.textContent : ''; });

  await home(); mode = 'sel2'; n = 0; await a.page.click('#join'); let c = await inRoom(); mode = ''; let tx = await a.ev(() => window.__txt.slice());
  say('room lookup fails twice: still gets in, quietly', c === code, JSON.stringify(tx));
  say('…and the screen said it was trying again (no error text)', tx.some(t => /再试一次/.test(t)) && !tx.some(t => /fetch|Error|timeout/i.test(t)), JSON.stringify(tx));
  await home(); mode = 'up2'; n = 0; await a.page.click('#join'); c = await inRoom(); mode = ''; await sleep(400);
  say('sign-up fails twice: still gets in, listed once', c === code && rowsOf(code) === 1 && (await h.st()).players.filter(p => p.id === id).length === 1, 'rows ' + rowsOf(code));
  await home(); mode = 'dead'; n = 0; await a.page.click('#join'); await until(async () => (await a.has('#join')) && (await pageErr()), 30000); const err = await pageErr(); mode = '';
  say('no network at all: gives up after a few tries, in plain words', /连不到服务器/.test(err) && !/fetch|Error|timeout|TypeError/i.test(err), JSON.stringify(err));
  // 连按两下
  await home(); await a.ev(c => { const j = window.__party.x('joinRoom'); j(c); j(c); }, code); c = await inRoom(); await sleep(1200);
  say('tapping join twice: one connection, one row', c === code && (await a.ev(() => window.__es)) === 1 && rowsOf(code) === 1, 'connections ' + (await a.ev(() => window.__es)));
  await home(); await a.ev(c => { const j = window.__party.x('joinRoom'); j(c); setTimeout(() => j(c), 70); }, code); c = await inRoom(); await sleep(1200);
  say('tapping again a moment later: still one connection', c === code && (await a.ev(() => window.__es)) === 1, 'connections ' + (await a.ev(() => window.__es)));
  say('host sees him online once', (await h.st()).players.filter(p => p.id === id).length === 1 && (await h.ev(i => window.__party.x('online').has(i), id)));
  // 开房间
  await home(); let r0 = srv.db.ndg_rooms.length; mode = 'ins2'; n = 0; await a.ev(() => { window.__party.x('createRoom')(); }); c = await inRoom(); mode = ''; await sleep(300);
  say('create room fails twice: room opens anyway, exactly one new room', !!c && c !== code && srv.db.ndg_rooms.length === r0 + 1 && (await a.st()).hostId === id, `${c} rooms ${r0} → ${srv.db.ndg_rooms.length}`);
  await home(); r0 = srv.db.ndg_rooms.length; mode = 'inslost'; n = 0; await a.ev(() => { window.__party.x('createRoom')(); }); c = await inRoom(); mode = ''; await sleep(300);
  say('room was created but the answer got lost: he lands in that room, no second room', !!c && srv.db.ndg_rooms.length === r0 + 1 && (await a.st()).hostId === id && srv.db.ndg_rooms.some(r => r.code === c), `${c} rooms ${r0} → ${srv.db.ndg_rooms.length} ${JSON.stringify(await pageErr().catch(() => ''))}`);
  const e = (await done([])).filter(x => !/Failed to fetch|ERR_|Failed to load/.test(x)); console.log('ERRORS', JSON.stringify(e)); console.log(bad || e.length ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
