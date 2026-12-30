  // ═══ 🤝 挑战：手机镜头数俯卧撑、深蹲，算平板撑（画面）═══ 怎样算一下在 chal_count.js。认姿势的模型跟「真人枪战」共用（g_zap.js 的 zpLoadVis）。
  // 画面只在手机里认，不上传、不录影；只存几下、几点、多久。
  const chWake = () => { let w = null, on = true; const go = async () => { try { if (on && !w && navigator.wakeLock && !document.hidden) { const x = await navigator.wakeLock.request('screen'); if (!on) { x.release(); return; } w = x; x.addEventListener('release', () => { w = null; }); } } catch {} }; const vc = () => { if (!document.hidden) go(); }; document.addEventListener('visibilitychange', vc); go(); return { ok: () => !!w, off() { on = false; document.removeEventListener('visibilitychange', vc); try { w && w.release(); } catch {} w = null; } }; }; // 屏幕不要自己暗
  const CH_TIP = { load: '载入认人工具…', none: '看不到你，退后一点', far: '离太远，靠近一点', cam: '镜头停了，正在重开…', arm: '看不清楚你的手', body: '脚也要在画面里', flat: '身体放平，做俯卧撑的姿势', turn: '手机歪了，把它转正', side: '手机放旁边，从侧面拍', line: '身体要直，屁股不要翘', hand: '手撑在肩膀下面', hold: '手伸直，停一下', go: '可以了，开始！', low: '再低一点', lock: '手要伸直', dark: '太暗看不清楚，开灯或靠近一点', slow: '手机认得有点慢，做慢一点' };
  const CH_TIPS = { // 每种运动自己的话（没写的用上面的）
    squat: { arm: '看不清楚你', body: '从头到脚都要在画面里', stand: '站直，停一下', low: '再低一点，大腿要平', lock: '要站直才算一下' },
    plank: { arm: '看不清楚你的手肘', body: '脚也要在画面里', flat: '身体放平，做平板撑的姿势', hold: '好，不要动', go: '很好，撑住！', low: '手肘撑起来，身体离地', knee: '膝盖离地，脚伸直', sag: '腰塌了，肚子收紧', high: '屁股太高，放低一点' },
  };
  // 图：人在后面横着做，手机在前面中间对着人的侧面（跟 chal_count.js 要的一样，不可以画在头那边）
  const CH_PIC = `<svg class="pic ch-pic" viewBox="0 0 320 196" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="fl" d="M22 96H298" stroke-width="3"/><path class="ry" d="M160 138 L58 24 M160 138 L280 90" stroke-width="1.8" stroke-dasharray="4 6"/><g class="bd" stroke-width="10"><path d="M92 46 L186 70 L262 90"/><path d="M92 46 L100 70 L88 92"/></g><circle class="hd" cx="70" cy="34" r="14"/><rect class="ph" x="143" y="126" width="34" height="58" rx="7" stroke-width="3"/><circle class="ln" cx="152" cy="136" r="3"/><g><text x="188" y="162">手机，对着你的侧面</text><text x="132" y="162" text-anchor="end">离两米</text></g></svg>`;
  // 深蹲：手机在前面拍到整个人；旁边一格画蹲到哪里才算。平板撑：跟俯卧撑一样从侧面拍
  const CH_PICS = {
    push: CH_PIC,
    squat: `<svg class="pic ch-pic" viewBox="0 0 320 196" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="fl" d="M14 172H306" stroke-width="3"/><path class="ry" d="M58 146 L150 26 M58 150 L150 170" stroke-width="1.8" stroke-dasharray="4 6"/><rect class="ph" x="26" y="116" width="30" height="54" rx="7" stroke-width="3"/><circle class="ln" cx="41" cy="126" r="3"/><g class="bd" stroke-width="10"><path d="M172 62 V112 M172 112 L164 141 V168 M172 112 L180 141 V168 M172 68 L158 96 M172 68 L186 96"/><path d="M262 88 L240 128 L276 130 L268 168 M260 94 L292 96"/></g><circle class="hd" cx="172" cy="40" r="13"/><circle class="hd" cx="270" cy="66" r="13"/><path class="ry" d="M228 129H298" stroke-width="2.4"/><path class="ry" d="M207 100 h14 m-5 -5 l5 5 l-5 5" stroke-width="3"/><g><text x="41" y="190" text-anchor="middle">手机</text><text x="104" y="190" text-anchor="middle">离两米多</text><text x="172" y="190" text-anchor="middle">站直</text><text x="264" y="190" text-anchor="middle">大腿要平</text></g></svg>`,
    plank: `<svg class="pic ch-pic" viewBox="0 0 320 196" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="fl" d="M22 96H298" stroke-width="3"/><path class="ry" d="M160 138 L52 40 M160 138 L284 92" stroke-width="1.8" stroke-dasharray="4 6"/><g class="bd" stroke-width="10"><path d="M92 58 L180 72 L262 86 L268 92"/><path d="M92 58 L92 90 L62 90"/></g><path class="ry" d="M96 40 L262 68" stroke-width="2.4"/><circle class="hd" cx="68" cy="48" r="14"/><rect class="ph" x="143" y="126" width="34" height="58" rx="7" stroke-width="3"/><circle class="ln" cx="152" cy="136" r="3"/><g><text x="188" y="162">手机，对着你的侧面</text><text x="132" y="162" text-anchor="end">离两米</text><text x="206" y="50">身体一条直线</text></g></svg>`,
  };
  const CH_HOWS = { // 开镜头前那一页：标题、三句话
    push: ['手机放旁边，拍侧面', ['📱', '靠着墙或水瓶，离你 <b>两米</b>左右'], ['🧍', '从头到脚都在画面里'], ['💪', '下去要<b>弯到底</b>，上来要<b>伸直</b>，才算一下']],
    squat: ['手机放前面，拍到整个人', ['📱', '靠着墙放低，离你 <b>两米多</b>。拍侧面也可以'], ['🧍', '<b>从头到脚</b>都在画面里，脚不要走开'], ['🦵', '蹲到<b>大腿平</b>，再<b>站直</b>，才算一下']],
    plank: ['手机放旁边，拍侧面', ['📱', '靠着墙或水瓶，离你 <b>两米</b>左右'], ['📏', '手肘或手掌撑，身体<b>一条直线</b>才走秒'], ['⏸️', '腰塌、屁股翘、膝盖碰地就<b>停秒</b>']],
  };
  function chCam(o) { // o: k 哪一种（push / squat / plank）、goal 今天要几下、base 已经几下、begin() 回错误字、keep(几下, 几秒)、end(几下, 几秒, 字)
    const root = document.createElement('div'); root.className = 'ch-full'; document.body.appendChild(root);
    const Q = s => root.querySelector(s), K = o.k || 'push', PL = K === 'plank', P = CHC[K](), HW = CH_HOWS[K], TP = { ...CH_TIP, ...CH_TIPS[K] }; let vid = null, stream = null, face = 'user', alive = true, raf = 0, vis = null, busy = false, t0 = 0, lastS = 0, tip = '', tipT = 0, wake = null, gc = null, ms = 0, ended = false, seenT = 0, vT = -1, vAt = 0, opening = false, secN = 0, wasSt = '', nul = 0, eyeN = 0, eyeOk = false, pct = 0;
    const camOff = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (vid) vid.srcObject = null; };
    const back = async () => { if (document.hidden || !alive || !vid || opening || !root.classList.contains('ch-cam')) return; vAt = performance.now(); P.lose(); const t = stream && stream.getVideoTracks()[0]; if (!t || t.readyState === 'ended') { if (!(await open(face)) || !alive) return; vid.srcObject = stream; } vid.play().catch(() => {}); }; // 切去别的 app / 锁屏回来：iPhone 会停掉镜头或把画面定住。再播一次，断了就重开
    document.addEventListener('visibilitychange', back);
    const close = () => { alive = false; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', back); camOff(); if (wake) wake.off(); root.remove(); };
    const secs = () => Math.max(1, Math.ceil(lastS));
    const finish = () => { if (ended) return; ended = true; const n = P.n, s = secs(); close(); o.end(n, s, chVu(K, n)); };
    root.innerHTML = `<button class="ch-ib x" id="chX" aria-label="关掉">×</button><div class="ch-how"><h1 class="gl-h1">${HW[0]}</h1>${CH_PICS[K]}
      <section class="gl ch-card"><ul class="ch-rules">${HW.slice(1).map(([i, t]) => `<li><i>${i}</i><span>${t}</span></li>`).join('')}<li><i>🔒</i><span>影片不会离开你的手机，也不会录。只存${PL ? '几秒、几点' : '几下、几点、做多久'}。</span></li></ul></section><div class="sp"></div><p class="ch-err" id="chCe"></p><button class="gl-btn ye ch-w" id="chCgo">开镜头</button></div>`;
    Q('#chX').onclick = finish;
    Q('#chCgo').onclick = e => chBusy(e.currentTarget, async () => { sfx.unlock(); Q('#chCe').textContent = ''; const er = await o.begin(); if (!alive) return; if (er) { Q('#chCe').textContent = er; sfx.err(); return; } t0 = performance.now(); if (!(await open(face))) return; live(); });
    async function open(f) { opening = true; try { return await open1(f); } finally { opening = false; } }
    async function open1(f) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { fail('这个浏览器开不到镜头，用 Safari 或 Chrome 打开'); return false; }
      try {
        let s; try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: f }, width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } }, audio: false }); } catch (x) { if (x && (x.name === 'NotAllowedError' || x.name === 'SecurityError')) throw x; s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); }
        if (!alive) { s.getTracks().forEach(t => t.stop()); return false; } camOff(); stream = s; face = f; vAt = performance.now(); return true;
      } catch (x) { fail(x && (x.name === 'NotAllowedError' || x.name === 'SecurityError') ? '镜头被拒绝了。去网址旁边的设定，允许「相机」，再按一次' : '镜头开不起来。关掉其他用镜头的 app，再按一次'); return false; }
    }
    const fail = t => { const e = Q('#chCe'); if (e) e.textContent = t; else fx.toast(t); sfx.err(); };
    const say = (k, hold) => { const now = performance.now(); if (!hold && now < tipT) return; if (hold) tipT = now + hold; if (k === tip) return; tip = k; const e = Q('.ch-tip'); if (e) { e.className = 'ch-tip ' + (k === 'go' ? 'go' : (PL ? P.st === 'off' : k === 'low' || k === 'lock') ? 'wn' : ''); e.firstChild.textContent = k === 'load' && zpVi.p ? `载入认人工具 ${zpVi.p}%` : (PL && P.st === 'off' && k !== 'hold' ? '停秒了：' : '') + (TP[k] || k); } };
    const num = hit => { const c = Q('.ch-cnt'); if (PL) c.innerHTML = chBig(P.n); else c.textContent = P.n; c.classList.toggle('d3', !PL && P.n > 99); c.classList.toggle('mm', PL && P.n > 59); if (hit) { c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); } const a = o.base + P.n; Q('#chTot').textContent = `${PL ? chAmt(K, Math.max(0, a)) : a} / ${chAmt(K, o.goal)}`; Q('.ch-bar').classList.toggle('ok', a >= o.goal); Q('.ch-bar i').style.width = Math.min(100, a / o.goal * 100) + '%'; };
    function live() {
      root.classList.add('ch-cam'); root.classList.toggle('front', face === 'user');
      root.innerHTML = `<video playsinline muted autoplay></video><canvas class="sk"></canvas><div class="sh"></div><button class="ch-ib x" id="chX" aria-label="关掉">×</button><button class="ch-ib x" id="chFl" aria-label="换镜头" style="left:auto;right:calc(14px + env(safe-area-inset-right))"><svg viewBox="0 0 24 24"><path d="M20 8A8.5 8.5 0 0 0 5 7M4 3v4.500h4.500M4 16a8.500 8.500 0 0 0 15 1M20 21v-4.500h-4.500"/></svg></button><div class="ch-tip"><span></span></div><div class="ch-cnt idle ${PL ? 'tm' : ''}">0</div>
        <div class="ch-bt"><div class="ln"><span>今天</span><b id="chTot"></b></div><div class="ch-bar"><i></i></div><button class="gl-btn ye ch-w" id="chEnd">做完，存起来</button><p class="pv">影片不会离开手机，也不会录</p></div>`;
      vid = Q('video'); vid.srcObject = stream; vid.play().catch(() => {}); wake = chWake(); num(); say('load');
      Q('#chX').onclick = Q('#chEnd').onclick = finish; Q('#chFl').onclick = async () => { sfx.tap(); P.lose(); if (await open(face === 'user' ? 'environment' : 'user')) { vid.srcObject = stream; vid.play().catch(() => {}); root.classList.toggle('front', face === 'user'); } };
      if (window.__chPose) vis = { detect: null }; else eye();
      loop();
    }
    const eye = () => Promise.resolve().then(() => zpLoadVis()).then(v => { vis = v; }, () => { if (alive) { say('认人工具载不到，看一下网络再开一次', 1e9); sfx.err(); } });
    // 认人工具自己停了（手机记忆体不够、切出去太久）：连三次没有回答就重新载，已经数的不动。重载两次还是不行就讲出来，不可以一直写「可以了」却不数
    const dead = () => { if (++nul < (eyeOk ? 3 : 8) || !alive) return; nul = 0; eyeOk = false; /* 刚载好、还没回答过：旧手机第一次认人可以很久，多等一点（约 20 秒） */ P.lose(); zpVisDrop(vis); vis = null; tipT = 0; Q('.ch-cnt').classList.add('idle'); if (++eyeN > 2) { say('认人工具停了，先存起来再开一次', 1e9); sfx.err(); } else eye(); };
    function grab() { if (!vid || vid.readyState < 2 || !vid.videoWidth) return null; const s = Math.min(1, 288 / Math.max(vid.videoWidth, vid.videoHeight)), w = Math.max(8, Math.round(vid.videoWidth * s)), h = Math.max(8, Math.round(vid.videoHeight * s)); gc = gc || document.createElement('canvas'); if (gc.width !== w || gc.height !== h) { gc.width = w; gc.height = h; } const x = gc.getContext('2d', { willReadFrequently: true }); try { x.drawImage(vid, 0, 0, w, h); return x.getImageData(0, 0, w, h); } catch { return null; } }
    function loop() {
      if (!alive) return; raf = requestAnimationFrame(loop); if (!vis) { if (pct !== zpVi.p) { pct = zpVi.p; tip = ''; } say('load'); return; } if (busy || document.hidden) return; const now = performance.now(); if (now - seenT < P.wait) return; // 不用每一格都认，手机才不会热
      if (window.__chPose) { const f = window.__chPose(performance.now()); seenT = now; if (f) step(f.ps, f.w, f.h); return; } // 测试：直接给姿势点
      const ct = vid.currentTime, tk = stream && stream.getVideoTracks()[0], gone = !tk || tk.readyState === 'ended'; if (gone || ct === vT) { if (now - vAt > 3000 && !opening) { vAt = now + 3000; say('cam', 2500); P.lose(); if (gone || !tk.muted) redo(); } return; } vT = ct; vAt = now; // 画面没有换就不用再认；三秒都没换 = 来电 / 别的 app 把镜头拿走了，自己重开
      const im = grab(); if (!im) return; seenT = now; busy = true; const a = performance.now(); vis.detect(im).then(ps => { busy = false; ms = ms * 0.9 + (performance.now() - a) * 0.1; if (!alive) return; if (ps) { nul = 0; eyeOk = true; step(ps, im.width, im.height); } else dead(); }, () => { busy = false; dead(); });
    }
    const redo = async () => { if (await open(face) && alive) { vid.srcObject = stream; vid.play().catch(() => {}); } };
    function step(ps, w, h) {
      const now = performance.now(), ev = P.feed(ps, w, h, now), c = Q('.ch-cnt'), on = PL ? P.st === 'hold' : P.st !== 'find'; c.classList.toggle('idle', !on); sk(ps, w, h, on);
      if (PL) { // 平板撑：每一秒存一次；每 10 秒响一下；停了讲为什么
        if (P.n !== secN) { const a = o.base + secN, b = o.base + P.n, ten = Math.floor(P.n / 10) > Math.floor(secN / 10); secN = P.n; lastS = (now - t0) / 1000; o.keep(P.n, secs()); num(ten); if (a < o.goal && b >= o.goal) { sfx.big(); fx.vib(200); } else if (ten) { sfx.win(); fx.vib(30); } }
        if (ev === 'ready') { sfx.go(); say('go', 900); } else if (ev === 'stop') { sfx.err(); fx.vib(60); tipT = 0; tip = ''; say(P.hint); } else { if (P.st !== wasSt) tip = ''; say(P.st === 'hold' ? 'go' : P.hint); } wasSt = P.st; return;
      }
      if (ev === 'ready') { sfx.go(); say('go', 1200); }
      else if (ev === 'rep') { lastS = (now - t0) / 1000; o.keep(P.n, secs()); num(true); fx.vib(30); const a = o.base + P.n; if (a === o.goal) sfx.big(); else if (P.n % 10 === 0) sfx.win(); else sfx.pop(); tipT = 0; say('go'); }
      else if (ev === 'half') { sfx.tick(); say('low', 1600); } else if (ev === 'lock') { sfx.tick(); say('lock', 1600); }
      else say(P.st === 'find' ? P.hint : ms > 140 ? 'slow' : 'go');
    }
    function sk(ps, w, h, on) { // 画出认到的手和身体，看得出有没有认对
      const cv = Q('canvas.sk'); if (!cv) return; if (cv.width !== w * 2 || cv.height !== h * 2) { cv.width = w * 2; cv.height = h * 2; } const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = getComputedStyle(cv).getPropertyValue(on ? '--g-camok' : '--g-camt'); x.globalAlpha = on ? 1 : 0.55;
      for (const L of ps || []) for (const ln of [[15, 13, 11, 23, 25, 27], [16, 14, 12, 24, 26, 28]]) { x.beginPath(); let pen = false; for (const i of ln) { const p = L[i]; if (!p || p[2] < 0.5) { pen = false; continue; } pen ? x.lineTo(p[0] * cv.width, p[1] * cv.height) : x.moveTo(p[0] * cv.width, p[1] * cv.height); pen = true; } x.stroke(); }
    }
    return { finish };
  }
