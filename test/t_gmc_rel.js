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
  // 别的「只有手机里才有」的东西：重开网页要接着。set：弄成打到一半；f：读一个数字表；ok(前, 后)
  const near = (a, b, d) => Math.abs(a - b) <= d, REL = {
    snake: { t: 4300, o: { mode: 'land' }, set: 'for (let i = 500; i < 560; i++) if (!sn.own[i]) sn.own[i] = 1; sn.kills.pa = 3; if (me.id === "pb") snDie(S.g, sn.mine.pb, "pc")', f: '[sn.own.filter(v => v && v !== ROCK).length, sn.out.pb == null ? 0 : 1, sn.kills.pa, sn.mine.pb && sn.mine.pb.alive ? 1 : 0, Math.round((performance.now() - sn.local) / 1000)]', ok: (a, b) => b[0] >= a[0] - 3 && b[0] > 50 && b[1] === 1 && b[2] >= 3 && b[3] === 0 && near(a[4], b[4], 5) },
    snake2: { g: 'snake', t: 9000, o: { mode: 'grow' }, set: 'const s = sn.mine[me.id]; if (s) { s.alive = true; s.cells = Array.from({ length: 14 }, (_, i) => [10 + i, 10]); s.dir = 3; s.best = me.id === "pa" ? 20 : 14; } sn.best.pa = 20; sn.kills.pa = 2', f: '[sn.mine[me.id].best, sn.best.pa, sn.kills.pa, Math.round((performance.now() - sn.local) / 1000)]', ok: (a, b) => b[0] >= 14 && b[1] >= 20 && b[2] >= 2 && near(a[3], b[3], 5) },
    fart: { t: 9000, set: "ft.rings[0].y = -900; ft.rings[0].x = ft.c.cx(-900); ft.rings[0].lives = 2; ft.gone.add('s1')", f: "[Math.round(ft.rings[0].y), ft.rings[0].lives, ft.gone.has('s1') ? 1 : 0, Math.round(fx.t(`fart:${S.gid}:${S.g.seed}`) / 1000)]", ok: (a, b) => b[0] < -500 && b[1] <= 2 && b[2] === 1 && near(a[3], b[3], 4) },
    horde: { t: 9000, set: 'hrdStatOf("pa").k = 30; hrdStatOf("pa").d = 900; hrdStatOf("pc").k = 12; hrd.up.dmg = 1.5625; hrd.up.pierce = 1; hrd.mx.pc = 140; hrd.hp.pc = 135; hrd.gates[0] = 40', f: '[hrdStatOf("pa").k, hrdStatOf("pc").k, hrd.up.dmg, hrd.up.pierce, hrd.mx.pc, Math.round(hrd.gates[0])]', ok: (a, b) => b[0] >= 30 && b[1] >= 12 && b[2] === 1.5625 && b[3] === 1 && b[4] === 140 && b[5] <= 60 },
    snipe: { t: 9000, o: { kind: 'ffa' }, set: 'zj.hp.pb = 45; zj.hp.pc = 30; zj.ar.pc = 20; zj.taken[0] = zj.htaken[0] = 1', f: '[zj.hp.pb, zj.hp.pc, zj.ar.pc, zj.taken[0] ? 1 : 0]', ok: (a, b) => b[0] <= 45 && b[1] <= 30 && b[2] <= 20 && b[3] === 1 },
    tetris: { t: 6000, set: 'for (let i = 150; i < 199; i++) tt.b[i] = 7; tt.lines = 9; tt.garb = 2', f: '[tt.b.filter(v => v >= 0).length, tt.lines, tt.garb, Math.round(fx.t("tt:" + S.g.seed) / 1000)]', ok: (a, b) => b[0] >= 49 && b[1] === 9 && b[2] === 2 && near(a[3], b[3], 4) },
    wall: { t: 5200, o: { mode: 'ffa', laps: 1 }, set: 'wal.me.x = wal.me.tx = 1.1; wal.me.p = 2; wal.aim.x = -0.7', f: '[S.g.hide.includes(me.id) ? wal.me.x : 1.1, S.g.hide.includes(me.id) ? wal.me.p : 2, S.g.hide.includes(me.id) ? -0.7 : wal.aim.x, S.g.tn, Math.round((rNow() - S.g.at) / 1000)]', ok: (a, b) => near(b[0], 1.1, 0.1) && b[1] === 2 && near(b[2], -0.7, 0.1) && b[3] === a[3] && near(a[4], b[4], 5) },
    mole: { t: 9000, set: 'moApply(0, "pa"); moApply(1, "pb"); mo.score.pa = 12; mo.score.pb = 7', f: '[mo.score.pa || 0, mo.score.pb || 0, mo.got[0] === true ? 1 : 0, Math.round(fx.t("mo:" + S.g.seed) / 1000)]', ok: (a, b) => b[0] >= 12 && b[1] >= 7 && b[2] === 1 && near(a[3], b[3], 4) },
  };
  for (const g in REL) for (const who of ['房主', '客人']) { if (only.length && !only.includes(g)) continue; const M = REL[g]; try {
    const [W, ...L] = await room(3, { seed: 5 }); const G0 = M.g || g; if (!await begin(W, L, G0, M.o || {})) throw new Error('开不起来'); await run(W, M.t); const h = host(L), p = who === '房主' ? h : L.find(x => x !== h); for (const x of L) x.x(M.set + '; 0'); await run(W, 1500); const a = p.x(M.f), q = await back(W, p.id); await run(W, 700); const b = q.x(M.f); say(`${g} ${who}重开网页：接着`, M.ok(a, b), a + ' → ' + b);
    if (who === '房主') { await run(W, 2500); const o = L.find(x => x !== h), c = o.x(M.f); if (g !== 'horde' && g !== 'tetris') say(`${g} 房主重开以后，别人的也没有变`, M.ok(a, c), a + ' → ' + c); }
    say(`${g} ${who} 没有出错`, !W.err.length, W.err.slice(0, 2).join(' | ').slice(0, 300));
    await begin(W, Object.values(W.ph), G0, M.o || {}); await run(W, 1200); const r = await back(W, p.id); await run(W, 500); say(`${g} ${who}再来一局马上重开：是新的`, !M.ok(a, r.x(M.f)), r.x(M.f) + '');
  } catch (e) { say(g + ' 跑得完', false, e.stack.split('\n').slice(0, 3).join(' | ')); } }
  if (!only.length || only.includes('horde')) { const [W, ...L] = await room(3, { seed: 5 }); await begin(W, L, 'horde', {}); await run(W, 9000); const h = host(L); h.x('hrdStatOf("pa").k = 30; hrdStatOf("pc").k = 12; 0'); await run(W, 5000); h.gone = 1; W.cut(h.id, 9e8); await until(W, () => host(L), 40000); await run(W, 1500); const n = host(L), v = n && n.x('[hrdStatOf("pa").k, hrdStatOf("pc").k]'); say('horde 房主走了：新房主接手，之前打倒几只还在', !!v && v[0] >= 30 && v[1] >= 12, v + ''); }
  console.log(bad ? `\n❌ ${bad} 个不对` : '\n✅ 全部对'); process.exit(bad ? 1 : 0);
})();
