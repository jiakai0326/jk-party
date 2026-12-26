// 📏 每个游戏平常多久送一次直连讯息（只印数字，不挡上线）：两台真人，先完全不碰 4 秒，再手指按着画面一直拖 4 秒。node test/perf_net_gap.js <第几份>of<几份>（开浏览器，只在 GitHub 跑）
// 用来决定「多久没有声音才算怪」：直连听不到的判断在 src/app.js 的 p2pCheck
const L = require('./lib'), { sleep } = L, [i, n] = (process.argv[2] || '1of1').split('of').map(Number);
(async () => {
  await L.boot(); const a = await L.client('阿一'), b = await L.client('阿二', { room: await a.ev(() => window.__party.state().code) }), P = [a, b], out = []; await sleep(800);
  for (const p of P) { await p.ev(() => { window.__t = []; window.__party.x('(o => { netOut = b => { window.__t.push(performance.now()); return o(b); }; })(netOut)'); }); p.cdp = await p.page.context().newCDPSession(p.page); }
  const look = async ms => { for (const p of P) await p.ev(() => { window.__t.length = 0; window.__t0 = performance.now(); }); await ms(); return Promise.all(P.map(p => p.ev(() => { const e = performance.now(), T = [window.__t0, ...window.__t, e]; let g = 0; for (let i = 1; i < T.length; i++) g = Math.max(g, T[i] - T[i - 1]); return [+(window.__t.length / (e - window.__t0) * 1000).toFixed(1), Math.round(g)]; }))); };
  const keys = (await a.ev(() => Object.keys(window.__party.GAMES))).filter((k, j) => j % n === i - 1);
  for (const k of keys) { try {
    const min = await a.ev(k => window.__party.GAMES[k].min, k); await a.ev(([k, min]) => window.__party.save(st => { st.players = st.players.filter(p => !p.bot); while (st.players.length < min) st.players.push({ id: 'bot' + st.players.length + 'x', name: '电脑' + st.players.length, chips: 1000, bot: true }); st.game = k; st.rdy = null; }), [k, min]); await sleep(200);
    await a.ev(() => window.__party.lobby.start()); for (let j = 0; j < 40 && !(await Promise.all(P.map(p => p.ev(() => window.__party.state().phase)))).every(x => x === 'play'); j++) await sleep(150); await sleep(4500);
    const s = await look(() => sleep(4000)), m = await look(async () => { for (const p of P) await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 110, y: 600 }] }); for (let j = 0; j < 40; j++) { for (const p of P) await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 110 + 60 * Math.cos(j / 4), y: 600 + 60 * Math.sin(j / 4) }] }); await sleep(90); } for (const p of P) await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); });
    out.push([k, ...s.flat(), ...m.flat()]); console.log('GAP ' + k + ' 不碰 房主 ' + s[0] + ' 客人 ' + s[1] + ' · 拖着 房主 ' + m[0] + ' 客人 ' + m[1]);
  } catch (e) { console.log('GAP ' + k + ' 跑不到 ' + e.message.split('\n')[0].slice(0, 80)); }
    await a.ev(() => window.__party.lobby.toLobby()); for (let j = 0; j < 30 && (await b.ev(() => window.__party.state().phase)) !== 'lobby'; j++) await sleep(150); await sleep(300); }
  if (process.env.GITHUB_ACTIONS) try { require('fs').writeFileSync('/proc/' + process.ppid + '/fd/1', '::notice title=GAP ' + process.argv[2] + '::' + out.map(r => r.join(' ')).join(' | ') + '\n'); } catch {}
  await L.done(P); console.log('ERRORS []'); process.exit(0);
})().catch(e => { console.log('FAIL', e.stack.slice(0, 500)); process.exit(1); });
