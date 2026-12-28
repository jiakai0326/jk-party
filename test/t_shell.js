// 🏠 外壳（shell.js）：大厅 0 / 1 / 20 人、长名字、每个导航、从链接进、开房间、横放、375 / 390；放着不动画了几次
const { boot, client, sleep, done } = require('./lib'), path = require('path');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const NM = ['Wai Hao', 'Jenson', '轩丰', '虎妞', '阿狐', '一个名字很长很长的朋友', 'Alexander Longname', '小明'];
const CH = ['waihao', 'jenson', 'xuanfeng'];
// 假的「谁在线」只在测试里：window.ONLINE（真的由 online.js 做）
const init = () => { const L = []; let cb = () => {}; window.__told = []; window.__onl = { list: () => L.slice(), set: o => window.__told.push(o), on: f => { cb = f; } }; window.__ppl = a => { L.length = 0; L.push(...a); cb(); }; };
const people = n => Array.from({ length: n }, (_, i) => ({ id: 'u' + i, name: NM[i % NM.length], ch: i < 3 ? CH[i] : ['🐯', '🦊', '🐸', '🐼', '🐰'][i % 5], at: ['game', 'hall', 'room', 'chal'][i % 4], game: i % 4 === 0 ? 'hook' : i % 4 === 2 ? 'kart' : '', room: i % 4 === 0 ? 'ABCD' : i % 4 === 2 ? 'WXY' + 'ZQ'[i % 8 === 2 ? 0 : 1] : '', open: true, need: i % 4 === 2 ? 2 : 0, n: 3 }));
(async () => {
  const srv = await boot({ lat: 10 }), h = await client('Jia Kai', { init, raw: 0 }), p = h.page; const code = (await h.st()).code;
  say('room from the hall is open to the hall', (await h.st()).pub === 1);
  await h.ev(() => { history.replaceState(null, '', location.pathname); window.__party.x('home')(); }); await sleep(900);
  const shot = n => p.screenshot({ path: path.join(__dirname, '..', 'shots', 'shell_' + n + '.png') });
  // 切字、重叠、出界、太小的按键
  const look = () => h.ev(() => {
    const out = [], vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' ? r : null; }, hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4;
    if (document.documentElement.scrollWidth > innerWidth) out.push('sideways ' + document.documentElement.scrollWidth);
    for (const e of document.querySelectorAll('.sh button, .sh input, .sh-sheet button')) { const r = vis(e); if (r && !e.closest('.sh-tabs') && (r.height < 43.5 && !['shMore'].includes(e.id))) out.push('small ' + (e.id || e.className || e.textContent) + ' ' + Math.round(r.height)); if (r && !e.closest('.sh-tabs') && (r.left < -1 || r.right > innerWidth + 1) && !e.matches('.sh-p')) out.push('off ' + (e.id || e.textContent)); }
    const tags = [...document.querySelectorAll('.sh-p b, .sh-p .bub, .sh-top h1, .sh-top button, #shMore')].map(e => [e, vis(e)]).filter(x => x[1]);
    for (let i = 0; i < tags.length; i++) { const [e, r] = tags[i]; if (r.left < -1 || r.right > innerWidth + 1) out.push('tag off ' + e.textContent); for (let j = i + 1; j < tags.length; j++) if (hit(r, tags[j][1])) out.push('overlap ' + e.textContent + ' × ' + tags[j][0].textContent); }
    for (const b of document.querySelectorAll('.sh-p[data-u] .bub')) { const r = vis(b); if (r) for (const c of document.querySelectorAll('.sh-p[data-u] canvas')) { if (b.parentElement === c.parentElement) continue; const q = c.getBoundingClientRect(), face = { left: q.left + q.width * 0.34, right: q.right - q.width * 0.34, top: q.top + q.height * 0.2, bottom: q.top + q.height * 0.5 }; if (hit(r, face)) out.push('bubble on a face: ' + b.textContent); } }
    for (const e of document.querySelectorAll('.gl-btn, .gl-nav span, .gl-h1')) if (vis(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('cut ' + e.textContent);
    return out; });
  const clean = async t => { const o = await look(); say(t, !o.length, o.join(' | ')); };
  for (const [w, hh] of [[390, 844], [375, 667]]) {
    await p.setViewportSize({ width: w, height: hh }); await sleep(350);
    for (const n of [0, 1, 4, 20]) { await h.ev(a => window.__ppl(a), people(n)); await sleep(1500); await clean(`hall ${n} people ${w}`); await shot(`hall_${n}_${w}`);
      const st = await h.ev(() => ({ n: document.querySelectorAll('.sh-p[data-u]').length, h: document.querySelector('.sh-top h1').textContent, m: (document.querySelector('#shMore') || {}).textContent || '', ink: [...document.querySelectorAll('.sh-p canvas')].every(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 40) if (d[i] > 200) k++; return k > 100; }) }));
      say('  right people, all drawn', st.n === Math.min(6, n) && st.ink && (n ? st.h === n + 1 + ' 人在线' : /只有你/.test(st.h)) && (n > 6 ? st.m === `还有 ${n - 6} 人` : !st.m), JSON.stringify(st)); }
    say('hall button is on the first screen', await h.ev(() => { window.scrollTo(0, 0); const a = document.querySelector('.sh-rm .gl-btn').getBoundingClientRect(), b = document.querySelector('.gl-nav').getBoundingClientRect(); return a.bottom <= b.top; }));
    for (const t of ['games', 'new', 'chal', 'me']) { await h.click(`[data-nav=${t}]`, 900); await clean(`${t} ${w}`); await shot(`${t}_${w}`); }
    await p.screenshot({ path: path.join(__dirname, '..', 'shots', `shell_me_full_${w}.png`), fullPage: true }); await h.click('[data-nav=hall]', 300);
  }
  await p.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  await h.click('[data-u=u1]', 500); await clean('person card'); await shot('person'); say('card: nothing to join for someone in the hall', !(await h.has('#pcGo')) && (await h.has('#pcCall'))); await p.waitForFunction(() => document.querySelector('#dpPc').textContent.length > 0, null, { timeout: 5000 }).catch(() => {}); say('card: his results or an honest "none yet", and both buttons', await h.ev(() => /\d局|还没有成绩|载不到/.test(document.querySelector('#dpPc').textContent) && !!document.querySelector('#pcNo[disabled]') && document.querySelector('#pcCall').getBoundingClientRect().height >= 44)); await shot('person2'); await h.click('[data-x]');
  await h.click('#shMore', 400); say('full list', (await h.ev(() => document.querySelectorAll('.sh-li').length)) === 21); await shot('list'); await h.click('[data-x]');
  await h.click('#shInv', 300); await shot('invite'); await h.click('[data-x]');
  // 放着不动：10 秒画几次
  await sleep(500); const a = await h.ev(() => window.__party.x('shPaints')); await sleep(10000); const b = (await h.ev(() => window.__party.x('shPaints'))) - a; say('idle hall: at most 4 small draws a second', b <= 40, b + ' draws in 10 s');
  await h.click('[data-nav=games]', 600); const g0 = await h.ev(() => window.__party.x('shPaints')); await sleep(5000); say('games page: no drawing', (await h.ev(() => window.__party.x('shPaints'))) === g0);
  say('精选: the same games and the same order as in the room', await h.ev(() => { const a = [...document.querySelectorAll('#shGrid [data-shg]')].map(e => e.dataset.shg); return a.length > 10 && a.join() === window.__party.x('featList')().join(); }));
  await h.click('[data-nav=hall]', 400); say('hall scrolls until the last box is clear of the nav', await h.ev(() => { window.scrollTo(0, 1e6); const b = [...document.querySelectorAll('.sh-body > *')].pop().getBoundingClientRect(), n = document.querySelector('.gl-nav .add i').getBoundingClientRect(); return b.bottom <= n.top; })); await sleep(300); await shot('hall_bottom'); await h.click('[data-nav=games]', 300);
  // 游戏：分类、搜索、说明
  await h.click('#shTabs [data-shc="合作"]', 300); say('category', (await h.ev(() => document.querySelectorAll('#shGrid .sh-gc').length)) > 5); await h.click('#shFindB', 200); await p.fill('#shFind', '勾勾乐'); await sleep(350); say('search', (await h.ev(() => document.querySelector('#shGrid [data-shg]').dataset.shg)) === 'hook');
  await h.click('#shGrid [data-shg=hook]', 500); await clean('game sheet'); await shot('game'); await h.click('#gdGo', 1200); let s = await h.st(); say('open a room with this game', s && s.game === 'hook' && s.code !== code && s.pub === 1, s && s.code);
  await h.ev(() => window.__party.lobby.exit()); await sleep(400); say('back on the shell', await h.has('.sh'));
  await h.click('[data-nav=new]', 300); await h.click('#shPub', 100); await h.click('#host', 1200); s = await h.st(); say('private room: not shown to the hall', s && !s.pub); await h.ev(() => window.__party.lobby.exit()); await sleep(300);
  await h.click('[data-nav=new]', 200); await h.click('#shPub', 100); await p.fill('#code', code.toLowerCase()); await h.click('#join', 1200); say('join by code', (await h.st() || {}).code === code); await h.ev(() => window.__party.lobby.exit()); await sleep(300);
  // 正在开的房间：按「进去」
  await h.ev(c => window.__ppl([{ id: 'x1', name: 'Wai Hao', ch: 'waihao', at: 'room', game: 'kart', room: c, open: true, host: true, need: 1, n: 1 }]), code); await h.click('[data-nav=hall]', 900); await h.click(`[data-room="${code}"]`, 1200); say('room card goes in', (await h.st() || {}).code === code); await h.ev(() => window.__party.lobby.exit()); await sleep(300);
  // 横着拿
  await h.click('[data-nav=me]', 900); await h.click('#shFix', 1500); say('我 page: 没有声音 opens the repair card', await h.ev(() => /有没有听到/.test((document.getElementById('sndCard') || {}).innerText || ''))); await h.ev(() => { const b = document.getElementById('sndYes'); if (b) b.click(); });
  await p.setViewportSize({ width: 844, height: 390 }); await h.ev(a => window.__ppl(a), people(20)); await h.click('[data-nav=hall]', 1500); await clean('landscape hall'); await shot('land_hall'); for (const t of ['games', 'new', 'chal', 'me']) { await h.click(`[data-nav=${t}]`, 700); await clean('landscape ' + t); await shot('land_' + t); }
  await p.setViewportSize({ width: 1280, height: 800 }); await h.click('[data-nav=hall]', 1200); await clean('desktop hall'); await shot('desk_hall');
  // 从朋友的链接进来（没有名字）
  const o = await p.context().browser().newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), q = await o.newPage(); await q.route('**/unpkg.com/**', r => r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.abort()); await q.route('**/fonts.g*/**', r => r.abort()); await q.route('**/cdn.jsdelivr.net/**', r => r.abort());
  if (global.AUTH_ON) { await q.goto(p.url().split('?')[0] + '?room=' + code); await q.waitForSelector('#auE'); say('link, not logged in: login page says which room', await q.evaluate(c => document.body.innerText.includes('朋友在等你') && document.body.innerText.includes(c), code)); await q.click('#auBk'); await q.waitForSelector('#join, .sh'); } // 登入开着：先登入，按返回还是可以看
  await q.goto(p.url().split('?')[0] + '?room=' + code); if (global.AUTH_ON) { await q.waitForSelector('#auE'); await q.click('#auBk'); } await q.waitForSelector('#join'); await sleep(900); await q.screenshot({ path: path.join(__dirname, '..', 'shots', 'shell_link.png') });
  say('link: big button, code, who opened it', await q.evaluate(c => document.body.innerText.includes('朋友叫你进房间') && document.body.innerText.includes(c) && /个人/.test(document.querySelector('#invWho').textContent) && !document.querySelector('.gl-nav'), code)); if (process.env.SLOW) await (await q.context().newCDPSession(q)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW }); await q.click('#join'); if (process.env.OLDWAIT || !global.AUTH_ON) await sleep(200); else await q.waitForSelector('#auE, .lobby', { timeout: 5000 }).catch(() => {}); if (global.AUTH_ON) say('link: not logged in, asks to log in', !!(await q.$('#auE')) && !(await q.$('#nm')) && !(await q.$('.lobby')) || (console.log('FAIL state ' + JSON.stringify(await q.evaluate(() => ({ ids: ['auE', 'nm', 'join', 'auBg'].filter(i => document.getElementById(i)), lobby: !!document.querySelector('.lobby'), on: window.__authOn, txt: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160) })))), false)); else say('link: no name yet, stays and asks', !!(await q.$('#nm.shake'))); await q.fill('#nm', '阿美'); await q.click('#join'); await q.waitForSelector('.lobby'); say('link: in', true);
  await q.goto(p.url().split('?')[0]); await q.waitForSelector('.sh'); say('opening the app later: plaza, not a room', !!(await q.$('#hall')) && !!(await q.$('#resume')));
  const e = await done([]); console.log('ERRORS', JSON.stringify(e)); console.log(bad || e.length ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error('FAIL t_shell', String(e.stack || e).slice(0, 700)); process.exit(1); });
