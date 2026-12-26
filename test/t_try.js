// 🚪 上线的样子（开关照 src/auth.js、src/chal.js）：一打开叫登入，一定要登入才能玩，登入真的坏掉才可以先直接玩
const { boot, client, sleep, done, browser, raw, url, db } = require('./lib_live');
(async () => {
  let bad = 0; const say = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x)); };
  await boot({ lat: 5 }); const base = url();
  const scr = p => p.evaluate(() => ({ e: !!document.querySelector('#auE, #auGg'), g: !!document.querySelector('#auGg'), lob: !!document.querySelector('[data-nav=new]'), skp: !!document.querySelector('#auSkp'), off: !!document.querySelector('#auOff'), t: document.body.innerText.slice(0, 90), on: window.__party.x('AUTH.on'), ch: window.__party.x('CH_ON.chal'), must: window.__party.x('AUTH_ON.must') }));
  const st = async (p, q) => { await p.goto(base + q); await sleep(900); }, ctx = async () => (await browser()).newContext({ viewport: { width: 390, height: 760 }, hasTouch: true });
  const em = async p => { await p.waitForSelector('#auEm, #auE'); if (await p.$('#auEm')) { await p.click('#auEm'); await p.waitForSelector('#auE'); await sleep(300); } }; const login = async (p, e, n) => { await em(p); await p.fill('#auE', e); await p.click('#auNx'); await p.waitForSelector('#auP'); if (!(await p.$('#auN'))) await p.click('#auR1'); await p.fill('#auN', n); await p.fill('#auP', 'test-pass-1'); await p.click('#auDo'); };
  const A = await ctx(), a = await raw(A); let q; await st(a, ''); q = await scr(a); say('没登入：一打开就是登入页，有 Google，没有「直接玩」，有网也没有「离线玩」', q.e && !q.lob && q.on && q.ch && q.must && !q.skp && !q.off && q.g, q);
  await a.click('#auBk'); await sleep(400); await a.click('#host'); await a.waitForSelector('#auE, #auGg'); say('按返回看得到大厅，可是开房间要登入', !(await a.$('.lobby')));
  await login(a, 'a@test.local', '阿一'); await a.waitForSelector('.lobby'); const room = await a.evaluate(() => window.__party.state().code); say('登入好直接开好房间', /^[A-Z]{4}$/.test(room), room);
  await a.reload(); await a.waitForSelector('.lobby, #auE, #auGg'); say('重新整理：回到房间，不会又叫登入', !!(await a.$('.lobby')));
  const b = await raw(await ctx()); await st(b, '?room=' + room); q = await scr(b); say('朋友点房间链接：登入页写着哪间房', q.e && q.t.includes('朋友在等你') && q.t.includes(room), q); await login(b, 'b@test.local', '小明'); await b.waitForSelector('.lobby'); await sleep(700); say('登入好直接进那间房，两个人都在', (await a.evaluate(() => window.__party.state().players.length)) === 2);
  const a2 = await raw(A); await st(a2, ''); q = await scr(a2); say('关掉再开：不用再登入', !q.e && q.lob, q); await a2.click('[data-nav=chal]'); await a2.waitForSelector('#chalBox .ch'); await sleep(400); say('挑战：直接用同一个登入', !(await a2.$('#chIn')) && await a2.evaluate(() => window.__party.x("chAu() === AUTH && !!chU && chC() === AUTH.client()")));
  const link = await a2.evaluate(() => window.__party.x('chUrl("ABCDEFGH")')), c0 = await raw(await ctx()); await c0.goto(link); await c0.waitForSelector('#auE, #auGg'); say('挑战链接：朋友看到是谁叫他', /朋友叫你一起挑战/.test(await c0.evaluate(() => document.body.innerText)) && !/try=/.test(link), link);
  // 登入真的坏掉才有「先直接玩」；写错密码不算
  const d = await raw(await ctx()); await st(d, ''); await em(d); await d.fill('#auE', 'a@test.local'); await d.click('#auNx'); await d.waitForSelector('#auP'); if (await d.$('#auN')) await d.click('#auR0'); await d.fill('#auP', 'wrong-pass'); await d.click('#auDo'); await sleep(700); say('密码写错：不会给「直接玩」', !(await d.$('#auSkp')) && /密码不对/.test(await d.evaluate(() => document.querySelector('#auErr').textContent)));
  await d.evaluate(() => { window.__noAuthNet = 1; }); await d.click('#auDo'); await d.waitForSelector('#auSkp', { timeout: 20000 }); say('登入的服务器坏了：给「先直接玩」', true); await sleep(300); await d.screenshot({ path: require('path').join(__dirname, '..', 'shots', 'try_bad.png') });
  const fb = db().party_feedback.filter(x => x.game === '👤 登入'); say('手机自己记了一行，没有 email', fb.length === 1 && !/test\.local/.test(JSON.stringify(fb)), fb);
  await d.click('#auSkp'); await d.waitForSelector('#nm'); await d.fill('#nm', '阿客'); await d.click('#host'); await d.waitForSelector('.lobby'); say('写名字就玩得到', true); await d.reload(); await d.waitForSelector('.lobby, #auE, #auGg'); say('玩到一半重新整理：还在房间', !!(await d.$('.lobby')));
  const d2 = await raw(d.context()); await st(d2, ''); q = await scr(d2); say('下次打开：又先叫登入', q.e && !q.skp, q); await login(d2, 'd@test.local', '阿客'); await d2.waitForSelector('[data-nav=me]'); say('同一台手机登入：之前没登入玩的成绩号码接过来', await d2.evaluate(() => window.__party.x("me.id === store.get('pg.pid') && !!AUTH.user()")));
  // 俯卧撑做到一半切去别的 app / 锁屏：iPhone 会把镜头断掉。回来要自己重开，不可以黑着一直数不到
  { const c = await client('镜头'); await c.page.goto(base + '?chal=try'); await sleep(900);
    await c.ev(() => { window.__gum = 0; window.__chPose = () => null; navigator.mediaDevices.getUserMedia = async () => { window.__gum++; const s = document.createElement('canvas').captureStream(5); window.__cam = s; return s; }; });
    await c.click('#chT1', 400); await c.click('#chCgo', 900);
    const one = await c.ev(() => ({ n: window.__gum, v: !!document.querySelector('.ch-cam video') })); say('开镜头：要了一次', one.n === 1 && one.v, one);
    await c.ev(() => { window.__cam.getTracks().forEach(t => t.stop()); document.querySelector('.ch-cam video').pause(); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(700);
    const two = await c.ev(() => { const v = document.querySelector('.ch-cam video'), t = v && v.srcObject && v.srcObject.getVideoTracks()[0]; return { n: window.__gum, live: !!t && t.readyState === 'live', same: !!v && v.srcObject === window.__cam, paused: !v || v.paused }; });
    say('离开再回来：镜头断了会自己重开', two.n === 2 && two.live && two.same && !two.paused, two);
    await c.click('#chX', 400); await c.ev(() => document.dispatchEvent(new Event('visibilitychange'))); await sleep(300); say('关掉以后不会再偷开镜头', (await c.ev(() => window.__gum)) === 2); }
  // 跑步：手机不给保持亮屏（省电模式 / 旧 iPhone）要讲出来，不然 30 秒锁屏、GPS 停了都不知道
  for (const [nm, no] of [['亮屏', false], ['不亮', true]]) { const c = await client(nm, { perm: ['geolocation'] }); await c.page.goto(base + '?chal=try'); await sleep(900);
    await c.ev(no => { if (no) Object.defineProperty(navigator, 'wakeLock', { value: { request: () => Promise.reject(new DOMException('no', 'NotAllowedError')) }, configurable: true }); else Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => ({ release() {}, addEventListener() {} }) }, configurable: true }); }, no);
    await c.click('#chT2', 400); await c.click('#chCgo', 4300); const t = await c.ev(() => { const e = document.querySelector('.ch-msg'); return e ? e.textContent : ''; });
    say(no ? '跑步：手机不给亮屏，会讲' : '跑步：亮屏拿到了，不乱讲', no ? /会自己锁屏/.test(t) : t === '屏幕要一直开着', t); await c.page.close(); }
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); const e = await done([]); console.log('ERRORS', e); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
