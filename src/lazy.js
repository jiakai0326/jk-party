// build.py 用：stdin = 整份 app（已经拿掉注解），stdout = JSON { main, parts: [程式…] }。
// 💤 用到才读：手机每次打开都要把整份程式读一遍（4.9 MB，旧手机停差不多一秒），可是大厅只用到一小部分。
// 做法：游戏文件最外面那层的大 function，身体搬去 parts（放在同一个 html 里，type="text/plain"，浏览器不读），原本的位置留一个小空壳：
//   function hidDraw(){lzO[7]||Lz(7);return hidDraw.apply(this,arguments)}
// const f = (…) => {…} 也一样（变成 function f）。写在东西里面的（GAMES.hide = { draw() {…} }）：draw(){return(lzT[12]||Lz(7,12)).apply(this,arguments)}，真的那个放 lzT[12]。
// 第一次有人叫它，Lz(7) 当场把第 7 包读起来（同步，声音解锁那种「手指按下去那一刻」不会断），空壳换成真的。没有另外下载，离线一样能玩。
// ⚠️ 搬走的 function 是 'use strict' 跑的（不这样，里面每个外面的名字都要慢慢找，GitHub 和电脑上量过慢 25 倍）。所以下面先查：没有 const / let 就直接写的名字 = build 停
// 标记：build.py 在每个文件前面放 '@lz 名字'; 这一行（单独 '@lz'; = 后面的不搬）。这里会拿掉。
const ac = require('internal/deps/acorn/acorn/dist/acorn'), src = require('fs').readFileSync(0, 'utf8');
const MIN = 260 /* 比这个短的不搬：空壳自己也要 70 个字 */, PART = 90000 /* app.js 里的旧游戏很小，几个合成一包，差不多这么大 */;
const KEEP = new Set((process.argv[3] || '').split(',').filter(Boolean)); // 大厅、开机就会用到的（build.py 的 LZ_KEEP），留在原位
const die = s => { console.error(s); process.exit(1); };
const top = ac.parse(src, { ecmaVersion: 'latest' }).body.filter(n => n.type === 'ExpressionStatement' && n.expression.type === 'CallExpression').sort((a, b) => b.end - b.start - (a.end - a.start))[0], body = top.expression.callee.body.body;
const kids = (n, f) => { for (const k in n) { const v = n[k]; if (k === 'type') continue; if (Array.isArray(v)) { for (const x of v) if (x && x.type) f(x, k); } else if (v && typeof v === 'object' && v.type) f(v, k); } };
const walk = (n, f, p, k) => { f(n, p, k); kids(n, (x, kk) => walk(x, f, n, kk)); };
const names = (p, s) => { if (!p) return; if (p.type === 'Identifier') s.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(q => names(q.value || q.argument, s)); else if (p.type === 'ArrayPattern') p.elements.forEach(q => names(q, s)); else if (p.type === 'AssignmentPattern') names(p.left, s); else if (p.type === 'RestElement') names(p.argument, s); };
// 1. 哪些在哪一包
const isF = n => n && /^(Arrow)?FunctionExpression$/.test(n.type), outer = new Set(), cand = new Map(), decl = [], games = [], inner = [], marks = []; let cur = '';
// 写在东西里面、可是没有在别的 function 或 { } 里面的 function。马上就跑的（(() => {…})()、.map(x => …)）不算
const find = (n, p, k) => { if (isF(n)) { if (n.end - n.start >= MIN && p.type === 'Property' && p.kind === 'init' && k === 'value' && !n.id && !/^(stop|settings)$/.test(p.key.name)) inner.push({ n, p, g: cur }); return; } if (/^(Function|Class|Block|If|For|While|Try|Switch)/.test(n.type)) return; kids(n, (x, kk) => find(x, n, kk)); };
for (const n of body) {
  if (n.type === 'ExpressionStatement' && n.expression.type === 'Literal' && /^@lz/.test(n.expression.value)) { cur = n.expression.value.slice(4); marks.push(n); continue; }
  if (n.type === 'VariableDeclaration') n.declarations.forEach(d => names(d.id, outer)); else if (n.id) outer.add(n.id.name);
  if (!cur) continue; const x = n.type === 'ExpressionStatement' && n.expression, gk = x && (x.type === 'AssignmentExpression' && x.left.type === 'MemberExpression' && x.left.object.name === 'GAMES' ? x.left.property.name : x.type === 'CallExpression' && /Def$/.test(x.callee.name) && x.arguments[0].type === 'Literal' && x.arguments[0].value); if (gk) games.push([gk, cur]);
  if (n.type === 'FunctionDeclaration') { if (n.end - n.start >= MIN && !KEEP.has(n.id.name)) cand.set(n.id.name, { n, g: cur }); continue; }
  if (n.type === 'VariableDeclaration') { let on = 0; for (const d of n.declarations) if (isF(d.init)) { if (d.init.end - d.init.start >= MIN && d.id.type === 'Identifier' && !d.init.id && !KEEP.has(d.id.name)) { cand.set(d.id.name, { n: d.init, g: cur, v: d }); on = 1; } } else if (d.init) find(d.init, d, 'init'); if (on) decl.push(n); } else find(n, null, '');
}
if (marks.length !== +process.argv[2]) die('标记不在最外面那层：放了 ' + process.argv[2] + ' 个，看到 ' + marks.length);
// 1b. 每次画房间都会叫全部游戏的 stop：叫到的 function 留在原位，不然一进大厅就全部读进来
walk(top, (n, p) => { if (n.type !== 'Property' || n.key.name !== 'stop') return; if (n.value.type === 'Identifier') cand.delete(n.value.name); else if (isF(n.value)) walk(n.value, m => { if (m.type === 'CallExpression' && m.callee.type === 'Identifier') cand.delete(m.callee.name); }); });
// 2. 换掉以后会不一样的，不搬：当成东西用的（foo.x）、比较的、加了又要拿掉的监听（拿掉时要同一个）、有人换掉它的、用 this / arguments 的
walk(top, (n, p, k) => {
  if (n.type !== 'Identifier' || !cand.has(n.name) || (p.type === 'FunctionDeclaration' && k === 'id') || (p.type === 'VariableDeclarator' && k === 'id') || (p.type === 'CallExpression' && k === 'callee')) return;
  if ((p.type === 'MemberExpression' && k === 'object') || (p.type === 'AssignmentExpression' && k === 'left') || p.type === 'NewExpression' || p.type === 'BinaryExpression' || (p.type === 'CallExpression' && /(?:EventListener|indexOf|includes|has|delete|add)$/.test(src.slice(p.callee.start, p.callee.end)))) cand.delete(n.name);
});
const bad = [], drop = new Set();
for (const [nm, { n }] of [...cand, ...inner.map(x => [x, x])]) {
  const all = new Set(['arguments']); let own = false;
  (function w(m, d) { if (d && (m.type === 'FunctionExpression' || m.type === 'FunctionDeclaration' || /^Class/.test(m.type))) return; if (m.type === 'ThisExpression' || (m.type === 'Identifier' && m.name === 'arguments')) own = true; kids(m, x => w(x, 1)); })(n, 0);
  if (own && !nm.p) { cand.delete(nm); continue; } if (nm.p && (n.type === 'ArrowFunctionExpression' ? own : /\bsuper\b/.test(src.slice(n.start, n.end)))) { drop.add(nm); continue; }
  walk(n, m => { if (m.type === 'VariableDeclarator') names(m.id, all); if (m.params) m.params.forEach(q => names(q, all)); if (/^(Function|Class)/.test(m.type) && m.id) all.add(m.id.name); if (m.type === 'CatchClause') names(m.param, all); });
  walk(n, m => { const t = m.type === 'AssignmentExpression' ? m.left : m.type === 'UpdateExpression' ? m.argument : /^For(In|Of)/.test(m.type) && m.left.type !== 'VariableDeclaration' ? m.left : null; if (!t) return; const s = new Set(); names(t, s); for (const v of s) if (!all.has(v) && !outer.has(v)) bad.push((nm.p ? src.slice(nm.p.key.start, nm.p.key.end) : nm) + ' 里的 ' + v); });
}
if (bad.length) die('这几个名字没有 const / let 就直接写（会变成整页共用的，搬走以后会报错），补上：\n  ' + [...new Set(bad)].join('\n  '));
// 3. 分包：同一个文件一包；a 开头的（app.js 的旧游戏）前后合到差不多 PART
const parts = [], id = new Map(); let ag = null;
const pack = g => { let i = id.get(g); if (i == null) { if (/^a\d/.test(g) && ag != null && parts[ag].len < PART) i = ag; else { i = parts.length; parts.push({ len: 0, s: [] }); if (/^a\d/.test(g)) ag = i; } id.set(g, i); } return i; }, put = (i, s) => { parts[i].s.push(s); parts[i].len += s.length; };
const code = n => n.type === 'ArrowFunctionExpression' ? src.slice(n.start, n.end) : (n.async ? 'async ' : '') + 'function' + (n.generator ? '*' : '') + src.slice(n.type === 'FunctionDeclaration' ? n.id.end : src.indexOf('(', n.start), n.end);
const cut = marks.map(n => [n.start, n.end, '']), all = [...cand].map(([nm, c]) => ({ nm, ...c })).concat(inner.filter(x => !drop.has(x))).sort((a, b) => a.n.start - b.n.start); let tn = 0;
for (const c of all) {
  const i = pack(c.g), n = c.n;
  if (!c.p) { put(i, c.nm + '=' + code(n) + ';'); cut.push([c.v ? c.v.start : n.start, n.end, `function ${c.nm}(){lzO[${i}]||Lz(${i});return ${c.nm}.apply(this,arguments)}`]); if (c.v) c.v.lz = 1; continue; }
  put(i, `lzT[${tn}]=${code(n)};`); cut.push([c.p.start, c.p.end, `${c.p.computed ? '[' : ''}${src.slice(c.p.key.start, c.p.key.end)}${c.p.computed ? ']' : ''}:function(){return(lzT[${tn}]||Lz(${i},${tn})).apply(this,arguments)}`]); tn++;
}
// const a = 1, f = () => {…}, b = 2 → const a = 1;function f(){空壳}const b = 2（要写成 function：有些包在开机中间就会读，那时 let 还没轮到，会报错）
for (const n of decl) { const D = n.declarations, z = n.end - (src[n.end - 1] === ';' ? 1 : 0); D.forEach((d, i) => { const p = D[i - 1], a = p ? p.end : n.start, sep = !p ? '' : p.lz ? '' : ';'; if (d.lz) cut.push([a, d.start, sep]); else if (!p || p.lz) { if (p) cut.push([a, d.start, n.kind + ' ']); } }); if (D[D.length - 1].lz && z < n.end) cut.push([z, n.end, '']); }
// 4. 拼回去
let main = '', at = 0; cut.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
for (const [a, b, s] of cut) { if (a < at) die('切到重叠了 ' + src.slice(a, a + 80)); main += src.slice(at, a) + s; at = b; } main += src.slice(at);
// 选了哪个游戏要先读哪几包（自己那包 + 它直接用到的）：app.js 的 lzWarm 在房间里先慢慢读，按开始才不用等
const at2 = new Map(all.filter(c => c.nm).map(c => [c.nm, id.get(c.g)])), need = g => [...new Set([id.get(g), ...(all.filter(c => c.g === g).map(c => src.slice(c.n.start, c.n.end)).join(' ').match(/[A-Za-z_$][\w$]*/g) || []).map(w => at2.get(w)).filter(x => x != null)])], lzg = {};
for (const [k, g] of games) if (id.has(g)) lzg[k] = need(g); if (main.split("'@lzg'").length !== 2) die('找不到 @lzg'); main = main.replace("'@lzg'", () => JSON.stringify({ $n: parts.reduce((a, p) => a + p.s.join('\n').length, 0), ...lzg }));
const out = parts.map(p => p.s.join('\n')); try { ac.parse(main, { ecmaVersion: 'latest' }); } catch (e) { die('main 读不起来 ' + e.message); }
out.forEach((s, i) => { try { ac.parse('"use strict";' + s, { ecmaVersion: 'latest' }); } catch (e) { die('第 ' + i + ' 包读不起来（strict）' + e.message); } if (/<\/script|<!--/i.test(s)) die('第 ' + i + ' 包里有 </script 或 <!--'); });
process.stdout.write(JSON.stringify({ main, parts: out, info: parts.map((p, i) => [i, [...id].filter(x => x[1] === i).map(x => x[0]).join('+'), p.s.length, p.len]), games: lzg }));
