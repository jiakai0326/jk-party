// 🔁 rel（重开网页接着玩，手机里只记最后一局）：连打几局、换房间，重开网页会不会拿到旧的一局。真按钮、真画格，纯 node
// node test/t_gmc_rel.js        全部；node test/t_gmc_rel.js tug,blast  只跑这几个
const { room, begin, run, until, host, back } = require('./lib_act'), only = (process.argv[2] || '').split(',').filter(Boolean); let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); };
// a：把这台弄成「玩过」的样子；b：读回来；新的一局读到的一定要是 z 说的（没有旧东西）
const GM = {
  tug: { a: 'tg.n.pb = 99', b: 'tg.n.pb || 0', z: v => v < 20, old: v => v >= 90 },
  blast: { a: 'blKill(S.g, bl.me, null, performance.now() - bl.local)', b: 'bl.me.alive ? 1 : 0', z: v => v === 1, old: v => v === 0 },
  flap: { a: "fl.me.alive = false; fl.dead.pb = 200; bcast({ t: 'fd', id: 'pb', x: 200 })", b: 'fl.dead.pb == null ? 1 : 0', z: v => v === 1, old: v => v === 0 },
  brawl: { a: 'br.me.dmg = 80', b: 'br.me.dmg', z: v => v < 60, old: v => v >= 80 },
  sumo: { n: 4, a: 'su.out.push("pd"); su.cars.pd.out = true', b: 'su.cars.pd.out ? 1 : 0', z: v => v === 0, old: v => v === 1 },
  slope: { a: 'sl.me.z = 25; sl.me.x = 0', b: 'sl.me.z', z: v => v < 20, old: v => v >= 20 },
  shoot: { a: "shDie('pb', 'pc')", b: 'sh.deaths.pb || 0', z: v => v === 0, old: v => v >= 1 },
  sprint: { a: 'az.s.m = 60', b: 'az.s.m', z: v => v < 40, old: v => v >= 58 },
};
const T = { tug: 4500, blast: 5000, flap: 3700, slope: 3700 };
(async () => {
  for (const g in GM) {
    if (only.length && !only.includes(g)) continue; const M = GM[g];
    try {
      const [W, ...L] = await room(M.n || 3, { seed: 5 }); const P = () => W.ph.pb, again = async t => { const h = host(Object.values(W.ph)); if (!await begin(W, Object.values(W.ph), g)) throw new Error('开不起来'); await run(W, t); return h; };
      await again(T[g] || 5000); P().x(M.a + '; 0'); await run(W, 1400); let q = await back(W, 'pb'); await run(W, 200); const v0 = q.x(M.b); say(g + ' 同一局重开：接着（证明这台真的有记）', M.old(v0), v0);
      const k1 = JSON.stringify([...W.ph.pb.ls].find(x => x[0] === 'pg.rel') || '').slice(0, 60);
      await again(900); q = await back(W, 'pb'); await run(W, 300); let v = q.x(M.b); say(g + ' 再来一局，一开始就重开：没有上一局的东西', M.z(v), v);
      await again(200); P().x('0'); q = await back(W, 'pb'); await run(W, 300); v = q.x(M.b); say(g + ' 又一局，马上重开', M.z(v), v);
      // 换房间：离开、自己开新房间、再叫别人进来
      P().x(M.a + '; 0'); await run(W, 1400); q = P(); q.x('leaveRoom')(); await run(W, 800); const c0 = W.code; q.x('createRoom')(); await until(W, () => q.st() && q.x('code') !== c0, 8000); const c1 = q.x('code'); say(g + ' 换到新房间', c1 && c1 !== c0, c0 + ' → ' + c1);
      if (M.n) { const o = q.x('me.id'); for (const id of ['pa', 'pc', 'pd']) { W.ph[id].x('leaveRoom')(); await run(W, 300); W.ph[id].x('joinRoom')(c1); await run(W, 500); } } else for (const id of ['pa', 'pc']) { W.ph[id].x('leaveRoom')(); await run(W, 300); W.ph[id].x('joinRoom')(c1); await run(W, 500); }
      W.code = c1; await run(W, 1500); await again(900); q = await back(W, 'pb'); await run(W, 300); v = q.x(M.b); say(g + ' 换了房间、同一个游戏，重开：没有别间房的东西', M.z(v), v);
      say(g + ' 没有出错', !W.err.length, W.err.slice(0, 2).join(' | ').slice(0, 300));
    } catch (e) { say(g + ' 跑得完', false, e.stack.split('\n').slice(0, 3).join(' | ')); }
  }
  // 搬家：每件东西、时间都在房主手机里。房主重开网页，不可以全部搬回屋里、时间从头来
  if (!only.length || only.includes('movers')) for (const n of [3, 1]) try {
    const [W, ...L] = await room(n, { seed: 5 }), h = host(L); await begin(W, L, 'movers', {}); await run(W, 6000); h.x('mvr.botsOff = 1; mvr.it.slice(0, 5).forEach(o => mvrLoad(mvr, o)); mvr.it[5].dm = 1; mvr.br = 1; mvr.t = 70; mvr.pen = 8; mvrTake(mvr, me.id, mvr.cl[me.id].q + 1, 6, 0); 0'); await run(W, 1600);
    const f = '[mvr.it.filter(o => o.st === 4).length, Math.round(mvr.t), mvr.pen, mvr.br, mvr.it[5].dm]', c = 'mvr.it.map(o => o.st === 4 ? JSON.stringify(o.sl) : "").join()', a = h.x(f), s = h.x(c); const q = await back(W, h.id); await run(W, 900); const b = q.x(f), nm = n > 1 ? '搬家（3 人）' : '搬家（1 人）';
    say(nm + ' 房主重开：搬上车的还在车上', b[0] === a[0] && q.x(c) === s, a + ' → ' + b); say(nm + ' 房主重开：时间、扣的秒、弄坏几件接着', b[1] >= a[1] - 2 && b[1] <= a[1] + 12 && b[2] === a[2] && b[3] === a[3] && b[4] === a[4], a + ' → ' + b);
    if (n > 1) { await run(W, 3000); const v = W.ph.pb.x(f); say(nm + ' 客人看到的一样', JSON.stringify([v[0], v[2], v[3]]) === JSON.stringify([a[0], a[2], a[3]]) && Math.abs(v[1] - q.x(f)[1]) <= 1, v + ' / ' + q.x(f)); }
    say(nm + ' 没有东西卡在半空', q.x('mvr.it.every(o => o.st === 4 || Number.isFinite(o.x + o.y + o.z)) && mvr.it[6].st !== 1 && !mvr.it[6].by.length'), q.x('mvr.it[6].st + " " + mvr.it[6].y')); say(nm + ' 没有出错', !W.err.length, W.err.slice(0, 2).join(' | ').slice(0, 300));
    const k0 = q.x('mvr.lvKey'); await q.save(st => { st.g.rn = (st.g.rn || 0) + 1; }); await run(W, 1500); const r = q.x(f); say(nm + ' 按「这关重来」：真的从头来', q.x('mvr.lvKey') !== k0 && r[0] === 0 && r[1] < 5, r + '');
    const q2 = await back(W, h.id); await run(W, 500); say(nm + ' 重来以后马上重开：没有上一次的东西', q2.x(f)[0] === 0 && q2.x(f)[1] < 8, q2.x(f) + '');
  } catch (e) { say('搬家 跑得完', false, e.stack.split('\n').slice(0, 3).join(' | ')); }
  console.log(bad ? `\n❌ ${bad} 个不对` : '\n✅ 全部对'); process.exit(bad ? 1 : 0);
})();
