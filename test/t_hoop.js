// 🏀 手势投篮：对的方向 / 力会进、偏了 / 太大力太小力不进、注入手的位置序列会投、手指往上滑会投、
// 分数同步到另一部、时间到有排名；一个人有电脑陪。物理也直接用 hpSim 扫一遍。
// 为了快，开局后把 HP.TIME 改成 30 秒（篮框 24 秒开始动）。
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const X = (c, f, a) => c.ev(f, a);
const shorten = c => X(c, () => { const H = window.__party.x('HP'); H.TIME = 30; H.MOVE_AT = 24; });
const my = c => X(c, () => ({ ...window.__party.x('hp').my }));
const pops = c => X(c, () => window.__party.x('hp').pops.map(p => p.txt).join(' | '));
(async () => {
  await boot({ lat: 30, args: FAKE });
  const perm = ['camera'];
  const a = await client('Jia Kai', { perm }); const code = (await a.st()).code;
  const b = await client('小明', { room: code, perm }); await sleep(800);
  await a.ev(() => window.__party.lobby.pickGame('hoop')); await sleep(300); await a.ev(() => window.__party.lobby.start()); await sleep(1500);
  await shorten(a); await shorten(b);
  let st = await b.st(); const ia = await a.ev(() => window.__party.me.id), ib = await b.ev(() => window.__party.me.id);
  console.log('started', st.phase === 'play' && st.game === 'hoop', 'players', st.g.ids.length, 'no bot', !st.g.ids.some(id => id.startsWith('bot')), 'hand status', await X(b, () => window.__party.x('hp').hand.st));
  // 物理：直接扫
  const sim = await X(a, () => { const f = window.__party.x('hpSim'); return { perfect: f(1, 0).res, okSoft: f(0.9, 0).res, okHard: f(1.15, 3).res, right15: f(1, 15).res, left15: f(1, -15).res, weak: f(0.6, 0).res, strong: f(1.6, 0).res, handOk: f(1.1, 5, 0, true).res }; });
  console.log('physics', JSON.stringify(sim), 'ok', sim.perfect === 'in' && sim.okSoft === 'in' && sim.okHard === 'in' && sim.right15 === 'out' && sim.left15 === 'out' && sim.weak === 'out' && sim.strong === 'out' && sim.handOk === 'in');
  await b.shot('hoop_count');
  await sleep(2400); // 等倒数
  // 小明：对的方向、对的力 → 进
  const shot1 = await X(b, () => !!window.__party.x('hpShoot')(1, 0, 'test')); await sleep(450); await b.shot('hoop_fly'); await sleep(1100);
  let m = await my(b); console.log('good shot goes in', shot1 && m.made === 1 && m.pts >= 2, JSON.stringify(m), await pops(b));
  await sleep(700); st = await a.st(); console.log('score synced to host', (st.g.pts[ib] || 0) === m.pts, 'host sees', st.g.pts[ib]);
  const chip = await a.ev(id => { const e = document.querySelector(`.hp-chip[data-hp="${id}"] b`); return e ? e.textContent : ''; }, ib); console.log('host scoreboard shows it', chip === String(m.pts));
  // 偏右 15°、太小力、太大力 → 不进
  await X(b, () => window.__party.x('hpShoot')(1, 15, 'test')); await sleep(1500); const p1 = await pops(b);
  await X(b, () => window.__party.x('hpShoot')(0.6, 0, 'test')); await sleep(1500); const p2 = await pops(b);
  await X(b, () => window.__party.x('hpShoot')(1.6, 0, 'test')); await sleep(1700); const p3 = await pops(b);
  m = await my(b); console.log('bad shots miss', m.made === 1 && m.shots === 4 && m.streak === 0, 'reasons', /偏右/.test(p1), /太小力/.test(p2), /太大力/.test(p3), '|', p1, '|', p2, '|', p3);
  // Jia Kai：注入整只手（21 点）做投篮动作：举手停一下 → 往上推 → （压手腕）
  // steps：[['still',n] | ['push',n,dx,sp] | ['flick',n] | ['move',n]]，每步 40ms
  const hand = steps => X(a, steps => { const P = window.__party.x, H0 = P('hp').hand;
    const mk = (x, y, s, down) => { const asp = 4 / 3, pts = []; pts[0] = { x, y: y + 0.5 * s };
      [[1, -0.45], [5, -0.3], [9, -0.1], [13, 0.1], [17, 0.3]].forEach(([i, o]) => { const bx = x + o * s / asp, by = y - (i === 1 ? 0.1 : 0.5) * s; pts[i] = { x: bx, y: by }; for (let j = 1; j <= 3; j++) pts[i + j] = { x: bx + (i === 1 ? -0.12 * j * s / asp : 0), y: by + (i === 1 ? -0.12 * j * s : down ? 0.12 * j * s : -0.3 * j * s) }; });
      return pts.map(p => ({ x: 1 - p.x, y: p.y, z: 0 })); };
    let t = Math.max(performance.now(), (H0.cd || 0) + 50), x = 0.5, y = 0.6, s = 0.2; const log = [];
    for (const [k, n, dx, sp] of steps) for (let i = 0; i < n; i++) {
      if (k === 'push') { y -= sp * 0.04; x += (dx || 0) * 0.04; } if (k === 'move') { y -= 0.03; x += 0.02 * Math.sin(i); }
      P('hpHandLm')(t, mk(x, y, s, k === 'flick'), 4 / 3); log.push(P('hp').hand.ph); t += 40; }
    const H = P('hp').hand; return { shot: H.lastShot, ph: H.ph, shots: P('hp').my.shots, log: log.join(',') }; }, steps);
  const shotTxt = s => s ? `r ${s.r.toFixed(2)} a ${s.a.toFixed(1)} flick ${s.flick}` : 'none';
  // 1) 举手停 → 推（力刚好、正正）→ 停（没压腕）→ 260ms 后自动出手、进
  let h1 = await hand([['still', 6], ['push', 9, 0, 1.9], ['still', 3]]); await sleep(2600); m = await my(a);
  let ls = await X(a, () => window.__party.x('hp').hand.lastShot);
  console.log('set → push shoots (no flick)', m.shots === 1 && ls && ls.flick === false, shotTxt(ls), 'goes in', m.made === 1, 'phases', h1.log.replace(/(\w+)(,\1)+/g, '$1…'), '|', await pops(a));
  // 2) 举手停 → 推 → 手腕压下 = 马上出手、有压腕
  const h2 = await hand([['still', 6], ['push', 9, 0, 1.9], ['flick', 2]]); await sleep(1700); m = await my(a);
  console.log('set → push → flick shoots with flick', h2.shots === 2 && h2.shot && h2.shot.flick === true, shotTxt(h2.shot), 'goes in', m.made === 2, /压腕/.test(await pops(a)));
  // 3) 往旁边推 → 偏、不进
  const h3 = await hand([['still', 6], ['push', 9, 1.2, 1.9], ['still', 3]]); await sleep(2600); m = await my(a); ls = await X(a, () => window.__party.x('hp').hand.lastShot);
  console.log('push to the side misses', m.shots === 3 && m.made === 2, shotTxt(ls), await pops(a));
  // 4) 没停就一路往上（不是投篮动作）→ 不投；手抖一下也不投
  const h4 = await hand([['move', 12]]); const h5 = await X(a, () => { const P = window.__party.x, t0 = performance.now() + 9000; for (let i = 0; i < 10; i++) P('hpHandLm')(t0 + i * 40, null); return P('hp').my.shots; });
  console.log('moving without a set point does not shoot', h4.shots === 3, 'hand lost does not shoot', h5 === 3, h4.log.slice(0, 40));
  await a.shot('hoop_arm');
  // 手指往上滑（备用）
  await sleep(800); const s0 = (await my(b)).shots, box = await b.page.locator('#hpcv canvas').boundingBox();
  await b.page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.85); await b.page.mouse.down();
  for (let i = 1; i <= 6; i++) { await b.page.mouse.move(box.x + box.width / 2, box.y + box.height * (0.85 - i * 0.06)); await sleep(16); }
  await b.page.mouse.up(); await sleep(300);
  console.log('swipe up shoots', (await my(b)).shots === s0 + 1);
  await b.page.mouse.move(box.x + 50, box.y + 300); await b.page.mouse.down(); await b.page.mouse.move(box.x + 55, box.y + 310); await b.page.mouse.up(); await sleep(200);
  console.log('tap does not shoot', (await my(b)).shots === s0 + 1);
  // 小明再进两颗（连进），篮框动的时候对着它投
  await sleep(900); for (let i = 0; i < 2; i++) { await X(b, () => window.__party.x('hpShoot')(1, 0, 'test')); await sleep(1300); }
  m = await my(b); console.log('streak counts', m.streak >= 2, JSON.stringify(m));
  // 等时间到（24 秒 + 2 秒）
  for (let i = 0; i < 45 && (await b.st()).g.ph !== 'over'; i++) await sleep(1000);
  st = await b.st(); const pa = st.g.pts[ia] || 0, pb = st.g.pts[ib] || 0;
  console.log('game over with ranking', st.g.ph === 'over', 'rank', st.g.rank.length === 2, 'winner has most', (st.g.pts[st.g.rank[0]] || 0) >= (st.g.pts[st.g.rank[1]] || 0), 'pts', pa, pb, 'endcard', await b.has('.endcard .erow'), 'night pts', JSON.stringify(st.night || {}));
  await sleep(1500); await b.shot('hoop_end'); await a.shot('hoop_end_host');
  await a.ev(() => window.__party.lobby.toLobby()); await sleep(600);
  console.log('back to lobby', (await b.st()).phase === 'lobby', 'camera stopped', await b.ev(() => !window.__party.x('hp')));
  await done([a, b]);
  // 一个人：电脑陪
  await boot({ lat: 0, args: FAKE });
  const s = await client('独自', { perm }); await s.ev(() => window.__party.lobby.pickGame('hoop')); await sleep(200); await s.ev(() => window.__party.lobby.start()); await sleep(600);
  await shorten(s); let sg = (await s.st()).g; const bot = sg.ids.find(id => id.startsWith('bot'));
  await sleep(3000); await X(s, () => window.__party.x('hpShoot')(1, 0, 'test')); await sleep(500); await s.shot('hoop_solo');
  for (let i = 0; i < 45 && (await s.st()).g.ph !== 'over'; i++) await sleep(1000);
  sg = (await s.st()).g; console.log('solo has bot', !!bot, 'players', sg.ids.length, 'bot scored', (sg.pts[bot] || 0) > 0, 'over', sg.ph === 'over', 'rank', sg.rank.length);
  await sleep(1500); await s.shot('hoop_solo_end');
  console.log('ERRORS', JSON.stringify(await done([s])));
})();
