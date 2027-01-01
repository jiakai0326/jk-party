// 🔐 密室逃脱：出题器只有一个解、3 人开局发线索、答错 / 提示扣时间、6 种房间都解得开、赢 / 时间到、一个人、掉线重新发线索、中途进来
// 这份跑平面版（载不到 3D 的手机看到的，也是规则和存档的检查）；3D 在 t_escape3.js
const { boot, client: client0, sleep, done } = require('./lib'), client = (n, o = {}) => client0(n, { init: () => { window.__ezNo3d = 1; }, ...o });
const fs = require('fs'), path = require('path');
(async () => {
  fs.mkdirSync(path.join(__dirname, '..', 'shots'), { recursive: true });
  await boot({ lat: 40 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const a = await client('小明', { room: code }), b = await client('阿强', { room: code }); await sleep(900);
  let all = [h, a, b]; for (const c of all) c.id = await c.ev(() => window.__party.me.id);
  const by = id => all.find(c => c.id === id), G = async () => (await h.st()).g;
  let fails = 0; const ok = (name, v, extra) => { console.log((v ? 'ok   ' : 'FAIL ') + name + (extra != null ? '  ' + extra : '')); if (!v) fails++; };
  const until = async (f, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(80); } return false; };
  const sol = c => c.ev(() => window.__party.x('ezSol')());
  const force = (c, t) => c.ev(t => { window.__ezT = t; window.__party.x('ezForce = window.__ezT'); }, t);
  const quick = c => c.ev(() => window.__party.lobby.opt('escape', 'mode', 'quick')); // 这份测快速模式（旧的 6 种房间）；主题密室在 t_esc4.js
  const start = async c => { await c.ev(() => window.__party.lobby.pickGame('escape')); await sleep(300); await quick(c); await sleep(300); await c.ev(() => window.__party.lobby.start()); await sleep(900); };
  const nextRoom = async (c, ri) => { ok(`room ${ri} opens after the door`, await until(async () => { for (const x of c === h ? all : [c]) { const g = (await x.st()).g; if (!g || g.ph !== 'run' || g.ri !== ri) return false; } return true; }, 9000)); await sleep(200); }; // 每部手机都到了下一间
  const dial = async (c, d) => { for (let i = 0; i < d.length; i++) { const cur = +(await c.ev(i => document.querySelector('#ezD' + i).textContent, i)); for (let k = 0; k < (d[i] - cur + 10) % 10; k++) await c.page.click(`[data-ed="${i}:1"]`); } };

  // ── 1. 每个出题器跑 50 次（普通 + 烧脑），笨方法全部试一遍：只能有一个解，而且就是出题器给的那个；同一个种子出同一题
  const br = await h.ev(() => {
    const P = window.__party, gen = P.x('ezGen'), brute = P.x('ezBrute'), out = {};
    for (const t of ['code', 'sym', 'maze', 'wire', 'cipher', 'sync']) {
      const o = (out[t] = { runs: 0, bad: 0, same: 0, cards: [99, 0] });
      for (let i = 0; i < 50; i++) for (const hard of [false, true]) {
        const seed = 1000 + i * 7919 + (hard ? 13 : 0), p = gen(t, seed, hard, 1 + (i % 6)), r = brute(p); o.runs++;
        if (r.n !== 1 || JSON.stringify(r.sol) !== JSON.stringify(p.sol)) o.bad++;
        if (JSON.stringify(gen(t, seed, hard, 1 + (i % 6))) === JSON.stringify(p)) o.same++;
        o.cards = [Math.min(o.cards[0], p.cards.length), Math.max(o.cards[1], p.cards.length)];
      }
    }
    return out;
  });
  for (const [t, o] of Object.entries(br)) ok(`generator ${t}: ${o.runs} puzzles, exactly one solution each`, o.bad === 0 && o.same === o.runs, `bad ${o.bad}, same-seed-same-puzzle ${o.same}/${o.runs}, cards ${o.cards.join('–')}`);

  // ── 2. 三个人开局：密码锁 → 符号 → 盲走 → 电闸 → 暗号（赢）
  await force(h, ['code', 'sym', 'maze', 'wire', 'cipher']); await start(h);
  let g = await G(), s = await sol(h);
  ok('3 players start', (await a.st()).phase === 'play' && g.ids.length === 3 && g.types.join() === 'code,sym,maze,wire,cipher' && g.ph === 'run');
  const sets = all.map(c => g.deal[c.id]), union = [...new Set(sets.flat())].sort((x, y) => x - y);
  ok('every player holds clues, all different', sets.every(x => x.length > 0) && new Set(sets.map(x => x.join())).size === 3, JSON.stringify(sets));
  ok('together the clues cover the room', union.length === g.r.cards.length && sets.flat().length === union.length, `${union.length}/${g.r.cards.length} cards`);
  const shown = []; for (const c of all) shown.push(await c.ev(() => [...document.querySelectorAll('.ez-mine .ez-card')].map(e => e.innerText.trim())));
  ok('each phone shows only its own cards', shown.every((x, i) => x.length === sets[i].length) && new Set(shown.flat()).size === shown.flat().length, shown.map(x => x.length).join('/'));
  const alone = await h.ev(() => { const P = window.__party, g = P.state().g, brute = P.x('ezBrute'); return g.ids.map(id => brute({ ...g.r, cards: g.deal[id].map(i => g.r.cards[i]) }).n); });
  ok('nobody can solve the code alone', alone.every(n => n > 1), 'solutions per hand ' + alone.join('/'));
  ok('top bar: floor, room x/5, countdown', await a.ev(() => /B5/.test(document.querySelector('.ez-fl').innerText) && /1\/5/.test(document.querySelector('.ez-fl').innerText) && /^\d+:\d\d$/.test(document.querySelector('#ezT').textContent)));
  ok('no horizontal scroll at 390px', (await Promise.all(all.map(c => c.ev(() => document.documentElement.scrollWidth <= 390 && [...document.querySelectorAll('.ez *')].every(e => e.getBoundingClientRect().right <= 391))))).every(Boolean));
  ok('buttons at least 44px', await a.ev(() => [...document.querySelectorAll('.ez button, .ez-bar button')].every(e => { const r = e.getBoundingClientRect(); return r.height >= 43.5 && r.width >= 43.5; })));
  await a.shot('esc_code'); await h.shot('esc_code_host');
  // 答错：扣 20 秒
  let end0 = g.end; const wrongD = s.sol.slice(); wrongD[0] = (wrongD[0] + 1) % 10;
  await dial(a, wrongD); await a.click('#ezGo', 500); g = await G();
  ok('wrong answer costs 20 seconds', end0 - g.end === 20000 && g.wrong === 1 && g.ph === 'run', `end moved ${end0 - g.end}ms`);
  ok('wrong answer is announced on other phones', await until(() => b.ev(() => !!document.querySelector('.ez-msg.no')), 2000));
  // 提示：要按两次确认，扣 45 秒，大家都看到
  end0 = g.end; await b.click('#ezHint', 300); ok('hint asks to confirm first', (await G()).rh === 0 && await b.has('.ez-hint.arm'));
  await b.click('#ezHint', 600); g = await G();
  ok('hint costs 45 seconds', end0 - g.end === 45000 && g.rh === 1 && g.hints === 1, `end moved ${end0 - g.end}ms`);
  ok('hint shows on every phone', await until(async () => (await Promise.all(all.map(c => c.ev(() => document.querySelectorAll('.ez-pub .ez-card').length)))).every(n => n === 1), 2500));
  await b.shot('esc_code_hint');
  await b.click('#ezHint', 300); await b.click('#ezHint', 700); g = await G();
  ok('max 2 hints per room', g.rh === 2 && await b.ev(() => document.querySelector('#ezHint').disabled));
  // 解开
  end0 = g.end; await dial(b, s.sol); await b.click('#ezGo', 500); g = await G();
  ok('code solved -> door opens', g.ph === 'door' && g.log.length === 1 && g.log[0].w === 1 && g.log[0].h === 2 && await a.has('.ez-door'));
  await a.shot('esc_door'); await nextRoom(h, 1);
  g = await G(); ok('clock paused while the door opens', Math.abs((g.end - Date.now()) - g.left) < 1500 && g.rh === 0, `left ${Math.round(g.left / 1000)}s`);

  // 符号机关：只有操作的人有面板，其他人拿规则
  s = await sol(h); let op = by(s.op), others = all.filter(c => c !== op);
  ok('sym: only the operator has the panel', await op.has('[data-ep]') && !(await others[0].has('[data-ep]')) && !(await others[1].has('[data-ep]')) && await op.has('.ez-note') && g.deal[s.op].length === 0 && others.every(c => g.deal[c.id].length > 0));
  await op.shot('esc_sym_op'); await others[0].shot('esc_sym_clue');
  end0 = g.end; const wrongG = g.r.panel.find(x => x !== s.sol[0]); await op.click(`[data-ep="${wrongG}"]`, 500); g = await G();
  ok('sym: wrong symbol costs time and resets', end0 - g.end === 20000 && g.r.prog === 0);
  for (const x of s.sol) await op.click(`[data-ep="${x}"]`, 320);
  g = await G(); ok('sym solved', g.ph === 'door' && g.log.length === 2); await nextRoom(h, 2);

  // 盲走：走的人没有地图，其他人的地图各有一部分
  g = await G(); s = await sol(h); op = by(s.op); others = all.filter(c => c !== op);
  const traps = new Set(g.r.cards.filter(c => c.k === 'trap').flatMap(c => c.c)), W = g.r.w;
  ok('maze: walker sees the whole grid and the pad without scrolling', await op.ev(() => { const b = document.querySelector('.ez-body').getBoundingClientRect(); return [...document.querySelectorAll('.ez-grid, .ez-pad')].every(e => { const r = e.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom; }); }));
  ok('maze: walker has the pad and no traps on screen', await op.has('[data-em]') && !(await op.has('.ez-grid .trap')) && await op.has('.ez-grid .me') && !(await others[0].has('[data-em]')) && !(await others[0].has('.ez-grid .me')));
  const seen = []; for (const c of others) seen.push(await c.ev(() => document.querySelectorAll('.ez-grid .trap').length));
  ok('maze: each map shows only part of the traps', seen.every(n => n > 0 && n < traps.size) && seen[0] + seen[1] === traps.size, `${seen.join('+')} of ${traps.size}`);
  await op.shot('esc_maze_walker'); await others[0].shot('esc_maze_map');
  const dirOf = (from, to) => (to === from - W ? 'u' : to === from + W ? 'd' : to === from - 1 ? 'l' : 'r');
  const nb = c => [c % W > 0 ? c - 1 : -1, c % W < W - 1 ? c + 1 : -1, c - W, c + W].filter(x => x >= 0 && x < W * W);
  let walked = 0; const tp = s.sol.findIndex(c => nb(c).some(x => traps.has(x))); // 先走到旁边有陷阱的地方踩一次
  for (let i = 1; i <= tp; i++) { await op.click(`[data-em="${dirOf(s.sol[i - 1], s.sol[i])}"]`, 300); walked++; }
  end0 = (await G()).end; await op.click(`[data-em="${dirOf(s.sol[tp], nb(s.sol[tp]).find(x => traps.has(x)))}"]`, 500); g = await G();
  ok('maze: stepping on a trap costs time, back to start, trap revealed', end0 - g.end === 20000 && g.r.pos === g.r.start && g.r.hit.length === 1 && await op.has('.ez-grid .hit'));
  for (let i = 1; i < s.sol.length; i++) await op.click(`[data-em="${dirOf(s.sol[i - 1], s.sol[i])}"]`, 300);
  g = await G(); ok('maze solved', g.ph === 'door' && g.log.length === 3, `path ${s.sol.length} cells`); await nextRoom(h, 3);

  // 电闸：谁都可以扳开关，合闸才算
  g = await G(); s = await sol(h);
  ok('wire: everyone has switches, cards are split', (await Promise.all(all.map(c => c.ev(() => document.querySelectorAll('[data-ew]').length)))).every(n => n === g.r.n) && all.every(c => g.deal[c.id].length > 0));
  await a.shot('esc_wire'); const tgi = g.r.cards.findIndex(c => c.k === 'tgt'); await by(g.ids.find(id => g.deal[id].includes(tgi))).shot('esc_wire_target');
  end0 = g.end; await a.click('#ezCommit', 500); g = await G(); ok('wire: wrong commit costs time', end0 - g.end === 20000 && g.ph === 'run');
  for (let i = 0; i < s.sol.length; i++) if (s.sol[i]) await all[i % 3].click(`[data-ew="${i}"]`, 350);
  g = await G(); ok('wire: switches are shared', g.r.on.join() === s.sol.join() && await b.ev(n => document.querySelectorAll('.ez-sw.on').length === n, s.sol.filter(Boolean).length));
  await b.shot('esc_wire_on'); await b.click('#ezCommit', 500);
  g = await G(); ok('wire solved', g.ph === 'door' && g.log.length === 4); await nextRoom(h, 4);

  // 暗号 → 逃出去
  g = await G(); s = await sol(h); await a.shot('esc_cipher'); await h.shot('esc_cipher_host');
  ok('cipher: message, key table and rule are split', new Set(all.map(c => g.deal[c.id].join())).size === 3 && all.every(c => g.deal[c.id].length > 0 && g.deal[c.id].length < g.r.cards.length));
  const night0 = (await h.st()).night || {};
  await dial(h, s.sol); await h.click('#ezGo', 900); g = await G(); const st = await a.st();
  ok('escaped all 5 rooms -> win', g.ph === 'win' && g.log.length === 5 && g.left > 0, `time left ${Math.round(g.left / 1000)}s`);
  ok('awardTeam: night points for all three', all.every(c => (st.night[c.id] || 0) - (night0[c.id] || 0) === 2) && st.res && st.res.game === 'escape' && all.every(c => st.res.rank[c.id] === 1), JSON.stringify(st.night));
  ok('time left recorded', st.best.escape === Math.round(g.left / 1000));
  ok('end screen: stats + host buttons', await a.has('.ez-end.win') && await h.has('#ezAgain') && await h.has('#ezLobby') && !(await a.has('#ezAgain')) && await a.ev(() => document.querySelectorAll('.ez-stats div').length === 4 && document.querySelectorAll('.ez-lr.ok').length === 5));
  await sleep(700); await a.shot('esc_end_win'); await h.shot('esc_end_win_host');

  // ── 3. 再来一局：同步门 → 掉线重新发线索 → 中途进来 → 时间到
  await force(h, ['sync', 'code', 'sym', 'maze', 'wire']); await h.click('#ezAgain', 1200);
  g = await G(); s = await sol(h);
  ok('play again starts a new run', g.ph === 'run' && g.ri === 0 && g.r.t === 'sync' && g.wrong === 0);
  ok('sync: your instruction is on someone else\'s phone', g.r.cards.every((c, i) => { const holder = g.ids.find(id => g.deal[id].includes(i)); return holder && holder !== g.own[c.b]; }) && all.every(c => g.deal[c.id].length === 1));
  await sleep(1600); await a.shot('esc_sync');
  const press = (b2, down) => by(s.own[b2]).page.dispatchEvent(`[data-eh="${b2}"]`, down ? 'pointerdown' : 'pointerup', { pointerId: b2 + 1 }, { timeout: 1500 }).catch(() => {}); // 门开了按钮就没了
  // 不该按的人按住 → 扣时间
  const badB = [0, 1, 2].find(x => !s.sol[0].includes(x)); end0 = g.end; await press(badB, true);
  ok('sync: holding the wrong button costs time', await until(async () => (await G()).wrong === 1, 4000) && end0 - (await G()).end === 20000);
  await press(badB, false); await sleep(400);
  for (let k = 0; k < s.sol.length; k++) {
    for (const x of s.sol[k]) await press(x, true);
    if (k === 0) { ok('sync: lamps show on other phones', await until(async () => (await Promise.all(all.map(c => c.ev(() => document.querySelectorAll('.ez-lamp.on').length)))).every(n => n === s.sol[0].length), 2500)); await by(s.own[s.sol[0][0]]).shot('esc_sync_hold'); }
    const stepped = await until(async () => { const q = await G(); return q.ph !== 'run' || q.r.step > k; }, 6000);
    for (const x of s.sol[k]) await press(x, false);
    if (!stepped) { ok('sync step ' + (k + 1), false); break; } await sleep(250);
  }
  g = await G(); ok('sync solved by holding together', g.ph === 'door' && g.wrong === 1, `steps ${s.sol.map(x => x.join('')).join(' > ')}`); await nextRoom(h, 1);

  // 阿强掉线：他手上的线索没人看到 → 房主重新发
  g = await G(); ok('before: 阿强 holds clues', g.deal[b.id].length > 0);
  await b.page.close(); all = [h, a];
  ok('offline holder is flagged', await until(() => h.has('#ezRe.warn'), 6000) && await h.has('.ez-warn') && await a.has('.ez-warn'));
  await h.shot('esc_offline');
  const c2 = await client('阿花', { room: code }); c2.id = await c2.ev(() => window.__party.me.id); await sleep(900);
  ok('late joiner sees the current room', (await c2.st()).phase === 'play' && await c2.has('.ez-role') && await c2.ev(() => /B4/.test(document.querySelector('.ez-fl').innerText) && document.querySelectorAll('.ez-dial').length === 4));
  await c2.shot('esc_late');
  await h.click('#ezRe', 900); g = await G(); all = [h, a, c2];
  const u2 = [...new Set(g.ids.flatMap(id => g.deal[id]))];
  ok('re-deal: clues go to the players who are online', !g.ids.includes(b.id) && g.ids.includes(c2.id) && g.ids.length === 3 && u2.length === g.r.cards.length && g.ids.every(id => g.deal[id].length > 0) && g.dn === 1, JSON.stringify(g.ids.map(id => g.deal[id].length)));
  ok('re-deal: warning gone, new player has cards', !(await h.has('.ez-warn')) && await until(() => c2.ev(() => document.querySelectorAll('.ez-mine .ez-card').length > 0), 2500));
  // 重新连线（重开网页）：看到同一间、同样的线索
  const mine0 = await a.ev(() => [...document.querySelectorAll('.ez-mine .ez-card')].map(e => e.innerText).join('|'));
  await a.page.reload(); await a.page.waitForSelector('.ez-h', { timeout: 8000 }); await sleep(600);
  ok('reconnect shows the same room and clues', mine0.length > 0 && await a.ev(() => [...document.querySelectorAll('.ez-mine .ez-card')].map(e => e.innerText).join('|')) === mine0);
  // 时间到 → 输
  const night1 = JSON.stringify((await h.st()).night);
  await h.ev(() => window.__party.save(st => { st.g.end = Date.now() + 1200; })); await sleep(700);
  ok('countdown turns red in the last minute', await a.has('#ezT.hot'));
  ok('timeout -> lose', await until(async () => (await G()).ph === 'lose', 5000));
  await until(() => a.has('.ez-end.lose'), 3000); g = await G(); const st2 = await h.st();
  ok('lose: shows how far they got, no points', g.log.length === 2 && g.log[1].x === 1 && JSON.stringify(st2.night) === night1 && await a.has('.ez-end.lose') && await a.ev(() => /卡在这里/.test(document.querySelector('.ez-log').innerText) && document.querySelectorAll('.ez-lr.no').length === 3) && await h.has('#ezAgain'));
  await sleep(500); await a.shot('esc_end_lose');
  await h.click('#ezLobby', 800); ok('back to lobby', (await a.st()).phase === 'lobby');

  // ── 4. 一个人（烧脑 + 15 分钟）：全部线索都看到，同步门 → 盲走 → 密码
  const solo = await client('一个人'); await sleep(500);
  await solo.ev(() => { const L = window.__party.lobby; L.pickGame('escape'); }); await sleep(300); ok('主要玩法是主题密室：设置里一个主题一张卡', await solo.ev(() => { const V = { ...window.__party.state() }; const h = window.__party.GAMES.escape.settings(V); return (h.match(/escape:th:/g) || []).length >= 4; })); await quick(solo); await sleep(300);
  await solo.ev(() => { const L = window.__party.lobby; L.opt('escape', 'mins', 15); }); await sleep(300); await solo.ev(() => window.__party.lobby.opt('escape', 'hard', true)); await sleep(300);
  await force(solo, ['sync', 'maze', 'code', 'cipher', 'sym']);
  await solo.click('[data-game=escape]', 500); await solo.shot('esc_sheet'); await solo.click('#start', 1500);
  let sg = (await solo.st()).g, ss = await sol(solo); const sid = await solo.ev(() => window.__party.me.id);
  ok('solo start works (hard, 15 min)', (await solo.st()).phase === 'play' && sg.ids.length === 1 && sg.o.hard && sg.o.mins === 15 && Math.abs(sg.end - Date.now() - 900000) < 5000);
  ok('solo sees all clues', sg.deal[sid].length === sg.r.cards.length && await solo.ev(n => document.querySelectorAll('.ez-mine .ez-card').length === n, sg.r.cards.length) && await solo.ev(() => document.querySelectorAll('[data-eh]').length === 3));
  ok('solo sync: clues and hold buttons fit on one screen', await solo.ev(() => { const b = document.querySelector('.ez-body').getBoundingClientRect(); return [...document.querySelectorAll('.ez-mine .ez-card, .ez-hold')].every(e => { const r = e.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom + 1; }); }));
  await sleep(1500); await solo.shot('esc_solo_sync');
  for (let k = 0; k < ss.sol.length; k++) {
    for (const x of ss.sol[k]) await solo.page.dispatchEvent(`[data-eh="${x}"]`, 'pointerdown', { pointerId: x + 1 });
    const stepped = await until(async () => { const q = (await solo.st()).g; return q.ph !== 'run' || q.r.step > k; }, 7000);
    for (const x of ss.sol[k]) await solo.page.dispatchEvent(`[data-eh="${x}"]`, 'pointerup', { pointerId: x + 1 }, { timeout: 1500 }).catch(() => {});
    if (!stepped) break; await sleep(250);
  }
  sg = (await solo.st()).g; ok('solo: sync solved with several fingers', sg.ph === 'door' && sg.wrong === 0, `${ss.sol.length} steps`); await nextRoom(solo, 1);
  sg = (await solo.st()).g; ss = await sol(solo);
  ok('solo maze: map and pad fit on one screen', await solo.ev(() => { const b = document.querySelector('.ez-body').getBoundingClientRect(); return [...document.querySelectorAll('.ez-grid, .ez-pad')].every(e => { const r = e.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom; }); }));
  ok('solo maze: map and pad on one phone', await solo.has('[data-em]') && await solo.has('.ez-grid .trap') && await solo.has('.ez-grid .ex') && await solo.has('.ez-grid .me') && sg.r.w === 6);
  await solo.shot('esc_solo_maze');
  for (let i = 1; i < ss.sol.length; i++) { const f = ss.sol[i - 1], t = ss.sol[i]; await solo.click(`[data-em="${t === f - 6 ? 'u' : t === f + 6 ? 'd' : t === f - 1 ? 'l' : 'r'}"]`, 220); }
  sg = (await solo.st()).g; ok('solo maze solved', sg.ph === 'door'); await nextRoom(solo, 2);
  sg = (await solo.st()).g; ss = await sol(solo);
  ok('solo code: every clue card is on screen', await solo.ev(n => document.querySelectorAll('.ez-mine .ez-card').length === n, sg.r.cards.length), sg.r.cards.length + ' cards');
  await solo.shot('esc_solo_code'); await dial(solo, ss.sol); await solo.click('#ezGo', 500); await nextRoom(solo, 3);
  ss = await sol(solo); await solo.shot('esc_solo_cipher'); await dial(solo, ss.sol); await solo.click('#ezGo', 500); await nextRoom(solo, 4);
  ss = await sol(solo); await solo.shot('esc_solo_sym'); for (const x of ss.sol) await solo.click(`[data-ep="${x}"]`, 300);
  sg = (await solo.st()).g; ok('solo wins the hard run', sg.ph === 'win' && sg.log.length === 5 && await solo.has('.ez-end.win')); await sleep(600); await solo.shot('esc_solo_end');

  const errs = await done([...all, solo]);
  ok('no console errors', errs.length === 0);
  console.log(fails ? 'FAIL ' + fails : 'PASS 密室逃脱（平面版 + 规则）'); if (fails) process.exitCode = 1; console.log('ERRORS', JSON.stringify(errs).slice(0, 3000));
})();
