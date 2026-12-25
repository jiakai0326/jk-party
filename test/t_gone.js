// 🚪 合作游戏里有人不见了（关屏幕 / 断线 / 走开）：整队不可以被他拖死；他回来就接回去（2026-12-25 加）
//   crew 手忙脚乱、chain 接龙密码、pair 找搭档、taxi 盲人司机、mine 扫雷指挥、rocket 火箭升空。旧版：一直等他 / 一直扣命 = FAIL。
//   node test/t_gone.js [crew|chain|pair|taxi|mine|rocket]
const { boot, client, sleep, done } = require('./lib');
const only = process.argv.slice(2), want = k => !only.length || only.includes(k); let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms, step = 150) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(step); } return v; };
const id = c => c.ev(() => window.__party.me.id);
(async () => {
  await boot({ lat: 40 });
  const h = await client('Jia'), code = await h.ev(() => window.__party.state().code), b = await client('小红', { room: code }), a = await client('小明', { room: code });
  await until(async () => (await h.st()).players.length === 3, 8000);
  const H = await id(h), A = await id(a), B = await id(b), url = a.page.url();
  const go = (k, set) => h.ev(([k, set, H, A, B]) => window.__party.save(st => {
    st.players = st.players.filter(p => !p.bot); st.game = k; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.x('GAMES')[k].start(st, [H, A, B]) || st.g; new Function('g', 'H', 'A', 'B', 'st', set || '')(st.g, H, A, B, st);
  }), [k, set, H, A, B]);
  const G = (c, f) => c.ev(([f, H, A, B]) => new Function('g', 'H', 'A', 'B', 'P', 'return ' + f)(window.__party.state().g, H, A, B, window.__party), [f, H, A, B]);
  const leave = async () => { await a.page.goto('about:blank'); };
  const back = async () => { await a.page.goto(url); await until(() => a.has('.stage'), 10000); };
  const offA = () => until(() => G(h, '!!(g.off && g.off[A])'), 14000);
  const onA = () => until(() => G(h, '!(g.off && g.off[A])'), 12000);
  const ready = k => until(async () => (await Promise.all([h, a, b].map(c => c.ev(k => window.__party.state().game === k && !!document.querySelector('.smain, .cv, canvas'), k)))).every(Boolean), 8000);

  if (want('crew')) {
    console.log('── crew ──');
    // 房主的指令：机关在小明手机上（40 秒）。小明自己的指令 9 秒。小红没有指令（免得测试里超时）
    await go('crew', `const pick = (own) => { const cid = g.panel[own][0], c = g.ctl[cid], cur = g.vals[cid]; return { cid, val: ['btn','hold','tap3'].includes(c.type) ? 1 : c.type === 'sw' ? (cur ? 0 : 1) : c.type === 'dial' ? 2 : 1 }; };
      const x = pick(A), y = pick(B); g.seq = 50; g.ord = { [H]: { n: 49, cid: x.cid, val: x.val, tx: 'x', dur: 40 }, [A]: { n: 50, cid: y.cid, val: y.val, tx: 'y', dur: 12 } };`);
    await ready('crew'); await leave(); const t0 = Date.now();
    say('crew: host notices he is gone (about 6 s)', await offA(), ((Date.now() - t0) / 1000).toFixed(1) + ' s');
    say('crew: his own instruction is taken away (nobody can read it out)', await G(h, '!g.ord[A]'));
    const sc = await until(() => G(h, 'g.score >= 1'), 8000);
    say('crew: the control on his phone is pressed for him, team scores, no life lost', !!sc && (await G(h, 'g.lives')) === 5, JSON.stringify(await G(h, '({ score: g.score, lives: g.lives, last: g.last })')));
    await back(); say('crew: he comes back and gets an instruction again', (await onA()) && !!(await until(() => G(h, '!!g.ord[A]'), 5000)));
  }
  if (want('chain')) {
    console.log('── chain ──');
    await go('chain', ''); await ready('chain');
    say('chain: he holds part of the code at first', await G(h, 'g.own.includes(A)'));
    await leave(); const t0 = Date.now();
    say('chain: host notices he is gone', await offA(), ((Date.now() - t0) / 1000).toFixed(1) + ' s');
    say('chain: his symbols, buttons and clues now belong to people who are here', await G(h, '!g.own.includes(A) && g.code.every((s, i) => g.keys[g.own[i]].includes(s)) && !(g.cl[A] || []).length && Object.values(g.cl).flat().length >= g.code.length'), JSON.stringify(await G(h, '({ own: g.own.map(o => o === H ? "H" : o === B ? "B" : "A"), cl: Object.values(g.cl).map(c => c.length) })')));
    // 两个人照顺序按完
    const n = await G(h, 'g.code.length');
    for (let i = 0; i < n; i++) { const who = (await G(h, `g.own[${i}] === H`)) ? h : b; await who.ev(i => { const P = window.__party; P.GAMES.chain.acts.press(P.state().g.code[i]); }, i); await until(() => G(h, `g.prog > ${i} || g.ph !== "run"`), 4000); }
    say('chain: the two who are left can open the lock', (await G(h, 'g.ph')) === 'clear', await G(h, 'g.ph'));
    await back(); await onA(); await h.ev(() => window.__party.GAMES.chain.acts.next()); await sleep(800);
    say('chain: he is back, next level gives him symbols again', await G(h, 'g.ph === "run" && g.own.includes(A)'), JSON.stringify(await G(h, '({ off: g.off, ph: g.ph })')));
  }
  if (want('pair')) {
    console.log('── pair ──');
    await go('pair', `const p = g.pairs[0]; if (!p.m.includes(A)) { p.m[0] = A; g.hand[A][0] = p.s; } g.st0 = Date.now() + 500; g.tl = 300;`); await ready('pair');
    const who = await G(h, 'g.pairs[0].m.find(x => x !== A) === H') ? h : b;
    await leave(); say('pair: host notices he is gone', await offA());
    await who.ev(() => { const P = window.__party; P.x('prSend')(P.state().g.pairs[0].s, 1); });
    say('pair: his partner holds the picture, his side is held for him → pair found', !!(await until(() => G(h, 'g.got >= 1'), 9000)), JSON.stringify(await G(h, '({ got: g.got, lives: g.lives })')));
    await back(); say('pair: he comes back', await onA());
  }
  if (want('taxi')) {
    console.log('── taxi ──');
    await go('taxi', 'g.driver = A; g.navs = [H, B]; g.st0 = Date.now() + 90000;'); await ready('taxi');
    await leave(); say('taxi: host notices the driver is gone', await offA());
    say('taxi: someone who is here drives now', await G(h, 'g.driver !== A && !g.navs.includes(A) && g.navs.length === 1'), JSON.stringify(await G(h, '({ d: g.driver === H ? "H" : g.driver === B ? "B" : "A", navs: g.navs.length })')));
    say('taxi: the one navigator left sees every kind of obstacle', await G(h, 'P.x("txSee")(g, g.navs[0]).length === 3'));
    await back(); say('taxi: he comes back as a navigator', (await onA()) && (await G(h, 'g.navs.includes(A) && g.navs.length === 2')));
    await go('taxi', 'g.driver = H; g.navs = [A, B]; g.st0 = Date.now() + 90000;'); await sleep(600); await leave(); await offA();
    say('taxi: a navigator leaves → what he saw goes to the other navigator', await G(h, 'g.driver === H && g.navs.length === 1 && g.navs[0] === B && P.x("txSee")(g, B).length === 3'));
    await back(); await onA();
  }
  if (want('mine')) {
    console.log('── mine（扫雷指挥）──');
    await go('mine', 'g.who = A; g.navs = [H, B]; g.tl = 300;'); await ready('mine');
    await leave(); say('mine: host notices the digger is gone', await offA());
    say('mine: someone who is here digs now, the other one sees all bombs', await G(h, 'g.who !== A && g.navs.length === 1 && !g.navs.includes(A)'));
    await back(); say('mine: he comes back as a guide', (await onA()) && (await G(h, 'g.navs.includes(A)')));
  }
  if (want('rocket')) {
    console.log('── rocket ──');
    await go('rocket', 'g.tl = 300;'); await ready('rocket');
    // 房主和小红一直待在安全范围里（测试帮他们按）
    for (const c of [h, b]) await c.ev(() => { clearInterval(window.__rk); window.__rk = setInterval(() => { const P = window.__party, g = P.state().g, co = P.x('co'); if (co && g && g.zone && g.zone[P.me.id] != null) { co.v = g.zone[P.me.id] + g.w / 2; co.dr = 0; } }, 60); });
    await sleep(3500); await leave(); const l0 = await G(h, 'g.lives');
    say('rocket: host notices he is gone', await offA());
    await sleep(9000);
    const r = await G(h, '({ lives: g.lives, ph: g.ph, tell: Object.keys(g.tell).length, alt: Math.round(P.x("co").h.alt) })');
    say('rocket: no life is lost for the one who is gone (15 s)', r.lives === l0 && r.ph === 'run', JSON.stringify(r) + ' from ' + l0);
    say('rocket: the rocket climbs with the two who are here', r.alt > 15, 'altitude ' + r.alt);
    say('rocket: who-tells-whom is only between people who are here', await G(h, 'g.tell[H] === B && g.tell[B] === H && !g.tell[A]'));
    await back(); say('rocket: he comes back and is in the circle again', (await onA()) && (await G(h, 'Object.keys(g.tell).length === 3')));
    for (const c of [h, b]) await c.ev(() => clearInterval(window.__rk));
  }
  const e = (await done([])).filter(x => !/Failed to fetch|ERR_/.test(x));
  console.log('ERRORS', JSON.stringify(e)); console.log(bad || e.length ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
