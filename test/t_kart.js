// 🏎️ 漂移小车（2026-12-22 加）：一个人对电脑（不用网络）、转弯 / 甩尾喷火 / 加速带 / 跳台 / 障碍 / 水坑 / 礼物盒、5 种道具（被打的人自己判定）、
// 方向反了的提醒、算圈 + 跑完 + 结算 + 今晚积分、按钮不挡 HUD（直 390×760、横 740×360 / 844×390）、⚙️ 设定（拖方向盘、🌀 倾斜手机转弯，默认关、存在这台手机）、
// 准备画面可以先选转弯方式、2 个真人 + 电脑联机、红蓝组队、3D 载不到 / 太卡 → 2D、✈️ 离线模式整局。
const { boot, client, sleep, done } = require('./lib');
const X = (c, f, a) => c.ev(f, a);
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const until = async (f, ms = 3000, step = 50) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const meId = c => X(c, () => window.__party.me.id);
// 测试中：3D 不要因为测试机慢自己换 2D、电脑先停着不用道具
const calm = (c, off = 1) => X(c, off => { const P = window.__party, k = P.x('kat'); P.x('KAT').SLOW = 9; if (k) { k.botsHold = 1; k.botsOff = off; } }, off);
const go = c => X(c, () => { const k = window.__party.x('kat'); if (k.tOff < 4) k.tOff = 4.05; }); // 跳过倒数
const car = (c, id) => X(c, id => { const P = window.__party, k = P.x('kat'), m = id ? P.x('katOf')(id) : k.me, r = v => Math.round(v * 100) / 100; return m && { x: r(m.x), z: r(m.z), h: r(m.h), v: r(m.v), y: r(m.y || 0), tot: r(m.tot), i: m.i, bo: r(m.bo || 0), bk: m.bk, sp: r(m.sp || 0), inv: r(m.inv || 0), sn: r(m.sn || 0), sh: r(m.sh || 0), sl: r(m.sl || 0), dr: m.dr, dd: m.dd, dc: r(m.dc || 0), it: m.it, itR: r(m.itR || 0), ww: r(m.ww || 0), fin: m.fin, lapN: m.lapN, cut: m.cut, sur: m.sur }; }, id);
const put = (c, f, lat = 0, v = 22, id) => X(c, ([f, lat, v, id]) => { const P = window.__party, k = P.x('kat'), m = id ? k.bots[id] : k.me; P.x('katPut')(m, f <= 1 ? Math.round(f * k.T.N) : f, lat, v); Object.assign(m, { sp: 0, inv: 0, sn: 0, sl: 0, bo: 0, bump: 0, st: 0 }); return m.i; }, [f, lat, v, id]);
const lapAt = (c, lap, f, id) => X(c, ([lap, f, id]) => { const P = window.__party, k = P.x('kat'), m = id ? k.bots[id] : k.me; P.x('katPut')(m, Math.round(f * k.T.N), 0, 24); m.tot = lap * k.T.N + m.pr; m.lapN = lap; Object.assign(m, { sp: 0, inv: 0, sn: 0 }); }, [lap, f, id]); // 摆到第 lap+1 圈、一圈的 f 那里
const inp = (c, o) => X(c, o => Object.assign(window.__party.x('kat').in, o), o);
const feedTxt = c => X(c, () => window.__party.x('kat').feed.map(f => f.h.replace(/<[^>]+>/g, '')).join(' | '));
// 按钮有没有盖住 HUD（名次、圈数、小地图、消息、中间的字、方向反了），按钮之间有没有叠、有没有跑出画面
const hudHit = (c, warn) => X(c, warn => {
  if (warn) { const e = document.querySelector('#katWarn'); e.classList.add('on'); e.textContent = '↩️ 方向反了！'; }
  const bad = [], hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, vis = e => e && e.offsetParent && getComputedStyle(e).display !== 'none';
  const rect = (q, e) => { const r = e.getBoundingClientRect(); return { n: q, x: r.left, y: r.top, w: r.width, h: r.height }; };
  const btn = ['#katL', '#katR', '#katWheel', '#katDrift', '#katItem', '#katSet', '#katCtr'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e)).map(([q, e]) => rect(q, e));
  const box = ['#katPos', '#katLap', '#katMap', '#katFeed', '#katMsg', '#katWarn'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e) && e.getBoundingClientRect().height > 2).map(([q, e]) => rect(q, e));
  for (const b of btn) { if (b.x < 0 || b.y < 0 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) bad.push(b.n + ' off screen'); for (const o of box) if (hit(b, o)) bad.push(b.n + ' covers ' + o.n); for (const o of btn) if (o !== b && o.n > b.n && hit(b, o)) bad.push(b.n + ' on ' + o.n); }
  for (const o of box) { if (o.x < -1 || o.x + o.w > innerWidth + 1) bad.push(o.n + ' off screen'); for (const q of box) if (q.n > o.n && hit(o, q)) bad.push(o.n + ' on ' + q.n); }
  return { bad, btn: btn.length, boxes: box.map(b => b.n).join(',') };
}, warn);
const fillFeed = c => X(c, () => { const k = window.__party.x('kat'); k.feed = []; for (let i = 0; i < 3; i++) k.feed.push({ h: `📢 <b>一个名字很长的人</b> 震到 <b>电脑 ${i + 1} 号也很长</b>`, t: performance.now(), me: !i }); k.feedDirty = 1; });
const use = (c, k) => X(c, k => { const P = window.__party, m = P.x('kat').me; m.it = k; m.sp = 0; return P.x('katUse')(m); }, k);

const T0 = Date.now();
(async () => {
  await boot({ lat: 20 });
  // ═══ 1) 一个人对电脑：电脑补到 6 台、不用网络、3D、倒数 ═══
  const s = await client('一个人'); const sid = await meId(s);
  const net = []; s.page.on('request', q => { const d = q.postData() || ''; if (/"t":"kat|"game":"kart"/.test(d)) net.push(q.url().replace(/^https?:\/\/[^/]+/, '') + ' ' + d.slice(0, 60)); });
  say('game is listed: key kart, 1–8 players', await X(s, () => { const G = window.__party.GAMES.kart; return !!G && G.min === 1 && G.max === 8 && G.name === '漂移小车'; }));
  say('4 tracks, each with pads, a jump, boxes, moving hazards, puddles and a shortcut', await X(s, () => [0, 1, 2, 3].every(i => { const T = window.__party.x('katTrack')(i); return T.pads.length >= 2 && T.jumps.length >= 1 && T.boxes.length >= 9 && T.mov.length >= 2 && T.pud.length >= 2 && T.cuts.length === 1 && T.cuts[0].len < (T.cuts[0].b - T.cuts[0].a) * T.ds - 15; })));
  await X(s, () => window.__party.lobby.pickGame('kart')); await sleep(300); await X(s, () => window.__party.lobby.opt('kart', 'trk', 0)); await sleep(300);
  say('settings: track / laps / computers / level / mode', await X(s, () => ['kart:trk:rand', 'kart:trk:3', 'kart:laps:5', 'kart:fill:8', 'kart:lv:hard', 'kart:mode:team'].every(k => document.querySelector(`[data-opt="${k}"]`))));
  await X(s, () => window.__party.lobby.start()); await sleep(900);
  let st = await s.st(); const bots = st.g.ids.filter(id => id !== sid);
  say('solo start: phase play, game kart (no ready screen alone)', st.phase === 'play' && st.game === 'kart' && !st.rdy);
  say('solo: computers fill to 6 cars, 3 laps, track 0', st.g.ids.length === 6 && bots.every(id => id.startsWith('bot')) && st.g.laps === 3 && st.g.trk === 0, st.g.ids.length);
  say('solo: plays without network (local mode)', await X(s, () => window.__party.x('katLocal')()));
  await calm(s); net.length = 0;
  say('pad + HUD there', (await s.has('#katL')) && (await s.has('#katR')) && (await s.has('#katDrift')) && (await s.has('#katItem')) && (await s.has('#katPos')) && (await s.has('#katLap')) && (await s.has('#katMap')) && (await s.has('#katSet')));
  await sleep(900); say('3D on', await X(s, () => !!window.__party.x('kat').r3), await s.has('#katCv canvas.kat3d'));
  await s.shot('kart_count');
  const cd = await X(s, () => document.querySelector('#katMsg').textContent);
  say('countdown: track, laps, how to steer', /椰林海湾/.test(cd) && /3 圈/.test(cd) && /你只管转弯/.test(cd) && /按钮/.test(cd), cd.slice(0, 60));
  let c0 = await car(s); say('nobody moves during the countdown', c0.v === 0 && c0.tot < 0, JSON.stringify([c0.v, c0.tot]));
  let L = await hudHit(s); say('portrait countdown: buttons clear of HUD', L.btn >= 5 && L.bad.length === 0 && /Msg/.test(L.boxes), JSON.stringify(L));
  // ═══ 2) 开跑：自己会加油、按钮 / 键盘转弯 ═══
  await go(s); await sleep(1200); c0 = await car(s);
  say('GO: the car accelerates by itself', c0.v > 8 && c0.tot > -15, JSON.stringify([c0.v, c0.tot]));
  await put(s, 0.97, 0, 20); const h0 = (await car(s)).h;
  await s.page.locator('#katR').dispatchEvent('pointerdown', { pointerId: 5 }); await sleep(350);
  say('hold ▶: button lit, car turns right', (await X(s, () => window.__party.x('kat').in.r === 1 && document.querySelector('#katR').classList.contains('on'))) && (await car(s)).h < h0 - 0.2, ((await car(s)).h - h0).toFixed(2));
  await X(s, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 5 }))); await sleep(60);
  say('let go: stops turning', await X(s, () => window.__party.x('kat').in.r === 0 && !document.querySelector('#katR').classList.contains('on')));
  await put(s, 0.97, 0, 20); await s.page.keyboard.down('ArrowLeft'); await sleep(350); const hk = (await car(s)).h; await s.page.keyboard.up('ArrowLeft');
  say('keyboard ← turns left', hk > h0 + 0.2, (hk - h0).toFixed(2));
  // ═══ 3) 甩尾：按住 + 转弯 → 充能；放手 → 喷火（小 / 大）═══
  await put(s, 0.96, 3, 26); await inp(s, { r: 1, d: 1 }); await sleep(450); c0 = await car(s);
  say('hold 💨 while turning: drifting, charge goes up', c0.dr === 1 && c0.dd === 1 && c0.dc > 0.2, JSON.stringify([c0.dr, c0.dd, c0.dc]));
  say('drift button shows the charge ring', +(await X(s, () => document.querySelector('#katDrift').style.getPropertyValue('--cd'))) > 0.1);
  await X(s, () => { window.__party.x('kat').me.dc = 0.7; }); await inp(s, { r: 0, d: 0 }); await sleep(120); c0 = await car(s);
  say('let go after a short drift: small boost', c0.dr === 0 && c0.bo > 0.4 && c0.bo <= 0.7 && c0.bk === 1.3, JSON.stringify([c0.bo, c0.bk]));
  await put(s, 0.96, 3, 26); await inp(s, { r: 1, d: 1 }); await sleep(300); await X(s, () => { window.__party.x('kat').me.dc = 1.4; }); await inp(s, { r: 0, d: 0 }); await sleep(120); c0 = await car(s);
  say('long drift: big boost', c0.bo > 0.9 && c0.bk === 1.42, JSON.stringify([c0.bo, c0.bk]));
  await put(s, 0.96, 0, 26); await inp(s, { d: 1 }); await sleep(300); say('💨 without turning does nothing', (await car(s)).dr === 0); await inp(s, { d: 0 });
  // ═══ 4) 赛道上的东西：加速带、跳台、会动的障碍、水坑、礼物盒 ═══
  const TR = await X(s, () => { const T = window.__party.x('kat').T; return { N: T.N, pads: T.pads.map(p => [p.i, p.lat]), jump: T.jumps[0].i, box: T.boxes[1].i, mov: T.mov.map(m => m.i), pud: T.pud.map(p => [p.i, p.lat]), cut: [T.cuts[0].a, T.cuts[0].b, T.cuts[0].N] }; });
  await put(s, TR.pads[0][0] - 4, TR.pads[0][1], 20); c0 = await until(async () => { const c = await car(s); return c.bo > 0.5 && c; }, 1500);
  say('boost pad: speed burst', !!c0 && c0.bk >= 1.38, JSON.stringify(c0 && [c0.bo, c0.bk]));
  await sleep(700); say('boosted car goes faster than normal top speed', (await car(s)).v > 28, (await car(s)).v);
  await put(s, TR.jump - 6, 0, 27); c0 = await until(async () => { const c = await car(s); return c.y > 0.8 && c; }, 2000, 30);
  say('jump: the car flies', !!c0, JSON.stringify(c0 && c0.y)); await s.shot('kart_jump');
  c0 = await until(async () => { const c = await car(s); return c.y === 0 && c; }, 2500, 30); say('lands past the creek with a little boost', !!c0 && c0.i >= TR.jump + 8 && c0.bo > 0, JSON.stringify(c0 && [c0.i - TR.jump, c0.bo]));
  const onMov = () => X(s, () => { const P = window.__party, k = P.x('kat'), T = k.T, m = T.mov[0], lat = P.x('katMovAt')(T, m, P.x('katEl')(P.x('katG')()))[2]; P.x('katPut')(k.me, m.i, lat, 20); });
  await put(s, 0.5, 0, 20); await onMov(); await sleep(150); c0 = await car(s);
  say('moving hazard (crab): spin out', c0.sp > 0.5 && c0.inv > 1.5 && /撞到螃蟹/.test(await feedTxt(s)), JSON.stringify([c0.sp, c0.inv, await feedTxt(s)]));
  say('hit: red flash on screen', await X(s, () => document.querySelector('#katCv').classList.contains('hurt') || window.__party.x('kat').hurt > 0));
  await sleep(1250); await X(s, () => { window.__party.x('kat').me.sp = 0; }); const inv1 = (await car(s)).inv; await X(s, () => { const P = window.__party, k = P.x('kat'), T = k.T, m = T.mov[0], lat = P.x('katMovAt')(T, m, P.x('katEl')(P.x('katG')()))[2]; P.x('katPut')(k.me, m.i, lat, 20); }); await sleep(120);
  say('just after a hit: safe for a moment (no second spin)', inv1 > 0 && (await car(s)).sp === 0, inv1);
  await put(s, 0.5, 0, 20); await X(s, () => { window.__party.x('kat').me.sh = 5; }); await onMov(); await sleep(150); c0 = await car(s);
  say('🫧 shield blocks one hit and pops', c0.sp === 0 && c0.sh === 0 && /挡住了/.test(await feedTxt(s)), JSON.stringify([c0.sp, c0.sh]));
  await put(s, TR.pud[0][0], TR.pud[0][1], 20); await sleep(120); say('puddle: slippery', (await car(s)).sl > 0.2);
  await X(s, () => { window.__party.x('kat').force = 'horn'; }); await put(s, TR.box - 3, 0, 20);
  c0 = await until(async () => { const c = await car(s); return c.itR > 0 && c; }, 1500, 30); say('gift box: item roulette starts', !!c0);
  say('the box disappears for a moment', await X(s, () => { const k = window.__party.x('kat'); return k.boxT[1] > performance.now() && k.r3.boxes[1].visible === false; }));
  c0 = await until(async () => { const c = await car(s); return c.it && c; }, 2000); await sleep(120);
  say('roulette ends: got the item, button shows it', !!c0 && c0.it === 'horn' && (await X(s, () => document.querySelector('#katItem').classList.contains('has') && document.querySelector('#katItemE').textContent === '📢' && document.querySelector('#katItemT').textContent === '大喇叭')), c0 && c0.it);
  // ═══ 5) 道具 ═══
  const [b1, b2, b3, b4] = bots; let myI = await put(s, 0.05, 0, 20); await put(s, myI + 3, 3, 0, b1); await put(s, myI + 40, 0, 0, b2);
  await s.page.locator('#katItem').dispatchEvent('pointerdown', { pointerId: 6 }); await sleep(150);
  let cb = await car(s, b1), cf = await car(s, b2);
  say('📢 horn: spins the computer next to me, not the far one', cb.sp > 0.5 && cf.sp === 0 && (await car(s)).it === null && /震到/.test(await feedTxt(s)), JSON.stringify([cb.sp, cf.sp, await feedTxt(s)]));
  await s.shot('kart_horn');
  await use(s, 'shield'); c0 = await car(s); say('🫧 shield: on for 9 seconds', c0.sh > 8 && c0.sh <= 9 && (await X(s, () => window.__party.x('kat').r3.cars[window.__party.me.id].shield.visible)), c0.sh);
  await put(s, 0.05, 0, 20); await use(s, 'chili'); c0 = await car(s); say('🌶️ chili: long strong boost', c0.bo > 1.5 && c0.bk === 1.5, JSON.stringify([c0.bo, c0.bk]));
  await sleep(600); await s.shot('kart_boost');
  await put(s, 0.08, 0, 20); await use(s, 'soap');
  const soap = await X(s, () => { const k = window.__party.x('kat'), m = k.me, q = k.soaps[0]; return q && { n: k.soaps.length, behind: (q.x - m.x) * Math.sin(m.h) + (q.z - m.z) * Math.cos(m.h), by: q.by }; });
  say('🧼 soap: dropped behind me', !!soap && soap.n === 1 && soap.behind < -1.5 && soap.by === sid, JSON.stringify(soap));
  await sleep(150); await X(s, id => { const k = window.__party.x('kat'), q = k.soaps[0], b = k.bots[id]; window.__party.x('katPut')(b, q.i, q.lat, 0); b.inv = 0; b.sp = 0; k.botsOff = 0; }, b3); await sleep(250);
  cb = await car(s, b3); say('a computer drives over my soap: spins, soap is gone', cb.sp > 0.3 && (await X(s, () => window.__party.x('kat').soaps.length)) === 0 && /踩到/.test(await feedTxt(s)), JSON.stringify([cb.sp, await feedTxt(s)]));
  await calm(s); await lapAt(s, 0, 0.1); await lapAt(s, 0, 0.3, b4); await sleep(350);
  say('rank: the computer ahead is first', (await X(s, () => window.__party.x('kat').rk[0])) === b4);
  await use(s, 'snail'); await sleep(100); cb = await car(s, b4);
  say('🐌 snail: sticks to the leader and slows them', cb.sn > 3 && /黏住/.test(await feedTxt(s)), JSON.stringify([cb.sn, await feedTxt(s)]));
  // 被打的人自己判定：电脑对我用道具
  await put(s, 0.1, 0, 20); await X(s, id => { const P = window.__party, m = P.x('kat').me; m.sh = 0; P.x('katApply')({ t: 'katu', id, k: 'horn', x: m.x + 2, z: m.z }); }, b1); await sleep(100); c0 = await car(s);
  say('a horn next to me: I spin (my phone decides)', c0.sp > 0.5 && /震到 你|震到/.test(await feedTxt(s)), JSON.stringify([c0.sp, await feedTxt(s)]));
  await put(s, 0.1, 0, 20); await X(s, id => { const P = window.__party, m = P.x('kat').me; m.sh = 5; P.x('katApply')({ t: 'katu', id, k: 'horn', x: m.x + 2, z: m.z }); }, b1); await sleep(100); c0 = await car(s);
  say('…with a shield up: blocked', c0.sp === 0 && c0.sh === 0);
  await put(s, 0.1, 0, 20); await X(s, ([id, me]) => window.__party.x('katApply')({ t: 'katu', id, k: 'snail', to: me }), [b1, sid]); await sleep(1500); c0 = await car(s);
  say('a snail on me: slowed, green edge', c0.sn > 1 && c0.v < 27 * 0.66 && (await X(s, () => document.querySelector('#katCv').classList.contains('slug'))), JSON.stringify([c0.sn, c0.v]));
  const far = await X(s, id => { const P = window.__party, m = P.x('kat').me; m.sp = 0; m.inv = 0; P.x('katApply')({ t: 'katu', id, k: 'horn', x: m.x + 40, z: m.z }); return m.sp; }, b1);
  say('a horn far away does nothing', far === 0);
  const roll = await X(s, ([me, b]) => { const P = window.__party, k = P.x('kat'), f = P.x('katRoll'); k.force = null; const cnt = id => { const o = {}; for (let i = 0; i < 400; i++) { const x = f({ id }); o[x] = (o[x] || 0) + 1; } return o; }; const rk = k.rk.filter(x => x !== me); k.rk = [me, ...rk]; const first = cnt(me); k.rk = [...rk, me]; const last = cnt(me); return { first, last }; }, [sid, b1]);
  say('items: the leader never rolls a snail; last place gets far more chili', !roll.first.snail && (roll.last.chili || 0) > (roll.first.chili || 0) * 2 && (roll.last.snail || 0) > 40, JSON.stringify(roll));
  await X(s, id => { const k = window.__party.x('kat'); k.botsHold = 0; k.botsOff = 0; k.bots[id].it = 'chili'; k.bots[id].sn = 0; }, b2);
  say('computers use their items', !!(await until(() => X(s, id => window.__party.x('kat').bots[id].it === null, b2), 6000, 100)));
  await calm(s);
  // ═══ 6) 方向反了：提醒 → 3 秒后帮你转回来 ═══
  await put(s, 0.02, 0, 20); await X(s, () => { const m = window.__party.x('kat').me; m.h += Math.PI; m.va = m.h; }); await sleep(1100);
  say('wrong way: warning shown', (await car(s)).ww > 0.7 && (await X(s, () => document.querySelector('#katWarn').classList.contains('on') && /方向反了/.test(document.querySelector('#katWarn').textContent))));
  await s.shot('kart_wrongway');
  const fixd = await until(() => X(s, () => { const k = window.__party.x('kat'), m = k.me, T = k.T; return m.ww === 0 && Math.sin(m.h) * T.tx[m.i] + Math.cos(m.h) * T.tz[m.i] > 0.8; }), 4000, 80);
  say('after ~3s: turned back the right way', !!fixd); await sleep(200);
  say('warning gone', !(await X(s, () => document.querySelector('#katWarn').classList.contains('on'))));
  // 近路：沙地（没喷火会慢）
  await X(s, () => { const k = window.__party.x('kat'), T = k.T, q = T.cuts[0], m = k.me, j = 8; window.__party.x('katPut')(m, q.a, 0, 20); Object.assign(m, { x: q.px[j], z: q.pz[j], h: Math.atan2(q.tx[j], q.tz[j]) }); m.va = m.h; k.autoMe = 1; }); await sleep(900); c0 = await car(s);
  say('shortcut: on the sand path, slower without a boost', c0.cut === 0 && c0.sur === 2 && c0.v < 27 * 0.7, JSON.stringify([c0.cut, c0.sur, c0.v]));
  c0 = await until(async () => { const c = await car(s); return c.cut === -1 && c.i >= TR.cut[1] - 4 && c; }, 9000, 100);
  say('shortcut: comes back onto the road further along', !!c0, JSON.stringify(c0 && [c0.i, TR.cut[1]]));
  // ═══ 7) 画面：直 / 横，按钮不挡 HUD ═══
  await put(s, 0.2, 0, 22); await fillFeed(s); await sleep(250); L = await hudHit(s, 1); say('portrait play (feed full, wrong-way warning): clear', L.btn >= 5 && L.bad.length === 0 && /Feed/.test(L.boxes) && /Warn/.test(L.boxes), JSON.stringify(L));
  await s.shot('kart_portrait');
  for (const [w, h] of [[740, 360], [844, 390]]) {
    await s.page.setViewportSize({ width: w, height: h }); await sleep(600); await fillFeed(s); await sleep(200);
    L = await hudHit(s, 1); say(`landscape ${w}×${h}: buttons clear of HUD + each other`, L.btn >= 5 && L.bad.length === 0 && /Feed/.test(L.boxes), JSON.stringify(L));
    if (w === 844) await s.shot('kart_land');
  }
  await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(400);
  // ═══ 8) 算圈、跑完、结算 ═══
  await calm(s); await X(s, () => { window.__party.x('kat').autoMe = 1; }); await lapAt(s, 0, 0.96);
  say('crossing the line: lap 2', !!(await until(async () => (await car(s)).lapN === 1, 4000)) && /第 2\/3 圈/.test(await until(() => X(s, () => { const t = document.querySelector('#katLapN').textContent; return /第 2/.test(t) && t; }), 1500) || ''));
  await lapAt(s, 0, 0.5); await lapAt(s, 0, 0.96); await sleep(1500);
  say('going back and crossing again does not count twice', (await car(s)).lapN === 1);
  await lapAt(s, 1, 0.96); await until(async () => (await car(s)).lapN === 2, 4000);
  say('last lap message', !!(await until(() => X(s, () => /最后一圈/.test(document.querySelector('#katMsg').textContent)), 1200, 40)), await X(s, () => document.querySelector('#katMsg').textContent));
  await X(s, () => { const k = window.__party.x('kat'); k.autoMe = 0; k.me.v = 0; }); await lapAt(s, 2, 0.5); await X(s, () => { const k = window.__party.x('kat'); k.me.v = 0; k.botsOff = 0; }); await lapAt(s, 2, 0.97, b1);
  say('a computer finishes first: its time is saved, race goes on', !!(await until(async () => (await s.st()).g.fin[b1], 5000, 100)) && (await s.st()).g.ph === 'play');
  await X(s, () => { window.__party.x('kat').autoMe = 1; }); await lapAt(s, 2, 0.97);
  c0 = await until(async () => { const c = await car(s); return c.fin > 0 && c; }, 4000);
  say('3 laps done: finished, time recorded', !!c0, c0 && c0.fin);
  await until(async () => (await s.st()).g.ph === 'over', 5000, 100); await sleep(400);
  st = await s.st(); say('my time saved in the room', st.g.fin[sid] === c0.fin);
  say('every person done → race over: the computer first, me second', st.g.ph === 'over' && st.g.rank[0] === b1 && st.g.rank[1] === sid && st.g.rank.length === 6, JSON.stringify(st.g.rank.map(x => x.slice(0, 6))));
  const end = await X(s, () => [...document.querySelectorAll('#katCv .endcard .erow')].map(r => r.textContent.replace(/\s+/g, ' ')));
  say('results: times for finishers, % for the rest', end.length === 6 && /\d:\d\d\.\d\d/.test(end[0]) && /\d:\d\d\.\d\d/.test(end[1]) && /没跑完 · \d+%/.test(end[2]) && /没跑完/.test(end[5]), JSON.stringify(end.slice(0, 3)));
  say('tonight points: best person +3', (st.night || {})[sid] === 3 && st.last && st.last.game === 'kart', JSON.stringify(st.night));
  say('host buttons: again / lobby', (await s.has('#katAgain')) && (await s.has('#katLobby')));
  await s.shot('kart_end');
  say('solo game: no broadcast, no save to the server', net.length === 0, net.slice(0, 3).join(' | '));
  // ═══ 9) ⚙️ 设定：拖方向盘、倾斜手机转弯 ═══
  await s.click('#katAgain', 900); st = await s.st(); say('again: new race', st.phase === 'play' && st.g.ph === 'play' && !Object.keys(st.g.fin).length);
  await calm(s); await go(s); await sleep(300);
  say('defaults: buttons, tilt off', await X(s, () => { const S = window.__party.x('katSet'); return S.ctl === 'btn' && S.tilt === false; }));
  await s.click('#katSet', 250); say('⚙️ opens the settings', await X(s, () => document.querySelector('#katSheet').classList.contains('on')));
  await s.shot('kart_settings');
  await s.click('#katSheet [data-katctl="wheel"]', 300);
  say('pick 🎡 wheel: saved on this phone, wheel on screen, sheet stays open', (await X(s, () => JSON.parse(localStorage.getItem('pg.kart.set')).ctl === 'wheel' && !!document.querySelector('#katWheel') && !document.querySelector('#katL') && document.querySelector('#katSheet').classList.contains('on'))));
  await s.click('#katSetX', 200);
  const wb = await s.page.locator('#katWheel').boundingBox(); await put(s, 0.97, 0, 20); const hw0 = (await car(s)).h;
  await s.page.locator('#katWheel').dispatchEvent('pointerdown', { pointerId: 7, clientX: wb.x + 60, clientY: wb.y + 40 }); await s.page.locator('#katWheel').dispatchEvent('pointermove', { pointerId: 7, clientX: wb.x + 100, clientY: wb.y + 40 }); await sleep(350);
  say('drag the wheel right: steers right', Math.abs((await X(s, () => window.__party.x('kat').in.wh)) - 40 / 52) < 0.02 && (await car(s)).h < hw0 - 0.15, await X(s, () => window.__party.x('kat').in.wh));
  await X(s, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 }))); await sleep(60); say('let go: wheel back to the middle', (await X(s, () => window.__party.x('kat').in.wh)) === 0);
  L = await hudHit(s, 1); say('wheel layout portrait: clear', L.bad.length === 0, JSON.stringify(L));
  await s.page.setViewportSize({ width: 740, height: 360 }); await sleep(500); L = await hudHit(s, 1); say('wheel layout landscape 740×360: clear', L.bad.length === 0, JSON.stringify(L)); await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(400);
  await s.click('#katSet', 250); await s.click('#katOptTilt', 400);
  say('tilt permission refused → switch stays off, buttons keep working', !(await X(s, () => document.querySelector('#katOptTilt').checked)) && (await X(s, () => window.__party.x('katSet').tilt === false)));
  await s.page.context().grantPermissions(['accelerometer', 'gyroscope', 'magnetometer']); // 像手机按了「允许」
  await s.click('#katOptTilt', 400);
  say('permission given → 🌀 tilt on: saved', await X(s, () => window.__party.x('katSet').tilt === true && JSON.parse(localStorage.getItem('pg.kart.set')).tilt === true));
  await X(s, () => { const P = window.__party; P.x('katTiltOn')(); window.removeEventListener('deviceorientation', P.x('kat').tiltL); }); await sleep(1750); // 假装这台手机没有感应器：1.5 秒都没有数据
  say('no sensor data after 1.5s: says so, buttons still work', (await X(s, () => window.__party.x('kat').tiltFail === 1 && /读不到倾斜感应/.test(document.querySelector('#katTyMsg').textContent))));
  await X(s, () => window.__party.x('katTiltOn')());
  await s.click('#katSetX', 150);
  const ori = (be, ga) => X(s, ([be, ga]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: be, gamma: ga })), [be, ga]);
  const steer = () => X(s, () => window.__party.x('katInput')().s);
  await ori(50, 0); say('sensor data arrives: tilt works, level = straight', (await X(s, () => window.__party.x('kat').tiltOk === 1 && !window.__party.x('kat').tiltFail)) && (await steer()) === 0);
  await ori(50, 20); const sR = await steer(); await ori(50, -20); const sL = await steer();
  say('tilt right → steer right, tilt left → steer left', sR > 0.3 && sR < 0.8 && Math.abs(sL + sR) < 1e-6, JSON.stringify([sR, sL]));
  await ori(50, 60); say('big tilt = full lock', (await steer()) === 1);
  await ori(50, 20); await put(s, 0.97, 0, 20); const ht = (await car(s)).h; await sleep(350); say('tilting right really turns the car right', (await car(s)).h < ht - 0.1);
  say('🎯 回正 button is shown while tilt is on', (await X(s, () => getComputedStyle(document.querySelector('#katCtr')).display)) !== 'none');
  await s.page.locator('#katCtr').click(); await sleep(80); say('🎯 回正: this angle is now straight', (await steer()) === 0);
  await ori(50, 30); const s1 = await steer(); await X(s, () => { const e = document.querySelector('#katOptSens'); e.value = 2; e.dispatchEvent(new Event('input')); }); const s2 = await steer();
  say('sensitivity 2× = turns more for the same tilt (saved)', s2 > s1 * 1.5 && (await X(s, () => JSON.parse(localStorage.getItem('pg.kart.set')).sens === 2)), JSON.stringify([s1, s2]));
  say('held sideways (landscape) the other axis is used', await X(s, () => { const f = window.__party.x('katRollDeg'); return Math.abs(f(20, -80, 90) - 20) < 0.01 && Math.abs(f(20, 80, 270) + 20) < 0.01 && Math.abs(f(0, 15, 0) - 15) < 0.01; }));
  await s.shot('kart_tilt');
  await s.click('#katSet', 250); await s.click('#katOptTilt', 250); await X(s, () => { const e = document.querySelector('#katOptSens'); e.value = 1; e.dispatchEvent(new Event('input')); }); await s.click('#katSheet [data-katctl="btn"]', 250); await s.click('#katSetX', 150);
  await ori(50, 40); say('tilt off again: tilting does nothing, ◀ ▶ are back', (await steer()) === 0 && (await s.has('#katL')) && (await X(s, () => window.__party.x('katSet').tilt === false)));
  // 太卡 → 自己换 2D
  await X(s, () => { const P = window.__party; P.x('KAT').SLOW = 0.001; }); await sleep(900);
  say('too slow (< 18 fps): switches to 2D by itself', await X(s, () => { const k = window.__party.x('kat'); return !k.r3 && k.no3d === 1 && !document.querySelector('#katCv canvas.kat3d'); }));
  await sleep(300); await s.shot('kart_2d_auto');
  await X(s, () => window.__party.lobby.toLobby()); await sleep(500);
  say('back to lobby: game cleaned up', await X(s, () => window.__party.x('kat') === null));
  // ═══ 10) 红蓝组队 ═══
  await X(s, () => window.__party.lobby.opt('kart', 'mode', 'team')); await sleep(300); await X(s, () => window.__party.lobby.opt('kart', 'trk', 2)); await sleep(300); await X(s, () => window.__party.lobby.start()); await sleep(1100);
  st = await s.st(); const TM = st.g.team || {}, myT = TM[sid], mates = st.g.ids.filter(id => id !== sid && TM[id] === myT), foes = st.g.ids.filter(id => TM[id] !== myT);
  say('team mode: 3 v 3, track 2', !!st.g.team && mates.length === 2 && foes.length === 3 && st.g.trk === 2, JSON.stringify({ mates: mates.length, foes: foes.length }));
  await calm(s); await go(s); await sleep(300);
  myI = await put(s, 0.05, 0, 20); await put(s, myI + 2, 3, 0, mates[0]); await put(s, myI + 2, -3, 0, foes[0]); await use(s, 'horn'); await sleep(120);
  say('horn does not hit a teammate, hits the other team', (await car(s, mates[0])).sp === 0 && (await car(s, foes[0])).sp > 0.5);
  await X(s, () => { const P = window.__party; P.x('KAT').END_AFTER = 1; P.x('kat').autoMe = 1; }); await lapAt(s, 2, 0.97); await until(async () => (await s.st()).g.ph === 'over', 9000, 100); await sleep(400);
  st = await s.st(); const tp = st.g.tp || [];
  say('team result: points by place, bigger total wins', st.g.ph === 'over' && tp[0] + tp[1] === 21 && st.g.winT === (tp[0] > tp[1] ? 0 : tp[1] > tp[0] ? 1 : TM[st.g.rank[0]]), JSON.stringify({ tp, winT: st.g.winT, myT }));
  say('team end card names the winning team', /(红队|蓝队) 赢了/.test(await X(s, () => document.querySelector('#katCv .endcard h3').textContent)));
  await s.shot('kart_team_end');
  await X(s, () => window.__party.lobby.toLobby()); await sleep(400); await X(s, () => window.__party.lobby.opt('kart', 'mode', 'ffa')); await sleep(300);
  await s.page.close(); // 这台测完了，关掉省内存

  // ═══ 11) 2 个真人 + 电脑：准备画面、位置同步、道具（被打的人判定）、跑完 ═══
  const h = await client('房主'), code = (await h.st()).code, g = await client('朋友', { room: code }); const hid = await meId(h), gid = await meId(g);
  await sleep(600); await X(h, () => window.__party.lobby.pickGame('kart')); await sleep(300); await X(h, () => window.__party.lobby.opt('kart', 'trk', 1)); await sleep(300); await X(h, () => window.__party.lobby.opt('kart', 'laps', 2)); await sleep(300);
  await X(h, () => window.__party.lobby.ready()); await sleep(900);
  say('2 people: ready screen with the steering choice', (await h.has('#rdyBox')) && (await g.has('#katRdy')) && (await g.has('#katRdy [data-katctl="wheel"]')) && (await g.has('#katRdyTilt')));
  await g.shot('kart_ready', true);
  await g.click('#katRdy [data-katctl="wheel"]', 250);
  say('guest picks the wheel on the ready screen: saved on that phone only', (await X(g, () => window.__party.x('katSet').ctl === 'wheel' && document.querySelector('#katRdy [data-katctl="wheel"]').classList.contains('on'))) && (await X(h, () => window.__party.x('katSet').ctl === 'btn')));
  await g.click('#rdyOk', 300); await X(h, () => window.__party.lobby.start()); await sleep(1300);
  st = await h.st(); const hb = st.g.ids.filter(id => id.startsWith('bot'));
  say('networked race: 2 people + 4 computers, 2 laps, night street', st.phase === 'play' && st.g.ids.length === 6 && hb.length === 4 && st.g.laps === 2 && st.g.trk === 1, st.g.ids.length);
  say('not local mode with a friend in', !(await X(h, () => window.__party.x('katLocal')())));
  say('guest got the wheel, host the buttons', (await g.has('#katWheel')) && (await h.has('#katL')));
  await calm(h); await calm(g); await sleep(1200);
  say('host sees the guest, guest sees host + computers (positions arrive)', (await X(h, id => { const p = window.__party.x('kat').pos[id]; return !!p && p.tx != null; }, gid)) && (await X(g, ids => ids.every(id => { const p = window.__party.x('kat').pos[id]; return p && p.tx != null; }), [hid, ...hb])));
  say('computers run on the host phone only', (await X(h, () => Object.keys(window.__party.x('kat').bots).length)) === 4 && (await X(g, () => Object.keys(window.__party.x('kat').bots).length)) === 0);
  await g.shot('kart_net_count');
  await go(h); await go(g); await X(g, () => { window.__party.x('kat').autoMe = 1; const w = window.__kf = { n: 0 }; (function k() { w.n++; requestAnimationFrame(k); })(); }); const t8 = Date.now(); await sleep(2500); const g8 = await car(g), n8 = await X(g, () => window.__kf.n); for (let i = 0; i < 40 && (await car(g)).tot <= 3; i++) await sleep(200); /* 机器慢的时候一秒没几格，车还没开到：最多多等 8 秒，真的卡住一样会红 */
  const gp = await car(g), gh = await car(h, gid);
  say('guest drives; host sees them close to where they really are', gp.tot > 3 && Math.hypot(gp.x - gh.x, gp.z - gh.z) < 9, JSON.stringify([gp.tot, Math.hypot(gp.x - gh.x, gp.z - gh.z).toFixed(1), '2.5 秒时', g8.tot, n8 + ' 格', '一共 ' + (Date.now() - t8) + ' ms']));
  // 道具：朋友按喇叭 → 房主自己的手机判定自己打转；旁边的电脑由房主手机判定
  await X(g, () => { window.__party.x('kat').autoMe = 0; }); const gi = await put(g, 0.1, 0, 0); await put(h, gi + 2, 3, 0); await put(h, gi + 2, -3, 0, hb[0]); await X(g, () => { const m = window.__party.x('kat').me; m.v = 0; }); await sleep(500);
  await X(g, () => { const P = window.__party, m = P.x('kat').me; m.it = 'horn'; }); await g.page.locator('#katItem').dispatchEvent('pointerdown', { pointerId: 8 });
  say('guest horn → host spins on the host phone', !!(await until(async () => (await car(h)).sp > 0.3, 3000, 60)));
  say('…and the computer next to them too (host decides)', (await car(h, hb[0])).sp > 0 || (await car(h, hb[0])).inv > 0);
  say('guest sees who got hit', !!(await until(async () => /震到/.test(await feedTxt(g)), 3000, 80)), await feedTxt(g));
  await put(g, 0.14, 0, 0); await X(g, () => { const P = window.__party, m = P.x('kat').me; m.it = 'soap'; P.x('katUse')(m); });
  const hs = await until(() => X(h, () => { const q = window.__party.x('kat').soaps[0]; return q && q.i != null && { i: q.i, lat: q.lat }; }), 3000, 60);
  say('guest soap shows up on the host phone', !!hs);
  await X(h, q => { const P = window.__party, m = P.x('kat').me; P.x('katPut')(m, q.i, q.lat, 0); m.inv = 0; m.sp = 0; }, hs); await sleep(200);
  say('host drives over it: spins; the soap disappears for the guest too', (await car(h)).sp > 0.3 && !!(await until(() => X(g, () => window.__party.x('kat').soaps.length === 0), 3000, 80)));
  const bx = await X(g, () => { const P = window.__party, k = P.x('kat'), b = k.T.boxes[4]; P.x('katPut')(k.me, b.i - 1, b.lat, 12); return 4; });
  say('guest takes a gift box: gone on the host phone too', !!(await until(() => X(h, i => window.__party.x('kat').boxT[i] > performance.now(), bx), 3000, 60)));
  // 跑完：朋友先到，房主后到 → 结束
  await X(g, () => { window.__party.x('kat').autoMe = 1; }); await lapAt(g, 1, 0.97);
  say('guest finishes: time saved for everyone', !!(await until(async () => (await h.st()).g.fin[gid], 6000, 100)));
  say('guest sees their place while waiting', /🏁 第 1 名/.test(await until(() => X(g, () => { const t = document.querySelector('#katMsg').textContent; return /第 1 名/.test(t) && t; }), 2000) || ''));
  await g.shot('kart_finish'); st = await h.st(); say('race still on until the host finishes', st.g.ph === 'play');
  await X(h, () => { window.__party.x('kat').autoMe = 1; }); await lapAt(h, 1, 0.97);
  await until(async () => (await h.st()).g.ph === 'over', 8000, 100); await sleep(700);
  st = await h.st(); say('everyone done → over: guest 1st, host 2nd', st.g.ph === 'over' && st.g.rank[0] === gid && st.g.rank[1] === hid, JSON.stringify((st.g.rank || []).map(x => x.slice(0, 5))));
  say('tonight points: 3 and 2', st.night[gid] === 3 && st.night[hid] === 2, JSON.stringify(st.night));
  say('both phones show the results; only the host has the buttons', (await g.has('#katCv .endcard')) && (await h.has('#katAgain')) && !(await g.has('#katAgain')));
  await g.shot('kart_net_end');
  await X(g, () => window.__party.x('katSetSave')({ ctl: 'btn' })); await h.page.close(); await g.page.close();

  // ═══ 12) 3D 载不到 → 2D 俯视，照样能玩 ═══
  const f = await client('老手机'); await X(f, () => { window.__katNo3d = 1; });
  await X(f, () => window.__party.lobby.pickGame('kart')); await sleep(300); await X(f, () => window.__party.lobby.opt('kart', 'trk', 1)); await sleep(300); await X(f, () => window.__party.lobby.start()); await sleep(1000);
  await calm(f, 0); await go(f); await X(f, () => { window.__party.x('kat').autoMe = 1; }); await sleep(2500);
  say('2D mode: no three.js, flat canvas has a picture', await X(f, () => { const k = window.__party.x('kat'), c = k.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4000) if (d[i] > 0) n++; return !k.r3 && k.no3d === 1 && n > 50; }));
  c0 = await car(f); say('2D: the race runs (my car and the computers move)', c0.tot > 5 && (await X(f, () => Object.values(window.__party.x('kat').bots).every(b => b.tot > 0))), c0.tot);
  await f.shot('kart_2d');
  L = await hudHit(f, 1); say('2D portrait: buttons clear', L.bad.length === 0, JSON.stringify(L));
  await f.page.setViewportSize({ width: 844, height: 390 }); await sleep(600); L = await hudHit(f, 1); say('2D landscape: buttons clear', L.bad.length === 0, JSON.stringify(L)); await f.shot('kart_2d_land');
  await f.page.setViewportSize({ width: 390, height: 760 });
  // 电脑自己跑完一整圈（不卡墙、不乱转）
  const lapOk = await until(() => X(f, () => { const k = window.__party.x('kat'); return Object.values(k.bots).filter(b => b.lapN >= 1).length >= 3 && k.me.lapN >= 1; }), 45000, 500);
  say('computers (and autopilot) get round a whole lap of the night street', !!lapOk, JSON.stringify(await X(f, () => { const k = window.__party.x('kat'); return [k.me, ...Object.values(k.bots)].map(b => Math.round(b.tot)); })));

  await f.page.close();
  // ═══ 12b) 🇲🇾 老街甘榜：8 台跑完整场、近路、彩蛋（猫、榴莲、电子眼、下雨）、有人离开没关系 ═══
  const y = await client('老街'); await X(y, () => window.__party.lobby.pickGame('kart')); await sleep(300); for (const [k, v] of [['trk', 3], ['fill', 8], ['laps', 2]]) { await X(y, ([k, v]) => window.__party.lobby.opt('kart', k, v), [k, v]); await sleep(150); }
  await X(y, () => window.__party.lobby.start()); await sleep(1500); st = await y.st(); say('old street: track 3, 8 cars, 3D with its own scenery', st.g.trk === 3 && st.g.ids.length === 8 && await X(y, () => !!(window.__party.x('kat').r3 || {}).my), JSON.stringify([st.g.trk, st.g.ids.length]));
  await calm(y); await go(y); const myS = () => X(y, () => { const k = window.__party.x('kat'), M = k.r3.my; return { pop: M.pop.map(p => p.s).join('|'), cat: M.catL > 0 ? M.catL : 0, stT: M.stT, heads: Object.values(M.heads).filter(Boolean).length, cam: M.camN, wet: M.wet, rained: M.rained, rain: M.rain.visible, umb: M.umb.count }; });
  await put(y, 0.94, 5, 18); let m0 = await until(async () => { const m = await myS(); return m.cat && m; }, 3000); say('old street: the cat jumps when a car goes by', !!m0, JSON.stringify(m0 && m0.pop));
  await X(y, () => { const P = window.__party, k = P.x('kat'), M = k.r3.my; P.x('katPut')(k.me, M.P.camI - 3, 0, 30); k.me.bo = 1.5; }); m0 = await until(async () => { const m = await myS(); return m.cam && m; }, 3000, 30); say('old street: speed camera catches a boosting car', !!m0 && /saman/.test(m0.pop), JSON.stringify(m0 && m0.pop));
  await X(y, () => { const P = window.__party, k = P.x('kat'), m = k.T.mov[0], q = P.x('katMovAt')(k.T, m, k.el || 0); P.x('katPut')(k.me, m.i - 2, q[2], 14); k.me.inv = 0; k.me.sh = 0; P.x('katHit')(k.me, 'mov'); k.me.x = q[0]; k.me.z = q[1]; }); m0 = await until(async () => { const m = await myS(); return m.heads && m; }, 2500, 30); say('old street: durian hit makes people hold their nose', !!m0, JSON.stringify(m0 && [m0.pop, m0.heads])); await sleep(2600); say('old street: faces come back', (await myS()).heads === 0);
  await X(y, () => { const k = window.__party.x('kat'); k.botsHold = 0; k.botsOff = 0; k.autoMe = 1; }); m0 = await until(async () => { const m = await myS(); return m.wet && m; }, 45000, 200); await sleep(1500); m0 = await myS(); say('old street: one short rain, umbrellas up', m0.rain && m0.umb >= 7 && /收衫/.test(m0.pop), JSON.stringify(m0)); await y.shot('kart_my_rain'); await sleep(9500); say('old street: rain stops', !(await myS()).rain && !(await myS()).wet);
  let slow = 0; const seen = {}; const fin = await until(async () => { const q = await X(y, () => { const P = window.__party, k = P.x('kat'); return { t: k.T.N, c: Object.entries(k.bots).map(([id, b]) => [id, Math.round(b.tot), b.fin ? 1 : 0, Math.round(b.stuck * 10) / 10]) }; }); for (const [, , f, s] of q.c) if (!f && s > slow) slow = s; Object.assign(seen, { c: q.c }); seen.n = q.t; return q.c.every(b => b[1] >= 2 * q.t); }, 110000, 700); st = await y.st();
  say('old street: all 7 computers get round 2 laps', !!fin, JSON.stringify(seen.c.map(b => +(b[1] / seen.n).toFixed(1)))); say('old street: race ended with everyone ranked', st.g.ph === 'over' && st.g.rank.length === 8, st.g.ph); say('old street: nobody stuck for long', slow < 3, slow);
  await X(y, () => window.__party.x('home')()); await sleep(700); say('old street: leaving is fine', !(await y.has('#katCv'))); await y.page.close();
  // ═══ 12c) 🌃 吉隆坡 KLCC：8 台跑完整场、近路、彩蛋（穿过双塔、最后一圈喷泉）、布景不挡路 ═══
  const z = await client('双塔'); await X(z, () => window.__party.lobby.pickGame('kart')); await sleep(300); for (const [k, v] of [['trk', 4], ['fill', 8], ['laps', 2]]) { await X(z, ([k, v]) => window.__party.lobby.opt('kart', k, v), [k, v]); await sleep(150); }
  await X(z, () => window.__party.lobby.start()); await sleep(1500); st = await z.st(); say('klcc: track 4, 8 cars, 3D with its own scenery', st.g.trk === 4 && st.g.ids.length === 8 && await X(z, () => !!((window.__party.x('kat').r3 || {}).my || {}).kl), JSON.stringify([st.g.trk, st.g.ids.length]));
  const clr = await X(z, () => { const k = window.__party.x('kat'), T = k.T, V = new THREE.Vector3(), bad = {}; let n = 0; const near = (x, z) => { let d = 1e9; for (let i = 0; i < T.N; i++) d = Math.min(d, Math.hypot(T.px[i] - x, T.pz[i] - z)); for (const q of T.cuts) for (let i = 0; i < q.N; i++) d = Math.min(d, Math.hypot(q.px[i] - x, q.pz[i] - z) + T.lim - q.hw); return d; }; const M = k.r3.my; for (const m of [...M.ms, ...M.rs]) { m.updateMatrixWorld(true); const p = m.geometry.attributes.position, I = m.geometry.index, B = new THREE.Vector3(), E = new THREE.Vector3(), L = I ? I.count : p.count, ix = i => (I ? I.getX(i) : i); for (let i = 0; i < L; i++) for (let s = 0; s < 1; s += 1 / 12) { const j = i % 3 === 2 ? i - 2 : i + 1; B.fromBufferAttribute(p, ix(i)); E.fromBufferAttribute(p, ix(j)); V.copy(B).lerp(E, s).applyMatrix4(m.matrixWorld); if (V.y < 1.3 || V.y > 4) continue; n++; const d = near(V.x, V.z); if (d < T.lim - 0.3) bad[Math.round(V.x) + ',' + Math.round(V.z)] = +d.toFixed(1); } } return { n, lim: T.lim, bad: Object.entries(bad).slice(0, 8), c: Object.keys(bad).length }; });
  say('klcc: nothing at car height stands on the road or the shortcut', clr.n > 300 && clr.c === 0, JSON.stringify(clr));
  await calm(z); await go(z); const zS = () => X(z, () => { const k = window.__party.x('kat'), M = k.r3.my; return { pop: M.pop.map(p => p.s).join('|'), br: M.br, jet: M.jetT ? 1 : 0, sy: +M.jet.scale.y.toFixed(2), tz: +M.train.position.z.toFixed(1) }; });
  const z1 = await zS(); await sleep(700); const z2 = await zS(); say('klcc: train and fountain move', z1.tz !== z2.tz && z1.sy !== z2.sy, JSON.stringify([z1, z2]));
  await X(z, () => { const P = window.__party, k = P.x('kat'); P.x('katPut')(k.me, k.r3.my.P.tw - 3, 0, 24); }); let q0 = await until(async () => { const m = await zS(); return m.pop && m; }, 3000, 30); say('klcc: driving under the skybridge says so', !!q0 && /双塔/.test(q0.pop), JSON.stringify(q0)); await z.shot('kart_kl_bridge');
  await X(z, () => { const k = window.__party.x('kat'); k.botsHold = 0; k.botsOff = 0; k.autoMe = 1; }); let zs = 0, jet = 0; const sn = {}; const zf = await until(async () => { const q = await X(z, () => { const k = window.__party.x('kat'); return { t: k.T.N, j: k.r3.my.jetT ? 1 : 0, c: Object.values(k.bots).map(b => [Math.round(b.tot), b.fin ? 1 : 0, Math.round(b.stuck * 10) / 10]) }; }); if (q.j) jet = 1; for (const [, f, s] of q.c) if (!f && s > zs) zs = s; Object.assign(sn, q); return q.c.every(b => b[0] >= 2 * q.t); }, 120000, 500); st = await z.st();
  say('klcc: all 7 computers get round 2 laps', !!zf, JSON.stringify(sn.c.map(b => +(b[0] / sn.t).toFixed(1)))); say('klcc: race ended with everyone ranked', st.g.ph === 'over' && st.g.rank.length === 8, st.g.ph); say('klcc: nobody stuck for long', zs < 3, zs); say('klcc: last lap turns the fountain up', !!jet);
  await X(z, () => window.__party.x('home')()); await sleep(700); say('klcc: leaving is fine', !(await z.has('#katCv'))); await z.page.close();
  // ═══ 13) ✈️ 离线模式：整局对电脑，不碰网络 ═══
  const o = await client('飞机上'); const onet = []; await X(o, () => window.__party.x('home')()); await sleep(400);
  await o.page.route('**/*', r => { const q = r.request(), t = q.resourceType(); if (['document', 'script', 'stylesheet', 'font', 'image'].includes(t)) return r.fallback(); onet.push(t + ' ' + q.url()); return r.abort(); });
  await o.ev(() => { localStorage.setItem('pg.offline', '1'); location.href = location.pathname; }).catch(() => {});
  await o.page.waitForSelector('#offGo', { timeout: 15000 }); await o.click('#offGo', 1500);
  say('offline mode room', /^OF/.test((await o.st()).code) && (await o.ev(() => window.__jkOff)) === 'flag');
  await o.page.context().setOffline(true);
  await X(o, () => window.__party.lobby.pickGame('kart')); await sleep(300); await X(o, () => window.__party.lobby.opt('kart', 'laps', 2)); await sleep(200);
  await X(o, () => window.__party.lobby.start()); await sleep(1500);
  st = await o.st(); const oid = await meId(o);
  say('offline: kart starts with computers', st.phase === 'play' && st.game === 'kart' && st.g.ids.length === 6, st.g.ids.length);
  await X(o, () => { window.__party.x('KAT').SLOW = 9; }); await go(o); await X(o, () => { window.__party.x('kat').autoMe = 1; }); await sleep(8000);
  st = await o.st(); c0 = await car(o); say('offline: still racing after 8s (not kicked home), cars moving', st.phase === 'play' && (await o.has('#katCv')) && c0.tot > 40, c0.tot);
  await X(o, () => { window.__party.x('KAT').END_AFTER = 1; }); await lapAt(o, 1, 0.96);
  await until(async () => (await o.st()).g.ph === 'over', 9000, 100); await sleep(500); st = await o.st();
  say('offline: race plays to the results', st.g.ph === 'over' && st.g.rank.length === 6 && !!st.g.fin[oid] && (await o.has('#katCv .endcard')), JSON.stringify({ ph: st.g.ph, fin: st.g.fin[oid] }));
  await o.shot('kart_offline_end');
  say('offline: no network requests at all', onet.length === 0, onet.slice(0, 4).join(' '));
  await o.page.context().setOffline(false);

  const errs = await done([s, h, g, f, o]); console.log('took', Math.round((Date.now() - T0) / 1000) + 's');
  console.log(fails ? `FAILS ${fails}` : 'ALL OK', '\nERRORS', JSON.stringify(errs));
})();
