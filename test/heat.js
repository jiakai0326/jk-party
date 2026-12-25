// 🌡️ 量每个游戏有没有白白做工（2026-12-25 加）。只量，不算过不过。
//   node test/heat.js count [游戏,游戏…]   数：循环几次、画布重画几次、其中几次跟上一张一模一样、计时器、讯息、离开以后剩什么
//   node test/heat.js cpu   [游戏,游戏…]   量：主线程一秒忙几毫秒（不装数数的东西，才准）
//   HTML=别的 party.html 可以量另一版；SECS=每段几秒；TAP=1 量的时候每 0.4 秒点一下画布；SHARD=1/14 分开跑；AFTER="JS" 开始后在房主那里先跑一段（例如跳到成绩）
const { chromium } = require('playwright'), start = require('./srv'), path = require('path'), sleep = ms => new Promise(r => setTimeout(r, ms));
const mode = process.argv[2] || 'count', pick = (process.argv[3] || '').split(',').filter(Boolean), SECS = +(process.env.SECS || 4), WAIT = +(process.env.WAIT || 5500), DPR = +(process.env.DPR || 3);
const base = () => { // 两种都要：iPhone 的像素比例、降温要开
  window.__jkTest = 1; window.__gfxOn = 1;
  const H = (window.__heat = { on: 0, tracks: [], sens: {} });
  try { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async c => { const s = await g(c); H.tracks.push(...s.getTracks()); return s; }; } catch {}
  const A = window.addEventListener, D = window.removeEventListener;
  window.addEventListener = function (t, ...a) { if (/^device/.test(t)) H.sens[t] = (H.sens[t] || 0) + 1; return A.call(this, t, ...a); };
  window.removeEventListener = function (t, ...a) { if (/^device/.test(t)) H.sens[t]--; return D.call(this, t, ...a); };
};
const count = () => {
  const H = window.__heat; Object.assign(H, { raf: 0, fns: new Map(), tick: 0, tmo: 0, iv: new Map(), msg: 0, item: 0, db: 0, mut: 0, cv: new Map(), gl: 0, glSame: 0, f: 0 });
  const raf = window.requestAnimationFrame.bind(window), src = f => String(f.__src || f).replace(/\s+/g, ' ').slice(0, 90);
  window.requestAnimationFrame = cb => raf(t => { if (H.on) { H.raf++; const s = src(cb); H.fns.set(s, (H.fns.get(s) || 0) + 1); } return cb(t); });
  const flip = () => { H.f++; raf(flip); }; raf(flip);
  const SI = window.setInterval, CI = window.clearInterval, ST = window.setTimeout;
  window.setInterval = (f, ms, ...a) => { const id = SI((...z) => { if (H.on) H.tick++; return typeof f === 'function' ? f(...z) : eval(f); }, ms, ...a); H.iv.set(id, ms + ' ' + src(f)); return id; };
  window.clearInterval = id => { H.iv.delete(id); return CI(id); };
  window.setTimeout = (f, ms, ...a) => ST(typeof f === 'function' ? (...z) => { if (H.on) H.tmo++; return f(...z); } : f, ms, ...a);
  const F = window.fetch; window.fetch = (u, o) => { if (H.on && typeof u === 'string') { if (/\/bc$/.test(u)) { H.msg++; try { const p = JSON.parse(o.body).payload; H.item += p && p.b ? p.b.length : 1; } catch {} } else if (/\/(db|rpc)$/.test(u)) H.db++; } return F(u, o); };
  new MutationObserver(l => { if (H.on) H.mut += l.length; }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
  // 画布：这一张画的指令跟上一张一样 = 白画
  let ids = 0; const oid = o => o.__hid || Object.defineProperty(o, '__hid', { value: ++ids }).__hid;
  const mix = (h, v) => { if (typeof v === 'number') { h = Math.imul(h ^ (v * 1024 | 0), 16777619); return Math.imul(h ^ (v * 7 % 1 * 1e6 | 0), 16777619); } if (typeof v === 'string') { for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619); return h; } if (v && typeof v === 'object') { if (Array.isArray(v)) { for (const x of v) h = mix(h, x); return h; } if (v.__gh != null) return Math.imul(h ^ v.__gh, 16777619); if (v instanceof HTMLVideoElement) return h ^ (v.currentTime * 1000 | 0); const r = H.cv.get(v); return Math.imul(h ^ oid(v) ^ (r ? r.ver * 7919 : 0), 16777619); } return Math.imul(h ^ (v ? 3 : 5), 16777619); };
  const rec = cv => { let r = H.cv.get(cv); if (!r) H.cv.set(cv, (r = { f: -1, h: 7, last: 0, ver: 0, n: 0, same: 0, ops: 0, px: 0 })); return r; };
  const close = r => { if (r.f < 0) return; if (H.on || r.on) { r.n++; if (r.h === r.last) r.same++; } if (r.h !== r.last) r.ver++; r.last = r.h; r.h = 7; r.f = -1; };
  const op = (cv, k, a) => { const r = rec(cv); if (r.f !== H.f) { close(r); r.f = H.f; r.on = H.on; } r.h = mix(r.h, k); for (let i = 0; i < a.length; i++) r.h = mix(r.h, a[i]); if (H.on) r.ops++; return r; };
  const P = CanvasRenderingContext2D.prototype;
  for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (/^(constructor|canvas|get|is|measure)/.test(k)) continue;
    if (/^create/.test(k)) { const o = P[k]; P[k] = function (...a) { const g = o.apply(this, a); if (g) { let h = 7; for (const x of a) h = mix(h, x); Object.defineProperty(g, '__gh', { value: h, writable: true }); } return g; }; }
    else if (typeof d.value === 'function') { const o = d.value; P[k] = function (...a) { op(this.canvas, k, a); return o.apply(this, a); }; }
    else if (d.set) Object.defineProperty(P, k, { get: d.get, set(v) { op(this.canvas, k, [v]); d.set.call(this, v); }, configurable: true }); }
  const cs = CanvasGradient.prototype.addColorStop; CanvasGradient.prototype.addColorStop = function (a, b) { this.__gh = mix(mix(this.__gh | 0, a), b); return cs.call(this, a, b); };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) { const G = C.prototype; for (const k of Object.getOwnPropertyNames(G)) { if (!/^(uniform[M1234]|bufferSubData|bufferData|draw(Arrays|Elements)|texSubImage2D|texImage2D)/.test(k)) continue; const o = G[k]; G[k] = function (...a) { const r = op(this.canvas, k, a.map(x => (x && x.BYTES_PER_ELEMENT ? Array.from(x.length > 600 ? x.subarray(0, 600) : x) : typeof WebGLUniformLocation !== 'undefined' && x instanceof WebGLUniformLocation ? oid(x) : x))); r.gl = 1; if (H.on && /^draw/.test(k)) r.dc = (r.dc || 0) + 1; return o.apply(this, a); }; } }
  H.reset = () => { H.raf = H.tick = H.tmo = H.msg = H.item = H.db = H.mut = 0; H.fns.clear(); for (const r of H.cv.values()) { r.n = r.same = r.ops = 0; r.dc = 0; } };
  H.read = s => { const q = v => Math.round(v / s * 10) / 10, D = window.devicePixelRatio, cvs = [];
    for (const [c, r] of H.cv) { if (!c.isConnected) { if (!r.n) H.cv.delete(c); else if (r.n / s > 3) cvs.push({ id: 'offscreen', w: c.width, h: c.height, n: q(r.n), same: q(r.same), ops: q(r.ops) }); continue; } const b = c.getBoundingClientRect(); if (!b.width) continue;
      cvs.push({ id: c.id || c.className || c.parentElement.id || c.parentElement.className, w: c.width, h: c.height, over: Math.round(c.width * c.height / (b.width * b.height * D * D) * 100) / 100, seen: getComputedStyle(c).visibility !== 'hidden', n: q(r.n), same: q(r.same), ops: q(r.ops), gl: r.gl, dc: r.dc && q(r.dc) }); }
    return { raf: q(H.raf), fns: [...H.fns].map(([k, v]) => q(v) + ' ' + k).filter(x => parseFloat(x) >= 3), tick: q(H.tick), tmo: q(H.tmo), msg: q(H.msg), item: q(H.item), db: q(H.db), mut: q(H.mut), cv: cvs.sort((a, b) => b.n - a.n) }; };
};
const look = () => { const H = window.__heat, S = window.__party.state(), an = {}; const ok = new Set(['transform', 'opacity', 'offset', 'easing', 'composite', 'computedOffset', 'scale', 'rotate', 'translate']);
  for (const a of document.getAnimations()) { if (a.playState !== 'running' || !a.effect) continue; const t = a.effect.getComputedTiming(), el = a.effect.target; if (t.iterations !== Infinity) continue; const p = [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k)))].filter(k => !ok.has(k)), n = (a.animationName || 'js') + (p.length ? '!' + p.join('+') : ''); an[n] = (an[n] || 0) + 1; }
  const blur = [...document.querySelectorAll('#app *, #ov *')].filter(e => { const c = getComputedStyle(e); return (c.filter !== 'none' || (c.backdropFilter && c.backdropFilter !== 'none')) && e.getClientRects().length; }).map(e => (e.className.baseVal ?? e.className) || e.tagName);
  return { ph: S && S.phase, g: S && S.g && S.g.ph, an, blur: [...new Set(blur)].slice(0, 6), nblur: blur.length, live: H.tracks.filter(t => t.readyState === 'live').map(t => t.kind), sens: Object.entries(H.sens).filter(([, n]) => n > 0).map(([k, n]) => k + n), iv: H.iv ? H.iv.size : 0 }; };
(async () => {
  const srv = await start({ lat: 40, html: process.env.HTML || path.join(__dirname, '..', 'party.html') }), url = 'http://localhost:' + srv.port + '/', errs = [];
  const br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', ...(process.env.GPU ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : [])] });
  const open = async (name, room) => { const ctx = await br.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, deviceScaleFactor: DPR, permissions: ['camera', 'microphone'] }), page = await ctx.newPage();
    await page.route('**/unpkg.com/**', r => { const u = r.request().url(); return u.includes('supabase') ? r.fulfill({ path: path.join(__dirname, 'fake_sb.js'), contentType: 'text/javascript' }) : u.includes('/three@') ? r.fulfill({ path: path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.min.js'), contentType: 'text/javascript' }) : r.abort(); });
    for (const u of ['**/fonts.g*/**', '**/cdn.jsdelivr.net/**', '**/storage.googleapis.com/**']) await page.route(u, r => r.abort());
    page.on('pageerror', e => errs.push(name + ': ' + e.message)); page.on('dialog', d => d.accept());
    await page.addInitScript(base); if (mode === 'count') await page.addInitScript(count);
    await page.goto(url + (room ? '?room=' + room : '')); await page.waitForSelector('#hall, #join'); await page.fill('#nm', name); await page.click(room ? '#join' : '#host'); await page.waitForSelector('.lobby, .stage');
    const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable'); return { page, cdp, ev: (f, a) => page.evaluate(f, a) }; };
  const h = await open('Jia Kai'), code = await h.ev(() => window.__party.state().code), g = await open('小明', code); await sleep(700);
  await h.ev(() => window.__party.save(st => { for (let i = 1; i <= 2; i++) st.players.push({ id: 'bot' + i + 'x', name: '电脑 ' + i, chips: 100, bot: true }); })); await sleep(500);
  const met = async c => Object.fromEntries((await c.cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const span = async (tap, secs = SECS) => { const cs = [h, g], a = [], t0 = Date.now(); for (const c of cs) { if (mode === 'count') await c.ev(() => { window.__heat.reset(); window.__heat.on = 1; }); a.push(await met(c)); }
    if (tap) { const e = Date.now() + secs * 1000; while (Date.now() < e) { for (const c of cs) await c.ev(() => { const v = [...document.querySelectorAll('#app canvas')].filter(x => x.getBoundingClientRect().width > 150).pop(); if (!v) return; const b = v.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, clientX: b.left + b.width * (0.25 + Math.random() / 2), clientY: b.top + b.height * (0.3 + Math.random() / 3) }; v.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => v.dispatchEvent(new PointerEvent('pointerup', o)), 120); }).catch(() => {}); await sleep(400); } } else await sleep(secs * 1000);
    const out = []; for (let i = 0; i < 2; i++) { const c = cs[i], b = await met(c), s = b.Timestamp - a[i].Timestamp, d = k => Math.round((b[k] - a[i][k]) / s * 10) / 10, ms = k => Math.round((b[k] - a[i][k]) / s * 1000);
      const r = { task: ms('TaskDuration'), script: ms('ScriptDuration'), lay: d('LayoutCount'), layms: ms('LayoutDuration'), sty: d('RecalcStyleCount') }; if (mode === 'count') Object.assign(r, await c.ev(s => { window.__heat.on = 0; return window.__heat.read(s); }, s)); Object.assign(r, await c.ev(look)); out.push(r); } return out; };
  const show = (tag, r) => { for (let i = 0; i < 2; i++) console.log('HEAT ' + JSON.stringify({ tag, who: i ? 'guest' : 'host', ...r[i] })); };
  await sleep(1500); show('LOBBY0', await span());
  let keys = pick.length ? pick : await h.ev(() => Object.keys(window.__party.GAMES)); if (process.env.SHARD) { const [a, n] = process.env.SHARD.split('/').map(Number); keys = keys.filter((k, i) => i % n === a - 1); }
  for (const k of keys) { try {
    await h.ev(k => window.__party.lobby.pickGame(k), k); await sleep(300); await h.ev(() => window.__party.lobby.start()); await sleep(1200);
    if (process.env.AFTER) await h.ev(s => window.__party.x(s), process.env.AFTER);
    await sleep(WAIT - 1200); show(k, await span()); if (process.env.TAP) show(k + ':tap', await span(1));
    await h.ev(() => window.__party.lobby.toLobby()); await sleep(1800); show(k + ':left', await span(0, 2));
  } catch (e) { console.log('HEAT ' + JSON.stringify({ tag: k, err: String(e).slice(0, 200) })); } }
  console.log('ERRORS', JSON.stringify([...new Set(errs)]).slice(0, 2000)); await br.close(); srv.close();
})();
