// ✅ 超级管理那一页（src/adminpage.js）：「我」一按就到、打勾别人看得到、0 到 10 分、0 分收起来可以还原、改精选不会弄丢分数、连按 10 个都存到、存不到讲清楚、不是管理的人看不到
// node test/t_on.js admin：照上线的开关（要登入），管理的手机是以前打对过超级密码的
// SHOT=1：375x667 白天和晚上的截图放 shots/adm_*.png
const { boot, client, sleep, done } = require('./lib');
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, ok ? '' : x); };
(async () => {
  const srv = await boot({ lat: 30 }), cfg = () => Object.fromEntries(srv.db.party_config.map(r => [r.k, r.v])), score = () => (cfg().featured || {}).score || {}, hid = () => (cfg().hidden || {}).list || [];
  const put = (k, v) => { srv.db.party_config = srv.db.party_config.filter(r => r.k !== k); srv.db.party_config.push({ k, v }); };
  const until = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(80); } return false; };
  const X = (c, s) => c.ev(s => { const r = window.__party.x(s); return r && r.then ? r.then(() => 1) : typeof r === 'object' ? JSON.parse(JSON.stringify(r)) : r; }, s);
  const home = async (c, tab = 'me') => { await c.page.goto(c.page.url().split('?')[0]); await c.page.waitForSelector('[data-nav=me]'); await sleep(500); await X(c, 'newsClose()'); if (tab) await c.click(`[data-nav=${tab}]`, 500); };
  const row = k => `.as-r[data-k="${k}"]`, see = c => c.ev(() => [...document.querySelectorAll('.as-r')].map(r => r.dataset.k)), saved = c => until(() => c.ev(() => document.querySelector('#asSt').textContent === '都存好了'));
  const rate = async (c, k, n, w = 60) => { await c.click(`${row(k)} .as-s`, w); await c.click(`${row(k)} [data-n="${n}"]`, w); }, txt = (c, s) => c.ev(s => { const e = document.querySelector(s); return e ? e.textContent : null; }, s);

  const s = await client('shuaideman', global.AUTH_ON ? { init: () => { try { localStorage.setItem('jkp_pw', 'test123'); } catch {} } } : { acct: true }), b = await client('小明'); for (const c of [s, b]) await c.page.setViewportSize({ width: 375, height: 667 });
  await X(s, "NT.set('day')"); await X(b, "NT.set('day')");
  // ── 不是管理的人 ──
  await home(b); say('不是管理：上面没有入口，最下面写「超级管理」', !(await b.has('#asGo')) && /^超级管理/.test(await txt(b, '#shPw')) && !(await b.has('#asPg')));
  await X(b, 'asOpen()'); await sleep(200); say('不是管理：硬开也开不到', !(await b.has('#asPg')));
  let pw = 'nope'; b.page.removeAllListeners('dialog'); b.page.on('dialog', d => d.accept(pw));
  await b.click('#shPw', 700); say('密码不对：不会开', !(await b.has('#asPg')) && !(await b.has('#asGo')));

  // ── 「我」一按就到 ──
  await home(s); await until(() => s.has('#asGo'));
  const g = await s.ev(() => { const r = document.querySelector('#asGo').getBoundingClientRect(), n = document.querySelector('.gl-nav').getBoundingClientRect(); return { top: r.top, bot: r.bottom, h: r.height, nav: n.top, y: scrollY, last: document.querySelector('#asLast').hidden }; });
  say('入口不用滑就看得到，下面那一行收起来', g.y === 0 && g.h >= 44 && g.bot <= g.nav && g.last, JSON.stringify(g));
  if (process.env.SHOT) await s.shot('adm_me_day');
  await s.click('#asGo', 700); const N = await s.ev(() => Object.keys(window.__party.GAMES).length), K = await see(s);
  say(`按一下就到，${N} 个游戏都在`, K.length === N && /打勾 = 大家看得到。分数只有我和 Claude 用来决定先修哪个。/.test(await txt(s, '#asPg')), K.length);
  say('全部打勾，都没打分', (await s.ev(() => document.querySelectorAll('.as-c[aria-checked=true]').length)) === N && (await txt(s, '[data-f=none]')) === `没打分 ${N}`);
  if (process.env.SHOT) { await sleep(900); await s.shot('adm_list_day'); }

  // ── 打勾：别人那边 ──
  const [A, B, C, D] = [K[3], K[5], K[40], K[60]];
  await s.click(`${row(A)} .as-c`, 50); say('打勾拿掉：存进去', (await until(() => hid().includes(A))) && (await saved(s)), JSON.stringify(cfg()));
  await X(b, 'adminLoadCfg()'); await sleep(300); await b.click('[data-nav=games]', 300); say('别人那边没有这个游戏了', !(await X(b, 'shKeys()')).includes(A) && !(await b.has(`[data-shg="${A}"]`)));
  await s.click(`${row(A)} .as-c`, 50); await until(() => !hid().includes(A)); await saved(s); await X(b, 'adminLoadCfg()'); await sleep(300); say('打勾回来：别人又看得到', (await X(b, 'shKeys()')).includes(A));

  // ── 打分 ──
  await s.ev(q => document.querySelector(q).scrollIntoView({ block: 'center' }), row(C)); await sleep(200);
  const top = () => s.ev(q => [document.querySelector('.as-b').scrollTop, document.querySelector(q).getBoundingClientRect().top], row(C)), t0 = await top();
  await s.click(`${row(C)} .as-s`, 150); const pad = await s.ev(q => [...document.querySelectorAll(q + ' [data-n]')].map(b => { const r = b.getBoundingClientRect(); return [b.textContent, r.width, r.height, r.left, r.right]; }), row(C));
  say('0 到 10 都有，每个 44px 以上，不会超出画面', pad.length === 12 && pad.slice(0, 11).map(p => p[0]).join() === '0,1,2,3,4,5,6,7,8,9,10' && pad.every(p => p[1] >= 44 && p[2] >= 44 && p[3] >= 0 && p[4] <= 375), JSON.stringify(pad));
  if (process.env.SHOT) await s.shot('adm_pad_day');
  await s.click(`${row(C)} [data-n="9"]`, 150); const t1 = await top();
  say('点了自动收起、写 9、没有跳', !(await s.has('.as-p')) && (await txt(s, row(C) + ' .as-s')) === '9' && Math.abs(t0[0] - t1[0]) < 2 && Math.abs(t0[1] - t1[1]) < 2, JSON.stringify([t0, t1]));
  say('分数存进去', (await until(() => score()[C] === 9)) && (await saved(s)), JSON.stringify(cfg()));
  const hit = async k => s.ev(q => document.querySelector(q + ' .as-s').getBoundingClientRect().top, row(k)); await s.click(`${row(K[38])} .as-s`, 150); await s.ev(q => document.querySelector(q).scrollIntoView({ block: 'center' }), row(K[41])); const h0 = await hit(K[41]); await s.click(`${row(K[41])} .as-s`, 100); say('上面那行收起来，手指按的那行不会跑掉', Math.abs((await hit(K[41])) - h0) < 2); await s.click(`${row(K[41])} .as-s`, 100);
  await rate(s, B, 0); say('0 分：收起来，写清楚，有还原', (await until(() => score()[B] === 0 && hid().includes(B))) && /0 = 不要了，已经收起来/.test(await txt(s, row(B))) && (await s.has(row(B) + ' [data-bk]')) && (await s.ev(q => document.querySelector(q).getAttribute('aria-checked'), row(B) + ' .as-c')) === 'false'); await saved(s);
  await home(s); await s.click('#asGo', 700); say('重开还在', (await txt(s, row(C) + ' .as-s')) === '9' && (await txt(s, row(B) + ' .as-s')) === '0' && (await s.has(row(B) + ' [data-bk]')));
  await s.click('[data-f=hid]', 200); say('筛选「收起来的」', (await see(s)).join() === B); await s.click('[data-f=none]', 200); say('筛选「没打分」', (await see(s)).length === N - 2); await s.click('[data-f=all]', 200);
  await s.click('#asBy', 200); { const L = await see(s); say('照分数排：9 分最前，0 分最后', L[0] === C && L[N - 1] === B, L[0] + ' ' + L[N - 1]); } await s.click('#asBy', 200); say('换回现在的顺序', (await see(s)).join() === K.join());
  await s.page.fill('#asQ', await X(s, `GAMES['${D}'].name`)); await sleep(350); say('找得到', (await see(s)).includes(D) && (await see(s)).length < 10); await s.page.fill('#asQ', ''); await sleep(350);
  await s.click(`${row(B)} [data-bk]`, 50); say('还原：打勾回来、变没打分', (await until(() => !hid().includes(B) && !(B in score()))) && (await txt(s, row(B) + ' .as-s')) === '打分'); await saved(s);

  // ── 连按 10 个 ──
  let sets = 0; s.page.on('request', r => { if (/\/rpc$/.test(r.url()) && /party_admin_set/.test(r.postData() || '')) sets++; });
  const ten = K.slice(10, 20); await s.ev(L => { for (const [i, k] of L.entries()) { const q = document.querySelector(`.as-r[data-k="${k}"]`); q.querySelector('.as-s').click(); q.querySelector(`[data-n="${(i % 10) + 1}"]`).click(); } }, ten);
  say('连按 10 个：全部存到', (await until(() => ten.every((k, i) => score()[k] === (i % 10) + 1))) && (await saved(s)) && score()[C] === 9, JSON.stringify(score())); say('合成少数几次存', sets <= 3, sets);
  sets = 0; for (let i = 0; i < 6; i++) { await s.click(`${row(ten[i])} .as-c`, 130); } await rate(s, ten[0], 8); await saved(s); say('一边存一边按：最后一次也存到', ten.slice(0, 6).every(k => hid().includes(k)) && score()[ten[0]] === 8 && !(await X(s, 'Object.keys(asEd).length')), JSON.stringify(cfg()));
  put('hidden', { list: [...hid(), D] }); await s.click(`${row(ten[0])} .as-c`, 50); await until(() => !hid().includes(ten[0])); await saved(s); say('别的手机刚改的不会被盖掉', hid().includes(D) && !hid().includes(ten[0]) && (await s.ev(q => document.querySelector(q).getAttribute('aria-checked'), row(D) + ' .as-c')) === 'false');

  // ── 存不到 ──
  const cut = r => (/party_admin_set/.test(r.request().postData() || '') ? r.abort() : r.continue()); await s.page.route('**/rpc', cut);
  await rate(s, A, 6); say('存不到：那一行讲清楚，分数还留着', (await until(() => s.has(row(A) + ' .as-n.bad'))) && (await txt(s, row(A) + ' .as-s')) === '6' && /没存到/.test(await txt(s, '#asSt')) && !(A in score()));
  if (process.env.SHOT) await s.shot('adm_bad_day');
  await s.page.unroute('**/rpc', cut); await s.click(`${row(A)} [data-rt]`, 100); say('再按就存到', (await until(() => score()[A] === 6)) && (await saved(s)) && !(await s.has('.as-n.bad')));
  await s.page.route('**/rpc', cut); await rate(s, A, 7); await until(() => s.has(row(A) + ' .as-n.bad')); await s.page.unroute('**/rpc', cut); await home(s, ''); say('没存到就关掉：下次打开自己接着存', await until(() => score()[A] === 7), score()[A]);

  // ── 坏的值当没有 ──
  const keep = cfg().featured; put('featured', { list: null, score: { [A]: 'x', [B]: 99, [C]: 3.5, [D]: 5, [K[7]]: -1 } }); await X(s, 'adminLoadCfg()'); await sleep(200); say('坏的分数当没有', JSON.stringify(await X(s, 'admin.score')) === JSON.stringify({ [D]: 5 })); put('featured', { list: null, score: [1, 2] }); await X(s, 'adminLoadCfg()'); await sleep(200); say('整格坏掉也不会错', JSON.stringify(await X(s, 'admin.score')) === '{}'); put('featured', keep); put('hidden', { list: [] }); await X(s, 'adminLoadCfg()'); await sleep(200);

  // ── 房间里 ──
  await s.click('[data-nav=new]', 300); await s.click('#host', 900); const code = (await s.st()).code; await b.page.goto(b.page.url().split('?')[0] + '?room=' + code); await b.page.waitForSelector('#join'); await b.click('#join', 1500);
  await X(b, "ui.menu=true"); await X(b, "render('ov')"); const cn = (await s.st()).cfgN || 0;
  await X(s, 'ui.menu=true'); await X(s, "render('ov')"); await sleep(200); say('房间菜单有这一行，原本的也在', (await s.has('#mScore')) && (await s.has('#mAdmin')) && !(await b.has('#mScore'))); await s.click('#mScore', 500); say('房间里也开得到', (await s.has('#asPg')) && !(await s.has('#menuBox')));
  await rate(s, B, 4); await saved(s); say('打分不会动到房间', ((await s.st()).cfgN || 0) === cn && (await b.has('#menuBox')));
  await s.ev(() => (document.querySelector('.as-b').scrollTop = 1500)); await X(s, 'save(st => { st.pub = !st.pub; })'); await sleep(500); say('房间有变：这一页不会关、不会跳回上面', (await s.has('#asPg')) && (await s.ev(() => document.querySelector('.as-b').scrollTop)) > 1400);
  await s.click(`${row(A)} .as-c`, 50); await until(() => hid().includes(A)); await saved(s); await sleep(400); say('收起来：房间里的人开着的菜单不会关', (await b.has('#menuBox')) && (await b.st()).phase === 'lobby'); await X(b, 'ui.menu=false'); await X(b, 'rmPick(true)'); say('他们一开「换游戏」就没有这个了', await until(async () => !(await b.has(`#allTiles [data-game="${A}"]`)), 4000));
  await s.click('#asX', 400); say('回去还在房间', !(await s.has('#asPg')) && (await s.has('.lobby')) && (await s.st()).players.length === 2);
  await X(s, `aeStar('${B}')`); await until(() => (cfg().featured.order || []).length); await sleep(300); say('改精选不会弄丢分数', score()[B] === 4 && score()[C] === 9 && Array.isArray(cfg().featured.list), JSON.stringify(score())); await X(s, 'aeReset()'); await until(() => !cfg().featured.order); say('恢复默认排版，分数还在', score()[C] === 9);
  await X(s, 'asOpen()'); await X(s, 'asWatch(true)'); say('开始玩：这一页自己收起来', !(await s.has('#asPg')));

  // ── 密码对了直接进 ──
  await home(b); pw = 'test123'; await b.click('#shPw', 1200); say('密码对了：直接进这一页', (await b.has('#asPg')) && (await see(b)).length === N); await b.click('#asX', 300); say('回来后入口在上面', (await b.has('#asGo')) && (await b.ev(() => document.querySelector('#asLast').hidden)));
  if (process.env.SHOT) { await home(s); await X(s, "NT.set('night')"); await sleep(400); await s.shot('adm_me_night'); await s.click('#asGo', 700); await rate(s, K[1], 0); await rate(s, K[0], 10); await saved(s); await s.click(`${row(K[2])} .as-s`, 900); await s.shot('adm_list_night'); await X(s, "NT.set('day')"); await sleep(300); await s.shot('adm_mix_day'); await s.page.setViewportSize({ width: 667, height: 375 }); await sleep(300); await s.shot('adm_land_day'); }
  const e = await done([s, b]); console.log('ERRORS', e); console.log(fails || e.length ? 'BAD ' + fails : 'ALL OK'); process.exit(fails || e.length ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
