  // ───────── 📣 勾勾乐：决赛「支持谁」（g_hook.js 只在几个地方叫这里） ─────────
  // 房间里存：g.sup = { at: 开始选的时间（rNow）, pick: { 人: 他支持的决赛者 }, go: 0 还在选 / 1 开打了, ab: [两个决赛者] }、g.cheer = { 决赛者: 加油几次 }（只有总数，封顶）
  // 加油的飘字走即时讯息 gsc（不写进房间）；总数房主几秒才存一次。全部是 DOM，画布每格不用多画任何东西。
  // 旧局没有 g.sup：每个函数都安静地当没有。
  const GSUP = { T: 12, ALL: 0.6, CD: 0.6, POP: 12, CAP: 999, PUT: 6, BOT: 2.4 }; // 最多等 12 秒；全部选了再等 0.6 秒；加油 0.6 秒一次；飘字同时最多 12 个；总数 6 秒存一次；电脑 2.4 秒喊一次
  let gsu = { seed: 0 }, gsuPad = 0; const gsuIm = {};
  const gsuS = g => { if (gsu.seed !== g.seed) gsu = { seed: g.seed, n: {}, last: {}, tk: 0 }; return gsu; };
  const gouSupOn = g => !!(g && g.sup && !g.sup.go && g.ph === 'play'); // 还在等大家选：决赛不可以开打、时间不算
  const gouSupWho = (s, id) => Object.keys(s.pick || {}).filter(k => s.pick[k] === id);
  const gouSupVoters = g => S.players.filter(p => !p.bot && !isBot(p.id) && !g.sup.ab.includes(p.id)).map(p => p.id); // 不是决赛的真人（旁观的也算）
  function gouSupOpen(st) { // 要进决赛了（在 save 里面叫）：有真人可以选 → 写 g.sup，回 true；没有 → 回 false，直接开打
    const g = st && st.g; if (!g) return false; delete g.sup; delete g.cheer; if (!g.fin || !g.pairs || !g.pairs[0] || g.pairs[0].length !== 2) return false;
    const ab = g.pairs[0].slice(), hum = (st.players || []).filter(p => !p.bot && !isBot(p.id) && !ab.includes(p.id) && isOn(p.id)); if (!hum.length) return false;
    const pick = {}; g.ids.forEach(id => { if (isBot(id) && !ab.includes(id)) pick[id] = ab[Math.random() < 0.5 ? 0 : 1]; }); // 电脑随机选
    g.sup = { at: rNow(), pick, go: 0, ab }; g.cheer = {}; return true;
  }
  function gouSupPick(id) { // 点一边 = 支持他（开打前可以改）
    const G = gouG(); if (!gouSupOn(G) || !G.sup.ab.includes(id) || G.sup.ab.includes(me.id) || G.sup.pick[me.id] === id) return; const seed = G.seed; sfx.tap();
    document.querySelectorAll('button[data-gsu]').forEach(b => b.classList.toggle('on', b.dataset.gsu === id));
    save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.seed !== seed || !g.sup || g.sup.go || !g.sup.ab.includes(id)) return false; g.sup = { ...g.sup, pick: { ...g.sup.pick, [me.id]: id } }; });
  }
  function gouSupHidePad(hide) { if (!!gsuPad === !!hide) return; gsuPad = hide ? 1 : 0; const p = (gou && gou.pad) || document.querySelector('.gou-pad'); if (p) p.style.visibility = hide ? 'hidden' : ''; } // 支持的人决赛不用摇杆：让位给「加油」
  function gouSupTick(G, now) { // 每格叫；自己 0.2 秒才做一次事
    const s = G && G.ph === 'play' && G.sup; if (!s) { if (gsuPad) gouSupHidePad(0); return; } const u = gsuS(G); if (now - u.tk < 200) return; u.tk = now;
    if (s.go) return gouSupLive(G, u, now); if (gsuPad) gouSupHidePad(0);
    if (!u.t0) u.t0 = Date.now(); const loc = Math.max(fx.tk('gousup:' + G.seed), Date.now() - u.t0) / 1000, el = loc, e = document.getElementById('gsuT'); // 每支手机只算「我看到卡之后过了多久」：锁屏回来用手机自己的钟（画面停了也照算），重开网页 fx.tk 记在手机里接下去。不拿 g.sup.at 来比：写它的那支手机钟可能不准，会提早开
    if (e) { const n = String(Math.max(0, Math.ceil(GSUP.T - el))); if (e.textContent !== n) e.textContent = n; }
    const need = gouSupVoters(G).filter(id => isOn(id)), all = need.every(id => s.pick[id]); if (!all) u.allAt = 0; else if (!u.allAt) u.allAt = now;
    if (!(el >= GSUP.T || (all && now - u.allAt > GSUP.ALL * 1000))) { u.due = 0; return; } if (!u.due) u.due = now;
    let wait = 0; if (role !== 'host') { const L = [...online].filter(id => id !== S.hostId && id !== me.id && S.players.some(p => p.id === id)); L.push(me.id); L.sort(); wait = (online.has(S.hostId) ? 2 : 0.6) + 0.7 * L.indexOf(me.id); } // 房主没写（锁屏 / 断线）：在线的人照 id 排队接手，谁醒着谁开
    if (now - u.due < wait * 1000 || now - (u.sent || 0) < 1500) return; u.sent = now; const seed = G.seed;
    save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.seed !== seed || !g.sup || g.sup.go) return false; g.sup = { ...g.sup, go: 1 }; });
  }
  function gouSupLive(G, u, now) { // 决赛中：数字、位置、电脑喊、存总数、赢一局庆祝
    const s = G.sup, ab = s.ab, my = s.pick[me.id], fan = !!my && !ab.includes(me.id); gouSupHidePad(fan && G.ids.includes(me.id));
    for (const id of ab) { const c = (G.cheer || {})[id] || 0; if (c > (u.n[id] || 0)) u.n[id] = c; }
    const h = document.getElementById('gsuHud'); if (h && gou && gou.boxes && gou.canvas) { let y = 0; const H = gou.canvas.clientHeight || 600; for (const b of gou.boxes) if (b.y < H * 0.2 && b.h < H * 0.2 && !/roundScore|count|tips/.test(b.n)) y = Math.max(y, b.y + b.h); y = Math.round(y + 4); if (G.ids.includes(me.id) && !ab.includes(me.id) && y + 30 > H * 0.22) y = Math.round(H * 0.22 + 48); /* 场边的人中间有一条「你出局了，看他们打」：排到它下面 */ if (u.hy !== y) { u.hy = y; h.style.top = y + 'px'; } if (!u.show) { u.show = 1; h.style.opacity = 1; } gouSupNum(u, ab); } // 排在上面那排 HUD 的下面，不盖它
    const el = gouEl(G), run = el >= 0 && el < GOU.R_TIME;
    if (role === 'host' && run) {
      if (now - (u.bot || 0) > GSUP.BOT * 1000) { u.bot = now + Math.random() * 900; const L = Object.keys(s.pick).filter(k => isBot(k) && !ab.includes(k)); if (L.length) { const id = L[Math.floor(Math.random() * L.length)], m = { t: 'gsc', id, to: s.pick[id], s: G.seed }; bcast(m); gouSupMsg(m, 1); } }
      if (u.dirty && now - (u.put || 0) > GSUP.PUT * 1000) { u.put = now; u.dirty = 0; const seed = G.seed, n = { ...u.n }; save(st => { const g = st.g; if (!g || st.game !== 'hook' || g.seed !== seed || !g.sup || g.ph !== 'play') return false; const c = { ...(g.cheer || {}) }; let ch = 0; for (const id of g.sup.ab) { const v = Math.min(GSUP.CAP, n[id] || 0); if (v > (c[id] || 0)) { c[id] = v; ch = 1; } } if (!ch) return false; g.cheer = c; }); }
    }
    if (G.rw && ab.includes(G.rw) && (G.round || 1) > 1 && el < 0 && fx.once('gsuw:' + G.seed + ':' + G.round)) { if (my === G.rw && fan) { fx.confetti(26); gsn.play('ready', 0.9, null, null, 1.5); fx.toast(`🎉 你支持的 ${gouCut(pname(G.rw), 6)} 赢了这局！`); } } // 决赛的人赢一局：支持他的那边庆祝
  }
  function gouSupNum(u, ab) { ab.forEach((id, i) => { const e = document.getElementById('gsuN' + i), t = '📣 ' + (u.n[id] || 0); if (e && e.textContent !== t) e.textContent = t; }); }
  function gouSupCheer() { // 按「📣 加油」
    const G = gouG(), s = G && G.sup; if (!s || !s.go || G.ph !== 'play') return false; const to = s.pick[me.id], now = performance.now(), u = gsuS(G); if (!to || s.ab.includes(me.id) || now - (u.cd || 0) < GSUP.CD * 1000) return false; u.cd = now;
    const m = { t: 'gsc', id: me.id, to, s: G.seed }; bcast(m); gouSupMsg(m, 1); gouBuzz(12); return true;
  }
  function gouSupMsg(m, own) { // 有人喊加油（自己喊的 own = 1）：数一下、飘一个字、短短一声。不碰血量、不碰打架
    if (!m || m.t !== 'gsc') return; const G = gouG(), s = G && G.sup; if (!s || !s.go || G.ph !== 'play' || m.s !== G.seed || (!own && (m.id === me.id || (role === 'host' && isBot(m.id))))) return;
    const u = gsuS(G), now = performance.now(), i = s.ab.indexOf(m.to); if (i < 0 || s.pick[m.id] !== m.to || now - (u.last[m.id] || 0) < GSUP.CD * 800) return; u.last[m.id] = now; // 一个人 0.6 秒最多一次，洗不了版
    u.n[m.to] = Math.min(GSUP.CAP, (u.n[m.to] || 0) + 1); u.dirty = 1; gouSupNum(u, s.ab);
    const f = document.getElementById('gsuFly'); if (!f || document.hidden || f.childElementCount >= GSUP.POP) return; // 画面上同时最多 12 个
    const p = document.createElement('i'); p.className = 'gsu-p gsu-p' + i; p.textContent = ['📣', '🎉', '💪', '🔥'][Math.floor(Math.random() * 4)] + ' ' + (m.id === me.id ? '我' : gouCut(pname(m.id), 4)); p.style.left = (i ? 52 : 4) + Math.random() * 30 + '%'; p.style.setProperty('--c', pcolor(m.to)); f.appendChild(p); setTimeout(() => p.remove(), 1250);
    if (now - (u.snd || 0) > 320) { u.snd = now; gsn.play('ready', own ? 0.55 : 0.3, null, null, i ? 1.26 : 1); }
  }
  const gouSupName = (V, id, n) => esc(id === V.you ? '我' : gouCut(pname(id), n));
  function gouSupCard(V, g) { // 决赛开打前：两个大图 VS，点一边
    const s = g && g.sup; if (!s || s.go || g.ph !== 'play') return ''; const ab = s.ab, fin = ab.includes(V.you), my = s.pick[V.you], tag = fin ? 'div' : 'button', t0 = fx.tk('gousup:' + g.seed); /* 最后一下的倒地动画先看完（0.9 秒）才盖上来；重画的时候不要再闪 */
    const tile = (id, i) => { const w = gouSupWho(s, id); return `<${tag} class="gsu-t gsu-t${i}${my === id ? ' on' : ''}" data-gsu="${esc(id)}" style="--c:${pcolor(id)}"><span class="gsu-im"><img alt="" data-gsuim="${esc(id)}"${gsuIm[id] ? ` src="${gsuIm[id]}"` : ''}></span><b>${gouSupName(V, id, 6)}</b><em>${w.slice(0, 5).map(k => avatar(k, 'xs')).join('')}<u>${w.length ? '👍 ' + w.length : '还没有人'}</u></em>${fin ? '' : '<small><s>点我支持</s><q>✅ 支持他</q></small>'}</${tag}>`; };
    return `<div class="gsu-card" style="animation:${t0 > 1100 ? 'none' : `gsuIn .25s ${Math.max(0, Math.round(900 - t0))}ms both`}"><div class="gsu-box"><h3>🏆 决赛<i id="gsuT">${GSUP.T}</i></h3><p>${fin ? `你进决赛了！<b>${gouSupWho(s, V.you).length}</b> 个人支持你` : my ? '选好了，还可以改 · 大家选完就开打' : '你支持谁？点一边'}</p><div class="gsu-vs">${tile(ab[0], 0)}<i class="gsu-x">VS</i>${tile(ab[1], 1)}</div></div></div>`;
  }
  function gouSupHud(V, g) { // 决赛中：上面一条（两边谁支持、加油几次）+ 支持的人的大按钮
    const s = g && g.sup; if (!s || !s.go || g.ph !== 'play') return ''; const ab = s.ab, my = s.pick[V.you], fan = my && !ab.includes(V.you), u = gsuS(g);
    const side = (id, i) => { const w = gouSupWho(s, id); return `<span class="gsu-s gsu-s${i}${my === id ? ' on' : ''}"><b>${gouSupName(V, id, 4)}</b>${w.slice(0, 3).map(k => avatar(k, 'xs')).join('')}${w.length > 3 ? `<small>+${w.length - 3}</small>` : ''}<u id="gsuN${i}">📣 ${Math.max(u.n[id] || 0, (g.cheer || {})[id] || 0)}</u></span>`; };
    return `<div class="gsu-hud" id="gsuHud"${u.hy != null ? ` style="top:${u.hy}px;opacity:1"` : ''}><div class="gsu-bar">${side(ab[0], 0)}<i>VS</i>${side(ab[1], 1)}</div><div class="gsu-fly" id="gsuFly"></div></div>${fan ? `<button class="gsu-cheer" id="gsuCheer" style="--c:${pcolor(my)}"><span>📣 加油</span><small>${gouSupName(V, my, 6)}</small></button>` : ''}`;
  }
  function gouSupEnd(V, g) { // 成绩卡里的一行
    const s = g && g.sup; if (!s || g.ph !== 'over' || !g.win || !s.ab.includes(g.win)) return ''; const ok = gouSupWho(s, g.win), u = gsu.seed === g.seed ? gsu : { n: {} }, tot = s.ab.reduce((a, id) => a + Math.max(u.n[id] || 0, (g.cheer || {})[id] || 0), 0);
    return `<p class="gsu-end">${ok.length ? `🎉 支持对了：${ok.slice(0, 6).map(k => gouSupName(V, k, 5)).join('、')}${ok.length > 6 ? ` 等 ${ok.length} 个` : ''}` : '😅 这次没有人支持对'}${tot ? ` <i>· 📣 加油 ${tot} 次</i>` : ''}</p>`;
  }
  function gouSupBind(root) { // 接按钮、放大图
    root = root || document; root.querySelectorAll('button[data-gsu]').forEach(b => (b.onclick = () => gouSupPick(b.dataset.gsu)));
    root.querySelectorAll('img[data-gsuim]').forEach(im => { const id = im.dataset.gsuim; if (gsuIm[id]) return; chxImgSoon(id, 192, 'ok', v => { gsuIm[id] = v; document.querySelectorAll('img[data-gsuim]').forEach(x => { if (x.dataset.gsuim === id && !x.getAttribute('src')) x.src = v; }); }); });
    const c = root.querySelector('#gsuCheer'); if (c) c.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (!gouSupCheer()) return; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); };
    const G = gouG(); if (G && G.sup && gsu.seed === G.seed) gsu.tk = 0; // 画面重画了：数字、位置马上补回去
  }
  let gsuSt = 0; function gouSupCss() { if (gsuSt) return; gsuSt = 1; /* 第一次看到勾勾乐画面才放进网页 */ const s = document.createElement('style'); s.textContent = `
.gsu-card{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left));background:radial-gradient(ellipse at 50% 42%,rgba(10,16,44,.5),rgba(10,16,44,.84));animation:gsuIn .25s both;touch-action:manipulation}
.gsu-box{width:min(100%,460px);box-sizing:border-box;color:#fff;text-align:center;background:linear-gradient(180deg,#27397f,#121c4a);border:2px solid #ffd43b;border-radius:20px;padding:12px 12px 14px;box-shadow:0 14px 40px rgba(0,0,0,.5)}
.gsu-box h3{margin:0;font-size:22px;color:#ffd43b;display:flex;justify-content:center;align-items:center;gap:10px}
.gsu-box h3 i{font-style:normal;min-width:34px;height:34px;line-height:34px;border-radius:50%;background:#ffd43b;color:#1a2257;font-size:18px;font-weight:900}
.gsu-box p{margin:4px 0 10px;font-size:14px;color:#dbe4ff}.gsu-box p b{color:#ffd43b;font-size:18px}
.gsu-vs{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:stretch}
.gsu-t{min-width:0;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 6px;margin:0;border-radius:16px;border:3px solid rgba(255,255,255,.25);background:linear-gradient(180deg,color-mix(in srgb,var(--c) 62%,#fff),var(--c) 78%);color:#fff;font:inherit;transition:transform .12s,box-shadow .12s}
button.gsu-t{cursor:pointer}button.gsu-t:active{transform:scale(.97)}
.gsu-t.on{border-color:#ffd43b;box-shadow:0 0 0 3px rgba(255,212,59,.35),0 0 26px rgba(255,212,59,.55);transform:scale(1.03)}
.gsu-im{width:min(30vmin,150px,100%);aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.28);overflow:hidden;display:block;box-shadow:inset 0 0 0 3px rgba(255,255,255,.5)}
.gsu-im img{width:100%;height:100%;object-fit:cover;display:block}.gsu-im img:not([src]){visibility:hidden}
.gsu-t b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:18px;line-height:1.25;text-shadow:0 1px 3px rgba(0,0,0,.55)}
.gsu-t em{font-style:normal;min-height:22px;max-width:100%;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;text-shadow:0 1px 2px rgba(0,0,0,.5)}.gsu-t em u{text-decoration:none;margin-left:3px;white-space:nowrap}
.gsu-t small{font-size:14px;font-weight:900;background:rgba(0,0,0,.3);border-radius:999px;padding:6px 14px;white-space:nowrap}.gsu-t small s{text-decoration:none}.gsu-t small q{display:none;quotes:none}
.gsu-t.on small{background:#ffd43b;color:#3b2500}.gsu-t.on small s{display:none}.gsu-t.on small q{display:inline}
.gsu-x{align-self:center;font-style:normal;font-weight:900;font-size:24px;color:#ffd43b;text-shadow:0 2px 0 #7a4a00}
@keyframes gsuIn{from{opacity:0}to{opacity:1}}
.gsu-hud{position:absolute;left:0;right:0;top:64px;z-index:2;pointer-events:none;display:flex;flex-direction:column;align-items:center;opacity:0;transition:opacity .2s}
.gsu-bar{box-sizing:border-box;display:flex;align-items:center;gap:6px;max-width:calc(100% - 12px);padding:2px 9px;border-radius:999px;background:rgba(13,23,56,.62);color:#fff;font-size:12px;font-weight:800;line-height:22px;white-space:nowrap}
.gsu-s{display:flex;align-items:center;gap:2px;min-width:0}.gsu-s b{white-space:nowrap}.gsu-s.on b{color:#ffd43b}.gsu-s u{text-decoration:none;color:#ffe8a3;margin-left:2px}.gsu-s small{font-size:10px;opacity:.8}
.gsu-bar>i{font-style:normal;color:#ffd43b;font-size:11px}
.gsu-fly{position:relative;width:min(100%,520px);height:0}
.gsu-p{position:absolute;top:2px;font-style:normal;font-size:15px;font-weight:900;color:#fff;white-space:nowrap;padding:1px 8px;border-radius:999px;background:color-mix(in srgb,var(--c) 70%,rgba(13,23,56,.7));text-shadow:0 1px 2px rgba(0,0,0,.6);animation:gsuUp 1.2s ease-out both;will-change:transform,opacity}
@keyframes gsuUp{0%{transform:translateY(0) scale(.5);opacity:0}14%{transform:translateY(8px) scale(1.15);opacity:1}70%{opacity:.9}100%{transform:translateY(64px) scale(1);opacity:0}}
.gsu-cheer{position:absolute;z-index:4;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));margin:0 0 0 calc(min(72vw,280px) / -2);width:min(72vw,280px);height:68px;box-sizing:border-box;border-radius:999px;border:3px solid #fff;background:linear-gradient(180deg,#ffe066,#f59f00);color:#3b2500;font:inherit;font-weight:900;box-shadow:0 6px 0 #a86600,0 12px 24px rgba(0,0,0,.4);touch-action:none;user-select:none;-webkit-user-select:none;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15;cursor:pointer}
.gsu-cheer span{font-size:24px}.gsu-cheer small{font-size:12px;max-width:86%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gsu-cheer.hit{animation:gsuHit .2s}
@keyframes gsuHit{40%{box-shadow:0 1px 0 #a86600,0 4px 10px rgba(0,0,0,.4);filter:brightness(1.2);translate:0 5px}}
.gsu-end{margin:4px 0 2px;padding:5px 10px;border-radius:10px;background:rgba(255,212,59,.16);color:#ffe8a3;font-size:14px;font-weight:800;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:none}.gsu-end i{font-style:normal;opacity:.8;font-weight:700}
@media (orientation:landscape) and (max-height:500px){
.gsu-box{width:min(100%,540px);padding:7px 12px 9px;border-radius:16px}.gsu-box h3{font-size:17px}.gsu-box h3 i{min-width:26px;height:26px;line-height:26px;font-size:15px}.gsu-box p{margin:1px 0 5px;font-size:12px}.gsu-box p b{font-size:14px}
.gsu-t{padding:5px 6px;gap:2px}.gsu-im{width:min(33vmin,124px,100%)}.gsu-t b{font-size:16px}.gsu-t small{padding:4px 12px;font-size:13px}
.gsu-cheer{left:auto;right:calc(18px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));margin:0;width:176px;height:60px}.gsu-cheer span{font-size:21px}
.gsu-end{font-size:12px;padding:3px 8px;margin:2px 0}}
@media (max-width:350px){.gsu-box{padding:10px 8px 12px}.gsu-vs{gap:5px}.gsu-t{padding:8px 4px}.gsu-t b{font-size:16px}.gsu-x{font-size:18px}.gsu-t small{font-size:13px;padding:5px 9px}.gsu-bar{font-size:11px;gap:4px;padding:2px 6px}.gsu-s .av{display:none}}
`; document.head.appendChild(s); }
