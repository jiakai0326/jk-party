// 🔢 头顶号码：3D 起得来、四位数号码、正面才看得到（背面 / 墙 / 烟都挡）、按错等 3 秒、按对杀人 + 3 秒复活换号码、
// 📷 拍照、🔭 望远镜、先 7 杀结束；一个人有电脑，电脑看到你的正面会按你
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const tp = (c, id, x, y, a) => c.ev(([id, x, y, a]) => { const p = window.__party.x('hm').pos[id]; p.x = p.tx = x; p.y = p.ty = y; p.a = p.ta = a; }, [id, x, y, a]);
const canRead = (c, v, t) => c.ev(([v, t]) => { const hm = window.__party.x('hm'); return window.__party.x('hmCanRead')(hm.pos[v], hm.pos[t], 900, 0.3); }, [v, t]);
const typeNum = async (c, n) => { for (const d of String(n)) { await c.page.dispatchEvent(`[data-hk="${d}"]`, 'pointerdown'); await sleep(70); } };
(async () => {
  await boot({ lat: 30, args: FAKE });
  const a = await client('Jia Kai'); const code = (await a.st()).code;
  const b = await client('小明', { room: code }); await sleep(800);
  await a.ev(() => window.__party.lobby.pickGame('hao')); await sleep(300); await a.ev(() => window.__party.lobby.start()); await sleep(2500);
  let st = await b.st(); const g0 = st.g, A = await a.ev(() => window.__party.me.id), B = await b.ev(() => window.__party.me.id);
  console.log('started', st.phase === 'play' && st.game === 'hao', 'players', g0.ids.length, 'bots', g0.ids.filter(id => id.startsWith('bot')).length, '4-digit unique', Object.values(g0.num).every(n => /^\d{4}$/.test(n)) && new Set(Object.values(g0.num)).size === 4);
  await sleep(2500);
  console.log('3D on', await b.ev(() => !!window.__party.x('hm').r3), await b.has('#hmcv canvas.cm3d'), 'keypad', await b.has('[data-hk="5"]'), 'items', await b.has('#hmSmoke'), await b.has('#hmPhotoBtn'), await b.has('#hmZoom'));
  // 把电脑搬远，免得它们乱杀；两个人面对面
  const bots = g0.ids.filter(id => id.startsWith('bot'));
  const park = async () => { for (const [i, id] of bots.entries()) await tp(a, id, -780 + i * 40, 780, 1.57); };
  const it0 = (await a.st()).g.items || [];
  console.log('items at start', it0.length, 'types ok', it0.every(it => ['zoom', 'smoke', 'film', 'mask', 'shoe'].includes(it.ty)), 'on map', it0.every(it => Math.abs(it.x) < 900 && Math.abs(it.y) < 900));
  console.log('3D items drawn', await b.ev(() => Object.keys(window.__party.x('hm').r3.it || {}).length));
  // 先把道具收走、房主不再放，免得乱捡影响下面的测试
  await a.ev(() => { const P = window.__party; P.x('hm').itemT = 1e15; P.x('save')(st => { st.g.items = []; }); }); await sleep(400);
  await a.ev(() => { const hm = window.__party.x('hm'); hm.bots = {}; }); await park();
  for (const c of [a, b]) { await tp(c, A, -250, -250, 0); await tp(c, B, -50, -250, Math.PI); }
  await sleep(600); await park();
  console.log('face to face: b reads a', await canRead(b, B, A), 'a reads b', await canRead(a, A, B), 'b sees eye warning', await b.ev(() => window.__party.x('hmSeenBy')(window.__party.state().g)) >= 1);
  await b.shot('hao_face');
  await tp(a, A, -250, -250, Math.PI); await sleep(500); // Jia Kai 转身
  console.log('back turned -> cannot read', !(await canRead(b, B, A)));
  await tp(a, A, -250, -250, 0); await sleep(400);
  // 墙后面：十字矮墙 (0,-400)，一个在上一个在下
  console.log('wall blocks', !(await b.ev(() => { const P = window.__party, hm = P.x('hm'); return P.x('hmCanRead')({ x: 0, y: -330, a: -Math.PI / 2 }, { x: 0, y: -470, a: Math.PI / 2 }, 900, 0.3); })));
  // 按错
  await typeNum(b, '0000'); await sleep(500);
  console.log('wrong -> cooldown', await b.ev(() => window.__party.x('hm').cd > Date.now()));
  await sleep(3100);
  // 按对
  st = await b.st(); const nA = st.g.num[A]; await typeNum(b, nA); await sleep(900);
  st = await a.st(); console.log('kill', !!st.g.dead[A], 'kills', st.g.kills[B], 'new number', st.g.num[A] !== nA, 'old number gone', !Object.values(st.g.num).includes(nA));
  await a.shot('hao_dead');
  await sleep(3800); await park();
  st = await a.st(); const pa = await a.ev(id => ({ ...window.__party.x('hm').pos[id] }), A);
  console.log('respawn', !st.g.dead[A], 'life', st.g.life[A], 'moved to spawn', Math.hypot(pa.x + 250, pa.y + 250) > 50);
  // 烟雾挡住
  await park(); for (const c of [a, b]) { await tp(c, A, -250, -250, 0); await tp(c, B, -50, -250, Math.PI); } await sleep(500);
  console.log('before smoke read', await canRead(b, B, A));
  await a.ev(() => window.__party.x('hmSmoke')()); await sleep(700);
  console.log('smoke blocks', !(await canRead(b, B, A)), 'smoke used', await a.ev(() => window.__party.x('hm').smokeLeft === 0));
  await b.shot('hao_smoke');
  // 拍照
  await b.page.dispatchEvent('#hmPhotoBtn', 'pointerdown'); await sleep(400);
  console.log('photo shown', await b.has('#hmPhoto'), 'left', await b.ev(() => window.__party.x('hm').photoLeft), 'jpeg', await b.ev(() => (document.querySelector('#hmPhoto') || {}).src.startsWith('data:image/jpeg')));
  await b.page.dispatchEvent('#hmPhoto', 'pointerdown'); await sleep(300); console.log('photo big', await b.has('#hmPhoto.big')); await b.shot('hao_photo');
  await sleep(6200); console.log('photo gone', !(await b.has('#hmPhoto')));
  // 望远镜：没捡到不能用；走过去捡
  await b.page.dispatchEvent('#hmZoom', 'pointerdown'); await sleep(300); console.log('no binoculars -> no zoom', await b.ev(() => window.__party.x('hm').r3.cam.fov) === 68, 'btn dim', await b.has('#hmZoom.dis'));
  const put = (ty, x, y, i) => a.ev(([ty, x, y, i]) => window.__party.x('save')(st => { st.g.items.push({ i, ty, x, y }); }), [ty, x, y, i]);
  const pb = await b.ev(id => ({ ...window.__party.x('hm').pos[id] }), B);
  await put('zoom', Math.round(pb.x), Math.round(pb.y), 901); await sleep(1200);
  st = await a.st(); console.log('picked zoom', !st.g.items.some(it => it.i === 901), 'pick log', JSON.stringify((st.g.picks || []).slice(-1).map(p => [p.by === B, p.ty])), 'has 25s', await b.ev(() => { const hm = window.__party.x('hm'); return Math.round((hm.zoomTo - performance.now()) / 1000); }));
  await b.page.dispatchEvent('#hmZoom', 'pointerdown'); await sleep(300); console.log('zoom fov', await b.ev(() => window.__party.x('hm').r3.cam.fov), 'btn text', await b.ev(() => document.querySelector('#hmZoom').textContent));
  await b.shot('hao_zoom'); await b.page.dispatchEvent('#hmZoom', 'pointerdown');
  // 其他道具：烟雾 +1、胶卷 +2、跑鞋、面具（别人看不到我的号码）
  await a.ev(() => { const P = window.__party, hm = P.x('hm'); for (const id of Object.keys(hm.bots)) hm.bots[id].know = {}; hm.botsOff = 1; }); await park();
  const before = await b.ev(() => { const hm = window.__party.x('hm'); return [hm.smokeLeft, hm.photoLeft]; });
  await put('smoke', Math.round(pb.x), Math.round(pb.y), 902); await sleep(900); await put('film', Math.round(pb.x), Math.round(pb.y), 903); await sleep(900); await put('shoe', Math.round(pb.x), Math.round(pb.y), 904); await sleep(900);
  const after = await b.ev(() => { const hm = window.__party.x('hm'); return [hm.smokeLeft, hm.photoLeft, hm.shoeTo > performance.now()]; });
  console.log('smoke +1', after[0] === before[0] + 1, 'film +2', after[1] === before[1] + 2, 'shoe on', after[2], 'smoke btn on', await b.ev(() => { const g = window.__party.state().g, me = window.__party.state().me || ''; const el = document.querySelector('#hmSmoke'); return el ? !el.disabled : 'dead now (bot)'; }));
  await park(); for (const c of [a, b]) { await tp(c, A, -250, -250, 0); await tp(c, B, -50, -250, Math.PI); } await sleep(400);
  console.log('a eye warning before mask', await b.ev(() => window.__party.x('hmSeenBy')(window.__party.state().g)) >= 1);
  await put('mask', -50, -250, 905); await sleep(1200);
  const mk = await a.ev(id => ((window.__party.state().g.mask || {})[id] || 0) - Date.now(), B); console.log('mask on', mk > 7000 && mk <= 10000, mk, 'eye warning gone', (await b.ev(() => window.__party.x('hmSeenBy')(window.__party.state().g))) === 0, 'a sees mask plate', await a.ev(id => window.__party.x('hm').r3.pl[id].k, B) === '🎭');
  await a.shot('hao_mask');
  // 一直杀到 7
  for (let i = 0; i < 14; i++) {
    st = await b.st(); if (st.g.ph !== 'play' || st.g.kills[B] >= 7) break;
    const t = st.g.ids.find(id => id !== B && !st.g.dead[id]); if (t) await typeNum(b, st.g.num[t]); await sleep(1500);
  }
  await sleep(800); st = await b.st();
  console.log('over at 7', st.g.ph === 'over', st.g.why, 'winner b', st.g.rank[0] === B, 'kills', st.g.kills[B]);
  await b.shot('hao_end');
  await a.ev(() => window.__party.lobby.toLobby()); await sleep(500);
  await done([a, b]);
  // 一个人 + 电脑：电脑站在你前面看着你，会按你
  await boot({ lat: 0, args: FAKE });
  const s = await client('独自'); await s.ev(() => window.__party.lobby.pickGame('hao')); await sleep(200); await s.ev(() => window.__party.lobby.start()); await sleep(5000);
  const sg = (await s.st()).g, S1 = await s.ev(() => window.__party.me.id), bot = sg.ids.find(id => id.startsWith('bot'));
  const q0 = await s.ev(id => ({ ...window.__party.x('hm').pos[id] }), sg.ids.find(id => id.startsWith('bot') && id !== bot)); await sleep(1500);
  const q1 = await s.ev(id => ({ ...window.__party.x('hm').pos[id] }), sg.ids.find(id => id.startsWith('bot') && id !== bot));
  let died = false;
  for (let i = 0; i < 24 && !died; i++) {
    await s.ev(([me, bot]) => { const hm = window.__party.x('hm'), b = hm.bots[bot]; if (b) b.pause = performance.now() + 2000; const p = hm.pos[me], q = hm.pos[bot]; p.x = p.tx = 120; p.y = p.ty = 250; p.a = p.ta = 0; q.x = q.tx = 300; q.y = q.ty = 250; q.a = q.ta = Math.PI; }, [S1, bot]);
    await sleep(500); died = (await s.st()).g.deaths[S1] > 0;
  }
  console.log('solo players', sg.ids.length, 'bots move', Math.hypot(q1.x - q0.x, q1.y - q0.y) > 20, 'bot killed me', died);
  await s.shot('hao_solo');
  console.log('ERRORS', JSON.stringify(await done([s])));
})();
