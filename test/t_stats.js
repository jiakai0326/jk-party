// 每个人的数据表（2026-12-16）：一局结束各自记自己的名次，同一局只算一次，数据表页看得到
const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 30 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('阿强', { room: code }); await sleep(900);
  const all = [h, a, b]; for (const c of all) c.id = await c.ev(() => window.__party.me.id);
  await h.click('#bot', 500);
  // 第一局：个人赛排名 小明 > Jia Kai > 阿强
  await h.ev(() => { window.__party.lobby.pickGame('tug'); }); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(1200);
  await h.ev(ids => { const P = window.__party; P.save(st => { P.x('award')(st, ids); }); }, [a.id, h.id, b.id]); await sleep(1500);
  // 第二局：红队赢（Jia Kai + 阿强）
  await h.ev(() => window.__party.lobby.toLobby()); await sleep(600); await h.ev(() => window.__party.lobby.start()); await sleep(1200);
  await h.ev(ids => { const P = window.__party; P.save(st => { P.x('awardTeam')(st, ids); }); }, [h.id, b.id]); await sleep(1500);
  // 再画几次（网路更新）不会重复记
  for (const c of all) await c.ev(() => { window.__party.save(st => { st.zz = (st.zz || 0) + 1; }); }); await sleep(1200);
  await a.click('#menuBtn2', 400); await a.click('#mStats', 1500);
  const rows = await a.ev(() => [...document.querySelectorAll('.st-p summary')].map(s => [...s.children].map(x => x.innerText.trim())));
  console.log('rows', JSON.stringify(rows));
  const by = n => rows.find(r => r[1].startsWith(n)) || [];
  console.log('jia kai 2 plays 1 win', by('Jia Kai')[2] === '2' && by('Jia Kai')[3] === '1', '小明 2 plays 1 win', by('小明')[2] === '2' && by('小明')[3] === '1', '阿强 2 plays 1 win', by('阿强')[2] === '2' && by('阿强')[3] === '1');
  console.log('no bots', !rows.some(r => /电脑/.test(r[1])), 'me marked', await a.has('.st-p.me'), 'first is top points', rows[0] && rows[0][1].startsWith('Jia Kai'));
  await a.click('.st-p summary', 400); console.log('per game shown', await a.ev(() => document.querySelectorAll('.st-p[open] .st-g').length) >= 1);
  await a.click('[data-sg="tug"]', 1000); console.log('filter by game', await a.has('.tab.on[data-sg="tug"]'));
  await a.click('#bk', 1200); console.log('back to room', (await a.st()).code === code && await a.has('#menuBtn2'));
  await a.page.screenshot({ path: require('path').join(__dirname, '..', 'shots', 'stats_back.png') });
  await a.click('#menuBtn2', 400); await a.click('#mStats', 1500); await a.page.screenshot({ path: require('path').join(__dirname, '..', 'shots', 'stats.png') });
  console.log('ERRORS', JSON.stringify(await done(all)));
})();
