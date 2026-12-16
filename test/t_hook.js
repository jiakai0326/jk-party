// 🪝 勾勾乐：走路（键盘 + 摇杆）、👊 打中扣血 + 有冷却（按钮显示秒数）、打中马上送出、勾中后连招多扣、⚡ 闪现（别人那边直接跳过去）、🪝 按住转圈 → 拖方向 → 放手射出 → 勾中拉过来 + 晕、
// 真按钮按住放手会射、打倒（扣命、算打倒数）、三条命打完结束排名；一个人玩有电脑、电脑会动会打、勾电脑。
// 2026-12-16 加：先选英雄才开打、3D 画面、道具（补血 / 护盾挡钩子 / 加速 / 冷却重置）、红蓝组队（电脑补人、同队打不到勾不到、剩一队赢）。
const { boot, client, sleep, done } = require('./lib');
const X = (c, f, a) => c.ev(f, a);
const me = c => X(c, () => { const g = window.__party.x('gou'); const m = g.me; return { x: m.x, y: m.y, hp: m.hp, stun: m.stun, pull: !!m.pull, hcd: m.hcd, fcd: m.fcd, pcd: m.pcd, aim: g.aim ? g.aim.a : null, hooks: g.hooks.length }; });
const place = (c, x, y) => X(c, ([x, y]) => { const m = window.__party.x('gou').me; Object.assign(m, { x, y, inv: 0, stun: 0, pull: null, pcd: 0, fcd: 0, hcd: 0 }); }, [x, y]);
const seen = (c, id) => X(c, id => { const p = window.__party.x('gou').pos[id]; return p ? { x: p.x, y: p.y, hp: p.hp, s: p.s } : null; }, id);
(async () => {
  await boot({ lat: 40 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }); await sleep(700);
  await h.ev(() => window.__party.lobby.pickGame('hook')); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(1200);
  let st = await h.st(); const ih = await X(h, () => window.__party.me.id), ia = await X(a, () => window.__party.me.id);
  console.log('hero pick first', st.g.ph === 'pick', '| cards', await h.has('[data-gouhero="tie"]') && await a.has('[data-gouhero="yue"]'), '| no pad yet', !(await h.has('#gouJoy')));
  await sleep(600); await a.page.click('[data-gouhero="yue"]', { timeout: 8000 }); await sleep(400); await h.shot('hook_pick'); await h.page.click('[data-gouhero="tie"]', { timeout: 8000 }); await sleep(1800);
  st = await h.st(); console.log('picked heroes → play', st.g.ph === 'play', '| heroes saved', st.g.hero[ih] === 'tie' && st.g.hero[ia] === 'yue');
  await X(h, () => { window.__party.x('gou').itT = 1e9; }); // 测试中不要自己长道具（会乱加血）
  console.log('fps host', await X(h, () => new Promise(r => { let n = 0; const t0 = performance.now(), f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else r(n); }; f(); })));
  console.log('3D on', await X(h, () => !!window.__party.x('gou').r3), await h.has('#gouCv canvas.gou3d'), await X(a, () => !!window.__party.x('gou').r3));
  console.log('started', st.phase === 'play' && st.game === 'hook', 'players', st.g.ids.length === 2, 'no bot', !st.g.ids.some(id => id.startsWith('bot')), 'lives 3', st.g.lives[ih] === 3 && st.g.lives[ia] === 3, 'pad', await h.has('#gouJoy') && await h.has('#gouH') && await h.has('#gouP') && await h.has('#gouF'));
  await h.shot('hook_count');
  for (const c of [h, a]) await X(c, () => window.__party.x('gou3Off')()); // 测试机同时开很多页、又没有显卡，3D 只有十几帧：要量时间的部分用 2D 测，3D 截图在下面一个人玩 / 组队拍
  await sleep(3200);
  // 1) 走路：键盘 → 自己马上动；对方那边看到也跟上
  await place(h, 300, 200); await place(a, 1100, 900); await sleep(400);
  let m0 = await me(h); await h.page.keyboard.down('d'); await sleep(60); const m1 = await me(h); await sleep(540); await h.page.keyboard.up('d'); const m2 = await me(h); await sleep(400);
  const sv = await seen(a, ih);
  console.log('walk: moves at once (no wait for network)', m1.x > m0.x + 2, 'walked', Math.round(m2.x - m0.x), '| guest sees it', !!sv && Math.abs(sv.x - m2.x) < 25 && Math.abs(sv.y - m2.y) < 25, sv && Math.round(sv.x), Math.round(m2.x));
  // 摇杆（真的手指拖）
  const jb = await h.page.locator('#gouJoy').boundingBox(); const j0 = await me(h);
  await h.page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2); await h.page.mouse.down(); await h.page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2 + 45); await sleep(500); await h.shot('hook_joy'); await h.page.mouse.up(); await sleep(80);
  const j1 = await me(h); console.log('joystick drag down walks down', j1.y > j0.y + 60, Math.round(j1.y - j0.y), 'joystick released', await X(h, () => window.__party.x('gou').joy === null));
  // 2) 👊 打中扣血（出手的人判定，被打的人自己扣）
  await place(h, 300, 200); await place(a, 360, 200); await sleep(600);
  await X(h, () => { window.__party.x('gou').hitQ = 1; }); await sleep(40); const hv = await seen(h, ia); await sleep(500); const ah = await me(a);
  const hp1 = await me(h), cdTxt = await X(h, () => document.querySelector('#gouP .cdn').textContent);
  console.log('punch: guest hp 100 → 90', ah.hp === 90, ah.hp, '| host sees hp drop at once', hv && hv.hp === 90, '| punch cooldown ~2.5s', hp1.pcd > 1.5, '| button shows seconds', /^[1-3]$/.test(cdTxt), cdTxt);
  await X(h, () => { window.__party.x('gou').hitQ = 1; }); await sleep(400); console.log('punch again during cooldown does nothing', (await me(a)).hp === 90);
  // 打中 → 对方手机扣血要多久（假服务器单程 40ms）
  const lags = []; for (let i = 0; i < 4; i++) { await place(h, 300, 200); await place(a, 360, 200); await sleep(450);
    await X(a, () => { const g = window.__party.x('gou'), hp0 = g.me.hp; window.__lag = null; const f = () => { if (g.me.hp !== hp0) window.__lag = Date.now(); else requestAnimationFrame(f); }; f(); });
    const t0 = await X(h, () => { window.__party.x('gou').hitQ = 1; return Date.now(); }); await sleep(500); const t1 = await X(a, () => window.__lag); lags.push(t1 ? t1 - t0 : -1); await X(a, () => { window.__party.x('gou').me.hp = 90; }); }
  console.log('punch reaches the other phone (ms, server 40ms each way):', lags.join(','), 'all < 160', lags.every(v => v > 0 && v < 160));
  await h.shot('hook_punch');
  // 3) ⚡ 闪现：往摇杆的方向跳一段；别人那边直接跳过去（不滑）
  await place(h, 300, 200); await sleep(300); const f0 = await me(h);
  await X(h, () => { const g = window.__party.x('gou'); g.joy = { x: 1, y: 0 }; g.flashQ = 1; }); await sleep(50); await X(h, () => { window.__party.x('gou').joy = null; }); const f1 = await me(h); await sleep(300); const fs = await seen(a, ih);
  console.log('flash: jumped ~200', f1.x - f0.x > 180, Math.round(f1.x - f0.x), 'cooldown', f1.fcd > 5, '| guest sees the jump', !!fs && Math.abs(fs.x - f1.x) < 20, fs && Math.round(fs.x));
  await X(h, () => { window.__party.x('gou').flashQ = 1; }); await sleep(60); const f2 = await me(h); console.log('flash again too soon does nothing', Math.abs(f2.x - f1.x) < 1);
  // 4) 🪝 按住 → 方向自己转圈 → 拖方向 → 放手射出 → 勾中：拉过来 + 晕 + 扣血
  await place(h, 150, 550); await place(a, 470, 550); await sleep(700);
  const ok = await X(h, () => window.__party.x('gouAimStart')('test')); const k0 = await me(h); await sleep(400); const k1 = await me(h);
  console.log('hook hold: aiming', ok, k0.aim != null, '| spins by itself', k1.aim - k0.aim > 1, (k1.aim - k0.aim).toFixed(2), 'rad / 0.4s', '| no hook flying yet', k1.hooks === 0);
  await h.shot('hook_aim');
  await X(h, () => window.__party.x('gouAimDrag')(0)); await sleep(60); const k2 = await me(h); console.log('drag sets direction', Math.abs(k2.aim) < 0.01);
  const fired = await X(h, () => window.__party.x('gouFire')()); const k3 = await me(h);
  console.log('release fires', fired, k3.hooks === 1, k3.aim === null, 'cooldown', k3.hcd > 3);
  await sleep(120); await h.shot('hook_fly'); let a1 = await me(a); for (let i = 0; i < 20 && !(a1.pull || a1.stun > 0); i++) { await sleep(25); a1 = await me(a); } await sleep(450); const a2 = await me(a);
  console.log('hooked guest: being pulled / stunned', a1.pull || a1.stun > 0, '| pulled next to me', a2.x < 230 && Math.abs(a2.y - 550) < 30, Math.round(a2.x), '| stunned', a2.stun > 0.5, '| hook is the big damage: hp -35', a2.hp === 55, a2.hp);
  await a.shot('hook_stunned');
  const hs = await seen(h, ia); console.log('host sees guest pulled in', !!hs && hs.x < 240, hs && Math.round(hs.x), 'stun flag', hs && hs.s === 1);
  // 被晕的人不能动、不能出招（测试机慢：晕的时间拉长一点，才来得及测）
  await X(a, () => { window.__party.x('gou').me.stun = 2.5; });
  await a.page.keyboard.down('d'); await sleep(250); await a.page.keyboard.up('d'); const a3 = await me(a); await X(a, () => { window.__party.x('gou').hitQ = 1; }); await sleep(80); const a4 = await me(a);
  console.log('stunned cannot move or punch', a3.stun > 0 && a3.x <= a2.x + 1, a4.pcd === 0);
  await X(h, () => { const m = window.__party.x('gou').me; m.pcd = 0; window.__party.x('gou').hitQ = 1; }); await sleep(350); const a6 = await me(a);
  console.log('combo: punch a hooked (stunned) player = 24', a6.hp === 31, a6.hp);
  await X(a, () => { window.__party.x('gou').me.stun = 0.2; }); await sleep(400); await a.page.keyboard.down('d'); await sleep(200); await a.page.keyboard.up('d'); const a5 = await me(a); console.log('stun wears off, can walk again', a5.x > a3.x + 20);
  // 真按钮：按住 🪝 400ms 再放手 → 射出
  await place(h, 150, 550); await place(a, 1100, 900); await sleep(300);
  const hb = await h.page.locator('#gouH').boundingBox(); await h.page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await h.page.mouse.down(); await sleep(400); const b1 = await me(h); const onCls = await X(h, () => document.querySelector('#gouH').classList.contains('on')); await h.page.mouse.up(); await sleep(100); const b2 = await me(h); const cdv = await X(h, () => +document.querySelector('#gouH').style.getPropertyValue('--cd'));
  console.log('button: hold spins', b1.aim != null && b1.hooks === 0, 'button lit', onCls, '| release fires', b2.hooks === 1 && b2.aim === null, '| cooldown shows on button', cdv > 0.8, cdv);
  await sleep(1200); console.log('hook comes back', (await me(h)).hooks === 0);
  // 道具：房主放在地上 → 走过去捡 → 自己马上有效果；房主把它从地上拿掉
  const drop = (ty, x, y) => X(h, ([ty, x, y]) => window.__party.x('save')(st => { st.g.items = st.g.items || []; st.g.itN = (st.g.itN || 0) + 1; st.g.items.push({ i: st.g.itN, ty, x, y }); }), [ty, x, y]);
  await place(h, 150, 200); await place(a, 700, 900); await X(a, () => { window.__party.x('gou').me.hp = 50; }); await sleep(300);
  await drop('heal', 712, 900); await sleep(900); const i1 = await me(a); st = await h.st();
  console.log('item ❤️: guest picks it up hp 50 → 85', i1.hp === 85, i1.hp, '| gone from the ground', (st.g.items || []).length === 0, '| host saw the pickup', await X(h, () => Object.keys(window.__party.x('gou').taken).length === 1));
  const walk5 = async () => { const v0 = await me(h); await h.page.keyboard.down('d'); await sleep(500); await h.page.keyboard.up('d'); return (await me(h)).x - v0.x; };
  await place(h, 300, 200); await sleep(150); const wn = await walk5();
  await drop('speed', 300, 200); await sleep(900); await h.shot('hook_items'); await place(h, 300, 200); await sleep(200); const wf = await walk5();
  console.log('item 👟: faster walking', wf > wn * 1.25, Math.round(wf), 'vs', Math.round(wn), 'in 0.5s', '| buff', await X(h, () => window.__party.x('gou').me.spd > 2));
  await place(h, 150, 550); await place(a, 470, 550); await X(a, () => { window.__party.x('gou').me.hp = 100; }); await sleep(300); await drop('shield', 470, 550); await sleep(900);
  const sa1 = await X(a, () => window.__party.x('gou').me.sh); const sh0 = await seen(h, ia); const shSeen = await X(h, id => window.__party.x('gou').pos[id].sh > 0, ia);
  await X(h, () => { window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(0); window.__party.x('gouFire')(); }); await sleep(700); const sa2 = await me(a), sa3 = await X(a, () => window.__party.x('gou').me.sh);
  console.log('item 🛡️: guest has shield', sa1 === 40, '| host sees it', shSeen, '| hook blocked: not pulled, no damage', Math.abs(sa2.x - 470) < 5 && sa2.hp === 100 && sa2.stun === 0, Math.round(sa2.x), sa2.hp, '| shield used up', sa3 === 0);
  await X(h, () => { const m = window.__party.x('gou').me; m.hcd = 3; m.pcd = 2; m.fcd = 5; }); await drop('reset', 152, 550); await sleep(900); const r1 = await me(h);
  console.log('item 🔄: cooldowns reset', r1.hcd === 0 && r1.pcd === 0 && r1.fcd === 0);
  // 5) 打倒：血打光 → 扣命、算打倒数、在别处复活；三条命打完结束，排名
  for (let k = 1; k <= 3; k++) {
    await place(h, 300, 200); await place(a, 360, 200); await X(a, () => { window.__party.x('gou').me.hp = 10; }); await sleep(600);
    await X(h, () => { window.__party.x('gou').hitQ = 1; }); await sleep(900);
    st = await h.st(); const ag = await me(a);
    console.log(`KO #${k}: lives`, st.g.lives[ia] === 3 - k, st.g.lives[ia], 'ko count', (st.g.ko || {})[ih] === k, k < 3 ? `respawned far away with full hp ${ag.hp === 100 && Math.hypot(ag.x - 300, ag.y - 200) > 200}` : '');
    if (k === 1) await a.shot('hook_ko');
  }
  await sleep(800); st = await h.st(); const sa = await a.st();
  console.log('game over', st.g.ph === 'over', 'winner host', st.g.win === ih, 'rank', JSON.stringify(st.g.rank) === JSON.stringify([ih, ia]), '| guest sees end card', sa.g.ph === 'over' && await a.has('.endcard'), '| pad gone', !(await a.has('#gouJoy')));
  await a.shot('hook_end'); await h.shot('hook_end_host'); await X(h, () => window.__party.x('gou3Off')());
  // 6) 一个人玩：有电脑；电脑会走、会打；勾电脑也会拉过来晕（房主那边直接算）
  const s = await client('一个人');
  await s.ev(() => window.__party.lobby.pickGame('hook')); await sleep(300); await s.ev(() => window.__party.lobby.start()); await sleep(800);
  await s.page.click('[data-gouhero="teng"]'); await sleep(1600); await X(s, () => { window.__party.x('gou').itT = 1e9; });
  st = await s.st(); const is = await X(s, () => window.__party.me.id), bot = st.g.ids.find(id => id.startsWith('bot'));
  console.log('solo: has a bot', st.g.ids.length === 2 && !!bot);
  await sleep(3200); const bp0 = await X(s, b => { const p = window.__party.x('gou').bots[b]; return [p.x, p.y]; }, bot); await sleep(600); const bp1 = await X(s, b => { const p = window.__party.x('gou').bots[b]; return [p.x, p.y]; }, bot);
  console.log('bot moves', Math.hypot(bp1[0] - bp0[0], bp1[1] - bp0[1]) > 30, '| 3D on', await X(s, () => !!window.__party.x('gou').r3));
  await X(s, b => { const g = window.__party.x('gou'); Object.assign(g.bots[b], { x: 1100, y: 250, stun: 9, think: 9, pull: null }); Object.assign(g.me, { x: 330, y: 860, inv: 0 }); window.__party.x('save')(st => { st.g.items = [['heal', 430, 860], ['shield', 330, 760], ['speed', 440, 770], ['reset', 230, 770]].map(([ty, x, y], i) => ({ i: 90 + i, ty, x, y })); }); }, bot);
  await sleep(700); await s.shot('hook_items3d'); await X(s, () => window.__party.x('save')(st => { st.g.items = []; }));
  await X(s, b => { const g = window.__party.x('gou'), p = g.bots[b]; Object.assign(p, { x: 470, y: 550, inv: 0, stun: 0, pull: null, think: 9, tgt: null }); Object.assign(g.me, { x: 150, y: 550, inv: 0, hcd: 0 }); }, bot);
  await X(s, () => { window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(0); window.__party.x('gouFire')(); }); await sleep(120); await s.shot('hook_fly3d');
  let bh; for (let i = 0; i < 25; i++) { await sleep(100); bh = await X(s, b => { const p = window.__party.x('gou').bots[b]; return { x: p.x, stun: p.stun, hp: p.hp, pull: !!p.pull }; }, bot); if (bh.hp < 100 && !bh.pull) break; }
  console.log('hook the bot: pulled + stunned + hp 65', bh.x < 240 && bh.stun > 0.3 && bh.hp === 65, Math.round(bh.x), bh.hp);
  await s.shot('hook_solo');
  await X(s, b => { const g = window.__party.x('gou'), p = g.bots[b]; Object.assign(p, { x: g.me.x + 50, y: g.me.y, stun: 0, pull: null, think: 0 }); Object.assign(g.me, { inv: 0, hp: 100 }); }, bot);
  let hit = false; for (let i = 0; i < 30 && !hit; i++) { await sleep(150); hit = (await me(s)).hp < 100; await X(s, () => { const m = window.__party.x('gou').me; m.inv = 0; }); }
  console.log('bot fights back', hit, (await me(s)).hp);
  // 7) 红蓝组队：2 个人 → 电脑补到 2 打 2；同队打不到、勾不到；剩一队就赢
  const t1 = await client('队长'); const tcode = (await t1.st()).code; const t2 = await client('队友', { room: tcode }); await sleep(700);
  await t1.ev(() => window.__party.lobby.pickGame('hook')); await sleep(200); await t1.ev(() => window.__party.lobby.opt('hook', 'mode', 'team')); await sleep(300); await t1.ev(() => window.__party.lobby.start()); await sleep(1200);
  st = await t1.st(); const u1 = await X(t1, () => window.__party.me.id), u2 = await X(t2, () => window.__party.me.id), TM = st.g.team || {}, side = n => st.g.ids.filter(id => TM[id] === n);
  console.log('team: bots fill to 4', st.g.ids.length === 4, '| 2 vs 2', side(0).length === 2 && side(1).length === 2, '| team badge on pick screen', await t1.has('.gou-team') && await t2.has('.gou-team'));
  await X(t1, () => window.__party.x('gouPickHero')('yan')); await X(t2, () => window.__party.x('gouPickHero')('yue'));
  for (let i = 0; i < 40 && (await t1.st()).g.ph !== 'play'; i++) await sleep(250); await X(t2, () => window.__party.x('gou3Off')()); await X(t1, () => { window.__party.x('gou').itT = 1e9; }); await sleep(3300);
  const freeze = () => X(t1, () => { const g = window.__party.x('gou'); for (const b of Object.values(g.bots)) Object.assign(b, { stun: 99, think: 99, pull: null, inv: 0 }); });
  const mate = st.g.ids.find(id => id !== u1 && TM[id] === TM[u1]), foe = st.g.ids.find(id => TM[id] !== TM[u1] && id.startsWith('bot')), foes = side(1 - TM[u1]);
  const putId = (id, x, y) => (id === u2 ? place(t2, x, y) : X(t1, ([id, x, y]) => Object.assign(window.__party.x('gou').bots[id], { x, y, pull: null, inv: 0, hp: 100 }), [id, x, y]));
  const hpId = async id => (id === u2 ? (await me(t2)).hp : X(t1, id => window.__party.x('gou').bots[id].hp, id));
  const xId = async id => (id === u2 ? (await me(t2)).x : X(t1, id => window.__party.x('gou').bots[id].x, id));
  for (const id of foes) await putId(id, 1200, 950); await freeze(); await place(t1, 300, 200); await putId(mate, 360, 200); await sleep(500);
  await X(t1, () => { window.__party.x('gou').hitQ = 1; }); await sleep(500);
  console.log('team: punching a teammate does nothing', await hpId(mate) === 100, mate === u2 ? '(teammate is the other phone)' : '(teammate is a bot)');
  await freeze(); await place(t1, 150, 550); await putId(mate, 470, 550); await putId(foe, 560, 550); await sleep(400); await freeze();
  const tf = await X(t1, () => { window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(0); return window.__party.x('gouFire')(); });
  let fh = 100; for (let i = 0; i < 25 && fh === 100; i++) { await sleep(100); fh = await X(t1, id => window.__party.x('gou').bots[id].hp, foe); }
  console.log('team: hook fired', tf, '| hook goes through teammate', await hpId(mate) === 100 && Math.abs(await xId(mate) - 470) < 5, '| and hits the enemy behind', fh === 65, fh);
  await t1.shot('hook_team');
  await X(t1, ids => { const sv = window.__party.x('save'), ge = window.__party.x('gouEnd'); sv(st => { ids.forEach(id => (st.g.lives[id] = 0)); ge(st); }); }, foes); await sleep(900);
  st = await t1.st(); const win = side(TM[u1]);
  console.log('team: last team standing wins', st.g.ph === 'over' && st.g.winT === TM[u1], '| winners ranked first', win.every(id => st.g.rank.indexOf(id) < 2), '| end card says team won', await t2.has('.endcard') && /队 赢了/.test(await X(t2, () => document.querySelector('.endcard h3').textContent)));
  await t2.shot('hook_team_end');
  console.log('ERRORS', await done([h, a, s, t1, t2]));
})();
