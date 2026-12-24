// 🔤 3D 上面那层字：没有变就不重画（以前每秒画 60 次有阴影的字，手机很烫）；画出来的跟每格重画的一模一样
const { boot, client, sleep, done } = require('./lib'); let bad = 0; const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
(async () => {
  await boot({ lat: 30 }); const h = await client('Jia'), code = (await h.st()).code, a = await client('小明', { room: code }); await sleep(500);
  for (const [k, v] of [['hao', 'hm'], ['cam', 'cm']]) {
    await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(300); await h.ev(() => window.__party.lobby.start()); let ready = false; for (let i = 0; i < 60 && !ready; i++) { await sleep(300); ready = await h.ev(v => !!(window.__party.x(v) && window.__party.x(v).r3), v); } if (k === 'hao') await h.ev(() => { window.__party.x('hm').botsOff = 1; }); await sleep(6000); // 电脑不要来杀我（死了没有冷却条）
    const r = await h.ev(async v => { const c = window.__party.x(v).canvas, x = c.getContext('2d'), cr = x.clearRect.bind(x); let n = 0, f = 0; x.clearRect = (...z) => { n++; cr(...z); }; const t0 = performance.now(); await new Promise(r => { const q = () => { f++; performance.now() - t0 > 4000 ? r() : requestAnimationFrame(q); }; requestAnimationFrame(q); }); delete x.clearRect; return { hud: +(n / 4).toFixed(1), frames: +(f / 4).toFixed(1) }; }, v);
    say(k + ': the text layer is redrawn at most 8 times a second', r.hud <= 8 && r.frames > 12, JSON.stringify(r));
    const px = await h.ev(v => { const o = window.__party.x(v), c = o.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) s++; return s; }, v); say(k + ': and the text is there', px > 300, px); await h.shot('hud_' + k);
    // 倒数、冷却条照样会动
    await h.ev(() => window.__party.save(st => { if (!st.g.dead || !st.g.dead[window.__party.me.id]) return false; delete st.g.dead[window.__party.me.id]; })); await sleep(300); // 刚好被电脑杀了就先救活
    const cd = await h.ev(async v => { const o = window.__party.x(v), c = o.canvas, x = c.getContext('2d'); let n = 0; const cr = x.clearRect.bind(x); x.clearRect = (...z) => { n++; cr(...z); }; o.cd = Date.now() + 1500; await new Promise(r => setTimeout(r, 1000)); delete x.clearRect; return n; }, v); say(k + ': the cooldown bar still moves smoothly', cd > 8, cd);
    await h.ev(() => window.__party.lobby.toLobby()); await sleep(700);
  }
  const e = await done([]); console.log(bad ? 'BAD ' + bad : 'ALL OK'); console.log('ERRORS', JSON.stringify(e));
})().catch(e => { console.error(e); process.exit(1); });
