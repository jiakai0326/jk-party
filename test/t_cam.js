// 📸 镜头大逃杀：假镜头开得起来、脸传得过去、走近按号码会杀人、按错要等、杀到剩一个就结束；一个人开局有电脑陪
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const tp = (c, x, y) => c.ev(([x, y]) => { const cm = window.__party.x('cm'), p = cm.pos[window.__party.me.id]; p.x = p.tx = x; p.y = p.ty = y; }, [x, y]);
const typeNum = async (c, n) => { for (const d of String(n)) { await c.page.dispatchEvent(`[data-ck="${d}"]`, 'pointerdown'); await sleep(80); } };
(async () => {
  await boot({ lat: 30, args: FAKE });
  const perm = ['camera', 'microphone'];
  const a = await client('Jia Kai', { perm }); const code = (await a.st()).code;
  const b = await client('小明', { room: code, perm }), c = await client('阿强', { room: code, perm }); await sleep(800);
  await a.ev(() => { window.__party.lobby.pickGame('cam'); }); await sleep(300); await a.ev(() => window.__party.lobby.start()); await sleep(2500);
  let st = await b.st(); const g0 = st.g, ids = { a: await a.ev(() => window.__party.me.id), b: await b.ev(() => window.__party.me.id), c: await c.ev(() => window.__party.me.id) };
  console.log('started', st.phase === 'play' && st.game === 'cam', 'players', g0.ids.length, 'bots', g0.ids.filter(id => id.startsWith('bot')).length, 'unique nums', new Set(Object.values(g0.num)).size === g0.ids.length);
  console.log('camera on', await a.ev(() => !!window.__party.x('cm').stream), await b.ev(() => !!window.__party.x('cm').stream), 'keypad', await b.has('[data-ck="5"]'), 'canvas', await b.has('#cmcv canvas'));
  await sleep(3500); // 等倒数完 + 脸传过去
  console.log('faces received', await a.ev(id => !!window.__party.x('cm').face[id], ids.b), await c.ev(id => !!window.__party.x('cm').face[id], ids.a));
  await b.shot('cam_b_start');
  // 按错：远远的号码
  await tp(a, 0, -400); await tp(b, 0, 400); await tp(c, 400, 0); await sleep(600);
  st = await b.st(); await typeNum(b, st.g.num[ids.a]); await sleep(600);
  console.log('far shot misses', !(await a.st()).g.dead[ids.a], 'cooldown', await b.ev(() => window.__party.x('cm').cd > Date.now()));
  await sleep(2700);
  // 走近：小明到 Jia Kai 旁边，按他的号码
  await tp(b, 120, -400); await sleep(700); await b.shot('cam_b_near');
  const oldB = (await b.st()).g.num[ids.b]; st = await b.st(); await typeNum(b, st.g.num[ids.a]); await sleep(1200);
  st = await c.st(); console.log('near shot kills', !!st.g.dead[ids.a], 'killer', st.g.killer[ids.a] === ids.b, 'killer num changed', st.g.num[ids.b] !== oldB, 'kills', st.g.kills[ids.b]);
  await a.shot('cam_a_dead');
  // 草丛：阿强躲进草丛，小明在远一点（>120 <300）看不到他
  const bush = await c.ev(() => window.__party.x('cm').bushes[0]);
  const bl = Math.hypot(bush.x, bush.y) || 1, ux = -bush.x / bl, uy = -bush.y / bl; // 往圈中间那边站，免得被圈挡住
  await tp(c, bush.x, bush.y); await tp(b, bush.x + ux * 200, bush.y + uy * 200); await sleep(800);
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
