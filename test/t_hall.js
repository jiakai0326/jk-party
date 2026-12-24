// 🌐 公开大厅：断线超过一分钟被自动收走的人，回来会自己补报名；被房主请出去的人（醒着或锁屏都一样）不可以自己跑回来（2026-12-24）
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms = 20000, step = 250) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const at = c => c.ev(() => { const P = window.__party; return { code: P.x('code'), home: !P.x('code') && !!document.querySelector('.mecard'), err: (document.querySelector('.err') || {}).textContent || '' }; });
(async () => {
  const srv = await boot({ lat: 20 }), a = await client('房主', { hall: 1 }), cs = []; for (const n of ['小明', '小华', '小强']) cs.push(await client(n, { hall: 1 }));
  const [b, c, d] = cs, id = x => x.ev(() => window.__party.x('me').id), [ib, ic, idd] = [await id(b), await id(c), await id(d)];
  const inState = i => a.ev(i => window.__party.state().players.some(p => p.id === i), i), row = i => srv.db.ndg_players.some(r => r.code === 'HALL' && r.pid === i);
  const wake = async x => { await x.page.context().setOffline(false); await x.ev(() => document.dispatchEvent(new Event('visibilitychange'))); };
  const outOk = async x => !!(await until(async () => { const s = await at(x); return s.home && /请出房间/.test(s.err); }, 12000));
  say('four people in the hall', !!(await until(async () => (await a.ev(() => window.__party.state().players.length)) === 4)) && (await at(a)).code === 'HALL');
  await sleep(1000); await a.ev(i => window.__party.lobby.kick(i), idd);
  say('kicked by the host while awake: home page', await outOk(d), JSON.stringify(await at(d))); say('... and not signed up again', !row(idd) && !(await inState(idd)));
  await b.page.context().setOffline(true); await c.page.context().setOffline(true); srv.drop(ib); srv.drop(ic); const t0 = Date.now();
  await sleep(50000); say('50 s offline: not removed yet', row(ib) && row(ic));
  await a.ev(i => window.__party.lobby.kick(i), ic); // 小华锁屏 50 秒，这时房主把他请出去
  say('one minute offline: removed by the hall itself', !!(await until(async () => !row(ib) && !(await inState(ib)), 45000)), Math.round((Date.now() - t0) / 1000) + ' s');
  await wake(b); await wake(c);
  say('auto-removed player comes back: signed up again by itself', !!(await until(async () => row(ib) && (await inState(ib)) && (await at(b)).code === 'HALL', 15000)), JSON.stringify(await at(b)));
  say('kicked while asleep, comes back: home page', await outOk(c), JSON.stringify(await at(c)));
  await sleep(6000); say('... and not signed up again', !row(ic) && !(await inState(ic))); say('the auto-removed player is still in', row(ib) && await inState(ib));
  // 被请出去的人自己按「进去玩」= 重新来过，可以进；之后不会再被当成「请出去的」
  await c.click('#join'); say('pressing 进去玩 yourself still works', !!(await until(async () => row(ic) && (await inState(ic)) && (await at(c)).code === 'HALL', 15000)));
  say('the removed mark is cleared after coming in again', !(await a.ev(i => (window.__party.state().out || []).includes(i), ic)));
  const e = (await done([])).filter(x => !/Failed to fetch|ERR_INTERNET/.test(x)); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e)); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL t_hall', String(e).slice(0, 500)); process.exit(1); });
