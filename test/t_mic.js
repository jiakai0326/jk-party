// 🎤 开麦：用真的 PeerJS（要上网）。A 开麦 → B 收到声音、🎤 上出现 1；手机挡自动放声音时出现「点这里听」；
// A 几秒后看到「几个人听得到你」；B 也开 → 两边都听到；A 关 → B 听不到 A；拿不到麦克风 / 等太久都有提示
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
const toast = c => c.ev(() => (document.querySelector('.toast.on') || {}).textContent || '');
(async () => {
  await boot({ lat: 30, args: FAKE });
  const o = { perm: ['camera', 'microphone'], peer: true };
  const a = await client('Jia Kai', o); const code = (await a.st()).code;
  const b = await client('小明', { ...o, room: code });
  let fast = false; for (let i = 0; i < 40 && !fast; i++) { await sleep(500); fast = (await a.has('.fastdot')) && (await b.has('.fastdot')); }
  console.log('p2p direct (⚡)', fast);
  if (!fast) { console.log('SKIP 连不到 PeerJS 服务器，开麦测不了'); console.log('ERRORS', JSON.stringify(await done([a, b]))); return; }
  // B 的手机挡自动放声音
  await b.ev(() => { window.__realPlay = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { return Promise.reject(new DOMException('blocked', 'NotAllowedError')); }; window.__realAuto = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'autoplay'); Object.defineProperty(HTMLMediaElement.prototype, 'autoplay', { configurable: true, get() { return false; }, set() {} }); });
  await a.click('#micBtn', 300);
  console.log('A waiting toast', /等手机给麦克风|开麦了/.test(await toast(a)));
  let got = false; for (let i = 0; i < 30 && !got; i++) { await sleep(500); got = await b.has('audio[data-mic]'); }
  await sleep(1800);
  console.log('B got stream', got, 'B chip', await b.ev(() => (document.getElementById('micChip') || {}).textContent || ''), 'backup route (点过画面的人 <audio> 不肯放也听到)', await b.ev(() => Object.keys(window.__party.x('MV').wa).length === 1), 'tap bar', await b.ev(() => (document.getElementById('micTap') || {}).textContent || '(none)'));
  await b.shot('mic_tapbar');
  await b.ev(() => { HTMLMediaElement.prototype.play = window.__realPlay; Object.defineProperty(HTMLMediaElement.prototype, 'autoplay', window.__realAuto); });
  await b.page.mouse.click(4, 300); await sleep(600);
  console.log('after tap: bar gone', !(await b.has('#micTap')), 'B plays', await b.ev(() => { const x = document.querySelector('audio[data-mic]'); return !!x && !x.paused; }), 'backup route off', await b.ev(() => Object.keys(window.__party.x('MV').wa).length === 0));
  await sleep(3500);
  console.log('A report', await toast(a));
  // B 也开：两边都听得到对方
  await b.click('#micBtn', 500); let both = false; for (let i = 0; i < 30 && !both; i++) { await sleep(500); both = await a.has('audio[data-mic]'); }
  console.log('both talking', both);
  await a.click('#micBtn', 500); let gone = false; const aid = await a.ev(() => window.__party.me.id);
  for (let i = 0; i < 30 && !gone; i++) { await sleep(500); gone = !(await b.ev(id => !!document.querySelector(`audio[data-mic="${id}"]`), aid)); }
  console.log('A off -> B stops hearing A', gone, 'A mic stopped', await a.ev(() => !window.__party.x('mic').stream));
  // iPhone：声音模式是 playback 时 getUserMedia 报 InvalidStateError；开麦要先换掉，关麦换回 playback
  await a.ev(() => { const as = { type: 'playback' }; Object.defineProperty(navigator, 'audioSession', { value: as, configurable: true }); const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = o => as.type === 'playback' && o && o.audio ? Promise.reject(new DOMException('AudioSession category is not compatible with audio capture.', 'InvalidStateError')) : real(o); });
  await a.ev(() => document.dispatchEvent(new PointerEvent('pointerdown'))); await sleep(100); // 点一下画面：sfx 会设 playback
  console.log('session before', await a.ev(() => navigator.audioSession.type));
  await a.click('#micBtn', 1200); console.log('iPhone mic on', await a.ev(() => window.__party.x('mic').on), 'session', await a.ev(() => navigator.audioSession.type), 'no card', !(await a.has('#micCard')));
  await a.ev(() => document.dispatchEvent(new PointerEvent('pointerdown'))); await sleep(100); console.log('tap keeps rec session', await a.ev(() => navigator.audioSession.type) !== 'playback');
  await a.click('#micBtn', 400); console.log('off -> playback', await a.ev(() => navigator.audioSession.type) === 'playback');
  // 拿不到麦克风
  await a.ev(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
  await a.click('#micBtn', 600); console.log('denied card', /允许/.test(await a.ev(() => (document.getElementById('micCard') || {}).textContent || '')), 'diag', await a.ev(() => (document.querySelector('#micCard small') || {}).textContent || '')); await a.shot('mic_card'); await a.page.click('#micCard button'); console.log('card closed', !(await a.has('#micCard')));
  await a.ev(() => { navigator.mediaDevices.getUserMedia = () => new Promise(() => {}); });
  await a.click('#micBtn', 400); await a.click('#micBtn', 300); console.log('busy toast', /还在等/.test(await toast(a)));
  await sleep(12500); console.log('timeout card', /12 秒/.test(await a.ev(() => (document.getElementById('micCard') || {}).textContent || '')), 'mic still off', await a.ev(() => !window.__party.x('mic').on));
  console.log('ERRORS', JSON.stringify(await done([a, b])));
})();
