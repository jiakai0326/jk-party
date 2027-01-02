// 🎬 勾勾乐平常每一下的手感：停在每个时间点拍下来，拼成一条看（不是测试，是给人看的）。
// GPU=1 node test/feel_strip.js [land] [scn=hook|hurt|punch|ko] [mode=duel|ffa] [map=my|plaza|forest|canyon] [vs=0,1] [2d] [tag=名字] → shots/feel_*.png
// scn：hook = 我勾电脑再打一下；hurt = 电脑勾我再打我；punch = 我空手打两下；ko = 我把电脑打倒（不是整场最后一下）
const { boot, client, sleep, done } = require('./lib'); const path = require('path');
const A = process.argv.slice(2), arg = (k, d) => { const a = A.find(x => x.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d; };
const land = A.includes('land'), d2 = A.includes('2d'), scn = arg('scn', 'hook'), mode = arg('mode', 'duel'), map = arg('map', 'my'), vs = arg('vs', '0,1').split(',').map(Number), tag = arg('tag', '');
const TM = { hook: [0.08, 0.2, 0.3, 0.42, 0.52, 0.58, 0.62, 0.68, 0.76, 0.86, 0.98, 1.06, 1.1, 1.16, 1.26, 1.5], hurt: [0.08, 0.2, 0.3, 0.42, 0.52, 0.58, 0.62, 0.68, 0.76, 0.86, 0.98, 1.06, 1.1, 1.16, 1.26, 1.5], punch: [0.02, 0.05, 0.08, 0.12, 0.16, 0.22, 0.3, 0.45], ko: [0.02, 0.06, 0.1, 0.16, 0.24, 0.34, 0.5, 0.7, 0.95, 1.3, 1.7, 2.1] }[scn];
(async () => {
  await boot({ lat: 5 }); const c = await client('家凯'), until = async f => { for (let i = 0; i < 400; i++) { if (await f()) return; await sleep(60); } throw Error('slow ' + f); };
  await c.page.setViewportSize(land ? { width: 740, height: 360 } : { width: 375, height: 667 });
  if (d2) await c.ev(() => { window.THREE = undefined; });
  await c.ev(([mode, map]) => window.__party.save(st => { st.game = 'hook'; st.opts.hook = mode === 'duel' ? { mode: 'duel', fmt: 'ko', fill: true, map } : { mode: 'ffa', map }; if (mode !== 'duel') for (let i = 0; i < 2; i++) st.players.push({ id: 'botf' + i, name: '电脑 ' + (i + 1), chips: 100, bot: true }); }), [mode, map]); await sleep(400);
  await c.ev(() => { const G = window.__party.x('GOU'); G.R_TIME = 900; G.SLOW = 1e9; G.IT_FIRST = G.EG_FIRST = 1e9; window.__party.lobby.start(); });
  await until(() => c.ev(() => window.__party.state().g && window.__party.state().g.ph === 'pick'));
  await c.ev(vs => { const M = window.__party.x('CHX').filter(d => d.main).map(d => d.k), me = window.__party.me.id; return window.__party.save(st => { let i = 0; st.players.forEach(p => { p.ch = p.id === me ? M[vs[0]] : M[(vs[1] + i++) % M.length]; }); }); }, vs); await sleep(300);
  await until(() => c.has('[data-gouhero="tie"]')); if (d2) await c.ev(() => { window.__party.x('gou').no3d = 1; });
  await c.ev(() => window.__party.x('gouPickHero')('tie')); await until(() => c.ev(() => window.__party.x('gouG')().ph === 'play' && (window.__party.x('gou').no3d || !!window.__party.x('gou').r3)));
  await until(() => c.ev(() => window.__party.x('gouEl')(window.__party.x('gouG')()) > 0.6)); await sleep(500);
  // 摆好位置，时钟换成假的
  await c.ev(([scn]) => { const x = window.__party.x, g = x('gou'), G = x('gouG')(), me = window.__party.me.id, foe = G.duel ? x('gouOpp')(G, me) : Object.keys(g.bots)[0], rm = (G.duel && x('gouRoom')(G, me)) || [0, 0, 1400, 1100], cx = (rm[0] + rm[2]) / 2, cy = (rm[1] + rm[3]) / 2, near = scn === 'punch' || scn === 'ko';
    cancelAnimationFrame(g.raf); window.__t = performance.now(); performance.now = () => window.__t; window.__foe = foe; window.__t0 = window.__t; g.last = window.__t - 16.7;
    const hold = () => { for (const id of Object.keys(g.bots)) { const b = g.bots[id]; b.think = 99; b.tgt = null; if (id !== foe || scn !== 'hurt') { b.hcd = 99; b.pcd = 99; } b.fcd = 99; b.inv = 0; if (id !== foe) { b.x = cx + 40; b.y = rm[1] + 70; } } }; window.__hold = hold;
    Object.assign(g.me, { x: cx - (near ? 38 : 190), y: cy + 60, face: 0, inv: 0, hp: 100, stun: 0, pull: null, hcd: 0, pcd: 0, fcd: 0, wind: null }); Object.assign(g.bots[foe], { x: cx + (near ? 38 : 190), y: cy + 60, face: Math.PI, hp: scn === 'ko' ? 8 : 100, stun: 0, pull: null }); g.cam = null; g.pan.x = g.pan.y = 0; hold();
    const f = x('gouFrame'); for (let i = 0; i < 30; i++) { window.__t += 16.7; hold(); f(); cancelAnimationFrame(g.raf); } window.__t0 = window.__t;
    window.__ev = scn === 'hook' ? [[0, () => { x('gouAimStart')('test', null, 'h'); g.aim.a = 0; g.aim.drag = 1; x('gouFire')(); }], [1.0, () => { g.hitQ = 1; }]]
      : scn === 'hurt' ? [[0, () => { const b = g.bots[foe]; x('gouWind')(b, Math.PI); }], [1.0, () => { const b = g.bots[foe]; b.pcd = 0; x('gouPunch')(b, foe, G); }]]
      : [[0, () => { g.hitQ = 1; }]];
  }, [scn]);
  const out = []; let cur = 0; const box = await c.page.locator('#gouCv').boundingBox();
  for (const t of TM) { await c.ev(([a, b, scn]) => { const x = window.__party.x, g = x('gou'), G = x('gouG')(), f = x('gouFrame'), foe = window.__foe, step = q => { for (const e of window.__ev) if (!e[2] && q >= e[0]) { e[2] = 1; e[1](); } window.__t = window.__t0 + q * 1000; window.__hold(); if (scn === 'hurt') { const bb = g.bots[foe]; if (bb.wind) x('gouWindStep')(bb, foe, 1 / 60); } f(); cancelAnimationFrame(g.raf); }; for (let q = a + 1 / 60; q < b - 1e-6; q += 1 / 60) step(q); step(b); }, [cur, t, scn]); cur = t; out.push((await c.page.screenshot({ clip: box })).toString('base64')); }
  const cols = land ? 4 : 8, w = land ? 480 : 250; const pg = await c.page.context().newPage(); await pg.setViewportSize({ width: cols * w, height: 600 });
  await pg.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},${w}px)">${out.map((b, i) => `<div style="position:relative"><img src="data:image/png;base64,${b}" style="width:100%;display:block"><b style="position:absolute;left:4px;bottom:2px;color:#0f0;font:14px sans-serif;text-shadow:0 0 3px #000">${TM[i]}</b></div>`).join('')}</body>`); await sleep(300);
  const n = ['feel', scn, land ? 'land' : 'port', mode, map, d2 ? '2d' : '', 'm' + vs.join(''), tag].filter(Boolean).join('_'); await pg.screenshot({ path: path.join(__dirname, '..', 'shots', n + '.png'), fullPage: true });
  console.log(n, 'ERRORS', JSON.stringify(await done([])));
})().catch(e => { console.error('ERR', String(e.stack || e).slice(0, 700)); process.exit(1); });
