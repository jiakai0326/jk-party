// 👆 房间里和游戏里：手指按着的那一下，刚好别人动作、画面重画，放手有没有反应。node test/t_tap.js [room|game|swap|slide|hold][:old][:游戏+游戏]
// old = 拿 index.html（线上那一版）量，只印数字。名字全部是假的
const path = require('path'), fs = require('fs'), ARG = (process.argv[2] || 'room').split(':'), WHAT = ARG[0], OLD = ARG.includes('old'), KS = (ARG.slice(1).find(x => x !== 'old') || '').split('+').filter(Boolean);
if (OLD) process.env.HTML = path.join(__dirname, '..', 'index.html');
const { boot, client, sleep, done } = require('./lib');
const T0 = Date.now(); let bad = 0; const out = [], put = s => { out.push(s); console.log(s); }, say = (t, ok, x = '') => { if (!ok && !OLD) bad++; put((ok ? 'ok   ' : OLD ? 'old-no ' : 'FAIL ') + t + (ok ? '' : ' ' + JSON.stringify(x))); };
const note = () => { if (process.env.GITHUB_ACTIONS) try { fs.writeFileSync('/proc/' + process.ppid + '/fd/1', '::notice title=TAP ' + process.argv.slice(2).join(' ') + '::' + out.join('\n').replace(/%/g, '%25').replace(/\r?\n/g, '%0A').slice(0, 60000) + '\n'); } catch {} };
const lim = (p, ms) => Promise.race([p, sleep(ms)]);
(async () => {
  await boot({ lat: 5 });
  const H = await client('房主'), code = (await H.st()).code, A = await client('阿一', { room: code }), B = await client('阿二', { room: code }); await sleep(900); const all = [H, A, B];
  for (const c of all) {
    c.cdp = await c.page.context().newCDPSession(c.page); c.p = s => c.ev(s => window.__party.x(s), s);
    await c.ev(() => { window.__c = []; const f = e => { let t = e.target; while (t && t !== document && !t.onclick) t = t.parentElement; if (t && t !== document && t.onclick) window.__c.push(t.id || JSON.stringify(t.dataset)); }; addEventListener('click', f, true); });
  }
  // 按着 sel，60 毫秒后别人做事，一共按 hold 毫秒才放。kept = 放手时那一格还是同一个；did = 放手真的按到「同一个」按钮
  const press = async (c, sel, change, how, hold = 200) => {
    const p = await c.ev(s => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return null; e.scrollIntoView({ block: 'center' }); window.__e = e; window.__k = e.id || JSON.stringify(e.dataset); window.__c.length = 0; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); return h && e.contains(h) ? [x, y] : null; }, sel); if (!p) return null;
    if (how === '手指') await c.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] }); else { await c.page.mouse.move(...p); await c.page.mouse.down(); }
    const t = Date.now(); await sleep(50); await lim(change(), 900); await sleep(Math.max(60, hold - (Date.now() - t))); const kept = await c.ev(() => window.__e.isConnected);
    if (how === '手指') await c.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await c.page.mouse.up();
    await sleep(120); let did = false; for (let i = 0; i < 16 && !(did = await c.ev(() => window.__c.includes(window.__k))); i++) await sleep(60); return { kept, did }; // 机器慢的时候 click 会晚一点到：等它最多 1 秒，没来才算没按到
  };
  const fin = async () => { put('BAD ' + bad); put('ERRORS ' + JSON.stringify(await done(all))); note(); process.exit(0); };

  if (WHAT === 'room') {
    const N = 8, L = f => H.p('window.__party.lobby.' + f);
    const run = async (t, c, sel, before, change, after) => { for (const how of ['手指', '滑鼠']) { let k = 0, d = 0, n = 0; for (let i = 0; i < N; i++) { if ((await H.st()).phase === 'play') { await H.p('window.__party.lobby.toLobby()'); await sleep(400); } await before(i); await sleep(160); const r = await press(c, sel, () => change(i), how); if (!r) { put('   没有找到 ' + sel); continue; } n++; if (r.kept) k++; if (r.did) d++; if (after) await after(i); await sleep(120); } put(`INFO ${t}（${how}）：放手时那一格还在 ${k}/${n}，按到 ${d}/${n}`); say(`${t}（${how}）每次都按得到`, n === N && k === n && d === n, [k, d, n]); } };
    await H.p("window.__party.lobby.pickGame('quiz')"); await sleep(300);
    const lobbyOn = async () => { await H.p("window.__party.lobby.rdyCancel()"); await sleep(120); await H.p("window.__party.lobby.ready()"); await A.page.waitForSelector('#rdyOk', { timeout: 5000 }); };
    await run('准备单 · 访客按「准备好」，另一个人同时准备好', A, '#rdyOk', lobbyOn, () => B.p('window.__party.lobby.rdyOk()'));
    await run('准备单 · 房主按「直接开始」，有人同时准备好', H, '#rdyGo', lobbyOn, () => B.p('window.__party.lobby.rdyOk()'), async () => { await H.p('window.__party.lobby.toLobby()'); await sleep(350); });
    await H.p('window.__party.lobby.rdyCancel()'); await sleep(300);
    const other = i => B.p('window.__party.lobby.preRdy()');
    await run('房间 · 访客按「准备」，另一个人同时按', A, '#rmRdy', async () => {}, other);
    await run('房间 · 房主按「开始」，有人同时准备', H, '#start', async () => { await H.p('window.__party.lobby.rdyCancel()'); await sleep(150); }, other, async () => { await H.p('window.__party.lobby.rdyCancel()'); await sleep(150); });
    await H.p('window.__party.lobby.rdyCancel()'); await sleep(200);
    await run('菜单 · 房主按「换游戏」，有人同时改名单', H, '#mSwitch', async () => { await H.p("(rmPick(false), ui.menu = true, render('ov'))"); }, i => H.p(i % 2 ? "window.__party.save(st => { st.players = st.players.filter(p => !p.bot && !String(p.id).startsWith('bot')); })" : 'window.__party.lobby.bot()'), async () => { await H.p("(rmPick(false), ui.menu = false, render('ov'))"); });
    await H.p("window.__party.save(st => { st.players = st.players.filter(p => !p.bot && !String(p.id).startsWith('bot')); })"); await sleep(300);
    await run('菜单 · 房主按「请出去」，有人同时进来', H, '[data-mk]', async () => { await H.ev(() => { window.confirm = () => false; }); await H.p("(ui.menu = true, render('ov'))"); }, i => H.p(i % 2 ? "window.__party.save(st => { st.players = st.players.filter(p => !p.bot && !String(p.id).startsWith('bot')); })" : 'window.__party.lobby.bot()'), async () => { await H.p("(ui.menu = false, render('ov'))"); });
    await H.p("window.__party.save(st => { st.players = st.players.filter(p => !p.bot && !String(p.id).startsWith('bot')); })"); await sleep(300);
    await run('选游戏 · 房主按一个游戏，有人同时准备', H, '#allTiles [data-game=hook]', async () => { await H.p("(ui.gs = null, rmPick(true), render(true))"); }, other, async () => { await H.p("(ui.gs = null, render('ov'))"); });
    await run('游戏设定 · 房主按一个选项，有人同时准备', H, '#gsBox [data-opt]', async () => { await H.p("(ui.gs = 'hook', ui.gsMore = true, render('ov'))"); }, other);
    await H.p("(ui.gs = null, rmPick(false), render(true))");
    await fin();
  }

  if (WHAT === 'hold') { // 用手指真的点一下：每一颗「按一下」的按钮都要有 click（以前写了 nohold 的在手机上按了没反应）
    const keys = KS.length ? KS : 'uno big2 draw defuse code escape ndg liar quiz rps'.split(' ');
    for (const k of keys) { await H.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); await H.ev(() => window.__party.lobby.start()); await sleep(2600); let n = 0, d = 0; const no = [];
      for (const c of all) for (let i = 0; i < 6; i++) { // 每次重找：按了画面会换
        const s = await c.ev(i => { const L = [...document.querySelectorAll('#app .nohold')].filter(e => e.onclick && !e.onpointerdown && !e.disabled && e.getClientRects().length); document.querySelectorAll('[data-zz]').forEach(e => e.removeAttribute('data-zz')); const e = L[(i * 3) % Math.max(1, L.length)]; if (!e) return ''; e.setAttribute('data-zz', 1); return e.outerHTML.slice(0, 70); }, i); if (!s) break; const r = await press(c, '[data-zz]', async () => {}, '手指', 90); if (!r) continue; n++; if (r.did) d++; else no.push(s); }
      if (n) { put(`INFO ${k}：手指点「按一下」的按钮，有反应 ${d}/${n}`); say(`${k} · 手指点得到`, n > 0 && d === n, no.slice(0, 2)); } else put(`INFO ${k}：现在没有这种按钮`); await H.ev(() => window.__party.lobby.toLobby()); await sleep(450); }
    await fin();
  }

  if (WHAT === 'slide') { // 飞船危机的拉杆：拉到一半，别人做对了一个指令，画面更新，放手有没有算
    const R = { 手指: [0, 0], 滑鼠: [0, 0] }; for (const c of all) c.id = await c.p('me.id');
    for (let i = 0; i < 24 && R.手指[1] + R.滑鼠[1] < 16; i++) { const how = i % 2 ? '滑鼠' : '手指';
      await H.p("window.__party.lobby.pickGame('crew')"); await sleep(200); await H.p("window.__party.lobby.opt('crew', 'mode', 'free')"); /* 第 1 关没有拉杆，自由模式才有 */ await sleep(250); await H.p('window.__party.lobby.start()'); await sleep(2700);
      for (const c of all) { const q = await c.ev(() => { const e = document.querySelector('#app [data-cws]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { cid: e.dataset.cws, x: r.x, y: r.y + r.height / 2, w: r.width }; }); if (!q) continue;
        const o = await H.ev(([id, cid]) => { const g = window.__party.state().g, L = Object.values(g.ord).filter(o => o && o.cid !== cid && g.ctl[o.cid].own !== id)[0]; return L ? { cid: L.cid, val: L.val, own: g.ctl[L.cid].own } : null; }, [c.id, q.cid]), him = o && all.find(x => x.id === o.own); if (!him) continue;
        const at = k => [q.x + 12 + (q.w - 24) * k, q.y], T = (type, p) => c.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] }), mv = p => (how === '手指' ? T('touchMove', p) : c.page.mouse.move(...p));
        const g0 = (await H.st()).g, t0 = Date.now(); if (how === '手指') await T('touchStart', at(0)); else { await c.page.mouse.move(...at(0)); await c.page.mouse.down(); } await mv(at(.2)); await sleep(60); await lim(him.p(`cwAct('${o.cid}', ${o.val})`), 800); await sleep(160); for (const k of [.4, .6, .75]) { await mv(at(k)); await sleep(50); } if (how === '手指') await T('touchEnd'); else await c.page.mouse.up(); const ms = Date.now() - t0; await sleep(700); const g1 = (await H.st()).g;
        if (ms > 1400 || g1.ph !== 'run' || g1.t0 !== g0.t0) { put(`INFO 不算这次（${how}）：按了 ${ms} 毫秒，${g1.ph}`); continue; } // 按着超过 1.5 秒本来就会更新；这局刚好输了也不算
        R[how][1]++; if (g1.vals[q.cid] === 3) R[how][0]++; else put(`INFO 没算（${how}）：按了 ${ms} 毫秒，值 ${g1.vals[q.cid]}，命 ${g0.lives} → ${g1.lives}`); }
      await H.p('window.__party.lobby.toLobby()'); await sleep(450); }
    for (const how in R) { put(`INFO 拉杆拉到一半别人做对了（${how}）：放手有算 ${R[how][0]}/${R[how][1]}`); say(`拉杆（${how}）每次都算`, R[how][1] > 1 && R[how][0] === R[how][1], R[how]); }
    await fin();
  }

  if (WHAT === 'swap') { // 抢答：同一题 = 按得到、放手后补上；换了题 = 马上换，这一下不可以算去下一题；按着不放也会更新
    const start = async () => { if ((await H.st()).phase === 'play') { await H.p('window.__party.lobby.toLobby()'); await sleep(400); } await H.p("window.__party.lobby.pickGame('quiz')"); await sleep(250); await H.p('window.__party.lobby.start()'); await A.page.waitForSelector('[data-qo="1"]'); await sleep(700); };
    const ans = (c, i) => c.ev(i => document.querySelector(`[data-qo="${i}"]`).click(), i), N = 5; let kept = 0, did = 0, saved = 0, fresh = 0, moved = 0, wrong = 0, gone = 0;
    for (let i = 0; i < N; i++) for (const how of ['手指', '滑鼠']) { await start(); const r = await press(A, '[data-qo="1"]', () => ans(B, 2), how); await sleep(400); if (r.kept) kept++; if (r.did) did++; const s = await H.st(); if (s.g.ans[await A.p('me.id')] && s.g.ans[await A.p('me.id')].i === 1) saved++; if (/2\/3 答了/.test(await A.ev(() => document.querySelector('#app').innerText))) fresh++; }
    put(`INFO 抢答 · 别人同时答：那一格还在 ${kept}/${N * 2}，按到 ${did}/${N * 2}，答案真的存进去 ${saved}/${N * 2}，放手后画面是新的 ${fresh}/${N * 2}`); say('抢答 · 别人同时答，我按的也算，画面有补上', kept === N * 2 && did === N * 2 && saved === N * 2 && fresh === N * 2, [kept, did, saved, fresh]);
    for (let i = 0; i < N; i++) { await start(); const r = await press(A, '[data-qo="1"]', () => H.ev(() => window.__party.save(st => { const g = st.g; g.round += 1; g.qi = g.q[g.round]; g.ans = {}; })), '滑鼠'); await sleep(400); if (!r.kept) moved++; if (r.did) wrong++; if ((await H.st()).g.ans[await A.p('me.id')]) gone++; }
    put(`INFO 按着的时候换了题：马上换 ${moved}/${N}，按到旧的 ${wrong}/${N}，算去下一题 ${gone}/${N}`); say('按着的时候换了题：马上换，不会算去下一题', moved === N && !wrong && !gone, [moved, wrong, gone]);
    await start(); const p = await A.ev(() => { const r = document.querySelector('[data-qo="1"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await A.page.mouse.move(...p); await A.page.mouse.down(); await ans(B, 2); await sleep(700); const has = () => A.ev(() => /1\/3 答了/.test(document.querySelector('#app').innerText)), early = await has(); await sleep(1300); const late = await has(); await A.page.mouse.move(5, 5); await A.page.mouse.up(); say('一直按着：1.5 秒后照样更新', (OLD || !early) && late, [early, late]);
    await start(); await A.page.mouse.move(...p); await A.page.mouse.down(); await ans(B, 2); await sleep(150); await A.page.mouse.move(5, 5); await A.page.mouse.up(); await sleep(600); say('按了又滑开：画面照样补上，没有算答', (await has()) && !(await H.st()).g.ans[await A.p('me.id')]);
    await fin();
  }

  if (WHAT === 'game') { // 每个「按一下」的游戏：我按着的时候，别人也按了他自己的
    const CK = 'escape quiz wyr spy liar code blind same wave big2 fart cham imp just insider whoami spyf likely tod quip fib gartic hoo maid gomoku c4 memory numbomb rps cross dixit split seven wheel uno ladder charades truth2 emoji guessnum kill defuse burger bomb draw count mind ndg banluck avalon wolf'.split(' '), keys = KS.length ? KS : CK, T = [];
    const pickable = () => { const no = /Again|Lobby|rotBtn|menuBtn|micBtn|emoBtn|wEnd|wTake|micChip/; return [...document.querySelectorAll('#app [id], #app [data-nothing], #app button, #app *')].filter((e, i, a) => a.indexOf(e) === i && e.onclick && !e.disabled && !no.test(e.id) && !e.closest('.top') && e.getClientRects().length); };
    for (const k of keys) { if (Date.now() - T0 > 460000) { put('时间到，没量 ' + keys.slice(keys.indexOf(k)).join(' ')); break; }
      const row = { k, n: 0, kept: 0, did: 0, chg: 0 }; await H.ev(k => window.__party.lobby.pickGame(k), k); await sleep(200); await H.ev(() => window.__party.lobby.start()); await sleep(1100);
      for (let i = 0; i < 5; i++) { for (const [me, him] of [[A, B], [B, H], [H, A]]) {
        if (row.n >= 6 || (i > 1 && !row.n)) continue; const tag = await me.ev(`(() => { const L = (${pickable})(); document.querySelectorAll('[data-zz]').forEach(e => e.removeAttribute('data-zz')); const e = L[L.length - 1]; if (!e) return 0; e.setAttribute('data-zz', 1); return e.outerHTML.slice(0, 80); })()`); if (!tag) continue;
        const v0 = await me.ev(() => document.querySelector('#app').innerHTML.length + document.querySelector('#app').innerText);
        const r = await press(me, '[data-zz]', () => him.ev(`(() => { const L = (${pickable})(); const e = L[Math.floor(Math.random() * L.length)]; if (e) e.click(); })()`), i % 2 ? '滑鼠' : '手指', 230); if (!r) continue; row.n++; if (r.kept) row.kept++; if (r.did) row.did++;
        if (!r.kept || !r.did) row.eg = tag; } await sleep(250); }
      T.push(row); if (row.n && (row.kept < row.n || row.did < row.n)) put(`INFO ${k}：还在 ${row.kept}/${row.n}，按到 ${row.did}/${row.n}  ${row.eg}`);
      await H.ev(() => window.__party.lobby.toLobby()); await sleep(400);
    }
    put('INFO 有按钮的游戏 ' + T.filter(r => r.n).length + ' 个；没事的 ' + T.filter(r => r.n && r.kept === r.n && r.did === r.n).map(r => r.k).join(' ') + '；没有 onclick 按钮的 ' + T.filter(r => !r.n).map(r => r.k).join(' '));
    put('INFO 合计 还在 ' + T.reduce((a, r) => a + r.kept, 0) + '/' + T.reduce((a, r) => a + r.n, 0) + '，按到 ' + T.reduce((a, r) => a + r.did, 0));
    await fin();
  }
})().catch(e => { console.log('CRASH', e.stack); put('FAIL crash ' + e.message); note(); process.exit(1); });
