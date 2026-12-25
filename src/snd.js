  // ═══ 🔈 没有声音的时候：自己看得出来、讲得出来（2026-12-25）═══
  // 小牌子 #sndPill：平时看不到。sfx 里面的 look() 发现「游戏想出声，可是声音没有在走」才出来；点一下就修（换新的 AudioContext 要有手指那一下）。
  // 卡片 #sndCard：菜单「没有声音？点这里修」→ 放声音 → 问听到了吗 → 没听到就换一条路再放 → 还是没有就给一行诊断让他截图。什么都不会自己送出去。
  let sndTaps = 0, sndTapAt = 0;
  function sndPill(k) { // k：'' 收起来 · 'dead' 叫不醒 · 'off' 音效关着
    let b = document.getElementById('sndPill'); if (!k) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'sndPill'; b.className = 'snd-pill'; b.onclick = sndTap; document.body.appendChild(b); }
    const t = k === 'off' ? '🔇 音效关着，点一下打开' : '🔇 点一下开声音'; if (b.textContent !== t) b.textContent = t;
  }
  function sndTap() {
    const now = Date.now(); sndTaps = now - sndTapAt < 30000 ? sndTaps + 1 : 1; sndTapAt = now; sndPill('');
    if (sndTaps >= 3) { sndTaps = 0; return sndFix(); } // 点了两次还是没有：打开整张卡
    micSndFix(); sfx.wake();
  }
  function sndDiag(r) { // 一行，他截图给 Claude
    const u = navigator.userAgent || '', os = /OS (\d+)[_.](\d+)/.exec(u), sv = /Version\/([\d.]+)/.exec(u), i = r || sfx.info();
    const at = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ? '主画面版' : micInApp() ? 'App 里面' : /CriOS/.test(u) ? 'Chrome' : 'Safari';
    return [/iP(hone|ad|od)/.test(u) ? 'iOS ' + (sv ? sv[1] : os ? os[1] + '.' + os[2] : '?') : /Android/.test(u) ? 'Android' : 'PC', at, 'v' + APP_V, `声音 ${i.st}${i.go ? ' 在走' : ' 没在走'}`, `模式 ${i.as}`,
      mic.on ? '开着麦' : micOthers().length ? '别人开麦' : '没开麦', MR.ctx ? `麦那条 ${MR.ctx.state}` : '', `垫底 ${i.hush}`, i.alt ? '第二条路' : '第一条路', `换过 ${i.made} 次`].filter(Boolean).join(' · ');
  }
  function sndFix() { // 菜单和小牌子都走这里（一定要在 click 里面叫）
    let c = document.getElementById('sndCard'); if (!c) { c = document.createElement('div'); c.id = 'sndCard'; c.className = 'snd-card'; document.body.appendChild(c); }
    const shut = () => c.remove(), btn = (id, t) => `<button id="${id}">${t}</button>`;
    const ask = async n => { // n = 第几次放
      micSndFix(); c.innerHTML = '<b>🔈 正在放声音…</b>'; const r = await sfx.fix(n); if (!c.isConnected) return;
      c.innerHTML = `<b>${n ? '🔈 换了一条路再放一次，听到了吗？' : '🔈 刚才有没有听到声音？'}</b><p>没有的话先看：静音键有没有开着 · 音量键按大${mic.on ? '（开着麦的时候音量是另外算的，要再按大一次）' : ''} · 有没有连着蓝牙耳机</p><div>${btn('sndNo', '没听到')}${btn('sndYes', '听到了')}</div>`;
      c.querySelector('#sndYes').onclick = () => { sfx.keep(true); shut(); };
      c.querySelector('#sndNo').onclick = () => (n ? last(r) : ask(1));
    };
    const last = r => { sfx.keep(false);
      c.innerHTML = `<b>还是没有声音</b><p>${mic.on ? '先关掉 🎤 再试一次。' : ''}截图这张发给 Claude：</p><small id="sndDiag">${esc(sndDiag(r))}</small><div>${btn('sndYes', '知道了')}</div>`;
      c.querySelector('#sndYes').onclick = shut;
    };
    ask(0);
  }
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#mFixSnd')) sndFix(); }); // 菜单怎样画都不用管：有这个按钮就会动
