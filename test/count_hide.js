// 躲猫猫的固定场景每样东西几个三角形（细 / 中 / 粗）：node test/count_hide.js
const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 5 }); const c = await client('Jia'); await c.ev(() => window.__party.x('cmLoad3')());
  for (const k of ['house', 'market', 'klcc']) console.log(k, JSON.stringify(await c.ev(k => { const P = window.__party, X = P.x, M = X('hidMap')(k, 77), raw = X('wkRaw'), t = (n, o, l) => { const q = raw(n, o, l).t; return (q[0] ? q[0].i.length : 0) / 3 + (q[1] ? q[1].i.length : 0) / 3; }, by = {}, add = (g, n, o) => { const K = g + ' ' + n, b = by[K] || (by[K] = [0, 0, 0, 0]); b[0]++; for (let l = 0; l < 3; l++) b[l + 1] += Math.round(t(n, o, l)); };
    X('wkI')(); for (const p of M.props) add(X('HID_P')[p.k].no ? 'fix' : 'prop', p.k, { seed: p.v + 1, ...(p.k === 'stall' ? { v: ['sate', 'teh', 'buah', 'mainan', 'apam', 'nasi'][p.v % 6] } : {}) }); for (const q of M.deco) add('deco', q[0], { seed: 1, ...q[4] }); if (k === 'house') for (const w of X('hidWalls')(M)) add('wall', 'wall', w[4]);
    const s = { props: M.props.length, x: [M.x0, M.x1, M.z0, M.z1] }; for (const g of ['fix', 'deco', 'wall', 'prop']) s[g] = Object.entries(by).filter(([K]) => K.startsWith(g)).reduce((a, [, v]) => a.map((x, i) => x + v[i]), [0, 0, 0, 0]);
    s.top = Object.entries(by).sort((a, b) => b[1][2] - a[1][2]).slice(0, 24).map(([K, v]) => K + ' ' + v.join('/')); return s; }, k), null, 0));
  console.log('ERRORS', await done([]));
})().catch(e => { console.error(e); process.exit(1); });
