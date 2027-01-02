  // ═════════ 🌙 搬家总动员「嘘！夜班」（2027-01-02 加）═════════
  // 坏房东半夜换锁，客人的东西拿不出来。夜猫搬家队（有客人的钥匙和收据）摸黑进去，把清单上的东西搬上车，不可以吵醒屋主。
  // 走路、抬东西、装车、网络全部用白天那一套（g_move.js）；这里只加：关卡、屋主 / 保安 / 狗 / 摄像头 / 红外线、声音条、三条命、柜子、黑夜的画面。
  //  · 状态：g.nt = 1（夜班）、g.nl = 第几关、g.nres = 每关成绩。g.lv 夜班时固定 0：旧版手机看得懂、不会坏，它送来的东西因为 lvKey 不同会被忽略，房主用电脑帮它走。
  //  · 谁看到谁、声音、命、机关全部房主算（h.N，跟着 mvs 快照的 N 走）；躲进柜子是每个人自己讲（mvm 的 hd）。被抓 = cc 加一，那个人的手机看到就自己回到车子旁边。
  //  · 屋外永远安全：屋主不出门。所以没有「一定会死」的关，人少的关警卫也少（guard 的 m）。
  const MVN = { LIFE: 3, SAY: ['来了！', '躲！', '安全！', '帮我！', '慢！'], CRK: 2.05, HOLD1: 24, HOLD: 2.6, CHEW: 16, CAUGHT: 3.2 };
  Object.assign(MVR_K, { bone: { n: '骨头', r: 0.2, h: 0.25, w: 0.1, tool: 1 }, key: { n: '钥匙', r: 0.2, h: 0.3, w: 0.1, tool: 1 } });
  for (const k of ['bone', 'key']) { const K = MVR_K[k]; K.k = k; K.big = 0; K.hl = K.hw = K.r; K.need = 1; }
  const mvnLv = g => 100 + g.nl, mvrLs = g => (g.nt ? MVR_NT : MVR_LV), mvrIx = g => (g.nt ? g.nl : g.lv), mvrL = g => (g.nt ? mvnLv(g) : g.lv), mvrRs = g => (g.nt ? (g.nres = g.nres || []) : (g.res = g.res || [])), mvrDef = lv => (lv >= 100 ? MVR_NT[lv - 100] : MVR_LV[lv]), mvrCount = h => h.it.filter(o => !MVR_K[o.k].tool).length;
  // 不会动的家具：[一半宽, 一半深, 高]。高过 1.1 米的挡得住视线，矮的挡不住
  const MVN_F = { wardrobe: [0.61, 0.32, 2], bookshelf: [0.5, 0.19, 1.8], counter: [0.5, 0.34, 0.9], sink: [0.5, 0.34, 1], stove: [0.4, 0.35, 1], toilet: [0.23, 0.35, 0.8], bathtub: [0.84, 0.45, 0.8], table: [0.85, 0.48, 0.75], coffeetable: [0.54, 0.29, 0.5], chair: [0.24, 0.27, 0.9], armchair: [0.46, 0.49, 0.88], lampfloor: [0.2, 0.2, 1], lamptable: [0.2, 0.2, 0.7], plant: [0.3, 0.3, 1], bed: [0.86, 1.06, 0.8], crate: [0.36, 0.36, 0.7], barrel: [0.3, 0.3, 0.9], mirror: [0.35, 0.2, 1.7], arcade: [0.41, 0.46, 1.9], vendingmachine: [0.49, 0.41, 1.9], rug: null, statue: [0.33, 0.3, 1.5] };
  // 屋主们：R 看多远、ha 看多宽（一半）、v 追人多快、w 走路多快、T 看几秒才认出你
  const MVN_G = { boss: { n: '房东', R: 4.4, ha: 0.56, v: 3.3, w: 1.3, T: 1.05 }, guard: { n: '保安', R: 6.4, ha: 0.4, v: 3.55, w: 1.45, T: 0.85 }, dog: { n: '旺财', R: 3, ha: 1.3, v: 2.9, w: 1.1, T: 0.9 } };
  function mvnDsl(b, L, col, n) { // 夜班关卡多出来的字
    const N = (L.N = { g: [], cl: [], cam: [], las: [], pan: [], crk: [], fur: [], lock: null, look: null, th: 0, loud: 1 }), ok = o => n >= ((o && o.m) || 1) && n <= ((o && o.x) || 99);
    const fur = (k, x, z, deg = 0, s = 1) => { N.fur.push([k, x, z, deg, s]); const q = MVN_F[k]; if (!q) return; const a = deg * Math.PI / 180, c = Math.abs(Math.cos(a)), e = Math.abs(Math.sin(a)), hx = (q[0] * c + q[1] * e) * s, hz = (q[0] * e + q[1] * c) * s; col(x - hx, z - hz, x + hx, z + hz, 0, q[2] * s); };
    Object.assign(b, {
      fur, rack(x, z, m, deg = 0) { for (let i = 0; i < m; i++) deg ? fur('bookshelf', x, z + 0.5 + i, deg) : fur('bookshelf', x + 0.5 + i, z, deg); },
      hs(w, d, gx, gw = 2.2) { // 外墙 + 南边大门 + 车 + 院子
        b.wall('x', 0, 0, w); b.wall('z', 0, 0, d); b.wall('z', w, 0, d); b.wall('x', d, 0, w, { g: [[gx, gx + gw]] }); const c = gx + gw / 2; b.truck(c, d + 1.8, 's'); b.spawn(c + (c < w / 2 ? 2.7 : -2.7), d + 1.9); b.bounds(-3.5, -1.5, w + 3.5, d + 9.5);
        L.dec = [['tree', -2.6, 2, 0], ['tree', w + 2.7, 3.2, 40, 1.1], ['bush', -1.5, d - 1.6, 90], ['bush', w + 1.5, d - 1.4, 90], ['tree', -2.8, d + 3.6, 0, 0.9], ['lamppost', w + 1.6, d + 2.6, 0], ['bush', w + 1.2, d + 6.2, 20], ['trashcan', c + (c < w / 2 ? 4.6 : -4.6), d + 0.7, 0], ['tree', w * 0.25, -3, 0], ['tree', w * 0.75, -3.3, 30, 1.1]]; for (let x = 1.1; x < w; x += 2.1) if (x + 1.05 < gx - 0.3 || x - 1.05 > gx + gw + 0.3) L.dec.push(['flowers', x, d + 0.5, 0]); L.path = [[[c, d], [c, d + 2], [c, d + 10]], [[-6, d + 7.6], [c, d + 7.2], [w + 6, d + 7.6]]]; L.rug = [];
      },
      rug(...q) { L.rug.push(q); },
      closet(x, z, deg = 0) { const a = deg * Math.PI / 180; fur('wardrobe', x, z, deg); N.cl.push({ x, z, a, fx: x + Math.sin(a) * 0.82, fz: z + Math.cos(a) * 0.82 }); },
      guard(k, pts, o = {}) { if (ok(o)) N.g.push({ k, pts, sl: o.sl || 0, a: (o.a || 90) * Math.PI / 180, v: o.v || 1 }); },
      cam(x, z, deg, sw, per, o) { if (ok(o)) N.cam.push({ x, z, a: deg * Math.PI / 180, sw: sw * Math.PI / 180, per, R: 5, ha: 0.42 }); },
      laser(x0, z0, x1, z1, o) { if (ok(o)) N.las.push({ x0, z0, x1, z1 }); }, panel(x, z, o) { if (ok(o)) N.pan.push([x, z]); }, look(x, z) { N.look = [x, z]; }, creak(x0, z0, x1, z1) { N.crk.push({ x0, z0, x1, z1 }); }, thunder(per) { N.th = per; }, loud(k) { N.loud = k; },
      lock(ax, p, a, e, room) { N.lock = { ax, p, a, e, room, x: ax === 'x' ? (a + e) / 2 : p, z: ax === 'x' ? p : (a + e) / 2 }; if (ax === 'x') col(a, p - 0.09, e, p + 0.09, 0, 1.15, { dyn: 'lock' }); else col(p - 0.09, a, p + 0.09, e, 0, 1.15, { dyn: 'lock' }); },
    });
  }
  const MVR_NT = [
    { n: '房东在打呼', who: '被锁在门外的阿玲', line: '「房东半夜换锁！我的东西还在里面……」', goal: '轻轻搬，不要撞墙、不要乱丢', tip: '声音条满了，房东就会醒', th: 'n1', tl: 170, gd: 75,
      make(b) {
        b.hs(10, 7, 4.8); b.room(0, 0, 4, 4, 'carpet'); b.room(4, 0, 10, 7, 'wood'); b.room(0, 4, 4, 7, 'tile'); b.wall('x', 4, 0, 4); b.wall('z', 4, 0, 4, { g: [[1.5, 3.1]] }); b.wall('z', 4, 4, 7, { g: [[4.5, 6.5]] });
        b.fur('bed', 1.3, 1.25); b.fur('lamptable', 2.6, 0.4); b.guard('boss', [[1.3, 2.9], [3, 2.4], [5.4, 2.4], [8, 3.6], [5.4, 5.4], [2, 5.5]], { sl: 1 }); b.closet(9.55, 5.6, 270); b.fur('coffeetable', 7.2, 2.7); b.rug(5.9, 1.7, 2.8, 2, '#7d74b8', '#e9d8ff', '#ffc94d');
        b.it('sofa', 7.2, 0.75, 0, 1); b.it('tv', 9.3, 2.6, 0, 1); b.it('box', 8.5, 6.4, 0, 1); b.it('lamp', 4.8, 0.6, 0, 1); b.it('teddy', 0.8, 6.3, 0, 1); b.it('suitcase', 2.8, 4.7, 0, 2); b.it('books', 9.3, 0.7, 0, 3); b.it('plant', 9.4, 4, 0, 4); b.it('stool', 1.9, 6.4, 0, 5); b.it('fan', 0.6, 4.6, 0, 6); b.it('box', 7.8, 4.4, 0, 7);
      } },
    { n: '房东起来喝水', who: '隔壁房的阿海', line: '「他每晚起来喝水，喝了又喝……」', goal: '不要走进黄色的灯光；看到他就躲进柜子', tip: '靠近柜子会出现「躲」，跑出门也安全', th: 'n1', tl: 200, gd: 100,
      make(b) {
        b.hs(10.5, 8, 4.6); b.room(0, 0, 4, 4, 'carpet'); b.room(0, 4, 4, 8, 'kitchen'); b.room(4, 0, 10.5, 8, 'wood'); b.wall('x', 4, 0, 4); b.wall('z', 4, 0, 8, { g: [[1.5, 3.1], [5, 7]] });
        b.fur('bed', 1.3, 1.25); b.guard('boss', [[2.8, 2.6, 6], [5, 2.4], [8.2, 2.8, 2], [8.6, 6, 1.5], [5.6, 6.2], [2.2, 6, 3.5], [5.2, 5.8], [5.2, 2.5]]); b.closet(7, 0.45); b.closet(0.45, 7.2, 90); b.closet(10.05, 5, 270); b.fur('stove', 0.55, 4.5); b.fur('sink', 1.5, 4.45); b.rack(6.6, 3.6, 2, 90); b.fur('coffeetable', 8.4, 4.4); b.rug(7.2, 1.4, 2.6, 1.9, '#4f6fb0', '#dcecff', '#ffc94d');
        b.it('fridge', 2.7, 4.6, 0, 1); b.it('tv', 9.8, 1, 0, 1); b.it('guitar', 9.9, 7.3, 0, 1); b.it('pot', 1.9, 7.5, 0, 1); b.it('teddy', 4.7, 0.7, 0, 1); b.it('box', 9.8, 3.6, 0, 2); b.it('painting', 8.3, 0.5, 0, 3); b.it('desk', 7.9, 7.4, 0, 4); b.it('books', 5.9, 0.6, 0, 5); b.it('stool', 7.4, 5.3, 0, 6); b.it('basket', 3.3, 7.4, 0, 7);
      } },
    { n: '会叫的地板', who: '怕老婆的阿伯', line: '「走廊那几块木板，踩快了会惨叫。」', goal: '裂开的地板要慢慢走（摇杆推一半）', tip: '跑过去很大声；两个人抬也要一起慢', th: 'n2', tl: 225, gd: 120,
      make(b) {
        b.hs(11, 8, 8.1); b.room(0, 0, 4, 4.6, 'wood'); b.room(4, 0, 7.6, 4.6, 'carpet'); b.room(7.6, 0, 11, 8, 'wood'); b.room(0, 4.6, 7.6, 8, 'tile'); b.wall('z', 4, 0, 4.6); b.wall('z', 7.6, 0, 8, { g: [[5.2, 7.4]] }); b.wall('x', 4.6, 0, 7.6, { g: [[1, 3.1], [5, 6.5]] });
        b.fur('bed', 5.8, 1.25); b.guard('boss', [[5.8, 2.9], [5.8, 4], [5.8, 6.2], [2.2, 6.2], [2, 3], [2.2, 6.2], [9, 6.4], [9, 2.4]], { sl: 1 }); b.creak(4.1, 4.75, 7.4, 7.9); b.creak(7.8, 3, 10.9, 4); b.closet(0.45, 6.9, 90); b.closet(10.55, 5.2, 270); b.fur('lampfloor', 4.5, 0.5);
        b.it('shelf', 1.5, 0.5, 0, 1); b.it('lamp', 0.6, 3.9, 0, 1); b.it('books', 3.4, 3.8, 0, 1); b.it('vase', 10.4, 0.7, 0, 1); b.it('tv', 8.5, 0.7, 0, 1); b.it('basket', 0.7, 5.2, 0, 2); b.it('box', 3.3, 1.6, 0, 3); b.it('matt', 2.3, 7.2, 0, 4); b.it('violin', 9.5, 2.1, 0, 5); b.it('box', 0.6, 2.2, 0, 6); b.it('radio', 10.4, 2.3, 0, 7);
      } },
    { n: '看门狗旺财', who: '养不起狗的学生', line: '「旺财不咬人，只是很爱讲话。」', goal: '把骨头丢给狗，它会啃很久', tip: '骨头在车子旁边；狗看到你会叫', th: 'n2', tl: 215, gd: 115,
      make(b) {
        b.hs(11, 8.4, 2.6); b.room(0, 0, 6.6, 8.4, 'wood'); b.room(6.6, 0, 11, 4.2, 'kitchen'); b.room(6.6, 4.2, 11, 8.4, 'carpet'); b.wall('z', 6.6, 0, 8.4, { g: [[1.2, 3.2], [5.4, 7.4]] }); b.wall('x', 4.2, 6.6, 11);
        b.fur('bed', 9.9, 7.1, 0); b.guard('dog', [[4, 3.2, 3], [5.6, 2.2], [8.4, 2.4, 3], [5.6, 2.4], [2, 2.4, 2], [3.4, 5, 2]]); b.guard('boss', [[8.6, 5.4, 7], [5.6, 6.2], [5, 3.6, 2], [5.6, 2.2], [8.6, 2.6, 3], [5.6, 2.2], [5.4, 6.3]], { m: 3 }); b.closet(0.45, 2.4, 90); b.closet(6.1, 4.3, 270); b.closet(7.5, 4.65); b.fur('sink', 9.4, 0.45); b.fur('stove', 10.4, 0.45); b.rug(2, 3, 2.9, 2, '#d9705c', '#ffe3b8', '#ffc94d');
        b.it('bone', 7.2, 9.6, 0, 1); b.it('bone', 7.9, 10.1, 0, 4);
        b.it('sofa', 2.6, 0.75, 0, 1); b.it('pot', 8.3, 0.6, 0, 1); b.it('lamp', 0.6, 0.6, 0, 1); b.it('suitcase', 8.2, 7.8, 0, 1); b.it('radio', 5.8, 0.6, 0, 1); b.it('washer', 10.3, 3.5, 90, 3); b.it('box', 0.6, 5, 0, 2); b.it('teddy', 10.5, 5, 0, 4); b.it('box', 0.6, 7.7, 0, 5); b.it('fan', 4.6, 0.6, 0, 6); b.it('stool', 7.2, 3.6, 0, 7);
      } },
    { n: '会转头的眼睛', who: '画家小美', line: '「我的画被他挂起来当自己的！」', goal: '一个人站在电箱上，摄像头就关掉', tip: '屋外的望远镜：站上去看得到全部人', th: 'n3', tl: 230, gd: 125,
      make(b) {
        b.hs(12, 8.6, 5); b.room(0, 0, 12, 4.6, 'studio'); b.room(0, 4.6, 4.2, 8.6, 'tile'); b.room(4.2, 4.6, 8.2, 8.6, 'wood'); b.room(8.2, 4.6, 12, 8.6, 'carpet'); b.wall('x', 4.6, 0, 12, { g: [[1.2, 3.2], [5.1, 7.3], [9.2, 11.2]] }); b.wall('z', 4.2, 4.6, 8.6, { g: [[5.6, 7.4]] }); b.wall('z', 8.2, 4.6, 8.6, { g: [[5.6, 7.4]] });
        b.cam(0.25, 0.25, 48, 32, 9); b.cam(11.75, 0.25, 132, 32, 8, { m: 2 }); b.panel(0.9, 7.7); b.look(10.4, 10.9); b.guard('boss', [[10.2, 6.6, 5], [6.2, 6.4, 1], [6.2, 3.2, 2], [2.2, 3, 1], [2.2, 6, 2], [6.2, 6.4], [10.2, 3.4, 2]]); b.closet(3.75, 0.45); b.closet(8.6, 0.45); b.closet(11.55, 7.6, 270); b.fur('statue', 9.4, 2.4); b.fur('bookshelf', 4.5, 8.2, 90);
        b.it('painting', 1.6, 0.5, 0, 1); b.it('statue', 6.2, 0.7, 0, 1); b.it('vase', 10.2, 0.6, 0, 1); b.it('violin', 11.4, 3.9, 0, 1); b.it('box', 9, 8, 0, 1); b.it('painting', 7.5, 0.5, 0, 2); b.it('tv', 2.7, 5.3, 0, 3); b.it('desk', 0.7, 3.2, 90, 4); b.it('lamp', 4.9, 3.9, 0, 5); b.it('books', 11.3, 5.2, 0, 6); b.it('guitar', 5, 0.6, 0, 7);
      } },
    { n: '红色的线', who: '阿公的孙女', line: '「阿公的钟在最里面，他装了红外线！」', goal: '红线亮着不要碰；有人踩电箱才熄', tip: '里面的人要出来，也要喊外面踩好', th: 'n3', tl: 245, gd: 140,
      make(b) {
        b.hs(12, 9, 1); b.room(0, 0, 4.4, 9, 'tile'); b.room(4.4, 0, 8.2, 9, 'wood'); b.room(8.2, 0, 12, 9, 'carpet'); b.wall('z', 4.4, 0, 9, { g: [[1, 3], [6, 8.1]] }); b.wall('z', 8.2, 0, 9, { g: [[3.4, 5.6]] });
        b.laser(8.2, 3.4, 8.2, 5.6); b.laser(4.4, 1, 4.4, 3, { m: 3 }); b.panel(0.8, 0.9); b.panel(11.3, 8.2, { x: 2 }); b.guard('boss', [[6.3, 1.4, 2], [6.3, 4.4, 1], [6.3, 7.2, 2], [2.6, 7, 2], [2.4, 3.2, 1], [2.6, 7], [6.3, 7.2]]); b.guard('boss', [[10, 2, 4], [10, 7.4, 4]], { m: 5 }); b.closet(5.2, 0.45); b.closet(7.75, 7, 270); b.closet(11.55, 4.6, 270); b.closet(0.45, 4.6, 90); b.fur('table', 6.2, 5.9);
        b.it('clock', 11.2, 0.6, 0, 1); b.it('box', 9.2, 0.7, 0, 1); b.it('radio', 9, 8.3, 0, 1); b.it('fishbowl', 7.5, 0.7, 0, 1); b.it('stool', 5, 8.4, 0, 1); b.it('painting', 10.2, 8.5, 0, 2); b.it('sofa', 9.9, 4.5, 90, 3); b.it('books', 11.4, 6.1, 0, 4); b.it('plant', 7.6, 2.4, 0, 5); b.it('suitcase', 0.6, 3.3, 0, 6); b.it('box', 11.3, 2.4, 0, 7);
      } },
    { n: '打雷的晚上', who: '钢琴老师林老师', line: '「钢琴一碰就响……等打雷的时候搬！」', goal: '打雷那几秒最吵都没人听到', tip: '闪电一亮就快快搬，雷停了就轻轻走', th: 'n4', tl: 260, gd: 150,
      make(b) {
        b.hs(11, 9, 2.2); b.room(0, 0, 5.4, 5, 'studio'); b.room(5.4, 0, 11, 4.2, 'carpet'); b.room(5.4, 4.2, 11, 9, 'wood'); b.room(0, 5, 5.4, 9, 'tile'); b.wall('x', 5, 0, 5.4, { g: [[1.9, 4.3]] }); b.wall('z', 5.4, 0, 9, { g: [[6, 8]] }); b.wall('x', 4.2, 5.4, 11, { g: [[6.2, 7.9]] });
        b.thunder(21); b.loud(1.5); b.fur('bed', 9.7, 1.25); b.guard('boss', [[9.7, 2.9], [7, 3], [7, 5.6], [9, 7], [4, 7], [3, 3.6]], { sl: 1 }); b.guard('boss', [[9.6, 7.6, 4], [7, 6, 2], [3.2, 6.8, 2], [3, 3.4, 2], [3.2, 6.8]], { m: 4 }); b.creak(0.2, 5.2, 5.2, 6.1); b.creak(5.6, 6, 7, 8); b.closet(4.95, 1.6, 270); b.closet(0.45, 8, 90); b.closet(10.55, 5.4, 270); b.rug(1, 1.6, 2.8, 2, '#8f6fd0', '#f0e2ff', '#ffc94d');
        b.it('piano', 2, 0.9, 0, 1); b.it('violin', 0.6, 3.9, 0, 1); b.it('metro', 4.6, 0.6, 0, 1); b.it('teapot', 10.3, 8.4, 0, 1); b.it('lamp', 6, 8.4, 0, 1); b.it('guitar', 0.6, 2.4, 0, 2); b.it('radio', 8.6, 4.8, 0, 3); b.it('table', 8.6, 7.6, 0, 4); b.it('books', 4.7, 3.6, 0, 5); b.it('vase', 10.4, 6.6, 0, 6); b.it('box', 0.6, 0.6, 0, 7);
      } },
    { n: '仓库保安', who: '网店老板阿明', line: '「货被锁在仓库，明天要寄！」', goal: '手电筒照很远：躲在货架后面走', tip: '保安走固定的路，数他的拍子', th: 'n3', tl: 255, gd: 150,
      make(b) {
        b.hs(14, 9, 5.9); b.room(0, 0, 14, 9, 'lobby'); b.rack(2.2, 2.4, 3); b.rack(8.8, 2.4, 3); b.rack(2.2, 5.6, 3); b.rack(8.8, 5.6, 3); b.rack(7, 1, 2, 90);
        b.guard('guard', [[7, 4, 1.5], [12.9, 4, 1], [12.9, 7.4, 1.2], [7, 7.4, 0.5], [1, 7.4, 1.2], [1, 4, 1]]); b.guard('guard', [[1, 1.2, 1.5], [6, 1.2, 1], [6, 4], [1, 4, 1]], { m: 5 }); b.look(3.2, 11.3); b.closet(13.55, 1.4, 270); b.closet(0.45, 5.6, 90); b.closet(7, 0.45); b.fur('crate', 3.2, 3); b.fur('crate', 10.4, 6.2); b.fur('crate', 4.2, 6.2);
        b.it('washer', 12.4, 0.7, 0, 1); b.it('tv', 10.3, 1.6, 0, 1); b.it('box', 3.6, 1.6, 0, 1); b.it('box', 3.4, 4.9, 0, 1); b.it('box', 10.6, 4.9, 0, 1); b.it('suitcase', 1, 2.6, 0, 2); b.it('shelf', 3.2, 8.5, 0, 3); b.it('box', 9.4, 3.1, 0, 4); b.it('fan', 11.2, 8.3, 0, 4); b.it('duck', 0.7, 0.7, 0, 6); b.it('box', 13.3, 8.3, 0, 7);
      } },
    { n: '锁上的书房', who: '写小说的阿珍', line: '「我写了三年的稿，锁在书房里！」', goal: '先找到钥匙 🔑，拿去红色的门', tip: '钥匙一个人拿就好，其他人先搬别的', th: 'n2', tl: 265, gd: 155,
      make(b) {
        b.hs(12, 9, 4.9); b.room(0, 0, 4, 9, 'kitchen'); b.room(4, 0, 8, 9, 'wood'); b.room(8, 0, 12, 4.6, 'carpet'); b.room(8, 4.6, 12, 9, 'tile'); b.wall('z', 4, 0, 9, { g: [[1.2, 3.2], [6, 7.8]] }); b.wall('z', 8, 0, 9, { g: [[1.2, 3.4], [6, 7.8]] }); b.wall('x', 4.6, 8, 12);
        b.lock('z', 8, 1.2, 3.4, { x0: 8, z0: 0, x1: 12, z1: 4.6 }); b.it('key', 0.7, 0.7, 0, 1); b.guard('boss', [[6, 4.6, 2], [6, 2.2, 1], [2, 2.2, 3], [2, 6.8, 2], [6, 6.8, 1], [10, 6.8, 3], [6, 6.8]]); b.guard('boss', [[10, 7.6, 3], [6, 7], [6, 2.4, 2], [2, 2.4, 1], [6, 2.4], [6, 7]], { m: 5 }); b.creak(4.3, 4, 7.7, 5); b.closet(4.45, 4.5, 90); b.closet(0.45, 4.6, 90); b.closet(9.2, 5.05); b.closet(11.55, 2.6, 270); b.fur('sink', 1.8, 0.45); b.fur('stove', 2.8, 0.45);
        b.it('desk', 10.4, 0.6, 0, 1); b.it('books', 9.2, 0.6, 0, 1); b.it('books', 11.4, 3.9, 0, 1); b.it('pot', 0.6, 8.4, 0, 1); b.it('lamp', 11.4, 8.3, 0, 1); b.it('box', 7.4, 0.6, 0, 2); b.it('shelf', 9.9, 4, 0, 3); b.it('teapot', 3.4, 4.6, 0, 4); b.it('radio', 9, 8.4, 0, 5); b.it('stool', 7.5, 8.4, 0, 6); b.it('box', 11.4, 5.4, 0, 7);
      } },
    { n: '两个保安一只狗', who: '整栋楼的租客', line: '「一层楼的东西都被他扣起来了！」', goal: '一个把风、一个丢骨头，其他人搬', tip: '两个保安会错开，空档很短', th: 'n4', tl: 280, gd: 170,
      make(b) {
        b.hs(14, 9, 5.9); b.room(0, 0, 4.6, 9, 'carpet'); b.room(4.6, 0, 9.4, 9, 'lobby'); b.room(9.4, 0, 14, 9, 'wood'); b.wall('z', 4.6, 0, 9, { g: [[1.2, 3.2], [6, 8]] }); b.wall('z', 9.4, 0, 9, { g: [[1.2, 3.2], [6, 8]] });
        b.guard('guard', [[7, 2.2, 1], [2.4, 2.2, 1.5], [2.4, 7, 1.5], [7, 7, 0.5]]); b.guard('guard', [[11.6, 7, 1.5], [7, 7, 0.5], [7, 2.2, 1], [11.6, 2.2, 1.5]], { m: 4 }); b.guard('dog', [[11.6, 4.4, 4], [11.6, 2.2, 2], [11.6, 7, 3]], { m: 2 }); b.it('bone', 3.6, 10.6, 0, 1); b.it('bone', 3.1, 11.2, 0, 5); b.look(11, 11.3); b.closet(0.45, 4.6, 90); b.closet(4.15, 4.6, 270); b.closet(9.85, 4.6, 90); b.closet(13.55, 4.6, 270); b.closet(7, 0.45); b.rack(7, 4, 2, 90);
        b.it('sofa', 2.3, 0.75, 0, 1); b.it('lamp', 0.6, 8.3, 0, 1); b.it('tv', 13.3, 0.8, 0, 1); b.it('guitar', 13.3, 8.3, 0, 1); b.it('box', 5.3, 0.7, 0, 1); b.it('fridge', 10.2, 0.7, 0, 3); b.it('teddy', 0.6, 2.8, 0, 2); b.it('plant', 8.8, 0.7, 0, 4); b.it('suitcase', 13.3, 6.4, 0, 4); b.it('box', 3.9, 8.4, 0, 5); b.it('painting', 10.4, 8.5, 0, 6); b.it('books', 4, 0.6, 0, 7);
      } },
    { n: '房东的大宅', who: '存了十年钱的阿婆', line: '「我的嫁妆，他说是他的！」', goal: '钥匙、电箱、红线：分头做，大声喊', tip: '房东睡在里面，不要太吵', th: 'n4', tl: 300, gd: 185,
      make(b) {
        b.hs(15, 10, 6.4); b.room(0, 0, 5, 5, 'kitchen'); b.room(5, 0, 10, 5, 'studio'); b.room(10, 0, 15, 5, 'carpet'); b.room(0, 5, 5, 10, 'tile'); b.room(5, 5, 10, 10, 'wood'); b.room(10, 5, 15, 10, 'carpet'); b.wall('x', 5, 0, 15, { g: [[1.6, 3.6], [6.5, 8.7], [11.4, 13.4]] }); b.wall('z', 5, 0, 10, { g: [[1.4, 3.4], [6.6, 8.6]] }); b.wall('z', 10, 0, 10, { g: [[6.6, 8.6]] });
        b.lock('x', 5, 11.4, 13.4, { x0: 10, z0: 0, x1: 15, z1: 5 }); b.it('key', 0.7, 0.7, 0, 1); b.laser(6.5, 5, 8.7, 5); b.panel(0.9, 9.2); b.panel(5.8, 0.9, { x: 2 }); b.cam(5.25, 5.25, 48, 30, 9, { m: 3 }); b.guard('boss', [[13.6, 8.2], [11, 7.6], [7.5, 7.6], [7.5, 3], [2.5, 2.5], [2.5, 7.6], [7.5, 7.6]], { sl: 1 }); b.fur('bed', 14, 6.6); b.guard('guard', [[2.5, 7.6, 2], [7.5, 7.6, 1], [11.4, 7.6, 1.5], [7.5, 7.6], [2.5, 7.6], [2.5, 2.6, 2]]); b.guard('boss', [[7.5, 2.4, 4], [2.6, 2.4, 3]], { m: 5 }); b.look(3.4, 12.3); b.closet(3.4, 5.45); b.closet(0.45, 3.2, 90); b.closet(9.55, 6, 270); b.closet(9.55, 2.4, 270); b.closet(10.45, 9.2, 90);
        b.it('clock', 12.2, 0.6, 0, 1); b.it('vase', 10.8, 0.7, 0, 1); b.it('teapot', 14.3, 3.8, 0, 1); b.it('painting', 8.2, 0.5, 0, 1); b.it('pot', 3.9, 0.6, 0, 1); b.it('fishbowl', 12.1, 9.3, 0, 2); b.it('bed', 13.6, 1.6, 90, 3); b.it('suitcase', 0.7, 6, 0, 3); b.it('violin', 6.9, 3.9, 0, 4); b.it('tv', 5.7, 9.3, 0, 5); b.it('books', 14.3, 0.7, 0, 6); b.it('box', 2, 9.4, 0, 7);
      } },
    { n: '天快亮了', who: '全部客人', line: '「最后一趟！天亮以前全部搬走！」', goal: '全部机关一起来。人人有事做，一直喊', tip: '先关电箱、再引开狗，最后才搬大的', th: 'n5', tl: 330, gd: 210,
      make(b) {
        b.hs(15, 10, 6.4); b.room(0, 0, 5, 10, 'wood'); b.room(5, 0, 10, 4.8, 'studio'); b.room(5, 4.8, 10, 10, 'lobby'); b.room(10, 0, 15, 10, 'carpet'); b.wall('z', 5, 0, 10, { g: [[1.4, 3.4], [6.6, 8.6]] }); b.wall('z', 10, 0, 10, { g: [[1.4, 3.4], [6.6, 8.6]] }); b.wall('x', 4.8, 5, 10, { g: [[6.4, 8.8]] });
        b.laser(10, 1.4, 10, 3.4); b.laser(6.4, 4.8, 8.8, 4.8); b.panel(0.9, 9.2); b.panel(5.8, 0.9, { x: 2 }); b.cam(14.75, 0.25, 132, 30, 9, { m: 3 }); b.look(3.4, 12.3); b.thunder(26); b.creak(5.2, 6.4, 9.8, 7.2); b.guard('guard', [[2.5, 2.4, 1.5], [2.5, 7.6, 1.5], [7.5, 8, 1], [2.5, 7.6]]); b.guard('guard', [[12.5, 7.6, 1.5], [7.5, 8, 0.5], [12.5, 7.6], [12.5, 2.4, 2]], { m: 4 }); b.guard('dog', [[12.5, 5, 4], [12.5, 2.4, 2], [12.5, 8, 3]], { m: 3 }); b.it('bone', 11.2, 12, 0, 1); b.it('bone', 11.9, 12.4, 0, 5); b.closet(0.45, 5, 90); b.closet(4.55, 4.8, 270); b.closet(9.55, 5.8, 270); b.closet(10.45, 4.9, 90); b.closet(14.55, 6, 270); b.closet(9.55, 0.8, 270);
        b.it('piano', 7.6, 0.8, 0, 1); b.it('tv', 14.2, 9.2, 0, 1); b.it('lamp', 0.7, 0.7, 0, 1); b.it('guitar', 13.2, 0.7, 0, 1); b.it('radio', 4.3, 9.3, 0, 1); b.it('sofa', 2.5, 0.75, 0, 3); b.it('fishbowl', 5.8, 3.9, 0, 2); b.it('fridge', 11, 9.4, 0, 4); b.it('suitcase', 14.3, 3.4, 0, 4); b.it('box', 9.2, 3.9, 0, 5); b.it('teddy', 0.6, 3.3, 0, 6); b.it('vase', 12, 0.6, 0, 7);
      } },
  ];

  // ───── 看得到吗 ─────
  const mvnIn = (h, x, z) => { const R = h.L.rooms; for (let i = 0; i < R.length; i++) if (mvrIn(R[i], x, z)) return true; return false; };
  function mvnTall(h) { const L = h.L, op = h.N && h.N.op ? 1 : 0; if (L.tl0 && L.tlO === op) return L.tl0; L.tlO = op; return (L.tl0 = L.cols.filter(c => c.y1 >= 1.1 && c.y1 < 50 && !(c.dyn && op))); } // 挡视线的：墙、高家具、还锁着的门
  function mvnRay(T, x, z, dx, dz, m) { // 从 (x, z) 往 (dx, dz) 看，几米后被挡住
    for (let i = 0; i < T.length; i++) { const c = T[i]; let a = 0, b = m; if (Math.abs(dx) < 1e-6) { if (x <= c.x0 || x >= c.x1) continue; } else { const u = (c.x0 - x) / dx, v = (c.x1 - x) / dx; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (Math.abs(dz) < 1e-6) { if (z <= c.z0 || z >= c.z1) continue; } else { const u = (c.z0 - z) / dz, v = (c.z1 - z) / dz; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (b > a && a < m) m = a; }
    return m;
  }
  const mvnLos = (h, x, z, ax, az) => { const d = Math.hypot(ax - x, az - z); return d < 0.05 || mvnRay(mvnTall(h), x, z, (ax - x) / d, (az - z) / d, d) > d - 0.06; };
  const mvnSees = (h, g, x, z, pr = 0, pa = 0) => { const K = MVN_G[g.k] || g, d = Math.hypot(x - g.x, z - g.z); return d < K.R + pr && (d < 0.95 || Math.abs(mvrAng(Math.atan2(z - g.z, x - g.x) - g.a)) < K.ha + pa) && mvnLos(h, g.x, g.z, x, z); };
  const mvnCamA = (c, t) => c.a + c.sw * Math.sin(Math.max(0, t) * 2 * Math.PI / c.per);
  const mvnThP = h => (h.L.N.th && h.t > 0 ? (h.t + h.L.N.th - 9) % h.L.N.th : 99), mvnTh = h => mvnThP(h) < 6.5; // 打雷：第 9 秒第一次，每 th 秒一次，6.5 秒里面再吵都听不到
  const mvnPwr = h => h.N.pw > h.t, mvnSlot = (h, i) => h.G.ids.filter(id => h.p[id] && h.p[id].hd === i + 1).length;
  function mvnInit(h, G) { // 换关 / 重来
    const N = h.L.N; if (!N) { h.N = null; return; } h.N = { lf: MVN.LIFE, pw: -9, op: 0, al: -99, cc: {}, mc: 0, lk: 0, bc: [], lz: N.las.map(() => 0), c: N.cam.map(() => ({ ga: 0, cd: 0 })), g: N.g.map(q => ({ k: q.k, x: q.pts[0][0], z: q.pts[0][1], a: q.a, m: q.sl ? 4 : 0, sl: q.sl, pts: q.pts, pi: 0, wt: q.sl ? 0 : (q.pts[0][2] || 0) * 0.5, ga: 0, tg: null, lx: 0, lz: 0, sT: -9, tm: 0, vt: Math.random() * 0.08, mv: 0, al: 0 })) };
    h.it.forEach(o => { const q = N.lock; o.lk = q && mvrIn(q.room, o.x, o.z) ? 1 : 0; });
  }

  // ───── 房主：声音、屋主、机关 ─────
  function mvnNoise(h, x, z, a, sure) { // 有声音：声音条上升；近的屋主走过来看
    const N = h.N; if (h.t < 0) return; if (!sure && mvnTh(h)) a *= 0.1; if (!sure && !mvnIn(h, x, z)) a *= 0.35; let near = 99; for (const g of N.g) near = Math.min(near, Math.hypot(g.x - x, g.z - z)); h.nz = Math.min(100, h.nz + a * 0.9 * h.L.N.loud * clamp(1.3 - near / 12, 0.45, 1));
    if (a < 5) return; const r = sure ? 99 : 1.6 + a * 0.24; for (const g of N.g) if (g.m < 3 && Math.hypot(g.x - x, g.z - z) < r) mvnGoSee(h, g, x, z, sure);
  }
  function mvnGoSee(h, g, x, z, al) { const q = mvnInside(h, x, z); g.m = 2; g.lx = q[0]; g.lz = q[1]; g.tm = 0; g.al = al ? 1 : 0; }
  function mvnInside(h, x, z) { if (mvnIn(h, x, z)) return [x, z]; let b = [x, z], bd = 1e9; for (const r of h.L.rooms) { const u = clamp(x, r.x0 + 0.5, r.x1 - 0.5), v = clamp(z, r.z0 + 0.5, r.z1 - 0.5), d = Math.hypot(u - x, v - z); if (d < bd) { bd = d; b = [u, v]; } } return b; } // 屋主不出门：声音在外面就走到最近的屋里
  function mvnWalk(h, g, x, z, sp, dt) { // 屋主走路；回传还差多远
    const w = mvrWay(h, g.x, g.z, x, z), dx = w[0] - g.x, dz = w[1] - g.z, l = Math.hypot(dx, dz), d = Math.hypot(x - g.x, z - g.z); if (l > 0.03) { const da = mvrAng(Math.atan2(dz, dx) - g.a); g.a = mvrAng(g.a + clamp(da, -6.5 * dt, 6.5 * dt)); const s = Math.min(l, sp * dt * (Math.abs(da) > 1.2 ? 0.25 : 1)); g.x += dx / l * s; g.z += dz / l * s; g.mv = s / dt; } return d;
  }
  function mvnCatch(h, id, why) { // 抓到：大家少一条命，那个人回到车子旁边
    const N = h.N; N.lf = Math.max(0, N.lf - 1); N.cc[id] = (N.cc[id] || 0) + 1; mvrStat(h, id).cg = (mvrStat(h, id).cg || 0) + 1; if (mvrLift(h, id)) mvrFree(h, id, 8); mvnHome(h, id); for (const g of N.g) if (g.m === 3 && g.tg === id) { g.m = 6; g.tm = MVN.CAUGHT; g.ga = 0; g.tg = null; } if (id === me.id) N.mc = N.cc[id];
  }
  function mvnHome(h, id) { const p = h.p[id], T = h.L.sp; if (!p) return; p.x = p.gx = T[0] + (Math.random() - 0.5) * 0.8; p.z = p.gz = T[1] + (Math.random() - 0.5) * 0.6; p.y = T[2] || 0; p.vx = p.vz = 0; p.hd = 0; p.tx = null; p.st = 0.9; p.sf = h.t + 3; if (p.b) { p.b.fl = null; p.b.dg = null; } if (id === me.id) { h.cam = null; mvnMsgC(h); } }
  function mvnMsgC(h) { const n = h.N.lf; sfx.lose ? sfx.lose() : sfx.err(); fx.vib([60, 40, 120]); h.shake = 0.6; mvrMsg(n > 0 ? `你被赶出来了！<small>全队还剩 ${'❤️'.repeat(n)}</small>` : '被抓到了！没有命了', 2200); }
  function mvnHost(G, dt) {
    const h = mvr, N = h.N, D = h.L.N, ids = G.ids; h.nz = Math.max(0, h.nz - 6 * dt); N.noT = (N.noT || 0) - dt;
    // 会叫的地板
    if (D.crk.length && N.noT <= 0) { N.noT = 0.25; for (const id of ids) { const p = h.p[id], v = p.mv || 0; if (p.hd || v < MVN.CRK || !D.crk.some(r => mvrIn(r, p.x, p.z))) continue; mvnNoise(h, p.x, p.z, clamp((v - MVN.CRK) * 6 + 4, 4, 17)); N.ck = [p.x, p.z]; N.cn = (N.cn || 0) + 1; } }
    // 电箱、钥匙
    if (D.pan.length && ids.some(id => { const p = h.p[id]; return !p.hd && D.pan.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < 0.78); })) N.pw = h.t + (ids.length <= 2 ? MVN.HOLD1 : MVN.HOLD); const off = mvnPwr(h);
    if (D.lock && !N.op) for (const id of ids) { const o = mvrLift(h, id); if (o && o.k === 'key' && Math.hypot(h.p[id].x - D.lock.x, h.p[id].z - D.lock.z) < 1.6) { N.op = 1; mvrFree(h, id, 9); break; } }
    // 摄像头、红外线
    D.cam.forEach((c, i) => { const s = N.c[i]; s.cd = Math.max(0, s.cd - dt); if (off || s.cd > 0) { s.ga = Math.max(0, s.ga - dt); return; } const A = { x: c.x, z: c.z, a: mvnCamA(c, h.t), R: c.R, ha: c.ha }; let see = null; for (const id of ids) { const p = h.p[id]; if (!p.hd && mvnIn(h, p.x, p.z) && mvnSees(h, A, p.x, p.z)) see = p; } s.ga = clamp(s.ga + (see ? dt / 0.9 : -dt * 0.7), 0, 1); if (s.ga >= 1) { s.ga = 0; s.cd = 7; mvnAlarm(h, see.x, see.z); } });
    D.las.forEach((l, i) => { N.lz[i] = Math.max(0, N.lz[i] - dt); if (off || N.lz[i] > 0) return; for (const id of ids) { const p = h.p[id]; if (!p.hd && mvnSeg(l, p.x, p.z) < 0.2) { N.lz[i] = 5; mvnAlarm(h, p.x, p.z); break; } } });
    for (const g of N.g) mvnGuard(h, g, ids, dt);
    if (h.nz >= 100) { const s = N.g.filter(g => g.m === 4); h.nz = 40; h.wn++; const q = N.ns || [h.L.sp[0], h.L.sp[1]]; for (const g of s.length ? s : N.g) if (g.m !== 3 && g.m !== 6) { mvnGoSee(h, g, q[0], q[1], 1); if (g.sl) g.up = h.t + 17; } }
  }
  const mvnSeg = (l, x, z) => { const dx = l.x1 - l.x0, dz = l.z1 - l.z0, k = clamp(((x - l.x0) * dx + (z - l.z0) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(l.x0 + dx * k - x, l.z0 + dz * k - z); };
  function mvnAlarm(h, x, z) { h.N.al = h.t; h.N.an = (h.N.an || 0) + 1; h.N.ns = [x, z]; mvnNoise(h, x, z, 55, 1); }
  function mvnGuard(h, g, ids, dt) { // 一个屋主：0 巡逻 1 停下来看 2 去看声音 3 追 4 睡觉 5 回床 6 抓到人、发呆 7 啃骨头
    const K = MVN_G[g.k], N = h.N; g.mv = 0; g.ga = Math.max(0, g.ga); g.vt -= dt; const dog = g.k === 'dog';
    if (g.m === 4) { g.ga = 0; return; } if (g.m === 6) { g.tm -= dt; if (g.tm <= 0) { g.m = g.sl && !(g.up > h.t) ? 5 : 0; g.wt = 0.6; } return; }
    if (g.m === 7) { const o = h.it[g.bn]; g.tm -= dt; g.ga = 0; if (!o || o.st !== 0 || g.tm <= 0) { N.bc[g.bn] = h.t + 9; if (o) o.mvd = 0; g.m = 0; g.wt = 1; } return; }
    if (dog && g.m !== 2.5) for (let i = 0; i < h.it.length; i++) { const o = h.it[i]; if (o.k !== 'bone' || o.st !== 0 || !o.mvd || N.bc[i] > h.t || !mvnIn(h, o.x, o.z) || Math.hypot(o.x - g.x, o.z - g.z) > 6) continue; g.m = 2.5; g.bn = i; g.ga = 0; g.tg = null; g.tm = 9; break; }
    if (g.m === 2.5) { const o = h.it[g.bn]; g.tm -= dt; if (!o || o.st !== 0 || g.tm < 0) { g.m = 0; return; } if (mvnWalk(h, g, o.x, o.z, 2.8, dt) < 0.55) { g.m = 7; g.tm = MVN.CHEW; } return; }
    // 看人
    if (g.vt <= 0) { const q = 0.08 - g.vt; g.vt = 0.08; let b = null, bd = 99; for (const id of ids) { const p = h.p[id]; if (!p || p.hd || p.sf > h.t || !mvnIn(h, p.x, p.z)) continue; const ch = g.m === 3 && g.tg === id, d = Math.hypot(p.x - g.x, p.z - g.z); if (ch ? d < K.R + 2.5 && mvnLos(h, g.x, g.z, p.x, p.z) : mvnSees(h, g, p.x, p.z)) { if (d - (ch ? 2 : 0) < bd) { bd = d - (ch ? 2 : 0); b = id; } } }
      if (b) { const p = h.p[b], d = Math.hypot(p.x - g.x, p.z - g.z); g.lx = p.x; g.lz = p.z; g.sT = h.t; if (g.m !== 3) { g.ga = Math.min(1, g.ga + q / K.T * clamp(1.55 - d / K.R, 0.5, 1.5)); if (g.ga > 0.3) { g.m = 1; g.wt = Math.max(g.wt, 0.9); g.fa = Math.atan2(p.z - g.z, p.x - g.x); } if (g.ga >= 1) { g.m = 3; g.tg = b; g.ch0 = h.t; N.sn = (N.sn || 0) + 1; } } else if (g.tg !== b) g.tg = b; } else if (g.m !== 3) g.ga = Math.max(0, g.ga - q * 0.45); }
    if (g.m === 3) { const p = h.p[g.tg]; if (!p || h.t - g.sT > 1.6 || p.hd || !mvnIn(h, p.x, p.z)) { const q = mvnInside(h, g.lx, g.lz); g.m = 2; g.lx = q[0]; g.lz = q[1]; g.tm = 0; g.al = 1; g.ga = 0.25; g.tg = null; return; }
      const d = Math.hypot(p.x - g.x, p.z - g.z); if (dog) { if (d > 1.5) mvnWalk(h, g, p.x, p.z, K.v, dt); else g.a = Math.atan2(p.z - g.z, p.x - g.x); g.bk = (g.bk || 0) - dt; if (g.bk <= 0) { g.bk = 0.75; N.wf = (N.wf || 0) + 1; N.ns = [g.x, g.z]; mvnNoise(h, g.x, g.z, 15); } return; }
      mvnWalk(h, g, p.x, p.z, K.v * (h.t - g.ch0 < 0.45 ? 0 : 1), dt); if (d < 0.78 && h.t - g.ch0 > 0.45) mvnCatch(h, g.tg); return; }
    if (g.m === 2) { const d = mvnWalk(h, g, g.lx, g.lz, g.al ? 2.5 : 1.9, dt); g.tm += dt; if (d < 0.7 || g.tm > 11) { g.m = 1; g.wt = 2.4; g.fa = null; g.a0 = g.a; g.al = 0; } return; }
    if (g.m === 1) { g.wt -= dt; if (g.fa != null) g.a = mvrAng(g.a + clamp(mvrAng(g.fa - g.a), -3.4 * dt, 3.4 * dt)); else g.a = mvrAng(g.a0 + Math.sin((2.4 - g.wt) * 2.4) * 1.1); if (g.wt <= 0) { g.fa = null; g.m = g.sl && !(g.up > h.t) ? 5 : 0; g.wt = 0; } return; }
    if (g.m === 5) { const q = g.pts[0]; if (mvnWalk(h, g, q[0], q[1], 1.5, dt) < 0.4) { g.m = 4; g.x = q[0]; g.z = q[1]; g.pi = 0; } return; }
    if (g.sl && !(g.up > h.t)) { g.m = 5; return; } if (g.wt > 0) { g.wt -= dt; g.a = mvrAng(g.a + Math.sin(h.t * 1.7) * 0.9 * dt); return; }
    const q = g.pts[(g.pi + 1) % g.pts.length]; if (mvnWalk(h, g, q[0], q[1], K.w, dt) < 0.35) { g.pi = (g.pi + 1) % g.pts.length; g.wt = q[2] || 0; }
  }
  // ───── 柜子 ─────
  function mvnNearCl(h, p) { let b = -1, bd = 1.25; const C = h.L.N.cl; for (let i = 0; i < C.length; i++) { const d = Math.hypot(C[i].fx - p.x, C[i].fz - p.z); if (d < bd) { bd = d; b = i; } } return b; }
  function mvnHide(h, p, i) { if (mvnSlot(h, i) >= 2) return false; const it = mvrLift(h, p.id); if (it && MVR_K[it.k].big) mvrLetGo(h, p.id); const C = h.L.N.cl[i]; p.hd = i + 1; p.x = C.x; p.z = C.z; p.a = Math.atan2(Math.cos(C.a), Math.sin(C.a)); p.vx = p.vz = p.ux = p.uz = p.mv = 0; p.gx = p.x; p.gz = p.z; p.hs = h.t; return true; }
  function mvnOut(h, p) { const C = h.L.N.cl[p.hd - 1]; p.hd = 0; if (!C) return; p.x = p.gx = C.fx; p.z = p.gz = C.fz; p.sq = 1; }
  function mvnHideBtn() { const h = mvr, G = mvrG(); if (!h || !h.N || !G || !h.inG || G.ph !== 'play' || h.t < 0 || h.auto) return; const p = h.me; if (p.hd) { mvnOut(h, p); sfx.pop(); mvrNow(); return; } const i = mvnNearCl(h, p); if (i < 0 || p.st > 0) return; if (!mvnHide(h, p, i)) { mvrMsg('柜子挤满了！', 1000); sfx.err(); return; } sfx.cush(0.5); fx.vib(20); mvrNow(); }

  // ───── 电脑：看到危险会停、会躲、会跑出门 ─────
  function mvnKnow(h, p, g) { const d = Math.hypot(g.x - p.x, g.z - p.z); return h.N.lk || d < 3.6 || (d < 9.5 && mvnLos(h, p.x, p.z, g.x, g.z)); } // 有人把风 = 大家都听得到他喊
  function mvnDanger(h, p) { // 0 没事 1 等一下 2 快跑
    let r = 0; const u = Math.hypot(p.lu || 0, p.lv || 0), ax = p.x + (u ? p.lu / u : 0) * 1.5, az = p.z + (u ? p.lv / u : 0) * 1.5, out = !mvnIn(h, p.x, p.z); if (out && !mvnIn(h, ax, az)) return 0;
    for (const g of h.N.g) { if (g.m === 4 || g.m >= 6 || g.m === 2.5 || !mvnKnow(h, p, g)) continue; const d = Math.hypot(g.x - p.x, g.z - p.z), K = MVN_G[g.k]; if (out) { if (d < 4.2 || mvnSees(h, g, ax, az, 0.5, 0.2)) r = Math.max(r, 1); continue; } if (g.m === 3 && (g.tg === p.id || d < 3.2)) return 2; if (mvnSees(h, g, p.x, p.z, 0.6, 0.3) || (d < 1.9 && mvnLos(h, g.x, g.z, p.x, p.z))) return 2; if (mvnSees(h, g, ax, az, 0.5, 0.25) || ((g.m === 2 || g.m === 0) && d < K.R * 0.9 && Math.abs(mvrAng(Math.atan2(p.z - g.z, p.x - g.x) - g.a)) < 1 && mvnLos(h, g.x, g.z, p.x, p.z))) r = Math.max(r, 1); }
    return r;
  }
  function mvnRefuge(h, p) { // 躲去哪里：柜子、看不到的角落、门外
    const n = h.nav, q = mvrNear(n, p.x, p.z), T = h.L.truck, G = h.N.g.filter(g => g.m !== 4 && g.m < 6 && mvnKnow(h, p, g)); let best = null; const way = (x, z) => { const k = mvrNear(n, x, z), F = mvrField(h, p.x, p.z, k); return F[k] * n.C; }, risk = (x, z) => { let s = 0; for (const g of G) { const d = Math.hypot(g.x - x, g.z - z), d0 = Math.hypot(g.x - p.x, g.z - p.z), w = mvrWay(h, p.x, p.z, x, z), l = Math.hypot(w[0] - p.x, w[1] - p.z) || 1, c = ((w[0] - p.x) * (g.x - p.x) + (w[1] - p.z) * (g.z - p.z)) / l / (d0 || 1); if (c > 0.3 && d0 < 6) s += 7 * c; if (d < 1.6) s += 5; } return s; };
    const put = (x, z, c, k) => { const d = way(x, z); if (d > 40) return; const s = d + k + risk(x, z); if (!best || s < best.s) best = { s, x, z, c, t: h.t }; }; h.L.N.cl.forEach((c, i) => { if (mvnSlot(h, i) < 2 && Math.hypot(c.fx - p.x, c.fz - p.z) < 8) put(c.fx, c.fz, i, 0); }); put(T.door[0], T.door[1], -1, -0.5);
    for (let i = 0; i < 14; i++) { const a = i * 2.4 + p.x, r = 1.6 + (i % 4) * 1.1, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (!mvnIn(h, x, z) || n.cl[mvrCell(n, x, z)] < 0.35 || G.some(g => Math.hypot(g.x - x, g.z - z) < 7.5 && mvnLos(h, g.x, g.z, x, z))) continue; put(x, z, -1, 2.2); } return best;
  }
  function mvnBrain(h, p, dt) {
    const b = mvrBr(p), N = h.N, D = h.L.N, t = h.t, id = p.id, G = h.G, sl = h.slop || 0; p.ux = p.uz = 0; if (p.st > 0 || t < 0 || G.ph !== 'play') return; if (!h.nav) return;
    if (p.hd) { if (t < (b.hu || 0)) return; const nr = N.g.some(g => g.m !== 4 && g.m < 6 && Math.hypot(g.x - p.x, g.z - p.z) < (g.m === 3 || g.m === 2 ? 5.5 : 4) && (Math.abs(mvrAng(Math.atan2(p.z - g.z, p.x - g.x) - g.a)) < 1.7 || Math.hypot(g.x - p.x, g.z - p.z) < 2)); if (!nr || t - p.hs > 15) mvnOut(h, p); else b.hu = t + 0.35 + Math.random() * 0.3; b.fl = null; b.dg = 0; return; }
    if (t >= (b.dt || 0)) { b.dt = t + (0.16 + sl * 0.5) * (0.7 + Math.random() * 0.6); b.dg = Math.random() < sl * 0.5 ? b.dg || 0 : mvnDanger(h, p); }
    const it = mvrLift(h, id), big = it && MVR_K[it.k].big;
    if (b.dg === 2 && !b.fl) { b.fl = mvnRefuge(h, p); b.ft = t; if (b.fl && big) { b.no[h.cl[id].i] = t + 2.5; mvrLetGo(h, id); } if (b.fl && isBot(id) && Math.random() < 0.5) mvrSay(id, MVN.SAY[1], 1); }
    if (b.fl) { const f = b.fl; if (b.dg === 2 && t - f.t > 1.1) b.fl = mvnRefuge(h, p) || f; const d = mvrGo(h, p, b.fl.x, b.fl.z); if (b.fl.c >= 0 && d < 0.75) { if (!mvnHide(h, p, b.fl.c)) b.fl = null; else if (p.id === me.id) mvrNow(); return; } if ((d < 0.5 && b.dg < 2) || (b.dg === 0 && t - b.ft > 1.6) || t - b.ft > 11) { b.fl = null; b.hold = t + 0.5; } p.lu = p.ux; p.lv = p.uz; return; }
    if (b.hold > t && b.dg) return;
    if (!mvnJob(h, p, b, it, dt)) mvrBrain(h, p, dt); let u = Math.hypot(p.ux, p.uz); if (u > 0.05) { p.lu = p.ux; p.lv = p.uz; }
    if (b.dg === 1 && u > 0.1) { b.wt = (b.wt || 0) + dt; if (b.wt < 8 && !(b.ig > t)) { p.ux = p.uz = 0; if (big) it.hw = t + 0.3; b.t0 += dt; return; } if (b.wt >= 8) { b.ig = t + 2.5; b.wt = 0; } } else if (b.dg === 0) b.wt = Math.max(0, (b.wt || 0) - dt);
    if (big && it.hw > t && !(b.ig > t)) { p.ux = p.uz = 0; return; } // 一起抬的人说等，大家都等
    if (!mvnPwr(h) && u > 0.1) for (const l of D.las) { const s = big ? it : p, v = Math.hypot(p.ux, p.uz) || 1, e = big ? 1.9 : 0.9, d0 = mvnSeg(l, s.x, s.z); if (d0 > e + 0.6 || mvnSeg(l, s.x + p.ux / v * 0.5, s.z + p.uz / v * 0.5) > d0 - 0.05) continue; b.lw = (b.lw || 0) + dt; b.t0 += dt; if (b.lw < 30) { p.ux = p.uz = 0; if (G.ids.length <= 2 && b.lw > 0.4) b.pq = 1; if (b.lw - dt < 2 && b.lw >= 2 && isBot(id)) mvrSay(id, '踩电箱！', 1); } return; } if (b.lw && mvnPwr(h)) b.lw = 0;
    if (!mvnTh(h)) { const s = big ? it : p; if (D.crk.some(r => mvrIn(r, s.x, s.z, big ? 0.9 : 0.35)) && Math.random() >= sl * 0.25) { u = Math.hypot(p.ux, p.uz); const m = big ? 0.66 : it ? 0.48 : 0.43; if (u > m) { p.ux *= m / u; p.uz *= m / u; } } }
  }
  function mvnJob(h, p, b, it, dt) { // 特别的工作：踩电箱、拿钥匙、丢骨头。回传 1 = 我在做
    const N = h.N, D = h.L.N, ids = h.G.ids, ai = ids.filter(id => h.p[id].ai || h.auto), me2 = p.id, n = ids.length; b.op = 0;
    if (D.pan.length) { const need = (D.las.length || D.cam.length) && h.it.some(o => o.st !== 4 && !MVR_K[o.k].tool), man = ids.some(id => !h.p[id].ai && !h.auto && D.pan.some(q => Math.hypot(q[0] - h.p[id].x, q[1] - h.p[id].z) < 0.9)); if (n >= 3 && need && !man && ai[ai.length - 1] === me2) { b.op = 1; if (it) { mvrLetGo(h, me2); return 1; } const q = D.pan[0]; if (mvrGo(h, p, q[0], q[1]) < 0.35) p.ux = p.uz = 0; return 1; }
      if (n <= 2 && b.pq) { if (mvnPwr(h) && N.pw - h.t > MVN.HOLD1 - 1.5) { b.pq = 0; b.lw = 0; return 0; } if (it && MVR_K[it.k].big) { b.no[h.cl[me2].i] = h.t + 1; mvrLetGo(h, me2); return 1; } let q = null, bd = 1e9; for (const e of D.pan) { const k = mvrNear(h.nav, p.x, p.z), F = mvrField(h, e[0], e[1], k), blk = D.las.some(l => mvnSplit(l, p.x, p.z, e[0], e[1])); const d = F[k] + (blk ? 400 : 0); if (d < bd) { bd = d; q = e; } } mvrGo(h, p, q[0], q[1]); return 1; } }
    if (D.lock && !N.op) { const i = h.it.findIndex(o => o.k === 'key'), o = h.it[i]; if (it === o) { mvrGo(h, p, D.lock.x, D.lock.z); return 1; } if (o.st === 1 && o.by[0]) { /* 别人拿着 */ } else if (!it && ai.find(id => !(h.p[id].b && h.p[id].b.op) && h.cl[id].i < 0) === me2) { if (mvrGo(h, p, o.x, o.z) < 0.85) mvrDo(h, me2, i, 0); return 1; } }
    const dog = N.g.find(g => g.k === 'dog'); if (dog) { const mine = it && it.k === 'bone'; if (dog.m === 7 || dog.m === 2.5) { if (mine) { mvrLetGo(h, me2); return 1; } return 0; }
      if (mine) { const d = Math.hypot(dog.x - p.x, dog.z - p.z); if (d < 4.6 && mvnLos(h, p.x, p.z, dog.x, dog.z)) { const a = Math.atan2(dog.z - p.z, dog.x - p.x); p.a += mvrAng(a - p.a) * Math.min(1, dt * 14); if (Math.abs(mvrAng(a - p.a)) < 0.12) { const v = mvrTossV(it, 0.15), k = clamp(d / 3.6, 0.3, 1); mvrLetGo(h, me2, { vx: Math.cos(p.a) * v[0] * k, vy: v[1] * k, vz: Math.sin(p.a) * v[0] * k }); } return 1; } mvrGo(h, p, dog.x, dog.z); b.dg = b.dg === 2 && d > 3 ? 1 : b.dg; return 1; }
      if (!it && ai.find(id => !(h.p[id].b && h.p[id].b.op) && h.cl[id].i < 0 && !(h.p[id].b && h.p[id].b.fl)) === me2 && !ids.some(id => { const o = mvrLift(h, id); return o && o.k === 'bone'; })) { let k = -1, bd = 1e9; h.it.forEach((o, i) => { if (o.k !== 'bone' || o.st !== 0 || (N.bc[i] || 0) > h.t) return; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; k = i; } }); if (k >= 0) { const o = h.it[k]; if (mvrGo(h, p, o.x, o.z) < 0.85) mvrDo(h, me2, k, 0); return 1; } } }
    return 0;
  }
  const mvnSplit = (l, x, z, a, c) => (l.x0 === l.x1 ? (x - l.x0) * (a - l.x0) < 0 : (z - l.z0) * (c - l.z0) < 0);
  function mvnHear(h, id, s) { // 喊话：电脑听得懂
    const G = h.G, i = h.cl[id] ? h.cl[id].i : -1, bots = G.ids.filter(o => o !== id && h.p[o].ai && mvrMine(h, o)); if (s === MVN.SAY[0] || s === MVN.SAY[1]) for (const o of bots) { const b = mvrBr(h.p[o]), p = h.p[o]; if (p.hd || !mvnIn(h, p.x, p.z)) continue; if (s === MVN.SAY[1]) { b.dg = 2; b.dt = h.t + 1; } else { b.dg = 1; b.dt = h.t + 1.4; } } else if (s === MVN.SAY[2]) for (const o of bots) { const b = mvrBr(h.p[o]); b.fl = null; b.dg = 0; b.hu = 0; b.hold = 0; if (h.p[o].hd) mvnOut(h, h.p[o]); } else if (s === MVN.SAY[4] && i >= 0) { for (const o of bots) if (h.cl[o].i === i) h.p[o].slow = 3; }
  }

  // ───── 网络 ─────
  const mvnPack = h => { const N = h.N; return { l: N.lf, w: mvr2(Math.max(-1, N.pw - h.t)), o: N.op, n: [N.an || 0, N.sn || 0, N.wf || 0, N.cn || 0], k: N.ck ? N.ck.map(mvr2) : 0, c: N.c.map(c => [mvr2(c.ga), mvr2(c.cd)]), z: N.lz.map(mvr2), q: N.cc, g: N.g.map(g => [mvr2(g.x), mvr2(g.z), mvr2(g.a), g.m, mvr2(g.ga), g.pi, g.tg ? h.G.ids.indexOf(g.tg) : -1, mvr2(Math.max(0, g.wt || 0)), g.up > h.t ? mvr2(g.up - h.t) : 0, mvr2(g.tm || 0), mvr2(g.lx || 0), mvr2(g.lz || 0), g.bn == null ? -1 : g.bn]) }; };
  function mvnUnpack(h, m) { // 客人：拿房主算的
    const N = h.N; if (!N || !m) return; const was = N.lf; N.lf = m.l; N.pw = h.t + m.w; N.op = m.o; N.an = m.n[0]; N.sn = m.n[1]; N.wf = m.n[2]; N.cn = m.n[3]; if (m.k) N.ck = m.k; (m.c || []).forEach((a, i) => { if (N.c[i]) { N.c[i].ga = a[0]; N.c[i].cd = a[1]; } }); N.lz = m.z || N.lz; N.cc = m.q || {}; if (h.inG && (N.cc[me.id] || 0) > N.mc) { N.mc = N.cc[me.id]; if (was >= N.lf) { const c = h.cl[me.id]; if (c && c.i >= 0) h.cl[me.id] = { q: c.q + 1, i: -1, h: 0, at: performance.now() }; mvnHome(h, me.id); } }
    m.g.forEach((a, i) => { const g = N.g[i]; if (!g) return; mvrGlide(g, a[0], a[1], 0, a[2]); g.m = a[3]; g.ga = a[4]; g.pi = a[5]; g.tg = a[6] >= 0 ? h.G.ids[a[6]] : null; g.wt = a[7]; g.up = a[8] ? h.t + a[8] : 0; g.tm = a[9]; g.lx = a[10]; g.lz = a[11]; g.bn = a[12] < 0 ? null : a[12]; g.sT = h.t; });
  }
  function mvnSmooth(h, dt, now) { if (!h.N || role === 'host') return; for (const g of h.N.g) { if (g.tx == null) continue; const age = Math.min(0.3, (now - g.nt) / 1000), k = 1 - Math.exp(-dt * 11), ox = g.x, oz = g.z; g.x += (g.tx + (g.nvx || 0) * age - g.x) * k; g.z += (g.tz + (g.nvz || 0) * age - g.z) * k; g.a = mvrAng(g.a + mvrAng(g.ta - g.a) * k); g.mv = Math.hypot(g.x - ox, g.z - oz) / Math.max(dt, 0.004); } }
  const mvnKeep = h => ({ l: h.N.lf, o: h.N.op, q: h.N.cc }), mvnBack = (h, o) => { if (!o || !h.N) return; h.N.lf = o.l; h.N.op = o.o; h.N.cc = o.q || {}; h.N.mc = h.N.cc[me.id] || 0; if (h.L.roomsOut) return; };

  // ───── 特效和字 ─────
  function mvnDiff(h) { // 状态变了 → 声音、泡泡、提示
    const N = h.N, s = N.sv || (N.sv = { lf: N.lf, an: N.an || 0, sn: N.sn || 0, wf: N.wf || 0, cn: N.cn || 0, wn: h.wn, op: N.op, th: 0, pw: 0, m: N.g.map(g => g.m) });
    if (N.lf < s.lf) { const id = Object.keys(N.cc).find(k => N.cc[k] > ((s.cc || {})[k] || 0)); if (id && id !== me.id) { mvrMsg(`${esc(pname(id))} 被赶出来了！<small>全队还剩 ${N.lf ? '❤️'.repeat(N.lf) : '0 条命'}</small>`, 2000); sfx.err(); } h.lfT = h.t; } s.lf = N.lf; s.cc = { ...N.cc };
    if ((N.an || 0) > s.an) { N.alT = h.t; sfx.err(); sfx.boom(); fx.vib([60, 50, 60]); mvrMsg('🚨 警报响了！快躲起来', 1800); } s.an = N.an || 0;
    if ((N.sn || 0) > s.sn) { sfx.drum(); fx.vib(50); } s.sn = N.sn || 0; if ((N.wf || 0) > s.wf) { const d = N.g.find(g => g.k === 'dog'); if (d) { d.say = { s: '汪！', t: h.t }; } sfx.pop(); } s.wf = N.wf || 0;
    if ((N.cn || 0) > s.cn && N.ck) { mvrFx('bump', N.ck[0], 0.1, N.ck[1], 0.7); N.ckT = h.t; sfx.tick(); } s.cn = N.cn || 0;
    if (h.wn > s.wn) { mvrMsg(N.g.some(g => g.sl) ? '房东醒了！<small>快躲，或者跑出门</small>' : '太吵了！他们过来看了<small>快躲，或者跑出门</small>', 2200); sfx.err(); fx.vib([80, 60, 80]); } s.wn = h.wn;
    if (N.op && !s.op) { mvrMsg('🔓 门开了！', 1500); sfx.ok(); sfx.flip(); } s.op = N.op; const th = h.L.N.th && mvnTh(h) ? 1 : 0; if (th && !s.th) { sfx.boom(); mvrMsg('⚡ 打雷了！现在吵一点也没关系', 1800); } s.th = th;
    N.g.forEach((g, i) => { const a = s.m[i], b = g.m; if (a === b) return; const t = b === 3 ? (g.k === 'dog' ? '汪汪汪！' : '站住！') : b === 2 && a !== 3 ? '嗯？什么声音' : b === 1 && a === 0 ? '谁？' : b === 6 ? '哼！出去！' : b === 7 ? '好吃～' : b === 4 ? 'Zzz' : b === 0 && a === 1 && g.k !== 'dog' ? '看错了吧…' : ''; if (t) g.say = { s: t, t: h.t }; if (b === 1 && a === 0) sfx.tick(); s.m[i] = b; });
  }
  const mvnHome1 = h => { const T = h.L.truck; return T.in || T.ld; };
  function mvnHud(h, G) { // 上面那一排、声音条、提示卡、按钮
    const L = h.L, D = L.D, N = h.N, tt = Math.max(0, h.t) + h.pen, left = L.tl - tt, want = h.it.filter(o => !MVR_K[o.k].tool), ld = want.filter(o => o.st === 4).length;
    mvrSet('#mvrN', `📦 ${ld}<i>/${want.length}</i>`); mvrSet('#mvrT', `🌙 ${mvrFmt(left)}`); const te = $('#mvrT'); if (te) { te.classList.toggle('gold', tt <= L.gd); te.classList.toggle('low', left < 25); } mvrSet('#mvrB', '❤️'.repeat(N.lf) + `<i class="off">${'🖤'.repeat(Math.max(0, MVN.LIFE - N.lf))}</i>`);
    if (G.ph !== 'play') { mvrSet('#mvrMeter', ''); mvrSet('#mvrMsg', ''); return; }
    const sl = N.g.find(g => g.sl), up = N.g.some(g => g.m === 3), v = h.nz / 100, th = L.N.th ? mvnThP(h) : 99, c = v > 0.7 ? '#ff6b5e' : v > 0.4 ? '#ffc94d' : '#8fd6a0', p = mvnPwr(h) ? `<em class="pw">⚡ 关 ${Math.ceil(N.pw - h.t)}秒</em>` : '';
    mvrSet('#mvrMeter', `<span>${up ? '😡' : sl ? (sl.m === 4 ? (v > 0.6 ? '😪' : '😴') : '😠') : v > 0.5 ? '👂' : '🤫'}</span><em>${th < 6.5 ? '⚡ 打雷' : '声音'}</em><b><u style="width:${Math.round(v * 100)}%;background:${th < 6.5 ? '#9fc4ff' : c}"></u></b>${p}`);
    const now = performance.now(), ls = want.map(o => `<i class="${o.st === 4 ? 'ok' : ''}">${MVN_E[o.k] || '📦'}</i>`).join('');
    mvrSet('#mvrMsg', h.t < 0 ? `<div class="mvr-intro mvn"><b>帮${esc(D.who)}把东西拿回来</b><p>${D.line}</p><div class="mvn-ls">${ls}</div><small>${D.goal}</small><small class="tip">💡 ${D.tip}</small></div>` : h.msg && h.msg.until > now ? `<div class="mvr-toast">${h.msg.h}</div>` : '');
    if (!h.inG) return; const me2 = h.me, hd = me2.hd, it = mvrLift(h, me.id), gb = $('#mvrGrab'), tb = $('#mvrToss'), hb = $('#mvrHide'), b = it || hd ? null : mvrPick(h, me2), o = b ? h.it[b.i] : null, cl = hd ? 0 : mvnNearCl(h, me2); h.near = b; if (gb) gb.classList.toggle('dim', !it && !b); if (gb) gb.style.visibility = hd ? 'hidden' : '';
    mvrSet('#mvrGrabI', it ? '🖐️' : '✊'); mvrSet('#mvrGrabT', it ? '轻轻放' : o ? `拿${MVR_K[o.k].n}`.slice(0, 6) : '拿'); if (tb) tb.classList.toggle('on', !!(it && !MVR_K[it.k].big && !hd)); if (hb) { hb.classList.toggle('on', !!hd || (cl >= 0 && h.t > 0)); mvrSet('#mvrHideT', hd ? '出来' : '躲'); mvrSet('#mvrHideI', hd ? '👀' : '🚪'); }
  }
  const MVN_E = { sofa: '🛋️', tv: '📺', box: '📦', lamp: '💡', teddy: '🧸', suitcase: '🧳', books: '📚', plant: '🪴', stool: '🪑', fan: '🌀', fridge: '🧊', guitar: '🎸', pot: '🍲', painting: '🖼️', desk: '🗄️', basket: '🧺', shelf: '📚', vase: '🏺', matt: '🛏️', violin: '🎻', radio: '📻', washer: '🧼', statue: '🗿', clock: '🕰️', fishbowl: '🐠', piano: '🎹', metro: '⏲️', teapot: '🫖', table: '🪵', duck: '🦆', bed: '🛏️' };
  // ───── 大厅和结算 ─────
  const mvnBest = () => store.get('mvrNB', {}) || {}, mvnFirst = () => { const B = mvnBest(); let k = 0; while (k < MVR_NT.length - 1 && B[k]) k++; return k; }; // 默认从还没过的那一关开始
  const mvnOpt = o => ({ on: +o.md === 2, nl: +o.nl >= 1 ? clamp(+o.nl, 1, MVR_NT.length) - 1 : mvnFirst() });
  const mvnMode = o => `<label>白天还是晚上</label><div class="seg mvn-md"><button class="${+o.md === 2 ? '' : 'on'}" data-opt="movers:md:1">☀️ 白天搬家</button><button class="${+o.md === 2 ? 'on' : ''}" data-opt="movers:md:2">🌙 嘘！夜班</button></div>`;
  function mvnLvs(o) { const q = mvnOpt(o), B = mvnBest(), l = MVR_NT[q.nl]; return `<label>从第几关开始</label><div class="seg mvr-lvs">${MVR_NT.map((e, j) => `<button class="${q.nl === j ? 'on' : ''}" data-opt="movers:nl:${j + 1}">${j + 1}<small>${B[j] ? '⭐'.repeat(B[j]) : '—'}</small></button>`).join('')}</div><p class="hint">第 ${q.nl + 1} 关：${l.n}。${l.goal}。坏房东换了锁，你们摸黑帮客人把自己的东西搬回来，别吵醒他。全队一共三条命。</p>`; }
  function mvnCard(g, r, aw, host, last) { const gd = mvrTime(mvrDef(mvrL(g)).gd, g.n || g.ids.length), n = mvrStars(r), up = r.lf <= 0;
    return `<div class="mvr-end"><div class="mvr-card mvn" id="mvrClear"><h3>${r.all ? (n === 3 ? '神不知鬼不觉！' : '全部搬出来了！') : up ? '三条命用完了！' : '天亮了！'}</h3><p>${r.all ? `${esc(mvrDef(mvrL(g)).who)}：谢谢你们！` : `搬了 ${r.ld} / ${r.tot} 件。${up ? '看到黄色的灯光就停，找柜子躲' : '分头搬小的，大的最后一起抬'}`}</p>${r.all ? `<div class="mvr-stars">${[['全部搬完'], [`被抓 ${MVN.LIFE - r.lf} 次`], [`${mvrFmt(r.t)} / ${mvrFmt(gd)}`]].map(([t], i) => `<div class="${r.s[i] ? 'got' : ''}" style="--i:${i}"><b>⭐</b>${t}</div>`).join('')}</div>` : ''}${g.ids.length > 1 && r.all ? `<div class="mvr-aw">${aw}</div>` : ''}${host ? (r.all ? `<div class="mvr-act"><button id="mvrRetry">再搬一次</button><button class="pri" id="mvrNext">${last ? '看总成绩' : `下一关：${esc(MVR_NT[g.nl + 1].n)}`}</button></div>` : `<div class="mvr-act"><button id="mvrSkp">跳过</button><button class="pri" id="mvrRetry">再来一次</button></div>`) : `<p>等房主按（几秒后自动${r.all ? '去下一关' : '再来一次'}）</p>`}</div></div>`; }
  const mvnTitle = sm => (sm >= MVR_NT.length * 2.4 ? '传说中的夜猫搬家队' : sm >= MVR_NT.length * 1.5 ? '客人都说：下次还找你们' : '东西都拿回来了……大部分');
