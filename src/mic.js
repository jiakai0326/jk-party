  // ═════════ 🎤 开麦（2026-12 加）：房间里直接讲话 ═════════
  // 走手机直连（PeerJS 的 call）：开麦的人打给房间里每个人，只送声音；听的人接起来、不送东西回去。
  // 两个人都开麦 = 两条各自单向的线。直连不到的人听不到（声音不能绕服务器）。
  const mic = { on: false, stream: null, out: {}, inc: {}, els: {} };
  const micN = () => Object.keys(mic.els).length; // 有几个人开着麦（我听得到的）
  function micAudio(pid, stream) {
    let a = mic.els[pid];
    if (!a) { a = document.createElement('audio'); a.autoplay = true; a.playsInline = true; a.setAttribute('playsinline', ''); a.dataset.mic = pid; a.style.display = 'none'; document.body.appendChild(a); mic.els[pid] = a; }
    a.srcObject = stream; a.play().catch(() => { mic.blocked = true; });
  }
  function micGone(pid, c) {
    if (mic.inc[pid] !== c) return; delete mic.inc[pid];
    const a = mic.els[pid]; if (a) { try { a.srcObject = null; } catch {} a.remove(); delete mic.els[pid]; }
    if (S) render();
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
  function micSync() { // 开着麦：打给还没打到的人；走了的人挂掉
    if (!mic.on || !mic.stream || !p2p.ok || !p2p.peer || p2p.peer.destroyed || !code) return;
    for (const pid of Object.keys(mic.out)) if (!online.has(pid)) { try { mic.out[pid].close(); } catch {} delete mic.out[pid]; }
    for (const pid of p2pPeers()) {
      const c = mic.out[pid]; if (c && (c.open || Date.now() - c._t < 8000)) continue;
      try {
        const call = p2p.peer.call(p2pId(pid), mic.stream, { metadata: { k: 'mic', pid: me.id } }); if (!call) continue;
        call._t = Date.now(); mic.out[pid] = call;
        const gone = () => { if (mic.out[pid] === call) delete mic.out[pid]; };
        call.on('close', gone); call.on('error', gone);
      } catch {}
    }
  }
  function micOff() {
    mic.on = false;
    for (const c of Object.values(mic.out)) { try { c.close(); } catch {} } mic.out = {};
    if (mic.stream) mic.stream.getTracks().forEach(t => t.stop()); mic.stream = null;
  }
  function micReset() { // 换房间：全部挂掉
    micOff();
    for (const [pid, c] of Object.entries(mic.inc)) { try { c.close(); } catch {} micGone(pid, c); }
  }
  async function micToggle() {
    if (mic.on) { micOff(); fx.toast('🎤 关了'); render(true); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fx.toast('这个浏览器不能开麦'); return; }
    if (!p2p.ok) { fx.toast('要等手机直连（房间码旁边有 ⚡）才能开麦'); return; }
    try { mic.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
    catch { fx.toast('没有拿到麦克风（浏览器要允许）'); return; }
    mic.on = true; micSync();
    fx.toast(p2pAll() ? '🎤 开麦了，大家听得到你' : '🎤 开麦了（还没直连到的人听不到）'); render(true);
  }
  // 手机不给自动放声音：随便按一下画面就补放
  document.addEventListener('pointerdown', () => { if (!mic.blocked) return; mic.blocked = false; Object.values(mic.els).forEach(a => a.paused && a.play().catch(() => { mic.blocked = true; })); }, true);
