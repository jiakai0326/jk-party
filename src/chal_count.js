  // ═══ 🤝 挑战：数俯卧撑、量跑步（纯计算，不碰镜头、不碰画面，node 可以直接测）═══
  const CHC = (() => {
    // ── 💪 俯卧撑 ──
    // 收姿势点（MediaPipe 33 点，[x, y, 看得清楚吗]，0–1），一格一格喂。只有「手伸直 → 弯下去 → 再伸直」整个做完才 +1。
    // 要同时：身体大概是平的、整个人在画面里（从旁边拍）、手撑在肩膀下面、手没有移动。所以站着挥手、躺着挥手都不会算。
    const PU = { FLAT: 35, HIPF: 42, LINE: 128, UP: 152, DOWN: 108, DOWN2: 135, DROP: 0.3, DROP2: 0.45, MOVE: 0.4, ARM_MS: 500, REP_MS: 500, LOSE_MS: 900, GAP_MS: 1500, FIND_MS: 350, JUMP: 0.65, LAG: 12, DARK: 0.085, TINY: 18 };
    const ang = (a, b, c) => { const x = Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x); let d = Math.abs(x) * 180 / Math.PI; return d > 180 ? 360 - d : d; };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const flat = (a, b) => { const d = Math.abs(Math.atan2(b.y - a.y, b.x - a.x)) * 180 / Math.PI; return Math.min(d, 180 - d); }; // 跟地面差几度
    // 一个人 → 量出来的东西；看不清楚回 { why }
    function measure(L, W, H, side) {
      if (!L || L.length < 29) return { why: 'none' };
      const P = i => ({ x: L[i][0] * W, y: L[i][1] * H, v: L[i][2] == null ? 1 : L[i][2] }), one = s => { const a = [11, 13, 15, 23, 25, 27].map(i => P(i + s)); return { a, v: Math.min(a[0].v, a[1].v, a[2].v), s }; };
      let l = one(0), r = one(1), b = l.v > r.v ? l : r; if (side === 0 && l.v > 0.5 && l.v > r.v - 0.2) b = l; if (side === 1 && r.v > 0.5 && r.v > l.v - 0.2) b = r; // 不要两只手换来换去
      const [sh, el, wr, hip, knee, ank] = b.a; if (b.v < 0.5) return { why: sh.v < 0.5 && hip.v < 0.5 ? 'none' : 'arm' };
      const far = ank.v >= 0.3 ? ank : knee.v >= 0.3 ? knee : null; if (hip.v < 0.4 || !far) return { why: 'body' };
      const arm = dist(sh, el) + dist(el, wr), long = dist(sh, far);
      if (long < arm * (far === ank ? 1.5 : 1.1)) return { why: 'side' };       // 从头那边拍：看不出身体平不平
      if (flat(sh, far) > PU.FLAT || flat(sh, hip) > PU.HIPF) return { why: 'flat' };
      if (ang(sh, hip, far) < PU.LINE) return { why: 'line' };                    // 屁股翘太高 / 坐着
      const ht = wr.y - sh.y; if (ht < arm * 0.08) return { why: 'hand' };          // 手没有撑在下面
      return { e: ang(sh, el, wr), ht, arm, wr: { x: wr.x, y: wr.y }, side: b.s, size: long, at: { x: hip.x, y: hip.y }, span: dist(wr, far) };
    }
    function push() {
      let st = 'find', n = 0, last = 0, okT = 0, badT = 0, top = 0, wr0 = null, arm = 0, dip = 180, repT = -1e9, e = null, ht = 0, side = null, hint = 'none', opened = 0, pos = null, rel0 = null, wl = null, spE = 0, jit = 0, dn = 0, gap = 0, armS = 0;
      const lose = () => { st = 'find'; okT = 0; wr0 = null; e = null; dip = 180; opened = 0; };
      const pick = (ps, W, H) => { let b = null, bs = -1, why = 'none'; for (const L of ps || []) { const m = measure(L, W, H, side); if (m.why) { if (why === 'none') why = m.why; continue; } const s = m.size - (pos ? dist(m.at, pos) * 2 : 0); if (!b || s > bs) { b = m; bs = s; } } return b || { why }; };
      return {
        get n() { return n; }, get st() { return st; }, get hint() { return hint; }, get deg() { return e; }, get jit() { return jit; }, get depth() { return top ? Math.max(0, Math.min(1, (1 - ht / top) / 0.5)) : 0; },
        // 隔多久认一次就够（毫秒）：手机才不会热。还在找姿势最慢；做得快才认得密
        get wait() { return st === 'find' ? 120 : gap >= 1200 ? 75 : 45; },
        lose,
        feed(ps, W, H, t) { // ps = 画面里的每个人；回 '' | 'ready' | 'rep' | 'half' | 'lock'
          const dt = t - last; last = t; if (dt > PU.GAP_MS) lose();
          const m = pick(ps, W, H);
          if (m.why) { if (!badT) badT = t; if (t - badT > PU.LOSE_MS || (st === 'find' && t - badT >= PU.FIND_MS)) { lose(); hint = m.why; } return ''; } // 灯暗时认人会一格有一格没有：还在找姿势时，漏一两格不要从头算「停一下」
          badT = 0; if (side !== m.side) { side = m.side; e = null; spE = 0; }
          // 手和脚都在地上，中间的距离不应该变。它一直跳 = 点认得很乱（灯太暗 / 太远）：这时候角度也是乱的，会乱加，所以不数，叫他开灯
          if (!spE) spE = m.span; else { jit += (Math.min(0.5, Math.abs(m.span - spE) / m.arm) - jit) * 0.12; spE += (m.span - spE) * 0.25; }
          if (jit > PU.DARK) { if (st !== 'find') lose(); okT = 0; hint = 'dark'; return ''; } pos = m.at; const k = e == null ? 1 : 1 - Math.exp(-Math.max(1, dt) / 60); e = e == null ? m.e : e + (m.e - e) * k; ht = k === 1 ? m.ht : ht + (m.ht - ht) * k; arm = Math.max(arm * 0.995, m.arm);
          if (st === 'find') {
            armS = armS ? armS + (m.arm - armS) * 0.2 : m.arm; if (armS < PU.TINY + (hint === 'far' ? 0.7 : 0)) { okT = 0; hint = 'far'; return ''; } // 人太小：点只差一两格就乱数 / 漏数，叫他靠近
            if (e >= PU.UP && ht >= arm * 0.7) { if (!okT) okT = t; if (t - okT >= PU.ARM_MS) { st = 'up'; top = ht; wr0 = { x: m.wr.x, y: m.wr.y }; wl = m.wr; rel0 = { x: m.wr.x - m.at.x, y: m.wr.y - m.at.y }; hint = 'go'; dip = 180; return 'ready'; } } else okT = 0;
            hint = 'hold'; return '';
          }
          // 手移动了 = 不是同一个姿势。手机晃 / 被碰到时整个画面一起动：手跟屁股的相对位置没变就不算移动，记的位置跟着走。一格跳很远 = 换了人 / 手机倒了
          const rel = { x: m.wr.x - m.at.x, y: m.wr.y - m.at.y }, same = dist(rel, rel0) <= arm * PU.MOVE, jump = dist(m.wr, wl); wl = m.wr;
          if (jump > arm * PU.JUMP || (!same && dist(m.wr, wr0) > arm * PU.MOVE)) { lose(); hint = 'hold'; return ''; }
          if (same) { wr0.x += (m.wr.x - wr0.x) * 0.3; wr0.y += (m.wr.y - wr0.y) * 0.3; }
          const eu = Math.max(e, Math.min(m.e, e + PU.LAG)); // 做很快时平滑过的角度会慢半拍、到不了「伸直」：这一格量到伸直了，就让它快最多 12 度
          const drop = 1 - ht / top, isUp = eu >= PU.UP && drop <= 0.14, isDown = (e <= PU.DOWN && drop >= PU.DROP) || (e <= PU.DOWN2 && drop >= PU.DROP2);
          if (st === 'up') {
            if (isDown) { if (++dn >= 2) { st = 'down'; opened = 0; dn = 0; } return ''; } dn = 0; // 要连续两格都是「下去了」：点乱跳的一格不算
            if (isUp) { const half = dip < 138; dip = 180; top += (Math.max(ht, top * 0.98) - top) * 0.1; wr0.x += (m.wr.x - wr0.x) * 0.05; wr0.y += (m.wr.y - wr0.y) * 0.05; if (half) { hint = 'low'; return 'half'; } } else dip = Math.min(dip, e);
            return '';
          }
          if (isUp) { st = 'up'; dip = 180; if (t - repT < PU.REP_MS) return ''; gap = t - repT; repT = t; n++; hint = 'go'; return 'rep'; }
          if (e > 118) opened = Math.max(opened, e); else if (opened && isDown) { opened = 0; hint = 'lock'; return 'lock'; } // 没伸直又下去了
          return '';
        },
      };
    }

    // ── 🏃 跑步 ──
    const RU = { ACC: 35, GAP: 15000, MIN_T: 3000, MAX: 6.5, SLOW: 0.4, WIN: 30000, FAR: 20, FARX: 45, RIDE: 4, COOL: 75000 };
    const geo = (a, b) => { const R = 6371008.8, q = Math.PI / 180, x = Math.sin((b.lat - a.lat) * q / 2), y = Math.sin((b.lon - a.lon) * q / 2); return 2 * R * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a.lat * q) * Math.cos(b.lat * q) * y * y))); };
    function run() {
      let m = 0, mov = 0, anc = null, last = null, fast = 0, gaps = 0, lostMs = 0, weak = 0, win = [], held = [], hot = 0, pend = [], sus = 0;
      const fresh = () => { win = []; held = []; };
      // 真的有在走吗：最近 30 秒里，离现在最远的那点够不够远。站着不动时 GPS 会在原地乱漂，一步一步加起来 30 分钟会多一公里
      const going = f => { win.push(f); while (f.t - win[0].t > RU.WIN) win.shift(); const need = Math.min(RU.FARX, Math.max(RU.FAR, f.acc * 2)); return win.some(p => geo(p, f) >= need); };
      // 坐车会停红绿灯、塞车：慢下来的那几段也不是跑的。刚坐过车时先放一边，75 秒都没有再变快才算
      const put = L => { for (const h of L) { m += h.d; mov += h.dt; } };
      return {
        get m() { return m; }, get sec() { return mov / 1000; }, get gaps() { return gaps; }, get lost() { return lostMs / 1000; }, get fast() { return fast >= 2; }, get cool() { return !!hot; }, get weak() { return weak >= 3 || !last; }, get acc() { return last ? last.acc : null; },
        brk() { if (anc) { anc = null; gaps++; fresh(); } },            // 屏幕暗了 / 切走了：中间那段不算
        feed(f) { // { lat, lon, acc, t(毫秒) }；回 'first' | 'weak' | 'gap' | 'fast' | 'add' | ''
          if (!f || !isFinite(f.lat) || !isFinite(f.lon) || !(f.acc >= 0) || (last && f.t <= last.t)) return '';
          if (f.acc > RU.ACC) { weak++; return 'weak'; }
          weak = 0; const pv = last; last = f;
          if (!anc) { if (pv) lostMs += f.t - pv.t; anc = f; return pv ? 'gap' : 'first'; }
          const go = going(f); if (f.t - pv.t > RU.GAP) { fresh(); gaps++; lostMs += f.t - pv.t; anc = f; return 'gap'; }
          const dt = f.t - anc.t, d = geo(anc, f); if (dt < RU.MIN_T || d < Math.max(6, f.acc * 0.5)) return '';
          const v = d / (dt / 1000); if (v > RU.MAX && !fast && !sus) { sus = 1; return ''; } sus = 0; // 只跳一格的乱点：等下一点再看，不要连前后真的跑的也丢掉
          if (v > RU.MAX) { fast++; if (fast >= RU.RIDE || (hot && fast >= 2)) { hot = f.t; pend = []; } anc = f; fresh(); return 'fast'; }
          const cool = hot && f.t - hot > RU.COOL; if (cool) { put(pend); pend = []; hot = 0; }
          fast = 0; anc = f; if (v < RU.SLOW) return '';         // 站着不动时 GPS 自己会漂
          held.push({ t: f.t, d, dt }); while (f.t - held[0].t > RU.WIN) held.shift(); if (!go) return ''; // 先记着，确定有在走才加
          if (hot) { pend.push(...held); held = []; return ''; } put(held); held = []; return 'add';
        },
      };
    }
    return { push, run, measure, PU, RU, geo };
  })();
  if (typeof module !== 'undefined' && module.exports) module.exports = CHC;
