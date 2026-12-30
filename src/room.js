  // ═════════ 🏠 房间（2026-12-25 social 大改）：房间、换游戏、规则和设置单、准备画面、菜单、超级管理的画面 ═════════
  // 样子在 room.css（颜色只用 --g-*）。旧的 id / class（.lobby #start #sbInfo #allTiles .gt #rdyOk #menuBox …）测试在用，不要拿掉。
  // ui.pkOn = 换游戏那一页开着；ui.gsMore = 「更多设定」打开；ui.gsHow = 规则全部打开
  const rmCov = k => { try { return typeof COVER !== 'undefined' && COVER && COVER.url ? COVER.url(k) || '' : ''; } catch { return ''; } };
  const rmArt = (k, eager) => { const g = GAMES[k], u = rmCov(k); return `<span class="rm-art ${u ? '' : 'no'}" style="--gc:${g.color}">${u ? `<img src="${esc(u)}" alt="" decoding="async"${eager ? '' : ' loading="lazy"'}>` : `<i>${g.icon}</i>`}</span>`; };

  // ── 站着的人物：画一次变成图，放进样式表（跟头像一样）。大厅放着不动时一格都不用画 ──
  const rmPQ = [], rmPS = {}, RM_POSE = { idle: ['idle', 0.25, 'ok'], wave: ['wave', 0.3, 'happy'], cheer: ['cheer', 0.02, 'happy'] }; let rmPT = 0, rmPE = null;
  const rmPGo = () => {
    rmPT = 0; const j = rmPQ.shift(); if (!j) return; const [d, an] = j, p = RM_POSE[an];
    const o = { lod: 0, even: 1, yaw: -0.22, el: 0.06, anim: p[0], k: p[1], t: 0, mood: p[2], S: 184 }, put = r => { try { // 叫 Worker 画，进房间不会停一下
      if (!r) r = chxDraw(d, o); const c = chxCv(250, 244); c.getContext('2d').drawImage(r.c, 125 - r.x, 236 - r.y);
      if (!rmPE) { rmPE = document.createElement('style'); rmPE.id = 'rmCss'; document.head.appendChild(rmPE); }
      rmPE.appendChild(document.createTextNode(`.rmp-${d.vk}-${an}{background-image:url(${c.toDataURL('image/webp', 0.9)})}`));
    } catch (e) { console.warn('room portrait', e); } }; if (chxKey[d.vk] !== d || !chxWkAsk({ k: 'pic', d: d.vk, o }, put)) put();
    if (rmPQ.length) rmPT = setTimeout(rmPGo, 16);
  };
  const rmPose = (id, an) => { const d = chxOf(id), k = d.vk + '-' + an; if (!rmPS[k]) { rmPS[k] = 1; rmPQ.push([d, an]); if (!rmPT) rmPT = setTimeout(rmPGo, 0); } return 'rmp-' + k; };

  // ── 先准备好：不是房主的人在房间里就可以按「准备好了」。换了游戏 / 打完一局就重新来 ──
  const rmPK = st => st.game + ':' + (st.gid || 0), rmPre = (st, id) => ((st.pre || {})[id] || '') === rmPK(st);
  const rmPreUse = st => !teamOn(st, st.game) && !GAMES[st.game].rdyExtra; // 要选队 / 选位置的游戏：一定要看准备画面
  const rmPreOk = st => (rmPreUse(st) ? Object.fromEntries(rdyNeed(st).filter(id => rmPre(st, id)).map(id => [id, 1])) : {});
  const rmPreAll = st => rmPreUse(st) && rdyNeed(st).every(id => id === st.hostId || rmPre(st, id));
  // 大厅看不看得到这个房间（st.pub，ONLINE 也看这个）：房主才能改；朋友大厅和离线房间没有这个
  lobby.setPub = on => (role === 'host' && code !== 'HALL' && !OFF ? save(st => { if (!!st.pub === !!on) return false; st.pub = on ? 1 : 0; }) : Promise.resolve(false));
  function pubHTML(id) { if (!S || code === 'HALL' || OFF) return ''; const on = !!S.pub, isHost = role === 'host'; return `<button class="mn-r tg ${on ? 'on' : ''}" id="${id}" role="switch" aria-checked="${on}" ${isHost ? '' : 'disabled'}><i>🌏</i><span><b>大厅看得到这个房间</b><small>${on ? '开着，别人可以自己进来' : '关着，有房间码才能进来'}${isHost ? '' : '。只有房主能改'}</small></span></button>`; }
  lobby.preRdy = () => { const no = !!S && rmPre(S, me.id); /* 照按的时候看到的：网络慢连按两下，第二下不可以变成取消 */ return save(st => { if (st.phase !== 'lobby') return false; const k = rmPK(st), p = {}; for (const [id, v] of Object.entries(st.pre || {})) if (v === k) p[id] = v; if (no) delete p[me.id]; else p[me.id] = k; st.pre = p; }); };

  // ── 每个游戏的设定：把「标题 + 一排按钮」拆开，重要的（地图、玩法、局数）放前面 ──
  const rmKind = l => (/地图|场地|赛道|球场/.test(l) ? 0 : /玩法|模式|怎么打|怎样分|怎么玩/.test(l) && !/比分/.test(l) ? 1 : /局|回合|几题|几轮|几圈|多久|分钟|几个|几关|第几/.test(l) && !/比分|筹码/.test(l) ? 2 : 3), RM_NAME = ['地图', '玩法', ''];
  let rmGM = { h: null, g: [] };
  function rmGroups(V) {
    const G = GAMES[V.game], m = V.match && V.match.game === V.game ? V.match.n : 0; let own = ''; try { own = G.settings ? G.settings(V) : ''; } catch (e) { console.error(e); }
    const h = own + `<label>比分模式（连玩几局，每局赢的人 +1）</label><div class="seg">${[[0, '关'], [3, '3 局'], [5, '5 局'], [10, '10 局'], [99, '一直玩']].map(([n, t]) => `<button class="${m === n ? 'on' : ''}" data-match="${n}">${t}</button>`).join('')}</div>` + (G.chips ? `<label>每个人开局几个筹码</label><div class="seg">${[50, 100, 200, 500, 1000].map(c => `<button class="${V.startChips === c ? 'on' : ''}" data-chips="${c}">${c}</button>`).join('')}</div>` : '');
    if (rmGM.h === h) return rmGM.g;
    const out = []; let cur = { l: '', x: '', t: '', n: 0, v: [] };
    for (const e of [...htmlT(h).childNodes]) {
      if (e.nodeName === 'LABEL') { if (cur.l || cur.h) out.push(cur); const t = e.textContent.trim(), q = /^([^（(]+)[（(](.+)[）)]$/.exec(t); cur = { l: q ? q[1].trim() : t, x: q ? q[2] : '', n: 0, v: [], h: '' }; continue; }
      cur.h = (cur.h || '') + (e.nodeType === 1 ? e.outerHTML : esc(e.textContent)); if (e.nodeType === 1) { cur.n += e.querySelectorAll('button').length; e.querySelectorAll('button.on').forEach(b => cur.v.push(b.textContent.trim())); }
    }
    if (cur.l || cur.h) out.push(cur);
    out.forEach((g, i) => { g.i = i; g.late = /data-match|data-chips|wordsIn/.test(g.h || ''); g.k = !g.l || g.late ? 9 : rmKind(g.l); });
    rmGM = { h, g: out }; return out;
  }
  const rmClean = s => { const t = String(s).replace(/[（(].*?[）)]/g, '').replace(/^[^\p{L}\p{N}]+/u, '').trim(); return t || String(s); };
  function rmTop3(V) { // 房间里那三格：地图、玩法、局数；没有的就补别的设定、比分、人数
    const G = GAMES[V.game], gs = rmGroups(V).filter(g => g.l && g.n && g.k < 9), pick = []; for (const k of [0, 1, 2]) { const g = gs.find(x => x.k === k && !pick.includes(x)); if (g) pick.push(g); } for (const g of gs) if (pick.length < 3 && !pick.includes(g)) pick.push(g);
    const c = pick.map(g => ({ l: RM_NAME[g.k] || g.l, v: g.v.length ? g.v.map(rmClean).join('、') : '没开', i: g.i }));
    if (c.length < 3) { const m = V.match && V.match.game === V.game ? V.match.n : 0, g = rmGroups(V).find(x => /data-match/.test(x.h)); c.push({ l: '比分', v: m ? (m >= 99 ? '一直玩' : m + ' 局') : '单局', i: g ? g.i : -1 }); }
    if (c.length < 3) c.unshift({ l: '几个人', v: G.min === G.max ? G.min + ' 人' : `${G.min}–${G.max} 人`, i: -1 }); if (c.length < 3) c.unshift({ l: '类型', v: gtags(V.game)[0] || '派对', i: -1 });
    return c;
  }
  const rmGrp = g => `<div class="gs-s" data-gi="${g.i}">${g.l ? `<label>${esc(g.l)}${g.x ? `<small>${esc(g.x)}</small>` : ''}</label>` : ''}${g.h || ''}</div>`;
  const setHTML = V => { // 这个游戏的玩法设置（房主）：重要的先，其他收进「更多设定」。以前的都还在，只是排过
    const all = rmGroups(V), main = all.filter(g => g.k < 9).sort((a, b) => a.k - b.k || a.i - b.i), own = all.filter(g => g.l && g.k === 9), up = main.length ? [] : own.filter(g => /wordsIn/.test(g.h)), top = [...all.filter(g => !g.l), ...main.slice(0, 3), ...up], more = [...main.slice(3), ...own.filter(g => !up.includes(g))], open = ui.gsMore == null ? !!window.__jkTest : ui.gsMore;
    return `<div class="si-body">${top.map(rmGrp).join('')}${more.length ? `<button class="gs-more ${open ? 'on' : ''}" id="gsMore" aria-expanded="${open}"><span><b>更多设定</b><small>${more.map(g => esc(g.l)).join('、')}</small></span><i></i></button>${open ? `<div class="gs-ms">${more.map(rmGrp).join('')}</div>` : ''}` : ''}</div>`;
  };

  const rmNames = l => { const n = l.slice(0, 2).map(id => esc(pname(id))); return n.join('、') + (l.length > 2 ? ` 和另外 ${l.length - 2} 个人` : ''); };
  const rmLong = n => [...String(n || '')].reduce((s, c) => s + (c.charCodeAt(0) > 255 || /[WM@]/.test(c) ? 2 : 1), 0) > 9; // 名字长：字小一点、可以两行，朋友才认得谁是谁
  function lobbyHTML(V, note = '') {
    if (aeOn()) ui.pkOn = true; if (ui.pkOn) return pickHTML(V, note);
    const isHost = role === 'host', G = GAMES[V.game], n = V.players.length, hall = V.code === 'HALL', full = n >= MAX;
    const night = Object.entries(V.night || {}).filter(([id]) => V.players.some(p => p.id === id)).sort((a, b) => b[1] - a[1]);
    const onl = V.players.filter(p => isOn(p.id)), need = rdyNeed(V), wait = need.filter(id => id !== V.hostId && !rmPre(V, id)), mine = rmPre(V, me.id), short = G.min - onl.length, gone = hostGone();
    const slot = p => {
      const bot = isBot(p.id), on2 = isOn(p.id), host = p.id === V.hostId, ok = on2 && !host && (bot || rmPre(V, p.id)), w = (V.wins || {})[p.id];
      return `<div class="pp gl ${p.online || on2 ? '' : 'off'} ${p.id === me.id ? 'me' : ''} ${ok || (host && on2) ? 'ok' : ''} ${rmLong(p.name) ? 'lg' : ''}" data-pp="${esc(p.id)}">${w ? `<i class="wn">🥇${w}</i>` : ''}<span class="av rm-ch ${rmPose(p.id, !on2 ? 'idle' : ok ? 'cheer' : host ? 'wave' : 'idle')}" data-mv="${esc(p.id)}"></span><b>${p.id === me.id ? `${esc(p.name)}<em>你</em>` : esc(p.name)}</b><small>${!on2 ? '不在线' : host ? '<i class="crown">房主</i>' : ok ? '准备好了' : '还没准备'}</small>${isHost && !host ? `<button class="x" data-kick="${esc(p.id)}" aria-label="请 ${esc(p.name)} 出去">×</button>` : ''}</div>`;
    };
    const say = gone ? `房主 ${esc(pname(V.hostId))} 不在线，你可以接手` : isHost ? (short > 0 ? `还差 ${short} 个人${full ? '' : '。叫朋友，或者加电脑'}` : wait.length ? `还在等 ${rmNames(wait)}，也可以先开始` : need.length > 1 ? '大家都准备好了，按开始' : '人够了，按开始') : mine ? (wait.length ? `还在等 ${rmNames(wait)}` : `大家都好了，等房主 ${esc(pname(V.hostId))} 开始`) : `等房主 ${esc(pname(V.hostId))} 开始。先按准备好，就不用大家等`;
    return `<div class="lobby rm">
      <section class="rm-hero" style="--gc:${G.color}">
        <button class="rm-cov" id="rmCov" aria-label="换游戏">${rmArt(V.game, 1)}</button>
        <div class="top rm-top"><button class="ib" id="rmBack" aria-label="离开"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button class="ttl" id="rmCode"><small>${OFF ? '离线房间' : hall ? '朋友大厅' : `房间 ${esc(V.code)}`}${p2pAll() ? '<em class="fastdot" title="手机直连，最快">⚡</em>' : ''}</small><b>${G.name}</b></button><span class="tr"><button class="mic-chip" id="micChip" hidden></button><button class="ib mic" id="micBtn" aria-label="开麦">🎤<i class="mic-lv"></i></button><button class="ib" id="menuBtn" aria-label="菜单"><svg viewBox="0 0 24 24"><path d="M5 7.500h14M5 12h14M5 16.500h14"/></svg></button></span></div>
        <div class="rm-hb"><span>${G.sub}</span><button class="rm-sw" id="rmSw">${isHost ? '换游戏' : '全部游戏'}</button></div>
      </section>
      ${note}
      <section class="crowd roomcard">
        <div class="crowd-h"><div class="lbl">${OFF ? '只有这台手机' : hall ? `${onl.length} 个人在线` : `${n} / ${MAX} 人`}</div><button class="rm-emo" id="emoBtn" aria-label="表情" aria-expanded="${!!ui.emo}">😀</button></div>
        ${ui.emo ? `<div class="emobar">${EMOJIS.map(e => `<button data-emo="${e}">${e}</button>`).join('')}</div>` : ''}
        <div class="plist ${n > 6 ? 'many' : ''}">${V.players.map(slot).join('')}${full ? '' : `<div class="rm-adds ${!OFF && isHost ? 'two' : ''}">${OFF ? '' : '<button class="pp add" id="invite"><i>＋</i><b>叫朋友</b></button>'}${isHost ? '<button class="pp add" id="bot"><i>＋</i><b>加电脑</b></button>' : ''}</div>`}</div>
      </section>
      <button class="rm-set gl" id="sbInfo" aria-label="规则和设置">${rmTop3(V).map(c => `<span data-gj="${c.i}"><small>${esc(c.l)}</small><b>${esc(c.v)}</b></span>`).join('')}<em>${isHost ? '规则和设置' : '看规则'}</em></button>
      ${night.length ? `<div class="nrow">${night.slice(0, 6).map(([id, pts], i) => `<div class="nn ${i === 0 ? 'top' : ''}">${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${pts}</b>${(V.wins || {})[id] ? `<i class="nw1">🥇×${V.wins[id]}</i>` : ''}</div>`).join('')}</div>` : ''}
      ${window.__jkTest && isHost && !ui.gs ? setHTML(V) : ''}
      <div class="rm-go">${isHost ? `<button class="gl-btn" id="${ui.gs ? 'start0' : 'start'}">开始</button>` : gone ? `<button class="gl-btn" id="takeover">我来当房主</button>` : `<button class="gl-btn ${mine ? 'soft' : ''}" id="rmRdy" aria-pressed="${mine}">${mine ? '准备好了，点一下取消' : '准备好了'}</button>`}
        <p>${say}</p>${isHost || gone ? '' : admin.ok ? `<button class="rm-l" id="lSuper">拿房主</button>` : `<button class="rm-l" id="lReq">我想当房主</button>`}</div>
    </div>`;
  }

  // ── 换游戏：整页。上面是找（搜索、分类、骰子、对决），下面是一张张封面 ──
  function pickHTML(V, note) {
    const isHost = role === 'host', G = GAMES[V.game], n = V.players.length, cat = ui.cat || DEF_CAT(), feat = featList(), plays = V.plays || {};
    const fi = k => { const i = feat.indexOf(k); return i < 0 ? 999 : i; };
    const keys = aeSort(Object.keys(GAMES).filter(k => (!admin.hidden.includes(k) || k === V.game) && (!OFF || offOK(k) || k === V.game)).sort((x, y) => (fi(x) - fi(y)) || ((plays[y] || 0) - (plays[x] || 0))));
    const shown = k => (cat === '⭐ 精选' ? feat.includes(k) : gameShown(k, cat, V));
    const tile = k => { const g = GAMES[k], ok = shown(k), few = n < g.min, ppl = few ? `还差 ${g.min - n} 人` : g.min === g.max ? `${g.min} 人` : `${g.min}–${g.max} 人`; return `<button class="gt ${HERO[k] ? 'wide' : ''} ${V.game === k ? 'sel' : ''} ${few ? 'dim' : ''} ${ok ? '' : 'hide'}" data-show="${ok ? 1 : 0}" data-game="${k}" data-s="${esc((g.name + ' ' + g.sub + ' ' + g.how + ' ' + gtags(k).join(' ') + ' ' + k).toLowerCase())}" data-min="${g.min}" data-max="${g.max}" style="--gc:${g.color}">${rmArt(k)}${gmNew(k) ? '<i class="nw">新</i>' : ''}${aeBadge(k)}<span class="gt-t">${HERO[k] ? `<i class="kick">${HERO[k]}</i>` : ''}<b>${g.name}</b>${HERO[k] ? `<small class="sb">${g.sub}</small>` : ''}<em>${ppl}</em></span></button>`; };
    return `<div class="lobby rm-pk">
      <div class="gbar">
        <div class="pk-h"><button class="ib" id="pkX" aria-label="回房间"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><div><b>${isHost ? '换游戏' : '全部游戏'}</b><small>${isHost ? '现在' : '房主选了'}：${G.name}</small></div>${isHost ? `<button class="pk-b" id="spin" aria-label="帮我选一个">🎲 帮我选</button><button class="pk-b cupbtn" id="cupOpen" aria-label="对决模式">🏆 对决</button>` : ''}</div>
        <div class="gsearch"><input id="gSearch" type="search" placeholder="找游戏：名字、玩法、几个人" value="${esc(ui.q || '')}" autocomplete="off"><button id="gClear" class="${ui.q ? '' : 'hide'}" aria-label="清除">×</button></div>
        ${aeTop()}<div class="cats">${aeChip()}${CATS.map(c => `<button class="cat ${c === cat ? 'on' : ''}" data-cat="${c}">${c.replace(/^[^\p{L}]+/u, '')}</button>`).join('')}</div>
      </div>
      ${note}
      <section class="pick">
        <div class="gts" id="allTiles">${keys.map(tile).join('')}</div><p class="hint center gnone hide"></p>${aeTray()}
        ${cat !== '全部' ? `<button class="gl-btn soft seeall" data-cat="全部">看全部 ${keys.length} 个游戏</button>` : ''}
      </section>
      ${aeOn() ? aeAct() : ''}
    </div>`;
  }

  function gameSheetHTML(V) { // 点一个游戏：从下面滑上来，规则 + 设置 + 开始
    const k = ui.gs, G = GAMES[k]; if (!G || V.phase === 'play') return '';
    const isHost = role === 'host', n = V.players.length, cur = V.game === k;
    const still = ui.gsAnim === k; ui.gsAnim = k; // 只有刚打开那一下才滑上来，之后重画不要再滑
    const how = howHTML(G.how), long = isHost && (how.match(/<li>/g) || []).length > 3 && !ui.gsHow;
    return `<div class="sheetbg ${still ? 'still' : ''}" id="gsBg"><div class="sheet gsheet ${still ? 'still' : ''}" id="gsBox" style="--gc:${G.color}">
      <div class="gs-x"><button class="ib" id="gsX" aria-label="关掉">×</button></div><div class="gs-h">${rmArt(k, 1)}<div><b>${G.name}</b><small>${G.sub}</small></div></div>
      <div class="gs-tags"><span>${G.min === G.max ? G.min : `${G.min}–${G.max}`} 人</span>${gtags(k).slice(0, 3).map(t => `<span>${t}</span>`).join('')}${n < G.min ? `<span class="warn">还差 ${G.min - n} 个人</span>` : ''}</div>
      <div class="gs-how ${long ? 'cut' : ''}">${how}${long ? '<button class="rm-l" id="gsHow">看全部规则</button>' : ''}</div>
      ${isHost && cur ? setHTML(V) : cur ? `<div class="gs-ro">${rmGroups(V).filter(g => g.l && g.n && g.v.length).map(g => `<div><span>${esc(g.l)}</span><b>${esc(g.v.map(rmClean).join('、'))}</b></div>`).join('')}</div>` : ''}
      <div class="gs-go">${isHost ? `<div class="gs-2">${ui.pkOn ? '<button class="gl-btn soft" id="gsOk">选好了</button>' : ''}<button class="gl-btn" id="start" ${cur ? '' : 'disabled'}>开始</button></div>` + (n < MAX ? `<button class="rm-l" id="bot2">人不够？加一个电脑（现在 ${n} 人）</button>` : '') : `<p class="hint center">房主 ${esc(pname(V.hostId))} 才能选游戏和开始</p>`}</div>
    </div></div>`;
  }

  // ── 准备画面 ──
  function rdyHTML(V) { // 开始前：每个人看规则、按「准备好」才开始；分队的游戏在这里选红 / 蓝
    const r = V.rdy, G = r && GAMES[V.game]; if (!G) return '';
    const isHost = role === 'host', need = rdyNeed(V), ok = r.ok || {}, n = need.filter(id => ok[id]).length, mine = !!ok[V.you], left = need.filter(id => !ok[id]);
    const pk = V.pickTeam || {}, ppl = V.players.filter(p => isOn(p.id)), free = ppl.filter(p => pk[p.id] !== 0 && pk[p.id] !== 1);
    const col = t => ppl.filter(p => pk[p.id] === t).map(p => `<span>${avatar(p.id, 'xs')}<em>${esc(p.name)}</em></span>`).join('') || '<i>还没有人</i>';
    return `<div class="sheetbg" id="rdyBg"><div class="sheet rdy" id="rdyBox" style="--gc:${G.color}">
      <div class="gs-h rdy-h">${rmArt(V.game, 1)}<div><b>${G.name}</b><small>${n} / ${need.length} 人准备好</small></div></div>
      ${teamOn(V, V.game) ? `<div class="rdy-lbl">选队，点一边加入</div><div class="rdy-teams">${[0, 1].map(t => `<button class="rdy-t t${t} ${pk[V.you] === t ? 'on' : ''}" data-pt="${t}"><b>${t ? '蓝队' : '红队'}</b><div>${col(t)}</div></button>`).join('')}</div><p class="hint">${free.length ? '还没选：' + free.map(p => esc(p.name)).join('、') + '，会补进人少的那队。' : ''}两队人数会自动拉平。</p>` : ''}
      ${G.rdyExtra ? G.rdyExtra(V) : ''}
      <div class="rdy-how"><b>怎么玩</b>${howHTML(G.how)}</div>
      <div class="rdy-lbl">谁准备好了</div>
      <div class="rdy-list">${need.map(id => `<div class="rdy-p ${ok[id] ? 'ok' : ''}"><span class="rm-ch ${rmPose(id, ok[id] ? 'cheer' : 'idle')}"></span><b class="nm">${esc(pname(id))}</b><em>${ok[id] ? '准备好了' : '在看规则'}</em></div>`).join('')}</div>
      <div class="rdy-go">${mine ? `<p class="rdy-wait">你准备好了${left.length ? `，还在等 ${rmNames(left)}` : rdyLess(V) ? `。有人不在了，还差 ${rdyLess(V)} 个人` : '，马上开始'}</p>` : '<button class="gl-btn" id="rdyOk">我看懂了，准备好</button>'}${isHost ? '<div class="rdy-host"><button class="gl-btn soft" id="rdyX">取消</button><button class="gl-btn soft" id="rdyGo">不等了，直接开始</button></div>' : ''}</div>
    </div></div>`;
  }

  // ── 菜单：分组。会弄掉东西的放最后、红色、按了先问 ──
  function menuHTML(V, inGame, G) {
    const isHost = role === 'host', hall = V.code === 'HALL', others = V.players.filter(p => p.id !== V.hostId && p.id !== me.id), real = others.filter(p => !isBot(p.id) && isOn(p.id));
    const night = Object.entries(V.night || {}).filter(([id]) => V.players.some(p => p.id === id)).sort((a, b) => b[1] - a[1]); // 离开房间的人没有名字可以写：不列（以前是一排「?」）
    const row = (id, ic, t, s = '', c = '') => `<button class="mn-r ${c}" id="${id}"><i>${ic}</i><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></button>`, grp = (t, h, c = '') => (h.trim() ? `<section class="mn-g ${c}"><h3>${t}</h3><div class="mn-c">${h}</div></section>` : '');
    const chip = (l, a) => `<div class="mn-ps">${l.map(p => `<button data-${a}="${esc(p.id)}">${avatar(p.id, 'xs')}<span>${esc(p.name)}</span></button>`).join('')}</div>`;
    const list = (l, f) => `<div class="mn-l">${l.map(f).join('')}</div>`;
    return `<div class="sheetbg" id="menuBg"><div class="sheet mn" id="menuBox">
      <div class="sh-h"><div><b>${OFF ? '离线房间' : hall ? '朋友大厅' : `房间 ${esc(V.code)}`}</b><small>${inGame ? '正在玩 ' : '选了 '}${G.name}，${V.players.length} 人</small></div><button class="ib" id="menuX" aria-label="关掉">×</button></div>
      ${inGame && G.chips ? grp('筹码', list(V.players.slice().sort((a, b) => b.chips - a.chips), (p, i) => `<div><i>${i + 1}</i>${avatar(p.id, 'xs')}<span>${esc(p.name)}</span><b class="${p.chips < 0 ? 'dn' : ''}">${p.chips}</b></div>`)) : ''}
      <div class="mn-w">
      ${grp('这个房间', `${isHost && inGame ? row('mLobby', '🎮', '结束这局，换游戏', '大家一起回房间') : ''}${!inGame ? row('mSwitch', '🎮', isHost ? '换游戏' : '看全部游戏') : ''}${!inGame && !OFF ? row('mInv', '👋', '叫朋友来') : ''}${pubHTML('mPub')}
        ${isHost ? '' : `${hostGone() ? row('mTake', '👑', '我来当房主', '房主不在线') : row('mReq', '👑', '我想当房主', '房主 10 秒没回就给你')}${row('mSuper', '🔑', admin.ok ? '马上当房主' : '用超级密码当房主')}`}
        ${isHost && real.length ? `<div class="mn-s"><b>让谁当房主</b>${chip(real, 'gh2')}</div>` : ''}${isHost && others.length && !inGame ? `<div class="mn-s"><b>请谁出去</b>${chip(others, 'mk')}</div>` : ''}
        ${isHost ? row('mExit', '🚪', '回首页', '房间还留着') : ''}`)}
      ${grp('声音和麦', `${row('mSound', sfx.muted ? '🔇' : '🔊', sfx.muted ? '音效关着' : '音效开着', sfx.muted ? '点一下打开' : '点一下关掉', 'tg ' + (sfx.muted ? '' : 'on'))}${OFF ? '' : row('mMic', '🎤', '麦克风和每个人的音量')}${row('mFixSnd', '🔈', '没有声音？点这里修')}`)}
      ${grp('我', row('mChar', me.ch, '换角色', chxOf(me.id).n || ''))}
      ${grp('数据', `${night.length ? `<div class="mn-s"><b>今晚排行</b></div>${list(night, ([id, pts], i) => `<div><i>${i + 1}</i>${avatar(id, 'xs')}<span>${esc(pname(id))}</span><b>${pts} 分</b></div>`)}` : ''}${row('mStats', '📊', '每个人的数据表')}${row('mBoard', '🏆', '排行榜和战绩')}`)}
      ${grp('其他', `${row('mNews', '🆕', '更新了什么', `<span class="mver">v${APP_V}</span>`)}${row('mFb', '💬', '写 feedback', '不好玩、有 bug、想加什么')}${admin.ok ? `${!inGame && aeCan() ? row('mScore', '✅', '游戏打勾和打分', '哪个给大家看，打几分') : ''}${row('mAdmin', '⚙️', '超级管理', '只有你看到')}` : row('mPw', '🔑', '超级密码')}`)}
      ${grp(isHost ? '小心按，会先问你' : '离开', isHost ? `${row('mChips', '🪙', '全部人的筹码重来', '', 'dg')}${row('mNight', '🧹', '今晚排行清零', '', 'dg')}${row('mClose', '⛔', '关掉房间', '大家都会被请出去', 'dg')}` : row('mLeave', '🚪', '离开这个房间', '', 'dg'), 'dgr')}
      </div>
    </div></div>`;
  }

  function adminHTML() { // ⚙️ 超级管理：收起游戏 + 看 feedback
    const fb = admin.fb && admin.fb.filter(f => f.game !== '🎤 麦'), open = (fb || []).filter(f => !f.done), done = (fb || []).filter(f => f.done);
    const row = f => `<div class="fbrow ${f.done ? 'done' : ''}"><div><b>${esc(f.name || '无名')}</b>${f.game ? ` <i>${esc(f.game)}</i>` : ''}<small>${new Date(f.at).toLocaleString('zh', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small><p>${esc(f.msg).replace(/\n?(〔在哪里〕[^]*)$/, '<small>$1</small>')}</p></div><button class="pill" data-fbd="${f.id}" data-v="${f.done ? 0 : 1}">${f.done ? '还没好' : '改好了'}</button></div>`;
    return `<div class="sheetbg" id="adBg"><div class="sheet mn" id="adBox">
      <div class="sh-h"><div><b>超级管理</b><small>只有你看到</small></div><button class="ib" id="adX" aria-label="关掉">×</button></div>
      <section class="mn-g"><h3>大家的 feedback（${fb ? open.length + ' 条还没改' : '载入中…'}）</h3><div class="mn-c pad"><p class="hint">叫 Claude「看 feedback」，它会照着改。</p>
      ${fb ? (open.length ? open.map(row).join('') : '<p class="hint">没有新的 feedback</p>') + (done.length ? `<details><summary class="hint">已经改好的 ${done.length} 条</summary>${done.map(row).join('')}</details>` : '') : ''}</div></section>
      <section class="mn-g"><h3>游戏</h3><p class="hint">点一下换：普通 → 精选 → 收起。精选排在最前面，收起的大家都看不到。</p>${aeAdBtn()}
      <div class="adgames">${Object.keys(GAMES).map(k => { const h = admin.hidden.includes(k), f = !h && featList(true).includes(k); return `<button class="${h ? 'off' : f ? 'ft' : ''}" data-gst="${k}"><b>${GAMES[k].icon} ${GAMES[k].name}</b><small>${h ? '🙈 收起来了' : f ? '⭐ 精选' : '普通'}</small></button>`; }).join('')}</div></section>
    </div></div>`;
  }

  const rmPick = v => { ui.pkOn = v; if (v) ui.menu = false; ui.gs = null; render(); };
  let rmWas = { k: '', ok: {} };
  function rmBind(inGame, isHost) { // 每次画完都会叫（app.js 的 render）
    for (const id of ['mPub', 'ivPub']) on(id, () => { sfx.tap(); lobby.setPub(!S.pub); });
    on('mInv', () => { ui.menu = false; ui.iv = true; render('ov'); }); on('mSwitch', () => { sfx.tap(); rmPick(true); }); on('mMic', () => { ui.menu = false; render('ov'); micSheet(); });
    $$('[data-mk]').forEach(b => (b.onclick = () => { const id = b.dataset.mk; if (isBot(id) || confirm('请 ' + pname(id) + ' 出去？')) lobby.kick(id); }));
    on('mLeave', () => { if (confirm('离开这个房间？')) lobby.leave(); });
    if (inGame) return;
    for (const i of ['rmCov', 'rmSw']) on(i, () => { sfx.tap(); rmPick(true); }); on('pkX', () => { sfx.tap(); rmPick(false); });
    on('rmBack', () => { const o = P().some(p => p.id !== me.id && !isBot(p.id) && isOn(p.id)); if (isHost ? !o || confirm('回首页？房间还留着，可以再进来。') : confirm('离开这个房间？')) (isHost ? lobby.exit : lobby.leave)(); });
    on('rmCode', () => { if (OFF) return; ui.iv = true; render('ov'); }); on('rmRdy', () => { rmPre(S, me.id) ? sfx.tap() : sfx.ok(); lobby.preRdy(); });
    on('sbInfo', e => { ui.gs = V.game; const c = e.target.closest('[data-gj]'), i = c ? +c.dataset.gj : -1, g = rmGroups(V).find(x => x.i === i); if (g && g.k > 2 && isHost) ui.gsMore = true; render(); const t = i >= 0 && $(`#gsBox [data-gi="${i}"]`); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'center' }); });
    on('gsMore', () => { ui.gsMore = !(ui.gsMore == null ? !!window.__jkTest : ui.gsMore); sfx.tap(); render(); }); on('gsHow', () => { ui.gsHow = true; render('ov'); }); on('gsOk', () => { sfx.ok(); rmPick(false); });
    { // 刚刚准备好的人跳一下（只跳一次，不会一直动）
      const k = V.code + rmPK(V), ok = {}; V.players.forEach(p => { if (rmPre(V, p.id)) ok[p.id] = 1; }); const same = rmWas.k === k;
      if (same) for (const id in ok) if (!rmWas.ok[id]) { const e = $$('.plist .rm-ch').find(x => x.dataset.mv === id); if (e && e.animate) e.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.04)', offset: 0.4 }, { transform: 'translateY(0) scale(1.06,.94)', offset: 0.75 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
      rmWas = { k, ok };
    }
  }
