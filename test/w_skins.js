// Weight of the 2D games with the new people against the live page, taking turns in one run.
//   node test/w_skins.js <live.html> <new.html> game[:l] ...      env R=2 rounds, SECS=5, OUT=dir (pictures), CPU=1 phone slow-down
// Counted (do not depend on the machine): draw calls a frame, pixels a frame (images + rects + the boxes of filled paths), new canvases, pictures the Worker had to paint.
// Timed: main thread ms a frame, and all CPU seconds of the page process (Worker included).
const path = require('path'), fs = require('fs'), R = path.resolve(__dirname, '..') + '/';
const { chromium } = require('playwright'), start = require('./srv'), sleep = ms => new Promise(r => setTimeout(r, ms));
const [L, W, ...games] = process.argv.slice(2), N = +(process.env.R || 2), SECS = +(process.env.SECS || 5), OUT = process.env.OUT || path.join(R, 'shots'), GH = !!process.env.GITHUB_ACTIONS;
fs.mkdirSync(OUT, { recursive: true });
const X = (p, f, a) => p.evaluate(f, a);
const plans = {
  street: { bots: 7, go: async (p, shot) => { await sleep(500); await X(p, () => { const P = window.__party, m = P.me.id; P.save(st => { const g = st.g; if (!g.pair.includes(m)) { g.pair[0] = m; g.ch[m] = 0; } }); }); await sleep(900); await shot('pick'); if (await p.$('.sfc')) await p.click('.sfc').catch(() => {}); await sleep(300); if (await p.$('#sfGo')) await p.click('#sfGo'); await sleep(4500); }, keys: ['ArrowUp', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft'] },
  brawl: { bots: 7, go: async p => { await sleep(5500); }, keys: ['ArrowRight', 'w', 'j', 'ArrowLeft', 'j'] },
  sumo: { bots: 7, go: async p => { await sleep(3800); }, keys: ['ArrowUp', ' ', 'ArrowLeft', 'ArrowDown', 'ArrowRight'] },
};
(async () => { const br = await chromium.launch(), errs = [], rows = {};
  for (const ga of games) { const [game, o = 'p'] = ga.split(':'), plan = plans[game];
    for (let rd = 0; rd < N; rd++) for (const [tag, html] of [['live', L], ['new', W]]) { const srv = await start({ lat: 20, html: path.resolve(html) });
      const ctx = await br.newContext({ viewport: o === 'l' ? { width: 844, height: 390 } : { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 }), page = await ctx.newPage();
      await page.route('**/unpkg.com/**', r => r.request().url().includes('supabase') ? r.fulfill({ path: R + 'test/fake_sb.js', contentType: 'text/javascript' }) : r.request().url().includes('/three@') ? r.fulfill({ path: R + 'node_modules/three/build/three.min.js', contentType: 'text/javascript' }) : r.abort()); await page.route('**/fonts.g*/**', r => r.abort()); await page.route('**/cdn.jsdelivr.net/**', r => r.abort());
      page.on('pageerror', e => errs.push(tag + ' ' + game + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::ERR/.test(m.text())) errs.push(tag + ' ' + game + ': ' + m.text().slice(0, 200)); });
      await page.addInitScript(() => { window.__jkTest = 1; localStorage.setItem('pg.ch', '"🦊"');
        const O = window.requestAnimationFrame.bind(window), M = window.__m = { n: 0, a: [], cv: 0, wk: 0, d: 0, px: 0, bk: 0 }, CE = document.createElement.bind(document); document.createElement = function (t, ...a) { if (String(t).toLowerCase() === 'canvas') M.cv++; return CE(t, ...a); };
        const PM = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...a) { if (m && m.k === 'pic') M.wk++; return PM.call(this, m, ...a); };
        window.requestAnimationFrame = f => O(t => { const t0 = performance.now(); f(t); if (!M.on) return; let c = M.c; if (!c || !c.isConnected || !c.clientWidth) c = M.c = [...document.querySelectorAll('canvas')].filter(c => c.clientWidth).sort((x, y) => y.width * y.height - x.width * x.height)[0]; if (!c) return; const d = performance.now() - t0; if (d < 0.05) return; M.n++; M.a.push(d); });
        const P = CanvasRenderingContext2D.prototype, big = (g, x0, y0, x1, y1) => Math.max(0, Math.min(x1, g.canvas.width) - Math.max(x0, 0)) * Math.max(0, Math.min(y1, g.canvas.height) - Math.max(y0, 0));
        for (const k of ['drawImage', 'fillRect', 'fill', 'stroke', 'fillText', 'strokeText']) { const F = P[k]; P[k] = function (...a) { if (M.on) { if (this.canvas !== M.c) M.bk++; else { M.d++;
          if (k === 'fill' && M.bb && !(a[0] instanceof Path2D)) M.px += big(this, ...M.bb);
          if (k === 'drawImage' || k === 'fillRect') { const T = this.getTransform(), A = a.length - 1, [x, y, w, h] = k === 'fillRect' ? a : A === 2 ? [a[1], a[2], a[0].width, a[0].height] : A === 4 ? a.slice(1) : a.slice(5), xs = [], ys = []; for (const [p, q] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { xs.push(T.a * p + T.c * q + T.e); ys.push(T.b * p + T.d * q + T.f); } M.px += big(this, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)); } } } return F.apply(this, a); }; }
        const pt = (g, x, y, rx = 0, ry = rx) => { if (!M.on || g.canvas !== M.c) return; const T = g.getTransform(), X = T.a * x + T.c * y + T.e, Y = T.b * x + T.d * y + T.f, ex = Math.abs(T.a) * rx + Math.abs(T.c) * ry, ey = Math.abs(T.b) * rx + Math.abs(T.d) * ry, B = M.bb || (M.bb = [1e9, 1e9, -1e9, -1e9]); B[0] = Math.min(B[0], X - ex); B[1] = Math.min(B[1], Y - ey); B[2] = Math.max(B[2], X + ex); B[3] = Math.max(B[3], Y + ey); };
        const wrap = (k, f) => { const F = P[k]; if (F) P[k] = function (...a) { if (M.on && this.canvas === M.c) f(this, a); return F.apply(this, a); }; };
        wrap('beginPath', () => { M.bb = null; }); for (const k of ['moveTo', 'lineTo']) wrap(k, (g, a) => pt(g, a[0], a[1])); wrap('quadraticCurveTo', (g, a) => { pt(g, a[0], a[1]); pt(g, a[2], a[3]); }); wrap('bezierCurveTo', (g, a) => { pt(g, a[0], a[1]); pt(g, a[2], a[3]); pt(g, a[4], a[5]); });
        wrap('arc', (g, a) => pt(g, a[0], a[1], a[2])); wrap('ellipse', (g, a) => pt(g, a[0], a[1], a[2], a[3])); for (const k of ['rect', 'roundRect']) wrap(k, (g, a) => { pt(g, a[0], a[1]); pt(g, a[0] + a[2], a[1] + a[3]); });
      });
      await page.goto('http://localhost:' + srv.port + '/'); await page.waitForSelector('#host'); await page.fill('#nm', '阿明'); await page.click('#host'); await page.waitForSelector('.lobby, .stage');
      for (let i = 0; i < plan.bots; i++) { await page.click('#bot'); await sleep(120); }
      await X(page, g => window.__party.lobby.pickGame(g), game); await sleep(2500); await X(page, () => window.__party.lobby.start()); await sleep(600);
      const shot = async n => { if (rd === 0) await page.screenshot({ path: path.join(OUT, `${tag}_${game}_${o}_${n}.png`) }); };
      await plan.go(page, shot); await shot(1);
      const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable', { timeDomain: 'threadTicks' }); const met = async () => { const { metrics } = await cdp.send('Performance.getMetrics'), g = n => metrics.find(m => m.name === n).value; return [g('TaskDuration'), g('ProcessTime')]; };
      // timing first, without the counters (they cost time themselves)
      const drive = async ms => { const t0 = Date.now(); let i = 0; while (Date.now() - t0 < ms) { const k = plan.keys[i++ % plan.keys.length]; await page.keyboard.down(k); await sleep(140); await page.keyboard.up(k); await sleep(180); } };
      const F0 = await X(page, () => new Promise(r => { window.__f = 0; const t = () => { window.__f++; requestAnimationFrame(t); }; t(); r(1); })), a = await met(), f0 = await X(page, () => window.__f); await drive(SECS * 1000); const b = await met(), f1 = await X(page, () => window.__f), fr = Math.max(1, f1 - f0); await shot(2);
      await X(page, () => { const M = window.__m; Object.assign(M, { on: 1, n: 0, a: [], cv: 0, wk: 0, d: 0, px: 0, bk: 0 }); }); await drive(3000);
      const c = await X(page, () => { const M = window.__m; M.on = 0; return { n: M.n, d: M.d, px: M.px, cv: M.cv, wk: M.wk, bk: M.bk, size: M.c ? M.c.width + 'x' + M.c.height : '' }; }); await shot(3);
      const r = { ms: (b[0] - a[0]) * 1000 / fr, proc: (b[1] - a[1]) / SECS * 100, fps: fr / SECS, draws: c.d / Math.max(1, c.n), mpx: c.px / 1e6 / Math.max(1, c.n), cv: c.cv / 3, wk: c.wk / 3, bk: c.bk / Math.max(1, c.n) }; (rows[ga] = rows[ga] || { live: [], new: [] })[tag].push(r);
      console.log(ga, tag, c.size, Object.entries(r).map(([k, v]) => k + ' ' + v.toFixed(2)).join('  ')); await ctx.close(); srv.close(); } }
  await br.close();
  for (const [g, q] of Object.entries(rows)) { const s = k => ['live', 'new'].map(t => q[t].map(r => r[k].toFixed(k === 'mpx' || k === 'ms' ? 2 : 0)).join('/')).join(' -> '); const line = `${g}: main thread ms ${s('ms')} | process cpu % ${s('proc')} | fps ${s('fps')} | draws ${s('draws')} | Mpx ${s('mpx')} | other-canvas draws a frame ${s('bk')} | new canvases a second ${s('cv')} | worker pictures a second ${s('wk')}`; console.log(line); if (GH) console.log('::notice title=WEIGHT ' + g.replace(':', ' ') + '::' + line); }
  console.log('ERRORS', JSON.stringify([...new Set(errs)])); if (GH) console.log('::notice title=WEIGHT errors::' + JSON.stringify([...new Set(errs)]).slice(0, 900)); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); if (GH) console.log('::error title=WEIGHT crash::' + String(e.stack).split('\n').slice(0, 3).join(' ')); process.exit(1); });
