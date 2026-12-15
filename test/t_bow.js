// 🏹 手势射箭：注入手的 landmark（捏住 → 往后拉 → 放开）拉满中靶算分、没拉满掉地上、分数同步到另一部；
// 手指备用（按住往下拖、放手射）；全部射完房主结束排名；一个人有电脑陪；ERRORS []
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
// 做一只手：捏的那一点在 (cx, cy)，scale 越小 = 手离镜头越远
const HAND = `(cx, cy, scale, pinch) => { const lm = Array.from({ length: 21 }, () => ({ x: cx, y: cy + 0.1 * scale, z: 0 }));
  lm[0] = { x: cx, y: cy + 0.3 * scale, z: 0 }; lm[9] = { x: cx, y: cy + 0.05 * scale, z: 0 };
  const o = pinch ? 0.004 : 0.09 * scale; lm[4] = { x: cx - o, y: cy, z: 0 }; lm[8] = { x: cx + o, y: cy, z: 0 }; return lm; }`;
// 在页面里放一串手的格（每格 40ms 后）
const feed = (c, frames) => c.ev(async ([H, frames]) => { const mk = eval(H), X = window.__party.x, h = X('bwHand');
  for (const f of frames) { h(f ? mk(...f) : null, performance.now()); await new Promise(r => setTimeout(r, 40)); } }, [HAND, frames]);
const rep = (n, f) => Array.from({ length: n }, () => f);
(async () => {
  await boot({ lat: 30, args: FAKE });
  const perm = ['camera'];
  const a = await client('Jia Kai', { perm }); const code = (await a.st()).code;
  const b = await client('小明', { room: code, perm }); await sleep(800);
  await a.ev(() => window.__party.lobby.pickGame('bow')); await sleep(300); await a.ev(() => window.__party.lobby.start()); await sleep(1500);
  let st = await b.st(); const ia = await a.ev(() => window.__party.me.id), ib = await b.ev(() => window.__party.me.id);
  console.log('started', st.phase === 'play' && st.game === 'bow', 'players', st.g.ids.length, 'hand status (no model in test)', await b.ev(() => window.__party.x('bw').hand.st));
  await sleep(2800); // 倒数 3 秒
  console.log('3d on', await b.ev(() => !!window.__party.x('bw').r3));
  await b.ev(() => { window.__party.x('bw').sway = 0; }); await a.ev(() => { window.__party.x('bw').sway = 0; });
  // 1) 手：先在中间张开（瞄中间），捏住，手往后（变小），放开
  await feed(b, [...rep(14, [0.5, 0.5, 1, false]), [0.5, 0.5, 1, true], [0.5, 0.5, 0.9, true], [0.5, 0.5, 0.75, true], [0.5, 0.5, 0.6, true]]);
  const mid = await b.ev(() => { const w = window.__party.x('bw'); return { drawing: !!w.draw, pull: w.draw && w.draw.pull, aim: w.aim }; });
  console.log('pinch = drawing', mid.drawing, 'pulled full', mid.pull >= 0.99, 'aim at centre', Math.abs(mid.aim.x) < 0.05 && Math.abs(mid.aim.y - 1.5) < 0.05);
  await b.shot('bow_draw');
  await feed(b, [[0.5, 0.5, 0.6, false]]);
  const fl = await b.ev(() => { const f = window.__party.x('bw').fly; return f && { power: f.power, ground: f.ground, i: f.i }; });
  console.log('release = shoot', !!fl, 'power 1', fl && fl.power === 1, 'not ground', fl && !fl.ground);
  await sleep(300); await b.shot('bow_fly');
  await sleep(1200);
  const s1 = await b.ev(() => window.__party.x('bw').mine[0]); st = await a.st();
  console.log('full draw hits target', s1 && s1.pts >= 5 && s1.stick && s1.stick.k === 'tgt', 'pts', s1 && s1.pts, 'host sees score', st.g.sc[ib] && st.g.sc[ib][0] === s1.pts);
  await b.shot('bow_hit');
  // 2) 没拉满：只拉一点点 → 掉地上 0 分
  await sleep(500);
  await feed(b, [...rep(6, [0.5, 0.5, 1, false]), [0.5, 0.5, 1, true], [0.5, 0.5, 0.92, true], [0.5, 0.5, 0.86, true], [0.5, 0.5, 0.86, false]]);
  const f2 = await b.ev(() => { const f = window.__party.x('bw').fly; return f && { power: f.power, ground: f.ground }; });
  await sleep(2000);
  const s2 = await b.ev(() => window.__party.x('bw').mine[1]); st = await a.st();
  console.log('weak draw drops', f2 && f2.power < 0.5 && f2.ground, 'pts 0', s2 && s2.pts === 0, 'host sees 2 shots', (st.g.sc[ib] || []).length === 2);
  // 3) 手指备用：房主按住靶中间，往下拖，放手
  const box = await a.page.locator('#bwcv canvas:not(.bw3d)').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await a.page.mouse.move(cx, cy); await a.page.mouse.down(); await sleep(100);
  for (let k = 1; k <= 6; k++) { await a.page.mouse.move(cx, cy + box.height * 0.06 * k); await sleep(40); }
  const tp = await a.ev(() => { const w = window.__party.x('bw'); return w.draw && w.draw.pull; });
  await a.shot('bow_touch');
  await a.page.mouse.up(); await sleep(1800);
  const ta = await a.ev(() => window.__party.x('bw').mine[0]);
  st = await b.st(); console.log('touch draw pulls', tp > 0.9, 'touch shot recorded', !!ta, 'pts', ta && ta.pts, 'other sees it', (st.g.sc[ia] || []).length === 1);
  // 4) 剩下的箭直接射（拉满瞄中间），射完房主结束排名
  const rest = c => c.ev(async () => { const X = window.__party.x, w = X('bw'); while (w.myN < 10) { const f = X('bwShoot')(1, { x: 0, y: 1.5 }); if (f) X('bwLand')(f, performance.now()); await new Promise(r => setTimeout(r, 160)); } });
  await Promise.all([rest(a), rest(b)]); await sleep(3500);
  st = await b.st(); const tot = id => st.g.sc[id].reduce((x, y) => x + y, 0);
  console.log('all shot 10', st.g.sc[ia].length === 10 && st.g.sc[ib].length === 10, 'game over', st.g.ph === 'over', 'rank by total', st.g.rank.length === 2 && tot(st.g.rank[0]) >= tot(st.g.rank[1]), JSON.stringify(st.g.rank.map(tot)));
  console.log('endcard', await b.has('.endcard'), 'night points', !!(st.night && Object.keys(st.night).length));
  await b.shot('bow_end');
  await a.ev(() => window.__party.lobby.toLobby()); await sleep(600);
  const e1 = await done([a, b]);
  // 一个人：电脑陪，电脑会射
  await boot({ lat: 0, args: FAKE });
  const s = await client('独自', { perm }); await s.ev(() => window.__party.lobby.pickGame('bow')); await sleep(200); await s.ev(() => window.__party.lobby.start()); await sleep(1000);
  const sg = (await s.st()).g, bot = sg.ids.find(id => id.startsWith('bot'));
  await sleep(10000);
  const bs = (await s.st()).g.sc[bot] || [];
  console.log('solo players', sg.ids.length, 'bot shoots', bs.length >= 1, JSON.stringify(bs));
  await s.shot('bow_solo');
  const e2 = await done([s]);
  console.log('ERRORS', JSON.stringify(e2));
})();
