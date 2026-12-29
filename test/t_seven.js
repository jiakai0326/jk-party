// 💪🐤🎯🏹 拔河、飞飞鸟、射箭、手势射箭：真的打一场，直的 390×760 和横的 844×390 都拍，量每格画多久。node test/t_seven.js tug|flap|archery|bow [几个电脑]
const { boot, client, sleep, done } = require('./lib');
const K = process.argv[2] || 'tug', N = +process.argv[3] || 5;
const init = () => { const o = window.requestAnimationFrame.bind(window); window.__fr = { n: 0, ms: 0, mx: 0 }; window.requestAnimationFrame = cb => o(t => { const a = performance.now(); cb(t); const d = performance.now() - a, F = window.__fr; F.n++; F.ms += d; if (d > F.mx) F.mx = d; }); };
let bad = 0; const say = (n, ok, v = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + n, v); };
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await f(); if (v) return v; await sleep(120); } return null; };
(async () => {
  await boot({ lat: 20 }); const a = await client('阿明', { init }), code = (await a.st()).code, b = await client('小美', { room: code, init }); await sleep(400);
  const P = async c => { await c.page.setViewportSize({ width: 390, height: 760 }); await sleep(350); }, L = async c => { await c.page.setViewportSize({ width: 844, height: 390 }); await sleep(450); };
  const both = async (c, n) => { await c.shot(`sv_${K}_${n}_p`); await L(c); await c.shot(`sv_${K}_${n}_l`); await P(c); };
  const fr = async (c, n) => { const f = await c.ev(() => { const F = { ...window.__fr }; Object.assign(window.__fr, { n: 0, ms: 0, mx: 0 }); return F; }); console.log('FRAME', K, n, 'n=' + f.n, 'avg=' + (f.ms / Math.max(1, f.n)).toFixed(3) + 'ms', 'max=' + f.mx.toFixed(1)); return f; };
  const el = v => a.ev(v => (performance.now() - eval(`window.__party.x('${v}')`).local) / 1000, v);
  for (let i = 0; i < N; i++) { await a.ev(() => window.__party.lobby.bot()); await sleep(120); }
  await a.ev(k => window.__party.lobby.pickGame(k), K); await sleep(300); await a.ev(() => window.__party.lobby.start()); await until(async () => (await b.st()).phase === 'play'); await sleep(1300); await a.shot(`sv_${K}_0count_p`);
  if (K === 'tug') {
    const tap = (c, n) => c.ev(async n => { for (let i = 0; i < n; i++) { const b = document.querySelector('#tgTap'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 110)); } }, n);
    await until(async () => await el('tg') > 0.2); await fr(a, 'wait'); await Promise.all([tap(a, 30), tap(b, 30)]); await fr(a, 'play'); await both(a, '1mid'); await b.shot('sv_tug_1midb_p'); await Promise.all([tap(a, 60), tap(b, 40)]); await both(a, '2late');
    await a.ev(() => window.__party.save(st => { if (st.g.ph === 'run') st.g.dur = 0.5; })); 
  } else if (K === 'flap') {
    const fly = async (c, s) => c.ev(async s => { const X = window.__party.x, t0 = performance.now(); while (performance.now() - t0 < s * 1000) { const f = X('fl'), F = X('FL'); if (f && f.me && f.me.alive && performance.now() > f.local) { const x = F.x((performance.now() - f.local) / 1000), p = f.pipes[Math.max(0, Math.floor((x - F.R - F.FIRST - F.PW) / F.GAPX) + 1)]; if (f.me.y > p.c + 16 && f.me.vy > -120) X('flFlap')(); } await new Promise(r => setTimeout(r, 12)); } }, s);
    await until(async () => await el('fl') > -0.3); await Promise.all([fly(a, 6), fly(b, 5)]); await fr(a, 'fly'); await Promise.all([a.shot('sv_flap_1mid_p'), fly(a, 1.2)]); await a.page.setViewportSize({ width: 844, height: 390 }); await fly(a, 1.5); await Promise.all([a.shot('sv_flap_1mid_l'), fly(a, 1)]); await a.page.setViewportSize({ width: 390, height: 760 });
    await b.shot('sv_flap_2dead_p'); await fly(a, 3); await a.shot('sv_flap_2late_p'); await sleep(2500); await a.shot('sv_flap_3me_dead_p'); await until(async () => (await a.st()).g.ph === 'done', 60000);
  } else if (K === 'archery') {
    const shoot = (c, n) => c.ev(async n => { const cv = document.querySelector('#azcv canvas'), tap = () => { const r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1, clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.7 })); cv.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); }, X = window.__party.x; let t0 = performance.now();
      while (n > 0 && performance.now() - t0 < 30000) { const s = X('az').s; if (s.over) break; if (s.ph === 'x' && Math.abs(s.ax - (s.tx || 180)) < 16) { tap(); await new Promise(r => setTimeout(r, 60)); } else if (s.ph === 'y' && Math.abs(s.ay - 230) < 16) { tap(); n--; await new Promise(r => setTimeout(r, 700)); } await new Promise(r => setTimeout(r, 8)); } }, n);
    await until(async () => await el('az') > 0.1); await sleep(700); await a.shot('sv_archery_1aim_p'); await fr(a, 'aim'); await shoot(a, 1); await a.shot('sv_archery_1hit_p'); await shoot(a, 2); await fr(a, 'shoot'); await both(a, '2mid'); await shoot(a, 9); await sleep(500); await a.shot('sv_archery_3wait_p'); await shoot(b, 9);
  } else {
    const X1 = "window.__party.x('bw')"; await sleep(2600); const cb = await a.page.locator('#bwcv canvas:not(.bw3d)').boundingBox(), cx = cb.x + cb.width / 2, cy = cb.y + cb.height / 2;
    const drag = async (c, up) => { await c.page.mouse.move(cx, cy); await c.page.mouse.down(); for (let k = 1; k <= 6; k++) { await c.page.mouse.move(cx, cy + cb.height * 0.055 * k); await sleep(40); } if (up) await c.page.mouse.up(); };
    await fr(a, 'wait'); await drag(a); await sleep(500); await a.shot('sv_bow_1draw_p'); await a.page.mouse.up(); await sleep(250); await a.shot('sv_bow_1fly_p'); await sleep(900); await a.shot('sv_bow_1hit_p'); await sleep(900); await drag(a, 1); await sleep(1900); await fr(a, 'shoot'); await both(a, '2mid'); await sleep(300); await drag(a, 1); await sleep(1900); await drag(a, 1); await sleep(1800); await a.shot('sv_bow_3wait_p');
    await a.ev(() => window.__party.save(st => { const g = st.g; if (g.ph !== 'play') return false; for (const id of g.ids) { const s = g.sc[id] = g.sc[id] || []; while (s.length < 4) s.push(5 + (id.charCodeAt(4) % 5)); } })); await until(async () => (await a.st()).g.ph === 'round'); await sleep(900); await both(a, '4round');
    for (let r = 0; r < 2; r++) { if ((await a.st()).g.ph === 'over') break; await until(async () => (await a.st()).g.ph === 'play'); await sleep(500); await a.ev(() => window.__party.save(st => { const g = st.g; if (g.ph !== 'play') return false; g.ids.forEach((id, i) => { const s = g.sc[id] = g.sc[id] || []; while (s.length < 4) s.push(i ? 6 : 9); }); })); await until(async () => (await a.st()).g.ph !== 'play'); }
  }
  say('结束', !!(await until(async () => ['done', 'over'].includes((await a.st()).g.ph), 60000))); await sleep(1500); await both(a, '9end');
  const E = await done([a, b]); say('没有报错', !E.length, JSON.stringify(E.slice(0, 5))); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack); process.exit(1); });
