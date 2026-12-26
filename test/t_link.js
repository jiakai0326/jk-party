// 📡 直连断掉到接回的那几秒，打中 / 抢到 / 谁倒下这些讯息会不会不见。纯 node，几部假手机跑整份 app（test/lib_room.js 的假直连）。node test/t_link.js [只跑名字有这几个字的]
// WIN_SRC=旧的 src 文件夹 可以拿旧版来比（修好以前这里会红）
const { world } = require('./lib_room'); const only = process.argv[2] || ''; let bad = 0, nErr = [];
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t + (ok || x === undefined ? '' : '  → ' + (typeof x === 'string' ? x : JSON.stringify(x)))); };
const T = [], test = (n, f) => T.push([n, f]), IDS = ['pa', 'pb', 'pc', 'pd', 'pe', 'pf'];
async function play(n, o = {}) { // n 部手机全部直连好、在同一局里；每部手机每 50 毫秒送位置，每 0.4 秒送一下「打中」（照 gouNow：不排队）。got[收的人][送的人] = 收到哪几下
  const W = world({ peer: 1, ...o }), ph = await W.room(IDS.slice(0, n)); if (!(await W.until(() => ph.every(p => p.x('p2pAll')()), 40000))) throw new Error('直连接不起来');
  await ph[0].save(st => { st.phase = 'play'; st.game = 'hook'; st.gid = 7; st.g = { ids: IDS.slice(0, n), seed: 5, round: 1, ph: 'play' }; }); await W.run(1500);
  const got = {}, pos = {}, sent = {}, dup = []; let on = 1; W.t0 = W.now;
  const rec = p => { got[p.id] = {}; pos[p.id] = {}; p.api.GAMES.hook.onMsg = m => { if (m.t === 'gox') { const L = got[p.id][m.by] || (got[p.id][m.by] = []); if (L[m.z]) dup.push([p.id, m.by, m.z]); else L[m.z] = W.now - W.t0; } if (m.t === 'gom') { const q = pos[p.id][m.id] || (pos[p.id][m.id] = { at: W.now, gap: 0 }); q.gap = Math.max(q.gap, W.now - q.at); q.at = W.now; } }; };
  ph.forEach(p => { rec(p); sent[p.id] = []; const S = (ms, f) => { const go = () => { if (!on) return; f(); p.w.setTimeout(go, ms); }; go(); }; let z = 0; S(50, () => p.x('bcast')({ t: 'gom', id: p.id, x: W.now })); S(400, () => { p.x('bcast')({ t: 'gox', by: p.id, to: 'x', z: ++z }); sent[p.id].push([z, W.now - W.t0]); p.x('(outTimer && clearTimeout(outTimer), netFlush())'); }); });
  W.srv = 0; W.p2p = 0; W.onSrv = (id, m) => { if (m.event === 'g') W.srv++; }; W.onP2P = () => W.p2p++;
  W.lost = (a, b, ms = 8000) => sent[a].filter(([z, t]) => !((got[b][a] || [])[z] <= t + ms)).map(([z, t]) => +(t / 1000).toFixed(1)); /* 8 秒内没到 = 不见 */ W.gap = (a, b) => Math.max((pos[b][a] || {}).gap, W.now - (pos[b][a] || {}).at); W.dup = dup; W.stop = () => { on = 0; }; W.p = ph; W.pos = pos; return W;
}
test('平常：没有断，不可以多送', async () => { const W = await play(4); await W.run(20000); say('20 秒，经服务器 0 条', W.srv === 0, W.srv); console.log(`INFO 4 个人 20 秒：直连 ${W.p2p} 条，服务器 ${W.srv} 条`); W.stop(); await W.run(500); say('没有漏、没有算两次', !W.lost('pa', 'pb').length && !W.dup.length, [W.lost('pa', 'pb'), W.dup]); nErr.push(...W.err); });
test('他换网络（断 1.5 秒）：回来以后的打中都要到', async () => {
  const W = await play(3); await W.run(4000); W.move('pb', 1500); await W.run(40000); W.stop(); await W.run(1500);
  const a = W.lost('pa', 'pb'), b = W.lost('pb', 'pa'), c = W.lost('pa', 'pc'); console.log(`INFO 4 秒断、5.5 秒网络回来：阿一打他漏 ${a.length} 下（${a[0]} 到 ${a[a.length - 1]} 秒），他打阿一漏 ${b.length} 下（${b[0]} 到 ${b[b.length - 1]} 秒），位置最久停 ${W.gap('pa', 'pb')} / ${W.gap('pb', 'pa')} 毫秒，重拨 ${W.dials} 次`);
  say('别人打他：全部有到', !a.length, a.length); say('他打别人：全部有到', !b.length, b.length); say('没断的那两个不受影响', !c.length && !W.lost('pc', 'pa').length, c); say('没有算两次', !W.dup.length, W.dup.slice(0, 5)); say('最后直连有接回来', W.p.every(p => p.x('p2pAll')())); nErr.push(...W.err);
});
test('只有直连死掉，服务器好好的', async () => {
  const W = await play(3); await W.run(4000); let off = 1; W.noP2P = (a, b) => off && [a, b].sort().join() === 'pa,pb'; await W.run(25000); const g = [W.gap('pa', 'pb'), W.gap('pb', 'pa')]; off = 0; await W.run(30000); W.stop(); await W.run(1500);
  const a = W.lost('pa', 'pb'), b = W.lost('pb', 'pa'); console.log(`INFO 那两个人的直连死 25 秒：漏 ${a.length} + ${b.length} 下，位置最久停 ${g} 毫秒，服务器 ${W.srv} 条`); say('打中全部有到', !a.length && !b.length, [a.length, b.length]); say('位置不会停超过 7 秒', Math.max(...g) < 7000, g); say('没有算两次', !W.dup.length, W.dup.slice(0, 5)); nErr.push(...W.err);
});
test('抖一下（3 秒）自己接回来：不多送、不算两次', async () => { const W = await play(3); await W.run(4000); let off = 1; W.noP2P = (a, b) => off && [a, b].sort().join() === 'pa,pb'; await W.run(3000); off = 0; await W.run(15000); W.stop(); await W.run(1000); say('没有漏、没有算两次、不经服务器', !W.lost('pa', 'pb').length && !W.dup.length && !W.srv, [W.lost('pa', 'pb'), W.dup.length, W.srv]); nErr.push(...W.err); });
test('断 9 秒，同一条线自己接回来：不可以算两次', async () => { const W = await play(2); await W.run(4000); let off = 1; W.noP2P = () => off; await W.run(8000); off = 0; await W.run(20000); W.stop(); await W.run(1500); say('没有漏', !W.lost('pa', 'pb').length && !W.lost('pb', 'pa').length, [W.lost('pa', 'pb'), W.lost('pb', 'pa')]); say('没有算两次', !W.dup.length, W.dup.slice(0, 6)); nErr.push(...W.err); });
test('有人切去别的 App 半分钟：别人之间不可以变慢', async () => {
  const W = await play(4), d = W.p[3]; await W.run(4000); d.x('document').hidden = true; for (const c of W.chans) if (c.p === d && c.name.startsWith('room-')) c.track({ ...c.meta, hid: 1, au: 2 }); await W.run(300); let off = 1; W.noP2P = (a, b) => off && (a === 'pd' || b === 'pd'); for (const k in W.pos.pb) W.pos.pb[k].gap = 0; const n0 = W.srv; await W.run(30000);
  const g = W.gap('pa', 'pb'); console.log(`INFO 4 个人、一个切走 30 秒：另外两个之间位置最久隔 ${g} 毫秒，服务器多 ${W.srv - n0} 条`); say('还在玩的人照样 0.1 秒内一条', g <= 100, g); W.stop(); nErr.push(...W.err);
});
test('人多的时候不可以挤爆服务器', async () => { const W = await play(6); await W.run(4000); const L = []; W.onSrv = (id, m) => { if (m.event === 'g') L.push(W.now); }; W.move('pb', 1500); await W.run(30000); W.stop(); let mx = 0; for (const t of L) mx = Math.max(mx, L.filter(x => x >= t && x < t + 1000).length); console.log(`INFO 6 个人、一个换网络：服务器一共 ${L.length} 条，最多一秒 ${mx} 条`); const a = W.lost('pc', 'pb').filter(t => t < 28); say('打他的都有到', !a.length, a.length); nErr.push(...W.err); });

// ── 真的游戏：漏了会怎样 ──
async function street() { const W = world({ peer: 1 }), ph = await W.room(['pa', 'pb']); if (!(await W.until(() => ph.every(p => p.x('p2pAll')()), 40000))) throw new Error('直连接不起来'); ph[0].lobby.pickGame('street'); await W.run(500); ph[0].lobby.start(); await W.run(1000); await ph[0].save(st => { st.g.ph = 'fight'; st.g.pair = ['pa', 'pb']; }); await W.run(500); for (const p of ph) { p.x('sfSetup')(p.x('S')); } W.p = ph; W.hp = () => ph[1].x('sf').body.pb.hp; return W; }
test('街头格斗：他刚换了网络，我打中他，他一定要扣血', async () => { const W = await street(); await W.run(1000); W.move('pb', 1500); await W.run(3000); W.p[0].x("sfSendHit('pb', 10, 1, 1, 'pa')"); await W.run(4000); W.p[0].x("sfSendHit('pb', 10, 1, 1, 'pa')"); await W.run(9000); say('打中两下，扣两次', W.hp() === 80, '剩 ' + W.hp()); nErr.push(...W.err); });
test('街头格斗：上一回合迟到的「倒下」，不可以把下一回合卡死', async () => { const W = await street(); let off = 1; W.noP2P = () => off; W.p[0].x("(sf.body.pa.hp = 1, sfTakeHit('pa', { d: 10, p: 1, f: 1, by: 'pb' }))"); await W.run(1000); await W.p[0].save(st => { st.g.round = 2; st.g.ph = 'fight'; }); await W.run(1500); for (const p of W.p) p.x('sf.round = S.g.round; sf.ended = false'); off = 0; await W.run(3000); say('第二回合还打得到', W.p[1].x('sf').ended === false); nErr.push(...W.err); });

(async () => { for (const [n, f] of T) if (!only || n.includes(only)) { console.log('— ' + n); try { await f(); } catch (e) { say(n + '：跑不完', false, e.stack.split('\n').slice(0, 4).join(' | ')); } } console.log('ERRORS ' + JSON.stringify([...new Set(nErr)].slice(0, 5))); console.log('BAD ' + (bad + (nErr.length ? 1 : 0))); process.exit(bad || nErr.length ? 1 : 0); })();
