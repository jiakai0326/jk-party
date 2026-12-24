// 🌐 断网几秒不可以被踢出房间（2026-12-24）：大厅里、游戏里断 6 秒再回来 → 还在房间、状态对得上；房间真的关了 → 才回首页
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms = 20000, step = 250) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const at = c => c.ev(() => { const P = window.__party, S = P.state(); return { code: P.x('code'), ver: P.x('ver'), phase: S && S.phase, game: S && S.game, home: !P.x('code') && !!document.querySelector('.mecard'), err: (document.querySelector('.err') || {}).textContent || '' }; });
(async () => {
  await boot({ lat: 20 }); const a = await client('Jia Kai'), code = (await a.st()).code, b = await client('小明', { room: code }); await sleep(800);
  for (const where of ['lobby', 'game']) {
    if (where === 'game') { await a.ev(() => window.__party.lobby.pickGame('ndg')); await sleep(300); await a.ev(() => window.__party.lobby.start()); await until(async () => (await at(b)).phase === 'play'); }
    await b.page.context().setOffline(true); await sleep(6000); const off = await at(b);
    say(`[${where}] offline 6 s: still in the room, not thrown to the home page`, off.code === code && !off.home, JSON.stringify(off));
    if (where === 'lobby') await a.ev(() => window.__party.lobby.pickGame('uno')); // 断网的时候房主改了东西
    await b.page.context().setOffline(false); await b.ev(() => document.dispatchEvent(new Event('visibilitychange')));
    const ok = await until(async () => { const x = await at(a), y = await at(b); return y.code === code && x.ver === y.ver && x.phase === y.phase && x.game === y.game; });
    say(`[${where}] back online: same state as the host`, !!ok, JSON.stringify([await at(a), await at(b)]));
  }
  // 手机刚解锁那一下，第一次问服务器失败
  await b.page.context().setOffline(true); await b.ev(() => document.dispatchEvent(new Event('visibilitychange'))); await sleep(700); await b.page.context().setOffline(false);
  say('unlock with the network not ready yet: still in the room', (await at(b)).code === code);
  // 问服务器失败很多次（房间还在）：不可以被请出去；房主按踢 → 几秒内回首页，也不再连着大家（麦也断）
  const c3 = await client('小华', { room: code }), idOf = c => c.ev(() => window.__party.x('me').id); await until(async () => (await a.ev(() => window.__party.state().players.length)) === 3);
  const id3 = await idOf(c3); await a.ev(id => window.__party.lobby.kick(id), id3);
  say('kicked by the host while online: home page within 10 s, with the right words', !!(await until(async () => { const x = await at(c3); return x.home && /请出房间/.test(x.err); }, 10000)), JSON.stringify(await at(c3)));
  say('the others stay in the room', (await at(a)).code === code && (await at(b)).code === code);
  const c4 = await client('小强', { room: code }); await until(async () => (await a.ev(() => window.__party.state().players.length)) === 3);
  await c4.page.context().setOffline(true); await sleep(300); await a.ev(id => window.__party.lobby.kick(id), await idOf(c4)); await sleep(5000);
  say('kicked while offline: still in the room until the server says so', (await at(c4)).code === code);
  await c4.page.context().setOffline(false); await c4.ev(() => document.dispatchEvent(new Event('visibilitychange')));
  say('kicked while offline, back online: home page', !!(await until(async () => { const x = await at(c4); return x.home && /请出房间/.test(x.err); }, 15000)), JSON.stringify(await at(c4)));
  // 房间真的没了，小明那时刚好没网（收不到「房主关了」那一下）：回来问服务器，问到「没有这间」才回首页
  await b.page.context().setOffline(true); await sleep(400);
  await a.ev(async () => { await window.__party.x('sb').from('ndg_rooms').delete().eq('code', window.__party.x('code')); });
  await sleep(600); await b.page.context().setOffline(false); await b.ev(() => document.dispatchEvent(new Event('visibilitychange')));
  say('room really closed (while this phone was offline): goes to the home page', !!(await until(async () => { const x = await at(b); return x.home && /房间已经关了|房主关了房间/.test(x.err); })), JSON.stringify(await at(b)));
  const e = (await done([])).filter(x => !/Failed to fetch|ERR_INTERNET/.test(x)); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.error('t_drop failed', String(e).slice(0, 500)); process.exit(1); });
