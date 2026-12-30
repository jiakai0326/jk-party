// 📣 叫他来（src/online.js 最下面）：3 台手机。叫得到、按进去、在玩不挡、20 秒不能一直叫、可以关、乱发的不理
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : x); if (!ok) bad++; };
const until = async (f, ms = 12000, step = 150) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const X = (c, s) => c.ev(s => window.__party.x(s), s), list = c => X(c, 'ONLINE.list()'), sees = (c, id, f = () => true) => until(async () => (await list(c)).some(p => p.id === id && f(p)), 40000);
const card = c => c.ev(() => { const e = document.querySelector('#clCard'); if (!e) return null; const r = e.getBoundingClientRect(); return { cls: e.className, text: e.textContent, tags: [...e.querySelectorAll('*')].map(x => x.tagName).join(','), btn: e.querySelectorAll('button').length, h: Math.round(r.height), top: Math.round(r.top), pe: getComputedStyle(e).pointerEvents, l: Math.round(r.left), r: Math.round(r.right), w: innerWidth }; });
const init = `window.__clc = { GAP: 6000, IN_GAP: 5000, STRIP: 1800 }; window.__olc = { GAP: 300, MAX: 40, SOON: 100 };`;
const raw = (c, p) => c.ev(p => window.__party.x('ol').ch.send({ type: 'broadcast', event: 'call', payload: p }), p); // 不经过按钮，直接乱发
(async () => {
  const srv = await boot({ lat: 15 }), a = await client('小安<i>', { init }), b = await client('Bob', { init }), c = await client('小七', { init });
  const [ida, idb, idc] = [await X(a, 'me.id'), await X(b, 'me.id'), await X(c, 'me.id')], codeA = await X(a, 'code');
  await a.ev(() => window.__party.save(st => { st.game = 'tug'; })); await X(b, 'lobby.exit()'); // b 回到大厅那一页（没有房间）
  for (const q of [b, c]) await q.ev(() => { const s = window.__party.x('sfx'), f = s.ok; window.__okN = 0; s.ok = function () { window.__okN++; return f.apply(this, arguments); }; });
  say('everyone sees everyone', (await sees(a, idb)) && (await sees(a, idc)) && (await sees(b, ida)) && (await sees(c, ida)));
  const tug = await X(a, 'GAMES.tug.name');

  // 1. 叫 b：b 在大厅，马上一张卡
  const r1 = await X(a, `ONLINE.call(${JSON.stringify(idb)})`); say('a calls b: sent', r1 === '', r1);
  const k1 = await until(() => card(b)); say('b gets a card with the name and the game, two buttons, one short sound', !!k1 && k1.cls === 'cl-card' && k1.text.includes('小安<i> 叫你玩 ' + tug) && k1.btn === 2 && /进去/.test(k1.text) && /等下/.test(k1.text) && (await b.ev(() => window.__okN)) === 1, JSON.stringify(k1));
  say('the name is text, not HTML; the card fits the screen', !!k1 && !/\bI\b/.test(k1.tags) && k1.l >= 0 && k1.r <= k1.w && k1.top >= 0, JSON.stringify(k1));
  say('c (not called) sees nothing', !(await card(c)));
  // 2. 20 秒内不能一直叫（测试里是 6 秒）
  const r2 = await X(a, `ONLINE.call(${JSON.stringify(idb)})`); await sleep(400); say('calling again right away: refused with a reason, nothing sent', /秒后/.test(r2) && srv.bcs.length === 1, r2 + ' ' + srv.bcs.length);
  // 3. b 按进去
  await b.page.evaluate(() => { const d = document.createElement('div'); d.className = 'sheetbg ch-sb'; d.innerHTML = '<div class="sheet">取消这个挑战？</div>'; document.body.appendChild(d); }); await b.page.click('#clGo'); say('b taps 进去: he is in a\'s room', (await until(async () => (await X(b, 'code')) === codeA && (await X(b, '!!S')))) && !(await card(b)), await X(b, 'code')); say('　还开着的挑战单跟着收掉，不会盖住房间', !(await b.page.$('.ch-sb')));
  await b.page.waitForSelector('.lobby');

  // 4. c 在玩：只有上面一条，按不到；玩完才弹卡
  await c.ev(() => window.__party.save(st => { st.game = 'tug'; })); await sleep(300); await X(c, 'lobby.bot()'); await sleep(400); await X(c, 'lobby.start()');
  await until(async () => (await X(c, "S && S.phase === 'play'")), 40000); await sees(a, idc, p => p.at === 'game');
  await X(a, "(ui.iv = true, render('ov'))"); await a.page.waitForSelector(`[data-call="${idc}"]`);
  const tip = await a.ev(() => document.querySelector('.cl-tip').textContent); say('the room sheet lists c with a button and says the app must be open', /app 要开着才收得到/.test(tip), tip);
  await a.page.click(`[data-call="${idc}"]`);
  const k4 = await until(() => card(c)); say('c is playing: a thin strip at the top, no buttons, taps go through', !!k4 && k4.cls === 'cl-strip' && k4.btn === 0 && k4.pe === 'none' && k4.h <= 36 && k4.top <= 8 && k4.text.includes('小安<i> 叫你玩'), JSON.stringify(k4));
  say('the button now says 叫了 and is off', await a.ev(id => { const x = document.querySelector(`[data-call="${id}"]`); return x.disabled && x.textContent === '叫了'; }, idc));
  say('the strip goes away by itself', await until(async () => !(await card(c)), 6000));
  say('still playing: no card yet', (await X(c, "S.phase === 'play'")) && !(await card(c)));
  await c.ev(() => window.__party.save(st => { st.phase = 'lobby'; st.g = {}; }));
  const k5 = await until(() => card(c), 15000); say('game over: now the card comes', !!k5 && k5.cls === 'cl-card' && k5.btn === 2, JSON.stringify(k5));
  const codeC = await X(c, 'code'); await c.page.click('#clNo'); await sleep(300); say('c taps 等下: card gone, he stays', !(await card(c)) && (await X(c, 'code')) === codeC);

  // 5. 乱发的
  await sleep(5200); const n0 = await c.ev(() => window.__clN || 0), errs0 = await c.ev(() => window.__err || 0);
  for (const p of [null, 'x', [1], {}, { v: 2, to: idc, from: ida, room: 'ABCD' }, { v: 1, to: 'someone', from: ida, room: 'ABCD' }, { v: 1, to: idc, from: 'nobody', room: 'ABCD' }, { v: 1, to: idc, from: { a: 1 }, room: 'ABCD' }, { v: 1, to: idc, from: ida, room: '<img src=x onerror=alert(1)>' }, { v: 1, to: idc, from: ida, room: 'abcd' }, { v: 1, to: idc, from: ida, room: 'HALL' }, { v: 1, to: idc, from: ida, room: codeC }, { v: 1, to: idc, from: ida, room: ['ABCD'] }]) await raw(a, p);
  await sleep(900); say('13 bad messages: no card', (await c.ev(() => window.__clN || 0)) === n0 && !(await card(c)), JSON.stringify(await card(c)));
  await raw(a, { v: 1, to: idc, from: ida, room: 'QQQQ', game: '<img src=x onerror=alert(1)>', name: '<b>假名字</b>' });
  const k6 = await until(() => card(c)); say('bad game key and a fake name: card shows the real name, no game, no HTML', !!k6 && k6.text.startsWith('小安<i> 叫你玩') && !k6.text.includes('假名字') && !/IMG/.test(k6.tags) && k6.tags === 'P,B,DIV,BUTTON,BUTTON', JSON.stringify(k6));
  for (let i = 0; i < 5; i++) await raw(a, { v: 1, to: idc, from: ida, room: 'QQQQ' }); await sleep(700);
  say('same person keeps sending: still one card, one sound', (await c.ev(() => window.__clN)) === n0 + 1, await c.ev(() => window.__clN)); await c.page.click('#clNo');

  // 6. 不要被叫
  await X(c, 'ONLINE.callOff(true)'); say('c turns it off: a sees it', await sees(a, idc, p => p.nc === true));
  await sleep(6100); const r6 = await X(a, `ONLINE.call(${JSON.stringify(idc)})`), nb = srv.bcs.length; say('a cannot call c, with a reason', /关了/.test(r6) && srv.bcs.length === nb, r6);
  await raw(a, { v: 1, to: idc, from: ida, room: 'QQQQ' }); await sleep(700); say('forced anyway: c shows nothing', !(await card(c)) && (await c.ev(() => window.__clN)) === n0 + 1);
  await X(a, "(ui.iv = false, render('ov'), ui.iv = true, render('ov'))"); say('the button for c is off and says why', await a.ev(id => { const x = document.querySelector(`[data-call="${id}"]`); return !!x && x.disabled && x.textContent === '不要被叫'; }, idc));
  await X(a, "(ui.iv = false, render('ov'))");

  // 7. 从大厅点一个人 → 叫他来：先开房间，再叫
  await X(c, 'lobby.exit()'); await c.page.click('[data-nav=me]'); await c.page.waitForSelector('#shCallOn');
  say('「我」page has the switch, it shows off', (await c.ev(() => document.querySelector('#shCallOn').getAttribute('aria-checked'))) === 'false'); await c.page.click('#shCallOn');
  say('switched on again', (await c.ev(() => document.querySelector('#shCallOn').getAttribute('aria-checked'))) === 'true' && (await sees(a, idc, p => !p.nc && p.at === 'hall')));
  await X(b, 'lobby.exit()'); await sees(b, idc, p => !p.nc); await X(b, `shPerson(${JSON.stringify(idc)})`); await b.page.waitForSelector('#pcCall');
  say('person sheet says it honestly', /app 要开着才收得到/.test(await b.ev(() => document.querySelector('#pcNote').textContent)));
  await b.page.click('#pcCall'); await until(async () => (await X(b, "!!S && !!code && code !== 'HALL'")), 20000); const codeB = await X(b, 'code');
  const k7 = await until(() => card(c), 15000); say('b (had no room) calls c: a room opens and c gets the card', !!codeB && codeB !== codeA && !!k7 && k7.cls === 'cl-card' && k7.text.startsWith('Bob 叫你玩'), codeB + ' ' + JSON.stringify(k7));
  await c.page.click('#clGo'); say('c taps 进去 from the 「我」 page: in b\'s room', await until(async () => (await X(c, 'code')) === codeB && (await X(c, '!!S && S.players.length === 2'))), await X(c, 'code'));
  say('only real calls were sent (3), nothing else on the wire', srv.bcs.filter(x => x.payload && x.payload.v === 1 && [ida, idb].includes(x.key)).length >= 3 && srv.bcs.every(x => x.topic === 'online-1'), srv.bcs.length);
  const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e)); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error('FAIL t_call', String(e.stack || e).replace(/\s*\n\s*/g, ' ¶ ').slice(0, 900)); process.exit(1); });
