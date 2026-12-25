// 🪝 勾勾乐：玩的人会碰到的小毛病。node test/t_hook_qa.js [names|back|alone|leave|sleep|tie|agree|fit]（不写 = 全部）
// names = 名字里有 emoji，切短的时候不可以切坏（出现 �）
// back = 打到一半重新整理：时间跟别人一样、血和位置还在；中途进来看的人也不会再看一次 3 2 1
const { boot, client, sleep, done } = require('./lib');
const PART = process.argv[2], part = p => !PART || PART === p; let bad = 0; const say = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x == null ? '' : JSON.stringify(x)); };
const until = async (f, ms = 25000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(80); } return v; };
const el = c => c.ev(() => window.__party.x('gouEl')(window.__party.x('gouG')())), id = c => c.ev(() => window.__party.me.id);
const flat = c => c.ev(() => { const g = window.__party.x('gou'); if (g) g.no3d = 1; });
async function go(h, cs, mode, play = true) {
  await h.ev(m => window.__party.save(st => { st.game = 'hook'; st.opts.hook = { mode: m, map: 'plaza', pure: true, fill: false }; }), mode); await sleep(400); await h.ev(() => window.__party.lobby.start());
  for (const c of cs) { await until(() => c.has('[data-gouhero="tie"]')); await flat(c); } if (!play) return;
  for (const c of cs) await c.ev(() => window.__party.x('gouPickHero')('tie')); await until(async () => (await el(h)) > 0.3);
}
// 半个 emoji（落单的 surrogate）：画面上会变成 �
const HALF = '[\\uD800-\\uDBFF](?![\\uDC00-\\uDFFF])|(?<![\\uD800-\\uDBFF])[\\uDC00-\\uDFFF]';
const watch = c => c.ev(h => { const re = new RegExp(h), p = CanvasRenderingContext2D.prototype, f = p.fillText; window.__half = []; window.__txt = []; p.fillText = function (t, ...a) { const s = String(t); if (re.test(s) && !window.__half.includes(s)) window.__half.push(s); if (window.__txt.length < 4000) window.__txt.push(s); return f.call(this, t, ...a); }; }, HALF);
const dom = c => c.ev(h => { const re = new RegExp(h), out = [], w = document.createTreeWalker(document.body, 4); while (w.nextNode()) { const s = w.currentNode.nodeValue; if (re.test(s)) out.push(s.trim().slice(0, 40)); } return out; }, HALF);
(async () => {
  await boot({ lat: 40 });
  if (part('names')) {
    const h = await client('Jia'), code = await h.ev(() => window.__party.x('code')), a = await client('abc🔥d🎉x', { room: code }); await until(async () => (await h.ev(() => window.__party.state().players.length)) === 2);
    await go(h, [h, a], 'duel', false); await sleep(500); say('names: pick screen of the duel', !(await dom(h)).length, await dom(h));
    await watch(h); for (const c of [h, a]) await c.ev(() => window.__party.x('gouPickHero')('tie')); await until(async () => (await el(h)) > 0.5); await sleep(300); const q = await h.ev(() => window.__half), n = await h.ev(() => window.__txt.length); say('names: over the head in the match', n > 0 && !q.length, [n, q]); say('names: score line', !(await dom(h)).length, await dom(h));
    await h.ev(() => window.__party.lobby.toLobby()); await sleep(500); await go(h, [h, a], 'ffa'); await sleep(400); say('names: free for all', !(await dom(h)).length && !(await h.ev(() => window.__half)).length, [await dom(h), await h.ev(() => window.__half)]);
    await h.page.context().close(); await a.page.context().close();
  }
  if (part('back')) {
    const h = await client('Jia'), code = await h.ev(() => window.__party.x('code')), a = await client('小明', { room: code }), ia = await id(a); await until(async () => (await h.ev(() => window.__party.state().players.length)) === 2);
    await go(h, [h, a], 'ffa'); const e0 = await el(h), e1 = await el(a); say('back: clocks agree at the start', Math.abs(e0 - e1) < 1, [e0, e1]);
    await until(async () => (await el(a)) > 7); await a.ev(() => { const m = window.__party.x('gou').me; m.inv = 0; m.hp = 35; m.x = 905; m.y = 700; }); await sleep(1300);
    await a.page.reload(); await until(() => a.ev(() => !!window.__party.x('gou'))); await flat(a); await sleep(1600);
    const r = await a.ev(() => { const x = window.__party.x, m = x('gou').me; return { hp: Math.round(m.hp), x: Math.round(m.x), y: Math.round(m.y), live: x('gouLive')() }; }), c0 = await el(h), c1 = await el(a);
    say('back: same clock as the other phone', Math.abs(c0 - c1) < 1.2, [+c0.toFixed(1), +c1.toFixed(1)]); say('back: no second countdown, can play at once', r.live, r); say('back: health is not full again', r.hp === 35, r.hp); say('back: stands where he was', Math.hypot(r.x - 905, r.y - 700) < 12, [r.x, r.y]);
    const seen = await h.ev(i => Math.round(window.__party.x('gouOf')(i).hp), ia); say('back: other phone agrees about the health', seen === 35, seen);
    const l = await client('迟到', { room: code }); await until(() => l.ev(() => !!window.__party.x('gou'))); await flat(l); await sleep(2200); const d0 = await el(h), d1 = await el(l); say('back: somebody who comes in late sees the right clock', Math.abs(d0 - d1) < 1.2, [+d0.toFixed(1), +d1.toFixed(1)]);
    // 房主自己重新整理：时间也接下去（时间到是房主判的）
    await h.page.reload(); await until(() => h.ev(() => !!window.__party.x('gou'))); await flat(h); await sleep(1600); const f0 = await el(h), f1 = await el(a); say('back: host reloads, clock goes on', Math.abs(f0 - f1) < 1.2, [+f0.toFixed(1), +f1.toFixed(1)]);
    // 下一局：大家重新满血、时间从头
    await a.ev(() => { const m = window.__party.x('gou').me; m.inv = 0; m.hp = 0; }); await until(async () => (await h.ev(() => window.__party.state().g.round)) === 2); await until(async () => (await el(h)) > 0.4 && (await el(a)) > 0.2); const g0 = await el(h), g1 = await el(a), hp = await a.ev(() => window.__party.x('gou').me.hp); say('back: next round starts fresh', hp === 100 && g0 < 3 && Math.abs(g0 - g1) < 1, [hp, +g0.toFixed(1), +g1.toFixed(1)]);
  }
  const two = async (n1 = 'Jia', n2 = '小明') => { const h = await client(n1), code = await h.ev(() => window.__party.x('code')), a = await client(n2, { room: code }); await until(async () => (await h.ev(() => window.__party.state().players.length)) === 2); return [h, a, code]; };
  const shut = async (...cs) => { for (const c of cs) await c.page.context().close().catch(() => {}); };
  if (part('alone')) { // 一个人跟电脑打：房主重开，电脑的血也不会补满，自己的冷却也还在
    const h = await client('Jia'); await go(h, [h], 'ffa'); await until(async () => (await el(h)) > 5);
    const b = await h.ev(() => { const x = window.__party.x, g = x('gou'), id = Object.keys(g.bots)[0]; g.bots[id].hp = 20; g.bots[id].stun = 9; g.me.inv = 0; g.me.hp = 41; g.me.x = 200; g.me.y = 900; g.me.fcd = 9; return id; }); await sleep(200); const e0 = await el(h);
    await h.page.reload(); await until(() => h.ev(() => !!window.__party.x('gou'))); await flat(h); await sleep(400); const r = await h.ev(b => { const x = window.__party.x, g = x('gou'); return { me: g.me.hp, bot: g.bots[b] && g.bots[b].hp, el: x('gouEl')(x('gouG')()), f: g.me.fcd, live: x('gouLive')() }; }, b);
    say('alone: my health after a reload', r.me <= 41 && r.me > 0, r); say('alone: the computer is not healed', r.bot === 20, r); say('alone: clock goes on', r.el > e0 && r.el < e0 + 8 && r.live, [e0, r.el]); say('alone: dash still cooling down', r.f > 4 && r.f <= 9, r.f); await shut(h);
  }
  if (part('leave')) { // 房主在选钩子的画面走掉；最后一击在演的时候有人走掉
    { const [h, a, code] = await two(), c = await client('阿华', { room: code }); await until(async () => (await a.ev(() => window.__party.state().players.length)) === 3); await go(h, [h, a, c], 'ffa', false); await shut(h);
      for (const q of [a, c]) await q.ev(() => window.__party.x('gouPickHero')('yue')); const t0 = Date.now(), ok = await until(() => a.ev(() => window.__party.state().g.ph === 'play'), 40000); say('leave: host gone in the pick screen, the others still start', !!ok, Math.round((Date.now() - t0) / 1000) + ' s'); await until(async () => (await el(a)) > 0.3); say('leave: both can play', await a.ev(() => window.__party.x('gouLive')()) && (await until(() => c.ev(() => window.__party.x('gouLive')()), 5000)));
      const over = await until(() => a.ev(() => { const g = window.__party.state().g; return g.round > 1 || Object.keys(g.dead || {}).length === 1; }), 25000); say('leave: the one who left is out, not standing there', !!over); await shut(a, c); }
    for (const who of ['host', 'loser']) { const [h, a] = await two(), ih = await id(h), ia = await id(a); await go(h, [h, a], 'ffa'); await h.ev(([w, l]) => window.__party.save(st => { st.g.wins = { [w]: 2, [l]: 1 }; st.g.round = 4; }), who === 'host' ? [ia, ih] : [ih, ia]);
      for (const q of [h, a]) await until(async () => (await el(q)) > 0.4 && q.ev(() => window.__party.x('gou').round === 4)); const L = who === 'host' ? h : a, S = who === 'host' ? a : h; await L.ev(o => { const m = window.__party.x('gou').me; m.inv = 0; m.hp = 0; m.lastBy = o; m.lastK = 'h'; }, who === 'host' ? ia : ih); await until(() => S.ev(() => window.__party.state().g.ph === 'over')); await sleep(700); await shut(L);
      const card = await until(() => S.ev(() => { const e = document.querySelector('.endcard'); return e && getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > 0.9 && e.textContent; }), 12000); say(`leave: ${who} closes the page during the last hit, the card still comes`, !!card && card.includes('赢了'), String(card).slice(0, 40)); const ag = await until(() => S.ev(() => !!document.querySelector('#gouAgain')), 30000); say(`leave: ${who} gone, can start again`, !!ag); await shut(S); }
  }
  if (part('sleep')) { // 换局的时候锁屏 4 秒：醒来时间跟别人一样，不会自己再数一次 3 2 1
    const [h, a] = await two(); await go(h, [h, a], 'ffa'); await sleep(500); await a.ev(() => cancelAnimationFrame(window.__party.x('gou').raf)); await h.ev(() => { const m = window.__party.x('gou').me; m.inv = 0; m.hp = 0; }); await until(async () => (await h.ev(() => window.__party.state().g.round)) === 2); await sleep(5200);
    await a.ev(() => { const x = window.__party.x, g = x('gou'), f = () => { if (x('gou') !== g) return; x('gouFrame')(); g.raf = requestAnimationFrame(f); }; g.raf = requestAnimationFrame(f); }); await sleep(900); const e0 = await el(h), e1 = await el(a); say('sleep: same clock after waking up in a new round', Math.abs(e0 - e1) < 0.8, [+e0.toFixed(1), +e1.toFixed(1)]); say('sleep: can play', await a.ev(() => window.__party.x('gouLive')())); await shut(h, a);
  }
  if (part('tie')) { // 时间到血一样 = 平手，没有人加分，下一局照样开
    const [h, a] = await two(); await go(h, [h, a], 'ffa'); for (const q of [h, a]) await q.ev(() => { window.__party.x('GOU').R_TIME = 5; }); for (const q of [h, a]) await until(async () => (await q.ev(() => window.__party.state().g.round)) === 2, 15000); const g = await a.ev(() => { const g = window.__party.state().g; return [g.round, g.rw, JSON.stringify(g.wins), g.ph]; }); say('tie: nobody gets the point', g[0] === 2 && g[1] === null && g[2] === '{}' && g[3] === 'play', g); for (const q of [h, a]) await until(async () => (await el(q)) > 0.2); say('tie: next round is playable on both', await h.ev(() => window.__party.x('gouLive')()) && await a.ev(() => window.__party.x('gouLive')())); await shut(h, a);
  }
  if (part('agree')) { // 勾到人：两台手机看到一样的血、一样的位置；没勾到的那边也没有扣血
    const [h, a] = await two(), ih = await id(h), ia = await id(a); await go(h, [h, a], 'duel'); await until(async () => (await el(h)) > 1.6 && (await el(a)) > 1.6); const at = async (c, x, y) => c.ev(([x, y]) => { const m = window.__party.x('gou').me; Object.assign(m, { x, y, inv: 0, hp: 100, stun: 0, pull: null, hcd: 0, wind: null }); }, [x, y]);
    const see = async () => { const f = i => { const x = window.__party.x, p = x('gouOf')(i); return [Math.round(p.x), Math.round(p.y), Math.round(p.hp)]; }; return { hSeesA: await h.ev(f, ia), aSeesA: await a.ev(f, ia), hSeesH: await h.ev(f, ih), aSeesH: await a.ev(f, ih) }; }, near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d && p[2] === q[2];
    let good = 0; const all = []; for (let k = 0; k < 4; k++) { await at(h, 500, 400 + k * 60); await at(a, 850, 400 + k * 60); await sleep(500); await h.ev(() => { const x = window.__party.x; x('gouAimStart')('test', null, 'h'); x('gouAimDrag')(0); x('gouFire')(); }); await sleep(1500); const s = await see(); all.push(s); if (near(s.hSeesA, s.aSeesA, 12) && near(s.hSeesH, s.aSeesH, 12) && s.aSeesA[2] === 65) good++; } say('agree: hook lands, both phones show the same', good === 4, all);
    await at(h, 500, 400); await at(a, 850, 640); await sleep(500); await h.ev(() => { const x = window.__party.x; x('gouAimStart')('test', null, 'h'); x('gouAimDrag')(0); x('gouFire')(); }); await sleep(1500); const s = await see(); say('agree: a miss is a miss on both', s.aSeesA[2] === 100 && s.hSeesA[2] === 100, s); await shut(h, a);
  }
  if (part('fit')) { // 直的横的：摇杆、按钮、上面那排、菜单键不可以叠在一起；打完的画面按钮按得到
    const [h, a] = await two('Jia', '名字很长的朋友'), ih = await id(h), ia = await id(a), Z = [[375, 667], [390, 844], [667, 375], [844, 390], [932, 430], [1366, 768]];
    for (const mode of ['ffa', 'team', 'duel']) { await h.ev(() => { if (window.__party.state().phase !== 'lobby') window.__party.lobby.toLobby(); }); await sleep(500); await go(h, [h, a], mode); await h.ev(() => { window.__party.x('GOU').R_TIME = 900; const m = window.__party.x('gou').me; m.clk = 1; });
      for (const [w, H] of Z) { await h.page.setViewportSize({ width: w, height: H }); await sleep(700); const o = await h.ev(() => { const g = window.__party.x('gou'), R = g.canvas.getBoundingClientRect(), B = [], bad = []; for (const q of ['#gouJoy', '#gouH', '#gouP', '#gouF', '#gouC']) { const e = document.querySelector(q), r = e.getBoundingClientRect(); if (!r.width) { bad.push(q + ' missing'); continue; } B.push({ n: q, x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }); if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push(q + ' off screen'); }
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (Math.hypot(B[i].x - B[j].x, B[i].y - B[j].y) < B[i].r + B[j].r - 1) bad.push(B[i].n + ' on ' + B[j].n);
        const box = (g.boxes || []).map(b => ({ n: b.n, l: b.x + R.left, t: b.y + R.top, r: b.x + b.w + R.left, b: b.y + b.h + R.top })), tb = [...document.querySelectorAll('.stage .top button, #menuBtn2, #micBtn2')].map(e => { const r = e.getBoundingClientRect(); return { n: e.id || e.className, l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width }; }).filter(x => x.w);
        for (const b of [...box, ...tb]) for (const c of B) { const dx = Math.max(b.l - c.x, 0, c.x - b.r), dy = Math.max(b.t - c.y, 0, c.y - b.b); if (Math.hypot(dx, dy) < c.r - 1) bad.push(b.n + ' on ' + c.n); }
        for (const b of box) { if (b.l < -1 || b.r > innerWidth + 1) bad.push(b.n + ' cut'); for (const c of tb) if (b.l < c.r - 1 && b.r > c.l + 1 && b.t < c.b - 1 && b.b > c.t + 1) bad.push(b.n + ' on ' + c.n); } for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) if (box[i].l < box[j].r - 1 && box[i].r > box[j].l + 1 && box[i].t < box[j].b - 1 && box[i].b > box[j].t + 1) bad.push(box[i].n + ' on ' + box[j].n); return bad; });
        say(`fit: ${mode} ${w}x${H}`, !o.length, o.length ? o : null); } await h.page.setViewportSize({ width: 390, height: 760 }); }
    await h.ev(([w, l]) => window.__party.save(st => { const g = st.g; g.wins = { [w]: 1, [l]: 0 }; g.rw = w; g.dead = { [l]: 1 }; window.__party.x('gouOver')(st); }), [ih, ia]); await until(() => h.ev(() => { const e = document.querySelector('.endcard'); return e && getComputedStyle(e).visibility === 'visible'; }), 12000); await sleep(900);
    for (const [w, H] of Z) { await h.page.setViewportSize({ width: w, height: H }); await sleep(500); const o = await h.ev(() => { const bad = [], c = document.querySelector('.endcard'), r = c.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth + 1) bad.push('card sticks out'); for (const q of ['#gouAgain', '#gouLobby']) { const e = document.querySelector(q); e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (!t || !(t === e || e.contains(t))) bad.push(q + ' cannot be pressed'); } return bad; }); say(`fit: results ${w}x${H}`, !o.length, o.length ? o : null); } await shut(h, a);
  }
  const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.error('t_hook_qa failed', String(e.stack || e).slice(0, 600)); process.exit(1); });
