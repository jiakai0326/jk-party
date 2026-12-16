const { boot, client, sleep, done } = require('./lib');
(async () => {
  await boot({ lat: 30 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('阿强', { room: code }); await sleep(700);
  // 出题器：每个难度出 60 题，每题一定只有一种排法
  const r = await h.ev(() => { const P = window.__party, chLevel = P.x('chLevel'), chCount = P.x('chCount'), out = {};
    for (let e = 1; e <= 8; e++) { let bad = 0, nc = 0, ms = 0, types = {}, mx = 0; for (let i = 0; i < 60; i++) { const g = { ids: ['a', 'b', 'c'], lvl: e, hard: 0 }; const t0 = performance.now(); chLevel(g); const dt = performance.now() - t0; ms += dt; mx = Math.max(mx, dt); const cl = Object.values(g.cl).flat(); nc += cl.length; cl.forEach(c => (types[c.t] = (types[c.t] || 0) + 1)); if (chCount(g.code, cl, 3) !== 1) bad++; const pos = Object.fromEntries(g.code.map((s, i) => [s, i])); if (!cl.every(c => P.x('CH_CL')[c.t].ok(pos, c, g.code.length))) bad += 100; }
      out[e] = { n: P.x('chN')(e), notUnique: bad, avgClues: +(nc / 60).toFixed(1), avgMs: +(ms / 60).toFixed(1), maxMs: Math.round(mx), types: Object.entries(types).map(([k, v]) => k + v).join(' ') }; } return out; });
  for (const [e, v] of Object.entries(r)) console.log('lvl', e, JSON.stringify(v));
  // 烧脑模式玩一关
  await h.click('[data-game=chain]', 400); await h.click('[data-opt="chain:hard:1"]', 500); await h.click('#start', 600); await h.click('#rdyGo', 2200);
  const all = [h, a, b]; for (const c of all) c.id = await c.ev(() => window.__party.me.id);
  let g = (await h.st()).g; console.log('hard start: eff', g.lvl + 2, 'n', g.code.length, 'clues', Object.values(g.cl).map(x => x.length));
  for (const c of all) await c.shot('ch_' + all.indexOf(c));
  for (let i = 0; i < g.code.length; i++) { const c = all.find(x => x.id === g.own[i]); await c.page.dispatchEvent(`[data-chk="${g.code[i]}"]`, 'pointerdown'); await sleep(400); }
  g = (await h.st()).g; console.log('after correct order:', g.ph); await h.click('#chNext', 1500); g = (await h.st()).g; console.log('next lvl', g.lvl, 'n', g.code.length, 'held by others', Object.entries(g.cl).some(([id, cs]) => cs.some(c => g.own[g.code.indexOf(c.s)] !== id)));
  for (let k = 0; k < 2; k++) { g = (await h.st()).g; if (g.ph !== 'run') break; await h.click('#chNext', 100).catch(() => {}); }
  await a.shot('ch_l2');
  console.log('ERRORS', await done(all));
})();
