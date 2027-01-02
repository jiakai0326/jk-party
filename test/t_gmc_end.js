// 🏁 乱按打不到完的游戏（绑在一起、搬家、台球、斯诺克、找号码、狙击、真人枪战）：用会玩的机器人打到最后，最后一刻出事也要到结果画面，每台一样，再来一局开得起来。真按钮、真画格，纯 node
// node test/t_gmc_end.js             全部；node test/t_gmc_end.js bond,zap  只跑这几个；第三个字 = 只跑哪一种（正常 断网 锁屏 关掉 走掉 重开）
const A = require('./lib_act'), { room, begin, run, until, host, over, lock, back, card } = A; const only = (process.argv[2] || '').split(',').filter(Boolean), hows = (process.argv[3] || '').split(',').filter(Boolean); let bad = 0; const GR = { a: 'bond,movers,moverst', b: 'cam,pool8,pool8end,snooker,snookerend,snipe,snipe3,snipeidle', c: 'zapk,zapt,zape,zapteam,zapsolo', d: 'street,balloon,mini,hao,bow', e: 'dunk,kart', f: 'rush,horde' }; if (GR[only[0]]) only.splice(0, 9, ...GR[only[0]].split(','));
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'FAIL') + ' ' + t + (x == null ? '' : '  · ' + x)); }, G = W => W.db().g, norm = c => c.replace(/（你.*?）/g, '').replace(/\s+/g, ''), up = L => L.filter(p => !p.dead && !p.gone);
const ok = (p, js) => { try { return p.x(js); } catch (e) { return 'ERR ' + e.message; } };
const zcol = { pa: [50, 60, 0], pb: [50, -60, 0], pc: [50, 0, 70] }, zhex = { pa: '#a00', pb: '#0a0', pc: '#00a' };
// 每个游戏：n 几个人、o 选项、near = 推到最后一刻之前、act = 机器人（每 0.4 秒叫一次，每台活着的手机；回 1 = 这一下是最后一下）
const POOL = { n: 2, act(W, p) { if (ok(p, 'tqMine()') === true) ok(p, '(() => { const g = tqG(), sh = tqBotShot(tq.T, g, 2, Math.random); return sh ? tqFire({ ...sh, call: sh.call == null ? 0 : sh.call }, me.id) : 0; })()'); } };
const Z = (end, o = {}) => ({ n: 3, o: { end, ...o }, async near(W, L) { await host(L).save(st => { st.g.col = zcol; st.g.hex = zhex; st.g.ph = 'play'; }); await run(W, 5000); } });
const GM = {
  bond: { n: 3, o: { lv: 99 }, cap: 260000, async near(W, L) { await run(W, 3000); L.forEach(p => ok(p, 'bnd.auto = 1')); await until(W, () => L.some(p => p.x('Object.values(bnd.b).some(o => o.x > bnd.L.exit.x - 150)')), 170000); }, act(W, p) { ok(p, 'bnd.auto = 1'); } }, // 电脑队友的脑帮真人走，真的走到门口
  movers: { n: 3, o: { lv: 8 }, cap: 60000, async near(W, L) { await run(W, 5000); }, act(W, p) { if (p.x('role') === 'host') ok(p, 'S.g.ph === "play" && mvr && mvr.t > 0.5 && mvr.it.forEach(o => { if (o.st !== 4) mvrLoad(mvr, o); })'); } },
  moverst: { g: 'movers', n: 3, o: { lv: 8 }, cap: 60000, async near(W, L) { await run(W, 5000); L.forEach(p => ok(p, 'mvr.t = mvr.L.tl - 3')); await run(W, 1300); }, act() {} },
  pool8: { ...POOL, cap: 900000, async near(W, L) { await run(W, 3000); } }, snooker: { ...POOL, o: { reds: 6 }, cap: 2400000, async near(W, L) { await run(W, 3000); } },
  pool8end: { ...POOL, g: 'pool8', cap: 300000, async near(W, L) { await run(W, 3000); await L[0].save(st => { const g = st.g; g.grp = 0; g.brk = false; g.hand = 0; g.n++; g.shot = null; for (let i = 1; i < 16; i++) if (i !== 8) g.b[i] = 0; g.b[8] = [L[0].x('tq.T.L') - 25, 25]; g.b[0] = [L[0].x('tq.T.L') - 90, 90]; }); await run(W, 1500); } },
  snookerend: { ...POOL, g: 'snooker', cap: 300000, async near(W, L) { await run(W, 3000); await L[0].save(st => { const g = st.g, T = L[0].x('tq.T'); g.brk = false; g.hand = 0; g.n++; g.shot = null; g.on = 21; g.sc = [20, 10]; for (let i = 1; i < 21; i++) g.b[i] = 0; g.b[21] = [T.L - 25, 25]; g.b[0] = [T.L - 90, 90]; }); await run(W, 1500); } },
  cam: { n: 3, cap: 60000, async near(W, L) { await run(W, 5000); }, act(W, p, L) { const i = L.indexOf(p); ok(p, `(() => { const q = cm.pos[me.id]; q.x = ${i * 40}; q.y = 0; q.tx = q.x; q.ty = 0; cm.walls = []; cm.bushes = []; })()`); const g = G(W), t = g.ids.find(id => id !== p.id && !g.dead[id]); if (t && !g.dead[p.id]) ok(p, `cmFire(${g.num[t]})`); } },
  snipe: { n: 3, o: { best: 1, fill: 0 }, cap: 900000, async near(W, L) { await run(W, 6000); }, act(W, p, L) { if (p.x('role') !== 'host') return; const g = G(W), a = g.ids.filter(id => !g.dead[id]); if (a.length > 1) ok(p, `zjDie(S.g, '${a[a.length - 1]}', '${a[0]}')`); } },
  snipe3: { g: 'snipe', n: 3, o: { best: 3, fill: 0, mode: 'team' }, cap: 900000, async near(W, L) { await run(W, 6000); }, act(W, p, L) { if (p.x('role') !== 'host') return; const g = G(W), a = g.ids.filter(id => !g.dead[id] && g.team[id] === 1); if (a.length && ok(p, 'zjEl(S.g)') > 0) ok(p, `zjDie(S.g, '${a[0]}', '${g.ids.find(id => g.team[id] === 0)}')`); } },
  snipeidle: { g: 'snipe', n: 2, o: { best: 1, fill: 0 }, cap: 900000, async near(W, L) { await run(W, 6000); }, act() {} },
  zapk: { g: 'zap', ...Z('k5'), cap: 640000, act(W, p) { if (p.id !== 'pa' && ok(p, '!zp.dead && zpEl() > 0') === true && W.now % 3 < 1) ok(p, 'zpDie("pa", 0)'); } }, // 先 5 杀
  zapt: { g: 'zap', ...Z('t3'), cap: 220000, async near(W, L) { await Z('t3').near(W, L); L[1].x('zpDie("pa", 1)'); await run(W, 170000); }, act() {} }, // 时间到
  zape: { g: 'zap', ...Z('t3', { life: 'elim' }), cap: 220000, act(W, p) { if (p.id !== 'pa' && ok(p, '!zp.dead && zpEl() > 0') === true) ok(p, 'zpDie("pa", 0)'); } }, // 淘汰赛
  zapteam: { g: 'zap', ...Z('t3', { mode: 'team' }), cap: 220000, async near(W, L) { await Z('t3').near(W, L); L[1].x('zpDie("pa", 1)'); await run(W, 170000); }, act() {} },
  zapsolo: { g: 'zap', n: 3, o: { mode: 'solo' }, cap: 90000, async near(W, L) { await run(W, 5000); L.forEach((p, i) => ok(p, `zp.score = ${10 + i}; zp.sh = 5; zp.hi = 3`)); await run(W, 55000); }, act() {}, chk: (g, h) => { const w = (h === '房主关掉' ? ['pb', 'pc'] : h === '客人走掉' ? ['pa', 'pc'] : ['pa', 'pb', 'pc']).filter(id => ((g.ps || {})[id] || {}).sc !== 10 + 'abc'.indexOf(id[1])), s = g.rank.map(id => ((g.ps || {})[id] || {}).sc || 0); return w.length ? '分数不见了 ' + w : s.some((v, i) => i && v > s[i - 1]) ? '名次不对 ' + s : ''; } }, // 练枪：大家各打各的
};
// 乱按就打得完的：打到一半出事（street balloon mini hao bow dunk kart rush horde escape）。node test/t_gmc_end.js 一半
const MID = {}; for (const [g, o] of [['street'], ['balloon'], ['mini'], ['hao'], ['bow'], ['dunk'], ['kart'], ['rush'], ['horde'], ['escape', { mode: 'quick', mins: 8 }]]) MID[g] = { n: 3, o, mash: 1, cap: 700000, async near(W) { await run(W, 9000); }, act() {} }; Object.assign(GM, MID);
// 出事的那一种：在机器人出手的同一刻
const HOW = {
  正常: null,
  房主断网: (W, L) => W.cut(L[0].id, 9000), 房主锁屏: (W, L) => lock(W, L[0], 10000), 房主关掉: (W, L) => { L[0].gone = 1; W.cut(L[0].id, 9e8); }, 房主重开: async (W, L) => { L[0] = await back(W, L[0].id); },
  客人断网: (W, L) => W.cut(L[1].id, 9000), 客人锁屏: (W, L) => lock(W, L[1], 10000), 客人走掉: (W, L) => { L[1].gone = 1; try { L[1].x('leaveRoom')(); } catch {} }, 客人重开: async (W, L) => { L[1] = await back(W, L[1].id); },
};
(async () => {
  for (const k in GM) { if (only.length ? !only.includes(k) && !(only[0] === '一半' && MID[k]) : MID[k]) continue; const M = GM[k], g = M.g || k;
    for (const h in HOW) { if (hows.length ? !hows.some(x => h.includes(x)) : /^(pool8|snooker|snipeidle)$/.test(k) && h !== '正常') continue; const t = `${k}（${h}）`, c0 = Date.now(); try {
      const [W, ...L] = await room(M.n, { seed: 5 }); if (M.mash) L.forEach(p => A.play(W, p)); if (!await begin(W, L, g, M.o)) { say(t + '开得起来', false); continue; } await M.near(W, L); if (over(W.db())) { say(t + '还没完', false); continue; }
      const t0 = W.now; let did = 0; const e = await until(W, () => { if (over(W.db()) && /^(over|lose|win)$/.test(G(W).ph)) return 1; up(L).forEach(p => { if (!p.hid && !p.cut) { M.act(W, p, L); } }); if (!did) { did = 1; if (HOW[h]) Promise.resolve(HOW[h](W, L)).then(() => M.mash && up(L).forEach(p => !p.auto && A.play(W, p))); if (h === '房主断网' || h === '房主锁屏') M.act(W, L[0], L); } }, M.cap); const used = Math.round((W.now - t0) / 1000);
      L.forEach(A.idle); await run(W, 14000); const LL = up(L), C = LL.map(card).map(norm), R = LL.map(p => JSON.stringify([p.st().g.ph, p.st().g.rank, p.st().g.win, p.st().g.sc, p.st().g.res])), n = {}; W.calls.forEach(c => { const q = c.p_pid + '|' + c.p_key; n[q] = (n[q] || 0) + 1; });
      const why = [e && M.chk && M.chk(G(W), h), !e && `没完 ${G(W).ph} 第 ${G(W).round || G(W).lv || ''}`, new Set(R).size > 1 && '状态不一样 ' + R.join(' / ').slice(0, 300), new Set(C).size > 1 && '结果卡不一样 ' + C.join(' / ').slice(0, 300), e && LL.some(p => p.see().length < 8) && '画面是空的', W.err.length && W.err[0].slice(0, 260)].filter(Boolean);
      if (e) { await until(W, () => up(L).some(p => p.x('role') === 'host'), 30000); const i0 = W.db().gid; if (!await begin(W, LL, g, M.o)) why.push('再来一局开不起来'); else { await run(W, 1500); if (over(W.db())) why.push('再来一局马上就完了'); if (W.db().gid <= i0) why.push('没有换局'); } }
      say(t, !why.length, (why.join(' | ') || `${used} 秒 ${C[0].slice(0, 60)}`) + ` （${((Date.now() - c0) / 1000).toFixed(0)}s）`);
    } catch (x) { say(t + '跑得完', false, x.stack.split('\n').slice(0, 3).join(' | ')); } } }
  console.log(bad ? `\n❌ ${bad} 个不对` : '\n✅ 全部对'); process.exit(bad ? 1 : 0); })();
