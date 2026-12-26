// 🧊 没东西在动就不要一直画（2026-12-25 加）：手机不发热
//   node test/t_idle.js pool   → 🎱 8 球 / 斯诺克：球停着、没东西在闪 → 2 秒里最多画 2 次；手指一动马上画；画出来的跟重新画一次一模一样
//   node test/t_idle.js tetris → 🧱 方块大战：方块没动就不画；一按马上画；画面跟重新画一次一模一样
//   node test/t_idle.js fps    → 平面游戏：在 120 Hz 的屏幕上一秒最多画 60 多次（用假的 120 Hz 时钟量）
const { boot, client, sleep, done } = require('./lib');
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const X = (c, f, a) => c.ev(f, a), want = process.argv.slice(2), run = k => !want.length || want.includes(k);
const until = async (f, ms = 20000, step = 120) => { const t0 = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } };
const startGame = async (c, k, opts = {}) => { await X(c, k => window.__party.lobby.pickGame(k), k); await sleep(250); for (const o in opts) { await X(c, ([k, o, v]) => window.__party.lobby.opt(k, o, v), [k, o, opts[o]]); await sleep(150); } await X(c, () => window.__party.lobby.start()); await sleep(1200); };
// 数这块画布真的被清了几次（每画一次清一次）
const countOn = c => X(c, () => { const t = window.__party.x('tq'), ctx = t.ctx; if (!ctx.__n) { ctx.__n = { n: 0 }; const o = ctx.clearRect.bind(ctx); ctx.clearRect = (...a) => { ctx.__n.n++; return o(...a); }; } ctx.__n.n = 0; });
const count = c => X(c, () => window.__party.x('tq').ctx.__n.n);
const pix = c => X(c, () => { const t = window.__party.x('tq'), d = t.ctx.getImageData(0, 0, t.cv.width, t.cv.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0; return h; });

async function pool(kind) {
  console.log('── ' + kind + ' ──');
  const c = await client(kind === 'pool8' ? '打球' : '斯诺');
  await startGame(c, kind, { lv: 0 });
  let st = await c.st(); say(kind + ': started', st.phase === 'play' && st.game === kind);
  // 开球：白球可以拖，那个范围在一闪一闪 → 这时候还是要一直画（样子不变）
  await sleep(400); await countOn(c); await sleep(2000); let n = await count(c);
  say(kind + ': ball in hand (the zone is pulsing): still animates', n >= 20 && n <= 46, n + ' draws in 2 s');
  // 打到「轮到我、白球不能拖、球都停了」
  const calm = () => X(c, () => { const P = window.__party, t = P.x('tq'), g = P.state().g; return !!(t && g && !t.sim && t.mineN < 0 && t.shown && t.shown.n === g.n && g.ph === 'play' && P.x('tqMine')() && !g.hand && !P.x('tqNeedCall')(g) && !t.rem); });
  let ok = false;
  for (let i = 0, games = 1; i < 90 && !ok; i++) {
    await X(c, () => { window.__tqFast = true; window.__tqAuto = true; const t = window.__party.x('tq'); t.fast = true; t.auto = true; });
    const n0 = (await c.st()).g.n; await until(async () => { const s = await c.st(); return s.g.n > n0 || s.g.ph !== 'play' || s.phase !== 'play'; }, 8000, 40);
    await X(c, () => { window.__tqFast = false; window.__tqAuto = false; const t = window.__party.x('tq'); if (t) { t.fast = false; t.auto = false; } });
    st = await c.st(); if (st.phase !== 'play' || st.g.ph !== 'play') { if (++games > 4) break; await X(c, () => window.__party.lobby.toLobby()); await sleep(600); await startGame(c, kind, { lv: 0 }); continue; } // 自动打的手气好，一直没停在要的画面就打完了：再开一场
    ok = !!(await until(calm, 2500, 60));
    if (!ok) { await until(() => X(c, () => { const P = window.__party, g = P.state().g; return !g || g.ph !== 'play' || P.x('tqMine')(); }), 15000, 60); ok = !!(await until(calm, 2500, 60)); } // 现在是电脑在打（它慢慢打）：等它打完轮到我。以前 2.5 秒就不等了，又自动帮我打下去，常常整场打完都没停在要的画面
  }
  say(kind + ': reached "my turn, balls at rest, nothing pulsing"', ok, JSON.stringify({ n: st.g && st.g.n, ph: st.g && st.g.ph }));
  if (!ok) return;
  await sleep(1800); // 放大镜 1.6 秒后收起来
  if (!(await calm())) { say(kind + ': still calm', false); return; }
  await countOn(c); await sleep(2000); n = await count(c);
  say(kind + ': my turn, nothing moves: at most 2 draws in 2 s (was about 40)', n <= 2, n + ' draws');
  // 画面上的 = 重新画一次的（没有漏画）
  const h0 = await pix(c); await X(c, () => { window.__party.x('tq').dirty = 1; }); await sleep(120); const h1 = await pix(c);
  say(kind + ': what is on screen is identical to a fresh full redraw', h0 === h1, h0 + ' / ' + h1);
  // 手指一动：马上画
  const pt = (x, y) => X(c, ([x, y]) => { const t = window.__party.x('tq'), b = t.cv.getBoundingClientRect(); return [b.left + t.M.a * x + t.M.c * y + t.M.e, b.top + t.M.b * x + t.M.d * y + t.M.f]; }, [x, y]);
  const T = await X(c, () => { const t = window.__party.x('tq'); return { L: t.T.L, W: t.T.W, ang: t.ang }; });
  const a = await pt(T.L * 0.5, T.W * 0.3), b = await pt(T.L * 0.5, T.W * 0.7);
  await countOn(c); await c.page.mouse.move(a[0], a[1]); await c.page.mouse.down();
  for (let i = 1; i <= 10; i++) { await c.page.mouse.move(a[0] + (b[0] - a[0]) * i / 10, a[1] + (b[1] - a[1]) * i / 10); await sleep(34); }
  n = await count(c); const h2 = await pix(c), ang = await X(c, () => window.__party.x('tq').ang);
  say(kind + ': dragging to aim redraws at once (10 moves → at least 8 draws)', n >= 8 && h2 !== h1 && Math.abs(ang - T.ang) > 0.05, n + ' draws, turned ' + (ang - T.ang).toFixed(2));
  await c.page.mouse.up(); await sleep(2000); // 放手 1.6 秒后放大镜自己收起来（要画那一次）
  const h3 = await pix(c); await X(c, () => { window.__party.x('tq').dirty = 1; }); await sleep(120); const h4 = await pix(c);
  say(kind + ': the zoom glass closes by itself after the finger lifts (no stale picture)', h3 === h4 && (await X(c, () => !window.__party.x('tq').loupe)));
  // 力度条：拉的时候球杆跟着退
  const pb = await X(c, () => { const b = document.querySelector('#tqPow').getBoundingClientRect(); return [b.left + b.width / 2, b.top + 16, b.height]; });
  await countOn(c); await c.page.mouse.move(pb[0], pb[1]); await c.page.mouse.down(); for (let i = 1; i <= 6; i++) { await c.page.mouse.move(pb[0], pb[1] + pb[2] * 0.03 * i); await sleep(34); }
  n = await count(c); say(kind + ': pulling the power strip redraws the cue stick', n >= 5, n + ' draws');
  await c.page.mouse.move(pb[0], pb[1]); await sleep(60); await c.page.mouse.up(); await sleep(300);
  await c.page.close();
}

async function tetris() {
  console.log('── tetris ──'); const c = await client('方块'); await startGame(c, 'tetris'); await sleep(3500); await until(() => X(c, () => { const t = window.__party.x('tt'); return t && t.y >= 1; }));
  const cntOn = () => X(c, () => { const x = window.__party.x('tt').canvas.getContext('2d'); if (!x.__n) { x.__n = { n: 0 }; const o = x.setTransform.bind(x); x.setTransform = (...a) => { x.__n.n++; return o(...a); }; } x.__n.n = 0; }), cnt = () => X(c, () => window.__party.x('tt').canvas.getContext('2d').__n.n);
  const shot = () => X(c, () => { const P = window.__party, t = P.x('tt'), G = P.state().g, el = 1, h = () => { const d = t.canvas.getContext('2d').getImageData(0, 0, t.canvas.width, t.canvas.height).data; let q = 0; for (let i = 0; i < d.length; i += 4) q = (q * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0; return q; }; const a = h(); t.sig = null; P.x('ttDraw')(G, el); return [a, h()]; });
  await cntOn(); await sleep(3000); let n = await cnt(); say('tetris: a falling piece is redrawn only when it moves (was about 180 in 3 s)', n >= 2 && n <= 12, n + ' draws in 3 s');
  let s = await shot(); say('tetris: the screen is identical to a fresh full redraw', s[0] === s[1], s.join(' / '));
  await cntOn(); const x0 = await X(c, () => window.__party.x('tt').x); await X(c, () => window.__party.x('ttMove')(-1)); await sleep(150); n = await cnt(); s = await shot(); say('tetris: moving a piece shows at once', n >= 1 && s[0] === s[1] && (await X(c, () => window.__party.x('tt').x)) === x0 - 1, n + ' draws');
  await X(c, () => window.__party.x('ttDrop')(true)); await sleep(150); s = await shot(); say('tetris: dropping and locking a piece shows', s[0] === s[1]);
  await c.page.setViewportSize({ width: 844, height: 390 }); await sleep(500); s = await shot(); say('tetris: turning the phone redraws', s[0] === s[1]); await c.page.close();
}

(async () => {
  await boot({});
  if (run('tetris')) await tetris();
  if (run('pool')) { await pool('pool8'); await pool('snooker'); }
  if (run('fps')) await require('./t_idle_fps')({ client, sleep, say, X, startGame });
  const errs = await done();
  console.log('ERRORS', JSON.stringify(errs)); console.log(fails || errs.length ? `BAD ${fails}` : 'ALL OK'); process.exit(fails || errs.length ? 1 : 0);
})();
