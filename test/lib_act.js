// 🎮 动作类游戏共用：几部手机跑整份真的 app，真的按钮、真的画格（纯 node，不开浏览器）。只有画图和声音是空的。
// lib_room.js 假服务器 + lib_roomui.js 小画面。room(n, o) → [W, ...手机]；begin(W, L, 'brawl', 选项)；play(p) = 他一直乱按；idle(p) = 不按
const { world, any } = require('./lib_room'), { ui, hook, see, has, tap, hide } = require('./lib_roomui'), ID = i => 'p' + 'abcdefghijklmnop'[i], NAME = ['阿一', '阿二', '阿三', '阿四', '阿五', '阿六', '阿七', '阿八', '阿九', '阿十', '十一', '十二', '十三', '十四'];
let sd = 1; const R0 = Math.random, seed = n => { sd = n >>> 0 || 1; Math.random = () => { sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, own = (() => { let s = 77; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })(); // own：手按哪里用的，不动到游戏的随机
const canvas = () => { const h = {}, o = { clientWidth: 0, clientHeight: 0, width: 0, height: 0, offsetWidth: 360, offsetHeight: 560, __h: h, addEventListener: (n, f) => (h[n] = h[n] || []).push(f), removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 560, right: 360, bottom: 560 }), setPointerCapture() {}, releasePointerCapture() {}, outerHTML: '', nodeType: 1, isConnected: true, getContext: () => any }; return new Proxy(o, { get: (t, k) => (k in t ? t[k] : any), set: (t, k, v) => ((t[k] = v), true) }); };
async function phone(W, id, k = {}) {
  const F = k.f || 40, SS = (W.ss = W.ss || {}), ss = SS[id] || (SS[id] = new Map());
  const p = await W.phone(id, ui({ ...k, w(b, q) {
    q.keys = {}; q.cv = []; b.addEventListener = (n, f) => { if (/^key/.test(n)) (q.keys[n] = q.keys[n] || new Set()).add(f); }; b.removeEventListener = (n, f) => { if (q.keys[n]) q.keys[n].delete(f); };
    b.requestAnimationFrame = f => b.setTimeout(() => (q.hid ? (q.raf = q.raf || []).push(f) : f(b.performance.now())), F); b.cancelAnimationFrame = n => b.clearTimeout(n);
    b.sessionStorage = { getItem: x => (ss.has(x) ? ss.get(x) : null), setItem: (x, v) => ss.set(x, String(v)), removeItem: x => ss.delete(x) };
    const ce = b.document.createElement; b.document.createElement = t => { if (t !== 'canvas') return ce(t); const c = canvas(); q.cv.push(c); if (q.cv.length > 40) q.cv.shift(); return c; };
    const D = b.document, fix = e => { if (e && typeof e === 'object') for (const x of ['lastChild', 'parentElement', 'parentNode', 'lastElementChild', 'firstElementChild']) if (!e[x]) try { e[x] = any; } catch {} return e; }, qa = D.querySelectorAll, qs = D.querySelector, gi = D.getElementById; D.querySelectorAll = s => qa(s).map(fix); D.querySelector = s => fix(qs(s)); D.getElementById = i => fix(gi(i));
    if (k.w) k.w(b, q);
  } })); hook(p); p.x('for (const k in gsn) if (typeof gsn[k] === "function") gsn[k] = () => 0; chxDraw = () => ({ c: { width: 1, height: 1 }, x: 0, y: 0 }); chxImg = () => ""; chxImgSoon = () => {}; hudEnd = () => {}; 0'); p.see = () => see(p); if (k.play) play(W, p); return p;
}
const lock = (W, p, ms) => { hide(p, true); W.sleep(p.id, ms); (W.wake = W.wake || []).push([W.now + ms, p]); };
const wake = W => { for (const w of W.wake || []) if (W.now >= w[0] && !w[2]) { w[2] = 1; const p = W.ph[w[1].id]; if (p !== w[1]) continue; hide(p, false); const L = p.raf || []; p.raf = []; L.forEach(f => p.w.setTimeout(() => f(p.w.performance.now()), 5)); } };
const run = async (W, ms) => { const e = W.now + ms; while (W.now < e) { await W.run(Math.min(100, e - W.now)); wake(W); } };
const until = async (W, f, ms = 60000) => { const e = W.now + ms; while (W.now < e) { if (f()) return true; await run(W, 200); } return !!f(); };
async function room(n, o = {}) {
  seed(o.seed || 1); const W = world({ prov: 0, ...o }), L = []; for (let i = 0; i < n; i++) L.push(await phone(W, ID(i), { name: NAME[i], skew: (o.skew || [])[i], src: Array.isArray(o.src) ? o.src[i] : o.src }));
  L[0].x('createRoom')(); if (!(await W.until(() => L[0].st()))) throw new Error('开不到房'); await W.run(1000); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await W.run(300); }
  if (!(await W.until(() => L.every(p => p.st() && p.st().players.length === n), 15000))) throw new Error('人没有到齐'); await W.run(800); return [W, ...L];
}
const host = L => L.find(p => !p.dead && !p.gone && p.x('role') === 'host');
async function begin(W, L, g, opts) { const h = host(L); await h.save(st => { st.game = g; st.phase = 'lobby'; st.g = {}; st.rdy = null; if (opts) st.opts[g] = { ...(st.opts[g] || {}), ...opts }; }); await run(W, 300); const id0 = W.db().gid; h.lobby.start(); return until(W, () => W.db().phase === 'play' && W.db().gid > id0 && L.every(p => p.dead || (p.st() && p.st().gid === W.db().gid)), 6000); }
// 乱按：画面上游戏自己的按钮（不按菜单、麦、结束、再来一局）、键盘、画布
const NO = /^(menuBtn2?|emoBtn|fbBtn|micBtn|micChip|rotBtn|menuBg|menuX|wEnd|wTake|hrYes|hrNo|takeover|mLobby)$|(Again|Lobby|sfNext|Exit|Quit|Rot|Help|Skip)$/i, KEY = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'j', 'f', 'a', 'd'], ev = (x = 180, y = 300, k = {}) => ({ clientX: x, clientY: y, pageX: x, pageY: y, offsetX: x, offsetY: y, pointerId: 1, pointerType: 'touch', isPrimary: true, buttons: 1, button: 0, cancelable: true, target: any, currentTarget: any, preventDefault() {}, stopPropagation() {}, touches: [], changedTouches: [], ...k });
const fire = (o, n, e) => { if (o.gone) return; /* 画布已经拿掉：真的手机不会再收到「放开」 */ if (typeof o['on' + n] === 'function' && o['on' + n] !== any) o['on' + n](e); ((o.__h || {})[n] || []).slice().forEach(f => f(e)); };
const key = (p, k, up) => { for (const f of p.keys[up ? 'keyup' : 'keydown'] || []) f({ key: k, code: k === ' ' ? 'Space' : k, repeat: false, preventDefault() {}, stopPropagation() {}, target: any }); };
function poke(W, p) {
  const r = own(), n = own(); if (r < 0.4) { const k = KEY[Math.floor(n * KEY.length)]; key(p, k); p.w.setTimeout(() => key(p, k, 1), 60 + own() * 400); return; }
  if (r < 0.7) { const bs = p.root.querySelectorAll('button').filter(b => !NO.test(b.id || '') && !b.disabled && (b.onpointerdown || b.onclick)); const b = bs[Math.floor(n * bs.length)]; if (b) { const e = ev(60, 60, { target: b, currentTarget: b }); if (b.onpointerdown) { b.onpointerdown(e); p.w.setTimeout(() => { if (b.onpointerup) b.onpointerup(e); else if (b.onpointercancel) b.onpointercancel(e); }, 80 + own() * 300); } else if (b.onclick) b.onclick(e); } return; }
  const c = p.cv.filter(c => typeof c.onpointerdown === 'function' && c.onpointerdown !== any || (c.__h.pointerdown || []).length).pop(); if (!c) return; const e = ev(20 + own() * 320, 40 + own() * 480); fire(c, 'pointerdown', e); const m = ev(20 + own() * 320, 40 + own() * 480); p.w.setTimeout(() => { fire(c, 'pointermove', m); fire(c, 'pointerup', { ...m, buttons: 0 }); }, 60 + own() * 300);
}
const play = (W, p, gap = 180) => { p.auto = gap; const go = () => { if (!p.auto) return; try { const s = p.st(); if (s && s.phase === 'play' && !p.hid) poke(W, p); } catch (x) { W.err.push(p.id + ' 乱按: ' + x.stack.split('\n').slice(0, 3).join(' | ')); } p.w.setTimeout(go, p.auto * (0.6 + own() * 0.8)); }; p.w.setTimeout(go, 50); };
const idle = p => { p.auto = 0; };
const over = st => st.phase !== 'play' || /^(over|done|end|win|lose|fail|final|res)$/.test(String(st.g.ph)) || !!(st.res && st.res.gid === st.gid);
const card = p => p.root.querySelectorAll('.endcard .erow, .klist .erow').map(e => e.textContent).join(' ') || (p.root.querySelector('.endcard') || { textContent: '' }).textContent.replace(/再来.*$|再.{0,4}次.*$|等房主.*$|下一场.*$|回大厅.*$/s, '');
const back = async (W, id, k = {}) => { const old = W.ph[id], q = await phone(W, id, { name: NAME[ID2(id)], skew: old && old.skew, ...k }); q.x('joinRoom')(W.code); await until(W, () => q.st(), 8000); return q; }, ID2 = id => 'abcdefghijklmnop'.indexOf(id[1]);
module.exports = { room, phone, begin, lock, run, until, play, idle, over, card, back, host, poke, key, see, has, tap, hide, seed, ID, NAME, ev, fire, any };
