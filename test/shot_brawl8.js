// 📷 大乱斗、贪吃蛇的画面（只在 GitHub 跑）：node test/shot_brawl8.js [shoot|snake|land]   出 shots/b8_*.png
const { boot, client, sleep, done } = require('./lib'); const only = process.argv[2] || '';
(async () => {
  await boot({ lat: 20 }); const c = await client('阿明'), cdp = await c.page.context().newCDPSession(c.page);
  const size = async (w, h) => { await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await sleep(400); };
  const go = (k, nb, seed, opt) => c.ev(([k, nb, seed, opt]) => window.__party.save(st => { const P = window.__party; st.players = st.players.filter(p => !p.bot); const ids = [P.me.id]; for (let i = 0; i < nb; i++) { const b = 'bot' + 'qwertyuiop'[i] + i; st.players.push({ id: b, name: ['小美', '阿强', '大头', '小鱼', '阿花', '老王', '豆豆'][i % 7], chips: 100, bot: true }); ids.push(b); }
    st.opts = st.opts || {}; if (opt) st.opts[k] = { ...(st.opts[k] || {}), ...opt }; st.game = k; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = P.x('GAMES')[k].start(st, ids) || st.g; st.g.seed = seed; }), [k, nb, seed, opt]);
  const auto = k => c.ev(k => { clearInterval(window.__au); window.__au = setInterval(() => { try { const P = window.__party, x = P.x, now = performance.now(); if (k === 'shoot') { const s = x('sh'); if (!s) return; const a = now / 900; s.stickL = { id: 9, ox: 80, oy: 600, x: 80 + Math.cos(a) * 40, y: 600 + Math.sin(a) * 40 }; const m = s.mine[P.me.id]; let t = null, d = 1e9; for (const o of x('shEveryone')()) if (o.id !== P.me.id && o.alive) { const q = Math.hypot(o.x - m.x, o.y - m.y); if (q < d) { d = q; t = o; } } if (t) { const g = Math.atan2(t.y - m.y, t.x - m.x); s.stickR = d < 420 ? { id: 8, ox: 310, oy: 600, x: 310 + Math.cos(g) * 40, y: 600 + Math.sin(g) * 40 } : null; } } } catch {} }, 60); }, k);
  const run = async (tag, k, nb, seed, opt, times, sz) => { await size(...sz); await go(k, nb, seed, opt); if (k === 'shoot') await auto(k); let t0 = 0; for (const t of times) { await sleep((t - t0) * 1000); t0 = t; await c.shot('b8_' + tag + '_' + t); } };
  const P = [390, 760], L = [844, 390];
  if (!only || only === 'shoot') { await run('sh_p1', 'shoot', 5, 11, { teams: false }, [2, 7, 9, 12, 16, 22, 30], P); await run('sh_p2', 'shoot', 3, 12, { teams: true }, [7, 12], P); await run('sh_l1', 'shoot', 7, 13, { teams: false }, [7, 12], L); await run('sh_l2', 'shoot', 3, 14, null, [7], L); }
  if (!only || only === 'snake') { await run('sn_p1', 'snake', 5, 21, { mode: 'grow' }, [2, 7, 12, 20, 30], P); await run('sn_l1', 'snake', 7, 22, { mode: 'grow' }, [8, 16], L); }
  if (!only || only === 'land') { await run('ld_p1', 'snake', 3, 23, { mode: 'land', teams: false }, [5, 9], P); await run('ld_l1', 'snake', 5, 24, { mode: 'land', teams: false }, [6], L); }
  const e = await done([]); console.log('ERRORS', JSON.stringify(e)); process.exit(e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
