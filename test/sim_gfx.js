// 🌡️ 降温的规矩（不开浏览器，几秒）：把 wk.js 里自动画质那段拿出来，喂假的帧时间，看它怎么一级一级走。node test/sim_gfx.js
const fs = require('fs'), src = fs.readFileSync(process.argv[2] || require('path').join(__dirname, '..', 'src', 'wk.js'), 'utf8').split(/\r?\n/);
const a = src.findIndex(l => l.startsWith('  const WK_Q = ')), b = src.findIndex(l => l.startsWith('  function wkAuto(')); let e = b; while (src[e] !== '  }') e++;
let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
function phone(o = {}) { // 一台手机：flat = 旧的 3D 游戏（没有共用地图），saved = 上次记住的
  const store = {}; if (o.saved) store[o.flat ? 'jkWkF' : 'jkWkQ'] = JSON.stringify({ v: 2, t: Date.now(), i: o.saved });
  const window = { devicePixelRatio: o.dpr || 3 }, navigator = { maxTouchPoints: o.pc ? 0 : 5 }, document = { hidden: false }, localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } };
  let mic = 0; const M = new Function('window', 'navigator', 'document', 'localStorage', 'gfxMic', src.slice(a, e + 1).join('\n') + '\nreturn { wkAuto, wkSaved, half: () => wkHalf };')(window, navigator, document, localStorage, () => mic);
  const mk = () => ({ noq: o.flat ? 1 : 0, q: '', quality(q) { this.q = q; return this; } }), R = { pr: 0, setPixelRatio(v) { this.pr = v; } }, P = { W: mk(), log: [], T: 0, n: 0, A: M.wkSaved(o.flat), store, window, R, mic: v => { mic = v; }, newGame() { P.W = mk(); P.log = []; P.n = 0; } };
  P.go = (fps, secs, stall) => { // fps 可以看 (现在的倍数, 现在 30 格吗, 画质)；stall(t) = 这一格多久（秒），用来放卡顿
    let t = 0, v; while (t < secs) { let f = Math.min(M.half() ? 30 : 60, typeof fps === 'function' ? fps(P.A, R.pr) : fps), dt = 1 / f; dt *= 1 + 0.1 * Math.sin(P.n * 1.7); if (stall) dt = Math.max(dt, stall(t, dt) || 0); v = M.wkAuto(P.W, R, dt); t += dt; P.T += dt; P.n++; const k = (o.flat ? '' : v + '/') + +R.pr.toFixed(2) + (M.half() ? '@30' : ''); if (P.log[P.log.length - 1] !== k) P.log.push(k); if (v === '2d') break; }
    return P.log.join(' > ');
  };
  return P;
}
const F = { flat: 1 }; let p, r;
p = phone(F); r = p.go(60, 600); say('good phone, 10 minutes at 60: never touched', r === '1.5', r);
p = phone(F); r = p.go(52, 300); say('52 fps: never touched', r === '1.5', r);
p = phone(F); r = p.go(60, 120, t => (t < 6 && Math.floor(t * 60) % 45 === 0 ? 0.4 : 0)); say('loading: a 0.4 s stall every 0.75 s for 6 s: not touched', r === '1.5', r);
p = phone(F); { let last = -9; r = p.go(60, 300, t => { if (t - last > 5) { last = t; return 0.9; } return 0; }); } say('a 0.9 s freeze every 5 s (somebody joins, new round): not touched', r === '1.5', r);
p = phone(F); p.go(60, 20); r = p.go(22, 2.5); r = p.go(60, 30); say('2.5 s at 22 fps (a big explosion): not touched', r === '1.5', r);
p = phone(F); r = p.go((A, pr) => 60 * Math.min(1, (1.25 / pr) ** 2), 90); say('too many pixels (42 fps at 1.5x): one step, then stays', r === '1.5 > 1.2', r);
p.newGame(); r = p.go((A, pr) => 60 * Math.min(1, (1.25 / pr) ** 2), 60); say('  next game starts there and tries up once at most', /^1\.2( > 1\.5 > 1\.2)?$/.test(r), r);
p = phone(F); r = p.go(44, 120); say('44 fps whatever we do (not the picture): picture put back, not locked at 30', r === '1.5 > 1.2 > 1.5', r);
p = phone(F); r = p.go(A => (A.half ? 60 : 35), 120); say('35 fps whatever we do: picture put back, steady 30', r === '1.5 > 1.2 > 1.5 > 1.5@30', r);
p = phone(F); r = p.go(60, 120, t => (Math.floor(t * 60) % 9 === 0 ? 0.09 : 0)); say('mostly on time with a 90 ms hitch several times a second: not locked at 30, picture put back', !/@30/.test(r) && p.R.pr === 1.5, r);
p = phone(F); r = p.go((A, pr) => 20 / pr, 120); say('very slow, pixels help: down to the bottom, still 3D', /^1\.5 > 1\.2 > 1\.2@30 > 1@30 > 0\.75@30$/.test(r), r);
p = phone(F); r = p.go(30, 90); say('power-saving mode (always 30): picture put back, never lower', r === '1.5 > 1.2 > 1.5', r); r = p.go(60, 30); say('  power saving off: still full picture', p.R.pr === 1.5 && !p.A.lock, r);
p = phone(); r = p.go(12, 200); say('map game, very slow: resolution, detail and shadows, 30 fps, 2D', r === 'medium/1.5 > medium/1.15 > low/1.25 > low/1.25@30 > low/1@30 > low/0.75@30 > 2d/0.75@30', r);
p = phone(); r = p.go(60, 200); say('map game, good phone: up to full detail, never above 1.5x', r === 'medium/1.5 > high/1.5', r);
{ // 热了：这级只剩 35；凉了回来；每掉一次等久一倍
  const hot = A => (A.i <= 1 ? 35 : 60); p = phone(); p.go(60, 90); const s0 = p.store.jkWkQ; p.go(hot, 12); const i1 = p.A.i, n1 = p.A.need, cap = p.A.cap; p.go(60, 26); const i2 = p.A.i; p.go(60, 50); p.go(hot, 12); const n2 = p.A.need, i3 = p.A.i;
  say('got hot after a minute: steps down, comes back when cool, waits twice as long each time', i1 === 2 && cap === 0 && n1 === 12 && i2 === 1 && i3 === 2 && n2 === 24 && p.store.jkWkQ && JSON.parse(p.store.jkWkQ).i === 1, [i1, cap, n1, i2, i3, n2].join());
}
p = phone(F); p.go(60, 10); p.mic(1); p.go(60, 5); const m1 = p.R.pr; p.mic(2); p.go(60, 5); const m2 = p.R.pr; p.mic(0); p.go(60, 5); say('mic: listening changes nothing, own mic on = a quarter fewer pixels, off = back', m1 === 1.5 && Math.abs(m2 - 1.305) < 1e-9 && p.R.pr === 1.5 && !p.store.jkWkF, [m1, m2, p.R.pr].join());
p = phone({ flat: 1, saved: 5 }); r = p.go(60, 120); say('last time ended at the bottom, this game is light: starts at 60 fps, climbs back', r === '1.2 > 1.5', r);
p = phone({ flat: 1, dpr: 1, pc: 1 }); p.mic(2); r = p.go(60, 60); say('computer with a normal screen, mic on: never below 1x', r === '1', r);
p = phone({ flat: 1, dpr: 2, pc: 1 }); r = p.go(60, 60); say('computer, 2x screen: full', r === '2', r);
p = phone(); p.window.__wkQ = 'low'; r = p.go(12, 30); say('quality fixed by a test: no stepping', r === 'low/1.25', r);
console.log(bad ? 'BAD ' + bad : 'all ok');
