// 投篮：把时间定住画一格，新旧拍来比（old = index.html 线上，new = party.html）：node test/shot_hoop.js old|new。只在 GitHub 跑
const path = require('path'), W = process.argv[2] === 'old' ? 'old' : 'new'; process.env.HTML = path.join(__dirname, '..', W === 'old' ? 'index.html' : 'party.html');
const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 5 }); const c = await client('Jia'); await c.ev(() => window.__party.save(st => { st.game = 'hoop'; })); await sleep(400); await c.ev(() => window.__party.lobby.start()); await sleep(2500); let k = 0;
  for (const [n, w, h, net] of [['p', 390, 844, 0], ['l', 844, 390, 0], ['net', 390, 844, 1], ['ipad', 820, 1180, 0]]) { await c.page.setViewportSize({ width: w, height: h }); await sleep(900);
    await c.ev(net => { const x = window.__party.x, h = x('hp'), G = x('S').g; cancelAnimationFrame(h.raf); h.raf = 0; h.balls = []; h.pops = []; h.arm = null; const p0 = performance.now; performance.now = () => 123456; h.net = net ? 123456 - 500 : 0; h.last = 123456; h.shotT = 0; h.ready = 0; try { for (let i = 0; i < 40; i++) x('hpDraw')(G, 5, x('hpHoopX')(5)); } finally { performance.now = p0; } }, net); await c.shot(`hp_${++k}_${n}_${W}`); }
  await c.page.setViewportSize({ width: 390, height: 844 }); await c.ev(() => window.__party.save(st => { st.game = 'dunk'; st.phase = 'lobby'; st.g = null; })); await sleep(500); await c.ev(() => window.__party.lobby.start()); await sleep(2500);
  for (const [n, w, h, net, z] of [['p', 390, 844, 0, 0], ['l', 844, 390, 0, 0], ['net', 390, 844, 1, 0], ['near', 390, 844, 0, 1]]) { await c.page.setViewportSize({ width: w, height: h }); await sleep(900);
    await c.ev(([net, z]) => { const x = window.__party.x, h = x('dk'), G = x('S').g; cancelAnimationFrame(h.raf); h.raf = 0; h.shake = 0; const p0 = performance.now, r0 = Math.random; performance.now = () => 123456; Math.random = () => 0.5; h.net = net ? 123456 - 500 : 0; h.last = 123456; h.pl.x = 0; h.pl.z = z ? 1.2 : 5; h.cam = null; try { for (let i = 0; i < 40; i++) x('dkDraw')(G, 5); } finally { performance.now = p0; Math.random = r0; } }, [net, z]); await c.shot(`hp_${++k}_dk_${n}_${W}`); }
  console.log('ERRORS', JSON.stringify(await done([c])));
})().catch(e => { console.error('ERR', e); process.exit(1); });
