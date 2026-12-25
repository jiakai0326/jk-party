// 🥱 成绩卡 / 菜单 / 换人物盖着游戏：下面的游戏不可以照样全速画（手机白烫）；收起来马上恢复，游戏自己的计算不停。
// 数的是真的画图指令（WebGL draw* 和 2D 的 clearRect / fillRect），线上版也能跑同一份。KEYS=hao,kart 只跑这几个
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const KEYS = (process.env.KEYS || 'hao,kart,hoop,snipe,bow,shoot,sumo,tetris,pong').split(',');
(async () => {
  await boot({ lat: 10, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const a = await client('家凯', { perm: ['camera'] });
  await a.ev(() => { // 一格里画了东西 = 1 格
    window.__f3 = 0; window.__f2 = 0; window.__fp = 0; window.__fa = 0; let s3 = 0, s2 = 0, sp = 0;
    const raf = window.requestAnimationFrame.bind(window), raf0 = raf, t2 = () => { if (s3) window.__f3++; if (s2) window.__f2++; if (sp) window.__fp++; window.__fa++; s3 = s2 = sp = 0; raf0(t2); }, pk = c => { if (c && c.closest && c.closest('.chx-pk')) sp = 1; }; // __fp：换人物那张自己画了几格；__fa：手机 / 电脑一共给了几格
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...q) { s3 = 1; pk(this.canvas); window.__n3 = (window.__n3 || 0) + 1; return f.apply(this, q); }; }
    for (const k of ['clearRect', 'fillRect', 'drawImage']) { const f = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (...q) { s2 = 1; pk(this.canvas); return f.apply(this, q); }; }
    raf0(t2);
  });
  const rate = async ms => a.ev(async ms => { const x = window.__f3, y = window.__f2, t = performance.now(); await new Promise(r => setTimeout(r, ms)); const s = (performance.now() - t) / 1000; return { d3: +((window.__f3 - x) / s).toFixed(1), d2: +((window.__f2 - y) / s).toFixed(1) }; }, ms);
  const all = r => r.d3 + r.d2;
  for (const k of KEYS) {
    await a.ev(k => window.__party.lobby.pickGame(k), k); await sleep(250); await a.ev(() => window.__party.lobby.start()); await sleep(6500);
    const r0 = await rate(2500), is3 = r0.d3 > 2; if (all(r0) < 4) { say(`[${k}] draws while playing`, k === 'pool', JSON.stringify(r0)); }
    // 菜单盖着：3D 少画，游戏自己还在跑
    await a.ev(() => document.getElementById('menuBtn').click()); await sleep(500); const r1 = await rate(2500); const still = await a.ev(() => !!document.querySelector('#ov #menuBox'));
    if (is3) say(`[${k}] menu over a running game: 3D nearly stops`, still && r1.d3 <= 10 && (r0.d3 < 14 || r1.d3 < r0.d3 * 0.7), JSON.stringify([r0, r1]));
    else say(`[${k}] menu over a running game: at most 32 a second`, still && r1.d2 <= 33, JSON.stringify([r0, r1]));
    await a.ev(() => document.getElementById('menuX').click()); await sleep(400); const r2 = await rate(2000); say(`[${k}] menu closed: full speed again`, all(r2) >= all(r0) * 0.6 || all(r2) > 24, JSON.stringify(r2));
    // 换人物盖着：人物自己照样动。没有显卡的机器一秒可能只有 3 格，所以不看一秒几格，看「给它几格，它画了几格」：被下面游戏的省电一起慢下来的话，3D 半秒才画一次，格数一定对不上
    if (k === KEYS[0]) {
      await a.ev(() => window.__party.x('charOpen')()); await sleep(1500);
      const r = await a.ev(async () => { const p = window.__fp, f = window.__fa, t0 = performance.now(); while (performance.now() - t0 < 2000 || (window.__fa - f < 12 && performance.now() - t0 < 12000)) await new Promise(r => setTimeout(r, 50)); const s = (performance.now() - t0) / 1000, c3 = document.querySelector('.chx-pk .c3'); return { open: !!c3, is3: !!c3 && !c3.hidden, drew: window.__fp - p, frames: window.__fa - f, s: +s.toFixed(1) }; });
      const want = r.is3 ? r.frames : Math.min(r.frames, r.s * 20); // 没有 3D 的那种，自己最多一秒 20 格
      say(`[${k}] character picker over the game: the picker still moves`, r.open && r.drew >= 3 && r.drew >= want * 0.75, JSON.stringify(r)); await a.ev(() => document.getElementById('chxX').click()); await sleep(400);
    }
    // 打完，成绩卡盖满
    await a.ev(() => window.__party.save(st => { const g = st.g, ids = g.ids || (g.sides || []).flat(); g.ph = 'over'; if (['shoot', 'swing', 'snake', 'flap', 'blast'].includes(st.game)) { g.ph = 'done'; g.results = Object.fromEntries(ids.map((id, i) => [id, { k: 5 - i, d: i, t: 1, s: 1 }])); } g.rank = ids.slice(); g.win = st.game === 'pool' || st.game === 'snooker' ? 0 : ids[0]; g.res = g.res || {}; g.pts = g.pts || {}; g.why = 'time'; st.res = { game: st.game, gid: st.gid, t: Date.now(), ids, rank: { [ids[0]]: 1 } }; }));
    await sleep(4500); const card = await a.ev(() => { const e = document.querySelector('.endcard, .bw-card'); return !!e && +getComputedStyle(e).opacity > 0.97; }), r3 = await rate(3000);
    say(`[${k}] result card covers the screen: at most 5 a second`, card && all(r3) <= 9 && r3.d3 <= 5 && r3.d2 <= 5, 'card ' + card + ' ' + JSON.stringify(r3));
    const t = await a.ev(async () => { const t0 = performance.now(), x = window.__f3 + window.__f2; window.__party.lobby.start(); let gid = window.__party.state().gid; while (window.__party.state().gid === gid && performance.now() - t0 < 4000) await new Promise(r => setTimeout(r, 10)); const t1 = performance.now(), y = window.__f3 + window.__f2; while (window.__f3 + window.__f2 - y < 3 && performance.now() - t1 < 6000) await new Promise(r => setTimeout(r, 5)); return Math.round(performance.now() - t1); });
    say(`[${k}] next game draws at once`, t < 2500, t + ' ms'); await a.ev(() => window.__party.lobby.toLobby()); await sleep(500);
  }
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(await done([a])));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
