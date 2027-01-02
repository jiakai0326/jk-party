// 🧹 离开 3D 游戏要把 WebGL 画面还给手机（2026-12-23）：同一页里把每个 3D 游戏开了又离开，最后一份都不能剩。
// 部分：node test/t_ctx.js a（前 4 个）/ b（后 4 个 + 选角色）/ 不写 = 全部。CTX_OLD=1：只量，不判（拿旧版来比）。
const { boot, client, sleep, done } = require('./lib');
const G = { snipe: ['zj', 'zj3Off'], horde: ['hrd', 'hrd3Off'], rush: ['ob', 'ob3Off'], kart: ['kat', 'kat3Off'], hook: ['gou', 'gou3Off'], cam: ['cm'], hao: ['hm'], bow: ['bw'], pigeon: ['pig', 'pig3Off'] };
const part = 'b', MP = +process.argv[2], old = !!process.env.CTX_OLD, ks = Object.keys(G).filter((k, i) => !part || k === 'pigeon' || (process.argv[3] && i > 3));
let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : old ? 'old  ' : 'FAIL ') + t, x); };
(async () => {
  await boot({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await client('家凯', { perm: ['camera', 'microphone'] }), logs = []; c.page.on('console', m => logs.push(m.text()));
  await c.ev(() => { window.__wkQ = 'low'; window.__cs = []; const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const r = gc.call(this, t, ...a); if (/webgl/.test(t) && r && !this.__n) { this.__n = 1; window.__cs.push(new WeakRef(r)); } return r; }; });
  const s = await c.page.context().newCDPSession(c.page), count = async gc => { if (gc) for (let i = 0; i < 2; i++) { await s.send('HeapProfiler.collectGarbage'); await sleep(150); } return c.ev(() => { const l = window.__cs.map(w => w.deref()).filter(Boolean); return { made: window.__cs.length, live: l.filter(g => !g.isContextLost()).length, held: l.length }; }); };
  const is3 = v => c.ev(v => { const q = window.__party.x(v); return !!(q && q.r3 && !q.no3d); }, v), until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(100); } return false; };
  const go = async k => { await c.ev(m => window.__party.save(s => { s.opts = { ...(s.opts || {}), pigeon: { map: m, T: 150, fill: 5 } }; }), MP); await c.ev(k => window.__party.lobby.pickGame(k), k); await sleep(200); await c.ev(() => window.__party.lobby.start()); const ok = await until(() => is3(G[k][0]), 15000); await sleep(700); return ok; }, leave = async () => { await c.ev(() => window.__party.lobby.toLobby()); await sleep(500); };
  for (const k of ks) {
    const [v, off] = G[k]; let o = await go(k); say(k + ' opens in 3D', o); await leave(); let n = await count(); say(k + ' left: no live context', n.live === 0, JSON.stringify(n));
    if (off) {
      o = await go(k); say(k + ' opens in 3D again', o); await c.ev(f => window.__party.x(f)(), off); await sleep(500); n = await count();
      say(k + ' switched to 2D: no live context, still playing', n.live === 0 && await c.ev(v => !!window.__party.x(v) && !window.__party.x(v).r3, v), JSON.stringify(n)); await leave();
      if (k === ks[ks.length - 1] || k === 'hook') { say(k + ' after a 2D switch the next game is 3D', await go(k)); await leave(); }
    }
  }
  { const n = await count(true); console.log('BEFORE PICKER', JSON.stringify(n)); } if (part !== 'a') { await c.ev(() => { window.__pk = window.__party.x('chxPick')({ cur: '🦊' }); }); say('character picker in 3D', await until(() => c.ev(() => window.__pk.is3()), 15000)); await sleep(500); await c.ev(() => window.__pk.close()); await sleep(300); }
  const n = await count(true); say('at the end: 0 live contexts', n.live === 0, JSON.stringify(n)); console.log('AFTER', JSON.stringify(n)); say('FAILSHOW', false); say('old renderers are collected (shared materials forgot them)', n.held <= 1, JSON.stringify(n));
  say('no "too many contexts" warning', !logs.some(t => /Too many active WebGL/.test(t))); say('one release per renderer', logs.filter(t => /INVALID_OPERATION: loseContext/.test(t)).length === 0, logs.filter(t => /loseContext/.test(t)).length);
  const e = await done([c]); console.log(bad && !old ? 'BAD ' + bad : 'all ok'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
