const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 40 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }); await sleep(600); await h.click('#bot', 400);
  await h.ev(() => window.__party.lobby.pickGame('brawl')); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(4500);
  const pos = c => c.ev(() => { const b = window.__party.br(); return Object.fromEntries(Object.entries(b.pos).map(([id, p]) => [id.slice(0, 4), [Math.round(p.x), Math.round(p.y), p.i || 0, p.inv || 0]])); });
  const p1 = await pos(a); await h.page.keyboard.down('ArrowRight'); await sleep(900); await h.page.keyboard.up('ArrowRight'); await sleep(300); const p2 = await pos(a);
  console.log('guest sees', JSON.stringify(p1), '->', JSON.stringify(p2)); console.log('host me x', await h.ev(() => Math.round(window.__party.br().me.x)));
  await a.shot('br_guest'); await h.shot('br_host');
  console.log('ERRORS', await done([h, a]));
})();
