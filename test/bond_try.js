// 🪢 绑在一起：快快试一关。node test/bond_try.js <第几关 或 a-b> <几个人,…> [maxT]   印：几秒、掉几次；过不到就印每个人卡在哪里
const { start } = require('./bond_sim');
const A = process.argv[2] || '1', N = (process.argv[3] || '4').split(',').map(Number), maxT = +process.argv[4] || 240, [a, b] = A.split('-').map(Number);
function one(lv, n, o = {}) { // 一关：n 个身体，全部自动。回 { ok, t, falls }
  const R = start({ humans: o.humans || 1, bots: n - (o.humans || 1), min2: n === 2, lv: lv + 1, ...o }), { net, cs } = R; let T = 0;
  for (let f = 0; f < 60 * (o.maxT || maxT) * 1.2; f++) { net.tick(); const c = cs.find(c => !c.off), g = c.env.S.g, B = c.bnd(); if (B && B.L && !B.strict) for (const q of cs) if (q.bnd()) { q.bnd().strict = 1; q.bnd().gag = 1; } if (o.hook) o.hook(R, f); T = B ? B.t : 0;
    if (g.lv !== lv || g.ph !== 'play') { const r = g.res[lv]; return { ok: 1, t: r.t, falls: r.f || 0, b: r.b, R }; } }
  const c = cs[0], B = c.bnd(), g = c.env.S.g; return { ok: 0, t: T, falls: g.lf, R, why: `seg ${B.done} ${JSON.stringify({ k: B.L.segs[B.done].k, how: B.L.segs[B.done].how })} cp ${g.cp} ld ${JSON.stringify(g.ld)} ` + g.ids.map(id => { const q = B.b[id]; return Math.round(q.x - B.L.segs[B.done].x0) + ',' + Math.round(q.y - B.L.segs[B.done].ay) + (q.g ? 'g' : '') + (q.in ? 'I' : '') + (q.on ? 'H' : ''); }).join(' ') };
}
module.exports = { one };
if (require.main === module) for (let lv = a; lv <= (b || a); lv++) console.log('L' + lv, N.map(n => { const r = one(lv - 1, n); return `n${n} ${r.ok ? r.t + 's f' + r.falls : 'STUCK ' + r.t.toFixed(0) + 's f' + r.falls + ' ' + r.why}`; }).join(' | '));
