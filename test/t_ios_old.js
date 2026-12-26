// 🍎 旧 iPhone 开不开得了：用旧的 Safari 引擎（Playwright 官方的旧版镜像，只在 GitHub 跑，要 docker）打开网页、登进大厅、开房、开一局。node test/t_ios_old.js [1.22.2 = Safari 15.4 | 1.27.1 = Safari 16.0][,old]
// ,old = 拿 index.html（线上那一版）来开
const [VER, OLD] = (process.argv[2] || '1.22.2').split(','), path = require('path'), fs = require('fs'), cp = require('child_process'), ROOT = path.join(__dirname, '..'), IN = process.env.IOS_IN;
if (!IN) (async () => {
  const srv = await require('./srv')({ lat: 5, html: path.join(ROOT, OLD ? 'index.html' : 'party.html') }), img = 'mcr.microsoft.com/playwright:v' + VER + '-focal';
  cp.spawnSync('docker', ['pull', '-q', img], { stdio: 'inherit' });
  const k = cp.spawn('docker', ['run', '--rm', '--network', 'host', '--ipc=host', '-e', 'IOS_IN=' + srv.port, '-v', ROOT + ':/w', '-w', '/tmp', img, 'bash', '-c', `npm i --silent --no-audit --no-fund playwright-core@${VER} && NODE_PATH=/tmp/node_modules node /w/test/t_ios_old.js ${VER}`], { stdio: 'inherit' });
  k.on('exit', c => { srv.close(); process.exit(c || 0); });
})();
else (async () => {
  const { webkit } = require('/tmp/node_modules/playwright-core'), b = await webkit.launch(), errs = []; let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t + ' ' + (ok ? '' : x)); }, sleep = ms => new Promise(r => setTimeout(r, ms));
  console.log('Safari 的引擎 ' + b.version()); const c = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
  await p.addInitScript(() => { window.__jkTest = 1; }); await p.route('**/unpkg.com/**', r => (r.request().url().includes('supabase') ? r.fulfill({ path: '/w/test/fake_sb.js', contentType: 'text/javascript' }) : r.request().url().includes('/three@') ? r.fulfill({ path: '/w/node_modules/three/build/three.min.js', contentType: 'text/javascript' }) : r.abort())); for (const u of ['fonts.g*', 'cdn.jsdelivr.net', 'storage.googleapis.com']) await p.route('**/' + u + '/**', r => r.abort());
  const shot = n => p.screenshot({ path: '/w/shots/old_' + VER.replace(/\W/g, '') + '_' + n + '.png' }).catch(() => {}); await p.goto('http://localhost:' + IN + '/'); await sleep(2500); await shot(1);
  const up = await p.evaluate(() => !!window.__party && !!document.querySelector('#hall, #host')); say('app 开得了', up, errs[0] || '没有画面');
  if (up) {
    await p.fill('#nm', '旧机'); await p.tap('#hall'); await sleep(1200); await shot(2); await p.goto('http://localhost:' + IN + '/'); await p.waitForSelector('#host'); if (await p.$('#nm')) await p.fill('#nm', '旧机'); await p.tap('#host'); const room = await p.waitForSelector('.lobby', { timeout: 15000 }).then(() => 1, () => 0); await sleep(1500); await shot(3); say('开得了房间', room);
    for (const g of ['hook', 'hide', 'kart', 'quiz', 'pool']) { const n = errs.length; const ph = await p.evaluate(async g => { const P = window.__party, S = ms => new Promise(r => setTimeout(r, ms)); try { P.lobby.bot(); P.lobby.pickGame(g); await S(400); P.lobby.start(); await S(5000); } catch (e) { return 'throw ' + e.message; } return P.state().phase; }, g); await shot('g_' + g); say(g + ' 开得了一局，没有错误', ph === 'play' && errs.length === n, ph + ' ' + errs.slice(n, n + 3).join(' | ')); await p.evaluate(() => window.__party.lobby.toLobby()).catch(() => {}); await sleep(700); }
  }
  console.log('BAD ' + bad); console.log('ERRORS ' + JSON.stringify([...new Set(errs)].slice(0, 8))); await b.close(); process.exit(0);
})().catch(e => { console.log('FAIL crash ' + e.message.slice(0, 300)); process.exit(1); });
