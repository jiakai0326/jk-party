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
