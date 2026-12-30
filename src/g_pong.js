  // ═════════ 🏓 手挥大乒乓（2026-12-15 加，同天改成「真的乒乓打来打去」）═════════
  // 两队（下 / 上），从自己这边斜看过去的透视球台。开前置镜头，认手（MediaPipe），算手的速度：手快速挥一下 = 挥拍。
  // 球打到你这边、在台上弹一下之后挥 → 回球；挥的方向（左 / 右）决定球去哪边，挥的力度决定球速（慢 = 吊、快 = 扣杀）。
  // 挥太早 / 太晚 / 没挥 = 漏球，对面得分，先 7 分赢。认不到手就用手指：拖着板 + 往前一甩 = 挥拍。
  // 网络：房主算球。每一球是一条「弧线」（ps：从哪打到哪、多久、多高），房主发一次 + 每 400ms 补发，大家照时间自己算球在哪。
  // 每个人自己判自己的挥拍时机（自己画面上球到哪），把挥拍（sw：第几球、时机 u、方向、力度）传给房主，房主同一球只收一次。
  const PQ = { W: 600, H: 900, WIN: 7, HL: 70, NET: 46, BR: 17, UB: 0.64, U0: 0.3, UE: 0.68, UL: 1.36, GRACE: 420, SWV: 1.15, SWP: 4.2, CD: 420, ARM: 60, LB: 60 };
  let pq = null;
  const pqTeamIds = (g, t) => g.ids.filter(id => g.team[id] === t);
  const pqHY = t => (t === 0 ? PQ.H + PQ.HL : -PQ.HL); // 每队挥拍的那条线（自己台子后面一点）
  function pqLane(g, id) { // 一队几个人就把宽度分几条，球打到谁那条就是谁的球
    const t = g.team[id], mates = pqTeamIds(g, t), n = Math.max(1, mates.length), i = Math.max(0, mates.indexOf(id)), w = PQ.W / n;
    return { t, i, n, lo: i * w, hi: (i + 1) * w, cx: (i + 0.5) * w };
  }
  const pqLaneOf = (g, t, x) => { const m = pqTeamIds(g, t), n = m.length || 1; return m[Math.max(0, Math.min(n - 1, Math.floor(x / (PQ.W / n))))]; };
  function pqPad(g, id) { const L = pqLane(g, id); return { x: pq && pq.px[id] != null ? pq.px[id] : L.cx, y: pqHY(L.t), t: L.t, lane: L }; }
  const pqU = (s, now) => (now - s.t0) / s.T; // 这一球走到哪（0 = 刚打出、UB = 弹台、1 = 到对面挥拍线）
  // 画面上用的 u：别人的球过了挥拍线就放慢（在等网络传他的挥拍过来，不要让球先飞走再跳回来）
  const pqUD = (s, now) => { const u = pqU(s, now); return s.to === me.id || u <= 1 ? u : 1 + (u - 1) * 0.35; };
  const pqT = (p, r) => Math.round((1650 - 830 * p) * Math.max(0.74, 1 - 0.025 * r)); // 球飞多久：力度越大越快，越打越快一点
  const pqA = p => Math.round(150 - 95 * p); // 弧线多高
  const pqAim = d => Math.round(Math.max(45, Math.min(PQ.W - 45, PQ.W / 2 + d * 235))); // 挥的方向 → 打到球台哪里（大家算出来一样）
  function pqAt(s, u) { // 球在第 u 时的位置（x 左右、y 球台长边、z 高度）
    const x = s.x0 + (s.x1 - s.x0) * u, y = s.y0 + (s.y1 - s.y0) * u; let z;
    if (u < PQ.UB) { const q = Math.max(0, u) / PQ.UB; z = 46 * (1 - q) + 4 * s.A * q * (1 - q); }
    else if (u <= 1) { const q = (u - PQ.UB) / (1 - PQ.UB); z = 58 * q + 4 * (s.A * 0.55 + 18) * q * (1 - q); }
    else z = Math.max(0, 58 - (u - 1) * 300);
    return { x, y, z };
  }
  function pqBallAt(s, now) { return pqAt(s, Math.min(pqUD(s, now), 1.6)); }
  // 换一球 / 对时间：球不要瞬间跳过去，记下差多少，200ms 里慢慢收回来
  function pqSetShot(n, now) {
    const o = pq.shot; pq.blend = null;
    if (o && n) { const a = pqBallAt(o, now), b = pqBallAt(n, now), dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z; if (Math.hypot(dx, dy, dz) < 700) pq.blend = { dx, dy, dz, at: now }; }
    pq.shot = n;
  }
  function pqRetime(s, t0, now) { const a = pqBallAt(s, now); s.t0 = t0; const b = pqBallAt(s, now); pq.blend = { dx: a.x - b.x, dy: a.y - b.y, dz: a.z - b.z, at: now }; }
  function pqStop() {
    if (!pq) return; cancelAnimationFrame(pq.raf);
    window.removeEventListener('keydown', pq.kd);
    if (pq.stream) pq.stream.getTracks().forEach(t => t.stop());
    pq = null; // 认手模型（pqVision / 认手线程）留着，下一局 / 别的游戏直接用
  }
  function pqSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (pq && pq.key === key) return pq; pqStop();
    pq = { key, canvas: document.createElement('canvas'), px: {}, shot: null, last: performance.now(), sendT: 0, sentX: null, shotT: 0, serveAt: 0, rally: 0,
      hand: { st: 'off', x: null, seen: 0 }, hist: [], arm: null, swT: 0, video: null, stream: null, hl: null, detT: 0, camOn: store.get('pg.cam', true) !== false,
      bots: {}, hits: {}, lock: {}, late: {}, swFx: {}, hitFx: null, msg: null, lastSw: null, missK: -1 };
    g.ids.forEach(id => { pq.px[id] = pqLane(g, id).cx; });
    pq.kd = e => { // 电脑键盘：← → ↑ / 空格 = 挥拍，按着 Shift = 扣杀
      const d = { ArrowLeft: -0.8, ArrowRight: 0.8, ArrowUp: 0, ' ': 0 }[e.key]; if (d == null || !pq || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return; e.preventDefault(); pqFire(d, e.shiftKey ? 0.95 : 0.5);
    };
    window.addEventListener('keydown', pq.kd);
    const loop = () => { if (!pq || pq.key !== key) return; pqFrame(); pq.raf = requestAnimationFrame(loop); }; pq.raf = requestAnimationFrame(loop);
    return pq;
  }
  // ── 镜头 + 认手 ──
  // 认手放在后台线程（Web Worker）：detect 一次要几十毫秒，放在画面同一个线程会掉帧（2026-12-15 他说乒乓卡）。
  // pqLoadVision() 回传一个 { detectForVideo(video, now) } ：后台模式下回传「上一次认好的结果」（没有新的就 null），
  // 同时把这一格画面送去认；结果带 .t = 那一格的时间。Worker 起不来就退回原本在主线程认（一样的接口，每次都有结果）。
  // 乒乓 / 投篮 / 射箭都用这个，不要改名。
  const PQ_VB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', PQ_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  const PQ_WORKER = `let hl = null;
self.onmessage = async e => {
  const m = e.data;
  if (m.init) {
    try {
      const code = await (await fetch(m.base + '/vision_bundle.cjs')).text(), module = { exports: {} };
      (new Function('exports', 'module', code))(module.exports, module);
      const V = module.exports, fs = await V.FilesetResolver.forVisionTasks(m.base + '/wasm');
      const mk = d => V.HandLandmarker.createFromOptions(fs, Object.assign({ baseOptions: { modelAssetPath: m.model, delegate: d }, runningMode: 'VIDEO', numHands: 1 }, d === 'GPU' && typeof OffscreenCanvas !== 'undefined' ? { canvas: new OffscreenCanvas(1, 1) } : {}));
      let gpu = 0; if (m.gpu) { try { hl = await mk('GPU'); gpu = 1; } catch (_) {} } if (!hl) hl = await mk('CPU'); // 默认 CPU：GPU 会跟 3D 画面抢，射箭会卡
      postMessage({ ready: 1, gpu });
    } catch (err) { postMessage({ fail: String((err && err.message) || err) }); }
    return;
  }
  let lm = [];
  try { const r = hl.detectForVideo(m.img, m.t); lm = (r && r.landmarks || []).map(h => h.map(p => ({ x: p.x, y: p.y, z: p.z }))); } catch (_) {}
  try { m.img.close && m.img.close(); } catch (_) {}
  postMessage({ t: m.t, lm });
};`;
  let pqVision = null;
  function pqLoadVision() {
    if (!pqVision) pqVision = pqWorkerVision().catch(() => pqMainVision()).catch(e => { pqVision = null; throw e; });
    return pqVision;
  }
  async function pqMainVision() { // 退路：主线程认（会卡一点）
    const mod = await import(PQ_VB + '/vision_bundle.mjs'), fs = await mod.FilesetResolver.forVisionTasks(PQ_VB + '/wasm');
    const mk = delegate => mod.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: PQ_MODEL, delegate }, runningMode: 'VIDEO', numHands: 1 });
    let hl; try { hl = await mk('GPU'); } catch { hl = await mk('CPU'); }
    return { mode: 'main', detectForVideo(v, now) { const r = hl.detectForVideo(v, now); if (r) r.t = now; return r; } };
  }
  function pqWorkerVision() {
    return new Promise((ok, no) => {
      if (typeof Worker === 'undefined' || window.__noVisionWorker) return no(new Error('no worker'));
      let w; try { w = new Worker(URL.createObjectURL(new Blob([PQ_WORKER], { type: 'text/javascript' }))); } catch (e) { return no(e); }
      const vs = { mode: 'worker', gpu: 0, busy: 0, last: null, n: 0, cv: null,
        detectForVideo(v, now) {
          const out = this.last; this.last = null;
          if (this.busy && now - this.busy > 2500) this.busy = 0; // 后台卡住就重来
          if (!this.busy && v && v.readyState >= 2 && v.videoWidth) { this.busy = now; this.grab(v).then(img => w.postMessage({ img, t: now }, [img.data ? img.data.buffer : img])).catch(() => { this.busy = 0; }); }
          return out;
        },
        grab(v) { // 优先 ImageBitmap（不用复制）；不行就画到小 canvas 拿 ImageData
          if (typeof createImageBitmap === 'function' && !this.noBmp) return createImageBitmap(v).catch(() => { this.noBmp = 1; return this.grab(v); });
          const c = this.cv || (this.cv = document.createElement('canvas')), W = 256, H = Math.round(256 * v.videoHeight / v.videoWidth) || 192;
          if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
          const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, W, H); return Promise.resolve(x.getImageData(0, 0, W, H));
        } };
      const to = setTimeout(() => { try { w.terminate(); } catch {} no(new Error('worker timeout')); }, 45000);
      w.onmessage = e => {
        const m = e.data;
        if (m.ready) { clearTimeout(to); vs.gpu = m.gpu; ok(vs); }
        else if (m.fail) { clearTimeout(to); try { w.terminate(); } catch {} no(new Error(m.fail)); }
        else { vs.busy = 0; vs.n++; vs.last = { landmarks: m.lm, t: m.t }; }
      };
      w.onerror = e => { clearTimeout(to); try { w.terminate(); } catch {} no(new Error((e && e.message) || 'worker error')); };
      w.postMessage({ init: 1, base: PQ_VB, model: PQ_MODEL, gpu: !!window.__visionGpu });
    });
  }
  async function pqCamOn() {
    if (!pq || pq.stream || !pq.camOn) return; const k = pq.key;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { pq.hand.st = 'nocam'; return; }
    pq.hand.st = 'cam';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
      if (!pq || pq.key !== k || !pq.camOn) { s.getTracks().forEach(t => t.stop()); return; }
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); v.srcObject = s; v.play().catch(() => {});
      pq.stream = s; pq.video = v; pq.hand.st = 'load'; pqVidBox();
    } catch { if (pq && pq.key === k) pq.hand.st = 'nocam'; return; }
    try { const hl = await pqLoadVision(); if (!pq || pq.key !== k || !pq.video) return; pq.hl = hl; pq.hand.st = 'look'; }
    catch { if (pq && pq.key === k) pq.hand.st = 'nohand'; }
  }
  function pqCamOff() { if (!pq) return; if (pq.stream) pq.stream.getTracks().forEach(t => t.stop()); pq.stream = null; pq.video = null; pq.hl = null; pq.hand.st = 'off'; pqVidBox(); }
  // 自己的镜头小画面：放一个真的 <video> 在球台上面（不用每一格画进 canvas）
  function pqVidBox(show = true) {
    if (!pq) return; const cv = $('#pqcv');
    if (!pq.video || !show) { if (pq.vbox) pq.vbox.remove(); pq.vbox = null; return; }
    if (!pq.vbox) {
      const b = document.createElement('div'); b.style.cssText = 'position:absolute;left:10px;top:10px;width:96px;height:72px;border:3px solid #f6c344;border-radius:6px;overflow:hidden;pointer-events:none;background:#000';
      const v = pq.video; v.style.cssText = 'width:100%;height:100%;object-fit:cover;transform:scaleX(-1);display:block';
      const dot = document.createElement('i'); dot.style.cssText = 'position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#2ecc71;display:none';
      b.append(v, dot); pq.vbox = b; pq.vdot = dot; pq.vcol = '';
    }
    if (cv && pq.vbox.parentNode !== cv) cv.appendChild(pq.vbox);
    if (pq.video.paused) pq.video.play().catch(() => {});
  }
  function pqDetect(now) { // 尽量每 33ms 认一次手：手掌中间（第 9 点），镜像过来（你往右，画面上也往右）
    const v = pq.video; if (!pq.hl || !v || v.readyState < 2 || now - pq.detT < 33) return; pq.detT = now;
    let r; try { r = pq.hl.detectForVideo(v, now); } catch { return; } if (!r) return; if (r.t) now = r.t; // 后台还没认好就等下一格
    const lm = r && r.landmarks && r.landmarks[0];
    if (lm && lm[9]) { pqHand(1 - lm[9].x, lm[9].y, now); pq.hand.st = 'ok'; }
    else if (now - pq.hand.seen > 600) { pq.hand.st = 'look'; pq.hist = []; }
  }
  // 喂一个手的位置（0~1，x 往右大、y 往下大）。镜头、手指拖、测试都走这里。
  // 手的速度 = 最近 ~LB ms 的位置差 / 时间；超过 SWV 就「上膛」，再看 ARM 毫秒里最快那一下 → 挥拍（方向 + 力度）。
  // 时机用最快那一下的时间算（不是认出来的时间），认手慢一点也不会变成「太晚」。
  function pqHand(x, y, t) {
    if (!pq) return; const h = pq.hand; t = t || performance.now();
    h.rx = x; h.y = y; h.seen = t; const nx = Math.max(0, Math.min(1, (x - 0.15) / 0.7)); h.x = h.x == null ? nx : h.x * 0.4 + nx * 0.6;
    const hs = pq.hist; if (hs.length && t - hs[hs.length - 1].t > 250) hs.length = 0; // 手不见了一下又出现：不算挥
    hs.push({ x, y, t }); while (hs.length > 2 && t - hs[0].t > 300) hs.shift();
    let o = null; for (let i = hs.length - 2; i >= 0; i--) { o = hs[i]; if (t - o.t >= PQ.LB) break; }
    if (!o || t - o.t < 15) return;
    const dt = (t - o.t) / 1000, vx = (x - o.x) / dt, vy = (y - o.y) / dt, sp = Math.hypot(vx, vy);
    if (!pq.arm) { if (sp > PQ.SWV && t - pq.swT > PQ.CD) pq.arm = { t0: t, tp: t, sp, vx, vy }; return; }
    if (sp > pq.arm.sp) Object.assign(pq.arm, { tp: t, sp, vx, vy });
    if (sp < PQ.SWV * 0.7 || t - pq.arm.t0 >= PQ.ARM) pqArmFire(t);
  }
  function pqArmFire(t) { const a = pq.arm; pq.arm = null; pq.swT = t; pqFire(Math.max(-1, Math.min(1, (a.vx / a.sp) * 1.15)), Math.max(0, Math.min(1, (a.sp - PQ.SWV) / (PQ.SWP - PQ.SWV))), a.tp); }
  const pqLbl = p => (p < 0.3 ? '轻轻吊 🪶' : p > 0.72 ? '扣杀！💥' : '好球！');
  function pqSay(txt, col) { if (pq) pq.msg = { txt, col: col || '#fff', at: performance.now() }; }
  // 我挥了一下：d = 在我画面上往左(-1)~往右(+1)，p = 力度 0~1，tu = 挥的那一刻（拿来算时机）
  function pqFire(d, p, tu) {
    const G = S && S.phase === 'play' && S.game === 'pong' && S.g; if (!pq || !G || G.ph !== 'play' || !G.ids.includes(me.id)) return;
    const now = performance.now(), dT = G.team[me.id] === 1 ? -d : d; // 换成球台的左右（上面那队看过去是反的）
    pq.lastSw = { d, p, at: now }; pq.swFx[me.id] = { at: now, d: dT };
    const s = pq.shot; if (!s || s.to !== me.id || s.pend) { bcast({ t: 'sw', id: me.id, k: -1 }); return; } // 不是你的球：只是挥空（给别人看动作）
    const u = pqU(s, Math.min(now, tu || now));
    if (pq.lock[me.id] === s.k) return;
    if (u < PQ.U0) return;
    if (u < PQ.UE) { pq.lock[me.id] = s.k; pqSay('太早了！等它弹一下', '#ff7675'); }
    else if (u > PQ.UL) pqSay('太晚了！', '#ff7675');
    const m = { t: 'sw', id: me.id, k: s.k, u: +u.toFixed(3), d: +dT.toFixed(2), p: +p.toFixed(2) };
    if (role === 'host') pqTrySwing(G, m, now);
    else { bcast(m); if (u >= PQ.UE && u <= PQ.UL) pqPredict(G, s, m, now); }
  }
  // 我（不是房主）打到了：先在自己画面把球打回去，不用等房主回话（房主的 ps 到了再对一下，算法一样所以几乎不用改）
  function pqPredict(G, s, m, now) {
    const tm = G.team[me.id], x1 = pqAim(m.d), r = s.r || 0;
    const n = { k: s.k, pend: 1, by: me.id, tm, to: pqLaneOf(G, 1 - tm, x1), x0: s.x1, y0: pqHY(tm), x1, y1: pqHY(1 - tm), T: pqT(m.p, r), A: pqA(m.p), p: m.p, r: r + 1, t0: now };
    pqSetShot(n, now); pqShotFx(n, now);
  }
  // ── 每一格 ──
  function pqFrame() {
    const G = S && S.phase === 'play' && S.game === 'pong' && S.g; if (!G || !pq) return;
    const now = performance.now(), dt = Math.min(0.05, (now - pq.last) / 1000); pq.last = now;
    const el = fx.tk('pong:' + G.seed) / 1000 - 3.2, run = el >= 0 && G.ph === 'play', mine = G.ids.includes(me.id), s = pq.shot;
    if (mine) {
      pqDetect(now); if (pq.arm && now - pq.arm.t0 > PQ.ARM + 60) pqArmFire(now); // 手不见了也要把上膛的那一下打出去
      const L = pqLane(G, me.id), flip = L.t === 1; let x = pq.px[me.id];
      if (pq.hand.x != null && now - pq.hand.seen < 900) { const vlo = flip ? PQ.W - L.hi : L.lo, vhi = flip ? PQ.W - L.lo : L.hi, vx = vlo + pq.hand.x * (vhi - vlo), want = flip ? PQ.W - vx : vx; x += (want - x) * Math.min(1, dt * 16); }
      else x += (L.cx - x) * Math.min(1, dt * 3);
      pq.px[me.id] = x = Math.max(L.lo, Math.min(L.hi, x));
      if ((pq.sentX == null || Math.abs(x - pq.sentX) > 2 || now - pq.sendT > 1000) && now - pq.sendT > 80) { pq.sentX = x; pq.sendT = now; bcast({ t: 'pp', id: me.id, x: Math.round(x) }); }
      if (s && s.to === me.id && s.k !== pq.missK && pqU(s, now) > PQ.UL && G.ph === 'play') { pq.missK = s.k; if (pq.lock[me.id] !== s.k) pqSay('😵 没挥到！', '#ff7675'); }
    }
    if (role === 'host' && run) pqHost(G, dt, now);
    pqDraw(G, el, now);
  }
  // ── 房主：发球、收挥拍、判漏球、电脑 ──
  function pqNewShot(G, by, x0, x1, p, now) {
    const tm = G.team[by]; p = +p.toFixed(2); const T = pqT(p, pq.rally), A = pqA(p);
    pq.rally++; pq.serveAt = 0;
    const s = { k: (pq.sk = Math.max((pq.sk || 0) + 1, Math.floor(rNow() / 100))) /* 球的号码照房间的时间：房主重开、换房主都不会用回旧的 */, by, tm, to: pqLaneOf(G, 1 - tm, x1), x0: Math.round(x0), y0: pqHY(tm), x1: Math.round(x1), y1: pqHY(1 - tm), T, A, p, r: pq.rally, t0: now };
    pqSetShot(s, now); pqShotFx(s, now); pqSendShot(now);
    return s;
  }
  function pqSendShot(now) { pq.shotT = now; const s = pq.shot; bcast(s ? { t: 'ps', id: '', k: s.k, by: s.by, tm: s.tm, to: s.to, x0: s.x0, x1: s.x1, T: s.T, A: s.A, p: s.p, r: s.r, e: Math.round(now - s.t0) } : { t: 'ps', id: '', w: 1 }); }
  function pqShotFx(s, now) { // 新的一球（自己算的或收到的）：打的人闪一下、声音、打的是我就说好球
    pq.hitFx = { id: s.by, at: now }; sfx.tap();
    if (s.by === me.id && pq.lastSw) { const d = pq.lastSw.d; pqSay(pqLbl(s.p) + (d < -0.3 ? ' ⬅' : d > 0.3 ? ' ➡' : ''), s.p > 0.72 ? '#f6c344' : '#55efc4'); }
  }
  function pqServe(G, now) { // 发球：上一分输的那队发，轮流换人；球轻轻的，随便打到对面一条
    const t = G.serve || 0, mates = pqTeamIds(G, t), by = mates[(G.k || 0) % mates.length], opp = pqTeamIds(G, 1 - t), to = opp[Math.floor(Math.random() * opp.length)];
    const L = pqLane(G, to); pq.rally = 0;
    pqNewShot(G, by, pqLane(G, by).cx, L.lo + (L.hi - L.lo) * (0.3 + Math.random() * 0.4), 0.12, now);
  }
  const pqHits = (G, id) => Math.max(pq.hits[id] || 0, (G.hits || {})[id] || 0); // 打了几下：房主重开、刚接手的手机自己没有记，从房间里那份接下去
  function pqTrySwing(G, m, now) { // 房主判一下挥拍：是这一球、是他的球、时机在窗口里 → 回球
    const s = pq.shot; if (!s || m.k !== s.k || m.id !== s.to || pq.lock[m.id] === s.k) return false;
    const u = +m.u; if (!(u >= PQ.U0)) return false;
    if (u < PQ.UE) { pq.lock[m.id] = s.k; return false; } // 挥太早：这一球没救了
    if (u > PQ.UL) { pq.late[m.id] = s.k; return false; }
    const d = Math.max(-1, Math.min(1, +m.d || 0)), p = Math.max(0, Math.min(1, +m.p || 0));
    pq.hits[m.id] = pqHits(G, m.id) + 1;
    pqNewShot(G, m.id, s.x1, pqAim(d), p, now);
    return true;
  }
  function pqHost(G, dt, now) {
    for (const id of G.ids) if (isBot(id)) pqBot(G, id, dt, now);
    const s = pq.shot;
    if (!s) { if (!pq.serveAt) pq.serveAt = now + 900; if (now >= pq.serveAt) pqServe(G, now); }
    else if (pqU(s, now) > PQ.UL + PQ.GRACE / s.T) { // 漏球：接球那队输这一分
      const lost = 1 - s.tm, who = s.to, why = pq.lock[who] === s.k ? 'early' : pq.late[who] === s.k ? 'late' : 'none';
      pq.shot = null; pq.serveAt = now + 1700; pqSendShot(now);
      const seed = G.seed, hits = Object.fromEntries(G.ids.map(id => [id, pqHits(G, id)]).filter(x => x[1]));
      saveOne(st => {
        const g = st.g; if (!g || g.ph !== 'play' || g.seed !== seed) return false;
        const win = 1 - lost; g.score[win]++; g.k = (g.k || 0) + 1; g.pt = { k: g.k, team: win, who, why }; g.serve = lost; g.hits = hits;
        if (g.score[win] >= PQ.WIN) { g.ph = 'over'; g.win = win; g.rank = [...pqTeamIds(g, win), ...pqTeamIds(g, lost)]; if (g.ids.length > 2) awardTeam(st, pqTeamIds(g, win)); /* 一队几个人：整队都算赢 */ else award(st, g.rank); }
      });
      return;
    }
    if (now - pq.shotT > 400) pqSendShot(now);
  }
  function pqBot(G, id, dt, now) { // 电脑：球来了就过去，到时候挥（八成接得到，偶尔太早 / 太晚）
    const s = pq.shot, L = pqLane(G, id), bt = pq.bots[id] || (pq.bots[id] = { k: -1, s: 0 });
    const want = s && s.to === id ? s.x1 : L.cx, d = want - pq.px[id];
    pq.px[id] = Math.max(L.lo, Math.min(L.hi, pq.px[id] + Math.sign(d) * Math.min(Math.abs(d), 420 * dt)));
    if (now - bt.s > 90) { bt.s = now; bcast({ t: 'pp', id, x: Math.round(pq.px[id]) }); }
    if (!s || s.to !== id) return;
    if (bt.k !== s.k) { const r = Math.random(); bt.k = s.k; bt.u = r < 0.1 ? 0.5 : r < 0.18 ? 9 : 0.8 + Math.random() * 0.3; bt.p = Math.random() < 0.25 ? 0.75 + Math.random() * 0.25 : 0.15 + Math.random() * 0.45; bt.d = (Math.random() - 0.5) * 1.8; }
    if (bt.u < 9 && pqU(s, now) >= bt.u) { const m = { t: 'sw', id, k: s.k, u: bt.u, d: bt.d, p: bt.p }; bt.u = 9; pq.swFx[id] = { at: now, d: bt.d }; bcast({ t: 'sw', id, k: -1 }); pqTrySwing(G, m, now); }
  }
  // ── 画：从自己这边斜看过去的透视球台 ──
  function pqDraw(G, el, now) {
    const cv = pq.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const inG = G.ids.includes(me.id), myT = inG ? G.team[me.id] : 0, flip = myT === 1;
    // 相机：在自己那一端后面、高高的往下看
    const CY = PQ.H + 480, CZ = 960, th = Math.atan2(CZ, CY - 400), co = Math.cos(th), si = Math.sin(th);
    const raw = (x, y, z) => { const xv = flip ? PQ.W - x : x, yv = flip ? PQ.H - y : y, dd = CY - yv, rel = z - CZ; return { X: xv - PQ.W / 2, dep: dd * co - rel * si, ver: dd * si + rel * co }; };
    const nE = raw(0, flip ? 0 : PQ.H, 0), fE = raw(0, flip ? PQ.H : 0, 0), myL = raw(0, pqHY(myT), 60);
    let F = (W * 0.46) / (PQ.W / 2 / nE.dep); const span = myL.ver / myL.dep * -1 + fE.ver / fE.dep; F = Math.min(F, (H * 0.74) / span);
    const cx = W / 2, cyy = H * 0.86 + F * myL.ver / myL.dep;
    const P = (x, y, z) => { const r = raw(x, y, z), k = F / Math.max(40, r.dep); return { x: cx + r.X * k, y: cyy - r.ver * k, k }; };
    pq.view = { P, flip };
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b2735'); bg.addColorStop(1, '#0b1118'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // 字：用黑边代替 shadowBlur（手机上 shadowBlur 每一格都很贵）
    const say = (t, x, y, col, lw) => { ctx.lineJoin = 'round'; ctx.lineWidth = lw || 4; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); };
    const quad = (pts, fill, stroke, lw) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); } };
    // 台脚 + 台面
    const near = flip ? 0 : PQ.H, far = flip ? PQ.H : 0;
    quad([P(0, near, 0), P(PQ.W, near, 0), P(PQ.W, near, -26), P(0, near, -26)], '#0e3d5c');
    quad([P(0, 0, 0), P(PQ.W, 0, 0), P(PQ.W, PQ.H, 0), P(0, PQ.H, 0)], '#1565a0', 'rgba(255,255,255,.95)', 3);
    const s = pq.shot, u = s ? pqU(s, now) : 0, ud = s ? pqUD(s, now) : 0;
    if (s && u < PQ.UL) { // 接球那个人的那一条亮一下
      const L = pqLane(G, s.to), ty = s.tm === 0 ? 0 : PQ.H / 2;
      quad([P(L.lo, ty, 0), P(L.hi, ty, 0), P(L.hi, ty + PQ.H / 2, 0), P(L.lo, ty + PQ.H / 2, 0)], s.to === me.id ? 'rgba(246,195,68,.15)' : 'rgba(255,255,255,.07)');
    }
    ctx.setLineDash([]); quad([P(PQ.W / 2, 0, 0), P(PQ.W / 2, PQ.H, 0)], null, 'rgba(255,255,255,.55)', 1.5);
    // 球的影子 + 弹台的地方
    let bp = null;
    if (s) {
      bp = pqAt(s, Math.min(ud, 1.6));
      const bl = pq.blend; if (bl) { const f = 1 - (now - bl.at) / 200; if (f <= 0) pq.blend = null; else { const ff = f * f; bp = { x: bp.x + bl.dx * ff, y: bp.y + bl.dy * ff, z: bp.z + bl.dz * ff }; } }
      const onT = bp.x > -10 && bp.x < PQ.W + 10 && bp.y > -10 && bp.y < PQ.H + 10;
      if (onT && ud < 1.05) { const q = P(bp.x, bp.y, 0), r = PQ.BR * q.k * Math.max(0.5, 1.2 - bp.z / 260); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 1.2, r * 0.6, 0, 0, 7); ctx.fill(); }
      if (u > PQ.UB && u < PQ.UB + 0.25) { const bb = pqAt(s, PQ.UB), q = P(bb.x, bb.y, 0), a = 1 - (u - PQ.UB) / 0.25; ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(q.x, q.y, (10 + 30 * (1 - a)) * q.k, (5 + 15 * (1 - a)) * q.k, 0, 0, 7); ctx.stroke(); }
    }
    const ballFar = bp && (flip ? bp.y > PQ.H / 2 : bp.y < PQ.H / 2);
    const drawBall = () => { if (!bp) return; const q = P(bp.x, bp.y, bp.z), r = Math.max(4, PQ.BR * q.k); const gr = ctx.createRadialGradient(q.x - r * 0.35, q.y - r * 0.35, r * 0.15, q.x, q.y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#ff9f43'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fill(); };
    // 板：自己这边的画在最前面
    const pads = G.ids.map(id => { const p = pqPad(G, id); let x = p.x; if (s && s.to === id && u > 0.45 && u < PQ.UL) x += (s.x1 - x) * Math.min(1, (u - 0.45) / 0.3); return { id, x, y: p.y, t: p.t }; });
    const drawPad = pd => {
      const fxs = pq.swFx[pd.id], sw = fxs && now - fxs.at < 260 ? 1 - (now - fxs.at) / 260 : 0, dv = fxs ? (flip ? -fxs.d : fxs.d) : 0;
      const q = P(pd.x, pd.y, 62), r = 46 * q.k, hit = pq.hitFx && pq.hitFx.id === pd.id && now - pq.hitFx.at < 180, me1 = pd.id === me.id;
      ctx.save(); ctx.translate(q.x + dv * sw * r * 0.9, q.y - sw * r * 0.5); ctx.rotate(dv * sw * 0.9 + (pd.t === myT ? 0.35 : -0.35));
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-r * 0.16, r * 0.75, r * 0.32, r * 0.95);
      ctx.fillStyle = hit ? '#fff' : pcolor(pd.id); ctx.globalAlpha = me1 ? 1 : 0.9; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      ctx.lineWidth = Math.max(2, r * 0.12); ctx.strokeStyle = me1 ? '#f6c344' : '#222'; ctx.stroke(); ctx.restore();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${Math.max(11, Math.min(15, Math.round(r * 0.42)))}px sans-serif`; 
      say((pchar(pd.id) || '') + ' ' + (me1 ? '你' : pname(pd.id)), q.x, pd.t === myT ? q.y + r * 1.95 + 8 : q.y - r - 10, '#fff', 3);
    };
    pads.filter(pd => pd.t !== myT).forEach(drawPad);
    if (ballFar) drawBall();
    // 网
    const nY = PQ.H / 2; quad([P(-18, nY, 0), P(PQ.W + 18, nY, 0), P(PQ.W + 18, nY, PQ.NET), P(-18, nY, PQ.NET)], 'rgba(235,240,245,.35)', 'rgba(255,255,255,.9)', 2);
    if (!ballFar) drawBall();
    // 接球提示圈：到你的球，圈越缩越小，变绿就挥
    if (s && s.to === me.id && u < PQ.UL) {
      const q = P(s.x1, s.y1, 60), ok = u >= PQ.UE, r = Math.max(14, 40 * q.k) * (1 + Math.max(0, 1 - u) * 1.6);
      ctx.strokeStyle = ok ? '#2ecc71' : 'rgba(255,255,255,.6)'; ctx.lineWidth = ok ? 5 : 3; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 22px sans-serif'; 
      say(ok ? '挥！' : '🫵 你的球', W / 2, H * 0.5, ok ? '#2ecc71' : '#f6c344', 5);
    }
    pads.filter(pd => pd.t === myT).forEach(drawPad);
    // 自己的镜头小画面（DOM 的 <video>）：框的颜色 + 手的点，变了才改
    if (pq.vbox) {
      const col = pq.hand.st === 'ok' ? '#2ecc71' : '#f6c344'; if (pq.vcol !== col) { pq.vcol = col; pq.vbox.style.borderColor = col; }
      const dk = pq.hand.st === 'ok' && pq.hand.rx != null ? Math.round(pq.hand.rx * 96) + ',' + Math.round(pq.hand.y * 72) + (pq.arm ? 'a' : '') : '';
      if (pq.vdk !== dk) { pq.vdk = dk; const d = pq.vdot.style; if (!dk) d.display = 'none'; else { d.display = 'block'; d.left = pq.hand.rx * 100 + '%'; d.top = pq.hand.y * 100 + '%'; d.background = pq.arm ? '#f6c344' : '#2ecc71'; } }
    }
    const hs = { ok: '✋ 认到手了：球来就挥', look: '✋ 把手举到镜头前面', load: '⏳ 在载入认手（第一次比较久）…', cam: '📷 等镜头…', nocam: '👆 没有镜头：手指往前一甩', nohand: '👆 认不了手：手指往前一甩', off: '👆 手指往前一甩（📷 开镜头可以用手挥）' }[pq.hand.st] || '';
    if (inG && G.ph === 'play') { ctx.font = '800 13px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; say(hs, W - 10 - nzAt(1), 12, '#fff', 3); }
    // 上一下挥拍的力度条 + 方向
    if (inG && pq.lastSw && now - pq.lastSw.at < 1500) {
      const L = pq.lastSw, bw = 90, bx = 12 + nzAt(0), by = H - 26; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(bx, by, bw, 10);
      ctx.fillStyle = L.p > 0.72 ? '#ff7675' : L.p < 0.3 ? '#74b9ff' : '#55efc4'; ctx.fillRect(bx, by, bw * Math.max(0.06, L.p), 10);
      ctx.font = '800 12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; say('力度 ' + Math.round(L.p * 100) + (L.d < -0.3 ? '  ⬅ 往左' : L.d > 0.3 ? '  往右 ➡' : '  ⬆ 中间'), bx, by - 3, '#fff', 3);
    }
    if (pq.msg && now - pq.msg.at < 1100) { const a = 1 - (now - pq.msg.at) / 1100; ctx.globalAlpha = Math.min(1, a * 2); ctx.font = '900 30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; say(pq.msg.txt, W / 2, H * 0.38 - (1 - a) * 20, pq.msg.col, 6); ctx.globalAlpha = 1; }
    if (el < 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 80px sans-serif'; say(String(Math.ceil(-el)), W / 2, H / 2, '#ffe08a', 8); }
  }
  GAMES.pong = {
    icon: '🏓', name: '手挥大乒乓', sub: '开镜头，在空中挥手打来打去',
    how: '分两队，从你这边看过去是球台，对手在对面。开前置镜头，把手举到镜头前：球飞过来、在你这边台上弹一下、圈变绿的时候，手快速挥一下就把球打回去。往左挥球去左边、往右挥去右边；轻轻挥是吊球，大力挥是扣杀。挥太早、太晚、没挥都算漏球，对面得 1 分，先 7 分赢。一队几个人就把球台分几条，球到谁那条谁挥（大声喊「你的！」）。认不到手就用手指：在球台上往前一甩。',
    tags: ['对战', '派对'], color: '#ff9f43', min: 1, max: 8, chips: false, full: true, fresh: 3,
    settings() { return '<p class="hint">第一次要下载认手的模型（约 8MB），等几秒。手机放远一点、立起来，让镜头看到你的手，挥的时候手要快。一个人也可以玩（电脑陪你）。</p>'; },
    start(st, ids) {
      ids = shuffle(ids.slice()); let k = 0;
      while (ids.length < 2 || ids.length % 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      const team = {}; ids.forEach((id, i) => { team[id] = i % 2; });
      return { ids, team, score: [0, 0], seed: Math.floor(Math.random() * 1e9), ph: 'play', serve: Math.random() < 0.5 ? 0 : 1, k: 0, pt: null, rank: [], win: null, hits: {} };
    },
    view: st => st.g, stop: pqStop,
    onMsg(m) {
      if (!pq) return; const now = performance.now();
      if (m.t === 'pp') { if (m.id !== me.id && !(role === 'host' && isBot(m.id))) pq.px[m.id] = +m.x || PQ.W / 2; }
      else if (m.t === 'ps' && role !== 'host') {
        if (m.w) { pq.shot = null; pq.blend = null; return; }
        const s = pq.shot, e = m.e || 0;
        if (s && m.k < s.k) return; // 旧的（晚到的）
        if (!s || s.k !== m.k || s.pend) {
          if (s && s.pend && m.k === s.k) return; // 我已经打回去了，这是房主补发的上一球
          const mine = s && s.pend && m.by === me.id; // 房主确认我刚才那一下：用房主的数字，时间照我的（不要跳）
          const n = { k: m.k, by: m.by, tm: m.tm, to: m.to, x0: m.x0, x1: m.x1, y0: pqHY(m.tm), y1: pqHY(1 - m.tm), T: m.T, A: m.A, p: m.p, r: m.r, t0: mine ? s.t0 : now - e };
          pqSetShot(n, now); if (!mine && e < 600) pqShotFx(n, now);
        }
        else if (Math.abs(now - e - s.t0) > (s.by === me.id ? 800 : 150)) pqRetime(s, now - e, now);
      }
      else if (m.t === 'sw') { if (m.id !== me.id) pq.swFx[m.id] = { at: now, d: +m.d || 0 }; if (role === 'host' && m.k >= 0 && S && S.g) pqTrySwing(S.g, m, now); }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', camOn = !pq || pq.camOn;
      const myT = g.team[V.you] != null ? g.team[V.you] : 0;
      const end = done ? `<div class="endcard"><h3>${g.win === myT && inG ? '🏆 你们赢了' : '🏓 ' + esc(pname(g.rank[0])) + ' 那队赢了'}</h3><div class="sub">${g.score[g.win]} : ${g.score[1 - g.win]}</div>${g.rank.map(id => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${g.team[id] === g.win ? '🏆' : ''}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><span class="cm-kn">🏓 ${(g.hits || {})[id] || 0}</span></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="pqAgain">再来一局</button><button class="btn" id="pqLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="pqcv">${end}</div>${inG && !done ? `<div class="pq-bar"><span>${esc(g.team[V.you] === 0 ? '🔵' : '🔴')} 你们 <b>${g.score[myT]}</b> : <b>${g.score[1 - myT]}</b> 对手</span><button class="btn" id="pqCam">${camOn ? '📷 关镜头' : '📷 开镜头'}</button></div>` : ''}`,
        bind() {
          const s = pqSetup(V), cv = $('#pqcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild); pqVidBox(!done);
          if (inG && !done && !s.camAsk) { s.camAsk = 1; pqCamOn(); }
          on('pqAgain', lobby.start); on('pqLobby', lobby.toLobby);
          const cam = $('#pqCam'); if (cam) cam.onclick = () => { s.camOn = !s.camOn; store.set('pg.cam', s.camOn); if (s.camOn) pqCamOn(); else pqCamOff(); render(true); };
          if (inG && !done) { // 手指：拖着就是手在动（板跟着），往前一甩 = 挥拍（跟镜头认手同一套算速度）
            const c = s.canvas; c.style.pointerEvents = 'auto';
            const mv = e => { if (!pq) return; const r = c.getBoundingClientRect(); pqHand((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, performance.now()); };
            c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} if (pq) pq.hist = []; mv(e); };
            c.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') mv(e); };
          }
          if (g.pt && fx.once('pqp:' + g.seed + ':' + g.pt.k)) {
            const ours = g.pt.team === myT, why = { early: '挥太早', late: '挥太晚', none: '没挥到' }[g.pt.why] || '漏球', who = g.pt.who === V.you ? '你' : pname(g.pt.who);
            ours ? sfx.win() : sfx.lose(); fx.toast((ours ? '🎉 你们得分！' : '😱 对手得分！') + (g.pt.who ? `（${who}${why}）` : ''));
          }
          if (done && fx.once('pqdone:' + g.seed)) (g.win === myT && inG) ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };
