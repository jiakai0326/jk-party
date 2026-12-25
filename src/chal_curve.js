  // ═══ 🤝 挑战：大家的曲线 ═══ 每人一条线 = 从第 1 天加到那天一共几下（几公里）。数字全部是服务器回来的 vals，没有假的。
  // 点图 = 看那一天；点名字 = 只看那个人（再点一次 = 看全部）。只在有改变时画一次，不会一直动。
  const chSum = (p, d) => p.vals.slice(0, d).reduce((a, b) => a + (b || 0), 0), chLast = c => Math.max(0, Math.min(c.day, c.days)); // 画到今天
  const chCol = (c, i) => (i === c.me ? 'var(--g-pr)' : `var(--g-c${(c.me >= 0 && i > c.me ? i - 1 : i) % 9 + 1})`); // 颜色跟着人，不跟着名次
  const chCv = { code: '', d: 0, last: 0, who: -1 };
  function chLead(c) { const T = chLast(c), s = c.people.map(p => chSum(p, T)), m = Math.max(...s), w = s.map((v, i) => i).filter(i => s[i] === m); return !m || c.people.length < 2 ? '' : w.length > 1 ? (w.length === c.people.length ? '大家一样多' : `${w.length} 个人并列第一`) : w[0] === c.me ? '你领先' : `${esc(c.people[w[0]].name)} 领先`; }
  function chCurve(c) {
    const T = chLast(c); if (chCv.code !== c.code || chCv.last !== T) Object.assign(chCv, { who: chCv.code === c.code ? chCv.who : -1, code: c.code, d: T, last: T }); if (chCv.who >= c.people.length) chCv.who = -1;
    return `<section class="gl ch-card"><div class="ch-hd"><h2>大家的曲线</h2><small>${chLead(c)}</small></div><div class="ch-cv" id="chCv">${chCvIn(c)}</div></section>`;
  }
  function chCvIn(c) {
    const T = chLast(c), W = 330, H = 172, L = 10, R = 316, top = 14, bot = 144, P = c.people, d = Math.max(1, Math.min(chCv.d, T)); if (!T) return '<p class="ch-mu">开始后，这里会有每个人的线。</p>';
    const S2 = P.map(p => { let s = 0; return [0, ...p.vals.slice(0, T).map(v => (s += v || 0))]; }), mx = Math.max(c.target * T, ...S2.map(s => s[T])) * 1.04, X = k => L + (R - L) * k / T, Y = v => bot - (bot - top) * v / mx, n1 = v => v.toFixed(1);
    const who = chCv.who, ord = P.map((p, i) => i).sort((a, b) => (a === who) - (b === who) || (b === c.me) - (a === c.me)); // 自己的粗线垫底，别人的细线叠上去，一样多的时候两条都看得到
    const line = i => { const on = who < 0 || who === i, m = i === c.me; return `<g style="stroke:${chCol(c, i)};fill:${chCol(c, i)}" opacity="${on ? 1 : 0.16}"><path d="M${S2[i].map((v, k) => n1(X(k)) + ' ' + n1(Y(v))).join('L')}" fill="none" stroke-width="${m ? 5 : 2.6}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${n1(X(d))}" cy="${n1(Y(S2[i][d]))}" r="${m ? 6 : 4.5}" class="pt"/></g>`; };
    const step = T <= 7 ? 1 : T <= 14 ? 2 : T <= 30 ? 5 : 10, ticks = []; for (let k = step; k <= T; k += step) if (T - k >= step * 0.6 || k === T) ticks.push(k); if (!ticks.includes(T)) ticks.push(T);
    const u = CH_K[c.kind].u, lab = k => (k === c.day && c.day <= c.days ? '今天' : T <= 7 ? `第${k}天` : String(k));
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="到第 ${d} 天一共：${P.map((p, i) => esc(p.name) + ' ' + chAmt(c.kind, S2[i][d]) + u).join('，')}">
        <path d="M${L} ${top}H${R}M${L} ${(top + bot) / 2}H${R}M${L} ${bot}H${R}" class="gr"/><path d="M${n1(X(0))} ${n1(Y(0))}L${n1(X(T))} ${n1(Y(c.target * T))}" class="tg"/>
        <path d="M${n1(X(d))} ${top - 6}V${bot}" class="cu"/>${ord.map(line).join('')}
        ${ticks.map(k => `<text x="${n1(k === T ? R + 6 : X(k))}" y="${bot + 20}" text-anchor="${k === T ? 'end' : 'middle'}" class="${k === d ? 'on' : ''}">${lab(k)}</text>`).join('')}</svg>
      <div class="ch-lgh"><b>${d === c.day && c.day <= c.days ? '到今天' : `到第 ${d} 天`}一共（${u}）</b><span><i></i>目标 ${chAmt(c.kind, c.target * d)}</span></div>
      <div class="ch-lg">${P.map((p, i) => `<button data-chw="${i}" class="${who === i ? 'on' : ''} ${who >= 0 && who !== i ? 'dim' : ''}" aria-pressed="${who === i}"><i style="background:${chCol(c, i)}"></i><span>${i === c.me ? '你' : esc(p.name)}</span><b>${chAmt(c.kind, S2[i][d])}</b></button>`).join('')}</div>`;
  }
  function chCvBind(c) {
    const box = $('#chCv'); if (!box || !chLast(c)) return; const T = chLast(c), re = () => { box.innerHTML = chCvIn(c); };
    box.onclick = e => {
      const w = e.target.closest('[data-chw]'); if (w) { sfx.tap(); chCv.who = chCv.who === +w.dataset.chw ? -1 : +w.dataset.chw; return re(); }
      const s = e.target.closest('svg'); if (!s) return; const r = s.getBoundingClientRect(), k = Math.round(((e.clientX - r.left) / r.width * 330 - 10) / 306 * T); chCv.d = Math.max(1, Math.min(T, k)); sfx.tap(); re();
    };
  }
