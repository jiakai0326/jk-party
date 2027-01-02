// 📣 勾勾乐「支持谁」的规则模拟（纯 node，不开浏览器）：3–8 人、随机谁在线 / 谁锁屏 / 谁是房主 / 谁选谁没选，跑很多次
// 证明：有真人可以选才开卡；全部在线的人选了就马上开；没选满 12 秒也一定开（房主锁屏 / 掉线都一样，只要有一支手机醒着）；不会提早开；旧局没有 g.sup 每个函数都安静
// node test/hook_sup_sim.js [次数]
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '..', 'src', 'g_hook_sup.js'), 'utf8');
const N = +process.argv[2] || 1500; let seedR = 12345; const rnd = () => ((seedR = (seedR * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const mk = new Function('env', `with (env) { ${src}\n return { gouSupOpen, gouSupOn, gouSupTick, gouSupPick, gouSupMsg, gouSupCheer, gouSupCard, gouSupHud, gouSupEnd, gouSupBind, GSUP, u: () => gsu }; }`);
const el0 = () => ({ style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {} }, appendChild() {}, remove() {}, dataset: {}, querySelectorAll: () => [], querySelector: () => null });
function client(W, id) { // 一支手机
  const tk = {}, once = new Set(), c = { id, awake: 1, on: 1, skew: 0 };
  const env = { S: W.st, me: { id }, get role() { return W.st.hostId === id ? 'host' : 'guest'; }, get online() { return new Set(W.cs.filter(x => x.on && x.id !== id).map(x => x.id)); }, isBot: x => String(x).startsWith('bot'), isOn: x => x === id || String(x).startsWith('bot') || W.cs.some(q => q.id === x && q.on),
    rNow: () => W.t * 1000 + 1e12 + c.skew, fx: { tk: k => { if (tk[k] == null) tk[k] = W.t; return (W.t - tk[k]) * 1000; }, once: k => (once.has(k) ? false : (once.add(k), true)), confetti() {}, toast() {} }, performance: { now: () => W.t * 1000 }, Date: { now: () => W.t * 1000 + 5e11 + c.skew },
    save: f => { if (!c.on) return Promise.resolve(false); const r = f(W.st); if (r !== false) W.saves++; return Promise.resolve(r !== false); }, gouG: () => W.st.g, gou: null, gouEl: () => 1, GOU: { R_TIME: 60 }, bcast: m => W.msgs.push(m), gsn: { play() {} }, sfx: { tap() {} }, gouBuzz() {}, pname: x => x, gouCut: s => s, esc: s => String(s), avatar: () => '<i></i>', pcolor: () => '#fff', chxImgSoon() {},
    document: { createElement: el0, head: { appendChild() {} }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], hidden: false }, setTimeout: () => 0 };
  c.f = mk(env); return c;
}
let bad = 0; const fail = (t, x) => { bad++; if (bad < 12) console.log('FAIL', t, JSON.stringify(x)); }, stat = { opened: 0, skipped: 0, early: 0, late: 0, maxWait: 0, saves: 0, hostAsleep: 0 };
for (let run = 0; run < N; run++) {
  const nh = 1 + Math.floor(rnd() * 6), n = Math.max(3, nh + Math.floor(rnd() * 3)), nb = Math.max(0, Math.min(8, n) - nh), hum = Array.from({ length: nh }, (_, i) => 'p' + i), bots = Array.from({ length: nb }, (_, i) => 'bot' + i), ids = [...hum, ...bots].sort(() => rnd() - 0.5), spec = rnd() < 0.3 ? ['w0'] : [];
  const ab = ids.slice().sort(() => rnd() - 0.5).slice(0, 2), W = { t: 0, saves: 0, msgs: [], cs: [], st: { game: 'hook', hostId: hum[Math.floor(rnd() * nh)], players: [...ids, ...spec].map(id => ({ id, name: id, bot: id.startsWith('bot') })), g: { ids, seed: run + 1, ph: 'play', duel: 1, fin: 1, pairs: [ab], round: 3, wins: {} } } };
  W.cs = [...hum, ...spec].map(id => client(W, id)); W.cs.forEach(c => { c.on = rnd() < 0.85 ? 1 : 0; c.skew = rnd() < 0.2 ? (rnd() - 0.5) * 80000 : 0; }); const host = W.cs.find(c => c.id === W.st.hostId); host.skew = 0; if (rnd() < 0.5) host.on = 1;
  const opener = W.cs.find(c => c.on) || W.cs[0]; opener.on = 1; const voters = W.cs.filter(c => !ab.includes(c.id)), canPick = voters.filter(c => c.on), ok = opener.f.gouSupOpen(W.st), g = W.st.g;
  if (ok !== canPick.length > 0) fail('open', { ok, n: canPick.length }); if (!ok) { stat.skipped++; if (g.sup || W.cs.some(c => c.f.gouSupOn(g) || c.f.gouSupCard({ you: c.id }, g) || c.f.gouSupHud({ you: c.id }, g) || c.f.gouSupEnd({ you: c.id }, g))) fail('not quiet without g.sup', g.sup); W.cs.forEach(c => { c.f.gouSupTick(g, 0); c.f.gouSupMsg({ t: 'gsc', id: c.id, to: ab[0], s: g.seed }); c.f.gouSupBind({ querySelectorAll: () => [], querySelector: () => null }); }); continue; }
  stat.opened++; if (bots.filter(b => !ab.includes(b)).some(b => !ab.includes(g.sup.pick[b])) || Object.keys(g.sup.pick).some(k => ab.includes(k) || !k.startsWith('bot'))) fail('bot picks', g.sup);
  // 谁几时选、谁几时锁屏
  const T = opener.f.GSUP.T, plan = {}; canPick.forEach(c => { plan[c.id] = rnd() < 0.7 ? rnd() * 14 : 99; }); const sleepy = {}; W.cs.forEach(c => { sleepy[c.id] = rnd() < 0.3 ? [rnd() * 6, rnd() < 0.5 ? 99 : 4 + rnd() * 20] : null; }); if (rnd() < 0.25) { sleepy[host.id] = [0, 99]; stat.hostAsleep++; }
  const awakeAll = W.cs.filter(c => c.on && !sleepy[c.id]); if (!awakeAll.length) { const c = W.cs.find(c => c.on); sleepy[c.id] = null; awakeAll.push(c); } // 至少一支手机一直醒着
  let goAt = null, allAt = null; const offMid = rnd() < 0.15 ? voters.find(c => c.on && c !== awakeAll[0]) : null;
  for (W.t = 0; W.t < 40 && goAt == null; W.t += 0.05) {
    if (offMid && W.t > 3) offMid.on = 0;
    for (const c of W.cs) { const z = sleepy[c.id]; c.awake = c.on && !(z && W.t >= z[0] && W.t < z[1]); if (!c.awake) continue; if (plan[c.id] != null && W.t >= plan[c.id] && !g.sup.pick[c.id] && !g.sup.go) c.f.gouSupPick(ab[rnd() < 0.5 ? 0 : 1]); c.f.gouSupTick(g, W.t * 1000); }
    const need = voters.filter(c => c.on); if (allAt == null && need.every(c => g.sup.pick[c.id])) allAt = W.t; if (allAt != null && !need.every(c => g.sup.pick[c.id])) allAt = null;
    if (g.sup.go) goAt = W.t;
  }
  if (goAt == null) { fail('never started', { run, host: host.id, sleepy, on: W.cs.map(c => c.on) }); continue; }
  const skewed = W.cs.some(c => c.skew); if (goAt < T - 0.3 && (allAt == null || goAt < allAt + 0.5)) { fail('started early', { goAt, allAt, skewed }); stat.early++; }
  const lim = T + 2 + 0.7 * W.cs.length + 1.6; if (goAt > lim) { fail('started late', { goAt, lim }); stat.late++; } stat.maxWait = Math.max(stat.maxWait, goAt); stat.saves += W.saves;
  if (Object.entries(g.sup.pick).some(([k, v]) => !ab.includes(v) || ab.includes(k))) fail('bad pick', g.sup.pick);
  // 开打之后：卡没有了、上面一条有、成绩卡一行
  const anyC = W.cs.find(c => c.on); if (anyC.f.gouSupCard({ you: anyC.id }, g) !== '' || !/gsu-hud/.test(anyC.f.gouSupHud({ you: anyC.id }, g))) fail('after go html', 0);
  const fan = W.cs.find(c => g.sup.pick[c.id]), nof = W.cs.find(c => !g.sup.pick[c.id]); if (fan && !/gsuCheer/.test(fan.f.gouSupHud({ you: fan.id }, g))) fail('fan has no button', fan.id); if (nof && /gsuCheer/.test(nof.f.gouSupHud({ you: nof.id }, g))) fail('non-fan has button', nof.id);
  if (fan) { W.t = 50; let sent = 0; for (let k = 0; k < 100; k++) { W.t += 0.05; if (fan.f.gouSupCheer()) sent++; } if (sent < 7 || sent > 9) fail('cheer rate (5 s → about 8)', sent); const rc = W.cs.find(c => c !== fan) || fan, m = { t: 'gsc', id: fan.id, to: g.sup.pick[fan.id], s: g.seed }; for (let k = 0; k < 50; k++) rc.f.gouSupMsg(m, rc === fan ? 1 : 0); if (rc !== fan && (rc.f.u().n[m.to] || 0) > 1) fail('flood counted', rc.f.u().n); }
  g.ph = 'over'; g.win = ab[0]; const e = anyC.f.gouSupEnd({ you: anyC.id }, g), right = Object.keys(g.sup.pick).filter(k => g.sup.pick[k] === ab[0]); if (right.length ? !/支持对了/.test(e) : !/没有人支持对/.test(e)) fail('end line', e);
}
// 旧局：没有 g.sup
{ const W = { t: 0, saves: 0, msgs: [], cs: [], st: { game: 'hook', hostId: 'p0', players: [{ id: 'p0' }, { id: 'p1' }], g: { ids: ['p0', 'p1'], seed: 9, ph: 'play', duel: 1, fin: 1, pairs: [['p0', 'p1']] } } }; const c = client(W, 'p0'); W.cs = [c]; const g = W.st.g, V = { you: 'p0' }; c.f.gouSupTick(g, 0); c.f.gouSupTick(null, 0); c.f.gouSupMsg({ t: 'gsc', id: 'p1', to: 'p0', s: 9 }); c.f.gouSupPick('p0');
  if (c.f.gouSupOn(g) || c.f.gouSupCard(V, g) || c.f.gouSupHud(V, g) || c.f.gouSupEnd(V, g) || c.f.gouSupCheer() || W.saves || c.f.gouSupOpen(W.st) !== false || g.sup) fail('old game not quiet', g); }
console.log(`runs ${N} | card opened ${stat.opened} | no human to pick → straight to the fight ${stat.skipped} | host asleep the whole time ${stat.hostAsleep} | longest wait ${stat.maxWait.toFixed(1)} s | room writes per final ${(stat.saves / Math.max(1, stat.opened)).toFixed(1)} | started early ${stat.early}`);
console.log(bad ? 'BAD ' + bad : 'ALL OK');
process.exit(bad ? 1 : 0);
