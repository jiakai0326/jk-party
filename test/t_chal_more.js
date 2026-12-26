// 🦵🧱 深蹲、平板撑数得准不准：用算出来的骨架（不用真人照片）。印一张表：做了几下、数了几下、多算、漏算。node test/t_chal_more.js
// 规矩跟俯卧撑一样：宁可少数并且讲原因，绝对不可以多数。最后一段把门槛放松，证明这份测试会红。
const C = require('../src/chal_count.js'), { squat, shoot, plank, lm, body } = require('./chal_pose'); let bad = 0;
const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
let sd = 5; const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647, gs = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(6.2832 * rnd());
// 跟手机一样：照 c.wait 等多久才看下一张；fps 有写就固定
function play(c, fn, sec, { W = 216, H = 288, t0 = 0, fps = 0 } = {}) { const ev = {}; let t = t0, k = 0; while (t < t0 + sec * 1000) { const e = c.feed(fn((t - t0) / 1000), W, H, t); if (e) ev[e] = (ev[e] || 0) + 1; k++; t += (fps ? 1000 / fps : Math.ceil((c.wait + 1) / 16.67) * 16.67) * (0.95 + rnd() * 0.1); } return { n: c.n, ev, c, t, fps: k / sec }; }
const reps = (per, lo, n = 99, lead = 1.5) => t => (t < lead || t > lead + per * n ? 88 : 88 - (88 - lo) * (1 - Math.cos(2 * Math.PI * (t - lead) / per)) / 2);
const SQ1 = (f, p = {}, c = {}) => t => [shoot(squat(f(t), p), { gs, ...c })], PL1 = (p = {}, c = {}) => t => [lm(plank(typeof p === 'function' ? p(t) : p), { W: 288, H: 288, gs, scale: 0.27, floor: 0.6, noise: 0.004, ...c })];
const passer = (t, z, own) => { const q = t % 6, x = -2.5 + 0.9 * q, a = 0.35 * Math.sin(t * 6), P = squat(88, { yaw: 90 }); for (const n in P) { const s = n.slice(-1) === '1' ? 1 : -1; if (/^(kn|an)/.test(n)) P[n][0] += 0.42 * Math.sin(a * s) * (n[0] === 'k' ? 1 : 2); P[n][0] += x; P[n][2] += z; } const p = shoot(P, { gs }); return Math.abs(x) < 0.3 && z > 0 ? [p] : [own, p].sort(() => rnd() - 0.5); }; // 有人走过；走到前面会挡住

const T = []; // [运动, 场面, 做了, 数了, 多算, 漏算]
const row = (k, nm, did, get, lim, n = 5) => { let sum = 0, over = 0, under = 0, hint = '', fps = 0; for (let i = 0; i < n; i++) { const r = get(i); sum += r.n; over += Math.max(0, r.n - did); under += Math.max(0, did - r.n); hint = r.c.hint; fps = Math.max(fps, r.fps); } T.push([k, nm, did * n, sum, over, under]); say(`${k} ${nm}: did ${did * n}, counted ${sum}, over ${over}, under ${under}`, over === 0 && under <= lim, hint); return { hint, fps }; };
const V = [[0, {}], [45, {}], [90, { far: 0.4 }], [30, { ch: 0.05 }], [90, { far: 0.4, ch: 1 }]]; // 五个角度：正面、斜、侧面、放地上、放高
const sq = (f, sec, o = {}) => i => play(C.squat(), SQ1(f, { yaw: V[i][0], ...o.p }, { ...V[i][1], ...o.c }), sec, o);

// ── 深蹲 ──
row('squat', 'normal, 2 s each, five camera positions', 10, sq(reps(2, 0, 10), 23), 0);
row('squat', 'fast, 1 s each', 15, sq(reps(1, 0, 15), 18), 1); row('squat', 'very fast, 0.8 s each', 15, sq(reps(0.8, 0, 15), 15), 5);
row('squat', 'slow, 6 s each', 5, sq(reps(6, 0, 5), 33), 0); row('squat', 'landscape phone', 10, i => play(C.squat(), SQ1(reps(2, 0, 10), { yaw: V[i][0] }, { ...V[i][1], W: 288, H: 216, D: 2.6 }), 23, { W: 288, H: 216 }), 0);
row('squat', 'half way only (30 degrees too high)', 0, sq(reps(2, 30, 10), 23), 0); { const r = play(C.squat(), SQ1(reps(2, 35, 10)), 23); say('half squats: says "lower"', r.ev.half >= 8 && r.c.hint === 'low', JSON.stringify(r.ev)); }
row('squat', 'stays low, never stands up', 0, sq(t => (t < 1.5 ? 88 : 20 - 25 * Math.sin((t - 1.5) * 3)), 20), 0);
row('squat', '5, walks out for 4 s, 5 more', 10, i => { const c = C.squat(), f = SQ1(reps(2, 0, 5), { yaw: V[i][0] }, V[i][1]); let r = play(c, f, 12.2); r = play(c, () => [], 4, { t0: r.t }); return play(c, f, 13, { t0: r.t }); }, 0);
row('squat', 'someone walks behind', 10, i => play(C.squat(), t => passer(t + i, -0.8, SQ1(reps(2, 0, 10))(t)[0]), 23), 4); row('squat', 'someone walks in front and hides you', 10, i => play(C.squat(), t => passer(t + i, 0.6, SQ1(reps(2, 0, 10))(t)[0]), 23), 20);
row('squat', 'only someone walking past', 0, i => play(C.squat(), t => passer(t + i, 0, SQ1(() => 88)(t)[0]), 24), 0);
row('squat', 'a bit dark (points shake 0.8%, 1 in 10 lost)', 10, i => play(C.squat(), t => (rnd() < 0.1 ? [] : SQ1(reps(2, 0, 10), { yaw: V[i][0] }, { ...V[i][1], noise: 0.008, vis: 0.7 })(t)), 23), 5);
row('squat', 'dark (1.2%, 1 in 4 lost)', 10, i => play(C.squat(), t => (rnd() < 0.25 ? [] : SQ1(reps(2, 0, 10), { yaw: V[i][0] }, { ...V[i][1], noise: 0.012, vis: 0.6 })(t)), 23), 50);
row('squat', 'dark, standing still for a minute', 0, i => play(C.squat(), SQ1(() => 88, { yaw: V[i][0] }, { ...V[i][1], noise: [0.008, 0.012, 0.015, 0.018, 0.022][i], vis: 0.6 }), 60), 0);
row('squat', 'dark, half squats', 0, i => play(C.squat(), SQ1(reps(2, 40, 29), { yaw: V[i][0] }, { ...V[i][1], noise: [0.008, 0.01, 0.012, 0.015, 0.018][i], vis: 0.6 }), 60), 0);
row('squat', 'camera cut for 0.5 s', 10, sq0 => play(C.squat(), t => (t > 6 && t < 6.5 ? [] : SQ1(reps(2, 0, 10))(t)), 23), 5); row('squat', 'camera stops for 5 s after 4', 4, () => { const c = C.squat(); const r = play(c, SQ1(reps(2, 0, 4)), 9.6); return play(c, SQ1(() => 88), 8, { t0: r.t + 5000 }); }, 0);
row('squat', 'camera cut at the bottom, comes back standing', 0, () => { const c = C.squat(); let r = play(c, SQ1(t => (t < 1.5 ? 88 : Math.max(0, 88 - 88 * (t - 1.5)))), 3.2); return play(c, SQ1(() => 88), 6, { t0: r.t + 3000 }); }, 0);
row('squat', 'lunges', 0, sq(t => (t < 1.5 ? 88 : 50 - 38 * Math.cos((t - 1.5) * 3)), 25, { p: { split: 0.35 } }), 0);
row('squat', 'marching, knees up', 0, i => play(C.squat(), t => [shoot(squat(88, { yaw: V[i][0], lift: t < 1.5 ? 0 : 45 - 45 * Math.cos(t * 5) }), { gs, ...V[i][1] })], 25), 0); row('squat', 'bending over to touch the toes', 0, i => play(C.squat(), t => [shoot(squat(88, { yaw: V[i][0], bow: t < 1.5 ? 0 : 60 - 60 * Math.cos((t - 1.5) * 3) }), { gs, ...V[i][1] })], 25), 0);
row('squat', 'jumping', 0, i => play(C.squat(), t => { const P = squat(88, { yaw: V[i][0] }), j = t < 1.5 ? 0 : Math.max(0, 0.35 * Math.sin((t - 1.5) * 8)); for (const n in P) P[n][1] += j; return [shoot(P, { gs, ...V[i][1] })]; }, 20), 0);
row('squat', 'phone shaking 3%', 10, () => play(C.squat(), t => [shoot(squat(reps(2, 0, 10)(t)), { gs, sx: 0.03 * Math.sin(t * 19), sy: 0.03 * Math.sin(t * 23 + 1) })], 23), 3); row('squat', 'standing, phone shaking 6%', 0, () => play(C.squat(), t => [shoot(squat(88), { gs, sx: 0.06 * Math.sin(t * 19), sy: 0.06 * Math.sin(t * 23 + 1) })], 23), 0);
{ const r = play(C.squat(), SQ1(reps(2, 0, 10), {}, { D: 5 }), 23), q = play(C.squat(), SQ1(reps(2, 0, 10), {}, { hide: [25, 26, 27, 28] }), 23); say('too far: 0 and says "too far"', r.n === 0 && r.c.hint === 'far', r.c.hint); say('legs not in the picture: 0 and says so', q.n === 0 && q.c.hint === 'body', q.c.hint); }

// ── 平板撑（秒）──
const pl = (p, sec, c = {}) => () => play(C.plank(), PL1(p, c), sec, { W: 288 }), ARM = [['el', 1, 0], ['el', -1, 30], ['wr', 1, 0], ['wr', -1, 30], ['el', 1, 45]];
row('plank', 'normal 30 s: elbows or hands, left or right', 30, i => play(C.plank(), PL1({ arm: ARM[i][0], dir: ARM[i][1], yaw: ARM[i][2] }), 30.9, { W: 288 }), 5); row('plank', '2 minutes', 120, pl({}, 120.9), 5);
for (const [nm, p, h] of [['belly sags', { hip: -0.16 }, 'sag'], ['hips too high', { hip: 0.24 }, 'high'], ['one knee down', { knee: 1 }, 'knee'], ['both knees down', { knee: 2 }, 'knee'], ['lies down', { lie: 1 }, 'low']]) {
  row('plank', `10 s good, then ${nm}`, 10, i => play(C.plank(), PL1(t => ({ arm: h === 'low' ? 'el' : ARM[i][0], ...(t < 10.7 ? {} : p) })), 25, { W: 288 }), 5); const c = C.plank(), r = play(c, PL1(t => (t < 5 ? {} : p)), 12, { W: 288 }); say(`${nm}: stops and says why`, r.ev.stop === 1 && c.hint === h && c.st === 'off', c.hint);
  const q = play(C.plank(), PL1(p), 15, { W: 288 }); say(`${nm} from the start: 0 s`, q.n === 0, q.n + ' ' + q.c.hint);
}
row('plank', '10.4 s, walks away 5 s, 10.4 s more (20.8 s = 20)', 20, () => { const c = C.plank(); let r = play(c, PL1({}), 10.4, { W: 288 }); r = play(c, () => [], 5, { W: 288, t0: r.t }); return play(c, PL1({}), 10.4, { W: 288, t0: r.t }); }, 5);
row('plank', 'someone walks past behind', 30, i => play(C.plank(), t => passer(t + i, -0.8, PL1({})(t)[0]), 30.9, { W: 288 }), 5); row('plank', 'someone walks in front and hides you', 30, i => play(C.plank(), t => passer(t + i, 0.6, PL1({})(t)[0]), 30.9, { W: 288 }), 40);
row('plank', 'a bit dark (0.8%, 1 in 10 lost)', 30, () => play(C.plank(), t => (rnd() < 0.1 ? [] : PL1({}, { noise: 0.008, vis: 0.7 })(t)), 30.9, { W: 288 }), 15); row('plank', 'dark (1.2%, 1 in 4 lost)', 30, () => play(C.plank(), t => (rnd() < 0.25 ? [] : PL1({}, { noise: 0.012, vis: 0.6 })(t)), 30.9, { W: 288 }), 150);
for (const [nm, p] of [['belly sagging', { hip: -0.16 }], ['hips high', { hip: 0.24 }], ['on the knees', { knee: 2 }]]) row('plank', `dark, ${nm} for a minute`, 0, i => play(C.plank(), PL1(p, { noise: [0.006, 0.008, 0.01, 0.012, 0.015][i], vis: 0.6 }), 60, { W: 288 }), 0);
row('plank', 'camera stops for 5 s in the middle', 20, () => { const c = C.plank(); const r = play(c, PL1({}), 10.4, { W: 288 }); return play(c, PL1({}), 10.4, { W: 288, t0: r.t + 5000 }); }, 5);
{ const f = [['standing', () => [shoot(squat(88), { gs })]], ['nobody there', () => []], ['on hands and knees', () => [lm({ sh: [0, 0.55], el: [0, 0.3], wr: [0, 0.04], hip: [-0.5, 0.5], kn: [-0.5, 0.05], an: [-0.9, 0.08] }, { W: 288, H: 288, gs, scale: 0.3 })]], ['phone in front of the head', PL1({ yaw: 80 })]]; for (const [nm, g] of f) { const r = play(C.plank(), g, 20, { W: 288 }); say('plank, ' + nm + ': 0 s', r.n === 0, r.c.hint); } }

// ── 手机热：一秒看几张，不可以比俯卧撑多 ──
{ const pu = t => [lm(body(t < 1.2 ? 172 : 123 + 49 * Math.cos(2 * Math.PI * (t - 1.2) / 2)), { W: 162, H: 288, gs })], a = play(C.push(), pu, 40, { W: 162 }).fps, b = play(C.squat(), SQ1(reps(2, 0)), 40).fps, c = play(C.plank(), PL1({}), 40, { W: 288 }).fps, d = play(C.squat(), () => [], 20).fps, e = play(C.plank(), () => [], 20).fps, z = play(C.push(), () => [], 20).fps;
  say('looks a second: squat not more than push-ups, plank less than half', b <= a * 1.03 && c <= a / 2, `push ${a.toFixed(1)}, squat ${b.toFixed(1)}, plank ${c.toFixed(1)}`); say('nobody there: not more than push-ups', d <= z * 1.03 && e <= z * 1.03, [z, d, e].map(x => x.toFixed(1)).join()); }

// ── 这份测试会红吗：把门槛放松，上面的场面就要数错 ──
const lunge = () => [0.05, 0.3, 0.6, 1, 1.4].reduce((s, ch) => s + play(C.squat(), SQ1(t => (t < 1.5 ? 88 : 50 - 38 * Math.cos((t - 1.5) * 3)), { split: 0.35 }, { ch }), 40).n, 0);
const mut = (o, ch, f) => { const old = { ...o }; Object.assign(o, ch); const n = f(); Object.assign(o, old); return n; };
say('RED CHECK squat depth loosened: half squats would count', mut(C.SQ, { DOWN: 0.8, DROP: 0.1, HIP: 0.05 }, () => play(C.squat(), SQ1(reps(2, 30, 10)), 23).n) > 0); say('RED CHECK squat "both knees level" off: lunges would count', mut(C.SQ, { EVEN: 9 }, lunge) > 0 && lunge() === 0);
say('RED CHECK plank sag limit off: a sagging belly would count', mut(C.PK, { SAG: 9 }, () => play(C.plank(), PL1({ hip: -0.16 }), 15, { W: 288 }).n) > 5); say('RED CHECK plank knee limit off: one knee down would count', mut(C.PK, { KNEE: 9 }, () => play(C.plank(), PL1({ knee: 1 }), 15, { W: 288 }).n) > 5); say('RED CHECK plank gap limit off: time while the camera is off would count', mut(C.PK, { GAP_MS: 1e9, LOSE_MS: 1e9 }, () => { const c = C.plank(); play(c, t => (t > 5 && t < 9 ? [] : PL1({})(t)), 15, { W: 288 }); return c.n; }) > 12);
for (const k of ['squat', 'plank']) { const L = T.filter(r => r[0] === k), s = i => L.reduce((a, r) => a + r[i], 0); console.log(`TOTAL ${k}: did ${s(2)}, counted ${s(3)}, over ${s(4)}, under ${s(5)}`); }
console.log(bad ? 'FAILED ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
