// 🚪 换一间房再玩同一个游戏：两间房的局号都从 1 开始，手机里记着的「这件事做过了」不可以把新的一局当成旧的（2026-12-27：换房间后抢凳子的音乐永远不停、猜词的时间到了没有人管）。真按钮，纯 node
// node test/t_ngt_room.js        全部；node test/t_ngt_room.js chairs,emoji  只跑这几个
const N = require('./lib_ngt'), { room, start, run, until, here, hands, calm, errs, same } = N, only = (process.argv[2] || '').split(',').filter(Boolean); let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); };
const G = { chairs: 60000, charades: 90000, emoji: 150000, balloon: 90000, seven: 60000 }, key = s => [s.ph, s.phase, s.round, s.turn, s.at, s.k].filter(x => x != null).join('.');
// 去新的房间：第一台开，别的跟着进
const move = async (W, L) => { for (const p of L) { p.lobby.exit(); await run(W, 300); } await run(W, 1200); const c0 = W.code; L[0].x('createRoom')(); await until(W, () => L[0].st() && L[0].x('code') !== c0, 6000); await run(W, 800); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await run(W, 400); } if (!await until(W, () => L.every(p => p.st() && p.st().code === W.code && p.st().players.length === L.length), 9000)) throw new Error('去不到新的房间'); await run(W, 800); };
(async () => {
  for (const g in G) { if (only.length && !only.includes(g)) continue; try {
    const [W, L] = await room(3, { seed: 3 }), out = [];
    for (const r of [1, 2]) { // 两间都不按任何东西：时间到了房主的手机要自己往下走
      if (r === 2) { calm(L); await move(W, L); } if (!await start(W, L, g)) throw new Error('第 ' + r + ' 间开不了'); for (const p of L) if (N.has(p, '#cdGo')) { N.tap(p, '#cdGo'); break; } /* 猜词：要有人按「开始 60 秒」 */ const seen = new Set(); let n = 0; for (const e = W.now + G[g]; W.now < e && !N.over(W.db()); ) { const k = key(W.db().g); if (!seen.has(k)) { seen.add(k); n++; } await run(W, 400); } out.push([n, W.db().gid, N.over(W.db()) ? '打完' : '没打完']);
    }
    say(`${g}：第二间房的第 ${out[1][1]} 局，时间到了照样往下走`, out[0][1] === out[1][1] && out[1][0] >= Math.max(2, out[0][0] * 0.5) && (out[0][2] !== '打完' || out[1][2] === '打完') && same(W, L), `第一间换了 ${out[0][0]} 次（${out[0][2]}），第二间 ${out[1][0]} 次（${out[1][2]}）`);
    if (errs(W).length) say(g + ' 没有错误', false, errs(W).slice(0, 2).join(' || '));
  } catch (e) { say(g, false, e.stack.split('\n').slice(0, 3).join(' | ')); } }
  for (const g of ['banluck']) { if (only.length && !only.includes(g)) continue; try { // 牌局：第一间翻开过的牌，第二间不可以一发下来就是翻开的
    const [W, L] = await room(3, { seed: 3 }); if (!await start(W, L, g)) throw new Error('开不了'); await run(W, 1500); for (const p of L) p.x("for (const c of S.g.hands[me.id] || []) peeked[c.id] = true; const pre = S.g.hands[me.id][0].id.replace(/[SHDCJ]\\d+$/, ''); for (const s of 'SHDC') for (let r = 1; r < 14; r++) peeked[pre + s + r] = true; 0"); await run(W, 1500);
    await move(W, L); if (!await start(W, L, g)) throw new Error('第二间开不了'); await run(W, 1200); const o = L.map(p => p.x('(S.g.hands[me.id] || []).filter(c => peeked[c.id]).length')); say(g + '：第二间房发的牌还没有翻开', o.every(x => !x), '已经翻开 ' + o);
  } catch (e) { say(g, false, e.stack.split('\n').slice(0, 3).join(' | ')); } }
  console.log(bad ? `=== ${bad} 个没过` : '=== ALL OK'); process.exit(bad ? 1 : 0);
})();
