// 勾勾乐：最后一拳打死 → 成绩卡出来，有没有哪一格卡住、卡在做什么。新旧两版在同一次里轮流跑（一样忙），每次都是全新的浏览器。
// 12-25 查到的原因：不是 3D，是「K.O.」大字第一次画时浏览器要做新画法（共用一个浏览器跑很多次就看不到，因为只有第一次会卡）。CATS=disabled-by-default-skia.shaders 可以看到是哪几种
// GPU=1 LIVE=线上的index.html node test/ko_freeze.js [几次] [hook]　　MID=第三版的html（可以不给）。不给 LIVE = 只跑新的
// COLD=1：每次把 shader 改一点点（看不出来），显卡没见过，等于手机第一次玩。DPR=3：像手机的细屏幕；LAND=1：横屏。TRACE=0：不录（默认录，有卡才写原因）
// first frame = 打死那一刻的第一格（排成绩卡的版 + 特效第一次画）。开场：screen = 选钩子的画面出来，3D = 场地好了，stuck = 超过 50 毫秒的部分加起来（开场 / 选钩子的时候 / 开打头 4 秒）。PICK=选钩子等几毫秒（默认 4000，像真人）
// 算卡：成绩卡出来前一格超过 50 毫秒；出来后超过 330 毫秒（卡盖住以后故意一秒画 4 次，不算）。raw = 不经过那个慢画，浏览器自己的每一格，超过 100 毫秒都列出来。
const fs = require('fs'), os = require('os'), path = require('path');
const N = +process.argv[2] || 6, HK = process.argv.includes('hook') ? 1 : 0, COLD = !!process.env.COLD, TR = process.env.TRACE !== '0', LIVE = process.env.LIVE, MID = process.env.MID, NEW = process.env.HTML || path.join(__dirname, '..', 'party.html');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kofz-')), 'p.html'); process.env.HTML = tmp; // srv.js 每次开页才读这个档：换版本 = 换这个档
const { boot, client, sleep, done } = require('./lib');
const init = `(() => { const raw = requestAnimationFrame.bind(window), F = window.__fz = { raw: [], a: [], t0: 0, card: 0, r3: 0, play: 0, go: 0, ui: 0, tap: 0 };
  let l = performance.now(); const f = () => { const n = performance.now(); F.raw.push([n, n - l]); l = n; if (window.__party) { let g; try { g = __party.x('gou'); } catch {} if (!F.ui && F.go && document.querySelector('[data-gouhero]')) F.ui = n; if (g) { if (!F.r3 && g.r3) F.r3 = n; if (!F.play && g.r3 && __party.x('gouG')().ph === 'play') F.play = n; if (F.t0 && g.endT) F.card = g.endT; } } raw(f); }; raw(f);
  if (${COLD}) { const K = (Math.random() * 1e-7).toExponential(5); for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const o = C.prototype.shaderSource; C.prototype.shaderSource = function (s, t) { const vs = this.getShaderParameter(s, this.SHADER_TYPE) === this.VERTEX_SHADER, i = t.lastIndexOf('}'); return o.call(this, s, vs && t.includes('gl_Position') && i > 0 ? t.slice(0, i) + ' gl_Position.x += ' + K + ';\\n' + t.slice(i) : t); }; } } })();`;
const T0 = 4e4; // 只看超过 40 毫秒的事
function why(ev, wall) { // 卡住那一段：每条线上最久的事
  const nm = {}; ev.filter(e => e.ph === 'M' && e.name === 'thread_name').forEach(e => (nm[e.pid + '/' + e.tid] = e.args.name)); const m = ev.find(e => e.name === 'fz-t0'); if (!m) return ['no mark'];
  const a = m.ts + wall[0] * 1000, b = m.ts + wall[1] * 1000;
  return ev.filter(e => e.ph === 'X' && e.dur > T0 / 2 && e.ts < b && e.ts + e.dur > a).sort((p, q) => q.dur - p.dur).filter((e, i, L) => !L.slice(0, i).some(q => q.tid === e.tid && q.pid === e.pid && Math.abs(q.dur - e.dur) < q.dur * 0.1 && !/DoEndRaster|DoDrawArrays|GetProgram|Paint|Layout|Function/.test(e.name))).slice(0, 7).map(e => `${(e.dur / 1000).toFixed(0)}ms @${((e.ts - m.ts) / 1e6).toFixed(2)} [${nm[e.pid + '/' + e.tid] || e.tid}] ${e.name} ${JSON.stringify(e.args || {}).slice(0, 90)}`);
}
const R = { live: [], mid: [], new: [] }, errs = [];
async function run(tag, r) {
  for (let i = 0; i < 60 && os.freemem() < 1.5e9; i++) await sleep(5000); // 电脑快没记忆体：等一下，不要硬跑
  fs.copyFileSync({ live: LIVE, mid: MID, new: NEW }[tag], tmp); await boot({ lat: 5 }); const c = await client('家凯', { init }); const V = process.env.LAND ? { width: 844, height: 390 } : { width: 390, height: 844 }; await c.page.setViewportSize(V); if (process.env.DPR) await (await c.page.context().newCDPSession(c.page)).send('Emulation.setDeviceMetricsOverride', { ...V, deviceScaleFactor: +process.env.DPR, mobile: true });
  const until = async f => { for (let i = 0; i < 400; i++) { if (await f()) return; await sleep(60); } throw Error('slow ' + f); };
  await c.ev(() => window.__party.save(st => { st.game = 'hook'; for (let i = 0; i < 7; i++) st.players.push({ id: 'bot' + i, name: '电脑' + i, bot: true, chips: 0 }); st.opts.hook = { mode: 'ffa', map: 'forest' }; })); await sleep(400);
  await c.ev(() => { const G = window.__party.x('GOU'); G.R_TIME = 900; G.SLOW = 1e9; window.__fz.go = performance.now(); window.__party.lobby.start(); });
  await until(() => c.has('[data-gouhero="tie"]')); await sleep(+(process.env.PICK || 4000)); await c.ev(() => { window.__fz.tap = performance.now(); window.__party.x('gouPickHero')('tie'); }); await until(() => c.ev(() => !!window.__fz.play)); await sleep(5000);
  const B = c.page.context().browser(); if (TR) await B.startTracing(c.page, { categories: ['toplevel', 'gpu', 'gpu.angle', 'devtools.timeline', 'v8', 'blink.user_timing', ...(process.env.CATS || '').split(',').filter(Boolean)] }); await sleep(300);
  await c.ev(HK => { performance.mark('fz-t0'); window.__fz.t0 = performance.now(); { const F = window.__fz; let l = F.t0; const f = () => { const n = performance.now(); F.a.push([n, n - l]); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); }
    window.__party.save(st => { const g = st.g, k = window.__party.me.id, v = g.ids.find(i => i !== k); g.ph = 'over'; g.win = k; g.rank = [k, ...g.ids.filter(i => i !== k)]; g.wins = { [k]: 3 }; g.fk = { v, k, h: HK, x: 900, y: 500, kx: HK ? 600 : 842, ky: HK ? 620 : 523 }; }); }, HK);
  await sleep(8500); const F = await c.ev(() => window.__fz), ev = TR ? JSON.parse((await B.stopTracing()).toString()).traceEvents : []; errs.push(...await done([])); errs.length = 0;
  const seg = (L, f) => L.filter(q => f(q[0] - q[1], q[0])).map(q => [q[0] - q[1] - F.t0, q[0] - F.t0, q[1]]), card = F.card - F.t0;
  const pre = seg(F.a, (a, b) => b > F.t0 && a < F.card).filter(q => q[2] > 50), post = seg(F.a, a => a >= F.card).filter(q => q[2] > 330), raw = seg(F.raw, (a, b) => b > F.t0).filter(q => q[2] > 100), blk = (a, b) => F.raw.filter(q => q[0] > a && q[0] < b).reduce((s, q) => s + Math.max(0, q[1] - 50), 0);
  const o = { pre, post, raw, card, first: Math.max(0, ...seg(F.a, (a, b) => b > F.t0 && a < F.t0 + 100).map(q => q[2])), r3: F.r3 - F.go, ui: F.ui - F.go, play: F.play - F.tap, sLoad: blk(F.go, F.r3 + 900), sPick: blk(F.r3 + 900, F.tap), sPlay: blk(F.tap, F.play + 4000), mem: os.freemem() / 1e9 }; R[tag].push(o);
  const w = L => L.map(q => q[2].toFixed(0) + '@' + (q[0] / 1000).toFixed(2)).join(' ') || '-';
  console.log(`${tag.padEnd(4)} ${String(r).padStart(2)} card ${(card / 1000).toFixed(2)}s | before card >50: ${w(pre)} | after >330: ${w(post)} | raw >100: ${w(raw)} | first frame ${o.first.toFixed(0)} | start: screen ${o.ui.toFixed(0)} 3D ${o.r3.toFixed(0)} tap→play ${o.play.toFixed(0)}, stuck load ${o.sLoad.toFixed(0)} choosing ${o.sPick.toFixed(0)} first 4s ${o.sPlay.toFixed(0)} | ${o.mem.toFixed(1)}GB`);
  if (TR) for (const q of [...pre.filter(q => q[2] > 90), ...post].slice(0, 3)) console.log('   why ' + q[2].toFixed(0) + 'ms:\n      ' + why(ev, q).join('\n      '));
}
const med = L => { const s = [...L].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
function total() { for (const t of ['live', 'mid', 'new']) { const L = R[t]; if (!L.length) continue; const n = f => L.filter(f).length, big = L.flatMap(o => [...o.pre, ...o.post]).map(q => q[2]);
  console.log(`TOTAL ${t.padEnd(4)} runs ${L.length} | runs with any >50 before card ${n(o => o.pre.length)} | with >100 ${n(o => o.pre.some(q => q[2] > 100))} | freeze >330 (before or after) ${n(o => [...o.pre, ...o.post].some(q => q[2] > 330))} | after card >330 ${n(o => o.post.length)} | raw >100 ${n(o => o.raw.length)} | worst ${Math.max(0, ...big).toFixed(0)} | median start: ${['first', 'ui', 'r3', 'play', 'sLoad', 'sPick', 'sPlay'].map(k => k + ' ' + med(L.map(o => o[k])).toFixed(0)).join(' ')}`); } }
(async () => { for (let r = 0; r < N; r++) for (const t of (L => L.map((_, i) => L[(i + r) % L.length]))(['live', 'mid', 'new'].filter(t => ({ live: LIVE, mid: MID, new: NEW })[t]))) { try { await run(t, r); } catch (e) { console.log(t, r, 'ERR', String(e.message || e).slice(0, 200)); try { await done([]); } catch {} } } total(); fs.rmSync(path.dirname(tmp), { recursive: true, force: true }); process.exit(0); })();
