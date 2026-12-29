// 🔐 密室逃脱 3D（只在 GitHub 跑）：真的滑、真的点画面里的东西
// t_escape3:a 两个人用 3D 玩完 5 间到赢；b 一个人的气闸舱、重新整理、换房主、时间到、3D 坏掉换平面版；c / d 每间拍图（e3_*.png）；不写 = 全部
const PART = process.argv[2] || 'abcd', { boot, client, sleep, done } = require('./lib'), fs = require('fs'), path = require('path');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch {} await sleep(80); } return false; };
(async () => {
  fs.mkdirSync(path.join(__dirname, '..', 'shots'), { recursive: true }); await boot({ lat: 30 }); const low = () => { window.__ez3Q = 'low'; window.__ez3Wait = 90000; }, hi = () => { window.__ez3Q = 'hi'; window.__ez3Wait = 120000; }, all = [];
  const cl = async (n, o) => { const c = await client(n, o); all.push(c); return c; }, X = (c, s) => c.ev(s => window.__party.x(s), s), G = async c => (await c.st()).g, sol = c => X(c, 'ezSol()'), idOf = c => c.ev(() => window.__party.me.id);
  const start = async (c, ts, mins = 10) => { await c.ev(([ts, m]) => { window.__ezT = ts; window.__party.x('ezForce = window.__ezT'); window.__party.save(st => { st.opts = { ...(st.opts || {}), escape: { mins: m, hard: false } }; }); window.__party.lobby.pickGame('escape'); }, [ts, mins]); await sleep(300); await c.ev(() => window.__party.lobby.start()); };
  const rdy = (c, ri = 0, ms = 90000) => until(() => X(c, `!!(ez3 && ez3.rdy && ez3.rm && ez3.rm.ri === ${ri} && !ez3.vOn && !ez3.bl && document.querySelector('.ez3-cv'))`), ms);
  const hit = async (c, k) => { let p = null; await until(async () => (p = await X(c, `ez3Hit(${JSON.stringify(k)})`)), 15000); return p; };
  const tap = async (c, k, w = 120) => { const p = await hit(c, k); if (!p) { say('找不到 ' + k, false); return; } await c.page.mouse.click(p[0], p[1]); await sleep(w); };
  const lock = async c => { if (await X(c, 'ez3.focus') !== 'lock') { await c.page.click('#ez3Lock'); await until(() => X(c, 'ez3.focus && !ez3.bl')); } };
  const inView = (c, k) => X(c, `(() => { const p = ez3Hit(${JSON.stringify(k)}), f = ez3.fr; return !!p && p[0] > f.x && p[0] < f.x + f.w && p[1] > f.y - 4 && p[1] < f.y + f.h + 4; })()`);
  const read = async c => { // 把自己的线索全部找出来：转过去 → 点纸 → 收好
    let n = 0; for (let k = 0; k < 24; k++) { const st = await X(c, `({ n: ez3.cl.length, got: ez3.cl.filter(q => q.got).length, nx: ez3.cl.findIndex(q => !q.got), rd: ez3.read })`); if (st.nx < 0) return n; if (st.rd != null) { await c.page.click('#ez3Keep'); n++; await sleep(200); continue; } await c.page.click('#ez3Find'); await sleep(300); await until(() => X(c, '!ez3.bl')); } return n; };
  const solve = async (c, C) => { // 用 3D 里的机关解开这一间
    const s = await sol(c), g = await G(c), who = s.op ? C.find(q => q.id === s.op) : c; await lock(who);
    if (s.t === 'code' || s.t === 'cipher') { for (let i = 0; i < s.sol.length; i++) { const v = s.sol[i]; for (let k = 0; k < (v <= 5 ? v : 10 - v); k++) await tap(who, (v <= 5 ? 'up' : 'dn') + i, 60); } say('转轮跟答案一样', (await X(who, 'ez.dial.join()')) === s.sol.join()); await tap(who, 'go', 300); }
    else if (s.t === 'sym') for (const x of s.sol) await tap(who, 'gl' + x, 420);
    else if (s.t === 'maze') for (let i = 1; i < s.sol.length; i++) { await tap(who, 'c' + s.sol[i], 200); await until(async () => (await G(who)).ph !== 'run' || (await G(who)).r.pos === s.sol[i], 4000); }
    else if (s.t === 'wire') { for (let i = 0; i < s.sol.length; i++) if (s.sol[i]) { await tap(who, 'sw' + i, 330); } await tap(who, 'main', 300); }
    return until(async () => (await G(c)).ph !== 'run' || (await G(c)).ri !== g.ri, 6000);
  };
  if (PART.includes('a')) {
    const a = await cl('阿明', { init: low }), b = await cl('小美', { room: (await a.st()).code, init: low }), C = [a, b]; for (const c of C) c.id = await idOf(c); await sleep(500);
    await start(a, ['code', 'sym', 'maze', 'wire', 'cipher']); say('两台都进到 3D', await rdy(a) && await rdy(b)); say('倒数在走', /^\d+:\d\d$/.test(await a.ev(() => document.querySelector('#ezT').textContent)));
    // 滑：手指往右 = 看右边
    const y0 = await X(a, 'ez3.yaw'); await a.page.mouse.move(120, 330); await a.page.mouse.down(); await a.page.mouse.move(260, 330, { steps: 6 }); await a.page.mouse.up(); const y1 = await X(a, 'ez3.yaw'); say('手指往右滑，画面看右边', y1 > y0 + 0.2, `${y0.toFixed(2)} → ${y1.toFixed(2)}`);
    await X(a, 'ez3Turn(ez3, 0)'); await sleep(200);
    // 点墙上的纸
    const i0 = await X(a, `ez3.cl.findIndex((q, i) => { const s = Math.abs(q.at.x); return q.at.z < -2 && s < 2; })`); if (i0 >= 0) { await tap(a, 'clue' + i0, 700); say('点纸：飞到眼前', await X(a, 'ez3.read') === i0); await a.page.mouse.click(195, 300); await sleep(200); say('再点一下：收好', await X(a, `ez3.read == null && ez3.cl[${i0}].got`)); }
    await read(a); await read(b); say('线索全部找到', await X(a, 'ez3.cl.every(q => q.got)') && await X(b, 'ez3.cl.every(q => q.got)')); await lock(a); say('锁旁边看得到自己的线索', await a.ev(n => document.querySelectorAll('.ez3-tray .ez-card').length === n, (await G(a)).deal[a.id].length));
    // 答错、提示
    await lock(b); let g = await G(a), e0 = g.end; const s0 = await sol(a); if (s0.sol.every(v => v === 0)) await tap(b, 'up0'); await tap(b, 'go', 500); g = await G(a); say('开错：扣 20 秒', e0 - g.end === 20000 && g.wrong === 1); await X(b, 'ez.dial.fill(0)');
    e0 = g.end; await b.page.click('#ezHint'); await sleep(200); say('提示要按两次', (await G(a)).rh === 0 && await b.has('#ezHint.arm')); await b.page.click('#ezHint'); await until(async () => (await G(a)).rh === 1); say('提示：扣 45 秒，两台都看到', e0 - (await G(a)).end === 45000 && await until(() => a.has('.ez3-tray .pubc')) && await until(() => b.has('.ez3-tray .pubc')));
    for (let ri = 0; ri < 5; ri++) { // 一间一间
      if (ri) { say(`走进第 ${ri + 1} 间`, await rdy(a, ri, 40000) && await rdy(b, ri, 40000)); await read(a); await read(b); } const t = (await G(a)).r.t; if (t === 'sym' || t === 'maze') { const op = (await sol(a)).op, n = C.find(c => c.id !== op); say(t + '：不是操作的人按不到', await X(n, 'ez3.rm.tg.length') === 0); }
      const ok = await solve(ri % 2 ? b : a, C); g = await G(a); say(`第 ${ri + 1} 间 ${t} 用 3D 解开`, ok && g.log.length === ri + 1, `错 ${g.wrong}`); }
    say('赢了', (await G(a)).ph === 'win' && (await G(a)).wrong === 1); say('门开了才出成绩', await until(() => a.has('.ez-end.win')) && await until(() => b.has('.ez-end.win'))); say('3D 收干净', await X(a, '!ez3') && !(await a.has('.ez3-cv')));
    await start(a, ['sync', 'code', 'sym', 'maze', 'wire']); say('再来一局也是 3D', await rdy(a) && await rdy(b)); // 两个人的气闸舱：真的按住
    await lock(a); await lock(b); const s = await sol(a), P = { [a.id]: a, [b.id]: b }; let step = true; for (let k = 0; k < s.sol.length && step; k++) { const need = s.sol[k], own = {}; for (const x of need) (own[s.own[x]] = own[s.own[x]] || []).push(x); for (const id in own) await P[id].ev(bs => { const cv = document.querySelector('.ez3-cv'); bs.forEach(b => { const p = window.__party.x(`ez3Hit('b${b}')`); cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 50 + b, clientX: p[0], clientY: p[1] })); }); }, own[id]); step = await until(async () => { const q = await G(a); return q.ph !== 'run' || q.r.step > k; }, 9000); for (const id in own) await P[id].ev(bs => bs.forEach(b => window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 50 + b }))), own[id]); await sleep(300); } say('气闸舱：两个人一起按住，门开了', step && (await G(a)).log.length === 1, `错 ${(await G(a)).wrong}`);
  }
  if (PART.includes('b')) {
    const a = await cl('阿明', { init: low }), b = await cl('小美', { room: (await a.st()).code, init: low }); a.id = await idOf(a); b.id = await idOf(b); await sleep(400); await start(a, ['code', 'cipher', 'sym', 'maze', 'sync']); await rdy(a); await rdy(b);
    await read(b); await b.page.reload(); await b.page.waitForSelector('.stage', { timeout: 30000 }).catch(() => {}); say('重新整理：回到同一间 3D', await rdy(b)); say('找过的线索还在', await X(b, 'ez3.cl.length > 0 && ez3.cl.every(q => q.got)'));
    await a.page.close(); all.splice(all.indexOf(a), 1); say('房主走了：小美接手', await until(async () => (await b.st()).hostId === b.id, 40000)); say('画面还是 3D', await rdy(b)); say('看得到谁掉线、按得到重发', await until(() => b.has('.ez3-ui .ez-warn'), 30000) && await b.has('#ezRe')); await b.page.click('#ezRe'); await until(async () => (await G(b)).dn === 1); await sleep(400); await read(b); await b.page.mouse.move(5, 5); const ok = await solve(b, [b]); say('接手的人解得开、门会开', ok); say('走进下一间', await rdy(b, 1, 40000));
    // WebGL 断掉一次 → 自己重做
    await X(b, `ez3.R.getContext().getExtension('WEBGL_lose_context').loseContext()`); say('显卡断掉：自己重新做好', await until(() => X(b, '!!(ez && ez.lost)'), 8000) && await rdy(b, 1));
    // 最后一分钟红灯、时间到
    await b.ev(() => window.__party.save(st => { st.g.end = Date.now() + 9000; })); say('快没时间：红灯', await until(() => b.has('.ez3.red'), 6000)); say('时间到：灯灭了才出成绩', await until(async () => (await G(b)).ph === 'lose', 20000) && await until(() => b.has('.ez-end.lose'), 15000));
    // 画的时候坏掉 → 平面版接着玩
    await start(b, ['wire', 'code', 'sym', 'maze', 'sync']); await rdy(b); await b.ev(() => { window.__ce = console.error; console.error = () => {}; }); await X(b, 'ez3.rm.up.push(() => { throw 1; })'); say('3D 坏了：换平面版，同一局继续', await until(() => b.has('.ez-lock [data-ew]'), 8000) && (await G(b)).ph === 'run'); await b.ev(() => { console.error = window.__ce; });
    // 横的
    await b.ev(() => window.__party.lobby.toLobby()); await sleep(400); await b.page.setViewportSize({ width: 844, height: 390 }); await start(b, ['sync', 'code', 'sym', 'maze', 'wire']); say('横的也是 3D', await rdy(b)); await read(b); await lock(b); const n = await X(b, 'ez3.rm.tg.map(o => o.id)'); let v = true; for (const k of n) if (!(await inView(b, k))) v = false; say('横的：每个按钮都在画面里、没被盖到', v, n.join()); say('横的不会左右滚', await b.ev(() => document.documentElement.scrollWidth <= 844));
    const s = await sol(b); let step = true; for (let k = 0; k < s.sol.length && step; k++) { await b.ev(bs => { const cv = document.querySelector('.ez3-cv'); bs.forEach(b => { const p = window.__party.x(`ez3Hit('b${b}')`); cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 50 + b, clientX: p[0], clientY: p[1] })); }); }, s.sol[k]); step = await until(async () => { const q = await G(b); return q.ph !== 'run' || q.r.step > k; }, 9000); await b.ev(() => window.dispatchEvent(new Event('blur'))); await sleep(300); } say('一个人：气闸舱几根手指一起按住，解得开', step && (await G(b)).log.length === 1);
  }
  for (const [pt, ts] of [['c', ['code', 'cipher', 'sym']], ['d', ['maze', 'wire', 'sync']]]) if (PART.includes(pt)) {
    const a = await cl('阿明', { init: hi }), b = await cl('小美', { room: (await a.st()).code, init: () => { window.__ezNo3d = 1; } }); a.id = await idOf(a); b.id = await idOf(b); await sleep(400);
    for (const t of ts) { await a.ev(() => window.__party.lobby.toLobby()); await sleep(500); await start(a, [t, 'code', 'sym', 'maze', 'wire'].filter((x, i, q) => q.indexOf(x) === i).concat('cipher', 'sync').slice(0, 5)); const E = `e3_${t}`; say(t + ' 3D 做好', await rdy(a)); console.log('build', JSON.stringify(await X(a, '({ calls: ez3.R.info.render.calls, tris: ez3.R.info.render.triangles, tex: ez3.R.info.memory.textures, geo: ez3.R.info.memory.geometries })')));
      const want = async o => { if ((await G(a)).op !== o) await a.ev(o => window.__party.save(st => { const g = st.g; if (g.op == null) return false; g.op = o; const all = Object.values(g.deal).flat(); g.deal = Object.fromEntries(g.ids.map(id => [id, id === o ? [] : all])); }), o); await sleep(700); await until(() => X(a, '!ez3.bl')); };
      await want(b.id); await sleep(900); await a.shot(E + '_1'); await X(a, 'ez3Turn(ez3, 1.35)'); await sleep(2500); await a.shot(E + '_2'); await X(a, 'ez3Turn(ez3, -1.35)'); await sleep(2500); await a.shot(E + '_3'); await X(a, 'ez3Turn(ez3, 3.14)'); await sleep(2500); await a.shot(E + '_4'); await X(a, 'ez3Turn(ez3, 0)'); await sleep(1200);
      await X(a, 'ez3Read(ez3, 0)'); await sleep(2500); await a.shot(E + '_5'); await a.page.click('#ez3Keep'); await read(a); if (EZOP(t)) { await a.page.click('#ez3Lock'); await sleep(2500); await a.shot(E + '_6'); await want(a.id); } if (await X(a, 'ez3.focus')) await a.page.click('#ez3Back'); await lock(a); await sleep(1500); const n = await X(a, 'ez3.rm.tg.map(o => o.id)'); let v = []; for (const k of n) if (!(await inView(a, k))) v.push(k); say(t + ' 直的：机关全部看得到', !v.length, v.join()); await a.shot(E + '_7');
      await a.page.setViewportSize({ width: 844, height: 390 }); await sleep(2500); await a.shot(E + '_8'); await a.page.click('#ez3Back'); await sleep(2500); await a.shot(E + '_9'); await a.page.setViewportSize({ width: 390, height: 760 }); await sleep(800);
      if (t === ts[0]) { await a.ev(() => window.__party.save(st => { st.g.end = Date.now() + 40000; })); await sleep(3500); await a.shot(E + '_red'); }
      await X(a, 'ezAct((st, q) => ezSolved(st, q, me.id))'); const op = async v => { await until(() => X(a, `!ez3 || ez3.vOn || ez3.rm.op > ${v}`), 20000); }; await op(1.45); await a.shot(E + '_open'); await op(2.2); await a.shot(E + '_walk'); await sleep(1500); await a.shot(E + '_story'); say(t + ' 之后走进下一间', await rdy(a, 1, 60000)); }
  }
  const errs = await done(all); say('没有报错', !errs.length, errs.slice(0, 5).join(' | ')); console.log(bad ? `FAIL ${bad}` : 'PASS 密室逃脱 3D ' + PART); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
function EZOP(t) { return t === 'sym' || t === 'maze'; }
