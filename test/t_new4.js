const { boot, client, sleep, done } = require('./lib');
const only = process.argv[2];
(async () => {
  await boot({ lat: 40 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('阿强', { room: code }); await sleep(700);
  const all = [h, a, b]; for (const c of all) c.id = await c.ev(() => window.__party.me.id);
  const by = id => all.find(c => c.id === id), G = async () => (await h.st()).g;
  const start = async k => { await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(1700); };
  const back = async () => { await h.ev(() => window.__party.lobby.toLobby()); await sleep(600); };
  const tap = (c, x) => c.page.dispatchEvent(`[data-cz="${x}"]`, 'pointerdown').catch(() => {});
  const loop = async (n, f, ms = 220) => { for (let i = 0; i < n; i++) { const g = await G(); if (g.ph !== 'run') break; await f(g, i); await sleep(ms); } return G(); };
  const rep = async (k, g) => { console.log(k, g.ph, 'stage', g.stage, g.got + '/' + g.need, 'lives', g.lives); };
  const T = {
    async seq() { await start('seq'); await a.shot('n_seq'); const g = await loop(40, g => tap(all.find(c => g.have[c.id].includes(g.seq[g.done])), g.seq[g.done])); rep('seq', g); await h.click('#coNext', 1500); const g2 = await G(); await tap(by(Object.keys(g2.have).find(id => g2.have[id].includes(g2.seq[3]))), g2.seq[3]); await sleep(500); console.log('seq wrong lives', (await G()).lives); },
    async sum() { await start('sum'); await a.shot('n_sum'); const g = await loop(60, async g => { for (const [id, i] of g.sol) if (!g.on[id].includes(i)) return tap(by(id), i); for (const c of all) for (const i of g.on[c.id]) if (!g.sol.some(s => s[0] === c.id && s[1] === i)) return tap(c, i); }); rep('sum', g); },
    async mix() { await start('mix'); let g0 = await G(); await by(g0.who).shot('n_mix_w'); await all.find(c => c.id !== g0.who).shot('n_mix_o'); const R = await h.ev(() => window.__party.x('MX_R'));
      const g = await loop(80, async g => { const need = R[g.tgt][1]; for (const c of all) for (const col of g.own[c.id]) if (need.includes(col) !== g.pot.includes(col)) return tap(c, col); return tap(by(g.who), 'go'); }, 260); rep('mix', g); },
    async lock() { await start('lock'); let g0 = await G(); await by(g0.who).shot('n_lock_w'); await all.find(c => c.id !== g0.who).shot('n_lock_o'); console.log('lock clues', JSON.stringify(Object.values(g0.clue).flat()), g0.code.join(''));
      const g = await loop(40, g => tap(by(g.who), g.code[g.inp.length]), 300); rep('lock', g); },
    async diff() { await start('diff'); await a.shot('n_diff'); const g = await loop(20, (g, i) => tap(all[i % 3], g.odd), 350); rep('diff', g); },
    async sort() { await start('sort'); await a.shot('n_sort'); const g = await loop(60, (g, i) => { const c = all[i % 3], o = g.ids.find(x => x !== c.id && g.bin[x] === g.par[c.id]); return tap(c, o); }, 300); rep('sort', g); },
    async mine() { await start('mine'); let g0 = await G(); await by(g0.who).shot('n_mine_w'); await all.find(c => c.id !== g0.who).shot('n_mine_o'); const g = await loop(20, g => tap(by(g.who), g.gem.find(x => !g.open.includes(x))), 350); rep('mine', g); },
    async simon() { await start('simon'); await sleep(1500); await a.shot('n_simon_show'); const g = await loop(120, async g => { const c = all.find(c => g.own[c.id].includes(g.sq[g.done])); if (await c.ev(() => !!document.querySelector('[data-cz]:not([disabled])'))) await tap(c, g.sq[g.done]); }, 300); await a.shot('n_simon_end'); rep('simon', g); },
    async memo() { await start('memo'); await sleep(800); await a.shot('n_memo_show'); await sleep(4500); let g0 = await G(); const own = g0.cell[g0.seer.indexOf(a.id)]; await tap(a, own); await sleep(400); console.log('memo own tap blocked', !(await G()).open.includes(own));
      const g = await loop(30, g => { const i = g.cell.findIndex(x => !g.open.includes(x)); return tap(all.find(c => c.id !== g.seer[i]), g.cell[i]); }, 300); await a.shot('n_memo_end'); rep('memo', g); },
    async keepup() { await start('keepup'); await sleep(2500); await a.shot('n_keepup'); let g = await G();
      for (let i = 0; i < 400; i++) { g = await G(); if (g.ph !== 'run') break; const bs = await h.ev(() => { const c = window.__party.x('co'); return c && c.h ? c.h.b.map(b => [b.x, b.y, b.vy]) : null; }); if (bs) for (let j = 0; j < bs.length; j++) if (bs[j][1] > 250 && bs[j][2] > 0) { const c = by(g.own[j]); const box = await c.page.locator('#n4Cv').boundingBox(); await c.page.mouse.click(box.x + bs[j][0] / 360 * box.width, box.y + bs[j][1] / 480 * box.height); } await sleep(120); if (i === 40) await b.shot('n_keepup2'); }
      console.log('keepup', g.ph, 'stage', g.stage, 'lives', g.lives, g.why || ''); },
    async herd() { await start('herd'); await sleep(2500); await a.shot('n_herd');
      let g; for (let i = 0; i < 520; i++) { g = await G(); if (g.ph !== 'run') break; const ss = await h.ev(() => { const c = window.__party.x('co'); return c && c.h ? c.h.s.filter(s => !s.in).map(s => [s.x, s.y]) : null; }); if (ss && ss.length) { const tgt = ss.sort((p, q) => q[1] - p[1]); for (let k = 0; k < all.length; k++) { const s = tgt[k % tgt.length], c = all[k], box = await c.page.locator('#n4Cv').boundingBox(); const gx = s[0] + (s[0] - 180) * 0.35 + (k - 1) * 14, gy = s[1] + 40 + 30; if (!c.down) { await c.page.mouse.move(box.x + 180 / 360 * box.width, box.y + 470 / 480 * box.height); await c.page.mouse.down(); c.down = 1; } await c.page.mouse.move(box.x + Math.max(8, Math.min(352, gx)) / 360 * box.width, box.y + Math.max(8, Math.min(478, gy)) / 480 * box.height, { steps: 2 }); } } await sleep(90); if (i === 60) await b.shot('n_herd2'); }
      for (const c of all) { await c.page.mouse.up(); c.down = 0; } console.log('herd', g.ph, 'stage', g.stage, g.why || '', 'left', Math.round(g.tl - (Date.now() - g.st0) / 1000)); },
    async snakec() { await start('snakec'); await sleep(2600); let g = await G(); console.log('snake dirs', JSON.stringify(Object.values(g.dirs))); await a.shot('n_snake');
      for (let i = 0; i < 600; i++) { g = await G(); if (g.ph !== 'run') break; const s = await h.ev(() => { const c = window.__party.x('co'); return c && c.h ? { b: c.h.body, a: c.h.ap, d: c.h.dir } : null; }); if (!s) { await sleep(80); continue; }
        const [hx, hy] = s.b[0], occ = new Set(s.b.slice(0, -1).map(p => p[0] + ',' + p[1])), D = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }, opp = { u: 'd', d: 'u', l: 'r', r: 'l' };
        const cand = Object.keys(D).filter(d => d !== opp[s.d]).map(d => ({ d, x: hx + D[d][0], y: hy + D[d][1] })).filter(p => p.x >= 0 && p.y >= 0 && p.x < 12 && p.y < 14 && !occ.has(p.x + ',' + p.y)).sort((p, q) => (Math.abs(p.x - s.a[0]) + Math.abs(p.y - s.a[1])) - (Math.abs(q.x - s.a[0]) + Math.abs(q.y - s.a[1])));
        if (cand.length && cand[0].d !== s.d) { const c = all.find(c => (g.dirs[c.id] || []).includes(cand[0].d)); await c.page.dispatchEvent(`[data-sk="${cand[0].d}"]`, 'pointerdown'); } await sleep(70); if (i === 80) await b.shot('n_snake2'); }
      console.log('snakec', g.ph, 'stage', g.stage, 'lives', g.lives); },
    async rocket() { await start('rocket'); await sleep(2600); let g = await G(); await a.shot('n_rocket');
      for (let i = 0; i < 500; i++) { g = await G(); if (g.ph !== 'run') break; for (const c of all) { const lo = g.zone[c.id], v = await c.ev(() => window.__party.x('co').v); const mid = lo + g.w / 2; if (v < mid - 3) await c.page.dispatchEvent('#rkU', 'pointerdown'); else if (v > mid + 3) await c.page.dispatchEvent('#rkD', 'pointerdown'); } await sleep(120); if (i === 60) await b.shot('n_rocket2'); }
      console.log('rocket', g.ph, 'stage', g.stage, 'lives', g.lives, g.why || ''); },
    async rope() { await start('rope'); await sleep(2600); let g = await G(); await a.shot('n_rope');
      for (let i = 0; i < 700; i++) { g = await G(); if (g.ph !== 'run') break; for (const c of all) { const f = await c.ev(() => { const P = window.__party, ph = P.GAMES.rope && P.x('co') ? P.x("GAMES.rope") && null : null; return 0; }); } const f = await h.ev(() => { const c = window.__party.x('co'); return c && c.h ? c.h.f : 0; }); if (f > 0.33 && f < 0.5) for (const c of all) await c.page.dispatchEvent('#rpJ', 'pointerdown'); await sleep(45); if (i === 70) await b.shot('n_rope2'); }
      console.log('rope', g.ph, 'stage', g.stage, 'lives', g.lives); },
  };
  for (const k of Object.keys(T)) { if (only && !only.split(',').includes(k)) continue; try { await T[k](); } catch (e) { console.log('FAIL', k, e.message.split('\n')[0]); } await back(); }
  console.log('ERRORS', JSON.stringify(await done(all)).slice(0, 1500));
})();
