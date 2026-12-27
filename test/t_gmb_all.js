// 🎲 回合制、猜词、小合作游戏：全部游戏同一张清单（纯 node，不开浏览器，几部手机真的按按钮）
// 每个游戏：最少 / 最多 / 单数人都开得起来、人不够会讲；大家同一秒乱按，每台一样、没有出错；连打 5 场、换去别的再换回来，房间资料不会越积越多；今晚的分和战绩一场只记一次
// node test/t_gmb_all.js            全部
// node test/t_gmb_all.js 2of4       第 2 份（共 4 份）
// node test/t_gmb_all.js uno big2   只跑这几个
const T = require('./lib_gmb'); let bad = 0; const no = (k, x) => { console.log(`❌ ${k}：${x}`); bad = 1; };
const ALL = 'draw spy imp wolf avalon whoami liar bomb quiz uno big2 gomoku count crew defuse blind insider spyf cham gartic charades emoji code wave same mind just quip fib likely wyr tod truth2 dixit cross numbomb guessnum rps c4 memory ladder maid slap ndg banluck hoo wheel angpao split seven burger chain pair lock diff sort mine simon memo seq sum mix kill eye tiles stack fruit catch mole miner tetris drum archery snake'.split(' ');
const a = process.argv.slice(2), part = /^(\d)of(\d)$/.exec(a[0] || ''), list = part ? ALL.filter((k, i) => i % +part[2] === +part[1] - 1) : a.length ? a : ALL;
const errs = W => [...new Set(W.err)].filter(x => !/children is not iterable|reading 'classList'/.test(x)); // 这两个是小画面自己没有的东西，不是游戏的错
const why = (W, L) => { const a = W.db(); return L.filter(p => JSON.stringify(p.st()) !== JSON.stringify(a)).slice(0, 3).map(p => { const y = p.st() || {}, f = (u, v, t) => Object.keys({ ...u, ...v }).filter(q => JSON.stringify(u[q]) !== JSON.stringify(v[q])).map(q => t + q + ' ' + String(JSON.stringify(u[q])).slice(0, 60) + ' / ' + String(JSON.stringify(v[q])).slice(0, 60)); return p.id + ' ' + [...f({ ...a, g: 0 }, { ...y, g: 0 }, ''), ...f(a.g || {}, y.g || {}, 'g.')].join('，'); }).join('；'); };
async function one(k) {
  T.seed(11); let [W, ...L] = await T.room(1); const G = L[0].x('GAMES')[k], cnt = [...new Set([G.min, G.min % 2 ? G.min + 2 : G.min + 1, G.max])].filter(n => n <= G.max);
  if (G.min > 1) { const H = L[0]; await H.save(st => { st.game = k; }); await W.run(400); H.lobby.start(); await W.run(1500); if (W.db().phase === 'play' && !W.db().players.some(p => p.bot)) no(k, `最少 ${G.min} 人，1 个人也开了`); }
  for (const n of cnt) { // 开得起来、乱按 12 秒
    [W, ...L] = await T.room(n); if (!(await T.begin(W, L, k))) { no(k, `${n} 个人开不起来`); continue; } await W.run(400); if (L.some(p => !p.x('V') || p.x('V').broken || T.see(p).length < 8)) no(k, `${n} 个人：有手机的画面是空的`);
    for (let i = 0; i < 24; i++) { for (const p of L) T.mash(p); await W.run(500); } await W.until(() => T.same(W, L), 90000); await W.run(1500); await W.until(() => T.same(W, L), 30000); /* 12 个人每人连按 24 下，还没存完的会排队（真的只按一下：12 个人同一秒投票，4 秒存完）；这里看的是最后有没有一样 */ if (!T.same(W, L)) no(k, `${n} 个人：每台不一样　${why(W, L)}`); if (errs(W).length) no(k, `${n} 个人：出错 ${errs(W)[0].slice(0, 160)}`);
    if (L.some(p => p.x('V').broken)) no(k, `${n} 个人：画面坏了`);
  }
  // 连打 5 场，中间换去别的
  [W, ...L] = await T.room(Math.max(G.min, 4)); const size = []; for (let r = 0; r < 6; r++) { const kk = r === 3 ? 'rps' : k; if (!(await T.begin(W, L, kk))) { no(k, `第 ${r + 1} 场开不起来`); break; } await W.run(900); if (kk === k) size.push(JSON.stringify({ ...W.db(), res: 0, used: 0 }).length) /* 前几局的结果最多留三局、出过的题号本来就会长 */; for (let i = 0; i < 16; i++) { for (const p of L) T.mash(p); await W.run(500); } }
  if (size.length > 4 && size[4] - size[1] > 900) no(k, `连打 5 场，资料越来越大：${size.join(' → ')}`); const y = {}; W.stats().filter(r => r.game === k).forEach(r => (y[r.pid] = r.plays)); const v = Object.values(y); if (!['defuse', 'chain', 'crew'].includes(k) && !G.tags.includes('合作') && v.some(x => x > 5)) no(k, `5 场记了 ${v.join('/')} 场`);
  return `${cnt.join('/')} 人　资料 ${size.join('→')}`;
}
(async () => { for (const k of list) { const t = Date.now(), b = bad; bad = 0; let r = ''; try { r = await one(k); } catch (e) { no(k, '跑不完 ' + e.stack.split('\n').slice(0, 3).join(' | ')); } if (!bad) console.log(`✅ ${k}　${r}　（${((Date.now() - t) / 1000).toFixed(0)} 秒）`); bad = bad || b; } console.log(bad ? '有红的' : '全部过'); process.exit(bad); })();
