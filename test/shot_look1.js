// 🎨 LOOK1：叠高楼、别踩白块、眼力王 拍照 + 每格画多久（旧的画法 vs 新的）。node test/shot_look1.js ；图在 shots/lk1_*.png
const { boot, client, sleep, done } = require('./lib'), cp = require('child_process');
(async () => {
  const P = { width: 375, height: 667 }, L = { width: 760, height: 375 }; await boot({ lat: 5 }); const h = await client('家凯'); await h.page.setViewportSize(P);
  const old = cp.execSync('git show ' + (process.env.OLD || 'b341520') + ':src/app.js', { maxBuffer: 1e8 }).toString();
  const oldDraw = k => { const i = old.indexOf(`azDef('${k}', {`), j = old.indexOf('    draw(ctx, s, env) {', i), e = old.indexOf('\n    },\n  });', j); return '(function(ctx, s, env) {' + old.slice(j + 23, e) + '\n})'; };
  const SET = { stack: "s.blocks = [{x:110,w:140},{x:112,w:138},{x:120,w:130},{x:120,w:130},{x:131,w:119},{x:131,w:119},{x:140,w:104},{x:140,w:104},{x:146,w:98}]; s.score = 8; s.perfect = 1; s.cur = {x:60,w:98,dir:1}; s.cam = 90; s.falls=[{x:120,w:20,y:60,vy:0,lv:7}];", tiles: "s.score = 10;", eye: "const a=[s.n,s.odd,s.h].join(); s.score = 7; s.next(0); window.__eyeChk = a + ' -> ' + [s.n,s.odd,s.h].join(); s.n = 5; s.odd = 13; s.h = 152; s.d = 9; s.born = -9;" };
  for (const k of ['stack', 'tiles', 'eye']) {
    await h.page.setViewportSize(P);
    await h.ev(k => window.__party.save(st => { st.players = st.players.filter(p => !p.bot); st.players.push({ id: 'botb1', name: '小红', chips: 100, bot: true }); st.game = k; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.GAMES[k].start(st, [window.__party.me.id, 'botb1']); }), k); await sleep(4300);
    await h.ev(f => { const s = window.__party.az().s; new Function('s', f)(s); }, SET[k]); await sleep(k === 'tiles' ? 100 : 500); await h.shot('lk1_' + k + '_p');
    const perf = await h.ev(async ([k, od]) => { const P = window.__party, spec = P.GAMES[k].spec, nw = spec.draw, o = P.x(od), out = [];
      for (const f of [o, nw, o, nw]) { let n = 0, sum = 0; spec.draw = (c, s, e) => { const a = performance.now(); f(c, s, e); sum += performance.now() - a; n++; }; const t0 = performance.now(); await new Promise(r => setTimeout(r, 1500)); out.push((sum / n).toFixed(3) + '/' + Math.round(n / (performance.now() - t0) * 1000) + 'fps'); }
      spec.draw = nw; return out.join('  '); }, [k, oldDraw(k)]);
    console.log('PERF', k, '旧 新 旧 新 (毫秒/格):', perf);
    if (k === 'eye') console.log('EYECHK next() 之前 -> 之后 (n,odd,h):', await h.ev(() => window.__eyeChk));
    for (let i = 0; i < 6; i++) { const url = await h.ev(k => { const P = window.__party, az = P.az(), spec = P.GAMES[k].spec, s = az.s, c = document.createElement('canvas'); c.width = 720; c.height = 1120; const x = c.getContext('2d'), F = CanvasRenderingContext2D.prototype, o = F.fillText; F.fillText = function (w, ...a) { if (/[\u4e00-\u9fffA-Za-z0-9]/.test(String(w))) return; return o.call(this, w, ...a); };
        try { x.scale(2, 2); s.lk1 = null; if (k === 'tiles') s.rows.forEach((r, i) => (r.hit = i < 2)); spec.draw(x, s, { t: 9, now: performance.now(), board: [], g: P.state().g, left: 9, run: true }); } finally { F.fillText = o; } return c.toDataURL('image/png'); }, k); require('fs').writeFileSync(require('path').join(__dirname, '..', 'shots', 'lk1_cover_' + k + '.png'), Buffer.from(url.split(',')[1], 'base64')); await sleep(60); }
    await h.page.setViewportSize(L); await sleep(700); await h.shot('lk1_' + k + '_l');
    if (k !== 'tiles') { await h.ev(k => { const s = window.__party.az().s; if (k === 'stack') s.dead = true; else s.frz = 0.6; }, k); await sleep(120); await h.shot('lk1_' + k + '_bad'); }
  }
  console.log('ERRORS', await done([h]));
})().catch(e => { console.error('ERR', e); process.exit(1); });
