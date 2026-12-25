  // ═══ 🤝 挑战：手机镜头数俯卧撑（画面）═══ 怎样算一下在 chal_count.js。认姿势的模型跟「真人枪战」共用（g_zap.js 的 zpLoadVis）。
  // 画面只在手机里认，不上传、不录影；只存几下、几点、多久。
  const chWake = () => { let w = null, on = true; const go = async () => { try { if (on && !w && navigator.wakeLock && !document.hidden) { const x = await navigator.wakeLock.request('screen'); if (!on) { x.release(); return; } w = x; x.addEventListener('release', () => { w = null; }); } } catch {} }; const vc = () => { if (!document.hidden) go(); }; document.addEventListener('visibilitychange', vc); go(); return { ok: () => !!w, off() { on = false; document.removeEventListener('visibilitychange', vc); try { w && w.release(); } catch {} w = null; } }; }; // 屏幕不要自己暗
  const CH_TIP = { load: '载入认人工具…', none: '看不到你，退后一点', far: '离太远，靠近一点', cam: '镜头停了，正在重开…', arm: '看不清楚你的手', body: '脚也要在画面里', flat: '身体放平，做俯卧撑的姿势', side: '手机放旁边，从侧面拍', line: '身体要直，屁股不要翘', hand: '手撑在肩膀下面', hold: '手伸直，停一下', go: '可以了，开始！', low: '再低一点', lock: '手要伸直', dark: '太暗看不清楚，开灯或靠近一点', slow: '手机认得有点慢，做慢一点' };
  // 图：人在后面横着做，手机在前面中间对着人的侧面（跟 chal_count.js 要的一样，不可以画在头那边）
  const CH_PIC = `<svg class="pic ch-pic" viewBox="0 0 320 196" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="fl" d="M22 96H298" stroke-width="3"/><path class="ry" d="M160 138 L58 24 M160 138 L280 90" stroke-width="1.8" stroke-dasharray="4 6"/><g class="bd" stroke-width="10"><path d="M92 46 L186 70 L262 90"/><path d="M92 46 L100 70 L88 92"/></g><circle class="hd" cx="70" cy="34" r="14"/><rect class="ph" x="143" y="126" width="34" height="58" rx="7" stroke-width="3"/><circle class="ln" cx="152" cy="136" r="3"/><g><text x="188" y="162">手机，对着你的侧面</text><text x="132" y="162" text-anchor="end">离两米</text></g></svg>`;
  function chCam(o) { // o: goal 今天要几下、base 已经几下、begin() 回错误字、keep(几下, 几秒)、end(几下, 几秒, 字)
    const root = document.createElement('div'); root.className = 'ch-full'; document.body.appendChild(root);
    const Q = s => root.querySelector(s), P = CHC.push(); let vid = null, stream = null, face = 'user', alive = true, raf = 0, vis = null, busy = false, t0 = 0, lastS = 0, tip = '', tipT = 0, wake = null, gc = null, ms = 0, ended = false, seenT = 0, vT = -1, vAt = 0, opening = false;
    const camOff = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (vid) vid.srcObject = null; };
    const back = async () => { if (document.hidden || !alive || !vid || opening || !root.classList.contains('ch-cam')) return; vAt = performance.now(); P.lose(); const t = stream && stream.getVideoTracks()[0]; if (!t || t.readyState === 'ended') { if (!(await open(face)) || !alive) return; vid.srcObject = stream; } vid.play().catch(() => {}); }; // 切去别的 app / 锁屏回来：iPhone 会停掉镜头或把画面定住。再播一次，断了就重开
    document.addEventListener('visibilitychange', back);
    const close = () => { alive = false; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', back); camOff(); if (wake) wake.off(); root.remove(); };
    const secs = () => Math.max(1, Math.ceil(lastS));
    const finish = () => { if (ended) return; ended = true; const n = P.n, s = secs(); close(); o.end(n, s, n + ' 下'); };
    root.innerHTML = `<button class="ch-ib x" id="chX" aria-label="关掉">×</button><div class="ch-how"><h1 class="gl-h1">手机放旁边，拍侧面</h1>${CH_PIC}
      <section class="gl ch-card"><ul class="ch-rules"><li><i>📱</i><span>靠着墙或水瓶，离你 <b>两米</b>左右</span></li><li><i>🧍</i><span>从头到脚都在画面里</span></li><li><i>💪</i><span>下去要<b>弯到底</b>，上来要<b>伸直</b>，才算一下</span></li><li><i>🔒</i><span>影片不会离开你的手机，也不会录。只存几下、几点、做多久。</span></li></ul></section><div class="sp"></div><p class="ch-err" id="chCe"></p><button class="gl-btn ye ch-w" id="chCgo">开镜头</button></div>`;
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
    const say = (k, hold) => { const now = performance.now(); if (!hold && now < tipT) return; if (hold) tipT = now + hold; if (k === tip) return; tip = k; const e = Q('.ch-tip'); if (e) { e.className = 'ch-tip ' + (k === 'go' ? 'go' : k === 'low' || k === 'lock' ? 'wn' : ''); e.firstChild.textContent = k === 'load' && zpVi.p ? `载入认人工具 ${zpVi.p}%` : CH_TIP[k] || k; } };
    const num = hit => { const c = Q('.ch-cnt'); c.textContent = P.n; c.classList.toggle('d3', P.n > 99); if (hit) { c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); } const a = o.base + P.n; Q('#chTot').textContent = `${a} / ${o.goal}`; Q('.ch-bar').classList.toggle('ok', a >= o.goal); Q('.ch-bar i').style.width = Math.min(100, a / o.goal * 100) + '%'; };
    function live() {
      root.classList.add('ch-cam'); root.classList.toggle('front', face === 'user');
      root.innerHTML = `<video playsinline muted autoplay></video><canvas class="sk"></canvas><div class="sh"></div><button class="ch-ib x" id="chX" aria-label="关掉">×</button><button class="ch-ib x" id="chFl" aria-label="换镜头" style="left:auto;right:calc(14px + env(safe-area-inset-right))"><svg viewBox="0 0 24 24"><path d="M20 8A8.5 8.5 0 0 0 5 7M4 3v4.500h4.500M4 16a8.500 8.500 0 0 0 15 1M20 21v-4.500h-4.500"/></svg></button><div class="ch-tip"><span></span></div><div class="ch-cnt idle">0</div>
        <div class="ch-bt"><div class="ln"><span>今天</span><b id="chTot"></b></div><div class="ch-bar"><i></i></div><button class="gl-btn ye ch-w" id="chEnd">做完，存起来</button><p class="pv">影片不会离开手机，也不会录</p></div>`;
      vid = Q('video'); vid.srcObject = stream; vid.play().catch(() => {}); wake = chWake(); num(); say('load');
      Q('#chX').onclick = Q('#chEnd').onclick = finish; Q('#chFl').onclick = async () => { sfx.tap(); P.lose(); if (await open(face === 'user' ? 'environment' : 'user')) { vid.srcObject = stream; vid.play().catch(() => {}); root.classList.toggle('front', face === 'user'); } };
      if (window.__chPose) vis = { detect: null }; else zpLoadVis().then(v => { vis = v; }, () => { if (alive) { say('认人工具载不到，看一下网络再开一次', 1e9); sfx.err(); } });
      loop();
    }
    function grab() { if (!vid || vid.readyState < 2 || !vid.videoWidth) return null; const s = Math.min(1, 288 / Math.max(vid.videoWidth, vid.videoHeight)), w = Math.max(8, Math.round(vid.videoWidth * s)), h = Math.max(8, Math.round(vid.videoHeight * s)); gc = gc || document.createElement('canvas'); if (gc.width !== w || gc.height !== h) { gc.width = w; gc.height = h; } const x = gc.getContext('2d', { willReadFrequently: true }); try { x.drawImage(vid, 0, 0, w, h); return x.getImageData(0, 0, w, h); } catch { return null; } }
    function loop() {
      if (!alive) return; raf = requestAnimationFrame(loop); if (!vis) { tip = ''; say('load'); return; } if (busy || document.hidden) return; const now = performance.now(); if (now - seenT < P.wait) return; // 不用每一格都认，手机才不会热
      if (window.__chPose) { const f = window.__chPose(performance.now()); seenT = now; if (f) step(f.ps, f.w, f.h); return; } // 测试：直接给姿势点
      const ct = vid.currentTime, tk = stream && stream.getVideoTracks()[0], gone = !tk || tk.readyState === 'ended'; if (gone || ct === vT) { if (now - vAt > 3000 && !opening) { vAt = now + 3000; say('cam', 2500); P.lose(); if (gone || !tk.muted) redo(); } return; } vT = ct; vAt = now; // 画面没有换就不用再认；三秒都没换 = 来电 / 别的 app 把镜头拿走了，自己重开
      const im = grab(); if (!im) return; seenT = now; busy = true; const a = performance.now(); vis.detect(im).then(ps => { busy = false; ms = ms * 0.9 + (performance.now() - a) * 0.1; if (alive && ps) step(ps, im.width, im.height); }, () => { busy = false; });
    }
    const redo = async () => { if (await open(face) && alive) { vid.srcObject = stream; vid.play().catch(() => {}); } };
    function step(ps, w, h) {
      const now = performance.now(), ev = P.feed(ps, w, h, now), c = Q('.ch-cnt'); c.classList.toggle('idle', P.st === 'find'); sk(ps, w, h);
      if (ev === 'ready') { sfx.go(); say('go', 1200); }
      else if (ev === 'rep') { lastS = (now - t0) / 1000; o.keep(P.n, secs()); num(true); fx.vib(30); const a = o.base + P.n; if (a === o.goal) sfx.big(); else if (P.n % 10 === 0) sfx.win(); else sfx.pop(); tipT = 0; say('go'); }
      else if (ev === 'half') { sfx.tick(); say('low', 1600); } else if (ev === 'lock') { sfx.tick(); say('lock', 1600); }
      else say(P.st === 'find' ? P.hint : ms > 140 ? 'slow' : 'go');
    }
    function sk(ps, w, h) { // 画出认到的手和身体，看得出有没有认对
      const cv = Q('canvas.sk'); if (!cv) return; if (cv.width !== w * 2 || cv.height !== h * 2) { cv.width = w * 2; cv.height = h * 2; } const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = getComputedStyle(cv).getPropertyValue(P.st === 'find' ? '--g-camt' : '--g-camok'); x.globalAlpha = P.st === 'find' ? 0.55 : 1;
      for (const L of ps || []) for (const ln of [[15, 13, 11, 23, 25, 27], [16, 14, 12, 24, 26, 28]]) { x.beginPath(); let on = false; for (const i of ln) { const p = L[i]; if (!p || p[2] < 0.5) { on = false; continue; } on ? x.lineTo(p[0] * cv.width, p[1] * cv.height) : x.moveTo(p[0] * cv.width, p[1] * cv.height); on = true; } x.stroke(); }
    }
    return { finish };
  }
