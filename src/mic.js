  // ═════════ 🎤 开麦（2026-12 加）：房间里直接讲话 ═════════
  // 走手机直连（PeerJS 的 call）：开麦的人打给房间里每个人，只送声音；听的人接起来、不送东西回去。
  // 两个人都开麦 = 两条各自单向的线。直连不到的人：声音经服务器（下面的 MR）。
  // 每一步都有提示（2026-12-15 真手机「按了没反应、别人听不到」之后加）：等麦克风、拿不到的原因、几个人接通、听的人要点一下才有声音。
  // 2026-12-22 第二轮（MV）：谁开着麦 / 谁在讲话一直看得到（头像上的 🎤、上面那排的小牌子）；开麦的人看到谁听不到、为什么；
  //   上面那排的 HTML 不跟着麦变（用 micPaint 直接改 DOM）→ 别人开关麦不会把游戏画面重画。
  const mic = { on: false, busy: false, stream: null, out: {}, inc: {}, els: {}, st: {}, tries: {} };
  // pres：每个人放在「在线名单」里的 {mic 开着麦, au 这台有没有声音（1 有 / 0 还没点过画面 / 2 切去别的画面）, mu 被他静音的人}
  const MV = { pres: {}, talk: {}, wa: {}, gain: {}, vol: store.get('pg.micVol', {}), said: {}, tick: null, n: 0, lvAt: 0, slowAt: 0, key: '', hearK: '', sent: '', sentAt: 0, trT: 0, dirty: false, lvq: 0, an: null, lead: '', sheet: null, shH: '', held: 0, rx: {}, hr: {}, force: {}, hk: '', hkAt: 0, hT: 0, seen0: 0, retry: 0, zero: 0, rev: 0, need: 0, heldAt: 0, askAt: 0, onAt: 0 };
  let micReq = 0; // 每次跟手机要麦都有一个号码：号码过期的（他关了、重新要了）拿到也马上放掉，不会占着麦
  const micStop = s => { if (s) s.getTracks().forEach(t => { t.onended = t.onmute = t.onunmute = null; t.stop(); }); };
  const micIOS = () => !!window.__jkIOS || /iPhone|iPad|iPod/.test(navigator.userAgent || '') || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
  function micOthers() { // 别人里面谁开着麦（名单上写的 + 直连打进来的 + 刚刚经服务器讲过话的）
    const s = new Set();
    for (const k in MV.pres) if (MV.pres[k].mic && k !== me.id && online.has(k)) s.add(k);
    for (const k in mic.els) s.add(k);
    for (const k of micRelayWho()) s.add(k);
    for (const k in MR.here) if (k !== me.id && Date.now() - MR.here[k] < 7000) s.add(k); // 他说「我开着麦」（名单慢 / 掉了也知道）
    return [...s];
  }
  const micN = () => micOthers().length;
  const micAny = () => mic.on || micOthers().length > 0;
  const micInApp = () => /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|WhatsApp|; wv\)/i.test(navigator.userAgent || '');
  const micCtxOk = () => !!(MR.ctx && MR.ctx.state === 'running' && !MR.frozen);
  const micPresV = pid => !!(MV.pres[pid] && MV.pres[pid].v);
  const micMuted = pid => !!(MV.vol[pid] && MV.vol[pid].m);
  const micVolOf = pid => { const p = MV.vol[pid]; return p && p.v != null ? Math.max(0, Math.min(1, p.v)) : 1; };
  function micGainFor(pid) { // 这个人的音量（经服务器的声音、备用路线都过这里）
    const c = MR.ctx; let g = MV.gain[pid];
    if (!g) { g = c.createGain(); g.connect(c.destination); MV.gain[pid] = g; }
    g.gain.value = micMuted(pid) ? 0 : micVolOf(pid);
    return g;
  }
  function micApplyVol(pid) {
    const a = mic.els[pid]; if (a) { a.muted = micMuted(pid) || !!MV.force[pid]; try { a.volume = micVolOf(pid); } catch {} }
    if (MV.gain[pid]) MV.gain[pid].gain.value = micMuted(pid) ? 0 : micVolOf(pid);
  }
  function micDirectLive(pid) { // 直连的声音真的在放（线还通着）
    const a = mic.els[pid]; if (!a || !a.srcObject || MV.force[pid]) return false;
    const x = MV.rx[pid]; if (!x || (!x.noStat && !(x.at && x.pollAt - x.at < 2500))) return false; // 线通着可是没有声音包进来 = 不算（iPhone 会这样）。跟「上一次去看」的时间比，不跟现在比：画面卡住几秒没去看，不算没声音
    const c = mic.inc[pid], pc = c && c.peerConnection, s = pc && pc.iceConnectionState;
    if (pc && s !== 'connected' && s !== 'completed') return false;
    return !a.paused || (!!MV.wa[pid] && micCtxOk());
  }
  function micBlockedWho() { // 这台手机现在听不到谁（要点一下画面）
    const ok = micCtxOk();
    return micOthers().filter(pid => {
      if (micMuted(pid)) return false;
      const a = mic.els[pid];
      if (a && a.srcObject && !MV.force[pid]) return a.paused && !(MV.wa[pid] && ok);
      return !ok;
    });
  }
  function micWaOn(pid) { // 备用路线：<audio> 不肯自己放（iPhone 没按过的 <audio>）→ 直连的声音改从 Web Audio 出来，点过一次画面就够
    const c = MR.ctx, a = mic.els[pid]; if (!c || c.state !== 'running' || !a || !a.srcObject || MV.wa[pid]) return;
    try { const src = c.createMediaStreamSource(a.srcObject); src.connect(micGainFor(pid)); MV.wa[pid] = src; } catch {}
  }
  function micWaOff(pid) { const s = MV.wa[pid]; if (s) { try { s.disconnect(); } catch {} delete MV.wa[pid]; } }
  function micTapBar() { // 手机挡住自动放声音：一条大大的提示；点画面任何地方都会开
    const w = MV.tick ? micBlockedWho() : [];
    let b = document.getElementById('micTap');
    if (!w.length) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'micTap'; b.className = 'mic-tap'; document.body.appendChild(b); }
    const now = Date.now(), tk = w.filter(id => now - (MV.talk[id] || 0) < 1500), show = tk.length ? tk : w;
    const t = `🔊 ${show.slice(0, 2).map(pname).join('、')}${show.length > 2 ? ' 等' : ''} ${tk.length ? '在讲话' : '开着麦'}，点一下就听到`;
    if (b.textContent !== t) b.textContent = t;
  }
  function micAfter() { // 声音的状态可能变了：提示条、名单上的「有没有声音」、画面上的记号
    if (!MV.tick && !document.getElementById('micTap')) return;
    for (const pid in mic.els) { const a = mic.els[pid]; if (a.paused && a.srcObject && !MV.force[pid]) micWaOn(pid); else micWaOff(pid); }
    micHearSend(); micTapBar(); micTrackSoon(); micPaint();
  }
  function micPlayAll() { // 手指碰了画面：能开的声音都开
    micUnlock(); let n = 0;
    for (const a of Object.values(mic.els)) if (a.paused && a.srcObject) { n++; a.play().then(micAfter, () => {}); }
    if (n || document.getElementById('micTap')) setTimeout(micAfter, 300);
  }
  function micDing() { // 有人开麦：很轻的两声
    const c = MR.ctx; if (!c || c.state !== 'running' || sfx.muted) return;
    try { [660, 880].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.09; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.22); }); } catch {}
  }
  function micNotice(pid) { // 「xx 开麦了」只说一次：重连、换路线都不再说；他关了再开才再说
    if (pid === me.id || MV.said[pid]) return;
    MV.said[pid] = Date.now(); window.__micNotes = (window.__micNotes || 0) + 1;
    fx.toast(`🎤 ${pname(pid)} 开麦了`); micDing();
  }
  function micAudio(pid, stream) {
    let a = mic.els[pid];
    if (!a) { a = MR.pool.shift() || document.createElement('audio'); a.playsInline = true; a.setAttribute('playsinline', ''); a.dataset.mic = pid; a.style.display = 'none'; if (!a.parentNode) document.body.appendChild(a); mic.els[pid] = a; }
    a.autoplay = true; a.onplaying = () => { micWaOff(pid); micAfter(); }; a.onpause = () => micAfter();
    micWaOff(pid);
    a.srcObject = stream; micApplyVol(pid); micRxPoll();
    const tk = stream.getAudioTracks()[0]; if (tk) tk.onunmute = () => { if (micIOS()) setTimeout(() => micKickEl(pid), 150); }; // iPhone：声音真的来的时候再放一次，不然会「在播可是没声」
    if (!micPresV(pid)) micNotice(pid); // 新版的人：名单上写了才提示（只一次）；旧版的人没有名单，声音到了就提示
    micKick();
    a.play().then(micAfter, micAfter);
  }
  function micGone(pid, c) {
    if (mic.inc[pid] !== c) return; delete mic.inc[pid];
    micWaOff(pid); delete MV.rx[pid];
    const a = mic.els[pid];
    if (a) { // 按过的 <audio> 留着下次用（iPhone 新的 <audio> 不肯自己放）
      delete mic.els[pid]; a.onplaying = a.onpause = null; a.autoplay = false;
      try { a.pause(); a.srcObject = null; } catch {} delete a.dataset.mic;
      if (MR.pool.length < 6) MR.pool.push(a); else a.remove();
    }
    micKick(); micAfter(); micPaint();
  }
  function micOnCall(c) { // 有人开麦打过来
    const md = c.metadata || {}, pid = md.pid;
    if (md.k !== 'mic' || !pid) { try { c.close(); } catch {} return; }
    const old = mic.inc[pid]; if (old && old !== c) { try { old.close(); } catch {} }
    mic.inc[pid] = c;
    try { c.answer(undefined, md.raw ? undefined : { sdpTransform: micSdp }); } catch {}
    c.on('stream', s => micAudio(pid, s));
    c.on('close', () => micGone(pid, c)); c.on('error', () => micGone(pid, c));
  }
  function micWatch(pid, call) { // 看这条声音线有没有接通
    mic.st[pid] = 'calling';
    let tries = 0;
    const hook = () => {
      const pc = call.peerConnection; if (!pc) { if (++tries < 40) setTimeout(hook, 250); return; }
      const chk = () => {
        if (mic.out[pid] !== call) return; const s = pc.iceConnectionState;
        if (s === 'connected' || s === 'completed') { mic.st[pid] = 'ok'; mic.tries[pid] = 0; call._dAt = call._bk = 0; micRelayNeed(); }
        else if (s === 'failed') { mic.st[pid] = 'fail'; micRelayNeed(); }
        else if (s === 'disconnected' && mic.st[pid] === 'ok') { mic.st[pid] = 'calling'; call._dAt = Date.now(); micRelayNeed(); setTimeout(() => { if (mic.out[pid] === call && call._dAt) micSync(); }, 4200); } // 线断断续续：马上改经服务器，通了再换回来（以前要等到 failed 才换 → 中间没声音）
      };
      pc.addEventListener('iceconnectionstatechange', chk); chk();
    };
    hook();
  }
  const micWait = n => Math.min(30000, 7000 * Math.pow(1.6, n || 0)); // 7 → 11 → 18 → 29 → 30 秒（以前 9 秒一直加到 2 分钟 → 要五六分钟才听到）
  // 声音省着送（2026-12-24，开麦手机烫）：单声道、最多 20 kbps、没讲话的时候几乎不送包（DTX：一秒 2–3 个小包，不是 50 个）。
  // 打的人和接的人都要改：对方「要怎样收」写在他那份 SDP 里，开麦的手机照那个来编码。看不懂的 SDP 就原样送。
  const MIC_FMTP = { usedtx: 1, stereo: 0, 'sprop-stereo': 0, maxaveragebitrate: 20000 };
  function micSdp(sdp) {
    try {
      const m = /a=rtpmap:(\d+) opus\/48000[^\r\n]*/i.exec(sdp); if (!m) return sdp;
      const re = new RegExp('a=fmtp:' + m[1] + ' ([^\\r\\n]*)'), f = re.exec(sdp), kv = {};
      if (f) for (const x of f[1].split(';')) { const i = x.indexOf('='), k = (i < 0 ? x : x.slice(0, i)).trim(); if (k) kv[k] = i < 0 ? null : x.slice(i + 1).trim(); }
      Object.assign(kv, MIC_FMTP);
      const line = 'a=fmtp:' + m[1] + ' ' + Object.keys(kv).map(k => kv[k] == null ? k : k + '=' + kv[k]).join(';');
      return f ? sdp.replace(f[0], line) : sdp.replace(m[0], m[0] + '\r\n' + line);
    } catch { return sdp; }
  }
  function micSync() { // 开着麦：打给还没打到的人；走了的人挂掉
    if (!mic.on || !mic.stream || MV.rev || !p2p.ok || !p2p.peer || p2p.peer.destroyed || !code) return;
    for (const pid of Object.keys(mic.out)) if (!online.has(pid) && !p2pKept(pid)) { try { mic.out[pid].close(); } catch {} delete mic.out[pid]; delete mic.st[pid]; }
    const outs = Object.keys(mic.out);
    for (const pid of p2pPeers()) {
      const c = mic.out[pid], dc = !!(p2p.conns[pid] && p2p.conns[pid].open);
      const early = c && !c.open && mic.st[pid] !== 'ok' && dc && !c._dc && Date.now() - c._t > 1500; // 打的时候对方还没上线好（刚进房间），现在资料线通了：马上再打一次，只一次
      const lost = c && c._dAt && mic.st[pid] !== 'ok' && Date.now() - c._dAt > 4000 && (MV.pres[pid] || {}).au !== 2 && (p2pDead(c) || Date.now() - (MV.netAt || 0) < 20000 || (outs.length > 1 && outs.every(id => mic.st[id] !== 'ok'))); // 2026-12-25：我这台换了网络（网络刚回来，或每一条线同时断）→ 断了 4 秒就重打，不等手机自己判它死（要半分钟，这段时间都经服务器）。只有一个人断（他切去别的 App）先不重打：他回来线会自己通。看到他回来了 4 秒还是断的，才重打（p2pDead）
      const ag = !!c && !early && !lost && !!c._t && mic.st[pid] !== 'ok' && p2pLost(c); // 他回来了重打的那一通 4 秒没有人接：再打一次，只一次，下一轮的时间不变（app.js 的 p2pOnce）
      if (c && !early && !lost && !ag && (mic.st[pid] === 'ok' || c.open || Date.now() - c._t < micWait(mic.tries[pid]))) continue;
      if (c) { if (!early && !ag) mic.tries[pid] = (mic.tries[pid] || 0) + 1; delete mic.out[pid]; try { c.close(); } catch {} } // 上一条没接通：挂掉（以前不挂 → 一直加线、手机烫）
      try {
        const raw = (mic.tries[pid] || 0) >= 2 ? 1 : 0; // 打了两次都不行：可能这台手机不收「省着送」的写法，改成原本的样子打
        const call = p2p.peer.call(p2pId(pid), mic.stream, raw ? { metadata: { k: 'mic', pid: me.id, raw } } : { metadata: { k: 'mic', pid: me.id }, sdpTransform: micSdp }); if (!call) continue;
        call._t = ag ? c._t : Date.now(); call._dc = dc; if (!ag) p2pOnce(call, pid, 2); mic.out[pid] = call; ML.dial++; micWatch(pid, call);
        const gone = () => { if (mic.out[pid] === call) { delete mic.out[pid]; delete mic.st[pid]; } };
        call.on('close', gone); call.on('error', gone);
      } catch {}
    }
    micRelayNeed();
  }
  // ───── 真的听到才算听到（2026-12-23，iPhone「写听到，可是听不到」）─────
  // 听的人每秒看：声音包有没有一直进来、<audio> 的时间有没有在走。结果送回给开麦的人（事件 'h'）：
  //   1 直连听到 · 2 经服务器听到 · 3 还没有声音进来 · 4 手机挡住要点一下 · 5 经服务器听到（这台手机指定要走服务器）· 6 他把你静音
  // 开麦的人：没收到「1」之前一直同时经服务器送 → 直连是假的也不会没声音。
  const micRcv = c => { try { return c._rcv || (c._rcv = c.peerConnection.getReceivers().find(x => x.track && x.track.kind === 'audio')); } catch { return null; } };
  function micRxPoll() {
    const now = Date.now();
    for (const pid in mic.inc) {
      const c = mic.inc[pid], pc = c && c.peerConnection, a = mic.els[pid]; if (!pc) continue;
      let x = MV.rx[pid]; if (!x || x.c !== c) x = MV.rx[pid] = { c, pk: 0, at: 0, pollAt: now, n: 0, ts: -1, ckTs: -1, ct: -1, ctAt: now, kicks: 0, lv: 0, en: 0, du: 0 };
      x.pollAt = now; x.n++;
      if (a && a.srcObject && !a.paused) { if (a.currentTime !== x.ct) { x.ct = a.currentTime; x.ctAt = now; } } else x.ctAt = now;
      const seen = () => { const was = x.at; x.at = Date.now(); if (!was) micAfter(); };
      // 便宜的看法：这条线「最新一个声音包几时到」有没有变（不用问整份统计）。手机肯给、而且对过一次是准的，就 5 次才问一次整份统计
      let cheap = false;
      if (!c._noSync) { try { const r = micRcv(c), s = r && r.getSynchronizationSources && r.getSynchronizationSources()[0]; if (s && s.timestamp != null) { cheap = x.ts !== -1; if (s.timestamp !== x.ts) { x.ts = s.timestamp; seen(); } } } catch { c._noSync = 1; } }
      if (!pc.getStats) { if (!cheap) x.noStat = 1; continue; }
      if (!cheap || c._noLv || x.n % 5 === 1) {
        const ck = cheap && !c._noLv, ts0 = x.ckTs; if (ck) x.ckTs = x.ts;
        pc.getStats().then(st => st.forEach(v => {
          if (v.type !== 'inbound-rtp' || (v.kind || v.mediaType) !== 'audio') return;
          if (v.packetsReceived > x.pk) { const first = !x.pk; x.pk = v.packetsReceived; seen(); if (ck && !first && ts0 !== -1 && x.ts === ts0) c._noSync = 1; } // 包一直进来，可是便宜的看法说没变：这台手机的不准，以后都问整份统计
          if (v.totalAudioEnergy != null) { const dt = v.totalSamplesDuration - x.du; if (dt > 0) x.lv = Math.sqrt(Math.max(0, v.totalAudioEnergy - x.en) / dt); x.en = v.totalAudioEnergy; x.du = v.totalSamplesDuration; }
        }), () => { if (!cheap) x.noStat = 1; });
        window.__micStats = (window.__micStats || 0) + 1;
      }
      if (a && !a.paused && !MV.force[pid] && now - x.at < 2500 && now - x.ctAt > 2500) { // 包有进来，可是播放停住
        x.ctAt = now; if (x.kicks++ < 2) micKickEl(pid); else { MV.force[pid] = 1; micApplyVol(pid); micAfter(); }
      }
    }
  }
  function micKickEl(pid) { // 停一下、重新接上、再放（iPhone 的 <audio> 会「在播可是没声」）
    const a = mic.els[pid]; if (!a || !a.srcObject || MV.force[pid]) return;
    window.__micKicks = (window.__micKicks || 0) + 1;
    try { const t = a.srcObject.getAudioTracks(); a.onpause = null; a.pause(); a.srcObject = new MediaStream(t); a.onpause = () => micAfter(); a.play().then(micAfter, micAfter); } catch {}
  }
  function micHearCode(pid) {
    if (micMuted(pid)) return 6;
    if (micDirectLive(pid)) return 1;
    if (micBlockedWho().includes(pid)) return 4;
    return micCtxOk() && Date.now() - (MR.alive[pid] || 0) < 7000 ? (MV.force[pid] ? 5 : 2) : 3;
  }
  function micHearSend() { // 告诉开麦的人：我这台现在听不听得到。有变才送，没变 5 秒一次
    if (!chan || !MV.tick) return; const o = micOthers(); if (!o.length) return;
    const h = {}; for (const id of o) h[id] = micHearCode(id);
    const k = JSON.stringify(h), now = Date.now(), w = now - MV.hkAt; if (k === MV.hk ? w < 5000 : w < 250) { if (k !== MV.hk && !MV.hT) MV.hT = setTimeout(() => { MV.hT = 0; micHearSend(); }, 260 - w); return; } // 有变可是刚刚才送过：0.25 秒后补送（以前丢掉，等下一秒那轮 → 他听到了，开麦的人还看到「0/1 听到」）
    MV.hk = k; MV.hkAt = now; try { chan.send({ type: 'broadcast', event: 'h', payload: { id: me.id, h } }); } catch {}
  }
  function micHearIn(p) {
    if (!p || !p.id || !p.h || p.id === me.id || !(me.id in p.h)) return;
    p2pBack(p.id); const o = MV.hr[p.id], c = p.h[me.id]; MV.hr[p.id] = { c, at: Date.now(), since: o && o.c === c ? o.since : Date.now() };
    if (mic.on && (!o || o.c !== c)) { micRelayNeed(); micPaint(); micSheetDraw(); }
  }
  const micConf = pid => { const p = MV.pres[pid], h = MV.hr[pid]; if (!h && (!p || p.v < 2)) return null; return h && Date.now() - h.at < 14000 ? h.c : 0; }; // null = 他还是旧版，不会回报
  function micFix() { // 他按「听不到？」：声音通道重做，换另一条路线
    micCtxRebuild(); micUnlock();
    for (const id of micOthers()) { MV.force[id] = MV.force[id] ? 0 : 1; micApplyVol(id); if (!MV.force[id]) { if (MV.rx[id]) MV.rx[id].kicks = 0; micKickEl(id); } }
    fx.toast('🔧 换了一条声音路线，叫他讲一句试试', 3500); setTimeout(micAfter, 300); micSheetDraw();
  }
  function micCtxRebuild() { // iPhone 开 / 关麦会换声音模式，旧的 AudioContext 会变成没声音：换一个新的
    const c = MR.ctx, rel = !!MR.proc; micRelayStop(); micMeterOff();
    for (const id in MV.wa) micWaOff(id);
    MV.gain = {}; MR.next = {}; MR.wl = null; MR.sink = null; MR.frozen = false; MR.ct = -1; MR.badAt = 0; MR.ctx = null; MR.away = 0;
    if (c) { c.onstatechange = null; try { c.close().catch(() => {}); } catch {} }
    const n = micCtx(); if (n && n.state !== 'running') { try { n.resume().then(micAfter, () => {}); } catch {} }
    if (mic.on && mic.stream) { micMeterOn(); if (rel) micRelayNeed(); }
  }
  async function micOpen(q) { // 跟手机要麦：短暂拿不到（上一次还没放掉、声音模式还没换好、别的 App 刚放手）就自己再试，不用他再按
    let err = {};
    for (let i = 0; i < 4; i++) {
      if (i) await new Promise(r => setTimeout(r, [0, 350, 900, 1800][i])); if (q !== micReq) return null;
      try { const s = await micGet(i > 1); if (q === micReq) return s; micStop(s); return null; }
      catch (e) { err = e || {}; if (/^(NotAllowed|Security|NotFound|Type)Error$/.test(err.name)) break; }
    }
    throw err;
  }
  function micMoved() { // 手机的声音路线变了（拿到麦 / 重拿 / 关麦 / 电话打完）：游戏音效换新的，朋友的 <audio> 停一下再放
    if (!micIOS()) return; const t = mic.on && mic.stream && mic.stream.getAudioTracks()[0]; window.__jkCap = !!t && t.readyState === 'live';
    sfx.moved(); clearTimeout(MV.mvT); MV.mvT = setTimeout(() => { for (const id in mic.els) micKickEl(id); }, 400);
  }
  function micDrop() { // 没有人用麦：麦那一条和备用的 <audio> 全部真的停掉、丢掉（它们会一直占着手机的「播放」）
    if (!micIOS() || micAny() || mic.busy) return; const c = MR.ctx; micRelayStop(); micMeterOff();
    for (const a of MR.pool) { try { a.pause(); a.srcObject = null; a.remove(); } catch {} } MR.pool = [];
    MV.gain = {}; MR.next = {}; MR.wl = null; MR.sink = null; MR.frozen = false; MR.ct = -1; MR.badAt = 0; MR.ctx = null;
    if (c) { c.onstatechange = null; try { c.close().catch(() => {}); } catch {} }
  }
  function micSndFix() { if (!micAny()) return; micCtxRebuild(); micUnlock(); for (const id in mic.els) micKickEl(id); } // 「没有声音？」也修听朋友的那一边（要在 click 里面叫）
  async function micRevive() { // 麦断了 / 没声音（切去别的 App、来电话、iPhone 给了死的麦）：自己重拿，按钮一直是开着的
    if (!mic.on || mic.busy || MV.rev) return;
    if (document.hidden) { MV.need = 1; return; } // 人不在这个画面，手机不会给：回来马上拿
    const n = MV.retry; MV.need = 0;
    if (n >= 4) { micOff(); micCard('🎤 手机一直没有给到麦克风', '可能在打电话，或别的 App 用着麦。关掉它，再按一次 🎤。'); micChanged(); return; }
    MV.retry = n + 1; MV.rev = 1; window.__micRefresh = (window.__micRefresh || 0) + 1;
    const q = ++micReq; micStop(mic.stream); micPaint();
    const late = setTimeout(() => { if (q === micReq && MV.rev) { micReq++; MV.rev = 0; micRevive(); } }, 12000 + n * 1500); // 手机一直不回应：放弃这次，再要一次
    await new Promise(r => setTimeout(r, 250 + n * 1500));
    let s = null; if (q === micReq) { micRec(true); try { s = await micOpen(q); } catch {} }
    clearTimeout(late); if (q !== micReq) return; MV.rev = 0;
    if (!s) { if (document.hidden) { MV.need = 1; MV.retry = n; } else micRevive(); return; }
    mic.stream = s; micTrackHook(s); const t = s.getAudioTracks()[0];
    for (const c of Object.values(mic.out)) { try { const z = c.peerConnection.getSenders().find(z => z.track && z.track.kind === 'audio'); if (z) z.replaceTrack(t).catch(() => {}); } catch {} }
    micCtxRebuild(); micMoved(); micSync(); micRelayNeed(); micPaint(); // 重拿麦也会换声音路线：游戏音效和朋友的声音一起换新的（以前只换了麦那一条）
  }
  function micTrackHook(s) { // 手机自己把麦停掉（切去别的 App、来电话、换耳机）：自己拿回来
    const tr = s.getAudioTracks()[0]; MV.seen0 = 0; MV.gotAt = MV.heldAt = Date.now(); if (!tr) return; MV.held = tr.muted ? 1 : 0;
    tr.onended = () => { if (mic.stream === s && mic.on) micRevive(); };
    tr.onmute = () => { if (mic.stream === s) { MV.held = 1; MV.heldAt = Date.now(); micPaint(); micSheetDraw(); } };
    tr.onunmute = () => { if (mic.stream === s) { if (MV.held && Date.now() - MV.heldAt > 700) micMoved(); MV.held = 0; micPaint(); micSheetDraw(); } };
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
  function micHear() { // 开麦的人：现在谁听得到我、谁听不到、为什么
    const r = { ok: [], no: [], relay: 0 }, rel = !!(chan && (MR.proc || MR.starting));
    for (const pid of micRoom()) {
      const pr = MV.pres[pid] || {}, k = micConf(pid), dir = k === null ? mic.st[pid] === 'ok' : k === 1;
      if (k !== null) { // 新版：他的手机亲口说听到才算
        const w = pr.au === 2 ? '切去别的画面了' : k === 6 ? '把你的声音关了' : k === 4 ? '要点一下画面' : k === 1 || k === 2 || k === 5 ? '' : '还在接通';
        if (w) r.no.push([pid, w]); else { r.ok.push(pid); if (!dir) r.relay++; } continue;
      }
      const why = pr.au === 2 ? '切去别的画面了' : pr.au === 0 ? '还没点过画面' : (pr.mu || []).includes(me.id) ? '把你的声音关了' : dir || rel ? '' : '还在接通';
      if (why) r.no.push([pid, why]); else { r.ok.push(pid); if (!dir) r.relay++; }
    }
    return r;
  }
  function micReport() { // 开麦几秒后：说有几个人听得到
    if (!mic.on) return;
    const all = p2pPeers(), ok = all.filter(id => mic.st[id] === 'ok'), h = micHear();
    if (!all.length) fx.toast('🎤 开着，可是房间里没有别人', 3500);
    else if (!MR.proc && ok.length < all.length && !p2p.ok) micCard('🎤 麦开了，可是手机直连连不上', '声音要手机直连才传得过去。换一个网络（Wi-Fi ↔ 流量）再开网页试试。截图这张发给 Claude。');
    else if (!MR.proc && !ok.length) micCard(`🎤 麦开了，可是 0/${all.length} 人接通`, '对方的网络可能挡住了。叫对方换一个网络再开网页。截图这张发给 Claude。');
    else if (!h.no.length) fx.toast(`🎤 开着 · ${all.length} 个人听得到你` + (h.relay ? `（${h.relay} 个直连不上，声音经服务器，慢一点点）` : ''), 4500);
    else fx.toast(`🎤 开着 · ${h.ok.length}/${all.length} 个人听得到你` + (h.relay ? '（有人经服务器）' : '') + '。' + h.no.slice(0, 2).map(([id, w]) => pname(id) + ' ' + w).join('、'), 6000);
  }
  function micRec(on) { // iPhone：开麦要「可以录音」的声音模式；关了换回「只播放」（静音键开着也有游戏声音）
    const was = !!window.__jkRec; window.__jkRec = on; if (on) sfx.quiet();
    try { if (navigator.audioSession) navigator.audioSession.type = on ? 'play-and-record' : 'playback'; } catch {}
    if (micIOS() && was !== !!on) sfx.stale(); // 游戏音效那一条也会跟着变没声音
  }
  async function micGet(plain) { // plain = 什么都不挑，给麦就好（有些手机不肯照要求给）
    const opt = plain ? { audio: true, video: false } : { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }, video: false };
    try { return await navigator.mediaDevices.getUserMedia(opt); }
    catch (e) { // 声音模式还没换过来：换成 play-and-record 再试一次
      if (!e || e.name !== 'InvalidStateError' || !navigator.audioSession) throw e;
      try { navigator.audioSession.type = 'auto'; } catch {}
      await new Promise(r => setTimeout(r, 300));
      return navigator.mediaDevices.getUserMedia(opt);
    }
  }
  function micMeterOn() { // 自己的麦有没有收到声音（🎤 按钮下面那条）
    const c = micCtx(); if (!c || !mic.stream || MV.an) return;
    try { const src = c.createMediaStreamSource(mic.stream), an = c.createAnalyser(), z = c.createGain(); an.fftSize = 256; z.gain.value = 0; src.connect(an); an.connect(z); z.connect(c.destination); MV.an = { src, an, z, buf: new Uint8Array(256) }; } catch {}
  }
  function micMeterOff() { const m = MV.an; if (m) { try { m.src.disconnect(); m.an.disconnect(); m.z.disconnect(); } catch {} MV.an = null; } MV.lvq = 0; }
  function micAnLevel(m) { m.an.getByteTimeDomainData(m.buf); let e = 0; for (let i = 0; i < m.buf.length; i++) { const v = (m.buf[i] - 128) / 128; e += v * v; } return Math.sqrt(e / m.buf.length); }
  function micInLevel(pid) { // 直连进来的声音有多大（先问手机收到的包；问不到才自己量）
    const c = mic.inc[pid], pc = c && c.peerConnection; if (!pc) return 0;
    try {
      const r = micRcv(c);
      if (r && r.getSynchronizationSources && !c._noLv) { const s = r.getSynchronizationSources()[0]; if (!s) return 0; if (s.audioLevel != null) return s.audioLevel; c._noLv = 1; }
      return (MV.rx[pid] || {}).lv || 0; // Safari 没给音量：用每秒的统计（以前把对方的声音接进 Web Audio 来量，iPhone 会因此没声音）
    } catch { return 0; }
  }
  function micOff() {
    mic.on = false; micReq++; mic.busy = false; MV.rev = MV.need = MV.retry = MV.zero = 0; try { sessionStorage.removeItem('pg.micOn'); } catch {} micRelayStop(); micMeterOff(); MV.held = 0; MV.hr = {};
    for (const c of Object.values(mic.out)) { try { c.close(); } catch {} } mic.out = {}; mic.st = {}; mic.tries = {};
    if (mic.stream) mic.stream.getTracks().forEach(t => { t.onended = t.onmute = t.onunmute = null; t.stop(); });
    const had = !!mic.stream; if (had) micHere(0); mic.stream = null; micRec(false); // 先停麦，再换声音模式（倒过来 iPhone 会卡住）
    if (had && micIOS()) { micCtxRebuild(); micMoved(); }
  }
  function micChanged() { micTrackSoon(1); micKick(); micFlag(); micPaint(); micSheetDraw(); } // 我开 / 关了麦
  function micReset() { // 换房间：全部挂掉
    micOff();
    for (const [pid, c] of Object.entries(mic.inc)) { try { c.close(); } catch {} micGone(pid, c); }
    MV.pres = {}; MV.said = {}; MV.talk = {}; MV.sent = ''; MR.last = {}; MR.alive = {}; MR.here = {}; MV.rx = {}; MV.hr = {}; MV.force = {}; MV.hk = '';
    micSheetX(); micKick(); micTapBar(); micPaint();
  }
  async function micToggle() {
    micPlayAll(); // 按 🎤 也算点了一下：顺便把听不到的声音放出来
    if (mic.busy) { if (Date.now() - MV.askAt < 12000) { fx.toast('🎤 还在等手机给麦克风…'); return; } micReq++; mic.busy = false; } // 等太久了再按：重新要一次
    if (mic.on) { if (Date.now() - MV.onAt < 900 && MV.onAt - MV.askAt > 700) return; /* 等得久、多按了一下，刚好开好：不关 */ micOff(); fx.toast('🎤 关了'); micChanged(); return; }
    const inApp = micInApp() ? '。你是在 WhatsApp / FB 里面开的网页：按右上角 ⋯ 用 Safari / Chrome 打开再试' : '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { micCard('这个浏览器不能开麦' + (inApp || '，用 Safari / Chrome 开'), '截图这张发给 Claude。'); return; }
    const q = ++micReq, c0 = document.getElementById('micCard'); if (c0) c0.remove();
    mic.busy = true; MV.askAt = Date.now(); micRec(true); micPaint(); fx.toast('🎤 等手机给麦克风…（有问就按「允许」）', 10000);
    const slow = setTimeout(() => { if (q === micReq && mic.busy) micCard('🎤 等了 12 秒手机都没给麦克风' + inApp, '有跳出来问就按「允许」，按了会自己开。没有问的话，再按一次 🎤。'); }, 12000); // 不放弃：他慢慢才按「允许」也会开
    let s = null, err = null;
    try { s = await micOpen(q); } catch (e) { err = e || {}; }
    clearTimeout(slow); if (q !== micReq) return; mic.busy = false;
    if (!s) {
      micRec(false); micPaint(); const n = err && err.name || ''; fx.toast('🎤 开不了麦', 1500);
      micCard(n === 'NotAllowedError' || n === 'SecurityError' ? '🎤 手机不给麦克风：去浏览器设置，把这个网站的麦克风改成「允许」，再重新开网页' + inApp
        : n === 'NotFoundError' ? '🎤 找不到麦克风' : n === 'NotReadableError' ? '🎤 麦克风被别的 App 用着（例如在打电话），关掉再试'
        : '🎤 开不了麦（' + (n || '不知道原因') + '）' + inApp, '截图这张发给 Claude。' + (err && err.message ? '（' + String(err.message).slice(0, 80) + '）' : ''));
      return;
    }
    const cd = document.getElementById('micCard'); if (cd) cd.remove();
    mic.stream = s; mic.on = true; MV.onAt = Date.now();
    MV.retry = MV.zero = 0; MV.hr = {}; micTrackHook(s);
    if (micIOS()) { micCtxRebuild(); micMoved(); } // 开麦换了声音模式：别人的声音重新放
    p2p.tries = {}; p2p.dial = {}; micHere(1); micMeterOn(); try { p2pDial(); } catch {} micSync(); micRelayNeed(); // 直连还没好也没关系：连好的时候 p2pDial 会再叫 micSync
    fx.toast(p2p.ok ? '🎤 开麦了，在接通…' : '🎤 开麦了，等手机直连好就接通…'); micChanged();
    setTimeout(micReport, 6000);
  }
  // 开着麦的时候网页重新载入（手机清内存、他按重新整理）：两分钟内回到同一个房间，碰一下画面就自己开回来。手机还要再问的话就不自己开
  let micBack = null; try { micBack = JSON.parse(sessionStorage.getItem('pg.micOn')); sessionStorage.removeItem('pg.micOn'); } catch {}
  window.addEventListener('pagehide', () => { if (mic.on) try { sessionStorage.setItem('pg.micOn', JSON.stringify({ code, at: Date.now() })); } catch {} });
  document.addEventListener('click', async e => {
    const b = micBack; if (!b || !code) return; micBack = null;
    if (b.code !== code || Date.now() - b.at > 120000 || mic.on || mic.busy || (e.target && e.target.closest && e.target.closest('#micBtn'))) return;
    try { if ((await navigator.permissions.query({ name: 'microphone' })).state === 'granted' && !mic.on && !mic.busy) micToggle(); } catch {}
  }, true);
  // 手机不给自动放声音：随便按一下画面就补放。iPhone 要「手指放开」那一下才算，所以放开（touchend / click）的时候也要再放一次，不只是按下去
  ['touchend', 'click', 'keydown', 'pointerdown'].forEach(ev => document.addEventListener(ev, () => micPlayAll(), true));
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#micChip')) micSheet(); });

  // ───── 名单（presence）：谁开着麦、这台手机有没有声音。很少送：只有变了才送，最快两秒一次 ─────
  function micMeta0() { return { at: Date.now(), v: 2, gv: 5, /* 5 = 看得懂勾勾乐小组赛一格三个人（g.lg.rs）；4 = 第一版小组赛 */ nt: 1, /* 看得懂搬家夜班（g_move_n.js），旧版没有这个 */ pg: p2pPg, mic: mic.on ? 1 : 0, au: micAu(), mu: Object.keys(MV.vol).filter(k => MV.vol[k].m && online.has(k)) }; }
  const micMetaKey = m => m.mic + '|' + m.au + '|' + m.mu.join();
  function micAu() { // 1 有声音 / 0 还没点过画面 / 2 切去别的画面了
    if (document.hidden) return 2;
    if (MR.ctx && micAny()) return micCtxOk() && !micBlockedWho().length ? 1 : 0;
    const ua = navigator.userActivation; return ua && ua.hasBeenActive ? 1 : 0;
  }
  function micMeta() { const m = micMeta0(); MV.sent = micMetaKey(m); MV.sentAt = Date.now(); return m; } // 进房间的时候放上去
  function micTrackSoon(now) {
    if (MV.trT || !chan) return;
    MV.trT = setTimeout(() => {
      MV.trT = 0; if (!chan) return;
      const m = micMeta0(), k = micMetaKey(m); if (k === MV.sent) return;
      MV.sent = k; MV.sentAt = Date.now(); window.__micTracks = (window.__micTracks || 0) + 1;
      try { chan.track(m); } catch {}
    }, now ? 0 : Math.max(500, MV.sentAt + 2000 - Date.now()));
  }
  function micPres(ps) { // 名单变了
    const now = {}, bk = [];
    for (const k in ps || {}) {
      const a = ps[k], m = (Array.isArray(a) && a[a.length - 1]) || {};
      now[k] = { mic: m.mic ? 1 : 0, au: m.au, mu: Array.isArray(m.mu) ? m.mu : [], v: +m.v || 0, pg: m.pg, at: m.at }; if (k !== me.id && (MV.pres[k] || {}).at !== m.at) bk.push(k);
      if (!m.mic) delete MV.force[k];
      if (k !== me.id) { if (m.mic) micNotice(k); else if (m.v) delete MV.said[k]; } // 他明明白白关了麦：下次开再提示
    }
    MV.pres = now; bk.forEach(p2pBack); /* 他重新放上名单 = 他在：断着的线可以准备重打 */ micKick(); micPaint(); micSheetDraw();
  }
  // ───── 每秒 5 次看一下谁在讲话；没有人开麦就完全不跑 ─────
  // 2026-12-24：慢的那部分（约一秒一次）看时钟，不数次数：游戏很卡的时候这个钟会慢，以前一慢就以为「直连没声音」→ 全部人改经服务器 → 更卡。
  function micKick() {
    const any = micAny();
    if (any && !MV.tick) {
      const c = micCtx(); if (c && c.state !== 'running') { try { c.resume().catch(() => {}); } catch {} }
      MV.n = 0; MV.slowAt = 0; MV.tick = setInterval(micTick, MIC_TICK); micTrackSoon();
    } else if (!any && MV.tick) { if (micIOS() && MR.ctx && MR.ctx.state !== 'closed') MR.ctx.suspend().catch(() => {}); /* 没人用麦了：停着，下次有人开麦再叫醒 */ clearInterval(MV.tick); MV.tick = null; MV.talk = {}; MV.key = ''; micTapBar(); micPaint(); micSheetDraw(); }
    micFlag();
  }
  const MIC_TICK = 200, MIC_TALK = 700; // 0.2 秒看一次；讲话的记号亮 0.7 秒（量得比较疏，亮久一点才不会闪）
  function micFlag() { // 告诉画面那边（画质自动调）：0 没有人开麦 · 1 别人开着、这台只听 · 2 这台自己开着麦。window.__jkMicN = 这台现在几条声音线
    const lv = mic.on ? 2 : micOthers().length ? 1 : 0, n = lv ? Object.keys(mic.out).length + Object.keys(mic.inc).length : 0;
    window.__jkMicN = n; if (window.__jkMic === lv) return; window.__jkMic = lv;
    try { window.dispatchEvent(new CustomEvent('jkmic', { detail: { level: lv, n } })); } catch {}
  }
  function micDeadCheck() { // 拿到麦之后 4 秒，一个声音数字都没有（全是 0）= 麦是死的
    const m = MV.an, c = MR.ctx; if (!m || !micCtxOk() || MV.held || MV.rev) { MV.gotAt = Date.now(); return; }
    if (!m.f) m.f = new Float32Array(m.an.fftSize); m.an.getFloatTimeDomainData(m.f);
    if (m.f.some(v => v !== 0)) { MV.seen0 = 1; return; }
    if (Date.now() - MV.gotAt <= 4000 || c.currentTime <= 1) return;
    if (MV.zero++ < 2) micRevive(); else { MV.seen0 = 1; fx.toast('🎤 收不到你的声音：讲一句试试，不行就关掉再开', 5000); } // 房间太安静也会这样，所以不关他的麦
  }
  // 自动记录（跟 🔈 声音 那个一样，他说不要截图）：开着麦、房间里有别人满 60 秒存一行，10 分钟再一行。写几个人直连、几个经服务器、听不到多久、房间的线断几次。
  // 为什么：直连不通的人多会撞到 Supabase 免费版一秒 100 条，只有真的手机才知道有没有。没有名字、没有个人资料；一次开页面最多 2 行；存不到就算了
  const ML = { n: 0, t: 0, at: 0, d0: 0, max: 0, rMax: 0, r: 0, no: 0, noMax: 0, late: [60, 600], go: {}, come: {}, dial: 0 };
  // 两台讲的不一样（2026-12-29 真手机：iPhone 从头到尾经服务器、Android 几乎没有），一句「经服务器」看不出是哪一段坏：再记每个方向几秒是什么情况。只有状态的字，没有名字、网址、IP
  const ML_ST = { ok: '通', calling: '在接', fail: '不通' }, ML_C = { 0: '没回报', 1: '他直连听到', 2: '他经服务器听到', 3: '他没收到声音', 4: '他要点一下', 5: '他换了路线', 6: '他静音' };
  const micGoWhy = id => { const k = micConf(id); return `线${ML_ST[mic.st[id]] || '没打'} ${k === null ? '旧版' : ML_C[k] || '?'}`; }; // 我的声音去他那里
  function micComeWhy(id) { // 他的声音来我这里：不是直连就写卡在哪一段
    if (micMuted(id)) return '静音'; if (micDirectLive(id)) return '直连';
    const c = mic.inc[id], a = mic.els[id], x = MV.rx[id], s = c && c.peerConnection && c.peerConnection.iceConnectionState;
    return MV.force[id] ? '换了路线' : !c ? '他没打来' : s && s !== 'connected' && s !== 'completed' ? '线' + s : !a || !a.srcObject ? '线通没有声音轨' : !x || (!x.noStat && !x.at) ? '线通没有声音包' : !x.noStat && x.pollAt - x.at >= 2500 ? '声音包停了' : '有包没在播';
  }
  const mlTop = o => Object.keys(o).sort((a, b) => o[b] - o[a]).slice(0, 4).map(k => `${k} ${Math.round(o[k])}`).join('、') || '没有';
  function micLog(h) {
    const now = Date.now(), dt = Math.min(3, (now - ML.at) / 1000), all = p2pPeers().length; if (!ML.at) ML.d0 = p2p.drop || 0; const first = !ML.at || now - ML.at > 5000; ML.at = now;
    if (first || !all || ML.n >= ML.late.length) return;
    ML.t += dt; ML.max = Math.max(ML.max, all + 1); ML.rMax = Math.max(ML.rMax, h.relay); if (h.relay) ML.r += dt;
    for (const id of p2pPeers()) { const g = micGoWhy(id); ML.go[g] = (ML.go[g] || 0) + dt; if (mic.inc[id] || micOthers().includes(id)) { const w = micComeWhy(id); ML.come[w] = (ML.come[w] || 0) + dt; } }
    if (h.no.some(x => x[1] === '还在接通')) { ML.no += dt; ML.noMax = Math.max(ML.noMax, ML.no); } else ML.no = 0; // 只算「接不通」，不算他自己静音 / 切出去
    if (ML.t < ML.late[ML.n]) return; ML.n++;
    try {
      const u = navigator.userAgent || '', os = /iP(hone|ad|od)/.test(u) ? 'iOS' : /Android/.test(u) ? 'Android' : 'PC';
      const msg = `开麦 ${Math.round(ML.t)} 秒 · 最多 ${ML.max} 人 · 经服务器最多 ${ML.rMax} 人、共 ${Math.round(ML.r)} 秒 · 有人听不到最久 ${Math.round(ML.noMax)} 秒 · 房间的线断 ${(p2p.drop || 0) - ML.d0} 次 · ${os} · v${APP_V} · ${S ? (S.phase === 'lobby' ? '大厅' : (GAMES[S.game] || {}).name || S.game) : '首页'} · 我去（每人几秒）：${mlTop(ML.go)} · 他来：${mlTop(ML.come)} · 打了 ${ML.dial} 次`.slice(0, 900);
      sb.from('party_feedback').insert({ msg, game: '🎤 麦', name: '自动' }).then(() => {}, () => {});
    } catch {}
  }
  function micTick() {
    const now = Date.now(), hid = document.hidden; MV.n++; window.__micTicks = (window.__micTicks || 0) + 1;
    if (mic.on && MV.an) {
      const lv = micAnLevel(MV.an); if (!MV.seen0) micDeadCheck(); if (lv > 0.012) MV.talk[me.id] = now;
      const r = Math.min(1, lv * 5), q = now - (MV.talk[me.id] || 0) >= 3000 ? 0 : MV.lvq && Math.abs(r - MV.lvq) < 0.08 ? MV.lvq : Math.max(0.1, Math.round(r * 10) / 10); // 跟「讲话灯」同一条线（0.012）就亮，静 3 秒才灭；差一点点不改。以前房间的杂音让它在 0 和 1 格之间一直跳，静静的大厅一秒重画三十几次（2026-12-26 量过）
      if (q !== MV.lvq && !hid) { MV.lvq = q; const b = document.getElementById('micBtn'); if (b) b.style.setProperty('--lv', q); }
    }
    if (now - MV.lvAt >= 300) { MV.lvAt = now; for (const pid in mic.inc) if (micInLevel(pid) > 0.015) MV.talk[pid] = now; } // 一秒 2–3 次就够：问一次音量，主线程要停下来等声音那条线回答（8 个人的时候以前一秒问 50 次）。看时钟，不数次数：卡的时候才不会漏掉
    const slow = now - MV.slowAt >= 900;
    if (slow) {
      MV.slowAt = now;
      if (!micAny()) return micKick();
      const c = MR.ctx; if (c && c.state === 'running') { const f = c.currentTime === MR.ct; MR.ct = c.currentTime; MR.frozen = f; if (f && mic.on) micCtxRebuild(); } // 说在跑可是时间不动
      micRxPoll(); micAfter();
      if (mic.on && !MV.rev) { if (MV.need || (MV.held && now - MV.heldAt > 3500)) micRevive(); else if (MV.seen0 && !MV.held && now - MV.gotAt > 10000) MV.retry = MV.zero = 0; } // 被手机停住太久：自己拿回来
      if (mic.on) { if (now - MR.hereAt > 3000) micHere(1); micRelayNeed(); micRedial(); const h = micHear(); MV.hearK = h.ok.length + '/' + h.no.map(x => x.join(':')).join(); micLog(h); } else MV.hearK = '';
      micFlag();
    }
    if (hid) return; // 切去别的画面：不用画
    const o = micOthers(), key = (mic.on ? 1 : 0) + '|' + MV.held + '|' + o.join() + '|' + [me.id, ...o].filter(id => now - (MV.talk[id] || 0) < MIC_TALK).join() + '|' + MV.hearK;
    if (key !== MV.key) { MV.key = key; micPaint(); }
    if (slow && MV.sheet) micSheetDraw();
  }
  function micRedial() { // 直连说通了，可是对方 20 秒都只收到服务器那份：这条线是假的，挂掉重打（越等越久）
    for (const pid in mic.out) { const h = MV.hr[pid]; if (mic.st[pid] !== 'ok' || !h || (h.c !== 2 && h.c !== 3) || Date.now() - h.since < 20000 * (1 + (mic.tries[pid] || 0))) continue;
      const c = mic.out[pid], n = (mic.tries[pid] || 0) + 1; delete mic.out[pid]; delete mic.st[pid]; mic.tries[pid] = n; h.since = Date.now(); try { c.close(); } catch {} }
  }
  function micChipText() {
    const o = micOthers(), now = Date.now();
    if (mic.on) { const h = micHear(), all = h.ok.length + h.no.length; return (all ? (h.no.length ? `${h.ok.length}/${all} 听到` : `${all} 人听到`) : '🎤 没别人') + (o.length ? ` · 🎤${o.length}` : ''); }
    let lead = o.filter(id => now - (MV.talk[id] || 0) < MIC_TALK).sort((a, b) => MV.talk[b] - MV.talk[a])[0];
    if (!lead) lead = o.includes(MV.lead) ? MV.lead : o[0];
    MV.lead = lead;
    return `🎤 ${pname(lead)}${o.length > 1 ? ' +' + (o.length - 1) : ''}`;
  }
  function micPaint() { // 直接改画面上的记号（不重画页面）：🎤 按钮、小牌子、头像上的 🎤
    const any = micAny(), wait = mic.busy || !!MV.rev; if (!any && !wait && !MV.dirty) return; MV.dirty = any || wait;
    const now = Date.now(), on = new Set(micOthers()), talk = id => now - (MV.talk[id] || 0) < MIC_TALK; if (mic.on) on.add(me.id);
    const btn = document.getElementById('micBtn');
    if (btn) { btn.classList.toggle('on', mic.on); btn.classList.toggle('held', !!MV.held); btn.classList.toggle('wait', wait); btn.style.setProperty('--lv', mic.on ? MV.lvq : 0); }
    const chip = document.getElementById('micChip');
    if (chip) {
      const t = any ? micChipText() : ''; if (chip.textContent !== t) chip.textContent = t;
      chip.hidden = !any; chip.classList.toggle('talk', [...on].some(id => id !== me.id && talk(id)));
      chip.classList.toggle('warn', mic.on && micHear().no.length > 0);
    }
    document.querySelectorAll('[data-mv]').forEach(e => {
      const id = e.dataset.mv, o = on.has(id), t = o && talk(id);
      if (e.classList.contains('mv-on') !== o) e.classList.toggle('mv-on', o);
      if (e.classList.contains('mv-talk') !== t) e.classList.toggle('mv-talk', t);
    });
  }
  // ───── 小牌子按下去：每个人的状态、这台手机上的静音 / 音量、直连还是经服务器 ─────
  function micSheetX() { if (MV.sheet) { MV.sheet.remove(); MV.sheet = null; } }
  function micVolSet(id, quiet) { store.set('pg.micVol', MV.vol); micApplyVol(id); if (!quiet) { micTrackSoon(); micSheetDraw(); micAfter(); } }
  function micSheet() {
    if (MV.sheet) return micSheetX();
    const bg = document.createElement('div'); bg.className = 'sheetbg'; bg.id = 'micSh'; bg.innerHTML = '<div class="sheet mic-sh" id="micShBox"></div>';
    document.body.appendChild(bg); MV.sheet = bg; MV.shH = '';
    bg.addEventListener('click', e => {
      const t = e.target; if (t === bg || t.closest('[data-mx]')) return micSheetX(); if (t.closest('[data-mf]')) return micFix();
      const m = t.closest('[data-mm]'); if (m) { const id = m.dataset.mm, p = MV.vol[id] || (MV.vol[id] = {}); p.m = p.m ? 0 : 1; micVolSet(id); }
    });
    bg.addEventListener('pointerdown', e => { MV.pull = e.target.type === 'range' ? 1 : 0; });
    bg.addEventListener('input', e => { const t = e.target, id = t.dataset && t.dataset.mvv; if (id) { (MV.vol[id] || (MV.vol[id] = {})).v = +t.value / 100; micVolSet(id, 1); } });
    micSheetDraw();
  }
  for (const k of ['pointerup', 'pointercancel']) window.addEventListener(k, () => { MV.pull = 0; }, { capture: true, passive: true });
  function micSheetDraw() { if (MV.sheet) shCalm('mic', micSheetGo); } // 手指按着里面的按钮、别人刚好开关麦：等放开、按到了才换（shell.js）
  function micSheetGo() {
    if (!MV.sheet) return;
    const h = micSheetHTML(); if (h === MV.shH) return;
    if (MV.pull && MV.shH) return; // 手指 / 滑鼠正拉着音量：先不要重画，放开再画（以前看「选着哪一格」：手指拉不会选着，拉到一半就断；滑鼠拉完一直选着，单就不再更新）
    MV.shH = h; MV.sheet.firstChild.innerHTML = h; micPaint();
  }
  function micSheetHTML() {
    const o = micOthers();
    if (MV.volOK == null) { try { const t = document.createElement('audio'); t.volume = 0.5; MV.volOK = t.volume === 0.5; } catch { MV.volOK = false; } } // iPhone 的 <audio> 不能调音量
    let h = '<div class="mic-shh"><b>🎤 谁开着麦</b><button class="ib" data-mx aria-label="关">✕</button></div>';
    if (mic.on) {
      const r = micHear(), all = r.ok.length + r.no.length;
      h += `<div class="mic-me"><b>你开着麦</b><span>${all ? `现在 ${r.ok.length}/${all} 个人听得到你` : '房间里没有别人'}${r.relay ? `（${r.relay} 个经服务器，慢一点点）` : ''}</span>${r.no.map(([id, why]) => `<i>${esc(pname(id))} ${why}</i>`).join('')}${MV.held ? '<i>手机暂时停了你的麦，回到这个画面就好</i>' : ''}</div>`;
    }
    if (micBlockedWho().length) h += '<div class="mic-warn">🔊 这台手机还没开声音：随便点一下画面就听到</div>';
    h += o.map(id => {
      const m = micMuted(id), dir = micDirectLive(id) || (mic.els[id] && !micRelayWho().includes(id));
      return `<div class="mic-row">${avatar(id)}<div class="mic-rn"><b>${esc(pname(id))}</b><small>开着麦 · ${dir ? '直连' : '经服务器'}</small></div>${MV.volOK || !mic.els[id] ? `<input type="range" min="0" max="100" step="5" value="${Math.round(micVolOf(id) * 100)}" data-mvv="${esc(id)}" aria-label="音量"${m ? ' disabled' : ''}>` : ''}<button class="pill ${m ? 'on' : ''}" data-mm="${esc(id)}">${m ? '🔇 关着' : '🔊 听着'}</button></div>`;
    }).join('');
    if (!o.length && !mic.on) h += '<p class="hint">现在没有人开麦。按上面的 🎤 就可以讲话，再按一次关掉。</p>';
    else if (o.length) h += '<button class="btn ghost" data-mf>🔧 听不到？按这里换路线</button><p class="hint">头像亮绿圈 = 正在讲话。「关着」只是这台手机不听他，别人照样听到。</p>';
    return h;
  }
  // ───── 回到这个画面（切 App、锁屏、来电话之后）：声音自己接回去 ─────
  function micWake() {
    if (!micAny()) return;
    if (document.hidden) { if (micIOS() && MR.ctx) { MR.away = 1; if (!mic.on && MR.ctx.state === 'running') MR.ctx.suspend().catch(() => {}); } micTrackSoon(1); return; } // iPhone：在后面还开着的声音引擎，回来会「说在跑、时间也在走，可是没声」（跟游戏音效同一个毛病）→ 只是听的人走之前先停，回来第一次碰画面换新的
    const c = MR.ctx; if (c && c.state !== 'running') { try { c.resume().then(micAfter, () => {}); } catch {} }
    for (const a of Object.values(mic.els)) if (a.paused && a.srcObject) a.play().then(micAfter, () => {});
    if (mic.on && mic.stream) {
      const t = mic.stream.getAudioTracks()[0];
      if (!t || t.readyState === 'ended' || MV.need) micRevive(); else micSync();
    }
    setTimeout(micAfter, 400);
  }
  window.addEventListener('online', () => { MV.netAt = Date.now(); if (mic.on) setTimeout(() => { try { p2pDial(); } catch {} micRelayNeed(); }, 400); }); // 网络回来（换了 Wi-Fi / 流量）：马上再打，不等 4 秒那一轮
  document.addEventListener('visibilitychange', micWake); window.addEventListener('pageshow', micWake); window.addEventListener('focus', micWake);

  // ───── 🎤 直连不上：声音改走服务器（2026-12-22，他说「一直卡 mic」——截图 ⚡没有、0/1 人接通：两台手机的网络互相挡住）─────
  // 开麦的人：每 0.2 秒把讲话（12kHz、μ-law 8 位，约 3.2KB）送去房间频道的 'v'，只送给「还没直连接通」的人；太小声（没在讲）就不送，省服务器额度。
  // 听的人：Web Audio 排队播放（先缓冲 0.18 秒）。第一次点画面就解锁声音，之后别人讲话直接听到，不用再按「点这里听」。
  // 有直连的声音就不放服务器那份（不会听到两次）。
  const MR = { ctx: null, src: null, proc: null, mute: null, sink: null, buf: [], acc: 0, cnt: 0, sum: 0, hang: 0, q: Math.floor(Math.random() * 1e9), next: {}, seen: {}, last: {}, alive: {}, here: {}, hereAt: 0, ct: -1, frozen: false, badAt: 0, kaAt: 0, warned: {}, pool: [] };
  const MR_SR = 12000, MR_N = 2400, MR_OUT = 24000; // 0.2 秒一包
  const micRelayWho = () => Object.keys(MR.last).filter(pid => Date.now() - MR.last[pid] < 4000 && (online.has(pid) || Date.now() - (MR.here[pid] || 0) < 7000));
  const micRoom = () => [...new Set([...p2pPeers(), ...Object.keys(MV.hr).filter(id => Date.now() - MV.hr[id].at < 14000)])]; // 名单上的人 + 刚刚回报过的人（iPhone 重连时名单会漏人）
  const micRelayTo = () => micRoom().filter(id => { const k = micConf(id); return k !== 6 && (mic.st[id] !== 'ok' || (k !== null && k !== 1)); });
  function micCtx() {
    if (!MR.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { MR.ctx = new C(); } catch { return null; }
      MR.ctx.onstatechange = () => { // 被系统停掉（锁屏、来电话）：人还在这个画面就自己叫醒
        const c = MR.ctx; if (c.state !== 'running' && !document.hidden && micAny() && !MR.waking) { MR.waking = 1; setTimeout(() => { MR.waking = 0; }, 3000); try { c.resume().catch(() => {}); } catch {} }
        micAfter();
      };
    }
    return MR.ctx;
  }
  function micUnlock() { // 手指碰画面的时候叫：Web Audio 开起来 + 准备几个「按过」的 <audio>（iPhone 之后才肯自己放）
    if (micIOS() && !micAny() && !mic.busy) return; // iPhone：没有人用麦就完全不碰麦这一套（以前一碰画面就多开一个 AudioContext + 4 个 <audio>，一直开着：发烫，也可能把游戏声音弄没）。有人开麦之后，碰一下画面就开
    let c = micCtx(); if (!c) return;
    if (MR.away && !document.hidden) { micCtxRebuild(); c = MR.ctx; if (!c) return; } // 切出去回来：旧的那条可能已经没声音，看不出来，直接换
    if (!micCtxOk()) { if (MR.frozen || (MR.badAt && Date.now() - MR.badAt > 1200)) { /* 已经量到时间不动：第一下就换，不用他再点一次 */ micCtxRebuild(); c = MR.ctx; } else if (!MR.badAt) MR.badAt = Date.now(); } else MR.badAt = 0; // 点了还是叫不醒：换新的
    if (!c) return;
    if (c.state !== 'running') { try { c.resume().then(micAfter, () => {}); } catch {} try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch {} }
    // iPhone 手指按下去（pointerdown）那一刻不算数，play() 会被拒：放开的时候（touchend / click）要再按一次，不然这几个都是「没按过」的
    const press = a => { const pr = a.play(); if (pr && pr.then) pr.then(() => { a._no = 0; if (MR.pool.includes(a)) a.pause(); }, () => { a._no = 1; }); };
    for (const a of MR.pool) if (a._no && a.srcObject) try { press(a); } catch {}
    if (MR.pool.length < 4 && c.createMediaStreamDestination) {
      try {
        const d = MR.sink || (MR.sink = c.createMediaStreamDestination());
        while (MR.pool.length < 4) {
          const a = document.createElement('audio'); a.playsInline = true; a.setAttribute('playsinline', ''); a.style.display = 'none'; a.srcObject = d.stream; document.body.appendChild(a);
          MR.pool.push(a); press(a);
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
    const tok = MR.starting = {}, end = () => { if (MR.starting === tok) MR.starting = false; }; // 每次一个号码：上一次卡住不会挡住这一次
    try { c.resume(); } catch {}
    try {
      const src0 = MR.src = c.createMediaStreamSource(mic.stream); MR.mute = c.createGain(); MR.mute.gain.value = 0;
      let node = null;
      if (c.audioWorklet && window.AudioWorkletNode && !MR.noWl) {
        try {
          if (!MR.wl) { const u = URL.createObjectURL(new Blob([MR_WL], { type: 'application/javascript' })); MR.wl = c.audioWorklet.addModule(u); }
          let late = 0; await Promise.race([MR.wl, new Promise((_, no) => { late = setTimeout(() => { if (MR.src === src0) MR.noWl = 1; no(1); }, 2500); })]).finally(() => clearTimeout(late)); if (!mic.on || MR.src !== src0) throw 0; // 2.5 秒都没回应：改用旧的做法，不可以一直等
          node = new AudioWorkletNode(c, 'jk-mic', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
          node.port.onmessage = e => micRelaySend(e.data); MR.kind = 'worklet';
        } catch (e) { node = null; if (!mic.on || !MR.src || MR.src !== src0) { end(); if (MR.src === src0) micRelayStop(); if (mic.on) setTimeout(micRelayNeed, 0); return; } }
      }
      if (!node) { // 旧手机：ScriptProcessor（主线程）
        node = c.createScriptProcessor(4096, 1, 1); MR.kind = 'sp';
        const step = c.sampleRate / MR_SR; let acc = 0, sum = 0, cnt = 0, buf = new Float32Array(MR_N), n = 0;
        node.onaudioprocess = e => { const x = e.inputBuffer.getChannelData(0); for (let i = 0; i < x.length; i++) { sum += x[i]; cnt++; acc++; if (acc >= step) { acc -= step; buf[n++] = sum / cnt; sum = 0; cnt = 0; if (n >= MR_N) { micRelaySend(buf.slice(0)); n = 0; } } } };
      }
      MR.proc = node; MR.src.connect(node); node.connect(MR.mute); MR.mute.connect(c.destination);
    } catch { MR.proc = null; }
    end();
  }
  function micRelayStop() {
    try { MR.src && MR.src.disconnect(); } catch {} try { MR.proc && MR.proc.disconnect(); } catch {} try { MR.mute && MR.mute.disconnect(); } catch {}
    if (MR.proc && MR.proc.port) MR.proc.port.onmessage = null;
    MR.src = MR.proc = MR.mute = null; MR.hang = 0; MR.starting = false;
  }
  function micRelaySend(s) {
    if (!mic.on) return;
    let e = 0; for (let i = 0; i < s.length; i++) e += s[i] * s[i];
    if (Math.sqrt(e / s.length) > 0.008) MR.hang = 4; else if (MR.hang > 0) MR.hang--; else return micAliveSend(); // 没在讲话：不送（讲完多送 0.8 秒，尾音不会被切）
    const to = micRelayTo(); if (!to.length || !chan) return;
    const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = muEnc(s[i]);
    let bin = ''; for (let i = 0; i < u.length; i += 2048) bin += String.fromCharCode.apply(null, u.subarray(i, i + 2048));
    try { chan.send({ type: 'broadcast', event: 'v', payload: { id: me.id, q: ++MR.q, to, d: btoa(bin) } }); } catch {}
    window.__micRelayOut = (window.__micRelayOut || 0) + 1;
  }
  function micHere(on) { // 开麦的人每 3 秒向整个房间说一声「我开着麦」；关麦说一声「关了」
    if (!chan) return; MR.hereAt = Date.now(); try { chan.send({ type: 'broadcast', event: 'v', payload: { id: me.id, on: on ? 1 : 0 } }); } catch {}
  }
  function micAliveSend() { // 没在讲话：2.5 秒送一个很小的「我还在」，对方才知道这条路是通的
    const now = Date.now(); if (now - MR.kaAt < 2500 || !chan) return; const to = micRelayTo(); if (!to.length) return;
    MR.kaAt = now; try { chan.send({ type: 'broadcast', event: 'v', payload: { id: me.id, k: 1, to } }); } catch {}
  }
  function micRelayIn(p) { // 听的人
    if (p && p.id && p.id !== me.id && p.on != null) {
      if (p.on) { const w = MR.here[p.id]; MR.here[p.id] = Date.now(); if (!w) { micKick(); micPaint(); } setTimeout(micHearSend, 0); } else { delete MR.here[p.id]; delete MR.last[p.id]; delete MR.alive[p.id]; if (MV.pres[p.id]) MV.pres[p.id].mic = 0; micPaint(); }
      return;
    }
    if (p && p.id && p.id !== me.id && (!p.to || p.to.includes(me.id))) { const w = MR.alive[p.id] || 0; MR.alive[p.id] = Date.now(); if (Date.now() - w > 7000) setTimeout(micHearSend, 0); }
    if (!p || !p.id || p.id === me.id || !p.d || (p.to && !p.to.includes(me.id))) return;
    const sq = MR.seen[p.id]; if (sq && p.q <= sq && p.q > sq - 1000) return; MR.seen[p.id] = p.q;
    if (micDirectLive(p.id)) return; // 直连的声音已经在放（线断断续续的时候不算，改放服务器这份）
    const fresh = !micRelayWho().includes(p.id); MR.last[p.id] = Date.now();
    if (!micPresV(p.id)) micNotice(p.id); if (fresh) { micKick(); micPaint(); }
    const bin = atob(p.d), n = bin.length;
    let e = 0, m = 0; for (let i = 0; i < n; i += 8) { const v = MU_DEC[bin.charCodeAt(i)]; e += v * v; m++; }
    if (Math.sqrt(e / (m || 1)) > 0.012) MV.talk[p.id] = Date.now(); // 在讲话（头像亮起来）
    if (micMuted(p.id)) return; // 这台手机把他关了
    const c = micCtx(); if (!c) return;
    if (c.state !== 'running') { try { c.resume(); } catch {} if (c.state !== 'running') return; }
    const k = MR_OUT / MR_SR, b = c.createBuffer(1, n * k, MR_OUT), ch = b.getChannelData(0);
    let prev = MR.prevS && MR.prevS[p.id] || 0;
    for (let i = 0; i < n; i++) { const v = MU_DEC[bin.charCodeAt(i)]; for (let j = 0; j < k; j++) ch[i * k + j] = prev + (v - prev) * (j + 1) / k; prev = v; }
    (MR.prevS || (MR.prevS = {}))[p.id] = prev;
    const s = c.createBufferSource(); s.buffer = b; s.connect(micGainFor(p.id));
    const now = c.currentTime, wall = performance.now() / 1000, j = MR.jit || (MR.jit = {}), la = MR.arr || (MR.arr = {});
    if (la[p.id]) { const d = Math.abs(wall - la[p.id] - b.duration); j[p.id] = Math.min(0.4, (j[p.id] == null ? 0.05 : j[p.id]) * 0.85 + d * 0.15); } la[p.id] = wall;
    const keep = Math.max(0.06, Math.min(0.35, 2.2 * (j[p.id] == null ? 0.05 : j[p.id]))); // 网络稳 → 缓冲小（延迟低）；网络抖 → 缓冲大（不断断续续）
    let t = MR.next[p.id] || 0;
    if (t < now + 0.02 || t > now + keep + 0.5) t = now + keep; // 断了 / 堆太多：重新缓冲
    s.start(t); MR.next[p.id] = t + b.duration;
    window.__micRelayIn = (window.__micRelayIn || 0) + 1;
  }
