const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 30 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('阿强', { room: code }); await sleep(700); await h.click('#bot', 500);
  const keys = process.env.KEYS ? process.env.KEYS.split(",") : await h.ev(() => Object.keys(window.__party.GAMES)); // KEYS=kart,kart 只重跑这几个
  console.log('games', keys.length); const bad = [];
  for (const k of keys) { await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); await h.ev(() => window.__party.lobby.start()); await sleep(1300);
    const s = await a.st(), ok = s.phase === 'play' && s.game === k, dom = await a.ev(() => document.querySelector('#app').innerText.length); if (!ok || dom < 5) bad.push(k + ':' + s.phase + ':' + dom);
    await h.ev(() => window.__party.lobby.toLobby()); await sleep(450); const s2 = await b.st(); if (s2.phase !== 'lobby') bad.push(k + ':noback'); }
  console.log('BAD', JSON.stringify(bad)); console.log('ERRORS', JSON.stringify(await done([h, a, b])).slice(0, 3000));
})();
