const { chromium } = require('playwright'), start = require('./srv'), path = require('path');
let browser, srv, base; const errs = [];
exports.sleep = ms => new Promise(r => setTimeout(r, ms));
// GPU=1：用真的显卡画（几个测试一起跑时，CPU 画图会互相抢到没得跑） // o.args：例如假镜头 / 假麦克风
// JK_BROKER（test/run_all.js 的 lane 给的）：不自己开浏览器，跟 lane 要一个开着的（同样的 args），每个测试还是自己全新的 context。没有 JK_BROKER 就跟以前一样自己开。
const launchArgs = o => o.args || (process.env.GPU ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : []);
async function getBrowser(args) {
  if (process.env.JK_BROKER) { try { const r = await fetch(process.env.JK_BROKER, { method: 'POST', body: JSON.stringify({ args }) }), j = await r.json(); if (j.ws) return await chromium.connect(j.ws); console.error('lib: broker gave no browser, launching own: ' + (j.err || '')); } catch (e) { console.error('lib: broker failed, launching own: ' + e.message); } }
  return chromium.launch({ args });
}
exports.boot = async (o = {}) => { srv = await start({ lat: o.lat || 0, html: process.env.HTML || path.join(__dirname, '..', 'party.html') }); base = 'http://localhost:' + srv.port + '/'; browser = await getBrowser(launchArgs(o)); return srv; };
exports.client = async (name, o = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, deviceScaleFactor: 1, permissions: o.perm || [] }), page = await ctx.newPage();
  await page.route('**/unpkg.com/**', r => r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.request().url().includes('/three@') ? r.fulfill({ path: path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.min.js'), contentType: 'text/javascript' }) : o.peer && r.request().url().includes('peerjs') ? r.continue() : r.abort()); // o.peer：用真的 PeerJS（要上网）测手机直连
  await page.route('**/fonts.g*/**', r => r.abort());
  if (!o.vision) { await page.route('**/cdn.jsdelivr.net/**', r => r.abort()); await page.route('**/storage.googleapis.com/**', r => r.abort()); } // 认手的模型很大，测试默认不载（o.vision 才载）
  page.on('pageerror', e => errs.push(name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|INFO: Created TensorFlow Lite/.test(m.text())) errs.push(name + ': ' + m.text()); });
  page.on('dialog', d => d.accept());
  if (!o.raw) await page.addInitScript(() => { window.__jkTest = 1; }); if (o.init) await page.addInitScript(o.init); /* o.init：开页前先跑的一段（例如假的 120 Hz 屏幕） */ if (process.env.PROV) await page.addInitScript(() => { window.__jkProv = 1; });
  if (o.acct) { await page.goto(base); await page.click('[data-nav=me]'); await page.fill('#aname', name); await page.fill('#apw', 'pw1234'); await page.click('#register'); await page.waitForSelector('.who2'); } // 户口在「我」那页（shell.js）
  await page.goto(base + (o.room ? '?room=' + o.room : ''));
  await page.waitForSelector('#hall, #join');
  if (!o.acct) await page.fill('#nm', name);
  await page.click(o.room ? '#join' : o.hall ? '#hall' : '#host'); await page.waitForSelector('.lobby, .stage');
  exports.autoPick(page);
  const c = { page, name, ev: (f, a) => page.evaluate(f, a), st: () => page.evaluate(() => window.__party.state()), has: s => page.evaluate(s => !!document.querySelector(s), s),
    click: async (s, w = 250) => { if (/^\[data-nav|^#(offOn|newsBtn)$/.test(s) && (await page.$('#noRoom'))) await page.click('#noRoom'); /* 链接那页没有导航：先去大厅 */ if (['#offOn', '#newsBtn'].includes(s) && !(await page.$(s))) await page.click('[data-nav=me]'); await page.click(s); await exports.sleep(w); }, shot: (n, full) => page.screenshot({ path: path.join(__dirname, '..', 'shots', n + '.png'), fullPage: !!full }) };
  return c;
};
exports.done = async cs => { await exports.sleep(200); await browser.close(); srv.close(); return errs; };
// 房间和「换游戏」是两页（2026-12-25）：要按游戏 / 搜索 / 分类就先开那一页，要按房间的东西就先回房间。测试照旧写 click('[data-game=x]')
const PICK = /#allTiles|\[data-game|\.gt\b|#gSearch|#gClear|\[data-cat|#cupOpen|#spin\b/, ROOM = /#invite|#bot\b|#sbInfo|#menuBtn\b|#micBtn|#emoBtn|\[data-pp|\[data-kick|^#start\b|\[data-opt|\[data-match|\[data-chips/;
exports.pick = (page, on) => (page.page || page).evaluate(on => { const P = window.__party, S = P && P.state(); if (!S || S.phase !== 'lobby' || !document.querySelector('.lobby')) return; const u = P.ui(); if (!!u.pkOn === on || (!on && (u.gs || u.ae))) return; u.pkOn = on; if (on) u.gs = null; P.x('render')(true); }, on !== false);
exports.autoPick = page => { for (const k of ['click', 'fill']) { const f = page[k].bind(page); page[k] = async (s, ...a) => { if (typeof s === 'string') { if (PICK.test(s)) await exports.pick(page, true); else if (ROOM.test(s)) await exports.pick(page, false); } return f(s, ...a); }; } };
