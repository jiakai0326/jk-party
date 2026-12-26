// 🤝 数到一半，认人的工具自己停了（手机记忆体不够 / 切出去太久）：要自己重开、接着数，不可以画面写「可以了」却一直不数。重开两次还是不行要讲出来。
const { chromium } = require('playwright'), start = require('./srv'), path = require('path'), pose = require('./chal_pose'), ROOT = path.join(__dirname, '..');
let bad = 0; const errs = [], say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); }, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await start({ lat: 5, html: process.env.HTML || path.join(ROOT, 'party.html') }), browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, permissions: ['camera'] }), page = await ctx.newPage(), ev = (f, a) => page.evaluate(f, a);
  await page.route('**/unpkg.com/**', r => r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.abort()); for (const u of ['**/fonts.g*/**', '**/cdn.jsdelivr.net/**', '**/storage.googleapis.com/**']) await page.route(u, r => r.abort());
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(`window.__jkTest = 1; window.__chalOn = { chal: true, more: true, sport: false }; window.__body = ${pose.body.toString()}; window.__lm = ${pose.lm.toString()};`);
  const go = async heal => { // heal = 重开以后会不会好
    await page.goto('http://localhost:' + srv.port + '/?chal=try'); await page.waitForSelector('#chT1');
    await ev(h => { window.__load = 0; window.__dead = false; window.__heal = h; window.__det = im => { const t = performance.now() / 1000, W = im.width, H = im.height; return [window.__lm(window.__body(window.__stop ? 172 : 123 + 49 * Math.cos(6.2832 * t / 2.4)), { W, H })]; };
      window.__party.x('zpLoadVis = () => { window.__load++; if (window.__heal) window.__dead = false; return Promise.resolve({ detect: async im => window.__dead ? null : window.__det(im) }); }'); window.__stop = true; }, heal);
    await page.click('#chT1'); await page.click('#chCgo'); await page.waitForFunction(() => { const e = document.querySelector('.ch-tip'); return e && /可以了/.test(e.textContent); }, null, { timeout: 15000 }); await ev(() => { window.__stop = false; });
  }, cnt = () => ev(() => +document.querySelector('.ch-cnt').textContent), until = n => page.waitForFunction(n => +document.querySelector('.ch-cnt').textContent >= n, n, { timeout: 20000 }).then(() => 1, () => 0);
  await go(true); say('counts before', await until(2)); const a = await cnt(); await ev(() => { window.__dead = true; }); await sleep(2500); const b = await cnt(), ld = await ev(() => window.__load);
  say('the looking tool stops: it is loaded again by itself', ld === 2, 'loaded ' + ld); say('goes on counting, what was counted is still there', b >= a && await until(b + 2), `${a} then ${b} then ${await cnt()}`); await page.click('#chEnd'); await sleep(300); say('and is saved', /试完了：\d+ 下/.test(await ev(() => document.body.innerText)));
  await go(false); await until(1); const c = await cnt(); await ev(() => { window.__dead = true; }); await sleep(3500); const tip = await ev(() => document.querySelector('.ch-tip').textContent); say('stops for good: says so, does not keep saying "go"', /认人工具停了/.test(tip) && (await ev(() => window.__load)) === 3, `${tip} / loaded ${await ev(() => window.__load)}`); say('the number stays', (await cnt()) >= c, await cnt());
  await browser.close(); srv.close(); console.log('ERRORS', errs); if (errs.length) bad++; console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message.slice(0, 1500), errs); process.exit(1); });
