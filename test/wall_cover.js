// 📸 墙后有人的封面：藏起字和按钮，拍 3D 画布 → shots/wal_c*.png（再用 py 裁成 covers/wall.webp）。只在 GitHub 跑
const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 5 }); const c = await client('阿明', { init: () => { window.__wlKeep3d = 1; window.__wkQ = 'high'; } }); await c.page.setViewportSize({ width: 480, height: 660 }); let n = 0;
  for (const M of ['duel', 'ffa']) {
    await c.ev(M => window.__party.save(st => { st.game = 'wall'; st.opts = { ...(st.opts || {}), wall: { mode: M } }; }), M); await sleep(400); if (M === 'ffa') for (let i = 0; i < 3; i++) { await c.ev(() => window.__party.lobby.bot()); await sleep(200); }
    await c.ev(() => window.__party.lobby.start()); for (let i = 0; i < 100 && !(await c.ev(() => { const w = window.__party.x('wal'); return !!(w && w.r3 && !w.r3.renderer.jkWait && !w.r3.wm); })); i++) await sleep(200); await c.ev(() => { window.__party.x('clearInterval(ptT.wall)'); const s = document.createElement('style'); s.textContent = '.wl-hud,.wl-ctl,.wl-xs{display:none!important}'; document.head.appendChild(s); });
    for (const seed of [3, 11, 24, 37]) { await c.ev(async seed => { const P = window.__party, X = P.x; await P.save(st => { const g = st.g; g.rd = seed; g.tn = seed * 10; g.hl = { 0: [[-1.1, 0.5], [0.4, 1.05], [0.75, 0.62], [-0.45, 1.1], [1.45, 0.9]], 1: [[-1.1, 0.5], [0.4, 1.05], [0.75, 0.62], [-0.45, 1.1], [1.45, 0.9]] }; for (let k = 0; k < 9; k++) { X('wlTurn')(g, X('rNow()')); if (!g.hide.includes(P.me.id)) break; g.tn++; } X('WL').RUN = 40; g.at = X('rNow()') - 2500; }); }, seed); await sleep(1500);
      for (let j = 0; j < 3; j++) { await c.page.locator('canvas.wl3d').screenshot({ path: `shots/wal_c${++n}_${M}.png` }).catch(e => console.log('ERR', e.message.split('\n')[0])); await sleep(500); } }
    await c.ev(() => window.__party.lobby.toLobby()); await sleep(700);
  }
  console.log('ERRORS', JSON.stringify(await done([c])));
})().catch(e => { console.error('ERR', e); process.exit(1); });
