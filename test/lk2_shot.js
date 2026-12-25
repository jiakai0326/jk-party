// 📸 look_2 的四个游戏：拍直的 + 横的，顺便量每格（rAF 回呼）花多久。KEYS=a,b TAG=new HTML=index.html（旧的）
const { boot, client, sleep, done } = require('./lib');
const init = () => { const o = window.requestAnimationFrame.bind(window); window.__fr = { n: 0, ms: 0, mx: 0 }; window.requestAnimationFrame = cb => o(t => { const a = performance.now(); cb(t); const d = performance.now() - a; const F = window.__fr; F.n++; F.ms += d; if (d > F.mx) F.mx = d; }); };
(async () => {
  await boot({}); const tag = process.env.TAG || 'new', keys = (process.env.KEYS || 'fruit,catch,dino,flap').split(',');
  const h = await client('Jia Kai', { init }); await h.page.setViewportSize({ width: 375, height: 667 });
  for (const k of keys) { try {
    await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); await h.ev(() => window.__party.lobby.start()); await sleep(800);
    for (let i = 0; i < 3; i++) if (await h.has('#rdyOk')) await h.click('#rdyOk', 500);
    await sleep(3300); await h.ev(() => { window.__fr.n = 0; window.__fr.ms = 0; window.__fr.mx = 0; });
    const m = h.page.mouse;
    if (k === 'fruit') { for (let i = 0; i < 5; i++) { await m.move(60, 420 - i * 40); await m.down(); await m.move(190, 330, { steps: 4 }); await m.move(320, 250 + i * 30, { steps: 4 }); if (i === 3) await h.shot(`lk2_${tag}_${k}_p`); await m.up(); await sleep(280); } }
    else if (k === 'catch') { await m.move(180, 500); await m.down(); for (let i = 0; i < 14; i++) { await m.move(80 + (i * 67) % 230, 500, { steps: 3 }); await sleep(170); if (i === 9) await h.shot(`lk2_${tag}_${k}_p`); } await m.up(); }
    else { const gap = k === 'flap' ? 330 : 620; for (let i = 0; i < (k === 'flap' ? 8 : 4); i++) { await m.click(190, 330); await sleep(gap); } await h.shot(`lk2_${tag}_${k}_p`); await m.click(190, 330); }
    const f = await h.ev(() => ({ ...window.__fr })); console.log('FRAME', tag, k, 'n=' + f.n, 'avg=' + (f.ms / f.n).toFixed(3) + 'ms', 'max=' + f.mx.toFixed(1));
    await h.page.setViewportSize({ width: 760, height: 375 }); await sleep(450); if (k !== 'catch' && k !== 'fruit') await m.click(300, 200); await sleep(250); await h.shot(`lk2_${tag}_${k}_l`); await h.page.setViewportSize({ width: 375, height: 667 });
    await h.ev(() => window.__party.lobby.toLobby()); await sleep(500);
  } catch (e) { console.log('ERR', k, e.message.split('\n')[0]); } }
  console.log('ERRS', JSON.stringify((await done([h])).slice(0, 6)));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
