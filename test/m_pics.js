// Same frame in two builds, picture against picture. LIVE=a.html NEW=b.html node pics.js <game> [high|medium|low]
// Fake clock, fake frames, fake timers, random numbers restarted every frame: the game runs the same in both. live is run twice = how much two runs of the same build differ.
const LIB = process.env.LIB || './flib', { boot, client, sleep, done } = require(LIB), fs = require('fs'), path = require('path');
const key = process.argv[2], Q = process.argv[3] || 'high', V = { hook: 'gou', hookmy: 'gou', hookklcc: 'gou', kart: 'kat', snipe: 'zj', movers: 'mvr', rush: 'ob', horde: 'hrd', hide: 'hid', cam: 'cm', hao: 'hm', bow: 'bw' }[key], K = key.replace(/^hook.*/, 'hook');
const OPT = { hook: { mode: 'ffa', map: 'forest' }, hookmy: { mode: 'ffa', map: 'my' }, hookklcc: { mode: 'ffa', map: 'klcc' }, kart: { trk: 0, fill: 6 }, hide: { map: 'house' }, movers: { fill: 3 } }[key] || {}, AT = K === 'hide' || K === 'movers' ? [150, 240, 330] : [360, 540, 780];
const init = q => {
  window.__wkQ = q; let sd = 12345; const seed = n => { sd = (n * 7919 + 17) % 2147483647 || 1; }; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; window.__seed = seed;
  try { crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 4294967296); return a; }; crypto.randomUUID = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)); } catch {}
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), pn = performance.now.bind(performance), dn = Date.now.bind(Date), st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window), si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);
  const F = window.__F = { on: 0, vt: 0, d0: 0, q: [], tm: new Map(), id: 5e6, n: 0, st };
  window.requestAnimationFrame = f => { if (!F.on) return raf(f); F.q.push([++F.id, f]); return F.id; }; window.cancelAnimationFrame = i => { if (i > 5e6) F.q = F.q.filter(e => e[0] !== i); else caf(i); };
  performance.now = () => (F.on ? F.vt : pn()); Date.now = () => (F.on ? Math.round(F.d0 + F.vt) : dn());
  window.setTimeout = (f, ms, ...a) => { if (!F.on) return st(f, ms, ...a); F.tm.set(++F.id, { f, a, at: F.vt + (+ms || 0) }); return F.id; }; window.setInterval = (f, ms, ...a) => { if (!F.on) return si(f, ms, ...a); F.tm.set(++F.id, { f, a, at: F.vt + (+ms || 0), ev: Math.max(4, +ms || 0) }); return F.id; };
  window.clearTimeout = i => { F.tm.delete(i); ct(i); }; window.clearInterval = i => { F.tm.delete(i); ci(i); };
  window.__go = () => { F.vt = pn(); F.vt = 50000; F.d0 = 1.76e12; F.on = 1; };
  window.__step = () => { F.vt += 1000 / 60; F.n++; seed(F.n); for (const [i, t] of [...F.tm]) if (F.tm.has(i) && t.at <= F.vt) { if (t.ev) t.at += t.ev; else F.tm.delete(i); try { t.f(...t.a); } catch (e) { console.error(e); } } const l = F.q; F.q = []; for (const [, f] of l) try { f(F.vt); } catch (e) { console.error(e); } };
};
(async () => {
  const run = async (html, tag) => {
    process.env.HTML = html; await boot({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', ...(process.env.GPU ? ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
    const c = await client('家凯', { raw: 1, init: `(${init})(${JSON.stringify(Q)})`, perm: ['camera', 'microphone'] });
    await c.ev(([k, o]) => { window.__seed(77); return window.__party.save(st => { st.game = k; st.opts = st.opts || {}; st.opts[k] = Object.assign({}, st.opts[k], o); for (let i = 0; i < 3; i++) if (k !== 'hide' && k !== 'movers' && !['cam', 'hao', 'bow'].includes(k)) st.players.push({ id: 'bot' + i, name: '电脑' + i, bot: true, chips: 0 }); }); }, [K, OPT]); await sleep(1500); await c.ev(() => window.__party.x('cmLoad3')()); await sleep(2500);
    const steps = (n, w) => c.ev(async ([n, w]) => { for (let i = 0; i < n; i++) { window.__step(); await new Promise(r => window.__F.st(r, w)); } }, [n, w]);
    await c.ev(() => { window.__go(); window.__seed(5); window.__party.lobby.start(); }); await sleep(400);
    if (K === 'hook') { for (let i = 0; i < 60 && !await c.has('[data-gouhero="tie"]'); i++) await steps(1, 20); await c.ev(() => window.__party.x('gouPickHero')('tie')); await sleep(300); }
    let up = 0; for (let i = 0; i < 40 && !up; i++) { await steps(1, 60); up = await c.ev(v => { const g = window.__party.x(v); return g && g.r3 ? 1 : 0; }, V); }
    if (!up) { console.log('NO3D', key, tag); await done([c]); return null; }
    const f0 = await c.ev(() => window.__F.n), P = []; let at = 0; const trail = [];
    for (const n of AT) { while (at < n) { const m = Math.min(30, n - at); await steps(m, at < 200 ? 12 : 4); at += m; } P.push(await c.ev(v => { window.__step(); const r = window.__party.x(v).r3; return r ? { u: (r.renderer || r.rd || r.r).domElement.toDataURL(), calls: (r.renderer || r.rd || r.r).info.render.calls, tris: (r.renderer || r.rd || r.r).info.render.triangles } : null; }, V)); at++; }
    if (process.env.OUT) { fs.mkdirSync(process.env.OUT, { recursive: true }); P.forEach((p, i) => p && fs.writeFileSync(path.join(process.env.OUT, `${key}_${Q}_${tag}_${i}.png`), Buffer.from(p.u.split(',')[1], 'base64'))); }
    const e = await done([c]); if (e.length) console.log('ERRORS', key, tag, JSON.stringify(e).slice(0, 400)); return { P, f0 };
  };
  const A = await run(process.env.LIVE, 'liveA'), B = await run(process.env.LIVE, 'liveB'), N = await run(process.env.NEW, 'new'); if (!A || !B || !N) { console.log('PIC', key, Q, 'no 3D'); return; }
  const { chromium } = require(process.env.PW || 'playwright'), b = await chromium.launch(), pg = await b.newPage();
  const cmp = (x, y) => pg.evaluate(async ([x, y]) => { const L = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; }), a = await L(x), b = await L(y); if (a.width !== b.width || a.height !== b.height) return 'SIZE ' + [a.width, a.height, b.width, b.height]; const D = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const q = c.getContext('2d'); q.drawImage(i, 0, 0); return q.getImageData(0, 0, i.width, i.height).data; }, p = D(a), q = D(b); let n = 0, m = 0, lit = new Set(); for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (d > 8) n++; if (d > m) m = d; lit.add(p[i] >> 3 << 10 | p[i + 1] >> 3 << 5 | p[i + 2] >> 3); } return `${(400 * n / p.length).toFixed(2)}% max ${m} (${a.width}x${a.height}, ${lit.size} colours)`; }, [x, y]);
  for (let i = 0; i < AT.length; i++) { const a = A.P[i], q = B.P[i], n = N.P[i]; if (!a || !q || !n) { console.log('PIC', key, Q, i, 'missing'); continue; } console.log(`PIC ${key} ${Q} frame ${AT[i]}: live-live ${await cmp(a.u, q.u)} | live-new ${await cmp(a.u, n.u)} | draws ${a.calls} ${q.calls} ${n.calls} | triangles ${a.tris} ${q.tris} ${n.tris}`); }
  await b.close(); console.log('PICDONE', key);
})().catch(e => { console.log('CRASH', e.stack); process.exit(1); });
