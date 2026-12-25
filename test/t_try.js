// 🧪 试用链接：?try=1 的手机才有登入和挑战，关掉 app 再开还在；?try=0 关掉；别人一直是关着的
const { boot, client, sleep, done } = require('./lib');
(async () => {
  let bad = 0; const say = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, ok ? '' : JSON.stringify(x)); };
  await boot({ lat: 5 }); const a = await client('家凯'), b = await client('阿美'), base = a.page.url().split('?')[0];
  const st = async (c, q) => { await c.page.goto(base + q); await sleep(900); return c.ev(() => { const x = s => window.__party.x(s); return { on: x('AUTH.on'), ch: x('CH_ON.chal'), gg: x('AUTH_ON.google') }; }); };
  let r = await st(a, ''); say('没有链接：关着', !r.on && !r.ch, r);
  r = await st(a, '?try=1'); say('?try=1：登入和挑战都开', r.on === true && r.ch === true && !r.gg, r);
  r = await st(a, ''); say('再打开：还是开着', r.on === true && r.ch === true, r);
  await a.click('[data-nav=new]', 500); await a.ev(() => { const e = document.querySelector('#shMake, .sh-new .gl-btn') || [...document.querySelectorAll('button')].find(e => e.textContent.trim() === '开房间' && !e.dataset.nav); e.click(); }); await sleep(700);
  say('没登入开房间：先叫登入', !!(await a.page.$('#auE')) && !(await a.page.$('.lobby')), await a.ev(() => document.body.innerText.slice(0, 120)));
  r = await st(b, ''); say('朋友的手机：关着', !r.on && !r.ch, r);
  r = await st(a, '?try=0'); say('?try=0：关掉', !r.on && !r.ch, r);
  console.log(bad ? 'BAD ' + bad : 'ALL OK'); const e = await done([]); console.log('ERRORS', e); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
