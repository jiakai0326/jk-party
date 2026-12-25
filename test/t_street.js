// 街头格斗：选招式的小画面（只有一圈在跑）、两个真人打完三局两胜、POWER、K.O.、旁边看的人、直的横的都画得出来
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n, x === '' ? '' : JSON.stringify(x)); };
(async () => {
  await boot({ lat: 40 });
  const h = await client('Jia Kai'), code = (await h.st()).code, g = await client('小明', { room: code }); await sleep(600); await h.click('#bot', 300); await h.click('#bot', 300);
  const hid = await h.ev(() => window.__party.me.id), gid = await g.ev(() => window.__party.me.id), G = c => c.ev(() => window.__party.state().g);
  const wait = async (n, f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await sleep(150); } console.log('waited too long: ' + n); return false; };
  const pair = (a, b) => h.ev(([a, b]) => (window.__party.x('sfStop()'), window.__party.save(st => { const q = st.g; q.pair = [a, b]; q.queue = [...q.ids.filter(i => i !== a && i !== b), a, b]; q.ch[a] = 0; q.ch[b] = 1; q.seed = Math.floor(Math.random() * 1e9); /* 换人一定换 seed，跟真的开局一样 */ })), [a, b]);
  // 画布上有几种颜色（全黑 / 全白 = 没画出来）
  const seen = c => c.ev(() => { const v = window.__party.sf().canvas, t = document.createElement('canvas'); t.width = 40; t.height = 40; const x = t.getContext('2d'); x.drawImage(v, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return s.size; });
  await h.ev(() => window.__party.lobby.pickGame('street')); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(900); await pair(hid, gid); await sleep(900);
  ok('pick page: 4 little pictures', await h.ev(() => document.querySelectorAll('.sfc canvas').length) === 4); ok('no emoji fighters left', !/🐷|🐔|🧢|👵/.test(await h.ev(() => document.querySelector('.stage, #app, body').innerText)));
  await h.ev(() => { for (let i = 0; i < 5; i++) window.__party.save(st => { st.g.bump = i; }); }); await sleep(800); await h.shot('street_pick');
  const n = await h.ev(async () => { let n = 0; const P = CanvasRenderingContext2D.prototype, F = P.clearRect; P.clearRect = function (...a) { if (this.canvas.closest && this.canvas.closest('.sfc')) n++; return F.apply(this, a); }; await new Promise(r => setTimeout(r, 2000)); P.clearRect = F; return n / 2 / 4; }); ok('pick pictures: one loop, at most 22 a second', n > 2 && n <= 22, n);
  await h.click('.sfc[data-c="2"]'); await g.click('.sfc[data-c="3"]'); ok('both picked -> fight', await wait('fight', async () => (await G(h)).ph === 'fight')); await sleep(3200);
  for (const [w, hh, t] of [[390, 844, 'p'], [844, 390, 'l'], [932, 430, 'wide']]) { await h.page.setViewportSize({ width: w, height: hh }); await sleep(700); ok('picture ' + t, await seen(h) > 25, await seen(h)); await h.shot('street_' + t); }
  await h.page.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  for (let r = 1; r <= 2; r++) { ok('round ' + r + ' running', await wait('round', async () => { const q = await G(h); return q.ph === 'fight' && q.round === r; })); await sleep(3400);
    await g.ev(() => { window.__party.sf().body[window.__party.me.id].hp = 1; }); await h.ev(() => { window.__party.sf().body[window.__party.me.id].mt = 100; }); await sleep(200); await h.page.keyboard.press(' '); await sleep(250); await h.shot('street_power' + r);
    ok('K.O. round ' + r, await wait('ko', async () => ((await G(h)).wins[hid] || 0) === r, 9000), (await G(h)).wins); await sleep(500); await g.shot('street_ko' + r); }
  const q = await G(g); ok('host wins 2 rounds, guest sees it', q.ph === 'over' && q.win === hid, [q.ph, q.win === hid]);
  await h.click('#sfNext', 900); const b = (await G(h)).ids.filter(i => i !== hid && i !== gid); await pair(b[0], b[1]); await sleep(300); await h.click('#sfGo', 300); await sleep(6500);
  const mv = c => c.ev(async () => { const F = () => { const f = window.__party.sf(); return Object.values(f.body).map(b => [Math.round(b.x), Math.round(b.y), b.st, b.hp].join()).join('|') + f.round; }, s = new Set(); for (let i = 0; i < 20; i++) { s.add(F()); await new Promise(r => setTimeout(r, 150)); } return s.size; });
  const m1 = await mv(h), m2 = await mv(g); ok('computers really move on both phones', m1 > 3 && m2 > 3, [m1, m2]);
  ok('two watchers see the computers fight', await seen(h) > 25 && await seen(g) > 25 && (await G(g)).ph !== 'pick'); await g.shot('street_watch');
  await h.ev(() => window.__party.lobby.toLobby && window.__party.lobby.toLobby()); await sleep(400);
  console.log('BAD', bad); console.log('ERRORS', JSON.stringify(await done([h, g])));
})().catch(e => { console.log('FAIL crash ' + e.stack); process.exit(1); });
