// 🚶 第一次来的朋友（照上线的开关）：键盘的「下一个」、键盘出来看不看得到按钮、横的放不放得下、按返回挑战不会不见、房间关了、一个人不会空空的、更新条不挡登入、打开时不会一片空白
const { boot, sleep, done, browser, raw, url, db } = require('./lib_live'), fs = require('fs'), path = require('path');
(async () => {
  let bad = 0; const say = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x)); };
  await boot({ lat: 5 }); const base = url(), pg = async (w = 375, h = 667) => raw(await (await browser()).newContext({ viewport: { width: w, height: h }, hasTouch: true })), txt = p => p.evaluate(() => document.body.innerText);
  const em = async p => { await p.waitForSelector('#auE, #auEm'); if (await p.$('#auEm')) await p.click('#auEm'); await p.waitForSelector('#auE'); }; // Google 打开后，写 email 要先按一下
  const mail = async (p, e) => { await em(p); await p.fill('#auE', e); await p.click('#auNx'); await p.waitForSelector('#auP'); if (!(await p.$('#auN'))) await p.click('#auR1'); }, login = async (p, e, n) => { await mail(p, e); await p.fill('#auN', n); await p.fill('#auP', 'test-pass-1'); await p.click('#auDo'); };
  const kb = (p, h) => p.evaluate(h => { Object.defineProperty(visualViewport, 'height', { value: h || innerHeight, configurable: true }); visualViewport.dispatchEvent(new Event('resize')); }, h); // iPhone 的键盘：页面不会缩，只有 visualViewport 变
  const box = (p, s) => p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width) }; }, s);

  // 打开那几秒：程式还没下载完，也要看得到东西
  { const h = fs.readFileSync(process.env.HTML || path.join(__dirname, '..', 'party.html'), 'utf8'), i = h.indexOf('id="boot"'), j = h.indexOf('<script>// 牛冬菇'); say('页面最前面就有「打开中」', i > 0 && i < j, [i, j]); }
  // 键盘（直的，Safari 有上下两条，看得到的只有 553 高；键盘出来剩 290）
  const a = await pg(375, 553); await a.goto(base); await em(a); await sleep(400); say('登入页出来，「打开中」就不见', !(await a.$('#boot')));
  const pic = () => a.evaluate(() => { const c = document.querySelector('.au-hero canvas'); return Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) < 0.03; });
  await a.focus('#auE'); await kb(a, 290); await sleep(500); let b = await box(a, '#auNx'); say('键盘开着：「下一步」没有被盖住', b.b <= 290, b); say('键盘开着：人物没有被压扁', (await a.evaluate(() => getComputedStyle(document.querySelector('.au-hero canvas')).display === 'none')) || (await pic()));
  await a.fill('#auE', 'a@test.local'); await a.click('#auNx'); await a.waitForSelector('#auP'); await a.evaluate(() => document.activeElement.blur()); await kb(a, 0); await sleep(600); say('键盘收起来：人物照样画好', await pic());
  if (!(await a.$('#auN'))) await a.click('#auR1'); await a.fill('#auN', '阿一'); await a.press('#auN', 'Enter'); await sleep(150); b = await a.evaluate(() => ({ at: document.activeElement.id, e: document.querySelector('#auErr').textContent })); say('写好名字按键盘的「下一个」：跳去密码，不会骂人', b.at === 'auP' && !b.e, b);
  await a.fill('#auP', 'test-pass-1'); await a.press('#auP', 'Enter'); await a.waitForSelector('[data-nav=me]'); say('密码按键盘的「前往」：登入好', true);
  // 一个人、什么都没有：大厅要有可以马上玩的
  await a.waitForSelector('#dpTd [data-shg]', { timeout: 3000 }).catch(() => {}); b = await a.evaluate(() => { const e = document.querySelector('#dpTd'), g = [...e.querySelectorAll('[data-shg]')].map(x => x.dataset.shg), t = document.querySelector('#shTd'); return { g, solo: g.every(k => window.__party.GAMES[k].min <= 1), first: !!(e.compareDocumentPosition(t) & 4), t: e.innerText.slice(0, 40) }; }); say('没有人在、没玩过：大厅有 3 个自己可以玩的游戏', b.g.length === 3 && b.solo && b.first, b);
  if (b.g.length) { await a.click('#dpTd [data-shg]'); await sleep(300); say('按下去看得到「开房间玩」', !!(await a.$('#gdGo'))); await a.click('.sh-x'); }
  // 更新条：登入页不挡，进了大厅才出来
  const n = await pg(); await n.goto(base); await em(n); const news = () => n.evaluate(() => { window.__party.x('newsRemote = "99.0.0"'); window.__party.x('newsBar()'); const e = document.querySelector('#newsBar'); return e.getClientRects().length > 0; }); say('登入页：没有「有新版」那条', !(await news())); await n.click('#auBk'); await sleep(300); say('大厅：有「有新版」那条', await news());
  // 横的
  const l = await pg(667, 331); await l.goto(base); await mail(l, 'l@test.local'); await sleep(300); b = await box(l, '#auDo'); say('横的：名字、密码、「开始玩」一个画面放得下', b.b <= 331, b); await l.focus('#auP'); await kb(l, 150); await sleep(400); b = await box(l, '.au-hero'); say('横的开键盘：左边的画面没有缩成一条', b.h >= 300, b);
  // 挑战链接：先按返回看看大厅，再登入，挑战还在
  await a.click('[data-nav=chal]'); await a.waitForSelector('#chNew, [data-sps=ch]'); if (await a.$('[data-sps=ch]')) await a.click('[data-sps=ch]'); await a.waitForSelector('#chNew'); await a.click('#chNew'); await a.waitForSelector('#chMk'); await a.click('#chMk'); await a.waitForSelector('.ch-wa'); const cd = await a.evaluate(() => /chal=([A-Z2-9]{8})/.exec(decodeURIComponent(document.querySelector('.ch-wa').href))[1]);
  const c = await pg(); await c.goto(base + '?chal=' + cd); await c.waitForSelector('#auBk'); await c.click('#auBk'); await c.waitForSelector('[data-nav=chal]'); await c.click('[data-nav=chal]'); await sleep(500); const cin = await c.$('#chIn'); if (cin) await cin.click(); await login(c, 'c@test.local', '阿花'); await c.waitForSelector('#chYes', { timeout: 4000 }).catch(() => {}); say('挑战链接按了返回：登入好还是看到那个挑战', !!(await c.$('#chYes')), (await txt(c)).slice(0, 80));
  const c2 = await pg(); await c2.goto(base + '?chal=' + cd); await c2.waitForSelector('#auBk'); await c2.click('#auBk'); await c2.click('#host'); await login(c2, 'c2@test.local', '阿草'); await c2.waitForSelector('.lobby'); say('返回以后按「开房间」：照他按的开房间', !(await c2.$('#chYes')));
  // 房间已经关了
  const d = await pg(); await d.goto(base + '?room=QQQQ'); await login(d, 'd@test.local', '阿新'); await d.waitForSelector('.err'); b = { t: (await txt(d)).slice(0, 160), q: await d.evaluate(() => location.search), nav: !!(await d.$('[data-nav=games]')) }; say('链接的房间关了：讲清楚，直接到大厅，不会卡在「进去玩」', /房间已经关了/.test(b.t) && !b.q && b.nav, b);
  await d.click('[data-nav=new]'); await d.fill('#code', 'ZZZZ'); await d.click('#join'); await d.waitForSelector('#cdE:not([hidden])'); /* 红字在那一格下面（2026-12-30 搬下来的） */ say('自己打错房间码：还是问他房间码对吗', /房间码对吗/.test(await txt(d)));
  // 第二天：昨天的房间没有了
  await d.click('[data-nav=new]'); await d.click('#host'); await d.waitForSelector('.lobby'); const d2 = await raw(d.context()); await d.close(); await sleep(200); db().ndg_rooms.length = 0; await d2.goto(base); await d2.waitForSelector('#resume'); await d2.click('#resume'); await d2.waitForSelector('.err'); b = await txt(d2); say('第二天按「回到刚才的房间」：说已经关了', /房间已经关了/.test(b) && !/房间码对吗/.test(b), b.slice(0, 120));
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); const e = await done(); console.log('ERRORS', e); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
