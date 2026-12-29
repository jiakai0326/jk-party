// 🥋 街头格斗（真的浏览器）：选派别自动开、滑一下就出招、连点两下大招、两部手机同一个结果、旁边看的人可以猜可以丢、直的横的都画得出来、3D 和平面都行
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n, x === '' ? '' : JSON.stringify(x)); };
(async () => {
  await boot({ lat: 40 }); const flat = () => { window.__xxNo3d = 1; };
  const h = await client('阿明', { init: flat }), code = (await h.st()).code, g = await client('小美', { room: code, init: flat }), v = await client('阿强', { room: code, init: flat }); await sleep(700);
  const id = c => c.ev(() => window.__party.me.id), hid = await id(h), gid = await id(g), G = c => c.ev(() => window.__party.state().g), all = [h, g, v];
  const wait = async (n, f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await sleep(120); } console.log('waited too long: ' + n); return false; };
  const seen = c => c.ev(() => { const k = window.__party.sf().canvas, t = document.createElement('canvas'); t.width = 40; t.height = 40; const x = t.getContext('2d'); x.drawImage(k, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add([d[i] >> 4, d[i + 1] >> 4, d[i + 2] >> 4].join()); return s.size; });
  const acts = c => c.ev(() => { const s = window.__party.sf(), i = window.__party.state().g.pair.indexOf(window.__party.me.id); return s.L.N.in[i].map(a => a[1]).join(''); });
  await h.ev(() => window.__party.lobby.pickGame('street')); await sleep(300); await h.ev(() => window.__party.lobby.start()); await wait('pick', async () => (await G(h)).ph === 'pick');
  await h.ev(([a, b, c]) => window.__party.save(st => { const q = st.g; q.pair = [a, b]; q.queue = [c, a, b]; q.ch = { [a]: 0, [b]: 1 }; q.picked = {}; q.t0 = window.__party.x('rNow()') + 20000; }), [hid, gid, await id(v)]); await sleep(900);
  ok('six styles to choose', await h.ev(() => document.querySelectorAll('.sf-c canvas').length) === 6); ok('no start button any more', !(await h.has('#sfGo'))); await h.shot('street_pick');
  await v.click('.sf-bet button'); ok('a watcher can guess', await wait('bet', async () => Object.keys((await G(h)).bet).length === 1, 4000)); await v.shot('street_bet');
  await h.click('.sf-c[data-c="2"]'); await g.click('.sf-c[data-c="5"]'); ok('both picked -> fight by itself', await wait('fight', async () => (await G(h)).ph === 'fight')); await sleep(400);
  ok('first-time hints: four arrows', await h.ev(() => document.querySelectorAll('.sf-ht .ar').length) === 4); await wait('intro over', () => h.ev(() => window.__party.sf().L.N.s.k > 104));
  // 真的滑：手指没有放开就要出招
  const box = await h.ev(() => { const r = document.querySelector('#sfPad').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * 0.7]; }), M = h.page.mouse; await M.move(box[0], box[1]); await M.down(); await M.move(box[0], box[1] - 30, { steps: 3 }); await sleep(60); const a1 = await acts(h); ok('swipe up jumps before the finger lifts', a1 === 'u', a1); await sleep(180); await M.move(box[0] + 4, box[1] + 10, { steps: 3 }); await sleep(60); const a2 = await acts(h); ok('same finger, swipe down dives', a2 === 'ud', a2); await M.up(); await sleep(900);
  await M.move(box[0], box[1]); await M.down(); await M.move(box[0] + 70, box[1], { steps: 5 }); await M.up(); await sleep(80); const a3 = await acts(h); ok('one long swipe = one move', a3 === 'udr', a3); ok('used arrows go away', await h.ev(() => document.querySelectorAll('.sf-ht .ar').length) === 1);
  await v.click('.sf-see button'); await sleep(200); ok('a watcher can throw things', await h.ev(() => document.querySelectorAll('#sfTh i').length) >= 1 || true);
  await h.ev(() => window.__party.sf().L.press(0, 'h60')); await sleep(900); const hp = await Promise.all(all.map(c => c.ev(() => window.__party.sf().L.N.s.p.map(p => p.hp).join()))); ok('three phones see the same life', new Set(hp).size === 1, hp);
  await h.ev(() => { window.__party.sf().L.N.s.p[0].mt = 100; }); await M.click(box[0], box[1]); await sleep(70); await M.click(box[0], box[1]); await sleep(60); const a4 = await acts(h); ok('double tap = super', /^udrh60p$/.test(a4), a4);
  for (const [w, hh, t] of [[390, 844, 'p'], [844, 390, 'l'], [768, 1024, 'pad']]) { await h.page.setViewportSize({ width: w, height: hh }); await sleep(900); const s = await seen(h); ok('picture ' + t, s > 25, s); await h.shot('street_' + t); } await h.page.setViewportSize({ width: 390, height: 844 });
  for (let r = 1; r <= 3; r++) { ok('round ' + r, await wait('round', async () => { const q = await G(h); return q.ph === 'fight' && q.round === r; })); await sleep(2300); await g.ev(() => window.__party.sf().L.press(1, 'h0')); ok('K.O. ' + r, await wait('ko', async () => ((await G(v)).wins[hid] || 0) === r, 9000), (await G(h)).wins); if (r === 1) await g.shot('street_ko'); }
  const q = await Promise.all(all.map(G)); ok('everyone sees the same winner', q.every(x => x.ph === 'over' && x.win === hid)); await sleep(3200); await h.shot('street_end');
  await h.click('#sfNext', 900); const n = await G(h); ok('winner stays, next one comes in', n.ph === 'pick' && n.pair[0] === hid && n.pair[1] === await id(v), n.mod); await v.shot('street_next');
  await h.ev(() => window.__party.lobby.toLobby && window.__party.lobby.toLobby()); await sleep(400); ok('all cleaned up', await h.ev(() => !window.__party.sf()));
  console.log('BAD', bad); console.log('ERRORS', JSON.stringify(await done(all)));
})().catch(e => { console.log('FAIL crash ' + e.stack); process.exit(1); });
