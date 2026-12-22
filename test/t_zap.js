// 📱 真人枪战：登记颜色（颜色太像有警告）、打中对方手机扣血、爆头击倒 → 8 秒复活、复活中打不到、认不出 = 没打中、子弹 / 换弹、
// 手动模式（认人工具载不到：被打的人自己按「我中枪了」）、时间到 → 结算（杀 / 死 / 准度 / MVP / 拿分）、红蓝组队打队友不算 + 淘汰赛、
// 🎯 练枪、横屏 / 竖屏按钮不盖 HUD、镜头被拒绝的提示、离线模式不放这个游戏。
// 测试里没有真人：用 zp.fake（假装认到的人 + 胸口颜色）和 zp.fakeReg（登记时的颜色）代替模型和像素。
const { boot, client, sleep, done } = require('./lib');
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
const RED = [50, 65, 45], RED2 = [52, 61, 42], BLUE = [40, 15, -55], GREEN = [60, -50, 40], WHITE = [92, 0, 2];
const body = col => [{ box: [0.3, 0.25, 0.7, 0.95], head: [0.5, 0.15, 0.07], col }], head = col => [{ box: [0.3, 0.55, 0.7, 1], head: [0.5, 0.5, 0.08], col }];
const Z = c => c.ev(() => { const z = window.__party.x('zp'); return z && { hp: z.hp, ammo: z.ammo, rel: z.rel, dead: z.dead, out: z.out, sh: z.sh, hi: z.hi, hs: z.hs, score: z.score, msg: z.lastMsg || '', facing: z.facing, cam: !!z.stream, err: z.camErr, aim: z.aim, aimNm: z.aimNm, vis: !!z.vis }; });
const fake = (c, l) => c.ev(l => { window.__party.x('zp').fake = l; }, l);
const fakeReg = (c, col) => c.ev(col => { window.__party.x('zp').fakeReg = col; }, col);
const fire = async (c, w = 450) => { await c.page.click('#zpFire'); await sleep(w); };
const until = async (f, ms = 4000, step = 50) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const lay = c => c.ev(() => { // 按钮有没有盖住 HUD / 互相叠 / 跑出画面
  const vis = e => e && e.offsetParent !== null && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const R = (n, s) => [...document.querySelectorAll(s)].filter(vis).map(e => { const r = e.getBoundingClientRect(); return { n, x: r.left, y: r.top, w: r.width, h: r.height }; }).filter(r => r.w > 1 && r.h > 1);
  const hud = [['hp', '.zp-hp'], ['time', '.zp-time'], ['kd', '.zp-kd'], ['feed', '.zp-feed'], ['ammo', '.zp-ammo'], ['xhair', '.zp-xh'], ['tag', '.zp-tag'], ['msg', '.zp-msg.on']].flatMap(([n, s]) => R(n, s));
  const btn = [['fire', '#zpFire'], ['reload', '#zpRl'], ['tap', '#zpTap']].flatMap(([n, s]) => R(n, s)), bad = [], hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const b of btn) { if (b.x < 0 || b.y < 0 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) bad.push(b.n + ' off screen'); for (const o of hud) if (hit(b, o)) bad.push(b.n + ' covers ' + o.n); for (const o of btn) if (o.n > b.n && hit(b, o)) bad.push(b.n + ' on ' + o.n); }
  for (const a of hud) for (const o of hud) if (o.n > a.n && hit(a, o) && !['xhair', 'tag', 'msg'].includes(a.n + o.n)) bad.push(a.n + ' on ' + o.n);
  return { bad, n: hud.length + '+' + btn.length, W: innerWidth, H: innerHeight };
});
const ok = (name, v, ...x) => { console.log((v ? 'OK  ' : 'FAIL') + ' ' + name, ...x); if (!v) fails.push(name); };
const fails = [];
(async () => {
  await boot({ lat: 40, args: FAKE });
  const A = await client('Jia Kai'); const code = (await A.st()).code;
  const B = await client('小明', { room: code }), C = await client('阿强', { room: code }); await sleep(800);
  const id = { a: await A.ev(() => window.__party.me.id), b: await B.ev(() => window.__party.me.id), c: await C.ev(() => window.__party.me.id) };
  // 离线不放
  ok('not offline: zap in OFF_CAM, offOK false', await A.ev(() => window.__party.x('OFF_CAM').includes('zap') && window.__party.x('offOK')('zap') === false));
  ok('one real player → practice', await A.ev(i => window.__party.GAMES.zap.start({ players: [], opts: {} }, [i, 'botx']).mode === 'solo', id.a));
  // 准备画面（规则 + 安全提示）
  await A.ev(() => window.__party.lobby.pickGame('zap')); await sleep(300);
  await A.ev(() => window.__party.lobby.ready()); await sleep(900);
  ok('ready screen shows safety tip', await B.ev(() => { const t = (document.querySelector('#rdyBox') || {}).innerText || ''; return t.includes('看路') && t.includes('陌生人'); }));
  await B.shot('zap_ready');
  await A.ev(() => window.__party.lobby.start()); await sleep(1500);
  let st = await A.st();
  ok('started in 登记 phase', st.phase === 'play' && st.game === 'zap' && st.g.ph === 'reg' && st.g.ids.length === 3 && st.g.mode === 'ffa');
  ok('front camera on for 登记', (await until(async () => (await Z(B)).cam, 5000)) && (await Z(B)).facing === 'user', await Z(B));
  ok('reg panel + guide box', await B.has('.zp-reg #zpReg') && await B.ev(() => getComputedStyle(document.querySelector('.zp-guide')).display !== 'none'));
  // 1) 登记：每人一个颜色；两个人太像 → 警告
  await fakeReg(A, RED); await fakeReg(B, RED2); await fakeReg(C, GREEN);
  await A.page.click('#zpReg'); await sleep(500); await B.page.click('#zpReg'); await sleep(500); await C.page.click('#zpReg'); await sleep(900);
  st = await C.st();
  ok('colours saved per player', !!(st.g.col[id.a] && st.g.col[id.b] && st.g.col[id.c]) && /^#[0-9a-f]{6}$/.test(st.g.hex[id.a]), st.g.hex);
  ok('close colours warned (A ~ B)', await C.ev(() => { const w = [...document.querySelectorAll('.zp-warn')].map(e => e.innerText).join('|'); return w.includes('Jia Kai') && w.includes('小明') && !w.includes('阿强'); }));
  await B.shot('zap_reg_warn');
  await fakeReg(B, BLUE); await B.page.click('#zpReg'); await sleep(900);
  ok('re-register different colour → warning gone', !(await A.has('.zp-warn')) && (await A.st()).g.hex[id.b] !== st.g.hex[id.b]);
  await B.shot('zap_reg');
  await B.page.setViewportSize({ width: 844, height: 390 }); await sleep(500); await B.shot('zap_reg_land');
  ok('reg landscape: panel on the right, camera on the left', await B.ev(() => { const p = document.querySelector('.zp-reg').getBoundingClientRect(), v = document.querySelector('.zp-view').getBoundingClientRect(); return p.left >= v.right - 2 && p.width > 300; }));
  await B.page.setViewportSize({ width: 390, height: 760 }); await sleep(300);
  // 开打
  await A.page.click('#zpGo'); await sleep(800);
  st = await B.st(); ok('host starts → play', st.g.ph === 'play');
  ok('rear camera for play', await until(async () => { const z = await Z(B); return z.cam && z.facing === 'environment'; }, 5000));
  ok('HUD + fire / reload buttons', await A.has('.zp-root.play #zpFire') && await A.has('#zpRl') && await A.has('.zp-hp') && await A.has('.zp-ammo i'));
  await sleep(500); await A.shot('zap_countdown');
  await sleep(2700);
  // 2) 准星：前面有人就变红，认得出写名字
  await fake(A, body(BLUE)); await sleep(800);
  ok('crosshair turns red on a person + shows who', await A.has('.zp-xh.on') && (await Z(A)).aimNm.includes('小明'), (await Z(A)).aimNm);
  await A.shot('zap_hud');
  // 3) 打中 → 小明手机扣血
  await fire(A, 120); await A.shot('zap_hit'); await sleep(500);
  let zb = await Z(B), za = await Z(A);
  ok('hit → victim hp 100 → 66 on the other phone', zb.hp === 66, zb.hp);
  ok('shooter: ammo 5, 1 shot 1 hit', za.ammo === 5 && za.sh === 1 && za.hi === 1, za);
  // 4) 认不出 = 没打中
  await fake(A, body(WHITE)); await fire(A);
  ok('low confidence → no hit, says 没认出', (await Z(B)).hp === 66 && (await Z(C)).hp === 100 && (await Z(A)).msg.includes('没认出'), (await Z(A)).msg);
  await fake(A, []); await fire(A); ok('nobody under crosshair → miss', (await Z(A)).msg.includes('没打中') && (await Z(A)).hi === 1);
  // 5) 爆头 → 击倒 → 复活中打不到 → 8 秒（测试 2 秒）复活
  await B.ev(() => { window.__party.x('ZP').RESPAWN = 2; });
  await fake(A, head(BLUE)); await fire(A, 150); await A.shot('zap_kill'); await sleep(450);
  zb = await Z(B); st = await C.st();
  ok('headshot kills: victim dead', zb.dead && zb.hp === 0, zb.hp);
  ok('kill saved: kills / deaths / feed', st.g.kills[id.a] === 1 && st.g.deaths[id.b] === 1 && !!st.g.dead[id.b] && st.g.feed.some(f => f.by === id.a && f.to === id.b && f.hs === 1));
  ok('death screen on victim', await B.has('.zp-root.dead') && (await B.ev(() => document.querySelector('.zp-dead').innerText)).includes('Jia Kai'));
  await B.shot('zap_dead');
  ok('kill feed on others', (await C.ev(() => document.querySelector('.zp-feed').innerText)).includes('小明'));
  await fire(A); ok('shooting a respawning player does nothing', (await Z(A)).msg.includes('复活中'), (await Z(A)).msg);
  await sleep(2200);
  zb = await Z(B); st = await A.st();
  ok('respawn: hp 100, alive again, state cleared', !zb.dead && zb.hp === 100 && !st.g.dead[id.b], zb);
  // 6) 子弹 / 换弹
  za = await Z(A); ok('ammo after 5 shots = 1', za.ammo === 1, za.ammo);
  await A.ev(() => { window.__party.x('zp').safe = 0; }); await B.ev(() => { window.__party.x('zp').safe = 0; });
  await fake(A, []); await fire(A, 350); za = await Z(A);
  ok('empty → auto reload', za.ammo === 0 && za.rel > 0, za);
  await fire(A, 100); ok('fire during reload blocked', (await Z(A)).msg.includes('换弹') && (await Z(A)).sh === za.sh);
  await A.shot('zap_reload');
  await sleep(2200); ok('reload done → 6', (await Z(A)).ammo === 6);
  await fire(A); await A.page.click('#zpRl'); await sleep(150); ok('reload button', (await Z(A)).rel > 0); await sleep(2100); ok('reload button refills', (await Z(A)).ammo === 6);
  // 7) 手动模式：阿强的手机没有认人工具（测试挡住了下载）→ 别人跳「我中枪了」
  ok('no vision model in test → manual mode on 阿强', !(await Z(C)).vis);
  await fire(C, 250);
  ok('manual: others get 我中枪了 button', await B.has('.zp-man button') && await A.has('.zp-man button'));
  await B.shot('zap_manual');
  await B.page.click('.zp-man button'); await sleep(500);
  ok('manual: victim taps → hp -34, shooter counts the hit', (await Z(B)).hp === 66 && (await Z(C)).hi === 1, (await Z(B)).hp, (await Z(C)).hi);
  await sleep(2100); ok('manual button disappears after 2 s', !(await A.has('.zp-man button')));
  // 8) 横屏 / 竖屏：按钮不盖 HUD
  await fake(A, body(BLUE)); await sleep(500);
  let L = await lay(A); ok('portrait 390x760: no overlap', !L.bad.length, L);
  for (const [w, h] of [[844, 390], [740, 360]]) { await A.page.setViewportSize({ width: w, height: h }); await sleep(600); L = await lay(A); ok(`landscape ${w}x${h}: no overlap`, !L.bad.length, L); }
  await A.shot('zap_hud_land');
  await B.page.setViewportSize({ width: 844, height: 390 }); await B.ev(() => { window.__party.x('ZP').RESPAWN = 8; window.__party.x('zp').safe = 0; }); await sleep(400);
  await fake(A, head(BLUE)); await fire(A, 700); await B.shot('zap_dead_land'); await A.shot('zap_kill_land');
  await B.page.setViewportSize({ width: 390, height: 760 }); await A.page.setViewportSize({ width: 390, height: 760 }); await sleep(300);
  // 9) 时间到 → 结算
  await A.ev(() => { window.__party.x('ZP').DUR.t3 = 1; }); await sleep(1500);
  st = await B.st();
  ok('time up → over + results', st.g.ph === 'over' && await B.has('.zp-end table') && await C.has('.zp-end'), st.g.ph);
  ok('rank: Jia Kai first (2 kills), MVP line', st.g.rank[0] === id.a && st.g.kills[id.a] === 2 && (await B.ev(() => document.querySelector('.zp-end').innerText)).includes('MVP'));
  ok('accuracy recorded (stats from shooter)', !!st.g.st[id.a] && st.g.st[id.a].sh >= 8 && st.g.st[id.a].hi >= 3, st.g.st[id.a]);
  ok('points awarded', (st.night || {})[id.a] === 3 && st.res && st.res.game === 'zap');
  ok('camera off after the match', !(await Z(B)).cam);
  await B.shot('zap_results');
  await B.page.setViewportSize({ width: 844, height: 390 }); await sleep(400); await B.shot('zap_results_land'); await B.page.setViewportSize({ width: 390, height: 760 });
  // 10) 红蓝组队 + 淘汰赛：打队友不算、剩一队就赢
  await A.ev(() => window.__party.lobby.toLobby()); await A.ev(() => { window.__party.x('ZP').DUR.t3 = 180; }); await sleep(700);
  await A.ev(() => { window.__party.lobby.opt('zap', 'mode', 'team'); }); await sleep(300); await A.ev(() => { window.__party.lobby.opt('zap', 'life', 'elim'); }); await sleep(300);
  await A.ev(() => window.__party.lobby.pickTeam(0)); await sleep(250); await B.ev(() => window.__party.lobby.pickTeam(0)); await sleep(250); await C.ev(() => window.__party.lobby.pickTeam(1)); await sleep(300);
  await A.ev(() => window.__party.lobby.start()); await sleep(1500);
  st = await A.st(); ok('team match: A+B red, C blue, elim', st.g.mode === 'team' && st.g.team[id.a] === 0 && st.g.team[id.b] === 0 && st.g.team[id.c] === 1 && st.g.elim === 1, st.g.team);
  await fakeReg(A, RED); await fakeReg(B, BLUE); await fakeReg(C, GREEN);
  for (const c of [A, B, C]) { await c.page.click('#zpReg'); await sleep(400); } await sleep(600);
  await A.page.click('#zpGo'); await sleep(3800);
  await fake(A, body(BLUE)); await fire(A);
  ok('shooting a teammate does not count', (await Z(B)).hp === 100 && (await Z(A)).msg.includes('队友'), (await Z(A)).msg);
  await A.shot('zap_team_mate');
  await fake(A, body(GREEN)); await fire(A);
  ok('shooting the other team counts', (await Z(C)).hp === 66);
  await fake(A, head(GREEN)); await fire(A, 900);
  st = await B.st();
  ok('elim: last blue out → red team wins', st.g.ph === 'over' && st.g.winT === 0 && !!st.g.out[id.c], st.g.ph, st.g.winT);
  ok('team points to red players', (st.night || {})[id.b] >= 2 && st.res.rank[id.a] === 1 && st.res.rank[id.b] === 1 && !st.res.rank[id.c]);
  await A.shot('zap_team_end');
  // 11) 🎯 练枪 + 镜头被拒绝
  await A.ev(() => window.__party.lobby.toLobby()); await sleep(600);
  const D = await client('阿美', { room: code }); await sleep(600);
  await D.ev(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError')); });
  await A.ev(() => { window.__party.lobby.opt('zap', 'mode', 'solo'); }); await sleep(300); await A.ev(() => window.__party.lobby.start()); await sleep(1500);
  st = await A.st(); ok('practice mode starts straight away', st.g.mode === 'solo' && st.g.ph === 'play');
  ok('camera denied → friendly message', await until(() => D.ev(() => { const e = document.querySelector('.zp-root.err .zp-err'); return !!e && e.innerText.includes('镜头被拒绝') && !!document.querySelector('#zpCamRetry'); }), 4000));
  await D.shot('zap_cam_denied');
  await sleep(3300);
  await fake(A, head(null)); await fire(A); await fake(A, body(null)); await fire(A); await fake(A, []); await fire(A);
  za = await Z(A); ok('practice: headshot 30 + body 12 (streak), miss 0', za.score === 42 && za.hi === 2 && za.sh === 3, za.score);
  await A.shot('zap_practice');
  await A.ev(() => { window.__party.x('ZP').PRACT = 1; }); await sleep(2600);
  st = await A.st(); ok('practice ends → results with score', st.g.ph === 'over' && st.g.ps[id.a] && st.g.ps[id.a].sc === 42 && st.g.rank[0] === id.a && await A.has('.zp-end table'));
  await A.shot('zap_practice_end');
  const errs = await done([A, B, C, D]);
  console.log('FAILS', JSON.stringify(fails));
  console.log('ERRORS', JSON.stringify(errs).slice(0, 3000));
})();
