  // ═══ sk：小零件建模器（布丁大闯关、漂移小车、勾勾乐 用来做车、钩子、奖杯、机关）═══
  // 圆角零件一个一个放进来，最后合成一份：一个 mesh 上色（跟人物同一套 toon 光）+ 一个 mesh 画外线，所以一台车只要 2 个 draw call。
  // const b = skB(); b.box(宽, 高, 深, 颜色, {x, y, z, rx, ry, rz, r 圆角}); … const m = b.done({w: 外线粗细}); scene.add(m.g); m.dispose();
  // 位置 = 零件的正中心（lathe 例外：照 pts 的 y）。颜色可以给函数 (x, y, z) → 颜色（零件自己的坐标），做条纹用。
  const skV = {}; // 颜色 → 线性 [r, g, b]
  function skCol(c) { if (skV[c]) return skV[c]; const k = new THREE.Color(c); return (skV[c] = [k.r, k.g, k.b]); }
  function skRaw(p, i, n) { return { p, i, n }; }
  function skBox(w, h, d, r, q) { // 圆角方块，q = 圆角切几段
    const H = [w / 2, h / 2, d / 2], p = [], n = [], ix = []; r = Math.max(0.0001, Math.min(r, H[0], H[1], H[2])); const at = (k, a) => (k <= q ? -H[a] + r * k / q : H[a] - r * (2 * q + 1 - k) / q), m = 2 * q + 2;
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const u = (a + 1) % 3, v = (a + 2) % 3, b = p.length / 3;
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const c = [0, 0, 0]; c[a] = s * H[a]; c[u] = at(i, u); c[v] = at(j, v); const e = [0, 1, 2].map(k => Math.max(-(H[k] - r), Math.min(H[k] - r, c[k]))), dx = c.map((x, k) => x - e[k]), l = Math.hypot(dx[0], dx[1], dx[2]) || 1; for (let k = 0; k < 3; k++) { n.push(dx[k] / l); } p.push(e[0] + dx[0] / l * r, e[1] + dx[1] / l * r, e[2] + dx[2] / l * r); }
      for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const A = b + j * m + i, C = A + m; if (s > 0) ix.push(A, A + 1, C + 1, A, C + 1, C); else ix.push(A, C + 1, A + 1, A, C, C + 1); } }
    return skRaw(p, ix, n);
  }
  function skLathe(pts, sg) { // pts: [半径, 高, 硬边?]，由下往上
    const p = [], n = [], ix = [], K = pts.length, nr = pts.map((q, k) => { const a = pts[Math.max(0, k - 1)], c = pts[Math.min(K - 1, k + 1)], x = c[1] - a[1], y = a[0] - c[0], l = Math.hypot(x, y) || 1; return q[0] < 1e-5 ? [0, k ? 1 : -1] : [x / l, y / l]; });
    for (let k = 0; k < K; k++) for (let i = 0; i <= sg; i++) { const a = i / sg * 6.283185, c = Math.cos(a), s = Math.sin(a); p.push(s * pts[k][0], pts[k][1], c * pts[k][0]); n.push(s * nr[k][0], nr[k][1], c * nr[k][0]); }
    for (let k = 0; k < K - 1; k++) for (let i = 0; i < sg; i++) { const A = k * (sg + 1) + i, C = A + sg + 1; if (pts[k][0] > 1e-5) ix.push(A, A + 1, C + 1); if (pts[k + 1][0] > 1e-5) ix.push(A, C + 1, C); }
    return skRaw(p, ix, n);
  }
  function skTube(pts, rf, sg, loop) { // 沿着点的管子，头尾是圆的
    const V = pts.map(q => new THREE.Vector3(q[0], q[1], q[2])), K = V.length, p = [], n = [], ix = [], t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
    for (let k = 0; k < K; k++) { t.copy(V[loop ? (k + 1) % K : Math.min(K - 1, k + 1)]).sub(V[loop ? (k + K - 1) % K : Math.max(0, k - 1)]).normalize(); if (!k) u.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0); u.addScaledVector(t, -u.dot(t)).normalize(); v.crossVectors(t, u);
      const r = rf(k / (K - 1 || 1)); for (let i = 0; i <= sg; i++) { const a = i / sg * 6.283185, c = Math.cos(a), s = Math.sin(a), x = u.x * c + v.x * s, y = u.y * c + v.y * s, z = u.z * c + v.z * s; p.push(V[k].x + x * r, V[k].y + y * r, V[k].z + z * r); n.push(x, y, z); } }
    const R = loop ? K : K - 1; for (let k = 0; k < R; k++) for (let i = 0; i < sg; i++) { const A = k * (sg + 1) + i, C = ((k + 1) % K) * (sg + 1) + i; ix.push(A, A + 1, C + 1, A, C + 1, C); }
    if (!loop) for (const e of [0, K - 1]) { const o = V[e ? K - 2 : 1], d = new THREE.Vector3().copy(V[e]).sub(o).normalize(), b = p.length / 3, r = rf(e ? 1 : 0); p.push(V[e].x + d.x * r * 0.5, V[e].y + d.y * r * 0.5, V[e].z + d.z * r * 0.5); n.push(d.x, d.y, d.z); for (let i = 0; i < sg; i++) { const A = e * (sg + 1) + i; if (e) ix.push(b, A, A + 1); else ix.push(b, A + 1, A); } }
    return skRaw(p, ix, n);
  }
  function skExt(poly, d, r) { // 平面图形（xy，逆时针）挤成有圆边的板
    const V2 = q => new THREE.Vector2(q[0], q[1]); if (THREE.ShapeUtils.area(poly.map(V2)) < 0) poly = poly.slice().reverse();
    const N = poly.length, p = [], n = [], ix = [], en = poly.map((a, k) => { const c = poly[(k + 1) % N], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; }), cn = poly.map((q, k) => { const a = en[(k + N - 1) % N], c = en[k], x = a[0] + c[0], y = a[1] + c[1], l = Math.hypot(x, y) || 1; return [x / l, y / l, 1 / Math.max(0.5, (x * c[0] + y * c[1]) / l)]; });
    const rg = [[1, d / 2, 0, 1], [0, d / 2 - r, 1, 0.35], [0, -d / 2 + r, 1, -0.35], [1, -d / 2, 0, -1]]; for (const [ins, z, w, nz] of rg) poly.forEach((q, k) => { const c = cn[k]; p.push(q[0] - c[0] * c[2] * r * ins, q[1] - c[1] * c[2] * r * ins, z); const a = w || 0.5, l = Math.hypot(a, nz); n.push(c[0] * a / l, c[1] * a / l, nz / l); });
    for (let j = 0; j < 3; j++) for (let k = 0; k < N; k++) { const A = j * N + k, B = j * N + (k + 1) % N; ix.push(A, A + N, B + N, A, B + N, B); }
    const tr = THREE.ShapeUtils.triangulateShape(poly.map(V2), []); for (const t of tr) { ix.push(t[0], t[1], t[2]); ix.push(3 * N + t[0], 3 * N + t[2], 3 * N + t[1]); }
    return skRaw(p, ix, n);
  }
  function skB() {
    const T = THREE, P = [], N = [], C = [], O = [], I = [], M = [new T.Matrix4()], e = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3(), s3 = new T.Vector3(), nm = new T.Matrix3(), B = {};
    const mat = o => { e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); q.setFromEuler(e); const s = o.s || 1; return new T.Matrix4().multiplyMatrices(M[M.length - 1], new T.Matrix4().compose(v.set(o.x || 0, o.y || 0, o.z || 0), q, s3.set(s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1)))); };
    B.at = (o, f) => { M.push(mat(o)); f(B); M.pop(); return B; };
    B.emit = (g, c, o = {}) => { const m = mat(o), fc = typeof c === 'function', flip = m.determinant() < 0, ol = o.ol == null ? 1 : o.ol, gl = o.gl || 0; nm.getNormalMatrix(m);
      const put = (i, k) => { i *= 3; v.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(m); P.push(v.x, v.y, v.z); v.set(g.n[i], g.n[i + 1], g.n[i + 2]).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(k[0], k[1], k[2]); O.push(ol, gl); return P.length / 3 - 1; };
      if (!fc) { const b = P.length / 3, k = skCol(c); for (let i = 0; i < g.p.length / 3; i++) put(i, k); for (let i = 0; i < g.i.length; i += 3) flip ? I.push(b + g.i[i], b + g.i[i + 2], b + g.i[i + 1]) : I.push(b + g.i[i], b + g.i[i + 1], b + g.i[i + 2]); return B; }
      const mp = new Map(), p = g.p; for (let i = 0; i < g.i.length; i += 3) { const t = [g.i[i], g.i[i + 1], g.i[i + 2]], av = k => (p[t[0] * 3 + k] + p[t[1] * 3 + k] + p[t[2] * 3 + k]) / 3, cc = c(av(0), av(1), av(2)), q = t.map(j => { const k = j + cc; let r = mp.get(k); if (r == null) mp.set(k, r = put(j, skCol(cc))); return r; }); flip ? I.push(q[0], q[2], q[1]) : I.push(q[0], q[1], q[2]); } return B; }; // 颜色是函数：每个三角形一个颜色，边界才会是利落的
    B.box = (w, h, d, c, o = {}) => B.emit(skBox(w, h, d, o.r == null ? Math.min(w, h, d) * 0.28 : o.r, o.q || 1), c, o);
    B.cyl = (rt, rb, h, c, o = {}) => { const k = Math.min(o.r == null ? Math.min(rt, rb, h) * 0.3 : o.r, h * 0.45), y = h / 2; return B.emit(skLathe([[0, -y], [Math.max(1e-4, rb - k), -y], [rb, -y + k], [rt, y - k], [Math.max(1e-4, rt - k), y], [0, y]], o.n || 14), c, o); };
    B.lathe = (pts, c, o = {}) => B.emit(skLathe(pts, o.n || 16), c, o);
    B.sph = (r, c, o = {}) => { const m = o.m || 7, a = []; for (let i = 0; i <= m; i++) { const t = i / m * Math.PI; a.push([i && i < m ? Math.sin(t) * r : 0, -Math.cos(t) * r]); } return B.emit(skLathe(a, o.n || 12), c, o); };
    B.tube = (pts, r, c, o = {}) => B.emit(skTube(pts, typeof r === 'function' ? r : () => r, o.n || 7, o.loop), c, o);
    B.tor = (R, r, c, o = {}) => { const m = o.m || 18, f = o.arc || 6.283185, full = f > 6.28, a = []; for (let i = 0; i < m + (full ? 0 : 1); i++) { const t = (o.a0 || 0) + i / m * f; a.push([Math.cos(t) * R, Math.sin(t) * R, 0]); } return B.tube(a, r, c, { ...o, loop: full }); }; // 站着的圈（xy 平面）
    B.ext = (poly, d, c, o = {}) => B.emit(skExt(poly, d, o.r == null ? d * 0.25 : o.r), c, o);
    B.tris = () => I.length / 3;
    B.geo = () => { const g = new T.BufferGeometry(), A = (k, a, z) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), z)); A('position', P, 3); A('normal', N, 3); A('color', C, 3); A('chxo', O, 2); g.setIndex(P.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(I), 1) : new T.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere(); return g; };
    B.done = (o = {}) => skMesh(B.geo(), o);
    return B;
  }
  function skMats(w) { // [上色, 外线]。w = 外线粗细（世界单位）
    const a = chxHook(new THREE.MeshToonMaterial({ vertexColors: true }), 0), l = chxHook(new THREE.MeshBasicMaterial({ color: CHX_INK, side: THREE.BackSide }), 1); l.userData.chx.chxW.value = w || 0.02;
    const hk = l.onBeforeCompile; l.onBeforeCompile = sh => { hk(sh); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec3 transformedNormal = normal;\n#ifdef USE_INSTANCING\ntransformedNormal = mat3(instanceMatrix) * transformedNormal;\n#endif\ntransformedNormal = normalMatrix * transformedNormal;\n#include <project_vertex>'); }; l.customProgramCacheKey = () => 'skl'; return [a, l]; // 人物的外线着色器靠骨头算法线；没有骨头的零件自己补
  }
  function skMesh(geo, o = {}) { // o.mats = 共用的材质（自己 dispose）；o.line = false 不画外线；o.keep = 几何是共用的，不要跟着放掉
    const g = new THREE.Group(), ms = o.mats || skMats(o.w), body = new THREE.Mesh(geo, ms[0]); g.add(body); let line = null; if (o.line !== false) { line = new THREE.Mesh(geo, ms[1]); g.add(line); }
    body.castShadow = !!o.cast; body.receiveShadow = !!o.recv;
    return { g, body, line, mats: ms, geo, dispose() { g.removeFromParent(); if (!o.keep) geo.dispose(); if (!o.mats) ms.forEach(m => m.dispose()); } };
  }
  let skSf = null; const skSoft = () => { // 没有显卡、用 CPU 画图的电脑：一开始就用最低画质
    if (skSf == null) { skSf = false; try { const g = document.createElement('canvas').getContext('webgl'), e = g && g.getExtension('WEBGL_debug_renderer_info'); if (e) skSf = /swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(e.UNMASKED_RENDERER_WEBGL)); const l = g && g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch {} } return skSf; };
  const skRatio = q => Math.min([2, 1.5, 1][q], window.devicePixelRatio || 1) * (skSoft() ? 0.7 : 1), skAA = () => (window.devicePixelRatio || 1) < 2 && !skSoft(); // 画质 q 用几倍像素、要不要抗锯齿
  const skFade = (ms, a) => { for (const m of ms) if (m.userData.chx) m.userData.chx.chxFd.value = a; }; // 网点淡出（不用重编着色器）
  // 卡不卡：用真的每格时间（没有截短）。回传 0 = 还好，1 = 降一级画质（st.q 已经加 1），2 = 最低画质还是太卡，换 2D。st = 游戏自己的 r3
  function skPace(st, raw, slow) {
    if (!(raw > 0) || raw > 1) return 0; st.ema = (st.ema || 0.016) * 0.96 + Math.min(0.4, raw) * 0.04; st.pt = (st.pt || 0) + raw; if (slow < 0.01) return st.ema > slow ? 2 : 0; // 切去别的 app 回来那一格不算
    if (st.pt < 1.5 || st.ema < (st.q < 2 ? Math.min(slow, 0.027) : slow)) return 0; if (st.q < 2) { if (slow > 1) return 0; st.q++; st.ema = 0.02; st.pt = 0; return 1; } return 2;
  }
