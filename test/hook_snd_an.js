// 勾勾乐的声音：不开浏览器，直接把 src/hook_snd.js 每一段算出来量（t_hook_snd.js 用；自己跑 = 印一张表；加一个文件夹 = 连 preview.wav 和清单一起写出来）
// node test/hook_snd_an.js [文件夹]
const fs = require('fs'), path = require('path');
exports.load = () => new Function('sfx', 'gou', 'me', 'clamp', 'GOU', 'gouIn', 'gouLive', 'MV', 'window', fs.readFileSync(path.join(__dirname, '..', 'src', 'hook_snd.js'), 'utf8') + ';return gsn')({ toggle() {} }, null, { id: 1 }, (a, b, c) => Math.max(b, Math.min(c, a)), {}, () => 0, () => 0, { talk: {} }, {});
const biq = (x, f, sr, hp) => { const w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / 1.4142, a0 = 1 + al, b0 = (hp ? 1 + c : 1 - c) / 2 / a0, b1 = (hp ? -(1 + c) : 1 - c) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
const en = x => { let s = 0; for (const v of x) s += v * v; return s; }, db = v => +(20 * Math.log10(Math.max(1e-6, v))).toFixed(1);
exports.band = (x, sr, lo, hi) => biq(biq(x, lo, sr, 1), hi, sr, 0);
exports.measure = (o, sr) => { // peak 最大 · ms50 最响 50 毫秒（300 Hz 以上）· hi 300 Hz 以上占几成 · mid 300–3000 占几成 · cen 重心 · len 到 -40 dB 多长 · atk 几毫秒就有四成响 · clip 顶到的样本 · dc 偏掉 · tail 最后剩多少
  let peak = 0, pi = 0, dc = 0, clip = 0; for (let i = 0; i < o.length; i++) { const a = Math.abs(o[i]); if (a > peak) { peak = a; pi = i; } if (a >= 0.999) clip++; dc += o[i]; if (!isFinite(o[i])) clip = 1e9; }
  const h = biq(biq(o, 300, sr, 1), 300, sr, 1), E = en(o), W = Math.round(sr * 0.05); let s = 0, mx = 0; for (let i = 0; i < h.length; i++) { s += h[i] * h[i] - (i >= W ? h[i - W] * h[i - W] : 0); mx = Math.max(mx, s); }
  let on = 0; while (Math.abs(o[on]) < peak * 0.4) on++; let end = 0; for (let i = o.length - 1; i > 0; i--) if (Math.abs(o[i]) > peak * 0.01) { end = i; break; } let d1 = 0; for (let i = 1; i < o.length; i++) d1 += (o[i] - o[i - 1]) ** 2;
  return { peak: +peak.toFixed(3), ms50: db(Math.sqrt(mx / W)), hi: +(en(h) / E).toFixed(2), mid: +(en(biq(h, 3000, sr, 0)) / E).toFixed(2), cen: Math.round(Math.asin(Math.min(1, Math.sqrt(d1 / E) / 2)) * sr / Math.PI), len: Math.round(end / sr * 1000), total: Math.round(o.length / sr * 1000), atk: +(on / sr * 1000).toFixed(1), clip, dc: +(Math.abs(dc / o.length)).toFixed(4), tail: +Math.abs(o[o.length - 1]).toFixed(4), jump: +Math.abs(o[0]).toFixed(3) };
};
if (require.main === module) {
  const g = exports.load(); for (const n of g.names) console.log(n.padEnd(8), JSON.stringify(exports.measure(g.pcm(n), g.SR)).replace(/"/g, ''));
}
