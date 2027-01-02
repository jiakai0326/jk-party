// 🧪 破烂航空：后面几关的新大事（bal 飞机歪 · num 号码 · frz 漏电 · pin 密码锁）一件一件量：几成做得到、几秒
// node test/pln_ev.js <每格几次> [人数，5,4,3,2] [bal,num,frz,pin]　　humans = 几部真的手机（自动玩，可是要自己看画面上写的）
// 真的手机那种：只准用自己手机看得到的东西 + 别人「喊」出来的话（看得到的人把上面那张念出来，晚 1.2 秒才听到）
const { start } = require('./pln_sim'), DT = 1 / 60, flush = () => new Promise(r => setImmediate(r));
const KS = ['bal', 'num', 'frz', 'pin'];
// 人的脑袋：say = 我看得到、要喊的；听到才动。没有一个人可以看房主的答案
const HUM = `(() => { let mem = {}; const B0 = plnBrain; window.hear = (k, v) => { mem[k] = v; }; window.mind = (t, say) => { const h = pln, G = plnG(), y = h && h.w && h.w.py, N = y && y.N; if (!N || y.t < 0) { mem = {}; return; } const k = y.k + y.id + ':' + N.r + (y.k === 'pin' ? ':' + N.x : ''); if (mem.k !== k) mem = { k, t };
  if (y.k === 'bal' && y.n === me.id) say('bal', { k, a: N.a, m: N.m || y.L.length }); if (y.k === 'num' && h.w.pi !== me.id) for (const id of y.L) if (id !== me.id) say('n' + id, { k, v: N.v[id] }); if (y.k === 'frz' && y.n === me.id) say('frz', { k, stop: N.p || N.q < 0.9 ? 1 : 0 }); if (y.k === 'pin') N.o.forEach((o, i) => { if (o === me.id) say('d' + i, { k, v: N.c[i] }); });
  if (y.k === 'pin' && y.n === me.id) { const D = N.c.split('').map((_, i) => mem['d' + i]); if (D.every(d => d && d.k === k) && !mem.sent && t > mem.t + 3) { mem.sent = 1; plnSend1('yn', +D.map(d => d.v).join('')); } } };
  const g = (p, x, z, r) => { if (plnD(p, x, z) < r) return; const q = plnWay(p, x, z); p.ux = q[0] * 0.85; p.uz = q[1] * 0.85; };
  plnBrain = (h, G, id, dt) => { const y = h.w.py, N = y && y.N; if (!N || id !== me.id || y.t < 0 || h.w.pi === id || PLY.K[y.k].pn || (h.p[id].st > 0) || h.p[id].o > 0) return B0(h, G, id, dt); const p = h.p[id], k = y.k + y.id + ':' + N.r; p.ux = p.uz = 0; p.u = null;
    if (y.k === 'bal') { const q = mem.bal || (y.n === id ? { k, a: N.a } : null); if (!q || q.k !== k) return; const i = y.L.indexOf(id), s = i < q.a ? -1 : 1; g(p, s, clamp(p.z, -5, 7.5), 0.12); } /* 说好照次序：前面几个去红边 */
    else if (y.k === 'num') { const q = mem['n' + id]; if (!q || q.k !== k) return; const s = P10.S[N.s[q.v]]; g(p, s[0], s[1], 0.35); } else if (y.n !== id) { const q = mem.frz; if (!q || q.stop || q.k !== k) return; const i = y.L.indexOf(id); g(p, ((i % 3) - 1) * 0.75, N.z ? 5.9 + (i % 2) * 0.9 : -4 - (i % 2) * 0.8, 0.3); } };
})()`;
async function ev(k, n, humans, seed, o = {}) { // 开一趟 → 起飞后 5 秒叫出这一件 → 量
  const r = start({ humans, bots: n - humans, tour: 13, seed, jb: 1, air: 0, lat: 90, jit: 60, ...o }), H = r.cs[0], q = []; let t = 0; if (humans > 1) for (const c of r.cs) c.x(HUM);
  const w = () => H.h().w; let st = 0, id = 0, y0 = 0; while (t < 75) { r.net.tick(); t += DT; const W = w(); W.hp = 100; W.nx = W.jn = 99; W.wn8 = 99; W.f = []; W.jb = []; if (H.h().w.cr) W.cr = null;
    if (!st && W.t > 5) { W.yt = 99; W.py = null; W.wg = W.bg = null; const G = r.g(), V = H.x(`(() => { const h = pln, G = plnG(); G.ev.nk = 0; h.w.yc = {}; h.w.yl = ''; return plyNew(h, G, ['${k}']); })()`); if (!V) return { ok: -1, t: 0 }; st = 1; id = W.py.id; y0 = W.ye ? W.ye[0] : 0; void G; }
    if (st && humans > 1) { for (const c of r.cs) c.env.window.mind(t, (a, v) => q.push([t + 1.2, a, v])); while (q.length && q[0][0] <= t) { const e = q.shift(); for (const c of r.cs) c.env.window.hear(e[1], e[2]); } }
    if (st && !W.py) { await flush(); return { ok: W.ye && W.ye[0] > y0 ? W.ye[2] : -2, t: t - 5 }; } if (!(Math.round(t * 60) % 30)) await flush(); } return { ok: -3, t, id }; }
module.exports = { ev, KS };
if (require.main === module) (async () => { const N = +process.argv[2] || 10, P = (process.argv[3] || '5,4,3,2').split(',').map(Number), L = (process.argv[4] || KS.join()).split(',');
  for (const k of L) for (const n of P) for (const hu of [1, n]) { let ok = 0, tt = 0; const X = {}; for (let i = 0; i < N; i++) { const o = await ev(k, n, hu, 300 + i * 17 + n); if (o.ok === 1) { ok++; tt += o.t; } else X[o.ok] = (X[o.ok] || 0) + 1; } console.log(`${k} ${n} 人（${hu} 部真的手机）做到 ${Math.round(ok / N * 100)}%　平均 ${ok ? (tt / ok).toFixed(1) : '-'} 秒　${JSON.stringify(X)}`); } process.exit(0); })();
