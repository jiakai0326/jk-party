// 🔎 15 个动作 / 对战游戏（射箭两个、拔河、笨鸟、一人一个方向、墙后有人、躲猫猫、街头格斗、相扑、小车、布丁、狙击、头顶号码、镜头）换个人来找毛病（纯 node，几部手机跑整份真的 app）。前面每一条都是先在旧的代码上红过才修，后面四条是每个游戏都走一次断线 / 锁屏 / 走人 / 连玩 3 局
// node test/t_hunt5.js [a|b|c|d 或 1,2…]（a = 个别问题，b c d = 每个游戏都走一次）；旧的：WIN_SRC=旧的 src 文件夹 node test/t_hunt5.js；只看几个游戏：H5K=bow,tug node test/t_hunt5.js 11
const A = require('./lib_act'), { room, begin, run, until } = A, SET = { a: '1,2,3,4,5,6,7,12,13', b: '8', c: '9', d: '10,11' }, only = (SET[process.argv[2]] || process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));

// 1. 射箭：射了几支以后重开网页 → 接着射，不可以从第 1 支、0 分重来（大家还要多等他一整轮）
T[1] = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src }), L = [a, b, c]; if (!await begin(W, L, 'archery')) return ok(false, '射箭开得起来'); const go = p => p.w.setInterval(() => { try { if (p.x('!!az && !az.s.over && performance.now() > az.local')) p.x('az.inp.taps.push({ x: 1, y: 1 })'); } catch {} }, 900); go(a); go(c); const iv = go(b); let q = b;
  await until(W, () => b.x('!!az && az.s.n >= 4'), 60000); const n = b.x('az.s.n'), sc = b.x('az.s.score'), sh = b.x('az.s.shots.length'); b.w.clearInterval(iv); q = await A.back(W, 'pb', { src }); await until(W, () => q.x('!!az'), 5000); await run(W, 1500);
  ok(q.x('az.s.n') >= n && q.x('az.s.score') >= sc && q.x('az.s.shots.length') >= sh, `射了 ${n} 支 ${sc} 分重开：接着（现在第 ${q.x('az.s.n') + 1} 支、${q.x('az.s.score')} 分）`); ok(q.x('performance.now() > az.local'), '不用再倒数一次');
  go(q); const end = await until(W, () => W.db().g.ph === 'done', 90000); await run(W, 3000); ok(end && W.db().g.res.pb >= sc && W.stats().every(x => x.plays === 1), `打得完，成绩每人记一次（${JSON.stringify(W.db().g.res)}）`); clean(W);
};

// 2. 弓箭：有人关掉网页走了 → 在的人都射完就下一局，不可以每一局都等满 45 秒；他中途回来还射得到
T[2] = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g, shot = (p, v) => p.x(`bwRecord(me.id, ${v}, S.g.seed, S.g.round)`), rd = async (L, v) => { for (let i = 0; i < 4; i++) { L.forEach((p, j) => shot(p, v - j)); await run(W, 1500); } };
  if (!await begin(W, [a, b, c], 'bow')) return ok(false, '弓箭开得起来'); W.cut('pc', 9e8); await run(W, 20000); await rd([a, b], 9); let t = W.now; await until(W, () => g().ph !== 'play', 60000); ok(W.now - t < 6000, `第 1 局：在的人射完就结算（多等了 ${Math.round((W.now - t) / 1000)} 秒）`);
  await until(W, () => g().ph === 'play', 15000); await run(W, 5000); await rd([a, b], 8); t = W.now; await until(W, () => g().ph !== 'play', 60000); ok(W.now - t < 6000 && g().ph === 'over' && g().rank[0] === 'pa', `第 2 局：一样（多等了 ${Math.round((W.now - t) / 1000)} 秒，${g().ph}）`); clean(W);
  { const [W, a, b, c] = await room(3, { seed: 4, src }), g = () => W.db().g, shot = (p, v) => p.x(`bwRecord(me.id, ${v}, S.g.seed, S.g.round)`); await begin(W, [a, b, c], 'bow'); await run(W, 5000); for (let i = 0; i < 4; i++) { shot(a, 6); shot(b, 5); await run(W, 1200); } W.cut('pc', 6000); await run(W, 9000); ok(g().ph === 'play', '只是断线 6 秒：还等他'); for (let i = 0; i < 4; i++) { shot(c, 9); await run(W, 1000); } await until(W, () => g().ph !== 'play', 9000); ok(g().wins.pc === 1, '回来射完，照样算他赢这局'); clean(W); }
};

// 3. 拔河：最后不到 0.3 秒点的也要算（最后 5 秒每下算 2 下，会翻盘）；自己手机写几下，成绩就是几下
T[3] = async () => {
  for (const lat of [40, 150]) {
    const [W, a, b] = await room(2, { seed: 3, src, lat }), g = () => W.db().g, el = p => p.x('tg ? (performance.now() - tg.local) / 1000 : -9'); if (!await begin(W, [a, b], 'tug')) return ok(false, '拔河开得起来'); await until(W, () => el(a) > 1, 9000); for (let i = 0; i < 20; i++) { a.x('tgHit()'); await run(W, 80); } for (let i = 0; i < 17; i++) { b.x('tgHit()'); await run(W, 80); }
    await until(W, () => el(b) > 24.72, 60000); for (let i = 0; i < 6; i++) { b.x('tgHit()'); await run(W, 35); } const n = b.x('tg.n[me.id]'); await until(W, () => g().ph === 'done', 9000); ok(n > 20 && g().taps.pb === n && g().taps.pa === a.x('tg.n[me.id]'), `网络 ${lat} ms：自己看到 ${n} 下，成绩 ${g().taps.pb} 下`); ok(g().winner === g().ids.indexOf('pb') % 2, `最后一刻反超算赢（${g().taps.pa} : ${g().taps.pb}）`); await run(W, 3000); ok(W.stats().every(x => x.plays === 1) && W.stats().length === 2, '成绩每人记一次'); clean(W);
  }
};

// 4. 头顶号码：有人关掉网页走了 → 不可以变成站着不动的靶，被人一直按、一下子就 7 杀；他回来照样玩
T[4] = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'hao')) return ok(false, '头顶号码开得起来'); a.x('hm.botsOff = 1'); await run(W, 5000); const hit = () => a.x(`hmKill('pa', S.g.num.pc)`);
  hit(); await run(W, 1000); ok(g().kills.pa === 1, '他在的时候按得到'); W.cut('pc', 60000); await run(W, 24000); const k = g().kills.pa; for (let i = 0; i < 4; i++) { hit(); await run(W, 4500); } ok(g().kills.pa === k && g().ph === 'play', `走了 24 秒：不再给分（多了 ${g().kills.pa - k} 杀）`);
  a.x('hm.botsOff = 0'); await until(W, () => W.now && !W.ph.pc.cut, 60000); await until(W, () => !(g().dead || {}).pc && a.x(`hmAlive(S.g, 'pc')`) || g().ph !== 'play', 20000); await run(W, 300); ok(g().ph === 'play', '还在打'); if (g().ph === 'play') { a.x('hm.botsOff = 1'); await until(W, () => a.x(`hmAlive(S.g, 'pc') && hmAlive(S.g, 'pa')`), 9000); const k2 = g().kills.pa; hit(); await run(W, 1000); ok(g().kills.pa === k2 + 1, '回来以后又按得到'); } clean(W);
};

// 5. 布丁：跑到一半重开网页 → 接着跑，不可以回到起点；房主重开，电脑也不可以全部回到起点；掉下去的人重开不可以又站起来
T[5] = async () => {
  const kinds = async (W, L, k) => { L.forEach(p => p.x(`window.__jkTest = 1, window.__obKinds = ${JSON.stringify(k)}, 0`)); };
  { const [W, a, b, c] = await room(3, { seed: 3, src }), L = [a, b, c], g = () => W.db().g; await kinds(W, L, ['spin', 'climb', 'floor']); if (!await begin(W, L, 'rush')) return ok(false, '布丁开得起来'); await until(W, () => a.x('!!ob && obEl(S.g) > 9'), 30000);
    b.x('Object.assign(ob.me, { x: 0, z: ob.L.cps[2].z, y: 0.1, cp: 2, best: ob.L.cps[2].z, vx: 0, vz: 0 }), 0'); await run(W, 1500); const z = b.x('ob.me.z'); const q = await A.back(W, 'pb', { src }); await until(W, () => q.x('!!ob'), 5000); await run(W, 800); ok(g().round === 1 && q.x('ob.me.z') < z + 6, `客人重开：接着跑（${Math.round(z)} → ${Math.round(q.x('ob.me.z'))}）`);
    const bots = p => p.x('Object.keys({ ...ob.bots, ...ob.pos }).filter(isBot).map(i => (ob.bots[i] || ob.pos[i]).z)'), avg = l => l.reduce((x, y) => x + y, 0) / l.length, z0 = avg(bots(a)); const h = await A.back(W, 'pa', { src }); await until(W, () => h.x('!!ob'), 5000); await run(W, 1200); if (g().round === 1) ok(avg(bots(h)) < z0 + 5, `房主重开：电脑接着跑（平均 ${Math.round(z0)} → ${Math.round(avg(bots(h)))}）`); clean(W); }
  { const [W, a, b, c] = await room(3, { seed: 4, src }), L = [a, b, c], g = () => W.db().g; await kinds(W, L, ['floor', 'climb', 'spin']); await begin(W, L, 'rush'); await until(W, () => a.x('!!ob && obEl(S.g) > 2'), 30000); b.x('Object.assign(ob.me, { x: 60, z: 60, y: -3 }), 0'); await until(W, () => g().x.includes('pb') || g().round > 1, 9000); if (g().round > 1) return ok(false, '太快过关'); const q = await A.back(W, 'pb', { src }); await until(W, () => q.x('!!ob'), 5000); await run(W, 1000); ok(g().round > 1 || !!q.x('ob.me.out'), '掉下去的人重开：还是掉了，不会又站在场上'); clean(W); }
};

// 6. 关掉分页、从 WhatsApp 的链接再开（sessionStorage 是空的）：小车接着跑、躲猫猫的房主时间不从头来；一条蛇的房主重开，吃到的苹果还在
T[6] = async () => {
  const again = (W, id) => { (W.ss[id] || new Map()).clear(); return A.back(W, id, { src }); };
  { const [W, a, b, c] = await room(3, { seed: 3, src }), L = [a, b, c]; if (!await begin(W, L, 'kart')) return ok(false, '小车开得起来'); await run(W, 14000); const put = (p, n) => p.x(`(() => { const T = kat.T, m = kat.me; m.tot = ${n}; m.pr = m.i = ${n} % T.N; m.lapN = Math.floor(${n} / T.N); return 0; })()`); put(b, 150); await run(W, 1500); const t0 = b.x('kat.me.tot'), q = await again(W, 'pb'); await until(W, () => q.x('!!(kat && kat.me)'), 6000); await run(W, 500); ok(t0 > 60 && q.x('kat.me.tot') > t0 - 25, `小车：跑到 ${Math.round(t0)} 再开还在 ${Math.round(q.x('kat.me.tot'))}`); clean(W); }
  { const [W, a, b, c] = await room(3, { seed: 3, src }), L = [a, b, c]; if (!await begin(W, L, 'hide')) return ok(false, '躲猫猫开得起来'); await until(W, () => a.x('!!hid && S.g.ph === "seek" && hid.t > 12'), 90000); const t0 = a.x('hid.t'), q = await again(W, 'pa'); await until(W, () => q.x('!!hid && hid.live'), 6000); await run(W, 1500); ok(q.x('hid.t') > t0 - 3 || q.st().g.ph !== 'seek', `躲猫猫：房主再开，时间 ${Math.round(t0)} → ${Math.round(q.x('hid.t'))} 秒`); clean(W); }
  { const [W, a, b, c] = await room(3, { seed: 3, src }), L = [a, b, c]; if (!await begin(W, L, 'snakec')) return ok(false, '一条蛇开得起来'); await until(W, () => a.x('!!(co.h && co.h.run)'), 15000); a.x('co.h.got = 3, co.h.wait = 9, 0'); await run(W, 1500); const q = await again(W, 'pa'); await until(W, () => q.x('!!(co && co.h)'), 6000); await run(W, 500); ok(q.x('co.h.got') >= 3, `一条蛇：房主重开，苹果 3 → ${q.x('co.h.got')} 个`); clean(W); }
};

// 7. 有人锁屏放口袋（线还连着）：别人都打完了就结算，不可以等到时间到（射箭要多等一分钟）；只是看一下讯息几秒就回来的照样等他
T[7] = async () => {
  const tap = p => p.w.setInterval(() => { try { if (!p.hid && p.x('!!az && !az.s.over && performance.now() > az.local')) p.x('az.inp.taps.push({ x: 1, y: 1 })'); } catch {} }, 700);
  for (const [ms, long] of [[90000, 1], [9000, 0]]) { const [W, a, b, c] = await room(3, { seed: 5, src }), L = [a, b, c]; if (!await begin(W, L, 'archery')) return ok(false, '射箭开得起来'); L.forEach(tap); await run(W, 7000); const t0 = W.now; A.lock(W, c, ms); await until(W, () => W.db().g.ph === 'done', 100000); const s = Math.round((W.now - t0) / 1000); if (long) ok(s < 32, `锁屏的人不等：${s} 秒就结算`); else ok(c.x('az && az.s.n') >= 8, `锁屏 9 秒回来：射完 8 支才结算（${s} 秒，射了 ${c.x('az && az.s.n')} 支）`); await run(W, 95000 - (W.now - t0)); const js = JSON.stringify(W.db()); ok(L.every(p => JSON.stringify(p.st()) === js) && W.stats().every(x => x.plays === 1), '大家看到同一个结果，每人记一次'); clean(W); }
};

// 12. 狙击：有人关掉网页走了 → 这一局算他倒下，不可以站着不动撑到时间到、还算他赢；断线几秒的不算；回来下一局有份
T[12] = async () => {
  { const [W, a, b] = await room(2, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b], 'snipe', { kind: 'duel' })) return ok(false, '对狙开得起来'); await run(W, 6000); W.cut('pb', 9e8); const t0 = W.now; await until(W, () => g().ph === 'over', 500000); const s = Math.round((W.now - t0) / 1000); ok(s < 100 && g().rank[0] === 'pa' && !(g().wins || {}).pb && g().rws.every(k => k === g().rws[0]), `对狙：对手走了 ${s} 秒就完，赢的是还在的人（${JSON.stringify(g().rws)}）`); await run(W, 3000); ok(W.stats().every(x => x.plays === 1), '成绩每人记一次'); clean(W); }
  { const [W, a, b, c] = await room(3, { seed: 4, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'snipe')) return ok(false, '狙击开得起来'); a.x('zj.botsOff = 1'); await run(W, 5000); W.cut('pb', 7000); await run(W, 11000); ok(g().round > 1 || !(g().dead || {}).pb, '断线 7 秒：还活着'); W.cut('pc', 32000); await run(W, 26000); ok(g().round > 1 || !!(g().dead || {}).pc, '走了 26 秒：这一局算倒下'); await run(W, 12000); const r = g().round; await a.save(st => a.x('zjRoundEnd')(st, 1, { pa: 100 })); await run(W, 3000); ok(g().ph === 'over' || (g().round === r + 1 && !(g().dead || {}).pc), '他回来：下一局有份'); clean(W); }
};

// 13. 密室逃脱：网络慢，还没看到「不对」又按一次「开锁」→ 只扣一次 20 秒；看到之后再按错照样扣；对的不会被挡
T[13] = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src, lat: 700 }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'escape', { mode: 'quick' })) return ok(false, '密室逃脱开得起来'); await a.save(st => { st.g.types[st.g.ri] = 'code'; a.x('ezRoom')(st, st.g); }); await run(W, 3000); if (g().r.t !== 'code') return ok(false, '换成密码锁'); const bad = g().r.sol.map(x => (x + 1) % 10), w0 = g().wrong, e0 = g().end;
  b.x(`ezSubmit(${JSON.stringify(bad)})`); await run(W, 400); b.x(`ezSubmit(${JSON.stringify(bad)})`); await run(W, 6000); ok(g().wrong === w0 + 1 && e0 - g().end === 20000, `连按两下：扣 ${(e0 - g().end) / 1000} 秒，算错 ${g().wrong - w0} 次`); b.x(`ezSubmit(${JSON.stringify(bad)})`); await run(W, 5000); ok(g().wrong === w0 + 2, '看到不对以后再按错：照样扣'); b.x(`ezSubmit(${JSON.stringify(bad)})`); await run(W, 100); c.x(`ezSubmit(${JSON.stringify(g().r.sol)})`); await run(W, 6000); ok(g().ph === 'door' || g().ri > 0, '别人同时按对：照样开门'); clean(W);
};

// ── 每个游戏都走一次 ──（镜头大逃杀乱按打不完，用游戏自己看得到谁的那支函数帮大家按号码；密室逃脱有自己的测试）
const ALL = (process.env.H5K || 'bow,tug,flap,archery,snakec,wall,hide,street,sumo,kart,rush,snipe,hao,cam').split(','), OPT = {}, SLOW = new Set(['hide', 'wall', 'snipe']), SD = +(process.env.H5S || 1), LAT = +(process.env.H5LAT || 0) || undefined, fin = g => /^(over|done|end|win|lose)$/.test(g.ph || g.phase || '');
const CAM = 'if (cm) { const t = S.g.ids.find(i => i !== me.id && cmAlive(S.g, i) && cmSee(me.id, i) === 2); if (t && Math.random() < 0.3) cmFire(S.g.num[t]); }', step = (k, L) => { if (k === 'cam') L.forEach(p => { try { if (!p.hid && p.st() && p.st().phase === 'play') p.x(CAM); } catch {} }); }, sig = g => JSON.stringify({ ...g, at: 0 });

// 8. 玩到一半房主和另一个人走掉、有人中途进来看 → 剩下的人玩得完；下一局他有份；再走到只剩一个人也玩得完；一局只记一次
T[8] = async () => {
  for (const k of ALL) {
    const [W, ...L] = await room(4, { src, seed: SD, lat: LAT }), g = () => W.db().g, live = () => L.filter(p => !p.cut), note = [], tm = []; await run(W, 3000);
    for (let r = 0; r < 2; r++) {
      if (!await begin(W, live(), k, OPT[k])) { note.push('开不起来'); break; } if (r && !(g().ids || []).includes('pk')) note.push('下一局没有他'); live().forEach(p => A.play(W, p)); const t0 = W.now; let did = 0, last = '', t = W.now;
      for (;;) {
        if (!did && W.now - t0 > (k === 'flap' ? 1500 : 6000)) { did = 1; if (!r) { const h = W.db().hostId, o = L.find(p => p.id !== h); W.cut(h, 9e8); W.cut(o.id, 9e8); const d = await A.phone(W, 'pk', { name: '阿观', src }); d.x('joinRoom')(W.code); L.push(d); A.play(W, d); } else live().slice(0, -1).forEach(p => W.cut(p.id, 9e8)); }
        step(k, live()); await run(W, 500); const S = W.db(); if (S.phase !== 'play') { note.push('自己结束了'); break; } if (fin(S.g)) break; const j = sig(g()); if (j !== last) { last = j; t = W.now; } if (W.now - t > 260000 || W.now - t0 > 900000) { note.push(`第 ${r + 1} 局卡在 ${g().ph}`); break; }
      }
      tm.push(Math.round((W.now - t0) / 1000)); live().forEach(A.idle); await run(W, 24000); const js = JSON.stringify(W.db()); if (live().some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); const h = live().find(p => p.x('role') === 'host'); if (!h) { note.push('没有房主'); break; } h.x('lobby.toLobby')(); await run(W, 6000);
    }
    if (W.stats().some(x => x.plays > 2)) note.push('成绩记多了'); if (W.err.length) note.push(W.err[0]); ok(!note.length, `${k}：有人走掉还是玩得完（${tm.join('、')} 秒）${note.join('、')}`);
  }
};

// 9. 连玩 3 局，中间有人断线、锁屏、重开：计时器和按键回大厅就清干净，每局每人只记一次
T[9] = async () => {
  for (const k of ALL) {
    const N = SLOW.has(k) ? 2 : 3, [W, ...L] = await room(3, { seed: 20 + SD, src, lat: LAT }), cnt = p => W.q.filter(e => e.p === p).length, key = p => Object.values(p.keys).reduce((x, y) => x + y.size, 0), g = () => W.db().g; await run(W, 5000); const n0 = Math.max(...L.map(cnt)); let end = 0;
    for (let r = 0; r < N; r++) {
      if (!await begin(W, L, k, OPT[k])) break; const t0 = W.now; L.forEach(p => A.play(W, p)); W.cut(L[1].id, 6000); A.lock(W, L[2], 9000); await run(W, 12000); L[1] = await A.back(W, L[1].id, { src }); A.play(W, L[1]);
      while (W.now - t0 < 900000 && !fin(g())) { step(k, L); await run(W, 500); }
      if (fin(g())) end++; L.forEach(A.idle); await run(W, 3000); A.host(L).x('lobby.toLobby')(); await run(W, 9000);
    }
    const n1 = Math.max(...L.map(cnt)), kn = Math.max(...L.map(key)), st = W.stats(); ok(end === N && n1 <= n0 + (LAT ? 5 : 2) && !kn && !W.err.length && st.every(x => x.plays <= N), `${k}：连玩 ${end} 局，计时器 ${n0} → ${n1}，按键 ${kn}，成绩 ${st.map(x => x.plays + '/' + x.wins).join(' ')} ${W.err[0] || ''}`);
  }
};

// 10. 房主锁屏 40 秒再回来、另一个人短短断线两次：打得完、大家的画面一样、只有一个房主、成绩不多记
T[10] = async () => {
  for (const k of ALL) {
    const [W, ...L] = await room(4, { src, seed: 40 + SD, lat: LAT }), g = () => W.db().g, note = []; await run(W, 3000);
    if (!await begin(W, L, k, OPT[k])) { ok(false, k + ' 开不起来'); continue; } L.forEach(p => A.play(W, p)); const t0 = W.now, h0 = L.find(p => p.id === W.db().hostId), o = L.find(p => p !== h0); let st = 0, last = '', t = W.now;
    for (;;) {
      const e = W.now - t0; if (!st && e > 4000) { st = 1; A.lock(W, h0, 40000); } if (st === 1 && e > 6000) { st = 2; W.cut(o.id, 5000); } if (st === 2 && e > 20000) { st = 3; W.cut(o.id, 8000); }
      step(k, L); await run(W, 500); if (W.db().phase !== 'play') { note.push('自己结束了'); break; } if (fin(g())) break; const j = sig(g()); if (j !== last) { last = j; t = W.now; } if (W.now - t > 260000 || e > 900000) { note.push('卡在 ' + g().ph); break; }
    }
    const sec = Math.round((W.now - t0) / 1000); L.forEach(A.idle); await run(W, Math.max(0, 48000 - (W.now - t0)) + 26000); const js = JSON.stringify(W.db()); if (L.some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); const n = L.filter(p => p.x('role') === 'host').length; if (n !== 1) note.push(n + ' 个房主'); if (W.stats().some(x => x.plays > 1)) note.push('成绩记多了'); if (W.err.length) note.push(W.err[0]); ok(!note.length, `${k}：房主锁屏 40 秒、有人断两次（${sec} 秒）${note.join('、')}`);
  }
};

// 11. 打完的那一刻刚好有人断线 / 房主断线 / 有人重开网页：大家看到同一个结果，成绩每人记一次，不会漏、不会记两次
T[11] = async () => {
  for (const k of ALL) for (const how of SLOW.has(k) ? ['房主断'] : ['有人断', '房主断', '重开网页']) {
    const [W, ...L] = await room(4, { src, seed: 60 + SD, lat: LAT || 200 }), g = () => W.db().g, note = []; await run(W, 3000); if (!await begin(W, L, k, OPT[k])) { ok(false, k + ' 开不起来'); continue; } L.forEach(p => A.play(W, p)); const t0 = W.now, h = L.find(p => p.id === W.db().hostId), v = how === '房主断' ? h : L.find(p => p !== h);
    while (W.now - t0 < 900000 && !fin(g())) { if ((W.now - t0) % 500 < 20) step(k, L); await run(W, 20); } const sec = Math.round((W.now - t0) / 1000), saw = L.filter(p => fin((p.st() || {}).g || {})).length; // 房间里刚记下「打完」，还没传到每部手机
    if (how === '重开网页') L[L.indexOf(v)] = await A.back(W, v.id, { src }); else W.cut(v.id, 9000); L.forEach(A.idle); await run(W, 45000); const js = JSON.stringify(W.db()), st = W.stats(), r = W.db().res, want = k === 'snakec' && g().ph !== 'win' ? null : 4; if (!fin(g())) note.push('没有打完'); if (saw === 4) note.push('太迟断'); if (L.some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); if (st.some(x => x.plays !== 1) || (want && r && r.gid === W.db().gid && st.length !== r.ids.length)) note.push('成绩 ' + st.map(x => x.pid + x.plays + '/' + x.wins).join(' ')); if (W.err.length) note.push(W.err[0]);
    ok(!note.length, `${k}：打完那一刻${how}（${sec} 秒，${saw} 部手机先看到，记了 ${st.length} 人）${note.join('、')}`);
  }
};

(async () => { for (const n in T) if (!only.length || only.includes(n)) { const t = Date.now(); console.log('— ' + n); try { await T[n](); } catch (e) { ok(false, n + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} 秒`); } console.log(bad ? `❌ ${bad} 个不对` : '全部过'); process.exit(bad ? 1 : 0); })();
