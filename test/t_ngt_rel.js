// 🔁 重开网页接着玩（之前没查的）：乒乓、投篮、一人一个方向、抢凳子。房主重开一次、客人重开一次。真按钮、真画格，纯 node
// node test/t_ngt_rel.js        全部；node test/t_ngt_rel.js pong,bball  只跑这几个
const { room, begin, run, until, host, back, play, idle, over } = require('./lib_act'), only = (process.argv[2] || '').split(',').filter(Boolean); let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); }, all = W => Object.values(W.ph), H = W => host(all(W)), other = W => all(W).find(p => p !== H(W));
// 乒乓：球到了就挥（照画面上的时机），真的走 pqFire
const swing = (W, p) => { p.sw = 1; const go = () => { if (!p.sw || p.dead) return; try { p.x("pq && pq.shot && pq.shot.to === me.id && !pq.shot.pend && pq.lock[me.id] !== pq.shot.k && pqU(pq.shot, performance.now()) >= 0.95 && pqFire(0.1, 0.3), 0"); } catch {} p.w.setTimeout(go, 30); }; go(); };
const T = {
  async pong() {
    for (const who of ['房主', '客人', '换房主']) {
      const [W, ...L] = await room(2, { seed: 4 }); await begin(W, L, 'pong'); await run(W, 3500); L.forEach(p => swing(W, p)); await run(W, 9000); L.forEach(p => (p.sw = 0)); // 打几下，再放掉：记一分
      const sum = () => { const h = W.db().g.hits || {}; return Object.values(h).reduce((a, b) => a + b, 0); }; if (!await until(W, () => sum() >= 4, 15000)) { say('乒乓 ' + who + '：打不到球，测试没有用', false, JSON.stringify(W.db().g.hits)); continue; }
      const n0 = sum(), k0 = W.db().g.k, h = H(W), o = other(W); if (who === '换房主') { h.lobby.giveHost(o.id); await until(W, () => H(W) === o, 5000); } else await back(W, (who === '房主' ? h : o).id);
      await until(W, () => W.db().g.k > k0 || over(W.db()), 20000); say(`乒乓 ${who}重开后：打了几下不会变少`, sum() >= n0, n0 + ' → ' + sum());
    }
    // 客人之前太早挥过第 k 球；房主重开后球的号码不可以又从 1 数起，撞到就挥了没反应
    const [W, ...L] = await room(2, { seed: 6 }); await begin(W, L, 'pong'); await run(W, 6000); const o = other(W), hid = H(W).id, was = new Set(); for (const e = W.now + 12000; W.now < e; await run(W, 100)) { const k = o.x('pq.shot && pq.shot.k'); if (k) was.add(k); } await back(W, hid); let hit = 0, seen = 0, clr = 0; // clr：旧的那一球先收掉，之后才算新的
    for (const e = W.now + 14000; W.now < e && !over(W.db()); await run(W, 100)) { const k = o.x('pq.shot && pq.shot.k'); if (!k) clr = 1; else if (clr) { seen++; if (was.has(k)) hit++; } } say('乒乓 房主重开后：新的球不会用回旧的号码', seen > 5 && !hit, `看了 ${seen} 次，撞到 ${hit} 次`);
  },
  async bball() {
    for (const who of ['房主', '客人']) {
      const [W, ...L] = await room(4, { seed: 5 }); await begin(W, L, 'bball'); await run(W, 3500); L.forEach(p => play(W, p)); await run(W, 25000); const id = (who === '房主' ? H(W) : other(W)).id, sc = () => JSON.stringify(W.db().g.score), s0 = sc(), t = p => p.x("fx.tk('kb:' + S.g.seed)"), r0 = W.ph[id]; const q = await back(W, id), ts = all(W).filter(p => p.st()).map(t); play(W, q);
      say(`投篮 ${who}重开：时间接着走`, Math.max(...ts) - Math.min(...ts) < 1500, ts.map(x => Math.round(x / 100) / 10)); const a = JSON.parse(s0), b = W.db().g.score; say(`投篮 ${who}重开：分数还在`, Object.keys(a).every(k => (b[k] || 0) >= a[k]), s0 + ' → ' + sc()); say(`投篮 ${who}重开：打得完`, await until(W, () => over(W.db()), 160000));
    }
  },
  async snakec() {
    for (const who of ['房主', '客人']) {
      const [W, ...L] = await room(3, { seed: 7 }); await begin(W, L, 'snakec'); await run(W, 4500); H(W).x('co.h.got = 3; co.h.body = [[5,9],[5,10],[5,11],[6,11],[7,11],[8,11]], 0'); await run(W, 1500); const id = (who === '房主' ? H(W) : other(W)).id, n0 = W.ph[id].x('co.rx.n'), b0 = W.ph[id].x('co.rx.b.length'); const q = await back(W, id); await until(W, () => q.x('!!(co && co.rx)'), 5000); await run(W, 600); const n = all(W).map(p => p.x('co && co.rx ? co.rx.n : -1')); say(`一人一个方向 ${who}重开：吃了几个还在`, n0 >= 3 && n.every(x => x >= n0), n0 + ' → ' + n + '（蛇长 ' + b0 / 2 + ' → ' + q.x('co.rx.b.length') / 2 + '）');
    }
  },
  async chairs() {
    for (const who of ['房主', '客人']) {
      const [W, ...L] = await room(4, { seed: 8 }); await begin(W, L, 'chairs'); const grab = () => all(W).forEach(p => { if (p.st() && p.st().g && p.st().g.ph === 'grab') { const b = p.root.querySelector('#chGo'); if (b && b.onpointerdown) b.onpointerdown({ preventDefault() {} }); } }); let n = 0, ok = false;
      for (const e = W.now + 90000; W.now < e; ) { grab(); await run(W, 300); if (n < 2 && W.db().g.ph === (n ? 'grab' : 'music') && W.now > e - 88000 + n * 8000) { n++; await back(W, (who === '房主' ? H(W) : other(W)).id); } if (over(W.db())) { ok = true; break; } }
      const g = W.db().g, ids = [...g.alive, ...g.out]; say(`抢凳子 ${who}重开两次：打得完，每个人都有名次、没有重复`, ok && n === 2 && ids.length === 4 && new Set(ids).size === 4, ids + ' 重开 ' + n);
    }
  },
};
(async () => { for (const k in T) { if (only.length && !only.includes(k)) continue; try { await T[k](); } catch (e) { say(k, false, e.stack.split('\n').slice(0, 3).join(' | ')); } } console.log(bad ? `=== ${bad} 个没过` : '=== ALL OK'); process.exit(bad ? 1 : 0); })();
