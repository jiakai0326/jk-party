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
  for (const night of [0, 1]) {
    if (night) await p.evaluate(() => { document.documentElement.dataset.nt = 'night'; try { window.NT.set && window.NT.set('night'); } catch {} });
    if (id) { await X(p, `shPerson(${JSON.stringify(id)})`); await sleep(1500); await p.screenshot({ path: path.join(OUT, `p2_card_${night ? 'night' : 'day'}.png`) }); await p.click('[data-x]'); }
    await p.click('[data-nav=me]'); await sleep(1500); await p.screenshot({ path: path.join(OUT, `p2_me_${night ? 'night' : 'day'}.png`), fullPage: true }); await p.click('[data-nav=hall]'); await sleep(300);
  }
  console.log('errs', JSON.stringify(errs)); await browser.close(); srv.close && srv.close(); process.exit(0);
})();
