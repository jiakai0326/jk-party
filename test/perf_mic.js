// 🎤 开麦 / 连线的成本：量数字用（不是测试，不会 FAIL）。
// 用法：CONFIGS="4,hook,off;4,hook,all" PEER=1 THR=4 SECS=8 TALK=1 OUT=x.jsonl node test/perf_mic.js
//   每一组 = 人数,游戏(lobby|hook|rush|kart),麦(off|all|one；one = 只有房主开)
//   PEER 1 = 真的 PeerJS 直连（要上网）/ 0 = 全部经服务器 · THR 被量的那台 CPU 慢几倍 · TALK 1 = 假装一直在讲话 · QUIET 1 = 开着麦可是完全没声音（假麦克风会一直嘟嘟叫，TALK=0 不等于安静）
//   D3=0 = 游戏用 2D 画（这台电脑没有显卡，3D 只有 4 帧，主线程全被画图占满，看不出麦的成本；2D 才量得出来）
// 量的是第 2 个进房间的人（不是房主）。每组印一行 PERF {…}：
//   fps / taskMs（主线程每秒忙几毫秒，已经乘了 THR）/ procMs（这一页整个进程每秒用多少 CPU 毫秒，没乘，含声音编码那些线程 = 烫不烫）
//   micMs（mic.js 的函数在主线程每秒几毫秒）/ pcs（几条 WebRTC 线）/ kbps / msgPerS（这个人每秒送几条：p2p = 直连，srv:x = 经服务器）
const { boot, client, sleep, done } = require('./lib'), fs = require('fs'), path = require('path');
const E = process.env, PEER = E.PEER !== '0', THR = +(E.THR || 4), SECS = +(E.SECS || 8), TALK = E.TALK === '1', QUIET = E.QUIET === '1', D3 = E.D3 !== '0';
const CONFIGS = (E.CONFIGS || [E.N || 4, E.GAME || 'lobby', E.MIC || 'off'].join()).split(';').map(x => x.split(','));
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
const names = ['Jia Kai', '小明', '阿强', '美玲', '阿杰', '小花', '大雄', '静香'];
function ranges() { // party.html 里每个 src 文件占哪几行（profile 用行号分是谁的）
  const html = fs.readFileSync(path.join(__dirname, '..', 'party.html'), 'utf8').split('\n').map(l => l.replace(/\r$/, '')), out = [];
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'src')).filter(f => f.endsWith('.js'))) {
    const first = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').split('\n').map(l => l.replace(/\r$/, '')).find(l => l.trim().length > 12); if (!first) continue;
    const i = html.indexOf(first); if (i >= 0) out.push({ f, from: i });
  }
  out.sort((a, b) => a.from - b.from); const main = html.findIndex(l => l.startsWith('  // ═══ MAIN ═══'));
  out.forEach((r, i) => { r.to = (out[i + 1] ? out[i + 1].from : html.length) - 1; if (main > r.from && main <= r.to) r.to = main - 1; });
  if (main > 0) out.push({ f: 'app.js', from: main, to: html.length });
  if (!out.some(r => r.f === 'mic.js')) console.log('WARN: mic.js not found in party.html');
  return out;
}
const fileOf = (R, line) => { let best = 'other'; for (const r of R) if (line >= r.from && line <= r.to) best = r.f; return best; };
function analyse(prof, R) {
  const byId = new Map(prof.nodes.map(n => [n.id, n])), self = new Map(), par = new Map();
  for (const n of prof.nodes) for (const c of n.children || []) par.set(c, n.id);
  for (let i = 0; i < prof.samples.length; i++) self.set(prof.samples[i], (self.get(prof.samples[i]) || 0) + (prof.timeDeltas[i] || 0));
  const total = (prof.endTime - prof.startTime) / 1000, own = n => /localhost/.test(n.callFrame.url || '') ? fileOf(R, n.callFrame.lineNumber) : '';
  let idle = 0, mic = 0, gc = 0; const byFile = {}, byFn = {}, micFn = {};
  for (const n of prof.nodes) {
    const t = (self.get(n.id) || 0) / 1000, nm = n.callFrame.functionName; if (!t) continue;
    if (nm === '(idle)') { idle += t; continue; } if (nm === '(garbage collector)') gc += t;
    let p = n.id, top = null; while (p != null) { const q = byId.get(p); if (own(q) === 'mic.js') top = q; p = par.get(p); } // 最上面那个 mic.js 的函数：它下面的时间都算它的
    if (top) { mic += t; const k = top.callFrame.functionName || '(anon)'; micFn[k] = (micFn[k] || 0) + t; }
    const f = own(n) || (/^http/.test(n.callFrame.url || '') ? n.callFrame.url.split('/').pop().slice(0, 24) : '(' + (nm || 'native').replace(/[()]/g, '') + ')');
    byFile[f] = (byFile[f] || 0) + t; const k = (nm || '(anon)') + '@' + f; byFn[k] = (byFn[k] || 0) + t;
  }
  const top = (o, n = 10) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, +(v / total * 1000).toFixed(1)]);
  return { busyMs: +((total - idle) / total * 1000).toFixed(1), micMs: +(mic / total * 1000).toFixed(2), gcMs: +(gc / total * 1000).toFixed(1), files: top(byFile), fns: top(byFn, 14), micFns: top(micFn, 12) };
}
function traceSum(buf) { // 主线程的时间花在哪一类（Paint / 样式 / 脚本 …）
  let ev; try { ev = JSON.parse(buf.toString()); ev = ev.traceEvents || ev; } catch { return null; }
  let pid = 0, tid = 0; for (const e of ev) if (e.name === 'TimeStamp' && e.args && e.args.data && e.args.data.message === 'JKPROBE') { pid = e.pid; tid = e.tid; }
  if (!pid) return null; const sum = {}, cnt = {}; let t0 = Infinity, t1 = 0;
  for (const e of ev) { if (e.pid !== pid || e.tid !== tid || e.ph !== 'X') continue; t0 = Math.min(t0, e.ts); t1 = Math.max(t1, e.ts + (e.dur || 0)); sum[e.name] = (sum[e.name] || 0) + (e.dur || 0); cnt[e.name] = (cnt[e.name] || 0) + 1; }
  const s = (t1 - t0) / 1e6; return Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => [k, +(v / 1000 / s).toFixed(1), +(cnt[k] / s).toFixed(1)]);
}
async function one(cfg) {
  const N = +cfg[0], GAME = cfg[1], MIC = cfg[2];
  const o = { perm: ['camera', 'microphone'], peer: PEER }, cs = [], X = (c, f, a) => c.ev(f, a);
  cs.push(await client(names[0], o)); const code = (await cs[0].st()).code;
  for (let i = 1; i < N; i++) cs.push(await client(names[i], { ...o, room: code }));
  const probe = cs[Math.min(1, N - 1)]; let direct = null;
  if (PEER) { direct = false; for (let i = 0; i < 80 && !direct; i++) { await sleep(500); direct = (await Promise.all(cs.map(c => X(c, () => window.__party.x('p2pAll()'))))).every(Boolean); } }
  else await sleep(1500);
  for (const c of cs) await c.page.mouse.click(4, 500); // 每台都点一下画面（开声音）
  let game = null;
  if (GAME !== 'lobby') {
    if (!D3) for (const c of cs) await X(c, () => { window.__obNo3d = window.__katNo3d = 1; });
    await X(cs[0], g => window.__party.lobby.pickGame(g), GAME); await sleep(500); await X(cs[0], () => window.__party.lobby.start()); await sleep(1500);
    for (let k = 0; k < 3; k++) for (const c of cs) { // 准备好 / 选英雄
      await X(c, () => { const r = document.getElementById('rdyOk'); if (r && r.offsetParent) r.click(); const h = document.querySelector('[data-gouhero]'); if (h && h.offsetParent) { h.click(); try { window.__party.x('gouReady')(); } catch {} } }); await sleep(120);
    }
    if (GAME === 'hook') for (const c of cs) await X(c, () => { // 真的在打：每个人一直走、出钩、打；血补满，不会一局就完
      const x = window.__party.x, O = x('GOU'); O.R_TIME = 9000; O.SLOW = 1e9; let k = Math.random() * 100; setInterval(() => { const g = x('gou'); if (!g || !g.me) return; k += 0.1; g.me.hp = 100; g.joy = { x: Math.cos(k), y: Math.sin(k * 0.8) }; if (g.aim) { if (Math.random() < 0.2) x('gouFire')(); } else if (g.me.hcd <= 0) x('gouAimStart')('test', null, 'h'); if (Math.random() < 0.05) g.hitQ = 1; }, 100); });
    await sleep(2500); if (!D3) for (const c of cs) await X(c, () => { try { window.__party.x('gou3Off')(); } catch {} }); await sleep(2000);
    game = await X(probe, () => { const s = window.__party.state(), q = n => { try { return window.__party.x(n); } catch { return null; } }, g3 = q('gou'), ob = q('ob'), kt = q('kat'); return { game: s.game, phase: s.phase, ph: s.g && s.g.ph, ids: s.g && s.g.ids && s.g.ids.length, d3: !!((g3 && g3.r3) || (ob && ob.r3) || (kt && kt.r3)) }; });
  }
  const micOn = MIC === 'all' ? cs : MIC === 'one' ? [cs[0]] : [];
  if (E.PT != null) for (const c of cs) await X(c, p => { window.__micPt = p; }, +E.PT);
  for (const c of micOn) { await X(c, () => document.getElementById('micBtn').click()); await sleep(350); }
  const talk = async () => { if (TALK) for (const c of micOn) await X(c, () => { window.__party.x('MR').hang = 1e9; }); };
  await talk(); let micReady = null; if (micOn.length) { const t0 = Date.now(); // 等到每个开麦的人跟每个人都直连接通（最多 90 秒），不然量到的是「还在接」
    while (PEER && Date.now() - t0 < 90000) { if ((await Promise.all(micOn.map(c => X(c, n => { const st = Object.values(window.__party.x('mic').st); return st.length >= n && st.every(v => v === 'ok') && !window.__party.x('MR').proc; }, N - 1)))).every(Boolean)) { micReady = Date.now() - t0; break; } await sleep(500); } }
  await sleep(micOn.length ? 5000 : 2000); await talk(); if (QUIET) { for (const c of micOn) await X(c, () => { window.__party.x('mic').stream.getAudioTracks()[0].enabled = false; window.__party.x('MR').hang = 0; }); await sleep(2500); }
  await X(probe, () => { // 被量的那台：数消息、数帧、数卡住的次数
    const P = window.__party, W = window.__perf = { out: {}, bytes: {}, frames: 0, long: 0, longMs: 0 };
    const cnt = (k, m) => { W.out[k] = (W.out[k] || 0) + 1; try { W.bytes[k] = (W.bytes[k] || 0) + JSON.stringify(m).length; } catch {} };
    const ch = P.x('chan'); if (ch && !ch.__w) { const s = ch.send.bind(ch); ch.send = m => { cnt('srv:' + m.event, m.payload); return s(m); }; const t = ch.track.bind(ch); ch.track = m => { cnt('srv:track', m); return t(m); }; ch.__w = 1; }
    const wrap = () => { const cc = P.x('p2p').conns; for (const id in cc) { const c = cc[id]; if (c && !c.__w) { const s = c.send.bind(c); c.send = m => { cnt('p2p', m); return s(m); }; c.__w = 1; } } }; wrap(); W.iv = setInterval(wrap, 500);
    const f = () => { W.frames++; W.raf = requestAnimationFrame(f); }; f();
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) { W.long++; W.longMs += e.duration; } }).observe({ entryTypes: ['longtask'] }); } catch {}
  });
  const cdp = await probe.page.context().newCDPSession(probe.page), browser = probe.page.context().browser();
  await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: THR }); await sleep(1500);
  const rtc = c => X(c, async () => { const P = window.__party, mic = P.x('mic'), MV = P.x('MV'), r = { out: 0, inc: 0, sent: 0, recv: 0, ps: 0, pr: 0, codec: '', pcs: 0, relay: !!P.x('MR').proc, hear: {} };
    r.pcs = Object.keys(P.x('p2p').conns).length + Object.keys(mic.out).length + Object.keys(mic.inc).length;
    for (const [k, set] of [['out', mic.out], ['inc', mic.inc]]) for (const id in set) { const pc = set[id].peerConnection; if (!pc) continue; r[k]++; const st = await pc.getStats(); st.forEach(v => {
      if (v.type === 'outbound-rtp' && k === 'out') { r.sent += v.bytesSent || 0; r.ps += v.packetsSent || 0; } if (v.type === 'inbound-rtp' && k === 'inc') { r.recv += v.bytesReceived || 0; r.pr += v.packetsReceived || 0; }
      if (v.type === 'codec' && !r.codec) r.codec = v.mimeType + ' ' + (v.sdpFmtpLine || ''); }); }
    for (const id in MV.hr) r.hear[MV.hr[id].c] = (r.hear[MV.hr[id].c] || 0) + 1; // 别人回报听到我的方式：1 直连 · 2 / 5 经服务器 · 3 还没 · 4 要点一下
    return r; });
  const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  let tracing = false; if (E.TRACE !== '0') { try { await browser.startTracing(probe.page, { categories: ['devtools.timeline'] }); tracing = true; } catch (e) { console.log('no trace', e.message); } }
  await X(probe, () => { const W = window.__perf; console.timeStamp('JKPROBE'); W.out = {}; W.bytes = {}; W.frames = 0; W.long = 0; W.longMs = 0; W.t0 = performance.now(); W.tk0 = window.__micTicks || 0; W.ri0 = window.__micRelayIn || 0; W.ro0 = window.__micRelayOut || 0; });
  const m0 = await met(), r0 = await rtc(probe); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  await sleep(SECS * 1000);
  const { profile } = await cdp.send('Profiler.stop'), m1 = await met();
  const w = await X(probe, () => { const W = window.__perf; cancelAnimationFrame(W.raf); clearInterval(W.iv); return { out: W.out, bytes: W.bytes, frames: W.frames, long: W.long, longMs: W.longMs, s: (performance.now() - W.t0) / 1000, ticks: (window.__micTicks || 0) - W.tk0, relayIn: (window.__micRelayIn || 0) - W.ri0, relayOut: (window.__micRelayOut || 0) - W.ro0, flag: window.__jkMic, flagN: window.__jkMicN }; });
  const tr = tracing ? traceSum(await browser.stopTracing()) : null;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const r1 = await rtc(probe), relaying = (await Promise.all(cs.map(c => X(c, () => !!window.__party.x('MR').proc)))).filter(Boolean).length;
  const dt = m1.Timestamp - m0.Timestamp, per = k => +(((m1[k] - m0[k]) / dt) * 1000).toFixed(1), A = analyse(profile, ranges());
  const res = { N, GAME, MIC, PEER, direct, micReady, THR, TALK, D3, game, fps: +(w.frames / w.s).toFixed(1), longPerS: +(w.long / w.s).toFixed(1), longMsPerS: Math.round(w.longMs / w.s), taskMs: per('TaskDuration'), scriptMs: per('ScriptDuration'), layoutMs: per('LayoutDuration'), styleMs: per('RecalcStyleDuration'), threadMs: per('ThreadTime'), procMs: per('ProcessTime'),
    busyMs: A.busyMs, micMs: A.micMs, gcMs: A.gcMs, micTicksPerS: +(w.ticks / w.s).toFixed(1), pcs: r1.pcs, rtcObjs: m1.RTCPeerConnections, micOut: r1.out, micInc: r1.inc, kbpsOutEach: r1.out ? +(((r1.sent - r0.sent) * 8 / 1000 / w.s) / r1.out).toFixed(1) : 0, kbpsInEach: r1.inc ? +(((r1.recv - r0.recv) * 8 / 1000 / w.s) / r1.inc).toFixed(1) : 0, pktOutEach: r1.out ? +((r1.ps - r0.ps) / w.s / r1.out).toFixed(1) : 0, pktInEach: r1.inc ? +((r1.pr - r0.pr) / w.s / r1.inc).toFixed(1) : 0, codec: r1.codec,
    msgPerS: Object.fromEntries(Object.entries(w.out).map(([k, v]) => [k, +(v / w.s).toFixed(1)])), kBytesPerS: Object.fromEntries(Object.entries(w.bytes).map(([k, v]) => [k, +(v / w.s / 1000).toFixed(1)])), relayInPerS: +(w.relayIn / w.s).toFixed(1), relayOutPerS: +(w.relayOut / w.s).toFixed(1), relaying, hear: r1.hear, flag: w.flag, flagN: w.flagN,
    heap: Math.round(m1.JSHeapUsedSize / 1e6), nodes: m1.Nodes, audioHandlers: m1.AudioHandlers };
  console.log('PERF ' + JSON.stringify({ tag: E.TAG || '', QUIET, ...res }));
  console.log('  files ms/s', JSON.stringify(A.files)); console.log('  top fns ms/s', JSON.stringify(A.fns)); console.log('  mic fns ms/s', JSON.stringify(A.micFns)); if (tr) console.log('  main thread by kind [name, ms/s, n/s]', JSON.stringify(tr));
  if (process.env.GITHUB_ACTIONS) fs.writeFileSync('/proc/' + process.ppid + '/fd/1', '::notice title=PERF ' + [N, GAME, MIC, PEER ? 'peer' : 'srv', E.TAG || ''].join(' ') + '::' + [JSON.stringify(res), 'files ' + JSON.stringify(A.files), 'fns ' + JSON.stringify(A.fns), 'mic ' + JSON.stringify(A.micFns), 'kinds ' + JSON.stringify(tr)].join('%0A') + '\n'); // GitHub 上跑：数字写在那一页
  if (E.OUT) fs.appendFileSync(E.OUT, JSON.stringify({ at: new Date().toISOString(), tag: E.TAG || '', ...res, files: A.files, fns: A.fns, micFns: A.micFns, kinds: tr }) + '\n');
  for (const c of cs) { try { await c.page.context().close(); } catch {} }
}
(async () => {
  await boot({ lat: 30, args: FAKE });
  for (const cfg of CONFIGS) { try { await one(cfg); } catch (e) { console.log('PERF-FAIL', cfg.join(), String(e && e.message || e).slice(0, 300)); } }
  console.log('ERRORS', JSON.stringify(await done([])));
})().catch(e => { console.error('perf failed', e); process.exit(1); });
