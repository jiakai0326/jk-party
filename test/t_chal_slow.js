// 🤝 慢手机、断一下、休息完再做：俯卧撑、深蹲、平板撑少算多少，有没有多算。照手机真的节奏喂（到 wait 才看、认完才喂），不开浏览器。node test/t_chal_slow.js
// 规矩：多算一定要 0。少算写在表里。骨架是算出来的，不是真人。
const C = require('../src/chal_count.js'), { body, lm, squat, shoot, plank } = require('./chal_pose'); let bad = 0;
const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
let sd = 7; const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647, gs = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(6.2832 * rnd()), W = 216, H = 288;
// lat = 认一次几毫秒（旧手机 80 到 120 = 一秒 8 到 12 格）
function phone(k, fn, sec, lat) { const c = C[k](), ev = {}; let t = 0; while (t < sec * 1000) { const ps = fn(t / 1000), r = t + lat * (0.75 + rnd() * 0.5), e = c.feed(ps, W, H, r); if (e) ev[e] = (ev[e] || 0) + 1; t = Math.max(r, t + Math.ceil(c.wait / 16.67) * 16.67) + rnd() * 16; } return { n: c.n, c, ev }; }
const PU = (d, o, cam) => lm(body(d, o), { W, H, gs, scale: 0.23, ...cam }), SQ = d => shoot(squat(d), { gs }), PL = p => lm(plank(p), { W, H, gs, scale: 0.21, floor: 0.6 }), FLAT = P => lm(P, { W, H, gs, scale: 0.23 });
const rep = (hi, lo, per, n, lead) => t => (t < lead || t > lead + per * n ? hi : hi - (hi - lo) * (1 - Math.cos(2 * Math.PI * (t - lead) / per)) / 2), pu = (per, n, lead = 1.5) => rep(172, 75, per, n, lead), sq = (per, n, lead = 1.5) => rep(88, 0, per, n, lead);
const row = (nm, did, lim, f, N = 20) => { let sum = 0, over = 0; for (let i = 0; i < N; i++) { const n = f(i).n; sum += n; over += Math.max(0, n - did); } say(`${nm}: did ${did * N}, counted ${sum}, over ${over}, under ${did * N - sum + over}`, over === 0 && did * N - sum <= lim * N); };

// 一秒 8、10、12 格
for (const [fps, lat] of [[12, 80], [10, 97], [8, 122]]) { for (const [per, lim] of [[1, 1], [2, 0.3], [3, 0.2]]) row(`push-ups ${per} s, ${fps} pictures a second`, 10, lim, () => phone('push', t => [PU(pu(per, 10)(t))], 3 + per * 10, lat)); for (const per of [1, 2]) row(`squats ${per} s, ${fps} pictures a second`, 10, 0.2, () => phone('squat', t => [SQ(sq(per, 10)(t))], 3 + per * 10, lat)); }
// 做到一半断一下（有人走过、镜头断、点乱掉）：不可以整组后面都没有。断的那一两下可以少
for (const gap of [0.8, 1.2, 2]) row(`push-ups, picture lost ${gap} s in the middle, no stop`, 10, 3, () => phone('push', t => (t > 8 && t < 8 + gap ? [] : [PU(pu(2, 10)(t))]), 23, 97));
row('push-ups, someone walks in front 4 times', 10, 8, () => phone('push', t => (t % 6 > 3 && t % 6 < 4.2 ? [shoot(squat(88, { yaw: 90, dx: -1.2 + (t % 6 - 3) * 2, dz: 0.4 }), { gs })] : [PU(pu(2, 10)(t))]), 23, 97));
// 休息完再做。四脚跪、跪坐、趴着；回来停 1 秒 / 不停
const four = { sh: [0, 0.57], el: [0, 0.27], wr: [0, 0], hip: [-0.5, 0.5], kn: [-0.5, 0.05], an: [-0.9, 0.08] }, kneel = { sh: [-0.45, 0.95], el: [-0.35, 0.7], wr: [-0.3, 0.45], hip: [-0.5, 0.5], kn: [-0.45, 0.05], an: [-0.85, 0.06] }, prone = { sh: [0, 0.12], el: [0.12, 0.05], wr: [0.05, 0.03], hip: [-0.5, 0.1], kn: [-0.93, 0.06], an: [-1.35, 0.06] };
for (const [nm, P] of [['on hands and knees', four], ['kneeling up', kneel], ['lying down', prone]]) for (const hold of [1, 0]) row(`5 push-ups, rests 6 s ${nm}, 5 more (stops ${hold} s first)`, 10, hold ? 2 : 3, () => phone('push', t => (t < 12 ? [PU(pu(2, 5)(t))] : t < 18 ? [FLAT(P)] : [PU(pu(2, 5, hold)(t - 18))]), 18 + hold + 11.5, 97));
// 一开始停够了才做：点抖一格不可以从头算
row('push-ups, stops 0.8 s at the start', 10, 1, () => phone('push', t => [PU(pu(2, 10, 0.8)(t))], 22.5, 97));
// 一样不可以多：同一个位置，断很多次、休息、撑着不动、只做一半
row('plank with straight arms, picture lost again and again', 0, 0, () => phone('push', t => (t % 3 > 1.8 ? [] : [PU(172)]), 60, 97)); row('half push-ups, picture lost again and again', 0, 0, () => phone('push', t => (t % 5 > 3.8 ? [] : [PU(rep(172, 130, 2, 99, 1.5)(t))]), 60, 97));
row('rests on hands and knees, then up, no push-up', 0, 0, () => phone('push', t => (t < 3 ? [PU(172)] : t % 8 < 4 ? [FLAT(four)] : [PU(172)]), 60, 97)); row('goes down once and lies there, gets up later', 1, 1, () => phone('push', t => (t < 1.5 ? [PU(172)] : t < 2.5 ? [PU(172 - 97 * (t - 1.5))] : t < 9 ? [FLAT(prone)] : [PU(172)]), 14, 97));
// 平板撑：认一次很慢的手机也要走秒，看不到的时间还是不算
for (const lat of [100, 400, 650, 900]) row(`plank 60 s, one look takes ${lat} ms`, 60, 4, () => phone('plank', () => [PL({})], 60, lat), 10);
row('plank, not in the picture half of the time (6 s on, 6 s off)', 30, 5, () => phone('plank', t => (t % 12 < 6 ? [PL({})] : []), 60, 97), 10); { let m = 0; for (let i = 0; i < 10; i++) m = Math.max(m, phone('plank', t => (t % 12 < 6 ? [PL({})] : [PL({ knee: 2 })]), 60, 650).n); say('plank on a very slow phone, knees down half of the time: never more than 30 s', m <= 30, m); }
// 载认人工具：网络慢、但一直在下载，不可以 60 秒就丢掉换成会卡的那一种；完全没有动静才放弃
{ const src = require('fs').readFileSync(require('path').join(__dirname, '../src/g_zap.js'), 'utf8'), fn = src.slice(src.indexOf('  function zpVisWorker() {'), src.indexOf('  async function zpVisMain()')); let T = 0, Q = [], w = null, id = 0; const set = (f, ms) => { Q.push({ f, at: T + ms, id: ++id }); return id; }, clr = i => { Q = Q.filter(q => q.id !== i); }, run = to => { for (;;) { Q.sort((a, b) => a.at - b.at); if (!Q.length || Q[0].at > to) break; const q = Q.shift(); T = q.at; q.f(); } T = to; };
  const mk = () => { T = 0; Q = []; const o = { off: 0, st: '' }; class Wk { constructor() { w = this; } postMessage() {} terminate() { o.off = 1; } } o.p = new Function('Worker', 'URL', 'Blob', 'window', 'ZP_WK', 'zpVi', 'ZP_VB', 'ZP_MODEL', 'setTimeout', 'clearTimeout', fn + ';return zpVisWorker();')(Wk, { createObjectURL: () => '' }, class {}, {}, () => 0, {}, '', '', set, clr); o.p.then(() => { o.st = 'ok'; }, () => { o.st = 'no'; }); return o; };
  const a = mk(); for (let s = 3; s <= 90; s += 3) set(() => w.onmessage({ data: { prog: 'model', p: s / 100 } }), s * 1000); set(() => w.onmessage({ data: { ready: 1 } }), 95000); run(96000); say('slow network, model takes 95 s but keeps coming: not thrown away', !a.off, a.off); const b = mk(); run(70000); say('nothing at all for 60 s: gives up', b.off === 1); }
console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
