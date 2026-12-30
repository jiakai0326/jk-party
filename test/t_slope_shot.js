// 滚球冲冲冲：真的网页里自动开（照主路走）要滚得远；再停在每一种花样前面拍图 shots/slope_<大小>_<花样>.png
const { boot, client, sleep, done } = require('./lib'), fs = require('fs'), path = require('path'), D = path.join(__dirname, '..', 'shots');
(async () => {
  fs.mkdirSync(D, { recursive: true }); await boot({ lat: 30 }); const h = await client('阿明'); let bad = 0; const say = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n, x == null ? '' : x); if (!ok) bad++; };
  await h.click('#bot', 400); await h.ev(() => { window.__party.lobby.pickGame('slope'); }); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(1500);
  say('第三版跑道，旧手机还是看得懂 tv 2', await h.ev(() => window.__party.state().g.tv === 2 && window.__party.state().g.tr === 3 && window.__party.sl().v3));
  await h.page.screenshot({ path: path.join(D, 'slope_a_start.png') });
  await h.ev(() => { const P = window.__party, X = P.x; window.__ap = setInterval(() => { const sl = P.sl(); if (!sl || sl.me.dead) return; const m = sl.me, row = X('slR')(P.state().g.seed, Math.floor(m.z + m.v * 0.1)), d = row.off - 2.5 + row.c + row.w / 2 - m.x - m.vx * 0.08; sl.kr = d > 0.15 ? 1 : 0; sl.kl = d < -0.15 ? 1 : 0; }, 16); });
  await sleep(16000); const a = await h.ev(() => { const m = window.__party.sl().me; return { z: Math.round(m.z), dead: m.dead }; }); say('照主路自动开 14 秒没有死', !a.dead && a.z > 60, JSON.stringify(a));
  // 停住（hold），搬到每一种花样前面拍
  const put = (what, back, from) => h.ev(([what, back, from]) => { const P = window.__party, slR = P.x('slR'), g = P.state().g, m = P.sl().me; let z = from; if (what !== '500') { while (z < 6000 && !(slR(g.seed, z).s === what && slR(g.seed, z - 1).s !== what)) z++; const ok = r => what === 'jump' ? r.air : what === 'mover' ? r.mv : what === 'bridge' ? r.w === 1 && r.tiles.filter(Boolean).length === 1 : what === 'zig' ? r.tiles.filter(Boolean).length <= 2 : r.blocks.length >= 2; while (z < 6000 && !ok(slR(g.seed, z))) z++; } const at = z - back, r = slR(g.seed, at); Object.assign(m, { z: at, x: r.off - 2.5 + r.c + r.w / 2, vx: 0, dead: false, y: 0, hold: performance.now() + 1e7 }); return [z, at, r.w]; }, [what, back, from]);
  const list = [['zig', 9, 620], ['door', 9, 1010], ['bridge', 8, 320], ['alley', 7, 700], ['mover', 8, 1520], ['jump', 8, 2010], ['jump', -5, 2010], ['500', -6, 500]], at = {};
  for (const [n, w, hh] of [['s390', 390, 844], ['s360', 360, 640], ['s844', 844, 390]]) {
    await h.page.setViewportSize({ width: w, height: hh }); await sleep(500);
    for (const [k, back, from] of list) { at[k] = await put(k, back, from); await sleep(180); await h.page.screenshot({ path: path.join(D, `slope_${n}_${k}${back < 0 && k === 'jump' ? '_air' : ''}.png`) }); }
  }
  say('六种花样都找得到', Object.values(at).every(q => q[0] < 6000), JSON.stringify(at));
  const e = await done([h]); say('没有报错', !e.length, JSON.stringify(e).slice(0, 500)); console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
