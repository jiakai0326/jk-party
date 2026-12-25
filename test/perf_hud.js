// ⚖️ 整个画面（3D＋HUD＋按键）多重：新旧两版轮流开、真的玩，量主线程、样式排版、显卡程序的 CPU 时间
// NEW=新.html OLD=旧.html GPU=1 [KEYS=kart,hook,hide] [ROUNDS=4] node test/perf_hud.js
const { spawnSync } = require('child_process'), KEYS = (process.env.KEYS || 'kart,hook,hide').split(',');
if (!process.env.ONE) {
  const R = {}, med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  for (let i = 0; i < +(process.env.ROUNDS || 4); i++) for (const w of i % 2 ? ['NEW', 'OLD'] : ['OLD', 'NEW']) { const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, ONE: w, HTML: process.env[w] }, encoding: 'utf8' }); for (const l of r.stdout.split('\n')) if (l.startsWith('@')) { const [k, ...v] = l.slice(1).split(' '); ((R[k] = R[k] || {})[w] = R[k][w] || []).push(v.map(Number)); } if (r.status) console.log(w, 'ERR', (r.stderr || '').slice(0, 300)); }
  for (const k in R) for (const w of ['OLD', 'NEW']) { const a = R[k][w] || []; if (a.length) console.log(k, w, '次', a.length, '每秒格', med(a.map(x => x[0])).toFixed(1), '｜每格 主线程ms', med(a.map(x => x[1])).toFixed(2), '样式+排版ms', med(a.map(x => x[2])).toFixed(3), '显卡程序ms', med(a.map(x => x[3])).toFixed(2), '｜各次显卡', a.map(x => x[3].toFixed(1)).join('/')); }
  process.exit(0);
}
const { boot, client, sleep } = require('./lib');
(async () => {
  await boot({ lat: 5, args: process.env.GPU ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : [] }); const h = await client('Jia'), pg = h.page, cdp = await pg.context().newCDPSession(pg); await pg.setViewportSize({ width: 390, height: 760 }); await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 760, deviceScaleFactor: 2, mobile: true }); await cdp.send('Performance.enable'); const bs = await pg.context().browser().newBrowserCDPSession();
  for (let i = 0; i < 5; i++) { await h.ev(() => window.__party.lobby.bot()); await sleep(200); }
  const snap = async () => { const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])), p = (await bs.send('SystemInfo.getProcessInfo')).processInfo.filter(x => x.type === 'GPU').reduce((a, x) => a + x.cpuTime, 0); return { f: await h.ev(() => window.__fc), t: m.TaskDuration, l: m.LayoutDuration + m.RecalcStyleDuration, g: p }; };
  await h.ev(() => { window.__fc = 0; const f = () => { window.__fc++; requestAnimationFrame(f); }; f(); });
  for (const k of KEYS) { await h.ev(k => { let sd = 4242; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; if (k === 'hook') window.__party.lobby.opt('hook', 'map', 'street'); }, k).catch(() => {}); await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(400); await h.ev(() => window.__party.lobby.start()); await sleep(2500); if (k === 'hook') await h.ev(() => window.__party.x('gouPickHero')('tie')); await sleep(k === 'hook' ? 8000 : 6500);
    const a = await snap(), t0 = Date.now(); await sleep(9000); const b = await snap(), n = b.f - a.f, s = (Date.now() - t0) / 1000; console.log('@' + k, (n / s).toFixed(2), ((b.t - a.t) * 1000 / n).toFixed(3), ((b.l - a.l) * 1000 / n).toFixed(4), ((b.g - a.g) * 1000 / n).toFixed(3)); await h.ev(() => window.__party.lobby.toLobby()); await sleep(900); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
