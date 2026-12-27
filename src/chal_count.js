  // ═══ 🤝 挑战：数俯卧撑和深蹲、算平板撑几秒、量跑步（纯计算，不碰镜头、不碰画面，node 可以直接测）═══
  const CHC = (() => {
    // ── 💪 俯卧撑 ──
    // 收姿势点（MediaPipe 33 点，[x, y, 看得清楚吗]，0–1），一格一格喂。只有「手伸直 → 弯下去 → 再伸直」整个做完才 +1。
    // 要同时：身体大概是平的、整个人在画面里（从旁边拍）、手撑在肩膀下面、手没有移动。所以站着挥手、躺着挥手都不会算。
    const PU = { FLAT: 35, HIPF: 42, LINE: 128, UP: 152, DOWN: 108, DOWN2: 135, DROP: 0.3, DROP2: 0.45, MOVE: 0.4, ARM_MS: 500, BACK_MS: 80, CALM: 0.055, REP_MS: 500, LOSE_MS: 900, GAP_MS: 1500, FIND_MS: 350, JUMP: 0.65, LAG: 12, DARK: 0.085, TINY: 18 };
    const ang = (a, b, c) => { const x = Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x); let d = Math.abs(x) * 180 / Math.PI; return d > 180 ? 360 - d : d; };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const flat = (a, b) => { const d = Math.abs(Math.atan2(b.y - a.y, b.x - a.x)) * 180 / Math.PI; return Math.min(d, 180 - d); }; // 跟地面差几度
    // 手机横着放、画面没有跟着转：做俯卧撑的人在画面里变成直的。跟站着的人分得开：手撑着的那一点在脚的正上方（地面变成一条直线），肩膀往另一边斜。站着的人手往前伸，手会比脚前面很多。
    // 只换提示的字（turn），不碰怎样数
    const tilt = (ps, W, H) => (ps || []).some(L => {
      if (!L || L.length < 29) return false; const P = i => ({ x: L[i][0] * W, y: L[i][1] * H, v: L[i][2] == null ? 1 : L[i][2] }), s = P(11).v + P(23).v >= P(12).v + P(24).v ? 0 : 1, [sh, el, wr, hip, , an] = [11, 13, 15, 23, 25, 27].map(i => P(i + s)); if (Math.min(sh.v, el.v, hip.v, an.v) < 0.5) return false;
      const up = wr.v >= 0.4 && Math.abs(wr.x - sh.x) > Math.abs(el.x - sh.x) ? wr : el, out = up.x - sh.x, lean = an.x - sh.x, long = dist(sh, an); // out = 手撑出去多远；lean = 脚在肩膀的哪一边
      return flat(sh, an) > 50 && ang(sh, hip, an) > 150 && Math.abs(out) > long * 0.12 && lean * out > 0 && Math.abs(lean) > long * 0.1 && Math.abs(up.x - an.x) < long * 0.14;
    }), TILT_N = 8; // 连续约四格才讲；做到最低的那几格看不出来，慢慢退，字才不会跳来跳去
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
      let st = 'find', n = 0, last = 0, okT = 0, badT = 0, top = 0, wr0 = null, arm = 0, dip = 180, repT = -1e9, e = null, ht = 0, side = null, hint = 'none', opened = 0, pos = null, rel0 = null, wl = null, spE = 0, jit = 0, dn = 0, gap = 0, armS = 0, mem = null, off = 0, way = 0, tl = 0;
      const lose = () => { if (st !== 'find') mem = { top, side, x: wr0.x, y: wr0.y, t: last }; st = 'find'; okT = 0; wr0 = null; e = null; dip = 180; opened = 0; };
      const pick = (ps, W, H) => { let b = null, bs = -1, why = 'none'; for (const L of ps || []) { const m = measure(L, W, H, side); if (m.why) { if (why === 'none') why = m.why; continue; } const s = m.size - (pos ? dist(m.at, pos) * 2 : 0); if (!b || s > bs) { b = m; bs = s; } } return b || { why }; };
      return {
        get n() { return n; }, get st() { return st; }, get hint() { return tl >= TILT_N && st === 'find' ? 'turn' : hint; }, get deg() { return e; }, get jit() { return jit; }, get depth() { return top ? Math.max(0, Math.min(1, (1 - ht / top) / 0.5)) : 0; },
        // 隔多久认一次就够（毫秒）：手机才不会热。还在找姿势最慢；做得快才认得密
        get wait() { return st === 'find' ? (mem && jit < PU.CALM && last - mem.t < 15000 ? 75 : 120) : gap >= 1200 ? 75 : 45; }, // 刚断掉的 15 秒看密一点，才接得上
        lose,
        feed(ps, W, H, t) { // ps = 画面里的每个人；回 '' | 'ready' | 'rep' | 'half' | 'lock'
          const dt = t - last; if (dt > PU.GAP_MS) lose(); last = t; tl = st === 'find' && tilt(ps, W, H) ? Math.min(20, tl + 2) : Math.max(0, tl - 1);
          const m = pick(ps, W, H);
          if (m.why) { if (!badT) badT = t; if (t - badT > PU.LOSE_MS || (st === 'find' && t - badT >= PU.FIND_MS)) { lose(); spE = 0; hint = m.why; } return ''; } // spE：休息时手脚的距离不一样，回来要重新量，不然会当成「太暗」。灯暗时认人会一格有一格没有：还在找姿势时，漏一两格不要从头算「停一下」
          badT = 0; if (side !== m.side) { side = m.side; e = null; spE = 0; }
          // 手和脚都在地上，中间的距离不应该变。它一直跳 = 点认得很乱（灯太暗 / 太远）：这时候角度也是乱的，会乱加，所以不数，叫他开灯
          if (!spE) spE = m.span; else { way += (Math.max(-0.5, Math.min(0.5, (m.span - spE) / m.arm)) - way) * 0.12; jit += (Math.min(0.5, Math.abs(m.span - spE) / m.arm) - jit) * 0.12; spE += (m.span - spE) * 0.25; }
          if (jit > PU.DARK) { // 往同一个方向变 = 换了姿势（跪着休息、趴下），不是太暗：从新的姿势重新量。来回跳才是太暗，这时连刚才那个人也不记，要重新停一下
            const move = Math.abs(way) >= jit * 0.7; if (st !== 'find') { lose(); if (!move && m.arm > arm * 0.7) mem = null; } okT = 0; if (move) { spE = m.span; way = 0; jit = PU.CALM * 0.8; hint = 'hold'; } else hint = 'dark'; return ''; } pos = m.at; const k = e == null ? 1 : 1 - Math.exp(-Math.max(1, dt) / 60); e = e == null ? m.e : e + (m.e - e) * k; ht = k === 1 ? m.ht : ht + (m.ht - ht) * k; arm = Math.max(arm * 0.995, m.arm);
          if (st === 'find') {
            armS = armS ? armS + (m.arm - armS) * 0.2 : m.arm; if (armS < PU.TINY + (hint === 'far' ? 0.7 : 0)) { okT = 0; hint = 'far'; return ''; } // 人太小：点只差一两格就乱数 / 漏数，叫他靠近
            const same = mem && jit < PU.CALM && t - mem.t < 15000 && mem.side === m.side && Math.abs(ht - mem.top) < mem.top * 0.12 && dist(m.wr, mem) < arm * PU.MOVE; // 刚才那个人（被挡住、点乱掉、休息一下）手撑回原地：不用再停半秒，不然一路做下去整组都没有数
            if (e >= PU.UP && ht >= arm * 0.7) { off = 0; if (!okT) okT = t; if (t - okT >= (same ? PU.BACK_MS : PU.ARM_MS)) { st = 'up'; top = same ? Math.max(ht, mem.top * 0.95) : ht; wr0 = { x: m.wr.x, y: m.wr.y }; wl = m.wr; rel0 = { x: m.wr.x - m.at.x, y: m.wr.y - m.at.y }; hint = 'go'; dip = 180; return 'ready'; } } else if (++off > 1 || jit >= PU.CALM) okT = 0; // 点抖一格不要从头算（CALM：点很乱时不给，不然暗的地方半下会多算）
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

    // ── 🦵 深蹲 ──
    // 正面、侧面都要能数，所以不看膝盖的角度（正面看不出来），看三样：大腿剩多高（膝盖到屁股，直的那一段）、屁股离地剩多高、屁股真的有往下。
    // 站直量一次当标准 → 大腿差不多平 → 再站直，才 +1。脚不可以走开。抬腿、弯腰、走路、弓步，屁股不会下到那么低，不算。
    const SQ = { DOWN: 0.45, DROP: 0.35, HIP: 0.18, UP: 0.86, UPH: 0.93, HALF: 0.14, HALF_MS: 250, MOVE: 0.35, JUMP: 0.28, NEAR: 0.4, BIG: 1.25, SMALL: 0.65, ARM_MS: 600, BACK_MS: 170, REP_MS: 600, LOSE_MS: 900, GAP_MS: 1500, FIND_MS: 350, LAG: 0.07, DARK: 0.19, TINY: 52, STILL: 0.22, EVEN: 0.42 };
    function legs(L, W, H) { // 一个人 → 量出来的东西（像素）；看不清楚回 { why }
      if (!L || L.length < 29) return { why: 'none' };
      const P = i => ({ x: L[i][0] * W, y: L[i][1] * H, v: L[i][2] == null ? 1 : L[i][2] }), av = (a, k) => a.reduce((s, p) => s + p[k], 0) / a.length;
      const sh = [P(11), P(12)].filter(p => p.v >= 0.4), hp = [P(23), P(24)].filter(p => p.v >= 0.4); if (!sh.length && !hp.length) return { why: 'none' };
      const G = [0, 1].map(s => [23, 25, 27].map(i => P(i + s))).filter(g => g.every(p => p.v >= 0.5) && g[2].y <= H * 1.01); if (!sh.length || !G.length) return { why: 'body' };
      const an = [P(27), P(28)].filter(p => p.v >= 0.3 && p.y <= H * 1.01), gy = Math.max(...an.map(p => p.y)), hipY = av(G.map(g => g[0]), 'y'), shin = av(G.map(g => ({ d: dist(g[1], g[2]) })), 'd');
      return { h: gy - hipY, th: av(G.map(g => ({ d: g[1].y - g[0].y })), 'd'), hipY, ty: hipY - av(sh, 'y'), knee: Math.min(...G.map(g => ang(g[0], g[1], g[2]))), shin, odd: G.length > 1 ? Math.abs((G[0][1].y - G[0][2].y) - (G[1][1].y - G[1][2].y)) / shin : 0, at: { x: av(G.map(g => g[2]), 'x'), y: gy }, sv: { x: G[0][1].x - G[0][2].x, y: G[0][1].y - G[0][2].y, s: G.length > 1 ? 2 : P(25).v >= 0.5 ? 0 : 1 } }; // sv = 小腿（哪一只）
    }
    function squat() {
      let st = 'find', n = 0, last = 0, okT = 0, badT = 0, top = 0, th0 = 0, hip0 = 0, sh0 = 0, f0 = null, a0 = null, h = null, th = 0, rh = 0, dip = 0, upT = 0, seeT = 0, dn = 0, opened = 0, repT = -1e9, gap = 0, hint = 'none', jit = 0, s1 = null, s2 = null, mem = null;
      const lose = () => { if (st !== 'find' && mem) mem.t = last; st = 'find'; okT = 0; h = null; dip = 0; dn = 0; opened = 0; f0 = null; };
      const pick = (ps, W, H) => { // 开始数之后只认同一个人（脚在同一个地方、大小差不多）；旁边有人走过不可以换过去
        let b = null, bs = -1e9, why = 'none'; for (const L of ps || []) { const m = legs(L, W, H); if (m.why) { if (why === 'none') why = m.why; continue; }
          if (f0) { const d = dist(m.at, f0); if (d > top * SQ.NEAR || m.shin > sh0 * SQ.BIG || m.shin < sh0 * SQ.SMALL) continue; if (-d > bs) { b = m; bs = -d; } } else { const s = (m.shin + m.ty) * (1.2 - Math.abs(m.at.x / W - 0.5)) + (okT && dist(m.at, a0) < (m.shin * 2) * SQ.STILL ? 1e4 : 0); if (s > bs) { b = m; bs = s; } } } return b || { why }; // 还没开始：选大的、在中间的、已经站好的那个
      };
      return {
        get n() { return n; }, get st() { return st; }, get hint() { return hint; }, get jit() { return jit; }, get r() { return th0 ? th / th0 : 1; }, get drop() { return top && h != null ? 1 - h / top : 0; },
        get wait() { return st === 'find' ? 120 : gap >= 1500 ? 75 : 50; }, // 跟俯卧撑一样或更少
        lose,
        feed(ps, W, H, t) { // 回 '' | 'ready' | 'rep' | 'half' | 'lock'
          const dt = t - last; last = t; if (dt > SQ.GAP_MS) lose();
          let m = pick(ps, W, H); const q = Math.min(4, Math.max(1, (t - seeT) / 66)); if (!m.why && f0 && Math.abs(m.h - rh) > top * SQ.JUMP * q) m = { why: 'none' }; // 一格就高很多 / 矮很多 = 认错人了，这一格不要
          if (m.why) { if (!badT) badT = t; if (t - badT > SQ.LOSE_MS || (st === 'find' && t - badT >= SQ.FIND_MS)) { lose(); hint = m.why; } return ''; }
          badT = 0; seeT = t; rh = m.h; const s = m.sv; if (s1 && s2 && s1.s === s.s && s2.s === s.s) jit += (Math.min(0.6, Math.hypot(s.x - 2 * s1.x + s2.x, s.y - 2 * s1.y + s2.y) / (m.shin * 2)) - jit) * 0.1; s2 = s1; s1 = s; // 小腿很稳，它一直抖 = 点认得很乱（太暗）
          const k = h == null ? 1 : 1 - Math.exp(-Math.max(1, dt) / 60); h = h == null ? m.h : h + (m.h - h) * k; th = k === 1 ? m.th : th + (m.th - th) * k;
          if (jit > SQ.DARK) { if (st !== 'find') lose(); okT = 0; hint = 'dark'; return ''; }
          if (st === 'find') {
            if (m.h > 0 && m.shin * 2 < SQ.TINY + (hint === 'far' ? 2 : 0)) { okT = 0; hint = 'far'; return ''; }
            const up = m.knee >= 155 && th > h * 0.38 && th < h * 0.66 && m.ty > h * 0.35; // 站直：大腿和小腿差不多长、肩膀在上面
            if (!up || (okT && dist(m.at, a0) > h * SQ.STILL)) { okT = 0; hint = 'stand'; return ''; }
            if (!okT) { okT = t; a0 = m.at; } hint = 'stand'; const same = mem && t - mem.t < 15000 && Math.abs(h - mem.h) < mem.h * 0.08 && Math.abs(m.shin - mem.sh) < mem.sh * 0.15 && dist(m.at, mem.f) < mem.h * SQ.NEAR; // 刚才那个人（被挡住一下）站回原地：不用再停一下
            if (t - okT < (same ? SQ.BACK_MS : SQ.ARM_MS)) return '';
            st = 'up'; top = h; th0 = th; hip0 = m.hipY; sh0 = m.shin; mem = { h, sh: sh0, f: m.at, t: 0 }; f0 = { x: m.at.x, y: m.at.y }; dip = 0; upT = t; hint = 'go'; return 'ready';
          }
          if (dist(m.at, f0) > top * SQ.MOVE) { lose(); hint = 'stand'; return ''; } f0.x += (m.at.x - f0.x) * 0.05; f0.y += (m.at.y - f0.y) * 0.05; // 走开了；手机滑一点点就跟着
          const hu = Math.max(h, Math.min(m.h, h + top * SQ.LAG)), r = th / th0, isUp = hu >= top * SQ.UPH && Math.max(r, Math.min(m.th / th0, r + SQ.LAG)) >= SQ.UP, isDown = r <= SQ.DOWN && h <= top * (1 - SQ.DROP) && m.hipY - hip0 >= top * SQ.HIP && m.odd < SQ.EVEN; // odd = 两边膝盖一高一低（弓步），不算深蹲
          if (st === 'up') {
            if (isDown) { if (++dn >= 2) { st = 'down'; dn = 0; opened = 0; } return ''; } dn = 0;
            if (isUp) { const half = dip >= SQ.HALF && t - upT >= SQ.HALF_MS; dip = 0; upT = t; if (h > top * 1.04) { top = h; th0 = th; } top += (Math.max(h, top * 0.98) - top) * 0.1; th0 += (Math.max(th, th0 * 0.98) - th0) * 0.1; hip0 += (m.hipY - hip0) * 0.1; if (half) { hint = 'low'; return 'half'; } } else dip = Math.max(dip, 1 - h / top);
            return '';
          }
          if (isUp) { st = 'up'; dip = 0; upT = t; if (t - repT < SQ.REP_MS) return ''; gap = t - repT; repT = t; n++; hint = 'go'; return 'rep'; }
          if (h > top * 0.76) opened = 1; else if (opened && isDown) { opened = 0; hint = 'lock'; return 'lock'; } // 没站直又蹲下去
          return '';
        },
      };
    }

    // ── 🧱 平板撑 ──
    // 从旁边拍。身体（肩、屁股、脚）一条直线、膝盖离地、手肘或手撑着，才走秒；看不到的时间不算。手肘撑、手掌撑都可以。
    const PK = { FLAT: 36, SAG: 0.075, HIGH: 0.11, KNEE: 0.055, SUP: 0.13, ARM_MS: 500, FIND_MS: 350, BAD_MS: 350, LOSE_MS: 900, GAP_MS: 700, SLOW_MS: 1400, SMOOTH: 160, DARK: 0.05, TINY: 50 };
    function board(L, W, H, side) {
      if (!L || L.length < 29) return { why: 'none' };
      const P = i => ({ x: L[i][0] * W, y: L[i][1] * H, v: L[i][2] == null ? 1 : L[i][2] }), one = s => { const a = [11, 13, 15, 23, 25, 27].map(i => P(i + s)); return { a, v: Math.min(a[0].v, a[3].v), s }; };
      let l = one(0), r = one(1), b = l.v > r.v ? l : r; if (side === 0 && l.v > 0.5 && l.v > r.v - 0.2) b = l; if (side === 1 && r.v > 0.5 && r.v > l.v - 0.2) b = r;
      const [sh, el, wr, hip, kn, an] = b.a; if (sh.v < 0.4 && hip.v < 0.4) return { why: 'none' }; if (sh.v < 0.5 || (el.v < 0.4 && wr.v < 0.4)) return { why: 'arm' }; if (hip.v < 0.4 || kn.v < 0.3 || an.v < 0.3) return { why: 'body' };
      const long = dist(sh, an), sup = [el, wr].filter(p => p.v >= 0.4).sort((x, y) => y.y - x.y)[0], on = (a, z, p) => { const w = z.x - a.x; return a.y + (Math.abs(w) < 1 ? 0.5 : Math.max(-0.2, Math.min(1.2, (p.x - a.x) / w))) * (z.y - a.y); };
      const lie = flat(sh, an) <= PK.FLAT + 8, m = { long, side: b.s, at: { x: hip.x, y: hip.y }, lie, fl: flat(sh, an), hd: (on(sh, an, hip) - hip.y) / long, kd: Math.max((kn.y - on(hip, an, kn)) / Math.max(1, dist(hip, an)), ang(hip, kn, an) < 145 ? 0.2 : -1), ht: (sup.y - sh.y) / long, sx: Math.abs(sup.x - sh.x) / long, arm: dist(sh, el), body: dist(sh, hip) * 2.6 };
      if (long < m.arm * 2.6) return { why: 'side' }; return m;
    }
    function plank() {
      let st = 'find', ms = 0, last = 0, okT = 0, badT = 0, good = 0, hint = 'none', side = null, pos = null, size = 0, v = null, vT = 0, jit = 0, lg = 0, tl = 0;
      const lose = () => { if (st === 'hold') st = 'off'; okT = 0; good = 0; v = null; pos = null; jit = 0; lg = 0; };
      const pick = (ps, W, H) => { let b = null, bs = -1e9, why = 'none'; for (const L of ps || []) { const m = board(L, W, H, side); if (m.why) { if (why === 'none') why = m.why; continue; } const d = pos ? dist(m.at, pos) : 0; if (pos && st === 'hold' && (d > size * 0.35 || m.long < size * 0.6 || m.long > size * 1.5)) continue; const s = (m.lie ? 1e4 : 0) + m.long - d * 2; if (s > bs) { b = m; bs = s; } } return b || { why }; };
      const bad = (m, k) => (m.ht < PK.SUP * k || m.sx > 0.4 ? 'low' : m.kd > PK.KNEE / k ? 'knee' : m.fl > PK.FLAT ? 'flat' : m.hd < -PK.SAG / k ? 'sag' : m.hd > PK.HIGH / k ? 'high' : '');
      return {
        get n() { return Math.floor(ms / 1000 + 1e-6); }, get ms() { return ms; }, get st() { return st; }, get hint() { return tl >= TILT_N && st !== 'hold' ? 'turn' : hint; }, get jit() { return jit; }, get v() { return v; },
        get wait() { return st === 'hold' ? 200 : 140; }, // 不用数上下，一秒看五次就够：比俯卧撑省电
        lose,
        feed(ps, W, H, t) { // 回 '' | 'ready' | 'sec' | 'stop'
          const dt = t - last; last = t; tl = st !== 'hold' && tilt(ps, W, H) ? Math.min(20, tl + 2) : Math.max(0, tl - 1); if (dt > 1500) { const was = st === 'hold'; lose(); hint = 'none'; if (was) return 'stop'; }
          const m = pick(ps, W, H); let why = m.why || '';
          if (!why) {
            if (side !== m.side) { side = m.side; v = null; lg = 0; } const k = v ? 1 - Math.exp(-Math.max(1, dt) / PK.SMOOTH) : 1; v = v || { ...m }; for (const q of ['hd', 'kd', 'ht', 'fl', 'sx']) v[q] += (m[q] - v[q]) * k;
            if (lg) jit += (Math.min(0.3, Math.abs(m.long - lg) / m.long) - jit) * 0.1; lg = lg ? lg + (m.long - lg) * 0.25 : m.long; pos = m.at; size = size && st === 'hold' ? size + (m.long - size) * 0.05 : m.long;
            why = m.body < PK.TINY ? 'far' : jit > PK.DARK ? 'dark' : bad(v, st === 'hold' ? 1 : 1.12);
          }
          if (st === 'hold') {
            if (why) { if (!badT) badT = t; if (t - badT >= (m.why ? PK.LOSE_MS : PK.BAD_MS)) { lose(); okT = 0; badT = 0; hint = why; return 'stop'; } return ''; } // 不直的那一刻起就不加，等一下下才说停（点抖一格不要吵）
            badT = 0; const a = Math.floor(ms / 1000 + 1e-6); if (good && t - good <= (good === t - dt ? PK.SLOW_MS : PK.GAP_MS)) ms += t - good; good = t; hint = 'go'; /* SLOW_MS：认一次就要半秒多的手机，上一张和这一张都好、中间没有漏看，也要算 */ return Math.floor(ms / 1000 + 1e-6) > a ? 'sec' : '';
          }
          if (why) { if (!badT) badT = t; okT = 0; if (!m.why || t - badT >= PK.FIND_MS || hint === 'none') hint = why; if (m.why && t - badT > PK.LOSE_MS) { v = null; pos = null; hint = why; } return ''; }
          badT = 0; if (!okT) okT = t; hint = 'hold'; if (t - okT < PK.ARM_MS) return '';
          st = 'hold'; ms += t - okT; good = t; hint = 'go'; return 'ready'; // 这半秒也是直的，算进去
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
    return { push, squat, plank, run, measure, legs, board, PU, SQ, PK, RU, geo };
  })();
  if (typeof module !== 'undefined' && module.exports) module.exports = CHC;
