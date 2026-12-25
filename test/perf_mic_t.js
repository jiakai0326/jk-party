// 🎤 按下开麦到对方真的听到要多久：量数字用（不是测试，不会 FAIL）。
// 用法：PEER=0|1 GAME=lobby|hook TRIES=10 node test/perf_mic_t.js      每一种情况印一行 TIME {…}（毫秒：最快 / 中间 / 最慢 / 每一次）
//   first 第一次开 · again 关了再开 · app 手机把麦收走（切 App / 来电话）之后自己接回来 · net 断网 3 秒再回来
//   heard = 对方那台真的有声音进来（经服务器的包数增加，或直连的声音在放）；shown = 开麦的人画面写「1 人听到」
const { boot, client, sleep, done } = require('./lib');
const E = process.env, PEER = E.PEER === '1', GAME = E.GAME || 'lobby', TRIES = +(E.TRIES || 10), D3 = E.D3 !== '0', IOS = E.IOS === '1'; // IOS=1：走 iPhone 的做法（开 / 关麦会换声音模式 → 换新的 AudioContext）
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
const until = async (f, ms, step = 25) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return Date.now() - t0; await sleep(step); } return -1; };
const stat = a => { const s = a.filter(x => x >= 0).sort((x, y) => x - y); return { n: a.length, miss: a.length - s.length, min: s[0], med: s[s.length >> 1], max: s[s.length - 1], all: a }; };
(async () => {
  await boot({ lat: 30, args: FAKE });
  const o = { perm: ['camera', 'microphone'], peer: PEER }, a = await client('Jia Kai', o), b = await client('小明', { ...o, room: (await a.st()).code });
  if (PEER) await until(async () => (await a.ev(() => window.__party.x('p2pAll()'))) && (await b.ev(() => window.__party.x('p2pAll()'))), 40000, 300); else await sleep(1500);
  if (IOS) for (const c of [a, b]) await c.ev(() => { window.__jkIOS = 1; });
  for (const c of [a, b]) await c.page.mouse.click(4, 500);
  if (GAME !== 'lobby') {
    if (!D3) for (const c of [a, b]) await c.ev(() => { window.__obNo3d = window.__katNo3d = 1; });
    await a.ev(g => window.__party.lobby.pickGame(g), GAME); await sleep(500); await a.ev(() => window.__party.lobby.start()); await sleep(1500);
    for (let k = 0; k < 3; k++) for (const c of [a, b]) { await c.ev(() => { const r = document.getElementById('rdyOk'); if (r && r.offsetParent) r.click(); const h = document.querySelector('[data-gouhero]'); if (h && h.offsetParent) h.click(); }); await sleep(120); }
    await sleep(4000);
  }
  const ia = await a.ev(() => window.__party.me.id);
  const mark = () => b.ev(() => { window.__h0 = window.__micRelayIn || 0; });
  const heard = () => b.ev(id => { const P = window.__party; return (window.__micRelayIn || 0) > window.__h0 || !!P.x('micDirectLive')(id); }, ia);
  const shown = () => a.ev(() => { const e = document.getElementById('micChip'); return !!e && !e.hidden && /1 人听到/.test(e.textContent); });
  const gone = () => until(() => b.ev(id => !window.__party.x('micOthers')().includes(id), ia), 9000, 100);
  const on = async () => { await a.ev(() => document.getElementById('micBtn').click()); const t0 = Date.now(); a.ev(() => { const iv = setInterval(() => { const P = window.__party; if (P.x('mic').on) { P.x('MR').hang = 1e9; clearInterval(iv); } }, 20); setTimeout(() => clearInterval(iv), 9000); });
    const got = await until(() => a.ev(() => window.__party.x('mic').on), 9000), h = await until(heard, 15000 - (Date.now() - t0)); const hh = h < 0 ? -1 : Date.now() - t0; const s = await until(shown, 15000); return { got, heard: hh, shown: s < 0 ? -1 : Date.now() - t0 }; };
  const off = async () => { await a.ev(() => { if (window.__party.x('mic').on) document.getElementById('micBtn').click(); }); await gone(); await sleep(300); };
  const R = { first: [], again: [], app: [], net: [] }, S = { first: [], again: [], app: [], net: [] }, G = [];
  for (let i = 0; i < TRIES; i++) {
    await mark(); const r = await on(); (i ? R.again : R.first).push(r.heard); (i ? S.again : S.first).push(r.shown); G.push(r.got);
    if (i % 2 === 0) { // 手机把麦收走：声音线断，自己拿回来
      await sleep(1500); await a.ev(() => { window.__party.x('MR').hang = 0; }); await sleep(1200); await mark(); const t0 = Date.now();
      await a.ev(() => { const P = window.__party, t = P.x('mic').stream.getAudioTracks()[0]; const f = t.onended; t.stop(); f && f(); const iv = setInterval(() => { if (!P.x('MV').rev && P.x('mic').stream && P.x('mic').stream.getAudioTracks()[0].readyState === 'live') { P.x('MR').hang = 1e9; clearInterval(iv); } }, 20); setTimeout(() => clearInterval(iv), 14000); });
      const back = () => a.ev(() => { const P = window.__party, s = P.x('mic').stream; return !P.x('MV').rev && !!s && s.getAudioTracks()[0].readyState === 'live'; });
      const h1 = await until(back, 14000), h2 = h1 < 0 ? -1 : await until(heard, 14000); R.app.push(h2 < 0 ? -1 : Date.now() - t0); S.app.push(await until(shown, 9000).then(v => v < 0 ? -1 : Date.now() - t0));
    } else if (!PEER) { // 断网 3 秒再回来（服务器那条路；直连的声音线不会被 setOffline 切断，量不到）
      await sleep(1500); await a.page.context().setOffline(true); await sleep(3000); await mark(); const t0 = Date.now(); await a.page.context().setOffline(false);
      R.net.push(await until(() => b.ev(() => (window.__micRelayIn || 0) > window.__h0), 20000)); S.net.push(await until(shown, 20000).then(v => v < 0 ? -1 : Date.now() - t0));
    }
    await off();
  }
  for (const k in R) if (R[k].length) console.log('TIME ' + JSON.stringify({ tag: E.TAG || '', PEER, GAME, D3, IOS, k, heard: stat(R[k]), shown: stat(S[k]), ...(k === 'first' ? { gotMic: stat(G) } : {}) }));
  console.log('ERRORS', JSON.stringify(await done([])));
})().catch(e => { console.error('perf failed', e); process.exit(1); });
