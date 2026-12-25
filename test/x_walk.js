// 新朋友第一次打开：没名字 → 大厅 → 进别人的房间 → 玩一局 → 回来 → 换游戏 → 朋友的链接。只拍照，不是测试。 W=375 H=760 node test/x_walk.js
const path = require('path'), { chromium } = require('playwright'), start = require('./srv');
const W = +process.env.W || 375, H = +process.env.H || 760, OUT = process.env.OUT || path.join(__dirname, '..', 'shots'), tag = W + 'x' + H, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await start({ lat: 10, html: path.join(__dirname, '..', 'party.html') }), base = 'http://localhost:' + srv.port + '/', browser = await chromium.launch(), errs = [], notes = [];
  const mk = async (name, w = 390, h = 760) => { const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 1 }), page = await ctx.newPage();
    await page.route('**/unpkg.com/**', r => r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.request().url().includes('/three@') ? r.fulfill({ path: path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.min.js'), contentType: 'text/javascript' }) : r.abort());
    await page.route('**/fonts.g*/**', r => r.abort()); await page.route('**/cdn.jsdelivr.net/**', r => r.abort());
    page.on('pageerror', e => errs.push(name + ': ' + e.message)); page.on('dialog', d => d.accept()); return page; };
  const X = (p, s) => p.evaluate(s => window.__party.x(s), s);
  const shot = async (p, n) => { await sleep(700); await p.screenshot({ path: path.join(OUT, `walk_${tag}_${n}.png`) });
    const bad = await p.evaluate(() => { const out = [], vw = innerWidth, vh = innerHeight; for (const e of document.querySelectorAll('button, a, input, [role=switch], h1, h2, h3, p, b, small, label')) { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!r.width || !r.height || cs.visibility === 'hidden' || r.bottom < 0 || r.top > vh) continue; if (e.closest('[hidden]') || e.closest('canvas')) continue; const t = (e.getAttribute('aria-label') || e.textContent || e.placeholder || '').trim().slice(0, 16), tapp = /BUTTON|A|INPUT/.test(e.tagName) || e.getAttribute('role') === 'switch';
        if (r.right > vw + 1 || r.left < -1) out.push('出界 ' + e.tagName + (e.id ? '#' + e.id : '.' + e.className) + ' ' + t + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
        if (tapp && (r.height < 40 || r.width < 40) && !e.closest('.sh-p')) out.push('太小 ' + e.tagName + (e.id ? '#' + e.id : '.' + e.className) + ' ' + t + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
        if (!tapp && e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') out.push('字被切 ' + e.tagName + '.' + e.className + ' ' + t);
        if (parseFloat(cs.fontSize) < 12 && t) out.push('字太小 ' + e.tagName + '.' + e.className + ' ' + t + ' ' + cs.fontSize); }
      if (document.documentElement.scrollWidth > vw + 1) out.push('整页可以左右滑 ' + document.documentElement.scrollWidth); return [...new Set(out)].slice(0, 14); });
    if (bad.length) notes.push(n + ': ' + bad.join(' | ')); };
  // 房主（朋友）：开好一间房，大厅看得到
  const h = await mk('host'); await h.goto(base); await h.waitForSelector('#hall, #join'); await h.fill('#nm', '阿明'); await h.click('#host'); await h.waitForSelector('.lobby'); const code = await X(h, 'code'); await h.evaluate(() => window.__party.save(st => { st.game = 'tug'; }));
  // 新朋友
  const p = await mk('new', W, H); await p.goto(base); await p.waitForSelector('#hall, #join'); await sleep(2500); await shot(p, '1_first');
  // 没写名字就按「进去」
  await p.click('#hall'); await sleep(700); await shot(p, '2_noname_tap');
  notes.push('dbg host: ' + JSON.stringify(await X(h, '[!!S.pub, ol.up, olMine()]')) + ' new: ' + JSON.stringify(await X(p, '[ol.up, ol.key, ONLINE.list().length, [...ol.who.keys()].length]')));
  await p.fill('#nm', '新朋友'); await p.evaluate(() => document.querySelector('#nm').dispatchEvent(new Event('change'))); await sleep(1500);
  const rc = await p.$(`[data-room="${code}"]`); notes.push('room card on hall: ' + !!rc); await shot(p, '2b_named');
  if (rc) await rc.click(); else { notes.push('!! no room card; using joinRoom'); await X(p, `joinRoom(${JSON.stringify(code)})`); }
  await p.waitForSelector('.lobby', { timeout: 20000 }); await shot(p, '3_room');
  // 玩一局（房主开始）
  await X(h, 'lobby.start()'); await sleep(1500); await shot(p, '3b_ready'); const rd = await p.$('#rdyOk'); if (rd) await rd.click();
  for (let i = 0; i < 60 && !(await X(p, "S && S.phase === 'play'")); i++) { await sleep(500); const r2 = await h.$('#rdyOk'); if (r2) await r2.click().catch(() => {}); }
  await sleep(2500); await shot(p, '4_game');
  await h.evaluate(() => window.__party.save(st => { const ids = st.g.ids || st.players.map(x => x.id); st.g.ph = 'over'; st.g.win = 0; st.g.rank = ids; st.res = { game: st.game, gid: st.gid, t: Date.now(), ids, rank: { [ids[0]]: 1 } }; })); await sleep(4000); await shot(p, '5_over');
  await h.evaluate(() => window.__party.save(st => { st.phase = 'lobby'; st.g = {}; })); await sleep(1500); await shot(p, '6_back');
  // 换游戏
  await p.evaluate(() => { const P = window.__party, u = P.ui(); u.pkOn = true; P.x('render')(true); }); await sleep(900); await shot(p, '7_pick');
  await p.evaluate(() => { const P = window.__party, u = P.ui(); u.pkOn = false; u.iv = true; P.x('render')(true); }); await sleep(600); await shot(p, '8_invite');
  // 被叫的小卡
  await p.evaluate(() => { const P = window.__party, u = P.ui(); u.iv = false; P.x('render')(true); }); await X(p, 'lobby.exit()'); await sleep(2500); const idp = await X(p, 'me.id'); const why = await X(h, `ONLINE.call(${JSON.stringify(idp)})`); notes.push('call: ' + JSON.stringify(why)); await sleep(1200); await shot(p, '9_called');
  await p.evaluate(() => { const b = document.querySelector('#clNo'); if (b) b.click(); }); await p.click('[data-nav=me]').catch(() => {}); await sleep(900); await p.screenshot({ path: path.join(OUT, `walk_${tag}_10_me.png`), fullPage: true });
  // 朋友的链接（全新的手机）
  const q = await mk('link', W, H); await q.goto(base + '?room=' + code); await q.waitForSelector('#join'); await sleep(2000); await shot(q, '11_link'); await q.click('#join'); await sleep(1200); await shot(q, '12_link_noname');
  console.log('NOTES\n' + notes.join('\n')); console.log('ERRORS', JSON.stringify(errs)); await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error('FAIL walk', String(e.stack || e).slice(0, 900)); process.exit(1); });
