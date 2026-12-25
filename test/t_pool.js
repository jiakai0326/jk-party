// 🎱 8 球 / 🔴 斯诺克（2026-12-22 加）
// 第一段（不用浏览器，直接在 node 里跑 src/g_pool.js 上半段）：物理（能量不会变多、没有 NaN、最大力开球很多角度都不会穿出去 / 叠在一起、同一杆算两次一样、高杆 / 低杆 / 塞、袋口）、
//   两个游戏每一条犯规和输赢、斯诺克彩球放回去 / 清彩球顺序 / 打平决胜 / 自由球、电脑三个等级都能打完一整局。
// 第二段（浏览器）：一个人对电脑（不用网络）、手指拖着瞄准 + 拉力度条出杆、白球可以拖、按钮不挡字（直 / 横）、两台手机 20 杆（有延迟）每一杆停的位置一模一样、
//   旁边看的人看到瞄准线、出杆的人掉线 → 电脑帮打、计时、认输、结果记分、✈️ 离线打完一整局。
const fs = require('fs'), path = require('path');
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const NAMES = ['TQ', 'tqT', 'tqRack8', 'tqRackSn', 'tqSimNew', 'tqStep', 'tqRun', 'tqEnergy', 'tqCast', 'tqSpotOk', 'tqJudge', 'tqForce', 'tqTargets', 'tqNewGame', 'tqPlay', 'tqBotShot', 'tqShooter', 'tqLayOf', 'tqSnookered', 'tqRespot', 'tqSnPts', 'tqMine8'];
const E = (() => { const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'g_pool.js'), 'utf8'); return new Function(src.slice(0, src.indexOf('// ── tq:ui ──')) + '\nreturn {' + NAMES.join(',') + '};')(); })();
const { TQ, tqT, tqRack8, tqRackSn, tqSimNew, tqStep, tqRun, tqEnergy, tqCast, tqSpotOk, tqJudge, tqForce, tqTargets, tqNewGame, tqPlay, tqBotShot, tqShooter, tqLayOf, tqSnookered, tqRespot, tqSnPts, tqMine8 } = E;
let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const P8 = tqT('pool8'), SN = tqT('snooker');
const dir = a => ({ dx: Math.cos(a), dy: Math.sin(a) });
// 停下来的球：都在台面里、没有压到库边 / 袋口、两两不叠
function restOk(T, lay) {
  const R = T.R, bad = [];
  for (let i = 0; i < lay.length; i++) { const p = lay[i]; if (!p) continue;
    if (!(p[0] === p[0] && p[1] === p[1])) bad.push('nan ' + i);
    if (p[0] < -R || p[0] > T.L + R || p[1] < -R || p[1] > T.W + R) bad.push('out ' + i);
    for (const s of T.segs) { const u = (p[0] - s.ax) * s.tx + (p[1] - s.ay) * s.ty, d = (p[0] - s.ax) * s.nx + (p[1] - s.ay) * s.ny; if (u >= 0 && u <= s.len && d < R - 1e-6 && d > -R) bad.push('in rail ' + i); }
    for (const c of T.circs) if (Math.hypot(p[0] - c.x, p[1] - c.y) < R + c.r - 1e-6) bad.push('in jaw ' + i);
    for (const k of T.pk) if (Math.hypot(p[0] - k.x, p[1] - k.y) < k.r) bad.push('in pocket ' + i);
    for (let j = i + 1; j < lay.length; j++) { const q = lay[j]; if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 2 * R - 1e-6) bad.push('overlap ' + i + '/' + j); } }
  return bad;
}
function physics() {
  console.log('── 物理 ──');
  // 1) 能量：每一步都不会变多
  { let worst = 0, steps = 0, nan = 0;
    for (const T of [P8, SN]) for (let k = 0; k < 10; k++) { const lay = T.sn ? tqRackSn(T, 15) : tqRack8(T, rnd), c = lay[0], a = (rnd() - 0.5) * 0.5, S = tqSimNew(T, lay, { cx: c[0], cy: c[1], ...dir(a), v: T.vmax * (0.3 + 0.7 * rnd()), a: rnd() * 2 - 1, b: rnd() * 2 - 1 }); let e0 = tqEnergy(S);
      while (!S.done) { tqStep(S); const e1 = tqEnergy(S); if (e1 !== e1) nan++; worst = Math.max(worst, (e1 - e0) / (e0 + 1)); e0 = e1; steps++; } }
    say('energy never increases (20 shots with spin, every step)', worst <= 1e-9 && !nan, `steps ${steps}, worst rise ${worst.toExponential(2)}`); }
  // 2) 最大力开球，很多角度 / 位置 / 塞：没有 NaN、没有穿出去、停下来不叠、都在时间内自己停
  for (const T of [P8, SN]) { let bad = [], oob = 0, nan = 0, tmax = 0, n = 0, pots = 0;
    for (let k = 0; k < 80; k++) { const lay = T.sn ? tqRackSn(T, [15, 10, 6][k % 3]) : tqRack8(T, rnd); let cx, cy; do { cx = T.sn ? T.bx - rnd() * T.dr : T.R + rnd() * (T.bx - T.R); cy = T.sn ? T.W / 2 + (rnd() * 2 - 1) * T.dr : T.R + rnd() * (T.W - 2 * T.R); } while (!tqSpotOk(T, lay, cx, cy, T.sn ? 3 : 2, 0));
      const tgt = lay[1 + Math.floor(rnd() * 15)] || lay[1], a = Math.atan2(tgt[1] - cy, tgt[0] - cx) + (k % 4 === 0 ? (rnd() - 0.5) * 2.5 : (rnd() - 0.5) * 0.08);
      const r = tqRun(T, lay, { cx, cy, ...dir(a), v: T.vmax, a: k % 5 === 1 ? 1 : k % 5 === 2 ? -1 : 0, b: k % 7 === 3 ? 1 : k % 7 === 4 ? -1 : 0 }); n++; oob += r.oob; if (r.bad) nan++; tmax = Math.max(tmax, r.time); pots += r.pots.length; bad = bad.concat(restOk(T, r.lay)); }
    say(`${T.kind}: ${n} full-power breaks: no NaN, nothing leaves except through a pocket`, !nan && !oob, `potted ${pots}`);
    say(`${T.kind}: balls at rest are on the table and never overlap`, bad.length === 0, bad.slice(0, 4).join(', '));
    say(`${T.kind}: every shot stops by itself`, tmax < TQ.T_MAX - 1, `longest ${tmax.toFixed(1)}s`); }
  // 3) 最大力打贴库的球、贴在一起的球：不会穿过去
  { let oob = 0, bad = [];
    for (let k = 0; k < 60; k++) { const T = k % 2 ? SN : P8, R = T.R, lay = new Array(T.sn ? 22 : 16).fill(0); lay[1] = [T.L - R, T.W * (0.2 + 0.6 * rnd())]; lay[2] = [lay[1][0] - 2 * R, lay[1][1]]; lay[3] = [T.L * 0.5 + 200 * rnd(), R]; lay[4] = [R, R + T.cm + 300 * rnd()];
      const t = lay[1 + (k % 4)], cx = T.L * 0.3, cy = T.W * (0.3 + 0.4 * rnd()), r = tqRun(T, lay, { cx, cy, ...dir(Math.atan2(t[1] - cy, t[0] - cx) + (rnd() - 0.5) * 0.02), v: T.vmax, a: 0, b: 0 }); oob += r.oob; bad = bad.concat(restOk(T, r.lay)); }
    say('full power into balls frozen on the cushion / each other: no tunnelling, no overlap', !oob && !bad.length, bad.slice(0, 3).join(',')); }
  // 4) 同一杆算两次（一次一步一步、一次一口气）结果一模一样
  { const lay = tqRack8(P8, rnd), sh = { cx: 400, cy: 480, ...dir(0.03), v: P8.vmax, a: 0.4, b: -0.3 }, r1 = tqRun(P8, lay, sh), S = tqSimNew(P8, lay, sh); let g = 0; while (!S.done && g++ < 1e5) tqStep(S);
    say('same shot computed twice gives the identical layout (every digit)', JSON.stringify(r1.lay) === JSON.stringify(tqLayOf(S.B)) && JSON.stringify(r1.pots) === JSON.stringify(S.pots)); }
  // 5) 高杆跟、低杆缩、中杆停在附近；塞：吃库往那一边偏
  { const lay = new Array(16).fill(0); lay[0] = [400, 500]; lay[1] = [750, 500]; const end = b => tqRun(P8, lay, { cx: 400, cy: 500, dx: 1, dy: 0, v: 1400, a: 0, b }).lay[0][0], hit = 750 - 2 * P8.R, f = end(0.8), s = end(-0.25), d = end(-0.8);
    say('follow goes forward, draw comes back, stun stays near', f > hit + 200 && d < hit - 80 && Math.abs(s - hit) < 60, `contact at ${hit}: follow ${f.toFixed(0)}, stun ${s.toFixed(0)}, draw ${d.toFixed(0)}`);
    const one = new Array(16).fill(0); one[0] = [700, 500]; const side = a => tqRun(P8, one, { cx: 700, cy: 500, dx: 1, dy: 0, v: 2600, a, b: 0 }).lay[0][1];
    say('side spin: right spin comes off the cushion to the right, left to the left, none straight back', side(0.8) > 560 && side(-0.8) < 440 && Math.abs(side(0) - 500) < 1, [side(0.8), side(0), side(-0.8)].map(v => v.toFixed(0)).join(' / ')); }
  // 6) 袋：正对着进；沿着库边滚进角袋；打在袋口旁边的库边不进；太斜打中袋会弹出来
  { const L = n => new Array(n).fill(0); let lay = L(16); lay[0] = [400, 400]; lay[1] = [200, 200]; let r = tqRun(P8, lay, { cx: 400, cy: 400, dx: -Math.SQRT1_2, dy: -Math.SQRT1_2, v: 1500, a: 0, b: 0 });
    say('straight pot into a corner', r.pots.length === 1 && r.pots[0][0] === 1 && r.pots[0][1] === 0);
    lay = L(16); lay[0] = [1000, 600]; lay[1] = [1000, 300]; r = tqRun(P8, lay, { cx: 1000, cy: 600, dx: 0, dy: -1, v: 1500, a: 0, b: 0 }); say('straight pot into a side pocket', r.pots.length === 1 && r.pots[0][1] === 4);
    lay = L(16); lay[0] = [800, P8.R + 0.01]; r = tqRun(P8, lay, { cx: 800, cy: P8.R + 0.01, dx: -1, dy: 0, v: 1200, a: 0, b: 0 }); say('ball rolling along the cushion drops in the corner', r.pots.length === 1 && r.pots[0][1] === 0);
    lay = L(16); lay[0] = [600, 500]; r = tqRun(P8, lay, { cx: 600, cy: 500, ...dir(Math.atan2(-500, 1000 - 4.5 * P8.R - 600)), v: 1500, a: 0, b: 0 }); say('hitting the cushion beside a pocket does not pot', r.pots.length === 0 && r.cush === 0 && r.lay[0]);
    lay = L(16); lay[0] = [300, P8.R * 2.2]; r = tqRun(P8, lay, { cx: 300, cy: P8.R * 2.2, ...dir(Math.atan2(-P8.R * 2.2, 1000 - 300 + P8.R)), v: 2500, a: 0, b: 0 }); say('side pocket from a very flat angle rattles out', r.pots.length === 0, JSON.stringify(r.pots));
    lay = L(22); lay[0] = [600, 600]; lay[1] = [300, 300]; r = tqRun(SN, lay, { cx: 600, cy: 600, dx: -Math.SQRT1_2, dy: -Math.SQRT1_2, v: 1500, a: 0, b: 0 }); say('snooker: straight pot into a corner', r.pots.length === 1 && r.pots[0][0] === 1); }
  // 7) 瞄准线说会先碰到的球 = 真的先碰到的球
  { let ok = 0, n = 0; for (let k = 0; k < 40; k++) { const lay = tqRack8(P8, rnd), a = (rnd() - 0.5) * 0.5, c = tqCast(P8, lay, lay[0][0], lay[0][1], Math.cos(a), Math.sin(a)), r = tqRun(P8, lay, { cx: lay[0][0], cy: lay[0][1], ...dir(a), v: 3000, a: 0, b: 0 }); n++; if ((c.k === 'ball' ? c.id : null) === r.first || (c.k !== 'ball' && r.first !== c.id)) ok++; }
    say('guide line predicts the first ball hit', ok === n, `${ok}/${n}`); }
}
// 规则：自己摆一个结果（先碰到谁、谁进了、有没有碰边），看判得对不对
const lay8 = () => { const l = tqRack8(P8, rnd); return l; };
const g8 = (over = {}) => { const g = tqNewGame('pool8', over.sides || [['a'], ['b']], { lv: 1, guide: 2, timer: 0, call: over.call || 0, reds: 15 }, rnd); g.turn = 0; Object.assign(g, { brk: false, hand: 0 }, over); delete g.call; return g; };
const res8 = (g, first, pots, cush = 1) => { const lay = g.b.map(p => (p ? p.slice() : 0)); for (const [id] of pots) lay[id] = 0; return { lay, first, pots, cush, time: 1 }; };
const J = (T, g, res, sh = {}) => { const g2 = JSON.parse(JSON.stringify(g)); tqJudge(T, g2, sh, res); return g2; };
function rules8() {
  console.log('── 8 球规则 ──'); let g, r;
  g = g8({ brk: true, hand: 2 }); r = J(P8, g, res8(g, 5, [[3, 0]])); say('break pots a ball: same player continues, table still open', r.turn === 0 && r.grp == null && !r.fl && !r.brk && r.ph === 'play', r.msg);
  r = J(P8, g, res8(g, 5, [])); say('break pots nothing: other player, table open', r.turn === 1 && r.grp == null && !r.fl, r.msg);
  r = J(P8, g, res8(g, 5, [[0, 2], [3, 1]])); say('break scratch: foul, opponent ball in hand, cue ball back on the table', r.turn === 1 && r.fl === '白球进袋' && r.hand === 1 && !!r.b[0], r.msg);
  r = J(P8, g, res8(g, 5, [[8, 3]])); say('8 potted on the break: put back, nobody wins or loses', r.ph === 'play' && !!r.b[8] && r.win === -1, r.msg);
  g = g8(); r = J(P8, g, res8(g, 11, [[12, 0]])); say('open table: pot a stripe → shooter is stripes, opponent solids, continues', r.grp === 1 && tqMine8(r, 0) === 1 && tqMine8(r, 1) === 0 && r.turn === 0, r.msg);
  r = J(P8, g, res8(g, 3, [])); say('open table: miss → turn passes, still open', r.turn === 1 && r.grp == null && !r.fl, r.msg);
  r = J(P8, g, res8(g, 8, [])); say('open table: hitting the 8 first is a foul', r.fl !== '' && r.hand === 1 && r.turn === 1, r.msg);
  g = g8({ grp: 0 }); r = J(P8, g, res8(g, 12, [])); say('foul: wrong ball first (opponent group)', r.fl === '先碰到的不是自己的球' && r.hand === 1 && r.turn === 1, r.msg);
  r = J(P8, g, res8(g, 8, [])); say('foul: 8 first while own balls remain', /黑 8/.test(r.fl) && r.hand === 1 && r.ph === 'play', r.msg);
  r = J(P8, g, res8(g, 3, [], 0)); say('foul: no ball reaches a cushion after contact', r.fl === '碰到球以后，没有球碰到边' && r.hand === 1 && r.turn === 1, r.msg);
  r = J(P8, g, res8(g, 3, [[3, 1]], 0)); say('a potted ball makes the no-cushion rule not apply', !r.fl && r.turn === 0);
  r = J(P8, g, res8(g, null, [], 0)); say('foul: hit nothing', r.fl === '没有碰到任何球' && r.hand === 1 && r.turn === 1, r.msg);
  r = J(P8, g, res8(g, 3, [[3, 1], [0, 4]])); say('foul: scratch even when a ball went in', r.fl === '白球进袋' && r.hand === 1 && r.turn === 1 && !r.b[3] && !!r.b[0], r.msg);
  r = J(P8, g, res8(g, 3, [[4, 1]])); say('pot own ball: continue', r.turn === 0 && !r.fl, r.msg);
  r = J(P8, g, res8(g, 3, [[12, 1]])); say('only opponent ball potted: no foul, turn passes, ball stays down', r.turn === 1 && !r.fl && !r.b[12], r.msg);
  r = J(P8, g, res8(g, 3, [[8, 1]])); say('8 potted early: lose', r.ph === 'over' && r.win === 1, r.msg);
  const clear = over => { const g = g8({ grp: 0, ...over }); for (let i = 1; i <= 7; i++) g.b[i] = 0; return g; };
  g = clear(); say('own group cleared: only the 8 may be hit first', JSON.stringify(tqTargets(P8, g)) === '[8]');
  r = J(P8, g, res8(g, 8, [[8, 2]])); say('legal 8: win', r.ph === 'over' && r.win === 0, r.msg);
  r = J(P8, g, res8(g, 8, [[8, 2], [0, 1]])); say('8 potted with a scratch: lose', r.ph === 'over' && r.win === 1, r.msg);
  r = J(P8, g, res8(g, 12, [[8, 2]])); say('8 potted after hitting another ball first: lose', r.ph === 'over' && r.win === 1, r.msg);
  r = J(P8, g, res8(g, 12, [])); say('on the 8: other ball first = foul, game goes on', r.ph === 'play' && r.fl === '要先碰到黑 8' && r.hand === 1);
  g = g8({ grp: 0 }); g.b[1] = 0; for (let i = 2; i <= 7; i++) g.b[i] = 0; g.b[7] = [500, 500]; r = J(P8, g, res8(g, 7, [[7, 1], [8, 2]])); say('last own ball and the 8 in one shot: lose', r.ph === 'over' && r.win === 1, r.msg);
  g = clear({ call: 1 }); r = J(P8, g, res8(g, 8, [[8, 2]]), { call: 3 }); say('called pocket on: 8 in another pocket = lose', r.ph === 'over' && r.win === 1, r.msg);
  r = J(P8, g, res8(g, 8, [[8, 2]]), { call: 2 }); say('called pocket on: 8 in the called pocket = win', r.ph === 'over' && r.win === 0, r.msg);
  g = clear(); g.turn = 1; r = J(P8, g, res8(g, 12, [[12, 0]])); say('second player (stripes) keeps going on own ball', r.turn === 1 && !r.fl);
  g = g8({ sides: [['a', 'b'], ['c', 'd']], grp: 0 }); say('teams: first shooter of side 0', tqShooter(g) === 'a'); r = J(P8, g, res8(g, 3, [])); say('teams: turn passes to side 1', tqShooter(r) === 'c'); let r2 = J(P8, r, res8(r, 12, [])); say('teams: back to side 0 → the other team-mate', tqShooter(r2) === 'b'); r2 = J(P8, r2, res8(r2, 3, [])); say('teams: side 1 → the other team-mate', tqShooter(r2) === 'd'); r2 = J(P8, r2, res8(r2, 12, [])); say('teams: wraps around', tqShooter(r2) === 'a');
  g = g8({ grp: 0 }); r = JSON.parse(JSON.stringify(g)); tqForce(P8, r, 'time'); say('time out: foul, opponent ball in hand', r.turn === 1 && r.hand === 1 && r.fl === '超时' && r.n === g.n + 1, r.msg);
  r = JSON.parse(JSON.stringify(g)); tqForce(P8, r, 'quit', 0); say('concede: the other side wins', r.ph === 'over' && r.win === 1, r.msg);
  // 真的打一杆（物理 + 规则一起）：正对角袋打进 3 号 → 继续
  g = g8({ grp: 0 }); g.b = new Array(16).fill(0); g.b[0] = [400, 400]; g.b[3] = [200, 200]; g.b[8] = [1500, 500]; g.b[12] = [1500, 300];
  r = tqPlay(P8, g, { cx: 400, cy: 400, dx: -Math.SQRT1_2, dy: -Math.SQRT1_2, v: 1300, a: 0, b: -0.6 }); say('real shot: pot own ball with draw → no foul, on the 8 next', !r.g.fl && r.g.turn === 0 && !r.g.b[3] && /黑 8/.test(r.g.msg) && r.g.shot.n === g.n && r.g.n === g.n + 1, r.g.msg);
  r = tqPlay(P8, g, { cx: 400, cy: 400, dx: -Math.SQRT1_2, dy: -Math.SQRT1_2, v: 2600, a: 0, b: 0.9 }); say('real shot: follow the ball into the pocket → scratch', r.g.fl === '白球进袋' && r.g.hand === 1 && tqSpotOk(P8, r.g.b, r.g.b[0][0], r.g.b[0][1], 1, 0), r.g.msg);
}
const gS = (over = {}) => { const g = tqNewGame('snooker', [['a'], ['b']], { lv: 1, guide: 2, timer: 0, call: 0, reds: over.reds || 15 }, rnd); g.turn = 0; g.hand = 0; g.b[0] = [400, 300]; delete over.reds; Object.assign(g, over); return g; };
const resS = (g, first, pots) => { const lay = g.b.map(p => (p ? p.slice() : 0)); for (const id of pots) lay[id] = 0; return { lay, first, pots: pots.map(id => [id, 0]), cush: 1, time: 1 }; };
function rulesSn() {
  console.log('── 斯诺克规则 ──'); let g, r; const spot = id => SN.spot[id], at = (p, s) => !!p && Math.abs(p[0] - s[0]) < 1e-9 && Math.abs(p[1] - s[1]) < 1e-9;
  say('rack: 15 / 10 / 6 reds + 6 colours on their spots', [15, 10, 6].every(n => { const l = tqRackSn(SN, n); return l.slice(1, 16).filter(Boolean).length === n && [16, 17, 18, 19, 20, 21].every(c => at(l[c], spot(c))); }));
  g = gS(); say('start: red is on, 147 on the table', g.on === 'r' && tqSnPts(g) === 147 && JSON.stringify(tqTargets(SN, g)) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]));
  r = J(SN, g, resS(g, 3, [3])); say('pot a red: +1, colour is on, same player', r.sc[0] === 1 && r.on === 'c' && r.turn === 0 && r.cur === 1 && !r.fl && tqSnPts(r) === 14 * 8 + 27 + 7, r.msg);
  let r2 = J(SN, r, resS(r, 21, [21])); say('then pot the black: +7, black back on its spot, red is on again', r2.sc[0] === 8 && r2.on === 'r' && at(r2.b[21], spot(21)) && r2.cur === 8 && r2.hi[0] === 8 && r2.turn === 0, r2.msg);
  r2 = J(SN, r, resS(r, 19, [])); say('miss the colour: other player, red on, break ends', r2.turn === 1 && r2.on === 'r' && r2.cur === 0 && r2.hi[0] === 1 && !r2.fl, r2.msg);
  r2 = J(SN, g, resS(g, 3, [3, 7])); say('two reds in one shot: +2', r2.sc[0] === 2 && r2.on === 'c');
  r2 = J(SN, g, resS(g, 5, [])); say('miss a red: no foul, other player', r2.turn === 1 && !r2.fl && r2.sc[1] === 0);
  for (const [c, v] of [[16, 4], [17, 4], [18, 4], [19, 5], [20, 6], [21, 7]]) { r2 = J(SN, g, resS(g, c, [])); say(`foul: red on, hit colour ${c} first → opponent +${v}`, r2.sc[1] === v && r2.turn === 1 && r2.fl !== '' && r2.on === 'r', r2.msg); }
  r2 = J(SN, g, resS(g, null, [])); say('foul: hit nothing → 4', r2.sc[1] === 4 && r2.turn === 1);
  r2 = J(SN, g, resS(g, 3, [0])); say('foul: cue ball potted → 4, cue ball in hand in the D', r2.sc[1] === 4 && r2.hand === 3 && !!r2.b[0] && tqSpotOk(SN, r2.b, r2.b[0][0], r2.b[0][1], 3, 0) && r2.fl === '白球进袋', r2.msg);
  r2 = J(SN, g, resS(g, 3, [3, 21])); say('foul: red and black together → 7, black respotted, red stays down, no points', r2.sc[1] === 7 && r2.sc[0] === 0 && at(r2.b[21], spot(21)) && !r2.b[3] && r2.turn === 1, r2.msg);
  r2 = J(SN, r, resS(r, 19, [20])); say('foul: colour on, hit blue but pink goes in → 6, pink respotted', r2.sc[1] === 6 && at(r2.b[20], spot(20)) && r2.on === 'r', r2.msg);
  r2 = J(SN, r, resS(r, 4, [])); say('foul: colour on, hit a red first → 4', r2.sc[1] === 4 && r2.turn === 1);
  r2 = J(SN, r, resS(r, 21, [0, 21])); say('foul: pot the black and the cue ball → 7, black respotted', r2.sc[1] === 7 && r2.sc[0] === 1 && at(r2.b[21], spot(21)) && r2.hand === 3);
  // 最后一颗红球 → 彩球 → 照顺序清彩球
  g = gS(); for (let i = 2; i <= 15; i++) g.b[i] = 0; r = J(SN, g, resS(g, 1, [1])); say('last red potted: colour still on', r.on === 'c' && r.sc[0] === 1);
  r2 = J(SN, r, resS(r, 20, [20])); say('colour after the last red: +6, respotted, then yellow is on', r2.sc[0] === 7 && at(r2.b[20], spot(20)) && r2.on === 16 && r2.turn === 0 && tqSnPts(r2) === 27, r2.msg);
  r2 = J(SN, r, resS(r, 20, [])); say('miss the colour after the last red: next player starts on yellow', r2.turn === 1 && r2.on === 16);
  g = gS({ on: 16 }); for (let i = 1; i <= 15; i++) g.b[i] = 0; g.sc = [30, 20];
  r = J(SN, g, resS(g, 17, [])); say('colours in order: hitting green when yellow is on → foul 4', r.sc[1] === 24 && r.on === 16 && r.turn === 1, r.msg);
  r = J(SN, g, resS(g, 21, [])); say('colours in order: hitting black when yellow is on → foul 7', r.sc[1] === 27);
  r = J(SN, g, resS(g, 16, [16, 19])); say('colours in order: yellow and blue go in → foul 5, both respotted', r.sc[1] === 25 && at(r.b[16], spot(16)) && at(r.b[19], spot(19)) && r.on === 16, r.msg);
  let cur = g; const order = []; for (const c of [16, 17, 18, 19, 20]) { cur = J(SN, cur, resS(cur, c, [c])); order.push(cur.on); if (c === 16) say('yellow potted in the clearance: stays down, green on', !cur.b[16] && cur.on === 17 && cur.sc[0] === 32 && tqSnPts(cur) === 25); }
  say('clearance order yellow → green → brown → blue → pink → black', JSON.stringify(order) === '[17,18,19,20,21]' && cur.sc[0] === 30 + 2 + 3 + 4 + 5 + 6 && cur.ph === 'play' && tqSnPts(cur) === 7);
  r = J(SN, cur, resS(cur, 21, [21])); say('final black potted: frame over, higher score wins', r.ph === 'over' && r.win === 0 && r.sc[0] === 57, r.msg);
  r = J(SN, cur, resS(cur, 21, [])); say('final black missed: frame goes on', r.ph === 'play' && r.turn === 1 && r.on === 21);
  r = J(SN, cur, resS(cur, null, [])); say('foul on the final black: frame over (7 to the opponent)', r.ph === 'over' && r.sc[1] === 27 && r.win === 0, r.msg);
  g = JSON.parse(JSON.stringify(cur)); g.sc = [20, 27]; r = J(SN, g, resS(g, 21, [21])); say('tie after the final black: black respotted, cue ball in the D, sudden death', r.ph === 'play' && r.rb === true && at(r.b[21], spot(21)) && r.hand === 3 && r.on === 21 && r.sc[0] === 27 && r.b.filter(Boolean).length === 2, r.msg);
  r2 = J(SN, r, resS(r, 21, [21])); say('respotted black potted: that side wins', r2.ph === 'over' && r2.win === r.turn, r2.msg);
  r2 = J(SN, r, resS(r, 21, [0])); say('respotted black: a foul loses', r2.ph === 'over' && r2.win === 1 - r.turn, r2.msg);
  g = JSON.parse(JSON.stringify(cur)); g.sc = [20, 22]; g.turn = 0; r = J(SN, g, resS(g, null, [])); say('foul on the final black: the 7 decides it (20 : 29)', r.ph === 'over' && r.win === 1 && r.sc[1] === 29, r.msg);
  // 彩球放回去：自己的点被占 → 最高分的空点 → 都被占：贴着自己的点往顶库那边
  { const b = tqRackSn(SN, 15); b[21] = 0; b[5] = spot(21).slice(); b[20] = 0; tqRespot(SN, b, [21]); say('respot: black spot taken → highest free spot (pink spot)', at(b[21], spot(20)));
    const b2 = tqRackSn(SN, 15); b2[19] = 0; b2[4] = spot(19).slice(); b2[20] = 0; b2[5] = [SN.spot[20][0] - 500, 300]; tqRespot(SN, b2, [19]); say('respot: blue spot taken, pink spot free → blue goes on the pink spot', at(b2[19], spot(20)));
    const b3 = tqRackSn(SN, 15); b3[19] = 0; b3[1] = spot(19).slice(); tqRespot(SN, b3, [19]); const d = Math.hypot(b3[19][0] - spot(19)[0], b3[19][1] - spot(19)[1]); say('respot: every spot taken → as close as possible to its own spot, towards the top cushion, not touching', b3[19][1] === spot(19)[1] && b3[19][0] > spot(19)[0] && d >= 2 * SN.R && d < 2 * SN.R + 1 && restOk(SN, b3).length === 0, d.toFixed(2));
    const b4 = tqRackSn(SN, 15); b4[21] = 0; b4[20] = 0; b4[19] = 0; tqRespot(SN, b4, [19, 21, 20]); say('respot several: each back on its own spot', at(b4[19], spot(19)) && at(b4[20], spot(20)) && at(b4[21], spot(21))); }
  // 被挡住 → 自由球
  { const l = new Array(22).fill(0); l[0] = [400, 600]; l[1] = [1400, 600]; l[19] = [900, 600]; say('snookered: a colour sits right between the cue ball and the only red', tqSnookered(SN, l, [1]) === true); l[19] = [900, 600 + 3 * SN.R + 5]; say('not snookered: both edges of the red can be hit', tqSnookered(SN, l, [1]) === false); l[19] = [900, 600 + SN.R * 1.2]; say('snookered: one edge of the red is covered', tqSnookered(SN, l, [1]) === true); l[2] = [600, 300]; say('not snookered when another red is fully open', tqSnookered(SN, l, [1, 2]) === false); }
  g = gS(); for (let i = 2; i <= 15; i++) g.b[i] = 0; g.b[1] = [1400, 600]; g.b[0] = [400, 600]; g.b[19] = [900, 600]; g.turn = 1;
  r = J(SN, g, resS(g, 19, [])); say('foul leaves the next player snookered → free ball', r.turn === 0 && r.free === true && r.sc[0] === 5 && /自由球/.test(r.msg), r.msg);
  say('free ball: any ball may be hit first', tqTargets(SN, r).length === r.b.filter(Boolean).length - 1);
  r2 = J(SN, r, resS(r, 19, [19])); say('free ball potted: counts as a red (+1), put back, colour on next', r2.sc[0] === 6 && at(r2.b[19], spot(19)) && r2.on === 'c' && r2.turn === 0 && !r2.fl && !r2.free, r2.msg);
  r2 = J(SN, r, resS(r, 19, [])); say('free ball missed: no foul, free ball is gone', !r2.fl && r2.turn === 1 && !r2.free && r2.on === 'r');
  r2 = J(SN, r, resS(r, 19, [20])); say('free ball: another ball potted is still a foul', r2.fl !== '' && r2.sc[1] === 6);
  g = gS({ on: 17 }); for (let i = 1; i <= 16; i++) g.b[i] = 0; g.free = true; r = J(SN, g, resS(g, 21, [21])); say('free ball in the clearance: scores the value of the ball on (green 3), put back, green still on', r.sc[0] === 3 && at(r.b[21], spot(21)) && r.on === 17 && r.turn === 0, r.msg);
  g = gS(); r = JSON.parse(JSON.stringify(g)); tqForce(SN, r, 'time'); say('time out: 4 to the opponent, turn passes', r.sc[1] === 4 && r.turn === 1 && r.n === g.n + 1, r.msg);
  r = JSON.parse(JSON.stringify(g)); tqForce(SN, r, 'quit', 1); say('concede: the other side wins', r.ph === 'over' && r.win === 0, r.msg);
  g = gS(); g.b = new Array(22).fill(0); g.b[0] = [600, 600]; g.b[1] = [300, 300]; g.b[21] = SN.spot[21].slice();
  r = tqPlay(SN, g, { cx: 600, cy: 600, dx: -Math.SQRT1_2, dy: -Math.SQRT1_2, v: 1500, a: 0, b: -0.5 }); say('real shot: pot a red → +1 and colour on', r.g.sc[0] === 1 && r.g.on === 'c' && !r.g.fl, r.g.msg);
}
function bots() {
  console.log('── 电脑 ──');
  for (const [kind, lv, reds] of [['pool8', 0], ['pool8', 1], ['pool8', 2], ['snooker', 0, 6], ['snooker', 1, 10], ['snooker', 2, 15]]) {
    const T = tqT(kind); let g = tqNewGame(kind, [['a'], ['b']], { lv, guide: 2, timer: 0, call: kind === 'pool8' ? 1 : 0, reds: reds || 15 }, rnd), shots = 0, fouls = 0, pots = 0, bad = 0, slow = 0, rest = [];
    while (g.ph === 'play' && shots < 1200) { const t1 = Date.now(), sh = tqBotShot(T, g, lv, rnd); slow = Math.max(slow, Date.now() - t1); const ok = Math.abs(sh.dx * sh.dx + sh.dy * sh.dy - 1) < 1e-9 && sh.v > 0 && sh.v <= T.vmax && (!g.hand || tqSpotOk(T, g.b, sh.cx, sh.cy, g.hand, 0)) && (g.hand || (sh.cx === g.b[0][0] && sh.cy === g.b[0][1])); if (!ok) bad++; const r = tqPlay(T, g, sh); if (r.res.bad || r.res.oob) bad++; if (r.g.fl) fouls++; pots += r.res.pots.length; if (shots % 5 === 0) rest = rest.concat(restOk(T, r.g.b)); g = r.g; shots++; }
    say(`${kind} level ${lv}${reds ? ' (' + reds + ' reds)' : ''}: computer v computer finishes the frame`, g.ph === 'over' && !bad && !rest.length, `${shots} shots, ${pots} pots, ${fouls} fouls, slowest think ${slow}ms${g.sc ? ', ' + g.sc.join(':') + ' best break ' + Math.max(...g.hi) : ''}`);
  }
}
physics(); rules8(); rulesSn(); bots();
console.log(fails ? `NODE PART: ${fails} FAIL` : 'NODE PART: all ok');
if (process.argv.includes('--node')) process.exit(fails ? 1 : 0);

// ═══════════ 第二段：浏览器 ═══════════
const { boot, client, sleep, done, pick } = require('./lib');
const X = (c, f, a) => c.ev(f, a);
const TQ_ = c => X(c, () => { const P = window.__party, t = P.x('tq'), g = P.state().g; return t ? { n: t.n, shownN: t.shown && t.shown.n, sim: !!t.sim, mineN: t.mineN, diff: t.diff, rep: t.rep, shots: t.shots, mine: P.x('tqMine')(), lay: JSON.stringify(t.lay), gb: JSON.stringify(g && g.b), gn: g && g.n, ph: g && g.ph, err: !!t.err, horiz: t.horiz, box: t.box, cue: t.cue, ang: t.ang, pw: t.pw, sa: t.sa, sb: t.sb, rem: t.rem && { n: t.rem.n, id: t.rem.id }, call: t.call } : null; });
const until = async (f, ms = 20000, step = 150) => { const t0 = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } };
const fastOn = (c, auto) => X(c, auto => { window.__tqFast = true; window.__tqAuto = auto; const t = window.__party.x('tq'); if (t) { t.fast = true; t.auto = auto; } }, auto);
const fastOff = c => X(c, () => { window.__tqFast = false; window.__tqAuto = false; const t = window.__party.x('tq'); if (t) { t.fast = false; t.auto = false; } });
const meId = c => X(c, () => window.__party.me.id);
const startGame = async (c, k, opts = {}) => { await X(c, k => window.__party.lobby.pickGame(k), k); await sleep(250); for (const o in opts) { await X(c, ([k, o, v]) => window.__party.lobby.opt(k, o, v), [k, o, opts[o]]); await sleep(150); } await X(c, () => window.__party.lobby.start()); await sleep(1200); };
// 画面上的东西：都在屏幕里、互相不叠、不挡球台
async function layoutOk(c, tag) {
  const r = await X(c, () => { const t = window.__party.x('tq'), cv = document.querySelector('#tqCv').getBoundingClientRect(), vis = el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.offsetWidth > 0; };
    const ids = ['tqS0', 'tqMid', 'tqS1', 'tqMsg', 'tqPow', 'tqFine', 'tqSpin', 'tqZoom', 'tqQuit', 'tqTip'], box = {}; for (const id of ids) { const el = document.getElementById(id); if (el && vis(el)) { const b = el.getBoundingClientRect(); box[id] = [b.left, b.top, b.right, b.bottom]; } }
    box.table = [cv.left + t.box.x, cv.top + t.box.y, cv.left + t.box.x + t.box.w, cv.top + t.box.y + t.box.h];
    const top = document.querySelector('#tqCv').getBoundingClientRect(); return { box, vw: innerWidth, vh: innerHeight, cv: [top.left, top.top, top.right, top.bottom], clip: ['tqS0', 'tqS1', 'tqMid'].map(id => { const el = document.getElementById(id); return el.scrollWidth > el.clientWidth + 1 ? id : ''; }).filter(Boolean) }; });
  const bad = [], ks = Object.keys(r.box);
  for (const k of ks) { const b = r.box[k]; if (b[0] < -0.5 || b[1] < r.cv[1] - 0.5 || b[2] > r.vw + 0.5 || b[3] > r.vh + 0.5) bad.push(k + ' off screen'); }
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = r.box[ks[i]], b = r.box[ks[j]]; if (a[0] < b[2] - 0.5 && b[0] < a[2] - 0.5 && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5) bad.push(ks[i] + ' overlaps ' + ks[j]); }
  const tb = r.box.table, tw = tb[2] - tb[0], th = tb[3] - tb[1];
  say(`${tag}: nothing overlaps, nothing off screen, table uses the space`, bad.length === 0 && ks.length >= 9 && tw * th > 0.42 * r.vw * (r.vh - r.cv[1]), bad.join('; ') + ` table ${Math.round(tw)}x${Math.round(th)} of ${r.vw}x${r.vh}`);
}
(async () => {
  await boot({ lat: 150 });
  // ═══ 1) 一个人对电脑 ═══
  console.log('── 一个人对电脑 ──');
  const s = await client('一个人'); const sid = await meId(s);
  await startGame(s, 'pool8', { lv: 0 });
  let st = await s.st(), t = await TQ_(s);
  say('solo: starts 1 v computer, I break', st.phase === 'play' && st.game === 'pool8' && st.g.sides[0][0] === sid && st.g.sides[1].length === 1 && st.players.find(p => p.id === st.g.sides[1][0]).bot && t.mine && st.g.o.lv === 0, JSON.stringify(st.g.sides));
  say('solo: runs on this phone only (no room writes needed)', await X(s, () => window.__party.x('tqLocal')()));
  say('solo: controls shown, portrait table is vertical', (await s.has('#tqCv.mine #tqPow')) && t.horiz === false && !t.err);
  await layoutOk(s, 'portrait 390x760'); await s.shot('pool_break_portrait');
  // 拖白球（开球：线后面）：拖得动、拖过线会被挡在线上
  const pt = (c, x, y) => X(c, ([x, y]) => { const t = window.__party.x('tq'), b = t.cv.getBoundingClientRect(); return [b.left + t.M.a * x + t.M.c * y + t.M.e, b.top + t.M.b * x + t.M.d * y + t.M.f]; }, [x, y]);
  let p0 = await pt(s, t.cue[0], t.cue[1]), p1 = await pt(s, 300, 300);
  await s.page.mouse.move(p0[0], p0[1]); await s.page.mouse.down(); await s.page.mouse.move((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, { steps: 4 }); await s.page.mouse.move(p1[0], p1[1], { steps: 4 }); await s.page.mouse.up(); await sleep(150);
  t = await TQ_(s); say('ball in hand: cue ball follows the finger', Math.abs(t.cue[0] - 300) < 12 && Math.abs(t.cue[1] - 300) < 12, JSON.stringify(t.cue.map(Math.round)));
  p0 = await pt(s, t.cue[0], t.cue[1]); p1 = await pt(s, 1200, 400);
  await s.page.mouse.move(p0[0], p0[1]); await s.page.mouse.down(); await s.page.mouse.move(p1[0], p1[1], { steps: 8 }); await s.page.mouse.up(); await sleep(150);
  t = await TQ_(s); say('ball in hand: cannot be dragged past the line', t.cue[0] <= 500.001 && t.cue[0] > 400, JSON.stringify(t.cue.map(Math.round)));
  // 点一下球 = 对准它；拖 = 转方向；右边微调
  const tgt = st.g.b[1]; p1 = await pt(s, tgt[0], tgt[1]); await s.page.mouse.click(p1[0], p1[1]); await sleep(150);
  t = await TQ_(s); const want = Math.atan2(tgt[1] - t.cue[1], tgt[0] - t.cue[0]); say('tap a ball: aims at its centre', Math.abs(t.ang - want) < 1e-6, t.ang.toFixed(4));
  const a0 = t.ang; p0 = await pt(s, 1400, 250); p1 = await pt(s, 1400, 700); await s.page.mouse.move(p0[0], p0[1]); await s.page.mouse.down(); await s.page.mouse.move(p1[0], p1[1], { steps: 6 }); await sleep(120); await s.shot('pool_aim_zoom'); await s.page.mouse.up(); await sleep(100);
  t = await TQ_(s); say('drag on the table: turns the cue', Math.abs(t.ang - a0) > 0.1, (t.ang - a0).toFixed(3));
  await s.page.mouse.click(...(await pt(s, tgt[0], tgt[1]))); await sleep(100);
  const fb = await X(s, () => { const b = document.querySelector('#tqFine').getBoundingClientRect(); return [b.left + b.width / 2, b.top + 60]; });
  await s.page.mouse.move(fb[0], fb[1]); await s.page.mouse.down(); await s.page.mouse.move(fb[0], fb[1] + 40, { steps: 5 }); await s.page.mouse.up(); await sleep(100);
  t = await TQ_(s); say('fine strip: 40px moves about 2 degrees', Math.abs(Math.abs(t.ang - want) - 0.036) < 0.004, (t.ang - want).toFixed(4));
  await s.page.mouse.click(...(await pt(s, tgt[0], tgt[1]))); await sleep(100);
  // 加塞
  await s.click('#tqSpin', 200); say('spin picker opens', await s.has('#tqPick.on'));
  const sp = await X(s, () => { const b = document.querySelector('#tqPickBall').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.width / 2]; });
  await s.page.mouse.click(sp[0], sp[1] - sp[2] * 0.45); await sleep(100); t = await TQ_(s); say('spin picker: tap above centre = follow', t.sb > 0.4 && Math.abs(t.sa) < 0.1, `${t.sa}/${t.sb}`);
  await s.shot('pool_spin_picker'); await s.click('#tqSpinOk', 150); say('spin picker closes, button shows the dot', !(await s.has('#tqPick.on')));
  // 力度条：往下拉、放手 = 出杆
  const pb = await X(s, () => { const b = document.querySelector('#tqPow').getBoundingClientRect(); return [b.left + b.width / 2, b.top + 16, b.height]; });
  await s.page.mouse.move(pb[0], pb[1]); await s.page.mouse.down(); await s.page.mouse.move(pb[0], pb[1] + pb[2] * 0.5, { steps: 6 }); await sleep(80);
  t = await TQ_(s); say('power strip: pulling down sets the power', t.pw > 0.4 && t.pw < 0.75, t.pw.toFixed(2)); await s.shot('pool_power');
  await s.page.mouse.up(); await sleep(400);
  t = await TQ_(s); st = await s.st(); say('release: the shot is played (ball rolling, saved as shot 0)', st.g.n === 1 && st.g.shot.by === sid && st.g.shot.b > 0.4 && t.shots === 1, JSON.stringify({ n: st.g.n, sim: t.sim }));
  await s.shot('pool_rolling');
  t = await until(async () => { const t = await TQ_(s); return !t.sim && t.shownN === 1 ? t : null; }, 25000);
  say('balls roll in real time and stop; my phone ends on the saved layout', !!t && t.lay === t.gb && t.diff === 0);
  st = await s.st(); say('one plain line says what happened', typeof st.g.msg === 'string' && st.g.msg.length > 3 && (await X(s, () => document.querySelector('#tqMsg').textContent.length)) > 3, await X(s, () => document.querySelector('#tqMsg').textContent));
  // 电脑照正常速度打（不加速）：会自己出杆
  const n1 = st.g.n; let moved = await until(async () => { const g = (await s.st()).g; return g.ph !== 'play' || g.n > n1 + (st.g.turn === 0 ? 99 : 0) ? g : null; }, st.g.turn === 1 ? 30000 : 10);
  if (st.g.turn === 1) say('computer takes its shot by itself at normal speed', !!moved, moved && moved.n);
  // 横屏
  await s.page.setViewportSize({ width: 780, height: 360 }); await sleep(700);
  await until(async () => { const t = await TQ_(s); return !t.sim; }, 25000); await sleep(300);
  t = await TQ_(s); say('landscape: table is horizontal', t.horiz === true);
  if (!(await s.has('#tqCv.mine'))) { await fastOn(s, false); await until(async () => (await TQ_(s)).mine, 60000); await fastOff(s); await sleep(300); }
  await layoutOk(s, 'landscape 780x360'); await s.shot('pool_landscape');
  await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(500);
  // 加速 + 自动打到完
  await fastOn(s, true);
  st = await until(async () => { const z = await s.st(); return z.g.ph === 'over' ? z : null; }, 120000, 300);
  say('solo 8-ball: plays to the end', !!st, st && st.g.msg);
  await sleep(500); t = await TQ_(s);
  say('end card shown with buttons; no drift between my sim and the saved layouts', (await s.has('#tqCv .endcard #tqAgain')) && t.diff === 0 && t.lay === t.gb && !t.err, `diff ${t.diff} of ${t.rep}`);
  say('result recorded', !!st && ((st.g.win === 0 && (st.wins || {})[sid] >= 1) || (st.g.win === 1 && st.res && st.res.rank[sid] === 2)), JSON.stringify(st && { win: st.g.win, wins: st.wins, res: st.res && st.res.rank }));
  await fastOff(s); await s.shot('pool_end');
  await s.click('#tqAgain', 1500); st = await s.st(); say('再来一局 starts a fresh frame', st.phase === 'play' && st.g.n === 0 && st.g.ph === 'play' && (await TQ_(s)).n === 0);
  // 指定袋：只剩黑 8 → 要先点一个袋才可以出杆
  await X(s, () => window.__party.lobby.toLobby()); await sleep(500); await startGame(s, 'pool8', { call: 1, lv: 0 });
  await X(s, () => { const P = window.__party, S = P.state(), g = S.g; g.brk = false; g.hand = 0; g.grp = 0; g.turn = 0; g.n = 1; g.shot = null; g.b = g.b.map((p, i) => (i === 0 ? [600, 500] : i === 8 ? [1400, 500] : i >= 9 && i <= 11 ? [300 + i * 20, 150] : 0)); g.msg = '@0 打黑 8'; P.x('render')(true); }); await sleep(500);
  t = await TQ_(s); say('called pocket: on the 8 the phone asks for a pocket first', t.mine && t.call === -1 && /先点一个袋/.test(await X(s, () => document.querySelector('#tqTip').textContent)));
  const pull = async (c, f) => { const b = await X(c, () => { const b = document.querySelector('#tqPow').getBoundingClientRect(); return [b.left + b.width / 2, b.top + 16, b.height]; }); await c.page.mouse.move(b[0], b[1]); await c.page.mouse.down(); await c.page.mouse.move(b[0], b[1] + b[2] * f, { steps: 5 }); await c.page.mouse.up(); await sleep(300); };
  await pull(s, 0.3); say('called pocket: no shot without a pocket', (await s.st()).g.n === 1 && !(await TQ_(s)).sim);
  const pk = await X(s, () => { const p = window.__party.x('tq').T.pk[3]; return [p.x, p.y]; }); await s.page.mouse.click(...(await pt(s, pk[0], pk[1]))); await sleep(200);
  t = await TQ_(s); say('called pocket: tapping a pocket picks it', t.call === 3); await s.shot('pool_call_pocket');
  await pull(s, 0.3); st = await s.st(); say('called pocket: now the shot goes, with the pocket saved', st.g.n === 2 && st.g.shot.call === 3, JSON.stringify(st.g.shot && st.g.shot.call));
  await until(async () => !(await TQ_(s)).sim, 20000);
  await X(s, () => window.__party.lobby.toLobby()); await sleep(500);
  // 斯诺克一个人
  await startGame(s, 'snooker', { reds: 6, lv: 2 }); st = await s.st(); t = await TQ_(s);
  say('solo snooker: 6 reds, colours on their spots, D shown', st.game === 'snooker' && st.g.b.slice(1, 16).filter(Boolean).length === 6 && st.g.b.slice(16).every(Boolean) && st.g.hand === 3 && !t.err, st.g.msg);
  const waitMine = async c => { if (await c.has('#tqCv.mine')) return; await fastOn(c, false); await until(async () => (await TQ_(c)).mine, 60000); await fastOff(c); await sleep(300); };
  await sleep(600); await waitMine(s); await layoutOk(s, 'snooker portrait'); await s.shot('snooker_portrait');
  await s.page.setViewportSize({ width: 844, height: 390 }); await sleep(900); await waitMine(s); await layoutOk(s, 'snooker landscape 844x390'); await s.shot('snooker_landscape'); await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(500);
  await fastOn(s, true);
  st = await until(async () => { const z = await s.st(); return z.g.ph === 'over' ? z : null; }, 150000, 300);
  say('solo snooker: plays to the end', !!st, st && st.g.msg + ' ' + JSON.stringify(st.g.sc));
  await sleep(400); t = await TQ_(s); say('snooker end card with scores', (await s.has('#tqCv .endcard')) && t.diff === 0 && /分/.test(await X(s, () => document.querySelector('#tqCv .endcard').textContent)));
  await fastOff(s); await s.shot('snooker_end');
  await X(s, () => window.__party.lobby.toLobby()); await sleep(400);

  // ═══ 2) 三台手机：分两边、20 杆每一台都一样 ═══
  console.log('── 三台手机 ──');
  const a = await client('阿一'), code = (await a.st()).code, b = await client('阿二', { room: code }), c = await client('阿三', { room: code }); await sleep(900);
  const ids = { a: await meId(a), b: await meId(b), c: await meId(c) }, all = [a, b, c];
  await startGame(a, 'pool8', { guide: 1 }); await sleep(900);
  st = await a.st(); say('3 people: two sides (2 v 1), nobody left out, no computer added', st.g.sides[0].length + st.g.sides[1].length === 3 && st.players.filter(p => p.bot).length === 0 && st.g.o.guide === 1, JSON.stringify(st.g.sides));
  const who = id => all[Object.values(ids).indexOf(id)], shooter = g => g.sides[g.turn][g.si[g.turn] % g.sides[g.turn].length];
  let sh = who(shooter(st.g)); const others = all.filter(x => x !== sh);
  say('only the shooter gets the controls', (await sh.has('#tqCv.mine')) && !(await others[0].has('#tqCv.mine')) && !(await others[1].has('#tqCv.mine')));
  say('team names shown', /金队|蓝队/.test(await X(a, () => document.querySelector('#tqHud').textContent)));
  // 出杆的人瞄准 → 别人看得到线
  t = await TQ_(sh); p0 = await pt(sh, 1300, 200); p1 = await pt(sh, 1300, 650); await sh.page.mouse.move(p0[0], p0[1]); await sh.page.mouse.down(); await sh.page.mouse.move(p1[0], p1[1], { steps: 10 }); await sleep(500); await sh.page.mouse.up(); await sleep(700);
  const rm = await TQ_(others[0]); say('watchers see the shooter aiming', !!rm.rem && rm.rem.id === shooter(st.g) && rm.rem.n === 0, JSON.stringify(rm.rem)); await others[0].shot('pool_watch_aim');
  // 真的拉一杆（正常速度），别的手机重播完跟出杆的人一模一样
  await sh.page.mouse.click(...(await pt(sh, st.g.b[1][0], st.g.b[1][1]))); const pw = await X(sh, () => { const b = document.querySelector('#tqPow').getBoundingClientRect(); return [b.left + b.width / 2, b.top + 16, b.height]; });
  await sh.page.mouse.move(pw[0], pw[1]); await sh.page.mouse.down(); await sh.page.mouse.move(pw[0], pw[1] + pw[2] * 0.8, { steps: 6 }); await sh.page.mouse.up();
  await sleep(1500); await others[1].shot('pool_watch_rolling');
  let ts = await until(async () => { const z = await Promise.all(all.map(TQ_)); return z.every(t => !t.sim && t.shownN === 1 && t.mineN < 0) ? z : null; }, 30000);
  say('hard break at normal speed: all 3 phones stop on the identical layout', !!ts && ts.every(t => t.lay === ts[0].lay && t.lay === t.gb && t.diff === 0) && ts.filter(t => t.rep === 1).length === 3, ts && ts.map(t => `${t.rep}/${t.diff}`).join(' '));
  // 20 杆（加速，每台手机轮到自己就自己打），有延迟
  for (const x of all) await fastOn(x, true);
  const seen = new Set(); let g20 = await until(async () => { const g = (await a.st()).g; seen.add(shooter(g)); return g.n >= 21 || g.ph === 'over' ? g : null; }, 150000, 120);
  for (const x of all) await fastOff(x); await sleep(1500);
  ts = await until(async () => { const z = await Promise.all(all.map(TQ_)); return z.every(t => !t.sim && t.mineN < 0 && t.n === z[0].n && t.gn === t.n) ? z : null; }, 20000);
  say('20 more shots with 150ms latency: reached', !!g20 && (g20.n >= 21 || g20.ph === 'over'), g20 && `n ${g20.n} ${g20.ph}`);
  say('all 3 phones identical after 20 shots, every replay matched the shooter exactly', !!ts && ts.every(t => t.lay === ts[0].lay && t.lay === t.gb && t.diff === 0 && !t.err) && ts.every(t => t.rep >= Math.min(ts[0].n, 15)), ts && ts.map(t => `n${t.n} rep${t.rep} diff${t.diff}`).join(' | '));
  say('shooters rotate inside a side', seen.size === 3 || (g20 && g20.ph === 'over'), seen.size);
  st = await a.st();
  if (st.g.ph === 'over') { await X(a, () => window.__party.lobby.start()); await sleep(1500); st = await a.st(); }
  // 重新载入：回来看到一样的台面
  await b.page.reload(); await b.page.waitForSelector('#tqCv', { timeout: 15000 }); await sleep(1500);
  t = await TQ_(b); st = await a.st(); say('reload mid-game: back on the same table', !!t && t.lay === JSON.stringify(st.g.b) && t.n === st.g.n && !t.err);
  // 计时：超时 = 犯规，换人
  await X(a, () => window.__party.save(z => { z.g.o.timer = 3; })); await sleep(600);
  const nT = (await a.st()).g.n, turnT = (await a.st()).g.turn; await X(a, () => { window.__party.x('tq').turnAt = performance.now(); });
  say('timer shows on the HUD', /⏱/.test(await X(a, () => document.querySelector('#tqTm').textContent)), await X(a, () => document.querySelector('#tqTm').textContent));
  let gT = await until(async () => { const g = (await a.st()).g; return g.n > nT ? g : null; }, 15000);
  say('turn timer: time out → foul, other side, ball in hand', !!gT && gT.fl === '超时' && gT.turn === 1 - turnT && gT.hand >= 1 && gT.n === nT + 1, gT && gT.msg);
  await sleep(800); ts = await Promise.all(all.map(TQ_)); say('after the time-out every phone shows the new turn', ts.every(t => t.n === nT + 1 && t.shownN === nT + 1 && t.lay === t.gb));
  await X(a, () => window.__party.save(z => { z.g.o.timer = 0; })); await sleep(500);
  // 出杆的人掉线：房主的电脑帮他打
  st = await a.st(); let guard = 0; while (shooter(st.g) === ids.a && guard++ < 6) { await X(a, () => window.__party.x('tqForceSave')('time')); await sleep(900); st = await a.st(); }
  const gone = who(shooter(st.g)), nG = st.g.n, goneId = shooter(st.g); await gone.page.context().setOffline(true); await gone.page.close();
  let gG = await until(async () => { const g = (await a.st()).g; return g.n > nG ? g : null; }, 70000, 500);
  say('shooter left mid-turn: the computer plays that shot for them, game goes on', !!gG && gG.shot && gG.shot.by === goneId && gG.shot.n === nG, gG && gG.msg);
  // 认输
  const live = all.filter(x => x !== gone && x !== a)[0]; await sleep(1500);
  const side = (await a.st()).g.sides.findIndex(sd => sd.includes(ids.a));
  await a.click('#tqQuit', 1200); st = await a.st();
  say('concede: other side wins, results recorded for the winners', st.g.ph === 'over' && st.g.win === 1 - side && !!st.res && st.g.sides[1 - side].every(id => st.res.rank[id] === 1), JSON.stringify(st.res && st.res.rank));
  say('other phone shows the end card too', await until(() => live.has('#tqCv .endcard'), 8000));
  await live.shot('pool_team_end');
  // 斯诺克两台手机 12 杆
  await X(a, () => window.__party.lobby.toLobby()); await sleep(600); await startGame(a, 'snooker', { reds: 10 }); await sleep(900);
  const two = [a, live]; for (const x of two) await fastOn(x, true);
  await X(a, () => { const t = window.__party.x('tq'); t.offAt = performance.now() - 1e6; }); // 掉线的那个人：电脑马上帮他打，不用等 6 秒
  g20 = await until(async () => { await X(a, () => { const t = window.__party.x('tq'); if (t && t.offAt) t.offAt = performance.now() - 1e6; }); const g = (await a.st()).g; return g.kind === 'snooker' && (g.n >= 12 || g.ph === 'over') ? g : null; }, 150000, 200);
  for (const x of two) await fastOff(x); await sleep(1500);
  ts = await until(async () => { const z = await Promise.all(two.map(TQ_)); return z.every(t => !t.sim && t.mineN < 0 && t.gn === t.n) && z[0].n === z[1].n ? z : null; }, 20000);
  say('snooker on two phones: 12 shots, identical layouts, no drift', !!g20 && !!ts && ts[0].lay === ts[1].lay && ts.every(t => t.lay === t.gb && t.diff === 0 && !t.err && t.rep >= 6), ts && ts.map(t => `n${t.n} rep${t.rep} diff${t.diff}`).join(' | '));
  say('snooker HUD: scores, ball on, points left', /台面剩 \d+ 分/.test(await X(live, () => document.querySelector('#tqMid').textContent)) && (await X(live, () => document.querySelectorAll('#tqHud .tq-sc').length)) === 2, await X(live, () => document.querySelector('#tqHud').textContent.replace(/\s+/g, ' ')));
  await live.shot('snooker_two_phones');

  // ═══ 3) ✈️ 离线：两种都打完一整局 ═══
  console.log('── 离线 ──');
  const o = await client('飞机上'); const onet = []; await X(o, () => window.__party.x('home')()); await sleep(400);
  await o.page.route('**/*', r => { const q = r.request(), t = q.resourceType(); if (['document', 'script', 'stylesheet', 'font', 'image'].includes(t)) return r.fallback(); onet.push(t + ' ' + q.url()); return r.abort(); });
  await o.ev(() => { localStorage.setItem('pg.offline', '1'); location.href = location.pathname; }).catch(() => {});
  await o.page.waitForSelector('#offGo', { timeout: 15000 }); await o.click('#offGo', 1500);
  say('offline room', /^OF/.test((await o.st()).code) && (await o.ev(() => window.__jkOff)) === 'flag');
  await pick(o); const tiles = await o.ev(() => [...document.querySelectorAll('#allTiles .gt')].map(t => t.dataset.game)); say('offline lobby lists both games', tiles.includes('pool8') && tiles.includes('snooker'));
  await o.page.context().setOffline(true);
  for (const [k, opts] of [['pool8', { lv: 1, call: 1 }], ['snooker', { lv: 1, reds: 6 }]]) {
    await startGame(o, k, opts); st = await o.st();
    say(`offline ${k}: me v one computer`, st.phase === 'play' && st.game === k && st.g.sides[0].length === 1 && st.g.sides[1].length === 1 && st.g.ids.length === 2, JSON.stringify(st.g.sides));
    if (k === 'pool8') { // 电脑照正常速度打一杆（我先超时让给它）
      await X(o, () => window.__party.x('tqForceSave')('time')); const g1 = await until(async () => { const g = (await o.st()).g; return g.n >= 2 ? g : null; }, 30000);
      say('offline: computer plays at normal speed', !!g1 && g1.shot && g1.shot.by === st.g.sides[1][0], g1 && g1.msg); await until(async () => !(await TQ_(o)).sim, 30000); await o.shot('pool_offline');
    }
    await fastOn(o, true); st = await until(async () => { const z = await o.st(); return z.g && z.g.ph === 'over' ? z : null; }, 150000, 300);
    say(`offline ${k}: full frame to the end screen`, !!st && (await until(() => o.has('#tqCv .endcard'), 5000)), st && st.g.msg);
    t = await TQ_(o); say(`offline ${k}: no drift, no errors`, t.diff === 0 && !t.err && t.lay === t.gb, `${t.rep} shots replayed`);
    await fastOff(o); await X(o, () => window.__party.lobby.toLobby()); await sleep(500);
  }
  say('offline: no network used', onet.length === 0, onet.slice(0, 4).join(' '));
  await o.page.context().setOffline(false);
  const errs = await done([s, a, b, c, o]);
  console.log(fails ? `${fails} FAIL` : 'ALL PASS'); console.log('ERRORS', JSON.stringify(errs));
})().catch(e => { console.log('FAIL crashed', e && e.stack || e); process.exit(1); });
