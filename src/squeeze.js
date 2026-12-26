// build.py 用：stdin 一份程式 → stdout 一份没有注解、没有行首空格的。node 自带的解析器（acorn）切，不用装东西。
// 切完再解析一次，把每一个 token（种类、内容、前面有没有换行）排成指纹来比：不一样就退出 1，build 会停。
const ac = require('internal/deps/acorn/acorn/dist/acorn'), H = require('crypto'), src = require('fs').readFileSync(0, 'utf8').replace(/\r\n/g, '\n');
const KEEP = /^ ═══ chx/; // chx.js 开 Worker 时靠这两行注解找自己的程式，不可以拿掉
function read(s, each) { // 逐个 token：each(开始, 结束)。回指纹
  const h = H.createHash('md5'); let end = 0, n = 0;
  ac.parse(s, { ecmaVersion: 'latest', onToken: t => { const v = t.value; h.update((s.slice(end, t.start).includes('\n') ? 'n' : '_') + t.type.label + ' ' + s.slice(t.start, t.end) + '\0' + (v && v.pattern != null ? v.pattern + v.flags : String(v)) + '\0'); each && each(t.start, t.end); end = t.end; n++; } });
  return n + ' ' + h.digest('hex');
}
let out = [], at = 0; const keep = [];
ac.parse(src, { ecmaVersion: 'latest', onComment: (b, t, a, e) => { if (!b && KEEP.test(t)) keep.push([a, e]); } });
const gap = (a, b) => { const g = src.slice(a, b), k = keep.find(x => x[0] >= a && x[1] <= b); if (k) return '\n' + src.slice(k[0], k[1]) + '\n'; return g.includes('\n') ? '\n' : g ? ' ' : ''; }; // 两个 token 中间只有空白和注解：有换行就留一个换行（自动补分号要靠它），没有就留一个空格
const was = read(src, (a, b) => { if (a > at || a === 0) out.push(gap(at, a)); out.push(src.slice(a, b)); at = b; }), res = out.join('') + '\n';
if (read(res) !== was) { console.error('token 不一样'); process.exit(1); }
process.stdout.write(res);
