// 🎪 派对小游戏（纯 node）：没有人按也会自己接下去、六种新的都玩得完、同分 / 0 分 / 双倍、锁屏、重开网页、房主断线。node test/t_mini8.js [哪一段]
const { room, begin, run, until, host, lock, play, back, key, tap } = require('./lib_act'); let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; }, only = process.argv[2];
const NEW = ['shake', 'brake', 'simon', 'poop', 'stir', 'odd'], G = W => W.db().g;
const T = {
  async auto() { // 三个人，全部不按，11 种全部自己走完
    const [W, a, b, c] = await room(3), L = [a, b, c]; await begin(W, L, 'mini', { n: 11 }); const n = G(W).seq.length; say('抽到 11 种', n === 11 && new Set(G(W).seq).size === 11); const t0 = W.now; let big = 0, last = t0, idx = 0;
    const ok = await until(W, () => { const g = G(W); if (g.idx !== idx) { idx = g.idx; big = Math.max(big, W.now - last); last = W.now; } return g.ph === 'over'; }, 420000); const g = G(W);
    say('没有人按，自己走到总成绩', ok, Math.round((W.now - t0) / 1000) + ' 秒'); say('每一个小比赛不超过 32 秒', big < 32000, Math.round(big / 1000)); say('没做到的 0 分', g.hist.length === 11 && Object.values(g.pts).every(v => v <= 40), JSON.stringify(g.pts)); say('三部手机看到一样的总分', L.every(p => JSON.stringify(p.st().g.pts) === JSON.stringify(g.pts))); say('没有出错', !W.err.length, W.err.slice(0, 3).join('\n'));
    await begin(W, L, 'mini', { n: 5 }); say('选 5 种就 5 种', G(W).seq.length === 5); const s1 = G(W).seq; await begin(W, L, 'mini', { n: 5 }); say('连着两轮不重复', G(W).seq.every(k => !s1.includes(k)), G(W).seq.join());
  },
  async score() { // 算分：同分、0 分、双倍
    const [W, a, b, c] = await room(3), [A, B, C] = [a, b, c].map(p => p.id), f = (k, res, idx = 0, seq = [k, 'tap']) => { const st = { g: { ids: [A, B, C], seq, idx, ph: 'play', res, pts: {}, hist: [] } }; a.x('miniScore')(st, true); return st.g; };
    let g = f('tap', { [A]: 30, [B]: 30, [C]: 10 }); say('同分同名次', g.pts[A] === 10 && g.pts[B] === 10 && g.pts[C] === 5, JSON.stringify(g.pts)); g = f('brake', { [A]: 9999, [B]: 3.2, [C]: 9999 }); say('掉下悬崖 0 分', g.pts[A] === 0 && g.pts[B] === 10 && g.pts[C] === 0); g = f('react', { [A]: 9999, [B]: 300 }); say('犯规 0 分、没交也 0 分', g.pts[A] === 0 && g.pts[C] === 0 && g.pts[B] === 10); g = f('tap', { [A]: 5, [B]: 9, [C]: 1 }, 1, ['react', 'tap']); say('最后一场双倍', g.pts[B] === 20 && g.pts[A] === 14 && g.pts[C] === 10);
  },
  async types() { // 六种新的：真的按，成绩合理
    const [W, a, b] = await room(2), L = [a, b], M = a.x('GAMES.mini'), s0 = M.start; for (const k of NEW) {
      M.start = (st, ids) => { const g = s0(st, ids); g.seq = [k, 'tap']; return g; }; await begin(W, L, 'mini'); if (!(await until(W, () => L.every(p => p.x('mg && mg.ph === "play" && mg.type') === k), 9000))) { say(k + ' 开得到', false); continue; }
      if (k === 'shake') for (let i = 0; i < 40; i++) { key(a, i % 2 ? 'ArrowRight' : 'ArrowLeft'); key(b, 'ArrowLeft'); await run(W, 100); }
      if (k === 'brake') { key(a, ' '); key(b, ' '); await run(W, 1500); key(a, ' ', 1); }
      if (k === 'simon') for (let i = 0; i < 160 && a.x('mg && mg.ph') === 'play'; i++) { a.x('(() => { const d = mg && mg.d, q = d && d.q && d.q[d.i]; if (q && q.y && !q.done) MGX.simon.hit(d); return 0; })()'); b.x('(() => { const d = mg && mg.d, q = d && d.q && d.q[d.i]; if (q && !q.y && !q.done) MGX.simon.hit(d); return 0; })()'); await run(W, 100); }
      if (k === 'poop') for (let i = 0; i < 480 && a.x('mg && mg.ph') === 'play'; i++) { a.x('(() => { const d = mg && mg.d; if (!d || !d.rows || d.dead) return 0; const t = (performance.now() - d.t0) / 1000 + 0.03, r = d.rows.find(r => (t - r.t) / r.f < 0.975); if (r) { let bd = 9, x = 0.5; for (let c = 0; c < 5; c++) if (!r.c.includes(c)) { const X = (c + 0.5) / 5, q = Math.abs(X - d.x); if (q < bd) { bd = q; x = X; } } d.tx = x; } return 0; })()'); await run(W, 40); }
      if (k === 'stir') for (let i = 0; i < 110; i++) { a.x(`(() => { const d = mg && mg.d; if (d && mg.ph === "play") { const X = MGX.stir, A = ${i} * 0.5; if (d.p == null) X.down(d, 180 + Math.cos(A) * 90, 336 + Math.sin(A) * 90, 360, 600); else X.move(d, 180 + Math.cos(A) * 90, 336 + Math.sin(A) * 90, 360, 600); } return 0; })()`); b.x(`(() => { const d = mg && mg.d; if (d && mg.ph === "play") MGX.stir.move(d, 180 + (${i} % 2 ? 90 : 70), 336, 360, 600); return 0; })()`); await run(W, 60); }
      if (k === 'odd') for (let i = 0; i < 40 && a.x('mg && mg.ph') === 'play'; i++) { a.x('mg && mg.ph === "play" && MGX.odd.hit(mg.d, mg.d.at), 0'); b.x('mg && mg.ph === "play" && MGX.odd.hit(mg.d, (mg.d.at + 1) % 9), 0'); await run(W, 250); }
      const ok = await until(W, () => G(W).ph === 'score', 20000), r = G(W).res, x = r[a.id], y = r[b.id]; const F = { shake: x >= 30 && y === 1, brake: x > 0 && x < 60 && y === 9999, simon: x === 20 - G(W).hist.length + 1 || (x >= 12 && y === 0), poop: x === 15 && y < 15, stir: x > 4 && y < 1, odd: x >= 25 && y === 0 }[k]; say(k + '：会玩的分高，乱来的没分', ok && F, `${x} / ${y}`);
      if (k === 'simon') say('老板说的话两部手机一样', JSON.stringify(a.x('S.g.t0')) === JSON.stringify(b.x('S.g.t0')));
    } say('没有出错', !W.err.length, W.err.slice(0, 3).join('\n'));
  },
  async poopfair() { // 任何一颗种子都躲得完
    const [W, a] = await room(1); const r = a.x(`(() => { const X = MGX.poop, S0 = S; let bad = 0, n = 0; const g0 = mgSeed; for (let s = 1; s <= 400; s++) { const d = {}; const rr = rng32(s * 7919); const keep = S; S = { ...S, g: { t0: s * 7919, idx: 0, ids: [] } }; X.init(d, 0); S = keep; n++; let dead = 0; for (let t = 0; t < 15.2 && !dead; t += 0.02) { const row = d.rows.find(q => (t - q.t) / q.f < 0.975); if (row) { let b = 9, x = 0.5; for (let c = 0; c < 5; c++) if (!row.c.includes(c)) { const q = Math.abs((c + 0.5) / 5 - d.x); if (q < b) { b = q; x = (c + 0.5) / 5; } } d.tx = x; } d.x += clamp(d.tx - d.x, -1.9 * 0.02, 1.9 * 0.02); for (const q of d.rows) { const y = (t - q.t) / q.f; if (y > 0.84 && y < 0.97) for (const c of q.c) if (Math.abs((c + 0.5) / 5 - d.x) < 0.115) dead = 1; } } if (dead) bad++; } return [bad, n]; })()`); say('400 颗种子都有路可以走', r[0] === 0, r.join(' / '));
  },
  async lost() { // 有人锁屏、有人重开网页、房主断线
    const [W, a, b, c] = await room(3), L = [a, b, c]; await begin(W, L, 'mini', { n: 5 }); await run(W, 1500); lock(W, c, 90000); const i0 = G(W).idx; const ok = await until(W, () => G(W).idx > i0, 60000); say('有人锁屏，其他人照样继续', ok, G(W).ph);
    const b2 = await back(W, b.id); await until(W, () => b2.st() && b2.st().g, 8000); const i1 = G(W).idx; say('重开网页的人接得上', await until(W, () => b2.x('mg') || b2.st().g.ph === 'score', 6000)); say('接着走下一个', await until(W, () => G(W).idx > i1 || G(W).ph === 'over', 60000));
    const h = host([a, b2, c]); h.w && (h.gone = 0); W.kill ? W.kill(h.id) : lock(W, h, 200000); const i2 = G(W).idx; const o = await until(W, () => G(W).idx > i2 || G(W).ph === 'over', 150000); say('房主不见了，接手的人继续数', o, G(W).idx + ' ' + G(W).ph); say('没有出错', !W.err.length, W.err.slice(0, 3).join('\n'));
  },
  async mash() { // 乱按一整轮
    const [W, a, b, c, d] = await room(4, { seed: 5 }), L = [a, b, c, d]; await a.save(st => { st.players.push({ id: 'bot1xyzab', name: '电脑 1', chips: 100, bot: true }); }); await begin(W, L, 'mini', { n: 11 }); L.forEach(p => play(W, p)); say('四个人乱按 + 电脑，走得完', await until(W, () => G(W).ph === 'over', 420000), G(W).idx); const e = W.err; say('没有出错', !e.length, e.slice(0, 3).join('\n')); say('有总成绩卡', !!a.root.querySelector('.endcard'));
  },
};
(async () => { for (const k in T) if (!only || only === k) { const t = Date.now(); try { await T[k](); } catch (e) { say(k, false, e.stack.split('\n').slice(0, 4).join('\n')); } console.log('  ' + k, Math.round((Date.now() - t) / 1000) + 's'); } if (bad) { console.log(bad + ' 个不对'); process.exit(1); } console.log('全过'); process.exit(0); })();
