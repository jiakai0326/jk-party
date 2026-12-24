// node test/t_hook_feel.js [maps | feel | lat]（不写 = 全部）
// 🪝 勾勾乐：单挑赛借地图的样子（场地照样是平的）+ 平常每一下的手感（火花 / 停格 / 讯息照送）+ 手指按下去到有反应要多久
// lat 可以拿旧版来量：HTML=旧的 party.html node test/t_hook_feel.js lat
const { boot, client, sleep, done } = require('./lib');
const PART = process.argv[2], part = p => !PART || PART === p; let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
const until = async (f, ms = 25000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(50); } return v; };
const X = (c, f, a) => c.ev(f, a);
async function start(c, opt, extra = 0) {
  await X(c, () => { if (window.__party.state().phase !== 'lobby') window.__party.lobby.toLobby(); }); await sleep(400);
  await X(c, ([o, n]) => window.__party.save(st => { st.game = 'hook'; st.opts.hook = o; st.players = st.players.filter(p => !p.bot); for (let i = 0; i < n; i++) st.players.push({ id: 'botx' + i, name: '电脑 ' + (i + 1), chips: 100, bot: true }); }), [opt, extra]); await sleep(250);
  await X(c, () => { const G = window.__party.x('GOU'); G.R_TIME = 900; G.SLOW = 1e9; G.IT_FIRST = G.EG_FIRST = 1e9; window.__party.lobby.start(); });
  await until(() => c.has('[data-gouhero="tie"]'));
}
const go = async c => { await X(c, () => window.__party.x('gouPickHero')('tie')); await until(() => X(c, () => window.__party.x('gouG')().ph === 'play' && !!window.__party.x('gou').r3)); await until(() => X(c, () => window.__party.x('gouEl')(window.__party.x('gouG')()) > 0.3)); };
// 停住真的时钟，自己一格一格走（每格 16.7 毫秒）
const freeze = c => X(c, () => { const x = window.__party.x, g = x('gou'); cancelAnimationFrame(g.raf); if (!window.__pn) { window.__pn = performance.now.bind(performance); window.__t = window.__pn(); performance.now = () => window.__t; } g.last = window.__t - 16.7;
  window.__hold = () => { for (const id of Object.keys(g.bots)) { const b = g.bots[id]; b.think = 99; b.tgt = null; b.wp = null; b.hcd = b.pcd = b.fcd = 99; b.inv = 0; } };
  window.__step = n => { const f = x('gouFrame'); for (let i = 0; i < n; i++) { window.__t += 16.7; window.__hold(); f(); cancelAnimationFrame(g.raf); } }; });
(async () => {
  await boot({ lat: 5 }); const c = await client('家凯'); await c.page.setViewportSize({ width: 375, height: 667 });
  if (part('maps')) {
    const MK = await X(c, () => window.__party.x('GOU_MK').slice()); say('地图选单：' + MK.join(' '), MK.length >= 4);
    for (const k of MK) { // 以后加的地图（例如 KLCC）自己会进来测
      await start(c, { mode: 'duel', fill: true, map: k });
      const pk = await X(c, () => ({ ph: (document.querySelector('.gou-ph') || {}).textContent || '', fit: [...document.querySelectorAll('.gou-card')].every(e => e.getBoundingClientRect().bottom <= innerHeight + 1), g: window.__party.state().g }));
      say(k + ': 规则照旧是平地（g.map = flat、没道具），样子记在 g.skin', pk.g.map === 'flat' && pk.g.pure === 1 && pk.g.skin === k && pk.g.duel === 1);
      const nm = await X(c, k => window.__party.x('GOU_MAPS')[k].n, k); say(k + ': 准备画面写了场地名字，卡片没被挤出去', pk.ph.includes(nm) && pk.fit, pk.ph);
      await go(c); await freeze(c);
      const r = await X(c, k => { const x = window.__party.x, g = x('gou'), G = x('gouG')(), GM = x('GM'), W = 1400, H = 1100, flat = x('gouLayout')(2), errs = []; try { window.__step(40); } catch (e) { errs.push(String(e)); }
        const rooms = G.ids.map(id => x('gouRoom')(G, id)), sp = G.ids.map(id => { const b = x('gouOf')(id); return [b.x, b.y]; });
        // 走到四个角都走得到：没有看不见的墙
        const me = g.me, rm = me.rm, reach = [[rm[0] + 30, rm[1] + 30], [rm[2] - 30, rm[1] + 30], [rm[0] + 30, rm[3] - 30], [rm[2] - 30, rm[3] - 30], [(rm[0] + rm[2]) / 2, (rm[1] + rm[3]) / 2]].every(([px, py]) => { me.x = px; me.y = py; x('gouCollide')(me); return Math.abs(me.x - px) < 0.01 && Math.abs(me.y - py) < 0.01 && !x('gouWall')(px, py, rm); });
        // 场边看的人（最多 6 个）站的地方
        const g6 = { duel: 1, ids: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], dead: { c: 1, d: 1, e: 1, f: 1, g: 1, h: 1 }, pairs: [['a', 'b']], fin: 1 }, bench = ['c', 'd', 'e', 'f', 'g', 'h'].map(id => x('gouBench')(g6, id));
        let d2 = ''; try { const r3 = g.r3; g.r3 = null; window.__step(3); g.r3 = r3; window.__step(2); } catch (e) { d2 = String(e); }
        return { gap: GM.gap || 0, rocks: GM.rocks.length, bush: GM.bush.length, my: !!GM.my, r3my: !!(g.r3 && g.r3.my), n: GM.n, src: x('GOU_MAPS')[k].n, same: JSON.stringify(rooms) === JSON.stringify(G.ids.map(id => flat.rooms[x('gouLane')(G, id)])), sp, reach, bench, errs, d2, full: x('GOU_MAPS')[k].rocks.length, tris: g.r3.renderer.info.render.triangles, calls: g.r3.renderer.info.render.calls }; }, k);
      say(k + ': 没有石头、没有草丛，原来的地图没被改到', r.rocks === 0 && r.bush === 0 && r.full > 0 && r.n === r.src);
      say(k + ': 格子大小跟平地一样、四个角都走得到', r.same && r.reach); say(k + ': 3D 起得来、画了 40 格没出错', !r.errs.length && r.r3my === r.my, r.errs.join(' ') + ' 三角形 ' + r.tris + ' 画 ' + r.calls + ' 次');
      say(k + ': 换成 2D 也画得出来', !r.d2, r.d2);
      say(k + ': 场边 6 个人不叠在一起' + (r.gap ? '、只站中间那条空地' : ''), r.bench.every((b, i) => r.bench.every((q, j) => i === j || Math.hypot(b[0] - q[0], b[1] - q[1]) > 60)) && r.bench.every(b => b[1] < -30) && (!r.gap || r.bench.every(b => Math.abs(b[0] - 700) <= r.gap)), JSON.stringify(r.bench));
      if (r.my) { const egg = await X(c, () => { const x = window.__party.x, g = x('gou'), G = x('gouG')(); let e = ''; try { x('gouMyHit')(G, { x: 700, y: 550 }); x('gouMyHit')(G, { x: 420, y: 330 }); window.__step(3); } catch (q) { e = String(q); } return e; }); say(k + ': 钩子撞墙不会因为没有猫 / 榴莲 / 喷泉出错', !egg, egg); }
      await X(c, () => { performance.now = window.__pn; window.__pn = null; });
    }
    const seen = new Set(); for (let i = 0; i < 14 && seen.size < 3; i++) { await start(c, { mode: 'duel', fill: true, map: 'rand' }); seen.add((await c.st()).g.skin); }
    say('随机：每次抽一个地图的样子', seen.size >= 2 && [...seen].every(k => MK.includes(k)), [...seen].join(','));
    await start(c, { mode: 'ffa', map: 'my' }); say('大乱斗照旧：地图有石头有草丛、没有 skin', await X(c, () => { const g = window.__party.state().g; return g.map === 'my' && !g.skin && window.__party.x('gouMapOf')(g).rocks.length === 7; }));
    await start(c, { mode: 'ffa', pure: true, map: 'my' }); say('纯对决照旧：平地', await X(c, () => { const g = window.__party.state().g, M = window.__party.x('gouMapOf')(g); return g.map === 'flat' && !g.skin && M.rocks.length === 0 && !M.my; }));
  }
  if (part('feel')) {
    await start(c, { mode: 'ffa', map: 'plaza' }, 2); await go(c); await freeze(c);
    const r = await X(c, () => { const x = window.__party.x, g = x('gou'), G = x('gouG')(), GOU = x('GOU'), ids = Object.keys(g.bots), A = g.bots[ids[0]], B = g.bots[ids[1]], out = {};
      const snd = {}, sf = window.__party.sfx; for (const k of ['gThrow', 'gCatch', 'gPunch', 'gLand', 'boom', 'clack', 'whoosh', 'hit']) { const o = sf[k]; sf[k] = (...a) => { (snd[k] || (snd[k] = [])).push(a[0] == null ? 1 : a[0]); return o.apply(sf, a); }; }
      const place = () => { Object.assign(g.me, { x: 300, y: 950, face: 0, hp: 100, inv: 0, stun: 0, pull: null, hcd: 0, pcd: 0, wind: null }); Object.assign(A, { x: 650, y: 950, hp: 100, stun: 0, pull: null, sh: 0, cl: 0 }); Object.assign(B, { x: 1150, y: 150, hp: 100, stun: 0, pull: null }); g.hooks.length = 0; g.fx.length = 0; g.stop = 0; }; place(); window.__step(5);
      // 1) 我勾到电脑 A
      x('gouAimStart')('test', null, 'h'); g.aim.a = 0; g.aim.drag = 1; x('gouFire')(); let n = 0, hp0 = A.hp; while (!(g.stop > 0) && n++ < 90) window.__step(1);
      out.catchStop = g.stop; out.catchSpark = g.fx.filter(e => e.k === 'spark' && e.big).length; out.catchSnd = (snd.gCatch || []).slice(); out.throwSnd = (snd.gThrow || []).slice(); out.hk = g.hooks[0] && { st: g.hooks[0].st, ct: g.hooks[0].ct > 0, tgt: g.hooks[0].tgt === ids[0] }; out.dmg = hp0 - A.hp; out.stun = +A.stun.toFixed(2);
      // 2) 停格的时候：我的位置照送、另一只电脑照动（它不关这一下的事）
      let bx = B.x; const ax = A.x; const hold = window.__hold; window.__hold = () => { hold(); B.tgt = window.__party.me.id; B.think = 99; };
      const m0 = g.me.sent, b0 = B.sent; let fr = 0; while (g.stop > 0 && fr++ < 12) window.__step(1); out.stopFrames = fr; out.meSent = g.me.sent > m0; out.botSent = B.sent > b0; out.botMoved = Math.abs(B.x - bx) > 1; out.aHeld = Math.abs(A.x - ax) < 1; window.__hold = hold;
      // 3) 拉到面前：到了有一圈灰、落地声
      n = 0; while (A.pull && n++ < 90) window.__step(1); out.arrive = Math.round(Math.hypot(A.x - g.me.x, A.y - g.me.y)); out.land = (snd.gLand || []).length; out.dust = g.fx.some(e => e.k === 'ring');
      // 4) 打晕的人 = 连招
      g.fx.length = 0; g.hitQ = 1; hp0 = A.hp; window.__step(1); out.pDmg = hp0 - A.hp; out.pStop = g.stop; out.pSnd = (snd.gPunch || []).slice(); out.pSpark = g.fx.filter(e => e.k === 'spark').map(e => e.big); window.__step(12);
      // 5) 被挡掉：不停格
      place(); A.sh = 40; A.shT = 9; snd.gCatch = []; snd.clack = []; window.__step(3); x('gouAimStart')('test', null, 'h'); g.aim.a = 0; g.aim.drag = 1; x('gouFire')(); n = 0; while (A.sh > 0 && n++ < 90) window.__step(1); out.blk = { stop: g.stop, clack: (snd.clack || []).length, catch: (snd.gCatch || []).length, hp: A.hp, pull: !!A.pull, tgt: g.hooks[0] ? g.hooks[0].tgt : 'gone' }; window.__step(30);
      // 6) 电脑 A 勾我：我这边停格 + 声音
      place(); snd.gCatch = []; g.me.x = 650; g.me.y = 950; A.x = 300; x('gouShoot')(A, ids[0], 0); n = 0; while (!(g.stop > 0) && n++ < 90) window.__step(1); out.hurt = { stop: g.stop, snd: snd.gCatch.slice(), hp: g.me.hp, red: g.red > 0, spark: g.fx.filter(e => e.k === 'spark').length }; window.__step(40);
      // 7) 两只电脑互打（我在旁边看）：我不停格，只有小声
      place(); snd.gCatch = []; snd.gPunch = []; g.me.x = 700; g.me.y = 700; A.x = 500; A.y = 900; B.x = 900; B.y = 900; g.cam = null; window.__step(20); g.fx.length = 0; x('gouShoot')(A, ids[0], 0); n = 0; let st = 0; while (!B.pull && n++ < 90) { window.__step(1); st = Math.max(st, g.stop); } out.by = { stop: st, snd: snd.gCatch.slice(), spark: g.fx.filter(e => e.k === 'spark').length, pulled: !!B.pull }; window.__step(40);
      // 8) 我把 B 打倒（不是最后一个）：讯息带着是谁打的
      place(); A.x = 1200; A.y = 200; B.x = 350; B.y = 950; B.hp = 5; g.fx.length = 0; g.hitQ = 1; n = 0; while (!B.out && n++ < 30) window.__step(1); out.ko = { stop: g.stop, out: !!B.out, spark: g.fx.filter(e => e.k === 'spark' && e.big).length, ring: g.fx.some(e => e.k === 'ko') };
      return out; });
    say('勾到：只扣原本的 35、晕的时间照旧', r.dmg === 35 && r.stun > 1.2 && r.stun <= 2.2, JSON.stringify([r.dmg, r.stun]));
    say('勾到那一格：停格 0.09 秒、大火花、扣住声（全音量）、绳子记下扣住的时间', Math.abs(r.catchStop - 0.09) < 0.02 && r.catchSpark >= 1 && r.catchSnd.length === 1 && r.catchSnd[0] === 1 && r.throwSnd.length === 1 && r.hk && r.hk.ct && r.hk.tgt && r.hk.st === 'back', JSON.stringify([r.catchStop, r.catchSpark, r.catchSnd, r.throwSnd, r.hk]));
    say('停格的时候：我的位置照送、别的电脑照动照送、被勾的那只不动', r.meSent && r.botSent && r.botMoved && r.aHeld && r.stopFrames >= 4 && r.stopFrames <= 7, JSON.stringify([r.meSent, r.botSent, r.botMoved, r.aHeld, r.stopFrames]));
    say('拉到面前：停在我面前、有落地声和一圈灰', r.arrive < 70 && r.land === 1 && r.dust, JSON.stringify([r.arrive, r.land, r.dust]));
    say('连招：伤害照旧 24、停格 0.06、连招声、一朵大火花', r.pDmg === 24 && Math.abs(r.pStop - 0.06) < 0.02 && r.pSnd.length === 1 && r.pSnd[0] === 1 && r.pSpark.length === 1 && r.pSpark[0] === 1, JSON.stringify([r.pDmg, r.pStop, r.pSnd, r.pSpark]));
    say('被护盾挡掉：不停格、不拉、不扣血，只有「叮」', !(r.blk.stop > 0) && r.blk.clack === 1 && r.blk.catch === 0 && r.blk.hp === 100 && !r.blk.pull && !r.blk.tgt, JSON.stringify(r.blk));
    say('我被勾到：我这边停格、扣住声、红一下、火花', Math.abs(r.hurt.stop - 0.09) < 0.02 && r.hurt.snd.length === 1 && r.hurt.snd[0] === 1 && r.hurt.hp === 65 && r.hurt.red && r.hurt.spark === 1, JSON.stringify(r.hurt));
    say('别人勾别人：我不停格，只有一朵火花和小小声', r.by.pulled && !(r.by.stop > 0) && r.by.snd.length === 1 && r.by.snd[0] < 0.5 && r.by.spark === 1, JSON.stringify(r.by));
    say('我打倒人：停格、大火花、红圈', r.ko.out && r.ko.stop > 0.05 && r.ko.spark >= 1 && r.ko.ring, JSON.stringify(r.ko));
    await X(c, () => { performance.now = window.__pn; window.__pn = null; });
  }
  if (part('lat')) { // 真的触控：手指碰到「打」到这一拳算出来（冷却开始）隔多久；放开「勾」到开始前摇隔多久
    for (const [w, h] of [[375, 667], [740, 360]]) {
      await c.page.setViewportSize({ width: w, height: h }); await start(c, { mode: 'ffa', map: 'plaza' }, 1); await go(c); await sleep(600);
      const T = await c.page.context().newCDPSession(c.page), box = q => X(c, q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q);
      await X(c, () => { const x = window.__party.x, g = x('gou'), GOU = x('GOU'); window.__lat = { p: [], h: [], t0: 0, k: '' }; for (const b of Object.values(g.bots)) { b.x = 1300; b.y = 100; } setInterval(() => { for (const b of Object.values(g.bots)) { b.think = 99; b.tgt = null; b.wp = null; b.hcd = b.pcd = b.fcd = 99; } }, 30);
        window.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#gouP')) { window.__lat.t0 = performance.now(); window.__lat.k = 'p'; } }, true); window.addEventListener('pointerup', e => { if (window.__lat.k === 'hd') { window.__lat.t0 = performance.now(); window.__lat.k = 'h'; } }, true);
        const arm = () => { const m = g.me; let pc = m.pcd, wd = m.wind; Object.defineProperty(m, 'pcd', { configurable: true, get: () => pc, set: v => { if (v > pc && window.__lat.k === 'p') { window.__lat.p.push(performance.now() - window.__lat.t0); window.__lat.k = ''; } pc = v; } }); Object.defineProperty(m, 'wind', { configurable: true, get: () => wd, set: v => { if (v && !wd && window.__lat.k === 'h') { window.__lat.h.push(performance.now() - window.__lat.t0); window.__lat.k = ''; } wd = v; } }); }; arm(); window.__rearm = () => { const m = g.me; m.pcd = 0; m.hcd = 0; m.stun = 0; m.hp = 100; }; });
      const P = await box('#gouP'), H = await box('#gouH');
      for (let i = 0; i < 24; i++) { await X(c, () => window.__rearm()); await sleep(40 + (i * 7) % 23); await T.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: P[0], y: P[1], id: 1 }] }); await sleep(30); await T.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(120); }
      for (let i = 0; i < 12; i++) { await X(c, () => window.__rearm()); await sleep(40 + (i * 7) % 23); await T.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: H[0], y: H[1], id: 1 }] }); await sleep(90); await X(c, () => { window.__lat.k = 'hd'; }); await T.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(700); }
      const L = await X(c, () => window.__lat), med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(1) : -1; }, mx = a => (a.length ? +Math.max(...a).toFixed(1) : -1);
      console.log(`LAT ${w}x${h} | 打：按下去 → 出拳 中间 ${med(L.p)} 毫秒 最慢 ${mx(L.p)}（${L.p.length} 次）| 勾：放手 → 开始前摇 中间 ${med(L.h)} 毫秒 最慢 ${mx(L.h)}（${L.h.length} 次）`);
      say(`${w}x${h}: 打 24 次都有反应、中间不超过两格（34 毫秒）；勾放手马上前摇（不超过 5 毫秒）`, L.p.length === 24 && med(L.p) <= 34 && L.h.length === 12 && med(L.h) <= 5, JSON.stringify([L.p.length, med(L.p), L.h.length, med(L.h)]));
    }
  }
  const errs = await done([c]); console.log(bad ? 'BAD ' + bad : 'ALL OK', '| ERRORS', JSON.stringify(errs)); if (bad || errs.length) process.exit(1);
})().catch(e => { console.error('ERR', String(e.stack || e).slice(0, 800)); process.exit(1); });
