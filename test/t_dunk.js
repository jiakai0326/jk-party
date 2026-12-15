// ⛹️ 街球单挑：运球往前、被挡住、胯下晃倒、灌篮（晃倒暴扣 +4）、跳投三分、太大力不进、10 秒违例、被抄；
// 注入整只手（21 点）：上下拍 = 运球、快甩 = 胯下、停 → 推 = 投；手指：点 / 左右滑 / 往上滑；分数同步、时间到排名；一个人有电脑。
// 开局后把 DK.TIME 改成 60 秒（测试项目多，30 秒不够）。
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const X = (c, f, a) => c.ev(f, a);
const shorten = c => X(c, () => { window.__party.x('DK').TIME = 60; });
const S = c => X(c, () => { const d = window.__party.x('dk'); return { my: { ...d.my }, pl: { ...d.pl }, df: { ...d.df }, ph: d.pos.ph, broke: d.pos.broke, pops: d.pops.map(p => p.txt).join(' | '), dist: Math.hypot(d.pl.x, d.pl.z) }; });
const waitLive = async c => { for (let i = 0; i < 40; i++) { if ((await S(c)).ph === 'live') return true; await sleep(100); } return false; };
// 走到防守的人前面被挡住：把防守的放在正前方
const drib = async (c, n, gap = 380) => { for (let i = 0; i < n; i++) { await X(c, () => window.__party.x('dkBounce')(performance.now())); await sleep(gap); } };
(async () => {
  await boot({ lat: 30, args: FAKE });
  const perm = ['camera'];
  const a = await client('Jia Kai', { perm }); const code = (await a.st()).code;
  const b = await client('小明', { room: code, perm }); await sleep(800);
  await a.ev(() => window.__party.lobby.pickGame('dunk')); await sleep(300); await a.ev(() => window.__party.lobby.start()); await sleep(1500);
  await shorten(a); await shorten(b);
  let st = await b.st(); const ia = await a.ev(() => window.__party.me.id), ib = await b.ev(() => window.__party.me.id);
  console.log('started', st.phase === 'play' && st.game === 'dunk', 'players', st.g.ids.length, 'no bot', !st.g.ids.some(id => id.startsWith('bot')), 'hand', await X(b, () => window.__party.x('dk').hand.st));
  await b.shot('dunk_count'); await sleep(2500);
  // 1) 小明：运球往前 → 撞到防守的 → 被挡住
  let s0 = await S(b); await drib(b, 3); let s1 = await S(b);
  console.log('dribble moves forward until the defender stands in the way', s1.pl.z < s0.pl.z - 0.8 && s1.pl.z - s1.df.z < 1.15, s0.pl.z.toFixed(2), '→', s1.pl.z.toFixed(2), 'defender in front', s1.df.z < s1.pl.z);
  await X(b, () => { const d = window.__party.x('dk'); d.df.x = d.pl.x; d.df.z = d.pl.z - 0.9; d.pl.tx = d.pl.x; });
  await drib(b, 3, 300); let s2 = await S(b);
  console.log('blocked by defender', s2.pl.z > s2.df.z + 0.85, /被挡住/.test(s2.pops), 'still live', s2.ph === 'live');
  await b.shot('dunk_block');
  // 2) 胯下 → 晃倒
  await X(b, () => window.__party.x('dkCross')(1, performance.now())); await sleep(250); let s3 = await S(b); await b.shot('dunk_break');
  console.log('crossover breaks ankles', s3.df.fall > 0, s3.broke === 1, s3.my.breaks === 1, /晃倒/.test(s3.pops));
  // 3) 晃倒后一路运到篮下 → 灌篮（晃倒暴扣 +4）
  await X(b, () => { window.__party.x('dk').pl.tx = 0; });
  for (let i = 0; i < 14 && (await S(b)).dist >= 1.85; i++) await drib(b, 1, 260);
  let s4 = await S(b); console.log('reached the rim', s4.dist < 1.9, s4.dist.toFixed(2));
  const dk1 = await X(b, () => window.__party.x('dkShoot')(1, 0, 'test')); await sleep(480); await b.shot('dunk_slam'); await sleep(900);
  let s5 = await S(b); console.log('dunk after ankle break', !!(dk1 && dk1.dunk), !dk1.blocked, s5.my.dunks === 1, s5.my.pts === 4, /晃倒暴扣/.test(s5.pops), 'pts', s5.my.pts);
  await sleep(900); st = await a.st(); console.log('score synced to host', (st.g.pts[ib] || 0) === s5.my.pts, (st.g.dunks || {})[ib] === 1, (st.g.breaks || {})[ib] === 1);
  const chip = await a.ev(id => { const e = document.querySelector(`.hp-chip[data-dk="${id}"] b`); return e ? e.textContent : ''; }, ib); console.log('host scoreboard shows it', chip === String(s5.my.pts));
  // 4) 新回合：三分线外跳投（力、方向刚好；防守干扰也算进）
  console.log('new possession', await waitLive(b)); await X(b, () => { window.__party.x('dk').rnd = () => 0; });
  let s6 = await S(b); await X(b, () => window.__party.x('dkShoot')(1, 0, 'test')); await sleep(400); await b.shot('dunk_shot'); await sleep(1300);
  let s7 = await S(b); console.log('three pointer goes in', s6.dist >= 6.7, s7.my.made === 2, s7.my.pts === 7, /三分/.test(s7.pops), 'pts', s7.my.pts);
  // 5) 太大力 → 不进
  await waitLive(b); await X(b, () => window.__party.x('dkShoot')(1.6, 0, 'test')); await sleep(1900); let s8 = await S(b);
  console.log('too strong misses', s8.my.made === 2 && s8.my.shots === 3 && s8.my.streak === 0, /太大力/.test(s8.pops), '|', s8.pops);
  // 6) 10 秒违例（改成 1.5 秒测）、被挡住太久被抄
  await waitLive(b); await X(b, () => { window.__party.x('DK').CLOCK = 1.5; }); await sleep(1900); let s9 = await S(b);
  console.log('shot clock turnover', s9.ph === 'done', /秒没出手/.test(s9.pops)); await X(b, () => { window.__party.x('DK').CLOCK = 10; });
  await waitLive(b); await X(b, () => { const d = window.__party.x('dk'); d.df.x = d.pl.x; d.df.z = d.pl.z - 0.9; });
  const stk = []; for (let i = 0; i < 14; i++) { stk.push(await X(b, () => { const d = window.__party.x('dk'); d.pl.tx = d.pl.x; d.df.x = d.pl.x; window.__party.x('dkBounce')(performance.now()); return d.pos.ph + ':' + d.pos.stuck.toFixed(2) + ':' + (d.pl.z - d.df.z).toFixed(2); })); await sleep(250); }
  let s10 = await S(b); console.log('stuck log', stk.join(' ')); console.log('stuck too long gets stolen', /抄走/.test(s10.pops), s10.ph);
  // 7) Jia Kai：真的手（21 点）。steps：['still',n] ['drib',n] ['xo',n,dx] ['push',n,dx,sp]，每步 40ms
  await waitLive(a);
  const hand = steps => X(a, steps => { const P = window.__party.x, H0 = P('dk').hand;
    const mk = (x, y, s) => { const asp = 4 / 3, pts = []; pts[0] = { x, y: y + 0.5 * s };
      [[1, -0.45], [5, -0.3], [9, -0.1], [13, 0.1], [17, 0.3]].forEach(([i, o]) => { const bx = x + o * s / asp, by = y - (i === 1 ? 0.1 : 0.5) * s; pts[i] = { x: bx, y: by }; for (let j = 1; j <= 3; j++) pts[i + j] = { x: bx + (i === 1 ? -0.12 * j * s / asp : 0), y: by + (i === 1 ? -0.12 * j * s : -0.3 * j * s) }; });
      return pts.map(p => ({ x: 1 - p.x, y: p.y, z: 0 })); };
    let t = Math.max(performance.now(), (H0.cd || 0) + 50); const st0 = { x: 0.5, y: 0.62 }; let { x, y } = st0, k0 = 0; const s = 0.2, log = [];
    const z0 = P('dk').pl.goal;
    for (const [kind, n, dx, sp] of steps) for (let i = 0; i < n; i++) {
      if (kind === 'drib') { y = 0.62 + 0.09 * Math.sin((k0++) * Math.PI / 3); }
      if (kind === 'xo') x += dx; if (kind === 'push') { y -= sp * 0.04; x += (dx || 0) * 0.04; }
      P('dkHandLm')(t, mk(x, y, s), 4 / 3); log.push(P('dk').hand.ph); t += 40; }
    const d = P('dk'); return { goalMoved: z0 - d.pl.goal, shots: d.my.shots, breaks: d.my.breaks, last: d.hand.lastShot, ph: d.pos.ph, tx: d.pl.tx, log: log.join(',') }; }, steps);
  const h1 = await hand([['drib', 24]]); await sleep(300);
  console.log('hand up-down dribbles forward', h1.goalMoved > 1.5, 'moved', h1.goalMoved.toFixed(2), 'no accidental shot', h1.shots === 0);
  await X(a, () => { const d = window.__party.x('dk'); d.df.x = d.pl.x; d.df.z = d.pl.z - 0.9; d.df.fall = 0; });
  const h2 = await hand([['still', 3], ['xo', 3, 0.09]]); await sleep(200);
  console.log('hand quick swipe = crossover, breaks ankles', h2.breaks === 1, 'hand right → player goes right', h2.tx > 0.5, h2.tx.toFixed(2));
  await sleep(400); await a.shot('dunk_hand');
  const h3 = await hand([['still', 9], ['push', 9, 0, 1.9], ['still', 2]]); await sleep(1600); h3.shots = (await S(a)).my.shots; h3.last = await X(a, () => window.__party.x('dk').hand.lastShot);
  console.log('hand set → push shoots', h3.shots === 1 && !!h3.last, h3.last ? `r ${h3.last.r.toFixed(2)} a ${h3.last.a.toFixed(1)}` : 'none', h3.log.replace(/(\w+)(,\1)+/g, '$1…').slice(-60));
  // 8) 手指：点 = 运球、左右滑 = 胯下、往上滑 = 投
  await waitLive(b); const box = await b.page.locator('#dkcv canvas').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height * 0.7;
  await X(b, () => { window.__party.x('dk').df.fall = 5; }); let t0 = await S(b); await b.page.mouse.click(cx, cy); await sleep(500); let t1 = await S(b);
  const sw = async (dx, dy) => { await b.page.mouse.move(cx, cy); await b.page.mouse.down(); for (let i = 1; i <= 6; i++) { await b.page.mouse.move(cx + dx * i / 6, cy + dy * i / 6); await sleep(16); } await b.page.mouse.up(); await sleep(200); };
  await sw(-140, 0); let t2 = await S(b);
  await sw(0, -260); await sleep(200); let t3 = await S(b);
  console.log('tap dribbles', t1.pl.z < t0.pl.z - 0.3, 'swipe side = crossover', t2.pl.xoDir === -1, 'swipe up shoots', t3.my.shots === t2.my.shots + 1);
  // 时间到
  for (let i = 0; i < 70 && (await b.st()).g.ph !== 'over'; i++) await sleep(1000);
  st = await b.st(); console.log('game over with ranking', st.g.ph === 'over', 'rank', st.g.rank.length === 2, 'winner has most', (st.g.pts[st.g.rank[0]] || 0) >= (st.g.pts[st.g.rank[1]] || 0), 'pts', st.g.pts[ia] || 0, st.g.pts[ib] || 0, 'endcard', await b.has('.endcard .erow'));
  await sleep(1200); await b.shot('dunk_end');
  await a.ev(() => window.__party.lobby.toLobby()); await sleep(600);
  console.log('back to lobby', (await b.st()).phase === 'lobby', 'camera stopped', await b.ev(() => !window.__party.x('dk')));
  await done([a, b]);
  // 一个人：电脑陪
  await boot({ lat: 0, args: FAKE });
  const s = await client('独自', { perm }); await s.ev(() => window.__party.lobby.pickGame('dunk')); await sleep(200); await s.ev(() => window.__party.lobby.start()); await sleep(600);
  await shorten(s); let sg = (await s.st()).g; const bot = sg.ids.find(id => id.startsWith('bot'));
  await sleep(3200); await drib(s, 2); await s.shot('dunk_solo');
  for (let i = 0; i < 70 && (await s.st()).g.ph !== 'over'; i++) await sleep(1000);
  sg = (await s.st()).g; console.log('solo has bot', !!bot, 'players', sg.ids.length, 'bot scored', (sg.pts[bot] || 0) > 0, 'over', sg.ph === 'over', 'rank', sg.rank.length);
  console.log('ERRORS', JSON.stringify(await done([s])));
})();
