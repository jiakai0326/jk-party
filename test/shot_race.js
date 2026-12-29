// 漂移小车、布丁大闯关、孤岛狙击拍照：node test/shot_race.js kart|rush|snipe [old]（old = 线上那份 index.html）。只在 GitHub 跑
const path = require('path'), K = process.argv[2] || 'kart', W = process.argv[3] === 'old' ? 'old' : 'new'; process.env.HTML = path.join(__dirname, '..', W === 'old' ? 'index.html' : 'party.html');
const { boot, client, sleep, done } = require('./lib'), VAR = { kart: 'kat', rush: 'ob', snipe: 'zj' };
(async () => {
  await boot({ lat: 5 }); const c = await client('阿明', { init: 'window.__obBots = 1' }), X = (f, a) => c.ev(f, a); let n = 0;
  const P = async t => { for (const [w, h, s] of [[390, 760, 'p'], [844, 390, 'l']]) { await c.page.setViewportSize({ width: w, height: h }); await sleep(900); await c.shot(`race_${K}_${String(n).padStart(2, '0')}_${t}_${s}_${W}`); } await c.page.setViewportSize({ width: 390, height: 760 }); n++; await sleep(500); };
  const until = async (f, a) => { for (let i = 0; i < 300 && !(await X(f, a)); i++) await sleep(100); };
  await X(() => window.__party.x('cmLoad3')()); await X(() => { const P = window.__party; P.x('KAT').SLOW = P.x('OB').SLOW = P.x('ZJ').SLOW = 9; });
  const start = async o => { await X(([k, o]) => window.__party.save(st => { st.opts = st.opts || {}; st.opts[k] = { ...(st.opts[k] || {}), ...o }; }), [K, o]); await X(k => window.__party.lobby.pickGame(k), K); await sleep(300); await X(() => window.__party.lobby.start()); await until(v => { const h = window.__party.x(v); return !!(h && h.r3); }, VAR[K]); await sleep(1500); };
  if (K === 'kart') {
    const near = () => X(() => { const k = window.__party.x('kat'), P = window.__party, B = Object.values(k.bots); k.autoMe = 1; B.forEach((b, i) => { P.x('katPut')(b, k.me.i + 3 + i * 2, [-3.5, 3, -1, 4, 0][i % 5], 22); b.inv = b.sp = 0; }); });
    for (const trk of [0, 1, 3]) {
      await start({ trk, laps: 3, fill: 6 }); if (!trk) await P('count'); await X(() => { const k = window.__party.x('kat'); if (k.tOff < 4) k.tOff = 4.05; k.autoMe = 1; }); await sleep(2500); await near(); await sleep(500); await P('pack' + trk);
      if (trk) { await X(() => window.__party.lobby.toLobby()); await sleep(600); continue; }
      await near(); await X(() => { const P = window.__party, k = P.x('kat'), B = Object.values(k.bots); k.botsOff = 1; B[0].sp = 9; B[1].sn = 9; B[2].sh = 9; B[3].bo = 9; P.x('katSaw')({ id: P.me.id, k: 'snail', by: B[1].id }); }); await sleep(200); await P('hit');
      await X(() => { const P = window.__party, k = P.x('kat'); k.botsOff = 0; k.me.it = 'rocket'; k.me.sp = 0; P.x('katUse')(k.me); }); await sleep(300); await P('rocket');
      await X(() => { const k = window.__party.x('kat'), m = k.me; m.tot = k.T.N * 3 - 6; m.lapN = 2; for (const b of Object.values(k.bots)) { b.tot = k.T.N * 2.5; b.lapN = 2; } }); await sleep(3500); await P('fin'); await until(() => window.__party.state().g.ph === 'over'); await sleep(1500); await P('end'); await X(() => window.__party.lobby.toLobby()); await sleep(600);
    }
  }
  console.log('ERRORS', JSON.stringify(await done([c])));
})().catch(e => { console.error('ERR', e); process.exit(1); });
