// 🛋️ 搬家总动员（2026-12-23 加）：1–8 人一起把屋子搬空，大东西两个人抬。
// 第一部分（不开浏览器）= test/t_movers_sim.js：每一关 1 / 2 / 4 / 6 / 8 个人都搬得完、隔着延迟也搬得完、房主走了、中途进来、规则、投票。
// 第二部分（浏览器）：一个人（真的按按钮：摇杆、抓、放、按住丢、喊话、⋯ 重来 / 跳过）、按钮不挡 HUD（直 390×760、横 844×390、760×360）、
//                    成绩卡、总成绩 + 今晚积分、3 部手机隔着延迟（一起抬、看到同一个东西在同一个地方、搬完）、房主走了、中途进来、✈️ 离线。
const { boot, client, sleep, done, pick } = require('./lib');
const { spawnSync } = require('child_process'), path = require('path'), quick = process.argv.includes('quick');
const X = (c, f, a) => c.ev(f, a);
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const until = async (f, ms = 3000, step = 60) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const G = c => X(c, () => { const P = window.__party, st = P.state(), h = P.x('mvr'); if (st.game !== 'movers' || st.phase !== 'play' || !h || !h.L) return null; const g = st.g, p = h.p[P.me.id], c = h.cl[P.me.id]; return { lv: g.lv, ph: g.ph, rn: g.rn || 0, n: g.ids.length, ids: g.ids, res: g.res, t: h.t, local: h.local, r3: !!h.r3, no3d: h.no3d, inG: h.inG, me: p ? { x: p.x, z: p.z, a: p.a } : null, hold: c && c.i >= 0 ? h.it[c.i].k : '', ld: h.it.filter(o => o.st === 4).length, tot: h.it.length }; });
const start = async (h, lv, fill = 3) => { await X(h, () => window.__party.lobby.pickGame('movers')); await sleep(250); await X(h, ([lv, fill]) => window.__party.save(st => { st.opts = st.opts || {}; st.opts.movers = { lv, fill }; }), [lv, fill]); await sleep(250); await X(h, () => window.__party.lobby.start()); return until(() => G(h), 9000); };
const auto = (c, sp = 1) => X(c, sp => { const h = window.__party.x('mvr'); h.auto = 1; h.speed = sp; }, sp);
const go = c => until(async () => { const g = await G(c); return g && g.t > 0 ? g : null; }, 25000); // 电脑忙的时候软件画图一格要半秒，倒数会走得慢
const hud = c => X(c, () => {
  const bad = [], hit = (a, b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1, vis = e => e && e.offsetParent && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const rect = (n, e) => { const r = e.getBoundingClientRect(); return { n, x: r.left, y: r.top, w: r.width, h: r.height }; };
  const tb = document.querySelector('#mvrToss'), had = tb && tb.classList.contains('on'); if (tb) tb.classList.add('on'); // 丢的按钮也要量
  const btn = [...['#mvrJoy', '#mvrGrab', '#mvrToss', '.mvr-hr button'].map(q => [q, document.querySelector(q)]), ...[...document.querySelectorAll('#mvrShout button')].map((e, i) => ['shout' + i, e])].filter(([, e]) => vis(e)).map(([n, e]) => rect(n, e));
  const box = ['.mvr-hl', '#mvrN', '#mvrT', '#mvrB', '#mvrMeter', '.mvr-intro', '.mvr-toast', '.stage .top'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e) && e.getBoundingClientRect().height > 2).map(([n, e]) => rect(n, e)); if (tb && !had) tb.classList.remove('on');
  btn.forEach((b, i) => { if (b.x < 0 || b.y < 0 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) bad.push(b.n + ' off screen'); if (b.w < 34 || b.h < 32) bad.push(b.n + ' too small'); for (const o of box) if (hit(b, o)) bad.push(b.n + ' on ' + o.n); btn.slice(i + 1).forEach(o => { if (hit(b, o)) bad.push(b.n + ' on ' + o.n); }); });
  box.forEach((b, i) => { if (b.x < -1 || b.x + b.w > innerWidth + 1) bad.push(b.n + ' off screen'); box.slice(i + 1).forEach(o => { if (hit(b, o)) bad.push(b.n + ' on ' + o.n); }); });
  return { bad, btn: btn.length, box: box.length };
});
const center = (c, q) => X(c, q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q);
const press = async (c, q, ms = 60) => { const [x, y] = await center(c, q); await c.page.mouse.move(x, y); await c.page.mouse.down(); await sleep(ms); await c.page.mouse.up(); await sleep(60); };

(async () => {
  if (!quick) { const sim = spawnSync(process.execPath, [path.join(__dirname, 't_movers_sim.js')], { encoding: 'utf8' }); process.stdout.write(sim.stdout || ''); if (sim.stderr) process.stdout.write(sim.stderr); say('simulation part passed', sim.status === 0); }
  await boot({ lat: 40 });
  // ── 一个人 ──
  const s = await client('阿明'); let g = await start(s, 1);
  say('solo: starts with 2 computer teammates, no network', !!g && g.n === 3 && g.local === true && g.ph === 'play', g && g.n);
  let h = await hud(s); say('portrait, intro card on: nothing overlaps', h.bad.length === 0 && h.btn >= 8, JSON.stringify(h)); g = await go(s); say('the level starts', !!g);
  say('3D or the flat view is running', !!(await until(async () => { const q = await G(s); return q.r3 || q.no3d; }, 9000)), JSON.stringify({ r3: (await G(s)).r3 }));
  await X(s, () => { const h = window.__party.x('mvr'); h.botsOff = 1; h.L.tl = 9999; });
  // 摇杆
  let a = (await G(s)).me; const [jx, jy] = await center(s, '#mvrJoy'); await s.page.mouse.move(jx, jy); await s.page.mouse.down(); await s.page.mouse.move(jx + 50, jy, { steps: 3 }); await sleep(400); await s.page.mouse.up(); await sleep(100);
  let b = (await G(s)).me; say('drag the stick right: walks right', b.x > a.x + 0.5, (b.x - a.x).toFixed(2)); await sleep(300); const b2 = (await G(s)).me; say('let go: stops', Math.abs(b2.x - b.x) < 0.5);
  await s.page.keyboard.down('w'); await sleep(300); await s.page.keyboard.up('w'); say('keyboard W walks up', (await G(s)).me.z < b2.z - 0.3);
  // 抓小东西、丢
  const near = k => X(s, k => { const P = window.__party, h = P.x('mvr'), o = h.it.find(o => o.k === k && o.st === 0), p = h.me; if (!o) return 0; const K = P.x('MVR_K')[k], q = K.big ? P.x('mvrSpot')(o, 0) : { x: o.x, z: o.z + 0.5 }; p.x = q.x; p.z = q.z; p.a = Math.atan2(o.z - p.z, o.x - p.x); return 1; }, k);
  await near('teddy') || await near('box'); await sleep(150); await press(s, '#mvrGrab'); g = await G(s); say('tap ✊ next to a small thing: I hold it', !!g.hold, g.hold);
  say('the throw button appears', await X(s, () => document.querySelector('#mvrToss').classList.contains('on'))); await sleep(120); await press(s, '#mvrToss', 500);
  const fl = await until(() => X(s, () => { const h = window.__party.x('mvr'); return h.it.some(o => o.st === 3 || (o.st === 0 && o.mvd)) && h.cl[window.__party.me.id].i < 0; }), 1200, 20); say('hold 🎯 and release: it flies', !!fl);
  // 大东西：一个人拖得动、有人帮快很多
  await near('sofa'); await sleep(150); await press(s, '#mvrGrab'); g = await G(s); say('tap ✊ at the end of the sofa: I hold it', g.hold === 'sofa', g.hold); const so = () => X(s, () => { const o = window.__party.x('mvr').it.find(o => o.k === 'sofa'); return [o.x, o.z, o.by.length]; });
  const s0 = await so(); await s.page.keyboard.down('s'); await sleep(900); await s.page.keyboard.up('s'); const s1 = await so(), solo = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]); say('alone: heavy but it moves', solo > 0.25, solo.toFixed(2));
  await X(s, () => { window.__party.x('mvr').botsOff = 0; }); await X(s, () => [...document.querySelectorAll('#mvrShout button')].find(e => /帮我/.test(e.textContent)).click()); say('shout shows a bubble on me', await X(s, () => { const P = window.__party; return /帮我/.test((P.x('mvr').say[P.me.id] || {}).s || ''); }));
  say('a computer comes and grabs the other end', !!(await until(async () => (await so())[2] >= 2, 9000)), (await so())[2]); await s.shot('movers_1_carry'); await press(s, '#mvrGrab'); say('tap again: I let go', (await G(s)).hold === '');
  // ⋯ 菜单
  await s.page.click('.mvr-hr button'); await sleep(120); await s.page.click('#mvrRe'); g = await until(async () => { const q = await G(s); return q && q.rn === 1 && q.t < 1 ? q : null; }, 3000); say('⋯ restart: everything is back', !!g && g.ld === 0);
  await s.page.click('.mvr-hr button'); await sleep(120); await s.page.click('#mvrSkip'); g = await until(async () => { const q = await G(s); return q && q.lv === 1 ? q : null; }, 3000); say('⋯ skip: level 2, level 1 marked skipped', !!g && g.res[0].skip === 1);
  // 每一关、三种大小都量
  for (const lv of [2, 5, 6, 8]) { await X(s, lv => window.__party.x('mvrSave')(st => { const g = st.g; g.lv = lv - 1; g.ph = 'play'; g.rn = (g.rn || 0) + 1; }), lv); await until(async () => { const q = await G(s); return q && q.lv === lv - 1; }, 3000); for (const [w, hh] of [[390, 760], [844, 390], [760, 360], [360, 640]]) { await s.page.setViewportSize({ width: w, height: hh }); await sleep(350); h = await hud(s); say(`level ${lv} at ${w}x${hh}: nothing overlaps`, h.bad.length === 0 && h.btn >= 8, JSON.stringify(h.bad)); } await go(s); await sleep(200); h = await hud(s); say(`level ${lv} while playing: nothing overlaps`, h.bad.length === 0, JSON.stringify(h.bad)); }
  await s.page.setViewportSize({ width: 390, height: 760 });
  // 自动玩到最后
  await X(s, () => window.__party.x('mvrSave')(st => { const g = st.g; g.lv = 6; g.ph = 'play'; g.rn++; })); await sleep(500); await auto(s, 8);
  g = await until(async () => { const q = await G(s); return q && q.ph === 'clear' ? q : null; }, 60000, 200); say('level 7 clears', !!g && g.res[6].all === 1, g && JSON.stringify(g.res[6])); await sleep(900);
  for (const [w, hh] of [[844, 390], [390, 760]]) { await s.page.setViewportSize({ width: w, height: hh }); await sleep(300); const c = await X(s, () => { const r = document.querySelector('#mvrClear').getBoundingClientRect(), n = document.querySelector('#mvrNext').getBoundingClientRect(); return n.bottom <= innerHeight + 1 && r.top >= 0 && r.left >= 0 && r.right <= innerWidth + 1; }); say(`result card fits ${w}x${hh}, next button visible`, c); }
  await s.shot('movers_2_clear'); await s.page.click('#mvrNext'); await until(async () => { const q = await G(s); return q && q.lv === 7; }, 3000); await auto(s, 8);
  g = await until(async () => { const q = await G(s); return q && q.ph === 'clear' ? q : null; }, 60000, 200); say('level 8 clears', !!g && g.res[7].all === 1); await sleep(300); await s.page.click('#mvrNext'); g = await until(async () => { const q = await G(s); return q && q.ph === 'over' ? q : null; }, 4000); await sleep(500);
  const card = await X(s, () => (document.querySelector('#mvrOver') || {}).textContent || ''); say('final card with stars', !!g && /⭐/.test(card), card.slice(0, 50)); const st = await s.st(), my = await X(s, () => window.__party.me.id); say('tonight points for the human', (st.night || {})[my] >= 2, JSON.stringify(st.night)); await s.shot('movers_3_over');
  await s.page.click('#mvrAgain'); say('play again works', !!(await until(async () => { const q = await G(s); return q && q.ph === 'play'; }, 5000))); await X(s, () => window.__party.lobby.toLobby()); await sleep(400); say('leaving frees the 3D', await X(s, () => !window.__party.x('mvr'))); await s.page.close();

  // ── 3 部手机，隔着延迟 ──
  const p1 = await client('房主'), code = (await p1.st()).code, p2 = await client('小美', { room: code }), p3 = await client('阿强', { room: code }), P = [p1, p2, p3]; await until(async () => (await p1.st()).players.length === 3, 6000); for (const c of P) await X(c, () => { window.__wkQ = 'low'; }); // 跟 t_hide 一样固定低画质：GitHub 没有显卡，玩十几秒就自动降画质、全部材质重编一次（停 2 到 5 秒），刚好撞到下面抬沙发
  g = await start(p1, 1, 1); for (const c of [p2, p3]) await until(() => G(c), 9000); const g2 = await G(p2); say('3 phones: 3 people, no computers', g.n === 3 && g2 && g2.n === 3 && g.local === false); for (const c of P) await go(c); for (const c of P) await until(async () => { const q = await G(c); return q && (q.r3 || q.no3d); }, 25000); // 3D 是一格做一点的：三台都换好 3D 才开始量
  await X(p1, () => { window.__party.x('mvr').L.tl = 9999; });
  // 房主和 p2 各抓一头，一起往下走 → 三部手机看到同一个地方
  const put = (c, hd) => X(c, hd => { const P = window.__party, h = P.x('mvr'), o = h.it.find(o => o.k === 'sofa'), q = P.x('mvrSpot')(o, hd); h.me.x = q.x; h.me.z = q.z; h.me.vx = h.me.vz = 0; }, hd); await put(p1, 0); await put(p2, 1); await sleep(900); await p1.page.keyboard.press(' '); await p2.page.keyboard.press(' ');
  const by = c => X(c, () => { const o = window.__party.x('mvr').it.find(o => o.k === 'sofa'); return [o.by.length, o.x, o.z, o.a]; }); say('two phones hold the sofa, all 3 agree', !!(await until(async () => (await Promise.all(P.map(by))).every(v => v[0] === 2), 5000)), JSON.stringify(await Promise.all(P.map(by))));
  const f0 = await by(p1); await Promise.all([p1.page.keyboard.down('s'), p2.page.keyboard.down('s')]); await sleep(1300); await Promise.all([p1.page.keyboard.up('s'), p2.page.keyboard.up('s')]); await sleep(1200);
  let E, sp; const same = async () => { E = await Promise.all(P.map(by)); sp = Math.max(...E.map(v => Math.hypot(v[1] - E[0][1], v[2] - E[0][2]))); return sp < 0.25; }; // 最多等 4 秒：连续两次都在同一个地方才算
  await until(async () => (await same()) && (await sleep(250), await same()), 4000, 200);
  say('they carry it together', Math.hypot(E[0][1] - f0[1], E[0][2] - f0[2]) > 0.8, Math.hypot(E[0][1] - f0[1], E[0][2] - f0[2]).toFixed(2)); say('after stopping, all phones show it in the same place', sp < 0.25, sp.toFixed(2)); await p3.shot('movers_4_p3');
  await X(p3, () => window.__party.x('mvrShout')('慢！')); say('a guest shout is seen by the host', !!(await until(async () => X(p1, id => /慢/.test((window.__party.x('mvr').say[id] || {}).s || ''), await X(p3, () => window.__party.me.id)), 2500)));
  for (const c of P) await auto(c); g = null; for (const T0 = Date.now(); Date.now() - T0 < 330000;) { const q = await G(p3), hq = await G(p1); if (q && q.ph === 'clear') { g = q; break; } if (hq && hq.t > 100) break; await sleep(300); } /* 照游戏里的时间等（100 秒还没搬完 = 真的卡住）：慢的测试机一秒只画两格，真的 110 秒里游戏只走 31 秒 */ say('3 phones with latency: level 1 finished', !!g && g.res[0].all === 1, g ? JSON.stringify(g.res[0]) : JSON.stringify(await G(p1)));
  await sleep(400); await p1.page.click('#mvrNext'); say('host presses next: a guest is on level 2', !!(await until(async () => { const q = await G(p3); return q && q.lv === 1 && q.ph === 'play'; }, 5000))); for (const c of P) await auto(c); await go(p2);
  const p4 = await client('迟到', { room: code }), g4 = await until(() => G(p4), 9000); await sleep(1500); say('late joiner watches, no controls', !!g4 && g4.inG === false && !(await p4.has('#mvrGrab')) && (await G(p4)).tot > 5);
  await p1.page.close(); await sleep(700); await X(p2, () => window.__party.lobby.takeover()); await sleep(600); for (const c of [p2, p3]) await auto(c);
  g = await until(async () => { const q = await G(p2); return q && q.ph === 'clear' ? q : null; }, 170000, 400); say('host left: the others still finish level 2', !!g && g.res[1].all === 1, g ? JSON.stringify(g.res[1]) : JSON.stringify(await G(p2)));
  await sleep(500); await p2.page.click('#mvrNext'); say('late joiner plays from the next level', !!(await until(async () => { const q = await G(p4); return q && q.lv === 2 && q.inG; }, 7000)) && !!(await until(() => p4.has('#mvrGrab'), 2000)));
  for (const c of [p2, p3, p4]) await c.page.close();

  // ── ✈️ 离线 ──
  const o = await client('离线的人'); await X(o, () => window.__party.x('home')()); await sleep(400); const reqs = []; await o.page.route('**/*', r => { const q = r.request(), t = q.resourceType(); if (['document', 'script', 'stylesheet', 'font', 'image'].includes(t)) return r.continue(); reqs.push(q.url()); return r.abort(); });
  await o.click('#offOn', 1500); await o.click('#offGo', 1500); reqs.length = 0; /* 离线的开关在「我」那页，那页会先读战绩：进了离线才开始数 */ await pick(o); const tiles = await X(o, () => [...document.querySelectorAll('#allTiles .gt')].map(t => t.dataset.game)); say('offline: in the list', tiles.includes('movers'));
  g = await start(o, 4); say('offline: me + 2 computers', !!g && g.n === 3 && g.local === true); await auto(o, 8); g = await until(async () => { const q = await G(o); return q && q.ph === 'clear' ? q : null; }, 60000, 250); say('offline: a level clears', !!g && g.res[3].all === 1); say('offline: no network at all', reqs.length === 0, reqs.slice(0, 3).join(' '));
  const errors = await done([]); console.log('ERRORS', JSON.stringify(errors)); say('no page errors', !errors || !errors.length); console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', e.stack); process.exit(1); });
