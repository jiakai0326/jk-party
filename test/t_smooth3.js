// 少卡一点（2026-12-27）：1) 灌篮 / 投篮 / 射箭的镜头小画面：镜头有新的一张才画影片，画出来跟直接画一样
// 2) 3D 游戏第一次画：材质分几格编，编好一定会画出来（不会一直停在天空的颜色）
const { boot, client, sleep, done } = require('./lib');
const say = console.log; console.log = (...a) => say(...(a.includes(false) ? ['FAIL'] : []), ...a); // 有一个 false 就算红
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const INIT = () => { window.__q = { f: 0, vid: 0, link: [], draw: 0 }; const tick = () => { window.__q.f++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const d = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (s, ...a) { if (s instanceof HTMLVideoElement) window.__q.vid++; return d.call(this, s, ...a); };
  const l = WebGL2RenderingContext.prototype.linkProgram; WebGL2RenderingContext.prototype.linkProgram = function (p) { window.__q.link.push(window.__q.f); const t = performance.now(); while (performance.now() - t < 6); return l.call(this, p); }; /* 假装编一种材质要 6 毫秒（GitHub 的电脑太快，不这样一格就编完，看不出有没有分开） */ };
(async () => {
  await boot({ lat: 5, args: FAKE });
  for (const [g, v] of [['dunk', 'dk'], ['hoop', 'hp'], ['bow', 'bw']]) {
    const c = await client('Jia', { perm: ['camera'], init: INIT }); await c.ev(g => window.__party.lobby.pickGame(g), g); await sleep(300); await c.ev(() => window.__party.lobby.start()); await sleep(1500);
    if (g === 'bow') await c.ev(() => { const x = window.__party.x, b = x('bw'); if (!b.video && typeof x('bwCamOn') === 'function') { b.camOn = 1; x('bwCamOn')(); } }).catch(() => {});
    let on = false; for (let i = 0; i < 40 && !on; i++) { on = await c.ev(v => { const o = window.__party.x(v); return !!(o && o.video && o.video.readyState >= 2 && o.video.videoWidth); }, v); if (!on) await sleep(150); }
    console.log(g, 'camera on', on); await sleep(600);
    const q = await c.ev(async () => { const a = { ...window.__q }; await new Promise(r => setTimeout(r, 2000)); return { f: window.__q.f - a.f, v: window.__q.vid - a.vid }; });
    console.log(g, 'video drawn only when the camera has a new picture', q.v > 5 && q.v <= 70, JSON.stringify(q));
    const df = await c.ev(async v => { const o = window.__party.x(v), vd = o.video; vd.pause(); await new Promise(r => setTimeout(r, 300)); const mk = () => { const k = document.createElement('canvas'); k.width = 240; k.height = 180; const t = k.getContext('2d'); t.setTransform(2, 0, 0, 2, 0, 0); return t; }, A = mk(), B = mk(); vd.jkPip = null; window.__party.x('vidPip')(A, vd, 10, 10, 100, 75);
      B.save(); B.translate(110, 10); B.scale(-1, 1); B.drawImage(vd, 0, 0, 100, 75); B.restore(); const a = A.getImageData(0, 0, 240, 180).data, b = B.getImageData(0, 0, 240, 180).data; let s = 0, n = 0, lit = 0; for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); s += e; if (e > 8) n++; if (b[i] > 60) lit++; } return { avg: s / a.length, n, lit }; }, v);
    console.log(g, 'small picture same as before', df.lit > 20000 && df.avg < 0.6 && df.n < 400, JSON.stringify(df)); await c.page.close();
  }
  for (const g of ['kart', 'hao', 'horde', 'snipe', 'bow', 'rush', 'cam']) {
    const c = await client('Jia', { init: INIT }); await c.ev(g => window.__party.lobby.pickGame(g), g); await sleep(300); await c.ev(() => window.__party.lobby.start()); let r;
    for (let i = 0; i < 60; i++) { r = await c.ev(() => { const L = window.__party.x('GFX').rs, k = L[L.length - 1], q = window.__q.link, m = {}; q.forEach(f => m[f] = (m[f] || 0) + 1); return { rs: L.length, tri: k ? k.info.render.triangles : 0, wait: k ? k.jkWait : 1, pro: k && k.info.programs ? k.info.programs.length : 0, links: q.length, frames: Object.keys(m).length, most: Math.max(0, ...Object.values(m)) }; }); if (r.tri > 100 && !r.wait) break; await sleep(200); }
    console.log(g, '3D shows up', r.tri > 100 && r.pro > 1, 'programs made over several frames', r.frames >= 2 && r.most < r.links, JSON.stringify(r)); await sleep(600); await c.shot('sm3_' + g); await c.page.close();
  }
  { // 街头打架：画布变高，街景一格画一点，画好之前放大旧的；画好的跟一次画完的一样
    const c = await client('Jia', { init: INIT }); await sleep(500); await c.click('#bot', 300); await c.click('#bot', 300); await c.ev(() => window.__party.lobby.pickGame('street')); await sleep(300); await c.ev(() => window.__party.lobby.start()); await sleep(900);
    await c.ev(() => window.__party.save(st => { const q = st.g, b = q.ids.filter(i => i !== window.__party.me.id); q.pair = [b[0], b[1]]; q.queue = [window.__party.me.id, b[0], b[1]]; })); await sleep(300); await c.click('#sfGo', 300).catch(() => 0);
    for (let i = 0; i < 60 && !(await c.ev(() => !!(window.__party.sf() && window.__party.x('sfB')))); i++) await sleep(200);
    await c.page.setViewportSize({ width: 390, height: 780 }); await sleep(900); await c.ev(() => { window.__s = { n: 0, dark: 0 }; const f = () => { const s = window.__party.sf(); if (s && window.__party.x('sfBj')) { window.__s.n++; const p = s.canvas.getContext('2d').getImageData(s.canvas.width >> 1, s.canvas.height >> 1, 1, 1).data; if (p[0] + p[1] + p[2] < 30) window.__s.dark++; } requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await c.page.setViewportSize({ width: 390, height: 844 }); await sleep(2500);
    const r = await c.ev(async () => { const s = window.__party.sf(), g = k => { const q = k.getContext('2d').getImageData(0, 0, k.width, k.height).data; return q; }, X = window.__party.x, A = X('sfB').o.c, a = g(A), M = window.__party.x('bgkMem'), wait = !X('sfBj'); for (const k of [...M.keys()]) if (/^sfAll/.test(k)) M.delete(k); X('sfB = null'); for (let i = 0; i < 60 && !X('sfB'); i++) await new Promise(q => requestAnimationFrame(q)); const B = X('sfB').o.c, b = g(B); let d = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 2) d++; return { ...window.__s, done: wait, size: [A.width, A.height, B.width, B.height], d }; });
    console.log('street', 'background made over several frames', r.n >= 1 && r.done && !r.dark, 'same picture as drawn at once', r.d === 0 && r.size[1] === r.size[3], JSON.stringify(r)); await c.shot('sm3_street'); await c.page.close();
  }
  console.log('ERRORS', JSON.stringify(await done([])));
})().catch(e => { console.error('ERR', e); process.exit(1); });
