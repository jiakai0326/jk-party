  // ═════════ 🏹 手势射箭（2026-12-15 加）═════════
  // 开前置镜头认手（重用乒乓的 pqLoadVision）：拇指和食指捏住 = 拉住弓弦，手往后拉（离镜头远 / 往下拉）= 拉满，手指一放开 = 射。
  // 瞄准看手的位置；认不到手 / 没镜头就用手指：按住你要射的地方，往下拖拉弓，放手射。
  // 拉越满飞越直越远，没拉满会掉下去；每支箭的风不一样（大家同一支箭同样的风）。
  // 三局两胜：每局每人 4 支（或 45 秒），这局环数最高的拿下（同分比 10 环几支、再比最好那一支，还一样就都算赢）。先赢 2 局的赢。
  // 第 1 局小风、第 2 局大风、第 3 局靶会左右动。每一箭自己存进 st.g.sc（这局的），一局完房主把它搬进 g.hist、算谁赢，
  // 局间出小结算（ph 'round'，5 秒或房主按就进下一局），打完出大结算（ph 'over'）。电脑由房主射。
  // 世界坐标用米：眼睛在 (0, 1.5, 0) 看 -z，靶在 20 米外。three.js 用镜头大逃杀的 cmLoad3()，载不到就画 2D。
  const BW = { N: 4, ROUNDS: 3, WINS: 2, GAP: 5.5, LIMIT: 45, D: 20, TY: 1.5, R: 0.8, RING: 0.08, AX: 1.6, AY: 1.6, VMIN: 12, VMAX: 40, G: 9.8, OY: 1.4, SW: 0.09, VIS: 3.8, BALE_W: 1.6, BALE_H: 2.4 };
  let bw = null;
  const bwComp = () => 0.5 * BW.G * (BW.D / BW.VMAX) ** 2; // 瞄具照「拉满」校准：拉满刚好打到准星
  const bwPower = pull => Math.max(0, Math.min(1, pull / 0.9)); // 拉到 90% 就算满
  const bwTX = (rd, s) => (rd >= 3 ? 0.5 * Math.sin(s * 1.1) : 0); // 靶的左右位置（第 3 局会动）
  const bwPts = d => (d > BW.R ? 0 : Math.max(1, 10 - Math.floor(d / BW.RING)));
  const bwSum = a => a.reduce((x, y) => x + y, 0), bwTens = a => a.filter(p => p === 10).length, bwBest = a => Math.max(0, ...a);
  const bwShots = (g, id) => ((g.sc || {})[id] || []); // 这一局的
  const bwTotal = (g, id) => bwSum(bwShots(g, id));
  const bwAll = (g, id) => [...(g.hist || []).flatMap(h => h.sc[id] || []), ...bwShots(g, id)]; // 全部局加起来
  const bwCmpRound = (g, a, b) => bwTotal(g, b) - bwTotal(g, a) || bwTens(bwShots(g, b)) - bwTens(bwShots(g, a)) || bwBest(bwShots(g, b)) - bwBest(bwShots(g, a));
  const bwRoundWin = g => { const s = g.ids.slice().sort((a, b) => bwCmpRound(g, a, b)); return s.filter(id => !bwCmpRound(g, id, s[0])); }; // 一样的都算赢
  const bwWins = (g, id) => (g.wins || {})[id] || 0;
  const bwRank = g => g.ids.slice().sort((a, b) => bwWins(g, b) - bwWins(g, a) || bwSum(bwAll(g, b)) - bwSum(bwAll(g, a)) || bwTens(bwAll(g, b)) - bwTens(bwAll(g, a)));
  const bwEl = G => (G.ph === 'play' ? fx.tk('bow:' + G.seed + ':' + G.round) / 1000 - 3 : 0); // 这一局开始几秒（前 3 秒倒数）
  function bwWinds(seed, rd) { const r = cmRng((seed ^ 0x5bd1e995) + rd * 7919), w = []; for (let i = 0; i < BW.N; i++) w.push(Math.round((r() * 2 - 1) * (rd === 1 ? 1.2 : 2.4) * 10) / 10); return w; }
  function bwStop() {
    if (!bw) return; cancelAnimationFrame(bw.raf); bwPtrOff();
    if (bw.r3) { try { bw.r3.renderer.dispose(); } catch {} }
    if (bw.stream) bw.stream.getTracks().forEach(t => t.stop());
    bw = null;
  }
  function bwSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (bw && bw.key === key) return bw; bwStop();
    bw = { key, seed: g.seed, canvas: document.createElement('canvas'), round: null, wind: [], aim: { x: 0, y: BW.TY }, draw: null, fly: null, mine: [], myN: 0, nextAt: 0, msg: null, sway: BW.SW, botGap: [3, 5],
      hand: { st: 'off', seen: 0, pinch: false }, video: null, stream: null, hl: null, detT: 0, camOn: store.get('pg.cam', true) !== false, bots: {}, endAt: 0, ended: false, nextRd: null, view: null, last: performance.now() };
    bwNewRound(g);
    const loop = () => { if (!bw || bw.key !== key) return; bwFrame(); bw.raf = requestAnimationFrame(loop); }; bw.raf = requestAnimationFrame(loop);
    return bw;
  }
  function bwNewRound(G) { // 换局：清掉插着的箭、换风
    bw.round = G.round; bw.wind = bwWinds(G.seed, G.round); bw.myN = bwShots(G, me.id).length; bw.mine = []; bw.fly = null; bw.draw = null; bw.endAt = 0; bw.ended = false; bw.msg = null;
    const r3 = bw.r3; if (r3) { for (const a of r3.arrows) if (a.parent) a.parent.remove(a); r3.arrows = []; r3.n = 0; }
  }
  // ── 镜头 + 认手（跟乒乓同一个模型）──
  async function bwCamOn() {
    if (!bw || bw.stream || !bw.camOn) return; const k = bw.key;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { bw.hand.st = 'nocam'; return; }
    bw.hand.st = 'cam';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
      if (!bw || bw.key !== k || !bw.camOn) { s.getTracks().forEach(t => t.stop()); return; }
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); v.srcObject = s; v.play().catch(() => {});
      bw.stream = s; bw.video = v; bw.hand.st = 'load';
    } catch { if (bw && bw.key === k) bw.hand.st = 'nocam'; return; }
    try { const hl = await pqLoadVision(); if (!bw || bw.key !== k) return; bw.hl = hl; bw.hand.st = 'look'; }
    catch { if (bw && bw.key === k) bw.hand.st = 'nohand'; }
  }
  function bwCamOff() { if (!bw) return; if (bw.stream) bw.stream.getTracks().forEach(t => t.stop()); bw.stream = null; bw.video = null; bw.hl = null; bw.hand.st = 'off'; if (bw.draw && bw.draw.src === 'hand') bw.draw = null; }
  function bwDetect(now) {
    const v = bw.video; if (!bw.hl || !v || v.readyState < 2 || now - bw.detT < 40) return; bw.detT = now;
    let r; try { r = bw.hl.detectForVideo(v, now); } catch { return; } if (!r) return; if (r.t) now = r.t; // 后台还没认好就等下一格
    bwHand(r && r.landmarks && r.landmarks[0], now);
  }
  // 一格手的 21 个点（MediaPipe 格式，x/y 0–1，镜头画面没镜像）→ 瞄准 / 捏住 / 拉 / 放
  function bwHand(lm, now) {
    if (!bw) return; const h = bw.hand;
    if (!lm || !lm[9]) { if (now - h.seen > 500) { if (h.st === 'ok') h.st = 'look'; if (bw.draw && bw.draw.src === 'hand') { bw.draw = null; bwSay('手不见了，重新捏', '#ffb15c'); } h.pinch = false; } return; }
    const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y), sc = d(0, 9) || 0.001, pr = d(4, 8) / sc;
    const px = 1 - (lm[4].x + lm[8].x) / 2, py = (lm[4].y + lm[8].y) / 2; // 捏的那一点（镜像过，跟自拍一样）
    h.seen = now; h.st = 'ok'; h.x = px; h.y = py; h.sc = sc; h.pr = pr;
    const pinch = h.pinch ? pr < 0.55 : pr < 0.35;
    if (!bw.draw) {
      const ax = clamp((px - 0.5) / 0.3, -1, 1) * BW.AX, ay = BW.TY + clamp((0.5 - py) / 0.3, -1, 1) * BW.AY;
      bw.aim.x += (ax - bw.aim.x) * 0.55; bw.aim.y += (ay - bw.aim.y) * 0.55;
      if (pinch && !h.pinch) bwDrawStart('hand', { x: px, y: py, sc, ax: bw.aim.x });
    } else if (bw.draw.src === 'hand') {
      if (!pinch) bwRelease(); // 放开的那一格不更新瞄准（手指张开，捏的那一点会跳）
      else {
        const a = bw.draw.a, pull = Math.max((a.sc - sc) / (a.sc * 0.4), (py - a.y) / 0.22);
        bw.draw.pull = clamp(pull, 0, 1);
        bw.aim.x = clamp(a.ax + (px - a.x) / 0.3 * BW.AX * 0.5, -BW.AX, BW.AX); // 拉的时候还可以左右微调；上下锁住（因为往下拉）
      }
    }
    h.pinch = pinch;
  }
  // ── 拉弓 / 放 / 飞 / 中 ──
  function bwCan(G) {
    if (!bw || !G || G.ph !== 'play' || G.round !== bw.round || !G.ids.includes(me.id) || bw.fly) return false;
    const el = bwEl(G); if (el < 0 || el > BW.LIMIT) return false;
    return bw.myN < BW.N && performance.now() >= bw.nextAt;
  }
  function bwDrawStart(src, a) {
    const G = S && S.game === 'bow' && S.g; if (!bwCan(G)) return false;
    bw.draw = { src, a, pull: 0, t0: performance.now() }; sfx.rope(); return true;
  }
  function bwRelease() {
    const dr = bw && bw.draw; if (!dr) return; bw.draw = null;
    if (dr.pull < 0.12) { bwSay('没拉开，再拉一次', '#ffb15c'); return; }
    bwShoot(dr.pull);
  }
  function bwSwayAt(now, power) { const t = now / 1000, k = bw.sway * (0.25 + 0.75 * power); return { x: k * Math.sin(t * 1.7), y: k * 0.8 * Math.sin(t * 2.3 + 1) }; }
  // 算一支箭：从 (0, OY, 0) 射向准星（加上拉满的补偿），重力往下拉，风往旁边推
  function bwCalc(i, aim, power) {
    const v = BW.VMIN + (BW.VMAX - BW.VMIN) * power, T = BW.D / v, wind = bw ? bw.wind[i] || 0 : 0, y0 = BW.OY, k = (aim.y + bwComp() - y0) / T, kx = aim.x / T;
    const at = t => ({ x: kx * t + 0.5 * wind * t * t, y: y0 + k * t - 0.5 * BW.G * t * t, z: -v * t });
    const end = at(T);
    if (end.y > 0) return { i, v, T, tEnd: T, wind, power, at, x: end.x, y: end.y, ground: false };
    const tg = (k + Math.sqrt(k * k + 2 * BW.G * y0)) / BW.G, p = at(tg); // 还没到靶就掉到地上
    return { i, v, T, tEnd: tg, wind, power, at, x: p.x, y: 0, z: p.z, ground: true };
  }
  function bwShoot(pull, aimIn) {
    const G = S && S.game === 'bow' && S.g; if (!bw || !G) return null;
    const now = performance.now(), power = bwPower(pull), sw = bwSwayAt(now, power), aim = aimIn || { x: bw.aim.x + sw.x, y: bw.aim.y + sw.y };
    const i = bw.myN; if (i >= BW.N) return null;
    const f = bwCalc(i, aim, power); f.t0 = now; f.dur = Math.max(450, f.tEnd * 1600); f.seed = G.seed; f.rd = G.round;
    bw.fly = f; bw.myN++; sfx.whoosh(); fx.vib(15);
    return f;
  }
  function bwLand(f, now) {
    bw.fly = null; bw.nextAt = now + 700;
    let pts = 0, stick;
    if (f.ground) { stick = { k: 'ground', x: f.x, y: 0, z: f.z }; bwSay('掉地上了 😅 要拉满', '#ffb15c'); sfx.hit(); }
    else {
      const tx = bwTX(f.rd, now / 1000), dx = f.x - tx, dy = f.y - BW.TY; pts = bwPts(Math.hypot(dx, dy));
      if (pts) {
        stick = { k: 'tgt', dx, dy };
        if (pts === 10) { bwSay('🎯 正中红心！+10', '#ffd84a', 1); sfx.big(); fx.confetti(40); fx.vib(80); }
        else if (pts >= 8) { bwSay('🔥 +' + pts, '#ffd84a', 1); sfx.ok(); fx.confetti(14); fx.vib(40); }
        else { bwSay('+' + pts, '#fff'); sfx.hit(); fx.vib(25); }
      } else {
        stick = Math.abs(f.x) < BW.BALE_W && f.y < BW.BALE_H ? { k: 'bale', x: f.x, y: f.y } : null;
        bwSay(stick ? '脱靶，打到草堆' : '飞走了 💨', '#ffb15c'); sfx.err();
      }
    }
    const shot = { i: f.i, pts, stick, at: now, fresh: 1 }; bw.mine.push(shot); bw.r3dirty = 1;
    bwRecord(me.id, pts, f.seed, f.rd);
    return shot;
  }
  function bwSay(t, c, big) { if (bw) bw.msg = { t, c: c || '#fff', big: !!big, at: performance.now() }; }
  function bwRecord(id, pts, seed, rd) {
    return saveOne(st => {
      const g = st.g; if (st.game !== 'bow' || !g || g.seed !== seed || g.ph !== 'play' || g.round !== rd) return false;
      const a = (g.sc[id] = g.sc[id] || []); if (a.length >= BW.N) return false; a.push(pts);
    });
  }
  // ── 手指：按住要射的地方，往下拖拉弓，放手射 ──
  function bwPtrOff() { if (bw && bw.ptr) { window.removeEventListener('pointermove', bw.ptr.mv); window.removeEventListener('pointerup', bw.ptr.up); window.removeEventListener('pointercancel', bw.ptr.up); bw.ptr = null; } }
  function bwPtrDown(e) {
    const G = S && S.game === 'bow' && S.g, v = bw && bw.view; if (!v || !bwCan(G) || bw.draw) return;
    e.preventDefault(); const r = bw.canvas.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    bw.aim.x = clamp((sx - v.W / 2) / v.f * BW.D, -BW.AX, BW.AX); bw.aim.y = clamp(BW.TY + (v.H / 2 - sy) / v.f * BW.D, BW.TY - BW.AY, BW.TY + BW.AY);
    if (!bwDrawStart('touch', { sy: e.clientY })) return;
    bwPtrOff();
    const mv = ev => { if (bw && bw.draw && bw.draw.src === 'touch' && bw.view) bw.draw.pull = clamp((ev.clientY - bw.draw.a.sy) / (bw.view.H * 0.3), 0, 1); };
    const up = ev => { mv(ev); bwPtrOff(); if (bw && bw.draw && bw.draw.src === 'touch') bwRelease(); };
    bw.ptr = { mv, up }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  // ── 每一格 ──
  function bwFrame() {
    const G = S && S.phase === 'play' && S.game === 'bow' && S.g; if (!G || !bw) return;
    if (G.ph === 'play' && bw.round !== G.round) bwNewRound(G);
    const now = performance.now(), el = bwEl(G);
    if (G.ph === 'over' && bw.stream) bwCamOff(); // 打完了：镜头关掉
    if (G.ids.includes(me.id) && !(bw.draw && bw.draw.src === 'touch') && (bw.draw || (G.ph === 'play' && bw.myN < BW.N && el <= BW.LIMIT))) bwDetect(now); // 用得到才认手（最吃电）：我射完了、看成绩、用手指拉的时候不认
    if (bw.fly && now - bw.fly.t0 >= bw.fly.dur) bwLand(bw.fly, now);
    if (role === 'host' && ((G.ph === 'play' && el >= 0) || G.ph === 'round')) bwHost(G, el, now);
    if (bw.r3) bw3Draw(G, el, now); else bw2Draw(G, el, now);
  }
  function bwHost(G, el, now) {
    if (G.ph === 'round') { // 局间：5.5 秒后自动进下一局
      if (!bw.nextRd || bw.nextRd.r !== G.round) bw.nextRd = { r: G.round, at: now + BW.GAP * 1000 };
      if (now >= bw.nextRd.at && !bw.nextRd.sent) { const n = bw.nextRd; n.sent = 1; bwNext(G.round).then(() => { n.sent = 0; }); }
      return;
    }
    for (const id of G.ids) if (isBot(id)) { // 电脑：每 3–5 秒射一支，大多中 6–10 环
      const k = id + ':' + G.round, b = bw.bots[k] || (bw.bots[k] = { next: 1.5 + Math.random() * 2, n: bwShots(G, id).length });
      if (b.n < BW.N && el >= b.next) { b.n++; b.next = el + bw.botGap[0] + Math.random() * (bw.botGap[1] - bw.botGap[0]); const r = Math.abs((Math.random() + Math.random() + Math.random() - 1.5) * 0.38); bwRecord(id, Math.random() < 0.08 ? 0 : bwPts(r), G.seed, G.round); }
    }
    const all = G.ids.every(id => bwShots(G, id).length >= BW.N);
    if ((all || el > BW.LIMIT + 2) && !bw.ended) {
      if (!bw.endAt) bw.endAt = now + 1600;
      if (now >= bw.endAt) { bw.ended = true; const k = bw.key; bwEndRound(G.seed, G.round).then(() => { if (bw && bw.key === k) bw.ended = false; }); }
    }
  }
  function bwEndRound(seed, rd) { // 这局谁赢 → 有人赢 2 局（或打完 3 局）就结束，不然出局间结算
    return saveSure(st => {
      const g = st.g; if (st.game !== 'bow' || !g || g.seed !== seed || g.ph !== 'play' || g.round !== rd) return false;
      const win = bwRoundWin(g); g.hist.push({ sc: g.sc, win }); win.forEach(id => { g.wins[id] = (g.wins[id] || 0) + 1; });
      g.sc = Object.fromEntries(g.ids.map(id => [id, []]));
      if (Math.max(...g.ids.map(id => bwWins(g, id))) >= BW.WINS || g.round >= BW.ROUNDS) { g.ph = 'over'; g.rank = bwRank(g); award(st, g.rank); }
      else g.ph = 'round';
    }, () => role === 'host');
  }
  function bwNext(rd) { const seed = S && S.g && S.g.seed; return saveSure(st => { const g = st.g; if (st.game !== 'bow' || !g || g.seed !== seed || g.ph !== 'round' || g.round !== rd) return false; g.round++; g.ph = 'play'; }, () => role === 'host'); }
  function bwCamView(W, H) { // 视野：窄的那边看得到 BW.VIS 米（靶大概占画面一半宽）
    const visH = W < H ? BW.VIS * H / W : BW.VIS, f = H * BW.D / visH, fov = 2 * Math.atan(visH / 2 / BW.D) * 180 / Math.PI;
    return { W, H, f, fov, P: (x, y, z) => ({ x: W / 2 + x / -z * f, y: H / 2 - (y - BW.TY) / -z * f }) };
  }
  // ── 3D ──
  function bwTex(draw, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function bwFace(ctx, W) { // 靶面：白白黑黑蓝蓝红红黄黄
    const cols = ['#f4f1ea', '#f4f1ea', '#222', '#222', '#2f8fe0', '#2f8fe0', '#e5483b', '#e5483b', '#f6c90e', '#f6c90e'];
    ctx.fillStyle = '#d8b66a'; ctx.fillRect(0, 0, W, W);
    for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(W / 2, W / 2, (W / 2) * (1 - i / 10), 0, 7); ctx.fillStyle = cols[i]; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = i === 2 || i === 3 ? '#777' : 'rgba(0,0,0,.45)'; ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 8, W / 2); ctx.lineTo(W / 2 + 8, W / 2); ctx.moveTo(W / 2, W / 2 - 8); ctx.lineTo(W / 2, W / 2 + 8); ctx.stroke();
  }
  function bw3Init() {
    if (!bw || bw.r3 || bw.no3d || !window.THREE) return;
    const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true }); } catch { bw.no3d = 1; return; }
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    const scene = new T.Scene(); scene.background = bwTex((c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5aa9e6'); gr.addColorStop(0.55, '#bfe3f7'); gr.addColorStop(1, '#eaf6e0'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 4, 256);
    scene.fog = new T.Fog(0xcfe8f3, 30, 90);
    const cam = new T.PerspectiveCamera(15, 1, 0.1, 300); cam.position.set(0, BW.TY, 0); cam.lookAt(0, BW.TY, -1);
    scene.add(new T.HemisphereLight(0xffffff, 0x5a7a3a, 1.15)); const sun = new T.DirectionalLight(0xfff2d8, 1.1); sun.position.set(6, 12, 8); scene.add(sun);
    const ground = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshLambertMaterial({ color: 0x6fae4c })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const lane = new T.Mesh(new T.PlaneGeometry(3.2, BW.D + 2), new T.MeshLambertMaterial({ color: 0x8cc463 })); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.01, -(BW.D + 2) / 2); scene.add(lane);
    for (let z = 5; z < BW.D; z += 5) { const m = new T.Mesh(new T.PlaneGeometry(3.2, 0.06), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, -z); scene.add(m); }
    // 草堆 + 靶（靶挂在草堆前面）
    const bale = new T.Mesh(new T.BoxGeometry(BW.BALE_W * 2, BW.BALE_H, 1), new T.MeshLambertMaterial({ map: bwTex((c, w, h) => { c.fillStyle = '#d4ad55'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.strokeStyle = Math.random() < 0.5 ? '#b88d36' : '#ecca7a'; c.lineWidth = 1.5; const x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 8); c.stroke(); } }, 256, 192) }));
    bale.position.set(0, BW.BALE_H / 2, -BW.D - 0.56); scene.add(bale);
    const tgt = new T.Group(); tgt.position.set(0, BW.TY, -BW.D); scene.add(tgt);
    const rim = new T.MeshLambertMaterial({ color: 0xc9a24a }), face = new T.MeshLambertMaterial({ map: bwTex(bwFace, 512) });
    const disc = new T.Mesh(new T.CylinderGeometry(BW.R, BW.R, 0.12, 64), [rim, face, rim]); disc.rotation.x = Math.PI / 2; tgt.add(disc);
    // 两边的树、风旗
    const trunk = new T.MeshLambertMaterial({ color: 0x6b4a2b }), leaf = new T.MeshLambertMaterial({ color: 0x3f8a3a }), leaf2 = new T.MeshLambertMaterial({ color: 0x4fa046 }), rr = cmRng(7);
    for (let i = 0; i < 18; i++) { const sx = i % 2 ? 1 : -1, x = sx * (4 + rr() * 7), z = -6 - rr() * 40, s = 0.8 + rr() * 0.9, t = new T.Group(); const tr = new T.Mesh(new T.CylinderGeometry(0.12 * s, 0.16 * s, 1.4 * s, 8), trunk); tr.position.y = 0.7 * s; t.add(tr); const cn = new T.Mesh(new T.ConeGeometry(1.0 * s, 2.6 * s, 10), i % 3 ? leaf : leaf2); cn.position.y = 2.6 * s; t.add(cn); t.position.set(x, 0, z); scene.add(t); }
    const pole = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 3.2, 8), new T.MeshLambertMaterial({ color: 0xeeeeee })); pole.position.set(-2.1, 1.6, -BW.D * 0.6); scene.add(pole);
    const flagG = new T.Group(); flagG.position.set(-2.1, 3.0, -BW.D * 0.6); scene.add(flagG);
    const flag = new T.Mesh(new T.PlaneGeometry(0.9, 0.42), new T.MeshLambertMaterial({ color: 0xff5e57, side: T.DoubleSide })); flag.position.x = 0.45; flagG.add(flag);
    renderer.domElement.className = 'bw3d';
    bw.r3 = { renderer, scene, cam, tgt, flagG, flag, arrows: [], flyA: null, W: 0, H: 0, n: 0 };
    const cv = $('#bwcv'); if (cv) cv.insertBefore(renderer.domElement, cv.firstChild);
  }
  function bw3Arrow(col) { // 箭：尖在原点、往 +z；后面三片羽毛（玩家颜色）
    const T = THREE, g = new T.Group();
    const shaft = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.75, 6), new T.MeshLambertMaterial({ color: 0x6b4a2b })); shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.375; g.add(shaft);
    const tip = new T.Mesh(new T.ConeGeometry(0.028, 0.08, 6), new T.MeshLambertMaterial({ color: 0x555555 })); tip.rotation.x = Math.PI / 2; tip.position.z = 0.02; g.add(tip);
    const fm = new T.MeshLambertMaterial({ color: new T.Color(col), side: T.DoubleSide });
    for (let k = 0; k < 3; k++) { const fl = new T.Mesh(new T.PlaneGeometry(0.1, 0.16), fm); fl.position.set(0, 0, -0.66); fl.rotation.set(Math.PI / 2, 0, 0); const p = new T.Group(); p.rotation.z = k * Math.PI * 2 / 3; fl.position.x = 0.05; p.add(fl); g.add(p); }
    const nock = new T.Mesh(new T.SphereGeometry(0.038, 10, 8), fm); nock.position.z = -0.75; g.add(nock); // 从后面看得到的彩色尾巴
    return g;
  }
  function bw3Draw(G, el, now) {
    const r3 = bw.r3, T = THREE, cv = r3.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const v = (bw.view = bwCamView(W, H));
    if (r3.W !== W || r3.H !== H) { r3.W = W; r3.H = H; r3.renderer.setSize(W, H, false); r3.cam.aspect = W / H; r3.cam.fov = v.fov; r3.cam.updateProjectionMatrix(); }
    const ci = Math.min(BW.N - 1, bw.fly ? bw.fly.i : bw.myN);
    r3.tgt.position.x = bwTX(bw.round, now / 1000);
    const wd = bw.wind[ci] || 0; r3.flagG.rotation.y = (wd >= 0 ? 0 : Math.PI) + Math.sin(now / 180) * 0.25 * (0.3 + Math.abs(wd) / 2.4); r3.flag.scale.y = 0.4 + Math.min(1, Math.abs(wd) / 2.4) * 0.6;
    while (r3.n < bw.mine.length) { // 新插上去的箭
      const s = bw.mine[r3.n++], st = s.stick; if (!st) continue; const a = bw3Arrow(pcolor(me.id));
      if (st.k === 'tgt') { a.position.set(st.dx, st.dy, 0.02); a.rotation.set(0.08 - st.dy * 0.12, Math.PI + 0.1 * Math.sin(r3.n * 2.3), 0); r3.tgt.add(a); }
      else if (st.k === 'bale') { a.position.set(st.x, st.y, -BW.D - 0.03); a.rotation.set(0.05, Math.PI, 0); r3.scene.add(a); }
      else { a.position.set(st.x, 0.02, st.z); a.rotation.set(-0.5, Math.PI, 0); r3.scene.add(a); }
      r3.arrows.push(a);
    }
    if (bw.fly) { // 飞的箭（跟着抛物线，箭头朝飞的方向）
      const f = bw.fly, q = Math.min(1, (now - f.t0) / f.dur), t = q * f.tEnd, p = f.at(t), p2 = f.at(t + 0.01);
      if (!r3.flyA) { r3.flyA = bw3Arrow(pcolor(me.id)); r3.flyA.scale.setScalar(1.5); r3.scene.add(r3.flyA); }
      r3.flyA.visible = p.z < -1.2; r3.flyA.position.set(p.x, p.y, p.z); r3.flyA.lookAt(p2.x, p2.y, p2.z);
    } else if (r3.flyA) r3.flyA.visible = false;
    r3.renderer.render(r3.scene, r3.cam);
    bwHud(G, el, now, v, true);
  }
  // ── 2D（没有 three.js / WebGL 的时候）──
  function bw2Draw(G, el, now) {
    const c = bw.canvas, W = c.clientWidth, H = c.clientHeight; if (!W || !H) return;
    const v = (bw.view = bwCamView(W, H)), ctx = bwCtx(c, W, H), P = v.P;
    const sky = ctx.createLinearGradient(0, 0, 0, H / 2); sky.addColorStop(0, '#5aa9e6'); sky.addColorStop(1, '#d6eef8'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H / 2 + 1);
    ctx.fillStyle = '#6fae4c'; ctx.fillRect(0, H / 2, W, H / 2);
    const tx = bwTX(bw.round, now / 1000);
    const b0 = P(-BW.BALE_W, BW.BALE_H, -BW.D - 0.06), b1 = P(BW.BALE_W, 0, -BW.D - 0.06); ctx.fillStyle = '#d4ad55'; ctx.fillRect(b0.x, b0.y, b1.x - b0.x, b1.y - b0.y);
    const cc = P(tx, BW.TY, -BW.D), rr = BW.R / BW.D * v.f, cols = ['#f4f1ea', '#222', '#2f8fe0', '#e5483b', '#f6c90e'];
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(cc.x, cc.y, rr * (1 - k / 5), 0, 7); ctx.fillStyle = cols[k]; ctx.fill(); }
    for (const s of bw.mine) { const st = s.stick; if (!st) continue; const p = st.k === 'tgt' ? P(tx + st.dx, BW.TY + st.dy, -BW.D) : st.k === 'bale' ? P(st.x, st.y, -BW.D) : P(st.x, 0, st.z); ctx.fillStyle = pcolor(me.id); ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2; ctx.stroke(); }
    if (bw.fly) { const f = bw.fly, t = Math.min(1, (now - f.t0) / f.dur) * f.tEnd, p = f.at(t); if (p.z < -1.2) { const s = P(p.x, p.y, p.z); ctx.fillStyle = pcolor(me.id); ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(3, 0.1 / -p.z * v.f), 0, 7); ctx.fill(); } }
    bwHud(G, el, now, v, false);
  }
  function bwCtx(c, W, H) { const dpr = Math.min(2, window.devicePixelRatio || 1), ctx = c.getContext('2d'); if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return ctx; }
  // ── 字、准星、力度、分数板（2D、3D 都用）──
  function bwHud(G, el, now, v, clear) {
    const c = bw.canvas, W = v.W, H = v.H, ctx = bwCtx(c, W, H); if (clear) ctx.clearRect(0, 0, W, H);
    const inG = G.ids.includes(me.id), i = Math.min(BW.N - 1, bw.fly ? bw.fly.i : bw.myN), wd = bw.wind[i] || 0;
    const T = (t, x, y, font, col, al = 'left', bl = 'top') => { ctx.font = font; ctx.textAlign = al; ctx.textBaseline = bl; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); };
    // 分数板（左上）：赢了几局（●）+ 这局的环数 + 射了几支
    const rk = G.ids.slice().sort((a, b) => bwWins(G, b) - bwWins(G, a) || bwTotal(G, b) - bwTotal(G, a)); let y = 10;
    for (const [n, id] of rk.entries()) {
      const me1 = id === me.id, s = bwShots(G, id), w = 150, pips = '●'.repeat(bwWins(G, id)) + '○'.repeat(Math.max(0, BW.WINS - bwWins(G, id)));
      ctx.fillStyle = me1 ? 'rgba(246,195,68,.88)' : 'rgba(0,0,0,.45)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(8 + nzAt(0), y, w, 22, 11); else ctx.rect(8 + nzAt(0), y, w, 22); ctx.fill();
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = '800 12px sans-serif'; ctx.fillStyle = me1 ? '#222' : '#fff'; ctx.fillText(me1 ? '你' : pname(id).slice(0, 4), 16 + nzAt(0), y + 11);
      ctx.font = '900 11px sans-serif'; ctx.fillStyle = me1 ? '#b3261e' : '#ffd84a'; ctx.fillText(pips, 62 + nzAt(0), y + 11);
      ctx.textAlign = 'right'; ctx.font = '800 12px sans-serif'; ctx.fillStyle = me1 ? '#222' : '#fff'; ctx.fillText(`${bwTotal(G, id)}`, 8 + nzAt(0) + w - 34, y + 11);
      ctx.font = '700 10px sans-serif'; ctx.fillText(`${s.length}/${BW.N}`, 8 + nzAt(0) + w - 8, y + 11); y += 25; if (n >= 7) break;
    }
    if (inG && G.ph === 'play') {
      // 右上：第几支、风、时间
      T(`第 ${G.round} 局 · 🏹 ${Math.min(BW.N, bw.myN + (bw.fly ? 0 : 1))}/${BW.N}`, W - 10 - nzAt(1), 10, '900 17px sans-serif', '#fff', 'right');
      T(`💨 ${wd === 0 ? '没风' : (wd > 0 ? '→ ' : '← ') + Math.abs(wd).toFixed(1)}`, W - 10 - nzAt(1), 34, '800 14px sans-serif', Math.abs(wd) > 1.6 ? '#ffd84a' : '#fff', 'right');
      if (el >= 0) { const left = Math.max(0, Math.ceil(BW.LIMIT - el)); T(`⏱ ${left}s`, W - 10 - nzAt(1), 54, '700 13px sans-serif', left <= 10 ? '#ff7b6b' : '#fff', 'right'); }
      if (G.round >= 3 && bw.myN < BW.N) T('🎯 靶会动！', W - 10 - nzAt(1), 72, '800 13px sans-serif', '#ffd84a', 'right');
      // 准星（拉越满越小、会晃）
      if (!bw.fly && bw.myN < BW.N && el >= 0) {
        const pw = bw.draw ? bwPower(bw.draw.pull) : 0, sw = bwSwayAt(now, pw), p = v.P(bw.aim.x + sw.x, bw.aim.y + sw.y, -BW.D), r = 26 - pw * 12, col = bw.draw ? (pw >= 1 ? '#ff4d4d' : '#ffd84a') : 'rgba(255,255,255,.9)';
        ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.moveTo(p.x - r - 8, p.y); ctx.lineTo(p.x - r + 6, p.y); ctx.moveTo(p.x + r - 6, p.y); ctx.lineTo(p.x + r + 8, p.y); ctx.moveTo(p.x, p.y - r - 8); ctx.lineTo(p.x, p.y - r + 6); ctx.moveTo(p.x, p.y + r - 6); ctx.lineTo(p.x, p.y + r + 8); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, 7); ctx.fill();
      }
      // 下面：弓 + 力度条
      const pw = bw.draw ? bwPower(bw.draw.pull) : 0, bx = W / 2, by = H - 34, bwid = Math.min(240, W - 140);
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx - bwid / 2, by, bwid, 14, 7); else ctx.rect(bx - bwid / 2, by, bwid, 14); ctx.fill();
      const pg = ctx.createLinearGradient(bx - bwid / 2, 0, bx + bwid / 2, 0); pg.addColorStop(0, '#5ec8f2'); pg.addColorStop(0.7, '#ffd84a'); pg.addColorStop(1, '#ff4d4d');
      ctx.fillStyle = pg; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx - bwid / 2, by, bwid * pw, 14, 7); else ctx.rect(bx - bwid / 2, by, bwid * pw, 14); ctx.fill();
      const hs = { ok: bw.hand.pinch ? '🤏 捏住了：往后拉，放开就射' : '✋ 认到手：移动瞄准，捏住拉弓', look: '✋ 把手举到镜头前', load: '⏳ 在载入认手（第一次比较久）…', cam: '📷 等镜头…', nocam: '👆 没镜头：按住要射的地方，往下拖，放手', nohand: '👆 认不了手：按住要射的地方，往下拖，放手', off: '👆 按住要射的地方，往下拖，放手' }[bw.hand.st] || '';
      if (!bw.draw && bw.myN < BW.N) T(hs, bx, by - 26, '700 12px sans-serif', '#fff', 'center', 'bottom');
      T(pw >= 1 ? '拉满了！放开！' : bw.draw ? '往后拉…' : '力度', bx, by - 4, '900 14px sans-serif', pw >= 1 ? '#ff6b6b' : '#fff', 'center', 'bottom');
      // 弓（侧面看，弦往后拉）
      const ox = bx + bwid / 2 + 26, oy = by + 6, bh = 30, pull = pw * 16;
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ox, oy - bh); ctx.quadraticCurveTo(ox + 18, oy, ox, oy + bh); ctx.stroke();
      ctx.strokeStyle = '#eee'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ox, oy - bh); ctx.lineTo(ox - pull, oy); ctx.lineTo(ox, oy + bh); ctx.stroke();
      if (!bw.fly && bw.myN < BW.N) { ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ox - pull, oy); ctx.lineTo(ox + 26, oy); ctx.stroke(); }
      // 镜头小画面（左下）+ 认手状态
      if (bw.video && bw.video.readyState >= 2 && bw.video.videoWidth) {
        const vw = 84, vh = 63, vx = 8, vy = H - vh - 92;
        ctx.save(); ctx.translate(vx + vw, vy); ctx.scale(-1, 1); ctx.drawImage(bw.video, 0, 0, vw, vh); ctx.restore();
        ctx.strokeStyle = bw.hand.st === 'ok' ? (bw.hand.pinch ? '#ff4d4d' : '#2ecc71') : '#f6c344'; ctx.lineWidth = 3; ctx.strokeRect(vx, vy, vw, vh);
        if (bw.hand.st === 'ok' && bw.hand.x != null) { ctx.fillStyle = bw.hand.pinch ? '#ff4d4d' : '#2ecc71'; ctx.beginPath(); ctx.arc(vx + bw.hand.x * vw, vy + bw.hand.y * vh, 5, 0, 7); ctx.fill(); }
      }
      if (bw.myN >= BW.N && !bw.fly) T('射完了！等其他人 🏹', W / 2, H * 0.3, '900 20px sans-serif', '#fff', 'center', 'middle');
      else if (el > BW.LIMIT) T('⏱ 时间到', W / 2, H * 0.3, '900 22px sans-serif', '#ff7b6b', 'center', 'middle');
    }
    if (bw.fly) { // 箭飞过的白线
      const f = bw.fly, t = Math.min(1, (now - f.t0) / f.dur) * f.tEnd; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.beginPath(); let st = 0;
      for (let k = 0; k <= 12; k++) { const p = f.at(Math.max(0, t - 0.14 + 0.14 * k / 12)); if (p.z > -1.5) continue; const q = v.P(p.x, p.y, p.z); if (!st++) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); }
      ctx.stroke();
    }
    // 中了几环（大字，1.2 秒）
    const m = bw.msg; if (m && now - m.at < 1300) { const q = (now - m.at) / 1300, s = m.big ? 1 + 0.4 * Math.max(0, 1 - q * 4) : 1; ctx.globalAlpha = Math.min(1, (1 - q) * 3); T(m.t, W / 2, H * 0.24 - q * 20, `900 ${Math.round((m.big ? 30 : 22) * s)}px sans-serif`, m.c, 'center', 'middle'); ctx.globalAlpha = 1; }
    if (G.ph === 'play' && el < 0) {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, H / 2 - 110, W, 190);
      T(G.round === BW.ROUNDS ? `第 ${G.round} 局 · 决胜局` : `第 ${G.round} 局`, W / 2, H / 2 - 72, '900 28px sans-serif', '#fff', 'center', 'middle');
      T(Math.ceil(-el), W / 2, H / 2, '900 80px sans-serif', '#ffe08a', 'center', 'middle');
      T(`每人 ${BW.N} 支 · 先赢 ${BW.WINS} 局${G.round === 2 ? ' · 风变大了' : G.round === 3 ? ' · 靶会动' : ''}`, W / 2, H / 2 + 58, '800 14px sans-serif', '#fff', 'center', 'middle');
    }
  }
  // ── 局间结算 / 大结算（HTML 卡片）──
  const bwPips = (g, id) => `<span class="bw-pips">${Array.from({ length: BW.WINS }, (_, k) => `<i class="${k < bwWins(g, id) ? 'on' : ''}"></i>`).join('')}</span>`;
  const bwNm = (id, you) => (id === you ? '你' : esc(pname(id)));
  function bwVs(g, you) { // 两个人：大大的 1 : 0
    if (g.ids.length !== 2) return '';
    const [a, b] = g.ids.includes(you) ? [you, g.ids.find(id => id !== you)] : g.ids;
    return `<div class="bw-vs"><div>${avatar(a, 'lg')}<b>${bwNm(a, you)}</b></div><em>${bwWins(g, a)}<small>:</small>${bwWins(g, b)}</em><div>${avatar(b, 'lg')}<b>${bwNm(b, you)}</b></div></div>`;
  }
  function bwRoundCard(g, you) {
    const h = g.hist[g.hist.length - 1], win = h.win, rd = g.hist.length, el = Math.round(fx.t('bwrd:' + g.seed + ':' + rd));
    const rows = g.ids.slice().sort((a, b) => bwWins(g, b) - bwWins(g, a) || bwSum(h.sc[b] || []) - bwSum(h.sc[a] || [])).map((id, n) => {
      const a = h.sc[id] || [], w = win.includes(id);
      return `<div class="bw-row ${w ? 'win' : ''} ${id === you ? 'me' : ''}" style="--i:${n}">${avatar(id, 'sm')}<span class="nm">${bwNm(id, you)}</span><span class="bw-arrs">${a.map(p => `<i class="p${p >= 9 ? 'g' : p >= 7 ? 'r' : p >= 5 ? 'b' : p ? 'k' : 'z'}">${p || '✕'}</i>`).join('')}</span><b>${bwSum(a)}</b>${bwPips(g, id)}</div>`;
    }).join('');
    const title = win.length > 1 ? '🤝 平手！都算赢这局' : `${avatar(win[0], 'sm')} ${bwNm(win[0], you)} 拿下这局${win[0] === you ? '！' : ''}`;
    return `<div class="bw-card bw-rd"><div class="bw-k">第 ${rd} 局结束</div><div class="bw-title">${title}</div>${bwVs(g, you)}<div class="bw-rows">${rows}</div>
      <div class="bw-next"><span>第 ${rd + 1} 局${rd + 1 === BW.ROUNDS ? '（决胜局）' : ''}马上开始</span><div class="bw-bar2"><i style="animation-duration:${BW.GAP}s;animation-delay:-${el}ms"></i></div>${role === 'host' ? '<button class="btn gold" id="bwNext">下一局 ▶</button>' : ''}</div></div>`;
  }
  function bwFinal(g, you) {
    const rank = g.rank, champ = rank[0], wn = bwWins(g, champ), ln = Math.max(0, ...g.ids.filter(id => id !== champ).map(id => bwWins(g, id))), nr = g.hist.length;
    const head = `<tr><th></th><th class="l">玩家</th>${g.hist.map((_, k) => `<th>第${k + 1}局</th>`).join('')}<th>总环</th><th>🎯10</th></tr>`;
    const rows = rank.map((id, n) => { const all = bwAll(g, id); return `<tr class="${id === you ? 'me' : ''}" style="--i:${n}"><td class="md">${['🥇', '🥈', '🥉'][n] || n + 1}</td><td class="l">${avatar(id, 'sm')}<span>${bwNm(id, you)}</span></td>${g.hist.map(h => `<td class="${h.win.includes(id) ? 'w' : ''}">${bwSum(h.sc[id] || [])}</td>`).join('')}<td class="t">${bwSum(all)}</td><td>${bwTens(all)}</td></tr>`; }).join('');
    return `<div class="bw-card bw-fin"><div class="bw-rays"></div><div class="bw-trophy">🏆</div><div class="bw-champ">${avatar(champ, 'lg')}<b>${champ === you ? '你赢了！' : esc(pname(champ))}</b></div>
      <div class="bw-sub">${champ === you ? '' : '冠军 · '}三局两胜 ${wn} : ${ln}${nr < BW.ROUNDS ? '（两局就搞定）' : ''}</div>
      <table class="bw-tbl">${head}${rows}</table><div class="bw-note">金色 = 拿下那一局 · 🎯10 = 正中红心几支</div>
      <div class="bw-btns">${role === 'host' ? '<button class="btn gold big" id="bwAgain">再来一局</button><button class="btn" id="bwLobby">回大厅</button>' : '<div class="wait">等房主开下一局</div>'}</div></div>`;
  }
  GAMES.bow = {
    icon: '🏹', name: '手势射箭', sub: '三局两胜！捏住拉弓，手一放就射',
    how: '三局两胜：每局每人射 4 支箭，这局环数最高的拿下这局，先赢 2 局的赢。开前置镜头，手举到镜头前：手移动 = 瞄准；拇指和食指捏住 = 拉住弓弦，手往后拉（离镜头远一点或往下拉）力度条就满，手指一放开就射出去。拉越满飞越直，没拉满会掉下去。看右上角的风，会把箭吹歪；第 2 局风比较大，第 3 局靶会左右动。没镜头就用手指：按住你要射的地方，往下拖，放手就射。',
    tags: ['对战', '小游戏', '派对'], color: '#27ae60', min: 1, max: 12, chips: false, full: true, fresh: 3,
    settings() { return '<p class="hint">三局两胜，每局每人 4 支箭。第一次要下载认手的模型（约 8MB），等几秒。手机立起来放远一点，让镜头看到你的手。一个人也可以玩（电脑陪你）。</p>'; },
    start(st, ids) {
      ids = ids.slice();
      if (ids.length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 1', chips: st.startChips || 100, bot: true }); }
      return { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', round: 1, sc: Object.fromEntries(ids.map(id => [id, []])), hist: [], wins: {}, rank: [] };
    },
    view: st => st.g, stop: bwStop,
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', mid = g.ph === 'round', camOn = !bw || bw.camOn;
      const card = done ? bwFinal(g, V.you) : mid ? bwRoundCard(g, V.you) : '';
      return {
        html: `<div class="cv" id="bwcv">${card}</div>${inG && g.ph === 'play' ? `<div class="bw-bar"><span>第 ${g.round} 局 · 三局两胜</span><button class="btn" id="bwCam">${camOn ? '📷 关镜头' : '📷 开镜头'}</button></div>` : ''}`,
        bind() {
          const s = bwSetup(V), cv = $('#bwcv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); }
          if (!s.r3 && !s.no3d && !s.ask3) { s.ask3 = 1; const k = s.key; cmLoad3().then(ok => { if (bw && bw.key === k) { if (ok) bw3Init(); else bw.no3d = 1; } }); }
          if (inG && !done && !s.camAsk) { s.camAsk = 1; bwCamOn(); }
          on('bwAgain', lobby.start); on('bwLobby', lobby.toLobby); on('bwNext', () => bwNext(g.round));
          const cam = $('#bwCam'); if (cam) cam.onclick = () => { s.camOn = !s.camOn; store.set('pg.cam', s.camOn); if (s.camOn) bwCamOn(); else bwCamOff(); render(true); };
          if (inG && !done) { s.canvas.style.pointerEvents = 'auto'; s.canvas.onpointerdown = bwPtrDown; }
          if (mid && fx.once('bwrd:' + g.seed + ':' + g.hist.length + ':s')) { const w = g.hist[g.hist.length - 1].win; if (w.includes(V.you)) { sfx.win(); fx.confetti(30); } else if (inG) sfx.lose(); else sfx.pop(); }
          if (done && fx.once('bwdone:' + g.seed)) { fx.confetti(90); if (g.rank[0] === V.you) { sfx.big(); fx.vib(120); setTimeout(() => fx.confetti(60), 900); } else sfx.win(); }
        },
      };
    },
  };
