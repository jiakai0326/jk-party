  // ═════════ 🍄 牛冬菇：发牌、开牌、比输赢的戏 ═════════
  // 规则和算分在 NDG（tpl.html），这里一个数字都不算，只把 NDG 算好的结果演出来。只用已经开给大家看的牌，没翻开的牌这里拿不到。
  const ndgTall = () => innerWidth > innerHeight && innerHeight <= 560; // 打横拿：桌子在左、手牌在右
  const ndgW = (n, three) => !ndgTall() ? handW(n) : Math.floor(n >= 5 || three ? Math.min(((innerHeight - (three ? 205 : 190)) / (three ? 3 : 2) - 7) / 1.4, 78) : Math.min((innerHeight - 200) / 1.4, (Math.min(innerWidth, 900) * 0.4 - 20 - (Math.max(n, 1) - 1) * 8) / Math.max(n, 2.2), 96));
  const ndgX = s => +((/×(\d+)$/.exec(s || '') || [])[1] || 1), ndgSel = (id, you) => (id === you ? '#meAv' : `[data-seat="${id}"] .av`);
  let ndgRainAt = -1e9;
  function ndgRain(n = 26) { // 下蘑菇雨
    const now = performance.now(); if (now - ndgRainAt < 2500) return; ndgRainAt = now; const layer = document.getElementById('fx') || document.body, W = innerWidth, H = innerHeight;
    for (let i = 0; i < n; i++) { const d = document.createElement('i'); d.className = 'ndg-r'; d.textContent = i % 7 === 3 ? '🐮' : '🍄'; d.style.fontSize = 20 + Math.random() * 26 + 'px'; layer.appendChild(d); const x = Math.random() * W, r = Math.random() * 500 - 250; d.animate([{ transform: `translate(${x}px,-50px) rotate(0)` }, { transform: `translate(${x + r / 5}px,${H * 0.86}px) rotate(${r}deg)`, offset: 0.72 }, { transform: `translate(${x + r / 4}px,${H * 0.74}px) rotate(${r * 1.2}deg)`, offset: 0.84, opacity: 1 }, { transform: `translate(${x + r / 3}px,${H + 60}px) rotate(${r * 1.5}deg)`, opacity: 0.9 }], { duration: 1500 + Math.random() * 900, delay: Math.random() * 500, easing: 'cubic-bezier(.4,.1,.7,1)', fill: 'both' }).onfinish = () => d.remove(); }
    sfx.pop(); setTimeout(() => sfx.pop(), 160); setTimeout(() => sfx.pop(), 300); fx.vib(40);
  }
  function ndgShout(id, ev, you) { // 有人开牌：牌型大声喊出来，越大越夸张
    if (!ev || !ev.label) return; const k = ndgX(ev.label); setTimeout(() => fx.pop(ndgSel(id, you), ev.label, 'up big'), 260);
    if (k >= 3) setTimeout(() => { fx.banner(`<b>${esc(pname(id))} 开出</b><span>${esc(ev.label)}</span>`, 1300); sfx.drum(); fx.shake(); if (k >= 5) { ndgRain(); sfx.big(); } }, 320);
  }
  function ndgPoke(from) { // 🥚 桌上的蘑菇按五下：全部人下蘑菇雨
    if (from) return ndgRain(18); const b = ui.ndgMush || (ui.ndgMush = { n: 0, at: 0 }), now = performance.now(); if (now - b.at > 2500) b.n = 0; b.at = now; b.n++; sfx.pop(); fx.vib(12); const e = $('#ndgMush'); if (e) e.animate([{ transform: 'scale(1)' }, { transform: `scale(${1.2 + b.n * 0.14},${0.8 - b.n * 0.05})` }, { transform: `scale(0.9,${1.2 + b.n * 0.06})` }, { transform: 'scale(1)' }], { duration: 330 }); if (b.n >= 5) { b.n = 0; bcast({ t: 'nm', id: me.id }); ndgRain(); }
  }
  // 比输赢：一名一名来。先亮牌型，再讲赢几倍，输的人筹码飞过去
  function ndgPay(key, order, R, you, done) {
    if (!fx.once('pay:' + key)) return; const seat = id => $(id === you ? '.meh' : `[data-seat="${id}"]`), live = () => ui.pk === key, unspot = () => $$('.spot').forEach(e => e.classList.remove('spot')), MED = ['🥇', '🥈', '🥉'];
    const wins = order.map(id => ({ id, pays: R.duels.filter(d => d.win === id) })).filter(w => w.pays.length), steps = wins.slice(0, 3).map(w => [w]); if (wins.length > 3) steps.push(wins.slice(3)); let t = 900; setTimeout(() => live() && sfx.drum(), 420); setTimeout(() => live() && sfx.drum(), 620);
    steps.forEach((grp, si) => { const solo = grp.length === 1; setTimeout(() => {
      if (!live()) return; unspot(); let ns = 0; grp.forEach(w => { const tot = w.pays.reduce((s, d) => s + d.amt, 0), lb = (R.evals[w.id] || {}).label || '', big = Math.max(...w.pays.map(d => d.mult)); if (solo) { const e = seat(w.id); if (e) e.classList.add('spot'); }
        w.pays.forEach(d => setTimeout(() => { if (!live()) return; fx.fly(ndgSel(d.lose, you), ndgSel(w.id, you), solo ? clamp(d.mult + 1, 2, 5) : 1, { gap: 55, dur: 540, snd: ns++ < 6 }); if (solo) fx.pop(ndgSel(d.lose, you), '-' + d.amt, 'dn'); }, solo ? 380 : 0)); setTimeout(() => live() && fx.pop(ndgSel(w.id, you), '+' + tot, 'up big'), solo ? 940 : 560);
        if (w.id === you) setTimeout(() => { if (!live()) return; if (si === 0) { sfx.big(); fx.confetti(); } else sfx.win(); fx.vib(40); }, solo ? 900 : 520);
        if (solo) { fx.banner(`<b>${MED[si]} ${esc(pname(w.id))}</b><span>${esc(lb)}</span><i>赢 ${w.pays.length} 个人${big > 1 ? `，最多 ×${big}` : ''}　+${tot}</i>`, si === 0 ? 1750 : 1350); if (big >= 5 && si === 0) ndgRain(); } });
      if (!solo) fx.banner('<span>其他人互相结算</span>', 900); }, t); t += si === 0 ? 1850 : solo ? 1420 : 950; });
    setTimeout(() => { if (!live()) return; unspot(); done(); }, t + 120);
  }
  // 我这一关跟每个人的结果：赢谁、输谁、为什么
  function ndgMine(R, you) { const L = R.duels.filter(d => d.win === you || d.lose === you).map(d => ({ w: d.win === you, o: d.win === you ? d.lose : d.win, d })).sort((a, b) => (a.w === b.w ? b.d.amt - a.d.amt : a.w ? -1 : 1)); return L.length ? `<div class="ndg-m">${L.map(x => `<span class="${x.w ? 'up' : 'dn'}">${x.w ? '赢' : '输'} ${esc(pname(x.o))} <b>${x.w ? '+' : '−'}${x.d.amt}</b>${x.d.mult > 1 ? `<small>×${x.d.mult}</small>` : ''}</span>`).join('')}</div>` : ''; }
