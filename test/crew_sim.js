// 🍳 手忙脚乱：用真的规则（src/g_crew.js 上半段）算过关率。纯 node，不开浏览器。
// 人是假设的：喊 + 找到 + 动手要几秒、会不会听漏、会不会按错；同一时间太多人喊会互相盖过。要的是「每一关难多少、人多人少公不公平」，不是准到个位数。
// node test/crew_sim.js [几场] = 印表；t_crew_rule.js 拿 run() 去守住最重要的几条
const fs = require('fs'), path = require('path');
function load() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'g_crew.js'), 'utf8'), a = src.slice(0, src.indexOf('  // ── 联机：')); let T = 0;
  const f = new Function('clock', `const rNow = clock, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), isBot = id => /^bot/.test(id), coGone = (g, id) => !!(g.off && g.off[id]), shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };\n${a}\nreturn { cwSetup, cwOrder, cwHitG, cwMissG, cwBadG, cwEvNew, cwEvDone, cwAway, cwNeed, cwDur, cwPer, cwText, cwOff, cwOnce, CW_NAMES, CW_HARD, CW_TWIN, CW_SAY, CW_RID, CWE, CW_LIVES, CW_CAP, CW_KN, CW_MS };`);
  const M = f(() => T); M.set = t => (T = t); return M;
}
// h：看单、喊出来、别人听懂找到（秒）· miss：第一次没听到 · bad：每张单有人按错的机会 · ev：突发事件做到的机会
const HAND = { 慢手: { h: 5.6, miss: 0.22, bad: 0.028, ev: 0.55, act: 1.4 }, 普通: { h: 4.1, miss: 0.15, bad: 0.02, ev: 0.75, act: 1 }, 快手: { h: 2.9, miss: 0.09, bad: 0.013, ev: 0.9, act: 0.8 } };
const ACT = { btn: 0.4, sw: 0.4, dial: 0.5, dir: 0.6, color: 0.6, slide: 0.9, pull: 0.7, knob: 1.2, hold: 1.9, tap3: 0.9, stir: 2.8, pad: 2, duo: 2 };
function make(n, stage, mode = 'stage') { const ids = Array.from({ length: n }, (_, i) => 'p' + i); return { ids, humans: ids.slice(), ord: {}, lives: 5, score: 0, lvl: 0, seq: 0, ph: 'run', err: {}, okBy: {}, got: 0, mode, stage }; }
function play(M, n, stage, H) { // 一关。回传 { ok, t, got, lives }
  let t = 0; M.set(0); const g = make(n, stage); M.cwSetup(g); t = 1.5; const R = Math.random, busy = {}, job = {}; let voice = []; const cap = 1 + (n - 1) * 0.35;
  const nu = id => { const o = g.ord[id]; if (!o) { job[id] = null; return; } const c = g.ctl[o.cid], self = c.own === id, hard = c.name.length > 5 ? 0.6 : 0, plain = /调到|拉到|转到「[上下左右]|换成.色|打开|关掉|按|敲|拍/.test(o.tx) ? 0 : 0.5;
    voice = voice.filter(x => x > t); const crowd = Math.max(0, (voice.length + 1) / cap - 1); let h = (self ? 1.5 : H.h) * (0.65 + R() * 0.7) + hard + plain + (o.a ? 0.7 : 0) + crowd * 1.2; if (!self && R() < H.miss * (1 + crowd * 0.5)) h += 2.6; h = Math.min(h, Math.max(1, o.dur * 0.72 + 1 + R() * 1.6)); /* 快没时间会写在谁那边 */ voice.push(t + Math.min(h, 2.2));
    const own = c.type === 'duo' ? [c.own, g.ctl[c.p].own] : [c.own], st = Math.max(t + h, ...own.map(w => busy[w] || 0)), en = st + ACT[c.type] * H.act * (0.8 + R() * 0.5); job[id] = { n: o.n, en, own, dead: t + o.dur + 0.4 }; if (en < job[id].dead) own.forEach(w => (busy[w] = en)); };
  g.ids.forEach(nu); let pause = 0;
  while (g.lives > 0 && g.got < g.need) {
    const L = g.ids.filter(id => job[id]).map(id => [Math.min(job[id].en, job[id].dead), id]).sort((a, b) => a[0] - b[0])[0]; if (!L) return { ok: 0, stuck: 1 }; t = L[0]; if (t - pause > 61.5) return { ok: 0, why: 'time', got: g.got, need: g.need, lives: g.lives }; M.set(t * 1000); const id = L[1], j = job[id], o = g.ord[id]; if (!o || o.n !== j.n) { nu(id); continue; }
    if (j.en <= j.dead) { M.cwHitG(g, id, j.own[0], 0.5); const c = g.ctl[o.cid]; if (R() < H.bad * (c.name.length > 5 ? 1.8 : 1)) M.cwBadG(g, j.own[0], o.cid, 0); } else M.cwMissG(g, id);
    if (g.lives > 0) nu(id); if (g.lives > 0 && g.evAt.length && g.got >= g.evAt[0] && g.got < g.need) { g.evAt.shift(); M.cwEvNew(g); const k = g.ev.k, d = k === 'oil' ? 0 : 6 + R() * 14; t += d; pause += d; for (const w in busy) busy[w] += d; M.set(t * 1000); M.cwEvDone(g, R() < H.ev); if (g.lives > 0) g.ids.forEach(nu); }
  }
  return { ok: g.lives > 0 ? 1 : 0, why: 'life', t: t - pause, got: g.got, need: g.need, lives: g.lives };
}
function run(N = 400, ns = [2, 3, 4, 6, 8, 12], hands = Object.keys(HAND), S = 14) { // [手速][人数] = 每关过关率，和「一直玩下去平均到第几关」（每关可以再来 2 次）
  const M = load(), out = {}; for (const h of hands) { out[h] = {}; for (const n of ns) { const P = [], T = []; for (let s = 1; s <= S; s++) { let k = 0, tt = 0; for (let i = 0; i < N; i++) { const r = play(M, n, s, HAND[h]); if (r.stuck) throw new Error('卡住了'); if (r.ok) { k++; tt += r.t; } } P.push(k / N); T.push(k ? tt / k : 0); } let e = 0, a = 1; for (const p of P) { a *= 1 - Math.pow(1 - p, 3); e += a; } out[h][n] = { P, T, e }; } } return out;
}
module.exports = { load, make, play, run, HAND };
if (require.main === module) { const r = run(+process.argv[2] || 400); for (const h in r) { console.log(`── ${h} ── 每关过关率 %（下面一行：过关平均几秒）　最后：每关可以重来 2 次，平均到第几关`); for (const n in r[h]) { const x = r[h][n]; console.log(`${String(n).padStart(2)} 人 ` + x.P.map(p => String(Math.round(p * 100)).padStart(4)).join('') + `   → ${x.e.toFixed(1)} 关\n      ` + x.T.map(p => String(Math.round(p)).padStart(4)).join('')); } } }
