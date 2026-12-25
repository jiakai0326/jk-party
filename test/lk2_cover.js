// 📸 look_2 四个游戏的封面：藏字、自己玩几秒、拍画布 → shots/lk2c_<key>.png（再用 py 裁成 covers/<key>.webp）
const { boot, client, sleep, done } = require('./lib');
const noText = () => { const P = CanvasRenderingContext2D.prototype; for (const f of ['fillText', 'strokeText']) { const o = P[f]; P[f] = function (s, ...a) { if (/[\u4e00-\u9fffA-Za-z0-9⏱✓+\-×]/.test(String(s)) && !/福/.test(String(s))) return; return o.call(this, s, ...a); }; } };
(async () => {
  await boot({}); const keys = (process.env.KEYS || 'fruit,catch,dino,flap').split(',');
  const h = await client('阿明', { init: noText }); await h.page.setViewportSize({ width: 375, height: 667 });
  for (const k of keys) { try {
    await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); if (k === 'flap') for (let i = 0; i < 2; i++) { await h.ev(() => window.__party.lobby.bot()); await sleep(120); }
    await h.ev(() => window.__party.lobby.start()); await sleep(800);
    for (let i = 0; i < 3; i++) if (await h.has('#rdyOk')) await h.click('#rdyOk', 500);
    await sleep(3000); const m = h.page.mouse, cv = await h.page.$('canvas'), b = await cv.boundingBox(), cx = b.x + b.width / 2, sc = Math.min(b.width / 360, b.height / 560), X = v => cx + (v - 180) * sc, Y = v => b.y + (b.height - 560 * sc) / 2 + v * sc;
    if (k === 'fruit') { await sleep(1500); for (let i = 0; i < 3; i++) { await m.move(X(40), Y(380 - i * 60)); await m.down(); await m.move(X(180), Y(300), { steps: 3 }); await m.move(X(320), Y(240 + i * 40), { steps: 3 }); if (i === 2) { await sleep(60); await cv.screenshot({ path: 'shots/lk2c_' + k + '.png' }); } await m.up(); await sleep(420); } }
    else if (k === 'catch') { await m.move(X(180), Y(500)); await m.down(); for (let i = 0; i < 16; i++) { await m.move(X(70 + (i * 83) % 220), Y(500), { steps: 3 }); await sleep(180); } await m.move(X(190), Y(500), { steps: 3 }); await sleep(260); await cv.screenshot({ path: 'shots/lk2c_' + k + '.png' }); await m.up(); }
    else if (k === 'dino') { const t0 = Date.now(); let n = 0; while (Date.now() - t0 < 5200) { const near = await h.ev(() => { const z = window.__party.x('az'); return z && z.s.y === 0 && z.s.obs.some(o => o.x > 80 && o.x < 80 + 95 && !(o.h > 50)); }); if (near) { await m.click(X(180), Y(300)); n++; if (n === 3) { await sleep(190); await cv.screenshot({ path: 'shots/lk2c_' + k + '.png' }); } } await sleep(30); } if (n < 3) await cv.screenshot({ path: 'shots/lk2c_' + k + '.png' }); console.log('jumps', n); }
    else { for (let i = 0; i < 9; i++) { await m.click(cx, b.y + 200); await sleep(330); } await cv.screenshot({ path: 'shots/lk2c_' + k + '.png' }); }
    console.log('ok', k, JSON.stringify(b)); await h.ev(() => window.__party.lobby.toLobby()); await sleep(500);
  } catch (e) { console.log('ERR', k, e.message.split('\n')[0]); } }
  console.log('ERRS', JSON.stringify((await done([h])).slice(0, 6)));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
