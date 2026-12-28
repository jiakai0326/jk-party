// ✏️ 超级管理像 iPhone 那样编辑大厅排版（src/adminedit.js）：长按 / 按钮进编辑、✕ 移除、托盘放回来、拖着换位置、☆ 精选、👑 大卡、恢复默认、不是超级管理的人碰不到
const { boot, client, sleep, done, pick: page2 } = require('./lib');
const path = require('path');
let fails = 0;
const say = (t, ok, x = '') => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + t, x); };
const keys = c => c.ev(() => [...document.querySelectorAll('#allTiles .gt:not(.hide)')].map(t => t.dataset.game));
const allKeys = c => c.ev(() => [...document.querySelectorAll('#allTiles .gt')].map(t => t.dataset.game));
// 格子正中间在画面上的位置（抖动中也可以）；先滑到看得到
const at = async (c, sel, into = true) => { if (into) { await c.ev(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center', behavior: 'instant' }); }, sel); await sleep(80); } return c.ev(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel); };
const tap = async (c, sel, w = 450) => { const p = await at(c, sel); if (!p) throw new Error('no ' + sel); await c.page.touchscreen.tap(p.x, p.y); await sleep(w); };
const cdp = async c => c._cdp || (c._cdp = await c.page.context().newCDPSession(c.page));
const touch = async (c, type, x, y) => (await cdp(c)).send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(y) }] });
const glide = async (c, a, b, n = 10, ms = 25) => { for (let i = 1; i <= n; i++) { await touch(c, 'touchMove', a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n); await sleep(ms); } };
const pick = async (c, k) => { if (!(await c.has(`[data-aeh="${k}"]`))) await tap(c, tile(k), 500); }; // 点一下游戏：下面出现它的按钮
const tile = k => `#allTiles .gt[data-game="${k}"]`;
const cfg = srv => Object.fromEntries(srv.db.party_config.map(r => [r.k, r.v]));
const reload = async c => { await c.page.reload(); try { await c.page.waitForSelector('.lobby', { timeout: 12000 }); } catch (e) { console.log('RELOAD STUCK', c.name, await c.ev(() => document.body.innerText.slice(0, 300).replace(/\n/g, ' | '))); await c.shot('ae_stuck'); throw e; } await sleep(900); await page2(c); };

(async () => {
  const srv = await boot({ lat: 40 });
  const h = await client('Jia Kai'); const code = (await h.st()).code;
  const s = await client('shuaideman', { room: code, acct: true }), b = await client('小明', { room: code }); await sleep(1300); for (const c of [h, s, b]) await page2(c); // 编排在「换游戏」那一页
  const N = await s.ev(() => Object.keys(window.__party.GAMES).length);

  // ── 谁看得到 ──
  say('edit button: admin only', (await s.has('#aeEdit')) && !(await h.has('#aeEdit')) && !(await b.has('#aeEdit')));
  say('no edit controls before edit mode', !(await s.has('.aex')) && !(await s.has('.aebar')));
  const def0 = await allKeys(s);
  say('default layout: flagship first', def0[0] === 'escape' && (await s.has(tile('escape') + '.wide')), def0.slice(0, 4).join(','));

  // ── 不是超级管理：长按没有东西，照旧打开游戏说明 ──
  let p = await at(b, tile('spy')); await touch(b, 'touchStart', p.x, p.y); await sleep(750); await touch(b, 'touchEnd'); await sleep(500);
  say('non-admin long-press: no edit mode', !(await b.has('.aebar')) && !(await b.has('.aex')) && !(await b.ev(() => window.__party.ui().ae)));
  say('non-admin tap still opens the game sheet', await b.has('#gsBox')); if (await b.has('#gsX')) await b.click('#gsX', 300);

  // ── 超级管理：长按半秒进编辑 ──
  p = await at(s, tile('escape')); await touch(s, 'touchStart', p.x, p.y); await sleep(300);
  say('long-press: not yet at 0.3 s', !(await s.has('.aebar')));
  await sleep(450); for (let i = 0; i < 25 && !(await s.has('.aebar')); i++) await sleep(100);
  say('long-press 0.5 s -> edit mode (finger still down)', (await s.has('.aebar')) && (await s.has('.lobby.aeon')));
  await touch(s, 'touchEnd'); await sleep(500);
  say('release after long-press does not open the game sheet', !(await s.has('#gsBox')));
  say('tiles jiggle + have ✕ and ☆', (await s.ev(k => getComputedStyle(document.querySelector(k)).animationName, tile('spy'))) === 'aejig' && (await s.ev(() => document.querySelectorAll('#allTiles .gt .aex').length)) === def0.length && (await s.has(tile('spy') + ' .aes')));
  say('edit mode: search hidden, start bar replaced by help', (await s.ev(() => getComputedStyle(document.querySelector('.gsearch')).display)) === 'none' && !(await s.has('#sbInfo')) && (await s.has('.aeact')));
  say('others see nothing of edit mode', !(await h.has('.aebar')) && !(await b.has('.aex')));
  await s.shot('ae_edit_portrait');
  await tap(s, '#aeDone');
  say('完成 exits', !(await s.has('.aebar')) && !(await s.has('.aex')) && (await s.has('#aeEdit')) && (await s.ev(() => getComputedStyle(document.querySelector('.gsearch')).display)) !== 'none');
  // 一滑就不是长按（在滑页面）
  await s.ev(() => window.scrollTo(0, 0)); p = await at(s, tile('spy'), false); const y0 = await s.ev(() => window.scrollY);
  await touch(s, 'touchStart', p.x, p.y); await glide(s, p, { x: p.x, y: p.y - 180 }, 8, 20); await sleep(600); await touch(s, 'touchEnd'); await sleep(400);
  say('swipe on a tile scrolls, does not enter edit mode', !(await s.has('.aebar')) && (await s.ev(() => window.scrollY)) > y0 + 60, 'scrollY ' + (await s.ev(() => window.scrollY)));
  if (await s.has('#gsX')) await s.click('#gsX', 300);

  // ── 按钮进编辑 + ✕ 移除 ──
  await s.ev(() => window.scrollTo(0, 0)); await s.click('#aeEdit', 500);
  say('button -> edit mode', (await s.has('.aebar')) && (await s.has('.aex')));
  say('tray empty at first', (await s.has('.aetray')) && !(await s.has('[data-aeback]')) && (await s.has('#aeReset')));
  await tap(s, tile('wyr') + ' .aex', 1500);
  say('✕ hides the game for the admin', !(await s.has(tile('wyr'))) && (await s.has('[data-aeback="wyr"]')));
  say('saved in party_config.hidden', JSON.stringify(cfg(srv).hidden) === '{"list":["wyr"]}', JSON.stringify(cfg(srv).hidden));
  say('other phones in the room: gone without reloading', !(await h.has(tile('wyr'))) && !(await b.has(tile('wyr'))));
  await reload(b); say('gone for a second client after refresh', !(await b.has(tile('wyr'))) && (await allKeys(b)).length === N - 1);
  // 现在选着的游戏：移除了还留着能玩
  const cur = (await h.st()).game; await tap(s, tile(cur) + ' .aex', 1300);
  say('hiding the selected game keeps it playable', (await h.has(tile(cur))) && (await s.has('[data-aeback="' + cur + '"]')), cur);
  await s.shot('ae_tray_portrait', true);
  // ── 托盘放回来 ──
  await tap(s, '[data-aeback="wyr"]', 1500); await tap(s, '[data-aeback="' + cur + '"]', 1500);
  say('tray: tap puts it back (admin + others)', (await s.has(tile('wyr'))) && (await h.has(tile('wyr'))) && (await b.has(tile('wyr'))) && !(await s.has('[data-aeback]')));
  say('back in its old place', JSON.stringify(await allKeys(s)) === JSON.stringify(def0));
  say('hidden list empty again', JSON.stringify(cfg(srv).hidden) === '{"list":[]}');

  // ── 拖：鼠标 ──
  let o = await keys(s); const A = o[7], B = o[2];
  let pa = await at(s, tile(A)), pb = await at(s, tile(B), false);
  await s.page.mouse.move(pa.x, pa.y); await s.page.mouse.down(); for (let i = 1; i <= 12; i++) { await s.page.mouse.move(pa.x + ((pb.x - pa.x) * i) / 12, pa.y + ((pb.y - pa.y) * i) / 12); await sleep(25); }
  say('dragging: tile lifted, others already moved (live reflow)', (await s.has(tile(A) + '.aedrag')) && (await keys(s)).indexOf(A) === 2);
  await s.shot('ae_drag_portrait');
  await s.page.mouse.up(); await sleep(1500);
  let o2 = await keys(s);
  say('mouse drag: tile moved to the new place', o2.indexOf(A) === 2 && o2.indexOf(B) === 3 && o2.length === o.length, A + ' -> ' + o2.indexOf(A));
  say('drag does not select / open anything', !(await s.has('#gsBox')) && !(await s.has('.aeh')));
  say('order saved in party_config.featured.order', Array.isArray(cfg(srv).featured.order) && cfg(srv).featured.order.length === N && cfg(srv).featured.order.indexOf(A) === 2, (cfg(srv).featured.order || []).slice(0, 5).join(','));
  say('another phone sees the new order without reloading', JSON.stringify(await keys(b)) === JSON.stringify(o2) && JSON.stringify(await keys(h)) === JSON.stringify(o2));
  // ── 拖：手指（按住 0.25 秒拿起来，页面不能跟着滑）──
  o = await keys(s); const C = o[4], D = o[6]; // 格子大了：再远就到下面边缘，页面会自己滑（那个下面另外测）
  pa = await at(s, tile(C)); pb = await at(s, tile(D), false); const sy = await s.ev(() => window.scrollY);
  await touch(s, 'touchStart', pa.x, pa.y); await sleep(320);
  say('touch hold picks the tile up', await s.has(tile(C) + '.aedrag'));
  await glide(s, pa, pb, 12, 25); await touch(s, 'touchEnd'); await sleep(1500);
  o2 = await keys(s);
  say('touch drag: tile moved', o2.indexOf(C) === 6 && o2.indexOf(D) === 5, C + ' -> ' + o2.indexOf(C));
  say('page did not scroll while dragging', Math.abs((await s.ev(() => window.scrollY)) - sy) < 3);
  // 编辑中快快一滑 = 滑页面，不是拖
  pa = await at(s, tile(o2[6])); const sy2 = await s.ev(() => window.scrollY);
  await touch(s, 'touchStart', pa.x, pa.y); await glide(s, pa, { x: pa.x, y: pa.y - 160 }, 8, 15); await touch(s, 'touchEnd'); await sleep(500);
  say('quick swipe in edit mode scrolls, order unchanged', (await s.ev(() => window.scrollY)) > sy2 + 50 && JSON.stringify(await keys(s)) === JSON.stringify(o2));
  // 拖到下面边缘：页面自己滑
  await s.ev(() => window.scrollTo(0, 0)); await sleep(100); o = await keys(s); pa = await at(s, tile(o[3]), false);
  const barTop = await s.ev(() => document.querySelector('.aeact').getBoundingClientRect().top);
  await touch(s, 'touchStart', pa.x, pa.y); await sleep(320); await glide(s, pa, { x: pa.x, y: barTop - 12 }, 8, 20); await sleep(1300);
  const sc = await s.ev(() => window.scrollY); await touch(s, 'touchEnd'); await sleep(1500);
  o2 = await keys(s);
  say('auto-scroll near the bottom edge', sc > 200, 'scrollY ' + sc);
  say('dropped further down after auto-scroll', o2.indexOf(o[3]) > 12, o[3] + ' -> ' + o2.indexOf(o[3]));
  // 重新载入：顺序还在；新来的人也一样
  const saved = await allKeys(s);
  await reload(s); say('order persists after reload (admin)', JSON.stringify(await allKeys(s)) === JSON.stringify(saved) && !(await s.has('.aebar')));
  await reload(b); say('order persists after reload (other)', JSON.stringify(await allKeys(b)) === JSON.stringify(saved));
  // 长按进编辑，手指不放直接拖
  await s.ev(() => window.scrollTo(0, 0)); o = await keys(s); pa = await at(s, tile(o[4]), false); pb = await at(s, tile(o[1]), false); // 第 5 格以后在画面外面，手指按不到
  await touch(s, 'touchStart', pa.x, pa.y); await sleep(700); await glide(s, pa, pb, 10, 25); await touch(s, 'touchEnd'); await sleep(1500);
  o2 = await keys(s);
  say('long-press then drag in one go', (await s.has('.aebar')) && o2.indexOf(o[4]) === 1, o[4] + ' -> ' + o2.indexOf(o[4]));

  // ── ☆ 精选 ──
  const feat = c => c.ev(() => window.__party.x('featList')());
  let f0 = await feat(b);
  say('wyr starts in 精选, uno does not', f0.includes('wyr') && !f0.includes('uno'));
  await tap(s, tile('wyr') + ' .aes', 1300); await tap(s, tile('uno') + ' .aes', 1500);
  let f1 = await feat(b);
  say('☆ toggle: wyr out, uno in (other phone)', !f1.includes('wyr') && f1.includes('uno') && f1.length === f0.length);
  await b.click('[data-cat="⭐ 精选"]', 400);
  say('精选 tab on the other phone shows it', (await keys(b)).includes('uno') && !(await keys(b)).includes('wyr'));
  await b.click('[data-cat="全部"]', 400);
  say('star badge shows the state', (await s.has(tile('uno') + ' .aes.on')) && !(await s.has(tile('wyr') + ' .aes.on')));
  // 这一版新的游戏以前拿不出精选，现在可以
  const fresh = (await s.ev(() => Object.keys(window.__party.GAMES).filter(k => window.__party.GAMES[k].fresh === 3 && k !== 'escape')))[0];
  await tap(s, tile(fresh) + ' .aes', 1300);
  say('a "new" game can be taken out of 精选', !(await feat(b)).includes(fresh), fresh);
  await tap(s, tile(fresh) + ' .aes', 1300);

  // ── 👑 大卡 ──
  await pick(s, 'spy');
  say('tap a tile in edit mode: action bar, no game sheet', (await s.has('.aeh')) && (await s.has('[data-aeh="spy"]')) && !(await s.has('#gsBox')) && (await s.has(tile('spy') + '.aek')));
  await s.shot('ae_action_portrait');
  await tap(s, '[data-aeh="spy"]', 1500);
  const wide = c => c.ev(() => [...document.querySelectorAll('#allTiles .gt.wide')].map(t => t.dataset.game).join(','));
  say('flagship changed to spy (admin + others), first tile', (await wide(s)) === 'spy' && (await wide(b)) === 'spy' && (await wide(h)) === 'spy' && (await allKeys(b))[0] === 'spy');
  say('old flagship is a normal tile, still in 精选', !(await s.has(tile('escape') + '.wide')) && (await feat(b)).includes('escape'));
  say('hero saved', cfg(srv).featured.hero === 'spy');
  await pick(s, 'spy'); await tap(s, '[data-aeh="spy"]', 1500);
  say('no flagship at all', (await wide(s)) === '' && (await wide(b)) === '' && cfg(srv).featured.hero === '');
  await reload(b); say('no flagship after reload', (await wide(b)) === '' && (await allKeys(b)).length === N);
  await pick(s, 'burger'); await tap(s, '[data-aeh="burger"]', 1500);
  say('flagship = burger', (await wide(s)) === 'burger' && (await wide(b)) === 'burger');

  // ── 横屏 ──
  await s.page.setViewportSize({ width: 760, height: 390 }); await sleep(700); await s.ev(() => window.scrollTo(0, 0)); await pick(s, 'kill');
  const vis = sel => s.ev(q => { const e = document.querySelector(q); if (!e) return false; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !!t && (t === e || e.contains(t)); }, sel);
  say('landscape: 完成 + action buttons on screen, not covered', (await vis('#aeDone2')) && (await vis('[data-aeh="kill"]')) && (await vis('.aeact [data-aex="kill"]')));
  await s.ev(() => window.scrollTo(0, 500)); await sleep(150);
  const room = await s.ev(() => document.querySelector('.aeact').getBoundingClientRect().top - Math.max(document.querySelector('.top') ? document.querySelector('.top').getBoundingClientRect().bottom : 0, document.querySelector('.gbar').getBoundingClientRect().bottom));
  say('landscape: room left to see tiles (top strip scrolls away)', room > 230, Math.round(room) + 'px');
  await s.shot('ae_edit_landscape');
  o = await keys(s); pa = await at(s, tile(o[11])); pb = await at(s, tile(o[9]), false);
  await touch(s, 'touchStart', pa.x, pa.y); await sleep(320); await glide(s, pa, pb, 10, 25); await s.shot('ae_drag_landscape'); await touch(s, 'touchEnd'); await sleep(1400);
  say('landscape: drag works', (await keys(s)).indexOf(o[11]) === 9, o[11] + ' -> ' + (await keys(s)).indexOf(o[11]));
  await tap(s, '#aeDone2', 500); say('landscape: 完成 at the bottom exits', !(await s.has('.aex')));
  await s.click('#aeEdit', 500);
  await s.ev(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(200); await s.shot('ae_tray_landscape');
  await s.page.setViewportSize({ width: 390, height: 760 }); await sleep(700);

  // ── 旧的超级管理表还可以用，不会把顺序盖掉 ──
  await s.ev(() => window.__party.lobby.setGameState('tug')); await sleep(1300); // tug：普通 → 精选
  say('old admin list still works and keeps order + hero', (await feat(b)).includes('tug') && Array.isArray(cfg(srv).featured.order) && cfg(srv).featured.hero === 'burger');

  // ── 不是超级管理：没有编辑画面、写不进 ──
  const before = JSON.stringify(srv.db.party_config);
  await b.ev(() => { window.__party.ui().ae = true; window.__party.x('render')(true); }); await sleep(300);
  say('non-admin forcing ui.ae: still no edit UI', !(await b.has('.aebar')) && !(await b.has('.aex')) && !(await b.has('.aetray')) && !(await b.has('#aeEdit')));
  const r1 = await b.ev(() => window.__party.x('aeCommit')({ hidden: ['spy'], order: ['spy'], hero: 'spy' })); await sleep(400);
  const r2 = await b.ev(async () => (await window.__party.x('sb').rpc('party_admin_set', { pw: 'guess', key: 'hidden', val: { list: ['spy'] } })).data);
  const r3 = await b.ev(async () => { const a = window.__party.x('admin'); a.ok = true; a.pw = 'guess'; const r = await window.__party.x('aeCommit')({ hidden: ['spy'] }); return r; }); await sleep(900);
  say('forged writes refused, nothing changed', r1 === false && r2 === false && r3 === false && JSON.stringify(srv.db.party_config) === before, [r1, r2, r3].join(','));
  say('forger gets the real layout back', (await b.has(tile('spy'))) && (await h.has(tile('spy'))));
  await b.ev(() => { const a = window.__party.x('admin'); a.ok = false; a.pw = ''; window.__party.ui().ae = false; window.__party.x('render')(true); });

  // ── 恢复默认排版（已移除的不变）──
  await tap(s, tile('liar') + ' .aex', 1300);
  await tap(s, '#aeReset', 1600);
  const d1 = await allKeys(s);
  say('reset: flagship + default order back', (await wide(s)) === 'escape' && d1[0] === 'escape' && JSON.stringify(d1) === JSON.stringify(def0.filter(k => k !== 'liar')), d1.slice(0, 4).join(','));
  say('reset: saved order / hero cleared, 精选 default', !cfg(srv).featured.order && cfg(srv).featured.hero == null && (await feat(b)).includes('wyr') && !(await feat(b)).includes('uno'));
  say('reset keeps removed games removed', !(await s.has(tile('liar'))) && (await s.has('[data-aeback="liar"]')) && !(await b.has(tile('liar'))));
  say('other phone back to default too', (await wide(b)) === 'escape');
  await tap(s, '[data-aeback="liar"]', 1300);
  await tap(s, '#aeDone', 500);

  // ── 出了编辑：大厅照旧 ──
  await tap(s, tile('spy'), 500); say('after edit: tile tap opens the game sheet', await s.has('#gsBox')); await s.click('#gsX', 300);
  await s.page.fill('#gSearch', '卧底'); await sleep(300); say('search still works', (await keys(s)).includes('spy') && (await keys(s)).length < 8);
  await s.page.fill('#gSearch', ''); await sleep(300); await s.click('[data-cat="合作"]', 400); say('categories still work', (await keys(s)).includes('crew') && !(await keys(s)).includes('spy')); await s.click('[data-cat="全部"]', 300);

  // ── 存的东西里有已经没有的游戏；以后新加的游戏 ──
  const known = def0.filter(k => !['uno', 'tug', 'gomoku'].includes(k)).reverse(); // uno / tug / gomoku 当作「存的时候还没有的游戏」
  srv.db.party_config = [{ k: 'hidden', v: { list: ['ghost1', 'c4'] } }, { k: 'featured', v: { list: ['ghost2', 'spy', 'crew', 7], order: ['ghost3', ...known, 'ghost4', known[0]], hero: 'ghost5' } }];
  const n = await client('新来的', { room: code }); await sleep(900); await page2(n);
  const nk = await allKeys(n), freshAll = await n.ev(() => Object.keys(window.__party.GAMES).filter(k => window.__party.GAMES[k].fresh === 3));
  say('unknown saved keys ignored, nothing missing', nk.length === N - 1 && !nk.some(k => /ghost/.test(k)) && !nk.includes('c4'), nk.length + '/' + N);
  say('missing hero -> default flagship', (await wide(n)) === 'escape' && nk[0] === 'escape');
  say('games not in the saved order appear at the end', nk.slice(-3).sort().join(',') === 'gomoku,tug,uno', nk.slice(-3).join(','));
  say('saved order respected', JSON.stringify(nk.slice(1, -3)) === JSON.stringify(known.filter(k => k !== 'escape' && k !== 'c4')));
  say('精选 = saved list only (known keys)', JSON.stringify(await feat(n)) === JSON.stringify(['escape', ...known.filter(k => k === 'spy' || k === 'crew')]) && !freshAll.some(k => ['uno', 'tug', 'gomoku', 'c4', 'liar'].includes(k)), (await feat(n)).join(','));
  // 之后才加进来的游戏（存的顺序里没有）
  await n.ev(() => { const G = window.__party.GAMES; G.zzold = { ...G.wyr, name: '旧的新游戏', fresh: 0 }; G.zznew = { ...G.wyr, name: '全新游戏', fresh: 3 }; window.__party.x('invalidate')(); window.__party.x('render')(true); }); await sleep(400);
  const nk2 = await allKeys(n);
  say('a game added later shows up by itself', nk2.includes('zzold') && nk2.includes('zznew') && nk2[nk2.length - 1] === 'zzold' && nk2[1] === 'zznew', 'new at ' + nk2.indexOf('zznew') + ', old at ' + nk2.indexOf('zzold') + '/' + nk2.length);
  say('a brand-new game is in 精选 automatically', (await feat(n)).includes('zznew') && !(await feat(n)).includes('zzold'));

  // ── 离线：不能编辑，会说 ──
  await s.ev(() => window.__party.x('home')()); await sleep(500);
  await s.click('#offOn', 1500); await s.click('#offGo', 1500); await page2(s);
  say('offline: edit chip is there for the admin phone', (await s.ev(() => window.__jkOff)) === 'flag' && (await s.has('#aeEdit')));
  await s.click('#aeEdit', 500);
  say('offline: editing refused with a message', !(await s.has('.aebar')) && !(await s.has('.aex')) && /离线/.test(await s.ev(() => document.body.innerText)));
  const ok0 = (await allKeys(s))[0]; p = await at(s, tile(ok0)); await touch(s, 'touchStart', p.x, p.y); await sleep(700); await touch(s, 'touchEnd'); await sleep(400);
  say('offline: long-press does not enter edit mode', !(await s.has('.aebar')));
  await s.shot('ae_offline');

  const errs = await done([h, s, b, n]);
  console.log('ERRORS', JSON.stringify(errs)); if (errs.length) fails++; console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
