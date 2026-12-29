// 漂移小车、布丁大闯关、孤岛狙击拍照：node test/shot_race.js kart|rush|snipe [old]（old = 线上那份 index.html）。只在 GitHub 跑
const path = require('path'), K = process.argv[2] || 'kart', W = process.argv[3] === 'old' ? 'old' : 'new'; process.env.HTML = path.join(__dirname, '..', W === 'old' ? 'index.html' : 'party.html');
const { boot, client, sleep, done } = require('./lib'), VAR = { kart: 'kat', rush: 'ob', snipe: 'zj' };
(async () => {
  await boot({ lat: 5 }); const c = await client('阿明', { init: 'window.__obBots = 1' }), X = (f, a) => c.ev(f, a); let n = 0;
  const P = async t => { for (const [w, h, s] of [[390, 760, 'p'], [844, 390, 'l']]) { await c.page.setViewportSize({ width: w, height: h }); await sleep(900); await c.shot(`race_${K}_${String(n).padStart(2, '0')}_${t}_${s}_${W}`); } await c.page.setViewportSize({ width: 390, height: 760 }); n++; await sleep(500); };
  const until = async (f, a) => { for (let i = 0; i < 300 && !(await X(f, a)); i++) await sleep(100); };
  await X(() => window.__party.x('cmLoad3')()); await X(() => { const P = window.__party; P.x('KAT').SLOW = P.x('OB').SLOW = P.x('ZJ').SLOW = 9; });
  const start = async o => { await X(([k, o]) => window.__party.save(st => { st.opts = st.opts || {}; st.opts[k] = { ...(st.opts[k] || {}), ...o }; }), [K, o]); await X(k => window.__party.lobby.pickGame(k), K); await sleep(300); await X(() => window.__party.lobby.start()); await until(v => { const h = window.__party.x(v); return !!(h && h.r3); }, VAR[K]); await sleep(1500); };
  if (K === 'kart') {
    const near = () => X(() => { const k = window.__party.x('kat'), P = window.__party, B = Object.values(k.bots); k.autoMe = 1; B.forEach((b, i) => { P.x('katPut')(b, k.me.i + 3 + i * 2, [-3.5, 3, -1, 4, 0][i % 5], 22); b.inv = b.sp = 0; }); });
    for (const trk of [0, 1, 3]) {
      await start({ trk, laps: 3, fill: 6 }); if (!trk) await P('count'); await X(() => { const k = window.__party.x('kat'); if (k.tOff < 4) k.tOff = 4.05; k.autoMe = 1; }); await sleep(2500); await near(); await sleep(500); await P('pack' + trk);
      if (trk) { await X(() => window.__party.lobby.toLobby()); await sleep(600); continue; }
      await near(); await X(() => { const P = window.__party, k = P.x('kat'), B = Object.values(k.bots); k.botsOff = 1; B[0].sp = 9; B[1].sn = 9; B[2].sh = 9; B[3].bo = 9; P.x('katSaw')({ id: P.me.id, k: 'snail', by: B[1].id }); }); await sleep(200); await P('hit');
      await X(() => { const P = window.__party, k = P.x('kat'); k.botsOff = 0; k.me.it = 'rocket'; k.me.sp = 0; P.x('katUse')(k.me); }); await sleep(300); await P('rocket');
      await X(() => { const k = window.__party.x('kat'), m = k.me; m.tot = k.T.N * 3 - 6; m.lapN = 2; for (const b of Object.values(k.bots)) { b.tot = k.T.N * 2.5; b.lapN = 2; } }); await sleep(3500); await P('fin'); await until(() => window.__party.state().g.ph === 'over'); await sleep(1500); await P('end'); await X(() => window.__party.lobby.toLobby()); await sleep(600);
    }
  }
  if (K === 'rush') {
    const live = async s => { await X(s => { const o = window.__party.x('ob'), P = window.__party, e = P.x('obEl')(P.state().g); o.tOff += s - e; }, s); await sleep(700); }, near = (f) => X(f => { const P = window.__party, o = P.x('ob'), m = o.me; Object.values(o.bots).forEach((b, i) => { b.x = m.x + ((i % 4) - 1.5) * 1.7; b.z = m.z - 1.6 - Math.floor(i / 4) * 1.8; b.y = m.y + 0.1; b.st = b.dv = b.fall = 0; b.out = 0; }); if (f) o.botsOff = 1; }, f);
    for (const [i, k] of ['spin', 'climb', 'floor', 'tilt', 'ball'].entries()) {
      await X(k => { window.__obKinds = k === 'ball' ? ['ball', 'spin', 'floor'] : [k, 'floor', 'tilt']; const O = window.__party.x('OB'); O.SLOW = 9; O.CD1 = 14; O.RACE_T = O.SURV_T = O.BALL_T = 900; }, k);
      await start({ fill: 8, lv: 'mid' }); await sleep(2500);
      if (!i) { await X(() => { const o = window.__party.x('ob'); if (o.stp) return; o.jq = 1; }); await sleep(1500); await P('dance'); }
      await live(1.5); if (k === 'spin' || k === 'climb') await sleep(1500); await near(0); await sleep(250); await P(k);
      if (k === 'spin') { await near(1); await X(() => { const P = window.__party, o = P.x('ob'), g = P.state().g, m = o.me, B = Object.values(o.bots); const w = B[7 % B.length] || B[0]; Object.assign(B[0], { x: m.x, z: m.z - 1.2, st: 0 }); B[1].st = 9; B[2].dv = 9; B[3].fin = 1; P.x('OB').TF = 6000; P.x('obTom')({ t: 'obr', r: 1, by: w.id, to: P.me.id, x: m.x, y: m.y, z: m.z }); o.foe = B[0].id; P.x('obSay')('😡 电脑 1 撞飞你！报仇去', 9000, 9); }); await sleep(300); await P('fun'); await X(() => { window.__party.x('OB').TF = 1050; });
        await X(() => window.__party.save(st => { const g = st.g; g.ph = 'over'; g.rank = g.ids.slice(); g.win = g.rank[0]; g.fun = window.__party.x('obFunL')(g, g.rank); })); await sleep(1300); await c.page.setViewportSize({ width: 390, height: 760 }); await c.shot('race_rush_03_pod_p_' + W); await sleep(2600); n = 4; await P('end'); }
      await X(() => window.__party.lobby.toLobby()); await sleep(700);
    }
  }
  if (K === 'snipe') {
    // 把几个人摆在我前面；a = 每个人的样子
    const near = a => X(a => { const P = window.__party, z = P.x('zj'), m = z.me, G = P.state().g, free = P.x('zjFreeAt'); z.botsOff = 1; let ok = null; for (let k = 0; k < 4000 && !ok; k++) { const x = (Math.random() - 0.5) * 120, q = (Math.random() - 0.5) * 120, w = Math.random() * 6.28, f = [-Math.sin(w), -Math.cos(w)], L = []; if (!free(x, q, 1)) continue; for (let i = 0; i < 5; i++) { const s = (i - 2) * 1.5, d = 5.2 + (i % 2) * 1.6; L.push([x + f[0] * d + Math.cos(w) * s, q + f[1] * d - Math.sin(w) * s]); } if (L.every(p => free(p[0], p[1], 0.5) && P.x('zjLOS')({ x, z: q }, { x: p[0], z: p[1] }))) ok = [x, q, w, L]; } if (!ok) return 0; Object.assign(m, { x: ok[0], z: ok[1], y: 0, yaw: ok[2], pitch: -0.06, scoped: false }); G.ids.filter(i => i !== P.me.id).forEach((id, i) => { const b = P.x('zjOf')(id), p = ok[3][i]; if (!b || !p) return; Object.assign(b, { x: p[0], z: p[1], y: 0, yaw: ok[2] + Math.PI + (i - 2) * 0.12, pitch: 0, c: 0, mv: 0, scoped: false, frz: 1, rev: 0 }, (a || [])[i] || {}); }); return 1; }, a);
    const T0 = s => X(s => { const P = window.__party, z = P.x('zj'); z.tOff += s - P.x('zjEl')(P.state().g); }, s), over = '#zjCv';
    await X(() => { const Z = window.__party.x('ZJ'); if (Z.CD1 < 14) Z.CD1 = 14; Z.R_TIME = 900; });
    await start({ kind: 'br', best: 3, fill: 6, mode: 'ffa' }); await sleep(1500); await X(() => { window.__party.x('zj').botsOff = 1; }); await T0(-1.2); await sleep(500); await P('count');
    await T0(9); await near([{ rl: 9 }, { scoped: true }, {}, { mv: 1 }, { c: 1 }]); await sleep(900); await near([{ rl: 9 }, { scoped: true }, {}, { mv: 1 }, { c: 1 }]); await sleep(500); await P('pack');
    if (W === 'new') await X(() => { const P = window.__party, z = P.x('zj'), B = Object.keys(z.bots), n = performance.now(); z.foe = B[1]; P.x('zjOf')(B[0]).hT = n + 9000; P.x('zjOf')(B[2]).smT = n + 9000; z.ckT[B[2]] = n + 9000; P.x('zjOf')(B[3]).scT = n + 9000; z.hitD = { a: z.me.yaw + 1.2, t: n + 9000 }; P.x('zjSay')('😡 电脑 2 从左边打你！', 9000, 9); }); await sleep(300); await P('faces');
    await X(() => { const P = window.__party, z = P.x('zj'); if (z.note) z.note = null; const id = Object.keys(z.bots)[1]; z.me.sc = 0; P.x('zjScope')(true); P.x('zjAimAt')(id, false); }); await sleep(500); await P('scope'); await X(() => window.__party.x('zjScope')(false));
    if (W === 'new') { await X(() => { const P = window.__party, z = P.x('zj'), it = z.items.find(q => q.at), free = P.x('zjFreeAt'); for (let k = 0; k < 900; k++) { const a = Math.random() * 6.28, x = it.x + Math.cos(a) * 13, q = it.z + Math.sin(a) * 13; if (free(x, q, 1) && P.x('zjLOS')({ x, z: q }, { x: it.x, z: it.z })) { Object.assign(z.me, { x, z: q, y: 0, yaw: Math.atan2(-(it.x - x), -(it.z - q)), pitch: 0.28 }); break; } } }); await T0(await X(() => window.__party.x('ZJ').DROP + 3.4)); await sleep(700); await P('drop');
      await X(() => { const P = window.__party, z = P.x('zj'), k = P.x('zjDuck')(P.state().g, P.x('zjEl')(P.state().g)), a = Math.atan2(k.z, k.x); Object.assign(z.me, { x: Math.cos(a) * (z.E - 2), z: Math.sin(a) * (z.E - 2), y: 0, yaw: Math.atan2(-(k.x - Math.cos(a) * (z.E - 2)), -(k.z - Math.sin(a) * (z.E - 2))), pitch: 0.02 }); P.x('zjFire')(); }); await sleep(250); await P('duck'); }
    await near([{ mv: 1 }, { scoped: true }, {}, {}, {}]); await X(() => { const P = window.__party, z = P.x('zj'), G = P.state().g, B = Object.keys(z.bots); z.st && (z.ckN = 0); P.x('zjDamage')(G, B[1], P.me.id, 1, 33); }); await sleep(3600); if (W === 'new') await X(() => { window.__party.x('zjThrowChk')(); }); await sleep(300); await P('dead');
    await X(() => { const P = window.__party, z = P.x('zj'), G = P.state().g, B = Object.keys(z.bots); P.x('ZJ').CDN = 40; B.slice(2).forEach(b => P.x('zjDamage')(G, B[1], b, 0, 20, 999)); P.x('zjDamage')(G, B[1], B[0], 1, 60); }); await sleep(700); await T0(-5); await sleep(400); await P('card');
    await X(() => window.__party.save(st => { const g = st.g; g.wins = { [g.ids[0]]: 2 }; if (window.__party.x('zj').st) g.fun = window.__party.x('zjFunL')(g); g.rank = g.ids.slice(); g.win = g.rank[0]; g.ph = 'over'; })); await sleep(4200); await P('end');
    await X(() => window.__party.lobby.toLobby()); await sleep(600); await start({ kind: 'duel', foe: 2 }); await X(() => { window.__party.x('zj').botsOff = 1; }); await T0(9); await near([{ scoped: true }, { mv: 1 }]); await sleep(700); await P('duel');
  }
  console.log('ERRORS', JSON.stringify(await done([c])));
})().catch(e => { console.error('ERR', e); process.exit(1); });
