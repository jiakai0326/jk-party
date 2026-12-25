// 只拍照，不是测试：大厅的个人卡 + 「我」页（白天 / 晚上）。 OUT=... node test/x_p2.js
const path = require('path'), { chromium } = require('playwright'), start = require('./srv');
const OUT = process.env.OUT || path.join(__dirname, '..', 'shots'), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await start({ lat: 10, html: path.join(__dirname, '..', 'party.html') }), base = 'http://localhost:' + srv.port + '/', browser = await chromium.launch(), errs = [];
  const mk = async (name, w, h) => { const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 1 }), page = await ctx.newPage();
    await page.route('**/unpkg.com/**', r => r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.request().url().includes('/three@') ? r.fulfill({ path: path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.min.js'), contentType: 'text/javascript' }) : r.abort());
    await page.route('**/fonts.g*/**', r => r.abort()); await page.route('**/cdn.jsdelivr.net/**', r => r.abort()); page.on('pageerror', e => errs.push(name + ': ' + e.message)); page.on('dialog', d => d.accept()); return page; };
  const X = (p, s) => p.evaluate(s => window.__party.x(s), s);
  const h = await mk('host', 390, 760); await h.goto(base); await h.waitForSelector('#hall, #join'); await h.fill('#nm', '阿明'); await h.click('#host'); await h.waitForSelector('.lobby'); await h.evaluate(() => window.__party.save(st => { st.game = 'tug'; }));
  const p = await mk('new', 375, 667); await p.goto(base); await p.waitForSelector('#hall, #join'); await p.fill('#nm', '小美').catch(() => {}); await sleep(2500);
  const id = await X(p, '(ONLINE.list()[0] || {}).id || ""'); console.log('people', await X(p, 'ONLINE.list().length'), id);
  if (process.env.MANY) { await p.evaluate(async id => { const P = window.__party, me = P.x('me.id'), sb = P.x('sb'), add = (pid, name, game, rank, k) => sb.rpc('party_stat_add', { p_pid: pid, p_name: name, p_game: game, p_rank: rank, p_key: pid + game + k }); let k = 0;
    for (const [pid, name, n] of [[me, '小美', 14], [id, '阿明', 9], ['zz1', '阿强', 22], ['zz2', '', 3], ['zz3', '很长很长的名字一二三四', 6], ['zz4', 'Wei', 5], ['zz5', 'Ling', 4]]) for (let i = 0; i < n; i++) await add(pid, name, ['hook', 'tug', 'snake', 'avalon'][i % 4], 1 + (i * 7 + n) % 4, k++); P.x('shSt = null'); }, id); }
  for (const night of [0, 1]) {
    if (night) await p.evaluate(() => { document.documentElement.dataset.nt = 'night'; try { window.NT.set && window.NT.set('night'); } catch {} });
    if (id) { await X(p, `shPerson(${JSON.stringify(id)})`); await sleep(1500); await p.screenshot({ path: path.join(OUT, `p2_card_${process.env.MANY ? 'many_' : ''}${night ? 'night' : 'day'}.png`) }); await p.click('[data-x]'); }
    await p.click('[data-nav=me]'); await sleep(1500); await p.screenshot({ path: path.join(OUT, `p2_me_${process.env.MANY ? 'many_' : ''}${night ? 'night' : 'day'}.png`), fullPage: true }); if (process.env.MANY && !night) { await p.click('#shAllS'); await sleep(1200); await p.screenshot({ path: path.join(OUT, 'p2_stats_many.png') }); await p.click('#bk'); await sleep(500); } await p.click('[data-nav=hall]'); await sleep(300);
  }
  console.log('errs', JSON.stringify(errs)); await browser.close(); srv.close && srv.close(); process.exit(0);
})();
