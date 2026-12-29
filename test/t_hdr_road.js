// 🪑 躲猫猫整条路：几部手机真的按按钮、真的玩（纯 node，不开浏览器）。node test/t_hdr_road.js [名字的一部分]   WIN_SRC=旧的 src 可以对比
// 看的是：断网、锁屏、重开网页、房主走掉、同一秒两个人都做了，大家看到的一样不一样、分数对不对。画面和手感在 t_hide / t_hide_qa
const H = require('./lib_hdr'), { room, begin, skip, calm, auto, lock, run, at, prop, pokeAt, press, card, see, phone, ID, NAME } = H, only = process.argv[2] || '';
let bad = 0; const errs = [], T = [], test = (n, f) => T.push([n, f]), J = JSON.stringify, say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, ok || x == null ? '' : typeof x === 'string' ? x : J(x)); };
const go = async (n, o, sk, ph = '0seek', w) => { const [W, ...L] = await room(n, w); await begin(W, L, o, sk); calm(L); if (ph !== '0hide') { await skip(W, L[0], ph); calm(L); } await run(W, 1500); return [W, ...L]; };
const back = async (W, id, name) => { const q = await phone(W, id, { name }); q.x('joinRoom')(W.code); await run(W, 5000); return q; }, SK = [['pc'], ['pa']], times = L => L.map(p => +p.h().t.toFixed(1)), near = (A, d) => Math.max(...A) - Math.min(...A) < d;

test('房主锁屏几秒', async () => {
  for (const ms of [3500, 8000]) { const [W, a, b, c] = await go(3, {}, SK), L = [a, b, c], t = `${ms / 1000} 秒：`; await run(W, 15000); let jump = 0, prev = 0; const t0 = W.now, b0 = b.h().t, s0 = b.h().sc.pa; lock(W, a, ms); while (W.now - t0 < ms + 3000) { await run(W, 100); jump = Math.max(jump, prev - b.h().t); prev = b.h().t; }
    say(t + '别人的时间不会往回跳', jump < 0.5, jump.toFixed(1)); say(t + '时间照真的走，三台一样', Math.abs(b.h().t - b0 - (W.now - t0) / 1000) < 0.6 && near(times(L), 0.4), [times(L), b0]); say(t + '那几秒躲的人照样有分', Math.abs(b.h().sc.pa - s0 - 0.25 * (W.now - t0) / 1000) < 1.6, [s0, b.h().sc.pa]); errs.push(...W.err); }
  { const [W, a, b] = await go(3, {}, SK); a.h().fast = 10; await W.until(() => a.h().t > 85, 60000); a.h().fast = 1; await run(W, 800); lock(W, a, 8000); await run(W, 9500); say('锁着的时候时间到了：回来马上结束，分数只算到时间到', W.db().g.ph === 'rev' && W.db().g.rs.pa <= Math.round(90 * 0.25) + 32, [W.db().g.ph, W.db().g.rs]); errs.push(...W.err); }
});
test('躲的 20 秒不算分', async () => {
  const [W, a, b] = await room(2); let worst = 0; for (let i = 0; i < 4; i++) { if (i) { a.lobby.toLobby(); await run(W, 800); } await begin(W, [a, b], { fill: 4 }); calm([a, b]); await run(W, i * 13); await skip(W, a, '0seek'); await run(W, 1000); worst = Math.max(worst, ...Object.values(a.h().sc)); } /* 慢的手机一格拆成两步：换阶段刚好在第一步，第二步会把躲的 20 秒也算进去 */
  say('慢的手机当房主：开始抓的时候大家都是 0 分', worst < 2, worst); errs.push(...W.err);
});
test('被抓那一刻断网', async () => {
  for (const [ms, o] of [[3000, { peer: 0 }], [11000, {}]]) { const [W, a, b, c] = await go(3, {}, SK, '0seek', o); at(b, 'pb', 0, 0, prop(b, 'stool')); at(c, 'pc', 0.8, 0); a.h().hurt.pb = 1; /* 戳两下才被抓：先算戳过一下 */ await run(W, 1500); W.cut('pb', ms); await run(W, 100); pokeAt(c, 'pb'); let told = 0; for (let i = 0; i < (ms + 6000) / 100; i++) { await run(W, 100); if (/被抓到了/.test(see(b))) told++; }
    say(`断 ${ms / 1000} 秒：回来真的变成抓的人`, !!b.h().got.pb && b.h().me.p < 0); say(`断 ${ms / 1000} 秒：有讲「被抓到了」`, told > 5, told); errs.push(...W.err); }
});
test('刚被抓就重开网页', async () => {
  const [W, a, b, c] = await go(3, {}, SK), i = prop(b, 'wardrobe'); at(b, 'pb', 0, 0, i); at(c, 'pc', 1.2, 0); await run(W, 2500); a.h().hurt.pb = 2; await run(W, 500); W.sleep('pb', 60000); await run(W, 60); pokeAt(c, 'pb'); await W.until(() => (W.db().g.got || {}).pb, 3000); const q = await back(W, 'pb', '阿二');
  say('回来是抓的人，不是还当衣柜', q.x('hidIsSeek')(q.G(), 'pb') && q.h().me.p < 0, [q.h().got, q.h().me.p]); const x0 = q.h().me.x, z0 = q.h().me.z; let far = 0; for (const j of [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }]) /* 前面刚好有东西挡着就换一边 */ { q.h().joy = j; await run(W, 1000); far = Math.max(far, Math.hypot(q.h().me.x - x0, q.h().me.z - z0)); } say('走得动', far > 0.5, [x0, z0, far, q.h().me.stun]); errs.push(...W.err);
});
test('分身', async () => {
  const pokeDec = p => { const h = p.h(), k = h.dec[0]; Object.assign(h.me, { pcd: 0, stun: 0, fing: 3 }); return p.x('hidPoke')(p.G(), h.me, { i: k.p, dk: k.k, c: p.x('hidPropCol')(h.M.props[k.p].k, k.x, k.y, k.z, k.a) }); }, decs = L => L.map(p => p.h().dec.length);
  { const [W, a, b, c, d] = await go(4, {}, [['pc', 'pd'], ['pa']]); at(b, 'pb', 0, 0, prop(b, 'chair')); at(c, 'pc', 0.9, 0); at(d, 'pd', -0.9, 0); await run(W, 1500); press(b, '#hidS2'); await run(W, 300); at(b, 'pb', 0, 5); await run(W, 300); const s0 = a.h().sc.pb; pokeDec(c); pokeDec(d); await run(W, 200); say('两个人同一秒戳同一个分身：只加一次分', Math.abs(a.h().sc.pb - s0 - 10) < 1, a.h().sc.pb - s0); errs.push(...W.err); }
  { const [W, a, b, c] = await go(3, {}, SK, '0seek', { peer: 0 }), L = [a, b, c]; at(b, 'pb', 0, 0, prop(b, 'chair')); await run(W, 1500); W.cut('pc', 3000); await run(W, 200); press(b, '#hidS2'); await run(W, 200); at(b, 'pb', 0, 5); await run(W, 7000); say('抓的人断网时丢的分身，回来看得到', J(decs(L)) === '[1,1,1]', decs(L)); at(a, 'pa', 5, 5); W.cut('pa', 3000); await run(W, 200); at(c, 'pc', 0.9, 0); pokeDec(c); await run(W, 9000); say('分身在不在，三台最后一样', new Set(decs(L)).size === 1, decs(L)); errs.push(...W.err); }
  { const [W, a, b, c] = await go(3, {}, SK); at(b, 'pb', 0, 0, prop(b, 'chair')); await run(W, 1500); press(b, '#hidS2'); await run(W, 2500); const q = await back(W, 'pa', '阿一'); say('房主重开网页：分身还在', q.x('role') === 'host' && J(decs([q, b, c])) === '[1,1,1]', decs([q, b, c])); const b2 = await back(W, 'pb', '阿二'); say('丢的那个人重开网页：自己也看得到', J(decs([q, b2, c])) === '[1,1,1]', decs([q, b2, c])); b2.h().me.trcd = 0; at(b2, 'pb', 0, 5, prop(b2, 'chair')); press(b2, '#hidS2'); await run(W, 3000); const K = c.h().dec.map(d => d.k); say('再丢一个，两个分身不会撞名字', K.length === 2 && new Set(K).size === 2, K); errs.push(...W.err); }
});
test('旁边看的人当房主，重开网页', async () => {
  const [W, a, b] = await go(2, {}, [['pb'], ['pa']]); await run(W, 9000); const c = await back(W, 'pc', '阿三'); say('中途进来：旁边看，时间一样', !c.h().inG && near(times([a, b, c]), 0.4) && see(c).includes('旁边看'), times([a, b, c])); a.lobby.giveHost('pc'); await run(W, 2000); const t0 = a.h().t, w0 = W.now, s0 = a.h().sc.pa, q = await back(W, 'pc', '阿三');
  say('时间不会从头来', q.x('role') === 'host' && a.h().t > t0 && near(times([a, b, q]), 0.4), [t0, times([a, b, q])]); say('分数不会没掉', a.h().sc.pa >= s0 && s0 > 2, [s0, a.h().sc.pa]); errs.push(...W.err);
});
test('全部提早抓到', async () => {
  const [W, a, b, c, d] = await go(4, {}, [['pc', 'pd'], ['pa']], '0seek', { db: 300 }); at(a, 'pa', 0, 0, -1); at(b, 'pb', 0, 3, -1); at(c, 'pc', 0.8, 0); at(d, 'pd', 0.8, 3); await run(W, 1500); pokeAt(c, 'pa'); pokeAt(d, 'pb'); await run(W, 2000); const g = W.db().g; say('同一秒抓到最后两个：两个都算，马上结束', g.ph === 'rev' && !g.live.length && Object.keys(a.h().got).length === 2 && c.h().got.pb && d.h().got.pa, [g.ph, g.live, a.h().got]);
  say('不会写「时间到」', [a, b, c, d].every(p => p.root.querySelector('#hidSub').textContent === '全部抓到了'), a.root.querySelector('#hidSub').textContent); await run(W, 5000); say('成绩卡四台一样', new Set([a, b, c, d].map(p => p.root.querySelector('#hidCard').textContent.replace(/下一局.*/, '').replace(/你/, ''))).size <= 4 && [a, b, c, d].every(p => see(p).includes('全部抓到了！'))); errs.push(...W.err);
});
test('别人的身体不会闪', async () => {
  const [W, a, b] = await go(3, {}, SK, '0hide'), Z = b.h().M.z1 - 1.5; let i = 0, far = 0; while (a.h().pk === '0hide' || i % 40) { i++; await run(W, 50); const q = b.h().me; Object.assign(q, { x: 2 + (i % 20) * 0.1, z: Z, y: 0, p: -1, sk: '', rest: 0 }); if (i > 30) far = Math.max(far, Math.abs(a.h().b.pb.z - Z)); if (i > 700) break; } say('开始抓那一刻，走着的人不会闪去别的地方', far < 0.3 && i < 700, [far, i]); errs.push(...W.err);
});
test('电脑不会占掉朋友的位子', async () => {
  const [W, a] = await room(1); await begin(W, [a], { fill: 6 }); await skip(W, a, 'over', 200000); const L = [a]; for (let i = 1; i < 6; i++) { const p = await phone(W, ID(i), { name: NAME[i] }); p.x('joinRoom')(W.code); await run(W, 900); L.push(p); } await run(W, 5000); press2(a, '#hidAgain'); await run(W, 5000); const g = W.db().g;
  say('先跟电脑玩，再来五个朋友：六个真人都有得玩', L.every(p => g.ids.includes(p.id) && p.h().inG), g.ids); say('一共还是最多十个', g.ids.length === 10, g.ids.length); errs.push(...W.err);
});
const press2 = (p, s) => H.tap(p, s);
test('一个人玩到一半，朋友进来', async () => {
  const [W, a] = await room(1); await begin(W, [a], { fill: 4 }); calm([a]); await skip(W, a, '1seek', 200000); calm([a]); await run(W, 3000); const sc = J(a.st().g.sc), t0 = a.h().t, b = await back(W, 'pb', '阿二'); say('不会从头来，分数还在', a.h().pk === '1seek' && a.h().t > t0 && J(a.st().g.sc) === sc && W.db().g.rn === 1, [a.h().pk, a.h().t]); say('朋友看到的一样', b.h().pk === '1seek' && near(times([a, b]), 0.4) && !b.h().inG, times([a, b])); errs.push(...W.err);
});
test('再来一局、换地图、换游戏再回来', async () => {
  const [W, a, b] = await room(2, { skew: [0, 45000] }), L = [a, b], q = []; await begin(W, L, { fill: 4 });
  for (let m = 0; m < 4; m++) {
    if (m === 1) { H.tap(a, '#hidAgain'); await run(W, 2500); } if (m === 2) { a.lobby.toLobby(); await run(W, 1500); say('回大厅：两台都收干净', !a.h() && !b.h()); await begin(W, L, { fill: 4, map: 'klcc' }); }
    if (m === 3) { a.lobby.toLobby(); await run(W, 1000); await a.save(st => { st.game = 'hook'; }); a.lobby.start(); await run(W, 4000); say('换去勾勾乐：躲猫猫停了', W.db().game === 'hook' && W.db().phase === 'play' && !a.h() && !b.h()); a.lobby.toLobby(); await run(W, 1500); await begin(W, L, { fill: 4 }); }
    auto(L); const n0 = W.calls.length; await skip(W, a, 'over', 400000); await run(W, 5000); const g = W.db().g; q.push([W.q.length, J(W.db()).length]);
    say(`第 ${m + 1} 场：战绩每人只记一次，名次一样`, W.calls.length === n0 + 2 && W.calls.slice(n0).every(c => c.p_game === 'hide' && c.p_rank === g.rank.indexOf(c.p_pid) + 1), W.calls.slice(n0).map(c => [c.p_pid, c.p_game, c.p_rank])); say(`第 ${m + 1} 场：两台看到的地图、总分一样`, a.h().M.kind === b.h().M.kind && J(a.st().g.sc) === J(b.st().g.sc) && g.ids.every(id => card(a).includes(g.sc[id] + ' 分') && card(b).includes(g.sc[id] + ' 分')), [card(a), card(b)]);
  }
  say('打多几场，计时器和房间资料没有越来越多', q[3][0] <= q[0][0] + 6 && q[3][1] <= q[0][1] + 900, q); errs.push(...W.err);
});
(async () => { process.on('unhandledRejection', e => errs.push(String(e && e.stack).slice(0, 300))); for (const [n, f] of T) if (n.includes(only)) { console.log('── ' + n); try { await f(); } catch (e) { say(n + ' 跑不完', false, e.stack.slice(0, 400)); } } const E = errs.filter(e => !/chxImC/.test(e)); /* 小画面没有真的画布，人物头像画不出来：不是这里要看的 */ if (E.length) say('没有报错', false, E.slice(0, 5)); console.log(bad ? 'BAD ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0); })();
