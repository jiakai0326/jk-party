  // ═════════ 🏓 手挥大乒乓（2026-12-15 加）═════════
  // 两队（下 / 上），每人一块板。开前置镜头，手在空中左右挥，板就跟着（MediaPipe 认手，从 jsDelivr 载入）；
  // 认不到手 / 没镜头就用手指在球台上拖。球越打越快，漏球对面得分，先 7 分赢。
  // 房主算球（每 50ms 广播 pb），每个人自己算自己的板（pp）；电脑由房主动。得分存在 st.g。
  const PQ = { W: 600, H: 900, BR: 22, PH: 18, SP0: 430, SPMAX: 1150, WIN: 7, GAP: 34 };
  let pq = null;
  const pqTeamIds = (g, t) => g.ids.filter(id => g.team[id] === t);
  const pqPW = n => Math.max(96, 176 - (n - 1) * 30); // 一队人越多板越短
  function pqPad(g, id) { // 板的位置（球台坐标）：下队 y 在底线往上排，上队反过来
    const t = g.team[id], mates = pqTeamIds(g, t), i = mates.indexOf(id), pw = pqPW(mates.length);
    const y = t === 0 ? PQ.H - 46 - i * PQ.GAP : 46 + i * PQ.GAP;
    return { x: pq.px[id] != null ? pq.px[id] : PQ.W / 2, y, pw, t };
  }
  function pqStop() {
    if (!pq) return; cancelAnimationFrame(pq.raf);
    window.removeEventListener('keydown', pq.kd); window.removeEventListener('keyup', pq.ku);
    if (pq.stream) pq.stream.getTracks().forEach(t => t.stop());
    if (pq.hl) { try { pq.hl.close(); } catch {} }
    pq = null;
  }
  function pqSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (pq && pq.key === key) return pq; pqStop();
    pq = { key, canvas: document.createElement('canvas'), px: {}, ball: { x: PQ.W / 2, y: PQ.H / 2, vx: 0, vy: 0, wait: 1 }, last: performance.now(), sendT: 0, sentX: null, ballT: 0,
      keys: {}, drag: 0, hand: { st: 'off', x: null, seen: 0 }, video: null, stream: null, hl: null, detT: 0, camOn: store.get('pg.cam', true) !== false, bots: {}, hits: {}, pointK: g.k || 0, serveAt: 0 };
    g.ids.forEach(id => { pq.px[id] = PQ.W / 2; });
    pq.kd = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { pq.keys[e.key] = 1; e.preventDefault(); } };
    pq.ku = e => { delete pq.keys[e.key]; };
    window.addEventListener('keydown', pq.kd); window.addEventListener('keyup', pq.ku);
    const loop = () => { if (!pq || pq.key !== key) return; pqFrame(); pq.raf = requestAnimationFrame(loop); }; pq.raf = requestAnimationFrame(loop);
    return pq;
  }
  // ── 镜头 + 认手 ──
  let pqVision = null;
  function pqLoadVision() { // MediaPipe tasks-vision（约 8MB 模型，第一次比较久）
    if (!pqVision) pqVision = (async () => {
      const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      const mod = await import(base + '/vision_bundle.mjs');
      const fs = await mod.FilesetResolver.forVisionTasks(base + '/wasm');
      const mk = delegate => mod.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate }, runningMode: 'VIDEO', numHands: 1 });
      try { return await mk('GPU'); } catch { return await mk('CPU'); }
    })().catch(e => { pqVision = null; throw e; });
    return pqVision;
  }
  async function pqCamOn() {
    if (!pq || pq.stream || !pq.camOn) return; const k = pq.key;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { pq.hand.st = 'nocam'; return; }
    pq.hand.st = 'cam';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
      if (!pq || pq.key !== k || !pq.camOn) { s.getTracks().forEach(t => t.stop()); return; }
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); v.srcObject = s; v.play().catch(() => {});
      pq.stream = s; pq.video = v; pq.hand.st = 'load';
    } catch { if (pq && pq.key === k) pq.hand.st = 'nocam'; return; }
    try { const hl = await pqLoadVision(); if (!pq || pq.key !== k) return; pq.hl = hl; pq.hand.st = 'look'; }
    catch { if (pq && pq.key === k) pq.hand.st = 'nohand'; }
  }
  function pqCamOff() { if (!pq) return; if (pq.stream) pq.stream.getTracks().forEach(t => t.stop()); pq.stream = null; pq.video = null; pq.hand.st = 'off'; }
  function pqDetect(now) { // 每 45ms 认一次手：手掌中间（第 9 点）的左右位置
    const v = pq.video; if (!pq.hl || !v || v.readyState < 2 || now - pq.detT < 45) return; pq.detT = now;
    let r; try { r = pq.hl.detectForVideo(v, now); } catch { return; }
    const lm = r && r.landmarks && r.landmarks[0];
    if (lm && lm[9]) { const nx = Math.max(0, Math.min(1, ((1 - lm[9].x) - 0.18) / 0.64)); pq.hand.x = pq.hand.x == null ? nx : pq.hand.x * 0.45 + nx * 0.55; pq.hand.seen = now; pq.hand.y = lm[9].y; pq.hand.rx = 1 - lm[9].x; pq.hand.st = 'ok'; }
    else if (now - pq.hand.seen > 600) pq.hand.st = 'look';
  }
  // ── 每一格 ──
  function pqFrame() {
    const G = S && S.phase === 'play' && S.game === 'pong' && S.g; if (!G || !pq) return;
    const now = performance.now(), dt = Math.min(0.05, (now - pq.last) / 1000); pq.last = now;
    const el = fx.t('pong:' + G.seed) / 1000 - 3.2, run = el >= 0 && G.ph === 'play', mine = G.ids.includes(me.id);
    if (mine) {
      const flip = G.team[me.id] === 1, pw = pqPad(G, me.id).pw, lo = pw / 2, hi = PQ.W - pw / 2;
      let x = pq.px[me.id];
      pqDetect(now);
      const kx = (pq.keys.ArrowRight ? 1 : 0) - (pq.keys.ArrowLeft ? 1 : 0);
      if (kx) x += kx * 620 * dt * (flip ? -1 : 1);
      else if (now - pq.drag > 900 && pq.hand.st === 'ok' && pq.hand.x != null) { const want = lo + (flip ? 1 - pq.hand.x : pq.hand.x) * (hi - lo); x += (want - x) * Math.min(1, dt * 18); }
      x = Math.max(lo, Math.min(hi, x)); pq.px[me.id] = x;
      if ((pq.sentX == null || Math.abs(x - pq.sentX) > 1.5 || now - pq.sendT > 800) && now - pq.sendT > 40) { pq.sentX = x; pq.sendT = now; bcast({ t: 'pp', id: me.id, x: Math.round(x) }); }
    }
    if (role === 'host') { if (run) pqHost(G, dt, now); }
    else if (!pq.ball.wait) pqMove(pq.ball, dt); // 客人：在两次广播之间自己推球
    pqDraw(G, el);
  }
  function pqMove(b, dt) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < PQ.BR) { b.x = PQ.BR; b.vx = Math.abs(b.vx); } else if (b.x > PQ.W - PQ.BR) { b.x = PQ.W - PQ.BR; b.vx = -Math.abs(b.vx); } }
  function pqServe(G, toTeam) { const b = pq.ball, a = (Math.random() - 0.5) * 0.7; b.x = PQ.W / 2; b.y = PQ.H / 2; b.vx = Math.sin(a) * PQ.SP0; b.vy = (toTeam === 0 ? 1 : -1) * Math.cos(a) * PQ.SP0; b.wait = 0; }
  function pqHost(G, dt, now) {
    const b = pq.ball;
    for (const id of G.ids) if (isBot(id)) pqBot(G, id, dt, now);
    if (b.wait) { if (!pq.serveAt) pq.serveAt = now + 900; if (now >= pq.serveAt) { pq.serveAt = 0; pqServe(G, G.serve || 0); } }
    else {
      const py = b.y; pqMove(b, dt);
      for (const id of G.ids) { // 打到板
        const p = pqPad(G, id), dir = p.t === 0 ? 1 : -1; if (b.vy * dir <= 0) continue;
        const face = p.y - dir * PQ.PH / 2, crossed = (py - face) * dir <= PQ.BR && (b.y - face) * dir >= -PQ.BR;
        if (!crossed || Math.abs(b.x - p.x) > p.pw / 2 + PQ.BR * 0.8) continue;
        const sp = Math.min(PQ.SPMAX, Math.hypot(b.vx, b.vy) * 1.06), off = Math.max(-1, Math.min(1, (b.x - p.x) / (p.pw / 2))), an = off * 0.95;
        b.vx = Math.sin(an) * sp; b.vy = -dir * Math.cos(an) * sp; b.y = face - dir * PQ.BR; pq.hits[id] = (pq.hits[id] || 0) + 1; pq.hitFx = { id, at: now };
        bcast({ t: 'ph', id }); break;
      }
      const lost = b.y > PQ.H + PQ.BR ? 0 : b.y < -PQ.BR ? 1 : -1; // 哪一队漏球
      if (lost >= 0) {
        b.wait = 1; b.x = PQ.W / 2; b.y = PQ.H / 2; b.vx = b.vy = 0; pq.serveAt = now + 1500;
        const seed = G.seed, hits = { ...pq.hits };
        save(st => {
          const g = st.g; if (!g || g.ph !== 'play' || g.seed !== seed) return false;
          const win = 1 - lost; g.score[win]++; g.k = (g.k || 0) + 1; g.pt = { k: g.k, team: win }; g.serve = lost; g.hits = hits;
          if (g.score[win] >= PQ.WIN) { g.ph = 'over'; g.win = win; g.rank = [...pqTeamIds(g, win), ...pqTeamIds(g, lost)]; award(st, g.rank); }
        });
      }
    }
    if (now - pq.ballT > 50) { pq.ballT = now; bcast({ t: 'pb', id: 'b', x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), w: b.wait ? 1 : 0 }); }
  }
  function pqBot(G, id, dt, now) { // 电脑：看球来的方向，过一下才反应，有一点偏
    const b = pq.ball, p = pqPad(G, id), bt = pq.bots[id] || (pq.bots[id] = { err: 0, t: 0 });
    if (now > bt.t) { bt.t = now + 500 + Math.random() * 400; bt.err = (Math.random() - 0.5) * p.pw * 0.9; }
    const coming = !b.wait && (p.t === 0 ? b.vy > 0 : b.vy < 0), want = coming ? b.x + bt.err : PQ.W / 2;
    const d = want - pq.px[id], mv = Math.sign(d) * Math.min(Math.abs(d), 360 * dt);
    pq.px[id] = Math.max(p.pw / 2, Math.min(PQ.W - p.pw / 2, pq.px[id] + mv));
    if (!bt.s || now - bt.s > 60) { bt.s = now; bcast({ t: 'pp', id, x: Math.round(pq.px[id]) }); }
  }
  // ── 画 ──
  function pqDraw(G, el) {
    const cv = pq.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const myT = G.team[me.id] != null ? G.team[me.id] : 0, flip = myT === 1;
    const sc = Math.min((W - 16) / PQ.W, (H - 16) / PQ.H), ox = (W - PQ.W * sc) / 2, oy = (H - PQ.H * sc) / 2;
    pq.view = { sc, ox, oy, flip };
    const X = x => ox + (flip ? PQ.W - x : x) * sc, Y = y => oy + (flip ? PQ.H - y : y) * sc;
    ctx.fillStyle = '#0b1a2a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#14507a'; ctx.fillRect(ox, oy, PQ.W * sc, PQ.H * sc);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.strokeRect(ox, oy, PQ.W * sc, PQ.H * sc);
    ctx.setLineDash([10, 10]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ox, oy + PQ.H * sc / 2); ctx.lineTo(ox + PQ.W * sc, oy + PQ.H * sc / 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(ox + PQ.W * sc / 2, oy); ctx.lineTo(ox + PQ.W * sc / 2, oy + PQ.H * sc); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.stroke();
    // 分数（自己队在下面）
    const sMine = G.score[myT], sThem = G.score[1 - myT];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${Math.round(70 * sc)}px sans-serif`; ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.fillText(sThem, W / 2, oy + PQ.H * sc * 0.3); ctx.fillText(sMine, W / 2, oy + PQ.H * sc * 0.7);
    // 板
    const now = performance.now();
    for (const id of G.ids) {
      const p = pqPad(G, id), me1 = id === me.id, w = p.pw * sc, h = PQ.PH * sc, x = X(p.x) - w / 2, y = Y(p.y) - h / 2, hit = pq.hitFx && pq.hitFx.id === id && now - pq.hitFx.at < 150;
      ctx.fillStyle = hit ? '#fff' : pcolor(id); ctx.globalAlpha = me1 ? 1 : 0.85;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h); ctx.fill();
      if (me1) { ctx.strokeStyle = '#f6c344'; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.font = `800 ${Math.max(11, Math.round(15 * sc))}px sans-serif`; ctx.fillStyle = '#fff';
      const below = (p.t === myT) ? 1 : -1; ctx.fillText((pchar(id) || '') + ' ' + (me1 ? '你' : pname(id)), X(p.x), Y(p.y) + below * (h / 2 + 12 * Math.max(sc, 0.7)));
    }
    // 球
    const b = pq.ball, bx = X(b.x), by = Y(b.y), r = PQ.BR * sc;
    if (!b.wait) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(bx + 4, by + 6, r, 0, 7); ctx.fill(); }
    const gr = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.35, r * 0.2, bx, by, r); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#ff9f43');
    ctx.fillStyle = gr; ctx.globalAlpha = b.wait ? 0.55 + 0.45 * Math.abs(Math.sin(now / 200)) : 1; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    // 自己的镜头小画面 + 认手状态
    if (pq.video && pq.video.readyState >= 2 && pq.video.videoWidth) {
      const vw = 96, vh = 72, vx = 10, vy = 10, v = pq.video;
      ctx.save(); ctx.translate(vx + vw, vy); ctx.scale(-1, 1); ctx.drawImage(v, 0, 0, vw, vh); ctx.restore();
      ctx.strokeStyle = pq.hand.st === 'ok' ? '#2ecc71' : '#f6c344'; ctx.lineWidth = 3; ctx.strokeRect(vx, vy, vw, vh);
      if (pq.hand.st === 'ok' && pq.hand.rx != null) { ctx.fillStyle = '#2ecc71'; ctx.beginPath(); ctx.arc(vx + pq.hand.rx * vw, vy + pq.hand.y * vh, 6, 0, 7); ctx.fill(); }
    }
    const hs = { ok: '✋ 认到手了：左右挥', look: '✋ 把手举到镜头前面', load: '⏳ 在载入认手（第一次比较久）…', cam: '📷 等镜头…', nocam: '👆 没有镜头：手指拖球台', nohand: '👆 这部手机认不了手：手指拖球台', off: '👆 手指拖球台（📷 开镜头可以用手挥）' }[pq.hand.st] || '';
    if (G.ids.includes(me.id) && G.ph === 'play') { ctx.font = '800 13px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 4; ctx.fillText(hs, W - 10, 12); ctx.shadowBlur = 0; }
    if (el < 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 80px sans-serif'; ctx.fillStyle = '#f6e2a8'; ctx.fillText(Math.ceil(-el), W / 2, H / 2); }
  }
  GAMES.pong = {
    icon: '🏓', name: '手挥大乒乓', sub: '开镜头，在空中挥手打大球',
    how: '分两队，下面是你们、上面是对手。开前置镜头，把手举到镜头前左右挥，你的板就跟着动；认不到手就用手指在球台上拖。球越打越快，漏掉了对面得 1 分，先 7 分赢。打到板的边边，球会斜飞出去。',
    tags: ['对战', '派对'], color: '#ff9f43', min: 1, max: 8, chips: false, full: true, fresh: 3,
    settings() { return '<p class="hint">第一次要下载认手的模型（约 8MB），等几秒。手机放远一点，让镜头看到你的手。一个人也可以玩（电脑陪你）。</p>'; },
    start(st, ids) {
      ids = shuffle(ids.slice()); let k = 0;
      while (ids.length < 2 || ids.length % 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      const team = {}; ids.forEach((id, i) => { team[id] = i % 2; });
      return { ids, team, score: [0, 0], seed: Math.floor(Math.random() * 1e9), ph: 'play', serve: Math.random() < 0.5 ? 0 : 1, k: 0, pt: null, rank: [], win: null, hits: {} };
    },
    view: st => st.g, stop: pqStop,
    onMsg(m) {
      if (!pq) return;
      if (m.t === 'pp') { if (m.id !== me.id && !(role === 'host' && isBot(m.id))) pq.px[m.id] = +m.x || PQ.W / 2; }
      else if (m.t === 'pb' && role !== 'host') { const b = pq.ball; b.wait = m.w ? 1 : 0; if (b.wait || Math.hypot(b.x - m.x, b.y - m.y) > 60) { b.x = m.x; b.y = m.y; } else { b.x += (m.x - b.x) * 0.5; b.y += (m.y - b.y) * 0.5; } b.vx = m.vx; b.vy = m.vy; }
      else if (m.t === 'ph') { pq.hitFx = { id: m.id, at: performance.now() }; sfx.tap(); }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', camOn = !pq || pq.camOn;
      const myT = g.team[V.you] != null ? g.team[V.you] : 0;
      const end = done ? `<div class="endcard"><h3>${g.win === myT && inG ? '🏆 你们赢了' : '🏓 ' + esc(pname(g.rank[0])) + ' 那队赢了'}</h3><div class="sub">${g.score[g.win]} : ${g.score[1 - g.win]}</div>${g.rank.map(id => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${g.team[id] === g.win ? '🏆' : ''}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><span class="cm-kn">🏓 ${(g.hits || {})[id] || 0}</span></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="pqAgain">再来一局</button><button class="btn" id="pqLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      return {
        html: `<div class="cv" id="pqcv">${end}</div>${inG && !done ? `<div class="pq-bar"><span>${esc(g.team[V.you] === 0 ? '🔵' : '🔴')} 你们 <b>${g.score[myT]}</b> : <b>${g.score[1 - myT]}</b> 对手</span><button class="btn" id="pqCam">${camOn ? '📷 关镜头' : '📷 开镜头'}</button></div>` : ''}`,
        bind() {
          const s = pqSetup(V), cv = $('#pqcv'); if (cv) cv.insertBefore(s.canvas, cv.firstChild);
          if (inG && !done && !s.camAsk) { s.camAsk = 1; pqCamOn(); }
          on('pqAgain', lobby.start); on('pqLobby', lobby.toLobby);
          const cam = $('#pqCam'); if (cam) cam.onclick = () => { s.camOn = !s.camOn; store.set('pg.cam', s.camOn); if (s.camOn) pqCamOn(); else pqCamOff(); render(true); };
          if (inG && !done) { // 手指拖：板跟着手指（在球台任何地方）
            const c = s.canvas; c.style.pointerEvents = 'auto';
            const mv = e => { if (!pq || !pq.view) return; const r = c.getBoundingClientRect(), v = pq.view, x = (e.clientX - r.left - v.ox) / v.sc, cx = v.flip ? PQ.W - x : x, pw = pqPad(g, me.id).pw; pq.px[me.id] = Math.max(pw / 2, Math.min(PQ.W - pw / 2, cx)); pq.drag = performance.now(); };
            c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} mv(e); }; c.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') mv(e); };
          }
          if (g.pt && fx.once('pqp:' + g.seed + ':' + g.pt.k)) { const ours = g.pt.team === myT; ours ? sfx.win() : sfx.lose(); fx.toast(ours ? '🎉 你们得分！' : '😱 对手得分'); }
          if (done && fx.once('pqdone:' + g.seed)) (g.win === myT && inG) ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };
