// 🎤 「别人开麦就听到，至少要有提示」（2026-12-22 第二轮）
// 浏览器照手机的规矩开：没碰过画面就不准出声（--autoplay-policy=document-user-activation-required），不然测试会因为错的原因通过。
// 第一段（经服务器，不开 PeerJS）：进房间就听到、重开网页没碰画面 → 大提示 + 点任何地方就开、开麦的人看到谁听不到和原因、
//   讲话 / 不讲话的记号、提示只说一次、静音 / 音量、切去别的画面再回来、关了再开、游戏里（直 / 横）小牌子不盖东西、没人开麦什么都不跑。
// 第二段（直连，要上网连 PeerJS；连不到就 SKIP）：直连听到、没碰画面的提示、<audio> 不肯放 → 备用路线、直连断断续续 ↔ 经服务器、晚进来的人、开镜头的游戏。
const { boot, client, sleep, done } = require('./lib');
const ARGS = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=document-user-activation-required'];
const fails = [];
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) fails.push(t); };
const until = async (f, ms = 6000, step = 200) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const X = (c, n) => c.ev(n => { try { return window.__party.x(n); } catch (e) { return 'ERR ' + e.message; } }, n);
const chip = c => c.ev(() => { const e = document.getElementById('micChip'); return e && !e.hidden ? e.textContent : ''; });
const mark = (c, id) => c.ev(id => { const e = document.querySelector(`[data-mv="${id}"]`); return e ? (e.classList.contains('mv-on') ? 'on' : '') + (e.classList.contains('mv-talk') ? '+talk' : '') : 'none'; }, id);
const talkSeen = (c, id, ms = 4000) => until(() => c.ev(id => !!document.querySelector(`[data-mv="${id}"].mv-talk`) || !!document.querySelector('#micChip.talk'), id), ms, 100);
const relIn = c => c.ev(() => window.__micRelayIn || 0);
const tapBar = c => c.ev(() => (document.getElementById('micTap') || {}).textContent || '');
const speak = (c, on) => c.ev(on => { const P = window.__party, m = P.x('mic'), MR = P.x('MR'); if (m.stream) m.stream.getAudioTracks()[0].enabled = on; MR.hang = on ? 1e9 : 0; }, on); // 假麦克风只会嘟嘟叫：on = 一直算在讲话
const micOn = async c => { await c.click('#micBtn', 500); await until(() => X(c, 'mic.on'), 5000); await speak(c, true); };
const hearing = async (c, ms = 5000) => { const n0 = await relIn(c); return until(async () => (await relIn(c)) > n0 + 1, ms); };
const lay = c => c.ev(() => { // 上面那排：小牌子在画面里、没被盖住、没盖到旁边的按钮、那排没有变高 / 变宽
  const top = document.querySelector('.top'), ch = document.getElementById('micChip'), bad = [];
  if (!top || !ch || ch.hidden) return { bad: ['no chip'] };
  const r = e => e.getBoundingClientRect(), c = r(ch), t = r(top), hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  if (c.width < 30 || c.height < 18) bad.push('chip tiny ' + Math.round(c.width));
  if (c.left < 0 || c.right > innerWidth + 0.5 || c.top < t.top - 0.5 || c.bottom > t.bottom + 0.5) bad.push('chip outside top bar');
  if (t.height > 60) bad.push('top bar tall ' + t.height);
  if (top.scrollWidth > top.clientWidth + 1) bad.push('top bar overflows ' + top.scrollWidth + '>' + top.clientWidth);
  for (const e of [...top.children, ...top.querySelector('.tr').children]) { if (e === ch || e.contains(ch) || getComputedStyle(e).display === 'none') continue; const b = r(e); if (b.width > 1 && hit(c, b)) bad.push('chip on ' + (e.id || e.className)); if (b.right > innerWidth + 0.5 || b.left < -0.5) bad.push((e.id || e.className) + ' off screen'); }
  for (const [x, y] of [[c.left + c.width / 2, c.top + c.height / 2], [c.left + 9, c.top + c.height / 2], [c.right - 9, c.top + c.height / 2]]) { const e = document.elementFromPoint(x, y); if (e !== ch) bad.push('chip covered by ' + (e && (e.id || e.className))); }
  const mb = document.getElementById('micBtn'), m = r(mb), e2 = document.elementFromPoint(m.left + m.width / 2, m.top + m.height / 2); if (e2 !== mb && !mb.contains(e2)) bad.push('mic button covered');
  return { bad, topH: Math.round(t.height), chip: ch.textContent, w: Math.round(c.width), W: innerWidth, H: innerHeight };
});
// 重开网页（没碰过画面）：同一个浏览器资料开一个新的分页。
// Playwright 的 evaluate 自己就算「碰过画面」（userGesture），真的规矩一查就被解开；所以在这一页装一个闸门，照手机的规矩挡：
// 没有真的手指 / 键盘事件之前，AudioContext 起不来、<audio> 不准放、autoplay 不算数、userActivation 说没碰过。
const GATE = () => {
  const g = (window.__gate = { touched: false });
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(ev, e => { if (e.isTrusted) g.touched = true; }, true);
  const AC = window.AudioContext;
  window.AudioContext = class extends AC { constructor(...a) { super(...a); if (!g.touched) super.suspend(); } resume() { return g.touched ? super.resume() : new Promise(() => {}); } };
  const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { return g.touched ? play.call(this) : Promise.reject(new DOMException('no gesture', 'NotAllowedError')); };
  const ad = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'autoplay'); Object.defineProperty(HTMLMediaElement.prototype, 'autoplay', { configurable: true, get() { return ad.get.call(this); }, set(v) { ad.set.call(this, g.touched ? v : false); } });
  Object.defineProperty(navigator, 'userActivation', { get: () => ({ hasBeenActive: g.touched, isActive: g.touched }), configurable: true });
};
let port = 0;
const reopen = async (c, room, peer) => {
  const ctx = c.page.context(), path = require('path'); await c.page.close(); const page = await ctx.newPage();
  await page.route('**/unpkg.com/**', r => r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.request().url().includes('/three@') ? r.fulfill({ path: path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.min.js'), contentType: 'text/javascript' }) : peer && r.request().url().includes('peerjs') ? r.continue() : r.abort());
  await page.route('**/fonts.g*/**', r => r.abort()); await page.route('**/cdn.jsdelivr.net/**', r => r.abort()); await page.route('**/storage.googleapis.com/**', r => r.abort());
  page.on('pageerror', e => fails.push('pageerror ' + c.name + ': ' + e.message)); page.on('dialog', d => d.accept());
  await page.addInitScript(() => { window.__jkTest = 1; }); await page.addInitScript(GATE);
  await page.goto('http://localhost:' + port + '/?room=' + room); await page.waitForSelector('.lobby, .stage');
  c.page = page; c.ev = (f, a) => page.evaluate(f, a); c.st = () => page.evaluate(() => window.__party.state()); c.has = q => page.evaluate(q => !!document.querySelector(q), q);
  c.click = async (q, w = 250) => { await page.click(q); await sleep(w); }; c.shot = n => page.screenshot({ path: path.join(__dirname, '..', 'shots', n + '.png') });
};
const topH = c => c.ev(() => Math.round(document.querySelector('.top').getBoundingClientRect().height));

(async () => {
  port = (await boot({ lat: 30, args: ARGS })).port;
  const o = { perm: ['microphone', 'camera'] };
  let a = await client('Jia Kai', o); const code = (await a.st()).code;
  let b = await client('小明', { ...o, room: code });
  await sleep(1200);
  const id = { a: await a.ev(() => window.__party.me.id), b: await b.ev(() => window.__party.me.id) };
  // 0. 没人开麦：什么都不跑
  await sleep(1500);
  const idle = async c => c.ev(() => ({ ticks: window.__micTicks || 0, tracks: window.__micTracks || 0, tick: window.__party.x('MV').tick, chip: !document.getElementById('micChip').hidden, an: !!window.__party.x('MV').an }));
  const i0 = [await idle(a), await idle(b)];
  say('no mic on: nothing runs', i0.every(x => !x.ticks && !x.tracks && !x.tick && !x.chip && !x.an), JSON.stringify(i0));
  say('relay case (no direct link)', !(await a.has('.fastdot')));
  // 1. A 开麦：B 进房间时按过「加入」→ 不用再按就听到；看得到谁开麦、谁在讲话；提示一次
  await micOn(a);
  say('B (joined by tapping) hears with no extra step', !!(await hearing(b, 9000)), await relIn(b));
  say('B no prompt', !(await tapBar(b)));
  say('B chip names the speaker', /🎤 Jia Kai/.test(await chip(b)), await chip(b));
  say('B lobby: mic mark on A', /^on/.test(await mark(b, id.a)), await mark(b, id.a));
  say('B lobby: talking pulse', !!(await talkSeen(b, id.a)));
  say('B noticed once', (await b.ev(() => window.__micNotes || 0)) === 1);
  { const t1 = Date.now(), ok1 = await until(async () => /1 人听到/.test(await chip(a)), 3000, 50); say('A sees 1 listener', !!ok1, await chip(a) + ' ' + (Date.now() - t1) + 'ms'); } // 等「1 人听到」：B 听到后约 0.2–1 秒才回报（以前等到「0/1 听到」就停，快的机器一定红）
  say('A own mark + live level meter', /^on/.test(await mark(a, id.a)) && !!(await until(() => a.ev(() => +document.getElementById('micBtn').style.getPropertyValue('--lv') > 0), 4000, 80)), await mark(a, id.a));
  await b.shot('hear_lobby');
  // 2. 不讲话：记号留着，不再跳
  await speak(a, false); await sleep(1600);
  const quiet = [await mark(b, id.a), await b.ev(() => document.getElementById('micChip').classList.contains('talk')), await chip(b)];
  say('A silent: mark stays, pulse stops, chip stays', quiet[0] === 'on' && !quiet[1] && /Jia Kai/.test(quiet[2]), JSON.stringify(quiet));
  await sleep(4500);
  say('A silent 6s: B still shows A has the mic on', /Jia Kai/.test(await chip(b)) && (await mark(b, id.a)) === 'on');
  await speak(a, true);
  say('A talks again: pulse back, no second notice', !!(await talkSeen(b, id.a)) && (await b.ev(() => window.__micNotes || 0)) === 1);
  // 3. 重连（名单掉了又回来）不再提示；A 关了再开才提示
  await b.ev(ids => { const P = window.__party; P.x('micPres')({ [ids.b]: [{ v: 1 }] }); P.x('micPres')({ [ids.b]: [{ v: 1 }], [ids.a]: [{ v: 1, mic: 1, au: 1 }] }); }, id);
  await sleep(300);
  say('reconnect: no repeated notice', (await b.ev(() => window.__micNotes || 0)) === 1);
  // 4. B 重开网页（没碰画面）→ 大提示；A 看到「还没点过画面」；点任何地方 → 听到
  await reopen(b, code);
  say('reopened page has had no touch', (await b.ev(() => navigator.userActivation.hasBeenActive)) === false);
  const bar = await until(() => tapBar(b), 8000);
  say('reload, no touch: big prompt names speaker', /Jia Kai/.test(bar || '') && /点一下就听到/.test(bar || ''), bar);
  const s0 = await relIn(b); await sleep(1500);
  say('reload, no touch: truly silent', (await relIn(b)) === s0 && s0 <= 1 && (await X(b, 'MR.ctx.state')) !== 'running', s0 + ' ' + (await X(b, 'MR.ctx.state')));
  const big = await b.ev(() => { const r = document.getElementById('micTap').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
  say('prompt is large and on screen', big.w >= 300 && big.h >= 50 && big.in, JSON.stringify(big));
  say('prompt says talking when A talks', /在讲话/.test(await until(async () => /在讲话/.test(await tapBar(b)) && tapBar(b), 5000) || ''), await tapBar(b));
  const why = await until(async () => /0\/1/.test(await chip(a)) && chip(a), 6000);
  say('A chip: 0/1 can hear', /0\/1 听到/.test(why || ''), await chip(a));
  await a.click('#micChip', 400);
  const sh1 = await a.ev(() => (document.getElementById('micSh') || {}).innerText || '');
  say('A sheet: who cannot hear and why', /小明 要点一下画面/.test(sh1) && /0\/1 个人听得到你/.test(sh1), sh1.replace(/\s+/g, ' ').slice(0, 120));
  await a.shot('hear_speaker_sheet'); await b.shot('hear_prompt');
  await a.click('#micSh [data-mx]', 200); say('sheet closes', !(await a.has('#micSh')));
  await b.page.touchscreen.tap(4, 300); // 不是点提示条：点画面左边的空白
  say('tap anywhere (not the prompt): hears', !!(await hearing(b, 6000)) && (await X(b, 'MR.ctx.state')) === 'running');
  say('prompt gone', !!(await until(async () => !(await tapBar(b)), 3000)));
  say('A sees B hears again', /1 人听到/.test(await until(async () => /1 人听到/.test(await chip(a)) && chip(a), 7000) || ''), await chip(a));
  // 5. 这台手机上的静音 / 音量
  await b.click('#micChip', 400);
  const sh2 = await b.ev(() => (document.getElementById('micSh') || {}).innerText || '');
  say('B sheet: speaker, relay', /Jia Kai/.test(sh2) && /经服务器/.test(sh2), sh2.replace(/\s+/g, ' ').slice(0, 100));
  await b.shot('hear_listener_sheet');
  await b.ev(() => { const r = document.querySelector('#micSh input[type=range]'); r.value = 40; r.dispatchEvent(new Event('input', { bubbles: true })); });
  say('volume slider sets this speaker to 40%', Math.abs((await b.ev(i => window.__party.x('MV').gain[i].gain.value, id.a)) - 0.4) < 0.01);
  await b.click('#micSh [data-mm]', 300); const m0 = await relIn(b); await sleep(1500);
  say('mute: B stops playing A', (await relIn(b)) === m0 && /关着/.test(await b.ev(() => document.querySelector('#micSh [data-mm]').textContent)));
  say('mute: A is told', /0\/1 听到/.test(await until(async () => /0\/1/.test(await chip(a)) && chip(a), 7000) || '') && (await X(a, 'micHear().no[0][1]')) === '把你的声音关了', await chip(a));
  say('muted speaker: no tap prompt, mark still shown', !(await tapBar(b)) && /^on/.test(await mark(b, id.a)));
  await b.click('#micSh [data-mm]', 300); await b.click('#micSh [data-mx]', 200);
  say('unmute: plays again', !!(await hearing(b, 5000)));
  // 6. 切去别的画面再回来（Chromium 里只能假装：hidden + 声音被停掉）
  await b.ev(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  say('B in background: A is told', !!(await until(async () => (await X(a, 'micHear().no.length')) && (await X(a, 'micHear().no[0][1]')) === '切去别的画面了', 7000)), await X(a, 'JSON.stringify(micHear().no)'));
  await b.ev(() => window.__party.x('MR').ctx.suspend()); await sleep(300);
  await b.ev(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  say('B back: sound resumes by itself', !!(await hearing(b, 6000)) && !(await tapBar(b)), await X(b, 'MR.ctx.state'));
  // 7. 晚进来的人（A 已经开着麦）
  let c = await client('阿强', { ...o, room: code }); id.c = await c.ev(() => window.__party.me.id);
  say('late joiner hears with no extra step', !!(await hearing(c, 9000)) && !(await tapBar(c)));
  say('late joiner: notice once, chip', (await c.ev(() => window.__micNotes || 0)) === 1 && /Jia Kai/.test(await chip(c)), await chip(c));
  say('A sees 2 listeners', /2 人听到/.test(await until(async () => /2 人听到/.test(await chip(a)) && chip(a), 7000) || ''), await chip(a));
  // 8. 游戏里：直 + 横，小牌子不盖东西；开关麦不重画游戏
  const keys = await a.ev(() => Object.keys(window.__party.GAMES)), games = ['ndg', 'snipe', 'hook', 'zap'].filter(k => keys.includes(k));
  for (const k of games) {
    await a.ev(k => { window.__party.lobby.pickGame(k); }, k); await sleep(300); await a.ev(() => window.__party.lobby.start());
    const st = await until(async () => { const s = await b.st(); return s.phase === 'play' && s.game === k; }, 6000);
    if (!st) { say('game ' + k + ' started', false); continue; }
    if (k === 'hook') { await a.ev(() => window.__party.save(s => { if (s.g.ph === 'pick') { s.g.ph = 'play'; s.g.t0 = Date.now(); } })); await until(async () => (await b.st()).g.ph === 'play', 6000); } // 先过掉选钩子：时间到会换画面，刚好撞到「画面没重来」那项
    await sleep(1500);
    for (const [w, h, nm] of [[390, 760, 'portrait'], [844, 390, 'landscape']]) {
      await b.page.setViewportSize({ width: w, height: h }); await sleep(700);
      const L = await lay(b), tk = await talkSeen(b, id.a, 4000);
      say(`${k} ${nm}: chip visible, covers nothing, pulses`, L.bad.length === 0 && /Jia Kai/.test(L.chip || '') && !!tk, JSON.stringify(L));
      if (k === games[1] || (k === games[0] && nm === 'portrait')) await b.shot(`hear_${k}_${nm}`);
    }
    await b.page.setViewportSize({ width: 390, height: 760 }); await sleep(500);
    // 开关麦：游戏画面不重画（上面那排的 HTML 不变）、那排一样高
    const h1 = await topH(b), cv = k !== 'ndg'; await b.ev(() => { document.querySelector('#app > *').__keep = 1; }); // ndg 自己会重画（电脑在动），只看画布游戏
    await a.click('#micBtn', 300); await until(async () => !(await chip(b)), 9000);
    const off = { chip: await chip(b), mark: await mark(b, id.a), h: await topH(b), kept: await b.ev(() => document.querySelector('#app > *').__keep === 1) };
    say(`${k}: A off → chip gone, same bar height${cv ? ', game not redrawn' : ''}`, !off.chip && off.h === h1 && (off.kept || !cv), JSON.stringify(off));
    await micOn(a);
    { const heard = !!(await hearing(b, 9000)), bar = await tapBar(b), cp = await chip(b), kept = await b.ev(() => document.querySelector('#app > *').__keep === 1); say(`${k}: A on again → heard in game, no prompt`, heard && !bar && /Jia Kai/.test(cp) && (!cv || kept), JSON.stringify({ heard, bar: !!bar, cp, kept })); }
    if (k === 'zap') say('zap (camera game): speaker mic still live', (await X(a, 'mic.stream.getAudioTracks()[0].readyState')) === 'live');
    await a.ev(() => window.__party.lobby.toLobby()); await until(async () => (await b.st()).phase === 'lobby', 5000); await sleep(400);
  }
  say('tested in 3+ games', games.length >= 3, games.join());
  // 9. A 关麦 → 全部停；再开 → 才再提示一次
  const n1 = await b.ev(() => window.__micNotes || 0);
  await a.click('#micBtn', 300);
  const stopped = await until(async () => !(await X(b, 'MV.tick')) && !(await X(c, 'MV.tick')) && !(await X(a, 'MV.tick')), 9000);
  say('A off: every phone stops all mic work', !!stopped && !(await chip(b)) && (await mark(b, id.a)) === '');
  const t0 = [await a.ev(() => window.__micTicks), await b.ev(() => window.__micTicks)]; await sleep(1200);
  say('A off: no ticks at all', (await a.ev(() => window.__micTicks)) === t0[0] && (await b.ev(() => window.__micTicks)) === t0[1]);
  await micOn(a);
  say('A on again: heard, one new notice', !!(await hearing(b, 9000)) && (await until(() => b.ev(n => (window.__micNotes || 0) === n + 1, n1), 4000)));
  const tr = [await a.ev(() => window.__micTracks || 0), await b.ev(() => window.__micTracks || 0), await c.ev(() => window.__micTracks || 0)];
  say('status messages stay rare', tr.every(n => n <= 30), JSON.stringify(tr));
  await a.click('#micBtn', 300);
  for (const x of [a, b, c]) await x.page.context().close();

  // ───── 第二段：直连（真的 PeerJS）─────
  const od = { ...o, peer: true };
  a = await client('Jia Kai', od); const code2 = (await a.st()).code; b = await client('小明', { ...od, room: code2 });
  id.a = await a.ev(() => window.__party.me.id); id.b = await b.ev(() => window.__party.me.id);
  const fast = await until(async () => (await a.has('.fastdot')) && (await b.has('.fastdot')), 20000, 500);
  if (!fast) console.log('SKIP direct part: 连不到 PeerJS 服务器');
  else {
    const playing = (x, i) => x.ev(i => { const e = document.querySelector(`audio[data-mic="${i}"]`); return !!e && !e.paused && !!e.srcObject; }, i);
    await micOn(a);
    say('direct: B hears with no extra step', !!(await until(() => playing(b, id.a), 12000)) && !(await tapBar(b)));
    say('direct: A link ok, relay off', !!(await until(async () => (await X(a, `mic.st['${id.b}']`)) === 'ok' && !(await X(a, 'MR.proc')), 8000)));
    say('direct: talking pulse from the direct stream', !!(await talkSeen(b, id.a, 6000)) && /Jia Kai/.test(await chip(b)));
    await b.click('#micChip', 300); say('direct: sheet says direct', /直连/.test(await b.ev(() => document.getElementById('micSh').innerText))); await b.click('#micSh [data-mx]', 200);
    say('direct: A sees 1 listener', /1 人听到/.test(await until(async () => /1 人听到/.test(await chip(a)) && chip(a), 6000) || ''), await chip(a));
    // 直连断断续续 → 马上改经服务器；通了换回来；都不再提示
    const flap = (x, st, sel) => x.ev(([st, sel]) => { const P = window.__party, m = P.x('mic'), c = Object.values(sel === 'out' ? m.out : m.inc)[0], pc = c.peerConnection; if (st) Object.defineProperty(pc, 'iceConnectionState', { get: () => st, configurable: true }); else delete pc.iceConnectionState; pc.dispatchEvent(new Event('iceconnectionstatechange')); }, [st, sel]);
    const nn = await b.ev(() => window.__micNotes || 0);
    await flap(a, 'disconnected', 'out'); await flap(b, 'disconnected', 'in'); await speak(a, true);
    say('direct link flaps: speaker switches to relay at once', !!(await until(async () => !!(await X(a, 'MR.proc')), 4000)));
    say('direct link flaps: listener plays the relay copy', !!(await hearing(b, 8000)));
    await flap(a, '', 'out'); await flap(b, '', 'in');
    say('link back: relay stops, direct plays, no new notice', !!(await until(async () => !(await X(a, 'MR.proc')), 5000)) && (await playing(b, id.a)) && (await b.ev(() => window.__micNotes || 0)) === nn);
    // B 重开网页（没碰画面）：直连的声音被挡 → 提示；点一下 → 放
    await reopen(b, code2, true);
    const bar2 = await until(() => tapBar(b), 15000, 300);
    say('direct, reload no touch: prompt', /Jia Kai/.test(bar2 || ''), bar2);
    say('direct, reload no touch: A is told', !!(await until(async () => (await X(a, 'micHear().no.length')) && (await X(a, 'micHear().no[0][1]')) === '要点一下画面', 7000)));
    await b.page.touchscreen.tap(4, 300);
    say('direct, tap anywhere: sound on, prompt gone', !!(await until(async () => !(await tapBar(b)) && ((await playing(b, id.a)) || (await relIn(b)) > 0), 12000)));
    // 手机的 <audio> 不肯自己放（iPhone 没按过的那种）：点过画面的人走备用路线，不用再按
    say('reopened page gets the direct link back (old page still held the id)', !!(await until(() => playing(b, id.a), 25000, 400)), await X(b, 'p2p.ok + " " + p2p.err'));
    await b.ev(() => { HTMLMediaElement.prototype.play = function () { return Promise.reject(new DOMException('blocked', 'NotAllowedError')); }; const ad = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'autoplay'); Object.defineProperty(HTMLMediaElement.prototype, 'autoplay', { configurable: true, get() { return false; }, set() { ad.set.call(this, false); } }); document.querySelectorAll('audio').forEach(e => ad.set.call(e, false)); window.__party.x('MR').pool.length = 0; });
    await a.click('#micBtn', 400); await until(async () => !(await b.has('audio[data-mic]')), 6000); await micOn(a);
    const wa = await until(() => b.ev(i => !!window.__party.x('MV').wa[i], id.a), 15000);
    say('<audio> refuses to play: backup route, no prompt', !!wa && !(await tapBar(b)));
    const lvl = await b.ev(async i => { const P = window.__party, c = P.x('MR').ctx, an = c.createAnalyser(); P.x('MV').gain[i].connect(an); const buf = new Uint8Array(256); let m = 0; for (let k = 0; k < 40; k++) { await new Promise(r => setTimeout(r, 100)); an.getByteTimeDomainData(buf); for (const v of buf) m = Math.max(m, Math.abs(v - 128)); if (m > 3) break; } return m; }, id.a);
    say('backup route really carries sound', lvl > 1, lvl);
    // 晚进来的人
    c = await client('阿强', { ...od, room: code2 });
    say('direct: late joiner hears with no extra step', !!(await until(async () => (await c.ev(() => { const e = document.querySelector('audio[data-mic]'); return !!e && !e.paused; })) || (await relIn(c)) > 1, 15000)) && !(await tapBar(c)));
    say('direct: late joiner notice once', (await c.ev(() => window.__micNotes || 0)) === 1);
    await a.shot('hear_direct_speaker');
  }
  console.log(fails.length ? 'FAILED ' + fails.length + ': ' + fails.join(' | ') : 'ALL OK');
  console.log('ERRORS', JSON.stringify(await done([a, b])));
})();
