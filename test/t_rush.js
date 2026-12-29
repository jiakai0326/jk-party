// 🍮 布丁大闯关（2026-12-22 加）：一个人对电脑（补到 8 颗、不用网络）、摇杆 / 跳 / 扑、被转转棒打到会滚、赛跑关掉下去回存档点、到终点过关、
// 生存关掉下去淘汰 → 旁观 + 表情加油、3 关淘汰到剩 1 个 → 皇冠 + 名次 + 今晚积分、再来一局 / 回大厅、5 种关电脑都跑得完、
// 按钮不挡 HUD（直 390×760、横 740×360 / 844×390）、3 个真人 + 电脑同步（位置、钟、过关、掉线）、推大球分队、3D 太卡 / 载不到 → 2D、✈️ 离线整局。
// 镜头（2026-12-23 加）：沿着每一关走一遍（rush_cam.js），直 / 横都看：镜头和主角中间的大锤、架子、终点门、推推墙、大球不可以挡住他、不可以塞满画面中间。
const { boot, client, sleep, done } = require('./lib'), camWalk = require('./rush_cam');
const X = (c, f, a) => c.ev(f, a);
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const until = async (f, ms = 3000, step = 50) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
// 测试中：倒数短一点、3D 不要因为测试机慢自己换 2D、电脑先站着不动、一关不要时间到
const calm = (c, kinds, bots) => X(c, ([k, bots]) => { const P = window.__party, O = P.x('OB'); O.CD1 = 1.2; O.CDN = 2.4; O.RES = 1.2; O.SLOW = 9; O.RACE_T = O.SURV_T = O.BALL_T = 900; if (k) window.__obKinds = k; window.__obBots = bots; }, [kinds || null, !!bots]);
const still = (c, off = 1) => X(c, off => { const o = window.__party.x('ob'); if (o) o.botsOff = off; }, off);
const meId = c => X(c, () => window.__party.me.id);
const G = c => X(c, () => { const g = window.__party.state().g; return g && { round: g.round, kind: g.kind, alive: g.alive, need: g.need, q: g.q, x: g.x, out: g.out, ph: g.ph, win: g.win, rank: g.rank, team: g.team, bw: g.bw, hist: g.hist, ids: g.ids, kinds: g.kinds }; });
const live = (c, r) => until(() => X(c, r => { const P = window.__party, g = P.state().g; return !!(g && (r == null || g.round === r) && P.x('obLive')()); }, r == null ? null : r), 15000, 80);
const mine = c => X(c, () => { const m = window.__party.x('ob').me; return m && { x: m.x, y: m.y, z: m.z, st: m.st, hits: m.hits, falls: m.falls, jumps: m.jumps, dives: m.dives, dcd: m.dcd, fin: m.fin, out: m.out, cp: m.cp, gnd: m.gnd }; });
// 把一颗布丁搬去终点线前面 / 丢出场外（id 不给 = 我自己；电脑只有房主那边搬得到）
const toFin = (c, ids) => X(c, ids => { const P = window.__party, o = P.x('ob'), L = o.L; (ids || [P.me.id]).forEach((id, i) => { const b = P.x('obOf')(id); if (b) Object.assign(b, { x: (i - (ids ? ids.length - 1 : 0) / 2) * 1.1, z: L.fin - 1, y: L.finY + 0.2, vx: 0, vy: 0, vz: 0, st: 0, dv: 0, rc: 0, imm: 3, fall: 0, cp: L.cps.length - 1 }); }); }, ids || null);
const toVoid = (c, ids) => X(c, ids => { const P = window.__party; (ids || [P.me.id]).forEach((id, i) => { const b = P.x('obOf')(id); if (b) Object.assign(b, { x: 60 + i * 2, y: 0, vx: 0, vy: 0, vz: 0, st: 0, dv: 0 }); }); }, ids || null);
const ptr = (c, sel, type, fx, fy) => X(c, ([sel, type, fx, fy]) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, clientX: r.left + r.width * fx, clientY: r.top + r.height * fy })); }, [sel, type, fx, fy]);
// 按钮有没有盖住 HUD（第几关、过关几个 + 时间、谁过关的消息、中间的字），按钮之间有没有叠、有没有跑出画面
const hudHit = c => X(c, () => {
  const bad = [], hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, vis = e => e && e.offsetParent && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const rect = (q, e) => { const r = e.getBoundingClientRect(); return { n: q, x: r.left, y: r.top, w: r.width, h: r.height }; };
  const btn = ['#obJoy', '#obJump', '#obDive', '#obWho', '#obEmo'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e)).map(([q, e]) => rect(q, e));
  const box = ['#obInfo', '#obMid', '#obFeed', '#obMsg'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e) && e.getBoundingClientRect().height > 2).map(([q, e]) => rect(q, e));
  const top = document.querySelector('.top'), tb = top ? top.getBoundingClientRect().bottom : 0;
  for (const b of btn) { if (b.x < 0 || b.y < tb - 1 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) bad.push(b.n + ' off screen'); for (const o of box) if (hit(b, o)) bad.push(b.n + ' covers ' + o.n); for (const o of btn) if (o !== b && o.n > b.n && hit(b, o)) bad.push(b.n + ' on ' + o.n); }
  for (const o of box) { if (o.x < -1 || o.x + o.w > innerWidth + 1 || o.y < tb - 1 || o.y + o.h > innerHeight + 1) bad.push(o.n + ' off screen'); for (const q of box) if (q.n > o.n && hit(o, q)) bad.push(o.n + ' on ' + q.n); }
  return { bad, btn: btn.map(b => b.n).join(','), boxes: box.map(b => b.n).join(',') };
});
const fillFeed = c => X(c, () => { const o = window.__party.x('ob'); o.feed = []; for (let i = 0; i < 3; i++) o.feed.push({ h: '✅ 一个名字很长很长的人 过关', t: performance.now(), me: !i }); o.feedDirty = 1; });
const sizes = async (c, name, want) => { for (const [w, h] of [[390, 760], [740, 360], [844, 390]]) { await c.page.setViewportSize({ width: w, height: h }); await sleep(600); await fillFeed(c); await sleep(250); const L = await hudHit(c); say(`${name} ${w}×${h}: nothing covers the HUD`, L.bad.length === 0 && want.every(q => L.btn.includes(q) || L.boxes.includes(q)), JSON.stringify(L)); if (w !== 390) await c.shot(`rush_${name}_${w}`); } await c.page.setViewportSize({ width: 390, height: 760 }); await sleep(300); };

(async () => {
  await boot({ lat: 30 });
  // ═══ 1) 一个人对电脑：补到 8 颗、不用网络、3D、倒数 ═══
  const s = await client('一个人'); const sid = await meId(s);
  const net = []; s.page.on('request', q => { const d = q.postData() || ''; if (/"t":"ob|"game":"rush"|"event":"e"/.test(d)) net.push(q.url().replace(/^https?:\/\/[^/]+/, '') + ' ' + d.slice(0, 60)); });
  say('game is registered, min 1', await X(s, () => { const g = window.__party.GAMES.rush; return !!g && g.min === 1 && g.max === 12 && g.full === true; }));
  await calm(s, ['spin', 'floor', 'tilt']);
  await X(s, () => window.__party.lobby.pickGame('rush')); await sleep(300);
  say('lobby shows the two settings', await X(s, () => document.querySelectorAll('[data-opt^="rush:fill:"]').length === 3 && document.querySelectorAll('[data-opt^="rush:lv:"]').length === 3));
  await s.shot('rush_lobby');
  await X(s, () => window.__party.lobby.start()); await sleep(700); net.length = 0;
  let st = await s.st(), g = await G(s); const bots = g.ids.filter(id => id !== sid);
  say('solo start: phase play, game rush', st.phase === 'play' && st.game === 'rush');
  say('solo: computers fill to 8 puddings', g.ids.length === 8 && bots.every(id => id.startsWith('bot')), g.ids.length);
  say('solo: round 1 of 3, 6 go through', g.round === 1 && g.kind === 'spin' && g.need === 6 && g.alive.length === 8, JSON.stringify([g.round, g.kind, g.need]));
  say('solo: plays without network (local mode)', await X(s, () => window.__party.x('obLocal')()));
  say('pad + HUD there', (await s.has('#obJoy')) && (await s.has('#obJump')) && (await s.has('#obDive')) && (await s.has('#obInfo')) && (await s.has('#obMid')) && (await s.has('#obMsg')));
  say('countdown card shows the round and the rule', /转转棒/.test(await X(s, () => document.querySelector('#obMsg').textContent)) && /前 6 名/.test(await X(s, () => document.querySelector('#obMsg').textContent)), await X(s, () => document.querySelector('#obMsg').textContent));
  const t3 = Date.now();
  await until(() => X(s, () => !!window.__party.x('ob').r3), 6000, 100);
  say('3D on', await X(s, () => !!window.__party.x('ob').r3), [await s.has('#obCv canvas.ob3d'), Date.now() - t3 + ' ms', await X(s, () => +window.__party.x('obEl')(window.__party.state().g).toFixed(1))]);
  await s.shot('rush_count');
  let L = await hudHit(s); say('countdown: nothing covers the HUD', L.bad.length === 0 && /Msg/.test(L.boxes), JSON.stringify(L));
  await still(s); await live(s, 1);
  say('HUD: 第 1 / 3 关 + 过关 0 / 6', /第 1 \/ 3 关/.test(await X(s, () => document.querySelector('#obInfo').textContent)) && /0 \/ 6/.test(await X(s, () => document.querySelector('#obMid').textContent)));
  // 摇杆 / 跳 / 扑
  let m0 = await mine(s);
  await ptr(s, '#obJoy', 'pointerdown', 0.5, 0.5); await ptr(s, '#obJoy', 'pointermove', 0.5, 0.1); let m1 = await until(async () => { const m = await mine(s); return m.z < m0.z - 1.5 && m; }, 8000, 60) || await mine(s);
  say('joystick up = run forward (toward the finish)', m1.z < m0.z - 1.5, (m0.z - m1.z).toFixed(2));
  await ptr(s, '#obJoy', 'pointermove', 0.9, 0.5); let m2 = await until(async () => { const m = await mine(s); return m.x > m1.x + 0.8 && m; }, 8000, 60) || await mine(s); say('joystick right = run right', m2.x > m1.x + 0.8, (m2.x - m1.x).toFixed(2));
  await X(s, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 }))); await sleep(400); m1 = await mine(s); await sleep(300); m2 = await mine(s);
  say('let go = stop', Math.hypot(m2.x - m1.x, m2.z - m1.z) < 0.1);
  await ptr(s, '#obJump', 'pointerdown', 0.5, 0.5); m1 = await until(async () => { const m = await mine(s); return m.jumps === 1 && m.y > 0.5 && m; }, 5000, 25) || await mine(s); say('jump button', m1.jumps === 1 && m1.y > 0.5, m1.y.toFixed(2));
  await until(async () => (await mine(s)).gnd, 5000, 50); await sleep(200); await ptr(s, '#obDive', 'pointerdown', 0.5, 0.5); m1 = await until(async () => { const m = await mine(s); return m.dives === 1 && m; }, 4000, 25) || await mine(s); say('dive button + cooldown', m1.dives === 1 && m1.dcd > 0.3, m1.dcd.toFixed(2));
  await s.page.keyboard.down('w'); m2 = await until(async () => { const m = await mine(s); return m.z < m1.z - 1 && m; }, 8000, 60) || await mine(s); await s.page.keyboard.up('w'); say('keyboard W also runs', m2.z < m1.z - 1, (m1.z - m2.z).toFixed(2));
  await sleep(600); await s.shot('rush_spin');
  // 被转转棒打到：滚出去
  const hitB = await X(s, () => { const P = window.__party, o = P.x('ob'), L = o.L, bm = L.obs.find(q => q.t === 'beam'); if (!bm) return 'no beam'; Object.assign(o.me, { x: bm.x + Math.min(2.5, bm.len * 0.6), z: bm.z, y: bm.y, vx: 0, vy: 0, vz: 0, imm: 0, st: 0 }); return 'ok'; });
  const hit = await until(async () => { const m = await mine(s); return m.hits > 0 && m; }, 20000, 30);
  say('spinning beam knocks you over (stumble)', hit && hit.hits >= 1, hitB + ' ' + JSON.stringify(hit && { st: hit.st, hits: hit.hits }));
  await s.shot('rush_hit');
  // 赛跑关掉下去：回存档点，不淘汰
  await sleep(1200); const f0 = (await mine(s)).falls; await toVoid(s); // 之前可能已经被打下去过：要等「这一次」掉完回来
  const fell = await until(async () => { const m = await mine(s); return m.falls > f0 && m.y > -1 && m.gnd && Math.abs(m.x) < 30 && m; }, 20000, 50);
  g = await G(s); say('race round: fall → back at the checkpoint, not out', fell && !fell.out && Math.abs(fell.x) < 6 && !g.x.includes(sid), JSON.stringify(fell && { x: fell.x.toFixed(1), z: fell.z.toFixed(1), cp: fell.cp }));
  await sizes(s, 'play', ['#obJoy', '#obJump', '#obDive', '#obInfo', '#obMid', '#obFeed']);
  // 到终点：过关
  await toFin(s); await sleep(200); await ptr(s, '#obJoy', 'pointerdown', 0.5, 0.5); await ptr(s, '#obJoy', 'pointermove', 0.5, 0.1);
  g = await until(async () => { const g = await G(s); return g.q.includes(sid) && g; }, 4000, 50);
  await X(s, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 })));
  say('cross the finish line → qualified', !!g && g.q[0] === sid, JSON.stringify(g && g.q));
  await sleep(300); say('HUD: 过关 1 / 6 + 你过关了', /1 \/ 6/.test(await X(s, () => document.querySelector('#obMid').textContent)) && /你过关了/.test(await X(s, () => document.querySelector('#obMsg').textContent)));
  await s.shot('rush_qualified');
  // 过关之后：看别人 + 表情
  await until(() => s.has('#obCv.spec'), 4000, 80);
  say('after qualifying: spectate bar, pad hidden', (await s.has('#obCv.spec')) && await X(s, () => getComputedStyle(document.querySelector('#obPad')).display === 'none' && getComputedStyle(document.querySelector('#obSpec')).display !== 'none'));
  await sleep(300); const w0 = await X(s, () => window.__party.x('ob').watch); await ptr(s, '#obNext', 'pointerdown', 0.5, 0.5); await sleep(200); const w1 = await X(s, () => window.__party.x('ob').watch);
  say('▶ switches who you watch', !!w0 && !!w1 && w0 !== w1 && /电脑/.test(await X(s, () => document.querySelector('#obWhoN').textContent)), await X(s, () => document.querySelector('#obWhoN').textContent));
  await X(s, () => document.querySelector('[data-obe]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await sleep(150);
  say('cheer emote flies up', await s.has('.emo'));
  await sizes(s, 'spec', ['#obWho', '#obEmo', '#obInfo', '#obMid']);
  // 电脑自己跑：真的会往前、会跳
  await still(s, 0); const z0 = await X(s, ids => ids.map(id => window.__party.x('obOf')(id).z), bots); await until(() => X(s, ([ids, z0]) => ids.filter((id, i) => window.__party.x('obOf')(id).z < z0[i] - 6).length >= 4, [bots, z0]), 25000, 200);
  const z1 = await X(s, ids => ids.map(id => { const b = window.__party.x('obOf')(id); return [b.z, b.jumps + b.hits + b.falls]; }), bots);
  say('computers run the course by themselves', z1.filter((v, i) => v[0] < z0[i] - 6).length >= 4, z1.map((v, i) => (z0[i] - v[0]).toFixed(0)).join(','));
  await s.shot('rush_bots_run');
  // 5 个电脑到终点 → 第 1 关结束：6 个过关、2 个淘汰（第 7、8 名）
  await still(s); await toFin(s, bots.slice(0, 5));
  g = await until(async () => { const g = await G(s); return g.round === 2 && g; }, 5000, 60);
  say('6 qualified → round 2 with 6 puddings, 3 go through', !!g && g.alive.length === 6 && g.need === 3 && g.kind === 'floor' && g.alive.includes(sid), JSON.stringify(g && [g.round, g.kind, g.alive.length, g.need]));
  say('2 eliminated with places 7 and 8', !!g && Object.keys(g.out).length === 2 && Object.values(g.out).map(o => o.n).sort().join() === '7,8' && Object.values(g.out).every(o => o.r === 1), JSON.stringify(g && g.out));
  await sleep(350); say('between rounds: who went through / who is out', /第 1 关结束/.test(await X(s, () => document.querySelector('#obMsg').textContent)) && /你过关了/.test(await X(s, () => document.querySelector('#obMsg').textContent)), (await X(s, () => document.querySelector('#obMsg').textContent)).slice(0, 60));
  await s.shot('rush_between');
  await sleep(1300); say('then the next round card (地板掉掉掉)', /地板/.test(await X(s, () => document.querySelector('#obMsg').textContent)));
  // ═══ 2) 生存关：掉下去就淘汰 ═══
  await still(s); await live(s, 2); await sleep(300);
  say('floor round: pad is back, 🧍 6 → 3', (await s.has('#obJoy')) && !(await s.has('#obCv.spec')) && /6 → 3/.test(await X(s, () => document.querySelector('#obMid').textContent)), await X(s, () => document.querySelector('#obMid').textContent));
  const tl = await X(s, () => { const T = window.__party.x('ob').L.tiles; return { n: T.list.length, first: Math.min(...T.drop), end: T.end }; });
  say('floor: 49 tiles, first drops at 4s, all gone by the end', tl.n === 49 && tl.first === 4 && tl.end > 20 && tl.end < 60, JSON.stringify(tl));
  await s.shot('rush_floor'); // （不跳时间：电脑站着不动，地板一掉它们会先掉下去，名次就不固定了）
  await toVoid(s);
  g = await until(async () => { const g = await G(s); return g.x.includes(sid) && g; }, 5000, 50);
  say('survival round: fall = out', !!g && g.x[0] === sid && (await mine(s)).out === 1);
  await sleep(300); say('HUD: 你掉下去了 + 🧍 5 → 3', /你掉下去了/.test(await X(s, () => document.querySelector('#obMsg').textContent)) && /5 → 3/.test(await X(s, () => document.querySelector('#obMid').textContent)));
  await until(() => s.has('#obCv.spec'), 4000, 80); say('out → spectating', await s.has('#obCv.spec'));
  const al2 = g.alive.filter(id => id !== sid); await toVoid(s, al2.slice(0, 2));
  g = await until(async () => { const g = await G(s); return g.round === 3 && g; }, 6000, 60);
  say('3 left → final with 3, 1 wins', !!g && g.alive.length === 3 && g.need === 1 && g.kind === 'tilt' && !g.alive.includes(sid), JSON.stringify(g && [g.round, g.kind, g.alive.length, g.need]));
  say('I am placed 6th (first out of 6 in round 2)', !!g && g.out[sid] && g.out[sid].n === 6 && g.out[sid].r === 2, JSON.stringify(g && g.out[sid]));
  // ═══ 3) 决赛：我在看；剩 1 个 → 皇冠、名次、积分 ═══
  await still(s); await live(s, 3); await sleep(400);
  say('final: I watch (no pad), HUD says 决赛', !(await s.has('#obJoy')) && (await s.has('#obCv.spec')) && /决赛/.test(await X(s, () => document.querySelector('#obInfo').textContent)) && /你淘汰了/.test(await X(s, () => document.querySelector('#obWhoS').textContent)));
  await s.shot('rush_tilt_spec');
  say('tilting plate: tilts and shrinks over time', await X(s, () => { const P = window.__party, L = P.x('ob').L, a0 = P.x('obTilt')(L, 1).a, a1 = P.x('obTilt')(L, 20).a; return a1 > a0 && P.x('obDiscR')(40) < P.x('obDiscR')(5) && P.x('obDiscR')(61) === 0; }));
  const fin3 = g.alive; await toVoid(s, fin3.slice(0, 2));
  g = await until(async () => { const g = await G(s); return g.ph === 'over' && g; }, 6000, 60);
  say('last one standing wins', !!g && g.win === fin3[2] && g.rank[0] === fin3[2] && g.rank.length === 8 && new Set(g.rank).size === 8, JSON.stringify(g && { win: g.win, rank: g.rank.length }));
  say('rank: me 6th, round-1 losers last', !!g && g.rank[5] === sid && g.rank.slice(6).every(id => g.out[id].r === 1));
  st = await s.st(); say('points for tonight + result recorded', (st.night || {})[sid] === 3 && st.res && st.res.game === 'rush', JSON.stringify(st.night));
  await sleep(1300); say('crown moment first (podium, winner text)', /布丁王/.test(await X(s, () => document.querySelector('#obMsg').textContent)) && await X(s, () => Object.keys(window.__party.x('ob').bots).length === 3 && window.__party.x('ob').round === 'over'));
  await s.shot('rush_crown');
  await sleep(2600); say('then the end card with places + buttons', (await s.has('#obEnd')) && (await s.has('#obAgain')) && (await s.has('#obLobby')) && await X(s, () => document.querySelectorAll('#obEnd .erow').length === 8 && +getComputedStyle(document.querySelector('#obEnd')).opacity > 0.9));
  await s.shot('rush_end');
  await s.page.setViewportSize({ width: 740, height: 360 }); await sleep(500); say('end card landscape: buttons on screen', await X(s, () => { const r = document.querySelector('#obAgain').getBoundingClientRect(); return r.width > 40 && r.left >= 0 && r.right <= innerWidth + 1; })); await s.shot('rush_end_740'); await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(300);
  say('solo: no network for the whole game', net.length === 0, net.slice(0, 3).join(' | '));
  // ═══ 4) 5 种关：场地搭得起来（12 个人也有位子），电脑自己跑得完 ═══
  const lv = await X(s, () => { const P = window.__party, out = {}; for (const k of ['spin', 'climb', 'floor', 'tilt', 'ball']) for (const n of [2, 8, 12]) { const L = P.x('obLevel')(k, 4242 + n, n); P.x('obTick')(L, 0); const bad = L.sp.slice(0, n).filter(p => k !== 'ball' && P.x('obGround')(L, p.x, p.z, 0, p.y + 0.5) < -90).length; out[k + n] = L.sp.length >= n && !bad; } return out; });
  say('all 5 levels build for 2 / 8 / 12 with a floor under every spawn', Object.values(lv).every(Boolean), JSON.stringify(lv));
  const sim = await X(s, () => { const P = window.__party, o = {}; for (const k of ['spin', 'climb', 'floor', 'tilt', 'ball']) o[k] = P.x('obSim')(k, 777, 8, k === 'ball' ? 45 : 85, 'mid'); for (const k of ['spin', 'climb']) if (o[k].fin.length < 3) o[k] = P.x('obSim')(k, 778, 8, 85, 'mid'); return o; }); // 电脑有随机：运气很差的一次（9 次里看过 1 次只到 2 个）再跑一遍
  say('spin race: computers reach the finish', sim.spin.fin.length >= 3 && sim.spin.fin[0] > 10 && sim.spin.hits > 0, JSON.stringify(sim.spin.fin));
  say('cloud climb: computers reach the finish', sim.climb.fin.length >= 3 && sim.climb.fin[0] > 8, JSON.stringify(sim.climb.fin));
  say('floor: nobody falls before the tiles start, all out by the end', sim.floor.out.length === 8 && sim.floor.out[0] > 4, JSON.stringify(sim.floor.out));
  say('tilt: falls spread over time, ends within the limit', sim.tilt.out.length >= 7 && sim.tilt.out[0] > 3 && sim.tilt.out[3] > 8, JSON.stringify(sim.tilt.out));
  say('ball: computers push it', sim.ball.bw != null || Math.abs(sim.ball.ballZ) > 0.05, JSON.stringify({ bw: sim.ball.bw, z: sim.ball.ballZ }));
  // ═══ 5) 再来一局（这次 2D）、回大厅 ═══
  await X(s, () => { window.__obNo3d = 1; window.__obKinds = ['climb', 'ball', 'floor']; }); await s.click('#obAgain', 900);
  g = await G(s); say('again → new game, round 1', g.ph === 'play' && g.round === 1 && g.kind === 'climb' && g.ids.length === 8 && (await s.st()).players.filter(p => p.bot).length === 7, JSON.stringify([g.kind, g.ids.length, (await s.st()).players.length]));
  await still(s); await live(s, 1); await sleep(300);
  say('3D not loaded → 2D picture', !(await X(s, () => !!window.__party.x('ob').r3)) && (await s.has('#obCv canvas.ob2d')) && !(await s.has('#obCv canvas.ob3d')));
  await ptr(s, '#obJoy', 'pointerdown', 0.5, 0.5); await ptr(s, '#obJoy', 'pointermove', 0.5, 0.1); await sleep(800); await X(s, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 })));
  await still(s, 0); await sleep(2500); await s.shot('rush_2d_climb'); await still(s);
  await s.page.setViewportSize({ width: 844, height: 390 }); await sleep(500); await s.shot('rush_2d_844'); await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(300);
  // 推大球（一个人 + 7 电脑）：第 1 关留 6 个 → 分两队 3 对 3
  const b2 = (await G(s)).ids.filter(id => id !== sid); await toFin(s, [sid, ...b2.slice(0, 5)]);
  g = await until(async () => { const g = await G(s); return g.round === 2 && g; }, 5000, 60);
  const tm = g && g.team ? Object.values(g.team) : [];
  say('ball round: 6 puddings in two teams of 3', !!g && g.kind === 'ball' && tm.length === 6 && tm.filter(t => t === 0).length === 3, JSON.stringify(g && g.team));
  await still(s); await live(s, 2); await sleep(400);
  say('ball HUD: 🔴 对 🔵 + my team', /🔴 对 🔵/.test(await X(s, () => document.querySelector('#obMid').textContent)) && /你是.*(红队|蓝队)/.test(await X(s, () => document.querySelector('#obMid').textContent)), await X(s, () => document.querySelector('#obMid').textContent));
  const push = await X(s, () => { const P = window.__party, o = P.x('ob'), B = o.ball, t = P.state().g.team[P.me.id], sg = t === 1 ? -1 : 1; Object.assign(o.me, { x: B.x, z: B.z + sg * (B.r + 0.6), y: 0, vx: 0, vz: 0 }); return { sg, z: B.z }; });
  await ptr(s, '#obJoy', 'pointerdown', 0.5, 0.5); await ptr(s, '#obJoy', 'pointermove', 0.5, 0.1); await until(() => X(s, p => (window.__party.x('ob').ball.z - p.z) * -p.sg > 1.2, push), 12000, 100); // 蓝队的镜头是反过来的：两队都是「往上推」
  say('blue team sees the field from its own end (stick up = push)', (await X(s, () => window.__party.x('ob').flip)) === push.sg);
  const bz = await X(s, () => window.__party.x('ob').ball.z); await X(s, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 })));
  say('pushing the ball moves it toward the other end', (bz - push.z) * -push.sg > 1, (bz - push.z).toFixed(2));
  await s.shot('rush_2d_ball');
  await X(s, sg => { const B = window.__party.x('ob').ball; B.z = -sg * 13.8; B.vz = -sg * 3; B.x = 0; }, push.sg);
  g = await until(async () => { const g = await G(s); return g.round === 3 && g; }, 5000, 60);
  say('ball over my goal line → my team of 3 goes to the final', !!g && g.alive.length === 3 && g.alive.includes(sid) && g.need === 1 && g.hist[1].k === 'ball', JSON.stringify(g && [g.alive.length, g.need]));
  // 3D 太卡 → 自己换 2D（另一局，3D 开着）
  await X(s, () => window.__party.lobby.toLobby()); await sleep(500);
  say('back to lobby stops the game loop', (await s.st()).phase === 'lobby' && await X(s, () => window.__party.x('ob') === null));
  await X(s, () => { window.__obNo3d = 0; window.__obKinds = ['tilt', 'spin', 'floor']; }); await X(s, () => window.__party.lobby.start()); await sleep(600); await still(s);
  await until(() => X(s, () => !!window.__party.x('ob').r3), 6000, 100); await live(s, 1);
  await X(s, () => { const P = window.__party; P.x('ob').tOff += 2; P.x('OB').SLOW = 0.0001; }); await sleep(500);
  say('3D too slow → switches itself to 2D', !(await X(s, () => !!window.__party.x('ob').r3)) && !(await s.has('#obCv canvas.ob3d')) && (await s.has('#obCv canvas.ob2d')));
  await X(s, () => { window.__party.x('OB').SLOW = 9; window.__party.x('ob').tOff += 9; }); await sleep(600); await s.shot('rush_2d_tilt'); // 9 秒后：盘子歪了、棒子在转
  await X(s, () => window.__party.lobby.toLobby()); await sleep(400);
  await s.page.close();

  // ═══ 6) 3 个真人 + 5 电脑：位置 / 钟同步、别人过关、掉下去、掉线、推大球、房主淘汰了还是算电脑 ═══
  const h = await client('房主'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('小红', { room: code }); await sleep(800);
  const hid = await meId(h), aid = await meId(a), bid = await meId(b);
  for (const c of [h, a, b]) await calm(c, ['floor', 'ball', 'tilt']);
  await X(h, () => { window.__party.x('OB').GONE = 1500; });
  await X(h, () => window.__party.lobby.pickGame('rush')); await sleep(400); await X(h, () => window.__party.lobby.start()); await sleep(1200);
  g = await G(h); const hb = g.ids.filter(id => id.startsWith('bot'));
  say('3 humans + 5 computers = 8', g.ids.length === 8 && hb.length === 5 && [hid, aid, bid].every(id => g.ids.includes(id)));
  say('not local: this one uses the network', !(await X(h, () => window.__party.x('obLocal')())));
  say('guests got the same game', (await G(a)).kind === 'floor' && (await G(b)).ids.length === 8 && (await a.has('#obJoy')) && (await b.has('#obJoy')));
  await still(h); for (const c of [h, a, b]) await live(c, 1);
  await sleep(1300);
  const clk = await Promise.all([h, a, b].map(c => X(c, () => { const P = window.__party; return { el: P.x('obEl')(P.state().g), n: P.x('ob').offN, wall: Date.now() }; })));
  say('guests sync their clock with the host', clk[1].n > 0 && clk[2].n > 0 && Math.abs((clk[1].el - clk[0].el) - (clk[1].wall - clk[0].wall) / 1000) < 0.5 && Math.abs((clk[2].el - clk[0].el) - (clk[2].wall - clk[0].wall) / 1000) < 0.5, JSON.stringify(clk.map(c => [c.el.toFixed(2), c.n])));
  // 房主走 → 别人看到；电脑的位置也传过去
  await X(h, () => { const m = window.__party.x('ob').me; m.x = 2.1; m.z = -1.3; }); await X(h, id => { const q = window.__party.x('obOf')(id); q.x = -3.3; q.z = 2.2; }, hb[0]);
  const seen = await until(() => X(a, ([hid, bot]) => { const P = window.__party, p = P.x('obOf')(hid), q = P.x('obOf')(bot); return p && q && Math.hypot(p.x - 2.1, p.z + 1.3) < 0.4 && Math.hypot(q.x + 3.3, q.z - 2.2) < 0.4; }, [hid, hb[0]]), 4000, 80);
  say('guest sees the host and the computers where they are', !!seen);
  await a.shot('rush_net_guest');
  // 客人掉下去 → 房主记他淘汰；他变旁观，按表情别人看得到
  await toVoid(b);
  g = await until(async () => { const g = await G(h); return g.x.includes(bid) && g; }, 6000, 60);
  say('guest falls → host records it (everyone sees 7 → 6)', !!g && g.x[0] === bid && !!(await until(async () => (await G(a)).x.includes(bid), 4000, 80)));
  await until(() => b.has('#obCv.spec'), 4000, 80);
  await X(b, () => document.querySelectorAll('[data-obe]')[1].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  say('spectator cheer shows on other phones', !!(await until(() => a.has('.emo'), 3000, 60)) && (await b.has('#obCv.spec')));
  // 再掉一个电脑 → 6 个 → 第 2 关推大球：房主和小明不同队
  await toVoid(h, [hb[0]]);
  for (const c of [h, a, b]) await until(async () => (await G(c)).round === 2, 6000, 80);
  g = await G(h); say('round 2 on all phones: ball, 6 alive, teams 3 v 3', g.kind === 'ball' && g.alive.length === 6 && (await G(a)).round === 2 && (await G(b)).round === 2 && Object.values(g.team).filter(t => t === 1).length === 3, JSON.stringify(g.team));
  say('humans are split across the teams', g.team[hid] !== g.team[aid]);
  say('eliminated guest: no pad, watching', !(await b.has('#obJoy')) && (await until(() => b.has('#obCv.spec'), 4000, 80)));
  await still(h); for (const c of [h, a]) await live(c, 2); await sleep(500);
  // 客人推球 → 房主算 → 大家看到球动
  const ps = await X(a, () => { const P = window.__party, o = P.x('ob'), t = P.state().g.team[P.me.id], sg = t === 1 ? -1 : 1; Object.assign(o.me, { x: 0, z: sg * (o.ball.r + 0.6), y: 0, vx: 0, vz: 0 }); return sg; });
  await ptr(a, '#obJoy', 'pointerdown', 0.5, 0.5); await ptr(a, '#obJoy', 'pointermove', 0.5, 0.1); await until(() => X(h, ps => window.__party.x('ob').ball.z * -ps > 1, ps), 12000, 100); await sleep(400);
  const bzs = await Promise.all([h, a, b].map(c => X(c, () => window.__party.x('ob').ball.z)));
  await X(a, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 })));
  say('guest pushes the ball: host moves it, everyone sees it', bzs[0] * -ps > 0.8 && Math.abs(bzs[1] - bzs[0]) < 1 && Math.abs(bzs[2] - bzs[0]) < 1, bzs.map(v => v.toFixed(2)).join(','));
  await a.shot('rush_net_ball'); await b.shot('rush_net_ball_spec');
  await X(h, sg => { const B = window.__party.x('ob').ball; B.z = -sg * 13.8; B.vz = -sg * 3; B.x = 0; }, ps);
  for (const c of [h, a, b]) await until(async () => (await G(c)).round === 3, 6000, 80);
  g = await G(h); say("ball over the line → the guest's team goes to the final, host is out", g.round === 3 && g.alive.length === 3 && g.alive.includes(aid) && !g.alive.includes(hid) && g.out[hid].r === 2, JSON.stringify(g.alive.map(id => id.slice(0, 3))));
  // 决赛：房主淘汰了，可是电脑还是他在算；小明掉线 → 6 秒没消息当他掉下去
  await still(h); for (const c of [h, a]) await live(c, 3);
  say('eliminated host still runs the computers (guest sees them)', (await h.has('#obCv.spec')) && !!(await until(() => X(a, ids => ids.every(id => { const p = window.__party.x('obOf')(id); return p && p.tx != null; }), g.alive.filter(id => id !== aid)), 4000, 80)));
  await a.page.close();
  g = await until(async () => { const g = await G(h); return (g.x.includes(aid) || g.ph === 'over') && g; }, 14000, 100);
  say('guest drops out in a survival round → counted as fallen', !!g && (g.x.includes(aid) || (g.out[aid] && g.out[aid].r === 3)), JSON.stringify(g && { x: g.x.length, ph: g.ph }));
  if (g && g.ph !== 'over') { const left = g.alive.filter(id => !g.x.includes(id)); await toVoid(h, left.slice(1)); }
  for (const c of [h, b]) await until(async () => (await G(c)).ph === 'over', 6000, 80);
  g = await G(h); const gb = await G(b);
  say('game over on host and guest, same winner (a computer)', g.ph === 'over' && gb.ph === 'over' && g.win === gb.win && g.win.startsWith('bot') && g.rank.length === 8);
  st = await h.st(); say('points: humans ranked among humans', (st.night || {})[aid] === 3 && (st.night || {})[hid] === 2 && (st.night || {})[bid] === 1, JSON.stringify(st.night));
  await sleep(4200); say('end card: host has the buttons, guest waits', (await h.has('#obAgain')) && !(await b.has('#obAgain')) && (await b.has('#obEnd .wait')));
  await b.shot('rush_net_end');
  // 再来一局（赛跑）：客人到终点 → 房主记他过关
  await X(h, () => { window.__obKinds = ['climb', 'floor', 'tilt']; }); await h.click('#obAgain', 1200);
  await still(h); for (const c of [h, b]) await live(c, 1);
  await toFin(b); await sleep(150); await ptr(b, '#obJoy', 'pointerdown', 0.5, 0.5); await ptr(b, '#obJoy', 'pointermove', 0.5, 0.1);
  g = await until(async () => { const g = await G(h); return g.q.includes(bid) && g; }, 6000, 60);
  say('guest crosses the line → host records it', !!g && g.q[0] === bid, JSON.stringify([g && g.q, (await G(h)).q, bid, await X(b, () => { const m = window.__party.x('ob').me; return m && { z: +m.z.toFixed(1), y: +m.y.toFixed(1), fin: m.fin, gnd: m.gnd }; })]));
  const mid = () => X(h, () => document.querySelector('#obMid').textContent), t6 = Date.now(), sixth = await until(async () => /1 \/ 6/.test(await mid()), 2000, 40); /* 上面那格每 0.1 秒才更新一次 */
  say('host HUD shows 1 / 6 soon after', !!sixth, [await mid(), Date.now() - t6 + ' ms']);
  await X(h, () => window.__party.lobby.toLobby()); await sleep(500);
  say('lobby again on both', (await h.st()).phase === 'lobby' && (await b.st()).phase === 'lobby' && await X(b, () => window.__party.x('ob') === null));
  await h.page.close(); await b.page.close();

  // ═══ 7) ✈️ 离线模式：整局对电脑，不碰网络 ═══
  const o = await client('飞机上'); const onet = []; await X(o, () => window.__party.x('home')()); await sleep(400);
  await o.page.route('**/*', r => { const q = r.request(), t = q.resourceType(); if (['document', 'script', 'stylesheet', 'font', 'image'].includes(t)) return r.fallback(); onet.push(t + ' ' + q.url()); return r.abort(); });
  await o.ev(() => { localStorage.setItem('pg.offline', '1'); location.href = location.pathname; }).catch(() => {});
  await o.page.waitForSelector('#offGo', { timeout: 15000 }); await o.click('#offGo', 1500);
  say('offline mode room', /^OF/.test((await o.st()).code) && (await o.ev(() => window.__jkOff)) === 'flag');
  say('offline: the game is in the list', await X(o, () => !!document.querySelector('[data-game="rush"], [data-g="rush"]') || !!window.__party.GAMES.rush));
  await o.page.context().setOffline(true);
  await calm(o, ['climb', 'tilt', 'floor']);
  await X(o, () => window.__party.lobby.pickGame('rush')); await sleep(300); await X(o, () => window.__party.lobby.start()); await sleep(1500);
  st = await o.st(); const oid = await meId(o);
  say('offline: starts with 7 computers', st.phase === 'play' && st.game === 'rush' && st.g.ids.length === 8, st.g.ids.length);
  await live(o, 1); await sleep(6000); // 电脑真的在跑
  st = await o.st(); say('offline: still in the game after 6s (not kicked home)', st.phase === 'play' && (await o.has('#obCv')));
  await o.shot('rush_offline');
  await still(o); g = await G(o); await toFin(o, [oid, ...g.alive.filter(id => id !== oid && !g.q.includes(id))].slice(0, 6 - g.q.length)); // 第 1 关：我 + 几个电脑到终点
  g = await until(async () => { const g = await G(o); return g.round === 2 && g; }, 6000, 60); await still(o); await live(o, 2);
  await toVoid(o, g.alive.filter(id => id !== oid).slice(0, 3)); // 第 2 关：我留下
  g = await until(async () => { const g = await G(o); return g.round === 3 && g; }, 6000, 60); await still(o); await live(o, 3);
  say('offline: I am in the final', !!g && g.alive.includes(oid) && g.alive.length === 3);
  await toVoid(o, g.alive.filter(id => id !== oid)); // 决赛：我赢
  g = await until(async () => { const g = await G(o); return g.ph === 'over' && g; }, 6000, 60);
  say('offline: I win the crown', !!g && g.win === oid && g.rank[0] === oid);
  await sleep(1500); await o.shot('rush_offline_crown'); await sleep(2500);
  say('offline: end card shows me as 布丁王', (await o.has('#obEnd')) && /布丁王/.test(await X(o, () => document.querySelector('#obEnd .erow').textContent)));
  say('offline: no network requests at all', onet.length === 0, onet.slice(0, 4).join(' '));
  await o.page.context().setOffline(false);

  // ═══ 8) 镜头：沿着每一关走一遍，场景不可以挡住主角 / 塞满画面中间（超过 0.3 秒就算坏） ═══
  const cm = await client('镜头'); const cid = await meId(cm);
  const camCheck = async kind => { for (const [w, h] of [[390, 760], [740, 360]]) { await cm.page.setViewportSize({ width: w, height: h }); await sleep(500); const r = await X(cm, camWalk);
    say(`camera ${kind} ${w}×${h}: scenery never covers the pudding for more than 0.3s`, r.steps > 100 && r.coverMax <= 0.3, JSON.stringify([r.steps, r.cover, r.coverMax, r.where]));
    say(`camera ${kind} ${w}×${h}: nothing close fills the middle of the screen for more than 0.3s`, r.fillMax <= 0.3, JSON.stringify([r.fill, r.fillMax, r.whereF])); } };
  const camShot = async (name, where) => { // 把我搬去那里，等镜头跟上，直 + 横各拍一张（给人看的）
    for (const [w, h, sf] of [[390, 760, 'p'], [740, 360, 'l']]) { await cm.page.setViewportSize({ width: w, height: h }); await sleep(300);
      await X(cm, where => { const P = window.__party, o = P.x('ob'), L = o.L, hs = L.obs.filter(q => q.t === 'ham'), pa = L.path.map(i => L.plats[i]);
        const p = where === 'ham' ? { x: 0.5, y: 0.2, z: hs[2].z - 2.2 } : where === 'mid' ? { x: pa[6].cx, y: pa[6].cy + 0.3, z: pa[6].cz + 1 } : where === 'fin' ? { x: 1, y: L.finY + 0.2, z: L.fin + 1.4 } : {};
        if (o.me) Object.assign(o.me, p, { vx: 0, vy: 0, vz: 0, st: 0, dv: 0, imm: 9 }); }, where); await sleep(1100); await cm.shot(`rush_cam_${name}_${sf}`); } };
  const camGame = async kinds => { await calm(cm, kinds); await X(cm, () => window.__party.lobby.pickGame('rush')); await sleep(300); await X(cm, () => window.__party.lobby.start()); await sleep(700); await until(() => X(cm, () => !!window.__party.x('ob').r3), 8000, 100); await still(cm); await live(cm, 1); };
  const camNext = async r => { let g = await G(cm); const others = g.alive.filter(id => id !== cid && !g.q.includes(id) && !g.x.includes(id)); // 让这一关结束，我一定留下
    if (await X(cm, () => !!window.__party.x('ob').L.race)) await toFin(cm, [cid, ...others].slice(0, g.need)); else await toVoid(cm, others.slice(0, g.alive.length - g.need));
    g = await until(async () => { const g = await G(cm); return g.round === r && g; }, 8000, 60); await still(cm); await live(cm, r); return g; };
  await camGame(['spin', 'climb', 'tilt']);
  say('camera test: 3D scene is up', await X(cm, () => { const o = window.__party.x('ob'); return !!o.r3 && o.r3.hm.length === 4 && !!o.r3.arch; }));
  await camCheck('spin'); await camShot('ham', 'ham');
  // 我刚过第 3 个大锤（横屏）：前面的大锤和终点门照画（实心）；过了的（在镜头和我中间）全部收起来
  const hv = await X(cm, () => { const o = window.__party.x('ob'), hm = o.r3.hm.slice().sort((a, b) => b.o.z - a.o.z); return { z: +o.me.z.toFixed(1), hm: hm.map(q => ({ z: q.o.z, g: q.g.visible ? +q.mg[0].opacity.toFixed(2) : 0, fr: q.fr.visible ? +q.mf[0].opacity.toFixed(2) : 0 })), arch: o.r3.arch.g.visible && o.r3.arch.mats[0].opacity === 1 }; });
  say('past a hammer gate: hammers ahead of me and the finish gate stay solid', hv.hm.filter(q => q.z < hv.z - 1).length === 1 && hv.hm.filter(q => q.z < hv.z - 1).every(q => q.g === 1 && q.fr === 1) && hv.arch, JSON.stringify(hv));
  say('past a hammer gate: every gate between the camera and me is put away', hv.hm[0].g === 0 && hv.hm[0].fr === 0 && hv.hm[1].g === 0 && hv.hm[1].fr === 0 && hv.hm[2].g < 0.3 && hv.hm[2].fr < 0.3, JSON.stringify(hv.hm.slice(0, 3))); await camShot('spin_fin', 'fin');
  g = await camNext(2); say('camera test: round 2 is the climb', !!g && g.kind === 'climb' && g.alive.includes(cid));
  await camCheck('climb'); await camShot('climb', 'mid'); await camShot('climb_fin', 'fin');
  say('finish gate ahead of me is drawn solid', await X(cm, () => { const a = window.__party.x('ob').r3.arch; return a.g.visible && a.mats.every(m => m.opacity === 1 && !m.transparent); }));
  g = await camNext(3); say('camera test: the final is the tilting disc', !!g && g.kind === 'tilt' && g.alive.includes(cid));
  await camCheck('tilt'); await camShot('final', '');
  g = await G(cm); await toVoid(cm, g.alive.filter(id => id !== cid)); await until(async () => (await G(cm)).ph === 'over', 6000, 80); await sleep(400); await camShot('crown', '');
  await X(cm, () => window.__party.lobby.toLobby()); await sleep(500);
  await camGame(['floor', 'ball', 'tilt']); await camCheck('floor'); await camShot('floor', '');
  g = await camNext(2); say('camera test: round 2 is the ball', !!g && g.kind === 'ball' && g.alive.includes(cid));
  await camCheck('ball');
  await X(cm, () => { const o = window.__party.x('ob'), B = o.ball; B.x = 0; B.z = 0; Object.assign(o.me, { x: 0.4, z: -o.flip * 3.2 }); }); await sleep(400); // 我站在大球后面（从镜头看）
  say('big ball between the camera and me turns see-through', await X(cm, () => { const mt = window.__party.x('ob').r3.ballM.material; return mt.transparent && mt.opacity < 0.5; }), await X(cm, () => window.__party.x('ob').r3.ballM.material.opacity.toFixed(2)));
  // 真的画成半透明吗：读我身上那一点的颜色（有球 / 把球藏起来 / 球调成实心），有球的颜色要在另外两个中间
  const px = await X(cm, () => { const o = window.__party.x('ob'), r3 = o.r3, T = r3.T, gl = r3.renderer.getContext(), m = o.me, v = new T.Vector3(m.x, m.y + 0.5, m.z).project(r3.cam), mt = r3.ballM.material;
    const x = Math.round((v.x + 1) / 2 * gl.drawingBufferWidth), y = Math.round((v.y + 1) / 2 * gl.drawingBufferHeight), rd = () => { r3.renderer.render(r3.scene, r3.cam); const b = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return [b[0], b[1], b[2]]; };
    const col = mt.color.getHex(); mt.color.setHex(0x1030ff); /* 球先涂成蓝色：跟黄色的布丁差很多，比较看得出来 */ const a = rd(); r3.ballM.visible = false; const b = rd(); r3.ballM.visible = true; const op = mt.opacity; mt.opacity = 1; const c = rd(); mt.opacity = op; mt.color.setHex(col); const d = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]);
    return { a, b, c, ab: d(a, b), ac: d(a, c), bc: d(b, c) }; });
  say('see-through ball really draws see-through (pixel on me: between "no ball" and "solid ball")', px.bc > 120 && px.ab > 0.12 * px.bc && px.ab < 0.7 * px.bc && px.ac > 0.3 * px.bc, JSON.stringify(px));
  await camShot('ball', '');
  await X(cm, () => window.__party.lobby.toLobby()); await sleep(400); await cm.page.close();

  const errs = await done([]);
  console.log(fails ? `\n${fails} FAIL` : '\nall ok'); console.log('ERRORS', JSON.stringify(errs));
  process.exit(fails || errs.length ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', e && e.stack || e); process.exit(1); });
