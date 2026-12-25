// 🧷 新房间的记号不可以跟游戏自己的撞：开始后菜单按钮在；选牌选到一半重画，选的还在；玩完回房间是房间那页，不是「换游戏」
const { boot, client, sleep, done } = require('./lib');
(async () => {
  let bad = 0; const say = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, x); }; await boot({ lat: 5 });
  const c = await client('家凯', { perm: ['camera'] }); await c.ev(() => { for (let i = 0; i < 4; i++) window.__party.lobby.bot(); }); await sleep(700);
  for (const k of (process.env.KEYS || 'ndg,snipe,bow,shoot,sumo,tetris,pong,mozzie').split(',')) {
    await c.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); await c.ev(() => window.__party.lobby.start()); await sleep(1800);
    const r = await c.ev(() => { const P = window.__party, u = P.ui(), menu = !!document.getElementById('menuBtn'), key = u.pk; u.pick = [1]; P.x('render')(true); P.x('render')(true); return { ph: P.state().phase, menu, same: u.pk === key, keep: JSON.stringify(u.pick) === '[1]', txt: document.getElementById('app').innerText.slice(0, 60) }; });
    say(`[${k}] started, menu button there, a redraw keeps what I picked`, r.ph === 'play' && r.menu && r.same && r.keep, JSON.stringify(r));
    await c.ev(() => window.__party.lobby.toLobby()); await sleep(500); say(`[${k}] back in the room, not on the choose page`, await c.ev(() => !!document.querySelector('.lobby #menuBtn') && !document.querySelector('#allTiles')));
  }
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', await done([])); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
