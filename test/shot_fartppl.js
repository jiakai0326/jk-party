// 📷 屁屁泳圈：开局以后人物几秒才画出来、画出来以后一秒花多少（只在 GitHub 跑）→ shots/fpp_<秒>_<old|new>.png
const path = require('path'), LB = require('./lib'), { sleep } = LB, ROOT = path.join(__dirname, '..');
(async () => { let bad = 0;
  for (const w of ['old', 'new']) {
    process.env.HTML = path.join(ROOT, w === 'old' ? 'index.html' : 'party.html'); await LB.boot({ lat: 5 }); const c = await LB.client('阿明'), X = s => c.ev(s => window.__party.x(s), s); for (let i = 0; i < 5; i++) await c.click('#bot', 150); await sleep(2500);
    await c.ev(() => window.__party.lobby.pickGame('fart')); await sleep(400); await c.ev(() => window.__party.lobby.start()); const t0 = Date.now(), out = [];
    for (const s of [2, 5, 8, 12, 18, 25]) { while (Date.now() - t0 < s * 1000) await sleep(50); out.push(s + 's:' + (await X('chxSpr.size + "/" + chxAsks.size + "/" + (chxWk ? 1 : 0) + (chxWkBad ? "b" : "")'))); await c.shot(`fpp_${s}_${w}`); }
    console.log(w, '人物图张数/等着/Worker', out.join(' ')); const e = await LB.done([c]); if (e.length) { bad = 1; console.log('ERRORS', w, JSON.stringify(e).slice(0, 600)); }
  } console.log(bad ? '有错' : 'ok'); process.exit(bad); })().catch(e => { console.error(e); process.exit(1); });
