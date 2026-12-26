// 🪝 勾勾乐：走路（键盘 + 摇杆）、👊 打中扣血 + 有冷却（按钮显示秒数）、打中马上送出、勾中后连招多扣、⚡ 闪现（别人那边直接跳过去）、🪝 按住转圈 → 拖方向 → 放手（前摇一下）射出 → 勾中拉过来 + 晕、
// 真按钮按住放手会射、一个人玩有电脑、电脑会动会打、勾电脑。
// 2026-12-16 加：先选英雄才开打、3D 画面、道具（补血 / 护盾挡钩子 / 加速 / 冷却重置）、红蓝组队（电脑补人、同队打不到勾不到、剩一队赢）。
// 同天第二轮：3 张地图、草丛躲人、按住闪现、钩子前摇、勾完往后闪拉更远、要勾的 😋 吞噬 / ✨ 净化、五局三胜（比分 + 3-2-1、下一局满血）。
const { boot, client, sleep, done } = require('./lib');
const X = (c, f, a) => c.ev(f, a);
const me = c => X(c, () => { const g = window.__party.x('gou'); const m = g.me; return { x: m.x, y: m.y, hp: m.hp, stun: m.stun, pull: !!m.pull, hcd: m.hcd, fcd: m.fcd, pcd: m.pcd, ccd: m.ccd, cl: m.cl, clk: m.clk, ult: m.ult, eat: !!m.eat, wind: !!m.wind, aim: g.aim ? g.aim.a : null, aimK: g.aim ? g.aim.k : null, hooks: g.hooks.length }; });
const place = (c, x, y) => X(c, ([x, y]) => { const m = window.__party.x('gou').me; Object.assign(m, { x, y, inv: 0, stun: 0, pull: null, pcd: 0, fcd: 0, hcd: 0, rev: 0, wind: null }); }, [x, y]);
const seen = (c, id) => X(c, id => { const p = window.__party.x('gou').pos[id]; return p ? { x: p.x, y: p.y, hp: p.hp, s: p.s } : null; }, id);
const sees = (c, id) => X(c, id => { const G = window.__party.x('gouG')(); return window.__party.x('gouSeen')(G, window.__party.me.id, id); }, id);
const until = async (f, ms = 3000, step = 25) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const hudHit = c => X(c, () => { // 按钮有没有盖住画在画布上的 HUD（英雄血条 / 时间 / 比分 / 倒数 / 提示框），按钮之间有没有叠在一起、有没有跑出画面
  const g = window.__party.x('gou'), cr = g.canvas.getBoundingClientRect(), bad = [], hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const btn = ['#gouJoy', '#gouH', '#gouP', '#gouF', '#gouC'].map(q => [q, document.querySelector(q)]).filter(([, e]) => e && e.offsetParent && getComputedStyle(e).display !== 'none').map(([q, e]) => { const r = e.getBoundingClientRect(); return { n: q, x: r.left, y: r.top, w: r.width, h: r.height }; });
  const box = (g.boxes || []).map(b => ({ ...b, x: b.x + cr.left, y: b.y + cr.top }));
  for (const b of btn) { if (b.x < 0 || b.y < 0 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) bad.push(b.n + ' off screen'); for (const o of box) if (hit(b, o)) bad.push(b.n + ' covers ' + o.n); for (const o of btn) if (o !== b && o.n > b.n && hit(b, o)) bad.push(b.n + ' on ' + o.n); }
  { const m = g.me, a = g.P(m.x, m.y, 0), b = g.P(m.x, m.y, g.r3 ? 132 : 198), mine = { x: a.x - 34 + cr.left, y: b.y - 24 + cr.top, w: 68, h: a.y - b.y + 32 }; for (const o of box) if ((o.n === 'tips' || o.n === 'count') && hit(mine, o)) bad.push(o.n + ' covers me'); } // 倒数的时候要看得到自己站哪里
  return { bad, boxes: box.map(b => b.n).join(','), land: window.__party.x('gouLand')(cr.width, cr.height) };
});
// 竖屏镜头转 90 度：画面往下 = 地图 +x，所以测试里竖屏往 +x 走按 's'
const view = async c => { // 人站地图中间时，画面看得到地图哪些点（gou.P = 世界 → 画面）
  for (let i = 0; i < 8; i++) { await X(c, () => Object.assign(window.__party.x('gou').me, { x: 700, y: 550, inv: 9, stun: 0, pull: null, wind: null, eat: null, hp: 100 })); await sleep(120); }
  return X(c, () => { const g = window.__party.x('gou'), W = g.canvas.clientWidth, H = g.canvas.clientHeight, o = []; for (let x = -1200; x <= 1200; x += 40) for (let y = -1200; y <= 1200; y += 40) { const q = g.P(g.me.x + x, g.me.y + y, 0); if (q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H && q.z < 1) o.push(x + ',' + y); } const px = Math.max(Math.abs(g.P(720, 550, 0).x - g.P(680, 550, 0).x), Math.abs(g.P(700, 570, 0).x - g.P(700, 530, 0).x)) / 40; return { pts: o, d3: !!g.r3, px }; });
};
const same = (a, b) => { const B = new Set(b.pts), i = a.pts.filter(k => B.has(k)).length; return { ratio: a.pts.length / b.pts.length, over: i / (a.pts.length + b.pts.length - i) }; };
const dirs = async c => { // 键盘四个方向：人在画面上真的往那边走；拖瞄准线：线在画面上指着手指那边
  const at = await X(c, () => { const col = window.__party.x('gouCollide'); for (let y = 480; y < 900; y += 20) for (let x = 500; x <= 900; x += 20) { let ok = true; for (let i = -80; ok && i <= 80; i += 10) for (const [px, py] of [[x + i, y], [x, y + i]]) { const b = { x: px, y: py }; col(b); if (b.x !== px || b.y !== py) { ok = false; break; } } if (ok) return { x, y }; } return null; }); // 四面都没石头的地方
  const out = []; for (const [k, sx, sy] of [['d', 1, 0], ['s', 0, 1], ['a', -1, 0], ['w', 0, -1]]) {
    await X(c, at => Object.assign(window.__party.x('gou').me, { ...at, inv: 9, stun: 0, pull: null, wind: null, eat: null, hp: 100 }), at); await sleep(60); const a = await me(c); await c.page.keyboard.down(k); const b = await until(async () => { const v = await me(c); return Math.hypot(v.x - a.x, v.y - a.y) > 25 && v; }, 4000, 25) || await me(c); await c.page.keyboard.up(k); await sleep(60);
    const v = await X(c, ([a, b]) => { const g = window.__party.x('gou'), p = g.P(a.x, a.y, 0), q = g.P(b.x, b.y, 0); return { x: q.x - p.x, y: q.y - p.y }; }, [a, b]); out.push(v.x * sx + v.y * sy > 3 && Math.abs(v.x * sy + v.y * sx) < Math.abs(v.x * sx + v.y * sy) * 0.35); }
  await X(c, () => { const m = window.__party.x('gou').me; m.hcd = 0; m.stun = 0; }); const hb = await c.page.locator('#gouH').boundingBox(), cx = hb.x + hb.width / 2, cy = hb.y + hb.height / 2; await c.page.mouse.move(cx, cy); await c.page.mouse.down(); await c.page.mouse.move(cx - 60, cy, { steps: 4 }); await sleep(80);
  const aim = await X(c, () => { const g = window.__party.x('gou'); if (!g.aim) return null; const m = g.me, p = g.P(m.x, m.y, 0), q = g.P(m.x + Math.cos(g.aim.a) * 100, m.y + Math.sin(g.aim.a) * 100, 0); return q.x < p.x - 20 && Math.abs(q.y - p.y) < 12; }); await c.page.mouse.up(); await sleep(60); return { keys: out.every(Boolean), out, aim };
};
const calm = c => X(c, () => { const G = window.__party.x('GOU'); G.R_TIME = 900; G.IT_FIRST = G.EG_FIRST = 1e9; const g = window.__party.x('gou'); if (g) g.itT = g.egT = 1e9; }); // 测试中：一局不要时间到、不要自己长道具
const PART = process.argv[2] || '', on = p => !PART || PART.split(',').includes(p); // node test/t_hook.js duo | solo | team：三段互不相干，可以分开跑
(async () => {
  await boot({ lat: 40 }); let st;
  if (on('duo')) {
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }); await sleep(700);
  for (const c of [h, a]) await X(c, () => { window.__party.x('GOU').PICK_T = 90; }); // 测试电脑忙的时候按得慢，选英雄不要自己过
  await h.ev(() => window.__party.lobby.pickGame('hook')); await sleep(300); await h.ev(() => window.__party.lobby.opt('hook', 'map', 'plaza')); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(1200);
  st = await h.st(); const ih = await X(h, () => window.__party.me.id), ia = await X(a, () => window.__party.me.id);
  console.log('hero pick first', st.g.ph === 'pick', '| cards', await h.has('[data-gouhero="tie"]') && await a.has('[data-gouhero="yue"]'), '| no pad yet', !(await h.has('#gouJoy')), '| map chosen by host = plaza', st.g.map === 'plaza', '| map shown on pick screen', await a.has('.gou-map'));
  await sleep(600); await a.page.click('[data-gouhero="yue"]', { timeout: 25000 }); await a.page.click('#gouGo', { timeout: 25000 }); await sleep(400); await h.shot('hook_pick'); await h.page.click('[data-gouhero="tie"]', { timeout: 25000 }); await h.page.click('#gouGo', { timeout: 25000 }); await until(async () => (await h.st()).g.ph === 'play' && await h.has('#gouJoy') && await a.has('#gouJoy'), 8000, 60); await sleep(900);
  st = await h.st(); console.log('picked heroes → play', st.g.ph === 'play', '| heroes saved', st.g.hero[ih] === 'tie' && st.g.hero[ia] === 'yue');
  for (const c of [h, a]) await calm(c);
  console.log('fps host', await X(h, () => new Promise(r => { let n = 0; const t0 = performance.now(), f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else r(n); }; f(); })));
  console.log('3D on', await X(h, () => !!window.__party.x('gou').r3), await h.has('#gouCv canvas.gou3d'), await X(a, () => !!window.__party.x('gou').r3));
  console.log('started', st.phase === 'play' && st.game === 'hook', 'players', st.g.ids.length === 2, 'no bot', !st.g.ids.some(id => id.startsWith('bot')), 'round 1, no wins yet', st.g.round === 1 && Object.keys(st.g.wins || {}).length === 0, 'pad', await h.has('#gouJoy') && await h.has('#gouH') && await h.has('#gouP') && await h.has('#gouF'), '| cleanse key hidden until you hook ✨', await X(h, () => document.querySelector('#gouC').style.display === 'none'));
  await h.shot('hook_count');
  for (const c of [h, a]) await X(c, () => window.__party.x('gou3Off')()); // 测试机同时开很多页、又没有显卡，3D 只有十几帧：要量时间的部分用 2D 测，3D 截图在下面一个人玩 / 组队拍
  await until(() => X(h, () => window.__party.x('gouLive')()), 5000, 100); await until(() => X(a, () => window.__party.x('gouLive')()), 5000, 100);
  // 1) 走路：键盘 → 自己马上动；对方那边看到也跟上
  await place(h, 300, 200); await place(a, 1100, 900); await sleep(400);
  let m0 = await me(h); await h.page.keyboard.down('s'); await sleep(60); const m1 = await me(h); await sleep(540); await h.page.keyboard.up('s'); const m2 = await me(h); await sleep(400);
  const sv = await seen(a, ih);
  console.log('walk: moves at once (no wait for network)', m1.x > m0.x + 2, 'walked', Math.round(m2.x - m0.x), '| guest sees it', !!sv && Math.abs(sv.x - m2.x) < 25 && Math.abs(sv.y - m2.y) < 25, sv && Math.round(sv.x), Math.round(m2.x));
  // 摇杆（真的手指拖）
  const jb = await h.page.locator('#gouJoy').boundingBox(); const j0 = await me(h);
  await h.page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2); await h.page.mouse.down(); await h.page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2 + 45); await sleep(500); await h.shot('hook_joy'); await h.page.mouse.up(); await sleep(80);
  const j1 = await me(h); console.log('joystick drag down walks down the screen (map +x when portrait)', j1.x > j0.x + 60 && Math.abs(j1.y - j0.y) < 20, Math.round(j1.x - j0.x), 'joystick released', await X(h, () => window.__party.x('gou').joy === null));
  // 2) 👊 打中扣血（出手的人判定，被打的人自己扣）
  await place(h, 300, 200); await place(a, 360, 200); await sleep(600);
  await X(h, () => { window.__party.x('gou').hitQ = 1; }); await sleep(40); const hv = await seen(h, ia); await sleep(500); const ah = await me(a);
  const hp1 = await me(h), cdTxt = await X(h, () => document.querySelector('#gouP .cdn').textContent);
  console.log('punch: guest hp 100 → 90', ah.hp === 90, ah.hp, '| host sees hp drop at once', hv && hv.hp === 90, '| punch cooldown ~2.5s', hp1.pcd > 1.5, '| button shows seconds', /^[1-3]$/.test(cdTxt), cdTxt);
  await X(h, () => { window.__party.x('gou').hitQ = 1; }); await sleep(400); console.log('punch again during cooldown does nothing', (await me(a)).hp === 90);
  // 打中 → 对方手机扣血要多久（假服务器单程 40ms）
  const lags = []; for (let i = 0; i < 10 && lags.filter(v => v > 0 && v < 160).length < 4; i++) { await place(h, 300, 200); await place(a, 360, 200); await sleep(450);
    await X(a, () => { const g = window.__party.x('gou'), hp0 = g.me.hp; window.__lag = null; const f = () => { if (g.me.hp !== hp0) window.__lag = Date.now(); else requestAnimationFrame(f); }; f(); });
    const t0 = await X(h, () => { window.__party.x('gou').hitQ = 1; return Date.now(); }); await sleep(500); const t1 = await X(a, () => window.__lag); lags.push(t1 ? t1 - t0 : -1); await X(a, () => { window.__party.x('gou').me.hp = 90; }); }
  console.log('punch reaches the other phone (ms, server 40ms each way):', lags.join(','), '4 of at most 10 < 160', lags.filter(v => v > 0 && v < 160).length >= 4); // 电脑忙的时候个别几次会慢；真的变慢的话每一次都会慢
  await h.shot('hook_punch');
  // 3) ⚡ 闪现：按住 = 方向转圈（可以拖），放手闪；别人那边直接跳过去（不滑）
  await place(h, 300, 200); await sleep(300); const f0 = await me(h);
  await X(h, () => window.__party.x('gouAimStart')('test', null, 'f')); const fa = await me(h); await sleep(300); const fb = await me(h); await h.shot('hook_blink_aim');
  await X(h, () => { window.__party.x('gouAimDrag')(0); window.__party.x('gouFire')(); }); const f1 = await me(h); await sleep(300); const fs = await seen(a, ih);
  console.log('blink hold: aiming blink', fa.aimK === 'f', '| spins', fb.aim - fa.aim > 0.5, '| not blinked yet', Math.abs(fb.x - f0.x) < 1, '| release: jumped ~200', f1.x - f0.x > 180, Math.round(f1.x - f0.x), '| cooldown 10s', f1.fcd > 9, f1.fcd.toFixed(1), '| guest sees the jump', !!fs && Math.abs(fs.x - f1.x) < 20, fs && Math.round(fs.x));
  await X(h, () => { window.__party.x('gou').flashQ = 1; }); await sleep(60); const f2 = await me(h); console.log('blink again too soon does nothing', Math.abs(f2.x - f1.x) < 1);
  await place(h, 300, 400); await sleep(200); await h.page.keyboard.down('l'); await sleep(250); const fk = await me(h); await h.page.keyboard.up('l'); await sleep(80); const fk2 = await me(h);
  console.log('keyboard L: hold aims, release blinks', fk.aimK === 'f' && Math.abs(fk.x - 300) < 1, Math.hypot(fk2.x - 300, fk2.y - 400) > 150, Math.round(fk2.x), Math.round(fk2.y));
  // 4) 🪝 按住 → 方向自己转圈 → 拖方向 → 放手 → 前摇 0.22 秒才射出 → 勾中：拉过来 + 晕 + 扣血
  await place(h, 150, 550); await place(a, 470, 550); await sleep(700);
  const ok = await X(h, () => { const g = window.__party.x('gou'), r = window.__party.x('gouAimStart')('test'); g.me.ccd = 50; window.__a0 = g.aim && g.aim.a; return r; }); const k0 = await me(h); await until(() => X(h, () => window.__party.x('gou').me.ccd < 49.5), 8000, 30); const k1 = await me(h), sp = await X(h, () => { const g = window.__party.x('gou'), t = 50 - g.me.ccd, d = g.aim.a - window.__a0; g.me.ccd = 0; return { t, v: d / t }; }); // 转多快用游戏里的时间算：电脑忙也准
  console.log('hook hold: aiming', ok, k0.aim != null, '| spins by itself', sp.v > 3.8 && sp.v < 4.6, sp.v.toFixed(2), 'rad / game second', '| no hook flying yet', k1.hooks === 0);
  await h.shot('hook_aim');
  await X(h, () => window.__party.x('gouAimDrag')(0)); await sleep(60); const k2 = await me(h); console.log('drag sets direction', Math.abs(k2.aim) < 0.01);
  await X(h, id => { window.__st = 0; const t0 = Date.now(), t = setInterval(() => { const p = window.__party.x('gou').pos[id]; if (p && p.s === 1) window.__st = 1; if (window.__st || Date.now() - t0 > 15000) clearInterval(t); }, 8); }, ia); // 房主那边看到他晕：在页面里一直看，电脑卡也不会看漏
  const wd = await X(h, () => new Promise(r => { const g = window.__party.x('gou'), ok = window.__party.x('gouFire')(), t0 = performance.now(), n0 = g.hooks.length; const f = () => { if (g.hooks.length > n0) r({ ok, n0, ms: Math.round(performance.now() - t0) }); else if (performance.now() - t0 > 2000) r({ ok, n0, ms: -1 }); else requestAnimationFrame(f); }; f(); }));
  const k3 = await me(h);
  console.log('release: wind-up first (no hook at once)', wd.ok && wd.n0 === 0, '| then the hook flies', wd.ms >= 180, wd.ms, 'ms', '| aim cleared', k3.aim === null, 'cooldown', k3.hcd > 3);
  await sleep(60); await h.shot('hook_fly'); let a1 = await me(a); for (let i = 0; i < 20 && !(a1.pull || a1.stun > 0); i++) { await sleep(25); a1 = await me(a); } await sleep(450); const a2 = await me(a);
  console.log('hooked guest: being pulled / stunned', a1.pull || a1.stun > 0, '| pulled next to me', a2.x < 230 && Math.abs(a2.y - 550) < 30, Math.round(a2.x), '| stunned', a2.stun > 0.5, '| hook is the big damage: hp -35', a2.hp === 55, a2.hp);
  await a.shot('hook_stunned');
  const hs = await seen(h, ia); console.log('host sees guest pulled in', !!hs && hs.x < 240, hs && Math.round(hs.x), 'stun flag', await X(h, () => window.__st === 1));
  // 被晕的人不能动、不能出招（测试机慢：晕的时间拉长一点，才来得及测）
  await X(a, () => { window.__party.x('gou').me.stun = 2.5; });
  await a.page.keyboard.down('s'); await sleep(250); await a.page.keyboard.up('s'); const a3 = await me(a); await X(a, () => { window.__party.x('gou').hitQ = 1; }); await sleep(80); const a4 = await me(a);
  console.log('stunned cannot move or punch', a3.stun > 0 && a3.x <= a2.x + 1, a4.pcd === 0);
  await X(h, () => { const m = window.__party.x('gou').me; m.pcd = 0; window.__party.x('gou').hitQ = 1; }); await sleep(350); const a6 = await me(a);
  console.log('combo: punch a hooked (stunned) player = 24', a6.hp === 31, a6.hp);
  await X(a, () => { window.__party.x('gou').me.stun = 0.2; }); await sleep(400); await a.page.keyboard.down('s'); await sleep(200); await a.page.keyboard.up('s'); const a5 = await me(a); console.log('stun wears off, can walk again', a5.x > a3.x + 20);
  // 真按钮：按住 🪝 400ms 再放手 → 前摇后射出
  await place(h, 150, 550); await place(a, 1100, 900); await sleep(300);
  const hb = await h.page.locator('#gouH').boundingBox(); await h.page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await h.page.mouse.down(); await sleep(400); const b1 = await me(h); const onCls = await X(h, () => document.querySelector('#gouH').classList.contains('on')); await h.page.mouse.up();
  const b2 = await until(async () => { const v = await me(h); return v.hooks === 1 && v; }, 2000); const cdv = await X(h, () => +document.querySelector('#gouH').style.getPropertyValue('--cd'));
  console.log('button: hold spins', b1.aim != null && b1.hooks === 0, 'button lit', onCls, '| release fires (after wind-up)', !!b2 && b2.aim === null, '| cooldown shows on button', cdv > 0.6, cdv);
  await sleep(1200); console.log('hook comes back', (await me(h)).hooks === 0);
  // 5) 勾到人之后往后闪：被拉的人跟着你走，拉更远（连招）
  await place(h, 500, 200); await place(a, 850, 200); await X(a, () => { window.__party.x('gou').me.hp = 100; }); await sleep(600);
  const cb = await X(h, () => new Promise(r => { const g = window.__party.x('gou'); window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(0); window.__party.x('gouFire')(); const t0 = performance.now(); const f = () => { const k = g.hooks[0]; if (k && k.st === 'back' && k.tgt) { const x0 = g.me.x; window.__party.x('gouAimStart')('test', null, 'f'); window.__party.x('gouAimDrag')(Math.PI); window.__party.x('gouFire')(); r({ x0, x1: g.me.x, hookAlive: g.hooks.length }); } else if (performance.now() - t0 > 3000) r(null); else requestAnimationFrame(f); }; f(); }));
  await until(async () => { const q = await me(a); return q.x < 420 && !q.pull; }, 8000, 40); const cg = await me(a);
  console.log('combo hook → blink back: hooker can blink while pulling', !!cb && cb.x0 - cb.x1 > 180, cb && Math.round(cb.x1), '| guest dragged to my new spot (much further)', cg.x < 420, Math.round(cg.x), '(no blink would stop near 558)');
  await a.shot('hook_combo_blink');
  // 6) 道具：房主放在地上 → 走过去捡 → 自己马上有效果；房主把它从地上拿掉
  const drop = (ty, x, y) => X(h, ([ty, x, y]) => window.__party.x('save')(st => { st.g.items = st.g.items || []; st.g.itN = (st.g.itN || 0) + 1; st.g.items.push({ i: st.g.itN, ty, x, y }); }), [ty, x, y]);
  await sleep(1500); await place(h, 150, 200); await place(a, 600, 900); await X(a, () => { window.__party.x('gou').me.hp = 50; }); await sleep(300);
  await drop('heal', 612, 900); await sleep(900); const i1 = await me(a); st = await h.st();
  console.log('item ❤️: guest picks it up hp 50 → 85', i1.hp === 85, i1.hp, '| gone from the ground', (st.g.items || []).length === 0, '| host saw the pickup', await X(h, () => Object.keys(window.__party.x('gou').taken).length === 1));
  const walk5 = async () => { const v0 = await me(h); await h.page.keyboard.down('s'); const w0 = await X(h, () => window.__party.x('gou').me.walk); await until(async () => (await X(h, () => window.__party.x('gou').me.walk)) - w0 > 0.35, 6000, 20); await h.page.keyboard.up('s'); await sleep(80); const v = await X(h, () => { const m = window.__party.x('gou').me; return { x: m.x, w: m.walk }; }); return (v.x - v0.x) / (v.w - w0) / 2; }; // 游戏自己的时间，电脑卡也准
  await place(h, 300, 200); await sleep(150); const wn = await walk5();
  await drop('speed', 300, 200); await sleep(900); await h.shot('hook_items'); await place(h, 300, 200); await sleep(200); const wf = await walk5();
  console.log('item 👟: faster walking', wf > wn * 1.25, Math.round(wf), 'vs', Math.round(wn), 'in 0.5s', '| buff', await X(h, () => window.__party.x('gou').me.spd > 2));
  await place(h, 150, 550); await place(a, 470, 550); await X(a, () => { window.__party.x('gou').me.hp = 100; }); await sleep(300); await drop('shield', 470, 550); await sleep(900);
  const sa1 = await X(a, () => window.__party.x('gou').me.sh); const shSeen = await X(h, id => window.__party.x('gou').pos[id].sh > 0, ia);
  await X(a, () => { let last = 0; window.__shd = 0; const t = setInterval(() => { const m = window.__party.x('gou').me; if (!m.sh && last) { window.__shd = last > 0.15 ? 'hook' : 'time'; clearInterval(t); } last = m.shT || 0; }, 8); });
  await X(h, () => { window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(0); window.__party.x('gouFire')(); }); await until(() => X(a, () => window.__shd), 9000, 30); await sleep(400); const sa2 = await me(a), sa3 = await X(a, () => window.__shd === 'hook' ? window.__party.x('gou').me.sh : -1); // 是被钩子用掉的，不是时间到
  console.log('item 🛡️: guest has shield', sa1 === 40, '| host sees it', shSeen, '| hook blocked: not pulled, no damage', Math.abs(sa2.x - 470) < 5 && sa2.hp === 100 && sa2.stun === 0, Math.round(sa2.x), sa2.hp, '| shield used up', sa3 === 0);
  await X(h, () => { const m = window.__party.x('gou').me; m.hcd = 3; m.pcd = 2; m.fcd = 5; }); await drop('reset', 152, 550); await sleep(900); const r1 = await me(h);
  console.log('item 🔄: cooldowns reset', r1.hcd === 0 && r1.pcd === 0 && r1.fcd === 0);
  // 7) 边缘道具：走过去不算，要勾到才拿。😋 吞噬：下一勾把人吞掉 2.4 秒、一直扣血
  await place(h, 150, 550); await place(a, 1100, 950); await sleep(300); await drop('ult', 330, 550); await sleep(500);
  await place(h, 330, 550); await sleep(600); const u0 = await me(h); st = await h.st();
  console.log('edge 😋: walking over does nothing', !u0.ult && (st.g.items || []).length === 1);
  await place(h, 150, 550); await sleep(100); await X(h, () => { window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(0); window.__party.x('gouFire')(); });
  const ut = await until(async () => { const v = await me(h); return v.ult && v; }, 3000); await sleep(400); st = await h.st();
  console.log('edge 😋: hooking it takes it', !!ut, '| gone from the ground', (st.g.items || []).length === 0, '| hook button glows', await X(h, () => document.querySelector('#gouH').classList.contains('ult')));
  await h.shot('hook_ult_ready'); await sleep(800);
  await place(h, 150, 550); await place(a, 470, 550); await X(a, () => { window.__party.x('gou').me.hp = 100; }); await sleep(500);
  await X(h, () => { window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(0); window.__party.x('gouFire')(); });
  const e1 = await until(async () => { const v = await me(a); return v.eat && v; }, 3000); await until(() => X(h, id => { const G = window.__party.x('gouG')(); return !window.__party.x('gouVis')(G, id, window.__party.x('gou').pos[id]); }, ia), 1500, 30);
  const eH = await X(h, id => { const G = window.__party.x('gouG')(); return { vis: window.__party.x('gouVis')(G, id, window.__party.x('gou').pos[id]), ult: window.__party.x('gou').me.ult }; }, ia);
  await a.shot('hook_eaten'); await h.shot('hook_eater');
  console.log('devour: guest swallowed', !!e1, '| hidden on host screen', eH.vis === false, '| ult used up', !eH.ult);
  const e2 = await until(async () => { const v = await me(a); return !v.eat && v; }, 6000, 100); await sleep(300); const eS = await seen(h, ia), eA = await me(a);
  console.log('devour: spat out after ~2.4s', !!e2, '| hp 100 → 52 (6 bites of 8)', eA.hp === 52, eA.hp, '| host sees hp', eS && eS.hp === 52, '| near the eater', Math.hypot(eA.x - 150, eA.y - 550) < 120, Math.round(eA.x));
  // ✨ 净化：勾到才有净化键；按了解晕、3 秒内挡一个钩子、冷却 20 秒
  await sleep(600); await place(h, 150, 550); await place(a, 1100, 950); await sleep(200); await drop('cleanse', 330, 550); await sleep(500);
  await X(h, () => { window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(0); window.__party.x('gouFire')(); });
  const c1 = await until(async () => { const v = await me(h); return v.clk && v; }, 3000); await sleep(200);
  console.log('edge ✨: hooking it gives the cleanse key', !!c1, '| button shows', await X(h, () => document.querySelector('#gouC').style.display !== 'none'));
  await h.shot('hook_cleanse_key');
  await place(h, 150, 550); await place(a, 470, 550); await sleep(500); await X(h, () => { window.__party.x('gou').me.stun = 3; });
  await X(h, () => { let last = 0; window.__blk = 0; const t = setInterval(() => { const c = window.__party.x('gou').me.cl || 0; if (!c && last) { window.__blk = last > 0.15 ? 'hook' : 'time'; clearInterval(t); } last = c; }, 8); }); // 净化是被钩子用掉的，还是时间到
  const cbx = await h.page.locator('#gouC').boundingBox(); await h.page.mouse.click(cbx.x + cbx.width / 2, cbx.y + cbx.height / 2);
  await X(a, () => { window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(Math.PI); window.__party.x('gouFire')(); }); const c2 = await me(h);
  console.log('cleanse: stun gone', c2.stun === 0, '| immune', c2.cl > 0, '| cooldown 20s', c2.ccd > 18, c2.ccd && c2.ccd.toFixed(1));
  await until(() => X(h, () => window.__blk || null), 6000, 40); await sleep(250); const c3 = await me(h), blk = await X(h, () => window.__blk);
  console.log('cleanse: guest hook blocked (no damage, not pulled)', c3.hp === 100 && Math.abs(c3.x - 150) < 5 && !c3.pull, c3.hp, Math.round(c3.x), '| immunity used up', c3.cl === 0 && blk === 'hook');
  await X(h, () => window.__party.x('gouCleanse')()); const c4 = await me(h); console.log('cleanse again during cooldown does nothing', c4.cl === 0);
  // 8) 草丛：躲进去，远一点的敌人看不到；走近（110 以内）就看到；出手会现身
  await sleep(1500); await place(a, 250, 550); await place(h, 900, 200); await sleep(700);
  const bz1 = await sees(h, ia); await place(h, 330, 560); await sleep(600); const bz2 = await sees(h, ia);
  await place(h, 900, 200); await sleep(600); const bz3 = await sees(h, ia); await X(a, () => { window.__party.x('gou').hitQ = 1; }); const bz4 = await until(() => sees(h, ia), 1500, 20); const bz5 = !(await until(async () => !(await sees(h, ia)), 5000, 60));
  console.log('bush: enemy in bush hidden from far', bz1 === false, '| seen when close', bz2 === true, '| hidden again', bz3 === false, '| attacking reveals', bz4 === true, '| hides again after', bz5 === false, '| I can always see myself', await sees(a, ia));
  await a.shot('hook_bush_me'); await h.shot('hook_bush_enemy');
  // 9) 五局三胜：有人倒下 → 剩一个人就赢这局 → 比分 + 3-2-1 → 下一局大家满血；先到 3 局赢整场
  for (let k = 1; k <= 3; k++) {
    await until(() => X(h, () => window.__party.x('gouLive')()), 8000, 100); await until(() => X(a, () => window.__party.x('gouLive')()), 8000, 100);
    await place(h, 300, 200); await place(a, 360, 200); await X(a, () => { window.__party.x('gou').me.hp = 10; }); await sleep(600);
    const PRE = await X(h, () => { const x = window.__party.x, G = x('gouG')(), o = x('gouOf')(G.ids.find(i => i !== x('me').id)), m = x('gou').me; return [Math.round(m.x), Math.round(m.y), Math.round(o.x), Math.round(o.y), o.hp, +(o.inv || 0).toFixed(2), o.out || 0]; });
    await X(h, () => { window.__party.x('gou').me.pcd = 0; window.__party.x('gou').hitQ = 1; });
    st = await until(async () => { const v = await h.st(); return (v.g.round > k || v.g.ph === 'over') && v; }, 4000, 100);
    { const D = c => X(c, () => { const x = window.__party.x, g = x('gou'), S = x('S'), G = x('gouG')(); return { rd: S.g.round, ph: S.g.ph, dead: S.g.dead, wins: S.g.wins, ver: x('ver'), busy: x('busy'), nf: x('netFail'), role: x('role'), live: x('gouLive')(), me: [Math.round(g.me.x), Math.round(g.me.y), g.me.hp, g.me.out || 0, +(g.me.inv || 0).toFixed(2), +(g.me.pcd || 0).toFixed(2), g.hitQ, +(g.me.stun||0).toFixed(2)], pos: G.ids.filter(i => i !== x('me').id).map(i => { const p = x('gouOf')(i); return p && [Math.round(p.x), Math.round(p.y), p.hp, p.out || 0, +(p.inv || 0).toFixed(2), p.stun || 0]; }) }; });
      const fps = c => X(c, () => new Promise(r => { let n = 0; const t0 = performance.now(), f = () => { n++; performance.now() - t0 < 1000 ? requestAnimationFrame(f) : r(n); }; requestAnimationFrame(f); }));
      const F = [await fps(h), await fps(a)]; if (!st) { const d0 = [await D(h), await D(a)]; await sleep(5000); console.log('DIAG k' + k + ' fps ' + F + ' pre ' + JSON.stringify(PRE) + ' host ' + JSON.stringify(d0[0]) + ' guest ' + JSON.stringify(d0[1]) + ' LATER ' + JSON.stringify((await h.st()).g.round) + ' HITS ' + JSON.stringify(await X(a, () => window.__gx || 0))); process.exit(3); } console.log('FPS k' + k + ' ' + F); }
    if (k < 3) {
      await sleep(700); const ag = await me(a), sa = await a.st();
      console.log(`round ${k} → won by host: wins`, st.g.wins[ih] === k, '| next round', st.g.round === k + 1, '| nobody dead', Object.keys(st.g.dead || {}).length === 0, `| guest back at full hp at a spawn ${ag.hp === 100 && Math.hypot(ag.x - 360, ag.y - 200) > 150}`, '| guest sees the score', sa.g.round === k + 1, '| countdown, cannot act yet', !(await X(a, () => window.__party.x('gouLive')())));
      if (k === 1) { await a.shot('hook_round_score'); await sleep(1500); await a.shot('hook_round_count'); }
    }
  }
  await sleep(800); st = await h.st(); const sa = await a.st();
  console.log('best of 5: first to 3 wins', st.g.ph === 'over', 'winner host', st.g.win === ih, 'rank', JSON.stringify(st.g.rank) === JSON.stringify([ih, ia]), '| guest sees end card', sa.g.ph === 'over' && await a.has('.endcard'), '| shows wins', /赢 3 局/.test(await X(a, () => document.querySelector('.endcard').textContent)), '| pad gone', !(await a.has('#gouJoy')));
  await a.shot('hook_end'); await h.shot('hook_end_host');
  }
  if (on('solo')) {
  // 10) 一个人玩（石头峡谷）：有电脑；电脑会走、会打；勾电脑也会拉过来晕（房主那边直接算）；电脑看不到草丛里的人
  const s = await client('一个人');
  await s.ev(() => window.__party.lobby.pickGame('hook')); await sleep(300); await s.ev(() => window.__party.lobby.opt('hook', 'map', 'canyon')); await sleep(300); await s.ev(() => window.__party.lobby.start()); await sleep(800);
  await s.page.click('[data-gouhero="teng"]'); await s.page.click('#gouGo', { timeout: 25000 }); await sleep(1600); await calm(s);
  st = await s.st(); const bot = st.g.ids.find(id => id.startsWith('bot'));
  console.log('solo: has a bot', st.g.ids.length === 2 && !!bot, '| canyon map', st.g.map === 'canyon' && await X(s, () => window.__party.x('GM').rocks.length === 13));
  await until(() => X(s, () => window.__party.x('gouLive')()), 12000, 100); const bp0 = await X(s, b => { const p = window.__party.x('gou').bots[b]; return [p.x, p.y]; }, bot); const bmv = await until(() => X(s, ([b, x, y]) => { const p = window.__party.x('gou').bots[b]; return Math.hypot(p.x - x, p.y - y) > 30; }, [bot, ...bp0]), 5000, 60);
  console.log('bot moves', bmv, '| 3D on', await X(s, () => !!window.__party.x('gou').r3));
  const botSees = () => X(s, b => { const G = window.__party.x('gouG')(); return window.__party.x('gouSeen')(G, b, window.__party.me.id); }, bot);
  await X(s, b => { const g = window.__party.x('gou'); Object.assign(g.bots[b], { x: 1100, y: 250, stun: 9, think: 9 }); Object.assign(g.me, { x: 250, y: 550, rev: 0 }); }, bot); await sleep(300); const bs1 = await botSees();
  await X(s, b => Object.assign(window.__party.x('gou').bots[b], { x: 330, y: 560 }), bot); await sleep(100); const bs2 = await botSees();
  console.log('bot cannot see me in the bush from far', bs1 === false, '| sees me up close', bs2 === true);
  await X(s, b => { const g = window.__party.x('gou'); Object.assign(g.bots[b], { x: 1100, y: 250, stun: 9, think: 9, pull: null }); Object.assign(g.me, { x: 330, y: 960, inv: 0 }); window.__party.x('save')(st => { st.g.items = [['heal', 430, 960], ['shield', 330, 870], ['speed', 440, 880], ['cleanse', 60, 870]].map(([ty, x, y], i) => ({ i: 90 + i, ty, x, y })); }); }, bot);
  await sleep(700); await s.shot('hook_items3d'); await X(s, () => window.__party.x('save')(st => { st.g.items = []; }));
  await X(s, b => { const g = window.__party.x('gou'), p = g.bots[b]; Object.assign(p, { x: 470, y: 550, inv: 0, stun: 0, pull: null, think: 9, tgt: null }); Object.assign(g.me, { x: 150, y: 550, inv: 0, hcd: 0 }); }, bot);
  await X(s, b => { window.__bh = new Promise(ok => { const t0 = Date.now(), t = setInterval(() => { const p = window.__party.x('gou').bots[b]; if ((p.hp < 100 && !p.pull) || Date.now() - t0 > 9000) { clearInterval(t); ok({ x: p.x, stun: p.stun, hp: p.hp }); } }, 8); }); }, bot); // 出手前就开始看：拉到的那一刻记下来，电脑卡也不会看漏
  await X(s, () => { window.__party.x('gouAimStart')('test'); window.__party.x('gouAimDrag')(0); window.__party.x('gouFire')(); }); await sleep(340); await s.shot('hook_fly3d');
  const bh = await X(s, () => window.__bh);
  console.log('hook the bot: pulled + stunned + hp 65', bh.x < 240 && bh.stun > 0.3 && bh.hp === 65, Math.round(bh.x), bh.hp);
  await s.shot('hook_solo');
  await X(s, b => { const g = window.__party.x('gou'), p = g.bots[b]; Object.assign(p, { x: g.me.x + 50, y: g.me.y, stun: 0, pull: null, think: 0 }); Object.assign(g.me, { inv: 0, hp: 100 }); }, bot);
  let hit = false; for (let i = 0; i < 30 && !hit; i++) { await sleep(150); hit = (await me(s)).hp < 100; await X(s, () => { const m = window.__party.x('gou').me; m.inv = 0; }); }
  console.log('bot fights back', hit, (await me(s)).hp);
  const hp0 = await hudHit(s); console.log('portrait: buttons do not cover the HUD', hp0.bad.length === 0, JSON.stringify(hp0.bad), hp0.boxes);
  // 横屏（手机打横 740×360）：按钮缩小，不盖住血条 / 时间 / 比分 / 倒数 / 局间比分；刘海用 safe-area 让开（浏览器测不到刘海，只测排版）
  await s.page.setViewportSize({ width: 740, height: 360 }); await sleep(700);
  const hl1 = await hudHit(s), hsz = await X(s, () => document.querySelector('#gouH').getBoundingClientRect().width); await s.shot('hook_land_play');
  console.log('landscape play: detected', hl1.land, '| smaller buttons', hsz < 95, Math.round(hsz), '| nothing covered', hl1.bad.length === 0, JSON.stringify(hl1.bad), hl1.boxes);
  await X(s, () => window.__party.x('save')(st => { const b = st.g.ids.find(i => i.startsWith('bot')); st.g.dead[b] = 1; window.__party.x('gouRoundEnd')(st); })); await sleep(500);
  const hl2 = await hudHit(s); await s.shot('hook_land_round'); await sleep(1700); const hl3 = await hudHit(s); await s.shot('hook_land_count');
  console.log('landscape between rounds: score panel not covered', /roundScore/.test(hl2.boxes) && hl2.bad.length === 0, JSON.stringify(hl2.bad), '| 3-2-1 not covered', /count/.test(hl3.boxes) && hl3.bad.length === 0, JSON.stringify(hl3.bad));
  await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(700); const hpb = await hudHit(s), hsz2 = await X(s, () => document.querySelector('#gouH').getBoundingClientRect().width);
  console.log('back to portrait: big buttons again', Math.round(hsz2) === 108, '| nothing covered', hpb.bad.length === 0, JSON.stringify(hpb.bad));
  // 横屏竖屏看到一样大、同一块（公平）；方向键 / 瞄准跟着画面走；3D 和 2D 都查
  for (const m3 of ['3D', '2D']) {
    if (m3 === '2D') { await X(s, () => { const g = window.__party.x('gou'); if (g.r3) window.__party.x('gou3Off')(); }); await sleep(200); }
    else { await X(s, () => { const g = window.__party.x('gou'); window.__party.x('GOU').SLOW = 1e9; g.no3d = 0; if (!g.r3) window.__party.x('gou3Init')(); }); await sleep(900); } // 测试机没显卡会自己换 2D：这一段不准换，要真的量 3D
    const vp = await view(s), dp = await dirs(s); await s.shot('hook_view_port_' + m3);
    await s.page.setViewportSize({ width: 740, height: 360 }); await sleep(500); const vl = await view(s), dl = await dirs(s); await s.shot('hook_view_land_' + m3); await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(500);
    const q = same(vp, vl); console.log(`same view ${m3}: drawn in ${m3}`, vp.d3 === (m3 === '3D') && vl.d3 === (m3 === '3D'), `| size portrait / landscape`, q.ratio > 0.85 && q.ratio < 1.18, q.ratio.toFixed(2), '| same part of the map', q.over > 0.65, q.over.toFixed(2), '| people same size', Math.abs(vp.px / vl.px - 1) < 0.2, (vp.px / vl.px).toFixed(2), '| keys follow the screen', dp.keys && dl.keys, JSON.stringify([dp.out, dl.out]), '| aim follows the finger', dp.aim === true && dl.aim === true);
  }
  }
  if (on('team')) {
  // 11) ⚔️ 纯对决 + 红蓝组队（第二台手机打横 844×390）：平地、没障碍、没草丛、不长道具；2 个人 → 电脑补到 2 打 2；同队打不到、勾不到；剩一队就赢这局，先到 3 局的队赢
  const t1 = await client('队长'); const tcode = (await t1.st()).code; const t2 = await client('队友', { room: tcode }); await t2.page.setViewportSize({ width: 844, height: 390 }); await sleep(700);
  await t1.ev(() => window.__party.lobby.pickGame('hook')); await sleep(200); await t1.ev(() => window.__party.lobby.opt('hook', 'mode', 'team')); await sleep(200); await t1.ev(() => window.__party.lobby.opt('hook', 'pure', true)); await until(() => t1.has('[data-opt="hook:pure:true"].on'), 8000, 60);
  console.log('pure duel setting: picked', await t1.has('[data-opt="hook:pure:true"].on'), '| map choice hidden', !(await t1.has('[data-opt="hook:map:plaza"]')));
  for (const c of [t1, t2]) await X(c, () => { const G = window.__party.x('GOU'); G.PICK_T = 90; G.CD1 = 9; }); // 电脑忙的时候截图慢，选英雄不要自己过
  await t1.ev(() => window.__party.lobby.start()); await until(() => t2.has('.gou-pick .gou-cards'), 10000, 60); await sleep(600);
  st = await t1.st(); const u1 = await X(t1, () => window.__party.me.id), u2 = await X(t2, () => window.__party.me.id), TM = st.g.team || {}, side = n => st.g.ids.filter(id => TM[id] === n);
  const pk = await X(t2, () => { const p = document.querySelector('.gou-pick').getBoundingClientRect(); return { left: p.left / innerWidth, h: document.querySelector('.gou-cards').getBoundingClientRect().height }; }); await t2.shot('hook_land_pick');
  console.log('landscape pick: cards on the right, hero visible on the left', pk.left > 0.4, pk.left.toFixed(2), '| cards fit', pk.h < 200, Math.round(pk.h));
  console.log('pure duel: flat map, no rocks / bushes', st.g.pure === 1 && st.g.map === 'flat' && await X(t2, () => window.__party.x('GM').rocks.length === 0 && window.__party.x('GM').bush.length === 0), '| pick screen says so', /纯对决/.test(await X(t2, () => document.querySelector('.gou-map').textContent)));
  console.log('team: bots fill to 4', st.g.ids.length === 4, '| 2 vs 2', side(0).length === 2 && side(1).length === 2, '| team badge on pick screen', await t1.has('.gou-team') && await t2.has('.gou-team'));
  await X(t1, () => window.__party.x('gouPickHero')('yan')); await X(t2, () => window.__party.x('gouPickHero')('yue'));
  await until(async () => (await t2.st()).g.ph === 'play', 12000, 40); await X(t2, () => window.__party.x('gou3Off')()); await calm(t1); await calm(t2);
  await until(() => X(t2, () => (window.__party.x('gou').boxes || []).some(b => b.n === 'tips')), 4000, 20); const ht = await hudHit(t2); await t2.shot('hook_land_team_count'); console.log('landscape countdown (pure duel tips): nothing covered', /tips/.test(ht.boxes) && ht.bad.length === 0, JSON.stringify(ht.bad));
  await until(() => X(t1, () => window.__party.x('gouLive')()), 6000, 100);
  await X(t1, () => { const g = window.__party.x('gou'); g.itT = g.egT = 0; }); await sleep(1200); console.log('pure duel: no items ever spawn', ((await t1.st()).g.items || []).length === 0);
  const freeze = () => X(t1, () => { const g = window.__party.x('gou'); for (const b of Object.values(g.bots)) Object.assign(b, { stun: 99, think: 99, pull: null, inv: 0, wind: null }); });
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
  console.log('team: hook fired', tf, '| hook goes through teammate', await hpId(mate) === 100 && Math.abs(await xId(mate) - 470) < 5, JSON.stringify([await hpId(mate), Math.round(await xId(mate))]), '| and hits the enemy behind', fh === 65, fh);
  await t1.shot('hook_team');
  await X(t1, ([ids, my]) => { const sv = window.__party.x('save'), re = window.__party.x('gouRoundEnd'); sv(st => { st.g.wins = { [String(my)]: 2 }; ids.forEach(id => (st.g.dead[id] = 1)); re(st); }); }, [foes, TM[u1]]); await sleep(900);
  st = await t1.st(); const win = side(TM[u1]);
  console.log('team: last team standing wins the round → 3 wins = team wins', st.g.ph === 'over' && st.g.winT === TM[u1], '| winners ranked first', win.every(id => st.g.rank.indexOf(id) < 2), '| end card says team won', await until(() => t2.has('.endcard'), 6000, 100) && /队 赢了/.test(await X(t2, () => document.querySelector('.endcard h3').textContent)));
  await t2.shot('hook_team_end');
  }
  console.log('ERRORS', await done([]));
})();
