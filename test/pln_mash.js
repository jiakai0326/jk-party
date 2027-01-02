// 🙃 破烂航空：乱按队。四部真的手机，没有人看画面、没有人讲话：随便走、随便转头、主按钮一直按住、面板看到就乱按
// node test/pln_mash.js <每关几趟> [人数，4] [关，1,2,3…] [air=连机场一起乱按]　量别的版本：PLN_SRC=<那一版的 src>
// 目标：第 1 关最多 1 成，第 2 关起 0。t_plane.js 有一段用它守着
const { start } = require('./pln_sim'), DT = 1 / 30, flush = () => new Promise(r => setImmediate(r));
// 每种机器乱按一次有几成会中（照面板真的玩法算）、几秒试一次
const JP = { wire: [1 / 120, 1.3], dial: [1 / 12, 1.9], freq: [1 / 200, 2], code: [1 / 9000, 2], pump: [1 / 20, 4], sym: [1 / 120, 1.3], maze: [1 / 60, 4], med: [1 / 120, 1.3], gear: [0.5, 2], flap: [1 / 9, 1.8] };
const MASH = `(() => { const R = Math.random, M = { d: 0, p: 0, j: 0, y: 0, a: 0, o: 0 }; window.mash = (t, JP) => { const h = pln, G = plnG(); if (!h || !G || !h.inG || !h.me) return;
  if (t > M.d) { M.d = t + 0.4 + R() * 0.8; const a = R() * 6.28, k = R() < 0.15 ? 0 : 1; h.joy = { x: Math.cos(a) * k, y: Math.sin(a) * k }; h.yaw = plnAng(h.yaw + (R() - 0.5) * 3); }
  if (G.ph === 'air') { if (t > M.a) { M.a = t + 0.5 + R() * 0.5; if (R() < 0.3) plaDrop(h); else plnPress(1); if (window.mashAir) window.mashAir(h, G, t); } return; } if (G.ph !== 'fly') return;
  if (t > M.p) { M.p = t + (M.on ? 0.15 : 0.5 + R() * 2.2); M.on = !M.on; if (M.on) plnPress(1); else if (R() < 0.5) plnPress(0); }
  if (h.w.dm && R() < 0.02) plnSend1('dm', Math.floor(R() * 5));
  const n = h.near, j = n && n.k === 'job' && h.w.jb.find(q => q.id === n.i); if (j && pljCan(h.w, me.id, j.k) && t > M.j) { const q = JP[j.k]; if (M.ji === j.id) plnSend1(R() < q[0] ? 'jok' : 'jno', j.id); M.ji = j.id; M.j = t + q[1] * (0.7 + R() * 0.6); }
  if (n && n.k === 'cup' && R() < 0.03) plnSend1('cup', 1 + Math.floor(R() * 4)); if (R() < 0.004) plnSend1('drop', 0);
  const y = h.w.py; if (y && h.w.pi !== me.id && y.t > 0 && t > M.y) { M.y = t + 0.3 + R() * 0.5; if (y.k === 'ord') { const C = plyCt(y).map((c, i) => [c, i]).filter(q => q[0].o === me.id); if (C.length) { const q = C[Math.floor(R() * C.length)]; plnSend1('yo', q[1] * 10 + (q[0].y === 0 ? 1 : q[0].y === 1 ? Math.floor(R() * 2) : 1 + Math.floor(R() * 4))); } } else if (y.k === 'jump') { if (R() < 0.6) plnSend1('yj', 0); } else if (y.k === 'pass' && y.h === me.id) plnSend1('yp', Math.floor(R() * y.L.length)); else if (y.k === 'call') plnSend1('yk', 0); else if (y.k === 'mask') plnSend1('ym', R() < 0.6 ? 1 : 0); else if (y.k === 'pin' && y.n === me.id && R() < 0.3) plnSend1('yn', 1111 + Math.floor(R() * 8888)); }
  if (window.mashMore) window.mashMore(h, G, t); }; })()`;
async function mash(tr, n, seed, o = {}) {
  const r = start({ humans: n, bots: 0, tour: tr, seed, jb: 1, air: 1, auto: false, ...o }); if (!o.sky) { const st = r.st(); void st; } for (const c of r.cs) c.x(MASH);
  if (!o.airport) { for (const c of r.cs) { const g = c.env.S.g; g.ph = 'fly'; g.air = null; c.bind(); } r.net.truth.g.ph = 'fly'; r.net.truth.g.air = null; }
  let t = 0, i = 0, why = ''; while (r.g().ph !== 'over' && t < 420) { r.net.tick(1000 * DT); t += DT; for (const c of r.cs) c.env.window.mash(t, JP); if (!(++i % 30)) await flush(); } await flush();
  const R = r.g().res || {}; why = R.why || (R.bl ? 'bl' : ''); return { ok: R.ok || 0, hp: R.hp || 0, t, ph: r.g().ph, why };
}
module.exports = { mash };
if (require.main === module) (async () => { const N = +process.argv[2] || 10, P = (process.argv[3] || '4').split(',').map(Number), L = (process.argv[4] || '1,2,3,4,5,6,7,8,9').split(',').map(Number), airport = process.argv[5] === 'air';
  for (const n of P) for (const tr of L) { const W = {}; let ok = 0, die = 0; for (let i = 0; i < N; i++) { const o = await mash(tr, n, 900 * tr + 31 * i + n, { airport }); if (o.ok) ok++; else { die += o.t; W[o.why || o.ph] = (W[o.why || o.ph] || 0) + 1; } } console.log(`乱按 ${n} 人 第 ${tr} 关　到 ${Math.round(ok / N * 100)}%　死的在 ${N - ok ? Math.round(die / (N - ok)) : '-'} 秒　${JSON.stringify(W)}`); } process.exit(0); })();
