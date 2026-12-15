// 🏹 手势射箭（三局两胜）：注入手的 landmark（捏住 → 往后拉 → 放开）拉满中靶、没拉满掉地上、分数同步另一部；手指备用（按住往下拖、放手）；
// 打满三局（小明 / 房主 / 小明）→ 局间结算（自动进下一局、房主按「下一局」）→ 两胜结束、大结算排名对；一个人跟电脑打完三局；ERRORS []
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
// 做一只手：捏的那一点在 (cx, cy)，scale 越小 = 手离镜头越远
const HAND = `(cx, cy, scale, pinch) => { const lm = Array.from({ length: 21 }, () => ({ x: cx, y: cy + 0.1 * scale, z: 0 }));
  lm[0] = { x: cx, y: cy + 0.3 * scale, z: 0 }; lm[9] = { x: cx, y: cy + 0.05 * scale, z: 0 };
  const o = pinch ? 0.004 : 0.09 * scale; lm[4] = { x: cx - o, y: cy, z: 0 }; lm[8] = { x: cx + o, y: cy, z: 0 }; return lm; }`;
const feed = (c, frames) => c.ev(async ([H, frames]) => { const mk = eval(H), h = window.__party.x('bwHand');
  for (const f of frames) { h(f ? mk(...f) : null, performance.now()); await new Promise(r => setTimeout(r, 40)); } }, [HAND, frames]);
const rep = (n, f) => Array.from({ length: n }, () => f);
// 直接射：perfect = 拉满、扣掉风、对准（会动的）靶心；miss = 只拉一点点（掉地上）。马上落地。
const shoot = (c, kind, n) => c.ev(async ([kind, n]) => { const X = window.__party.x, w = X('bw'), B = X('BW'), out = [];
  for (let k = 0; k < n; k++) {
    const i = w.myN, T = B.D / B.VMAX, aim = kind === 'perfect' ? { x: X('bwTX')(w.round, performance.now() / 1000) - 0.5 * (w.wind[i] || 0) * T * T, y: B.TY } : { x: 0, y: B.TY };
    const f = X('bwShoot')(kind === 'perfect' ? 1 : 0.2, aim); if (f) { X('bwLand')(f, performance.now()); out.push(w.mine[w.mine.length - 1].pts); }
    await new Promise(r => setTimeout(r, 180));
  } return out; }, [kind, n]);
const until = async (c, f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { const st = await c.st(); if (f(st)) return st; await sleep(150); } return c.st(); };
(async () => {
  await boot({ lat: 30, args: FAKE });
  const perm = ['camera'];
  const a = await client('Jia Kai', { perm }); const code = (await a.st()).code;
  const b = await client('小明', { room: code, perm }); await sleep(800);
  await a.ev(() => window.__party.lobby.pickGame('bow')); await sleep(300); await a.ev(() => window.__party.lobby.start()); await sleep(1500);
  let st = await b.st(); const ia = await a.ev(() => window.__party.me.id), ib = await b.ev(() => window.__party.me.id);
  console.log('started', st.phase === 'play' && st.game === 'bow', 'players', st.g.ids.length, 'round', st.g.round, 'hand status (no model in test)', await b.ev(() => window.__party.x('bw').hand.st));
  await b.shot('bow_countdown');
  await sleep(2800);
  console.log('3d on', await b.ev(() => !!window.__party.x('bw').r3));
  await b.ev(() => { window.__party.x('bw').sway = 0; }); await a.ev(() => { window.__party.x('bw').sway = 0; });
  // ── 第 1 局：小明用手（拉满 + 没拉满），房主用手指，然后小明再射 2 支准的、房主 3 支掉地上 → 小明赢 ──
  await feed(b, [...rep(14, [0.5, 0.5, 1, false]), [0.5, 0.5, 1, true], [0.5, 0.5, 0.9, true], [0.5, 0.5, 0.75, true], [0.5, 0.5, 0.6, true]]);
  const mid = await b.ev(() => { const w = window.__party.x('bw'); return { drawing: !!w.draw, pull: w.draw && w.draw.pull, aim: w.aim }; });
  console.log('pinch = drawing', mid.drawing, 'pulled full', mid.pull >= 0.99, 'aim at centre', Math.abs(mid.aim.x) < 0.05 && Math.abs(mid.aim.y - 1.5) < 0.05);
  await b.shot('bow_draw');
  await feed(b, [[0.5, 0.5, 0.6, false]]);
  const fl = await b.ev(() => { const f = window.__party.x('bw').fly; return f && { power: f.power, ground: f.ground }; });
  console.log('release = shoot', !!fl, 'power 1', fl && fl.power === 1, 'not ground', fl && !fl.ground);
  await sleep(300); await b.shot('bow_fly'); await sleep(1200);
  const s1 = await b.ev(() => window.__party.x('bw').mine[0]); st = await a.st();
  console.log('full draw hits target', s1 && s1.pts >= 5 && s1.stick && s1.stick.k === 'tgt', 'pts', s1 && s1.pts, 'host sees score', st.g.sc[ib] && st.g.sc[ib][0] === s1.pts);
  await b.shot('bow_hit'); await sleep(500);
  await feed(b, [...rep(6, [0.5, 0.5, 1, false]), [0.5, 0.5, 1, true], [0.5, 0.5, 0.92, true], [0.5, 0.5, 0.86, true], [0.5, 0.5, 0.86, false]]);
  const f2 = await b.ev(() => { const f = window.__party.x('bw').fly; return f && { power: f.power, ground: f.ground }; });
  await sleep(2000);
  const s2 = await b.ev(() => window.__party.x('bw').mine[1]); st = await a.st();
  console.log('weak draw drops', f2 && f2.power < 0.5 && f2.ground, 'pts 0', s2 && s2.pts === 0, 'host sees 2 shots', (st.g.sc[ib] || []).length === 2);
  const box = await a.page.locator('#bwcv canvas:not(.bw3d)').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await a.page.mouse.move(cx, cy); await a.page.mouse.down(); await sleep(100);
  for (let k = 1; k <= 6; k++) { await a.page.mouse.move(cx, cy + box.height * 0.06 * k); await sleep(40); }
  const tp = await a.ev(() => { const w = window.__party.x('bw'); return w.draw && w.draw.pull; });
  await a.shot('bow_touch'); await a.page.mouse.up(); await sleep(1800);
  const ta = await a.ev(() => window.__party.x('bw').mine[0]); st = await b.st();
  console.log('touch draw pulls', tp > 0.9, 'touch shot recorded', !!ta, 'pts', ta && ta.pts, 'other sees it', (st.g.sc[ia] || []).length === 1);
  await Promise.all([shoot(b, 'perfect', 2), shoot(a, 'miss', 3)]);
  st = await until(b, s => s.g.ph !== 'play');
  console.log('R1 ends -> round card', st.g.ph === 'round', 'winner 小明', JSON.stringify(st.g.hist[0].win) === JSON.stringify([ib]), 'score 1:0', st.g.wins[ib] === 1 && !st.g.wins[ia], 'card on both', await b.has('.bw-rd'), await a.has('.bw-rd #bwNext'));
  await sleep(700); await b.shot('bow_round1'); await a.shot('bow_round1_host');
  const t0 = Date.now(); st = await until(b, s => s.g.ph === 'play' && s.g.round === 2, 9000);
  console.log('auto next round', st.g.round === 2 && st.g.ph === 'play', 'after s', ((Date.now() - t0) / 1000).toFixed(1), 'arrows cleared', await sleep(300).then(() => b.ev(() => window.__party.x('bw').mine.length === 0)));
  // ── 第 2 局：房主 4 支准的，小明 4 支掉地上 → 房主赢，1:1；房主按「下一局」──
  await sleep(3300);
  const p2 = await Promise.all([shoot(a, 'perfect', 4), shoot(b, 'miss', 4)]);
  st = await until(b, s => s.g.ph !== 'play');
  console.log('R2 host wins', JSON.stringify(st.g.hist[1].win) === JSON.stringify([ia]), 'score 1:1', st.g.wins[ia] === 1 && st.g.wins[ib] === 1, 'host perfect pts', JSON.stringify(p2[0]));
  await sleep(600); await b.shot('bow_round2');
  await a.click('#bwNext', 100); st = await until(b, s => s.g.round === 3 && s.g.ph === 'play', 3000);
  console.log('host button -> round 3', st.g.round === 3 && st.g.ph === 'play');
  // ── 第 3 局（靶会动）：小明 4 支准的，房主掉地上 → 小明 2:1 赢 ──
  await sleep(3300);
  const tm = await b.ev(async () => { const X = window.__party.x, a1 = X('bwTX')(3, 1), a2 = X('bwTX')(3, 2.5); return Math.abs(a1 - a2) > 0.1; });
  await b.shot('bow_round3_play');
  const p3 = await Promise.all([shoot(b, 'perfect', 4), shoot(a, 'miss', 4)]);
  st = await until(b, s => s.g.ph === 'over');
  const tot = id => st.g.hist.flatMap(h => h.sc[id]).reduce((x, y) => x + y, 0);
  console.log('target moves in R3', tm, 'moving perfect pts', JSON.stringify(p3[0]));
  console.log('3 rounds played', st.g.hist.length === 3, 'over at 2 wins', st.g.ph === 'over' && st.g.wins[ib] === 2, 'champion 小明', st.g.rank[0] === ib, 'rank', JSON.stringify(st.g.rank.map(id => [st.g.wins[id], tot(id)])));
  await sleep(1300);
  const fin = await b.ev(() => ({ card: !!document.querySelector('.bw-fin'), rows: document.querySelectorAll('.bw-tbl tr').length, champ: (document.querySelector('.bw-champ') || {}).innerText, sub: (document.querySelector('.bw-sub') || {}).innerText }));
  console.log('final card', fin.card, 'table rows', fin.rows === 3, 'champ', JSON.stringify(fin.champ), JSON.stringify(fin.sub), 'host buttons', await a.has('.bw-fin #bwAgain'), 'night points', !!(st.night && st.night[ib]));
  await b.shot('bow_final'); await a.shot('bow_final_host');
  await a.ev(() => window.__party.lobby.toLobby()); await sleep(600);
  await done([a, b]);
  // ── 一个人：电脑陪，打完三局（第 1 局全中、第 2 局全掉、第 3 局全中）──
  await boot({ lat: 0, args: FAKE });
  const s = await client('独自', { perm }); await s.ev(() => window.__party.lobby.pickGame('bow')); await sleep(200); await s.ev(() => window.__party.lobby.start()); await sleep(400);
  await s.ev(() => { const w = window.__party.x('bw'); w.botGap = [0.3, 0.6]; w.sway = 0; });
  const sg = (await s.st()).g, bot = sg.ids.find(id => id.startsWith('bot'));
  const solo = [];
  for (let rd = 1; rd <= 3; rd++) {
    await until(s, x => x.g.ph === 'play' && x.g.round === rd, 12000); await sleep(3300);
    solo.push(await shoot(s, rd === 2 ? 'miss' : 'perfect', 4));
    const x = await until(s, x => x.g.ph !== 'play', 15000); if (x.g.ph === 'over') break;
    if (rd === 1) { await sleep(500); await s.shot('bow_solo_round'); }
  }
  st = await until(s, x => x.g.ph === 'over', 5000);
  console.log('solo players', sg.ids.length, 'bot shot every round', st.g.hist.every(h => (h.sc[bot] || []).length === 4), 'solo 3 rounds over', st.g.ph === 'over' && st.g.hist.length === 3, 'me champion', st.g.rank[0] === sg.ids[0], 'wins', JSON.stringify(st.g.wins), 'mine', JSON.stringify(solo));
  await sleep(1200); await s.shot('bow_solo_final');
  console.log('ERRORS', JSON.stringify(await done([s])));
})();
