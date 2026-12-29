// 🎮 动作游戏全部走一遍：几部手机乱按，中间有人出事，看会不会卡住、每台的结果卡一样不一样、每人只记一次；连打 5 场计时器有没有越积越多。真按钮、真画格，纯 node
// node test/t_gma_all.js again            连打 5 场、换游戏再换回来
// node test/t_gma_all.js many             最多人、多一个人（旁边看）、5 个人
// node test/t_gma_all.js out              断网 8 秒、锁屏 8 秒、重开网页、关掉不回来：房主和别人各一次
// node test/t_gma_all.js out1             分三份跑：out1 out2 out3、many1 many2 many3
// node test/t_gma_all.js out taxi,rope    只跑这几个
// 注意：没有人赢就不会完的（推箱子、绑在一起、台球、斯诺克、比手势、真人枪战登记）不在这里，看 t_gma_net、t_gma_reload
const A = require('./lib_act'), { room, begin, run, until, play, over, card, back, lock, host } = A, [, MODE, PART] = /^([a-z]+)(\d?)$/.exec(process.argv[2] || 'again'), only = (process.argv[3] || '').split(',').filter(Boolean); let bad = 0;
const G1 = 'blast brawl bball mozzie taxi boat rope tug sprint redlight tilt herd rocket snakec flap swing sumo slope dino keepup boss shoot chairs fart pong hoop wall crown plane'.split(' '), MAX = { brawl: 8, bball: 6, mozzie: 8, pong: 8, wall: 8, crown: 8, plane: 8 };
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); }, norm = c => c.replace(/（你.*?）/g, '').replace(/\s+/g, '');
const done = W => { const g = W.db().g; return over(W.db()) || g.ph === 'clear' || g.try > 0 || g.stage > 1; } /* 合作：乱按的人马上按了「再试」或下一关，也算玩完一次 */
const calm = L => L.forEach(p => { p.auto = 0; });
async function check(name, W, L, cap = /^(wall|crown|plane)/.test(name) ? 700000 : 200000) { // 会完、每台一样、每人最多记一次、没有错误
  const e = await until(W, () => done(W), cap); calm(L); await run(W, 14000); /* 断网 8 秒的人回来还要几秒才接得上 */ const LL = L.filter(p => !p.dead && !p.gone), st = W.db(), C = LL.map(card).map(norm), ph = LL.map(p => p.st().g.ph + (p.st().g.stage || '')), n = {}; W.calls.forEach(c => { const k = c.p_pid + '|' + c.p_key; n[k] = (n[k] || 0) + 1; });
  const why = [!e && '没完 ' + st.g.ph, new Set(C).size > 1 && '结果卡不一样 ' + C.join(' / ').slice(0, 200), new Set(ph).size > 1 && '画面不一样 ' + ph, W.keys.size > LL.length + 1 && '记太多次', W.err.length && W.err[0].slice(0, 200)].filter(Boolean); say(name, !why.length, why.join(' | ') || null); }
const SHORT = { plane: { mode: 'free', len: 's', air: 0, dm: 0 } }; /* 8 个人飞完整一趟（机场 + 示范）在假浏览器要 9 分钟以上；整趟在 t_plane 第 8、10 段和 out / again 有跑 */
const T = { async many(g) { for (const [t, n] of [['最多人', MAX[g] || 12], ['多一个人', (MAX[g] || 12) + 1], ['5 个人', 5]]) { if (n > 12) continue; /* 房间最多 12 个人 */ const [W, ...L] = await room(n, { seed: 7 }); L.forEach(p => play(W, p)); if (!await begin(W, L, g, SHORT[g])) { say(`${g}: ${t}开得起来`, false); continue; } await check(`${g}: ${t}`, W, L); } },
  async out(g) { for (const [t, f] of [['断网', (W, L, i) => W.cut(L[i].id, 8000)], ['锁屏', (W, L, i) => lock(W, L[i], 8000)], ['重开', async (W, L, i) => { L[i] = await back(W, L[i].id); play(W, L[i]); }], ['关掉', (W, L, i) => { L[i].gone = 1; W.cut(L[i].id, 9e8); }]]) for (const i of [0, 1]) { const [W, ...L] = await room(3, { seed: 7 }); L.forEach(p => play(W, p)); if (!await begin(W, L, g)) { say(g + ': 开得起来', false); continue; } await run(W, 6500); await f(W, L, i); await check(`${g}: ${i ? '一个人' : '房主'}${t}`, W, L); } },
  async again(g) { const [W, ...L] = await room(3, { seed: 7 }), N = () => L.map(p => W.q.filter(e => e.p === p).length), other = g === 'tug' ? 'flap' : 'tug'; let a = null, size = 0; for (let k = 0; k < 6; k++) { L.forEach(p => play(W, p)); if (!await begin(W, L, k === 4 ? other : g)) return say(`${g}: 第 ${k + 1} 场开得起来`, false); await run(W, 9000); calm(L); await host(L).save(st => { st.phase = 'lobby'; st.g = {}; }); await run(W, 6000); if (k === 0) { a = N(); size = JSON.stringify(W.db()).length; } }
    const b = N(), s = JSON.stringify(W.db()).length; say(`${g}: 连打 5 场再换游戏，计时器没有越积越多`, b.every((x, i) => x <= a[i] + 3), a + ' → ' + b); say(`${g}: 房间资料没有越来越大`, s < size + 1500, size + ' → ' + s); } };
(async () => { for (const g of G1) { if (only.length ? !only.includes(g) : PART && G1.indexOf(g) % 3 !== PART - 1) continue; try { await T[MODE](g); } catch (e) { say(g + ': 跑得完', false, e.stack.split('\n').slice(0, 3).join(' | ')); } } console.log(bad ? `\n❌ ${bad} 个不对` : '\n✅ 全部对'); process.exit(bad ? 1 : 0); })();
