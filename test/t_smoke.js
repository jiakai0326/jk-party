const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 40 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('阿强', { room: code }); await sleep(800);
  console.log('players', (await b.st()).players.map(p => p.name).join(','), 'games', await h.ev(() => Object.keys(window.__party.GAMES).length));
  await h.click('[data-game=burger]', 400); await h.click('#start', 600); await h.click('#rdyGo', 2500);
  let g = (await a.st()).g; console.log('burger', (await a.st()).phase, g.ph);
  const all = [h, a, b]; for (const c of all) c.id = await c.ev(() => window.__party.me.id);
  for (let i = 0; i < 30; i++) { g = (await h.st()).g; if (g.got >= 2) break; const want = g.ord.items[g.done], own = all.find(c => g.have[c.id].includes(want)); await own.page.dispatchEvent(`[data-bg="${want}"]`, 'pointerdown'); await sleep(250); }
  console.log('burger got', g.got); await a.shot('s_burger');
  console.log('ERRORS', await done(all));
})();
