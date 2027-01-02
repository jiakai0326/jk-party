// 🪢 绑在一起：不开浏览器的测试（Node 里直接跑物理 + 电脑队友 + 假网络，看 test/bond_sim.js）。
// t_bond_sim（没有参数）= 规则：真人按按钮的那条路（吞、瞄准吐、爬绳子、喊「吐我」）、一个人玩不送网络、绳子不会拉爆、掉下去全队回存档点、投票、房主走了、选关、进度、🥭 拿得到、更新前开的旧局（8 关）照玩、重来之后机关复位。
// t_bond_sim:all = 每一关 × 2、3、4、5、6、8 个人（一部手机 + 电脑）都走得完；t_bond_sim:net = 每一关几部手机隔着 80–800 毫秒也走得完；t_bond_sim:gap = 经服务器 0.2–0.8 秒才送一包也走得完。（冒号后面可以加 @1-20 只跑那几关）
const { start } = require('./bond_sim'), { one } = require('./bond_try');
const [MODE, RG] = (process.argv[2] || '').split('@'), [LA, LB] = (RG || '1-72').split('-').map(Number);
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
if (MODE === 'all' || MODE === 'net' || MODE === 'gap') {
  const C = MODE === 'all' ? [[2, 1, 0], [3, 1, 0], [4, 1, 0], [5, 1, 0], [6, 1, 0], [8, 1, 0]] : MODE === 'gap' ? [[4, 4, 150, 200], [5, 5, 100, 430], [4, 3, 120, 800], [6, 6, 150, 430], [8, 8, 100, 800]] : [[4, 4, 80], [5, 4, 350], [3, 2, 800], [2, 2, 500], [8, 6, 200], [8, 8, 350]];
  for (let lv = LA; lv <= LB; lv++) { const t = [], stuck = []; for (const [n, h, lat, gap] of C) { const q = one(lv - 1, n, { humans: h, lat, jit: lat / 3, maxT: lv > 60 ? 420 : 240, ...(gap ? { gap } : {}) }); t.push(Math.round(q.t) + (q.falls ? 'f' + q.falls : '')); if (!q.ok) stuck.push(n + ' 人 ' + lat + 'ms ' + q.why); } say('level ' + lv + (MODE === 'all' ? ' with 2/3/4/5/6/8 people' : ' over the network'), !stuck.length, t.join(' ') + ' ' + stuck.join(' | ')); }
  console.log(fails ? 'SIM FAIL ' + fails : 'SIM OK'); process.exit(fails ? 1 : 0);
}
const first = cs => cs.find(c => !c.off);
function run(o, hook) { // 跑到全部通关（或卡住）。回 { g, st, net, maxRope, stuck }
  const R = start(o), { net, cs } = R; let maxRope = 0, stuck = null, nan = 0; const maxT = o.maxT || 150;
  for (let f = 0; f < 60 * 60 * 25; f++) {
    net.tick(); const c = first(cs), g = c.env.S.g, b = c.bnd(); if (!b || !b.L) continue;
    if (hook) hook(R, f);
    if (f % 6 === 0 && g.ph === 'play') for (const c2 of cs) { if (c2.off) continue; const B = c2.bnd(); if (!B.L || B.t < 1.5 || B.lvKey !== b.lvKey) continue; const ids = c2.env.S.g.ids;
      for (const id of ids) { const q = B.b[id]; if (q && !(isFinite(q.x) && isFinite(q.y))) nan++; }
      if (o.rope !== false) for (let j = 0; j < ids.length - 1; j++) { const p = B.b[B.root[ids[j]]], q = B.b[B.root[ids[j + 1]]]; if (!p || !q || p === q || p.dead || q.dead || !c2.x('bndMine')(p.id) || !c2.x('bndMine')(q.id)) continue; maxRope = Math.max(maxRope, Math.hypot(p.x - q.x, p.y - q.y)); } }
    if (g.ph === 'over') break;
    if (g.ph === 'play' && b.t > maxT) { stuck = 'lv' + (g.lv + 1) + ' t=' + b.t.toFixed(0) + ' ' + g.ids.map(id => Math.round(b.b[id].x) + ',' + Math.round(b.b[id].y)).join(' '); break; }
    if (o.until && o.until(R)) break;
  }
  const c = first(cs); return { R, g: c.env.S.g, st: c.env.S, net, maxRope, stuck, nan, c };
}
const allDone = r => !r.stuck && r.g.ph === 'over' && r.g.res.length === 8 && r.g.lv === 7 && r.g.res.every(x => x && !x.skip && x.s >= 1);
const line = r => r.stuck || r.g.res.map(x => (x.skip ? 'skip' : x.t + 's' + '⭐'.repeat(x.s))).join(' ');

// 1. 一部手机（一个人 + 电脑）：2、3、4、6、8 个身体，8 关全过
for (const [name, o] of [['1 person + 2 computers (solo default)', {}], ['2 bodies', { bots: 1, min2: 1 }], ['4 bodies', { bots: 3 }], ['6 bodies', { bots: 5 }], ['8 bodies', { bots: 7 }]]) {
  const r = run(o); say('chapter 1 (levels 1-8) finish: ' + name, allDone(r), line(r));
  say('  solo sends nothing over the network', r.net.sent === 0 && r.net.saves === 0, r.net.sent + '/' + r.net.saves);
  say('  rope never stretches past the limit, no NaN', r.maxRope < 400 && r.nan === 0, Math.round(r.maxRope) + ' nan ' + r.nan);
  if (!o.bots) { say('  solo adds 2 computer teammates', r.g.ids.length === 3 && r.g.ids.filter(id => id.startsWith('bot')).length === 2); say('  team points to the human only', JSON.stringify(r.st.awarded) === '["p1"]' && r.st.night.p1 === 2, JSON.stringify(r.st.night)); say('  swallow counts recorded', Object.values(r.g.eat).reduce((a, b) => a + b, 0) >= 5, JSON.stringify(r.g.eat)); }
}
// 2. 几部手机，各算各的身体，中间有延迟（8 个人经服务器：0.8 秒才送一次）
for (const [name, o] of [['2 phones, 80 ms', { humans: 2, lat: 80 }], ['3 phones, 150 ms + jitter', { humans: 3, lat: 150, jit: 80 }], ['2 phones + 1 computer, 120 ms', { humans: 2, bots: 1, lat: 120 }], ['4 phones + 2 computers, 150 ms, relay 200 ms', { humans: 4, bots: 2, lat: 150, gap: 200 }], ['6 phones, relay 430 ms', { humans: 6, lat: 100, gap: 430 }], ['8 phones, relay 800 ms', { humans: 8, lat: 100, gap: 800 }], ['3 phones, 350 ms bad network', { humans: 3, lat: 350, jit: 150, gap: 100, maxT: 200 }]]) {
  const r = run({ ...o, rope: false }); say('chapter 1 (levels 1-8) finish: ' + name, allDone(r), line(r));
  const n = o.humans, perS = r.net.sent / ((r.net.now - 1000) / 1000) / n; // 每个人每秒收到几包
  say('  everyone got team points, packets per phone per second', (r.st.awarded || []).length === n, perS.toFixed(1));
}
// 3. 真人照按钮玩（不是自动）：走、跳、卡住就跳起来按住爬；电脑队友要带得动他
{
  const R0 = { best: -1e9, bt: 0, jt: 0, lk: '' };
  const r = run({ auto: false, maxT: 220 }, R => { const c = R.cs[0], B = c.bnd(), g = c.env.S.g, b = B.b.p1, L = B.L; if (!b || g.ph !== 'play' || b.in) { if (B) { B.mv = 0; B.jh = false; } return; }
    const segs = L.segs; let k = 0; while (k < segs.length - 1 && b.x > segs[k].x1) k++; const sg = segs[k], feet = b.y + b.hh, solid = c.x('bndSolid'), others = g.ids.filter(id => id !== 'p1').map(id => B.b[B.root[id]]);
    let mv = 1, jh = !b.g; R0.jt -= 1 / 60;
    if (sg.k === 'exit') { mv = Math.abs(sg.ex - b.x) < 8 ? 0 : sg.ex > b.x ? 1 : -1; jh = false; }
    else if (sg.k === 'ride') { const M = L.movers[sg.mi]; if (b.onM === sg.mi && M.x < M.x1 - 1) { const mid = M.x + M.w / 2 - 20; mv = Math.abs(mid - b.x) < 6 ? 0 : mid > b.x ? 1 : -1; } else if (b.onM !== sg.mi && b.x > sg.ea - 30 && b.x < sg.eb - 24 && !(M.x <= M.x0 + 1)) mv = 0; }
    else if (sg.k === 'toss' && sg.aim.up < 100 && b.x > sg.fx - 50 && b.g && !others.some(o => o.g && o.x > sg.x1)) mv = 0; // 大坑：等有人过去了才跳
    if (b.g && mv && !solid(b.x + mv * 14, feet + 5) && !solid(b.x + mv * 14, feet + 60) && R0.jt <= 0) { B.jq = 1; R0.jt = 0.4; } // 前面是坑：跳
    if (R0.lk !== B.lvKey + g.rs) { R0.lk = B.lvKey + g.rs; R0.best = -1e9; }
    if (b.x > R0.best + 2) { R0.best = b.x; R0.bt = B.t; } else if (!mv) R0.bt = B.t;
    if (b.g && mv && B.t - R0.bt > 0.5 && R0.jt <= 0) { B.jq = 1; R0.jt = 0.5; } // 走不动了（墙 / 风）：跳起来、按住爬
    B.mv = mv; B.jh = jh; });
  say('a real player on the buttons + 2 computers: chapter 1 (levels 1-8)', allDone(r), line(r));
  say('  computers swallowed and spat (not the human doing it)', Object.values(r.g.ate).reduce((a, b) => a + b, 0) >= 4, JSON.stringify(r.g.ate));
}
// 4. 真人自己吞、自己瞄准吐（第 3 关），再按住跳爬上去
{
  let phase = 0, ate = null, landed = false, big = false;
  const r = run({ lv: 3, auto: false, until: R => R.cs[0].env.S.g.lv > 2 || R.cs[0].env.S.g.ph === 'clear', maxT: 60 }, R => { const c = R.cs[0], B = c.bnd(), g = c.env.S.g, b = B.b.p1, sg = B.L.segs[0]; if (g.lv !== 2 || g.ph !== 'play') return;
    const kid = c.x('bndKid')(g, 'p1');
    if (phase === 0) { B.mv = Math.abs(sg.fx - b.x) < 5 ? 0 : sg.fx > b.x ? 1 : -1; const near = g.ids.map(id => B.b[id]).find(o => o.id !== 'p1' && Math.hypot(o.x - b.x, o.y - b.y) < 50); if (!B.mv && near && b.g) { B.eatQ = 1; phase = 1; } }
    else if (phase === 1) { if (kid) { ate = kid; big = B.mass.p1 === 2 && b.hh === 22; if (b.cd <= 0) { const a = c.x('bndAim')(sg.aim); c.x('bndSpit')(g, b, a.a, a.p); phase = 2; } } }
    else if (phase === 2) { const o = B.b[ate]; if (o && !o.in && o.g && o.x > sg.x1) { landed = true; phase = 3; } }
    else { B.mv = 1; B.jh = true; if (b.g && B.t % 0.6 < 0.02) B.jq = 1; } });
  say('human swallows a teammate (button) → fat body', !!ate && big, ate);
  say('human aims and spits him onto the ledge', landed);
  say('then climbs the rope (hold jump) and the level clears', !r.stuck && (r.g.ph === 'clear' || r.g.lv > 2), r.stuck || '');
}
// 5. 喊「吐我！」：电脑把喊的人吞了吐过去（第 3 关）
{
  let said = 0, wasIn = false, across = false;
  const r = run({ lv: 3, auto: false, until: () => across, maxT: 60 }, R => { const c = R.cs[0], B = c.bnd(), g = c.env.S.g, b = B.b.p1, sg = B.L.segs[0]; if (g.lv !== 2) return;
    if (b.in) wasIn = true; if (wasIn && !b.in && b.g && b.x > sg.x1) across = true;
    if (!wasIn) { B.mv = b.x < sg.fx - 40 ? 1 : 0; if (!B.mv && B.t - said > 2) { said = B.t; c.x('bndSay')('p1', '吐我！', 1); } } else B.mv = 0; });
  say('shout 吐我 → a computer swallows me and spits me up where I could not jump', wasIn && across, r.stuck || '');
}
// 6. 被吞的人连按 3 下跳会逃出来；被吞的时候跟着走
{
  const R = start({ bots: 1, min2: 1, auto: false }), c = R.cs[0]; for (let f = 0; f < 90; f++) R.net.tick();
  const B = c.bnd(), g = c.env.S.g, bot = g.ids.find(id => id !== 'p1'); B.gag = 1; B.b[bot].x = B.b.p1.x + 20; c.x('bndGoIn')(g, B.b.p1, bot); R.net.tick();
  say('swallowed: I am inside the computer', B.b.p1.in === bot && B.root.p1 === bot);
  for (let f = 0; f < 30; f++) R.net.tick(); say('inside: I move with him', Math.abs(B.b.p1.x - B.b[bot].x) < 8);
  for (let j = 0; j < 3; j++) { B.jq = 1; for (let f = 0; f < 6; f++) R.net.tick(); }
  say('3 quick jumps → escaped', !B.b.p1.in && B.root.p1 === 'p1');
  // 连环吞：吞了人的人还可以被别人吞
  const R2 = start({ bots: 2, auto: false }), c2 = R2.cs[0]; for (let f = 0; f < 90; f++) R2.net.tick(); const B2 = c2.bnd(), g2 = c2.env.S.g, [a, b2, c3] = g2.ids; B2.gag = 1;
  for (const id of g2.ids) B2.b[id].x = 200; c2.x('bndGoIn')(g2, B2.b[c3], b2); c2.x('bndGoIn')(g2, B2.b[b2], a); R2.net.tick();
  say('chain swallow: 3 in one body', B2.mass[a] === 3 && B2.root[c3] === a, JSON.stringify(B2.mass));
  say('cannot swallow the one whose belly you are in', c2.x('bndGoIn')(g2, B2.b[a], c3) === false);
}
// 6b. 贴着右边的墙吞人变胖，再往回走：不可以穿到墙的另一边（2026-12-23 真的发生过，整队卡死）
{
  const R = start({ bots: 1, min2: 1, auto: false }), c = R.cs[0]; for (let f = 0; f < 90; f++) R.net.tick();
  const B = c.bnd(), g = c.env.S.g, bot = g.ids.find(id => id !== 'p1'), W = B.L.W, fy = B.L.exit.y + B.L.exit.h; B.gag = 1; B.botsOff = 1;
  Object.assign(B.b.p1, { x: W - 15, y: fy - 18 }); Object.assign(B.b[bot], { x: W - 40, y: fy - 18 }); for (let f = 0; f < 5; f++) R.net.tick();
  c.x('bndGoIn')(g, B.b[bot], 'p1'); B.mv = -1; for (let f = 0; f < 40; f++) R.net.tick();
  say('fat next to the wall, then walk away: stays inside the level', B.b.p1.x < W && B.b.p1.x > W - 200 && B.b.p1.hw === 19, Math.round(B.b.p1.x) + ' W ' + W);
}
// 7. 掉下去 → 全队回存档点，不会失败；次数有记
{
  let pushed = 0, back = false, cpAt = null;
  const r = run({ lv: 4, bots: 2, until: () => back, maxT: 80 }, R => { const c = R.cs[0], B = c.bnd(), g = c.env.S.g; if (g.lv !== 3) return;
    if (!pushed && g.cp >= 1) { pushed = 1; cpAt = B.L.segs[0].ax; for (const id of g.ids) { const b = B.b[id]; b.x = B.L.segs[0].fx + 90; b.y = B.L.kill + 20; b.g = false; b.on = null; } }
    if (pushed && g.rs >= 1 && g.ids.every(id => !B.b[id].dead && B.b[id].y < 50 && B.b[id].x > cpAt - 60)) back = true; });
  say('someone falls → whole team back at the checkpoint (not the level start)', back, r.stuck || '');
  say('fall counted', Object.values(r.g.falls || {}).reduce((a, b) => a + b, 0) >= 1 && r.g.lf >= 1 && r.g.rs === 1, JSON.stringify(r.g.falls));
}
// 8. 几部手机：投票跳过 / 重来；房主走了别人接手；中途进来的人下一关绑上
{
  const R = start({ humans: 3, lat: 100, auto: false }), { net, cs } = R; for (let f = 0; f < 120; f++) net.tick();
  cs[1].x('bndVote')('skip'); for (let f = 0; f < 40; f++) net.tick();
  say('1 of 3 votes skip: not yet', cs[0].env.S.g.lv === 0 && Object.keys(cs[0].env.S.g.vote.skip || {}).length === 1);
  cs[2].x('bndVote')('skip'); for (let f = 0; f < 40; f++) net.tick();
  say('2 of 3 votes skip: next level, marked skipped', cs[0].env.S.g.lv === 1 && cs[0].env.S.g.res[0].skip === 1);
  const rn = cs[0].env.S.g.rn || 0; cs[0].x('bndVote')('re'); for (let f = 0; f < 40; f++) net.tick();
  say('host presses restart: at once', cs[2].env.S.g.rn === rn + 1 && cs[2].env.S.g.lv === 1);
  for (const c of cs) c.bnd().auto = 1;
  // 新的人进房间（还没绑上）
  net.truth.players.push({ id: 'p9', name: 'p9' }); net.push(); let f = 0; while (cs[0].env.S.g.lv === 1 && f++ < 60 * 60) net.tick();
  say('level cleared with 3 phones', cs[0].env.S.g.lv === 2, 'lv ' + cs[0].env.S.g.lv);
  say('late joiner not tied on yet because he is not online', !cs[0].env.S.g.ids.includes('p9'));
  // 房主走了：p2 变房主，电脑代替 p1 走
  cs[0].off = true; net.truth.hostId = 'p2'; net.setOnline(); for (f = 0; f < 30; f++) net.tick(); net.push(); f = 0;
  while (first(cs).env.S.g.lv < 3 && f++ < 60 * 90) net.tick();
  say('host left mid-level: the others still clear it (new host drives his body)', first(cs).env.S.g.lv === 3, 'lv ' + first(cs).env.S.g.lv + ' t ' + first(cs).bnd().t.toFixed(0));
}
// 9. 每一关的 🥭：两个人叠起来跳就拿得到（2、4、8 个人）
{
  const bad = []; for (let lv = 1; lv <= 72; lv++) for (const n of [2, 4, 8]) {
    const R = start({ bots: n - 1, min2: n === 2, lv, auto: false }), c = R.cs[0]; for (let f = 0; f < 20; f++) R.net.tick(); const B = c.bnd(), g = c.env.S.g, L = B.L, C = L.coin; B.gag = 1; B.botsOff = 1; if (!C) { bad.push('L' + lv + ' no mango'); break; }
    const fy = Math.min(...L.solids.filter(s => s.x < C.x - 20 && s.x + s.w > C.x + 20 && s.y > C.y).map(s => s.y)); let got = 0;
    g.ids.forEach((id, i) => { const b = B.b[id]; b.x = C.x - (i > 1 ? 30 + i * 3 : 0); b.y = i === 0 ? fy - 55 : fy - 18; b.vx = b.vy = 0; b.on = null; b.g = false; }); for (let f = 0; f < 20; f++) R.net.tick();
    for (let t = 0; t < 3 && !got; t++) { B.jq = 1; for (let f = 0; f < 60; f++) { R.net.tick(); if (c.x('bndOn')(c.env.S.g)['$']) { got = 1; break; } } } if (!got) bad.push('L' + lv + ' n' + n);
  }
  say('the mango of every level can be reached by two people stacked (2, 4, 8 people)', !bad.length, bad.join(' '));
}
// 10. 更新前开的旧局（状态里没有 v）：照旧的 8 关走完，不会坏
{
  const R = start({ bots: 2 }), { net } = R; let g = net.truth && net.truth.game || R.cs[0].env.S.g; delete g.v; for (const c of R.cs) { delete c.env.S.g.v; } let f = 0, old = true;
  while (R.cs[0].env.S.g.ph !== 'over' && f++ < 60 * 60 * 15) { net.tick(); const L = R.cs[0].bnd() && R.cs[0].bnd().L; if (f > 5 && L && L.v) old = false; } g = R.cs[0].env.S.g;
  say('a game that was started before the update finishes its own 8 levels', old && g.ph === 'over' && g.lv === 7 && !g.v && g.res.length === 8 && g.res.every(x => x && !x.skip), g.ph + ' lv ' + (g.lv + 1));
}
// 10b. v0.144.0 开的局（有 v、没有 r）：40 关旧排法，照旧的路走完这一章
for (const lv of [16, 37]) {
  const R = start({ bots: 3, lv }), { net } = R; for (const c of R.cs) delete c.env.S.g.r; if (net.truth && net.truth.game) delete net.truth.game.r; let f = 0, W = 0; while (R.cs[0].env.S.g.ph !== 'over' && f++ < 60 * 60 * 20) { net.tick(); const B = R.cs[0].bnd(); if (f === 30) W = B.L.W; }
  const g = R.cs[0].env.S.g, W2 = (R2 => { for (let q = 0; q < 30; q++) R2.net.tick(); return R2.cs[0].bnd().L.W; })(start({ bots: 3, lv })); say('a game started on v0.144.0 keeps its own layout from level ' + lv + ' to the end of the chapter', g.ph === 'over' && !g.r && g.lv % 8 === 7 && W !== W2, g.ph + ' lv ' + (g.lv + 1) + ' long ' + Math.round(W) + ' / new ' + Math.round(W2));
}
// 11. 重来：门、板、碎板、箱子、剪断的绳子全部复位（第 11 关箱子、第 31 关分路）
for (const lv of [6, 11, 14, 19, 31, 50, 58, 66]) {
  const R = start({ bots: 3, lv }), c = R.cs[0]; let f = 0; while (c.env.S.g.ph === 'play' && f++ < 60 * 90 && !(c.env.S.g.cp >= 1 || c.bnd().done >= 3)) R.net.tick();
  c.x('bndVote')('re'); for (let q = 0; q < 30; q++) R.net.tick(); const B = c.bnd(), g = c.env.S.g, R9 = start({ bots: 3, lv }); for (let q = 0; q < 30; q++) R9.net.tick(); const L0 = R9.cs[0].bnd().L; // 跟一局全新的比
  say('restart level ' + lv + ': everything back to the start', g.lv === lv - 1 && !(g.cp > 0) && !B.cut === !R9.cs[0].bnd().cut && B.L.doors.every((d, j) => Math.abs(d.open - L0.doors[j].open) < 0.2) && B.L.tiles.every(t => !t.gone) && B.L.crates.every((k, j) => Math.abs(k.x - L0.crates[j].x) < 30) && g.ids.every(id => B.b[id].x < 300), 'cp ' + g.cp + ' x ' + g.ids.map(id => Math.round(B.b[id].x)).join(' '));
}
// 12. 有人锁屏（线还连着、画面关了）：房主帮他走，大家不用等他；他醒来接着在队伍旁边，不会回到锁屏那个地方
for (const [lv, who, name] of [[3, 2, 'a guest'], [10, 2, 'a guest'], [20, 1, 'a guest'], [41, 3, 'a guest'], [46, 4, 'a guest'], [50, 2, 'a guest'], [58, 4, 'a guest'], [67, 3, 'a guest']]) {
  const R = start({ humans: 5, lat: 120, jit: 60, lv }), { net, cs } = R; let f = 0, far = 0; for (; f < 60 * 8; f++) net.tick(); cs[who].lock(300000);
  while (cs[0].env.S.g.lv === lv - 1 && cs[0].env.S.g.ph === 'play' && f++ < 60 * 290) net.tick();
  say(name + ' locks his phone on level ' + lv + ' for 5 minutes: the others finish without waiting', !(cs[0].env.S.g.lv === lv - 1 && cs[0].env.S.g.ph === 'play'), Math.round(f / 60) + 's');
  const R2 = start({ humans: 5, lat: 120, jit: 60, lv }), n2 = R2.net, c2 = R2.cs; for (f = 0; f < 60 * 8; f++) n2.tick(); c2[who].lock(25000); for (f = 0; f < 60 * 29 && c2[0].env.S.g.ph === 'play'; f++) n2.tick();
  const B = c2[who].bnd(), H = c2[0].bnd(), id = c2[who].id, ids = c2[0].env.S.g.ids; if (c2[0].env.S.g.ph === 'play' && B.lvKey === H.lvKey) { const i = ids.indexOf(id), nb = [ids[i - 1], ids[i + 1]].filter(Boolean).map(q => B.b[q]); far = Math.min(...nb.map(q => Math.hypot(q.x - B.b[id].x, q.y - B.b[id].y))); const d = Math.hypot(H.b[id].x - B.b[id].x, H.b[id].y - B.b[id].y); say('  he wakes up after 25 seconds on level ' + lv + ' next to the team, same place on both phones', far < 560 && d < 160, Math.round(far) + ' / ' + Math.round(d)); }
}
// 13. 房主刚不见，接手的人刚好掉下去（那一下没有人收到）：他当了房主要自己算，全队回存档点，不会一个人躺在下面、大家永远过不了关
{
  const R = start({ humans: 3, lat: 120, jit: 60, lv: 9 }), { net, cs } = R; let f = 0; for (; f < 60 * 8; f++) net.tick(); cs[0].lock(9e8); for (f = 0; f < 60; f++) net.tick();
  const q = cs[1].bnd(), b = q.b.p2; b.dead = 1; b.fellAt = net.now; cs[1].x('bndEvent')({ k: 'fall', id: 'p2', q: q.rs }); for (f = 0; f < 60 * 11; f++) net.tick(); net.truth.hostId = 'p2'; net.push(); for (f = 0; f < 60 * 6; f++) net.tick();
  const g = cs[1].env.S.g; say('the host is gone and the one who takes over has just fallen: the team goes back to the checkpoint', g.rs >= 1 && !b.dead, 'rs ' + g.rs + ' dead ' + b.dead);
  while (cs[1].env.S.g.lv === 8 && cs[1].env.S.g.ph === 'play' && f++ < 60 * 200) net.tick(); say('  and the level can still be finished', cs[1].env.S.g.ph !== 'play' || cs[1].env.S.g.lv > 8, Math.round(f / 60) + 's');
}
// 13b. 新机关（拉锚、照号码、吊环、星核）走到一半房主锁屏，换人接手：照样过得到
for (const lv of [50, 58, 65, 66]) {
  const R = start({ humans: 4, lat: 120, jit: 60, lv }), { net, cs } = R; let f = 0; for (; f < 60 * 12; f++) net.tick(); cs[0].lock(9e8); for (f = 0; f < 60 * 8; f++) net.tick(); net.truth.hostId = 'p2'; net.push();
  while (cs[1].env.S.g.lv === lv - 1 && cs[1].env.S.g.ph === 'play' && f++ < 60 * 280) net.tick(); say('the host locks his phone in the middle of level ' + lv + ': the next host and the others still finish', cs[1].env.S.g.ph !== 'play' || cs[1].env.S.g.lv !== lv - 1, Math.round(f / 60) + 's');
}
// 13c. v0.149.0 开的局（r = 2）：第 6 章照旧走完，再开新的一章就是第 49 关
{
  const R = start({ bots: 3, lv: 47 }), { net } = R; for (const c of R.cs) c.env.S.g.r = 2; if (net.truth && net.truth.game) net.truth.game.r = 2; let f = 0; while (R.cs[0].env.S.g.ph !== 'over' && f++ < 60 * 60 * 15) net.tick(); const g = R.cs[0].env.S.g;
  say('a game started on v0.149.0 finishes chapter 6', g.ph === 'over' && g.lv === 47, g.ph + ' lv ' + (g.lv + 1) + ' next ' + R.cs[0].x('bndNextAt')());
}
// 14. 房主刚不见的时候有人踩了板 / 拿到钥匙：接手的房主要记下来，晚回来的人看到的门才会是开的
{
  const R = start({ humans: 4, lat: 120, jit: 60, lv: 9, auto: false }), { net, cs } = R; let f = 0; for (; f < 60 * 3; f++) net.tick(); cs[0].lock(9e8); cs[3].off = true; for (f = 0; f < 60; f++) net.tick();
  cs[2].x('bndEvent')({ k: 'on', ch: 'zz' }); cs[2].x('bndEvent')({ k: 'key', id: 'p3' }); for (f = 0; f < 60 * 11; f++) net.tick(); net.truth.hostId = 'p2'; net.push(); for (f = 0; f < 60 * 7; f++) net.tick();
  say('what was switched on while nobody was the host is saved by the next host', !!(net.truth.g.on || {}).zz && net.truth.g.key === 'p3', JSON.stringify(net.truth.g.on) + ' ' + net.truth.g.key);
}
// 15. 有人断线十几秒再回来，大家和房主帮他走的身体刚过了一道门（离他 240，不够远、不会自动拉过去）：他要接着那个位置，不会一个人留在关了的门后面（门要队友踩才开 = 全队过不了关）
for (const [lv, k] of [[45, 'split'], [45, 'rush']]) {
  const R = start({ humans: 5, lat: 120, jit: 60, lv, auto: false }), { net, cs } = R, q = cs[4]; let f = 0; for (const c of cs) c.bnd().botsOff = 1; for (; f < 60 * 3; f++) net.tick(); const B = cs[0].bnd(), sg = B.L.segs.find(s => s.k === k), y = sg.ay - 20, D = k === 'rush' ? B.L.doors[sg.di].x : sg.xe;
  const to = (c, id, x) => Object.assign(c.bnd().b[id], { x, y, vx: 0, vy: 0, in: null, on: null, g: false }); for (const c of cs) cs.forEach((d, i) => to(c, d.id, d === q ? sg.x1 + 10 - 200 : sg.ax + i * 12)); to(q, 'p5', D - 60); for (f = 0; f < 30; f++) net.tick();
  q.off = true; net.setOnline(); for (f = 0; f < 60 * 6; f++) net.tick(); to(cs[0], 'p5', sg.ax + 48); for (f = 0; f < 60 * 5; f++) net.tick(); q.off = false; net.setOnline(); net.push(); for (f = 0; f < 60 * 8; f++) net.tick();
  const d = [q, cs[0], cs[1]].map(c => Math.round(c.bnd().b.p5.x - sg.ax)); say('level ' + lv + ' ' + k + ': one drops out while the team passes the gate, comes back on their side of it', d.every(v => v > -60), d.join(' '));
}
// 16. 中途进来的人：画面要讲下一关就可以玩（以前只有「这局你在旁边看」，以为进不来）
{
  const c = start({ humans: 3, lv: 3 }).cs[0], see = you => c.env.GAMES.bond.render({ g: c.env.S.g, gid: 1, you }).html; say('someone who joins in the middle is told he plays from the next level', /下一关你就/.test(see('p9')) && !/下一关你就/.test(see('p2')));
}
console.log(fails ? 'SIM FAIL ' + fails : 'SIM OK');
process.exit(fails ? 1 : 0);
