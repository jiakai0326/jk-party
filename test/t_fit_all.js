// 📐 每个游戏开一局，看画面有没有跑出去、按钮有没有被盖住或按不到、输入格的字是不是小过 16。node test/t_fit_all.js [KofN][:宽x高][:游戏+游戏][:TURN]
// TURN = 再转横、切出去 1 秒回来、转直，各看一次
// 只印出来给人看（LOOK 开头），不挡上线；程式错误才算红。用 Safari 的引擎：node test/t_ios.js t_fit_all:1of3:320x568
const A = (process.argv[2] || '1/1').split(':'), [K, N] = (A.find(x => /^\d+of\d+$/.test(x)) || "1of1").split("of").map(Number), VP = (A.find(x => /^\d+x\d+$/.test(x)) || '375x667').split('x').map(Number), TURN = A.includes('TURN'), KS = (A.find(x => /^[a-z]/.test(x)) || '').split('+').filter(Boolean);
const { boot, client, sleep, done } = require('./lib');
const LOOK = () => {
  const W = innerWidth, H = innerHeight, o = [], nm = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className.baseVal ?? e.className).split(' ').slice(0, 2).join('.')) + '「' + (e.textContent || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 10) + '」';
  const sw = document.documentElement.scrollWidth; if (sw > W + 1) { const far = [...document.querySelectorAll('#app *')].filter(e => e.getBoundingClientRect().right > W + 1 && e.getClientRects().length)[0]; o.push('整页太宽 ' + sw + (far ? ' ' + nm(far) : '')); }
  for (const e of document.querySelectorAll('input,textarea,select')) if (e.getClientRects().length && !/checkbox|radio|range|color|file/.test(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16) o.push('输入格字小 ' + getComputedStyle(e).fontSize + ' ' + nm(e));
  const y0 = scrollY; let n = 0;
  for (const e of [...document.querySelectorAll('#app button,#app [id],#app [class]')].filter(e => (e.onclick || e.onpointerdown || e.tagName === 'BUTTON') && !e.disabled && e.getClientRects().length)) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.pointerEvents === 'none' || +cs.opacity === 0) continue; n++;
    let r = e.getBoundingClientRect(); const out = () => r.left + r.width / 2 < 0 || r.left + r.width / 2 > W || r.top + r.height / 2 < 0 || r.top + r.height / 2 > H; if (out()) { e.scrollIntoView({ block: 'center', inline: 'center' }); r = e.getBoundingClientRect(); }
    if (out()) { o.push('跑出画面 ' + nm(e) + ' ' + [r.left, r.top, r.width, r.height].map(Math.round)); continue; } const hit = () => [[.5, .5], [.3, .5], [.7, .5], [.5, .3], [.5, .7]].filter(([a, b]) => { const h = document.elementFromPoint(r.left + r.width * a, r.top + r.height * b); return h && (e.contains(h) || h.contains(e) && !h.onclick); }).length; let pts = hit(); if (!pts) for (const b of ['center', 'start', 'end']) { e.scrollIntoView({ block: b }); r = e.getBoundingClientRect(); if ((pts = hit())) break; } // 滑一下就按得到的不算
   
    if (!pts) o.push('被盖住 ' + nm(e) + ' 上面是 ' + nm(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) || document.body)); else if (Math.min(r.width, r.height) < 24) o.push('很小 ' + nm(e) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
  scrollTo(0, y0); return { n, o: [...new Set(o)].slice(0, 8) };
};
(async () => {
  const T0 = Date.now(); await boot({ lat: 5 }); const h = await client('Jia Kai'), code = (await h.st()).code, a = await client('小明', { room: code }); for (const c of [h, a]) await c.page.setViewportSize({ width: VP[0], height: VP[1] }); await sleep(600); for (let i = 0; i < 3; i++) await h.click('#bot', 400);
  const keys = (KS.length ? KS : await h.ev(() => Object.keys(window.__party.GAMES))).filter((k, i) => i % N === K - 1), bad = []; console.log('games', keys.length, VP.join('x'));
  for (const k of keys) { if (Date.now() - T0 > 430000) { console.log('LOOK 时间到，没看 ' + keys.slice(keys.indexOf(k)).join(' ')); break; }
    await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(200); await h.ev(() => window.__party.lobby.start()); for (let i = 0; i < 40 && (await a.st()).phase !== 'play'; i++) await sleep(150); await sleep(1700); const s = await a.st(); if (s.phase !== 'play') bad.push(k + ':' + s.phase);
    const look = async x => { for (const [w, c] of [['房主', h], ['朋友', a]]) { const r = await c.ev(LOOK); if (r.o.length) console.log('LOOK ' + k + ' ' + x + w + ' ' + r.o.join(' | ')); } }, turn = async (w, t) => { for (const c of [h, a]) await c.page.setViewportSize({ width: w, height: t }); await sleep(700); }; await look('');
    if (TURN) { await turn(VP[1], VP[0]); await look('横 '); for (const v of [true, false]) { for (const c of [h, a]) await c.ev(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); window.dispatchEvent(new Event(v ? 'blur' : 'focus')); }, v); await sleep(v ? 1000 : 500); } await turn(...VP); await look('回来 '); if (/^(hook|hide|kart)$/.test(k)) { await h.shot('fit_' + k); await turn(VP[1], VP[0]); await h.shot('fit_' + k + '_land'); await turn(...VP); } }
    await h.ev(() => window.__party.lobby.toLobby()); for (let i = 0; i < 40 && (await a.st()).phase !== 'lobby'; i++) await sleep(150); await sleep(350); }
  console.log('BAD', JSON.stringify(bad)); console.log('ERRORS', JSON.stringify(await done([h, a])).slice(0, 3000)); process.exit(0);
})().catch(e => { console.log('FAIL crash ' + e.message.slice(0, 300)); process.exit(1); });
