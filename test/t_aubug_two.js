// 同一个人两台手机（或两个分页）在同一间：一台按离开，另一台不可以被赶走；真的被房主请出去还是要回首页
const { boot, client, sleep, done } = require('./lib'); let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(150); } return v; };
const at = c => c.ev(() => { const s = window.__party.state(); return { code: s ? s.code : null, tx: document.body.innerText.slice(0, 160).replace(/\n/g, ' ') }; });
(async () => {
  await boot({ lat: 60 });
  const h = await client('Jia'), code = (await h.st()).code, a = await client('小红', { room: code }), me = await a.ev(() => window.__party.me.id);
  const b = await client('小红', { room: code, init: `localStorage.setItem('pg.pid', JSON.stringify(${JSON.stringify(me)}));` });
  say('setup: two phones, one person', (await b.ev(() => window.__party.me.id)) === me && (await h.st()).players.length === 2, (await h.st()).players.length);
  await b.ev(() => window.__party.lobby.leave()); await sleep(12000);
  const s = await at(a); say('one phone leaves: the other one stays in the room', s.code === code, JSON.stringify(s)); say('and the host still has that person', (await h.st()).players.some(p => p.id === me));
  if (s.code !== code) await a.page.goto(a.page.url()).catch(() => {});
  if (s.code === code) { await h.ev(id => window.__party.lobby.kick(id), me); say('the host really removes that person: home page', !!(await until(async () => { const x = await at(a); return !x.code && /请出房间/.test(x.tx); }, 12000)), JSON.stringify(await at(a))); await sleep(3000); say('and that person does not come back by itself', !(await h.st()).players.some(p => p.id === me)); }
  const errs = await done(); say('no page errors', !errs.length, errs.slice(0, 5).join(' | ')); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', String(e).slice(0, 200)); process.exit(1); });
