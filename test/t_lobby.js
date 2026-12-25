// 🧩 大厅：有人进来 / 断线 / 换游戏，只换有变的地方。按到一半不会白按，不闪，不跳。线上旧版会白按 = FAIL
const { boot, client, sleep, done, pick } = require('./lib');
let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms = 8000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await sleep(100); } return v; };
(async () => {
  await boot({ lat: 30 }); const h = await client('Jia'), code = (await h.st()).code, a = await client('小明', { room: code }); await until(async () => (await h.st()).players.length === 2); await sleep(600);
  // 记住现在的格子，看之后有几格是新做的
  const mark = c => c.ev(() => { window.__m = [...document.querySelectorAll('#app *')]; window.__add = 0; if (window.__mo) window.__mo.disconnect(); window.__mo = new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) window.__add += 1 + n.querySelectorAll('*').length; }))); window.__mo.observe(document.querySelector('#app'), { childList: true, subtree: true }); });
  const added = c => c.ev(() => ({ add: window.__add, all: window.__m.length, tiles: window.__m.filter(e => e.classList.contains('gt')).every(e => e.isConnected) }));
  await pick(a); await pick(h); // 两个人都在「换游戏」那一页
  await a.ev(() => window.scrollTo(0, 500)); await a.ev(() => { const c = document.querySelector('.cats'); c.scrollLeft = 120; }); const p0 = await a.ev(() => [window.scrollY, document.querySelector('.cats').scrollLeft]);
  await mark(a); await h.ev(() => window.__party.lobby.bot()); await until(async () => (await a.st()).players.length === 3); await sleep(500);
  const r = await added(a); say('one player joins: under 60 new elements, all tiles stay', r.add < 60 && r.tiles, JSON.stringify(r)); 
  const p1 = await a.ev(() => [window.scrollY, document.querySelector('.cats').scrollLeft]); say('nothing scrolled', p0.join() === p1.join(), p0 + ' > ' + p1);
  // 回房间：新的人在；再有人进来，也只加他那一格
  await pick(a, false); say('the new player is on the screen', await a.ev(() => document.querySelectorAll('.plist .pp[data-pp], .plist .pp:not(.add)').length === 3)); await mark(a); await h.ev(() => window.__party.lobby.bot()); await until(async () => (await a.st()).players.length === 4); await sleep(500); { const q = await added(a); say('room page: one more player, under 60 new elements', q.add > 0 && q.add < 60, JSON.stringify(q)); } await h.ev(() => { const l = window.__party.state().players.filter(p => p.bot); window.__party.lobby.kick(l[l.length - 1].id); }); await until(async () => (await a.st()).players.length === 3); await pick(a);
  // 房主按到一半（手指还没放开），刚好有人进来
  await h.ev(() => { window.scrollTo(0, 400); }); await sleep(200); const box = await h.ev(() => { const t = [...document.querySelectorAll('#allTiles .gt:not(.hide)')].find(e => { const b = e.getBoundingClientRect(); return b.top > 250 && b.bottom < 600; }); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, k: t.dataset.game }; });
  await h.page.mouse.move(box.x, box.y); await h.page.mouse.down(); const c = await client('阿强', { room: code }); await until(async () => (await h.st()).players.length === 4); await sleep(500); await h.page.mouse.up(); await sleep(500);
  say('a tap that was under way still counts', (await h.st()).game === box.k && (await h.has('#gsBox')), box.k + ' ' + (await h.st()).game);
  await h.click('#gsX'); say('selected tile is right on every phone', (await until(async () => (await a.ev(() => { const s = [...document.querySelectorAll('.gt.sel')]; return s.length === 1 && s[0].dataset.game; })) === box.k)) === true);
  // 有人走了
  await mark(a); await c.ev(() => window.__party.lobby.leave()); await sleep(300); const cid = await h.ev(() => (window.__party.state().players.find(p => p.name === '阿强') || {}).id); if (cid) await h.ev(i => window.__party.lobby.kick(i), cid); await until(async () => (await a.st()).players.length === 3); await sleep(400);
  const r2 = await added(a); await pick(a, false); say('one leaves: tiles stay, his face is gone', r2.tiles && r2.add < 60 && !(await a.ev(() => document.querySelector('.plist').innerText.includes('阿强'))), JSON.stringify(r2));
  // 画面跟整个重画的一模一样（没有留下旧东西）
  for (const [n, x] of [['host', h], ['guest', a]]) { const same = await x.ev(() => { const norm = () => { const d = document.querySelector('#app').cloneNode(true); d.querySelectorAll('[style=""]').forEach(e => e.removeAttribute('style')); return d.innerHTML; }; const p = norm(); window.__party.x('invalidate')(); window.__party.x('render')(); const q = norm(); let i = 0; while (i < p.length && p[i] === q[i]) i++; return p === q ? true : p.slice(Math.max(0, i - 60), i + 60) + ' <> ' + q.slice(Math.max(0, i - 60), i + 60); }); say(n + ': patched lobby equals a full redraw', same === true, same === true ? '' : same); }
  // 按钮照常：分类、搜索、叫朋友、菜单
  await h.click('.cat[data-cat="动作"]'); await h.ev(() => window.__party.lobby.bot()); await sleep(500); say('category stays after an update', await h.ev(() => document.querySelector('.cat.on').dataset.cat === '动作' && document.querySelectorAll('#allTiles .gt:not(.hide)').length > 5)); await h.click('#invite'); say('invite opens', await h.has('#ivBox')); await h.click('#ivX'); await h.click('#menuBtn'); say('menu opens', await h.has('#menuBox')); await h.click('#menuX');
  await h.ev(() => window.__party.lobby.pickGame('c4')); await sleep(300); await h.ev(() => window.__party.lobby.start()); await until(async () => (await a.st()).phase === 'play'); await h.ev(() => window.__party.lobby.toLobby()); await until(async () => a.has('.lobby')); await pick(a); say('back from a game: lobby is complete', (await a.ev(() => document.querySelectorAll('#allTiles .gt').length)) > 50);
  await a.shot('lobby_patch'); const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.error(e); process.exit(1); });
