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
  const chxRGB = c => chxHex[c] || (chxHex[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255));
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
    const P = [], U = [], C = [], J = [], W = [], O = [], I = [], bind = chxBind(d, 1), H = d.s.head, dY = chxLeg(d), er = lod < 0 ? 0.0007 : lod ? 0.014 : 0.0056, q = lod < 0 ? 1 : lod ? 0.4 : 0.6, hc = [bind[2][0] + (H.c[0] || 0), bind[2][1] + H.c[1], bind[2][2] + H.c[2]];
    const seg = (n, R) => { const k = Math.min(n * (lod < 0 ? 1.1 : 1), Math.PI * Math.sqrt((R || 0.05) / (2 * er))); return Math.max(lod < 0 ? 6 : 4, Math.round(k / 2) * 2); }; // 圆的误差小过 er
    const oln = (o, R) => (o.ol != null ? o.ol : R < 0.011 ? 0 : 0.3 + 0.7 * chxSS(0.012, 0.045, R)); // 小零件外线细，免得变成刮痕
    const skip = (R, o) => lod === 1 && !o.keep && R < 0.0085;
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
  // Fx Fy Fz Fp Fw / G*：左 / 右脚从站的位置移多少、脚尖往下、脚尖往外；ta tb 尾巴；ea 耳朵；aw 要不要跟着瞄准上下；st 手臂拉长（0.3 = 长三成）
  const CHX_PK = 'x y z ra rb rc sq hx hy hz ha hb hc ca cb cc na nb nc Lx Ly Lz Le La Lb Lc Ll Rx Ry Rz Re Ra Rb Rc Rl Fx Fy Fz Fp Fw Gx Gy Gz Gp Gw ta tb ea aw st gd'.split(' ');
  const chxP0 = d => { const o = {}; for (const k of CHX_PK) o[k] = 0; o.sq = 1; o.Lx = o.Rx = 0.4 + (d.s.armOut || 0); o.Ly = o.Ry = -0.88; o.Lz = o.Rz = 0.12; o.Le = o.Re = 0.25; o.Fw = o.Gw = 0.18; return o; };
  const chxMixP = (a, b, t) => { const o = {}; for (const k of CHX_PK) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
  function chxSolve(d, bind, p, aim, sec) { // 姿势 -> 每根骨头的 [四元数], [位置]
    const Q = [], T = [], sub = (a, b) => [bind[a][0] - bind[b][0], bind[a][1] - bind[b][1], bind[a][2] - bind[b][2]], A = (aim || 0) * p.aw;
    const Rq = chxQe(p.ra, p.rb, p.rc), c = [0, 0.42, 0], rc = chxQv(Rq, c), root = { q: Rq, p: [p.x + c[0] - rc[0], p.y + c[1] - rc[1], p.z + c[2] - rc[2]], sy: p.sq, sx: 1 / Math.sqrt(p.sq) };
    const qh = chxQe(p.ha, p.hb, p.hc), ph = [bind[0][0] + p.hx, bind[0][1] + p.hy, bind[0][2] + p.hz]; Q[0] = qh; T[0] = ph;
    const qc = chxQe(p.ca - A * 0.35, p.cb, p.cc), Wc = chxQm(qh, qc); Q[1] = qc; T[1] = sub(1, 0); const pc = chxQv(qh, T[1]).map((v, i) => v + ph[i]);
    Q[2] = chxQm(chxQi(Wc), chxQe(p.na - A * 0.55, p.nb, p.nc)); T[2] = sub(2, 1);
    for (const [k, sd, i] of [['L', 1, 3], ['R', -1, 6]]) {
      const sr = 1 + p.st, a = (bind[i][1] - bind[i + 1][1]) * sr, b = (bind[i + 1][1] - bind[i + 2][1]) * sr, l = a + b, e = p[k + 'e'], str = v => [v[0] * sr, v[1] * sr, v[2] * sr];
      let v = [p[k + 'x'] * sd * l, p[k + 'y'] * l, p[k + 'z'] * l]; if (A) v = chxQv(chxQe(-A * 0.8, 0, 0), v);
      const iW = chxQi(Wc), [u, f] = chxIK(chxQv(iW, v), a, b, chxQv(iW, [sd * (0.35 + e), -0.25 + e * 0.35, -1 + e * 0.7]), 1);
      Q[i] = u; T[i] = sub(i, 1); Q[i + 1] = f; T[i + 1] = str(sub(i + 1, i)); T[i + 2] = str(sub(i + 2, i + 1));
      const hq = chxQe(p[k + 'a'], p[k + 'b'] * sd, p[k + 'c'] * sd), lk = p[k + 'l'];
      Q[i + 2] = lk > 0.001 ? chxQl(hq, chxQm(chxQi(chxQm(chxQm(Wc, u), f)), chxQm(chxQe(-A, 0, 0), hq)), lk) : hq;
    }
    for (const [k, sd, i] of [['F', 1, 9], ['G', -1, 12]]) {
      const a = bind[i][1] - bind[i + 1][1], b = bind[i + 1][1] - bind[i + 2][1], j = chxQv(qh, sub(i, 0)), iH = chxQi(qh);
      const v = [bind[i + 2][0] + p[k + 'x'] * sd - ph[0] - j[0], bind[i + 2][1] + p[k + 'y'] - ph[1] - j[1], bind[i + 2][2] + p[k + 'z'] - ph[2] - j[2]];
      const [u, f] = chxIK(chxQv(iH, v), a, b, chxQv(iH, [sd * (0.15 + p[k + 'w'] * 0.8), 0, 1]), -1);
      Q[i] = u; T[i] = sub(i, 0); Q[i + 1] = f; T[i + 1] = sub(i + 1, i); T[i + 2] = sub(i + 2, i + 1);
      Q[i + 2] = chxQm(chxQi(chxQm(chxQm(qh, u), f)), chxQe(p[k + 'p'], p[k + 'w'] * sd, 0));
    }
    const s = sec || [0, 0, 0, 0, 0, 0]; // 尾巴、耳朵、披风慢半拍：[尾前后, 尾左右, 耳前后, 耳左右, 披风前后, 披风左右]
    [15, 16, 17].forEach((i, n) => { Q[i] = chxQe((p.ta + s[0]) * [0.5, 0.35, 0.3][n], (p.tb + s[1]) * [0.45, 0.4, 0.4][n], 0); T[i] = n ? sub(i, i - 1) : sub(15, 0); });
    Q[18] = chxQe(s[2] - p.ea * 0.6, 0, s[3] - p.ea); Q[19] = chxQe(s[2] - p.ea * 0.6, 0, s[3] + p.ea); T[18] = sub(18, 2); T[19] = sub(19, 2);
    Q[20] = chxQe(s[4], 0, s[5]); T[20] = sub(20, 1); Q[21] = chxQe(s[4] * 0.8, 0, s[5] * 0.8); T[21] = sub(21, 20);
    if (p.gd > 0) { // 翻滚：找最低的地方贴着地
      const wp = [], wq = []; let lo = 9; CHX_BONES.forEach((_, i) => { const k = CHX_PAR[i], a = k < 0 ? { q: root.q, p: [0, 0, 0] } : { q: wq[k], p: wp[k] }, v = chxQv(a.q, T[i]); wq[i] = chxQm(a.q, Q[i]); wp[i] = [v[0] + a.p[0], v[1] + a.p[1], v[2] + a.p[2]]; });
      const H = d.s.head, pt = (i, o, r) => { const v = chxQv(wq[i], o); lo = Math.min(lo, wp[i][1] + v[1] - r); }; pt(2, H.c, Math.min(H.r[0], H.r[1]) * 0.96); pt(1, [0, 0.08, 0], 0.13); pt(0, [0, 0, 0], 0.12); pt(11, [0, 0, 0.02], 0.045); pt(14, [0, 0, 0.02], 0.045); pt(1, [0, 0.03, -(d.s.bk || 0.13)], 0.02); root.p[1] += (-lo - root.p[1]) * p.gd;
    }
    return { Q, T, root };
  }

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
    const mc = led ? f.iris : ink, y = f.my, w = f.mw || 0.15, th = f.mt || 0.045;
    const open = (a, b, k) => { c.save(); c.beginPath(); c.moveTo(-a, y - b * 0.35); c.quadraticCurveTo(0, y - b * 0.35 + (k || 0.02), a, y - b * 0.35); c.bezierCurveTo(a, y + b, -a, y + b, -a, y - b * 0.35); c.closePath(); c.fillStyle = led ? f.iris : '#7a1f3d'; c.fill(); if (!led) { c.save(); c.clip(); c.fillStyle = '#ff7f8e'; el(0, y + b * 0.75, a * 0.7, b * 0.5); c.fill(); c.restore(); c.lineWidth = th * 0.85; c.strokeStyle = ink; c.stroke(); } c.restore(); };
    if (mood === 'happy') open(w * 1.15, w * 1.15);
    else if (mood === 'wow') { c.fillStyle = led ? f.iris : '#7a1f3d'; el(0, y + 0.03, w * 0.45, w * 0.6); c.fill(); if (!led) { c.lineWidth = th * 0.85; c.strokeStyle = ink; c.stroke(); } }
    else if (mood === 'scared') { c.beginPath(); const a = w * 0.95; c.moveTo(-a, y + 0.09); c.quadraticCurveTo(-a * 0.5, y - 0.07, 0, y - 0.01); c.quadraticCurveTo(a * 0.5, y - 0.07, a, y + 0.09); c.quadraticCurveTo(a * 0.5, y + 0.05, 0, y + 0.1); c.quadraticCurveTo(-a * 0.5, y + 0.05, -a, y + 0.09); c.closePath(); c.fillStyle = led ? f.iris : '#fff'; c.fill(); c.lineWidth = th * 0.8; c.strokeStyle = mc; c.stroke(); }
    else if (mood === 'ko') { open(w * 0.75, w * 0.7); if (!led) { c.fillStyle = '#ff7f8e'; c.beginPath(); c.ellipse(w * 0.3, y + w * 0.62, w * 0.3, w * 0.5, 0, 0, chxTau); c.fill(); c.lineWidth = th * 0.7; c.strokeStyle = ink; c.stroke(); } }
    else line(th, mc, () => {
      if (mood === 'angry') { c.moveTo(-w * 0.9, y + 0.07); c.quadraticCurveTo(0, y - 0.09, w * 0.9, y + 0.07); }
      else if (mood === 'hurt') { c.moveTo(-w, y + 0.03); c.quadraticCurveTo(-w * 0.6, y - 0.07, -w * 0.2, y + 0.03); c.quadraticCurveTo(w * 0.2, y + 0.12, w * 0.5, y + 0.01); c.lineTo(w, y + 0.05); }
      else if (mood === 'smug') { c.moveTo(-w * 0.7, y + 0.03); c.quadraticCurveTo(w * 0.3, y + 0.1, w * 1.05, y - 0.08); }
      else if (mood === 'focus') { c.moveTo(-w * 0.55, y + 0.02); c.lineTo(w * 0.6, y - 0.01); }
      else if (f.wm) { c.moveTo(-w, y - 0.02); c.quadraticCurveTo(-w * 0.55, y + 0.11, 0, y - 0.02); c.quadraticCurveTo(w * 0.55, y + 0.11, w, y - 0.02); }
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
        const pk = o.pt ? o.pt[1] : 0; if (pk < 0.8 || o.sock) B.tube(pk ? [[lx, lt(Math.max(0, pk - 0.2)), 0, lr], [lx, ay - 0.005, 0, lr * 0.86]] : [[lx, ty + 0.03, 0, lr * 1.1], [lx, lt(0.4), 0, lr], [lx, ay - 0.005, 0, lr * 0.86]], { cs: o.sock ? [[0, o.leg || o.skin], ...o.sock.map(z => [pk ? (z[1] - Math.max(0, pk - 0.2)) / (1 - Math.max(0, pk - 0.2)) : z[1], z[0]])] : [[0, o.leg || o.skin]], wf: wl, nu: 12, nv: 10 });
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
      s: { ko: 'back', koY: -0.03, shX: 0.15, head: { c: [0, 0.2, 0.005], r: [0.205, 0.198, 0.195], p: 2.15, q: 2.1, tp: -0.1, bumps: [[0.8, -0.55, 0.5, 0.02, 0.4], [-0.8, -0.55, 0.5, 0.02, 0.4]] },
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
      s: { ko: 'back', koY: -0.02, gl: 1, bq: 2, hipX: 0.075, shX: 0.17, shY: 0.44, armOut: 0.18, au: 0.11, af: 0.1, head: { c: [0, 0.205, 0], r: [0.198, 0.172, 0.198], p: 7, q: 2 },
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
      s: { ko: 'back', hipY: 0.205, hipX: 0.075, armOut: 0.3, shX: 0.125, shY: 0.44, chY: 0.31, nkY: 0.49, head: { c: [0, 0.18, 0.015], r: [0.262, 0.17, 0.215], p: 2.2, q: 2.15, tp: 0.14, bumps: [[0.62, 0.7, 0.3, 0.03, 0.45], [-0.62, 0.7, 0.3, 0.03, 0.45], [0, -0.2, 1, 0.03, 0.6]] },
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
        B.tube([[0, 0.76, -0.12, 0.13], [0, 0.88, -0.165, 0.092], [0, 0.965, -0.2, 0.054], [0, 1.03, -0.25, 0.026], [0, 1.045, -0.3, 0.012]], { b: 'head', wf: (x, y) => { const t = chxSS(0.88, 1.0, y); return t > 0 ? [['head', 1 - t], ['eL', t]] : [['head', 1]]; }, c: Y, gl: 0.3, nu: 20, nv: 14 }); // 尖尖的帽子（会晃）
        B.ring([0, 0.492, 0.0], 0.108, 0.026, { c: DY, ez: 0.95, nu: 24 });
        // 背后的雨伞
        const rq = chxQe(0.1, 0, 0.98), C = [-0.015, 0.34, -0.215], at = p => { const v = chxQv(rq, p); return [v[0] + C[0], v[1] + C[1], v[2] + C[2]]; };
        B.lathe([[0.004, -0.36], [0.014, -0.33], [0.05, -0.15], [0.058, 0.03], [0.036, 0.1], [0.018, 0.12]], { sm: 1, c: BL, nu: 20, nv: 14, wavn: 15, at: C, df: p => chxQv(rq, p), wav: a => Math.sin(a * 5) * 0.16, gl: 0.3 }); B.ring(at([0, 0.02, 0]), 0.05, 0.009, { c: '#fff3df', df: p => chxQv(rq, p), nu: 14, nv: 6, ol: 0.5 });
        B.tube([[...at([0, 0.1, 0]), 0.0095], [...at([0, 0.33, 0]), 0.0115], [...at([0.012, 0.385, 0]), 0.0145], [...at([0.05, 0.408, 0]), 0.015], [...at([0.085, 0.38, 0]), 0.015], [...at([0.085, 0.34, 0]), 0.014]], { cs: [[0, '#fff3df'], [0.38, RD]], nu: 9, nv: 16 });
      } },
  ];

  // ───────── 找人物 ─────────
  // 旧的 30 个 emoji 全部认得（存着的选择不会坏）
  const CHX_OLD = { fox: '🦊🐯🐶🐱🐰🐵🦁', uncle: '🤠🎅🧙🧛🦸🧟🥷👸', can: '🤖👽👻🐼🐨🐙🐧🦈', frog: '🐸🦖🐲🐔🐷🦄🐝' };
  const chxKey = {}; CHX.forEach(d => { for (const e of CHX_OLD[d.id] || '') chxKey[e] = d; }); CHX.forEach(d => { chxKey[d.k] = d; chxKey[d.id] = d; });
  const CHX_TEAM = ['#ff4d4d', '#3d8bff'];
  const chxHash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  // who = 玩家 id / 电脑 id / emoji / 人物 id / 人物本身。一定有回传。电脑：每台机算出来都一样，先挑房里没人用的
  let chxBotSig = '', chxBotMap = {};
  const chxBots = ps => { const sig = ps.map(p => p.id + (p.ch || '')).join(); if (sig === chxBotSig) return chxBotMap; const n = CHX.map(() => 0), m = {}; ps.forEach(p => { const d = chxKey[p.ch]; if (d) n[CHX.indexOf(d)] += 100; }); ps.forEach(p => { if (chxKey[p.ch]) return; const h = chxHash(p.id) % CHX.length, lo = Math.min(...n); for (let i = 0; i < CHX.length; i++) { const j = (h + i) % CHX.length; if (n[j] === lo) { n[j]++; m[p.id] = CHX[j]; break; } } }); chxBotSig = sig; return (chxBotMap = m); };
  function chxOf(who) {
    if (who && who.mk) return who; if (who && who.id) who = who.id;
    if (typeof who === 'string' && Object.prototype.hasOwnProperty.call(chxKey, who)) return chxKey[who];
    const ps = typeof P === 'function' ? P() || [] : [], p = ps.find(x => x.id === who); if (p) return chxKey[p.ch] || chxBots(ps)[who] || CHX[0];
    return CHX[chxHash(who == null ? '' : who) % CHX.length];
  }
  // 模型资料（不用 three）：每个人物、每种精细度只算一次
  const chxDat = {};
  const chxData = (d, lod) => { const k = d.id + lod; if (chxDat[k]) return chxDat[k]; const B = chxBuild(d, lod); d.mk(B); const o = B.out(); o.hp = B.hp; return (chxDat[k] = o); };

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
  const chxRes = {}; // GPU 上共用的东西：有人用才留着，最后一个人 dispose 就放掉
  const chxTake = (k, make) => { const r = chxRes[k] || (chxRes[k] = { n: 0, v: make() }); r.n++; return r.v; };
  const chxDrop = k => { const r = chxRes[k]; if (r && --r.n <= 0) { for (const x of [].concat(r.v)) x && x.dispose && x.dispose(); delete chxRes[k]; } };
  const chxGeo3 = (d, lod, line) => {
    const D = chxData(d, lod), g = new THREE.BufferGeometry(), lin = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    g.setAttribute('position', new THREE.BufferAttribute(D.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D.N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(D.U, 2)); g.setAttribute('color', new THREE.BufferAttribute(D.C.map(lin), 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(D.J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(D.W, 4)); g.setAttribute('chxo', new THREE.BufferAttribute(D.O, 2)); g.setIndex(new THREE.BufferAttribute(D.I, 1)); if (line) g.setIndex(D.I.length ? Array.from(D.I).filter((v, i) => D.O[D.I[i - i % 3] * 2] > (lod < 0 ? 0 : lod ? 0.66 : 0.52)) : []); return g;
  };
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
  const chxFaceGeo = (d, lod) => { const f = chxFaceData(d, lod), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(f.U.map((v, i) => (i % 2 ? 1 - v : v)), 2)); g.setIndex(f.I); return g; };
  const chxScarfD = (d, lod) => { const k = d.id + 'sc' + lod; if (chxDat[k]) return chxDat[k]; const B = chxBuild(d, lod), [y, R, z] = d.s.scarf || [0.52, 0.105, 0], c = '#ffffff'; B.ring([0, y, z || 0], R, 0.03, { c, el: 0.95, ol: 1 }); B.ball([R * 0.72, y - 0.012, (z || 0) - R * 0.8], [0.032, 0.03, 0.028], { c, ol: 1 }); for (const [dx, l] of [[0.03, 0.16], [0.085, 0.13]]) B.tube([[R * 0.72, y - 0.015, (z || 0) - R * 0.85, 0.022], [R * 0.72 + dx, y - l * 0.45, (z || 0) - R - 0.07, 0.032], [R * 0.72 + dx * 1.5, y - l, (z || 0) - R - 0.1, 0.03]], { c, el: 0.45, ol: 1, nv: 6, up: [1, 0, 0], wf: (x, yy) => { const t = chxSS(y - 0.02, y - l, yy) * 0.9; return [['chest', 1 - t], ['c1', t]]; } }); return (chxDat[k] = B.out()); };
  const chxScarf3 = (d, lod) => { const D = chxScarfD(d, lod), g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', D.P, 3], ['normal', D.N, 3], ['skinIndex', D.J, 4], ['skinWeight', D.W, 4], ['chxo', D.O, 2]]) g.setAttribute(n, new THREE.BufferAttribute(a, k)); g.setIndex(new THREE.BufferAttribute(D.I, 1)); return g; };
  const chxTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const chxRingGeo = col => { // 脚下：软影子 + 自己颜色的圈（顶点透明度，一次画完）
    const P = [], C = [], I = [], n = 40, k = new THREE.Color(col || '#ffffff'), row = (r, c, a) => { for (let i = 0; i <= n; i++) { const t = i / n * chxTau; P.push(Math.cos(t) * r, 0, Math.sin(t) * r); C.push(c.r, c.g, c.b, a); } }, dk = new THREE.Color('#1c1238');
    const rows = [[0, dk, 0.42], [0.12, dk, 0.38], [0.24, dk, col ? 0.12 : 0]]; if (col) rows.push([0.252, k, 0], [0.256, k, 0.95], [0.3, k, 0.95], [0.304, k, 0]);
    rows.forEach(r => row(...r)); for (let j = 0; j < rows.length - 1; j++) { if (rows[j][1] !== rows[j + 1][1]) continue; for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, c = a + n + 1; I.push(a, a + 1, c, a + 1, c + 1, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
  };
  const chxSolid = c => typeof c === 'string' && c[0] === '#' && c.length === 7 ? c : '#' + new THREE.Color(c).getHexString();

  function chx3(who, opts = {}) {
    const T = THREE, d = chxOf(who), o = { h: 1.7, fwd: 'z', lod: 0, shadow: true, outline: true, ring: true, ...opts }, hd = o.hd ? 1 : 0, keys = [], top = chxTop(d); let lod = hd && !o.lod ? -1 : o.lod ? 1 : 0; const take = (k, f) => { keys.push(k); return chxTake(k, f); };
    const g = new T.Group(), rig = new T.Group(); g.add(rig); const S0 = o.h / top; rig.scale.setScalar(S0); /* h = 头顶的高度，每个人一样 */ rig.rotation.y = o.fwd === '-z' ? Math.PI : o.fwd === 'x' ? Math.PI / 2 : o.fwd === '-x' ? -Math.PI / 2 : 0;
    const bind = chxBind(d), gk = l => ['g' + d.id + l, 'l' + d.id + l, 'f' + d.id + l], geos = l => { const k = gk(l); return [chxTake(k[0], () => chxGeo3(d, l)), o.outline ? chxTake(k[1], () => chxGeo3(d, l, 1)) : null, chxTake(k[2], () => chxFaceGeo(d, l))]; }, G0 = geos(lod), skin = take('s' + d.id + hd, () => { const t = chxTex(chxSkin(d, hd ? 1024 : 512)); t.flipY = false; return t; });
    // 骨头
    const root = new T.Group(), bones = CHX_BONES.map(() => new T.Bone()), inv = bind.map(b => new T.Matrix4().makeTranslation(-b[0], -b[1], -b[2])); rig.add(root);
    bones.forEach((b, i) => (CHX_PAR[i] < 0 ? root : bones[CHX_PAR[i]]).add(b));
    const skel = new T.Skeleton(bones, inv), mats = [], mat = m => { mats.push(m); return m; }, sph = new T.Sphere(new T.Vector3(0, 0.5, 0), 1.4);
    const mk = (geo, m) => { const s = new T.SkinnedMesh(geo, m); s.bindMode = 'attached'; s.bind(skel, new T.Matrix4()); s.boundingSphere = sph; s.frustumCulled = true; root.add(s); return s; };
    const body = mk(G0[0], mat(chxHook(new T.MeshToonMaterial({ map: skin, vertexColors: true }), 0))); body.castShadow = !!o.shadow; body.receiveShadow = !!o.recv;
    let line = null; if (o.outline) { line = mk(G0[1], mat(chxHook(new T.MeshBasicMaterial({ color: CHX_INK, side: T.BackSide, fog: true }), 1))); line.material.userData.chx.chxW.value = 0.012 * o.h; }
    const fm = mat(chxHook(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 2)), face = new T.Mesh(G0[2], fm); bones[2].add(face); face.renderOrder = 1;
    // 脚下的圈、队伍围巾
    const pl = typeof P === 'function' && typeof who === 'string' ? P().find(x => x.id === who) : null, tc = o.team == null ? null : chxSolid(CHX_TEAM[o.team] || o.team), rc = !o.ring ? '' : typeof o.ring === 'string' ? chxSolid(o.ring) : tc || (pl ? chxSolid(pcolor(who)) : '');
    let ring = null; if (o.ring || o.shadow) { ring = new T.Mesh(take('r' + rc, () => chxRingGeo(rc)), mat(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))); ring.position.y = 0.006; rig.add(ring); }
    let scarf = null; if (tc) { const sg = take('c' + d.id + lod, () => chxScarf3(d, lod)), m = mat(chxHook(new T.MeshToonMaterial({ color: tc }), 0)); scarf = [mk(sg, m)]; if (line) { scarf.push(mk(sg, line.material)); scarf[1].visible = lod < 1; } }
    // 可以挂东西的点：里面的单位 = 世界单位，+Z = 前面
    const anc = (b, x, y, z) => { const a = new T.Group(); a.position.set(x, y, z); a.scale.setScalar(1 / S0); b.add(a); return a; }, hr = 0.035;
    const api = { g, d, hr: anc(bones[8], 0, -hr, 0.01), hl: anc(bones[5], 0, -hr, 0.01), head: anc(bones[2], 0, d.s.head.c[1] + d.s.head.r[1] + (d.s.hat || 0), 0), back: anc(bones[1], 0, 0.06, -(d.s.bk || 0.15)), bones, meshes: { body, line, face, ring } };
    // 表情
    let tex = null, texK = ''; const setFace = (m, bl, lk) => { const k = 'x' + d.id + hd + m + bl + lk; if (k === texK) return; const t = take(k, () => chxTex(chxFaceCv(d, m, bl / 2, lk, hd ? 512 : 256))); fm.map = t; if (!tex) fm.needsUpdate = true; tex = t; texK = k; };
    // 动作
    let cur = 'idle', ct = Math.random() * 3, sp = null, once = null, from = null, mixT = 1, last = null, aim = 0, aimT = 0, mood = null, moodT = 0, clock = Math.random() * 9, blink = 1 + Math.random() * 3, look = 0, lookT = 2, fl = 0, flS = 1, dead = false, steer = 0;
    const sec = [0, 0, 0, 0, 0, 0], sv = [0, 0, 0, 0, 0, 0]; let px = null, py = 0, pz = 0, pr = 0, lean = 0, hy0 = 0, vf = 0, vs = 0, vy = 0;
    const pose = () => { const A = CHX_AN[cur], p = chxP0(d), k = A.loop ? ((ct / A.d) % 1 + 1) % 1 : Math.min(1, ct / A.d); A.f(p, k, clock, d, steer); if (d.pose) d.pose(p, cur, k, clock); return p; };
    api.set = (a, q = {}) => {
      if (!CHX_AN[a]) a = 'idle'; sp = q.speed == null ? null : q.speed; const o1 = q.once ? q.then || 'idle' : null;
      if (a === cur && !(q.once && ct >= CHX_AN[a].d) && q.t == null) { if (!q.once) once = null; return api; }
      from = last; mixT = from ? 0 : 1; const lp = CHX_AN[a].cyc && CHX_AN[cur].cyc ? (ct / CHX_AN[cur].d) % 1 : 0; cur = a; ct = q.t != null ? q.t : lp * CHX_AN[a].d; once = o1; return api;
    };
    api.anim = () => cur;
    api.face = (m, s) => { mood = CHX_MOOD.includes(m) ? m : null; moodT = s || 1e9; return api; };
    api.aim = a => { aimT = Math.max(-1.2, Math.min(1.2, a || 0)); return api; };
    api.steer = v => { steer += (Math.max(-1, Math.min(1, v || 0)) - steer) * 0.3; return api; }; // drive：方向盘 -1 左 .. 1 右
    api.flash = (c, s) => { const k = new T.Color(c || '#ffffff'); fl = flS = s || 0.12; mats.forEach(m => m.userData.chx && m.userData.chx.chxFl.value.set(k.r, k.g, k.b, 0.8)); return api; };
    api.fade = a => { mats.forEach(m => m.userData.chx && (m.userData.chx.chxFd.value = a)); if (ring) ring.material.opacity = a; body.castShadow = !!o.shadow && a > 0.5; return api; };
    api.floor = y => { if (ring) ring.position.y = (y - g.position.y) / S0 + 0.006; return api; }; // 跳起来时圈留在地上
    api.lod = l => { // 随时换精细度：0 平常、1 远的 / 人多
      l = l ? 1 : hd ? -1 : 0; if (l === lod || dead) return api; const n = geos(l); body.geometry = n[0]; if (line) line.geometry = n[1]; face.geometry = n[2]; if (scarf) { scarf[0].geometry = take('c' + d.id + l, () => chxScarf3(d, l)); if (scarf[1]) { scarf[1].geometry = scarf[0].geometry; scarf[1].visible = l < 1; } } gk(lod).forEach((k, i) => (i !== 1 || o.outline) && chxDrop(k)); lod = l; return api;
    };
    api.tick = dt => {
      if (dead) return; dt = Math.max(0, Math.min(0.1, dt || 0)); clock += dt; const A = CHX_AN[cur];
      if (A.cyc && sp != null) { const f = Math.max(0.55 / A.d, Math.min(1.75 / A.d, sp / o.h / A.cyc)); ct += dt * f * A.d; } else ct += dt;
      if (once && ct >= A.d) { const t = once; once = null; api.set(t); }
      aim += (aimT - aim) * Math.min(1, dt * 16);
      // 自己量移动：转弯会斜、尾巴耳朵慢半拍
      const G = g.position, yaw = g.rotation.y + rig.rotation.y; if (px != null && dt > 0) { const vx = (G.x - px) / dt / o.h, vz = (G.z - pz) / dt / o.h, s = Math.sin(yaw), c = Math.cos(yaw), q = Math.min(1, dt * 12), far = Math.abs(vx) + Math.abs(vz) > 40; let dr = yaw - pr; dr = Math.atan2(Math.sin(dr), Math.cos(dr)) / dt; if (!far) { vf += (vx * s + vz * c - vf) * q; vs += (vx * c - vz * s - vs) * q; vy += ((G.y - py) / dt / o.h - vy) * q; lean += (Math.max(-0.3, Math.min(0.3, -dr * Math.min(3, Math.abs(vf)) * 0.028)) - lean) * Math.min(1, dt * 8); } } px = G.x; py = G.y; pz = G.z; pr = yaw;
      let p = pose(); if (mixT < 1 && from) { mixT = Math.min(1, mixT + dt / 0.12); p = chxMixP(from, p, chxSS(0, 1, mixT)); } last = p;
      const head = p.y + p.hy, hv = dt > 0 ? (head - hy0) / dt : 0; hy0 = head; const V = Math.max(-3, Math.min(3, vy + hv)), Fv = Math.max(-2, Math.min(2.5, vf));
      const tg = [0.22 * Fv - 0.3 * V, -vs * 0.3, -0.12 * Fv + 0.16 * V, vs * 0.08, 0.22 * Fv - 0.1 * V, -vs * 0.15];
      for (let i = 0; i < 6; i++) { const st = i < 2 ? 90 : i < 4 ? 190 : 110, h = Math.min(dt, 0.033); sv[i] += ((tg[i] - sec[i]) * st - sv[i] * (i < 2 ? 9 : 12)) * h; sec[i] = Math.max(-1.2, Math.min(1.2, sec[i] + sv[i] * h)); }
      const q0 = p.rc; p.rc += lean; const S = chxSolve(d, bind, p, aim, sec); p.rc = q0;
      root.position.set(S.root.p[0], S.root.p[1], S.root.p[2]); root.quaternion.set(...S.root.q); rig.scale.set(S0 * S.root.sx, S0 * S.root.sy, S0 * S.root.sx); if (ring) ring.scale.set(1 / S.root.sx, 1, 1 / S.root.sx);
      for (let i = 0; i < 22; i++) { const q = S.Q[i], t = S.T[i]; bones[i].quaternion.set(q[0], q[1], q[2], q[3]); bones[i].position.set(t[0], t[1], t[2]); }
      // 脸
      if (moodT > 0) { moodT -= dt; if (moodT <= 0) mood = null; } blink -= dt; if (blink < -0.14) blink = Math.random() < 0.15 ? 0.12 : 1.6 + Math.random() * 3.4; lookT -= dt; if (lookT < 0) { look = cur === 'idle' && !look && Math.random() < 0.6 ? (Math.random() < 0.5 ? -1 : 1) : 0; lookT = look ? 0.7 + Math.random() * 0.9 : 1.6 + Math.random() * 3; }
      const m = mood || A.m || 'ok'; setFace(m, A.shut && !mood ? 2 : ['happy', 'hurt', 'ko'].includes(m) ? 0 : blink > 0 ? 0 : blink > -0.04 || blink < -0.1 ? 1 : 2, m === 'ok' ? look : 0);
      if (fl > 0) { fl -= dt; const a = Math.max(0, fl / flS) * 0.8; mats.forEach(x => x.userData.chx && (x.userData.chx.chxFl.value.w = a)); }
    };
    api.dispose = () => { if (dead) return; dead = true; g.removeFromParent(); skel.dispose(); mats.forEach(m => m.dispose()); gk(lod).forEach((k, i) => (i !== 1 || o.outline) && chxDrop(k)); keys.forEach(chxDrop); };
    api.tick(0); return api;
  }

  // ───────── 2D：同一个模型在 CPU 上画成小图，存起来重复用 ─────────
  let chxZ = null, chxCol = null, chxPix = {};
  const CHX_LIN = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }), CHX_SRG = new Uint8ClampedArray(4097).map((_, i) => { const c = i / 4096; return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055); });
  const chxPx = (k, f) => { if (!chxPix[k]) { const c = f(); chxPix[k] = { w: c.width, d: c.getContext('2d').getImageData(0, 0, c.width, c.height).data }; } return chxPix[k]; };
  // o：{lod, yaw 转身, el 从上面看多少（弧度）, anim, k 0..1, t, mood, bl, lk, S 身高几像素, team 颜色, box 只画哪一块}。回传 {c 画布, x, y 脚底在画布哪里}
  function chxDraw(d, o) {
    const D = chxData(d, o.lod), SS = o.S < 50 ? 3 : 2, U = o.S * SS, top = chxTop(d), A = CHX_AN[o.anim] || CHX_AN.idle, p = chxP0(d); A.f(p, o.k, o.t || 0, d, 0); if (d.pose) d.pose(p, o.anim, o.k, o.t || 0);
    const fast = o.anim === 'run' || o.anim === 'sprint', S = chxSolve(d, D.bind, p, o.aim || 0, fast ? [0.45, 0, -0.15, 0, 0.4, 0] : null), M = [], qv = chxQm(chxQe(o.el || 0, 0, 0), chxQe(0, o.yaw || 0, 0)), R = S.root;
    CHX_BONES.forEach((_, i) => { const q = CHX_PAR[i], a = q < 0 ? { q: R.q, p: R.p } : M[q], w = chxQm(a.q, S.Q[i]), t = chxQv(a.q, S.T[i]); M.push({ q: w, p: [t[0] + a.p[0], t[1] + a.p[1], t[2] + a.p[2]] }); });
    const mt = M.map((m, i) => { const X = chxQv(m.q, [1, 0, 0]), Y = chxQv(m.q, [0, 1, 0]), Z = chxQv(m.q, [0, 0, 1]), b = D.bind[i]; return [X[0], Y[0], Z[0], m.p[0] - X[0] * b[0] - Y[0] * b[1] - Z[0] * b[2], X[1], Y[1], Z[1], m.p[1] - X[1] * b[0] - Y[1] * b[1] - Z[1] * b[2], X[2], Y[2], Z[2], m.p[2] - X[2] * b[0] - Y[2] * b[1] - Z[2] * b[2]]; });
    const vx = chxQv(qv, [1, 0, 0]), vy = chxQv(qv, [0, 1, 0]), vz = chxQv(qv, [0, 0, 1]), kx = R.sx / top, ky = R.sy / top;
    const skin = (P, N, J, W, bone) => { // 顶点 -> 画面 [x, y, 深]，法线 -> 画面方向
      const n = P.length / 3, V = new Float32Array(n * 3), Q = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; const X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2], A1 = N[i * 3], B1 = N[i * 3 + 1], C1 = N[i * 3 + 2];
        if (bone != null || W[i * 4] > 0.99) { const m = mt[bone != null ? bone : J[i * 4]]; x = m[0] * X + m[1] * Y + m[2] * Z + m[3]; y = m[4] * X + m[5] * Y + m[6] * Z + m[7]; z = m[8] * X + m[9] * Y + m[10] * Z + m[11]; a = m[0] * A1 + m[1] * B1 + m[2] * C1; b = m[4] * A1 + m[5] * B1 + m[6] * C1; c = m[8] * A1 + m[9] * B1 + m[10] * C1; } else
        for (let k = 0; k < 4; k++) { const w = bone != null ? (k ? 0 : 1) : W[i * 4 + k]; if (w < 0.001) continue; const m = mt[bone != null ? bone : J[i * 4 + k]]; x += w * (m[0] * X + m[1] * Y + m[2] * Z + m[3]); y += w * (m[4] * X + m[5] * Y + m[6] * Z + m[7]); z += w * (m[8] * X + m[9] * Y + m[10] * Z + m[11]); a += w * (m[0] * A1 + m[1] * B1 + m[2] * C1); b += w * (m[4] * A1 + m[5] * B1 + m[6] * C1); c += w * (m[8] * A1 + m[9] * B1 + m[10] * C1); }
        x *= kx; y *= ky; z *= kx; V[i * 3] = vx[0] * x + vy[0] * y + vz[0] * z; V[i * 3 + 1] = vx[1] * x + vy[1] * y + vz[1] * z; V[i * 3 + 2] = vx[2] * x + vy[2] * y + vz[2] * z; Q[i * 3] = vx[0] * a + vy[0] * b + vz[0] * c; Q[i * 3 + 1] = vx[1] * a + vy[1] * b + vz[1] * c; Q[i * 3 + 2] = vx[2] * a + vy[2] * b + vz[2] * c; }
      return [V, Q];
    };
    const [V, Q] = skin(D.P, D.N, D.J, D.W); let sc = null; if (o.team) { const c = chxScarfD(d, Math.max(0, o.lod)); sc = [c, ...skin(c.P, c.N, c.J, c.W)]; }
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const bx = o.box; for (let i = 0; i < V.length; i += 3) { if (V[i] < x0) x0 = V[i]; if (V[i] > x1) x1 = V[i]; if (V[i + 1] < y0) y0 = V[i + 1]; if (V[i + 1] > y1) y1 = V[i + 1]; }
    if (bx) { const b = bx(D, V, x0, x1, y0, y1); [x0, x1, y0, y1] = b; } const lw = Math.max(1.6, U * 0.0125), pad = Math.ceil(lw / SS + 1) * SS; if (!bx) { x0 -= pad / U; x1 += pad / U; y0 -= pad / U; y1 += pad / U; }
    const w = Math.max(SS, Math.ceil((x1 - x0) * U / SS) * SS), h = Math.max(SS, Math.ceil((y1 - y0) * U / SS) * SS), n = w * h; if (!chxZ || chxZ.length < n) { chxZ = new Float32Array(n); chxCol = new Uint8ClampedArray(n * 4); } const zb = chxZ, cb = chxCol; zb.fill(-99, 0, n); cb.fill(0, 0, n * 4);
    const L = chxN3([-0.45, 0.8, 0.62]), Hv = chxN3([L[0], L[1], L[2] + 1]);
    const Lx = L[0], Ly = L[1], Lz = L[2], hx = Hv[0], hy = Hv[1], hz = Hv[2];
    const tris = (V, Q, D, tex, face, tint) => { const I = D.I, UV = D.U, G = D.O, T = tex && tex.d, tw = tex && tex.w, tc = tint && chxRGB(tint).map(c => CHX_LIN[Math.round(c * 255)]);
      if (!face && !D.CL) { D.CL = new Float32Array(D.C.length); for (let i = 0; i < D.C.length; i++) D.CL[i] = CHX_LIN[Math.round(D.C[i] * 255)]; } const CL = D.CL;
      for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], a3 = a * 3, b3 = b * 3, c3 = c * 3, ax = (V[a3] - x0) * U, ay = (y1 - V[a3 + 1]) * U, bx = (V[b3] - x0) * U, by = (y1 - V[b3 + 1]) * U, cx = (V[c3] - x0) * U, cy = (y1 - V[c3 + 1]) * U, ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (ar >= -1e-6) continue; // 背面不画
        const X0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), X1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), Y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), Y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); if (X0 > X1 || Y0 > Y1) continue;
        const ia = 1 / ar, ux = -(cy - by) * ia, vx2 = -(ay - cy) * ia, za = V[a3 + 2], zb2 = V[b3 + 2], zc = V[c3 + 2]; // u、v 沿 x 每一格的变化
        for (let y = Y0; y <= Y1; y++) { const px = X0 + 0.5, py = y + 0.5; let u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) * ia - ux, v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) * ia - vx2, i = y * w + X0 - 1;
          for (let x = X0; x <= X1; x++) { u += ux; v += vx2; i++; const s = 1 - u - v; if (u < -1e-4 || v < -1e-4 || s < -1e-4) continue;
            const z = u * za + v * zb2 + s * zc; if (face ? z < zb[i] - 0.004 : z <= zb[i]) continue; const i4 = i * 4; let q = 0;
            if (T) { const tu = u * UV[a * 2] + v * UV[b * 2] + s * UV[c * 2], tv = u * UV[a * 2 + 1] + v * UV[b * 2 + 1] + s * UV[c * 2 + 1]; if (face && (tu < 0 || tu > 1 || tv < 0 || tv > 1)) continue; const TX = tu <= 0 ? 0 : tu >= 1 ? tw - 1 : (tu * tw) | 0, TY = tv <= 0 ? 0 : tv >= 1 ? tw - 1 : (tv * tw) | 0; q = (TY * tw + TX) * 4; }
            if (face) { const al = T[q + 3] / 255; if (al < 0.01) continue; cb[i4] += (T[q] - cb[i4]) * al; cb[i4 + 1] += (T[q + 1] - cb[i4 + 1]) * al; cb[i4 + 2] += (T[q + 2] - cb[i4 + 2]) * al; continue; }
            zb[i] = z; let nx = u * Q[a3] + v * Q[b3] + s * Q[c3], ny = u * Q[a3 + 1] + v * Q[b3 + 1] + s * Q[c3 + 1], nz = u * Q[a3 + 2] + v * Q[b3 + 2] + s * Q[c3 + 2]; const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
            const K = (nx * Lx + ny * Ly + nz * Lz) * 0.5 + 0.5, rim = nz < 0.36 && ny + nx * 0.24 > 0.1 ? 0.3 : 0, sp = K >= 0.345 && nx * hx + ny * hy + nz * hz > 0.982 ? 0.5 * (u * G[a * 2 + 1] + v * G[b * 2 + 1] + s * G[c * 2 + 1]) : 0, fr = K >= 0.485 ? 1.05 : K >= 0.345 ? 0.8 : 0.47, fg = K >= 0.485 ? 1.02 : K >= 0.345 ? 0.71 : 0.34, fb = K >= 0.485 ? 0.97 : K >= 0.345 ? 0.84 : 0.58;
            let r, g, e; if (tc) { r = tc[0]; g = tc[1]; e = tc[2]; } else { r = u * CL[a3] + v * CL[b3] + s * CL[c3]; g = u * CL[a3 + 1] + v * CL[b3 + 1] + s * CL[c3 + 1]; e = u * CL[a3 + 2] + v * CL[b3 + 2] + s * CL[c3 + 2]; } if (T) { r *= CHX_LIN[T[q]]; g *= CHX_LIN[T[q + 1]]; e *= CHX_LIN[T[q + 2]]; }
            r = r * fr + (r * 0.55 + 0.12) * rim + sp; g = g * fg + (g * 0.55 + 0.12) * rim + sp; e = e * fb + (e * 0.55 + 0.12) * rim + sp; cb[i4] = CHX_SRG[r >= 1 ? 4096 : (r * 4096) | 0]; cb[i4 + 1] = CHX_SRG[g >= 1 ? 4096 : (g * 4096) | 0]; cb[i4 + 2] = CHX_SRG[e >= 1 ? 4096 : (e * 4096) | 0]; cb[i4 + 3] = 255; } } } };
    tris(V, Q, D, chxPx('s' + d.id + (o.lod < 0 ? 'h' : ''), () => chxSkin(d, o.lod < 0 ? 1024 : 512))); if (sc) tris(sc[1], sc[2], sc[0], null, 0, o.team);
    const fd = chxFaceData(d, o.lod), fs = skin(fd.P.map((v, i) => (i % 3 === 0 ? v : i % 3 === 1 ? v + D.bind[2][1] : v)), fd.N, null, null, 2), fS = o.S > 150 ? 512 : 256; tris(fs[0], fs[1], fd, chxPx('f' + d.id + o.mood + (o.bl || 0) + (o.lk || 0) + fS, () => chxFaceCv(d, o.mood, o.bl || 0, o.lk || 0, fS)), 1);
    // 外线：旁边有离镜头更近很多的东西 -> 这一点是线
    const id = new ImageData(w, h), px = new Uint32Array(id.data.buffer), src = new Uint32Array(cb.buffer, 0, n), kx1 = [], ky1 = [], kf = [], ko = []; for (const r of [lw, lw * 0.5]) for (let i = 0; i < 8; i++) { const a = i / 8 * chxTau, X = Math.round(Math.cos(a) * r), Y = Math.round(Math.sin(a) * r); kx1.push(X); ky1.push(Y); kf.push(r !== lw); ko.push(Y * w + X); } const ic = chxRGB(CHX_INK).map(v => Math.round(v * 255)), ink = (255 << 24 | ic[2] << 16 | ic[1] << 8 | ic[0]) >>> 0, R2 = Math.ceil(lw) + 1;
    for (let y = 0; y < h; y++) { const inY = y >= R2 && y < h - R2; for (let x = 0; x < w; x++) { const i = y * w + x, z = zb[i], safe = inY && x >= R2 && x < w - R2; let e = false; for (let k = z > -90 ? 8 : 0; k < 16; k++) { if (!safe) { const X = x + kx1[k], Y = y + ky1[k]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; } const zz = zb[i + ko[k]]; if (zz > -90 && (z < -90 || (kf[k] && zz - z > 0.075))) { e = true; break; } } px[i] = e ? ink : z > -90 ? src[i] : 0; } }
    const big = chxCv(w, h); big.getContext('2d').putImageData(id, 0, 0); const c = chxCv(w / SS, h / SS), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, w / SS, h / SS); return { c, x: -x0 * o.S, y: y1 * o.S };
  }
  const chxSpr = new Map(), chxLast = {}; let chxSprPx = 0, chxBudT = 0, chxBud = 0;
  const chxSprite = (key, last, make) => { // 有就拿；没有就画，一格最多花 7 毫秒，画不完先用上一张
    let s = chxSpr.get(key); const now = performance.now(); if (now - chxBudT > 12) { chxBudT = now; chxBud = 7; }
    if (s) { chxSpr.delete(key); chxSpr.set(key, s); } else { const old = chxLast[last]; if (chxBud <= 0 && old) return old; s = make(); chxSpr.set(key, s); chxSprPx += s.c.width * s.c.height; for (const [k, v] of chxSpr) { if (chxSprPx < 12e6) break; chxSprPx -= v.c.width * v.c.height; chxSpr.delete(k); } const dt = performance.now() - now; chxBud -= dt; }
    chxLast[last] = s; return s;
  };
  // x,y = 脚底；h = 身高（像素）；t = 秒；view 'side'|'front'|'back'|'top'；yaw = 自己转（弧度，0 = 脸向画面下 / 看你，π/2 = 向右）
  function chx2(ctx, who, x, y, h, o = {}) {
    if (!(h > 1)) return; const d = chxOf(who), an = CHX_AN[o.anim] ? o.anim : 'idle', A = CHX_AN[an], t = o.t || 0, view = o.view || 'side', dpr = Math.min(3, Math.max(0.5, Math.hypot(ctx.getTransform().a, ctx.getTransform().b))), H = h * dpr, S = [28, 40, 56, 80, 112, 160, 220, 320].find(v => v >= H * 0.92) || 440;
    const n = A.loop ? Math.max(6, Math.min(12, Math.round(A.d * (A.d > 2 ? 4 : 14)))) : Math.max(4, Math.round(A.d * 16)), k = A.loop ? ((t / A.d) % 1 + 1) % 1 : Math.max(0, Math.min(1, t / A.d)), fr = A.loop ? Math.floor(k * n) % n : Math.round(k * n), dir = o.dir === -1 ? -1 : 1;
    const yq = o.yaw == null ? null : ((Math.round(o.yaw / (Math.PI / 6)) % 12) + 12) % 12, flip = yq != null ? yq > 6 : dir < 0, yaw = yq != null ? (flip ? 12 - yq : yq) * Math.PI / 6 : view === 'front' ? 0.25 : view === 'back' ? Math.PI - 0.3 : view === 'top' ? 0.6 : 1.0, el = view === 'top' ? 0.85 : 0.1;
    const mood = o.mood || A.m || 'ok', bl = A.shut && !o.mood ? 2 : an === 'idle' && !['happy', 'hurt', 'ko'].includes(mood) && (t + chxHash(d.id + (typeof who === 'string' ? who : '')) % 40 / 10) % 3.8 < 0.13 ? 2 : 0, tc = o.team == null ? null : chxSolid2(CHX_TEAM[o.team] || o.team), aim = o.aim ? Math.round(o.aim * 4) / 4 : 0, K = d.id + S + (tc || '') + yaw.toFixed(2) + el, lod = S >= 100 ? (S > 300 ? -1 : 0) : 1;
    const s = chxSprite(K + an + fr + mood + bl + aim, K, () => chxDraw(d, { lod, yaw, el, anim: an, k: A.loop ? fr / n : fr / n, t: 0, mood, bl, S, team: tc, aim })), q = h / S;
    ctx.save(); if (o.alpha != null) ctx.globalAlpha *= o.alpha; ctx.translate(x, y);
    if (o.shadow !== false) { ctx.fillStyle = 'rgba(28,18,56,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, h * 0.24, h * (view === 'top' ? 0.17 : 0.06), 0, 0, chxTau); ctx.fill(); }
    const rc = o.ring || tc; if (rc) { ctx.strokeStyle = rc; ctx.lineWidth = Math.max(1.5, h * 0.035); ctx.beginPath(); ctx.ellipse(0, 0, h * 0.28, h * (view === 'top' ? 0.2 : 0.075), 0, 0, chxTau); ctx.stroke(); }
    if (flip) ctx.scale(-1, 1); if (o.rot) { ctx.translate(0, -h * 0.45); ctx.rotate(o.rot); ctx.translate(0, h * 0.45); } ctx.drawImage(s.c, -s.x * q, -s.y * q, s.c.width * q, s.c.height * q); ctx.restore();
  }
  // 先把会用到的画好（倒数 3-2-1 的时候叫一次，进场就不会卡）：chx2Warm(['🦊', id2], 96, ['idle','run','jump'], {view:'side'})
  function chx2Warm(whos, h, anims, o = {}) { const c = chxCv(2), g = c.getContext('2d'), dpr = Math.min(3, window.devicePixelRatio || 1), jobs = []; for (const w of [].concat(whos)) for (const a of anims) { const A = CHX_AN[a]; if (!A) continue; const n = A.loop ? Math.max(6, Math.min(12, Math.round(A.d * (A.d > 2 ? 4 : 14)))) : Math.max(4, Math.round(A.d * 16)); for (let i = 0; i <= n - (A.loop ? 1 : 0); i++) jobs.push([w, a, (i + 0.01) * A.d / n]); } g.setTransform(dpr, 0, 0, dpr, 0, 0); return new Promise(ok => { const go = () => { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 10) { const [w, a, t] = jobs.shift(); chxBudT = performance.now(); chxBud = 99; chx2(g, w, -999, 0, h, { ...o, anim: a, t }); } jobs.length ? setTimeout(go, 12) : ok(); }; go(); }); }
  const chxSolid2 = c => (/^#[0-9a-f]{6}$/i.test(c) ? c : /^#[0-9a-f]{3}$/i.test(c) ? '#' + [1, 2, 3].map(i => c[i] + c[i]).join('') : '#ff4d4d');
  // 头像：头和肩膀，透明底。同步回传 data URL，画过的存着
  const chxIm = {};
  function chxImg(who, px = 96, mood = 'ok') {
    const d = chxOf(who), S = px <= 64 ? 64 : px <= 128 ? 128 : 256, k = d.id + S + mood; if (chxIm[k]) return chxIm[k];
    // 框：头 + 耳朵 / 帽子整个看得到，下面切到胸口，正方形
    const r = chxDraw(d, { lod: S > 128 ? -1 : 0, yaw: -0.42, el: 0.06, anim: 'idle', k: 0.25, t: 0, mood, S: S * (d.s.pz || 1.22), box: (D, V, a, b, c, y1) => { const y0 = 0.36, h = Math.max(0.68, y1 - y0 + 0.03), cx = V.length ? (() => { let lo = 9, hi = -9; for (let i = 0; i < V.length / 3; i++) if (D.J[i * 4] === 2) { lo = Math.min(lo, V[i * 3]); hi = Math.max(hi, V[i * 3]); } return (lo + hi) / 2; })() : 0; return [cx - h / 2, cx + h / 2, y0, y0 + h]; } });
    const c = chxCv(S), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(r.c, 0, 0, S, S); return (chxIm[k] = c.toDataURL('image/webp', 0.92));
  }
