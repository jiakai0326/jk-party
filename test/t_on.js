// 🔛 登入和挑战两个开关都打开，再跑原本的测试：node test/t_on.js smoke（= t_smoke.js）、shell、online…
// 测试照旧写 page.fill('#nm', 名字)：这里换成「用这个名字登入好了」（同一个名字 = 同一个账号）。第一次登入的画面由 t_auth.js 测。
delete process.env.JK_BROKER; // 共用的浏览器走 chromium.connect，下面的开关打不进去 = 全部关着在测（2026-12-25 GitHub 上真的发生过）。这里一定自己开浏览器
const pw = require('playwright'), path = require('path'), arg = process.argv.splice(2, 1)[0] || 'smoke', room = arg.startsWith('room-'), guest = room || arg.startsWith('guest-'), which = arg.replace(/^(guest|room)-/, ''), real = pw.chromium.launch.bind(pw.chromium);
const SW = () => { window.__authOn = { on: true, must: true, google: false, mail: false }; window.__chalOn = { chal: true }; };
// node test/t_on.js guest-smoke：跟上线一样的开关，每个人都按了「先不登入，直接玩」，照旧写名字
const SWG = () => { window.__authOn = { on: true, must: false, google: false, mail: false }; window.__chalOn = { chal: true }; try { sessionStorage.setItem('pg.auGuest', '1'); } catch {} };
// node test/t_on.js room-lobby：再加上房间的新规矩（ROOM_ON.key）
let logins = 0;
async function login(page, name) { if (await page.evaluate(() => !!(window.__authOn && window.__authOn.on))) logins++;
  await page.evaluate(async name => {
    const NS = '', post = (u, b) => fetch(u, { method: 'POST', body: JSON.stringify(b) }).then(r => r.json()), get = k => { try { return JSON.parse(localStorage.getItem(NS + k)); } catch { return null; } };
    const a = { email: encodeURIComponent(name).toLowerCase().replace(/[^a-z0-9]/g, '.') + '@on.test', password: 'on-test-pass' }; let r = await post('/auth', { fn: 'signUp', a }); if (r.error) r = await post('/auth', { fn: 'signIn', a }); const s = r.data.session;
    const p = await post('/rpc', { fn: 'pp_start', args: { p_name: name, p_pid: get('pg.pid'), p_ch: get('pg.ch'), p_cv: get('pg.cv') }, token: s.access_token }); if (p.error) throw new Error('login ' + name + ': ' + p.error.message);
    localStorage.setItem('pg.auth', JSON.stringify(s)); localStorage.setItem('pg.auSeen', 'true'); localStorage.setItem('pg.me', JSON.stringify({ id: s.user.id, email: a.email, name: p.data.name, pid: p.data.pid, ch: p.data.ch, cv: p.data.cv, old: 0 }));
  }, name);
  await page.reload(); await page.waitForSelector('#hall, #join');
}
const wrap = ctx => { const np = ctx.newPage.bind(ctx); ctx.newPage = async () => { const page = await np(), fill = page.fill.bind(page), wait = page.waitForSelector.bind(page); await page.addInitScript(guest ? SWG : SW); if (room) await page.addInitScript(() => { window.__roomOn = { key: true }; }); if (guest) { page.on('close', () => 0); const g0 = page.goto.bind(page); page.goto = async (...a) => { const x = await g0(...a); if (await page.evaluate(() => !!(window.__party && window.__party.x('AUTH.on && AUTH.guest'))).catch(() => 0)) logins++; return x; }; return page; } page.waitForSelector = (s, ...a) => wait(s === '#hall, #join' ? s + ', #auE' : s, ...a); /* 没登入：一打开是登入页 */ page.fill = (s, v, ...a) => (s === '#nm' ? login(page, v) : fill(s, v, ...a)); return page; }; return ctx; };
pw.chromium.launch = async o => { const b = await real(o), nc = b.newContext.bind(b); b.newContext = async c => wrap(await nc(c)); return b; };
process.on('exit', () => { if (!logins) { console.log('FAIL 开关没有打开：没有一个人真的登入过，这次等于没测'); process.exitCode = 1; } });
global.AUTH_ON = !guest; console.log('both switches on: t_' + which); require(path.join(__dirname, 't_' + which + '.js'));
