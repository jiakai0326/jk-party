// 开始前准备 + 选队 + 菜单不重画游戏（2026-12-16）
const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 40 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('阿强', { room: code }), c = await client('阿花', { room: code }); await sleep(1200);
  const all = [h, a, b, c]; for (const x of all) x.id = await x.ev(() => window.__party.me.id);
  // 拔河：选队
  await h.click('[data-game=tug]', 500); await h.click('#start', 900);
  console.log('team picker shown', await a.has('[data-pt="0"]'), await a.has('[data-pt="1"]'));
  await h.click('[data-pt="1"]', 300); await a.click('[data-pt="1"]', 300); await b.click('[data-pt="0"]', 500); // c 不选
  console.log('my team highlighted', await a.has('.rdy-t.t1.on'));
  for (const x of [a, b, c]) await x.click('#rdyOk', 300); await sleep(1800);
  let s = await h.st(), g = s.g; const team = id => g.ids.indexOf(id) % 2;
  console.log('auto start', s.phase === 'play' && s.game === 'tug', 'picked blue together', team(h.id) === 1 && team(a.id) === 1, 'b red', team(b.id) === 0, 'c filled red', team(c.id) === 0);
  await h.ev(() => window.__party.lobby.toLobby()); await sleep(900);
  // 不平均：三个人选红 → 一个被搬去蓝
  await h.click('#start', 900); await c.click('[data-pt="0"]', 300); await h.click('[data-pt="0"]', 300); await a.click('[data-pt="0"]', 600); await h.click('#rdyGo', 1800);
  g = (await h.st()).g; const n0 = g.ids.filter(id => g.ids.indexOf(id) % 2 === 0).length; console.log('balanced 2v2', n0 === 2 && g.ids.length === 4, 'first pickers kept red (b, c)', g.ids.indexOf(b.id) % 2 === 0 && g.ids.indexOf(c.id) % 2 === 0);
  await h.ev(() => window.__party.lobby.toLobby()); await sleep(900);
  // 房主取消
  await h.click('[data-game=wyr]', 500); await h.click('#start', 800); await h.click('#rdyX', 800); console.log('cancel ready', !(await a.st()).rdy && !(await a.has('#rdyBg')));
  // 菜单：游戏画面不重来、一下就关、网路更新时不会重新滑上来
  await h.click('#start', 600); await h.click('#rdyGo', 1500);
  await a.ev(() => { const n = document.querySelector('#app .stage, #app .page'); n.dataset.mark = 'keep'; });
  await a.click('#menuBtn2', 400); const opened = await a.has('#ov #menuBox');
  await h.ev(() => window.__party.save(st => { st.night = { ...(st.night || {}), x: 1 }; })); await sleep(700); // 别人改了东西 → 菜单内容变
  const still = await a.ev(() => document.querySelector('#menuBox').classList.contains('still'));
  await a.click('#menuX', 400); const closed = !(await a.has('#menuBox'));
  const kept = await a.ev(() => !!document.querySelector('[data-mark="keep"]'));
  console.log('menu opens', opened, 'no slide replay on update', still, 'closes in one tap', closed, 'game not rebuilt', kept);
  // 一个真人：直接开始，不用准备
  await h.ev(() => window.__party.lobby.toLobby()); await sleep(600);
  const solo = await client('一个人'); await sleep(600); await solo.click('[data-game=hoop]', 500); await solo.click('#start', 1500);
  console.log('solo starts right away', (await solo.st()).phase === 'play');
  console.log('ERRORS', JSON.stringify(await done([...all, solo])));
})();
