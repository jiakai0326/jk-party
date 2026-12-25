// 🤝 数俯卧撑 / 量跑步：用算出来的火柴人和假 GPS，不用真人照片。node test/t_chal_count.js
const C = require('../src/chal_count.js'); let bad = 0;
const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
let sd = 5; const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647, gs = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(6.2832 * rnd());
const W = 162, H = 288, rad = d => d * Math.PI / 180;
const { body, lm: lm0 } = require('./chal_pose'), lm = (P, o = {}) => lm0(P, { W, H, gs, ...o });
// 一段动作：ang(t) 回手肘角度或整副点
function play(fn, sec, { fps = 15, opt = {}, cam = {}, c = C.push(), t0 = 0 } = {}) { const ev = {}; let t = t0; while (t < t0 + sec * 1000) { const v = fn((t - t0) / 1000), ps = v == null ? [] : Array.isArray(v) ? v : [lm(body(v, opt), cam)]; const e = c.feed(ps, W, H, t); if (e) ev[e] = (ev[e] || 0) + 1; t += 1000 / fps * (0.8 + rnd() * 0.4); } return { n: c.n, ev, c, t }; }
const reps = (per, lo, hi = 172, lead = 1.2) => t => (t < lead ? hi : hi - (hi - lo) * (1 - Math.cos(2 * Math.PI * (t - lead) / per)) / 2);
let r;
for (const [nm, o] of [['side view', {}], ['facing the other way', { opt: { dir: -1 } }], ['phone 30° off to the side', { opt: { yaw: 30 } }], ['elbows out 45°', { opt: { flare: 45 } }], ['on the knees', { opt: { knee: 1 } }], ['slow phone, 7 pictures a second', { fps: 7 }], ['fast phone, 30', { fps: 30 }], ['shaky points', { cam: { noise: 0.008 } }]]) { r = play(reps(2, 75), 1.2 + 20 + 0.8, o); say('10 good push-ups, ' + nm, r.n === 10, r.n + ' ' + JSON.stringify(r.ev)); }
r = play(reps(1, 80), 1.2 + 20 + 0.6, { fps: 12 }); say('20 fast ones (one a second)', r.n === 20, r.n); r = play(reps(5, 70), 1.2 + 25 + 0.6); say('5 slow ones', r.n === 5, r.n);
r = play(reps(2, 128), 1.2 + 20.6); say('10 half ones (not low enough): 0, and says so', r.n === 0 && r.ev.half >= 8, JSON.stringify(r.ev));
r = play(t => (t < 1.2 ? 172 : 110 - 38 * Math.cos(2 * Math.PI * (t - 1.2) / 2 + Math.PI) * -1), 21); say('bouncing at the bottom, never straight: 0', r.n === 0, r.n + ' ' + JSON.stringify(r.ev));
r = play(() => 172, 20); say('just holding a plank: 0', r.n === 0 && r.ev.ready === 1, JSON.stringify(r.ev)); r = play(() => null, 10); say('nobody there: 0', r.n === 0 && r.c.hint === 'none');
// 站着挥手 / 站着弯手
const stand = f => t => { const P = { sh: [0, 1.4], hip: [0.02, 0.9], kn: [0, 0.5], an: [0, 0.08], el: [0.28, 1.4], wr: [0.28 + 0.27 * Math.cos(f(t)), 1.4 + 0.27 * Math.sin(f(t))] }; return [lm(P, { floor: 0.95, scale: 0.5 * W / H })]; };
r = play(stand(t => 1.5 * Math.sin(t * 5)), 20); say('someone standing and waving: 0', r.n === 0 && !r.ev.ready, r.c.hint);
r = play(stand(t => -1.57 + 1.2 * Math.sin(t * 4)), 20); say('standing, arms pumping down: 0', r.n === 0 && !r.ev.ready);
const lie = (up, sw) => t => { const P = body(172), a = sw(t); P.sh = [0, 0.15]; P.hip = [-0.5, 0.12]; P.kn = [-0.95, 0.12]; P.an = [-1.35, 0.08]; P.el = [0.2, 0.15 + up * 0.2]; P.wr = [0.2 + 0.27 * Math.cos(a), P.el[1] + 0.27 * Math.sin(a)]; return [lm(P)]; };
r = play(lie(1, t => 1.5 + 1.3 * Math.sin(t * 4)), 20); say('lying down and waving: 0', r.n === 0);
r = play(t => { const P = body(172), a = -1.57 + 1.2 * Math.sin(t * 4); P.wr = [P.el[0] + 0.27 * Math.cos(a), P.el[1] + 0.27 * Math.sin(a)]; return [lm(P)]; }, 20); say('plank, waving one hand: 0', r.n === 0, r.n + ' ' + JSON.stringify(r.ev));
r = play(reps(2, 75), 21.8, { opt: { yaw: 80 } }); say('phone in front of the head: not counted, asks for the side', r.n === 0 && r.c.hint === 'side', r.c.hint);
r = play(reps(2, 75), 21.8, { cam: { hide: [23, 24, 25, 26, 27, 28] } }); say('only the upper body in the picture: not counted, says so', r.n === 0 && r.c.hint === 'body', r.c.hint);
// 做 5 下 → 站起来 → 再做 5 下；旁边有人站着
r = play(reps(2, 75), 11.8); let c = r.c; r = play(stand(t => Math.sin(t * 5)), 5, { c, t0: r.t }); r = play(reps(2, 75), 11.8, { c, t0: r.t }); say('5, stand up, 5 more: 10', r.n === 10, r.n);
const f = reps(2, 75), g = stand(t => Math.sin(t * 5)); r = play(t => [...g(t), lm(body(f(t)))], 21.8); say('a friend waving in the back: only the push-ups count', r.n === 10, r.n);
r = play(t => (t > 6 && t < 6.5 ? null : f(t)), 21.8); say('picture lost for half a second: still counts', r.n >= 9 && r.n <= 10, r.n);

// 🏃 跑步
const at = (x, y) => ({ lat: 3.15 + y / 111195, lon: 101.7 + x / (111195 * Math.cos(rad(3.15))) });
function go(fn, sec, { acc = 6, noise = 2, every = 1, c = C.run(), t0 = 0 } = {}) { const ev = {}; let nx = 0, ny = 0; for (let s = 0; s <= sec; s += every) { nx = nx * 0.9 + gs() * noise * 0.44; ny = ny * 0.9 + gs() * noise * 0.44; const p = fn(s); if (!p) continue; const e = c.feed({ ...at(p[0] + nx, p[1] + ny), acc: p[2] || acc, t: t0 + s * 1000 }); if (e) ev[e] = (ev[e] || 0) + 1; } return { m: c.m, sec: c.sec, ev, c }; }
r = go(s => [s * 3, 0], 1000); say('3 km straight run: within 4%', Math.abs(r.m - 3000) < 120, Math.round(r.m)); r = go(s => [60 * Math.cos(s * 2.5 / 60), 60 * Math.sin(s * 2.5 / 60)], 1200); say('3 km around a small park: within 6%', Math.abs(r.m - 3000) < 180, Math.round(r.m));
r = go(() => [0, 0], 1800, { noise: 4, acc: 12 }); say('standing still for 30 minutes: under 100 m', r.m < 100, Math.round(r.m)); r = go(s => [s * 1.3, 0], 1000, { acc: 12 }); say('slow walk still counts', Math.abs(r.m - 1300) < 90, Math.round(r.m)); r = go(s => [s < 300 ? s * 3 : s < 900 ? 900 : 900 + (s - 900) * 3, 0], 1200, { noise: 3, acc: 10 }); say('run, rest 10 minutes, run: the rest adds almost nothing', Math.abs(r.m - 1800) < 110, Math.round(r.m)); r = go(s => [Math.abs((s * 2.5) % 100 - 50), 0], 800); say('back and forth on 50 m: within 12%', Math.abs(r.m - 2000) < 240, Math.round(r.m)); r = go(s => [s * 14, 0], 600); say('driving at 50 km/h: 0', r.m === 0 && r.c.fast, Math.round(r.m));
r = go(s => (s < 300 ? [s * 3, 0] : s < 400 ? [900 + (s - 300) * 14, 0] : [2300 + (s - 400) * 3, 0]), 700); say('run, ride, run: only the running counts', Math.abs(r.m - 1800) < 110, Math.round(r.m));
r = go(s => (s > 300 && s < 600 ? null : [s * 3, 0]), 900); say('screen off for 5 minutes: that part is not counted', Math.abs(r.m - 1800) < 90 && r.c.gaps === 1, Math.round(r.m)); c = C.run(); go(s => [s * 3, 0], 100, { c }); const m0 = c.m; c.brk(); go(s => [300 + 20 + s * 3, 0], 100, { c, t0: 105000 }); say('left the page for a moment: jump not counted', c.m - m0 < 320 && c.m - m0 > 270, Math.round(c.m - m0));
r = go(s => (s === 200 ? [s * 3 + 400, 300] : [s * 3, 0]), 600); say('one wild GPS point: barely matters', Math.abs(r.m - 1800) < 110, Math.round(r.m)); r = go(s => [s * 3, 0, 80], 300); say('weak GPS: nothing counted, says weak', r.m === 0 && r.c.weak);
console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
