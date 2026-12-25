// 📏 平面（2D）游戏量一次：在 120 Hz 的手机上一秒跑几格、没人碰的时候一秒重画几次（2026-12-25 加）
//   用假的 120 Hz 屏幕量（测试的浏览器只有 60）。node test/t_idle.js fps [游戏名…]   或   FPS_GAMES=snake,blast node test/t_idle.js fps
//   过关：每个平面游戏的循环一秒最多 66 格。「没人碰还一直画」只列出来（会动的游戏本来就要画）。
const fake120 = () => { let q = [], id = 0; window.__tick = 0; window.requestAnimationFrame = cb => { q.push([++id, cb]); return id; }; window.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); };
  setInterval(() => { const l = q, t = performance.now(); q = []; window.__tick++; for (const [, cb] of l) { try { cb(t); } catch (e) { console.error(e); } } }, 8); window.__gfxOn = 1; };
module.exports = async ({ client, sleep, say, X }) => {
  console.log('── 2D games on a 120 Hz screen ──');
  const c = await client('量格数', { init: fake120 });
  const all = await X(c, () => Object.keys(window.__party.x('GAMES')));
  const pick = (process.env.FPS_GAMES || '').split(',').filter(Boolean), skip = k => /^hook|^hide|^ndg$/.test(k);
  const list = (pick.length ? pick : all).filter(k => !skip(k)), rows = [];
  await X(c, () => window.__party.save(st => { for (let i = 1; i <= 3; i++) st.players.push({ id: 'bot' + i + 'x', name: '电脑 ' + i, chips: 100, bot: true }); }));
  await X(c, () => { // 数：每个循环一秒跑几次；每块画布一秒整块重画几次
    const M = (window.__m = { loops: new Map(), cv: new Map(), on: 0 }), P = CanvasRenderingContext2D.prototype;
    for (const k of ['clearRect', 'fillRect']) { const o = P[k]; P[k] = function (...a) { if (M.on) { const cv = this.canvas; if (cv && cv.isConnected && Math.abs(a[2] * a[3]) >= cv.width * cv.height * 0.5) { const r = M.cv.get(cv) || { clearRect: 0, fillRect: 0 }; r[k]++; M.cv.set(cv, r); } } return o.apply(this, a); }; } // 整块清掉 / 整块涂底 = 重画一次
    const w = window.requestAnimationFrame; window.requestAnimationFrame = cb => w(cb.__w || (cb.__w = Object.assign(t => { if (M.on) M.loops.set(cb, (M.loops.get(cb) || 0) + 1); return cb(t); }, {})));
  });
  for (const k of list) {
    const ok = await X(c, k => window.__party.save(st => { const G = window.__party.x('GAMES')[k]; st.game = k; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.res = null; const ids = st.players.map(p => p.id).slice(0, Math.min(st.players.length, G.max || 4)); st.g = G.start(st, ids) || st.g; }).then(r => r !== false, e => String(e)), k).catch(e => String(e));
    await sleep(2600);
    const r = await X(c, async () => { const M = window.__m; M.loops.clear(); M.cv.clear(); const t0 = performance.now(), k0 = window.__tick; M.on = 1; await new Promise(z => setTimeout(z, 2000)); M.on = 0; const s = (performance.now() - t0) / 1000;
      let gl = 0; try { gl = window.__party.x('GFX').rs.length; } catch {} const P = window.__party.state();
      return { hz: Math.round((window.__tick - k0) / s), loop: Math.round(Math.max(0, ...M.loops.values()) / s), loops: M.loops.size, draw: Math.round(Math.max(0, ...[...M.cv.values()].map(r => r.clearRect || r.fillRect)) / s), gl, ph: P && P.g && P.g.ph, in: P && P.phase }; });
    rows.push({ k, ...r, ok });
    console.log(`  ${k.padEnd(10)} screen ${String(r.hz).padStart(3)} Hz | loop ${String(r.loop).padStart(3)}/s | canvas redraw ${String(r.draw).padStart(3)}/s | ${r.gl ? '3D' : '2D'} ${ok === true ? '' : 'start: ' + ok} ${r.in !== 'play' ? '(not in play: ' + r.in + ')' : ''}`);
    await X(c, () => window.__party.save(st => { st.phase = 'lobby'; st.g = {}; })); await sleep(500);
  }
  const d2 = rows.filter(r => !r.gl && r.in === 'play'), busy = d2.filter(r => r.hz < 90), fast = d2.filter(r => r.hz >= 90 && r.loop > 66), seen = d2.filter(r => r.hz >= 90);
  say('fake 120 Hz screen really ran (else this PC was too busy to measure)', seen.length >= d2.length * 0.7, `${seen.length}/${d2.length} games measured; too busy for: ${busy.map(r => r.k).join(' ') || 'none'}`);
  say('no 2D game loop runs above 66 a second on a 120 Hz phone', fast.length === 0, fast.map(r => r.k + ' ' + r.loop).join(', ') || `highest ${Math.max(0, ...seen.map(r => r.loop))}`);
  const over = seen.filter(r => r.draw > 66); say('no 2D canvas is redrawn more than 66 times a second', over.length === 0, over.map(r => r.k + ' ' + r.draw).join(', '));
  console.log('  INFO draws all the time with nobody touching (≥ 20 redraws/s): ' + (seen.filter(r => r.draw >= 20).map(r => r.k + ' ' + r.draw).join(', ') || 'none'));
  console.log('  INFO quiet (< 5 redraws/s): ' + (seen.filter(r => r.draw < 5).map(r => r.k).join(' ') || 'none'));
};
