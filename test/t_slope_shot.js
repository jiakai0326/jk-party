// 滚球冲冲冲：真的网页里自动开（照主路走）要滚得远；顺便拍几张图 shots/slope_*.png
const { boot, client, sleep, done } = require('./lib'), fs = require('fs'), path = require('path'), D = path.join(__dirname, '..', 'shots');
(async () => {
  fs.mkdirSync(D, { recursive: true }); await boot({ lat: 30 }); const h = await client('阿明'); let bad = 0; const say = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n, x == null ? '' : x); if (!ok) bad++; };
  await h.click('#bot', 400); await h.ev(() => { window.__party.lobby.pickGame('slope'); }); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(1500);
  say('新的跑道', await h.ev(() => window.__party.state().g.tv === 2 && window.__party.sl().v2));
  await h.ev(() => { const P = window.__party, X = P.x; window.__ap = setInterval(() => { const sl = P.sl(); if (!sl || sl.me.dead) return; const S = P.state(), m = sl.me, row = X('slR')(S.g.seed, Math.floor(m.z + m.v * 0.22)), w = X('slBot')(row, m.x), d = w - m.x; sl.kr = d > 0.12 ? 1 : 0; sl.kl = d < -0.12 ? 1 : 0; }, 16); });
  await sleep(7000); await h.page.screenshot({ path: path.join(D, 'slope_1.png') }); await sleep(9000); const a = await h.ev(() => { const m = window.__party.sl().me; return { z: Math.round(m.z), dead: m.dead }; }); say('照主路自动开 14 秒没有死', !a.dead && a.z > 60, JSON.stringify(a));
  await h.ev(() => { const m = window.__party.sl().me; Object.assign(m, { z: 420, x: window.__party.x('slOff')(window.__party.state().g.seed, 420) - 1.5 + window.__party.x('slR')(window.__party.state().g.seed, 420).c, v: 20, dead: false }); }); await sleep(900); await h.page.screenshot({ path: path.join(D, 'slope_2.png') });
  await h.page.setViewportSize({ width: 844, height: 390 }); await sleep(900); await h.page.screenshot({ path: path.join(D, 'slope_3.png') });
  const e = await done([h]); say('没有报错', !e.length, JSON.stringify(e).slice(0, 500)); console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
