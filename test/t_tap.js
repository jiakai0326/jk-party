// 👆 房间里和游戏里：手指按着的那一下，刚好别人动作、画面重画，放手有没有反应。node test/t_tap.js [room|game|swap|slide|hold|mic|grab][:old][:游戏+游戏]（slide 后面的数字 = 量几次+放慢几倍）
// old = 拿 index.html（线上那一版）量，只印数字。名字全部是假的
const path = require('path'), fs = require('fs'), ARG = (process.argv[2] || 'room').split(':'), WHAT = ARG[0], OLD = ARG.includes('old'), KS = (ARG.slice(1).find(x => x !== 'old') || '').split('+').filter(Boolean);
if (OLD) process.env.HTML = path.join(__dirname, '..', 'index.html');
const { boot, client, sleep, done } = require('./lib');
const T0 = Date.now(); let bad = 0; const out = [], put = s => { out.push(s); console.log(s); }, say = (t, ok, x = '') => { if (!ok && !OLD) bad++; put((ok ? 'ok   ' : OLD ? 'old-no ' : 'FAIL ') + t + (ok ? '' : ' ' + JSON.stringify(x))); };
const note = () => { if (process.env.GITHUB_ACTIONS) try { fs.writeFileSync('/proc/' + process.ppid + '/fd/1', '::notice title=TAP ' + process.argv.slice(2).join(' ') + '::' + out.join('\n').replace(/%/g, '%25').replace(/\r?\n/g, '%0A').slice(0, 60000) + '\n'); } catch {} };
const lim = (p, ms) => Promise.race([p, sleep(ms)]);
(async () => {
  const MIC = WHAT === 'mic', po = MIC ? { perm: ['microphone'] } : {}; await boot({ lat: 5, ...(MIC ? { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } : {}) });
  const H = await client('房主', po), code = (await H.st()).code, A = await client('阿一', { ...po, room: code }), B = await client('阿二', { ...po, room: code }); await sleep(900); const all = [H, A, B];
  for (const c of all) {
    c.cdp = await c.page.context().newCDPSession(c.page); c.p = s => c.ev(s => window.__party.x(s), s);
    await c.ev(() => { window.__c = []; const f = e => { let t = e.target; while (t && t !== document && !t.onclick) t = t.parentElement; if (t && t !== document && t.onclick) window.__c.push(t.id || JSON.stringify(t.dataset)); }; addEventListener('click', f, true);
      window.__tl = []; for (const k of ['touchstart', 'touchend', 'touchcancel', 'pointerdown', 'pointerup', 'pointercancel', 'click']) addEventListener(k, e => { if (k === 'pointerdown') { let t = e.target; while (t && t !== document && !t.onclick) t = t.parentElement; if (t && t !== document && (t.id || JSON.stringify(t.dataset)) === window.__k) window.__e = t; } /* 量好到按下去之间刚好重画了一次：手指真的按着的是新的那一颗，要看它有没有被换掉 */ const r = window.__e && window.__e.isConnected ? window.__e.getBoundingClientRect() : null; window.__tl.push([Math.round(performance.now()), k, e.target.id || e.target.className || e.target.tagName, r ? 'y=' + Math.round(r.y + r.height / 2) : '按钮不在了', window.__e && e.target.nodeType === 1 && window.__e.contains(e.target) ? '在按钮上' : '不在按钮上']); }, { capture: true, passive: true }); }); // 没按到的时候看得到是哪一种：按钮换掉、还在动、还是测试的机器慢
  }
  // 按着 sel，60 毫秒后别人做事，一共按 hold 毫秒才放。kept = 放手时那一格还是同一个；did = 放手真的按到「同一个」按钮
  const press = async (c, sel, change, how, hold = 200) => {
    // 单滑上来要 0.22 秒：还在动的时候量位置，手指按下去按钮已经走了，会按到旁边那颗（12-27 量到：量的时候 y=256，按的时候 237，放的时候 226，按到「邀请」）。人不会在那 0.2 秒里按到，所以等它停了才量
    if (typeof sel === 'string') for (let i = 0; i < 30 && (await c.ev(s => { const e = document.querySelector(s), h = e && e.closest('.sheet'); return !!h && h.getAnimations().some(a => a.playState === 'running'); }, sel)); i++) await sleep(20);
    const p = await c.ev(s => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return null; e.scrollIntoView({ block: 'center' }); window.__e = e; window.__k = e.id || JSON.stringify(e.dataset); window.__c.length = 0; window.__tl.length = 0; const r = e.getBoundingClientRect(), mv = (e.closest('.sheet') || e).getAnimations().filter(a => a.playState === 'running').map(a => (a.animationName || '?') + ' ' + Math.round(a.currentTime) + '/' + Math.round(a.effect.getComputedTiming().duration)).join(); window.__tl.push([Math.round(performance.now()), '量位置', 'y=' + Math.round(r.y + r.height / 2), mv || '没有在动']); const x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); return h && e.contains(h) ? [x, y] : null; }, sel); if (!p) return null;
    if (how === '手指') await c.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] }); else { await c.page.mouse.move(...p); await c.page.mouse.down(); }
    const t = Date.now(); await sleep(50); await lim(change(), 900); await sleep(Math.max(60, hold - (Date.now() - t))); const kept = await c.ev(() => window.__e.isConnected);
    if (how === '手指') await c.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await c.page.mouse.up();
    await sleep(120); let did = false; for (let i = 0; i < 16 && !(did = await c.ev(() => window.__c.includes(window.__k))); i++) await sleep(60); if (!did || !kept) put(`INFO 没按到（${how}，${typeof sel === 'string' ? sel : ''}）：${await c.ev(() => window.__tl.map(x => [x[0] - window.__tl[0][0], ...x.slice(1)].join(' ')).join(' | '))}`); return { kept, did }; // 机器慢的时候 click 会晚一点到：等它最多 1 秒，没来才算没按到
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

  if (MIC) { // 开麦单（谁开着麦）：阿一按着里面的东西，阿二刚好开 / 关麦，单要重画。房主一直开着麦
    const N = 6, tog = c => c.ev(() => document.getElementById('micBtn').click()), T = (type, p) => A.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] }), wait = async (f, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(25); } return false; };
    const hid = await H.p('me.id'), bid = await B.p('me.id'), bOn = () => A.p(`!!(MV.pres['${bid}'] || {}).mic`), chg = [0, 0], flip = async () => { await A.p('(window.__h0 = micSheetHTML(), 1)'); await tog(B); chg[1]++; if (await wait(() => A.p('window.__h0 !== micSheetHTML()'), 800)) chg[0]++; }, open = async () => { await A.p('(MV.sheet || micSheet(), 1)'); await sleep(120); }, fresh = () => A.p('!MV.sheet || (MV.shH === micSheetHTML() ? 1 : 0)');
    await A.page.touchscreen.tap(8, 740); await tog(H); await wait(() => A.p(`!!(MV.pres['${hid}'] || {}).mic`)); await sleep(1500); await open();
    await A.ev(() => { window.__ev = []; for (const k of ['pointerdown', 'pointerup', 'pointercancel', 'touchcancel', 'contextmenu', 'input', 'change']) addEventListener(k, e => window.__ev.push(k + (e.target.type === 'range' ? e.target.value : '')), true); window.__sw = 0; new MutationObserver(() => window.__sw++).observe(document.getElementById('micShBox'), { childList: true }); }); await sleep(6000); put(`INFO 房主一直开着麦、一直有声，单重画 ${await A.ev(() => window.__sw)} 次（6 秒）`);
    const vol = id => A.p(`JSON.stringify(MV.vol['${id}'] || {})`).then(JSON.parse), run = async (t, sel, before, ok) => { for (const how of ['手指', '滑鼠']) { let n = 0, kept = 0, did = 0, late = 0; const eg = []; for (let i = 0; i < N; i++) { await open(); await A.p('MV.sheet.contains(document.activeElement) && document.activeElement.blur()'); await sleep(350); const b = await before(), r = await press(A, sel, flip, how, 260); if (!r) { put('   没有找到 ' + sel); continue; } n++; if (r.kept) kept++; const o = await wait(() => ok(b), 900); if (o) did++; else eg.push([i, await A.p(`JSON.stringify(MV.vol)`)]); if (await wait(fresh, 700)) late++; await sleep(400); }
      put(`INFO ${t}（${how}）：放手时那一格还在 ${kept}/${n}，有反应 ${did}/${n}，之后单是新的 ${late}/${n}`); say(`${t}（${how}）每次都按得到`, n === N && kept === n && did === n && late === n, [kept, did, late, n, eg.slice(0, 2)]); } };
    await run('开麦单 · 静音房主', `[data-mm="${hid}"]`, async () => [(await vol(hid)).m || 0, (await vol(bid)).m || 0], async b => ((await vol(hid)).m || 0) !== b[0] && ((await vol(bid)).m || 0) === b[1]);
    await run('开麦单 · 换路线', '#micSh [data-mf]', () => A.p(`MV.force['${hid}'] || 0`), async b => (await A.p(`MV.force['${hid}'] || 0`)) !== b);
    await run('开麦单 · 关掉', '#micSh [data-mx]', async () => 0, async () => !(await A.p('!!MV.sheet')));
    if ((await vol(hid)).m) { await open(); await A.p(`(MV.vol['${hid}'].m = 0, micVolSet('${hid}'), 1)`); }
    for (const how of ['手指', '滑鼠']) for (const slow of [0, 1]) { let n = 0, kept = 0, did = 0, late = 0; const eg = []; for (let i = 0; i < 4; i++) { // 拉音量：拉到一半别人开关麦；slow = 慢慢拉，拉超过 1.5 秒
      await open(); await A.p('MV.sheet.contains(document.activeElement) && document.activeElement.blur()'); await sleep(350); const to = i % 2 ? 0.3 : 0.8, q = await A.ev(id => { const e = window.__e = document.querySelector(`[data-mvv="${id}"]`); if (!e) return null; const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const s = getComputedStyle(e), pl = parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth); return h === e ? { x: r.x + pl, y: r.y + r.height / 2, w: r.width - 2 * pl } : null; }, hid); if (!q) { put('   没有音量条'); continue; } n++;
      const at = k => [q.x + 8 + (q.w - 16) * k, q.y], mv = k => how === '手指' ? T('touchMove', at(k)) : A.page.mouse.move(...at(k)); await A.ev(() => { window.__ev = []; }); if (how === '手指') await T('touchStart', at(.1)); else { await A.page.mouse.move(...at(.1)); await A.page.mouse.down(); } await mv(.5); await sleep(50); await flip(); for (const k of [.6, .4, .2, .5]) { await mv(k); await sleep(slow ? 450 : 40); } await mv(to); await sleep(60); const k = await A.ev(() => window.__e.isConnected); if (how === '手指') await T('touchEnd'); else await A.page.mouse.up(); await sleep(300); const v = (await vol(hid)).v; if (k) kept++; if (Math.abs(v - to) < 0.08) did++; else eg.push([to, v, await A.ev(() => window.__ev.join(' '))]); if (await wait(fresh, 1600)) late++; await sleep(300); }
      const t = `开麦单 · ${slow ? '慢慢' : ''}拉音量`; put(`INFO ${t}（${how}）：放手时那一条还在 ${kept}/${n}，音量对 ${did}/${n}，之后单是新的 ${late}/${n}`); say(`${t}（${how}）每次都算`, n === 4 && did === n && late === n, [kept, did, late, n, eg]); }
    put(`INFO 阿二开关麦 ${chg[1]} 次，单的内容真的要变 ${chg[0]} 次`); say('按着的时候单的内容真的有变', chg[0] > chg[1] * 0.9, chg);
    await open(); for (let i = 0; i < 3; i++) await flip(); say('没有按着：单照样马上换', await wait(fresh, 400)); await A.p('micSheetX()');
    await fin();
  }

  if (WHAT === 'grab') { // 拉杆 / 音量条：手指按在圆点上、按在旁边再拉，有没有跟着走。同一条、同一个手指，只换 touch-action（没写 = 现在 app 的样子）
    const T = (type, p) => A.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] }), CSS = { 没写: 'manipulation', 横着拉: 'pan-y', 全部: 'none' }, BOX = { 飞船拉杆: '<div class="cw-sl">@</div>', 音量: '<div class="mic-row">@</div>', 猜数: '<div>@</div>' }, res = {};
    for (const b in BOX) for (const s in CSS) { const row = []; for (const [nm, V, st, to, dy, px, wt] of [['按圆点', 2, 2, 4, 0], ['按圆点左边', 4, 0, 3, 0], ['按圆点右边', 0, 4, 1, 0], ['按旁边、歪一点', 4, 0, 3, 8], ['点一下', 4, 1, 1, 0], ['按着 0.8 秒不动再拉', 2, 2, 4, 0, 0, 800], ['按在条外面的框、圆点在另一边', 4, 0, 3, 0, -13], ['点「0」的正上方', 4, 0, 0, 0, -13]]) { let ok = 0, can = 0; for (let i = 0; i < 3; i++) {
      const q = await A.ev(([h, css, V, cls]) => { document.getElementById('zzb')?.remove(); const d = document.createElement('div'); d.id = 'zzb'; d.style.cssText = 'position:fixed;left:40px;top:300px;width:220px;z-index:99999;background:#222'; d.innerHTML = h.replace('@', `<input type="range" min="0" max="4" step="1" value="${V}" class="${cls}">`); document.body.appendChild(d); const e = d.querySelector('input'); if (css) e.style.touchAction = css; window.__z = { chg: 0, can: 0, ta: getComputedStyle(e).touchAction }; e.addEventListener('change', () => window.__z.chg++); d.addEventListener('pointercancel', () => window.__z.can++); const r = e.getBoundingClientRect(), s = getComputedStyle(e), pl = parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth); return { x: r.x + pl + 8, w: r.width - 2 * pl - 16, y: r.y + r.height / 2 }; }, [BOX[b], CSS[s], V, b === '猜数' ? 'wv-range' : '']);
      const at = (v, y = 0) => [q.x + q.w * v / 4, q.y + y]; const p0 = at(st); if (px) p0[0] += px; await T('touchStart', p0); await sleep(wt || 30); if (st !== to) for (const k of [.3, .6, .85, 1]) { await T('touchMove', at(st + (to - st) * k, dy * k)); await sleep(30); } await T('touchEnd'); await sleep(160); const z = await A.ev(() => ({ ...window.__z, v: +document.querySelector('#zzb input').value })); if (z.v === to && z.chg) ok++; if (z.can) can++; } row.push(`${nm} ${ok}/3${can ? `（被当作滑画面 ${can}）` : ''}`); if (s === '没写' && !px) say(`${b} · ${nm}：跟着手指走`, ok === 3, [ok, can]); } put(`INFO ${b} · ${s}：${row.join('，')}`); }
    await A.ev(() => document.getElementById('zzb').remove()); await fin();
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
    const R = { 手指: [0, 0], 滑鼠: [0, 0] }, MAX = +KS[0] || 16, SLOW = +KS[1] || 0, BREAK = +KS[2] || 0 /* 1 = 故意关掉「按着不换」，要红才对 */, move = []; for (const c of all) { c.id = await c.p('me.id'); if (SLOW) await c.cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
      await c.ev(() => { window.__sl = []; for (const k of ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'input', 'change']) addEventListener(k, e => { const t = e.target, r = t.getBoundingClientRect ? t.getBoundingClientRect() : {}; window.__sl.push([Date.now(), k, (t.dataset && t.dataset.cws) || t.className || t.tagName, t.value, Math.round(r.y)]); }, { capture: true, passive: true }); }); }
    for (let i = 0; i < MAX * 1.5 && R.手指[1] + R.滑鼠[1] < MAX && Date.now() - T0 < 470000; i++) { const how = i % 2 ? '滑鼠' : '手指';
      await H.p("window.__party.lobby.pickGame('crew')"); await sleep(200); await H.p("window.__party.lobby.opt('crew', 'mode', 'free')"); /* 第 1 关没有拉杆，自由模式才有 */ await sleep(250); await H.p('window.__party.lobby.start()'); await sleep(2700);
      for (const c of all) { const q = await c.ev(() => { const e = document.querySelector('#app [data-cws]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), s = getComputedStyle(e), pl = parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth); return { cid: e.dataset.cws, v: +e.value, x: r.x + pl, y: r.y + r.height / 2, w: r.width - 2 * pl }; }); if (!q) continue;
        const o = await H.ev(([id, cid]) => { const g = window.__party.state().g, L = Object.values(g.ord).filter(o => o && o.cid !== cid && g.ctl[o.cid].own !== id)[0]; return L ? { cid: L.cid, val: L.val, own: g.ctl[L.cid].own } : null; }, [c.id, q.cid]), him = o && all.find(x => x.id === o.own); if (!him) continue;
        const to = q.v >= 2 ? 0 : 4, at = k => [q.x + 8 + (q.w - 16) * (q.v + (to - q.v) * k) / 4, q.y] /* 手指按在圆点上，拉到另一边。以前一律按在框的最左边：圆点不在 0 的时候那里不是条，按了本来就不会动，偶尔红就是这样来的 */, T = (type, p) => c.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] }), mv = p => (how === '手指' ? T('touchMove', p) : c.page.mouse.move(...p));
        const g0 = (await H.st()).g, t0 = Date.now(); await c.ev(() => { window.__sl.length = 0; }); const y0 = await c.ev(id => { const r = document.querySelector(`[data-cws="${id}"]`).getBoundingClientRect(); return r.y + r.height / 2; }, q.cid); if (Math.abs(y0 - q.y) > 2) move.push(Math.round(y0 - q.y)); if (how === '手指') await T('touchStart', at(0)); else { await c.page.mouse.move(...at(0)); await c.page.mouse.down(); } await mv(at(.3)); await sleep(60); if (BREAK) await c.p('(shHeld = false, 1)'); await lim(him.p(`cwAct('${o.cid}', ${o.val})`), 800); await sleep(160); for (const k of [.5, .8, 1]) { await mv(at(k)); await sleep(50); } if (how === '手指') await T('touchEnd'); else await c.page.mouse.up(); const ms = Date.now() - t0; await sleep(700); const g1 = (await H.st()).g;
        if (ms > 1400 || g1.ph !== 'run' || g1.t0 !== g0.t0) { put(`INFO 不算这次（${how}）：按了 ${ms} 毫秒，${g1.ph}`); continue; } // 按着超过 1.5 秒本来就会更新；这局刚好输了也不算
        R[how][1]++; if (g1.vals[q.cid] === to) R[how][0]++; else put(`INFO 没算（${how}）：要 ${to}，按了 ${ms} 毫秒，值 ${g0.vals[q.cid]} → ${g1.vals[q.cid]}，命 ${g0.lives} → ${g1.lives}，量的时候 y=${Math.round(q.y)}，按下去前 y=${Math.round(y0)}，手机上：${(await c.ev(() => window.__sl)).map(e => (e[0] - t0) + ' ' + e.slice(1).join(' ')).join(' | ')}，还没回 ${await c.p('cw.pend.length')}，我这边 ${await c.p(`cw.my['${q.cid}']`)}`); }
      await H.p('window.__party.lobby.toLobby()'); await sleep(450); }
    put(`INFO 量好位置到按下去之间，拉杆自己移动了 ${move.length} 次：${move.join(' ')}`);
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
    const pickable = () => { const no = /Again|Lobby|rotBtn|menuBtn|micBtn|emoBtn|fbBtn|wEnd|wTake|micChip/; return [...document.querySelectorAll('#app [id], #app [data-nothing], #app button, #app *')].filter((e, i, a) => a.indexOf(e) === i && e.onclick && !e.disabled && !no.test(e.id) && !e.closest('.top') && e.getClientRects().length); };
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
