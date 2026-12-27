// 查 3 部手机抬沙发：谁慢、慢多久（只记录，不进 release）
const { boot, client, sleep, done } = require('./lib');
const X = (c, f, a) => c.ev(f, a);
const until = async (f, ms = 3000, step = 60) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const LOG = [], SUM = []; const log = s => { LOG.push(s); console.log(s); };
(async () => {
  await boot({ lat: 40 });
  for (let n = 0; n < 1; n++) {
    const p1 = await client('房主' + n), code = (await p1.st()).code, p2 = await client('小美' + n, { room: code }), p3 = await client('阿强' + n, { room: code }), P = [p1, p2, p3];
    await until(async () => (await p1.st()).players.length === 3, 9000);
    for (const c of P) await X(c, () => { window.__fr = []; window.__lt = []; window.__r3 = 0; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([e.startTime, e.duration]))).observe({ entryTypes: ['longtask'] }); } catch {} let l = performance.now(); const f = () => { const t = performance.now(), h = window.__party.x('mvr'), i = h && h.r3 && h.r3.renderer.info; if (i && !window.__r3) { window.__r3 = t; } if (i && !window.__pg && i.programs.length >= 10 && t - window.__r3 > 1) window.__pg = new Set(i.programs.map(q => q.id)); if (i && window.__pg && !window.__nw && i.programs.some(q => !window.__pg.has(q.id))) { const mt = []; h.r3.scene.traverse(o => [].concat(o.material || []).forEach(m => { const pr = h.r3.renderer.properties.get(m).currentProgram; if (pr && !window.__pg.has(pr.id)) mt.push(`${o.type}/${o.name || (o.parent && o.parent.name) || '-'}/${m.type}/${m.name || ''}/v${+o.visible}/id${pr.id}`); })); window.__nw = `ht${h.t.toFixed(2)} by${h.it.find(o => o.k === 'sofa').by.length} dust${h.fx.length} n${i.programs.length} ` + [...new Set(mt)].slice(0, 12).join(' , ') + ' ## ' + i.programs.filter(q => !window.__pg.has(q.id)).map(q => q.id + ':' + q.name + ':' + q.cacheKey.length + ':u' + q.usedTimes).join(' '); } window.__fr.push([Math.round(t), Math.round(t - l), i ? i.programs.length : -1, i ? i.memory.textures : 0, i ? i.memory.geometries : 0, h && h.mk3 ? 1 : 0]); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await X(p1, () => window.__party.lobby.pickGame('movers')); await sleep(250); await X(p1, () => window.__party.save(st => { st.opts = st.opts || {}; st.opts.movers = { lv: 1, fill: 1 }; })); await sleep(250); await X(p1, () => window.__party.lobby.start());
    const T0 = Date.now(), tick = c => X(c, () => { const h = window.__party.x('mvr'); return h ? h.t : -1; });
    for (const c of P) await until(async () => (await tick(c)) > 0, 25000);
    log(`run ${n}: all started after ${Date.now() - T0}ms`);
    const st = c => X(c, () => { const h = window.__party.x('mvr'), o = h.it.find(o => o.k === 'sofa'), now = performance.now(), F = window.__fr.filter(q => q[0] > now - 3000); return { by: o.by.length, r3: !!h.r3, mk: !!h.mk3, snAge: Math.round(now - (h.snAt || 0)), age: o.sAt ? Math.round(now - o.sAt) : -1, t: +h.t.toFixed(1), fps3: F.length, worst3: Math.max(0, ...F.map(q => q[1])), idle: Math.round(now - (window.__fr.length ? window.__fr[window.__fr.length - 1][0] : 0)), cl: Object.values(h.cl).map(c => c.i) }; });
    await X(p1, () => { window.__party.x('mvr').L.tl = 9999; });
    const put = (c, hd) => X(c, hd => { const P = window.__party, h = P.x('mvr'), o = h.it.find(o => o.k === 'sofa'), q = P.x('mvrSpot')(o, hd); h.me.x = q.x; h.me.z = q.z; h.me.vx = h.me.vz = 0; }, hd);
    await put(p1, 0); await put(p2, 1); await sleep(900); await p1.page.keyboard.press(' '); await p2.page.keyboard.press(' ');
    const t1 = Date.now(); let ok = 0;
    for (let k = 0; k < 40; k++) { const a = Date.now(), s = await Promise.all(P.map(st)); log(`  +${Date.now() - t1}ms (asked ${Date.now() - a}ms) ` + s.map(v => `[by${v.by} r3${+v.r3} mk${+v.mk} sn${v.snAge} sofa${v.age} t${v.t} f${v.fps3} w${v.worst3} idle${v.idle}]`).join(' ')); if (s.every(v => v.by === 2)) { ok = Date.now() - t1; break; } await sleep(600); }
    log(ok ? `RESULT run ${n} agree after ${ok}ms` : `RESULT run ${n} NEVER in ${Date.now() - t1}ms`);
    await sleep(6000); const F = await Promise.all(P.map(c => X(c, () => { const n = performance.now(), f = window.__fr.filter(q => q[0] > n - 5000).map(q => q[1]).sort((a, b) => a - b); return `${(f.length / 5).toFixed(1)}/s mid${f[f.length >> 1]}`; })));
    const last = await Promise.all(P.map(st)); SUM.push(`run${n} ${ok ? 'agree ' + ok : 'NEVER'} later ${F.join(' | ')} by ${last.map(v => v.by).join('')} sn ${last.map(v => v.snAge).join(',')}`);
    const big = await Promise.all(P.map(c => X(c, () => { const r = window.__r3; return window.__fr.filter(q => q[1] > 900 && q[0] > r - 1500).slice(0, 7).map(q => { const s = q[0] - q[1], js = Math.round(window.__lt.filter(e => e[0] + e[1] > s && e[0] < q[0]).reduce((a, e) => a + Math.min(q[0], e[0] + e[1]) - Math.max(s, e[0]), 0)); return `${((q[0] - r) / 1000).toFixed(1)}s:${q[1]}(js${js})p${q[2]}t${q[3]}g${q[4]}`; }).join(' '); }))); (await Promise.all(P.map(c => X(c, () => window.__nw || 'none')))).forEach((v, i) => { for (let k = 0; k < Math.min(v.length, 1000); k += 330) SUM.push(`run${n} P${i + 1} new${k / 330}: ${v.slice(k, k + 330)}`); }); big.forEach((v, i) => SUM.push(`run${n} P${i + 1} long: ${v}`));
    for (const c of P) await c.page.close();
  }
  await done(); for (const s of SUM) console.log('FAIL ' + s); process.exit(1);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
