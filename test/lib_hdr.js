// 🪑 躲猫猫整条路用的：几部手机跑整份真的 app + 真的画格（纯 node，不开浏览器）。lib_room.js 假服务器 + lib_roomui.js 小画面。
// 只有画图和声音换成空的，其他全部是真的：按钮、存状态、位置、变东西、戳、出声、分身、掉线、换房主、成绩。h.auto = 真人也用电脑的脑袋玩
const { world } = require('./lib_room'), { ui, hook, see, has, tap, hide } = require('./lib_roomui'); const NAME = ['阿一', '阿二', '阿三', '阿四', '阿五', '阿六', '阿七', '阿八', '阿九', '阿十', '十一', '十二'], ID = i => 'p' + 'abcdefghijkl'[i];
async function phone(W, id, k = {}) {
  const F = k.f || 50, SS = (W.ss = W.ss || {}), ss = SS[id] || (SS[id] = new Map());
  const p = await W.phone(id, ui({ ...k, w(b, q) { b.requestAnimationFrame = f => b.setTimeout(() => (q.hid ? (q.raf = q.raf || []).push(f) : f(b.performance.now())), F); b.sessionStorage = { getItem: x => (ss.has(x) ? ss.get(x) : null), setItem: (x, v) => ss.set(x, String(v)), removeItem: x => ss.delete(x) }; b.__hidNo3d = 1; if (k.snd) b.AudioContext = k.snd(W, id); if (k.w) k.w(b, q); } })); hook(p);
  p.x('for (const k in gsn) if (typeof gsn[k] === "function") gsn[k] = () => 0; chxDraw = () => {}; hudEnd = () => {}; 0'); p.x('hidDraw = () => {}, 0'); if (!k.snd) p.x('hidSnd = () => {}, 0'); p.h = () => p.x('hid'); p.G = () => p.x('hidG')(); p.see = () => see(p); return p;
}
const lock = (W, p, ms) => { hide(p, true); W.sleep(p.id, ms); (W.wake = W.wake || []).push([W.now + ms, p]); }; // 锁屏：先讲一声「画面关了」，再整个停住
const wake = W => { for (const w of W.wake || []) if (W.now >= w[0] && !w[2]) { w[2] = 1; const p = W.ph[w[1].id]; if (p !== w[1]) continue; hide(p, false); const L = p.raf || []; p.raf = []; L.forEach(f => p.w.setTimeout(() => f(p.w.performance.now()), 5)); } };
const run = async (W, ms) => { const e = W.now + ms; while (W.now < e) { await W.run(Math.min(100, e - W.now)); wake(W); } };
async function room(n, o = {}) {
  const W = world({ peer: 1, prov: 0, ...o }), L = []; for (let i = 0; i < n; i++) L.push(await phone(W, ID(i), { name: NAME[i], skew: (o.skew || [])[i], f: o.f, snd: o.snd })); L[0].x('createRoom')(); await W.until(() => L[0].st()); await W.run(1500); W.code = L[0].x('code');
  for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await W.run(400); } await W.run(5000); if (L.some(p => !p.st() || p.st().players.length !== n)) throw new Error('人没有到齐'); return [W, ...L];
}
async function begin(W, L, opt = {}, sk) { // 选躲猫猫、按开始。sk = [[第一局谁抓], …]
  const h = L.find(p => p.x('role') === 'host'); await h.save(st => { st.game = 'hide'; st.phase = 'lobby'; st.rdy = null; st.opts.hide = { map: 'house', n: 2, T: 90, fill: 1, diff: 1, ...opt }; }); await W.run(400);
  if (sk) h.x('window').__sk = sk, h.x('hidRoles = ((f) => (ids, n) => window.__sk || f(ids, n))(hidRoles), 0'); h.lobby.start(); if (!(await W.until(() => L.every(p => p.dead || (p.st().phase === 'play' && p.h() && p.h().M && p.h().pk === '0hide')), 9000))) throw new Error('没有开始'); await W.run(300);
}
const calm = (L, on = 1) => L.forEach(p => { const h = p.h(); if (h) { h.botsOff = on; h.noForce = on; } }), auto = (L, on = 1) => L.forEach(p => { if (p.h()) p.h().auto = on; });
const skip = async (W, p, ph, ms = 60000) => { const t0 = p.h(); const ok = await W.until(() => { const h = p.h(); if (h && !h.pk.endsWith(ph)) h.fast = 12; return h && h.pk.endsWith(ph); }, ms); if (p.h()) p.h().fast = 1; return ok; };
const press = (p, s) => { const e = p.root.querySelector(s); if (!e || !e.onpointerdown) throw new Error(p.id + ' 没有按钮 ' + s); e.onpointerdown({ preventDefault() {}, pointerId: 1 }); };
const at = (p, id, x, z, prop) => { const b = p.h().b[id]; Object.assign(b, { x, z, y: 0, vx: 0, vz: 0, vy: 0, g: 1, rest: 0, sk: '', stun: 0 }); if (prop !== undefined) b.p = prop; return b; };
const prop = (p, k) => p.h().M.props.find(q => q.k === k).i;
const pokeAt = (p, id) => { const h = p.h(), o = h.b[id], q = p.x('hidPropOf')(o); Object.assign(h.me, { pcd: 0, stun: 0, fing: 3 }); return p.x('hidPoke')(p.G(), h.me, { id, c: q ? p.x('hidPropCol')(q.k, o.x, o.y, o.z, o.a) : p.x('hidCol')(o.x, o.z, 0.6, 0.6, 0, o.y, o.y + 1.6) }); };
const card = p => { const e = p.root.querySelector('.hid-end'); return e ? e.textContent : ''; };
module.exports = { room, phone, begin, lock, wake, run, calm, auto, skip, press, at, prop, pokeAt, card, see, has, tap, hide, ID, NAME };
