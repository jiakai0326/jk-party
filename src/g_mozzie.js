  // ═════════ 🦟 脸上有蚊子（2026-12-25 加）═════════
  // 2–8 个人合作过夜：蚊子停在你脸上，你自己的手机看不到，朋友的手机才看得到 → 大家喊「小明！鼻子！」，小明在自己脸上打那里。
  //  · 🦟 蚊子：打对地方才算；打错 = 白打自己一巴掌，蚊子飞去别的地方。时间到没打到 = 咬一个包，全队扣一条命。
  //  · 🐝 蜜蜂：不可以动（打 / 摇就被叮，扣命），等它自己飞走。  · 🪰 小飞虫：要摇手机（或按「摇」）甩掉，打没有用。
  //  · 5 关 = 一个晚上：蚊子 → 蜜蜂 → 小飞虫 + 会换位置的蚊子 → 镜子（左右相反）→ 停电（每张脸只有几个人看得到）。撑到天亮就赢。
  // 谁说了算：房主。每个人只送「我打了哪里 / 摇了几下」（'mzh'），房主判、写进 st.g；画面、声音每部手机照 g.ev（最后几件事）自己放。
  // 电脑听不到人喊：点电脑的脸 = 帮它打。只剩一个真人的时候，电脑或阿婆会用对话框喊给他听。
  const MZ = {
    FLY: 900, GRACE: 700, CD: 900, SHK: 7, BEE: 3200, INTRO: 3600, INTRO1: 6500, CLEAR: 2600, TICK: 150,
    // c = 同时几张脸有东西（几分之几的人），t = 多久咬到（毫秒），n = 每「同时一张」要打几只，w = [蚊子, 蜜蜂, 小飞虫]，hop = 蚊子自己换位置的机会
    ST: [null,
      { t: 9500, c: 0.34, n: 6, w: [1, 0, 0], hop: 0, tm: '晚上 9 点', new: 'm', h: '脸上停了蚊子', s: '自己看不到 → 听朋友喊 → 打自己的脸' },
      { t: 8200, c: 0.5, n: 6.5, w: [0.62, 0.38, 0], hop: 0, tm: '晚上 11 点', new: 'b', h: '蜜蜂来了', s: '是蜜蜂就不要动！一打就被叮' },
      { t: 7600, c: 0.55, n: 7, w: [0.5, 0.18, 0.32], hop: 0.4, tm: '半夜 1 点', new: 'f', h: '一群小飞虫', s: '打不到的，快摇手机甩掉！' },
      { t: 7400, c: 0.6, n: 7, w: [0.62, 0.2, 0.18], hop: 0.35, tm: '半夜 3 点', new: 'x', h: '你在照镜子', s: '自己的脸左右相反！别打错边' },
      { t: 7200, c: 0.7, n: 7.5, w: [0.56, 0.2, 0.24], hop: 0.45, tm: '早上 5 点', new: 'd', h: '停电了', s: '一张脸只有几个人看得到，快问是谁看到' },
    ],
    // 脸上的位置：以头的高度当 1，下巴中间是 (0,0)，x 往画面右边、y 往上
    Z: [{ n: '额头', x: 0, y: 0.8 }, { n: '鼻子', x: 0, y: 0.33 }, { n: '左脸', x: -0.38, y: 0.27 }, { n: '右脸', x: 0.38, y: 0.27 }, { n: '下巴', x: 0, y: 0.03 }, { n: '左眼', x: -0.22, y: 0.52 }, { n: '右眼', x: 0.22, y: 0.52 }],
  };
  const mzZs = s => (s >= 3 ? 7 : 5); // 前两关只有 5 个地方
  const mzPickZ = (s, not) => { const l = MZ.Z.map((_, i) => i).filter(i => i < mzZs(s) && i !== not); return l[Math.floor(Math.random() * l.length)]; };
  const mzZone = (b, age) => (b.h && age > b.f + b.h ? b.z2 : b.z);
  const mzSees = (g, viewer, face) => { if (viewer === face) return false; const l = g.see && g.see[face]; if (!l) return true; const a = l.filter(id => !coGone(g, id)); return !a.length || a.includes(viewer); };
  const mzFaces = g => g.ids.filter(id => isBot(id) || !coGone(g, id));
  const mzTeach = '左、右 = 看着画面的左边、右边';

  function mzSetup(g) {
    const s = MZ.ST[g.stage], F = mzFaces(g), hs = coAct(g), c = clamp(Math.round(F.length * s.c), 1, F.length);
    g.c = c; g.got = 0; g.need = Math.round(s.n * c); g.bugs = {}; g.ev = []; g.win = 0; g.sp = 0; g.shown = 0; g.in = g.stage === 1 && !g.try ? MZ.INTRO1 : MZ.INTRO; g.st0 = Date.now() + g.in; g.tl = 9999; g.see = null; g.mk = g.mk || {}; g.tot = g.tot || {};
    if (g.stage === 5 && hs.length >= 3) { g.see = {}; const k = Math.ceil((hs.length - 1) / 2), o = shuffle(hs); F.forEach((id, i) => { const v = o.filter(x => x !== id); g.see[id] = Array.from({ length: k }, (_, j) => v[(i + j) % v.length]); }); } // 停电：平均分，每张脸一半的人看得到
  }
  const mzAdd = (g, id, k) => { const t = g.tot[id] = g.tot[id] || [0, 0, 0]; t[k]++; }; // [打中, 白打, 中招]
  function mzStep(st, q, hits, now) { // 裁判：回传有没有变。只有房主跑
    const s = MZ.ST[q.stage]; let ch = false;
    const ev = (k, id, z) => { q.en = (q.en || 0) + 1; q.ev.push({ n: q.en, k, id, z }); if (q.ev.length > 10) q.ev.shift(); ch = true; };
    const good = (k, id, z) => { delete q.bugs[id]; q.got++; mzAdd(q, id, 0); if (!isBot(id)) q.okBy[id] = (q.okBy[id] || 0) + 1; ev(k, id, z); };
    const hurt = (k, id, z) => { delete q.bugs[id]; mzAdd(q, id, 2); const m = q.mk[id] = q.mk[id] || []; m.push([z, k === 'fdirt' ? 'f' : k === 'sting' ? 'b' : 'm']); if (m.length > 7) m.shift(); ev(k, id, z); coHurt(st, q, id); if (q.ph === 'over') q.at = now; };
    for (const id in q.bugs) if (!isBot(id) && coGone(q, id)) { delete q.bugs[id]; ch = true; } // 他不在了：不要算在大家头上
    for (const h of hits) {
      if (q.ph !== 'run') break; const b = q.bugs[h.id]; if (!b || b.n !== h.n || b.m !== h.m) { if (h.z >= 0 && !h.re) mzAdd(q, h.id, 1); continue; }
      const age = now - b.t;
      if (h.z < 0) { // 摇
        b.s = (b.s || 0) + clamp(h.c | 0, 0, 6); ch = true;
        if (b.k === 'f' && b.s >= MZ.SHK) good('shoo', h.id, b.z); else if (b.k === 'b' && age > b.f * 0.6 && b.s >= 3) hurt('sting', h.id, b.z);
      } else if (b.k === 'b') { if (age > b.f * 0.6) hurt('sting', h.id, b.z); }
      else if (b.k === 'f') { mzAdd(q, h.id, 1); ch = true; }
      else if (h.z === mzZone(b, age) || h.z === mzZone(b, age - 900)) good('kill', h.id, h.z);
      else { mzAdd(q, h.id, 1); const left = b.f + b.d - age; b.z = mzPickZ(q.stage, h.z); b.h = 0; b.m++; b.f = 650; b.d = Math.max(3400, left + 300); b.t = now; ev('miss', h.id, h.z); }
    }
    if (q.ph === 'run') for (const id in q.bugs) {
      const b = q.bugs[id], age = now - b.t; if (age < b.f + b.d + (b.k === 'b' ? 0 : MZ.GRACE)) continue;
      if (b.k === 'b') good('bye', id, b.z); else hurt(b.k === 'f' ? 'fdirt' : 'bite', id, mzZone(b, age)); if (q.ph !== 'run') break;
    }
    if (q.ph === 'run' && q.got >= q.need) { coClear(st, q, 'mozzie'); q.at = now; q.bugs = {}; if (q.stage >= 5) { q.ph = 'over'; q.why = 'win'; q.win = 1; } return true; }
    if (q.ph !== 'run') { q.bugs = {}; return true; }
    const F = mzFaces(q), on = Object.keys(q.bugs).length, c = Math.min(q.c, F.length);
    if (on < c && q.got + on < q.need && now >= (q.sp || 0)) {
      const free = F.filter(id => !q.bugs[id]), pool = free.filter(id => id !== q.lastF), l = pool.length ? pool : free, w = l.map(id => (isBot(id) ? 0.55 : 1) / (1 + 0.6 * ((q.cnt || {})[id] || 0))); // 越少轮到的人越先轮到
      let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while (i < l.length - 1 && (r -= w[i]) > 0) i++;
      const id = l[i], n = q.bn = (q.bn || 0) + 1; let k = 'm', x = Math.random(); if (x > s.w[0]) k = x > s.w[0] + s.w[1] ? 'f' : 'b';
      if (q.stage <= 3 && s.new !== 'm' && !q.shown) k = s.new; q.shown = 1; // 新的虫第一只就出来
      const z = mzPickZ(q.stage), b = { n, m: 0, k, z, t: now, f: MZ.FLY, d: k === 'b' ? MZ.BEE : s.t };
      if (k === 'm' && Math.random() < s.hop) { b.h = Math.round(b.d * (0.3 + Math.random() * 0.2)); b.z2 = mzPickZ(q.stage, z); }
      q.bugs[id] = b; q.lastF = id; q.cnt = q.cnt || {}; q.cnt[id] = (q.cnt[id] || 0) + 1; q.sp = now + 700 + Math.random() * 700; ch = true;
    }
    return ch;
  }

  let mz = null; // 这部手机自己的东西
  const mzG = () => coS('mozzie');
  function mzInit(V) {
    const key = 'mozzie:' + V.gid; if (mz && mz.key === key && co && co.key === key) return mz;
    if (typeof AWAY !== 'undefined' && !AWAY.mozzie) { AWAY.mozzie = awCo((st, g, gone) => { for (const id in g.bugs) if (gone(id)) delete g.bugs[id]; if (g.see) for (const id of coAct(g)) if (!g.see[id]) g.see = null; }); AWAY_FAST.mozzie = 6; AWAY_DUE_CO.mozzie = awCoDue; } // 有人断线：6 秒就不等他，回来 2 秒接回去
    const c = document.createElement('canvas'); c.id = 'mzCv'; mz = { key, cv: c, fa: {}, pend: [], hits: [], parts: [], seen: {}, dirty: 1, shk: 0 };
    c.addEventListener('pointerdown', mzDown); coInit('mozzie', V, MZ.TICK, mzTick, mzFrame); return mz;
  }
  function mzStop() { if (co && co.gk === 'mozzie') coStop(); if (mz) { mz.cv.width = mz.cv.height = 1; mz.cv.remove(); mz = null; } }
  const mzFa = id => mz.fa[id] || (mz.fa[id] = { sl: -9e9, z: 0, sh: -9e9, mood: null, mu: 0, red: [] });
  const mzNow = g => Date.now() + g.st0 - myAt(g.st0, g.in); // 虫的时间都是房主写的：换了房主，新房主的时钟差多少就补多少，虫不会一下子全部过期或永远不走
  const mzWait = g => Math.min(g.st0 - Date.now(), g.in - fx.t(`${mz.key}:${g.stage}:${g.try}:in`)); // 开场说明还有几毫秒（手机的时钟不准也不会一直等）
  const mzT = (g, b) => fx.t(`${mz.key}:${g.stage}:${g.try}:b${b.n}:${b.m}`); // 我这部手机看到它多久了

  // ── 动作：打、摇 ──
  function mzSend(o) { const m = { t: 'mzh', by: me.id, ...o }; if (role === 'host') { mz.hits.push(o); } if (!o.re || role !== 'host') bcast(m); }
  function mzSlap(id, z) {
    const g = mzG(), now = performance.now(); if (!g || g.ph !== 'run' || mzWait(g) > 0) return; const f = mzFa(id);
    if (now < (f.cd || 0)) return; const b = g.bugs[id], hid = b && mz.pred && mz.pred[b.n + ':' + b.m];
    mzAnimSlap(id, z); fx.vib(25); const o = { id, z, n: b && !hid ? b.n : 0, m: b && !hid ? b.m : 0 }; let ok = false;
    if (b && !hid && b.k === 'm') { const a = mzT(g, b); ok = z === mzZone(b, a) || z === mzZone(b, a - 900); if (ok) { mz.pred = mz.pred || {}; mz.pred[b.n + ':' + b.m] = 1; mz.pend.push({ o, at: now, k: 0 }); mzSplat(id, z, b); } }
    f.cd = now + (ok ? 260 : MZ.CD); if (!ok) { f.mood = 'angry'; f.mu = now + 800; f.red.push({ z, at: now }); if (f.red.length > 3) f.red.shift(); }
    mzSend(o);
  }
  function mzShake(id = me.id, c = 1) {
    const g = mzG(); if (!mz || !g || g.ph !== 'run' || mzWait(g) > 0 || !g.ids.includes(id)) return; const now = performance.now(), f = mzFa(id); f.sh = now; mz.dirty = 1;
    const b = g.bugs[id]; f.shc = (f.shc || 0) + c; f.shb = b ? b.n : 0; if (now - (mz.shs || 0) > 120) { mz.shs = now; sfx.whoosh(); fx.vib(15); }
  }
  function mzDown(e) {
    const g = mzG(), L = mz && mz.L; if (!g || !L || g.ph !== 'run') return; e.preventDefault(); const r = mz.cv.getBoundingClientRect(), x = (e.clientX - r.left) * L.W / (r.width || 1), y = (e.clientY - r.top) * L.H / (r.height || 1);
    const near = (cx, cy, H, flip) => { let best = -1, bd = 0.3; for (let i = 0; i < 7; i++) { if (i >= mzZs(g.stage)) break; const z = MZ.Z[i], d = Math.hypot((x - cx) / H - (flip ? -z.x : z.x), (cy - y) / H - z.y); if (d < bd) { bd = d; best = i; } } return best; };
    if (L.me) { const z = near(L.me.x, L.me.y, L.me.H, g.stage === 4); if (z >= 0) return mzSlap(me.id, z); }
    for (const p of L.p) { const z = near(p.x, p.y, p.H * 1.1); if (z < 0) continue; if (isBot(p.id)) { const b = g.bugs[p.id]; if (b && b.k === 'f') { mzShake(p.id, 2); return; } return mzSlap(p.id, z); } if (!mz.told || performance.now() - mz.told > 7000) { mz.told = performance.now(); fx.toast(`按他的脸没有用，用喊的：「${pname(p.id)}！…」`); } return; }
  }
  // ── 特效 ──
  function mzAnimSlap(id, z) { const f = mzFa(id); f.sl = performance.now(); f.z = z; mz.dirty = 1; if (id === me.id || isBot(id)) sfx.gPunch(1); else sfx.gPunch(0.45); mzClap(id === me.id ? 0.5 : 0.22); }
  function mzClap(v) { const b = sfx.bus(); if (!b) return; const c = b.c, t = c.currentTime, n = Math.floor(c.sampleRate * 0.07), bf = mz.clap || (mz.clap = c.createBuffer(1, n, c.sampleRate)); if (!mz.clapOk) { const d = bf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); mz.clapOk = 1; } const s = c.createBufferSource(), g = c.createGain(); s.buffer = bf; g.gain.value = v; s.connect(g); g.connect(b.out); s.start(t); }
  function mzBuzz(v, d = 0.5) { // 嗡——（只在自己脸上有东西时响，三种虫声音一样，要问人才知道是什么）
    const b = sfx.bus(); if (!b) return; const c = b.c, t = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(540, t); o.frequency.linearRampToValueAtTime(660, t + d * 0.5); o.frequency.linearRampToValueAtTime(520, t + d);
    l.frequency.value = 27; lg.gain.value = 38; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.08); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(b.out); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d); }
  const mzPos = id => { const L = mz.L; return !L ? null : L.me && id === me.id ? L.me : L.p.find(p => p.id === id) || null; };
  function mzAt(id, z) { const p = mzPos(id), g = mzG(); if (!p) return null; const f = id === me.id && g && g.stage === 4 && g.ph === 'run' ? -1 : 1; return { x: p.x + MZ.Z[z].x * p.H * f, y: p.y - MZ.Z[z].y * p.H, H: p.H }; }
  function mzSplat(id, z, b) { const a = mzAt(id, z), f = mzFa(id), now = performance.now(); f.mood = 'happy'; f.mu = now + 1100; f.spl = now; if (a) { mz.parts.push({ k: 'hit', x: a.x, y: a.y, r: a.H * 0.42, at: now, d: 380 }, { k: 'dead', x: a.x, y: a.y, r: a.H * 0.17, at: now, d: 900 }, { k: 'txt', t: '打到了！', x: a.x, y: a.y - a.H * 0.3, r: Math.max(17, a.H * 0.16), at: now, d: 900, c: '#8dffb0' }); } sfx.ok(); mz.dirty = 1; }
  function mzEvent(g, e) {
    const now = performance.now(), f = mzFa(e.id), a = mzAt(e.id, e.z), mine = e.id === me.id, say = (t, c, d = 1300) => { if (a) mz.parts.push({ k: 'txt', t, x: a.x, y: a.y - a.H * 0.35, r: Math.max(17, a.H * 0.17), at: now, d, c }); }; mz.dirty = 1;
    const mood = (m, d) => { f.mood = m; f.mu = now + d; };
    if (e.k === 'kill') { if (now - (f.spl || -9e9) > 2500) mzSplat(e.id, e.z); }
    else if (e.k === 'shoo') { mood('happy', 1100); if (a) mz.parts.push({ k: 'puff', x: a.x, y: a.y, r: a.H * 0.5, at: now, d: 500 }); say('甩掉了！', '#8dffb0'); sfx.ok(); }
    else if (e.k === 'bye') { mood('happy', 1100); say(mine ? '是蜜蜂，忍住了！' : '忍住了！', '#8dffb0'); if (a) mz.parts.push({ k: 'bee', x: a.x, y: a.y, r: a.H * 0.2, at: now, d: 900 }); sfx.ok(); }
    else if (e.k === 'miss') { if (!mine) { f.red.push({ z: e.z, at: now }); mood('angry', 800); } say('打错！', '#ffd36a', 900); }
    else { mood(e.k === 'sting' ? 'ko' : 'hurt', 1900); say(e.k === 'sting' ? '是蜜蜂啦！！' : e.k === 'fdirt' ? '吃到虫了…' : '被咬了！', '#ff8f8f', 1500); if (a) mz.parts.push({ k: 'hit', x: a.x, y: a.y, r: a.H * 0.5, at: now, d: 420, c: '#ff6b5a' }); sfx.err(); sfx.die(); if (mine) { fx.flash(); fx.vib([80, 50, 80]); } fx.shake(); }
  }

  // ── 小时钟：房主判、大家送摇的次数、补送 ──
  function mzTick(g) {
    if (!mz) return; const now = mzNow(g), pn = performance.now(); mzHud(g);
    for (const id in mz.fa) { const f = mz.fa[id]; if (f.shc && pn - (f.shAt || 0) > 260) { f.shAt = pn; const b = g.bugs && g.bugs[id]; if (b && f.shb === b.n) mzSend({ id, z: -1, c: Math.min(6, f.shc), n: b.n, m: b.m }); else bcast({ t: 'mzh', by: me.id, id, z: -1, c: 0, n: 0, m: 0 }); f.shc = 0; } }
    mz.pend = mz.pend.filter(p => { const b = g.ph === 'run' && g.bugs[p.o.id]; if (!b || b.n !== p.o.n || b.m !== p.o.m) return false; if (pn - p.at > 900) { p.at = pn; if (++p.k > 3) { delete mz.pred[b.n + ':' + b.m]; return false; } mzSend({ ...p.o, re: 1 }); } return true; }); // 那一下没送到：再送
    if (g.ph === 'run' && mzWait(g) <= 0) { const b = g.bugs[me.id]; if (b && !(mz.pred || {})[b.n + ':' + b.m] && mzT(g, b) > 350 && pn - (mz.bz || 0) > 1050) { mz.bz = pn; mzBuzz(0.09, 0.6); } mzHelp(g); }
    if (role !== 'host' || busy) return;
    if (g.ph === 'clear') { if (now - g.at > MZ.CLEAR) { const s = g.stage; save(st => { const q = st.g; if (st.game !== 'mozzie' || q.ph !== 'clear' || q.stage !== s) return false; q.stage++; q.lives = q.L; q.try = 0; mzSetup(q); q.ph = 'run'; }); } return; }
    if (g.ph !== 'run' || now < g.st0) { mz.hits.length = 0; return; }
    const t = g; let due = mz.hits.some(h => h.n); // 有事才写
    if (!due) due = Object.entries(t.bugs).some(([id, b]) => now - b.t >= b.f + b.d + (b.k === 'b' ? 0 : MZ.GRACE) || (!isBot(id) && coGone(t, id))) || t.got >= t.need;
    if (!due) { const on = Object.keys(t.bugs).length; due = on < Math.min(t.c, mzFaces(t).length) && t.got + on < t.need && now >= (t.sp || 0); }
    if (mz.hits.length > 40) mz.hits.splice(0, 20);
    if (due) { const s = g.stage, tr = g.try, hits = mz.hits.splice(0); save(st => { const q = st.g; if (st.game !== 'mozzie' || q.ph !== 'run' || q.stage !== s || q.try !== tr) return false; return mzStep(st, q, hits, mzNow(q)) ? undefined : false; }).then(ok => { if (ok === false && mz && hits.length) hits.filter(h => h.n && !h.tr).forEach(h => mz.hits.push({ ...h, tr: 1 })); }); }
  }
  function mzHelp(g) { // 没有别的真人看得到我：电脑 / 阿婆喊
    const b = g.bugs[me.id]; if (!b || coAct(g).some(id => id !== me.id && mzSees(g, id, me.id))) { mz.say = null; return; }
    const a = mzT(g, b), wait = b.f + 500; if (a < wait || (mz.pred || {})[b.n + ':' + b.m]) { mz.say = null; return; }
    const who = g.ids.find(id => isBot(id)) || null, t = b.k === 'b' ? '别动！是蜜蜂！' : b.k === 'f' ? '好多小飞虫！快摇！' : MZ.Z[mzZone(b, a)].n + '！' + MZ.Z[mzZone(b, a)].n + '！';
    if (!mz.say || mz.say.t !== t || mz.say.n !== b.n) { mz.say = { who, t, n: b.n, at: performance.now() }; sfx.pop(); mz.dirty = 1; }
  }
  function mzHud(g) {
    const s = `${g.lives}/${g.L}/${g.got}/${g.need}/${g.stage}`; if (mz.hud === s && $('#mzLv') && $('#mzLv').childElementCount) return; const l = $('#mzLv'), p = $('#mzPg'); if (!l || !p) return;
    if (mz.lv != null && g.lives < mz.lv) l.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 350 }); mz.lv = g.lives; mz.hud = s;
    l.innerHTML = Array.from({ length: g.L }, (_, i) => `<i class="${i < g.lives ? '' : 'x'}"></i>`).join(''); p.firstElementChild.style.width = Math.round(g.got / g.need * 100) + '%'; p.lastElementChild.textContent = `${g.got} / ${g.need}`;
  }

  // ── 画虫（全部自己画，不用表情符号）：s = 大小，full = 吸饱多少 0..1，t = 秒 ──
  const mzWing = (x, a, b, w, h, rot, al = 0.75) => { x.save(); x.globalAlpha *= al; bgkE(x, '#dff3ff', a, b, w, h, BGK_INK, 1.6, rot); x.restore(); };
  function mzMos(x, a, b, s, t, full = 0, fly = 0, face = 1) {
    x.save(); x.translate(a, b); x.scale(face * s / 20, s / 20); if (full > 0.75) x.translate(Math.sin(t * 60) * 0.8, 0); const fl = Math.sin(t * (fly ? 90 : 9)) * (fly ? 0.7 : 0.12);
    x.strokeStyle = BGK_INK; x.lineWidth = 1.9; for (const [p, q] of [[-9, 15], [-3, 17], [4, 16], [10, 13]]) { const k = fly ? 0.7 : 1; x.beginPath(); x.moveTo(p * 0.4, 1); x.lineTo(p, 7 * k); x.lineTo(p * 1.35, q * k); x.stroke(); } // 脚
    const R = 6 + full * 6.5, L = 11 + full * 5; // 肚子越吸越大、越红
    bgkE(x, bgkMix('#6a5a86', '#f0314a', Math.min(1, full * 1.25)), 7 + full * 5, 0 + full * 2, L, R, BGK_INK, 2.2, 0.22); x.save(); x.beginPath(); x.ellipse(7 + full * 5, full * 2, L, R, 0.22, 0, 7); x.clip(); for (let i = 0; i < 4; i++) bgkL(x, 'rgba(255,255,255,.62)', 2, 2 + i * (5 + full * 2.4), -14, 0 + i * (5 + full * 2.4), 16); x.restore(); bgkE(x, 'rgba(255,255,255,.6)', 5 + full * 4, -R * 0.45, 3.4, 1.6);
    mzWing(x, 6, -10, 12, 4.6, -0.75 + fl); mzWing(x, -1, -11, 11, 4.2, -1.35 - fl);
    bgkE(x, '#584a78', -4, -1, 6.5, 6, BGK_INK, 2); bgkL(x, BGK_INK, 2.6, -13, 1, -21, 9 + (fly ? 0 : Math.sin(t * 8) * 1)); // 嘴
    bgkE(x, '#74649a', -12, -3, 7.4, 7, BGK_INK, 2.1); for (const q of [-15.4, -9]) { bgkE(x, '#fff', q, -5, 3.6, 4, BGK_INK, 1.4); bgkE(x, full > 0.5 ? '#c0182c' : BGK_INK, q - 0.7, -4.2, 1.7, 2); } bgkL(x, BGK_INK, 1.8, -18.5, -10, -13, -8); bgkL(x, BGK_INK, 1.8, -11, -8, -6, -10.5); x.restore(); // 坏坏的眉毛
  }
  function mzBee(x, a, b, s, t, fly = 0) {
    x.save(); x.translate(a, b + Math.sin(t * 5) * s * 0.06); x.scale(s / 20, s / 20); const fl = Math.sin(t * 80) * 0.5; mzWing(x, -4, -13, 6, 11, -0.5 + fl, 0.8); mzWing(x, 6, -13, 6, 11, 0.4 - fl, 0.8);
    bgkP(x, BGK_INK, null, 0, q => { q.moveTo(14, -3); q.lineTo(22, 1); q.lineTo(14, 5); }); bgkE(x, '#ffc933', 1, 1, 15, 11.5, BGK_INK, 2.4); x.save(); x.beginPath(); x.ellipse(1, 1, 14, 10.5, 0, 0, 7); x.clip(); x.fillStyle = '#3b2450'; for (const p of [0, 8]) x.fillRect(p, -14, 4.4, 30); x.restore(); bgkE(x, 'rgba(255,255,255,.6)', -3, -5, 5, 2);
    for (const q of [-10.5, -4.5]) { bgkE(x, '#fff', q, -2, 2.9, 3.5, BGK_INK, 1.4); bgkE(x, BGK_INK, q - 0.3, -1.4, 1.5, 1.9); } bgkP(x, null, BGK_INK, 1.6, q => q.arc(-7.5, 3, 2.6, 0.2, 2.9)); bgkE(x, 'rgba(255,110,110,.6)', -12.5, 3, 1.8, 1.2); x.restore();
  }
  function mzFlies(x, a, b, s, t, k = 1) { for (let i = 0; i < 9; i++) { const g = t * (2.4 + (i % 4) * 0.7) * (i % 2 ? 1 : -1) + i * 1.7, r = s * (0.45 + 0.6 * ((i * 37 % 10) / 10)) * (2 - k), p = a + Math.cos(g) * r * 1.35, q = b + Math.sin(g * 1.3) * r, z = Math.max(2.6, s * 0.17); mzWing(x, p - z * 0.7, q - z * 0.9, z * 0.95, z * 0.5, 0.6 + Math.sin(t * 70 + i) * 0.4, 0.8); mzWing(x, p + z * 0.7, q - z * 0.9, z * 0.95, z * 0.5, -0.6 - Math.sin(t * 70 + i) * 0.4, 0.8); bgkE(x, '#4a3a5e', p, q, z, z * 0.8, BGK_INK, 1); bgkE(x, '#ff6b5a', p - z * 0.3, q - z * 0.2, z * 0.3); } }
  function mzHand(x, a, b, s, dir, k, col) { // 拍过来的手：dir = 从哪边来，k 0..1
    const d = k < 0.28 ? 1 - k / 0.28 : k > 0.62 ? (k - 0.62) / 0.38 : 0; x.save(); x.translate(a + dir * d * s * 2.2, b - d * s * 0.7); x.rotate(dir * (0.25 + d * 0.9)); x.scale(dir * s / 30, s / 30); x.globalAlpha *= k > 0.62 ? 1 - d : 1;
    bgkB(x, bgkDk(col, 0.12), 20, 2, 46, 22, 9, BGK_INK, 3.4); for (let i = 0; i < 4; i++) { x.save(); x.translate(-4, -15 + i * 10); x.rotate(-0.22 + i * 0.13); bgkB(x, '#ffe0bd', -27 + (i === 0 || i === 3 ? 5 : 0), -5.4, 34, 11, 5.4, BGK_INK, 3); x.restore(); }
    bgkE(x, '#ffe0bd', 9, 3, 20, 20, BGK_INK, 3); x.fillStyle = '#ffe0bd'; x.fillRect(-8, -12, 14, 30); bgkB(x, '#ffe0bd', -6, 17, 27, 12, 6, BGK_INK, 3); bgkE(x, 'rgba(255,150,120,.35)', 9, 5, 11, 11); bgkB(x, '#fff6e4', 24, -4, 11, 32, 5, BGK_INK, 3); x.restore();
  }
  const mzPrint = (x, a, b, s, al, m) => { x.save(); x.translate(a, b); x.scale(m * s / 30, s / 30); x.rotate(-0.2); x.globalAlpha *= al; x.fillStyle = '#f0405a'; for (let i = 0; i < 4; i++) { x.save(); x.translate(-4, -12 + i * 8); x.rotate(-0.2 + i * 0.13); x.beginPath(); x.roundRect(-22 + (i === 0 || i === 3 ? 4 : 0), -3.4, 24, 6.8, 3.4); x.fill(); x.restore(); } x.beginPath(); x.ellipse(6, 1, 12, 14, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(4, 17, 9, 4, 0.2, 0, 7); x.fill(); x.restore(); };
  function mzMark(x, a, b, H, k, i) { // 脸上留下的：包、被叮肿、脏脏的虫
    const j = ((i * 47) % 9 - 4) / 100 * H, l = ((i * 31) % 9 - 4) / 110 * H; a += j; b += l;
    if (k === 'f') { for (let q = 0; q < 4; q++) bgkE(x, '#4a3a5e', a + Math.cos(q * 2.1 + i) * H * 0.07, b + Math.sin(q * 2.1 + i) * H * 0.05, H * 0.014, H * 0.011); return; }
    const r = H * (k === 'b' ? 0.115 : 0.078); bgkE(x, 'rgba(255,70,90,.35)', a, b, r * 1.5, r * 1.35); bgkE(x, '#ff5f72', a, b, r, r * 0.92, '#a81f42', Math.max(1.2, H * 0.012)); bgkE(x, '#ff93a0', a - r * 0.12, b - r * 0.2, r * 0.6, r * 0.5); bgkE(x, '#fff', a - r * 0.32, b - r * 0.42, r * 0.22, r * 0.15); if (k === 'b') bgkE(x, '#5a1030', a + r * 0.1, b + r * 0.05, r * 0.13);
  }

  // ── 地方：甘榜老屋的走廊，晚上一群人坐在一起。sk = 第几关的天空（6 = 天亮了）──
  const MZ_SKY = [null, ['#1d2463', '#5b3f8f', '#d9727f'], ['#141b52', '#33357f', '#6a5aa6'], ['#0d1240', '#232a6c', '#4a4a94'], ['#101440', '#2a2d72', '#5d4f9a'], ['#090c2a', '#161a48', '#34336b'], ['#4aa3e0', '#ffc98a', '#ffe9b0']];
  function mzScene(x, w, h, sk, fl) { // fl = 地板开始的高度
    const day = sk === 6, dark = sk === 5, P = MZ_SKY[sk]; bgkSky(x, w, fl, [0, P[0], 0.6, P[1], 1, P[2]], { stars: day ? 0 : Math.round(w * h / 5200), seed: 11, sun: day ? [w * 0.5, fl * 0.74, Math.min(w, h) * 0.075, '#ffe27a'] : [w * 0.8, fl * 0.3, Math.min(w, h) * 0.058, '#ffeec2'], moon: !day, clouds: day ? ['#fff6e6', '#ffd0a6', 4] : [bgkMix(P[1], '#ffffff', 0.1), bgkMix(P[1], '#0b0f33', 0.2), 3], cs: 20 });
    // 远处：山、椰树、一间亮灯的高脚屋
    const far = day ? '#6fb08a' : bgkMix(P[1], '#0b1038', 0.45), mid = day ? '#4c9a6b' : bgkMix(P[1], '#080c2c', 0.68), u = Math.min(w, h * 0.8) / 390;
    bgkP(x, far, null, 0, q => { q.moveTo(0, fl); q.lineTo(0, fl * 0.72); for (let i = 0; i <= 8; i++) q.quadraticCurveTo(w * (i - 0.5) / 8, fl * (0.6 + (i % 2) * 0.12), w * i / 8, fl * (0.72 - ((i * 3) % 4) * 0.03)); q.lineTo(w, fl); });
    for (const [p, z, l] of [[0.07, 165, 0.16], [0.17, 120, -0.1], [0.93, 150, -0.18], [0.63, 92, 0.12]]) bgkPalm(x, w * p, fl + 6, z * u, { c: mid, trunk: mid, lw: 0, lean: l, nut: 0 });
    { const a = w * 0.33, b = fl * 0.93, s = 62 * u; for (const d of [-0.7, -0.2, 0.3, 0.75]) bgkL(x, mid, 4 * u, a + d * s, b - s * 0.3, a + d * s, b + s * 0.4); x.fillStyle = mid; x.fillRect(a - s * 0.8, b - s * 0.85, s * 1.65, s * 0.6); bgkP(x, mid, null, 0, q => { q.moveTo(a - s * 1.05, b - s * 0.8); q.lineTo(a - s * 0.3, b - s * 1.45); q.lineTo(a + s * 0.4, b - s * 1.45); q.lineTo(a + s * 1.1, b - s * 0.8); }); if (!day && !dark) { bgkGlow(x, a, b - s * 0.55, s, '#ffb347', 0.5); for (const d of [-0.42, 0.22]) bgkB(x, '#ffd77a', a + d * s, b - s * 0.7, s * 0.26, s * 0.3, 2); } }
    for (let i = 0; i < 9; i++) bgkBush(x, w * (i + 0.4) / 9, fl + 8, (22 + (i * 13) % 14) * u, day ? bgkMix('#4fae6a', '#3f9e5a', i % 2) : bgkMix(mid, '#16204e', 0.4 + (i % 3) * 0.15), 0);
    // 栏杆
    const wd = dark ? '#5b4672' : day ? '#c98a55' : '#8f5f5f', wl = bgkLt(wd, 0.25), wk2 = bgkDk(wd, 0.4), rh = Math.min(96, fl * 0.34); for (let i = 0, n = Math.max(7, Math.round(w / 34)); i <= n; i++) { const a = w * i / n; bgkB(x, wd, a - 5, fl - rh, 10, rh + 4, 3, BGK_INK, 2.4); bgkE(x, wl, a, fl - rh * 0.5, 7.5, 9, BGK_INK, 2.2); }
    bgkB(x, wl, -6, fl - rh - 9, w + 12, 13, 4, BGK_INK, 2.6); bgkB(x, wd, -6, fl - 9, w + 12, 12, 3, BGK_INK, 2.6);
    // 木地板
    x.fillStyle = bgkG(x, 0, fl, 0, h, 0, wd, 1, wk2); x.fillRect(0, fl + 2, w, h - fl); for (let i = -9; i <= 9; i++) bgkL(x, bgkA(BGK_INK, 0.42), 2.2, w / 2 + i * w * 0.085, fl + 3, w / 2 + i * w * 0.26, h); for (let i = 0; i < 14; i++) { const q = (i * 53 % 97) / 97, b = fl + 12 + (h - fl) * ((i * 29 % 83) / 83), k = 0.085 + 0.175 * (b - fl) / (h - fl); const c = Math.floor(q * 12) - 6; bgkL(x, bgkA(BGK_INK, 0.3), 2, w / 2 + c * w * k, b, w / 2 + (c + 1) * w * k, b); }
    // 屋檐、柱子、一串灯泡
    for (const d of [0, 1]) { const a = d ? w - 17 : -3; bgkB(x, wd, a, -4, 20, fl + 14, 2, BGK_INK, 3); x.fillStyle = bgkA('#33205f', 0.25); x.fillRect(a + 13, 0, 6, fl + 8); bgkB(x, wl, a - 4, fl + 2, 28, 13, 3, BGK_INK, 2.6); }
    bgkB(x, wk2, -6, -8, w + 12, 24, 0, BGK_INK, 3); for (let i = 0, n = Math.round(w / 26); i <= n; i++) bgkP(x, i % 2 ? wd : bgkDk(wd, 0.18), BGK_INK, 2.2, q => { const a = w * i / n; q.moveTo(a - w / n / 2, 14); q.lineTo(a, 30); q.lineTo(a + w / n / 2, 14); });
    if (!day) { bgkWire(x, 16, 24, w - 16, 24, 20, BGK_INK, 2); for (let i = 1; i < 8; i++) { const [a, b] = bgkOnWire(16, 24, w - 16, 24, 20, i / 8), c = ['#ffd76a', '#ff8f6b', '#8fe3c8', '#ffd76a', '#ff9fc0'][i % 5]; if (!dark) bgkGlow(x, a, b + 7, 34, c, 0.6); bgkE(x, dark ? '#6a5f86' : c, a, b + 7, 5, 6.4, BGK_INK, 1.8); } }
    const g = x.createRadialGradient(w / 2, h * 0.42, Math.min(w, h) * 0.2, w / 2, h * 0.5, Math.max(w, h) * 0.72); g.addColorStop(0, dark ? 'rgba(8,6,32,.25)' : 'rgba(255,190,110,.16)'); g.addColorStop(1, day ? 'rgba(120,70,40,.12)' : 'rgba(12,8,42,.62)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  function mzRoom(x, w, h, col, mir) { // 我那一格：木框里暖暖的墙；镜子关 = 金框镜子
    x.save(); x.beginPath(); x.roundRect(0, 0, w, h, 24); x.clip(); x.fillStyle = mir ? bgkG(x, 0, 0, w, h, 0, '#cfe9f5', 0.5, '#9cc7e2', 1, '#7fa9d4') : bgkG(x, 0, 0, 0, h, 0, '#ffcf8f', 1, '#f0956a'); x.fillRect(0, 0, w, h);
    if (mir) { x.fillStyle = 'rgba(255,255,255,.4)'; for (const [p, q] of [[0.06, 0.13], [0.24, 0.05], [0.8, 0.09]]) { x.beginPath(); x.moveTo(w * p, h); x.lineTo(w * (p + q), h); x.lineTo(w * (p + q) + h * 0.5, 0); x.lineTo(w * p + h * 0.5, 0); x.fill(); } }
    else { x.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 9; i++) x.fillRect(w * i / 9, 0, w / 18, h); bgkGlow(x, w / 2, h * 0.45, h * 0.8, '#fff3c4', 0.75); x.fillStyle = bgkA('#c9603f', 0.5); x.fillRect(0, h * 0.86, w, h * 0.14); }
    x.restore(); for (const [c, l] of [[BGK_INK, 11], [mir ? '#ffc93c' : col, 6.5], ['rgba(255,255,255,.35)', 1.6]]) bgkB(x, null, 2, 2, w - 4, h - 4, 23, c, l);
    if (mir) for (const [a, b] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) bgkStar(x, a, b, 10, '#ffe27a');
  }

  // ── 排位置 ──
  const MZ_ROW = [[], [1], [2], [3], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4]];
  function mzRows(ids, a, max) { // 像拍合照：后排高、前排低
    const wide = a.w > a.h * 1.5, R = ids.length <= 4 && wide ? [ids.length] : MZ_ROW[ids.length] || [4, 4], out = []; let i = 0; const rh = a.h / R.length, cw = a.w / Math.max(...R), H = Math.min(cw / 1.32, rh / (R.length > 1 ? 1.8 : 1.85), max);
    R.forEach((n, r) => { const w = Math.min(a.w / n, H * 1.9); for (let k = 0; k < n; k++) out.push({ id: ids[i++], x: a.x + a.w / 2 + (k - (n - 1) / 2) * w, y: a.y + rh * (r + 1) - (R.length > 1 ? Math.min(rh * 0.24, H * 0.42) : Math.min(rh * 0.36, H * 0.95)), H, r, cw: w }); }); return out;
  }
  function mzLayout(g, W, H, mode) {
    const s = $('#mzSafe'), cr = mz.cv.getBoundingClientRect(), sr = s ? s.getBoundingClientRect() : cr, L = Math.max(0, sr.left - cr.left), R = Math.max(0, cr.right - sr.right), B = Math.max(0, cr.bottom - sr.bottom), land = W > H * 1.05, inG = g.ids.includes(me.id), o = { W, H, land, mode, p: [], me: null, fl: land ? H * 0.5 : H * 0.34 };
    if (mode === 'end') { const cd = $('#mzEnd'), c = cd ? { width: cd.offsetWidth, height: cd.offsetHeight } : { width: 0, height: 0 }; /* 卡片还在弹出来：用真正的大小 */ o.ph = land ? { x: L + 14, y: 14, w: W - L - R - c.width - 40, h: H - B - 28 } : { x: L + 12, y: 12, w: W - L - R - 24, h: H - B - c.height - 34 }; const q = o.ph; o.fl = q.y + q.h * 0.55; o.p = mzRows(g.ids, { x: q.x + 12, y: q.y + q.h * 0.16, w: q.w - 24, h: q.h * 0.72 }, 150); return o; }
    const top = 52, fr = g.ids.filter(id => id !== me.id || !inG);
    if (land) { const pw = inG ? (W - L - R) * 0.42 : 0; if (inG) o.pan = { x: W - R - pw - 10, y: top + 8, w: pw, h: H - B - top - 18 }; o.p = mzRows(fr, { x: L + 8, y: top + 6, w: W - L - R - pw - 26, h: H - B - top - 4 }, 150); }
    else { const ph = inG ? clamp(H * 0.4, 200, 340) : 0; if (inG) o.pan = { x: L + 10, y: H - B - ph - 10, w: W - L - R - 20, h: ph }; o.p = mzRows(fr, { x: L + 8, y: top + 14, w: W - L - R - 16, h: H - B - ph - top - 40 }, 170); }
    if (o.pan) { const q = o.pan, h = Math.min(q.h * 0.64, q.w * 0.5); o.me = { id: me.id, x: q.x + q.w / 2, y: q.y + q.h * 0.83, H: h }; }
    return o;
  }

  // ── 画一个人（头 + 身体 + 脸上的东西）──
  const mzDk = new Map();
  // 头和身体都叫 Worker 画，主线不停。都还没好：先放他的头像照（大厅看到的那张），头像也没有就画一颗他颜色的头。画好了才换成真的；之后换表情、换大小先用上一张
  function mzHead(x, id, H, o) { return bgkHead(x, id, 0, 0, H, { yaw: 0, wk: 2, ...o }); }
  function mzReady(x, id, H, hq) { const k = chxOf(id).vk, R = mz.rd || (mz.rd = {}); if (R[k] === 2) return true; const h = H / 0.44; x.save(); x.beginPath(); x.rect(0, 0, 0, 0); x.clip(); if (!R[k] && bgkHead(x, id, 0, 0, H, { yaw: 0, wk: 2, hq }) !== false) R[k] = 1; if (R[k] && chx2(x, id, 0, h * 0.56, h, MZ_BD) !== false) R[k] = 2; x.restore(); if (R[k] !== 2) bgkMiss.n++; return R[k] === 2; }
  const MZ_BD = { anim: 'idle', t: 0, yaw: 0, shadow: false, wk: 2, hold: 1 };
  function mzBody(x, id, H) { const h = H / 0.44; if (!chx2(x, id, 0, h * 0.56, h, MZ_BD)) bgkMiss.n++; }
  function mzStand(x, id, H) { const im = bgkFaceIm(id, 'ok'), c = chxOf(id).c[0]; if (im) return x.drawImage(im, -H * 0.93, -H * 1.41, H * 1.86, H * 1.86); bgkE(x, c, 0, -H * 0.46, H * 0.46, H * 0.46, BGK_INK, 3); for (const d of [-0.17, 0.17]) bgkE(x, BGK_INK, d * H, -H * 0.42, H * 0.05, H * 0.07); }
  function mzMan(x, p, body, mood, o) { if (!mzReady(x, p.id, p.H)) return mzStand(x, p.id, p.H); if (body) { x.save(); x.beginPath(); x.rect(-p.H, -p.H * 0.1, p.H * 2, p.H * (body === 2 ? 0.75 : 1.35)); x.clip(); mzBody(x, p.id, p.H); x.restore(); } mzHead(x, p.id, p.H, { mood, ...o }); }
  function mzPerson(x, g, p, now, dpr, o) {
    const f = mzFa(p.id), t = now / 1000, mine = o.mine, i = p.i || 0, H = p.H, b = o.bug, sh = now - f.sh < 320 ? Math.sin(now * 0.055) * (1 - (now - f.sh) / 320) : 0, sk = (now - f.sl) / 300, z = MZ.Z[f.z], side = z.x || (f.z % 2 ? 0.2 : -0.2);
    const kick = sk < 1.6 ? Math.exp(-3.2 * sk) * Math.cos(sk * 7) : 0, rot = sh * 0.16 - Math.sign(side) * kick * 0.26 * (sk > 0.25 ? 1 : 0) + Math.sin(t * 1.1 + i * 2) * 0.025, bob = Math.sin(t * 2.1 + i * 1.7) * H * 0.012, sq = sk > 0.2 && sk < 1 ? Math.sin((sk - 0.2) * 3.9) * 0.09 : 0;
    let mood = now < f.mu ? f.mood : o.mood || 'ok'; if (now >= f.mu && b) mood = 'scared'; const mir = o.mir ? -1 : 1, blink = (t + i * 1.31) % 4.1 < 0.13;
    x.save(); x.translate(p.x + sh * H * 0.09, p.y + bob); if (o.dark) {
      const key = chxOf(p.id).vk + Math.round(H * dpr); let c = mzDk.get(key); if (!c) { if (mzDk.size > 16) mzDk.clear(); c = bgkCv(H * 2.6 * dpr, H * 2.9 * dpr); const q = c.getContext('2d'); q.scale(dpr, dpr); q.translate(H * 1.3, H * 1.6); const n0 = bgkMiss.n; mzMan(q, p, 1, 'ok', {}); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(20,16,58,.93)'; q.fillRect(-H * 2, -H * 2, H * 4, H * 4); mzDk.set(key, c); if (now - mz.t0k < 900 || bgkMiss.n !== n0) mzDk.delete(key); }
      x.drawImage(c, -H * 1.3, -H * 1.6, H * 2.6, H * 2.9); if (!blink) for (const d of [-0.2, 0.2]) { bgkE(x, '#fff', d * H, -H * 0.42, H * 0.075, H * 0.09); bgkE(x, BGK_INK, d * H + Math.sin(t) * H * 0.02, -H * 0.41, H * 0.034, H * 0.045); } x.restore(); return; }
    x.scale(mir, 1); const rdy = mzReady(x, p.id, H, mine); if (rdy && !o.nobody) { x.save(); x.beginPath(); x.rect(-H * 1.2, -H * 0.12, H * 2.4, o.cut || H * 1.4); x.clip(); mzBody(x, p.id, H); x.restore(); }
    x.rotate(rot * mir); if (!rdy) mzStand(x, p.id, H); else mzHead(x, p.id, H, { mood: mood === 'ok' ? undefined : mood, blink, sx: 1 + sq, sy: 1 - sq, hq: mine });
    (g.mk[p.id] || []).forEach((m, j) => mzMark(x, MZ.Z[m[0]].x * H, -MZ.Z[m[0]].y * H, H, m[1], j + 1)); f.red = f.red.filter(r => now - r.at < 2600); for (const r of f.red) mzPrint(x, MZ.Z[r.z].x * H, -MZ.Z[r.z].y * H, H * 0.24, Math.min(0.75, (2600 - (now - r.at)) / 1200), MZ.Z[r.z].x > 0 ? -1 : 1);
    if (b && !mine) { // 别人脸上的虫：只有这里才画得到
      const a = mzT(g, b), zi = mzZone(b, a), Z = MZ.Z[zi], hx = b.h ? a - b.f - b.h : -1, k = clamp(a / b.f, 0, 1), e = 1 - Math.pow(1 - k, 2), sd = b.n % 2 ? 1 : -1; let bx = Z.x * H, by = -Z.y * H, fly = k < 1;
      if (fly) { bx += sd * H * 1.5 * (1 - e) + Math.sin(a * 0.018) * H * 0.2 * (1 - k); by += -H * 0.5 * (1 - e) + Math.cos(a * 0.023) * H * 0.16 * (1 - k); } else if (hx >= 0 && hx < 420) { const z0 = MZ.Z[b.z], q = hx / 420; bx = (z0.x + (Z.x - z0.x) * q) * H; by = -(z0.y + (Z.y - z0.y) * q + Math.sin(q * 3.14) * 0.3) * H; fly = true; }
      const full = clamp((a - b.f) / b.d, 0, 1), s = Math.max(15, H * 0.2); if (!fly) { x.save(); x.globalAlpha = 0.5 + 0.3 * Math.sin(t * 7); bgkE(x, null, bx, by, s * 1.35, s * 1.35, '#fff', 2.4); x.restore(); x.lineCap = 'round'; bgkP(x, null, BGK_INK, 6, q => q.arc(bx, by, s * 1.35, -1.57, -1.57 + 6.283 * full)); bgkP(x, null, b.k === 'b' ? '#8dffb0' : full > 0.65 ? '#ff4d4d' : '#ffd43b', 3.4, q => q.arc(bx, by, s * 1.35, -1.57, -1.57 + 6.283 * full)); }
      if (b.k === 'b') mzBee(x, bx, by, s, t, fly); else if (b.k === 'f') mzFlies(x, bx, by, s * 1.15, t, 1 - Math.min(0.6, (b.s || 0) / MZ.SHK)); else mzMos(x, bx, by, s, t, fly ? 0 : full, fly, Z.x < -0.1 ? -1 : 1);
    }
    x.restore();
    if (sk < 1) { const a = { x: p.x + z.x * H * (o.mir ? -1 : 1), y: p.y - z.y * H }, dr = (a.x >= p.x ? 1 : -1); mzHand(x, a.x, a.y, H * 0.3, z.x ? dr : 1, sk, chxOf(p.id).c[0]); }
  }
  function mzBubble(x, t, a, b, size, up, c = '#fff', tc = BGK_INK, mw = 999) { x.font = `900 ${size}px sans-serif`; let w = x.measureText(t).width + size * 1.4; if (w > mw) { size *= mw / w; w = mw; x.font = `900 ${size}px sans-serif`; } const h = size * 1.85, W = mz.L.W; a = clamp(a, w / 2 + 6, W - w / 2 - 6); bgkP(x, c, BGK_INK, 3, q => { q.roundRect(a - w / 2, b - h / 2, w, h, h * 0.45); }); if (up != null) { bgkP(x, c, null, 0, q => { q.moveTo(up - 8, b + h / 2 - 2); q.lineTo(up, b + h / 2 + 10); q.lineTo(up + 8, b + h / 2 - 2); }); x.strokeStyle = BGK_INK; x.lineWidth = 3; x.beginPath(); x.moveTo(up - 8, b + h / 2); x.lineTo(up, b + h / 2 + 10); x.lineTo(up + 8, b + h / 2); x.stroke(); } x.fillStyle = tc; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, a, b + size * 0.05); }
  function mzParts(x, now) { mz.parts = mz.parts.filter(p => now - p.at < p.d); for (const p of mz.parts) { const k = (now - p.at) / p.d;
    if (p.k === 'hit') bgkHit(x, p.x, p.y, p.r, k, p.c || '#ffd43b', p.at | 0); else if (p.k === 'puff') bgkPuff(x, p.x, p.y, p.r, k, '#fff'); else if (p.k === 'dead') { x.save(); x.translate(p.x + k * p.r * 1.2, p.y + k * k * p.r * 9); x.rotate(k * 7); mzMos(x, 0, 0, p.r, 0, 0.2); x.restore(); } else if (p.k === 'bee') mzBee(x, p.x + k * p.r * 5, p.y - k * k * p.r * 9, p.r, now / 1000, 1);
    else if (p.k === 'txt') { x.save(); x.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; const w = p.t.length * p.r * 0.52, s = k < 0.14 ? 0.6 + k * 4 : 1.1; bgkBig(x, p.t, clamp(p.x, w + 6, mz.L.W - w - 6), Math.max(p.r, p.y - k * p.r), p.r * Math.min(1.15, s), p.c || '#ffe066'); x.restore(); } } }

  // ── 每一格 ──
  function mzFrame(g) {
    const M = mz; if (!M || !M.cv.isConnected) return; const now = performance.now(), mode = g.ph === 'over' ? 'end' : 'run', tk = `${g.stage}:${g.try}:${g.ph}`;
    if (M.tk !== tk) { M.tk = tk; M.t0k = now; M.dirty = 1; M.L = null; if (g.ph === 'run') { M.pred = {}; M.pend = []; M.hud = ''; for (const id in M.fa) M.fa[id].red = []; } }
    for (const e of g.ev || []) if (fx.once(`${M.key}:e${e.n}`)) { if (M.L && now - M.t0k < 1e9 && M.evOk) mzEvent(g, e); } M.evOk = 1; // 刚进来 / 重新连线：以前的事不要重播
    const age = now - M.t0k, wait = g.ph === 'run' ? mzWait(g) : 0, inn = wait > 0, sf = $('#mzSafe'); if (sf && sf.classList.contains('in') !== inn) sf.classList.toggle('in', inn); /* 画面重画会洗掉，所以每格看一下 */ if (now - (M.szAt || 0) > 400) { M.szAt = now; const w = M.cv.clientWidth, h = M.cv.clientHeight; if (w !== M.cw || h !== M.ch) { M.cw = w; M.ch = h; M.L = null; M.dirty = 1; } }
    // 没有东西在动就不画：打完的合照 3.4 秒后停；没有虫的时候一秒 20 格（只有眨眼、呼吸）
    const hot = M.dirty || M.parts.length || wait > -500 || Object.keys(g.bugs || {}).length || Object.values(M.fa).some(f => now - f.sl < 700 || now - f.sh < 400);
    if (g.ph === 'over' ? age > 3400 && !M.dirty : !hot && now - (M.at || 0) < 48) return; if (now - (M.at || 0) < 14) return; M.at = now; M.dirty = 0;
    const F = bgkFit(M.cv, 2); if (!F) return; const [x, W, H, dpr] = F; if (!M.L || M.L.W !== W || M.L.H !== H || M.L.mode !== mode) { M.L = mzLayout(g, W, H, mode); M.L.p.forEach((p, i) => (p.i = i + 1)); } const L = M.L; M.n = (M.n || 0) + 1;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalAlpha = 1; const miss = bgkMiss.n; if (g.ph === 'over') { mzPhoto(x, g, L, now, age, dpr); if (bgkMiss.n !== miss) M.dirty = 1; /* 还有人没画好：3.4 秒后也要再画 */ return; }
    const sk = g.stage, t = now / 1000, mir = g.stage === 4, bg = bgkLayer(`mz${sk}|${W}x${H}`, W, H, dpr, (q, w, h) => mzScene(q, w, h, sk, L.fl), 1); bgkBlit(x, bg, 0, 0, 1, dpr);
    for (let i = 0; i < 7; i++) { const a = W * (0.08 + ((i * 41) % 84) / 100) + Math.sin(t * 0.7 + i * 2) * 16, b = L.fl * (0.45 + ((i * 29) % 40) / 100) + Math.cos(t * 0.9 + i) * 9, k = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.9); if (k > 0.15) { bgkGlow(x, a, b, 11, '#d8ff7a', k * 0.8); bgkE(x, `rgba(240,255,170,${k})`, a, b, 1.7); } } // 萤火虫
    const pr = M.pred || {}, bugs = g.ph === 'run' ? g.bugs : {}; 
    for (const p of L.p) {
      const see = sk !== 5 || g.ph !== 'run' || mzSees(g, me.id, p.id) || !g.ids.includes(me.id), gone = coGone(g, p.id), b0 = bugs[p.id], b = b0 && !pr[b0.n + ':' + b0.m] ? b0 : null; if (sk === 5 && see) bgkGlow(x, p.x, p.y - p.H * 0.3, p.H * 1.25, '#ffb45a', 0.55);
      x.globalAlpha = gone ? 0.35 : 1; mzPerson(x, g, p, now, dpr, { bug: b, dark: !see, mood: g.ph === 'clear' ? 'happy' : 'ok' }); x.globalAlpha = 1;
      if (!see) bgkTx(x, '太黑看不到', p.x, p.y - p.H * 1.12, 12, '#b9b0ec');
    }
    for (const p of L.p) bgkTag(x, pname(p.id).slice(0, 6) + (coGone(g, p.id) ? ' 📡' : ''), p.x, p.y + p.H * 0.24, clamp(p.H * 0.15, 11.5, 17), pcolor(p.id)); // 名字最后画：不会被前排的人盖住
    for (const p of L.p) { const b = bugs[p.id]; if (!b || pr[b.n + ':' + b.m] || (sk === 5 && !mzSees(g, me.id, p.id))) continue; const a = mzT(g, b); if (a < b.f) continue; const bot = isBot(p.id); // 头上教你喊什么
      const zn = MZ.Z[mzZone(b, a)].n, sm = p.cw < 128; const txt = bot ? (b.k === 'b' ? (sm ? '别碰！' : '蜜蜂！别碰他') : b.k === 'f' ? (sm ? '点他甩！' : '点他，帮他甩！') : sm ? '点虫！' : '点虫，帮他打！') : b.k === 'b' ? '喊：别动！' : b.k === 'f' ? (sm ? '喊：摇！' : '喊：快摇手机！') : sk === 1 ? `喊：${zn}！` : ''; if (txt) mzBubble(x, txt, p.x, Math.max(66, p.y - p.H * (p.r ? 1.26 : 1.42)), clamp(p.H * 0.15, 13, 18), p.x, b.k === 'b' ? '#ffe27a' : '#fff', BGK_INK, Math.max(76, p.cw - 2)); }
    if (L.me) {
      const q = L.pan, m = L.me, b0 = bugs[me.id], b = b0 && !pr[b0.n + ':' + b0.m] && mzT(g, b0) > 350 ? b0 : null, rm = bgkLayer(`mzr${mir ? 1 : 0}|${pcolor(me.id)}|${Math.round(q.w)}x${Math.round(q.h)}`, q.w, q.h, dpr, (c, w, h) => mzRoom(c, w, h, pcolor(me.id), mir)); bgkGlow(x, m.x, q.y + q.h / 2, q.w * 0.62, b ? '#ff5a4a' : '#ffc978', b ? 0.55 + 0.3 * Math.sin(t * 9) : 0.3); bgkBlit(x, rm, q.x, q.y, 1, dpr);
      x.save(); x.beginPath(); x.rect(0, 0, W, q.y + q.h - 6); x.clip(); mzPerson(x, g, m, now, dpr, { mine: 1, bug: b, mir, cut: m.H, mood: g.ph === 'clear' ? 'happy' : 'ok' }); x.restore();
      if (g.ph === 'run') { const n = mzZs(sk); for (let i = 0; i < n; i++) { const a = mzAt(me.id, i), r = m.H * 0.125; x.save(); x.globalAlpha = b ? 0.75 + 0.25 * Math.sin(t * 8) : 0.3; x.setLineDash([5, 5]); bgkE(x, b ? 'rgba(255,255,255,.2)' : null, a.x, a.y, r, r, '#fff', 2.4); x.restore(); if (sk <= 2) bgkTx(x, MZ.Z[i].n, a.x, a.y, clamp(m.H * 0.075, 11, 15), '#fff', { lw: 3 }); } }
      if (b) { for (let i = 0; i < 4; i++) { const k = (t * 0.9 + i * 0.25) % 1, d = i % 2 ? 1 : -1; x.save(); x.globalAlpha = Math.sin(k * 3.14); bgkTx(x, '嗡', m.x + d * m.H * (0.72 + 0.2 * k), m.y - m.H * (0.2 + 0.55 * ((i * 0.37 + k * 0.4) % 1)), m.H * (0.1 + 0.05 * k), '#fff', { lw: 4 }); x.restore(); } }
      const say = M.say && b ? M.say : null, msg = say ? '' : b ? (mir ? '脸上有东西！快问！（镜子：左右相反）' : '你脸上有东西！快问在哪里！') : mir ? '🪞 镜子里左右相反' : '你看不到自己脸上的虫'; if (msg) mzBubble(x, msg, m.x, q.y + q.h - 21, b ? 17 : 13, null, b ? '#ff5f5f' : 'rgba(42,27,61,.8)', '#fff', q.w - 128 > 180 ? q.w - 16 : q.w - 16);
      if (say) { const k = Math.min(1, (now - say.at) / 160); x.save(); mzBubble(x, `${say.who ? pname(say.who) : '阿婆'}：${say.t}`, m.x, q.y + q.h - 22, 19 * (0.7 + 0.3 * k), null, '#fff7dc', '#c0182c', q.w - 16); x.restore(); }
    }
    mzParts(x, now);
    if (g.ph === 'clear') { const k = Math.min(1, age / 260); x.fillStyle = `rgba(14,8,44,${0.45 * k})`; x.fillRect(0, 0, W, H); bgkRays(x, W, H, W / 2, H * 0.4, 'rgba(255,224,130,.16)', t); bgkBig(x, '撑过去了！', W / 2, H * 0.4, Math.min(58, W * 0.14) * (0.6 + 0.4 * k)); bgkTx(x, `${MZ.ST[g.stage].tm} ✓`, W / 2, H * 0.4 + 52, 20, '#fff'); }
    else if (wait > -300) { mzIntro(x, g, L, now, wait); if (L.me && wait > 300 && bgkMiss.n === miss) mzWarm(L.me.H, dpr); /* 大家都画好了才做自己的其他表情 */ }
  }
  const MZ_MOOD = [undefined, 0, 'scared', 'angry', 'happy', 'hurt', 'ko'];
  function mzWarm(H, dpr) { // 看说明的时候，先把自己大脸的每个表情画好（一格一个）：打下去才不会卡
    const k = me.ch + '|' + me.cv + '|' + Math.round(H * dpr); if (mz.wk !== k) { mz.wk = k; mz.wi = 0; } if (mz.wi >= MZ_MOOD.length) return; const c = mz.wc || (mz.wc = document.createElement('canvas')), q = c.getContext('2d'), m = MZ_MOOD[mz.wi++]; c.width = c.height = 2; q.setTransform(dpr, 0, 0, dpr, 0, 0); bgkHead(q, me.id, -9999, 0, H, { yaw: 0, wk: 1, mood: m || undefined, blink: m === 0, hq: 1 });
  }
  function mzIntro(x, g, L, now, wait) { // 每关开头：几点、新来了什么、怎样办
    const { W, H } = L, s = MZ.ST[g.stage], t = now / 1000, al = clamp((wait + 300) / 300, 0, 1), w = Math.min(W - 28, 400), h = 262, free = L.land && L.pan ? L.pan.x : W, a = free / 2, b = clamp(H * 0.44, h / 2 + 8, Math.max(h / 2 + 8, H - h / 2 - 8)), sc = Math.min(1, (H - 16) / h, (free - 16) / w); x.save(); x.globalAlpha = al; x.fillStyle = 'rgba(12,8,40,.6)'; x.fillRect(0, 0, W, H); x.translate(a, b); x.scale(sc, sc); bgkB(x, '#2a1b3d', -w / 2 + 3, -h / 2 + 7, w, h, 26); bgkB(x, bgkG(x, 0, -h / 2, 0, h / 2, 0, '#4b3a8c', 1, '#2f2463'), -w / 2, -h / 2, w, h, 26, BGK_INK, 4); bgkB(x, null, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 21, 'rgba(255,224,130,.55)', 2);
    bgkTx(x, `第 ${g.stage} / 5 关 · ${s.tm}`, 0, -h / 2 + 28, 16, '#ffe27a'); const y = -h / 2 + 90; bgkGlow(x, 0, y, 74, '#ffd98a', 0.5);
    if (s.new === 'm') mzMos(x, 6, y, 44, t, 0.25 + 0.25 * Math.sin(t * 2), 0); else if (s.new === 'b') mzBee(x, 0, y, 44, t, 1); else if (s.new === 'f') mzFlies(x, 0, y, 42, t); else if (s.new === 'x') { bgkE(x, '#ffc93c', 0, y, 40, 47, BGK_INK, 4); bgkE(x, '#bfe3f4', 0, y, 31, 38, BGK_INK, 3); bgkHead(x, me.id, 0, y + 26, 40, { yaw: 0, dir: -1, wk: 2, mood: 'wow' }); } else { bgkE(x, '#ffb347', 0, y - 26, 9, 16 + Math.sin(t * 11) * 2, BGK_INK, 3); bgkE(x, '#fff3b0', 0, y - 22, 4, 8); bgkB(x, '#fff1d6', -13, y - 8, 26, 46, 5, BGK_INK, 3.5); bgkE(x, '#c98a4b', 0, y + 40, 32, 8, BGK_INK, 3); }
    bgkBig(x, s.h + '！', 0, 26, 32); const ls = g.stage === 1 ? ['自己的手机看不到，', '朋友看到会喊 → 打自己脸上那里'] : [s.s]; ls.forEach((l, i) => { let z = 17; x.font = `800 ${z}px sans-serif`; const m = x.measureText(l).width; if (m > w - 34) z *= (w - 34) / m; bgkTx(x, l, 0, 62 + i * 24, z, '#fff', { lw: 3 }); }); bgkTx(x, g.stage === 1 ? mzTeach : `被咬 ${g.L} 次就输`, 0, h / 2 - 20, 12.5, '#c9bff5', { s: 0 }); const c = Math.ceil(wait / 1000); if (c > 0 && c <= 3) { bgkE(x, '#ff6b5a', w / 2 - 14, -h / 2 + 14, 21, 21, BGK_INK, 3.5); bgkTx(x, String(c), w / 2 - 14, -h / 2 + 15, 22, '#fff'); if (fx.once(`${mz.key}:cd${g.stage}:${g.try}:${c}`)) sfx.tick(); } x.restore();
  }
  function mzPhoto(x, g, L, now, age, dpr) { // 打完：全部人（带着满脸的包）拍一张合照
    const { W, H, ph: q } = L, sk = g.win ? 6 : g.stage; x.fillStyle = '#1b1233'; x.fillRect(0, 0, W, H); const bg = bgkLayer(`mzp${sk}|${W}x${H}|${Math.round(q.h)}`, q.w, q.h, dpr, (c, w, h) => mzScene(c, w, h, sk, h * 0.55), 1);
    x.save(); const k = Math.min(1, age / 420), e = 1 - Math.pow(1 - k, 3); x.translate(q.x + q.w / 2, q.y + q.h / 2); x.rotate((1 - e) * -0.12 - 0.012); x.scale(0.8 + 0.2 * e, 0.8 + 0.2 * e); x.translate(-q.x - q.w / 2, -q.y - q.h / 2); bgkB(x, 'rgba(0,0,0,.4)', q.x - 3, q.y + 6, q.w + 10, q.h + 4, 8); bgkB(x, '#fffaf0', q.x, q.y, q.w, q.h, 7); const m = 9, cap = 38; x.save(); x.beginPath(); x.rect(q.x + m, q.y + m, q.w - m * 2, q.h - m - cap); x.clip(); x.drawImage(bg.c, q.x, q.y, q.w, q.h);
    L.p.forEach((p, i) => { const tot = (g.mk[p.id] || []).length; mzPerson(x, g, { ...p, y: p.y - cap * 0.4 + (g.win ? -Math.abs(Math.sin(now / 190 + i)) * p.H * 0.08 : 0) }, now, dpr, { mood: g.win ? (tot > 2 ? 'smug' : 'happy') : tot ? (i % 2 ? 'ko' : 'hurt') : 'scared' }); }); L.p.forEach(p => bgkTag(x, pname(p.id).slice(0, 6), p.x, p.y - cap * 0.4 + p.H * 0.24, clamp(p.H * 0.15, 11, 16), pcolor(p.id))); x.restore();
    x.font = '900 17px sans-serif'; x.fillStyle = '#4a3560'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(g.win ? '昨晚的合照 · 撑到天亮了！' : `昨晚的合照 · ${MZ.ST[g.stage].tm}`, q.x + q.w / 2, q.y + q.h - cap / 2); x.restore(); const fl = age > 520 && age < 900 ? 1 - (age - 520) / 380 : 0; if (fl) { x.fillStyle = `rgba(255,255,255,${fl})`; x.fillRect(0, 0, W, H); if (fx.once(`${mz.key}:sn${g.stage}:${g.try}`)) sfx.flip(); }
  }

  (() => { const s = document.createElement('style'); s.textContent = `
.cv.mz{background:#141040;touch-action:none;user-select:none;-webkit-user-select:none}
.cv.mz canvas{z-index:0}
.mz-safe{position:absolute;left:env(safe-area-inset-left);right:env(safe-area-inset-right);top:0;bottom:env(safe-area-inset-bottom);pointer-events:none;z-index:2}
.mz-hud{position:absolute;left:8px;right:8px;top:8px;display:flex;align-items:center;gap:8px;height:38px;padding:0 12px;border-radius:19px;background:rgba(30,18,62,.86);border:2px solid #2a1b3d;box-shadow:inset 0 0 0 1.5px rgba(255,224,130,.35);color:#fff;font:800 14px sans-serif}
.mz-safe.in .mz-hud,.mz-safe.in .mz-sh{opacity:0}.mz-hud,.mz-sh{transition:opacity .2s}.mz-lv{display:flex;gap:3px}.mz-lv i{width:17px;height:16px;background:radial-gradient(circle at 35% 30%,#ffb3c0,#ff4d6d 55%);clip-path:path('M8.5 15.5C-4 6 2-1.5 8.5 3.5 15-1.5 21 6 8.5 15.5Z')}.mz-lv i.x{background:#5a4a80}
.mz-hud b{flex:none;color:#ffe27a;font-weight:900;white-space:nowrap}
.mz-pg{flex:1;min-width:60px;position:relative;height:18px;border-radius:9px;background:#120a30;overflow:hidden;border:1.5px solid #2a1b3d}.mz-pg i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(#a6ffbf,#36c46e);transition:width .25s}.mz-pg span{position:absolute;inset:0;display:grid;place-items:center;font:800 11.5px sans-serif;text-shadow:0 1px 2px #000}
.mz-sh{position:absolute;right:18px;bottom:52px;width:74px;height:74px;border-radius:50%;border:3.5px solid #2a1b3d;background:radial-gradient(circle at 38% 28%,#9fe8ff,#2f9fe0 62%,#1f78c0);color:#fff;font:900 21px/1 sans-serif;text-shadow:0 2px 0 #14406e;box-shadow:0 5px 0 #14406e,0 9px 16px rgba(0,0,0,.35);pointer-events:auto;touch-action:none}
.mz-sh small{display:block;font:800 10px/1 sans-serif;margin-top:4px}.mz-sh:active,.mz-sh.on{transform:translateY(4px) rotate(-7deg);box-shadow:0 1px 0 #14406e}
.mz-ask{position:absolute;left:16px;bottom:56px;pointer-events:auto;max-width:92px}.mz-ask .pill{white-space:nowrap;text-align:center;font-size:12px;line-height:1.25;padding:8px 10px;border-radius:14px}
.mz-end{position:absolute;left:12px;right:12px;bottom:12px;padding:12px 14px;border-radius:20px;background:#fff6e2;border:3.5px solid #2a1b3d;box-shadow:0 6px 0 rgba(0,0,0,.3);color:#3a2750;pointer-events:auto;font:700 14px/1.35 sans-serif;animation:rowin .3s .5s both}
.mz-end h3{margin:0 0 2px;font:900 24px/1.15 sans-serif;color:#d2382f;text-align:center}.mz-end.w h3{color:#1f8f55}.mz-end p{margin:0 0 8px;text-align:center;color:#75618c}
.mz-end ul{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:5px}.mz-end li{display:flex;gap:8px;align-items:center;padding:4px 8px;border-radius:12px;background:#ffe7bd}.mz-end li span:not(.av){flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mz-end li b{white-space:nowrap}.mz-end li .av{flex:none}
@media (orientation:portrait){.stage:has(#mzBox) .top .ttl{font-size:clamp(9.5px,3.5vw,14px);letter-spacing:-.03em;text-overflow:clip}} /* 名字五个字：直着拿缩小一点，不要变成「脸上…」（只改这个游戏） */
#mzBox .mz-ask .pill{background:linear-gradient(180deg,#ffe795,#f2b63c);border:2.5px solid #2a1b3d;color:#3a2750;font-weight:800}
.mz-end .row2{margin:0}.mz-end .btn{margin:0;white-space:nowrap}.mz-end .btn:not(.gold){color:#3a2750;background:#e9dcf5;border-color:#bfa8d8}.mz-end .wait{color:#75618c;text-align:center}
@media (orientation:landscape){.mz-end .btn{font-size:16px;letter-spacing:0;padding-left:6px;padding-right:6px}.mz-hud{right:auto;width:min(430px,56%)}.mz-end{left:auto;right:12px;top:12px;bottom:12px;width:min(330px,44%);overflow:auto;display:flex;flex-direction:column;justify-content:center}.mz-sh{bottom:46px;width:66px;height:66px}.mz-ask{left:auto;right:calc(42% - 76px);bottom:52px;max-width:80px}}
`; document.head.appendChild(s); })();

  GAMES.mozzie = {
    icon: '🦟', name: '脸上有蚊子', sub: '蚊子停在你脸上，只有朋友看得到，喊他打自己', tags: ['合作', '派对', '动作'], color: '#5a4bc0', min: 1, max: 8, chips: false, full: true, fresh: 3,
    how: '大家一起在老屋过夜，撑到天亮就赢。蚊子会停在每个人脸上，但是你看不到自己脸上的，只有朋友的手机看得到。看到了就大声喊：「小明！鼻子！」小明就在自己的脸上打那里。打错 = 白打自己一巴掌，蚊子会飞去别的地方；太慢 = 被咬一个包，全队扣一条命。🐝 蜜蜂：不要动，等它自己飞走，一打就被叮。🪰 小飞虫：快摇手机（或者一直按「摇」）。后面还有镜子（左右相反）和停电（一张脸只有几个人看得到）。一共 5 关，大概 3 分钟。电脑听不到你喊，点它的脸帮它打。',
    settings(V) { const b = (V.best || {}).mozzie; return `<p class="hint">2–8 个人，坐在一起或者开麦玩最好笑。一个人也可以试玩，会有两个电脑喊给你听。${b ? ` 最远撑过第 ${b} 关。` : ''}</p>`; },
    start(st, ids) {
      ids = ids.slice(0, 8); let k = 0; const used = new Set(st.players.map(p => p.name)); // 一个人：补两个电脑（会喊给你听）
      while (ids.length < 3 && ids.filter(id => !isBot(id)).length < 2) { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); ids.push(id); }
      return coNew(ids, mzSetup, ids.length <= 3 ? 4 : ids.length <= 5 ? 5 : 6);
    },
    acts: coActs(mzSetup), stop: mzStop, view: st => st.g,
    onMsg(m) {
      if (m.t !== 'mzh' || !mz) return; const g = mzG(); if (!g || g.ph !== 'run' || !g.ids.includes(m.id) || (m.id !== m.by && !isBot(m.id))) return; const z = m.z | 0; if (z > 6) return;
      if (!m.re && m.by !== me.id) { if (z >= 0) mzAnimSlap(m.id, z); else { mzFa(m.id).sh = performance.now(); mz.dirty = 1; } } if (role === 'host') mz.hits.push({ id: m.id, z, c: m.c, n: m.n | 0, m: m.m | 0, re: m.re });
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), over = g.ph === 'over'; let end = '';
      if (over) {
        const top = (i, min) => { const l = g.ids.map(id => [id, ((g.tot || {})[id] || [0, 0, 0])[i]]).sort((a, b) => b[1] - a[1]); return l[0] && l[0][1] >= min ? l[0] : null; }, row = (e, t, r, u) => (r ? `<li>${avatar(r[0], 'sm')}<span>${e} ${t}：${esc(pname(r[0]))}</span><b>${r[1]} ${u}</b></li>` : '');
        end = `<div class="mz-end${g.win ? ' w' : ''}" id="mzEnd"><h3>${g.win ? '天亮了，全部人撑过去！' : '全部人满脸包…'}</h3><p>${g.win ? '5 关全过，今晚睡得着了' : `倒在第 ${g.stage} 关（${MZ.ST[g.stage].tm}），打了 ${g.got} / ${g.need} 只`}</p><ul>${row('🤚', '最会打自己', top(1, 1), '下白打')}${row('🦟', '虫最爱', top(2, 1), '个包')}${row('👑', '反应最快', top(0, 1), '只')}</ul>${role === 'host' ? `<div class="row2">${g.win ? '<button class="btn gold big" id="mzAgain">再过一晚</button>' : `<button class="btn gold big" id="coRetry">再试第 ${g.stage} 关</button>`}<button class="btn big" id="coLobby">回大厅</button></div>` : `<div class="wait">等房主按${g.win ? '再过一晚' : '再试一次'}</div>`}</div>`;
      }
      const hud = over ? '' : `<div class="mz-hud"><div class="mz-lv" id="mzLv"></div><b>${MZ.ST[g.stage].tm}</b><div class="mz-pg" id="mzPg"><i></i><span></span></div></div>${inG ? `<button class="mz-sh nohold" id="mzSh">摇！<small>狂按</small></button><div class="mz-ask">${moBtn('打开<br>摇一摇')}</div>` : ''}`;
      return {
        html: `<div class="cv mz" id="mzBox"><div class="mz-safe" id="mzSafe">${hud}${end}</div></div>`,
        bind() {
          const M = mzInit(V), box = $('#mzBox'); if (box) box.insertBefore(M.cv, box.firstChild); M.L = null; M.hud = ''; M.dirty = 1; M.szAt = 0;
          mot.onShake = inG ? () => mzShake(me.id, 1) : null; const b = $('#mzSh'); if (b) b.onpointerdown = e => { e.preventDefault(); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 90); mzShake(me.id, 1); };
          on('moAsk', async () => { await moAsk(); render(true); }); on('coRetry', GAMES.mozzie.acts.retry); on('coLobby', lobby.toLobby); on('mzAgain', lobby.start);
          if (g.ph === 'clear' && fx.once(`${M.key}:clr${g.stage}`)) { sfx.big(); fx.confetti(); }
          if (over && fx.once(`${M.key}:end${g.stage}:${g.try}`)) { if (g.win) { sfx.big(); setTimeout(() => fx.confetti(), 700); } else { sfx.boom(); setTimeout(() => sfx.lose(), 700); } }
          mzHud(g);
        },
      };
    },
  };
