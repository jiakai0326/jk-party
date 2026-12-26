// 🍎 让现有的 t_* 改用 Safari 的引擎（WebKit）+ 手机 + 真的触控跑，测试本身一个字不用改。用法看 t_ios.js：node -r ./test/ios.js test/t_x.js
// 只有带着 -r 才有用；平常的测试还是 chromium。page.click / 滑鼠点一下 = 手指点一下（WebKit 自己的 tap）。
// CDP 是 Chromium 才有的：Input.dispatchTouchEvent 在这里用网页事件合成（只当参考，不等于真的手指），其他的当没事
const pw = require('playwright'), UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const VP = process.env.IOS_VP ? process.env.IOS_VP.split('x').map(Number) : null; // 例如 320x568：全部改成这个大小，横的就倒过来
const size = v => (!v || !VP ? v : v.width > v.height ? { width: VP[1], height: VP[0] } : { width: VP[0], height: VP[1] });
const cut = o => { const r = {}; for (const k of ['force', 'timeout', 'position', 'noWaitAfter', 'trial', 'strict']) if (o && o[k] != null) r[k] = o[k]; return r; };
const handle = h => { if (h && !h.__ios) { h.__ios = 1; h.click = o => h.tap(cut(o)); } return h; };
function touch(page) { // Input.dispatchTouchEvent 的替身
  let down = null; if (process.env.IOS_TAP) return async p => { const q = (p.touchPoints || [])[0]; if (p.type === 'touchStart') down = q; else if (p.type === 'touchMove') down = null; else if (p.type === 'touchEnd' && down) await page.touchscreen.tap(down.x, down.y); }; // IOS_TAP：按下和放开当成真的点一下（没有按着）
  return p => page.evaluate(({ type, pts }) => {
    const G = window.__iosT || (window.__iosT = { on: new Map() }), T1 = o => { const d = { identifier: o.id, target: o.el, clientX: o.x, clientY: o.y, pageX: o.x + scrollX, pageY: o.y + scrollY }; try { return new Touch(d); } catch { return d; } }, mk = (t, el, x, y, id) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id + 50, pointerType: 'touch', isPrimary: !id, clientX: x, clientY: y, buttons: t === 'pointerup' ? 0 : 1 }));
    const tl = () => [...G.on.values()].map(T1), te = (t, el, ch) => { const d = { touches: tl(), targetTouches: tl().filter(q => q.target === el), changedTouches: ch }; let e; try { e = new TouchEvent(t, { bubbles: true, cancelable: true, ...d }); } catch { e = new Event(t, { bubbles: true, cancelable: true }); for (const k in d) Object.defineProperty(e, k, { value: d[k] }); } return el.dispatchEvent(e); };
    if (type === 'touchStart' || type === 'touchMove') pts.forEach((q, i) => { const id = q.id ?? i, o = G.on.get(id); if (!o) { const el = document.elementFromPoint(q.x, q.y) || document.body, n = { id, el, x: q.x, y: q.y, x0: q.x, y0: q.y }; G.on.set(id, n); mk('pointerdown', el, q.x, q.y, id); n.no = !te('touchstart', el, tl().filter(t => t.identifier === id)); } else { o.x = q.x; o.y = q.y; mk('pointermove', o.el, q.x, q.y, id); te('touchmove', o.el, tl().filter(t => t.identifier === id)); } });
    else for (const o of [...G.on.values()]) { const ch = tl().filter(t => t.identifier === o.id); G.on.delete(o.id); mk(type === 'touchCancel' ? 'pointercancel' : 'pointerup', o.el, o.x, o.y, o.id); const ok = te(type === 'touchCancel' ? 'touchcancel' : 'touchend', o.el, ch); const at = document.elementFromPoint(o.x, o.y); if (type === 'touchEnd' && ok && !o.no && Math.hypot(o.x - o.x0, o.y - o.y0) < 10 && o.el.isConnected && (o.el === at || o.el.contains(at) || (at && at.contains(o.el)))) o.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: o.x, clientY: o.y, detail: 1 })); }
  }, { type: p.type, pts: p.touchPoints || [] });
}
function page(p) {
  if (p.__ios) return p; p.__ios = 1; const vs = p.setViewportSize.bind(p); p.setViewportSize = v => vs(size(v));
  p.click = (s, o) => p.tap(s, cut(o)); p.mouse.click = (x, y) => p.touchscreen.tap(x, y);
  for (const k of ['$', 'waitForSelector']) { const f = p[k].bind(p); p[k] = async (...a) => handle(await f(...a)); } const f2 = p.$$.bind(p); p.$$ = async (...a) => (await f2(...a)).map(handle);
  const L = p.locator('body').constructor.prototype; if (!L.__ios) { L.__ios = 1; L.click = function (o) { return this.tap(cut(o)); }; }
  return p;
}
function ctx(c) {
  const np = c.newPage.bind(c), gp = c.grantPermissions.bind(c); c.on('page', page); c.newPage = async () => page(await np()); c.grantPermissions = (l, o) => gp(l.filter(x => x === 'geolocation'), o);
  c.newCDPSession = async p => { const T = touch(p); return { send: async (m, a) => (m === 'Input.dispatchTouchEvent' ? T(a) : m === 'Emulation.setCPUThrottlingRate' ? {} : (console.log('ios: 没有 CDP ' + m), {})), on() {}, off() {}, detach: async () => {} }; };
  return c;
}
const launch = async () => { const b = await pw.webkit.launch(), nc = b.newContext.bind(b); b.newContext = async (o = {}) => { const q = { ...o, isMobile: true, hasTouch: true, userAgent: o.userAgent || UA, viewport: size(o.viewport || { width: 390, height: 664 }), permissions: (o.permissions || []).filter(x => x === 'geolocation') }; return ctx(await nc(q)); }; b.newPage = async o => (await b.newContext(o)).newPage(); console.log('ios: WebKit ' + b.version()); return b; };
pw.chromium.launch = launch; pw.chromium.connect = launch; delete process.env.JK_BROKER;
