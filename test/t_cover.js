// 🥱 成绩卡 / 菜单 / 换人物盖着游戏：下面的游戏不可以照样全速画（手机白烫）；收起来马上恢复，游戏自己的计算不停。
// 数的是真的画图指令（WebGL draw* 和 2D 的 clearRect / fillRect），线上版也能跑同一份。KEYS=hao,kart 只跑这几个
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const KEYS = (process.env.KEYS || 'hao,kart,hoop,snipe,bow,shoot,sumo,tetris,pong').split(',');
(async () => {
  await boot({ lat: 10, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const a = await client('家凯', { perm: ['camera'] });
  await a.ev(() => { window.__wkQ = 'low'; /* 测试机没有显卡：直接用慢手机会降到的画质，量的是「有没有画、盖住有没有停」 */ // 一格里画了东西 = 1 格
    window.__f3 = 0; window.__f2 = 0; let s3 = 0, s2 = 0;
    const raf = window.requestAnimationFrame.bind(window), raf0 = raf, t2 = () => { if (s3) window.__f3++; if (s2) window.__f2++; s3 = s2 = 0; raf0(t2); };
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...q) { s3 = 1; window.__n3 = (window.__n3 || 0) + 1; return f.apply(this, q); }; }
    for (const k of ['clearRect', 'fillRect', 'drawImage']) { const f = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (...q) { s2 = 1; return f.apply(this, q); }; }
    raf0(t2);
  });
  const rate = async ms => a.ev(async ms => { const x = window.__f3, y = window.__f2, t = performance.now(); await new Promise(r => setTimeout(r, ms)); const s = (performance.now() - t) / 1000; return { d3: +((window.__f3 - x) / s).toFixed(1), d2: +((window.__f2 - y) / s).toFixed(1) }; }, ms);
  const all = r => r.d3 + r.d2;
  for (const k of KEYS) {
    await a.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); await a.ev(() => window.__party.lobby.start()); await sleep(6500);
    const r0 = await rate(2500), is3 = r0.d3 > 2; if (all(r0) < 4) { say(`[${k}] draws while playing`, k === 'pool' || (k === 'tetris' && r0.d2 > 0.3), JSON.stringify(r0)); } // 方块一秒掉一格才画一次（t_idle:tetris 管按了马上画）
    // 菜单盖着：3D 少画，游戏自己还在跑
    await a.ev(() => document.getElementById('menuBtn').click()); await sleep(500); const r1 = await rate(2500); const still = await a.ev(() => !!document.querySelector('#ov #menuBox'));
    if (is3) say(`[${k}] menu over a running game: 3D nearly stops`, still && r1.d3 <= 10 && (r0.d3 < 14 || r1.d3 < r0.d3 * 0.7), JSON.stringify([r0, r1]));
    else say(`[${k}] menu over a running game: at most 32 a second`, still && r1.d2 <= 33, JSON.stringify([r0, r1]));
    await a.ev(() => document.getElementById('menuX').click()); await sleep(400); const r2 = await rate(2000), ck = await a.ev(() => window.__party.x('COV').k); /* 没有显卡的机器：碰碰车没开菜单也会自己从 13 格掉到 3 到 8 格（2026-12-30 对照过），所以慢的时候看省电有没有真的关掉：k 是 0、3D 跟着每一格画 */ say(`[${k}] menu closed: full speed again`, all(r2) >= all(r0) * 0.6 || all(r2) > 24 || (is3 && ck === 0 && r2.d3 >= 2 && r2.d3 >= r2.d2 * 0.9), JSON.stringify([r2, ck]));
    // 换人物盖着：人物自己照样动
    if (k === KEYS[0]) { await a.ev(() => window.__party.x('charOpen')()); await sleep(1500); const p = await a.ev(async () => { const c = document.querySelector('.chx-pk'); return !!c; }), r = await rate(2000); say(`[${k}] character picker over the game: the picker still moves`, p && all(r) > 2.5 /* 停住 = 0。GitHub 的慢机器只画得到 3.8 到 4.8 格（v0.68 到 v0.72 都是），5 会偶尔红 */, JSON.stringify(r)); await a.ev(() => document.getElementById('chxX').click()); await sleep(400); }
    // 打完，成绩卡盖满
    await a.ev(() => window.__party.save(st => { const g = st.g, ids = g.ids || (g.sides || []).flat(); g.ph = 'over'; if (['shoot', 'swing', 'snake', 'flap', 'blast'].includes(st.game)) { g.ph = 'done'; g.results = Object.fromEntries(ids.map((id, i) => [id, { k: 5 - i, d: i, t: 1, s: 1 }])); } g.rank = ids.slice(); g.win = st.game === 'pool' || st.game === 'snooker' ? 0 : ids[0]; g.res = g.res || {}; g.pts = g.pts || {}; g.why = 'time'; st.res = { game: st.game, gid: st.gid, t: Date.now(), ids, rank: { [ids[0]]: 1 } }; }));
    await sleep(4500); const card = await a.ev(() => { const e = document.querySelector('.endcard, .bw-card'); return !!e && +getComputedStyle(e).opacity > 0.97; }), r3 = await rate(3000);
    say(`[${k}] result card covers the screen: at most 5 a second`, card && all(r3) <= 9 && r3.d3 <= 5 && r3.d2 <= 5, 'card ' + card + ' ' + JSON.stringify(r3));
    const t = await a.ev(async () => { const t0 = performance.now(), x = window.__f3 + window.__f2; window.__party.lobby.start(); let gid = window.__party.state().gid; while (window.__party.state().gid === gid && performance.now() - t0 < 4000) await new Promise(r => setTimeout(r, 10)); const t1 = performance.now(), y = window.__f3 + window.__f2; while (window.__f3 + window.__f2 - y < 3 && performance.now() - t1 < 6000) await new Promise(r => setTimeout(r, 5)); return Math.round(performance.now() - t1); });
    say(`[${k}] next game draws at once`, t < 2500, t + ' ms'); await a.ev(() => window.__party.lobby.toLobby()); await sleep(500);
  }
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(await done([a])));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
