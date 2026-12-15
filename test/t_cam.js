// 📸 镜头大逃杀：假镜头开得起来、脸传得过去、走近按号码会杀人、按错要等、杀到剩一个就结束；一个人开局有电脑陪
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const tp = (c, x, y) => c.ev(([x, y]) => { const cm = window.__party.x('cm'), p = cm.pos[window.__party.me.id]; p.x = p.tx = x; p.y = p.ty = y; }, [x, y]);
// 在页面里找一个旁边的空位：不在墙里、在圈里、跟 (tx,ty) 中间没有墙
const spot = (c, tx, ty, d) => c.ev(([tx, ty, d]) => { const P = window.__party, cm = P.x('cm'), los = P.x('cmLos'), hit = P.x('cmWallHit');
  for (let i = 0; i < 72; i++) { const an = i * 0.35 + 0.2, q = { x: tx + Math.cos(an) * d, y: ty + Math.sin(an) * d }, q2 = { ...q }; hit(q2);
    if (Math.hypot(q.x - q2.x, q.y - q2.y) < 0.5 && Math.hypot(q.x, q.y) < 520 && los({ x: tx, y: ty }, q)) return q; } return null; }, [tx, ty, d]);
const clear = (c, x, y) => c.ev(([x, y]) => { const q = { x, y }; window.__party.x('cmWallHit')(q); return q; }, [x, y]);
const typeNum = async (c, n) => { for (const d of String(n)) { await c.page.dispatchEvent(`[data-ck="${d}"]`, 'pointerdown'); await sleep(80); } };
(async () => {
  await boot({ lat: 30, args: FAKE });
  const perm = ['camera', 'microphone'];
  const a = await client('Jia Kai', { perm }); const code = (await a.st()).code;
  const b = await client('小明', { room: code, perm }), c = await client('阿强', { room: code, perm }); await sleep(800);
  await a.ev(() => { window.__party.lobby.pickGame('cam'); }); await sleep(300); await a.ev(() => window.__party.lobby.start()); await sleep(2500);
  let st = await b.st(); const g0 = st.g, ids = { a: await a.ev(() => window.__party.me.id), b: await b.ev(() => window.__party.me.id), c: await c.ev(() => window.__party.me.id) };
  console.log('started', st.phase === 'play' && st.game === 'cam', 'players', g0.ids.length, 'bots', g0.ids.filter(id => id.startsWith('bot')).length, 'unique nums', new Set(Object.values(g0.num)).size === g0.ids.length);
  console.log('camera on', await a.ev(() => !!window.__party.x('cm').stream), await b.ev(() => !!window.__party.x('cm').stream), 'keypad', await b.has('[data-ck="5"]'), 'canvas', await b.has('#cmcv canvas'), 'walls', await b.ev(() => window.__party.x('cm').walls.length));
  await sleep(3500); // 等倒数完 + 脸传过去
  console.log('3D on', await b.ev(() => !!window.__party.x('cm').r3), await b.has('#cmcv canvas.cm3d'));
  console.log('faces received', await a.ev(id => !!window.__party.x('cm').face[id], ids.b), await c.ev(id => !!window.__party.x('cm').face[id], ids.a));
  await b.shot('cam_b_start');
  // 按错：远远的号码
  await tp(a, 0, -400); await tp(b, 0, 400); await tp(c, 400, 0); await sleep(600);
  st = await b.st(); await typeNum(b, st.g.num[ids.a]); await sleep(600);
  console.log('far shot misses', !(await a.st()).g.dead[ids.a], 'cooldown', await b.ev(() => window.__party.x('cm').cd > Date.now()));
  await sleep(2700);
  // 走近：小明到 Jia Kai 旁边，按他的号码
  const pa = await clear(a, 0, -400); await tp(a, pa.x, pa.y); const nb = await spot(b, pa.x, pa.y, 130); await tp(b, nb.x, nb.y); await sleep(700); await b.shot('cam_b_near');
  const oldB = (await b.st()).g.num[ids.b]; st = await b.st(); await typeNum(b, st.g.num[ids.a]); await sleep(1200);
  st = await c.st(); console.log('near shot kills', !!st.g.dead[ids.a], 'killer', st.g.killer[ids.a] === ids.b, 'killer num changed', st.g.num[ids.b] !== oldB, 'kills', st.g.kills[ids.b]);
  await a.shot('cam_a_dead');
  // 墙：小明和阿强隔着一面墙，很近也看不到
  const wall = await b.ev(() => window.__party.x('cm').walls.find(w => !w.box && Math.hypot(w.x, w.y) < 450));
  const off = wall.hw > wall.hh ? [0, wall.hh + 45] : [wall.hw + 45, 0];
  await tp(b, wall.x - off[0], wall.y - off[1]); await tp(c, wall.x + off[0], wall.y + off[1]); await sleep(800);
  console.log('wall blocks sight', await b.ev(id => window.__party.x('cmSee')(window.__party.me.id, id), ids.c) === 0, 'dist', Math.round(Math.hypot(off[0], off[1]) * 2));
  await b.shot('cam_b_wall');
  await tp(b, wall.x, wall.y); await sleep(300); const inW = await b.ev(() => { const P = window.__party, w = P.x('cm').walls, p = P.x('cm').pos[P.me.id]; return w.some(o => Math.abs(p.x - o.x) < o.hw && Math.abs(p.y - o.y) < o.hh); });
  console.log('cannot stand in wall', !inW);
  // 草丛：阿强躲进草丛，小明在远一点（>120 <300）看不到他
  const bush = await c.ev(() => window.__party.x('cm').bushes[0]);
  const f200 = await spot(b, bush.x, bush.y, 200), ux = (f200.x - bush.x) / 200, uy = (f200.y - bush.y) / 200;
  await tp(c, bush.x, bush.y); await tp(b, f200.x, f200.y); await sleep(800);
  console.log('hidden in bush', await b.ev(id => window.__party.x('cmSee')(window.__party.me.id, id), ids.c) === 0);
  await tp(b, bush.x + ux * 90, bush.y + uy * 90); await sleep(700);
  console.log('seen up close', await b.ev(id => window.__party.x('cmSee')(window.__party.me.id, id), ids.c) === 2);
  st = await b.st(); await typeNum(b, st.g.num[ids.c]); await sleep(1500);
  st = await a.st(); console.log('game over', st.g.ph === 'over', 'winner', st.g.rank[0] === ids.b, 'rank', st.g.rank.length);
  await b.shot('cam_b_end');
  // 一个人开：有 2 个电脑，电脑会走
  await a.ev(() => window.__party.lobby.toLobby()); await sleep(800);
  await done([a, b, c]);
  await boot({ lat: 0, args: FAKE });
  const s = await client('独自', { perm }); await s.ev(() => window.__party.lobby.pickGame('cam')); await sleep(200); await s.ev(() => window.__party.lobby.start()); await sleep(1500);
  const sg = (await s.st()).g, bot = sg.ids.find(id => id.startsWith('bot'));
  const p0 = await s.ev(id => ({ ...window.__party.x('cm').pos[id] }), bot); await sleep(4500); const p1 = await s.ev(id => ({ ...window.__party.x('cm').pos[id] }), bot);
  console.log('solo players', sg.ids.length, 'bot moves', Math.hypot(p1.x - p0.x, p1.y - p0.y) > 50);
  await s.shot('cam_solo');
  console.log('ERRORS', JSON.stringify(await done([s])));
})();
