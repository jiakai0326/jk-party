// 🎤 一台 Safari（WebKit）、一台 Chrome，同一间房都开麦：两个方向各自走直连还是经服务器、为什么。node test/t_mic_safari.js [秒数]
// 只有 Mac 的 WebKit 有 WebRTC（Linux 的没有），所以在 GitHub 的 macos 机器跑，不在 release.txt。假麦：讲 4 秒、静 4 秒。介绍人是真的 PeerJS（要上网）。
// 代表不了：真 iPhone 的收音、省电、手机网络。
const start = require('./srv'), path = require('path'), { chromium, webkit } = require('playwright'), sleep = ms => new Promise(r => setTimeout(r, ms)), SEC = +process.argv[2] || 60; let bad = 0; const errs = [], out = [];
const log = s => { out.push(s); console.log(s); }, say = (t, ok, x = '') => { if (!ok) bad++; log((ok ? 'ok   ' : 'FAIL ') + t + (ok ? '' : ' ' + x)); };
function INIT({ hz, ios }) { window.__jkTest = 1; if (ios) window.__jkIOS = 1; let c = null; const C = window.AudioContext || window.webkitAudioContext, wake = () => { if (!c) c = new C(); if (c.state !== 'running') c.resume().catch(() => {}); }; for (const e of ['touchend', 'click', 'pointerdown']) document.addEventListener(e, wake, true);
  const gum = async () => { wake(); await new Promise(r => setTimeout(r, 150)); const d = c.createMediaStreamDestination(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = 0.15; o.connect(g); g.connect(d); o.start(); let on = 1; if (!window.__always) setInterval(() => { on = on ? 0 : 1; g.gain.value = on ? 0.15 : 0; }, 4000); return d.stream; };
  if (!navigator.mediaDevices) Object.defineProperty(navigator, 'mediaDevices', { value: {} }); navigator.mediaDevices.getUserMedia = gum; }
(async () => {
  const srv = await start({ lat: 40, html: process.env.HTML || path.join(__dirname, '..', 'party.html') }), base = 'http://localhost:' + srv.port + '/', peerJs = await (await fetch('https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js')).text();
  const B = { Safari: await webkit.launch(), Chrome: await chromium.launch({ args: ['--autoplay-policy=document-user-activation-required', '--disable-features=WebRtcHideLocalIpsWithMdns'] }) };
  const phone = async (k, hz, room) => { const x = await B[k].newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, deviceScaleFactor: 1 }), page = await x.newPage();
    await page.route('**/unpkg.com/**', r => { const u = r.request().url(); return u.includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : u.includes('peerjs') ? r.fulfill({ body: peerJs, contentType: 'text/javascript' }) : r.abort(); }); for (const u of ['**/fonts.g*/**', '**/cdn.jsdelivr.net/**', '**/storage.googleapis.com/**']) await page.route(u, r => r.abort());
    page.on('pageerror', e => errs.push(k + ': ' + e.message)); await page.addInitScript(INIT, { hz, ios: k === 'Safari' }); await page.goto(base + (room ? '?room=' + room : '')); await page.waitForSelector('#hall, #join'); await page.fill('#nm', k === 'Safari' ? '小美' : '阿明'); await page.tap(room ? '#join' : '#host'); await page.waitForSelector('.lobby'); await sleep(500); await page.touchscreen.tap(4, 500);
    return { k, page, X: s => page.evaluate(s => { try { return window.__party.x(s); } catch (e) { return 'ERR ' + e.message; } }, s), id: await page.evaluate(() => window.__party.me.id) }; };
  for (const first of ['Safari', 'Chrome']) {
    const a = await phone(first, 500), code = await a.page.evaluate(() => window.__party.state().code), b = await phone(first === 'Safari' ? 'Chrome' : 'Safari', 700, code), P = [a, b]; const s = first === 'Safari' ? a : b;
    log(`== 房主 ${first} · Safari 有 WebRTC：${await s.page.evaluate(() => !!window.RTCPeerConnection)} · ${await s.page.evaluate(() => navigator.userAgent.slice(-40))}`);
    for (let i = 0; i < 25 && !(await a.X('p2pAll()') === true && await b.X('p2pAll()') === true); i++) await sleep(1000); log('资料线直连 ' + (await a.X('p2pAll()')) + ' ' + (await b.X('p2pAll()')) + ' peer ' + (await a.X('p2p.ok+" "+p2p.err')) + ' / ' + (await b.X('p2p.ok+" "+p2p.err')));
    for (const c of P) { await c.page.tap('#micBtn'); await sleep(1500); }
    const sum = { [a.k]: { n: 0, dir: 0 }, [b.k]: { n: 0, dir: 0 } }, L = [];
    for (let i = 0; i < SEC; i++) { await sleep(1000); const row = [];
      for (const c of P) { const o = c === a ? b : a, q = JSON.parse(await c.X(`(()=>{const id=${JSON.stringify(o.id)},h=MV.hr[id]||{},x=MV.rx[id]||{},inc=mic.inc[id],a=mic.els[id];return JSON.stringify({st:mic.st[id],tr:mic.tries[id],code:h.c,rel:!!MR.proc,age:x.at?x.pollAt-x.at:-1,pk:x.pk,ice:inc&&inc.peerConnection&&inc.peerConnection.iceConnectionState,pz:a&&a.paused,ct:x.ct>=0?+(+x.ct).toFixed(1):-1,kk:x.kicks,f:MV.force[id]||0,wa:!!MV.wa[id],nosync:inc&&inc._noSync||0})})()`)); row.push(c.k + ' ' + JSON.stringify(q)); sum[c.k].n++; if (q.code === 1) sum[c.k].dir++; }
      if (i % 5 === 4 || i < 3) L.push(i + 's ' + row.join(' | ')); }
    L.forEach(log); for (const c of P) say(`${first} 开房：${c.k} 的声音，对方大半时间从直连听到`, sum[c.k].dir > sum[c.k].n * 0.7, JSON.stringify(sum[c.k]));
    for (const c of P) { log(c.k + ' 开过的声音线 SDP：' + (await c.X(`JSON.stringify(Object.values(mic.out).map(c=>{const p=c.peerConnection,f=s=>(/a=fmtp:111[^\\r\\n]*/.exec((s||{}).sdp||'')||[''])[0];return [f(p.localDescription),f(p.remoteDescription),p.iceConnectionState]}))`))); await c.page.close(); }
  }
  log('BAD ' + bad); log('ERRORS ' + JSON.stringify(errs.slice(0, 5)));
  if (process.env.GITHUB_ACTIONS) console.log('::notice title=MICSAFARI::' + out.join('\n').replace(/%/g, '%25').replace(/\r?\n/g, '%0A').slice(0, 60000)); for (const k in B) await B[k].close(); process.exit(0);
})().catch(e => { console.log('::error title=MICSAFARI::' + (out.join('%0A') + '%0Acrash ' + e.message).slice(0, 5000).replace(/\n/g, '%0A')); process.exit(1); });
