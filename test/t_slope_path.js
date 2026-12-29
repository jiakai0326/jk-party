// 滚球冲冲冲：每条跑道都要有走得过去的路。纯 node，不开浏览器。
// node test/t_slope_path.js [几个种子=300] [几米=3000] [app.js 的路径]   （拿旧的 app.js 来跑，就看得到修之前有多少死路）
// 用真的 slRow / slStep 走：0.1 秒才换一次方向（手指按一下最短大约这样），把「到得了的位置」一步一步推下去，推到没有位置 = 死路。
const fs = require('fs'), path = require('path');
const N = +process.argv[2] || 300, M = +process.argv[3] || 3000, F = process.argv[4] || path.join(__dirname, '../src/app.js');
const src = fs.readFileSync(F, 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('找不到 ' + a); return src.slice(i, j); };
const code = cut('function rng32(', '\n') + '\n' + cut('const SL = {', 'let sl = null;') + '\nlet sl = { rows: new Map(), v2: ' + src.includes('function slRow2(') + ' };\n' + cut('const slR = ', 'function slFrame()');
const X = new Function(code + '; return { SL, slRow, slStep, slR, neu: typeof slBot === "function", slBot: typeof slBot === "function" ? slBot : null, clr: () => { sl.rows.clear(); } };')();
const { SL, slStep, slR } = X;
const H = 1 / 60, KEY = 0.1, SUB = Math.round(KEY / H);
// 从 (z, v) 出发、车头在 list 那几个位置，一直推到 end 米。回传死在哪里（null = 过得去）
function reach(seed, z, v, list, end) {
  let cur = new Map(list.map(x => [x, { x, vx: 0 }]));
  while (z < end) {
    const nx = new Map(); let z2 = z, v2 = v;
    for (const s of cur.values()) for (const st of [0, -1, 1]) {
      const b = { z, v, x: s.x, vx: s.vx }; let ok = true;
      for (let i = 0; i < SUB && ok; i++) if (slStep(seed, b, st, H)) ok = false;
      if (!ok) continue; z2 = b.z; v2 = b.v; const k = Math.round(b.x * 20) * 100 + Math.round(b.vx); if (!nx.has(k)) nx.set(k, { x: b.x, vx: b.vx });
    }
    if (!nx.size) return z; cur = nx; z = z2; v = v2;
  }
  return null;
}
// 像人的球：0.1 秒想一次，看前面 1.2 秒，走「活路最多」的那边；手有 slip 的机会慢 0.1 秒才换
function human(seed, end, slip) {
  let b = { z: 0, x: 0, vx: 0, v: SL.V0 }, last = 0, a = seed; const rnd = () => (a = (a * 16807 + 11) % 2147483647) / 2147483647;
  const run = (s, st) => { const p = { ...s }; for (let i = 0; i < SUB; i++) if (slStep(seed, p, st, H)) return null; return p; };
  while (b.z < end) {
    let pick = 0, best = -1;
    for (const f of [0, -1, 1]) { const p = run(b, f); let cur = p ? [p] : [], n = 0; for (let k = 0; k < 11 && cur.length; k++) { const m = new Map(); for (const s of cur) for (const st of [0, -1, 1]) { const q = run(s, st); if (q) { const key = Math.round(q.x * 6) * 10 + Math.round(q.vx / 9); if (!m.has(key)) m.set(key, q); } } cur = [...m.values()]; n = k + 1 + cur.length / 1000; } if (n > best + (f === last ? 0 : 0.002)) { best = n; pick = f; } }
    const st = rnd() < slip ? last : pick; last = pick; for (let i = 0; i < SUB; i++) if (slStep(seed, b, st, H)) return b.z;
  }
  return end;
}
const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
const dead = [], at = [];
for (let s = 0; s < N; s++) { const seed = (s * 7919 + 13) % 1e6; X.clr(); const d = reach(seed, 0, SL.V0, [0], M); if (d != null) { dead.push(seed); at.push(d); } }
const pct = m => at.filter(d => d < m).length;
console.log(`${path.basename(F)}：${N} 个种子滚到 ${M} m，死路 ${dead.length} 个（300 m 内 ${pct(300)}，600 m 内 ${pct(600)}，1000 m 内 ${pct(1000)}，2000 m 内 ${pct(2000)}）${at.length ? `　死路中位数 ${Math.round(med(at))} m，最早 ${Math.round(Math.min(...at))} m，种子 ${dead.slice(0, 5)}` : ''}`);
module.exports = { reach, human, X, med };
// 不在主路上也要有活路：站在任何一格、前面 0.45 秒没有东西挡，再往前 1.5 秒都要走得过去
let trap = 0, spots = 0;
if (X.neu) for (const Z of [60, 100, 300, 700, 1500, 2500]) for (let s = 0; s < 40; s++) {
  const seed = (s * 104729 + 7) % 1e6, z = Z + (s % 40), v = Math.min(SL.VMAX, Math.sqrt(SL.V0 ** 2 + 2 * SL.ACC * (z + (z * z) / 1800))); X.clr();
  for (let l = 0; l < SL.LANES; l++) { let ok = 1; for (let k = 0; k < v * 0.45; k++) { const q = slR(seed, z + k); if (!q.tiles[l] || q.blocks.includes(l)) ok = 0; } if (!ok) continue; spots++; if (reach(seed, z, v, [l - 2 + slR(seed, z).off], z + v * 1.5) != null) trap++; }
}
if (X.neu) console.log(`  旁边的格子：${spots} 个位置，没活路 ${trap} 个`);
// 像人的球：不失手一定要滚得完；会失手的看中位数（难度，只是看）
let hum = 0; const K = Math.min(N, 12); for (const slip of [0, 0.25]) { const h = []; for (let s = 0; s < K; s++) { X.clr(); h.push(human((s * 7919 + 13) % 1e6, 1200, slip)); } if (!slip) hum = h.filter(d => d < 1200).length; console.log(`  像人的球（失手 ${slip * 100}%）滚到 1200 m：中位数 ${Math.round(med(h))} m，最短 ${Math.round(Math.min(...h))} m`); }
if (process.argv[4]) process.exit(0);
const bad = dead.length + trap + hum; console.log(bad ? '✗ 有死路' : '✓ 全过'); process.exit(bad ? 1 : 0);
