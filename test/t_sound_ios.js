// 🔈 iPhone 没有声音（2026-12-25 第二轮）。假手机照 WebKit 的规矩：没碰过画面 / 只是拖着摇杆 = 叫不醒；切出去时还开着的、换了麦的路线之后的 = 「在跑、时间也在走，可是没声」。HTML=旧版.html 可以跑旧的来比
const { boot, client, sleep, done } = require('./lib');
const INIT = () => {
  const AC = window.AudioContext, g = (window.__a = { all: [], tap: -1e9, deaf: new Set(), stuck: new Set(), dead: new Set(), open: new Set(), cap: 0, hid: false });
  g.act = () => performance.now() - g.tap < 1000;
  for (const e of ['touchend', 'click', 'keydown']) window.addEventListener(e, () => { if (!g.drag) g.tap = performance.now(); }, true);
  Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1' });
  Object.defineProperty(navigator, 'userActivation', { get: () => ({ isActive: g.act(), hasBeenActive: g.tap > 0 }) });
  const as = { t: 'auto', n: 0 }; g.as = as; Object.defineProperty(navigator, 'audioSession', { value: { get type() { return as.t; }, set type(v) { as.t = v; as.n++; } } });
  Object.defineProperty(document, 'hidden', { get: () => g.hid }); Object.defineProperty(document, 'visibilityState', { get: () => (g.hid ? 'hidden' : 'visible') });
  window.AudioContext = window.webkitAudioContext = class extends AC {
    constructor(...a) { super(...a); g.all.push(this); this.an = super.createAnalyser(); this.an.fftSize = 2048; if (g.act() || g.cap) g.open.add(this); else super.suspend(); if (g.sick) g.dead.add(this); }
    get currentTime() { return g.dead.has(this) ? 0 : super.currentTime; } // dead = 真 iPhone 12:22 那样：running，可是时间不动
    suspend() { if (g.dead.has(this)) this.sus = 1; return super.suspend(); }
    resume() { if (this.sus && g.heal) g.dead.delete(this); if (g.stuck.has(this)) return new Promise(() => {}); if (g.act() || g.cap) g.open.add(this); return g.open.has(this) ? super.resume() : new Promise(() => {}); }
  };
  const con = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...r) { if (d === this.context.destination && this.context.an && d !== this.context.an) con.call(this, this.context.an); return con.call(this, d, ...r); };
  g.live = () => g.all.filter(c => c.state === 'running'); g.breakAll = () => g.live().forEach(c => g.deaf.add(c));
  g.away = on => { g.hid = on; if (on) { const r = g.live(); document.dispatchEvent(new Event('visibilitychange')); setTimeout(() => r.forEach(c => { if (c.state === 'running') g.deaf.add(c); }), 200); } else document.dispatchEvent(new Event('visibilitychange')); };
  g.loud = async ms => { const b = new Float32Array(2048), t = performance.now(); let m = 0; while (performance.now() - t < ms) { for (const c of g.all) if (c.state === 'running' && !g.deaf.has(c) && !g.dead.has(c)) { c.an.getFloatTimeDomainData(b); for (const v of b) m = Math.max(m, Math.abs(v)); } await new Promise(z => setTimeout(z, 25)); } return +m.toFixed(3); };
  g.audios = () => { const q = g.els.filter(a => !a.paused); return { hush: q.filter(a => /^data:audio/.test(a.src)).length, ms: g.els.filter(a => a.srcObject).length }; };
  // 普通 <audio>：没在手指那一下放过的，手机不给放；放出来的 WAV 拿来解开，看真的有多大声
  const pl = HTMLMediaElement.prototype.play, ou = URL.createObjectURL.bind(URL), blobs = new Map(); URL.createObjectURL = b => { const u = ou(b); blobs.set(u, b); return u; }; g.made = 0; g.plays = 0;
  HTMLMediaElement.prototype.play = function () { if (g.noAudio && /^blob:/.test(this.src)) return Promise.reject(new DOMException('wedged', 'NotSupportedError')); if (!g.act() && !g.cap && !this._un) return Promise.reject(new DOMException('no finger', 'NotAllowedError')); this._un = 1; if (/^blob:/.test(this.src)) g.plays++; return pl.call(this); };
  const U0 = URL.createObjectURL; g.rend = []; g.enc = []; URL.createObjectURL = b => { if (g.t1) g.enc.push(performance.now() - g.t1); g.t1 = 0; return U0(b); }; const od = OfflineAudioContext.prototype.startRendering; OfflineAudioContext.prototype.startRendering = function () { g.made++; const t0 = performance.now(); return od.call(this).then(b => { g.t1 = performance.now(); g.rend.push(g.t1 - t0); return b; }); };
  g.wavLoud = async (ms, f) => { const t = performance.now(); let m = 0, first = 0; const seen = new Set(); f && f(); while (performance.now() - t < ms) { for (const a of g.els) if (/^blob:/.test(a.src) && !a.paused && a.currentTime > 0 && !seen.has(a.src + a._at)) { seen.add(a.src + a._at); const v = new Int16Array(await blobs.get(a.src).arrayBuffer(), 44); let p = 0; for (const x of v) p = Math.max(p, Math.abs(x) / 32768); if (p > 0.05 && !first) first = Math.round(performance.now() - t); m = Math.max(m, p); } await new Promise(z => setTimeout(z, 10)); } return { m: +m.toFixed(3), first }; };
  g.els = []; const ce = Document.prototype.createElement; Document.prototype.createElement = function (n, ...r) { const e = ce.call(this, n, ...r); if (String(n).toLowerCase() === 'audio') g.els.push(e); return e; };
  const md = navigator.mediaDevices, gum = md && md.getUserMedia && md.getUserMedia.bind(md);
  if (gum) md.getUserMedia = async o => { await new Promise(r => setTimeout(r, g.slow || 300)); const s = await gum(o); g.cap = 1; g.breakAll(); for (const t of s.getTracks()) { const st = t.stop.bind(t); t.stop = () => { st(); g.cap = 0; g.breakAll(); }; } return s; }; // 拿到麦 / 停麦的那一刻，手机换声音路线：之前开的都没声
};
(async () => {
  let bad = 0; const say = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, x); };
  await boot({ lat: 5, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const c = await client('Jia', { init: INIT, perm: ['microphone'] }), X = (f, a) => c.ev(f, a), tap = async () => { await X(() => { if (!document.getElementById('tz')) { const d = document.createElement('div'); d.id = 'tz'; d.style.cssText = 'position:fixed;left:0;top:300px;width:24px;height:24px;z-index:99999'; document.body.appendChild(d); } }); await c.page.touchscreen.tap(12, 312); }; // 专门给测试点的小格子：不会按到「叫朋友」、自己的人物
  const play = k => X(k => { const p = window.__a.loud(450); window.__party.x(k); return p; }, k), HIT = 'sfx.gCatch()';
  const pill = () => X(() => (document.getElementById('sndPill') || {}).textContent || ''), want = async ms => { for (let t = 0; t < ms; t += 300) { await X(() => window.__party.x('sfx.tick()')); await sleep(300); } };
  const hook = () => X(() => { const sb = window.__party.x('sb'), f = sb.from; window.__sndRows = JSON.parse(sessionStorage.getItem('rows') || '[]'); sb.from = function (n) { const q = f.call(this, n); if (n === 'party_feedback') return { insert: r => { if (window.__sndFail) return Promise.reject(new Error('offline')); window.__sndRows.push(r); sessionStorage.setItem('rows', JSON.stringify(window.__sndRows)); return Promise.resolve({ error: null }); } }; return q; }; }); await hook();
  // 1. 没有人用麦
  await tap(); await sleep(700); say('no mic: a tap brings sound', (await play(HIT)) > 0.05);
  const n0 = await X(() => ({ live: window.__a.live().length, ...window.__a.audios() }));
  say('no mic: only one AudioContext, the mic side is not touched', n0.live === 1 && n0.ms === 0, JSON.stringify(n0));
  say('new iPhone (has audioSession): the quiet loop is on, session is playback', n0.hush === 1 && await X(() => window.__a.as.t === 'playback'), JSON.stringify(n0));
  const m0 = await X(() => window.__a.all.length); for (let i = 0; i < 10; i++) { await tap(); await want(300); } say('healthy: never rebuilt, no pill', (await X(() => window.__a.all.length)) === m0 && !(await pill()));
  // 2. 切出去再回来
  await X(() => window.__a.away(true)); await sleep(500); say('away: everything stops', await X(() => !window.__a.live().length && !window.__a.audios().hush)); await X(() => window.__a.away(false)); await sleep(400);
  say('back from another app: sound is there before any tap', (await play(HIT)) > 0.05); await sleep(900);
  await X(() => window.__a.breakAll()); await tap(); await sleep(500); say('back but silent although it says running: one tap brings sound', (await play(HIT)) > 0.05);
  // 3. 叫不醒：小牌子
  await sleep(1300); await X(() => { const g = window.__a; g.all.forEach(c => { g.stuck.add(c); if (c.state === 'running') AudioContext.prototype.suspend.call(c); }); g.drag = 1; g.tap = -1e9; }); await want(3300);
  say('cannot wake (only the joystick is held): the small pill shows', /点一下开声音/.test(await pill()), await pill()); await c.shot('sound_pill');
  await X(() => { window.__a.drag = 0; }); if (await c.page.$('#sndPill')) await c.page.tap('#sndPill'); else await tap(); await sleep(600); say('tap the pill: sound is back, the pill is gone', (await play(HIT)) > 0.05 && !(await pill())); await want(2400); say('and it stays away', !(await pill()));
  // 4. 音效关着
  await X(() => window.__party.x("store.set('pg.mute', true)")); await c.page.reload(); await c.page.waitForSelector('#hall, #join, .lobby, .stage'); await sleep(800); await X(() => sessionStorage.removeItem('rows')); await hook(); await tap(); await want(1500);
  say('sound was turned off before: it says so', /音效关着/.test(await pill()), await pill()); if (await c.page.$('#sndPill')) await c.page.tap('#sndPill'); await sleep(500); say('tap it: sound on', (await play(HIT)) > 0.05 && !(await X(() => window.__party.x('sfx').muted)));
  // 5. 修理卡
  if (!(await c.page.$('#menuBtn'))) { const j = await c.page.$('#join'); if (j) await j.click(); await sleep(1200); }
  await c.page.click('#menuBtn').catch(() => {}); await sleep(300); await c.page.click('#mFixSnd').catch(() => {}); await sleep(1800); say('fix card asks whether he heard it', /有没有听到/.test(await X(() => (document.getElementById('sndCard') || {}).innerText || '')));
  if (await c.page.$('#sndNo')) { await c.shot('sound_card'); await c.page.click('#sndNo'); await sleep(1900); await c.page.click('#sndNo'); await sleep(200); }
  const d = await X(() => (document.getElementById('sndDiag') || {}).innerText || ''); say('not heard twice: says it is saved, no screenshot', /不用截图/.test(await X(() => (document.getElementById('sndCard') || {}).innerText || ''))); say('and shows one line', /iOS 26\.1 · Safari/.test(d) && /有走 [1-9]/.test(d) && /模式 playback/.test(d) && /没开麦/.test(d) && /后路 开/.test(d), d); await c.shot('sound_diag');
  await X(() => { const b = document.getElementById('sndYes'); if (b) b.click(); }); await X(() => { const b = document.getElementById('menuX'); if (b) b.click(); }); await sleep(1500); await tap(); await sleep(500); say('not heard on the second way either: back to the normal way, still has sound', (await play(HIT)) > 0.05);
  // 6. 开麦 / 重拿 / 关麦：手机换声音路线的那一刻，之前开的都没声
  await sleep(1300); await X(() => { window.__a.slow = 1500; }); await tap(); await X(() => { window.__party.x('micToggle()'); }); await sleep(500); await tap(); await sleep(1900); await X(() => { window.__a.drag = 1; window.__a.tap = -1e9; });
  say('mic is on', await X(() => window.__party.x('mic').on)); say('mic on: game sounds come out with no extra tap', (await play(HIT)) > 0.05); say('mic on: the quiet loop is off', await X(() => !window.__a.audios().hush));
  await X(() => { window.__a.slow = 200; window.__party.x('micRevive()'); }); await sleep(1300); say('mic taken again (reconnect / after a call): game sounds still come out', (await play(HIT)) > 0.05 && await X(() => window.__party.x('mic').on));
  await X(() => { window.__a.drag = 0; }); await tap(); await X(() => { window.__party.x('micToggle()'); }); await sleep(600); say('mic off: game sounds come out', (await play(HIT)) > 0.05 && !(await X(() => window.__party.x('mic').on))); await sleep(1500);
  say('mic off: the mic side is asleep again', await X(() => window.__a.live().length === 1), await X(() => window.__a.live().length));
  // 7. 真 iPhone 12:22：换了全新的，还是 running 可是时间不动
  const wplay = k => X(k => window.__a.wavLoud(500, () => window.__party.x(k)), k), info = () => X(() => JSON.stringify(window.__party.x('sfx').info()));
  await tap(); await sleep(1500); const mS = await X(() => window.__a.all.length); await X(() => { const g = window.__a; g.sick = 1; g.heal = 1; g.live().forEach(c => g.dead.add(c)); }); await want(2200); await tap(); await sleep(2000); say('stop-and-start brings it back by itself', (await play(HIT)) > 0.05 && !(await X(() => window.__party.x('sfx').info().wav)), await info());
  await X(() => { const g = window.__a; g.heal = 0; g.live().forEach(c => { c.sus = 0; g.dead.add(c); }); }); await sleep(3300); await want(2200); for (let i = 0; i < 3 && !(await X(() => window.__party.x('sfx').info().wav)); i++) { await tap(); await sleep(2000); }
  const w1 = await wplay(HIT), m1 = await X(() => window.__a.all.length); say('nothing wakes it: the sound comes out of plain <audio> (WAV)', w1.m > 0.05, JSON.stringify(w1) + ' ' + await info()); say('only a few new ones were made, none left running, no pill', m1 - mS <= 4 && await X(() => !window.__a.live().length) && !(await pill()), m1 - mS);
  const c0 = await X(() => window.__a.made); let mx = 0; for (let i = 0; i < 12; i++) mx = Math.max(mx, (await wplay(HIT)).first); say('same sound is made once and kept', (await X(() => window.__a.made)) === c0, `slowest ${mx} ms`);
  const wb = await X(async () => { const B = 'const b = sfx.bus(), o = b.c.createOscillator(), g = b.c.createGain(); g.gain.value = 0.5; o.connect(g); g.connect(b.out); o.start(b.c.currentTime); o.stop(b.c.currentTime + 0.2)'; return window.__a.wavLoud(700, () => window.__party.x(`(() => { ${B} })()`)); }); say('games with their own sounds (sfx.bus) come out too', wb.m > 0.05, JSON.stringify(wb));
  const p0 = await X(() => window.__a.plays); await X(() => { for (let i = 0; i < 80; i++) setTimeout(() => window.__party.x('sfx.chip()'), i * 12); }); await sleep(1300); const pn = (await X(() => window.__a.plays)) - p0; say('a storm of sounds is held back', pn > 3 && pn <= 26, pn); console.log('     cost: draw (off the main thread) / write WAV (main thread), slowest ms', await X(() => [Math.max(...window.__a.rend).toFixed(1), Math.max(...window.__a.enc).toFixed(1)].join(' / ')));
  await X(() => { window.__a.noAudio = 1; }); for (let i = 0; i < 4; i++) { await X(() => window.__party.x('sfx.gCatch()')); await sleep(200); } say('plain audio fails as well: the pill shows', /点一下开声音/.test(await pill())); await X(() => { window.__a.noAudio = 0; window.__party.x("sndPill('')"); });
  await X(() => window.__a.away(true)); await sleep(400); const p1 = await X(() => window.__a.plays); await X(() => window.__party.x('sfx.gCatch()')); await sleep(200); say('away: plain audio is quiet too', (await X(() => window.__a.plays)) === p1); await X(() => { window.__a.sick = 0; window.__a.away(false); }); await sleep(300); await tap(); await sleep(1400); say('phone is fine again: back to the normal way', (await play(HIT)) > 0.05 && !(await X(() => window.__party.x('sfx').info().wav)), await info());
  // 8. 自动记录
  const rows = () => X(() => window.__sndRows || []); const r0 = await rows(); say('it saves what happened by itself (no screenshot), without a name', r0.length >= 2 && r0.every(r => r.game === '🔈 声音' && r.name === '自动' && /时间 [\d.]+→/.test(r.msg) && /Hz/.test(r.msg) && !/Jia/.test(r.msg)), r0.length + ' ' + ((r0[0] || {}).msg || ''));
  await X(async () => { for (let i = 0; i < 9; i++) await window.__party.x("sndLog('test')"); }); const n6 = (await rows()).length; say('never more than 6 rows', n6 === 6, n6);
  await X(async () => { window.__sndFail = 1; window.__party.x('sndN = 0'); await window.__party.x("sndLog('no net')"); }); say('no network: nothing pops up, nothing breaks', (await rows()).length === n6);
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', await done([])); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
