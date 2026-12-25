// 🎤 「写开麦、写听到，可是听不到」（2026-12-23，iPhone）：对方手机亲口说听到才算；直连是假的 → 自动经服务器；声音通道坏掉 → 自己换新的；麦是死的 → 自己重拿。
// 全程当成 iPhone（__jkIOS）。第一段不上网；第二段真的 PeerJS 直连，连不到就 SKIP。
const { boot, client, sleep, done } = require('./lib');
const ARGS = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms = 7000, step = 200) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const X = (c, n) => c.ev(n => { try { return window.__party.x(n); } catch (e) { return 'ERR ' + e.message; } }, n);
const chip = c => c.ev(() => { const e = document.getElementById('micChip'); return e && !e.hidden ? e.textContent : ''; });
const talk = c => c.ev(() => { window.__party.x('MR').hang = 1e9; });
const relIn = c => c.ev(() => window.__micRelayIn || 0);
const hears = async (c, ms = 7000) => { const n = await relIn(c); return !!(await until(async () => (await relIn(c)) > n + 2, ms)); };
(async () => {
  await boot({ lat: 30, args: ARGS });
  const net = process.argv[2] !== 'local', o = { perm: ['microphone'], ...(net ? { peer: true } : {}) };
  if (process.argv[2] !== 'net') {
    const q = { perm: ['microphone'] }, a = await client('Jia Kai', q), b = await client('小明', { ...q, room: (await a.st()).code });
    for (const c of [a, b]) await c.ev(() => { window.__jkIOS = 1; }); await sleep(1200);
    const ib = await b.ev(() => window.__party.me.id), ia = await a.ev(() => window.__party.me.id);
    // 1. 直连「说」接通了，其实没有声音（就是他遇到的）：声音要照样经服务器到
    await a.click('#micBtn', 300); await until(() => X(a, 'mic.on')); await talk(a);
    await a.ev(id => { window.__party.x('mic').st[id] = 'ok'; }, ib);
    say('link claims ok but carries nothing: B still gets the sound', await hears(b));
    say('A says heard only after B confirmed (via server)', !!(await until(async () => /1 人听到/.test(await chip(a)))) && (await a.ev(id => window.__party.x('MV').hr[id].c, ib)) === 2, await chip(a));
    // 1b. 一开麦马上听到（他：过五六分钟才听到）：直连连不上、名单还漏了 B，也要 2 秒内
    const quick = async (drop) => { await a.click('#micBtn', 900); const n = await relIn(b); if (drop) await a.ev(() => { window.__party.x('online').clear(); window.__party.x('MV').hr = {}; });
      await a.page.click('#micBtn'); await a.ev(() => { window.__party.x('MR').hang = 1e9; }); const t0 = Date.now(); const ok = await until(async () => (await relIn(b)) > n, 9000, 40); return ok ? Date.now() - t0 : 99999; };
    const t1 = await quick(false), t2 = await quick(true);
    say('mic on -> first sound within 2 s', t1 < 2000, t1 + 'ms'); say('B missing from the online list: still within 2 s', t2 < 2000, t2 + 'ms');
    await a.ev(id => { window.__party.x('online').add(id); }, ib);
    // 2. B 不回报 → A 不可以说「听到」
    await b.ev(() => { const P = window.__party; P.x('chan').__s = P.x('chan').send; P.x('chan').send = function (m) { if (m.event === 'h') return; return this.__s(m); }; });
    say('no confirmation for a while: A stops claiming heard', !!(await until(async () => /0\/1/.test(await chip(a)), 17000)), await chip(a));
    await b.ev(() => { const c = window.__party.x('chan'); c.send = c.__s; });
    say('confirmation back: heard again', !!(await until(async () => /1 人听到/.test(await chip(a)), 7000)), await chip(a));
    // 3. B 的声音通道坏掉（被系统停住叫不醒）：A 看到「要点一下」，B 点了就换新的、又听到
    await b.ev(() => { const c = window.__party.x('MR').ctx; c.resume = () => new Promise(() => {}); c.suspend(); window.__old = c; });
    say('B sound blocked: B gets the tap bar, A is told', !!(await until(() => b.has('#micTap'))) && !!(await until(async () => /0\/1/.test(await chip(a)))), await chip(a));
    await b.page.mouse.click(4, 500); await sleep(1500); await b.page.mouse.click(4, 500); await sleep(700);
    say('one or two taps rebuild the audio path', await b.ev(() => window.__party.x('MR').ctx !== window.__old && window.__party.x('micCtxOk')()) && await hears(b));
    // 4. 两个人都开麦、来回开关三次：两边都一直听得到
    await b.click('#micBtn', 400); await until(() => X(b, 'mic.on')); await talk(b);
    say('both on: both hear', await hears(a) && await hears(b));
    for (let i = 0; i < 3; i++) { await b.click('#micBtn', 500); await b.click('#micBtn', 500); await until(() => X(b, 'mic.on')); } await talk(b); await talk(a);
    say('B toggled 3 times: both still hear', await hears(a) && await hears(b));
    // 5. 「听不到？」按钮：换路线之后照样听到
    await b.click('#micChip', 300); await b.click('[data-mf]', 400); say('fix button: still hears', await hears(b)); await b.ev(() => window.__party.x('micSheetX')());
    // 6. 麦是死的（全是 0）：自己重拿一次
    await a.click('#micBtn', 500);
    await a.ev(() => { const md = navigator.mediaDevices, g = md.getUserMedia.bind(md); let n = 0; md.getUserMedia = async x => { if (n++) return g(x); const c = new AudioContext(), d = c.createMediaStreamDestination(), k = c.createConstantSource(); k.offset.value = 0; k.connect(d); k.start(); return d.stream; }; });
    await a.click('#micBtn', 400);
    say('dead mic is re-acquired by itself, once', !!(await until(() => a.ev(() => window.__micRefresh === 1 && window.__party.x('MV').seen0 === 1), 12000)), JSON.stringify(await a.ev(() => [window.__micRefresh, window.__party.x('MV').seen0])));
    await talk(a); say('B hears after the refresh', await hears(b));
    await a.click('#micBtn', 300); await b.click('#micBtn', 300); await sleep(1500);
    say('all off: nothing keeps running', !!(await until(() => a.ev(() => !window.__party.x('MV').tick && !window.__party.x('MR').proc), 9000)));
    await a.page.close(); await b.page.close();
  }
  if (net) {
    const a = await client('Jia Kai', o), b = await client('小明', { ...o, room: (await a.st()).code });
    for (const c of [a, b]) await c.ev(() => { window.__jkIOS = 1; });
    const ib = await b.ev(() => window.__party.me.id), ia = await a.ev(() => window.__party.me.id);
    if (!(await until(() => a.has('.fastdot'), 15000))) console.log('SKIP direct part (no PeerJS)');
    else {
      await b.page.mouse.click(4, 500); await a.click('#micBtn', 400);
      const code = () => a.ev(id => (window.__party.x('MV').hr[id] || {}).c, ib);
      say('direct: B confirms real packets', !!(await until(async () => (await code()) === 1, 12000)), await code());
      await sleep(1200); say('confirmed direct: server route switches off', !!(await until(() => a.ev(() => !window.__party.x('MR').proc), 4000)));
      // 直连的包断了（线还说通着）→ 换服务器
      await b.ev(id => { const c = window.__party.x('mic').inc[id], pc = c.peerConnection; pc.getStats = async () => new Map(); c._rcv = { getSynchronizationSources: () => [{ timestamp: 1, audioLevel: 0 }] }; }, ia); await talk(a);
      const h = await until(async () => { await talk(a); return (await code()) === 2; }, 12000);
      say('packets stop: moves to the server by itself', !!h && await hears(b), await code());
    }
  }
  const e = await done(); say('no page errors', !e.length, e.slice(0, 3).join(' | ')); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
