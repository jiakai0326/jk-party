// 🔒 手机锁屏 / 切去别的 app，可是线还连着：以前大家一直等到线真的断（几十秒），现在手机自己先讲「画面关了」（2026-12-25 加）
//   只是看一下讯息几秒就回来：什么都不会发生。旧版：线没断就永远等 = FAIL。  node test/t_lock.js [turn|host]
const { boot, client, sleep, done } = require('./lib');
const only = process.argv[2], want = k => !only || only === k; let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(150); } return v; };
const id = c => c.ev(() => window.__party.me.id);
// 假装锁屏：画面关了（document.hidden），线没有断，网页也不再做事（真的手机会整个停住）
const lock = c => c.ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
const unlock = c => c.ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
(async () => {
  await boot({ lat: 40 });
  const room = async () => { const h = await client('Jia'); const code = await h.ev(() => window.__party.state().code); const b = await client('小红', { room: code }), a = await client('小明', { room: code }); await until(async () => (await h.st()).players.length === 3, 8000); return { h, a, b, H: await id(h), A: await id(a), B: await id(b) }; };
  const note = c => c.ev(() => { const e = document.getElementById('awayN'); return e && !e.hidden ? e.textContent : ''; });
  if (want('turn')) {
    const r = await room(), turnA = c => c.ev(A => { const g = window.__party.state().g; return g.p[g.turn] === A; }, r.A), cnt = () => r.h.ev(() => window.__party.state().g.b.filter(v => v >= 0).length);
    await r.h.ev(([H, A]) => window.__party.save(st => { st.players = st.players.filter(p => !p.bot); st.game = 'c4'; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.x('GAMES').c4.start(st, [A, H]) || st.g; st.g.turn = st.g.p.indexOf(A); }), [r.H, r.A]); await sleep(800);
    say('setup: his turn, he is online', (await turnA(r.h)) && (await r.h.ev(A => window.__party.x('online').has(A), r.A)));
    // 看一下讯息 5 秒
    await lock(r.a); await sleep(5000); const n5 = await note(r.h); await unlock(r.a); await sleep(1500);
    say('looked away 5 s: the others see a small line, nothing is done for him', /小明/.test(n5) && (await turnA(r.h)) && (await cnt()) === 0, n5);
    say('back: the line is gone', !(await note(r.h)), await note(r.h));
    await sleep(12000); say('12 s later: still his own turn (the count started again from zero)', (await turnA(r.h)) && (await cnt()) === 0);
    // 锁屏很久，线一直连着
    await lock(r.a); const t0 = Date.now(); await until(async () => !(await turnA(r.h)), 26000);
    say('locked for long, connection still up: his turn is played for him', (await cnt()) === 1 && (await r.h.ev(A => window.__party.x('online').has(A), r.A)), ((Date.now() - t0) / 1000).toFixed(1) + ' s, still "online" in the list');
    await unlock(r.a); await sleep(1500); await r.h.ev(() => window.__party.save(st => { const x = window.__party.x, g = st.g; x('c4Put')(st, x('c4Drop')(g.b, 0)); })); await sleep(6000);
    say('unlocked: he plays his own turn again', (await turnA(r.a)) && (await cnt()) === 2, 'moves ' + (await cnt()));
    for (const c of [r.h, r.a, r.b]) await c.page.context().close();
  }
  if (want('host')) {
    const r = await room(); await r.h.ev(([H, A]) => window.__party.save(st => { st.players = st.players.filter(p => !p.bot); st.game = 'gomoku'; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.x('GAMES').gomoku.start(st, [A, H]) || st.g; }), [r.H, r.A]); await sleep(800);
    await lock(r.h); const t0 = Date.now(); const got = await until(async () => (await r.b.st()).hostId !== r.H, 40000);
    say('host locks the phone (connection still up): someone else becomes host', !!got, ((Date.now() - t0) / 1000).toFixed(1) + ' s');
    say('the new host is someone whose screen is on', [r.A, r.B].includes((await r.b.st()).hostId));
    for (const c of [r.h, r.a, r.b]) await c.page.context().close();
  }
  const e = (await done([])).filter(x => !/Failed to fetch|ERR_/.test(x)); console.log('ERRORS', JSON.stringify(e)); console.log(bad || e.length ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
