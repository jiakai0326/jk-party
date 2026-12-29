// 🔎 8 个 5 分游戏（眼力王、你画我猜、大话骰、想一样、同频、杀人游戏、黄金矿工、木头人）换个人来找毛病（纯 node，几部手机跑整份真的 app）。1–4 每一条都是先在旧的代码上红过才修，5–6 是每个游戏都走一次断线
// node test/t_hunt3.js [1,2…]；旧的：WIN_SRC=旧的 src 文件夹 node test/t_hunt3.js
const A = require('./lib_act'), T0 = require('./lib_gmb'), { room, begin, run, until } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || '')), acts = (p, k) => p.x(`GAMES.${k}.acts`);

// 1. 你画我猜：房主最后一个猜到、网络慢还在存，他连按两下「下一个人画」（真的按钮）→ 不可以把下一个人跳过去
T[1] = async () => {
  const [W, ...L] = await room(4, { seed: 3, src, lat: 250 }), g = () => W.db().g, a = L[0]; if (!await begin(W, L, 'draw', { dur: 45 })) return ok(false, '你画我猜开得起来'); await a.save(st => { const o = st.g.order; o.push(o.splice(o.indexOf(st.hostId), 1)[0]); }); await run(W, 1500);
  const draw = async () => { const dr = L.find(p => p.id === g().order[g().di]); acts(dr, 'draw').pick(g().opts[0]); await run(W, 2000); for (const p of L.slice(1)) if (p !== dr) { acts(p, 'draw').got(); await run(W, 1500); } acts(a, 'draw').got(); await run(W, 100); };
  await draw(); const d0 = a.st().g.di, b = a.root.querySelector('#dgNext'); if (!b) return ok(false, '房主看得到「下一个人画」'); b.onclick(); await run(W, 120); if (b.isConnected) b.onclick(); await run(W, 5000); ok(g().di === d0 + 1 && g().ph === 'pick', `连按两下：第 ${d0 + 1} 个画完换第 ${d0 + 2} 个（现在是第 ${g().di + 1} 个）`);
  await draw(); ok(await until(W, () => g().ph === 'pick', 14000) && g().di === 2, '没有人按：7.5 秒自己换下一个'); await run(W, 1500); acts(a, 'draw').next(); await run(W, 2000); ok(g().di === 3, '选词的时候按「跳过他」还是可以跳'); clean(W);
};

// 2. 你画我猜：画的人选了词就断线，画还是空的 → 不可以全部人对着白纸等到时间完；画到一半才断的，大家可以继续猜到时间完
T[2] = async () => {
  for (const ink of [0, 1]) {
    const [W, ...L] = await room(4, { seed: 5, src }), g = () => W.db().g; if (!await begin(W, L, 'draw', { dur: 100 })) return ok(false, '你画我猜开得起来'); await L[0].save(st => { const i = st.g.order.findIndex(id => id !== st.hostId); st.g.order.unshift(st.g.order.splice(i, 1)[0]); }); await run(W, 800);
    const dr = L.find(p => p.id === g().order[0]), r = g().rno; acts(dr, 'draw').pick(g().opts[0]); await run(W, 1500); if (ink) { dr.x('(() => { dg.strokes.push(dg.cur = { c: 0, w: 5, p: [10, 10, 90, 90] }); dg.sentTo = 0; dg.curNew = true; dgSend(); dg.cur = null; })()'); await run(W, 800); }
    W.cut(dr.id, 9e8); const t = W.now; await until(W, () => g().ph !== 'draw' || g().rno !== r, 130000); const s = Math.round((W.now - t) / 1000); ok(ink ? s > 60 : s < 30, ink ? `已经画了东西：大家继续猜到时间完（${s} 秒）` : `画是空的：30 秒内换人（${s} 秒）`); clean(W);
  }
};

// 3. 想一样：房主网络慢，A→B、B→A 连着合 → 以前绕圈，房主的手机整个卡死（所以开另一个程序跑，卡住就算红）
T['3x'] = async () => {
  const [W, ...L] = await room(3, { seed: 3, src }), g = () => W.db().g, a = L[0]; await begin(W, L, 'same', { n: 5 }); await a.save(st => { st.g.q = { t: '一种交通工具', bot: [] }; st.g.ans = { pa: '车', pb: '汽车', pc: '轿车' }; st.g.ph = 'show'; a.x('smScore')(st); }); await run(W, 500);
  const m = acts(a, 'same').merge; m('车', '汽车'); m('汽车', '车'); m('汽车', '轿车'); m('轿车', '车'); await run(W, 2500); ok(JSON.stringify(g().gain) === '{"pa":2,"pb":2,"pc":2}', '三个答案合成一组，每个人 2 分 ' + JSON.stringify(g().gain)); acts(a, 'same').next(); acts(a, 'same').next(); await run(W, 1500); ok(g().qi === 2 && JSON.stringify(g().pts) === '{"pa":2,"pb":2,"pc":2}', '连按两下「下一题」：只走一题，分只记一次'); clean(W);
};
T[3] = async () => { const r = require('child_process').spawnSync(process.execPath, [__filename, '3x'], { timeout: 40000, encoding: 'utf8', env: process.env }); console.log((r.stdout || '').trim()); ok(r.status === 0, r.error ? '房主卡死了' : '来回合并不会卡死'); };

// 4. 眼力王：玩到一半重开网页 → 分数还在、时间接着算，不可以从 0 开始又害大家多等
T[4] = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'eye')) return ok(false, '眼力王开得起来'); await until(W, () => a.x('!!az && performance.now() > az.local'), 8000); const t0 = W.now;
  for (let i = 0; i < 15; i++) { b.x('az.s.score += 1, 0'); await run(W, 1000); } const q = await A.back(W, b.id, { src }); await until(W, () => q.x('!!az'), 6000); await run(W, 600); ok(q.x('az.s.score') >= 14, `重开以后分数还在（15 → ${q.x('az.s.score')}）`);
  const el = q.x('(performance.now() - az.local) / 1000'), eh = a.x('(performance.now() - az.local) / 1000'); ok(Math.abs(el - eh) < 1.5, `时间跟大家一样（${el.toFixed(1)} / ${eh.toFixed(1)} 秒）`); ok(q.x('typeof az.s.rnd') === 'function', '还出得到下一题');
  await until(W, () => g().ph === 'done', 90000); ok(W.now - t0 < 44000, `大家不用多等（${Math.round((W.now - t0) / 1000)} 秒打完）`); ok(g().res.pb >= 14, '结果记到他的分 ' + JSON.stringify(g().res)); clean(W);
};

// 5. 每个游戏：玩到一半房主和另一个人走掉、有人中途进来看 → 剩下的人玩得完；下一局他有份；再走到只剩一个人也玩得完；一局只记一次
const ACT = ['eye', 'miner', 'redlight'], OPT = { draw: { dur: 45 }, same: { n: 5 }, wave: { n: 6 }, kill: { dig: 2 } }, NO = /lrSk$|smOwn|dgClr|wEnd|wTake|takeover/;
T[5] = async () => {
  for (const k of ['liar', 'same', 'draw', 'wave', 'kill', ...ACT]) {
    let s = 7924; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, act = ACT.includes(k), M = act ? A : T0; T0.seed(1); const [W, ...L] = await M.room(4, { src, seed: 1 }), go = ms => (act ? run(W, ms) : W.run(ms)), g = () => W.db().g, live = () => L.filter(p => !p.cut), note = []; await go(3000);
    for (let r = 0; r < 2; r++) {
      if (!await M.begin(W, live(), k, OPT[k])) { note.push('开不起来'); break; } if (r && !g().ids.includes('pe')) note.push('下一局没有他'); if (act) live().forEach(p => A.play(W, p)); const t0 = W.now; let did = 0, last = '', t = W.now;
      for (;;) {
        if (!did && W.now - t0 > (k === 'kill' ? 4000 : 12000)) { did = 1; if (!r) { const h = W.db().hostId, o = L.find(p => p.id !== h); W.cut(h, 9e8); W.cut(o.id, 9e8); const d = await M.phone(W, 'pe', { name: '阿观', src }); d.x('joinRoom')(W.code); L.push(d); } else live().slice(0, -1).forEach(p => W.cut(p.id, 9e8)); }
        if (!act) for (const p of live()) if (R() < 0.45) T0.mash(p, NO); if (k === 'kill' && R() < 0.1) { const v = live(), p = v[Math.floor(R() * v.length)], x = g().ids.filter(i => g().alive[i] && i !== p.id); if (x.length) acts(p, k).shoot(g().num[x[0]]); }
        await go(500); const S = W.db(); if (S.phase !== 'play') { note.push('自己结束了'); break; } if ((k === 'liar' && g().round > 5) || /^(over|done)$/.test(g().ph)) break; const j = JSON.stringify({ ...g(), at: 0, exp: 0, xn: 0 }); if (j !== last) { last = j; t = W.now; } if (W.now - t > 100000) { note.push('卡在 ' + g().ph); break; }
      }
      if (act) live().forEach(A.idle); await go(24000); const js = JSON.stringify(W.db()); if (live().some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); const h = live().find(p => p.x('role') === 'host'); if (!h) { note.push('没有房主'); break; } h.x('lobby.toLobby')(); await go(6000);
    }
    if (W.stats().some(x => x.plays > 2)) note.push('成绩记多了'); if (W.err.length) note.push(W.err[0]); ok(!note.length, `${k}：有人走掉还是玩得完 ${note.join('、')}`);
  }
};

// 6. 每个游戏连玩 3 局，中间有人断线、锁屏、重开：计时器和按键回大厅就清干净，每局每人只记一次
T[6] = async () => {
  for (const k of ['liar', 'same', 'draw', 'wave', 'kill', ...ACT]) {
    let s = 31; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, [W, ...L] = await room(3, { seed: 21, src }), cnt = p => W.q.filter(e => e.p === p).length, key = p => Object.values(p.keys).reduce((x, y) => x + y.size, 0), g = () => W.db().g; await run(W, 5000); const n0 = Math.max(...L.map(cnt)); let end = 0;
    for (let r = 0; r < 3; r++) {
      if (!await begin(W, L, k, OPT[k])) break; const t0 = W.now; if (ACT.includes(k)) L.forEach(p => A.play(W, p)); W.cut(L[1].id, 6000); A.lock(W, L[2], 9000); await run(W, 12000); L[1] = await A.back(W, L[1].id, { src }); if (ACT.includes(k)) A.play(W, L[1]);
      while (W.now - t0 < 600000 && !(k === 'liar' ? g().round > 3 : /^(over|done)$/.test(g().ph))) { if (!ACT.includes(k)) for (const p of L) if (R() < 0.5) T0.mash(p, NO); if (k === 'kill') { const p = L[Math.floor(R() * 3)], x = g().ids.filter(i => g().alive[i] && i !== p.id); if (x.length && R() < 0.2) acts(p, k).shoot(g().num[x[0]]); } await run(W, 500); }
      if (k === 'liar' ? g().round > 3 : /^(over|done)$/.test(g().ph)) end++; L.forEach(A.idle); await run(W, 3000); A.host(L).x('lobby.toLobby')(); await run(W, 9000);
    }
    const n1 = Math.max(...L.map(cnt)), kn = Math.max(...L.map(key)), st = W.stats(); ok(end === 3 && n1 <= n0 + 2 && !kn && !W.err.length && st.every(x => x.plays <= 3), `${k}：连玩 ${end} 局，计时器 ${n0} → ${n1}，按键 ${kn}，成绩 ${st.map(x => x.plays + '/' + x.wins).join(' ')} ${W.err[0] || ''}`);
  }
};

(async () => { for (const n in T) if (only.length ? only.includes(n) : n !== '3x') { const t = Date.now(); console.log('— ' + n); try { await T[n](); } catch (e) { ok(false, n + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} 秒`); } console.log(bad ? `❌ ${bad} 个不对` : '全部过'); process.exit(bad ? 1 : 0); })();
