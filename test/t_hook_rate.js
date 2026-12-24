// 📊 勾勾乐数据 + 评分：每支手机数到一样、换房主 / 重开网页不会断、公式的极端情况、成绩卡放得下、每人每场只记一次、评分页成功 / 坏掉都好看
// node test/t_hook_rate.js [calc|live|card|page]（不写 = 全部）
const { boot, client, sleep, done } = require('./lib');
const PART = process.argv[2] || '', on = p => !PART || PART.split(',').includes(p); let bad = 0;
const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x == null ? '' : typeof x === 'string' ? x : JSON.stringify(x)); };
const until = async (f, ms = 15000, step = 80) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(step); } return v; };
const X = (c, f, a) => c.ev(f, a), G = c => X(c, () => window.__party.state().g), id = c => X(c, () => window.__party.me.id), stat = c => X(c, () => window.__party.x('gouStat')(window.__party.state().g));
const put = (c, x, y) => X(c, ([x, y]) => { Object.assign(window.__party.x('gou').me, { x, y, inv: 0, stun: 0, pull: null, pcd: 0, fcd: 0, hcd: 0, wind: null, hp: 100, sh: 0, shT: 0, cl: 0, eat: null }); }, [x, y]);
const shoot = (c, a) => X(c, a => { const x = window.__party.x, m = x('gou').me; m.stun = 0; m.pull = null; x('gouShoot')(m, window.__party.me.id, a); }, a);
const calm = c => X(c, () => { const q = window.__party.x('GOU'); q.R_TIME = 900; q.IT_FIRST = q.EG_FIRST = 1e9; q.PICK_T = 90; window.__party.x('GOU_DU').PICK_T = 90; const g = window.__party.x('gou'); if (g) { g.itT = g.egT = 1e9; g.no3d = 1; } });
const ready = async cs => { for (const c of cs) { await until(() => c.has('[data-gouhero="tie"]')); await calm(c); } for (const c of cs) await X(c, () => window.__party.x('gouPickHero')('tie')); for (const c of cs) { await until(() => X(c, () => window.__party.state().g.ph === 'play')); await until(() => X(c, () => !!window.__party.x('gou'))); await X(c, () => { try { window.__party.x('gou3Off')(); } catch {} }); await calm(c); await until(() => X(c, () => window.__party.x('gouLive')()), 20000); } };
const begin = async (h, opt) => { await X(h, o => window.__party.save(st => { st.phase = 'lobby'; st.game = 'hook'; st.opts = st.opts || {}; st.opts.hook = o; }), opt); await sleep(300); await X(h, () => window.__party.lobby.start()); };
(async () => {
  const srv = await boot({ lat: 40 });
  if (on('calc')) {
    const h = await client('Jia Kai');
    const r = await X(h, () => { const x = window.__party.x, f = x('gouStat'), out = {}, g = (ids, o) => ({ ids, seed: Math.random(), ph: 'over', round: 3, wins: {}, ko: {}, rs: {}, rank: ids.slice(), dead: {}, ...o });
      const a = (shot, hit, hooked = 0, far = 300, streak = 1, save = 0) => [shot + hit + hooked, shot, hit, hooked, far, streak, 0, 0, save];
      out.pick = f(g(['a', 'b'], { ph: 'pick', round: 1, rank: [] })); out.start = f(g(['a', 'b'], { ph: 'play', round: 1, rank: [] }));
      out.none = f(g(['a', 'b'], { wins: { a: 3 }, ko: {}, rd: { dn: { b: 0 } } })); // 都没出钩，a 赢
      out.lucky = f(g(['a', 'b'], { round: 1, wins: { b: 1 }, rs: { a: a(1, 1), b: a(10, 6, 1, 420, 4) }, ko: { b: 1 }, rd: { dn: { a: 1 } } }));
      out.close = f(g(['a', 'b'], { round: 5, wins: { a: 3, b: 2 }, ko: { a: 3, b: 2 }, rs: { a: a(14, 8, 9), b: a(15, 9, 8, 480, 4, 1) }, rd: { dn: { a: 2, b: 3 } } })); // 输得漂亮
      out.sweep = f(g(['a', 'b'], { round: 3, wins: { a: 3 }, ko: { a: 3 }, rs: { a: a(13, 9, 0, 500, 5, 1), b: a(9, 0, 9) }, rd: { dn: { b: 3 } } }));
      out.ff = f(g(['a', 'b'], { round: 3, wins: { a: 3 }, ko: { b: 2 }, ff: { b: 3 }, rs: { a: a(3, 1, 6), b: a(12, 8, 1, 500, 6) }, rd: { dn: { a: 2 }, aw: { b: 3 } } }));
      out.back = f(g(['a', 'b'], { round: 5, wins: { a: 3, b: 2 }, ko: { a: 2, b: 2 }, ff: { b: 1 }, rs: { a: a(9, 5, 5), b: a(9, 5, 5) }, rd: { dn: { a: 2, b: 2 }, aw: { b: 1 } } }));
      out.equal = f(g(['a', 'b', 'c'], { round: 3, wins: { a: 1, b: 1, c: 1 }, ko: { a: 1, b: 1, c: 1 }, rs: { a: a(5, 3, 3), b: a(5, 3, 3), c: a(5, 3, 3) }, rd: { dn: { a: 2, b: 2, c: 2 } }, rank: ['b', 'a', 'c'] }));
      out.equalLive = f(g(['a', 'b'], { ph: 'play', wins: { a: 1, b: 1 }, ko: { a: 1, b: 1 }, rank: [] }));
      out.old = f(g(['a', 'b'], { rs: undefined, wins: { a: 3 }, ko: { a: 3 } })); out.nul = f(null); // 旧状态没有数据
      out.team = f(g(['a', 'b', 'c', 'd'], { team: { a: 0, b: 0, c: 1, d: 1 }, winT: 0, wins: { 0: 3, 1: 1 }, round: 4, ko: { a: 5, c: 2 } }));
      out.duel = f(g(['a', 'b', 'c', 'd'], { duel: 1, fin: 1, pairs: [['a', 'b']], pw: {}, stage: 2, prev: ['a', 'b'], lost: ['c', 'd'], wl: { c: 1, d: 1 }, wins: { a: 2, b: 1 }, round: 4, ko: { a: 3, b: 2 }, rd: { ds: 2, dw: { a: 1, b: 1 }, dn: { b: 2, a: 1, c: 1, d: 1 } }, rank: ['a', 'b', 'd', 'c'] }));
      out.rnd = (() => { for (let k = 0; k < 3000; k++) { const R = n => Math.floor(Math.random() * n), q = f(g(['a', 'b'], { round: 1 + R(9), wins: { a: R(4), b: R(4) }, ko: { a: R(9), b: R(4) }, rs: { a: a(R(40), R(40), R(9), R(600), R(30), R(9)), b: a(0, 0) }, rd: { dn: { a: R(9) } }, ff: R(3) ? {} : { a: R(9) } })); for (const p of Object.values(q.by)) if (!(p.score >= 0 && p.score <= 10) || Math.round(p.score * 10) / 10 !== p.score || !'SABC'.includes(p.grade) || p.rate > 100) return p; } return 'ok'; })();
      const big = g(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], { rs: Object.fromEntries('abcdefgh'.split('').map(k => [k, a(9, 5, 5)])), ph: 'play' }); let t = performance.now(); for (let i = 0; i < 2000; i++) f({ ...big }); out.us = (performance.now() - t) / 2; t = performance.now(); for (let i = 0; i < 20000; i++) f(big); out.usCached = (performance.now() - t) / 20;
      const fr = JSON.stringify(big); f(big); out.pure = JSON.stringify(big) === fr; return out; });
    const s = (o, k) => [o.by[k].score, o.by[k].grade];
    say('pick / just started: nobody is mvp / lead / killer', [r.pick, r.start].every(o => o.mvp === null && o.lead === null && o.killer === null) && r.pick.by.a.score === 0);
    say('no hooks at all: rate 0, winner not above B', r.none.by.a.rate === 0 && r.none.by.a.score > r.none.by.b.score && r.none.by.a.score < 6.5, [s(r.none, 'a'), s(r.none, 'b')]);
    say('one lucky hook: 100% but not a high score', r.lucky.by.a.rate === 100 && r.lucky.by.a.score < 4.5 && r.lucky.mvp === 'b', [s(r.lucky, 'a'), s(r.lucky, 'b')]);
    say('close 3:2, loser played well: A or close to the winner', r.close.by.b.score >= 6 && r.close.by.a.score - r.close.by.b.score < 1.2, [s(r.close, 'a'), s(r.close, 'b')]);
    say('3:0 sweep is S, the other is C but not 0', r.sweep.by.a.grade === 'S' && r.sweep.by.b.grade === 'C' && r.sweep.by.b.score >= 2, [s(r.sweep, 'a'), s(r.sweep, 'b')]);
    say('left for good: at most 3.9 and never mvp', r.ff.by.b.score <= 3.9 && r.ff.mvp === 'a', [s(r.ff, 'a'), s(r.ff, 'b')]);
    say('lost connection once but came back: not capped', r.back.by.b.score > 4.5, [s(r.back, 'a'), s(r.back, 'b')]);
    say('everybody equal: same score, mvp = first in the ranking, no lead / killer', new Set(Object.values(r.equal.by).map(p => p.score)).size === 1 && r.equal.mvp === 'b' && r.equal.lead === null && r.equal.killer === null, s(r.equal, 'a'));
    say('equal in the middle of a match: no mvp yet', r.equalLive.mvp === null); say('state without any data / null still works', r.old.mvp === 'a' && r.old.by.b.shot === 0 && r.nul.mvp === null);
    say('team: both teammates get the rounds, killer', r.team.by.b.won === 3 && r.team.by.d.won === 1 && r.team.killer === 'a'); say('duel: lane wins + final wins', r.duel.by.a.won === 3 && r.duel.by.b.won === 2 && r.duel.by.c.won === 0, [s(r.duel, 'a'), s(r.duel, 'b'), s(r.duel, 'c')]);
    say('3000 random matches: 0–10, one decimal, a grade', r.rnd === 'ok', r.rnd); say('no side effects', r.pure); say('cheap: µs per call, new / cached', r.us < 200, [+r.us.toFixed(1), +r.usCached.toFixed(2)]);
    await h.page.context().close();
  }
  if (on('live')) {
    const h = await client('Jia Kai'), code = (await h.st()).code, a = await client('小明', { room: code }), b = await client('小红', { room: code }); await until(async () => (await h.st()).players.length === 3); const cs = [h, a, b], [ih, ia, ib] = [await id(h), await id(a), await id(b)];
    await begin(h, { mode: 'ffa', map: 'plaza', pure: true }); await ready(cs);
    for (const c of cs) await X(c, () => { const f = window.__party.x('bcast'); window.__sent = {}; const ch = window.__party.x('chan'), s = ch.send.bind(ch); ch.send = m => { ((m.payload || {}).b || []).forEach(q => (window.__sent[q.t] = (window.__sent[q.t] || 0) + 1)); return s(m); }; });
    const setup = async () => { await put(h, 200, 150); await put(a, 500, 150); await put(b, 1200, 950); await sleep(500); };
    const same = async (f, t) => { let v; await until(async () => { v = await Promise.all(cs.map(stat)); return v.every(q => f(q.by)); }, 5000); say(t, v.every(q => f(q.by)), v.map(q => [q.by[ih].shot, q.by[ih].hit, q.by[ia].hooked, q.by[ia].save, q.by[ih].streak, q.by[ih].far])); };
    await setup(); await shoot(h, 0); await sleep(1300); await same(q => q[ih].shot === 1 && q[ih].hit === 1 && q[ia].hooked === 1 && q[ih].far > 4 && q[ih].far < 8, 'hook lands: thrown 1, hit 1, hooked 1 on all three phones');
    await setup(); await shoot(h, 0); await sleep(1300); await same(q => q[ih].hit === 2 && q[ih].streak === 2, 'second in a row: streak 2');
    await setup(); await X(a, () => { const m = window.__party.x('gou').me; m.sh = 40; m.shT = 8; }); await sleep(400); await shoot(h, 0); await sleep(1200); await same(q => q[ih].shot === 3 && q[ih].hit === 2 && q[ia].hooked === 2 && q[ia].save === 1, 'shield: a save, not a hit');
    await setup(); await shoot(h, Math.PI / 2); await sleep(1300); await setup(); await shoot(h, 0); await sleep(1300); await same(q => q[ih].shot === 5 && q[ih].hit === 3 && q[ih].streak === 2, 'a miss breaks the streak (best stays 2)');
    await setup(); await X(h, () => { const x = window.__party.x, g = x('gouG')(); window.__party.save(st => { st.g.items = [{ i: 991, ty: 'cleanse', x: 200, y: 400 }]; }); }); await sleep(500); await shoot(h, Math.PI / 2); await sleep(1200); await same(q => q[ih].shot === 5 && q[ih].hit === 3, 'a hook that fetched an item is not counted as a miss');
    await setup(); await X(a, () => { const m = window.__party.x('gou').me; m.clk = 1; m.ccd = 0; }); await shoot(h, 0); await until(() => X(a, () => window.__party.x('gou').me.stun > 0)); await sleep(150); await X(a, () => window.__party.x('gouCleanse')()); await sleep(900); await same(q => q[ih].hit === 4 && q[ia].save === 2, 'cleanse while hooked: a save');
    // 倒下：打倒、被打倒、存进状态
    await setup(); await X(a, () => { window.__party.x('gou').me.hp = 20; }); await shoot(h, 0); await until(async () => (await G(b)).dead[ia]); let g = await G(b); say('knock-out writes the counters with the same save', g.rs && g.rs[ih][2] === 5 && g.rd.dn[ia] === 1 && g.ko[ih] === 1, [g.rs, g.rd]);
    console.log('     extra bytes in a save with 3 players', JSON.stringify({ rs: g.rs, rd: g.rd }).length); const sent = await X(h, () => window.__sent); say('no new kind of message', Object.keys(sent).every(k => ['gom', 'gof', 'gox', 'gob', 'goi', 'goc'].includes(k)), sent);
    // 有人重开网页：接得下去
    await b.page.reload(); await until(() => b.has('#gouCv')); await sleep(900); const rb = await stat(b); say('reloaded phone has the same numbers', rb.by[ih].hit === 5 && rb.by[ia].down === 1, rb.by[ih]);
    // 换房主
    await X(a, () => window.__party.lobby.takeover()); await until(async () => (await h.st()).hostId === ia); const h2 = await stat(a); say('new host has the same numbers', h2.by[ih].hit === 5 && h2.by[ih].ko === 1 && h2.by[ia].down === 1);
    // 打完：再 1 局 b 倒下 → 剩两个 → … 直接把小明和小红打倒到三胜
    await calm(b); for (let i = 0; i < 8 && (await G(h)).ph === 'play'; i++) { const r = (await G(h)).round; for (const c of [a, b]) { await until(() => X(c, () => window.__party.x('gouLive')() || (window.__party.state().g.dead || {})[window.__party.me.id] || window.__party.state().g.ph === 'over'), 15000); await X(c, by => { const m = window.__party.x('gou').me; if (window.__party.x('gouLive')()) { m.inv = 0; m.lastBy = by; m.hp = 0; } }, ih); } await until(async () => { const q = await G(h); return q.round !== r || q.ph === 'over'; }, 15000); }
    await until(async () => (await G(h)).ph === 'over'); await sleep(3200); const fin = await Promise.all(cs.map(stat)); say('match over, everybody sees the same card', (await G(h)).ph === 'over' && JSON.stringify(fin[0]) === JSON.stringify(fin[1]) && JSON.stringify(fin[0]) === JSON.stringify(fin[2]) && fin[0].by[ih].won === 3 && fin[0].mvp === ih, fin[0].by[ih]);
    let M = [...srv.db.matches.values()]; say('one record per person, from their own phone, numbers only', M.length === 3 && new Set(M.map(m => m.pid)).size === 3 && M.every(m => m.score === fin[0].by[m.pid].score && Object.values(m.d).every(v => typeof v === 'number') && m.k.length <= 120), M.map(m => [m.name, m.score, JSON.stringify(m.d).length]));
    const n0 = srv.db.matchCalls; for (const c of cs) await X(c, () => window.__party.x('render')(true)); await a.page.reload(); await until(() => a.has('.gr-card')); await sleep(3000); say('redraw / reload never counts twice', srv.db.matches.size === 3, [n0, srv.db.matchCalls]);
    for (const c of cs) await c.page.context().close();
  }
  if (on('card')) {
    const h = await client('Jia Kai'), code = (await h.st()).code, a = await client('小明小明小明小', { room: code }); await until(async () => (await h.st()).players.length === 2); const [ih, ia] = [await id(h), await id(a)]; const n0 = srv.db.matches ? srv.db.matches.size : 0;
    const over = (mode, n) => X(h, ([mode, n, ih, ia]) => window.__party.save(st => { st.players = st.players.filter(p => !p.bot); const ids = [ih, ia]; while (ids.length < n) { const i = 'botx' + ids.length; st.players.push({ id: i, name: '电脑 ' + ids.length, chips: 0, bot: true }); ids.push(i); } st.game = 'hook'; st.phase = 'play'; const R = k => Math.floor(Math.random() * k);
      st.g = { ids, seed: R(1e9), ph: 'over', map: 'plaza', pure: 0, hero: {}, picked: {}, team: mode === 'team' ? Object.fromEntries(ids.map((id, i) => [id, i % 2])) : null, winT: 0, items: [], round: 5, dead: {}, wins: mode === 'team' ? { 0: 3, 1: 2 } : { [ih]: 3, [ia]: 1 }, rw: null, ko: { [ih]: 9, [ia]: 4 }, rank: ids, win: ih, t0: Date.now(), rs: Object.fromEntries(ids.map((id, i) => [id, [50, 24 - i, 14 - i, 6 + i, 540 - i * 30, 6, 0, 0, i]])), rd: { dn: Object.fromEntries(ids.map((id, i) => [id, Math.min(5, i + 1)])), aw: {}, dr: {}, ar: {}, dw: {}, ds: 0 } }; }), [mode, n, ih, ia]);
    const fit = c => X(c, () => { const card = document.querySelector('.gr-card'), L = document.querySelector('.gr-list').getBoundingClientRect(), F = document.querySelector('.gr-foot').getBoundingClientRect(), C = card.getBoundingClientRect(), rows = [...document.querySelectorAll('.gr-row')].map(e => e.getBoundingClientRect()), wide = [...document.querySelectorAll('.gr-row,.gr-more:not([hidden]) b,.gr-more:not([hidden]) small')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length;
      return { ok: L.bottom <= F.top + 1 && F.bottom <= innerHeight + 1 && C.bottom <= innerHeight + 1 && rows.every(r => r.left >= 0 && r.right <= innerWidth + 1 && r.height >= 44) && document.querySelectorAll('.gr-foot button').length !== 1 && card.scrollHeight <= card.clientHeight + 1 && !wide, wide, vis: rows.filter(r => r.top >= L.top - 1 && r.bottom <= L.bottom + 1).length, n: rows.length, list: Math.round(L.height), foot: Math.round(F.height) }; });
    for (const [w, ht, nm] of [[375, 667, 'port'], [740, 360, 'land']]) { for (const c of [h, a]) await c.page.setViewportSize({ width: w, height: ht });
      for (const [mode, n] of [['ffa', 8], ['ffa', 2], ['team', 8]]) { await over(mode, n); await until(() => h.has('.gr-card')); await until(() => a.has('.gr-card')); await sleep(2300); const f = await fit(h), f2 = await fit(a); say(`${nm} ${mode} ${n} players fits, buttons free`, f.ok && f2.ok && f.n === n && (nm === 'land' || f.vis === n), [f, f2.vis]); await h.shot(`rate_${nm}_${mode}${n}`);
        await h.page.click(`[data-gr="${ih}"]`); await sleep(250); const o = await fit(h), d = await X(h, () => { const e = document.querySelector('.gr-more:not([hidden])'); return e && e.innerText.replace(/\s+/g, ' '); }); say('  tap opens details, still fits', o.ok && /命中率 58%/.test(d || ''), d); await h.shot(`rate_${nm}_${mode}${n}_open`);
        await X(h, () => window.__party.x('render')(true)); await sleep(200); const keep = await X(h, () => document.querySelectorAll('.gr-more:not([hidden])').length); await h.page.click(`[data-gr="${ih}"]`); await sleep(150); say('  a redraw keeps it open, tap again closes', keep === 1 && await X(h, () => document.querySelectorAll('.gr-more:not([hidden])').length) === 0); } await a.shot(`rate_${nm}_guest`); }
    await sleep(2500); say('bots are never saved', [...srv.db.matches.values()].every(m => !/^bot/.test(m.pid)) && srv.db.matches.size > n0);
    // 存的时候坏掉：安静
    await X(h, () => { window.__matchFail = 'throw'; }); await over('ffa', 2); await sleep(3000); say('save fails: card still there', await h.has('.gr-card'));
    await h.page.click('#gouLobby'); await sleep(900); say('back to lobby works', (await h.st()).phase === 'lobby'); await h.page.context().close(); await a.page.context().close();
  }
  if (on('page')) {
    const h = await client('Jia Kai'); await h.page.setViewportSize({ width: 375, height: 667 }); const me = await id(h); const open = async f => { await X(h, f => { window.__matchFail = f; window.__party.ui().sgame = ''; window.__party.x('statsPage')(); }, f); await until(() => h.has('[data-sg="@hook"]')); await h.page.click('[data-sg="@hook"]'); await sleep(500); };
    srv.db.matches = new Map(); await open(''); say('empty: friendly line', /第一个就是你/.test(await h.page.innerText('#app'))); 
    for (const f of ['error', 'throw']) { await open(f); const t = await h.page.innerText('#app'); say('function broken (' + f + '): friendly line, no technical words', /等一下再来看/.test(t) && !/boom|fetch|error/i.test(t)); } await h.shot('rate_page_fail');
    for (let i = 0; i < 25; i++) srv.db.matches.set('m' + i, { k: 'm' + i, pid: me, game: 'hook', name: 'Jia Kai', score: i < 5 ? 1 : 8, d: { shot: 10, hit: 6, ko: 3 }, at: i }); srv.db.matches.set('z', { k: 'z', pid: 'p2', game: 'hook', name: '<b>小明小明小明小明</b>', score: 9.6, d: { shot: 0, hit: 0, ko: 1 }, at: 99 });
    await open(''); const rows = await X(h, () => [...document.querySelectorAll('.st-p')].map(r => [...r.querySelector('.st-row').children].map(e => e.innerText.trim()))); say('rating = last 20, best, matches, hit rate, knock-outs', JSON.stringify(rows[1]) === JSON.stringify(['🥈', 'Jia Kai 你', '8.0', '8.0', '25', '60%', '75']) && rows[0][5] === '–' && rows[0][1].startsWith('<b>'), rows);
    say('no sideways scrolling at 375', await X(h, () => document.documentElement.scrollWidth <= innerWidth)); await h.shot('rate_page'); await h.page.click('[data-sg=""]'); await until(() => h.has('.st-intro')); say('back to the old table', !(await h.has('.gr-pr')) && await h.has('[data-sg="@hook"]')); await h.page.click('#bk'); await until(() => h.has('#menuBtn2')); say('back to the room', await h.has('#menuBtn2'));
  }
  const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e)); if (bad || e.length) process.exitCode = 1;
})().catch(e => { console.error('t_hook_rate failed', String(e.stack || e).slice(0, 800)); process.exit(1); });
