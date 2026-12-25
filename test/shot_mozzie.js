// 🦟 脸上有蚊子：拍照给人看（一部手机 + 假的朋友）。GPU=1 node test/shot_mozzie.js [几个人] ；图在 shots/mz_<人数>_*.png
const { boot, client, sleep, done } = require('./lib');
(async () => {
  const N = +process.argv[2] || 4, P = { width: 390, height: 844 }, L = { width: 844, height: 390 }; await boot({ lat: 5 }); const h = await client('家凯'); if (process.env.DPR) { const cdp = await h.page.context().newCDPSession(h.page); h.dpr = async v => cdp.send('Emulation.setDeviceMetricsOverride', { ...v, deviceScaleFactor: +process.env.DPR, mobile: true }); } const size = v => (h.dpr ? h.dpr(v) : h.page.setViewportSize(v)); await size(P);
  const names = ['小红', '阿明', '丽丽', '大宝', '小米', '阿强', '美美'];
  await h.ev(([N, names]) => window.__party.save(st => { st.players = st.players.filter(p => !p.bot); const ids = [window.__party.me.id]; for (let i = 0; i < N - 1; i++) { const id = 'bot' + 'abcdefgh'[i] + i; st.players.push({ id, name: names[i], chips: 100, bot: true }); ids.push(id); } st.game = 'mozzie'; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.GAMES.mozzie.start(st, ids); }), [N, names]); await sleep(2600);
  const put = f => h.ev(f => window.__party.save(st => { new Function('g', 'me', 'now', 'st', f)(st.g, window.__party.me.id, Date.now(), st); }), f), both = async n => { await h.shot(`mz_${N}_${n}_p`); await size(L); await sleep(900); await h.shot(`mz_${N}_${n}_l`); await size(P); await sleep(700); };
  const B = "const B = g.ids.filter(x => x !== me), bug = (id, k, z, d = 30000, a = 9000) => { if (!id) return; g.bn = (g.bn || 0) + 1; g.bugs[id] = { n: g.bn, m: 0, k, z, t: now - a, f: 900, d }; };", go = s => `g.stage = ${s}; g.ph = 'run'; g.try = (g.try || 0) + 1; g.st0 = now; g.in = 0; g.sp = now + 9e8; g.bugs = {}; g.need = 14; g.got = 5; ${B}`;
  await both('intro1');
  await put(go(1)); await sleep(700); await put(B + "bug(B[0], 'm', 1); bug(B[1], 'm', 3, 30000, 24000); bug(B[3], 'm', 0);"); await sleep(900); await both('see');
  await put(go(2)); await sleep(700); await put(B + "bug(me, 'm', 2); bug(B[0], 'b', 1);"); await sleep(3000); await both('me'); await h.ev(() => { const m = window.__party.x('mz'); window.__party.x('mzSlap')(window.__party.me.id, 0); }); await sleep(130); await h.shot(`mz_${N}_slap_p`); await sleep(500); await h.shot(`mz_${N}_red_p`);
  await put(go(3) + "g.mk[me] = [[1, 'm'], [3, 'b']]; g.mk[B[0]] = [[0, 'm'], [2, 'f']];"); await sleep(700); await put(B + "bug(B[0], 'f', 1); bug(B[1], 'b', 3); bug(B[2], 'm', 5);"); await sleep(1000); await both('flies');
  await put(go(4)); await sleep(700); await put(B + "bug(me, 'm', 3);"); await sleep(1500); await both('mirror');
  await put(go(5) + `g.see = { [me]: [B[0]] }; B.forEach((id, i) => (g.see[id] = i % 2 ? [B[0]] : [me]));`); await sleep(700); await put(B + "bug(B[0], 'm', 4); bug(B[1], 'm', 1);"); await sleep(1000); await both('dark');
  await put("g.ph = 'clear'; g.stage = 3; g.at = now + 6000; g.bugs = {};"); await sleep(700); await h.shot(`mz_${N}_clear_p`);
  const TOT = B + "g.ids.forEach((id, i) => { g.tot[id] = [9 - i, (i * 5) % 7, (i * 3) % 5]; g.mk[id] = Array.from({ length: (i * 3) % 5 }, (_, k) => [(i + k * 2) % 7, 'mbmf'[(i + k) % 4]]); });";
  await put(TOT + "g.stage = 3; g.ph = 'over'; g.why = 'x'; g.win = 0; g.at = now; g.lives = 0;"); await sleep(4200); await both('lose');
  await put("g.stage = 5; g.ph = 'run'; g.try++; g.lives = 3;"); await sleep(600); await put("g.ph = 'over'; g.win = 1; g.at = now;"); await sleep(4200); await both('win');
  console.log('ERRORS', await done([h]));
})().catch(e => { console.error('ERR', e); process.exit(1); });
