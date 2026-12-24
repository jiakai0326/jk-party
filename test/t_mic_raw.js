// 🎤 声音「省着送」的写法真的有谈成；打两次都不通（有些手机可能不收这种写法）→ 第三次改用原本的样子打，照样听得到。要上网连 PeerJS；连不到就 SKIP。
const { boot, client, sleep, done } = require('./lib');
const fails = [], say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) fails.push(t); };
const until = async (f, ms, step = 200) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
(async () => {
  await boot({ lat: 30, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const o = { perm: ['microphone', 'camera'], peer: true }, a = await client('Jia Kai', o), b = await client('小明', { ...o, room: (await a.st()).code });
  const ib = await b.ev(() => window.__party.me.id), ia = await a.ev(() => window.__party.me.id);
  if (!(await until(async () => (await a.has('.fastdot')) && (await b.has('.fastdot')), 25000, 500))) console.log('SKIP 连不到 PeerJS 服务器');
  else {
    const sdp = () => a.ev(id => { const c = window.__party.x('mic').out[id], pc = c && c.peerConnection, m = d => ((d && d.sdp || '').match(/a=fmtp:\d+ [^\r\n]*minptime[^\r\n]*/) || [''])[0]; return pc ? { local: m(pc.localDescription), remote: m(pc.remoteDescription), raw: (c.metadata || {}).raw || 0 } : null; }, ib);
    const live = () => b.ev(id => window.__party.x('micDirectLive')(id), ia);
    await a.click('#micBtn', 300);
    say('normal call: heard directly', !!(await until(live, 15000)));
    const s1 = await sdp(); say('normal call: both sides ask for mono, 20 kbps, silence not sent', !!s1 && !s1.raw && [s1.local, s1.remote].every(x => /usedtx=1/.test(x) && /maxaveragebitrate=20000/.test(x) && /stereo=0/.test(x)), JSON.stringify(s1));
    // 假装这条线两次都没接通
    await a.ev(id => { const m = window.__party.x('mic'), c = m.out[id]; delete m.out[id]; delete m.st[id]; m.tries[id] = 2; c.close(); }, ib);
    await until(async () => !(await live()), 5000); await a.ev(() => window.__party.x('micSync')());
    say('after two failed calls: heard directly again', !!(await until(live, 15000)));
    const s2 = await sdp(); say('third call uses the plain settings on both sides', !!s2 && s2.raw === 1 && [s2.local, s2.remote].every(x => x && !/usedtx/.test(x)), JSON.stringify(s2));
    say('counter back to 0 once connected', (await a.ev(id => window.__party.x('mic').tries[id], ib)) === 0);
  }
  console.log(fails.length ? 'FAILED ' + fails.length : 'ALL OK'); console.log('ERRORS', JSON.stringify(await done([])));
})();
