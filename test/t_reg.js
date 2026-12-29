// 回归：大厅、比分模式、超级管理、二选一排队出题、手忙脚乱、存档冲突
const { boot, client, sleep, done } = require('./lib');
const answer = (cl, text) => { cl.page.removeAllListeners('dialog'); cl.page.on('dialog', d => d.accept(d.type() === 'prompt' ? text : undefined)); };
(async () => {
  await boot({ lat: 60 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const s = await client('shuaideman', { room: code, acct: true }), b = await client('小明', { room: code }); await sleep(1200);
  console.log('admin by acct', await s.has('#lSuper'), 'other', await b.has('#lSuper'));
  await s.click('#lSuper', 1200); const sid = await s.ev(() => window.__party.me.id); console.log('super host', (await h.st()).hostId === sid);
  // 同时存：三个人同时改，全部要进去
  await Promise.all([h, s, b].map((c, i) => c.ev(i => window.__party.save(st => { st.tst = (st.tst || 0) + 1; st['t' + i] = 1; }), i))); await sleep(1500);
  const st = await b.st(); console.log('concurrent saves', st.tst, st.t0, st.t1, st.t2, 'same on all', JSON.stringify(await h.st()) === JSON.stringify(st));
  await s.click('[data-game=wyr]', 500); await s.click('#start', 900);
  console.log('ready sheet on guests', await h.has('#rdyOk'), await b.has('#rdyOk'), 'not started yet', (await b.st()).phase === 'lobby');
  await h.click('#rdyOk', 500); console.log('still waiting for one', (await b.st()).phase === 'lobby'); await b.click('#rdyOk', 1600); console.log('all ready -> auto start', (await b.st()).phase === 'play', 'rdy cleared', !(await b.st()).rdy);
  answer(s, '吃榴莲 / 吃臭豆腐'); await s.click('#wyMine', 1200); let g = (await b.st()).g; console.log('wyr queued', !!g.nq, 'cur unchanged', g.cq == null);
  for (const c of [h, s, b]) await c.ev(() => window.__party.GAMES.wyr.acts.vote('a')); for (let i = 0; i < 24 && !(await s.has('#wyNext')); i++) await sleep(500); /* 大家要先一个一个走过去（约 5 秒） */ await s.click('#wyNext', 1200); g = (await b.st()).g; console.log('wyr next is mine', JSON.stringify(g.cq), g.round);
  await s.ev(() => window.__party.lobby.toLobby()); await sleep(800);
  // 手忙脚乱：延迟 —— 客人按下去到自己画面变，要多久
  await s.click('[data-game=burger]', 500); await s.click('#start', 600); await s.click('#rdyGo', 3000); g = (await s.st()).g;
  const all = [h, s, b]; for (const c of all) c.id = await c.ev(() => window.__party.me.id);
  const lat = []; for (let i = 0; i < 8; i++) { g = (await s.st()).g; if (g.ph !== 'run') break; const want = g.ord.items[g.done], own = all.find(c => g.have[c.id].includes(want)), k0 = g.last ? g.last.k : 0; const t0 = Date.now(); await own.page.dispatchEvent(`[data-bg="${want}"]`, 'pointerdown');
    const other = all.find(c => c !== own && c !== s) || h; for (let j = 0; j < 100; j++) { const l = (await other.st()).g.last; if (l && l.k > k0) break; await sleep(10); } lat.push(Date.now() - t0); await sleep(150); }
  console.log('tap -> other phone sees it (ms, server latency 60 each way):', lat.join(','));
  console.log('ERRORS', JSON.stringify(await done(all)));
})();
