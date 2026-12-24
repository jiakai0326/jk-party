// 📷 射箭：认手（最吃电）只在用得到的时候跑：还有箭要射才认；射完、看成绩不认，打完镜头关掉。用假的认手模型数次数
const { boot, client, sleep, done } = require('./lib'); let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
(async () => {
  await boot({ lat: 30 }); const h = await client('Jia'), a = await client('小明', { room: (await h.st()).code }); await sleep(500);
  await h.ev(() => window.__party.lobby.pickGame('bow')); await sleep(300); await h.ev(() => window.__party.lobby.start()); for (let i = 0; i < 60 && !(await h.ev(() => !!(window.__party.x('bw') && window.__party.x('bw').r3))); i++) await sleep(300); await sleep(4500);
  await h.ev(() => { const b = window.__party.x('bw'); window.__n = 0; window.__stop = 0; b.hl = { detectForVideo: () => { window.__n++; return null; } }; b.video = { readyState: 4, videoWidth: 0 }; b.stream = { getTracks: () => [{ stop: () => { window.__stop++; } }] }; });
  const rate = async () => { await h.ev(() => { window.__n = 0; }); await sleep(2000); return (await h.ev(() => window.__n)) / 2; };
  const r1 = await rate(); say('arrows left: the hand is followed', r1 > 5, r1); await h.ev(() => { const b = window.__party.x('bw'); b.myN = 4; }); const r2 = await rate(); say('all arrows shot: no hand model running', r2 === 0, r2);
  await h.ev(() => { window.__party.x('bw').myN = 0; }); await sleep(200); const r3 = await rate(); say('next arrows: it runs again', r3 > 5, r3);
  await h.ev(() => window.__party.save(st => { st.g.ph = 'over'; st.g.win = st.g.ids[0]; st.g.rank = st.g.ids.map(id => [id, 0]); })); await sleep(1500); say('game over: camera is off', (await h.ev(() => window.__stop)) === 1 && (await rate()) === 0);
  const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.error(e); process.exit(1); });
