const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 30 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }); await sleep(700);
  for (const k of ['eye', 'chairs']) {
    await h.ev(k => window.__party.save(st => { st.cup = { games: [k, 'fruit'], i: 0, score: {}, done: false, fin: false, n0: Date.now() }; window.__party.x('cupBegin')(st); }), k); await sleep(1500);
    let s; const t0 = Date.now(); for (let i = 0; i < 110; i++) { s = await h.st(); if (s.cup.fin) break; if (k === 'chairs') for (const c of [h, a]) await c.ev(() => { try { window.__party.GAMES.chairs.acts.grab(); } catch {} }); await sleep(1000); }
    console.log(k, 'natural end -> fin', s.cup.fin, JSON.stringify(s.cup.last), Math.round((Date.now() - t0) / 1000) + 's'); if (k === 'eye') await a.shot('cup_nat');
    await h.ev(() => window.__party.lobby.cupEnd()); await sleep(800);
  }
  console.log('ERRORS', JSON.stringify(await done([h, a])).slice(0, 500));
})();
