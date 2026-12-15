// 🏓 手挥大乒乓：分队、球在动、手指拖板（另一部看得到）、打到板会反弹、漏球对面得分、先 7 分结束；一个人有电脑陪；
// 最后用真网络载一次 MediaPipe 认手模型（要上网），看载不载得起来
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const P = (c, f, a) => c.ev(f, a);
(async () => {
  await boot({ lat: 30, args: FAKE });
  const perm = ['camera'];
  const a = await client('Jia Kai', { perm }); const code = (await a.st()).code;
  const b = await client('小明', { room: code, perm }); await sleep(800);
  await a.ev(() => window.__party.lobby.pickGame('pong')); await sleep(300); await a.ev(() => window.__party.lobby.start()); await sleep(2000);
  let st = await b.st(); const g = st.g, ia = await a.ev(() => window.__party.me.id), ib = await b.ev(() => window.__party.me.id);
  console.log('started', st.phase === 'play' && st.game === 'pong', 'players', g.ids.length, 'teams differ', g.team[ia] !== g.team[ib], 'hand status', await b.ev(() => window.__party.x('pq').hand.st));
  await sleep(3500);
  const b0 = await b.ev(() => ({ ...window.__party.x('pq').ball })); await sleep(400); const b1 = await b.ev(() => ({ ...window.__party.x('pq').ball }));
  console.log('ball moves on guest', Math.hypot(b1.x - b0.x, b1.y - b0.y) > 20, 'not waiting', !b1.wait);
  await b.shot('pong_b');
  // 手指拖：小明按球台左边
  const box = await b.page.locator('#pqcv canvas').boundingBox();
  await b.page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5); await b.page.mouse.down(); await b.page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.5); await sleep(700);
  const mineX = await b.ev(id => window.__party.x('pq').px[id], ib), hostSees = await a.ev(id => window.__party.x('pq').px[id], ib);
  await b.page.mouse.up();
  console.log('drag moves paddle', Math.abs(mineX - 300) > 100, 'host sees it', Math.abs(mineX - hostSees) < 4);
  // 打到板会反弹：房主把球放在自己板前面、往自己板飞
  const hit = await a.ev(id => { const X = window.__party.x, pq = X('pq'), G = window.__party.state().g, p = X('pqPad')(G, id), dir = p.t === 0 ? 1 : -1;
    pq.ball.x = p.x; pq.ball.y = p.y - dir * 70; pq.ball.vx = 0; pq.ball.vy = dir * 500; pq.ball.wait = 0; pq.hits[id] = 0; return dir; }, ia);
  await sleep(400);
  console.log('ball bounces off paddle', await a.ev(([id, dir]) => { const pq = window.__party.x('pq'); return pq.ball.vy * dir < 0 && pq.hits[id] === 1; }, [ia, hit]));
  // 漏球：房主的队漏 → 对方得分
  const myT = g.team[ia];
  const lose = () => a.ev(t => { const pq = window.__party.x('pq'); pq.ball.wait = 0; pq.serveAt = 0; pq.ball.x = 300; pq.ball.y = t === 0 ? 880 : 20; pq.ball.vx = 0; pq.ball.vy = t === 0 ? 900 : -900; }, myT);
  await lose(); await sleep(900);
  st = await b.st(); console.log('point to other team', st.g.score[1 - myT] === 1, 'score', JSON.stringify(st.g.score));
  for (let i = 0; i < 6; i++) { await sleep(1700); await lose(); await sleep(400); }
  await sleep(1200);
  st = await b.st(); console.log('game over at 7', st.g.ph === 'over', 'winner team', st.g.win === 1 - myT, 'rank first', st.g.rank[0] === ib);
  await b.shot('pong_end');
  await a.ev(() => window.__party.lobby.toLobby()); await sleep(600);
  await done([a, b]);
  // 一个人：电脑陪
  await boot({ lat: 0, args: FAKE });
  const s = await client('独自', { perm }); await s.ev(() => window.__party.lobby.pickGame('pong')); await sleep(200); await s.ev(() => window.__party.lobby.start()); await sleep(5200);
  const sg = (await s.st()).g, bot = sg.ids.find(id => id.startsWith('bot'));
  const qs = []; for (let i = 0; i < 12; i++) { qs.push(await s.ev(id => window.__party.x('pq').px[id], bot)); await sleep(250); } // 球往电脑飞的时候它才动
  console.log('solo players', sg.ids.length, 'bot paddle moves', Math.max(...qs) - Math.min(...qs) > 20, 'ball moving', await s.ev(() => !window.__party.x('pq').ball.wait));
  await s.shot('pong_solo');
  await done([s]);
  // 真网络载 MediaPipe（headless 没有 GPU 会用 CPU）
  await boot({ lat: 0, args: FAKE });
  const v = await client('认手', { perm, vision: true }); await v.ev(() => window.__party.lobby.pickGame('pong')); await sleep(200); await v.ev(() => window.__party.lobby.start());
  let hs = ''; for (let i = 0; i < 60 && !/look|ok|nohand/.test(hs); i++) { await sleep(1000); hs = await v.ev(() => window.__party.x('pq').hand.st); }
  console.log('mediapipe loaded', hs === 'look' || hs === 'ok', 'status', hs);
  await v.shot('pong_vision');
  console.log('ERRORS', JSON.stringify(await done([v])));
})();
