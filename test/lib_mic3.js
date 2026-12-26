// 🎤 三到六个人一起开麦的假手机（2026-12-26）。只在 Linux（GitHub）跑：每台手机一个浏览器，一个自己的网络（ip netns），所以断网、挡直连是真的断。
// 每个人的麦是不同音高的假声音；听的人每 0.1 秒量「真的会放出来的声音」里有没有那个音高（<audio> 那条 + Web Audio 那条），不看画面写什么。
// 代表不了：真 iPhone 的声音解锁、喇叭音量、消回音、锁屏后系统停麦、发烫。声音服务器是假的（test/srv.js），直连的介绍人是真的 PeerJS。
const fs = require('fs'), path = require('path'), { execFileSync, spawn } = require('child_process'), start = require('./srv');
const sleep = (exports.sleep = ms => new Promise(r => setTimeout(r, ms)));
const sh = c => execFileSync('bash', ['-c', c], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), quiet = c => { try { return sh(c); } catch { return ''; } };
const until = (exports.until = async (f, ms = 8000, step = 100) => { const t0 = Date.now(); let v; for (;;) { v = await f(); if (v || Date.now() - t0 > ms) return v; await sleep(step); } });
const HZ = [410, 590, 790, 1030, 1310, 1630, 1990, 2390], NM = ['Jia Kai', '小明', '阿强', '美玲', '阿杰', '小花', '大雄', '静香'];
let srv, port, peerJs, bin; const errs = (exports.errs = []), all = [];

// 自己叫自己用 root 再跑一次（要改网络）；不是 Linux 就不跑
exports.root = file => { if (process.platform !== 'linux') { console.log('SKIP 只在 Linux（GitHub）跑'); console.log('ERRORS []'); process.exit(0); } if (process.getuid() === 0) return true;
  let out = ''; const k = spawn('sudo', ['-E', 'env', 'PATH=' + process.env.PATH, 'HOME=' + process.env.HOME, process.execPath, file, ...process.argv.slice(2)], { stdio: ['ignore', 'pipe', 'inherit'] });
  k.stdout.on('data', d => { out += d; process.stdout.write(d); });
  const note = () => { if (process.env.GITHUB_ACTIONS) try { fs.writeFileSync('/proc/' + process.ppid + '/fd/1', '::notice title=MIC3 ' + process.argv.slice(2).join(' ') + '::' + out.replace(/%/g, '%25').replace(/\r?\n/g, '%0A').slice(0, 60000) + '\n'); } catch {} };
  const late = setTimeout(() => { out += '\nFAIL 超过 520 秒，停掉\n'; console.log('FAIL 超过 520 秒'); note(); quiet('for i in 0 1 2 3 4 5; do sudo ip netns pids p$i | xargs -r sudo kill -9; done; sudo pkill -f ' + path.basename(file)); process.exit(1); }, 520000);
  k.on('exit', c => { clearTimeout(late); note(); process.exit(c == null ? 1 : c); }); return false; };

function PROBE({ hz }) { if (!navigator.mediaDevices) return; // 每一页先跑：假的麦 + 量声音的耳朵
  window.__jkTest = 1; const H = (window.__h = { hz, on: true, log: [], amp: 0.12, noise: 0, taps: new Set(), sent: {}, sentB: 0, sentAt: {}, paints: 0, lvSets: 0 });
  const AC = window.AudioContext, conn = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (d, ...r) { const x = conn.call(this, d, ...r); if (d instanceof AudioDestinationNode && !d.context.__mine) { let t = d.context.__tap; if (!t) { t = d.context.__tap = d.context.createAnalyser(); t.fftSize = 4096; t.smoothingTimeConstant = 0; H.taps.add(t); } conn.call(this, t); } return x; };
  let mc = null; const myCtx = () => { if (!mc) { mc = new AC(); mc.__mine = 1; } if (mc.state !== 'running') mc.resume().catch(() => {}); return mc; };
  navigator.mediaDevices.getUserMedia = async () => { // 假麦：一直在讲话的音高（会抖、有大小声），可以改成只有杂音或完全没声
    await new Promise(r => setTimeout(r, 150)); const c = myCtx(), d = c.createMediaStreamDestination(), o = c.createOscillator(), g = c.createGain(), am = c.createOscillator(), ag = c.createGain(), vb = c.createOscillator(), vg = c.createGain();
    o.frequency.value = hz; vb.frequency.value = 3; vg.gain.value = hz * 0.006; vb.connect(vg); vg.connect(o.frequency); g.gain.value = H.amp; am.frequency.value = 4; ag.gain.value = H.amp * 0.4; am.connect(ag); ag.connect(g.gain); o.connect(g); g.connect(d);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * 1.732; const n = c.createBufferSource(), ng = c.createGain(); n.buffer = b; n.loop = true; ng.gain.value = H.noise; n.connect(ng); ng.connect(d); n.start();
    o.start(); am.start(); vb.start(); H.set = (a, z, w) => { clearInterval(H.nz); if (w) H.nz = setInterval(() => { ng.gain.value = z * Math.exp((Math.random() - 0.5) * 2 * w); }, 120); /* w：杂音忽大忽小 */ H.amp = a; H.noise = z || 0; g.gain.value = a; ag.gain.value = a * 0.4; ng.gain.value = z || 0; }; return d.stream; };
  const fe = window.fetch; window.fetch = function (u, o) { if (u === '/bc' && o && o.body) { let e = '?'; try { e = JSON.parse(o.body).event; } catch {} H.sent[e] = (H.sent[e] || 0) + 1; H.sentB += o.body.length; const s = Math.floor(Date.now() / 1000); H.sentAt[s] = (H.sentAt[s] || 0) + 1; } return fe.apply(this, arguments); };
  // 数开了几条线、几条还没关（手机会不会烫看这个）
  { const R = window.RTCPeerConnection; H.pcs = new Set(); H.made = []; window.RTCPeerConnection = class extends R { constructor(...a) { super(...a); H.pcs.add(this); H.made.push(Date.now()); } }; H.openPc = () => { for (const p of H.pcs) if (p.signalingState === 'closed') H.pcs.delete(p); return H.pcs.size; }; }
  const sp = CSSStyleDeclaration.prototype.setProperty; CSSStyleDeclaration.prototype.setProperty = function (k, v) { if (k === '--lv' && this.getPropertyValue('--lv') !== String(v)) H.lvSets++; return sp.apply(this, arguments); };
  // 耳朵
  const F = new Float32Array(2048), has = (an, f) => { const bw = an.context.sampleRate / an.fftSize, k = Math.round(f / bw), at = i => F[i] === -Infinity ? -200 : F[i]; let p = -200; for (let i = k - 2; i <= k + 2; i++) p = Math.max(p, at(i)); const nb = []; for (let i = 8; i <= 14; i++) nb.push(at(k - i), at(k + i)); nb.sort((a, b) => a - b); return p > -62 && p - nb[7] > 14; };
  const src = new WeakMap();
  H.tick = () => { if (!H.on || !window.__party) return; const x = window.__party.x, now = Date.now(), dir = {}, rel = {}; let mic, MV, ids;
    try { mic = x('mic'); MV = x('MV'); ids = window.__ids || {}; } catch { return; }
    for (const a of document.querySelectorAll('audio[data-mic]')) { const t = a.srcObject && a.srcObject.getAudioTracks()[0], h = ids[a.dataset.mic]; if (!t || !h || a.paused || a.muted || !a.volume || t.readyState !== 'live') continue;
      let an = src.get(t); if (!an) { const c = myCtx(); an = c.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0; const s = c.createMediaStreamSource(new MediaStream([t])); conn.call(s, an); an.__s = s; src.set(t, an); }
      an.getFloatFrequencyData(F); if (has(an, h)) dir[h] = 1; }
    for (const t of H.taps) { const c = t.context; if (c.state === 'closed') { H.taps.delete(t); continue; } if (c.state !== 'running' || c.currentTime === t.__ct) continue; t.__ct = c.currentTime; t.getFloatFrequencyData(F); for (const id in ids) if (ids[id] !== hz && has(t, ids[id])) rel[ids[id]] = 1; }
    let ok = []; try { ok = mic.on ? x('micHear().ok') : []; } catch {}
    H.log.push([now, Object.keys(dir).map(Number), Object.keys(rel).map(Number), ok.map(i => ids[i]).filter(Boolean), mic.on ? 1 : 0]); };
  setInterval(() => H.tick(), 100);
}

exports.boot = async n => {
  const R = path.join(process.env.HOME, '.cache/ms-playwright'), dirs = fs.readdirSync(R).filter(d => /headless_shell/.test(d)); bin = sh(`find ${R}/${dirs[0]} -type f \\( -name headless_shell -o -name chrome-headless-shell \\) | head -1`).trim();
  srv = await start({ lat: 40, html: process.env.HTML || path.join(__dirname, '..', 'party.html') }); port = srv.port;
  peerJs = await (await fetch('https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js')).text();
  quiet('ip link del br3'); sh('ip link add br3 type bridge && ip addr add 10.77.0.1/24 dev br3 && ip link set br3 up'); quiet('sysctl -w net.ipv4.ip_forward=1'); quiet('sysctl -w net.bridge.bridge-nf-call-iptables=0');
  sh('iptables -I FORWARD -i br3 -j ACCEPT; iptables -I FORWARD -o br3 -j ACCEPT; iptables -t nat -A POSTROUTING -s 10.77.0.0/24 ! -d 10.77.0.0/24 -j MASQUERADE');
  for (let i = 0; i < n; i++) net(i);
  return srv;
};
function net(i) { const p = 'p' + i; quiet(`ip netns del ${p}; ip link del v${i}`);
  sh(`ip netns add ${p}; ip link add v${i} type veth peer name e0 netns ${p}; ip link set v${i} master br3; ip link set v${i} up; mkdir -p /etc/netns/${p}; echo nameserver 8.8.8.8 > /etc/netns/${p}/resolv.conf
    N="ip netns exec ${p}"; $N ip addr add 10.77.0.${10 + i}/24 dev e0; $N ip link set lo up; $N ip link set e0 up; $N ip route add default via 10.77.0.1
    $N iptables -N CUT; $N iptables -A OUTPUT -j CUT; $N iptables -A OUTPUT -p udp ! -d 10.77.0.0/24 ! --dport 53 -j DROP
    $N tc qdisc add dev e0 root netem delay 20ms 5ms
    printf '#!/bin/bash\\nexec ip netns exec ${p} ${bin} "$@"\\n' > /tmp/m3_${p}; chmod +x /tmp/m3_${p}`); }
const FWD = p => `const net=require('net'),S=new Set();net.createServer(c=>{const u=net.connect(${p},'10.77.0.1');for(const s of [c,u]){S.add(s);s.setNoDelay(true);s.on('error',()=>{});s.on('close',()=>{S.delete(s);c.destroy();u.destroy()})}c.pipe(u);u.pipe(c)}).listen(${p},'127.0.0.1',()=>console.log('up'));process.on('SIGUSR2',()=>S.forEach(s=>s.destroy()))`;
exports.phone = async (i, room, o = {}) => {
  const { chromium } = require('playwright');
  const fwd = spawn('ip', ['netns', 'exec', 'p' + i, process.execPath, '-e', FWD(port)], { stdio: ['ignore', 'pipe', 'ignore'] }), up = new Promise((ok, no) => { fwd.stdout.once('data', ok); fwd.once('exit', c => no(new Error('转接没开起来 ' + c))); }); up.catch(() => {}); // 转接开好了才可以开网页：以前没等，浏览器快一点就 ERR_CONNECTION_REFUSED（2026-12-27）
  const b = await chromium.launch({ executablePath: '/tmp/m3_p' + i, args: ['--autoplay-policy=document-user-activation-required', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, deviceScaleFactor: 1 }), page = await ctx.newPage(), base = `http://localhost:${port}/`, name = NM[i];
  const nope = r => r.abort(); await page.route('**/unpkg.com/**', r => { const u = r.request().url(); return u.includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : u.includes('peerjs') && !o.noPeer ? r.fulfill({ body: peerJs, contentType: 'text/javascript' }) : r.abort(); });
  for (const u of ['**/fonts.g*/**', '**/cdn.jsdelivr.net/**', '**/storage.googleapis.com/**']) await page.route(u, nope);
  page.on('pageerror', e => errs.push(name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|WebSocket|INTERNET_DISCONNECTED/.test(m.text())) errs.push(name + ': ' + m.text().slice(0, 200)); }); page.on('dialog', d => d.accept());
  await page.addInitScript(PROBE, { hz: HZ[i] });
  const c = { i, hz: HZ[i], page, b, name, log: [], ev: (f, a) => page.evaluate(f, a), X: n => page.evaluate(n => { try { return window.__party.x(n); } catch (e) { return 'ERR ' + e.message; } }, n) };
  c.enter = async room => { await page.goto(base + (room ? '?room=' + room : '')); await page.waitForSelector('#hall, #join, .lobby, .stage'); c.auto = !!(await page.$('.lobby, .stage')); if (!c.auto) { if (await page.$('#nm')) await page.fill('#nm', name); await page.click(room ? '#join' : '#host'); await page.waitForSelector('.lobby, .stage'); } else { await sleep(500); await page.touchscreen.tap(4, 500); } /* 记得他在哪间房：自己进去，他碰一下画面 */ c.id = await c.ev(() => window.__party.me.id); };
  c.pull = async () => { try { c.log.push(...(await c.ev(() => window.__h.log.splice(0)))); } catch {} };
  c.mic = () => c.ev(() => document.getElementById('micBtn').click());
  c.N = s => sh(`ip netns exec p${i} ${s}`); c.cut = on => c.N(on ? 'iptables -A CUT ! -o lo -j DROP' : 'iptables -F CUT') + (on ? quiet(`ip netns exec p${i} iptables -A INPUT ! -i lo -j DROP`) : quiet(`ip netns exec p${i} iptables -F INPUT`));
  c.link = up => sh(`ip link set v${i} ${up ? 'up' : 'down'}`) + (up ? quiet(`ip netns exec p${i} ip route add default via 10.77.0.1`) : ''); c.kick = () => { fwd.kill('SIGUSR2'); quiet(`pkill -USR2 -P ${fwd.pid}`); }; // kick：旧的连线全部断掉，让它重新连（真的 Supabase 靠心跳自己会断）
  c.noDirect = j => c.N(`iptables -A OUTPUT -d 10.77.0.${10 + j} -j DROP`); c.noUdp = () => c.N('iptables -A OUTPUT -p udp -d 10.77.0.0/24 -j DROP');
  c.close = async () => { try { await b.close(); } catch {} fwd.kill(); quiet(`pkill -P ${fwd.pid}`); };
  await up; await c.enter(room); all.push(c); return c;
};
exports.know = async cs => { const ids = Object.fromEntries(cs.map(c => [c.id, c.hz])); for (const c of cs) await c.ev(ids => { window.__ids = ids; }, ids); };
exports.reset = () => { for (const i of HZ.keys()) quiet(`ip netns exec p${i} iptables -F CUT; ip netns exec p${i} iptables -F INPUT`); };
exports.room = async (n, o = {}) => { const cs = [await exports.phone(0, null, o)], code = await cs[0].ev(() => window.__party.state().code); cs.push(...(await Promise.all(Array.from({ length: n - 1 }, (_, k) => sleep(k * 150).then(() => exports.phone(k + 1, code, o)))))); cs.code = code; await exports.know(cs);
  await until(async () => (await Promise.all(cs.map(c => c.X('p2pPeers().length')))).every(x => x === n - 1), 10000);
  cs.fast = o.noPeer || o.now ? null : !!(await until(async () => (await Promise.all(cs.map(c => c.X('p2pAll()')))).every(x => x === true), 20000, 300)); return cs; };
// 所有人同一刻按 🎤；回传那一刻
exports.micAll = async (cs, wait = 700) => { const at = Date.now() + wait; await Promise.all(cs.map(c => c.ev(at => new Promise(r => setTimeout(() => { document.getElementById('micBtn').click(); r(); }, at - Date.now())), at))); return at; };
exports.pull = cs => Promise.all(cs.map(c => c.pull()));
const heard = (e, hz) => (e[1].includes(hz) ? 1 : 0) + (e[2].includes(hz) ? 2 : 0); // 1 直连 2 经服务器 3 两条一起
exports.heard = heard;
// 每一对：from 之后第一次连续两次听到，要几秒；没有 = null
exports.pairs = (cs, from, to = Infinity, who) => { const out = []; for (const L of cs) for (const S of cs) { if (L === S || (who && !who(S, L))) continue; const t0 = typeof from === 'function' ? from(S, L) : from, g = L.log.filter(e => e[0] >= t0 && e[0] <= to); let s = null, via = 0; for (let k = 1; k < g.length; k++) if (heard(g[k], S.hz) && heard(g[k - 1], S.hz)) { s = (g[k - 1][0] - t0) / 1000; via = heard(g[k - 1], S.hz); break; }
  out.push({ s, via, p: S.name + '→' + L.name }); } return out; };
exports.sum = P => { const v = P.filter(x => x.s != null).map(x => x.s).sort((a, b) => a - b), no = P.filter(x => x.s == null), slow = P.reduce((m, x) => (x.s != null && x.s > (m ? m.s : -1) ? x : m), null); return `${P.length} 对 · 中间 ${v.length ? v[v.length >> 1].toFixed(1) : '-'} 秒 · 最慢 ${slow ? slow.s.toFixed(1) + ' 秒（' + slow.p + '）' : '-'} · 先经服务器 ${P.filter(x => x.via & 2).length} 对 · 听不到 ${no.length}${no.length ? '：' + no.map(x => x.p).join('、') : ''}`; };
// 一段时间里：每一对断了多少、两条一起放（回音）多久、画面写「听得到」可是没声多久（讲话的人一直在讲）
exports.span = (cs, t0, t1, who) => { const g = []; let dup = 0, lie = 0, shy = 0, n = 0, relay = 0; const lies = {}, brk = {}; for (const L of cs) for (const S of cs) { if (L === S || (who && !who(S, L))) continue; const e = L.log.filter(e => e[0] >= t0 && e[0] <= t1), q = S.log.filter(e => e[0] >= t0 && e[0] <= t1); let last = t0, worst = 0, qi = 0; const hs = [];
    for (const x of e) { const h = heard(x, S.hz); n++; if (h) { worst = Math.max(worst, x[0] - last); last = x[0]; } if (h === 3) dup++; if (h & 2) relay++; hs.push([x[0], h]); } worst = Math.max(worst, t1 - last);
    for (const y of q) { while (qi < e.length - 1 && e[qi + 1][0] <= y[0]) qi++; const ok = y[3].includes(L.hz), rec = hs.slice(Math.max(0, qi - 14), qi + 1).some(z => z[1]); if (ok && !rec) { lie++; const k = S.name + '→' + L.name; lies[k] = (lies[k] || 0) + 1; } if (!ok && rec) shy++; }
    g.push(worst); if (worst > 1500) brk[S.name + '→' + L.name] = +(worst / 1000).toFixed(1); }
  const w = Math.max(...g); return { worst: +(w / 1000).toFixed(1), brk, dupPct: +(100 * dup / n).toFixed(1), relayPct: +(100 * relay / n).toFixed(1), liesS: Object.fromEntries(Object.entries(lies).map(([k, v]) => [k, +(v / 10).toFixed(1)])), shyS: +(shy / 10).toFixed(1) }; };
// CPU（每台手机整个浏览器，毫秒 / 秒）和收发几包
const rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
exports.use = cs => { const ino = cs.map(c => quiet(`stat -Lc %i /var/run/netns/p${c.i}`).trim()), o = cs.map(() => ({ cpu: 0, by: {} })); for (const p of fs.readdirSync('/proc')) if (/^\d+$/.test(p)) { let k = -1; try { k = ino.indexOf(/\[(\d+)\]/.exec(fs.readlinkSync(`/proc/${p}/ns/net`))[1]); } catch {} if (k < 0) continue; const cl = rd(`/proc/${p}/cmdline`); if (!/headless/.test(cl)) continue; let t = (/--type=([\w-]+)/.exec(cl) || [, 'browser'])[1]; if (t === 'utility') t = /audio/i.test(cl) ? 'audio' : /network/i.test(cl) ? 'net' : 'util'; let ms = 0; try { for (const th of fs.readdirSync(`/proc/${p}/task`)) ms += +rd(`/proc/${p}/task/${th}/schedstat`).split(' ')[0] / 1e6; } catch {} o[k].cpu += ms; o[k].by[t] = (o[k].by[t] || 0) + ms; }
  cs.forEach((c, k) => { const s = d => +rd(`/sys/class/net/v${c.i}/statistics/${d}`); o[k].up = s('rx_packets'); o[k].dn = s('tx_packets'); o[k].upB = s('rx_bytes'); o[k].dnB = s('tx_bytes'); }); return { at: Date.now(), o }; };
exports.useDiff = (a, b) => { const s = (b.at - a.at) / 1000, avg = f => b.o.reduce((t, x, i) => t + f(x) - f(a.o[i]), 0) / b.o.length / s, by = {}; for (const t of ['renderer', 'audio', 'net', 'gpu-process', 'browser']) by[t] = Math.round(avg(x => x.by[t] || 0)); return { cpuMs: Math.round(avg(x => x.cpu)), ...by, upPkt: Math.round(avg(x => x.up)), dnPkt: Math.round(avg(x => x.dn)), upKB: +(avg(x => x.upB) / 1000).toFixed(1), dnKB: +(avg(x => x.dnB) / 1000).toFixed(1) }; };
// 房间频道一秒几条（照 Supabase 的算法：送 1 条 + 每个收的人 1 条）
exports.srvRate = async (cs, t0, t1) => { const S = {}; for (const c of cs) { const m = await c.ev(() => window.__h.sentAt); for (const k in m) if (k * 1000 >= t0 - 1000 && k * 1000 < t1) S[k] = (S[k] || 0) + m[k] * cs.length; } const v = Object.values(S); const by = {}; for (const c of cs) { const m = await c.ev(() => window.__h.sent); for (const k in m) by[k] = (by[k] || 0) + m[k]; } return { by, peak: Math.max(0, ...v), avg: Math.round(v.reduce((a, b) => a + b, 0) / Math.max(1, (t1 - t0) / 1000)) }; };
exports.end = async cs => { for (const c of cs) { await c.close(); quiet(`ip netns del p${c.i}; ip link del v${c.i}`); net(c.i); } };
exports.srv = () => srv;
exports.quit = async () => { for (const c of all) await c.close(); srv.close(); for (const i of HZ.keys()) quiet(`ip netns del p${i}; ip link del v${i}`); quiet('ip link del br3'); }; // 收干净：同一台机器后面还有别的测试
