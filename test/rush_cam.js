// 🍮 布丁大闯关：镜头检查（t_rush.js 用）。在网页里跑：把主角沿着整条赛道 / 场地搬一遍，每一步摆好镜头（ob3Pose，不画画面），
// 从镜头往主角射线：中间有「实心」的东西（没收起来、不透明度 ≥ 0.5）= 主角被挡住；
// 再往画面中间 9×9 个点射线：有 7 个以上打到「比主角近很多」的东西（不到一半距离）= 画面中间被很近的东西塞满。
// 连续超过 0.3 秒才算坏（大锤的杆子扫过去那一下不算）。布丁自己（别的玩家）不算场景。
// 回传 { steps, coverMax, fillMax（最长连续几秒）, cover, fill（总共几步）, where / whereF（第一次坏在哪、被什么挡） }
module.exports = function rushCamWalk() {
  const P = window.__party, o = P.x('ob'), r3 = o.r3, L = o.L, T = r3.T, G = P.state().g, m = o.me, W = r3.W, H = r3.H;
  const tick = P.x('obTick'), ground = P.x('obGround'), pose = P.x('ob3Pose'), discY = P.x('obDiscY'), discR = P.x('obDiscR'), BR = P.x('OB').BR;
  const skip = new Set(); for (const id in r3.ch) { r3.ch[id].g.traverse(x => skip.add(x)); skip.add(r3.ch[id].sh); }
  const meshes = []; r3.lv.traverse(x => { if (x.isMesh && !skip.has(x) && !(x.geometry && x.geometry.type === 'PlaneGeometry')) meshes.push(x); });
  const solid = x => { for (let p = x; p; p = p.parent) if (!p.visible) return false; const mt = x.material; return !(mt.transparent && mt.opacity < 0.5); };
  const rc = new T.Raycaster(), v = new T.Vector3(), dir = new T.Vector3(), nd = new T.Vector2();
  const first = far => { rc.far = far; const hs = rc.intersectObjects(meshes, false); for (const h of hs) if (solid(h.object)) return h; return null; };
  const name = h => h.object.geometry.type.replace('Geometry', '') + '@' + [h.point.x, h.point.y, h.point.z].map(q => q.toFixed(1)).join(',');
  const dt = 0.06, res = { steps: 0, cover: 0, fill: 0, coverMax: 0, fillMax: 0, where: null, whereF: null };
  let cam = null, cRun = 0, fRun = 0;
  const cut = () => { cam = null; cRun = fRun = 0; }; // 换一段路：镜头直接跳过去，重新算连续
  const step = (x, y, z, t, tag) => {
    tick(L, t); Object.assign(m, { x, y, z, vx: 0, vy: 0, vz: 0, st: 0, dv: 0, rc: 0, fall: 0, out: 0, fin: 0, hide: 0 }); o.fb = m;
    const ar = L.race ? 1 : L.ball ? 0.75 : 0.6, fx = x * ar, fz = z * ar, fy = Math.max(y, -2.5); // 跟 obFrame 一样：场地关镜头往中间靠
    if (!cam) cam = { x: fx, y: fy, z: fz }; else { const k = Math.min(1, dt * 7); cam.x += (fx - cam.x) * k; cam.y += (fy - cam.y) * Math.min(1, dt * 4); cam.z += (fz - cam.z) * k; }
    o.cam = { x: cam.x, y: cam.y, z: cam.z }; pose(G, t, false, W, H); r3.scene.updateMatrixWorld(true); r3.cam.updateMatrixWorld(true);
    const cp = r3.cam.position; let cov = null;
    for (const hy of [0.45, 0.85]) { v.set(x, y + hy, z); const D = v.distanceTo(cp); dir.copy(v).sub(cp).normalize(); rc.set(cp, dir); const h = first(D - 0.6); if (h) cov = h; }
    v.set(x, y + 0.5, z); const D = v.distanceTo(cp); let near = 0, nh = null;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { nd.set(-0.45 + i * 0.1125, -0.45 + j * 0.1125); rc.setFromCamera(nd, r3.cam); const h = first(D * 0.45); if (h) { near++; nh = h; } }
    res.steps++;
    if (cov) { res.cover++; cRun += dt; if (cRun > res.coverMax) res.coverMax = +cRun.toFixed(2); if (cRun > 0.3 && !res.where) res.where = tag + ' me ' + [x, y, z].map(q => q.toFixed(1)).join(',') + ' by ' + name(cov); } else cRun = 0;
    if (near >= 7) { res.fill++; fRun += dt; if (fRun > res.fillMax) res.fillMax = +fRun.toFixed(2); if (fRun > 0.3 && !res.whereF) res.whereF = tag + ' me ' + [x, y, z].map(q => q.toFixed(1)).join(',') + ' ' + near + '/81 by ' + name(nh); } else fRun = 0;
  };
  const stand = (x, y, z, t0, secs, tag) => { cut(); for (let t = t0; t < t0 + secs; t += dt) step(x, y, z, t, tag); };
  const keep = { x: m.x, y: m.y, z: m.z, flip: o.flip, tOff: o.tOff };
  if (L.race) {
    const path = L.path.map(i => L.plats[i]), end = path[path.length - 1], zEnd = end.cz - end.d / 2 + 0.8;
    for (const lane of [-1, 0, 1]) { // 用走路的速度从起点走到终点后面；没踩到平台 = 在跳（两块中间）
      cut(); let t = 2 + (lane + 1) * 1.7, pi = 0;
      for (let z = -0.6; z > zEnd; z -= 6.2 * dt, t += dt) {
        tick(L, t); while (pi + 1 < path.length && z < path[pi].cz - path[pi].d / 2 && z <= path[pi + 1].cz + path[pi + 1].d / 2) pi++;
        const a = path[pi], ax = a.cx + lane * Math.min(1.8, a.w * 0.3); let x = ax, y = a.cy;
        if (z < a.cz - a.d / 2 && pi + 1 < path.length) { const b = path[pi + 1], z0 = a.cz - a.d / 2, z1 = b.cz + b.d / 2, f = Math.min(1, Math.max(0, (z0 - z) / Math.max(0.01, z0 - z1))); x = ax + (b.cx + lane * Math.min(1.8, b.w * 0.3) - ax) * f; y = a.cy + (b.cy - a.cy) * f + Math.sin(f * Math.PI) * 0.9; }
        else { const gy = ground(L, x, z, t, y + 2); if (gy > y + 0.3) y = gy; } // 刚好有推推墙：站到它上面
        step(x, y, z, t, 'walk' + lane);
      }
    }
    const spots = L.cps.map((c, i) => [c.x, c.y, c.z, 'cp' + i]); // 站着不动：每个存档点（掉下去回来的地方）、过了终点线
    spots.push([0, L.finY, L.fin - 3, 'fin+3'], [0, L.finY, Math.max(L.fin - 6, zEnd + 0.6), 'fin+6']);
    for (const o2 of L.obs) if (o2.t === 'ham') spots.push([o2.x, o2.y, o2.z - 2.2, 'pastHam'], [o2.x, o2.y, o2.z - 4.2, 'pastHam2']); // 刚过每一个大锤
    for (const [x, y, z, tag] of spots) for (const dx of [-2, 0, 2]) stand(x + dx, y, z, 3 + dx, 4, tag);
  } else if (L.tiles) {
    for (const r of [3, 7]) { cut(); for (let a = 0, i = 0; a < 6.283; a += 6.2 * dt / r, i++) step(Math.cos(a) * r, 0, Math.sin(a) * r, 0.5 + (i * dt) % 3, 'ring' + r); }
  } else if (L.disc) {
    for (const r0 of [2, 6]) { cut(); let t = 1; for (let a = 0; a < 12.566; a += 6.2 * dt / r0, t += dt) { const r = Math.min(r0, Math.max(0.5, discR(t) - 1)), x = Math.cos(a) * r, z = Math.sin(a) * r; step(x, discY(L, x, z, t), z, t, 'disc' + r0); } }
  } else if (L.ball) {
    const B = o.ball; B.x = 0; B.z = 0; B.vx = B.vz = 0;
    for (const fl of [1, -1]) { o.flip = fl; for (const r of [BR + 0.75, 6]) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; stand(Math.cos(a) * r, 0, Math.sin(a) * r, 1, 1, 'ball fl' + fl + ' r' + r.toFixed(1) + ' a' + k); } }
  }
  Object.assign(m, { x: keep.x, y: keep.y, z: keep.z }); o.flip = keep.flip; o.cam = null;
  return res;
};
