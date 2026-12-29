// 动作 / 打球的 8 个游戏：房主锁屏再回来、存不进去的时候刚好打完、玩到一半重开网页（2026-12-25 加）
//   node test/t_shoot.js [host|end|fin|reload][-游戏]   例如 host-horde
const { boot, client, sleep, done } = require('./lib');
const [only, one] = (process.argv[2] || '').split('-'), want = k => !only || only === k; let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(150); } return v; };
const id = c => c.ev(() => window.__party.me.id), keys = l => l.split(',').filter(k => !one || k === one);
const E = (c, s) => c.ev(s => window.__party.x(s), s);
// 真的锁屏：画面关了、动画也停（线还连着）
const init = () => { const r = window.requestAnimationFrame.bind(window); let q = []; window.requestAnimationFrame = f => { if (window.__frz) { q.push(f); return 0; } return r(f); }; window.__thaw = () => { window.__frz = 0; const l = q; q = []; l.forEach(f => r(f)); }; };
const vis = (c, h) => c.ev(h => { if (h) window.__frz = 1; else window.__thaw(); Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, h);
const room = async (n = 3) => { const h = await client('Jia', { init }), code = await h.ev(() => window.__party.state().code), g = []; for (const nm of ['小红', '小明'].slice(0, n - 1)) g.push(await client(nm, { room: code, init })); await until(async () => (await h.st()).players.length === n, 8000); const all = [h, ...g]; for (const c of all) c.id = await id(c); return { h, g, all }; };
const go = (r, k, nb = 0) => r.h.ev(([k, ids, nb]) => window.__party.save(st => {
  st.players = st.players.filter(p => !p.bot); ids = ids.slice(); for (let i = 0; i < nb; i++) { const b = 'botq' + i; st.players.push({ id: b, name: '电脑 ' + (i + 1), chips: 100, bot: true }); ids.push(b); }

  st.game = k; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.x('GAMES')[k].start(st, ids) || st.g;
}), [k, r.all.map(c => c.id), nb]);
const close = async r => { for (const c of r.all) await c.page.context().close(); };
const VAR = { horde: 'hrd', snipe: 'zj', rush: 'ob', dunk: 'dk', hoop: 'hp', bow: 'bw' }, OF = { horde: 'hrdOf', snipe: 'zjOf', rush: 'obOf' };
const bots = (c, k) => c.ev(([v, of]) => { const P = window.__party, G = P.state().g, f = P.x(of), o = {}; if (!P.x(v)) return o; for (const i of (G.alive || G.ids)) if (/^bot/.test(i) && !(G.dead || {})[i]) { /* 倒下的不用看 */ const b = f(i); if (b) o[i] = [b.x, b.z]; } return o; }, [VAR[k], OF[k]]);
const moved = (a, b) => Object.keys(a).filter(i => b[i] && Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]) > 0.3).length;
(async () => {
  await boot({ lat: 200 });
  // ═══ 房主锁屏 30 秒：别人接手，电脑照样动；他回来看到的跟大家一样 ═══
  if (want('host')) for (const k of keys('horde,snipe,rush')) {
    const r = await room(); if (k === 'rush') await r.h.ev(() => { window.__obKinds = ['tilt', 'spin', 'climb']; });
    for (const c of r.all) await c.ev(k => { const x = window.__party.x; if (k === 'horde') x('HRD').SLOW = 9; if (k === 'snipe') { x('ZJ').SLOW = 9; x('ZJ').R_TIME = 900; } if (k === 'rush') { x('OB').SLOW = 9; x('OB').RACE_T = 300; } }, k);
    if (k === 'rush') await r.h.ev(() => { window.__obKinds = ['spin', 'climb', 'floor']; });
    await go(r, k, k === 'rush' ? 5 : 2); await sleep(k === 'snipe' ? 8000 : 7000);
    const a0 = await bots(r.g[0], k); say(k + ': setup, computer players move', !!(await until(async () => moved(a0, await bots(r.g[0], k)) > 0, 12000)), JSON.stringify(a0));
    if (k === 'horde') for (const c of r.all) await c.ev(() => { const h = window.__party.x('hrd'); for (const i in h.hp) h.hp[i] = h.mx[i] = 1e6; });
    await vis(r.h, true); const got = await until(async () => { const s = await r.g[0].st(); return s.hostId !== r.h.id && s.hostId; }, 40000); say(k + ': someone else becomes host', !!got);
    const N = r.g.find(c => c.id === got) || r.g[0], O = r.g.find(c => c !== N); await sleep(3000);
    if (k === 'horde') await N.ev(() => { const h = window.__party.x('hrd'); for (const i in h.hp) h.hp[i] = h.mx[i] = 1e6; });
    let best = 0; for (let i = 0; i < 4; i++) { const p = await bots(N, k); await sleep(2500); best = Math.max(best, moved(p, await bots(N, k))); }
    say(k + ': new host, computer players still move', best > 0, best + ' moved'); if ((await N.st()).g.ph === 'over') { say(k + ': round still running', false); await close(r); continue; }
    await vis(r.h, false); await sleep(3000);
    let near = 0, tot = 0, d = []; for (let i = 0; i < 3; i++) { const [p, q] = await Promise.all([bots(r.h, k), bots(N, k)]); for (const b in q) if (p[b]) { tot++; const L = Math.hypot(p[b][0] - q[b][0], p[b][1] - q[b][1]); d.push(+L.toFixed(1)); if (L < 4) near++; } await sleep(1200); }
    say(k + ': old host is back, sees the computer players where the others see them', tot > 0 && near >= tot * 0.8, d.join(' ')); await close(r);
  }
  // ═══ 房主锁屏：电脑的分数不会倒退 ═══
  if (want('host')) for (const k of keys('hoop,dunk')) {
    const r = await room(); await go(r, k, 1); await until(async () => ((await r.h.st()).g.pts.botq0 || 0) >= 6, 60000); const p0 = (await r.g[0].st()).g.pts.botq0; await vis(r.h, true);
    const got = await until(async () => { const s = await r.g[0].st(); return s.hostId !== r.h.id && s.hostId; }, 40000); let low = 1e9, last = 0; for (let i = 0; i < 40; i++) { const s = await r.g[0].st(); if (s.g.ph !== 'play') break; last = s.g.pts.botq0; low = Math.min(low, last); await sleep(300); }
    say(k + ': computer score never goes down when the host changes', !!got && low >= p0, `before ${p0}, lowest after ${low}, last ${last}`); await close(r);
  }
  // ═══ 刚好打完的时候存不进去（网络断 12 秒）：网络回来以后一定要结束 ═══
  if (want('end')) for (const k of keys('horde,snipe,hoop,dunk,bow')) {
    const r = await room(2); await go(r, k, k === 'horde' || k === 'snipe' ? 1 : 0); await until(async () => r.h.ev(v => !!window.__party.x(v), VAR[k]), 5000); await sleep(k === 'horde' || k === 'snipe' ? 7500 : 4500);
    let block = true; let hit = 0; await r.h.page.route('**/db', q => { const d = q.request().postData() || ''; if (block && d.includes('"op":"update"') && d.includes('ndg_rooms')) { hit++; return q.abort(); } return q.continue(); }); // 假的数据库走 /db
    if (k === 'horde') await r.h.ev(() => { const x = window.__party.x; x('hrdEnd')(x('hrdG')(), 1); });
    if (k === 'snipe') for (const c of r.all) await c.ev(() => { window.__party.x('ZJ').R_TIME = 5; });
    if (k === 'hoop') await r.h.ev(() => { window.__party.x('HP').TIME = 1; }); if (k === 'dunk') await r.h.ev(() => { window.__party.x('DK').TIME = 1; }); if (k === 'bow') await r.h.ev(() => { window.__party.x('BW').LIMIT = 1; });
    const s0 = await r.g[0].st(), sig = s => s.g.ph + '/' + (s.g.round || 0) + '/' + (s.g.hist || []).length; await sleep(12000); const mid = sig(await r.g[0].st()); block = false;
    say(k + ': setup, the saves at the end really failed', hit > 0, hit + ' blocked'); const ok = await until(async () => { const s = sig(await r.g[0].st()); return s !== mid && s; }, 25000); say(k + ': the save failed at the end, network is back: the round still ends', !!ok && mid === sig(s0), `${sig(s0)} -> ${mid} -> ${ok || sig(await r.g[0].st())}`); await close(r);
  }
  // ═══ 同一个问题，旧的对打小游戏：最后一下存不进去 ═══
  if (want('fin')) for (const k of keys('street,blast,mole,sumo,flap,fart,fruit')) {
    const v = { street: 'sf', blast: 'bl', mole: 'mo', sumo: 'su', flap: 'fl', fart: 'ft', fruit: 'az' }[k], r = await room(2); await go(r, k, 0); if (k === 'street') await r.h.ev(() => window.__party.save(st => { st.g.ph = 'fight'; }));
    say(k + ': setup, the game is on', !!(await until(async () => r.h.ev(v => !!window.__party.x(v), v), 8000))); await sleep(k === 'mole' ? 40000 : 4500);
    let block = true, hit = 0; await r.h.page.route('**/db', q => { const d = q.request().postData() || ''; if (block && d.includes('"op":"update"') && d.includes('ndg_rooms')) { hit++; return q.abort(); } return q.continue(); });
    await r.h.ev(([k, o]) => { const x = window.__party.x, G = window.__party.state().g;
      if (k === 'street') x('SF').TIME = 1; if (k === 'blast') x('bl').dead[o] = { t: 5000 }; if (k === 'sumo') { x('su').cars[o].out = true; x('su').out.push(o); } if (k === 'fart') G.rings.forEach((_, i) => { x('ft').done[i] = 10; }); if (k === 'fruit') { x('az').s.over = true; x('az').fin[o] = 5; } }, [k, r.g[0].id]);
    const sig = s => s.g.ph + '/' + (s.g.round || 0), s0 = sig(await r.g[0].st()); if (k === 'street') await until(async () => hit > 0, 70000); /* 两台一起算，测试机慢的话 1 秒的回合要等久一点 */ await sleep(k === 'street' ? 6000 : 14000); const mid = sig(await r.g[0].st()); block = false;
    say(k + ': setup, the saves at the end really failed', hit > 0, hit + ' blocked'); const ok = await until(async () => { const s = sig(await r.g[0].st()); return s !== mid && s; }, 20000);
    say(k + ': the save failed at the end, network is back: the round still ends', !!ok && mid === s0, `${s0} -> ${mid} -> ${ok || sig(await r.g[0].st())}`); await close(r);
  }
  // ═══ 玩到一半网页重开：分数接着算，时间也跟大家一样 ═══
  if (want('reload')) for (const k of keys('hoop,dunk')) {
    const r = await room(2), me = r.g[0], url = me.page.url(), fn = k === 'hoop' ? 'hpEl' : 'dkEl', v = VAR[k];
    const score = (c, n) => c.ev(([k, n]) => { const x = window.__party.x, G = window.__party.state().g; for (let i = 0; i < n; i++) if (k === 'hoop') x('hpResult')({ in: 1, rim: 1 }, G); else x('dkScore')(2, 't', '#fff'); }, [k, n]);
    await go(r, k, 0); await sleep(6000); await score(me, 4); await sleep(1500); const p0 = (await r.h.st()).g.pts[me.id]; await me.page.goto(url); await until(() => me.ev(v => !!window.__party.x(v), v), 15000); await sleep(1000);
    const el = c => c.ev(f => window.__party.x(f)(window.__party.state().g), fn), [e1, e2] = await Promise.all([el(me), el(r.h)]); say(k + ': page reloaded mid-round, same clock as the others', Math.abs(e1 - e2) < 2.5, `${e1.toFixed(1)} s vs ${e2.toFixed(1)} s`);
    await until(async () => (await el(me)) > 0.2, 6000); await score(me, 1); await sleep(1500); const p1 = (await r.h.st()).g.pts[me.id]; say(k + ': and the next points are added to the old ones', p1 > p0, `${p0} -> ${p1}`); await close(r);
  }
  if (want('reload')) for (const [k, fn] of [['bow', 'bwEl'], ['snipe', 'zjEl']].filter(x => !one || x[0] === one)) {
    const r = await room(2), me = r.g[0], url = me.page.url(); await go(r, k, k === 'snipe' ? 2 : 0); await sleep(9000); await me.page.goto(url); await until(() => me.ev(v => !!window.__party.x(v), VAR[k]), 15000); await sleep(1500);
    const el = c => c.ev(f => window.__party.x(f)(window.__party.state().g), fn), [e1, e2] = await Promise.all([el(me), el(r.h)]); say(k + ': page reloaded mid-round, same clock as the others', Math.abs(e1 - e2) < 2.5, `${e1.toFixed(1)} s vs ${e2.toFixed(1)} s`); await close(r);
  }
  const e = (await done([])).filter(x => !/Failed to fetch|ERR_/.test(x)); console.log('ERRORS', JSON.stringify(e)); console.log(bad || e.length ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
