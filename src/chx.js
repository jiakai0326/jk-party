  // ═══ chx.js · 共用人物 ═══
  // 每个玩家在外面选好一个人物，所有游戏里都是同一个人。用法看 docs/ART.md。
  // 一份设计（CHX 里每一格的 mk + paint）→ 三种画法：chx3（three.js 骨架人）、chx2（2D 画布，用同一个模型在 CPU 画成小图再存起来）、chxImg（头像，不用 three、没网也行）。
  // 尺寸单位：标准身高 = 1，脚底 y = 0，脸朝 +Z，人物的左手在 +X。
  const CHX_INK = '#2a1b3d';
  const CHX_BONES = ['hips', 'chest', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR', 't1', 't2', 't3', 'eL', 'eR', 'c1', 'c2'];
  const CHX_PAR = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13, 0, 15, 16, 2, 2, 1, 20];
  const CHX_BI = {}; CHX_BONES.forEach((b, i) => (CHX_BI[b] = i));
  const chxSS = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a || 1e-9))); return t * t * (3 - 2 * t); };
  const chxLp = (a, b, t) => a + (b - a) * t;
  const chxHex = {}; // '#rrggbb' -> [r,g,b] 0..1
  const chxRGB = h => { h = h.slice(1); if (h.length < 6) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; const n = parseInt(h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const chxMix = (a, b, t) => { const x = chxRGB(a), y = chxRGB(b); return '#' + x.map((v, i) => Math.round(chxLp(v, y[i], t) * 255).toString(16).padStart(2, '0')).join(''); };

  // ───────── 小数学：四元数 [x,y,z,w] ─────────
  const chxQm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const chxQi = q => [-q[0], -q[1], -q[2], q[3]];
  const chxQe = (x, y, z) => { const a = Math.sin(x / 2), b = Math.cos(x / 2), c = Math.sin(y / 2), d = Math.cos(y / 2), e = Math.sin(z / 2), f = Math.cos(z / 2); return chxQm(chxQm([0, c, 0, d], [a, 0, 0, b]), [0, 0, e, f]); }; // 先滚、再俯仰、再转身
  const chxQv = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  const chxQl = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, r = [0, 1, 2, 3].map(i => a[i] * (1 - t) + b[i] * s * t), l = Math.hypot(...r) || 1; return r.map(v => v / l); };
  const chxN3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const chxX = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const chxQax = (X, Y, Z) => { // 三个轴 -> 四元数
    const a = X[0], b = Y[1], c = Z[2], t = a + b + c; let s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; }
    if (a > b && a > c) { s = Math.sqrt(1 + a - b - c) * 2; return [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; }
    if (b > c) { s = Math.sqrt(1 + b - a - c) * 2; return [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; }
    s = Math.sqrt(1 + c - a - b) * 2; return [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s];
  };
  // 两节骨头的 IK：从关节到目标 v，长 a、b；弯的方向 p（膝盖往前、手肘往后）。sg = -1 膝盖 / 1 手肘。回传 [上节, 下节（相对上节）]
  const chxIK = (v, a, b, p, sg) => {
    let L = Math.hypot(v[0], v[1], v[2]) || 1e-6; const n = [v[0] / L, v[1] / L, v[2] / L]; L = Math.max(Math.abs(a - b) + 1e-4, Math.min(a + b - 1e-4, L));
    const dp = n[0] * p[0] + n[1] * p[1] + n[2] * p[2], q = chxN3([p[0] - n[0] * dp, p[1] - n[1] * dp, p[2] - n[2] * dp]);
    const c = (a * a + L * L - b * b) / (2 * a * L), s = Math.sqrt(Math.max(0, 1 - c * c));
    const k = [0, 1, 2].map(i => (n[i] * c + q[i] * s) * a), kd = chxN3(k), fd = chxN3([0, 1, 2].map(i => n[i] * L - k[i]));
    const X = chxN3(chxX(n, q)).map(i => i * sg);
    const fr = d => { const Y = [-d[0], -d[1], -d[2]], Z = chxN3(chxX(X, Y)); return chxQax(X, Y, Z); };
    const u = fr(kd), w = fr(fd); return [u, chxQm(chxQi(u), w)];
  };

  // ───────── 造型工具：全部用公式做出来的圆滑零件，合成一个网格 ─────────
  const chxSpl = (pts, s) => { // Catmull-Rom，pts 每个是一串数字
    const n = pts.length - 1, x = Math.max(0, Math.min(1, s)) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)];
    return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
  };
  const CHX_TQ = 0.3; // 贴图一格 = 半径 0.3（单位身高）；画笔单位 1 = 0.25
  function chxBuild(d, lod) { // lod：-1 特写（选人画面、头像）、0 平常、1 远的 / 人多
    const P = [], U = [], C = [], J = [], W = [], O = [], I = [], bind = chxBind(d, 1), H = d.s.head, dY = chxLeg(d), er = lod < 0 ? 0.0007 : lod ? 0.0205 : 0.0064, q = lod < 0 ? 1 : lod ? 0.4 : 0.6, hc = [bind[2][0] + (H.c[0] || 0), bind[2][1] + H.c[1], bind[2][2] + H.c[2]];
    const seg = (n, R) => { const k = Math.min(n * (lod < 0 ? 1.1 : 1), Math.PI * Math.sqrt((R || 0.05) / (2 * er))); return Math.max(lod < 0 ? 6 : 4, Math.round(k / 2) * 2); }; // 圆的误差小过 er
    const oln = (o, R) => (o.ol != null ? o.ol : R < 0.011 ? 0 : 0.3 + 0.7 * chxSS(0.012, 0.045, R)); // 小零件外线细，免得变成刮痕
    const skip = (R, o) => lod === 1 && !o.keep && R < 0.0145;
    let NR = [], cur = null;
    const vert = (p, col, o, uv) => {
      const c = chxRGB(col), w = o.wf ? o.wf(p[0], p[1], p[2]) : [[o.b || 'chest', 1]];
      P.push(p[0], chxWarp(p[1], dY), p[2]); C.push(c[0], c[1], c[2]); U.push(uv ? uv[0] : 0.004, uv ? uv[1] : 0.004); O.push(o.ol == null ? 1 : o.ol, o.gl || 0);
      for (let k = 0; k < 4; k++) { J.push(w[k] ? CHX_BI[w[k][0]] : 0); W.push(w[k] ? w[k][1] : 0); }
      return P.length / 3 - 1;
    };
    const part = fn => { // 同一个 part 里位置一样的点共用法线（圆滑），然后保证面朝外
      const s = P.length / 3, si = I.length; fn(); const e = P.length / 3; let vol = 0, cx = 0, cy = 0, cz = 0; const n = e - s;
      for (let i = s; i < e; i++) { cx += P[i * 3] / n; cy += P[i * 3 + 1] / n; cz += P[i * 3 + 2] / n; }
      const acc = new Map(), key = i => Math.round(P[i * 3] * 5e3) + ',' + Math.round(P[i * 3 + 1] * 5e3) + ',' + Math.round(P[i * 3 + 2] * 5e3), ks = []; for (let i = s; i < e; i++) ks.push(key(i));
      const fc = [];
      for (let t = si; t < I.length; t += 3) {
        const [a, b, c] = [I[t], I[t + 1], I[t + 2]], A = [P[a * 3] - cx, P[a * 3 + 1] - cy, P[a * 3 + 2] - cz], B = [P[b * 3] - cx, P[b * 3 + 1] - cy, P[b * 3 + 2] - cz], D = [P[c * 3] - cx, P[c * 3 + 1] - cy, P[c * 3 + 2] - cz];
        const nr = chxX([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [D[0] - A[0], D[1] - A[1], D[2] - A[2]]); vol += A[0] * nr[0] + A[1] * nr[1] + A[2] * nr[2]; fc.push(nr);
      }
      const sg = vol < 0 ? -1 : 1;
      for (let t = si, f = 0; t < I.length; t += 3, f++) {
        for (let k = 0; k < 3; k++) { const kk = ks[I[t + k] - s], v = acc.get(kk) || [0, 0, 0]; v[0] += fc[f][0] * sg; v[1] += fc[f][1] * sg; v[2] += fc[f][2] * sg; acc.set(kk, v); }
        if (sg < 0) { const x = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = x; }
      }
      for (let i = 0; i < n; i++) { const v = chxN3(acc.get(ks[i]) || [0, 1, 0]); NR.push(v[0], v[1], v[2]); }
    };
    // rows：[{f:u=>[x,y,z], c:颜色}]，一圈一圈连起来；u0..u1 是绕的范围
    const loft = (rows, nu, o, u0 = 0, u1 = 1, uvf) => {
      let prev = null, pc = null;
      rows.forEach((r, i) => {
        const ring = []; for (let k = 0; k <= nu; k++) { const u = u0 + (u1 - u0) * k / nu, p = r.f(u); ring.push(vert(p, typeof r.c === 'function' ? r.c(u, p) : r.c, o, uvf && uvf(p, u))); }
        if (prev && !r.brk) for (let k = 0; k < nu; k++) { I.push(prev[k], prev[k + 1], ring[k], prev[k + 1], ring[k + 1], ring[k]); }
        prev = ring; pc = r.c;
      });
    };
    const cutRows = (vs, f, o) => { // 颜色分段：o.c 一个颜色，或 o.cs = [[从 v, 颜色], ...]
      const out = [], cs = o.cs || [[0, o.c]]; let ci = 0;
      const cuts = cs.slice(1).map(x => x[0]), all = [...new Set([...vs, ...cuts])].sort((a, b) => a - b);
      all.forEach(v => { out.push({ f: f(v), c: cs[ci][1], v }); if (ci + 1 < cs.length && Math.abs(cs[ci + 1][0] - v) < 1e-9) { ci++; out.push({ f: f(v), c: cs[ci][1], v, brk: 1 }); } });
      return out;
    };
    const place = o => { const rq = o.rot ? chxQe(...o.rot) : null, at = o.at || [0, 0, 0]; return p => { if (o.df) p = o.df(p); if (rq) p = chxQv(rq, p); return [p[0] + at[0], p[1] + at[1], p[2] + at[2]]; }; };
    const B = {
      d, lod, lo: lod === 1, hd: lod < 0, bind, hc, part, seg, dY,
      ball(at, r, o) { // 超椭球：p 直的方向多方、q 横的方向多方（2 = 圆）
        const Rm = Math.max(...r), Rs = [...r].sort((a, b) => a - b)[1]; if (skip(Rs, o)) return; o = { ...o, ol: oln(o, Rs) };
        const pl = place({ ...o, at }), pp = o.p || 2, qq = o.q || 2, nu = seg(o.nu || 30, Math.max(r[0], r[2]) * (qq > 3 ? 1.6 : 1)), nv = Math.max(lod === 1 ? 3 : 4, Math.round(Math.min((o.nv || 24) * (lod < 0 ? 1.1 : 1), Math.PI * Math.sqrt(Rm * (pp > 3 ? 1.5 : 1) * 0.36 / (2 * er))))), S = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), 2 / e);
        const f = v => u => { const a = v * Math.PI, b = u * Math.PI * 2, s = Math.max(0, Math.sin(a)); return pl([r[0] * S(s, pp) * S(Math.cos(b), qq), r[1] * S(Math.cos(a), pp), r[2] * S(s, pp) * S(Math.sin(b), qq)]); };
        part(() => loft(cutRows(Array.from({ length: nv + 1 }, (_, i) => i / nv), f, o), nu, o));
      },
      tube(pts, o) { // 沿着曲线的管子，两头圆；点 = [x,y,z,半径]；o.el = 前后压扁的比例
        const Rm = Math.max(...pts.map(p => p[3])); if (skip(Rm, o)) return; o = { ...o, ol: oln(o, Rm) }; const nu = Math.max(lod < 0 ? 6 : 4, seg(o.nu || 16, Rm)), nv = Math.max(pts.length > 2 ? (lod === 1 ? 2 : 3) : 1, Math.min(o.nv || 8, Math.round((o.nv || 8) * (lod < 0 || (o.keepV && lod < 1) ? 1 : lod ? 0.3 : 0.46)))), nc = o.flat ? 1 : lod < 0 ? 4 : lod || Rm < 0.02 ? 1 : 2, pl = place(o), S = s => chxSpl(pts, s), el = o.el || 1;
        const T = s => { const a = S(Math.max(0, s - 0.01)), b = S(Math.min(1, s + 0.01)); return chxN3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); };
        let ref = o.up || (Math.abs(T(0)[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1]); const rows = [], fr = s => { const t = T(s), k = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2], X = chxN3([ref[0] - t[0] * k, ref[1] - t[1] * k, ref[2] - t[2] * k]); ref = X; return [X, chxX(t, X), t]; };
        const cs = o.cs || [[0, o.c]], colAt = s => { let c = cs[0][1]; for (const x of cs) if (s >= x[0] - 1e-6) c = x[1]; return c; };
        const add = (s, off, k, c, brk) => { const p = S(s), F = fr(s), r = Math.max(0, p[3]) * k; rows.push({ c, brk, f: u => { const a = u * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r * el, z = off * p[3]; return pl([0, 1, 2].map(i => p[i] + F[0][i] * x + F[1][i] * y + F[2][i] * z)); } }); };
        for (let i = 0; i < nc; i++) { const a = i / nc * Math.PI / 2; add(0, o.flat ? 0 : -Math.cos(a) * (nc < 2 ? 0.7 : 1), Math.sin(a), cs[0][1]); }
        const ss = [...new Set([...Array.from({ length: nv + 1 }, (_, i) => i / nv), ...cs.slice(1).map(x => x[0])])].sort((a, b) => a - b);
        ss.forEach(s => { const j = cs.findIndex((x, i) => i && Math.abs(x[0] - s) < 1e-9); if (j > 0) { add(s, 0, 1, cs[j - 1][1]); add(s, 0, 1, cs[j][1], 1); } else add(s, 0, 1, colAt(s)); });
        for (let i = nc - 1; i >= 0; i--) { const a = i / nc * Math.PI / 2; add(1, o.flat ? 0 : Math.cos(a) * (nc < 2 ? 0.7 : 1), Math.sin(a), colAt(1)); }
        part(() => loft(rows, nu, o));
      },
      lathe(prof, o) { // 转出来的形状：prof [[半径, 高], ...]；o.sm 平滑；o.ez 前后比例；o.wav 边缘波浪
        const Rm = Math.max(...prof.map(p => p[0])); if (skip(Rm, o)) return; o = { ...o, ol: oln(o, Rm) }; const nu = Math.max(o.wavn && lod < 1 ? o.wavn : 0, seg(o.nu || 40, Rm)), nv = o.sm ? Math.max(Math.ceil(prof.length * (lod === 1 ? 0.6 : 1)), seg(o.nv || 24, 0.09)) : prof.length - 1, pl = place(o), ez = o.ez || 1, qq = o.q || 2, S = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), 2 / e);
        const f = v => u => { const p = o.sm ? chxSpl(prof, v) : prof[Math.round(v * nv)], a = u * Math.PI * 2, r = Math.max(0, p[0]) * (o.wav ? 1 + o.wav(a, v) : 1); return pl([r * S(Math.cos(a), qq), p[1], r * S(Math.sin(a), qq) * ez]); };
        part(() => loft(o.sm ? cutRows(Array.from({ length: nv + 1 }, (_, i) => i / nv), f, o) : prof.map((x, i) => ({ f: f(i / nv), c: x[2] || o.c, brk: x[3] })), nu, o));
      },
      ring(at, R, r, o) { if (skip(r, o)) return; o = { ...o, ol: oln(o, r * 1.2) }; const nu = Math.max(6, lod < 1 && o.wavn || 0, seg(o.nu || 40, R)), nv = Math.max(lod === 1 ? 3 : 4, seg(o.nv || 10, r * (lod === 1 ? 0.3 : 0.8))), pl = place({ ...o, at }), a0 = o.a0 || 0, a1 = o.a1 == null ? 1 : o.a1; part(() => loft(Array.from({ length: nu + 1 }, (_, i) => ({ c: o.c, f: u => { const a = (a0 + (a1 - a0) * i / nu) * Math.PI * 2, b = u * Math.PI * 2, k = R + Math.cos(b) * r; return pl([Math.cos(a) * k, Math.sin(b) * r * (o.el || 1), Math.sin(a) * k * (o.ez || 1)]); } })), nv, o)); }, // 躺平的圈（甜甜圈）
      puff(sh, th, o) { // 2D 形状吹胖（耳朵、鳍、叶子、星星）：sh = [[x,y],...] 从中心看得到整圈
        const Rm = Math.max(...sh.map(p => Math.hypot(p[0], p[1]))); if (skip(Rm, o)) return; o = { ...o, ol: oln(o, Rm * 0.6) }; const pl = place(o), nu = o.sharp ? Math.max(sh.length, lod < 0 ? sh.length * 2 : 0) : Math.max(sh.length, seg(o.nu || 26, Rm * 1.4)), nv = lod < 0 ? 8 : lod ? 2 : 4, n = sh.length, cx = o.cen || [sh.reduce((a, p) => a + p[0], 0) / n, sh.reduce((a, p) => a + p[1], 0) / n], S = u => { const x = (u % 1) * n, i = Math.floor(x), t = x - i, g = k => sh[(i + k + n) % n]; if (o.sharp) return [0, 1].map(k => chxLp(g(0)[k], g(1)[k], t)); const a = g(-1), b = g(0), c = g(1), e = g(2); return [0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t)); };
        part(() => loft(Array.from({ length: nv + 1 }, (_, i) => { const a = i / nv * Math.PI, k = Math.pow(Math.sin(a), 0.7), z = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.8) * th; return { c: o.c, f: u => { const s = S(u); return pl([cx[0] + (s[0] - cx[0]) * k, cx[1] + (s[1] - cx[1]) * k, z]); } }; }), nu, o));
      },
      // 头：d.s.head = {c, r:[x,y,z], p, q, tp 下巴收窄, bumps:[[方向x,y,z, 高, 宽]]}；u 从左边 +X 往前绕，v 从头顶 0 到下巴 1
      hp(u, v, g = 0) {
        const a = v * Math.PI, b = u * Math.PI * 2, S = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), 2 / e), s = Math.max(0, Math.sin(a)), pp = H.p || 2.2, qq = H.q || 2.1, dr = [s * Math.cos(b), Math.cos(a), s * Math.sin(b)];
        let x = (H.r[0] + g) * S(s, pp) * S(dr[0] / (s || 1), qq), y = (H.r[1] + g) * S(dr[1], pp), z = (H.r[2] + g) * S(s, pp) * S(dr[2] / (s || 1), qq);
        const k = 1 - (H.tp || 0) * y / H.r[1]; x *= k; z *= k;
        for (const m of H.bumps || []) { const l = Math.hypot(m[0], m[1], m[2]), dt = Math.max(-1, Math.min(1, (m[0] * dr[0] + m[1] * dr[1] + m[2] * dr[2]) / l)), an = Math.acos(dt) / m[4], w = Math.exp(-an * an) * m[3]; x += m[0] / l * w; y += m[1] / l * w; z += m[2] / l * w; }
        return [hc[0] + x, hc[1] + y, hc[2] + z];
      },
      uvq(p, u, body) { const fr = u <= 0.5 + 1e-9, cx = body ? 0 : hc[0], cy = body ? 0.35 : hc[1], x = Math.max(0.01, Math.min(0.99, ((fr ? p[0] - cx : cx - p[0]) / CHX_TQ + 1) / 2)), y = Math.max(0.01, Math.min(0.99, ((cy - p[1]) / CHX_TQ + 1) / 2)); return [(x + (fr ? 0 : 1)) / 2, (y + (body ? 1 : 0)) / 2]; },
      head(o = {}) {
        const nu = seg(o.nu || 48, 0.25), nv = lod < 0 ? o.nv || 30 : lod ? 8 : H.p > 4 ? 15 : 13, rows = Array.from({ length: nv + 1 }, (_, i) => ({ c: '#ffffff', f: u => B.hp(u, i / nv) })), op = { b: 'head', gl: d.s.gl || 0, ...o };
        part(() => { for (const [a, b] of [[0, 0.5], [0.5, 1]]) loft(rows, nu / 2, op, a, b, (p, u) => B.uvq(p, a ? Math.max(0.5001, u) : u)); });
      },
      // 贴着头的一层壳：头发、帽子、头带、胡子。v0/v1 = u => v（从哪里到哪里），g = 厚
      shell(v0, v1, g, o) {
        const nu = seg(o.nu || 40, 0.25 * ((o.u1 == null ? 1 : o.u1) - (o.u0 || 0))), nv = lod < 0 ? o.nv || 12 : Math.max(lod ? 3 : 4, Math.round((o.nv || 12) * (lod ? 0.25 : 0.42))), F = x => (typeof x === 'function' ? x : () => x), a = F(v0), b = F(v1), G = F(g), pw = o.pw || 6, op = { b: 'head', ...o }, u0 = o.u0 || 0, u1 = o.u1 == null ? 1 : o.u1;
        const rows = Array.from({ length: nv + 1 }, (_, i) => { const t = i / nv; return { c: o.c, f: u => { const s = a(u) < 1e-6 ? t : t * 2 - 1; let k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), pw)), 0.5); if (u1 - u0 < 0.999) { const w = Math.abs((u - u0) / (u1 - u0) * 2 - 1); k *= Math.pow(Math.max(0, 1 - Math.pow(w, pw)), 0.5); } const p = B.hp(u, chxLp(a(u), b(u), t), -0.012 + (G(u) + 0.012) * k); return o.df ? o.df(p, u, t) : p; } }; });
        part(() => loft(rows, nu, op, u0, u1));
      },
      // 雨帽 / 头套：从后脑往前包，t1(绕脸的角度) = 包到哪里（弧度，1.57 = 一半）
      hood(t1, g, o) {
        const nu = seg(o.nu || 40, 0.25), nv = lod < 0 ? 18 : lod ? 6 : 9, op = { b: 'head', ...o };
        part(() => loft(Array.from({ length: nv + 1 }, (_, i) => { const t = i / nv; return { c: o.c, f: u => { const f = u * Math.PI * 2, th = t * t1(f), dr = [Math.sin(th) * Math.cos(f), Math.sin(th) * Math.sin(f), -Math.cos(th)], k = Math.pow(Math.max(0, 1 - Math.pow(t, o.pw || 9)), 0.5), p = B.hp((Math.atan2(dr[2], dr[0]) / chxTau + 1) % 1, Math.acos(Math.max(-1, Math.min(1, dr[1]))) / Math.PI, -0.012 + (g + 0.012) * k); return o.df ? o.df(p, f, t) : p; } }; }), nu, op));
      },
      // 身体：d.s.body = [[y, 半宽, 半深, 往前], ...] 从下到上
      torso(o = {}) {
        const nu = seg(o.nu || 40, 0.16), nv = lod < 0 ? o.nv || 20 : lod ? 5 : Math.round((o.nv || 20) * 0.45), pr = d.s.body, qq = d.s.bq || 2.2, S = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), 2 / e), y0 = pr[0][0], y1 = pr[pr.length - 1][0];
        const f = v => u => { const p = chxSpl(pr, v), a = u * Math.PI * 2, k = Math.pow(Math.max(0, Math.min(1, v * 9)), 0.5) * Math.pow(Math.max(0, Math.min(1, (1 - v) * 9)), 0.5); return [p[1] * k * S(Math.cos(a), qq), p[0], p[2] * k * S(Math.sin(a), qq) + (p[3] || 0)]; };
        const vs = lod < 0 ? [0, 0.004, 0.02, 0.05, 0.1] : [0, 0.03, 0.1]; for (let i = 1; i < nv - 1; i++) vs.push(0.1 + 0.8 * i / (nv - 1)); vs.push(...(lod < 0 ? [0.9, 0.95, 0.98, 0.996, 1] : [0.9, 0.97, 1]));
        const rows = vs.map(v => ({ c: '#ffffff', f: f(v) })), op = { wf: B.wBody, gl: 0.05, ...o };
        part(() => { for (const [a, b] of [[0, 0.5], [0.5, 1]]) loft(rows, nu / 2, op, a, b, (p, u) => B.uvq(p, a ? Math.max(0.5001, u) : u, 1)); });
      },
      // 贴着身体的一层（外套下摆、围裙边、腰带）：y0..y1，厚 g
      wrap(y0, y1, g, o) {
        const nu = seg(o.nu || 40, 0.16), nv = lod < 0 ? o.nv || 8 : lod ? 2 : 3, pr = d.s.body, qq = d.s.bq || 2.2, S = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), 2 / e), F = x => (typeof x === 'function' ? x : () => x), a0 = F(y0), a1 = F(y1), G = F(g), u0 = o.u0 || 0, u1 = o.u1 == null ? 1 : o.u1;
        const R = y => { let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; chxSpl(pr, m)[0] < y ? (lo = m) : (hi = m); } return chxSpl(pr, lo); };
        part(() => loft(Array.from({ length: nv + 1 }, (_, i) => { const t = i / nv; return { c: o.c, f: u => { const y = chxLp(a0(u), a1(u), t), p = R(y), a = u * Math.PI * 2; let k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), o.pw || 6)), 0.5); if (u1 - u0 < 0.999) { const w = Math.abs((u - u0) / (u1 - u0) * 2 - 1); k *= Math.pow(Math.max(0, 1 - Math.pow(w, 8)), 0.5); } const e = -0.01 + (G(t, u) + 0.01) * k; return [(p[1] + e) * S(Math.cos(a), qq), y, (p[2] + e) * S(Math.sin(a), qq) + (p[3] || 0)]; } }; }), nu, { wf: B.wBody, ...o }, u0, u1));
      },
      wBody: (x, y) => { const t = chxSS(bind[0][1] + 0.01, bind[1][1] + 0.05, y); return t <= 0 ? [['hips', 1]] : t >= 1 ? [['chest', 1]] : [['hips', 1 - t], ['chest', t]]; },
      wArm: s => { const y = bind[s > 0 ? 4 : 7][1], L = s > 0 ? 'L' : 'R'; return (x, yy) => { const t = chxSS(y + 0.028, y - 0.028, yy); return [['ua' + L, 1 - t], ['fa' + L, t]]; }; },
      wLeg: s => { const y = bind[s > 0 ? 10 : 13][1], hy = bind[9][1], L = s > 0 ? 'L' : 'R'; return (x, yy) => { const t = chxSS(y + 0.03, y - 0.03, yy), h = chxSS(hy - 0.01, hy + 0.05, yy) * 0.7; return h > 0 ? [['th' + L, 1 - h], ['hips', h]] : [['th' + L, 1 - t], ['sh' + L, t]]; }; },
      both: fn => { fn(1, 'L'); fn(-1, 'R'); },
      count: () => I.length / 3,
      cull() { // 看不到的三角形拿掉：塌成一条线的、埋在头或身体里面的
        const pr = d.s.body, dd = (a, b) => Math.abs(P[a * 3] - P[b * 3]) + Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-5, uw = y => { let lo = -0.1, hi = 1.6; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; chxWarp(m, dY) < y ? (lo = m) : (hi = m); } return lo; };
        const inn = []; for (let i = 0; i < P.length / 3; i++) { const b = W[i * 4] > 0.99 ? J[i * 4] : -1, x = P[i * 3], y = uw(P[i * 3 + 1]), z = P[i * 3 + 2]; let k = 0;
          if (b === 2) { const X = x - hc[0], Y = y - hc[1], Z = z - hc[2], l = Math.hypot(X, Y, Z) || 1e-6, p = B.hp((Math.atan2(Z, X) / chxTau + 1) % 1, Math.acos(Math.max(-1, Math.min(1, Y / l))) / Math.PI, 0), pl = Math.hypot(p[0] - hc[0], p[1] - hc[1], p[2] - hc[2]); k = l < pl * 0.94 - 0.004 ? 1 : 0; }
          else if (b === 1 && y > pr[0][0] && y < pr[pr.length - 1][0]) { let lo = 0, hi = 1; for (let q = 0; q < 12; q++) { const m = (lo + hi) / 2; chxSpl(pr, m)[0] < y ? (lo = m) : (hi = m); } const p = chxSpl(pr, lo); k = Math.hypot(x / p[1], (z - (p[3] || 0)) / p[2]) < 0.88 ? 2 : 0; }
          inn.push(k); }
        const o = []; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (dd(a, b) || dd(b, c) || dd(a, c) || (inn[a] && inn[a] === inn[b] && inn[b] === inn[c])) continue; o.push(a, b, c); } I.length = 0; for (const v of o) I.push(v);
      },
      out: () => (B.cull(), { P: new Float32Array(P), N: new Float32Array(NR), U: new Float32Array(U), C: new Float32Array(C), J: new Uint8Array(J), W: new Float32Array(W), O: new Float32Array(O), I: P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I), bind: chxBind(d) }),
    };
    return B;
  }
  // 腿拉长：脚踝到屁股这一段拉长 d.s.leg（默认 0.24 = 24%），上面整个往上移。造型的数字照没拉长的写
  const chxLeg = d => ((d.s.hipY || 0.225) - (d.s.ank || 0.05)) * (d.s.leg == null ? 0.24 : d.s.leg);
  const chxWarp = (y, dY) => y + dY * Math.max(0, Math.min(1, (y - 0.06) / 0.15));
  const chxTop = d => (d.s.nkY || 0.525) + d.s.head.c[1] + d.s.head.r[1] + chxLeg(d); // 头顶（不算耳朵、帽子、盖子）= h
  // 骨头的位置（站直、手垂下）。每个人物可以改 d.s 里的数字 = 不同身材
  function chxBind(d, raw) {
    const s = d.s, hy = s.hipY || 0.225, hx = s.hipX || 0.07, an = s.ank || 0.05, kn = (hy + an) / 2, cy = s.chY || 0.33, ny = s.nkY || 0.525, sx = s.shX || 0.135, sy = s.shY || 0.465, au = s.au || 0.1, af = s.af || 0.09, t = s.tail || [[0, 0.24, -0.1], [0, 0.26, -0.2], [0, 0.32, -0.3]], e = s.ear || [0.15, 0.9, 0], c = s.cape || [[0, 0.5, -0.1], [0, 0.38, -0.14]];
    const L = [[0, hy + 0.02, 0], [0, cy, 0], [0, ny, 0]]; for (const g of [1, -1]) L.push([sx * g, sy, 0], [sx * g, sy - au, 0], [sx * g, sy - au - af, 0]); for (const g of [1, -1]) L.push([hx * g, hy, 0], [hx * g, kn, 0], [hx * g, an, 0]);
    L.push(...t, [e[0], e[1], e[2]], [-e[0], e[1], e[2]], ...c); if (raw) return L; const dY = chxLeg(d); return L.map(v => [v[0], chxWarp(v[1], dY), v[2]]);
  }

  // ───────── 姿势 ─────────
  // 一个姿势 = 一串数字，所以两个动作可以直接混（cross-fade）。
  // x y z ra rb rc sq：整个人（绕身体中心转；ra 往前倒、rb 往左转、rc 往右歪）；h* 屁股、c* 上身、n* 头（a 前后 b 左右转 c 歪）；
  // Lx Ly Lz / Rx Ry Rz：手的位置，从肩膀算，单位 = 手臂长，x 往外、z 往前；Le 手肘抬多高；La Lb Lc 手掌转；Ll = 1 手掌永远朝前（拿枪）；
  // vl vr = 1：左 / 右手比 ✌（只有 d.s.vf 的人有手指）
  // Fx Fy Fz Fp Fw / G*：左 / 右脚从站的位置移多少、脚尖往下、脚尖往外；ta tb 尾巴；ea 耳朵；aw 要不要跟着瞄准上下；st 手臂拉长（0.3 = 长三成）
  const CHX_PK = 'x y z ra rb rc sq hx hy hz ha hb hc ca cb cc na nb nc Lx Ly Lz Le La Lb Lc Ll Rx Ry Rz Re Ra Rb Rc Rl Fx Fy Fz Fp Fw Gx Gy Gz Gp Gw ta tb ea aw st gd vl vr'.split(' ');
  const chxP0 = d => { const o = {}; for (const k of CHX_PK) o[k] = 0; o.sq = 1; o.Lx = o.Rx = 0.4 + (d.s.armOut || 0); o.Ly = o.Ry = -0.88; o.Lz = o.Rz = 0.12; o.Le = o.Re = 0.25; o.Fw = o.Gw = 0.18; return o; };
  const chxMixP = (a, b, t) => { const o = {}; for (const k of CHX_PK) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
  // ───────── 每一格用的快版 ─────────
  // 全部写进先准备好的数组（Float64Array），一格都不生新东西，手机才不会一直停下来收垃圾。chxSolve 是包一层的旧样子，给测试和 2D 用。
  const chxQM = (o, n, a, i, b, j) => { const x = a[i], y = a[i + 1], z = a[i + 2], w = a[i + 3], X = b[j], Y = b[j + 1], Z = b[j + 2], W = b[j + 3]; o[n] = w * X + x * W + y * Z - z * Y; o[n + 1] = w * Y - x * Z + y * W + z * X; o[n + 2] = w * Z + x * Y - y * X + z * W; o[n + 3] = w * W - x * X - y * Y - z * Z; };
  const chxQC = (o, n, a, i) => { o[n] = -a[i]; o[n + 1] = -a[i + 1]; o[n + 2] = -a[i + 2]; o[n + 3] = a[i + 3]; };
  const chxQE = (o, n) => { const e = chxE, a = Math.sin(e[0] / 2), b = Math.cos(e[0] / 2), c = Math.sin(e[1] / 2), d = Math.cos(e[1] / 2), s = Math.sin(e[2] / 2), f = Math.cos(e[2] / 2), x = d * a, y = c * b, z = -c * a, w = d * b; o[n] = x * f + y * s; o[n + 1] = y * f - x * s; o[n + 2] = w * s + z * f; o[n + 3] = w * f - z * s; }; // 角度放在 chxE
  const chxQV = (o, n, q, i, v, j) => { const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3], X = v[j], Y = v[j + 1], Z = v[j + 2], a = 2 * (y * Z - z * Y), b = 2 * (z * X - x * Z), c = 2 * (x * Y - y * X); o[n] = X + w * a + y * c - z * b; o[n + 1] = Y + w * b + z * a - x * c; o[n + 2] = Z + w * c + x * b - y * a; };
  const chxE = new Float64Array(3), chxVS = new Float64Array(3), chxVP = new Float64Array(3), chxVR = new Float64Array(3), chxAX = new Float64Array(9), chxLN = new Float64Array(4), chxQT = new Float64Array(24), chxWP = new Float64Array(66), chxWQ = new Float64Array(88);
  const chxAxQ = (o, n) => { // chxAX 的三个轴 -> 四元数
    const m = chxAX, a = m[0], b = m[4], c = m[8], t = a + b + c; let s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; o[n] = (m[5] - m[7]) / s; o[n + 1] = (m[6] - m[2]) / s; o[n + 2] = (m[1] - m[3]) / s; o[n + 3] = s / 4; } else if (a > b && a > c) { s = Math.sqrt(1 + a - b - c) * 2; o[n] = s / 4; o[n + 1] = (m[3] + m[1]) / s; o[n + 2] = (m[6] + m[2]) / s; o[n + 3] = (m[5] - m[7]) / s; } else if (b > c) { s = Math.sqrt(1 + b - a - c) * 2; o[n] = (m[3] + m[1]) / s; o[n + 1] = s / 4; o[n + 2] = (m[7] + m[5]) / s; o[n + 3] = (m[6] - m[2]) / s; } else { s = Math.sqrt(1 + c - a - b) * 2; o[n] = (m[6] + m[2]) / s; o[n + 1] = (m[7] + m[5]) / s; o[n + 2] = s / 4; o[n + 3] = (m[1] - m[3]) / s; }
  };
  // 两节骨头的 IK（跟 chxIK 一样）：目标 chxVS、弯的方向 chxVP、chxLN = [长 a, 长 b, sg]；写到 o[n]（上节）和 o[n+4]（下节）
  const chxIKV = (o, n) => {
    const v = chxVS, p = chxVP, m = chxAX, a = chxLN[0], b = chxLN[1], sg = chxLN[2]; let L = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1e-6; const nx = v[0] / L, ny = v[1] / L, nz = v[2] / L; L = Math.max(Math.abs(a - b) + 1e-4, Math.min(a + b - 1e-4, L));
    const dp = nx * p[0] + ny * p[1] + nz * p[2]; let qx = p[0] - nx * dp, qy = p[1] - ny * dp, qz = p[2] - nz * dp, l = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1; qx /= l; qy /= l; qz /= l;
    const c = (a * a + L * L - b * b) / (2 * a * L), s = Math.sqrt(Math.max(0, 1 - c * c)), kx = (nx * c + qx * s) * a, ky = (ny * c + qy * s) * a, kz = (nz * c + qz * s) * a;
    let X = ny * qz - nz * qy, Y = nz * qx - nx * qz, Z = nx * qy - ny * qx; l = Math.sqrt(X * X + Y * Y + Z * Z) || 1; X *= sg / l; Y *= sg / l; Z *= sg / l;
    for (let r = 0; r < 2; r++) { let dx = r ? nx * L - kx : kx, dy = r ? ny * L - ky : ky, dz = r ? nz * L - kz : kz; l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= -l; dy /= -l; dz /= -l; let zx = Y * dz - Z * dy, zy = Z * dx - X * dz, zz = X * dy - Y * dx; l = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1; m[0] = X; m[1] = Y; m[2] = Z; m[3] = dx; m[4] = dy; m[5] = dz; m[6] = zx / l; m[7] = zy / l; m[8] = zz / l; chxAxQ(r ? chxQT : o, r ? 20 : n); }
    chxQC(chxQT, 16, o, n); chxQM(o, n + 4, chxQT, 16, chxQT, 20);
  };
  const [cP_x, cP_y, cP_z, cP_ra, cP_rb, cP_rc, cP_sq, cP_hx, cP_hy, cP_hz, cP_ha, cP_hb, cP_hc, cP_ca, cP_cb, cP_cc, cP_na, cP_nb, cP_nc, cP_L, , , , , , , , cP_R, , , , , , , , cP_F, , , , , cP_G, , , , , cP_ta, cP_tb, cP_ea, cP_aw, cP_st, cP_gd, cP_vl, cP_vr] = CHX_PK.map((_, i) => i), CHX_NP = CHX_PK.length;
  const chxRig = d => { const b = chxBind(d), B = new Float64Array(66), T0 = new Float64Array(66); b.forEach((v, i) => { const p = CHX_PAR[i]; for (let k = 0; k < 3; k++) { B[i * 3 + k] = v[k]; T0[i * 3 + k] = p < 0 ? 0 : v[k] - b[p][k]; } }); return { d, B, T0, Q: new Float64Array(88), T: T0.slice(), q: new Float64Array([0, 0, 0, 1]), p: new Float64Array(3), s: new Float64Array([1, 1]), a: new Float64Array(1) }; };
  // R = chxRig()，v = 姿势（CHX_PK 的顺序），R.a[0] = 瞄准上下，sec = 6 个慢半拍的数字。写到 R.Q R.T R.q R.p R.s
  function chxSolveV(R, v, sec) {
    const d = R.d, B = R.B, T0 = R.T0, Q = R.Q, T = R.T, E = chxE, W = chxQT, S = chxVS, PL = chxVP, V = chxVR, A = R.a[0] * v[cP_aw];
    E[0] = v[cP_ra]; E[1] = v[cP_rb]; E[2] = v[cP_rc]; chxQE(R.q, 0); S[0] = 0; S[1] = 0.42; S[2] = 0; chxQV(V, 0, R.q, 0, S, 0); R.p[0] = v[cP_x] - V[0]; R.p[1] = v[cP_y] + 0.42 - V[1]; R.p[2] = v[cP_z] - V[2]; R.s[1] = v[cP_sq]; R.s[0] = 1 / Math.sqrt(v[cP_sq]);
    E[0] = v[cP_ha]; E[1] = v[cP_hb]; E[2] = v[cP_hc]; chxQE(Q, 0); T[0] = B[0] + v[cP_hx]; T[1] = B[1] + v[cP_hy]; T[2] = B[2] + v[cP_hz];
    E[0] = v[cP_ca] - A * 0.35; E[1] = v[cP_cb]; E[2] = v[cP_cc]; chxQE(Q, 4); chxQM(W, 0, Q, 0, Q, 4); chxQC(W, 4, W, 0); // W0 = 上身（世界），W4 = 反过来
    E[0] = v[cP_na] - A * 0.55; E[1] = v[cP_nb]; E[2] = v[cP_nc]; chxQE(W, 8); chxQM(Q, 8, W, 4, W, 8);
    const sr = 1 + v[cP_st];
    for (let h = 0; h < 2; h++) { // 手
      const i = 3 + h * 3, sd = h ? -1 : 1, o = h ? cP_R : cP_L, a = (B[i * 3 + 1] - B[i * 3 + 4]) * sr, b = (B[i * 3 + 4] - B[i * 3 + 7]) * sr, l = a + b, e = v[o + 3], lk = v[o + 7];
      S[0] = v[o] * sd * l; S[1] = v[o + 1] * l; S[2] = v[o + 2] * l; if (A) { E[0] = -A * 0.8; E[1] = E[2] = 0; chxQE(W, 8); chxQV(S, 0, W, 8, S, 0); }
      chxQV(S, 0, W, 4, S, 0); PL[0] = sd * (0.35 + e); PL[1] = -0.25 + e * 0.35; PL[2] = -1 + e * 0.7; chxQV(PL, 0, W, 4, PL, 0); chxLN[0] = a; chxLN[1] = b; chxLN[2] = 1; chxIKV(Q, i * 4);
      for (let k = i * 3 + 3; k < i * 3 + 9; k++) T[k] = T0[k] * sr;
      E[0] = v[o + 4]; E[1] = v[o + 5] * sd; E[2] = v[o + 6] * sd; const n = i * 4 + 8; chxQE(Q, n);
      if (lk > 0.001) { // 手掌朝前
        chxQM(W, 8, W, 0, Q, i * 4); chxQM(W, 8, W, 8, Q, i * 4 + 4); chxQC(W, 8, W, 8); E[0] = -A; E[1] = E[2] = 0; chxQE(W, 12); chxQM(W, 12, W, 12, Q, n); chxQM(W, 8, W, 8, W, 12);
        const g = Q[n] * W[8] + Q[n + 1] * W[9] + Q[n + 2] * W[10] + Q[n + 3] * W[11] < 0 ? -lk : lk, x = Q[n] * (1 - lk) + W[8] * g, y = Q[n + 1] * (1 - lk) + W[9] * g, z = Q[n + 2] * (1 - lk) + W[10] * g, w = Q[n + 3] * (1 - lk) + W[11] * g, r = Math.sqrt(x * x + y * y + z * z + w * w) || 1; Q[n] = x / r; Q[n + 1] = y / r; Q[n + 2] = z / r; Q[n + 3] = w / r;
      }
    }
    chxQC(W, 4, Q, 0);
    for (let h = 0; h < 2; h++) { // 脚
      const i = 9 + h * 3, sd = h ? -1 : 1, o = h ? cP_G : cP_F, w = v[o + 4]; chxQV(V, 0, Q, 0, T0, i * 3);
      S[0] = B[i * 3 + 6] + v[o] * sd - T[0] - V[0]; S[1] = B[i * 3 + 7] + v[o + 1] - T[1] - V[1]; S[2] = B[i * 3 + 8] + v[o + 2] - T[2] - V[2]; chxQV(S, 0, W, 4, S, 0); PL[0] = sd * (0.15 + w * 0.8); PL[1] = 0; PL[2] = 1; chxQV(PL, 0, W, 4, PL, 0);
      chxLN[0] = B[i * 3 + 1] - B[i * 3 + 4]; chxLN[1] = B[i * 3 + 4] - B[i * 3 + 7]; chxLN[2] = -1; chxIKV(Q, i * 4);
      chxQM(W, 8, Q, 0, Q, i * 4); chxQM(W, 8, W, 8, Q, i * 4 + 4); chxQC(W, 8, W, 8); E[0] = v[o + 3]; E[1] = w * sd; E[2] = 0; chxQE(W, 12); chxQM(Q, i * 4 + 8, W, 8, W, 12);
    }
    // 尾巴、耳朵、披风慢半拍：[尾前后, 尾左右, 耳前后, 耳左右, 披风前后, 披风左右]
    const s0 = sec ? sec[0] : 0, s1 = sec ? sec[1] : 0, s2 = sec ? sec[2] : 0, s3 = sec ? sec[3] : 0, s4 = sec ? sec[4] : 0, s5 = sec ? sec[5] : 0, ta = v[cP_ta] + s0, tb = v[cP_tb] + s1, ea = v[cP_ea];
    E[2] = 0; E[0] = ta * 0.5; E[1] = tb * 0.45; chxQE(Q, 60); E[0] = ta * 0.35; E[1] = tb * 0.4; chxQE(Q, 64); E[0] = ta * 0.3; chxQE(Q, 68);
    E[1] = 0; E[0] = s2 - ea * 0.6; E[2] = s3 - ea; chxQE(Q, 72); E[2] = s3 + ea; chxQE(Q, 76); E[0] = s4; E[2] = s5; chxQE(Q, 80); E[0] = s4 * 0.8; E[2] = s5 * 0.8; chxQE(Q, 84);
    if (d.s.vf) { // 没有披风的人：c1、c2 借来做左、右手的两根手指，跟着手走；不比的时候往手腕缩进去
      for (let h = 0; h < 2; h++) { const i = 3 + h * 3, o = h * 4; chxQV(S, 0, Q, i * 4 + 4, T, i * 3 + 6); S[0] += T[i * 3 + 3]; S[1] += T[i * 3 + 4]; S[2] += T[i * 3 + 5]; chxQV(S, 0, Q, i * 4, S, 0); chxQM(W, o, Q, i * 4, Q, i * 4 + 4); chxQM(W, o, W, o, Q, i * 4 + 8); PL[0] = PL[2] = 0; PL[1] = (1 - v[h ? cP_vr : cP_vl]) * 0.125; chxQV(PL, 0, W, o, PL, 0); for (let k = 0; k < 3; k++) chxWP[h * 3 + k] = S[k] + T[i * 3 + k] + PL[k]; }
      for (let k = 0; k < 4; k++) Q[80 + k] = W[k]; for (let k = 0; k < 3; k++) { T[60 + k] = chxWP[k]; S[k] = chxWP[3 + k] - chxWP[k]; } chxQC(W, 8, W, 0); chxQM(Q, 84, W, 8, W, 4); chxQV(T, 63, W, 8, S, 0);
    }
    if (v[cP_gd] > 0) { // 翻滚：找最低的地方贴着地
      const wp = chxWP, wq = chxWQ; let lo = 9; for (let i = 0; i < 22; i++) { const k = CHX_PAR[i]; if (k < 0) { chxQV(wp, i * 3, R.q, 0, T, i * 3); chxQM(wq, i * 4, R.q, 0, Q, i * 4); } else { chxQV(wp, i * 3, wq, k * 4, T, i * 3); wp[i * 3] += wp[k * 3]; wp[i * 3 + 1] += wp[k * 3 + 1]; wp[i * 3 + 2] += wp[k * 3 + 2]; chxQM(wq, i * 4, wq, k * 4, Q, i * 4); } }
      const g = R.g || (R.g = (H => [2, H.c[0], H.c[1], H.c[2], Math.min(H.r[0], H.r[1]) * 0.96, 1, 0, 0.08, 0, 0.13, 0, 0, 0, 0, 0.12, 11, 0, 0, 0.02, 0.045, 14, 0, 0, 0.02, 0.045, 1, 0, 0.03, -(d.s.bk || 0.13), 0.02])(d.s.head)); // 每 5 个：骨头、位置、半径
      for (let k = 0; k < g.length; k += 5) { S[0] = g[k + 1]; S[1] = g[k + 2]; S[2] = g[k + 3]; chxQV(S, 0, wq, g[k] * 4, S, 0); lo = Math.min(lo, wp[g[k] * 3 + 1] + S[1] - g[k + 4]); } R.p[1] += (-lo - R.p[1]) * v[cP_gd];
    }
  }
  const chxRigs = {}; // 旧样子：姿势物件 -> 每根骨头的 [四元数], [位置]
  function chxSolve(d, bind, p, aim, sec) {
    const R = chxRigs[d.id] || (chxRigs[d.id] = chxRig(d)), v = chxLV; for (let i = 0; i < CHX_NP; i++) v[i] = p[CHX_PK[i]]; R.T.set(R.T0); R.a[0] = aim || 0; chxSolveV(R, v, sec); const Q = [], T = []; for (let i = 0; i < 22; i++) { Q.push([...R.Q.subarray(i * 4, i * 4 + 4)]); T.push([...R.T.subarray(i * 3, i * 3 + 3)]); }
    return { Q, T, root: { q: [...R.q], p: [...R.p], sx: R.s[0], sy: R.s[1] } };
  }
  const chxLV = new Float64Array(CHX_NP), chxLP = {};

  // ───────── 动作 ─────────
  const chxKf = (k, a) => { // [时间, 值, 时间, 值...] 中间圆滑
    if (k <= a[0]) return a[1]; const n = a.length; for (let i = 2; i < n; i += 2) if (k <= a[i]) return chxLp(a[i - 1], a[i + 1], chxSS(a[i - 2], a[i], k)); return a[n - 1];
  };
  const chxFoot = (f, A, lift, st) => { // 一只脚走一圈：踩地往后推 -> 甩回前面。回传 [z, y, 脚尖角度]
    f = ((f % 1) + 1) % 1;
    if (f < st) { const a = f / st, pt = chxKf(a, [0, -0.45, 0.22, 0, 0.62, 0, 1, 0.75]); return [chxLp(A, -A, a), Math.max(0, pt) * 0.045, pt]; }
    const b = (f - st) / (1 - st), e = chxSS(0, 1, b); return [chxLp(-A, A, e), 0.034 * (1 - b) + lift * Math.sin(Math.PI * Math.pow(b, 0.8)), chxKf(b, [0, 0.75, 0.3, 1.0, 0.75, -0.1, 1, -0.45])];
  };
  const chxLegs = (p, k, A, lift, st) => { const l = chxFoot(k, A, lift, st), r = chxFoot(k + 0.5, A, lift, st); p.Fz = l[0]; p.Fy = l[1]; p.Fp = l[2]; p.Gz = r[0]; p.Gy = r[1]; p.Gp = r[2]; };
  const chxTau = Math.PI * 2;
  // d 秒数；loop 循环；cyc 走路类（一圈多长由速度决定）；m 预设表情；f(p, k 0..1, t 秒, 人物)
  const CHX_AN = {
    idle: { d: 3.2, loop: 1, f(p, k, t) { const b = Math.sin(k * chxTau), s = Math.sin(t * 0.55); p.hy = -0.004 + b * 0.0035; p.ca = b * 0.025 - 0.02; p.cc = s * 0.02; p.hx = s * 0.008; p.na = -b * 0.02; p.nc = Math.sin(t * 0.55 - 0.5) * 0.05; p.Ly += b * 0.03; p.Ry += b * 0.03; p.Lx += b * 0.02; p.Rx += b * 0.02; p.tb = Math.sin(k * chxTau + 1) * 0.35; p.ta = b * 0.08; } },
    walk: { d: 0.62, loop: 1, cyc: 0.5, f(p, k) { const s = Math.sin(k * chxTau), c = Math.cos(k * chxTau * 2); chxLegs(p, k + 0.25, 0.11, 0.05, 0.56); p.hy = -0.012 - c * 0.009; p.hb = -s * 0.18; p.hc = -Math.cos(k * chxTau) * 0.05; p.cb = s * 0.34; p.ca = 0.06; p.cc = Math.cos(k * chxTau) * 0.05; p.nc = -Math.cos(k * chxTau) * 0.05; p.na = c * 0.03; p.Lz = 0.1 - s * 0.6; p.Rz = 0.1 + s * 0.6; p.Ly = -0.84 + Math.abs(s) * 0.1; p.Ry = p.Ly; p.tb = Math.sin(k * chxTau + 0.8) * 0.4; } },
    run: { d: 0.42, loop: 1, cyc: 1.0, f(p, k) { const s = Math.sin(k * chxTau), c2 = Math.cos((k * 2 - 0.18) * chxTau); chxLegs(p, k + 0.25, 0.2, 0.125, 0.36); p.y = Math.max(0, -c2) * 0.035; p.hy = -0.028 + Math.min(0, -c2) * 0.024; p.ha = 0.24; p.hb = -s * 0.36; p.cb = s * 0.66; p.ca = 0.3; p.cc = -Math.cos(k * chxTau) * 0.05; p.na = 0.06 + c2 * 0.05; p.nc = Math.cos(k * chxTau) * 0.05; p.sq = 1 + c2 * -0.025;
      for (const [q, w] of [['L', -s], ['R', s]]) { p[q + 'x'] = 0.42 - w * 0.12; p[q + 'y'] = -0.52 + w * 0.3; p[q + 'z'] = 0.12 + w * 0.62; p[q + 'e'] = 0.35; } p.ta = 0.3 + c2 * 0.15; p.tb = Math.sin(k * chxTau + 1) * 0.3; p.ea = -0.12; } },
    sprint: { d: 0.34, loop: 1, cyc: 1.3, f(p, k, t, d) { CHX_AN.run.f(p, k, t, d); const s = Math.sin(k * chxTau); p.ha = 0.38; p.ca = 0.42; p.na = 0.0; p.hz = -0.03; p.ta = 0.7; p.ea = -0.4; for (const [q, w] of [['L', -s], ['R', s]]) { p[q + 'z'] = 0.05 + w * 0.8; p[q + 'y'] = -0.45 + w * 0.35; } } },
    jump: { d: 0.42, m: 'wow', f(p, k) { p.sq = chxKf(k, [0, 0.86, 0.2, 1.13, 0.6, 1.06, 1, 1]); p.hy = chxKf(k, [0, -0.05, 0.2, 0.01, 1, 0]); p.ca = chxKf(k, [0, 0.3, 0.25, -0.1, 1, 0.02]); p.na = chxKf(k, [0, 0.2, 0.3, -0.25, 1, -0.08]); const u = chxKf(k, [0, -0.7, 0.28, 0.72, 1, 0.5]); p.Ly = p.Ry = u; p.Lx = p.Rx = chxKf(k, [0, 0.4, 0.3, 0.78, 1, 0.88]); p.st = chxKf(k, [0, 0, 0.28, 0.3, 1, 0.12]); p.Lz = p.Rz = chxKf(k, [0, -0.5, 0.25, 0.25, 1, 0.12]); p.Le = p.Re = 0.7; p.Fz = chxKf(k, [0.1, 0, 0.6, 0.11]); p.Fy = chxKf(k, [0.1, 0, 0.6, 0.12]); p.Fp = chxKf(k, [0, 0, 0.3, 0.8, 1, 0.15]); p.Gz = chxKf(k, [0.1, 0, 0.6, -0.12]); p.Gy = chxKf(k, [0.1, 0, 0.6, 0.03]); p.Gp = chxKf(k, [0, 0, 0.3, 0.8, 1, 0.9]); p.ta = chxKf(k, [0, 0.2, 0.3, -0.7, 1, -0.2]); p.ea = chxKf(k, [0, 0.2, 0.3, -0.45, 1, 0]); } },
    fall: { d: 0.5, loop: 1, m: 'scared', f(p, k) { const s = Math.sin(k * chxTau), c = Math.cos(k * chxTau); p.sq = 1.05; p.ca = 0.12; p.na = 0.2; p.nc = s * 0.06; p.st = 0.2; p.Lx = 0.85 + c * 0.1; p.Ly = 0.5 + s * 0.24; p.Rx = 0.85 - c * 0.1; p.Ry = 0.6 - s * 0.24; p.Lz = p.Rz = 0.1; p.Le = p.Re = 0.9; p.Fz = 0.05 + s * 0.06; p.Fy = 0.045 + c * 0.03; p.Gz = -0.03 - s * 0.06; p.Gy = 0.045 - c * 0.03; p.Fp = p.Gp = 0.6; p.ta = 0.9; p.ea = 0.5 + s * 0.08; } },
    land: { d: 0.38, m: 'ok', f(p, k) { p.sq = chxKf(k, [0, 0.96, 0.18, 0.74, 0.52, 1.07, 0.78, 0.985, 1, 1]); p.hy = chxKf(k, [0, -0.02, 0.18, -0.085, 0.55, 0.0, 1, 0]); p.ca = chxKf(k, [0, 0.1, 0.18, 0.42, 0.6, -0.03, 1, 0]); p.na = chxKf(k, [0, 0, 0.2, 0.28, 0.6, -0.12, 1, 0]); const u = chxKf(k, [0, 0.2, 0.2, -0.42, 0.55, -0.7, 1, -0.88]); p.Ly = p.Ry = u; p.Lx = p.Rx = chxKf(k, [0, 0.85, 0.2, 0.86, 0.6, 0.6, 1, 0.4]); p.Lz = p.Rz = chxKf(k, [0, 0.1, 0.2, -0.2, 1, 0.12]); p.Le = p.Re = 0.6; p.Fx = p.Gx = chxKf(k, [0, 0, 0.18, 0.035, 0.6, 0.02, 1, 0]); p.Fw = p.Gw = chxKf(k, [0, 0.18, 0.18, 0.5, 1, 0.18]); p.ta = chxKf(k, [0, 0.8, 0.25, -0.5, 0.6, 0.3, 1, 0]); p.ea = chxKf(k, [0, 0.4, 0.25, 0.6, 0.6, -0.25, 1, 0]); } },
    aim: { d: 2.6, loop: 1, m: 'focus', f(p, k) { const b = Math.sin(k * chxTau); p.aw = 1; p.hy = -0.026 + b * 0.002; p.hb = -0.38; p.cb = -0.2; p.ca = 0.1; p.na = 0.09; p.nc = -0.1; p.nb = 0; p.Fz = 0.055; p.Fx = 0.012; p.Fw = 0.02; p.Gz = -0.05; p.Gx = 0.02; p.Gw = 0.75; p.Rx = -0.3; p.Ry = -0.2 + b * 0.012; p.Rz = 0.72; p.Re = 0.75; p.Rl = 1; p.Lx = -0.52; p.Ly = -0.24 + b * 0.012; p.Lz = 0.98; p.Le = 0.4; p.Ll = 1; p.tb = Math.sin(k * chxTau) * 0.2; p.ea = -0.18; } },
    shoot: { d: 0.26, m: 'focus', f(p, k, t, d) { CHX_AN.aim.f(p, 0, t, d); const r = chxKf(k, [0, 0, 0.16, 1, 0.5, -0.12, 1, 0]); p.Rz -= r * 0.3; p.Lz -= r * 0.3; p.Ry += r * 0.16; p.Ly += r * 0.16; p.Ra = p.La = -r * 0.32; p.ca -= r * 0.2; p.na -= r * 0.12; p.hz = -r * 0.018; p.sq = 1 - r * 0.03; p.ea = r * 0.4 - 0.18; p.ta = r * 0.5; } },
    ko: { d: 1.15, m: 'ko', f(p, k, t, d) {
      const sit = d.s.ko === 'sit', bk = d.s.koY || 0; // 背着大东西的人坐倒，其他人往后倒
      p.sq = chxKf(k, [0, 1, 0.07, 0.86, 0.2, 1.1, 0.5, 0.84, 0.64, 1.05, 0.8, 1]);
      if (sit) { p.y = chxKf(k, [0, 0, 0.18, 0.1, 0.46, 0, 0.6, 0.03, 0.72, 0]); p.hy = chxKf(k, [0, 0, 0.2, 0, 0.46, -0.165]); p.hz = chxKf(k, [0, 0, 0.46, -0.05]); p.ha = chxKf(k, [0, 0, 0.15, -0.3, 0.46, -0.3]); p.ca = chxKf(k, [0, 0, 0.12, -0.35, 0.46, 0.1, 0.62, 0.25, 1, 0.18]); p.na = chxKf(k, [0, 0, 0.1, -0.5, 0.46, 0.2, 0.6, 0.5, 0.75, 0.3, 1, 0.36]); p.nc = chxKf(k, [0, 0, 0.46, 0, 0.75, 0.42, 1, 0.34]); p.Fz = p.Gz = chxKf(k, [0, 0, 0.15, 0.06, 0.46, 0.14]); p.Fy = p.Gy = chxKf(k, [0, 0, 0.2, 0.09, 0.46, 0.005, 0.58, 0.05, 0.7, 0]); p.Fp = p.Gp = chxKf(k, [0, 0, 0.46, -1.1]); p.Fx = p.Gx = chxKf(k, [0, 0, 0.46, 0.05]); p.Fw = p.Gw = 0.5; }
      else { p.ra = chxKf(k, [0, 0, 0.1, -0.25, 0.46, -1.5, 0.58, -1.38, 0.7, -1.5]); p.y = chxKf(k, [0, 0, 0.18, 0.1, 0.46, -0.2 + bk, 0.58, -0.15 + bk, 0.7, -0.2 + bk]); p.z = chxKf(k, [0, 0, 0.46, -0.1]); p.na = chxKf(k, [0, 0, 0.1, -0.4, 0.46, 0.25, 0.7, 0.02]); p.nc = chxKf(k, [0.46, 0, 0.8, 0.25]); p.ca = chxKf(k, [0, 0, 0.12, -0.2, 0.46, 0.1, 0.7, -0.02]); p.Fy = chxKf(k, [0, 0, 0.3, 0.05, 0.5, 0.03, 0.75, 0.01]); p.Fz = chxKf(k, [0, 0, 0.3, 0.13, 0.5, 0.15, 0.75, 0.03]); p.Gy = chxKf(k, [0, 0, 0.3, 0.05, 0.52, 0.02, 0.78, 0]); p.Gz = chxKf(k, [0, 0, 0.3, 0.09, 0.52, 0.12, 0.78, 0.02]); p.Fw = p.Gw = 0.6; p.Fx = p.Gx = chxKf(k, [0.4, 0, 0.7, 0.035]); }
      const a = chxKf(k, [0, 0, 0.14, 1, 0.46, 1, 0.62, 0.7, 0.8, 1]); p.Lx = p.Rx = chxLp(0.4, sit ? 0.62 : 0.92, a); p.Ly = p.Ry = chxLp(-0.88, sit ? chxKf(k, [0, 0.3, 0.4, 0.4, 0.55, -0.72]) : chxKf(k, [0, 0.4, 0.5, 0.35, 0.8, 0.12]), a); p.Lz = p.Rz = chxLp(0.12, sit ? 0.12 : -0.18, a); p.Le = p.Re = 0.5; p.ta = chxKf(k, [0, 0, 0.3, 0.9, 0.6, 0.3]); p.ea = chxKf(k, [0, 0, 0.2, 0.5, 0.6, 0.35]); } },
    cheer: { d: 0.72, loop: 1, m: 'happy', f(p, k, t) { const a = k * chxTau, w = Math.sin(a); p.y = chxKf(k, [0, 0, 0.18, 0, 0.45, 0.13, 0.72, 0, 1, 0]); p.sq = chxKf(k, [0, 0.93, 0.12, 0.84, 0.3, 1.1, 0.5, 1.02, 0.72, 0.97, 0.85, 0.86, 1, 0.93]); p.hy = chxKf(k, [0, -0.03, 0.12, -0.05, 0.3, 0, 0.7, 0, 0.86, -0.045, 1, -0.03]); p.ca = chxKf(k, [0, 0.05, 0.12, 0.16, 0.35, -0.14, 1, 0.05]); p.na = chxKf(k, [0, 0, 0.12, 0.12, 0.35, -0.3, 1, 0]); p.nc = w * 0.13; p.Lx = p.Rx = chxKf(k, [0, 0.75, 0.12, 0.7, 0.35, 0.72, 0.7, 0.8, 1, 0.75]); p.Ly = p.Ry = chxKf(k, [0, 0.35, 0.12, 0.05, 0.35, 0.78, 0.7, 0.66, 1, 0.35]); p.Lz = p.Rz = 0.12; p.st = chxKf(k, [0, 0.12, 0.12, 0, 0.32, 0.45, 0.7, 0.25, 1, 0.12]); p.Le = p.Re = 0.9; p.Fz = chxKf(k, [0.2, 0, 0.42, -0.05, 0.7, 0]); p.Fy = chxKf(k, [0.2, 0, 0.42, 0.075, 0.7, 0]); p.Gy = chxKf(k, [0.2, 0, 0.42, 0.045, 0.7, 0]); p.Gz = chxKf(k, [0.2, 0, 0.42, 0.045, 0.7, 0]); p.Fp = chxKf(k, [0.18, 0, 0.35, 0.8, 0.7, 0]); p.Gp = chxKf(k, [0.18, 0, 0.35, 0.6, 0.7, 0]); p.Fx = p.Gx = 0.012; p.tb = Math.sin(a * 2) * 0.6; p.ea = w * 0.25; } },
    wave: { d: 1.1, loop: 1, m: 'happy', f(p, k, t, d) { CHX_AN.idle.f(p, k, t, d); const s = Math.sin(k * chxTau * 2); p.Rx = 0.82 + s * 0.16; p.Ry = 0.6; p.Rz = 0.15; p.st = 0.12; p.Re = 0.8; p.Rc = s * 0.35; p.nc = -0.12 + s * 0.03; p.cc = -0.07; p.hx = 0.012; p.hy = -0.004 + Math.abs(s) * 0.006; p.tb = Math.sin(k * chxTau * 2) * 0.5; } },
    roll: { d: 0.5, m: 'focus', f(p, k) { const u = chxKf(k, [0, 0, 0.14, 1, 0.75, 1, 1, 0]); p.ra = chxKf(k, [0, 0, 0.12, 0.35, 0.86, chxTau - 0.1, 1, chxTau]); p.gd = u; p.sq = chxKf(k, [0, 0.9, 0.3, 1, 0.85, 0.84, 1, 1]); p.ca = 0.75 * u; p.ha = 0.3 * u; p.na = 1.2 * u; p.hy = -0.05 * u; for (const q of 'LR') { p[q + 'x'] = chxLp(0.4, 0.15, u); p[q + 'y'] = chxLp(-0.88, -0.62, u); p[q + 'z'] = chxLp(0.12, 0.7, u); } for (const q of 'FG') { p[q + 'z'] = 0.17 * u; p[q + 'y'] = 0.17 * u; p[q + 'p'] = 0.5 * u; } p.ta = -0.6 * u; p.ea = 0.3 * u; } },
    reload: { d: 1.2, m: 'focus', f(p, k, t, d) { CHX_AN.aim.f(p, 0, t, d); const a = chxKf(k, [0, 0, 0.14, 1, 0.78, 1, 1, 0]), g = chxKf(k, [0.1, 0, 0.3, 1, 0.45, 1, 0.62, 0]), s = chxKf(k, [0.58, 0, 0.66, 1, 0.76, 0]); p.aw = 1 - a; p.Ry -= 0.12 * a; p.Rz -= 0.12 * a; p.Ra = -0.4 * a + s * 0.12; p.Rc = -0.35 * a; p.Lx = chxLp(p.Lx, 0.5, g); p.Ly = chxLp(p.Ly, -0.85, g) + s * 0.12; p.Lz = chxLp(p.Lz - 0.25 * a, 0.05, g); p.Ll = 1 - g; p.na = 0.09 + 0.22 * a; p.nb = 0.12 * a; p.hy -= s * 0.018; p.sq = 1 - s * 0.03; } },
    throw: { d: 0.56, m: 'angry', f(p, k) { const w = chxKf(k, [0, 0, 0.3, 1, 0.48, 0]), r = chxKf(k, [0.32, 0, 0.5, 1, 0.72, 0.8, 1, 0]); p.cb = -0.8 * w + 0.75 * r; p.hb = -0.35 * w + 0.35 * r; p.ca = -0.25 * w + 0.4 * r; p.na = 0.1 * r; p.Rx = chxLp(chxLp(0.4, 0.55, w), -0.2, r); p.Ry = chxLp(chxLp(-0.88, 0.62, w), -0.1, r); p.Rz = chxLp(chxLp(0.12, -0.65, w), 1, r); p.Re = 0.8; p.st = 0.3 * r + 0.1 * w; p.Lx = 0.5 + 0.2 * w; p.Ly = -0.88 + 0.85 * w - 0.2 * r; p.Lz = 0.12 + 0.75 * w - 0.55 * r; p.Fz = 0.1 * w + 0.12 * r; p.Fy = 0.09 * w * (1 - r); p.Gz = -0.06; p.Gp = 0.7 * r; p.Gy = 0.03 * r; p.hy = -0.02 * w - 0.035 * r; p.hz = -0.03 * w + 0.05 * r; p.sq = 1 + 0.04 * w - 0.05 * r; p.ta = r * 0.6; p.ea = -0.3 * r; } },
    punch: { d: 0.34, m: 'angry', f(p, k) { const w = chxKf(k, [0, 0, 0.16, 1, 0.3, 0]), r = chxKf(k, [0.14, 0, 0.32, 1, 0.52, 0.92, 1, 0]); p.cb = -0.55 * w + 0.8 * r; p.hb = 0.35 * r; p.ca = 0.12 + 0.2 * r; p.na = 0.12; p.Rx = chxLp(0.2, -0.35, r); p.Ry = chxLp(-0.35, -0.02, r); p.Rz = chxLp(0.35 - 0.6 * w, 1, r); p.Re = 0.9 - 0.5 * r; p.st = 0.5 * r; p.Lx = 0.05; p.Ly = -0.18; p.Lz = 0.62; p.Le = 0.5; p.Fz = 0.09; p.Gz = -0.08; p.Gw = 0.6; p.Gp = 0.5 * r; p.Gy = 0.02 * r; p.hy = -0.03; p.hz = -0.02 * w + 0.055 * r; p.sq = 1 - 0.04 * w + 0.02 * r; p.ta = 0.4 * r; } },
    kick: { d: 0.46, m: 'angry', f(p, k) { const w = chxKf(k, [0, 0, 0.18, 1, 0.34, 0]), r = chxKf(k, [0.16, 0, 0.36, 1, 0.55, 0.95, 1, 0]); p.Gz = -0.12 * w + 0.36 * r; p.Gy = 0.09 * w + 0.2 * r; p.Gp = 0.9 * w - 0.75 * r; p.Fw = 0.5; p.ha = 0.1 * w - 0.35 * r; p.ca = 0.1 * w - 0.2 * r; p.na = 0.15; p.hb = -0.3 * w + 0.45 * r; p.cb = 0.35 * w - 0.5 * r; p.hy = -0.012; p.hz = -0.025 * r; p.Lx = 0.75; p.Ly = -0.2 + 0.3 * r; p.Lz = 0.4 * w - 0.35 * r; p.Rx = 0.75; p.Ry = -0.25; p.Rz = -0.4 * w + 0.35 * r; p.Le = p.Re = 0.6; p.sq = 1 + 0.05 * r - 0.04 * w; p.ta = -0.4 * r; } },
    block: { d: 1.2, loop: 1, m: 'angry', f(p, k) { const s = Math.sin(k * chxTau); p.hy = -0.035 + s * 0.003; p.ca = 0.22; p.na = 0.22; p.Lx = -0.42; p.Ly = 0.2 + s * 0.02; p.Lz = 0.95; p.Rx = -0.25; p.Ry = 0.06 - s * 0.02; p.Rz = 1; p.Le = p.Re = 0.9; p.st = 0.1; p.Fz = 0.06; p.Gz = -0.06; p.Gw = 0.6; p.ea = 0.25; } },
    hit: { d: 0.36, m: 'hurt', f(p, k) { const r = chxKf(k, [0, 0.3, 0.18, 1, 0.5, 0.45, 1, 0]); p.ca = -0.42 * r; p.ha = -0.14 * r; p.na = -0.35 * r + chxKf(k, [0.3, 0, 0.55, 0.3, 1, 0]); p.nc = 0.25 * r; p.cb = 0.3 * r; p.hz = -0.05 * r; p.hy = -0.02 * r; p.sq = 1 - 0.09 * chxKf(k, [0, 1, 0.2, 0]) + 0.05 * r; p.Lx = 0.4 + 0.4 * r; p.Ly = -0.88 + 0.75 * r; p.Lz = 0.12 + 0.45 * r; p.Rx = p.Lx; p.Ry = -0.88 + 0.6 * r; p.Rz = 0.12 + 0.35 * r; p.Le = p.Re = 0.7; p.Gz = -0.08 * r; p.Gy = 0.02 * r; p.ta = 0.5 * r; p.ea = 0.5 * r; } },
    down: { d: 2, loop: 1, m: 'hurt', f(p, k, t, d) { CHX_AN.ko.f(p, 1, t, d); const s = Math.sin(k * chxTau), w = Math.sin(k * chxTau * 2); p.ca += 0.03 * s; if (d.s.ko === 'sit') { p.na = 0.12 + s * 0.06; p.nc = 0.16; p.Rx = 0.6; p.Ry = 0.35 + w * 0.12; p.Rz = 0.4; } else { p.na = 0.3 + s * 0.06; p.nc = 0.1; p.Rx = 0.4 + w * 0.12; p.Ry = 0.35; p.Rz = 0.75; p.Gz = 0.12; p.Gy = 0.1; p.Gp = 0.3; } p.Lx = -0.2; p.Ly = -0.62; p.Lz = 0.62; p.ta = 0.1 * s; } },
    crawl: { d: 0.9, loop: 1, cyc: 0.3, m: 'hurt', f(p, k) { const s = Math.sin(k * chxTau), c = Math.cos(k * chxTau); p.ra = 1.32; p.y = -0.235 + Math.abs(s) * 0.008; p.z = -0.06; p.rc = c * 0.05; p.na = -0.95; p.nc = -s * 0.1; p.ca = -0.12; p.cb = s * 0.2; p.hb = -s * 0.25; p.Lx = 0.55; p.Rx = 0.55; p.Ly = 0.45 + s * 0.42; p.Ry = 0.45 - s * 0.42; p.Lz = 0.62 - Math.max(0, c) * 0.2; p.Rz = 0.62 - Math.max(0, -c) * 0.2; p.Le = p.Re = 1; p.Fy = 0.05 + Math.max(0, -s) * 0.13; p.Gy = 0.05 + Math.max(0, s) * 0.13; p.Fx = p.Gx = 0.03; p.Fz = p.Gz = -0.01; p.Fp = p.Gp = 1.2; p.Fw = p.Gw = 0.5; p.ta = -0.5; } },
    revive: { d: 0.62, loop: 1, m: 'focus', f(p, k) { const a = 0.5 - 0.5 * Math.cos(k * chxTau); p.hy = -0.115 - a * 0.012; p.hz = -0.03; p.ha = 0.35; p.ca = 0.4 + a * 0.12; p.na = 0.42 + a * 0.06; p.Fz = 0.1; p.Fw = 0.4; p.Gz = -0.14; p.Gp = 1.0; p.Gy = 0.03; p.Lx = -0.35; p.Rx = -0.35; p.Ly = p.Ry = -0.62 - a * 0.22; p.Lz = p.Rz = 0.72; p.Le = p.Re = 0.7; p.st = 0.08; p.ta = a * 0.3; } },
    carry: { d: 2.4, loop: 1, f(p, k) { const b = Math.sin(k * chxTau); p.ca = -0.1; p.ha = -0.04; p.na = -0.03; p.hy = -0.012 + b * 0.003; p.Lx = p.Rx = -0.08; p.Ly = p.Ry = -0.3 + b * 0.02; p.Lz = p.Rz = 0.9; p.Le = p.Re = 0.5; p.Ll = p.Rl = 1; p.Fw = p.Gw = 0.35; p.Fx = p.Gx = 0.012; } },
    carrywalk: { d: 0.6, loop: 1, cyc: 0.5, f(p, k) { CHX_AN.walk.f(p, k); const c = Math.cos(k * chxTau * 2); p.cb *= 0.25; p.ca = -0.1; p.na = 0.02; p.hy -= 0.008; p.Lx = p.Rx = -0.08; p.Ly = p.Ry = -0.3 + c * 0.03; p.Lz = p.Rz = 0.9; p.Le = p.Re = 0.5; p.Ll = p.Rl = 1; } },
    push: { d: 0.8, loop: 1, cyc: 0.36, m: 'focus', f(p, k) { const s = Math.sin(k * chxTau), c = Math.cos(k * chxTau * 2); chxLegs(p, k + 0.25, 0.12, 0.05, 0.62); p.Fz -= 0.06; p.Gz -= 0.06; p.hy = -0.05 - c * 0.008; p.hz = -0.05; p.ha = 0.42; p.ca = 0.35; p.hb = -s * 0.15; p.na = 0.12 + c * 0.04; p.Lx = p.Rx = 0.05; p.Ly = p.Ry = 0.02; p.Lz = p.Rz = 1; p.Le = p.Re = 0.7; p.La = p.Ra = -1.2; p.Ll = p.Rl = 1; p.ta = 0.2; p.ea = 0.2; } },
    pull: { d: 0.9, loop: 1, m: 'focus', f(p, k) { const a = 0.5 - 0.5 * Math.cos(k * chxTau); p.hy = -0.065 - a * 0.02; p.hz = -0.09 - a * 0.04; p.ha = -0.3 - a * 0.1; p.ca = -0.2 - a * 0.2; p.na = 0.05 + a * 0.12; p.nc = (a - 0.5) * 0.1; p.Fz = 0.1; p.Gz = 0.03; p.Fp = p.Gp = -0.25; p.Fx = p.Gx = 0.02; p.Lx = p.Rx = -0.15; p.Ly = -0.2; p.Ry = -0.28; p.Lz = 1 - a * 0.25; p.Rz = 0.85 - a * 0.25; p.Le = p.Re = 0.5; p.Ll = p.Rl = 1; p.ta = -0.3; } },
    lift: { d: 0.6, m: 'focus', f(p, k) { const c = chxKf(k, [0, 0, 0.3, 1, 0.45, 1, 0.75, 0]), u = chxKf(k, [0.42, 0, 0.8, 1]); p.hy = -0.11 * c - 0.012; p.ha = 0.45 * c; p.ca = 0.6 * c - 0.1 * u; p.na = 0.4 * c; p.Lx = p.Rx = chxLp(0.35, -0.08, Math.max(c, u)); p.Ly = p.Ry = chxLp(-0.88, -0.3, u); p.Lz = p.Rz = chxLp(chxLp(0.12, 0.6, c), 0.9, u); p.Ll = p.Rl = Math.max(c, u); p.Le = p.Re = 0.5; p.Fw = p.Gw = 0.4; p.Fx = p.Gx = 0.02; p.sq = 1 + 0.06 * chxKf(k, [0.55, 0, 0.72, 1, 0.95, 0]); } },
    drop: { d: 0.4, f(p, k) { const c = chxKf(k, [0, 0, 0.4, 1, 0.55, 1, 1, 0]), u = chxKf(k, [0, 1, 0.45, 0]); p.hy = -0.1 * c - 0.012 * u; p.ha = 0.42 * c; p.ca = 0.55 * c - 0.1 * u; p.na = 0.35 * c; p.Lx = p.Rx = chxLp(chxLp(0.4, -0.08, u), 0.3, c); p.Ly = p.Ry = chxLp(-0.88, -0.3, u); p.Lz = p.Rz = chxLp(chxLp(0.12, 0.9, u), 0.6, c); p.Ll = p.Rl = u; p.Le = p.Re = 0.5; p.Fw = p.Gw = 0.4; } },
    sit: { d: 3, loop: 1, f(p, k) { const b = Math.sin(k * chxTau); p.hy = -0.17; p.hz = -0.03; p.ca = 0.02 + b * 0.02; p.na = -b * 0.02; p.Fz = p.Gz = 0.2; p.Fy = p.Gy = 0.02; p.Fp = p.Gp = -0.35; p.Fx = p.Gx = 0.01; p.Fw = p.Gw = 0.3; p.Lx = p.Rx = 0.1; p.Ly = p.Ry = -0.62; p.Lz = p.Rz = 0.6; p.Le = p.Re = 0.5; p.tb = b * 0.3; } },
    drive: { d: 0.5, loop: 1, m: 'focus', f(p, k, t, d, st = 0) { const b = Math.sin(k * chxTau); CHX_AN.sit.f(p, 0); p.y = b * 0.003; p.ca = 0.1; p.na = 0.02; p.nc = -st * 0.16; p.cc = -st * 0.14; p.nb = -st * 0.22; p.Lx = p.Rx = -0.12; p.Lz = p.Rz = 0.92; p.Ly = -0.26 + st * 0.2; p.Ry = -0.26 - st * 0.2; p.Ll = p.Rl = 1; p.Lc = -st * 0.5; p.Rc = st * 0.5; p.ta = 0.3; p.ea = -0.2; } },
    climb: { d: 0.7, loop: 1, cyc: 0.3, m: 'focus', f(p, k) { const s = Math.sin(k * chxTau); p.hz = -0.03; p.ca = 0.12; p.na = -0.28; p.cc = s * 0.12; p.hc = -s * 0.1; p.Lx = 0.45; p.Rx = 0.45; p.Ly = 0.62 + s * 0.34; p.Ry = 0.62 - s * 0.34; p.Lz = p.Rz = 0.55; p.st = 0.25; p.Le = p.Re = 0.9; p.Fz = 0.08; p.Gz = 0.08; p.Fy = 0.09 - s * 0.08; p.Gy = 0.09 + s * 0.08; p.Fp = p.Gp = 0.35; p.Fw = p.Gw = 0.7; p.Fx = p.Gx = 0.03; p.ta = -0.3; } },
    swim: { d: 0.9, loop: 1, m: 'happy', f(p, k) { const a = k * chxTau; p.ra = 1.2; p.y = -0.12 + Math.sin(a * 2) * 0.012; p.rb = 0; p.cb = Math.sin(a) * 0.3; p.na = -0.8; p.nc = Math.sin(a) * 0.12; for (const [q, w] of [['L', a], ['R', a + Math.PI]]) { p[q + 'x'] = 0.45; p[q + 'y'] = Math.cos(w) * 0.95; p[q + 'z'] = -Math.sin(w) * 0.75; p[q + 'e'] = 0.9; } p.st = 0.15; p.Fz = Math.sin(a * 3) * 0.06; p.Gz = -p.Fz; p.Fp = p.Gp = 1.3; p.ta = -0.6; } },
    point: { d: 1.6, loop: 1, f(p, k) { const b = Math.sin(k * chxTau); p.cb = 0.3; p.hb = 0.1; p.ca = 0.06; p.na = 0.02; p.nc = -0.06; p.Rx = -0.05; p.Ry = 0.12 + b * 0.03; p.Rz = 1; p.Re = 0.4; p.st = 0.2; p.Ra = -1.35; p.Rl = 0; p.Lx = 0.62; p.Ly = -0.5; p.Lz = 0.05; p.Le = 1; p.Gz = -0.05; p.Gw = 0.5; p.hx = -0.012; p.tb = b * 0.4; } },
    dance1: { d: 0.96, loop: 1, m: 'happy', f(p, k) { const s = Math.sin(k * chxTau), b = Math.abs(Math.cos(k * chxTau)); p.hx = s * 0.035; p.hy = -0.045 * b; p.sq = 1.03 - b * 0.07; p.hc = s * 0.16; p.cc = -s * 0.22; p.nc = s * 0.2; p.cb = s * 0.25; p.Lx = 0.75; p.Rx = 0.75; p.Ly = -0.15 + s * 0.85; p.Ry = -0.15 - s * 0.85; p.Lz = p.Rz = 0.3; p.Le = p.Re = 0.8; p.st = 0.25 * Math.abs(s); p.Fx = p.Gx = 0.03; p.Fy = Math.max(0, -s) * 0.06; p.Gy = Math.max(0, s) * 0.06; p.Fp = Math.max(0, -s) * 0.6; p.Gp = Math.max(0, s) * 0.6; p.tb = -s * 0.7; p.ea = b * 0.15; } }, // 左右摇、手轮流举
    dance2: { d: 1.04, loop: 1, m: 'smug', f(p, k) { const h = (k * 2) % 1, L = k < 0.5, j = Math.sin(h * Math.PI), c = chxKf(h, [0, 1, 0.5, 0, 1, 1]); p.y = j * 0.055; p.sq = 1.04 - c * 0.12; p.hy = -0.06 * c; p.ca = 0.12 - j * 0.15; p.nc = (L ? -1 : 1) * 0.14 * j; p.na = c * 0.12; const f = L ? 'F' : 'G', g = L ? 'G' : 'F'; p[f + 'z'] = j * 0.22; p[f + 'y'] = j * 0.07; p[f + 'p'] = -j * 0.7; p[g + 'y'] = 0; p.Lx = p.Rx = 0.1 + c * 0.55; p.Ly = p.Ry = -0.25 + c * 0.25; p.Lz = p.Rz = 0.75 - c * 0.3; p.Le = p.Re = 1; p.cb = (L ? -1 : 1) * j * 0.35; p.tb = (L ? 1 : -1) * j * 0.6; p.ea = c * 0.2; } }, // 踢脚跟、拍手
    dance3: { d: 1.6, loop: 1, m: 'happy', f(p, k) { const r = chxKf(k, [0.12, 0, 0.55, chxTau]), u = chxKf(k, [0.05, 0, 0.2, 1, 0.5, 1, 0.62, 0]), e = chxKf(k, [0.55, 0, 0.66, 1, 0.92, 1, 1, 0]), b = Math.sin(k * chxTau * 4) * e; p.rb = r; p.y = u * 0.05; p.sq = 1 + u * 0.06 - 0.12 * chxKf(k, [0, 1, 0.1, 0.4, 0.2, 0, 0.55, 0, 0.62, 1, 0.75, 0, 0.94, 0.2, 1, 1]); p.Lx = chxLp(0.4, 0.95, u); p.Ly = chxLp(-0.88, -0.05, u); p.Rx = p.Lx; p.Ry = p.Ly; p.Rx = chxLp(p.Rx, 0.7, e); p.Ry = chxLp(p.Ry, 0.85, e); p.Lx = chxLp(p.Lx, 0.62, e); p.Ly = chxLp(p.Ly, -0.45, e); p.Le = 0.4 + 0.6 * e; p.Re = 0.8; p.st = 0.25 * Math.max(u, e); p.hx = -0.03 * e; p.cc = 0.16 * e + b * 0.05; p.nc = -0.12 * e; p.Fz = 0.08 * e; p.Fx = 0.05 * e; p.Fp = -0.4 * e; p.Gp = u * 0.8; p.Gy = u * 0.03; p.Fy = u * 0.09; p.tb = u; p.ea = u * 0.5; } }, // 转一圈、摆姿势
    cry: { d: 0.5, loop: 1, m: 'hurt', f(p, k) { const s = Math.sin(k * chxTau); p.hy = -0.03; p.ca = 0.24 + s * 0.02; p.na = 0.34 + s * 0.03; p.sq = 1 + s * 0.012; p.Lx = p.Rx = -0.12; p.Ly = p.Ry = 0.62 + s * 0.05; p.Lz = p.Rz = 1.0; p.Le = p.Re = 0.9; p.st = 0.25; p.Fw = p.Gw = -0.1; p.ea = 0.6; p.ta = 0.4; } },
    sleep: { d: 3.4, loop: 1, shut: 1, f(p, k) { const b = Math.sin(k * chxTau); CHX_AN.sit.f(p, k); p.ca = 0.12 + b * 0.03; p.na = 0.3 + b * 0.07; p.nc = 0.28 + b * 0.03; p.Ly = p.Ry = -0.75; p.Lx = p.Rx = -0.1; p.Lz = p.Rz = 0.5; p.sq = 1 + b * 0.012; p.tb = 0.5; p.ta = 0.2; p.ea = 0.5; } },
    shrug: { d: 1.1, m: 'smug', f(p, k) { const a = chxKf(k, [0, 0, 0.22, 1, 0.7, 1, 1, 0]), s = chxKf(k, [0.1, 0, 0.25, 1, 0.45, 0.6, 0.7, 0.8, 1, 0]); p.Lx = p.Rx = 0.4 + 0.42 * a; p.Ly = p.Ry = -0.88 + 0.6 * a; p.Lz = p.Rz = 0.12 + 0.35 * a; p.Le = p.Re = 0.2; p.La = p.Ra = 1.2 * a; p.sq = 1 + 0.035 * s; p.nc = 0.24 * a; p.na = 0.08 * a; p.hy = -0.015 * a; p.ca = -0.05 * a; p.tb = 0.3 * a; } },
  };

  // 内置动作先算成表（每个人物、每个动作一张），播的时候只在两格中间混，不用每格重算。toy 之类外面加的动作没有表，照旧每格叫 f
  for (const k in CHX_AN) CHX_AN[k].tab = 1; CHX_AN.idle.per = CHX_AN.wave.per = chxTau / 0.55; CHX_AN.drive.str = 1; // per：跟时间走的那几个数字多久一圈；str：跟方向盘走
  const chxTabs = {};
  const chxTab = (d, a) => {
    const A = CHX_AN[a]; if (!A.tab) return null; const id = d.id + a; if (chxTabs[id]) return chxTabs[id]; const N = CHX_NP, n = Math.max(32, Math.min(96, Math.ceil(A.d * 56))), at = (k, t, s) => { const p = chxP0(d); A.f(p, k, t, d, s); if (d.pose) d.pose(p, a, k, t); return CHX_PK.map(q => p[q]); }, r = { n, N, loop: A.loop ? 1 : 0, V: new Float64Array((n + 1) * N), per: 0, tn: 0, ti: null, tv: null, si: null, sv: null };
    for (let i = 0; i <= n; i++) r.V.set(at(i === n && A.loop ? 1 - 1e-9 : i / n, 0, 0), i * N);
    const z = at(0.3, 0, 0);
    if (A.per) { const m = 64, w = Array.from({ length: m + 1 }, (_, i) => at(0.3, i / m * A.per, 0)), ix = z.map((v, i) => i).filter(i => w.some(x => Math.abs(x[i] - z[i]) > 1e-9)); r.per = A.per; r.tn = m; r.ti = ix; r.tv = new Float64Array(w.flatMap(x => ix.map(i => x[i] - z[i]))); }
    if (A.str) { const w = at(0.3, 0, 1); r.si = z.map((v, i) => i).filter(i => Math.abs(w[i] - z[i]) > 1e-9); r.sv = new Float64Array(r.si.map(i => w[i] - z[i])); }
    return (chxTabs[id] = r);
  };
  // 姿势写进 v。z 里面有 k（0..1）、clock（秒）、steer
  const chxPoseV = (v, d, a, A, tab, z) => {
    const N = CHX_NP;
    if (tab) {
      const V = tab.V, x = z.k * tab.n, i = Math.min(tab.n - 1, Math.floor(x)), f = x - i, a0 = i * N, b0 = a0 + N; for (let j = 0; j < N; j++) v[j] = V[a0 + j] + (V[b0 + j] - V[a0 + j]) * f;
      if (tab.ti) { const y = (z.clock / tab.per) % 1 * tab.tn, m = Math.floor(y), g = y - m, w = tab.ti, W = tab.tv, L = w.length; for (let j = 0; j < L; j++) { const p = W[m * L + j]; v[w[j]] += p + (W[m * L + L + j] - p) * g; } }
      if (tab.si) for (let j = 0; j < tab.si.length; j++) v[tab.si[j]] += tab.sv[j] * z.steer;
      return;
    }
    const p = chxP0R(chxLP, d); A.f(p, z.k, z.clock, d, z.steer); if (d.pose) d.pose(p, a, z.k, z.clock); chxPV(v, p);
  };
  for (const k of CHX_PK) chxLP[k] = 0.5; // 先放小数，之后改数字不用另外要地方
  const chxP0R = (o, d) => { o.x = 0; o.y = 0; o.z = 0; o.ra = 0; o.rb = 0; o.rc = 0; o.sq = 1; o.hx = 0; o.hy = 0; o.hz = 0; o.ha = 0; o.hb = 0; o.hc = 0; o.ca = 0; o.cb = 0; o.cc = 0; o.na = 0; o.nb = 0; o.nc = 0; o.Lx = 0.4 + (d.s.armOut || 0); o.Ly = -0.88; o.Lz = 0.12; o.Le = 0.25; o.La = 0; o.Lb = 0; o.Lc = 0; o.Ll = 0; o.Rx = 0.4 + (d.s.armOut || 0); o.Ry = -0.88; o.Rz = 0.12; o.Re = 0.25; o.Ra = 0; o.Rb = 0; o.Rc = 0; o.Rl = 0; o.Fx = 0; o.Fy = 0; o.Fz = 0; o.Fp = 0; o.Fw = 0.18; o.Gx = 0; o.Gy = 0; o.Gz = 0; o.Gp = 0; o.Gw = 0.18; o.ta = 0; o.tb = 0; o.ea = 0; o.aw = 0; o.st = 0; o.gd = 0; o.vl = 0; o.vr = 0; return o; }; // 跟 chxP0 一样，用旧的那一个
  const chxPV = (v, p) => { v[0] = p.x; v[1] = p.y; v[2] = p.z; v[3] = p.ra; v[4] = p.rb; v[5] = p.rc; v[6] = p.sq; v[7] = p.hx; v[8] = p.hy; v[9] = p.hz; v[10] = p.ha; v[11] = p.hb; v[12] = p.hc; v[13] = p.ca; v[14] = p.cb; v[15] = p.cc; v[16] = p.na; v[17] = p.nb; v[18] = p.nc; v[19] = p.Lx; v[20] = p.Ly; v[21] = p.Lz; v[22] = p.Le; v[23] = p.La; v[24] = p.Lb; v[25] = p.Lc; v[26] = p.Ll; v[27] = p.Rx; v[28] = p.Ry; v[29] = p.Rz; v[30] = p.Re; v[31] = p.Ra; v[32] = p.Rb; v[33] = p.Rc; v[34] = p.Rl; v[35] = p.Fx; v[36] = p.Fy; v[37] = p.Fz; v[38] = p.Fp; v[39] = p.Fw; v[40] = p.Gx; v[41] = p.Gy; v[42] = p.Gz; v[43] = p.Gp; v[44] = p.Gw; v[45] = p.ta; v[46] = p.tb; v[47] = p.ea; v[48] = p.aw; v[49] = p.st; v[50] = p.gd; v[51] = p.vl; v[52] = p.vr; };

  // ───────── 脸：画在一张透明小图上，贴在头的前面（2D 也用同一张）─────────
  // 画笔单位：头中心 = (0,0)，1 = 0.25 身高，y 往下。f = d.face：
  // {ex, ey 眼睛位置, ew, eh 眼睛半宽半高, iris 眼睛颜色, my 嘴巴高度, mw 嘴宽, brow 眉毛颜色, bw 眉粗, by 眉高, ck 腮红, st:'dot'|'led', lash, mz 口鼻颜色, wm 猫嘴, mst 胡子}
  const CHX_MOOD = ['ok', 'happy', 'angry', 'hurt', 'ko', 'wow', 'smug', 'scared', 'focus'];
  function chxFace(c, d, mood, bl, lk) {
    const f = d.face, ink = f.ink || CHX_INK, led = f.st === 'led', ec = led ? f.iris : ink; c.lineCap = c.lineJoin = 'round';
    const el = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.001, a), Math.max(0.001, b), r, 0, chxTau); }, line = (w, col, fn) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); fn(); c.stroke(); };
    // 腮红
    if (f.ck) { c.globalAlpha = mood === 'happy' || mood === 'smug' ? 0.85 : mood === 'scared' || mood === 'ko' ? 0.25 : 0.55; c.fillStyle = f.ck; for (const s of [-1, 1]) { el(s * (f.cx || f.ex + f.ew * 1.25), f.cy || f.ey + f.eh * 1.35, f.cr || 0.13, (f.cr || 0.13) * 0.62); c.fill(); } c.globalAlpha = 1; }
    if (f.pre) f.pre(c, mood);
    const shut = bl > 0.7 && !['happy', 'hurt', 'ko'].includes(mood);
    for (const s of [-1, 1]) {
      const x = s * f.ex, y = f.ey, w = f.ew, h = f.eh, lw = Math.max(0.045, w * 0.36);
      c.save(); c.translate(x, y);
      if (mood === 'ko') { line(f.st === 'led' || s > 0 ? lw : 0.042, ec, () => { if (f.st === 'led' || s > 0) { const k = w * 0.85; c.moveTo(-k, -k); c.lineTo(k, k); c.moveTo(k, -k); c.lineTo(-k, k); } else for (let a = 1; a < 14.5; a += 0.3) { const r = Math.max(w, 0.11) * 0.072 * a; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }); }
      else if (mood === 'happy') line(lw * 1.1, ec, () => { c.moveTo(-w * 1.05, h * 0.25); c.quadraticCurveTo(0, -h * 1.05, w * 1.05, h * 0.25); });
      else if (mood === 'hurt') line(lw, ec, () => { c.moveTo(-s * w * -0.9, -h * 0.5); c.lineTo(-s * w * 0.75, 0); c.lineTo(s * w * 0.9, h * 0.45); });
      else if (shut) line(lw, ec, () => { c.moveTo(-w * 1.05, h * 0.12); c.quadraticCurveTo(0, h * 0.5, w * 1.05, h * 0.12); });
      else {
        const big = mood === 'wow' || mood === 'scared', lid = mood === 'angry' ? 0.36 : mood === 'smug' ? 0.48 : mood === 'focus' ? 0.34 : f.lid || 0, W = w * (big ? 1.32 : 1), Hh = h * (big ? 1.16 : 1) * (1 - bl * 0.6);
        c.save();
        if (lid) { c.beginPath(); const yl = -Hh + lid * 2 * Hh, tl = mood === 'angry' ? 0.5 : mood === 'focus' ? 0.2 : 0; c.moveTo(-2, yl + tl * s * -2 * -1); c.lineTo(2, yl - tl * s * 2); c.lineTo(2, 2); c.lineTo(-2, 2); c.closePath(); c.clip(); }
        if (big && !led) { // 眼白 + 小黑点 = 吓到
          c.fillStyle = '#fff'; el(0, 0, W, Hh); c.fill(); c.lineWidth = 0.035; c.strokeStyle = ink; c.stroke(); c.fillStyle = ink; const r = w * (mood === 'wow' ? 0.62 : 0.4); el(lk * 0.05 - s * 0.01, 0, r, r * 1.1); c.fill(); c.fillStyle = '#fff'; el(-r * 0.35, -r * 0.4, r * 0.34, r * 0.34); c.fill();
        } else if (led) { c.fillStyle = f.iris; el(0, 0, W, Hh); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; el(-W * 0.3 + lk * 0.05, -Hh * 0.35, W * 0.3, Hh * 0.24); c.fill(); }
        else {
          if (f.sc) { c.fillStyle = f.sc; el(0, 0, W * 1.32, Hh * 1.14); c.fill(); c.lineWidth = 0.03; c.strokeStyle = ink; c.stroke(); }
          const g = c.createLinearGradient(0, -Hh, 0, Hh); g.addColorStop(0, ink); g.addColorStop(0.5, ink); g.addColorStop(1, f.iris || ink); c.fillStyle = g; el(lk * 0.05, 0, W, Hh); c.fill();
          c.fillStyle = '#fff'; el(lk * 0.075 - W * 0.28, -Hh * 0.4, W * 0.36, Hh * 0.27); c.fill(); c.globalAlpha = 0.75; el(lk * 0.06 + W * 0.34, Hh * 0.42, W * 0.17, Hh * 0.12); c.fill(); c.globalAlpha = 1;
        }
        c.restore();
        if (lid && !led) { const yl = -Hh + lid * 2 * Hh, tl = mood === 'angry' ? 0.5 : mood === 'focus' ? 0.2 : 0, k = Math.sqrt(Math.max(0.1, 1 - Math.pow(1 - lid * 2, 2))) * W * 1.12; line(lw * 0.85, ink, () => { c.moveTo(-k, yl + tl * s * k); c.lineTo(k, yl - tl * s * k); }); }
        if (f.lash) line(0.035, ink, () => { for (const a of [0.25, 0.75]) { const q = -Math.PI / 2 + s * (0.5 + a * 0.75); c.moveTo(Math.cos(q) * W, Math.sin(q) * Hh); c.lineTo(Math.cos(q) * (W + 0.07), Math.sin(q) * (Hh + 0.07)); } });
      }
      c.restore();
      // 眉毛
      const bw = f.bw || 0.05, by = f.ey - f.eh - (f.by || 0.1), L = f.bl || w * 1.1;
      const m = { ok: [0, 0], happy: [-0.05, -0.06], angry: [0.08, 0.5], hurt: [0.02, -0.4], ko: [-0.02, -0.3], wow: [-0.12, -0.1], smug: [s > 0 ? -0.1 : 0.05, s > 0 ? -0.15 : 0.15], scared: [-0.07, -0.5], focus: [s > 0 ? -0.03 : 0.07, s > 0 ? 0.05 : 0.3] }[mood];
      if (f.brow) line(bw, f.brow, () => { const Y = by + m[0], t = m[1] * L * 0.75; c.moveTo(s * (f.ex - L), Y + t); c.quadraticCurveTo(s * f.ex, Y - 0.05, s * (f.ex + L), Y - t * 0.8 + 0.02); });
    }
    // 嘴
    const mc = f.mc || (led ? f.iris : ink), y = f.my, w = f.mw || 0.15, th = f.mt || 0.045;
    const open = (a, b, k) => { c.save(); c.beginPath(); c.moveTo(-a, y - b * 0.35); c.quadraticCurveTo(0, y - b * 0.35 + (k || 0.02), a, y - b * 0.35); c.bezierCurveTo(a, y + b, -a, y + b, -a, y - b * 0.35); c.closePath(); c.fillStyle = led ? f.iris : '#7a1f3d'; c.fill(); if (!led) { c.save(); c.clip(); c.fillStyle = '#ff7f8e'; el(0, y + b * 0.75, a * 0.7, b * 0.5); c.fill(); c.restore(); c.lineWidth = th * 0.85; c.strokeStyle = ink; c.stroke(); } c.restore(); };
    if (mood === 'happy') open(w * 1.15, w * 1.15);
    else if (mood === 'wow') { c.fillStyle = led ? f.iris : '#7a1f3d'; el(0, y + 0.03, w * 0.45, w * 0.6); c.fill(); if (!led) { c.lineWidth = th * 0.85; c.strokeStyle = ink; c.stroke(); } }
    else if (mood === 'scared') { c.beginPath(); const a = w * 0.95; c.moveTo(-a, y + 0.09); c.quadraticCurveTo(-a * 0.5, y - 0.07, 0, y - 0.01); c.quadraticCurveTo(a * 0.5, y - 0.07, a, y + 0.09); c.quadraticCurveTo(a * 0.5, y + 0.05, 0, y + 0.1); c.quadraticCurveTo(-a * 0.5, y + 0.05, -a, y + 0.09); c.closePath(); c.fillStyle = led ? f.iris : '#fff'; c.fill(); c.lineWidth = th * 0.8; c.strokeStyle = mc; c.stroke(); }
    else if (mood === 'ko') { open(w * 0.75, w * 0.7); if (!led) { c.fillStyle = '#ff7f8e'; c.beginPath(); c.ellipse(w * 0.3, y + w * 0.62, w * 0.3, w * 0.5, 0, 0, chxTau); c.fill(); c.lineWidth = th * 0.7; c.strokeStyle = ink; c.stroke(); } }
    else if (mood === 'ok' && f.grin) { c.save(); c.beginPath(); c.moveTo(-w, y - 0.035); c.quadraticCurveTo(0, y + 0.03, w, y - 0.035); c.bezierCurveTo(w * 0.85, y + w * 0.84, -w * 0.85, y + w * 0.84, -w, y - 0.035); c.closePath(); c.fillStyle = '#a8324a'; c.fill(); c.save(); c.clip(); c.fillStyle = '#ff8f98'; el(0, y + w * 0.7, w * 0.6, w * 0.26); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-w, y - 0.1); c.lineTo(w, y - 0.1); c.lineTo(w, y + 0.0); c.quadraticCurveTo(0, y + w * 0.52, -w, y + 0.0); c.closePath(); c.fill(); c.restore(); c.restore(); }
    else line(th, mc, () => {
      if (mood === 'angry') { c.moveTo(-w * 0.9, y + 0.07); c.quadraticCurveTo(0, y - 0.09, w * 0.9, y + 0.07); }
      else if (mood === 'hurt') { c.moveTo(-w, y + 0.03); c.quadraticCurveTo(-w * 0.6, y - 0.07, -w * 0.2, y + 0.03); c.quadraticCurveTo(w * 0.2, y + 0.12, w * 0.5, y + 0.01); c.lineTo(w, y + 0.05); }
      else if (mood === 'smug') { c.moveTo(-w * 0.7, y + 0.03); c.quadraticCurveTo(w * 0.3, y + 0.1, w * 1.05, y - 0.08); }
      else if (mood === 'focus') { c.moveTo(-w * 0.55, y + 0.02); c.lineTo(w * 0.6, y - 0.01); }
      else if (f.wm) { const a = w * 0.58, b = w * 0.5, Y = y - 0.015; c.ellipse(-a, Y, a, b, 0, Math.PI, 0, true); c.ellipse(a, Y, a, b, 0, Math.PI, 0, true); }
      else { c.moveTo(-w, y - 0.03); c.quadraticCurveTo(0, y + 0.12, w, y - 0.03); }
    });
    if (f.post) f.post(c, mood);
    if (mood === 'scared' || mood === 'hurt') { c.fillStyle = '#8fd8ff'; c.strokeStyle = ink; c.lineWidth = 0.025; const X = f.ex + f.ew * 2.1, Y = f.ey - f.eh * 0.9; c.beginPath(); c.moveTo(X, Y - 0.12); c.quadraticCurveTo(X + 0.1, Y + 0.05, X, Y + 0.07); c.quadraticCurveTo(X - 0.1, Y + 0.05, X, Y - 0.12); c.fill(); c.stroke(); } // 冷汗
  }
  const chxCv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
  const chxFaceCv = (d, mood, bl, lk, S) => { const c = chxCv(S), x = c.getContext('2d'); x.scale(S / 2, S / 2); x.translate(1, 1); chxFace(x, d, mood, bl, lk); return c; };
  // 头和身体的花纹：四格（头前、头后、身前、身后），每格 2.4 × 2.4 单位
  function chxSkin(d, S) {
    const c = chxCv(S), x = c.getContext('2d'), h = S / 2;
    [[0, 0, 'h', 1], [1, 0, 'h', 0], [0, 1, 'b', 1], [1, 1, 'b', 0]].forEach(([i, j, k, front]) => { x.save(); x.beginPath(); x.rect(i * h, j * h, h, h); x.clip(); x.translate(i * h + h / 2, j * h + h / 2); x.scale(h / 2.4, h / 2.4); x.lineCap = x.lineJoin = 'round'; d.paint(x, k, !!front); x.restore(); });
    x.fillStyle = '#fff'; x.fillRect(0, 0, S * 0.012, S * 0.012); return c;
  }

  // ───────── 大家共用的手脚、鞋子 ─────────
  // o = {skin, r 手臂粗, sl 袖子[颜色, 到哪里 0..1, 半径, 袖口颜色], lr 腿粗, leg 腿颜色, pt 裤子[颜色, 到哪里, 半径, 裤脚颜色], sock[颜色, 从哪里], hand 手颜色, hr 手大小, shoe{c, sole, hi 高筒, t 鞋舌}}
  function chxLimbs(B, o) {
    const b = B.bind, ar = o.r || 0.036, hr = o.hr || 0.052;
    B.both((s, L) => {
      const S = b[s > 0 ? 3 : 6], H = b[s > 0 ? 5 : 8], T = b[s > 0 ? 9 : 12], A = b[s > 0 ? 11 : 14], wa = B.wArm(s), wl = B.wLeg(s), sx = S[0], y0 = S[1], y1 = H[1], at = k => chxLp(y0, y1, k);
      if (!o.noArm) {
        const ak = o.sl ? o.sl[1] : 0; B.tube(ak > 0.6 ? [[sx, at(ak - 0.18), 0, ar], [sx, y1 + 0.005, 0, ar * 0.9]] : ak ? [[sx, at(ak - 0.18), 0, ar * 1.05], [sx, at(0.6), 0, ar], [sx, y1 + 0.005, 0, ar * 0.9]] : [[sx - s * 0.03, y0 + 0.012, 0, ar * 1.12], [sx, y0 - 0.02, 0, ar * 1.08], [sx, at(0.55), 0, ar], [sx, y1 + 0.005, 0, ar * 0.9]], { c: o.arm || o.skin, wf: wa, nu: 12, nv: 10, gl: 0.15 });
        if (o.sl) { const [c, k, r, cc] = o.sl; B.tube([[sx - s * 0.045, y0 + 0.018, 0, r * 0.95], [sx, y0 - 0.012, 0, r * 1.05], [sx + s * 0.002, at(k * 0.6), 0, r], [sx + s * 0.002, at(k), 0, r * 1.06]], { c, wf: wa, nu: 14, nv: 10, flat: 0 }); if (cc) B.ring([sx + s * 0.002, at(k) - r * 0.35, 0], r * 0.93, r * 0.3, { c: cc, wf: wa, nu: 14, nv: 6, ol: 0.8 }); }
        if (!o.noHand) { const h = { b: 'ha' + L, c: o.hand || o.skin, gl: 0.2 }; B.ball([H[0], H[1] - hr * 0.62, 0.004], [hr * 0.86, hr * 1.02, hr * 0.98], { ...h, nu: 14, nv: 10, p: 2.2 }); B.ball([H[0] - s * hr * 0.42, H[1] - hr * 0.42, hr * 0.86], [hr * 0.36, hr * 0.56, hr * 0.42], { ...h, nu: 10, nv: 8, rot: [-0.5, 0, s * 0.25], ol: 0.8 }); }
      }
      if (!o.noLeg) {
        const lr = o.lr || 0.044, lx = T[0], ty = T[1], ay = A[1], lt = k => chxLp(ty, ay, k);
        const pk = o.pt ? o.pt[1] : 0; if ((pk < 0.8 || o.sock) && !o.noShin) B.tube(pk ? [[lx, lt(Math.max(0, pk - 0.2)), 0, lr], [lx, ay - 0.005, 0, lr * 0.86]] : [[lx, ty + 0.03, 0, lr * 1.1], [lx, lt(0.4), 0, lr], [lx, ay - 0.005, 0, lr * 0.86]], { cs: o.sock ? [[0, o.leg || o.skin], ...o.sock.map(z => [pk ? (z[1] - Math.max(0, pk - 0.2)) / (1 - Math.max(0, pk - 0.2)) : z[1], z[0]])] : [[0, o.leg || o.skin]], wf: wl, nu: 12, nv: 10 });
        if (o.pt) { const [c, k, r, cc] = o.pt; B.tube([[lx * 0.9, ty + 0.035, 0, r * 0.98], [lx, lt(k * 0.5), 0, r], [lx * 1.02, lt(k), 0, r * 1.04]], { c, wf: wl, nu: 14, nv: 10 }); if (cc) B.ring([lx * 1.02, lt(k) - r * 0.45, 0], r * 0.9, r * 0.24, { c: cc, wf: wl, nu: 14, nv: 6, ol: 0.8 }); }
        const sh = o.shoe; if (sh) {
          const k = sh.s || 1, bb = { b: 'ft' + L }, fl = p => [p[0], Math.max(p[1], -0.034 * k), p[2]];
          B.ball([lx, 0.044 * k, 0.03 * k], [0.054 * k, 0.05 * k, 0.088 * k], { ...bb, c: sh.c, p: 2.3, q: 2.3, df: p => { const f = p[2] / (0.088 * k); return fl([p[0] * (1 + f * 0.12), p[1] * (1 - Math.max(0, f) * 0.18), p[2]]); }, gl: sh.gl || 0.2, nu: 16, nv: 12 });
          B.ball([lx, 0.013 * k, 0.031 * k], [0.06 * k, 0.0145 * k, 0.096 * k], { ...bb, c: sh.sole || '#ffffff', p: 5, q: 2.3, df: p => [p[0] * (1 + p[2] / (0.096 * k) * 0.12), p[1], p[2]], nu: 18, nv: 6 });
          if (sh.t) B.ball([lx, 0.088 * k, 0.02 * k], [0.03 * k, 0.02 * k, 0.032 * k], { ...bb, c: sh.t, rot: [0.5, 0, 0], nu: 10, nv: 6, ol: 0.7 });
          if (sh.hi) B.tube([[lx, 0.05 * k, -0.004, 0.047 * k], [lx, sh.hi, 0, sh.hr || 0.052 * k]], { wf: (x, y) => { const t = chxSS(ay - 0.01, ay + 0.03, y); return [['ft' + L, 1 - t], ['sh' + L, t]]; }, c: sh.c, nu: 14, nv: 6, gl: sh.gl || 0.2 }), sh.cuff && B.ring([lx, sh.hi, 0], (sh.hr || 0.052 * k) * 0.95, 0.012, { b: 'sh' + L, c: sh.cuff, nu: 14, nv: 6, ol: 0.7 });
        }
      }
    });
  }

  // ───────── 人物 ─────────
  // k = 存在房间里的 emoji（不改）；c = [主色, 第二色, 点缀]；s 身材；mk(B) 造型；paint(画笔, 'h' 头|'b' 身, 前面?) 花纹
  const CHX = [
    { k: '🦊', id: 'fox', n: '阿狐', tag: '外卖小哥', line: '五分钟就到！……塞车不算。', c: ['#ff8a3c', '#12808c', '#ffc93c'],
      s: { ko: 'sit', head: { c: [0, 0.205, 0.012], r: [0.232, 0.2, 0.205], p: 2.25, q: 2.15, tp: 0.04, bumps: [[0.95, -0.42, 0.35, 0.03, 0.42], [-0.95, -0.42, 0.35, 0.03, 0.42], [0, -0.33, 1, 0.062, 0.36]] },
        body: [[0.165, 0.1, 0.085], [0.2, 0.14, 0.12], [0.27, 0.15, 0.132, 0.004], [0.36, 0.142, 0.122, 0.004], [0.45, 0.128, 0.104], [0.51, 0.09, 0.08], [0.545, 0.07, 0.065]],
        ear: [0.13, 0.9, -0.01], tail: [[0.02, 0.22, -0.08], [0.15, 0.19, -0.17], [0.3, 0.3, -0.21]] },
      face: { ex: 0.4, ey: 0.02, ew: 0.125, eh: 0.2, iris: '#9a4a1c', my: 0.55, mw: 0.16, mt: 0.05, wm: 1, brow: '#7a3413', bw: 0.055, by: 0.07, ck: '#ff6f4a', cx: 0.56, cy: 0.3, cr: 0.1 },
      paint(x, k, fr) {
        const [O, T, Y] = this.c, W = '#fff3df';
        if (k === 'h') {
          x.fillStyle = O; x.fillRect(-2, -2, 4, 4);
          if (fr) { x.fillStyle = W; x.beginPath(); x.moveTo(-0.98, 0.72); x.quadraticCurveTo(-0.86, 0.3, -0.56, 0.32); x.quadraticCurveTo(-0.3, 0.36, 0, 0.06); x.quadraticCurveTo(0.3, 0.36, 0.56, 0.32); x.quadraticCurveTo(0.86, 0.3, 0.98, 0.72); x.lineTo(1.3, 1.3); x.lineTo(-1.3, 1.3); x.fill(); }
                  } else {
          x.fillStyle = T; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#2e2f57'; x.fillRect(-2, 0.36, 4, 2); // 外套 + 裤子
          x.fillStyle = Y; x.fillRect(-2, -0.12, 4, 0.13); x.fillStyle = '#fff8e2'; x.fillRect(-2, -0.075, 4, 0.045);
          if (fr) { x.strokeStyle = '#0a5963'; x.lineWidth = 0.035; x.beginPath(); x.moveTo(0, -0.8); x.lineTo(0, 0.4); x.stroke(); x.fillStyle = '#fff8e2'; x.fillRect(-0.025, -0.56, 0.05, 0.09); x.strokeStyle = '#26314f'; x.lineWidth = 0.12; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 0.3, -0.75); x.quadraticCurveTo(s * 0.4, -0.2, s * 0.62, 0.2); x.stroke(); } }
        }
      },
      mk(B) {
        const [O, T, Y] = this.c, W = '#fff3df', DK = '#4a2030';
        B.head(); B.torso();
        chxLimbs(B, { skin: O, sl: [T, 0.86, 0.05, Y], hand: DK, lr: 0.045, pt: ['#2e2f57', 0.86, 0.055, '#3d3f70'], shoe: { c: '#ff5b45', sole: '#fff8ea', t: '#fff8ea' } });
        B.wrap(u => 0.225, 0.275, 0.014, { c: T, pw: 4 }); B.ring([0, 0.515, 0], 0.088, 0.024, { c: '#0f6d78', el: 1.1 }); // 下摆、领子
        // 鼻子、耳朵、尾巴
        { const p = B.hp(0.25, 0.592); B.ball([0, p[1] + 0.006, p[2]], [0.032, 0.023, 0.022], { b: 'head', c: CHX_INK, gl: 1, nu: 12, nv: 8 }); }
        B.both((s, L) => { const sh = [[-0.078, 0], [-0.07, 0.07], [-0.012, 0.185], [0.045, 0.1], [0.078, 0], [0, -0.03]].map(p => [p[0] * s, p[1]]), at = [s * 0.142, 0.885, -0.005], rot = [-0.08, s * 0.25, -s * 0.3]; B.puff(sh, 0.034, { b: 'e' + L, c: O, at, rot }); B.puff(sh.map(p => [p[0] * 0.62, p[1] * 0.68 + 0.012]), 0.012, { b: 'e' + L, c: DK, at: [at[0] + s * 0.007, at[1], at[2] + 0.029], rot, ol: 0 }); });
        B.tube([[0.02, 0.22, -0.08, 0.03], [0.1, 0.185, -0.15, 0.052], [0.215, 0.2, -0.2, 0.08], [0.305, 0.3, -0.215, 0.094], [0.33, 0.425, -0.205, 0.066], [0.3, 0.52, -0.19, 0.014]], { cs: [[0, O], [0.68, W]], nu: 16, nv: 18, wf: (x, y, z) => { const t = chxSS(0.06, 0.18, x), u = chxSS(0.25, 0.4, y); return u > 0 ? [['t2', 1 - u], ['t3', u]] : [['t1', 1 - t], ['t2', t]]; } });
        // 头盔：耳朵从洞里伸出来
        const hv = u => 0.385 + 0.055 * Math.sin((u + 0.5) * chxTau) + 0.02 * Math.cos(u * 2 * chxTau); B.shell(0, hv, 0.022, { c: W, gl: 0.9, nv: 14 }); B.shell(u => hv(u) - 0.045, u => hv(u) + 0.012, 0.031, { c: T, gl: 0.5, nv: 6 });
        B.shell(0.0, u => 0.2 + 0.18 * Math.pow(Math.abs(Math.sin(u * chxTau)), 1.2) - (Math.abs(Math.cos(u * chxTau)) > 0.35 ? 0 : 0), 0.0275, { c: Y, gl: 0.9, u0: 0.205, u1: 0.295, pw: 10, nu: 8, ol: 0 }); B.shell(0.0, 0.4, 0.0275, { c: Y, gl: 0.9, u0: 0.705, u1: 0.795, pw: 10, nu: 8, ol: 0 });
        B.tube([[-0.15, 0.855, 0.155, 0.012], [-0.08, 0.872, 0.222, 0.017], [0, 0.876, 0.246, 0.019], [0.08, 0.872, 0.222, 0.017], [0.15, 0.855, 0.155, 0.012]], { b: 'head', c: T, el: 0.55, up: [0, 1, 0], nv: 12, nu: 10, gl: 0.5 }); // 帽檐
        if (!B.lo) { const sp = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * 2 - 1, a = Math.abs(t), p = B.hp(0.25 - t * 0.235, chxLp(0.9, 0.42, a * a), 0.002); sp.push([...p, 0.014]); } B.tube(sp, { b: 'head', c: T, el: 0.5, up: [0, 0, 1], nu: 10, nv: 24, keep: 1, keepV: 1 }); const q = B.hp(0.25, 0.9, 0.01); B.ball([q[0], q[1] - 0.002, q[2]], [0.03, 0.018, 0.016], { b: 'head', c: Y, p: 4, q: 4, ol: 0.4 }); } // 下巴带 + 扣
        // 保温箱
        const bx = [0, 0.4, -0.245], bo = { b: 'chest', rot: [0.06, 0, 0] }; B.ball(bx, [0.165, 0.165, 0.115], { ...bo, c: Y, p: 7, q: 6, nu: 28, nv: 18, gl: 0.3 }); B.ball([0, 0.545, -0.237], [0.173, 0.03, 0.123], { ...bo, c: '#ff9f2e', p: 5, q: 6, nu: 28, nv: 8 });
        B.ball([0, 0.402, -0.362], [0.09, 0.09, 0.006], { ...bo, c: '#fff8e2', nu: 22, nv: 6, ol: 0 }); B.ball([0, 0.385, -0.366], [0.058, 0.04, 0.008], { ...bo, c: '#ff5b45', nu: 18, nv: 8, ol: 0, df: p => [p[0], Math.min(p[1], 0.004), p[2]] }); for (const s of [-1, 0, 1]) B.tube([[s * 0.026, 0.405, -0.368, 0.005], [s * 0.026 + 0.009, 0.422, -0.369, 0.005], [s * 0.026, 0.44, -0.37, 0.004]], { b: 'chest', c: '#ff9f2e', nu: 6, nv: 5, ol: 0 });
        B.ball([0.1, 0.51, -0.366], [0.022, 0.012, 0.006], { ...bo, c: '#ff5b45', nu: 8, nv: 5, ol: 0 });
      } },

    { k: '🤠', id: 'uncle', n: '荣叔', tag: '羽球安哥', line: '再打一局就回家！（第七次）', c: ['#e8483f', '#ffffff', '#2f9e6e'],
      bg: '#f0a03a', s: { ko: 'back', koY: -0.03, shX: 0.15, head: { c: [0, 0.2, 0.005], r: [0.205, 0.198, 0.195], p: 2.15, q: 2.1, tp: -0.1, bumps: [[0.8, -0.55, 0.5, 0.02, 0.4], [-0.8, -0.55, 0.5, 0.02, 0.4]] },
        body: [[0.16, 0.1, 0.09], [0.195, 0.148, 0.135, 0.008], [0.255, 0.18, 0.178, 0.028], [0.32, 0.182, 0.185, 0.034], [0.4, 0.158, 0.145, 0.016], [0.47, 0.13, 0.105, 0.002], [0.52, 0.085, 0.078], [0.55, 0.07, 0.068]], armOut: 0.28, ear: [0.02, 0.788, -0.23], cape: [[0.06, 0.5, 0.11], [0.07, 0.4, 0.16]] },
      face: { ex: 0.32, ey: -0.02, ew: 0.088, eh: 0.13, my: 0.5, mw: 0.12, brow: '#6b6470', bw: 0.1, by: 0.12, bl: 0.13, ck: '#ff8a6a', cx: 0.56, cy: 0.22, cr: 0.12, iris: '#5a3323' },
      paint(x, k, fr) {
        const [R, W, G] = this.c, SK = '#f2b98c';
        if (k === 'h') { x.fillStyle = SK; x.fillRect(-2, -2, 4, 4); if (!fr) { x.fillStyle = 'rgba(190,120,90,.35)'; x.fillRect(-0.3, 0.45, 0.6, 0.05); x.fillRect(-0.22, 0.58, 0.44, 0.045); } }
        else {
          x.fillStyle = R; x.fillRect(-2, -2, 4, 4); x.fillStyle = W; x.fillRect(-2, 0.47, 4, 2); x.fillStyle = '#c22f35'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 1.3, -0.5); x.lineTo(s * 0.44, 0.5); x.lineTo(s * 1.3, 0.5); x.fill(); }
          x.fillStyle = '#ffd34d'; for (const s of [-1, 1]) { x.save(); x.beginPath(); x.moveTo(s * 0.44, 0.47); x.lineTo(s * 0.53, 0.47); x.lineTo(s * 1.36, -0.5); x.lineTo(s * 1.27, -0.5); x.fill(); x.restore(); }
          if (fr) { x.strokeStyle = '#a8252e'; x.lineWidth = 0.03; x.beginPath(); x.moveTo(0, -0.7); x.lineTo(0, -0.3); x.stroke(); x.fillStyle = W; for (const y of [-0.5, -0.36]) { x.beginPath(); x.arc(0, y, 0.032, 0, chxTau); x.fill(); } }
          else { x.fillStyle = W; x.font = '900 0.5px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(0, -0.12); x.scale(0.01, 0.01); x.font = '900 52px Arial, sans-serif'; x.fillText('88', 0, 0); x.restore(); }
        }
      },
      mk(B) {
        const [R, W, G] = this.c, SK = '#f2b98c', GR = '#77717d';
        B.head(); B.torso(); B.wrap(0.196, 0.226, 0.01, { c: R, pw: 4 });
        chxLimbs(B, { skin: SK, r: 0.036, sl: [R, 0.4, 0.056, W], hr: 0.05, lr: 0.039, pt: [W, 0.3, 0.066, '#ffd34d'], sock: [[W, 0.56], [R, 0.68], [W, 0.74], [R, 0.8], [W, 0.86]], shoe: { c: G, sole: '#fff8ea', t: W } });
        B.both((s, L) => { B.ball([s * 0.205, 0.715, -0.005], [0.03, 0.044, 0.034], { b: 'head', c: SK, nu: 12, nv: 10, rot: [0, s * 0.3, 0] }); B.ball([s * 0.222, 0.713, 0.008], [0.012, 0.024, 0.016], { b: 'head', c: '#dd9468', nu: 8, nv: 6, ol: 0 }); });
        { const p = B.hp(0.25, 0.53); B.ball([0, p[1], p[2] + 0.008], [0.044, 0.038, 0.038], { b: 'head', c: '#f0a27a', gl: 0.6, nu: 14, nv: 10, ol: B.hd ? 0.6 : 0 }); } // 大鼻子
        B.both(s => { B.tube([[0.004 * s, 0.655, 0.2, 0.02], [0.045 * s, 0.653, 0.196, 0.027], [0.088 * s, 0.636, 0.172, 0.02], [0.118 * s, 0.645, 0.148, 0.006]], { b: 'head', c: GR, nu: 10, nv: 10, el: 0.85 }); }); // 八字胡
        // 地中海：两边和后面的头发、头顶三根
        B.shell(0.3, u => 0.6 + 0.09 * Math.pow(Math.abs(Math.sin(u * chxTau)), 1.5) + 0.012 * Math.abs(Math.sin(u * 7 * chxTau)), u => 0.026 + 0.008 * Math.abs(Math.sin(u * 7 * chxTau)), { c: GR, u0: 0.475, u1: 1.025, pw: 5, nu: 44, nv: 12 });
        for (const [a, b] of [[-0.02, 0.05], [0, 0.0], [0.02, -0.05]]) B.tube([[-0.07, 0.905 + a * 0.3, b, 0.005], [-0.02, 0.945, b * 0.9 + 0.01, 0.0065], [0.05, 0.935, b * 0.8 + 0.02, 0.006], [0.1, 0.9, b * 0.7 + 0.03, 0.003]], { b: 'head', c: GR, nu: 6, nv: 8, ol: 0.5 });
        B.shell(0.27, 0.355, 0.016, { c: W, pw: 4, nv: 8 }); B.shell(0.298, 0.327, 0.0195, { c: R, pw: 4, nv: 5, ol: 0 }); // 头带
        B.ball([0, 0.788, -0.236], [0.024, 0.022, 0.016], { b: 'head', c: R, nu: 10, nv: 8 }); B.both((s, L) => B.tube([[s * 0.01, 0.785, -0.236, 0.012], [s * 0.05, 0.755, -0.262, 0.02], [s * 0.075, 0.695, -0.262, 0.023], [s * 0.085, 0.64, -0.25, 0.018]], { b: 'e' + L, c: W, el: 0.32, up: [1, 0, 0], nu: 10, nv: 8 }));
        // 领子、挂脖子的毛巾
        B.both(s => B.puff([[0.005, 0], [0.06, 0.03], [0.095, -0.005], [0.05, -0.055]].map(p => [p[0] * s, p[1]]), 0.012, { b: 'chest', c: W, at: [0, 0.513, 0.083], rot: [-0.5, s * 0.35, 0], nu: 14, nv: 6 }));
        B.ring([0, 0.522, -0.008], 0.1, 0.027, { b: 'chest', c: '#8fd3f0', el: 0.9, a0: 0.3, a1: 1.2, nu: 20 });
        B.both(s => B.tube([[s * 0.098, 0.52, 0.03, 0.026], [s * 0.112, 0.468, 0.115, 0.03], [s * 0.116, 0.4, 0.176, 0.032], [s * 0.114, 0.36, 0.2, 0.031]], { cs: [[0, '#8fd3f0'], [0.72, W], [0.84, '#8fd3f0']], el: 0.42, up: [1, 0, 0], nu: 12, nv: 12, flat: 0, wf: (x, y) => { const t = chxSS(0.47, 0.38, y) * 0.5; return [['chest', 1 - t], ['c1', t]]; } }));
        // 背后的羽球拍
        const rq = chxQe(0.12, 0, -0.62), C = [0.05, 0.44, -0.19], at = p => { const v = chxQv(rq, p); return [v[0] + C[0], v[1] + C[1], v[2] + C[2]]; }, bb = { b: 'chest' };
        B.ring(at([0, 0.33, 0]), 0.108, 0.0105, { ...bb, c: G, rot: [0, 0, 0], df: p => { const v = [p[0] * 0.93, p[2] * 1.18, p[1]]; return chxQv(rq, v); }, nu: 26, nv: 8, gl: 0.8 });
        for (let i = -2; i <= 2; i++) { const a = i * 0.036, h = 0.122 * Math.sqrt(1 - Math.pow(a / 0.104, 2)); B.tube([[...at([a, 0.33 - h, 0]), 0.0026], [...at([a, 0.33 + h, 0]), 0.0026]], { ...bb, c: '#fffbe8', nu: 4, nv: 1, ol: 0, flat: 1 }); const w = 0.099 * Math.sqrt(1 - Math.pow(a * 1.2 / 0.125, 2)); B.tube([[...at([-w, 0.33 + a * 1.2, 0]), 0.0026], [...at([w, 0.33 + a * 1.2, 0]), 0.0026]], { ...bb, c: '#fffbe8', nu: 4, nv: 1, ol: 0, flat: 1 }); }
        B.tube([[...at([0, 0.205, 0]), 0.009], [...at([0, 0.02, 0]), 0.008]], { ...bb, c: '#3a3550', nu: 8, nv: 2 }); B.tube([[...at([0, 0.02, 0]), 0.015], [...at([0, -0.12, 0]), 0.017]], { ...bb, cs: [[0, '#ffd34d'], [0.2, '#3a3550'], [0.9, '#ffd34d']], nu: 10, nv: 6 });
        B.tube([[0.12, 0.49, -0.07, 0.013], [0.03, 0.47, -0.125, 0.013], [-0.09, 0.36, -0.15, 0.013], [-0.17, 0.27, -0.08, 0.012]], { ...bb, c: '#3a3550', el: 0.5, nu: 8, nv: 10 });
      } },

    { k: '🤖', id: 'can', n: '阿锡', tag: '咖啡罐机器人', line: '少糖少奶，系统正常。', c: ['#c9d6e2', '#d9402f', '#ffe27a'],
      bg: '#c4874a', s: { ko: 'back', koY: -0.02, gl: 1, bq: 2, hipX: 0.075, shX: 0.17, shY: 0.44, armOut: 0.18, au: 0.11, af: 0.1, head: { c: [0, 0.205, 0], r: [0.198, 0.172, 0.198], p: 7, q: 2 },
        body: [[0.17, 0.13, 0.13], [0.185, 0.158, 0.158], [0.21, 0.16, 0.16], [0.225, 0.146, 0.146], [0.3, 0.147, 0.147], [0.4, 0.147, 0.147], [0.45, 0.146, 0.146], [0.465, 0.16, 0.16], [0.49, 0.158, 0.158], [0.5, 0.13, 0.13]], ear: [0, 0.885, -0.185], cape: [[0, 0.5, -0.1], [0, 0.4, -0.16]] },
      face: { st: 'led', ex: 0.29, ey: -0.02, ew: 0.115, eh: 0.16, iris: '#ffe27a', my: 0.33, mw: 0.13, mt: 0.05 },
      paint(x, k, fr) {
        const [M, R, Y] = this.c;
        if (k === 'h') {
          x.fillStyle = M; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#a9bacb'; x.fillRect(-2, -0.62, 4, 0.05); x.fillRect(-2, 0.58, 4, 0.05); x.fillStyle = '#eef5fb'; x.fillRect(-2, -0.57, 4, 0.03); x.fillRect(-2, 0.63, 4, 0.03);
          if (fr) { x.fillStyle = CHX_INK; x.beginPath(); x.roundRect(-0.66, -0.36, 1.32, 0.9, 0.3); x.fill(); x.fillStyle = '#3d2c58'; x.beginPath(); x.roundRect(-0.6, -0.3, 1.2, 0.78, 0.25); x.fill(); }
          else { x.fillStyle = '#8fa3b8'; for (let i = 0; i < 4; i++) { x.beginPath(); x.roundRect(-0.3, -0.25 + i * 0.16, 0.6, 0.07, 0.035); x.fill(); } }
        } else {
          x.fillStyle = M; x.fillRect(-2, -2, 4, 4); x.fillStyle = R; x.fillRect(-2, -0.4, 4, 0.9); x.fillStyle = '#fff1d6'; x.fillRect(-2, -0.4, 4, 0.07); x.fillRect(-2, 0.43, 4, 0.07);
          x.fillStyle = '#fff1d6'; if (fr) { x.beginPath(); x.ellipse(0, 0.05, 0.36, 0.3, 0, 0, chxTau); x.fill(); x.fillStyle = '#6b3a22'; x.beginPath(); x.moveTo(-0.2, -0.02); x.lineTo(0.16, -0.02); x.quadraticCurveTo(0.15, 0.2, 0.05, 0.22); x.lineTo(-0.09, 0.22); x.quadraticCurveTo(-0.19, 0.2, -0.2, -0.02); x.fill(); x.lineWidth = 0.05; x.strokeStyle = '#6b3a22'; x.beginPath(); x.arc(0.19, 0.07, 0.065, -1.4, 1.6); x.stroke(); x.lineWidth = 0.035; for (const s of [-0.08, 0.05]) { x.beginPath(); x.moveTo(s, -0.07); x.quadraticCurveTo(s + 0.05, -0.12, s, -0.17); x.stroke(); } }
          
        }
      },
      mk(B) {
        const [M, R, Y] = this.c, D = '#8fa3b8', GV = '#fff1d6', OR = '#ff9a3d';
        B.head({ nv: 40 }); B.torso({ gl: 0.9, nv: 26 });
        B.both((s) => { // 罐头边
          void s; }); B.ring([0, 0.882, 0], 0.192, 0.014, { b: 'head', c: '#eef5fb', gl: 1, nu: 34 }); B.ring([0, 0.572, 0], 0.192, 0.014, { b: 'head', c: '#eef5fb', gl: 1, nu: 34 });
        B.tube([[0, 0.48, 0, 0.07], [0, 0.565, 0, 0.07]], { b: 'chest', c: D, nu: 14, nv: 2 }); for (const y of [0.507, 0.53, 0.553]) B.ring([0, y, 0], 0.068, 0.014, { b: 'chest', c: '#6f8298', nu: 18, nv: 6, ol: 0.6 }); // 弹簧脖子
        // 打开的盖子 + 吸管
        const lq = chxQe(-0.66, 0, 0.1); B.lathe([[0, 0.006], [0.15, 0.006], [0.182, 0.012], [0.192, 0], [0.182, -0.012], [0.182, -0.012, '#fff1d6', 1], [0.15, -0.006, '#fff1d6'], [0, -0.006, '#fff1d6']], { b: 'eL', c: '#dfe9f2', gl: 1, nu: 40, wavn: 26, at: [0, 0.885, -0.185], df: p => chxQv(lq, [p[0], p[1], p[2] + 0.19]), wav: (a, v) => (v > 0.2 && v < 0.8 && Math.sin(a) > -0.75 ? Math.sin(a * 13) * 0.035 : 0) });
        B.lathe([[0, 0], [0.07, 0], [0.075, 0.004], [0.07, 0.008], [0, 0.008]], { b: 'eL', c: '#b9c8d6', nu: 20, at: [0, 0.885, -0.185], df: p => chxQv(lq, [p[0], p[1] + 0.003, p[2] + 0.19]), ol: 0 });
        B.lathe([[0, 0.0], [0.184, 0.0], [0.184, -0.012], [0, -0.012]], { b: 'head', c: '#5b2f1c', nu: 28, at: [0, 0.886, 0], ol: 0, gl: 1 }); // 里面的咖啡
        B.tube([[0.08, 0.86, 0.03, 0.017], [0.1, 0.99, 0.03, 0.017], [0.108, 1.04, 0.032, 0.017], [0.15, 1.075, 0.05, 0.017], [0.2, 1.09, 0.07, 0.017]], { b: 'head', cs: [0, 1, 2, 3, 4, 5, 6].map(i => [i / 7, i % 2 ? '#ffffff' : R]), nu: 10, nv: 16, flat: 1 });
        // 耳朵 = 螺丝；手 = 波纹管 + 手套
        B.both((s, L) => {
          B.lathe([[0, 0.03], [0.036, 0.03], [0.046, 0.022], [0.046, -0.02], [0, -0.02]], { b: 'head', c: OR, gl: 0.8, nu: 16, at: [s * 0.205, 0.73, 0], rot: [0, 0, -s * Math.PI / 2] }); B.ball([s * 0.238, 0.73, 0], [0.014, 0.02, 0.02], { b: 'head', c: '#fff1d6', nu: 8, nv: 6, ol: 0.6 });
          const S = B.bind[s > 0 ? 3 : 6], H = B.bind[s > 0 ? 5 : 8], wa = B.wArm(s), pts = []; for (let i = 0; i <= 16; i++) pts.push([S[0] + (i ? 0 : -s * 0.02), chxLp(S[1] + 0.005, H[1] + 0.01, i / 16), 0, i % 2 ? 0.0235 : 0.031]); B.tube(B.lo ? [pts[0], pts[8], pts[16]] : pts, { c: D, wf: wa, nu: 10, nv: B.lo ? 5 : B.hd ? 32 : 16, keepV: 1, gl: 0.8, ol: 0.8 });
          B.ball([S[0] - s * 0.012, S[1], 0], [0.042, 0.042, 0.042], { b: 'chest', c: OR, nu: 12, nv: 10, gl: 0.8 });
          B.ring([H[0], H[1] + 0.004, 0], 0.036, 0.018, { b: 'ha' + L, c: OR, nu: 14, nv: 8 });
          const T = B.bind[s > 0 ? 9 : 12], A = B.bind[s > 0 ? 11 : 14], q = []; for (let i = 0; i <= 12; i++) q.push([T[0], chxLp(T[1] + 0.01, A[1] - 0.01, i / 12), 0, i % 2 ? 0.027 : 0.035]); B.tube(B.lo ? [q[0], q[6], q[12]] : q, { c: D, wf: B.wLeg(s), nu: 10, nv: B.lo ? 5 : B.hd ? 24 : 12, keepV: 1, gl: 0.8, ol: 0.8 });
        });
        chxLimbs(B, { skin: GV, r: 0.02, hand: GV, hr: 0.064, lr: 0.02, leg: D, shoe: { c: R, sole: '#fff1d6', gl: 1, s: 1.12 } });
        // 背后的发条
        B.tube([[0, 0.34, -0.14, 0.012], [0, 0.34, -0.2, 0.012]], { b: 'chest', c: OR, nu: 8, nv: 2 }); B.both(s => B.ring([s * 0.042, 0.34, -0.21], 0.03, 0.013, { b: 'chest', c: OR, df: p => [p[0] * 1.2, p[2], p[1]], nu: 16, nv: 8, gl: 0.8 }));
      } },

    { k: '🐸', id: 'frog', n: '呱呱', tag: '雨季专家', line: '下雨天，我最精神。', c: ['#7ed957', '#ffd12e', '#3f7df0'],
      bg: '#4f9fe0', s: { ko: 'back', hipY: 0.205, hipX: 0.075, armOut: 0.3, shX: 0.125, shY: 0.44, chY: 0.31, nkY: 0.49, head: { c: [0, 0.18, 0.015], r: [0.262, 0.17, 0.215], p: 2.2, q: 2.15, tp: 0.14, bumps: [[0.62, 0.7, 0.3, 0.03, 0.45], [-0.62, 0.7, 0.3, 0.03, 0.45], [0, -0.2, 1, 0.03, 0.6]] },
        body: [[0.15, 0.1, 0.09], [0.19, 0.14, 0.125], [0.26, 0.15, 0.135], [0.35, 0.14, 0.125], [0.43, 0.12, 0.1], [0.48, 0.09, 0.08], [0.515, 0.07, 0.065]], ear: [0, 0.88, -0.16] },
      face: { dome: [[0.152, 0.165, 0.062, 0.096]], ex: 0.61, ey: -0.675, ew: 0.175, eh: 0.205, iris: '#2f6b2a', sc: '#fffbe6', my: 0.2, mw: 0.44, mt: 0.055, ck: '#ffb199', cx: 0.7, cy: 0.1, cr: 0.12, by: 0.03 },
      paint(x, k, fr) {
        const [G, Y] = this.c;
        if (k === 'h') { x.fillStyle = G; x.fillRect(-2, -2, 4, 4); if (fr) { x.fillStyle = '#eaf7c4'; x.beginPath(); x.moveTo(-1.3, 0.2); x.quadraticCurveTo(0, 0.42, 1.3, 0.2); x.lineTo(1.3, 1.4); x.lineTo(-1.3, 1.4); x.fill(); x.fillStyle = '#3c7d35'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 0.09, -0.08, 0.028, 0.02, 0, 0, chxTau); x.fill(); } x.fillStyle = 'rgba(60,140,50,.35)'; for (const [a, b, r] of [[-0.28, -0.42, 0.07], [0.02, -0.5, 0.05], [0.25, -0.4, 0.06]]) { x.beginPath(); x.arc(a, b, r, 0, chxTau); x.fill(); } } }
        else { x.fillStyle = Y; x.fillRect(-2, -2, 4, 4); }
      },
      mk(B) {
        const [G, Y, BL] = this.c, DY = '#f0ae12', RD = '#f0503c';
        B.head(); B.torso(); B.both(s => B.ball([s * 0.152, B.hc[1] + 0.165, B.hc[2] + 0.062], [0.096, 0.096, 0.096], { b: 'head', c: G, nu: 20, nv: 16 }));
        // 雨衣：喇叭形，下摆跟着腿动
        const cw = (x, y) => { const t = chxSS(0.34, 0.24, y), l = chxSS(-0.06, 0.06, x), k = chxSS(0.26, 0.16, y) * 0.45; return t <= 0 ? [['chest', 1]] : [['chest', 1 - t], ['hips', t * (1 - k)], ['thL', t * k * l], ['thR', t * k * (1 - l)]]; };
        B.lathe([[0.075, 0.505], [0.1, 0.49], [0.128, 0.44], [0.148, 0.36], [0.184, 0.27], [0.232, 0.19], [0.254, 0.152], [0.248, 0.14], [0.22, 0.146], [0.18, 0.2]], { c: Y, sm: 1, nu: 40, nv: 22, wavn: 24, ez: 0.92, wf: cw, gl: 0.25, wav: (a, v) => Math.sin(a * 6) * 0.035 * chxSS(0.45, 0.8, v) });
        B.ring([0, 0.172, 0], B.hd ? 0.2425 : 0.2475, B.hd ? 0.0075 : 0.0083, { c: '#fff6c9', nu: 32, wavn: 24, nv: 6, ez: 0.92, wf: cw, ol: 0, df: p => { const a = Math.atan2(p[2], p[0]); const k = 1 + Math.sin(a * 6) * 0.034; return [p[0] * k, p[1], p[2] * k]; } });
        for (const y of [0.44, 0.365, 0.29]) { const r = y > 0.42 ? 0.128 : y > 0.33 ? 0.147 : 0.171; B.ball([0, y, r * 0.92 + 0.004], [0.0165, 0.0165, 0.009], { wf: cw, c: BL, nu: 10, nv: 6, gl: 0.8, ol: 0.6 }); }
        B.both(s => B.puff([[-0.04, 0.03], [0.04, 0.03], [0.034, -0.035], [-0.034, -0.035]], 0.01, { at: [s * 0.1, 0.27, 0.142], rot: [-0.28, s * 0.6, 0], c: DY, wf: cw, nu: 14, nv: 6, ol: 0.7 }));
        chxLimbs(B, { skin: G, sl: [Y, 0.88, 0.054, DY], hr: 0.055, lr: 0.038, shoe: { c: RD, sole: '#fff3df', hi: 0.125, hr: 0.055, cuff: '#fff3df', gl: 0.9, s: 1.08 } });
        // 雨帽：包住后脑，眼睛露出来
        B.hood(f => 1.5 + 0.1 * Math.cos(2 * f) - 0.1 * Math.max(0, Math.sin(f)), 0.024, { c: Y, gl: 0.35 });
        B.tube([[0, 0.76, -0.12, 0.13], [0, 0.865, -0.165, 0.092], [0, 0.93, -0.198, 0.054], [0, 0.975, -0.245, 0.028], [0, 0.98, -0.29, 0.013]], { b: 'head', wf: (x, y) => { const t = chxSS(0.86, 0.95, y); return t > 0 ? [['head', 1 - t], ['eL', t]] : [['head', 1]]; }, c: Y, gl: 0.3, nu: 20, nv: 14 }); // 尖尖的帽子（会晃）
        B.ring([0, 0.492, 0.0], 0.108, 0.026, { c: DY, ez: 0.95, nu: 24 });
        // 背后的雨伞
        const rq = chxQe(0.1, 0, 0.98), C = [-0.015, 0.34, -0.215], at = p => { const v = chxQv(rq, p); return [v[0] + C[0], v[1] + C[1], v[2] + C[2]]; };
        B.lathe([[0.004, -0.36], [0.014, -0.33], [0.05, -0.15], [0.058, 0.03], [0.036, 0.1], [0.018, 0.12]], { sm: 1, c: BL, nu: 20, nv: 14, wavn: 15, at: C, df: p => chxQv(rq, p), wav: a => Math.sin(a * 5) * 0.16, gl: 0.3 }); B.ring(at([0, 0.02, 0]), 0.05, 0.009, { c: '#fff3df', df: p => chxQv(rq, p), nu: 14, nv: 6, ol: 0.5 });
        B.tube([[...at([0, 0.1, 0]), 0.0095], [...at([0, 0.33, 0]), 0.0115], [...at([0.012, 0.385, 0]), 0.0145], [...at([0.05, 0.408, 0]), 0.015], [...at([0.085, 0.38, 0]), 0.015], [...at([0.085, 0.34, 0]), 0.014]], { cs: [[0, '#fff3df'], [0.38, RD]], nu: 9, nv: 16 });
      } },

    { k: '🐼', id: 'panda', n: '大胖', tag: '炒粿条师傅', line: '加蛋吗？……加两粒啦！', c: ['#fbf7f0', '#e5432f', '#ffc93c'],
      s: { sz: 1.1, ko: 'sit', leg: 0.1, hipX: 0.098, shX: 0.195, shY: 0.455, armOut: 0.3, au: 0.1, af: 0.095, bk: 0.25, scarf: [0.525, 0.13, 0], head: { c: [0, 0.198, 0.015], r: [0.25, 0.2, 0.21], p: 2.2, q: 2.15, bumps: [[0.95, -0.4, 0.3, 0.03, 0.45], [-0.95, -0.4, 0.3, 0.03, 0.45], [0, -0.32, 1, 0.045, 0.34]] },
        body: [[0.14, 0.13, 0.12], [0.18, 0.2, 0.185, 0.012], [0.25, 0.232, 0.228, 0.034], [0.33, 0.232, 0.226, 0.038], [0.41, 0.208, 0.182, 0.018], [0.475, 0.17, 0.135], [0.525, 0.115, 0.1], [0.55, 0.085, 0.08]], ear: [0.165, 0.88, -0.02], cape: [[0.09, 0.52, 0.12], [0.1, 0.42, 0.2]] },
      face: { ex: 0.36, ey: 0.02, ew: 0.095, eh: 0.135, iris: '#7a4a2c', my: 0.52, mw: 0.13, mt: 0.05, wm: 1, brow: '#2f2938', bw: 0.055, by: 0.17, ck: '#ff8f7a', cx: 0.66, cy: 0.34, cr: 0.11, pre(c) { for (const s of [-1, 1]) { c.fillStyle = '#2f2938'; c.beginPath(); c.ellipse(s * 0.375, 0.06, 0.18, 0.235, s * 0.5, 0, chxTau); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(s * 0.36, 0.02, 0.115, 0.155, 0, 0, chxTau); c.fill(); } } },
      paint(x, k, fr) {
        const [W, R, Y] = this.c, D = '#2f2938'; x.fillStyle = W; x.fillRect(-2, -2, 4, 4);
        if (k === 'b') { x.fillStyle = D; x.fillRect(-2, -2, 4, 1.72); x.fillRect(-2, 0.56, 4, 2); if (!fr) { x.strokeStyle = R; x.lineWidth = 0.12; x.beginPath(); x.moveTo(-1.2, 0.1); x.lineTo(1.2, 0.1); x.stroke(); } }
      },
      mk(B) {
        const [W, R, Y] = this.c, D = '#2f2938', ST = '#7d8596';
        B.head(); B.torso(); B.both((s, L) => { B.ball([s * 0.17, 0.885, -0.02], [0.074, 0.07, 0.042], { b: 'e' + L, c: D, rot: [0, 0, -s * 0.4] }); B.ball([s * 0.17, 0.885, 0.012], [0.042, 0.04, 0.02], { b: 'e' + L, c: '#5a5066', rot: [0, 0, -s * 0.4], ol: 0 }); });
        { const p = B.hp(0.25, 0.585); B.ball([0, p[1], p[2]], [0.034, 0.022, 0.02], { b: 'head', c: CHX_INK, gl: 1, ol: 0.3 }); }
        chxLimbs(B, { skin: D, r: 0.052, hr: 0.062, lr: 0.066, shoe: { c: '#3f7fd6', sole: '#fff8ea', s: 1.2, t: '#fff8ea' } });
        // 围裙：前面一大片 + 口袋 + 围在脖子的带子
        B.wrap(u => 0.17 + 0.012 * Math.pow(Math.abs(u - 0.25) * 6, 2), u => 0.435 - 3.4 * Math.pow(Math.abs(u - 0.25), 2), 0.02, { c: R, u0: 0.055, u1: 0.445, pw: 8, nv: 22 }); B.wrap(0.225, 0.3, 0.032, { c: '#c92f22', u0: 0.17, u1: 0.33, pw: 8, ol: 0 }); B.wrap(0.285, 0.302, 0.036, { c: Y, u0: 0.17, u1: 0.33, pw: 5, ol: 0 });
        B.ball([0, 0.378, 0.238], [0.04, 0.04, 0.008], { b: 'chest', c: Y, ol: 0, rot: [-0.18, 0, 0] }); B.tube([[-0.012, 0.36, 0.249, 0.008], [0.014, 0.378, 0.249, 0.01], [-0.01, 0.4, 0.243, 0.004]], { b: 'chest', c: R, ol: 0, nu: 6, nv: 5 });
        // 挂脖子的毛巾
        B.ring([0, 0.532, -0.004], 0.125, 0.028, { b: 'chest', c: '#fffdf5', a0: 0.32, a1: 1.18, el: 0.9 }); B.both(s => B.tube([[s * 0.12, 0.53, 0.03, 0.027], [s * 0.135, 0.47, 0.13, 0.034], [s * 0.13, 0.4, 0.21, 0.035]], { cs: [[0, '#fffdf5'], [0.7, '#5bb8e8'], [0.82, '#fffdf5']], el: 0.4, up: [1, 0, 0], nv: 10, wf: (x, y) => { const t = chxSS(0.48, 0.4, y) * 0.4; return [['chest', 1 - t], ['c1', t]]; } }));
        // 头巾 + 后面的结
        B.shell(0, u => 0.3 + 0.05 * Math.sin((u + 0.5) * chxTau), 0.02, { c: R, nv: 12 }); B.shell(u => 0.27 + 0.05 * Math.sin((u + 0.5) * chxTau), u => 0.32 + 0.05 * Math.sin((u + 0.5) * chxTau), 0.027, { c: '#c92f22', nv: 5, pw: 4 });
        for (const [a, b, c] of [[-0.12, 0.86, 0.1], [0.05, 0.9, 0.12], [0.12, 0.85, 0.06], [-0.03, 0.88, 0.16]]) { const p = B.hp((Math.atan2(c, a) / chxTau + 1) % 1, 0.17, 0.021); B.ball(p, [0.014, 0.012, 0.014], { b: 'head', c: Y, ol: 0, keep: 0 }); }
        B.ball([0, 0.79, -0.215], [0.03, 0.028, 0.024], { b: 'head', c: '#c92f22' }); B.both(s => B.tube([[s * 0.01, 0.79, -0.22, 0.012], [s * 0.06, 0.76, -0.25, 0.026], [s * 0.095, 0.69, -0.25, 0.016]], { b: 'head', c: R, el: 0.4, up: [1, 0, 0], nv: 6 }));
        // 背后：大炒锅 + 锅铲
        B.lathe([[0, 0.085], [0.09, 0.078], [0.165, 0.045], [0.208, 0], [0.214, -0.012], [0.2, -0.014], [0, -0.01]], { b: 'chest', c: ST, gl: 0.8, at: [0, 0.36, -0.215], rot: [-Math.PI / 2 - 0.08, 0, 0], nv: 14, sm: 1 }); B.ring([0, 0.36, -0.213], 0.212, 0.011, { b: 'chest', c: '#4a4f60', rot: [-Math.PI / 2 - 0.08, 0, 0], gl: 0.6 }); B.ring([0, 0.366, -0.292], 0.09, 0.005, { b: 'chest', c: '#5f6778', rot: [-Math.PI / 2 - 0.08, 0, 0], ol: 0 }); B.both(s => B.ring([s * 0.225, 0.37, -0.215], 0.034, 0.011, { b: 'chest', c: '#2f2938', df: p => [p[0], p[2] * 1.2, p[1]], nu: 14 }));
        B.tube([[0.05, 0.4, -0.31, 0.013], [0.13, 0.62, -0.3, 0.012], [0.18, 0.76, -0.27, 0.012]], { b: 'chest', cs: [[0, '#b9c2cc'], [0.35, '#b57a3c']], gl: 0.4, nv: 5 }); B.ball([0.225, 0.885, -0.24], [0.062, 0.075, 0.012], { b: 'chest', c: '#d5dde6', gl: 1, p: 4, q: 3, rot: [-0.2, 0, -0.35] }); B.tube([[0.18, 0.76, -0.27, 0.012], [0.205, 0.83, -0.255, 0.012]], { b: 'chest', c: '#b9c2cc', nv: 1 });
      } },

    { k: '🐰', id: 'bunny', n: '小雪', tag: '补习班学霸', line: '我没读书啦。（考一百分）', c: ['#fff3ee', '#2f6fc4', '#ff5d73'],
      s: { sz: 0.92, ko: 'sit', leg: 0.16, hipX: 0.058, shX: 0.112, shY: 0.445, au: 0.09, af: 0.082, armOut: 0.18, bk: 0.24, scarf: [0.505, 0.095, 0], head: { c: [0, 0.2, 0.012], r: [0.238, 0.204, 0.205], p: 2.2, q: 2.1, tp: -0.03, bumps: [[0.85, -0.5, 0.5, 0.026, 0.42], [-0.85, -0.5, 0.5, 0.026, 0.42]] }, nkY: 0.505,
        body: [[0.16, 0.085, 0.08], [0.2, 0.115, 0.105], [0.27, 0.115, 0.105], [0.36, 0.11, 0.1], [0.44, 0.1, 0.086], [0.495, 0.075, 0.07], [0.525, 0.06, 0.058]], ear: [0.075, 0.885, -0.02] },
      face: { ex: 0.36, ey: 0.08, ew: 0.105, eh: 0.155, iris: '#b4506a', my: 0.5, mw: 0.11, mt: 0.045, wm: 1, brow: '#caa69c', bw: 0.045, by: 0.2, ck: '#ff8fa3', cx: 0.62, cy: 0.38, cr: 0.12, lash: 1, post(c, m) { if (m !== 'happy' && m !== 'wow' && m !== 'ko' && m !== 'scared') { c.fillStyle = '#fff'; c.strokeStyle = CHX_INK; c.lineWidth = 0.025; c.beginPath(); c.roundRect(-0.05, 0.54, 0.1, 0.09, 0.025); c.fill(); c.stroke(); } c.strokeStyle = '#3a4a86'; c.lineWidth = 0.05; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.36, 0.08, 0.235, 0.235, 0, 0, chxTau); c.stroke(); c.beginPath(); c.moveTo(s * 0.59, 0.03); c.lineTo(s * 0.86, -0.04); c.stroke(); } c.beginPath(); c.moveTo(-0.13, 0.05); c.quadraticCurveTo(0, -0.02, 0.13, 0.05); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.04; for (const x of [-0.5, 0.22]) { c.beginPath(); c.moveTo(x, 0.05); c.lineTo(x + 0.07, -0.05); c.stroke(); } } },
      paint(x, k, fr) {
        const [W, B1, R] = this.c; x.fillStyle = k === 'h' ? W : '#ffffff'; x.fillRect(-2, -2, 4, 4);
        if (k === 'h') { if (fr) { x.fillStyle = '#ff9aa9'; x.beginPath(); x.ellipse(0, 0.36, 0.055, 0.038, 0, 0, chxTau); x.fill(); } }
        else { x.fillStyle = B1; x.beginPath(); x.moveTo(-2, 0); x.lineTo(-0.42, -0.05); x.lineTo(-0.3, -1); x.lineTo(-0.16, -1); x.lineTo(-0.22, -0.28); x.lineTo(0.22, -0.28); x.lineTo(0.16, -1); x.lineTo(0.3, -1); x.lineTo(0.42, -0.05); x.lineTo(2, 0); x.lineTo(2, 2); x.lineTo(-2, 2); x.fill(); if (fr) { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0.13, -0.18, 0.2, 0.1, 0.02); x.fill(); } }
      },
      mk(B) {
        const [W, B1, R] = this.c, PK = '#ffb3bf', Y = '#ffcf3f';
        B.head(); B.torso();
        chxLimbs(B, { skin: W, r: 0.031, hr: 0.045, sl: ['#ffffff', 0.36, 0.047, '#dfe8f5'], lr: 0.036, sock: [['#ffffff', 0.6]], shoe: { c: '#3a3350', sole: '#fff8ea', s: 0.98 } });
        // 裙子（百褶）
        const cw = (x, y) => { const l = chxSS(-0.05, 0.05, x), k = chxSS(0.24, 0.16, y) * 0.5; return [['hips', 1 - k], ['thL', k * l], ['thR', k * (1 - l)]]; };
        B.lathe([[0.108, 0.3], [0.124, 0.27], [0.152, 0.215], [0.178, 0.165], [0.17, 0.158], [0.13, 0.17], [0.1, 0.21]], { c: B1, sm: 1, nv: 14, wavn: 26, wf: cw, wav: (a, v) => Math.sin(a * 13) * 0.05 * chxSS(0.15, 0.6, v) }); B.ring([0, 0.288, 0], 0.115, 0.013, { b: 'hips', c: '#224f94', ez: 0.93 });
        B.both(s => B.puff([[0.004, 0], [0.05, 0.026], [0.075, -0.008], [0.036, -0.046]].map(p => [p[0] * s, p[1]]), 0.01, { b: 'chest', c: '#fff', at: [0, 0.492, 0.076], rot: [-0.5, s * 0.35, 0] })); B.both(s => B.puff([[0, 0], [0.045, 0.026], [0.05, -0.026]].map(p => [p[0] * s, p[1]]), 0.013, { b: 'chest', c: R, at: [0, 0.462, 0.1], rot: [-0.2, 0, 0], ol: 0.5 })); B.ball([0, 0.462, 0.106], [0.014, 0.014, 0.012], { b: 'chest', c: '#d93f58', ol: 0 });
        // 耳朵：一只站着、一只折下来
        const ear = (pts, L, s) => { B.tube(pts, { b: 'e' + L, c: W, el: 0.42, up: [1, 0, 0], nv: 14, keepV: 1, gl: 0.1 }); B.tube(pts.slice(0, -1).map((p, i) => [p[0], p[1], p[2] + 0.019, p[3] * 0.55]), { b: 'e' + L, c: PK, el: 0.3, up: [1, 0, 0], nv: 10, ol: 0 }); };
        ear([[0.075, 0.87, -0.02, 0.034], [0.095, 0.98, -0.03, 0.052], [0.115, 1.09, -0.045, 0.052], [0.125, 1.19, -0.06, 0.022]], 'L', 1); ear([[-0.075, 0.87, -0.02, 0.034], [-0.1, 0.98, -0.02, 0.052], [-0.145, 1.055, 0.005, 0.05], [-0.215, 1.03, 0.045, 0.048], [-0.25, 0.945, 0.07, 0.022]], 'R', -1);
        B.both(s => B.puff([[0, 0.004], [0.06, 0.045], [0.078, 0], [0.06, -0.04]].map(p => [p[0] * s, p[1]]), 0.018, { b: 'head', c: R, at: [0.0, 0.925, 0.075], rot: [-0.45, 0, 0] })); B.ball([0, 0.926, 0.083], [0.019, 0.019, 0.016], { b: 'head', c: '#d93f58' });
        // 超大书包
        const bo = { b: 'chest', rot: [0.05, 0, 0] }; B.ball([0, 0.355, -0.215], [0.165, 0.19, 0.115], { ...bo, c: R, p: 4.5, q: 5, gl: 0.3 }); B.ball([0, 0.285, -0.325], [0.115, 0.08, 0.034], { ...bo, c: '#e2465f', p: 4, q: 4 }); B.ball([0, 0.335, -0.345], [0.12, 0.016, 0.022], { ...bo, c: Y, p: 4, q: 4, ol: 0.3 }); B.ball([0, 0.5, -0.21], [0.17, 0.05, 0.12], { ...bo, c: '#e2465f', p: 4, q: 5 });
        B.ball([-0.05, 0.555, -0.2], [0.045, 0.075, 0.02], { b: 'chest', c: '#5bc6a4', p: 6, q: 5, rot: [0, 0, 0.12] }); B.ball([0.045, 0.565, -0.21], [0.04, 0.085, 0.022], { b: 'chest', c: Y, p: 6, q: 5, rot: [0, 0, -0.08] }); B.tube([[0.1, 0.5, -0.2, 0.011], [0.115, 0.68, -0.2, 0.011]], { b: 'chest', cs: [[0, '#fff'], [0.15, '#ffa02e']], nv: 1 });
        B.both(s => B.tube([[s * 0.075, 0.485, -0.09, 0.016], [s * 0.085, 0.492, 0.0, 0.017], [s * 0.088, 0.42, 0.085, 0.017], [s * 0.1, 0.32, 0.075, 0.016], [s * 0.11, 0.25, -0.08, 0.014]], { b: 'chest', c: '#c93650', el: 0.45, up: [1, 0, 0], nv: 12 }));
        B.ball([0, 0.235, -0.125], [0.04, 0.038, 0.036], { b: 't1', c: '#ffffff' });
      } },

    { k: '🐯', id: 'tiger', n: '虎妞', tag: '守门员', line: '来！我接得住！……大概。', c: ['#ff9d2e', '#22c08a', '#fff04d'],
      s: { sz: 1, ko: 'sit', leg: 0.36, hipX: 0.075, shX: 0.145, armOut: 0.2, bk: 0.2, head: { c: [0, 0.2, 0.012], r: [0.225, 0.192, 0.2], p: 2.25, q: 2.15, bumps: [[0.95, -0.42, 0.35, 0.03, 0.42], [-0.95, -0.42, 0.35, 0.03, 0.42], [0, -0.35, 1, 0.042, 0.34]] },
        body: [[0.165, 0.1, 0.088], [0.2, 0.138, 0.118], [0.26, 0.128, 0.112], [0.32, 0.128, 0.11], [0.4, 0.145, 0.118], [0.46, 0.138, 0.105], [0.515, 0.09, 0.078], [0.545, 0.07, 0.065]], ear: [0.15, 0.88, -0.01], tail: [[0, 0.22, -0.1], [0.1, 0.16, -0.22], [0.2, 0.25, -0.28]], cape: [[0, 0.86, -0.2], [0, 0.72, -0.3]] },
      face: { ex: 0.37, ey: 0.03, ew: 0.11, eh: 0.175, iris: '#1f8f5f', my: 0.54, mw: 0.15, mt: 0.05, wm: 1, brow: '#3a2430', bw: 0.075, by: 0.07, ck: '#ff7a4a', cx: 0.58, cy: 0.32, cr: 0.1, lash: 1 },
      paint(x, k, fr) {
        const [O, G, Y] = this.c, D = '#3a2430';
        if (k === 'h') { x.fillStyle = O; x.fillRect(-2, -2, 4, 4); if (fr) { x.fillStyle = '#fff6e4'; x.beginPath(); x.ellipse(0, 0.62, 0.42, 0.3, 0, 0, chxTau); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 0.4, -0.05, 0.19, 0.27, 0, 0, chxTau); x.fill(); } }
          x.fillStyle = D; for (const s of [-1, 1]) for (const [y, l, h] of fr ? [[0.06, 0.66, 0.055], [0.34, 0.68, 0.055]] : [[-0.24, 0.3, 0.055], [0.06, 0.32, 0.055], [0.34, 0.42, 0.055]]) { x.beginPath(); x.moveTo(s * 1.2, y - h); x.quadraticCurveTo(s * (l + 0.2), y - h * 1.2, s * l, y + 0.03); x.quadraticCurveTo(s * (l + 0.2), y + h * 1.4, s * 1.2, y + h * 1.6); x.fill(); } }
        else { x.fillStyle = G; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#26304f'; x.fillRect(-2, 0.4, 4, 2); x.fillStyle = Y; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 0.72, -1); x.lineTo(s * 0.46, -0.2); x.lineTo(s * 0.62, 0.4); x.lineTo(s * 1.4, 0.4); x.lineTo(s * 1.4, -1); x.fill(); } x.fillStyle = '#fff'; x.save(); x.translate(0, fr ? -0.12 : -0.14); x.scale(0.01, 0.01); x.font = '900 ' + (fr ? 40 : 58) + 'px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1', 0, 0); x.restore(); }
      },
      mk(B) {
        const [O, G, Y] = this.c, D = '#3a2430';
        B.head(); B.torso(); B.wrap(0.208, 0.246, 0.013, { c: G, pw: 4 });
        chxLimbs(B, { skin: O, sl: [G, 0.8, 0.048, Y], hand: Y, hr: 0.076, lr: 0.044, pt: ['#26304f', 0.42, 0.064, '#fff'], sock: [[Y, 0.56], [G, 0.66], [Y, 0.76]], shoe: { c: '#ff4d6a', sole: '#fff', t: '#fff' } });
        B.both((s, L) => { const H = B.bind[s > 0 ? 5 : 8]; B.ring([H[0], H[1] + 0.006, 0], 0.044, 0.018, { b: 'ha' + L, c: '#fff' }); B.ball([H[0] + s * 0.05, H[1] - 0.05, 0.01], [0.022, 0.05, 0.05], { b: 'ha' + L, c: '#ff4d6a', ol: 0.3 }); B.ball([s * 0.155, 0.892, -0.012], [0.062, 0.06, 0.034], { b: 'e' + L, c: O, rot: [0, 0, -s * 0.35] }); B.ball([s * 0.155, 0.89, 0.014], [0.036, 0.036, 0.016], { b: 'e' + L, c: D, rot: [0, 0, -s * 0.35], ol: 0 }); });
        { const p = B.hp(0.25, 0.585); B.puff([[-0.034, 0.014], [0.034, 0.014], [0, -0.024]], 0.018, { b: 'head', c: '#d9506a', at: [0, p[1], p[2] + 0.004], gl: 1, ol: 0.3 }); }
        // 头发：浏海 + 高马尾
        B.shell(0, u => 0.3 + 0.1 * Math.sin((u + 0.5) * chxTau) + 0.03 * Math.sin(u * 9 * chxTau), 0.024, { c: D, nv: 12, nu: 44 }); B.shell(0.2, 0.255, 0.031, { c: Y, pw: 4, nv: 5 });
        B.ring([0, 0.885, -0.185], 0.036, 0.02, { b: 'head', c: '#ff4d6a', rot: [-0.9, 0, 0] }); B.tube([[0, 0.87, -0.17, 0.045], [0, 0.925, -0.25, 0.072], [0, 0.85, -0.345, 0.078], [0.01, 0.71, -0.36, 0.056], [0.02, 0.61, -0.33, 0.012]], { c: D, nv: 14, wf: (x, y, z) => { const t = chxSS(-0.24, -0.32, z), u = chxSS(0.82, 0.68, y); return t <= 0 ? [['head', 1]] : u > 0 ? [['eL', 1 - u], ['eR', u]] : [['head', 1 - t], ['eL', t]]; } });
        B.tube([[0, 0.22, -0.09, 0.022], [0.06, 0.15, -0.2, 0.026], [0.16, 0.18, -0.27, 0.028], [0.2, 0.3, -0.27, 0.027], [0.17, 0.38, -0.25, 0.018]], { cs: [[0, O], [0.35, D], [0.45, O], [0.6, D], [0.7, O], [0.85, D]], nv: 16, wf: (x, y) => { const t = chxSS(0.06, 0.16, x), u = chxSS(0.2, 0.32, y); return u > 0 ? [['t2', 1 - u], ['t3', u]] : [['t1', 1 - t], ['t2', t]]; } });
        // 斜背的足球袋
        B.ball([-0.075, 0.33, -0.2], [0.1, 0.1, 0.1], { b: 'chest', c: '#fdfdfd', gl: 0.4 }); for (const [a, b, c] of [[0, 0, -1], [0.8, 0.45, -0.4], [-0.85, 0.4, -0.35], [0.45, -0.8, -0.4], [-0.5, -0.75, -0.45], [0, 0.92, -0.4]]) B.ball([-0.075 + a * 0.094, 0.33 + b * 0.094, -0.2 + c * 0.094], [0.032, 0.032, 0.032], { b: 'chest', c: CHX_INK, ol: 0, nu: 8, nv: 6 });
        B.both(s => B.tube([[s * 0.05 - 0.05, 0.42, -0.19, 0.01], [s * 0.075, 0.495, -0.095, 0.012], [s * 0.088, 0.5, 0.0, 0.012], [s * 0.1, 0.43, 0.09, 0.012], [s * 0.125, 0.33, 0.06, 0.012], [s * 0.1, 0.27, -0.1, 0.011]], { b: 'chest', c: '#26304f', el: 0.6, nv: 12 }));
      } },

    { k: '🦁', id: 'lion', n: '狮仔', tag: '舞狮学徒', line: '咚咚锵！采完青，先吃饭。', c: ['#ffcf57', '#e23b34', '#ff8a1f'],
      bg: '#ffab2b', s: { sz: 0.93, ko: 'sit', hipX: 0.075, shX: 0.135, bk: 0.24, head: { c: [0, 0.2, 0.012], r: [0.215, 0.188, 0.195], p: 2.25, q: 2.15, bumps: [[0.95, -0.42, 0.35, 0.026, 0.42], [-0.95, -0.42, 0.35, 0.026, 0.42], [0, -0.35, 1, 0.045, 0.34]] },
        body: [[0.16, 0.1, 0.09], [0.2, 0.145, 0.13], [0.27, 0.15, 0.135], [0.36, 0.142, 0.122], [0.45, 0.128, 0.104], [0.51, 0.09, 0.08], [0.545, 0.07, 0.065]], ear: [0.17, 0.93, -0.03], tail: [[0, 0.22, -0.1], [-0.12, 0.17, -0.2], [-0.25, 0.3, -0.24]] },
      face: { ex: 0.36, ey: 0.03, ew: 0.115, eh: 0.17, iris: '#a8501c', my: 0.52, mw: 0.16, mt: 0.05, wm: 1, brow: '#8a3b14', bw: 0.08, by: 0.08, ck: '#ff7a4a', cx: 0.56, cy: 0.32, cr: 0.1 },
      paint(x, k, fr) {
        const [Y, R, O] = this.c;
        if (k === 'h') { x.fillStyle = Y; x.fillRect(-2, -2, 4, 4); if (fr) { x.fillStyle = '#fff6df'; x.beginPath(); x.ellipse(0, 0.6, 0.38, 0.28, 0, 0, chxTau); x.fill(); } }
        else { x.fillStyle = R; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#fff3d0'; if (fr) { x.beginPath(); x.moveTo(-0.16, -1); x.lineTo(0.16, -1); x.lineTo(0.2, 0.3); x.lineTo(-0.2, 0.3); x.fill(); x.strokeStyle = '#ffd34d'; x.lineWidth = 0.05; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 0.17, -1); x.lineTo(s * 0.21, 0.4); x.stroke(); } x.lineWidth = 0.035; x.strokeStyle = R; for (const y of [-0.45, -0.22, 0.01]) { x.beginPath(); x.moveTo(-0.1, y); x.lineTo(0.1, y); x.stroke(); } }
          x.fillStyle = '#26212f'; x.fillRect(-2, 0.24, 4, 0.16); x.fillStyle = R; x.fillRect(-2, 0.4, 4, 2); }
      },
      mk(B) {
        const [Y, R, O] = this.c, W = '#fff6e4', GD = '#ffd34d';
        B.head(); B.torso();
        chxLimbs(B, { skin: Y, r: 0.036, sl: [W, 0.34, 0.05, GD], lr: 0.044, pt: [R, 0.74, 0.064], shoe: { c: R, sole: '#fff6e4', t: GD } });
        // 舞狮裤脚的一圈圈毛
        B.both((s, L) => { const T = B.bind[s > 0 ? 9 : 12], w = B.wLeg(s); B.ring([T[0], 0.098, 0], 0.058, 0.026, { b: 'sh' + L, c: W, wavn: 10 }); B.ring([T[0], 0.145, 0], 0.064, 0.02, { wf: w, c: GD }); B.ring([T[0], 0.182, 0], 0.066, 0.022, { wf: w, c: W }); });
        // 鬃毛：一圈毛球，前面留脸
        const n = B.lo ? 9 : 13; for (let i = 0; i < n; i++) { const a = -0.62 + (i / (n - 1)) * (Math.PI + 1.24), r = 0.077 + 0.012 * Math.sin(i * 2.4); B.ball([Math.cos(a) * 0.238, 0.727 + Math.sin(a) * 0.212, -0.045], [r, r, 0.078], { b: 'head', c: i % 2 ? '#f0641c' : O, nu: B.lo ? 6 : 12, nv: B.lo ? 4 : 8 }); } { const m = B.lo ? 5 : 8; for (let i = 0; i < m; i++) { const a = -0.5 + i / m * chxTau; B.ball([Math.cos(a) * 0.15, 0.725 + Math.sin(a) * 0.14, -0.145], [0.088, 0.086, 0.07], { b: 'head', c: i % 2 ? O : '#ff9d2e', ...(B.lo ? { nu: 6, nv: 4, ol: 0 } : { nu: 11, nv: 7 }) }); } } B.ball([0, 0.725, -0.165], [0.1, 0.095, 0.07], { b: 'head', c: '#f0641c' });
        B.both((s, L) => { B.ball([s * 0.17, 0.945, -0.005], [0.054, 0.052, 0.03], { b: 'e' + L, c: Y, rot: [0, 0, -s * 0.4] }); B.ball([s * 0.17, 0.943, 0.018], [0.03, 0.03, 0.014], { b: 'e' + L, c: '#b5502a', ol: 0, rot: [0, 0, -s * 0.4] }); });
        { const p = B.hp(0.25, 0.585); B.ball([0, p[1], p[2]], [0.034, 0.024, 0.02], { b: 'head', c: '#6b2a1c', gl: 1, ol: 0.3 }); }
        // 额头：小镜子 + 绒球
        B.shell(0.215, 0.29, 0.016, { c: R, pw: 4, nv: 6 }); { const p = B.hp(0.25, 0.25, 0.02); B.lathe([[0, 0.012], [0.024, 0.01], [0.034, 0], [0, -0.004]], { b: 'head', c: '#dff3ff', gl: 1, at: p, rot: [1.05, 0, 0] }); B.ring(p, 0.034, 0.009, { b: 'head', c: GD, rot: [1.05, 0, 0], ol: 0.3 }); } B.tube([[0, 0.905, 0.06, 0.009], [0, 0.975, 0.075, 0.008]], { b: 'head', c: GD, nv: 1 }); B.ball([0, 1.005, 0.08], [0.04, 0.04, 0.04], { b: 'head', c: R });
        B.tube([[0, 0.22, -0.09, 0.02], [-0.08, 0.16, -0.18, 0.02], [-0.19, 0.2, -0.24, 0.02], [-0.245, 0.31, -0.24, 0.02]], { c: Y, nv: 12, wf: (x, y) => { const t = chxSS(0.06, 0.16, -x), u = chxSS(0.2, 0.3, y); return u > 0 ? [['t2', 1 - u], ['t3', u]] : [['t1', 1 - t], ['t2', t]]; } }); B.ball([-0.25, 0.355, -0.238], [0.05, 0.062, 0.05], { b: 't3', c: O });
        // 腰带 + 背后的鼓 + 鼓棒
        B.wrap(0.245, 0.29, 0.016, { c: GD, pw: 4 }); B.lathe([[0, 0.07], [0.1, 0.07], [0.106, 0.066], [0.106, 0.05, R, 1], [0.128, 0], [0.106, -0.05], [0.106, -0.066, '#fff3d0', 1], [0.1, -0.07, '#fff3d0'], [0, -0.07, '#fff3d0']].map(p => [p[0] * 1.15, p[1] * 1.1, p[2] || (p[1] > 0.049 ? '#fff3d0' : R), p[3]]), { b: 'chest', c: R, at: [0, 0.38, -0.21], rot: [-Math.PI / 2 + 0.05, 0, 0] });
        for (const y of [0.05, -0.05]) B.ring([0, 0.38, -0.21 - y], 0.124, 0.009, { b: 'chest', c: GD, df: p => [p[0], p[2], p[1]], ol: 0.3 }); B.both(s => B.tube([[s * 0.17, 0.28, -0.26, 0.012], [s * -0.13, 0.6, -0.27 - (s > 0 ? 0.03 : 0), 0.011]], { b: 'chest', c: '#d99a54', nv: 1 })); B.both(s => B.ball([s * -0.14, 0.61, -0.272 - (s > 0 ? 0.03 : 0)], [0.022, 0.022, 0.022], { b: 'chest', c: R }));
      } },

    { k: '🐙', id: 'octo', n: '八哥', tag: '拉茶高手', line: '拉高一点，泡才够厚！', c: ['#b06be8', '#ffffff', '#e08b3c'],
      bg: '#4fbfa4', s: { sz: 1.02, ko: 'sit', leg: 0.2, hipX: 0.075, shX: 0.125, shY: 0.45, armOut: 0.25, bk: 0.12, head: { c: [0, 0.215, 0.0], r: [0.232, 0.225, 0.215], p: 2.1, q: 2.05, tp: -0.12, bumps: [[0.8, -0.6, 0.5, 0.02, 0.4], [-0.8, -0.6, 0.5, 0.02, 0.4]] },
        body: [[0.15, 0.1, 0.09], [0.19, 0.145, 0.135], [0.26, 0.15, 0.14], [0.35, 0.138, 0.125], [0.44, 0.12, 0.105], [0.505, 0.09, 0.08], [0.54, 0.07, 0.065]], ear: [0.2, 0.5, -0.12], tail: [[0, 0.22, -0.1], [0, 0.1, -0.2], [0, 0.06, -0.3]], cape: [[0.16, 0.2, -0.04], [0.26, 0.08, -0.06]] },
      face: { ex: 0.35, ey: 0.16, ew: 0.13, eh: 0.175, iris: '#5b2a9a', sc: '#fffdf2', my: 0.56, mw: 0.12, mt: 0.05, brow: '#7a3fb8', bw: 0.075, by: 0.1, ck: '#ff8fc0', cx: 0.66, cy: 0.46, cr: 0.11 },
      paint(x, k, fr) {
        const [V, W, T] = this.c;
        if (k === 'h') { x.fillStyle = V; x.fillRect(-2, -2, 4, 4); x.fillStyle = 'rgba(125,65,190,.45)'; for (const [a, b, r] of fr ? [[-0.6, -0.4, 0.07], [0.62, -0.3, 0.06], [0.45, -0.5, 0.04]] : [[-0.4, -0.2, 0.13], [0.3, -0.35, 0.09], [0.45, 0.1, 0.12], [-0.15, 0.25, 0.08]]) { x.beginPath(); x.arc(a, b, r, 0, chxTau); x.fill(); } }
        else { x.fillStyle = V; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#7fd0c4'; x.fillRect(-2, -0.62, 4, 2); if (!fr) { x.strokeStyle = W; x.lineWidth = 0.08; x.beginPath(); x.moveTo(-1, 0.12); x.lineTo(1, 0.12); x.stroke(); } }
      },
      mk(B) {
        const [V, W, T] = this.c, DV = '#8d49c9', PK = '#ffc2dc';
        B.head(); B.torso(); chxLimbs(B, { skin: V, r: 0.034, hr: 0.047, sl: ['#7fd0c4', 0.4, 0.05, W], noLeg: 1 });
        B.wrap(u => 0.2, u => 0.43 - 6 * Math.pow(Math.abs(u - 0.25), 2), 0.013, { c: W, u0: 0.05, u1: 0.45, pw: 8, nv: 12 }); B.ball([0, 0.35, 0.147], [0.034, 0.028, 0.008], { b: 'chest', c: T, ol: 0, p: 4, q: 4 }); B.ring([0.042, 0.35, 0.147], 0.014, 0.005, { b: 'chest', c: T, df: p => [p[0], p[2], p[1]], ol: 0 });
        // 触手：两只当脚，其余跟着晃
        const tn = (pts, wf, c) => { B.tube(pts, { c: c || V, nv: 14, keepV: 1, wf, el: 0.9 }); };
        B.both((s, L) => { const w = (x, y) => { const h = chxSS(0.15, 0.22, y), f = chxSS(0.1, 0.055, y); return h > 0 ? [['hips', h], ['th' + L, 1 - h]] : [['sh' + L, 1 - f], ['ft' + L, f]]; }; tn([[s * 0.055, 0.225, 0.03, 0.068], [s * 0.08, 0.13, 0.045, 0.057], [s * 0.095, 0.042, 0.075, 0.044], [s * 0.11, 0.03, 0.145, 0.033], [s * 0.135, 0.06, 0.185, 0.022], [s * 0.125, 0.092, 0.17, 0.012]], w);
          for (const [x, y, z, r] of [[0.085, 0.012, 0.06, 0.02], [0.105, 0.006, 0.12, 0.016]]) B.ball([s * x, y + 0.004, z], [r, 0.008, r], { b: 'ft' + L, c: PK, ol: 0 });
          tn([[s * 0.09, 0.215, -0.015, 0.058], [s * 0.17, 0.13, -0.02, 0.046], [s * 0.225, 0.045, -0.02, 0.034], [s * 0.29, 0.032, -0.005, 0.024], [s * 0.315, 0.07, 0.005, 0.012]], (x, y) => { const t = chxSS(0.1, 0.24, Math.abs(x)) * 0.45; return [['hips', 1 - t], ['th' + L, t]]; }); });
        tn([[0, 0.22, -0.06, 0.066], [0, 0.12, -0.13, 0.05], [0.01, 0.045, -0.2, 0.036], [0.03, 0.035, -0.28, 0.024], [0.06, 0.07, -0.31, 0.012]], (x, y, z) => { const t = chxSS(-0.08, -0.16, z), u = chxSS(-0.18, -0.28, z); return t <= 0 ? [['hips', 1]] : u > 0 ? [['t2', 1 - u], ['t3', u]] : [['t1', 1 - t], ['t2', t]]; });
        // 背后两只触手举着拉茶杯，中间一道茶
        B.both((s, L) => { const hi = s > 0, y = hi ? 1.0 : 0.62; tn([[s * 0.04, 0.4, -0.12, 0.034], [s * 0.17, 0.42, -0.2, 0.032], [s * 0.29, hi ? 0.6 : 0.46, -0.17, 0.028], [s * 0.315, y - 0.06, -0.12, 0.022], [s * 0.29, y, -0.08, 0.014]], (x, yy, z) => { const t = chxSS(0.14, 0.26, Math.abs(x)); return [['chest', 1 - t], ['e' + L, t]]; }, DV);
          const q = chxQe(0, 0, hi ? 0.95 : -0.15), P0 = [s * 0.3, y + 0.03, -0.05]; B.lathe([[0, -0.05], [0.04, -0.05], [0.044, -0.045], [0.052, 0.048], [0.056, 0.054], [0.046, 0.05, T, 1], [0, 0.05, T]], { b: 'e' + L, c: '#d7e0ea', gl: 1, at: P0, df: p => chxQv(q, p) }); B.ring([P0[0], P0[1], P0[2]], 0.03, 0.009, { b: 'e' + L, c: '#aebccb', df: p => chxQv(q, [p[0] + 0.06, p[2], p[1]]), ol: 0.4 }); });
        // 白色小帽
        B.lathe([[0.15, 0], [0.156, 0.012], [0.158, 0.05], [0.15, 0.075], [0.1, 0.088], [0, 0.09]], { b: 'head', c: W, sm: 1, nv: 10, at: [0, 0.93, -0.01], rot: [-0.06, 0, 0.12], ez: 0.92 }); B.ring([0.0, 0.945, -0.01], 0.156, 0.014, { b: 'head', c: '#7fd0c4', rot: [-0.06, 0, 0.12], ez: 0.92 });
      } },

    { k: '🐱', id: 'cat', n: '花姐', tag: '杂货店老板娘', line: '不买不要乱摸哦。', c: ['#fff6ea', '#3f9e74', '#ff7f9f'],
      s: { sz: 1, ko: 'sit', leg: 0.18, hipX: 0.07, shX: 0.145, armOut: 0.25, bk: 0.12, head: { c: [0, 0.198, 0.012], r: [0.235, 0.19, 0.2], p: 2.2, q: 2.15, tp: -0.05, bumps: [[0.95, -0.42, 0.35, 0.03, 0.42], [-0.95, -0.42, 0.35, 0.03, 0.42], [0, -0.35, 1, 0.034, 0.32]] },
        body: [[0.15, 0.11, 0.1], [0.195, 0.165, 0.15], [0.27, 0.172, 0.158, 0.008], [0.35, 0.158, 0.145, 0.012], [0.42, 0.146, 0.13, 0.01], [0.48, 0.12, 0.1], [0.52, 0.085, 0.078], [0.55, 0.07, 0.068]], ear: [0.15, 0.89, -0.01], tail: [[0, 0.24, -0.13], [-0.12, 0.22, -0.24], [-0.2, 0.38, -0.27]], cape: [[0, 0.45, 0.13], [0, 0.36, 0.17]] },
      face: { ex: 0.36, ey: 0.06, ew: 0.095, eh: 0.15, iris: '#4f9a3a', my: 0.52, mw: 0.13, mt: 0.045, wm: 1, brow: '#7a4a52', bw: 0.05, by: 0.14, ck: '#ff8fa3', cx: 0.6, cy: 0.38, cr: 0.11, lash: 1, post(c) { c.strokeStyle = '#d8383f'; c.lineWidth = 0.05; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.12, 0.2); c.quadraticCurveTo(s * 0.16, 0.38, s * 0.36, 0.38); c.quadraticCurveTo(s * 0.58, 0.37, s * 0.62, 0.18); c.closePath(); c.stroke(); } c.beginPath(); c.moveTo(-0.12, 0.21); c.quadraticCurveTo(0, 0.14, 0.12, 0.21); c.stroke(); c.lineWidth = 0.022; c.strokeStyle = 'rgba(90,60,70,.55)'; for (const s of [-1, 1]) for (const y of [0, 0.09]) { c.beginPath(); c.moveTo(s * 0.62, 0.5 + y); c.lineTo(s * 0.9, 0.46 + y * 1.8); c.stroke(); } } },
      paint(x, k, fr) {
        const [W, G, P1] = this.c;
        if (k === 'h') { x.fillStyle = W; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#ff9d4a'; x.beginPath(); x.ellipse(fr ? 0.6 : -0.55, -0.15, 0.4, 0.5, 0.3, 0, chxTau); x.fill(); x.fillStyle = '#4a3a48'; x.beginPath(); x.ellipse(fr ? -0.75 : 0.7, -0.3, 0.32, 0.42, -0.3, 0, chxTau); x.fill(); }
        else { x.fillStyle = P1; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { const a = -0.9 + (i % 7) * 0.3 + (Math.floor(i / 7) % 2) * 0.15, b = -0.7 + Math.floor(i / 7) * 0.32; for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(a + Math.cos(j * 1.257) * 0.038, b + Math.sin(j * 1.257) * 0.038, 0.026, 0, chxTau); x.fill(); } x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(a, b, 0.022, 0, chxTau); x.fill(); x.fillStyle = '#fff'; }
          x.fillStyle = G; if (fr) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 0.18, -1); x.quadraticCurveTo(s * 0.32, -0.1, s * 0.4, 0.6); x.lineTo(s * 2, 0.6); x.lineTo(s * 2, -1); x.fill(); } else x.fillRect(-2, -2, 4, 2.55); }
      },
      mk(B) {
        const [W, G, P1] = this.c, HR = '#a5587c', DG = '#2f7d5a';
        B.head(); B.torso(); chxLimbs(B, { skin: W, sl: [G, 0.84, 0.05, DG], hr: 0.049, lr: 0.04, shoe: { c: '#ff7f9f', sole: '#7a4a3a', s: 1 } }); B.both((s, L) => B.ball([B.bind[s > 0 ? 9 : 12][0], 0.092, 0.055], [0.022, 0.018, 0.018], { b: 'ft' + L, c: '#ffd34d' }));
        // 花裙 + 毛衣外套下摆
        const cw = (x, y) => { const l = chxSS(-0.05, 0.05, x), k = chxSS(0.24, 0.13, y) * 0.5; return [['hips', 1 - k], ['thL', k * l], ['thR', k * (1 - l)]]; };
        B.lathe([[0.16, 0.26], [0.182, 0.2], [0.2, 0.14], [0.206, 0.112], [0.196, 0.106], [0.15, 0.13]], { c: P1, sm: 1, nv: 12, wavn: 20, wf: cw, ez: 0.93, wav: (a, v) => Math.sin(a * 7) * 0.035 * chxSS(0.2, 0.7, v) }); B.ring([0, 0.122, 0], 0.2, 0.009, { c: '#fff', wf: cw, ez: 0.93, keep: 1, ol: 0 });
        B.wrap(0.2, 0.245, 0.018, { c: DG, u0: 0.36, u1: 1.14, pw: 4 }); B.both(s => B.tube([[s * 0.05, 0.5, 0.085, 0.013], [s * 0.066, 0.42, 0.14, 0.013], [s * 0.085, 0.3, 0.165, 0.013], [s * 0.1, 0.215, 0.15, 0.013]], { wf: B.wBody, c: DG, nv: 8, ol: 0.3 }));
        // 耳朵 + 电烫卷发 + 发夹
        B.both((s, L) => { const sh = [[-0.066, -0.01], [-0.045, 0.07], [0.005, 0.12], [0.048, 0.07], [0.066, -0.01]].map(p => [p[0] * s, p[1]]), c = s > 0 ? '#ff9d4a' : '#4a3a48'; B.puff(sh, 0.03, { b: 'e' + L, c, at: [s * 0.15, 0.905, 0.01], rot: [-0.05, s * 0.2, -s * 0.35] }); B.puff(sh.map(p => [p[0] * 0.55, p[1] * 0.6 + 0.008]), 0.012, { b: 'e' + L, c: P1, at: [s * 0.153, 0.906, 0.034], rot: [-0.05, s * 0.2, -s * 0.35], ol: 0 }); });
        const cu = [[0, 0.915, 0.09, 0.062], [0.085, 0.915, 0.05, 0.06], [-0.085, 0.915, 0.05, 0.06], [0, 0.955, 0.0, 0.07], [0.08, 0.92, -0.06, 0.066], [-0.08, 0.92, -0.06, 0.066], [0.15, 0.83, -0.1, 0.07], [-0.15, 0.83, -0.1, 0.07], [0, 0.89, -0.13, 0.078], [0.19, 0.74, -0.09, 0.062], [-0.19, 0.74, -0.09, 0.062], [0.09, 0.78, -0.19, 0.076], [-0.09, 0.78, -0.19, 0.076], [0.14, 0.67, -0.13, 0.064], [-0.14, 0.67, -0.13, 0.064], [0, 0.68, -0.18, 0.075]]; for (const [x, y, z, r] of cu) B.ball([x, y, z], [r, r, r], { b: 'head', c: HR, nu: 14, nv: 10 });
        for (const [x, y, z] of [[0.13, 0.885, 0.075]]) { for (let i = 0; i < 5; i++) { const a = i * 1.257; B.ball([x + Math.cos(a) * 0.024, y + Math.sin(a) * 0.024, z + 0.012], [0.017, 0.017, 0.01], { b: 'head', c: '#fff', ol: 0.3, keep: 1, nu: 8, nv: 6 }); } B.ball([x, y, z + 0.022], [0.013, 0.013, 0.01], { b: 'head', c: '#ffd34d', ol: 0, keep: 1 }); }
        { const p = B.hp(0.25, 0.57); B.puff([[-0.024, 0.01], [0.024, 0.01], [0, -0.018]], 0.014, { b: 'head', c: '#ff7f9f', at: [0, p[1], p[2] + 0.003], gl: 1, ol: 0.2 }); }
        B.tube([[0, 0.24, -0.12, 0.026], [-0.07, 0.19, -0.2, 0.028], [-0.17, 0.23, -0.25, 0.029], [-0.2, 0.36, -0.26, 0.028], [-0.15, 0.45, -0.25, 0.02]], { cs: [[0, W], [0.55, '#ff9d4a'], [0.78, '#4a3a48']], nv: 16, wf: (x, y) => { const t = chxSS(0.05, 0.14, -x), u = chxSS(0.24, 0.36, y); return u > 0 ? [['t2', 1 - u], ['t3', u]] : [['t1', 1 - t], ['t2', t]]; } });
        // 挂在胸前的大计算机；背后插着鸡毛掸子
        B.both(s => B.tube([[s * 0.075, 0.51, 0.04, 0.007], [s * 0.05, 0.46, 0.13, 0.007], [s * 0.03, 0.41, 0.165, 0.007]], { b: 'chest', c: '#ffd34d', nv: 6, ol: 0, keep: 1 })); { const o = { b: 'c1', rot: [-0.1, 0, 0] }; B.ball([0, 0.35, 0.178], [0.056, 0.07, 0.016], { ...o, c: '#3b4a66', p: 5, q: 5 }); B.ball([0, 0.388, 0.194], [0.043, 0.018, 0.005], { ...o, c: '#c5f0c0', p: 5, q: 5, ol: 0 }); for (let i = 0; i < 9; i++) B.ball([(i % 3 - 1) * 0.029, 0.356 - Math.floor(i / 3) * 0.02, 0.193 + Math.floor(i / 3) * 0.002], [0.01, 0.0065, 0.005], { ...o, c: i === 8 ? '#ff5d5d' : '#fff', ol: 0, nu: 6, nv: 5 }); }
        B.tube([[0.16, 0.2, -0.16, 0.012], [0.0, 0.5, -0.2, 0.011]], { b: 'chest', c: '#d99a54', nv: 1 }); B.tube([[0.01, 0.48, -0.2, 0.03], [-0.045, 0.59, -0.225, 0.056], [-0.11, 0.7, -0.245, 0.066], [-0.165, 0.81, -0.255, 0.024]], { b: 'chest', cs: [[0, '#ffb13d'], [0.3, '#ff5d5d'], [0.55, '#5bb8e8'], [0.78, '#ffd34d']], nv: 12 });
      } },

    { k: '👸', id: 'boba', n: '珍珍', tag: '珍珠奶茶店员', line: '半糖少冰……我猜对了？', c: ['#c68453', '#ff8fb5', '#6b3f2c'],
      s: { sz: 0.97, ko: 'sit', leg: 0.28, hipX: 0.066, shX: 0.122, armOut: 0.2, bk: 0.22, scarf: [0.52, 0.1, 0], head: { c: [0, 0.202, 0.005], r: [0.215, 0.202, 0.195], p: 2.15, q: 2.1, tp: 0.03, bumps: [[0.8, -0.5, 0.5, 0.022, 0.42], [-0.8, -0.5, 0.5, 0.022, 0.42]] },
        body: [[0.165, 0.095, 0.085], [0.2, 0.13, 0.115], [0.26, 0.122, 0.11], [0.32, 0.114, 0.102], [0.4, 0.12, 0.105], [0.46, 0.112, 0.092], [0.515, 0.08, 0.072], [0.545, 0.062, 0.058]], ear: [0.17, 0.93, -0.06] },
      face: { ex: 0.34, ey: 0.08, ew: 0.11, eh: 0.175, iris: '#6b2f1c', my: 0.56, mw: 0.14, mt: 0.045, brow: '#3a2028', bw: 0.05, by: 0.07, ck: '#ff6f6a', cx: 0.58, cy: 0.36, cr: 0.12, lash: 1 },
      paint(x, k, fr) {
        const [S, P1, BR] = this.c; if (k === 'h') { x.fillStyle = S; x.fillRect(-2, -2, 4, 4); if (fr) { x.fillStyle = 'rgba(150,80,45,.5)'; x.beginPath(); x.ellipse(0, 0.3, 0.05, 0.028, 0, 0, chxTau); x.fill(); } }
        else { x.fillStyle = P1; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#fff'; for (let y = -0.8; y < 0.4; y += 0.2) x.fillRect(-2, y, 4, 0.07); x.fillStyle = '#5b86c9'; x.fillRect(-2, 0.36, 4, 2); if (!fr) { x.strokeStyle = BR; x.lineWidth = 0.09; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 0.35, -0.8); x.lineTo(-s * 0.35, 0.15); x.stroke(); } x.beginPath(); x.moveTo(-1, 0.15); x.lineTo(1, 0.15); x.stroke(); } }
      },
      mk(B) {
        const [S, P1, BR] = this.c, HR = '#33202e', CR = '#e9b98a';
        B.head(); B.torso(); chxLimbs(B, { skin: S, r: 0.031, sl: [P1, 0.4, 0.048, '#fff'], hr: 0.046, lr: 0.038, pt: ['#5b86c9', 0.3, 0.056, '#86aee6'], sock: [['#fff', 0.8]], shoe: { c: '#ff8fb5', sole: '#fff', t: '#fff' } });
        // 围裙：胸前一杯奶茶
        B.wrap(u => 0.185 + 1.5 * Math.pow(Math.abs(u - 0.25), 2), u => 0.44 - 5 * Math.pow(Math.abs(u - 0.25), 2), 0.013, { c: BR, u0: 0.05, u1: 0.45, pw: 8, nv: 12 }); { const o = { b: 'chest', ol: 0 }; B.ball([0, 0.35, 0.117], [0.03, 0.036, 0.007], { ...o, c: CR, p: 4, q: 4 }); B.both(s => B.ball([s * 0.011, 0.352, 0.125], [0.0045, 0.006, 0.003], { ...o, c: HR })); for (const x of [-0.016, 0, 0.016]) B.ball([x, 0.326, 0.124], [0.007, 0.007, 0.003], { ...o, c: HR }); B.tube([[0.008, 0.38, 0.118, 0.005], [0.018, 0.412, 0.114, 0.005]], { ...o, c: P1, nv: 1, keep: 0 }); }
        // 头发：浏海、后脑、两个包子头
        B.shell(0, u => { const f = Math.max(0, Math.sin(u * chxTau)); return 0.62 - 0.27 * Math.pow(f, 0.5) + 0.03 * f * Math.sin(u * 8 * chxTau); }, u => 0.028 + 0.006 * Math.abs(Math.sin(u * 8 * chxTau)), { c: HR, nv: 14, nu: 44, gl: 0.25 });
        B.both((s, L) => { B.ball([s * 0.165, 0.945, -0.055], [0.082, 0.08, 0.078], { b: 'e' + L, c: HR, gl: 0.35 }); B.ring([s * 0.128, 0.9, -0.045], 0.05, 0.017, { b: 'head', c: P1, rot: [0, 0, -s * 0.72] }); B.tube([[s * 0.196, 0.72, 0.075, 0.012], [s * 0.208, 0.65, 0.085, 0.019], [s * 0.198, 0.585, 0.09, 0.006]], { b: 'head', c: HR, nv: 6 }); B.ball([s * 0.212, 0.71, -0.0], [0.022, 0.034, 0.026], { b: 'head', c: S }); });
        // 遮阳帽檐
        B.shell(0.245, 0.31, 0.036, { c: '#fff', pw: 4, nv: 6 }); B.ball([0, 0.842, 0.175], [0.158, 0.014, 0.135], { b: 'head', c: P1, rot: [0.2, 0, 0], q: 2.4, df: p => [p[0], p[1] - p[0] * p[0] * 1.5, p[2]] });
        // 背后：一大杯珍珠奶茶
        const o = { b: 'chest' }, at = [0, 0.36, -0.215]; B.lathe([[0, -0.16], [0.09, -0.16], [0.1, -0.15], [0.112, -0.03], [0.124, 0.1], [0.126, 0.115]], { ...o, c: CR, at, gl: 0.7 }); B.lathe([[0.126, 0.1], [0.137, 0.105], [0.137, 0.128], [0.122, 0.135], [0.112, 0.185], [0.075, 0.222], [0, 0.236]], { ...o, c: '#eaf6ff', at, gl: 1 });
        for (let i = 0; i < (B.lo ? 8 : 17); i++) { const a = Math.PI + 0.25 + (i % 6) * 0.53 + (i > 5 && i < 12 ? 0.26 : 0), y = -0.135 + Math.floor(i / 6) * 0.042; B.ball([at[0] + Math.cos(a) * 0.104, at[1] + y, at[2] + Math.sin(a) * 0.104], [0.02, 0.02, 0.02], { ...o, c: '#3a2028', gl: 1, ol: 0, nu: 8, nv: 6 }); }
        B.tube([[0.02, 0.55, -0.215, 0.021], [0.075, 0.76, -0.27, 0.021]], { ...o, cs: [[0, P1], [0.25, '#fff'], [0.4, P1], [0.6, '#fff'], [0.75, P1]], nv: 5, flat: 1 }); B.ball([0, 0.37, -0.33], [0.045, 0.045, 0.014], { ...o, c: '#fff', ol: 0, rot: [0.05, 0, 0] }); B.both(s => B.ball([s * 0.016, 0.378, -0.345], [0.006, 0.009, 0.004], { ...o, c: BR, ol: 0 }));
        B.both(s => B.tube([[s * 0.07, 0.49, -0.11, 0.014], [s * 0.08, 0.505, 0.0, 0.014], [s * 0.078, 0.44, 0.09, 0.014], [s * 0.095, 0.3, 0.08, 0.013], [s * 0.1, 0.24, -0.08, 0.012]], { ...o, c: '#fff', el: 0.5, up: [1, 0, 0], nv: 12 }));
      } },

    { k: '👻', id: 'ghost', n: '飘飘', tag: '失眠的鬼', line: '哎哟！……是我被你吓到。', c: ['#f3efff', '#6f8cff', '#ffd76a'],
      s: { sz: 1, ko: 'back', koY: 0.02, leg: 0.24, hipX: 0.07, shX: 0.135, shY: 0.44, armOut: 0.35, au: 0.09, af: 0.08, bk: 0.1, head: { c: [0, 0.19, 0.005], r: [0.232, 0.205, 0.205], p: 2.1, q: 2.1, tp: -0.08 }, nkY: 0.52,
        body: [[0.2, 0.1, 0.09], [0.25, 0.14, 0.125], [0.33, 0.15, 0.135], [0.42, 0.15, 0.13], [0.49, 0.14, 0.12], [0.535, 0.12, 0.1], [0.56, 0.1, 0.09]], ear: [0.06, 0.95, -0.06], cape: [[0, 0.3, -0.1], [0, 0.2, -0.16]] },
      pose(p, a, k, t) { if (!/ko|down|sleep|roll|crawl|swim|sit|drive/.test(a)) p.y += 0.035 + Math.sin((CHX_AN[a] && CHX_AN[a].loop ? k : 0.2) * chxTau) * 0.012; },
      face: { ex: 0.34, ey: 0.06, ew: 0.12, eh: 0.19, iris: '#4a4f9e', my: 0.5, mw: 0.1, mt: 0.05, brow: '#a9a3cf', bw: 0.05, by: 0.1, ck: '#ff9ec4', cx: 0.62, cy: 0.34, cr: 0.12, pre(c) { c.strokeStyle = 'rgba(120,105,190,.75)'; c.lineWidth = 0.05; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.2, 0.3); c.quadraticCurveTo(s * 0.34, 0.42, s * 0.5, 0.29); c.stroke(); } } },
      paint(x, k, fr) { const [W, BL, Y] = this.c; x.fillStyle = W; x.fillRect(-2, -2, 4, 4); if (k === 'b') { x.fillStyle = '#a9bcff'; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#c9d6ff'; for (let i = -7; i < 8; i++) x.fillRect(i * 0.17 - 0.03, -2, 0.07, 4); if (fr) { x.fillStyle = Y; for (const y of [-0.42, -0.2, 0.02]) { x.beginPath(); x.arc(0, y, 0.042, 0, chxTau); x.fill(); } x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.045 : 0.1; x.lineTo(0.3 + Math.cos(a) * q, -0.22 + Math.sin(a) * q); } x.fill(); } } },
      mk(B) {
        const [W, BL, Y] = this.c, SH = '#d3cbfa';
        B.head(); B.torso(); B.both(s => B.puff([[0.006, 0], [0.07, 0.035], [0.105, -0.005], [0.055, -0.06]].map(p => [p[0] * s, p[1]]), 0.014, { b: 'chest', c: '#fff', at: [0, 0.515, 0.115], rot: [-0.35, s * 0.4, 0] })); chxLimbs(B, { skin: W, r: 0.036, sl: ['#a9bcff', 0.78, 0.05, '#fff'], hr: 0.05, noShin: 1, shoe: { c: '#ff9ec4', sole: '#fff', s: 1.12 } });
        // 床单下摆：波浪，跟着脚动
        const cw = (x, y) => { const l = chxSS(-0.06, 0.06, x), k = chxSS(0.28, 0.12, y) * 0.55; return [['hips', 1 - k], ['thL', k * l], ['thR', k * (1 - l)]]; };
        B.lathe([[0.146, 0.33], [0.158, 0.285], [0.176, 0.23], [0.2, 0.155], [0.206, 0.125], [0.19, 0.125], [0.15, 0.17]], { cs: 0, c: W, sm: 1, nv: 16, wavn: 24, wf: cw, ez: 0.92, wav: (a, v) => Math.sin(a * 6) * 0.075 * chxSS(0.3, 0.8, v), df: p => [p[0], p[1] + Math.sin(Math.atan2(p[2], p[0]) * 6) * 0.018 * chxSS(0.26, 0.14, p[1]), p[2]] });
        // 毛毛兔拖鞋
        B.both((s, L) => { const x = B.bind[s > 0 ? 9 : 12][0]; for (const e of [-1, 1]) B.ball([x + e * 0.022, 0.108, 0.045], [0.014, 0.042, 0.011], { b: 'ft' + L, c: '#ff9ec4', rot: [-0.3, 0, -e * 0.2] }); for (const e of [-1, 1]) B.ball([x + e * 0.02, 0.066, 0.118], [0.007, 0.009, 0.005], { b: 'ft' + L, c: CHX_INK, ol: 0 }); });
        // 睡帽：长长垂下来 + 毛球
        B.shell(0, u => 0.275 + 0.03 * Math.cos(u * chxTau), 0.02, { c: BL, nv: 12 }); B.tube([[0.0, 0.89, -0.02, 0.145], [0.045, 0.985, -0.055, 0.105], [0.135, 1.03, -0.1, 0.07], [0.235, 0.985, -0.13, 0.045], [0.29, 0.89, -0.135, 0.026]], { c: BL, nv: 16, keepV: 1, wf: (x, y) => { const t = chxSS(0.05, 0.16, x); return t > 0 ? [['head', 1 - t], ['eL', t]] : [['head', 1]]; } }); B.shell(u => 0.24 + 0.03 * Math.cos(u * chxTau), u => 0.32 + 0.03 * Math.cos(u * chxTau), 0.034, { c: '#fff', pw: 4, nv: 6 }); B.ball([0.3, 0.845, -0.135], [0.046, 0.046, 0.046], { b: 'eL', c: '#fff' });
        for (const [u, v] of [[0.2, 0.15], [0.36, 0.17], [0.62, 0.16], [0.85, 0.15], [0.02, 0.17]]) { const p = B.hp(u, v, 0.025); B.ball(p, [0.016, 0.014, 0.016], { b: 'head', c: Y, ol: 0 }); }
        // 背着枕头，旁边挂数羊的本子
        B.ball([0, 0.4, -0.185], [0.17, 0.115, 0.062], { b: 'chest', c: '#cfe0ff', p: 2.6, q: 4, rot: [0.1, 0, 0.1] }); B.both(s => { for (const y of [0.07, -0.07]) B.ball([s * 0.155 - y * 0.1, 0.4 + y * 1.25, -0.185], [0.026, 0.026, 0.018], { b: 'chest', c: '#cfe0ff' }); }); for (const [x, y] of [[-0.08, 0.42], [0.03, 0.375], [0.1, 0.44]]) B.ball([x, y, -0.243], [0.018, 0.018, 0.006], { b: 'chest', c: Y, ol: 0 });
        B.both(s => B.tube([[s * 0.1, 0.5, -0.13, 0.012], [s * 0.115, 0.515, 0.0, 0.012], [s * 0.11, 0.44, 0.118, 0.012], [s * 0.13, 0.35, 0.06, 0.012], [s * 0.12, 0.33, -0.13, 0.011]], { b: 'chest', c: BL, nv: 12, el: 0.6 }));
      } },

    { k: '🥷', id: 'ninja', n: '阿静', tag: '夜班清洁员', line: '我来过。你没看到。', c: ['#3b3f7a', '#ff5fa2', '#ffe04d'],
      s: { sz: 1.02, ko: 'sit', leg: 0.34, hipX: 0.066, shX: 0.128, armOut: 0.16, bk: 0.12, scarf: [0.52, 0.1, 0], head: { c: [0, 0.198, 0.005], r: [0.212, 0.195, 0.195], p: 2.15, q: 2.1, tp: 0.02 },
        body: [[0.165, 0.095, 0.085], [0.2, 0.13, 0.115], [0.27, 0.118, 0.105], [0.33, 0.115, 0.102], [0.41, 0.126, 0.106], [0.465, 0.118, 0.094], [0.515, 0.082, 0.074], [0.545, 0.065, 0.06]], ear: [0.03, 0.79, -0.21], cape: [[0, 0.95, -0.1], [0, 1.05, -0.2]] },
      face: { ex: 0.36, ey: 0.03, ew: 0.1, eh: 0.15, iris: '#7a3f9e', my: 0.55, mw: 0.13, mt: 0.045, mc: '#a9aef0', brow: '#33202e', bw: 0.06, by: 0.06, ck: null, lash: 1 },
      paint(x, k, fr) {
        const [N, P1, Y] = this.c; x.fillStyle = N; x.fillRect(-2, -2, 4, 4);
        if (k === 'h') { if (fr) { x.fillStyle = '#f3c5a0'; x.beginPath(); x.moveTo(-1, -0.28); x.quadraticCurveTo(0, -0.36, 1, -0.28); x.lineTo(0.92, 0.26); x.quadraticCurveTo(0, 0.4, -0.92, 0.26); x.fill(); x.strokeStyle = '#2b2e5e'; x.lineWidth = 0.05; x.beginPath(); x.moveTo(-0.92, 0.27); x.quadraticCurveTo(0, 0.41, 0.92, 0.27); x.stroke(); } }
        else { x.strokeStyle = '#8f95e0'; x.lineWidth = 0.06; if (fr) { x.beginPath(); x.moveTo(-0.3, -0.8); x.lineTo(0.22, 0.05); x.moveTo(0.3, -0.8); x.lineTo(0.02, -0.33); x.stroke(); } x.fillStyle = '#2b2e5e'; x.fillRect(-2, 0.4, 4, 2); }
      },
      mk(B) {
        const [N, P1, Y] = this.c, DN = '#2b2e5e';
        B.head(); B.torso(); chxLimbs(B, { skin: N, r: 0.034, sl: [N, 0.7, 0.045], hand: P1, hr: 0.055, lr: 0.04, pt: [DN, 0.72, 0.055], shoe: { c: P1, sole: '#fff', hi: 0.13, hr: 0.05, cuff: '#fff', gl: 0.8 } });
        B.both((s, L) => { const H = B.bind[s > 0 ? 5 : 8]; B.tube([[H[0], H[1] + 0.045, 0, 0.044], [H[0], H[1] - 0.005, 0, 0.038]], { b: 'fa' + L, c: P1, gl: 0.6, nv: 2, flat: 1 }); B.ring([H[0], H[1] + 0.045, 0], 0.042, 0.011, { b: 'fa' + L, c: '#ff9ac4', gl: 0.6 }); }); // 橡胶手套
        // 头套一圈厚边、头带 + 两条长尾巴、冲天辫
        B.shell(0.05, 0.36, 0.016, { c: N, u0: 0, u1: 1, nv: 8 }); B.shell(0.3, 0.375, 0.026, { c: Y, pw: 4, nv: 6 }); { const p = B.hp(0.25, 0.338, 0.028); B.ball(p, [0.05, 0.024, 0.01], { b: 'head', c: '#fff', p: 4, q: 5, ol: 0.4, rot: [-0.25, 0, 0] }); for (const x of [-0.018, 0, 0.018]) B.ball([p[0] + x, p[1], p[2] + 0.01], [0.0055, 0.012, 0.003], { b: 'head', c: P1, ol: 0 }); }
        B.ball([0, 0.79, -0.215], [0.026, 0.024, 0.02], { b: 'head', c: Y }); B.both((s, L) => B.tube([[s * 0.01, 0.79, -0.22, 0.013], [s * 0.05, 0.77, -0.3, 0.025], [s * 0.085, 0.71, -0.38, 0.026], [s * 0.1, 0.66, -0.47, 0.014]], { b: 'e' + L, c: Y, el: 0.28, up: [0, 1, 0.3], nv: 10, keepV: 1 }));
        B.ring([0, 0.925, -0.045], 0.036, 0.018, { b: 'head', c: P1, rot: [-0.3, 0, 0] }); B.tube([[0, 0.915, -0.045, 0.034], [0, 0.99, -0.075, 0.05], [0.02, 1.05, -0.13, 0.05], [0.04, 1.05, -0.2, 0.034], [0.05, 0.99, -0.24, 0.01]], { b: 'head', c: '#33202e', nv: 12, gl: 0.3 });
        // 腰带：喷雾瓶、抹布；背后的扫把
        B.wrap(0.255, 0.292, 0.018, { c: Y, pw: 4 }); { const o = { b: 'hips' }; B.ball([0.155, 0.225, 0.035], [0.032, 0.048, 0.026], { ...o, c: '#5bd0e8', p: 3.5, q: 4, gl: 1 }); B.tube([[0.155, 0.27, 0.035, 0.012], [0.155, 0.295, 0.035, 0.012]], { ...o, c: '#fff', nv: 1 }); B.ball([0.155, 0.302, 0.048], [0.013, 0.012, 0.032], { ...o, c: '#ff5d5d', p: 4, q: 4 }); B.puff([[-0.04, 0.03], [0.04, 0.03], [0.045, -0.05], [0.0, -0.035], [-0.045, -0.055]], 0.012, { ...o, c: '#fff', at: [-0.145, 0.235, 0.05], rot: [0, -0.9, 0] }); }
        const rq = chxQe(0.05, 0, 0.72), C = [0, 0.42, -0.15], at = p => { const v = chxQv(rq, p); return [v[0] + C[0], v[1] + C[1], v[2] + C[2]]; }; B.tube([[...at([0, -0.34, 0]), 0.0125], [...at([0, 0.3, 0]), 0.0125]], { b: 'chest', c: '#d99a54', nv: 1 }); B.ball(at([0, 0.32, 0]), [0.036, 0.026, 0.028], { b: 'chest', c: P1, rot: [0.05, 0, 0.72] }); B.lathe([[0.03, 0.33], [0.05, 0.37], [0.085, 0.45], [0.098, 0.49], [0.08, 0.485], [0, 0.47]], { b: 'chest', c: '#ffcf57', at: C, df: p => chxQv(rq, [p[0], p[1], p[2] * 0.55]), wavn: 16, wav: (a, v) => Math.sin(a * 8) * 0.07 * v });
      } },

    { k: '🧟', id: 'ot', n: '加班哥', tag: '上班族', line: '再改一版就好……最后一版。', c: ['#c3d6a8', '#ffffff', '#e2574c'],
      bg: '#7f96c4', s: { sz: 1.12, koY: -0.045, ko: 'back', leg: 0.92, hipX: 0.062, shX: 0.125, shY: 0.47, au: 0.12, af: 0.115, armOut: 0.05, bk: 0.12, scarf: [0.525, 0.09, 0], head: { c: [0, 0.205, 0.002], r: [0.178, 0.2, 0.175], p: 2.3, q: 2.2, tp: 0.06 },
        body: [[0.17, 0.085, 0.075], [0.205, 0.112, 0.095], [0.28, 0.106, 0.088], [0.36, 0.11, 0.088], [0.44, 0.116, 0.088], [0.49, 0.1, 0.078], [0.525, 0.068, 0.062], [0.55, 0.052, 0.05]], ear: [0.1, 0.9, 0], cape: [[0, 0.5, 0.08], [0, 0.4, 0.12]] },
      pose(p, a) { if (!/ko|down|sleep|swim|crawl|climb/.test(a)) { p.ca += 0.07; p.na += 0.05; p.Lx -= 0.1; p.Rx -= 0.1; } },
      face: { ex: 0.27, ey: 0.04, ew: 0.085, eh: 0.13, iris: '#5a6a3a', my: 0.5, mw: 0.11, mt: 0.042, brow: '#3a3340', bw: 0.06, by: 0.1, bl: 0.11, ck: null, pre(c) { c.fillStyle = 'rgba(110,95,140,.5)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.27, 0.13, 0.14, 0.12, 0, 0, chxTau); c.fill(); } }, post(c, m) { c.strokeStyle = 'rgba(70,90,50,.55)'; c.lineWidth = 0.02; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 0.07, 0.68); c.lineTo(i * 0.07 + 0.02, 0.73); c.stroke(); } } },
      paint(x, k, fr) {
        const [S, W, R] = this.c; if (k === 'h') { x.fillStyle = S; x.fillRect(-2, -2, 4, 4); if (fr) { x.strokeStyle = '#8fa474'; x.lineWidth = 0.05; x.beginPath(); x.moveTo(-0.02, 0.18); x.quadraticCurveTo(0.09, 0.3, -0.02, 0.32); x.stroke(); } }
        else { x.fillStyle = W; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#39405e'; x.fillRect(-2, 0.4, 4, 2); x.fillStyle = '#2a1f2a'; x.fillRect(-2, 0.34, 4, 0.08); if (fr) { x.fillStyle = '#ffd34d'; x.fillRect(-0.05, 0.335, 0.1, 0.09); x.strokeStyle = '#cfd6e2'; x.lineWidth = 0.025; x.beginPath(); x.moveTo(0, -0.7); x.lineTo(0, 0.34); x.stroke(); x.strokeStyle = '#d5dbe6'; x.beginPath(); x.roundRect(-0.33, -0.38, 0.2, 0.2, 0.03); x.stroke(); x.fillStyle = '#3b6fd8'; x.fillRect(-0.27, -0.45, 0.03, 0.14); }
          else { for (const [a, b, r, c] of [[-0.18, -0.35, -0.1, '#ffe04d'], [0.16, -0.2, 0.12, '#ff9ac4'], [-0.1, 0.05, 0.06, '#8fe0c0']]) { x.save(); x.translate(a, b); x.rotate(r); x.fillStyle = c; x.fillRect(-0.1, -0.1, 0.2, 0.2); x.strokeStyle = 'rgba(60,40,70,.6)'; x.lineWidth = 0.02; for (const y of [-0.04, 0.01, 0.06]) { x.beginPath(); x.moveTo(-0.07, y); x.lineTo(0.06, y); x.stroke(); } x.restore(); } } }
      },
      mk(B) {
        const [S, W, R] = this.c, HR = '#3a3340', NV = '#39405e';
        B.head(); B.torso(); chxLimbs(B, { skin: S, r: 0.028, sl: [W, 0.52, 0.041, '#dfe5ee'], hr: 0.044, lr: 0.034, pt: [NV, 0.9, 0.046], shoe: { c: '#4a2f2a', sole: '#2a1f2a', gl: 0.7, s: 0.98 } });
        B.both(s => { B.ball([s * 0.178, 0.715, 0], [0.018, 0.036, 0.026], { b: 'head', c: S }); B.puff([[0.004, 0], [0.048, 0.03], [0.07, -0.004], [0.032, -0.044]].map(p => [p[0] * s, p[1]]), 0.01, { b: 'chest', c: W, at: [0, 0.512, 0.066], rot: [-0.5, s * 0.35, 0] }); });
        // 乱头发：一撮撮翘起来
        B.shell(0, u => { const f = Math.max(0, Math.sin(u * chxTau)); return 0.56 - 0.27 * Math.pow(f, 0.6) + 0.035 * Math.sin(u * 9 * chxTau); }, 0.026, { c: HR, nv: 12, nu: 44 }); for (const [x, y, z, a, b, c, r] of [[0.05, 0.92, 0.08, 0.06, 0.09, 0.06, 0.034], [-0.05, 0.93, 0.06, -0.075, 0.085, 0.045, 0.036], [0, 0.94, 0, 0.02, 0.12, -0.01, 0.038], [0.11, 0.89, -0.03, 0.1, 0.055, -0.02, 0.036], [-0.11, 0.89, -0.03, -0.1, 0.065, -0.03, 0.036], [0.02, 0.89, -0.12, 0.03, 0.07, -0.1, 0.038], [-0.08, 0.83, -0.15, -0.05, 0.03, -0.09, 0.034], [0.09, 0.82, -0.15, 0.07, 0.02, -0.08, 0.034]]) B.tube([[x, y - 0.02, z, r], [x + a * 0.55, y + b * 0.6, z + c * 0.5, r * 0.75], [x + a, y + b, z + c, 0.004]], { b: 'head', c: HR, nv: 5, nu: 8 });
        // 松掉的领带、工作证
        B.puff([[-0.02, 0.016], [0.02, 0.016], [0.013, -0.018], [-0.013, -0.018]], 0.012, { b: 'chest', c: '#c4463c', at: [0.006, 0.478, 0.088], ol: 0.4 }); B.tube([[0.006, 0.465, 0.092, 0.012], [0.014, 0.4, 0.106, 0.021], [0.018, 0.33, 0.112, 0.028], [0.016, 0.295, 0.11, 0.006]], { c: R, el: 0.3, up: [1, 0, 0], nv: 10, wf: (x, y) => { const t = chxSS(0.46, 0.34, y) * 0.7; return [['chest', 1 - t], ['c1', t]]; } });
        B.both(s => B.tube([[s * 0.062, 0.515, 0.02, 0.006], [s * 0.062, 0.44, 0.092, 0.006], [s * 0.012 - 0.045, 0.345, 0.1, 0.006]], { b: 'chest', c: '#3b8fd8', nv: 6, ol: 0, keep: 1 })); B.ball([-0.045, 0.31, 0.1], [0.026, 0.034, 0.006], { b: 'chest', c: '#fff', p: 6, q: 5, ol: 0.5 }); B.ball([-0.045, 0.318, 0.106], [0.012, 0.013, 0.003], { b: 'chest', c: S, ol: 0 });
        // 斜背电脑袋 + 保温杯
        B.ball([0.16, 0.21, -0.05], [0.04, 0.085, 0.125], { b: 'hips', c: '#6b4a3a', p: 5, q: 5, rot: [0.08, 0, 0.06] }); B.ball([0.195, 0.235, -0.045], [0.014, 0.05, 0.1], { b: 'hips', c: '#87604a', p: 5, q: 5, rot: [0.08, 0, 0.06], ol: 0.4 }); B.ball([0.21, 0.2, -0.045], [0.006, 0.012, 0.014], { b: 'hips', c: '#ffd34d', ol: 0 });
        B.tube([[0.15, 0.27, -0.12, 0.012], [0.03, 0.42, -0.105, 0.012], [-0.075, 0.51, -0.03, 0.012], [-0.06, 0.48, 0.08, 0.012], [0.04, 0.38, 0.108, 0.012], [0.14, 0.27, 0.05, 0.012]], { b: 'chest', c: '#4a3228', el: 0.5, nv: 16 });
      } },

    { k: '🐲', id: 'durian', n: '榴莲仔', tag: '果园小恐龙', line: '闻到吗？这是幸福的味道。', c: ['#a8c83e', '#ffe066', '#7a5a2c'],
      s: { sz: 0.95, ko: 'sit', leg: 0.12, hipY: 0.215, hipX: 0.085, shX: 0.145, shY: 0.42, chY: 0.31, nkY: 0.48, armOut: 0.35, au: 0.075, af: 0.07, bk: 0.2, scarf: [0.48, 0.125, 0], head: { c: [0, 0.2, 0.02], r: [0.25, 0.202, 0.215], p: 2.2, q: 2.15, tp: -0.08, bumps: [[0, -0.42, 1, 0.075, 0.48], [0.95, -0.45, 0.4, 0.02, 0.4], [-0.95, -0.45, 0.4, 0.02, 0.4]] },
        body: [[0.13, 0.11, 0.1], [0.17, 0.165, 0.155, 0.005], [0.23, 0.188, 0.178, 0.014], [0.3, 0.182, 0.17, 0.014], [0.38, 0.155, 0.138], [0.45, 0.115, 0.1], [0.5, 0.08, 0.075]], ear: [0, 0.95, -0.05], tail: [[0, 0.17, -0.15], [0, 0.11, -0.27], [0, 0.12, -0.38]] },
      face: { ex: 0.42, ey: 0.0, ew: 0.11, eh: 0.17, iris: '#6a7a1c', my: 0.5, mw: 0.22, mt: 0.05, brow: '#6f8f22', bw: 0.06, by: 0.07, ck: '#ff9a5a', cx: 0.7, cy: 0.26, cr: 0.12, post(c, m) { if (m === 'ok' || m === 'smug' || m === 'focus') { c.fillStyle = '#fff'; c.strokeStyle = CHX_INK; c.lineWidth = 0.022; c.beginPath(); c.moveTo(0.09, 0.525); c.lineTo(0.13, 0.605); c.lineTo(0.17, 0.505); c.closePath(); c.fill(); c.stroke(); } } },
      paint(x, k, fr) {
        const G = '#8ed15a', Y = this.c[1]; x.fillStyle = G; x.fillRect(-2, -2, 4, 4);
        if (k === 'h') { if (fr) { x.fillStyle = '#c9ef9a'; x.beginPath(); x.ellipse(0, 0.62, 0.5, 0.34, 0, 0, chxTau); x.fill(); x.fillStyle = '#4f8a34'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 0.1, 0.24, 0.03, 0.022, 0, 0, chxTau); x.fill(); } } }
        else if (fr) { x.fillStyle = Y; x.beginPath(); x.ellipse(0, 0.28, 0.46, 0.62, 0, 0, chxTau); x.fill(); x.strokeStyle = '#e8bf3f'; x.lineWidth = 0.035; for (const y of [0.02, 0.25, 0.48]) { x.beginPath(); x.moveTo(-0.26, y); x.quadraticCurveTo(0, y + 0.07, 0.26, y); x.stroke(); } }
      },
      mk(B) {
        const [D, Y, BR] = this.c, G = '#8ed15a', DK = '#86a52c';
        B.head(); B.torso(); chxLimbs(B, { skin: G, r: 0.044, hr: 0.048, lr: 0.062, shoe: { c: G, sole: '#c9ef9a', s: 1.08 } });
        // 榴莲壳帽子 + 刺；背后也是榴莲壳
        const sp = (p, n, r, l, b) => B.tube([[p[0] - n[0] * 0.01, p[1] - n[1] * 0.01, p[2] - n[2] * 0.01, r], [p[0] + n[0] * l, p[1] + n[1] * l, p[2] + n[2] * l, 0.002]], { b, c: DK, flat: 1, nv: 1, nu: 6, keep: 1 });
        B.hood(f => 1.78 + 0.05 * Math.cos(2 * f) + 0.2 * Math.max(0, Math.sin(f)), 0.032, { c: D }); { const m = 26, e = []; for (let i = 0; i <= m; i++) { const f = i / m * chxTau, th = 1.76 + 0.05 * Math.cos(2 * f) + 0.2 * Math.max(0, Math.sin(f)), dr = [Math.sin(th) * Math.cos(f), Math.sin(th) * Math.sin(f), -Math.cos(th)]; e.push([...B.hp((Math.atan2(dr[2], dr[0]) / chxTau + 1) % 1, Math.acos(Math.max(-1, Math.min(1, dr[1]))) / Math.PI, 0.026), 0.017]); } B.tube(e, { b: 'head', c: Y, nv: 26, keepV: 1, nu: 8, ol: 0.4, up: [0, 0, 1], flat: 1 }); }
        const hs = [[0.25, 0.1], [0.1, 0.2], [0.4, 0.2], [0.5, 0.07], [0.75, 0.13], [0.62, 0.24], [0.88, 0.24], [0.0, 0.34], [0.5, 0.34], [0.75, 0.32], [0.62, 0.45], [0.88, 0.45], [0.75, 0.52], [0.0, 0.53], [0.5, 0.53], [0.66, 0.66], [0.84, 0.66], [0.25, 0.17], [0.13, 0.27], [0.37, 0.27]]; for (const [u, v] of hs) { const p = B.hp(u, v, 0.028), c = B.hc; sp(p, chxN3([p[0] - c[0], p[1] - c[1], p[2] - c[2]]), 0.036, 0.062, 'head'); }
        B.tube([[0, 0.89, -0.02, 0.028], [0.005, 0.97, -0.03, 0.02], [0.03, 1.03, -0.03, 0.024]], { b: 'head', c: BR, nv: 5 }); B.puff([[0, 0], [0.05, 0.035], [0.115, 0.02], [0.06, -0.025]], 0.01, { b: 'eL', c: '#5fae3a', at: [0.02, 1.0, -0.03], rot: [0, 0, 0.25] });
        B.ball([0, 0.3, -0.085], [0.17, 0.165, 0.13], { b: 'chest', c: D }); for (const [x, y, z] of [[0, 0.1, -1], [0.55, 0.35, -0.8], [-0.55, 0.35, -0.8], [0.55, -0.3, -0.8], [-0.55, -0.3, -0.8], [0, 0.75, -0.75], [0, -0.55, -0.85], [0.95, 0.0, -0.4], [-0.95, 0, -0.4]]) { const n = chxN3([x, y, z]); sp([n[0] * 0.17, 0.3 + n[1] * 0.165, -0.085 + n[2] * 0.13], n, 0.038, 0.055, 'chest'); }
        // 尾巴
        B.tube([[0, 0.19, -0.11, 0.09], [0, 0.12, -0.22, 0.07], [0, 0.075, -0.32, 0.044], [0, 0.09, -0.41, 0.014]], { c: G, nv: 12, wf: (x, y, z) => { const t = chxSS(-0.14, -0.24, z), u = chxSS(-0.26, -0.36, z); return t <= 0 ? [['hips', 1]] : u > 0 ? [['t2', 1 - u], ['t3', u]] : [['t1', 1 - t], ['t2', t]]; } }); sp([0, 0.18, -0.24], [0, 0.9, -0.3], 0.03, 0.05, 't2'); sp([0, 0.115, -0.33], [0, 0.9, -0.3], 0.024, 0.042, 't3');
        // 一瓣榴莲肉挂在胸前当项链
        B.ring([0, 0.455, 0.004], 0.118, 0.009, { b: 'chest', c: BR, rot: [0.25, 0, 0], ol: 0, keep: 1 }); B.ball([0, 0.405, 0.142], [0.034, 0.026, 0.02], { b: 'chest', c: '#ffd23f', gl: 0.8 });
      } },

    { k: '🧙', id: 'granny', n: '凉茶婆婆', tag: '凉茶摊阿嬷', line: '喝完这杯，百病走光光！', c: ['#f5cda6', '#3aa0a0', '#d8433f'],
      s: { sz: 0.84, ko: 'sit', leg: -0.05, hipY: 0.205, hipX: 0.064, shX: 0.128, shY: 0.415, chY: 0.3, nkY: 0.47, au: 0.085, af: 0.08, armOut: 0.2, bk: 0.14, scarf: [0.47, 0.105, 0], head: { c: [0, 0.205, 0.022], r: [0.24, 0.208, 0.212], p: 2.15, q: 2.1, tp: -0.04, bumps: [[0.8, -0.55, 0.5, 0.03, 0.4], [-0.8, -0.55, 0.5, 0.03, 0.4], [0, -0.75, 0.7, 0.015, 0.3]] },
        body: [[0.14, 0.105, 0.095], [0.18, 0.148, 0.135], [0.24, 0.155, 0.142, 0.006], [0.31, 0.145, 0.13, 0.004], [0.39, 0.13, 0.108], [0.445, 0.09, 0.082], [0.49, 0.07, 0.065]], ear: [0, 0.88, -0.15] },
      pose(p, a) { if (!/ko|down|sleep|swim|crawl|roll/.test(a)) { p.ca += 0.12; p.na -= 0.06; } },
      face: { ex: 0.36, ey: 0.06, ew: 0.075, eh: 0.105, iris: '#5a3323', my: 0.53, mw: 0.14, mt: 0.045, brow: '#e9e4ea', bw: 0.065, by: 0.2, ck: '#ff9a8a', cx: 0.62, cy: 0.38, cr: 0.13, pre(c) { c.strokeStyle = 'rgba(180,110,70,.6)'; c.lineWidth = 0.028; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.26, 0.42); c.quadraticCurveTo(s * 0.33, 0.5, s * 0.28, 0.6); c.stroke(); c.beginPath(); c.moveTo(s * 0.7, 0.0); c.lineTo(s * 0.8, -0.05); c.moveTo(s * 0.7, 0.07); c.lineTo(s * 0.81, 0.08); c.stroke(); } c.beginPath(); c.moveTo(-0.16, -0.42); c.quadraticCurveTo(0, -0.46, 0.16, -0.42); c.stroke(); }, post(c) { c.strokeStyle = '#8a5a2c'; c.lineWidth = 0.045; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.36, 0.09, 0.205, 0.195, 0, 0, chxTau); c.stroke(); c.beginPath(); c.moveTo(s * 0.56, 0.05); c.lineTo(s * 0.86, -0.03); c.stroke(); } c.beginPath(); c.moveTo(-0.16, 0.08); c.quadraticCurveTo(0, 0.02, 0.16, 0.08); c.stroke(); } },
      paint(x, k, fr) {
        const [S, T, R] = this.c; if (k === 'h') { x.fillStyle = S; x.fillRect(-2, -2, 4, 4); if (fr) { x.fillStyle = '#eab38a'; x.beginPath(); x.ellipse(0, 0.27, 0.075, 0.055, 0, 0, chxTau); x.fill(); } }
        else { x.fillStyle = T; x.fillRect(-2, -2, 4, 4); for (let i = 0; i < 30; i++) { const a = -1 + (i % 6) * 0.38 + (Math.floor(i / 6) % 2) * 0.19, b = -0.6 + Math.floor(i / 6) * 0.3; x.fillStyle = i % 3 ? '#ffe9f0' : '#ffd34d'; for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(a + Math.cos(j * 1.257) * 0.042, b + Math.sin(j * 1.257) * 0.042, 0.03, 0, chxTau); x.fill(); } x.fillStyle = R; x.beginPath(); x.arc(a, b, 0.024, 0, chxTau); x.fill(); } x.fillStyle = '#3a3350'; x.fillRect(-2, 0.62, 4, 2); if (fr) { x.strokeStyle = '#2b7f80'; x.lineWidth = 0.04; x.beginPath(); x.moveTo(0.02, -0.5); x.quadraticCurveTo(0.3, -0.35, 0.36, -0.1); x.lineTo(0.38, 0.7); x.stroke(); } }
      },
      mk(B) {
        const [S, T, R] = this.c, HR = '#f1edf4', DT = '#2b7f80';
        B.head(); B.torso(); B.wrap(0.18, 0.215, 0.014, { c: DT, pw: 4 });
        chxLimbs(B, { skin: S, r: 0.032, sl: [T, 0.66, 0.05, DT], hr: 0.045, lr: 0.036, pt: ['#3a3350', 0.7, 0.054], shoe: { c: R, sole: '#fff3df', s: 0.96 } });
        B.ring([0, 0.462, 0], 0.09, 0.018, { b: 'chest', c: DT }); for (const [x, y, z] of [[0.062, 0.415, 0.098], [0.088, 0.345, 0.122], [0.092, 0.275, 0.132]]) B.ball([x, y, z], [0.02, 0.009, 0.009], { wf: B.wBody, c: '#ffd34d', ol: 0 });
        // 白头发 + 髻 + 发簪 + 耳环
        B.shell(0, u => { const f = Math.max(0, Math.sin(u * chxTau)); return 0.58 - 0.31 * Math.pow(f, 0.55); }, u => 0.026 + 0.004 * Math.abs(Math.sin(u * 10 * chxTau)), { c: HR, nv: 14, nu: 44, gl: 0.2 }); B.ball([0, 0.875, -0.14], [0.092, 0.084, 0.08], { b: 'head', c: HR, gl: 0.2 }); B.ring([0, 0.845, -0.115], 0.068, 0.014, { b: 'head', c: '#d5cfe0', rot: [-0.85, 0, 0], ol: 0.4 }); B.tube([[-0.14, 0.93, -0.15, 0.009], [0.13, 0.86, -0.17, 0.01]], { b: 'head', c: R, nv: 1, keep: 1 }); B.ball([0.145, 0.856, -0.172], [0.026, 0.026, 0.026], { b: 'head', c: '#4fc79a', gl: 1 });
        B.both(s => { B.ball([s * 0.236, 0.665, -0.005], [0.022, 0.04, 0.03], { b: 'head', c: S }); B.ring([s * 0.243, 0.615, 0.0], 0.016, 0.0065, { b: 'head', c: '#4fc79a', df: p => [p[1], p[2], p[0]], ol: 0, keep: 1 }); });
        // 背后腰带插着大葵扇；侧边挂凉茶壶
        B.wrap(0.225, 0.252, 0.018, { c: R, pw: 4 }); { const q = chxQe(0.12, 0, -0.42), C = [-0.02, 0.2, -0.155], f = p => { const v = chxQv(q, p); return [v[0] + C[0], v[1] + C[1], v[2] + C[2]]; }; B.tube([[...f([0, 0, 0]), 0.011], [...f([0, 0.2, 0]), 0.011]], { b: 'chest', c: '#a8703a', nv: 1 }); B.puff([[0, 0.16], [0.09, 0.19], [0.155, 0.28], [0.145, 0.38], [0.08, 0.455], [0, 0.475], [-0.08, 0.455], [-0.145, 0.38], [-0.155, 0.28], [-0.09, 0.19]], 0.011, { b: 'chest', c: '#f0d58a', at: C, rot: [0.12, 0, -0.42] }); for (const a of [-0.55, -0.28, 0, 0.28, 0.55]) B.tube([[...f([a * 0.05, 0.2, -0.012]), 0.004], [...f([Math.sin(a) * 0.24, 0.2 + Math.cos(a) * 0.23, -0.01]), 0.004]], { b: 'chest', c: '#c9a24f', nv: 1, ol: 0, keep: 0, flat: 1 }); }
        { const o = { b: 'hips' }, X = 0.185, Yy = 0.17; B.lathe([[0, -0.055], [0.034, -0.055], [0.052, -0.03], [0.054, 0.005], [0.036, 0.038], [0.026, 0.042], [0.026, 0.055], [0, 0.06]], { ...o, c: '#8a4f2f', sm: 1, nv: 10, gl: 0.9, at: [X, Yy, 0.01] }); B.ball([X, Yy + 0.07, 0.01], [0.014, 0.013, 0.014], { ...o, c: R }); B.tube([[X + 0.01, Yy - 0.01, 0.05, 0.013], [X + 0.015, Yy + 0.015, 0.082, 0.01], [X + 0.018, Yy + 0.04, 0.096, 0.009]], { ...o, c: '#8a4f2f', nv: 4, keep: 1 }); B.ball([X + 0.05, Yy - 0.008, 0.01], [0.006, 0.026, 0.026], { ...o, c: '#fff3df', ol: 0 }); }
      } },

    // ═════ 主角：真人朋友（本人同意）和军师。照片不放进来，这里只有画出来的样子 ═════
    { k: '🏀', id: 'jiakai', main: 1, n: 'Jia Kai', tag: '球场烧烤王', line: '投进这球，我请大家吃大虾！', c: ['#f1bf95', '#fbfaf6', '#b5408c'],
      bg: '#b5408c', s: { sz: 1.05, ko: 'back', leg: 0.62, hipX: 0.068, shX: 0.136, shY: 0.47, armOut: 0.16, au: 0.11, af: 0.1, bk: 0.24, vf: 1, scarf: [0.528, 0.092, 0], head: { c: [0, 0.205, 0.004], r: [0.194, 0.202, 0.186], p: 2.25, q: 2.12, tp: 0.04, bumps: [[0.8, -0.55, 0.5, 0.014, 0.42], [-0.8, -0.55, 0.5, 0.014, 0.42]] },
        body: [[0.17, 0.092, 0.082], [0.205, 0.126, 0.106], [0.28, 0.124, 0.104], [0.36, 0.124, 0.102], [0.44, 0.126, 0.096], [0.495, 0.1, 0.08], [0.528, 0.066, 0.062], [0.553, 0.052, 0.05]], ear: [0.1, 0.9, -0.05], cape: [[0.136, 0.26, 0], [-0.136, 0.26, 0]] },
      pose(p, a) { if (a === 'wave') { p.vr = 1; p.vl = 1; p.Lx = 0.72; p.Ly = 0.42; p.Lz = 0.3; p.Le = 0.9; p.Lc = -0.25; } else if (a === 'cheer' || a === 'dance1') p.vl = p.vr = 1; },
      face: { ex: 0.31, ey: 0.03, ew: 0.086, eh: 0.125, iris: '#5f3a2a', my: 0.44, mw: 0.25, mt: 0.045, grin: 1, brow: '#2a2329', bw: 0.068, by: 0.085, bl: 0.12, ck: '#ff8f70', cx: 0.57, cy: 0.3, cr: 0.11 },
      paint(x, k, fr) {
        const [S, W, M] = this.c, K = '#26232c'; if (k === 'h') { x.fillStyle = S; x.fillRect(-2, -2, 4, 4); if (fr) { x.strokeStyle = 'rgba(190,110,70,.8)'; x.lineWidth = 0.035; x.beginPath(); x.moveTo(-0.045, 0.235); x.quadraticCurveTo(0, 0.285, 0.045, 0.235); x.stroke(); } return; }
        x.fillStyle = W; x.fillRect(-2, -2, 4, 4); if (fr) { x.fillStyle = S; x.beginPath(); x.moveTo(-0.24, -1); x.lineTo(0.24, -1); x.lineTo(0, -0.44); x.fill(); x.strokeStyle = K; x.lineWidth = 0.06; x.beginPath(); x.moveTo(-0.24, -1); x.lineTo(0, -0.44); x.lineTo(0.24, -1); x.stroke(); }
        // 22：自己画的方块数字
        x.save(); x.lineJoin = 'miter'; x.lineCap = 'butt'; for (const [w, c] of [[0.105, K], [0.026, '#ffffff']]) for (const s of [-1, 1]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); const X = s * 0.155, a = 0.09, y = 0.02; x.moveTo(X - a, y - 0.13); x.lineTo(X - a, y - 0.22); x.lineTo(X + a, y - 0.22); x.lineTo(X + a, y - 0.03); x.lineTo(X - a, y + 0.08); x.lineTo(X - a, y + 0.2); x.lineTo(X + a + 0.05, y + 0.2); x.stroke(); } x.restore();
      },
      mk(B) {
        const [S, W, M] = this.c, K = '#2b2832', HR = '#26222b', FD = '#7a5d50', OR = '#f28a2e';
        B.head(); B.torso(); chxLimbs(B, { skin: S, r: 0.034, hr: 0.048, lr: 0.038, pt: [K, 0.6, 0.063, M], sock: [['#ffffff', 0.72]], shoe: { c: '#ffffff', sole: M, t: K, hi: 0.082, hr: 0.045, cuff: M, s: 1.0 } });
        // 球衣：黑边、下摆、腰
        B.lathe([[0.108, 0.27], [0.13, 0.23], [0.138, 0.19], [0.13, 0.184], [0.1, 0.2]], { b: 'hips', c: W, sm: 1, nv: 8, ez: 0.86 }); B.ring([0, 0.192, 0], 0.132, 0.009, { b: 'hips', c: K, ez: 0.86, ol: 0, keep: 1 });
        B.both((s, L) => { B.ring([s * 0.112, 0.468, 0], 0.052, 0.011, { b: 'chest', c: K, df: p => [p[1] + s * (0.055 - p[0] * 0.25) * 0.2, p[0], p[2]], ol: 0.3, nu: 18 }); });
        B.ring([B.bind[8][0], B.bind[8][1] + 0.03, 0], 0.035, 0.016, { b: 'faR', c: M, ol: 0.5, keep: 1 });
        // 比 ✌ 的手指：平常收在拳头里（看 chxSolve 的 vf）
        B.both(s => { const h = B.bind[s > 0 ? 5 : 8], o = { b: s > 0 ? 'c1' : 'c2', c: S, nv: 3, nu: 8, keep: 1 }; for (const q of [-1, 1]) B.tube([[h[0] + q * 0.014, h[1] - 0.045, 0.012, 0.0165], [h[0] + q * 0.036, h[1] - 0.13, 0.012, 0.0155]], o); });
        // 头发：两边推短，上面短短的刺
        B.both(s => B.ball([s * 0.196, 0.702, -0.008], [0.021, 0.04, 0.03], { b: 'head', c: S }));
        B.shell(0, u => { const f = Math.max(0, Math.sin(u * chxTau)), b = Math.max(0, -Math.sin(u * chxTau)); return 0.49 + 0.13 * Math.pow(b, 0.6) - 0.16 * Math.pow(f, 0.7); }, 0.01, { c: FD, nv: 10, nu: 40 });
        B.shell(0, u => { const f = Math.sin(u * chxTau); return 0.32 + 0.03 * Math.max(0, f) + 0.12 * Math.max(0, -f) + 0.012 * Math.sin(u * 15 * chxTau); }, u => 0.034 + 0.012 * Math.max(0, Math.sin(u * chxTau)), { c: HR, nv: 10, nu: 48, gl: 0.12 });
        const H3 = '#37323e', sp = (u, v, l, r, fw = 0.1, c = HR) => { const b = B.hp(u, v, 0.022), n = B.hp(u, v, 0.1).map((x, i) => (x - b[i]) / 0.078), d = [n[0] * 0.55, n[1] * 0.55 + 0.6, n[2] * 0.55 + fw]; B.tube([[b[0] - d[0] * 0.02, b[1] - d[1] * 0.02, b[2] - d[2] * 0.02, r], [b[0] + d[0] * l * 0.5, b[1] + d[1] * l * 0.5, b[2] + d[2] * l * 0.5, r * 0.8], [b[0] + d[0] * l, b[1] + d[1] * l, b[2] + d[2] * l, 0.007]], { b: 'head', c, nv: 4, nu: 7 }); };
        for (const [u, v, l, r] of [[0.06, 0.22, 0.04, 0.036], [0.125, 0.23, 0.052, 0.038], [0.185, 0.235, 0.05, 0.036], [0.245, 0.235, 0.058, 0.038], [0.305, 0.235, 0.05, 0.036], [0.365, 0.23, 0.054, 0.038], [0.43, 0.22, 0.04, 0.036]]) sp(u, v, l, r, 0.34);
        for (const [u, v, l, r] of [[0.13, 0.11, 0.046, 0.042], [0.25, 0.12, 0.054, 0.044], [0.37, 0.11, 0.046, 0.042], [0.56, 0.12, 0.04, 0.046], [0.75, 0.08, 0.044, 0.046], [0.94, 0.12, 0.04, 0.046]]) sp(u, v, l, r, 0.05, H3);
        // 耳朵上夹着一串烤虾
        { const o = { b: 'head' }, a = [0.2, 0.655, 0.075], b = [0.262, 0.985, -0.06], at = t => a.map((v, i) => v + (b[i] - v) * t); B.tube([[...at(0), 0.0065], [...at(1), 0.0065]], { ...o, c: '#e8c07a', nv: 1, keep: 1, ol: 0.3 });
          const P0 = at(0.42), P1 = at(0.66), P2 = at(0.88); B.tube([[P0[0] - 0.012, P0[1] - 0.02, P0[2], 0.018], [P0[0] + 0.03, P0[1] + 0.02, P0[2], 0.034], [P1[0] + 0.042, P1[1], P1[2], 0.037], [P2[0] + 0.022, P2[1] - 0.015, P2[2], 0.029], [P2[0] - 0.024, P2[1] + 0.01, P2[2], 0.014]], { ...o, cs: [[0, '#ff7a3a'], [0.2, '#ffd9b0'], [0.27, '#ff7a3a'], [0.42, '#ffd9b0'], [0.49, '#ff7a3a'], [0.64, '#ffd9b0'], [0.71, '#ff7a3a'], [0.85, '#e8532a']], nv: 12, nu: 10, keep: 1 });
          B.puff([[-0.01, 0], [-0.05, 0.022], [-0.04, 0.046], [-0.008, 0.03], [0.006, 0.05], [0.026, 0.034], [0.012, 0]], 0.01, { ...o, c: '#e8532a', at: [P2[0] - 0.026, P2[1] + 0.012, P2[2]], ol: 0.5, keep: 1 }); }
        // 背后一粒篮球，网袋两条绳
        { const o = { b: 'chest' }, C = [0, 0.335, -0.225], R = 0.128; B.ball(C, [R, R, R], { ...o, c: OR, nu: 24, nv: 16, gl: 0.2 }); const q = { ...o, c: '#4a2a22', ol: 0, keep: 0, nu: 26 }; B.ring(C, R, 0.0055, q); B.ring(C, R, 0.0055, { ...q, df: p => [p[0], p[2], p[1]] }); for (const s of [-1, 1]) B.ring([C[0] + s * R * 0.62, C[1], C[2]], R * 0.79, 0.0055, { ...q, df: p => [p[1] - s * Math.max(0, -p[2]) * 0.24, p[0], p[2]] });
          B.both(s => B.tube([[s * 0.05, 0.44, -0.17, 0.0085], [s * 0.078, 0.505, -0.06, 0.0085], [s * 0.088, 0.5, 0.03, 0.0085], [s * 0.098, 0.42, 0.09, 0.0085], [s * 0.115, 0.31, 0.075, 0.0085], [s * 0.125, 0.25, -0.05, 0.0085]], { ...o, c: M, nv: 13, ol: 0.2, keep: 1 })); }
      } },

    { k: '🏄', id: 'waihao', main: 1, n: 'Wai Hao', tag: '海边放空王', line: '等下，先看完这个日落。', c: ['#f3c6a0', '#c3c0bf', '#ff9b4a'],
      bg: '#e9925a', s: { sz: 1.04, ko: 'back', leg: 0.62, hipX: 0.066, shX: 0.13, shY: 0.468, armOut: 0.12, au: 0.11, af: 0.1, bk: 0.1, scarf: [0.528, 0.092, 0], head: { c: [0, 0.205, 0.004], r: [0.196, 0.2, 0.186], p: 2.2, q: 2.12, tp: 0.05, bumps: [[0.8, -0.55, 0.5, 0.012, 0.42], [-0.8, -0.55, 0.5, 0.012, 0.42]] },
        body: [[0.17, 0.09, 0.08], [0.205, 0.126, 0.108], [0.28, 0.13, 0.11], [0.36, 0.126, 0.104], [0.44, 0.124, 0.096], [0.495, 0.1, 0.08], [0.528, 0.066, 0.062], [0.553, 0.052, 0.05]], ear: [0.1, 0.9, -0.05] },
      face: { ex: 0.31, ey: 0.09, ew: 0.088, eh: 0.135, iris: '#6b4030', my: 0.53, mw: 0.12, mt: 0.045, brow: '#33211e', bw: 0.055, by: 0.055, ck: '#ff9478', cx: 0.54, cy: 0.35, cr: 0.11 },
      paint(x, k, fr) {
        const [S, G, O] = this.c; if (k === 'h') { x.fillStyle = S; x.fillRect(-2, -2, 4, 4); if (fr) { x.strokeStyle = 'rgba(190,115,75,.75)'; x.lineWidth = 0.035; x.beginPath(); x.moveTo(0.015, 0.23); x.quadraticCurveTo(0.055, 0.32, -0.02, 0.325); x.stroke(); } return; }
        x.fillStyle = G; x.fillRect(-2, -2, 4, 4);
        if (fr) { // 印花：日落、海浪、小椰树（自己画的，没有字）
          x.save(); x.translate(0, -0.12); x.fillStyle = '#fbf7f0'; x.beginPath(); x.roundRect(-0.3, -0.3, 0.6, 0.62, 0.05); x.fill(); x.beginPath(); x.roundRect(-0.27, -0.27, 0.54, 0.56, 0.035); x.clip(); x.fillStyle = '#ffcf7a'; x.fillRect(-1, -1, 2, 2); x.fillStyle = O; x.fillRect(-1, -0.12, 2, 2); x.fillStyle = '#ff5f4a'; x.beginPath(); x.arc(0.03, 0.06, 0.16, 0, chxTau); x.fill(); x.fillStyle = '#2f8fa3'; x.fillRect(-1, 0.08, 2, 1); x.strokeStyle = '#dff6f4'; x.lineWidth = 0.03; for (const y of [0.13, 0.21]) { x.beginPath(); x.moveTo(-0.6, y); for (let i = -5; i <= 6; i++) x.quadraticCurveTo(i * 0.1 - 0.05, y + (i % 2 ? 0.035 : -0.035), i * 0.1, y); x.stroke(); }
          x.strokeStyle = '#4a3040'; x.lineWidth = 0.03; x.beginPath(); x.moveTo(-0.2, 0.12); x.quadraticCurveTo(-0.2, -0.05, -0.13, -0.14); x.stroke(); for (const a of [-2.7, -2.0, -0.9, -0.2, 0.5]) { x.beginPath(); x.moveTo(-0.13, -0.14); x.quadraticCurveTo(-0.13 + Math.cos(a) * 0.08, -0.17 + Math.sin(a) * 0.05, -0.13 + Math.cos(a) * 0.13, -0.11 + Math.sin(a) * 0.05); x.stroke(); } x.restore(); }
        else { x.fillStyle = '#fbf7f0'; x.beginPath(); x.roundRect(-0.16, -0.62, 0.32, 0.07, 0.02); x.fill(); }
      },
      mk(B) {
        const [S, G, O] = this.c, HR = '#3a2521', H2 = '#523630', TE = '#1fa39b', DG = '#a7a4a5';
        B.head(); B.torso(); chxLimbs(B, { skin: S, r: 0.032, sl: [G, 0.55, 0.053, DG], hr: 0.047, lr: 0.037, pt: [TE, 0.52, 0.06, '#fff6e2'], shoe: { c: S, sole: '#ff8a4a', s: 0.98 } });
        // 宽松 T 恤的下摆、领口、贝壳项链
        B.lathe([[0.112, 0.27], [0.137, 0.225], [0.146, 0.176], [0.138, 0.17], [0.1, 0.19]], { b: 'hips', c: G, sm: 1, nv: 8, ez: 0.86 }); B.ring([0, 0.176, 0], 0.139, 0.008, { b: 'hips', c: DG, ez: 0.86, ol: 0 }); B.ring([0, 0.531, 0.002], 0.066, 0.012, { b: 'chest', c: DG, ol: 0.4 }); B.tube([[-0.062, 0.525, 0.03, 0.006], [-0.03, 0.492, 0.083, 0.006], [0, 0.478, 0.096, 0.006], [0.03, 0.492, 0.083, 0.006], [0.062, 0.525, 0.03, 0.006]], { b: 'chest', c: '#6b4a34', nv: 10, ol: 0, keep: 0 }); B.ball([0, 0.47, 0.101], [0.015, 0.018, 0.009], { b: 'chest', c: '#fff6e2', ol: 0.3 });
        // 拖鞋带子
        B.both((s, L) => { const lx = B.bind[s > 0 ? 9 : 12][0], o = { b: 'ft' + L, c: '#ff8a4a', nv: 5, ol: 0.3, keep: 1 }; for (const q of [-1, 1]) B.tube([[lx, 0.074, 0.098, 0.009], [lx + q * 0.034, 0.083, 0.055, 0.01], [lx + q * 0.052, 0.045, 0.012, 0.01]], o); });
        // 耳朵、头发：两边短，上面厚厚的自然卷，浏海盖住额头
        B.both(s => B.ball([s * 0.197, 0.708, -0.008], [0.02, 0.038, 0.028], { b: 'head', c: S }));
        B.shell(0, u => { const f = Math.max(0, Math.sin(u * chxTau)), b = Math.max(0, -Math.sin(u * chxTau)); return 0.5 + 0.17 * Math.pow(b, 0.6) - 0.1 * Math.pow(f, 0.7) + 0.012 * Math.sin(u * 9 * chxTau); }, u => 0.022 + 0.008 * Math.abs(Math.sin(u * 7 * chxTau)), { c: HR, nv: 12, nu: 44 });
        // 一撮：从头顶到浏海，尾巴往旁边卷。[u0,v0,u1,v1,粗,颜色,卷多少]
        const lk = (u0, v0, u1, v1, r, c, cu = 0, up = 0.03) => B.tube([0, 0.34, 0.7, 1].map((t, i) => { const p = B.hp((chxLp(u0, u1, t) + (i === 3 ? cu : i === 2 ? -cu * 0.35 : 0) + 1) % 1, chxLp(v0, v1, t), 0.008 + up * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12))); return [...p, r * [0.8, 1.08, 0.86, 0.22][i]]; }), { b: 'head', c, nv: 9, nu: 9, el: 0.8 });
        const LK = [[0.33, 0.05, 0.455, 0.4, 0.05, HR, 0.02], [0.27, 0.05, 0.4, 0.44, 0.05, H2, 0.035], [0.24, 0.04, 0.345, 0.4, 0.046, HR, 0.035], [0.2, 0.05, 0.29, 0.455, 0.05, H2, 0.04], [0.17, 0.05, 0.235, 0.41, 0.046, HR, 0.04], [0.13, 0.06, 0.185, 0.46, 0.05, H2, -0.035], [0.1, 0.07, 0.125, 0.41, 0.048, HR, -0.035], [0.06, 0.08, 0.06, 0.43, 0.05, H2, -0.025], [0.02, 0.1, 0.99, 0.44, 0.05, HR, -0.02], [0.45, 0.1, 0.52, 0.43, 0.05, H2, 0.02]];
        for (const a of LK) lk(...a); if (!B.lo) for (const a of [[0.55, 0.06, 0.62, 0.42, 0.054, HR, 0.03], [0.65, 0.05, 0.71, 0.46, 0.054, H2, -0.03], [0.78, 0.05, 0.79, 0.42, 0.054, HR, 0.03], [0.9, 0.06, 0.89, 0.46, 0.054, H2, -0.03]]) lk(...a);
        for (const [x, y, z, a, b, c] of [[0.04, 0.935, 0.02, 0.08, 0.045, 0.03], [-0.05, 0.93, -0.02, -0.075, 0.05, 0.02], [0.01, 0.94, -0.07, 0.05, 0.05, -0.05], [-0.13, 0.87, -0.06, -0.075, 0.02, -0.02], [0.13, 0.87, -0.06, 0.08, 0.015, -0.03]]) B.tube([[x, y - 0.02, z, 0.036], [x + a * 0.6, y + b * 0.85, z + c * 0.5, 0.027], [x + a, y + b * 0.7, z + c, 0.005]], { b: 'head', c: H2, nv: 5, nu: 8 });
        // 背后的小冲浪板
        { const rot = [-0.06, 0, -0.62], C = [0.105, 0.54, -0.205], q = chxQe(...rot), f = p => { const v = chxQv(q, p); return [v[0] + C[0], v[1] + C[1], v[2] + C[2]]; }, sh = (a, b) => Array.from({ length: 20 }, (_, i) => { const t = i / 20 * chxTau, y = Math.sin(t); return [Math.cos(t) * a * (1 - 0.18 * y), y * b]; });
          B.puff(sh(0.092, 0.37), 0.022, { b: 'chest', c: '#fff6e2', at: C, rot, nu: 26, gl: 0.7 }); for (const z of [-0.021, 0.018]) { B.puff(sh(0.06, 0.29), 0.008, { b: 'chest', c: O, at: f([0, 0.01, z]), rot, ol: 0, nu: 22, gl: 0.7 }); B.puff(sh(0.036, 0.22), 0.009, { b: 'chest', c: TE, at: f([0, 0.01, z * 1.15]), rot, ol: 0, nu: 20, gl: 0.7 }); }
          B.puff([[-0.004, 0.05], [0.004, 0.05], [0.006, -0.03], [-0.006, -0.05]], 0.03, { b: 'chest', c: O, at: f([0, -0.27, -0.045]), rot, ol: 0.4 }); }
      } },

    { k: '😎', id: 'jenson', main: 1, n: 'Jenson', tag: '型男狗爸', line: '我的狗说它要先玩。', c: ['#f2c39d', '#2b2a35', '#e58bd0'],
      bg: '#9a83d6', s: { sz: 1, ko: 'sit', leg: 0.46, hipX: 0.07, shX: 0.142, shY: 0.47, armOut: 0.2, au: 0.105, af: 0.095, bk: 0.18, scarf: [0.528, 0.096, 0], head: { c: [0, 0.2, 0.004], r: [0.204, 0.2, 0.188], p: 2.3, q: 2.15, tp: 0.02, bumps: [[0.8, -0.5, 0.5, 0.016, 0.42], [-0.8, -0.5, 0.5, 0.016, 0.42]] },
        body: [[0.17, 0.1, 0.088], [0.205, 0.138, 0.118], [0.28, 0.142, 0.12], [0.36, 0.14, 0.114], [0.44, 0.138, 0.104], [0.495, 0.11, 0.086], [0.528, 0.072, 0.066], [0.553, 0.056, 0.054]], ear: [0.1, 0.9, -0.05] },
      face: { ex: 0.34, ey: 0.1, ew: 0.09, eh: 0.135, iris: '#6b3f5a', my: 0.57, mw: 0.12, mt: 0.045, brow: '#3a3640', bw: 0.055, by: 0.115, ck: '#ff8f86', cx: 0.6, cy: 0.45, cr: 0.1,
        post(c) { // 大黑框，粉紫镜片
          for (const s of [-1, 1]) { const g = c.createLinearGradient(0, -0.14, 0, 0.36); g.addColorStop(0, 'rgba(150,110,240,.42)'); g.addColorStop(1, 'rgba(255,110,185,.46)'); const p = () => { c.beginPath(); c.roundRect(s * 0.345 - 0.235, -0.12, 0.47, 0.45, 0.13); }; p(); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(s * 0.345 - 0.15, 0.08); c.lineTo(s * 0.345 - 0.07, -0.05); c.stroke(); p(); c.strokeStyle = '#1b1822'; c.lineWidth = 0.072; c.stroke(); c.beginPath(); c.moveTo(s * 0.58, 0); c.lineTo(s * 0.92, -0.05); c.stroke(); }
          c.lineWidth = 0.06; c.beginPath(); c.moveTo(-0.115, 0.02); c.quadraticCurveTo(0, -0.045, 0.115, 0.02); c.stroke(); } },
      paint(x, k, fr) {
        const [S, K] = this.c; if (k === 'h') { x.fillStyle = S; x.fillRect(-2, -2, 4, 4); if (fr) { x.strokeStyle = 'rgba(190,115,80,.75)'; x.lineWidth = 0.035; x.beginPath(); x.moveTo(-0.045, 0.39); x.quadraticCurveTo(0, 0.43, 0.045, 0.39); x.stroke(); } return; }
        x.fillStyle = K; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#fff';
        if (fr) { // 白色印花：一个大狗掌
          x.save(); x.translate(0, -0.05); x.beginPath(); x.moveTo(0, 0.0); x.bezierCurveTo(0.14, 0.0, 0.25, 0.14, 0.2, 0.24); x.bezierCurveTo(0.16, 0.31, 0.07, 0.25, 0, 0.25); x.bezierCurveTo(-0.07, 0.25, -0.16, 0.31, -0.2, 0.24); x.bezierCurveTo(-0.25, 0.14, -0.14, 0.0, 0, 0.0); x.fill(); for (const [a, b, r] of [[-0.24, -0.02, -0.4], [-0.09, -0.13, -0.12], [0.09, -0.13, 0.12], [0.24, -0.02, 0.4]]) { x.beginPath(); x.ellipse(a, b, 0.062, 0.09, r, 0, chxTau); x.fill(); } x.restore(); }
        else { x.beginPath(); x.roundRect(-0.3, 0.3, 0.6, 0.05, 0.02); x.fill(); }
      },
      mk(B) {
        const [S, K, P1] = this.c, DK = '#37333f', SV = '#bfc3cf', S2 = '#dcdfe8', S3 = '#8d91a0', BL = '#8aa6d2', CR = '#fff0d6', TN = '#f0b877';
        B.head(); B.torso(); chxLimbs(B, { skin: S, r: 0.035, sl: [K, 0.55, 0.056, '#43414f'], hr: 0.05, lr: 0.042, pt: [BL, 0.94, 0.054, '#b7cbe9'], shoe: { c: '#eceef7', sole: '#c9ccdc', t: K, s: 1.02 } });
        B.lathe([[0.122, 0.27], [0.148, 0.225], [0.156, 0.178], [0.148, 0.172], [0.11, 0.19]], { b: 'hips', c: K, sm: 1, nv: 8, ez: 0.86 }); B.ring([0, 0.531, 0.002], 0.072, 0.012, { b: 'chest', c: '#43414f', ol: 0.4 });
        // 银链子、手表
        B.tube([[-0.066, 0.53, 0.02, 0.007], [-0.045, 0.485, 0.09, 0.007], [0, 0.435, 0.118, 0.007], [0.045, 0.485, 0.09, 0.007], [0.066, 0.53, 0.02, 0.007]], { b: 'chest', c: '#dfe4ee', nv: 12, ol: 0, keep: 1, gl: 1 }); B.ball([0, 0.42, 0.122], [0.011, 0.018, 0.007], { b: 'chest', c: '#f4f7ff', ol: 0.3, keep: 1, gl: 1 });
        { const h = B.bind[5]; B.ring([h[0], h[1] + 0.02, 0], 0.036, 0.013, { b: 'faL', c: '#1b1822', ol: 0.6, keep: 1 }); B.ball([h[0] + 0.018, h[1] + 0.02, 0.037], [0.024, 0.024, 0.011], { b: 'faL', c: '#dfe4ee', keep: 1, ol: 0.5, rot: [0, 0.4, 0], gl: 1 }); B.ball([h[0] + 0.022, h[1] + 0.02, 0.046], [0.016, 0.016, 0.006], { b: 'faL', c: '#2f3b63', ol: 0, rot: [0, 0.4, 0] }); }
        // 头发：两边黑、推短；上面银灰一束一束往前
        B.both(s => B.ball([s * 0.206, 0.702, -0.008], [0.021, 0.04, 0.03], { b: 'head', c: S }));
        B.shell(0, u => { const f = Math.max(0, Math.sin(u * chxTau)), b = Math.max(0, -Math.sin(u * chxTau)); return 0.5 + 0.15 * Math.pow(b, 0.6) - 0.13 * Math.pow(f, 0.8); }, 0.015, { c: DK, nv: 12, nu: 40 });
        B.shell(0, u => { const f = Math.sin(u * chxTau); return 0.25 + 0.1 * Math.max(0, f) + 0.03 * Math.max(0, -f) + 0.018 * Math.sin(u * 11 * chxTau); }, 0.036, { c: S3, nv: 10, nu: 44 });
        // 一束：从头顶往前，长短不一
        const lk = (u0, v0, u1, v1, r, c, up = 0.034) => B.tube([0, 0.34, 0.7, 1].map((t, i) => { const p = B.hp((chxLp(u0, u1, t) + 1) % 1, chxLp(v0, v1, t), 0.012 + up * Math.sin(Math.PI * Math.min(1, t * 0.76 + 0.16))); return [...p, r * [0.75, 1.08, 0.85, 0.12][i]]; }), { b: 'head', c, nv: 7, nu: 8, el: 0.8, gl: 0.2 });
        for (const a of [[0.42, 0.08, 0.445, 0.31, 0.04, SV], [0.37, 0.07, 0.4, 0.385, 0.042, S2], [0.33, 0.06, 0.345, 0.33, 0.04, S3], [0.29, 0.05, 0.315, 0.42, 0.043, SV], [0.24, 0.05, 0.262, 0.36, 0.042, S2], [0.2, 0.05, 0.215, 0.425, 0.043, SV], [0.16, 0.06, 0.165, 0.345, 0.04, S3], [0.12, 0.07, 0.115, 0.4, 0.042, S2], [0.08, 0.08, 0.06, 0.31, 0.04, SV]]) lk(...a);
        if (!B.lo) for (const a of [[0.55, 0.08, 0.57, 0.27, 0.046, SV], [0.65, 0.05, 0.67, 0.3, 0.046, S2], [0.76, 0.05, 0.76, 0.28, 0.046, SV], [0.86, 0.05, 0.85, 0.3, 0.046, S2], [0.95, 0.08, 0.94, 0.27, 0.046, SV]]) lk(...a, 0.024);
        for (const [x, y, z, a, b, c] of [[0.05, 0.935, 0.05, 0.05, 0.045, 0.05], [-0.04, 0.935, 0.04, -0.04, 0.055, 0.045], [0.0, 0.94, -0.03, 0.02, 0.06, 0.03], [0.08, 0.915, -0.05, 0.05, 0.04, 0.0], [-0.09, 0.91, -0.05, -0.05, 0.04, 0.0]]) B.tube([[x, y - 0.02, z, 0.034], [x + a * 0.6, y + b * 0.8, z + c * 0.5, 0.024], [x + a, y + b, z + c, 0.004]], { b: 'head', c: S2, nv: 3, nu: 6, gl: 0.2 });
        // 背包，里面的小松鼠狗探头出来
        { const o = { b: 'chest' }; B.ball([0, 0.33, -0.185], [0.135, 0.15, 0.088], { ...o, c: '#5a6fb0', p: 4.5, q: 4.5, gl: 0.2 }); B.ball([0, 0.275, -0.27], [0.092, 0.062, 0.026], { ...o, c: '#48599a', p: 4, q: 4, nu: 16, nv: 8 }); B.tube([[-0.085, 0.318, -0.289, 0.0125], [0.085, 0.318, -0.289, 0.0125]], { ...o, c: P1, nv: 1, nu: 7, ol: 0.2 }); B.ring([0.05, 0.476, -0.185], 0.082, 0.016, { ...o, c: '#48599a', ez: 0.85 });
          B.both(s => B.tube([[s * 0.085, 0.485, -0.1, 0.015], [s * 0.098, 0.505, 0.0, 0.016], [s * 0.102, 0.43, 0.092, 0.016], [s * 0.115, 0.32, 0.09, 0.015], [s * 0.128, 0.25, -0.08, 0.013]], { ...o, c: '#48599a', el: 0.45, up: [1, 0, 0], nv: 12 }));
          const D = [0.226, 0.63, -0.125], b = (p, r, c, x) => B.ball([D[0] + p[0], D[1] + p[1], D[2] + p[2]], r, { ...o, c, ...x }); B.ball([0.145, 0.54, -0.165], [0.077, 0.08, 0.066], { ...o, c: CR });
          for (const [x, y, z, r] of [[0, 0, -0.02, 0.088], [0.066, -0.03, 0, 0.05], [-0.066, -0.03, 0, 0.05], [0.036, -0.075, 0.01, 0.046], [-0.036, -0.075, 0.01, 0.046]].slice(0, B.lo ? 1 : 5)) b([x, y, z], [r, r, r * 0.9], CR, { nu: 13, nv: 9 });
          b([0, 0.018, 0.03], [0.064, 0.056, 0.05], TN, { ol: 0 }); b([0, -0.014, 0.068], [0.036, 0.028, 0.03], '#fffaf0', { ol: 0.3 }); b([0, 0.004, 0.096], [0.014, 0.01, 0.009], '#231c26', { ol: 0, keep: 1, gl: 1 }); b([0, -0.036, 0.085], [0.013, 0.016, 0.007], '#ff7f8e', { ol: 0 });
          for (const s of [-1, 1]) { b([s * 0.034, 0.026, 0.073], [0.0125, 0.0145, 0.008], '#231c26', { ol: 0, keep: 1, gl: 1 }); B.puff([[-0.026, -0.01], [0, 0.05], [0.026, -0.01]], 0.016, { ...o, c: '#dd9550', at: [D[0] + s * 0.048, D[1] + 0.07, D[2]], rot: [0, 0, -s * 0.3] }); }
          B.ball([0.165, 0.52, -0.06], [0.026, 0.02, 0.034], { ...o, c: '#fffaf0' }); }
      } },

    { k: '🎓', id: 'xuanfeng', main: 1, n: '轩丰', tag: '今天毕业', line: '花先帮我拿一下，我要拍照！', c: ['#f4c7a1', '#34323f', '#45a9e6'],
      bg: '#58b0dd', s: { sz: 1.03, koY: -0.02, ko: 'back', leg: 0.56, hipX: 0.064, shX: 0.132, shY: 0.468, armOut: 0.25, au: 0.11, af: 0.1, bk: 0.2, scarf: [0.528, 0.094, 0], head: { c: [0, 0.204, 0.004], r: [0.2, 0.2, 0.188], p: 2.2, q: 2.12, tp: 0.05, bumps: [[0.8, -0.5, 0.5, 0.016, 0.42], [-0.8, -0.5, 0.5, 0.016, 0.42]] },
        body: [[0.17, 0.1, 0.09], [0.205, 0.134, 0.115], [0.28, 0.132, 0.112], [0.36, 0.128, 0.106], [0.44, 0.13, 0.1], [0.495, 0.106, 0.084], [0.528, 0.068, 0.064], [0.553, 0.052, 0.05]], ear: [0.17, 0.985, -0.02] },
      face: { ex: 0.32, ey: 0.1, ew: 0.088, eh: 0.13, iris: '#5a3a2c', my: 0.49, mw: 0.18, mt: 0.05, brow: '#26232e', bw: 0.055, by: 0.05, ck: '#ff8f7a', cx: 0.56, cy: 0.35, cr: 0.12 },
      paint(x, k, fr) {
        const [S, K] = this.c; if (k === 'h') { x.fillStyle = S; x.fillRect(-2, -2, 4, 4); if (fr) { x.strokeStyle = 'rgba(195,120,80,.75)'; x.lineWidth = 0.035; x.beginPath(); x.moveTo(-0.045, 0.3); x.quadraticCurveTo(0, 0.345, 0.045, 0.3); x.stroke(); } return; }
        x.fillStyle = K; x.fillRect(-2, -2, 4, 4); if (fr) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-0.2, -1); x.lineTo(0.2, -1); x.lineTo(0.17, -0.45); x.lineTo(0.07, 0.75); x.lineTo(-0.07, 0.75); x.lineTo(-0.17, -0.45); x.fill(); x.strokeStyle = '#4c495b'; x.lineWidth = 0.035; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 0.2, -0.7); x.lineTo(s * 0.075, 0.75); x.stroke(); } }
      },
      mk(B) {
        const [S, K, BL] = this.c, HR = '#25222d', H2 = '#3b3746', G2 = '#4c495b', OR = '#ff7a3c', GO = '#ffcf4d';
        B.head(); B.torso(); chxLimbs(B, { skin: S, r: 0.031, sl: [K, 0.84, 0.069, BL], hr: 0.047, lr: 0.036, pt: ['#3b3948', 0.95, 0.047], shoe: { c: '#2a2833', sole: '#191720', gl: 0.9 } });
        B.both((s, L) => { const h = B.bind[s > 0 ? 5 : 8]; B.ring([h[0], h[1] + 0.022, 0], 0.036, 0.011, { b: 'fa' + L, c: '#fff', ol: 0.4 }); });
        // 毕业袍：长到小腿，会摆
        const cw = (x, y) => { const l = chxSS(-0.05, 0.05, x), k = chxSS(0.24, 0.13, y) * 0.55; return [['hips', 1 - k], ['thL', k * l], ['thR', k * (1 - l)]]; };
        B.lathe([[0.125, 0.29], [0.146, 0.235], [0.168, 0.17], [0.19, 0.108], [0.18, 0.101], [0.13, 0.13]], { c: K, sm: 1, nv: 13, wavn: 26, wf: cw, ez: 0.88, wav: (a, v) => Math.sin(a * 11) * 0.03 * chxSS(0.15, 0.7, v) }); B.ring([0, 0.112, 0], 0.183, 0.0085, { c: G2, wf: cw, ez: 0.88, keep: 1, ol: 0 });
        // 蓝色披肩领（橘色边）、白领子、黑领带
        B.both(s => { const o = { wf: B.wBody, el: 0.35, up: [1, 0, 0], nv: 11 }; B.tube([[s * 0.03, 0.548, -0.085, 0.022], [s * 0.082, 0.535, 0.0, 0.026], [s * 0.074, 0.47, 0.088, 0.026], [s * 0.05, 0.38, 0.118, 0.022], [s * 0.022, 0.305, 0.122, 0.01]], { ...o, c: BL }); B.tube([[s * 0.075, 0.548, 0.02, 0.008], [s * 0.052, 0.475, 0.1, 0.008], [s * 0.03, 0.385, 0.13, 0.008], [s * 0.01, 0.31, 0.127, 0.005]], { ...o, el: 1, c: OR, ol: 0, keep: 0 }); B.puff([[0.004, 0], [0.046, 0.028], [0.066, -0.006], [0.03, -0.044]].map(p => [p[0] * s, p[1]]), 0.01, { b: 'chest', c: '#fff', at: [0, 0.518, 0.074], rot: [-0.5, s * 0.35, 0] }); });
        B.puff([[-0.018, 0.015], [0.018, 0.015], [0.012, -0.016], [-0.012, -0.016]], 0.012, { b: 'chest', c: '#25222d', at: [0, 0.488, 0.096], ol: 0.4 }); B.tube([[0, 0.475, 0.1, 0.011], [0, 0.42, 0.116, 0.018], [0, 0.35, 0.124, 0.02], [0, 0.315, 0.122, 0.005]], { b: 'chest', c: '#25222d', el: 0.35, up: [1, 0, 0], nv: 8 });
        B.ball([0, 0.455, -0.1], [0.1, 0.075, 0.03], { b: 'chest', c: BL, p: 2.6, rot: [0.12, 0, 0] }); B.ball([0, 0.46, -0.118], [0.066, 0.045, 0.02], { b: 'chest', c: K, rot: [0.12, 0, 0], ol: 0.4 });
        // 直直的黑浏海
        B.both(s => B.ball([s * 0.202, 0.704, -0.006], [0.02, 0.038, 0.029], { b: 'head', c: S }));
        B.shell(0, u => { const f = Math.max(0, Math.sin(u * chxTau)), k = Math.pow(Math.abs(Math.cos(u * chxTau)), 8); return 0.64 - 0.2 * Math.pow(f, 0.45) - 0.12 * k + (f > 0.25 ? 0.022 * Math.abs(Math.sin(u * 13 * chxTau / 2)) : 0); }, u => 0.03 + 0.005 * Math.abs(Math.sin(u * 13 * chxTau / 2)), { c: HR, nv: 14, nu: 60, gl: 0.08 });
        for (const [u, v, r] of [[0.4, 0.44, 0.03], [0.345, 0.465, 0.03], [0.29, 0.45, 0.032], [0.235, 0.47, 0.032], [0.18, 0.45, 0.032], [0.125, 0.46, 0.03]]) B.tube([[...B.hp(u + 0.012, 0.2, 0.022), r * 0.8], [...B.hp(u + 0.006, 0.34, 0.03), r], [...B.hp(u, v, 0.018), r * 0.28]], { b: 'head', c: u > 0.22 && u < 0.3 ? H2 : HR, nv: 6, nu: 10, el: 0.6, gl: 0.08 });
        // 四方帽 + 流苏（会晃）
        { const rot = [-0.13, 0.5, 0], C = [0, 0.972, -0.03]; B.shell(0, u => 0.32 - 0.03 * Math.sin(u * chxTau), 0.05, { c: '#3c3a49', nv: 8, pw: 5 }); B.ball(C, [0.215, 0.013, 0.215], { b: 'head', c: '#3c3a49', p: 6, q: 9, rot, nu: B.lo ? 24 : 32, nv: B.lo ? 6 : 8 }); const q = chxQe(...rot), e = chxQv(q, [0.17, 0.014, 0.17]).map((v, i) => v + C[i]), t0 = chxQv(q, [0, 0.016, 0]).map((v, i) => v + C[i]); B.ball(t0, [0.018, 0.012, 0.018], { b: 'head', c: GO, ol: 0.4, keep: 1 });
          B.tube([[...t0, 0.0065], [(t0[0] + e[0]) / 2, (t0[1] + e[1]) / 2 + 0.006, (t0[2] + e[2]) / 2, 0.0065], [...e, 0.0065]], { b: 'head', c: GO, nv: 3, ol: 0, keep: 1 }); B.tube([[...e, 0.008], [e[0] + 0.006, e[1] - 0.05, e[2] + 0.004, 0.008]], { b: 'eL', c: GO, nv: 2, ol: 0, keep: 1 }); B.tube([[e[0] + 0.006, e[1] - 0.05, e[2] + 0.004, 0.013], [e[0] + 0.008, e[1] - 0.125, e[2] + 0.006, 0.021]], { b: 'eL', c: GO, nv: 2, flat: 1, keep: 1 }); B.ball([e[0] + 0.006, e[1] - 0.052, e[2] + 0.004], [0.017, 0.012, 0.017], { b: 'eL', c: OR, ol: 0, keep: 1 }); }
        // 背后一束花，里面坐着小熊
        { const rot = [0.08, 0, 0.55], C = [-0.115, 0.44, -0.2], Z = 1.22, q = chxQe(...rot), f = p => { const v = chxQv(q, p.map(a => a * Z)); return [v[0] + C[0], v[1] + C[1], v[2] + C[2]]; }, o = { b: 'chest' }, ba = (p, r, c, x) => B.ball(f(p), Array.isArray(r) ? r : [r, r, r], { ...o, c, ...x });
          B.lathe([[0, -0.2], [0.03, -0.195], [0.034, -0.12], [0.075, 0.03], [0.142, 0.16], [0.128, 0.165], [0.06, 0.05]].map(p => [p[0] * Z, p[1] * Z]), { ...o, c: '#5d86e0', at: C, rot, wavn: 18, nu: 22, wav: (a, v) => Math.sin(a * 6) * 0.07 * chxSS(0.45, 0.8, v), ez: 0.8 }); B.lathe([[0.09, 0.05], [0.15, 0.125], [0.142, 0.132], [0.09, 0.07]].map(p => [p[0] * Z, p[1] * Z]), { ...o, c: '#fff3dc', at: C, rot, ez: 0.8, wavn: 18, wav: a => Math.sin(a * 6 + 2) * 0.05 }); B.ring(f([0, -0.105, 0]), 0.044, 0.016, { ...o, c: '#fff3dc', rot });
          for (const [x, y, z, r, c] of [[-0.09, 0.175, 0.03, 0.046, '#ffb52e'], [-0.05, 0.2, -0.05, 0.05, '#ff9fb8'], [0.1, 0.17, 0.02, 0.048, '#fff8ec'], [0.055, 0.195, -0.055, 0.046, '#ffb52e'], [-0.03, 0.185, 0.06, 0.042, '#fff8ec'], [0.06, 0.185, 0.055, 0.042, '#ff9fb8']].slice(0, B.lo ? 5 : 6)) { ba([x, y, z], [r * Z, r * 0.85 * Z, r * Z], c, { nu: 12, nv: 8 }); if (!B.lo) ba([x, y + r * 0.62, z + r * 0.3], [r * 0.55, r * 0.4, r * 0.55], c === '#ffb52e' ? '#e8842a' : '#ffd86b', { ol: 0, nu: 10, nv: 6 }); }
          for (const [x, y, z, r] of [[-0.135, 0.17, -0.01, 0.7], [0.14, 0.175, -0.02, -0.7]]) B.puff([[-0.026, -0.04], [0, 0.07], [0.026, -0.04]], 0.008, { ...o, c: '#5fb35a', at: f([x, y, z]), rot: [0.08, 0, 0.55 + r] });
          const E = f([0, 0.25, 0.01]), b2 = (p, r, c, x) => B.ball([E[0] + p[0] * Z, E[1] + p[1] * Z, E[2] + p[2] * Z], r.map(a => a * Z), { ...o, c, ...x }); b2([0.0, -0.06, 0], [0.045, 0.05, 0.042], '#d9995c'); b2([0, 0.008, 0], [0.06, 0.055, 0.052], '#d9995c'); b2([0, -0.008, 0.046], [0.028, 0.022, 0.016], '#fff0d6', { ol: 0.3 }); b2([0, 0.002, 0.061], [0.01, 0.008, 0.006], '#3a2622', { ol: 0, keep: 1 }); for (const s of [-1, 1]) { b2([s * 0.048, 0.05, -0.004], [0.022, 0.022, 0.015], '#d9995c'); b2([s * 0.024, 0.016, 0.047], [0.008, 0.0095, 0.006], '#3a2622', { ol: 0, keep: 1 }); } }
      } },

    { k: '🐈', id: 'junshi', main: 1, n: '军师', tag: '出主意的黑猫', line: '先想三步，再走一步。', c: ['#3b3854', '#a63a55', '#ffc638'],
      bg: '#6a55a8', s: { sz: 0.94, ko: 'sit', leg: 0.2, hipX: 0.062, shX: 0.128, shY: 0.45, armOut: 0.18, au: 0.095, af: 0.085, bk: 0.12, head: { c: [0, 0.192, 0.012], r: [0.232, 0.186, 0.196], p: 2.2, q: 2.15, tp: -0.05, bumps: [[0.95, -0.42, 0.35, 0.032, 0.42], [-0.95, -0.42, 0.35, 0.032, 0.42], [0, -0.4, 1, 0.03, 0.3]] }, nkY: 0.515,
        body: [[0.15, 0.1, 0.092], [0.195, 0.142, 0.128], [0.27, 0.142, 0.126, 0.004], [0.35, 0.13, 0.114, 0.004], [0.42, 0.122, 0.104], [0.48, 0.1, 0.086], [0.515, 0.076, 0.07], [0.54, 0.06, 0.058]], ear: [0.15, 0.87, -0.01], tail: [[0, 0.22, -0.12], [-0.14, 0.21, -0.23], [-0.3, 0.32, -0.18]] },
      face: { ex: 0.37, ey: 0.06, ew: 0.075, eh: 0.15, iris: '#4a2c10', my: 0.52, mw: 0.12, mt: 0.045, wm: 1, mc: '#f6ead2', brow: '#f6ead2', bw: 0.07, by: 0.13, bl: 0.14, ck: null,
        pre(c, m) { if (!['happy', 'hurt', 'ko', 'wow', 'scared'].includes(m)) for (const s of [-1, 1]) { const g = c.createLinearGradient(0, -0.16, 0, 0.27); g.addColorStop(0, '#f39a1c'); g.addColorStop(0.55, '#ffcf3a'); g.addColorStop(1, '#fff0a0'); c.fillStyle = g; c.beginPath(); c.ellipse(s * 0.37, 0.06, 0.17, 0.195, 0, 0, chxTau); c.fill(); c.lineWidth = 0.035; c.strokeStyle = '#17142a'; c.stroke(); } else if (m === 'happy' || m === 'hurt' || m === 'ko') { c.fillStyle = '#ffcf3a'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.37, 0.06, 0.18, 0.17, 0, 0, chxTau); c.fill(); } } },
        post(c) { c.lineWidth = 0.022; c.strokeStyle = 'rgba(246,234,210,.8)'; for (const s of [-1, 1]) for (const y of [0, 0.09]) { c.beginPath(); c.moveTo(s * 0.6, 0.47 + y); c.lineTo(s * 0.9, 0.42 + y * 1.8); c.stroke(); } } },
      paint(x, k, fr) {
        const [K, R] = this.c; if (k === 'h') { x.fillStyle = K; x.fillRect(-2, -2, 4, 4); if (fr) { x.fillStyle = '#5b5780'; x.beginPath(); x.ellipse(0, 0.52, 0.3, 0.22, 0, 0, chxTau); x.fill(); } return; }
        x.fillStyle = '#f4e8cf'; x.fillRect(-2, -2, 4, 4); if (fr) { x.strokeStyle = '#2f8f86'; x.lineWidth = 0.07; x.beginPath(); x.moveTo(-0.3, -0.8); x.lineTo(0.16, 0.22); x.stroke(); x.beginPath(); x.moveTo(0.3, -0.8); x.lineTo(0.02, -0.16); x.stroke(); }
      },
      mk(B) {
        const [K, R, GO] = this.c, CR = '#f4e8cf', JD = '#2f8f86', DR = '#7d2741';
        B.head({ gl: 0 }); B.torso(); chxLimbs(B, { skin: K, sl: [CR, 0.86, 0.05, JD], r: 0.032, hr: 0.047, lr: 0.038, pt: ['#3a4a70', 0.8, 0.05], shoe: { c: '#2c3350', sole: CR, s: 0.96 } });
        // 长衫下摆 + 玉色腰带
        const cw = (x, y) => { const l = chxSS(-0.05, 0.05, x), k = chxSS(0.24, 0.13, y) * 0.5; return [['hips', 1 - k], ['thL', k * l], ['thR', k * (1 - l)]]; };
        B.lathe([[0.132, 0.27], [0.15, 0.215], [0.17, 0.155], [0.178, 0.12], [0.168, 0.113], [0.13, 0.135]], { c: CR, sm: 1, nv: 11, wavn: 20, wf: cw, ez: 0.92, wav: (a, v) => Math.sin(a * 8) * 0.025 * chxSS(0.2, 0.7, v) }); B.ring([0, 0.125, 0], 0.172, 0.009, { c: JD, wf: cw, ez: 0.92, keep: 1, ol: 0 }); B.wrap(0.262, 0.308, 0.016, { c: JD, pw: 5 }); B.tube([[0.03, 0.28, 0.145, 0.013], [0.04, 0.22, 0.162, 0.013], [0.045, 0.165, 0.17, 0.016]], { c: JD, el: 0.4, up: [1, 0, 0], wf: cw, nv: 5 }); B.ball([0.028, 0.286, 0.146], [0.02, 0.018, 0.013], { b: 'hips', c: '#247268' });
        // 短披风：肩膀盖到手肘上面，立领；胸前一块长方形的玉扣（不是圆牌）
        B.lathe([[0.082, 0.53], [0.132, 0.495], [0.168, 0.44], [0.186, 0.375], [0.176, 0.368], [0.13, 0.42]], { b: 'chest', c: R, sm: 1, nv: 11, wavn: 22, ez: 0.84, wav: (a, v) => (Math.sin(a * 7) * 0.03 - 0.16 * Math.pow(Math.max(0, Math.sin(a)), 8)) * chxSS(0.35, 0.8, v) }); B.ring([0, 0.381, 0], 0.181, 0.01, { b: 'chest', c: GO, ez: 0.84, ol: 0.2, a0: 0.31, a1: 1.19 });
        B.lathe([[0.076, 0.515], [0.098, 0.535], [0.118, 0.575], [0.108, 0.58], [0.08, 0.545]], { b: 'chest', c: DR, sm: 1, nv: 8, ez: 0.92 }); B.ball([0, 0.497, 0.106], [0.036, 0.017, 0.012], { b: 'chest', c: '#7fd6bf', p: 5, q: 4, gl: 1, ol: 0.5 }); B.both(s => B.tube([[s * 0.014, 0.488, 0.108, 0.006], [s * 0.02, 0.44, 0.122, 0.006], [s * 0.022, 0.41, 0.126, 0.012]], { b: 'chest', c: '#7fd6bf', nv: 4, ol: 0, keep: 1 }));
        // 耳朵、书生小方帽（后面两条带子）、下巴一小撮白须
        B.both((s, L) => { const sh = [[-0.068, -0.01], [-0.05, 0.075], [0.004, 0.14], [0.05, 0.075], [0.068, -0.01]].map(p => [p[0] * s, p[1]]); B.puff(sh, 0.03, { b: 'e' + L, c: K, at: [s * 0.155, 0.878, 0.005], rot: [-0.05, s * 0.2, -s * 0.33], gl: 0.25 }); B.puff(sh.map(p => [p[0] * 0.55, p[1] * 0.6 + 0.008]), 0.012, { b: 'e' + L, c: '#e79aa6', at: [s * 0.158, 0.88, 0.03], rot: [-0.05, s * 0.2, -s * 0.33], ol: 0 }); });
        B.ball([0, 0.915, -0.015], [0.092, 0.062, 0.082], { b: 'head', c: JD, p: 5, q: 4, rot: [-0.1, 0, 0] }); B.ball([0, 0.878, -0.012], [0.099, 0.02, 0.089], { b: 'head', c: CR, p: 5, q: 4, rot: [-0.1, 0, 0] }); B.ball([0, 0.918, 0.07], [0.018, 0.024, 0.01], { b: 'head', c: '#7fd6bf', p: 4, q: 4, gl: 1, ol: 0.4 }); B.both(s => B.tube([[s * 0.03, 0.89, -0.095, 0.018], [s * 0.055, 0.82, -0.19, 0.02], [s * 0.075, 0.7, -0.23, 0.021], [s * 0.085, 0.62, -0.225, 0.012]], { b: 'head', c: JD, el: 0.3, up: [1, 0, 0], nv: 9 }));
        { const p = B.hp(0.25, 0.575); B.puff([[-0.022, 0.009], [0.022, 0.009], [0, -0.016]], 0.012, { b: 'head', c: '#ff9fae', at: [0, p[1], p[2] + 0.003], gl: 1, ol: 0.2 }); const h = B.hp(0.25, 0.84); B.tube([[0, h[1] + 0.022, h[2] - 0.02, 0.034], [0, h[1] - 0.008, h[2] + 0.002, 0.03], [0.004, h[1] - 0.046, h[2] + 0.014, 0.005]], { b: 'head', c: CR, nv: 5, el: 0.6, up: [1, 0, 0] }); }
        // 尾巴自己拿着羽毛扇
        const tw = (x, y) => { const t = chxSS(0.03, 0.12, -x), u = chxSS(0.22, 0.34, y); return u > 0 ? [['t2', 1 - u], ['t3', u]] : [['t1', 1 - t], ['t2', t]]; }; B.tube([[0, 0.22, -0.11, 0.024], [-0.08, 0.19, -0.2, 0.026], [-0.2, 0.2, -0.22, 0.027], [-0.3, 0.29, -0.19, 0.026], [-0.31, 0.4, -0.16, 0.024], [-0.275, 0.45, -0.135, 0.018]], { c: K, nv: 18, wf: tw, gl: 0.25 });
        { const C = [-0.3, 0.42, -0.125], o = { b: 't3' }, la = B.lo ? 5 : 7; B.tube([[C[0] + 0.012, C[1] - 0.075, C[2], 0.011], [C[0] - 0.012, C[1] + 0.075, C[2], 0.012]], { ...o, c: '#8a5a34', nv: 1, keep: 1 }); for (let i = 0; i < la; i++) { const a = (i / (la - 1) - 0.5) * 1.95 - 0.42, w = B.lo ? 2 : 1.5, l = 0.27 + 0.04 * Math.cos(a + 0.42), z = (i % 2 ? 0.006 : -0.004), at = [C[0] - 0.012, C[1] + 0.05, C[2] + z]; B.puff([[-0.012 * w, 0.03], [-0.032 * w, l * 0.6], [-0.026 * w, l * 0.86], [0, l], [0.026 * w, l * 0.86], [0.032 * w, l * 0.6], [0.012 * w, 0.03]], 0.008, { ...o, c: '#fffaf0', at, rot: [0, 0, -a], ol: 0.5, nu: 12 }); B.puff([[-0.024 * w, l * 0.84], [0, l * 0.995], [0.024 * w, l * 0.84], [0, l * 0.76]], 0.01, { ...o, c: '#5b5780', at, rot: [0, 0, -a], ol: 0, nu: 8 }); }
          B.ball([C[0] - 0.012, C[1] + 0.075, C[2] + 0.006], [0.036, 0.028, 0.018], { ...o, c: R }); B.ball([C[0] - 0.012, C[1] + 0.078, C[2] + 0.022], [0.012, 0.012, 0.008], { ...o, c: GO, ol: 0, keep: 1 }); }
      } },
  ];

  // ───────── 找人物 ─────────
  // 旧的 30 个 emoji 全部认得（存着的选择不会坏）
  const CHX_OLD = { fox: '🦊🐶', panda: '🐼🐨🐷', frog: '🐸', lion: '🦁🐵', tiger: '🐯🦸', octo: '🐙👽', can: '🤖', ghost: '👻', cat: '🐱', bunny: '🐰🦄', durian: '🐲🦖🐔', ninja: '🥷🦈', granny: '🧙🐝', uncle: '🤠🎅', ot: '🧟🧛', boba: '👸🐧' };
  const chxKey = {}; CHX.forEach(d => { for (const e of CHX_OLD[d.id] || '') chxKey[e] = d; }); CHX.forEach(d => { chxKey[d.k] = d; chxKey[d.id] = d; });
  const CHX_BOT = CHX.filter(d => !d.main); // 电脑、认不出的人只会是这 16 个，不会是主角（真人朋友）
  const CHX_TEAM = ['#ff4d4d', '#3d8bff'];
  const chxHash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  // who = 玩家 id / 电脑 id / emoji / 人物 id / 人物本身。一定有回传。电脑：每台机算出来都一样，先挑房里没人用的
  let chxBotSig = '', chxBotMap = {};
  const chxBots = ps => { const sig = ps.map(p => p.id + (p.ch || '')).join(); if (sig === chxBotSig) return chxBotMap; const n = CHX.map(() => 0), m = {}; ps.forEach(p => { const d = chxKey[p.ch]; if (d) n[CHX.indexOf(d)] += 100; }); ps.forEach(p => { if (chxKey[p.ch]) return; const N = CHX_BOT.length, h = chxHash(p.id) % N, lo = Math.min(...n.slice(0, N)); for (let i = 0; i < N; i++) { const j = (h + i) % N; if (n[j] === lo) { n[j]++; m[p.id] = CHX[j]; break; } } }); chxBotSig = sig; return (chxBotMap = m); };
  function chxOf(who) {
    if (who && who.mk) return who; if (who && who.id) who = who.id;
    if (typeof who === 'string' && Object.prototype.hasOwnProperty.call(chxKey, who)) return chxKey[who];
    const ps = typeof P === 'function' ? P() || [] : [], p = ps.find(x => x.id === who); if (p) return chxKey[p.ch] || chxBots(ps)[who] || CHX[0];
    return CHX_BOT[chxHash(who == null ? '' : who) % CHX_BOT.length];
  }
  // 模型资料（不用 three）：每个人物、每种精细度只算一次
  const chxDat = {};
  const chxData = (d, lod) => { const k = d.id + lod; if (chxDat[k]) return chxDat[k]; const B = chxBuild(d, lod); d.mk(B); const o = B.out(); o.hp = B.hp; return (chxDat[k] = o); };

  // ───────── 省三角形 ─────────
  // 从「远的」那一版（lod 1）一点一点合并最不起眼的点，出三份：近身以外平常玩的距离（身体 + 比较粗的外线）、很远的。点的资料不变，只换「哪三个点连一起」
  const chxSimp = (D, cut) => { // cut：[[剩几个三角形, 比这个小的零件先丢掉], ...]，从多到少。回传每一份的三角形
    const nV = D.P.length / 3, P = D.P, key = new Map(), pid = new Int32Array(nV), I = D.I, C = D.C, U = D.U, J = D.J, W = D.W, Nn = D.N, Fc = D.F; let nP = 0; const PX = new Float64Array(nV * 3);
    for (let i = 0; i < nV; i++) { const k = (Math.round(P[i * 3] * 5e3) + 9e3) * 4e8 + (Math.round(P[i * 3 + 1] * 5e3) + 9e3) * 2e4 + Math.round(P[i * 3 + 2] * 5e3) + 9e3; let p = key.get(k); if (p == null) { p = nP++; key.set(k, p); PX[p * 3] = P[i * 3]; PX[p * 3 + 1] = P[i * 3 + 1]; PX[p * 3 + 2] = P[i * 3 + 2]; } pid[i] = p; }
    const T = new Int32Array(I.length), par = new Int32Array(nP), adj = [], Q = new Float64Array(nP * 10), area = new Float64Array(nP); let nT = 0; for (let i = 0; i < nP; i++) { par[i] = i; adj.push([]); } const root = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let t = 0; t < I.length; t += 3) { const a = pid[I[t]], b = pid[I[t + 1]], c = pid[I[t + 2]]; if (a === b || b === c || a === c) continue; T[nT * 3] = I[t]; T[nT * 3 + 1] = I[t + 1]; T[nT * 3 + 2] = I[t + 2]; adj[a].push(nT); adj[b].push(nT); adj[c].push(nT); nT++; par[root(a)] = root(b); par[root(b)] = root(c); }
    const imp = new Float64Array(nP).fill(1); let hz = -9; for (let i = 0; i < nV; i++) if (Fc && Fc[i] && P[i * 3 + 2] > hz) hz = P[i * 3 + 2]; if (hz > -9) for (let i = 0; i < nV; i++) if (J[i * 4] === 2 && P[i * 3 + 2] > hz - 0.07) imp[pid[i]] = 4; // 脸前面的鼻子、胡子、嘴巴最后才省
    const live = new Uint8Array(nT).fill(1); let left = nT; const box = new Map(), size = new Map(); for (let i = 0; i < nP; i++) { const r = root(i); let b = box.get(r); if (!b) box.set(r, (b = [9, -9, 9, -9, 9, -9])); for (let k = 0; k < 3; k++) { const v = PX[i * 3 + k]; if (v < b[k * 2]) b[k * 2] = v; if (v > b[k * 2 + 1]) b[k * 2 + 1] = v; } }
    for (const [r, b] of box) size.set(r, [b[1] - b[0], b[3] - b[2], b[5] - b[4]].sort((x, y) => x - y)[1]);
    const nn = new Float64Array(3), nor = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ax = PX[a], ay = PX[a + 1], az = PX[a + 2], ux = PX[b] - ax, uy = PX[b + 1] - ay, uz = PX[b + 2] - az, vx = PX[c] - ax, vy = PX[c + 1] - ay, vz = PX[c + 2] - az; nn[0] = uy * vz - uz * vy; nn[1] = uz * vx - ux * vz; nn[2] = ux * vy - uy * vx; };
    const plane = (p, x, y, z, d, w) => { const k = p * 10; Q[k] += w * x * x; Q[k + 1] += w * x * y; Q[k + 2] += w * x * z; Q[k + 3] += w * x * d; Q[k + 4] += w * y * y; Q[k + 5] += w * y * z; Q[k + 6] += w * y * d; Q[k + 7] += w * z * z; Q[k + 8] += w * z * d; Q[k + 9] += w * d * d; }, ed = new Map();
    for (let t = 0; t < nT; t++) { const a = pid[T[t * 3]], b = pid[T[t * 3 + 1]], c = pid[T[t * 3 + 2]]; nor(a, b, c); const l = Math.hypot(nn[0], nn[1], nn[2]) || 1e-12, x = nn[0] / l, y = nn[1] / l, z = nn[2] / l, d = -(x * PX[a * 3] + y * PX[a * 3 + 1] + z * PX[a * 3 + 2]); for (const p of [a, b, c]) { plane(p, x, y, z, d, l / 6); area[p] += l / 6; } for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = p < q ? p * nP + q : q * nP + p; ed.set(k, (ed.get(k) || 0) + 1); } }
    for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) { const a = pid[T[t * 3 + k]], b = pid[T[t * 3 + (k + 1) % 3]]; if (ed.get(a < b ? a * nP + b : b * nP + a) !== 1) continue; nor(pid[T[t * 3]], pid[T[t * 3 + 1]], pid[T[t * 3 + 2]]); const e = [0, 1, 2].map(i => PX[b * 3 + i] - PX[a * 3 + i]), m = chxN3(chxX(e, nn)), w = (e[0] * e[0] + e[1] * e[1] + e[2] * e[2]) * 2, d = -(m[0] * PX[a * 3] + m[1] * PX[a * 3 + 1] + m[2] * PX[a * 3 + 2]); plane(a, ...m, d, w); plane(b, ...m, d, w); } // 开口的边不要缩
    const mis = (a, b) => { // 两个点换过去差多少：颜色、贴图、骨头、脸
      const a3 = a * 3, b3 = b * 3, a4 = a * 4, b4 = b * 4, r = C[a3] - C[b3], g = C[a3 + 1] - C[b3 + 1], e = C[a3 + 2] - C[b3 + 2], u = (U[a * 2] - U[b * 2]) * 2, v = (U[a * 2 + 1] - U[b * 2 + 1]) * 2, x = P[a3] - P[b3], y = P[a3 + 1] - P[b3 + 1], z = P[a3 + 2] - P[b3 + 2]; let s = (r * r + g * g + e * e) * 0.006;
      const uv = Math.sqrt(u * u + v * v) - 4 * Math.sqrt(x * x + y * y + z * z); if (uv > 0) s += uv * uv * 0.02; let w = 0; for (let i = 0; i < 2; i++) { const wa = W[a4 + i]; if (wa <= 0.01) continue; let q = 0; for (let j = 0; j < 4; j++) if (J[b4 + j] === J[a4 + i]) q += W[b4 + j]; w += Math.abs(wa - q); } s += w * w * 0.0006; if (Fc && Fc[a] !== Fc[b]) s += 0.004; return s + (1 - Nn[a3] * Nn[b3] - Nn[a3 + 1] * Nn[b3 + 1] - Nn[a3 + 2] * Nn[b3 + 2]) * 1e-5; };
    const eva = (a, b) => { const x = PX[b * 3], y = PX[b * 3 + 1], z = PX[b * 3 + 2], i = a * 10, j = b * 10, q = k => Q[i + k] + Q[j + k]; return Math.max(0, q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9)); };
    const best = new Int32Array(nP).fill(-1), cost = new Float64Array(nP).fill(Infinity), NB = [[], []], nb = (p, k) => { const s = NB[k]; s.length = 0; for (const t of adj[p]) for (let i = t * 3; i < t * 3 + 3; i++) { const q = pid[T[i]]; if (q !== p && !s.includes(q)) s.push(q); } return s; };
    const wp = [], wq = [], wm = [], swap = (p, q) => { // p 的每一种点（颜色、贴图不同）换成 q 的哪一种
      wp.length = wq.length = wm.length = 0; for (const t of adj[q]) for (let i = t * 3; i < t * 3 + 3; i++) if (pid[T[i]] === q && !wq.includes(T[i])) wq.push(T[i]); let m = 0;
      for (const t of adj[p]) for (let i = t * 3; i < t * 3 + 3; i++) { const v = T[i]; if (pid[v] !== p || wp.includes(v)) continue; let b = wq[0], c = Infinity; for (const j of wq) { const s = mis(v, j); if (s < c) { c = s; b = j; } } wp.push(v); wm.push(b); if (c > m) m = c; } return m; };
    const okay = (p, q, np) => { const nq = nb(q, 1); let sh = 0; for (const x of np) if (nq.includes(x)) sh++; if (sh > 2) return false; for (const t of adj[p]) { let a = pid[T[t * 3]], b = pid[T[t * 3 + 1]], c = pid[T[t * 3 + 2]]; if (a === q || b === q || c === q) continue; nor(a, b, c); const x = nn[0], y = nn[1], z = nn[2]; if (a === p) a = q; else if (b === p) b = q; else c = q; nor(a, b, c); const l = Math.hypot(nn[0], nn[1], nn[2]); if (l < 1e-9 || x * nn[0] + y * nn[1] + z * nn[2] < 0.35 * l * Math.sqrt(x * x + y * y + z * z)) return false; } return true; };
    const tryE = (p, q, np) => { const e = eva(p, q); if (e * imp[p] >= cost[p]) return; const c = (e + swap(p, q) * area[p]) * imp[p]; if (c < cost[p] && okay(p, q, np)) { cost[p] = c; best[p] = q; } }, find = p => { best[p] = -1; cost[p] = Infinity; if (!adj[p].length) return; const np = nb(p, 0); for (const q of np) tryE(p, q, np); };
    const kill = t => { for (let i = t * 3; i < t * 3 + 3; i++) { const a = adj[pid[T[i]]], k = a.indexOf(t); if (k >= 0) { a[k] = a[a.length - 1]; a.pop(); } } live[t] = 0; left--; }, out = []; let first = 1;
    for (const [want, small] of cut) {
      for (let t = 0; t < nT; t++) { if (!live[t]) continue; const p = pid[T[t * 3]]; if (size.get(root(p)) < (imp[p] > 1 ? small * 0.4 : small)) kill(t); }
      if (first) { for (let p = 0; p < nP; p++) find(p); first = 0; }
      while (left > want) {
        let p = -1, c = Infinity; for (let i = 0; i < nP; i++) if (cost[i] < c) { c = cost[i]; p = i; } if (p < 0) break; const q = best[p]; if (!adj[p].length || !adj[q].length) { find(p); continue; } if (!okay(p, q, nb(p, 0))) { const was = cost[p]; find(p); if (best[p] === q && cost[p] === was) cost[p] = Infinity; continue; }
        swap(p, q); for (const t of adj[p].slice()) { const i = t * 3; if (pid[T[i]] === q || pid[T[i + 1]] === q || pid[T[i + 2]] === q) { kill(t); continue; } for (let k = i; k < i + 3; k++) if (pid[T[k]] === p) T[k] = wm[wp.indexOf(T[k])]; adj[q].push(t); } adj[p].length = 0; cost[p] = Infinity; best[p] = -1; for (let k = 0; k < 10; k++) Q[q * 10 + k] += Q[p * 10 + k]; area[q] += area[p];
        find(q); for (const x of nb(q, 0).slice()) { if (best[x] === p || best[x] === q) find(x); else tryE(x, q, nb(x, 0)); }
      }
      const r = []; for (let t = 0; t < nT; t++) if (live[t]) r.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); out.push(r);
    }
    return out;
  };
  // 一个人一次画完的网格：身体 + 围巾 +（外线：同样的点再来一份，面反过来）。l：-1 特写 0 近 1 中 2 平常玩的距离 3 很远。kd = [有没有脸, 光泽, 外线?, 围巾?]，X = 外线多粗
  const chxLow = (d, sc) => { const k = d.id + 'low' + (sc ? 's' : ''); if (chxDat[k]) return chxDat[k]; const D = sc ? chxScarfD(d, 1) : chxData(d, 1); if (!sc) chxFaceOn(d, 1); return (chxDat[k] = chxSimp(D, sc ? [[56, 0], [34, 0], [24, 0]] : [[740, 0.024], [380, 0.045], [330, 0.05]])); };
  const chxFaceOn = (d, l) => { // 哪些点在脸那一片下面（那里会贴上表情）
    const D = chxData(d, l); if (D.F) return D.F; const f = chxFaceData(d, l), n = D.P.length / 3, F = new Uint8Array(n), up = D.bind[2][1];
    for (let i = 0; i < n; i++) { if (D.J[i * 4] !== 2 || D.W[i * 4] < 0.99 || D.N[i * 3 + 2] < -0.25) continue; const x = D.P[i * 3], y = D.P[i * 3 + 1] - up, z = D.P[i * 3 + 2]; let hit = 0; for (const e of d.face.dome || []) for (const q of [-1, 1]) if (Math.abs(Math.hypot(x - (d.s.head.c[0] || 0) - q * e[0], y - d.s.head.c[1] - e[1], z - d.s.head.c[2] - e[2]) - e[3]) < 0.02) hit = 1; // 凸出来的眼睛（青蛙）
      for (let t = 0; t < f.I.length && !hit; t += 3) { const a = f.I[t] * 3, q = f.I[t + 1] * 3, r = f.I[t + 2] * 3, ax = f.P[a], ay = f.P[a + 1], bx = f.P[q], by = f.P[q + 1], cx = f.P[r], cy = f.P[r + 1], dn = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(dn) < 1e-9) continue; const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / dn, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / dn, w = 1 - u - v; if (u < -0.05 || v < -0.05 || w < -0.05) continue; const g = u * f.P[a + 2] + v * f.P[q + 2] + w * f.P[r + 2] - z; if (g > -0.001 && g < (l === 1 ? 0.022 : 0.012)) hit = 1; }
      F[i] = hit; }
    return (D.F = F);
  };
  const chxLinC = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const chxLim = l => (l < 0 ? 0 : l === 0 ? 0.52 : l === 1 ? 0.93 : 0.5);
  const chxPart = (D, F, sc, body, line) => { // 挑出用到的点，重新排好。line = 外线用的三角形
    const P = [], N = [], U = [], C = [], J = [], W = [], X = [], I = [], add = (Is, ink) => { const mp = new Map(); for (let t = 0; t < Is.length; t += 3) for (const q of ink ? [0, 2, 1] : [0, 1, 2]) { const i = Is[t + q]; let n = mp.get(i); if (n == null) { n = P.length / 3; mp.set(i, n); for (let k = 0; k < 3; k++) { P.push(D.P[i * 3 + k]); N.push(D.N[i * 3 + k]); C.push(chxLinC(D.C[i * 3 + k])); } U.push(D.U[i * 2], D.U[i * 2 + 1]); const a = [0, 1, 2, 3].map(k => [D.W[i * 4 + k], D.J[i * 4 + k]]).sort((p, q) => q[0] - p[0]), s = a[0][0] + a[1][0] || 1; J.push(a[0][1], a[1][1], 0, 0); W.push(a[0][0] / s, a[1][0] / s, 0, 0); X.push(D.O[i * 2], D.O[i * 2 + 1], ink ? 1 : 0, sc ? 2 : F && F[i] ? 1 : 0); } I.push(n); } };
    add(body, 0); const nb = I.length; if (line) add(line, 1); return { P: new Float32Array(P), N: new Float32Array(N), U: new Float32Array(U), C: new Float32Array(C), J: new Uint8Array(J), W: new Float32Array(W), X: new Float32Array(X), I: new Uint16Array(I), nb };
  }, chxInk = (D, Is, l) => Array.from(Is).filter((v, i, a) => D.O[a[i - i % 3] * 2] > chxLim(l));
  const chxScarfM = (d, l) => { const k = d.id + 'm' + l + 's'; if (chxDat[k]) return chxDat[k]; const S = chxScarfD(d, Math.max(0, Math.min(1, l))), f = l > 1 ? chxLow(d, 1) : null; return (chxDat[k] = chxPart(S, null, 1, l > 2 ? f[2] : l > 1 ? f[0] : S.I, l > 2 || l === 1 ? null : chxInk(S, l > 1 ? f[1] : S.I, l))); };
  const chxMesh = (d, l, team) => {
    const k = d.id + 'm' + l; if (team && chxDat[k + 't']) return chxDat[k + 't']; let M = chxDat[k]; if (!M) { const D = chxData(d, Math.min(1, l)), F = chxFaceOn(d, Math.min(1, l)), f = l > 1 ? chxLow(d) : null; M = chxDat[k] = chxPart(D, F, 0, l > 2 ? f[2] : l > 1 ? f[0] : D.I, l > 2 ? null : chxInk(D, l > 1 ? f[1] : D.I, l)); }
    if (!team) return M; const S = chxScarfM(d, l), v = M.P.length / 3, j = (a, b) => { const c = new a.constructor(a.length + b.length); c.set(a); c.set(b, a.length); return c; }, I = new Uint16Array(M.I.length + S.I.length), sI = S.I.map(i => i + v), nb = M.nb + S.nb; I.set(M.I.subarray(0, M.nb)); I.set(sI.subarray(0, S.nb), M.nb); I.set(M.I.subarray(M.nb), nb); I.set(sI.subarray(S.nb), nb + M.I.length - M.nb);
    return (chxDat[k + 't'] = { P: j(M.P, S.P), N: j(M.N, S.N), U: j(M.U, S.U), C: j(M.C, S.C), J: j(M.J, S.J), W: j(M.W, S.W), X: j(M.X, S.X), I, nb });
  };

  // ───────── 3D ─────────
  // 自己的 toon 光：跟着场景的太阳方向和颜色，但亮度锁在一个范围，所以晚上的地图人物一样看得清楚
  const CHX_GL_PARS = 'uniform vec4 chxFl; uniform float chxFd;\n';
  const CHX_GL_FADE = 'if (chxFd < 0.995) { vec2 cq = mod(gl_FragCoord.xy, 4.0); float cb = mod(cq.x * 2.0 + cq.y * 3.0 + floor(cq.y * 0.5) * 5.0 + floor(cq.x * 0.5) * 7.0, 16.0) / 16.0; if (cb >= chxFd) discard; }\n';
  const CHX_GL_TOON = `
    vec3 cxD = vec3(0.0);
    #if NUM_DIR_LIGHTS > 0
      #pragma unroll_loop_start
      for (int i = 0; i < NUM_DIR_LIGHTS; i++) { cxD += directionalLights[i].color; }
      #pragma unroll_loop_end
      vec3 cxL = directionalLights[0].direction;
    #else
      vec3 cxL = normalize(vec3(-0.4, 0.8, 0.6));
    #endif
    cxD *= RECIPROCAL_PI; vec3 cxW = vec3(0.3, 0.59, 0.11), cxN = normal, cxV = normalize(vViewPosition);
    float cxM = dot(cxD, cxW), cxK = cxM > 0.001 ? dot(reflectedLight.directDiffuse, cxW) / cxM : dot(cxN, cxL) * 0.5 + 0.5;
    vec3 cxR = mix(mix(vec3(0.47, 0.34, 0.58), vec3(0.80, 0.71, 0.84), smoothstep(0.33, 0.36, cxK)), vec3(1.05, 1.02, 0.97), smoothstep(0.47, 0.50, cxK));
    vec3 cxT = cxD + reflectedLight.indirectDiffuse; float cxB = max(max(cxT.r, cxT.g), max(cxT.b, 0.001));
    cxR *= mix(vec3(1.0), cxT / cxB, 0.4) * clamp(0.62 + 0.4 * dot(cxT, cxW), 0.74, 1.06);
    float cxF = 1.0 - max(0.0, dot(cxN, cxV)), cxRim = smoothstep(0.60, 0.68, cxF) * smoothstep(0.35, 0.75, cxN.y * 0.5 + 0.5 + cxN.x * 0.12);
    vec3 outgoingLight = diffuseColor.rgb * cxR; outgoingLight += (diffuseColor.rgb * 0.55 + 0.12) * vec3(1.0, 0.93, 0.86) * cxRim * 0.55;
    float cxS = dot(cxN, normalize(cxL + cxV)); outgoingLight += vec3(1.0, 0.98, 0.94) * smoothstep(0.978, 0.988, cxS) * vChxo * 0.55 * step(0.4, cxK);
    outgoingLight = mix(outgoingLight, chxFl.rgb, chxFl.a);
  `;
  const chxHook = (m, kind) => { // kind: 0 身体 1 外线 2 脸
    m.userData.chx = { chxFl: { value: new THREE.Vector4(1, 1, 1, 0) }, chxFd: { value: 1 }, chxW: { value: 0.011 } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, m.userData.chx);
      if (kind === 0) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 chxo; varying float vChxo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvChxo = chxo.y;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vChxo;\n' + CHX_GL_PARS).replace('#include <gradientmap_pars_fragment>', 'vec3 getGradientIrradiance(vec3 n, vec3 l) { return vec3(dot(n, l) * 0.5 + 0.5); }').replace('#include <lights_toon_fragment>', 'ToonMaterial material; material.diffuseColor = vec3(1.0);').replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', CHX_GL_TOON).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + CHX_GL_FADE);
      } else if (kind === 1) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 chxo; uniform float chxW;').replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz -= normalize(transformedNormal) * chxW * chxo.x * clamp(-mvPosition.z * 0.0032 / chxW, 0.75, 2.4); mvPosition.xyz *= 1.0 + chxW * (0.5 + (1.0 - chxo.x) * 5.0) / max(0.1, -mvPosition.z); gl_Position = projectionMatrix * mvPosition;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CHX_GL_PARS).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + CHX_GL_FADE).replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, chxFl.rgb, chxFl.a * 0.7);\n#include <opaque_fragment>');
      } else sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CHX_GL_PARS).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + CHX_GL_FADE).replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, chxFl.rgb, chxFl.a);\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'chx' + kind; return m;
  };
  // 一次画完的人（身体、外线、脸、围巾同一次）。chxo = [外线多粗, 光泽, 是外线?, 1 脸 / 2 围巾]；骨头最多两根（少读一半贴图）；chxFm 脸图、chxFc 脸的中心、chxTm 队伍颜色、chxEd 很远的人用描边代替外线
  const chxHookM = m => {
    m.userData.chx = { chxFl: { value: new THREE.Vector4(1, 1, 1, 0) }, chxFd: { value: 1 }, chxW: { value: 0.011 }, chxFm: { value: null }, chxFc: { value: new THREE.Vector2() }, chxTm: { value: new THREE.Color(1, 1, 1) }, chxEd: { value: 0 }, chxIk: { value: new THREE.Color(CHX_INK) } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, m.userData.chx);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 chxo; uniform float chxW, chxEd; uniform vec2 chxFc; varying vec4 vCx; varying vec2 vCxf;')
        .replace('#include <skinbase_vertex>', 'mat4 cxSk = bindMatrixInverse * (skinWeight.x * getBoneMatrix(skinIndex.x) + skinWeight.y * getBoneMatrix(skinIndex.y)) * bindMatrix;')
        .replace('#include <skinnormal_vertex>', 'objectNormal = (cxSk * vec4(objectNormal, 0.0)).xyz;').replace('#include <skinning_vertex>', 'transformed = (cxSk * vec4(transformed, 1.0)).xyz;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCx = vec4(chxo.w > 0.5 && chxo.w < 1.5 ? 1.0 : 0.0, chxo.y, chxo.z, chxo.w > 1.5 ? 1.0 : 0.0); vCxf = (position.xy - chxFc) * 2.0 + 0.5;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nif (chxo.z > 0.5) { mvPosition.xyz += normalize(transformedNormal) * chxW * chxo.x * clamp(-mvPosition.z * 0.0032 / chxW, 0.75, 2.4); mvPosition.xyz *= 1.0 + chxW * (0.5 + (1.0 - chxo.x) * 5.0) / max(0.1, -mvPosition.z); gl_Position = projectionMatrix * mvPosition; } else if (chxEd > 0.5) { mvPosition.xyz += normalize(transformedNormal) * chxW * 0.75; gl_Position = projectionMatrix * mvPosition; }');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCx; varying vec2 vCxf; uniform sampler2D chxFm; uniform vec3 chxTm, chxIk; uniform float chxEd;\n#define vChxo vCx.y\n' + CHX_GL_PARS).replace('#include <gradientmap_pars_fragment>', 'vec3 getGradientIrradiance(vec3 n, vec3 l) { return vec3(dot(n, l) * 0.5 + 0.5); }').replace('#include <lights_toon_fragment>', 'ToonMaterial material; material.diffuseColor = vec3(1.0);').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), chxTm, vCx.w);')
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', CHX_GL_TOON.replace('outgoingLight = mix(outgoingLight, chxFl.rgb, chxFl.a);', 'outgoingLight = mix(outgoingLight, chxIk, chxEd * smoothstep(0.74, 0.86, cxF));\nvec4 cxFt = texture2D(chxFm, vCxf); outgoingLight = mix(outgoingLight, cxFt.rgb, cxFt.a * smoothstep(0.4, 0.6, vCx.x));\noutgoingLight = mix(outgoingLight, chxIk, step(0.5, vCx.z)); outgoingLight = mix(outgoingLight, chxFl.rgb, chxFl.a * (1.0 - 0.3 * step(0.5, vCx.z)));')).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + CHX_GL_FADE);
    };
    m.customProgramCacheKey = () => 'chxM'; return m;
  };
  // 脚下：软影子 + 自己颜色的圈，两个三角形，圆是着色器画的
  const chxRingMat = c => { // c = 圈的颜色，没有就只有影子
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), u = { chxRc: { value: new THREE.Color(c || '#ffffff') }, chxRa: { value: c ? 1 : 0 } };
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCr = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCr; uniform vec3 chxRc; uniform float chxRa;').replace('#include <color_fragment>', 'float cr = length(vCr), cw = max(fwidth(cr), 0.002), ca = cr < 0.12 ? mix(0.42, 0.38, cr / 0.12) : mix(0.38, 0.12 * chxRa, clamp((cr - 0.12) / 0.12, 0.0, 1.0)); ca *= 1.0 - smoothstep(0.24, 0.24 + cw, cr); float cb = chxRa * 0.95 * smoothstep(0.254 - cw * 0.5, 0.254 + cw * 0.5, cr) * (1.0 - smoothstep(0.302 - cw * 0.5, 0.302 + cw * 0.5, cr)); diffuseColor.rgb = cb > ca ? chxRc : vec3(0.0116, 0.0060, 0.0395); diffuseColor.a *= max(ca, cb);'); };
    m.customProgramCacheKey = () => 'chxR'; return m;
  };
  const chxRingQ = () => { const g = new THREE.BufferGeometry(), r = 0.31; g.setAttribute('position', new THREE.Float32BufferAttribute([-r, 0, -r, r, 0, -r, r, 0, r, -r, 0, r], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), r * 1.5); return g; };
  const chxRes = {}; // GPU 上共用的东西：有人用才留着，最后一个人 dispose 就放掉
  const chxTake = (k, make) => { const r = chxRes[k] || (chxRes[k] = { n: 0, v: make() }); r.n++; return r.v; };
  const chxDrop = k => { const r = chxRes[k]; if (r && --r.n <= 0) { for (const x of [].concat(r.v)) x && x.dispose && x.dispose(); delete chxRes[k]; } };
  const chxFaceData = (d, lod) => { // 脸那一片：头的前半，往外浮一点点（位置从头骨算）
    const D = chxData(d, lod); if (D.face) return D.face; const b = d.s.nkY || 0.525, H = d.s.head, hx = H.c[0] || 0, cy = b + H.c[1], nu = lod < 0 ? 26 : lod ? 8 : 14, nv = nu, P = [], U = [], N = [], I = [];
    const put = (x, y, z, n) => { P.push(x, y - b, z); N.push(...n); U.push(((x - hx) / 0.25 + 1) / 2, ((cy - y) / 0.25 + 1) / 2); };
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = 0.02 + 0.46 * i / nu, v = 0.03 + 0.9 * j / nv, p = D.hp(u, v, lod === 1 ? 0.006 : 0.0045), x = D.hp(u + 0.01, v), y = D.hp(u, v + 0.01), o = D.hp(u, v); put(p[0], p[1], p[2], chxN3(chxX([x[0] - o[0], x[1] - o[1], x[2] - o[2]], [y[0] - o[0], y[1] - o[1], y[2] - o[2]]))); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; I.push(a, a + 1, c, a + 1, c + 1, c); }
    for (const e of d.face.dome || []) for (const s of [-1, 1]) { // 凸出来的眼睛（青蛙）
      const o = P.length / 3, m = lod < 0 ? 14 : lod ? 5 : 8; for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { const a = (0.1 + 0.8 * j / m) * Math.PI, c = (0.05 + 0.9 * i / m) * Math.PI, R = e[3] + 0.0045, n = [Math.sin(a) * Math.cos(c), Math.cos(a), Math.sin(a) * Math.sin(c)]; put(hx + s * e[0] + R * n[0], cy + e[1] + R * n[1], H.c[2] + e[2] + R * n[2], n); }
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = o + j * (m + 1) + i, c = a + m + 1; I.push(a, a + 1, c, a + 1, c + 1, c); }
    }
    return (D.face = { P, U, N, I });
  };
  const chxScarfD = (d, lod) => { const k = d.id + 'sc' + lod; if (chxDat[k]) return chxDat[k]; const B = chxBuild(d, lod), [y, R, z] = d.s.scarf || [0.52, 0.105, 0], c = '#ffffff'; B.ring([0, y, z || 0], R, 0.03, { c, el: 0.95, ol: 1 }); B.ball([R * 0.72, y - 0.012, (z || 0) - R * 0.8], [0.032, 0.03, 0.028], { c, ol: 1 }); for (const [dx, l] of [[0.03, 0.16], [0.085, 0.13]]) B.tube([[R * 0.72, y - 0.015, (z || 0) - R * 0.85, 0.022], [R * 0.72 + dx, y - l * 0.45, (z || 0) - R - 0.07, 0.032], [R * 0.72 + dx * 1.5, y - l, (z || 0) - R - 0.1, 0.03]], { c, el: 0.45, ol: 1, nv: 6, up: [1, 0, 0], wf: (x, yy) => { const t = chxSS(y - 0.02, y - l, yy) * 0.9; return [['chest', 1 - t], ['c1', t]]; } }); return (chxDat[k] = B.out()); };
  const chxTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const chxSolid = c => typeof c === 'string' && c[0] === '#' && c.length === 7 ? c : '#' + new THREE.Color(c).getHexString();

  // 显示卡上的几何：一个人物一包，里面每种精细度一份（有外线 / 没外线共用同样的点）。最后一个用的人走了才放掉
  const chxPack = (d, team) => { const at = {}, geo = {}, all = [], ask = {}; let gone = 0; return {
    has: l => !!at[l], ready: l => !!at[l] || !!chxDat[d.id + 'm' + l + (team ? 't' : '')] || !!(chxDat[d.id + 'm' + l] && (!team || chxDat[d.id + 'm' + l + 's'])), // ready = 已经算好，拿来就用
    want(l) { if (this.ready(l) || ask[l]) return; ask[l] = 1; if (!chxPrep(d, team, [l])) chxJob(() => { if (gone || this.ready(l)) return false; chxMesh(d, l, team); }); },
    geo(l, line) { const k = l + (line ? 'a' : 'b'); if (geo[k]) return geo[k]; let A = at[l]; if (!A) { const M = chxMesh(d, l, team); A = at[l] = { nb: M.nb, a: [['position', M.P, 3], ['normal', M.N, 3], ['uv', M.U, 2], ['color', M.C, 3], ['skinIndex', M.J, 4], ['skinWeight', M.W, 4], ['chxo', M.X, 4]].map(([n, v, z]) => [n, new THREE.BufferAttribute(v, z)]), i: new THREE.BufferAttribute(M.I, 1) }; } const g = new THREE.BufferGeometry(); for (const [n, v] of A.a) g.setAttribute(n, v); g.setIndex(A.i); if (!line) g.setDrawRange(0, A.nb); all.push(g); return (geo[k] = g); },
    dispose() { gone = 1; all.forEach(g => g.dispose()); all.length = 0; } }; };
  // 不急的工作：一次做一件，隔一下再做下一件，不会挤在同一格（脸的贴图、更细的模型）
  const chxJobs = []; let chxJobT = 0; const chxJob = f => { chxJobs.push(f); if (!chxJobT) chxJobT = setTimeout(chxJobGo, 30); }, chxJobGo = () => { chxJobT = 0; let f; while ((f = chxJobs.shift())) if (f() !== false) break; if (chxJobs.length) chxJobT = setTimeout(chxJobGo, 45); };
  // 画到画面上的时候顺便记：这个人在画面上多高（像素）、刚刚有没有画到。看不到的人就不用算动作
  let chxSeenN = 0, chxSeenF = -1; const chxSV = { x: 0, y: 0 };
  function chxSeen(r, s, cam) {
    const z = this.chxZ, f = r.info.render.frame, e = cam.matrixWorldInverse.elements, w = this.matrixWorld.elements, D = -(e[2] * w[12] + e[6] * (w[13] + z.h * 0.5) + e[10] * w[14] + e[14]); if (f !== chxSeenF) { chxSeenF = f; chxSeenN++; } z.rf = chxSeenN;
    const p = z.h * cam.projectionMatrix.elements[5] * 0.5 * r.domElement.height / (cam.isPerspectiveCamera ? Math.max(0.05, D) : 1); if (z.sn !== z.n) { z.sn = z.n; z.px = p; } else if (p > z.px) z.px = p;
  }
  const CHX_LV = [460, 230, 56]; // 高过几个像素用 0、1、2；再小用 3

  function chx3(who, opts = {}) {
    const T = THREE, d = chxOf(who), o = { h: 1.7, fwd: 'z', lod: 0, shadow: true, outline: true, ring: true, ...opts }, hd = o.hd ? 1 : 0, keys = [], top = chxTop(d); let best = hd && !o.lod ? -1 : o.lod ? 1 : 0, lod = best; const take = (k, f) => { keys.push(k); return chxTake(k, f); };
    const g = new T.Group(), rig = new T.Group(); g.add(rig); const S0 = o.h * (o.even ? 1 : d.s.sz || 1) / top; rig.scale.setScalar(S0); /* h = 头顶的高度；婆婆矮一点、加班哥高一点（d.s.sz），even:true = 全部一样高 */ rig.rotation.y = o.fwd === '-z' ? Math.PI : o.fwd === 'x' ? Math.PI / 2 : o.fwd === '-x' ? -Math.PI / 2 : 0;
    const tc = o.team == null ? null : chxSolid(CHX_TEAM[o.team] || o.team), pack = take((tc ? 'mt' : 'm') + d.id, () => chxPack(d, !!tc)), skin = take('s' + d.id + hd, () => { const t = chxTex(chxSkin(d, hd ? 1024 : 512)); t.flipY = false; return t; });
    // 骨头
    const root = new T.Group(), bones = CHX_BONES.map(() => new T.Bone()), R = chxRig(d), Q = R.Q, B = R.T, inv = CHX_BONES.map((_, i) => new T.Matrix4().makeTranslation(-R.B[i * 3], -R.B[i * 3 + 1], -R.B[i * 3 + 2])); rig.add(root);
    bones.forEach((b, i) => { (CHX_PAR[i] < 0 ? root : bones[CHX_PAR[i]]).add(b); b.position.set(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]); });
    const skel = new T.Skeleton(bones, inv), mat = chxHookM(new T.MeshToonMaterial({ map: skin, vertexColors: true })), U = mat.userData.chx; let line = !!o.outline; if (!hd) { if (!pack.ready(lod)) lod = pack.ready(1) ? 1 : pack.ready(2) ? 2 : 1; for (let l = best; l < 4; l++) pack.want(l); } // 会用到的精细度先请旁边的线做，做好才换；现在先用已经有的那一份
    const body = new T.SkinnedMesh(pack.geo(lod, line), mat); body.bindMode = 'attached'; body.bind(skel, new T.Matrix4()); body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.55, 0), 1.15); body.castShadow = !!o.shadow; body.receiveShadow = !!o.recv; root.add(body);
    U.chxW.value = 0.012 * o.h; U.chxFc.value.set(d.s.head.c[0] || 0, R.B[7] + d.s.head.c[1]); if (tc) U.chxTm.value.set(tc);
    // 脚下的圈
    const pl = typeof P === 'function' && typeof who === 'string' ? P().find(x => x.id === who) : null, rc = !o.ring ? '' : typeof o.ring === 'string' ? chxSolid(o.ring) : tc || (pl ? chxSolid(pcolor(who)) : '');
    let ring = null; if (o.ring || o.shadow) { ring = new T.Mesh(take('ring', chxRingQ), chxRingMat(rc)); ring.position.y = 0.006; rig.add(ring); }
    // 可以挂东西的点：里面的单位 = 世界单位，+Z = 前面
    const anc = (b, x, y, z) => { const a = new T.Group(); a.position.set(x, y, z); a.scale.setScalar(1 / S0); b.add(a); return a; }, hr = 0.035;
    // meshes.line.visible / face.visible：跟以前一样可以关掉外线、脸（现在是同一个网格）
    const parts = { body, ring, line: { get visible() { return line; }, set visible(v) { v = !!v; if (v === line || dead) return; line = v; body.geometry = pack.geo(lod, line); } }, face: { visible: true } };
    const api = { g, d, hr: anc(bones[8], 0, -hr, 0.01), hl: anc(bones[5], 0, -hr, 0.01), head: anc(bones[2], 0, d.s.head.c[1] + d.s.head.r[1] + (d.s.hat || 0), 0), back: anc(bones[1], 0, 0.06, -(d.s.bk || 0.15)), bones, meshes: parts };
    // 表情：图一张一张在空档里画，还没好就先留着现在这张
    let fk = '', fw = ''; const fKey = (m, bl, lk, S) => 'x' + d.id + S + m + bl + lk, fMake = (m, bl, lk, S) => () => chxTex(chxFaceCv(d, m, bl / 2, lk, S)), fTake = (m, bl, lk, S) => { const k = fKey(m, bl, lk, S); return keys.includes(k) ? chxRes[k].v : take(k, fMake(m, bl, lk, S)); };
    let cm = '', cb = -1, cl = 9, cs = 0; const setFace = (m, bl, lk) => { const S = hd ? 512 : lod > 1 ? 128 : 256; if (m === cm && bl === cb && lk === cl && S === cs) return; cm = m; cb = bl; cl = lk; cs = S; const k = fKey(m, bl, lk, S); fw = k; if (k === fk) return; if (chxRes[k] || !U.chxFm.value || hd) { U.chxFm.value = fTake(m, bl, lk, S); fk = k; } else chxJob(() => { if (dead) return false; const t = fTake(m, bl, lk, S); if (fw === k) { U.chxFm.value = t; fk = k; } }); };
    if (!hd) for (const [m, b] of [['ok', 1], ['ok', 2], ['happy', 0], ['focus', 0], ['hurt', 0], ['wow', 0]]) chxJob(() => { const S = best > 0 ? 128 : 256; if (dead || keys.includes(fKey(m, b, 0, S))) return false; fTake(m, b, 0, S); });
    // 动作。小数全部放在 z 里（放在一般变数里，每次改都会生一个新数字）
    const z = { ct: 0.5, k: 0.5, sp: 0.5, mix: 0.5, aim: 0.5, aimT: 0.5, clock: 0.5, blink: 0.5, lookT: 0.5, moodT: 0.5, fl: 0.5, flS: 0.5, steer: 0.5, px: 0.5, X: 0.5, Y: 0.5, Z: 0.5, yaw: 0.5, lean: 0.5, hy: 0.5, vf: 0.5, vs: 0.5, vy: 0.5, acc: 0.5, h: 0.5, rf: 0, sn: 0, n: 0 };
    z.ct = Math.random() * 3; z.sp = -1; z.mix = 1; z.aim = z.aimT = z.moodT = z.fl = z.steer = z.X = z.Y = z.Z = z.yaw = z.lean = z.hy = z.vf = z.vs = z.vy = z.acc = z.px = 0; z.flS = 1; z.clock = Math.random() * 9; z.blink = 1 + Math.random() * 3; z.lookT = 2; z.h = o.h; z.sn = -1; body.chxZ = z; body.onBeforeRender = chxSeen;
    let cur = 'idle', A = CHX_AN.idle, tab = chxTab(d, 'idle'), once = null, dead = false, mood = null, look = 0, posed = false, moved = false, fresh = true; const V = new Float64Array(CHX_NP), F = new Float64Array(CHX_NP), sec = new Float64Array(6), sv = new Float64Array(6), tg = new Float64Array(6), ph = Math.floor(Math.random() * 8);
    api.set = (a, q) => {
      if (!CHX_AN[a]) a = 'idle'; const on = !!(q && q.once); z.sp = q && q.speed != null ? q.speed : -1; const o1 = on ? q.then || 'idle' : null, qt = q && q.t != null;
      if (a === cur && !(on && z.ct >= A.d) && !qt) { if (!on) once = null; return api; }
      if (posed) { F.set(V); z.mix = 0; } else z.mix = 1; const N = CHX_AN[a], lp = N.cyc && A.cyc ? (z.ct / A.d) % 1 : 0; cur = a; A = N; tab = chxTab(d, a); z.ct = qt ? q.t : lp * N.d; once = o1; fresh = true; return api;
    };
    api.anim = () => cur;
    api.face = (m, s) => { mood = CHX_MOOD.includes(m) ? m : null; z.moodT = s || 1e9; return api; };
    api.aim = a => { z.aimT = Math.max(-1.2, Math.min(1.2, a || 0)); return api; };
    api.steer = v => { z.steer += (Math.max(-1, Math.min(1, v || 0)) - z.steer) * 0.3; return api; }; // drive：方向盘 -1 左 .. 1 右
    api.flash = (c, s) => { const k = new T.Color(c || '#ffffff'); z.fl = z.flS = s || 0.12; U.chxFl.value.set(k.r, k.g, k.b, 0.8); return api; };
    api.fade = a => { U.chxFd.value = a; if (ring) ring.material.opacity = a; body.castShadow = !!o.shadow && a > 0.5 && lod < 3; return api; };
    api.floor = y => { if (ring) ring.position.y = (y - g.position.y) / S0 + 0.006; return api; }; // 跳起来时圈留在地上
    const level = l => { if (l === lod) return; lod = l; body.geometry = pack.geo(l, line); U.chxEd.value = l > 2 ? 1 : 0; body.castShadow = !!o.shadow && l < 3 && U.chxFd.value > 0.5; };
    api.lod = l => { // 最细可以到哪里：0 平常、1 远的 / 人多。实际用哪一份，看这个人在画面上多大，自己换
      if (dead) return api; l = l ? 1 : hd ? -1 : 0; if (l === best) return api; best = l; if (hd || (lod < l && pack.ready(l))) level(l); else pack.want(l); return api;
    };
    api.level = () => lod;
    api.tick = dt => {
      if (dead) return; dt = Math.max(0, Math.min(0.1, dt || 0)); z.clock += dt; z.n++;
      if (A.cyc && z.sp >= 0) { const f = Math.max(0.55 / A.d, Math.min(1.75 / A.d, z.sp / o.h / A.cyc)); z.ct += dt * f * A.d; } else z.ct += dt;
      if (once && z.ct >= A.d) { const t = once; once = null; z.sp = -1; if (t !== cur) api.set(t); }
      if (z.fl > 0) { z.fl -= dt; U.chxFl.value.w = Math.max(0, z.fl / z.flS) * 0.8; }
      if (z.moodT > 0) { z.moodT -= dt; if (z.moodT <= 0) mood = null; }
      // 看不看得到、多大：决定用哪一份模型、几格算一次动作
      z.acc += dt; let every = 1; const seen = z.sn >= 0, away = seen && (z.n - z.sn > 4 || chxSeenN - z.rf > 6);
      if (away) every = 8; else if (seen && z.px > 0) {
        if (!hd) { const p = z.px; let l = lod; if (l < 0) l = 0; if (l > 0 && p > CHX_LV[l - 1] * 1.1) l--; else if (l < 3 && p < CHX_LV[l] * 0.92) l++; if (l < best) l = best; if (l !== lod && !pack.ready(l)) { pack.want(l); l = lod; } level(l); }
        if (z.px < 60) every = z.px < 32 ? 3 : 2;
      }
      if (fresh && !away) { every = 1; fresh = false; }
      if (every > 1 && (z.n + ph) % every) { if (moved) chxPut(bones, Q); return; }
      const dq = Math.min(0.1, z.acc); z.acc = 0;
      z.aim += (z.aimT - z.aim) * Math.min(1, dq * 16);
      // 自己量移动：转弯会斜、尾巴耳朵慢半拍
      const G = g.position, yaw = g.rotation.y + rig.rotation.y; if (moved && dq > 0) { const vx = (G.x - z.X) / dq / o.h, vz = (G.z - z.Z) / dq / o.h, s = Math.sin(yaw), c = Math.cos(yaw), q = Math.min(1, dq * 12); let dr = yaw - z.yaw; dr = Math.atan2(Math.sin(dr), Math.cos(dr)) / dq; if (Math.abs(vx) + Math.abs(vz) <= 40) { z.vf += (vx * s + vz * c - z.vf) * q; z.vs += (vx * c - vz * s - z.vs) * q; z.vy += ((G.y - z.Y) / dq / o.h - z.vy) * q; z.lean += (Math.max(-0.3, Math.min(0.3, -dr * Math.min(3, Math.abs(z.vf)) * 0.028)) - z.lean) * Math.min(1, dq * 8); } } moved = true; z.X = G.x; z.Y = G.y; z.Z = G.z; z.yaw = yaw;
      z.k = A.loop ? ((z.ct / A.d) % 1 + 1) % 1 : Math.min(1, z.ct / A.d); chxPoseV(V, d, cur, A, tab, z); if (z.mix < 1) { z.mix = Math.min(1, z.mix + dq / 0.12); const m = z.mix * z.mix * (3 - 2 * z.mix); for (let i = 0; i < CHX_NP; i++) V[i] = F[i] + (V[i] - F[i]) * m; } posed = true;
      const head = V[cP_y] + V[cP_hy], hv = dq > 0 ? (head - z.hy) / dq : 0; z.hy = head; const W = Math.max(-3, Math.min(3, z.vy + hv)), Fv = Math.max(-2, Math.min(2.5, z.vf)), h = Math.min(dq, 0.033);
      tg[0] = 0.22 * Fv - 0.3 * W; tg[1] = -z.vs * 0.3; tg[2] = -0.12 * Fv + 0.16 * W; tg[3] = z.vs * 0.08; tg[4] = 0.22 * Fv - 0.1 * W; tg[5] = -z.vs * 0.15;
      for (let i = 0; i < 6; i++) { sv[i] += ((tg[i] - sec[i]) * (i < 2 ? 90 : i < 4 ? 190 : 110) - sv[i] * (i < 2 ? 9 : 12)) * h; sec[i] = Math.max(-1.2, Math.min(1.2, sec[i] + sv[i] * h)); }
      const r0 = V[cP_rc]; V[cP_rc] += z.lean; R.a[0] = z.aim; chxSolveV(R, V, sec); V[cP_rc] = r0;
      const p = R.p, sx = R.s[0], sy = R.s[1], rs = rig.scale; root.position.x = p[0]; root.position.y = p[1]; root.position.z = p[2]; chxPut1(root, R.q, 0); rs.x = rs.z = S0 * sx; rs.y = S0 * sy; if (ring) ring.scale.x = ring.scale.z = 1 / sx;
      chxPut(bones, Q); for (let i = 0; i < 22; i++) { const b = bones[i].position; b.x = B[i * 3]; b.y = B[i * 3 + 1]; b.z = B[i * 3 + 2]; }
      // 脸：很小的时候不用眨眼
      z.blink -= dq; if (z.blink < -0.14) z.blink = Math.random() < 0.15 ? 0.12 : 1.6 + Math.random() * 3.4; z.lookT -= dq; if (z.lookT < 0) { look = cur === 'idle' && !look && Math.random() < 0.6 ? (Math.random() < 0.5 ? -1 : 1) : 0; z.lookT = look ? 0.7 + Math.random() * 0.9 : 1.6 + Math.random() * 3; }
      if (away) return; const m = mood || A.m || 'ok', b = z.blink, sm = !hd && seen && z.px < 90; setFace(m, A.shut && !mood ? 2 : m === 'happy' || m === 'hurt' || m === 'ko' || sm ? 0 : b > 0 ? 0 : b > -0.04 || b < -0.1 ? 1 : 2, m === 'ok' && !sm ? look : 0);
    };
    api.dispose = () => { if (dead) return; dead = true; g.removeFromParent(); skel.dispose(); mat.dispose(); if (ring) ring.material.dispose(); body.onBeforeRender = () => {}; keys.forEach(chxDrop); };
    if (lod > 2) U.chxEd.value = 1; api.tick(0); return api;
  }
  const chxPut1 = (b, Q, i) => { const q = b.quaternion; q._x = Q[i]; q._y = Q[i + 1]; q._z = Q[i + 2]; q._w = Q[i + 3]; }; // 直接写进去：不用每次再换算成角度（没人看骨头的 rotation）
  const chxPut = (bones, Q) => { for (let i = 0; i < 22; i++) chxPut1(bones[i], Q, i * 4); };

  // ───────── 2D：同一个模型在 CPU 上画成小图，存起来重复用 ─────────
  let chxZ = null, chxCol = null, chxTg = null, chxUu = null, chxVv = null, chxPix = {};
  const CHX_LIN = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }), CHX_SRG = new Uint8ClampedArray(4097).map((_, i) => { const c = i / 4096; return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055); });
  const chxPx = (k, f) => { if (!chxPix[k]) { const c = f(); chxPix[k] = { w: c.width, d: c.getContext('2d').getImageData(0, 0, c.width, c.height).data }; } return chxPix[k]; };
  // o：{lod, yaw 转身, el 从上面看多少（弧度）, anim, k 0..1, t, mood, bl, lk, S 身高几像素, team 颜色, box 只画哪一块}。回传 {c 画布, x, y 脚底在画布哪里}
  function chxDraw(d, o) {
    const D = chxData(d, o.lod), SS = o.S < 50 ? 3 : 2, U = o.S * SS, top = chxTop(d), A = CHX_AN[o.anim] || CHX_AN.idle, p = chxP0(d); A.f(p, o.k, o.t || 0, d, 0); if (d.pose) d.pose(p, o.anim, o.k, o.t || 0);
    const fast = o.anim === 'run' || o.anim === 'sprint', S = chxSolve(d, D.bind, p, o.aim || 0, fast ? [0.45, 0, -0.15, 0, 0.4, 0] : null), M = [], qv = chxQm(chxQe(o.el || 0, 0, 0), chxQe(0, o.yaw || 0, 0)), R = S.root;
    CHX_BONES.forEach((_, i) => { const q = CHX_PAR[i], a = q < 0 ? { q: R.q, p: R.p } : M[q], w = chxQm(a.q, S.Q[i]), t = chxQv(a.q, S.T[i]); M.push({ q: w, p: [t[0] + a.p[0], t[1] + a.p[1], t[2] + a.p[2]] }); });
    const mt = M.map((m, i) => { const X = chxQv(m.q, [1, 0, 0]), Y = chxQv(m.q, [0, 1, 0]), Z = chxQv(m.q, [0, 0, 1]), b = D.bind[i]; return [X[0], Y[0], Z[0], m.p[0] - X[0] * b[0] - Y[0] * b[1] - Z[0] * b[2], X[1], Y[1], Z[1], m.p[1] - X[1] * b[0] - Y[1] * b[1] - Z[1] * b[2], X[2], Y[2], Z[2], m.p[2] - X[2] * b[0] - Y[2] * b[1] - Z[2] * b[2]]; });
    const vx = chxQv(qv, [1, 0, 0]), vy = chxQv(qv, [0, 1, 0]), vz = chxQv(qv, [0, 0, 1]), kx = R.sx / top * (o.even ? 1 : d.s.sz || 1), ky = R.sy / top * (o.even ? 1 : d.s.sz || 1);
    const skin = (P, N, J, W, bone) => { // 顶点 -> 画面 [x, y, 深]，法线 -> 画面方向
      const n = P.length / 3, V = new Float32Array(n * 3), Q = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; const X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2], A1 = N[i * 3], B1 = N[i * 3 + 1], C1 = N[i * 3 + 2];
        if (bone != null || W[i * 4] > 0.99) { const m = mt[bone != null ? bone : J[i * 4]]; x = m[0] * X + m[1] * Y + m[2] * Z + m[3]; y = m[4] * X + m[5] * Y + m[6] * Z + m[7]; z = m[8] * X + m[9] * Y + m[10] * Z + m[11]; a = m[0] * A1 + m[1] * B1 + m[2] * C1; b = m[4] * A1 + m[5] * B1 + m[6] * C1; c = m[8] * A1 + m[9] * B1 + m[10] * C1; } else
        for (let k = 0; k < 4; k++) { const w = bone != null ? (k ? 0 : 1) : W[i * 4 + k]; if (w < 0.001) continue; const m = mt[bone != null ? bone : J[i * 4 + k]]; x += w * (m[0] * X + m[1] * Y + m[2] * Z + m[3]); y += w * (m[4] * X + m[5] * Y + m[6] * Z + m[7]); z += w * (m[8] * X + m[9] * Y + m[10] * Z + m[11]); a += w * (m[0] * A1 + m[1] * B1 + m[2] * C1); b += w * (m[4] * A1 + m[5] * B1 + m[6] * C1); c += w * (m[8] * A1 + m[9] * B1 + m[10] * C1); }
        x *= kx; y *= ky; z *= kx; V[i * 3] = vx[0] * x + vy[0] * y + vz[0] * z; V[i * 3 + 1] = vx[1] * x + vy[1] * y + vz[1] * z; V[i * 3 + 2] = vx[2] * x + vy[2] * y + vz[2] * z; Q[i * 3] = vx[0] * a + vy[0] * b + vz[0] * c; Q[i * 3 + 1] = vx[1] * a + vy[1] * b + vz[1] * c; Q[i * 3 + 2] = vx[2] * a + vy[2] * b + vz[2] * c; }
      return [V, Q];
    };
    const [V, Q] = skin(D.P, D.N, D.J, D.W), sk = chxPx('s' + d.id + (o.lod < 0 ? 'h' : ''), () => chxSkin(d, o.lod < 0 ? 1024 : 512)), ps = [{ V, Q, D, T: sk.d, tw: sk.w }]; if (o.team) { const c = chxScarfD(d, Math.max(0, o.lod)), q = skin(c.P, c.N, c.J, c.W); ps.push({ V: q[0], Q: q[1], D: c, tint: o.team }); }
    const fd = chxFaceData(d, o.lod); if (!fd.H) fd.H = fd.P.map((v, i) => (i % 3 === 1 ? v + D.bind[2][1] : v)); const fs = skin(fd.H, fd.N, null, null, 2), fS = o.S > 150 ? 512 : 256, fp = chxPx('f' + d.id + o.mood + (o.bl || 0) + (o.lk || 0) + fS, () => chxFaceCv(d, o.mood, o.bl || 0, o.lk || 0, fS)); ps.push({ V: fs[0], Q: fs[1], D: fd, T: fp.d, tw: fp.w, face: 1 });
    return chxRas(ps, o.S, SS, Math.max(1.6, o.S * SS * 0.0125), o.box && ((V, a, b, c, e) => o.box(D, V, a, b, c, e)));
  }
  // 把摆好姿势的模型画成一张小图（chx2、头像、玩具枪和怪的 2D 都用这个）。ps = [{V 画面上的位置, Q 法线, D {I,U,O,C}, T 贴图, tw, tint, face}]，S = 一个单位几像素
  function chxRas(ps, S, SS, lw, bx) {
    const U = S * SS, V0 = ps[0].V; let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9; for (let i = 0; i < V0.length; i += 3) { if (V0[i] < x0) x0 = V0[i]; if (V0[i] > x1) x1 = V0[i]; if (V0[i + 1] < y0) y0 = V0[i + 1]; if (V0[i + 1] > y1) y1 = V0[i + 1]; }
    if (bx) [x0, x1, y0, y1] = bx(V0, x0, x1, y0, y1); else { const pad = Math.ceil(lw / SS + 1) * SS; x0 -= pad / U; x1 += pad / U; y0 -= pad / U; y1 += pad / U; }
    const w = Math.max(SS, Math.ceil((x1 - x0) * U / SS) * SS), h = Math.max(SS, Math.ceil((y1 - y0) * U / SS) * SS), n = w * h; if (!chxZ || chxZ.length < n) { chxZ = new Float32Array(n); chxCol = new Uint8ClampedArray(n * 4); } const zb = chxZ, cb = chxCol; zb.fill(-99, 0, n);
    const L = chxN3([-0.45, 0.8, 0.62]), Hv = chxN3([L[0], L[1], L[2] + 1]), Lx = L[0], Ly = L[1], Lz = L[2], hx = Hv[0], hy = Hv[1], hz = Hv[2];
    // 先只记每一格最前面是哪个三角形（zb、tg、uu、vv），全部放好了才上色：被挡住的不用算颜色
    if (!chxTg || chxTg.length < n) { chxTg = new Int32Array(n); chxUu = new Float32Array(n); chxVv = new Float32Array(n); } const tg = chxTg, uu = chxUu, vv = chxVv, lo = new Int32Array(h).fill(w), hi = new Int32Array(h).fill(-1);
    const span = (V, D, base, face, T, tw) => { const I = D.I, UV = D.U;
      for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], a3 = a * 3, b3 = b * 3, c3 = c * 3, ax = (V[a3] - x0) * U, ay = (y1 - V[a3 + 1]) * U, bx = (V[b3] - x0) * U, by = (y1 - V[b3 + 1]) * U, cx = (V[c3] - x0) * U, cy = (y1 - V[c3 + 1]) * U, ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (ar >= -1e-6) continue; // 背面不画
        const X0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), X1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), Y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), Y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); if (X0 > X1 || Y0 > Y1) continue;
        const ia = 1 / ar, ux = -(cy - by) * ia, vx2 = -(ay - cy) * ia, sx = -ux - vx2, za = V[a3 + 2], zb2 = V[b3 + 2], zc = V[c3 + 2], dz = ux * za + vx2 * zb2 + sx * zc, px = X0 + 0.5; // u、v、深度沿 x 每一格的变化
        for (let y = Y0; y <= Y1; y++) { const py = y + 0.5, u0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) * ia, v0 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) * ia, s0 = 1 - u0 - v0; let k0 = 0, k1 = X1 - X0; // 这一行从第几格到第几格在三角形里
          if (ux > 1e-9) { const q = Math.ceil((-1e-4 - u0) / ux); if (q > k0) k0 = q; } else if (ux < -1e-9) { const q = Math.floor((-1e-4 - u0) / ux); if (q < k1) k1 = q; } else if (u0 < -1e-4) continue;
          if (vx2 > 1e-9) { const q = Math.ceil((-1e-4 - v0) / vx2); if (q > k0) k0 = q; } else if (vx2 < -1e-9) { const q = Math.floor((-1e-4 - v0) / vx2); if (q < k1) k1 = q; } else if (v0 < -1e-4) continue;
          if (sx > 1e-9) { const q = Math.ceil((-1e-4 - s0) / sx); if (q > k0) k0 = q; } else if (sx < -1e-9) { const q = Math.floor((-1e-4 - s0) / sx); if (q < k1) k1 = q; } else if (s0 < -1e-4) continue; if (k0 > k1) continue;
          const i0 = y * w + X0, z0 = u0 * za + v0 * zb2 + s0 * zc;
          if (!face) { if (X0 + k0 < lo[y]) lo[y] = X0 + k0; if (X0 + k1 > hi[y]) hi[y] = X0 + k1; for (let k = k0; k <= k1; k++) { const z = z0 + dz * k, i = i0 + k; if (z <= zb[i]) continue; zb[i] = z; tg[i] = base + t; uu[i] = u0 + ux * k; vv[i] = v0 + vx2 * k; } continue; }
          for (let k = k0; k <= k1; k++) { const i = i0 + k; if (z0 + dz * k < zb[i] - 0.004) continue; const u = u0 + ux * k, v = v0 + vx2 * k, s = 1 - u - v, tu = u * UV[a * 2] + v * UV[b * 2] + s * UV[c * 2], tv = u * UV[a * 2 + 1] + v * UV[b * 2 + 1] + s * UV[c * 2 + 1]; if (tu < 0 || tu > 1 || tv < 0 || tv > 1) continue; const q = ((tv >= 1 ? tw - 1 : (tv * tw) | 0) * tw + (tu >= 1 ? tw - 1 : (tu * tw) | 0)) * 4, al = T[q + 3] / 255, i4 = i * 4; if (al < 0.01) continue; cb[i4] += (T[q] - cb[i4]) * al; cb[i4 + 1] += (T[q + 1] - cb[i4 + 1]) * al; cb[i4 + 2] += (T[q + 2] - cb[i4 + 2]) * al; } } } };
    const shade = (V, Q, D, base, end, T, tw, tint) => { const I = D.I, UV = D.U, G = D.O, tc = tint && chxRGB(tint).map(c => CHX_LIN[Math.round(c * 255)]); if (!D.CL) { D.CL = new Float32Array(D.C.length); for (let i = 0; i < D.C.length; i++) D.CL[i] = CHX_LIN[Math.round(D.C[i] * 255)]; } const CL = D.CL;
      for (let y = 0; y < h; y++) for (let i = y * w + lo[y], ie = y * w + hi[y]; i <= ie; i++) { const t = tg[i]; if (zb[i] < -90 || t < base || t >= end) continue; const a = I[t - base], b = I[t - base + 1], c = I[t - base + 2], a3 = a * 3, b3 = b * 3, c3 = c * 3, u = uu[i], v = vv[i], s = 1 - u - v, i4 = i * 4; let q = 0;
        let nx = u * Q[a3] + v * Q[b3] + s * Q[c3], ny = u * Q[a3 + 1] + v * Q[b3 + 1] + s * Q[c3 + 1], nz = u * Q[a3 + 2] + v * Q[b3 + 2] + s * Q[c3 + 2]; const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
        const gw = G[a * 2 + 1] > 1.5, K = gw ? 1 : (nx * Lx + ny * Ly + nz * Lz) * 0.5 + 0.5, rim = !gw && nz < 0.36 && ny + nx * 0.24 > 0.1 ? 0.3 : 0, sp = K >= 0.345 && !gw && nx * hx + ny * hy + nz * hz > 0.982 ? 0.5 * (u * G[a * 2 + 1] + v * G[b * 2 + 1] + s * G[c * 2 + 1]) : 0, fr = K >= 0.485 ? 1.05 : K >= 0.345 ? 0.8 : 0.47, fg = K >= 0.485 ? 1.02 : K >= 0.345 ? 0.71 : 0.34, fb = K >= 0.485 ? 0.97 : K >= 0.345 ? 0.84 : 0.58;
        let r, g, e; if (tc) { r = tc[0]; g = tc[1]; e = tc[2]; } else { r = u * CL[a3] + v * CL[b3] + s * CL[c3]; g = u * CL[a3 + 1] + v * CL[b3 + 1] + s * CL[c3 + 1]; e = u * CL[a3 + 2] + v * CL[b3 + 2] + s * CL[c3 + 2]; }
        if (T) { const tu = u * UV[a * 2] + v * UV[b * 2] + s * UV[c * 2], tv = u * UV[a * 2 + 1] + v * UV[b * 2 + 1] + s * UV[c * 2 + 1], TX = tu <= 0 ? 0 : tu >= 1 ? tw - 1 : (tu * tw) | 0, TY = tv <= 0 ? 0 : tv >= 1 ? tw - 1 : (tv * tw) | 0; q = (TY * tw + TX) * 4; r *= CHX_LIN[T[q]]; g *= CHX_LIN[T[q + 1]]; e *= CHX_LIN[T[q + 2]]; }
        r = r * fr + (r * 0.55 + 0.12) * rim + sp; g = g * fg + (g * 0.55 + 0.12) * rim + sp; e = e * fb + (e * 0.55 + 0.12) * rim + sp; cb[i4] = CHX_SRG[r >= 1 ? 4096 : (r * 4096) | 0]; cb[i4 + 1] = CHX_SRG[g >= 1 ? 4096 : (g * 4096) | 0]; cb[i4 + 2] = CHX_SRG[e >= 1 ? 4096 : (e * 4096) | 0]; cb[i4 + 3] = 255; } };
    let base = 0; for (const p of ps) if (!p.face) { p.b = base; base += p.D.I.length; span(p.V, p.D, p.b, 0); } for (const p of ps) if (!p.face) shade(p.V, p.Q, p.D, p.b, p.b + p.D.I.length, p.T, p.tw, p.tint); for (const p of ps) if (p.face) span(p.V, p.D, 0, 1, p.T, p.tw);
    // 外线：旁边有离镜头更近很多的东西 -> 这一点是线。同时把放大的那一份缩回来（SS×SS 格平均）
    const src = new Uint32Array(cb.buffer, 0, n), ko = [], kx1 = [], ky1 = []; for (const r of [lw, lw * 0.5]) for (let i = 0; i < 8; i++) { const a = i / 8 * chxTau, X = Math.round(Math.cos(a) * r), Y = Math.round(Math.sin(a) * r); kx1.push(X); ky1.push(Y); ko.push(Y * w + X); } const ic = chxRGB(CHX_INK).map(v => Math.round(v * 255)), ink = (255 << 24 | ic[2] << 16 | ic[1] << 8 | ic[0]) >>> 0, R2 = Math.ceil(lw) + 1, W = w / SS, H = h / SS, id = new ImageData(W, H), out = id.data, ac = new Float32Array(W * 4);
    // 深度没有突然变的地方不可能有线：先用 8×8 一块一块标出来，只在标到的块里找线
    const TW = (w >> 3) + 2, tm = new Uint8Array(TW * ((h >> 3) + 2)), th = 0.075 / (Math.ceil(lw * 0.5) * 2); for (let y = 0; y < h; y++) { const e = Math.min(w - 1, hi[y] + 1); for (let x = Math.max(0, lo[y]); x <= e; x++) { const i = y * w + x, z = zb[i]; let d = x ? z - zb[i - 1] : 99; if (d < th && d > -th) d = y ? z - zb[i - w] : 99; if (d < th && d > -th) d = y < h - 1 ? z - zb[i + w] : 99; if (d < th && d > -th) continue; const xa = Math.max(0, x - R2) >> 3, xb = Math.min(w - 1, x + R2) >> 3, ya = Math.max(0, y - R2) >> 3, yb = Math.min(h - 1, y + R2) >> 3; for (let q = ya; q <= yb; q++) for (let k = xa; k <= xb; k++) tm[q * TW + k] = 1; } }
    for (let y = 0; y < h; y++) { const inY = y >= R2 && y < h - R2; let l0 = w, h0 = -1; for (let q = Math.max(0, y - R2); q <= Math.min(h - 1, y + R2); q++) { if (lo[q] < l0) l0 = lo[q]; if (hi[q] > h0) h0 = hi[q]; } l0 = Math.max(0, l0 - R2); h0 = Math.min(w - 1, h0 + R2);
      for (let x = l0; x <= h0; x++) { const i = y * w + x, z = zb[i], fg = z > -90, tk = tm[(y >> 3) * TW + (x >> 3)]; if (!tk && !fg) continue; const safe = inY && x >= R2 && x < w - R2; let e = false; if (tk) for (let k = fg ? 8 : 0; k < 16; k++) { if (!safe) { const X = x + kx1[k], Y = y + ky1[k]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; } const zz = zb[i + ko[k]]; if (zz > -90 && (!fg || zz - z > 0.075)) { e = true; break; } } if (!e && !fg) continue; const c = e ? ink : src[i], j = ((x / SS) | 0) * 4; ac[j] += c & 255; ac[j + 1] += (c >> 8) & 255; ac[j + 2] += (c >> 16) & 255; ac[j + 3]++; }
      if (y % SS === SS - 1) { let j = ((y / SS) | 0) * W * 4; for (let k = 0; k < W * 4; k += 4, j += 4) { const m = ac[k + 3]; if (!m) continue; out[j] = ac[k] / m; out[j + 1] = ac[k + 1] / m; out[j + 2] = ac[k + 2] / m; out[j + 3] = m * 255 / (SS * SS); } ac.fill(0); } }
    const c = chxCv(W, H); c.getContext('2d').putImageData(id, 0, 0); return { c, x: -x0 * S, y: y1 * S };
  }
  // Worker 里面跑的那一件
  const chxWkRun = m => { const d = m.d && chxKey[m.d]; if (m.k === 'mesh') { const M = m.s ? chxScarfM(d, m.l) : chxMesh(d, m.l, 0); return [M, [M.P, M.N, M.U, M.C, M.J, M.W, M.X, M.I].map(a => a.buffer)]; } const r = m.k === 'ras' ? chxRas(m.ps, m.S, m.SS, m.lw) : chxDraw(d, m.o); let c = r.c; if (m.f) { c = chxCv(r.c.width, r.c.height); const g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(r.c, 0, 0); } const b = c.transferToImageBitmap(); return [{ c: b, x: m.f ? b.width - r.x : r.x, y: r.y }, [b]]; };

  // ═══ chx 只在页面 ═══ （上面到这里为止的程式，Worker 也会用到；下面只有页面用）
  // ───────── 在旁边慢慢做（Web Worker）─────────
  // 画小图、省三角形都很花时间。放到另一条线去做，游戏那一条就不会停一下。Worker 的程式 = 这一页里 chx.js 自己的文字（不用多载一份）。开不了 Worker 的手机：回到原来的线，一格做一点点
  let chxWk = null, chxWkBad = 0, chxWkN = 0, chxWkT = 0; const chxWkQ = new Map();
  const chxWkIn = `;self.onmessage = e => { const m = e.data; let r = null, t = []; try { [r, t] = chxWkRun(m); if (m.k === 'mesh') for (const k in chxDat) if (chxDat[k] === r) delete chxDat[k]; } catch (x) { r = null; t = []; } self.postMessage([m.i, r], t); };`;
  const chxWkGet = () => {
    if (chxWk || chxWkBad) return chxWk; try {
      if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' || !OffscreenCanvas.prototype.transferToImageBitmap || window.__chxNoWorker) throw 0;
      let s = '', a = -1; const m0 = '// ═══ chx' + '.js', m1 = '// ═══ chx 只在' + '页面 ═══'; for (const x of document.scripts) if ((a = x.textContent.indexOf(m0)) >= 0) { s = x.textContent; break; } const b = s.indexOf(m1); if (a < 0 || b < a) throw 0;
      const u = URL.createObjectURL(new Blob(['const window = self, document = { createElement: () => new OffscreenCanvas(1, 1), scripts: [] };\n' + s.slice(a, b) + chxWkIn], { type: 'text/javascript' })), w = new Worker(u); setTimeout(() => URL.revokeObjectURL(u), 9000);
      w.onmessage = e => { const f = chxWkQ.get(e.data[0]); chxWkQ.delete(e.data[0]); if (f) f(e.data[1]); }; w.onerror = e => { e.preventDefault && e.preventDefault(); chxWkBad = 1; chxWk = null; try { w.terminate(); } catch (x) { /* 已经停了 */ } const q = [...chxWkQ.values()]; chxWkQ.clear(); q.forEach(f => f(undefined)); };
      chxWk = w;
    } catch (x) { chxWkBad = 1; } return chxWk;
  };
  const chxWkAsk = (m, f) => { const w = chxWkGet(); if (!w) return false; m.i = ++chxWkN; chxWkQ.set(m.i, f); w.postMessage(m); clearTimeout(chxWkT); chxWkT = setTimeout(chxWkEnd, 45000); return true; }, chxWkEnd = () => { if (chxWkQ.size) { chxWkT = setTimeout(chxWkEnd, 20000); return; } if (chxWk) { chxWk.terminate(); chxWk = null; } }; // 45 秒没事做就关掉，还记忆体
  // 模型先在旁边做好。大厅里看得到的人会自动做；游戏也可以自己叫 chxPrep([id...])
  const chxPrepped = {};
  function chxPrep(whos, team, lv) { if (!chxWkGet()) return false; for (const w of [].concat(whos)) { const d = w && w.id ? w : chxOf(w); if (chxKey[d.id] !== d) return false; for (const l of lv || [1, 2, 3, 0]) for (const s of team ? [0, 1] : [0]) { const k = d.id + 'm' + l + (s ? 's' : ''); if (chxDat[k] || chxPrepped[k]) continue; chxPrepped[k] = 1; chxWkAsk({ k: 'mesh', d: d.id, l, s }, M => { delete chxPrepped[k]; if (!chxDat[k]) { if (M) chxDat[k] = M; else chxJob(() => { if (chxDat[k]) return false; s ? chxScarfM(d, l) : chxMesh(d, l, 0); }); } }); } } return true; }

  // ───────── 2D 小图：每个人物 × 画面上的大小一盒，盒里每个姿势一张 ─────────
  // 刚好那么大、对准像素贴上去最快（放大缩小要 16 倍时间），所以按实际大小画。没画好的先借最像的一张，不会停下来等
  const chxBoxes = [], chxHi = [], chxLos = [[], [], [], []], chxLo = { get length() { return chxLos[0].length + chxLos[1].length + chxLos[2].length + chxLos[3].length; }, shift() { for (const q of chxLos) if (q.length) return q.shift(); } }, chxStill = new Map(); let chxPxN = 0, chxFly = 0, chxSyncT = -1, chxSyncB = 0, chxAnN = 0, chxPumpOn = 0;
  const CHX_NOW = () => performance.now();
  const chxBoxOf = (d, S, tc, ev) => { for (const b of chxBoxes) if (b.d === d && b.S === S && b.tc === tc && b.ev === ev) return b; const b = { d, S, tc, ev, m: new Map(), sh: [], last: null, asked: new Set() }; chxBoxes.push(b); return b; };
  const chxFree = s => { chxPxN -= s.w * s.h; if (s.c.close) s.c.close(); };
  const chxKeep = (b, code, r) => { // 收进盒里；太多就丢掉最久没用的
    if (b.m.has(code)) { if (r.c.close) r.c.close(); return b.m.get(code); } const s = { c: r.c, x: r.x, y: r.y, w: r.c.width, h: r.c.height, S: b.S, code, u: CHX_NOW() }; b.m.set(code, s); b.last = s; chxPxN += s.w * s.h;
    if (chxPxN > 12e6) { const all = []; for (const q of chxBoxes) for (const x of q.m.values()) if (x !== s) all.push([x.u, q, x]); all.sort((p, q) => p[0] - q[0]); for (const [, q, x] of all) { if (chxPxN < 9.5e6) break; q.m.delete(x.code); q.asked.delete(x.code); if (q.last === x) q.last = null; chxFree(x); } for (let i = chxBoxes.length - 1; i >= 0; i--) if (!chxBoxes[i].m.size && chxBoxes[i] !== b) chxBoxes.splice(i, 1); }
    return s;
  };
  const chxMake = j => { const r = chxDraw(j.b.d, j.o); if (!j.f) return r; const c = chxCv(r.c.width, r.c.height), g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(r.c, 0, 0); return { c, x: c.width - r.x, y: r.y }; };
  const chxPump = () => { // 有 Worker：一次给它两件；没有：一格最多画 4 毫秒
    while (chxFly < 2 && (chxHi.length || chxLo.length)) { const j = chxHi.length ? chxHi.shift() : chxLo.shift(); if (j.b.m.has(j.code)) continue; if (!j.ext && chxWkAsk({ k: 'spr', d: j.b.d.id, o: j.o, f: j.f }, r => { chxFly--; if (r) chxKeep(j.b, j.code, r); else { if (r === null) j.ext = 1; chxHi.push(j); } if (j.ok) j.ok(); chxPump(); })) { chxFly++; continue; } chxHi.push(j); if (!chxPumpOn) { chxPumpOn = 1; requestAnimationFrame(chxPumpF); } return; }
  }, chxPumpF = () => { chxPumpOn = 0; const t = CHX_NOW(); do { const j = chxHi.shift() || chxLo.shift(); if (!j) break; if (!j.b.m.has(j.code)) chxKeep(j.b, j.code, chxMake(j)); if (j.ok) j.ok(); } while (CHX_NOW() - t < 4); if (chxHi.length || chxLo.length) chxPump(); };
  const chxAsk = (b, code, o, f, ext, lo) => { if (b.asked.has(code)) return; b.asked.add(code); const j = { b, code, o, f, ext }; if (lo) chxLos[lo - 1].push(j); else { chxHi.push(j); if (chxHi.length > 400) { const x = chxHi.shift(); x.b.asked.delete(x.code); } } chxPump(); };
  const chxFrames = A => (A.loop ? Math.max(6, Math.min(12, Math.round(A.d * (A.d > 2 ? 4 : 14)))) : Math.max(4, Math.round(A.d * 16)));
  const CHX_YV = { side: 1.0, front: 0.25, back: Math.PI - 0.3, top: 0.6 }, CHX_VI = { side: 13, front: 14, back: 15, top: 16 }, CHX_MI = {}; CHX_MOOD.forEach((m, i) => (CHX_MI[m] = i)); const CHX_FIX = { happy: 1, hurt: 1, ko: 1 };
  // x,y = 脚底；h = 身高（像素）；t = 秒；view 'side'|'front'|'back'|'top'；yaw = 自己转（弧度，0 = 脸向画面下 / 看你，π/2 = 向右）；now: true = 一定马上画好（测试、截图用）
  const CHX_O0 = {}, chxTcs = {}, chxTeamC = t => chxTcs[t] || (chxTcs[t] = chxSolid2(CHX_TEAM[t] || t));
  function chx2(ctx, who, x, y, h, o = CHX_O0) {
    if (!(h > 1)) return; const tr = ctx.getTransform(), a = tr.a, d4 = tr.d, flat = tr.b === 0 && tr.c === 0 && Math.abs(Math.abs(a) - d4) < 1e-4 && !o.rot, dpr = Math.min(3, Math.max(0.5, flat ? d4 : Math.hypot(a, tr.b)));
    const d = chxOf(who), an = CHX_AN[o.anim] ? o.anim : 'idle', A = CHX_AN[an], t = o.t || 0, view = CHX_VI[o.view] ? o.view : 'side', H = h * dpr, n = chxFrames(A), k = A.loop ? ((t / A.d) % 1 + 1) % 1 : Math.max(0, Math.min(1, t / A.d)), fr = A.loop ? Math.floor(k * n) % n : Math.round(k * n), top = view === 'top';
    const yq = o.yaw == null ? -1 : ((Math.round(o.yaw / (Math.PI / 6)) % 12) + 12) % 12; let flip = yq >= 0 ? yq > 6 : o.dir === -1; const yi = yq < 0 ? CHX_VI[view] : yq > 6 ? 12 - yq : yq; const fc = flip; if (flat && a < 0) flip = !flip; // fc = 他自己要不要左右反；flip = 画面上要不要反
    const mood = CHX_MI[o.mood] != null ? o.mood : A.m || 'ok', bl = A.shut && !o.mood ? 2 : an === 'idle' && !CHX_FIX[mood] && (t + chxHashOf(d, who) % 40 / 10) % 3.8 < 0.13 ? 2 : 0, tc = o.team == null ? null : chxTeamC(o.team), aim = o.aim ? Math.max(-7, Math.min(7, Math.round(o.aim * 4))) : 0, ev = o.even ? 1 : 0;
    if (A.ix == null) A.ix = chxAnN++; const base = (A.ix * 32 + yi) * 1024 + CHX_MI[mood] * 64 + (aim + 8) * 2 + (top ? 1 : 0), code = ((base * 4 + bl) * 32 + fr) * 2 + (flip && !o.rot ? 1 : 0), ext = !A.tab;
    // 大小：有刚好这么大的盒就用；一直在变（镜头拉远拉近）就先借差不多大的，停下来才画刚好的
    let b = null, nr = null, nd = 9; const Hi = Math.max(8, Math.round(H)); for (const q of chxBoxes) { if (q.d !== d || q.tc !== tc || q.ev !== ev) continue; const df = Math.abs(q.S - H) / H; if (df < 0.006 || Math.abs(q.S - H) < 0.75) { b = q; break; } if (q.m.size && df < nd) { nd = df; nr = q; } }
    if (!b) { let s = chxStill.get(who); if (!s) { if (chxStill.size > 60) chxStill.clear(); chxStill.set(who, (s = { H: 0, n: 0 })); } if (Math.abs(s.H - H) < 0.75) s.n++; else { s.H = H; s.n = 0; } if (!nr || nd > 0.14 || s.n > 10 || o.fit) b = chxBoxOf(d, Hi, tc, ev); }
    const mk = (S, bl, f) => ({ lod: S >= 100 ? (S > 300 ? -1 : 0) : 1, yaw: yi > 12 ? CHX_YV[view] : yi * Math.PI / 6, el: top ? 0.85 : 0.1, anim: an, k: f / n, t: 0, mood, bl, S, team: tc, aim: aim / 4, even: ev });
    const B = b || nr; let s = B.m.get(code) || null;
    if (!s) {
      // 一张都没有：大厅画过他的头像就马上画一张（很快），不然等旁边的线
      const sync = o.now || (!B.last && !(nr && nr.last) && (ext || !!chxPix['s' + d.id] || !chxWkGet())); if (sync) { const t0 = CHX_NOW(); if (t0 - chxSyncT > 14) { chxSyncT = t0; chxSyncB = 9; } if (o.now || chxSyncB > 0) { s = chxKeep(B, code, chxMake({ b: B, o: mk(B.S, bl, fr), f: code & 1 })); chxSyncB -= CHX_NOW() - t0; } }
      if (!s) chxAsk(B, code, mk(B.S, bl, fr), code & 1, ext); // 这一张快快做，同一个动作的其他格排在后面
      if (!B.asked.has('a' + base + '/' + (code & 1))) { B.asked.add('a' + base + '/' + (code & 1)); for (let i = 0; i < (A.loop ? n : n + 1); i++) { const c = ((base * 4 + (A.shut && !o.mood ? 2 : 0)) * 32 + i) * 2 + (code & 1); if (!B.m.has(c)) chxAsk(B, c, mk(B.S, A.shut && !o.mood ? 2 : 0, i), code & 1, ext, i % 4 === 0 ? 1 : i % 2 === 0 ? 2 : 3); } }
      if (!s) { // 借：左右反过来的 → 同动作别的格 → 别的大小 → 最后画的那一张
        const fl = code & 1, fb = (q, f) => { if (q) for (let i = 0; i <= n; i++) { let r = q.m.get((base * 128 + fr - i) * 2 + f); if (r && i <= fr) return r; r = q.m.get((base * 128 + fr + i) * 2 + f); if (r && i + fr <= n) return r; } return null; };
        s = B.m.get(code ^ 1) || fb(B, fl) || fb(B, fl ^ 1) || (nr && (nr.m.get(code) || fb(nr, fl) || fb(nr, fl ^ 1))) || B.last || (nr && nr.last) || null;
      }
    }
    const rc = o.ring || tc, al = o.alpha, g0 = ctx.globalAlpha; if (al != null) ctx.globalAlpha = g0 * al; if (s) s.u = chxClock();
    if (flat && b && (!s || (s.S === b.S && (s.code & 1) === (flip ? 1 : 0)))) { // 对准像素，直接贴
      const X = a * x + tr.e, Y = d4 * y + tr.f; ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (o.shadow !== false || rc) { const sh = o.shadow !== false, F = b.sh; let q = null; for (let i = 0; i < F.length; i++) if (F[i].rc === rc && F[i].sh === sh && F[i].top === top) { q = F[i]; break; } if (!q) { const w = Math.ceil(H * 0.31 + 2), z = Math.ceil(H * (top ? 0.225 : 0.1) + 2), c = chxCv(w * 2, z * 2), g = c.getContext('2d'); g.translate(w, z); chxFoot2(g, H, top, sh, rc); q = { c, w, z, rc, sh, top }; F.push(q); } ctx.drawImage(q.c, Math.round(X) - q.w, Math.round(Y) - q.z); }
      if (s) ctx.drawImage(s.c, Math.round(X - s.x), Math.round(Y - s.y)); ctx.setTransform(tr); if (al != null) ctx.globalAlpha = g0; if (!s) chxBlob2(ctx, d, x, y, h); return;
    }
    const q = s ? h / s.S : 1; ctx.translate(x, y); if (o.shadow !== false || rc) chxFoot2(ctx, h, top, o.shadow !== false, rc);
    if (!s) chxBlob2(ctx, d, 0, 0, h); else { const sf = s.code & 1; if (fc && !sf) ctx.scale(-1, 1); if (o.rot) { ctx.translate(0, -h * 0.45); ctx.rotate(fc && sf ? -o.rot : o.rot); ctx.translate(0, h * 0.45); } if (!fc && sf) ctx.scale(-1, 1); ctx.drawImage(s.c, -s.x * q, -s.y * q, s.w * q, s.h * q); }
    ctx.setTransform(tr); if (al != null) ctx.globalAlpha = g0;
  }
  let chxClk = 0, chxClkT = 0; const chxClock = () => { if (!chxClkT) chxClkT = setTimeout(() => { chxClkT = 0; }, 200), chxClk = CHX_NOW(); return chxClk; };
  const chxHashes = new Map(), chxHashOf = (d, who) => { if (typeof who !== 'string') return d.hh == null ? (d.hh = chxHash(d.id)) : d.hh; let h = chxHashes.get(who); if (h == null) { if (chxHashes.size > 200) chxHashes.clear(); chxHashes.set(who, (h = chxHash(d.id + who))); } return h; };
  // 脚下的影子和圈
  const chxFoot2 = (g, h, top, sh, rc) => { if (sh) { g.fillStyle = 'rgba(28,18,56,.28)'; g.beginPath(); g.ellipse(0, 0, h * 0.24, h * (top ? 0.17 : 0.06), 0, 0, chxTau); g.fill(); } if (rc) { g.strokeStyle = rc; g.lineWidth = Math.max(1.5, h * 0.035); g.beginPath(); g.ellipse(0, 0, h * 0.28, h * (top ? 0.2 : 0.075), 0, 0, chxTau); g.stroke(); } };
  // 还没有任何一张图的那一两格：先画一个影子人（他的颜色）
  const chxBlob2 = (g, d, x, y, h) => { g.fillStyle = d.c && d.c[0] || '#b9a6d8'; g.beginPath(); g.ellipse(x, y - h * 0.26, h * 0.17, h * 0.24, 0, 0, chxTau); g.fill(); g.beginPath(); g.ellipse(x, y - h * 0.7, h * 0.24, h * 0.26, 0, 0, chxTau); g.fill(); };
  // 别的模型（枪、怪）也可以这样画成小图：key = 哪一张，grp = 哪一种（还没好就先借同一种最后那张），make = () => ({ps, S, SS, lw})。还没有任何一张时回 null
  const chxRs = new Map(), chxRsL = new Map(); let chxRsP = 0;
  function chxRas2(key, grp, make) {
    const s = chxRs.get(key); if (s) { if (s.c) { s.u = chxClock(); return s; } return chxRsL.get(grp) || null; } const e = { c: null, x: 0, y: 0, w: 0, h: 0, u: chxClock(), key }; chxRs.set(key, e);
    const put = r => { e.c = r.c; e.x = r.x; e.y = r.y; e.w = r.c.width; e.h = r.c.height; e.u = CHX_NOW(); chxRsL.set(grp, e); chxRsP += e.w * e.h; if (chxRsP > 6e6) for (const q of [...chxRs.values()].filter(q => q.c && q !== e).sort((a, b) => a.u - b.u)) { if (chxRsP < 4.5e6) break; chxRs.delete(q.key); chxRsP -= q.w * q.h; for (const [g, v] of chxRsL) if (v === q) chxRsL.delete(g); if (q.c.close) q.c.close(); } }, now = () => { const m = make(); put(chxRas(m.ps, m.S, m.SS, m.lw)); };
    if (!chxRsL.has(grp) && CHX_NOW() - chxSyncT > 14) { chxSyncT = CHX_NOW(); chxSyncB = 0; now(); return e; }
    if (!chxWkAsk({ k: 'ras', ...make() }, r => { if (r) put(r); else chxJob(now); })) chxJob(now); return chxRsL.get(grp) || null;
  }
  // 先把会用到的画好（倒数 3-2-1 的时候叫一次，进场就不会借图）：chx2Warm(['🦊', id2], 96, ['idle','run','jump'], {view:'side'})。回传 Promise
  function chx2Warm(whos, h, anims, o = {}) {
    const c = chxCv(2), g = c.getContext('2d'), dpr = o.dpr || Math.min(3, window.devicePixelRatio || 1); g.setTransform(dpr, 0, 0, dpr, 0, 0); for (const w of [].concat(whos)) for (const a of anims) { const A = CHX_AN[a]; if (!A) continue; const n = chxFrames(A); for (let i = 0; i < (A.loop ? n : n + 1); i++) chx2(g, w, -999, 0, h, { ...o, fit: 1, shadow: false, anim: a, t: (i + 0.01) * A.d / n }); }
    return new Promise(ok => { const t0 = CHX_NOW(), go = () => (!chxHi.length && !chxLo.length && !chxFly) || CHX_NOW() - t0 > 15000 ? ok() : setTimeout(go, 25); go(); });
  }

  // 自己另外画的小图（例如只画头）也可以用这个存
  const chxSpr = new Map(), chxLast = {}; let chxSprPx = 0, chxBudT = 0, chxBud = 0, chxBudOn = 0;
  // 一格画面加满一次（跟着 requestAnimationFrame，不看时钟：慢的一格不可以自己加满好几次）；画面停了（切去别的 app）就 0.25 秒加一次
  const chxBudTick = () => { chxBudT = performance.now(); chxBud = 7; if (chxBudOn > 1) { chxBudOn = 1; requestAnimationFrame(chxBudTick); } else chxBudOn = 0; };
  const chxSprite = (key, last, make) => { // 有就拿；没有就画，一格最多花 7 毫秒，画不完先用上一张
    let s = chxSpr.get(key); const now = performance.now(); if (now - chxBudT > 250) { chxBudT = now; chxBud = 7; } if (!chxBudOn) requestAnimationFrame(chxBudTick); chxBudOn = 2;
    if (s) { chxSpr.delete(key); chxSpr.set(key, s); } else { const old = chxLast[last]; if (chxBud <= 0 && old) return old; s = make(); chxSpr.set(key, s); chxSprPx += s.c.width * s.c.height; for (const [k, v] of chxSpr) { if (chxSprPx < 12e6) break; chxSprPx -= v.c.width * v.c.height; chxSpr.delete(k); } const dt = performance.now() - now; chxBud -= dt; }
    chxLast[last] = s; return s;
  };
  const chxSolid2 = c => (/^#[0-9a-f]{6}$/i.test(c) ? c : /^#[0-9a-f]{3}$/i.test(c) ? '#' + [1, 2, 3].map(i => c[i] + c[i]).join('') : '#ff4d4d');
  // 头像：头和肩膀，透明底。同步回传 data URL，画过的存着
  const chxIm = {};
  function chxImg(who, px = 96, mood = 'ok') {
    const d = chxOf(who); if (typeof who === 'string' && !Object.prototype.hasOwnProperty.call(chxKey, who) && !d.pre) { d.pre = 1; setTimeout(() => chxPrep(d, 0, [1, 2, 3]), 1500); } // 房间里有这个人：3D 的模型先在旁边做好，开始玩就不用等
    const S = px <= 64 ? 64 : px <= 128 ? 128 : 256, k = d.id + S + mood; if (chxIm[k]) return chxIm[k];
    // 框：头 + 耳朵 / 帽子整个看得到，下面切到胸口，正方形
    const r = chxDraw(d, { lod: S > 128 ? -1 : 0, even: 1, yaw: -0.42, el: 0.06, anim: 'idle', k: 0.25, t: 0, mood, S: S * (d.s.pz || 1.22), box: (D, V, a, b, c, y1) => { const y0 = 0.36, h = Math.max(0.68, y1 - y0 + 0.03), cx = V.length ? (() => { let lo = 9, hi = -9; for (let i = 0; i < V.length / 3; i++) if (D.J[i * 4] === 2) { lo = Math.min(lo, V[i * 3]); hi = Math.max(hi, V[i * 3]); } return (lo + hi) / 2; })() : 0; return [cx - h / 2, cx + h / 2, y0, y0 + h]; } });
    const c = chxCv(S), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(r.c, 0, 0, S, S); return (chxIm[k] = c.toDataURL('image/webp', 0.92));
  }

  // ───────── 头像：avatar() 只加一个 class，图放在样式表里（画面重画多少次都不用再读图）─────────
  const chxCss = {}, chxCssQ = []; let chxCssT = 0, chxCssEl = null;
  const chxCssGo = () => {
    chxCssT = 0; const d = chxCssQ.shift(); if (!d) return;
    try {
      const u = chxImg(d.id, 128); if (!chxCssEl) { chxCssEl = document.createElement('style'); chxCssEl.id = 'chxCss'; document.head.appendChild(chxCssEl); }
      chxCssEl.appendChild(document.createTextNode(`.av.chr.cxp-${d.id}.cxp-${d.id}{font-size:0;text-shadow:none;background:url(${u}) center/100% 100% no-repeat,radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--c) 45%,#fff),var(--c) 74%)}.cxp-${d.id}>.cxi,.cxi.cxp-${d.id}{background-image:url(${u})}`));
    } catch (e) { console.warn('chx portrait', e); } // 画不到就继续看到原来的 emoji
    if (chxCssQ.length) chxCssT = setTimeout(chxCssGo, 8);
  };
  const chxCls = who => { const d = chxOf(who); if (!chxCss[d.id]) { chxCss[d.id] = 1; chxCssQ.push(d); if (!chxCssT) chxCssT = setTimeout(chxCssGo, 0); } return 'cxp-' + d.id; };

  // 主页那个会动的小人：放一个 <canvas data-chx="🦊">，叫 chxLive(canvas)。画布不在画面上了就自己停
  function chxLive(cv, who) {
    let k = who, t0 = performance.now(), an = 'wave', last = 0, shown = null; const g = cv.getContext('2d');
    const go = now => {
      if (!cv.isConnected) return; requestAnimationFrame(go); if (now - last < 60) return; last = now; const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) return;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const t = Math.max(0, now - t0) / 1000; if (an !== 'idle' && t > 1.7) { an = 'idle'; t0 = now; } chx2(g, k, w / 2, h - 12, h * 0.68, { anim: an, t, view: 'front', now: k !== shown }); shown = k;
    }; requestAnimationFrame(go);
    return { set(w) { k = w; an = 'wave'; t0 = performance.now(); } };
  }

  // ───────── 选人画面 ─────────
  // chxPick({cur:'🦊', ok(emoji){…}, taken:[{id, c:'#颜色', n:'Ali'}], alive(){ return true }})：全屏，选好按「就是你」才算
  let chxPk = null;
  function chxPick(o = {}) {
    if (chxPk) chxPk.close(); const el = document.createElement('div'); const CS = [...CHX.filter(d => d.main), ...CHX_BOT]; let i = Math.max(0, CS.indexOf(chxOf(o.cur))); const now0 = i, taken = o.taken || [];
    el.className = 'chx-pk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '选你的人物');
    el.innerHTML = `<div class="chx-st"><canvas class="c2"></canvas><canvas class="c3" hidden></canvas><div class="chx-say"><span></span></div><button class="chx-ar l" data-go="-1" aria-label="上一个">‹</button><button class="chx-ar r" data-go="1" aria-label="下一个">›</button><button class="chx-x" id="chxX" aria-label="关掉">×</button><div class="chx-nm"><b></b><i></i></div></div>
      <div class="chx-side"><div class="chx-gr">${CS.map((d, j) => { const t = taken.filter(p => chxOf(p.id) === d); return `${j && d.main !== CS[j - 1].main || !j ? `<h6>${d.main ? '主角' : '大家'}</h6>` : ''}<button class="${d.main ? 'mn ' : ''}${chxCls(d.id)}" data-cx="${j}" style="--a:${d.c[0]};--b:${d.bg || d.c[1]}" aria-label="${d.n}，${d.tag}"><span class="cxi"></span><em>${d.n}</em>${t.length ? `<u>${t.slice(0, 3).map(p => `<s style="background:${p.c}"></s>`).join('')}</u>` : ''}</button>`; }).join('')}</div>
      <div class="chx-ft"><button class="btn gold big" id="chxOk"></button></div></div>`;
    document.body.appendChild(el); const q = s => el.querySelector(s), st = q('.chx-st'), c2 = q('.c2'), c3 = q('.c3'), g = c2.getContext('2d');
    let dead = false, an = 'wave', at = 0, yaw = 0, yv = 0, pop = 0, W = 0, H = 0, T3 = null, last = performance.now(), slow = 0, seen = 0, last2 = 0, bye = 0;
    const d = () => CS[i];
    const make3 = () => { if (!T3) return; if (T3.c) T3.c.dispose(); T3.c = chx3(d().id, { h: 1, hd: true, ring: false, recv: true }); T3.s.add(T3.c.g); T3.c.set('wave', { once: true, then: 'dance1' }); T3.top.color.set(d().bg || d().c[1]); T3.rim.color.set('#fff3dc'); };
    const show = (j, tap) => {
      i = (j + CS.length) % CS.length; an = 'wave'; at = 0; yaw = 0; yv = 0; pop = 0; el.style.setProperty('--a', d().c[0]); el.style.setProperty('--b', d().bg || d().c[1]);
      q('.chx-nm b').textContent = d().n; q('.chx-nm i').textContent = d().tag; const sy = q('.chx-say'); sy.firstChild.textContent = d().line; sy.style.animation = 'none'; void sy.offsetWidth; sy.style.animation = '';
      const who = taken.filter(p => chxOf(p.id) === d()).map(p => p.n); q('.chx-nm i').textContent = d().tag + (who.length ? '（' + who.slice(0, 2).join('、') + ' 也选了）' : ''); q('#chxOk').textContent = i === now0 && o.cur ? '继续用' + d().n : '就是你了，' + d().n + '！';
      el.querySelectorAll('[data-cx]').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); const b = el.querySelector('[data-cx].on'), gr = q('.chx-gr'); if (b && tap !== 2) { const a = b.offsetTop - gr.offsetTop; if (a < gr.scrollTop || a + b.offsetHeight > gr.scrollTop + gr.clientHeight) gr.scrollTop = a - 20; }
      if (tap) { sfx.unlock(); sfx.pop(); } make3();
    };
    const close = () => { if (dead) return; dead = true; if (T3) { if (T3.c) T3.c.dispose(); T3.junk.forEach(x => x.dispose()); T3.r.dispose(); try { T3.r.forceContextLoss(); } catch {} T3 = null; } removeEventListener('keydown', key); el.remove(); chxPk = null; if (o.off) o.off(); };
    const yes = () => { if (bye) return; bye = performance.now() + 620; an = 'cheer'; at = 0; if (T3 && T3.c) { T3.c.set('cheer', { t: 0 }); T3.c.face('happy'); } sfx.win(); el.classList.add('ok'); if (o.ok) o.ok(d().k); setTimeout(close, 640); };
    const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(i - 1, 1); else if (e.key === 'ArrowRight') show(i + 1, 1); else if (e.key === 'Enter' && !(e.target && e.target.closest && e.target.closest('.chx-pk button'))) yes(); else return; e.preventDefault(); e.stopPropagation(); }; addEventListener('keydown', key);
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.cx != null) show(+b.dataset.cx, 2); else if (b.dataset.go) show(i + +b.dataset.go, 1); else if (b.id === 'chxX') { sfx.tap(); close(); } else if (b.id === 'chxOk') yes(); });
    // 手指：慢慢拖 = 转身看背面；快快一扫 = 换下一个
    let dr = null; st.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; dr = { x: e.clientX, x0: e.clientX, t: e.timeStamp }; try { st.setPointerCapture(e.pointerId); } catch {} });
    st.addEventListener('pointermove', e => { if (!dr) return; const v = (e.clientX - dr.x) * 0.012; yaw += v; yv = v * 30; dr.x = e.clientX; });
    const up = e => { if (!dr) return; const dx = e.clientX - dr.x0, dt = e.timeStamp - dr.t; dr = null; if (dt < 900 && Math.abs(dx) > 45 && Math.abs(dx) / Math.max(1, dt) > 0.25) show(i + (dx < 0 ? 1 : -1), 1); }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', () => { dr = null; });
    const init3 = () => { // 有 three 才起；起不到就一直用 2D
      if (dead || T3 || !window.THREE) return; const T = THREE; let r; try { r = new T.WebGLRenderer({ canvas: c3, antialias: true, alpha: true }); } catch { return; }
      const s = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 30), junk = [], keep = x => (junk.push(x), x), top = keep(new T.MeshToonMaterial()), rim = keep(new T.MeshToonMaterial()); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      s.add(new T.HemisphereLight(0xfff4e2, 0x8f86c8, 1.15)); const sun = new T.DirectionalLight(0xfff1dd, 2.3); sun.position.set(-1.6, 3.4, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.8, bottom: -0.6, near: 0.5, far: 8 }); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.02; s.add(sun);
      const disc = (a, b, h, y, m) => { const x = new T.Mesh(keep(new T.CylinderGeometry(a, b, h, 48)), m); x.position.y = y; x.receiveShadow = true; s.add(x); }; disc(0.5, 0.53, 0.07, -0.036, top); disc(0.6, 0.64, 0.08, -0.111, rim);
      T3 = { r, s, cam, junk, top, rim, c: null, w: 0, sun }; make3(); c3.hidden = false; c2.hidden = true;
    };
    const drop3 = () => { if (!T3) return; if (T3.c) T3.c.dispose(); T3.junk.forEach(x => x.dispose()); T3.r.dispose(); T3 = null; c3.hidden = true; c2.hidden = false; };
    const loop = now => {
      if (dead) return; if (!el.isConnected || (!bye && o.alive && !o.alive())) return close(); requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(0.05, Math.max(0, raw)); last = now; W = st.clientWidth; H = st.clientHeight; if (!W || !H) return;
      at += dt; pop = Math.min(1, pop + dt * 3.6); if (!dr) { yaw += yv * dt; yv *= Math.exp(-dt * 5); if (Math.abs(yv) < 0.2) yaw -= yaw * Math.min(1, dt * 2.2) * (Math.abs(yaw) < 9 ? 1 : 0); }
      const e = 1 - Math.pow(1 - pop, 3), sc = 0.72 + 0.28 * e + Math.sin(pop * Math.PI) * 0.09;
      if (T3) {
        const { r, s, cam, c } = T3, dpr = Math.min(2, window.devicePixelRatio || 1) / (slow ? 1.6 : 1); if (T3.w !== W + '|' + H + '|' + dpr) { T3.w = W + '|' + H + '|' + dpr; r.setPixelRatio(dpr); r.setSize(W, H, false); cam.aspect = W / H; const D = Math.max(1.78 / (2 * Math.tan(12 * Math.PI / 180)), 1.35 / (2 * Math.tan(12 * Math.PI / 180) * cam.aspect)); cam.position.set(0, 0.56 + D * 0.1, D); cam.lookAt(0, 0.49, 0); cam.updateProjectionMatrix(); }
        if (c.anim() === 'dance1' && at > 4.6 && !bye) c.set('idle'); c.g.rotation.y = -0.22 + yaw; c.g.scale.setScalar(sc); c.g.position.y = Math.sin(pop * Math.PI) * 0.12; c.tick(dt); r.render(s, cam);
        if (raw > 0.075 && raw < 1) { if (++seen > 14) { seen = 0; if (slow) drop3(); else slow = 1; } } // 太慢（没有显卡的电脑）：先降画质，还是慢就用 2D
      } else if (now - last2 > 45) {
        last2 = now; const dpr = Math.min(1.5, window.devicePixelRatio || 1), h = Math.min(H * 0.6, 290); if (c2.width !== Math.round(W * dpr) || c2.height !== Math.round(H * dpr)) { c2.width = Math.round(W * dpr); c2.height = Math.round(H * dpr); } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const y = H * 0.8;
        g.fillStyle = '#fff3dc'; g.beginPath(); g.ellipse(W / 2, y + 13, h * 0.5, h * 0.13, 0, 0, chxTau); g.fill(); g.fillStyle = 'rgba(20,10,40,.28)'; g.fill(); g.fillStyle = d().bg || d().c[1]; g.beginPath(); g.ellipse(W / 2, y + 2, h * 0.43, h * 0.105, 0, 0, chxTau); g.fill();
        if (an === 'wave' && at > 1.5) { an = 'dance1'; at = 0; } if (an === 'dance1' && at > 3 && !bye) { an = 'idle'; at = 0; } chx2(g, d().id, W / 2, y, h * sc, { anim: an, t: at, view: 'front', yaw: Math.abs(yaw) > 0.3 ? 0.25 + yaw : undefined });
      }
    };
    show(i); requestAnimationFrame(loop); if (typeof cmLoad3 === 'function') cmLoad3().then(ok => ok && init3()).catch(() => {});
    return (chxPk = { el, close, show, ok: yes, is3: () => !!T3 });
  }
