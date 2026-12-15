// 🎤 开麦：用真的 PeerJS（要上网）。A 开麦 → B 收到一条有声音的线、按钮旁边出现 1；A 关麦 → B 的声音不见
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
(async () => {
  await boot({ lat: 30, args: FAKE });
  const o = { perm: ['camera', 'microphone'], peer: true };
  const a = await client('Jia Kai', o); const code = (await a.st()).code;
  const b = await client('小明', { ...o, room: code });
  let fast = false; for (let i = 0; i < 40 && !fast; i++) { await sleep(500); fast = (await a.has('.fastdot')) && (await b.has('.fastdot')); }
  console.log('p2p direct (⚡)', fast);
  if (!fast) { console.log('SKIP 连不到 PeerJS 服务器，开麦测不了'); console.log('ERRORS', JSON.stringify(await done([a, b]))); return; }
  await a.click('#micBtn', 500);
  console.log('A mic on', await a.ev(() => window.__party.x('mic').on), 'button red', await a.has('#micBtn.on'));
  let got = false; for (let i = 0; i < 30 && !got; i++) { await sleep(500); got = await b.ev(() => { const a = document.querySelector('audio[data-mic]'); return !!(a && a.srcObject && a.srcObject.getAudioTracks().length); }); }
  console.log('B hears A', got, 'B badge', await b.ev(() => (document.querySelector('#micBtn em') || {}).textContent || ''));
  console.log('B plays', await b.ev(() => { const a = document.querySelector('audio[data-mic]'); return !!a && !a.paused; }));
  await b.shot('mic_b');
  // B 也开：两边都听得到对方
  await b.click('#micBtn', 500); let both = false; for (let i = 0; i < 30 && !both; i++) { await sleep(500); both = await a.has('audio[data-mic]'); }
  console.log('both talking', both);
  await a.click('#micBtn', 500); let gone = false; for (let i = 0; i < 30 && !gone; i++) { await sleep(500); gone = !(await b.ev(id => !!document.querySelector(`audio[data-mic="${id}"]`), await a.ev(() => window.__party.me.id))); }
  console.log('A off -> B stops hearing A', gone, 'A mic tracks stopped', await a.ev(() => !window.__party.x('mic').stream));
  console.log('ERRORS', JSON.stringify(await done([a, b])));
})();
