// 📷 屁屁泳圈：六种风景、直的横的，线上版（old）和新的画同一刻，看样子有没有变（只在 GitHub 跑）→ shots/f2d_<地图>_<大小>_<old|new>.png
const path = require('path'), LB = require('./lib'), { sleep } = LB, ROOT = path.join(__dirname, '..');
(async () => { let bad = 0;
  for (const w of ['old', 'new']) {
    process.env.HTML = path.join(ROOT, w === 'old' ? 'index.html' : 'party.html'); await LB.boot({ lat: 5 }); const c = await LB.client('阿明'), X = s => c.ev(s => window.__party.x(s), s); for (let i = 0; i < 3; i++) await c.click('#bot', 150);
    await c.ev(() => window.__party.lobby.pickGame('fart')); await sleep(400); await c.ev(() => window.__party.lobby.start()); await sleep(9000);
    for (const [k, W, H] of [['p', 390, 760], ['L', 844, 390]]) { await c.page.setViewportSize({ width: W, height: H }); await sleep(900);
      for (const [m, y] of [[0, -1500], [1, -1700], [4, -1500], [5, -2100], [6, -1300], [9, -1900]]) {
        await X(`(() => { cancelAnimationFrame(ft.raf); const G = S.g; if (!ft.t0) { ft.t0 = 1; ft.now = performance.now(); ft.rnd = Math.random; } performance.now = () => ft.now; G.map = ${m}; ft.c = ftCourse(${m}, false); ft.c.k = 1; ft.puffs = [0, 0.3, 0.6].map(t => ({ x: ft.c.cx(${y}) + 40, y: ${y} + 90 + t * 90, vx: 0, vy: 0, t, s: 14 })); ft.wake = [0.2, 0.6].map(t => ({ x: ft.c.cx(${y}) - 40, y: ${y} + 120 + t * 90, t, v: 1 })); ft.pops = []; const r = ft.rings[0]; Object.assign(r, { x: ft.c.cx(${y}) + ${m % 4 ? -120 : 120}, y: ${y}, th: 0.5, dead: 0, inv: 0, nf: 0, buff: 0, vx: 0, vy: 0 }); ftDraw(G, 12, 0); return 0; })()`);
        await sleep(1500); await X('(ftDraw(S.g, 12, 0), 0)'); await c.shot(`f2d_${m}_${k}_${w}`); } }
    const e = await LB.done([c]); if (e.length) { bad = 1; console.log('ERRORS', w, JSON.stringify(e).slice(0, 600)); }
  } console.log(bad ? '有错' : 'ok'); process.exit(bad); })().catch(e => { console.error(e); process.exit(1); });
