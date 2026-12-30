// 🚪 先到的登入页（2026-12-26）。整个 app 压缩后还有 1.3 MB，慢 4G 要 6、7 秒；登入页只要最前面这一小段就画得出来、写得进去。
// build.py 把这一段放在 index.html 最前面（大段 CSS、联机工具、app.js 都在它后面）。登入页的程式不写第二份：__AUTH__ 就是整个 src/auth.js，
// __PRE__ / __KB__ 是从 app.js、online.js 剪来的几行（剪不到 build 会停），所以两边永远一样。
// 分工：写 email、写名字、想密码、切换「我是新的 / 我来过」这里自己做；真的要上网的（登入、返回大厅、Google…）先记住他按了什么，app.js 一到就交给它、帮他按下去。
// 正在打字的时候 app.js 到了：先不换画面（iPhone 键盘会收起来），等他按按钮才换。这里出任何错 = 退回「打开中」，跟以前一样。
(() => {
  const E = window.__early = { on: false, ok: false, main() {}, end() { E.ok = true; } }, root = document.getElementById('app'), boot0 = root.innerHTML;
  const again = () => { E.save && E.save(); location.reload(); };
  // 第一次打开：先装一个什么都不下载的 sw.js?e，下载到一半没网、再打开，看到的是自己的「没有网」那一页，不是浏览器的错误页。装过的不碰（整页到齐才装的那个在 app.js）
  if (!window.__jkTest && 'serviceWorker' in navigator && location.protocol === 'https:') try { navigator.serviceWorker.getRegistration().then(r => r || window.__swF || navigator.serviceWorker.register('sw.js?e')).catch(() => {}); } catch {}
  // 下载断了：浏览器不会讲（GitHub 上试过 Chrome 和 Safari 的引擎，断了页面一直停在「载入中」）。所以自己看：正在收的那段程式有没有变长，太久没变长 = 断了。
  // 讲清楚，给他再试；没碰过的人自己再试两次。断了以后又动起来：当作没断
  const T = window.__elT || 15000, tail = () => { const L = document.querySelectorAll('script,style'), e = L[L.length - 1]; let n = L.length; if (e) for (const c of e.childNodes) n += c.length || 0; return [n, !!(e && e.src && !window.supabase)]; }; // 第二个：在等联机工具（别的网站），不算断
  const ALL = +'__ALL__' || 4e6, got = () => { let n = 0; for (const e of document.querySelectorAll('script,style')) for (const c of e.childNodes) n += c.length || 0; return Math.max(1, Math.min(99, Math.round(n / ALL * 100))); }; // 下载了几成（build.py 把整页多长写进来）
  let len = 0, at = Date.now(), slow = 0; const t0 = at, busy = () => !!(E.busy && E.busy()), tell = s => { const p = document.querySelector('#boot p'); if (p) p.textContent = s; };
  const lost = () => {
    E.lost = true; let n = 9; try { n = +sessionStorage.getItem('jk_again') || 0; } catch {}
    const auto = n < 2 && !busy() && navigator.onLine !== false /* 没网：重开会掉去浏览器的「没有连线」那页 */, s = '网络断了一下，没有下载完。'; if (auto) { setTimeout(() => { if (E.ok || !E.lost) return; if (busy()) return E.say(s, true); try { sessionStorage.setItem('jk_again', n + 1); } catch {} again(); }, 2500); }
    if (E.on) return E.say(auto ? s + '马上再试…' : s, !auto); tell(auto ? s + '马上再试…' : s); const p = document.querySelector('#boot p'); if (auto || !p || document.getElementById('elAg')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'gl-btn'; b.id = 'elAg'; b.textContent = '再试一次'; b.onclick = again; p.after(b);
  };
  const look = () => {
    if (E.ok) { try { sessionStorage.removeItem('jk_again'); } catch {} return; } const [n, wait] = tail(), now = Date.now();
    if (n !== len || wait) { len = n; at = now; if (E.lost && !wait) { E.lost = false; const b = document.getElementById('elAg'); if (b) b.remove(); if (E.on) E.say('又连上了，还在下载'); else tell('又连上了，还在下载'); } }
    let end = 0; try { end = performance.getEntriesByType('navigation')[0].responseEnd; } catch {}
    if (!E.lost && now - at > (end > 0 || document.readyState !== 'loading' ? Math.min(T, 3000) : T)) lost(); // end > 0：浏览器说收完了，可是 app.js 没跑到最后
    if (!slow && !E.lost && now - t0 > 20000) { slow = 1; tell('网络很慢，还在下载，不用关掉'); }
    setTimeout(look, 500);
  }; setTimeout(look, 500);
  try { (() => { // 要一层 function：同名的 function 才可以后面盖前面
    /*__PRE__*/
    let joinN = 0, code = null, acct = store.get('pg.acct', null); const app = root, ov = {}, OFF = '', HALL = 'HALL', SB_URL = '', SB_KEY = '', APP_V = '', chxKey = {}, CHX_AN = {}, GAMES = {}, S = null, ui = {}, admin = {}, no = () => {};
    const me = { id: '', name: (acct && acct.name) || store.get('pg.name', '') }, sb = { rpc: no }, sfx = { unlock: no, tap: no, err: no, ok: no }, fx = { toast: no }, invalidate = no, leaveRoom = no, home = no, offSet = no, adminAuto = no, olSync = no, shAlive = no, shellDraw = no, shFace = no, shCalm = no, chx2 = no, createRoom = no, joinRoom = no, chAvail = no, chOpen = no;
    /*__AUTH__*/
    // 同名的后面盖前面：这三个在这里不做真的
    function auPaint() {} // 人物的程式（chx.js）还没到，先只有背景；到了马上补画
    function auClient() { throw Error('early'); }
    function auSign() { E.id = 'auDo'; wait(); return new Promise(no); } // 名字、密码先由 auth.js 自己检查过才会到这里
    const K = 'pg.auDraft', form = () => app.querySelector('.au form'), val = s => { const e = $(s); return e ? e.value : ''; };
    const HERE = ['auR1', 'auR0', 'auEye', 'auEm', 'auPwL', 'auDo', 'auOut'], here = id => HERE.includes(id) || (id === 'auNx' && !AUTH_ON.mail) || (id === 'auBk' && !!$('#auP')); // 不用上网的
    const wait = ms => { clearTimeout(E.t); E.t = setTimeout(() => { if (!E.id || E.lost) return; E.say(`还在下载游戏 ${got()}%，好了会自己继续`); wait(500); }, ms || 1200); };
    E.say = (t, btn) => { const f = form(); if (!f) return; let p = $('#elMsg'); if (!p) { p = document.createElement('p'); p.className = 'au-s'; p.id = 'elMsg'; p.setAttribute('role', 'status'); f.append(p); } p.textContent = t; if (btn && !$('#elAg')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'au-l'; b.id = 'elAg'; b.textContent = '再下载一次'; f.append(b); } };
    E.busy = () => !!(E.id || E.out || val('#auE') || $('#auP') || (document.activeElement && document.activeElement.closest && document.activeElement.closest('.au input')));
    E.save = () => { try { const e = val('#auE') || au.email, n = val('#auN') || au.name; if (e || n) sessionStorage.setItem(K, JSON.stringify([e, n])); } catch {} }; // 重新下载：写好的 email 和名字留着，密码不存
    const snap = () => { const a = document.activeElement, i = a && a.closest && a.closest('.au input') ? a.id : ''; let r = null; try { r = i && [a.selectionStart, a.selectionEnd]; } catch {} return { two: !!$('#auP'), email: au.email, typo: au.typo, reg: au.reg, open: au.open, name: $('#auN') ? val('#auN') : au.name, e: val('#auE'), p: val('#auP'), show: !!$('#auP') && $('#auP').type === 'text', err: $('#auErr') ? $('#auErr').textContent : '', at: i, r }; };
    const give = id => { const s = snap(), m = E.m; E.end(); m.go(); m.fill(s, id); }; // 交给 app.js
    E.end = () => { E.ok = true; E.on = false; E.id = ''; ui.page = null; au.d = null; clearTimeout(E.t); try { sessionStorage.removeItem(K); } catch {} document.removeEventListener('click', tap, true); };
    E.main = m => { E.ok = true; E.m = m; if (E.id || !E.busy()) return give(E.id); m.hold(); }; // app.js 到了
    const tap = e => { const b = e.target.closest && e.target.closest('.au button'); if (!b || !E.on) return;
      if (b.id === 'elAg') { e.stopPropagation(); return again(); } if (E.m) { e.preventDefault(); e.stopPropagation(); return give(b.id); }
      if (E.id) { e.preventDefault(); e.stopPropagation(); return; } if (here(b.id)) { if (b.id === 'auOut') E.out = 1; /* 跳去真的浏览器：教他的那句字还没出来，先不换画面 */ return; }
      e.preventDefault(); e.stopPropagation(); E.id = b.id; if (b.id !== 'auBk') { b.disabled = true; b.textContent = '等一下…'; } wait(); };
    // 跟 auth.js 的 auBoot 一样的条件：只有「没登入过、要叫他登入」才先画。从 Google / 信回来、挑战的链接、离线、登入到一半：照旧等 app.js
    let off = navigator.onLine === false; try { off = off || localStorage.getItem('pg.offline') === '1'; } catch {}
    if (!off && auOn() && !auUser() && !auBack() && !/[?&]chal=/.test(location.search) && !auGuest() && !auKept() && !auOtp() && !store.get('pg.auGo', null)) {
      try { const d = JSON.parse(sessionStorage.getItem(K) || 'null'); if (d) { au.email = d[0] || ''; au.name = d[1] || ''; au.open = true; } } catch {}
      const r = auRoom(); au.go = r ? { room: r } : null; document.addEventListener('click', tap, true); auPage(); E.on = true;
      /*__KB__*/
    }
  })(); } catch (e) { E.on = false; E.main = null; E.end = () => { E.ok = true; }; root.innerHTML = boot0; console.warn('early', e); }
})();
