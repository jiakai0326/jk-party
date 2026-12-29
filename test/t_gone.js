// 🚪 合作游戏里有人不见了（关屏幕 / 断线 / 走开）：整队不可以被他拖死；他回来就接回去（2026-12-25 加）
//   crew 手忙脚乱、chain 接龙密码、pair 找搭档、taxi 盲人司机、mine 扫雷指挥、rocket 火箭升空。旧版：一直等他 / 一直扣命 = FAIL。
//   node test/t_gone.js [crew|chain|pair|taxi|mine|rocket]
//   第二批（锁屏：手机还连着，可是画面关了）：burger 汉堡流水线、boat 龙舟、tilt 一起滚球、keepup 托气球、snakec 一人一个方向、seq 数字接力、simon 跟着闪、
//   sum 凑数、mix 调色盘、lock 密码锁、sort 快递分拣、memo 你看我按、diff 找不同、herd 赶羊。 node test/t_gone.js set1 | set2 | set3 = 一次跑几个
const { boot, client, sleep, done } = require('./lib');
const SETS = { set1: ['burger', 'boat', 'tilt', 'keepup', 'snakec'], set2: ['seq', 'simon', 'sum', 'mix', 'lock'], set3: ['sort', 'memo', 'diff', 'herd'] };
const only = process.argv.slice(2).flatMap(k => SETS[k] || [k]), want = k => !only.length || only.includes(k); let bad = 0;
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
    await go('crew', `const pick = (own) => { const cid = g.panel[own].find(c => g.ctl[c].type !== 'duo'), c = g.ctl[cid], cur = g.vals[cid]; return { cid, val: ['btn','hold','tap3','pull','stir'].includes(c.type) ? 1 : c.type === 'sw' ? (cur ? 0 : 1) : c.type === 'dial' ? 2 : 1 }; };
      const x = pick(A), y = pick(B); g.seq = 50; g.ord = { [H]: { n: 49, cid: x.cid, val: x.val, tx: 'x', dur: 40 }, [A]: { n: 50, cid: y.cid, val: y.val, tx: 'y', dur: 12 } };`);
    await ready('crew'); await leave(); const t0 = Date.now();
    say('crew: host notices he is gone (about 6 s)', await offA(), ((Date.now() - t0) / 1000).toFixed(1) + ' s');
    say('crew: his own instruction is taken away (nobody can read it out)', await G(h, '!g.ord[A]'));
    const mv = await G(h, '({ own: g.ctl[g.ord[H].cid].own, val: g.ord[H].val, cid: g.ord[H].cid, left: g.panel[A].length })'), nw = mv.own === H ? h : b;
    say('crew: his controls moved to people who are here, and they are on that phone', mv.own !== A && !mv.left && !!(await until(() => nw.has(`[data-cwc="${mv.cid}"]`), 5000)), JSON.stringify(mv));
    await nw.ev(([c, v]) => window.__party.x('cwAct')(c, v), [mv.cid, mv.val]); const sc = await until(() => G(h, 'g.score >= 1'), 8000);
    say('crew: the moved control is pressed there, team scores, no life lost', !!sc && (await G(h, 'g.lives')) === 5, JSON.stringify(await G(h, '({ score: g.score, lives: g.lives, last: g.last })')));
    await back(); say('crew: he comes back, gets his controls and an instruction again', (await onA()) && !!(await until(() => G(h, '!!g.ord[A] && g.panel[A].length === 4 && !Object.values(g.ctl).some(c => c.h)'), 5000)), JSON.stringify(await G(h, 'g.panel')));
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
  // ── 第二批：小明锁屏（手机还连着）。每个游戏：摆成「就等他」→ 锁屏 → 6 秒后剩下两个人玩得下去 → 他打开手机接回去
  const lock = on => a.ev(on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on);
  const drive = async (js, end, ms = 25000) => until(async () => { if (await G(h, end)) return true; for (const c of [h, b]) await c.ev(js => { const P = window.__party, g = P.state().g, me = P.me.id, send = P.x('czSend'); new Function('P', 'g', 'me', 'send', js)(P, g, me, send); }, js); await sleep(250); return G(h, end); }, ms);
  const two = {
    burger: { set: 'const t = g.ord.items[0]; g.ord.w = A; for (const i of [H, B]) g.have[i] = g.have[i].filter(x => x !== t); if (!g.have[A].includes(t)) g.have[A].push(t); g.tl = 300;', blip: 'g.ord.w === A',
      gone: [['someone who is here reads the order now', 'g.ord.w === H || g.ord.w === B'], ['the ingredient only he has is put in for him', 'g.done >= 1 || g.got >= 1', 8000]] },
    boat: { set: 'g.look = A; g.side = { [H]: "L", [B]: "R" }; g.tl = 300; g.st0 = Date.now() + 60000;', blip: 'g.look === A',
      gone: [['someone who is here steers, the other one has both paddles', '[H, B].includes(g.look) && Object.keys(g.side).length === 1 && g.side[g.look === H ? B : H] === "B"']], back: [['he paddles on one side, both sides have someone', 'g.look !== A && !!g.side[A] && Object.values(g.side).sort().join("") === "LR"']] },
    tilt: { set: 'g.axis = { [A]: "x", [H]: "y", [B]: "y" }; g.tl = 300; g.st0 = Date.now() + 60000;', blip: 'g.axis[A] === "x"',
      gone: [['left-right and up-down both have someone who is here', '!g.axis[A] && [g.axis[H], g.axis[B]].sort().join("") === "xy"']], back: [['he has a direction again', '!!g.axis[A]']] },
    keepup: { set: 'g.own = [A, H, B]; g.n = 3; g.tl = 300; g.st0 = Date.now() + 500;',
      pre: () => h.ev(A => { clearInterval(window.__ku); window.__ku = setInterval(() => { const P = window.__party, g = P.state().g, co = P.x('co'); if (co && co.h && co.h.b && g.own) co.h.b.forEach((q, i) => { if (g.own[i] !== A && q.y > 280 && q.vy > 0) q.vy = -150; }); }, 40); }, A),
      gone: [['his balloon belongs to someone who is here', '!g.own.includes(A) && g.own.length === 3'], ['no life lost while waiting for him', 'g.lives === g.L']], back: [['he has a balloon again', 'g.own.includes(A)']], post: () => h.ev(() => clearInterval(window.__ku)) },
    snakec: { set: 'g.dirs = { [A]: ["l", "u"], [H]: ["r"], [B]: ["d"] }; g.st0 = Date.now() + 60000;',
      gone: [['all four directions are with people who are here', '!g.dirs[A] && [...g.dirs[H], ...g.dirs[B]].sort().join("") === "dlru"']], back: [['he has a direction again, still all four', '(g.dirs[A] || []).length >= 1 && Object.values(g.dirs).flat().sort().join("") === "dlru"']] },
    seq: { set: 'g.seq = [1, 2, 3, 4, 5, 6]; g.have = { [A]: [1, 4], [H]: [2, 5], [B]: [3, 6] }; g.need = 6; g.done = 0; g.desc = false; g.tl = 300;',
      play: ['the two who are here finish the level (his numbers are pressed for him)', 'const x = g.ph === "run" && g.seq[g.done]; if (x && g.have[me].includes(x)) send("seq", x);', 'g.ph === "clear"'] },
    simon: { set: 'g.cs = [0, 1, 2]; g.own = { [A]: [0], [H]: [1], [B]: [2] }; g.sq = [0, 1, 0, 2]; g.need = 1; g.done = 0; g.tl = 300;',
      play: ['the two who are here finish the level (his colour is pressed for him)', 'const x = g.ph === "run" ? g.sq[g.done] : null; if (x != null && g.own[me].includes(x) && P.x("CZ").simon.showing(g, P.x("co").key) >= g.sq.length) send("simon", x);', 'g.ph === "clear"'] },
    sum: { set: 'g.cards = { [A]: [3, 4, 5, 6], [H]: [1, 1, 1, 1], [B]: [1, 1, 1, 1] }; g.on = { [A]: [], [H]: [], [B]: [] }; g.sol = [[A, 0], [A, 3]]; g.target = 200; g.tl = 300;',
      gone: [['a new target without his cards', 'g.target !== 200 && !g.cards[A].length && g.sol.length > 0 && g.sol.every(s => s[0] !== A)']],
      play: ['the two who are here hit the target', 'const m = g.sol.filter(s => s[0] === me && !g.on[me].includes(s[1])); if (!g.got && m.length) send("sum", m[0][1]);', 'g.got >= 1'], back: [['he has cards again', 'g.cards[A].length >= 3']] },
    mix: { set: 'g.who = A; g.tgt = 0; g.pot = []; g.own = { [A]: ["R", "Y"], [H]: ["B", "W"], [B]: ["K"] }; g.tl = 300;', blip: 'g.who === A',
      gone: [['someone who is here is the painter, his paints are with people who are here', '[H, B].includes(g.who) && !g.own[A].length && ["R", "Y"].every(c => g.own[H].includes(c) || g.own[B].includes(c))']],
      play: ['the two who are here mix the colour', 'const R = P.x("MX_R")[g.tgt][1], c = g.own[me].find(c => R.includes(c) !== g.pot.includes(c)); if (g.got) return; if (c) send("mix", c); else if (g.who === me && [...R].every(c => g.pot.includes(c)) && g.pot.length === R.length) send("mix", "go");', 'g.got >= 1'], back: [['he has paint again', 'g.own[A].length >= 1']] },
    lock: { set: 'g.who = A; g.clue = { [A]: [], [H]: ["x", "y"], [B]: ["z"] }; g.tl = 300;', blip: 'g.who === A',
      gone: [['someone who is here is the locksmith, every clue is with the other one', '[H, B].includes(g.who) && g.clue[g.who === H ? B : H].length === 3 && !g.clue[A].length']],
      play: ['the two who are here open the lock', 'if (!g.got && g.who === me && g.inp.length < g.code.length) send("lock", String(g.code[g.inp.length]));', 'g.got >= 1'], back: [['he has a clue again', 'g.clue[A].length >= 1']] },
    sort: { set: 'g.tl = 300;', gone: [['everybody can see what he collects', 'document.querySelector(`[data-cz="${A}"]`).textContent.includes(g.bin[A])', 3000]], back: [['and it is a secret again', '!document.querySelector(`[data-cz="${A}"]`).textContent.includes(g.bin[A])', 3000]] },
    memo: { set: 'g.cell = [0, 1, 2, 3]; g.seer = [A, H, B, A]; g.need = 4; g.st0 = Date.now() - 500; g.tl = 300;',
      gone: [['the cells only he saw are opened', 'g.open.includes(0) && g.open.includes(3) && g.got === 2 && g.lives === g.L']],
      play: ['the two who are here finish the level', 'const i = g.cell.findIndex((c, k) => !g.open.includes(c) && g.seer[k] !== me); if (g.ph === "run" && i >= 0) send("memo", g.cell[i]);', 'g.ph === "clear"'] },
    diff: { set: 'g.ids = [H, A]; g.humans = [H, A]; g.tl = 300;', mid: async () => { await h.ev(() => window.__party.save(st => { st.g.rn = (st.g.rn || 0) + 1; })); await sleep(600); }, /* 不在之后才开始算：以前要 16 秒才提示 */ gone: [['one person left cannot compare: the cell lights up early', '!!document.querySelector(".df-grid .glow")', 9000]] },
    herd: { set: 'g.tl = 300;', gone: [['his dog is off the field (it would stand in the way)', 'P.x("co").h && !P.x("co").h.d[A] && !!P.x("co").h.d[B]', 3000]], back: [['his dog is on the field again', '!!P.x("co").h.d[A]', 3000]] },
  };
  for (const k of Object.keys(two)) {
    if (!want(k)) continue; const c = two[k]; console.log(`── ${k} ──`);
    await go(k, c.set); if (!(await ready(k))) { say(k + ': starts on all phones', false); continue; } if (c.pre) await c.pre();
    if (c.blip) { await lock(true); await sleep(3000); await lock(false); await sleep(2500); say(k + ': phone off for 3 s, he keeps his role', await G(h, c.blip)); }
    await lock(true); const t0 = Date.now(); say(k + ': host notices his screen is off', await offA(), ((Date.now() - t0) / 1000).toFixed(1) + ' s'); if (c.mid) await c.mid();
    for (const [t, f, ms] of c.gone || []) say(`${k}: ${t}`, !!(await until(() => G(h, f), ms || 1500)), JSON.stringify(await G(h, '({ lives: g.lives, got: g.got, ph: g.ph })')));
    if (c.play) say(`${k}: ${c.play[0]}`, !!(await drive(c.play[1], c.play[2])), JSON.stringify(await G(h, '({ lives: g.lives, got: g.got, ph: g.ph })')));
    await lock(false); say(k + ': he comes back', !!(await onA())); for (const [t, f, ms] of c.back || []) say(`${k}: ${t}`, !!(await until(() => G(h, f), ms || 1500)));
    if (c.post) await c.post();
  }
  const e = (await done([])).filter(x => !/Failed to fetch|ERR_/.test(x));
  console.log('ERRORS', JSON.stringify(e)); console.log(bad || e.length ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
