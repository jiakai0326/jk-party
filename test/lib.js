const { chromium } = require('playwright'), start = require('./srv'), path = require('path');
let browser, srv, base; const errs = [];
exports.sleep = ms => new Promise(r => setTimeout(r, ms));
exports.boot = async (o = {}) => { srv = await start({ lat: o.lat || 0, html: process.env.HTML || path.join(__dirname, '..', 'party.html') }); base = 'http://localhost:' + srv.port + '/'; browser = await chromium.launch({ args: o.args || (process.env.GPU ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : []) }); return srv; }; // GPU=1：用真的显卡画（几个测试一起跑时，CPU 画图会互相抢到没得跑） // o.args：例如假镜头 / 假麦克风
exports.client = async (name, o = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, deviceScaleFactor: 1, permissions: o.perm || [] }), page = await ctx.newPage();
  await page.route('**/unpkg.com/**', r => r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.request().url().includes('/three@') ? r.fulfill({ path: path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.min.js'), contentType: 'text/javascript' }) : o.peer && r.request().url().includes('peerjs') ? r.continue() : r.abort()); // o.peer：用真的 PeerJS（要上网）测手机直连
  await page.route('**/fonts.g*/**', r => r.abort());
  if (!o.vision) { await page.route('**/cdn.jsdelivr.net/**', r => r.abort()); await page.route('**/storage.googleapis.com/**', r => r.abort()); } // 认手的模型很大，测试默认不载（o.vision 才载）
  page.on('pageerror', e => errs.push(name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|INFO: Created TensorFlow Lite/.test(m.text())) errs.push(name + ': ' + m.text()); });
  page.on('dialog', d => d.accept());
  if (!o.raw) await page.addInitScript(() => { window.__jkTest = 1; }); if (o.init) await page.addInitScript(o.init); /* o.init：开页前先跑的一段（例如假的 120 Hz 屏幕） */ if (process.env.PROV) await page.addInitScript(() => { window.__jkProv = 1; });
  await page.goto(base + (o.room ? '?room=' + o.room : ''));
  await page.waitForSelector('#hall, #join');
  if (o.acct) { await page.fill('#aname', name); await page.fill('#apw', 'pw1234'); await page.click('#register'); await page.waitForSelector('.who2'); } else await page.fill('#nm', name);
  await page.click(o.room ? '#join' : o.hall ? '#hall' : '#host'); await page.waitForSelector('.lobby, .stage');
  const c = { page, name, ev: (f, a) => page.evaluate(f, a), st: () => page.evaluate(() => window.__party.state()), has: s => page.evaluate(s => !!document.querySelector(s), s),
    click: async (s, w = 250) => { await page.click(s); await exports.sleep(w); }, shot: (n, full) => page.screenshot({ path: path.join(__dirname, '..', 'shots', n + '.png'), fullPage: !!full }) };
  return c;
};
exports.done = async cs => { await exports.sleep(200); await browser.close(); srv.close(); return errs; };
// 只开页、不按任何东西（登入画面用）。o：{ w, h, store: { 'pg.xx': 值 }, on: 登入开关, hash, room, ctx: 用同一台手机再开一页 }
exports.open = async (name, o = {}) => {
  const ctx = o.ctx || await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 760 }, hasTouch: true, deviceScaleFactor: 1 }), page = await ctx.newPage();
  await page.route(u => u.hostname !== 'localhost', r => (r.request().url().includes('unpkg.com') && r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.abort())); // 别的网站一律不给连
  page.on('pageerror', e => errs.push(name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(name + ': ' + m.text()); }); page.on('dialog', d => d.accept());
  await page.addInitScript(([on, st]) => { window.__jkTest = 1; if (location.protocol === 'about:') return; if (on) window.__authOn = on; if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); const p = window.__jkNS || ''; Object.entries(st || {}).forEach(([k, v]) => localStorage.setItem(p + k, JSON.stringify(v))); } }, [o.on || null, o.store || {}]);
  await page.goto(base + (o.room ? '?room=' + o.room : '') + (o.hash || ''));
  return { page, ctx, name, base, x: s => page.evaluate(s => window.__party.x(s), s), shot: n => page.screenshot({ path: path.join(__dirname, '..', 'shots', n + '.png') }) };
};
