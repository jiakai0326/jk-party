// 🧹 3D 游戏玩到一半换房间：上一间的 WebGL 画面要还给手机，第二间照样开得到 3D（2026-12-27）。要浏览器，只在 GitHub 跑
// node test/t_rm3_ctx.js a（躲猫猫、勾勾乐、赛车、狙击、搬家）/ b（其他；绑在一起是 2D 的，不在这里）/ 不写 = 全部
const { boot, client, sleep, done } = require('./lib');
const G = { hide: 'hid', hook: 'gou', kart: 'kat', snipe: 'zj', movers: 'mvr', horde: 'hrd', rush: 'ob', cam: 'cm', hao: 'hm', bow: 'bw' };
const part = process.argv[2], ks = Object.keys(G).filter((k, i) => !part || (part === 'a') === (i < 5)); let bad = 0; const say = (t, ok, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
(async () => {
  await boot({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await client('家凯', { perm: ['camera', 'microphone'] }), logs = []; c.page.on('console', m => logs.push(m.text()));
  await c.ev(() => { window.__wkQ = 'low'; window.__cs = []; const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const r = gc.call(this, t, ...a); if (/webgl/.test(t) && r && !this.__n) { this.__n = 1; window.__cs.push(new WeakRef(r)); } return r; }; });
  const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(100); } return false; }, code = () => c.ev(() => window.__party.x('code')), count = () => c.ev(() => { const l = window.__cs.map(w => w.deref()).filter(Boolean); return { made: window.__cs.length, live: l.filter(g => !g.isContextLost()).length }; });
  const go = async k => { for (let i = 0; i < 4; i++) { const o = await c.ev(k => { const S = window.__party.x('S'); return S.players.length >= Math.max(2, window.__party.x('GAMES')[k].min); }, k); if (o) break; await c.ev(() => window.__party.lobby.bot()); await sleep(400); } await c.ev(k => window.__party.lobby.pickGame(k), k); await sleep(200); await c.ev(() => window.__party.lobby.start()); const ok = await until(() => c.ev(v => { const q = window.__party.x(v); return !!(q && q.r3 && !q.no3d); }, G[k]), 25000); await sleep(1200); return ok; };
  const move = async () => { const c0 = await code(); await c.ev(() => window.__party.x('leaveRoom')()); await sleep(400); const n = await count(); await c.ev(() => { window.__party.x('createRoom')(); }); const ok = await until(() => c.ev(o => !!window.__party.x('S') && window.__party.x('code') !== o, c0), 9000); await sleep(400); return { n, ok }; };
  for (const k of ks) { const a = await go(k), m = await move(), b = await go(k), m2 = await move(); say(k + '：第一间是 3D', a); say(k + '：离开后画面有还回去', m.n.live === 0 && m2.n.live === 0, JSON.stringify([m.n, m2.n])); say(k + '：第二间照样是 3D', m.ok && b); }
  say('没有「WebGL 太多」的警告', !logs.some(t => /Too many active WebGL/.test(t))); const e = await done([c]); console.log(bad ? 'BAD ' + bad : 'all ok'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
