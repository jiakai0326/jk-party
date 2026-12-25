// 🧪 试用链接：?try=1 的手机才有登入和挑战，关掉 app 再开还在；?try=0 关掉；别人一直是关着的
const { boot, client, sleep, done } = require('./lib');
(async () => {
  let bad = 0; const say = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x)); };
  await boot({ lat: 5 }); const a = await client('家凯'), b = await client('阿美'), base = a.page.url().split('?')[0];
  const st = async (c, q) => { await c.page.goto(base + q); await sleep(900); return c.ev(() => { const x = s => window.__party.x(s); return { on: x('AUTH.on'), ch: x('CH_ON.chal'), gg: x('AUTH_ON.google') }; }); };
  let r = await st(a, ''); say('没有链接：关着', !r.on && !r.ch, r);
  r = await st(a, '?try=1'); say('?try=1：登入和挑战都开', r.on === true && r.ch === true && !r.gg, r);
  r = await st(a, ''); say('再打开：还是开着', r.on === true && r.ch === true, r);
  // 没登入：一打开就是登入页（2026-12-25 Jia Kai：「如果我没有登入就叫我登入」），按返回才先看大厅
  const scr = c => c.ev(() => ({ e: !!document.querySelector('#auE'), lob: !!document.querySelector('[data-nav=new]'), t: document.body.innerText.slice(0, 80) }));
  let q = await scr(a); say('没登入：一打开就是登入页', q.e && !q.lob, q);
  await st(a, '?room=QWER'); q = await scr(a); say('没登入点朋友的房间链接：叫登入，讲清楚是哪间房', q.e && /QWER/.test(q.t), q);
  await st(a, ''); await a.click('#auBk', 500); q = await scr(a); say('按返回：可以先看大厅', !q.e && q.lob, q);
  await a.click('[data-nav=new]', 500); await a.ev(() => { const e = document.querySelector('#shMake, .sh-new .gl-btn') || [...document.querySelectorAll('button')].find(e => e.textContent.trim() === '开房间' && !e.dataset.nav); e.click(); }); await sleep(700);
  say('没登入开房间：先叫登入', !!(await a.page.$('#auE')) && !(await a.page.$('.lobby')), await a.ev(() => document.body.innerText.slice(0, 120)));
  r = await st(b, ''); say('朋友的手机：关着', !r.on && !r.ch, r);
  // 叫朋友：试用的人发出去的挑战链接，朋友的手机（本来关着）点了要看到登入，不是空空的大厅
  await st(a, ''); const link = await a.ev(() => window.__party.x('chUrl("ABCDEFGH")')); await b.page.goto(link); await sleep(1200);
  say('挑战链接带朋友进来：朋友看到登入', !!(await b.page.$('#auE')) && /朋友叫你一起挑战/.test(await b.ev(() => document.body.innerText)), { link, t: await b.ev(() => document.body.innerText.slice(0, 80)) });
  r = await st(b, ''); say('朋友之后再打开：挑战还在', r.on === true && r.ch === true, r);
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
  r = await st(a, '?try=0'); say('?try=0：关掉', !r.on && !r.ch, r);
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); const e = await done([]); console.log('ERRORS', e); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
