// 街头格斗：不开浏览器，电脑打电脑几百场（公不公平、一回合几秒）；两台手机网络慢时算出来一不一样
const fs = require('fs'), src = fs.readFileSync(__dirname + '/../src/g_street.js', 'utf8'), a = src.indexOf('/* SF-SIM 开始'), b = src.indexOf('/* SF-SIM 结束');
const M = new Function(src.slice(a, b) + '; return { SF, SF_CH, SF_MOD, SF_LV, sfNew, sfCopy, sfStep, sfBrain, sfNet, sfLink };')();
const rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n, x === '' ? '' : typeof x === 'string' ? x : JSON.stringify(x)); };
function fight(c0, c1, lv0, lv1, mod, seed, st) { const C = { ch: [c0, c1], mod, sd: seed }, s = M.sfNew(C), H = [], mem = [{}, {}], R = [rng(seed * 2 + 1), rng(seed * 2 + 2)], lv = [lv0, lv1]; const ev = (t, i, k) => { if (st) { const q = t === 'hit' ? 'hit:' + k : t; st[q] = (st[q] || 0) + 1; } };
  while (s.ov < 0 && s.k < 6000) { H.push([{ ...s.p[0] }, { ...s.p[1] }]); if (H.length > 40) H.shift(); const I = [0, 1].map(i => { const L = M.SF_LV[lv[i]], o = H[Math.max(0, H.length - 1 - L.rt)][1 - i], act = M.sfBrain(o, s.p[i], mem[i], { ...C, lv: lv[i] }, i, R[i], s); return act ? [act] : null; }); M.sfStep(s, I[0], I[1], C, ev); }
  return { w: s.ov, t: (s.ok - M.SF.INTRO) / 60, hp: s.p.map(p => p.hp) }; }
// 两台手机 + 一个旁边看的，中间的网络会慢、会抖、会掉包。every = 几毫秒送一包
function duel(o) {
  const C = { ch: [o.seed % 6, (o.seed * 5 + 1) % 6], mod: o.mod || 'none', sd: o.seed, lv: 1 }, R = rng(o.seed), A = [M.sfLink(C, [true, false]), M.sfLink(C, [false, true])], W = M.sfLink(C, [false, false]), Q = [], mem = [{}, {}], br = [rng(o.seed + 5), rng(o.seed + 6)], H = [[], []], sent = [0, 0], res = [null, null, null], st = { rb: 0, un: 0, hit: 0, df: 0, dn: 0, dm: 0, lag: 0, ph: [[], []] };
  let t = 0; const start = [0, o.late || 0], last = [0, 0], skew = [1000, 777000];
  const send = (from, to, m) => { if (R() < (o.loss || 0)) return; Q.push({ t: t + o.lat * (0.8 + R() * 0.4) + (R() < 0.05 ? o.lat : 0), from, to, m: JSON.parse(JSON.stringify(m)) }); };
  while (t < 90000 && res.some(r => !r)) {
    t += 4; for (let j = 0; j < Q.length; j++) if (Q[j].t <= t) { const q = Q.splice(j--, 1)[0]; if (q.to < 2 && t < start[q.to]) continue; const L = q.to < 2 ? A[q.to] : W, ok1 = L.got(q.from, q.m, t + (q.to < 2 ? skew[q.to] : 0)); if (!ok1) { const F = A[q.from].N; L.N.full([F.in[0].slice(), F.in[1].slice()], F.hz, q.to < 2 ? L.N.s.k : null); st.full = (st.full || 0) + 1; } }
    for (const i of [0, 1]) { if (t < start[i] || t - last[i] < 16) continue; if (o.stall && i === 1 && t > 9000 && t < 9000 + o.stall) continue; const L = A[i], dt = t - last[i]; last[i] = t; const n0 = L.N.rb; L.tick(t + skew[i], dt > 1000 ? 16 : dt); st.rb += L.N.rb - n0; const s = L.N.s; H[i][s.k] = { ...s.p[1 - i] };
      const act = s.k > M.SF.INTRO && M.sfBrain(H[i][s.k - M.SF_LV[1].rt] || s.p[1 - i], s.p[i], mem[i], C, i, br[i], s); if (act) L.press(i, act);
      for (const e of L.N.ev) if (e.t === 'hit' && e.k > s.k - 2) st.ph[i].push(e.k); if (s.k > 200 && L.off[1 - i] != null) { st.df += Math.abs(A[0].N.s.k - A[1].N.s.k); st.dn++; st.dm = Math.max(st.dm, Math.abs(A[0].N.s.k - A[1].N.s.k)); } st.lag = Math.max(st.lag, L.lag);
      if (t - sent[i] >= o.every) { sent[i] = t; const m = L.pack(i, t + skew[i]); send(i, 1 - i, m); send(i, 2, m); }
      if (!res[i] && s.ov >= 0 && s.ok <= L.N.conf()) res[i] = [s.ov, s.ok, s.p[0].hp, s.p[1].hp].join(); }
    W.tick(t, 4); if (!res[2] && W.N.s.ov >= 0) res[2] = [W.N.s.ov, W.N.s.ok, W.N.s.p[0].hp, W.N.s.p[1].hp].join();
  }
  for (const i of [0, 1]) { const real = new Set(A[i].N.ev.filter(e => e.t === 'hit').map(e => e.k)), all = new Set(st.ph[i]); st.hit += real.size; for (const k of all) if (![...real].some(r => Math.abs(r - k) < 4)) st.un++; }
  return { same: res[0] && res[0] === res[1] && res[1] === res[2], res, st, t, lag: st.lag, d: st.df / st.dn, dm: st.dm };
}
function net() { for (const [n, o] of [['直连 40ms', { lat: 40, every: 40 }], ['80ms', { lat: 80, every: 66 }], ['150ms、掉 5%', { lat: 150, every: 66, loss: 0.05 }], ['250ms、掉 10%', { lat: 250, every: 100, loss: 0.1 }], ['一边晚 2 秒才画好', { lat: 90, every: 66, late: 2000 }], ['一边停住 3 秒', { lat: 90, every: 66, stall: 3000 }]]) { const L = []; for (let k = 0; k < 40; k++) L.push(duel({ ...o, seed: k * 3 + 1 })); const S = f => L.reduce((a, b) => a + f(b), 0) / L.length; ok('网络 ' + n + '：两台 + 旁边看的，血和结果一样', L.every(x => x.same), { 差几格: +S(x => x.d).toFixed(2), 最多: Math.max(...L.map(x => x.dm)), 晚几格: S(x => x.lag), 倒带: +S(x => x.st.rb).toFixed(0), 画了又收回的打中: +(S(x => x.st.un) / S(x => x.st.hit) * 100).toFixed(1) + '%', bad: L.filter(x => !x.same).slice(0, 2).map(x => x.res) }); } }
if (process.argv[2] !== 'net') {
  const N = +process.env.N || 60, n = M.SF_CH.length, st = {}, T = []; const W = M.SF_CH.map(() => [0, 0]), tab = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i === j) continue; for (let k = 0; k < N; k++) { const r = fight(i, j, 1 + (k & 1), 1 + (k & 1), 'none', i * 7919 + j * 104729 + k * 13 + 5, st); T.push(r.t); W[i][1]++; W[j][1]++; W[r.w ? j : i][0]++; tab[i * n + j] = (tab[i * n + j] || 0) + (r.w ? 0 : 1); } }
  T.sort((x, y) => x - y); const q = p => T[Math.floor(T.length * p)].toFixed(1), G = T.length; console.log('fights', G, 'secs p10/50/90', q(0.1), q(0.5), q(0.9)); console.log('per fight', Object.fromEntries(Object.entries(st).map(([k, v]) => [k, +(v / G).toFixed(2)])));
  W.forEach((w, i) => console.log(' ', M.SF_CH[i].n, (w[0] / w[1] * 100).toFixed(1) + '%', M.SF_CH.map((_, j) => (i === j ? '--' : Math.round(((tab[i * n + j] + (N - tab[j * n + i])) / 2 / N) * 100))).join(' ')));
  ok('一回合 12–35 秒（中间 80%）', +q(0.1) >= 9 && +q(0.9) <= 40 && +q(0.5) >= 12 && +q(0.5) <= 35, [q(0.1), q(0.5), q(0.9)]);
  ok('六种打法胜率 40–60%', W.every(w => w[0] / w[1] > 0.4 && w[0] / w[1] < 0.6));
  let l = 0, m = 0; for (let k = 0; k < 300; k++) { if (fight(k % n, (k * 5 + 1) % n, 1, 0, 'none', k + 99).w === 0) l++; if (fight(k % n, (k * 5 + 1) % n, 2, 1, 'none', k + 999).w === 0) m++; } ok('厉害的电脑真的比较厉害', l > 185 && m > 185, [l, m]);
  let sd = 0; for (let k = 0; k < 400; k++) if (fight(2, 2, 1, 1, 'none', k + 5000).w === 0) sd++; ok('左边右边一样公平', sd > 160 && sd < 240, sd);
  for (const md of Object.keys(M.SF_MOD)) { const L = []; for (let k = 0; k < 60; k++) L.push(fight(k % n, (k * 5 + 2) % n, 1, 1, md, k + 40).t); L.sort((x, y) => x - y); console.log('  规则', M.SF_MOD[md][0], '一回合中间', L[30].toFixed(1), '秒'); ok('规则「' + M.SF_MOD[md][0] + '」打得完', L[59] <= 56); }
}
net();
console.log('BAD', bad); process.exit(bad ? 1 : 0);
