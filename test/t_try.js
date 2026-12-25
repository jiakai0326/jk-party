// 🚪 上线的样子（开关照 src/auth.js、src/chal.js）：一打开叫登入，可以先不登入直接玩；挑战一定要登入
const { boot, client, sleep, done, browser, raw, url } = require('./lib_live');
(async () => {
  let bad = 0; const say = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x)); };
  await boot({ lat: 5 }); const base = url();
  const scr = c => c.ev(() => ({ e: !!document.querySelector('#auE'), lob: !!document.querySelector('[data-nav=new]'), t: document.body.innerText.slice(0, 90), on: window.__party.x('AUTH.on'), ch: window.__party.x('CH_ON.chal'), must: window.__party.x('AUTH_ON.must') }));
  const st = async (c, q) => { await c.goto(base + q); await sleep(900); return { ev: (f, a) => c.evaluate(f, a) }; };
  const A = await (await browser()).newContext({ viewport: { width: 390, height: 760 }, hasTouch: true }), a = await raw(A); let q;
  await st(a, ''); q = await scr({ ev: f => a.evaluate(f) }); say('没登入：一打开就是登入页；登入和挑战都开', q.e && !q.lob && q.on && q.ch && !q.must, q);
  await a.click('#auSkp'); await sleep(500); q = await scr({ ev: f => a.evaluate(f) }); say('先不登入，直接玩：到大厅', !q.e && q.lob, q); say('大厅有写名字的格子', !!(await a.$('#nm')));
  await a.fill('#nm', '阿客'); await a.click('#host'); await a.waitForSelector('.lobby'); const room = await a.evaluate(() => window.__party.state().code); say('没登入也开得到房间', /^[A-Z]{4}$/.test(room), room);
  await a.reload(); await a.waitForSelector('.lobby, #auE'); say('重新整理：回到房间，不会又叫登入', !!(await a.$('.lobby')));
  const B = await (await browser()).newContext({ viewport: { width: 390, height: 760 }, hasTouch: true }), b = await raw(B); await st(b, '?room=' + room); q = await scr({ ev: f => b.evaluate(f) }); say('朋友点房间链接：登入页写着哪间房', q.e && q.t.includes('朋友在等你') && q.t.includes(room), q);
  await b.click('#auSkp'); await b.waitForSelector('#join'); await b.fill('#nm', '小明'); await b.click('#join'); await b.waitForSelector('.lobby'); await sleep(700); say('朋友不登入也进得来，两个人都在', (await a.evaluate(() => window.__party.state().players.length)) === 2);
  const a2 = await raw(A); await st(a2, ''); q = await scr({ ev: f => a2.evaluate(f) }); say('关掉再开：再叫一次登入', q.e, q); await a2.click('#auSkp'); await sleep(400);
  await a2.click('[data-nav=me]'); await sleep(500); say('「我」页：改得到名字，也有登入', !!(await a2.$('#nm')) && !!(await a2.$('#shLogin')));
  await a2.click('[data-nav=chal]'); await a2.waitForSelector('#chIn'); await a2.click('#chIn'); await a2.waitForSelector('#auE'); say('挑战：一定要登入', true);
  await a2.fill('#auE', 'k@test.local'); await a2.click('#auNx'); await a2.waitForSelector('#auP'); if (!(await a2.$('#auN'))) await a2.click('#auR0'); await a2.fill('#auN', '阿客'); await a2.fill('#auP', 'test-pass-1'); await a2.click('#auDo'); await a2.waitForSelector('#chalBox .ch'); await sleep(500);
  say('登入好回到挑战页，不再是没登入的人', await a2.evaluate(() => !document.querySelector('#chIn') && !!window.__party.x('AUTH.user()') && !window.__party.x('AUTH.guest')));
  const link = await a2.evaluate(() => window.__party.x('chUrl("ABCDEFGH")')); await st(b, ''); await b.goto(link); await b.waitForSelector('#auE'); say('挑战链接：朋友看到是谁叫他', /朋友叫你一起挑战/.test(await b.evaluate(() => document.body.innerText)), link);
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
