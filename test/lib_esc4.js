// 🔐 主题密室共用：照答案算下一步要按什么（t_esc4.js 在浏览器里跑，t_esc4_net.js 在纯 node 跑）
const NEXT = () => { // 下一步可以做什么（照答案）：回 { who, use, clicks, hold }
  const x = window.__party.x, g = x('erS()'), W = x('er.W'), E = g.eyes, zs = x('erReach')(W, g, 0), hid = x('erHid'), lk = x('erLk'), cap = x('erCap')(g), mine = x('erMine1'), turn = window.__tn = (window.__tn || 0) + 1, any = E[turn % E.length], A = [], can = p => !hid(g, p) && zs.has(p.zi), room = () => E.find(i => mine(W, g, i).length < cap), at = i => (E.includes(g.it[i]) ? g.it[i] : null);
  for (const p of W.props) { if (!can(p)) continue; const f = g.f[p.id], u = { who: any, use: p.id, clicks: [] };
    if (p.has && f) for (const i of x('erIn')(W, g, p.id)) if (room()) A.push({ ...u, who: room(), clicks: [`take:${p.id}:${i}`] });
    if ((p.a === 'bell' ? g.f[p.grp] : f) || lk(g, p)) continue;
    if (p.a === 'box') { if (!p.key) A.push({ ...u, auto: 1 }); else if (at(p.key)) A.push({ ...u, who: at(p.key), auto: 1 }); }
    else if (p.a === 'code') A.push({ ...u, dial: p.code.map(v => (p.opt ? p.opt.indexOf(v) : v)), lo: p.lo || 0, n: p.opt ? p.opt.length : 10 - (p.lo || 0), clicks: ['try:' + p.id] });
    else if (p.a === 'slot') { const s = g.p[p.id] || Array(p.ns).fill(0), so = p.so ? p.so : p.sol3 ? p.sol3.map(i => p.acc[i]) : p.acc.slice(0, p.ns), i = s.findIndex((v, k) => !v && at(so[k])); if (i >= 0) A.push({ ...u, who: at(so[i]), clicks: ['slot:' + i, `put:${p.id}:${so[i]}`] }); }
    else if (p.a === 'sw') { const on = g.p[p.id] || 0, L = []; for (let i = 0; i < p.sw.m.length; i++) if (((on >> i) & 1) !== ((p.sw.s >> i) & 1)) L.push(`tog:${p.id}:${i}`); A.push({ ...u, clicks: L }); }
    else if (p.a === 'valve') { const s = g.p[p.id] || [0, 0, 0], L = []; for (let i = 0; i < 3; i++) for (let k = s[i]; k < p.val.x[i]; k++) L.push(`set:${p.id}:${i}:1`); A.push({ ...u, clicks: L }); }
    else if (p.a === 'tune') { const L = []; let v = g.p[p.id] || 0; while (v + 5 <= p.fq) { L.push(`tune:${p.id}:5`); v += 5; } while (v < p.fq) { L.push(`tune:${p.id}:1`); v++; } A.push({ ...u, clicks: L }); }
    else if (p.a === 'pick') A.push({ ...u, clicks: [`pick:${p.id}:${p.hit}`] }); else if (p.a === 'lev') A.push({ ...u, auto: 1 });
    else if (p.a === 'walk') A.push({ ...u, walk: p.mn ? p.mn.path.slice(1).map((c, i) => { const d = c - p.mn.path[i]; return `step:${p.id}:${d === 1 ? 'r' : d === -1 ? 'l' : d > 0 ? 'd' : 'u'}`; }) : p.gr.path.map(c => `stone:${p.id}:${c}`), gr: !!p.gr });
    else if (p.a === 'bell') { const q = W.grp[p.grp]; if (!lk(g, q) && q.sol[g.p[p.grp] || 0] === p.i) A.push({ ...u, auto: 1 }); }
    else if (p.a === 'dir') { const q = W.grp[p.grp]; if (!g.f[p.grp] && !lk(g, q) && (g.p[p.id] || 0) !== q.want[p.id]) A.push({ ...u, auto: 1, turn: p.pg || p.map ? `turn:${p.id}` : 0 }); } }
  for (const k in W.grp) { const h = W.grp[k]; if (h.a === 'hold' && !g.f[k] && !lk(g, h)) { const n = x('erNeedN')(g, h); A.push({ hold: h.ps.filter(i => can(W.P[i])).slice(0, n).map((id, i) => [E[i], id]), k }); } }
  return A.find(a => a.clicks && a.clicks[0] && a.clicks[0].startsWith('take')) || A[0] || null;
};
module.exports = { NEXT };
