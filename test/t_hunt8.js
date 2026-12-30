// 🔎 换个人来找毛病第八轮：心有灵犀、二选一、太空内鬼、盲人司机、街球单挑、搬家总动员（纯 node，几部手机跑整份真的 app）。每一条都先在旧的代码上红过才修
// node test/t_hunt8.js [a,b…]；旧的：WIN_SRC=旧的 src 文件夹 node test/t_hunt8.js
const A = require('./lib_act'), G0 = require('./lib_gmb'), SD = +(process.env.H8S || 1), FIN = /^(over|done|end)$/, NO = /wEnd|wTake|takeover|Rules|Again|Lobby|wySkip|w3More|wyMine/, { room, begin, run, until } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || '')), acts = (p, k) => p.x(`GAMES.${k}.acts`);

// a. 心有灵犀：只剩一个人手上有牌（或一个人带电脑玩）时，飞镖快快按两下 → 只用一支；二选一：房主按「换一题」的那一刻我刚好选了 → 不可以算进我没看过的新题，房主连按两下也只换一题
T.a = async () => {
  { const [W, a, b] = await room(2, { seed: 3, src, lat: 300 }), g = () => W.db().g; if (!await begin(W, [a, b], 'mind')) return ok(false, '心有灵犀开得起来');
    const deal = async h => { await a.save(st => { Object.assign(st.g, { ph: 'play', pile: [], lives: 5, stars: 3, vote: null, level: 3, hands: h }); }); await run(W, 1500); };
    await deal({ pa: [], pb: [10, 50, 80] }); b.save(st => { st.opts.x = 1; }); acts(b, 'mind').star(); acts(b, 'mind').star(); await run(W, 5000); ok(g().stars === 2 && g().hands.pb.length === 2, `飞镖连按两下：剩 ${g().stars} 支，手上 ${JSON.stringify(g().hands.pb)}`);
    acts(b, 'mind').star(); await run(W, 2500); ok(g().stars === 1 && g().hands.pb.length === 1, '真的要再丢一支：照样可以');
    await deal({ pa: [20, 30], pb: [10, 50] }); acts(b, 'mind').star(); await run(W, 1500); acts(a, 'mind').agree(); await run(W, 2500); ok(g().stars === 2 && g().hands.pa.length === 1, '两个人都同意：照样丢'); clean(W); }
  { const [W, a, b, c] = await room(3, { seed: 4, src, lat: 100 }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'wyr')) return ok(false, '二选一开得起来'); await run(W, 1500);
    acts(c, 'wyr').vote('b'); await run(W, 1500); const q0 = g().qi; acts(a, 'wyr').skip(); await run(W, 60); acts(b, 'wyr').vote('a'); await run(W, 4000); ok(g().qi !== q0 && !g().votes.pb, `换了题：我还没选（现在 ${JSON.stringify(g().votes)}）`);
    acts(b, 'wyr').vote('a'); await run(W, 1500); ok(g().votes.pb === 'a', '看到新题再选：算');
    const u = () => W.db().used.wyr.length, n0 = u(); a.save(st => { st.opts.x = 1; }); acts(a, 'wyr').skip(); acts(a, 'wyr').skip(); await run(W, 4000); ok(u() === n0 + 1, `「换一题」连按两下：用掉 ${u() - n0} 题`); clean(W); }
};

// b. 太空内鬼：开会时有人锁屏走开，在的人都投好了 → 直接算票，不用对着画面等到 60 秒；只是锁几秒的人照样等他
T.b = async () => {
  for (const ms of [60000, 6000]) { const [W, ...L] = await room(5, { seed: 6, src }), g = () => W.db().g, a = L[0], z = L[4]; if (!await begin(W, L, 'imp')) return ok(false, '太空内鬼开得起来'); acts(a, 'imp').go(); await run(W, 1500);
    acts(a, 'imp').report(null); await until(W, () => g().ph === 'meet', 5000); const t0 = W.now; A.lock(W, z, ms); await run(W, 1500); for (const p of L.slice(0, 4)) { acts(p, 'imp').vote('skip'); await run(W, 400); }
    if (ms < 9000) { await run(W, 7000); ok(g().ph === 'meet' && !g().votes[z.id], '只锁屏 6 秒：还在等他投'); acts(z, 'imp').vote('skip'); await run(W, 1500); ok(g().ph === 'eject', '他投了就算票'); }
    else { await until(W, () => g().ph !== 'meet', 70000); const s = Math.round((W.now - t0) / 1000); ok(s < 25 && g().ph === 'eject', `在的 4 个人都投好了：${s} 秒就算票`); } clean(W); }
};

// c. 盲人司机：我开到一半断线，别人接手开去别的线，之后又轮到我开 → 我按一下是从车现在的线算，不是从我以前那条线
T.c = async () => {
  const [W, a, b, c] = await room(3, { seed: 8, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'taxi')) return ok(false, '盲人司机开得起来'); const L = [a, b, c]; await a.save(st => { st.g.driver = 'pb'; st.g.navs = ['pa', 'pc']; st.g.lives = st.g.L = 50; st.g.len = 400; }); await until(W, () => a.x('co && co.t && rNow() > S.g.st0 + 300'), 9000);
  b.x('txLane(0), 0'); await run(W, 500); ok(a.x('co.t.lane') === 0, '我开去左边'); await a.save(st => { st.g.driver = 'pc'; st.g.navs = ['pa', 'pb']; }); await run(W, 600); c.x('txLane(2), 0'); await run(W, 600); ok(a.x('co.t.lane') === 2, '接手的人开去右边');
  await a.save(st => { st.g.driver = 'pb'; st.g.navs = ['pa', 'pc']; }); await run(W, 900); const l = b.x('f4TxAt(S.g).lane'); ok(l === 2, `又轮到我：我的画面车在右边（${l}）`); clean(W);
};

// d. 街球单挑：打到一半重开网页 → 命中率、出手次数接着算（以前进球接着、出手从 0 算，结尾会讲「命中率 300%」）
T.d = async () => {
  const [W, a, b] = await room(2, { seed: 6, src }), g = () => W.db().g; if (!await begin(W, [a, b], 'dunk')) return ok(false, '街球开得起来'); await until(W, () => a.x('dkEl(S.g)') > 0.5, 9000);
  const shoot = async (p, z) => { await until(W, () => p.x('dk.pos.ph') === 'live', 8000); p.x(`dk.canvas.clientWidth = 390, dk.canvas.clientHeight = 610, dk.rnd = () => 0, dk.pl.x = dk.pl.tx = 0, dk.pl.z = dk.pl.goal = 5, dk.df.z = -3, dkShoot(${z}, 0, "test"), 0`); await run(W, 1400); p.x('dk.pos.next = 0, 0'); await run(W, 300); };
  for (let i = 0; i < 5; i++) await shoot(b, i < 4 ? 1 : 2.6); await run(W, 1200); const m0 = b.x('JSON.stringify(dk.my)'), q = await A.back(W, b.id, { src }); await run(W, 1500); await shoot(q, 1); const m = JSON.parse(q.x('JSON.stringify(dk.my)')); ok(m.shots >= m.made && m.shots === JSON.parse(m0).shots + 1, `重开以后：出手 ${m.shots}、进 ${m.made}（重开前 ${m0}）`);
  [a, q].forEach(p => p.x('DK.TIME = Math.ceil(dkEl(S.g)) + 3, 0')); await until(W, () => g().ph === 'over', 20000); await run(W, 800); const s = (g().st || {}).pb || []; ok(s[0] >= s[1] && s[0] > 0, `交上去的也对：出手 ${s[0]}、进 ${s[1]}`); clean(W);
};

// e. 搬家总动员：有人抬着东西就锁屏（线还连着）→ 几秒后电脑接手，不会一直站在那边不动；他回来就还给他
T.e = async () => {
  const [W, a, b] = await room(2, { seed: 5, src, f: 50 }); [a, b].forEach(p => { p.w.__mvrNo3d = 1; }); if (!await begin(W, [a, b], 'movers')) return ok(false, '搬家开得起来'); if (!await until(W, () => a.x('!!(mvr && mvr.L && mvr.t > 0.5)') && b.x('!!(mvr && mvr.L)'), 20000)) return ok(false, '开始搬');
  const at = () => a.x('JSON.stringify([mvr.p.pb.x, mvr.p.pb.z])'), far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); await run(W, 1000); const p0 = JSON.parse(at()); A.lock(W, b, 26000); let mv = 0; for (let i = 0; i < 20; i++) { await run(W, 1000); mv = Math.max(mv, far(JSON.parse(at()), p0)); }
  ok(a.x('mvr.p.pb.ai') === 1 && mv > 0.8, `他锁屏 20 秒：电脑帮他搬（走了 ${mv.toFixed(1)} 米）`); await run(W, 9000); ok(!a.x('mvrMine(mvr, "pb")'), '他回来：还给他自己走'); clean(W);
};

// f. 每个游戏：打到一半房主关掉网页走了、一个人锁屏 40 秒、一个人重开网页 → 打得完、大家画面一样、只有一个房主、成绩一人一次；再开一局不会留着上一局的
T.f = async () => {
  for (const k of (process.env.H8K || 'wolf,cham,imp,wyr,spy,mind,dunk,street').split(',')) {
    const act = k === 'dunk' || k === 'street' || k === 'imp', note = [], tm = []; let s = 77 * SD; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, [W, ...L] = await room(k === 'wolf' ? 7 : 5, { src, seed: 30 + SD, lat: 150 }), g = () => W.db().g, live = () => L.filter(p => !p.cut); await run(W, 3000);
    for (let r = 0; r < 2; r++) {
      if (!await begin(W, live(), k, k === 'wyr' ? { n: 5 } : k === 'street' ? { need: 2 } : null)) { note.push('开不起来'); break; } if (g().ph === 'over' || Object.keys(g().votes || {}).length) note.push('留着上一局'); if (act) live().forEach(p => A.play(W, p)); const t0 = W.now; let did = 0, last = '', t = W.now;
      while (!FIN.test(g().ph)) {
        const e = W.now - t0; if (!r && !did && e > 5000) { did = 1; W.cut(W.db().hostId, 9e8); } if (!r && did === 1 && e > 9000) { did = 2; A.lock(W, live().find(p => p.id !== W.db().hostId), 40000); } if (!r && did === 2 && e > 26000) { did = 3; const v = live().filter(p => p.id !== W.db().hostId && !p.hid).pop(), i = L.indexOf(v); L[i] = await A.back(W, v.id, { src }); if (act) A.play(W, L[i]); }
        if (k !== 'dunk' && k !== 'street') for (const p of live()) if (!p.hid && R() < 0.3) G0.mash(p, NO); if (k === 'imp' && g().ph === 'play' && R() < 0.06) { const p = live()[Math.floor(R() * live().length)]; if (!p.hid && !g().imp.includes(p.id)) p.x(`save(st => { const q = st.g, t = q.ph === 'play' ? q.tasks[me.id].find(x => !(q.done[me.id] || {})[x]) : null; if (t == null) return false; q.done[me.id] = { ...(q.done[me.id] || {}), [t]: 1 }; imCheck(st); }), 0`); } /* 假手机不会走去做任务：帮它做完一个 */ await run(W, 500); if (W.db().phase !== 'play') { note.push('自己结束了'); break; } const j = JSON.stringify({ ...g(), at: 0 }); if (j !== last) { last = j; t = W.now; } if (W.now - t > 130000 || W.now - t0 > 1500000) { note.push(`第 ${r + 1} 局卡在 ${g().ph}`); break; }
      }
      tm.push(Math.round((W.now - t0) / 1000)); live().forEach(A.idle); await run(W, 45000); const js = JSON.stringify(W.db()); if (live().some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); const h = live().filter(p => p.x('role') === 'host'); if (h.length !== 1) { note.push(h.length + ' 个房主'); break; } h[0].x('lobby.toLobby')(); await run(W, 6000); if (k === 'wolf') break; /* 剩下的人不够 */
    }
    if (W.stats().some(x => x.plays > 2)) note.push('成绩记多了'); if (W.err.length) note.push(W.err[0]); ok(!note.length, `${k}：有人走掉、锁屏、重开还是玩得完（${tm.join('、')} 秒）${note.join('、')}`);
  }
};

(async () => { for (const n in T) if (!only.length || only.includes(n)) { const t = Date.now(); console.log('— ' + n); try { await T[n](); } catch (e) { ok(false, n + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} 秒`); } console.log(bad ? `❌ ${bad} 个不对` : '全部过'); process.exit(bad ? 1 : 0); })();
