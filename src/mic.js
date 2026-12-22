  // ═════════ 🎤 开麦（2026-12 加）：房间里直接讲话 ═════════
  // 走手机直连（PeerJS 的 call）：开麦的人打给房间里每个人，只送声音；听的人接起来、不送东西回去。
  // 两个人都开麦 = 两条各自单向的线。直连不到的人听不到（声音不能绕服务器）。
  // 每一步都有提示（2026-12-15 真手机「按了没反应、别人听不到」之后加）：等麦克风、拿不到的原因、几个人接通、听的人要点一下才有声音。
  const mic = { on: false, busy: false, stream: null, out: {}, inc: {}, els: {}, st: {}, tries: {} };
  const micN = () => new Set([...Object.keys(mic.els), ...micRelayWho()]).size; // 有几个人开着麦（我听得到的：直连 + 经服务器）
  const micInApp = () => /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|WhatsApp|; wv\)/i.test(navigator.userAgent || '');
  function micTapBar() { // 手机挡住自动放声音：显示一个大按钮，按了就放
    const paused = Object.entries(mic.els).filter(([, a]) => a.paused);
    if (MR.ctx && MR.ctx.state !== 'running') micRelayWho().forEach(pid => { if (!paused.some(([x]) => x === pid)) paused.push([pid]); });
    let b = document.getElementById('micTap');
    if (!paused.length) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'micTap'; b.className = 'mic-tap'; document.body.appendChild(b); b.onclick = () => micPlayAll(); }
    b.textContent = `🔊 ${paused.map(([pid]) => pname(pid)).join('、')} 在讲话 · 点这里听`;
  }
  function micPlayAll() {
    micUnlock();
    Object.values(mic.els).forEach(a => { if (a.paused) a.play().then(micTapBar, () => {}); });
    setTimeout(micTapBar, 300);
  }
  function micAudio(pid, stream) {
    let a = mic.els[pid];
    if (!a) { a = MR.pool.shift() || document.createElement('audio'); a.autoplay = true; a.playsInline = true; a.setAttribute('playsinline', ''); a.dataset.mic = pid; a.style.display = 'none'; document.body.appendChild(a); mic.els[pid] = a; }
    a.muted = false; a.srcObject = stream;
    a.play().then(micTapBar, micTapBar);
    setTimeout(micTapBar, 1500); // 有的手机不报错、只是不放
    fx.toast(`🔊 ${pname(pid)} 开麦了`);
  }
  function micGone(pid, c) {
    if (mic.inc[pid] !== c) return; delete mic.inc[pid];
    const a = mic.els[pid]; if (a) { try { a.srcObject = null; } catch {} a.remove(); delete mic.els[pid]; }
    micTapBar(); if (S) render();
  }
  function micOnCall(c) { // 有人开麦打过来
    const md = c.metadata || {}, pid = md.pid;
    if (md.k !== 'mic' || !pid) { try { c.close(); } catch {} return; }
    const old = mic.inc[pid]; if (old && old !== c) { try { old.close(); } catch {} }
    mic.inc[pid] = c;
    try { c.answer(); } catch {}
    c.on('stream', s => { micAudio(pid, s); if (S) render(); });
    c.on('close', () => micGone(pid, c)); c.on('error', () => micGone(pid, c));
  }
  function micWatch(pid, call) { // 看这条声音线有没有接通
    mic.st[pid] = 'calling';
    let tries = 0;
    const hook = () => {
      const pc = call.peerConnection; if (!pc) { if (++tries < 40) setTimeout(hook, 250); return; }
      const chk = () => {
        if (mic.out[pid] !== call) return; const s = pc.iceConnectionState;
        if (s === 'connected' || s === 'completed') { mic.st[pid] = 'ok'; mic.tries[pid] = 0; micRelayNeed(); }
        else if (s === 'failed') { if (mic.st[pid] !== 'fail') fx.toast(`🎤 跟 ${pname(pid)} 的声音连不上（网络挡住了）`); mic.st[pid] = 'fail'; }
      };
      pc.addEventListener('iceconnectionstatechange', chk); chk();
    };
    hook();
  }
  function micSync() { // 开着麦：打给还没打到的人；走了的人挂掉
    if (!mic.on || !mic.stream || !p2p.ok || !p2p.peer || p2p.peer.destroyed || !code) return;
    for (const pid of Object.keys(mic.out)) if (!online.has(pid)) { try { mic.out[pid].close(); } catch {} delete mic.out[pid]; delete mic.st[pid]; }
    for (const pid of p2pPeers()) {
      const c = mic.out[pid]; if (c && (mic.st[pid] === 'ok' || c.open || Date.now() - c._t < p2pWait(mic.tries[pid]))) continue;
      if (c) { mic.tries[pid] = (mic.tries[pid] || 0) + 1; delete mic.out[pid]; try { c.close(); } catch {} } // 上一条没接通：挂掉（以前不挂 → 一直加线、手机烫）
      try {
        const call = p2p.peer.call(p2pId(pid), mic.stream, { metadata: { k: 'mic', pid: me.id } }); if (!call) continue;
        call._t = Date.now(); mic.out[pid] = call; micWatch(pid, call);
        const gone = () => { if (mic.out[pid] === call) { delete mic.out[pid]; delete mic.st[pid]; } };
        call.on('close', gone); call.on('error', gone);
      } catch {}
    }
    micRelayNeed();
  }
  async function micDiag() { // 一行给 Claude 看的诊断
    const ua = navigator.userAgent || '', os = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : 'PC';
    const br = /CriOS|Chrome/.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : '其他';
    let perm = '?'; try { perm = (await navigator.permissions.query({ name: 'microphone' })).state; } catch {}
    return `${os} · ${br}${micInApp() ? ' · App 里面' : ''} · 麦克风权限 ${perm} · 直连 ${p2p.ok ? 'ok' : p2p.err || '还在连'} · ⚡${p2pAll() ? '有' : '没有'} · ${p2pPeers().length} 人在线`;
  }
  async function micCard(title, tip) { // 不会自己消失的提示卡（截图发给 Claude）
    const d = await micDiag();
    let c = document.getElementById('micCard');
    if (!c) { c = document.createElement('div'); c.id = 'micCard'; c.className = 'mic-card'; document.body.appendChild(c); }
    c.innerHTML = `<b>${esc(title)}</b>${tip ? `<p>${esc(tip)}</p>` : ''}<small>${esc(d)}</small><button>知道了</button>`;
    c.querySelector('button').onclick = () => c.remove();
  }
  function micReport() { // 开麦几秒后：说有几个人接通
    if (!mic.on) return;
    const all = p2pPeers(), ok = all.filter(id => mic.st[id] === 'ok');
    if (!all.length) fx.toast('🎤 开着，可是房间里没有别人', 3500);
    else if (ok.length === all.length) fx.toast(`🎤 开着 · ${ok.length} 个人听得到你`, 3500);
    else if (MR.proc) fx.toast(`🎤 开着 · ${all.length} 个人听得到你（${all.length - ok.length} 个直连不上，声音经服务器，慢一点点）`, 4500);
    else if (!p2p.ok) micCard('🎤 麦开了，可是手机直连连不上', '声音要手机直连才传得过去。换一个网络（Wi-Fi ↔ 流量）再开网页试试。截图这张发给 Claude。');
    else if (!ok.length) micCard(`🎤 麦开了，可是 0/${all.length} 人接通`, '对方的网络可能挡住了。叫对方换一个网络再开网页。截图这张发给 Claude。');
    else fx.toast(`🎤 开着 · ${ok.length}/${all.length} 人接通（没接通的人听不到）`, 4500);
  }
  function micRec(on) { // iPhone：开麦要「可以录音」的声音模式；关了换回「只播放」（静音键开着也有游戏声音）
    window.__jkRec = on;
    try { if (navigator.audioSession) navigator.audioSession.type = on ? 'auto' : 'playback'; } catch {}
  }
  async function micGet() {
    const opt = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }, video: false };
    try { return await navigator.mediaDevices.getUserMedia(opt); }
    catch (e) { // 声音模式还没换过来：换成 play-and-record 再试一次
      if (!e || e.name !== 'InvalidStateError' || !navigator.audioSession) throw e;
      try { navigator.audioSession.type = 'play-and-record'; } catch {}
      await new Promise(r => setTimeout(r, 300));
      return navigator.mediaDevices.getUserMedia(opt);
    }
  }
  function micOff() {
    mic.on = false; micRec(false); micRelayStop();
    for (const c of Object.values(mic.out)) { try { c.close(); } catch {} } mic.out = {}; mic.st = {}; mic.tries = {};
    if (mic.stream) mic.stream.getTracks().forEach(t => t.stop()); mic.stream = null;
  }
  function micReset() { // 换房间：全部挂掉
    micOff();
    for (const [pid, c] of Object.entries(mic.inc)) { try { c.close(); } catch {} micGone(pid, c); }
  }
  async function micToggle() {
    micPlayAll(); // 按 🎤 也算点了一下：顺便把听不到的声音放出来
    if (mic.busy) { fx.toast('🎤 还在等手机给麦克风…'); return; }
    if (mic.on) { micOff(); fx.toast('🎤 关了'); render(true); return; }
    const inApp = micInApp() ? '。你是在 WhatsApp / FB 里面开的网页：按右上角 ⋯ 用 Safari / Chrome 打开再试' : '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { micCard('这个浏览器不能开麦' + (inApp || '，用 Safari / Chrome 开'), '截图这张发给 Claude。'); return; }
    mic.busy = true; micRec(true); fx.toast('🎤 等手机给麦克风…（有问就按「允许」）', 10000);
    let s = null, err = null;
    try {
      s = await Promise.race([
        micGet(),
        new Promise((_, no) => setTimeout(() => no({ name: 'Timeout' }), 12000)),
      ]);
    } catch (e) { err = e || {}; }
    mic.busy = false;
    if (!s) {
      micRec(false); const n = err.name || ''; fx.toast('🎤 开不了麦', 1500);
      micCard(n === 'NotAllowedError' || n === 'SecurityError' ? '🎤 手机不给麦克风：去浏览器设置，把这个网站的麦克风改成「允许」，再重新开网页' + inApp
        : n === 'NotFoundError' ? '🎤 找不到麦克风' : n === 'NotReadableError' ? '🎤 麦克风被别的 App 用着（例如在打电话），关掉再试'
        : n === 'Timeout' ? '🎤 等了 12 秒手机都没给麦克风' + (inApp || '：关掉网页重新开，或换 Safari / Chrome') : '🎤 开不了麦（' + (n || '不知道原因') + '）' + inApp, '截图这张发给 Claude。' + (err.message ? '（' + String(err.message).slice(0, 80) + '）' : ''));
      return;
    }
    mic.stream = s; mic.on = true; micSync(); micRelayNeed(); // 直连还没好也没关系：连好的时候 p2pDial 会再叫 micSync
    fx.toast(p2p.ok ? '🎤 开麦了，在接通…' : '🎤 开麦了，等手机直连好就接通…'); render(true);
    setTimeout(micReport, 6000);
  }
  // 手机不给自动放声音：随便按一下画面就补放
  ['touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, () => micUnlock(), true)); // iPhone 要「手指放开」那一下才算
  document.addEventListener('pointerdown', e => { micUnlock(); if (e.target && e.target.id === 'micTap') return; if (Object.values(mic.els).some(a => a.paused)) micPlayAll(); }, true);

  // ───── 🎤 直连不上：声音改走服务器（2026-12-22，他说「一直卡 mic」——截图 ⚡没有、0/1 人接通：两台手机的网络互相挡住）─────
  // 开麦的人：每 0.2 秒把讲话（12kHz、μ-law 8 位，约 3.2KB）送去房间频道的 'v'，只送给「还没直连接通」的人；太小声（没在讲）就不送，省服务器额度。
  // 听的人：Web Audio 排队播放（先缓冲 0.18 秒）。第一次点画面就解锁声音，之后别人讲话直接听到，不用再按「点这里听」。
  // 有直连的声音就不放服务器那份（不会听到两次）。
  const MR = { ctx: null, src: null, proc: null, mute: null, sink: null, buf: [], acc: 0, cnt: 0, sum: 0, hang: 0, q: Math.floor(Math.random() * 1e9), next: {}, seen: {}, last: {}, warned: {}, pool: [] };
  const MR_SR = 12000, MR_N = 2400, MR_OUT = 24000; // 0.2 秒一包
  const micRelayWho = () => Object.keys(MR.last).filter(pid => Date.now() - MR.last[pid] < 4000 && online.has(pid));
  const micRelayTo = () => p2pPeers().filter(id => mic.st[id] !== 'ok');
  function micCtx() {
    if (!MR.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { MR.ctx = new C(); } catch { return null; } }
    return MR.ctx;
  }
  function micUnlock() { // 手指碰画面的时候叫：Web Audio 开起来 + 准备几个「按过」的 <audio>（iPhone 之后才肯自己放）
    const c = micCtx(); if (!c) return;
    if (c.state !== 'running') { try { c.resume().then(micTapBar, () => {}); } catch {} try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch {} }
    if (MR.pool.length < 4 && c.createMediaStreamDestination) {
      try {
        const d = MR.sink || (MR.sink = c.createMediaStreamDestination());
        while (MR.pool.length < 4) {
          const a = document.createElement('audio'); a.playsInline = true; a.setAttribute('playsinline', ''); a.style.display = 'none'; a.srcObject = d.stream; document.body.appendChild(a);
          const pr = a.play(); if (pr && pr.then) pr.then(() => { if (MR.pool.includes(a)) a.pause(); }, () => {}); MR.pool.push(a);
        }
      } catch {}
    }
  }
  function muEnc(v) {
    let s = Math.round(Math.max(-1, Math.min(1, v)) * 32635); const sign = s < 0 ? 0x80 : 0; if (sign) s = -s; s += 132;
    let e = 7; for (let m = 0x4000; (s & m) === 0 && e > 0; m >>= 1) e--;
    return ~(sign | (e << 4) | ((s >> (e + 3)) & 0x0f)) & 0xff;
  }
  const MU_DEC = (() => { const t = new Float32Array(256); for (let i = 0; i < 256; i++) { const u = ~i & 0xff, e = (u >> 4) & 7, s = (((u & 0x0f) << 3) + 132 << e) - 132; t[i] = ((u & 0x80) ? -s : s) / 32768; } return t; })();
  const MR_WL = `class P extends AudioWorkletProcessor{constructor(){super();this.st=sampleRate/${MR_SR};this.a=0;this.s=0;this.c=0;this.b=new Float32Array(${MR_N});this.n=0}process(i){const x=i[0]&&i[0][0];if(!x)return true;for(let k=0;k<x.length;k++){this.s+=x[k];this.c++;this.a++;if(this.a>=this.st){this.a-=this.st;this.b[this.n++]=this.s/this.c;this.s=0;this.c=0;if(this.n>=${MR_N}){this.port.postMessage(this.b.slice(0));this.n=0}}}return true}}registerProcessor('jk-mic',P)`;
  function micRelayNeed() { // 有人直连不上才开「经服务器」；大家都直连了就关掉（不白白算）
    if (mic.on && mic.stream && micRelayTo().length) micRelayStart(); else micRelayStop();
  }
  async function micRelayStart() { // 开麦的人：把声音切成 0.2 秒一包
    const c = micCtx(); if (!c || !mic.stream || MR.proc || MR.starting) return;
    MR.starting = true;
    try { c.resume(); } catch {}
    try {
      MR.src = c.createMediaStreamSource(mic.stream); MR.mute = c.createGain(); MR.mute.gain.value = 0;
      let node = null;
      if (c.audioWorklet && window.AudioWorkletNode) {
        try {
          if (!MR.wl) { const u = URL.createObjectURL(new Blob([MR_WL], { type: 'application/javascript' })); MR.wl = c.audioWorklet.addModule(u); }
          await MR.wl; if (!mic.on || !MR.src) throw 0;
          node = new AudioWorkletNode(c, 'jk-mic', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
          node.port.onmessage = e => micRelaySend(e.data); MR.kind = 'worklet';
        } catch (e) { node = null; if (!mic.on || !MR.src) { MR.starting = false; micRelayStop(); return; } }
      }
      if (!node) { // 旧手机：ScriptProcessor（主线程）
        node = c.createScriptProcessor(4096, 1, 1); MR.kind = 'sp';
        const step = c.sampleRate / MR_SR; let acc = 0, sum = 0, cnt = 0, buf = new Float32Array(MR_N), n = 0;
        node.onaudioprocess = e => { const x = e.inputBuffer.getChannelData(0); for (let i = 0; i < x.length; i++) { sum += x[i]; cnt++; acc++; if (acc >= step) { acc -= step; buf[n++] = sum / cnt; sum = 0; cnt = 0; if (n >= MR_N) { micRelaySend(buf.slice(0)); n = 0; } } } };
      }
      MR.proc = node; MR.src.connect(node); node.connect(MR.mute); MR.mute.connect(c.destination);
    } catch { MR.proc = null; }
    MR.starting = false;
  }
  function micRelayStop() {
    try { MR.src && MR.src.disconnect(); } catch {} try { MR.proc && MR.proc.disconnect(); } catch {} try { MR.mute && MR.mute.disconnect(); } catch {}
    if (MR.proc && MR.proc.port) MR.proc.port.onmessage = null;
    MR.src = MR.proc = MR.mute = null; MR.hang = 0;
  }
  function micRelaySend(s) {
    if (!mic.on) return;
    let e = 0; for (let i = 0; i < s.length; i++) e += s[i] * s[i];
    if (Math.sqrt(e / s.length) > 0.008) MR.hang = 4; else if (MR.hang > 0) MR.hang--; else return; // 没在讲话：不送（讲完多送 0.8 秒，尾音不会被切）
    const to = micRelayTo(); if (!to.length || !chan) return;
    const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = muEnc(s[i]);
    let bin = ''; for (let i = 0; i < u.length; i += 2048) bin += String.fromCharCode.apply(null, u.subarray(i, i + 2048));
    try { chan.send({ type: 'broadcast', event: 'v', payload: { id: me.id, q: ++MR.q, to, d: btoa(bin) } }); } catch {}
    window.__micRelayOut = (window.__micRelayOut || 0) + 1;
  }
  function micRelayIn(p) { // 听的人
    if (!p || !p.id || p.id === me.id || !p.d || (p.to && !p.to.includes(me.id))) return;
    const sq = MR.seen[p.id]; if (sq && p.q <= sq && p.q > sq - 1000) return; MR.seen[p.id] = p.q;
    const el = mic.els[p.id]; if (el && el.srcObject && !el.paused) return; // 直连的声音已经在放
    const fresh = !micRelayWho().includes(p.id); MR.last[p.id] = Date.now();
    if (!MR.warned[p.id]) { MR.warned[p.id] = 1; fx.toast(`🔊 ${pname(p.id)} 开麦了（经服务器）`); }
    if (fresh && S) render();
    const c = micCtx(); if (!c) return;
    if (c.state !== 'running') { try { c.resume(); } catch {} micTapBar(); if (c.state !== 'running') return; }
    const bin = atob(p.d), n = bin.length, k = MR_OUT / MR_SR, b = c.createBuffer(1, n * k, MR_OUT), ch = b.getChannelData(0);
    let prev = MR.prevS && MR.prevS[p.id] || 0;
    for (let i = 0; i < n; i++) { const v = MU_DEC[bin.charCodeAt(i)]; for (let j = 0; j < k; j++) ch[i * k + j] = prev + (v - prev) * (j + 1) / k; prev = v; }
    (MR.prevS || (MR.prevS = {}))[p.id] = prev;
    const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination);
    const now = c.currentTime, wall = performance.now() / 1000, j = MR.jit || (MR.jit = {}), la = MR.arr || (MR.arr = {});
    if (la[p.id]) { const d = Math.abs(wall - la[p.id] - b.duration); j[p.id] = Math.min(0.4, (j[p.id] == null ? 0.05 : j[p.id]) * 0.85 + d * 0.15); } la[p.id] = wall;
    const keep = Math.max(0.06, Math.min(0.35, 2.2 * (j[p.id] == null ? 0.05 : j[p.id]))); // 网络稳 → 缓冲小（延迟低）；网络抖 → 缓冲大（不断断续续）
    let t = MR.next[p.id] || 0;
    if (t < now + 0.02 || t > now + keep + 0.5) t = now + keep; // 断了 / 堆太多：重新缓冲
    s.start(t); MR.next[p.id] = t + b.duration;
    window.__micRelayIn = (window.__micRelayIn || 0) + 1;
    setTimeout(() => { if (!micRelayWho().includes(p.id) && S) render(); }, 4200); // 讲完：🎤 上的人数变回来
  }

