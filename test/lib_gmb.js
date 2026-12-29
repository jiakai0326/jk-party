// 🎲 回合制、猜词、小合作游戏的通用检查用的（纯 node，不开浏览器）：lib_room.js 假服务器 + lib_roomui.js 小画面，几部手机真的按画面上看得到的按钮。
// 只有画图和声音是空的。keys(p) = 这部手机现在按得到的东西；mash(p) = 乱按一个；over(g) = 打完没有；play(W, L, …) = 一直按到打完
const { world } = require('./lib_room'), { ui, hook, see, has, tap, hide } = require('./lib_roomui'); const NAME = ['阿一', '阿二', '阿三', '阿四', '阿五', '阿六', '阿七', '阿八', '阿九', '阿十', '十一', '十二'], ID = i => 'p' + 'abcdefghijkl'[i];
let SEED = 1; const rnd = () => { SEED = (SEED * 1103515245 + 12345) & 0x7fffffff; return SEED / 0x7fffffff; }, seed = n => { SEED = n * 7919 + 13; }, pick = a => a[Math.floor(rnd() * a.length)];
async function phone(W, id, k = {}) {
  const p = await W.phone(id, ui({ ...k, w(b, q) { b.requestAnimationFrame = f => b.setTimeout(() => (q.hid ? (q.raf = q.raf || []).push(f) : f(b.performance.now())), k.f || 200); b.cancelAnimationFrame = n => b.clearTimeout(n); if (k.w) k.w(b, q); } })); hook(p); p.x('chxDraw = () => ({ c: document.createElement("canvas") }), 0'); p.x('hudEnd = () => {}, 0'); /* 小人的图：占九成时间，这里看不到 */ return p;
}
async function room(n, o = {}) {
  const W = world(o), L = []; for (let i = 0; i < n; i++) L.push(await phone(W, ID(i), { name: NAME[i], skew: (o.skew || [])[i], f: o.f })); L[0].x('createRoom')(); await W.until(() => L[0].st()); await W.run(1200); W.code = L[0].x('code');
  for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await W.run(300); } await W.run(4000); if (L.some(p => !p.st() || p.st().players.length !== n)) throw new Error('人没有到齐'); return [W, ...L];
}
const back = async (W, id) => { const o = W.ph[id], p = await phone(W, id, { skew: o.skew }); p.x('joinRoom')(W.code); await W.run(2500); return p; }; // 重开网页
const lock = (W, p, ms) => { hide(p, true); W.sleep(p.id, ms); return () => { if (W.ph[p.id] !== p) return; hide(p, false); const L = p.raf || []; p.raf = []; L.forEach(f => p.w.setTimeout(() => f(p.w.performance.now()), 5)); }; };
const host = L => L.find(p => !p.dead && p.x('role') === 'host') || L[0];
async function begin(W, L, key, opt) { // 选游戏、按开始（不等大家按准备好）
  const h = host(L); await h.save(st => { st.game = key; st.phase = 'lobby'; st.rdy = null; st.g = {}; if (opt) st.opts[key] = { ...(st.opts[key] || {}), ...opt }; }); await W.run(500); h.lobby.start(); await W.until(() => W.db().phase === 'play' && W.db().game === key, 4000); return W.until(() => L.every(p => p.dead || p.cut || (p.st() && p.st().phase === 'play' && p.st().game === key)), 8000);
}
const OUT = /^(menuBtn|mic\w*|emoBtn|fbBtn|em|pgX|snd\w*|.*Lobby|.*Again|again|toLobby|lobbyBtn|exit|leave|back|bk|snd|help|how|full|rot|hrYes|hrNo)$|^menu/; // 不按：回大厅、再来一局、菜单
const live = p => [...p.app.memo.values(), ...p.root.kids.filter(k => k !== p.app && !k.hidden).flatMap(k => [...k.memo.values()])].filter(e => e.isConnected && !e.disabled);
const keys = (p, no) => live(p).filter(e => (e.onclick || e.onpointerdown) && !OUT.test(e.id || '') && !(e.dataset && e.dataset.emo) && !(no && no.test(e.id || '')));
const ev = (e, x = {}) => ({ target: e, currentTarget: e, pointerId: 1, button: 0, clientX: 50 + rnd() * 20, clientY: 20, preventDefault() {}, stopPropagation() {}, ...x });
const name = e => (e.id ? '#' + e.id : '.' + e.className.split(' ')[0]) + (e.dataset && Object.keys(e.dataset).length ? JSON.stringify(e.dataset) : '');
const WORDS = ['苹果', '海边', '老虎', '飞机', '咖啡', '山', '红色', '医生', '椅子', '雨伞', '学校', '月亮'];
function press(p, e) { if (e.onpointerdown) { e.onpointerdown(ev(e)); if (e.onpointerup) p.w.setTimeout(() => e.isConnected && e.onpointerup && e.onpointerup(ev(e)), 60); if (e.onclick) e.onclick(ev(e)); } else e.onclick(ev(e)); return name(e); }
function mash(p, no) { // 有得打字就打字，不然随便按一个（只按游戏里的：有的游戏按「结束」就回大厅，大厅的「请出去」「离开」不是这里要查的）
  if (!p.st() || p.st().phase !== 'play') return '';
  for (const e of live(p)) if ((e.tag === 'input' || e.tag === 'textarea') && !e.value) { e.value = e.type === 'number' || /num|gnIn/i.test(e.id) ? String(1 + Math.floor(rnd() * 99)) : pick(WORDS) + Math.floor(rnd() * 90); if (e.oninput) e.oninput(ev(e)); }
  const k = keys(p, no); return k.length ? press(p, pick(k)) : '';
}
const over = p => { const s = p.st(); return !s || s.phase !== 'play' || ['over', 'end', 'done', 'fin', 'win', 'lose'].includes(s.g.ph || s.g.phase) || (s.g.ph === 'boom' && s.game !== 'bomb'); };
const same = (W, L) => { const a = JSON.stringify(W.db()); return L.filter(p => !p.dead && !p.cut).every(p => JSON.stringify(p.st()) === a); };
module.exports = { room, phone, back, lock, host, begin, keys, live, press, mash, over, same, seed, rnd, pick, name, see, has, tap, hide, NAME, ID };
