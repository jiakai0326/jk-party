  // ═════════ 🔢 头顶号码（2026-12-15 加）═════════
  // 3D 第一人称。每个人额头上有一个四位数号码（自己看不到自己的），号码只有从正面才看得到。
  // 按对别人的四位数 → 他出局，3 秒后换新号码复活；按错等 3 秒。3 分钟杀最多的赢，先 7 杀直接赢。
  // 有墙、箱子、房子可以躲。道具：💨 烟雾弹每条命一颗，📷 拍照（照片留 6 秒、点了放大，每条命 3 张）。电脑补到 4 个人。
  // 地上捡道具（2026-12-15 他要的）：🔭 望远镜 25 秒（没捡到不能放大）、💨 多一颗烟雾、📷 多 2 张、🎭 面具 10 秒（别人看不到号码）、👟 跑鞋 10 秒。
  //   房主放在 g.items、捡到记在 g.picks（最后 10 笔，每个人自己套用自己捡的）、面具在 g.mask[id]=到期 Date.now()；捡的请求 'hpk'。
  // 房主判杀人、管复活和时间（st.g）；位置 / 朝向用 bcast 'hm'，杀人请求 'hk'，烟雾 'hs'。three.js 用 g_cam 的 cmLoad3() 载。
  const HM = { PHOTO: 6000, PHOTOS: 3, HALF: 900, BODY: 20, SPD: 230, EYE: 64, CD: 3000, RESP: 3000, READ: 640, SEE: 900, SMOKE: 7000, SMOKE_R: 120, BLOCK_H: 75, ITEMS: 6, ITEM_EVERY: 6000, PICK_R: 48, ZOOM_T: 25000, MASK_T: 10000, SHOE_T: 10000 };
  const HM_IT = { zoom: { e: '🔭', n: '望远镜', d: '25 秒，按 🔭 偷看远处' }, smoke: { e: '💨', n: '烟雾弹', d: '多一颗，按 💨 丢' }, film: { e: '📷', n: '胶卷', d: '多 2 张照片' }, mask: { e: '🎭', n: '面具', d: '10 秒内别人看不到你的号码' }, shoe: { e: '👟', n: '跑鞋', d: '10 秒跑快一点' } };
  const HM_ITW = ['zoom', 'zoom', 'smoke', 'film', 'mask', 'shoe']; // 望远镜出现多一点
  const hmMasked = (G, id) => myAt((G.mask || {})[id] || 0, HM.MASK_T) > Date.now();
  function hmItemSpot(map, rnd) { // 道具放在空地（不在墙里、离墙远一点）
    const gap = (w, x, y) => Math.hypot(Math.max(0, Math.abs(x - w.x) - w.hw), Math.max(0, Math.abs(y - w.y) - w.hh));
    for (let i = 0; i < 80; i++) { const x = (rnd() * 2 - 1) * (HM.HALF - 90), y = (rnd() * 2 - 1) * (HM.HALF - 90); if (map.walls.every(w => gap(w, x, y) > 45)) return { x: Math.round(x), y: Math.round(y) }; }
    return { x: 200, y: 200 };
  }
  function hmNewItem(g, map, rnd) { g.itemK = (g.itemK || 0) + 1; const sp = hmItemSpot(map, rnd); g.items.push({ i: g.itemK, ty: HM_ITW[Math.floor(rnd() * HM_ITW.length)], ...sp }); }
  let hm = null;
  const hmOff = id => awGone(id) >= AWAY_S; // 走掉的人：先不在场上（以前站着不动，被人一直按到 7 杀），回来就又看得到
  const hmAlive = (G, id) => G.ids.includes(id) && !(G.dead || {})[id] && !hmOff(id);
  const hmWrap = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
  function hmNewNum(g) { const used = new Set(Object.values(g.num || {})); let n; do { n = String(1000 + Math.floor(Math.random() * 9000)); } while (used.has(n)); return n; }
  const hmRank = g => g.ids.slice().sort((a, b) => (g.kills[b] || 0) - (g.kills[a] || 0) || (g.deaths[a] || 0) - (g.deaths[b] || 0));
  function hmMap(seed) { // 小镇：外墙、中间喷水池、四间房子、十字矮墙，箱子 / 树 / 矮树丛由 seed 决定
    const rnd = cmRng(seed + 77), walls = [], trees = [], H = HM.HALF;
    const add = (x, y, hw, hh, h, kind, extra) => walls.push({ x, y, hw, hh, h, kind, ...(extra || {}) });
    add(0, -H, H, 12, 120, 'fence'); add(0, H, H, 12, 120, 'fence'); add(-H, 0, 12, H, 120, 'fence'); add(H, 0, 12, H, 120, 'fence');
    add(0, 0, 58, 58, 34, 'fountain');
    const hc = [0xf6b8b8, 0xb8d8f6, 0xf6e3a8, 0xc8f0c0];
    [[-520, -520], [520, -520], [-520, 520], [520, 520]].forEach(([x, y], i) => add(x, y, 130, 95, 150, 'house', { col: hc[i] }));
    add(0, -400, 150, 14, 110, 'wall'); add(0, 400, 150, 14, 110, 'wall'); add(-400, 0, 14, 150, 110, 'wall'); add(400, 0, 14, 150, 110, 'wall');
    const gap = (w, p) => Math.hypot(Math.max(0, Math.abs(p.x - w.x) - w.hw), Math.max(0, Math.abs(p.y - w.y) - w.hh));
    const spawns = [];
    for (let i = 0; i < 24; i++) { const r = i % 2 ? 760 : 250, a = (i / 24) * Math.PI * 2 + (i % 2 ? 0.13 : 0.5), p = { x: Math.cos(a) * r, y: Math.sin(a) * r }; if (walls.every(w => gap(w, p) > 70)) spawns.push(p); }
    const free = (w, pad) => walls.every(o => Math.abs(o.x - w.x) > o.hw + w.hw + pad || Math.abs(o.y - w.y) > o.hh + w.hh + pad) && spawns.every(p => gap(w, p) > 80) && Math.hypot(w.x, w.y) > 150;
    for (let i = 0; i < 500 && walls.filter(w => w.kind === 'crate').length < 16; i++) { const s = 26 + rnd() * 16, w = { x: (rnd() * 2 - 1) * (H - 80), y: (rnd() * 2 - 1) * (H - 80), hw: s, hh: s, h: 80, kind: 'crate', rot: rnd() < 0.5 }; if (free(w, 80)) walls.push(w); }
    for (let i = 0; i < 300 && walls.filter(w => w.kind === 'hedge').length < 6; i++) { const v = rnd() < 0.5, w = { x: (rnd() * 2 - 1) * (H - 120), y: (rnd() * 2 - 1) * (H - 120), hw: v ? 12 : 60, hh: v ? 60 : 12, h: 40, kind: 'hedge' }; if (free(w, 70)) walls.push(w); }
    for (let i = 0; i < 300 && trees.length < 10; i++) { const w = { x: (rnd() * 2 - 1) * (H - 70), y: (rnd() * 2 - 1) * (H - 70), hw: 10, hh: 10, h: 120, kind: 'tree' }; if (free(w, 70)) { walls.push(w); trees.push(w); } }
    return { walls, trees, spawns };
  }
  function hmHit(p) { // 走进墙里就推出来
    for (const w of hm.map.walls) {
      const cx = Math.max(w.x - w.hw, Math.min(w.x + w.hw, p.x)), cy = Math.max(w.y - w.hh, Math.min(w.y + w.hh, p.y)), dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
      if (d >= HM.BODY) continue;
      if (d > 0.01) { p.x = cx + (dx / d) * HM.BODY; p.y = cy + (dy / d) * HM.BODY; }
      else if (w.hw - Math.abs(p.x - w.x) < w.hh - Math.abs(p.y - w.y)) p.x = w.x + (p.x >= w.x ? 1 : -1) * (w.hw + HM.BODY);
      else p.y = w.y + (p.y >= w.y ? 1 : -1) * (w.hh + HM.BODY);
    }
    const m = HM.HALF - 12 - HM.BODY; p.x = Math.max(-m, Math.min(m, p.x)); p.y = Math.max(-m, Math.min(m, p.y));
  }
  function hmLos(a, b) { // 中间没有高的东西、没有烟
    if (hm.map.walls.some(w => w.h >= HM.BLOCK_H && w.kind !== 'tree' && cmSegRect(a.x, a.y, b.x, b.y, w))) return false;
    const now = performance.now(), dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1;
    return !hm.smokes.some(s => { if (now - s.at > HM.SMOKE) return false; const t = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.y - a.y) * dy) / L2)); return Math.hypot(a.x + dx * t - s.x, a.y + dy * t - s.y) < HM.SMOKE_R * 0.85; });
  }
  // v 看不看得到 t 的号码：t 的脸朝着 v、v 也朝着 t（视野里）、够近、中间没东西挡
  function hmCanRead(v, t, dist, fov) {
    const dx = v.x - t.x, dy = v.y - t.y, d = Math.hypot(dx, dy); if (d > dist || d < 1) return false;
    if (Math.cos(t.a) * dx / d + Math.sin(t.a) * dy / d < 0.25) return false; // 号码在正面
    if (fov != null && -(Math.cos(v.a) * dx / d + Math.sin(v.a) * dy / d) < fov) return false;
    return hmLos(v, t);
  }
  function hmStop() {
    if (!hm) return; cancelAnimationFrame(hm.raf); if (hm.r3) { try { hm.r3.renderer.dispose(); } catch {} }
    window.removeEventListener('keydown', hm.kd); window.removeEventListener('keyup', hm.ku); hm = null;
  }
  function hmSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (hm && hm.key === key) return hm; hmStop();
    const map = hmMap(g.seed);
    hm = { key, map, canvas: document.createElement('canvas'), pos: {}, life: {}, keys: {}, joy: null, typed: '', cd: 0, last: performance.now(), sendT: 0, sentK: '', bots: {}, smokes: [], smokeLeft: 1, photoLeft: HM.PHOTOS, photoEl: null, photoAt: 0, snapReq: 0, zoom: false, flash: null, resp: {}, ending: 0, zoomTo: 0, shoeTo: 0, asked: {}, pickK: Math.max(0, ...(g.picks || []).map(x => x.k)), btnT: 0 };
    g.ids.forEach((id, i) => { const s = map.spawns[(i * 5 + g.seed) % map.spawns.length]; hm.pos[id] = { x: s.x, y: s.y, a: Math.atan2(-s.y, -s.x), tx: s.x, ty: s.y, ta: Math.atan2(-s.y, -s.x) }; hm.life[id] = (g.life || {})[id] || 0; });
    const km = { w: 'f', ArrowUp: 'f', s: 'b', ArrowDown: 'b', a: 'l', d: 'r', ArrowLeft: 'tl', q: 'tl', ArrowRight: 'tr', e: 'tr' };
    hm.kd = e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (km[k]) { hm.keys[km[k]] = 1; e.preventDefault(); } else if (/^[0-9]$/.test(k)) hmType(k); else if (k === 'Backspace') hmType('⌫'); else if (k === 'z') hmZoom(); else if (k === 'f') hmSmoke(); else if (k === 'c') hmPhoto();
    };
    hm.ku = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (km[k]) delete hm.keys[km[k]]; };
    window.addEventListener('keydown', hm.kd); window.addEventListener('keyup', hm.ku);
    const loop = () => { if (!hm || hm.key !== key) return; hmFrame(); hm.raf = requestAnimationFrame(loop); }; hm.raf = requestAnimationFrame(loop);
    return hm;
  }
  function hmSpawn(G, id) { // 复活点：离活着的人最远（加一点随机）
    const others = G.ids.filter(o => o !== id && hmAlive(G, o)).map(o => hm.pos[o]).filter(Boolean);
    let best = null, bs = -1;
    for (const s of hm.map.spawns) { const d = others.length ? Math.min(...others.map(o => Math.hypot(o.x - s.x, o.y - s.y))) : 0, sc = d + Math.random() * 260; if (sc > bs) { bs = sc; best = s; } }
    const p = hm.pos[id] || (hm.pos[id] = {}); p.x = p.tx = best.x; p.y = p.ty = best.y; p.a = p.ta = Math.atan2(-best.y, -best.x);
  }
  // ── 每一格 ──
  function hmFrame() {
    const G = S && S.phase === 'play' && S.game === 'hao' && S.g; if (!G || !hm) return;
    const now = performance.now(), dt = Math.min(0.05, (now - hm.last) / 1000); hm.last = now;
    const el = fx.tk('hao:' + G.seed) / 1000 - 3.2, run = el >= 0 && G.ph === 'play';
    for (const id of G.ids) { // 复活了：跳到复活点
      const L = (G.life || {})[id] || 0; if (hm.life[id] === L) continue; hm.life[id] = L;
      if (id === me.id || (role === 'host' && isBot(id))) { hmSpawn(G, id); if (id === me.id) { hm.smokeLeft = 1; hm.photoLeft = HM.PHOTOS; hm.typed = ''; hm.cd = 0; hm.zoomTo = 0; hm.shoeTo = 0; hm.zoom = false; render(true); } else delete hm.bots[id]; }
    }
    const p = hm.pos[me.id];
    if (hmAlive(G, me.id) && p) {
      const k = hm.keys; let fw = (k.f ? 1 : 0) - (k.b ? 1 : 0), st = (k.r ? 1 : 0) - (k.l ? 1 : 0);
      if (hm.joy) { fw = -hm.joy.y; st = hm.joy.x; }
      const l = Math.hypot(fw, st); if (l > 1) { fw /= l; st /= l; }
      p.a = hmWrap(p.a + ((k.tr ? 1 : 0) - (k.tl ? 1 : 0)) * (hm.zoom ? 0.7 : 2.4) * dt);
      if (run) { const sp = HM.SPD * (hm.zoom ? 0.35 : 1) * (now < hm.shoeTo ? 1.6 : 1) * dt, c = Math.cos(p.a), s = Math.sin(p.a); p.x += (c * fw - s * st) * sp; p.y += (s * fw + c * st) * sp; hmHit(p); }
      p.tx = p.x; p.ty = p.y; p.ta = p.a;
      const key = Math.round(p.x) + ':' + Math.round(p.y) + ':' + Math.round(p.a * 50);
      if ((key !== hm.sentK && now - hm.sendT > 60) || now - hm.sendT > 700) { hm.sentK = key; hm.sendT = now; bcast({ t: 'hm', id: me.id, x: Math.round(p.x), y: Math.round(p.y), a: Math.round(p.a * 100) / 100 }); }
      if (run) for (const it of G.items || []) if (Math.hypot(it.x - p.x, it.y - p.y) < HM.PICK_R && !(now - (hm.asked[it.i] || -1e9) < 1500)) { hm.asked[it.i] = now; if (role === 'host') hmPick(me.id, it.i); else bcast({ t: 'hpk', by: me.id, i: it.i }); }
    } else if (hm.zoom) hm.zoom = false;
    for (const pk of G.picks || []) if (pk.k > hm.pickK) { hm.pickK = pk.k; if (pk.by === me.id) hmGot(pk.ty, now); }
    if (hm.zoom && now > hm.zoomTo) { hm.zoom = false; fx.toast('🔭 望远镜用完了'); }
    if (now - hm.btnT > 250) { hm.btnT = now; const zb = $('#hmZoom'); if (zb) { const sec = Math.ceil((hm.zoomTo - now) / 1000); zb.classList.toggle('dis', sec <= 0); zb.classList.toggle('on', hm.zoom); zb.textContent = sec > 0 ? '🔭' + sec : '🔭'; } }
    if (role === 'host') hmHost(G, el, run, dt, now);
    for (const [id, q] of Object.entries(hm.pos)) if (id !== me.id && !(role === 'host' && isBot(id)) && q.tx != null) { const f = Math.min(1, dt * 10); q.x += (q.tx - q.x) * f; q.y += (q.ty - q.y) * f; q.a = hmWrap(q.a + hmWrap(q.ta - q.a) * f); }
    hm.smokes = hm.smokes.filter(s => now - s.at < HM.SMOKE + 800);
    if (hm.photoEl && now - hm.photoAt > HM.PHOTO) { hm.photoEl.remove(); hm.photoEl = null; }
    if (hm.r3) hm3Draw(G, el, now); else hmHudOnly(G, el);
  }
  function hmHost(G, el, run, dt, now) {
    if (run && !hm.botsOff) hmBots(G, dt, now); // botsOff 只给测试用
    if (run && (G.items || []).length < HM.ITEMS && now - (hm.itemT || 0) > HM.ITEM_EVERY) { hm.itemT = now; save(st => { const g = st.g; if (!g || g.ph !== 'play' || g.seed !== G.seed) return false; g.items = g.items || []; if (g.items.length >= HM.ITEMS) return false; hmNewItem(g, hm.map, Math.random); }); }
    if (run) for (const id of G.ids) if (isBot(id) && hmAlive(G, id) && hm.pos[id]) { const q = hm.pos[id]; for (const it of G.items || []) if (Math.hypot(it.x - q.x, it.y - q.y) < HM.PICK_R && !(now - (hm.asked[it.i] || -1e9) < 1500)) { hm.asked[it.i] = now; hmPick(id, it.i); } }
    for (const id of Object.keys(G.dead || {})) { // 死了 3 秒就复活
      if (Date.now() - myAt(G.dead[id]) < HM.RESP || hm.resp[id]) continue; hm.resp[id] = 1; setTimeout(() => { if (hm) delete hm.resp[id]; }, 1500);
      save(st => { const g = st.g; if (!g || g.seed !== G.seed || !g.dead || !g.dead[id] || Date.now() - myAt(g.dead[id]) < HM.RESP - 50) return false; delete g.dead[id]; g.life = g.life || {}; g.life[id] = (g.life[id] || 0) + 1; });
    }
    if (run && el > G.dur && !hm.ending) { hm.ending = 1; saveSure(st => { const g = st.g; if (!g || g.ph !== 'play' || g.seed !== G.seed) return false; g.ph = 'over'; g.why = 'time'; g.rank = hmRank(g); award(st, g.rank); }); }
  }
  function hmBots(G, dt, now) { // 电脑：到处走、走向别人；看到正面的号码过 2.6–6 秒才按，两成会按错
    for (const id of G.ids) {
      if (!isBot(id) || !hmAlive(G, id)) continue;
      const p = hm.pos[id], b = hm.bots[id] || (hm.bots[id] = { wx: p.x, wy: p.y, wt: 0, know: {}, cd: 0, sent: 0, pause: 0 });
      for (const o of G.ids) {
        if (o === id || !hmAlive(G, o) || !hm.pos[o] || hmMasked(G, o)) continue;
        const kn = b.know[o]; if (kn && kn.n === G.num[o]) continue;
        if (hmCanRead(p, hm.pos[o], HM.READ, 0.35)) b.know[o] = { n: G.num[o], at: now + 2600 + Math.random() * 3400, miss: Math.random() < 0.2 };
      }
      for (const [o, kn] of Object.entries(b.know)) {
        if (!hmAlive(G, o) || G.num[o] !== kn.n) { delete b.know[o]; continue; }
        if (now < kn.at || now < b.cd) continue;
        delete b.know[o]; if (kn.miss) b.cd = now + HM.CD; else hmKill(id, kn.n); break;
      }
      if (now > b.wt || Math.hypot(b.wx - p.x, b.wy - p.y) < 30) {
        const others = G.ids.filter(o => o !== id && hmAlive(G, o)).map(o => hm.pos[o]).filter(Boolean);
        const near = others.sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0];
        const its = (G.items || []).filter(it => Math.hypot(it.x - p.x, it.y - p.y) < 700);
        if (its.length && Math.random() < 0.35) { const it = its[Math.floor(Math.random() * its.length)]; b.wx = it.x; b.wy = it.y; } else if (near && Math.random() < 0.5) { b.wx = near.x + (Math.random() - 0.5) * 200; b.wy = near.y + (Math.random() - 0.5) * 200; } else { b.wx = (Math.random() * 2 - 1) * (HM.HALF - 100); b.wy = (Math.random() * 2 - 1) * (HM.HALF - 100); }
        b.wt = now + 3000 + Math.random() * 3000; if (Math.random() < 0.3) b.pause = now + 900 + Math.random() * 1200;
      }
      if (now < b.pause) p.a = hmWrap(p.a + dt * 1.6); // 停下来看四周
      else {
        const dx = b.wx - p.x, dy = b.wy - p.y, l = Math.hypot(dx, dy) || 1, sp = HM.SPD * 0.6 * dt;
        p.x += (dx / l) * sp; p.y += (dy / l) * sp; hmHit(p); p.a = hmWrap(p.a + hmWrap(Math.atan2(dy, dx) - p.a) * Math.min(1, dt * 5));
        if (now - (b.ck || 0) > 900) { if (b.ck && Math.hypot(p.x - b.lx, p.y - b.ly) < 25) b.wt = 0; b.ck = now; b.lx = p.x; b.ly = p.y; }
      }
      p.tx = p.x; p.ty = p.y; p.ta = p.a;
      if (now - b.sent > 100) { b.sent = now; bcast({ t: 'hm', id, x: Math.round(p.x), y: Math.round(p.y), a: Math.round(p.a * 100) / 100 }); }
    }
  }
  function hmKill(by, n) { // 房主判：by 活着、有一个活着的别人是这个号码
    const G = S && S.game === 'hao' && S.g; if (!G || G.ph !== 'play') return;
    save(st => {
      const g = st.g; if (!g || g.ph !== 'play' || g.seed !== G.seed) return false; g.dead = g.dead || {};
      if (g.dead[by] || !g.ids.includes(by)) return false;
      const t = g.ids.find(id => id !== by && !g.dead[id] && !hmOff(id) && g.num[id] === n); if (!t) return false;
      g.dead[t] = Date.now(); if (g.mask) delete g.mask[t]; g.kills[by] = (g.kills[by] || 0) + 1; g.deaths[t] = (g.deaths[t] || 0) + 1; g.num[t] = hmNewNum(g);
      g.feed = { k: ((g.feed && g.feed.k) || 0) + 1, by, to: t, n };
      if (g.kills[by] >= g.goal) { g.ph = 'over'; g.why = 'goal'; g.rank = hmRank(g); award(st, g.rank); }
    });
  }
  function hmPick(by, i) { // 房主：谁捡到哪一个
    const G = S && S.game === 'hao' && S.g; if (!G || G.ph !== 'play') return;
    save(st => {
      const g = st.g; if (!g || g.ph !== 'play' || g.seed !== G.seed || !g.ids.includes(by) || (g.dead || {})[by]) return false;
      const k = (g.items || []).findIndex(x => x.i === i); if (k < 0) return false;
      const it = g.items.splice(k, 1)[0]; g.pickK = (g.pickK || 0) + 1; g.picks = (g.picks || []).slice(-9).concat({ k: g.pickK, by, ty: it.ty });
      if (it.ty === 'mask') { g.mask = g.mask || {}; g.mask[by] = Date.now() + HM.MASK_T; }
    });
  }
  function hmGot(ty, now) { // 我捡到了：套用在自己身上
    const d = HM_IT[ty]; if (!d) return;
    if (ty === 'zoom') hm.zoomTo = Math.max(now, hm.zoomTo) + HM.ZOOM_T; else if (ty === 'smoke') hm.smokeLeft++; else if (ty === 'film') hm.photoLeft += 2; else if (ty === 'shoe') hm.shoeTo = Math.max(now, hm.shoeTo) + HM.SHOE_T;
    sfx.coin ? sfx.coin() : sfx.tap(); fx.vib(40); fx.toast(`${d.e} 捡到${d.n}：${d.d}`); hm.got = { at: now, e: d.e };
    const sb = $('#hmSmoke'); if (sb) sb.disabled = hm.smokeLeft < 1; const pb = $('#hmPhotoBtn'); if (pb) { pb.disabled = hm.photoLeft < 1; pb.dataset.n = hm.photoLeft; }
  }
  function hmFire(n) {
    const G = S && S.g; if (!hm || !G || S.game !== 'hao' || G.ph !== 'play' || !hmAlive(G, me.id)) return;
    if (fx.tk('hao:' + G.seed) / 1000 - 3.2 < 0) return;
    const now = Date.now(); if (now < hm.cd) { fx.toast('⏳ 等一下才可以再按'); return; }
    const t = G.ids.find(id => id !== me.id && hmAlive(G, id) && G.num[id] === n);
    if (!t) { hm.cd = now + HM.CD; hm.flash = { at: performance.now(), ok: 0 }; sfx.err(); fx.vib(80); fx.toast(`❌ 没有人是 ${n}（等 3 秒）`); return; }
    sfx.boom(); fx.vib(60); hm.flash = { at: performance.now(), ok: 1 };
    if (role === 'host') hmKill(me.id, n); else bcast({ t: 'hk', by: me.id, n });
  }
  function hmType(k) {
    if (!hm) return;
    if (k === '⌫') hm.typed = hm.typed.slice(0, -1); else if (/^\d$/.test(k)) { hm.typed += k; sfx.tap(); }
    if (hm.typed.length >= 4) { const n = hm.typed.slice(0, 4); hm.typed = ''; hmFire(n); }
    const el = $('#hmTyped'); if (el) el.textContent = (hm.typed + '____').slice(0, 4).split('').join(' ');
  }
  function hmZoom() { const G = S && S.g; if (!hm || !G || !hmAlive(G, me.id)) return; if (!hm.zoom && performance.now() > hm.zoomTo) { fx.toast('🔭 先去地上捡望远镜'); return; } hm.zoom = !hm.zoom; sfx.tap(); const b = $('#hmZoom'); if (b) b.classList.toggle('on', hm.zoom); }
  function hmSmoke() {
    const G = S && S.g; if (!hm || !G || S.game !== 'hao' || !hmAlive(G, me.id) || hm.smokeLeft < 1) return;
    const p = hm.pos[me.id]; hm.smokeLeft--; const s = { x: Math.round(p.x + Math.cos(p.a) * 70), y: Math.round(p.y + Math.sin(p.a) * 70) };
    hm.smokes.push({ ...s, at: performance.now() }); bcast({ t: 'hs', ...s }); sfx.tap(); fx.toast('💨 放烟雾了（7 秒）');
    const b = $('#hmSmoke'); if (b) b.disabled = hm.smokeLeft < 1;
  }
  function hmPhoto() { // 📷 下一格画完就把画面拍下来
    const G = S && S.g; if (!hm || !G || S.game !== 'hao' || !hmAlive(G, me.id) || !hm.r3) return;
    if (hm.photoLeft < 1) { fx.toast('📷 这条命的照片用完了'); return; }
    hm.photoLeft--; hm.snapReq = 1; sfx.tap(); fx.vib(30);
    const b = $('#hmPhotoBtn'); if (b) { b.disabled = hm.photoLeft < 1; b.dataset.n = hm.photoLeft; }
  }
  function hmShowPhoto(url) {
    if (hm.photoEl) hm.photoEl.remove();
    const im = document.createElement('img'); im.className = 'hm-photo'; im.src = url; im.id = 'hmPhoto';
    im.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); im.classList.toggle('big'); };
    hm.photoEl = im; hm.photoAt = performance.now(); hm.flash = { at: performance.now(), ok: 1 };
    const cv = $('#hmcv'); if (cv) cv.appendChild(im);
  }
  // ── 画 ──
  function hmSeenBy(G) { // 现在几个人看得到我的号码
    const p = hm.pos[me.id]; if (!p || !hmAlive(G, me.id) || hmMasked(G, me.id)) return 0;
    return G.ids.filter(o => o !== me.id && hmAlive(G, o) && hm.pos[o] && hmCanRead(hm.pos[o], p, HM.SEE, 0.55)).length;
  }
  function hmHud(ctx, G, el, W, H) {
    const now = performance.now(), alive = hmAlive(G, me.id), inG = G.ids.includes(me.id);
    ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 4; ctx.fillStyle = '#fff'; ctx.textBaseline = 'top';
    if (hm.zoom && alive) { const r = Math.min(W, H) * 0.46; ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.92)'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.moveTo(W / 2 + r, H / 2); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2, true); ctx.fill('evenodd'); ctx.restore(); }
    const left = Math.max(0, Math.ceil(G.dur - Math.max(0, el)));
    ctx.textAlign = 'left'; ctx.font = '800 15px sans-serif'; ctx.fillText(`⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, 10 + nzAt(0), 10);
    if (inG) ctx.fillText(`🔪 ${G.kills[me.id] || 0}  💀 ${G.deaths[me.id] || 0}`, 10 + nzAt(0), 30);
    if (alive) { const fx1 = [], sec = t => Math.ceil(t / 1000); if (hm.zoomTo > now) fx1.push('🔭' + sec(hm.zoomTo - now)); if (hmMasked(G, me.id)) fx1.push('🎭' + sec(myAt(G.mask[me.id], HM.MASK_T) - Date.now())); if (hm.shoeTo > now) fx1.push('👟' + sec(hm.shoeTo - now)); if (fx1.length) { ctx.font = '800 14px sans-serif'; ctx.fillStyle = '#ffe08a'; ctx.fillText(fx1.join('  '), 10 + nzAt(0), 50); ctx.fillStyle = '#fff'; } }
    if (hm.got && now - hm.got.at < 900) { const k = (now - hm.got.at) / 900; ctx.save(); ctx.globalAlpha = 1 - k; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${Math.round(60 + 50 * k)}px sans-serif`; ctx.fillText(hm.got.e, W / 2, H / 2 - 40 - 60 * k); ctx.restore(); }
    ctx.textAlign = 'right'; ctx.font = '700 12px sans-serif';
    hmRank(G).slice(0, 3).forEach((id, i) => { ctx.fillStyle = id === me.id ? '#f6c344' : '#fff'; ctx.fillText(`${i + 1}. ${pname(id)} ${G.kills[id] || 0}`, W - 10 - nzAt(1), 10 + i * 16); });
    ctx.fillStyle = '#fff';
    if (inG) { ctx.textAlign = 'center'; ctx.font = '900 13px sans-serif'; ctx.fillText('你的号码  ? ? ? ?', W / 2, 10); }
    if (alive) {
      if (hmMasked(G, me.id)) { ctx.fillStyle = '#ffe08a'; ctx.font = '800 13px sans-serif'; ctx.fillText('🎭 戴着面具，没人看得到你的号码', W / 2, 30); ctx.fillStyle = '#fff'; }
      const n = hmSeenBy(G); if (n) { ctx.fillStyle = '#ff7675'; ctx.font = '800 13px sans-serif'; ctx.fillText(`👁 ${n} 个人看得到你的号码`, W / 2, 30); ctx.fillStyle = '#fff'; }
      ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 7, H / 2); ctx.lineTo(W / 2 + 7, H / 2); ctx.moveTo(W / 2, H / 2 - 7); ctx.lineTo(W / 2, H / 2 + 7); ctx.stroke(); ctx.shadowBlur = 4;
      if (Date.now() < hm.cd) { const q = (hm.cd - Date.now()) / HM.CD; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(W / 2 - 60, 50, 120, 8); ctx.fillStyle = '#ff5e57'; ctx.fillRect(W / 2 - 60, 50, 120 * q, 8); }
    }
    if (hm.flash && now - hm.flash.at < 220) { ctx.fillStyle = hm.flash.ok ? 'rgba(255,255,255,.35)' : 'rgba(255,60,60,.25)'; ctx.fillRect(0, 0, W, H); }
    if (inG && !alive && G.ph === 'play') {
      ctx.fillStyle = 'rgba(120,0,0,.35)'; ctx.fillRect(0, 0, W, H);
      const f = G.feed && G.feed.to === me.id ? G.feed : null, t = (f ? `💀 ${pname(f.by)} 按了你的 ${f.n}` : '💀 你出局了') + ' · 马上复活';
      ctx.font = '800 15px sans-serif'; const tw = ctx.measureText(t).width + 24; ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(W / 2 - tw / 2, H / 2 - 18, tw, 36); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, W / 2, H / 2);
    }
    if (hm.no3d) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 15px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('这部手机开不了 3D，换 Chrome / Safari 试试', W / 2, H / 2 + 40); }
    if (el < 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 80px sans-serif'; ctx.fillStyle = '#ffe08a'; ctx.fillText(Math.ceil(-el), W / 2, H / 2); }
    ctx.shadowBlur = 0;
  }
  function hmHudCtx(W, H) { const hc = hm.canvas, ctx = hc.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1); if (hc.width !== Math.round(W * dpr) || hc.height !== Math.round(H * dpr)) { hc.width = Math.round(W * dpr); hc.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); return ctx; }
  function hmHudOnly(G, el) { const W = hm.canvas.clientWidth, H = hm.canvas.clientHeight; if (!W || !H) return; const ctx = hmHudCtx(W, H); ctx.fillStyle = '#1b2a3a'; ctx.fillRect(0, 0, W, H); hmHud(ctx, G, el, W, H); }
  function hm3Init() { // 起 3D 小镇
    if (!hm || hm.r3 || hm.no3d || !window.THREE) return;
    const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true }); } catch { hm.no3d = 1; return; }
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    const scene = new T.Scene(), sky = 0xa8d8f0; scene.background = new T.Color(sky); scene.fog = new T.Fog(sky, 1100, 2600);
    const cam = new T.PerspectiveCamera(68, 1, 2, 6000);
    scene.add(new T.HemisphereLight(0xffffff, 0x7a9a62, 1.05)); scene.add(new T.AmbientLight(0xffffff, 0.55)); const sun = new T.DirectionalLight(0xfff4e0, 1.1); sun.position.set(-400, 900, 300); scene.add(sun);
    const L = (c) => new T.MeshLambertMaterial({ color: c });
    const ground = new T.Mesh(new T.PlaneGeometry(HM.HALF * 2 + 400, HM.HALF * 2 + 400), L(0x8cc06a)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const plaza = new T.Mesh(new T.PlaneGeometry(760, 760), L(0xe2d3b0)); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.5; scene.add(plaza);
    const road1 = new T.Mesh(new T.PlaneGeometry(160, HM.HALF * 2), L(0xd8c9a5)); road1.rotation.x = -Math.PI / 2; road1.position.y = 0.4; scene.add(road1);
    const road2 = road1.clone(); road2.rotation.z = Math.PI / 2; scene.add(road2);
    const box = (w, h, d, mat, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); scene.add(m); return m; };
    const crateMat = L(0xc48a4f), crateEdge = new T.LineBasicMaterial({ color: 0x7a4f25 }), winMat = L(0xcfeaff), doorMat = L(0x7a5236);
    for (const w of hm.map.walls) {
      if (w.kind === 'fence') box(w.hw * 2, w.h, w.hh * 2, L(0xe9dfd0), w.x, w.h / 2, w.y);
      else if (w.kind === 'wall') { box(w.hw * 2, w.h, w.hh * 2, L(0xd98e6b), w.x, w.h / 2, w.y); box(w.hw * 2 + 6, 8, w.hh * 2 + 6, L(0xf3e6d6), w.x, w.h + 4, w.y); }
      else if (w.kind === 'house') {
        box(w.hw * 2, w.h, w.hh * 2, L(w.col), w.x, w.h / 2, w.y);
        const roof = new T.Mesh(new T.ConeGeometry(1, 70, 4), L(0x9c4a3b)); roof.rotation.y = Math.PI / 4; roof.scale.set(w.hw * 1.5, 1, w.hh * 1.5); roof.position.set(w.x, w.h + 35, w.y); scene.add(roof);
        const fz = w.y > 0 ? -1 : 1; // 门和窗朝广场
        box(40, 70, 2, doorMat, w.x, 35, w.y + fz * (w.hh + 1));
        for (const ox of [-80, 80]) box(36, 30, 2, winMat, w.x + ox, 95, w.y + fz * (w.hh + 1));
      } else if (w.kind === 'crate') { const m = box(w.hw * 2, w.h, w.hh * 2, crateMat, w.x, w.h / 2, w.y); m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry), crateEdge)); }
      else if (w.kind === 'hedge') box(w.hw * 2, w.h, w.hh * 2, L(0x4f9a4a), w.x, w.h / 2, w.y);
      else if (w.kind === 'fountain') {
        const base = new T.Mesh(new T.CylinderGeometry(62, 66, 34, 24), L(0xc9c3b8)); base.position.set(0, 17, 0); scene.add(base);
        const water = new T.Mesh(new T.CylinderGeometry(54, 54, 2, 24), L(0x5fb6e8)); water.position.set(0, 34, 0); scene.add(water);
        const col = new T.Mesh(new T.CylinderGeometry(8, 10, 70, 12), L(0xc9c3b8)); col.position.set(0, 60, 0); scene.add(col);
      }
    }
    const trunk = L(0x7a5230), leaf = L(0x3e8e41);
    for (const t of hm.map.trees) { const a = new T.Mesh(new T.CylinderGeometry(7, 10, 110, 8), trunk); a.position.set(t.x, 55, t.y); scene.add(a); const b = new T.Mesh(new T.SphereGeometry(50, 12, 9), leaf); b.position.set(t.x, 135, t.y); scene.add(b); }
    renderer.jkSoft().domElement.className = 'cm3d';
    hm.r3 = { renderer, scene, cam, pl: {}, sm: [], W: 0, H: 0, fov: 68, T };
    const cv = $('#hmcv'); if (cv) cv.insertBefore(renderer.domElement, cv.firstChild);
  }
  function hm3Player(id) { // 糖果人：身体是玩家颜色，圆头两只眼睛，额头一块号码牌（只有正面看得到）
    const T = THREE, r3 = hm.r3; let o = r3.pl[id]; if (o) return o;
    const g = new T.Group(), col = new T.Color(pcolor(id)), L = c => new T.MeshLambertMaterial({ color: c });
    const body = new T.Mesh(new T.CylinderGeometry(13, 17, 46, 14), L(col)); body.position.y = 23; g.add(body);
    const head = new T.Mesh(new T.SphereGeometry(17, 18, 14), L(0xf2c9a0)); head.position.y = 64; g.add(head);
    const cap = new T.Mesh(new T.SphereGeometry(17.6, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), L(col.clone().multiplyScalar(0.7))); cap.position.y = 65; cap.rotation.x = -0.35; g.add(cap);
    for (const s of [-6, 6]) { const e = new T.Mesh(new T.SphereGeometry(2.6, 8, 6), new T.MeshBasicMaterial({ color: 0x222222 })); e.position.set(s, 62, 15.5); g.add(e); }
    const pc = document.createElement('canvas'); pc.width = 256; pc.height = 112; const pt = new T.CanvasTexture(pc); pt.colorSpace = T.SRGBColorSpace; pt.anisotropy = 4;
    const plate = new T.Mesh(new T.PlaneGeometry(34, 15), new T.MeshBasicMaterial({ map: pt })); plate.position.set(0, 73, 16.5); g.add(plate); // 只有正面
    const sh = new T.Mesh(new T.CircleGeometry(20, 16), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 1; g.add(sh);
    r3.scene.add(g);
    return (r3.pl[id] = { g, pc, pt, k: '' });
  }
  function hm3Items(G, now) { // 地上的道具：转来转去的图案 + 金色光圈
    const r3 = hm.r3, T = r3.T, it3 = r3.it || (r3.it = {}), tex = r3.itTex || (r3.itTex = {}), live = new Set();
    for (const it of G.items || []) {
      live.add(it.i); let o = it3[it.i];
      if (!o) {
        if (!tex[it.ty]) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,240,180,.9)'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.strokeStyle = '#f6a623'; x.lineWidth = 8; x.stroke(); x.font = '72px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(HM_IT[it.ty] ? HM_IT[it.ty].e : '?', 64, 70); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; tex[it.ty] = t; }
        const sp = new T.Sprite(new T.SpriteMaterial({ map: tex[it.ty], depthWrite: false })); sp.scale.set(34, 34, 1);
        const ring = new T.Mesh(new T.RingGeometry(16, 24, 24), new T.MeshBasicMaterial({ color: 0xffd43b, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2;
        const grp = new T.Group(); grp.add(sp); grp.add(ring); grp.position.set(it.x, 0, it.y); r3.scene.add(grp); o = it3[it.i] = { grp, sp, ring };
      }
      const b = Math.sin(now / 300 + it.i); o.sp.position.y = 30 + b * 5; o.ring.position.y = 1.5; o.ring.scale.setScalar(1 + 0.15 * b);
    }
    for (const k of Object.keys(it3)) if (!live.has(+k)) { r3.scene.remove(it3[k].grp); it3[k].sp.material.dispose(); it3[k].ring.geometry.dispose(); delete it3[k]; }
  }
  function hm3Plate(o, n) {
    if (o.k === n) return; o.k = n; const c = o.pc.getContext('2d');
    c.fillStyle = '#222'; c.fillRect(0, 0, 256, 112); c.fillStyle = '#fffdf3'; c.fillRect(6, 6, 244, 100);
    c.fillStyle = '#111'; c.font = n.length < 3 ? '80px sans-serif' : '900 84px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 128, 60); o.pt.needsUpdate = true;
  }
  function hm3Draw(G, el, now) {
    const r3 = hm.r3, cv = r3.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (r3.W !== W || r3.H !== H) { r3.W = W; r3.H = H; r3.renderer.setSize(W, H, false); r3.cam.aspect = W / H; r3.cam.updateProjectionMatrix(); }
    const alive = hmAlive(G, me.id), p = hm.pos[me.id], fov = hm.zoom ? 20 : 68;
    if (r3.fov !== fov) { r3.fov = fov; r3.cam.fov = fov; r3.cam.updateProjectionMatrix(); }
    if (alive && p) { r3.cam.position.set(p.x, HM.EYE, p.y); r3.cam.lookAt(p.x + Math.cos(p.a) * 100, HM.EYE - 4, p.y + Math.sin(p.a) * 100); }
    else { const t = now / 9000; r3.cam.position.set(Math.cos(t) * 1150, 950, Math.sin(t) * 1150); r3.cam.lookAt(0, 0, 0); } // 死了 / 旁观：天上转圈看全场
    const shown = new Set();
    for (const id of G.ids) {
      const q = hm.pos[id]; if (!q || !hmAlive(G, id) || (id === me.id && alive)) continue;
      const o = hm3Player(id); shown.add(id); o.g.visible = true; o.g.position.set(q.x, 0, q.y); o.g.rotation.y = Math.PI / 2 - q.a; hm3Plate(o, hmMasked(G, id) ? '🎭' : G.num[id]);
    }
    for (const [id, o] of Object.entries(r3.pl)) if (!shown.has(id)) o.g.visible = false;
    hm3Items(G, now);
    const T = r3.T; // 烟雾：一团灰球，越来越大，最后变淡
    for (const s of hm.smokes) if (!s.m) { const grp = new T.Group(), mat = new T.MeshLambertMaterial({ color: 0xd9dde2, transparent: true, opacity: 0.94 }); for (let i = 0; i < 7; i++) { const b = new T.Mesh(new T.SphereGeometry(55 + Math.random() * 25, 10, 8), mat); b.position.set((Math.random() - 0.5) * 120, 40 + Math.random() * 60, (Math.random() - 0.5) * 120); grp.add(b); } grp.position.set(s.x, 0, s.y); r3.scene.add(grp); s.m = grp; s.mat = mat; r3.sm.push(s); }
    r3.sm = r3.sm.filter(s => { const age = now - s.at; if (age > HM.SMOKE + 800) { r3.scene.remove(s.m); return false; } const k = Math.min(1, age / 500); s.m.scale.set(k, k, k); s.mat.opacity = age > HM.SMOKE ? Math.max(0, 0.94 * (1 - (age - HM.SMOKE) / 800)) : 0.94; return true; });
    r3.renderer.render(r3.scene, r3.cam);
    if (hm.snapReq) { hm.snapReq = 0; try { hmShowPhoto(r3.renderer.domElement.toDataURL('image/jpeg', 0.85)); } catch {} } // 同一格读，不用 preserveDrawingBuffer
    hudDraw(hm.canvas, W, H, Math.min(2, window.devicePixelRatio || 1), h => hmHud(h, G, el, W, H));
  }
  GAMES.hao = {
    icon: '🔢', name: '头顶号码', sub: '3D 小镇，看到四位数就按',
    how: '每个人额头上有一个四位数号码，自己看不到自己的。在 3D 小镇里走（左边摇杆走、在画面上拖可以转头），看到别人的号码就在键盘按那四个数字，他马上出局，3 秒后换新号码复活。按错要等 3 秒。号码只有从正面看得到：背对别人、躲在墙和箱子后面、丢 💨 烟雾弹都可以保护自己；画面上出现「👁 有人看得到你」就要快跑。地上会出现发光的道具，走过去就捡到：🔭 望远镜（25 秒，躲在远处偷看号码）、💨 多一颗烟雾弹、📷 多 2 张照片、🎭 面具（10 秒别人看不到你的号码）、👟 跑鞋（10 秒跑快一点）。📷 拍照把画面留下来，照片点一下放大慢慢看（每条命 3 张）。3 分钟内杀最多的赢，先 7 杀直接赢。',
    tags: ['对战', '派对'], color: '#0fb9b1', min: 1, max: 12, chips: false, full: true, fresh: 3,
    settings() { return '<p class="hint">3 分钟一局，先 7 杀直接赢。人不够电脑会补到 4 个。电脑：WASD 走、方向键 / Q E 转头、数字键按号码、Z 望远镜、C 拍照、F 烟雾。</p>'; },
    start(st, ids) {
      ids = ids.slice(); let k = 0;
      while (ids.length < 4) { const id = 'bot' + Math.random().toString(36).slice(2, 9); ids.push(id); st.players.push({ id, name: '电脑 ' + ++k, chips: st.startChips || 100, bot: true }); }
      const g = { ids, seed: Math.floor(Math.random() * 1e9), ph: 'play', dur: 180, goal: 7, num: {}, dead: {}, kills: {}, deaths: {}, life: {}, feed: null, rank: [], why: '' };
      ids.forEach(id => { g.num[id] = hmNewNum(g); });
      g.items = []; g.picks = []; g.mask = {}; const map = hmMap(g.seed), rnd = cmRng(g.seed + 5); for (let i = 0; i < HM.ITEMS; i++) hmNewItem(g, map, rnd);
      return g;
    },
    view: st => st.g, stop: hmStop,
    onMsg(m) {
      if (!hm) return;
      if (m.t === 'hm') { if (m.id === me.id || (role === 'host' && isBot(m.id))) return; const q = hm.pos[m.id] || (hm.pos[m.id] = { x: +m.x || 0, y: +m.y || 0, a: +m.a || 0 }); q.tx = +m.x || 0; q.ty = +m.y || 0; q.ta = +m.a || 0; if (Math.hypot(q.tx - q.x, q.ty - q.y) > 300) { q.x = q.tx; q.y = q.ty; q.a = q.ta; } }
      else if (m.t === 'hk' && role === 'host') { if (typeof m.n === 'string' && /^\d{4}$/.test(m.n)) hmKill(m.by, m.n); }
      else if (m.t === 'hpk' && role === 'host') { if (typeof m.by === 'string' && Number.isFinite(+m.i)) hmPick(m.by, +m.i); }
      else if (m.t === 'hs') hm.smokes.push({ x: +m.x || 0, y: +m.y || 0, at: performance.now() });
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over', alive = inG && !(g.dead || {})[V.you];
      const end = done ? `<div class="endcard"><h3>🏆 ${esc(pname(g.rank[0]))} 赢了</h3><div class="sub">${g.why === 'goal' ? '先拿到 7 杀' : '3 分钟到，杀最多'}</div>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}"><span class="rk">${i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><span class="cm-kn">🔪 ${g.kills[id] || 0} · 💀 ${g.deaths[id] || 0}</span></div>`).join('')}<div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="hmAgain">再来一局</button><button class="btn" id="hmLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'], typed = hm && hm.key === V.gid + ':' + g.seed ? hm.typed : '';
      return {
        html: `<div class="cv" id="hmcv">${end}${alive && !done ? `<button class="hm-smoke" id="hmSmoke" ${hm && hm.smokeLeft < 1 ? 'disabled' : ''}>💨</button><button class="hm-smoke hm-cam" id="hmPhotoBtn" data-n="${hm ? hm.photoLeft : HM.PHOTOS}" ${hm && hm.photoLeft < 1 ? 'disabled' : ''}>📷</button>` : ''}</div>${inG && !done ? `<div class="ft-pad cm-pad"><div class="ft-joy" id="hmJoy"><div class="ft-ring"></div><b id="hmKnob"></b><small>摇杆走路 · 画面上拖转头</small></div><div class="cm-keys"><div class="cm-typed" id="hmTyped">${(typed + '____').slice(0, 4).split('').join(' ')}</div><div class="cm-grid">${keys.map(k => `<button class="cm-k" data-hk="${k}">${k}</button>`).join('')}<button class="cm-k cm-cam ${hm && hm.zoom ? 'on' : ''} ${!hm || performance.now() > hm.zoomTo ? 'dis' : ''}" id="hmZoom">🔭</button></div></div></div>` : ''}`,
        bind() {
          const s = hmSetup(V), cv = $('#hmcv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); }
          if (!s.r3 && !s.no3d && !s.ask3) { s.ask3 = 1; const k = s.key; cmLoad3().then(ok => { if (hm && hm.key === k) { if (ok) hm3Init(); else hm.no3d = 1; } }); }
          on('hmAgain', lobby.start); on('hmLobby', lobby.toLobby);
          const joy = $('#hmJoy'); if (joy) { const mv = e => { const b = joy.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, 38 / (d || 1)), kn = $('#hmKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; s.joy = d > 8 ? { x: dx / Math.max(d, 38), y: dy / Math.max(d, 38) } : null; }; joy.onpointerdown = e => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} joy.classList.add('on'); mv(e); }; joy.onpointermove = e => { if (joy.classList.contains('on')) mv(e); }; joy.onpointerup = joy.onpointercancel = joy.onlostpointercapture = () => { joy.classList.remove('on'); s.joy = null; const kn = $('#hmKnob'); if (kn) kn.style.transform = ''; }; }
          $$('[data-hk]').forEach(b => (b.onpointerdown = e => { e.preventDefault(); hmType(b.dataset.hk); }));
          const zb = $('#hmZoom'); if (zb) zb.onpointerdown = e => { e.preventDefault(); hmZoom(); };
          const sb = $('#hmSmoke'); if (sb) sb.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); hmSmoke(); };
          const pb = $('#hmPhotoBtn'); if (pb) pb.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); hmPhoto(); };
          if (cv && s.photoEl) cv.appendChild(s.photoEl);
          if (cv && alive && !done) { // 在画面上拖 = 转头
            let lx = null, pid = null;
            cv.onpointerdown = e => { if (e.target.closest('button')) return; pid = e.pointerId; lx = e.clientX; try { cv.setPointerCapture(pid); } catch {} };
            cv.onpointermove = e => { if (e.pointerId !== pid || lx == null || !hm) return; const p = hm.pos[me.id]; if (p) p.a = hmWrap(p.a + (e.clientX - lx) * (hm.zoom ? 0.0016 : 0.0065)); lx = e.clientX; };
            cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId === pid) { lx = null; pid = null; } };
          }
          if (g.feed && fx.once('hmf:' + g.seed + ':' + g.feed.k)) { const f = g.feed; if (f.to === V.you) { sfx.die(); fx.vib(300); fx.toast(`💀 ${pname(f.by)} 按了你的号码 ${f.n}`); } else if (f.by === V.you) { sfx.hit(); fx.toast(`🔪 你按中 ${pname(f.to)}（${f.n}）`); } else fx.toast(`🔪 ${pname(f.by)} 按中 ${pname(f.to)}`); }
          if (done && fx.once('hmdone:' + g.seed)) g.rank[0] === V.you ? (sfx.big(), fx.confetti()) : sfx.lose();
        },
      };
    },
  };
