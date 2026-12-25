// 照上线的开关开页（登入、挑战都是真的设定，不关掉）。client(名字)：按了「先不登入，直接玩」、写好名字、还没进房间的一页
const { chromium } = require('playwright'), start = require('./srv'), path = require('path'); let B, srv; const errs = [];
exports.sleep = ms => new Promise(r => setTimeout(r, ms)); exports.browser = async () => B; exports.url = () => 'http://localhost:' + srv.port + '/';
exports.db = () => srv.db; exports.boot = async (o = {}) => { srv = await start({ lat: o.lat || 0, live: true, html: process.env.HTML || path.join(__dirname, '..', 'party.html') }); B = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }); };
exports.raw = async ctx => { const page = await ctx.newPage(); await page.route(u => u.hostname !== 'localhost', r => (r.request().url().includes('unpkg.com') && r.request().url().includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : r.abort()));
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); }); page.on('dialog', d => d.accept()); await page.addInitScript(() => { window.__jkTest = 1; }); return page; };
exports.client = async (name, o = {}) => { const ctx = await B.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, permissions: o.perm || [] }), page = await exports.raw(ctx); await page.goto(exports.url()); // 挑战的 ?chal=try 不用登入
  return { page, name, ev: (f, a) => page.evaluate(f, a), click: async (s, w = 250) => { await page.click(s); await exports.sleep(w); } }; };
exports.done = async () => { await exports.sleep(200); await B.close(); srv.close(); return errs; };
