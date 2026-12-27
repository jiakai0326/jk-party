// 🪝 勾勾乐整条路用的：几部手机跑整份真的 app + 真的画格（纯 node，不开浏览器）。lib_room.js 假服务器 + lib_roomui.js 小画面，这里加「一格一格跑」和「会自己打的人」。
// 3D 和画图不跑（gouDraw 换成空的），其他全部是真的：按钮、存状态、位置、钩子、扣血、掉线、换房主、成绩。
const { world } = require('./lib_room'), { ui, hook, see, has, tap, hide } = require('./lib_roomui'); const NAME = ['阿一', '阿二', '阿三', '阿四', '阿五', '阿六', '阿七', '阿八', '阿九'], ID = i => 'p' + 'abcdefghi'[i];
const rng = s => { s = (s * 48271 + 11) % 2147483647 || 1; for (let i = 0; i < 5; i++) s = (s * 16807) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
async function phone(W, id, k = {}) {
  const F = k.f || 33, p = await W.phone(id, ui({ ...k, w(b, q) { b.requestAnimationFrame = f => b.setTimeout(() => (q.hid ? (q.raf = q.raf || []).push(f) : f(b.performance.now())), F); if (k.w) k.w(b, q); } })); hook(p);
  p.x('for (const k in gsn) if (typeof gsn[k] === "function") gsn[k] = () => 0; chxDraw = () => {}; hudEnd = () => {}; 0'); p.x('gouDraw = () => {}, 0'); p.x('gouKoDraw = () => {}, 0'); p.gou = () => p.x('gou'); p.el = () => p.x('gouEl')(p.st().g); p.see = () => see(p); p.F = F; return p;
}
const lock = (W, p, ms) => { hide(p, true); W.sleep(p.id, ms); W.wake = W.wake || []; const t = W.now + ms; W.wake.push([t, p]); }; // 锁屏：先讲一声「画面关了」，再整个停住
const wake = (W, all) => { for (const w of W.wake || []) if (W.now >= w[0] && !w[2]) { w[2] = 1; const p = W.ph[w[1].id]; if (p !== w[1]) continue; hide(p, false); const L = p.raf || []; p.raf = []; L.forEach(f => p.w.setTimeout(() => f(p.w.performance.now()), 5)); } };
async function room(n, o = {}) {
  const W = world({ peer: 1, prov: 0, ...o }), L = []; for (let i = 0; i < n; i++) L.push(await phone(W, ID(i), { name: NAME[i], skew: (o.skew || [])[i], f: o.f })); L[0].x('createRoom')(); await W.until(() => L[0].st()); await W.run(1500); W.code = L[0].x('code');
  for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await W.run(500); } await W.run(6000); if (L.some(p => !p.st() || p.st().players.length !== n)) throw new Error('人没有到齐'); return [W, ...L];
}
async function begin(W, L, opt = {}, ready = true) { // 选勾勾乐、按开始、大家按准备
  await L[0].save(st => { st.game = 'hook'; st.rdy = null; st.opts.hook = { mode: 'ffa', map: 'plaza', pure: true, fill: false, ...opt }; }); await W.run(500); L[0].lobby.start(); if (!(await W.until(() => L.every(p => p.st().phase === 'play' && p.gou()), 8000))) throw new Error('没有开始'); await W.run(1200);
  if (ready) { for (const p of L) if (has(p, '#gouGo')) tap(p, '#gouGo'); if (!(await W.until(() => W.db().g.ph === 'play', 9000))) throw new Error('准备好了没有开打'); }
}
const fight = (W, L) => W.until(() => L.every(p => p.dead || p.el() > 0.2), 12000);
// 自己会打的人：走向最近的敌人、对准就勾、近了就打
function brain(p, R) {
  const G = p.st() && p.st().phase === 'play' && p.st().game === 'hook' && p.st().g, g = p.gou(); if (!G || !g) return; if (G.ph === 'pick') { if (G.ids.includes(p.id) && has(p, '#gouGo') && !(G.picked || {})[p.id]) tap(p, '#gouGo'); return; }
  if (!p.x('gouLive')()) return; const m = g.me, now = p.w.performance.now(); if (now < (p.th || 0)) return; p.th = now + 120 + R() * 200; let best = null, bd = 1e9;
  for (const id of G.ids) { if (!p.x('gouFoe')(G, p.id, id) || !p.x('gouIn')(G, id)) continue; const q = p.x('gouOf')(id); if (!q || q.out) continue; const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < bd) { bd = d; best = q; } }
  if (!best) { g.joy = null; return; } const a = Math.atan2(best.y - m.y, best.x - m.x), s = a + (R() - 0.5) * 2.2 + (bd < 200 ? 2.2 : 0); g.joy = { x: Math.cos(s), y: Math.sin(s) }; if (bd < 90) g.hitQ = 1; if (m.clk && !(m.ccd > 0) && m.stun > 0.4 && R() < 0.5) p.x('gouCleanse')();
  if (!(m.hcd > 0) && !m.wind && bd < 520 && R() < 0.5) { p.x('gouAimStart')('test', null, 'h'); p.x('gouAimDrag')(a + (R() - 0.5) * 0.3); p.x('gouFire')(); } else if (!(m.fcd > 0) && R() < 0.03) g.flashQ = 1;
}
const card = p => { const t = see(p), i = t.indexOf('🪝', t.indexOf('🪝') + 1); return i < 0 ? '' : t.slice(i).replace(/再打一场|回大厅|等房主/g, '').replace(/\s+/g, ' ').trim(); };
module.exports = { room, phone, begin, fight, brain, lock, wake, card, rng, see, has, tap, hide, ID, NAME };
