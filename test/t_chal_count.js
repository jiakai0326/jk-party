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

// ── 第二批（12-25）：做很快、做很慢、手机晃、人走开、灯暗。规矩：宁可少数并且讲原因，绝对不可以多数 ──
const repsN = (per, lo, n, lead = 1.2) => t => (t < lead || t > lead + per * n ? 172 : 172 - (172 - lo) * (1 - Math.cos(2 * Math.PI * (t - lead) / per)) / 2), cam1 = (f, cam) => t => [lm(body(f(t)), cam ? cam(t) : {})];
function drops(fn, sec, p, o = {}) { return play(t => (rnd() < p ? [] : fn(t)), sec, o); } // 灯暗：有些格认不到人
for (const fps of [10, 15, 30]) { r = play(repsN(0.7, 78, 12), 1.2 + 8.4 + 1.5, { fps }); say('12 very fast ones (0.7 s each), ' + fps + ' pictures a second', fps < 15 ? r.n >= 10 && r.n <= 12 : r.n === 12, r.n + ' ' + JSON.stringify(r.ev)); }
r = play(repsN(12, 72, 3), 1.2 + 36 + 1); say('3 very slow ones (12 s each)', r.n === 3, r.n);
r = play(t => { if (t < 1.2) return 172; const q = (t - 1.2) % 10; return q < 3 ? 172 - 100 * q / 3 : q < 6 ? 72 + 4 * Math.sin(q * 7) : q < 9 ? 72 + 100 * (q - 6) / 3 : 172; }, 31.9); say('slow, resting 3 s at the bottom and wobbling: 3', r.n === 3, r.n + ' ' + JSON.stringify(r.ev));
r = play(t => { if (t < 1.2) return 172; const q = (t - 1.2) % 6; return q < 1 ? 172 - 42 * q : q < 2 ? 130 + 42 * (q - 1) : q < 3.5 ? 172 - 100 * (q - 2) / 1.5 : q < 5 ? 72 + 100 * (q - 3.5) / 1.5 : 172; }, 31.9); say('starts down, comes back, then a full one (x5): 5, the half ones are not counted', r.n === 5, r.n + ' ' + JSON.stringify(r.ev));
const shake = a => t => ({ cx: 0.5 + a * Math.sin(t * 19) + gs() * a * 0.3, floor: 0.62 + a * Math.sin(t * 23 + 1) + gs() * a * 0.3 });
for (const a of [0.01, 0.03]) { r = play(cam1(reps(2, 75), shake(a)), 22); say('phone shaking ' + a * 100 + '% of the picture: still 10', r.n === 10, r.n + ' ' + JSON.stringify(r.ev)); }
for (const a of [0.03, 0.06]) { r = play(cam1(() => 172, shake(a)), 20); say('holding a plank while the phone shakes ' + a * 100 + '%: 0', r.n === 0, r.n); }
r = play(cam1(() => 172, t => ({ floor: 0.62 + 0.08 * Math.sin(t * 3) })), 20); say('plank, phone bobbing up and down: 0', r.n === 0, r.n); r = play(cam1(() => 172, t => ({ scale: 0.23 * (1 + 0.25 * Math.sin(t * 3)) })), 20); say('plank, phone moving nearer and farther: 0', r.n === 0, r.n);
r = play(cam1(reps(2, 75), t => (t > 9.3 ? { cx: 0.6, floor: 0.65 } : {})), 22); say('phone bumped once and slid a little: goes on counting, 10', r.n === 10, r.n + ' ' + JSON.stringify(r.ev));
r = play(t => (t > 9.2 ? [] : cam1(reps(2, 75))(t)), 22); say('phone falls over after 4: stays 4', r.n === 4, r.n);
{ const dn = t => (t < 1.2 ? 172 : t < 2.2 ? 172 - 97 * (t - 1.2) : 75); let q = play(dn, 3); q = play(cam1(() => 172, () => ({ cx: 0.3 })), 5, { c: q.c, t0: q.t }); say('down, then straight arms somewhere else in the picture (someone else): 0', q.n === 0, q.n);
  q = play(dn, 3); q = play(() => [], 3, { c: q.c, t0: q.t }); q = play(() => 172, 5, { c: q.c, t0: q.t }); say('down, walked out for 3 s, back in a plank: 0', q.n === 0, q.n);
  const walk = t => [lm({ sh: [0, 1.4], hip: [0.02, 0.9], kn: [0, 0.5], an: [0, 0.08], el: [0.1, 1.1], wr: [0.15, 0.85] }, { floor: 0.95, scale: 0.5 * W / H, cx: 0.5 + t * 0.2 })]; q = play(reps(2, 75), 11.2); const c2 = q.c; q = play(walk, 3, { c: c2, t0: q.t }); q = play(() => [], 6, { c: c2, t0: q.t }); q = play(walk, 2, { c: c2, t0: q.t }); q = play(reps(2, 75), 11.8, { c: c2, t0: q.t }); say('5, gets up and walks out, comes back, 5 more: 10', q.n === 10, q.n); }
r = drops(cam1(repsN(2, 75, 10, 3), () => ({ noise: 0.008, vis: 0.7 })), 3 + 20 + 1, 0.1); say('a bit dark (shaky points, 1 picture in 10 lost): 9 or 10', r.n >= 9 && r.n <= 10, r.n + ' ' + JSON.stringify(r.ev) + ' ' + r.c.hint);
for (const nz of [0.012, 0.018]) { r = drops(cam1(repsN(2, 75, 10, 3), () => ({ noise: nz, vis: 0.6 })), 24, 0.25); say('dark (noise ' + nz + '): never more than done', r.n <= 10, r.n + ' ' + r.c.hint);
  for (const [nm, f] of [['plank', () => 172], ['near the top', t => (t < 1.5 ? 172 : 150)], ['half-way', t => (t < 1.5 ? 172 : t < 2.5 ? 172 - 52 * (t - 1.5) : 120)], ['the bottom', t => (t < 1.5 ? 172 : t < 2.5 ? 172 - 97 * (t - 1.5) : 75)]]) { let tot = 0, dark = 0; for (let i = 0; i < 4; i++) { r = drops(cam1(f, () => ({ noise: nz, vis: 0.6 })), 30, i * 0.13); tot += r.n; dark += r.c.hint === 'dark'; } say('dark (noise ' + nz + '), not moving at ' + nm + ' for 2 minutes: 0', tot === 0, tot + ' dark ' + dark); } }
r = play(cam1(() => 172, () => ({ noise: 0.02, vis: 0.6 })), 20); say('very dark: says to turn on the light', r.n === 0 && r.c.hint === 'dark', r.n + ' ' + r.c.hint);

// ── 第三批（12-25 晚上）：离太远、没伸直要讲、手机省电（不用每一格都认）──
{ let more = 0, quiet = 0, good = 0; for (const sc of [0.13, 0.12, 0.1, 0.09, 0.08]) for (let i = 0; i < 4; i++) { const c = C.push(), h = {}, f = repsN(2, 75, 10, 1.5); r = play(t => { h[c.hint] = 1; return [lm(body(f(t)), { scale: sc })]; }, 23, { c }); if (r.n > 10) more++; if (sc > 0.11) good += r.n >= 9; else if (r.n < 9 && !h.far) quiet++; } say('far away: never more than done; when it is too far to count it says come closer', !more && !quiet && good >= 7, [more, quiet, good].join()); }
r = play(t => (t < 1.5 ? 172 : 152 - 72 * (1 - Math.cos(Math.PI * (t - 1.5))) / 2), 21.5); say('comes up but never quite straight: 0, and it says so (not silent)', r.n === 0 && r.ev.lock >= 8, JSON.stringify(r.ev));
function saver(per, n) { const c = C.push(), f = repsN(per, 76, n); let t = 0, k = 0; while (t < (1.2 + per * n + 1.5) * 1000) { c.feed([lm(body(f(t / 1000)))], W, H, t); k++; t += Math.ceil((c.wait + 1) / 16.67) * 16.67; } return { n: c.n, fps: k / t * 1000 }; } // 照 wait 说的间隔认
for (const [per, n] of [[0.8, 14], [1, 12], [2, 10], [4, 5]]) { let ok = 1, hi = 0; for (let i = 0; i < 5; i++) { const q = saver(per, n); if (q.n > n || q.n < n - (per < 1 ? 1 : 0)) ok = 0; hi = Math.max(hi, q.fps); } say(n + ' push-ups of ' + per + ' s with the battery-saving rate: all counted', ok && hi <= (per < 1.2 ? 21 : 14), 'at most ' + hi.toFixed(1) + ' pictures a second'); }
{ const c = C.push(); for (let t = 0; t < 5000; t += 120) c.feed([], W, H, t); say('nobody there: looks only 8 times a second', c.wait >= 120, c.wait); }

// 🏃 跑步
const at = (x, y) => ({ lat: 3.15 + y / 111195, lon: 101.7 + x / (111195 * Math.cos(rad(3.15))) });
function go(fn, sec, { acc = 6, noise = 2, every = 1, c = C.run(), t0 = 0 } = {}) { const ev = {}; let nx = 0, ny = 0; for (let s = 0; s <= sec; s += every) { nx = nx * 0.9 + gs() * noise * 0.44; ny = ny * 0.9 + gs() * noise * 0.44; const p = fn(s); if (!p) continue; const e = c.feed({ ...at(p[0] + nx, p[1] + ny), acc: p[2] || acc, t: t0 + s * 1000 }); if (e) ev[e] = (ev[e] || 0) + 1; } return { m: c.m, sec: c.sec, ev, c }; }
r = go(s => [s * 3, 0], 1000); say('3 km straight run: within 4%', Math.abs(r.m - 3000) < 120, Math.round(r.m)); r = go(s => [60 * Math.cos(s * 2.5 / 60), 60 * Math.sin(s * 2.5 / 60)], 1200); say('3 km around a small park: within 6%', Math.abs(r.m - 3000) < 180, Math.round(r.m));
r = go(() => [0, 0], 1800, { noise: 4, acc: 12 }); say('standing still for 30 minutes: under 100 m', r.m < 100, Math.round(r.m)); r = go(s => [s * 1.3, 0], 1000, { acc: 12 }); say('slow walk still counts', Math.abs(r.m - 1300) < 90, Math.round(r.m)); r = go(s => [s < 300 ? s * 3 : s < 900 ? 900 : 900 + (s - 900) * 3, 0], 1200, { noise: 3, acc: 10 }); say('run, rest 10 minutes, run: the rest adds almost nothing', Math.abs(r.m - 1800) < 110, Math.round(r.m)); r = go(s => [Math.abs((s * 2.5) % 100 - 50), 0], 800); say('back and forth on 50 m: within 12%', Math.abs(r.m - 2000) < 240, Math.round(r.m)); r = go(s => [s * 14, 0], 600); say('driving at 50 km/h: 0', r.m === 0 && r.c.fast, Math.round(r.m));
r = go(s => (s < 300 ? [s * 3, 0] : s < 400 ? [900 + (s - 300) * 14, 0] : [2300 + (s - 400) * 3, 0]), 700); say('run, ride, run: only the running counts', Math.abs(r.m - 1800) < 110, Math.round(r.m));
r = go(s => (s > 300 && s < 600 ? null : [s * 3, 0]), 900); say('screen off for 5 minutes: that part is not counted', Math.abs(r.m - 1800) < 90 && r.c.gaps === 1, Math.round(r.m)); c = C.run(); go(s => [s * 3, 0], 100, { c }); const m0 = c.m; c.brk(); go(s => [300 + 20 + s * 3, 0], 100, { c, t0: 105000 }); say('left the page for a moment: jump not counted', c.m - m0 < 320 && c.m - m0 > 270, Math.round(c.m - m0));
r = go(s => (s === 200 ? [s * 3 + 400, 300] : [s * 3, 0]), 600); say('one wild GPS point: barely matters', Math.abs(r.m - 1800) < 110, Math.round(r.m)); r = go(s => [s * 3, 0, 80], 300); say('weak GPS: nothing counted, says weak', r.m === 0 && r.c.weak);
// 坐车会停红绿灯、塞车：慢的那几段也不算；下车再跑要接着算
const path = v => { const X = [0]; for (let i = 1; i <= 4000; i++) X[i] = X[i - 1] + v(i); return s => [X[Math.floor(s)], 0]; }, city = s => { const q = s % 90; return q < 12 ? q * 14 / 12 : q < 52 ? 14 : q < 60 ? 14 * (60 - q) / 8 : 0; };
r = go(path(city), 1200); say('20 minutes in a car with red lights: under 60 m', r.m < 60, Math.round(r.m)); r = go(path(s => 4 + 4 * Math.sin(s / 12)), 1200); say('20 minutes in a traffic jam: under 100 m', r.m < 100, Math.round(r.m));
r = go(path(s => (s < 600 || s > 1200 ? 3 : city(s - 600))), 1800); say('run, ride with red lights, run: only the running, within 4%', Math.abs(r.m - 3600) < 144, Math.round(r.m));
r = go(path(s => (s % 180 < 120 ? 3 : 0)), 1200); say('running with red lights, 1 minute each: within 4%', Math.abs(r.m - 2520) < 100, Math.round(r.m)); r = go(s => [s * 3, s % 30 === 7 ? 60 : 0], 1000); say('GPS jumps 60 m every 30 s: within 4%', Math.abs(r.m - 3000) < 120, Math.round(r.m));
r = go(() => [0, 0], 3600, { noise: 8, acc: 20 }); say('phone left on a table indoors for an hour (weak GPS): under 600 m', r.m < 600, Math.round(r.m));
console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
