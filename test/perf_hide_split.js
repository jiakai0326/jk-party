// 躲猫猫的三角形花在哪里：node test/perf_hide_split.js <house|market>   （每一类先藏起来再画，差多少就是它的）
const { boot, client, sleep, done } = require('./lib');
(async () => {
  const MAP = process.argv[2] || 'house'; await boot({ lat: 5 }); const c = await client('Jia'); await c.page.setViewportSize({ width: 390, height: 760 });
  await c.ev(() => window.__party.lobby.pickGame('hide')); await sleep(400); await c.ev(m => { Object.assign(window.__party.GAMES.hide.defaults, { map: m, n: 2, T: 150, fill: 8, diff: 1 }); window.__party.lobby.start(); }, MAP);
  for (let i = 0; i < 200 && !(await c.ev(() => { const h = window.__party.x('hid'); return !!(h && h.r3 && h.r3.world && h.pk); })); i++) await sleep(100); await sleep(4000);
  for (const q of ['high', 'medium', 'low']) { await c.ev(q => { window.__wkQ = q; }, q); await sleep(2500);
    console.log(MAP, q, JSON.stringify(await c.ev(() => { const h = window.__party.x('hid'), r = h.r3, R = r.renderer, I = R.info.render, by = {}, N = o => { let p = o; while (p && p.parent && p.parent !== r.scene) p = p.parent; return (p === r.set ? 'props' : (p && p.name) || (p && p.type) || '?') + '/' + (o.name || o.type); }; const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(r.cam.projectionMatrix, r.cam.matrixWorldInverse));
      r.scene.traverseVisible(o => { if (!o.isMesh && !o.isSprite && !o.isPoints) return; if (o.frustumCulled && !fr.intersectsObject(o)) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1), d = Math.min(n, isFinite(g.drawRange.count) ? g.drawRange.count / 3 : 1e12) * (Array.isArray(o.material) ? 1 : 1), k = N(o); by[k] = by[k] || [0, 0]; by[k][0]++; by[k][1] += Math.round(d); });
      return { calls: I.calls, tris: I.triangles, K: r.K, q: r.world.q, tri: r.world.Q.tri, by: Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 16).map(([k, v]) => k + ' ' + v.join('x')) }; }))); }
  console.log('ERRORS', await done([]));
})().catch(e => { console.error(e); process.exit(1); });
