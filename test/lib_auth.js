// 登入测试自己用的：lib.js 的 client 会等首页的按键，登入画面没有，所以另外开。（不放进 lib.js：几个分支都在改那里）
const { chromium } = require('playwright'), start = require('./srv'), path = require('path');
let browser, srv, base; const errs = [];
exports.sleep = ms => new Promise(r => setTimeout(r, ms));
exports.boot = async (o = {}) => { srv = await start({ lat: o.lat || 0, html: process.env.HTML || path.join(__dirname, '..', 'party.html'), live: o.live }); base = 'http://localhost:' + srv.port + '/'; browser = await chromium.launch(); return srv; };
exports.done = async () => { await exports.sleep(200); await browser.close(); srv.close(); return errs; };
// 只开页、不按任何东西（登入画面用）。o：{ w, h, store: { 'pg.xx': 值 }, on: 登入开关, hash, room, ctx: 用同一台手机再开一页 }
exports.open = async (name, o = {}) => {
  const ctx = o.ctx || await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 760 }, hasTouch: true, deviceScaleFactor: 1 }), page = await ctx.newPage();
  await page.route(u => u.hostname !== 'localhost', r => (r.request().url().includes('unpkg.com') && r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.abort())); // 别的网站一律不给连
  page.on('pageerror', e => errs.push(name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(name + ': ' + m.text()); }); page.on('dialog', d => d.accept());
  await page.addInitScript(([on, st]) => { window.__jkTest = 1; if (location.protocol === 'about:') return; if (on) window.__authOn = on; if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); const p = window.__jkNS || ''; Object.entries(st || {}).forEach(([k, v]) => localStorage.setItem(p + k, JSON.stringify(v))); } }, [o.on || null, o.store || {}]);
  if (o.init) await page.addInitScript(o.init);
  await page.goto(base + (o.room ? '?room=' + o.room : o.q || '') + (o.hash || ''));
  return { page, ctx, name, base, x: s => page.evaluate(s => window.__party.x(s), s), shot: n => page.screenshot({ path: path.join(__dirname, '..', 'shots', n + '.png') }) };
};
