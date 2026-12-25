// 旧的 2D 游戏换新画面：两个真人 + 电脑，看到的是自己选的人物、换了人物会跟着换、直的横的都画得出来、按钮没有被盖住、开打以后小图不会一直重画、玩得完、成绩两边一样
//   node test/t_skin2d.js [swing slope flap fart imp]      不写 = 有 skin_*.js 的全部
const fs = require('fs'), path = require('path'), { boot, client, sleep, done } = require('./lib');
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n, x === '' ? '' : JSON.stringify(x)); };
const until = async (f, ms = 8000, step = 120) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await f().catch(() => null); if (v) return v; await sleep(step); } return v; };
const FILE = { swing: 'sw', slope: 'sl', flap: 'fl', fart: 'ft', imp: 'im' }, KEEP = {}, END = {}, PADS = { slope: ['#slL', '#slR'], fart: ['#ftJoy', '#ftGas'], imp: ['#imUse', '#imRep'] };
// 活着：每部手机自己玩，不会死
KEEP.swing = () => { const P = window.__party, s = P.sw(), m = s && s.bodies[P.me.id]; if (!m) return; s.inputs[P.me.id] = m.a >= 0 ? !(m.vx > 200 && m.vy < 60) : m.vy > -80; if (m.y > 560) m.vy = -900; m.inv = 1; m.lives = 3; m.dead = 0; s.wall = Math.min(s.wall, m.x - 230); };
KEEP.slope = () => { const P = window.__party, s = P.sl(), G = P.state().g; if (!s || !G) return; const b = s.me; b.v = Math.min(b.v, 14); const r = P.slRow(G.seed, Math.floor(b.z) + 1); let q = null, d = 9; r.tiles.forEach((t, l) => { const x = l - 2 + r.off; if (t && !r.blocks.includes(l) && Math.abs(x - b.x) < d) { d = Math.abs(x - b.x); q = x; } }); if (q != null) b.x = q; b.vx = 0; };
KEEP.flap = () => { const P = window.__party, f = P.x('fl'), FL = P.x('FL'), now = performance.now(); if (!f || !f.me || now < f.local) return; const x = FL.x((now - f.local) / 1000), i = Math.max(0, Math.floor((x - 13 - FL.FIRST - FL.PW) / FL.GAPX) + 1), a = f.pipes[Math.max(0, i - 1)], b = f.pipes[i], k = Math.max(0, Math.min(1, (x - (b.x - FL.GAPX + FL.PW + 20)) / (FL.GAPX - FL.PW - 60))); f.me.go = true; f.me.y = a.c + (b.c - a.c) * k; f.me.vy = 0; };
KEEP.fart = () => { const f = window.__party.ft(); if (!f) return; f.my.hold = true; f.rings.forEach(r => { r.inv = 60; r.lives = 3; r.y = Math.max(r.y - 1, -f.c.L * 0.6); }); };
KEEP.imp = () => { const P = window.__party, i = P.im(); if (!i) return; i.killAt = 1e12; for (const b of Object.values(i.bots)) b.killAt = 1e12; };
// 结束：照游戏自己的路走到成绩
END.swing = async cs => { for (const c of cs) await c.ev(() => { const b = window.__party.sw().bodies[window.__party.me.id]; b.out = true; b.why = 'saw'; }); };
END.slope = async cs => { for (const c of cs) await c.ev(() => { const s = window.__party.sl(); s.me.x = 50; for (const b of Object.values(s.bots)) b.x = 50; }); };
END.flap = async cs => { for (const c of cs) await c.ev(() => { const f = window.__party.x('fl'); f.me.y = 5000; for (const b of Object.values(f.bots)) b.y = 5000; }); };
END.fart = async cs => { await cs[0].ev(() => { const f = window.__party.ft(); f.rings.forEach(r => { r.y = -f.c.L - 50; }); }); };
END.imp = async cs => { await cs[0].ev(() => window.__party.save(st => { const g = st.g; g.ph = 'play'; g.ids.forEach(id => { if (!g.imp.includes(id)) g.done[id] = Object.fromEntries(g.tasks[id].map(t => [t, 1])); }); window.__party.x('imCheck')(st); })); };
const OVER = g => g.ph === 'done' || g.ph === 'over';
(async () => {
  const list = process.argv[2] ? process.argv.slice(2) : Object.keys(FILE).filter(k => fs.existsSync(path.join(__dirname, '..', 'src', 'skin_' + FILE[k] + '.js')));
  await boot({ lat: 40 });
  const h = await client('Jia Kai'), code = (await h.st()).code, g = await client('小明', { room: code }), both = [h, g]; await sleep(500); await h.click('#bot', 200); await h.click('#bot', 200);
  // 记下每次画人：谁、画出来没有、用哪个人物
  for (const c of both) await c.ev(() => window.__party.x(`(() => { const D = pplDraw; window.__ppl = {}; pplDraw = function (x, who, ...a) { const r = D(x, who, ...a), k = who && who.id || who; const o = window.__ppl[k] || (window.__ppl[k] = { n: 0, ok: 0 }); o.n++; if (r) o.ok++; o.vk = chxOf(who).vk; o.anim = a[3] && a[3].anim; return r; }; })()`));
  const G = c => c.ev(() => window.__party.state().g), hid = await h.ev(() => window.__party.me.id), gid = await g.ev(() => window.__party.me.id);
  const seen = c => c.ev(() => { const v = document.querySelector('.cv canvas, .stage canvas'), t = document.createElement('canvas'); t.width = t.height = 40; const x = t.getContext('2d'); x.drawImage(v, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return s.size; });
  const people = (c, id) => c.ev(async id => { window.__ppl = {}; await new Promise(r => setTimeout(r, 900)); return window.__ppl[id] || { n: 0, ok: 0 }; }, id);
  const free = (c, list) => c.ev(list => list.map(s => { const e = document.querySelector(s); if (!e) return s + ' missing'; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 20 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && t && (e === t || e.contains(t) || t.contains(e)) && !(t.tagName === 'CANVAS') ? '' : s + ' covered by ' + (t ? t.tagName + '.' + t.className : 'nothing'); }).filter(Boolean), list);
  for (const k of list) { console.log('== ' + k);
    await h.ev(() => window.__party.lobby.setChar('🦊')); await g.ev(() => window.__party.lobby.setChar('🐼')); await sleep(500);
    await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(900);
    for (const c of both) await c.ev(f => { clearInterval(window.__keep); window.__keep = setInterval(new Function('return (' + f + ')()'), 14); }, String(KEEP[k]));
    ok('countdown picture', await until(async () => await seen(h) > 20, 4000), await seen(h)); await h.shot('sk_' + k + '_cd');
    if (k === 'imp') await h.ev(() => window.__party.GAMES.imp.acts.go()); await sleep(4200);
    const vk = await h.ev(id => window.__party.x('chxOf')(id).vk, hid), a = await people(h, hid), b = await people(g, gid);
    ok('I am the character I picked', a.n > 5 && a.ok === a.n && a.vk === vk && /^fox/.test(vk), a); ok('guest is the character they picked', b.n > 5 && b.ok === b.n && /^panda/.test(b.vk), b);
    if (k !== 'imp') ok('host also sees the friend', (await until(async () => { const q = await people(h, gid); return q.ok > 0 && q; }, 6000) || {}).ok > 0);
    for (const [w, hh, t] of [[844, 390, 'l'], [932, 430, 'wide'], [390, 844, 'p']]) { await h.page.setViewportSize({ width: w, height: hh }); await sleep(900); const q = await people(h, hid); ok('picture ' + t, await seen(h) > 20 && q.ok > 5, [await seen(h), q.ok]); if (PADS[k]) { const f = await free(h, PADS[k]); ok('buttons free ' + t, !f.length, f); } await h.shot('sk_' + k + '_' + t); }
    // 小图：玩了一阵以后，旁边的 Worker 应该差不多没事做（手机才不会烫）
    await sleep(2500); const wk = await g.ev(async () => { let n = 0; const P = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...a) { if (m && m.k === 'pic') n++; return P.call(this, m, ...a); }; await new Promise(r => setTimeout(r, 4000)); Worker.prototype.postMessage = P; return n; }); ok('few new pictures while playing', wk <= 24, wk);
    await h.ev(() => window.__party.lobby.setChar('🐼')); await sleep(1200); ok('changing my character changes me in the game', /^panda/.test((await people(h, hid)).vk || ''), (await people(h, hid)).vk);
    for (const c of both) await c.ev(() => clearInterval(window.__keep)); await END[k](both);
    ok('game ends on both phones', await until(async () => OVER(await G(h)) && OVER(await G(g)), 20000, 300), [(await G(h)).ph, (await G(g)).ph]); await sleep(700);
    const ra = await G(h), rb = await G(g), R = o => JSON.stringify([o.results, o.res, o.times, o.winner, o.stars]); ok('same result on both phones', R(ra) === R(rb)); ok('result card on both', await h.has('.endcard') && await g.has('.endcard')); await g.shot('sk_' + k + '_over');
    await h.ev(() => window.__party.lobby.toLobby()); await sleep(700); }
  const errs = await done(both); console.log('BAD', bad); console.log('ERRORS', JSON.stringify(errs)); process.exit(bad || errs.length ? 1 : 0);
})().catch(e => { console.log('FAIL crash ' + e.stack); process.exit(1); });
