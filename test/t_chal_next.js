// 🤝 挑战里「下一步是什么」要看得到：① 同意了有一句 ② 大家都同意，开的人在大厅和挑战页最上面看到，「开始挑战」不用滑 ③ 挑战码错了讲下一步。照上线的开关，375x667
const { boot, sleep, done, browser, raw, url } = require('./lib_live');
(async () => {
  let bad = 0; const say = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x)); };
  await boot({ lat: 5 }); const base = url(), pg = async (w = 375, h = 667) => { const p = await raw(await (await browser()).newContext({ viewport: { width: w, height: h }, hasTouch: true })); await p.addInitScript('window.__chPoll = 600'); return p; }, txt = p => p.evaluate(() => document.body.innerText);
  const login = async (p, e, n) => { await p.waitForSelector('#auE, #auEm'); if (await p.$('#auEm')) await p.click('#auEm'); await p.waitForSelector('#auE'); await p.fill('#auE', e); await p.click('#auNx'); await p.waitForSelector('#auP'); if (!(await p.$('#auN'))) await p.click('#auR1'); await p.fill('#auN', n); await p.fill('#auP', 'test-pass-1'); await p.click('#auDo'); };
  // 有字 s 的那一格，现在的画面看得到吗（不用滑，也没有被下面那条盖住）
  const seen = (p, s) => p.evaluate(s => { const L = [...document.querySelectorAll('.ch *, .sh-body *')].filter(e => e.textContent.includes(s) && ![...e.children].some(c => c.textContent.includes(s))); return L.some(e => { const r = e.getBoundingClientRect(); if (!r.width || r.top < 0 || r.bottom > innerHeight) return false; const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || e.contains(t) || t.contains(e)); }); }, s);
  const until = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(150)) if (await f()) return true; return false; };

  const a = await pg(); await a.goto(base); await login(a, 'a@test.local', '阿一'); await a.waitForSelector('[data-nav=chal]'); await a.click('[data-nav=chal]'); await a.waitForSelector('[data-sps=ch], #chNew'); if (!(await a.$('#chNew'))) await a.click('[data-sps=ch]'); /* 运动开了以后，先到「记录」，挑战在旁边那一页 */ await a.waitForSelector('#chNew'); await a.click('#chNew'); await a.waitForSelector('#chMk'); await a.click('#chMk'); await a.waitForSelector('.ch-wa');
  const cd = await a.evaluate(() => /chal=([A-Z2-9]{8})/.exec(decodeURIComponent(document.querySelector('.ch-wa').href))[1]); say('只有自己：没有说大家都同意', !/大家都同意了，按开始/.test(await txt(a)));

  // ① 同意了
  const b = await pg(), c = await pg(); for (const [p, e, n] of [[b, 'b@test.local', '阿二'], [c, 'c@test.local', '阿三']]) { await p.goto(base + '?chal=' + cd); await login(p, e, n); await p.waitForSelector('#chYes'); }
  await a.click('#chBk'); await a.waitForSelector('#chNew');
  // 阿三先进来还没按，阿二按：要等的人写得出来（服务器只记按了的人，所以用改条件让阿二变回没同意）
  await b.evaluate(() => scrollTo(0, 9999)); await b.click('#chYes'); say('① 按了「我同意」：马上看得到「加入了」和在等谁', await until(() => seen(b, '加入了')), (await txt(b)).slice(0, 200)); say('① 开的人还没按开始：写等他', /等 阿一 按开始/.test(await txt(b)));
  await b.reload(); say('① 重开还在', await until(() => seen(b, '加入了')));
  await a.click('[data-chc]'); await a.waitForSelector('#chEdit'); await a.click('#chEdit'); await a.waitForSelector('#chMk'); await a.click('[data-ch="amount:2000"]'); await a.click('#chMk'); await a.waitForSelector('#chStart'); await c.reload(); await c.waitForSelector('#chYes'); await c.click('#chYes');
  say('① 还有人没同意：「加入了，等大家同意」，写得出是谁', (await until(() => seen(c, '加入了，等大家同意'))) && /还没同意：阿二/.test(await txt(c)), (await txt(c)).slice(0, 200)); say('② 还有人没同意：不会叫开的人按开始', !/大家都同意了，按开始/.test(await txt(a)) && (await a.$eval('#chStart', e => e.disabled)));

  // ② 大家都同意了。开的人停在大厅，不用自己点进去
  await a.click('#chBk'); await a.waitForSelector('#chNew'); await a.click('[data-nav=hall]'); await a.waitForSelector('#shRooms'); await sleep(900); say('② 大厅：还没齐，没有那一句', !/大家都同意了/.test(await txt(a)));
  await b.reload(); await b.waitForSelector('#chYes'); await b.click('#chYes'); say('② 大厅：自己跳出「大家都同意了，按开始」，不用滑', await until(() => seen(a, '大家都同意了，按开始'), 12000), (await txt(a)).slice(0, 200));
  say('② 大厅那一句在房间上面', await a.evaluate(() => { const n = document.querySelector('#shCh button'), r = document.querySelector('#shRooms'); return !!n && !!(n.compareDocumentPosition(r) & 4); }));
  if (await a.$('#shCh button')) await a.click('#shCh button'); else await a.click('[data-nav=chal]'); await a.waitForSelector('#chNew'); say('② 挑战页最上面也有', await until(() => seen(a, '大家都同意了，按开始')), (await txt(a)).slice(0, 200));
  await a.click('.ch [data-chc]'); await a.waitForSelector('#chStart'); await sleep(200); say('②「开始挑战」一打开就看得到，按得下去', (await seen(a, '开始挑战')) && !(await a.$eval('#chStart', e => e.disabled)), await a.$eval('#chStart', e => Math.round(e.getBoundingClientRect().bottom)));
  await a.setViewportSize({ width: 667, height: 375 }); await a.evaluate(() => scrollTo(0, 0)); await sleep(300); say('② 横的也看得到', await seen(a, '开始挑战')); await a.setViewportSize({ width: 375, height: 667 });
  await a.click('#chStart'); say('② 按了就开始，那一句不见', await until(async () => !/大家都同意了/.test(await txt(a)) && !(await a.$('#chStart')))); await a.click('[data-nav=hall]'); await a.waitForSelector('#shRooms'); await sleep(900); say('② 大厅那一句也不见', !/大家都同意了/.test(await txt(a)));
  // ③ 挑战码错了
  for (const [n, q] of [['没有这个码', 'ZZZZZZZZ'], ['少了字', 'ABC']]) { await c.goto(base + '?chal=' + q); say(`③ ${n}：讲清楚两个下一步`, await until(async () => { const t = await txt(c); return /找不到这个挑战/.test(t) && /跟朋友再拿一次链接/.test(t) && /自己开一个/.test(t); }), (await txt(c)).slice(0, 200)); if (await c.$('#chNew3')) { await c.click('#chNew3'); say(`③ ${n}：按「自己开一个」就到开挑战`, !!(await c.waitForSelector('#chMk', { timeout: 5000 }).catch(() => null))); } else say(`③ ${n}：有「自己开一个」`, false); }
  const d = await pg(); await d.goto(base + '?chal=ABC'); say('③ 还没登入、码少了字：先讲码不对，不用先登入', await until(async () => /跟朋友再拿一次链接/.test(await txt(d))), (await txt(d)).slice(0, 200)); if (await d.$('#chNew3')) { await d.click('#chNew3'); await login(d, 'd@test.local', '阿四'); say('③ 登入好就到开挑战', !!(await d.waitForSelector('#chMk', { timeout: 6000 }).catch(() => null))); }
  await d.goto(base + '?chal=' + cd); await sleep(600); if (await d.$('#auE, #auEm')) await login(d, 'd@test.local', '阿四'); say('③ 挑战已经开始、可以看的：照旧看得到', await until(async () => /的挑战/.test(await txt(d)) && !/跟朋友再拿/.test(await txt(d))), (await txt(d)).slice(0, 160));
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); const e = await done(); console.log('ERRORS', e); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
