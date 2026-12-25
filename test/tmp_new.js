// 📭 「我死了 / 我按了」这一条消息在路上不见了：结果不可以错（2026-12-25 加）
//   blast：死掉的人还被当成「没死」排第一；snake 生存：出局的人一直算还活着；crew：按对了没算，白白扣一条命。
//   现在：会补到（一次就好，不会算两次）。node test/t_lost.js [blast|snake|crew]
const { boot, client, sleep, done } = require('./lib');
const only = process.argv[2], want = k => !only || only === k; let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms, step = 100) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(step); } return v; };
const id = c => c.ev(() => window.__party.me.id);
// 这台手机发出去的消息：window.__drop(m) 回 true 的那几条丢掉（假装在路上不见了）
const tap = c => c.ev(() => { if (window.__tapped) return; window.__tapped = 1; window.__sent = []; window.__party.x('bcast = (o => p => { if (p && p.t) window.__sent.push(p.t); if (window.__drop && window.__drop(p)) return; o(p); })(bcast)'); });
(async () => {
  await boot({ lat: 40 });
  const room = async () => { const h = await client('Jia'); const code = await h.ev(() => window.__party.state().code); const b = await client('小红', { room: code }), a = await client('小明', { room: code }); await until(async () => (await h.st()).players.length === 3, 8000); for (const c of [h, a, b]) await tap(c); return { h, a, b, H: await id(h), A: await id(a), B: await id(b), code }; };
  const go = (r, k, opts, set) => r.h.ev(([k, opts, set, H, A, B]) => window.__party.save(st => {
    st.players = st.players.filter(p => !p.bot); st.opts = st.opts || {}; st.opts[k] = { ...(st.opts[k] || {}), ...(opts || {}) };
    st.game = k; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.x('GAMES')[k].start(st, [H, A, B]) || st.g; new Function('g', 'H', 'A', 'B', set || '')(st.g, H, A, B);
  }), [k, opts, set, r.H, r.A, r.B]);
  const all = async (r, f, ms) => until(async () => (await Promise.all([r.h, r.a, r.b].map(f))).every(Boolean), ms);

  if (want('blast')) {
    console.log('── blast ──');
    const r = await room(); await go(r, 'blast');
    say('blast: all three in the game', await all(r, c => c.ev(() => { const b = window.__party.x('bl'); return !!b && performance.now() > b.local + 300; }), 12000));
    // 小明被炸，「我死了」那一条在路上不见了
    await r.a.ev(() => { let n = 0; window.__drop = m => m.t === 'bd' && n++ < 1; });
    const tA = await r.a.ev(() => { const P = window.__party, b = P.x('bl'), tg = performance.now() - b.local; P.x('blKill')(P.state().g, b.me, null, tg); return b.dead[P.me.id].t; });
    await sleep(600);
    say('blast: the first "I died" really was lost (host still thinks he is alive)', await r.h.ev(A => !window.__party.x('bl').dead[A], r.A));
    const got = await until(() => r.h.ev(A => { const d = window.__party.x('bl').dead[A]; return d ? d.t : 0; }, r.A), 5000);
    say('blast: host learns it anyway within 5 s, with the right time', got === tA, `${got} / ${tA}`);
    say('blast: the other guest learns it too', await until(() => r.b.ev(A => !!window.__party.x('bl').dead[A], r.A), 5000));
    await sleep(2500); // 再补发几次：不会算成死两次
    say('blast: repeats are counted once (time unchanged, nobody credited)', await r.h.ev(([A, t]) => { const b = window.__party.x('bl'); return b.dead[A].t === t && !Object.keys(b.kills).length; }, [r.A, tA]));
    // 小红关屏幕（什么都发不出来）→ 房主自己也出局 → 结果里小红不可以是「没死」
    await r.b.ev(() => { window.__drop = () => true; });
    await sleep(7000);
    await r.h.ev(() => { const P = window.__party, b = P.x('bl'); P.x('blKill')(P.state().g, b.me, null, performance.now() - b.local); });
    const st = await until(async () => { const s = await r.h.st(); return s.g.ph === 'done' ? s : 0; }, 12000);
    const res = st && st.g.results;
    say('blast: game ends', !!st);
    if (res) {
      say('blast: the silent player is not listed as "never died"', res[r.B].t < 999999, JSON.stringify(res));
      say('blast: lost-message player has his real time', res[r.A].t === tA, res[r.A].t + ' / ' + tA);
      say('blast: ranking = who really lasted longest (host, then silent one, then first out)', res[r.H].t > res[r.B].t && res[r.B].t > res[r.A].t, [res[r.H].t, res[r.B].t, res[r.A].t].join(' > '));
    }
    for (const c of [r.h, r.a, r.b]) await c.page.close();
  }

  if (want('snake')) {
    console.log('── snake（生存）──');
    // 没有人转弯的话，三条蛇直直走，开始后最多 1.35 秒就有一条撞死（模拟过 2 万张地图），慢的机器等不到「三条都活着」。所以测试里每台手机用电脑的走法帮自己转弯
    const r = await room(); for (const c of [r.h, r.a, r.b]) await c.ev(() => setInterval(() => { const P = window.__party, s = P.x('sn'), m = s && s.mine[P.me.id]; if (m) m.bot = true; }, 50));
    await r.b.ev(() => { const __s = setInterval(() => { const s = window.__party.x("sn"); if (s) { clearInterval(__s); s.local += 3000; } }, 20); }); await go(r, 'snake', { mode: 'land', dur: 120 });
    say('snake: all three moving', await all(r, c => c.ev(() => { const s = window.__party.x('sn'); return !!s && performance.now() > s.local + 500 && Object.values(s.mine).some(x => x.alive); }), 12000));
    await sleep(900); // 至少一次位置消息先到
    await r.a.ev(() => { window.__drop = m => m.t === 'sd'; });
    await r.a.ev(() => { const P = window.__party, s = P.x('sn'); P.x('snDie')(P.state().g, s.mine[P.me.id], 'ghost'); });
    await sleep(300);
    const o = await until(() => r.h.ev(A => { const s = window.__party.x('sn'); return s.out[A] != null ? { k: s.kills.ghost || 0 } : 0; }, r.A), 5000);
    say('snake: "sd" lost, host still marks him out within 5 s', !!o, JSON.stringify(o));
    await sleep(2500);
    say('snake: counted once (1 kill for the one who hit him)', await r.h.ev(() => window.__party.x('sn').kills.ghost === 1), 'kills ' + await r.h.ev(() => window.__party.x('sn').kills.ghost));
    say('snake: other guest also knows', await r.b.ev(A => window.__party.x('sn').out[A] != null, r.A));
    // 没丢的时候：一样只算一次（「sd」和位置消息都讲他死了）
    await r.b.ev(() => { const P = window.__party, s = P.x('sn'); if (s.mine[P.me.id].alive) P.x('snDie')(P.state().g, s.mine[P.me.id], 'ghost2'); });
    await sleep(2500);
    say('snake: normal death (nothing lost) is still counted once', await r.h.ev(B => { const s = window.__party.x('sn'); return s.out[B] != null && (s.kills.ghost2 || 0) <= 1 && s.kills.ghost === 1; }, r.B), await r.h.ev(() => JSON.stringify(window.__party.x('sn').kills)));
    for (const c of [r.h, r.a, r.b]) await c.page.close();
  }

  if (want('crew')) {
    console.log('── crew ──');
    const r = await room(); await go(r, 'crew', { mode: 'free' });
    await all(r, c => c.ev(() => !!window.__party.x('cw')), 8000);
    // 摆一个指令：房主要的机关在小明手机上（40 秒才超时）
    const order = () => r.h.ev(A => window.__party.save(st => { const g = st.g, cid = g.panel[A].find(c => !Object.values(g.ord).some(o => o && o.cid === c)) || g.panel[A][0], c = g.ctl[cid], cur = g.vals[cid]; const val = ['btn', 'hold', 'tap3'].includes(c.type) ? 1 : c.type === 'sw' ? (cur ? 0 : 1) : c.type === 'dial' ? (cur === 2 ? 3 : 2) : cur === 1 ? 2 : 1; g.seq += 1; g.ord = { [st.hostId]: { n: g.seq, cid, val, tx: 'x', dur: 40 } }; }).then(() => { const g = window.__party.state().g, o = g.ord[window.__party.me.id]; return { cid: o.cid, val: o.val, n: o.n }; }), r.A);
    const hs = async () => { const s = await r.h.st(); return { score: s.g.score, lives: s.g.lives, err: Object.keys(s.g.err || {}).length, ph: s.g.ph }; };
    let o = await order(); await until(async () => { const s = await r.a.st(); return s.g.ord[r.H] && s.g.ord[r.H].n === o.n; }, 4000);
    await r.a.ev(() => { let n = 0; window.__drop = m => m.t === 'cw' && n++ < 1; });
    await r.a.ev(([c, v]) => window.__party.x('cwAct')(c, v), [o.cid, o.val]);
    await sleep(500); let s = await hs();
    say('crew: the press really was lost on the way', s.score === 0 && s.lives === 5, JSON.stringify(s));
    s = await until(async () => { const x = await hs(); return x.score === 1 ? x : 0; }, 6000);
    say('crew: it is sent again and counts (score 1, no life lost)', !!s && s.lives === 5 && s.err === 0, JSON.stringify(s || await hs()));
    // 房主的「收到」不见了 → 客人会再发一次 → 只算一次，也不算乱按
    o = await order(); await until(async () => { const x = await r.a.st(); return x.g.ord[r.H] && x.g.ord[r.H].n === o.n; }, 4000);
    await r.a.ev(() => { window.__drop = null; window.__sent.length = 0; }); await r.h.ev(() => { let n = 0; window.__drop = m => m.t === 'cwk' && n++ < 1; });
    await r.a.ev(([c, v]) => window.__party.x('cwAct')(c, v), [o.cid, o.val]);
    await sleep(3500); s = await hs(); const sent = await r.a.ev(() => window.__sent.filter(t => t === 'cw').length);
    say('crew: reply lost → guest repeats, host counts it exactly once (score 2, lives 5, nobody blamed)', s.score === 2 && s.lives === 5 && s.err === 0 && sent >= 2, JSON.stringify(s) + ' sent ' + sent);
    say('crew: guest stops repeating after the reply arrives', (await r.a.ev(() => window.__party.x('cw').pend.length)) === 0);
    // 补发的到得太晚（指令已经换了）：不扣命；真的乱按：照旧扣
    await r.h.ev(() => { window.__drop = null; }); o = await order();
    const other = await r.h.ev(([A, cid]) => { const g = window.__party.state().g, c = g.panel[A].find(c => c !== cid && ['btn', 'hold', 'tap3'].includes(g.ctl[c].type)) || g.panel[A].find(c => c !== cid); return c; }, [r.A, o.cid]);
    await r.a.ev(([A, c]) => window.__party.x('bcast')({ t: 'cw', c, v: 1, by: A, n: 424242, r: 1 }), [r.A, other]); await sleep(1200); s = await hs();
    say('crew: a late repeat that nobody wants costs nothing', s.lives === 5 && s.err === 0, JSON.stringify(s));
    await r.a.ev(([A, c]) => window.__party.x('bcast')({ t: 'cw', c, v: 1, by: A, n: 424243 }), [r.A, other]); await sleep(1200); s = await hs();
    say('crew: a real wrong press still costs a life', s.lives === 4 && s.err === 1, JSON.stringify(s));
    for (const c of [r.h, r.a, r.b]) await c.page.close();
  }
  const errs = await done();
  console.log('ERRORS', JSON.stringify(errs)); console.log(bad || errs.length ? `BAD ${bad}` : 'ALL OK'); process.exit(bad || errs.length ? 1 : 0);
})();
