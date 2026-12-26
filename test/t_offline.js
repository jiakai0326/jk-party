// ✈️ 离线模式（2026-12-16）：没网也能一个人对电脑玩。服务器在手机里面（src/offline.js），不碰网络。
const { boot, client, sleep, done, pick } = require('./lib');
const path = require('path');
(async () => {
  await boot({ lat: 20 });
  const h = await client('Jia Kai');
  const say = (t, ok, x = '') => console.log((ok ? 'ok   ' : 'FAIL ') + t, x);
  // 在线首页有「离线玩」的按钮
  await h.ev(() => window.__party.x('home')()); await sleep(400);
  await h.click('[data-nav=me]'); say('online home shows offline button', await h.has('#offOn')); await h.click('[data-nav=hall]');
  // 按了之后：重新载入，变离线模式；之后整个页面完全不准上网
  // 页面本身、字体、脚本可以（真手机上由 sw.js 存起来）；房间 / 数据库 / realtime / 直连一个都不准
  const net = []; await h.page.route('**/*', r => { const q = r.request(), t = q.resourceType(); if (['document', 'script', 'stylesheet', 'font', 'image'].includes(t)) return r.continue(); net.push(t + ' ' + q.url()); return r.abort(); });
  const until = async (f, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(100); } return v; };
  await h.click('#offOn', 0); await until(() => h.ev(() => window.__jkOff === 'flag' && !!document.querySelector('#offGo')), 20000); await sleep(400); // 按了会重新载入整页：等它真的开好（以前固定等 1.5 秒，电脑忙就红）
  say('offline mode on', await h.ev(() => window.__jkOff) === 'flag');
  say('offline home', await h.has('#offGo') && !(await h.has('#hall')));
  await h.click('#offGo', 0); await until(() => h.ev(() => !!(window.__party.state() || {}).code), 10000); await sleep(1200);
  const st = await h.st();
  say('offline room code starts with OF', /^OF[A-Z]{2}$/.test(st.code), st.code);
  say('two computer players added', st.players.filter(p => p.bot).length === 2, st.players.map(p => p.name).join(','));
  say('no invite button', !(await h.has('#invite')));
  await pick(h); const tiles = await h.ev(() => [...document.querySelectorAll('#allTiles .gt')].map(t => t.dataset.game));
  say('lobby only shows offline games', !tiles.some(k => ['cam', 'pong', 'hao', 'bow', 'hoop', 'zap', 'wolf', 'spy', 'draw'].includes(k)) && tiles.length >= 30, tiles.length);
  await h.page.screenshot({ path: path.join(__dirname, '..', 'shots', 'off_lobby.png') });
  // 每个离线游戏都开一次：开得起来、没有错误
  const bad = [];
  for (const k of tiles) {
    await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(150);
    await h.ev(() => window.__party.lobby.start()); await sleep(1300);
    const s = await h.st(); if (s.phase === 'lobby' || s.game !== k) bad.push(k + ':nostart');
    await h.ev(() => window.__party.lobby.toLobby()); await until(async () => (await h.st()).phase === 'lobby', 6000); await sleep(300); // 跟 t_all 一样：最多等 6 秒
    if ((await h.st()).phase !== 'lobby') bad.push(k + ':noback');
  }
  say('every offline game starts', bad.length === 0, JSON.stringify(bad));
  // 玩一局拔河到结束，数据表（离线版）有记
  await h.ev(() => window.__party.lobby.pickGame('tug')); await sleep(200); await h.ev(() => window.__party.lobby.start()); await sleep(800);
  await h.ev(id => { const P = window.__party; P.save(st => { P.x('award')(st, [id]); }); }, await h.ev(() => window.__party.me.id)); await sleep(800);
  const sb = await h.ev(async () => (await window.__party.x('sb').rpc('party_stat_board', {})).data);
  say('offline stats recorded', sb.length === 1 && sb[0].plays >= 1, JSON.stringify(sb));
  // 重新载入：还在同一个离线房间
  await h.page.reload(); await sleep(1500);
  say('reload keeps offline room', (await h.st()).code === st.code);
  say('no network used', net.length === 0, net.slice(0, 5).join(' '));
  // 回到联机
  await h.ev(() => window.__party.x('home')()); await sleep(300); await h.page.unroute('**/*');
  await h.click('#offOff', 1500); say('back online', (await h.ev(() => window.__jkOff)) === '' && (await h.has('#hall')));
  console.log('ERRORS', JSON.stringify(await done([h])));
})();
