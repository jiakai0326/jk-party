// 📸 游戏里面的画面（HUD、菜单、结算）一次拍完：HTML=某版.html TAG=before KEYS=hook,kart node test/shot_hud.js（LAND=1 也拍横的，END=0 不拍结算）→ shots/hud_<TAG>_<游戏>_<画面>.png
const { boot, client, sleep, done } = require('./lib'), TAG = process.env.TAG || 'new', KEYS = (process.env.KEYS || 'hook,kart,hide,street,snipe,zap,snake,pool8').split(',');
(async () => {
  await boot({ lat: 20, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', ...(process.env.GPU ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : [])] });
  const h = await client('Jia Kai', { perm: ['camera'] }), code = (await h.st()).code, a = await client('小明', { room: code, perm: ['camera'] }); await sleep(500);
  for (let i = 0; i < 4; i++) { await h.ev(() => window.__party.lobby.bot()); await sleep(200); }
  const port = { width: 390, height: 760 }, land = { width: 844, height: 390 }, shot = n => h.shot('hud_' + TAG + '_' + n);
  for (const k of KEYS) { try {
    await h.page.setViewportSize(port); await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(400); await h.ev(() => window.__party.lobby.start()); await sleep(2500);
    if (k === 'hook') { await shot(k + '_pick'); await h.ev(() => window.__party.x('gouPickHero')('tie')); await a.ev(() => window.__party.x('gouPickHero')('tie')); await sleep(9000); }
    if (k === 'street') { await shot(k + '_pick'); await h.ev(() => { const b = document.querySelector('#sfGo'); if (b) b.click(); }); await sleep(5500); }
    if (k === 'zap') { await shot(k + '_reg'); await h.ev(() => window.__party.save(st => { const g = st.g; g.ids.forEach((id, i) => { g.col[id] = [100, 100 + i * 40, 90]; g.hex[id] = ['#d33', '#36c'][i % 2]; }); g.ph = 'play'; g.go = Date.now(); })); await sleep(5000); }
    await sleep(k === 'snake' ? 3500 : 6500); await shot(k + '_play');
    if (process.env.MENU) { await h.ev(() => document.querySelector('#menuBtn2').click()); await sleep(500); await shot(k + '_menu'); await h.ev(() => document.querySelector('#menuX').click()); await sleep(200); }
    if (process.env.LAND) { await h.page.setViewportSize(land); await sleep(1500); await shot(k + '_land'); }
    if (process.env.END !== '0') { await h.page.setViewportSize(port);
      await h.ev(k => window.__party.save(st => { const g = st.g, ids = g.ids || Object.keys(g.p || {}); g.rank = ids.slice(); if (k === 'street') { g.win = g.pair[0]; g.wins = { [g.pair[0]]: 2, [g.pair[1]]: 1 }; g.ph = 'over'; } else if (k === 'snake') { g.results = {}; ids.forEach((id, i) => (g.results[id] = { v: 40 - i * 5, k: 3 - (i % 3), t: 9e4 - i * 9e3 })); g.ph = 'done'; } else if (k === 'pool8') { if (g.sh) { g.sh.win = 0; g.sh.w = 0; g.sh.over = 1; } g.win = 0; g.ph = 'over'; } else { if (k === 'hook') { g.wins = {}; ids.forEach((id, i) => (g.wins[id] = Math.max(0, 3 - i))); } if (k === 'kart') { g.fin = {}; ids.forEach((id, i) => { if (i < 4) g.fin[id] = 61000 + i * 2300; }); } if (k === 'hide') { g.sc = {}; ids.forEach((id, i) => (g.sc[id] = 90 - i * 12)); } g.ph = 'over'; } }), k);
      await sleep(4500); await shot(k + '_end'); if (process.env.LAND) { await h.page.setViewportSize(land); await sleep(1000); await shot(k + '_endland'); } }
  } catch (e) { console.log('ERR', k, e.message.slice(0, 200)); }
    await h.ev(() => window.__party.lobby.toLobby()); await sleep(800); console.log('ok', k); }
  console.log('ERRORS', JSON.stringify(await done([h, a])).slice(0, 1500));
})().catch(e => { console.error(e); process.exit(1); });
