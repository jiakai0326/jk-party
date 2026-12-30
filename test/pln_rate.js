// 📏 破烂航空：每一关飞得到几成。一半的人（四舍五入）会玩，另一半是第一次玩的：一半时间乱走、反应慢、看到坏了要两三秒才动、机器常常修错、喊来喊去的事三成过不了、当机长会乱飞
// node test/pln_rate.js <每格几趟> [人数，4,2,1] [关，1,2,…9]   量别的版本：PLN_SRC=<那一版的 src> node test/pln_rate.js …
// 不是测试（没有对错），改难度的时候拿来看。t_plane.js 第 17 段用它守着大概的样子
const { start } = require('./pln_sim'), DT = 1 / 60, flush = () => new Promise(r => setImmediate(r));
const SLOP = `(() => { const B0 = plnBrain, D0 = plnDo, C0 = plnCap, R = Math.random, S = {}, is = id => slop.has(id), slow = (h, id) => { const w = h.w, s = S[id] || (S[id] = { n: 0, off: 0 }); if (w.t > s.n) { s.off = !s.off; s.n = w.t + 3 + R() * 4; s.x = (R() - 0.5) * 1.6; s.z = -5 + R() * 12; s.jx = R() * 2 - 1; s.jy = R() * 2 - 1; } return s; };
  plnBrain = (h, G, id, dt) => { { const b = h.br[id], T = b && b.tk; if (T && T.k === 'job' && b.jt > 0) b.jt -= dt * (is(id) ? 0.78 : 0.62); /* 真人要问、要念：八秒左右才修好一台；第一次玩的十三秒 */ if (T && is(id) && b.lk !== T.k + T.i) { b.lk = T.k + T.i; b.w = h.w.t + 1.5 + R() * 2.5; } } if (!is(id) || h.w.t < 0) return B0(h, G, id, dt); const s = slow(h, id), p = h.p[id]; if (!s.off || p.wn || h.w.pi === id) return B0(h, G, id, dt); p.u = null; const y = plnD(p, s.x, s.z) < 0.4 ? [0, 0] : plnWay(p, s.x, s.z); p.ux = y[0] * 0.8; p.uz = y[1] * 0.8; };
  plnDo = (h, id, q, k, i) => D0(h, id, q, k === 'jok' && is(id) && R() < 0.4 ? 'jno' : k, i);
  plnCap = (h, t, T) => { const c = C0(h, t, T), id = h.w.pi; if (!is(id) || t > T) return c; const s = slow(h, id); return s.off && R() < 1 ? [clamp(c[0] * 0.3 + s.jx * 0.6, -1, 1), clamp(c[1] * 0.3 + s.jy * 0.5, -1, 1)] : c; };
})()`;
async function one(tr, n, seed) { // 一趟：回传 { ok, hp, t, why }
  const r = start({ humans: 1, bots: n - 1, tour: tr, seed, jb: 1, cg: CG[seed % CG.length] }), c = r.cs[0], ids = r.g().ids, k = Math.floor(n / 2) + (n % 2 && seed % 2 ? 1 : 0), sl = new Set(ids.map((id, i) => [((i + 1) * 7919 + seed * 104729) % 1009, id]).sort((a, b) => a[0] - b[0]).slice(0, k).map(q => q[1])); c.env.window.slop = sl; c.x('window.slop && (globalThis.slop = window.slop)'); c.x(SLOP);
  const w = c.h().w; let py = 0, stuck = 0, t = 0; while (r.g().ph === 'fly' && t < 260) { r.net.tick(); t += DT; const y = w.py; if (y && y.id !== py) { py = y.id; stuck = k && Math.random() < 0.3; } if (y && stuck) { if (y.k === 'ord') { y.sc = 0; } else if (y.k === 'jump') { y.c = 0; y.p = {}; y.w0 = null; } else if (y.k === 'pass') y.c = 0; else if (y.k === 'dark') y.p = 0; } if (!(Math.round(t * 60) % 40)) await flush(); } await flush();
  const R = r.g().res || {}; return { ok: R.ok || 0, hp: R.hp || 0, t: w.t, why: R.why || (R.bl ? 'bl' : ''), res: R };
}
const CG = [['box', 'hen'], ['hen', 'ball'], ['box', 'kid'], ['hen', 'crab'], ['ball', 'kid'], ['box', 'boom']];
async function idle(n, seed, tr = 1) { const r = start({ humans: n, bots: 0, tour: tr, seed, jb: 1, auto: false }), w = r.cs[0].h().w; let t = 0; while (r.g().ph === 'fly' && t < 260) { r.net.tick(); t += DT; if (!(Math.round(t * 60) % 40)) await flush(); } await flush(); return { ok: (r.g().res || {}).ok || 0, t: w.t }; }
module.exports = { one, idle };
if (require.main === module) (async () => { const [N, P, L] = [+process.argv[2] || 10, (process.argv[3] || '4,2,1').split(',').map(Number), (process.argv[4] || '1,2,3,4,5,6,7,8,9').split(',').map(Number)];
  for (const n of P) for (const tr of L) { const W = {}; let ok = 0, hp = 0, die = 0; for (let i = 0; i < N; i++) { const o = await one(tr, n, 1000 * tr + 37 * i + n); if (o.ok) { ok++; hp += o.hp; } else { die += o.t; W[o.why] = (W[o.why] || 0) + 1; } } console.log(`${n} 人 第 ${tr} 关　到 ${Math.round(ok / N * 100)}%　到的剩 ${ok ? Math.round(hp / ok) : '-'}%　死的在 ${N - ok ? Math.round(die / (N - ok)) : '-'} 秒　${JSON.stringify(W)}`); }
  for (const n of [1, 2, 4]) { const a = []; for (let i = 0; i < 4; i++) a.push(await idle(n, 50 + i)); console.log(`${n} 人都不动 第 1 关：${a.map(o => (o.ok ? '到了！' : '') + Math.round(o.t)).join(' ')} 秒`); } })();
