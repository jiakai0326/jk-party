// 🚪 要合作、要镜头、要轮流的几个（绑在一起、搬家、镜头大逃杀、真人枪战、8 球、斯诺克）：A 房玩到一半，全部人去 B 房玩同一个，玩到完（2026-12-27）。纯 node
// 乱按打不完，所以用游戏自己的电脑脑袋帮每个人玩。看：第二间打得完、每台的名次和结果卡一样、再来一局开得起来
// node test/t_left_two.js  全部；node test/t_left_two.js bond,cam  只跑这几个；quick = 搬家只搬最后两关（整套用；全部八关要 100 秒）
const N = require('./lib_ngt'), A = require('./lib_act'), { world } = require('./lib_room'), { run, until, hands, calm, over, start, same, errs, card } = N, only = (process.argv[2] || '').split(',').filter(x => x && x !== 'quick'), QUICK = process.argv[2] === 'quick'; let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); };
const each = (L, f) => L.forEach(p => { try { if (p.st() && p.st().phase === 'play') p.x(f); } catch (e) { p.bad = e.stack.slice(0, 200); } });
// go = 开打之后（每一局一次）；step = 每 0.5 秒帮大家动一下；end = 这样算打完；n = 几个人；cap = 最多几秒
const G = {
  bond: { n: 3, cap: 1500, step: L => each(L, 'bnd && (bnd.auto = 1)'), end: g => g.ph === 'over' },
  movers: { n: 3, cap: 3000, step: L => each(L, "mvr && (mvr.auto = 1); if (role === 'host' && S.g.ph === 'clear') mvrNext()"), end: g => g.ph === 'over' },
  cam: { n: 4, cap: 400, hands: 1, step: L => each(L, 'if (cm) { const t = S.g.ids.find(i => i !== me.id && cmAlive(S.g, i) && cmSee(me.id, i) === 2); if (t && Math.random() < 0.3) cmFire(S.g.num[t]); }'), end: g => g.ph === 'over' },
  zap: { n: 3, cap: 300, go: async (W, L) => { await L[0].save(st => { const g = st.g; g.ids.forEach((id, i) => { g.col = { ...g.col, [id]: [i * 90, 200 - i * 60, i * 40] }; g.hex = { ...g.hex, [id]: '#f00' }; }); }); L[0].x('zpGo()'); await until(W, () => W.db().g.ph === 'play', 5000); }, step: L => each(L, "if (zp && S.g.ph === 'play' && zpEl() > 0 && !zp.dead && Math.random() < 0.5) { zp.sh++; const o = S.g.ids.filter(i => i !== me.id); bcast({ t: 'zph', to: o[Math.floor(Math.random() * o.length)], by: me.id, hs: 0, k: zp.sh }); }"), end: g => g.ph === 'over' },
  pool8: { n: 2, cap: 900, pre: p => { p.w.__tqAuto = 1; p.w.__tqFast = 1; }, end: g => g.ph !== 'play' },
  snooker: { n: 2, cap: 2400, pre: p => { p.w.__tqAuto = 1; p.w.__tqFast = 1; }, end: g => g.ph !== 'play' },
};
const open = async (W, L) => { const c0 = W.code; L[0].x('createRoom')(); if (!await until(W, () => L[0].st() && L[0].x('code') !== c0, 9000)) throw new Error('开不到房'); await run(W, 800); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await run(W, 400); } await until(W, () => L.every(p => p.st() && p.st().code === W.code && p.st().players.length === L.length), 12000); await run(W, 500); };
(async () => {
  for (const g in G) { if (only.length && !only.includes(g)) continue; const o = G[g], T0 = Date.now(); try {
    A.seed(7); N.B.seed(7); const W = world({ prov: 0 }), L = []; for (let i = 0; i < o.n; i++) L.push(await N.phone(W, N.ID(i))); if (o.pre) L.forEach(o.pre); let res = '';
    const play = async ms => { if (o.go) await o.go(W, L); if (o.hands) for (const p of L) hands(W, p, 1); const e = W.now + ms; while (W.now < e && !o.end(W.db().g)) { if (o.step) o.step(L); await run(W, 500); } calm(L); return o.end(W.db().g); };
    await open(W, L); if (!await start(W, L, g)) throw new Error('第一间开不了'); await play(12000); for (const p of L) { p.lobby.exit(); await run(W, 300); } await run(W, 800);
    await open(W, L); if (!await start(W, L, g)) throw new Error('第二间开不了'); if (QUICK && g === 'movers') await L[0].save(st => { st.g.lv = L[0].x('MVR_LV.length') - 2; }); const t0 = W.now, end = await play(o.cap * 1000), sec = Math.round((W.now - t0) / 1000); await run(W, 5000); const st = W.db(), C = L.map(p => (card(p) || (p.root.querySelector('.mvr-card') || p.root.querySelector('.bnd-card') || { textContent: '' }).textContent.replace(/再玩一次.*$|再来.*$|等房主.*$|回大厅.*$/s, '')).replace(/（你.*?）|\s+/g, '')), one = new Set(C).size === 1; res = `${sec} 秒，${st.g.ph}${st.g.rank ? '，名次 ' + st.g.rank : ''}`;
    say(g + '：第二间房打得完', end, res + (end ? '' : ' ' + JSON.stringify(st.g).slice(0, 300))); if (end) say(g + '：每台的资料、名次、结果卡一样', same(W, L) && one && !!C[0], one && C[0] ? C[0].slice(0, 60) : C.join(' / ').slice(0, 300));
    const id0 = st.gid, ok = await start(W, L, g); await play(6000); say(g + '：再来一局开得起来', ok && W.db().gid === id0 + 1 && same2(W, L), W.db().g.ph); const e = [...errs(W).filter(x => !/乱按/.test(x)), ...L.map(p => p.bad).filter(Boolean)]; if (e.length) say(g + '：没有错误', false, e[0]);
  } catch (e) { say(g, false, e.stack.split('\n').slice(0, 3).join(' | ')); } console.log(`   （${((Date.now() - T0) / 1000).toFixed(0)} 秒）`); }
  console.log(bad ? `=== ${bad} 个没过` : '=== ALL OK'); process.exit(bad ? 1 : 0);
})();
same2 = (W, L) => L.every(p => p.st() && p.st().gid === W.db().gid && p.st().g.seed === W.db().g.seed);
