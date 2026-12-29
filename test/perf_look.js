// 🌡️ 新画面重不重：同一份脚本、同一台、CPU 画图，旧 / 新轮流开。每格 = 游戏那一格的程式 + 真的把像素画出来（getImageData 逼它画完）
//   OLD=旧.html NEW=新.html node test/perf_look.js stack,tiles…
const fresh = html => { process.env.HTML = html; delete require.cache[require.resolve('./lib')]; return require('./lib'); };
const init = () => { // 每格开始到画完的时间；没有画布被碰 = 没有画
  const o = window.requestAnimationFrame.bind(window), P = CanvasRenderingContext2D.prototype, F = (window.__f = { on: 0, ms: [], js: [], fr: 0, dr: 0, t0: 0 }), T = new Set(); let inside = 0;
  for (const k of ['drawImage', 'fillRect', 'fill', 'stroke', 'clearRect', 'fillText']) { const f = P[k]; P[k] = function (...a) { if (inside && this.canvas.isConnected) T.add(this); return f.apply(this, a); }; }
  const gid = P.getImageData, real = (window.__real = performance.now.bind(performance)); let q = [], qi = 0, vt = 0; window.__manual = () => { const z = window.__party.az && window.__party.az(); vt = z ? z.local + 12000 : real(); F.man = 1; performance.now = () => vt; let sd = 99; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; };
  const co = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = i => { if (i > 1e9) q = q.filter(x => x[0] !== i); else co(i); };
  window.__step = n => { const out = []; for (let i = 0; i < n; i++) { vt += 1000 / 60; const l = q; q = []; T.clear(); inside = 1; const a = real(); for (const [, cb] of l) try { cb(vt); } catch (e) { console.error(e); } inside = 0; if (T.size) { for (const x of T) gid.call(x, 0, 0, 1, 1); out.push(real() - a); } } return out; };
  window.requestAnimationFrame = cb => F.man ? (q.push([1e9 + ++qi, cb]), 1e9 + qi) : o(t => { if (F.man) { q.push([1e9 + ++qi, cb]); return; } T.clear(); inside = 1; const a = performance.now(); try { cb(t); } finally { inside = 0; } const b = performance.now(); if (T.size) { for (const x of T) gid.call(x, 0, 0, 1, 1); if (F.on) { F.js.push(b - a); F.ms.push(performance.now() - a); F.dr++; } } });
};
const TAP = { swing: 700, flap: 330, dino: 700, miner: 900, keepup: 260, rope: 900, tiles: 0, stack: 0, eye: 0 };
async function setup(html, k) {
  const L = fresh(html), { boot, client, sleep, done } = L; await boot({}); const c = await client('Jia', { init }), cdp = await c.page.context().newCDPSession(c.page), m = c.page.mouse, kb = c.page.keyboard;
  if (!process.env.PLAIN) await cdp.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
  await c.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); if (k === 'swing') await c.ev(() => window.__party.lobby.opt('swing', 'type', 'race')); for (let i = 0; i < 3; i++) { await c.ev(() => window.__party.lobby.bot()); await sleep(120); }
  await c.ev(k => { let sd = 4242; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const s = window.__party.GAMES[k].spec; if (s) { const t = s.tick; s.tick = (st, dt, I, tt) => { if (k === 'tiles' && !(st.__n = ((st.__n || 0) + 1) % 12)) { const r = st.rows.find(r => !r.hit); if (r) I.kp.push('dfjk'[r.c]); } t(st, dt, I, tt); st.dead = st.done = false; }; } window.__party.lobby.start(); }, k);
  await sleep(700); for (let i = 0; i < 3; i++) if (await c.has('#rdyOk')) await c.click('#rdyOk', 400); await sleep(5200);
  if (k === 'stack') await c.ev(() => { const s = window.__party.az().s; s.blocks = [140, 138, 130, 130, 119, 119, 104, 104, 98].map((w, i) => ({ x: 110 + i * 4, w })); s.score = 8; s.cur = { x: 60, w: 98, dir: 1 }; });
  if (k === 'eye') await c.ev(() => { const s = window.__party.az().s; s.n = 5; s.odd = 13; s.born = -9; });
  if (k === 'rope' || k === 'keepup') await c.ev(() => window.__party.save(st => { st.g.lives = st.g.L = 99; st.g.need = 999; }));
  return { L, c, m, kb, done, sleep };
}
// 两边同时开、同一个假时钟、同一串乱数、同样的手指，轮流各画 12 格：别人在用电脑也公平
const act = async (k, a, i) => { const { m, kb } = a;
  if (k === 'catch') { if (!i) { await m.move(180, 500); await m.down(); } await m.move(80 + (i * 67) % 230, 500); }
  else if (k === 'fruit') { if (!i) { await m.move(60, 400); await m.down(); } await m.move(i % 2 ? 320 : 60, 250 + (i * 40) % 200, { steps: 3 }); }
  else if (k === 'redlight') { if (!i) { await m.move(180, 480); await m.down(); } }
  else if (k === 'sprint') await kb.press(i % 2 ? 'ArrowLeft' : 'ArrowRight');
  else if (k === 'swing') { if (i % 5 === 0) { await m.move(190, 330); await m.down(); } if (i % 5 === 3) await m.up(); }
  else if (k === 'brawl' || k === 'bball') { if (i % 20 === 0) await kb.down(i % 40 ? 'ArrowLeft' : 'ArrowRight'); if (i % 20 === 19) await kb.up(i % 40 > 20 ? 'ArrowLeft' : 'ArrowRight'); }
  else if (TAP[k] && i % Math.max(1, Math.round(TAP[k] / 200)) === 0) await m.click(k === 'keepup' ? 60 + (i * 83) % 250 : 190, 330); };
(async () => { const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * p)] || 0, N = +process.env.N || 60;
  for (const k of process.argv[2].split(',')) { let A = []; try { for (const w of ['OLD', 'NEW']) A.push({ w, ms: [], ...(await setup(process.env[w], k)) });
    for (const a of A) await a.c.ev(() => window.__manual()); await A[0].sleep(60); for (const a of A) await a.c.ev(() => window.__step(40)); if (k === 'pool8' || k === 'snooker') for (const a of A) await a.c.ev(() => { const x = window.__party.x, t = x('tq'), c = t.lay[0]; x('tqFire')({ cx: c[0], cy: c[1], dx: Math.cos(0.01), dy: Math.sin(0.01), v: t.T.vmax * 0.9, a: 0, b: 0, call: -1 }, x('me').id); }); // 台球：两边开同一杆
    for (let i = 0; i < N; i++) for (const a of i % 2 ? A : A.slice().reverse()) { await act(k, a, i); a.ms.push(...await a.c.ev(() => window.__step(12))); }
    for (const a of A) if (process.env.SHOT) await a.c.page.screenshot({ path: `shots/pf_${k}_${a.w}.png`, timeout: 9000 }).catch(() => {});
    const ph = []; for (const a of A) { a.idle = (await a.c.ev(() => window.__step(60))).length; ph.push(await a.c.ev(() => { const s = window.__party.state(); return s.phase + ':' + ((s.g || {}).ph || ''); })); }
    const cut = a => ({ ms: a.ms.length === N * 12 ? a.ms.filter((_, i) => i % 12 > 1) : a.ms }), [o, n] = A, av = a => a.ms.reduce((x, y) => x + y, 0) / (a.ms.length || 1), tm = a => { const s = a.ms.slice().sort((x, y) => x - y), z = s.slice(s.length * 0.1 | 0, s.length * 0.9 | 0); return z.reduce((x, y) => x + y, 0) / (z.length || 1); };
    const same = (await n.c.ev(() => !!window.__party.x('lk1Eye'))) + '/' + (await o.c.ev(() => { try { return !!window.__party.x('lk1Eye'); } catch { return false; } })); if (same !== 'true/false') console.log('  两边是不是新旧两版？', same);
    console.log(`${k.padEnd(9)} mid80 ${tm(o).toFixed(3)} -> ${tm(n).toFixed(3)} (${((tm(n) / tm(o) - 1) * 100).toFixed(0)}%) | 每秒 60 格要画多久 ${(tm(o) * o.ms.length / N / 12 * 60).toFixed(0)} -> ${(tm(n) * n.ms.length / N / 12 * 60).toFixed(0)}ms | med ${q(o.ms, .5).toFixed(2)} -> ${q(n.ms, .5).toFixed(2)} (${((q(n.ms, .5) / q(o.ms, .5) - 1) * 100).toFixed(0)}%) | p25 ${q(o.ms, .25).toFixed(2)} -> ${q(n.ms, .25).toFixed(2)} (${((q(n.ms, .25) / q(o.ms, .25) - 1) * 100).toFixed(0)}%) | avg ${av(o).toFixed(2)} -> ${av(n).toFixed(2)} | p95 ${q(o.ms, .95).toFixed(1)} -> ${q(n.ms, .95).toFixed(1)} | 换页后头两格不算 avg ${av(cut(o)).toFixed(2)} -> ${av(cut(n)).toFixed(2)} p95 ${q(cut(o).ms, .95).toFixed(1)} -> ${q(cut(n).ms, .95).toFixed(1)} | drawn ${o.ms.length} -> ${n.ms.length} of ${N * 12} | hands off ${o.idle} -> ${n.idle} of 60 | ${ph}`);
    } catch (e) { console.log('ERR', k, e.message.split('\n')[0]); } for (const a of A) { const er = await a.done([a.c]); if (er.length) console.log('  ERRORS', a.w, er.slice(0, 2)); } }
  process.exit(0);
})();
