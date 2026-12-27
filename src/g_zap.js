  // ═════════ 📱 真人枪战（zap，2026-12-22 加）═════════
  // 大家在同一个真的空间里。每部手机开后镜头全屏 + 准星，手机就是枪：对准朋友按开枪，准星下面真的有人就算打中。
  // 认人：MediaPipe 姿势模型（pose landmarker lite，后台线程跑，缩到 288px 认）→ 准星在头上 = 爆头，在身体（肩到大腿）= 打中身体。
  // 认是谁：开打前每个人用前镜头「登记」上衣颜色（Lab 中位数）。开枪时取准星下那个人胸口的颜色，跟登记的颜色比，最近又够明显才算；
  //   颜色太像 / 太远 = 「没认出是谁」，算没打中（不会默默算到别人头上）。
  // 网络：开枪的人判定 → 'zph' 马上送（不排队）→ 被打的人自己扣血；死了由被打的人 save（kills / deaths / feed）。
  //   'zpp' 血量、'zps' 开枪 / 命中次数（排队只留最新）；'zpf' 手动模式开枪（认人工具载不到时：被打的人 2 秒内自己按「我中枪了」→ 'zpm'）。
  // 一个人 = 🎯 练枪：60 秒，打画面里任何人拿分（不用网络对手）。离线模式不放（要镜头 + 要下载模型）。
  const ZP = { HP: 100, BODY: 34, HEAD: 100, MAG: 6, RELOAD: 2, FIRE_CD: 0.33, RESPAWN: 8, SAFE: 2, CD3: 3, LIVE_MS: 320, DET: 288,
    M_ABS: 24, M_GAP: 8, CLOSE: 22, LOWC: 12, MAN_T: 2000, PRACT: 60, CAP: 600, DUR: { t3: 180, t5: 300 }, KILLS: { k5: 5, k10: 10 } };
  const ZP_VB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', ZP_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
  const ZP_TC = ['#ff5d5d', '#4dabf7'], ZP_TN = ['🔴 红队', '🔵 蓝队'];
  const ZP_SAFE = '⚠️ 看路、不要跑太快、不要对着陌生人';
  let zp = null;
  POS_T.add('zpp'); POS_T.add('zps'); // 血量 / 命中次数：排队只留最新
  // ── 颜色：sRGB → Lab ──
  const zpLUT = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  function zpLab(r, g, b) {
    const R = zpLUT[r], G = zpLUT[g], B = zpLUT[b], f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  function zpHex(c) { // Lab → #rrggbb（只是给人看的色块）
    if (!c) return '#555'; const [L, a, b] = c, fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, iv = t => (t * t * t > 0.008856 ? t * t * t : (t - 16 / 116) / 7.787);
    const X = iv(fx) * 0.95047, Y = iv(fy), Z = iv(fz) * 1.08883, g = v => { v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0'); };
    return '#' + g(X * 3.2406 - Y * 1.5372 - Z * 0.4986) + g(-X * 0.9689 + Y * 1.8758 + Z * 0.0415) + g(X * 0.0557 - Y * 0.204 + Z * 1.057);
  }
  const zpDist = (p, q) => Math.hypot((p[0] - q[0]) * 0.5, p[1] - q[1], p[2] - q[2]); // 亮度看一半：灯光会改亮度，颜色比较稳
  const zpMed = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
  const zpMedLab = list => [0, 1, 2].map(i => Math.round(zpMed(list.map(c => c[i])) * 10) / 10);
  function zpSample(img, r) { // 一块长方形里取 ~300 点，每个通道取中位数（衣服的皱褶、阴影、小图案不会影响太多）
    if (!img || !r) return null; const W = img.width, H = img.height, x0 = Math.max(0, Math.floor(r.x0)), x1 = Math.min(W - 1, Math.ceil(r.x1)), y0 = Math.max(0, Math.floor(r.y0)), y1 = Math.min(H - 1, Math.ceil(r.y1));
    if (x1 - x0 < 3 || y1 - y0 < 3) return null;
    const st = Math.max(1, Math.round(Math.sqrt(((x1 - x0) * (y1 - y0)) / 300))), d = img.data, out = [];
    for (let y = y0; y <= y1; y += st) for (let x = x0; x <= x1; x += st) { const i = (y * W + x) * 4; out.push(zpLab(d[i], d[i + 1], d[i + 2])); }
    return out.length >= 20 ? zpMedLab(out) : null;
  }
  const zpChroma = c => Math.hypot(c[1], c[2]);
  // ── 认人（后台线程）──
  const ZP_WK = function () {
    let pl = null, lastT = 0;
    self.onmessage = async e => {
      const m = e.data;
      if (m.init) {
        try {
          postMessage({ prog: 'lib' });
          const code = await (await fetch(m.base + '/vision_bundle.cjs')).text(), module = { exports: {} };
          (new Function('exports', 'module', code))(module.exports, module);
          const V = module.exports, fs = await V.FilesetResolver.forVisionTasks(m.base + '/wasm');
          const r = await fetch(m.model); if (!r.ok) throw new Error('model ' + r.status);
          const tot = +r.headers.get('content-length') || 0, rd = r.body && r.body.getReader ? r.body.getReader() : null; let buf;
          if (rd) { const parts = []; let n = 0, lp = 0; for (;;) { const x = await rd.read(); if (x.done) break; parts.push(x.value); n += x.value.length; if (tot && n - lp > tot / 40) { lp = n; postMessage({ prog: 'model', p: n / tot }); } } buf = new Uint8Array(n); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; } }
          else buf = new Uint8Array(await r.arrayBuffer());
          postMessage({ prog: 'init' });
          pl = await V.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: buf, delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 4, minPoseDetectionConfidence: 0.45, minPosePresenceConfidence: 0.45, minTrackingConfidence: 0.45 });
          postMessage({ ready: 1 });
        } catch (err) { postMessage({ fail: String((err && err.message) || err) }); }
        return;
      }
      let ps = null; // 出错回 null，不是「没有人」
      try { const t = Math.max(lastT + 1, Math.round(m.t)); lastT = t; const r = pl.detectForVideo(m.img, t); ps = ((r && r.landmarks) || []).map(L => L.map(p => [p.x, p.y, p.visibility == null ? 1 : p.visibility])); } catch (_) {}
      postMessage({ id: m.id, ps });
    };
  };
  let zpVisP = null; const zpVi = { st: 'idle', p: 0, err: '' }; // 模型只载一次（下一局直接用）
  function zpLoadVis() {
    if (!zpVisP) { zpVi.st = 'load'; zpVi.p = 0; zpVi.err = ''; zpVisP = zpVisWorker().catch(() => zpVisMain()).then(v => { zpVi.st = 'ok'; return v; }, e => { zpVi.st = 'fail'; zpVi.err = String((e && e.message) || e); zpVisP = null; throw e; }); }
    return zpVisP;
  }
  const zpVisDrop = v => { zpVisP = null; try { v && v.off && v.off(); } catch {} }; // 认人工具自己停了（一直没有回答）：丢掉，下一次 zpLoadVis 重新载
  function zpVisWorker() {
    return new Promise((ok, no) => {
      if (typeof Worker === 'undefined' || window.__noVisionWorker) return no(new Error('no worker'));
      let w; try { w = new Worker(URL.createObjectURL(new Blob(['(' + ZP_WK.toString() + ')()'], { type: 'text/javascript' }))); } catch (e) { return no(e); }
      const vs = { mode: 'worker', n: 0, wait: {}, busy: 0, off() { w.terminate(); },
        detect(img) { return new Promise(res => { const id = ++vs.n; vs.wait[id] = res; vs.busy++; const cp = new ImageData(new Uint8ClampedArray(img.data), img.width, img.height); try { w.postMessage({ id, img: cp, t: performance.now() }, [cp.data.buffer]); } catch { delete vs.wait[id]; vs.busy--; res(null); return; } setTimeout(() => { if (vs.wait[id]) { delete vs.wait[id]; vs.busy--; res(null); } }, 2500); }); } };
      let to = 0; const arm = () => { clearTimeout(to); to = setTimeout(() => { try { w.terminate(); } catch {} no(new Error('timeout')); }, 60000); }; arm(); // 60 秒完全没有动静才放弃；网络慢但还在下载就继续等
      w.onmessage = e => { const m = e.data;
        if (m.prog) { arm(); zpVi.p = m.prog === 'model' ? Math.round(m.p * 100) : m.prog === 'init' ? 100 : 0; zpVi.ph = m.prog; }
        else if (m.ready) { clearTimeout(to); ok(vs); }
        else if (m.fail) { clearTimeout(to); try { w.terminate(); } catch {} no(new Error(m.fail)); }
        else if (vs.wait[m.id]) { const r = vs.wait[m.id]; delete vs.wait[m.id]; vs.busy--; r(m.ps); } };
      w.onerror = e => { clearTimeout(to); try { w.terminate(); } catch {} no(new Error((e && e.message) || 'worker error')); };
      w.postMessage({ init: 1, base: ZP_VB, model: ZP_MODEL });
    });
  }
  async function zpVisMain() { // 退路：主线程（会卡一点）
    const mod = await import(ZP_VB + '/vision_bundle.mjs'), fs = await mod.FilesetResolver.forVisionTasks(ZP_VB + '/wasm');
    const pl = await mod.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: ZP_MODEL, delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 4 });
    let lastT = 0; return { mode: 'main', busy: 0, detect(img) { try { const t = Math.max(lastT + 1, Math.round(performance.now())); lastT = t; const r = pl.detectForVideo(img, t); return Promise.resolve(((r && r.landmarks) || []).map(L => L.map(p => [p.x, p.y, p.visibility == null ? 1 : p.visibility]))); } catch { return Promise.resolve(null); } } };
  }
  // 姿势点 → 人：头（圆）、身体（肩到大腿的框 + 看得到膝盖就加腿）、胸口（取颜色的地方）。都用画面像素
  function zpPersons(ps, W, H) {
    const out = [];
    for (const L of ps || []) {
      if (!L || L.length < 29) continue;
      const P = i => ({ x: L[i][0] * W, y: L[i][1] * H, v: L[i][2] }), ls = P(11), rs = P(12);
      const face = [0, 2, 5, 7, 8].map(P).filter(p => p.v > 0.5), le = P(7), re = P(8);
      const shOk = ls.v > 0.35 && rs.v > 0.35, sw = shOk ? Math.hypot(ls.x - rs.x, ls.y - rs.y) : 0;
      let head = null;
      if (face.length >= 2) { const fx = face.reduce((s, p) => s + p.x, 0) / face.length, fy = face.reduce((s, p) => s + p.y, 0) / face.length, ear = le.v > 0.3 && re.v > 0.3 ? Math.hypot(le.x - re.x, le.y - re.y) : 0, r = 0.62 * Math.max(ear, 0.45 * sw, 8); head = { x: fx, y: fy - r * 0.15, r }; }
      if (!shOk || sw < 6) { if (head) out.push({ head, boxes: [], chest: null, sw: head.r * 2.4 }); continue; }
      const lh = P(23), rh = P(24), shY = (ls.y + rs.y) / 2, shX = (ls.x + rs.x) / 2, hipOk = lh.v > 0.35 && rh.v > 0.35;
      const hipY = hipOk ? (lh.y + rh.y) / 2 : shY + sw * 1.45, hx = hipOk ? [lh.x, rh.x] : [shX - sw * 0.4, shX + sw * 0.4], tl = Math.max(sw * 0.8, hipY - shY);
      const xs = [ls.x, rs.x, ...hx], boxes = [{ x0: Math.min(...xs) - sw * 0.1, y0: shY - sw * 0.12, x1: Math.max(...xs) + sw * 0.1, y1: shY + tl * 1.18 }];
      const lk = P(25), rk = P(26); if (lk.v > 0.4 && rk.v > 0.4) { const kx = [lk.x, rk.x, ...hx]; boxes.push({ x0: Math.min(...kx) - sw * 0.08, y0: shY + tl, x1: Math.max(...kx) + sw * 0.08, y1: Math.max(lk.y, rk.y) }); }
      const chest = { x0: Math.min(ls.x, rs.x) + sw * 0.2, x1: Math.max(ls.x, rs.x) - sw * 0.2, y0: shY + tl * 0.12, y1: shY + tl * 0.55 };
      out.push({ head, boxes, chest, sw });
    }
    return out;
  }
  // 测试用：直接给「人」（0–1 的位置 + 颜色），不经过模型
  const zpFakeP = (list, W, H) => (list || []).map(f => ({ head: f.head ? { x: f.head[0] * W, y: f.head[1] * H, r: f.head[2] * W } : null, boxes: f.box ? [{ x0: f.box[0] * W, y0: f.box[1] * H, x1: f.box[2] * W, y1: f.box[3] * H }] : [], chest: null, col: f.col || null, sw: f.box ? (f.box[2] - f.box[0]) * W : 50 }));
  function zpHitTest(pers, x, y) { // 准星在谁身上；几个人叠在一起算最近（最大）那个
    let best = null;
    for (const p of pers || []) {
      const part = p.head && Math.hypot(x - p.head.x, y - p.head.y) <= p.head.r ? 'head' : p.boxes.some(b => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) ? 'body' : null;
      if (part && (!best || p.sw > best.p.sw)) best = { p, part };
    }
    return best;
  }
  // 颜色 → 是谁：最近的要够近、第二近的要差够多，不然算没认出来
  function zpMatch(G, col, from) {
    const tm = G.team, c = G.ids.filter(id => id !== from && (G.col || {})[id]).map(id => ({ id, d: zpDist(col, G.col[id]) })).sort((a, b) => a.d - b.d);
    if (!c.length) return { why: 'none' };
    const a = c[0], b = c[1];
    if (a.d <= ZP.M_ABS && (!b || b.d - a.d >= ZP.M_GAP)) return { id: a.id, d: a.d };
    if (tm && a.d <= ZP.M_ABS && c.filter(o => o.d - a.d < ZP.M_GAP).every(o => tm[o.id] === tm[from])) return { id: a.id, d: a.d, mate: 1 }; // 分不清是哪个，但都是队友
    return { why: 'low', d: a.d };
  }
  const zpPairs = G => { const ids = G.ids.filter(id => (G.col || {})[id]), out = []; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const d = zpDist(G.col[ids[i]], G.col[ids[j]]); if (d < ZP.CLOSE) out.push([ids[i], ids[j], d]); } return out; };
  // ── 声音（跟大家同一条 sfx.bus）──
  let zpNB = null;
  function zpSnd(k) {
    const B0 = sfx.bus(); if (!B0) return; const c = B0.c, t = c.currentTime, out = c.createGain(); out.gain.value = 0.7; out.connect(B0.out);
    const nz = (d, f, v, at = 0, type = 'lowpass', to = 0) => { if (!zpNB) { zpNB = c.createBuffer(1, c.sampleRate, c.sampleRate); const ch = zpNB.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = zpNB; fl.type = type; fl.frequency.setValueAtTime(f, t + at); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + at + d); g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + d); s.connect(fl); fl.connect(g); g.connect(out); s.start(t + at, Math.random() * 0.4); s.stop(t + at + d + 0.02); };
    const tn = (f, d, v, at = 0, type = 'sine', to = 0) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); if (to) o.frequency.exponentialRampToValueAtTime(to, t + at + d); g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(v, t + at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + at + d); o.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + d + 0.02); };
    if (k === 'shot') { nz(0.05, 9000, 0.9, 0, 'highpass'); nz(0.32, 2400, 1.1, 0, 'lowpass', 180); tn(150, 0.22, 0.9, 0, 'sine', 38); nz(0.5, 700, 0.18, 0.06, 'bandpass', 200); }
    else if (k === 'hit') { tn(1900, 0.06, 0.35, 0, 'square'); tn(2600, 0.05, 0.2, 0.03, 'triangle'); }
    else if (k === 'head') { tn(2200, 0.09, 0.4, 0, 'square'); tn(3300, 0.25, 0.3, 0.05, 'triangle'); tn(4400, 0.3, 0.12, 0.1); }
    else if (k === 'kill') { [880, 1320, 1760].forEach((f, i) => tn(f, 0.16, 0.25, i * 0.07, 'triangle')); }
    else if (k === 'empty') tn(3200, 0.03, 0.2, 0, 'square');
    else if (k === 'reload') { nz(0.05, 3000, 0.5, 0, 'bandpass'); nz(0.06, 1800, 0.6, 0.25, 'bandpass'); tn(600, 0.05, 0.2, 0.26, 'square'); }
    else if (k === 'hurt') { tn(220, 0.35, 0.6, 0, 'sawtooth', 70); nz(0.25, 500, 0.5); }
    else if (k === 'die') { tn(330, 0.8, 0.5, 0, 'sawtooth', 40); nz(0.6, 300, 0.6); }
    else if (k === 'miss') nz(0.12, 5000, 0.15, 0, 'bandpass', 1500);
  }
  // ── 样式（只在这个文件，用 JS 放进去）──
  (() => { const s = document.createElement('style'); s.textContent = `
.zp-root{position:absolute;inset:0;overflow:hidden;background:#05070a;user-select:none;-webkit-user-select:none;touch-action:none;color:#fff;font-family:inherit}
.zp-view{position:absolute;inset:0;overflow:hidden}
.zp-vid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#05070a}
.zp-root.front .zp-vid{transform:scaleX(-1)}
.zp-root.dead .zp-vid{filter:grayscale(1) brightness(.55) blur(2px)}
.zp-xh{position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;pointer-events:none;--xc:#f4f1e8;transition:transform .08s}
.zp-xh i{position:absolute;background:var(--xc);box-shadow:0 0 0 1px rgba(0,0,0,.55);border-radius:2px}
.zp-xh i:nth-child(1){left:36px;top:0;width:4px;height:22px}.zp-xh i:nth-child(2){left:36px;bottom:0;width:4px;height:22px}
.zp-xh i:nth-child(3){top:36px;left:0;height:4px;width:22px}.zp-xh i:nth-child(4){top:36px;right:0;height:4px;width:22px}
.zp-xh b{position:absolute;left:34px;top:34px;width:8px;height:8px;border-radius:50%;background:var(--xc);box-shadow:0 0 0 2px rgba(0,0,0,.5)}
.zp-xh::before{content:'';position:absolute;inset:14px;border:2px solid var(--xc);border-radius:50%;opacity:.55}
.zp-xh.on{--xc:#ff4b3e}.zp-xh.hd{--xc:#ffd43b}
.zp-xh.kick{transform:scale(1.35)}
.zp-tag{position:absolute;left:50%;top:calc(50% + 44px);transform:translateX(-50%);padding:3px 10px;border-radius:999px;background:rgba(0,0,0,.6);font-size:13px;font-weight:800;white-space:nowrap;pointer-events:none}
.zp-tag:empty{display:none}
.zp-hm{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;pointer-events:none;animation:zpHm .38s ease-out both}
.zp-hm::before,.zp-hm::after{content:'';position:absolute;left:20px;top:-4px;width:4px;height:52px;background:#fff;border-radius:2px;box-shadow:0 0 6px rgba(0,0,0,.8)}
.zp-hm::before{transform:rotate(45deg)}.zp-hm::after{transform:rotate(-45deg)}
.zp-hm.h::before,.zp-hm.h::after{background:#ffd43b}.zp-hm.k::before,.zp-hm.k::after{background:#ff3b30;width:6px}
@keyframes zpHm{0%{transform:scale(1.6);opacity:0}25%{transform:scale(1);opacity:1}100%{transform:scale(1.1);opacity:0}}
.zp-dmg{position:absolute;left:50%;top:calc(50% - 30px);font:900 22px/1 sans-serif;color:#fff;text-shadow:0 2px 4px #000,0 0 2px #000;pointer-events:none;white-space:nowrap;animation:zpDmg .7s ease-out both}
.zp-dmg.h{color:#ffd43b;font-size:26px}
@keyframes zpDmg{0%{transform:translate(-10%,0) scale(.6);opacity:0}20%{transform:translate(10%,-10px) scale(1.15);opacity:1}100%{transform:translate(30%,-46px) scale(1);opacity:0}}
.zp-flash{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 50%,rgba(255,236,170,.55),rgba(255,170,60,.12) 30%,transparent 55%),radial-gradient(circle at 92% 100%,rgba(255,220,120,.85),rgba(255,140,40,.3) 18%,transparent 40%)}
.zp-red{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(255,0,0,.15) 30%,rgba(200,0,0,.75) 100%)}
.zp-hud{position:absolute;left:0;right:0;top:0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:8px calc(10px + env(safe-area-inset-right)) 0 calc(10px + env(safe-area-inset-left));pointer-events:none}
.zp-hp{width:132px;padding:5px 8px;border-radius:10px;background:rgba(18,30,65,.62);border:1px solid rgba(255,224,138,.35)}
.zp-hp span{display:block;font-size:12px;font-weight:900;margin-bottom:3px}
.zp-hp i{display:block;height:8px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden}
.zp-hp i b{display:block;height:100%;width:100%;background:linear-gradient(90deg,#3ddc84,#b5f56b);transition:width .2s}
.zp-hp.low i b{background:linear-gradient(90deg,#ff3b30,#ff8a5c)}
.zp-time{padding:5px 10px;border-radius:10px;background:rgba(18,30,65,.62);font:900 16px/1.1 sans-serif;text-align:center;min-width:64px;border:1px solid rgba(255,224,138,.35)}
.zp-time small{display:block;font-size:10px;font-weight:800;opacity:.75;white-space:nowrap}
.zp-kd{padding:5px 8px;border-radius:10px;background:rgba(18,30,65,.62);font-size:13px;font-weight:900;text-align:right;border:1px solid rgba(255,224,138,.35);white-space:nowrap}
.zp-feed{position:absolute;left:calc(10px + env(safe-area-inset-left));top:60px;display:flex;flex-direction:column;gap:3px;pointer-events:none;max-width:62%}
.zp-feed div{font-size:12px;font-weight:800;padding:3px 8px;border-radius:8px;background:rgba(0,0,0,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:rowin .25s both}
.zp-feed div.me{background:rgba(160,24,24,.7)}
.zp-msg{position:absolute;left:50%;top:calc(50% - 80px);transform:translateX(-50%);padding:5px 12px;border-radius:10px;background:rgba(0,0,0,.62);font-size:14px;font-weight:900;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .2s}
.zp-msg.on{opacity:1}
.zp-ammo{position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(120px + env(safe-area-inset-bottom));width:96px;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;pointer-events:none}
.zp-ammo i{width:10px;height:20px;border-radius:3px 3px 2px 2px;background:linear-gradient(#ffe7a3,#d9a441);box-shadow:0 1px 2px rgba(0,0,0,.6)}
.zp-ammo i.e{background:rgba(255,255,255,.18);box-shadow:none}
.zp-ammo em{flex:0 0 100%;height:4px;border-radius:2px;background:rgba(255,255,255,.2);overflow:hidden;font-style:normal}
.zp-ammo em b{display:block;height:100%;background:#ffd43b;width:0}
.zp-fire,.zp-rl,.zp-tap{position:absolute;border:0;color:#fff;font:inherit;touch-action:none;-webkit-tap-highlight-color:transparent}
.zp-fire{right:calc(14px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));width:96px;height:96px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#ff8a6b,#d62f1f 62%,#6e0f07);box-shadow:0 0 0 3px #ffcf3d,0 0 0 6px rgba(17,28,63,.7),0 8px 18px rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:34px;line-height:1}
.zp-fire small{font-size:12px;font-weight:900;margin-top:3px}
.zp-fire.on{transform:scale(.92);filter:brightness(1.3)}
.zp-rl{right:calc(122px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));width:60px;height:60px;border-radius:50%;background:rgba(18,22,30,.78);box-shadow:0 0 0 2px rgba(255,207,61,.7);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:22px;line-height:1}
.zp-rl small{font-size:10px;font-weight:900;margin-top:2px}
.zp-tap{left:calc(12px + env(safe-area-inset-left));bottom:calc(22px + env(safe-area-inset-bottom));padding:8px 10px;border-radius:12px;background:rgba(18,22,30,.72);box-shadow:0 0 0 1px rgba(255,207,61,.5);font-size:11px;font-weight:900;max-width:120px;text-align:left;line-height:1.25}
.zp-tap.on{box-shadow:0 0 0 2px #ffd43b;color:#ffd43b}
.zp-dead,.zp-err,.zp-c3,.zp-load{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px}
.zp-dead{background:radial-gradient(circle,rgba(70,0,0,.35),rgba(30,0,0,.8));gap:6px}
.zp-dead b{font-size:22px;font-weight:900;text-shadow:0 2px 6px #000}
.zp-dead .zp-cn{font:900 76px/1 sans-serif;color:#ffd6d6;text-shadow:0 4px 14px #000}
.zp-dead small{font-size:13px;opacity:.85}
.zp-root.dead .zp-dead{display:flex}
.zp-root.dead .zp-fire,.zp-root.dead .zp-rl,.zp-root.dead .zp-ammo,.zp-root.dead .zp-xh,.zp-root.dead .zp-tag,.zp-root.dead .zp-msg,.zp-root.dead .zp-man{display:none}
.zp-c3{pointer-events:none;font:900 96px/1 sans-serif;color:#ffe08a;text-shadow:0 4px 18px #000}
.zp-root.c3 .zp-c3{display:flex}
.zp-err{background:rgba(6,8,12,.94);z-index:6;gap:10px}
.zp-err b{font-size:19px}.zp-err p{margin:0;font-size:14px;opacity:.85;max-width:320px;line-height:1.45}
.zp-root.err .zp-err{display:flex}
.zp-man{position:absolute;left:50%;bottom:calc(160px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;z-index:4}
.zp-man button{border:0;border-radius:14px;padding:12px 18px;font:900 16px/1.2 inherit;color:#fff;background:linear-gradient(#ff5b4a,#b3190d);box-shadow:0 0 0 3px #ffd43b,0 6px 16px rgba(0,0,0,.6);animation:rowin .2s both}
.zp-vst{position:absolute;left:50%;top:8px;transform:translateX(-50%);padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.6);font-size:12px;font-weight:800;white-space:nowrap;pointer-events:none}
.zp-vst:empty,.zp-root.play .zp-vst{display:none}
.zp-guide{position:absolute;display:none;border:3px dashed rgba(255,224,138,.9);border-radius:14px;pointer-events:none;box-shadow:0 0 0 999px rgba(0,0,0,.25)}
.zp-guide span{position:absolute;left:0;right:0;top:-24px;text-align:center;font-size:12px;font-weight:900;text-shadow:0 1px 3px #000}
.zp-root.reg .zp-guide{display:block}
.zp-root:not(.play) .zp-hud,.zp-root:not(.play) .zp-fire,.zp-root:not(.play) .zp-rl,.zp-root:not(.play) .zp-ammo,.zp-root:not(.play) .zp-tap,.zp-root:not(.play) .zp-xh,.zp-root:not(.play) .zp-feed,.zp-root:not(.play) .zp-tag{display:none}
.zp-root.reg .zp-view{bottom:auto;height:44%}
.zp-reg{position:absolute;left:0;right:0;bottom:0;top:44%;z-index:5;overflow:auto;padding:12px 14px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(180deg,rgba(10,9,8,.96),rgba(10,9,8,.99));border-top:1px solid rgba(255,224,138,.35)}
.zp-reg h4{margin:0 0 4px;font-size:17px;font-weight:900;color:var(--gold2,#ffe08a)}
.zp-reg p{margin:4px 0;font-size:13px;line-height:1.45;color:#ddd}
.zp-reg .zp-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:14px}
.zp-reg .zp-row em{margin-left:auto;font-style:normal;font-size:12px;opacity:.85}
.zp-chip{display:inline-block;width:22px;height:22px;border-radius:6px;border:2px solid rgba(255,255,255,.7);flex:none;vertical-align:middle}
.zp-chip.big{width:40px;height:40px;border-radius:10px}
.zp-warn{margin:8px 0;padding:8px 10px;border-radius:10px;background:rgba(255,170,0,.14);border:1px solid rgba(255,170,0,.5);font-size:13px;line-height:1.4}
.zp-safe{margin-top:10px;font-size:12px;color:#ffd8a8;text-align:center}
.zp-btns{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
.zp-btns .btn{flex:1 1 140px}
.zp-team{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px;vertical-align:middle}
.zp-end table{width:100%;border-collapse:collapse;font-size:14px;margin:6px 0}
.zp-end td,.zp-end th{padding:6px 4px;text-align:center;border-bottom:1px solid rgba(255,255,255,.08)}
.zp-end th{font-size:11px;color:#bbb;font-weight:800}
.zp-end td.n{text-align:left}
.zp-end tr.me td{background:rgba(246,195,68,.12)}
.zp-mvp{text-align:center;font-size:14px;color:#ffd8a8;margin:2px 0 6px}
@media (orientation:landscape) and (max-height:560px){
.zp-root.reg .zp-view{height:auto;bottom:0;right:50%}
.zp-reg{top:0;left:50%;border-top:0;border-left:1px solid rgba(255,224,138,.35)}
.zp-fire{width:84px;height:84px;font-size:28px}
.zp-rl{right:calc(108px + env(safe-area-inset-right));width:54px;height:54px}
.zp-ammo{bottom:calc(106px + env(safe-area-inset-bottom));width:84px}
.zp-feed{top:52px}
.zp-man{bottom:calc(20px + env(safe-area-inset-bottom))}
.zp-root.reg .zp-vst{left:25%;max-width:48%;overflow:hidden;text-overflow:ellipsis}
}
`; document.head.appendChild(s); })();
  // ── 小工具 ──
  const zpG = () => (S && S.phase === 'play' && S.game === 'zap' && S.g) || null;
  const zpIn = G => G.ids.includes(me.id);
  const zpFoe = (G, a, b) => a !== b && !(G.team && G.team[a] != null && G.team[a] === G.team[b]);
  const zpEnd = G => G.mode === 'solo' ? { dur: ZP.PRACT } : ZP.KILLS[G.end] ? { kills: ZP.KILLS[G.end], dur: ZP.CAP } : { dur: ZP.DUR[G.end] || 180 };
  const zpEl = () => (zp && zp.goAt ? (performance.now() - zp.goAt) / 1000 : -9); // 开打后过了几秒（倒数中是负的）
  const zpAcc = s => (s && s.sh ? Math.round((100 * s.hi) / s.sh) : 0), zpAccT = s => (s && s.sh ? zpAcc(s) + '%' : '—');
  const zpQ = s => zp && zp.root && zp.root.querySelector(s);
  function zpNow(m) { bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 打中：不排队，马上送
  function zpMsg(t, c = '#fff', ms = 1300) { const e = zpQ('.zp-msg'); if (!e) return; e.textContent = t; e.style.color = c; e.classList.add('on'); clearTimeout(zp.msgT); zp.msgT = setTimeout(() => e.classList.remove('on'), ms); zp.lastMsg = t; }
  function zpStop() {
    if (!zp) return; cancelAnimationFrame(zp.raf); clearTimeout(zp.msgT); window.removeEventListener('keydown', zp.kd); document.removeEventListener('visibilitychange', zp.vc);
    zpCamOff(); zpWake(false); if (zp.root) zp.root.remove(); zp = null;
  }
  async function zpWake(on) { // 屏幕不要自己暗掉
    if (!zp) return;
    try { if (on) { if (!zp.wake && navigator.wakeLock && !document.hidden) { const w = await navigator.wakeLock.request('screen'); if (zp) zp.wake = w; else w.release(); } } else if (zp.wake) { const w = zp.wake; zp.wake = null; w.release(); } } catch {}
  }
  // ── 镜头 ──
  async function zpCam(facing, force) {
    if (!zp || (zp.stream && zp.facing === facing) || zp.camBusy || (zp.camErr && !force)) return; const k = zp.key; zp.camBusy = 1; zpCamOff(); zp.facing = facing;
    const done = () => { if (zp && zp.key === k) zp.camBusy = 0; };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { zp.camErr = window.isSecureContext === false ? 'insecure' : 'none'; zpErrUI(); return done(); }
    try {
      let s; try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); }
      catch (e) { if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) throw e; s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); }
      if (!zp || zp.key !== k || zp.facing !== facing) { s.getTracks().forEach(t => t.stop()); return done(); }
      zp.stream = s; zp.camErr = ''; const v = zp.video; v.srcObject = s; v.play().catch(() => {}); zp.root.classList.toggle('front', facing === 'user');
    } catch (e) { if (zp && zp.key === k) { zp.camErr = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : e && (e.name === 'NotFoundError' || e.name === 'OverconstrainedError') ? 'none' : 'other'; } }
    zpErrUI(); done();
  }
  function zpCamOff() { if (!zp) return; if (zp.stream) zp.stream.getTracks().forEach(t => t.stop()); zp.stream = null; if (zp.video) zp.video.srcObject = null; }
  function zpErrUI() {
    if (!zp || !zp.root) return; const e = zpQ('.zp-err'), on = !!zp.camErr; zp.root.classList.toggle('err', on); if (!on || !e) return;
    const T = { denied: ['📷 镜头被拒绝了', '这个游戏要用镜头。点网址旁边的 🔒 / 设定 → 允许「相机」，再按下面「再试一次」。在 WhatsApp / FB 里面打开的话，换 Chrome 或 Safari 打开。'], none: ['📷 找不到镜头', '这台机好像没有镜头，或者镜头被别的 app 用着。关掉其他用镜头的 app 再试。'], insecure: ['📷 拿不到镜头', '网址要是 https 才可以用镜头。'], other: ['📷 镜头开不起来', '可能被别的 app 占用了。关掉其他 app 再按「再试一次」。'] }[zp.camErr] || ['📷 镜头开不起来', ''];
    e.innerHTML = `<b>${T[0]}</b><p>${T[1]}</p><button class="btn gold" id="zpCamRetry">🔄 再试一次</button>`;
    const b = e.querySelector('#zpCamRetry'); if (b) b.onclick = () => { zp.camErr = ''; zpErrUI(); const f = zp.facing || 'environment'; zp.facing = null; zpCam(f, true); };
  }
  function zpGrab() { // 现在这一格缩小（长边 288）拿像素：认人 + 取颜色都用同一张
    const v = zp && zp.video; if (!v || v.readyState < 2 || !v.videoWidth) return null;
    const s = Math.min(1, ZP.DET / Math.max(v.videoWidth, v.videoHeight)), W = Math.max(8, Math.round(v.videoWidth * s)), H = Math.max(8, Math.round(v.videoHeight * s));
    const c = zp.gc || (zp.gc = document.createElement('canvas')); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const x = c.getContext('2d', { willReadFrequently: true }); try { x.drawImage(v, 0, 0, W, H); return x.getImageData(0, 0, W, H); } catch { return null; }
  }
  function zpViewMap(img) { // 画面上看到的范围（object-fit:cover 裁掉的部分）→ 画面像素；回传 [x0,y0,w,h]
    const vw = zp.view.clientWidth || 1, vh = zp.view.clientHeight || 1, W = img.width, H = img.height, s = Math.max(vw / W, vh / H);
    const w = vw / s, h = vh / s; return [(W - w) / 2, (H - h) / 2, w, h];
  }
  async function zpPeople(img) { // 这一格里面的人（测试可以 zp.fake 直接给）
    const W = img ? img.width : 360, H = img ? img.height : 640;
    if (zp.fake) return { W, H, pers: zpFakeP(zp.fake, W, H) };
    if (!zp.vis || !img) return null;
    const ps = await zp.vis.detect(img); return ps ? { W, H, pers: zpPersons(ps, W, H) } : { W, H, pers: [] };
  }
  // ── 登记衣服颜色 ──
  async function zpRegister() {
    const G = zpG(); if (!zp || !G || G.ph !== 'reg' || !zpIn(G) || zp.regBusy) return; const k = zp.key;
    zp.regBusy = 1; const btn = $('#zpReg'); if (btn) btn.textContent = '📸 登记中… 不要动';
    const got = [];
    for (let i = 0; i < 6; i++) {
      if (!zp || zp.key !== k) return;
      if (zp.fakeReg) got.push(zp.fakeReg.slice());
      else {
        const img = zpGrab(); if (img) {
          let col = null;
          if (zp.vis) { const r = await zpPeople(img); if (!zp || zp.key !== k) return; const p = r && r.pers.filter(q => q.chest).sort((a, b) => b.sw - a.sw)[0]; if (p) col = zpSample(img, p.chest); }
          if (!col) { const [x0, y0, w, h] = zpViewMap(img); col = zpSample(img, { x0: x0 + w * 0.3, x1: x0 + w * 0.7, y0: y0 + h * 0.62, y1: y0 + h * 0.92 }); } // 没认到人：用框里的颜色
          if (col) got.push(col);
        }
      }
      await new Promise(r => setTimeout(r, zp && zp.fakeReg ? 20 : 180));
    }
    if (!zp || zp.key !== k) return; zp.regBusy = 0;
    if (got.length < 3) { if (btn) btn.textContent = '📸 登记我的衣服'; fx.toast('拿不到画面，镜头开了吗？再按一次'); sfx.err(); return; }
    const col = zpMedLab(got), hex = zpHex(col), me0 = me.id; sfx.ok();
    if (zpChroma(col) < ZP.LOWC) fx.toast('黑 / 白 / 灰的衣服比较难认，最好穿有颜色的或拿一个有颜色的东西在胸前', 4200);
    save(st => { const g = st.g; if (!g || g.ph !== 'reg' || st.game !== 'zap') return false; g.col = { ...(g.col || {}), [me0]: col }; g.hex = { ...(g.hex || {}), [me0]: hex }; });
  }
  function zpGo() { // 房主：开打
    const G = zpG(); if (!G || G.ph !== 'reg' || role !== 'host') return;
    const reg = G.ids.filter(id => (G.col || {})[id]), miss = G.ids.filter(id => !(G.col || {})[id]);
    if (reg.length < 2) { fx.toast('至少要 2 个人登记了颜色才可以开打'); sfx.err(); return; }
    if (miss.length && !confirm(`${miss.map(pname).join('、')} 还没登记：他们可以开枪，但是不会被认出来（打不到他们）。直接开始？`)) return;
    sfx.go(); save(st => { const g = st.g; if (!g || g.ph !== 'reg') return false; g.ph = 'play'; g.go = Date.now(); });
  }
  // ── 开枪 ──
  function zpKick() { // 开枪的感觉：枪口火光、画面往上震、准星张开
    const f = zpQ('.zp-flash'); if (f) f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: 'ease-out' });
    if (zp.view.animate) zp.view.animate([{ transform: 'none' }, { transform: 'translateY(-11px) rotate(-0.7deg) scale(1.02)' }, { transform: 'none' }], { duration: 150, easing: 'ease-out' });
    const x = zpQ('.zp-xh'); if (x) { x.classList.add('kick'); setTimeout(() => x && x.classList.remove('kick'), 90); }
    const b = $('#zpFire') || zpQ('.zp-fire'); if (b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); }
    zpSnd('shot'); fx.vib(25);
  }
  function zpMark(kind, txt) { // 打中记号（白 = 身体、黄 = 爆头、红 = 击倒）+ 伤害数字
    const r = zp.root; if (!r) return; const m = document.createElement('i'); m.className = 'zp-hm ' + kind; r.appendChild(m); setTimeout(() => m.remove(), 420);
    if (txt) { const d = document.createElement('b'); d.className = 'zp-dmg ' + (kind === 'h' ? 'h' : ''); d.textContent = txt; r.appendChild(d); setTimeout(() => d.remove(), 720); }
  }
  function zpStats() { bcast({ t: 'zps', id: me.id, sh: zp.sh, hi: zp.hi, hs: zp.hs }); }
  function zpReload() {
    if (!zp || zp.rel || zp.dead || zp.ammo >= ZP.MAG) return; zp.rel = performance.now() + ZP.RELOAD * 1000; zpSnd('reload');
  }
  async function zpFire() {
    const G = zpG(); if (!zp || !G || G.ph !== 'play' || !zpIn(G) || zp.dead || zp.out) return;
    const now = performance.now(); if (zpEl() < 0 || now < zp.cd) return;
    if (zp.rel) { zpMsg('🔄 换弹中…', '#ffd43b', 700); return; }
    if (zp.ammo <= 0) { zpSnd('empty'); zpMsg('没子弹了 → 换弹', '#ffd43b'); zpReload(); return; }
    zp.ammo--; zp.cd = now + ZP.FIRE_CD * 1000; zp.sh++; zpKick();
    if (zp.ammo <= 0) setTimeout(zpReload, 250);
    const k = zp.key, n = ++zp.shotN, solo = G.mode === 'solo';
    if (!zp.fake && !zp.vis) { // 手动模式：认人工具载不到
      if (solo) { zpMsg('认人工具还没好，练枪要等它', '#ffd43b'); zpStats(); return; }
      zpNow({ t: 'zpf', by: me.id, k: n }); zpMsg('📣 手动模式：被打到的人自己按「我中枪了」', '#ffd43b', 1800); zpStats(); return;
    }
    const img = zpGrab(), r = await zpPeople(img); if (!zp || zp.key !== k) return;
    const hit = r && zpHitTest(r.pers, r.W / 2, r.H / 2);
    if (!hit) { zpSnd('miss'); zpMsg('没打中', '#cfd3da', 600); zp.streak = 0; zpStats(); return; }
    const hs = hit.part === 'head';
    if (solo) { zp.hi++; if (hs) zp.hs++; zp.streak++; const pt = (hs ? 30 : 10) + Math.min(10, (zp.streak - 1) * 2); zp.score += pt; zpSnd(hs ? 'head' : 'hit'); zpMark(hs ? 'h' : '', (hs ? '爆头 +' : '+') + pt); zpStats(); return; }
    const col = hit.p.col || (img && zpSample(img, hit.p.chest));
    if (!col) { zpMsg('❓ 没认出是谁（胸口要在画面里）', '#ffd43b'); zpStats(); return; }
    const m = zpMatch(G, col, me.id);
    if (!m.id) { zpMsg(m.why === 'none' ? '❓ 还没有人登记颜色' : '❓ 没认出是谁，算没打中', '#ffd43b'); zpStats(); return; }
    if (m.mate || !zpFoe(G, me.id, m.id)) { zpMsg('🤝 ' + pname(m.id) + ' 是队友，不算', '#9be89b'); zpStats(); return; }
    if ((G.dead || {})[m.id]) { zpMsg('👻 ' + pname(m.id) + (G.elim ? ' 已经出局了' : ' 在复活中'), '#cfd3da'); zpStats(); return; }
    zp.hi++; if (hs) zp.hs++;
    const d = hs ? ZP.HEAD : ZP.BODY, left = Math.max(0, (zp.hpOf[m.id] == null ? ZP.HP : zp.hpOf[m.id]) - d); zp.hpOf[m.id] = left;
    zpNow({ t: 'zph', by: me.id, to: m.id, hs: hs ? 1 : 0, k: n });
    zpSnd(left <= 0 ? 'kill' : hs ? 'head' : 'hit'); zpMark(left <= 0 ? 'k' : hs ? 'h' : '', (hs ? '💥 爆头 ' : '') + '-' + d);
    zpMsg((left <= 0 ? '💀 ' : '🎯 ') + pname(m.id) + (left <= 0 ? ' 倒了！' : ' 剩 ' + left), left <= 0 ? '#ff6b5e' : '#fff', 1000);
    zpStats();
  }
  // ── 被打（自己的手机扣自己的血）──
  function zpHurt(by, hs, k) {
    const G = zpG(); if (!zp || !G || G.ph !== 'play' || G.mode === 'solo' || !zpIn(G) || zp.dead || zp.out || zpEl() < 0) return;
    if (!G.ids.includes(by) || !zpFoe(G, by, me.id)) return;
    const key = by + ':' + k, now = performance.now(); if (zp.seen[key]) return; zp.seen[key] = 1;
    if (now < zp.safe) return; // 刚复活 2 秒保护
    if (now - (zp.lastFrom[by] || 0) < ZP.FIRE_CD * 800) return; // 太快的不算（不让人乱改）
    zp.lastFrom[by] = now;
    const d = hs ? ZP.HEAD : ZP.BODY; zp.hp = Math.max(0, zp.hp - d);
    const red = zpQ('.zp-red'); if (red) red.animate([{ opacity: 1 }, { opacity: 0 }], { duration: hs ? 700 : 450, easing: 'ease-out' });
    try { navigator.vibrate && navigator.vibrate(hs ? [120, 60, 220] : [90, 40, 120]); } catch {}
    zpSnd('hurt'); zpMsg((hs ? '💥 被 ' : '💢 被 ') + pname(by) + (hs ? ' 爆头 ' : ' 打中 ') + '-' + d, '#ff8a7a', 1400);
    bcast({ t: 'zpp', id: me.id, h: zp.hp });
    if (zp.hp <= 0) zpDie(by, hs);
  }
  function zpDie(by, hs) {
    const G = zpG(); if (!G) return; zp.dead = true; zp.rel = 0; zpSnd('die'); fx.vib(400);
    const elim = !!G.elim, mid = me.id, seed = G.seed, myS = { sh: zp.sh, hi: zp.hi, hs: zp.hs };
    zp.deadBy = by; zp.deadHs = hs; zp.respawnAt = elim ? 0 : performance.now() + ZP.RESPAWN * 1000; if (elim) zp.out = true;
    saveOne(st => {
      const g = st.g; if (!g || g.seed !== seed || g.ph !== 'play') return false;
      g.kills = { ...(g.kills || {}), [by]: ((g.kills || {})[by] || 0) + 1 }; g.deaths = { ...(g.deaths || {}), [mid]: ((g.deaths || {})[mid] || 0) + 1 };
      if (elim || (zp && zp.seed === seed && zp.dead)) g.dead = { ...(g.dead || {}), [mid]: elim ? -1 : Date.now() + ZP.RESPAWN * 1000 }; /* 断网太久才补存到：人已经复活了，只记这一杀 */ if (elim) { g.outN = (g.outN || 0) + 1; g.out = { ...(g.out || {}), [mid]: g.outN }; }
      g.st = { ...(g.st || {}), [mid]: myS }; g.fk = (g.fk || 0) + 1; g.feed = [...(g.feed || []).slice(-4), { k: g.fk, by, to: mid, hs: hs ? 1 : 0 }];
      zpCheckEnd(st, by);
    });
  }
  function zpRespawn() {
    const G = zpG(); if (!zp || !G) return; zp.dead = false; zp.hp = ZP.HP; zp.ammo = ZP.MAG; zp.rel = 0; zp.safe = performance.now() + ZP.SAFE * 1000; sfx.ok();
    bcast({ t: 'zpp', id: me.id, h: zp.hp }); const mid = me.id, seed = G.seed;
    saveSure(st => { const g = st.g; if (!g || g.seed !== seed || !(g.dead || {})[mid] || !zp || zp.dead) return false; const d = { ...g.dead }; delete d[mid]; g.dead = d; });
  }
  // ── 结束 ──
  function zpCheckEnd(st, by) {
    const g = st.g, E = zpEnd(g), tm = g.team;
    if (E.kills) { const sc = tm ? g.ids.filter(id => tm[id] === tm[by]).reduce((s, id) => s + ((g.kills || {})[id] || 0), 0) : (g.kills || {})[by] || 0; if (sc >= E.kills) return zpFinish(st); }
    if (g.elim) { const alive = g.ids.filter(id => !(g.out || {})[id]); if (tm ? new Set(alive.map(id => tm[id])).size <= 1 : alive.length <= 1) return zpFinish(st); }
  }
  function zpRank(g) {
    const K = id => (g.kills || {})[id] || 0, D = id => (g.deaths || {})[id] || 0, A = id => zpAcc((g.st || {})[id]), O = id => (g.out || {})[id] || 1e9; // 淘汰赛：没出局的最前面，越晚出局越前
    if (g.mode === 'solo') return g.ids.slice().sort((a, b) => (((g.ps || {})[b] || {}).sc || 0) - (((g.ps || {})[a] || {}).sc || 0));
    return g.ids.slice().sort((a, b) => (g.elim ? O(b) - O(a) : 0) || K(b) - K(a) || D(a) - D(b) || A(b) - A(a));
  }
  function zpFinish(st) {
    const g = st.g; if (g.ph !== 'play') return; g.ph = 'over'; g.endAt = Date.now();
    if (zp && zp.stats) for (const [id, s] of Object.entries(zp.stats)) { const o = (g.st || {})[id]; if (!o || s.sh >= o.sh) g.st = { ...(g.st || {}), [id]: s }; } // 房主收到的命中次数
    if (zp && zpIn(g) && g.mode !== 'solo') g.st = { ...(g.st || {}), [me.id]: { sh: zp.sh, hi: zp.hi, hs: zp.hs } };
    g.rank = zpRank(g);
    if (g.team && g.mode !== 'solo') {
      const ts = [0, 1].map(t => g.ids.filter(id => g.team[id] === t).reduce((s, id) => s + ((g.kills || {})[id] || 0), 0));
      let w = ts[0] > ts[1] ? 0 : ts[1] > ts[0] ? 1 : -1;
      if (g.elim) { const al = [0, 1].map(t => g.ids.some(id => g.team[id] === t && !(g.out || {})[id])); if (al[0] !== al[1]) w = al[0] ? 0 : 1; }
      g.winT = w; g.ts = ts;
      if (w >= 0) awardTeam(st, g.ids.filter(id => g.team[id] === w)); else awardTeam(st, g.ids.slice(), 1);
    } else award(st, g.rank);
  }
  const zpTimeUp = G => saveSure(st => { if (!st.g || st.g.seed !== G.seed || st.g.ph !== 'play') return false; zpFinish(st); });
  // ── 每一格 ──
  function zpFrame() {
    if (!zp) return; const G = zpG(); if (!G) return;
    const now = performance.now(), inG = zpIn(G), r = zp.root;
    if (G.ph === 'play' && !zp.goAt) { zp.goAt = fx.cd('zap:' + G.seed, ZP.CD3 * 1000); zp.c3Last = 0; }
    if (G.ph === 'play' && !inG && role === 'host' && zpEl() >= zpEnd(G).dur && !zp.endSent) { zp.endSent = 1; zpTimeUp(G); } // 旁边看的人当了房主也要会结束
    if (G.ph === 'play' && inG) {
      rel.put('zap:' + zp.key, () => ({ hp: zp.hp, sh: zp.sh, hi: zp.hi, hs: zp.hs, score: zp.score }));
      const el = zpEl(), E = zpEnd(G);
      r.classList.toggle('c3', el < 0); if (el < 0) { const n = Math.ceil(-el); if (n !== zp.c3Last) { zp.c3Last = n; const c = zpQ('.zp-c3'); if (c) c.textContent = n; sfx.tick(); } } else if (zp.c3Last) { zp.c3Last = 0; zpMsg('开打！', '#ffd43b', 900); sfx.go(); }
      if (zp.rel && now >= zp.rel) { zp.rel = 0; zp.ammo = ZP.MAG; }
      if (zp.dead && !zp.out && zp.respawnAt && now >= zp.respawnAt) zpRespawn();
      // 时间到（房主判）
      if ((role === 'host' || el >= E.dur + 8) && el >= E.dur && !zp.endSent) { zp.endSent = 1; if (G.mode === 'solo') { zpSoloSave(); setTimeout(() => zpTimeUp(G), 1500); } else zpTimeUp(G); }
      if (G.mode === 'solo' && el >= E.dur && !zp.soloSent) zpSoloSave();
      // 准星：低频认人（一秒 3 次），准星下面有人就变红 / 黄，认得出是谁就写名字
      if (!zp.dead && el > -1 && !document.hidden && (zp.vis || zp.fake) && now - zp.liveT > ZP.LIVE_MS && !zp.liveBusy && !(zp.vis && zp.vis.busy)) { zp.liveT = now; zpLive(G); }
      zpHud(G, el, E, now);
    }
    zpVst();
    if (G.ph === 'reg') zpGuide();
  }
  async function zpLive(G) {
    const k = zp.key; zp.liveBusy = 1; const img = zp.fake ? null : zpGrab(); if (!img && !zp.fake) { zp.liveBusy = 0; return; }
    const r = await zpPeople(img); if (!zp || zp.key !== k) return; zp.liveBusy = 0;
    const hit = r && zpHitTest(r.pers, r.W / 2, r.H / 2); let nm = '';
    if (hit && G.mode !== 'solo') { const col = hit.p.col || (img && zpSample(img, hit.p.chest)), m = col && zpMatch(G, col, me.id); if (m && m.id) nm = (m.mate || !zpFoe(G, me.id, m.id) ? '🤝 ' : '🎯 ') + pname(m.id); }
    zp.aim = hit ? hit.part : null; zp.aimNm = nm;
  }
  function zpSoloSave() { if (!zp || zp.soloSent) return; zp.soloSent = 1; const G = zpG(); if (!G) return; const mid = me.id, sc = { sc: zp.score, sh: zp.sh, hi: zp.hi, hs: zp.hs }; saveSure(st => { const g = st.g; if (!g || g.seed !== G.seed) return false; g.ps = { ...(g.ps || {}), [mid]: sc }; if (g.ph === 'over') g.rank = zpRank(g); }); } // 时间到那一刻没网、锁屏：晚一点才送到也要算，名次重排
  function zpHud(G, el, E, now) {
    const hc = zp.hc || (zp.hc = {}), set = (s, v, prop = 'textContent') => { if (hc[s] === v) return; const e = zpQ(s); if (e) { e[prop] = v; hc[s] = v; } };
    const solo = G.mode === 'solo', r = zp.root;
    r.classList.toggle('dead', !!zp.dead);
    // 血 / 分数
    const hp = zpQ('.zp-hp'); if (hp) { hp.classList.toggle('low', !solo && zp.hp <= 34); set('.zp-hp span', solo ? `🎯 ${zp.score} 分` : `❤️ ${zp.hp}`); const b = zpQ('.zp-hp i b'); if (b) b.style.width = (solo ? Math.min(100, (zp.hi / Math.max(1, zp.sh)) * 100) : zp.hp) + '%'; }
    // 时间
    const left = Math.max(0, Math.ceil(E.dur - Math.max(0, el))), mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    const K = G.kills || {}, lead = E.kills ? (G.team ? Math.max(...[0, 1].map(t => G.ids.filter(id => G.team[id] === t).reduce((s, id) => s + (K[id] || 0), 0))) : Math.max(0, ...G.ids.map(id => K[id] || 0))) : 0;
    const alive = G.elim ? G.ids.filter(id => !(G.out || {})[id]).length : 0;
    set('.zp-time', `${E.kills ? `先 ${E.kills} 杀 · 最多 ${lead}` : mm}<small>${solo ? '练枪' : G.elim ? `淘汰赛 · 剩 ${alive} 人` : E.kills ? mm : G.team ? '红蓝对战' : '各打各的'}${zp.fake ? '' : zpVi.st === 'load' ? ' · 🧠' + (zpVi.ph === 'model' ? zpVi.p + '%' : '载入') : zpVi.st === 'fail' ? (solo ? ' · ⚠️不能计分' : ' · ✋手动') : ''}</small>`, 'innerHTML');
    set('.zp-kd', solo ? `命中 ${zp.hi}/${zp.sh}` : `${G.team && G.team[me.id] != null ? `<i class="zp-team" style="background:${ZP_TC[G.team[me.id]]}"></i>` : ''}🎯 ${K[me.id] || 0} · 💀 ${(G.deaths || {})[me.id] || 0}`, 'innerHTML');
    // 子弹
    const am = zpQ('.zp-ammo'); if (am) { const kk = zp.ammo + ':' + (zp.rel ? 1 : 0); if (am.dataset.k !== kk) { am.dataset.k = kk; am.innerHTML = Array.from({ length: ZP.MAG }, (_, i) => `<i class="${i < zp.ammo ? '' : 'e'}"></i>`).join('') + '<em><b></b></em>'; } const pb = am.querySelector('em b'); if (pb) pb.style.width = zp.rel ? Math.min(100, 100 - ((zp.rel - now) / (ZP.RELOAD * 1000)) * 100) + '%' : '0'; }
    // 准星
    const xh = zpQ('.zp-xh'); if (xh) { xh.classList.toggle('on', zp.aim === 'body'); xh.classList.toggle('hd', zp.aim === 'head'); }
    set('.zp-tag', zp.aim ? zp.aimNm || (solo ? '' : '…') : '');
    // 击杀列表（每条 6 秒）
    const fd = (G.feed || []).filter(f => fx.t('zpk:' + G.seed + ':' + f.k) < 6000), fk = fd.map(f => f.k).join(',');
    if (zp.feedK !== fk) { zp.feedK = fk; const e = zpQ('.zp-feed'); if (e) e.innerHTML = fd.slice(-3).map(f => `<div class="${f.by === me.id || f.to === me.id ? 'me' : ''}">${esc(pname(f.by))} ${f.hs ? '💥' : '🔫'} ${esc(pname(f.to))}</div>`).join(''); }
    for (const f of G.feed || []) if (fx.once('zpkf:' + G.seed + ':' + f.k) && f.by === me.id && f.to !== me.id) { zpSnd('kill'); zpMark('k', ''); fx.big(f.hs ? '💥 爆头击倒' : '💀 击倒 ' + pname(f.to)); fx.vib([40, 30, 80]); }
    // 死了
    if (zp.dead) { set('.zp-dead b', `💀 被 ${pname(zp.deadBy)} ${zp.deadHs ? '爆头' : '击倒'}`); set('.zp-dead .zp-cn', zp.out ? '👀' : String(Math.max(0, Math.ceil((zp.respawnAt - now) / 1000)))); set('.zp-dead small', zp.out ? '你出局了，看大家打到最后' : '复活中…站好，复活后有 2 秒保护'); }
    const tb = zpQ('.zp-tap'); if (tb) { tb.classList.toggle('on', !!zp.tapAny); set('.zp-tap', zp.tapAny ? '👆 点画面开枪：开' : '👆 点画面开枪：关'); }
  }
  function zpVst() { // 认人工具状态（登记画面 + 打的时候都看得到）
    const e = zpQ('.zp-vst'); if (!e) return;
    const G = zpG(), t = zp.fake ? '' : zpVi.st === 'load' ? `🧠 载入认人工具… ${zpVi.ph === 'model' ? zpVi.p + '%' : zpVi.ph === 'init' ? '快好了' : ''}` : zpVi.st === 'fail' ? (G && G.mode === 'solo' ? '⚠️ 认人工具载不到，练枪不能计分' : '⚠️ 认人工具载不到 → 手动模式') : '';
    if (e.textContent !== t) e.textContent = t;
  }
  function zpGuide() { // 登记画面：胸口的框（没认到人就用框里的颜色）
    const gd = zpQ('.zp-guide'); if (!gd) return; const vw = zp.view.clientWidth, vh = zp.view.clientHeight;
    const k = vw + 'x' + vh; if (gd.dataset.k === k) return; gd.dataset.k = k;
    Object.assign(gd.style, { left: vw * 0.3 + 'px', width: vw * 0.4 + 'px', top: vh * 0.62 + 'px', height: vh * 0.3 + 'px' });
  }
  // ── 手动模式（认人工具载不到）：有人开枪 → 别人的手机跳「我中枪了」2 秒 ──
  function zpManualAsk(m) {
    const G = zpG(); if (!zp || !G || G.ph !== 'play' || !zpIn(G) || zp.dead || zp.out || !zpFoe(G, m.by, me.id)) return;
    const box = zpQ('.zp-man'); if (!box) return; const b = document.createElement('button'); b.textContent = `😵 我中枪了（${pname(m.by)}）`; box.appendChild(b);
    const kill = () => b.remove(); setTimeout(kill, ZP.MAN_T);
    b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); kill(); zpNow({ t: 'zpm', by: m.by, to: me.id }); zpHurt(m.by, 0, 'm' + m.k); };
  }
  function zpSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (zp && zp.key === key) return zp; zpStop();
    const root = document.createElement('div'); root.className = 'zp-root';
    root.innerHTML = `<div class="zp-view"><video class="zp-vid" playsinline muted autoplay></video><div class="zp-guide"><span>把上衣放进框里</span></div><div class="zp-xh"><i></i><i></i><i></i><i></i><b></b></div><div class="zp-tag"></div></div><div class="zp-flash"></div><div class="zp-red"></div><div class="zp-hud"><div class="zp-hp"><span></span><i><b></b></i></div><div class="zp-time"></div><div class="zp-kd"></div></div><div class="zp-feed"></div><div class="zp-msg"></div><div class="zp-vst"></div><div class="zp-ammo"></div><button class="zp-tap" id="zpTap"></button><button class="zp-rl" id="zpRl">🔄<small>换弹</small></button><button class="zp-fire" id="zpFire"><span>◉</span><small>开枪</small></button><div class="zp-man"></div><div class="zp-c3"></div><div class="zp-dead"><b></b><div class="zp-cn"></div><small></small></div><div class="zp-err"></div>`;
    const v = root.querySelector('.zp-vid'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', '');
    zp = { key, seed: g.seed, root, video: v, view: root.querySelector('.zp-view'), stream: null, facing: null, camErr: '', vis: null, fake: null, fakeReg: null,
      hp: ZP.HP, ammo: ZP.MAG, rel: 0, cd: 0, dead: false, out: false, respawnAt: 0, safe: 0, sh: 0, hi: 0, hs: 0, score: 0, streak: 0, shotN: 0,
      seen: {}, lastFrom: {}, hpOf: {}, stats: {}, goAt: 0, liveT: 0, liveBusy: 0, aim: null, aimNm: '', tapAny: store.get('pg.zpTap', false) === true };
    const st0 = g.ph === 'play' && (g.dead || {})[me.id]; if (st0) { zp.dead = true; if (st0 === -1) zp.out = true; else zp.respawnAt = performance.now() + Math.max(0, st0 - Date.now()); }
    if (g.ph === 'play' && !zp.dead) Object.assign(zp, rel.get('zap:' + key)); // 重开网页：血和命中接着
    const fire = root.querySelector('#zpFire'); fire.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); zpFire(); };
    root.querySelector('#zpRl').onpointerdown = e => { e.preventDefault(); e.stopPropagation(); zpReload(); };
    root.querySelector('#zpTap').onpointerdown = e => { e.preventDefault(); e.stopPropagation(); zp.tapAny = !zp.tapAny; store.set('pg.zpTap', zp.tapAny); sfx.tap(); };
    zp.view.addEventListener('pointerdown', e => { if (zp && zp.tapAny && root.classList.contains('play')) { e.preventDefault(); zpFire(); } });
    zp.kd = e => { if (e.target && e.target.closest && e.target.closest('input,textarea')) return; if (e.key === ' ' || e.key === 'f' || e.key === 'F') { e.preventDefault(); zpFire(); } else if (e.key === 'r' || e.key === 'R') zpReload(); };
    window.addEventListener('keydown', zp.kd);
    zp.vc = () => { if (!zp) return; if (document.hidden) zpWake(false); else zpWake(true); }; document.addEventListener('visibilitychange', zp.vc);
    const k = key; zpLoadVis().then(vs => { if (zp && zp.key === k) zp.vis = vs; }).catch(() => {});
    const loop = () => { if (!zp || zp.key !== k) return; try { zpFrame(); } catch (e) { console.error(e); } zp.raf = requestAnimationFrame(loop); }; zp.raf = requestAnimationFrame(loop);
    zpWake(true);
    return zp;
  }
  GAMES.zap = {
    icon: '📱', name: '真人枪战', sub: '大家在同一个地方开镜头，手机就是枪，对准朋友开枪', tags: ['动作', '派对'], color: '#e03131', min: 1, max: 12, chips: false, full: true, fresh: 3,
    how: '大家在同一个真的房间 / 空地，手机开后镜头，画面中间有准星：对准朋友按开枪，准星下面真的有人就打中。开打前每个人先用前镜头登记自己上衣的颜色，手机靠颜色认出你打到谁，所以大家要穿不一样颜色的衣服（颜色太像会提醒）。打身体扣 34，打头爆头扣 100，100 血。一个弹匣 6 发，换弹 2 秒；倒下 8 秒后复活（或者房主选淘汰赛：倒下就出局）。房主选 3 / 5 分钟或先拿 5 / 10 杀，也可以红蓝组队（打队友不算）。认不出是谁就算没打中，不会算错人。一个人开就是练枪：60 秒打画面里的人拿分。' + ZP_SAFE + '。',
    defaults: { mode: 'ffa', end: 't3', life: 'respawn' }, teamOn: st => gopt(st, 'zap').mode === 'team',
    settings(V) {
      const o = gopt(V, 'zap'), b = (k, v, t) => `<button class="${o[k] === v ? 'on' : ''}" data-opt="zap:${k}:${v}">${t}</button>`;
      return `<label>玩法</label><div class="seg">${b('mode', 'ffa', '👤 各打各的')}${b('mode', 'team', '👥 红蓝组队')}${b('mode', 'solo', '🎯 练枪')}</div>${o.mode === 'solo' ? '<p class="hint">一个人 60 秒，打画面里任何人拿分（打头分多）。只有一个人开也会自动变练枪。</p>' : `<label>怎样算赢</label><div class="seg">${b('end', 't3', '⏱️ 3 分钟')}${b('end', 't5', '⏱️ 5 分钟')}${b('end', 'k5', '🎯 先 5 杀')}${b('end', 'k10', '🎯 先 10 杀')}</div><label>倒下之后</label><div class="seg">${b('life', 'respawn', '🔁 8 秒复活')}${b('life', 'elim', '☠️ 淘汰赛')}</div>${o.mode === 'team' ? '<p class="hint">按「开始」后在准备画面选红 / 蓝。打到队友不算。</p>' : ''}`}<p class="hint">要 2 个人以上在同一个地方、要允许镜头、要上网（第一次要下载认人工具约 6MB）。大家穿不一样颜色的上衣最好。</p>`;
    },
    start(st, ids) {
      const hum = ids.filter(id => !isBot(id)), o = gopt(st, 'zap'), solo = o.mode === 'solo' || hum.length < 2, seed = Math.floor(Math.random() * 1e9);
      if (solo) return { mode: 'solo', ids: hum, seed, ph: 'play', go: Date.now(), ps: {}, rank: [] };
      let team = null, list = hum.slice();
      if (o.mode === 'team') { let sides = null; try { const r = lobbyTeams(st, hum); if (Array.isArray(r) && r.length >= 2) sides = r; } catch {} if (!sides) { const s2 = shuffle(hum); sides = [s2.filter((_, i) => i % 2 === 0), s2.filter((_, i) => i % 2 === 1)]; } team = {}; sides[0].forEach(id => (team[id] = 0)); sides[1].forEach(id => (team[id] = 1)); list = [...sides[0], ...sides[1]]; }
      return { mode: team ? 'team' : 'ffa', ids: list, team, seed, ph: 'reg', end: ZP.DUR[o.end] || ZP.KILLS[o.end] ? o.end : 't3', elim: o.life === 'elim' ? 1 : 0, col: {}, hex: {}, kills: {}, deaths: {}, dead: {}, out: {}, st: {}, feed: [], fk: 0, rank: [] };
    },
    view: st => st.g, stop: zpStop,
    onMsg(m) {
      if (!zp) return;
      if (m.t === 'zph' && m.to === me.id) zpHurt(m.by, m.hs, m.k);
      else if (m.t === 'zpp' && m.id !== me.id) zp.hpOf[m.id] = +m.h;
      else if (m.t === 'zps' && m.id !== me.id) zp.stats[m.id] = { sh: +m.sh || 0, hi: +m.hi || 0, hs: +m.hs || 0 };
      else if (m.t === 'zpf' && m.by !== me.id) zpManualAsk(m);
      else if (m.t === 'zpm' && m.by === me.id) { zp.hi++; zpSnd('hit'); zpMark('', '-' + ZP.BODY); zpMsg('🎯 ' + pname(m.to) + ' 说他中枪了', '#fff'); zpStats(); }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), host = role === 'host', solo = g.mode === 'solo', tm = id => (g.team && g.team[id] != null ? `<i class="zp-team" style="background:${ZP_TC[g.team[id]]}"></i>` : '');
      let over = '';
      if (g.ph === 'reg') {
        const col = g.col || {}, mine = col[V.you], pairs = zpPairs(g), reg = g.ids.filter(id => col[id]).length;
        over = `<div class="zp-reg">${inG ? `<h4>📸 登记你的衣服颜色</h4><p>前镜头对着自己，肩膀和上衣放进上面的框里，按「登记」不要动 1 秒。手机靠这个颜色认出你。</p><div class="zp-btns"><button class="btn gold" id="zpReg">${mine ? '🔄 重新登记' : '📸 登记我的衣服'}</button><button class="btn" id="zpFlip">🔁 换镜头（叫朋友帮你拍）</button></div>${mine ? `<p>你的颜色：<i class="zp-chip big" style="background:${g.hex[V.you]}"></i>${zpChroma(mine) < ZP.LOWC ? ' · 黑白灰比较难认，最好穿有颜色的' : ''}</p>` : ''}` : '<h4>👀 你在旁边看</h4><p>这局没有你。</p>'}
          ${pairs.length ? pairs.map(([a, b]) => `<div class="zp-warn">⚠️ <b>${esc(pname(a))}</b> 跟 <b>${esc(pname(b))}</b> 衣服颜色太像，手机会分不出来：换一件，或胸前拿 / 贴一个不同颜色的东西，再重新登记。</div>`).join('') : ''}
          <div>${g.ids.map(id => `<div class="zp-row">${col[id] ? `<i class="zp-chip" style="background:${g.hex[id]}"></i>` : '<i class="zp-chip" style="background:transparent;border-style:dashed"></i>'}${tm(id)}<span>${esc(pname(id))}${id === V.you ? '（你）' : ''}</span><em>${col[id] ? '✅ 登记好了' : '⏳ 还没登记'}</em></div>`).join('')}</div>
          <p>${g.team ? '👥 红蓝组队 · ' : '👤 各打各的 · '}${ZP.KILLS[g.end] ? `先 ${ZP.KILLS[g.end]} 杀赢` : `${(ZP.DUR[g.end] || 180) / 60} 分钟`}${g.elim ? ' · ☠️ 淘汰赛' : ' · 倒下 8 秒复活'}</p>
          ${host ? `<div class="zp-btns"><button class="btn gold big" id="zpGo"${reg < 2 ? ' disabled' : ''}>▶️ 开打（${reg}/${g.ids.length} 登记了）</button></div>` : `<p class="hint">等房主开打（${reg}/${g.ids.length} 登记了）</p>`}
          <div class="zp-safe">${ZP_SAFE}</div></div>`;
      } else if (g.ph === 'over') {
        const S2 = g.st || {}, K = g.kills || {}, D = g.deaths || {}, mvp = g.rank[0], ps = g.ps || {};
        const head = solo ? `🎯 练枪结束` : g.team ? (g.winT >= 0 ? `${ZP_TN[g.winT]} 赢了` : '平手') : `🏆 ${esc(pname(mvp))} 赢了`;
        const rows = g.rank.map((id, i) => solo ? `<tr class="${id === V.you ? 'me' : ''}"><td>${i + 1}</td><td class="n">${esc(pname(id))}</td><td>${(ps[id] || {}).sc || 0}</td><td>${(ps[id] || {}).hi || 0}/${(ps[id] || {}).sh || 0}</td><td>${zpAccT(ps[id])}</td></tr>` : `<tr class="${id === V.you ? 'me' : ''}"><td>${['🥇', '🥈', '🥉'][i] || i + 1}</td><td class="n">${tm(id)}${esc(pname(id))}</td><td>${K[id] || 0}</td><td>${D[id] || 0}</td><td>${zpAccT(S2[id])}</td><td>${(S2[id] || {}).hs || 0}</td></tr>`).join('');
        over = `<div class="endcard zp-end"><h3>${head}</h3>${g.team && g.ts ? `<p class="zp-mvp">🔴 ${g.ts[0]} 杀 : ${g.ts[1]} 杀 🔵</p>` : ''}${mvp && !solo ? `<p class="zp-mvp">⭐ MVP：${esc(pname(mvp))}（${K[mvp] || 0} 杀 · 准度 ${zpAccT(S2[mvp])}）</p>` : ''}<table>${solo ? '<tr><th>#</th><th>谁</th><th>分</th><th>命中</th><th>准度</th></tr>' : '<tr><th>#</th><th>谁</th><th>🎯 杀</th><th>💀 死</th><th>准度</th><th>爆头</th></tr>'}${rows}</table><div style="flex:1"></div>${host ? '<button class="btn gold big" id="zpAgain">再来一局</button><button class="btn" id="zpLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>`;
      } else if (!inG) over = '<div class="endcard"><h3>👀 你在旁边看</h3><p class="sub">这局没有你，等他们打完。</p></div>';
      return {
        html: `<div class="cv" id="zpCv">${over}</div>`,
        bind() {
          on('zpAgain', lobby.start); on('zpLobby', lobby.toLobby);
          if (g.ph === 'over') { if (zp && solo && inG && zp.seed === g.seed) zpSoloSave(); if (zp) { zpCamOff(); zpWake(false); } if (fx.once('zpDone:' + g.seed)) { const won = solo ? g.rank[0] === V.you : g.team ? g.winT >= 0 && g.team[V.you] === g.winT : g.rank[0] === V.you; won ? (sfx.big(), fx.confetti()) : sfx.lose(); } return; }
          if (!inG) return;
          const s = zpSetup(V), cv = $('#zpCv'); if (cv && s.root.parentNode !== cv) cv.insertBefore(s.root, cv.firstChild);
          s.root.classList.toggle('reg', g.ph === 'reg'); s.root.classList.toggle('play', g.ph === 'play');
          if (s.video.srcObject) s.video.play().catch(() => {});
          zpCam(g.ph === 'reg' ? s.regFacing || 'user' : 'environment');
          on('zpReg', zpRegister); on('zpGo', zpGo); on('zpFlip', () => { s.regFacing = (s.regFacing || 'user') === 'user' ? 'environment' : 'user'; zpCam(s.regFacing); });
        },
      };
    },
  };
