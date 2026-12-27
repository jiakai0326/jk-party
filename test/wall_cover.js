// 📸 墙后有人的封面：藏起字和按钮，拍 3D 画布 → shots/wal_c*.png（再用 py 裁成 covers/wall.webp）。只在 GitHub 跑
const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 5 }); const c = await client('阿明', { init: () => { window.__wlKeep3d = 1; window.__wkQ = 'high'; } }); await c.page.setViewportSize({ width: 480, height: 660 }); let n = 0;
  for (let R = 0; R < 5; R++) { // 每次换一批人
    await c.ev(() => window.__party.save(st => { st.game = 'wall'; st.opts = { ...(st.opts || {}), wall: { mode: 'ffa' } }; })); await sleep(400); if (!R) for (let i = 0; i < 4; i++) { await c.ev(() => window.__party.lobby.bot()); await sleep(200); }
    await c.ev(() => window.__party.lobby.start()); for (let i = 0; i < 100 && !(await c.ev(() => { const w = window.__party.x('wal'); return !!(w && w.r3 && !w.r3.renderer.jkWait); })); i++) await sleep(200); await c.ev(() => { window.__party.x('clearInterval(ptT.wall)'); if (!window.__cs) { const s = (window.__cs = document.createElement('style')); s.textContent = '.wl-hud,.wl-ctl,.wl-xs{display:none!important}'; document.head.appendChild(s); } });
    for (const show of [0, 1]) { await c.ev(async ([R, show]) => { const P = window.__party, X = P.x; clearInterval(window.__fz); await P.save(st => { const g = st.g; g.rd = R + 1; g.tn = R * 10 + show * 5 + 2; g.fi = R; g.hl = { 0: [[-1.5, 0.95], [0.95, 1.4]], 1: [[-1.5, 0.95], [0.95, 1.4]] }; for (let k = 0; k < 9; k++) { X('wlTurn')(g, X('rNow()')); if (!g.hide.includes(P.me.id)) break; g.tn++; } g.hide = g.hide.slice(0, show ? 3 : 1); if (show) { const pr = X('wlProps')(g), lk = {}; g.hide.forEach((id, i) => (lk[id] = i === 0 ? [pr[1][0], 0, 1, 4, 2] : i === 1 ? [-0.9, 0, 1, 5, 0] : [0.35, 0, 1, 1, 0])); X('wlCommit')(g, lk, { [g.shoot[0]]: [0.2, 2.6] }, X('rNow()')); } }); window.__fz = setInterval(() => { const g = X('S').g, t = X('rNow()'); if (show) g.fat = t - 3200; else g.at = t - 1150; }, 5); }, [R, show]); await sleep(900); await c.ev(async () => { const X = window.__party.x, w = X('wal'); for (let i = 0; i < 50; i++) { X('wlFrame')(); w.last = performance.now() - 45; } });
      await c.page.locator('canvas.wl3d').screenshot({ path: `shots/wal_c${++n}.png` }).catch(e => console.log('ERR', e.message.split('\n')[0])); }
    await c.ev(() => { clearInterval(window.__fz); window.__party.lobby.toLobby(); }); await sleep(700);
  }
  console.log('ERRORS', JSON.stringify(await done([c])));
})().catch(e => { console.error('ERR', e); process.exit(1); });
