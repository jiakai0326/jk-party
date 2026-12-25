// 动作 / 打球的 8 个游戏在 iPhone 的大小 + 刘海 / 底部横条：按钮和字不可以被挡、互相叠、太小（2026-12-25 加）
//   node test/t_shootlay.js [horde,snipe,…,cup]
const { boot, client, sleep, done } = require('./lib');
const SZ = [[375, 667, { top: 0, bottom: 0, left: 0, right: 0 }, 'se'], [390, 844, { top: 0, bottom: 34, left: 0, right: 0 }, 'p14'], [844, 390, { top: 0, bottom: 21, left: 47, right: 47 }, 'l14']];
// 球场地上漆的字（JK PARTY、STREET）会跟着镜头走，不算
// 直的：Safari 里网页从状态栏下面开始，上面不用让。横的：刘海只在左右边的中间（iPhone 刘海高 114–276），上下两个角看得到
const G = (process.argv[2] || 'horde,snipe,rush,bow,dunk,hoop,pool8,snooker,cup').split(','); let bad = 0;
const init = () => { // 画在画布上的字也要量：记下每个字在画面上的左右
  const P = CanvasRenderingContext2D.prototype, o = P.fillText; window.__txt = null;
  P.fillText = function (t, x, y, w) { if (window.__txt && this.canvas.isConnected) { const m = this.getTransform(), k = this.canvas.clientWidth / this.canvas.width, b = this.canvas.getBoundingClientRect(), tw = this.measureText(t).width, l = this.textAlign === 'center' ? x - tw / 2 : this.textAlign === 'right' ? x - tw : x; window.__txt[t] = [b.left + (m.a * l + m.e) * k, b.left + (m.a * (l + tw) + m.e) * k, b.top + (m.d * y + m.f) * k].map(Math.round); } return w == null ? o.call(this, t, x, y) : o.call(this, t, x, y, w); };
};
(async () => {
  await boot({ lat: 20 }); const c = await client('一个人', { init }), cdp = await c.page.context().newCDPSession(c.page);
  for (const g of G) {
    const k = g === 'cup' ? 'pool8' : g; await c.page.setViewportSize({ width: 390, height: 844 });
    await c.ev(([k, cup]) => window.__party.save(st => { st.opts = st.opts || {}; if (k === 'pool8') st.opts.pool8 = { mode: cup ? 'cup' : 'nor', fill: 8 }; st.players = st.players.filter(p => !p.bot); st.game = k; st.phase = 'play'; st.gid = (st.gid || 0) + 1; st.g = window.__party.x('GAMES')[k].start(st, [window.__party.me.id]) || st.g; }), [k, g === 'cup']);
    await c.ev(() => { const x = window.__party.x; for (const n of ['HRD', 'ZJ', 'OB']) x(n).SLOW = 99; x('BW').LIMIT = 900; x('HP').TIME = 900; x('DK').TIME = 900; });
    await sleep(g === 'cup' ? 17000 : 6000);
    for (const [w, h, sa, n] of SZ) {
      await c.page.setViewportSize({ width: w, height: h }); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: sa }); await sleep(1500);
      const cv = ['bow', 'dunk', 'hoop'].includes(g); if (cv) { await c.ev(() => { window.__txt = {}; }); await sleep(900); }
      const r = await c.ev(([sa, cv]) => {
        const W = innerWidth, H = innerHeight, out = [], inN = (l, r, t, b) => sa.left > 0 && t < 276 && b > 114 && (l < sa.left - 1 || r > W - sa.right + 1), vis = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return e.offsetParent !== null && s.visibility !== 'hidden' && +s.opacity > 0.05 && b.width > 1 && b.height > 1; };
        const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;left:0;width:env(safe-area-inset-left);height:env(safe-area-inset-bottom)'; document.body.appendChild(d); const pr = d.getBoundingClientRect(); d.remove(); if (Math.round(pr.width) !== sa.left || Math.round(pr.height) !== sa.bottom) out.push('safe area not emulated ' + pr.width + ' ' + pr.height);
        const nm = e => e.id || (e.className + '').slice(0, 24) || e.tagName, btn = [...document.querySelectorAll('button,[role=button],.ob-joy,#hrdJoy,#zjJoy,#tqPow,#tqFine')].filter(vis), rc = e => e.getBoundingClientRect(), page = document.querySelector('.tqc-page');
        for (const e of btn) { const b = rc(e), scr = (page && page.contains(e)) || e.closest('.tqc-strip,.hp-chips'); if (b.bottom < 0 || b.top > H) continue; const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          if (inN(b.left, b.right, b.top, b.bottom) || b.left < -1 || b.right > W + 1 || b.top < -1) if (!scr) out.push(nm(e) + ' in the notch area ' + [b.left, b.top, b.right, b.bottom].map(Math.round)); if (!scr && b.bottom > H - sa.bottom + 1) out.push(nm(e) + ' in the home bar ' + [b.top, b.bottom].map(Math.round));
          if (Math.min(b.width, b.height) < 30) out.push(nm(e) + ' small ' + Math.round(b.width) + 'x' + Math.round(b.height)); if (!scr && top && top !== e && !e.contains(top) && !top.contains(e)) out.push(nm(e) + ' covered by ' + nm(top)); }
        for (let i = 0; i < btn.length; i++) for (let j = i + 1; j < btn.length; j++) { const a = rc(btn[i]), b = rc(btn[j]); if (btn[i].contains(btn[j]) || btn[j].contains(btn[i])) continue; const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ox > 2 && oy > 2) out.push(nm(btn[i]) + ' overlaps ' + nm(btn[j]) + ' ' + Math.round(ox) + 'x' + Math.round(oy)); }
        if (cv) for (const [t, [l, r, y]] of Object.entries(window.__txt)) if (!/JK PARTY|STREET/.test(t) && (inN(l, r, y - 8, y) || l < -1 || r > W + 1 || y < 0 || y > H - sa.bottom)) out.push('text "' + t.slice(0, 14) + '" ' + [l, r, y]); window.__txt = null;
        return [...new Set(out)];
      }, [sa, cv]);
      if (r.length) bad++; console.log((r.length ? 'FAIL ' : 'ok   ') + g + ' ' + w + 'x' + h, r.join(' | ')); await c.shot('lay_' + g + '_' + n);
    }
  }
  const e = await done([]); console.log('ERRORS', JSON.stringify(e)); console.log(bad || e.length ? 'BAD ' + bad : 'ALL OK'); process.exit(bad || e.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
