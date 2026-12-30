// 🔎 换个人来找毛病第九轮：拔河、飞飞鸟、UNO、抢皇冠、躲猫猫、斯诺克、说书大王（纯 node，几部手机跑整份真的 app）。每一条都先在旧的代码上红过才修
// node test/t_hunt9.js [a,b…]；旧的：WIN_SRC=旧的 src 文件夹 node test/t_hunt9.js；f 只看几个游戏：H9K=uno,dixit
const A = require('./lib_act'), G0 = require('./lib_gmb'), SD = +(process.env.H9S || 1), FIN = /^(over|done|end)$/, { room, begin, run, until } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || '')), once = W => ok(W.stats().every(x => x.plays === 1), '成绩每人记一次');

// a. 拔河：房主断网几秒 → 他听不到别人拉了几下，不可以拿旧的数字判自己赢；时间到的前后断网也一样
T.a = async () => {
  const el = p => p.x('tg ? (performance.now() - tg.local) / 1000 : -9'), pull = async (W, L, s) => { for (let i = 0; i < s * 10; i++) { L.forEach(p => { if (i % 2 === 0) p.x('tgHit()'); }); await run(W, 100); } };
  { const [W, a, b] = await room(2, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b], 'tug')) return ok(false, '拔河开得起来'); await until(W, () => el(a) > 0.5, 9000); await pull(W, [a, b], 1); W.cut('pa', 7000); await pull(W, [a, b], 9); await run(W, 1500); ok(g().ph === 'run', `中间断网 7 秒，两边拉得一样快：还在拉（${g().ph}${g().taps ? ' ' + JSON.stringify(g().taps) : ''}）`);
    await until(W, () => g().ph === 'done', 40000); await run(W, 3000); ok(g().ph === 'done' && g().taps.pa === a.x('tg.n.pa') && g().taps.pb === b.x('tg.n.pb'), `最后两边都算对（${JSON.stringify(g().taps)}）`); once(W); clean(W); }
  { const [W, a, b] = await room(2, { seed: 4, src }), g = () => W.db().g; if (!await begin(W, [a, b], 'tug')) return ok(false, '拔河开得起来'); await until(W, () => el(a) > 0.5, 9000); await pull(W, [a], 2); await until(W, () => el(a) > 21.5, 60000); W.cut('pa', 5000); await pull(W, [b], 4); const n = b.x('tg.n.pb'); await until(W, () => g().ph === 'done', 20000); await run(W, 3000); ok(g().taps.pb === n && g().winner === g().ids.indexOf('pb') % 2, `最后几秒房主断网：对手拉了 ${n} 下，算 ${g().taps.pb} 下`); once(W); clean(W); }
};

// b. 飞飞鸟：房主撞了，锁屏 / 断网几秒再回来 → 别人还在飞，不可以马上出成绩；房主断网时有人撞了，他飞多远照样算对
T.b = async () => {
  const FLY = 'if (fl && fl.me && fl.me.alive && !window.__die) { const x = FL.x(Math.max(0, (performance.now() - fl.local) / 1000)), p = fl.pipes[Math.max(0, Math.floor((x - FL.R - FL.FIRST - FL.PW) / FL.GAPX) + 1)]; fl.me.go = true; fl.me.y = p.c; fl.me.vy = 0; } 0', fly = (W, p) => p.w.setInterval(() => { try { if (!p.hid) p.x(FLY); } catch {} }, 20), die = p => p.x('window.__die = 1, fl.me.go = true, fl.me.y = 0, fl.me.vy = 0, 0');
  for (const how of ['锁屏', '断网']) { const [W, a, b, c] = await room(3, { seed: 3, src, f: 20 }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'flap')) return ok(false, '飞飞鸟开得起来'); [a, b, c].forEach(p => fly(W, p)); await until(W, () => a.x('performance.now() > fl.local + 3000'), 12000); die(a); await until(W, () => !a.x('fl.me.alive'), 9000); await run(W, 1000);
    if (how === '锁屏') A.lock(W, a, 8000); else W.cut('pa', 8000); await run(W, 4000); die(c); await until(W, () => !c.x('fl.me.alive'), 4000); const xc = c.x('Math.round(fl.me.x)'); await run(W, 9000); ok(g().ph === 'run' && b.x('fl.me.alive'), `房主撞了、${how} 8 秒回来：还在飞的人继续飞（${g().ph}）`);
    if (g().ph === 'run') { die(b); await until(W, () => g().ph === 'done', 9000); await run(W, 2000); ok(g().ph === 'done' && Math.abs(g().results.pc - xc) < 3 && g().results.pb > g().results.pc, `他不在时撞的人：飞了 ${xc}，算 ${(g().results || {}).pc}`); } once(W); clean(W); }
  { const [W, a, b] = await room(2, { seed: 5, src, f: 20 }), g = () => W.db().g; if (!await begin(W, [a, b], 'flap')) return ok(false, '飞飞鸟开得起来'); [a, b].forEach(p => fly(W, p)); await until(W, () => a.x('performance.now() > fl.local + 2500'), 12000); W.cut('pb', 9e8); await run(W, 500); die(a); const t = W.now; await until(W, () => g().ph === 'done', 40000); const s = Math.round((W.now - t) / 1000); ok(s < 20, `还在飞的人走掉了：${s} 秒就出成绩`); clean(W); }
};

// c. UNO：轮到的人关掉网页走了 → 不可以每一轮都等他 25 秒（摸到可以出的牌再多 25 秒）；「摸一张」连按两下，摸到能出的牌不可以自己变成「不出，过」
T.c = async () => {
  { const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'uno')) return ok(false, 'UNO 开得起来'); W.cut('pc', 9e8); await run(W, 26000); let wait = 0; const t0 = W.now;
    for (let r = 0; r < 4 && g().ph === 'play'; r++) { await a.save(st => { st.g.turn = st.g.seats.indexOf('pc'); st.g.drew = null; st.g.at = W.now; st.g.k = (st.g.k || 0) + 1; }); const t = W.now; await until(W, () => g().seats[g().turn] !== 'pc' || g().ph !== 'play', 60000); wait = Math.max(wait, (W.now - t) / 1000); } ok(wait < 8, `走掉的人那一轮：最久等 ${wait.toFixed(1)} 秒`); clean(W); }
  { const [W, a, b, c] = await room(3, { seed: 4, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'uno')) return ok(false, 'UNO 开得起来'); const mine = () => a.save(st => { const q = st.g; q.turn = q.seats.indexOf('pb'); q.drew = null; q.at = W.now; q.k = (q.k || 0) + 1; q.color = 'r'; q.top = { c: 'r', v: '5', id: 'zz' }; q.hands.pb = [{ c: 'b', v: '1', id: 'z1' }]; q.deck.push({ c: 'r', v: '9', id: 'z' + q.k }); });
    await mine(); await run(W, 1200); A.tap(b, '#unTake'); await run(W, 150); if (b.root.querySelector('#unPass')) A.tap(b, '#unPass'); await run(W, 1500); ok(g().drew === 'pb' && g().seats[g().turn] === 'pb', '「摸一张」连按两下：摸到的牌还可以出'); await run(W, 800); if (g().drew === 'pb') { A.tap(b, '#unPass'); await run(W, 1500); ok(g().seats[g().turn] !== 'pb', '真的要过：按得到'); } clean(W); }
};

// d. 抢皇冠：轮到的人锁屏放口袋（线还连着）→ 等一次 15 秒，之后轮到他 5 秒内电脑帮他走，不可以每一手都等满（最长 40 秒）
T.d = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'crown', { tl: 40 })) return ok(false, '抢皇冠开得起来'); const s = a.x('krSeat(S.g, "pc")'), turn = () => a.save(st => { st.g.t = s; st.g.k++; st.g.at = W.now; }), w = async () => { await turn(); const k = g().k, t = W.now; await until(W, () => g().k !== k, 60000); return (W.now - t) / 1000; };
  await run(W, 2500); A.lock(W, c, 5000); await turn(); const k = g().k; await run(W, 8000); ok(g().k === k, '只是看讯息 5 秒：还等他自己走'); A.lock(W, c, 90000); const x = await w(), y = await w(); ok(x < 20 && y < 7, `锁屏：第一次等 ${x.toFixed(1)} 秒，之后 ${y.toFixed(1)} 秒`); clean(W);
};

// e. 躲猫猫：抓的人锁屏（线还连着）→ 几秒后电脑帮他抓，不会站着不动让大家干等；他回来还给他
T.e = async () => {
  const [W, a, b, c] = await room(3, { seed: 3, src, f: 60 }); if (!await begin(W, [a, b, c], 'hide', { fill: 1, n: 2, map: 'house' })) return ok(false, '躲猫猫开得起来'); await a.save(st => { st.g.sk = [['pc'], ['pb']]; }); if (!await until(W, () => a.x('!!hid && !!hid.M && S.g.ph === "seek" && hid.t > 3'), 90000)) return ok(false, '开始抓');
  const at = () => JSON.parse(a.x('JSON.stringify([hid.b.pc.x, hid.b.pc.z])')); let p = at(), mv = 0; A.lock(W, c, 25000); for (let i = 0; i < 18; i++) { await run(W, 1000); const q = at(); mv += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } ok(mv > 3, `抓的人锁屏 18 秒：电脑帮他找（走了 ${mv.toFixed(1)} 米）`); await run(W, 11000); ok(!a.x('hidOwn("pc")'), '他回来：还给他自己走'); clean(W);
};

// g. 斯诺克：有开计时，轮到的人一直不打，时间到的那一刻房主刚好断网 → 网络回来照样算超时，不会一直停在这里
T.g = async () => {
  const [W, a, b] = await room(2, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b], 'snooker', { timer: 30 })) return ok(false, '斯诺克开得起来'); await a.save(st => { st.g.o.timer = 30; const s = st.g.sides.findIndex(x => x.includes('pb')); st.g.turn = s; }); await run(W, 1000); const n = g().n;
  await until(W, () => a.x('performance.now() - tq.turnAt') > 31500, 60000); W.cut('pa', 7000); await run(W, 5000); ok(g().n === n, '房主断网：还没算'); await run(W, 45000); ok(g().n > n, `网络回来：再等一轮就算超时，换人打（第 ${n} → ${g().n} 杆）`); clean(W);
};

// f. 每个游戏：打到一半房主关掉网页走了、一个人锁屏 40 秒、一个人重开网页 → 打得完、画面一样、一个房主、成绩一人一次；再开一局不会留着上一局的
T.f = async () => {
  for (const k of (process.env.H9K || 'uno,dixit,crown,snooker,bow').split(',')) {
    const note = [], tm = [], [W, ...L] = await room(5, { src, seed: 30 + SD, lat: 150 }), g = () => W.db().g, live = () => L.filter(p => !p.cut); let s = 77 * SD; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; await run(W, 3000);
    const fast = p => { if (k === 'snooker') p.x('window.__tqFast = 1, window.__tqAuto = 1, tq && (tq.auto = tq.fast = true), 0'); }; L.forEach(fast);
    for (let r = 0; r < 2; r++) {
      if (!await begin(W, live(), k)) { note.push('开不起来'); break; } if (FIN.test(g().ph) || (k === 'dixit' && (g().round !== 1 || Object.keys(g().score).length)) || (k === 'bow' && g().hist.length)) note.push('留着上一局'); const t0 = W.now; let did = 0, last = '', t = W.now;
      while (!FIN.test(g().ph)) {
        const e = W.now - t0; if (!r && !did && e > 5000) { did = 1; W.cut(W.db().hostId, 9e8); } if (!r && did === 1 && e > 9000) { did = 2; A.lock(W, live().find(p => p.id !== W.db().hostId), 40000); } if (!r && did === 2 && e > 26000) { did = 3; const v = live().filter(p => p.id !== W.db().hostId && !p.hid).pop(), i = L.indexOf(v); L[i] = await A.back(W, v.id, { src }); fast(L[i]); }
        for (const p of live()) if (!p.hid && R() < 0.5) { if (k === 'crown') p.x('(() => { const G = krG(); if (krMine(G)) krAct(krBot(G)); })(), 0'); else if (k === 'bow') p.x('bwRecord(me.id, 1 + Math.floor(Math.random() * 10), S.g.seed, S.g.round), 0'); else if (k !== 'snooker') G0.mash(p, /wEnd|wTake|takeover|Rules|Again|Lobby/); }
        await run(W, 500); if (W.db().phase !== 'play') { note.push('自己结束了'); break; } const j = JSON.stringify({ ...g(), at: 0 }); if (j !== last) { last = j; t = W.now; } if (W.now - t > 130000 || W.now - t0 > 2400000) { note.push(`第 ${r + 1} 局卡在 ${g().ph}`); break; }
      }
      tm.push(Math.round((W.now - t0) / 1000)); await run(W, 45000); const js = JSON.stringify(W.db()); if (live().some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); const h = live().filter(p => p.x('role') === 'host'); if (h.length !== 1) { note.push(h.length + ' 个房主'); break; } h[0].x('lobby.toLobby')(); await run(W, 6000);
    }
    if (W.stats().some(x => x.plays > 2)) note.push('成绩记多了'); if (W.err.length) note.push(W.err[0]); ok(!note.length, `${k}：有人走掉、锁屏、重开还是玩得完（${tm.join('、')} 秒）${note.join('、')}`);
  }
};

(async () => { for (const n in T) if (!only.length || only.includes(n)) { const t = Date.now(); console.log('— ' + n); try { await T[n](); } catch (e) { ok(false, n + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} 秒`); } console.log(bad ? `❌ ${bad} 个不对` : '全部过'); process.exit(bad ? 1 : 0); })();
