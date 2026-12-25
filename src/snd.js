  // ═══ 🔈 没有声音的时候：自己看得出来、讲得出来（2026-12-25）═══
  // 小牌子 #sndPill：平时看不到。sfx 里面的 look() 发现「游戏想出声，可是声音没有在走」才出来；点一下就修（换新的 AudioContext 要有手指那一下）。
  // 卡片 #sndCard：菜单「没有声音？点这里修」→ 放声音 → 问听到了吗 → 没听到就换后路（普通 <audio>）再放 → 还是没有就看一行诊断。
  // 自动记录（他 2026-12-25 说：「人家按了你就存一个 log，你自己看」）：按修理 / 小牌子 / 答听到没听到，就在 party_feedback 存一行手机的声音状态（game = '🔈 声音'）。没有名字、没有个人资料；一次开页面最多 6 行；存不到就算了。
  let sndTaps = 0, sndTapAt = 0;
  let sndN = 0; const sndId = Math.random().toString(36).slice(2, 6); // 同一次开页面的几行认得出是同一台
  async function sndLog(ev, r) {
    if (sndN >= 6) return; sndN++;
    try {
      const a = sfx.info(); await new Promise(z => setTimeout(z, 400)); const b = sfx.info(), els = [...document.querySelectorAll('audio')].filter(x => !x.paused).length + b.on;
      const msg = `${ev} · #${sndId}-${sndN} · ${sndDiag({ ...b, go: r ? r.go : b.ct > a.ct && b.st === 'running' })} · 时间 ${a.ct.toFixed(2)}→${b.ct.toFixed(2)} · ${b.sr}Hz · 垫底 ${a.ht.toFixed(2)}→${b.ht.toFixed(2)}${b.he ? ' 错' + b.he : ''} · ${els} 个 audio 在播 · 音效${b.muted ? '关' : '开'} · ${b.away < 0 ? '没切出去过' : '切出去 ' + b.away + ' 秒前'} · ${S ? (S.phase === 'lobby' ? '大厅' : (GAMES[S.game] || {}).name || S.game) : '首页'}${r && r.kicked ? ' · 试过停一下再开' : ''}${r && r.was ? ` · 原来那条 ${r.was.st} 停在 ${r.was.ct.toFixed(2)}` : ''}`;
      const q = sb.from('party_feedback').insert({ msg: msg.slice(0, 1000), game: '🔈 声音', name: '自动' }); if (q && q.then) await q;
    } catch {}
  }
  function sndPill(k) { // k：'' 收起来 · 'dead' 叫不醒 · 'off' 音效关着
    let b = document.getElementById('sndPill'); if (!k) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'sndPill'; b.className = 'snd-pill'; b.onclick = sndTap; document.body.appendChild(b); }
    const t = k === 'off' ? '🔇 音效关着，点一下打开' : '🔇 点一下开声音'; if (b.textContent !== t) b.textContent = t;
  }
  function sndTap() {
    const now = Date.now(); sndTaps = now - sndTapAt < 30000 ? sndTaps + 1 : 1; sndTapAt = now; sndPill('');
    if (sndTaps >= 3) { sndTaps = 0; return sndFix(); } // 点了两次还是没有：打开整张卡
    const off = sfx.muted; micSndFix(); sfx.wake(); if (!off) setTimeout(() => sndLog('按小牌子'), 700);
  }
  function sndDiag(r) { // 一行，给 Claude 看
    const u = navigator.userAgent || '', os = /OS (\d+)[_.](\d+)/.exec(u), sv = /Version\/([\d.]+)/.exec(u), i = r || sfx.info();
    const at = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ? '主画面版' : micInApp() ? 'App 里面' : /CriOS/.test(u) ? 'Chrome' : 'Safari';
    return [/iP(hone|ad|od)/.test(u) ? 'iOS ' + (sv ? sv[1] : os ? os[1] + '.' + os[2] : '?') : /Android/.test(u) ? 'Android' : 'PC', at, 'v' + APP_V, `声音 ${i.st}${i.go ? ' 在走' : ' 没在走'}`, `模式 ${i.as}`,
      mic.on ? '开着麦' : micOthers().length ? '别人开麦' : '没开麦', MR.ctx ? `麦那条 ${MR.ctx.state}` : '', `垫底 ${i.hush}`, i.wav ? `后路 开（放 ${i.wn} · 有走 ${i.wok} · 错 ${i.werr}）` : '', `换过 ${i.made} 次`].filter(Boolean).join(' · ');
  }
  function sndFix() { // 菜单和小牌子都走这里（一定要在 click 里面叫）
    let c = document.getElementById('sndCard'); if (!c) { c = document.createElement('div'); c.id = 'sndCard'; c.className = 'snd-card'; document.body.appendChild(c); }
    const shut = () => c.remove(), btn = (id, t) => `<button id="${id}">${t}</button>`;
    const ask = async n => { // n = 第几次放
      micSndFix(); c.innerHTML = '<b>🔈 正在放声音…</b>'; const r = await sfx.fix(n); sndLog(n ? '换路再放' : '按没有声音', r); if (!c.isConnected) return;
      c.innerHTML = `<b>${n ? '🔈 换了一条路再放一次，听到了吗？' : '🔈 刚才有没有听到声音？'}</b><p>没有的话先看：静音键有没有开着 · 音量键按大${mic.on ? '（开着麦的时候音量是另外算的，要再按大一次）' : ''} · 有没有连着蓝牙耳机</p><div>${btn('sndNo', '没听到')}${btn('sndYes', '听到了')}</div>`;
      c.querySelector('#sndYes').onclick = () => { sfx.keep(true); shut(); sndLog((n ? '换路后' : '') + '听到了', r); };
      c.querySelector('#sndNo').onclick = () => { sndLog(n ? '换路后还是没听到' : '没听到', r); n ? last(r) : ask(1); };
    };
    const last = r => { sfx.keep(false);
      c.innerHTML = `<b>还是没有声音</b><p>${mic.on ? '先关掉 🎤 再试一次。' : '把网页整个关掉再开一次试试。'}已经自动记下来了，不用截图。</p><small id="sndDiag">${esc(sndDiag(r))}</small><div>${btn('sndYes', '知道了')}</div>`;
      c.querySelector('#sndYes').onclick = shut;
    };
    ask(0);
  }
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#mFixSnd')) sndFix(); }); // 菜单怎样画都不用管：有这个按钮就会动
