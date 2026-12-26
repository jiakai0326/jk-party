// 🤝 挑战分钱：只算数，不开浏览器。node test/t_chal_split.js
const C = require('../src/chal_split.js'); let bad = 0;
const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), sum = a => a.reduce((t, v) => t + v, 0);
say('RM10 over 7 days: every sen used', sum([1, 2, 3, 4, 5, 6, 7].map(d => C.share(1000, 7, d))) === 1000, [1, 7].map(d => C.share(1000, 7, d)).join(','));
let r = C.nets([1000, 1000, 1000], 10, [[1, 1, 0]]); say('one of three misses a day: split between the two', eq(r.net, [50, 50, -100]), r.net);
r = C.nets([1000, 1000, 1000], 10, [[0, 0, 0]]); say('nobody did it: everyone keeps', eq(r.net, [0, 0, 0]));
r = C.nets([1000, 1000, 1000], 10, [[1, 1, 1]]); say('everybody did it: nothing moves', eq(r.net, [0, 0, 0]));
r = C.nets([1000, 1000, 1000], 10, [[0, 0, 1]]); say('two miss: the one who did it gets both', eq(r.net, [-100, -100, 200]));
r = C.nets([1000, 1000, 1000, 1000], 10, [[1, 1, 1, 0], [1, 1, 1, 0], [1, 1, 1, 0]]); say('odd sen rotates: 3 days, one extra sen each', eq(r.net, [100, 100, 100, -300]), r.net);
r = C.nets([1000, 1000, 1000], 7, Array(7).fill([1, 1, 0])); say('never did it: loses exactly the whole amount', r.lost[2] === 1000 && sum(r.net) === 0, r.net);
say('transfers: nothing to pay', eq(C.transfers([0, 0, 0]), []));
say('transfers: one pays two', C.transfers([50, 50, -100]).length === 2);
say('transfers: two separate pairs need only 2 payments', C.transfers([100, 70, -70, -100]).length === 2, JSON.stringify(C.transfers([100, 70, -70, -100])));
const chk = net => { const b = net.slice(), T = C.transfers(net); T.forEach(t => { b[t.from] += t.sen; b[t.to] -= t.sen; }); return b.every(v => v === 0) && T.every(t => t.sen > 0 && t.from !== t.to) ? T.length : -1; };
// 暴力找最多组，跟 transfers 比
const brute = net => { const v = net.filter(x => x); let best = 0; const go = (i, g) => { if (i === v.length) { if (g.every(s => s === 0)) best = Math.max(best, g.length); return; } for (let k = 0; k < g.length; k++) { g[k] += v[i]; go(i + 1, g); g[k] -= v[i]; } g.push(v[i]); go(i + 1, g); g.pop(); }; go(0, []); return v.length - best; };
let sd = 7; const rnd = n => { sd = (sd * 48271) % 2147483647; return sd % n; }; let ok = true, okT = true, okB = true;
for (let k = 0; k < 3000; k++) {
  const n = 2 + rnd(9), days = 1 + rnd(31), over = rnd(days + 1), am = Array.from({ length: n }, () => (rnd(4) ? 1000 : 1 + rnd(9999))), done = Array.from({ length: over }, () => Array.from({ length: n }, () => rnd(3) > 0));
  const q = C.nets(am, days, done); if (sum(q.net) !== 0 || q.lost.some((l, i) => l > am[i]) || !q.net.every(Number.isInteger) || q.net.some((v, i) => v !== sum(q.log.filter(e => e.i === i).map(e => e.sen)))) ok = false;
  const t = chk(q.net); if (t < 0) okT = false; if (n <= 7 && k < 400 && t !== brute(q.net)) okB = false;
}
for (let k = 0; k < 300; k++) { const v = Array.from({ length: 5 }, () => rnd(9) - 4); v.push(-sum(v)); const t = chk(v); if (t < 0) okT = false; if (t !== brute(v)) okB = false; } // 小数字：常常刚好互相抵掉
say('3000 random challenges: always adds up to 0, nobody loses more than they put in', ok); say('random: transfers settle everyone exactly', okT); say('random: number of transfers is the smallest possible', okB);
say('RM text', eq([C.rm(1000), C.rm(143), C.rm(-50, 1), C.rm(286, 1), C.rm(0, 1)], ['RM10', 'RM1.43', '−RM0.50', '+RM2.86', 'RM0']), C.rm(-50, 1));
{ let z = 0, k = 0; for (let n = 2; n <= 10; n++) for (let days = 1; days <= 60; days++) for (const am of [100, 333, 1000, 20000]) { const done = Array.from({ length: days }, () => Array.from({ length: n }, () => rnd(3) > 0)), q = C.nets(Array(n).fill(am), days, done); k++; if (sum(q.net) !== 0 || chk(q.net) < 0 || q.net.some(v => v < -am)) z++; } say('every group size 2 to 10 and every length 1 to 60 days: adds up to 0, payments settle it', z === 0, k + ' challenges'); }
console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
