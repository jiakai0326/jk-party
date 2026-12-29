const { boot, client, sleep } = require('./lib');
(async () => {
  await boot({ lat: 10, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const a = await client('家凯'); const n = +(process.argv[2] || 6);
  for (const q of ['low', 'medium', 'high']) {
    await a.ev(q => { window.__wkQ = q; window.__bmpKeep3d = 1; }, q); if (q === 'low') for (let i = 0; i < n - 1; i++) await a.click('#bot', 250);
    await a.ev(() => window.__party.lobby.pickGame('sumo')); await sleep(300); await a.ev(() => window.__party.lobby.start()); for (let i = 0; i < 60; i++) { await sleep(500); if (await a.ev(() => window.__party.x('!!(su && su.r3 && !gfxWait(su.r3) && su.w.el > 1) ? 1 : 0'))) break; } await sleep(2500);
    const r = await a.ev(() => { const S = window.__party.x('su.r3.scene'), R = window.__party.x('su.r3.renderer'), M = {}; let all = 0; S.traverseVisible(o => { if (!o.isMesh) return; const g = o.geometry, k = (g.index ? g.index.count : g.attributes.position.count), dr = g.drawRange, c = Math.min(k, isFinite(dr.count) ? dr.count : k) / 3, n = (o.isInstancedMesh ? o.count : 1), nm = (o.isSkinnedMesh ? 'SKIN ' : o.isInstancedMesh ? 'INST ' : '') + (o.name || '') + ' ' + (o.parent && (o.parent.name || '')) + ' ' + g.type + ' ' + Math.round(c) + 'x'; M[nm] = M[nm] || [0, 0, 0, 0]; M[nm][0] += c * n; M[nm][1] += n; M[nm][2]++; if (o.castShadow) M[nm][3] = 1; all += c * n; }); return { all: Math.round(all), info: R.info.render.triangles, calls: R.info.render.calls, sh: R.shadowMap.enabled, top: Object.entries(M).sort((x, y) => y[1][0] - x[1][0]).slice(0, 14).map(([k, v]) => k + ' = ' + v.map(Math.round).join('/')) }; });
    console.log('PARTS', q, r.all, 'info', r.info, r.calls, 'shadow', r.sh); for (const t of r.top) console.log('PARTS  ', q, t); await a.ev(() => window.__party.lobby.toLobby()); await sleep(800);
  } process.exit(0);
})().catch(e => { console.log('PARTS crash', e.message); process.exit(1); });
