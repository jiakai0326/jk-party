const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 30 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('阿强', { room: code }); await sleep(700);
  const all = [h, a, b]; for (const c of all) c.id = await c.ev(() => window.__party.me.id);
  await h.click('#cupOpen', 300); await h.shot('cup_sheet'); await h.click('[data-cupn="7"]', 200); await h.click('#cupGo', 2000);
  let s = await a.st(); console.log('cup games', s.cup.games.join(','), 'phase', s.phase, s.game); await a.shot('cup_g1');
  for (let r = 0; r < 7; r++) { s = await h.st(); if (s.cup.done) break; const k = s.game;
    // 作弊：直接叫这场结束并排名（真的游戏各自会叫 award）
    await h.ev(([x, y, z]) => window.__party.save(st => { window.__party.x('award')(st, r_order(st)); function r_order(st) { return [x, y, z].sort(() => Math.random() - 0.5); } }), [h.id, a.id, b.id]); await sleep(700);
    s = await b.st(); console.log('round', r + 1, k, 'fin', s.cup.fin, JSON.stringify(s.cup.last), 'guest sees overlay', await b.has('.cup-over'), 'host btn', await h.has('#cupNext')); if (r === 1) { await b.shot('cup_over_g'); await h.shot('cup_over_h'); }
    await h.click('#cupNext', 1500); }
  s = await a.st(); console.log('done', s.cup.done, 'phase', s.phase, JSON.stringify(s.cup.score), 'sum', Object.values(s.cup.score).reduce((x, y) => x + y, 0)); await a.shot('cup_final');
  await h.click('#cupClose', 800); console.log('closed', (await a.st()).cup == null, 'lobby ok', await a.has('.lobby'));
  // 中途回大厅 → 大厅有「继续下一场」
  await h.click('#cupOpen', 300); await h.click('#cupGo', 1800); await h.ev(() => window.__party.lobby.toLobby()); await sleep(800); console.log('lobby bar', await h.has('.cupbar #cupNext')); await h.shot('cup_lobby'); await h.click('.cupbar #cupNext', 1500); s = await h.st(); console.log('continued', s.phase, s.cup.i);
  console.log('ERRORS', JSON.stringify(await done(all)).slice(0, 800));
})();
