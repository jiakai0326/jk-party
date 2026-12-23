// 不开浏览器：把 wk.js 里自动画质那段拿出来，喂假的帧时间，看它怎么一级一级走
const fs = require('fs'), src = fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/);
const a = src.findIndex(l => l.startsWith('  const WK_Q = ')), b = src.findIndex(l => l.startsWith('  function wkAuto('));
let e = b; while (src[e] !== '  }') e++;
function make(touch, dpr, saved) {
  const store = {}; if (saved) store.jkWkQ = JSON.stringify(saved);
  const window = { devicePixelRatio: dpr }, navigator = { maxTouchPoints: touch ? 5 : 0 }, document = { hidden: false }, localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } };
  let micOn = 0; const gfxMic = () => micOn;
  const api = new Function('window', 'navigator', 'document', 'localStorage', 'gfxMic', src.slice(a, e + 1).join('\n') + '\nreturn { wkAuto, wkSaved, WK_STEP };')(window, navigator, document, localStorage, gfxMic);
  return { ...api, store, mic: v => { micOn = v; }, window };
}
function run(M, world, R, fps, secs, log, tag) { // 跑 secs 秒，每格 1/fps（fps 可以是函数：看现在是不是 30 格）
  let t = 0, last = '', out = ''; const A = M.wkSaved();
  while (t < secs) { const cap = A.half ? 30 : 60, f = Math.min(cap, typeof fps === "function" ? fps(A.e == null ? { e: A.i, half: 0 } : A) : fps), dt = 1 / f; const v = M.wkAuto(world, R, dt); t += dt; const k = A.i + ':' + v + '@' + R.pr + (A.half ? '/30' : '/60'); if (k !== last) { out += ' [' + t.toFixed(0) + 's ' + k + ']'; last = k; } if (v === '2d') break; }
  log.push(tag + ':' + out + '  cap=' + A.cap + ' need=' + A.need + ' saved=' + (M.store.jkWkQ || '-'));
}
const mkW = flat => ({ noq: flat ? 1 : 0, q: '', quality(q) { this.q = q; return this; } }), mkR = () => ({ pr: 0, setPixelRatio(v) { this.pr = v; } });
const log = [];
{ const M = make(1, 3), W = mkW(1), R = mkR(); run(M, W, R, 60, 30, log, 'A 旧游戏 iPhone 一直很顺 60'); }
{ const M = make(1, 3), W = mkW(1), R = mkR(); run(M, W, R, 12, 60, log, 'B 旧游戏 很慢 12 格'); }
{ const M = make(1, 3), W = mkW(1), R = mkR(); run(M, W, R, A => [60, 60, 40, 40, 40, 70, 70, 70][A.e], 60, log, 'C 旧游戏 1.5 倍只有 40 格，降一级就顺'); }
{ const M = make(1, 3), W = mkW(1), R = mkR(); run(M, W, R, A => A.half ? 60 : 40, 60, log, 'D 旧游戏 怎么降都 40 格：最后锁 30'); }
{ const M = make(1, 3), W = mkW(0), R = mkR(); run(M, W, R, A => A.half ? 60 : 40, 60, log, 'E 有地图的游戏 怎么降都 40 格'); }
{ const M = make(1, 3), W = mkW(0), R = mkR(); let hot = 0; run(M, W, R, 60, 70, log, 'F1 有地图 先顺 70 秒'); run(M, W, R, A => A.e <= 1 ? 35 : 60, 30, log, 'F2 热了：这级只剩 35'); run(M, W, R, 60, 40, log, 'F3 凉了 60'); run(M, W, R, A => A.e <= 1 ? 35 : 60, 30, log, 'F4 又热'); run(M, W, R, 60, 60, log, 'F5 又凉'); }
{ const M = make(1, 3), W = mkW(1), R = mkR(); run(M, W, R, 60, 10, log, 'G1 旧游戏 顺'); M.mic(1); run(M, W, R, 60, 10, log, 'G2 开麦'); M.mic(0); run(M, W, R, 60, 10, log, 'G3 关麦'); }
{ const M = make(0, 1), W = mkW(0), R = mkR(); run(M, W, R, 0.08 ** -1, 112, log, 'H 电脑 t_wk 那样一格 0.08 秒'); }
{ const M = make(0, 2), W = mkW(1), R = mkR(); run(M, W, R, 60, 20, log, 'I 电脑 2 倍屏 旧游戏'); }
console.log(log.join('\n'));
{ const log = []; const M = make(1, 3), W = mkW(1), R = mkR(); run(M, W, R, 30, 40, log, 'J 省电模式：永远 30'); run(M, W, R, 60, 30, log, 'J2 关掉省电'); console.log(log.join('\n')); }
{ const log = []; const M = make(1, 3, { v: 2, i: 5, t: Date.now() }), W = mkW(0), R = mkR(); run(M, W, R, A => A.half ? 60 : 40, 60, log, 'K 上次停在第 5 级，这次再试一次往上'); console.log(log.join('\n')); }
{ const log = []; const M = make(1, 3, { v: 2, i: 5, t: Date.now() }), W = mkW(0), R = mkR(); run(M, W, R, 60, 60, log, 'L 上次第 5 级，这次手机很顺'); console.log(log.join('\n')); }
