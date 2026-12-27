// 🦟 脸上有蚊子：三部手机（打中、打错、蜜蜂、小飞虫、被咬、过关、赢、输、有人走、回来、房主走）+ 一个人跟电脑。
//   node test/t_mozzie.js [three|leave|host|solo|draw|stand|shots]
const { boot, client, sleep, done } = require('./lib');
const only = process.argv.slice(2), want = k => (!only.length && k !== 'shots') || only.includes(k); let bad = 0;
const say = (t, ok, x = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t, x); if (!ok) bad++; };
const until = async (f, ms, step = 100) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { try { v = await f(); } catch { v = 0; } if (v) return v; await sleep(step); } return v; };
const G = (c, f, a) => c.ev(([f, a]) => new Function('g', 'a', 'P', 'return ' + f)(window.__party.state().g, a, window.__party), [f, a]);
const all = async (cs, f, ms = 5000, a) => { for (const c of cs) if (!(await until(() => G(c, f, a), ms))) return false; return true; };
const id = c => c.ev(() => window.__party.me.id);
const start = (h, ids, set, a) => h.ev(([ids, set, a]) => window.__party.save(st => { st.players = st.players.filter(p => !p.bot); st.game = 'mozzie'; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.GAMES.mozzie.start(st, ids); new Function('g', 'a', set || '')(st.g, a); }), [ids, set, a]);
const put = (h, set, a) => h.ev(([set, a]) => window.__party.save(st => { new Function('g', 'a', 'now', 'st', set)(st.g, a, Date.now(), st); }), [set, a]); // 房主改一下状态（放一只虫）
const FAST = 'g.st0 = Date.now() + 300; g.in = 300; g.sp = Date.now() + 9e8;'; // 不自动出虫，自己放
const bug = (k, z, d = 60000) => `g.bn = (g.bn || 0) + 1; g.bugs[a] = { n: g.bn, m: 0, k: '${k}', z: ${z}, t: now - 1000, f: 900, d: ${d} };`;
const tap = async (c, who, z) => { // 真的用手指点画面上那张脸的那个地方
  const p = await c.ev(([who, z]) => { const P = window.__party, m = P.x('mz'), r = m.cv.getBoundingClientRect(), a = P.x('mzAt')(who, z); return { x: r.left + a.x, y: r.top + a.y }; }, [who, z]); await c.page.mouse.click(p.x, p.y); };
const ready = (cs) => all(cs, "P.state().game === 'mozzie' && !!P.x('mz') && !!P.x('mz').L && P.x('mzWait')(g) <= 0", 12000);

(async () => {
  await boot({ lat: 40 });
  const h = await client('Jia'), code = await h.ev(() => window.__party.state().code), H = await id(h);
  if (want('draw')) { // 人物叫 Worker 画：还没好也看得到人，不会空白；好了就换成真的；Worker 坏掉照样当场画
    console.log('── 画人 ──');
    await h.ev(() => { const x = window.__party.x, P = CanvasRenderingContext2D.prototype, d = P.drawImage, W = (window.__mzd = { n: 0, min: 1e9, st: 0, call: 0, off: 0 }); P.drawImage = function () { W.n++; return d.apply(this, arguments); }; window.__w1 = f => function () { const a = W.n + W.st, r = f.apply(this, arguments); W.call++; W.min = Math.min(W.min, W.n + W.st - a); return r; }; window.__w2 = f => function (c, id) { W.st++; if (!window.__party.state().g.ids.includes(id)) W.off++; return f.apply(this, arguments); }; x('mzPerson = window.__w1(mzPerson)'); x('mzStand = window.__w2(mzStand)'); });
    const D = () => h.ev(() => { const x = window.__party.x, m = x('mz'), g = window.__party.state().g; return { ...window.__mzd, rd: m && m.L ? g.ids.map(id => (m.rd || {})[x('chxOf')(id).vk] || 0) : [], bad: x('chxWkBad') }; });
    const eight = ch => h.ev(ch => window.__party.save(st => { const me = window.__party.me.id; st.players = st.players.filter(p => !p.bot); const ids = [me]; ch.forEach((c, i) => { st.players.push({ id: 'k' + c, name: 'P' + i, chips: 0, ch: c }); ids.push('k' + c); }); st.game = 'mozzie'; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.GAMES.mozzie.start(st, ids); st.g.st0 = Date.now() + 2500; st.g.in = 2500; st.g.sp = Date.now() + 9e8; }), ch);
    const CH = await h.ev(() => window.__party.x('CHX').map(d => d.id)), me = await h.ev(() => window.__party.x('chxOf')(window.__party.me.id).vk), F = CH.filter(c => c !== me);
    await eight(F.slice(0, 6)); await until(async () => { const o = await D(); return o.rd.length === 7 && o.rd.every(v => v === 2); }, 25000); const o1 = await D(); say('draw: everybody gets the real picture', o1.rd.length === 7 && o1.rd.every(v => v === 2), JSON.stringify(o1)); say('draw: while waiting there is always a face, never a blank', o1.call > 0 && o1.min > 0 && o1.off === 0); await sleep(300); const s1 = (await D()).st; await sleep(700); say('draw: the stand-in is gone afterwards', (await D()).st === s1);
    await put(h, "g.ph = 'over'; g.win = 0; g.bugs = {};"); await sleep(1500); const o2 = await D(); say('draw: the photo at the end keeps the same faces', o2.min > 0 && o2.st === s1, JSON.stringify(o2)); await sleep(5200); const n1 = await h.ev(() => window.__party.x('mz').n); await sleep(1200); say('draw: the photo stops drawing', (await h.ev(() => window.__party.x('mz').n)) === n1);
    await h.ev(() => { const w = window.__party.x('chxWk'); if (w) w.onerror({ preventDefault() {} }); else window.__party.x('chxWkBad = 1'); window.__mzd.min = 1e9; }); await eight(F.slice(6, 9)); await until(async () => { const o = await D(); return o.rd.length === 4 && o.rd.every(v => v === 2); }, 15000); const o3 = await D(); say('draw: no worker → drawn right here, nobody missing', o3.bad === 1 && o3.rd.every(v => v === 2) && o3.min > 0 && o3.st === s1, JSON.stringify(o3));
    await h.page.reload(); await until(() => h.ev(() => !!window.__party && !!window.__party.state()), 15000);
  }
  if (want('stand')) { // 还没画好先放的头像照：跟真的人差不多大、差不多位置，换过去不会跳很大一下（图印在 GitHub 的纸条，webp base64）
    const o = await h.ev(async () => { const x = window.__party.x, ids = x('CHX').map(d => d.id), H = 90, R = [], big = document.createElement('canvas'), B = big.getContext('2d'); big.width = 60 * ids.length; big.height = 150; B.fillStyle = '#4a5a8c'; B.fillRect(0, 0, big.width, 150);
      const mk = f => { const c = document.createElement('canvas'); c.width = 200; c.height = 240; const q = c.getContext('2d', { willReadFrequently: true }); q.translate(100, 150); f(q); const D = q.getImageData(0, 0, 200, 240).data; let t = 240, l = 200, r = 0; for (let j = 0; j < 150; j++) for (let i = 0; i < 200; i++) if (D[(j * 200 + i) * 4 + 3] > 120) { t = Math.min(t, j); l = Math.min(l, i); r = Math.max(r, i); } return [c, t, l, r]; };
      for (const [i, id] of ids.entries()) { for (let k = 0; k < 200 && !x('bgkFaceIm')(id, 'ok'); k++) await new Promise(r => setTimeout(r, 50)); const s = mk(q => x('mzStand')(q, id, H)), h = H / 0.44, m = mk(q => { q.save(); q.beginPath(); q.rect(-H * 1.2, -H * 0.12, H * 2.4, H * 1.4); q.clip(); x('chx2')(q, id, 0, h * 0.56, h, { anim: 'idle', t: 0, yaw: 0, shadow: false }); q.restore(); x('bgkHead')(q, id, 0, 0, H, { yaw: 0 }); }); B.drawImage(m[0], i * 60, 0, 60, 72); B.drawImage(s[0], i * 60, 76, 60, 72); R.push([id, ...[1, 2, 3].map(k => Math.round((s[k] - m[k]) / H * 100))]); } return { R, u: big.toDataURL('image/webp', 0.7) }; });
    say('stand: about the same size and place as the real one', o.R.length > 9 && o.R.every(r => Math.abs(r[1]) <= 25 && Math.abs(r[2] + r[3]) / 2 <= 25), JSON.stringify(o.R) /* 头顶、左、右差几 %（头像照只到胸口、有转一点，手和尾巴会不一样，所以左右只比中间） */); if (process.env.GITHUB_ACTIONS) try { const t = JSON.stringify(o.R) + '\n' + o.u; for (let i = 0; i * 3600 < t.length && i < 9; i++) require('fs').writeFileSync('/proc/' + process.ppid + '/fd/1', '::notice title=FAST stand ' + i + '::' + t.slice(i * 3600, i * 3600 + 3600).replace(/\n/g, '%0A') + '\n'); } catch {}
  }
  if (want('solo')) {
    console.log('── 一个人 + 电脑 ──');
    await start(h, [H], FAST); await ready([h]); const bots = await G(h, "g.ids.filter(x => x.startsWith('bot'))"); say('solo: two bots join', bots.length === 2);
    await put(h, bug('m', 1), H); say('solo: a bot shouts where it is', !!(await until(() => h.ev(() => { const s = window.__party.x('mz').say; return s && s.who && /鼻子/.test(s.t); }), 4000)));
    await tap(h, H, 1); say('solo: hit it on my own face', await all([h], 'g.got === 1'));
    await put(h, bug('m', 0), bots[0]); await sleep(200); await tap(h, bots[0], 0); say('solo: tapping a bot face hits the bug for it', await all([h], 'g.got === 2'));
    await start(h, [H], 'g.in = 200; g.st0 = Date.now() + 200;'); say('solo: bugs come by themselves', await all([h], 'Object.keys(g.bugs).length > 0', 6000));
    say('solo: nobody does anything → lives run out, game over', await all([h], "g.ph === 'over' && !g.win", 70000), JSON.stringify(await G(h, '({ ph: g.ph, lives: g.lives, got: g.got })')));
  }
  let b, a, A, B, url;
  const join = async () => { if (a) return; b = await client('小红', { room: code }); a = await client('小明', { room: code }); await until(async () => (await h.st()).players.filter(p => !p.bot).length === 3, 9000); A = await id(a); B = await id(b); url = a.page.url(); };
  if (want('three')) {
    console.log('── 三个人 ──'); await join(); const cs = [h, a, b];
    await start(h, [H, A, B], FAST); say('three: everybody is in the game', await ready(cs)); say('three: no bots added', await G(h, 'g.ids.length === 3 && g.lives === 4'));
    await put(h, bug('m', 1), A); await all(cs, '!!g.bugs[a]', 5000, A);
    say('three: friends can see it, the owner cannot', (await b.ev(A => window.__party.x('mzSees')(window.__party.state().g, window.__party.me.id, A), A)) && !(await a.ev(A => window.__party.x('mzSees')(window.__party.state().g, A, A), A)));
    say('three: the owner gets no spoken help while friends are here', await a.ev(() => !window.__party.x('mz').say));
    await tap(a, A, 3); say('three: wrong place → bug flies elsewhere, no life lost, everywhere', await all(cs, 'g.bugs[a] && g.bugs[a].m === 1 && g.bugs[a].z !== 3 && g.lives === 4 && g.got === 0', 5000, A)); await sleep(1100);
    await tap(a, A, await G(a, 'g.bugs[a].z', A)); say('three: right place → counted on all phones', await all(cs, 'g.got === 1 && !g.bugs[a]', 5000, A));
    await put(h, bug('b', 2), B); await all(cs, '!!g.bugs[a]', 5000, B); await sleep(200); await tap(b, B, 2); say('three: slapping a bee → stung, life lost on all phones', await all(cs, 'g.lives === 3 && !g.bugs[a] && g.mk[a].length === 1', 5000, B));
    await put(h, bug('b', 0, 1500), H); say('three: leaving a bee alone → counted', await all(cs, 'g.got === 2 && g.lives === 3', 6000));
    await put(h, bug('f', 0), A); await all(cs, '!!g.bugs[a]', 5000, A); await sleep(1000); await tap(a, A, 0); await sleep(500); say('three: slapping the flies does nothing', await G(h, '!!g.bugs[a]', A));
    for (let i = 0; i < 9; i++) { await a.page.dispatchEvent('#mzSh', 'pointerdown'); await sleep(90); } say('three: shake button gets rid of the flies', await all(cs, 'g.got === 3 && !g.bugs[a]', 5000, A));
    await put(h, bug('f', 0), B); await all(cs, '!!g.bugs[a]', 5000, B); for (let i = 0; i < 9; i++) { await b.ev(() => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 22, y: 3, z: 0 } }))); await sleep(200); } say('three: really shaking the phone works too', await all(cs, 'g.got === 4 && !g.bugs[a]', 5000, B));
    await put(h, bug('m', 4, 300), A); say('three: too slow → bitten, a bump stays on the face', await all(cs, 'g.lives === 2 && (g.mk[a] || []).length === 1', 6000, A));
    await put(h, `g.need = g.got + 1; ${bug('m', 0)}`, B); await all(cs, '!!g.bugs[a]', 5000, B); await sleep(150); await tap(b, B, 0); say('three: enough → level cleared', await all(cs, "g.ph === 'clear' || g.stage === 2", 5000)); say('three: next level starts by itself with full lives', await all(cs, "g.stage === 2 && g.ph === 'run' && g.lives === g.L", 9000));
    await put(h, "g.stage = 4; g.st0 = now; g.in = 0; g.sp = now + 9e8; g.bugs = {};"); await all(cs, 'g.stage === 4'); await sleep(500); await put(h, bug('m', 2), A); await all(cs, '!!g.bugs[a]', 5000, A); await sleep(200);
    const mx = await a.ev(A => { const x = window.__party.x; return [x('mzAt')(A, 2).x, x('mz').L.me.x]; }, A); await tap(a, A, 2); say('three: mirror level: left cheek is on the right side, tapping there counts', mx[0] > mx[1] && (await all(cs, '!g.bugs[a] && g.got >= 1', 5000, A)));
    await put(h, "g.stage = 5; g.got = 0; g.need = 1; g.bugs = {}; g.st0 = now; g.in = 0; g.sp = now + 9e8; g.see = { [a[0]]: [a[1]], [a[1]]: [a[2]], [a[2]]: [a[0]] };", [H, A, B]); await all(cs, 'g.stage === 5');
    say('three: blackout: each face is seen by only one friend', (await G(b, "!P.x('mzSees')(g, a[2], a[0]) && P.x('mzSees')(g, a[2], a[1])", [H, A, B])));
    await sleep(400); await put(h, bug('m', 0), H); await all(cs, '!!g.bugs[a]', 5000, H); await sleep(200); await tap(h, H, 0); say('three: last level cleared → everybody wins', await all(cs, "g.ph === 'over' && g.win === 1", 6000));
    await sleep(5200); const n0 = await a.ev(() => window.__party.x('mz').n); await sleep(1500); say('three: result picture stands still → nothing is drawn', (await a.ev(() => window.__party.x('mz').n)) === n0);
    await start(h, [H, A, B], FAST + 'g.stage = 2; g.lives = 1;'); await ready(cs); await put(h, bug('m', 0, 200), A); say('three: last life gone → everybody loses', await all(cs, "g.ph === 'over' && !g.win && !!document.querySelector('#mzEnd')", 7000));
    await sleep(700); await h.page.click('#coRetry'); say('three: host tries the same level again', await all(cs, "g.ph === 'run' && g.stage === 2 && g.lives === g.L && g.got === 0", 5000));
  }
  if (want('leave')) {
    console.log('── 有人走、回来 ──'); await join();
    await start(h, [H, A, B], FAST); await ready([h, a, b]); await put(h, bug('m', 0, 25000), A); await a.page.goto('about:blank');
    say('leave: his bug disappears, no life lost', await all([h, b], 'g.off && g.off[a] && !g.bugs[a] && g.lives === 4', 14000, A));
    await put(h, 'g.sp = 0;'); const seen = []; for (let i = 0; i < 14; i++) { seen.push(...(await G(h, 'Object.keys(g.bugs)'))); await sleep(200); } say('leave: new bugs only go to people who are here', seen.length > 0 && !seen.includes(A));
    await put(h, `g.sp = now + 9e8; g.bugs = {}; g.need = g.got + 1; ${bug('m', 0)}`, B); await all([h, b], '!!g.bugs[a]', 5000, B); await sleep(300); await tap(b, B, 0); say('leave: the two who are left clear the level', await all([h, b], "g.stage === 2 && g.ph === 'run'", 9000));
    await a.page.goto(url); say('return: he is back in the same level', (await until(() => a.has('#mzCv'), 12000)) && (await all([h, a, b], '!(g.off && g.off[a]) && g.stage === 2', 14000, A)));
    await put(h, `g.sp = now + 9e8; g.st0 = now; g.bugs = {}; g.need = 99; g.w0 = g.got; ${bug('m', 1)}`, A); await until(() => G(a, "!!g.bugs[a] && !!P.x('mz').L && P.x('mzWait')(g) <= 0", A), 8000); await sleep(400); await tap(a, A, 1); say('return: he can hit bugs again', await all([h, a, b], 'g.got === g.w0 + 1', 6000));
  }
  if (want('host')) {
    console.log('── 房主走了 ──'); await join();
    await start(h, [H, A, B], FAST); await ready([h, a, b]); await h.page.goto('about:blank');
    say('host: someone else becomes the host', await until(async () => (await b.ev(() => window.__party.state().hostId)) !== H, 25000)); const nh = (await b.ev(() => window.__party.state().hostId)) === B ? b : a;
    await put(nh, 'g.sp = 0;'); say('host: the game goes on, bugs keep coming', await all([a, b], 'Object.keys(g.bugs).length > 0 && !g.bugs[a]', 14000, H)); await put(nh, `g.sp = now + 9e8; g.bugs = {}; g.w0 = g.got; ${bug('m', 1)}`, A); await until(() => G(a, '!!g.bugs[a]', A), 5000); await sleep(300); await tap(a, A, 1); say('host: hits still count', await all([a, b], 'g.got === g.w0 + 1', 6000));
  }
  const errs = await done([h]); say('no page errors', !errs.length, errs.slice(0, 5).join(' | ')); console.log(bad ? `FAIL ${bad}` : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crash', e.message); process.exit(1); });
