  // ═════════ 🔐 密室逃脱 · 主题 3–5：老戏院、沙下的神庙、博士的地下室（写法跟 g_esc4t.js 一样） ═════════
  Object.assign(ER_SZ, { tfl: [4.8, 0.1, 0.05, 0.1, 0], crys: [0.6, 0.6, 1.6, 1.25, 1], coffin: [1.1, 2.1, 0.9, 0.9, 1], seats: [3.2, 1, 1, 0.8, 1], win: [1.1, 0.1, 0.7, 1.5, 0], pkey: [0.28, 0.9, 0.2, 0.95, 0], robot: [0.8, 0.7, 1.6, 1.1, 1], column: [0.6, 0.6, 3, 1.5, 1], torch: [0.2, 0.3, 0.6, 1.9, 0], fire: [1.5, 0.5, 1.3, 0.7, 1], seatr: [5, 0.7, 1, 0.8, 1], rope: [1.5, 0.3, 1.9, 1.15, 1], tcase: [1.7, 0.7, 1.1, 1, 1], scr: [7, 0.1, 2.6, 1.6, 0] });
  // 四个方向的题：谁跟谁看同一边、相反、不看哪里。从 4^n 种挑出刚好够的几句话
  const erFaceOk = (c, x) => (c.k === 's' ? x[c.a] === x[c.b] : c.k === 'o' ? (x[c.a] + 2) % 4 === x[c.b] : c.k === 'i' ? x[c.a] === c.v : x[c.a] !== c.v);
  const erFaceT = (c, N, V) => (c.k === 's' ? `${N[c.a]} 和 ${N[c.b]} 看同一边` : c.k === 'o' ? `${N[c.a]} 和 ${N[c.b]} 看相反的两边` : c.k === 'i' ? `${N[c.a]} 看着${V[c.v]}` : `${N[c.a]} 不看${V[c.v]}`);
  function erFace(r, n, hi) { const all = ezN(4 ** n).map(k => ezN(n).map(i => (k >> (2 * i)) & 3)); for (;;) { const x = r.pick(all); if (x.filter(Boolean).length < n - 1 || new Set(x).size < 3) continue; const pool = [], one = r.n(n); for (let a = 0; a < n; a++) { if (a === one) pool.push({ k: 'i', a, v: x[a] }); for (let v = 0; v < 4; v++) if (v !== x[a]) pool.push({ k: 'n', a, v }); for (let b = a + 1; b < n; b++) { if (x[a] === x[b]) pool.push({ k: 's', a, b }); if ((x[a] + 2) % 4 === x[b]) pool.push({ k: 'o', a, b }); } } const set = ezPickClues(r, r.sh(pool), all, erFaceOk, 4); if (set && set.length <= hi) return { x, set: r.sh(set), all }; } }
  // 几块金子刚好这么重
  function erSum(r, n, k) { const all = erPerm(n, k).filter(p => p.every((v, i) => !i || v > p[i - 1])); for (;;) { const w = r.sh(ezN(16).map(i => i + 2)).slice(0, n), x = r.pick(all), t = x.reduce((a, i) => a + w[i], 0); if (all.filter(p => p.reduce((a, i) => a + w[i], 0) === t).length === 1) return { w, x, t, all }; } }
  // 五根水晶柱：光从屋顶照到第 s 根，每根把光转去它面对的方向，全部要亮，最后照到第 e 个圆盘（方向 0 南 1 东 2 北 3 西）
  const ER_CR = { at: [[0, 0], [1, 0], [3, 0], [0, 2], [3, 2]], X: [-3.3, -1.1, 1.1, 3.3], Z: [-1.9, 0, 1.9], D: [[0, 1], [1, 0], [0, -1], [-1, 0]] };
  function erBeam(s, v) { const A = ER_CR.at, L = []; let i = s; for (let t = 0; t < 6; t++) { if (L.some(q => q[0] === i)) return { L, e: null }; const d = v[i], [dx, dz] = ER_CR.D[d]; let [x, z] = A[i], n = -1; for (;;) { x += dx; z += dz; if (x < 0 || z < 0 || x > 3 || z > 2) break; n = A.findIndex(q => q[0] === x && q[1] === z); if (n >= 0) break; } L.push([i, d, n]); if (n < 0) return { L, e: d + ':' + (d % 2 ? A[i][1] : A[i][0]) }; i = n; } return { L, e: null }; }
  const ER_DSC = ['0:0', '0:1', '0:3', '1:0', '1:2', '2:0', '2:1', '2:3', '3:0', '3:2'];
  function erCrys(r) { const all = ezN(1024).map(k => ezN(5).map(i => (k >> (2 * i)) & 3)); for (;;) { const s = r.n(5), B = {}; for (const v of all) { const q = erBeam(s, v); if (q.e && q.L.length === 5) (B[q.e] = B[q.e] || []).push(v); } const E = Object.keys(B).filter(e => B[e].length === 1 && B[e][0].filter(Boolean).length > 2 && ER_DSC.includes(e)); if (E.length) { const e = r.pick(E); return { s, e, x: B[e][0], all }; } } }
  const erBeamMap = (q, g) => { // 平面图：柱子、光、圆盘（3D 和平面版的板子都有）
    const P = q.ps.map(i => g.p[i] || 0), B = erBeam(q.cr.s, P), A = ER_CR.at, X = i => 34 + i * 44, Z = j => 30 + j * 30, lit = new Set(B.L.map(l => l[0])), E = e => { const [d, k] = e.split(':').map(Number); return d === 0 ? [X(k), 112] : d === 2 ? [X(k), 8] : d === 1 ? [194, Z(k)] : [6, Z(k)]; };
    return `<svg viewBox="-6 -4 212 128" class="er-bm" aria-hidden="true"><path d="M0 0h200v120H0z" fill="#2a2114" stroke="#8a6b34" stroke-width="2"/>${B.L.map(([i, d, n]) => { const [x, z] = A[i], a = [X(x), Z(z)], b = n >= 0 ? [X(A[n][0]), Z(A[n][1])] : d % 2 ? [d === 1 ? 194 : 6, a[1]] : [a[0], d === 0 ? 112 : 8]; return `<path d="M${a}L${b}" stroke="#ffe9a0" stroke-width="4" stroke-linecap="round"/>`; }).join('')}${ER_DSC.map((e, i) => { const [x, z] = E(e); return `<g transform="translate(${x - 8} ${z - 8})" style="color:${B.e === e ? '#fff' : '#d9a441'}"><rect width="16" height="16" rx="8" fill="${B.e === e ? '#c9822a' : '#4a3517'}"/><svg x="2" y="2" width="12" height="12" viewBox="0 0 40 40">${(ezG(q.dg[i]).match(/<svg[^>]*>([\s\S]*)<\/svg>/) || [0, ''])[1]}</svg></g>`; }).join('')}${A.map(([x, z], i) => `<g transform="translate(${X(x)} ${Z(z)}) rotate(${[180, 90, 0, 270][P[i]]})"><circle r="9" fill="${lit.has(i) ? '#ffe08a' : '#5d4a2a'}" stroke="#fff3cf"/><path d="M0 -7l4 6h-8z" fill="#1c1408"/></g><text x="${X(x) + 11}" y="${Z(z) - 7}" font-size="9" font-weight="800" fill="#fff3cf">${i + 1}</text>`).join('')}</svg>`;
  };
  const erJ = a => a.join(' ');
  Object.assign(ER_TH, {
    cine: {
      n: '最后一场电影', sub: '老戏院', star: 3, time: '约 15 分钟', best: '3–5 人', mins: 27,
      story: '这家戏院三十年前就关门了。今晚门口的灯自己亮起来，你们一进去，铁门就落下了。', end: '幕落下来，观众席传来掌声，可是一个人也没有。后门开了。',
      art: '<svg viewBox="0 0 200 84" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="erA3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a0c16"/><stop offset="1" stop-color="#12040a"/></linearGradient></defs><path fill="url(#erA3)" d="M0 0h200v84H0z"/><path fill="#fff3d0" opacity=".14" d="M100 70L40 8h120z"/><path fill="#f6ecd0" d="M52 12h96v40H52z"/><path fill="#8f1f2c" d="M20 0h34q-4 30-10 58H20zM180 0h-34q4 30 10 58h24z"/><path fill="#b52d3c" d="M28 0h8v58h-8zM164 0h8v58h-8z"/><circle cx="100" cy="32" r="13" fill="none" stroke="#3a0c16" stroke-width="2"/><path fill="#3a0c16" d="M96 25l10 7-10 7z"/><g fill="#5a1420"><path d="M30 84V70q8-8 16 0v14zM54 84V70q8-8 16 0v14zM78 84V70q8-8 16 0v14zM106 84V70q8-8 16 0v14zM130 84V70q8-8 16 0v14zM154 84V70q8-8 16 0v14z"/></g></svg>',
      make(W, r) {
        const lb = W.zone('大堂', -5, 0, 5, 6), hl = W.zone('放映厅', -6, -10, 6, 0, { H: 3.8 }), bo = W.zone('放映室', 5, 0, 10, 6), bk = W.zone('后台', -6, -15, 6, -10, { H: 3.4 }); W.st = [0, 4.2, 0];
        W.door('d0', lb, hl, -3, 0, 'x', 'tick'); W.door('d1', lb, bo, 5, 3, 'z', 'booth'); W.door('d2', hl, bk, 0, -10, 'x', 'spot', { w: 2.6, sec: 1 });
        // 一、售票机：四张海报讲数字，场次表讲顺序
        const mv = r.sh(['月光列车', '深海怪兽', '午夜侦探', '沙漠之王', '雪山来客', '机器人之心']).slice(0, 4), yr = r.sh([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), od = r.sh(ezN(4)), tc = od.map(i => yr[i]);
        [['w', -1.7], ['w', 1.7], ['s', 3.4], ['s', -3.4]].forEach((pl, i) => W.add('po' + i, 'note', 'poster', lb, pl, { n: `海报 ${i + 1}`, sk: 'post', pg: [{ h: mv[i] }, { tb: [['放映厅', yr[i] + ' 号']] }] }));
        W.add('sh', 'note', 'board', lb, ['s', 0], { n: '场次表', pg: [{ h: '今晚四场的厅号，就是票亭密码' }, { ink: od.map((i, k) => ({ no: `第 ${k + 1} 场`, s: mv[i] })) }] });
        W.item('tk', '电影票', 'card', '#ffd23f'); W.add('tb', 'code', 'tcase', lb, ['c', 1.1, -0.6, 0], { n: '售票亭', code: tc, has: ['tk'] });
        W.chk.push(['售票亭', erPerm(4, 4), x => x.every((b, k) => W.P.sh.pg[1].ink[k].s === W.P['po' + b].pg[0].h), od]);
        W.add('tick', 'box', 'elev', lb, ['n', -1.75], { n: '剪票机', key: 'tk', vb: '放进票', lkm2: '要一张电影票。票在售票亭里' });
        // 二、糖果柜
        const SN = ['爆米花', '汽水', '软糖'], nm = erNum(r, 3); [['r0', '第一卷·红', '#ff5a52'], ['r1', '第二卷·蓝', '#4f8cff'], ['r2', '第三卷·黄', '#ffd23f'], ['r3', '第四卷·绿', '#3ecf7f']].forEach(([i, n, c]) => W.item(i, n.slice(4) + '色胶卷', 'reel', c));
        W.add('bl', 'note', 'sheet', lb, ['n', 0.4], { n: '进货单', pg: [{ h: '糖果柜密码 = 各剩几包' }, { ink: nm.set.map(c => ({ s: erNumT(c, SN, '包') })) }] }); W.add('cd', 'code', 'cab', lb, ['n', 2.6], { n: '糖果柜', code: nm.x, lab: SN, lo: 1, has: ['r0'], top: '1 到 9，三个数字都不一样' }); W.chk.push(['糖果柜', nm.all, x => nm.set.every(c => erNumOk(c, x)), nm.x]);
        // 三、钥匙掉在哪个座位
        const cl = erCell(r), SR = ['最前面', '中间', '最后面']; W.item('bk', '放映室钥匙', 'key', '#ffcf5a'); W.add('lo', 'note', 'sheet', lb, ['e', -1.9], { n: '失物登记', pg: [{ h: '钥匙掉在哪个座位' }, { ink: cl.set.map(c => ({ s: erCellT(c, SR) })) }] });
        W.add('seat', 'pick', 'seats', hl, ['c', 0, 0.3, 2], { n: '中间的座位', np: 9, pn: ['前左', '前中', '前右', '中左', '正中', '中右', '后左', '后中', '后右'], hit: cl.x, has: ['bk'], far: 0.7, no: '座位下面跑出一只老鼠！不是这里' }); W.chk.push(['座位', cl.all.map(i => i), x => W.P.lo.pg[1].ink.every((q, k) => q.s === erCellT(cl.set[k], SR)) && cl.set.every(c => erCellOk(c, x)), cl.x]);
        W.deco('seatr', hl, ['c', 0, 2.3, 2]); W.deco('scr', hl, ['n', 0], { gone: 'spot' });
        W.add('booth', 'box', 'elev', lb, ['e', 1.25], { n: '放映室的锁', key: 'bk', vb: '开锁', lkm2: '要放映室的钥匙。掉在放映厅的座位下面' });
        // 四、胶卷
        const fo = erOrd(r, 4, 3, 3, 5), RN = ['红卷', '蓝卷', '黄卷', '绿卷'], R4 = ['r0', 'r1', 'r2', 'r3'];
        W.add('bn', 'box', 'chest', hl, ['w', 2.6], { n: '道具箱', has: ['r1'] }); W.add('wb', 'box', 'bag', hl, ['e', 2.4], { n: '掉在地上的包', vb: '翻一翻', has: ['r2'] }); W.add('fc', 'box', 'cab2', bo, ['n', 1.6], { n: '胶卷柜', vb: '拉开', has: ['r3'] });
        W.add('pn', 'note', 'sheet', bo, ['n', -0.6], { n: '放映单', pg: [{ h: '四卷只放三卷' }, { ink: fo.set.map(c => ({ s: erOrdT(c, RN, ['前面', ['第一', '第二', '最后']]) })) }] });
        W.add('proj', 'slot', 'proj', bo, ['c', -0.2, 0.2, 3], { n: '放映机', ns: 3, sn: ['第一卷', '第二卷', '最后一卷'], acc: R4, sol3: fo.x, ok: s => s.join() === fo.x.map(i => R4[i]).join(), no: '放映机：卡住了，胶卷的顺序不对', after: [{ p: '电影开始了。从小窗可以看到银幕。' }] }); W.chk.push(['放映机', fo.all, x => fo.set.every(c => erOrdOk(c, x)), fo.x]);
        W.ev.proj = { k: 'dark', t: '灯全灭了。电影自己开始放', s: 'trap' }; W.dark = { z: [hl], on: 'proj', off: 'pia' };
        // 五、银幕上的音符只有放映室的小窗看得到，钢琴在放映厅
        const so = []; while (so.length < 6) { const k = r.n(4); if (k !== so[so.length - 1]) so.push(k); } W.grp.pia = { a: 'seq', sol: so, lk: 'proj', nm: ['Do', 'Re', 'Mi', 'Sol'], lkm: '按了没有声音。电影还没开始' };
        W.add('wn', 'blink', 'win', bo, ['w', 1.75], { n: '看得到银幕的小窗', grp: 'pia', lk: 'proj', lkm: '银幕是黑的', tip: '照亮的顺序，叫放映厅的人弹钢琴' }); W.deco('piano', hl, ['w', -3.2]); ezN(4).forEach(i => W.add('k' + i, 'bell', 'pkey', hl, ['w', -3.2 - 0.48 + i * 0.32], { n: `琴键 ${W.grp.pia.nm[i]}`, grp: 'pia', i, vb: '弹', d: 0.78 })); W.chk.push(['钢琴', [so], x => x.join() === so.join(), so]);
        W.ev.pia = { k: 'light', t: '灯亮了，台上四盏聚光灯在转', s: 'bolts' };
        // 六、聚光灯
        const LN = ['红灯', '蓝灯', '黄灯', '绿灯'], V = ['座位', '左边的墙', '银幕', '右边的墙'], fa = erFace(r, 4, 6); const want = {}; ['s0', 's1', 's2', 's3'].forEach((s, i) => { want[s] = fa.x[i]; });
        W.grp.spot = { a: 'dir', lk: 'pia', want, lkm: '转不动，还没有灯', ok: (w, g) => Object.keys(want).every(s => (g.p[s] || 0) === want[s]) }; [-3.9, -1.3, 1.3, 3.9].forEach((x, i) => W.add('s' + i, 'dir', 'spot', hl, ['c', x, -3.1, 0], { n: LN[i], grp: 'spot', face: V, vb: '转一下', cc: [0xff5a52, 0x4f8cff, 0xffd23f, 0x3ecf7f][i] }));
        W.add('cu', 'note', 'board', bo, ['s', 0], { n: '灯光表', pg: [{ h: '谢幕的时候，四盏灯看哪里' }, { ink: fa.set.map(c => ({ s: erFaceT(c, LN, V) })) }] }); W.chk.push(['聚光灯', fa.all, x => fa.set.every(c => erFaceOk(c, x)), fa.x]);
        W.ev.spot = { k: 'quake', t: '银幕升起来了！后面还有一个地方', s: 'door' };
        // 七、后台的绳子：图在大堂
        const sw = erSwG(r, 5, 6); W.add('rn', 'note', 'sheet', bo, ['e', -1.4], { n: '布景图', pg: [{ h: '哪几块布景要升起来' }, { ink: ezN(6).map(i => ({ no: `布景 ${i + 1}`, s: (sw.t >> i) & 1 ? '升' : '降' })), lay: 'g' }] }); W.add('rope', 'sw', 'rope', bk, ['w', 0], { n: '布景的绳子', sw, nl: 6, tip: '每条绳子会动几块布景。灯亮 = 升起来' }); W.chk.push(['绳子', ezN(32), x => erXor(sw.m, x) === sw.t, sw.s]);
        // 八、三条幕绳一起拉
        W.grp.out = { a: 'hold', k: 3, lk: 'rope', ps: ['c0', 'c1', 'c2'], lkm: '布景卡着，拉不动', okt: '幕落下来了' }; W.add('c0', 'hold', 'lever', bk, ['e', 0], { n: '后台的幕绳', grp: 'out' }); W.add('c1', 'hold', 'lever', hl, ['e', -1.2], { n: '放映厅的幕绳', grp: 'out' }); W.add('c2', 'hold', 'lever', bk, ['n', 2], { n: '后门的幕绳', grp: 'out' }); W.deco('lift', bk, ['n', -2.4]); W.win = 'out';
        W.cl = { tb: ['sh', 'po0', 'po1', 'po2', 'po3'], cd: ['bl'], seat: ['lo'], proj: ['pn'], pia: ['wn'], spot: ['cu'], rope: ['rn'] };
        W.step('tb', '拿到电影票', [], lb, ['场次表和四张海报都在大堂。', '场次表讲第几场是哪一部，海报讲那一部在几号厅。', `密码是 ${erJ(tc)}。`], '票亭开了'); W.step('cd', '打开糖果柜', [], lb, ['进货单贴在糖果柜旁边。', erNumH(nm.set, '包'), `爆米花 ${nm.x[0]}、汽水 ${nm.x[1]}、软糖 ${nm.x[2]}。`], '糖果柜开了');
        W.step('tick', '进放映厅', ['tb'], lb, ['剪票机在放映厅门边。', '拿票的人去剪票机。票满了可以给别人。', '拿着电影票，按剪票机。'], '放映厅的门开了'); W.step('seat', '找放映室的钥匙', ['tick'], hl, ['失物登记在大堂，座位在放映厅中间。', '把不可能的座位一个一个划掉，剩下一个。', `在「${W.P.seat.pn[cl.x]}」那个座位。`], '找到钥匙了');
        W.step('proj', '让电影开始', ['seat'], bo, ['先用钥匙开放映室。胶卷在糖果柜、道具箱、掉在地上的包、胶卷柜。', '四卷只放三卷。' + erOrdH(fo.set, '卷'), `顺序：${fo.x.map(i => RN[i]).join('、')}。`], '电影开始了'); W.step('pia', '弹出银幕上的曲子', ['proj'], hl, ['放映室的小窗看得到音符，钢琴在放映厅左边。', '一个人在小窗念，一个人弹。弹错要从头来。', `照顺序弹：${so.map(i => W.grp.pia.nm[i]).join('、')}。`], '灯亮了');
        W.step('spot', '摆好四盏聚光灯', ['pia'], hl, ['灯光表在放映室，四盏灯在银幕前面。', '先找「看着」哪里的那一句，再推别的灯。', `${LN.map((n, i) => `${n}看${V[fa.x[i]]}`).join('，')}。`], '银幕升起来了'); W.step('rope', '升起布景', ['spot'], bk, ['布景图在放映室，绳子在后台。', '每条绳子会动几块布景。试一条，看它动了哪几块。', `拉 ${ezN(5).filter(i => (sw.s >> i) & 1).map(i => 'ABCDE'[i]).join('、')}，其他放下。`], '布景升起来了');
        W.step('out', '落幕，从后门出去', ['rope'], bk, ['幕绳有三条：后台两条，放映厅一条。', '要不同的人一起按住。', '三个人各站一条，数三二一一起按住 2 秒。'], '落幕了');
      },
    },
    tomb: {
      n: '沙下的神庙', sub: '古庙', star: 4, time: '约 18 分钟', best: '3–5 人', mins: 32,
      story: '沙暴过后，地上露出一道石门。你们走下去，沙子就把门口盖住了。', end: '屋顶打开，沙子像瀑布一样流下来，太阳照进来了。',
      art: '<svg viewBox="0 0 200 84" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="erA4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0a845"/><stop offset="1" stop-color="#7a3d16"/></linearGradient></defs><path fill="url(#erA4)" d="M0 0h200v84H0z"/><circle cx="150" cy="22" r="13" fill="#fff0c0"/><path fill="#c9772a" d="M0 58q50-18 100-4t100-6v36H0z"/><path fill="#5a3214" d="M58 84V34l10-10h64l10 10v50z"/><path fill="#8a5424" d="M64 84V38h12v46zM124 84V38h12v46zM58 30h84v7H58z"/><path fill="#1c0e06" d="M86 84V46h28v38z"/><path fill="#ffd77a" d="M93 32a7 5 0 0 1 14 0 7 5 0 0 1-14 0z"/><circle cx="100" cy="32" r="2.6" fill="#3a1c08"/></svg>',
      make(W, r) {
        const fr = W.zone('前殿', -4, 0, 4, 6, { H: 3.4 }), mn = W.zone('月亮室', -9, 0, -4, 6), rd = W.zone('石板路', -2.4, -8, 2.4, 0, { H: 3.2 }), sn = W.zone('太阳殿', -5, -15, 5, -8, { H: 3.8 }), tr = W.zone('王的墓室', 5, -15, 10, -8); W.st = [0, 3.6, 0];
        W.door('d0', fr, mn, -4, 3, 'z', 'st', { sec: 1, w: 1.3 }); W.door('d1', fr, rd, 0, 0, 'x', 'sc', { w: 1.4 }); W.door('d2', rd, sn, 0, -8, 'x', 'floor', { w: 1.4 }); W.door('d3', sn, tr, 5, -11.5, 'z', 'mr', { sec: 1, w: 1.4 });
        // 一、四座神像
        const N4 = ['鹰神', '狮神', '蛇神', '猫神'], V = ['大门', '太阳墙', '石门', '月亮墙'], fa = erFace(r, 4, 6), want = {}; ezN(4).forEach(i => { want['g' + i] = fa.x[i]; }); W.grp.st = { a: 'dir', want, ok: (w, g) => Object.keys(want).every(s => (g.p[s] || 0) === want[s]) };
        [[-1.9, -1.3], [1.9, -1.3], [-1.9, 1.3], [1.9, 1.3]].forEach(([x, z], i) => W.add('g' + i, 'dir', 'statue', fr, ['c', x, z, 0], { n: N4[i], grp: 'st', i, face: V, vb: '转一下' })); W.add('mu', 'note', 'mural', fr, ['s', 0], { n: '大门上的壁画', sk: 'stone', pg: [{ h: '四位神各自看着哪里' }, { ink: fa.set.map(c => ({ s: erFaceT(c, N4, V) })) }] }); W.chk.push(['神像', fa.all, x => fa.set.every(c => erFaceOk(c, x)), fa.x]); W.ev.st = { k: 'quake', t: '轰隆隆，月亮墙沉下去了', s: 'door' };
        // 二、星星箱
        const SN = ['金星', '银星', '红星'], nm = erNum(r, 3); W.add('sx', 'note', 'sheet', fr, ['n', -1.5], { n: '星图', sk: 'stone', pg: [{ h: '星星箱 = 三种星星各几颗' }, { ink: nm.set.map(c => ({ s: erNumT(c, SN, '颗') })) }] });
        const su = erSum(r, 5, 3), G5 = ezN(5).map(i => 'u' + i), GN = ['圆金块', '方金块', '长金块', '尖金块', '厚金块']; G5.forEach((i, k) => W.item(i, GN[k], 'gold', ['#ffd23f', '#ffb454', '#f5e08a', '#ffc9a0', '#e0b030'][k])); const ID = ['鹰', '狮', '蛇', '猫']; ID.forEach((n, i) => W.item('i' + i, n + '的金像', 'idol', ['#ffcf5a', '#ff9a4a', '#7fe0a3', '#b9a6ff'][i]));
        W.add('bx', 'code', 'chest', fr, ['n', -2.9], { n: '星星箱', code: nm.x, lab: SN, lo: 1, has: ['u4', 'i1'], top: '1 到 9，三个数字都不一样' }); W.chk.push(['星星箱', nm.all, x => nm.set.every(c => erNumOk(c, x)), nm.x]);
        W.add('j0', 'box', 'jar', fr, ['n', 2.9], { n: '石门边的陶罐', vb: '伸手进去', has: ['u0'] }); W.add('j1', 'box', 'jar', fr, ['s', -3.3], { n: '大门边的陶罐', vb: '伸手进去', has: ['u1'] });
        // 三、天秤
        W.add('mc', 'box', 'chest', mn, ['s', 0.4], { n: '月亮箱', has: ['u2', 'u3'] }); W.add('j2', 'box', 'jar', mn, ['w', 2.2], { n: '墙角的陶罐', vb: '伸手进去', has: ['i0'] });
        W.add('wt', 'note', 'sheet', mn, ['w', -0.4], { n: '重量表', sk: 'stone', pg: [{ h: '每一块金子多重' }, { ink: r.sh(ezN(5)).map(i => ({ no: GN[i], s: su.w[i] + ' 两' })) }] });
        W.add('sc', 'slot', 'scale', fr, ['e', 0], { n: '天秤', ns: 3, sn: ['第一块', '第二块', '第三块'], acc: G5, so: su.x.map(i => G5[i]), ok: s => s.reduce((a, i) => a + su.w[G5.indexOf(i)], 0) === su.t, top: `另一边放着 ${su.t} 两。放三块金子，要刚好一样重`, no: '天秤歪了，不一样重' }); W.chk.push(['天秤', su.all, x => x.reduce((a, i) => a + su.w[i], 0) === su.t, su.x]);
        // 四、会塌的石板路
        const tf = erTrap(r, 6, 7, 4, 4); W.add('sf', 'note', 'mural', mn, ['n', 0], { n: '月亮室的壁画', sk: 'stone', w: 2.2, pg: [{ h: '踩得住的石头，刻着这四个' }, { ink: tf.S.map(s => ({ g: s })), lay: 'g' }] });
        W.add('floor', 'walk', 'tfl', rd, ['c', 0, 2.75, 0], { n: '会塌的石板', gr: tf, fx: 0, fz: -4, ts: 0.8, bx: 0, bz: -0.55, look: -0.5, fh: 1.2, tip: '只有四种石头踩得住。月亮室的壁画讲是哪四种。叫人看着念给你，一格一格走过去。', no: '石头塌了！退回来', okt: '石板全部升起来了，可以放心走' });
        W.chk.push(['石板路', [1], () => { const ok = i => tf.S.includes(tf.gr[i]), s = new Set(), q = []; for (let x = 0; x < tf.w; x++) { const i = (tf.h - 1) * tf.w + x; if (ok(i)) { s.add(i); q.push(i); } } while (q.length) for (const b of erNb(tf.w, tf.h, q.shift())) if (ok(b) && !s.has(b)) { s.add(b); q.push(b); } return [...s].some(i => i < tf.w) && tf.path.every(ok); }, 1]);
        // 五、四样乐器
        const IN = ['铜锣', '皮鼓', '石片', '大钟'], go = erOrd(r, 4, 4, 3, 6); W.grp.gong = { a: 'seq', sol: go.x, nm: IN }; [['n', 1.1], ['w', 0], ['s', 2.2], ['s', -2.2]].forEach((pl, i) => W.add('q' + i, 'bell', 'gong', sn, pl, { n: IN[i], grp: 'gong', i, vb: '敲' }));
        W.add('gn', 'note', 'sheet', rd, ['e', 3.3], { n: '石板路的刻字', sk: 'stone', pg: [{ h: '敲的先后' }, { ink: go.set.map(c => ({ s: erOrdT(c, IN, ['前面', ['第一下', '第二下', '第三下', '最后一下']]) })) }] }); W.chk.push(['乐器', go.all, x => go.set.every(c => erOrdOk(c, x)), go.x]);
        W.ev.gong = { k: 'dark', t: '火把全灭了。一道光从屋顶照下来', s: 'trap' }; W.dark = { z: [sn], on: 'gong', off: 'mr' };
        // 六、把光引到圆盘
        const cr = erCrys(r), dg = r.sh(ezN(EZ_GL.length)).slice(0, 10), wc = {}; ezN(5).forEach(i => { wc['y' + i] = cr.x[i]; }); W.grp.mr = { a: 'dir', lk: 'gong', want: wc, cr, dg, ps: ezN(5).map(i => 'y' + i), map: erBeamMap, lkm: '没有光，转了也没有用', ok: (w, g) => { const B = erBeam(cr.s, ezN(5).map(i => g.p['y' + i] || 0)); return B.L.length === 5 && B.e === cr.e; } };
        ER_CR.at.forEach(([x, z], i) => W.add('y' + i, 'dir', 'crys', sn, ['c', ER_CR.X[x], ER_CR.Z[z], 0], { n: `水晶柱 ${i + 1}`, grp: 'mr', i, face: ['往大门', '往右', '往里面', '往左'], vb: '转一下', map: 1 }));
        W.add('tg', 'note', 'sheet', mn, ['e', -1.9], { n: '月亮室浮出的字', hid: 'gong', wall: 1, pg: [{ h: '五根都要亮，最后照到这个圆盘' }, { ink: [{ g: dg[ER_DSC.indexOf(cr.e)] }] }] }); W.chk.push(['水晶柱', cr.all, x => { const B = erBeam(cr.s, x); return B.L.length === 5 && B.e === cr.e; }, cr.x]);
        W.ev.mr = { k: 'light', t: '圆盘亮了，旁边的墙慢慢沉下去', s: 'door' }; W.add('sb', 'box', 'chest', sn, ['e', 2.9], { n: '太阳箱', has: ['i2'] });
        // 七、三个手印
        W.grp.hand = { a: 'hold', k: 3, lk: 'mr', ps: ['h0', 'h1', 'h2'], lkm: '石头是冷的，没有反应', okt: '石棺开了' }; W.add('h0', 'hold', 'hand', tr, ['n', -1.5], { n: '墓室里面的手印', grp: 'hand' }); W.add('h1', 'hold', 'hand', tr, ['s', 1.5], { n: '墓室门边的手印', grp: 'hand' }); W.add('h2', 'hold', 'hand', sn, ['w', 3], { n: '太阳殿的手印', grp: 'hand' }); W.ev.hand = { k: 'quake', t: '石棺的盖子自己推开了', s: 'door' };
        const al = erOrd(r, 4, 3, 3, 5); W.add('ln', 'note', 'coffin', tr, ['c', -0.2, 0.2, 0], { n: '石棺', sk: 'stone', lk: 'hand', lkm: '盖子推不动。墙上有三个手印', pg: [{ h: '四个金像只放三个' }, { ink: al.set.map(c => ({ s: erOrdT(c, ID.map(n => n + '像'), ['左边', ['左边', '中间', '右边']]) })) }] });
        W.add('ib', 'box', 'chest', tr, ['n', 1.3], { n: '墓室的箱子', has: ['i3'] }); W.add('altar', 'slot', 'altar', tr, ['e', 0], { n: '祭坛', ns: 3, sn: ['左', '中', '右'], acc: ['i0', 'i1', 'i2', 'i3'], sol3: al.x, lk: 'hand', lkm: '祭坛上盖着石板', ok: s => s.join() === al.x.map(i => 'i' + i).join(), no: '祭坛：石头响了一下，放得不对' }); W.chk.push(['祭坛', al.all, x => al.set.every(c => erOrdOk(c, x)), al.x]); W.win = 'altar';
        W.cl = { st: ['mu'], bx: ['sx'], sc: ['wt'], floor: ['sf'], gong: ['gn'], mr: ['tg'], altar: ['ln'] };
        W.step('st', '让神像看对方向', [], fr, ['壁画在大门上面，四座神像在前殿中间。', '先找「看着」哪里的那一句，再推别的神像。', `${N4.map((n, i) => `${n}看${V[fa.x[i]]}`).join('，')}。`], '月亮墙沉下去了'); W.step('bx', '打开星星箱', [], fr, ['星图刻在星星箱旁边。', erNumH(nm.set, '颗'), `金 ${nm.x[0]}、银 ${nm.x[1]}、红 ${nm.x[2]}。`], '星星箱开了');
        W.step('sc', '让天秤平衡', ['st'], fr, ['重量表在月亮室。金子在两个陶罐、星星箱、月亮箱。', `三块加起来要刚好 ${su.t} 两。每个人念自己看到的重量。`, `放 ${su.x.map(i => GN[i]).join('、')}。`], '石门开了'); W.step('floor', '走过会塌的石板', ['sc'], rd, ['月亮室的壁画讲哪四种石头踩得住。', '一个人走，别人看着符号告诉他下一步。塌了只是退回来。', '从最下面一排走进去，只踩亮着的这几块：'], '走过去了', { hm: 'floor' });
        W.step('gong', '照顺序敲乐器', ['floor'], sn, ['刻字在石板路入口的墙上，四样乐器在太阳殿。', '先找出谁在最前面或最后面。', `照顺序敲：${go.x.map(i => IN[i]).join('、')}。`], '屋顶开了一个洞'); W.step('mr', '把光引到对的圆盘', ['gong'], sn, ['月亮室的墙上浮出一个符号，墙上有同样的圆盘。', '五根柱子都要亮。从照到光的那一根开始，想它下一个照去哪里。', `${cr.x.map((d, i) => `${i + 1} 号${W.P.y0.face[d]}`).join('，')}。`], '圆盘亮了');
        W.step('hand', '打开石棺', ['mr'], tr, ['三个手印：墓室两个，太阳殿一个。', '要不同的人一起按住。', '三个人各按一个手印，数三二一一起按住 2 秒。'], '石棺开了'); W.step('altar', '把金像放上祭坛', ['hand'], tr, ['石棺里面有字。金像在陶罐、星星箱、太阳箱和墓室的箱子。', '四个只放三个。' + erOrdH(al.set, '个'), `左到右：${al.x.map(i => ID[i]).join('、')}。`], '屋顶打开了');
      },
    },
    lab: {
      n: '博士的地下室', sub: '疯狂科学家', star: 5, time: '约 20 分钟', best: '4–6 人', mins: 36,
      story: '博士请你们来喝茶，自己却不见了。茶还是热的，书架后面有机器的声音。', end: '一阵白光。你们站在大门外面，茶杯还在手上，时间是十分钟以前。',
      art: '<svg viewBox="0 0 200 84" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="erA5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1440"/><stop offset="1" stop-color="#080614"/></linearGradient></defs><path fill="url(#erA5)" d="M0 0h200v84H0z"/><path fill="#7cff6b" opacity=".16" d="M70 84l14-60h32l14 60z"/><path fill="#c9f7ff" opacity=".3" d="M90 16h20v20l20 34q3 8-6 8H76q-9 0-6-8l20-34z"/><path fill="#7cff6b" d="M82 54h36l10 17q2 6-4 6H76q-6 0-4-6z"/><g fill="#d8ffd0"><circle cx="92" cy="62" r="3"/><circle cx="106" cy="67" r="4"/><circle cx="100" cy="48" r="2"/><circle cx="103" cy="40" r="1.5"/></g><path fill="#4a4080" d="M30 84V30h8v54zM162 84V30h8v54z"/><circle cx="34" cy="26" r="8" fill="#9a8cff"/><circle cx="166" cy="26" r="8" fill="#9a8cff"/><path d="M42 24l14 6-8 4 16 8M158 24l-14 6 8 4-16 8" stroke="#d8ccff" stroke-width="2" fill="none"/></svg>',
      make(W, r) {
        const st = W.zone('书房', -4, 0, 4, 6), lb = W.zone('实验室', -5, -7, 5, 0, { H: 3.3 }), cd = W.zone('冷藏室', 5, -7, 10, 0), tw = W.zone('时光机房', -5, -13, 5, -7, { H: 3.8 }); W.st = [0, 4, 0];
        W.door('d0', st, lb, 0, 0, 'x', 'shelf', { sec: 1, w: 1.3 }); W.door('d1', lb, cd, 5, -3.5, 'z', 'cold', { w: 1.3 }); W.door('d2', lb, tw, 0, -7, 'x', 'gate', { w: 1.3 });
        // 一、书架：四本书照颜色推进去
        const CN = ['红书', '蓝书', '黄书', '绿书', '白书'], bo = erOrd(r, 5, 4, 4, 6); W.add('di', 'note', 'board', st, ['s', 0], { n: '博士的日记', pg: [{ h: '五本书只推四本，推的先后是…' }, { ink: bo.set.map(c => ({ s: erOrdT(c, CN, ['前面', ['第一', '第二', '第三', '最后']]) })) }] }); W.add('shelf', 'code', 'shelf', st, ['n', 0], { n: '书架', code: bo.x, set: 'col', opt: [0, 1, 2, 3, 4], go: '推进去', gone: 'shelf', lab: ['第一', '第二', '第三', '最后'] }); W.chk.push(['书架', bo.all, x => bo.set.every(c => erOrdOk(c, x)), bo.x]); W.ev.shelf = { k: 'quake', t: '书架沉下去，后面是一间实验室', s: 'door' };
        // 二、书桌
        const PN = ['茶杯', '眼镜', '钢笔'], nm = erNum(r, 3), F4 = ['f0', 'f1', 'f2', 'f3'], FN = ['红药水', '蓝药水', '黄药水', '绿药水']; FN.forEach((n, i) => W.item(F4[i], n, 'flask', ER_COL[i][1])); W.item('cp', '机器人芯片', 'card', '#8fffd0');
        W.add('dn', 'note', 'sheet', st, ['e', -2], { n: '博士的清单', pg: [{ h: '书桌密码 = 三样东西各几个' }, { ink: nm.set.map(c => ({ s: erNumT(c, PN, '个') })) }] }); W.add('desk', 'code', 'desk', st, ['e', 0.2], { n: '博士的书桌', code: nm.x, lab: PN, lo: 1, has: ['f0'], top: '1 到 9，三个数字都不一样' }); W.chk.push(['书桌', nm.all, x => nm.set.every(c => erNumOk(c, x)), nm.x]); W.add('gb', 'box', 'chest', st, ['s', -3], { n: '旅行箱', has: ['f1'] }); W.deco('fire', st, ['w', 0]);
        // 三、发电机：六个开关六盏灯
        const sw = erSwG(r, 6, 6); W.add('ci', 'note', 'sheet', st, ['w', -2], { n: '电路图', pg: [{ h: '发电机的灯要这样' }, { ink: ezN(6).map(i => ({ no: `灯 ${i + 1}`, s: (sw.t >> i) & 1 ? '亮' : '暗' })), lay: 'g' }] }); W.add('gen', 'sw', 'console', lb, ['w', 0], { n: '发电机', sw, nl: 6 }); W.chk.push(['发电机', ezN(64), x => erXor(sw.m, x) === sw.t, sw.s]);
        // 四、调药水
        const ch = erOrd(r, 4, 3, 3, 5); W.add('cb', 'note', 'board', lb, ['s', -2.7], { n: '实验室黑板', pg: [{ h: '解冻药：四瓶只倒三瓶' }, { ink: ch.set.map(c => ({ s: erOrdT(c, FN, ['前面', ['第一', '第二', '最后']]) })) }] }); W.add('lc', 'box', 'cab2', lb, ['n', -3.3], { n: '左边的药柜', vb: '拉开', has: ['f2'] }); W.add('rc', 'box', 'cart', lb, ['e', -2.4], { n: '小推车', vb: '翻一翻', has: ['f3'] });
        W.add('chem', 'slot', 'chem', lb, ['c', 0.2, 0.3, 0], { n: '实验桌', ns: 3, sn: ['第一瓶', '第二瓶', '最后一瓶'], acc: F4, sol3: ch.x, ok: s => s.join() === ch.x.map(i => F4[i]).join(), no: '砰！冒黑烟了，顺序不对' }); W.chk.push(['药水', ch.all, x => ch.set.every(c => erOrdOk(c, x)), ch.x]); W.ev.chem = { k: 'light', t: '药水发光了，冷藏室门上的冰化掉了', s: 'hiss' };
        // 五、冷藏室的门
        W.grp.cold = { a: 'hold', k: 2, lk: ['gen', 'chem'], ps: ['w0', 'w1'], lkm: '要先有电，门上的冰也要化掉', okt: '冷藏室开了' }; W.add('w0', 'hold', 'wheel', lb, ['e', 1.5], { n: '门边的转盘', grp: 'cold' }); W.add('w1', 'hold', 'wheel', lb, ['w', 2.2], { n: '对面的转盘', grp: 'cold' });
        const cl = erCell(r); W.add('sl', 'note', 'sheet', lb, ['n', -1.6], { n: '标本清单', pg: [{ h: '芯片冰在哪一格' }, { ink: cl.set.map(c => ({ s: erCellT(c) })) }] }); W.add('spec', 'pick', 'drawers', cd, ['n', 0], { n: '标本柜', np: 9, pn: ['上左', '上中', '上右', '中左', '中间', '中右', '下左', '下中', '下右'], hit: cl.x, has: ['cp'], no: '标本柜：里面有一只眼睛在看你！开错了' }); W.chk.push(['标本柜', cl.all, x => cl.set.every(c => erCellOk(c, x)), cl.x]);
        // 六、机器人醒来，无线电在实验室，喇叭在书房
        W.add('rb', 'box', 'robot', lb, ['s', 2.1], { n: '机器人', key: 'cp', vb: '装上芯片', lkm2: '胸口少了一块芯片' }); W.ev.rb = { k: 'light', t: '机器人睁开眼睛：「无线电…开了…」', s: 'bolts' }; const gc = [r.n(10), r.n(10), r.n(10), r.n(10), r.n(10)];
        W.add('an', 'tune', 'radio', lb, ['s', 3.9], { n: '无线电', hi: 40, fq: 6 + r.n(30), lk: 'rb', lkm: '机器人还没醒，无线电没有声音', fm: v => `${(88 + v * 0.5).toFixed(1)}`, tip: '声音在书房的收音机。叫那边的人讲近了还是远了', tip1: '转几下，再去书房听收音机', okt: '听得清楚了。去书房听收音机讲什么' }); W.add('sp', 'spk', 'radio', st, ['s', 2.9], { n: '收音机', of: 'an', lk: 'rb', lkm: '只有杂音', tip: '格子越多越近。告诉实验室的人往哪边转', pg: [{ h: '博士的声音：机房密码…' }, { ink: gc.map((d, k) => ({ no: `第 ${k + 1} 位`, s: String(d) })), lay: 'g' }] }); W.chk.push(['无线电', ezN(41), x => x === W.P.an.fq, W.P.an.fq]);
        W.add('gate', 'code', 'pad', lb, ['n', 1.05], { n: '机房的门', code: gc, lk: 'an', lkm: '还不知道密码', go: '开门' }); W.chk.push(['机房', [gc], x => x.join() === gc.join(), gc]); W.ev.gate = { k: 'dark', t: '啪！保险丝烧了，只剩机器在闪', s: 'trap' }; W.dark = { z: [lb, tw], on: 'gate', off: 'boot' };
        // 七、时光机的灯在机房，按钮在实验室
        const sq = []; while (sq.length < 6) { const k = r.n(4); if (k !== sq[sq.length - 1]) sq.push(k); } W.grp.boot = { a: 'seq', sol: sq, lk: 'gate', nm: ['日', '月', '星', '风'], lkm: '按了没有反应' }; W.add('tl', 'blink', 'lamps', tw, ['n', -2.6], { n: '时光机的灯', grp: 'boot', tip: '照亮的顺序，叫实验室的人按墙上的按钮' }); ezN(4).forEach(i => W.add('b' + i, 'bell', 'bell', lb, ['n', 2 + i * 0.7], { n: `按钮「${W.grp.boot.nm[i]}」`, grp: 'boot', i })); W.chk.push(['时光机', [sq], x => x.join() === sq.join(), sq]); W.ev.boot = { k: 'rise', t: '时光机转起来了！整个房子都在震', s: 'door' };
        // 八、四支拉杆一起拉
        W.grp.out = { a: 'hold', k: 4, lk: 'boot', ps: ['v0', 'v1', 'v2', 'v3'], lkm: '时光机还没开', okt: '出发' }; [[tw, ['w', 0], '机房左边的拉杆'], [tw, ['e', 0], '机房右边的拉杆'], [cd, ['e', 0], '冷藏室的拉杆'], [lb, ['w', -2.3], '实验室的拉杆']].forEach(([z, pl, n], i) => W.add('v' + i, 'hold', 'lever', z, pl, { n, grp: 'out' })); W.deco('coil', tw, ['c', 0, -0.4, 0]); W.deco('tank', cd, ['s', 1.4]); W.deco('tank', cd, ['s', -0.2]); W.win = 'out';
        W.cl = { shelf: ['di'], desk: ['dn'], gen: ['ci'], chem: ['cb'], spec: ['sl'], an: ['sp'], gate: ['sp'], boot: ['tl'] };
        W.step('shelf', '推开书架', [], st, ['博士的日记在后面的墙上。', '五本书只用四本。' + erOrdH(bo.set, '本'), `照顺序：${bo.x.map(i => CN[i]).join('、')}。`], '书架沉下去了'); W.step('desk', '打开博士的书桌', [], st, ['清单贴在书桌旁边。', erNumH(nm.set, '个'), `茶杯 ${nm.x[0]}、眼镜 ${nm.x[1]}、钢笔 ${nm.x[2]}。`], '书桌开了');
        W.step('gen', '启动发电机', ['shelf'], lb, ['电路图在书房，开关在实验室。', '每个开关会动几盏灯。试一个，看它动了哪几盏。', `打开 ${ezN(6).filter(i => (sw.s >> i) & 1).map(i => 'ABCDEF'[i]).join('、')}，其他关掉。`], '有电了'); W.step('chem', '调出解冻药', ['shelf'], lb, ['黑板在实验室。药水在书桌、旅行箱、药柜和小推车。', '四瓶只倒三瓶。' + erOrdH(ch.set, '瓶'), `先后：${ch.x.map(i => FN[i]).join('、')}。`], '药水调好了');
        W.step('cold', '打开冷藏室', ['gen', 'chem'], lb, ['实验室左右两边各有一个转盘。', '两个人各按住一个，一起按。', '一个人在冷藏室门边，一个人在对面，一起按住 2 秒。'], '冷藏室开了'); W.step('spec', '找出芯片', ['cold'], cd, ['标本清单在实验室，标本柜在冷藏室。', '把不可能的格子一格一格划掉，剩下一格。', `在「${W.P.spec.pn[cl.x]}」那一格。`], '找到芯片了');
        W.step('an', '叫醒机器人，收到声音', ['spec'], lb, ['芯片装进机器人。然后转实验室的无线电，书房的收音机会有声音。', '一个人转，一个人听。声音变大就继续同一边，变小就往回。', `转到 ${W.P.an.fm(W.P.an.fq)}。`], '听到博士的声音了'); W.step('gate', '打开机房', ['an'], lb, ['书房的收音机在讲密码。', '每个人念自己听到的那一位，一共五位。', `密码是 ${erJ(gc)}。`], '机房开了');
        W.step('boot', '启动时光机', ['gate'], tw, ['机房墙上的灯在闪，按钮在实验室。', '一个人念灯，一个人按。按错要从头来。', `照顺序按：${sq.map(i => W.grp.boot.nm[i]).join('、')}。`], '时光机动了'); W.step('out', '回到十分钟以前', ['boot'], tw, ['拉杆有四支：机房两支，冷藏室一支，实验室一支。', '四个不同的人一起按住。人不够四个，有几个人就按几支。', '大家各站一支，数三二一一起按住 2 秒。'], '出发');
      },
    },
  });
  // ───────── 第一关：末班列车（一节一节往前走，最后把车停下来） ─────────
  Object.assign(ER_SZ, { tseat: [0.95, 0.6, 1.1, 0.6, 1], dtab: [1, 0.7, 0.78, 0.8, 1], trunk: [0.8, 0.45, 0.62, 0.5, 1], lug: [1.5, 0.6, 1.1, 0.6, 1], boil: [0.7, 0.9, 1.5, 0.9, 1] });
  ER_TH.train = {
    n: '末班列车', sub: '没有司机的火车', star: 1, time: '约 10 分钟', best: '2–5 人', mins: 20,
    story: '你们在末班车上睡着了。醒来的时候，整列车只剩你们。没有司机，车越开越快。', end: '火车慢慢停下来。窗外是一个小小的车站，天刚刚亮。',
    art: '<svg viewBox="0 0 200 84" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="erA0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2450"/><stop offset=".7" stop-color="#4a3a6e"/><stop offset="1" stop-color="#1a1528"/></linearGradient></defs><path fill="url(#erA0)" d="M0 0h200v84H0z"/><circle cx="164" cy="18" r="9" fill="#fff0c9"/><path fill="#141a36" d="M0 52q22-18 46-6t50-8 46 6 58-8v48H0z"/><g fill="#fff" opacity=".7"><circle cx="20" cy="12" r="1"/><circle cx="58" cy="20" r="1.2"/><circle cx="96" cy="9" r="1"/><circle cx="130" cy="24" r="1"/></g><path fill="#8c2f38" d="M8 40h66v26H8zM78 40h58v26H78z"/><path fill="#b9414a" d="M140 40h30q16 2 20 26h-50z"/><path fill="#ffd98a" d="M14 45h11v9H14zM30 45h11v9H30zM46 45h11v9H46zM62 45h7v9h-7zM84 45h11v9H84zM100 45h11v9h-11zM116 45h11v9h-11zM156 45h14q7 1 10 9h-24z"/><path fill="#e9c46a" d="M8 58h182v2H8z"/><g fill="#0d0f1c"><circle cx="20" cy="67" r="5"/><circle cx="62" cy="67" r="5"/><circle cx="90" cy="67" r="5"/><circle cx="124" cy="67" r="5"/><circle cx="152" cy="67" r="5"/><circle cx="176" cy="67" r="5"/></g><path fill="#9aa3b8" d="M0 72h200v2H0z"/><path fill="#ffe9a8" opacity=".35" d="M190 58l10-5v18z"/></svg>',
    make(W, r) {
      const o = { H: 2.6 }, pa = W.zone('客车', -4.5, -1.8, 4.5, 1.8, o), di = W.zone('餐车', 4.5, -1.8, 11.5, 1.8, o), bg = W.zone('行李车', -11.5, -1.8, -4.5, 1.8, o), cb = W.zone('驾驶室', 11.5, -1.8, 15.5, 1.8, o); W.st = [0, 0, 0];
      const dw = { w: 1.1, h: 2 }; W.door('d0', pa, di, 4.5, 0, 'z', 'dine', dw); W.door('d1', pa, bg, -4.5, 0, 'z', 'bagd', dw); W.door('d2', di, cb, 11.5, 0, 'z', 'cab', dw);
      [[-3.2, -1], [-1.6, -1], [0.2, 1], [1.8, 1], [3.4, 1]].forEach(([x, s]) => W.deco('tseat', pa, ['c', x, s * 1.3, 1])); [[-2.6, -1], [-0.9, -1], [-2.6, 1], [-0.9, 1]].forEach(([x, s]) => W.deco('dtab', di, [s < 0 ? 'n' : 's', x])); W.deco('lug', bg, ['n', -2.4]); W.deco('lug', bg, ['s', 2.3]); W.deco('boil', cb, ['e', -1.2]);
      // 一、餐车的门：每个人看得到几个字，念出来就开。这一题是教大家怎样玩
      const dc = [r.n(10), r.n(10), r.n(10), r.n(10)]; W.add('bd', 'note', 'board', pa, ['n', 1.4], { n: '车厢的黑板', pg: [{ h: '餐车的门' }, { ink: dc.map((d, k) => ({ no: `第 ${k + 1} 位`, s: String(d) })), lay: 'g' }] });
      W.add('dine', 'code', 'pad', pa, ['e', 1.02], { n: '餐车的门锁', code: dc, go: '开门' }); W.chk.push(['餐车的门', [dc], x => x.join() === dc.join(), dc]);
      // 二、行李里的三张碎纸 → 车长的柜子 → 钥匙 → 行李车
      const gl = r.sh(ezN(EZ_GL.length)).slice(0, 6), g3 = [r.n(6), r.n(6), r.n(6)]; W.item('bk', '行李车钥匙', 'key', '#ffcf5a'); W.item('ck', '刹车手柄', 'crank', '#ff8a5a');
      [['bag', ['n', -2.4], '座位中间的背包'], ['trunk', ['n', -0.3], '红色行李箱'], ['trunk', ['s', -3.6], '蓝色行李箱']].forEach(([m, pl, n], i) => W.add('sc' + i, 'box', m, pa, pl, { n, vb: m === 'bag' ? '翻一翻' : '打开', cc: i === 1 ? 0x9a3038 : 0x2f5f8a, pg: [{ h: '碎纸' }, { row: [{ no: `车长的柜子 第 ${i + 1} 格`, g: gl[g3[i]] }] }] }));
      const tc = g3.map(i => gl[i]); W.add('tl', 'code', 'locker', pa, ['n', 3.6], { n: '车长的柜子', code: tc, set: 'gl', opt: gl, has: ['bk'], go: '打开' }); W.chk.push(['车长的柜子', [tc], x => x.join() === tc.join(), tc]);
      W.add('bagd', 'box', 'elev', pa, ['w', -1.02], { n: '行李车的锁', key: 'bk', vb: '开锁', lkm2: '要行李车的钥匙。钥匙在车长的柜子里' });
      // 三、餐车的柜子：价钱贴在客车
      const MN = ['咖啡', '面包', '鸡蛋'], nm = erNum(r, 3); W.add('mn', 'note', 'sheet', pa, ['s', -2.4], { n: '餐车的单子', pg: [{ h: '餐车柜子 = 各卖了几份' }, { ink: nm.set.map(c => ({ s: erNumT(c, MN, '份') })) }] });
      W.add('dc', 'code', 'cab', di, ['n', 1.7], { n: '餐车的柜子', code: nm.x, lab: MN, lo: 1, has: ['ck'], top: '1 到 9，三个数字都不一样' }); W.chk.push(['餐车的柜子', nm.all, x => nm.set.every(c => erNumOk(c, x)), nm.x]);
      W.ev.dc = { k: 'dark', t: '火车冲进山洞，灯全灭了！', s: 'trap' }; W.dark = { z: [pa, di, bg], on: 'dc', off: 'bell' };
      // 四、行李车的灯在闪，铃在餐车的桌子旁边
      const sq = []; while (sq.length < 5) { const k = r.n(4); if (k !== sq[sq.length - 1]) sq.push(k); } W.grp.bell = { a: 'seq', sol: sq, lk: 'dc', nm: ['1 号', '2 号', '3 号', '4 号'], lkm: '按了没有反应。先打开餐车的柜子' };
      W.add('lp', 'blink', 'lamps', bg, ['n', 0.3], { n: '叫人的灯', grp: 'bell', lk: 'dc', lkm: '灯没有亮。先打开餐车的柜子', tip: '照亮的顺序，叫餐车的人按桌边的铃' }); [['n', -1.75], ['n', 0.1], ['s', -1.75], ['s', 0.1]].forEach((pl, i) => W.add('be' + i, 'bell', 'bell', di, pl, { n: `${i + 1} 号桌的铃`, grp: 'bell', i, vb: '按铃' })); W.chk.push(['桌边的铃', [sq], x => x.join() === sq.join(), sq]);
      W.ev.bell = { k: 'light', t: '出了山洞！灯亮了，车头和车尾各有一支把手在闪', s: 'bolts' };
      // 五、车头车尾一起拉，驾驶室才开
      W.grp.cab = { a: 'hold', k: 2, lk: 'bell', ps: ['g0', 'g1'], lkm: '卡住了。先把灯弄亮', okt: '驾驶室开了' }; W.add('g0', 'hold', 'lever', di, ['e', 1.15], { n: '餐车的把手', grp: 'cab' }); W.add('g1', 'hold', 'lever', bg, ['w', 0], { n: '行李车的把手', grp: 'cab' });
      // 六、放掉蒸汽：要多少写在餐车
      const va = erValG(r, 3); W.add('tg', 'note', 'sheet', di, ['s', 1.5], { n: '车长的笔记', pg: [{ h: '停车以前，三个表要这样' }, { ink: va.t.map((v, i) => ({ no: ['左表', '中表', '右表'][i], s: String(v) })) }] });
      W.add('gear', 'valve', 'gauge', cb, ['n', -0.4], { n: '蒸汽阀门', val: va, hi: 3, gn: ['左表', '中表', '右表'], vn: ['红阀', '黄阀', '蓝阀'] }); W.chk.push(['蒸汽阀门', va.all, x => erGau(va.A, x).join() === va.t.join(), va.x]); W.ev.gear = { k: 'burst', t: '嘶——！白烟喷出来，车慢了一点', s: 'hiss' };
      // 七、装上手柄，三节车的手刹一起拉
      W.add('br', 'box', 'wheel', cb, ['e', 0.1], { n: '刹车', key: 'ck', lk: 'gear', lkm: '压力太高，装不上去。先弄阀门', vb: '装上手柄', lkm2: '少了一支手柄。在餐车的柜子里' });
      W.grp.out = { a: 'hold', k: 3, lk: 'br', ps: ['o0', 'o1', 'o2'], lkm: '刹车还没有装好', okt: '火车停下来了' }; W.add('o0', 'hold', 'lever', cb, ['s', 0.4], { n: '驾驶室的手刹', grp: 'out' }); W.add('o1', 'hold', 'lever', pa, ['s', -1.2], { n: '客车的手刹', grp: 'out' }); W.add('o2', 'hold', 'lever', bg, ['s', -1.6], { n: '行李车的手刹', grp: 'out' }); W.win = 'out';
      W.cl = { dine: ['bd'], tl: ['sc0', 'sc1', 'sc2'], dc: ['mn'], bell: ['lp'], gear: ['tg'] };
      W.step('dine', '打开餐车的门', [], pa, ['密码写在车厢的黑板上。', '每个人只看得到几个字。把你看到的念出来。', `密码是 ${erJ(dc)}。`], '餐车的门开了'); W.step('tl', '打开车长的柜子', [], pa, ['客车里有一个背包和两个行李箱，都打开看看。', '每张碎纸讲一格的符号，照第 1、2、3 格转。', '由左到右转成这三个：'], '柜子开了', { hg: tc });
      W.step('bagd', '打开行李车', ['tl'], pa, ['钥匙在车长的柜子里，锁在行李车门边。', '拿钥匙的人去开锁。', '拿着行李车钥匙，按门边的锁。'], '行李车开了'); W.step('dc', '打开餐车的柜子', ['dine'], di, ['单子贴在客车，柜子在餐车。', erNumH(nm.set, '份'), `咖啡 ${nm.x[0]}、面包 ${nm.x[1]}、鸡蛋 ${nm.x[2]}。`], '柜子开了');
      W.step('bell', '把灯弄亮', ['dc', 'bagd'], di, ['行李车的灯在闪，铃在餐车的桌子旁边。', '一个人在行李车念号码，一个人在餐车按。按错要从头来。', `照顺序按：${sq.map(i => i + 1).join('、')} 号。`], '灯亮了'); W.step('cab', '打开驾驶室', ['bell'], di, ['餐车和行李车各有一支把手，在最前面和最后面。', '两个人各按住一支，一起按。', '一个人在餐车，一个人在行李车，数三二一一起按住 2 秒。'], '驾驶室开了');
      W.step('gear', '放掉蒸汽', ['cab'], cb, ['阀门在驾驶室，要多少写在餐车的笔记。', '一个阀门会推动好几个表。一次只动一格，看哪几个表在动。', `红 ${va.x[0]} 格、黄 ${va.x[1]} 格、蓝 ${va.x[2]} 格。`], '蒸汽放掉了'); W.step('br', '装上刹车手柄', ['gear'], cb, ['手柄在餐车的柜子里，刹车在驾驶室最前面。', '拿着手柄的人去装。', '拿着刹车手柄，按驾驶室的刹车。'], '刹车装好了');
      W.step('out', '把火车停下来', ['br'], cb, ['手刹有三支：驾驶室、客车、行李车。', '要不同的人一起按住。', '三个人各站一支，数三二一一起按住 2 秒。'], '火车停了');
    },
  };
  ER_L.splice(0, 9, 'train', ...Object.keys(ER_TH).filter(k => k !== 'train')); // 选的时候由浅到深
