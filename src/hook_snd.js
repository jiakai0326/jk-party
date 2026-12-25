  // ═══ hook_snd.js · 勾勾乐的声音 ═══
  // 全部自己算出来，没有下载。选钩子的时候一点一点先算好存着（一次最多 4 毫秒），打的时候只是「放一段」，不在打架中间做声音。
  // 一律走 sfx.bus()（同一个声音引擎，才会一起解锁、一起修、一起静音）：不要在这里开新的 AudioContext。
  // 电话喇叭放不出 200 Hz 以下：重的声音都要有 300–1500 Hz 的「身体」。test/t_hook_snd.js 会量。
  // 用法：gsn.play(名字, 多大声, x, y, 音高)。没有 x = 我自己的 / 全场的；有 x, y = 地图上的位置，远的小声、分左右。
  const gsn = (() => {
    const SR = 32000, MAX = 8, STR = 12; // MAX = 同时最多几个声音；STR 多几条，给正在淡出的用
    // 每一层：['t' 音, 频率, 去到, 长度, 大小, {at 几时, a 起音, tp 掉多快, w 波形}] · ['n' 风 / 沙, 频率, 去到, 长度, 大小, {at, a, q, m, am 抖}] · ['m' 金属, 频率, 长度, 大小, {at, r 泛音}] · ['c' 一串金属, 频率, 去到, 长度, 大小, {n 几下, dn 每下多长, j 乱}]
    // l = 多响（300 Hz 以上最响的 50 毫秒，dB）· d = 多长 · k = 多重要（满了先让不重要的）· dr = 压得多厚 · rv = 一点点回音
    const D = {
      throw: { d: 0.27, l: -17, k: 3, dr: 1.5, rv: 0.1, L: [['n', 800, 3900, 0.24, 1, { a: 0.035, q: 0.9 }], ['t', 640, 230, 0.1, 0.5, { w: 1, tp: 0.03 }], ['m', 2500, 0.07, 0.3]] },
      chain: { d: 0.5, l: -25, k: 1, dr: 1.2, rv: 0.12, L: [['c', 2300, 3300, 0.47, 0.7, { n: 17, dn: 0.05, j: 0.35 }], ['n', 1500, 2700, 0.49, 0.45, { a: 0.03, q: 1.4, am: 34, h: 1 }]] },
      catch: { d: 0.42, l: -12, k: 4, dr: 1.9, rv: 0.16, L: [['n', 4600, 3400, 0.025, 1, { a: 0.0008, q: 0.6 }], ['m', 1180, 0.34, 1.15], ['t', 620, 230, 0.12, 0.75, { tp: 0.022, a: 0.001 }], ['t', 420, 1150, 0.15, 0.5, { at: 0.05, w: 1, tp: 0 }]] },
      caught: { d: 0.5, l: -11, k: 5, dr: 3, rv: 0.1, L: [['n', 2600, 900, 0.06, 1, { a: 0.0008, q: 0.6 }], ['m', 610, 0.2, 0.6], ['t', 520, 190, 0.12, 0.8, { tp: 0.03, a: 0.001 }], ['t', 540, 235, 0.44, 0.95, { at: 0.03, w: 2, tp: 0, a: 0.01 }], ['t', 571, 246, 0.44, 0.8, { at: 0.03, w: 2, tp: 0, a: 0.01 }]] },
      reel: { d: 0.38, l: -21, k: 2, dr: 1.3, rv: 0.1, L: [['c', 1300, 2700, 0.36, 0.9, { n: 15, dn: 0.03, j: 0.06 }], ['n', 900, 2300, 0.36, 0.35, { a: 0.05, q: 1.6, h: 1 }]] },
      drag: { d: 0.38, l: -19, k: 3, dr: 1.8, rv: 0.08, L: [['n', 1500, 620, 0.37, 1, { a: 0.02, q: 1.3, am: 47, h: 1 }], ['t', 420, 240, 0.36, 0.3, { w: 2, tp: 0, a: 0.02 }], ['c', 1900, 1200, 0.34, 0.35, { n: 9, dn: 0.035, j: 0.3 }]] },
      land: { d: 0.18, l: -18, k: 2, dr: 1.8, rv: 0.08, L: [['n', 1700, 700, 0.11, 1.3, { a: 0.002, q: 0.8 }], ['t', 520, 290, 0.1, 0.7, { tp: 0.025 }]] },
      hit: { d: 0.2, l: -13, k: 4, dr: 2.6, rv: 0.08, L: [['n', 3600, 2600, 0.02, 0.7, { a: 0.0008, q: 0.6 }], ['t', 760, 240, 0.12, 1.2, { tp: 0.017, a: 0.001 }], ['n', 1500, 700, 0.06, 0.9, { a: 0.001, q: 0.8 }]] },
      heavy: { d: 0.4, l: -10, k: 4, dr: 4, rv: 0.16, L: [['n', 3800, 2400, 0.03, 1, { a: 0.0008, q: 0.5 }], ['t', 820, 215, 0.24, 1.25, { tp: 0.036, a: 0.001 }], ['n', 1250, 560, 0.18, 1.6, { a: 0.001, q: 0.7 }], ['n', 2600, 1500, 0.05, 0.6, { at: 0.035, a: 0.001, q: 0.7 }]] },
      hurt: { d: 0.32, l: -12, k: 5, dr: 1.5, rv: 0.05, L: [['n', 1100, 500, 0.04, 0.6, { a: 0.001, q: 0.7, m: 'l' }], ['t', 440, 330, 0.3, 0.9, { w: 1, tp: 0.12, a: 0.002 }], ['t', 466, 349, 0.3, 0.9, { w: 1, tp: 0.12, a: 0.002 }], ['t', 620, 300, 0.07, 0.6, { tp: 0.02, a: 0.001 }]] },
      swing: { d: 0.17, l: -21, k: 2, dr: 1.2, rv: 0.05, L: [['n', 900, 2900, 0.16, 1, { a: 0.05, q: 1.5 }]] },
      blink: { d: 0.36, l: -17, k: 3, dr: 1.3, rv: 0.22, L: [['n', 1300, 6200, 0.2, 0.9, { a: 0.09, q: 1.1 }], ['t', 620, 2300, 0.17, 0.5, { tp: 0, a: 0.02 }], ['t', 2637, 2637, 0.16, 0.22, { at: 0.12 }], ['t', 3520, 3520, 0.16, 0.16, { at: 0.16 }]] },
      block: { d: 0.5, l: -13, k: 4, dr: 1.3, rv: 0.2, L: [['m', 1480, 0.12, 0.8, { r: [1, 2, 3.01] }], ['m', 2217, 0.42, 1, { at: 0.055, r: [1, 1.5, 2.02] }], ['t', 740, 740, 0.12, 0.35, { w: 1, a: 0.001 }]] },
      clank: { d: 0.22, l: -18, k: 3, dr: 1.6, rv: 0.12, L: [['n', 4600, 3600, 0.014, 0.7, { a: 0.0008, q: 0.6 }], ['m', 1720, 0.15, 0.9], ['t', 700, 380, 0.05, 0.5, { tp: 0.015, a: 0.001 }]] },
      ready: { d: 0.3, l: -22, k: 2, dr: 1.1, rv: 0.16, L: [['t', 1319, 1319, 0.12, 0.6, { w: 1, a: 0.004 }], ['t', 1976, 1976, 0.2, 0.7, { at: 0.065, w: 1, a: 0.004 }], ['t', 3952, 3952, 0.1, 0.15, { at: 0.065, a: 0.004 }]] },
      low: { d: 0.5, l: -15, k: 5, dr: 2, rv: 0.08, L: [['t', 587, 554, 0.16, 0.6, { w: 2, tp: 0, a: 0.006 }], ['t', 622, 587, 0.16, 0.5, { w: 2, tp: 0, a: 0.006 }], ['t', 587, 523, 0.24, 0.6, { at: 0.18, w: 2, tp: 0, a: 0.006 }], ['t', 622, 554, 0.24, 0.5, { at: 0.18, w: 2, tp: 0, a: 0.006 }]] },
      beat: { d: 0.34, l: -20, k: 1, dr: 4, rv: 0, L: [['t', 560, 340, 0.1, 1.2, { tp: 0.02, a: 0.003 }], ['t', 500, 310, 0.12, 0.9, { at: 0.17, tp: 0.02, a: 0.003 }]] },
      tick: { d: 0.12, l: -17, k: 4, dr: 1.4, rv: 0.06, L: [['m', 1180, 0.07, 1, { r: [1, 2.42] }], ['n', 3800, 3000, 0.01, 0.5, { a: 0.0008, q: 0.7 }]] },
      kill: { d: 0.85, l: -9.5, k: 5, dr: 2, rv: 0.2, L: [['n', 3600, 2000, 0.04, 1, { a: 0.0008, q: 0.5 }], ['t', 760, 240, 0.14, 1.2, { tp: 0.03, a: 0.001 }], ['n', 1300, 700, 0.08, 0.9, { a: 0.001, q: 0.8 }], ['t', 523, 523, 0.66, 0.5, { at: 0.08, w: 1, a: 0.004 }], ['t', 784, 784, 0.66, 0.5, { at: 0.08, w: 1, a: 0.004 }], ['t', 1047, 1047, 0.68, 0.5, { at: 0.08, w: 1, a: 0.004 }], ['m', 2093, 0.6, 0.5, { at: 0.08 }]] },
      down: { d: 0.52, l: -13, k: 3, dr: 2, rv: 0.16, L: [['n', 1800, 700, 0.08, 0.8, { a: 0.001, q: 0.6 }], ['t', 880, 210, 0.42, 1, { w: 1, tp: 0, a: 0.004 }], ['n', 1500, 600, 0.14, 1.1, { at: 0.3, a: 0.003, q: 0.8 }]] },
      dead: { d: 0.95, l: -11, k: 5, dr: 1.8, rv: 0.16, L: [['n', 1500, 420, 0.1, 0.9, { a: 0.001, q: 0.6, m: 'l' }], ['t', 620, 240, 0.14, 1, { tp: 0.04, a: 0.001 }], ['t', 587, 220, 0.82, 0.8, { at: 0.07, w: 1, tp: 0, a: 0.01 }], ['t', 622, 208, 0.82, 0.7, { at: 0.07, w: 1, tp: 0, a: 0.01 }]] },
      item: { d: 0.34, l: -18, k: 3, dr: 1.2, rv: 0.16, L: [['t', 988, 988, 0.09, 0.7, { w: 1, a: 0.003 }], ['t', 1319, 1319, 0.1, 0.7, { at: 0.045, w: 1, a: 0.003 }], ['t', 1760, 1760, 0.22, 0.8, { at: 0.09, w: 1, a: 0.003 }], ['t', 3520, 3520, 0.14, 0.18, { at: 0.09, a: 0.003 }]] },
      // 最后一击：时间照 g_hook_ko.js 的那张表。fDive 是越来越大声、刚好在踢中那一下断掉（0.41 秒）
      fPunch: { d: 0.3, l: -9.5, k: 5, dr: 4, rv: 0.1, L: [['n', 3400, 2200, 0.03, 1, { a: 0.0008, q: 0.5 }], ['t', 900, 235, 0.18, 1.4, { tp: 0.028, a: 0.001 }], ['n', 1400, 640, 0.13, 1.4, { a: 0.001, q: 0.7 }]] },
      fYank: { d: 0.46, l: -13, k: 5, dr: 1.8, rv: 0.14, L: [['m', 1100, 0.16, 0.8], ['c', 1500, 3000, 0.3, 0.6, { n: 12, dn: 0.035, j: 0.1 }], ['n', 700, 3600, 0.42, 1, { a: 0.16, q: 1 }], ['t', 300, 900, 0.3, 0.3, { w: 1, tp: 0, a: 0.03 }]] },
      fLift: { d: 0.4, l: -10.5, k: 5, dr: 3, rv: 0.12, L: [['n', 3000, 1800, 0.03, 1, { a: 0.0008, q: 0.5 }], ['t', 760, 220, 0.14, 1.3, { tp: 0.022, a: 0.001 }], ['n', 700, 3800, 0.36, 0.7, { at: 0.03, a: 0.09, q: 1 }], ['t', 320, 980, 0.26, 0.3, { at: 0.03, w: 1, tp: 0, a: 0.02 }]] },
      fSpin: { d: 0.36, l: -15, k: 5, dr: 1.3, rv: 0.12, L: [['n', 900, 2600, 0.17, 1, { a: 0.07, q: 1.6 }], ['n', 1100, 3300, 0.18, 1, { at: 0.16, a: 0.07, q: 1.6 }]] },
      fDive: { d: 0.41, l: -12, k: 5, dr: 1.6, rv: 0, L: [['n', 600, 5200, 0.41, 1, { a: 0.395, q: 1.1 }], ['t', 260, 1150, 0.41, 0.45, { w: 2, tp: 0, a: 0.395 }]] },
      fKick: { d: 0.5, l: -8, k: 6, dr: 5, rv: 0.2, L: [['n', 4200, 2000, 0.05, 1.2, { a: 0.0006, q: 0.5 }], ['t', 1050, 240, 0.26, 1.4, { tp: 0.034, a: 0.001 }], ['n', 1700, 620, 0.24, 1.9, { a: 0.001, q: 0.6 }], ['m', 760, 0.26, 0.5]] },
      fSlam: { d: 1.35, l: -7.5, k: 6, dr: 5, rv: 0.22, L: [['n', 2800, 1400, 0.05, 1, { a: 0.0008, q: 0.5 }], ['t', 700, 165, 0.42, 1.3, { tp: 0.07, a: 0.001 }], ['n', 1500, 380, 0.75, 1.3, { a: 0.002, q: 0.6, m: 'l' }], ['n', 900, 560, 0.5, 1.6, { a: 0.003, q: 0.8 }], ['c', 900, 1500, 0.85, 0.22, { at: 0.2, n: 15, dn: 0.03, j: 0.7, dc: 1 }]] },
      win: { d: 1.75, l: -13, k: 6, dr: 1.6, rv: 0.22, L: [['t', 523, 523, 0.16, 0.5, { w: 2, a: 0.006 }], ['t', 659, 659, 0.16, 0.5, { at: 0.12, w: 2, a: 0.006 }], ['t', 784, 784, 0.16, 0.5, { at: 0.24, w: 2, a: 0.006 }], ['t', 523, 523, 1.1, 0.34, { at: 0.38, w: 2, a: 0.008 }], ['t', 659, 659, 1.1, 0.34, { at: 0.38, w: 2, a: 0.008 }], ['t', 784, 784, 1.1, 0.34, { at: 0.38, w: 2, a: 0.008 }], ['t', 1047, 1047, 1.2, 0.5, { at: 0.38, w: 1, a: 0.008 }], ['t', 2093, 2093, 0.4, 0.13, { at: 0.5 }], ['t', 2637, 2637, 0.4, 0.13, { at: 0.6 }], ['t', 3136, 3136, 0.6, 0.13, { at: 0.7 }]] },
      lose: { d: 1.3, l: -15, k: 6, dr: 1.5, rv: 0.16, L: [['t', 440, 440, 0.24, 0.6, { w: 2, a: 0.01 }], ['t', 392, 392, 0.24, 0.6, { at: 0.22, w: 2, a: 0.01 }], ['t', 349, 330, 0.75, 0.6, { at: 0.44, w: 2, a: 0.01 }], ['t', 523, 494, 0.75, 0.3, { at: 0.44, w: 1, a: 0.01 }]] },
    };
    const NAMES = Object.keys(D), Q = {}; for (const n of NAMES) Q[n] = { b: null, pcm: null, at: -1, last: -1e9 };
    // ── 算声音：每一层是一个「算到第几个样本」的小步骤，随时可以停下来，下一次接着算 ──
    let ns = null, sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // 固定的乱数：每支手机一样，测试量得准
    const noise = () => { if (!ns) { ns = new Float32Array(16384); sd = 777; for (let i = 0; i < ns.length; i++) ns[i] = rnd() * 2 - 1; } return ns; };
    const env = (i, n, a, h) => (i < a ? i / a : h ? Math.min(1, (n - i) / (n * 0.25)) : Math.exp(-5.5 * (i - a) / Math.max(1, n - a))); // h = 一直响到最后才收
    function tone(o, [, f, to, d, v, q = {}]) {
      const i0 = Math.round((q.at || 0) * SR), n = Math.min(Math.round(d * SR), o.length - i0), a = Math.max(1, (q.a || 0.002) * SR), w = q.w || 0, tp = q.tp, r = Math.pow(to / f, 1 / n), kt = tp ? Math.exp(-1 / (tp * SR)) : 0; let i = 0, p = 0, F = f, x = f - to, e = 0;
      return m => { const z = Math.min(n, i + m); for (; i < z; i++) {
        if (!(i & 15)) e = env(i, n, a, 0); if (tp) { F = to + x; x *= kt; } else F *= r; const s = F / SR; p += s; if (p >= 1) p -= 1; let y;
        if (w === 2) { y = 2 * p - 1; if (p < s) { const u = p / s; y -= u + u - u * u - 1; } else if (p > 1 - s) { const u = (p - 1) / s; y -= u * u + u + u + 1; } y *= 0.6; } else if (w === 1) y = 1 - 4 * Math.abs(p - 0.5); else y = Math.sin(6.283185 * p);
        o[i0 + i] += y * e * v; } return i >= n; };
    }
    function wind(o, [, f, to, d, v, q = {}]) { // 一阵风 / 沙：乱数过一个会动的滤波器
      const N = noise(), i0 = Math.round((q.at || 0) * SR), n = Math.min(Math.round(d * SR), o.length - i0), a = Math.max(1, (q.a || 0.003) * SR), k = 1 / (q.q || 1), lp = q.m === 'l', am = q.am || 0, off = (f * 7) & 16383; let i = 0, s1 = 0, s2 = 0, g = 0, a1 = 0, e = 0;
      return m => { const z = Math.min(n, i + m); for (; i < z; i++) {
        if (!(i & 31)) { g = Math.tan(Math.PI * Math.min(0.45, f * Math.pow(to / f, i / n) / SR)); a1 = 1 / (1 + g * (g + k)); e = env(i, n, a, q.h) * (am ? 0.55 + 0.45 * Math.sin(6.283185 * am * i / SR) : 1); }
        const y0 = N[(i + off) & 16383], v3 = y0 - s2, v1 = a1 * (s1 + g * v3), v2 = s2 + g * v1; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; o[i0 + i] += (lp ? v2 : v1 * k * 1.6) * e * v; } return i >= n; };
    }
    const RAT = [1, 2.76, 4.07, 5.4];
    function metal(o, f, d, v, at, R) { // 敲金属：几个不成比例的泛音，越高越快停
      const i0 = Math.round(at * SR), n = Math.min(Math.round(d * SR), o.length - i0), P = (R || RAT).filter(r => f * r < SR * 0.42).map((r, j) => { const w = 6.283185 * f * r / SR, q = Math.exp(-5.5 * (1 + j * 0.7) / (d * SR)); return [2 * q * Math.cos(w), q * q, Math.sin(w) * v / (1 + j * 0.6), 0]; }); let i = 0;
      return m => { const z = Math.min(n, i + m); for (const p of P) { const c = p[0], b = p[1]; let y1 = p[2], y2 = p[3]; for (let j = i; j < z; j++) { o[i0 + j] += y1; const y = c * y1 - b * y2; y2 = y1; y1 = y; } p[2] = y1; p[3] = y2; } i = z; return i >= n; };
    }
    function chain(o, [, f, to, d, v, q]) { // 一串：链子的每一节
      sd = 4001 + Math.round(f); const L = []; for (let i = 0; i < q.n; i++) { const u = i / q.n, j = q.j, t = (q.at || 0) + d * u + (rnd() - 0.5) * j * d / q.n; L.push(metal(o, f * Math.pow(to / f, u) * (1 + (rnd() - 0.5) * j), q.dn, v * (0.6 + 0.4 * rnd()) * (q.dc ? 1 - u : 1), Math.max(0, t), [1, 2.31])); }
      return m => { while (L.length && L[0](m)) { L.shift(); m = Math.floor(m / 2); if (m < 64) break; } return !L.length; };
    }
    const soft = x => { const a = Math.abs(x); return a < 0.6 ? x : Math.sign(x) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); }; // 最大 0.95：不会破
    function* make(n) { // 一段声音从头算到好；每次 yield = 可以先停
      const d = D[n], o = new Float32Array(Math.round(d.d * SR)), N = o.length, B = 512; noise(); yield;
      for (const l of d.L) { const s = l[0] === 't' ? tone(o, l) : l[0] === 'n' ? wind(o, l) : l[0] === 'm' ? metal(o, l[1], l[2], l[3], (l[4] || {}).at || 0, (l[4] || {}).r) : chain(o, l); while (!s(B)) yield; yield; }
      let hx = 0, hy = 0; for (let i = 0; i < N; i++) { const x = Math.tanh(o[i] * d.dr) / Math.min(1.6, d.dr); hy = 0.972 * (hy + x - hx); hx = x; o[i] = hy; if (!(i & 511)) yield; } // 压厚一点（低音会多出中音），再拿掉电话放不出的低音
      if (d.rv) for (const [t, g] of [[0.0231, 0.55], [0.0317, 0.45], [0.0413, 0.35]]) { const T = Math.round(t * SR); let z = 0; for (let i = T; i < N; i++) { z += (o[i - T] - z) * 0.5; o[i] += z * g * d.rv * 3; if (!(i & 511)) yield; } }
      let lx = 0, ly = 0, s = 0, mx = 1e-9; const W = 1600, E = new Float32Array(W); for (let i = 0; i < N; i++) { ly = 0.9428 * (ly + o[i] - lx); lx = o[i]; const e = ly * ly; s += e - E[i % W]; E[i % W] = e; if (s > mx) mx = s; if (!(i & 511)) yield; } // 量 300 Hz 以上最响的 50 毫秒
      const g = Math.pow(10, d.l / 20) / Math.sqrt(mx / W), F = Math.min(N, 320); for (let i = 0; i < N; i++) { o[i] = soft(o[i] * g) * Math.min(1, (i + 1) / 14, (N - 1 - i) / F); if (!(i & 511)) yield; } return o;
    }
    const pcm = n => { const it = make(n); let r; do r = it.next(); while (!r.done); return r.value; }; // 测试 / 匯出用：一次算完
    const put = (n, o) => { const q = Q[n]; try { q.b = new AudioBuffer({ length: o.length, numberOfChannels: 1, sampleRate: SR }); q.b.getChannelData(0).set(o); } catch { q.b = null; q.pcm = o; } }; // 旧 iPhone 不能自己 new：第一次放的时候才包起来
    let wi = 0, it = null, wt = 0;
    function warm() { // 选钩子的时候开始：一次最多 4 毫秒，做完就留着，再打一场不用再做
      if (wt || wi >= NAMES.length) return; const go = () => { wt = 0; const t0 = performance.now(), lim = gouLive() ? 1 : 4; while (wi < NAMES.length && performance.now() - t0 < lim) { if (!it) it = make(NAMES[wi]); const r = it.next(); if (r.done) { put(NAMES[wi++], r.value); it = null; } } if (wi < NAMES.length) wt = setTimeout(go, 20); }; wt = setTimeout(go, 300);
    }
    // ── 放 ──
    let C = null, bus = null, S = [], ser = 0, lvl = 1; // S = 12 条一直接好的线（大小 + 左右），打的时候只新开一个「播放」
    const OLD = { throw: 'gThrow', catch: 'gCatch', caught: 'gCatch', land: 'gLand', hit: 'gPunch', heavy: 'gPunch', hurt: 'gPunch', kill: 'boom', down: 'boom', dead: 'die', win: 'big', lose: 'lose', fKick: 'hit', fSlam: 'boom', blink: 'whoosh', block: 'clack', clank: 'clack', item: 'chip' }; // 还没算好就先用旧的
    const duck = () => { const m = window.__jkRec ? 2 : window.__jkMic || 0; if (!m) return 0.88; /* 0.88：八个最响的一起出也不破音 */ const now = Date.now(); for (const id in MV.talk) if (id !== me.id && now - MV.talk[id] < 900) return 0.28; return m === 2 ? 0.4 : 0.55; }; // 开麦：小声；有人正在讲话：更小声
    function level() { if (!bus) return; const v = sfx.muted ? 0 : duck(); if (v === lvl) return; lvl = v; bus.gain.cancelScheduledValues(0); bus.gain.setTargetAtTime(v, C.currentTime, v < 0.5 ? 0.03 : 0.2); }
    function wire(B) { // 声音引擎换了新的（锁屏、开关麦之后）：线也重新接
      C = B.c; lvl = sfx.muted ? 0 : duck(); bus = C.createGain(); bus.gain.value = lvl; bus.connect(B.out); S = [];
      for (let i = 0; i < STR; i++) { const g = C.createGain(), p = C.createStereoPanner ? C.createStereoPanner() : null; g.gain.value = 0; if (p) { g.connect(p); p.connect(bus); } else g.connect(bus); S.push({ g: g.gain, n: g, p: p && p.pan, id: 0, end: 0, k: 0, s: null, off: 1 }); }
    }
    function fade(s, t, d) { if (s.off || s.end <= t) return; s.off = 1; s.end = t + d * 5; s.g.cancelScheduledValues(t); s.g.setTargetAtTime(0, t, d); try { s.s.stop(s.end); } catch {} }
    const api = {
      play(n, v = 1, x, y, r = 1) {
        const q = Q[n]; let pan = 0;
        if (x != null) { const c = gou && (gou.base || gou.cam); if (!c) return 0; const dx = x - c.x, dy = y - c.y, d2 = dx * dx + dy * dy; v *= 1 / (1 + d2 / 78000); if (v < 0.07) return 0; pan = clamp((gou.rot ? -dy : dx) / 430, -0.85, 0.85); } // 280 远 = 一半；直着拿的时候地图是转 90 度的
        if (sfx.muted) return 0; if (!q.b && !q.pcm) { if (OLD[n]) sfx[OLD[n]](v); return 0; }
        const B = sfx.bus(); if (!B) return 0; if (B.c !== C) wire(B); level(); const t = C.currentTime, k = D[n].k;
        if (x != null) { const w = performance.now() / 1000; if (w - q.last < 0.04 && w >= q.last) return 0; q.last = w; } // 别人那边同一下出两次：一次就好。用手机的时钟，不用 C.currentTime：走后路（普通 <audio>）的时候那个一直是 0，响一次之后就不响了
        if (!q.b) { q.b = C.createBuffer(1, q.pcm.length, SR); q.b.getChannelData(0).set(q.pcm); q.pcm = null; }
        let on = 0, fr = null, low = null; for (const s of S) { if (s.end <= t) { if (!fr) fr = s; } else if (!s.off) { on++; if (!low || s.k < low.k || (s.k === low.k && s.id < low.id)) low = s; } }
        if (on >= MAX) { if (low.k > k) return 0; fade(low, t, 0.005); } if (!fr) return 0; // 满了：让最不重要、最旧的先停
        const s = fr, a = C.createBufferSource(); a.buffer = q.b; if (r !== 1) a.playbackRate.value = r; a.connect(s.n); s.g.cancelScheduledValues(0); s.g.setValueAtTime(v, t); if (s.p) s.p.setValueAtTime(pan, t); a.start(t); s.s = a; s.k = k; s.off = 0; s.end = t + D[n].d / r + 0.01; return (s.id = ++ser);
      },
      stop(id) { if (!id || !C) return; for (const s of S) if (s.id === id) return fade(s, C.currentTime, 0.012); },
      cut() { if (C) for (const s of S) fade(s, C.currentTime, 0.02); },
      pre() { if (!sfx.ctx || sfx.muted) return; const B = sfx.bus(); if (B && B.c !== C) wire(B); }, // 开打前先接好线
      tick(G, el) { // 一秒约 16 次：技能好了、血少、最后五秒
        level(); const m = gou.me, o = gou.sn || (gou.sn = { h: 0, f: 0, hp: 100, s: 0, b: 0 }), on = G.ph === 'play' && el >= 0 && el < GOU.R_TIME;
        if (on && gouIn(G, me.id) && !m.out) {
          if (m.hcd <= 0 && o.h > 0 && o.h < 0.2) api.play('ready', 1); if (m.fcd <= 0 && o.f > 0 && o.f < 0.2) api.play('ready', 0.8, null, null, 1.335); // 🪝 好了 / ⚡ 好了（高一点）
          if (m.hp <= GOU.H_DMG && m.hp > 0) { if (o.hp > GOU.H_DMG) { api.play('low', 1); o.b = el + 1.2; } else if (el >= o.b) { api.play('beat', 1); o.b = el + 1.15; } } // 再被勾一次就倒：先警告，再心跳
          o.h = m.hcd; o.f = m.fcd; o.hp = m.hp;
        } else { o.h = o.f = 0; o.hp = 100; }
        const s = on ? Math.ceil(GOU.R_TIME - el) : 0; if (s !== o.s) { if (s > 0 && s <= 5 && o.s) api.play('tick', 1, null, null, [0, 1.5, 1.33, 1.19, 1.06, 1][s]); o.s = s; }
      },
      warm, pcm, names: NAMES, def: D, SR, get left() { return NAMES.length - wi; }, get voices() { const t = C ? C.currentTime : 0; return S.filter(s => !s.off && s.end > t).length; }, get level() { return lvl; },
    };
    const tg = sfx.toggle; sfx.toggle = function () { const r = tg.call(sfx); if (r) api.cut(); level(); return r; }; // 按静音：正在响的也马上停
    return api;
  })();
