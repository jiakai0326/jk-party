// 🚪 动作 / 3D 游戏换房间：A 房玩到一半，全部人去 B 房玩同一个；和一个人离开 A 房、去 B 房玩同一个、再回来 A 房（2026-12-27）。真按钮乱按，纯 node
// 看：上一间房的东西有收掉、开着的计时器和 window 上的 listener 没有一直多、玩得完、每台一样
// node test/t_rm3_move.js a（短的）/ b（躲猫猫、勾勾乐、狙击…）/ kart,rush（只跑这几个）/ 不写 = 全部
const N = require('./lib_ngt'), A = require('./lib_act'), { world } = require('./lib_room'), { run, until, hands, calm, errs, same, over, start } = N; let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); };
const VAR = { hide: 'hid', hook: 'gou', movers: 'mvr', escape: 'ez', kart: 'kat', snipe: 'zj', horde: 'hrd', rush: 'ob', bond: 'bnd', dunk: 'dk', bow: 'bw', cam: 'cm', hao: 'hm', zap: 'zp', bball: 'kb', mozzie: '', pool8: '', snooker: '' };
const LONG = { hide: 640, hook: 640, snipe: 640, horde: 900 }, PA = 'kart,rush,horde,dunk,bow,bball,escape,mozzie,hao', AR = process.argv[2] || '', ALL = Object.keys(VAR), only = AR === 'a' ? PA.split(',') : AR === 'b' ? ALL.filter(k => !PA.split(',').includes(k)) : AR.split(',').filter(Boolean), CAP = g => (LONG[g] || 160) * 1000, GS = only.length ? only : ALL, ENDS = new Set(['hide', 'hook', 'snipe', 'kart', 'rush', 'horde', 'dunk', 'bball', 'escape', 'mozzie', 'bow']); // 这几个时间内一定打得完；别的乱按打不完（要合作、要镜头、要猜对），只看每台一样
const watch = (b, q) => { q.ls = new Set(); const add = b.addEventListener, rem = b.removeEventListener, id = f => (f.__i = f.__i || Math.random()); b.addEventListener = (n, f, o) => { q.ls.add(n + id(f)); add(n, f, o); }; b.removeEventListener = (n, f, o) => { if (f) q.ls.delete(n + id(f)); rem(n, f, o); }; };
const cnt = p => p.iv.size + '/' + p.ls.size, left = (p, g) => VAR[g] && p.x(`typeof ${VAR[g]} === 'undefined' ? '找不到' : ${VAR[g]} ? '还在' : ''`);
const mk = async W => { const L = []; for (let i = 0; i < 3; i++) L.push(await N.phone(W, N.ID(i), { w: watch })); return L; };
const open = async (W, L) => { const c0 = W.code; L[0].x('createRoom')(); if (!await until(W, () => L[0].st() && L[0].x('code') !== c0, 9000)) throw new Error('开不到房'); await run(W, 800); W.code = L[0].x('code'); for (const p of L.slice(1)) { p.x('joinRoom')(W.code); await run(W, 400); } if (!await until(W, () => L.every(p => p.st() && p.st().code === W.code && p.st().players.length === L.length), 12000)) throw new Error('去不到'); await run(W, 800); };
(async () => {
  for (const g of GS) try { A.seed(3); N.B.seed(3); { // 一、大家一起换
      const W = world({ prov: 0 }), L = await mk(W), n = []; await open(W, L);
      for (const r of [1, 2, 3]) { if (!await start(W, L, g)) throw new Error('第 ' + r + ' 间开不了'); await run(W, 300); for (const p of L) hands(W, p, 1); await until(W, () => over(W.db()), r === 2 ? CAP(g) : 9000); const end = over(W.db()); calm(L); if (r === 2) { await run(W, 5000); say(g + (end || ENDS.has(g) ? '：第二间房玩得完，每台一样' : '：第二间房每台一样（乱按打不完，只看这个）'), (end || !ENDS.has(g)) && same(W, L), end ? '打完' : '没打完'); }
        if (r === 3) break; for (const p of L) { p.lobby.exit(); await run(W, 300); } await run(W, 1500); const o = L.map(p => left(p, g)).filter(Boolean); if (o.length) say(g + '：离开后东西有收掉', false, o.join()); n.push(L.map(cnt).join(' ')); await open(W, L); }
      say(g + '：换两次房间，计时器和 listener 没有多', n[0] === n[1], n.join(' → ')); if (errs(W).filter(e => !/乱按/.test(e)).length) say(g + '：没有错误', false, errs(W)[0]);
    } { // 二、一个人去别间再回来
      const W = world({ prov: 0 }), L = await mk(W), q = L[2]; await open(W, L); const c1 = W.code; if (!await start(W, L, g)) throw new Error('开不了'); for (const p of L) hands(W, p, 1); await run(W, 9000); calm([q]);
      q.lobby.exit(); await run(W, 500); const live = !over(W.db()); W.code = null; q.x('createRoom')(); await until(W, () => q.st() && q.x('code') !== c1, 9000); W.code = q.x('code'); await run(W, 600); for (let i = 0; i < 3; i++) { q.lobby.bot(); await run(W, 500); }
      const ok2 = await start(W, [q], g); if (ok2) { hands(W, q, 1); await run(W, 5000); calm([q]); } q.lobby.exit(); await run(W, 500); W.code = c1; q.x('joinRoom')(c1); const back = await until(W, () => q.st() && q.x('code') === c1, 9000); await run(W, 1500); hands(W, q, 1); await run(W, 4000); calm(L); const s = await until(W, () => same(W, L), 6000);
      say(g + '：去别间再回来，还接得上，每台一样', back && s && q.st().gid === W.db().gid, `${ok2 ? '' : '（第二间一个人开不了）'}${live ? '' : '（回来前打完了）'}`); if (errs(W).filter(e => !/乱按/.test(e)).length) say(g + '：回来没有错误', false, errs(W)[0]);
    } } catch (e) { say(g, false, e.stack.split('\n').slice(0, 3).join(' | ')); }
  console.log(bad ? `=== ${bad} 个没过` : '=== ALL OK'); process.exit(bad ? 1 : 0);
})();
