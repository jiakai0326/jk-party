  // ═══ 🤝 挑战：跑步（画面）═══ 距离怎样算在 chal_count.js。
  // iPhone 的 Safari 屏幕一暗就停 GPS，所以要叫人开着屏幕；断掉的那段不会当成距离。跑哪里不存也不送，只存几米、多久。
  function chRun(o) { // 跟 chCam 一样的 o；goal / base 是米
    const root = document.createElement('div'); root.className = 'ch-full'; document.body.appendChild(root);
    const Q = s => root.querySelector(s), R = CHC.run(); let alive = true, wid = null, t0 = 0, wake = null, tick = 0, err = '', msg = '', msgW = false, msgT = 0, hidAt = 0, fixAt = 0, hit = false, holdT = 0, ended = false;
    const vc = () => { if (document.hidden) { hidAt = Date.now(); R.brk(); } else if (hidAt) { const s = Math.round((Date.now() - hidAt) / 1000); hidAt = 0; if (t0) note(`刚才离开画面 ${s} 秒，那段没有算`, 1); } };
    const close = () => { alive = false; clearInterval(tick); clearTimeout(holdT); if (wid != null) navigator.geolocation.clearWatch(wid); document.removeEventListener('visibilitychange', vc); if (wake) wake.off(); root.remove(); };
    const secs = () => Math.max(1, Math.ceil((performance.now() - t0) / 1000));
    const finish = () => { if (ended) return; ended = true; const m = Math.floor(R.m), s = t0 ? secs() : 1; close(); o.end(m, s, chKm(Math.floor(m / 10) * 10) + ' 公里'); };
    const note = (t, w) => { msg = t; msgW = !!w; msgT = Date.now() + 9000; draw(); };
    root.innerHTML = `<button class="ch-ib x" id="chX" aria-label="关掉">×</button><div class="ch-how"><h1 class="gl-h1">屏幕要一直开着</h1><p class="ch-mu">iPhone 一锁屏，GPS 就停。锁屏或切去别的 app 的那段，不会算。</p>
      <section class="gl ch-card"><ul class="ch-rules"><li><i>🔆</i><span>不要按旁边的锁屏键，拿着或绑在手臂上</span></li><li><i>📍</i><span>等上面写 <b>GPS 好</b> 才起跑</span></li><li><i>🚗</i><span>太快（像坐车）那段不算</span></li><li><i>🔒</i><span>跑去哪里不会存，也不会送出去。只存几公里、几点、跑多久。</span></li></ul></section><div class="sp"></div><p class="ch-err" id="chCe"></p><button class="gl-btn ye ch-w" id="chCgo">开始跑</button></div>`;
    Q('#chX').onclick = finish;
    Q('#chCgo').onclick = e => chBusy(e.currentTarget, async () => { sfx.unlock(); if (!navigator.geolocation) { Q('#chCe').textContent = '这台手机拿不到位置'; return; } const er = await o.begin(); if (!alive) return; if (er) { Q('#chCe').textContent = er; sfx.err(); return; } live(); });
    function live() {
      t0 = performance.now(); root.classList.add('ch-run'); wake = chWake(); document.addEventListener('visibilitychange', vc);
      root.innerHTML = `<div class="ch-gps">找 GPS…</div><div class="ch-km">0.00</div><small>公里</small><div class="two"><div><b id="chTi">0:00</b><small>时间</small></div><div><b id="chPa">–</b><small>每公里</small></div></div>
        <div class="ch-goal"><div class="ch-bar"><i></i></div><p><span>今天</span><span id="chTot"></span></p></div><div class="ch-msg"></div><button class="gl-btn ch-hold" id="chEnd"><i></i><span>按住：跑完，存起来</span></button>`;
      const b = Q('#chEnd'), up = () => { clearTimeout(holdT); b.classList.remove('on'); }; // 按住才停：放口袋碰到不会停
      b.onpointerdown = () => { b.classList.add('on'); clearTimeout(holdT); holdT = setTimeout(finish, 900); }; b.onpointerup = b.onpointercancel = b.onpointerleave = up;
      wid = navigator.geolocation.watchPosition(p => { if (!alive) return; err = ''; fixAt = Date.now(); const c = p.coords, ev = R.feed({ lat: c.latitude, lon: c.longitude, acc: c.accuracy, t: p.timestamp }); if (ev === 'add') { o.keep(R.m, secs()); if (!hit && o.base < o.goal && o.base + R.m >= o.goal) { hit = true; sfx.big(); fx.vib(200); note('今天做到了！可以继续跑'); } } if (ev === 'gap' && !msg) note('GPS 断了一下，那段没有算', 1); draw(); }, x => { err = x && x.code === 1 ? '位置被拒绝了。去手机设定 → 隐私 → 定位服务 → Safari，选「使用期间」' : ''; draw(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
      tick = setInterval(draw, 1000); draw();
    }
    function draw() {
      if (!alive || !t0) return; const s = Math.floor((performance.now() - t0) / 1000), m = R.m, a = o.base + m, H = Math.floor(s / 3600), hms = (H ? H + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'), pc = m > 100 && R.sec ? R.sec / m * 1000 : 0; if (msg && Date.now() > msgT) msg = '';
      Q('.ch-km').textContent = (Math.floor(m / 10) / 100).toFixed(2); Q('#chTi').textContent = hms; Q('#chPa').textContent = pc && pc < 3600 ? `${Math.floor(pc / 60)}:${String(Math.floor(pc % 60)).padStart(2, '0')}` : '–';
      Q('#chTot').textContent = `${(Math.floor(a / 10) / 100).toFixed(2)} / ${chKm(o.goal)} 公里`; Q('.ch-bar i').style.width = Math.min(100, a / o.goal * 100) + '%'; Q('.ch-bar').classList.toggle('ok', a >= o.goal);
      const old = fixAt && Date.now() - fixAt > 12000, g = Q('.ch-gps'), good = !R.weak && !old; g.className = 'ch-gps ' + (good ? 'g' : fixAt ? 'w' : ''); g.textContent = good ? 'GPS 好' : fixAt ? 'GPS 弱' : '找 GPS…';
      const e = Q('.ch-msg'), t = err || (R.fast ? '太快了，不像跑步。这段不算' : msg || (R.cool ? '刚才像坐车。再跑一分钟，就会接着算' : '') || (!good && fixAt ? 'GPS 弱，去空旷一点的地方' : '')); const dim = !t && s >= 3 && !!wake && !wake.ok(); /* 手机不给保持亮屏（例如旧 iPhone）：不讲的话 30 秒就锁屏，GPS 停了他还不知道 */ e.textContent = t || (dim ? '这台手机会自己锁屏：每半分钟碰一下屏幕，或去设定把「自动锁定」改成永不' : '屏幕要一直开着'); const ok = !!t && t === msg && !msgW; e.classList.toggle('wn', (!!t && !ok) || dim); e.classList.toggle('ok', ok);
    }
    return { finish };
  }
