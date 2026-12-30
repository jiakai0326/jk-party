// 🎤 直连不上（2026-12-22 他截图「0/1 人接通 · ⚡没有」）：声音改走服务器，听的人不用按就听到。
// 这里不开 PeerJS（等于直连全部连不上），A 开麦 → B 收到服务器送来的声音、自己播放；A 的报告说「经服务器」，不跳出错误卡；A 关麦 → 不再送。
const lib = require('./lib'), { boot, client, sleep, done } = lib, db = () => lib.srv().db;
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const toast = c => c.ev(() => (document.querySelector('.toast.on') || {}).textContent || '');
const say = (t, ok, x = '') => console.log((ok ? 'ok   ' : 'FAIL ') + t, x);
(async () => {
  await boot({ lat: 30, args: FAKE });
  const o = { perm: ['microphone'] };
  const a = await client('Jia Kai', o); const code = (await a.st()).code;
  const b = await client('小明', { ...o, room: code });
  await sleep(1500);
  say('no direct connection (relay case)', !(await a.has('.fastdot')));
  // B 点一下画面（解锁声音）；之后 A 讲话 B 直接听到
  await b.page.mouse.click(200, 400); await sleep(300);
  say('B audio unlocked by one tap', await b.ev(() => window.__party.x('MR').ctx && window.__party.x('MR').ctx.state) === 'running');
  // 假麦克风只会嘟嘟叫：让 A 一直算「在讲话」
  await a.ev(() => { const MR = window.__party.x('MR'); MR.hang = 1e9; });
  await a.click('#micBtn', 400);
  await a.ev(() => { window.__party.x('MR').hang = 1e9; });
  let inN = 0; for (let i = 0; i < 20 && !inN; i++) { await sleep(500); inN = await b.ev(() => window.__micRelayIn || 0); }
  await sleep(1500); inN = await b.ev(() => window.__micRelayIn || 0);
  const outN = await a.ev(() => window.__micRelayOut || 0);
  say('A sends voice via server', outN >= 3, outN);
  say('B plays it without tapping', inN >= 3, inN);
  const chip = c => c.ev(() => { const e = document.getElementById('micChip'); return e && !e.hidden ? e.textContent : ''; });
  say('B sees who has the mic on (chip)', /Jia Kai/.test(await chip(b)), await chip(b));
  say('no tap bar', !(await b.has('#micTap')));
  await sleep(5000);
  const rep = await toast(a);
  say('A report says relay, no error card', /经服务器/.test(rep) && !(await a.has('#micCard')), rep);
  // 手机自己记一行（真的手机有没有经服务器、听不到多久），没有名字，只记一次；超级管理的 feedback 不会被它塞满
  const rows = () => db().party_feedback.filter(x => x.game === '🎤 麦'), before = rows().length; await a.ev(() => { window.__party.x('ML').late = [3, 600]; }); await sleep(3500);
  say('mic log: one line, says via server, no names', before === 0 && rows().length === 1 && /经服务器最多 1 人/.test(rows()[0].msg) && !/Jia Kai|小明/.test(JSON.stringify(rows())), JSON.stringify(rows()));
  say('mic log: says why each way (no line, he hears via server), short', /我去（每人几秒）：线没打 他经服务器听到 \d/.test((rows()[0] || {}).msg) && /他来：/.test(rows()[0].msg) && rows()[0].msg.length < 900, JSON.stringify(rows()));
  // 音质：编码再解码误差小
  const err = await a.ev(() => { const P = window.__party, enc = P.x('muEnc'), dec = P.x('MU_DEC'); let m = 0; for (let v = -0.99; v < 1; v += 0.013) m = Math.max(m, Math.abs(dec[enc(v)] - v) / Math.max(0.02, Math.abs(v))); return m; });
  say('mu-law round trip ok', err < 0.08, err.toFixed(3));
  // 太小声不送
  await a.ev(() => { window.__party.x('MR').hang = 0; window.__micQuiet = window.__micRelayOut; });
  // A 关麦：不再送
  await a.click('#micBtn', 600); const n0 = await a.ev(() => window.__micRelayOut || 0); await sleep(2000);
  say('A off -> stops sending', (await a.ev(() => window.__micRelayOut || 0)) === n0 && (await a.ev(() => !window.__party.x('MR').proc)));
  await sleep(4500);
  say('B chip clears after A stops', !(await chip(b)));
  // B 还没点过画面：显示「点这里听」，点了就有声音
  const c = await client('阿强', { ...o, room: code }); await sleep(1500);
  await a.click('#micBtn', 400); await a.ev(() => { window.__party.x('MR').hang = 1e9; });
  let bar = false; for (let i = 0; i < 16 && !bar; i++) { await sleep(500); bar = await c.has('#micTap'); }
  const ctxState = await c.ev(() => window.__party.x('MR').ctx && window.__party.x('MR').ctx.state);
  say('not-yet-tapped phone: tap bar or already playing', bar || ctxState === 'running', ctxState);
  if (bar) { await c.page.click('#micTap', { force: true }); await sleep(1500); }
  say('after tap: playing', (await c.ev(() => window.__micRelayIn || 0)) > 0 && !(await c.has('#micTap')));
  await c.shot('mic_relay');
  // 不烫（房间里 2 个别人：每人最多 1 条声音线 + 1 条资料线还挂着）：直连一直连不上时，重打之前先挂旧的（以前每 8–9 秒多一条线、旧的不关 → 越玩越多条、手机烫、越来越卡），而且越等越久
  const leakOn = cl => cl.ev(() => { const P = window.__party, p2p = P.x('p2p'), mic = P.x('mic'), on = new Set(); let made = 0;
    const fakeConn = () => { const c = { open: false, _h: {}, on(k, f) { this._h[k] = f; return this; }, close() { on.delete(c); } }; made++; on.add(c); return c; };
    const real = { peer: p2p.peer, ok: p2p.ok }; p2p.peer = { destroyed: false, call: () => fakeConn(), connect: () => fakeConn() }; p2p.ok = true;
    const pid = P.x('p2pPeers()')[0]; const isLow = P.me.id < pid; const waits = [];
    for (let i = 0; i < 6; i++) { for (const k in p2p.dial) p2p.dial[k] -= 1e6; for (const k in mic.out) mic.out[k]._t -= 1e6; P.x('p2pDial')(); waits.push(P.x('p2pWait')(p2p.tries[pid])); }
    const r = { made, open: on.size, isLow, waits, micTries: mic.tries[pid] };
    for (const c of on) c.close(); p2p.peer = real.peer; p2p.ok = real.ok; p2p.pend = {}; p2p.dial = {}; p2p.tries = {}; mic.out = {}; mic.st = {}; mic.tries = {}; return r; });
  const la = await leakOn(a), lb = await leakOn(b), low = la.isLow ? la : lb; // 只有 a 开着麦：6 轮 × 2 个人 = 至少 12 条声音线（跟 id 谁小没关系）；id 小的那台另外重打资料线 6 次。id 是随机的，不要写成「id 小的 ≥ 12」
  say('failed links get closed before redial (no pile-up)', la.open <= 4 && lb.open <= 4 && la.made >= 12 && low.made >= 6, JSON.stringify([la, lb]));
  say('retry waits grow', low.waits[5] > low.waits[0], JSON.stringify(low.waits));
  say('relay capture runs off the main thread', (await a.ev(() => window.__party.x('MR').kind)) === 'worklet');
  console.log('ERRORS', JSON.stringify(await done([a, b, c])));
})();
