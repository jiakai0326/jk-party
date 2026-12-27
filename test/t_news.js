// 🆕 更新了什么（src/news.js）：新版第一次打开弹一次、菜单看全部、开着不关的人看到「有新版」、build.py 会拦没写的版本
const { chromium } = require('playwright'), start = require('./srv'), path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(ROOT, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const errs = [];
const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
(async () => {
  const srv = await start({ lat: 10, html: path.join(ROOT, 'party.html') }), base = 'http://localhost:' + srv.port + '/';
  const browser = await chromium.launch();
  const APP_V = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).v;
  // seed = 开页面前先放进手机的记录（只放一次，之后重新载入不再盖）
  const open = async (name, { seed = {}, url = '', vp = { width: 390, height: 844 }, remote = null } = {}) => {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: true, deviceScaleFactor: 1 }), page = await ctx.newPage(), hits = [];
    await page.route('**/unpkg.com/**', r => r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.request().url().includes('/three@') ? r.fulfill({ path: path.join(ROOT, 'node_modules', 'three', 'build', 'three.min.js'), contentType: 'text/javascript' }) : r.abort());
    await page.route('**/fonts.g*/**', r => r.abort()); await page.route('**/cdn.jsdelivr.net/**', r => r.abort());
    const st = { remote };
    await page.route('**/version.json*', r => { hits.push(r.request().url()); return st.remote === 'down' ? r.abort() : st.remote ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ v: st.remote }) }) : r.continue(); });
    page.on('pageerror', e => errs.push(name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(name + ': ' + m.text()); });
    page.on('dialog', d => d.accept());
    await page.addInitScript(seed => { window.__jkTest = 1; if (!localStorage.getItem('t.seeded')) { localStorage.setItem('t.seeded', '1'); for (const k in seed) localStorage.setItem(k, k === 'pg.offline' ? seed[k] : JSON.stringify(seed[k])); } }, seed);
    await page.goto(base + url); await page.waitForSelector('#hall, #join, #offGo, .lobby');
    await sleep(500);
    return { page, hits, st, ev: (f, a) => page.evaluate(f, a), has: s => page.evaluate(s => !!document.querySelector(s), s), seen: () => page.evaluate(() => JSON.parse(localStorage.getItem('pg.newsSeen'))), room: () => page.evaluate(() => (window.__party.state() || {}).code || null), shot: n => page.screenshot({ path: path.join(SHOTS, n + '.png') }) };
  };
  const vis = (c, s) => c.ev(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return !e.hidden && r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5; }, s);

  // 1. 第一次来的人：不弹，首页最下面看得到版本
  const a = await open('new');
  say('first visit: no card', !(await a.has('#newsLay')) && (await a.has('#hall')));
  say('first visit: marked as seen', (await a.seen()) === APP_V, await a.seen());
  await a.page.click('[data-nav=me]'); say('home shows the running version', (await a.ev(() => document.querySelector('#newsBtn').textContent)).includes('v' + APP_V));
  await a.page.click('#newsBtn'); await sleep(300);
  const all = await a.ev(() => ({ n: document.querySelectorAll('#nwBox .nw-v').length, ver: document.querySelector('#nwVer').textContent, vs: [...document.querySelectorAll('#nwBox .nw-vh b')].map(b => b.textContent), lines: [...document.querySelectorAll('#nwBox .nw-v')].map(v => v.querySelectorAll('li').length) }));
  say('whole list from home', all.n >= 5 && all.ver === 'v' + APP_V && all.vs[0] === 'v' + APP_V, JSON.stringify(all.vs));
  say('every version has 1 to 5 lines', all.lines.every(n => n >= 1 && n <= 5), all.lines.join(','));
  const cmp = (x, y) => { const p = x.split('.'), q = y.split('.'); for (let i = 0; i < 3; i++) if (+p[i] !== +q[i]) return +p[i] - +q[i]; return 0; };
  say('versions newer than this build are hidden', all.vs.every(v => cmp(v.slice(1), APP_V) <= 0));
  await a.page.click('#nwX'); await sleep(200); say('list closes with one tap', !(await a.has('#newsLay'))); await a.page.click('[data-nav=hall]');
  // 2. 菜单里的入口（大厅）
  await a.page.fill('#nm', '新人'); await a.page.click('#host'); await a.page.waitForSelector('.lobby'); await sleep(400);
  say('no card after entering a room', !(await a.has('#newsLay')));
  await a.page.click('#menuBtn'); await sleep(300);
  say('menu entry with version', ((await a.ev(() => (document.querySelector('#mNews') || {}).textContent)) || '').includes('更新了什么') && (await a.ev(() => document.querySelector('#mNews').textContent)).includes('v' + APP_V));
  await a.page.click('#mNews'); await sleep(300);
  say('menu opens the whole list', (await a.ev(() => document.querySelectorAll('#nwBox .nw-v').length)) === all.n && !(await a.has('#menuBox')));
  await a.shot('news_list_390');
  await a.page.mouse.click(195, 30); await sleep(200); say('tap outside closes the list', !(await a.has('#newsLay')));

  // 3. 有新版，但人一直开着：悄悄问、只显示一条、不自己重载
  const code = await a.room(); let navs = 0; a.page.on('framenavigated', f => { if (f === a.page.mainFrame()) navs++; });
  a.hits.length = 0;
  await a.ev(() => window.__party.x('newsCheck')()); await sleep(300);
  say('no request within 10 minutes of the last one', a.hits.length === 0, a.hits.length);
  await a.ev(() => window.__party.x('newsCheck')(true)); await sleep(400);
  say('same version: one tiny request, no bar', a.hits.length === 1 && !(await vis(a, '#newsBar')), a.hits.length);
  a.st.remote = 'down'; await a.ev(() => window.__party.x('newsCheck')(true)); await sleep(400);
  say('check fails quietly when there is no network', !(await vis(a, '#newsBar')));
  a.st.remote = '99.0.0'; await a.ev(() => window.__party.x('newsCheck')(true)); await sleep(400);
  say('newer version: bar shows in the lobby', (await vis(a, '#newsBar')) && (await a.ev(() => document.querySelector('#newsBar').textContent)).includes('有新版'), await a.ev(() => (document.querySelector('#newsBar') || {}).textContent));
  say('bar does not cover the top row', await a.ev(() => { const b = document.querySelector('#newsBar').getBoundingClientRect(), m = document.querySelector('#menuBtn').getBoundingClientRect(); return m.top >= b.bottom - 0.5; }));
  await a.shot('news_bar_390');
  // 进游戏：收起来，也不问
  const g1 = await a.ev(() => Object.entries(window.__party.GAMES).filter(([k, g]) => g.min <= 1).map(([k]) => k)[0]);
  await a.ev(k => window.__party.lobby.pickGame(k), g1); await sleep(200); await a.ev(() => window.__party.lobby.start()); await sleep(1300);
  const inGame = (await a.ev(() => window.__party.state().phase)) === 'play';
  say('game started (' + g1 + ')', inGame);
  say('bar hidden during a game', !(await vis(a, '#newsBar')));
  a.hits.length = 0; await a.ev(() => window.__party.x('newsCheck')(true)); await sleep(300);
  say('no check during a game', a.hits.length === 0);
  await a.ev(() => window.__party.lobby.toLobby()); await sleep(600);
  say('bar back in the lobby', await vis(a, '#newsBar'));
  await sleep(600); say('never reloads by itself', navs === 0 && (await a.room()) === code, navs);
  await a.page.click('#newsBar'); await sleep(2500); say('site still gives the old page: stays in the room, bar still there', navs === 0 && (await a.room()) === code && (await vis(a, '#newsBar')) && (await a.ev(() => document.querySelector('#newsBar').textContent)).includes('点一下更新'), navs);
  let got = 0; await a.page.route(u => u.searchParams.get('v') === '99.0.0', async r => { if (r.request().isNavigationRequest()) return r.continue(); got++; const x = await r.fetch(); await sleep(700); await r.fulfill({ response: x, body: (await x.text()).replace(/APP_V = '[\d.]+'/, "APP_V = '99.0.0'") }); });
  await a.page.click('#newsBar'); await sleep(250); say('while it downloads: still in the room', navs === 0 && (await a.ev(() => document.querySelector('#newsBar').textContent)).includes('下载新版中'));
  for (let i = 0; i < 100 && !navs; i++) await sleep(100); await a.page.waitForSelector('.lobby'); await sleep(600); say('downloaded once, then it changes', got === 1, got);
  say('tap reloads and keeps the room', navs >= 1 && (await a.room()) === code && !(await a.has('#newsLay')), code + ' → ' + (await a.room()));

  // 4. 旧朋友隔了几版才回来：在首页弹一次，最多 3 版，可以看全部；点一下关掉就照旧进大厅
  const b = await open('old', { seed: { 'pg.name': '老朋友', 'pg.newsSeen': '0.30.0' } });
  const card = await b.ev(() => ({ on: !!document.querySelector('#nwCard'), vs: [...document.querySelectorAll('#nwCard .nw-vh b')].map(x => x.textContent), more: !!document.querySelector('#nwAll'), room: (window.__party.state() || {}).code || null, home: !!document.querySelector('#hall') }));
  say('returning player: card on the home page, not in a room', card.on && card.room === null && card.home, JSON.stringify(card));
  say('card shows the last 3 missed versions + see all', card.vs.length === 3 && card.vs[0] === 'v' + APP_V && card.more, card.vs.join(' '));
  say('card fits the screen (390x844)', (await vis(b, '#nwCard')) && (await vis(b, '#nwOk')));
  await b.shot('news_card_390');
  await b.page.mouse.click(12, 12); await sleep(400);
  say('one tap closes, then the plaza (not a room)', !(await b.has('#newsLay')) && (await b.room()) === null && (await b.has('#hall')), await b.room());
  await b.page.reload(); await b.page.waitForSelector('.lobby, #hall'); await sleep(600);
  say('never twice for the same version', !(await b.has('#newsLay')) && (await b.seen()) === APP_V);
  await b.ev(() => window.__party.x('home')()); await sleep(300);
  say('not again when going back home', !(await b.has('#newsLay')));

  // 5. 只差一版：只看到那一版；「看全部」打开整张
  const prev = all.vs[1].slice(1);
  const c = await open('one', { seed: { 'pg.name': '小明', 'pg.newsSeen': prev }, vp: { width: 375, height: 667 } });
  const c1 = await c.ev(() => [...document.querySelectorAll('#nwCard .nw-vh b')].map(x => x.textContent));
  say('one version behind: only that version', c1.length === 1 && c1[0] === 'v' + APP_V, c1.join(' '));
  await c.shot('news_one_375');
  await c.page.click('#nwAll'); await sleep(300);
  say('see all opens the whole list', (await c.ev(() => document.querySelectorAll('#nwBox .nw-v').length)) === all.n);
  await c.shot('news_list_375');
  await c.page.click('#nwX'); await sleep(300);
  say('closing the list: the plaza', (await c.room()) === null && (await c.has('#hall')));

  // 6. 以前就在玩、还没有记录的人（这个功能第一次上线）：看最近 3 版
  const d = await open('legacy', { seed: { 'pg.name': '阿强' }, vp: { width: 375, height: 667 } });
  const d1 = await d.ev(() => [...document.querySelectorAll('#nwCard .nw-vh b')].map(x => x.textContent));
  say('existing player without a record: last 3 versions', d1.length === 3, d1.join(' '));
  say('card fits the screen (375x667)', (await vis(d, '#nwCard')) && (await vis(d, '#nwOk')) && (await vis(d, '#nwAll')));
  await d.shot('news_card_375');

  // 7. 朋友发的房间链接：不挡，进了房间也不弹；之后回首页才弹
  const e = await open('link', { seed: { 'pg.name': '阿美', 'pg.newsSeen': '0.30.0' }, url: '?room=' + code });
  say('join link: no card over the invite', !(await e.has('#newsLay')) && (await e.has('#join')) && (await e.seen()) === '0.30.0');
  await e.page.click('#join'); await e.page.waitForSelector('.lobby'); await sleep(400);
  say('join link: in the room, still no card', (await e.room()) === code && !(await e.has('#newsLay')));
  await e.ev(() => { history.replaceState(null, '', location.pathname); window.__party.x('home')(); }); await sleep(300);
  say('back on the home page later: card shows', await e.has('#nwCard'));
  await e.page.click('#nwOk'); await sleep(300);
  say('closing stays on the home page (no auto join)', !(await e.has('#newsLay')) && (await e.room()) === null && (await e.has('#hall')));

  // 8. 横着拿（740x360）：卡片、整张名单、那一条都不出界
  const f = await open('wide', { seed: { 'pg.name': '横屏', 'pg.newsSeen': '0.30.0' }, vp: { width: 740, height: 360 } });
  say('card fits the screen (740x360)', (await vis(f, '#nwCard')) && (await vis(f, '#nwOk')) && (await vis(f, '#nwAll')));
  await f.shot('news_card_740');
  await f.page.click('#nwAll'); await sleep(300); say('list fits (740x360)', (await vis(f, '#nwX')) && (await f.ev(() => document.querySelector('#nwBox').getBoundingClientRect().top >= 0)));
  await f.shot('news_list_740');
  await f.page.click('#nwX'); await sleep(300);
  f.st.remote = '99.0.0'; await f.ev(() => window.__party.x('newsCheck')(true)); await sleep(400);
  say('bar fits (740x360)', await vis(f, '#newsBar')); await f.shot('news_bar_740');
  // 首页上的那一条（不在房间）
  const h = await open('homebar', { vp: { width: 375, height: 667 }, remote: '99.0.0' });
  await h.ev(() => window.__party.x('newsCheck')(true)); await sleep(400);
  say('bar on the home page (375x667)', (await vis(h, '#newsBar')) && (await h.has('#hall')) && (await h.ev(() => document.querySelector('.sh-top').getBoundingClientRect().top >= document.querySelector('#newsBar').getBoundingClientRect().bottom - 0.5))); await h.shot('news_bar_375');
  // 回到前面才问：切走再回来，10 分钟内只问一次
  h.hits.length = 0;
  await h.ev(() => { window.__party.x('newsAt = 0'); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300);
  await h.ev(() => document.dispatchEvent(new Event('visibilitychange'))); await sleep(300);
  say('coming back to the front asks once', h.hits.length === 1, h.hits.length);

  // 9. 离线模式：不问
  const o = await open('off', { seed: { 'pg.offline': '1' }, remote: '99.0.0' });
  await o.page.waitForSelector('#offGo'); o.hits.length = 0; await o.ev(() => window.__party.x('newsCheck')(true)); await sleep(300);
  say('offline mode: no check, page works', o.hits.length === 0 && !(await vis(o, '#newsBar')) && (await o.has('#offGo')));

  await browser.close(); srv.close();

  // 10. build.py：CHANGELOG 有新版本、news.js 没写 → 停下来，讲清楚
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jkp-news-'));
  try {
    fs.cpSync(path.join(ROOT, 'src'), path.join(tmp, 'src'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'build.py'), path.join(tmp, 'build.py'));
    const py = process.platform === 'win32' ? 'py' : 'python3', env = { ...process.env, PYTHONUTF8: '1' }, run = () => cp.spawnSync(py, ['build.py'], { cwd: tmp, env, encoding: 'utf8' });
    const log = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
    fs.writeFileSync(path.join(tmp, 'CHANGELOG.md'), log.replace('## v', '## v98.7.6 — 2099-01-01 00:00\n- 测试\n\n## v'));
    let r = run();
    say('build stops when news.js misses the new version', r.status !== 0 && /news\.js/.test(r.stderr + r.stdout) && /98\.7\.6/.test(r.stderr + r.stdout) && !fs.existsSync(path.join(tmp, 'party.html')), 'exit ' + r.status + ' ' + (r.stderr || '').split('\n')[0].slice(0, 90));
    const nj = path.join(tmp, 'src', 'news.js'), src = fs.readFileSync(nj, 'utf8');
    fs.writeFileSync(nj, src.replace('const NEWS = [', "const NEWS = [\n    { v: '98.7.6', d: '2099-01-01', t: ['🎉 测试'] },"));
    r = run();
    say('build passes once the entry is added', r.status === 0 && fs.readFileSync(path.join(tmp, 'version.json'), 'utf8').includes('98.7.6') && fs.readFileSync(path.join(tmp, 'party.html'), 'utf8').includes("const APP_V = '98.7.6'"), 'exit ' + r.status + ' ' + (r.stderr || '').slice(0, 120));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }

  console.log('ERRORS', JSON.stringify(errs)); console.log(fails || errs.length ? 'FAILED ' + fails : 'ALL OK');
  process.exit(fails || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
