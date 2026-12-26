// 成绩不可以不见：打完那一刻断网 / 手机时间不准 / 手机不给存东西（无痕、满了）
//   node test/t_aubug_keep.js [net|clock|store]
const { boot, client, sleep, done } = require('./lib');
const only = process.argv[2] || '', want = k => !only || only === k; let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(150); } return v; };
const id = c => c.ev(() => window.__party.me.id);
const over = (h, ids, dt = 0) => h.ev(([ids, dt]) => window.__party.save(st => { st.game = 'ndg'; st.phase = 'lobby'; st.gid = (st.gid || 0) + 1; st.res = { gid: st.gid, game: 'ndg', t: Date.now() + dt, ids, rank: Object.fromEntries(ids.map((i, n) => [i, n + 1])) }; }), [ids, dt]);
(async () => {
  const srv = await boot({ lat: 60 }), plays = p => Object.values(srv.db.stats || {}).flat().filter(r => r && r.pid === p).reduce((t, r) => t + (r.plays || 0), 0);
  if (want('net')) {
    const h = await client('Jia'), g = await client('小红', { room: (await h.st()).code }); await until(async () => (await h.st()).players.length === 2, 8000); const ids = [await id(h), await id(g)];
    let block = true, hit = 0; await g.page.route('**', q => { const u = q.request().url(), d = q.request().postData() || ''; if (block && (u + d).includes('party_stat_add')) { hit++; return q.abort(); } return q.fallback(); });
    await over(h, ids); await until(async () => hit > 0, 10000); await sleep(2500);
    say('setup: the result could not be sent', hit > 0 && plays(ids[1]) === 0, `${hit} blocked, ${plays(ids[1])} plays`); block = false;
    say('the network is back: my result still arrives', !!(await until(async () => plays(ids[1]) === 1, 25000)), plays(ids[1]) + ' plays'); await sleep(4000);
    say('and it is counted once', plays(ids[1]) === 1 && plays(ids[0]) === 1, [plays(ids[0]), plays(ids[1])].join(' / '));
    // 没送到就把网页关了，再开：补送，也只算一次
    block = true; hit = 0; await over(h, ids); await until(async () => hit > 0, 10000); const url = g.page.url(); await g.page.goto('about:blank'); block = false; await g.page.goto(url);
    say('page closed before it was sent: sent when I open the app again', !!(await until(async () => plays(ids[1]) === 2, 25000)), plays(ids[1]) + ' plays'); await sleep(3000); say('still counted once', plays(ids[1]) === 2, plays(ids[1]) + ' plays');
    for (const c of [h, g]) await c.page.context().close();
  }
  if (want('clock')) {
    const init = () => { const R = Date, off = 25 * 60000; const D = function (...a) { return new.target ? (a.length ? new R(...a) : new R(R.now() + off)) : new R(R.now() + off).toString(); }; D.now = () => R.now() + off; D.parse = R.parse; D.UTC = R.UTC; D.prototype = R.prototype; window.Date = D; };
    const h = await client('Jia'), g = await client('小红', { room: (await h.st()).code, init }); await until(async () => (await h.st()).players.length === 2, 8000); const ids = [await id(h), await id(g)];
    await over(h, ids); say('my phone clock is 25 minutes ahead: my result still counts', !!(await until(async () => plays(ids[1]) === 1, 8000)), [plays(ids[0]), plays(ids[1])].join(' / '));
    // 很久以前的那一局：刚进来的人不可以重新算
    await over(h, ids, -30 * 60000); await sleep(1500); const n0 = plays(ids[0]); const url = h.page.url(); await h.page.goto(url); await sleep(4000); say('an old result is not counted again when I come back later', plays(ids[0]) === n0, `${n0} -> ${plays(ids[0])}`);
    for (const c of [h, g]) await c.page.context().close();
  }
  if (want('store')) {
    const init = () => { const no = () => { throw new DOMException('no', 'QuotaExceededError'); }; Storage.prototype.setItem = no; };
    const h = await client('Jia', { init }); const r = await h.ev(() => { const x = window.__party.x, s = x('store'); s.set('pg.t1', { a: 5 }); const v = s.get('pg.t1', null); s.del('pg.t1'); return [v && v.a, s.get('pg.t1', 'gone')]; });
    say('the phone refuses to store: what was saved is still there until the page closes', r[0] === 5 && r[1] === 'gone', JSON.stringify(r)); await h.page.context().close();
  }
  const errs = await done(); say('no page errors', !errs.length, errs.slice(0, 5).join(' | ')); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', String(e).slice(0, 200)); process.exit(1); });
