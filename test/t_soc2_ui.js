// 👥 记录页很多笔（一段一段接上去，不可以少、不可以重复）＋ 排行没网的样子。名字全部是假的
// node test/t_soc2_ui.js（只在 GitHub 跑）
const { boot, say, sleep } = require('./lib_sport');
(async () => {
  const T = await boot({ more: true }), { db } = T, A = await T.open('小安'); await A.rec('an@test.local'); const B = await T.open('小白'); await B.rec('bai@test.local');
  for (let d = 0; d < 30; d++) for (let i = 0; i < 5; i++) T.add(A.uid, ['push', 'squat', 'swim'][i % 3], i % 3 === 2 ? 100 : 10 + i, 300, d); // 150 笔
  const n = () => A.ev(() => document.querySelectorAll('#spRw .sp-r').length), days = () => A.ev(() => [...document.querySelectorAll('#spRw .sp-d')].map(e => e.textContent)), all = async w => { for (let i = 0; i < 40 && (await n()) < w; i++) await sleep(100); return n(); };
  await A.click('[data-nav=me]'); await A.click('[data-nav=chal]', 1200); say('先看到 6 笔，写着看全部 150 笔', (await n()) === 6 && /看全部 150 笔/.test(await A.txt()), await n());
  await A.click('#spAll', 100); say('按了：150 笔都在，没有多', (await all(150)) === 150 && (await sleep(400), await n()) === 150, await n()); say('　按钮不见了', !(await A.has('#spAll'))); { const D = await days(); say('　每一天的标题只有一个，30 天', D.length === 30 && new Set(D).size === 30, D.length); } await A.fit('150 笔');
  say('　次序对：新的在上面', await A.ev(() => document.querySelector('#spRw .sp-d').textContent === '今天'));
  await A.ev(() => (document.querySelectorAll('#spRw .sp-r')[100].dataset.keep = 1)); await A.click('[data-spn="30"]'); await A.click('[data-spc=push]'); say('换 30 天、换俯卧撑：曲线换了、亮的按钮对', /30 天一共/.test(await A.ev(() => document.querySelector('#spCv').textContent)) && (await A.ev(() => [...document.querySelectorAll('.sp-cv button.on')].map(e => e.textContent + e.getAttribute('aria-pressed')).join())) === '30 天true,俯卧撑true', await A.ev(() => [...document.querySelectorAll('.sp-cv button.on')].map(e => e.textContent).join())); say('　下面的记录没有重画', await A.ev(() => !!document.querySelector('[data-keep]')) && (await n()) === 150);
  { const id = await A.ev(() => document.querySelectorAll('[data-spd]')[120].dataset.spd), y = await A.ev(() => { const e = document.querySelectorAll('[data-spd]')[120]; e.scrollIntoView({ block: 'center' }); return e.getBoundingClientRect().top; }); await A.click(`[data-spd="${id}"]`, 400); await A.click('#chSy', 900); say('后面接上去的那几笔也删得到', !db.logs.has(id) && (await n()) === 149, await n()); const y2 = await A.ev(() => document.querySelectorAll('[data-spd]')[120].getBoundingClientRect().top); say('　删了以后还停在原来的地方', Math.abs(y2 - y) < 90, [y, y2]); }
  await A.click('[data-nav=me]'); await A.click('[data-nav=chal]', 300); say('去别页再回来：149 笔还是全部', (await all(149)) === 149, await n());
  // 排行没网
  await A.ev(() => { const x = window.__party.x; x('ui').sgame = ''; x('(f => { sb.rpc = f; })')(() => Promise.resolve({ data: null, error: { message: 'TypeError: Failed to fetch' } })); x('statsPage')(); }); await sleep(600); say('朋友排行没网：讲网络不通、有再试和返回', /网络不通/.test(await A.txt()) && (await A.has('#bdRe')) && (await A.has('#bk')), (await A.txt()).slice(0, 200)); await A.fit('朋友排行没网'); await A.shot('bd_net');
  await A.ev(() => window.__party.x('boardPage')()); await sleep(600); say('最高纪录没网：一样', /网络不通/.test(await A.txt()) && !/第一个就是你/.test(await A.txt()) && (await A.has('#bdRe')), (await A.txt()).slice(0, 200)); await A.click('#bk'); say('返回：回到首页', await A.has('[data-nav=me]'));
  await T.done();
})().catch(e => { console.error('FAIL t_soc2_ui', String(e.stack || e).slice(0, 700)); process.exit(1); });
