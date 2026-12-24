// 🎤 「5 次只有 2 次能用」（2026-12-24）：手机给麦会出的几种毛病，每一种都要自己好，不用他再按。不上网（声音经服务器那条路）。
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms = 7000, step = 150) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const relIn = c => c.ev(() => window.__micRelayIn || 0);
const hears = async (c, a, ms = 9000) => { const n = await relIn(c); return !!(await until(async () => { await a.ev(() => { window.__party.x('MR').hang = 1e9; }); return (await relIn(c)) > n + 2; }, ms)); };
const on = c => c.ev(() => { const m = window.__party.x('mic'), t = m.stream && m.stream.getAudioTracks()[0]; return m.on && !!t && t.readyState === 'live' && !t.__dead; });
const live = c => c.ev(() => window.__all.filter(t => t.readyState === 'live').length); // 手机上一共还占着几个麦
(async () => {
  await boot({ lat: 30, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const q = { perm: ['microphone'] }, a = await client('Jia Kai', q), b = await client('小明', { ...q, room: (await a.st()).code }); await sleep(800); await b.page.mouse.click(180, 300);
  await a.ev(() => { const md = navigator.mediaDevices, g = md.getUserMedia.bind(md); window.__all = []; window.__plan = []; window.__asks = 0; // __plan：接下来几次跟手机要麦会怎样
    md.getUserMedia = async o => { window.__asks++; const p = window.__plan.shift(); if (p && p.err) throw new DOMException('fake', p.err); if (p && p.ms) await new Promise(r => setTimeout(r, p.ms)); const s = await g(o); window.__all.push(...s.getAudioTracks()); return s; }; });
  const off = async () => { if (await a.ev(() => window.__party.x('mic').on || window.__party.x('mic').busy)) await a.ev(() => { window.__party.x('micOff')(); window.__party.x('micChanged')(); }); await a.ev(() => { window.__plan = []; const c = document.getElementById('micCard'); if (c) c.remove(); }); await sleep(300); };
  const plan = p => a.ev(p => { window.__plan = p; }, p);
  // 1 麦还被占着：前两次拿不到
  await plan([{ err: 'NotReadableError' }, { err: 'AbortError' }]); await a.click('#micBtn', 200); say('1 mic busy twice: opens by itself', !!(await until(() => on(a), 6000)) && await hears(b, a)); await off();
  // 2 慢慢才按「允许」（13.5 秒）
  await plan([{ ms: 13500 }]); await a.click('#micBtn', 200); await sleep(12600); const card = await a.ev(() => (document.getElementById('micCard') || {}).textContent || ''); say('2 slow permission: hint after 12 s', /12 秒/.test(card)); say('2 slow permission: opens when allowed, hint gone', !!(await until(() => on(a), 5000)) && !(await a.has('#micCard')) && await hears(b, a)); await off();
  // 3 等的时候又按：刚开好不可以被按关
  await plan([{ ms: 1500 }]); await a.click('#micBtn', 1100); await until(() => a.ev(() => window.__party.x('mic').on), 4000, 20); await a.page.click('#micBtn'); await sleep(400); say('3 impatient second tap does not switch it off', await on(a));
  await sleep(900); await a.click('#micBtn', 400); say('3 a real tap still switches it off, nothing left recording', !(await a.ev(() => window.__party.x('mic').on)) && (await live(a)) === 0, 'live ' + await live(a)); await off();
  // 4 手机把麦停掉（切 App、来电话）
  await a.click('#micBtn', 300); await until(() => on(a)); await sleep(500); await a.ev(() => { const t = window.__party.x('mic').stream.getAudioTracks()[0]; t.stop(); t.onended && t.onended(); }); say('4 phone ended the mic: back by itself', !!(await until(() => on(a), 6000)) && await hears(b, a)); await off();
  // 5 手机停住麦不放回来（muted）
  await a.click('#micBtn', 300); await until(() => on(a)); await sleep(500); await a.ev(() => { const t = window.__party.x('mic').stream.getAudioTracks()[0]; t.enabled = false; t.__dead = 1; t.onmute && t.onmute(); }); say('5 phone holds the mic: back by itself', !!(await until(() => on(a), 9000)) && await hears(b, a)); await off();
  // 6 关了马上再开，第一次说声音模式不对
  await a.click('#micBtn', 300); await until(() => on(a)); await sleep(500); await a.click('#micBtn', 60); await plan([{ err: 'InvalidStateError' }, { err: 'NotReadableError' }]); await a.click('#micBtn', 200); say('6 off and on again quickly', !!(await until(() => on(a), 6000)) && await hears(b, a)); await off();
  // 7 他说不给：不要一直问
  const n0 = await a.ev(() => window.__asks); await plan([{ err: 'NotAllowedError' }, { err: 'NotAllowedError' }]); await a.click('#micBtn', 1500); say('7 denied: asks once, explains', (await a.ev(() => window.__asks)) === n0 + 1 && /允许/.test(await a.ev(() => (document.getElementById('micCard') || {}).textContent || ''))); await a.shot('mic_denied'); await off();
  // 9 关了之后什么都不占
  say('9 all off: no mic left open', (await live(a)) === 0, 'live ' + await live(a));
  console.log('BAD', bad, 'ERRORS', JSON.stringify(await done([a, b])));
})().catch(e => { console.error('ERR', e); process.exit(1); });
