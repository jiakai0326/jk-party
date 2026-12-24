// node test/t_hook_ui.js [lobby | play | off]（不写 = 全部）
// 🪝 勾勾乐画面（2026-12-24）：准备按钮不用滑、全部人准备才 3 2 1、人物用外面选的、领先的人有徽章、手指滑屏幕看别处
const { boot, client, sleep, done } = require('./lib');
const PART = process.argv[2], part = p => !PART || PART === p; let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
const until = async (f, ms = 12000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(60); } return v; };
const seen = (c, q) => c.ev(q => { const e = document.querySelector(q); if (!e) return 'missing'; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1 && r.height >= 30 && (t === e || e.contains(t)) ? 'ok' : JSON.stringify([Math.round(r.top), Math.round(r.bottom), innerHeight, t && t.className]); }, q);
const SZ = [[390, 760], [360, 600], [320, 568], [844, 390], [667, 331]], size = (c, [w, h]) => c.page.setViewportSize({ width: w, height: h });
const G = c => c.ev(() => window.__party.state().g), el = c => c.ev(() => window.__party.x('gouEl')(window.__party.x('gouG')()));
(async () => {
  await boot({ lat: 40 }); const h = await client('Jia Kai'), code = (await h.st()).code, a = await client('小明', { room: code }), b = await client('阿强', { room: code }); await sleep(900); let g;
  const ids = []; for (const c of [h, a, b]) { ids.push(await c.ev(() => window.__party.me.id)); await c.ev(() => { window.__party.x('GOU').PICK_T = 300; }); }
  // 1 大厅的准备单：不用滑就按得到（房主的「直接开始」也是）
  if (part('lobby')) for (const g of ['hook', 'tug']) { await h.ev(g => window.__party.lobby.pickGame(g), g); await sleep(300); await h.ev(() => window.__party.lobby.ready()); await until(() => a.has('#rdyOk')); await sleep(350);
    for (const z of SZ) { await size(a, z); await size(h, z); await sleep(120); const r = [await seen(a, '#rdyOk'), await seen(h, '#rdyGo')]; say(`1 ${g} ready button without scrolling ${z}`, r.every(x => x === 'ok'), r.every(x => x === 'ok') ? '' : r.join(' ')); if (g === 'hook' && (z[0] === 360 || z[0] === 844)) { await a.shot('ui_ready_' + z[0]); await h.shot('ui_ready_host_' + z[0]); } }
    if (g === 'tug') { await h.ev(() => window.__party.lobby.rdyCancel()); await sleep(300); } else { await h.ev(() => window.__party.lobby.rdyCancel()); await sleep(300); } }
  if (part('play')) {
  // 2 进去：人物是外面选的，按钮看得到，不用选就能准备
  await h.ev(() => window.__party.lobby.pickGame('hook')); await h.ev(() => { window.__party.lobby.opt('hook', 'map', 'plaza'); }); await sleep(300); await h.ev(() => window.__party.lobby.start()); await until(() => a.has('#gouGo')); await sleep(900);
  for (const z of SZ) { for (const c of [h, a]) await size(c, z); await sleep(200); const r = [await seen(a, '#gouGo'), await seen(a, '[data-gouhero="yan"]'), await seen(a, '[data-gouhero="yue"]')]; say(`2 in-game ready button without scrolling ${z}`, r.every(x => x === 'ok'), r.every(x => x === 'ok') ? '' : r.join(' ')); if (z[0] === 390 || z[0] === 844 || z[0] === 320) { await sleep(500); await a.shot('ui_pick_' + z[0]); } }
  for (const c of [h, a, b]) await size(c, SZ[0]);
  await h.click('#gouGo', 200); await a.click('[data-gouhero="tie"]', 300); await a.click('#gouGo', 1500); g = await G(h); say('2 two of three ready: still waiting', g.ph === 'pick' && g.picked[ids[0]] && g.picked[ids[1]] && !g.picked[ids[2]]); await h.shot('ui_wait_390');
  say('2 host can start without the slow one', (await seen(h, '#gouNow')) === 'ok' && !(await a.has('#gouNow')));
  await b.click('#gouGo', 50); await until(async () => (await G(h)).ph === 'play'); const e0 = await el(h); say('2 all ready: 3 2 1 first', e0 < -1.5, e0.toFixed(1)); await sleep(500); await h.shot('ui_321'); g = await G(h); say('2 gear kept', g.hero[ids[1]] === 'tie'); await until(async () => (await el(h)) > 0.2);
  // 3 领先徽章
  await h.ev(() => { window.__party.x('GOU').R_TIME = 900; }); await a.ev(() => { window.__party.x('GOU').R_TIME = 900; });
  const ko = async o => { await h.ev(o => window.__party.save(st => { st.g.ko = o; }), o); await until(async () => JSON.stringify((await G(a)).ko) === JSON.stringify(o)); await sleep(500); return [await h.ev(() => window.__party.x('gou').lead), await a.ev(() => window.__party.x('gou').lead)]; };
  say('3 nobody has a knock-out: no badge', !(await h.ev(() => window.__party.x('gou').lead))); let l = await ko({ [ids[1]]: 2, [ids[0]]: 1 }); say('3 most knock-outs leads on both phones', l[0] === ids[1] && l[1] === ids[1]);
  await h.ev(([x]) => { const p = window.__party.x('gou'); Object.assign(p.me, { x: 640, y: 560, inv: 0 }); }, [0]); await a.ev(() => { Object.assign(window.__party.x('gou').me, { x: 760, y: 560, inv: 0 }); }); await sleep(900); await h.shot('ui_badge_390'); await a.shot('ui_badge_me_390'); for (const c of [h, a]) await size(c, SZ[3]); await sleep(900); await h.shot('ui_badge_844'); await a.shot('ui_badge_me_844'); for (const c of [h, a]) await size(c, SZ[0]); await sleep(500);
  l = await ko({ [ids[1]]: 2, [ids[0]]: 2 }); say('3 a tie: no badge', !l[0] && !l[1]);
  // 4 手指滑屏幕（真的触控）；同时摇杆照样走
  for (const z of [SZ[0], SZ[3]]) { await size(h, z); await sleep(600); const T = await h.page.context().newCDPSession(h.page), W = z[0], H = z[1], P = (x, y, id) => ({ x, y, id }), touch = (type, pts) => T.send('Input.dispatchTouchEvent', { type, touchPoints: pts }), cam = () => h.ev(() => { const g = window.__party.x('gou'); return { x: g.cam.x, y: g.cam.y, sx: g.P(700, 550, 0).x, sy: g.P(700, 550, 0).y, me: [g.me.x, g.me.y], out: g.me.out }; });
    await h.ev(() => Object.assign(window.__party.x('gou').me, { x: 700, y: 550, hp: 100, stun: 0, inv: 99 })); await sleep(900); const c0 = await cam(), cx = W / 2, cy = H * 0.45;
    await touch('touchStart', [P(cx, cy, 1)]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [P(cx - i * 10, cy - i * 6, 1)]); await sleep(16); } await sleep(450); const c1 = await cam(); if (W === 390) await h.shot('ui_swipe_390'); say(`4 swipe left and up: the ground follows the finger ${z}`, c1.sx < c0.sx - 40 && c1.sy < c0.sy - 20, `${Math.round(c1.sx - c0.sx)},${Math.round(c1.sy - c0.sy)}`); say('4 my character did not walk', Math.hypot(c1.me[0] - c0.me[0], c1.me[1] - c0.me[1]) < 2);
    const j = await h.page.locator('#gouJoy').boundingBox(), jx = j.x + j.width / 2, jy = j.y + j.height / 2; await touch('touchStart', [P(cx - 80, cy - 48, 1), P(jx, jy, 2)]); await touch('touchMove', [P(cx - 80, cy - 48, 1), P(jx + 30, jy, 2)]); await until(async () => { const c = await cam(); return Math.hypot(c.me[0] - c1.me[0], c.me[1] - c1.me[1]) > 30; }, 4000); const c2 = await cam(); say('4 joystick works while the other finger holds the view', Math.hypot(c2.me[0] - c1.me[0], c2.me[1] - c1.me[1]) > 30); await touch('touchEnd', []);
    await sleep(1600); const c3 = await h.ev(() => { const g = window.__party.x('gou'); return Math.hypot(g.pan.x, g.pan.y); }); say('4 let go: view comes back', c3 < 3, c3.toFixed(1)); say('4 page did not scroll', await h.ev(() => scrollY === 0)); }
  }
  if (part('off')) {
  // 5 不在线的人不会卡住大家；上次的钩子样子记得
  await h.ev(() => { if (window.__party.state().phase !== 'lobby') window.__party.lobby.toLobby(); }); await sleep(700); await size(h, SZ[0]); await a.ev(() => localStorage.setItem(Object.keys(localStorage).find(k => k.endsWith('pg.pid')).replace('pg.pid', 'pg.gouGear'), '"tie"')); await b.page.context().close(); await until(async () => !(await h.ev(i => window.__party.x('isOn')(i), ids[2])), 60000); await h.ev(() => window.__party.save(st => { const G0 = st; G0.game = 'hook'; })); await h.ev(() => window.__party.lobby.start()); await until(() => a.has('#gouGo')); const gear = () => h.ev(i => window.__party.x('gouHero')(window.__party.state().g, i), ids[1]); await until(async () => (await gear()) === 'tie', 5000); say('5 last gear is remembered', (await gear()) === 'tie', [await gear(), await a.ev(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /gear|pid/i.test(k))))].join(' '));
  await h.ev(i => window.__party.save(st => { if (!st.g.ids.includes(i)) st.g.ids.push(i); }), ids[2]); await sleep(400); await h.click('#gouGo', 100); await a.click('#gouGo', 100); await until(async () => (await G(h)).ph === 'play', 6000); say('5 someone offline does not block the start', (await G(h)).ph === 'play');
  }
  console.log('BAD', bad, 'ERRORS', JSON.stringify(await done([])));
})().catch(e => { console.error('ERR', e); process.exit(1); });
