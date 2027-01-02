// 🎮 外面的「游戏」那页（src/shell.js + adminedit.js）：跟房间里排的一样、新游戏在上面、超级管理在这里编辑：看得到分数、打 0 到 10、拖、☆、👑、✕、放回来；不是管理的人什么都没有
// node test/t_on.js games：照上线的开关（要登入）。SHOT=1：截图放 shots/gp_*.png
const { boot, client, sleep, done } = require('./lib');
if (process.env.CI) process.env.SHOT = '1'; let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : x); };
(async () => {
  const srv = await boot({ lat: 30 }), cfg = () => Object.fromEntries(srv.db.party_config.map(r => [r.k, r.v])), ft = () => cfg().featured || {}, hid = () => (cfg().hidden || {}).list || [];
  const put = (k, v) => { srv.db.party_config = srv.db.party_config.filter(r => r.k !== k); srv.db.party_config.push({ k, v }); };
  const until = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(80); } return false; };
  const X = (c, s) => c.ev(s => { const r = window.__party.x(s); return r && r.then ? r.then(() => 1) : r && typeof r === 'object' ? JSON.parse(JSON.stringify(r)) : r; }, s);
  const home = async (c, tab = 'games') => { await c.page.goto(c.page.url().split('?')[0]); await c.page.waitForSelector('[data-nav=me]'); await sleep(500); await X(c, 'newsClose()'); await c.click(`[data-nav=${tab}]`, 500); };
  const T = k => `#allTiles [data-game="${k}"]`, cards = c => c.ev(() => [...document.querySelectorAll('#allTiles [data-game]')].map(e => e.dataset.game)), txt = (c, s) => c.ev(s => { const e = document.querySelector(s); return e ? e.textContent : null; }, s);
  const mid = async (c, q, into = 1) => { if (into) { await c.ev(q => document.querySelector(q).scrollIntoView({ block: 'center' }), q); await sleep(120); } return c.ev(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, q); };
  const tap = async (c, q, w = 300) => { const p = await mid(c, q); await c.page.mouse.click(p.x, p.y); await sleep(w); }; // 卡在抖，用位置点
  const s = await client('shuaideman', global.AUTH_ON ? { init: () => { try { localStorage.setItem('jkp_pw', 'test123'); } catch {} } } : { acct: true }), b = await client('小明'); for (const c of [s, b]) { await c.page.setViewportSize({ width: 375, height: 667 }); await X(c, "NT.set('day')"); }
  // 排好的：勾勾乐当大卡，精选 12 个，墙后有人还没排过（新的），两个收起来
  const all = await X(s, 'Object.keys(GAMES)'), pre = ['crew', 'dunk', 'hook', 'snipe', 'pool8', 'kart', 'rush', 'hide', 'snakec', 'bow', 'fart', 'spy', 'mind', 'mini'], order = [...pre, ...all.filter(k => !pre.includes(k) && !['pigeon', 'wall', 'crown', 'plane'].includes(k))], list = ['crew', 'hook', 'snipe', 'pool8', 'kart', 'rush', 'hide', 'snakec', 'bow', 'fart', 'spy'], score = { hook: 9, crew: 8, dunk: 3, uno: 0 };
  put('featured', { list, order, hero: 'hook', score }); put('hidden', { list: ['uno', 'boss'] }); for (const c of [s, b]) { await X(c, 'adminLoadCfg()'); await home(c); }

  // ── 朋友看到的 ──
  const want = ['hook', 'pigeon', 'plane', 'crown', 'wall', ...list.filter(k => k !== 'hook')], K = await cards(b); say('一打开就是「精选」，跟排好的一样：大卡、新游戏、然后照顺序', K.join() === want.join(), K.join());
  say('大卡是勾勾乐，只有一张；新游戏有「新」，旧的没有', await b.ev(() => { const w = [...document.querySelectorAll('#allTiles .w')], n = [...document.querySelectorAll('#allTiles .nw')]; return w.length === 1 && w[0].dataset.game === 'hook' && n.length === 4 && n.every(e => ['pigeon', 'plane', 'crown', 'wall'].includes(e.closest('button').dataset.game)); }));
  say('新游戏不用滑就看得到', await b.ev(() => { const r = document.querySelector('#allTiles [data-game=plane] b').getBoundingClientRect(), n = document.querySelector('.gl-nav').getBoundingClientRect(); return scrollY === 0 && r.bottom < n.top; }));
  if (process.env.SHOT) { await sleep(900); await b.shot('gp_day'); }
  await b.click('#shTabs [data-shc="全部"]', 300); const A = await cards(b); say('「全部」也照排好的，收起来的没有', A.join() === ['hook', 'pigeon', 'plane', 'crown', 'wall', ...order.filter(k => !['hook', 'uno', 'boss'].includes(k))].join(), A.slice(0, 9).join());
  say('不是管理：没有「编辑」、看不到分数', !(await b.has('#aeEdit')) && !(await b.has('.aen')) && !(await b.has('.aex')));
  { const p = await mid(b, T('crew')); await b.page.mouse.move(p.x, p.y); await b.page.mouse.down(); await sleep(800); await b.page.mouse.up(); await sleep(300); say('不是管理：长按也不会进编辑', !(await b.has('.aebar'))); if (await b.has('[data-x]')) await b.click('[data-x]', 200); }

  // ── 管理：编辑 ──
  await until(() => s.has('#aeEdit')); say('管理有「编辑」', await s.has('#aeEdit')); if (process.env.SHOT) await s.shot('gp_admin'); await s.click('#aeEdit', 500);
  say('进了编辑：每张卡都看得到分数', (await s.has('.aebar')) && (await txt(s, T('hook') + ' .aen')) === '9' && (await txt(s, T('crew') + ' .aen')) === '8' && (await txt(s, T('kart') + ' .aen')) === '打分' && (await s.ev(() => document.querySelectorAll('.aen').length === document.querySelectorAll('#allTiles [data-game]').length)));
  say('下面的导航收起来，不会挡到', await s.ev(() => getComputedStyle(document.querySelector('.gl-nav')).display === 'none')); if (process.env.SHOT) { await sleep(500); await s.shot('gp_edit'); }
  await tap(s, T('kart')); say('点一张卡：下面出来 0 到 10，不是打开说明', (await s.ev(() => document.querySelectorAll('[data-aen]').length)) === 12 && !(await s.has('.sh-sheet')) && (await txt(s, '.aeh b')) === '漂移小车');
  const box = await s.ev(() => [...document.querySelectorAll('.aeact button')].filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.height < 40 || r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1); }).map(e => e.textContent)); say('下面的按钮够大、没有出界', !box.length, box.join());
  if (process.env.SHOT) await s.shot('gp_score'); await s.click('[data-aen="10"]', 100); say('按 10：卡上马上变 10', (await txt(s, T('kart') + ' .aen')) === '10' && (await s.has('.aesr .on[data-aen="10"]')));
  await tap(s, T('rush'), 60); await s.click('[data-aen="6"]', 60); await tap(s, T('crew'), 60); await s.click('[data-aen=""]', 60);
  say('三个连着打都存到，顺序、精选、大卡没有动', (await until(() => ft().score && ft().score.kart === 10 && ft().score.rush === 6 && !('crew' in ft().score))) && ft().score.hook === 9 && ft().order.join() === order.join() && ft().list.join() === list.join() && ft().hero === 'hook', JSON.stringify(ft()).slice(0, 400));
  await tap(s, T('fart')); await s.click('[data-aen="0"]', 200); say('打 0：马上收起来，下面看得到', !(await s.has(T('fart'))) && (await s.has('[data-aeback="fart"]'))); say('打 0：存到，朋友那边没有了', (await until(() => hid().includes('fart') && ft().score.fart === 0)) && (await X(b, 'adminLoadCfg()'), await sleep(300), !(await cards(b)).includes('fart')));
  await until(() => X(s, '!asBusy && !Object.keys(asEd).length')); await sleep(300); await tap(s, '[data-aeback="fart"]', 200); say('放回来：回到原来的位置，变回没打分', (await until(() => !hid().includes('fart') && !('fart' in ft().score))) && (await until(async () => (await cards(s)).join() === want.join())) && (await txt(s, T('fart') + ' .aen')) === '打分', (await cards(s)).join());
  // 拖
  { const p = await mid(s, T('bow')), q = await mid(s, T('kart'), 0); await s.page.mouse.move(p.x, p.y); await s.page.mouse.down(); for (let i = 1; i <= 12; i++) { await s.page.mouse.move(p.x + ((q.x - p.x) * i) / 12, p.y + ((q.y - p.y) * i) / 12); await sleep(25); } say('拖的时候卡拿起来了', await s.has(T('bow') + '.aedrag')); await s.page.mouse.up(); await sleep(300); }
  const D = await cards(s); say('拖：换了位置，存进去，分数还在', D.indexOf('bow') < D.indexOf('kart') && (await until(() => ft().order.indexOf('bow') < ft().order.indexOf('kart'))) && ft().score.kart === 10 && ft().order.length === all.length, D.join());
  await X(b, 'adminLoadCfg()'); await sleep(300); await b.click('#shTabs [data-shc="精选"]', 300); say('朋友那边一样的顺序', (await cards(b)).join() === D.join());
  // ☆ 👑 ✕
  await tap(s, T('spy') + ' .aes', 500); say('☆：拿出精选', !(await cards(s)).includes('spy') && (await until(() => !ft().list.includes('spy')))); await tap(s, T('snipe')); await s.click('[data-aeh="snipe"]', 500); say('👑：换大卡', (await cards(s))[0] === 'snipe' && (await s.has(T('snipe') + '.w')) && (await until(() => ft().hero === 'snipe')) && ft().score.hook === 9);
  await tap(s, T('hide') + ' .aex', 500); say('✕：收起来', !(await cards(s)).includes('hide') && (await until(() => hid().includes('hide'))));
  await s.ev(() => scrollTo(0, 0)); await sleep(200); await s.click('#aeDone', 400); say('完成：导航回来，没有分数，点卡是说明', (await s.has('#aeEdit')) && !(await s.has('.aen')) && (await s.ev(() => getComputedStyle(document.querySelector('.gl-nav')).display !== 'none')));
  await s.click(T('kart'), 400); say('点卡打开说明', await s.has('#gdGo')); await s.click('[data-x]', 200);
  // 长按进编辑；编辑中去别的地方就停
  { const p = await mid(s, T('crew')); await s.page.mouse.move(p.x, p.y); await s.page.mouse.down(); await sleep(750); await s.page.mouse.up(); await sleep(400); say('长按一张卡也会进编辑，不会打开说明', (await s.has('.aebar')) && !(await s.has('.sh-sheet'))); }
  if (process.env.SHOT) { await X(s, "NT.set('night')"); await tap(s, T('kart')); await sleep(400); await s.shot('gp_night'); await X(s, "NT.set('day')"); await s.page.setViewportSize({ width: 740, height: 360 }); await sleep(500); await s.shot('gp_land'); await s.page.setViewportSize({ width: 375, height: 667 }); await sleep(300); }
  await X(s, 'openRoom("kart")'); await s.page.waitForSelector('.lobby', { timeout: 12000 }); await sleep(500); say('编辑到一半进了房间：房间不会自己在编辑', !(await s.has('.aebar')) && !(await s.has('.aeact')));
  await X(s, 'rmPick(true)'); await X(s, 'render(true)'); await sleep(300); await X(s, "ui.cat='⭐ 精选'"); await X(s, 'render(true)'); await sleep(200); const R = await s.ev(() => [...document.querySelectorAll('#allTiles .gt:not(.hide)')].map(t => t.dataset.game)); await X(b, 'adminLoadCfg()'); await sleep(300); say('房间里和外面一样', R.join() === (await cards(b)).join(), R.join() + ' / ' + (await cards(b)).join());
  await X(s, 'aeEnter()'); await sleep(400); say('房间里编辑也看得到分数、可以打', (await txt(s, T('kart') + ' .aen')) === '10'); await tap(s, T('kart')); await s.click('[data-aen="7"]', 100); say('房间里打分存到', await until(() => ft().score.kart === 7)); if (process.env.SHOT) await s.shot('gp_room');
  const er = await done([s, b]); say('没有错误', !er.length, JSON.stringify(er).slice(0, 500)); console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('FAIL ERR', e); process.exit(1); });
