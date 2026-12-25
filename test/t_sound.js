// 🔈 iPhone 没有声音：照 iPhone 的规矩装（只有放开手指 / click 那一下才叫得醒），量真的有没有声音出来。HTML=旧版.html 可以跑旧的来比
const { boot, client, sleep, done } = require('./lib');
const INIT = () => {
  const AC = window.AudioContext, g = (window.__a = { all: [], tap: -1e9, dead: new Set(), stuck: new Set() });
  for (const e of ['touchend', 'click', 'keydown']) window.addEventListener(e, () => { g.tap = performance.now(); }, true);
  Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1' });
  window.AudioContext = window.webkitAudioContext = class extends AC {
    constructor(...a) { super(...a); g.all.push(this); this.an = super.createAnalyser(); this.an.fftSize = 2048; if (performance.now() - g.tap > 60) super.suspend(); }
    resume() { if (g.stuck.has(this) || g.dead.has(this)) return new Promise(() => {}); return performance.now() - g.tap < 60 ? super.resume() : new Promise(() => {}); }
    get state() { return super.state !== 'closed' && g.dead.has(this) ? 'running' : super.state; } // dead = 说自己在跑，其实不动
    kill() { g.dead.add(this); return super.suspend(); }
    stick() { g.stuck.add(this); return super.suspend(); }
  };
  const con = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...r) { if (d === this.context.destination && this.context.an && d !== this.context.an) con.call(this, this.context.an); return con.call(this, d, ...r); };
  g.loud = async ms => { const b = new Float32Array(2048), t = performance.now(); let m = 0; while (performance.now() - t < ms) { for (const c of g.all) if (c.an) { c.an.getFloatTimeDomainData(b); if (c.state === 'running' && !g.dead.has(c)) for (const v of b) m = Math.max(m, Math.abs(v)); } await new Promise(z => setTimeout(z, 25)); } return +m.toFixed(3); };
};
(async () => {
  let bad = 0; const say = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, x); }; await boot({ lat: 5 });
  const c = await client('Jia', { init: INIT }), X = f => c.ev(f), tap = async () => { await c.page.touchscreen.tap(195, 300); }; const play = k => c.ev(k => { const p = window.__a.loud(450); eval; window.__party.x(k); return p; }, k);
  await tap(); await sleep(700);
  say('a tap wakes it, a game sound really comes out', (await play('sfx.gCatch()')) > 0.05);
  await X(() => { const s = window.__party.x('sfx'); window.__c0 = s.ctx; }); for (let i = 0; i < 8; i++) { await tap(); await sleep(330); } say('healthy: tapping does not rebuild it', await X(() => !window.__c0 || window.__party.x('sfx').ctx === window.__c0));
  const cur = () => X(() => { const a = window.__a.all.filter(c => c.state !== 'closed'); return a.length; });
  await X(() => Promise.all(window.__a.all.filter(c => c.state !== 'closed').map(c => c.kill()))); await tap(); await sleep(1000); await tap(); await sleep(400);
  say('after lock screen (says running, does not move): two taps bring sound back', (await play('sfx.gCatch()')) > 0.05);
  await X(() => Promise.all(window.__a.all.filter(c => c.state !== 'closed').map(c => c.stick()))); await sleep(1300); await tap(); await sleep(700); await tap(); await sleep(400);
  say('interrupted and cannot be woken: two taps bring sound back', (await play('sfx.gCatch()')) > 0.05);
  await sleep(1300); const n1 = await X(() => { const r = window.__party.x('micRec'); r(true); r(false); return window.__a.all.length; }); await tap(); await sleep(400); say('mic switched on / off: next tap renews it', (await X(() => window.__a.all.length)) > n1 && (await play('sfx.gCatch()')) > 0.05);
  await sleep(300); await X(() => { window.__party.x('hid = { me: { x: 0, z: 0 }, yaw: 0 }'); }); const h = await play("hidSnd('t0', 1, 1)"); await X(() => window.__party.x('hid = null')); say('躲猫猫: its sounds come out without a tap at that moment', h > 0.02, h);
  const z = await play("zpSnd('shot')"); say('真人枪战: its sounds come out', z > 0.02, z);
  say('a loud burst does not clip', (await play('for (let i = 0; i < 6; i++) sfx.boom()')) <= 1.05);
  await X(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(900);
  const run = await X(() => window.__a.all.filter(c => c.state === 'running').length); say('screen off / other app, nobody has a mic on: no audio engine keeps running', run === 0, run); // WebKit：type 是 playback 的时候，切出去也不会帮忙停
  await X(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300); await tap(); await sleep(400); say('back again: one tap brings sound back', (await play('sfx.gCatch()')) > 0.05);
  await X(() => window.__party.x('sfx').toggle()); say('sound off stays silent', (await play('sfx.gCatch()')) < 0.01); await sleep(300);
  if (await c.page.$('#menuBtn')) { await c.page.click('#menuBtn'); await sleep(300); const b = await c.page.$('#mFixSnd'); say('menu has the fix button', !!b); if (b) { await b.click(); const l = await X(() => window.__a.loud(800)); say('fix button: turns sound on and plays', l > 0.05, l); await sleep(1300); say('fix button says what happened', /刚才放了一段声音/.test(await X(() => document.body.innerText))); await c.shot('sound_menu'); } } else say('menu button found', false);
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', await done([])); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
