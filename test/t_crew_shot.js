// 🍳 手忙脚乱：真的网页拍图 shots/crew_*.png。先只看现在的样子（第 1、3、6 关，过关，失败，直的横的）
const { boot, client, sleep, done } = require('./lib'), fs = require('fs'), path = require('path'), D = path.join(__dirname, '..', 'shots');
(async () => {
  fs.mkdirSync(D, { recursive: true }); await boot({ lat: 30 }); const h = await client('阿明'), shot = n => h.page.screenshot({ path: path.join(D, 'crew_' + n + '.png') });
  for (let i = 0; i < 3; i++) await h.click('#bot', 250); await h.ev(() => window.__party.lobby.pickGame('crew')); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(2500); await shot('a_s1');
  for (const s of [3, 6]) { await h.ev(s => window.__party.save(st => { st.g.stage = s - 1; st.g.ph = 'clear'; st.g.lives = 5; }), s); await sleep(400); if (s === 3) await shot('b_clear'); await h.ev(() => window.__party.x('GAMES').crew.acts.nextStage()); await sleep(1500); await shot('c_s' + s); await h.page.setViewportSize({ width: 844, height: 390 }); await sleep(700); await shot('c_s' + s + '_land'); await h.page.setViewportSize({ width: 390, height: 760 }); await sleep(300); }
  await h.ev(() => window.__party.save(st => { st.g.ph = 'over'; st.g.why = 'life'; st.g.lives = 0; })); await sleep(1500); await shot('d_over'); console.log('ALL OK', JSON.stringify(await done([h]))); process.exit(0);
})();
