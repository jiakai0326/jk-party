// 换局、换关前后拍照（old = index.html 线上，new = party.html）：node test/shot_next3d.js old|new。只在 GitHub 跑
const path = require('path'), W = process.argv[2] === 'old' ? 'old' : 'new'; process.env.HTML = path.join(__dirname, '..', W === 'old' ? 'index.html' : 'party.html');
const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 5 }); const c = await client('Jia', { init: "window.__wkQ = 'high'; window.__mvrKeep3d = 0" }); await c.page.setViewportSize({ width: 390, height: 844 }); let k = 0; const shot = n => c.shot(`nx_${String(++k).padStart(2, '0')}_${n}_${W}`), X = (f, a) => c.ev(f, a);
  await X(() => window.__party.x('cmLoad3')()); await X(() => { let sd = 4242; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; }); const until = async (f, a) => { for (let i = 0; i < 400 && !(await c.ev(f, a)); i++) await sleep(100); };
  const begin = async (g, v) => { await X(k => window.__party.save(st => { st.game = k; st.phase = 'lobby'; st.g = null; st.opts = st.opts || {}; if (k === 'hide') st.opts.hide = { map: 'mix', n: 3 }; }), g); await sleep(500); await X(() => { let sd = 777; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; window.__party.lobby.start(); }); await until(v => { const h = window.__party.x(v); return !!(h && h.r3); }, v); };
  const hold = () => X(() => { const h = window.__party.x('hid'); h.botsOff = 1; h.noForce = 1; h.me.x = 0; h.me.z = 3; h.me.y = 0; h.yaw = Math.PI * 0.93; h.pit = 0.24; h.cf = null; });
  await begin('hide', 'hid'); await hold(); await sleep(2500); await shot('first_hide');
  for (let i = 1; i <= 2; i++) { await X(() => window.__party.save(st => { const g = st.g; g.ph = 'rev'; g.live = []; g.rs = {}; g.facts = []; g.hl = null; })); await sleep(9000); await shot('hide_card' + i); await X(() => window.__party.x('hidNext')()); await sleep(1200); await hold(); await sleep(2500); await shot('hide_round' + (i + 1)); }
  await begin('movers', 'mvr'); await X(() => { window.__party.x('mvr').botsOff = 1; }); await sleep(5500); await shot('first_mv');
  for (let i = 1; i <= 7; i++) { await X(() => window.__party.save(st => { const g = st.g; g.ph = 'clear'; g.res = g.res || []; g.res[g.lv] = { all: true, t: 50, ld: 5, tot: 5, br: 0, s: [1, 1, 1] }; })); await sleep(6000); if (i < 3) await shot('mv_card' + i); await X(() => { window.__party.x('mvrNext')(); window.__party.x('mvr').botsOff = 1; }); await sleep(5500); await shot('mv_lv' + (i + 1)); }
  await X(() => { const h = window.__party.x('mvr'); h.it[0].dm = 1; }); await sleep(800); await shot('mv_broken'); await X(() => { window.__party.x('mvrVote')('re'); }); await sleep(5500); await shot('mv_again');
  console.log('ERRORS', JSON.stringify(await done([c])));
})().catch(e => { console.error('ERR', e); process.exit(1); });
