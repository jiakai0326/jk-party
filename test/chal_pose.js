// 火柴人姿势点（算出来的，不是真人）：给 t_chal_count.js 和 t_chal.js 用。真的人从旁边拍：手掌固定在地上，手肘角度 th → 肩膀高度；身体从肩膀斜到脚。
// yaw = 镜头斜了几度，flare = 手肘往镜头开几度，knee = 跪着做
exports.body = function body(th, { yaw = 0, flare = 0, dir = 1, knee = 0 } = {}) {
  const rad = d => d * Math.PI / 180, fa = 0.27, ua = 0.30, bend = rad(180 - th), foot = 1.35, hy = fa + ua * Math.cos(bend), P = {};
  const back = ua * Math.sin(bend), sh = [0, hy, 0], end = knee ? [-0.95, 0.08, 0] : [-Math.sqrt(Math.max(0.1, foot * foot - (hy - 0.08) ** 2)), 0.08, 0];
  const mix = k => [sh[0] + (end[0] - sh[0]) * k, sh[1] + (end[1] - sh[1]) * k, 0]; P.sh = sh; P.el = [-back * Math.cos(rad(flare)), fa, back * Math.sin(rad(flare))]; P.wr = [0, 0, 0]; P.hip = mix(knee ? 0.55 : 0.38); P.kn = knee ? end : mix(0.68); P.an = knee ? [end[0] - 0.3, 0.3, 0] : end;
  for (const k in P) { const [x, y, z] = P[k]; P[k] = [(x * Math.cos(rad(yaw)) - z * Math.sin(rad(yaw))) * dir, y]; } return P;
};
// → 33 个点（0–1）。W / H = 画面大小；scale = 一米占画面高度多少
exports.lm = function lm(P, { W = 162, H = 288, noise = 0.004, vis = 0.95, cx = 0.5, scale = 0.23, floor = 0.62, hide = [], gs = () => 0 } = {}) {
  const L = Array.from({ length: 33 }, () => [0.5, 0.5, 0.1]), mid = (P.sh[0] + P.an[0]) / 2;
  const put = (i, p, v) => { L[i] = [cx + (p[0] - mid) * scale * H / W + gs() * noise, floor - p[1] * scale + gs() * noise, hide.includes(i) ? 0.1 : v]; };
  [[11, 'sh'], [13, 'el'], [15, 'wr'], [23, 'hip'], [25, 'kn'], [27, 'an']].forEach(([i, k]) => { put(i, P[k], vis); put(i + 1, P[k], Math.min(vis, 0.4)); }); return L;
};
// ── 深蹲：真的三维的人（米），再照手机镜头投影（近的大、远的小、手机放低或放高都不一样）。d = 大腿跟地面几度：90 站直，0 刚好平，负数更低
// yaw = 人转几度：0 正面对着手机，90 侧面。回 { 名字: [x, y, z] }，z = 往手机那边
exports.squat = function squat(d, { yaw = 0, lift = 0, bow = 0, dx = 0, dz = 0, split = 0 } = {}) {
  const rad = a => a * Math.PI / 180, k = (90 - d) / 90, fi = rad(28 * k), le = rad(Math.min(85, 42 * k + bow)), P = {}, hy = 0.08 + 0.42 * Math.cos(fi) + 0.42 * Math.sin(rad(d)), hz = 0.42 * Math.sin(fi) - 0.42 * Math.cos(rad(d));
  [-1, 1].forEach((s, i) => { const o = s * (0.12 + 0.1 * Math.max(0, k)), f = split * -s; P['an' + i] = [s * 0.13, 0.08, f]; P['kn' + i] = [o, 0.08 + 0.42 * Math.cos(fi), 0.42 * Math.sin(fi) + f]; P['hip' + i] = [s * 0.09, hy, hz]; P['sh' + i] = [s * 0.18, hy + 0.5 * Math.cos(le), hz + 0.5 * Math.sin(le)]; P['el' + i] = [s * 0.2, P['sh' + i][1] - 0.05, P['sh' + i][2] + 0.27]; P['wr' + i] = [s * 0.12, P['sh' + i][1] - 0.02, P['sh' + i][2] + 0.5]; });
  if (split) { P.kn0 = [-0.12, 0.08 + 0.42 * Math.sin(rad(70)), split + 0.05]; P.kn1 = [0.12, 0.12 + 0.3 * (1 - k), -split * 0.2]; } // 弓步：前后脚
  if (lift) { const a = rad(lift); P.kn0 = [-0.12, hy - 0.42 * Math.cos(a), 0.42 * Math.sin(a)]; P.an0 = [-0.12, P.kn0[1] - 0.42, 0.42 * Math.sin(a)]; } // 抬一只脚
  for (const n in P) { const [x, y, z] = P[n], w = rad(yaw); P[n] = [x * Math.cos(w) + z * Math.sin(w) + dx, y, z * Math.cos(w) - x * Math.sin(w) + dz]; } return P;
};
// 手机镜头：离 D 米、离地 ch 米、对着人的中间。W x H = 送去认的小图（直拿 216x288，横拿 288x216）。far = 远的那只脚看得多清楚
exports.shoot = function shoot(P, { W = 216, H = 288, D = 2.3, ch = 0.3, aim = 0.85, noise = 0.004, vis = 0.95, far = null, hide = [], fov = 66, sx = 0, sy = 0, gs = () => 0 } = {}) {
  const L = Array.from({ length: 33 }, () => [0.5, 0.5, 0.1]), p = Math.atan2(aim - ch, D), f = 0.5 / Math.tan(fov * Math.PI / 360) * Math.max(W, H), id = { sh: 11, el: 13, wr: 15, hip: 23, kn: 25, an: 27 };
  const zz = i => P['hip' + i][2] + P['sh' + i][2], back = Math.abs(zz(0) - zz(1)) < 0.12 ? -1 : zz(0) < zz(1) ? 0 : 1;
  for (const n in P) { const i = +n.slice(-1), j = id[n.slice(0, -1)] + i, [x, y, z] = P[n], Z = D - z, Y = y - ch, c = Z * Math.cos(p) + Y * Math.sin(p), u = (Y * Math.cos(p) - Z * Math.sin(p)) / c, nz = i === back && far != null ? noise * 2 : noise; L[j] = [0.5 + (x / c * f + 0) / W + sx + gs() * nz * H / W, 0.5 - u * f / H + sy + gs() * nz, hide.includes(j) ? 0.1 : i === back && far != null ? far : vis]; }
  return L;
};
// ── 平板撑：从旁边拍。hip = 屁股离直线几米（+ 往上翘，- 塌下去），arm = 'el' 手肘撑 / 'wr' 手掌撑，knee = 跪着，lie = 整个趴在地上。给 lm() 用
exports.plank = function plank({ hip = 0, arm = 'el', knee = 0, lie = 0, dir = 1, yaw = 0 } = {}) {
  const rad = a => a * Math.PI / 180, P = {}, sy = lie ? 0.12 : arm === 'el' ? 0.33 : 0.6, X = Math.sqrt(1.38 * 1.38 - (sy - 0.09) ** 2); P.sh = [0, sy]; P.an = [-X, knee === 2 ? 0.4 : 0.09];
  if (knee) { P.kn = [-X * 0.7, 0.05]; if (knee === 2) P.an = [-X * 0.72, 0.42]; P.hip = [-X * 0.38, sy + (0.05 - sy) * 0.54 + hip]; } else { P.hip = [-X * 0.38, sy + (0.09 - sy) * 0.38 + hip]; P.kn = [-X * 0.69, (P.hip[1] + P.an[1]) / 2 + 0.005]; }
  if (lie) { P.el = [0.15, 0.08]; P.wr = [0.32, 0.05]; } else if (arm === 'el') { P.el = [0, 0.04]; P.wr = [0.25, 0.04]; } else { P.el = [-0.02, 0.31]; P.wr = [0, 0.03]; }
  for (const k in P) P[k] = [P[k][0] * Math.cos(rad(yaw)) * dir, P[k][1]]; return P;
};
