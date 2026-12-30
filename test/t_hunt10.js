// 🔎 换个人来找毛病第十轮（纯 node，几部手机跑整份真的 app）。每一条都先在旧的代码上红过才修
// node test/t_hunt10.js [a,b…]；旧的：WIN_SRC=旧的 src 文件夹 node test/t_hunt10.js；f 只看几个游戏：HXK=pong,chairs
const A = require('./lib_act'), G0 = require('./lib_gmb'), SD = +(process.env.HXS || 1), FIN = /^(over|done|end|win|lose|boom|fail|pass)$/, { room, begin, run, until } = A, only = (process.argv[2] || '').split(',').filter(Boolean), src = process.env.WIN_SRC;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }, T = {}, clean = W => ok(!W.err.length, '没有出错 ' + (W.err[0] || ''));

// a. 手挥大乒乓：2 对 2 / 3 对 3 赢了，整队都算第一（以前只有一个人算赢，队友记第 2 名）；比分赛整队 +1；1 对 1 照旧
T.a = async () => {
  for (const n of [4, 2]) { const [W, ...L] = await room(n, { seed: 3 + n, src }), g = () => W.db().g; await L[0].save(st => { st.match = { game: 'pong', n: 3, round: 0, score: {}, done: false }; }); if (!await begin(W, L, 'pong')) return ok(false, '乒乓开得起来'); await L[0].save(st => { st.g.score = [6, 6]; }); await until(W, () => g().ph === 'over', 60000); await run(W, 3000);
    const w = g().ids.filter(id => g().team[id] === g().win), d = W.db(), r = d.res.rank; ok(g().ph === 'over' && w.length === n / 2 && w.every(id => r[id] === 1) && g().ids.filter(id => r[id] === 1).length === w.length, `${n} 个人：赢的 ${w.length} 个都是第一（${JSON.stringify(r)}）`); ok(w.every(id => d.match.score[id] === 1) && Object.keys(d.match.score).length === w.length, `比分赛：赢的那队每人 +1（${JSON.stringify(d.match.score)}）`); clean(W); }
};

// b. 蛇梯棋、吹气球：轮到的人关掉网页走了 → 第一次等，之后每一轮几秒就过，不可以每一轮都等满 15 秒；在的人不会被抢走
T.b = async () => {
  for (const k of ['ladder', 'balloon']) { const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], k, { n: 8 })) return ok(false, k + ' 开得起来'); W.cut('pc', 9e8); await a.save(st => { st.g.turn = st.g.ids.indexOf('pb'); st.g.at = W.now; if (st.g.pop) st.g.pop = 99; }); const k0 = g().k; await run(W, 13000); ok(g().k === k0, `${k}：在的人想 13 秒，不会帮他按`); await run(W, 8000); let mx = 0;
    for (let r = 0; r < 4; r++) { await a.save(st => { const q = st.g; q.turn = q.ids.indexOf('pc'); q.at = W.now; q.k = (q.k || 0) + 1; if (q.pos) q.pos.pc = 0; if (q.pop) { q.ph = 'play'; q.pumps = 0; q.pop = 99; } }); const t = W.now; await until(W, () => g().ids[g().turn] !== 'pc' || g().ph !== 'play', 60000); mx = Math.max(mx, (W.now - t) / 1000); } ok(mx < 11, `${k}：走掉的人那一轮最久等 ${mx.toFixed(1)} 秒`); clean(W); }
};

// c. 心脏病：有人走了以后，在的人最慢的一样要扣分（以前只扣走掉的人）；拍的那一下刚好翻下一张，不可以算在新的那张
T.c = async () => {
  { const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'slap')) return ok(false, '心脏病开得起来'); W.cut('pc', 9e8); await run(W, 14000); const p0 = { ...g().pen }; let n = 0; const seen = new Set();
    for (let t = 0; t < 400 && n < 3 && g().ph === 'play'; t++) { const q = g(); if (q.i >= 0 && !seen.has(q.i) && q.deck[q.i] === (q.i % 13) + 1) { seen.add(q.i); n++; await run(W, 300); a.x('GAMES.slap.acts.slap()'); await run(W, 500); b.x('GAMES.slap.acts.slap()'); } await run(W, 100); } await run(W, 4000); const d = id => (g().pen[id] || 0) - (p0[id] || 0); ok(n === 3 && d('pb') === 3 && !d('pa') && d('pc') >= 3, `三张该拍的，小美每次最慢：扣 ${d('pb')}，阿一 ${d('pa')}，走掉的 ${d('pc')}`); clean(W); }
  { const [W, a, b] = await room(2, { seed: 4, src, lat: 200 }), g = () => W.db().g; if (!await begin(W, [a, b], 'slap')) return ok(false, '心脏病开得起来'); await a.save(st => { st.g.deck = st.g.deck.map((x, i) => (i === 3 ? 4 : ((i + 5) % 13) + 1)); }); await until(W, () => g().i === 3, 30000); const at = W.now; await run(W, 900); /* 小美拍，还没送到，房主先翻了下一张 */ a.x('GAMES.slap.acts.flip()'); b.x('GAMES.slap.acts.slap()'); await run(W, 1500); ok(g().i >= 4 && g().slaps.pb == null, `翻到第 ${g().i + 1} 张：刚才那一下没有算进来`); clean(W); }
};

// d. Emoji 猜词、抢红包：有人走了，在的人都答对 / 都抢了 → 马上开，不用每一题都等满时间；只剩没答的人就照样等他
T.d = async () => {
  for (const k of ['emoji', 'angpao']) { const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g, full = k === 'emoji' ? 25 : 10; if (!await begin(W, [a, b, c], k)) return ok(false, k + ' 开得起来'); W.cut('pc', 9e8); await until(W, () => g().ph === 'show', 60000); await run(W, 20000); /* 等到他真的算走掉 */ const go = p => (k === 'emoji' ? p.x('save(st => emoHit(st, me.id)), 0') : p.x('GAMES.angpao.acts.open(), 0'));
    a.x(`GAMES.${k}.acts.next(), 0`); await until(W, () => g().ph !== 'show', 5000); let t = W.now; await run(W, 500); go(a); await run(W, full * 150); ok(g().ph !== 'show', `${k}：还有一个在的人没好，等他`); go(b); await until(W, () => g().ph === 'show', 40000); const s = (W.now - t) / 1000; ok(s < full - 2, `${k}：在的人都好了，${s.toFixed(1)} 秒开（满的是 ${full} 秒）`); if (k === 'angpao') ok(Object.keys(g().got).length === 3 && Object.values(g().got).every(v => v > 0) && Object.values(g().sum).reduce((x, y) => x + y, 0) >= 200, '红包分完，没有少'); clean(W); }
};

// e. 心脏病：房主断网几秒，翻牌没存到 → 网络回来照样翻下去，不会停在那一张
T.e = async () => {
  for (const ms of [4000, 9000]) { const [W, a, b, c] = await room(3, { seed: 3, src }), g = () => W.db().g; if (!await begin(W, [a, b, c], 'slap')) return ok(false, '心脏病开得起来'); await until(W, () => g().i === 2, 30000); W.cut('pa', ms); await run(W, ms + 1000); const i = g().i; await run(W, 20000); ok(g().i > i + 3, `房主断网 ${ms / 1000} 秒：之后 20 秒从第 ${i + 1} 翻到第 ${g().i + 1} 张`); clean(W); }
};

// g. 黑八 / 斯诺克的比赛（真人 + 补位电脑）：房主走掉、有人锁屏、有人重开网页 → 比赛照样打到冠军，每台手机同一个冠军，成绩一人一次；再开一场是新的赛程
T.g = async () => {
  for (const k of (process.env.HXK || 'pool8,snooker').split(',')) {
    const N = +(process.env.HXN || 4), [W, ...L] = await room(N, { src, seed: 40 + SD, lat: 150 }), g = () => W.db().g, live = () => L.filter(p => !p.cut), fast = p => p.x('window.__tqFast = 1, window.__tqAuto = 1, window.__tqcT = { DRAW: 100, ONE: 60, HOLD: 300, GAP: 500, OVER: 400, FRAME: 300, AWAY: 3000, LEFT: 200, THINK: 0, AIM: 0 }, 0'); L.forEach(fast); await run(W, 2000); const note = [], tm = [];
    for (let r = 0; r < 2; r++) {
      if (!await begin(W, live(), k, { mode: 'cup', fill: N + 2, lv: 1 })) { note.push('开不起来'); break; } if (g().ph === 'over') note.push('留着上一场'); const t0 = W.now; let did = 0, last = '', t = W.now;
      while (g().ph !== 'over') { const e = W.now - t0; if (!r && !did && e > 9000) { did = 1; W.cut(W.db().hostId, 9e8); } if (!r && did === 1 && e > 14000) { did = 2; A.lock(W, live().find(p => p.id !== W.db().hostId), 40000); } if (!r && did === 2 && e > 32000) { did = 3; const v = live().filter(p => p.id !== W.db().hostId && !p.hid).pop(), i = L.indexOf(v); L[i] = await A.back(W, v.id, { src }); fast(L[i]); }
        await run(W, 500); if (W.db().phase !== 'play') { note.push('自己结束了'); break; } const j = JSON.stringify(g()); if (j !== last) { last = j; t = W.now; } if (W.now - t > 130000 || W.now - t0 > 2400000) { note.push(`第 ${r + 1} 场卡住 ${JSON.stringify({ ph: g().ph, ms: g().T.ms }).slice(0, 900)}`); break; } }
      if (process.env.HXV) console.log('  完', Math.round((W.now - t0) / 1000), did, JSON.stringify(g()).slice(0, 1500), JSON.stringify(W.db().res).slice(0, 400)); tm.push(Math.round((W.now - t0) / 1000)); await run(W, 8000); const js = JSON.stringify(W.db()); if (live().some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); const h = live().filter(p => p.x('role') === 'host'); if (h.length !== 1) { note.push(h.length + ' 个房主'); break; } h[0].x('lobby.toLobby')(); await run(W, 6000);
    }
    const s = W.stats(), n = Object.values(s).map(x => (x.g || {})[k] ? (x.g[k].n != null ? x.g[k].n : JSON.stringify(x.g[k])) : 0); if (process.env.HXV) console.log(JSON.stringify(s).slice(0, 600)); ok(!note.length, `${k} 比赛：有人走掉、锁屏、重开还是打到冠军（${tm.join('、')} 秒）${note.join('、')}`); clean(W);
  }
};

// f. 每个游戏：打到一半房主关掉网页走了、一个人锁屏 40 秒、一个人重开网页 → 打得完、画面一样、一个房主、成绩一人一次；再开一局不会留着上一局的
T.f = async () => {
  for (const k of (process.env.HXK || 'pong,hoop,brawl,chairs,balloon,boss').split(',')) {
    const note = [], tm = [], N = +(process.env.HXN || 5), [W, ...L] = await room(N, { src, seed: 30 + SD, lat: 150 }), g = () => W.db().g, live = () => L.filter(p => !p.cut); L.forEach(p => A.play(W, p, 220)); await run(W, 3000);
    for (let r = 0; r < 2; r++) {
      if (!await begin(W, live(), k)) { note.push('开不起来'); break; } if (FIN.test(g().ph)) note.push('留着上一局'); if (process.env.HXV) console.log(k, r, JSON.stringify(g()).slice(0, 500)); const t0 = W.now; let did = 0, last = '', t = W.now;
      while (!FIN.test(g().ph)) {
        const e = W.now - t0; if (!r && !did && e > 7000) { did = 1; W.cut(W.db().hostId, 9e8); } if (!r && did === 1 && e > 11000) { did = 2; A.lock(W, live().find(p => p.id !== W.db().hostId), 40000); } if (!r && did === 2 && e > 28000) { did = 3; const v = live().filter(p => p.id !== W.db().hostId && !p.hid).pop(), i = L.indexOf(v); L[i] = await A.back(W, v.id, { src }); A.play(W, L[i], 220); }
        await run(W, 500); if (W.db().phase !== 'play') { note.push('自己结束了'); break; } const j = JSON.stringify({ ...g(), at: 0 }); if (j !== last) { last = j; t = W.now; } if (W.now - t > 130000 || W.now - t0 > +(process.env.HXT || 900) * 1000) { note.push(`第 ${r + 1} 局卡在 ${g().ph} ${JSON.stringify(g()).slice(0, 700)}`); break; }
      }
      L.forEach(p => A.idle(p)); tm.push(Math.round((W.now - t0) / 1000)); const e0 = JSON.stringify(g()); await run(W, 45000); const js = JSON.stringify(W.db()); if (live().some(p => JSON.stringify(p.st()) !== js)) note.push('画面不一样'); if (W.db().phase !== 'play' || (!FIN.test(g().ph) && g().try == null && k !== 'chain') /* 合作的：乱按会按到「再试一次」，不算 */) note.push('打完又变了：' + W.db().phase + ' ' + JSON.stringify(g()).slice(0, 260)); if (process.env.HXV) console.log('  完', e0.slice(0, 900), JSON.stringify(W.db().res)); const h = live().filter(p => p.x('role') === 'host'); if (h.length !== 1) { note.push(h.length + ' 个房主'); break; } h[0].x('lobby.toLobby')(); L.forEach(p => { if (!p.cut) A.play(W, p, 220); }); await run(W, 6000);
    }
    if (W.stats().some(x => x.plays > 2)) note.push('成绩记多了'); if (W.err.length) note.push(W.err[0]); ok(!note.length, `${k}：有人走掉、锁屏、重开还是玩得完（${tm.join('、')} 秒）${note.join('、')}`);
  }
};

(async () => { for (const n in T) if (typeof T[n] === 'function' && !only.length || only.includes(n)) { const t = Date.now(); console.log('— ' + n); try { await T[n](); } catch (e) { ok(false, n + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`  ${((Date.now() - t) / 1000).toFixed(1)} 秒`); } console.log(bad ? `❌ ${bad} 个不对` : '全部过'); process.exit(bad ? 1 : 0); })();
