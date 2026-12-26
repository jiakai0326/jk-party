// 看画面 + 量每格画多久：node test/x_look5.js <游戏> [几个人] [标签]
const { boot, client, sleep, done } = require('./lib');
(async () => {
  const k = process.argv[2], n = +process.argv[3] || 4, tag = process.argv[4] || 'new'; await boot({});
  const h = await client('Jia Kai', { init: () => { const o = window.requestAnimationFrame; window.__l5 = { n: 0, ms: 0, mx: 0 }; window.requestAnimationFrame = f => o(t => { const a = performance.now(); f(t); const d = performance.now() - a; const s = window.__l5; s.n++; s.ms += d; if (d > s.mx) s.mx = d; }); } });
  await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(300); for (let i = 1; i < n; i++) { await h.ev(() => window.__party.lobby.bot()); await sleep(120); }
  await h.ev(() => window.__party.lobby.start()); await sleep(900); for (let i = 0; i < 3; i++) if (await h.has('#rdyOk')) await h.click('#rdyOk', 700);
  await h.page.setViewportSize({ width: 375, height: 667 }); await sleep(5500); await h.ev(() => { window.__l5.n = 0; window.__l5.ms = 0; window.__l5.mx = 0; });
  await h.page.keyboard.down('ArrowRight'); await sleep(1500); await h.page.keyboard.up('ArrowRight'); await h.shot('l5_' + k + '_p_' + tag); await sleep(2500);
  const r = await h.ev(() => window.__l5); console.log('FRAME', k, tag, 'avg ms', (r.ms / r.n).toFixed(3), 'max', r.mx.toFixed(1), 'n', r.n);
  await h.page.setViewportSize({ width: 760, height: 375 }); await sleep(1500); await h.shot('l5_' + k + '_l_' + tag);
  console.log('ERRORS', JSON.stringify(await done([h])));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
