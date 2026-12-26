// 量「第一次点链接」新旧各 3 次（旧 = 线上的 index.html，新 = party.html），轮流跑，取中位数。node test/perf_open.js [cpu 慢几倍] [webkit]
// 结果用 FAIL 开头那几行印出来：GitHub 的结果页只给人看 FAIL 的行，这份不是测试，不放进 release.txt
const lib = require('./lib_open'), pw = require('playwright'), cp = require('child_process'), [CPU, ENG] = [+(process.argv[2] || '').split(',')[0] || 1, (process.argv[2] || '').split(',')[1] || 'chromium'];
(async () => {
  if (ENG === 'webkit') cp.spawnSync('npx', ['playwright', 'install', '--with-deps', 'webkit'], { stdio: 'inherit' });
  const S = await lib(), b = await pw[ENG].launch(), R = { old: [], new: [] }, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], sec = x => (x / 1000).toFixed(2);
  for (let i = 0; i < 3; i++) for (const w of ['old', 'new']) {
    S.html = () => (w === 'old' ? S.OLD : S.NEW); const c = await b.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true }), p = await c.newPage(); await p.addInitScript(lib.clock);
    if (CPU > 1) { const d = await c.newCDPSession(p); await d.send('Emulation.setCPUThrottlingRate', { rate: CPU }); }
    p.goto(S.url, { timeout: 90000 }).catch(() => {}); const em = w + i + '@test.local', T = () => p.evaluate(() => ({ ...window.__T, fcp: Math.round((performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0) }));
    await p.waitForSelector('#auE, #auEm', { timeout: 90000 }); if (await p.$('#auEm')) await p.click('#auEm'); await p.waitForFunction(() => window.__T.mail > 0); await p.fill('#auE', em); await p.click('#auNx'); await p.waitForSelector('#auP'); await p.waitForFunction(() => window.__T.two > 0); await p.fill('#auN', '阿' + w + i); await p.fill('#auP', 'test-pass-1'); await p.click('#auDo');
    await p.waitForFunction(() => window.__T.hall > 0, null, { timeout: 90000 }); const a = await T(); await p.waitForTimeout(500);
    await p.goto(S.url, { timeout: 90000 }); await p.waitForFunction(() => window.__T.hall > 0, null, { timeout: 90000 }); const z = await T(); R[w].push({ fcp: a.fcp, see: a.see, mail: a.mail, two: a.two, app: a.app, hall: a.hall, again: z.hall }); console.log(w, JSON.stringify(R[w][i])); await c.close();
  }
  for (const w of ['old', 'new']) { const m = k => sec(med(R[w].map(x => x[k]))); console.log(`FAIL 量 ${ENG} CPU${CPU} ${w} ${Math.round(S.size(w === 'old' ? S.OLD : S.NEW) / 1000)}KB: 第一眼 ${m('fcp')} 看到登入 ${m('see')} 按得到（开 email 那格） ${m('mail')} 写好到下一步 ${m('two')} 全部载完 ${m('app')} 登入好进大厅 ${m('hall')} 第二次打开 ${m('again')} | ${JSON.stringify(R[w].map(x => [x.see, x.mail, x.two, x.app, x.hall, x.again]))}`); }
  await b.close(); S.close(); process.exit(1);
})().catch(e => { console.error('FAIL ERR', String(e.stack || e).slice(0, 240)); process.exit(1); });
