// 🌙 一整晚用的（纯 node，不开浏览器）：几部手机、一间房，连着玩很多个不同的游戏，中间有人迟到、走掉、锁屏、重开、换房间、换房主。真的按画面上的按钮。
// 每一局完了看：每台的房间资料、画面、名次、今晚的分一样，没有出错，还开着的 setInterval 没有越来越多。
const A = require('./lib_act'), B = require('./lib_gmb'), { world } = require('./lib_room'); const { run, until, lock, play, over, card, has, tap, see, ID, NAME } = A;
const SKIP = /children is not iterable|reading 'classList'|reading 'querySelector'|is not a function or its return value is not iterable/; // 小画面自己没有的东西，不是游戏的错
const errs = W => [...new Set(W.err)].filter(x => !SKIP.test(x));
let sd = 1; const rnd = () => { sd = (Math.imul(sd, 1103515245) + 12345) & 0x7fffffff; return sd / 0x7fffffff; }, pick = a => a[Math.floor(rnd() * a.length)], shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
async function phone(W, id, k = {}) { // 多记一样：还开着的 setInterval 是谁开的
  const p = await A.phone(W, id, { name: NAME['abcdefghijklmnop'.indexOf(id[1])], ...k, w(b, q) { const si = b.setInterval, ci = b.clearInterval; q.iv = new Map(); b.setInterval = (f, ms) => { const n = si(f, ms); q.iv.set(n, (new Error().stack.split('\n')[2] || '').replace(/.*<anonymous>:(\d+).*/, '$1') + ' ' + String(f).replace(/\s+/g, ' ').slice(0, 70)); return n; }; b.clearInterval = n => { q.iv.delete(n); ci(n); }; b.confirm = () => true; if (k.w) k.w(b, q); } });
  p.x('fx.confetti = () => {}, 0'); /* 彩带：小画面没有「动画放完」，会越积越多、越跑越慢（真的手机会自己拿掉） */ return p;
}
async function room(n, o = {}) {
  sd = (o.seed || 1) * 7919 + 13; A.seed(o.seed || 1); B.seed(o.seed || 1); const W = world({ prov: 0, ...o }), L = []; W.nights = [];
  const last = {}; W.onSave = x => { const s = x.state, was = last[s.code]; if (was) { const d = {}; for (const id of new Set([...Object.keys(was.night || {}), ...Object.keys(s.night || {})])) { const v = ((s.night || {})[id] || 0) - ((was.night || {})[id] || 0); if (v) d[id] = v; } if (Object.keys(d).length) W.nights.push({ code: s.code, gid: s.gid, game: s.game, d, res: s.res && s.res.gid === s.gid ? s.res.rank : null }); } last[s.code] = s; };
  for (let i = 0; i < n; i++) L.push(await phone(W, ID(i), { name: (o.names || NAME)[i], skew: (o.skew || [])[i] })); L[0].x('createRoom')(); await W.until(() => L[0].st()); await run(W, 1000); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await run(W, 300); }
  if (!(await until(W, () => L.every(p => p.st() && p.st().players.length === n), 15000))) throw new Error('人没有到齐'); await run(W, 800); return [W, L];
}
const noCv = p => { if (p.cv) { p.cv.forEach(c => (c.gone = 1)); p.cv.length = 0; } }; // 画布拿掉了，手按不到
const inR = (W, p) => !p.dead && !p.gone && !p.cut && !(p.frz > W.now) && p.x('code') === W.code && !!p.st(), here = (W, L) => L.filter(p => inR(W, p)), host = (W, L) => here(W, L).find(p => p.x('role') === 'host');
const same = (W, L) => { const a = JSON.stringify(W.db()); return here(W, L).every(p => JSON.stringify(p.st()) === a); };
// 开始：房主选游戏、按「开始」，别人按「准备好了」。真的按钮；回 [开了没, 等了几毫秒]
async function start(W, L, g, opt, again) {
  const h = host(W, L); if (!h) return false; L.forEach(noCv); /* 上一个游戏的画布已经不在画面上，手不会再按到 */ const id0 = W.db().gid; if (h.st().phase !== 'lobby') { h.lobby.toLobby(); await until(W, () => W.db().phase === 'lobby', 5000); await run(W, 400); }
  h.lobby.pickGame(g); await run(W, 300); if (opt) for (const k in opt) { h.lobby.opt(g, k, opt[k]); await run(W, 200); } await until(W, () => W.db().game === g, 4000);
  if (h.x('role') !== 'host' && !again) return start(W, L, g, opt, 1); // 原本的房主回来了，回大厅 3 秒后自动还给他：换他按
  h.x('ui.gs = null; render(true)'); if (!has(h, '#start')) { h.x(`ui.gs = '${g}'; render(true)`); } tap(h, has(h, '#start') ? '#start' : '[data-start]'); await run(W, 400);
  await until(W, () => { if (W.db().phase === 'play' && W.db().gid > id0) return true; for (const p of here(W, L)) if (has(p, '#rdyOk') && !((p.st().rdy || {}).ok || {})[p.id]) tap(p, '#rdyOk'); return false; }, 12000);
  if (!(W.db().phase === 'play' && W.db().gid > id0) && has(h, '#rdyGo')) { tap(h, '#rdyGo'); await until(W, () => W.db().phase === 'play', 5000); }
  return W.db().phase === 'play' && W.db().gid > id0 && until(W, () => same(W, L), 6000);
}
// 一直按到完：动作的按键盘和画布，别的按画面上的按钮
const hands = (W, p, act) => { p.auto = 0; if (act) play(W, p); else { p.auto = 600; const me = p, go = () => { if (!me.auto || me.act) return; try { if (!me.hid && me.st() && me.st().phase === 'play' && !over(me.st())) B.mash(me); } catch (x) { W.err.push(me.id + ' 乱按: ' + x.stack.split('\n').slice(0, 3).join(' | ')); } me.w.setTimeout(go, 400 + rnd() * 700); }; p.w.setTimeout(go, 300); } }, calm = L => L.forEach(p => { p.auto = 0; });
// 一台手机现在看到的是哪里：大厅 / 哪个游戏 / 首页
const at = p => { const h = p.app.innerHTML; return !p.st() ? '首页' : /rm-page/.test(h) ? '大厅' : /class="(stage|page)"/.test(h) ? '游戏 ' + ((/class="ttl">([^<]*)/.exec(h) || [])[1] || '') : '？' + see(p).slice(0, 40); };
module.exports = { ...A, B, phone, room, errs, rnd, pick, shuf, inR, here, host, same, start, hands, calm, at, noCv };
