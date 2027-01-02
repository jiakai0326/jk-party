// 📸 勾勾乐：每个画面拍一张给人看（选人、倒数、打到一半、出钩、勾中、被勾、打倒、换局、单挑赛、成绩卡；直的横的都拍）。只看图，检查只有「没有报错」。
// node test/t_hook_shot.js [ffa | hit | duel | end | team | land]   → shots/hk_*.png。不放进 release.txt
const { boot, client, sleep, done } = require('./lib'), PART = process.argv[2] || 'ffa';
const PORT = { width: 390, height: 760 }, LAND = { width: 844, height: 390 };
(async () => {
  await boot({ lat: 5 }); const c = await client('家凯'), X = (f, a) => c.ev(f, a), shot = n => c.shot('hk_' + PART + '_' + n);
  const until = async (f, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return; await sleep(50); } throw Error('slow ' + f); };
  const both = async n => { await c.page.setViewportSize(PORT); await sleep(500); await step(3); await shot(n + '_p'); await c.page.setViewportSize(LAND); await sleep(500); await step(3); await shot(n + '_l'); await c.page.setViewportSize(PORT); await sleep(300); };
  let frozen = false; const step = async (n = 1) => { if (frozen) await X(n => { for (let i = 0; i < n; i++) window.__step(); }, n); };
  const start = async (opt, bots) => {
    await X(([opt, bots]) => window.__party.save(st => { st.game = 'hook'; st.opts.hook = opt; for (let i = 0; i < bots; i++) st.players.push({ id: 'botf' + i, name: ['电脑 1', '小美', '电脑 3', '阿明', '电脑 5'][i], chips: 100, bot: true }); }), [opt, bots]); await sleep(400);
    await X(() => { const G = window.__party.x('GOU'); G.SLOW = 1e9; window.__party.lobby.start(); }); await until(() => X(() => { const g = window.__party.state().g; return g && g.ph === 'pick'; })); await until(() => X(() => !!window.__party.x('gou').r3 && !window.__party.x('gou').r3.wait)); await sleep(2500); };
  const go = async () => { await X(() => window.__party.x('gouPickHero')('tie')); await until(() => X(() => window.__party.x('gouG')().ph === 'play')); };
  const el = v => until(() => X(v => window.__party.x('gouEl')(window.__party.x('gouG')()) > v, v));
  const freeze = async () => { frozen = true; await X(() => { const x = window.__party.x, g = x('gou'); cancelAnimationFrame(g.raf); const P = performance.now(); window.__t = P; performance.now = () => window.__t; window.__step = () => { window.__t += 16.7; if (window.__hold) window.__hold(); x('gouFrame')(); cancelAnimationFrame(g.raf); }; }); };
  if (PART === 'ffa' || PART === 'team') {
    await start(PART === 'ffa' ? { mode: 'ffa', map: 'klcc' } : { mode: 'team', map: 'forest' }, 5); await both('1pick'); await go(); await sleep(900); await shot('2count_p'); await c.page.setViewportSize(LAND); await sleep(700); await shot('2count_l'); await c.page.setViewportSize(PORT);
    await el(1.5); await X(() => { const g = window.__party.x('gou'); setInterval(() => { if (g.me && !window.__nohp) g.me.hp = Math.max(60, g.me.hp); }, 50); }); for (const [i, t] of [5, 9, 13, 17, 22].entries()) { await el(t); await shot('3play' + i + '_p'); } await c.page.setViewportSize(LAND); for (const [i, t] of [27, 31].entries()) { await el(t); await shot('3play' + i + '_l'); } await c.page.setViewportSize(PORT);
    await X(() => { window.__nohp = 1; const g = window.__party.x('gou'); g.me.lastBy = 'botf0'; g.me.lastK = 'h'; g.me.hp = 0; }); await sleep(900); await shot('4dead_p'); await sleep(2000); await shot('4dead2_p'); const rd = await X(() => window.__party.x('gouG')().round); await until(() => X(r => window.__party.x('gouG')().round !== r || window.__party.x('gouG')().ph === 'over', rd), 90000); await sleep(500); await shot('5break_p'); await c.page.setViewportSize(LAND); await sleep(500); await shot('5break_l');
  } else if (PART === 'hit' || PART === 'land') {
    await start({ mode: 'ffa', map: 'plaza' }, 2); await go(); await el(0.5); if (PART === 'land') { await c.page.setViewportSize(LAND); await sleep(600); } await freeze();
    const seq = async (name, setup, evs, times) => { await X(([s]) => { const x = window.__party.x, g = x('gou'), b = g.bots.botf0, o = g.bots.botf1; window.__hold = () => { for (const q of [b, o]) { q.think = 99; q.tgt = null; q.wp = null; q.hcd = q.pcd = q.fcd = 99; } }; g.itT = g.egT = 1e9; Object.assign(g.me, { x: 480, y: 480, face: 0, inv: 0, hp: 100, stun: 0, pull: null, hcd: 0, pcd: 0, fcd: 0, wind: null, punch: 0, hitT: 0 }); Object.assign(b, { x: 850, y: 480, face: Math.PI, inv: 0, hp: 100, stun: 0, pull: null, punch: 0, hitT: 0, wind: null }); Object.assign(o, { x: 700, y: 760, inv: 0, hp: 100 }); g.cam = null; g.fx = []; g.hooks = []; g.shk = g.red = g.stop = 0; new Function('g', 'b', 'o', 'x', s)(g, b, o, x); for (let i = 0; i < 40; i++) window.__step(); }, [setup]);
      let f = 0; const E = evs.map(e => [Math.round(e[0] * 60), e[1]]); for (const t of times) { const to = Math.round(t * 60); while (f <= to) { for (const e of E) if (e[0] === f) await X(s => { const x = window.__party.x, g = x('gou'); new Function('g', 'b', 'o', 'x', s)(g, g.bots.botf0, g.bots.botf1, x); }, e[1]); await step(1); f++; } await shot(name + '_' + String(Math.round(t * 100)).padStart(3, '0')); } };
    const FIRE = a => `x('gouAimStart')('test', null, 'h'); g.aim.a = ${a}; g.aim.drag = 1; x('gouFire')();`;
    await seq('aim', '', [[0, `x('gouAimStart')('test', null, 'h'); g.aim.a = 0; g.aim.drag = 1;`]], [0.3]); await X(() => { window.__party.x('gou').aim = null; });
    await seq('hook', '', [[0, FIRE(0)], [1.0, 'g.hitQ = 1;']], [0.1, 0.3, 0.45, 0.52, 0.58, 0.66, 0.76, 0.9, 1.05, 1.15, 1.3]);
    await seq('miss', 'b.y = 545;', [[0, FIRE(0)]], [0.45, 0.6, 0.7, 0.85]);
    await seq('hurt', '', [[0, `x('gouWind')(b, Math.PI);`]], [0.1, 0.3, 0.5, 0.58, 0.7, 0.9]);
    await seq('ko', 'b.x = 560; b.hp = 8;', [[0, 'g.hitQ = 1;']], [0.06, 0.15, 0.3, 0.6, 1.1]);
  } else if (PART === 'duel') {
    await X(() => { window.__party.x('GOU').R_TIME = 40; }); await start({ mode: 'duel', fmt: 'ko', fill: true, map: 'my' }, 0); await both('1pick'); await go(); await sleep(900); await shot('2count_p'); await el(3); await shot('3play_p'); await c.page.setViewportSize(LAND); await el(6); await shot('3play_l'); await c.page.setViewportSize(PORT);
    await X(() => { const x = window.__party.x, G = x('gouG')(), g = x('gou'), f = x('gouOpp')(G, window.__party.me.id); g.bots[f].lastBy = window.__party.me.id; g.bots[f].lastK = 'p'; g.bots[f].hp = 0; }); await sleep(1500); await shot('4won_p'); await until(() => X(() => window.__party.x('gouG')().stage > 1 || window.__party.x('gouG')().ph === 'over'), 90000); await sleep(1200); await shot('5walk_p'); await c.page.setViewportSize(LAND); await sleep(400); await shot('5walk_l'); await c.page.setViewportSize(PORT); await el(3); await shot('6final_p');
  } else if (PART === 'end') {
    for (const [k, opt, n] of [['ffa', { mode: 'ffa', map: 'canyon' }, 5]]) { await start(opt, n); await both('1pick'); await go(); await el(2); await shot('2play_p');
      await X(() => window.__party.save(st => { const g = st.g, me = window.__party.me.id; g.wins = { [me]: 2, botf0: 1 }; g.ko = { [me]: 5, botf0: 3, botf1: 2 }; g.round = 4; })); await el(1); await shot('3r4_p');
      await X(() => { const x = window.__party.x, g = x('gou'), G = x('gouG')(), me = window.__party.me.id; Object.assign(g.me, { x: 480, y: 480, inv: 0, hp: 100 }); const L = Object.keys(g.bots); L.forEach((id, i) => { const b = g.bots[id]; b.inv = 0; if (i) { b.lastBy = me; b.lastK = 'p'; b.hp = 0; } else { b.x = 800; b.y = 480; b.hp = 20; b.hcd = 9; b.pcd = 9; b.think = 9; b.wp = null; b.tgt = null; } }); }); await sleep(1200);
      await X(() => { const x = window.__party.x, g = x('gou'), b = g.bots[Object.keys(g.bots)[0]]; b.x = g.me.x + 200; b.y = g.me.y; b.think = 9; b.inv = 0; b.hp = 20; b.wp = null; g.me.hcd = 0; x('gouAimStart')('test', null, 'h'); g.aim.a = 0; g.aim.drag = 1; x('gouFire')(); });
      for (let i = 0; i < 9; i++) { await sleep(350); await shot('4ko' + i + '_p'); } await until(() => X(() => window.__party.x('gouG')().ph === 'over'), 90000); await sleep(4500); await both('5card'); }
  }
  const e = await done([]); console.log(e.length ? 'FAIL 有报错' : 'ok   图拍好了，没有报错', 'ERRORS', JSON.stringify(e)); process.exit(e.length ? 1 : 0);
})().catch(e => { console.error('ERR', String(e.stack || e).slice(0, 700)); process.exit(1); });
