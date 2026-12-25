// 🪝 勾勾乐：玩的人会碰到的小毛病。node test/t_hook_qa.js [names|back]（不写 = 全部）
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
  const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.error('t_hook_qa failed', String(e.stack || e).slice(0, 600)); process.exit(1); });
