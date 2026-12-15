// 🏓 手挥大乒乓（真的乒乓打来打去）：自动发球、两边看到同一球；
// 模拟手的位置序列（pqHand）→ 认出挥拍；时机对才回球，挥的方向决定左右、力度决定球速；
// 没挥 / 手摆着不动 / 挥太早 = 漏球对面得分；手指往前一甩也算挥拍；先 7 分结束；一个人有电脑陪、电脑会回球；
// 最后用真网络载一次 MediaPipe 认手模型（要上网），看载不载得起来
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
// 在某个客户端：等到第 k 球走到 u ≥ at，然后喂一串手的位置（从 x,y 移动 dx,dy，用 ms 毫秒）
const swipe = (c, o) => c.ev(async o => {
  const X = window.__party.x, sl = ms => new Promise(r => setTimeout(r, ms)), U = () => { const s = X('pq').shot; return s && s.k === o.k ? X('pqU')(s, performance.now()) : -1; };
  if (o.at != null) for (let i = 0; i < 500 && U() < o.at; i++) await sl(8);
  const u0 = U(), n = o.steps || 5;
  for (let i = 0; i <= n; i++) { X('pqHand')(o.x + o.dx * i / n, o.y + o.dy * i / n, performance.now()); await sl(o.ms / n); }
  for (let i = 0; i < 4; i++) { X('pqHand')(o.x + o.dx, o.y + o.dy, performance.now()); await sl(35); }
  return u0;
}, o);
// 房主强制打一球给对面（x1 = 打到哪，p = 力度）
const force = (h, by, x1, p) => h.ev(([by, x1, p]) => { const X = window.__party.x, G = window.__party.state().g; return X('pqNewShot')(G, by, 300, x1, p, performance.now()).k; }, [by, x1, p]);
const waitShot = async (c, k) => { for (let i = 0; i < 60; i++) { if (await c.ev(k => { const s = window.__party.x('pq').shot; return !!s && s.k === k; }, k)) return true; await sleep(50); } return false; };
const shotOf = c => c.ev(() => { const s = window.__party.x('pq').shot; return s && { k: s.k, by: s.by, to: s.to, x1: s.x1, T: s.T, p: s.p }; });
(async () => {
  await boot({ lat: 30, args: FAKE });
  const perm = ['camera'];
  const a = await client('Jia Kai', { perm }); const code = (await a.st()).code;
  const b = await client('小明', { room: code, perm }); await sleep(800);
  await a.ev(() => window.__party.lobby.pickGame('pong')); await sleep(300); await a.ev(() => window.__party.lobby.start()); await sleep(1500);
  let st = await b.st(); const g = st.g, ia = await a.ev(() => window.__party.me.id), ib = await b.ev(() => window.__party.me.id), ta = g.team[ia], tb = g.team[ib];
  console.log('started', st.phase === 'play' && st.game === 'pong', 'players', g.ids.length, 'teams differ', ta !== tb, 'hand status', await b.ev(() => window.__party.x('pq').hand.st));
  // 自动发球：两边看到同一球、球在动
  await sleep(4000);
  const sa = await shotOf(a), sb = await shotOf(b);
  const p0 = await b.ev(() => { const X = window.__party.x, s = X('pq').shot; return X('pqAt')(s, X('pqU')(s, performance.now())); }); await sleep(250);
  const p1 = await b.ev(() => { const X = window.__party.x, s = X('pq').shot; return X('pqAt')(s, X('pqU')(s, performance.now())); });
  console.log('serve happened', !!sa, 'guest sees same shot', !!sa && !!sb && sa.k === sb.k, 'ball moves on guest', Math.hypot(p1.x - p0.x, p1.y - p0.y) > 20);
  await a.shot('pong_a');
  // 1) 慢慢挥（往右）：回球、轻轻吊、方向对
  const right = tb === 1 ? -1 : 1; // 小明往自己画面右边挥，球台上的方向
  let k = await force(a, ia, 300, 0.3); await waitShot(b, k);
  await swipe(b, { k, at: 0.62, x: 0.4, y: 0.5, dx: 0, dy: 0, ms: 40, steps: 1 }); await b.shot('pong_b');
  // 小明那边每一格记下：自己先打回去（pend）→ 房主确认，时间 / 落点 / 速度都不用跳
  await b.ev(() => { const X = window.__party.x, me = window.__party.me.id, w = window.__pw = {}; const f = () => { const s = X('pq') && X('pq').shot; if (s && s.by === me) { const o = { t: performance.now(), t0: s.t0, x1: s.x1, T: s.T, k: s.k }; if (s.pend && !w.pend) w.pend = o; if (!s.pend && !w.ok) w.ok = o; } if (!w.ok) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  let u0 = await swipe(b, { k, at: 0.82, x: 0.4, y: 0.5, dx: 0.24, dy: -0.04, ms: 160 }); await sleep(250);
  const slow = await shotOf(a), pw = await b.ev(() => window.__pw);
  console.log('slow swing returns', slow.by === ib && slow.k > k, 'u', u0.toFixed(2), 'lob p', slow.p, slow.p < 0.3, 'goes right', (slow.x1 - 300) * right > 60, 'x1', slow.x1);
  console.log('guest predicts own hit', !!pw.pend && !!pw.ok && pw.pend.t < pw.ok.t, 'waited for host ms', pw.pend && pw.ok && Math.round(pw.ok.t - pw.pend.t), 'no jump', !!pw.ok && pw.ok.t0 === pw.pend.t0 && pw.ok.x1 === pw.pend.x1 && pw.ok.T === pw.pend.T, 'same k as host', !!pw.ok && pw.ok.k === slow.k);
  // 2) 大力挥（往左）：扣杀、比较快、方向对
  k = await force(a, ia, 300, 0.3); await waitShot(b, k);
  u0 = await swipe(b, { k, at: 0.82, x: 0.7, y: 0.45, dx: -0.6, dy: 0.05, ms: 120 }); await sleep(250);
  const fast = await shotOf(a);
  console.log('hard swing returns', fast.by === ib && fast.k > k, 'smash p', fast.p, fast.p > 0.72, 'faster', fast.T < slow.T * 0.75, 'T', slow.T, '→', fast.T, 'goes left', (fast.x1 - 300) * right < -60, 'x1', fast.x1);
  const hitsB = await a.ev(id => window.__party.x('pq').hits[id], ib);
  // 3) 手只是摆着 / 慢慢移：不会自动回球 → 对面得分（没挥到）
  k = await force(a, ia, 300, 0.3); await waitShot(b, k);
  await b.ev(async () => { const X = window.__party.x; for (let i = 0; i < 50; i++) { X('pqHand')(0.4 + i * 0.002, 0.5, performance.now()); await new Promise(r => setTimeout(r, 40)); } });
  await sleep(600); st = await b.st();
  console.log('still hand = miss', st.g.score[ta] === 1 && st.g.score[tb] === 0, 'why', st.g.pt && st.g.pt.why, 'who', st.g.pt && st.g.pt.who === ib, 'no extra hit', (await a.ev(id => window.__party.x('pq').hits[id], ib)) === hitsB);
  // 4) 挥太早（球还没弹台），再挥也没用 → 漏球
  await sleep(300); k = await force(a, ia, 300, 0.3); await waitShot(b, k);
  await swipe(b, { k, at: 0.42, x: 0.3, y: 0.5, dx: 0.5, dy: 0, ms: 120 });
  await swipe(b, { k, at: 0.9, x: 0.3, y: 0.5, dx: 0.5, dy: 0, ms: 120 }); await sleep(1500); st = await b.st();
  console.log('too early = miss', st.g.score[ta] === 2, 'why', st.g.pt && st.g.pt.why);
  // 5) 手指：拖着往前一甩 = 挥拍
  await sleep(300); k = await force(a, ia, 300, 0.3); await waitShot(b, k);
  await b.ev(async k => { const X = window.__party.x; for (let i = 0; i < 400; i++) { const s = X('pq').shot; if (s && s.k === k && X('pqU')(s, performance.now()) >= 0.76) break; await new Promise(r => setTimeout(r, 8)); } }, k);
  const box = await b.page.locator('#pqcv canvas').boundingBox();
  await b.page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.8); await b.page.mouse.down();
  for (let i = 1; i <= 5; i++) { await b.page.mouse.move(box.x + box.width * 0.5, box.y + box.height * (0.8 - i * 0.08)); await sleep(22); }
  await b.page.mouse.up(); await sleep(400);
  const flick = await shotOf(a);
  console.log('finger flick returns', flick.by === ib && flick.k > k, 'p', flick.p);
  // 6) 漏到 7 分结束
  for (let i = 0; i < 12; i++) { st = await b.st(); if (st.g.ph === 'over') break; await sleep(200); await force(a, ia, 300, 1); await sleep(1900); }
  await sleep(800); st = await b.st();
  console.log('game over at 7', st.g.ph === 'over', 'score', JSON.stringify(st.g.score), 'winner team', st.g.win === ta, 'rank first', st.g.rank[0] === ia);
  await b.shot('pong_end');
  await a.ev(() => window.__party.lobby.toLobby()); await sleep(600);
  await done([a, b]);
  // 一个人：电脑陪，电脑会回球
  await boot({ lat: 0, args: FAKE });
  const s = await client('独自', { perm }); await s.ev(() => window.__party.lobby.pickGame('pong')); await sleep(200); await s.ev(() => window.__party.lobby.start()); await sleep(4800);
  const sg = (await s.st()).g, bot = sg.ids.find(id => id.startsWith('bot')), hu = await s.ev(() => window.__party.me.id);
  let botHit = false, shotPic = false, qs = [];
  for (let tr = 0; tr < 6 && !botHit; tr++) {
    const kk = await force(s, hu, 150 + Math.random() * 300, 0.4);
    for (let i = 0; i < 30; i++) { const sh = await shotOf(s); qs.push(await s.ev(id => window.__party.x('pq').px[id], bot)); if (!shotPic && sh && sh.k === kk) { const u = await s.ev(() => { const X = window.__party.x; return X('pqU')(X('pq').shot, performance.now()); }); if (u > 0.5) { await s.shot('pong_solo'); shotPic = true; } } if (sh && sh.k > kk && sh.by === bot) { botHit = true; break; } await sleep(100); }
  }
  console.log('solo players', sg.ids.length, 'bot returns ball', botHit, 'bot paddle moves', Math.max(...qs) - Math.min(...qs) > 20);
  let E = await done([s]);
  // 真网络载 MediaPipe（headless 没有 GPU 会用 CPU）
  if (!process.env.NOVISION) {
    await boot({ lat: 0, args: FAKE });
    const v = await client('认手', { perm, vision: true }); await v.ev(() => window.__party.lobby.pickGame('pong')); await sleep(200); await v.ev(() => window.__party.lobby.start());
    let hs = ''; for (let i = 0; i < 60 && !/look|ok|nohand/.test(hs); i++) { await sleep(1000); hs = await v.ev(() => window.__party.x('pq').hand.st); }
    const wk = await v.ev(async () => {
      const pq = window.__party.x('pq'), fr = []; let last = performance.now();
      await new Promise(res => { let n = 0; const f = () => { const t = performance.now(); fr.push(t - last); last = t; if (++n < 90) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      fr.sort((a, b) => a - b); return { mode: pq.hl && pq.hl.mode, p90: Math.round(fr[Math.floor(fr.length * 0.9)]) };
    });
    console.log('mediapipe loaded', hs === 'look' || hs === 'ok', 'status', hs, 'mode', wk.mode, 'in worker', wk.mode === 'worker', 'frame p90 ms', wk.p90, 'smooth', wk.p90 < 40);
    // 真的手的照片 → 画进 canvas → 变成「镜头」影片换给乒乓：整条路（抄画面 → 后台认 → pqHand）认得到手
    const hand = await v.ev(async () => {
      try {
        const X = window.__party.x, pq = X('pq'), img = new Image(); img.crossOrigin = 'anonymous'; img.src = 'https://storage.googleapis.com/mediapipe-tasks/hand_landmarker/woman_hands.jpg';
        await img.decode(); const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * img.height / img.width); const x = c.getContext('2d');
        const paint = () => x.drawImage(img, 0, 0, c.width, c.height); paint(); const iv = setInterval(paint, 50);
        const vd = document.createElement('video'); vd.muted = true; vd.playsInline = true; vd.srcObject = c.captureStream(20); await vd.play();
        for (let i = 0; i < 50 && !vd.videoWidth; i++) await new Promise(r => setTimeout(r, 50));
        pq.video = vd; pq.hand.seen = 0;
        for (let i = 0; i < 300 && pq.hand.st !== 'ok'; i++) await new Promise(r => setTimeout(r, 50));
        clearInterval(iv); return { st: pq.hand.st, x: pq.hand.rx };
      } catch (e) { return { skip: String(e) }; }
    });
    console.log('worker finds a real hand', hand.skip ? 'skip ' + hand.skip : hand.st === 'ok' && hand.x > 0 && hand.x < 1, JSON.stringify(hand));
    await v.shot('pong_vision');
    E = await done([v]);
  }
  console.log('ERRORS', JSON.stringify(E));
})();
