  // ───────── 🏆 结算画面（全部游戏共用）─────────
  // 每个游戏自己画 .endcard（标题、名次、按钮）；这里在上面加一个小领奖台：赢的人跳起来，第 2、3 名站旁边；按钮收在最下面。
  // 人物只画一张，跳是 CSS 的 transform（跳 4 下就停）：打完之后手机可以休息。样子在 hud.css。
  let hudEndK = '';
  function hudEnd(V) {
    const e = document.querySelector('#app .endcard'), g = V.g; if (!e || !g || e.classList.contains('he')) return;
    const gr = e.classList.contains('gr-card'), land = matchMedia('(orientation:landscape) and (max-height:560px)').matches; if (gr && land) return;
    const T = (e.querySelector('h3') || {}).textContent || '', tie = /平手/.test(T), lost = /失守|差一点|都没了|没有到终点/.test(T), names = new Set(V.players.map(p => p.id));
    let ids = [...e.querySelectorAll('[data-mv],[data-w]')].map(x => x.dataset.mv || x.dataset.w); if (!ids.length) ids = (g.rank || []).slice(); if (typeof g.win === 'string') ids = [g.win, ...(g.pair || []), ...ids];
    const wt = g.team ? (g.winT != null ? g.winT : g.win) : null, side = !tie && (wt === 0 || wt === 1) && ids.some(id => g.team[id] === wt); if (side) ids = ids.filter(id => g.team[id] === wt);
    ids = [...new Set(ids)].filter(id => names.has(id)).slice(0, 3); if (!ids.length) return;
    const foot = [...e.children].filter(x => x.matches('.btn,.wait')); if (foot.length && !gr) { const f = document.createElement('div'); f.className = 'he-foot'; foot[0].before(f); f.append(...foot); }
    const sp = [...e.children].find(x => x.style.flex && !x.children.length && !x.textContent), end = e.querySelector('.gr-foot'), pv = end && end.previousElementSibling;
    const free = sp ? sp.offsetHeight : pv ? end.offsetTop - pv.offsetTop - pv.offsetHeight - 8 : 0; if (gr && free < 104) return;
    const pod = document.createElement('div'), K = V.code + ':' + V.gid + ':' + ids.join(), ph = Math.max(112, Math.min(230, free - 16)); pod.className = 'he-pod' + (tie || lost ? ' lost' : '') + (hudEndK === K ? ' still' : ''); hudEndK = K; pod.style.setProperty('--ph', ph + 'px');
    const flat = side || tie || lost, seat = ids.length === 1 ? [0] : ids.length === 2 ? [0, 1] : [1, 0, 2];
    pod.innerHTML = seat.map(i => `<div class="he-p ${i === 0 || flat ? 'w' : ''}"><canvas></canvas><i>${flat ? '' : ['🥇', '🥈', '🥉'][i] + ' '}${esc(pname(ids[i]))}</i></div>`).join('');
    const h = e.querySelector('.sub,.hint') || e.querySelector('h3'); h ? h.after(pod) : e.prepend(pod); e.classList.add('he');
    const cs = [...pod.querySelectorAll('canvas')], r = Math.min(2, window.devicePixelRatio || 1); let n = 0;
    const draw = () => { if (n >= cs.length || !pod.isConnected) return; const c = cs[n], i = seat[n++], up = (i === 0 || flat) && !tie && !lost; c.width = c.height = 190 * r; const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0);
      try { chxBudT = performance.now(); chxBud = 99; const a = [x, ids[i], 95, 184, up ? 136 : 150, { anim: up ? 'cheer' : 'idle', t: up ? 0.25 : 0.4, view: 'front', mood: lost ? 'hurt' : 'happy' }]; chx2Soon(...a, () => { if (c.isConnected) chx2(...a); }); } catch (err) { console.warn('hudEnd', err); } setTimeout(draw, 16); };
    setTimeout(draw, 30);
  }
