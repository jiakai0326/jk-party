// 🪢 绑在一起（2026-12-23 加）：2–8 人绑一条绳子合作闯 72 关（9 章），可以吞队友再吐出去；一个人玩 = 加 2 个电脑队友（不用网络）。
// 第一部分（不开浏览器）= test/t_bond_sim.js：每一关 1 / 2 / 6 / 8 个人都过得了、隔着延迟也过得了、真人按按钮、掉下去回存档点、投票、房主走了。
// 第二部分（浏览器）：一个人整局（真的按按钮：走、跳、吞、拖着瞄准吐、喊话、⋯ 重来 / 跳过）、按钮不挡 HUD（直 390×760、横 760×360）、
//                    成绩卡 + 今晚积分、3 部手机隔着延迟一起过关（别人的身体看得到、被吞看得到）、房主走了、中途进来的人、✈️ 离线。
const { boot, client, sleep, done, pick } = require('./lib');
const { spawnSync } = require('child_process'), path = require('path');
const X = (c, f, a) => c.ev(f, a);
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const until = async (f, ms = 3000, step = 60) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const G = c => X(c, () => { const P = window.__party, st = P.state(), b = P.x('bnd'); if (st.game !== 'bond' || st.phase !== 'play' || !b || !b.L) return null; const g = st.g, o = b.b[P.me.id]; return { lv: g.lv, ph: g.ph, n: g.ids.length, ids: g.ids, cp: g.cp, rs: g.rs, rn: g.rn || 0, res: g.res, t: b.t, me: o ? { x: o.x, y: o.y, g: o.g, in: o.in, dead: o.dead } : null, kid: o ? P.x('bndKid')(g, P.me.id) : null, pos: g.ids.map(id => { const q = b.b[id]; return q ? [Math.round(q.x), Math.round(q.y), q.in ? 1 : 0] : null; }), local: b.local, err: b.err || 0 }; });
const startBond = async (h, lv) => { await X(h, () => window.__party.lobby.pickGame('bond')); await sleep(250); await X(h, lv => window.__party.save(st => { st.opts = st.opts || {}; st.opts.bond = { lv }; }), lv); await sleep(250); await X(h, () => window.__party.lobby.start()); return until(() => G(h), 6000, 100); };
const auto = (c, sp = 1) => X(c, sp => { const b = window.__party.x('bnd'); b.auto = 1; b.speed = sp; b.gag = 1; }, sp);
const hud = c => X(c, () => {
  const bad = [], hit = (a, b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1, vis = e => e && e.offsetParent && getComputedStyle(e).display !== 'none';
  const rect = (q, e) => { const r = e.getBoundingClientRect(); return { n: q, x: r.left, y: r.top, w: r.width, h: r.height }; };
  const btn = [['#bndMove'], ['#bndJump'], ['#bndEat'], ['#bndMenuB'], ...[...document.querySelectorAll('#bndShout button')].map((e, i) => ['shout' + i, e])].map(([q, e]) => [q, e || document.querySelector(q)]).filter(([, e]) => vis(e)).map(([q, e]) => rect(q, e));
  const box = ['#bndLv', '#bndGoal', '#bndTime', '#bndExit', '#bndBelly', '#bndMsg', '.stage .top'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e) && e.getBoundingClientRect().height > 2).map(([q, e]) => rect(q, e));
  for (const b of btn) { if (b.x < 0 || b.y < 0 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) bad.push(b.n + ' off screen'); if (b.w < 30 || b.h < 26) bad.push(b.n + ' too small ' + Math.round(b.w) + 'x' + Math.round(b.h)); for (const o of box) if (hit(b, o)) bad.push(b.n + ' covers ' + o.n); for (const o of btn) if (o !== b && o.n > b.n && hit(b, o)) bad.push(b.n + ' on ' + o.n); }
  for (const o of box) { if (o.x < -1 || o.x + o.w > innerWidth + 1) bad.push(o.n + ' off screen'); for (const q of box) if (q.n > o.n && q.n !== '.stage .top' && o.n !== '.stage .top' && hit(o, q)) bad.push(o.n + ' on ' + q.n); }
  const goal = document.querySelector('#bndGoal'), cv = document.querySelector('#bndCv canvas');
  return { bad, btn: btn.length, boxes: box.length, goalH: goal ? goal.getBoundingClientRect().height : 0, cv: cv ? cv.width + 'x' + cv.height : '' };
});
const center = async (c, sel) => { const r = await X(c, sel => { const e = document.querySelector(sel).getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2, e.width]; }, sel); return r; };

(async () => {
  // ── 第一部分：Node 模拟 ──
  const sim = spawnSync(process.execPath, [path.join(__dirname, 't_bond_sim.js')], { encoding: 'utf8' });
  process.stdout.write(sim.stdout || ''); if (sim.stderr) process.stdout.write(sim.stderr);
  say('simulation part passed', sim.status === 0);

  await boot({ lat: 40 });
  // ── 一个人：加 2 个电脑、不用网络 ──
  const s = await client('阿明');
  let g = await startBond(s, 1);
  say('solo: game starts with 2 computer teammates', !!g && g.n === 3 && g.lv === 0 && g.ph === 'play', g && g.n);
  say('solo: local mode (no network)', g.local === true);
  await sleep(600);
  let h = await hud(s); say('portrait 390x760: buttons do not cover the HUD', h.bad.length === 0 && h.btn >= 8 && h.boxes >= 5, JSON.stringify(h));
  say('goal is at most 2 lines', h.goalH > 8 && h.goalH <= 36, h.goalH);
  // 开场 30 秒内的笑点：电脑自己表演吞了再吐
  const gag = await until(() => X(s, () => { const P = window.__party, b = P.x('bnd'), g = P.state().g; return g.ids.some(id => b.b[id].in) ? 1 : 0; }), 6000, 50);
  say('opening gag: a computer swallows the other within a few seconds', gag === 1);
  await s.shot('bond_1_gag');
  const chip = await until(() => X(s, () => /吞了/.test(document.querySelector('#bndBelly').textContent)), 1500, 40);
  say('HUD says who swallowed whom', !!chip);
  await until(() => X(s, () => { const P = window.__party, b = P.x('bnd'); return b.gag === 1 && !P.state().g.ids.some(id => b.b[id].in); }), 9000, 60);
  // 真的按按钮：走
  await X(s, () => { window.__party.x('bnd').botsOff = 1; });
  let a = (await G(s)).me, [mx, my, mw] = await center(s, '#bndMove');
  await s.page.mouse.move(mx + mw / 4, my); await s.page.mouse.down(); await sleep(450); await s.page.mouse.up(); await sleep(80);
  let b2 = (await G(s)).me; say('hold ▶: walks right', b2.x > a.x + 40, Math.round(b2.x - a.x));
  await s.page.mouse.move(mx - mw / 4, my); await s.page.mouse.down(); await sleep(300); await s.page.mouse.up(); await sleep(80);
  let b3 = (await G(s)).me; say('hold ◀: walks left', b3.x < b2.x - 20, Math.round(b3.x - b2.x));
  // 跳
  const [jx, jy] = await center(s, '#bndJump'); await s.page.mouse.move(jx, jy); await s.page.mouse.down(); await sleep(60); await s.page.mouse.up();
  const up = await until(async () => { const m = (await G(s)).me; return m.y < b3.y - 25; }, 900, 30); say('tap ⬆: jumps', !!up);
  await until(async () => (await G(s)).me.g, 2000, 40);
  // 键盘
  await s.page.keyboard.down('d'); await sleep(250); await s.page.keyboard.up('d'); const b4 = (await G(s)).me; say('keyboard D walks', b4.x > b3.x + 15);
  // 吞：把一个电脑搬到旁边，按 😋
  await X(s, () => { const P = window.__party, b = P.x('bnd'), g = P.state().g, me = b.b[P.me.id], o = b.b[g.ids.find(id => id !== P.me.id)]; o.x = me.x + 26; o.y = me.y; });
  const [ex, ey] = await center(s, '#bndEat'); await s.page.mouse.move(ex, ey); await s.page.mouse.down(); await sleep(50); await s.page.mouse.up();
  const kid = await until(async () => (await G(s)).kid, 1200, 40); say('tap 😋 next to a teammate: swallowed', !!kid, kid);
  await sleep(250); say('button turns into spit', await X(s, () => document.querySelector('#bndEat').classList.contains('full') && /吐/.test(document.querySelector('#bndEat').textContent)));
  await s.shot('bond_2_fat');
  // 拖着瞄准：往右上拖、放手 → 他飞到右上
  const from = (await G(s)).me; await s.page.mouse.move(ex, ey); await s.page.mouse.down(); await s.page.mouse.move(ex + 30, ey - 40, { steps: 3 }); await s.page.mouse.move(ex + 45, ey - 70, { steps: 3 }); await sleep(120);
  say('while dragging: aim preview is on', await X(s, () => { const A = window.__party.x('bnd').aim; return !!A && A.a < -0.7 && A.a > -1.4 && A.p > 0.8; }));
  await s.shot('bond_3_aim'); await s.page.mouse.up();
  const flew = await until(() => X(s, ([kid, x, y]) => { const o = window.__party.x('bnd').b[kid]; return !o.in && o.x > x + 60 && o.y < y - 60; }, [kid, from.x, from.y]), 1500, 25);
  say('release: he is spat out up and to the right', !!flew);
  // 喊话
  await s.page.click('#bndShout button:nth-child(1)'); say('shout button shows a bubble on me', await X(s, () => { const P = window.__party; return (P.x('bnd').say[P.me.id] || {}).s === '跳！'; }));
  // ⋯ → 这关重来（房主马上算）
  await s.page.click('#bndMenuB'); await sleep(150); say('menu opens with restart + skip', await s.has('#bndRe') && await s.has('#bndSkip')); await s.shot('bond_4_menu');
  await s.page.click('#bndRe'); g = await until(async () => { const q = await G(s); return q && q.rn === 1 && q.t < 1 ? q : null; }, 2000); say('restart level: back at the start', !!g && g.me.x < 140, g && Math.round(g.me.x));
  await s.page.click('#bndMenuB'); await sleep(150); await s.page.click('#bndSkip'); g = await until(async () => { const q = await G(s); return q && q.lv === 1 ? q : null; }, 2000); say('skip level: level 2, level 1 marked skipped', !!g && g.res[0].skip === 1);
  // 横着拿
  await s.page.setViewportSize({ width: 760, height: 360 }); await sleep(700);
  h = await hud(s); say('landscape 760x360: buttons do not cover the HUD', h.bad.length === 0 && h.btn >= 8, JSON.stringify(h)); await s.shot('bond_5_land');
  await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(400);
  // 每一关的 HUD 都量一次（目标那行字每关不一样长），顺便截图
  for (const lv of [3, 5, 8]) {
    await X(s, lv => { const P = window.__party, cur = P.x('S'); P.x('bndSave')(st => { const g = st.g; g.lv = lv - 1; g.ph = 'play'; g.cp = 0; g.rs = 0; g.on = {}; g.key = null; g.rn = (g.rn || 0) + 1; }); }, lv);
    await until(async () => { const q = await G(s); return q && q.lv === lv - 1; }, 2000); await X(s, () => { const b = window.__party.x('bnd'); b.botsOff = 0; b.auto = 1; }); await sleep(lv === 8 ? 5200 : 3300);
    h = await hud(s); say('level ' + lv + ': HUD ok, goal ≤ 2 lines', h.bad.length === 0 && h.goalH <= 36, JSON.stringify(h.bad) + ' ' + h.goalH); await s.shot('bond_lv' + lv);
  }
  // 自动玩到最后（加速）：成绩卡
  await auto(s, 6);
  const over = await until(async () => { const q = await G(s); return q && q.ph === 'over' ? q : null; }, 60000, 300);
  say('solo: plays through to the end', !!over, over ? '' : JSON.stringify(await G(s)));
  await sleep(500); const card = await X(s, () => { const e = document.querySelector('#bndOver'); return e ? e.textContent : ''; });
  say('result card: levels, stars, time, awards', /过了|打完|走完/.test(card) && /⭐/.test(card) && /总时间/.test(card) && /被吞最多/.test(card) && /害大家最多/.test(card) && /第 2 章/.test(card), card.slice(0, 60));
  const st = await s.st(), myId = await X(s, () => window.__party.me.id); say('team points tonight for the human', (st.night || {})[myId] >= 2, JSON.stringify(st.night));
  await s.shot('bond_6_over'); say('no frame errors', (over || {}).err === 0);
  await s.page.click('#bndAgain'); g = await until(async () => { const q = await G(s); return q && q.ph === 'play' && q.lv === 8 ? q : null; }, 4000); say('the button goes on to chapter 2 (level 9)', !!g);
  await X(s, () => window.__party.lobby.toLobby()); await sleep(400); await s.page.close();

  // ── 3 部手机，隔着延迟 ──
  const p1 = await client('房主'), code = (await p1.st()).code, p2 = await client('小美', { room: code }), p3 = await client('阿强', { room: code });
  await until(async () => (await p1.st()).players.length === 3, 5000);
  g = await startBond(p1, 1); await until(() => G(p2), 5000); await until(() => G(p3), 5000);
  const g2 = await G(p2); say('3 phones: everyone tied on, no computers added', g.n === 3 && g2 && g2.n === 3 && g.local === false);
  // p2 自己走：p1 看得到他动
  await X(p1, () => { window.__party.x('bnd').gag = 1; }); const id2 = await X(p2, () => window.__party.me.id);
  const x0 = await X(p1, id => window.__party.x('bnd').b[id].x, id2); await p2.page.keyboard.down('d'); await sleep(700); await p2.page.keyboard.up('d');
  const seen = await until(async () => (await X(p1, id => window.__party.x('bnd').b[id].x, id2)) > x0 + 60, 2500); say('guest walks → host sees his body move', !!seen);
  // p2 吞 p3：三边都看到
  await X(p3, () => { const P = window.__party, b = P.x('bnd'), g = P.state().g; b.b[P.me.id].x = b.b[g.ids[1]].x + 24; }); await sleep(500);
  await p2.page.keyboard.press('j'); const id3 = await X(p3, () => window.__party.me.id);
  const inAll = await until(async () => { const r = await Promise.all([p1, p2, p3].map(c => X(c, id => window.__party.x('bnd').b[id].in, id3))); return r.every(v => v === id2); }, 3000);
  say('guest swallows another guest: all 3 phones agree', !!inAll);
  say('the swallowed one sees he is inside', await until(() => X(p3, () => /肚子里/.test(document.querySelector('#bndMsg').textContent + document.querySelector('#bndEat').textContent)), 1500));
  await p3.shot('bond_7_inside');
  await sleep(300); await p2.page.keyboard.down('j'); await sleep(120); await p2.page.keyboard.up('j'); const out = await until(async () => { const r = await Promise.all([p1, p2, p3].map(c => X(c, id => window.__party.x('bnd').b[id].in, id3))); return r.every(v => !v); }, 3000); say('spit: all 3 phones agree he is out', !!out, out ? '' : JSON.stringify(await Promise.all([p1, p2, p3].map(c => X(c, id => { const P = window.__party, b = P.x('bnd'), o = b.b[id], m = b.b[P.me.id]; return { in: o.in, aim: b.aim, cd: m.cd, auto: b.auto, ph: P.state().g.ph, x: Math.round(o.x) }; }, id3)))));
  // 全部自动：过第 1 关
  for (const c of [p1, p2, p3]) await auto(c, 1);
  const lv2 = await until(async () => { const q = await G(p3); return q && q.lv === 1 && q.ph === 'play' ? q : null; }, 40000, 300); say('3 phones with latency: level 1 cleared, level 2 starts for a guest', !!lv2, lv2 ? JSON.stringify(lv2.res[0]) : JSON.stringify(await G(p1)));
  for (const c of [p1, p2, p3]) await auto(c, 1);
  // 中途进来的人：先看，下一关绑上
  const p4 = await client('迟到', { room: code }); const g4 = await until(() => G(p4), 6000);
  say('late joiner: watches this level (not tied on), no controls', !!g4 && g4.n === 3 && !(await p4.has('#bndJump')));
  // 房主走了：别人接手
  await p1.page.close(); await sleep(600); await X(p2, () => window.__party.lobby.takeover()); await sleep(500); for (const c of [p2, p3]) await auto(c, 1);
  const lv3 = await until(async () => { const q = await G(p2); return q && q.lv === 2 && q.ph === 'play' ? q : null; }, 70000, 300);
  say('host left mid-level: the others still clear level 2', !!lv3, lv3 ? '' : JSON.stringify(await G(p2)));
  const j4 = await until(async () => { const q = await G(p4); return q && q.lv === 2 && q.n === 4 && q.me ? q : null; }, 6000); say('late joiner is tied on from the next level, with controls', !!j4 && await p4.has('#bndJump'), j4 ? j4.n : '');
  await p4.shot('bond_8_four');
  const errs = await Promise.all([p2, p3, p4].map(c => X(c, () => window.__party.x('bnd').err || 0))); say('no frame errors on any phone', errs.every(e => !e), JSON.stringify(errs));
  for (const c of [p2, p3, p4]) await c.page.close();

  // ── ✈️ 离线 ──
  const o = await client('离线的人'); await X(o, () => window.__party.x('home')()); await sleep(400);
  const reqs = []; await o.page.route('**/*', r => { const q = r.request(), t = q.resourceType(); if (['document', 'script', 'stylesheet', 'font', 'image'].includes(t)) return r.continue(); reqs.push(q.url()); return r.abort(); });
  await o.click('#offOn', 1500); await o.click('#offGo', 1500); reqs.length = 0; /* 离线的开关在「我」那页，那页会先读战绩：进了离线才开始数 */
  await pick(o); const tiles = await X(o, () => [...document.querySelectorAll('#allTiles .gt')].map(t => t.dataset.game)); say('offline: 绑在一起 is in the list', tiles.includes('bond'));
  g = await startBond(o, 7); say('offline: starts with me + 2 computers', !!g && g.n === 3 && g.local === true, g && g.n);
  await auto(o, 6); const oc = await until(async () => { const q = await G(o); return q && (q.lv === 7 || q.ph === 'clear') ? q : null; }, 30000, 250); say('offline: a level clears', !!oc);
  say('offline: no network at all', reqs.length === 0, reqs.slice(0, 3).join(' '));
  const errors = await done([]);
  console.log('ERRORS', JSON.stringify(errors)); if (fails) console.log('FAILS', fails);
  process.exit(fails || errors.length ? 1 : 0);
})();
