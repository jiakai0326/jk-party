const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 30 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('阿强', { room: code }); await sleep(700); await h.click('#bot', 500);
  let keys = process.env.KEYS ? process.env.KEYS.split(",") : await h.ev(() => Object.keys(window.__party.GAMES)); // KEYS=kart,kart 只重跑这几个
  if (process.env.KEYPART && !process.env.KEYS) { const [k, n] = process.env.KEYPART.split('/').map(Number), per = Math.ceil(keys.length / n); keys = keys.slice((k - 1) * per, k * per); } // KEYPART=2/5：全部游戏分 5 份的第 2 份（test/run_all.js 的 t_all@2）
  console.log('games', keys.length); const bad = [];
  for (const k of keys) { await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); await h.ev(() => window.__party.lobby.start()); await sleep(1300);
    const s = await a.st(), ok = s.phase === 'play' && s.game === k, dom = await a.ev(() => document.querySelector('#app').innerText.length); if (!ok || dom < 5) bad.push(k + ':' + s.phase + ':' + dom);
    await h.ev(() => window.__party.lobby.toLobby()); const t0 = Date.now(); let s2; do { await sleep(150); s2 = await b.st(); } while (s2.phase !== 'lobby' && Date.now() - t0 < 6000); await sleep(300); /* 没有显卡的机器，3D 游戏收起来可以超过半秒：等到回来，最多 6 秒 */ const w = Date.now() - t0; if (w > 1500) console.log('slow back', k, w); if (s2.phase !== 'lobby') bad.push(k + ':noback'); }
  console.log('BAD', JSON.stringify(bad)); console.log('ERRORS', JSON.stringify(await done([h, a, b])).slice(0, 3000));
})();
