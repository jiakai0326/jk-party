// 🎤 直连不上（2026-12-22 他截图「0/1 人接通 · ⚡没有」）：声音改走服务器，听的人不用按就听到。
// 这里不开 PeerJS（等于直连全部连不上），A 开麦 → B 收到服务器送来的声音、自己播放；A 的报告说「经服务器」，不跳出错误卡；A 关麦 → 不再送。
const { boot, client, sleep, done } = require('./lib');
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
  say('B sees who is talking', /经服务器/.test(await toast(b)) || (await b.ev(() => (document.querySelector('#micBtn em') || {}).textContent || '')) === '1');
  say('B badge 1', (await b.ev(() => (document.querySelector('#micBtn em') || {}).textContent || '')) === '1');
  say('no tap bar', !(await b.has('#micTap')));
  await sleep(5000);
  const rep = await toast(a);
  say('A report says relay, no error card', /经服务器/.test(rep) && !(await a.has('#micCard')), rep);
  // 音质：编码再解码误差小
  const err = await a.ev(() => { const P = window.__party, enc = P.x('muEnc'), dec = P.x('MU_DEC'); let m = 0; for (let v = -0.99; v < 1; v += 0.013) m = Math.max(m, Math.abs(dec[enc(v)] - v) / Math.max(0.02, Math.abs(v))); return m; });
  say('mu-law round trip ok', err < 0.08, err.toFixed(3));
  // 太小声不送
  await a.ev(() => { window.__party.x('MR').hang = 0; window.__micQuiet = window.__micRelayOut; });
  // A 关麦：不再送
  await a.click('#micBtn', 600); const n0 = await a.ev(() => window.__micRelayOut || 0); await sleep(2000);
  say('A off -> stops sending', (await a.ev(() => window.__micRelayOut || 0)) === n0 && (await a.ev(() => !window.__party.x('MR').proc)));
  await sleep(4500);
  say('B badge clears after A stops', (await b.ev(() => (document.querySelector('#micBtn em') || {}).textContent || '')) !== '1');
  // B 还没点过画面：显示「点这里听」，点了就有声音
  const c = await client('阿强', { ...o, room: code }); await sleep(1500);
  await a.click('#micBtn', 400); await a.ev(() => { window.__party.x('MR').hang = 1e9; });
  let bar = false; for (let i = 0; i < 16 && !bar; i++) { await sleep(500); bar = await c.has('#micTap'); }
  const ctxState = await c.ev(() => window.__party.x('MR').ctx && window.__party.x('MR').ctx.state);
  say('not-yet-tapped phone: tap bar or already playing', bar || ctxState === 'running', ctxState);
  if (bar) { await c.page.click('#micTap', { force: true }); await sleep(1500); }
  say('after tap: playing', (await c.ev(() => window.__micRelayIn || 0)) > 0 && !(await c.has('#micTap')));
  await c.shot('mic_relay');
  console.log('ERRORS', JSON.stringify(await done([a, b, c])));
})();
