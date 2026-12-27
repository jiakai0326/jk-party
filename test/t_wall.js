// 🧱 墙后有人：几部手机跑整份真的 app，每种模式打完一整局（纯 node，不开浏览器）
// node test/t_wall.js [duel|team|ffa|ko|solo|match|net|fair …]    不写 = 全部
const A = require('./lib_act'); let bad = 0; const only = process.argv.slice(2), want = k => !only.length || only.includes(k);
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const G = W => W.db().g, js = JSON.stringify, key = g => js([g.ph, g.tn, g.sc, g.rw, g.rank, g.win, g.winT, g.res, g.lk]);
// 一个人照规矩玩：躲的时候乱滑乱换姿势，射的时候拖准星、按开枪
const player = (W, p, o = {}) => { const go = () => { if (p.dead || p.stopPlay) return; try { p.x(`(() => { const G = wlGet(); if (!G || !wal || G.ph !== 'play' || wal.tn !== G.tn) return; const P = wlPh(G, rNow()), r = Math.random; if (G.hide.includes(me.id)) { if (r() < .3) wal.me.tx = (r() * 2 - 1) * G.hw; if (r() < .15) wlPose(Math.floor(r() * 4)); } if (G.shoot.includes(me.id) && P.p === 'dark') { wal.aim.x = (r() * 2 - 1) * (G.hw - .3); wal.aim.y = .2 + r() * 1.4; if (r() < .3) wlFire(); } })()`); } catch (e) { W.err.push(p.id + ' play ' + e.stack.split('\n').slice(0, 3).join(' | ')); } p.w.setTimeout(go, 170); }; go(); return p; };
const same = (W, L) => { const k = key(G(W)); return L.filter(p => !p.dead).every(p => p.st() && key(p.st().g) === k); };
// 看着每台手机：射的那边在开枪之前，画面上和手机里都不可以有躲的人熄灯后的位置
const spy = (W, L) => { const r = { leak: 0, n: 0, st: 0 }; const go = () => { for (const p of L) { if (p.dead || !p.st()) continue; try { const v = p.x(`(() => { const G = wlGet(); if (!G || !wal || wal.tn !== G.tn || G.ph !== 'play') return null; const P = wlPh(G, rNow()); if (P.p !== 'dark' && P.p !== 'lock') return null; return { b: wlView(G, me.id), lk: G.lk, pos: G.hide.filter(id => id !== me.id && wal.pos[id]).map(id => [id, wal.pos[id].tx, wal.pos[id].at]), h: role === 'host' }; })()`); if (v && v.b === 'f') { r.n++; if (v.lk) r.leak++; for (const [id, x, at] of v.pos) { const k = p.id + id + W.db().g.tn, o = (r.o = r.o || {}); if (P0(p) > 900) { if (o[k] == null) o[k] = x; else if (o[k] !== x) r.leak++; } } } } catch (e) { W.err.push('spy ' + e.message); } } W.spyT = setImmediate(() => {}); }; const P0 = p => p.x(`(() => { const G = wlGet(), P = wlPh(G, rNow()); return (P.t - WL.RUN) * 1000; })()`); return [r, go]; };
async function full(name, n, opt, o = {}) { // 开一间房，打完一整局
  const [W, ...L] = await A.room(n, { seed: o.seed || 5, lat: 60, skew: [0, 1700, -2300, 900], ...o.room }); L.forEach(p => { if (!(o.idle || []).includes(p.id)) player(W, p); }); const [r, look] = spy(W, L); if (o.pre) await o.pre(W, L);
  const ok = await A.begin(W, L, 'wall', opt); say(`${name}: starts on every phone`, ok, js([G(W).mode, G(W).ids.length])); const t0 = W.now; let last = 0, ch = W.now, stuck = 0;
  const end = await A.until(W, () => { look(); const g = G(W), k = g.tn * 10 + (g.st === 'fire'); if (k !== last) { last = k; ch = W.now; } stuck = Math.max(stuck, W.now - ch); if (o.each) o.each(W, L, g); return g.ph === 'over'; }, o.max || 900000); await A.run(W, 2500); const g = G(W);
  say(`${name}: plays to the end`, end, `${Math.round((W.now - t0) / 1000)} s, ${g.tn} turns, ${js(g.rw || g.sc)}`); say(`${name}: never stands still for long`, stuck < 20000, Math.round(stuck / 100) / 10 + ' s'); say(`${name}: all phones have the same result`, same(W, L));
  say(`${name}: the hiding place is not on the other side before the shots`, r.leak === 0 && r.n > 20, `${r.n} looks, ${r.leak} leaks`); say(`${name}: no errors`, !W.err.length, W.err.slice(0, 3).join(' ## ')); return [W, L, g];
}
(async () => {
  if (want('duel')) { const [W, L, g] = await full('duel', 2, { mode: 'duel', need: 3 }); say('duel: winner has at least 3, both hid the same number of times', Math.max(...Object.values(g.sc)) >= 3 && (g.tn - g.t0) % 2 === 1, js(g.sc)); say('duel: night score is there', Object.keys(W.db().night || {}).length === 2, js(W.db().night)); }
  console.log(bad ? `FAIL ${bad}` : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
