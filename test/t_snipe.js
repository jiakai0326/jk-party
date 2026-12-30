// 🎯 孤岛狙击（2026-12-16 加）：一个人对电脑（不用网络）、3 个真人 + 电脑、打中 / 爆头 / 两枪倒、换弹 / 子弹、缩圈扣血、最后站着的赢这局、
// 三局两胜结束 + 今晚积分、红蓝组队（同队打不到）、按钮不挡 HUD（直 390×760、横 740×360 / 844×390）、3D 载不到 → 2D、✈️ 离线模式整局。
// 2026-12-22 第三轮：脸朝哪里 / 瞄你提醒、第三人称、跳 / 翻墙 / 楼梯上屋顶、进屋子打、💨 💣、倒地救人、1 打 2、准备画面每台手机自己的设定。
// 2026-12-22 第二轮：⚔️ 对狙（1 对 1、五局三胜、两边一样的小地图）、🔭 点一下开 / 关镜 + 🔥 开枪、⚙️ 设定（按住开镜放手开枪、🌀 陀螺仪瞄准，默认关、存在这台手机）、离线对狙。
const { boot, client, sleep, done } = require('./lib');
const X = (c, f, a) => c.ev(f, a);
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const until = async (f, ms = 3000, step = 50) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
// 测试中：一局不要时间到、圈先不缩、开镜不晃、不乱飘、3D 不要因为测试机慢自己换 2D、电脑先不动不开枪
const calm = c => X(c, () => { const P = window.__party, Z = P.x('ZJ'), z = P.x('zj'); Z.R_TIME = 900; Z.SWAY = 0; Z.HIP = 0; Z.SLOW = 9; if (!window.__zjZ) { window.__zjZ = 1; P.x('ZJ_Z').concat(P.x('ZJ_ZD')).forEach(s => { s[0] += 1000; s[1] += 1000; }); } if (z) z.botsOff = 1; });
const zoneOn = c => X(c, () => { if (window.__zjZ) { window.__zjZ = 0; window.__party.x('ZJ_Z').concat(window.__party.x('ZJ_ZD')).forEach(s => { s[0] -= 1000; s[1] -= 1000; }); } });
const meId = c => X(c, () => window.__party.me.id);
const live = c => until(() => X(c, () => window.__party.x('zjLive')()), 12000, 100);
const mine = c => X(c, () => { const z = window.__party.x('zj'), m = z.me; return { x: m.x, z: m.z, mag: m.mag, rl: m.rl, bolt: m.bolt, hp: z.hp[window.__party.me.id], sc: m.scoped }; });
const hpOf = (c, id) => X(c, id => window.__party.x('zj').hp[id], id);
const aliveIds = c => X(c, () => { const P = window.__party, G = P.x('zjG')(); return G.ids.filter(id => P.x('zjAlive')(G, id)); });
// 找一个打得到的位置：我在 A、目标在 B（距离 d 米），中间没东西挡。房主那边的电脑直接搬过去；我（射手）是房主就直接搬，不是房主就回传 A 让射手自己搬
const duel = (host, id, d, shooterIsHost = true) => X(host, ([id, d, sh]) => {
  const P = window.__party, z = P.x('zj'), G = P.x('zjG')(), free = P.x('zjFreeAt'), los = P.x('zjLOS'), b = P.x('zjOf')(id), zn = P.x('zjZoneAt')(G, Math.max(0, P.x('zjEl')(G)));
  for (let k = 0; k < 6000; k++) {
    const a = Math.random() * 6.283, r = Math.random() * 60, x = zn.x + Math.cos(a) * r * Math.min(1, zn.r / 70), zz = zn.z + Math.sin(a) * r * Math.min(1, zn.r / 70), a2 = Math.random() * 6.283, x2 = x + Math.cos(a2) * d, z2 = zz + Math.sin(a2) * d;
    if (!free(x, zz, 0.9) || !free(x2, z2, 0.9) || Math.hypot(x2 - zn.x, z2 - zn.z) > zn.r - 2) continue;
    const A = { x, z: zz, c: 0 }; Object.assign(b, { x: x2, z: z2, c: 0, wp: null, tx: x2, tz: z2, nvx: 0, nvz: 0, rev: 0 }); if (!los(A, b) || !los(b, A)) continue;
    const cov = P.x('zjRayCover'), eye = P.x('zjEye')(A), clear = y => { const dx = x2 - x, dy = y - eye, dz = z2 - zz, L = Math.hypot(dx, dy, dz); return cov([x, eye, zz], [dx / L, dy / L, dz / L], L) >= L - 0.6; }; if (!clear(1.05) || !clear(1.62)) continue; // 胸口和头都看得到（矮墙不挡身体）
    if (sh) Object.assign(z.me, { x, z: zz, c: 0 }); return [x, zz];
  }
  return null;
}, [id, d, shooterIsHost]);
const put = (c, p) => X(c, p => Object.assign(window.__party.x('zj').me, { x: p[0], z: p[1], c: 0 }), p);
const scopeShot = async (c, id, head) => { await X(c, ([id, head]) => { const P = window.__party; P.x('zjAimAt')(id, head); P.x('zjScope')(true); }, [id, head]); await sleep(320); await X(c, ([id, head]) => window.__party.x('zjAimAt')(id, head), [id, head]); return X(c, () => { const r = window.__party.x('zjScopeUp')(); return r ? { hit: r.hit, hd: r.hd, t: Math.round(r.t) } : r; }); };
const ready = c => until(() => X(c, () => { const m = window.__party.x('zj').me; return m.bolt <= 0 && m.rl <= 0; }), 3000, 40);
// 按钮有没有盖住 HUD（血 / 子弹、几个人还在 + 圈的时间、小地图、击倒消息、中间的字、雾的警告），按钮之间有没有叠、有没有跑出画面
const hudHit = (c, warn) => X(c, warn => {
  if (warn) { const e = document.querySelector('#zjWarn'); e.classList.add('on'); e.textContent = '在雾里！每秒 -20，快进圈'; } // 雾的警告摆出来一起量（下一次 HUD 更新会自己收掉）
  const bad = [], hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, vis = e => e && e.offsetParent && getComputedStyle(e).display !== 'none';
  const rect = (q, e) => { const r = e.getBoundingClientRect(); return { n: q, x: r.left, y: r.top, w: r.width, h: r.height }; };
  const btn = ['#zjJoy', '#zjCrouch', '#zjRel', '#zjFire', '#zjScope', '#zjSet', '#zjCtr', '#zjJump', '#zjNade', '#zjNadeSw', '#zjRevive'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e)).map(([q, e]) => rect(q, e));
  const box = ['#zjHp', '#zjMid', '#zjMap', '#zjFeed', '#zjMsg', '#zjWarn', '#zjAimW'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e) && e.getBoundingClientRect().height > 2).map(([q, e]) => rect(q, e));
  for (const b of btn) { if (b.x < 0 || b.y < 0 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) bad.push(b.n + ' off screen'); for (const o of box) if (hit(b, o)) bad.push(b.n + ' covers ' + o.n); for (const o of btn) if (o !== b && o.n > b.n && hit(b, o)) bad.push(b.n + ' on ' + o.n); }
  for (const o of box) { if (o.x < -1 || o.x + o.w > innerWidth + 1) bad.push(o.n + ' off screen'); for (const q of box) if (q.n > o.n && hit(o, q)) bad.push(o.n + ' on ' + q.n); }
  return { bad, btn: btn.length, boxes: box.map(b => b.n).join(',') };
}, warn);
const fillFeed = c => X(c, () => { const z = window.__party.x('zj'); z.feed = []; for (let i = 0; i < 4; i++) z.feed.push({ h: `<b>电脑 ${i + 1}</b> 🎯 一个名字很长的人 <small>爆头 · 123 米</small>`, t: performance.now(), me: !i }); z.feedDirty = 1; });

(async () => {
  await boot({ lat: 30 });
  // ═══ 1) 一个人对电脑：电脑补到 6 个、不用网络（不广播、不存服务器）、3D、倒数从天上掉下来 ═══
  const s = await client('一个人'); const sid = await meId(s);
  const net = []; s.page.on('request', q => { const d = q.postData() || ''; if (/"t":"zj|"game":"snipe"/.test(d)) net.push(q.url().replace(/^https?:\/\/[^/]+/, '') + ' ' + d.slice(0, 60)); }); // 开局之后：这个游戏有没有广播 / 存服务器（大厅本来每 4 秒看一次房间，那个不算）
  await X(s, () => window.__party.lobby.pickGame('snipe')); await sleep(300); await X(s, () => window.__party.lobby.start()); await sleep(900);
  let st = await s.st(); const bots = st.g.ids.filter(id => id !== sid);
  say('solo start: phase play, game snipe', st.phase === 'play' && st.game === 'snipe');
  say('solo: computers fill to 6 fighters', st.g.ids.length === 6 && bots.every(id => id.startsWith('bot')), st.g.ids.length);
  say('solo: best of 3 by default, round 1', st.g.best === 3 && st.g.round === 1);
  say('solo: plays without network (local mode)', await X(s, () => window.__party.x('zjLocal')()));
  await calm(s); net.length = 0;
  say('pad + HUD there', (await s.has('#zjJoy')) && (await s.has('#zjScope')) && (await s.has('#zjFire')) && (await s.has('#zjRel')) && (await s.has('#zjCrouch')) && (await s.has('#zjHp')) && (await s.has('#zjMap')));
  await sleep(900); say('3D on', await X(s, () => !!window.__party.x('zj').r3), await s.has('#zjCv canvas.sn3d'));
  await s.shot('snipe_spawn_count');
  say('countdown text shown', /最后站着的赢/.test(await X(s, () => document.querySelector('#zjMsg').textContent)));
  await live(s); await sleep(300); await s.shot('snipe_spawn');
  say('round is live after countdown', await X(s, () => window.__party.x('zjLive')()));
  // 走路（键盘）
  const w0 = await mine(s); await s.page.keyboard.down('w'); await sleep(500); await s.page.keyboard.up('w'); const w1 = await mine(s);
  say('walk with keyboard moves me', Math.hypot(w1.x - w0.x, w1.z - w0.z) > 1, Math.hypot(w1.x - w0.x, w1.z - w0.z).toFixed(1));
  // 摇杆（真的手指拖）
  const jb = await s.page.locator('#zjJoy').boundingBox(); const j0 = await mine(s);
  await s.page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2); await s.page.mouse.down(); await s.page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2 - 40); await sleep(500); await s.page.mouse.up(); await sleep(60);
  const j1 = await mine(s); say('joystick drag walks', Math.hypot(j1.x - j0.x, j1.z - j0.z) > 1, Math.hypot(j1.x - j0.x, j1.z - j0.z).toFixed(1)); say('joystick released', await X(s, () => window.__party.x('zj').joy === null));
  // 右边拖 = 转头
  const y0 = await X(s, () => window.__party.x('zj').me.yaw), lb = await s.page.locator('#zjLook').boundingBox();
  await s.page.mouse.move(lb.x + lb.width / 2, lb.y + 200); await s.page.mouse.down(); await s.page.mouse.move(lb.x + lb.width / 2 - 60, lb.y + 200, { steps: 4 }); await s.page.mouse.up();
  const y1 = await X(s, () => window.__party.x('zj').me.yaw); say('drag right side turns (drag left → turn left)', y1 > y0 + 0.1, (y1 - y0).toFixed(2));
  // ── 打中：身体一枪 -55，第二枪倒下；爆头一枪倒 ──
  const [b1, b2, b3] = bots;
  say('found a clear line to a computer', !!(await duel(s, b1, 30)));
  await sleep(200); await ready(s);
  await X(s, id => { window.__party.x('zjAimAt')(id, false); window.__party.x('zjScope')(true); }, b1); await sleep(400);
  say('🔭 hold = scoped (zoomed in, scope frame shown)', await X(s, () => window.__party.x('zj').me.scoped) && await X(s, () => document.querySelector('#zjCv').classList.contains('scoped')), await X(s, () => window.__party.x('zj').r3 && window.__party.x('zj').r3.cam.fov.toFixed(2)));
  await s.shot('snipe_scoped');
  const r1 = await X(s, id => { window.__party.x('zjAimAt')(id, false); const r = window.__party.x('zjScopeUp')(); return r && { hit: r.hit, hd: r.hd }; }, b1); await sleep(150);
  say('release 🔭 fires: body hit', !!r1 && r1.hit === b1 && r1.hd === 0, JSON.stringify(r1));
  say('body shot: 100 → 45', (await hpOf(s, b1)) === 45, await hpOf(s, b1));
  say('scope closes after the shot', !(await X(s, () => window.__party.x('zj').me.scoped)));
  const m1 = await mine(s); say('5-shot mag → 4 left, bolt ~1.2s', m1.mag === 4 && m1.bolt > 0.9, JSON.stringify(m1));
  say('fire during bolt does nothing', (await X(s, () => window.__party.x('zjFire')())) === false && (await mine(s)).mag === 4);
  say('hit marker shown', await X(s, () => document.querySelector('#zjHm').classList.contains('on')));
  await ready(s); const r2 = await scopeShot(s, b1, false); await sleep(250);
  st = await s.st();
  say('second body shot knocks down', !!r2 && r2.hit === b1 && st.g.dead[b1] && st.g.dead[b1].by === sid, JSON.stringify(r2));
  say('kill counted + placement (6th)', st.g.ko[sid] === 1 && st.g.dead[b1].n === 6, JSON.stringify(st.g.dead[b1]));
  say('kill feed shows it', /🎯/.test(await X(s, () => document.querySelector('#zjFeed').textContent)));
  await s.shot('snipe_kill');
  say('clear line to another computer (far)', !!(await duel(s, b2, 75))); await ready(s);
  const r3 = await scopeShot(s, b2, true); await sleep(250); st = await s.st();
  say('headshot = one-shot kill', !!r3 && r3.hit === b2 && r3.hd === 1 && !!st.g.dead[b2], JSON.stringify(r3));
  say('best shot distance saved', (st.g.bh[sid] || 0) >= 70, st.g.bh[sid]);
  // 🔥 直接开枪（按钮）
  await duel(s, b3, 20); await ready(s); // 瞄准和按 🔥 放在同一下（中间不让画面帧把准星拉走）
  await X(s, id => { window.__party.x('zjAimAt')(id, false); document.querySelector('#zjFire').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 3 })); }, b3); await sleep(200);
  say('🔥 button fires (hip shot hits close)', (await hpOf(s, b3)) === 45, await hpOf(s, b3));
  // 换弹 / 子弹
  const ma = await mine(s); say('mag count after 4 shots = 1', ma.mag === 1, ma.mag);
  await ready(s); await s.page.locator('#zjRel').dispatchEvent('pointerdown'); await sleep(100);
  const mr = await mine(s); say('🔄 reload starts (~2.2s)', mr.rl > 1.8, mr.rl.toFixed(2));
  say('cannot fire while reloading', (await X(s, () => window.__party.x('zjFire')())) === false);
  await sleep(2300); say('reload done: 5 in mag', (await mine(s)).mag === 5);
  for (let i = 0; i < 5; i++) { await ready(s); await X(s, () => { const m = window.__party.x('zj').me; m.pitch = 0.5; window.__party.x('zjFire')(); }); } // 朝天打光
  await sleep(1300); const me0 = await mine(s); say('empty mag reloads by itself', me0.mag === 0 && me0.rl > 0 || me0.mag === 5, JSON.stringify(me0));
  await sleep(2400); say('…and refills to 5', (await mine(s)).mag === 5);
  // ── 缩圈：圈外每秒扣血 ──
  await zoneOn(s); await X(s, () => { const z = window.__party.x('zj'); z.tOff += 58 - window.__party.x('zjEl')(window.__party.x('zjG')()); }); // 快转到第二次缩圈中间（圈外每秒 -5）
  const zinfo = await X(s, () => { const P = window.__party, G = P.x('zjG')(), z = P.x('zjZoneAt')(G, P.x('zjEl')(G)), m = P.x('zj').me; for (let k = 0; k < 3000; k++) { const a = Math.random() * 6.283, r = z.r + 4 + Math.random() * 14, x = z.x + Math.cos(a) * r, zz = z.z + Math.sin(a) * r; if (Math.hypot(x, zz) < 94 && P.x('zjFreeAt')(x, zz, 0.6)) { m.x = x; m.z = zz; break; } } return { r: Math.round(z.r), shrink: z.shrink, dmg: z.dmg, out: Math.hypot(m.x - z.x, m.z - z.z) > z.r }; });
  const hz0 = await hpOf(s, sid); await sleep(2300); const hz1 = await hpOf(s, sid);
  say('zone is shrinking', zinfo.shrink === 1 && zinfo.r < 97, JSON.stringify(zinfo));
  say('outside the zone loses HP every second', zinfo.out && hz1 <= hz0 - 2 * zinfo.dmg, `${hz0} → ${hz1}`);
  say('fog warning shown', await X(s, () => document.querySelector('#zjWarn').classList.contains('on')));
  await s.shot('snipe_zone');
  await X(s, () => { const P = window.__party, G = P.x('zjG')(), z = P.x('zjZoneAt')(G, P.x('zjEl')(G)), m = P.x('zj').me; for (let k = 0; k < 400; k++) { const a = Math.random() * 6.28, r = Math.random() * z.r * 0.5; if (P.x('zjFreeAt')(z.x + Math.cos(a) * r, z.z + Math.sin(a) * r, 0.6)) { m.x = z.x + Math.cos(a) * r; m.z = z.z + Math.sin(a) * r; break; } } });
  const hz2 = await hpOf(s, sid); await sleep(1500); say('back inside: no more damage', (await hpOf(s, sid)) === hz2);
  // 电脑在雾里也会倒（房主算）
  const fogBot = await X(s, () => { const P = window.__party, G = P.x('zjG')(), z = P.x('zjZoneAt')(G, P.x('zjEl')(G)), alive = G.ids.filter(id => id !== P.me.id && P.x('zjAlive')(G, id)); const id = alive[0], b = P.x('zj').bots[id]; const a = Math.atan2(b.z - z.z, b.x - z.x); b.x = z.x + Math.cos(a) * Math.min(96, z.r + 20); b.z = z.z + Math.sin(a) * Math.min(96, z.r + 20); P.x('zj').hp[id] = 4; return id; });
  await sleep(2500); st = await s.st(); say('computer in the fog dies (no killer)', st.g.dead[fogBot] && st.g.dead[fogBot].by === null, JSON.stringify(st.g.dead[fogBot]));
  await X(s, () => { window.__party.x('zj').tOff = 0; }); await calm(s);
  // ── 最后站着的赢这一局 ──
  const left = (await aliveIds(s)).filter(id => id !== sid);
  await X(s, ids => { const P = window.__party, G = P.x('zjG')(); ids.forEach(id => P.x('zjDamage')(G, P.me.id, id, 1, 50)); }, left); await sleep(600);
  st = await s.st(); say('last alive wins round 1 → round 2', st.g.round === 2 && st.g.wins[sid] === 1 && st.g.rw === sid, JSON.stringify({ round: st.g.round, wins: st.g.wins }));
  say('round result card during countdown', /第 1 局/.test(await X(s, () => document.querySelector('#zjMsg').textContent)));
  await s.shot('snipe_round_card');
  await live(s); await calm(s);
  say('new round: full HP, full mag, everyone alive', (await hpOf(s, sid)) === 100 && (await mine(s)).mag === 5 && (await aliveIds(s)).length === 6);
  // 第二局：我倒下（电脑打的）→ 电脑赢这局
  await X(s, ([id]) => { const P = window.__party, G = P.x('zjG')(); P.x('zjDamage')(G, id, P.me.id, 1, 33); }, [bots[0]]); await sleep(500);
  say('I am down: pad hidden, spectating', !(await X(s, () => !!document.querySelector('#zjPad') && getComputedStyle(document.querySelector('#zjPad')).display !== 'none')) && /你倒下了/.test(await X(s, () => document.querySelector('#zjMsg').textContent)));
  await s.shot('snipe_dead');
  const left2 = (await aliveIds(s)).filter(id => id !== bots[0]);
  { const h = await X(s, () => { const P = window.__party, z = P.x('zj'), L = P.x('zjG')().hlp || [], r = [L, L.map(id => z.ar[id])]; z.ar = {}; return r; }); say('first down last round starts with armour', h[0].length >= 1 && h[0].includes(b1) && h[1].every(v => v > 0), JSON.stringify(h)); } /* 上一局先倒的有护甲：看过就拿掉，下面照两枪身体算 */
  await X(s, ([ids, k]) => { const P = window.__party, G = P.x('zjG')(); ids.forEach(id => P.x('zjDamage')(G, k, id, 0, 10) || P.x('zjDamage')(G, k, id, 0, 10)); }, [left2, bots[0]]); await sleep(600);
  st = await s.st(); say('round 2 won by the computer → 1 : 1, round 3', st.g.round === 3 && st.g.wins[bots[0]] === 1 && st.g.wins[sid] === 1, JSON.stringify(st.g.wins));
  await live(s); await calm(s);
  const left3 = (await aliveIds(s)).filter(id => id !== sid);
  await X(s, ids => { const P = window.__party, G = P.x('zjG')(); ids.forEach(id => P.x('zjDamage')(G, P.me.id, id, 1, 88)); }, left3); await sleep(800);
  st = await s.st();
  say('best of 3 over: I win 2 rounds', st.g.ph === 'over' && st.g.win === sid && st.g.rank[0] === sid && st.g.wins[sid] === 2, JSON.stringify({ ph: st.g.ph, win: st.g.win, wins: st.g.wins }));
  say('award: night points (3) + match win', (st.night || {})[sid] === 3 && st.last && st.last.game === 'snipe', JSON.stringify(st.night));
  say('end screen: placement, kills, best shot + host buttons', (await s.has('#zjAgain')) && (await s.has('#zjLobby')) && /击倒/.test(await X(s, () => document.querySelector('.endcard').textContent)) && /最远 \d+ 米/.test(await X(s, () => document.querySelector('.endcard').textContent)));
  await sleep(600); await s.shot('snipe_end');
  say('no network used during the solo game', net.length === 0, net.slice(0, 4).join(' '));
  // 再来一局 / 回大厅
  await s.click('#zjAgain', 1200); st = await s.st(); say('再来一局 restarts', st.phase === 'play' && st.game === 'snipe' && st.g.round === 1 && st.g.ph === 'play');
  // ── 2D：3D 太慢时自己换 ──
  await X(s, () => window.__party.x('zj3Off')()); await sleep(500); await calm(s);
  say('3D off → 2D canvas still draws', !(await X(s, () => !!window.__party.x('zj').r3)) && (await s.has('#zjCv canvas.sn2d')) && !(await s.has('#zjCv canvas.sn3d')));
  await live(s); await sleep(300); await s.shot('snipe_2d_switch');
  await s.click('#zjLobby', 300).catch(() => {}); await X(s, () => window.__party.lobby.toLobby()); await sleep(500);
  say('back to lobby', (await s.st()).phase === 'lobby');

  // ═══ 2) 版面：直 / 横的按钮不挡 HUD ═══
  await X(s, () => window.__party.lobby.start()); await sleep(900); await calm(s);
  await sleep(500); let L = await hudHit(s); say('portrait countdown: buttons clear of HUD', L.btn >= 6 && L.bad.length === 0, JSON.stringify(L));
  await live(s); await fillFeed(s); await sleep(200); L = await hudHit(s, 1); say('portrait play (feed full, fog warning): clear', L.bad.length === 0 && /Feed/.test(L.boxes) && /Warn/.test(L.boxes), JSON.stringify(L));
  await s.shot('snipe_portrait_hud');
  for (const [w, h] of [[740, 360], [844, 390]]) {
    await s.page.setViewportSize({ width: w, height: h }); await sleep(700); await fillFeed(s); await sleep(200);
    L = await hudHit(s, 1); say(`landscape ${w}×${h}: buttons clear of HUD + each other`, L.btn >= 6 && L.bad.length === 0, JSON.stringify(L));
    await s.shot(`snipe_land_${w}`);
    await X(s, () => { const P = window.__party, G = P.x('zjG')(), id = G.ids.find(i => i !== P.me.id && P.x('zjAlive')(G, i)); P.x('zjAimAt')(id, false); P.x('zjScope')(true); }); await sleep(400);
    await s.shot(`snipe_land_${w}_scoped`); await X(s, () => window.__party.x('zjScope')(false));
  }
  // 横屏：倒数时中间的字
  await X(s, () => window.__party.lobby.toLobby()); await sleep(400); await X(s, () => window.__party.lobby.start()); await sleep(1200);
  L = await hudHit(s); say('landscape 844×390 countdown message clear', L.bad.length === 0 && /Msg/.test(L.boxes), JSON.stringify(L)); await s.shot('snipe_land_count');
  await s.page.setViewportSize({ width: 740, height: 360 }); await sleep(500); L = await hudHit(s); say('landscape 740×360 countdown message clear', L.bad.length === 0 && /Msg/.test(L.boxes), JSON.stringify(L));
  await s.page.setViewportSize({ width: 390, height: 760 }); await X(s, () => window.__party.lobby.toLobby()); await sleep(400);

  // ═══ 3) 组队：电脑补到两边一样多，同队打不到 ═══
  await X(s, () => window.__party.lobby.opt('snipe', 'mode', 'team')); await sleep(300); await X(s, () => window.__party.lobby.start()); await sleep(1200);
  st = await s.st(); const T = st.g.team || {}, myT = T[sid], mates = st.g.ids.filter(id => id !== sid && T[id] === myT), foes = st.g.ids.filter(id => T[id] !== myT);
  say('team mode: even sides, ≥6 fighters', !!st.g.team && mates.length + 1 === foes.length && st.g.ids.length >= 6, JSON.stringify({ n: st.g.ids.length, mates: mates.length, foes: foes.length }));
  await calm(s); await live(s);
  const tf = await X(s, ([m]) => { const P = window.__party, G = P.x('zjG')(); return P.x('zjFoe')(G, P.me.id, m); }, [mates[0]]);
  await X(s, ([m]) => { const P = window.__party, G = P.x('zjG')(); P.x('zjHostShot')(G, { t: 'zjf', id: P.me.id, h: m, hd: 1, ds: 20, e: [P.x('zjOf')(m).x, 1.6, P.x('zjOf')(m).z] }, true); }, [mates[0]]); await sleep(300);
  say('teammate is not a foe; friendly hit does nothing', tf === false && (await hpOf(s, mates[0])) === 100);
  await X(s, ids => { const P = window.__party, G = P.x('zjG')(); ids.forEach(id => P.x('zjDamage')(G, P.me.id, id, 1, 40)); }, foes); await sleep(600);
  st = await s.st(); say('last team standing wins the round', st.g.wins[String(myT)] === 1 && st.g.round === 2, JSON.stringify(st.g.wins));
  await s.shot('snipe_team');
  await X(s, () => window.__party.lobby.toLobby()); await sleep(300); await X(s, () => window.__party.lobby.opt('snipe', 'mode', 'ffa')); await sleep(300);

  // ═══ 4) 3 个真人 + 电脑（一局一胜）：别人开枪打中我、打电脑，房主判 ═══
  const h = await client('房主'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('小红', { room: code }); await sleep(800);
  const ih = await meId(h), ia = await meId(a), ib = await meId(b);
  await X(h, () => window.__party.lobby.pickGame('snipe')); await sleep(300); await X(h, () => window.__party.lobby.opt('snipe', 'best', 1)); await sleep(300);
  await X(h, () => window.__party.lobby.start()); await sleep(1500);
  st = await h.st(); const hb = st.g.ids.filter(id => id.startsWith('bot'));
  say('3 humans + computers: 6 fighters, 3 bots', st.phase === 'play' && st.g.ids.length === 6 && hb.length === 3 && [ih, ia, ib].every(id => st.g.ids.includes(id)), st.g.ids.length);
  say('not local (real network)', !(await X(h, () => window.__party.x('zjLocal')())));
  for (const c of [h, a, b]) { await calm(c); await X(c, () => window.__party.x('zj3Off')()); } // 三个 3D 页面一起跑测试机太慢：这里用 2D
  await live(h); await live(a); await live(b);
  // 小明 打 电脑（房主那边判）
  const pa = await duel(h, hb[0], 25, false); await put(a, pa); await sleep(600);
  await ready(a); await X(a, id => { const P = window.__party; P.x('zjAimAt')(id, false); P.x('zj').me.yaw += 0.009; P.x('zjScope')(true); }, hb[0]); await sleep(320); // 2D：正中间 = 爆头，偏一点 = 身体
  const ra = await X(a, () => { const r = window.__party.x('zjScopeUp')(); return r && { hit: r.hit, hd: r.hd }; }); await sleep(600);
  say('guest shoots a computer: host takes the hit', !!ra && ra.hit === hb[0] && (await hpOf(h, hb[0])) === 45, JSON.stringify(ra) + ' host hp ' + (await hpOf(h, hb[0])));
  say('…and the guest sees the HP too', (await hpOf(a, hb[0])) === 45);
  // 小明 爆头 小红（真人对真人）
  await put(b, pa.map(v => v + 0)); await sleep(50);
  const pb = await X(a, () => { const P = window.__party, m = P.x('zj').me, free = P.x('zjFreeAt'), los = P.x('zjLOS'); for (let k = 0; k < 4000; k++) { const ang = Math.random() * 6.283, x = m.x + Math.cos(ang) * 18, z = m.z + Math.sin(ang) * 18; if (free(x, z, 0.9) && los(m, { x, z, c: 0 })) return [x, z]; } return null; });
  await put(b, pb); await sleep(700);
  await ready(a); const rb = await scopeShot(a, ib, true); await sleep(900);
  st = await h.st();
  say('guest headshots another guest → down (saved)', !!rb && rb.hit === ib && st.g.dead[ib] && st.g.dead[ib].by === ia, JSON.stringify(rb) + ' ' + JSON.stringify(st.g.dead[ib]));
  say('the shot guest sees "你倒下了"', /你倒下了/.test(await X(b, () => document.querySelector('#zjMsg').textContent)));
  await b.shot('snipe_multi_dead');
  // 房主打完剩下的 → 小明赢不了，房主最后站着
  const rest = (await aliveIds(h)).filter(id => id !== ih);
  await X(h, ids => { const P = window.__party, G = P.x('zjG')(); ids.forEach(id => P.x('zjDamage')(G, P.me.id, id, 1, 60)); }, rest); await sleep(1500);
  st = await h.st();
  say('best of 1: host last alive → game over, host wins', st.g.ph === 'over' && st.g.win === ih, JSON.stringify({ ph: st.g.ph, win: st.g.win }));
  say('night points 3-2-1 for humans in order', st.night[ih] === 3 && st.night[ia] === 2 && st.night[ib] === 1, JSON.stringify(st.night));
  say('guests see the end screen, wait for host', (await a.has('.endcard')) && (await a.has('.endcard .wait')) && !(await a.has('#zjAgain')));
  await a.shot('snipe_multi_end');
  // 3 个人选 ⚔️ 对狙 → 红蓝两队，电脑补到一样多（2 对 2）
  await X(h, () => window.__party.lobby.toLobby()); await sleep(800); await X(h, () => window.__party.lobby.opt('snipe', 'kind', 'duel')); await sleep(300); await X(h, () => window.__party.lobby.start()); await sleep(1500);
  st = await h.st(); { const T = st.g.team || {}, t0 = st.g.ids.filter(id => T[id] === 0), t1 = st.g.ids.filter(id => T[id] === 1);
    say('3 humans duel: 2 vs 2 (one computer fills in), first to 3', st.g.kind === 'duel' && t0.length === 2 && t1.length === 2 && [ih, ia, ib].every(id => st.g.ids.includes(id)) && st.g.ids.filter(id => id.startsWith('bot')).length === 1 && st.g.best === 5, JSON.stringify([t0.length, t1.length])); }
  await sleep(600); say('guest sees the duel score', /^0:0$/.test(await X(a, () => (document.querySelector('#zjAlive') || {}).textContent.replace(/\s/g, ''))));
  await X(h, () => window.__party.lobby.toLobby()); await sleep(500);

  // ═══ 5) 3D 载不到 → 2D 俯视照样能玩 ═══
  const f = await client('没3D'); await f.page.route('**/three@*/**', r => r.abort()); await f.page.route('**/three.min.js', r => r.abort());
  await f.ev(() => { window.THREE = undefined; }); const fid = await meId(f);
  await X(f, () => window.__party.lobby.pickGame('snipe')); await sleep(300); await X(f, () => window.__party.lobby.start()); await sleep(1500); await calm(f);
  say('three.js blocked → 2D fallback', !(await X(f, () => !!window.__party.x('zj').r3)) && (await f.has('#zjCv canvas.sn2d')));
  await live(f);
  const fb = (await f.st()).g.ids.filter(id => id !== fid);
  say('2D: clear line to a computer', !!(await duel(f, fb[0], 22)));
  await ready(f); await X(f, id => { const P = window.__party, z = P.x('zj'), p = P.x('zjOf')(id); z.me.yaw = Math.atan2(-(p.x - z.me.x), -(p.z - z.me.z)) + 0.012; z.me.pitch = 0; P.x('zjScope')(true); }, fb[0]); await sleep(350);
  await f.shot('snipe_2d_scoped');
  const r2d = await X(f, () => { const r = window.__party.x('zjScopeUp')(); return r && { hit: r.hit, hd: r.hd }; }); await sleep(200);
  say('2D: aim line + auto height → body hit', !!r2d && r2d.hit === fb[0] && r2d.hd === 0 && (await hpOf(f, fb[0])) === 45, JSON.stringify(r2d));
  await ready(f); await X(f, id => { const P = window.__party, z = P.x('zj'), p = P.x('zjOf')(id); z.me.yaw = Math.atan2(-(p.x - z.me.x), -(p.z - z.me.z)); P.x('zjFire')(); }, fb[0]); await sleep(300);
  say('2D: dead-centre = headshot, knocks down', !!(await f.st()).g.dead[fb[0]]);
  await f.shot('snipe_2d');
  await f.page.setViewportSize({ width: 844, height: 390 }); await sleep(600); L = await hudHit(f); say('2D landscape: buttons clear', L.bad.length === 0, JSON.stringify(L)); await f.shot('snipe_2d_land');
  // 电脑真的会动会打（不关电脑，跑 16 秒）
  await X(f, () => { window.__party.x('zj').botsOff = 0; }); const bp0 = await X(f, () => Object.values(window.__party.x('zj').bots).map(b => [b.x, b.z]));
  await X(f, () => { window.__party.x('zj').bs = 0; }); await sleep(16000); const bp1 = await X(f, () => Object.values(window.__party.x('zj').bots).map(b => [b.x, b.z]));
  const moved = bp0.filter((p, i) => Math.hypot(p[0] - bp1[i][0], p[1] - bp1[i][1]) > 2).length;
  const shots = await X(f, () => window.__party.x('zj').bs);
  say('computers walk around', moved >= 2, moved); say('computers shoot', shots >= 2, shots);

  // ═══ 7) ⚔️ 对狙 + 新的按钮 + ⚙️ 设定（陀螺仪、按住开镜放手开枪）═══
  const d = await client('对狙'); const did = await meId(d);
  say('settings: both options OFF by default', await X(d, () => { const z = window.__party.x('zjSet'); return z.hold === false && z.gyro === false && z.sens === 1; }));
  await X(d, () => window.__party.lobby.pickGame('snipe')); await sleep(300); await X(d, () => window.__party.lobby.opt('snipe', 'kind', 'duel')); await sleep(300);
  say('lobby shows 🏝️ 吃鸡 / ⚔️ 对狙 choice', /对狙/.test(await X(d, () => window.__party.GAMES.snipe.settings(window.__party.state()))));
  await X(d, () => window.__party.lobby.start()); await sleep(1200);
  st = await d.st(); const dBot = st.g.ids.find(id => id !== did);
  say('duel starts: 1 vs 1 computer, first to 3 (best of 5)', st.g.kind === 'duel' && st.g.ids.length === 2 && st.g.best === 5 && st.g.team[did] === 0 && st.g.team[dBot] === 1 && dBot.startsWith('bot'), JSON.stringify({ n: st.g.ids.length, best: st.g.best }));
  say('duel: smaller symmetric map', await X(d, () => { const z = window.__party.x('zj'), M = z.map, n = M.rocks.length / 2; return z.R === 62 && M.rocks.slice(0, n).every((o, i) => Math.abs(o.x + M.rocks[n + i].x) < 1e-9 && Math.abs(o.z + M.rocks[n + i].z) < 1e-9); }));
  say('duel: spawns on opposite sides', await X(d, ([b]) => { const z = window.__party.x('zj'); return z.me.z > 30 && z.bots[b].z < -30; }, [dBot]));
  await calm(d); await d.shot('snipe_duel_count');
  say('duel countdown: names + first to 3', /对狙/.test(await X(d, () => document.querySelector('#zjMsg').textContent)));
  await live(d); await sleep(200); await d.shot('snipe_duel_play');
  say('duel HUD shows the score 0 : 0', (await X(d, () => document.querySelector('#zjAlive').textContent.replace(/\s/g, ''))) === '0:0');
  // 🔭 点一下开镜、再点一下关镜（默认）
  await d.page.locator('#zjScope').dispatchEvent('pointerdown'); await sleep(250);
  say('🔭 one tap = scope on (label 关镜)', (await X(d, () => window.__party.x('zj').me.scoped)) && (await X(d, () => document.querySelector('#zjScope small').textContent)) === '关镜');
  await d.page.locator('#zjScope').dispatchEvent('pointerdown'); await sleep(250);
  say('🔭 tap again = scope off', !(await X(d, () => window.__party.x('zj').me.scoped)));
  await d.page.locator('#zjScope').dispatchEvent('pointerdown'); await X(d, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }))); await sleep(250);
  say('default: letting go of 🔭 does NOT fire', (await mine(d)).mag === 5 && (await X(d, () => window.__party.x('zj').me.scoped)));
  await duel(d, dBot, 25); await ready(d);
  await X(d, id => { window.__party.x('zjAimAt')(id, false); document.querySelector('#zjFire').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 3 })); }, dBot); await sleep(250);
  say('scoped + 🔥 = accurate hit, stays scoped', (await hpOf(d, dBot)) === 45 && (await X(d, () => window.__party.x('zj').me.scoped)), await hpOf(d, dBot));
  await d.page.locator('#zjScope').dispatchEvent('pointerdown'); await ready(d);
  await X(d, () => { window.__party.x('ZJ').HIP = 0.035; const m = window.__party.x('zj').me; m.pitch = 0.9; }); await d.page.locator('#zjFire').dispatchEvent('pointerdown'); await sleep(200); await X(d, () => { window.__party.x('ZJ').HIP = 0; });
  say('🔥 without scope = hip fire still works', (await mine(d)).mag === 3 && !(await X(d, () => window.__party.x('zj').me.scoped)));
  // ⚙️ 设定
  await d.click('#zjSet', 300); say('⚙️ opens the settings sheet', await X(d, () => document.querySelector('#zjSheet').classList.contains('on')));
  say('sheet: both switches off', !(await X(d, () => document.querySelector('#zjOptHold').checked)) && !(await X(d, () => document.querySelector('#zjOptGyro').checked)));
  await d.shot('snipe_settings');
  await d.click('#zjOptHold', 200);
  say('turn on 「按住开镜，放手开枪」 → saved on this phone', await X(d, () => window.__party.x('zjSet').hold === true && JSON.parse(localStorage.getItem('pg.snipe.set')).hold === true));
  await d.click('#zjSetX', 200);
  say('scope label now says hold', /按住开镜/.test(await X(d, () => document.querySelector('#zjScope small').textContent)));
  await duel(d, dBot, 25); await sleep(150); await ready(d); await X(d, id => window.__party.x('zjAimAt')(id, false), dBot);
  const hp0d = await hpOf(d, dBot);
  await d.page.locator('#zjScope').dispatchEvent('pointerdown', { pointerId: 9 }); await sleep(350);
  say('hold mode: holding 🔭 = scoped', await X(d, () => window.__party.x('zj').me.scoped));
  await X(d, id => window.__party.x('zjAimAt')(id, true), dBot); await X(d, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9 }))); await sleep(400);
  st = await d.st(); say('hold mode: let go = fires (headshot → round won), scope closes', !!st.g.dead[dBot] || st.g.round === 2, `hp before ${hp0d}`);
  say('round 1 → me : 1 point', (st.g.wins || {})['0'] === 1, JSON.stringify(st.g.wins));
  // 🌀 陀螺仪（先等第 2 局开始：换局会把方向转回出生点，别跟陀螺仪测试撞在一起）
  await live(d); await calm(d); await sleep(300);
  await d.click('#zjSet', 300); await d.click('#zjOptGyro', 400);
  say('gyro permission refused → switch stays off', !(await X(d, () => document.querySelector('#zjOptGyro').checked)) && (await X(d, () => window.__party.x('zjSet').gyro === false)));
  await d.page.context().grantPermissions(['accelerometer', 'gyroscope', 'magnetometer']); // 像手机按了「允许」
  await d.click('#zjOptGyro', 400); await d.click('#zjSetX', 150);
  say('permission given → 🌀 gyro on + saved', await X(d, () => window.__party.x('zjSet').gyro === true && JSON.parse(localStorage.getItem('pg.snipe.set')).gyro === true));
  const ori = (al, be, ga) => X(d, ([al, be, ga]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: al, beta: be, gamma: ga })), [al, be, ga]);
  // 三个方向在同一个 evaluate 里送（无头 Chromium 给了权限后偶尔自己送一个 deviceorientation，夹在中间会把「上一个方向」换掉）
  const [g0, g1, g2] = await X(d, () => { const m = window.__party.x('zj').me, o = (al, be, ga) => { window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: al, beta: be, gamma: ga })); return [m.yaw, m.pitch]; }; return [o(0, 90, 0), o(10, 90, 0), o(10, 80, 0)]; });
  say('gyro: turn phone left 10° → view turns left 10°', Math.abs(g1[0] - g0[0] - 0.1745) < 0.01, (g1[0] - g0[0]).toFixed(3));
  say('gyro: tilt phone down 10° → aim goes down 10°', Math.abs(g2[1] - g1[1] + 0.1745) < 0.01, (g2[1] - g1[1]).toFixed(3));
  await sleep(1700); say('gyro working → no fallback message', !(await X(d, () => window.__party.x('zj').gyroFail)) && (await X(d, () => getComputedStyle(document.querySelector('#zjCtr')).display)) !== 'none');
  const dl = await d.page.locator('#zjLook').boundingBox(), y0g = await X(d, () => window.__party.x('zj').me.yaw);
  await d.page.mouse.move(dl.x + dl.width / 2, dl.y + 200); await d.page.mouse.down(); await d.page.mouse.move(dl.x + dl.width / 2 - 60, dl.y + 200, { steps: 4 }); await d.page.mouse.up();
  say('drag still works on top of the gyro', (await X(d, () => window.__party.x('zj').me.yaw)) > y0g + 0.1);
  await d.page.locator('#zjCtr').click(); await sleep(100); say('🎯 回正 levels the aim', Math.abs(await X(d, () => window.__party.x('zj').me.pitch)) < 1e-9);
  await d.shot('snipe_gyro');
  await d.click('#zjSet', 300); await X(d, () => { const r = document.querySelector('#zjOptSens'); r.value = '2'; r.dispatchEvent(new Event('input')); }); await d.click('#zjSetX', 150);
  await ori(0, 90, 0); await sleep(30); const g3 = await X(d, () => window.__party.x('zj').me.yaw); await ori(10, 90, 0); await sleep(30); const g4 = await X(d, () => window.__party.x('zj').me.yaw);
  say('sensitivity slider 2× → turns twice as far', Math.abs(g4 - g3 - 0.349) < 0.02, (g4 - g3).toFixed(3));
  // 读不到陀螺仪 → 1.5 秒后提示、用手指拖
  await d.click('#zjSet', 300); await d.click('#zjOptGyro', 200); await d.click('#zjOptGyro', 200); await d.click('#zjSetX', 150); // 关掉再开：重新等感应器
  await until(() => X(d, () => window.__party.x('zj').gyroFail === 1), 5000, 100); await sleep(200); // 测试机忙的时候 1.5 秒的计时会晚一点
  say('no sensor events in 1.5s → fallback to drag (message, 回正 hidden)', (await X(d, () => window.__party.x('zj').gyroFail)) === 1 && (await X(d, () => getComputedStyle(document.querySelector('#zjCtr')).display)) === 'none');
  await d.click('#zjSet', 300); say('sheet explains the fallback', /读不到陀螺仪/.test(await X(d, () => document.querySelector('#zjGyMsg').textContent))); await d.click('#zjSetX', 150);
  // 第 2 局：电脑赢；第 3、4 局：我赢 → 3 : 1
  await live(d); await calm(d);
  await X(d, ([b]) => { const P = window.__party, G = P.x('zjG')(); P.x('zjDamage')(G, b, P.me.id, 1, 40); }, [dBot]); await sleep(800);
  st = await d.st(); say('computer wins round 2 → 1 : 1', st.g.wins['0'] === 1 && st.g.wins['1'] === 1 && st.g.round === 3, JSON.stringify(st.g.wins));
  await sleep(500); say('between rounds: big score card', /1\s*:\s*1/.test(await X(d, () => document.querySelector('#zjMsg h4.sc') ? document.querySelector('#zjMsg h4.sc').textContent : '')));
  await d.shot('snipe_duel_score');
  await sleep(3300); say('then 3-2-1 countdown', /^[1-3]$/.test(await X(d, () => (document.querySelector('#zjMsg h4') || {}).textContent || '')));
  for (const rd of [3, 4]) { await live(d); await calm(d); await X(d, ([b]) => { const P = window.__party, G = P.x('zjG')(); P.x('zjDamage')(G, P.me.id, b, 1, 60); }, [dBot]); await sleep(800); }
  st = await d.st();
  say('duel over at 3 : 1, I win', st.g.ph === 'over' && st.g.wins['0'] === 3 && st.g.winT === 0 && st.g.rank[0] === did, JSON.stringify({ ph: st.g.ph, wins: st.g.wins }));
  say('duel award: night points', (st.night || {})[did] === 2, JSON.stringify(st.night));
  say('duel end screen', /赢了/.test(await X(d, () => document.querySelector('.endcard h3').textContent)) && /对狙/.test(await X(d, () => document.querySelector('.endcard .sub').textContent)));
  await sleep(500); await d.shot('snipe_duel_end');
  // 横屏对狙：按钮不挡 HUD（含 ⚙️ 和 回正）
  await d.click('#zjAgain', 1200); await calm(d); await live(d); await ori(0, 90, 0); await sleep(100); // 陀螺仪有反应 → 回正按钮出来，一起量
  for (const [w, hh] of [[740, 360], [844, 390], [390, 760]]) { await d.page.setViewportSize({ width: w, height: hh }); await sleep(600); await fillFeed(d); await sleep(150); L = await hudHit(d, 1); say(`duel ${w}×${hh}: buttons (⚙️ included) clear of HUD`, L.btn >= 6 && L.bad.length === 0, JSON.stringify(L)); if (w !== 390) await d.shot(`snipe_duel_land_${w}`); }
  await d.page.setViewportSize({ width: 844, height: 390 }); await d.click('#zjSet', 300); await d.shot('snipe_settings_land'); await d.click('#zjSetX', 150); await d.page.setViewportSize({ width: 390, height: 760 });
  // 重新载入：设定还在（存在这台手机）
  await d.page.reload(); await d.page.waitForFunction(() => window.__party && window.__party.x, null, { timeout: 15000 }); await sleep(800);
  say('settings persist after reload', await X(d, () => { const z = window.__party.x('zjSet'); return z.hold === true && z.gyro === true && z.sens === 2; }));

  // ═══ 8) 第三轮：看得出脸朝哪里、有人瞄你会提醒、第三人称、跳 / 翻墙 / 楼梯上屋顶、进屋子打、💨 烟雾弹、💣 手雷、倒地 / 救人、1 打 2、每台手机自己的设定 ═══
  const r = await client('第三轮'); const rid = await meId(r);
  const P8 = (f, a) => X(r, f, a);
  say('rules include per-phone settings (gyro / hold-fire / 1st-3rd person)', await P8(() => { const h = window.__party.x('GAMES').snipe.how; return /zjPreHold/.test(h) && /zjPreGyro/.test(h) && /data-zjtp/.test(h) && /倒地/.test(h); }));
  await P8(() => window.__party.lobby.pickGame('snipe')); await sleep(300);
  await P8(() => { const L = window.__party.lobby; L.opt('snipe', 'kind', 'duel'); L.opt('snipe', 'dbal', 'off'); L.opt('snipe', 'foe', 2); }); await sleep(400);
  await P8(() => window.__party.lobby.start()); await sleep(1300);
  st = await r.st(); let T8 = st.g.team || {};
  say('1 vs 2: no fill-in, 2 computers on the other side', st.g.ids.length === 3 && st.g.ids.filter(id => T8[id] === T8[rid]).length === 1 && st.g.ids.filter(id => T8[id] !== T8[rid]).length === 2, JSON.stringify(T8));
  await P8(() => window.__party.lobby.toLobby()); await sleep(400); await P8(() => window.__party.lobby.opt('snipe', 'dbal', 'on')); await sleep(300);
  await P8(() => window.__party.lobby.start()); await sleep(1300);
  st = await r.st(); T8 = st.g.team || {}; const mate = st.g.ids.find(id => id !== rid && T8[id] === T8[rid]), foes8 = st.g.ids.filter(id => T8[id] !== T8[rid]);
  say('fill-in on + 2 computers → 2 vs 2 (me + computer teammate)', st.g.ids.length === 4 && !!mate && foes8.length === 2, JSON.stringify(T8));
  await calm(r); await live(r); await sleep(300);
  const [f1, f2] = foes8;
  // 看得出方向：头、发亮的面罩、背包；头跟着瞄准转
  const p8 = await duel(r, f1, 22); await sleep(100);
  await P8(([f]) => { const P = window.__party, z = P.x('zj'), b = P.x('zjOf')(f), m = z.me; b.yaw = Math.atan2(-(m.x - b.x), -(m.z - b.z)); b.pitch = Math.atan2(P.x('zjChest')(m) - P.x('zjEye')(b), Math.hypot(m.x - b.x, m.z - b.z)); b.scoped = true; P.x('zjAimAt')(f, false); }, [f1]); await sleep(450);
  const face = await P8(([f]) => { const z = window.__party.x('zj'), o = z.r3 && z.r3.pl[f]; return o ? { a: !!(o.a && o.a.g && o.a.head), pt: o.pt, an: o.an, md: o.md, glint: o.glint.visible, pitch: z.bots[f].pitch } : null; }, [f1]);
  say('3D people are the real characters; they aim where they look, focused face, scope glint', !!face && face.a && Math.abs(face.pt - face.pitch) < 0.02 && face.an === 'aim' && face.md === 'focus' && face.glint, JSON.stringify(face));
  const aw = await P8(() => { const e = document.querySelector('#zjAimW'); return { on: e.classList.contains('on'), t: e.textContent }; });
  say('"有人开镜瞄你" warning while a scoped enemy aims at me', aw.on && /瞄你（前面）/.test(aw.t), JSON.stringify(aw));
  await r.shot('snipe_r3_facing');
  await P8(([f]) => { const b = window.__party.x('zjOf')(f); b.yaw += 1.2; }, [f1]); await sleep(300);
  say('…and it goes away when they look elsewhere', !(await P8(() => document.querySelector('#zjAimW').classList.contains('on'))));
  await P8(([f]) => { window.__party.x('zjOf')(f).scoped = false; }, [f1]);
  // 第三人称
  await P8(() => window.__party.x('zjSetSave')({ tp: true })); await sleep(400);
  const tp = await P8(() => { const P = window.__party, z = P.x('zj'), o = z.r3.pl[P.me.id]; return { d: z.camD, me: !!o && o.g.visible, gun: z.r3.gun.visible }; });
  say('3rd person: camera behind me, my body shows, no gun view-model', tp.d > 1.5 && tp.me && !tp.gun, JSON.stringify(tp));
  await r.shot('snipe_r3_third');
  await P8(() => window.__party.x('zjScope')(true)); await sleep(300);
  say('3rd person + scope → first person through the scope', await P8(() => { const z = window.__party.x('zj'); return !z.camP && !z.r3.gun.visible; }));
  await P8(() => window.__party.x('zjScope')(false)); await P8(() => window.__party.x('zjSetSave')({ tp: false })); await sleep(200);
  // 跳
  await P8(([p]) => { const P = window.__party, m = P.x('zj').me; Object.assign(m, { x: p[0], z: p[1], y: 0, vy: 0 }); P.x('zj').jq = 1; }, [p8]); await sleep(250);
  const jy1 = await P8(() => window.__party.x('zj').me.y); await sleep(1100); const jy2 = await P8(() => window.__party.x("zj").me.y);
  say('⤴️ jump goes up and lands again', jy1 > 0.4 && jy2 < 0.05, `${jy1.toFixed(2)} → ${jy2.toFixed(2)}`);
  // 翻矮墙：跳起来碰到 1.25 米的墙 → 站上去
  const cl = await P8(() => { const P = window.__party, z = P.x('zj'), w = z.map.box.find(o => o.k === 'w' && o.w > 1.2), b = { x: w.x0 - 0.3, z: w.z, y: 0.6, vy: -0.5, c: 0 }; b.x = w.x0 + 0.05; P.x('zjCollide')(b); return { y: b.y, h: w.h, on: b.x > w.x0 && b.x < w.x1 }; });
  say('climb: jumping into a low wall puts you on top of it', Math.abs(cl.y - cl.h) < 0.01 && cl.on, JSON.stringify(cl));
  const nc = await P8(() => { const P = window.__party, z = P.x('zj'), w = z.map.box.find(o => o.k === 'w' && o.w > 1.2), b = { x: w.x0 + 0.05, z: w.z, y: 0, vy: 0, c: 0 }; P.x('zjCollide')(b); return b.x <= w.x0; });
  say('…but walking into it without jumping is blocked', nc);
  // 楼梯走上屋顶
  const roof = await P8(() => { const P = window.__party, z = P.x('zj'), h = z.map.blds.find(b => b.st), s = h.st, m = { x: s.x - s.dx * 0.9, z: s.z - s.dz * 0.9, y: 0, vy: 0, c: 0 }, col = P.x('zjCollide'), mv = P.x('zjMoveV'); let maxY = 0;
    const L = ((s.dx ? h.w : h.d) - 0.4) / 6 * 5; for (let i = 0; i < Math.ceil((L + 0.9) / 0.03); i++) { m.x += s.dx * 0.03; m.z += s.dz * 0.03; col(m); mv(m, 1 / 60); maxY = Math.max(maxY, m.y); }
    for (let i = 0; i < 90; i++) { const dx = h.x - m.x, dz = h.z - m.z, d = Math.hypot(dx, dz) || 1; m.x += dx / d * 0.03; m.z += dz / d * 0.03; col(m); mv(m, 1 / 60); }
    for (let i = 0; i < 60; i++) mv(m, 1 / 60); return { y: +m.y.toFixed(2), maxY: +maxY.toFixed(2), in: m.x > h.x0 && m.x < h.x1 && m.z > h.z0 && m.z < h.z1 }; });
  say('stairs: walk up the 6 steps and onto the roof', roof.y > 2.9 && roof.in, JSON.stringify(roof));
  // 门口走得进去、墙挡子弹和视线
  const door = await P8(() => { const P = window.__party, z = P.x('zj'), h = z.map.blds.find(b => b.dp), [dx0, dz0, nx, nz] = h.dp, m = { x: dx0 + nx * 1.3, z: dz0 + nz * 1.3, y: 0, vy: 0, c: 0 }, col = P.x('zjCollide'), mv = P.x('zjMoveV');
    for (let i = 0; i < 90; i++) { m.x -= nx * 0.03; m.z -= nz * 0.03; col(m); mv(m, 1 / 60); } return { in: m.x > h.x0 + 0.3 && m.x < h.x1 - 0.3 && m.z > h.z0 + 0.3 && m.z < h.z1 - 0.3, y: m.y }; });
  say('door: walk in through the doorway', door.in && door.y < 0.05, JSON.stringify(door));
  const wall = await P8(() => { const P = window.__party, z = P.x('zj'), hw = z.map.box.find(o => o.k === 'hw' && o.y0 === 0 && o.h > 2.5 && Math.max(o.w, o.d) > 1.6), ax = hw.w > hw.d, A = ax ? { x: hw.x, z: hw.z - 1.2, c: 0 } : { x: hw.x - 1.2, z: hw.z, c: 0 }, B = ax ? { x: hw.x, z: hw.z + 3, c: 0 } : { x: hw.x + 3, z: hw.z, c: 0 }; return { los: P.x('zjLOS')(A, B), los2: P.x('zjLOS')(A, { ...B, x: ax ? B.x : hw.x - 4, z: ax ? hw.z - 4 : B.z }) }; });
  say('house walls block sight + bullets (open ground does not)', wall.los === false && wall.los2 === true, JSON.stringify(wall));
  // 进屋子打：同一个房间，开枪打得到
  const room = await P8(([f]) => { const P = window.__party, z = P.x('zj'), free = P.x('zjFreeAt'), los = P.x('zjLOS');
    for (const h of z.map.blds) { const wide = h.w >= h.d, A = wide ? [h.x - h.w / 4, h.z - h.d / 4] : [h.x - h.w / 4, h.z - h.d / 4], B = wide ? [h.x - h.w / 4, h.z + h.d / 4] : [h.x + h.w / 4, h.z - h.d / 4];
      if (!free(A[0], A[1], 0.5) || !free(B[0], B[1], 0.5)) continue; const a = { x: A[0], z: A[1], c: 0 }, b = { x: B[0], z: B[1], c: 0 }; if (!los(a, b)) continue;
      Object.assign(z.me, { x: A[0], z: A[1], y: 0, vy: 0, c: 0 }); Object.assign(P.x('zjOf')(f), { x: B[0], z: B[1], y: 0, vy: 0, tx: B[0], tz: B[1], c: 0, wp: null }); return true; } return false; }, [f2]);
  await sleep(200); await ready(r); const hpF2 = await hpOf(r, f2);
  const sh8 = await P8(([f]) => { const P = window.__party; P.x('zjAimAt')(f, false); const ok = P.x('zjFire')(); return ok; }, [f2]); await sleep(500);
  say('indoor fight: same room, shot hits', room && sh8 !== false && (await hpOf(r, f2)) < (hpF2 == null ? 100 : hpF2), `room ${room} hp ${hpF2} → ${await hpOf(r, f2)}`);
  await P8(() => window.__party.x('zjSetSave')({ tp: true })); await sleep(400);
  const tpIn = await P8(() => window.__party.x('zj').camD);
  say('3rd person indoors: camera pulls in instead of going through the wall', tpIn > 0.2 && tpIn < 2.9, tpIn);
  await r.shot('snipe_r3_indoor'); await P8(() => window.__party.x('zjSetSave')({ tp: false }));
  await P8(([f]) => { window.__party.x('zj').hp[f] = 100; }, [f2]);
  // 💨 烟雾弹：挡住人和电脑的视线
  const p9 = await duel(r, f1, 20); await sleep(150);
  say('before smoke: we can see each other', await P8(([f]) => { const P = window.__party, G = P.x('zjG')(); return P.x('zjSeen')(G, P.me.id, f) && P.x('zjSeen')(G, f, P.me.id); }, [f1]));
  await P8(([f]) => { const P = window.__party, m = P.x('zj').me, b = P.x('zjOf')(f); P.x('zjBoomFx')({ k: 'smoke', n: 't', p: [(m.x + b.x) / 2, 0.1, (m.z + b.z) / 2] }); P.x('zjAimAt')(f, false); }, [f1]); await sleep(1600);
  say('💨 smoke: I cannot see them, the computer cannot see me', await P8(([f]) => { const P = window.__party, G = P.x('zjG')(); return !P.x('zjSeen')(G, P.me.id, f) && !P.x('zjSeen')(G, f, P.me.id); }, [f1]));
  await r.shot('snipe_r3_smoke');
  await P8(() => { window.__party.x('zj').smokes = []; });
  // 💣 手雷：丢出去、飞一段、炸了扣血（越近越痛）
  await P8(() => { const m = window.__party.x('zj').me; m.inv.frag = 2; m.inv.smoke = 1; }); await sleep(250);
  say('💣 button shows with the count; switch chip when you have both', await P8(() => !document.querySelector('#zjNade').classList.contains('no') && /手雷 2/.test(document.querySelector('#zjNade').textContent) && document.querySelector('#zjNadeSw').classList.contains('on')));
  const th = await P8(() => { const P = window.__party, z = P.x('zj'), m = z.me; m.pitch = 0.2; const ok = P.x('zjThrow')('frag'); const n = z.nades[z.nades.length - 1]; return { ok, n: z.nades.length, inv: m.inv.frag, p0: n && n.p.slice() }; }); await sleep(500);
  const th2 = await P8(() => { const z = window.__party.x('zj'), n = z.nades[z.nades.length - 1]; return n ? n.p : null; });
  say('throw: 💣 flies in an arc, one less in the bag', th.ok && th.inv === 1 && !!th2 && Math.hypot(th2[0] - th.p0[0], th2[2] - th.p0[2]) > 3, JSON.stringify({ th, th2 }));
  await sleep(2300);
  await P8(([f]) => { const P = window.__party, b = P.x('zjOf')(f), z = P.x('zj'); z.hp[f] = 100; z.ar[f] = 0; z.nades.push({ id: P.me.id, k: 'frag', nid: 'tf', p: [b.x + 4, 0.1, b.z], v: [0, 0, 0], t: 0, acc: 0, fuse: 0.1 }); }, [f1]); await sleep(250);
  await r.shot('snipe_r3_frag');
  const hpG = await hpOf(r, f1);
  say('💣 explosion 4 m away hurts (not a kill)', hpG > 0 && hpG < 70, hpG);
  const blk = await P8(([f]) => { const P = window.__party, z = P.x('zj'), hw = z.map.box.find(o => o.k === 'hw' && o.y0 === 0 && o.h > 2.5 && Math.max(o.w, o.d) > 1.6), ax = hw.w > hw.d, b = P.x('zjOf')(f); Object.assign(b, ax ? { x: hw.x, z: hw.z + 1.1 } : { x: hw.x + 1.1, z: hw.z }, { y: 0, tx: null }); b.tx = b.x; b.tz = b.z; z.hp[f] = 100; const p = ax ? [hw.x, 0.1, hw.z - 1.1] : [hw.x - 1.1, 0.1, hw.z]; z.nades.push({ id: P.me.id, k: 'frag', nid: 'tw', p, v: [0, 0, 0], t: 0, acc: 0, fuse: 0.05 }); return true; }, [f2]); await sleep(300);
  say('💣 a wall between you and the blast protects you', blk && (await hpOf(r, f2)) === 100, await hpOf(r, f2));
  // 电脑也会丢手雷
  await duel(r, f2, 16); await sleep(100);
  const bt0 = await P8(([f]) => { const P = window.__party, z = P.x('zj'), Z = P.x('ZJ'), G = P.x('zjG')(); Z.BOT_NADE = 1; if (P.x('zjEl')(G) < Z.SAFE + 1) z.tOff = (z.tOff || 0) + Z.SAFE + 1; for (const [id, b] of Object.entries(z.bots)) b.frz = id !== f; const b = z.bots[f]; b.inv.frag = 1; b.react = 0; b.bolt = 0; b.tgt = null; b.think = 0; z.botsOff = 0; return z.botThrown || 0; }, [f2]);
  const bt = await until(() => P8(() => window.__party.x('zj').botThrown || 0).then(v => v > bt0), 9000, 100);
  await P8(() => { const P = window.__party, z = P.x('zj'); z.botsOff = 1; P.x('ZJ').BOT_NADE = 0.18; for (const b of Object.values(z.bots)) b.frz = 0; });
  say('computers throw 💣 at you sometimes', !!bt);
  await sleep(2800);
  await P8(([mt]) => { const P = window.__party, z = P.x('zj'), G = P.x('zjG')(); if (P.x('zjKn')(G, P.me.id)) { Object.assign(P.x('zjOf')(mt), { x: z.me.x + 1, z: z.me.z }); P.x('zjRevive')(G, mt, P.me.id); } z.hp[P.me.id] = 100; }, [mate]); await sleep(300);
  // 倒地 → 救人
  await P8(([mt, f]) => { const P = window.__party, z = P.x('zj'), G = P.x('zjG')(), b = P.x('zjOf')(mt); Object.assign(b, { x: z.me.x + 1.2, z: z.me.z, tx: z.me.x + 1.2, tz: z.me.z }); P.x('zjDamage')(G, f, mt, 1, 30); }, [mate, f1]); await sleep(500);
  st = await r.st();
  say('team mode: 0 HP → knocked (not out), saved for everyone', !!(st.g.kn || {})[mate] && !st.g.dead[mate] && (await P8(([mt]) => { const P = window.__party; return P.x('zjKn')(P.x('zjG')(), mt); }, [mate])), JSON.stringify(st.g.kn));
  say('"救" button shows next to a knocked teammate', await P8(() => document.querySelector('#zjRevive').classList.contains('on') && /按住救/.test(document.querySelector('#zjRevive').textContent)));
  await r.page.locator('#zjRevive').dispatchEvent('pointerdown', { pointerId: 21 }); await sleep(2000);
  await r.shot('snipe_r3_revive');
  say('holding 救 fills up (not done at 2 s)', await P8(([mt]) => { const P = window.__party, z = P.x('zj'); return !!z.rv && P.x('zjKn')(P.x('zjG')(), mt); }, [mate]));
  await sleep(2600); st = await r.st();
  say('after 4 s the teammate is back up with 30 HP', !(st.g.kn || {})[mate] && !st.g.dead[mate] && (await hpOf(r, mate)) === 30, JSON.stringify({ kn: st.g.kn, hp: await hpOf(r, mate) }));
  await X(r, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 21 })));
  // 我倒地：不能开枪，看得到还剩几秒
  await P8(([f]) => { const P = window.__party, G = P.x('zjG')(); P.x('zjDamage')(G, f, P.me.id, 1, 30); }, [f1]); await sleep(500);
  const kn8 = await P8(() => { const P = window.__party; return { kn: P.x('zjKn')(P.x('zjG')(), P.me.id), cls: document.querySelector('#zjCv').classList.contains('knock'), msg: document.querySelector('#zjMsg').textContent, fire: P.x('zjFire')(), fireVis: getComputedStyle(document.querySelector('#zjFire')).visibility }; });
  say('me knocked: red screen, "你倒地了 · 还有 N 秒", fire buttons gone, cannot shoot', kn8.kn && kn8.cls && /你倒地了 · 还有 \d+ 秒/.test(kn8.msg) && kn8.fire === false && kn8.fireVis === 'hidden', JSON.stringify(kn8));
  await r.shot('snipe_r3_knocked');
  await P8(() => { const P = window.__party, z = P.x('zj'); z.keys = z.keys || {}; }); const crawl0 = await P8(() => { const m = window.__party.x('zj').me; return [m.x, m.z]; });
  await P8(() => { window.__party.x('zj').joy = { x: 0, y: -1 }; }); await sleep(1000); await P8(() => { window.__party.x('zj').joy = null; });
  const crawl1 = await P8(() => { const m = window.__party.x('zj').me; return [m.x, m.z]; }), cd = Math.hypot(crawl1[0] - crawl0[0], crawl1[1] - crawl0[1]);
  say('knocked: you can still crawl, slowly', cd > 0.3 && cd < 1.8, cd.toFixed(2));
  await P8(([mt]) => { const P = window.__party, z = P.x('zj'), G = P.x('zjG')(); Object.assign(P.x('zjOf')(mt), { x: z.me.x + 1, z: z.me.z }); P.x('zjRevive')(G, mt, P.me.id); }, [mate]); await sleep(400);
  say('teammate revives me → I can play again', await P8(() => { const P = window.__party; return !P.x('zjKn')(P.x('zjG')(), P.me.id) && !document.querySelector('#zjCv').classList.contains('knock'); }));
  // 电脑队友会去救倒地的人
  await P8(([f]) => { const P = window.__party, G = P.x('zjG')(), z = P.x('zj'); z.hp[f] = 40; P.x('zjDamage')(G, P.me.id, f, 0, 30); }, [f1]); await sleep(400);
  say('enemy computer knocked', await P8(([f]) => { const P = window.__party; return P.x('zjKn')(P.x('zjG')(), f); }, [f1]));
  await P8(([a, b]) => { const P = window.__party, z = P.x('zj'), A = P.x('zjOf')(a), B = P.x('zjOf')(b); Object.assign(B, { x: A.x + 7, z: A.z, y: 0, vy: 0, wp: null, tgt: null, think: 0 }); P.x('ZJ').BOT_SEE = 0; for (const [id, q] of Object.entries(z.bots)) q.frz = id !== b; z.botsOff = 0; }, [f1, f2]);
  const rev = await until(() => P8(([f]) => { const P = window.__party; return !P.x('zjKn')(P.x('zjG')(), f) && !P.x('zjG')().dead[f]; }, [f1]), 9000, 150);
  await P8(() => { const P = window.__party, z = P.x('zj'); z.botsOff = 1; P.x('ZJ').BOT_SEE = 130; for (const q of Object.values(z.bots)) q.frz = 0; });
  say('a computer runs over and revives its knocked teammate', !!rev);
  // 倒地再中一枪 = 淘汰；20 秒没人救 = 淘汰；最后一个 = 直接淘汰
  await P8(([f]) => { const P = window.__party, G = P.x('zjG')(); P.x('zjDamage')(G, P.me.id, f, 1, 30); }, [f1]); await sleep(300);
  await P8(([f]) => { const P = window.__party, G = P.x('zjG')(); P.x('zjDamage')(G, P.me.id, f, 0, 30); }, [f1]); await sleep(400);
  st = await r.st(); say('knocked + hit again → out', !!st.g.dead[f1] && !(st.g.kn || {})[f1], JSON.stringify(st.g.dead[f1]));
  await P8(([mt, f]) => { const P = window.__party, G = P.x('zjG')(); P.x('ZJ').KNOCK = 1; P.x('zjDamage')(G, f, mt, 1, 30); }, [mate, f2]);
  await until(() => r.st().then(v => !!v.g.dead[mate]), 6000, 200); st = await r.st(); await P8(() => { window.__party.x('ZJ').KNOCK = 20; });
  say('knocked and nobody helps → bleeds out', !!st.g.dead[mate], JSON.stringify({ kn: st.g.kn, dead: Object.keys(st.g.dead) }));
  await P8(([f]) => { const P = window.__party, G = P.x('zjG')(); P.x('zjDamage')(G, f, P.me.id, 1, 30); }, [f2]); await sleep(600);
  st = await r.st(); say('last one on the team: no knock, out → other side wins the round', st.g.round === 2 && (st.g.wins || {})[String(T8[f2])] === 1 && !(st.g.kn || {})[rid], JSON.stringify({ r: st.g.round, w: st.g.wins }));
  // 按钮不挡 HUD（加了 跳 / 手雷 / 救 / 瞄你提醒）
  await live(r); await calm(r); await sleep(200);
  const pz = await duel(r, mate, 1.3); await sleep(100);
  await P8(([mt, f]) => { const P = window.__party, z = P.x('zj'), G = P.x('zjG')(); z.me.inv.frag = 1; z.me.inv.smoke = 1; z.ar[mt] = 0; P.x('zjDamage')(G, f, mt, 1, 30); }, [mate, f2]); await sleep(400);
  for (const [w, hh] of [[390, 760], [844, 390], [740, 360]]) { await r.page.setViewportSize({ width: w, height: hh }); await sleep(600); await fillFeed(r); await P8(() => { const e = document.querySelector('#zjAimW'); e.classList.add('on'); e.textContent = '👁️ 有人开镜瞄你（左边）'; }); L = await hudHit(r, 1);
    say(`round 3 buttons (jump / 💣 / 救 / warning) clear at ${w}×${hh}`, L.bad.length === 0 && L.btn >= 9, JSON.stringify(L)); await r.shot(`snipe_r3_hud_${w}`); }
  await r.page.setViewportSize({ width: 390, height: 760 }); await sleep(300);
  // 手机卡：短暂卡一下不换；一直低于 18 帧 → 自动换 2D（以前帧时间先夹到 0.05，永远到不了 0.055）
  await P8(() => { const P = window.__party; P.x('ZJ').SLOW = 0.055; P.x('zj').ema = 0.016; const t = performance.now(); while (performance.now() - t < 400); }); await sleep(400);
  say('slow phone: one short hiccup keeps 3D', await P8(() => !!window.__party.x('zj').r3));
  await P8(() => { window.__zjBusy = setInterval(() => { const t = performance.now(); while (performance.now() - t < 90); }, 0); });
  const went2d = await until(() => P8(() => !window.__party.x('zj').r3), 8000, 200);
  await P8(() => { clearInterval(window.__zjBusy); window.__party.x('ZJ').SLOW = 9; }); await sleep(300);
  say('slow phone: under 18 fps for a while → switches to 2D by itself', !!went2d);
  // 2D 也看得出方向（扇形）
  await P8(() => window.__party.x('zj3Off')()); await sleep(300); const wg0 = await P8(() => window.__party.x("zj").wedges || 0); await sleep(400);
  say('2D: everyone has a facing wedge', (await P8(() => window.__party.x('zj').wedges || 0)) > wg0); await r.shot('snipe_r3_2d');
  await P8(() => window.__party.lobby.toLobby()); await sleep(300);
  // 两个真人：准备画面有自己的设定、选同一队 + 不补 → 2 打 1；手雷经过网络
  const q1 = await client('房主3'); const qc = (await q1.st()).code; const q2 = await client('客人3', { room: qc }); await sleep(800);
  await X(q1, () => { const L = window.__party.lobby; L.pickGame('snipe'); }); await sleep(300); await X(q1, () => { const L = window.__party.lobby; L.opt('snipe', 'kind', 'duel'); L.opt('snipe', 'dbal', 'off'); }); await sleep(300);
  await X(q1, () => window.__party.lobby.ready()); await sleep(900);
  say('ready screen shows "你这台手机的设定" for everyone', (await q2.has('#rdyBg #zjPre #zjPreGyro')) && (await q1.has('#rdyBg #zjPre')));
  await q2.click('[data-zjtp="1"]', 300); await q2.click('#zjPreHold', 200);
  say('guest picks 3rd person + hold-fire on their own phone only', (await X(q2, () => { const z = window.__party.x('zjSet'); return z.tp && z.hold; })) && (await X(q1, () => !window.__party.x('zjSet').tp)));
  await q2.shot('snipe_r3_ready');
  await q1.click('[data-pt="0"]', 300); await q2.click('[data-pt="0"]', 400); await q2.click('#rdyOk', 300); await q1.click('#rdyGo', 1800);
  st = await q1.st(); const qT = st.g.team || {}, qh = [await meId(q1), await meId(q2)];
  say('both picked red + no fill-in → 2 humans vs 1 computer', st.g.ids.length === 3 && qT[qh[0]] === 0 && qT[qh[1]] === 0 && st.g.ids.filter(id => qT[id] === 1).length === 1, JSON.stringify(qT));
  for (const c of [q1, q2]) { await calm(c); await X(c, () => window.__party.x('zj3Off')()); } await live(q1); await live(q2); await sleep(300);
  await X(q2, () => { const P = window.__party, m = P.x('zj').me; m.inv.frag = 1; P.x('zjThrow')('frag'); }); await sleep(700);
  say('guest throws 💣 → host sees it flying', await X(q1, () => window.__party.x('zj').nades.length >= 1));
  await sleep(2600);
  say('host blows it up → guest sees the blast', await X(q2, () => window.__party.x('zj').nades.length === 0));
  await X(q2, () => window.__party.x('zjSetSave')({ tp: false, hold: false }));
  // ═══ 6) ✈️ 离线模式：整局对电脑，不碰网络 ═══
  const o = await client('飞机上'); const onet = []; await X(o, () => window.__party.x('home')()); await sleep(400); // 先离开联机房间（跟 t_offline 一样）
  await o.page.route('**/*', r => { const q = r.request(), t = q.resourceType(); if (['document', 'script', 'stylesheet', 'font', 'image'].includes(t)) return r.fallback(); onet.push(t + ' ' + q.url()); return r.abort(); });
  await o.ev(() => { localStorage.setItem('pg.offline', '1'); location.href = location.pathname; }).catch(() => {}); // 跟按「✈️ 离线玩」一样（那个按钮 t_offline 有测）
  await o.page.waitForSelector('#offGo', { timeout: 15000 }); await o.click('#offGo', 1500);
  say('offline mode room', /^OF/.test((await o.st()).code) && (await o.ev(() => window.__jkOff)) === 'flag');
  await o.page.context().setOffline(true); // 真的断网
  await X(o, () => window.__party.lobby.pickGame('snipe')); await sleep(300); await X(o, () => window.__party.lobby.opt('snipe', 'best', 1)); await sleep(200);
  await X(o, () => window.__party.lobby.start()); await sleep(1500);
  st = await o.st(); const oid = await meId(o);
  say('offline: snipe starts with computers', st.phase === 'play' && st.game === 'snipe' && st.g.ids.length >= 6, st.g.ids.length);
  await live(o); await X(o, () => { window.__party.x('zj').botsOff = 0; }); await sleep(9000); // 电脑真的在打
  st = await o.st(); say('offline: still in the game after 9s (not kicked home)', st.phase === 'play' && (await o.has('#zjCv')));
  const oleft = (await aliveIds(o)).filter(id => id !== oid);
  if ((await aliveIds(o)).includes(oid)) await X(o, ids => { const P = window.__party, G = P.x('zjG')(); ids.forEach(id => P.x('zjDamage')(G, P.me.id, id, 1, 30)); }, oleft);
  else await X(o, ids => { const P = window.__party, G = P.x('zjG')(); ids.slice(1).forEach(id => P.x('zjDamage')(G, ids[0], id, 1, 30)); }, oleft);
  await sleep(1200); st = await o.st();
  say('offline: round plays to the end screen', st.g.ph === 'over' && !!st.g.win && (await o.has('.endcard')), JSON.stringify({ ph: st.g.ph, win: st.g.win }));
  await o.shot('snipe_offline_end');
  // 离线 ⚔️ 对狙：1 对 1 电脑，打到 3 分
  await X(o, () => window.__party.lobby.toLobby()); await sleep(500); await X(o, () => window.__party.lobby.opt('snipe', 'kind', 'duel')); await sleep(300); await X(o, () => window.__party.lobby.start()); await sleep(1500);
  st = await o.st(); const ob = st.g.ids.find(id => id !== oid);
  say('offline duel: 1 vs 1 computer', st.g.kind === 'duel' && st.g.ids.length === 2, st.g.ids.length);
  for (let i = 0; i < 3; i++) { await live(o); await X(o, ([b]) => { const P = window.__party, G = P.x('zjG')(); P.x('zjDamage')(G, P.me.id, b, 1, 50); }, [ob]); await sleep(900); }
  st = await o.st(); say('offline duel: plays to 3 and ends', st.g.ph === 'over' && Math.max(st.g.wins['0'] || 0, st.g.wins['1'] || 0) === 3, JSON.stringify(st.g.wins));
  await o.shot('snipe_offline_duel_end');
  say('offline: no network requests at all (both games)', onet.length === 0, onet.slice(0, 4).join(' '));
  await o.page.context().setOffline(false);

  const errs = await done([s, h, a, b, f, d, o, r, q1, q2]);
  console.log(fails ? `FAILS ${fails}` : 'ALL OK', '\nERRORS', JSON.stringify(errs));
})();
