// 📷 8 分的六个游戏，当第一次玩的人看一遍：开始前的说明 → 3 秒 → 玩到一半 → 死掉 / 失败 → 结果，四种大小（只在 GitHub 跑）。node test/shot_eight.js crew|shoot|fart|snake|mini|avalon → shots/e8_<游戏>_<哪一步>_<大小>.png
const { boot, client, sleep, done } = require('./lib'), K = process.argv[2] || 'shoot', SZ = { p: [390, 760], s: [360, 640], L: [844, 390], m: [667, 375] };
(async () => {
  await boot({ lat: 20 }); const h = await client('阿明'), b = await client('小美', { room: (await h.st()).code }), X = (s, c = h) => c.ev(s => window.__party.x(s), s), G = async () => (await h.st()).g;
  const size = async (k, c = h) => { await c.page.setViewportSize({ width: SZ[k][0], height: SZ[k][1] }); await sleep(420); };
  const look = async (n, ks = 'psLm', c = h) => { for (const k of ks) { await size(k, c); await c.shot(`e8_${K}_${n}_${k}`); } await size('p', c); };
  const bots = n => h.ev(n => window.__party.save(st => { for (let i = 0; i < n; i++) st.players.push({ id: 'bot' + 'qwertyuiop'[i] + i, name: ['阿强', '大头', '小鱼', '阿花', '老王', '豆豆'][i], chips: 100, bot: true }); }), n);
  const rules = async () => { await h.ev(k => window.__party.lobby.pickGame(k), K); await sleep(500); await look('0room', 'ps'); await h.click('#sbInfo', 500); await look('1rule', 'psL'); await X('(ui.gs = null, render(true), 0)'); await sleep(300); };
  const go = async o => { if (o) await X(`save(st => { st.opts = { ...(st.opts || {}), ${K}: ${JSON.stringify(o)} }; })`); await sleep(300); await h.ev(() => window.__party.lobby.start()); for (let i = 0; i < 60 && (await b.st()).phase !== 'play'; i++) await sleep(50); }, lob = async () => { await h.ev(() => window.__party.lobby.toLobby()); await sleep(700); };
  await bots(K === 'avalon' ? 4 : 3); await sleep(300); await rules();
  if (K === 'crew') {
    await go(); await sleep(1200); await look('2start'); await look('2startB', 'ps', b); await sleep(1500); await look('3mid', 'ps');
    await X('save(st => { const g = st.g; g.lives = 5; for (const k in g.ord) if (g.ord[k]) g.ord[k].dur = 3; })'); await sleep(2600); await h.shot('e8_crew_4late_p'); await sleep(1100); await look('4miss', 'psm');
    await X(`(() => { const g = S.g, c = g.panel[me.id].find(c => !Object.values(g.ord).some(o => o && o.c === c)), e = document.querySelector('.cw-panel button'); e && e.click(); return 0; })()`).catch(() => 0); await sleep(500); await look('4bad', 'ps');
    await X("save(st => { st.g.ph = 'over'; st.g.why = 'life'; st.g.lives = 0; })"); await sleep(1500); await look('5over'); await look('5overB', 'p', b); await X("save(st => { st.g.why = 'time'; st.g.lives = 2; })"); await sleep(500); await look('5time', 'p');
  }
  if (K === 'shoot') {
    await go({ teams: false }); await sleep(900); await look('2start'); await sleep(1800); await look('3go', 'psL'); await X("(sh.stickL = { id: 9, ox: 80, oy: 600, x: 110, y: 580 }, sh.stickR = { id: 8, ox: 310, oy: 600, x: 330, y: 570 }, 0)"); await sleep(3000); await look('3mid', 'psLm'); await X('(sh.stickL = sh.stickR = null, 0)');
    const die = async (by, w) => { await X(`(() => { const m = sh.mine[me.id]; m.alive = true; m.hp = 1; m.sd = 0; m.inv = 0; shHurt(m, 90, ${by}, ${w}, m.x + 40, m.y); m.respawn = 9; return 0; })()`); await sleep(350); }; await die('S.g.ids.find(isBot)', 1); await look('4die', 'psLm'); await die('me.id', 4); await look('4self', 'p'); await X('(sh.mine[me.id].respawn = 0.1, 0)'); await sleep(700); await look('4back', 'p');
    await X('(sh.local -= S.g.dur * 1000, 0)'); for (let i = 0; i < 80 && (await G()).ph !== 'done'; i++) await sleep(150); await sleep(1500); await look('5end'); await look('5endB', 'p', b); await lob(); await go({ teams: true }); await sleep(900); await look('6team', 'psL'); await sleep(2600); await look('6team3', 'pL');
  }
  if (K === 'snake') {
    const hold = () => X('(sn.mine[me.id].inv = 1e6, 0)').catch(() => 0);
    await go({ mode: 'grow' }); await sleep(900); await look('2start'); await sleep(1700); await look('3go', 'psL'); await sleep(2500); await look('3mid', 'pLm');
    const die = async by => { await X(`(() => { const m = sn.mine[me.id]; if (!m.alive) { m.respawn = 0; snSpawn(S.g, m); } snDie(S.g, m, ${by}); m.respawn = S.g.mode === 'land' ? 1e9 : 90; return 0; })()`); await sleep(300); }; await die('S.g.ids.find(isBot)'); await look('4die', 'psLm'); await die("''"); await look('4wall', 'p');
    await X('(sn.local -= S.g.dur * 1000, 0)'); for (let i = 0; i < 80 && (await G()).ph !== 'done'; i++) await sleep(150); await sleep(1500); await look('5end'); await lob();
    await go({ mode: 'land', teams: false }); await sleep(900); await look('6land', 'psL'); await sleep(2300); await look('6landgo', 'psL'); await die('S.g.ids.find(isBot)'); await look('6landdie', 'psLm'); await X('(sn.mine[me.id].rk = 1, sn.by = null, 0)'); await sleep(200); await look('6landself', 'pm'); await X('(sn.mine[me.id].rk = 2, 0)'); await sleep(200); await look('6landrock', 's');
  }
  if (K === 'fart') {
    await go({ mode: 'coop', map: 0 }); await sleep(900); await look('2start'); await sleep(2300); await look('3go'); await X('(ft.my.hold = true, 0)'); await sleep(1500); await look('3mid', 'psLm'); await X('(ft.my.hold = false, 0)');
    for (const w of ['wall', 'mine', 'croc']) { await X(`(() => { const r = ft.rings[0]; r.inv = 0; r.dead = 0; r.lives = 2; const e = { t: 'fd', k: 0, why: '${w}', l: 2 }; bcast(e); ftEvt(e); return 0; })()`); await sleep(300); await h.shot('e8_fart_4' + w + '_p'); await sleep(2300); }
    await X("save(st => { const g = st.g; g.ph = 'done'; g.clear = false; g.lives = [0]; g.prog = [37]; g.stars = 1; g.times = [0]; g.st = Object.fromEntries(g.ids.map((id, i) => [id, [9 - i, i]])); })"); await sleep(1500); await look('5over'); await look('5overB', 'p', b); await X('save(st => { st.g.clear = true; st.g.times = [48]; st.g.lives = [2]; })'); await sleep(600); await look('5clear', 'pL'); await lob(); await go({ mode: 'vs', map: 0 }); await sleep(900); await look('6vs', 'pL'); await sleep(2800); await look('6vsgo', 'pL');
  }
  if (K === 'mini') {
    await go({ n: 11 }); const T = await X('Object.keys(MINI)'); for (let i = 0; i < T.length; i++) { const k = T[i]; await X(`save(st => { const g = st.g; g.seq = ${JSON.stringify(T)}; g.idx = ${i}; g.res = {}; g.ph = 'play'; g.at = rNow() + 1e6; })`); await sleep(500); if (i === 0 && (await X('mg.type')) !== k) await X('(mgStop(), render(true), 0)'); await sleep(300); await look('a_' + k, i < 2 ? 'psL' : 'p'); for (let j = 0; j < 90 && (await X('mg && mg.ph')) !== 'play'; j++) await sleep(100); await sleep(k === 'poop' || k === 'says' || k === 'say' ? 1600 : 700); await look('b_' + k, 'sLp'); await X('mg && mg.ph === "play" && mgFinish(MINI[mg.type].bot()), 0'); await sleep(350); if (i < 2) await look('c_' + k, 'pL'); await X('mg && mgFinish(1), 0', b).catch(() => 0); for (let j = 0; j < 40 && (await G()).ph !== 'score'; j++) await sleep(100); if (i === 1) { await sleep(1300); await look('d_rev', 'psL'); await sleep(3600); await look('d_board', 'psL'); } }
    await X("save(st => { st.g.ph = 'over'; })"); await sleep(1500); await look('e_over');
  }
  if (K === 'avalon') {
    await go(); await sleep(1500); await look('2start'); const R = r => X(`save(st => { const g = st.g, H = st.players[0].id, e = g.order.filter(id => id !== H); g.roles = { [H]: '${r}', [e[0]]: '${r === 'assassin' ? 'merlin' : 'assassin'}', [e[1]]: 'morgana', [e[2]]: 'percival', [e[3]]: 'servant', [e[4]]: 'servant' }; })`), open = async () => { const e = await h.page.$('#roleCard'); if (e) await e.click(); await sleep(600); };
    for (const r of ['merlin', 'servant', 'assassin']) { await R(r); await sleep(400); await open(); await look('2role_' + r, r === 'merlin' ? 'psLm' : 'p'); await open(); }
    await X("save(st => { const g = st.g; g.ph = 'team'; g.leader = g.order.indexOf(st.players[0].id); g.team = []; g.votes = {}; })"); await sleep(600); await look('3lead'); await look('3leadB', 'ps', b); await X("save(st => { const g = st.g, H = st.players[0].id, A = st.players[1].id; g.team = [H, A]; g.votes = {}; g.ph = 'vote'; })"); await sleep(500); await look('3vote', 'psLm');
    await R('servant'); await X("save(st => { const g = st.g, H = st.players[0].id, A = st.players[1].id; g.team = [H, A]; g.ph = 'quest'; g.qcards = {}; g.rv = []; })"); await sleep(600); await look('4quest'); await R('assassin'); await sleep(400); await look('4questbad', 'p');
    await X("save(st => { const g = st.g; g.results = [{ ok: true, fails: 0 }, { ok: false, fails: 1 }, { ok: true, fails: 0 }, { ok: true, fails: 0 }]; g.quest = 3; g.ph = 'assassin'; g.rv = []; g.team = []; })"); await sleep(700); await look('4hunt', 'psL'); await look('4huntB', 'p', b); await X('save(st => { avShoot(st.g, st.players[1].id); })'); await sleep(9000); await look('5over'); await look('5overB', 'p', b);
  }
  const e = await done([]); console.log('ERRORS', JSON.stringify(e)); process.exit(e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
