  // ═════════ 🔐 密室逃脱 · 每个主题的内容（地方、东西、谜题、目标、提示）。规则在 g_esc4.js，3D 样子在 g_esc5.js ═════════
  // 加一个主题：ER_TH 多一格。make(W, r) 里面用 W.zone / W.door / W.item / W.add / W.step 搭，最后 W.win = 哪个开了就赢。
  // 每一题都要 W.chk.push([名字, 全部可能的答案, 线索对不对得上, 真的答案])：test/t_esc4_sol.js 一个一个试，一定要刚好一个。
  Object.assign(ER_SZ, { optab: [0.8, 2, 0.95, 1, 1], chair: [0.6, 0.7, 0.95, 0.5, 1], helm: [0.9, 0.6, 1.25, 1.1, 1], motor: [3, 1.1, 1.35, 1, 1], torp: [0.5, 3, 0.5, 0.4, 1], bunk: [0.8, 1.9, 1.7, 1, 1], lift: [1.3, 0.1, 2.2, 1.2, 0] });
  const ER_TH = {
    hosp: {
      n: '七号病房', sub: '旧医院', star: 2, time: '约 12 分钟', best: '2–5 人', mins: 22,
      story: '你们在七号病房醒来。门锁着，走廊没有声音，墙上写满了看不清楚的字。', end: '电梯门打开，外面是早上的停车场。七号病房的灯，在你们身后熄了。',
      art: '<svg viewBox="0 0 200 84" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="erA1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16302f"/><stop offset="1" stop-color="#0a1414"/></linearGradient></defs><path fill="url(#erA1)" d="M0 0h200v84H0z"/><path fill="#1f4340" d="M0 50h200v34H0z"/><path fill="#d8efe6" opacity=".16" d="M70 0h60l26 84H44z"/><path fill="#7fd6c0" d="M86 16h28v44H86z"/><path fill="#103330" d="M89 19h22v41H89z"/><path fill="#ff5a4a" d="M97 27h6v5h5v6h-5v5h-6v-5h-5v-6h5z"/><path fill="#cfe5dc" d="M14 52h44v6H14zM14 58h4v12h-4zM54 58h4v12h-4zM14 44h12v8H14z"/><path fill="#cfe5dc" d="M144 52h44v6h-44zM144 58h4v12h-4zM184 58h4v12h-4zM176 44h12v8h-12z"/><path fill="#f6ffe9" d="M88 2h24v4H88z"/></svg>',
      make(W, r) {
        const wd = W.zone('病房', -4, 0, 4, 6), hl = W.zone('走廊', -6, -4, 6, 0), or = W.zone('手术室', -6, -10, 0, -4), mo = W.zone('停尸间', 0, -10, 6, -4); W.st = [0, 3.4, 0];
        W.door('d0', wd, hl, 0, 0, 'x', 'ward'); W.door('d1', hl, or, -3, -4, 'x', 'call'); W.door('d2', or, mo, 0, -7, 'z', 'shock', { w: 1.6, sec: 1 }); W.door('d3', hl, mo, 3, -4, 'x', 'lift', { sec: 1 });
        // 一、病房的门：黑板讲顺序，床尾的牌子讲每个人吃几颗药
        const ill = r.sh(['骨折', '失眠', '发烧', '胃痛', '过敏', '头晕']).slice(0, 4), pill = r.sh([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), ord = r.sh(ezN(4)), code = ord.map(i => pill[i]);
        W.add('bd', 'note', 'board', wd, ['s', 0], { n: '黑板', pg: [{ h: '门的密码 = 他们每天吃几颗药' }, { ink: ord.map((i, k) => ({ no: `第 ${k + 1} 位`, s: ill[i] + '的病人' })) }] });
        [['c', -1.92, -1.5, 1], ['c', -1.92, 1.5, 1], ['c', 1.92, -1.5, 3], ['c', 1.92, 1.5, 3]].forEach((pl, i) => { W.deco('bed', wd, ['c', pl[1] * 1.547, pl[2], pl[3]], { no: i + 1 }); W.add('ch' + i, 'note', 'chart', wd, pl, { n: `${i + 1} 号床的牌子`, pg: [{ tb: [['病人', ['王伯', '陈姨', '阿明', '小美'][i]], ['什么病', ill[i]], ['每天吃药', pill[i] + ' 颗']] }] }); });
        W.add('ward', 'code', 'pad', wd, ['n', 1.05], { n: '病房的门锁', code, go: '开门' });
        W.chk.push(['病房门', erPerm(4, 4), x => { const P = W.P.bd.pg[1].ink, C = [0, 1, 2, 3].map(i => W.P['ch' + i].pg[0].tb); return x.every((b, k) => P[k].s === C[b][1][1] + '的病人' && C[b][2][1] === code[k] + ' 颗'); }, ord]);
        // 二、床头柜：三张碎纸藏在枕头底下和包里，每张讲一格的符号
        const gl = r.sh(ezN(EZ_GL.length)).slice(0, 6), g3 = [r.n(6), r.n(6), r.n(6)];
        W.item('fr', '红色保险丝', 'fuse', '#ff5a52'); W.item('fb', '蓝色保险丝', 'fuse', '#4f8cff'); W.item('fy', '黄色保险丝', 'fuse', '#ffd23f'); W.item('fg', '绿色保险丝', 'fuse', '#3ecf7f');
        [['pillow', ['c', -3.55, -1.5, 1], '1 号床的枕头'], ['pillow', ['c', 3.55, 1.5, 3], '4 号床的枕头'], ['bag', ['s', 2.7], '旧背包']].forEach(([m, pl, n], i) => W.add('sc' + i, 'box', m, wd, pl, { n, vb: m === 'bag' ? '翻一翻' : '翻开', pg: [{ h: '碎纸' }, { row: [{ no: `床头柜 第 ${i + 1} 格`, g: gl[g3[i]] }] }] }));
        W.add('lk', 'code', 'lockr', wd, ['s', -2.9], { n: '床头柜', code: g3.map(i => gl[i]), set: 'gl', opt: gl, has: ['fr'], go: '打开' });
        ezN(4).forEach(i => W.add('be' + i, 'bell', 'bell', wd, [i < 2 ? 'w' : 'e', (i % 2 ? 1.5 : -1.5) + 0.95], { n: `${i + 1} 号床的铃`, grp: 'call', i, vb: '按铃' }));
        // 三、走廊：断电，配电箱要三支保险丝，照图放
        W.ev.ward = { k: 'dark', t: '啪。走廊的灯全灭了', s: 'trap' }; W.dark = { z: [hl, or], on: 'ward', off: 'fuse' };
        const F = ['fr', 'fb', 'fy', 'fg'], FN = ['红色', '蓝色', '黄色', '绿色'], fo = erOrd(r, 4, 3, 3, 5);
        W.add('fd', 'note', 'sheet', hl, ['n', 2.75], { n: '配电图', pg: [{ h: '四支保险丝，只用三支' }, { ink: fo.set.map(c => ({ s: erOrdT(c, FN, ['左边', ['最左边', '中间', '最右边']]) })) }] });
        W.chk.push(['保险丝', fo.all, x => fo.set.every(c => erOrdOk(c, x)), fo.x]);
        W.add('fuse', 'slot', 'fuse', hl, ['n', 1.6], { n: '配电箱', ns: 3, sn: ['左', '中', '右'], acc: F, sol3: fo.x, ok: s => s.join() === fo.x.map(i => F[i]).join(), no: '配电箱：冒了一下烟，放得不对' });
        W.add('ds', 'box', 'desk', hl, ['s', 3.3], { n: '护士站抽屉', has: ['fb', 'fg'], vb: '拉开' });
        const PN = ['红药', '白药', '蓝药'], nm = erNum(r, 3);
        W.add('mn', 'note', 'sheet', hl, ['e', 1.35], { n: '药单', pg: [{ h: '药柜密码 = 三种药各几颗' }, { ink: nm.set.map(c => ({ s: erNumT(c, PN, '颗') })) }] });
        W.add('mc', 'code', 'cab', hl, ['e', -0.3], { n: '药柜', code: nm.x, lab: PN, lo: 1, has: ['fy'], top: '1 到 9，三个数字都不一样' });
        W.chk.push(['药柜', nm.all, x => nm.set.every(c => erNumOk(c, x)), nm.x]);
        // 四、呼叫灯：走廊的灯板照顺序亮，铃在病房
        const cs = []; while (cs.length < 5) { const k = r.n(4); if (k !== cs[cs.length - 1]) cs.push(k); } W.grp.call = { a: 'seq', sol: cs, lk: 'fuse', nm: ['1 床', '2 床', '3 床', '4 床'], lkm: '没有电，按了不响' };
        W.add('cl', 'blink', 'lamps', hl, ['n', -0.9], { n: '呼叫灯板', grp: 'call', lk: 'fuse', lkm: '没有电，灯板是黑的', tip: '照亮的顺序，去病房按床边的铃' });
        W.chk.push(['呼叫铃', [cs], x => x.join() === cs.join(), cs]);
        // 五、手术室：四张 X 光片从头排到脚，亮出密码
        ['头', '胸口', '肚子', '脚'].forEach((n, i) => W.item('x' + i, n + '的 X 光片', 'film', ['#8fe3ff', '#8fffd0', '#ffe08a', '#ffb0d0'][i]));
        const ic = [r.n(10), r.n(10), r.n(10), r.n(10)], xp = r.sh(['x0', 'x1', 'x2', 'x3']);
        W.add('wc', 'box', 'chair', hl, ['w', 0.9], { n: '轮椅上的袋子', vb: '翻一翻', has: [xp[0]] });
        W.add('tr', 'box', 'cab2', or, ['n', -2.2], { n: '左边的铁柜', has: [xp[1]], vb: '拉开' }); W.add('bx', 'box', 'cab2', or, ['n', 2.2], { n: '右边的铁柜', has: [xp[2]], vb: '拉开' }); W.add('ct', 'box', 'cart', or, ['c', 1.9, 2.2, 3], { n: '推车', has: [xp[3]], vb: '翻一翻' });
        W.add('xr', 'slot', 'lbox', or, ['w', 0.3], { n: 'X 光灯箱', ns: 4, sn: ['第 1 格', '第 2 格', '第 3 格', '第 4 格'], acc: ['x0', 'x1', 'x2', 'x3'], ok: s => s.join() === 'x0,x1,x2,x3', top: '从头到脚，由左到右', no: '灯箱：顺序不对', after: [{ h: '片子后面透出字：仪器柜密码' }, { ink: ic.map((d, k) => ({ no: `第 ${k + 1} 位`, s: String(d) })), lay: 'g' }] });
        W.chk.push(['X 光片', erPerm(4, 4), x => x.every((v, i) => v === i), [0, 1, 2, 3]], ['仪器柜', [ic], x => x.join() === ic.join(), ic]);
        W.item('bt', '电池', 'batt', '#3ecf7f'); W.add('ic', 'code', 'cab', or, ['n', 0], { n: '仪器柜', code: ic, has: ['bt'] });
        // 六、电击器：装电池，三个人在三个地方一起按，墙就倒了
        W.add('df', 'box', 'cart', or, ['c', 1.95, -1.3, 3], { n: '电击器', key: 'bt', vb: '装电池', lkm2: '没有电池。电池在仪器柜里' });
        W.grp.shock = { a: 'hold', k: 3, lk: 'df', ps: ['pd0', 'pd1', 'pd2'], lkm: '电击器还没有电池', okt: '放电了' };
        W.add('pd0', 'hold', 'paddle', or, ['w', -2.1], { n: '左边的电极', grp: 'shock' }); W.add('pd1', 'hold', 'paddle', or, ['s', -2.1], { n: '门边的电极', grp: 'shock' }); W.add('pd2', 'hold', 'paddle', hl, ['s', -4.4], { n: '走廊的电极', grp: 'shock' });
        W.ev.shock = { k: 'quake', t: '轰！手术室的墙倒了，后面还有一间', s: 'door' };
        // 七、停尸间：找出是哪一格
        const cl = erCell(r); W.item('cd', '电梯卡', 'card', '#ff8a5a');
        W.add('mt', 'note', 'sheet', mo, ['w', 2.1], { n: '登记簿', pg: [{ h: '电梯卡在哪一格' }, { ink: cl.set.map(c => ({ s: erCellT(c) })) }] });
        W.add('mo', 'pick', 'drawers', mo, ['n', 0], { n: '停尸柜', np: 9, pn: ['上左', '上中', '上右', '中左', '中间', '中右', '下左', '下中', '下右'], hit: cl.x, has: ['cd'], no: '停尸柜：里面伸出一只手！开错了' });
        W.chk.push(['停尸柜', cl.all, x => cl.set.every(c => erCellOk(c, x)), cl.x]);
        // 八、电梯：刷卡以后，每个房间的墙上浮出一个数字
        const ec = [r.n(10), r.n(10), r.n(10), r.n(10)]; W.deco('lift', mo, ['e', 0]);
        W.add('lift', 'box', 'elev', mo, ['e', -1.05], { n: '刷卡机', key: 'cd', vb: '刷卡', lkm2: '要电梯卡。卡在停尸柜里' }); W.ev.lift = { k: 'ghost', t: '墙上慢慢浮出数字，每个房间一个', s: 'hiss' };
        [[wd, ['e', 0], '病房'], [hl, ['s', -1.9], '走廊'], [or, ['s', 2.1], '手术室'], [mo, ['s', 1.9], '停尸间']].forEach(([z, pl, n], i) => W.add('nn' + i, 'note', 'sheet', z, pl, { n: `${n}墙上的数字`, hid: 'lift', wall: 1, pg: [{ h: '电梯密码' }, { ink: [{ no: `第 ${i + 1} 位`, s: String(ec[i]) }] }] }));
        W.add('exit', 'code', 'pad', mo, ['e', 1.05], { n: '电梯按键', code: ec, lk: 'lift', lkm: '要先刷卡', go: '按下去' }); W.chk.push(['电梯', [ec], x => x.join() === ec.join(), ec]); W.win = 'exit';
        W.cl = { ward: ['bd', 'ch0', 'ch1', 'ch2', 'ch3'], lk: ['sc0', 'sc1', 'sc2'], fuse: ['fd'], mc: ['mn'], call: ['cl'], xr: [], ic: ['xr'], mo: ['mt'], exit: ['nn0', 'nn1', 'nn2', 'nn3'] };
        const J = a => a.join(' ');
        W.step('ward', '打开病房的门', [], wd, ['黑板讲顺序，四张床的床尾都有牌子。', '先看第 1 位是什么病，再找得那个病的人一天吃几颗药。', `密码是 ${J(code)}。`], '病房的门开了');
        W.step('lk', '打开床头柜', [], wd, ['翻 1 号床和 4 号床的枕头，还有地上的背包。', '每张碎纸讲一格的符号，照第 1、2、3 格转。', '由左到右转成这三个：'], '床头柜开了', { hg: g3.map(i => gl[i]) });
        W.step('fuse', '让走廊有电', ['ward'], hl, ['配电图在配电箱旁边。保险丝在床头柜、护士站抽屉和药柜。', '四支只用三支。' + erOrdH(fo.set, '支'), `左到右：${fo.x.map(i => FN[i]).join('、')}。`], '灯亮了');
        W.step('mc', '打开药柜', ['ward'], hl, ['药单就贴在药柜旁边。', erNumH(nm.set, '颗'), `红 ${nm.x[0]}、白 ${nm.x[1]}、蓝 ${nm.x[2]}。`], '药柜开了');
        W.step('call', '打开手术室的门', ['fuse'], hl, ['走廊的呼叫灯板在亮，铃在病房的床边。', '一个人站在灯板前念床号，另一个人在病房照着按。', `照顺序按：${cs.map(i => i + 1).join('、')} 号床。`], '手术室的门开了');
        W.step('xr', '排好 X 光片', ['call'], or, ['一张在走廊的轮椅上，三张在手术室的柜子和推车里。', '从头排到脚：头、胸口、肚子、脚。', '第 1 格头，第 2 格胸口，第 3 格肚子，第 4 格脚。'], '灯箱亮了');
        W.step('ic', '打开仪器柜', ['xr'], or, ['看亮起来的灯箱。', '每个人念自己看到的那一位。', `密码是 ${J(ic)}。`], '仪器柜开了');
        W.step('shock', '启动电击器', ['ic'], or, ['电池在仪器柜里，装进电击器。', '三个电极：手术室两个，走廊一个。不同的人一起按住。', '装好电池，大家各站一个电极，数三二一一起按住 2 秒。'], '放电了');
        W.step('mo', '找出电梯卡', ['shock'], mo, ['登记簿在停尸间的墙上。', '把不可能的格子一格一格划掉，剩下一格。', `在「${W.P.mo.pn[cl.x]}」那一格。`], '找到了');
        W.step('exit', '坐电梯离开', ['mo'], mo, ['先刷卡。然后四个房间的墙上都会有一个数字。', '分头去找，每个数字只有一个人看得到。走廊多开了一道门，比较近。', `密码是 ${J(ec)}。`], '电梯门开了');
      },
    },
    sub: {
      n: '深海三百米', sub: '潜水艇', star: 3, time: '约 15 分钟', best: '3–5 人', mins: 27,
      story: '潜水艇停在三百米深。没有电，没有人应。氧气还有，可是不多了。', end: '舱盖打开，海风吹进来。远远的地方，有一盏灯塔在闪。',
      art: '<svg viewBox="0 0 200 84" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="erA2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f5470"/><stop offset="1" stop-color="#03121d"/></linearGradient></defs><path fill="url(#erA2)" d="M0 0h200v84H0z"/><path fill="#bff3ff" opacity=".12" d="M60 0h30l30 84H20zM120 0h16l44 84h-40z"/><path fill="#e0a13a" d="M38 46q0-14 30-14h66q34 0 34 14t-34 14H68q-30 0-30-14z"/><path fill="#b67a22" d="M38 46h130q0 14-34 14H68q-30 0-30-14z"/><path fill="#e0a13a" d="M88 20h24v14H88z"/><path stroke="#e0a13a" stroke-width="3" fill="none" d="M100 20V9h9"/><g fill="#d6f8ff" stroke="#7a4f12" stroke-width="2"><circle cx="72" cy="45" r="6"/><circle cx="98" cy="45" r="6"/><circle cx="124" cy="45" r="6"/></g><path fill="#8a5a18" d="M30 32l10 14-10 14z"/><g fill="#bff3ff" opacity=".6"><circle cx="22" cy="24" r="2"/><circle cx="16" cy="12" r="3"/><circle cx="26" cy="8" r="1.6"/></g></svg>',
      make(W, r) {
        const o = { H: 2.6 }, ct = W.zone('控制舱', -4, -2.5, 4, 2.5, o), en = W.zone('机舱', 4, -2.5, 11, 2.5, o), tp = W.zone('鱼雷舱', -11, -2.5, -4, 2.5, o), ex = W.zone('逃生舱', -15, -2, -11, 2, o); W.st = [0, 0.8, 0];
        W.door('d0', ct, en, 4, 0, 'z', 'hatch', { w: 1.1, h: 1.9 }); W.door('d1', ct, tp, -4, 0, 'z', 'bow', { w: 1.1, h: 1.9 }); W.door('d2', tp, ex, -11, 0, 'z', 'blow', { w: 1.1, h: 1.9 });
        // 一、通电：开关和灯
        const sw = erSwG(r, 5, 6);
        W.add('mn', 'note', 'sheet', ct, ['s', 1.5], { n: '开机图', pg: [{ h: '开机的时候，灯要这样' }, { ink: ezN(6).map(i => ({ no: `灯 ${i + 1}`, s: (sw.t >> i) & 1 ? '亮' : '暗' })), lay: 'g' }] });
        W.add('con', 'sw', 'console', ct, ['n', -0.6], { n: '控制台', sw, nl: 6 });
        W.chk.push(['控制台', ezN(32), x => erXor(sw.m, x) === sw.t, sw.s]);
        // 二、工具柜：旗子暗号
        const fl = r.sh(ezN(10)).slice(0, 8), dg = r.sh(ezN(10)).slice(0, 8), ms = r.sh(ezN(8)).slice(0, 4), tc = ms.map(i => dg[i]);
        W.item('wr', '扳手', 'wrench', '#c9d3df');
        W.add('fw', 'note', 'sheet', ct, ['n', 2.7], { n: '墙上的旗子', pg: [{ h: '工具柜' }, { row: ms.map(i => ({ fl: fl[i] })) }] });
        W.add('ft', 'note', 'board', ct, ['s', -0.55], { n: '旗语表', pg: [{ h: '一面旗是一个数字' }, { ink: r.sh(ezN(8)).map(i => ({ fl: fl[i], s: String(dg[i]) })), lay: 'g' }] });
        W.add('tl', 'code', 'locker', ct, ['s', -2.9], { n: '工具柜', code: tc, has: ['wr'] }); W.chk.push(['工具柜', erPerm(8, 4), x => x.every((i, k) => fl[i] === fl[ms[k]]), ms]);
        // 三、机舱的舱门：两边的转盘一起转
        W.grp.hatch = { a: 'hold', k: 2, lk: 'con', ps: ['w0', 'w1'], lkm: '没有电，转盘卡住', okt: '舱门开了' };
        W.add('w0', 'hold', 'wheel', ct, ['e', 1.5], { n: '右边的转盘', grp: 'hatch' }); W.add('w1', 'hold', 'wheel', ct, ['w', 1.75], { n: '左边的转盘', grp: 'hatch' });
        // 四、机舱：三个阀门三个表，目标压力贴在控制舱
        const va = erValG(r); W.deco('motor', en, ['c', 0, 0.1]);
        W.add('pq', 'note', 'sheet', ct, ['e', -1.55], { n: '压力牌', pg: [{ h: '引擎要的压力' }, { ink: va.t.map((v, i) => ({ no: ['左表', '中表', '右表'][i], s: String(v) })) }] });
        W.add('gear', 'valve', 'gauge', en, ['n', -1.1], { n: '引擎阀门', val: va, hi: 4, gn: ['左表', '中表', '右表'], vn: ['红阀', '黄阀', '蓝阀'] }); W.chk.push(['引擎阀门', va.all, x => erGau(va.A, x).join() === va.t.join(), va.x]);
        W.ev.gear = { k: 'burst', t: '引擎动了！水管爆了，水冲进来', s: 'hiss' }; W.all.leak = ['l0', 'l1', 'l2']; W.ev.leak = { k: 'light', t: '水停了', s: 'bolts' };
        [[ct, ['s', 3.1], '控制舱的漏水'], [en, ['n', 2.5], '机舱前面的漏水'], [en, ['s', -2.3], '机舱后面的漏水']].forEach(([z, pl, n], i) => W.add('l' + i, 'box', 'leak', z, pl, { n, hid: 'gear', key: 'wr', keep: 1, vb: '锁紧', lkm2: '要用扳手。扳手在控制舱的工具柜' }));
        // 五、天线在机舱，喇叭在控制舱
        const bc = [r.n(10), r.n(10), r.n(10), r.n(10)];
        W.add('an', 'tune', 'radio', en, ['e', 0.2], { n: '天线', hi: 40, fq: 6 + r.n(30), lk: 'leak', lkm: '先把水止住', fm: v => `${(88 + v * 0.5).toFixed(1)}`, tip: '声音在控制舱的喇叭。叫那边的人讲近了还是远了', tip1: '转几下，再去控制舱听喇叭', okt: '听得清楚了。去控制舱听喇叭讲什么' });
        W.add('sp', 'spk', 'radio', ct, ['w', -1.55], { n: '喇叭', of: 'an', lk: 'leak', lkm: '只有水声', tip: '格子越多越近。告诉机舱的人往哪边转', pg: [{ h: '喇叭：鱼雷舱密码…' }, { ink: bc.map((d, k) => ({ no: `第 ${k + 1} 位`, s: String(d) })), lay: 'g' }] });
        W.chk.push(['天线', ezN(41), x => x === W.P.an.fq, W.P.an.fq]); W.add('bow', 'code', 'pad', ct, ['w', 0.85], { n: '鱼雷舱的门', code: bc, lk: 'an', lkm: '还不知道密码', go: '开门' }); W.chk.push(['鱼雷舱', [bc], x => x.join() === bc.join(), bc]);
        // 六、声呐看得到雷，方向盘在控制舱
        const mi = erMine(r), six = ezN(6).map(k => mi.mines.filter((_, i) => i % 6 === k));
        W.add('so', 'note', 'sonar', tp, ['c', 0.6, 0.7], { n: '声呐', pg: [{ h: '前面的水雷' }, { ink: six, mine: mi }] });
        W.add('nav', 'walk', 'helm', ct, ['n', -3.1], { n: '方向盘', mn: mi, lk: 'bow', lkm: '不知道前面有什么。先找到声呐', tip: '红色是你看得到的雷，还有很多颗只有别人看得到。叫人去鱼雷舱看声呐，一步一步喊', tip1: '先去鱼雷舱看声呐，记住雷在哪里', no: '撞到水雷！退回起点', okt: '穿过雷区了' });
        W.chk.push(['雷区', [1], () => { const M = new Set(mi.mines), s = new Set([mi.s]), q = [mi.s]; while (q.length) for (const b of erNb(6, 6, q.shift())) if (!M.has(b) && !s.has(b)) { s.add(b); q.push(b); } return s.has(mi.e) && mi.path.every((c, i) => !M.has(c) && (!i || erNb(6, 6, mi.path[i - 1]).includes(c))); }, 1]);
        // 七、鱼雷架：四颗挑三颗照顺序装
        const TN = ['红', '蓝', '黄', '绿'], T4 = ['t0', 't1', 't2', 't3'], to = erOrd(r, 4, 3, 3, 5); TN.forEach((n, i) => W.item(T4[i], n + '色鱼雷', 'shell', ER_COL[i][1])); W.item('ck', '摇把', 'crank', '#ffb454');
        W.add('b0', 'box', 'chest', tp, ['s', -2.3], { n: '铁箱', has: ['t0', 't2'] }); W.add('b1', 'box', 'chest', tp, ['s', 2.4], { n: '木箱', has: ['t1'] }); W.add('b2', 'box', 'locker', en, ['s', 2.3], { n: '机舱的柜子', has: ['t3'] });
        W.add('rn', 'note', 'sheet', tp, ['w', -1.5], { n: '装弹图', pg: [{ h: '四颗只装三颗' }, { ink: to.set.map(c => ({ s: erOrdT(c, TN.map(x => x + '色'), ['上面', ['最上面', '中间', '最下面']]) })) }] });
        W.add('rk', 'slot', 'rack', tp, ['n', -0.4], { n: '鱼雷架', ns: 3, sn: ['上', '中', '下'], acc: T4, sol3: to.x, ok: s => s.join() === to.x.map(i => T4[i]).join(), has: ['ck'], no: '鱼雷架：顺序不对，退出来了', after: [{ p: '架子后面弹出一格，里面有一支摇把。' }] }); W.chk.push(['鱼雷架', to.all, x => to.set.every(c => erOrdOk(c, x)), to.x]);
        // 八、三个舱的排水杆一起拉，上浮
        W.grp.blow = { a: 'hold', k: 3, lk: 'nav', ps: ['g0', 'g1', 'g2'], lkm: '还在雷区里，不可以上浮', okt: '上浮了' }; W.add('g0', 'hold', 'lever', ct, ['n', 1.35], { n: '控制舱的排水杆', grp: 'blow' }); W.add('g1', 'hold', 'lever', en, ['s', 0.3], { n: '机舱的排水杆', grp: 'blow' }); W.add('g2', 'hold', 'lever', tp, ['n', 2.3], { n: '鱼雷舱的排水杆', grp: 'blow' });
        W.ev.blow = { k: 'rise', t: '整艘船往上冲！最前面的舱门弹开了', s: 'door' };
        // 九、逃生舱
        const dr = ezN(5).map(() => r.n(4)); W.add('cr', 'box', 'wheel', ex, ['w', 0], { n: '舱盖', key: 'ck', vb: '装上摇把', lkm2: '少了一支摇把。鱼雷架后面有' });
        W.add('pt', 'note', 'port', ex, ['n', 0], { n: '圆窗上的刻痕', pg: [{ h: '舱盖要这样转' }, { ink: dr.map((d, i) => ({ no: `第 ${i + 1} 下`, ar: d })) }] });
        W.add('out', 'code', 'pad', ex, ['w', 1.15], { n: '摇舱盖', code: dr, set: 'dir', opt: [0, 1, 2, 3], lk: 'cr', lkm: '先把摇把装上去', go: '转！' }); W.chk.push(['舱盖', [dr], x => x.join() === dr.join(), dr]); W.win = 'out';
        W.cl = { con: ['mn'], tl: ['fw', 'ft'], gear: ['pq'], an: ['sp'], bow: ['sp'], nav: ['so'], rk: ['rn'], out: ['pt'] };
        const J = a => a.join(' '), ar = ['上', '右', '下', '左'];
        W.step('con', '让船有电', [], ct, ['开机图在后面的墙上，开关在控制台。', '每个开关会动几盏灯。试一个，看它动了哪几盏。', `打开 ${ezN(5).filter(i => (sw.s >> i) & 1).map(i => 'ABCDE'[i]).join('、')}，其他关掉。`], '有电了');
        W.step('tl', '打开工具柜', [], ct, ['墙上有四面旗，旗语表在后面。', '一面旗一个数字，照墙上由左到右念。', `密码是 ${J(tc)}。`], '工具柜开了');
        W.step('hatch', '打开机舱', ['con'], ct, ['控制舱左右两边各有一个转盘。', '两个人各按住一个，一起按。', '一个人在左边，一个人在右边，数三二一一起按住 2 秒。'], '机舱开了');
        W.step('gear', '启动引擎', ['hatch'], en, ['阀门在机舱，要多少压力贴在控制舱的压力牌。', '一个阀门会推动好几个表。一次只动一格，看哪几个表在动。', `红 ${va.x[0]} 格、黄 ${va.x[1]} 格、蓝 ${va.x[2]} 格。`], '引擎动了');
        W.step('leak', '堵住三个漏水的地方', ['gear'], en, ['控制舱一个，机舱两个。扳手在工具柜。', '扳手只有一支，可以点它，拿给比较近的人。', '拿着扳手，三个地方都去锁紧一次。'], '水止住了');
        W.step('an', '收到无线电', ['leak'], en, ['天线在机舱，喇叭在控制舱。', '一个人转，一个人听。声音变大就继续同一边，变小就往回。', `转到 ${W.P.an.fm(W.P.an.fq)}。`], '收到讯号了');
        W.step('bow', '打开鱼雷舱', ['an'], ct, ['喇叭在讲密码。', '每个人念自己听到的那一位。', `密码是 ${J(bc)}。`], '鱼雷舱开了');
        W.step('nav', '开过雷区', ['bow'], ct, ['鱼雷舱的声呐看得到雷，方向盘在控制舱。', '每个人看到的雷不一样。看声呐的人一步一步喊，不要一次讲完。', `走法：${mi.path.slice(1).map((c, i) => { const d = c - mi.path[i]; return d === 1 ? '右' : d === -1 ? '左' : d > 0 ? '下' : '上'; }).join('')}。`], '穿过去了');
        W.step('rk', '装好鱼雷架', ['bow'], tp, ['装弹图在鱼雷舱。鱼雷在两个箱子和机舱的柜子。', erOrdH(to.set, '颗'), `上到下：${to.x.map(i => TN[i]).join('、')}。`], '装好了，弹出一支摇把');
        W.step('blow', '上浮', ['nav'], ct, ['三个舱各有一支排水杆。', '要不同的人在不同的舱，一起按住。', '控制舱、机舱、鱼雷舱各站人，数三二一一起按住 2 秒。'], '上浮了');
        W.step('out', '打开舱盖出去', ['blow', 'rk'], ex, ['圆窗上有刻痕，摇把在鱼雷架后面。', '先装摇把，再照每个人念的方向转。', `${dr.map(d => ar[d]).join('、')}。`], '舱盖开了');
      },
    },
  };
  const ER_L = Object.keys(ER_TH);
