// 🎬 按「开始」不要停一下（src/pre3.js）：房间里先准备、换游戏和离开要放掉、不可以留着计时器；平面画面画人不可以在同一格当场画好几个。node test/t_pre3.js
delete process.env.JK_BROKER;
const { chromium } = require('playwright'), start = require('./srv'), path = require('path'), sleep = ms => new Promise(r => setTimeout(r, ms));
const user = srv => { // 登入着的人：回手机里要存的东西
  const D = srv.chal.db, au = srv.db.au; D.more = D.sport = D.uniq = true;
  const u = au.mk('u1@test.local', 'test-pass-1', {}); au.rpc('pp_start', { p_name: '阿明', p_ch: '🐼', p_cv: 0, p_pid: null }, 'au-' + u.id); const me = au.people[u.id], st = { 'pg.auth': au.ses(u), 'pg.me': { id: u.id, email: u.email, name: me.name, pid: me.pid, ch: me.ch, cv: 0, old: 0 }, 'pg.pid': me.pid, 'pg.name': me.name, 'pg.ch': me.ch, 'pg.cv': 0, 'pg.auSeen': true, 'pg.auMine': u.id, 'pg.newsSeen': '99.0.0' };
  D.users.push({ id: u.id, email: 'au ' + u.email }); D.people.set(u.id, me.name); D.face.set(u.id, { ch: me.ch, cv: 0 }); D.pid.set(u.id, me.pid); D.pids.set(me.pid, u.id);
  return st;
};
(async () => {
  let bad = 0; const errs = [], say = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x).slice(0, 900)); };
  const srv = await start({ lat: 5, live: true, html: process.env.HTML || path.join(__dirname, '..', 'party.html') }), url = 'http://localhost:' + srv.port + '/', st = user(srv);
  const b = await chromium.launch(), open = async s => { const c = await b.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.route(q => q.hostname !== 'localhost', r => { const w = r.request().url(); return w.includes('unpkg.com') && w.includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : w.includes('/three@') ? r.fulfill({ path: path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.min.js'), contentType: 'text/javascript' }) : r.abort(); });
    await p.addInitScript(s => { window.__jkTest = 1; if (s && location.protocol !== 'about:' && !localStorage.getItem('__s')) { localStorage.setItem('__s', 1); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); } }, s || null); await p.goto(url); await p.waitForFunction(() => window.__party); return p; };
  const st3 = p => p.evaluate(() => { const x = window.__party.x, s = x('pre3S'); return { g: s && s.g, t: s ? s.t : 0, ok: s && s.ok, three: !!window.THREE, at: !!x('wkAtP'), wkx: !!x('WKX') }; }), till = (p, f, ms) => p.waitForFunction(f, null, { timeout: ms }).then(() => 1, () => 0), pick = (p, g) => p.evaluate(g => window.__party.save(s => { s.game = g; }), g);
  const room = async p => { await p.waitForSelector('[data-nav=me]'); await p.evaluate(() => window.__party.x('createRoom')({})); await p.waitForFunction(() => !!window.__party.state()); await p.evaluate(() => window.__party.save(s => { for (let i = 0; i < 3; i++) s.players.push({ id: 'bot' + i, name: '电脑' + i, bot: true, chips: 100, ch: ['🐸', '🐵', '🦁'][i] }); s.game = 'uno'; })); await sleep(1500); };
  const done = () => { const x = window.__party.x, s = x('pre3S'); return s && s.ok && !s.t && !!x('wkAtP'); };
  { const p = await open(st); await room(p); let s = await st3(p); say('选不是 3D 的游戏：不准备', !s.g && !s.three, s);
    await pick(p, 'wall'); say('选墙：在旁边准备好，做完没有计时器', await till(p, done, 25000), await st3(p)); s = await st3(p); say('只画图集，还没有做材质', s.three && s.at && !s.wkx, s);
    await pick(p, 'uno'); await sleep(600); s = await st3(p); say('换游戏：图集放掉、计时器停', !s.g && !s.at && !s.t, s);
    await pick(p, 'plane'); await till(p, done, 25000); await p.evaluate(() => window.__party.x('leaveRoom')()); s = await st3(p); say('离开房间：放掉', !s.g && !s.at, s);
    await room(p); await pick(p, 'wall'); await till(p, done, 25000); await p.evaluate(() => window.__party.lobby.start()); await sleep(1200); s = await st3(p); say('开始以后不再准备', !s.g && !s.t, s); say('墙的 3D 有出来', await till(p, () => { const w = window.__party.x('wal'); return w && w.r3; }, 60000), await st3(p)); s = await st3(p); say('图集拿去用了，没有留两份', !s.at && s.wkx, s); await p.context().close(); }
  // 画人
  const cold = (p, as) => p.evaluate(as => { const x = window.__party.x, c = document.createElement('canvas'); c.width = 600; c.height = 200; const g = c.getContext('2d'), S = x('chxSpr'), n0 = S.size; if (as) x('CHX_AN').t9 = { ...x('CHX_AN').idle, tab: 0 }; const L = ['🦊', '🐸', '🐵', '🦁', '🐼']; L.forEach((id, i) => x('chx2Q')(g, id, 60 + i * 110, 180, 150, { anim: as ? 't9' : 'run', t: 0, ring: '#ff0000' }, as || undefined)); const seen = L.map((_, i) => { const d = g.getImageData(10 + i * 110, 0, 100, 190).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 40) n++; return n; }); return { made: S.size - n0, seen, wk: !x('chxWkBad') }; }, as || '');
  { const p = await open(st); await sleep(1500); let q = await cold(p); say('Worker 会画的动作：这一格一个都不当场画', q.wk && q.made === 0, q); say('可是每个人都看得到（颜色人影）', q.seen.every(n => n > 400), q); await sleep(6000); q = await cold(p); say('过一下就是真的人物', q.seen.every(n => n > 1500), q); await p.context().close(); }
  { const p = await open(st); await sleep(1500); const q = await cold(p, 'idle'); say('游戏自己的动作：一格最多当场画一个', q.made <= 1, q); say('每个人都看得到', q.seen.every(n => n > 400), q); await p.context().close(); }
  { const p = await open(st); await p.evaluate(() => { window.__chxNoWorker = 1; }); await p.evaluate(() => { const w = window.__party.x('chxWkGet'); void w; }); const q = await cold(p); say('没有 Worker 的手机：也不会一格画五个', q.made <= 1 || q.wk, q); await p.context().close(); }
  say('没有报错', !errs.length, errs); await b.close(); srv.close(); console.log(bad ? 'RED ' + bad : 'ALL GREEN'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ERR', String(e.stack || e).slice(0, 500)); process.exit(1); });
