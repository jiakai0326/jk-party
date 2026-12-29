// 📆 「真的过一个星期」用的（纯 node，不开浏览器）：lib_acct.js（整份 app + 真的登入工具 + 假服务器）加上小画面，按钮真的按得到、字真的打。
// const { world, phone, tap, type, see, has } = require('./lib_week')
const A = require('./lib_acct'), { ui } = require('./lib_roomui'), { text } = require('./lib_chdom');
const scr = (B, p) => { const f = ui(); f.w(B, p); p.said = p.said || []; B.NT = { ...B.NT, row: () => '' }; const D = B.document, q0 = D.querySelector; D.querySelector = s => { const e = q0(s); if (e && e !== p.app && !e.parentElement) e.parentElement = p.app; if (e && !e.after) { e.after = e.before = () => {}; if (!e.previousElementSibling) e.previousElementSibling = { before() {} }; } /* 搬位置：假的画面不管前后 */ return e; }; Object.defineProperty(p, 'hidden', { get: () => p.hid }); };
async function phone(W, id, k = {}) {
  const P = await W.phone(id, { ...k, ui: 1, scr }); P.show = v => { P.hid = !v; P.fire('visibilitychange'); }; P.x("window.__jkTest = 0"); { const c = P.w.document.createElement('canvas'); P.x("(f => { chxDraw = f; })")(() => ({ c, x: 0, y: 0 })); } /* 小人不用真的画 */ return P;
}
const q = (p, s) => p.root.querySelector(s), has = (p, s) => !!q(p, s), see = p => text(p.app.innerHTML) + ' ' + p.root.kids.filter(k => k !== p.app).map(k => (k.hidden ? '' : k.textContent)).join(' ');
const tap = (p, s) => { const e = typeof s === 'string' ? q(p, s) : s; if (!e) throw new Error(`${p.id} 画面上没有 ${s}：${see(p).slice(0, 220)}`); if (e.disabled) return false; const ev = { target: e, currentTarget: e, stopPropagation() {}, preventDefault() {} }; p.fire('click', ev); if (!e.onclick) throw new Error(`${p.id} ${s} 按了没有东西接`); e.onclick(ev); return true; };
const type = (p, s, v) => { const e = q(p, s); if (!e) throw new Error(`${p.id} 没有格子 ${s}：${see(p).slice(0, 200)}`); e.value = v; if (e.oninput) e.oninput(); };
module.exports = { world: A.world, phone, tap, type, see, has, q, text };
