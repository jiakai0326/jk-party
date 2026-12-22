// 🧟 尸潮守夜（2026-12-22 加）：一个人 + 电脑队友（不用网络）、3D、走路 / 摇杆、自动瞄准自动开枪、手雷、翻滚、救人、修门、被抓 + 挣脱、补给箱、
// 每波中间选升级（没选自动选）、夜王（砸地）、赢 → 全队积分、全倒 → 输；3 个真人同步（怪、血、打中、救人、升级、手雷、结束画面）；
// 按钮不挡 HUD（直 390×760、横 740×360 / 844×390）；3D 太卡 → 自动换 2D；3D 载不到 → 2D；✈️ 离线模式整局。
const { boot, client, sleep, done } = require('./lib');
const X = (c, f, a) => c.ev(f, a);
let fails = 0; const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x === '' ? '' : x); };
const until = async (f, ms = 3000, step = 50) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const meId = c => X(c, () => window.__party.me.id);
// 测试中：3D 不要因为测试机慢自己换 2D；电脑队友先不动
const calm = (c, bots = 1) => X(c, bots => { const P = window.__party, h = P.x('hrd'); P.x('HRD').SLOW = 9; if (h) h.botsOff = bots; }, bots);
const phase = c => X(c, () => { const h = window.__party.x('hrd'); return h && h.ph; });
const fight = c => until(async () => (await phase(c)) === 'fight', 15000, 100);
// 房主：这一波先不出怪也不结束（队列里留一只、出怪的钟调到很久以后）、补给箱先不掉
const freeze = c => X(c, () => { const h = window.__party.x('hrd'); h.frozen = 1; h.en.clear(); h.grab = {}; h.slam = null; h.crT = 1e9; h.crates = []; });
const clearWave = c => X(c, () => { const h = window.__party.x('hrd'); h.frozen = 0; h.queue = []; h.en.clear(); h.grab = {}; h.slam = null; });
const info = c => X(c, () => { const P = window.__party, h = P.x('hrd'), id = P.me.id, m = h.me; return { x: m.x, z: m.z, a: m.a, hp: h.hp[id], mx: h.mx[id], down: !!h.down[id], grab: h.grab[id] || 0, ammo: h.ammo, nade: h.nade, ph: h.ph, wave: h.wave, en: h.en.size, left: h.left, r3: !!h.r3, dcd: m.dcd, k: (h.stat[id] || {}).k || 0, gates: h.gates.map(v => Math.round(v)), tur: h.tur.length, up: h.up }; });
const put = (c, x, z) => X(c, ([x, z]) => { const m = window.__party.x('hrd').me; m.x = x; m.z = z; }, [x, z]);
const spawn = (c, k, dx, dz, o = {}) => X(c, ([k, dx, dz, o]) => { const P = window.__party, h = P.x('hrd'), m = o.at ? { x: 0, z: 0 } : h.me, e = P.x('hrdSpawn')(P.x('hrdG')(), k, { gate: 0, x: m.x + dx, z: m.z + dz, st: 2 }); Object.assign(e, o.set || {}); return e.id; }, [k, dx, dz, o]);
// 按钮有没有盖住 HUD（血 / 子弹、第几波、小地图、消息、中间的字），按钮之间有没有叠、有没有跑出画面
const hudHit = c => X(c, () => {
  const bad = [], hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, vis = e => e && e.offsetParent && getComputedStyle(e).display !== 'none';
  const rect = (q, e) => { const r = e.getBoundingClientRect(); return { n: q, x: r.left, y: r.top, w: r.width, h: r.height }; };
  const btn = ['#hrdJoy', '#hrdAim', '#hrdAct', '#hrdNadeB', '#hrdDash'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e)).map(([q, e]) => rect(q, e));
  const box = ['#hrdHp', '#hrdMid', '#hrdMap', '#hrdSay', '#hrdMsg'].map(q => [q, document.querySelector(q)]).filter(([, e]) => vis(e) && e.getBoundingClientRect().height > 2).map(([q, e]) => rect(q, e));
  for (const b of btn) { if (b.x < 0 || b.y < 0 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) bad.push(b.n + ' off screen'); for (const o of box) if (hit(b, o)) bad.push(b.n + ' covers ' + o.n); for (const o of btn) if (o !== b && o.n > b.n && hit(b, o)) bad.push(b.n + ' on ' + o.n); }
  for (const o of box) { if (o.x < -1 || o.x + o.w > innerWidth + 1 || o.y < 0 || o.y + o.h > innerHeight + 1) bad.push(o.n + ' off screen'); for (const q of box) if (q.n > o.n && hit(o, q)) bad.push(o.n + ' on ' + q.n); }
  return { bad, btn: btn.length, boxes: box.map(b => b.n).join(',') };
});
// 消息摆满 3 条（最长的那种）+ 中间的字（被抓住）一起量
const fillSay = c => X(c, () => { const P = window.__party, h = P.x('hrd'); h.says = []; P.x('hrdSay')('📦 🔫 弹药箱掉下来了，快去捡'); P.x('hrdSay')('🆘 一个名字很长的人 被抓住了！打那只粉红的', 'bad'); P.x('hrdSay')('👹 第 5 波：夜王来了！', 'big'); h.hud = 0; });

(async () => {
  await boot({ lat: 30 });
  // ═══ 1) 一个人：电脑队友补到 3 个、不用网络、3D、倒数 ═══
  const s = await client('一个人'); const sid = await meId(s);
  const net = []; s.page.on('request', q => { const d = q.postData() || ''; if (/"t":"hr[a-z]"|"game":"horde"/.test(d)) net.push(q.url().replace(/^https?:\/\/[^/]+/, '') + ' ' + d.slice(0, 60)); });
  say('game is registered and can be played alone', await X(s, () => { const g = window.__party.GAMES.horde; return !!g && g.min === 1 && g.max === 6; }));
  await X(s, () => window.__party.lobby.pickGame('horde')); await sleep(300);
  say('settings: waves / computer teammates / difficulty', await X(s, () => ['horde:n:5', 'horde:n:8', 'horde:fill:1', 'horde:fill:4', 'horde:diff:0', 'horde:diff:2'].every(k => document.querySelector(`[data-opt="${k}"]`))));
  await X(s, () => window.__party.lobby.start()); await sleep(900);
  let st = await s.st(); const bots = st.g.ids.filter(id => id !== sid);
  say('solo start: phase play, game horde', st.phase === 'play' && st.game === 'horde');
  say('solo: computer teammates fill to 3', st.g.ids.length === 3 && bots.every(id => id.startsWith('bot')), st.g.ids.length);
  say('solo: 5 waves, normal difficulty by default', st.g.n === 5 && st.g.diff === 1 && st.g.wave === 1 && st.g.ph === 'play');
  say('solo: plays without network (local mode)', await X(s, () => window.__party.x('hrdLocal')()));
  await calm(s); net.length = 0;
  say('pad + HUD there', (await s.has('#hrdJoy')) && (await s.has('#hrdAim')) && (await s.has('#hrdAct')) && (await s.has('#hrdNadeB')) && (await s.has('#hrdDash')) && (await s.has('#hrdHp')) && (await s.has('#hrdMid')) && (await s.has('#hrdMap')));
  await until(() => X(s, () => !!window.__party.x('hrd').r3), 6000, 100);
  say('3D on', (await info(s)).r3 && (await s.has('#hrdCv canvas.hrd3d')));
  say('countdown text shown', /守住营地/.test(await X(s, () => document.querySelector('#hrdMsg').textContent)));
  await s.shot('horde_count');
  let L = await hudHit(s); say('portrait countdown: buttons clear of HUD', L.btn === 5 && L.bad.length === 0 && /Msg/.test(L.boxes), JSON.stringify(L));
  await fight(s); say('wave 1 starts after the countdown', (await phase(s)) === 'fight' && (await info(s)).wave === 1);
  await sleep(250); say('wave banner shown', /第 1 波/.test(await X(s, () => document.querySelector('#hrdSay').textContent)));
  await sleep(2500); let i0 = await info(s);
  say('creatures arrive (first ones within seconds)', i0.en >= 2 && i0.left >= i0.en, JSON.stringify({ en: i0.en, left: i0.left }));
  say('HUD: wave + how many left', /第 1 \/ 5 波/.test(await X(s, () => document.querySelector('#hrdWave').textContent)) && /还剩 \d+ 只/.test(await X(s, () => document.querySelector('#hrdLeft').textContent)));
  await freeze(s);
  // 走路（键盘）+ 摇杆（真的拖）
  await put(s, 3, 3); let w0 = await info(s); await s.page.keyboard.down('d'); await sleep(500); await s.page.keyboard.up('d'); let w1 = await info(s);
  say('walk with keyboard moves me', w1.x - w0.x > 1, (w1.x - w0.x).toFixed(1));
  const jb = await s.page.locator('#hrdJoy').boundingBox(); w0 = await info(s);
  await s.page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2); await s.page.mouse.down(); await s.page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2 + 40); await sleep(500); await s.page.mouse.up(); await sleep(80);
  w1 = await info(s); say('joystick drag walks (down = toward the bottom gate)', w1.z - w0.z > 1, (w1.z - w0.z).toFixed(1)); say('joystick released', await X(s, () => window.__party.x('hrd').joy === null));
  await put(s, 30, 30); await sleep(120); w1 = await info(s); say('cannot leave the camp', w1.x < 12 && w1.z < 12, `${w1.x.toFixed(1)},${w1.z.toFixed(1)}`);
  await put(s, 0, 0); await sleep(120); w1 = await info(s); say('cannot stand in the campfire', Math.hypot(w1.x, w1.z) > 1.2, Math.hypot(w1.x, w1.z).toFixed(2));
  // 自动瞄准 + 自动开枪：不用按，6 米外的小鬼自己被打死
  await put(s, 4, 4); i0 = await info(s); let eid = await spawn(s, 0, 6, 0);
  say('auto-aim + auto-fire kills a creature without touching anything', await until(() => X(s, eid => !window.__party.x('hrd').en.has(eid), eid), 5000));
  let i1 = await info(s); say('kill counted, ammo used', i1.k === i0.k + 1 && i1.ammo < i0.ammo, JSON.stringify({ k: i1.k, ammo: i1.ammo }));
  say('I turned to face it', Math.abs(i1.a) < 0.3, i1.a.toFixed(2));
  // 自己瞄（右下角圆盘往左拖）：朝左开枪
  eid = await spawn(s, 0, 0, 0, { at: 1, set: { x: 4 - 7, z: 4, hp: 5000, mx: 5000 } }); await X(s, eid => { const h = window.__party.x('hrd'); h.en.get(eid).st = 9; }, eid); // 一只打不死、不会动的靶
  const ab = await s.page.locator('#hrdAim').boundingBox();
  await s.page.mouse.move(ab.x + ab.width / 2, ab.y + ab.height / 2); await s.page.mouse.down(); await s.page.mouse.move(ab.x + ab.width / 2 - 34, ab.y + ab.height / 2, { steps: 3 }); await sleep(500);
  i1 = await info(s); say('aim pad drag left → I face left and shoot there', Math.abs(Math.abs(i1.a) - Math.PI) < 0.35 && await X(s, eid => window.__party.x('hrd').en.get(eid).hp < 5000, eid), i1.a.toFixed(2));
  await s.page.mouse.up(); await sleep(80); say('aim pad released → back to auto', await X(s, () => window.__party.x('hrd').aim === null));
  // 没子弹：还是能打（慢、弱）
  await X(s, () => { window.__party.x('hrd').ammo = 0; }); await sleep(250); const hp0 = await X(s, eid => window.__party.x('hrd').en.get(eid).hp, eid); await sleep(900);
  say('out of ammo: still shoots (weaker), HUD says so', (await X(s, eid => window.__party.x('hrd').en.get(eid).hp, eid)) < hp0 && /没子弹/.test(await X(s, () => document.querySelector('#hrdAmmo').textContent)));
  await X(s, () => { window.__party.x('hrd').ammo = 150; }); await freeze(s);
  // 手雷：自己找最多怪的那一堆
  for (let k = 0; k < 5; k++) await spawn(s, 0, 7 + (k % 2) * 0.6, -3 + k * 0.3, { set: { st: 9 } });
  i0 = await info(s); await s.page.locator('#hrdNadeB').dispatchEvent('pointerdown'); await sleep(1100); i1 = await info(s);
  say('💣 grenade button: thrown at the pack, blows them up', i1.nade === i0.nade - 1 && i1.en <= 1 && i1.k >= i0.k + 4, JSON.stringify({ nade: i1.nade, en: i1.en, k: i1.k - i0.k }));
  await freeze(s);
  // 翻滚
  await put(s, 4, 4); i0 = await info(s); await s.page.locator('#hrdDash').dispatchEvent('pointerdown'); await sleep(350); i1 = await info(s);
  say('💨 roll: quick dash + cooldown', Math.hypot(i1.x - i0.x, i1.z - i0.z) > 2.5 && i1.dcd > 1, Math.hypot(i1.x - i0.x, i1.z - i0.z).toFixed(1));
  // ── 救人：电脑倒下，我走过去按住 ➕ ──
  const [b1, b2] = bots;
  await X(s, ([b]) => { const P = window.__party, h = P.x('hrd'), G = P.x('hrdG')(); h.bots[b].x = -5; h.bots[b].z = 5; h.ph = 'fight'; P.x('hrdHurt')(G, b, 999); }, [b1]); await sleep(200);
  say('teammate goes down at 0 HP + shout message', await X(s, b => !!window.__party.x('hrd').down[b], b1) && /倒下了/.test(await X(s, () => document.querySelector('#hrdSay').textContent)));
  await put(s, -4, 5); await sleep(250);
  say('✋ button turns into ➕ 按住救人 near a downed teammate', /救人/.test(await X(s, () => document.querySelector('#hrdActT').textContent)) && await X(s, () => document.querySelector('#hrdAct').classList.contains('go')));
  await s.shot('horde_revive');
  await s.page.locator('#hrdAct').dispatchEvent('pointerdown', { pointerId: 7 }); await sleep(1200);
  const rv = await X(s, b => window.__party.x('hrd').rev[b], b1); say('holding fills the revive ring', rv > 0.15 && rv < 1, rv.toFixed(2));
  say('revived after about 3 seconds with 40% HP', await until(() => X(s, b => { const h = window.__party.x('hrd'); return !h.down[b] && h.hp[b] === 40; }, b1), 5000));
  say('revive counted for me', await X(s, () => { const P = window.__party; return P.x('hrd').stat[P.me.id].r === 1; }));
  await X(s, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 }))); await sleep(80); say('✋ released', await X(s, () => window.__party.x('hrd').hold === 0));
  // ── 修门：上门被打坏，走到门边按住 🔧 ──
  await X(s, () => { window.__party.x('hrd').gates[0] = 50; }); await put(s, 0, -10.5); await sleep(250);
  say('✋ button turns into 🔧 按住修门 next to a damaged gate', /修门/.test(await X(s, () => document.querySelector('#hrdActT').textContent)));
  await s.page.keyboard.down('e'); await sleep(1500); await s.page.keyboard.up('e'); i1 = await info(s);
  say('holding repairs the barricade (~30 / s)', i1.gates[0] > 75 && i1.gates[0] <= 100, i1.gates[0]);
  await s.shot('horde_gate');
  // 怪会打门；门破了会进来追人
  await X(s, () => { const P = window.__party, h = P.x('hrd'), e = P.x('hrdSpawn')(P.x('hrdG')(), 2, { gate: 1, x: 14.5, z: 0, st: 0 }); e.off = 0; h.gates[1] = 30; }); await put(s, -8, 8);
  say('creature breaks the weak barricade → message', await until(() => X(s, () => window.__party.x('hrd').gates[1] <= 0), 6000) && await until(async () => /右门 破了/.test(await X(s, () => document.querySelector('#hrdSay').textContent)), 1500));
  say('then walks in through the broken gate', await until(() => X(s, () => [...window.__party.x('hrd').en.values()].some(e => e.st === 2 && Math.abs(e.x) < 12)), 6000));
  await freeze(s);
  // ── 抓手：抓住我，我动不了；狂点挣脱 ──
  await put(s, 5, 5); await X(s, () => { window.__party.x('hrd').hp[window.__party.me.id] = 100; }); eid = await spawn(s, 3, 1.2, 0);
  say('grabber grabs me + 🆘 message', await until(async () => (await info(s)).grab === eid, 3000) && await until(async () => /被抓住了/.test(await X(s, () => document.querySelector('#hrdMsg').textContent)), 1500));
  i0 = await info(s); await s.page.keyboard.down('d'); await sleep(400); await s.page.keyboard.up('d'); i1 = await info(s);
  say('while grabbed: cannot move, HP drains', Math.abs(i1.x - i0.x) < 0.05 && i1.hp < 100, i1.hp);
  say('button says 狂点挣脱', /挣脱/.test(await X(s, () => document.querySelector('#hrdActT').textContent)));
  for (let k = 0; k < 16 && (await info(s)).grab; k++) { await s.page.locator('#hrdAct').dispatchEvent('pointerdown'); await sleep(40); }
  i1 = await info(s); say('mashing 💢 breaks free', !i1.grab && i1.en === 0, JSON.stringify({ grab: i1.grab, en: i1.en }));
  // 电脑队友会把抓手打掉
  await X(s, () => { window.__party.x('hrd').hp[window.__party.me.id] = 100; window.__party.x('hrd').botsOff = 0; }); eid = await spawn(s, 3, 1.2, 0);
  await until(async () => (await info(s)).grab === eid, 3000);
  say('computer teammates shoot the grabber off me', await until(async () => !(await info(s)).grab && !(await info(s)).down, 9000, 100));
  await calm(s); await freeze(s);
  // ── 补给箱：谁捡到全队加 ──
  await put(s, 5, 5); await X(s, () => { const h = window.__party.x('hrd'); h.ammo = 20; h.hp[window.__party.me.id] = 50; h.crates.push({ id: 91, ty: 'ammo', x: 6, z: 5, ttl: 20 }, { id: 92, ty: 'med', x: 5, z: 6.2, ttl: 20 }); }); await sleep(500);
  i1 = await info(s); say('crates: ammo +90 and medkit +40 HP for the team', i1.ammo === 110 && i1.hp === 90, JSON.stringify({ ammo: i1.ammo, hp: i1.hp }));
  say('medkit also healed my teammate', await X(s, b => window.__party.x('hrd').hp[b] === 80, b1));
  await X(s, () => { const h = window.__party.x('hrd'); h.crT = 0.01; }); await sleep(300);
  say('host drops a crate at a random spot + message', await X(s, () => window.__party.x('hrd').crates.length === 1) && /掉下来了/.test(await X(s, () => document.querySelector('#hrdSay').textContent)));
  await X(s, () => { const h = window.__party.x('hrd'); h.crT = 1e9; h.crates = []; });
  // ── 按钮不挡 HUD：直的 + 两种横的（消息摆满 + 被抓住的字）──
  eid = await spawn(s, 3, 1.2, 0, { set: { hp: 9000, mx: 9000 } }); await until(async () => (await info(s)).grab === eid, 3000);
  for (const [w, hh] of [[390, 760], [740, 360], [844, 390]]) {
    await s.page.setViewportSize({ width: w, height: hh }); await sleep(600); await fillSay(s); await sleep(250); L = await hudHit(s);
    say(`${w}×${hh}: buttons clear of HUD (3 messages + centre text)`, L.btn === 5 && L.bad.length === 0 && /Say/.test(L.boxes) && /Msg/.test(L.boxes), JSON.stringify(L));
    if (w === 740) await s.shot('horde_land_grab');
  }
  await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(400); await X(s, () => { window.__party.x('hrd').hp[window.__party.me.id] = 100; }); await freeze(s);
  // 画面：一堆怪在门口，电脑队友在打
  await X(s, () => { const P = window.__party, h = P.x('hrd'), G = P.x('hrdG')(); h.botsOff = 0; h.gates = [100, 100, 100, 100]; for (let k = 0; k < 14; k++) { const e = P.x('hrdSpawn')(G, [0, 0, 1, 0, 4, 2, 0][k % 7], { gate: 2, x: (k % 5 - 2) * 1.2, z: 15 + (k % 3) * 1.4, st: 0 }); e.gate = 2; } }); await put(s, 1.5, 7); await sleep(1300); await s.shot('horde_fight');
  await s.page.setViewportSize({ width: 844, height: 390 }); await sleep(900); await s.shot('horde_land_fight'); await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(300);
  await calm(s);
  say('solo so far: nothing sent over the network', net.length === 0, net.slice(0, 3).join(' | '));
  // ── 一波打完 → 10 秒选升级（3 选 1）──
  await X(s, () => { const h = window.__party.x('hrd'); h.frozen = 0; h.queue = []; h.en.clear(); h.grab = {}; h.down[Object.keys(h.bots)[0]] = 1; h.gates[2] = 40; });
  say('wave cleared → upgrade screen with 3 cards', await until(async () => (await phase(s)) === 'shop' && await X(s, () => document.querySelectorAll('#hrdShop .hrd-card').length === 3), 3000));
  say('between waves: downed teammate is back up, gates patched +40%', await X(s, () => { const h = window.__party.x('hrd'); return !Object.keys(h.down).length && Math.round(h.gates[2]) === 80; }));
  await sleep(500); await s.shot('horde_shop');
  await s.page.setViewportSize({ width: 740, height: 360 }); await sleep(500);
  say('landscape: 3 upgrade cards fit on screen', await X(s, () => [...document.querySelectorAll('#hrdShop .hrd-card')].every(c => { const r = c.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; })));
  await s.shot('horde_land_shop'); await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(300);
  await X(s, () => { const h = window.__party.x('hrd'); h.shop.opts = ['tur', 'rate', 'hp']; h.shopH = null; h.hud = 0; h.pt = 8; }); await sleep(250);
  await s.click('#hrdShop [data-up="tur"]', 300); i1 = await info(s);
  say('pick 🤖 turret: placed where I stand, card marked', i1.tur === 1 && await X(s, () => document.querySelector('#hrdShop [data-up="tur"]').classList.contains('on')), i1.tur);
  say('everyone picked → next wave starts early', await until(async () => (await info(s)).wave === 2 && (await phase(s)) === 'fight', 4000));
  st = await s.st(); say('wave number saved in the room state', st.g.wave === 2 && st.g.ph === 'play');
  say('computers got an upgrade too', await X(s, () => Object.keys(window.__party.x('hrd').picked).length === 3));
  await freeze(s); eid = await spawn(s, 0, 0, 0, { at: 1, set: { x: i1.x + 5, z: i1.z, hp: 60, mx: 60, st: 9 } }); await put(s, -9, -9); // 我走远，只有炮塔打得到
  say('turret shoots creatures on its own', await until(() => X(s, eid => !window.__party.x('hrd').en.has(eid), eid), 6000));
  // 没选 → 自动帮你选第一个
  await clearWave(s); await until(async () => (await phase(s)) === 'shop', 3000); await X(s, () => { const h = window.__party.x('hrd'); h.shop.opts = ['hp', 'rate', 'dmg']; h.pt = 0.4; }); await fight(s); i1 = await info(s);
  say('no pick in time → first card picked for me (❤️ +40)', i1.mx === 140 && i1.hp === 140 && i1.wave === 3, JSON.stringify({ mx: i1.mx, wave: i1.wave }));
  // ── 夜王：最后一波，砸地有红圈 ──
  await freeze(s); await X(s, () => { window.__party.x('hrd').wave = 4; }); await clearWave(s); await until(async () => (await phase(s)) === 'shop', 3000); await X(s, () => { window.__party.x('hrd').pt = 0.3; }); await fight(s);
  await sleep(250); say('last wave has the boss + banner', await X(s, () => { const h = window.__party.x('hrd'); return h.wave === 5 && (h.queue.includes(5) || [...h.en.values()].some(e => e.k === 5)); }) && /夜王来了/.test(await X(s, () => document.querySelector('#hrdSay').textContent)));
  await freeze(s); await put(s, 5, 5); await X(s, () => { window.__party.x('hrd').hp[window.__party.me.id] = 140; }); eid = await spawn(s, 5, 3.5, 0, { set: { sl: 0.2, hp: 99999, mx: 99999 } });
  say('boss HP bar shown', await until(() => X(s, () => document.querySelector('#hrdBoss').classList.contains('on')), 2000));
  say('boss slam: red warning circle first', await until(() => X(s, () => !!window.__party.x('hrd').slam), 3000));
  await s.shot('horde_boss');
  say('…then everyone inside takes damage', await until(async () => (await info(s)).hp <= 140 - 36, 3000), (await info(s)).hp);
  // 炸弹虫：打死会炸到旁边的怪
  await freeze(s); await put(s, 5, 5); eid = await spawn(s, 4, 5, 0, { set: { st: 9 } }); for (let k = 0; k < 3; k++) await spawn(s, 0, 5.8 + k * 0.5, 0.8, { set: { st: 9, hp: 20 } });
  say('bomb bug shot → explodes and takes its neighbours with it', await until(async () => (await info(s)).en === 0, 4000), (await info(s)).en);
  // ── 赢：最后一波清完 → 结束画面 + 全队积分 ──
  await clearWave(s);
  say('final wave cleared → win, saved', await until(async () => { const t = await s.st(); return t.g.ph === 'over' && t.g.win === 1; }, 5000));
  st = await s.st(); say('results: kills / damage / revives per fighter + MVP', st.g.rank.length === 3 && !!st.g.mvp && st.g.stat[sid][0] >= 6 && st.g.stat[sid][1] > 100 && st.g.stat[sid][2] === 1, JSON.stringify(st.g.stat[sid]));
  say('end card shown with again / lobby buttons', (await s.has('.endcard')) && (await s.has('#hrdAgain')) && (await s.has('#hrdLobby')) && /守住了/.test(await X(s, () => document.querySelector('.endcard h3').textContent)));
  say('team win: night points +2', (st.night || {})[sid] === 2 && st.last && st.last.game === 'horde', JSON.stringify(st.night));
  say('pad hidden on the end screen', !(await s.has('#hrdPad')));
  await sleep(500); await s.shot('horde_win');
  say('solo whole game: nothing sent over the network', net.length === 0, net.slice(0, 3).join(' | '));
  // ── 输：全部人倒下 ──
  await s.click('#hrdAgain', 900); st = await s.st(); say('again → new game', st.phase === 'play' && st.g.ph === 'play' && st.g.wave === 1);
  await calm(s); await fight(s); await freeze(s);
  await X(s, () => { const P = window.__party, G = P.x('hrdG')(); P.x('hrdHurt')(G, P.me.id, 999); }); await sleep(300);
  say('I go down: message tells me to call for help; teammates still up → game goes on', /你倒下了/.test(await X(s, () => document.querySelector('#hrdMsg').textContent)) && (await phase(s)) === 'fight');
  await X(s, () => { const P = window.__party, G = P.x('hrdG')(); G.ids.slice(1).forEach(id => P.x('hrdHurt')(G, id, 999)); }); await sleep(200);
  say('everyone down → lose, saved', await until(async () => { const t = await s.st(); return t.g.ph === 'over' && t.g.win === 0; }, 5000));
  st = await s.st(); say('lose: no extra night points, end card says so', (st.night || {})[sid] === 2 && /失守/.test(await X(s, () => document.querySelector('.endcard h3').textContent)), JSON.stringify(st.night));
  await sleep(300); await s.shot('horde_lose');
  await s.click('#hrdLobby', 500); say('back to lobby', (await s.st()).phase === 'lobby');
  // 选项：8 波、不补电脑、地狱
  for (const [k, v] of [['n', 8], ['fill', 1], ['diff', 2]]) { await X(s, ([k, v]) => window.__party.lobby.opt('horde', k, v), [k, v]); await sleep(250); } await X(s, () => window.__party.lobby.start()); await sleep(900);
  st = await s.st(); say('options: 8 waves, hard, 不补 = no more computers added (the 2 already in the room stay)', st.g.n === 8 && st.g.ids.length === 3 && st.g.diff === 2, JSON.stringify({ n: st.g.n, ids: st.g.ids.length, diff: st.g.diff }));
  say('8-wave game: mini boss on wave 4 and boss on wave 8', await X(s, () => { const f = window.__party.x('hrdBossW'); return f(8, 4) && f(8, 8) && !f(8, 5) && f(5, 5) && !f(5, 4); }));
  say('more players → more creatures', await X(s, () => { const P = window.__party, f = P.x('hrdWaveList'), G = { n: 5, diff: 1 }; return f(G, 3, 6).length > f(G, 3, 1).length * 2; }));
  // 3D 太卡 → 自动换 2D
  await fight(s); await X(s, () => { window.__party.x('HRD').SLOW = 0.001; });
  say('too slow → switches itself to 2D', await until(async () => !(await info(s)).r3 && !(await s.has('#hrdCv canvas.hrd3d')), 5000));
  await sleep(1500); await s.shot('horde_2d'); i1 = await info(s); say('2D keeps playing', i1.ph === 'fight' && i1.en > 0, i1.en);
  await X(s, () => { window.__party.x('HRD').SLOW = 9; window.__party.lobby.toLobby(); }); await sleep(400);
  for (const [k, v] of [['n', 5], ['fill', 3], ['diff', 1]]) { await X(s, ([k, v]) => window.__party.lobby.opt('horde', k, v), [k, v]); await sleep(250); }

  // ═══ 2) 3 个真人（+ 1 个电脑）：同步 ═══
  const h = await client('房主'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('小红', { room: code }); await sleep(800);
  const ih = await meId(h), ia = await meId(a), ib = await meId(b);
  const wire = []; h.page.on('request', q => { const d = q.postData() || ''; if (/"t":"hrs"/.test(d)) wire.push(Date.now()); });
  await X(h, () => { const l = window.__party.lobby; l.pickGame('horde'); }); await sleep(300); await X(h, () => window.__party.lobby.opt('horde', 'fill', 4)); await sleep(300); await X(h, () => window.__party.lobby.start()); await sleep(1500);
  st = await h.st(); const hb = st.g.ids.find(id => id.startsWith('bot'));
  say('3 humans + 1 computer start', st.phase === 'play' && st.game === 'horde' && st.g.ids.length === 4 && !!hb, st.g.ids.length);
  say('with real players: not local mode', !(await X(h, () => window.__party.x('hrdLocal')())));
  for (const c of [h, a, b]) await calm(c);
  say('guests see the game + pad', (await a.has('#hrdJoy')) && (await b.has('#hrdCv')) && (await a.st()).g.ids.length === 4);
  await fight(h); say('guests follow the host into wave 1', await until(async () => (await phase(a)) === 'fight' && (await phase(b)) === 'fight', 4000));
  await sleep(2500); await X(h, () => { const hh = window.__party.x('hrd'); hh.frozen = 1; hh.crT = 1e9; }); await sleep(500);
  let ne = await X(h, () => window.__party.x('hrd').en.size);
  say('guests see the same creatures as the host', ne >= 2 && await until(async () => (await X(a, () => window.__party.x('hrd').en.size)) === ne && (await X(b, () => window.__party.x('hrd').en.size)) === ne, 3000), ne);
  say('snapshot rate stays inside the free budget (≤ 11 / s)', wire.filter(t => t > Date.now() - 2000).length <= 22, wire.filter(t => t > Date.now() - 2000).length);
  // 位置：小明走，房主和小红看得到
  await put(a, 6, -6); say('host + other guest see where a guest is', await until(async () => { const f = id => { const p = window.__party.x('hrd').pos[id]; return p && Math.hypot(p.x - 6, p.z + 6) < 0.8; }; return (await X(h, f, ia)) && (await X(b, f, ia)); }, 4000));
  say('guests see the computer teammate', await X(a, id => !!window.__party.x('hrd').pos[id], hb));
  // 打中：小明自己判定，房主扣血、算他的
  await X(h, () => { const hh = window.__party.x('hrd'); hh.en.clear(); }); await put(h, -8, 8); await put(b, -8, 6);
  eid = await X(h, () => { const P = window.__party, e = P.x('hrdSpawn')(P.x('hrdG')(), 2, { gate: 0, x: 6 + 6, z: -6, st: 9 }); e.hp = e.mx = 150; return e.id; });
  say('guest sees the new creature', await until(() => X(a, eid => window.__party.x('hrd').en.has(eid), eid), 3000));
  say('guest shoots it: host takes the HP off', await until(() => X(h, eid => { const e = window.__party.x('hrd').en.get(eid); return !e || e.hp < 150; }, eid), 4000));
  say('guest kills it → gone for everyone, kill counted for the guest', await until(async () => !(await X(h, eid => window.__party.x('hrd').en.has(eid), eid)) && !(await X(b, eid => window.__party.x('hrd').en.has(eid), eid)), 9000) && await X(h, id => window.__party.x('hrd').stat[id].k >= 1, ia));
  // 手雷：小红丢，房主那边炸
  await put(b, 5, 5); await put(a, -6, -6); await sleep(500); await X(h, () => { const P = window.__party, G = P.x('hrdG')(); for (let k = 0; k < 4; k++) { const e = P.x('hrdSpawn')(G, 0, { gate: 0, x: 11 + k * 0.4, z: 5 + (k % 2) * 0.5, st: 9 }); e.hp = e.mx = 40; } });
  await until(() => X(b, () => window.__party.x('hrd').en.size >= 4), 3000); await X(b, () => { const hh = window.__party.x('hrd'); hh.ammo = 0; hh.up.dmg = 0.0001; }); // 小红的枪先关掉（只测手雷）
  say('guest grenade thrown', await X(b, () => window.__party.x('hrdThrow')()));
  say('…host blows the pack up, kills go to that guest', await until(() => X(h, id => { const hh = window.__party.x('hrd'); return hh.en.size === 0 && hh.stat[id].k >= 4; }, ib), 4000));
  await X(b, () => { const hh = window.__party.x('hrd'); hh.ammo = 150; hh.up.dmg = 1; });
  // 倒下 + 救人：小明倒下，小红走过去按住
  await X(h, id => { const P = window.__party; P.x('hrdHurt')(P.x('hrdG')(), id, 999); }, ia);
  say('guest goes down: he sees it, the others get the shout', await until(async () => (await info(a)).down && /你倒下了/.test(await X(a, () => document.querySelector('#hrdMsg').textContent)) && /小明 倒下了/.test(await X(b, () => document.querySelector('#hrdSay').textContent)), 3000));
  await a.shot('horde_guest_down');
  await put(b, -5.2, -6); await sleep(500);
  say('other guest gets the ➕ button next to him', /救人/.test(await X(b, () => document.querySelector('#hrdActT').textContent)));
  await b.page.locator('#hrdAct').dispatchEvent('pointerdown', { pointerId: 9 });
  say('downed guest sees someone is reviving him', await until(async () => /有人在救你/.test(await X(a, () => document.querySelector('#hrdMsg').textContent)), 3000));
  say('guest revives guest (host decides) → up again with 40 HP', await until(async () => { const i = await info(a); return !i.down && i.hp === 40; }, 6000));
  await X(b, () => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9 })));
  say('revive counted for the reviver on the host', await X(h, id => window.__party.x('hrd').stat[id].r === 1, ib));
  // 修门：小明修上门，房主的门加血
  await X(h, () => { window.__party.x('hrd').gates[0] = 40; }); await put(a, 0, -10.6); await sleep(500);
  await a.page.keyboard.down('e'); const g1 = await until(() => X(h, () => window.__party.x('hrd').gates[0] > 60), 4000); await a.page.keyboard.up('e');
  say('guest repairs a gate → host barricade HP goes up', !!g1); say('guest sees the gate HP too', await until(async () => (await info(a)).gates[0] > 60, 2000));
  // 被抓：抓手抓小红，小明把它打掉
  await put(b, 5, 5); await put(a, 5, -1); await put(h, -9, 9); await sleep(700);
  eid = await X(h, () => { const P = window.__party, e = P.x('hrdSpawn')(P.x('hrdG')(), 3, { gate: 0, x: 6, z: 5, st: 2 }); return e.id; });
  say('grabber grabs a guest: she is stuck, others are told', await until(async () => (await info(b)).grab === eid && /小红 被抓住了/.test(await X(a, () => document.querySelector('#hrdSay').textContent)), 4000));
  say('teammate shoots the grabber off her', await until(async () => !(await info(b)).grab && !(await X(h, eid => window.__party.x('hrd').en.has(eid), eid)), 9000));
  // 补给箱：房主捡，客人也加子弹
  await X(a, () => { window.__party.x('hrd').ammo = 30; }); await X(h, () => { const hh = window.__party.x('hrd'); hh.crates.push({ id: 77, ty: 'ammo', x: -9, z: 8, ttl: 20 }); });
  say('crate picked by one player → ammo +90 for a guest too', await until(async () => (await info(a)).ammo === 120, 3000), (await info(a)).ammo);
  // 升级：客人选，房主收到；全部真人选完马上下一波
  await clearWave(h);
  say('guests get the upgrade screen', await until(async () => (await phase(a)) === 'shop' && (await a.has('#hrdShop .hrd-card')) && (await b.has('#hrdShop .hrd-card')), 4000));
  await X(a, () => { const hh = window.__party.x('hrd'); hh.shop.opts = ['hp', 'rate', 'dmg']; hh.shopH = null; hh.hud = 0; }); await sleep(250); await a.click('#hrdShop [data-up="hp"]', 200);
  say('guest picks ❤️ → host raises his max HP', await until(() => X(h, id => window.__party.x('hrd').mx[id] === 140, ia), 3000) && await until(async () => (await info(a)).mx === 140, 2000));
  await X(b, () => { const hh = window.__party.x('hrd'); window.__party.x('hrdPickUp')(hh.shop.opts[0]); }); await X(h, () => { const hh = window.__party.x('hrd'); window.__party.x('hrdPickUp')(hh.shop.opts[0]); });
  say('all humans picked → wave 2 for everyone', await until(async () => (await info(h)).wave === 2 && (await info(a)).wave === 2 && (await phase(b)) === 'fight', 5000));
  say('guest got the wave banner', /第 2 波/.test(await X(b, () => document.querySelector('#hrdSay').textContent)));
  await sleep(2500); await a.shot('horde_guest_fight');
  // 赢：房主清完最后一波，大家看到结束画面、3 个真人都 +2
  await X(h, () => { const hh = window.__party.x('hrd'); hh.frozen = 0; hh.wave = 5; hh.queue = []; hh.en.clear(); });
  say('win → everyone sees the end card', await until(async () => (await a.has('.endcard')) && (await b.has('.endcard')) && (await h.has('#hrdAgain')), 6000));
  st = await a.st(); say('team win: all 3 humans +2 night points, computer none', st.night[ih] === 2 && st.night[ia] === 2 && st.night[ib] === 2 && st.night[hb] == null, JSON.stringify(st.night));
  say('guest end card: waits for host, shows his stats', (await a.has('.endcard .wait')) && !(await a.has('#hrdAgain')) && st.g.stat[ia][0] >= 1 && st.g.stat[ib][2] === 1, JSON.stringify(st.g.stat[ia]));
  await a.shot('horde_guest_end');
  await X(h, () => window.__party.lobby.toLobby()); await sleep(500); say('host back to lobby → guests too', (await a.st()).phase === 'lobby');

  // ═══ 3) 3D 载不到 → 2D 也能玩；按钮不挡 ═══
  const f = await client('没3D'); await f.page.route('**/three@*/**', r => r.abort()); await f.page.route('**/three.min.js', r => r.abort());
  await X(f, () => window.__party.lobby.pickGame('horde')); await sleep(300); await X(f, () => window.__party.lobby.opt('horde', 'fill', 1)); await sleep(300); await X(f, () => window.__party.lobby.start()); await sleep(1500); await calm(f, 0);
  say('不补 in a fresh room: really alone', (await f.st()).g.ids.length === 1);
  await fight(f); await sleep(3500); i1 = await info(f);
  say('no 3D library → plays in 2D', !i1.r3 && !(await f.has('#hrdCv canvas.hrd3d')) && i1.ph === 'fight' && i1.en > 0, i1.en);
  await f.shot('horde_2d_noload');
  await f.page.setViewportSize({ width: 844, height: 390 }); await sleep(600); L = await hudHit(f); say('2D landscape: buttons clear', L.btn === 5 && L.bad.length === 0, JSON.stringify(L)); await f.shot('horde_2d_land');
  await f.page.setViewportSize({ width: 390, height: 760 }); await X(f, () => window.__party.lobby.toLobby()); await sleep(300);

  // ═══ 4) ✈️ 离线模式：整局不碰网络，电脑队友真的在打 ═══
  const o = await client('飞机上'); const onet = []; await X(o, () => window.__party.x('home')()); await sleep(400);
  await o.page.route('**/*', r => { const q = r.request(), t = q.resourceType(); if (['document', 'script', 'stylesheet', 'font', 'image'].includes(t)) return r.fallback(); onet.push(t + ' ' + q.url()); return r.abort(); });
  await o.ev(() => { localStorage.setItem('pg.offline', '1'); location.href = location.pathname; }).catch(() => {});
  await o.page.waitForSelector('#offGo', { timeout: 15000 }); await o.click('#offGo', 1500);
  say('offline mode room', /^OF/.test((await o.st()).code) && (await o.ev(() => window.__jkOff)) === 'flag');
  await o.page.context().setOffline(true);
  say('offline: game is in the list', await o.ev(() => window.__party.x('offOK')('horde')));
  await X(o, () => window.__party.lobby.pickGame('horde')); await sleep(300); await X(o, () => window.__party.lobby.start()); await sleep(1500);
  st = await o.st(); const oid = await meId(o);
  say('offline: starts with 2 computer teammates', st.phase === 'play' && st.game === 'horde' && st.g.ids.length === 3, st.g.ids.length);
  await calm(o, 0); await fight(o); await sleep(12000);
  st = await o.st(); i1 = await info(o);
  say('offline: still playing after 12 s, the team is killing things', st.phase === 'play' && (await o.has('#hrdCv')) && await X(o, () => Object.values(window.__party.x('hrd').stat).reduce((n, s) => n + s.k, 0) >= 3), JSON.stringify({ ph: i1.ph, wave: i1.wave, en: i1.en, hp: i1.hp }));
  await o.shot('horde_offline');
  await X(o, () => { const hh = window.__party.x('hrd'); hh.wave = 5; hh.queue = []; hh.en.clear(); hh.ph = 'fight'; hh.shop = null; });
  say('offline: plays to the end screen', await until(async () => { const t = await o.st(); return t.g.ph === 'over' && (await o.has('.endcard')); }, 6000));
  say('offline: no network requests at all', onet.length === 0, onet.slice(0, 4).join(' '));
  await o.page.context().setOffline(false);

  const errs = await done([s, h, a, b, f, o]);
  console.log(fails ? `FAILS ${fails}` : 'ALL OK', '\nERRORS', JSON.stringify(errs));
})();
