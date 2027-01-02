// 🪢 绑在一起（72 关）：眼睛看的图 + 量画面。t_bond3:ui = 选关、过关卡、章节成绩、提示、中途选关（4 种手机大小，顺便量有没有跑出画面）；t_bond3:1-8 = 那几关每关 2 张图（直的 + 横的）
const { boot, client, sleep, done } = require('./lib');
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n, x === '' ? '' : JSON.stringify(x)); };
const until = async (f, ms = 8000, step = 100) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await f(); if (v) return v; await sleep(step); } return v; };
const arg = process.argv[2] || 'ui', SIZE = { p: [390, 844], l: [844, 390], s: [320, 568], t: [667, 375] };
(async () => {
  await boot({ lat: 20 }); const s = await client('阿明'), X = (f, a) => s.ev(f, a), size = async k => { await s.page.setViewportSize({ width: SIZE[k][0], height: SIZE[k][1] }); await sleep(450); };
  const begin = async (lv, bots) => { await X(() => window.__party.lobby.pickGame('bond')); await sleep(250); await X(([lv, bots]) => window.__party.save(st => { st.opts = st.opts || {}; st.opts.bond = { lv }; while (st.players.filter(p => p.bot).length < bots) st.players.push({ id: 'botq' + st.players.length, name: ['小美', '阿强', '大头', '阿福', '肥仔', '小丁', '老王'][st.players.length - 1], chips: 100, bot: true }); }), [lv, bots]); await sleep(250); };
  const go = async () => { await X(() => window.__party.lobby.start()); await until(() => X(() => { const b = window.__party.x('bnd'); return b && b.L; })); };
  const warp = lv => X(lv => { const P = window.__party; P.x('bndWarp')(lv); }, lv), G = () => X(() => { const b = window.__party.x('bnd'), g = window.__party.state().g; return { lv: g.lv, ph: g.ph, t: b.t, err: b.err || 0, rs: g.rs, done: b.done }; });
  const auto = v => X(v => { const b = window.__party.x('bnd'); b.auto = 1; b.gag = 1; b.speed = v; }, v);
  const out = () => X(() => [...document.querySelectorAll('.bnd-chg button,.bnd-cht b,#bndNext,#bndSame,#bndAgain,#bndLobby,.bnd-pick,#bndBelly>*,#bndSelX,.bnd-3 div')].filter(e => e.offsetParent).map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.left < -1 || r.right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 6 && e.tagName !== 'B' && e.tagName !== 'I').map(([e, r]) => e.className + ' ' + e.id + ' ' + e.textContent.slice(0, 12) + ' ' + Math.round(r.left) + '-' + Math.round(r.right)));
  if (arg === 'ui') {
    await X(() => localStorage.setItem('pg.bnd2', JSON.stringify({ at: 12, best: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, [1 | (i % 2) * 2 | (i % 3 ? 4 : 0) | (i % 4 ? 0 : 8), 30 + i * 7, i % 4]])) })));
    await begin(0, 3);
    for (const k of 'plst') { await size(k); await X(() => { const e = document.querySelector('.bnd-pick'); if (e) e.scrollIntoView({ block: 'start' }); }); await sleep(200); await s.shot('b3_set_' + k); ok('settings fits ' + k, (await out()).length === 0, await out()); }
    await size('p'); ok('settings: 72 levels to pick, resumes where we stopped', await X(() => document.querySelectorAll('.bnd-chg button').length === 72 && /第 13 关/.test(document.querySelector('.bnd-pick').textContent)));
    await X(() => document.querySelectorAll('.bnd-chg button')[1].click()); await sleep(400); ok('tap a level: picked', await X(() => /第 2 关/.test(document.querySelector('.bnd-pick').textContent)));
    await go(); await sleep(900); for (const k of 'plst') { await size(k); await s.shot('b3_play_' + k); }
    ok('starts at the picked level', (await G()).lv === 1);
    await size('p'); await s.page.click('#bndMenuB'); await sleep(200); await s.shot('b3_menu'); await s.page.click('#bndPickB'); await sleep(250); for (const k of 'pl') { await size(k); await s.shot('b3_sel_' + k); ok('level map fits ' + k, (await out()).length === 0, await out()); }
    await size('p'); await X(() => document.querySelector('#bndSel [data-bndgo="0"]').click()); await until(async () => (await G()).lv === 0); ok('pick another level while playing', (await G()).lv === 0);
    await X(() => window.__party.x('bndSave')(st => { st.g.cf = 8; })); await sleep(500); await s.shot('b3_hint'); ok('stuck: hint + skip button', await X(() => !!document.querySelector('#bndBelly .hint') && !!document.querySelector('[data-bndskip]')));
    await X(() => window.__party.x('bndSave')(st => { st.g.cf = 0; })); await auto(6); await until(async () => (await G()).ph === 'clear', 40000); for (const k of 'plst') { await size(k); await s.shot('b3_clear_' + k); ok('clear card fits ' + k, (await out()).length === 0, await out()); }
    await size('p'); await warp(7); await until(async () => (await G()).lv === 7 && (await G()).ph === 'play'); await auto(6); await until(async () => (await G()).ph === 'over', 60000, 300); await sleep(500); for (const k of 'plst') { await size(k); await s.shot('b3_over_' + k); ok('chapter card fits ' + k, (await out()).length === 0, await out()); }
    await X(() => document.querySelector('#bndAgain').click()); await until(async () => { const g = await G().catch(() => null); return g && g.lv === 8 && g.ph === 'play'; }, 8000); ok('next chapter starts at level 9', (await G()).lv === 8);
    const pr = await X(() => JSON.parse(localStorage.getItem('pg.bnd2'))); ok('progress saved on the phone', pr.at === 8 && pr.best[7] && pr.best[7][0] & 1, pr.at);
  } else if (arg[0] === 'm') { // t_bond3:m49cur,57flip = 走到那种机关停下来看（直、横、小手机）
    const L = arg.slice(1).split(',').map(q => q.match(/^(\d+)(\w+)$/).slice(1)); await begin(+L[0][0], 4); await go(); await size('p');
    for (const [v, k] of L) { const lv = v - 1; await warp(lv); await until(async () => { const g = await G(); return g.lv === lv && g.ph === 'play'; }); await auto(3); const at = () => X(k => { const b = window.__party.x('bnd'), s = b.L.segs[b.done]; return s && (k === 'egg' ? !!b.egg : s.k === k || (k === 'ord' && !!s.ord)); }, k); ok('reached ' + v + k, await until(at, 60000, 40)); await auto(1); await sleep(900);
      for (const z of ['p', 'l', 's']) { await size(z); await s.shot('b3m_' + v + k + '_' + z); await sleep(250); } await size('p'); await s.shot('b3m_' + v + k + '_q'); const g = await G(); ok('level ' + v + ' no frame error', !g.err, [g.done, g.rs]); }
  } else {
    const [a, b = a] = arg.split('-').map(Number); await begin(a, 4); await go(); await size('p');
    for (let lv = a - 1; lv < b; lv++) {
      await warp(lv); await until(async () => { const g = await G(); return g.lv === lv && g.ph === 'play'; }); await auto(3); const n = await X(() => window.__party.x('bnd').L.segs.length);
      for (const [q, k] of [[0.3, 'p'], [0.62, 'l'], [0.85, 'p']]) { await size(k); const d = Math.max(1, Math.round(n * q)); await until(async () => { const g = await G(); return g.done >= d || g.ph !== 'play' || g.lv !== lv; }, 45000, 60); await auto(1); await sleep(650); await s.shot('b3_' + String(lv + 1).padStart(2, '0') + '_' + Math.round(q * 100) + k); await auto(3); if ((await G()).ph !== 'play') break; }
      const g = await G(); ok('level ' + (lv + 1) + ' no frame error', !g.err, [g.done, n, Math.round(g.t), g.rs]);
    }
  }
  const er = await X(() => (window.__party.x('bnd') || {}).err || 0); ok('no frame errors', !er);
  const errs = await done([s]); console.log('BAD', bad); console.log('ERRORS', JSON.stringify(errs)); process.exit(bad || errs.length ? 1 : 0);
})().catch(e => { console.log('FAIL crash ' + e.stack); process.exit(1); });
