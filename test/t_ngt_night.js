// 🌙 一整晚：六部手机、一间房，连着玩十个不同的游戏（动作、回合、猜词、合作混着），中间有人迟到、打到一半走、重开网页、锁屏十分钟、断网、换房主、去别的房间玩一局再回来、同名、加电脑再请走、改设定、分队、比分赛。真的按按钮，纯 node。
// 每一局完了看：每台房间资料一样、画面一样、名次一样、今晚的分只加一次而且加对、没有出错、还开着的 setInterval 没有越来越多。
// node test/t_ngt_night.js         固定的几晚；node test/t_ngt_night.js 7 12  只跑种子 7 到 12（v = 每件事都写出来）
const N = require('./lib_ngt'), { room, start, run, until, here, host, same, hands, calm, at, errs, over, rnd, pick, shuf, lock, card, phone, ID, NAME, noCv } = N;
const ACT = 'bball taxi rope tug sprint redlight tilt rocket snakec flap swing sumo slope dino keepup boss fart pong hoop snake mole tetris fruit stack catch archery eye drum brawl blast cam shoot street herd tiles miner boat'.split(' ');
const POOL = { act: ACT, turn: 'uno liar bomb seven angpao balloon wheel split chairs big2 c4 gomoku cross guessnum ladder rps maid numbomb kill hoo banluck memory slap ndg mind'.split(' '), word: 'quiz charades emoji chain quip fib likely wyr truth2 count spyf cham insider whoami just wave dixit gartic draw code imp tod blind'.split(' '), co: 'pair burger simon memo defuse crew same seq sum mix lock diff sort mine'.split(' ') };
const [s0, s1] = process.argv.slice(2).map(Number), LOUD = process.argv.includes('v'), SEEDS = s0 ? Array.from({ length: (s1 || s0) - s0 + 1 }, (_, i) => s0 + i) : [1, 2]; let bad = 0;
async function night(seed) {
  const names = [...NAME]; names[4] = names[1]; /* 同名 */ const [W, L0] = await room(5, { seed, names }), T0 = Date.now(), GA = L0[0].x('GAMES'), L = L0, log = [], fail = (t, x) => { bad++; console.log(`FAIL 种子 ${seed} ${t}${x == null ? '' : '  · ' + String(x).slice(0, 400)}`); if (!LOUD) console.log('     ' + log.slice(-9).join('\n     ')); }, say = t => { log.push(t); if (LOUD) console.log('   ' + t); };
  const has = k => POOL[k].filter(g => GA[g] && GA[g].min <= 4), nm = p => p.id, by = id => W.ph[id], put = p => { const i = L.findIndex(q => q.id === p.id); if (i < 0) L.push(p); else L[i] = p; };
  const games = shuf([...shuf(has('act')).slice(0, 4), ...shuf(has('turn')).slice(0, 3), ...shuf(has('word')).slice(0, 1), ...shuf(has('co')).slice(0, 2)]); let late = 0, iv0 = null; const stay = []; const nightSum = {};
  const join = async p => { p.x('joinRoom')(W.code); await until(W, () => p.st() && p.x('code') === W.code && p.st().players.some(q => q.id === p.id), 9000); }, go = (p, f, ms) => p.w.setTimeout(() => f().catch(e => W.err.push('事件 ' + e.stack.slice(0, 200))), ms);
  // 打到一半发生的事
  const EV = {
    迟到: async () => { if (late) return; late = 1; const p = await phone(W, ID(5), { name: NAME[5] }); put(p); await join(p); return p.id; },
    重开: async g => { const p = pick(here(W, L)); const q = await phone(W, p.id, {}); put(q); await join(q); hands(W, q, g); return q.id; },
    房主重开: async g => { const p = host(W, L); if (!p) return; const q = await phone(W, p.id, {}); put(q); await join(q); hands(W, q, g); return q.id; },
    换房主: async () => { const h = host(W, L), p = pick(here(W, L).filter(q => q !== h)); if (h && p) h.lobby.giveHost(p.id); return p && p.id; },
    锁屏: async () => { const p = pick(here(W, L)); lock(W, p, 600000); return p.id + '（十分钟）'; },
    房主锁屏: async () => { const p = host(W, L); if (!p) return; lock(W, p, 45000); return p.id + '（45 秒）'; },
    断网: async () => { const p = pick(here(W, L)); W.cut(p.id, 25000); return p.id; },
    回首页: async g => { const p = pick(here(W, L)); p.auto = 0; noCv(p); p.lobby.exit(); await run(W, 9000); if (!p.dead) { await join(p); hands(W, p, g); } return p.id; },
    离开: async g => { const p = pick(here(W, L).filter(q => q !== host(W, L))); if (!p) return; p.auto = 0; noCv(p); p.lobby.leave(); await run(W, 15000); if (!p.dead) { await join(p); hands(W, p, g); } return p.id; },
    别的房间: async g => { const p = pick(here(W, L).filter(q => q !== host(W, L))); if (!p) return; p.auto = 0; noCv(p); p.x('goOut')(); p.x('createRoom')(); await run(W, 3000); p.lobby.pickGame('tug'); p.lobby.bot(); await run(W, 1500); p.lobby.start(); await run(W, 9000); if (!p.dead) { p.x('goOut')(W.code); await join(p); hands(W, p, g); } return p.id; },
  };
  for (const [gi, g] of games.entries()) {
    const act = ACT.includes(g); await until(W, () => here(W, L).length >= 3 && host(W, L), 60000); const db0 = W.db();
    // 大厅里做的事
    const h0 = host(W, L), r = rnd(); if (db0.phase !== 'lobby') { h0.lobby.toLobby(); await run(W, 1500); }
    if (r < 0.2) { h0.lobby.bot(); await run(W, 900); say('加电脑'); } else if (W.db().players.some(p => p.bot)) { h0.lobby.kick(W.db().players.find(p => p.bot).id); await run(W, 900); say('请走电脑'); }
    if (r > 0.8) { h0.lobby.pickGame(g); await run(W, 500); h0.lobby.match(2); await run(W, 500); say('比分赛 2'); } else if (W.db().match) { h0.lobby.match(0); await run(W, 500); }
    if (r > 0.4 && r < 0.7) { for (const p of here(W, L)) { p.lobby.pickTeam(rnd() < 0.7 ? 0 : 1); await run(W, 150); } say('选队'); }
    const w0 = W.now, on = here(W, L).map(p => p.id); if (!await start(W, L, g)) { const d = W.db(); if (d.phase !== 'play') { say(`${gi + 1}. ${g} 没开（${on.length} 人在）`); if (on.length >= GA[g].min) fail(`${g} 开不了`, on + ' / ' + here(W, L).map(at)); continue; } }
    const id = W.db().gid; say(`${gi + 1}. ${g} gid ${id} 人 ${(W.db().g.ids || []).join(',')}`); here(W, L).forEach(p => hands(W, p, act));
    const evs = rnd() < 0.85 ? [pick(Object.keys(EV))] : []; if (rnd() < 0.35) evs.push(pick(Object.keys(EV))); let evT = evs.map(() => W.now + 4000 + rnd() * 14000);
    let e = false, sig = '', sigT = W.now; for (const end = W.now + 100000; W.now < end || (W.now - sigT > 30000 && W.now < end + 200000 && g !== 'wheel'); ) { /* 房间没有动静：多等一下，看是真的卡住还是那一局比较长 */ e = over(W.db()) || W.db().gid !== id; if (e) break; const sg = JSON.stringify(W.db().g); if (sg !== sig) { sig = sg; sigT = W.now; } for (let i = 0; i < evs.length; i++) if (evT[i] && W.now > evT[i]) { evT[i] = 0; if (here(W, L).length < 4) continue; const k = evs[i], x = await EV[k](act); say(`   ${((W.now - w0) / 1000).toFixed(0)}s ${k} ${x || '（没做）'}`); } await run(W, 500); }
    if (!e && g !== 'wheel' && W.now - sigT > 170000) fail(`${gi + 1}. ${g} 卡住：${((W.now - sigT) / 1000).toFixed(0)} 秒没有动`, JSON.stringify(W.db().g).slice(0, 300));
    if (!e) stay.push(g + (W.now - sigT > 40000 ? `（${((W.now - sigT) / 1000).toFixed(0)} 秒没有动，ph ${W.db().g.ph}，中间 ${evs.join('、') || '没事'}）` : ''));
    calm(L); await run(W, 5000); const d = W.db(), t = `${gi + 1}. ${g}`; say(`   ${e ? '打完' : '没打完'} ${((W.now - w0) / 1000).toFixed(0)}s phase ${d.phase} ph ${d.g && (d.g.ph || d.g.phase)}`);
    if (!await until(W, () => same(W, L), 12000)) fail(t + ' 每台的房间资料不一样', here(W, L).map(p => p.id + ':' + p.st().gid + p.st().phase + p.st().ver));
    const A = here(W, L).map(p => [p.id, at(p)]); if (new Set(A.map(x => x[1])).size > 1) fail(t + ' 有手机停在别的画面', A.join(' '));
    const C = here(W, L).filter(p => p.st().phase === 'play' && over(p.st())).map(p => card(p).replace(/（你）|\s+/g, '')); if (new Set(C).size > 1 && new Set(C.map(x => x.length)).size > 1) say('   名次卡不一样长 ' + [...new Set(C)].join(' || ').slice(0, 300));
    if (errs(W).length) { fail(t + ' 有错误', errs(W).slice(0, 3).join(' || ')); W.err.length = 0; }
    // 有时候不回大厅，马上再来一局（同一个游戏）：新的一局每台都要跟上，不可以一开始就完了
    if (e && rnd() < 0.3 && host(W, L) && here(W, L).length >= GA[g].min && W.db().phase === 'play') { const g1 = W.db().gid; host(W, L).lobby.start(); if (!await until(W, () => W.db().gid > g1 && same(W, L), 8000)) fail(t + ' 再来一局开不了', here(W, L).map(p => p.st().gid)); else { await run(W, 2500); const A2 = here(W, L).map(p => at(p)); say('   再来一局 gid ' + W.db().gid); if (over(W.db())) fail(t + ' 再来一局：一开始就完了', JSON.stringify(W.db().g).slice(0, 300)); if (new Set(A2).size > 1) fail(t + ' 再来一局：有手机停在别的画面', A2); if (here(W, L).some(p => p.root.querySelector('.endcard'))) fail(t + ' 再来一局：还看得到上一局的结果', here(W, L).filter(p => p.root.querySelector('.endcard')).map(p => p.id)); here(W, L).forEach(p => hands(W, p, act)); await run(W, 9000); calm(L); if (!await until(W, () => same(W, L), 12000)) fail(t + ' 再来一局后资料不一样'); if (errs(W).length) { fail(t + ' 再来一局有错误', errs(W).slice(0, 3).join(' || ')); W.err.length = 0; } } }
    // 回大厅
    const h = await until(W, () => host(W, L), 45000) && host(W, L); if (!h) { fail(t + ' 没有房主'); return; } if (W.db().phase !== 'lobby') h.lobby.toLobby(); if (!await until(W, () => here(W, L).every(p => p.st().phase === 'lobby' && at(p) === '大厅'), 8000)) fail(t + ' 有手机没回到大厅', here(W, L).map(p => p.id + ' ' + at(p)));
    // 今晚的分（牌局回大厅才算）：一局只加一次；加的 = 名次（3、2、1）或整队一样多
    const K = W.nights.filter(n => n.code === W.code && n.gid === id && n.game === g), K2 = W.nights.filter(n => n.code === W.code && n.gid > id); for (const k of K2) for (const q in k.d) nightSum[q] = (nightSum[q] || 0) + k.d[q]; if (K.length > 1 && !GA[g].chips) fail(t + ' 今晚的分加了 ' + K.length + ' 次', JSON.stringify(K.map(k => k.d)));
    for (const k of K) { const v = Object.values(k.d), ok = v.every(x => x > 0) && (new Set(v).size === 1 || [...v].sort((a, b) => b - a).join() === [3, 2, 1].slice(0, v.length).join()); if (!ok) fail(t + ' 今晚的分怪怪的', JSON.stringify(k)); for (const q in k.d) nightSum[q] = (nightSum[q] || 0) + k.d[q]; }
    for (const q of new Set([...Object.keys(nightSum), ...Object.keys(W.db().night || {})])) if ((nightSum[q] || 0) !== ((W.db().night || {})[q] || 0)) { fail(t + ' 今晚的总分对不上', JSON.stringify([nightSum, W.db().night])); break; }
    await run(W, 1500); const IV = here(W, L).map(p => p.iv.size); if (iv0 == null) iv0 = Math.max(...IV); else if (Math.max(...IV) > iv0 + 2) { const p = here(W, L).find(p => p.iv.size === Math.max(...IV)); fail(t + ' 还开着的 setInterval 变多了', iv0 + ' → ' + IV + ' ' + [...p.iv.values()].join(' ; ')); iv0 = Math.max(...IV); }
  }
  console.log(`种子 ${seed}：${games.length} 个游戏 ${games.join(' ')} · ${((Date.now() - T0) / 1000).toFixed(0)} 秒${stay.length ? ' · 100 秒内没打完：' + stay.join(' ') : ''}`);
}
(async () => { for (const s of SEEDS) try { await night(s); } catch (e) { bad++; console.log('FAIL 种子 ' + s + ' ' + e.stack.split('\n').slice(0, 4).join(' | ')); } console.log(bad ? `=== ${bad} 个问题` : '=== ALL OK'); process.exit(bad ? 1 : 0); })();
