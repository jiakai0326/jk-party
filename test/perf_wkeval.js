// 💤 Safari 的引擎：搬去「用到才读」那几包之后，游戏跑起来有没有变慢。node test/perf_wkeval.js（只量，印数字）
const { chromium, webkit } = require('playwright'), start = require('./srv'), path = require('path'), sleep = ms => new Promise(r => setTimeout(r, ms));
const syn = () => { // 同一段算的东西：平常写在里面 / 严格 eval / 不严格 eval
  const src = `function hot(n){let s=0;for(let i=0;i<n;i++){A1=(A1*31+B1)%1000003;s+=f1(A1)+T1[i&7].v;C1.k=s%97}return s}`;
  const mk = m => (0, eval)(`(()=>{let A1=1,B1=7,C1={k:0};const T1=[1,2,3,4,5,6,7,8].map(v=>({v}));function f1(x){return x&3}let H;${m === 'in' ? src + ';H=hot' : `function E(){${m === 'strict' ? "'use strict';" : ''}return eval(arguments[0])}H=E(${JSON.stringify('(()=>{' + src + ';return hot})()')})`};return n=>H(n)})()`);
  const o = {}; for (const m of ['in', 'strict', 'sloppy', 'in', 'strict', 'sloppy']) { const h = mk(m); h(2e5); const t = performance.now(); h(8e6); (o[m] = o[m] || []).push(Math.round(performance.now() - t)); } return o;
};
(async () => {
  if (process.env.CI) require('child_process').spawnSync('npx', ['playwright', 'install', '--with-deps', 'webkit'], { stdio: 'inherit' });
  const out = [];
  for (const [en, E] of [['webkit', webkit], ['chromium', chromium]]) {
    const b = await E.launch(); { const p = await b.newPage(); out.push(en + ' 空白页 ' + JSON.stringify(await p.evaluate(syn))); await p.close(); }
    for (const g of ['snake', 'bump', 'hide']) for (const v of ['old', 'new', 'old', 'new']) {
      const srv = await start({ lat: 5, live: true, html: path.join(__dirname, '..', v === 'old' ? 'index.html' : 'party.html') }), c = await b.newContext({ viewport: { width: 390, height: 760 } }), p = await c.newPage(); p.on('pageerror', e => out.push('ERR ' + v + ' ' + g + ' ' + e.message)); p.on('dialog', d => d.accept());
      await p.route(q => q.hostname !== 'localhost', r => { const w = r.request().url(); return w.includes('unpkg.com') && w.includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.abort(); });
      await p.addInitScript(() => { window.__jkTest = 1; window.__authOn = { on: false }; const R = window.requestAnimationFrame.bind(window), W = window.__w = { t: 0, n: 0 }; window.requestAnimationFrame = f => R(z => { const t = performance.now(); try { f(z); } finally { W.t += performance.now() - t; W.n++; } }); });
      try { await p.goto('http://localhost:' + srv.port + '/'); await p.waitForFunction(() => window.__party); await sleep(800); await p.evaluate(() => { window.__party.x('createRoom')({}); }); await p.waitForFunction(() => !!window.__party.state(), null, { timeout: 15000 }); await p.evaluate(g => window.__party.save(s => { for (let i = 0; i < 5; i++) s.players.push({ id: 'bot' + i, name: '电脑' + i, bot: true, chips: 100, ch: ['🐸', '🐵', '🦁', '🐼', '🐯'][i] }); s.game = g; }), g); await sleep(2500); await p.evaluate(() => window.__party.lobby.start()); await sleep(9000);
        const r = await p.evaluate(async () => { const W = window.__w; W.t = W.n = 0; await new Promise(z => setTimeout(z, 8000)); return [window.__party.state().phase, W.n, +(W.t / W.n).toFixed(2)]; }); out.push(`${en} ${g} ${v}: ${r[0]} ${r[1]} 次，平均 ${r[2]} 毫秒`); } catch (e) { out.push('ERR ' + v + ' ' + g + ' ' + String(e.message).slice(0, 200)); }
      await c.close(); srv.close();
    }
    await b.close();
  }
  for (const l of out) console.log('FAIL 量 ' + l); process.exit(1); // 印 FAIL 才会出现在 GitHub 那一页
})();
