  // ═════════ 🎤 开麦（2026-12 加）：房间里直接讲话 ═════════
  // 走手机直连（PeerJS 的 call）：开麦的人打给房间里每个人，只送声音；听的人接起来、不送东西回去。
  // 两个人都开麦 = 两条各自单向的线。直连不到的人听不到（声音不能绕服务器）。
  // 每一步都有提示（2026-12-15 真手机「按了没反应、别人听不到」之后加）：等麦克风、拿不到的原因、几个人接通、听的人要点一下才有声音。
  const mic = { on: false, busy: false, stream: null, out: {}, inc: {}, els: {}, st: {} };
  const micN = () => Object.keys(mic.els).length; // 有几个人开着麦（我听得到的）
  const micInApp = () => /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|WhatsApp|; wv\)/i.test(navigator.userAgent || '');
  function micTapBar() { // 手机挡住自动放声音：显示一个大按钮，按了就放
    const paused = Object.entries(mic.els).filter(([, a]) => a.paused);
    let b = document.getElementById('micTap');
    if (!paused.length) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'micTap'; b.className = 'mic-tap'; document.body.appendChild(b); b.onclick = () => micPlayAll(); }
    b.textContent = `🔊 ${paused.map(([pid]) => pname(pid)).join('、')} 在讲话 · 点这里听`;
  }
  function micPlayAll() {
    Object.values(mic.els).forEach(a => { if (a.paused) a.play().then(micTapBar, () => {}); });
    setTimeout(micTapBar, 300);
  }
  function micAudio(pid, stream) {
    let a = mic.els[pid];
    if (!a) { a = document.createElement('audio'); a.autoplay = true; a.playsInline = true; a.setAttribute('playsinline', ''); a.dataset.mic = pid; a.style.display = 'none'; document.body.appendChild(a); mic.els[pid] = a; }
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
        if (s === 'connected' || s === 'completed') mic.st[pid] = 'ok';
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
      const c = mic.out[pid]; if (c && (c.open || Date.now() - c._t < 8000)) continue;
      try {
        const call = p2p.peer.call(p2pId(pid), mic.stream, { metadata: { k: 'mic', pid: me.id } }); if (!call) continue;
        call._t = Date.now(); mic.out[pid] = call; micWatch(pid, call);
        const gone = () => { if (mic.out[pid] === call) { delete mic.out[pid]; delete mic.st[pid]; } };
        call.on('close', gone); call.on('error', gone);
      } catch {}
    }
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
    else if (!p2p.ok) micCard('🎤 麦开了，可是手机直连连不上', '声音要手机直连才传得过去。换一个网络（Wi-Fi ↔ 流量）再开网页试试。截图这张发给 Claude。');
    else if (!ok.length) micCard(`🎤 麦开了，可是 0/${all.length} 人接通`, '对方的网络可能挡住了。叫对方换一个网络再开网页。截图这张发给 Claude。');
    else fx.toast(`🎤 开着 · ${ok.length}/${all.length} 人接通（没接通的人听不到）`, 4500);
  }
  function micRec(on) { // iPhone：开麦要「可以录音」的声音模式；关了换回「只播放」（静音键开着也有游戏声音）
    window.__jkRec = on;
    try { if (navigator.audioSession) navigator.audioSession.type = on ? 'auto' : 'playback'; } catch {}
  }
  async function micGet() {
    const opt = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false };
    try { return await navigator.mediaDevices.getUserMedia(opt); }
    catch (e) { // 声音模式还没换过来：换成 play-and-record 再试一次
      if (!e || e.name !== 'InvalidStateError' || !navigator.audioSession) throw e;
      try { navigator.audioSession.type = 'play-and-record'; } catch {}
      await new Promise(r => setTimeout(r, 300));
      return navigator.mediaDevices.getUserMedia(opt);
    }
  }
  function micOff() {
    mic.on = false; micRec(false);
    for (const c of Object.values(mic.out)) { try { c.close(); } catch {} } mic.out = {}; mic.st = {};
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
    mic.stream = s; mic.on = true; micSync(); // 直连还没好也没关系：连好的时候 p2pDial 会再叫 micSync
    fx.toast(p2p.ok ? '🎤 开麦了，在接通…' : '🎤 开麦了，等手机直连好就接通…'); render(true);
    setTimeout(micReport, 6000);
  }
  // 手机不给自动放声音：随便按一下画面就补放
  document.addEventListener('pointerdown', e => { if (e.target && e.target.id === 'micTap') return; if (Object.values(mic.els).some(a => a.paused)) micPlayAll(); }, true);
