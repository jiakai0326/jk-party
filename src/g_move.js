  // ═════════ 🛋️ 搬家总动员（2026-12-23 加）═════════
  // 1–8 个人合作搬家（不够电脑队友补）：时间到之前把一间屋子的东西全部搬上车。斜斜从上面看的 3D。
  //  · 小东西：一个人抱着走、可以丢（按住 = 丢远一点）；队友空手站在落点附近会自动接住。
  //  · 大东西（沙发、床、冰箱、钢琴…）：两个人（钢琴三个人）各抓一头一起走。每个人推自己那一头，方向不一样就会转、会晃；拉太久反方向 = 手滑。
  //    一个人也搬得动，只是很慢（拖着走，会自己转向走的方向），所以 1 个人、单数的人都玩得完。
  //  · 易碎的摔到 / 重的撞太大力 = 坏，只会少一颗星，不会输。东西一进车厢自动排好；大的压在易碎的上面会压坏。
  //  · 每关 3 颗星：全部搬完 / 够快 / 没弄坏太多。8 关每关多一个新东西：两个人抬、转角、阳台丢下去、湿地板 + 扫地机器人、睡觉的阿公、超重会叫的电梯、猫、下雨 + 会漂走的船。
  // 同步（谁说了算只有一个）：
  //  · 每个人自己算自己走路（'mvm' 位置 + 摇杆 + 「我现在抓着什么」，只留最新一包）。
  //  · 所有东西、电脑队友、机关、分数都是房主算（'mvs' 快照）。抓 / 放 / 丢也写在 'mvm' 里（有编号 q，掉一包下一包会补），房主说了算（cl）。
  //  · 每部手机都跑同一套抬东西的物理：自己的摇杆马上有反应；房主的快照会写「我算到你几时的输入」（ec），手机拿那个时刻自己的记录来比，差多少才修多少，所以延迟 300 毫秒也不会被拉回去。
  //  · 撞墙声、灰尘、装上车、坏掉的特效都是每部手机照状态变化自己放，不用另外送消息。房主走了 → 新房主从最后看到的样子接着算。
  //  · 一个人玩（只有你 + 电脑）完全不用网络。
  const MVR = { R: 0.3, CR: 0.24, OFF: 0.34, SPD: 4.4, SPDS: 3.9, V2: 2.75, G: 14, CELL: 0.25, NA: 12, SEND: 60, SNAP: 90, REACH: 1.05, THROW: 6.2, TUP: 5, INTRO: 3.2, WALL: 1.15, NEXT: 9000,
    SAY: ['左！', '右！', '慢！', '放手！', '帮我！'] };
  // 东西：hl / hw = 一半长宽、h 高、need 几个人抬（没有 = 小东西）、w 多重、fr 易碎、soak 怕雨、soft 软的
  const MVR_K = {
    sofa: { n: '沙发', hl: 0.95, hw: 0.45, h: 0.8, need: 2, w: 2 }, bed: { n: '床', hl: 0.98, hw: 0.55, h: 0.7, need: 2, w: 2 }, matt: { n: '床垫', hl: 0.95, hw: 0.62, h: 0.32, need: 2, w: 1, soft: 1 },
    fridge: { n: '冰箱', hl: 0.42, hw: 0.4, h: 1.7, need: 2, w: 2.4, fr: 1 }, washer: { n: '洗衣机', hl: 0.42, hw: 0.4, h: 1, need: 2, w: 2.4 }, shelf: { n: '书架', hl: 0.85, hw: 0.24, h: 1.5, need: 2, w: 2 },
    desk: { n: '书桌', hl: 0.75, hw: 0.4, h: 0.78, need: 2, w: 1.6 }, table: { n: '圆桌', hl: 0.6, hw: 0.6, h: 0.78, need: 2, w: 1.6 }, clock: { n: '大摆钟', hl: 0.36, hw: 0.3, h: 1.9, need: 2, w: 2, fr: 1 },
    piano: { n: '钢琴', hl: 0.95, hw: 0.5, h: 1.25, need: 3, w: 3, fr: 1 }, gramps: { n: '阿公', hl: 0.5, hw: 0.5, h: 1.2, need: 2, w: 2 }, cattree: { n: '猫爬架', hl: 0.42, hw: 0.42, h: 1.7, need: 2, w: 1.4 },
    engine: { n: '船的马达', hl: 0.55, hw: 0.32, h: 0.9, need: 2, w: 2.6 }, statue: { n: '石膏像', hl: 0.4, hw: 0.4, h: 1.6, need: 2, w: 2.4, fr: 1 },
    box: { n: '纸箱', r: 0.3, h: 0.5, w: 0.5 }, carton: { n: '空纸箱', r: 0.32, h: 0.4, w: 0.2 }, suitcase: { n: '行李箱', r: 0.28, h: 0.6, w: 0.5 }, basket: { n: '洗衣篮', r: 0.28, h: 0.5, w: 0.3 }, teddy: { n: '大熊', r: 0.3, h: 0.7, w: 0.2 },
    books: { n: '一叠书', r: 0.24, h: 0.4, w: 0.6, soak: 1 }, pot: { n: '大锅', r: 0.26, h: 0.35, w: 0.4 }, stool: { n: '凳子', r: 0.24, h: 0.5, w: 0.3 }, fan: { n: '风扇', r: 0.24, h: 0.8, w: 0.3 }, duck: { n: '黄鸭', r: 0.24, h: 0.45, w: 0.1 },
    tv: { n: '电视', r: 0.36, h: 0.65, w: 0.6, fr: 1, soak: 1 }, lamp: { n: '台灯', r: 0.22, h: 0.7, w: 0.3, fr: 1 }, plant: { n: '盆栽', r: 0.26, h: 0.8, w: 0.4, fr: 1 }, vase: { n: '花瓶', r: 0.22, h: 0.65, w: 0.3, fr: 1 },
    guitar: { n: '吉他', r: 0.26, h: 0.95, w: 0.3, fr: 1 }, painting: { n: '画', r: 0.34, h: 0.75, w: 0.3, fr: 1, soak: 1 }, radio: { n: '收音机', r: 0.25, h: 0.4, w: 0.3, fr: 1, soak: 1 }, teapot: { n: '茶壶', r: 0.2, h: 0.35, w: 0.2, fr: 1 },
    fishbowl: { n: '鱼缸', r: 0.26, h: 0.45, w: 0.5, fr: 1 }, violin: { n: '小提琴', r: 0.24, h: 0.7, w: 0.2, fr: 1, soak: 1 }, metro: { n: '节拍器', r: 0.18, h: 0.4, w: 0.2, fr: 1 }, cat: { n: '猫老大', r: 0.24, h: 0.4, w: 0.2, cat: 1 },
  };
  for (const k in MVR_K) { const K = MVR_K[k]; K.k = k; K.big = K.need ? 1 : 0; if (!K.big) { K.hl = K.hw = K.r; K.need = 1; } }

  // ───── 关卡（单位：米；x 往右、z 往下）。tl / gd = 3 个人的时间上限 / 快的那颗星；人少会放宽（mvrTime）─────
  const MVR_LV = [
    { n: '第一次搬家', who: '学生阿玲', line: '「东西不多啦，两个人搬得完。」', goal: '小的抱着走，大的两个人各抓一头', tip: '把东西搬进车厢就算，会自己排好', th: 'day', tl: 120, gd: 62, br: 1,
      make(b) {
        b.room(0, 0, 9, 7, 'wood'); b.wall('x', 0, 0, 9); b.wall('z', 0, 0, 7); b.wall('z', 9, 0, 7); b.wall('x', 7, 0, 9, { g: [[3.5, 5.5]] });
        b.truck(4.5, 8.7, 's'); b.spawn(4.5, 5.2); b.bounds(-4, -1.5, 13, 16);
        b.it('sofa', 2.2, 1, 0, 1); b.it('box', 6.4, 4.4, 0, 1); b.it('tv', 5.3, 0.7, 0, 1); b.it('suitcase', 1, 5.6, 0, 1); b.it('lamp', 0.7, 2.6, 0, 1); b.it('teddy', 7.9, 5.9, 0, 1);
        b.it('bed', 7.9, 1.5, 90, 2); b.it('plant', 8.4, 3.7, 0, 2); b.it('box', 1.6, 3.8, 0, 3); b.it('guitar', 3.9, 0.6, 0, 3); b.it('desk', 2.9, 6.3, 0, 4); b.it('books', 6.6, 6.2, 0, 4); b.it('box', 6.9, 2.9, 0, 5); b.it('stool', 4.6, 2.6, 0, 6);
        b.it('books', 3.6, 3.4, 0, 1); b.it('pot', 8.3, 4.8, 0, 1); b.it('duck', 5.9, 2, 0, 1); b.it('box', 0.7, 4.7, 0, 2); b.it('fan', 6.5, 0.6, 0, 2);
      } },
    { n: '长长的老排屋', who: '七楼搬来的阿海', line: '「走廊有点窄……当年是用吊的。」', goal: '转角：一个先走，一个慢慢摆尾', tip: '喊「左！右！慢！」队友和电脑都听得懂', th: 'dusk', tl: 165, gd: 92, br: 1,
      make(b) {
        b.room(0, 0, 5, 4.4, 'wood'); b.room(0, 4.4, 5, 8.1, 'carpet'); b.room(5, 0, 7.1, 10.2, 'tile'); b.room(0, 8.1, 5, 10.2, 'tile'); b.room(7.1, 3.6, 10.5, 8.1, 'kitchen');
        b.wall('x', 0, 0, 7.1); b.wall('x', 4.4, 0, 5); b.wall('x', 8.1, 0, 5, { g: [[1.6, 3.5]] }); b.wall('x', 10.2, 0, 7.1); b.wall('x', 3.6, 7.1, 10.5); b.wall('x', 8.1, 7.1, 10.5);
        b.wall('z', 0, 0, 10.2, { g: [[8.2, 10.1]] }); b.wall('z', 5, 0, 8.1, { g: [[1, 3.3]] }); b.wall('z', 7.1, 0, 10.2, { g: [[5, 6.9]] }); b.wall('z', 10.5, 3.6, 8.1);
        b.truck(-1.1, 9.15, 'w'); b.spawn(3.4, 9.1); b.bounds(-9, -1.5, 12.5, 13);
        b.it('sofa', 2.2, 5, 0, 1); b.it('desk', 1.5, 0.7, 0, 1); b.it('lamp', 0.6, 3.6, 0, 1); b.it('box', 4.4, 7.4, 0, 1); b.it('pot', 8.1, 7.4, 0, 1); b.it('painting', 6.6, 0.6, 0, 1);
        b.it('fridge', 9.9, 4.3, 90, 3); b.it('fan', 3.9, 0.6, 0, 2); b.it('box', 0.6, 7.4, 0, 2); b.it('shelf', 10.1, 6.4, 90, 4); b.it('washer', 4.4, 6.2, 90, 5); b.it('teapot', 9.2, 7.5, 0, 3); b.it('books', 0.6, 2.3, 0, 4); b.it('stool', 7.8, 4.3, 0, 5); b.it('suitcase', 3.2, 3.8, 0, 6);
        b.it('box', 6, 3.6, 0, 1); b.it('plant', 6.7, 8.8, 0, 1); b.it('basket', 3.2, 7.5, 0, 1); b.it('duck', 8.9, 5.9, 0, 2); b.it('radio', 2.9, 3.2, 0, 3);
      } },
    { n: '画家的阁楼', who: '画家小墨', line: '「阳台下面软软的，应该没事吧？」', hint: '从阳台推下去！', goal: '阳台有个缺口：东西可以丢下去、推下去', tip: '先把床垫推下去，掉在床垫上的都不会坏', th: 'day', tl: 150, gd: 84, br: 2,
      make(b) {
        const Y = 2.4; b.room(0, 0, 11.2, 6, 'studio', { y: Y }); b.room(0, 6, 8, 7.8, 'deck', { y: Y, open: 1 }); b.block(0, 0, 11.2, 6, 0, Y); b.block(0, 6, 8, 7.8, 0, Y); b.block(8, 6, 8.9, 7.8, 0, Y + 0.6, 'hedge');
        b.wall('x', 0, 0, 11.2, { y: Y }); b.wall('z', 0, 0, 6, { y: Y }); b.wall('z', 11.2, 0, 6, { y: Y }); b.wall('x', 6, 0, 11.2, { y: Y, g: [[1.2, 6.8], [9.15, 11.05]] });
        b.wall('z', 0, 6, 7.8, { y: Y, k: 'rail' }); b.wall('z', 8, 6, 7.8, { y: Y, k: 'rail' }); b.wall('x', 7.8, 0, 8, { y: Y, k: 'rail', g: [[2.7, 5]] });
        b.stairs(9, 6, 11.2, 12.8, Y, 0); b.truck(3.8, 10.7, 's'); b.spawn(6, 4.6); b.bounds(-4, -1.5, 14.5, 17); b.chute(3.85, 7.45, 0, 1);
        b.it('matt', 5.2, 3, 0, 1); b.it('sofa', 1.5, 0.9, 0, 1); b.it('painting', 3.6, 0.5, 0, 1); b.it('vase', 0.6, 3.6, 0, 1); b.it('box', 7.6, 1, 0, 1); b.it('box', 8.4, 4.9, 0, 1);
        b.it('statue', 9.9, 1.1, 0, 2); b.it('painting', 5.4, 0.5, 0, 2); b.it('desk', 1.2, 5.3, 0, 4); b.it('stool', 7, 4.9, 0, 3); b.it('lamp', 10.6, 3.6, 0, 3); b.it('books', 2.6, 2.6, 0, 4); b.it('painting', 7, 0.5, 0, 5); b.it('duck', 4, 1.8, 0, 6);
        b.it('fan', 9.3, 3.4, 0, 1); b.it('teddy', 6.6, 6.7, 0, 1); b.it('pot', 10.5, 5, 0, 2); b.it('box', 3.4, 4.6, 0, 3);
      } },
    { n: '泡泡洗衣店', who: '洗衣店阿萍', line: '「地板我刚刚洗好的喔。」', goal: '地板很滑：早一点停，不要急转', tip: '小心扫地机器人，它不会让路', th: 'day', tl: 150, gd: 80, br: 1,
      make(b) {
        b.room(0, 0, 12, 4.5, 'wood'); b.room(0, 4.5, 12, 9, 'aqua'); b.wall('x', 0, 0, 12); b.wall('z', 0, 0, 9); b.wall('z', 12, 0, 9); b.wall('x', 4.5, 0, 12, { g: [[5, 7.2]] }); b.wall('x', 9, 0, 12, { g: [[5.1, 7.1]] });
        b.wet(2.6, 4.9, 9.8, 8.7); b.robot([[3.4, 5.6], [9, 5.6], [9, 8], [3.4, 8]]); b.truck(6.1, 10.6, 's'); b.spawn(6.1, 3); b.bounds(-3, -1.5, 15, 17);
        b.it('washer', 0.7, 5.6, -90, 1); b.it('washer', 11.3, 5.6, 90, 2); b.it('basket', 10.9, 8.2, 0, 1); b.it('fishbowl', 1.2, 8.3, 0, 1); b.it('duck', 6.2, 6.7, 0, 1); b.it('box', 2, 0.8, 0, 1); b.it('sofa', 9.6, 0.9, 0, 1);
        b.it('fan', 0.7, 2.6, 0, 2); b.it('basket', 3.4, 3.8, 0, 3); b.it('desk', 3.9, 0.8, 0, 3); b.it('washer', 0.7, 7, -90, 4); b.it('plant', 11.3, 3.6, 0, 4); b.it('basket', 8.6, 3.8, 0, 5); b.it('box', 6, 0.7, 0, 6);
        b.it('pot', 10.8, 2.4, 0, 1); b.it('stool', 8, 2.2, 0, 1); b.it('teddy', 1.6, 3.7, 0, 1); b.it('suitcase', 2.6, 2.4, 0, 2); b.it('radio', 7.4, 0.7, 0, 3);
      } },
    { n: '阿公在睡觉', who: '阿公的孙女', line: '「他昨晚三点才睡，拜托小声一点。」', goal: '撞墙、摔东西都会吵醒阿公', tip: '最后连阿公一起搬，轻轻的', th: 'dusk', tl: 170, gd: 96, br: 1,
      make(b) {
        b.room(0, 0, 4.6, 4.4, 'carpet'); b.room(0, 4.4, 4.6, 10, 'kitchen'); b.room(4.6, 0, 12, 10, 'wood'); b.wall('x', 0, 0, 12); b.wall('x', 10, 0, 12); b.wall('z', 0, 0, 10); b.wall('z', 12, 0, 10, { g: [[6.3, 8.3]] }); b.wall('x', 4.4, 0, 4.6);
        b.wall('z', 4.6, 0, 10, { g: [[1.6, 3.5], [6.3, 8.2]] }); b.truck(13.1, 7.3, 'e'); b.spawn(10.4, 7.3); b.bounds(-2, -1.5, 21, 12.5);
        b.it('gramps', 8.2, 3.6, 90, 1); b.it('clock', 11.3, 0.8, 0, 1); b.it('vase', 5.4, 0.7, 0, 1); b.it('radio', 11.4, 4.6, 0, 1); b.it('pot', 0.7, 9.2, 0, 1); b.it('box', 1, 5.2, 0, 1);
        b.it('bed', 0.8, 1.5, 90, 2); b.it('teapot', 3.8, 9.2, 0, 2); b.it('table', 6.6, 8.8, 0, 3); b.it('painting', 7.6, 0.5, 0, 3); b.it('vase', 11.3, 9.3, 0, 4); b.it('stool', 3.6, 5.2, 0, 4); b.it('fan', 3.8, 0.7, 0, 5); b.it('box', 9.3, 9.2, 0, 6);
        b.it('books', 2.3, 0.8, 0, 1); b.it('duck', 2.4, 7, 0, 1); b.it('suitcase', 10.6, 9.3, 0, 1); b.it('lamp', 5.4, 5.4, 0, 2); b.it('basket', 0.8, 7.2, 0, 3);
      } },
    { n: '老电梯', who: '钢琴老师', line: '「电梯？会动的，有时候会叫。」', goal: '钢琴要三个人，跟电梯一起下楼', tip: '太重电梯会叫、不肯动，要有人出来', hint: '大的要搭电梯！', th: 'city', tl: 285, gd: 185, br: 1,
      make(b) {
        const Y = 2.4; b.room(0, 0, 12, 6.4, 'wood', { y: Y }); b.block(0, 0, 12, 6.4, 0, Y); b.room(0, 10, 12, 14, 'lobby'); b.block(0, 6.4, 4.4, 10, 0, Y + 0.4, 'brick'); b.block(7.6, 6.4, 10.2, 10, 0, Y + 0.4, 'brick'); b.block(11.4, 6.4, 12, 12.2, 0, Y + 0.4, 'brick');
        b.wall('x', 0, 0, 12, { y: Y }); b.wall('z', 0, 0, 6.4, { y: Y }); b.wall('z', 12, 0, 6.4, { y: Y }); b.wall('x', 6.4, 0, 12, { y: Y, g: [[4.4, 7.6], [10.25, 11.35]] });
        b.wall('z', 0, 10, 14); b.wall('z', 12, 12.2, 14); b.wall('x', 14, 0, 12, { g: [[5, 7]] }); b.stairs(10.2, 6.4, 11.4, 12.2, Y, 0); b.lift(4.4, 6.4, 7.6, 10, Y, 6);
        b.truck(6, 15, 's'); b.spawn(6, 4.4); b.bounds(-3, -1.5, 15, 21.5);
        b.it('piano', 2.2, 1, 0, 1); b.it('metro', 4.4, 0.6, 0, 1); b.it('violin', 0.7, 3.4, 0, 1); b.it('sofa', 9.6, 0.9, 0, 1); b.it('box', 11.3, 3, 0, 1); b.it('lamp', 7, 0.6, 0, 1);
        b.it('fridge', 11.4, 1.6, 90, 3); b.it('stool', 2.3, 2.3, 0, 2); b.it('books', 0.7, 5.6, 0, 2); b.it('plant', 9.4, 5.6, 0, 3); b.it('shelf', 0.6, 4.5, -90, 5); b.it('suitcase', 8.4, 3, 0, 4); b.it('radio', 5.6, 0.6, 0, 5); b.it('box', 3.3, 5.6, 0, 6);
        b.it('teddy', 4.6, 3.4, 0, 1); b.it('plant', 1, 12, 0, 1); b.it('box', 2.4, 13.2, 0, 2); b.it('duck', 10.4, 4.6, 0, 2);
      } },
    { n: '猫老大的家', who: '猫奴阿欣', line: '「它坐着的东西，谁都不能动。」', goal: '猫坐在上面就搬不动，先把猫抱走', tip: '猫最爱空纸箱，放一个在地上试试', th: 'candy', tl: 165, gd: 92, br: 1,
      make(b) {
        b.room(0, 0, 6.2, 9, 'wood'); b.room(6.2, 0, 11, 4.4, 'carpet'); b.room(6.2, 4.4, 11, 9, 'tile'); b.wall('x', 0, 0, 11); b.wall('z', 0, 0, 9); b.wall('z', 11, 0, 9); b.wall('z', 6.2, 0, 9, { g: [[1.4, 3.3], [5.6, 7.5]] }); b.wall('x', 4.4, 6.2, 11); b.wall('x', 9, 0, 11, { g: [[2, 4]] });
        b.truck(3, 10.6, 's'); b.spawn(3, 7); b.bounds(-3.5, -1.5, 13.5, 17); b.it('cat', 1.6, 1.6, 0, 1);
        b.it('sofa', 1.6, 0.8, 0, 1); b.it('carton', 4.6, 5.2, 0, 1); b.it('cattree', 5.5, 0.7, 0, 1); b.it('fishbowl', 10.4, 5.2, 0, 1); b.it('basket', 7.2, 8.3, 0, 1); b.it('box', 0.7, 5.4, 0, 1);
        b.it('bed', 9.9, 1.3, 90, 2); b.it('lamp', 7, 0.7, 0, 2); b.it('desk', 9.8, 8.3, 0, 3); b.it('plant', 0.7, 8.2, 0, 3); b.it('teddy', 8.2, 3.6, 0, 4); b.it('shelf', 0.5, 3.4, -90, 5); b.it('tv', 3.4, 0.6, 0, 4); b.it('books', 8.6, 5, 0, 6);
        b.it('pot', 9.8, 7, 0, 1); b.it('vase', 6.9, 5, 0, 1); b.it('duck', 2.7, 3.9, 0, 1); b.it('stool', 5.1, 8, 0, 2); b.it('radio', 10.3, 3.6, 0, 3);
      } },
    { n: '水上人家', who: '船长阿莲', line: '「船等不了太久，雨也是。」', goal: '船会漂走，靠岸才上得去；大雨时电器和书不要出门', tip: '小东西可以隔水丢上船，落海会漂回来', th: 'beach', tl: 190, gd: 108, br: 2,
      make(b) {
        b.water(-9, -5, 19, 26); b.room(0, 0, 9, 6.5, 'wood'); b.room(0, 6.5, 9, 8.4, 'deck', { open: 1, roof: 1 }); b.room(3.2, 8.4, 5.8, 12, 'deck', { open: 1 }); b.room(0.6, 12, 8.4, 14.4, 'deck', { open: 1 });
        b.wall('x', 0, 0, 9); b.wall('z', 0, 0, 6.5); b.wall('z', 9, 0, 6.5); b.wall('x', 6.5, 0, 9, { g: [[3.5, 5.5]] }); const r = { k: 'rail', h: 0.7 };
        b.wall('z', 0, 6.5, 8.4, r); b.wall('z', 9, 6.5, 8.4, r); b.wall('x', 8.4, 0, 3.2, r); b.wall('x', 8.4, 5.8, 9, r); b.wall('z', 3.2, 8.4, 12, r); b.wall('z', 5.8, 8.4, 12, r); b.wall('x', 12, 0.6, 3.2, r); b.wall('x', 12, 5.8, 8.4, r); b.wall('z', 0.6, 12, 14.4, r); b.wall('z', 8.4, 12, 14.4, r); b.wall('x', 14.4, 0.6, 8.4, { ...r, g: [[3.2, 5.8]] });
        b.truck(4.5, 14.5, 's', 'boat'); b.rain(); b.spawn(4.5, 5); b.bounds(-0.4, -0.4, 9.4, 21); b.back(6.8, 13.2);
        b.it('engine', 1.5, 0.9, 0, 1); b.it('sofa', 7.4, 0.9, 0, 1); b.it('tv', 4.5, 0.7, 0, 1); b.it('radio', 0.7, 3, 0, 1); b.it('pot', 8.3, 3, 0, 1); b.it('box', 1, 5.6, 0, 1);
        b.it('fridge', 7.9, 5.2, 0, 2); b.it('books', 3, 0.7, 0, 2); b.it('fan', 2.6, 3.4, 0, 3); b.it('bed', 0.9, 4.4, 90, 4); b.it('plant', 7.8, 7.8, 0, 3); b.it('duck', 6, 2.6, 0, 4); b.it('basket', 1, 7.4, 0, 5); b.it('box', 6.2, 5.6, 0, 6);
        b.it('suitcase', 6.4, 3.9, 0, 1); b.it('teddy', 5.6, 0.8, 0, 1); b.it('stool', 3, 5.6, 0, 2); b.it('lamp', 2.9, 1.9, 0, 3);
      } },
  ];
  const MVR_DS = { tree: [0.3, 0.3], bush: [0.55, 0.45], fence: [1, 0.1], planter: [0.28, 0.28], trashcan: [0.28, 0.28], scooter: [0.3, 0.75], lamppost: [0.16, 0.16], bench: [0.72, 0.25], jar: [0.32, 0.32], banana: [0.3, 0.3], cone: [0.2, 0.2], vendingmachine: [0.5, 0.4], bucket: [0.2, 0.2], laundry: [1.5, 0.12] }; // 外面的东西挡人的大小（一半）
  function mvrBuild(lv, n) { // 把关卡写成的步骤变成墙、地板、东西…（每部手机算出来一样）
    const D = mvrDef(lv), L = { D, lv, n, cols: [], walls: [], blocks: [], rooms: [], fl: [], wets: [], roofs: [], items: [], stairs: [], bd: null, sp: null, chute: null, robot: null, mv: null, rain: 0, back: null, water: 0, truck: null }, T = 0.09;
    const col = (x0, z0, x1, z1, y0, y1, o) => { const c = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), y0, y1, ...(o || {}) }; c.cx = (c.x0 + c.x1) / 2; c.cz = (c.z0 + c.z1) / 2; c.hx = (c.x1 - c.x0) / 2; c.hz = (c.z1 - c.z0) / 2; L.cols.push(c); return c; };
    const b = {
      room(x0, z0, x1, z1, tex, o = {}) { L.rooms.push({ x0, z0, x1, z1, tex, y: o.y || 0, open: o.open || 0 }); L.fl.push({ x0, z0, x1, z1, y: o.y || 0 }); if (!o.open || o.roof) L.roofs.push({ x0, z0, x1, z1 }); },
      wall(ax, p, a, e, o = {}) { const y = o.y || 0, k = o.k || 'wall', h = o.h || (k === 'rail' ? 0.85 : MVR.WALL); let s = a; const cut = (o.g || []).slice().sort((q, w) => q[0] - w[0]), put = (u, v) => { if (v - u < 0.05) return; const w = ax === 'x' ? { x0: u, z0: p - T, x1: v, z1: p + T } : { x0: p - T, z0: u, x1: p + T, z1: v }; L.walls.push({ ...w, ax, y, h, k }); col(w.x0, w.z0, w.x1, w.z1, y, y + h); }; for (const g of cut) { put(s, g[0]); s = g[1]; } put(s, e); if (k === 'wall') for (const g of cut) L.walls.push({ door: 1, ax, p, a: g[0], b: g[1], y, h }); },
      block(x0, z0, x1, z1, y0, y1, k) { L.blocks.push({ x0, z0, x1, z1, y0, y1, k: k || 'base' }); col(x0, z0, x1, z1, y0, y1); },
      stairs(x0, z0, x1, z1, ya, yb) { L.stairs.push({ x0, z0, x1, z1, ya, yb }); L.fl.push({ x0, z0, x1, z1, y: ya, y2: yb, ax: 'z' }); col(x0 - T, z0, x0 + T, z1, 0, 3.4); col(x1 - T, z0, x1 + T, z1, 0, 3.4); },
      truck(x, z, d, kind) { // 车尾在 (x, z)，车往 d 那边停。u = 往车头、v = 横
        const [ux, uz] = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[d], P = (u, v) => [x + ux * u + (ux ? 0 : 1) * v, z + uz * u + (uz ? 0 : 1) * v], box = (u0, v0, u1, v1) => { const p = P(u0, v0), q = P(u1, v1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
        const O = c => ({ x0: c[0], z0: c[1], x1: c[2], z1: c[3] }), boat = kind === 'boat', fy = boat ? 0.1 : 0.4, bed = box(0.9, -1.2, 4.6, 1.2), ld = box(1.2, -1.2, 4.6, 1.2), rp = box(0, -1.15, 0.9, 1.15), tag = boat ? { boat: 1 } : {};
        if (!boat) L.fl.push({ x0: rp[0], z0: rp[1], x1: rp[2], z1: rp[3], y: d === 's' || d === 'e' ? 0 : fy, y2: d === 's' || d === 'e' ? fy : 0, ax: ux ? 'x' : 'z' }); else L.fl.push({ x0: rp[0], z0: rp[1] - 0.2, x1: rp[2], z1: rp[3], y: 0.05, ...tag });
        L.fl.push({ x0: bed[0], z0: bed[1], x1: bed[2], z1: bed[3], y: fy, ...tag });
        for (const s of [-1, 1]) { const c = box(0.15, s * 1.3 - 0.08, 4.7, s * 1.3 + 0.08); col(c[0], c[1], c[2], c[3], 0, boat ? 0.75 : 1.25, tag); } const cb = box(4.65, -1.35, 6.4, 1.35); col(cb[0], cb[1], cb[2], cb[3], 0, 2.4, tag);
        L.truck = { x, z, d, ux, uz, P, kind: kind || 'truck', fy, bed: O(bed), ld: O(ld), in: P(1.75, 0), door: P(-0.6, 0), a: Math.atan2(uz, ux) };
        if (boat) { L.mv = { k: 'boat', dw: [8, 3.4], mt: 1.4, gap: 1.5, x0: x - 1.3, z0: z - 0.6, x1: x + 1.3, z1: z + 0.9 }; col(x - 1.3, z - 0.18, x + 1.3, z - 0.02, 0, 1.1, { dyn: 'gate' }); }
      },
      lift(x0, z0, x1, z1, Y, cap) { L.mv = { k: 'lift', dw: [4.6, 5], mt: 2, Y, cap, x0, z0, x1, z1 }; L.fl.push({ x0, z0, x1, z1, y: 0, lift: 1 }); col(x0, z0 - 0.08, x1, z0 + 0.08, Y - 0.1, Y + 1.3, { dyn: 'up' }); col(x0, z1 - 0.08, x1, z1 + 0.08, 0, 1.3, { dyn: 'dn' }); },
      water(x0, z0, x1, z1) { L.water = 1; L.fl.push({ x0, z0, x1, z1, y: -0.7, water: 1 }); },
      wet(x0, z0, x1, z1) { L.wets.push({ x0, z0, x1, z1 }); }, robot(p) { L.robot = p; }, rain() { L.rain = 1; }, back(x, z) { L.back = [x, z]; }, chute(x, z, dx, dz) { L.chute = { x, z, a: Math.atan2(dz, dx) }; },
      spawn(x, z) { L.sp = [x, z]; }, bounds(x0, z0, x1, z1) { L.bd = { x0, z0, x1, z1 }; col(x0 - 2, z0 - 2, x0, z1 + 2, -9, 99); col(x1, z0 - 2, x1 + 2, z1 + 2, -9, 99); col(x0, z0 - 2, x1, z0, -9, 99); col(x0, z1, x1, z1 + 2, -9, 99); },
      it(k, x, z, r, m) { if (n >= m) L.items.push({ k, x, z, a: r * Math.PI / 180 }); },
    };
    if (lv >= 100) mvnDsl(b, L, col, n); else { L.dec = MVR_DEC[lv]; L.path = MVR_PATH[lv]; L.rug = MVR_RUG[lv]; } D.make(b); for (const q of L.dec) { const s = MVR_DS[q[0]]; if (!s || L.water) continue; const a = (q[3] || 0) * Math.PI / 180, k = q[4] || 1, hx = (Math.abs(Math.cos(a)) * s[0] + Math.abs(Math.sin(a)) * s[1]) * k, hz = (Math.abs(Math.sin(a)) * s[0] + Math.abs(Math.cos(a)) * s[1]) * k; if (q[1] > L.bd.x0 && q[1] < L.bd.x1 && q[2] > L.bd.z0 && q[2] < L.bd.z1) col(q[1] - hx, q[2] - hz, q[1] + hx, q[2] + hz, 0, 1); } /* 外面的树、长椅也会挡人 */ L.tl = mvrTime(D.tl, n); L.gd = mvrTime(D.gd, n); return L;
  }
  const mvrTime = (t, n) => Math.round(t * (n <= 1 ? 1.45 : n === 2 ? 1.12 : n === 3 ? 1 : n === 4 ? 1 : n === 5 ? 1 : 1) / 5) * 5;

  // ───── 状态 / 小工具 ─────
  let mvr = null;
  POS_T.add('mvm'); POS_T.add('mvs');
  const mvrG = () => S && S.phase === 'play' && S.game === 'movers' && S.g;
  const mvrKey = g => g.seed + ':' + (g.nt ? 'n' + g.nl : g.lv) + ':' + (g.rn || 0);
  const mvrLocal = G => { G = G || mvrG(); return !!G && role === 'host' && G.ids.every(id => id === me.id || isBot(id)) && S.players.every(p => p.id === me.id || p.bot || isBot(p.id)); }; // 房间里只有我 + 电脑：不用网络
  function mvrSave(fn) { // 一个人玩：直接改自己手机的状态（不碰服务器）；有别人：照常 save
    if (!mvrLocal()) return save(fn);
    const next = JSON.parse(JSON.stringify(S)); if (fn(next) === false) return Promise.resolve(false);
    S = next; render(); return Promise.resolve(true);
  }
  function mvrNow() { if (!mvr || mvr.local) return; mvrSendMe(); if (role === 'host') mvrSnap(mvrG(), 0); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 抓 / 放 / 丢：不排队，马上送
  const mvrAng = a => Math.atan2(Math.sin(a), Math.cos(a)); // −π…π
  const mvrHalf = a => { a = mvrAng(a); return a > Math.PI / 2 ? a - Math.PI : a <= -Math.PI / 2 ? a + Math.PI : a; }; // 长方形转半圈一样：−π/2…π/2
  const mvrLift = (h, id) => { const c = h.cl[id]; return c && c.i >= 0 ? h.it[c.i] : null; }; // 他手上的东西
  const mvrIn = (r, x, z, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
  function mvrHands(K) { // 可以抓的地方（东西自己的坐标）：先两头，再两边
    if (K.hd) return K.hd; const H = [[K.hl, 0, 1, 0], [-K.hl, 0, -1, 0]];
    if (K.hl >= 0.7) for (const sx of [0.5, -0.5]) for (const sz of [1, -1]) H.push([K.hl * sx, K.hw * sz, 0, sz]); else H.push([0, K.hw, 0, 1], [0, -K.hw, 0, -1]);
    return (K.hd = H.map(([x, z, nx, nz]) => ({ x, z, nx, nz })));
  }
  function mvrSpot(it, hi, off = MVR.OFF) { const g = mvrHands(MVR_K[it.k])[hi] || mvrHands(MVR_K[it.k])[0], c = Math.cos(it.a), s = Math.sin(it.a), lx = g.x + g.nx * off, lz = g.z + g.nz * off; return { x: it.x + lx * c - lz * s, z: it.z + lx * s + lz * c }; } // 抓第 hi 个地方的人站在哪里
  function mvrFloor(h, x, z) { // 这里的地有多高（楼上、楼梯、电梯、车厢、水）
    const L = h.L; for (let i = L.fl.length - 1; i >= 0; i--) { const f = L.fl[i], ox = f.boat ? h.bx : 0, oz = f.boat ? h.bz : 0; if (x < f.x0 + ox || x > f.x1 + ox || z < f.z0 + oz || z > f.z1 + oz) continue; if (f.lift) return h.mv.p * L.mv.Y; if (f.y2 == null) return f.y; const k = f.ax === 'z' ? (z - f.z0) / (f.z1 - f.z0) : (x - f.x0) / (f.x1 - f.x0); return f.y + (f.y2 - f.y) * k; }
    return 0;
  }
  const mvrWater = (h, x, z) => !!h.L.water && mvrFloor(h, x, z) < -0.5;
  const mvrRainK = t => { const c = ((t % 25) + 25) % 25; return c < 13 ? 0.18 : c < 15.5 ? 0.18 + (c - 13) * 0.1 : c < 22.5 ? 1 : 0.4; }; // 下雨：小雨 13 秒 → 打雷 2.5 秒 → 大雨 7 秒
  const mvrPour = h => h.L.rain && h.t > 0 && mvrRainK(h.t) >= 1, mvrPourSoon = (h, s) => h.L.rain && h.t > 0 && (mvrRainK(h.t) >= 1 || mvrRainK(h.t + s) >= 1);
  const mvrRoof = (h, x, z) => h.L.roofs.some(r => mvrIn(r, x, z)) || mvrIn(h.L.truck.bed, x - h.bx, z - h.bz);
  const mvrWet = (h, x, z) => { const w = h.L.wets; for (let i = 0; i < w.length; i++) if (mvrIn(w[i], x, z)) return 1; return mvrPour(h) && !mvrRoof(h, x, z) ? 0.45 : 0; }; // 0 不滑 … 1 很滑
  function mvrBotPos(L, t) { // 扫地机器人在哪里（照时间算，大家一样）
    const P = L.robot; if (!P) return null; const sp = 1.15; if (!L.rl) { L.rl = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }); L.rs = L.rl.reduce((a, b) => a + b, 0); }
    let d = ((Math.max(0, t) * sp) % L.rs); for (let i = 0; i < P.length; i++) { if (d <= L.rl[i]) { const p = P[i], q = P[(i + 1) % P.length], k = d / L.rl[i]; return { x: p[0] + (q[0] - p[0]) * k, z: p[1] + (q[1] - p[1]) * k, a: Math.atan2(q[1] - p[1], q[0] - p[0]) }; } d -= L.rl[i]; } return null;
  }
  const mvrOpen = (h, d) => (d === 'lock' ? !!(h.N && h.N.op) : d === 'up' ? h.mv.s === 2 : h.mv.s === 0); // 电梯上面的门、下面的门、船的栏杆
  const mvrBlocks = (c, y) => c.y1 > y + 0.65 && c.y0 < y + 1; // 这个墙挡不挡站在高度 y 的人
  const mvrBody = (id, x, z) => ({ id, x, z, y: 0, a: Math.PI / 2, vx: 0, vz: 0, vy: 0, ux: 0, uz: 0, st: 0, im: 0, air: 0, top: 0, mv: 0, ph: 0, ox: 0, oz: 0, sq: 0, lh: 0, seen: performance.now(), rx: performance.now(), ts: 0 });
  function mvrSay(id, s, net) { const h = mvr; if (!h) return; h.say[id] = { s, until: performance.now() + 1700 }; if (net && !h.local) { bcast({ t: 'mvq', id, s, lk: h.lvKey }); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } }
  function mvrFx(k, x, y, z, a) { const h = mvr; if (h && h.fx.length < 60) h.fx.push({ k, x, y, z, a: a == null ? 1 : a, t: 0 }); }

  // ───── 碰撞：两个转过的长方形（SAT）。回传：把 A 推出去的方向 n、深度 d、碰到的点 p ─────
  function mvrHit(ax, az, aa, al, aw, bx, bz, ba, bl, bw) {
    const dx = ax - bx, dz = az - bz; if (dx * dx + dz * dz > (al + aw + bl + bw) * (al + aw + bl + bw)) return null;
    const ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ba), sb = Math.sin(ba); let best = null;
    const test = (nx, nz, own) => { const d = dx * nx + dz * nz, ra = al * Math.abs(ca * nx + sa * nz) + aw * Math.abs(-sa * nx + ca * nz), rb = bl * Math.abs(cb * nx + sb * nz) + bw * Math.abs(-sb * nx + cb * nz), p = ra + rb - Math.abs(d); if (p <= 0) return false; if (!best || p < best.d - (own ? 0.012 : 0)) best = { d: p, nx: d < 0 ? -nx : nx, nz: d < 0 ? -nz : nz, own }; return true; };
    if (!test(cb, sb, 0) || !test(-sb, cb, 0) || !test(ca, sa, 1) || !test(-sa, ca, 1)) return null;
    const o = best.own, cx = o ? bx : ax, cz = o ? bz : az, c = o ? cb : ca, s = o ? sb : sa, l = o ? bl : al, w = o ? bw : aw, sg = o ? 1 : -1; let m = -1e9, px = 0, pz = 0, k = 0;
    for (const [u, v] of [[l, w], [l, -w], [-l, w], [-l, -w]]) { const x = cx + u * c - v * s, z = cz + u * s + v * c, q = (x * best.nx + z * best.nz) * sg; if (q > m + 0.03) { m = q; px = x; pz = z; k = 1; } else if (q > m - 0.03) { px += x; pz += z; k++; } }
    best.px = px / k; best.pz = pz / k; return best;
  }
  function mvrCirc(cx, cz, r, c) { // 圆 vs 墙：把圆推出去
    const qx = clamp(cx, c.x0, c.x1), qz = clamp(cz, c.z0, c.z1), dx = cx - qx, dz = cz - qz, d2 = dx * dx + dz * dz; if (d2 >= r * r) return null;
    const Q = MVR_Q; if (d2 > 1e-9) { const d = Math.sqrt(d2); Q.nx = dx / d; Q.nz = dz / d; Q.d = r - d; Q.px = qx; Q.pz = qz; return Q; }
    const l = cx - c.x0, rr = c.x1 - cx, t = cz - c.z0, b = c.z1 - cz, m = Math.min(l, rr, t, b); Q.px = cx; Q.pz = cz; Q.nx = m === l ? -1 : m === rr ? 1 : 0; Q.nz = m === l || m === rr ? 0 : m === t ? -1 : 1; Q.d = (m === l ? l : m === rr ? rr : m === t ? t : b) + r; return Q;
  }
  const MVR_Q = { nx: 0, nz: 0, d: 0, px: 0, pz: 0 }, MVR_RC = { x0: 0, z0: 0, x1: 0, z1: 0 }, MVR_AT = { x: 0, z: 0, y: 0, a: 0 }, MVR_WP = [0, 0]; // 每一步都要用的小东西只做一份，不每次新做

  // ───── 人走路 ─────
  function mvrThru(h, p) { // 放手那一下可能站在墙的另一边（东西挤过门口时）：放回原来那一边，不然会走到地图外面回不来
    if (p.gx != null) { const dx = p.x - p.gx, dz = p.z - p.gz, l = Math.hypot(dx, dz); if (l > 1e-4 && l < (p.gc ? 2.6 : 1)) { let t = 1; for (const c of h.ac) { if (!mvrBlocks(c, p.y)) continue; let a = 0, b = 1; if (Math.abs(dx) < 1e-9) { if (p.gx <= c.x0 || p.gx >= c.x1) b = -1; } else { const u = (c.x0 - p.gx) / dx, v = (c.x1 - p.gx) / dx; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (Math.abs(dz) < 1e-9) { if (p.gz <= c.z0 || p.gz >= c.z1) b = -1; } else { const u = (c.z0 - p.gz) / dz, v = (c.z1 - p.gz) / dz; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (b - a > 1e-6 && a > 0 && b < 1 && a < t) t = a; } if (t < 1) { t = Math.max(0, t - (MVR.R + 0.02) / l); p.x = p.gx + dx * t; p.z = p.gz + dz * t; p.vx = p.vz = 0; } } }
    p.gx = p.x; p.gz = p.z; p.gc = 0;
  }
  function mvrWalk(h, p, dt) {
    p.st = Math.max(0, p.st - dt); p.im = Math.max(0, p.im - dt); p.sq = Math.max(0, p.sq - dt * 4);
    const it = mvrLift(h, p.id), big = it && MVR_K[it.k].big; if (big && it.st !== 3 && it.st !== 4) { p.air = 0; p.vy = 0; p.gx = it.x; p.gz = it.z; p.gc = 1; return; } // 抬着大东西：位置由东西决定
    const wet = h.L.wets.length || h.L.rain ? mvrWet(h, p.x, p.z) : 0, sp = (it ? (MVR_K[it.k].w > 0.5 ? 3.6 : MVR.SPDS) : MVR.SPD) * (p.slow > 0 ? 0.6 : 1) * (p.ov ? 0.75 : 1), ux = p.st > 0 ? 0 : p.ux, uz = p.st > 0 ? 0 : p.uz, k = Math.min(1, (p.air ? 1.5 : wet >= 1 ? 1.7 : wet ? 6 : 12) * dt);
    p.vx += (ux * sp - p.vx) * k; p.vz += (uz * sp - p.vz) * k; p.x += p.vx * dt; p.z += p.vz * dt;
    const u = Math.hypot(ux, uz); if (u > 0.12) { p.a += mvrAng(Math.atan2(uz, ux) - p.a) * Math.min(1, 14 * dt); } p.mv = Math.hypot(p.vx, p.vz); p.ph += p.mv * dt;
    let on = 0; const x0 = p.x - p.vx * dt, z0 = p.z - p.vz * dt; for (const o of h.it) { if (!MVR_K[o.k].big || o.st > 2 || Math.abs(o.y - p.y) > 0.6 || (o.by && o.by.includes(p.id))) continue; const K = MVR_K[o.k], dx = p.x - o.x, dz = p.z - o.z; if (dx * dx + dz * dz > 2.6) continue; const c = Math.cos(o.a), s = Math.sin(o.a), q = mvrCirc(dx * c + dz * s, -dx * s + dz * c, MVR.R * 0.8, (MVR_RC.x0 = -K.hl, MVR_RC.z0 = -K.hw, MVR_RC.x1 = K.hl, MVR_RC.z1 = K.hw, MVR_RC)); if (q) { const nx = q.nx * c - q.nz * s, nz = q.nx * s + q.nz * c; on = 1; if (p.ov) continue; p.x += nx * q.d; p.z += nz * q.d; } }
    for (const id of h.G.ids) { const o = h.p[id]; if (!o || o === p || Math.abs(o.y - p.y) > 0.8) continue; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-4) { on = 1; if (p.ov) continue; const q = (0.5 - d) * 0.25; p.x += dx / d * q; p.z += dz / d * q; } } // 人跟人：轻轻推开
    const AC = h.ac, RR = MVR.R; for (let n = 0; n < 2; n++) for (let i = 0; i < AC.length; i++) { const c = AC[i]; if (p.x + RR < c.x0 || p.x - RR > c.x1 || p.z + RR < c.z0 || p.z - RR > c.z1 || !mvrBlocks(c, p.y)) continue; const q = mvrCirc(p.x, p.z, RR, c); if (q) { p.x += q.nx * q.d; p.z += q.nz * q.d; const vn = p.vx * q.nx + p.vz * q.nz; if (vn < 0) { p.vx -= vn * q.nx; p.vz -= vn * q.nz; } } }
    mvrThru(h, p);
    p.cb = on && u > 0.5 && Math.hypot(p.x - x0, p.z - z0) < 0.45 * dt ? (p.cb || 0) + dt : Math.max(0, (p.cb || 0) - dt); if (p.cb > 0.65 && !p.ov) { p.ov = h.t + 0.35; p.cb = 0; if (p.id === me.id) sfx.whoosh(); } if (p.ov && !on && h.t > p.ov) p.ov = 0; // 大东西 / 人挡着走廊：一直推就爬过去
    let f = mvrFloor(h, p.x, p.z); if (h.L.water && f < -0.5) { const b = h.L.back || h.L.sp; mvrFx('splash', p.x, 0, p.z); p.x = b[0]; p.z = b[1]; p.y = 0; p.st = 0.8; f = 0; }
    if (p.air || f < p.y - 0.5) { if (!p.air) { p.air = 1; p.vy = 0; p.top = p.y; } p.vy -= MVR.G * dt; p.y += p.vy * dt; if (p.y <= f) { p.y = f; p.air = 0; p.sq = 1; if (p.top - f > 1.4) { p.st = 0.7; mvrFx('dust', p.x, f, p.z, 1.4); if (p.id === me.id) { sfx.hit(); fx.vib(40); } } } } else p.y = f > p.y ? Math.min(f, p.y + 5 * dt + (h.L.mv ? 1 : 0)) : Math.max(f, p.y - 6 * dt - (h.L.mv ? 1 : 0));
    const R = h.rb; if (R && !p.im && p.st <= 0 && Math.hypot(R.x - p.x, R.z - p.z) < 0.62) { p.st = 0.9; p.im = 2.6; p.vx = Math.cos(R.a) * 3; p.vz = Math.sin(R.a) * 3; mvrFx('slip', p.x, p.y, p.z); if (p.id === me.id) { sfx.whoosh(); fx.vib(50); if (it) mvrLetGo(h, p.id, { vx: p.vx, vy: 3, vz: p.vz }); } else if (role === 'host' && it) mvrFree(h, p.id, 1); } // 踩到扫地机器人
  }

  // ───── 抬大东西：每个人推自己那一头（想要自己那一头走成摇杆的速度），身体是一块刚体 ─────
  function mvrHelp(h, it, dt) { // 大家一直推可是卡住：慢慢带它转去过得了的角度（只有房主算，客人跟着修正）
    if (role !== 'host' && !h.local) return; let u = 0; for (const id of it.by) { const p = h.p[id]; if (p.st <= 0) u = Math.max(u, Math.hypot(p.ux, p.uz)); } if (u < 0.35 || h.fz > 0 || h.t < 0) { it.jt = Math.max(0, (it.jt || 0) - dt * 0.5); it.sq = 0; return; } // 换方向那一下松手不算，慢慢退
    if (it.jx == null || Math.hypot(it.x - it.jx, it.z - it.jz) > 0.3 || Math.abs(mvrAng(it.a - it.ja)) > 0.4) { it.jx = it.x; it.jz = it.z; it.ja = it.a; it.jt = 0; } else it.jt = (it.jt || 0) + dt;
    if (it.sq > h.t) { const q = it.sqq, dx = q.x - it.x, dz = q.z - it.z, l = Math.hypot(dx, dz), da = mvrHalf(q.a - it.a), v = Math.min(1.5, l * 6 + 0.1), e = l || 1; it.vx = dx / e * v; it.vz = dz / e * v; it.w = clamp(da * 6, -1.8, 1.8); if (l < 0.06 && Math.abs(da) < 0.08) { it.sq = 0; it.vx = it.vz = it.w = 0; } return; }
    if (!(it.hp > h.t)) { if (it.jt < 1.3) return; it.hn = h.t - (it.hp || -99) < 12 ? Math.min(5, (it.hn || 0) + 1) : 0; it.hp = h.t + 1.4; it.jt = 0; it.hq = 0; if (it.hn) { let q = null; for (let n = it.hn * 3; h.nav && n >= 0; n -= 3) { q = mvrPose(h, it, n); if (q && Math.hypot(q.x - it.x, q.z - it.z) < 1.8) break; } if (q && Math.hypot(q.x - it.x, q.z - it.z) < 1.8) { it.sqq = q; it.sq = h.t + 1.6; mvrSay(it.by[0], '嘿——咻！', 1); return; } } } // 带了还是卡：挤过去（最近一个站得下的位置）
    if (!(it.hq > h.t)) { it.hq = h.t + 0.1; it.hs2 = h.nav ? mvrPose(h, it, 3) : null; } const q = it.hs2; if (!q || mvrGateU(h, h.p[it.by[0]], it.x, it.z, it.x + (q.x - it.x) * 3, it.z + (q.z - it.z) * 3, MVR_K[it.k].hl + 0.6) !== 1) return;
    const dx = q.x - it.x, dz = q.z - it.z, l = Math.hypot(dx, dz) || 1, v = Math.min(0.95, l * 3.5), k = Math.min(1, 14 * dt); it.vx += (dx / l * v - it.vx) * k; it.vz += (dz / l * v - it.vz) * k; it.w += (clamp(mvrHalf(q.a - it.a) * 3, -1.3, 1.3) - it.w) * k;
  }
  function mvrCarry(h, it, dt) {
    const K = MVR_K[it.k], by = it.by, n = by.length, c = Math.cos(it.a), s = Math.sin(it.a), I = (K.hl * K.hl + K.hw * K.hw) / 3 + 0.12, m = K.w / 2, wet = mvrWet(h, it.x, it.z), hands = mvrHands(K), slow = by.some(id => (h.p[id].slow || 0) > 0) ? 0.55 : 1;
    const V = (n >= K.need ? MVR.V2 + (n - K.need) * 0.22 : n === 1 ? (K.need > 2 ? 0.7 : 0.9) : 1.75) * slow; it.up = n >= K.need ? 1 : 0;
    const U = id => { const p = h.p[id]; return p.st > 0 || h.fz > 0 || h.t < 0 ? [0, 0] : [p.ux, p.uz]; };
    if (n === 1 && K.need > 1) { // 一个人：拖着走。力气在中间，长的东西会自己慢慢转向走的方向
      const [ux, uz] = U(by[0]), u = Math.hypot(ux, uz), k = Math.min(1, (wet >= 1 ? 1.6 : 7) * dt); it.vx += (ux * V - it.vx) * k; it.vz += (uz * V - it.vz) * k;
      let w = 0; if (u > 0.2 && K.hl > K.hw * 1.25) w = clamp(mvrHalf((it.gaT > h.t - 0.1 ? it.ga : Math.atan2(uz, ux)) - it.a) * 2, -0.95, 0.95); it.w += (w - it.w) * Math.min(1, 6 * dt); it.sn = [0];
    } else {
      let fx0 = 0, fz0 = 0, tq = 0; const us = by.map(U), sn = it.sn && it.sn.length === n ? it.sn : by.map(() => 0);
      by.forEach((id, j) => { const g = hands[(h.cl[id] || {}).h] || hands[0], rx = g.x * c - g.z * s, rz = g.x * s + g.z * c, vx = it.vx - it.w * rz, vz = it.vz + it.w * rx, [ux, uz] = us[j], act = Math.hypot(ux, uz) > 0.12; let kx = ux * V - vx, kz = uz * V - vz;
        let cf = 0; for (let q = 0; q < n; q++) if (q !== j) cf = Math.max(cf, -(ux * us[q][0] + uz * us[q][1])); const miss = Math.hypot(kx, kz) / V; sn[j] = clamp(sn[j] + (cf > 0.35 && miss > 0.55 ? cf * miss * 0.75 : -0.9) * dt, 0, 1.05); // 反方向拉太久：手滑
        const G = (act ? 3.4 : 2.1) * (wet >= 1 ? 0.24 : wet ? 0.7 : 1); fx0 += kx * G; fz0 += kz * G; tq += rx * kz * G - rz * kx * G; });
      it.sn = sn; it.vx += fx0 / m / Math.max(1, n / 2) * dt; it.vz += fz0 / m / Math.max(1, n / 2) * dt; it.w += tq / (I * m) / Math.max(1, n / 2) * dt; it.w = clamp(it.w * (1 - 0.6 * dt), -4, 4);
    }
    mvrHelp(h, it, dt); const v = Math.hypot(it.vx, it.vz); if (v > 4) { it.vx *= 4 / v; it.vz *= 4 / v; }
    const gd = role === 'host' || h.local ? dt : dt * clamp(1.3 - (it.er || 0) * 1.9, 0.25, 1); it.x += it.vx * gd; it.z += it.vz * gd; it.a = mvrAng(it.a + it.w * gd); it.bc = Math.max(0, (it.bc || 0) - dt); const sx = it.x, sz = it.z; if (!(it.sq > h.t)) mvrSolve(h, it, by, 1); if (role !== 'host' && !h.local) { const ex = it.x - sx, ez = it.z - sz, e = Math.hypot(ex, ez); if (e > 0.04) { const k = 1 - 0.04 / e; it.ox -= ex * k; it.oz -= ez * k; } } /* 修正之后刚好卡进墙里：滑出来，不要跳 */ mvrGround(h, it, dt);
  }
  function mvrSolve(h, it, by, hard) { // 墙、别的大东西：推出来 + 撞到的反弹（会让它转）
    const K = MVR_K[it.k], hands = mvrHands(K), I = (K.hl * K.hl + K.hw * K.hw) / 3 + 0.12, R = K.hl + K.hw + 0.7; let hitV = 0, hx = 0, hz = 0;
    const fix = (q, k = 1) => { const rx = q.px - it.x, rz = q.pz - it.z, rn = rx * q.nz - rz * q.nx, im = 1 + rn * rn / I, l = q.d / im * k; it.x += q.nx * l; it.z += q.nz * l; it.a += rn / I * l; const vn = (it.vx - it.w * rz) * q.nx + (it.vz + it.w * rx) * q.nz; if (vn < 0) { const j = -1.18 * vn / im; it.vx += q.nx * j; it.vz += q.nz * j; it.w += rn / I * j; if (-vn > hitV) { hitV = -vn; hx = q.px; hz = q.pz; } } };
    const near = h.ac.filter(c => mvrBlocks(c, it.y) && Math.abs(c.cx - it.x) < c.hx + R && Math.abs(c.cz - it.z) < c.hz + R);
    for (let n = 0; n < 3; n++) {
      for (const c of near) { const q = mvrHit(it.x, it.z, it.a, K.hl, K.hw, c.cx, c.cz, 0, c.hx, c.hz); if (q) fix(q); }
      for (const id of by) { const hi = (h.cl[id] || {}).h | 0, g = hands[hi] || hands[0]; if (hi > 1 && K.hl >= 0.7) continue; const p = mvrSpot(it, hi); for (const c of near) { const q = mvrCirc(p.x, p.z, MVR.CR, c); if (q) { q.px = p.x; q.pz = p.z; fix(q); p.x += q.nx * q.d; p.z += q.nz * q.d; } } }
    }
    if (hard) for (const o of h.it) { if (o === it || !MVR_K[o.k].big || o.st > 2 || Math.abs(o.y - it.y) > 0.6) continue; const Q = MVR_K[o.k], q = mvrHit(it.x, it.z, it.a, K.hl, K.hw, o.x, o.z, o.a, Q.hl, Q.hw); if (!q) continue; fix(q, 0.55); if (!(o.by && o.by.length)) { o.x -= q.nx * q.d * 0.45; o.z -= q.nz * q.d * 0.45; o.vx = o.vz = o.w = 0; o.ch = h.t; const cc = h.ac.filter(c => mvrBlocks(c, o.y)); for (const c of cc) { const e = mvrHit(o.x, o.z, o.a, Q.hl, Q.hw, c.cx, c.cz, 0, c.hx, c.hz); if (e) { o.x += e.nx * e.d; o.z += e.nz * e.d; } } } }
    if (hard && hitV > 0.75 && !(it.bc > 0)) { it.bc = 0.32; mvrBump(h, it, hitV, hx, hz); }
    if (hard) by.forEach((id, j) => { const hi = (h.cl[id] || {}).h | 0; if (hi < 2 || K.hl < 0.7) return; const p = mvrSpot(it, hi); let sq = 0; for (const c of near) { const q = mvrCirc(p.x, p.z, MVR.CR, c); if (q && q.d > 0.1) sq = 1; } if (sq) h.p[id].nr = h.t; if (it.sn) it.sn[j] = clamp(it.sn[j] + (sq && !(it.hp > h.t) ? 0.034 : 0), 0, 1.05); }); // 站旁边的人被墙夹住：很快就手滑（旁边的人进不了门）
  }
  function mvrGround(h, it, dt) { // 站在地上、走楼梯、推下阳台
    const f = mvrFloor(h, it.x, it.z);
    if (it.y - f > 0.5) { it.st = 3; it.tv = 1; it.vy = 0; it.ch = h.t; for (const id of it.by.slice()) { if (role === 'host') mvrFree(h, id, 5); else if (h.cl[id]) h.cl[id] = { ...h.cl[id], i: -1 }; } return; }
    it.y = f > it.y ? Math.min(f, it.y + 5 * dt + (h.L.mv ? 1 : 0)) : Math.max(f, it.y - 5 * dt - (h.L.mv ? 1 : 0));
  }
  function mvrBump(h, it, v, x, z) { // 撞到墙：咚（每部手机自己放），房主才扣
    const K = MVR_K[it.k], mine = it.by.includes(me.id), k = clamp(v / 2.6, 0.2, 1); mvrFx('bump', x, it.y + K.h * 0.5, z, k); if (mine) { h.shake = Math.max(h.shake, 0.22 * k); fx.vib(Math.round(20 + 40 * k)); sfx.cush(k); if (k > 0.5) sfx.drum(); } else if (h.t - (h.bmT || 0) > 0.25) { h.bmT = h.t; sfx.cush(k * 0.4); }
    if (role !== 'host' || h.t < 0) return; it.nb = (it.nb || 0) + 1; for (const id of it.by) mvrStat(h, id).bp++; mvrNoise(h, x, z, 4 + 13 * k * (it.k === 'gramps' ? 1.6 : 1)); if (K.fr && v > 1.9) mvrHurt(h, it);
    if (v > 1.4 && Math.random() < 0.5) { const b = it.by.find(id => isBot(id)); if (b) mvrSay(b, ['慢点！', '哎哟！', '撞到了！'][Math.floor(Math.random() * 3)], 1); }
  }
  // ───── 丢出去 / 掉下来的东西 ─────
  function mvrFly(h, it, dt) {
    const K = MVR_K[it.k], r = K.big ? 0.1 : K.r * 0.7; it.vy -= MVR.G * dt; it.x += it.vx * dt; it.z += it.vz * dt; it.y += it.vy * dt; it.spin = (it.spin || 0) + dt * (it.tv ? 7 : 0); it.ft = (it.ft || 0) + dt;
    for (const c of h.ac) { if (it.x + r < c.x0 || it.x - r > c.x1 || it.z + r < c.z0 || it.z - r > c.z1 || c.y1 < it.y + 0.04 || c.y0 > it.y + K.h * 0.6) continue; if (K.big && it.y > 0.7 && c.y1 - it.y < 1.2) continue; const q = mvrCirc(it.x, it.z, r, c); if (q) { it.x += q.nx * q.d; it.z += q.nz * q.d; const vn = it.vx * q.nx + it.vz * q.nz; if (vn < 0) { it.vx -= 1.4 * vn * q.nx; it.vz -= 1.4 * vn * q.nz; if (vn < -1.5) { mvrFx('bump', it.x, it.y + 0.3, it.z, 0.4); sfx.cush(0.4); } } } }
    const f = mvrFloor(h, it.x, it.z); if (it.y > f || it.vy > 0) return;
    if (f < -0.5 && h.L.water) { it.y = f; it.vx = it.vz = it.vy = 0; if (role === 'host') { it.st = 5; it.wt = 1.6; } mvrFx('splash', it.x, 0, it.z); sfx.whoosh(); return; }
    it.y = f; const v = -it.vy, soft = h.it.some(o => o !== it && MVR_K[o.k].soft && o.st === 0 && mvrHit(it.x, it.z, it.a, K.hl, K.hw, o.x, o.z, o.a, MVR_K[o.k].hl + 0.25, MVR_K[o.k].hw + 0.25)) || K.soft || K.cat;
    if (soft && it.tv) { mvrFx('boing', it.x, it.y, it.z); sfx.rope(); it.vy = Math.min(3.6, v * 0.4); it.vx *= 0.35; it.vz *= 0.35; it.tv = 0; return; }
    if (v > 3) { mvrFx('dust', it.x, it.y, it.z, K.big ? 1.6 : 0.8); if (it.tv) { sfx.cush(K.big ? 1 : 0.5); if (K.big) { sfx.boom(); h.shake = Math.max(h.shake, 0.3); } } }
    if (role === 'host' && it.tv) { mvrNoise(h, it.x, it.z, K.big ? 45 : 5 + 16 * Math.min(1, K.w)); if (K.fr) mvrHurt(h, it); if (it.th) mvrStat(h, it.th).dr++; }
    it.tv = 0; if (v > 4 && !K.big) { it.vy = v * 0.28; it.vx *= 0.4; it.vz *= 0.4; return; } it.st = 0; it.vx = it.vz = it.vy = it.w = 0; it.spin = 0; it.ch = h.t; if (K.big) mvrSolve(h, it, [], 0);
  }

  // ───── 每一步 ─────
  function mvrIndex(h) { // 谁在抬什么（从 cl 算出来，只有这一个来源）
    for (const it of h.it) if (it.by.length) it.by = []; for (const id of h.G.ids) { const c = h.cl[id]; if (!c || c.i < 0) continue; const it = h.it[c.i]; if (!it || it.st === 4 || it.st === 5 || !h.p[id]) continue; if (!MVR_K[it.k].big) { it.by = [id]; it.st = 1; } else if (it.st !== 3) it.by.push(id); }
    for (const it of h.it) if (it.st === 1 && !it.by.length) { it.st = 3; it.tv = 0; it.vy = 0; it.vx = it.vz = 0; it.ch = h.t; } // 没人抱了：掉在地上
  }
  const mvrMine = (h, id) => h.local || id === me.id || (role === 'host' && (isBot(id) || (!awLive(id) && performance.now() - h.p[id].seen > 4000) || (!!h.N && performance.now() - h.p[id].seen > 6500))); // 这个人是不是我这部手机在算（掉线、锁屏的人：房主用电脑帮他走）
  function mvrMover(h, dt) { // 电梯 / 船：停一下 → 走 → 停一下 → 回来。门口有人、太重就不走
    const m = h.mv, D = h.L.mv; if (!D || h.t < 0) return; const op = m.p; m.tm += dt;
    if (m.s === 0 || m.s === 2) { const need = D.dw[m.s ? 1 : 0]; let ok = 1, w = 0; m.ov = 0;
      if (m.tm > need - 0.6) { const strip = D.k === 'boat' ? [{ x0: D.x0, x1: D.x1, z0: D.z0, z1: D.z1 }] : [m.s ? { x0: D.x0, x1: D.x1, z0: D.z0 - 0.3, z1: D.z0 + 0.3 } : { x0: D.x0, x1: D.x1, z0: D.z1 - 0.3, z1: D.z1 + 0.3 }]; // 只看现在这一层的门口：楼上有人等着，不能害电梯不上来
        for (const s of D.k === 'boat' && m.s ? [] : strip) { if (m.tm < need + 3) for (const id of h.G.ids) if (mvrIn(s, h.p[id].x, h.p[id].z)) ok = 0; for (const it of h.it) if (it.st < 3 && MVR_K[it.k].big && mvrHit(it.x, it.z, it.a, MVR_K[it.k].hl, MVR_K[it.k].hw, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, 0, (s.x1 - s.x0) / 2, (s.z1 - s.z0) / 2)) { ok = 0; it.gs = m.gs = h.t; if (D.k !== 'boat' && m.tm > need + 1.5 && (role === 'host' || h.local) && !it.by.some(id => Math.hypot(h.p[id].ux, h.p[id].uz) > 0.2)) it.z += ((mvrIn(D, it.x, it.z) ? (D.z0 + D.z1) / 2 : m.s ? D.z0 - 3 : D.z1 + 3) > it.z ? 1 : -1) * 0.5 * dt; } } } // 大东西夹在门口又没有人推：慢慢滑进去 / 滑出去，不然电梯永远不走
      if (D.cap) { for (const id of h.G.ids) if (mvrIn(D, h.p[id].x, h.p[id].z)) w++; for (const it of h.it) if (it.st < 4 && MVR_K[it.k].big && mvrIn(D, it.x, it.z)) w += Math.round(MVR_K[it.k].w); m.w = w; if (w > D.cap) { m.ov = 1; ok = 0; if (h.t - (h.bpT || -9) > 0.7) { h.bpT = h.t; if (Math.abs(h.me.x - 6) < 9) sfx.err(); } } }
      if (m.tm >= need && ok) { m.s = m.s ? 3 : 1; m.tm = 0; sfx.rope(); }
    } else { const k = clamp(m.tm / D.mt, 0, 1), e = k * k * (3 - 2 * k); m.p = m.s === 1 ? e : 1 - e; if (k >= 1) { m.s = m.s === 1 ? 2 : 0; m.tm = 0; sfx.ok(); } }
    if (D.k === 'boat') { const d = (m.p - op) * D.gap, T = h.L.truck; if (d) { for (const id of h.G.ids) { const p = h.p[id]; if (mvrIn(T.bed, p.x - h.bx, p.z - h.bz, 0.2)) { p.x += T.ux * d; p.z += T.uz * d; } } } h.bx = T.ux * m.p * D.gap; h.bz = T.uz * m.p * D.gap; }
  }
  function mvrStep(G, dt) {
    const h = mvr, L = h.L; h.t += dt; h.fz = Math.max(0, h.fz - dt); mvrMover(h, dt); h.rb = mvrBotPos(L, h.t);
    if (h.ac) h.ac.length = 0; else h.ac = []; for (const c of L.cols) { if (c.dyn && mvrOpen(h, c.dyn)) continue; if (c.boat) { h.ac.push({ ...c, x0: c.x0 + h.bx, x1: c.x1 + h.bx, z0: c.z0 + h.bz, z1: c.z1 + h.bz, cx: c.cx + h.bx, cz: c.cz + h.bz }); } else h.ac.push(c); }
    mvrIndex(h); if (role === 'host') h.it.forEach((it, i) => { const K = MVR_K[it.k], id = K.big && it.st < 3 && it.by.length && it.by.length < K.need && it.by.find(o => !isBot(o) && !h.p[o].ai); if (!id || h.t < 0) { it.al = 0; return; } it.al = (it.al || 0) + dt; if (it.al > 3) { it.al = 0; if (!G.ids.some(o => h.p[o].ai && mvrBr(h.p[o]).i === i)) mvrHear(id, MVR.SAY[4]); } }); // 真人自己抬着大东西等 3 秒：最近的电脑自己过来帮
    for (const id of G.ids) { const p = h.p[id]; if (!mvrMine(h, id)) continue; p.slow = Math.max(0, (p.slow || 0) - dt); p.ai = id !== me.id || h.auto ? 1 : 0; if (h.t < 0 || h.fz > 0) { p.ux = p.uz = 0; } else if (p.ai) { if (h.botsOff && id !== me.id) p.ux = p.uz = 0; else if (h.N) mvnBrain(h, p, dt); else mvrBrain(h, p, dt); } else { p.ux = h.in.x; p.uz = h.in.z; } if (p.hd) { p.ux = p.uz = p.mv = 0; continue; } mvrWalk(h, p, dt); }
    mvrIndex(h);
    for (const it of h.it) {
      const K = MVR_K[it.k];
      if (it.st === 3) mvrFly(h, it, dt);
      else if (it.st === 1) { const p = h.p[it.by[0]]; if (p) { it.x = p.x + Math.cos(p.a) * 0.42; it.z = p.z + Math.sin(p.a) * 0.42; it.y = p.y + 0.5; it.a = p.a; it.vx = p.vx; it.vz = p.vz; } }
      else if (K.big && it.by.length) { mvrCarry(h, it, dt); if (it.st === 3) continue; it.ch = h.t; for (const id of it.by) { const p = h.p[id], q = mvrSpot(it, h.cl[id].h), k = Math.min(1, dt * (p.lh > 0.2 ? 60 : 16)); p.lh += dt; const ox = p.x, oz = p.z; p.x += (q.x - p.x) * k; p.z += (q.z - p.z) * k; p.y = mvrFloor(h, p.x, p.z) > it.y + 0.5 || mvrFloor(h, p.x, p.z) < it.y - 0.7 ? it.y : mvrFloor(h, p.x, p.z); p.vx = (p.x - ox) / dt; p.vz = (p.z - oz) / dt; p.mv = Math.hypot(p.vx, p.vz); p.ph += p.mv * dt; p.a += mvrAng(Math.atan2(it.z - p.z, it.x - p.x) - p.a) * Math.min(1, dt * 14); if (id === me.id) { const H = it.hs || (it.hs = []); H.push([performance.now(), it.x, it.z, it.a, it.vx, it.vz, it.w]); if (H.length > 110) H.shift(); } } }
      else if (K.big && it.st < 3) { it.vx = it.vz = it.w = 0; mvrGround(h, it, dt); }
      else if (it.st === 0 && L.mv) { const f = mvrFloor(h, it.x, it.z); if (Math.abs(f - it.y) < 0.6) it.y = f; }
    }
    for (const id of G.ids) { const it = mvrLift(h, id); if (!it || !MVR_K[it.k].big) h.p[id].lh = 0; }
    if (role === 'host') mvrHostStep(G, dt);
  }

  // ───── 抓 / 放 / 丢（cl = 每个人现在抓着什么；房主说了算，自己先当作成功）─────
  const mvrStat = (h, id) => h.stat[id] || (h.stat[id] = { ld: 0, bp: 0, br: 0, ct: 0, dr: 0, hb: 0 }); // 装上车、撞墙、弄坏、接住、丢地上、帮抬
  const mvrLock = (h, i) => h.ci >= 0 && h.ct.m === 0 && h.ct.j === i && h.it[h.ci].st === 0; // 猫坐在上面
  function mvrFree(h, id, why) { // 房主：叫他放手（why：1 手滑 2 抓不到 3 装上车了 4 被接走 5 掉下去 6 猫坐着 7 猫跑了）
    const c = h.cl[id], it = mvrLift(h, id); h.cl[id] = { q: (c ? c.q : 0) + 1, i: -1, h: 0, why }; if (id === me.id || mvrMine(h, id)) mvrWhy(h, id, why, it); if (it) it.ch = h.t;
  }
  function mvrWhy(h, id, why, it) { // 被放手的人自己的反应
    const p = h.p[id]; if (why === 1) { p.st = 0.75; p.im = Math.max(p.im, 0.4); mvrFx('slip', p.x, p.y, p.z); }
    if (id !== me.id) return; if (why === 1) { sfx.pop(); fx.vib([30, 30, 60]); mvrMsg(h.t - (p.nr == null ? -9 : p.nr) < 0.4 ? '旁边太窄夹到手！去两头抓' : '手滑了！两个人要往同一边走', 1700); } if (why === 6) { sfx.err(); mvrMsg('猫坐着，不能搬！先把猫抱走', 1700); } if (why === 7) { sfx.pop(); mvrMsg('猫挣脱跑掉了！', 1300); }
  }
  function mvrTake(h, id, q, i, hd) { // 房主：id 想抓第 i 样东西
    const no = w => { h.cl[id] = { q, i: -1, h: 0, why: 0 }; mvrFree(h, id, w); return false; }; if (i < 0) { mvrDropped(h, id); h.cl[id] = { q, i: -1, h: 0, why: 0 }; return true; }
    const it = h.it[i], p = h.p[id], K = it && MVR_K[it.k]; if (!K || !p || it.st === 4 || it.st === 5) return no(2); if (mvrLock(h, i)) return no(6);
    if (!K.big) { if (it.st === 1 || (it.st === 3 && it.ft < 0.15) || Math.hypot(it.x - p.x, it.z - p.z) > 2.6 || (i === h.ci && h.ct.m === 3)) return no(2); h.cl[id] = { q, i, h: 0 }; it.st = 1; it.by = [id]; it.ft = 0; it.mvd = 1; it.ch = h.t; return true; }
    if (it.st === 3) return no(2); const used = h.G.ids.filter(o => o !== id && h.cl[o] && h.cl[o].i === i).map(o => h.cl[o].h);
    if (used.includes(hd)) { let b = -1, bd = 9; mvrHands(K).forEach((g, j) => { if (used.includes(j)) return; const s = mvrSpot(it, j), d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; b = j; } }); if (b < 0 || bd > 2.6) return no(2); h.cl[id] = { q: q + 1, i, h: b }; it.ch = h.t; return true; } // 那一头有人了：换旁边的空位
    const s = mvrSpot(it, hd); if (Math.hypot(s.x - p.x, s.z - p.z) > 2.6) return no(2); h.cl[id] = { q, i, h: hd }; it.ch = h.t; return true;
  }
  function mvrDropped(h, id) { const it = mvrLift(h, id); if (!it) return; it.ch = h.t; if (MVR_K[it.k].big && it.by.length === MVR_K[it.k].need && it.up) { mvrFx('dust', it.x, it.y, it.z, 0.7); mvrNoise(h, it.x, it.z, 5); } }
  function mvrLetGo(h, id, v) { // 我（或我算的人）放手 / 丢
    const it = mvrLift(h, id), p = h.p[id], c = h.cl[id]; if (!it) return; const K = MVR_K[it.k], q = c.q + 1; v = v || { vx: 0, vy: 0, vz: 0 };
    if (!K.big) { const far = Math.hypot(v.vx, v.vz) > 2, x = p.x + Math.cos(p.a) * 0.42, z = p.z + Math.sin(p.a) * 0.42; Object.assign(it, { st: 3, x, z, y: p.y + (far ? 0.95 : 0.4), vx: v.vx, vy: v.vy, vz: v.vz, tv: far ? 1 : 0, th: id, ft: 0, by: [], ch: h.t }); if (!far) { it.vx = it.vz = 0; } if (role !== 'host') h.th = [q, c.i, ...[it.x, it.y, it.z, it.vx, it.vy, it.vz].map(n => +n.toFixed(2)), it.tv]; } else mvrDropped(h, id);
    h.cl[id] = { q, i: -1, h: 0, at: performance.now() }; if (id === me.id) mvrNow();
  }
  function mvrPick(h, p) { // 旁边最适合抓的东西：{ i, h }
    let best = null; const f = [Math.cos(p.a), Math.sin(p.a)];
    h.it.forEach((it, i) => { const K = MVR_K[it.k]; if (it.st > 3 || it.st === 1 || (it.st === 3 && it.y - p.y > 1.6) || Math.abs(it.y - p.y) > 1.7 || (i === h.ci && h.ct.m === 3)) return;
      if (!K.big) { const dx = it.x - p.x, dz = it.z - p.z, d = Math.hypot(dx, dz); if (d > MVR.REACH + 0.1) return; const s = d - 0.35 * (dx * f[0] + dz * f[1]) / (d || 1) - (K.cat ? 0.5 : 0); if (!best || s < best.s) best = { i, h: 0, s }; return; }
      const used = h.G.ids.filter(o => o !== p.id && h.cl[o] && h.cl[o].i === i).map(o => h.cl[o].h); if (Math.hypot(it.x - p.x, it.z - p.z) > K.hl + 1.6) return;
      mvrHands(K).forEach((g, j) => { if (used.includes(j)) return; const q = mvrSpot(it, j, 0.1), d = Math.hypot(q.x - p.x, q.z - p.z); if (d > MVR.REACH) return; const s = d + (j > 1 && K.hl >= 0.7 ? 0.3 : 0) - (used.length ? 0.4 : 0); if (!best || s < best.s) best = { i, h: j, s }; }); });
    return best;
  }
  function mvrGrab() { // ✋ 按下去
    const h = mvr, G = mvrG(); if (!h || !G || !h.inG || G.ph !== 'play' || h.t < 0 || h.auto) return; const p = h.me; if (p.st > 0 || h.fz > 0) return;
    if (mvrLift(h, me.id)) { mvrLetGo(h, me.id); sfx.tap(); return; }
    const b = mvrPick(h, p); if (!b) { mvrSay(me.id, '太远了'); return; } if (mvrLock(h, b.i)) { mvrWhy(h, me.id, 6); return; } mvrDo(h, me.id, b.i, b.h);
  }
  function mvrDo(h, id, i, hd) { // 抓（房主 / 电脑：马上算；客人：先当作抓到，等房主说）
    const q = (h.cl[id] ? h.cl[id].q : 0) + 1; if (role === 'host') mvrTake(h, id, q, i, hd); else { h.cl[id] = { q, i, h: hd, at: performance.now() }; h.it[i].hs = null; }
    if (id === me.id) { const it = h.it[i]; if (mvrLift(h, id)) { sfx.pop(); fx.vib(18); h.me.sq = 0.6; if (MVR_K[it.k].cat) mvrMsg('抱稳！它 6 秒就会跑掉', 1500); } mvrNow(); }
  }
  function mvrToss(pw) { const h = mvr, G = mvrG(); if (!h || !G || G.ph !== 'play') return; const it = mvrLift(h, me.id); if (!it || MVR_K[it.k].big) return; const p = h.me, v = mvrTossV(it, pw); mvrLetGo(h, me.id, { vx: Math.cos(p.a) * v[0] + p.vx * 0.25, vy: v[1], vz: Math.sin(p.a) * v[0] + p.vz * 0.25 }); sfx.whoosh(); }
  const mvrTossV = (it, pw) => { const k = MVR_K[it.k].w > 0.5 ? 0.85 : 1; return [MVR.THROW * k * (0.5 + 0.55 * pw), MVR.TUP * (0.72 + 0.3 * pw)]; };

  // ───── 房主：装车、接住、手滑、机关、过关 ─────
  function mvrHurt(h, it) { if (it.dm >= 2 || h.t < 0) return; it.dm = (it.dm || 0) + 1; it.ch = h.t; h.br++; for (const id of it.by.length ? it.by : it.th ? [it.th] : []) mvrStat(h, id).br++; mvrNoise(h, it.x, it.z, 22); }
  function mvrNoise(h, x, z, a) { if (h.N) { if (role === 'host') { if (a >= 5) h.N.ns = [x, z]; mvnNoise(h, x, z, a); } return; } if (h.gi < 0 || role !== 'host' || h.t < 0) return; const g = h.it[h.gi]; if (g.st === 4) return; h.nz = Math.min(100, h.nz + a * clamp(1.25 - Math.hypot(g.x - x, g.z - z) / 11, 0.25, 1)); }
  function mvrPack(h, it) { // 车厢里找最低、最里面的位置（会避开易碎的；没地方了才叠上去）
    const T = h.L.truck, C = 0.2, NU = 17, NV = 11, hm = new Float32Array(NU * NV), top = new Int16Array(NU * NV).fill(-1), K = MVR_K[it.k];
    const cell = (u0, v0, u1, v1, f) => { for (let u = Math.max(0, Math.floor(u0 / C + 0.05)); u < Math.min(NU, Math.ceil(u1 / C - 0.05)); u++) for (let v = Math.max(0, Math.floor(v0 / C + 0.05)); v < Math.min(NV, Math.ceil(v1 / C - 0.05)); v++) f(u * NV + v); };
    h.it.filter(o => o.st === 4 && o.sl).sort((a, b) => a.sl[3] - b.sl[3]).forEach(o => { const Q = MVR_K[o.k], [u, v, r, y] = o.sl, du = r ? Q.hw : Q.hl, dv = r ? Q.hl : Q.hw; cell(u - du, v - dv, u + du, v + dv, c => { hm[c] = y + Q.h * 0.92; top[c] = h.it.indexOf(o); }); });
    let best = null; for (const r of K.hl === K.hw ? [0] : [0, 1]) { const du = r ? K.hw : K.hl, dv = r ? K.hl : K.hw; if (dv * 2 > NV * C + 0.05) continue; for (let u = du; u <= NU * C - du + 0.01; u += C) for (let v = dv; v <= NV * C - dv + 0.06; v += C) { let y = 0, fr = 0; cell(u - du, v - dv, u + du, v + dv, c => { if (hm[c] > y) y = hm[c]; if (top[c] >= 0 && MVR_K[h.it[top[c]].k].fr) fr = 1; }); const s = y * 2.2 + (NU * C - u) * 0.3 + Math.abs(v - NV * C / 2) * 0.05 + (fr ? (K.w >= 1 ? 5 : 0.8) : 0); if (!best || s < best.s) best = { s, u, v, r, y }; } }
    const ids = new Set(); const du = best.r ? K.hw : K.hl, dv = best.r ? K.hl : K.hw; if (K.w >= 1) cell(best.u - du, best.v - dv, best.u + du, best.v + dv, c => { if (top[c] >= 0 && hm[c] > best.y - 0.02 && MVR_K[h.it[top[c]].k].fr) ids.add(top[c]); });
    return { sl: [+best.u.toFixed(2), +best.v.toFixed(2), best.r, +best.y.toFixed(2)], crush: [...ids] };
  }
  function mvrSlot(h, it) { const T = h.L.truck, [u, v, r, y] = it.sl, p = T.P(1.1 + u, v - 1.1); it.x = p[0]; it.z = p[1]; it.y = T.fy + y; it.a = T.a + (r ? Math.PI / 2 : 0); it.vx = it.vz = it.vy = it.w = 0; }
  function mvrLoad(h, it) { // 装上车
    const i = h.it.indexOf(it), who = it.by.length ? it.by.slice() : it.th ? [it.th] : []; const r = mvrPack(h, it); it.st = 4; it.sl = r.sl; mvrSlot(h, it); it.ch = h.t; for (const id of who) { mvrStat(h, id).ld++; if (h.cl[id] && h.cl[id].i === i) mvrFree(h, id, 3); } it.by = [];
    for (const j of r.crush) mvrHurt(h, h.it[j]); if (h.ci >= 0 && h.ct.m === 3 && h.ct.j === i) mvrLoad(h, h.it[h.ci]);
  }
  function mvrHostStep(G, dt) {
    const h = mvr, L = h.L, T = L.truck; if (h.t < 0 || G.ph !== 'play') return;
    for (const it of h.it) { const K = MVR_K[it.k]; if (it.st === 4) continue;
      if (it.st === 5) { it.wt -= dt; if (it.wt <= 0) { const b = L.back || L.sp; it.st = 3; it.tv = 0; it.x = b[0] + Math.random() - 0.5; it.z = b[1] + (Math.random() - 0.5) * 0.6; it.y = 1.2; it.vy = 1.5; it.vx = it.vz = 0; it.ch = h.t; if (K.fr || K.soak) mvrHurt(h, it); } continue; }
      if (!K.tool && mvrIn(T.ld, it.x - h.bx, it.z - h.bz) && it.y < T.fy + 1.5 && !(it.st === 3 && it.vy > 0) && !(h.ci >= 0 && h.it[h.ci] === it && h.ct.m === 3)) { if (it.st === 3 && it.tv && K.fr) mvrHurt(h, it); mvrLoad(h, it); continue; }
      if (it.st < 3 && it.by.length > 1 && it.sn) { let j = 0; for (let q = 1; q < it.sn.length; q++) if (it.sn[q] > it.sn[j]) j = q; if (it.sn[j] >= 1) { it.sn = null; const id = it.by[j]; mvrFree(h, id, 1); if (K.fr) mvrHurt(h, it); mvrNoise(h, it.x, it.z, 22); mvrFx('dust', it.x, it.y, it.z, 1); mvrIndex(h); continue; } }
      if (it.by.length > 1 && it.up) for (const id of it.by) mvrStat(h, id).hb += dt;
      if (it.st === 3 && !K.big && it.tv && it.ft > 0.28 && it.vy < 1) { const f = mvrFloor(h, it.x, it.z); if (it.y - f < 1.9) for (const id of G.ids) { const p = h.p[id]; if (h.cl[id].i >= 0 || p.st > 0 || Math.abs(p.y - f) > 0.7 || (id === it.th && it.ft < 0.7) || Math.hypot(p.x - it.x, p.z - it.z) > 0.95) continue; const by = it.th; h.cl[id] = { q: h.cl[id].q + 1, i: h.it.indexOf(it), h: 0, why: 4 }; it.st = 1; it.by = [id]; it.tv = 0; it.ch = h.t; mvrStat(h, id).ct++; mvrFx('catch', p.x, p.y + 1.2, p.z); sfx.ok(); if (isBot(id)) mvrSay(id, '接住！', 1); break; } } // 接住
      if (K.soak && mvrPour(h) && it.st < 4 && !mvrRoof(h, it.x, it.z)) { it.wet = (it.wet || 0) + dt; if (it.wet > 3.4) { it.wet = -5; mvrHurt(h, it); } } else if (it.wet > 0) it.wet = Math.max(0, it.wet - dt * 0.5);
    }
    if (h.gi >= 0) { const g = h.it[h.gi]; h.nz = Math.max(0, h.nz - 4.2 * dt); const ck = h.it.find(o => o.k === 'clock'); if (ck && ck.st !== 4 && h.t > 20) { const k = Math.floor((h.t - 20) / 30); if (k !== h.ckN) { h.ckN = k; h.nz = Math.min(100, h.nz + 30); } } if (h.nz >= 100 && g.st !== 4) { h.nz = 30; h.wn++; h.pen += 8; } } // 阿公醒了：大家定住 2 秒、时间少 8 秒
    if (h.ci >= 0) mvrCat(G, h, dt);
    if (h.N) mvnHost(G, dt); const all = h.it.every(o => o.st === 4 || MVR_K[o.k].tool), tt = h.t + h.pen; if (all && !h.dn) h.dn = h.t; if (h.N && !all && h.N.lf <= 0) { h.N.ov = (h.N.ov || 0) + dt; if (h.N.ov > 1.2) mvrFinish(G, false); return; } if ((h.dn && h.t - h.dn > 1.1) || (!all && tt >= L.tl)) mvrFinish(G, all);
  }
  function mvrCat(G, h, dt) { // 猫：坐在大东西上（那样东西就搬不动），过一阵换一个；放下过的空纸箱在附近 → 一定钻进去
    const c = h.it[h.ci], t = h.ct; if (c.st === 4) return; t.tm += dt;
    if (c.st === 1) { if (t.m !== 2) { t.m = 2; t.tm = 0; } if (t.tm > 6) { mvrFree(h, c.by[0], 7); c.st = 3; c.by = []; c.vy = 3.4; c.vx = (Math.random() - 0.5) * 3; c.vz = (Math.random() - 0.5) * 3; c.tv = 0; c.ft = 0; t.m = 1; t.tm = 0; t.j = -2; } return; }
    if (c.st === 3) { t.m = 1; t.j = -2; return; }
    if (t.m === 3) { const b = h.it[t.j]; c.x = b.x; c.z = b.z; c.y = b.y + 0.12; c.a = b.a; c.ch = h.t; return; }
    if (t.m === 0) { const o = h.it[t.j]; if (t.j >= 0 && (!o || o.st > 2)) { t.m = 1; t.j = -2; } else { if (o) { c.x = o.x; c.z = o.z; c.y = o.y + MVR_K[o.k].h * (o.k === 'sofa' ? 0.55 : 0.98); } const bx = h.it.findIndex(q => q.k === 'carton' && q.st === 0 && q.mvd && Math.hypot(q.x - c.x, q.z - c.z) < 6 && !mvrRoofless(h, q)); if (t.tm > (bx >= 0 ? 2 : 17)) { t.m = 1; t.j = bx >= 0 ? bx : -2; } return; } }
    if (t.j === -2) { const bx = h.it.findIndex(q => q.k === 'carton' && q.st === 0 && q.mvd && Math.hypot(q.x - c.x, q.z - c.z) < 6 && !mvrRoofless(h, q)), big = h.it.map((o, i) => i).filter(i => MVR_K[h.it[i].k].big && h.it[i].st < 3 && !h.it[i].by.length && i !== t.lj && !mvrRoofless(h, h.it[i])); t.j = bx >= 0 ? bx : big.length ? big[Math.floor(Math.random() * big.length)] : -1; t.lj = t.j; }
    const o = t.j >= 0 ? h.it[t.j] : { x: h.L.sp[0], z: h.L.sp[1], st: 0, by: [] }; if (t.j >= 0 && (o.st > 2 || o.st === 1 || o.by.length)) { t.j = -2; return; }
    const d = Math.hypot(o.x - c.x, o.z - c.z); c.ch = h.t; if (d < 0.55) { t.m = t.j >= 0 && o.k === 'carton' ? 3 : 0; t.tm = 0; return; }
    const w = mvrWay(h, c.x, c.z, o.x, o.z, 'cat'), dx = w[0] - c.x, dz = w[1] - c.z, l = Math.hypot(dx, dz) || 1; c.x += dx / l * 3 * dt; c.z += dz / l * 3 * dt; c.a = Math.atan2(dz, dx); c.y = mvrFloor(h, c.x, c.z);
  }
  const mvrRoofless = (h, o) => !h.L.roofs.some(r => mvrIn(r, o.x, o.z));
  function mvrFinish(G, all) { // 过关（或时间到）：算星星、写进房间
    const h = mvr; if (h.sent || performance.now() < (h.rt || 0)) return; h.sent = 1; const lk = h.lvKey, ld = h.it.filter(o => o.st === 4).length, tot = mvrCount(h), T = Math.round((h.t + h.pen) * 10) / 10, br = h.br, D = h.L.D, r = { t: T, ld, tot, br, s: h.N ? (all ? [1, h.N.lf >= h.N.mx ? 1 : 0, T <= h.L.gd ? 1 : 0] : [0, 0, 0]) : all ? [1, T <= h.L.gd ? 1 : 0, br <= D.br ? 1 : 0] : [ld / tot >= 0.6 ? 1 : 0, 0, 0], all: all ? 1 : 0, wn: h.wn || 0, ...(h.N ? { lf: h.N.lf, mx: h.N.mx } : {}) }, F = h.fin && h.fin.lk === lk ? h.fin : (h.fin = { lk, r, stat: h.stat }), stat = F.stat; // 重试时用第一次的成绩，不会少一颗星
    const again = () => { if (mvr === h && h.lvKey === lk) { h.sent = 0; h.rt = performance.now() + 1500; } }; // 没存进去（网络断了一下）：1.5 秒后再存，一直到存进去或换关
    mvrSave(st => { const g = st.g; if (!g || mvrKey(g) !== lk || g.ph !== 'play') return false; mvrRs(g)[mvrIx(g)] = F.r; g.ph = 'clear'; g.stat = g.stat || {}; for (const id in stat) { const a = (g.stat[id] = g.stat[id] || {}); for (const k in stat[id]) a[k] = Math.round(((a[k] || 0) + stat[id][k]) * 10) / 10; } }).then(ok => { if (ok === false) again(); }, again);
  }
  const mvrStars = r => (r && r.s ? r.s.reduce((a, b) => a + b, 0) : 0);
  function mvrMutNext(st, skip) { // 下一关（skip = 跳过）
    const g = st.g, res = mvrRs(g); if (skip) res[mvrIx(g)] = { t: 0, ld: 0, tot: 0, br: 0, s: [0, 0, 0], skip: 1 }; g.vote = {}; g.rn = 0;
    if (mvrIx(g) >= mvrLs(g).length - 1) { g.ph = 'over'; const hum = g.ids.filter(id => !isBot(id)), sm = res.reduce((a, r) => a + mvrStars(r), 0); if (sm > 0 && hum.length) awardTeam(st, hum, sm >= 15 ? 3 : 2); return; }
    if (g.nt) g.nl++; else g.lv++; g.ph = 'play'; g.ids = mvrNextIds(st); g.n = g.ids.length; // 中途进来的人：下一关加入（电脑让位）；走掉的人拿掉
  }
  function mvrNextIds(st) { // 下一关谁玩（先做下一关的场景也要知道有几个人）
    const g = st.g, hum = st.players.filter(p => !p.bot && !isBot(p.id) && isOn(p.id)).map(p => p.id).slice(0, 8), keep = g.ids.filter(id => !isBot(id) && hum.includes(id)), late = hum.filter(id => !keep.includes(id)), bots = g.ids.filter(isBot), ids = keep.concat(late);
    while (bots.length && ids.length < Math.max(g.fill || 0, ids.length ? 0 : 1)) ids.push(bots.shift()); return ids.length ? ids : g.ids;
  }
  function mvrMutAgain(st) { const g = st.g; g.vote = {}; g.rn = (g.rn || 0) + 1; g.ph = 'play'; }
  function mvrVote(kind) { // 投票：这关重来 / 跳过（房主按了马上算；其他人过半才算）
    const lk = mvr && mvr.lvKey; if (!lk) return;
    mvrSave(st => { const g = st.g; if (!g || mvrKey(g) !== lk || (g.ph !== 'play' && !(g.ph === 'clear' && (kind === 're' || g.nt)))) return false; g.vote = g.vote || {}; const v = (g.vote[kind] = g.vote[kind] || {}); v[me.id] = 1; const hum = g.ids.filter(id => !isBot(id) && isOn(id)), yes = hum.filter(id => v[id]).length; if (role === 'host' || yes > hum.length / 2) { if (kind === 'skip') mvrMutNext(st, true); else mvrMutAgain(st); } });
  }
  function mvrNext() { const lk = mvr && mvr.lvKey; mvrSave(st => { const g = st.g; if (!g || mvrKey(g) !== lk || g.ph !== 'clear') return false; if (g.nt && !(mvrRs(g)[g.nl] || {}).all) { mvrMutAgain(st); g.ids = mvrNextIds(st); g.n = g.ids.length; } else mvrMutNext(st, false); }); }

  // ───── 网络 ─────
  const mvr2 = v => Math.round(v * 100) / 100;
  function mvrSendMe() { const h = mvr, p = h.me; if (h.local || !h.inG) return; const c = h.cl[me.id], m = { t: 'mvm', id: me.id, lk: h.lvKey, ts: Math.round(performance.now()), p: [mvr2(p.x), mvr2(p.z), mvr2(p.y), mvr2(p.a)], u: [mvr2(p.ux), mvr2(p.uz)], g: [c.q, c.i, c.h] }; if (p.st > 0) m.s = mvr2(p.st); if (h.th) m.th = h.th; if (h.N) { m.hd = p.hd || 0; m.cc = h.N.mc; } bcast(m); }
  const mvrItPack = (h, i) => { const o = h.it[i], a = [i, o.st, mvr2(o.x), mvr2(o.z), mvr2(o.y), mvr2(o.a), mvr2(o.vx || 0), mvr2(o.vz || 0), mvr2(o.vy || 0), mvr2(o.w || 0), o.dm || 0, (o.tv ? 1 : 0) | (o.mvd ? 2 : 0)]; if (o.st === 4) a.push(o.sl); return a; };
  function mvrSnap(G, full) {
    const h = mvr; if (h.local || !G) return; const now = performance.now(), it = []; h.it.forEach((o, i) => { if (full || h.t - (o.ch == null ? -9 : o.ch) < 1.6 || o.st === 3 || o.st === 5 || (o.by.length && MVR_K[o.k].big)) it.push(mvrItPack(h, i)); });
    const m = { t: 'mvs', id: me.id, lk: h.lvKey, T: mvr2(h.t), pn: h.pen, br: h.br, it, cl: {}, ec: {}, b: {}, n: [Math.round(h.nz), h.wn] }; for (const id of G.ids) { const c = h.cl[id], p = h.p[id]; m.cl[id] = [c.q, c.i, c.h, c.why || 0]; if (mvrMine(h, id) && id !== me.id) m.b[id] = [mvr2(p.x), mvr2(p.z), mvr2(p.y), mvr2(p.a), mvr2(p.ux), mvr2(p.uz), mvr2(p.st), p.hd || 0]; else if (id !== me.id && p.ts) m.ec[id] = Math.round(p.ts + now - p.rx); }
    if (h.L.mv) m.m = [h.mv.s, mvr2(h.mv.tm), mvr2(h.mv.p), h.mv.ov || 0]; if (h.ci >= 0) m.c = [h.ct.m, h.ct.j, mvr2(h.ct.tm)]; if (h.N) m.N = mvnPack(h); if (h.dn) m.dn = 1; if (full) m.sx = h.stat; bcast(m);
  }
  function mvrGlide(p, x, z, y, a, tele) { // 别人的位置：记下要去哪里和速度，画的时候顺顺地追过去
    const now = performance.now(), d = clamp((now - (p.nt || now - 100)) / 1000, 0.03, 0.7); if (p.tx != null && !tele && Math.hypot(x - p.tx, z - p.tz) < 5) { p.nvx = (x - p.tx) / d; p.nvz = (z - p.tz) / d; } else { p.nvx = p.nvz = 0; p.x = x; p.z = z; p.y = y; } p.tx = x; p.tz = z; p.ty = y; p.ta = a; p.nt = now;
  }
  function mvrOnMe(G, m) { // 别人的位置 + 他抓着什么
    const h = mvr, p = h.p[m.id]; if (!p || m.id === me.id || m.lk !== h.lvKey || !m.p) return; const now = performance.now(); if (h.N) { if (role === 'host' && (m.cc | 0) < (h.N.cc[m.id] || 0)) { p.seen = now; return; } /* 刚被抓到，他的手机还不知道：旧的位置不算 */ const hd = clamp(m.hd | 0, 0, h.L.N.cl.length); if (hd !== (p.hd || 0)) { p.hd = hd; p.hs = h.t; p.tx = null; } } mvrGlide(p, +m.p[0] || 0, +m.p[1] || 0, +m.p[2] || 0, +m.p[3] || 0); p.ux = clamp(+m.u[0] || 0, -1, 1); p.uz = clamp(+m.u[1] || 0, -1, 1); p.st = m.s ? Math.max(p.st, Math.min(1, m.s)) : 0; p.seen = p.rx = now; p.ts = m.ts;
    if (role !== 'host') return; const c = h.cl[m.id];
    if (m.th && m.th[0] > c.q) { const [q, i, x, y, z, vx, vy, vz, tv] = m.th, it = h.it[i]; if (it && c.i === i && !MVR_K[it.k].big && it.st === 1) { Object.assign(it, { st: 3, x, y, z, vx: clamp(vx, -9, 9), vy: clamp(vy, -2, 8), vz: clamp(vz, -9, 9), tv: tv ? 1 : 0, th: m.id, ft: 0, by: [], ch: h.t }); h.cl[m.id] = { q, i: -1, h: 0, why: 0 }; } }
    if (m.g[0] > h.cl[m.id].q) mvrTake(h, m.id, m.g[0], m.g[1], m.g[2] | 0); mvrIndex(h);
  }
  function mvrOnSnap(G, m) { // 房主的快照
    const h = mvr; if (m.lk !== h.lvKey || role === 'host') return; const now = performance.now(), d = m.T - h.t; h.t += Math.abs(d) > 1.2 ? d : d * 0.12; h.pen = m.pn; h.br = m.br; h.dn = m.dn ? h.dn || h.t : 0; h.nz = m.n[0]; h.wn = m.n[1]; if (m.sx) h.stat = m.sx; h.snAt = now;
    if (m.m) { const v = h.mv; if (v.s !== m.m[0]) { v.s = m.m[0]; v.tm = m.m[1]; } else v.tm += (m.m[1] - v.tm) * 0.3; if (Math.abs(v.p - m.m[2]) > 0.4) v.p = m.m[2]; v.ov = m.m[3]; } if (m.c) h.ct = { m: m.c[0], j: m.c[1], tm: m.c[2] };
    const mc = h.cl[me.id]; // 我自己抓着什么：我最新的那一次算数，除非房主已经处理过了
    for (const id of G.ids) { const c = m.cl[id]; if (!c) continue; if (id !== me.id || !mc) { h.cl[id] = { q: c[0], i: c[1], h: c[2] }; continue; } if (c[0] > mc.q || (c[0] === mc.q && c[1] !== mc.i && now - (mc.at || 0) > 1500)) { const was = mvrLift(h, id); h.cl[id] = { q: c[0], i: c[1], h: c[2], at: now }; if (c[1] < 0 && c[3]) mvrWhy(h, id, c[3], was); if (c[1] >= 0 && c[3] === 4) { sfx.ok(); fx.vib(30); mvrFx('catch', h.me.x, h.me.y + 1.2, h.me.z); } } }
    const my = mc || { q: 0, i: -1, h: 0 }, acked = m.cl[me.id] && m.cl[me.id][0] >= my.q;
    for (const a of m.it) { const it = h.it[a[0]]; if (!it) continue; const K = MVR_K[it.k], st = a[1], mine = my.i === a[0]; it.dm = a[10]; if (a[11] & 2) it.mvd = 1; it.sAt = now;
      if (st === 4) { if (it.st !== 4 && !(mine && !acked)) { const ox = it.x, oz = it.z, oy = it.y; it.st = 4; it.sl = a[12]; mvrSlot(h, it); it.ox = ox - it.x; it.oz = oz - it.z; it.oy = oy - it.y; } continue; }
      if (!K.big) { if (mine) continue; if (st === 1 && !acked && it.st === 3) continue; /* 我刚丢出去，房主还不知道 */ if (st === 1) { it.st = 1; continue; } const same = it.st === st; it.st = st; const ex = a[2] - it.x, ez = a[3] - it.z, ey = a[4] - it.y; it.x = a[2]; it.z = a[3]; it.y = a[4]; if (Math.hypot(ex, ez) < 3) { it.ox -= ex; it.oz -= ez; it.oy -= ey; } else it.ox = it.oz = it.oy = 0; it.vx = a[6]; it.vz = a[7]; it.vy = a[8]; it.a = a[5]; it.tv = a[11] & 1; if (!same) it.ft = 0; continue; }
      // 大东西：拿「房主算到我的输入的那一刻」我自己的记录来比，只修真的有差的部分（所以延迟不会把我拉回去）
      if (st === 3 && it.st !== 3) { it.st = 3; it.tv = a[11] & 1; } else if (st !== 3 && it.st === 3 && !(it.ft < 0.4)) it.st = st; else if (st === 5) it.st = 5; else if (it.st === 5) it.st = st;
      let bx = it.x, bz = it.z, ba = it.a, bvx = it.vx, bvz = it.vz, bw = it.w, H = null; if (mine && it.hs && it.hs.length && m.ec[me.id]) { const t = m.ec[me.id]; H = it.hs; let e = H[0]; for (const q of H) { if (q[0] <= t) e = q; else break; } if (Math.abs(e[0] - t) < 120) { bx = e[1]; bz = e[2]; ba = e[3]; bvx = e[4]; bvz = e[5]; bw = e[6]; } else if (t < H[0][0]) continue; /* 房主还没算到我抓上去的那一刻 */ }
      const ex = a[2] - bx, ez = a[3] - bz, ea = K.hl === K.hw ? mvrAng(a[5] - ba) : mvrAng(a[5] - ba), far = Math.hypot(ex, ez); h.errs.push(far); if (h.errs.length > 200) h.errs.shift(); it.er = (it.er || 0) * 0.75 + Math.min(1.5, far) * 0.25; /* 一直跟房主不一样 = 我这边猜错了（例如他那边卡住）→ 猜少一点 */
      it.x += ex; it.z += ez; it.a = mvrAng(it.a + ea); it.y = Math.abs(a[4] - it.y) > 0.4 || st === 3 ? a[4] : it.y; it.vx += (a[6] - bvx) * 0.6; it.vz += (a[7] - bvz) * 0.6; it.w += (a[9] - bw) * 0.6; if (st === 3) it.vy = a[8]; if (H) for (const q of H) { q[1] += ex; q[2] += ez; q[3] = mvrAng(q[3] + ea); }
      if (far < 2.4) { it.ox -= ex; it.oz -= ez; it.oa = mvrAng((it.oa || 0) - ea); } else it.ox = it.oz = it.oa = 0;
      if (st === 0 && !it.by.length) { it.vx = it.vz = it.w = 0; } }
    for (const id in m.b) { const p = h.p[id], b = m.b[id]; if (!p || id === me.id) continue; mvrGlide(p, b[0], b[1], b[2], b[3]); p.ux = b[4]; p.uz = b[5]; p.st = b[6]; if (h.N) p.hd = b[7] || 0; }
    if (m.N) mvnUnpack(h, m.N); mvrIndex(h);
  }
  function mvrSmooth(h, dt, now) { // 别人滑过去；东西的「画的位置」慢慢贴回「算的位置」
    if (h.N) mvnSmooth(h, dt, now);
    for (const id of h.G.ids) { const p = h.p[id]; if (mvrMine(h, id)) continue; const it = mvrLift(h, id); p.sq = Math.max(0, p.sq - dt * 4); if (it && MVR_K[it.k].big && it.st < 3) { p.tx = null; continue; } if (p.tx == null) continue; const age = Math.min(0.3, (now - p.nt) / 1000), gx = p.tx + (p.nvx || 0) * age, gz = p.tz + (p.nvz || 0) * age, k = 1 - Math.exp(-dt * 11), ox = p.x, oz = p.z; p.x += (gx - p.x) * k; p.z += (gz - p.z) * k; p.y += (p.ty - p.y) * (1 - Math.exp(-dt * 14)); p.a += mvrAng(p.ta - p.a) * k; p.mv = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.004); p.ph += p.mv * dt; p.vx = p.nvx; p.vz = p.nvz; }
    for (const it of h.it) { const o = Math.hypot(it.ox, it.oz), e = it.st === 4 ? Math.exp(-dt * 6.5) : Math.max(Math.exp(-dt * 7), o > 0.01 ? 1 - 3 * dt / o : 0); it.ox *= e; it.oz *= e; it.oy *= e; it.oa = (it.oa || 0) * e; }
  }
  function mvrDiff(h) { // 状态变了 → 放特效（装上车、弄坏、阿公醒、有人进车）
    for (const it of h.it) { if (it.st === 4 && it.s0 !== 4) { it.lt = h.t; mvrFx('load', it.x + h.bx, it.y + 0.5, it.z + h.bz, MVR_K[it.k].big ? 1.5 : 1); if (h.t > 0.5 || h.sent) { MVR_K[it.k].big ? sfx.ok() : sfx.chip(); if (MVR_K[it.k].big) h.shake = Math.max(h.shake, 0.18); } h.popT = h.t; } it.s0 = it.st; if ((it.dm || 0) > (it.d0 || 0)) { mvrFx('crack', it.x, it.y + 0.5, it.z); sfx.hit(); sfx.flip(); mvrMsg(`${MVR_K[it.k].n}${it.dm > 1 ? '全碎了' : '裂了'} 💔`, 1300); } it.d0 = it.dm || 0; }
    if (h.N) mvnDiff(h); else if (h.wn > h.w0) { h.fz = 2; h.wkT = h.t; const g = h.it[h.gi]; if (g) mvrFx('wake', g.x, g.y + 1.6, g.z); sfx.err(); fx.vib([80, 60, 80]); mvrMsg('阿公醒了！大家不要动 🤫<small>时间少 8 秒</small>', 2000); } h.w0 = h.wn;
  }
  function mvrMsg(t, ms) { const h = mvr; if (h) h.msg = { h: t, until: performance.now() + (ms || 1500) }; }

  // ───── 找路：人用平面格子；大东西用（x, z, 角度）的格子，所以电脑知道哪里要转 ─────
  function mvrHeap() { const K = [], V = []; return { get n() { return K.length; }, get top() { return K[0]; }, clear() { K.length = V.length = 0; }, push(k, v) { let i = K.length; K.push(k); V.push(v); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }, pop() { const r = V[0], k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return r; } }; }
  const MVR_N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  function mvrNav(h) { // 每一格：地多高、离墙多远
    const L = h.L, B = L.bd, C = MVR.CELL, nx = Math.ceil((B.x1 - B.x0) / C), nz = Math.ceil((B.z1 - B.z0) / C), N = nx * nz, fy = new Float32Array(N), cl = new Float32Array(N), lf = new Uint8Array(N), cols = L.cols.filter(c => !c.dyn), D = L.mv && L.mv.k === 'lift' ? L.mv : null;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = B.x0 + (i + 0.5) * C, z = B.z0 + (j + 0.5) * C, q = j * nx + i; if (D && mvrIn(D, x, z)) { lf[q] = 1; fy[q] = z < (D.z0 + D.z1) / 2 ? D.Y : 0; } else fy[q] = mvrFloor(h, x, z); if (L.water && fy[q] < -0.5) { cl[q] = 0; continue; } let m = 2.2; for (const c of cols) { if (!mvrBlocks(c, fy[q])) continue; const dx = Math.max(c.x0 - x, 0, x - c.x1), dz = Math.max(c.z0 - z, 0, z - c.z1), d = Math.hypot(dx, dz); if (d < m) m = d; } cl[q] = m; }
    h.nav = { C, nx, nz, N, fy, cl, lf, cols, x0: B.x0, z0: B.z0, soft: new Uint8Array(N), softT: -9 }; h.nf = new Map(); h.pl = {};
  }
  const mvrCell = (n, x, z) => clamp(Math.floor((z - n.z0) / n.C), 0, n.nz - 1) * n.nx + clamp(Math.floor((x - n.x0) / n.C), 0, n.nx - 1);
  function mvrNear(n, x, z, r = 5) { const q = mvrCell(n, x, z); if (n.cl[q] >= 0.3) return q; const i0 = q % n.nx, j0 = (q / n.nx) | 0; let b = q, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = i0 + i, c = j0 + j; if (a < 0 || c < 0 || a >= n.nx || c >= n.nz) continue; const k = c * n.nx + a; if (n.cl[k] < 0.3) continue; const d = i * i + j * j; if (d < bd) { bd = d; b = k; } } return b; }
  function mvrField(h, x, z, me) { // 从目的地算回去：每一格要走多远。只算到问路的那一格（me）为止，有人站更远再接着算；同一格画面最多重算一张旧的，手机才不会顿一下
    const n = h.nav, t = mvrNear(n, x, z), old = h.nf.get(t); if (old && h.t >= old.at && (h.t - old.at < 1.6 || (n.fw === h.t && h.t - old.at < 2.4))) { mvrFlood(n, old, me); return old.F; } n.fw = h.t;
    if (h.t - n.softT > 0.8 || h.t < n.softT) { n.softT = h.t; n.soft.fill(0); for (const o of h.it) { const K = MVR_K[o.k]; if (!K.big || o.st > 2) continue; const R = K.hl + K.hw + 0.3, c = Math.cos(o.a), s = Math.sin(o.a); for (let zz = o.z - R; zz <= o.z + R; zz += n.C) for (let xx = o.x - R; xx <= o.x + R; xx += n.C) { const dx = xx - o.x, dz = zz - o.z; if (Math.abs(dx * c + dz * s) < K.hl + 0.25 && Math.abs(-dx * s + dz * c) < K.hw + 0.25 && xx > n.x0 && zz > n.z0) n.soft[mvrCell(n, xx, zz)] = 1; } } }
    let e = old; if (!e) { e = n.fp && n.fp.pop() || { F: new Float32Array(n.N), H: mvrHeap(), at: 0 }; h.nf.set(t, e); if (h.nf.size > 30) { const k0 = h.nf.keys().next().value; (n.fp || (n.fp = [])).push(h.nf.get(k0)); h.nf.delete(k0); } }
    e.at = h.t; e.F.fill(1e9); e.H.clear(); e.F[t] = 0; e.H.push(0, t); mvrFlood(n, e, me); return e.F;
  }
  function mvrFlood(n, E, me) {
    const F = E.F, H = E.H; while (H.n && H.top <= F[me]) { const q = H.pop(), f = F[q], i = q % n.nx, j = (q / n.nx) | 0; for (let e = 0; e < 8; e++) { const N8 = MVR_N8[e], a = N8[0], b = N8[1], l = N8[2], x1 = i + a, z1 = j + b; if (x1 < 0 || z1 < 0 || x1 >= n.nx || z1 >= n.nz) continue; const k = z1 * n.nx + x1; if (n.cl[k] < 0.3) continue; if (l > 1 && (n.cl[j * n.nx + x1] < 0.3 || n.cl[z1 * n.nx + i] < 0.3)) continue; const dy = n.fy[k] - n.fy[q], lift = n.lf[k] || n.lf[q]; if (!lift && dy < -0.45) continue; const c = f + l * (n.soft[k] ? 9 : 1) * (n.cl[k] < 0.42 ? 1.25 : 1) * (n.lf[k] ? 2.4 : 1) + (!lift && dy > 0.45 ? 8 : 0); if (c < F[k] - 1e-4) { F[k] = c; H.push(c, k); } } }
  }
  function mvrWay(h, x, z, tx, tz) { // 从 (x, z) 往 (tx, tz) 走，下一个要走去的点
    const n = h.nav, W = MVR_WP; W[0] = tx; W[1] = tz; let q = mvrNear(n, x, z, 3); const F = mvrField(h, tx, tz, q); if (F[q] > 1e8 || F[q] < 2.2) return W; let best = 0;
    for (let s = 0; s < 9; s++) { const i = q % n.nx, j = (q / n.nx) | 0; let b = -1, bf = F[q]; for (let e = 0; e < 8; e++) { const N8 = MVR_N8[e], x1 = i + N8[0], z1 = j + N8[1]; if (x1 < 0 || z1 < 0 || x1 >= n.nx || z1 >= n.nz) continue; const k = z1 * n.nx + x1; if (N8[2] > 1 && (n.cl[j * n.nx + x1] < 0.3 || n.cl[z1 * n.nx + i] < 0.3)) continue; if (F[k] < bf) { bf = F[k]; b = k; } } if (b < 0) break; q = b; const px = n.x0 + (q % n.nx + 0.5) * n.C, pz = n.z0 + (((q / n.nx) | 0) + 0.5) * n.C; if (!best || s < 2 || mvrSee(n, x, z, px, pz)) { best = 1; W[0] = px; W[1] = pz; } else break; }
    return W;
  }
  function mvrSee(n, x, z, ax, az) { const d = Math.hypot(ax - x, az - z), m = Math.ceil(d / 0.2); for (let s = 1; s <= m; s++) { const k = mvrCell(n, x + (ax - x) * s / m, z + (az - z) * s / m); if (n.cl[k] < 0.29 || n.soft[k]) return false; } return true; }
  function mvrFit(cols, K, x, z, a, y, m) { // 这个位置 + 角度放得下吗（连两头的人）
    const R = K.hl + 0.9; for (const c of cols) { if (!mvrBlocks(c, y) || Math.abs(c.cx - x) > c.hx + R || Math.abs(c.cz - z) > c.hz + R) continue; if (mvrHit(x, z, a, K.hl + m, K.hw + m, c.cx, c.cz, 0, c.hx, c.hz)) return false; for (const s of [1, -1]) if (mvrCirc(x + Math.cos(a) * (K.hl + MVR.OFF) * s, z + Math.sin(a) * (K.hl + MVR.OFF) * s, MVR.CR + m, c)) return false; } return true;
  }
  function mvrPlan(h, k, m) { // 大东西的路：从车厢算回去（每帧算一点点，不会卡）
    const key = k + (m ? ':t' : ''); if (h.pl[key]) return h.pl[key]; const n = h.nav, NA = MVR.NA, K = MVR_K[k], T = h.L.truck, P = (h.pl[key] = { K, F: new Float32Array(n.N * NA).fill(1e9), ok: new Uint8Array(n.N * NA), H: mvrHeap(), done: 0, m: m || 0.07 });
    for (let q = 0; q < n.N; q++) { const x = n.x0 + (q % n.nx + 0.5) * n.C, z = n.z0 + (((q / n.nx) | 0) + 0.5) * n.C; if (!mvrIn(T.ld, x, z)) continue; for (let a = 0; a < NA; a++) if (mvrPOk(h, P, q, a)) { P.F[q * NA + a] = 0; P.H.push(0, q * NA + a); } } return P;
  }
  function mvrPOk(h, P, q, a) { const n = h.nav, i = q * MVR.NA + a; if (P.ok[i]) return P.ok[i] === 1; const cl = n.cl[q], K = P.K; let r = 0; if (cl > K.hw) r = cl > K.hl + MVR.OFF + MVR.CR + P.m + 0.1 ? 1 : mvrFit(n.cols, K, n.x0 + (q % n.nx + 0.5) * n.C, n.z0 + (((q / n.nx) | 0) + 0.5) * n.C, a * Math.PI / MVR.NA, n.fy[q], P.m) ? 1 : 0; P.ok[i] = r ? 1 : 2; return !!r; }
  function mvrPlanRun(h, pops) { // 做一点还没做完的
    const n = h.nav, NA = MVR.NA, N8 = MVR_N8, ncl = n.cl, nfy = n.fy, nlf = n.lf, nx = n.nx, nz = n.nz, t0 = performance.now(); for (const key in h.pl) { const P = h.pl[key]; if (P.done) continue; const H = P.H, F = P.F, hw = P.K.hw, ok = P.ok; while (H.n && pops-- > 0) { if (!(pops & 63) && performance.now() - t0 > 5) return; const s = H.pop(), f = F[s], q = (s / NA) | 0, a = s % NA, i = q % nx, j = (q / nx) | 0; if (f > F[s] + 1e-3) continue;
      for (let da = 1; da < NA; da += NA - 2) { const a1 = (a + da) % NA, k = q * NA + a1; if (F[k] > f + 1.1 && (ok[k] ? ok[k] === 1 : mvrPOk(h, P, q, a1))) { F[k] = f + 1.1; H.push(f + 1.1, k); } }
      for (let e = 0; e < 8; e++) { const D = N8[e], x1 = i + D[0], z1 = j + D[1]; if (x1 < 0 || z1 < 0 || x1 >= nx || z1 >= nz) continue; const q1 = z1 * nx + x1, k = q1 * NA + a, w = 1 - (ncl[q1] - hw) / 0.55; if (Math.abs(nfy[q1] - nfy[q]) > 0.35 && !(nlf[q] || nlf[q1])) continue; const c = f + D[2] * (1 + 0.9 * (w < 0 ? 0 : w > 1 ? 1 : w)); if (F[k] > c + 1e-3 && (ok[k] ? ok[k] === 1 : mvrPOk(h, P, q1, a))) { F[k] = c; H.push(c, k); } } }
      if (!H.n) P.done = 1; if (pops <= 0) return; }
  }
  function mvrPose(h, it, steps) { // 大东西接下来要去的位置 + 角度（没路 = null）
    const n = h.nav, NA = MVR.NA; let P = mvrPlan(h, it.k); if (!P.done) return null; const pick = (P, R = 2, D = 2) => { const q0 = mvrCell(n, it.x, it.z), i0 = q0 % n.nx, j0 = (q0 / n.nx) | 0, a0 = ((Math.round(it.a / (Math.PI / NA)) % NA) + NA) % NA; let b = -1, bs = 1e9; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = i0 + i, z = j0 + j; if (x < 0 || z < 0 || x >= n.nx || z >= n.nz) continue; for (let d = -D; d <= D; d++) { const s = (z * n.nx + x) * NA + ((a0 + d + NA) % NA); if (P.F[s] > 1e8) continue; const c = (i * i + j * j) * 1.2 + d * d * 1.5 + (b < 0 ? 0 : 0); if (c < bs) { bs = c; b = s; } } } return b; };
    let s = pick(P); if (s < 0) { P = mvrPlan(h, it.k, 0.015); if (!P.done) return null; s = pick(P); if (s < 0) s = pick(P, 5, NA >> 1); if (s < 0) s = pick(P, 14, NA >> 1); /* 被甩到附近都没有路的角落：找远一点，不然两个电脑抓着站在那里不动，永远搬不完 */ if (s < 0) return null; }
    const d0 = P.F[s]; for (let t = 0; t < steps; t++) { const q = (s / NA) | 0, a = s % NA, i = q % n.nx, j = (q / n.nx) | 0; let b = s, bf = P.F[s]; for (const da of [1, NA - 1]) { const k = q * NA + (a + da) % NA; if (P.F[k] < bf) { bf = P.F[k]; b = k; } } for (const [dx, dz] of MVR_N8) { const x1 = i + dx, z1 = j + dz; if (x1 < 0 || z1 < 0 || x1 >= n.nx || z1 >= n.nz) continue; const k = (z1 * n.nx + x1) * NA + a; if (P.F[k] < bf) { bf = P.F[k]; b = k; } } if (b === s) break; s = b; }
    const q = (s / NA) | 0, T = h.L.truck, x = n.x0 + (q % n.nx + 0.5) * n.C, z = n.z0 + (((q / n.nx) | 0) + 0.5) * n.C; return P.F[s] < 0.5 ? { x: T.in[0], z: T.in[1], a: it.a + mvrHalf((s % NA) * Math.PI / NA - it.a), d: d0 } : { x, z, a: it.a + mvrHalf((s % NA) * Math.PI / NA - it.a), d: d0 };
  }

  // ───── 电脑队友：跟着真人一起抬（你往哪里走它就配合），没事做就搬小的 ─────
  const mvrBr = p => p.b || (p.b = { i: -1, h: 0, th: Math.random() * 0.4, t0: 0, w: 0, jam: 0, jt: 0, no: {}, lk: 0 });
  function mvrGateU(h, p, x, z, tx, tz, ext) { // 前面是电梯 / 船：门关着就等（1 = 可以走、0 = 等、2 = 去电梯中间站好）
    const D = h.L.mv, m = h.mv; if (!D) return 1; const R = D.k === 'boat' ? { x0: D.x0, x1: D.x1, z0: D.z0 + 0.4, z1: D.z1 + 4 } : D, now = mvrIn(R, x, z, 0.05), l = Math.hypot(tx - x, tz - z) || 1, ax = x + (tx - x) / l * (ext + 0.7), az = z + (tz - z) / l * (ext + 0.7), nxt = mvrIn(R, ax, az, 0.05) || mvrIn(R, tx, tz, 0.05);
    if (D.k === 'boat') { if (now) return z < 14.9 + h.bz && tz < z && !(m.s === 0) ? 0 : 1; if (!nxt) return 1; if (m.s === 0 && m.gs > h.t - 0.1) { const o = mvrLift(h, p.id); if (!o || o.gs > h.t - 0.1) return 1; } /* 大东西的头伸进船口：船在等它，不会开 → 抬它的人继续上船、空手的人可以去帮（以前两边互相等，永远卡住） */ return m.s === 0 && m.tm < D.dw[0] - (ext > 0.8 ? 2.2 : 0.7) ? 1 : 0; }
    const up = p.y > D.Y / 2, open = up ? m.s === 2 : m.s === 0, dw = D.dw[0]; if (now) { const out = tz < z ? 'up' : 'dn', ok = out === 'up' ? m.s === 2 : m.s === 0; return ok ? 1 : 2; }
    if (!nxt) return 1; if (!open || (m.tm > dw - (ext > 0.8 ? 2.6 : 1) && m.tm < dw + 0.3 && !mvrLiftBusy(h))) return 0; if (ext > 0.8) { const it = mvrLift(h, p.id); let own = 0; for (const id of it.by) if (mvrIn(D, h.p[id].x, h.p[id].z)) own++; if ((m.w || 0) - own + Math.round(MVR_K[it.k].w) + it.by.length > D.cap) return 0; } if (ext <= 0.8 && !mvrLift(h, p.id) && (m.w || 0) >= D.cap - 1) return 0; if (ext <= 0.8 && (m.w || 0) >= D.cap) return 0; return 1;
  }
  const mvrLiftBusy = h => h.it.some(o => o.by.length && MVR_K[o.k].big && mvrIn(h.L.mv, o.x, o.z, 0.8));
  function mvrGo(h, p, tx, tz, sp) { // 走过去；回传还差多远
    const d = Math.hypot(tx - p.x, tz - p.z), w = mvrWay(h, p.x, p.z, tx, tz), dx = w[0] - p.x, dz = w[1] - p.z, l = Math.hypot(dx, dz) || 1, g = mvrGateU(h, p, p.x, p.z, w[0], w[1], 0.3); let k = sp == null ? 1 : sp;
    if (g === 0) { p.ux = p.uz = 0; return 99; } if (g === 2) { const D = h.L.mv, cx = clamp(p.x, D.x0 + 0.6, D.x1 - 0.6), cz = clamp(p.z, D.z0 + 0.9, D.z1 - 0.9); p.ux = clamp((cx - p.x) * 2, -1, 1); p.uz = clamp((cz - p.z) * 2, -1, 1); return 99; }
    const R = h.rb; if (R && p.st <= 0 && Math.hypot(R.x - p.x, R.z - p.z) < 1.3) { const ex = p.x - R.x, ez = p.z - R.z, e = Math.hypot(ex, ez) || 1; p.ux = clamp(dx / l * 0.5 + ex / e, -1, 1); p.uz = clamp(dz / l * 0.5 + ez / e, -1, 1); return d; } // 绕开扫地机器人
    if (d < 0.5) k *= Math.max(0.35, d * 2); p.ux = dx / l * k; p.uz = dz / l * k; return d;
  }
  function mvrBrain(h, p, dt) {
    const b = mvrBr(p), L = h.L; p.ux = p.uz = 0; if (p.st > 0 || h.t < 0 || h.G.ph !== 'play') return; const it = mvrLift(h, p.id); b.th -= dt;
    if (it) { b.i = -1; b.had = 1; if (MVR_K[it.k].big) return mvrBrainBig(h, p, b, it, dt); return mvrBrainSmall(h, p, b, it, dt); } b.w = 0; b.jam = 0;
    if (b.out > h.t) { mvrGo(h, p, b.ox, b.oz); return; }
    if (h.mv && h.mv.ov && L.mv.cap && mvrIn(L.mv, p.x, p.z)) { b.out = h.t + 2.6; b.ox = (L.mv.x0 + L.mv.x1) / 2; b.oz = p.y > L.mv.Y / 2 ? L.mv.z0 - 1.6 : L.mv.z1 + 1.4; if (isBot(p.id)) mvrSay(p.id, '我出去！', 1); return; } // 超重：没抬东西的人先出去
    if (b.had) { b.had = 0; if (!h.full && isBot(p.id)) b.rest = h.t + 0.35 + Math.random() * 0.6; } if (b.rest > h.t) return; if (b.th <= 0 || b.i < 0) { b.th = 0.35 + Math.random() * 0.15; mvrThink(h, p, b); } if (b.i < 0) { if (Math.hypot(p.x - L.sp[0], p.z - L.sp[1]) > 1.6 && p.y > 0.2 === (L.sp[2] || 0) > 0.2) mvrGo(h, p, L.sp[0], L.sp[1], 0.6); return; }
    const o = h.it[b.i], K = MVR_K[o.k], sp = !h.full && isBot(p.id) ? 0.8 : 1; if (h.t - b.t0 > 14) { b.no[b.i] = h.t + 5; b.i = -1; return; }
    if (!K.big) { const d = mvrGo(h, p, o.x, o.z, sp); if (d < 0.85 && Math.abs(o.y - p.y) < 1.7) { mvrDo(h, p.id, b.i, 0); if (!mvrLift(h, p.id)) b.no[b.i] = h.t + 2; b.i = -1; } return; }
    const s = mvrSpot(o, b.h), d = mvrGo(h, p, s.x, s.z, sp); if (d < 0.62) { if (o.by.length && !isBot(p.id) === false && Math.random() < 0.6) mvrSay(p.id, ['来了！', '我抬这边', '一二三！'][Math.floor(Math.random() * 3)], 1); mvrDo(h, p.id, b.i, b.h); if (!mvrLift(h, p.id)) b.no[b.i] = h.t + 2; b.i = -1; }
  }
  function mvrFreeEnd(h, o, i, p) { // 这个大东西还有哪一头可以抓（先两头；贴墙的不要）
    const H = mvrHands(MVR_K[o.k]), used = h.G.ids.filter(id => id !== p.id && ((h.cl[id] && h.cl[id].i === i))).map(id => h.cl[id].h).concat(h.G.ids.filter(id => id !== p.id && h.p[id].b && h.p[id].b.i === i).map(id => h.p[id].b.h)); let b = -1, bs = 1e9;
    H.forEach((g, j) => { if (used.includes(j)) return; const s = mvrSpot(o, j), n = h.nav, cl = n.cl[mvrCell(n, s.x, s.z)]; const c = Math.hypot(s.x - p.x, s.z - p.z) * 0.4 + (j > 1 ? 4 : 0) + (cl < 0.16 ? 9 : 0); if (c < bs) { bs = c; b = j; } }); return b;
  }
  function mvrThink(h, p, b) { // 选下一件事
    const ids = h.N ? h.G.ids.filter(id => !(h.p[id].b && h.p[id].b.op) && !(h.p[id].hd && id !== p.id)) : h.G.ids, real = !h.auto && ids.some(id => !h.p[id].ai && isOn(id)), free = ids.filter(id => (h.p[id].ai || h.auto) && h.cl[id].i < 0), smalls = h.it.filter((o, i) => !MVR_K[o.k].big && !MVR_K[o.k].tool && o.st < 4 && o.st !== 1 && !(i === h.ci && h.ct.m === 3)).length, heavy = h.it.some(o => MVR_K[o.k].big && o.st < 3); let best = null;
    h.it.forEach((o, i) => { const K = MVR_K[o.k]; if (o.st > 2 || o.st === 1 || K.tool || (o.lk && !(h.N && h.N.op)) || (b.no[i] || 0) > h.t || (i === h.ci && h.ct.m === 3)) return; const d = Math.hypot(o.x - p.x, o.z - p.z) + Math.abs(o.y - p.y) * 4;
      if (K.big) { if (mvrLock(h, i)) return; const c = o.by.length, asg = ids.filter(id => id !== p.id && h.p[id].b && h.p[id].b.i === i && h.cl[id].i < 0).length; if (c + asg >= K.need) return; let s;
        if (c > 0) { const near = free.filter(id => id !== p.id && !(h.p[id].b && h.p[id].b.i === i) && Math.hypot(h.p[id].x - o.x, h.p[id].z - o.z) + Math.abs(o.y - h.p[id].y) * 4 < d - 0.4).length; /* 别人也要算楼上楼下，跟 d 一样：不然楼下每个人都以为别人比较近，没有人上去 */ if (near >= K.need - c - asg) return; s = d - 40; } // 有人在抬、人不够：最近的去帮忙
        else if (asg) s = d - 20; else if (real) { if (smalls > 0) return; s = 20 + d; } else if (free.length >= K.need || ids.length < K.need) s = d + 1.5; else { if (smalls > 0) return; s = 14 + d; }
        if (!best || s < best.s) best = { s, i, big: 1 }; return; }
      if (ids.some(id => id !== p.id && h.p[id].b && h.p[id].b.i === i && h.cl[id].i < 0)) return; let s = d + (K.fr && heavy ? 3 : 0) + (K.k === 'carton' && h.ci >= 0 && h.it[h.ci].st !== 4 ? 3 : 0); if (i === h.ci) { const want = h.it.filter((q, j) => MVR_K[q.k].big && q.st < 3 && !mvrLock(h, j)).length; s += want ? 7 : -8; } if (!best || s < best.s) best = { s, i }; });
    if (!best) { b.i = -1; return; } if (best.i !== b.i) { b.t0 = h.t; } b.i = best.i; b.h = best.big ? mvrFreeEnd(h, h.it[best.i], best.i, p) : 0; if (b.h < 0) b.i = -1;
  }
  function mvrBrainSmall(h, p, b, it, dt) { // 抱着小东西：送上车（有阳台就丢下去）
    const L = h.L, T = L.truck, K = MVR_K[it.k], C = L.chute; b.w += dt; if (C && p.y > 1.5 && !K.fr && !K.cat) { const d = mvrGo(h, p, C.x, C.z); if (d < 0.3) { p.ux = p.uz = 0; p.a += mvrAng(C.a - p.a) * Math.min(1, dt * 12); if (Math.abs(mvrAng(C.a - p.a)) < 0.08) { const v = mvrTossV(it, 0.85); mvrLetGo(h, p.id, { vx: Math.cos(p.a) * v[0], vy: v[1], vz: Math.sin(p.a) * v[0] }); if (isBot(p.id) && Math.random() < 0.5) mvrSay(p.id, '下面小心！', 1); } } return; }
    if (L.rain && K.soak && mvrRoof(h, p.x, p.z) && mvrPourSoon(h, 5)) { const w = mvrWay(h, p.x, p.z, T.in[0], T.in[1]), l = Math.hypot(w[0] - p.x, w[1] - p.z) || 1; if (!mvrRoof(h, p.x + (w[0] - p.x) / l * 0.8, p.z + (w[1] - p.z) / l * 0.8)) { if (isBot(p.id) && !(b.rn > h.t)) { b.rn = h.t + 9; mvrSay(p.id, '等雨小一点', 1); } return; } }
    mvrGo(h, p, T.in[0] + h.bx, T.in[1] + h.bz, !h.full && isBot(p.id) ? 0.84 : 1); if (b.w > 30) { b.no[h.cl[p.id].i] = h.t + 4; mvrLetGo(h, p.id); b.w = 0; }
  }
  function mvrBrainBig(h, p, b, it, dt) { // 抬着大东西：照路走自己那一头；有真人一起抬就跟着他
    const K = MVR_K[it.k], n = it.by.length, me2 = p.id, i = h.cl[me2].i, real = h.auto ? [] : it.by.filter(id => !h.p[id].ai), all = h.G.ids.length; if (mvrLock(h, i)) { mvrLetGo(h, me2); return; }
    if (h.L.mv && h.L.mv.cap && n > K.need && Math.round(K.w) + n > h.L.mv.cap && it.by.filter(id => h.p[id].ai).pop() === me2) { b.no[i] = h.t + 6; mvrLetGo(h, me2); return; } // 多一个人抬，电梯就超重：最后一个电脑放手（网络慢时四个人会同时抓钢琴，以前全部站在电梯口永远等）
    b.cm = b.cm > h.t ? b.cm : 0; const cmd = x => { if (b.cm) { x[0] = clamp(x[0] * 0.35 + b.cx, -1, 1); x[1] *= 0.35; } return x; }; const put = (x, z) => { const q = cmd([x, z]), l = Math.hypot(q[0], q[1]); p.ux = l > 1 ? q[0] / l : q[0]; p.uz = l > 1 ? q[1] / l : q[1]; };
    let uh = 0, hx = 0, hz = 0; if (real.length) { for (const id of real) { hx += h.p[id].ux; hz += h.p[id].uz; } hx /= real.length; hz /= real.length; uh = Math.min(1, Math.hypot(hx, hz)); }
    if (n < K.need && !real.length) { b.w += dt; if (b.w > 0.4 && b.w - dt <= 0.4 && all > n && isBot(me2)) mvrSay(me2, '帮我！', 1); if (all > n && b.w < 6 && h.G.ids.some(id => h.cl[id].i < 0 || !MVR_K[h.it[h.cl[id].i].k].big)) return; } else if (n >= K.need) b.w = 0;
    if (real.length && uh < 0.15) { b.jam = 0; return; } const T = h.L.truck; let ps = mvrPose(h, it, 4); if (ps && n === 1 && K.need > 1 && K.hl <= K.hw * 1.25 && Math.hypot(ps.x - it.x, ps.z - it.z) < 0.15) ps = mvrPose(h, it, 14); /* 方的东西一个人拖不会转：看远一点，不然路上说「先转」就站在那里不动 */ if (!ps) { if (real.length) put(hx, hz); return; }
    const solo = n === 1 && K.need > 1, s0 = solo ? it : mvrSpot(it, h.cl[me2].h), s1 = solo ? ps : mvrSpot({ ...it, x: ps.x, z: ps.z, a: ps.a }, h.cl[me2].h); let dx = (s1.x - s0.x) / 0.55, dz = (s1.z - s0.z) / 0.55, l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l; } if (solo) { it.ga = ps.a; it.gaT = h.t; }
    if (real.length) { const cx = ps.x - it.x, cz = ps.z - it.z, cl = Math.hypot(cx, cz) || 1; if ((hx * cx + hz * cz) / cl / uh > 0.15) put(dx * uh * 0.85 + hx * 0.15, dz * uh * 0.85 + hz * 0.15); else { put(hx, hz); b.dis = (b.dis || 0) + dt; if (b.dis > 3.5) { b.dis = -8; if (isBot(me2)) mvrSay(me2, h.L.D.hint || '往车子那边！', 1); } } return; } // 真人带路：他往出口走 → 照路配合转弯；他往别的地方走 → 跟着他
    if (b.pi !== i || ps.d < b.pd - 0.6 || h.fz > 0) { b.pi = i; b.pd = ps.d; b.pt = h.t; } else if (h.t - b.pt > 9 && !(h.L.mv && Math.hypot(it.x - (h.L.mv.x0 + h.L.mv.x1) / 2, it.z - (h.L.mv.z0 + h.L.mv.z1) / 2) < 4)) { b.pi = -1; b.no[i] = h.t + 2.5 + Math.random() * 2; mvrLetGo(h, me2); return; } // 9 秒都没有前进：放下、换个手再抬
    const g = mvrGateU(h, p, it.x, it.z, it.x + (ps.x - it.x) * 3, it.z + (ps.z - it.z) * 3, K.hl + 0.6); if (h.mv && h.mv.ov && h.L.mv.cap && mvrIn(h.L.mv, it.x, it.z, 0.3) && h.it.some((o, j) => j < i && o !== it && MVR_K[o.k].big && o.st < 3 && mvrIn(h.L.mv, o.x, o.z))) { const up = p.y > h.L.mv.Y / 2; put(0, up ? -0.8 : 0.8); return; } if (g === 0) { const D = h.L.mv; if (D.k === 'lift' && !mvrIn(D, it.x, it.z) && it.by.some(id => mvrIn({ x0: D.x0, x1: D.x1, z0: D.z0 - 0.5, z1: D.z1 + 0.5 }, h.p[id].x, h.p[id].z))) put(0, p.y > D.Y / 2 ? -0.6 : 0.6); return; } if (g === 2) { const D = h.L.mv, cx = (D.x0 + D.x1) / 2, cz = (D.z0 + D.z1) / 2, q = solo ? { x: cx, z: cz } : mvrSpot({ ...it, x: cx, z: cz, a: it.a + mvrHalf(Math.PI / 2 - it.a) }, h.cl[me2].h); put(clamp((q.x - s0.x) * 2, -1, 1), clamp((q.z - s0.z) * 2, -1, 1)); return; }
    let sp = K.fr || it.k === 'gramps' || h.gi >= 0 ? 0.72 : 0.92; if (mvrWet(h, it.x, it.z) >= 1) sp = 0.62; const v = Math.hypot(it.vx, it.vz) + Math.abs(it.w) * 0.6; b.jam = v < 0.16 && l > 0.25 ? b.jam + dt : Math.max(0, b.jam - dt * 2); if (b.jam > 1.4) { b.jam = 0; b.jt = h.t + 0.7; b.jx = -dx + (Math.random() - 0.5); b.jz = -dz + (Math.random() - 0.5); } if (b.jt > h.t) { put(b.jx * 0.8, b.jz * 0.8); return; } put(dx * sp, dz * sp);
  }
  function mvrHear(id, s) { // 有人喊话：电脑听得懂
    const h = mvr, G = mvrG(); if (!h || !G || role !== 'host') return; if (h.N) { mvnHear(h, id, s); if (s !== MVR.SAY[4]) return; } const i = h.cl[id] ? h.cl[id].i : -1, bots = G.ids.filter(o => o !== id && h.p[o].ai && mvrMine(h, o)), mates = i >= 0 ? bots.filter(o => h.cl[o].i === i) : [];
    if (s === MVR.SAY[0] || s === MVR.SAY[1]) for (const o of mates) { const b = mvrBr(h.p[o]); b.cm = h.t + 1.1; b.cx = s === MVR.SAY[0] ? -1 : 1; } else if (s === MVR.SAY[2]) for (const o of mates) h.p[o].slow = 3;
    else if (s === MVR.SAY[3]) for (const o of mates) { mvrBr(h.p[o]).no[i] = h.t + 2.5; mvrLetGo(h, o); }
    else if (s === MVR.SAY[4]) { const p = h.p[id]; let t = i >= 0 && MVR_K[h.it[i].k].big ? i : -1, bd = 9; if (t < 0) h.it.forEach((o, j) => { if (!MVR_K[o.k].big || o.st > 2 || o.by.length >= MVR_K[o.k].need) return; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; t = j; } }); const f = bots.filter(o => { const c = h.cl[o].i, q = h.it[c]; return c < 0 || !MVR_K[q.k].big || (c !== t && q.by.length === 1); }).sort((a, c) => Math.hypot(h.p[a].x - p.x, h.p[a].z - p.z) - Math.hypot(h.p[c].x - p.x, h.p[c].z - p.z))[0]; if (f && t >= 0) { if (h.cl[f].i >= 0) mvrLetGo(h, f); const b = mvrBr(h.p[f]); b.i = t; b.t0 = h.t; b.th = 3; b.h = mvrFreeEnd(h, h.it[t], t, h.p[f]); mvrSay(f, '来了！', 1); } }
  }

  // ───── 起关 / 每一格 ─────
  function mvrLevel(G) { // 换关 / 重来：全部东西放回原位
    const h = mvr, N = G.n || G.ids.length, nx = h.nx, pre = !!(nx && nx.g && h.r3 && nx.lv === mvrL(G) && nx.n === N), same = !!(h.r3 && h.r3.L && h.r3.L.lv === mvrL(G) && h.r3.n === N); if (!pre) mvrNxOff(h); const L = pre ? nx.L : mvrBuild(mvrL(G), N); Object.assign(h, { lvKey: mvrKey(G), G, L, t: -MVR.INTRO, acc: 0, p: {}, cl: {}, it: [], stat: {}, fx: [], say: {}, msg: null, mv: { s: 0, tm: 0, p: 0, ov: 0, w: 0 }, ci: -1, gi: -1, ct: { m: 0, j: -1, tm: 0 }, nz: 0, wn: 0, w0: 0, pen: 0, br: 0, dn: 0, sent: 0, fz: 0, bx: 0, bz: 0, rb: null, ac: [], shake: 0, th: null, errs: [], nav: null, full: 0, ckN: -1, popT: -9, jam: 0, jamT: -99, snT: 0, meT: 0, fsT: 0, endT: 0, in: { x: 0, z: 0 }, chg: null, lvN: (h.lvN || 0) + 1, slow3: 0 });
    L.sp[2] = mvrFloor(h, L.sp[0], L.sp[1]); h.mv.p = 0;
    L.items.forEach((o, i) => { h.it.push({ k: o.k, x: o.x, z: o.z, y: mvrFloor(h, o.x, o.z), a: o.a, st: 0, vx: 0, vz: 0, vy: 0, w: 0, by: [], ox: 0, oz: 0, oy: 0, oa: 0, dm: 0, d0: 0, s0: 0, ch: -9, ft: 0 }); if (o.k === 'cat') h.ci = i; if (o.k === 'gramps') h.gi = i; });
    if (h.ci >= 0) { h.ct.j = h.it.findIndex(o => o.k === 'sofa'); const c = h.it[h.ci], o = h.it[h.ct.j]; c.x = o.x; c.z = o.z; c.y = o.y + 0.45; }
    G.ids.forEach((id, i) => { const a = i / G.ids.length * Math.PI * 2, r = G.ids.length > 6 ? 0.95 : G.ids.length > 1 ? 0.75 : 0, p = (h.p[id] = mvrBody(id, L.sp[0] + Math.cos(a) * r, L.sp[1] + Math.sin(a) * r)); p.y = mvrFloor(h, p.x, p.z); h.cl[id] = { q: 0, i: -1, h: 0 }; mvrStat(h, id); });
    mvnInit(h, G); h.inG = G.ids.includes(me.id); h.me = h.p[me.id] || mvrBody(me.id, L.sp[0], L.sp[1]); h.cam = null; if (role === 'host') mvrBack(h, rel.get('movers:' + h.lvKey)); if (h.r3) { if (pre) mvrNxGo(h); else if (same) mvr3Again(h); else mvr3Level(); }
  }
  // 东西和时间只有房主手机有：每秒记一次，房主重开网页从这里接（不记的话全部搬回屋里、时间从头来）。手上抓着的放下来
  const mvrKeep = () => { const h = mvr; return { t: mvr2(h.t), pen: h.pen, br: h.br, nz: Math.round(h.nz), wn: h.wn, mv: h.mv, ct: h.ct, st: h.stat, me: [mvr2(h.me.x), mvr2(h.me.z), mvr2(h.me.y)], it: h.it.map((o, i) => mvrItPack(h, i)), N: h.N ? mvnKeep(h) : 0 }; };
  function mvrBack(h, o) {
    if (!o || !o.it || o.it.length !== h.it.length) return; Object.assign(h, { t: o.t, pen: o.pen, br: o.br, nz: o.nz, wn: o.wn, w0: o.wn }); Object.assign(h.mv, o.mv); Object.assign(h.ct, o.ct); Object.assign(h.stat, o.st); if (h.inG) [h.me.x, h.me.z, h.me.y] = o.me; mvnBack(h, o.N);
    o.it.forEach((a, i) => { const it = h.it[i], s = a[1]; Object.assign(it, { x: a[2], z: a[3], y: a[4], a: a[5], dm: a[10], d0: a[10], mvd: a[11] & 2 ? 1 : 0, ch: h.t }); if (s === 4) { it.st = it.s0 = 4; it.sl = a[12]; mvrSlot(h, it); } else if (s === 5) { it.st = 5; it.wt = 1.6; } else if (s) { it.st = 3; it.tv = 0; } });
  }
  function mvrLead(h, on) { // 算是一秒 60 步，画面不一定刚好对上（120Hz、偶尔慢一点）：画的时候先往前走还没算的那一点点，画完放回去，走路才不会一顿一顿
    const e = on && h.G.ph === 'play' ? h.acc : 0;
    for (const id of h.G.ids) { const p = h.p[id]; if (!p) continue; if (!on) { if (p.ld) { p.x = p.lx; p.z = p.lz; p.y = p.ly; p.ld = 0; } continue; } if (!e || !(p.vx || p.vz || p.air)) continue; const it = mvrLift(h, id); if (!mvrMine(h, id) && !(it && MVR_K[it.k].big && it.st < 3)) continue; p.ld = 1; p.lx = p.x; p.lz = p.z; p.ly = p.y; p.x += p.vx * e; p.z += p.vz * e; if (p.air) p.y = Math.max(p.y + p.vy * e, Math.min(p.y, mvrFloor(h, p.x, p.z))); }
    for (const it of h.it) { if (!on) { if (it.ld) { it.x = it.lx; it.z = it.lz; it.y = it.ly; it.a = it.la; it.ld = 0; } continue; } if (!e || !(it.st === 3 || it.by.length) || it.st > 3) continue; it.ld = 1; it.lx = it.x; it.lz = it.z; it.ly = it.y; it.la = it.a; it.x += (it.vx || 0) * e; it.z += (it.vz || 0) * e; if (it.st === 3) it.y += (it.vy || 0) * e; else if (MVR_K[it.k].big) it.a += (it.w || 0) * e; }
  }
  function mvrFrame() {
    const G = mvrG(), h = mvr; if (!G || !h) return; const now = performance.now(), raw = Math.min(0.25, (now - h.last) / 1000); h.last = now; h.local = mvrLocal(G); if (h.lvKey !== mvrKey(G)) mvrLevel(G); h.G = G; if (h.mk3) mvr3Step(h); else if (G.ph === 'clear') mvrNxStep(h, G);
    if (G.ph === 'play') {
      if (role === 'host' || h.auto) { if (!h.nav) { mvrNav(h); for (const o of h.it) if (MVR_K[o.k].big) mvrPlan(h, o.k); } mvrPlanRun(h, 6000); }
      mvrInput(h); h.acc = Math.min(h.acc + raw * (h.speed || 1), 0.12 * (h.speed || 1)); while (h.acc >= 1 / 60 && mvr === h) { h.acc -= 1 / 60; mvrStep(G, 1 / 60); } if (role === 'host' && !h.sent) rel.put('movers:' + h.lvKey, mvrKeep);
      if (h.t < 0 && h.t > -3) { const n = Math.ceil(-h.t); if (fx.once('mvrc:' + h.key + h.lvKey + ':' + n)) sfx.tick(); } else if (h.t >= 0 && fx.once('mvrgo:' + h.key + h.lvKey)) sfx.go();
      if (!h.local) { const gap = netGap(); if (h.inG && now - h.meT >= Math.max(MVR.SEND, gap * 0.9)) { h.meT = now; mvrSendMe(); } if (role === 'host' && now - h.snT >= Math.max(MVR.SNAP, gap * 0.9)) { h.snT = now; const f = now - h.fsT > 1300; if (f) h.fsT = now; mvrSnap(G, f); } }
    } else { h.endT += raw; for (const id of G.ids) { const p = h.p[id]; if (p) { p.ux = p.uz = p.vx = p.vz = 0; p.mv = 0; p.tx = null; } } if (role === 'host' && G.ph === 'clear' && h.endT > MVR.NEXT / 1000 && G.ids.some(id => id !== me.id && !isBot(id))) { h.endT = -99; mvrNext(); } }
    mvrSmooth(h, raw, now); mvrDiff(h); for (const f of h.fx) f.t += raw; if (h.fx.length) h.fx = h.fx.filter(f => f.t < 1.1); h.shake = Math.max(0, h.shake - raw * 1.6);
    mvrLead(h, 1); try { mvrDraw(G, raw, now); } finally { mvrLead(h, 0); } if (now - (h.hudT || 0) > 90) { h.hudT = now; mvrHud(G); }
  }
  function mvrInput(h) { // 摇杆 / 键盘 → 方向
    let x = 0, z = 0; if (h.joy) { x = h.joy.x; z = h.joy.y; } else { const k = h.keys; x = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0); z = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } }
    h.in.x = x; h.in.z = z; if (h.chg != null && !(mvrLift(h, me.id) && !MVR_K[mvrLift(h, me.id).k].big)) h.chg = null;
  }
  const mvrPow = h => (h.chg == null ? 0 : clamp((performance.now() - h.chg) / 650, 0, 1));
  function mvrThrowGo() { const h = mvr; if (!h || h.chg == null) return; const p = mvrPow(h); h.chg = null; mvrToss(p); }
  function mvrShout(s) { const h = mvr; if (!h || !h.inG) return; mvrSay(me.id, s, 1); mvrHear(me.id, s); sfx.tap(); }

  // ───── HUD ─────
  const mvrFmt = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const mvrSet = (id, v) => { const e = $(id); if (e && e.innerHTML !== v) e.innerHTML = v; };
  function mvrHud(G) {
    const h = mvr; if (!$('#mvrCv')) return; if (h.N) { mvnHud(h, G); return; } const L = h.L, D = L.D, tt = Math.max(0, h.t) + h.pen, ld = h.it.filter(o => o.st === 4).length;
    mvrSet('#mvrN', `📦 ${ld}<i>/${h.it.length}</i>`); mvrSet('#mvrT', `⏱ ${mvrFmt(L.tl - tt)}`); const te = $('#mvrT'); if (te) { te.classList.toggle('gold', tt <= L.gd); te.classList.toggle('low', L.tl - tt < 20); }
    mvrSet('#mvrB', `💔 ${h.br}<i>/${D.br}</i>`); const be = $('#mvrB'); if (be) be.classList.toggle('low', h.br > D.br);
    if (G.ph !== 'play') { mvrSet('#mvrMeter', ''); mvrSet('#mvrMsg', ''); return; }
    let m = ''; const bar = (i, t, v, c) => `<span>${i}</span><em>${t}</em><b><u style="width:${Math.round(v * 100)}%;background:${c}"></u></b>`;
    if (h.gi >= 0 && h.it[h.gi].st !== 4) m = bar(h.fz > 0 ? '😠' : h.nz > 60 ? '😪' : '😴', h.fz > 0 ? '醒了！别动' : '声音', h.nz / 100, h.nz > 60 ? '#ff7b6b' : '#8fd6a0');
    else if (L.mv && L.mv.k === 'lift') m = bar('🛗', h.mv.ov ? `太重了 ${h.mv.w}/${L.mv.cap}，出来一个` : h.mv.s === 0 ? '在一楼' : h.mv.s === 2 ? '在二楼' : h.mv.s === 1 ? '往上…' : '往下…', h.mv.ov ? 1 : h.mv.p, h.mv.ov ? '#ff7b6b' : '#f2c14e');
    else if (L.rain) { const k = mvrRainK(Math.max(0.01, h.t)); m = bar(k >= 1 ? '⛈️' : k > 0.2 && k < 0.45 && h.t % 25 < 16 ? '🌩️' : '🌦️', k >= 1 ? '大雨！电器和书别出门' : h.t % 25 > 11 && h.t % 25 < 15.5 ? '快下大雨了' : h.mv.s === 0 ? '船靠岸' : '船漂走了', k, k >= 1 ? '#6fb7ff' : '#8fd6a0'); }
    mvrSet('#mvrMeter', m); const now = performance.now(); mvrSet('#mvrMsg', h.t < 0 ? `<div class="mvr-intro"><b>${esc(D.who)}</b><p>${D.line}</p><small>${D.goal}</small><small class="tip">💡 ${D.tip}</small></div>` : h.msg && h.msg.until > now ? `<div class="mvr-toast">${h.msg.h}</div>` : '');
    if (!h.inG) return; { const o = mvrLift(h, me.id), push = o && MVR_K[o.k].big && Math.hypot(h.in.x, h.in.z) > 0.4 && h.fz <= 0; h.jam = push && o.by.length >= MVR_K[o.k].need && Math.hypot(o.vx, o.vz) + Math.abs(o.w) * 0.5 < 0.2 ? (h.jam || 0) + 0.1 : 0; if (h.jam > 1.8 && h.t - (h.jamT || -99) > 7) { h.jamT = h.t; mvrMsg(D.hint ? `卡住了？${D.hint}` : '卡住了？退一步，一头先走，另一头慢慢摆过去', 2600); } } // 卡住两秒：教他怎么做
    const it = mvrLift(h, me.id), gb = $('#mvrGrab'), tb = $('#mvrToss'), b = it ? null : mvrPick(h, h.me), o = b ? h.it[b.i] : null; h.near = b; if (gb) gb.classList.toggle('dim', !it && !b);
    mvrSet('#mvrGrabI', it ? '🖐️' : '✊'); mvrSet('#mvrGrabT', it ? '放下' : o ? (mvrLock(h, b.i) ? '猫坐着' : `抓${MVR_K[o.k].n}`.slice(0, 6)) : '抓'); if (tb) tb.classList.toggle('on', !!(it && !MVR_K[it.k].big));
  }
  function mvrPop() { // ⋯：重来 / 跳过
    const cv = $('#mvrCv'), old = $('#mvrPop'); if (old) { old.remove(); return; } if (!cv) return;
    const d = document.createElement('div'); d.id = 'mvrPop'; d.innerHTML = `<button id="mvrRe">↺ 这关重来</button><button id="mvrSkip">⏭ 跳过这关</button><small>${role === 'host' ? '你是房主：按了马上算' : '过半的人按了才算'}</small>`; cv.appendChild(d);
    $('#mvrRe').onclick = () => { d.remove(); mvrVote('re'); }; $('#mvrSkip').onclick = () => { d.remove(); mvrVote('skip'); };
  }
  (() => { const s = document.createElement('style'); s.textContent = `
#mvrCv{overflow:hidden;background:#cfe6ea;touch-action:none;user-select:none;-webkit-user-select:none}
#mvrCv>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.mvr-hud{position:absolute;z-index:4;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) 0 calc(10px + env(safe-area-inset-left));display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none;color:#fff}
.mvr-hl{background:rgba(42,27,61,.78);border-radius:14px;padding:6px 11px;min-width:0;max-width:46%}
.mvr-hl b{display:block;font:900 14px var(--fd);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mvr-hl small{display:block;font-size:11px;opacity:.78;white-space:nowrap}
.mvr-hr{display:flex;gap:5px;align-items:center}
.mvr-hr span{background:rgba(42,27,61,.78);border-radius:12px;padding:7px 8px;font:800 13px var(--fd);font-variant-numeric:tabular-nums;white-space:nowrap}
.mvr-hr i{font-style:normal;opacity:.65;font-size:11px}
.mvr-hr .gold{color:#ffd76a}.mvr-hr .low{color:#ff9a8c}
.mvr-hr button{pointer-events:auto;width:38px;height:34px;border:0;border-radius:12px;background:rgba(42,27,61,.78);color:#fff;font:900 16px var(--fd)}
#mvrMeter{position:absolute;z-index:4;top:calc(56px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:7px;background:rgba(42,27,61,.78);border-radius:12px;padding:5px 10px;color:#fff;font:700 12px var(--fd);white-space:nowrap;pointer-events:none}
#mvrMeter:empty{display:none}#mvrMeter em{font-style:normal}#mvrMeter b{width:70px;height:7px;border-radius:5px;background:rgba(255,255,255,.2);overflow:hidden}#mvrMeter u{display:block;height:100%;border-radius:5px;transition:width .15s}
#mvrMsg{position:absolute;z-index:5;left:0;right:0;top:calc(96px + env(safe-area-inset-top));display:flex;justify-content:center;pointer-events:none}
.mvr-toast{background:rgba(42,27,61,.88);color:#fff;border-radius:14px;padding:9px 15px;font:800 15px var(--fd);text-align:center;animation:mvrin .18s both}.mvr-toast small{display:block;font-size:11px;opacity:.8}
.mvr-intro{background:#fffaf0;color:#3a2550;border:3px solid #2a1b3d;border-radius:20px;padding:12px 18px;max-width:300px;text-align:center;box-shadow:0 5px 0 rgba(42,27,61,.35);animation:mvrin .25s both}
.mvr-intro b{font:900 17px var(--fd);color:#3a2550}.mvr-intro p{margin:4px 0 8px;font-size:14px}.mvr-intro small{display:block;font:800 13px var(--fd);color:#c4501f}.mvr-intro .tip{color:#5b4a75;font-weight:600;font-size:12px;margin-top:4px}
@keyframes mvrin{from{opacity:0;transform:translateY(-10px) scale(.94)}to{opacity:1;transform:none}}
.mvr-pad{position:absolute;z-index:5;left:0;right:0;bottom:0;display:flex;justify-content:space-between;align-items:flex-end;padding:0 calc(14px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left));pointer-events:none}
.mvr-pad>*{pointer-events:auto}
.mvr-joy{position:relative;width:128px;height:128px;border-radius:50%;background:radial-gradient(circle,rgba(42,27,61,.2) 55%,rgba(42,27,61,.42));border:3px solid rgba(255,250,240,.75);box-sizing:border-box;touch-action:none}
.mvr-joy b{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:#fffaf0;border:3px solid #2a1b3d;box-sizing:border-box;box-shadow:0 4px 0 rgba(42,27,61,.35);pointer-events:none}
.mvr-joy:not(.on) b{transition:transform .12s ease-out}
.mvr-btns{display:flex;align-items:flex-end;gap:10px;pointer-events:none!important}
.mvr-b{pointer-events:auto;touch-action:none;border:3px solid #2a1b3d;border-radius:50%;color:#2a1b3d;display:flex;flex-direction:column;align-items:center;justify-content:center;font:900 12px var(--fd);box-shadow:0 5px 0 rgba(42,27,61,.4);padding:0;transition:transform .08s,opacity .15s}
.mvr-b span{font-size:30px;line-height:1.1}.mvr-b small{font-size:12px;white-space:nowrap}.mvr-b:active{transform:translateY(4px)}
#mvrGrab{width:98px;height:98px;background:#ffcf4a}#mvrGrab.dim{background:#e9dfcd;opacity:.75}
#mvrToss{width:74px;height:74px;background:#ff8f5a;visibility:hidden}#mvrToss.on{visibility:visible}#mvrToss span{font-size:23px}
#mvrShout{position:absolute;z-index:5;left:0;right:0;bottom:calc(158px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:6px;pointer-events:none}
#mvrShout button{pointer-events:auto;border:2px solid #2a1b3d;background:rgba(255,250,240,.92);color:#2a1b3d;border-radius:14px;min-width:52px;height:38px;padding:0 9px;font:900 14px var(--fd);box-shadow:0 3px 0 rgba(42,27,61,.35)}#mvrShout button:active{transform:translateY(3px)}
#mvrPop{position:absolute;z-index:7;right:calc(10px + env(safe-area-inset-right));top:calc(50px + env(safe-area-inset-top));background:#fffaf0;border:3px solid #2a1b3d;border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:7px}#mvrPop button{border:0;border-radius:11px;background:#ffcf4a;color:#2a1b3d;font:900 14px var(--fd);padding:11px 15px}#mvrPop small{color:#5b4a75;font-size:11px;text-align:center}
.mvr-end{position:absolute;z-index:8;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:14px 14px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(transparent 30%,rgba(42,27,61,.55));animation:mvrfade .4s .5s both}
@keyframes mvrfade{from{opacity:0}to{opacity:1}}
.mvr-card{width:min(400px,100%);max-height:100%;overflow:auto;box-sizing:border-box;background:#fffaf0;color:#3a2550;border:3px solid #2a1b3d;border-radius:24px;padding:16px 16px 14px;text-align:center;box-shadow:0 7px 0 rgba(42,27,61,.4)}
.mvr-card h3{font:900 22px var(--fd);margin:0 0 4px;color:#3a2550}.mvr-card p{margin:2px 0 8px;font-size:13px;color:#5b4a75}
.mvr-stars{display:flex;justify-content:center;gap:8px;margin:8px 0 10px}.mvr-stars div{flex:1;background:#f3e8d6;border-radius:14px;padding:7px 4px;font:800 12px var(--fd);color:#8d7ea3}.mvr-stars div b{display:block;font-size:30px;line-height:1.15;filter:grayscale(1);opacity:.35}.mvr-stars .got{background:#ffe9a6;color:#3a2550}.mvr-stars .got b{filter:none;opacity:1;animation:mvrstar .5s calc(.7s + var(--i)*.28s) both cubic-bezier(.3,1.8,.5,1)}
@keyframes mvrstar{from{transform:scale(0) rotate(-60deg)}to{transform:none}}
.mvr-aw{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0 10px;text-align:left}.mvr-aw span{background:#f3e8d6;border-radius:12px;padding:7px 9px;font-size:12px;color:#5b4a75;overflow:hidden}.mvr-aw b{display:block;color:#3a2550;font:800 13px var(--fd);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mvr-row{display:flex;justify-content:space-between;font-size:13px;padding:5px 2px;border-bottom:1px solid rgba(42,27,61,.12);color:#5b4a75}.mvr-row b{color:#3a2550;white-space:nowrap}
.mvr-act{display:flex;gap:8px}.mvr-act button{flex:1;border:3px solid #2a1b3d;border-radius:15px;background:#fff;color:#2a1b3d;font:900 15px var(--fd);padding:12px 8px;box-shadow:0 4px 0 rgba(42,27,61,.35)}.mvr-act .pri{background:#ffcf4a;flex:1.6}
.mvr-lvs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.mvr-lvs button{display:flex;flex-direction:column;align-items:center;padding:8px 2px;line-height:1.3}.mvr-lvs small{font-size:10px;opacity:.85}
@media(orientation:landscape) and (max-height:560px){.mvr-hl{max-width:230px}#mvrMeter{top:calc(8px + env(safe-area-inset-top))}#mvrMsg{top:calc(50px + env(safe-area-inset-top))}#mvrShout{bottom:calc(12px + env(safe-area-inset-bottom));padding:0 220px 0 150px;gap:5px;flex-wrap:wrap}#mvrShout button{min-width:46px;height:34px;font-size:13px;padding:0 7px}.mvr-joy{width:116px;height:116px}.mvr-pad{padding-bottom:calc(10px + env(safe-area-inset-bottom))}#mvrGrab{width:88px;height:88px}.mvr-intro{padding:8px 16px;max-width:380px}.mvr-intro p{margin:2px 0 4px}.mvr-end{align-items:center;padding:8px}.mvr-card{width:min(560px,100%);padding:10px 14px}.mvr-stars{margin:4px 0 6px}.mvr-stars div b{font-size:22px}.mvr-aw{grid-template-columns:repeat(4,1fr);gap:5px;margin:2px 0 8px}.mvr-act button{padding:9px 8px}}
@media(max-width:360px){.mvr-hr span{padding:7px 6px;font-size:12px}#mvrShout button{min-width:46px;padding:0 6px}}`; document.head.appendChild(s); })();

  // ───── 开关 / 起停 ─────
  function mvrStop() { const h = mvr; if (!h) return; cancelAnimationFrame(h.raf); for (const [k, f] of h.ls || []) window.removeEventListener(k, f); if (h.mk3) { h.r3 = h.mk3.r; h.mk3 = null; } if (h.r3) mvr3Free(); mvr = null; }
  function mvrSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (mvr && mvr.key === key) return mvr; mvrStop();
    const h = (mvr = { key, canvas: document.createElement('canvas'), keys: {}, joy: null, chg: null, last: performance.now(), speed: 1, auto: 0, botsOff: 0, local: mvrLocal(g), r3: null, no3d: 0 }); h.canvas.className = 'mvr2d'; mvrLevel(g);
    const kd = e => { const k = (e.key || '').toLowerCase(); if (/^(input|textarea)$/i.test((e.target && e.target.tagName) || '')) return; h.keys[k] = 1; if (/^arrow| /.test(k) && e.preventDefault) e.preventDefault(); if (e.repeat) return; if (k === ' ' || k === 'e') mvrGrab(); if (k === 'j' || k === 'k') h.chg = performance.now(); if (k >= '1' && k <= '5') mvrShout((h.N ? MVN : MVR).SAY[+k - 1]); if ((k === 'q' || k === 'h') && h.N) mvnHideBtn(); }, ku = e => { const k = (e.key || '').toLowerCase(); delete h.keys[k]; if (k === 'j' || k === 'k') mvrThrowGo(); };
    const pu = e => { if (h.joyPid === e.pointerId) { h.joyPid = null; h.joy = null; const j = $('#mvrJoy'), b = $('#mvrKnob'); if (j) j.classList.remove('on'); if (b) b.style.transform = ''; } if (h.tsPid === e.pointerId) { h.tsPid = null; if (e.type === 'pointerup') mvrThrowGo(); else h.chg = null; } }, bl = () => { h.keys = {}; h.joy = null; h.chg = null; };
    h.ls = [['keydown', kd], ['keyup', ku], ['pointerup', pu], ['pointercancel', pu], ['blur', bl]]; for (const [k, f] of h.ls) window.addEventListener(k, f);
    const loop = () => { if (!mvr || mvr.key !== key) return; mvrFrame(); if (mvr) mvr.raf = requestAnimationFrame(loop); }; h.raf = requestAnimationFrame(loop);
    if (!window.__mvrNo3d) cmLoad3().then(ok => { if (mvr && mvr.key === key) { if (ok) mvr3Init(); else mvr.no3d = 1; } }); else h.no3d = 1;
    return h;
  }
  const mvrTop = (g, k) => { const e = g.ids.map(id => [id, ((g.stat || {})[id] || {})[k] || 0]).sort((a, b) => b[1] - a[1])[0]; return e && e[1] > 0 ? e : null; };
  const mvrBest = () => store.get('mvrBest', {}) || {};
  GAMES.movers = {
    icon: '🛋️', name: '搬家总动员', sub: '一起把整间屋子搬上车：大的两个人抬，转角慢慢来', tags: ['合作', '动作'], color: '#e8743b', min: 1, max: 8, chips: false, full: true,
    how: '大家一队，时间到之前把屋子里的东西全部搬上车，一共 8 关，每关 2–3 分钟。左边摇杆走路，✊ 抓 / 放。小东西一个人抱着走，还可以 🎯 丢（按住 = 丢远一点），队友空手站在那里就会自动接住。大东西（沙发、床、冰箱、钢琴）要两三个人各抓一头，一起往同一边走：方向不一样就会转、会撞墙，反方向拉太久会手滑。一个人也拖得动，只是很慢。东西一进车厢会自动排好，先放重的再放易碎的。喊「左！右！慢！放手！帮我！」会冒泡泡，电脑队友也听得懂。每关 3 颗星：全部搬完、够快、没弄坏太多；弄坏东西不会输，只是少星星。一个人玩有电脑队友，它们会跟着你的方向抬，不用网络。🌙 还有「嘘！夜班」12 关：坏房东把客人锁在门外，你们摸黑把客人自己的东西拿回来。跑太快踩到会叫的地板、撞墙、丢东西都有声音，声音条满了房东会醒。看到黄色的灯光就停，被照到还有一点时间跑开，或躲进 🚪 柜子。全队共用三条命（人多会多一两条）。站在 🔭 把风看得到全部屋主，站在 ⚡ 电箱上红线和摄像头就关掉，🦴 骨头可以引开狗。电脑键盘：WASD 走，空格抓 / 放，按住 J 丢，1–5 喊话，Q 躲柜子。',
    defaults: { lv: 1, fill: 3, md: 1, nl: 0 },
    settings(V) {
      const o = gopt(V, 'movers'), lv = clamp(+o.lv || 1, 1, MVR_LV.length), f = [1, 2, 3, 4].includes(+o.fill) ? +o.fill : 3, B = mvrBest(), nt = +o.md === 2;
      return mvnMode(o) + `<label>电脑队友补到几个人</label><div class="seg">${[[1, '不补'], [2, '2 人'], [3, '3 人'], [4, '4 人']].map(([k, t]) => `<button class="${f === k ? 'on' : ''}" data-opt="movers:fill:${k}">${t}</button>`).join('')}</div>` + (nt ? mvnLvs(o) : `<label>从第几关开始</label><div class="seg mvr-lvs">${MVR_LV.map((l, j) => `<button class="${lv === j + 1 ? 'on' : ''}" data-opt="movers:lv:${j + 1}">${j + 1}<small>${B[j] ? '⭐'.repeat(B[j]) : '—'}</small></button>`).join('')}</div><p class="hint">第 ${lv} 关：${MVR_LV[lv - 1].n}。${MVR_LV[lv - 1].goal}。第一次玩从第 1 关开始。</p>`);
    },
    start(st, ids) {
      ids = ids.slice(0, 8); const o = gopt(st, 'movers'), fill = [1, 2, 3, 4].includes(+o.fill) ? +o.fill : 3; let k = 0;
      const used = new Set(st.players.map(p => p.name)), bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); return id; };
      while (ids.length < fill) ids.push(bot());
      return { ids, n: ids.length, fill, seed: Math.floor(Math.random() * 1e9), lv: clamp((+o.lv || 1) - 1, 0, MVR_LV.length - 1), rn: 0, ph: 'play', res: [], stat: {}, vote: {}, t0: Date.now(), ...(mvnOpt(o).on ? { nt: 1, nl: mvnOpt(o).nl, lv: MVN_LV0(), nres: [] } : {}) };
    },
    view: st => st.g, stop: mvrStop,
    onMsg(m) {
      const h = mvr, G = mvrG(); if (!h || !G) return; if (h.lvKey !== mvrKey(G)) mvrLevel(G); h.G = G;
      if (m.t === 'mvm') { if (G.ph === 'play' && h.p[m.id]) mvrOnMe(G, m); }
      else if (m.t === 'mvs') { if (G.ph === 'play' && m.id === S.hostId) mvrOnSnap(G, m); }
      else if (m.t === 'mvq') { if (m.id !== me.id && m.lk === h.lvKey) { const s = String(m.s || '').slice(0, 12); mvrSay(m.id, s); if (MVR.SAY.includes(s) || MVN.SAY.includes(s)) { sfx.tap(); if (role === 'host') mvrHear(m.id, s); } } }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), host = role === 'host', nt = !!g.nt, LS = mvrLs(g), ix = mvrIx(g), D = LS[ix] || LS[0], res = (nt ? g.nres : g.res) || [], last = ix >= LS.length - 1, SAY = nt ? MVN.SAY : MVR.SAY; let card = '';
      const aw = [['ld', '📦 搬最多', '件'], ['ct', '🙌 接球王', '次'], ['bp', '🧱 撞墙王', '次'], nt ? ['cg', '😵 今晚被抓王', '次'] : ['br', '💔 摔坏王', '件']].map(([k, t, u]) => { const e = mvrTop(g, k); return `<span>${t}<b>${e ? `${esc(pname(e[0]))} · ${Math.round(e[1])} ${u}` : '没有人'}</b></span>`; }).join('');
      if (g.ph === 'clear') { const r = res[ix] || { s: [0, 0, 0], t: 0, ld: 0, tot: 0, br: 0 }, L = { gd: mvrTime(D.gd, g.n || g.ids.length) }, n = mvrStars(r);
        card = nt ? mvnCard(g, r, aw, host, last) : `<div class="mvr-end"><div class="mvr-card" id="mvrClear"><h3>${r.all ? (n === 3 ? '完美搬家！' : '搬完了！') : '时间到！'}</h3><p>${r.all ? '' : `搬了 ${r.ld} / ${r.tot} 件，搬到六成就有一颗星`}</p><div class="mvr-stars">${[[r.all ? '全部搬完' : `${r.ld}/${r.tot} 件`], [`${mvrFmt(r.t)} / ${mvrFmt(L.gd)}`], [`坏 ${r.br} / ${D.br}`]].map(([t], i) => `<div class="${r.s[i] ? 'got' : ''}" style="--i:${i}"><b>⭐</b>${t}</div>`).join('')}</div>${g.ids.length > 1 ? `<div class="mvr-aw">${aw}</div>` : ''}${host ? `<div class="mvr-act"><button id="mvrRetry">再搬一次</button><button class="pri" id="mvrNext">${last ? '看总成绩' : `下一关：${esc(MVR_LV[g.lv + 1].n)}`}</button></div>` : '<p>等房主按下一关（几秒后自动去）</p>'}</div></div>`; }
      if (g.ph === 'over') { const sm = res.reduce((a, r) => a + mvrStars(r), 0);
        card = `<div class="mvr-end"><div class="mvr-card" id="mvrOver"><h3>收工！⭐ ${sm} <small style="font-size:14px;opacity:.6">/ ${LS.length * 3}</small></h3><p>${nt ? mvnTitle(sm) : sm >= 21 ? '全城最厉害的搬家公司' : sm >= 13 ? '客人很满意，下次还找你们' : '东西都到了……大部分'}</p>${LS.map((l, j) => { const r = res[j]; return r ? `<div class="mvr-row"><span>${j + 1}. ${esc(l.n)}</span><b>${r.skip ? '跳过' : (mvrStars(r) ? '⭐'.repeat(mvrStars(r)) : '—') + ' ' + mvrFmt(r.t)}</b></div>` : ''; }).join('')}<div class="mvr-aw" style="margin-top:10px">${aw}</div>${host ? '<div class="mvr-act"><button id="mvrLobby">回大厅</button><button class="pri" id="mvrAgain">再玩一次</button></div>' : '<p>等房主</p>'}</div></div>`; }
      const pad = inG && g.ph === 'play' ? `<div id="mvrShout">${SAY.map((s, j) => `<button data-mvrsay="${j}">${s}</button>`).join('')}</div><div class="mvr-pad"><div class="mvr-joy" id="mvrJoy"><b id="mvrKnob"></b></div><div class="mvr-btns">${nt ? '<button class="mvr-b" id="mvrHide"><span id="mvrHideI">🚪</span><small id="mvrHideT">躲</small></button>' : ''}<button class="mvr-b" id="mvrToss"><span>🎯</span><small>丢</small></button><button class="mvr-b dim" id="mvrGrab"><span id="mvrGrabI">✊</span><small id="mvrGrabT">抓</small></button></div></div>` : '';
      return {
        html: `<div class="cv${nt ? ' mvn' : ''}" id="mvrCv"><div class="mvr-hud"${g.ph === 'over' ? ' style="display:none"' : ''}><div class="mvr-hl"><b>${esc(D.n)}</b><small>${nt ? '🌙 夜班 ' : '第 '}${ix + 1} / ${LS.length}${nt ? '' : ' 关'}</small></div><div class="mvr-hr"><span id="mvrN">📦</span><span id="mvrT">⏱</span><span id="mvrB">💔</span>${g.ph === 'play' && inG ? '<button id="mvrMenu" aria-label="重来或跳过">⋯</button>' : ''}</div></div><div id="mvrMeter"></div><div id="mvrMsg"></div>${pad}${card}</div>`,
        bind() {
          const s = mvrSetup(V), cv = $('#mvrCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } if (s.lvKey !== mvrKey(g)) mvrLevel(g); s.G = g; s.hudT = 0;
          on('mvrNext', mvrNext); on('mvrRetry', () => mvrVote('re')); on('mvrAgain', lobby.start); on('mvrLobby', lobby.toLobby); on('mvrMenu', mvrPop); document.querySelectorAll('[data-mvrsay]').forEach(b => (b.onclick = () => mvrShout(SAY[+b.dataset.mvrsay]))); on('mvrSkp', () => mvrVote('skip')); const hb = $('#mvrHide'); if (hb) hb.onpointerdown = e => { e.preventDefault(); mvnHideBtn(); };
          const j = $('#mvrJoy'); if (j) { const mv = e => { const b = j.getBoundingClientRect(), jr = b.width * 0.34, dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy), k = Math.min(1, jr / (d || 1)), kn = $('#mvrKnob'); if (kn) kn.style.transform = `translate(${dx * k}px,${dy * k}px)`; const m = clamp((d - 5) / (jr - 5), 0, 1); s.joy = m > 0.05 ? { x: dx / d * m, y: dy / d * m } : null; }; j.onpointerdown = e => { e.preventDefault(); try { j.setPointerCapture(e.pointerId); } catch {} s.joyPid = e.pointerId; j.classList.add('on'); mv(e); }; j.onpointermove = e => { if (s.joyPid === e.pointerId) mv(e); }; }
          const gb = $('#mvrGrab'); if (gb) gb.onpointerdown = e => { e.preventDefault(); mvrGrab(); }; const tb = $('#mvrToss'); if (tb) tb.onpointerdown = e => { e.preventDefault(); try { tb.setPointerCapture(e.pointerId); } catch {} s.tsPid = e.pointerId; s.chg = performance.now(); };
          if (g.ph === 'clear' && fx.once('mvrClr:' + g.seed + mvrKey(g))) { const n = mvrStars(res[ix]), B = nt ? mvnBest() : mvrBest(); if (inG && n > (B[ix] || 0)) { B[ix] = n; store.set(nt ? 'mvrNB' : 'mvrBest', B); } if (n) { sfx.big(); if (n > 1) fx.confetti(); } else sfx.lose(); }
          if (g.ph === 'over' && fx.once('mvrOver:' + g.seed)) { sfx.big(); fx.confetti(); }
        },
      };
    },
  };

  // ───── 模型：家具、车、船都用 wk 的建模器拼（跟地图同一个画法、同一条描边）。x = 长的那一边，正面朝 +z，脚在 y = 0 ─────
  function mvrModels() {
    if (WKP.mvr_desk) return; const W = { wood: 0xc98a4e, woodD: 0x8f5a36, woodL: 0xe8b87c, cream: 0xfff3dc, white: 0xfdf8ee, ink: 0x4a3a63, steel: 0xb9c2d8, gold: 0xffc94d, red: 0xe8553f, teal: 0x2fa7a0, tealL: 0x5cc9ba, blue: 0x4d8fe0, pink: 0xff9fb8, green: 0x57b368, purple: 0x9a72d6, brown: 0xb9794a, card: 0xd9a566, cardD: 0xb98248 };
    const add = (k, s, f) => { WKP['mvr_' + k] = { s, solid: 1, f }; WK_PROPS['mvr_' + k] = { size: s, solid: true, rd: 0, foot: null, ns: 1 }; }, legs = (b, x, z, h, r, c) => { for (const i of [-1, 1]) for (const j of [-1, 1]) b.cyl(r, r * 0.75, h, c, { x: i * x, z: j * z, n: 7, ol: 0.7 }); };
    add('bed', [1.96, 0.9, 1.1], b => { b.box(1.9, 0.2, 1.06, W.wood, { y: 0.12, b: 0.03 }); legs(b, 0.88, 0.46, 0.14, 0.05, W.woodD); b.box(0.1, 0.78, 1.1, W.wood, { x: -0.93, y: 0.08, b: 0.045 }); b.box(0.05, 0.5, 0.86, W.woodL, { x: -0.875, y: 0.3, b: 0.03, ol: 0.5 }); b.box(0.09, 0.42, 1.1, W.wood, { x: 0.93, y: 0.08, b: 0.04 }); b.box(1.76, 0.2, 1, W.white, { y: 0.3, b: 0.07 }); b.box(1.2, 0.13, 1.06, W.blue, { x: 0.26, y: 0.4, b: 0.055 }); b.box(0.2, 0.15, 1.07, 0xbfe0ff, { x: -0.36, y: 0.4, b: 0.06 }); for (const [x, z] of [[0.1, 0.25], [0.5, -0.2], [0.02, -0.28], [0.62, 0.28]]) b.cyl(0.07, 0.07, 0.012, 0xffe08a, { x, z, y: 0.528, n: 9, ol: 0 }); for (const e of [-1, 1]) b.box(0.3, 0.13, 0.42, W.white, { x: -0.68, y: 0.47, z: e * 0.24, b: 0.06, rz: 0.12 }); });
    add('shelf', [1.7, 1.5, 0.48], b => { b.box(1.66, 1.46, 0.05, W.woodD, { y: 0.02, z: -0.2, b: 0.01 }); for (const e of [-1, 1]) b.box(0.07, 1.48, 0.46, W.wood, { x: e * 0.815, y: 0.01, b: 0.02 }); for (let i = 0; i < 4; i++) b.box(1.62, 0.055, 0.45, W.woodL, { y: 0.06 + i * 0.465, b: 0.015 }); const C = [W.red, W.gold, W.teal, W.blue, W.purple, W.pink, W.green, W.cream]; for (let r = 0; r < 3; r++) { let x = -0.74; while (x < 0.7) { if (b.r() < 0.13) { x += 0.13; continue; } const w = b.rnd(0.055, 0.11), h = b.rnd(0.24, 0.36); if (x + w > 0.76) break; b.box(w, h, 0.28, b.pick(C), { x: x + w / 2, y: 0.115 + r * 0.465, z: 0.01, b: 0.012, ol: 0.55, rz: b.r() < 0.15 ? 0.14 : 0 }); x += w + 0.008; } } b.puff(0.1, W.green, { x: 0.5, y: 1.62, z: 0, k: 0.03, ol: 0.7 }); b.cyl(0.075, 0.055, 0.11, W.red, { x: 0.5, y: 1.48, n: 9 }); });
    add('desk', [1.5, 0.8, 0.8], b => { b.box(1.5, 0.08, 0.8, W.woodL, { y: 0.7, b: 0.03 }); b.box(0.46, 0.66, 0.7, W.wood, { x: 0.48, y: 0.04, b: 0.03 }); for (let i = 0; i < 3; i++) { b.box(0.38, 0.16, 0.04, W.woodL, { x: 0.48, y: 0.09 + i * 0.2, z: 0.35, b: 0.015 }); b.sph(0.025, W.gold, { x: 0.48, y: 0.17 + i * 0.2, z: 0.385, n: 7, m: 5, ol: 0.5 }); } for (const e of [-1, 1]) b.box(0.07, 0.7, 0.07, W.woodD, { x: -0.68, y: 0, z: e * 0.32, b: 0.015 }); b.box(0.44, 0.02, 0.28, 0x5a5f7a, { x: -0.2, y: 0.78, z: 0.02, b: 0.008 }); b.box(0.44, 0.27, 0.02, 0x5a5f7a, { x: -0.2, y: 0.79, z: -0.12, rx: -0.25, b: 0.008 }); b.box(0.39, 0.21, 0.012, 0x9fe6ff, { x: -0.2, y: 0.82, z: -0.115, rx: -0.25, b: 0.004, ol: 0, e: 0.35 }); b.cyl(0.05, 0.04, 0.1, W.red, { x: 0.25, y: 0.78, z: 0.1, n: 9, ol: 0.7 }); });
    add('piano', [1.9, 1.3, 1], b => { const P = 0x5b3b78, D = 0x47295f; b.box(1.86, 1.16, 0.46, P, { y: 0.08, z: -0.25, b: 0.045 }); b.box(1.9, 0.07, 0.54, D, { y: 1.22, z: -0.24, b: 0.025 }); b.box(1.86, 0.17, 0.5, P, { y: 0.56, z: 0.18, b: 0.035 }); b.box(1.62, 0.035, 0.28, W.white, { y: 0.725, z: 0.28, b: 0.008, ol: 0.6 }); for (let i = 1; i < 22; i++) b.box(0.007, 0.006, 0.28, 0x9d94b5, { x: -0.81 + i * 0.0736, y: 0.758, z: 0.28, ol: 0, b: 0.001 }); for (let i = 0; i < 21; i++) if (![2, 6].includes(i % 7)) b.box(0.036, 0.03, 0.16, W.ink, { x: -0.737 + i * 0.0736, y: 0.755, z: 0.22, ol: 0, b: 0.006 }); for (const e of [-1, 1]) { b.box(0.12, 0.6, 0.12, D, { x: e * 0.84, y: 0, z: 0.34, b: 0.03 }); b.box(0.14, 0.24, 0.46, D, { x: e * 0.87, y: 0.6, z: 0.18, b: 0.03 }); b.sph(0.045, W.gold, { x: e * 0.62, y: 1.06, z: 0, n: 8, m: 6, ol: 0.6 }); b.cyl(0.028, 0.028, 0.15, W.cream, { x: e * 0.62, y: 1.1, z: 0.02, n: 7, ol: 0.6 }); } b.box(0.62, 0.36, 0.03, W.cream, { y: 0.84, z: 0.03, rx: -0.14, b: 0.008 }); for (let i = 0; i < 4; i++) b.box(0.5, 0.012, 0.01, 0x8a7aa5, { y: 0.92 + i * 0.065, z: 0.045 - i * 0.009, ol: 0, b: 0.002 }); b.box(0.24, 0.05, 0.06, W.gold, { y: 0.06, z: 0.04, b: 0.015, ol: 0.6 }); b.box(1.7, 0.4, 0.03, D, { y: 0.14, z: -0.005, b: 0.012, ol: 0.5 }); });
    // 小东西
    const carton = (b, open) => { const S = 0.52, h = open ? 0.34 : 0.42; if (open) { for (const e of [-1, 1]) { b.box(S, h, 0.03, W.card, { z: e * (S / 2 - 0.015), y: 0, b: 0.006 }); b.box(0.03, h, S, W.card, { x: e * (S / 2 - 0.015), y: 0, b: 0.006 }); b.at({ x: e * S / 2, y: h, rz: -e * 0.75 }, () => b.box(0.02, 0.2, S, 0xe5b87c, { b: 0.005 })); b.at({ z: e * S / 2, y: h, rx: e * 0.9 }, () => b.box(S, 0.18, 0.02, 0xe5b87c, { b: 0.005 })); } b.box(S - 0.04, 0.03, S - 0.04, W.cardD, { y: 0.01, ol: 0 }); b.box(0.3, 0.06, 0.3, 0xffd6e2, { y: 0.03, b: 0.03, ol: 0.5 }); } else { b.box(S, h, S, W.card, { y: 0, b: 0.03 }); b.box(0.1, 0.012, S + 0.01, 0xf3dcae, { y: h - 0.004, ol: 0, b: 0.003 }); b.box(0.1, 0.13, 0.012, 0xf3dcae, { y: h - 0.13, z: S / 2 + 0.002, ol: 0, b: 0.003 }); b.ink('up', 0.17, 0.17, { x: 0.12, y: 0.06, z: S / 2 + 0.004 }); b.box(0.16, 0.05, 0.01, W.red, { x: -0.13, y: 0.1, z: S / 2 + 0.002, ol: 0, b: 0.003 }); } };
    add('carton', [0.6, 0.45, 0.6], b => carton(b, 1));
    add('tv', [0.68, 0.66, 0.5], b => { b.box(0.66, 0.46, 0.42, 0xf5a24a, { y: 0.06, b: 0.07 }); b.box(0.44, 0.35, 0.04, 0x4a3a63, { x: -0.07, y: 0.115, z: 0.2, b: 0.05 }); b.box(0.37, 0.28, 0.03, 0x86d3e8, { x: -0.07, y: 0.15, z: 0.215, b: 0.04, ol: 0, e: 0.25 }); b.box(0.09, 0.03, 0.01, 0xffffff, { x: -0.16, y: 0.36, z: 0.235, rz: 0.5, ol: 0, b: 0.004 }); for (let i = 0; i < 2; i++) b.cyl(0.04, 0.04, 0.04, W.cream, { x: 0.25, y: 0.38 - i * 0.12, z: 0.21, rx: 1.5708, n: 9, ol: 0.6 }); for (const e of [-1, 1]) { b.line([0, 0.51, -0.02], [e * 0.15, 0.7, -0.04], 0.01, W.steel, { ol: 0.6 }); b.sph(0.02, W.red, { x: e * 0.15, y: 0.7, z: -0.04, n: 6, m: 5, ol: 0.5 }); b.cyl(0.03, 0.02, 0.08, W.woodD, { x: e * 0.24, y: 0, z: 0.1, n: 6 }); b.cyl(0.03, 0.02, 0.08, W.woodD, { x: e * 0.24, y: 0, z: -0.12, n: 6 }); } });
    add('painting', [0.72, 0.74, 0.12], b => { b.box(0.72, 0.62, 0.06, W.gold, { y: 0.04, b: 0.025 }); b.box(0.6, 0.5, 0.02, 0x9fdcf2, { y: 0.1, z: 0.03, b: 0.004, ol: 0.4 }); b.sph(0.07, 0xffe08a, { x: 0.16, y: 0.47, z: 0.04, sz: 0.1, ol: 0 }); b.sph(0.2, 0x57b368, { x: -0.12, y: 0.16, z: 0.04, sz: 0.06, sy: 0.7, ol: 0 }); b.sph(0.17, 0x3f9e78, { x: 0.15, y: 0.14, z: 0.044, sz: 0.06, sy: 0.6, ol: 0 }); b.box(0.6, 0.06, 0.012, 0xf3c98a, { y: 0.1, z: 0.043, ol: 0, b: 0.003 }); b.line([-0.2, 0.66, 0], [0, 0.76, 0], 0.008, W.ink, { ol: 0 }); b.line([0.2, 0.66, 0], [0, 0.76, 0], 0.008, W.ink, { ol: 0 }); });
    add('teapot', [0.42, 0.34, 0.28], b => { const c = 0x8fc9b6; b.sph(0.14, c, { y: 0.13, sy: 0.88, n: 13 }); b.cyl(0.075, 0.085, 0.03, W.cream, { y: 0.235, n: 11 }); b.sph(0.025, W.gold, { y: 0.28, n: 7, m: 5 }); b.line([0.11, 0.12, 0], [0.22, 0.22, 0], 0.028, c); b.at({ x: -0.15, y: 0.14 }, () => b.tor(0.07, 0.016, c, { m: 11, n: 5 })); for (let i = 0; i < 3; i++) b.sph(0.022, W.pink, { x: -0.04 + i * 0.04, y: 0.13 + (i % 2) * 0.03, z: 0.13, sz: 0.4, n: 6, m: 5, ol: 0 }); });
    // 车：x = 往车头，车尾在 0（斜板 0–0.9、车厢 0.9–4.6、车头 4.65–6.4）
    add('truck', [6.5, 2.4, 2.8], b => { const c = 0xffc23d, d = 0xf28a2e, w = W.wood; b.at({ x: 0.47, y: 0.16, rz: 0.42 }, () => { b.box(1.05, 0.07, 2.2, w, { b: 0.02 }); for (let i = -2; i <= 2; i++) b.box(0.05, 0.03, 2.1, W.woodL, { x: i * 0.2, y: 0.07, b: 0.01, ol: 0.4 }); }); b.box(5.5, 0.16, 1.5, W.ink, { x: 3.6, y: 0.2, b: 0.03 }); b.box(3.78, 0.1, 2.62, 0xb9794a, { x: 2.76, y: 0.3, b: 0.02 }); for (let i = 0; i < 9; i++) b.box(0.38, 0.02, 2.46, i % 2 ? 0xd9a062 : 0xe5b076, { x: 1.1 + i * 0.41, y: 0.39, b: 0.004, ol: 0 });
      for (const e of [-1, 1]) { for (let i = 0; i < 3; i++) b.box(3.75, 0.21, 0.07, i === 1 ? 0xffd876 : c, { x: 2.77, y: 0.48 + i * 0.25, z: e * 1.3, b: 0.02 }); for (let i = 0; i < 5; i++) b.box(0.09, 0.86, 0.12, d, { x: 0.96 + i * 0.9, y: 0.4, z: e * 1.31, b: 0.02 }); for (const x of [1.75, 5.4]) { b.cyl(0.36, 0.36, 0.2, 0x3b3352, { x, y: 0.36, z: e * 1.36 - 0.1, rx: 1.5708, n: 16 }); b.cyl(0.17, 0.17, 0.04, W.cream, { x, y: 0.36, z: e > 0 ? 1.45 : -1.49, rx: 1.5708, n: 12 }); } }
      b.box(0.1, 1.05, 2.6, d, { x: 4.64, y: 0.42, b: 0.03 }); b.box(1.66, 0.9, 2.5, c, { x: 5.55, y: 0.36, b: 0.16 }); b.box(1.36, 0.98, 2.36, c, { x: 5.42, y: 1.16, b: 0.22 }); b.box(0.06, 0.6, 1.9, 0x9fe0f5, { x: 6.09, y: 1.33, b: 0.05, ol: 0.6 }); b.box(0.02, 0.09, 0.7, 0xffffff, { x: 6.125, y: 1.7, z: 0.4, rx: 0.5, ol: 0, b: 0.006 }); for (const e of [-1, 1]) { b.box(0.72, 0.52, 0.05, 0x9fe0f5, { x: 5.44, y: 1.36, z: e * 1.17, b: 0.05, ol: 0.6 }); b.cyl(0.17, 0.17, 0.06, 0xfff6cf, { x: 6.36, y: 0.86, z: e * 0.82, rz: -1.5708, n: 13, e: 0.4 }); b.box(0.08, 0.2, 0.16, W.ink, { x: 6, y: 1.35, z: e * 1.34, b: 0.03 }); b.box(0.12, 0.05, 0.02, W.ink, { x: 5.14, y: 1.02, z: e * 1.26, ol: 0.4, b: 0.006 }); } b.box(0.1, 0.16, 2.44, W.cream, { x: 6.4, y: 0.4, b: 0.04 }); b.box(0.04, 0.2, 0.9, W.ink, { x: 6.38, y: 0.66, b: 0.02 }); b.box(0.5, 0.18, 1.1, d, { x: 5.4, y: 2.1, b: 0.06 }); b.box(0.02, 0.1, 0.8, W.cream, { x: 5.66, y: 2.14, ol: 0, b: 0.005 }); });
    add('boat', [6.6, 2.4, 3], b => { const c = 0x3fa7d6, r = W.red; b.emit(wkRawExt([[-0.05, -1.3], [4.6, -1.35], [5.8, -1], [6.6, 0], [5.8, 1], [4.6, 1.35], [-0.05, 1.3]].map(q => [q[0], q[1]]), 0.75, 0.05), c, { rx: 1.5708, y: -0.28, x: 0, z: 0 }); b.box(4.4, 0.06, 2.4, 0xe0ac70, { x: 2.35, y: 0.05, b: 0.01, ol: 0 }); for (let i = 0; i < 9; i++) b.box(0.03, 0.012, 2.4, 0xb9794a, { x: 0.5 + i * 0.47, y: 0.108, ol: 0, b: 0.002 }); for (const e of [-1, 1]) { b.box(4.5, 0.5, 0.1, c, { x: 2.4, y: 0.06, z: e * 1.3, b: 0.03 }); b.box(4.6, 0.09, 0.18, W.cream, { x: 2.4, y: 0.54, z: e * 1.3, b: 0.03 }); for (let i = 0; i < 3; i++) b.at({ x: 1 + i * 1.4, y: 0.24, z: e * 1.42 }, () => b.tor(0.15, 0.055, i % 2 ? W.cream : r, { m: 14, n: 7 })); } b.box(1.25, 1.25, 1.9, W.cream, { x: 5.3, y: 0.1, b: 0.08 }); b.box(1.5, 0.12, 2.2, r, { x: 5.28, y: 1.34, b: 0.05 }); for (const e of [-1, 1]) b.box(0.7, 0.46, 0.04, 0x9fe0f5, { x: 5.3, y: 0.7, z: e * 0.95, b: 0.04, ol: 0.6 }); b.box(0.04, 0.46, 1.3, 0x9fe0f5, { x: 4.67, y: 0.7, b: 0.04, ol: 0.6 }); b.cyl(0.035, 0.045, 1, W.woodD, { x: 5.5, y: 1.44, n: 7 }); b.box(0.4, 0.26, 0.02, W.gold, { x: 5.72, y: 2.14, b: 0.006 }); b.cyl(0.13, 0.13, 0.42, W.ink, { x: 5.05, y: 1.44, z: 0.5, n: 10 }); b.cyl(0.14, 0.14, 0.1, r, { x: 5.05, y: 1.72, z: 0.5, n: 10 }); });
    add('robot', [0.62, 0.3, 0.62], b => { b.cyl(0.29, 0.31, 0.13, 0xf4f1fb, { y: 0.03, n: 20 }); b.cyl(0.2, 0.2, 0.02, 0x8fd6e8, { y: 0.158, n: 16, ol: 0.4 }); b.sph(0.045, W.red, { y: 0.19, x: -0.1, n: 8, m: 6, e: 0.6, ol: 0.5 }); for (const e of [-1, 1]) { b.sph(0.045, 0x2a1b3d, { x: 0.27, y: 0.1, z: e * 0.09, sx: 0.5, n: 8, m: 6, ol: 0 }); b.sph(0.015, 0xffffff, { x: 0.292, y: 0.115, z: e * 0.09 + 0.01, n: 5, m: 4, ol: 0 }); } for (let i = 0; i < 5; i++) b.line([0.2, 0.03, -0.24], [0.2 + Math.cos(i * 1.257) * 0.11, 0.015, -0.24 + Math.sin(i * 1.257) * 0.11], 0.008, W.gold, { ol: 0 }); });
    add('plaster', [0.4, 0.05, 0.4], b => { for (const r of [0.785, -0.785]) { b.box(0.36, 0.03, 0.13, 0xffd9b0, { ry: r, b: 0.012, y: r > 0 ? 0 : 0.012 }); b.box(0.12, 0.012, 0.11, 0xfff4e2, { ry: r, y: r > 0 ? 0.03 : 0.042, ol: 0, b: 0.004 }); } });
  }
  //@@DRAW
  // ───── 3D：每一关拼成一间没有屋顶的娃娃屋（墙、地板自己画，家具和外面的东西用 wk 零件，人物用 chx）─────
  // 东西 → 哪个模型；自己拼的是 mvr_ 开头
  const MVR_MD = { sofa: 'sofa', matt: 'mattress', fridge: 'fridge', washer: 'washer', table: 'tableround', clock: 'clock', gramps: 'armchair', cattree: 'cattree', engine: 'engine', statue: 'statue', box: 'box', suitcase: 'suitcase', basket: 'basket', teddy: 'teddy', books: 'books', pot: 'pot', stool: 'stool', fan: 'fan', duck: 'duck', lamp: 'lamptable', plant: 'plant', vase: 'vase', guitar: 'guitar', radio: 'radio', fishbowl: 'fishbowl', violin: 'violin', metro: 'metronome', cat: 'cat' };
  const mvrMd = k => (WKP[MVR_MD[k]] ? MVR_MD[k] : WKP['mvr_' + k] ? 'mvr_' + k : 'box');
  function mvrProp3(k, seed, E) { // 照碰撞的大小缩放，所以看到的 = 撞到的
    const K = MVR_K[k], n = mvrMd(k), s = WK_PROPS[n].size, G = new THREE.Group(), lv = [0, 0.5, 0.5], q = { seed: 1 + seed % 5, halo: false, shadow: !!K.big, lod: E.lod(lv) }, p = E.add(wkProp(n, q), n, q, lv); let sx, sy, sz; if (K.big) { sx = K.hl * 2 / s[0]; sz = K.hw * 2 / s[2]; sy = clamp(K.h / s[1], 0.82, 1.2); } else sx = sy = sz = clamp(Math.min(K.h * 1.12 / s[1], K.r * 2.3 / Math.max(s[0], s[2])), 0.7, 1.35); p.scale.set(sx, sy, sz); G.add(p); G.dispose = p.dispose; G.bk = K.big ? null : [n, sx, 1 + seed % 5]; return G;
  }
  // 每一关的颜色：w 墙、w2 墙脚、c 线条、f 外墙 / 窗帘
  const MVR_TH = {
    day: { w: 0xfff0d4, w2: 0x8fcfc4, c: 0xd9824a, f: 0xf2b27a }, dusk: { w: 0xffe3c2, w2: 0xe48f73, c: 0x8c5a86, f: 0xe59a84, sun: '#ffd0a0', sky: '#ffd9b0', a: '#a3d06c', b: '#86bd5c', g: '#cfe488' }, city: { w: 0xe9ecff, w2: 0x8f9fe0, c: 0x5a4f8f, f: 0xc98fa8, asp: 1 }, candy: { w: 0xfff0f4, w2: 0xf7a8c0, c: 0xb56fc4, f: 0xf5b8d0, a: '#a5dfae', b: '#8bd0a0', g: '#c9f0be' }, beach: { w: 0xf4fbf4, w2: 0x6fc3d8, c: 0xe8734f, f: 0xf0c890 },
  };
  const mvrTheme = k => { const q = MVR_TH[k], t = { ...(k === 'beach' || !WK_THEMES.house ? WK_THEMES.kampung : WK_THEMES.house) }; if (q.a) t.ground = { ...t.ground, a: q.a, b: q.b, c: q.g }; if (q.sun) { t.sun = { ...t.sun, c: q.sun }; t.fog = [q.sky, 40, 150]; } if (q.asp) { t.ground = { k: 'asphalt', a: '#a49dc0', b: '#978fb6', c: '#b3adcb', edge: '#7f779f' }; t.path = { a: '#cdc7dd', b: '#b9b2cf', c: '#ddd8e8', e: '#8f87ab' }; } t.wet = 0; if (q.nt) mvnTheme(t, q); t.stars = 0; return t; };
  const MVR_DEC = [ // [名字, x, z, 转几度, 大小]：每一关外面的东西（摆在走不到或不挡路的地方）
    [['tree', -3.2, 2, 0], ['tree', 12.4, 3.2, 40, 1.1], ['bush', -1.3, 5.4, 0], ['bush', 10.6, 6.2, 90], ['fence', -1.1, 7.6, 0], ['fence', -3.2, 7.6, 0], ['fence', 10.2, 7.6, 0], ['fence', 12.3, 7.6, 0], ['flowers', 0.9, 7.6, 0], ['flowers', 7.9, 7.6, 0], ['planter', 2.9, 7.6, 0], ['trashcan', 9.7, 9, 0], ['scooter', 11.4, 11, 60], ['tree', -4.4, 11.5, 0, 0.9], ['bush', -2.2, 14.2, 20], ['lamppost', 10.8, 14.4, 0], ['tree', 1, -3, 0], ['tree', 7.5, -3.4, 30, 1.15], ['bush', 4.3, -2, 0]],
    [['tree', -4, 1.4, 0, 0.95], ['tree', -7.4, 3.4, 30], ['bush', -1.2, 3, 90], ['bush', -1.1, 6.2, 80], ['jar', -0.8, 7.7, 0], ['planter', 8.4, 9, 0], ['laundry', 10, 9.6, 0], ['bush', 12.2, 6, 90], ['tree', 13.4, 2, 0], ['banana', 9.2, 1.4, 0], ['jar', 8, 2.7, 0], ['fence', 1.2, 11.5, 0], ['fence', 3.3, 11.5, 0], ['fence', 5.4, 11.5, 0], ['scooter', 8.2, 12.2, 70], ['lamppost', -6.5, 12.6, 0], ['trashcan', -4, 12.3, 0], ['tree', 3, -2.6, 0], ['banana', 7.6, -1.8, 0]],
    [['tree', -3.6, 3, 0, 1.1], ['tree', -3, 9.6, 40], ['bush', -1.4, 7.9, 0], ['tree', 13.8, 4, 0], ['bush', 12.6, 8.6, 90], ['flowers', 0.9, 8.5, 0], ['flowers', 7.4, 8.4, 0], ['planter', 12.4, 13.4, 0], ['bench', 12.6, 11.4, 270], ['tree', 13.6, 14, 0, 0.9], ['bush', -2.4, 14.6, 0], ['lamppost', 13.4, 16.4, 180], ['tree', 3, -3, 0], ['tree', 9, -3.2, 20, 1.2]],
    [['tree', -2.8, 3.6, 0], ['bush', -1.2, 7.4, 90], ['laundry', 1.7, 10.4, 0], ['laundry', 10.4, 10.4, 0], ['bucket', 12.5, 10, 0], ['tree', 14.6, 5, 0, 1.1], ['bush', 13.2, 8.4, 90], ['planter', 3.9, 9.6, 0], ['planter', 8.3, 9.6, 0], ['scooter', 11.6, 13.4, 70], ['lamppost', 1, 15.6, 0], ['trashcan', 13.4, 11.6, 0], ['tree', -2.6, 14, 0], ['tree', 3, -3, 0], ['tree', 9.6, -3, 0]],
    [['tree', -2.8, 4, 0], ['banana', -2, 8, 0], ['jar', 12.9, 5.2, 0], ['jar', 12.9, 9.6, 0], ['bush', 13.8, 2.6, 0], ['tree', 16.4, 2.6, 30, 1.1], ['banana', 19, 3.4, 0], ['fence', 14.2, 11.2, 0], ['fence', 16.3, 11.2, 0], ['fence', 18.4, 11.2, 0], ['laundry', 9, 11.8, 0], ['bush', 4, 12.2, 0], ['flowers', 6.6, 10.8, 0], ['bush', 1.4, 11.2, 0], ['tree', 3, -3, 0], ['tree', 10, -3.2, 20]],
    [['lamppost', 2.2, 16, 0], ['trashcan', 0.8, 14.8, 0], ['bench', 2.8, 14.8, 0], ['planter', 4.3, 14.7, 0], ['planter', 7.7, 14.7, 0], ['vendingmachine', 9.8, 14.7, 0], ['scooter', 11.6, 16.4, 80], ['tree', -2.4, 14.6, 0, 0.9], ['tree', 14.4, 16.4, 0, 0.9], ['cone', 8.6, 21, 0], ['cone', 3.4, 21, 0], ['bush', -1.6, 18.6, 0], ['bush', 14, 12.4, 0], ['tree', 14.2, 7, 0], ['tree', -2.4, 6, 0]],
    [['tree', -3, 3, 0, 1.05], ['bush', -1.3, 6.4, 90], ['flowers', -0.9, 8.8, 0], ['cat', -1.4, 4.4, 40], ['fence', 6.2, 10.2, 0], ['fence', 8.3, 10.2, 0], ['fence', 10.4, 10.2, 0], ['flowers', 7.4, 9.7, 0], ['planter', 1.2, 9.7, 0], ['tree', 13.4, 4, 0], ['bush', 12.2, 7.6, 90], ['bush', 9.8, 14.8, 20], ['cat', 11.8, 11.4, 200], ['bench', 6.6, 10.9, 0], ['lamppost', -2, 13, 0], ['tree', 2.4, -3, 0], ['tree', 8.4, -3, 0]],
    [['stilthouse', -8.6, -5, 20], ['stilthouse', 17.4, -4.4, -25], ['boat', -3.6, 6.4, 30], ['boat', 13.4, 10.4, -50], ['rock', -4.4, 11.8, 0, 1.6], ['rock', 12.6, 3.4, 40, 1.4], ['rock', -3.4, 17, 0, 1.2], ['netrack', 1.6, 7.1, 0, 0.8], ['crabpot', 1.1, 13.9, 0], ['crabpot', 1.3, 13, 40], ['barrel', 7.9, 12.5, 0], ['jar', 8.4, 7.3, 0]],
  ];
  const MVR_PATH = [[[[4.5, 7], [4.5, 9], [4.5, 18]], [[-8, 13.6], [4.5, 13.2], [18, 13.6]]], [[[0, 9.15], [-3, 9.15], [-12, 9.3]]], [[[10.1, 12.6], [9.6, 14], [4, 13.2], [-7, 13.4]], [[3.8, 8.6], [3.8, 13]]], [[[6.1, 9], [6.1, 18]], [[-7, 13.8], [6, 13.4], [19, 13.8]]], [[[12, 7.3], [15, 7.3], [25, 7.2]]], [[[6, 14], [6, 24]], [[-8, 18.6], [20, 18.6]]], [[[3, 9], [3, 18]], [[-8, 13.6], [3, 13.2], [18, 13.6]]], null];
  const MVR_RUG = [[[3.1, 2.3, 3, 2.1, '#5fb3ac', '#fff0d4', '#ffd76a']], [[1.4, 1.6, 2.4, 1.7, '#d9705c', '#ffe3b8', '#ffc94d']], [[3.6, 2.2, 3, 1.9, '#8f9fe0', '#fff3dc', '#ff9fb8']], [[4.3, 1.4, 3.6, 1.9, '#ff9f7a', '#fff3dc', '#8fd8e8']], [[7, 4.6, 3.4, 2.5, '#b0605e', '#ffd9a0', '#ffc94d'], [1.1, 1.4, 2.4, 1.7, '#7d74b8', '#ffe3c2', '#ffb48f']], [[4.2, 1.5, 3.4, 2.1, '#7467b0', '#e9d8ff', '#ffc94d']], [[1.4, 4.4, 2.9, 2.1, '#f08fb0', '#fff0f4', '#ffd76a'], [7.3, 1.2, 2, 1.8, '#b98ae0', '#fff0f4', '#ffd0e0']], [[3, 2.6, 3, 2, '#4fa6c4', '#fff3dc', '#ff9f7a']]];
  const mvrHx = c => '#' + c.toString(16).padStart(6, '0'), mvrOut = (L, x, z) => !L.rooms.some(r => mvrIn(r, x, z)) && !L.blocks.some(r => mvrIn(r, x, z)) && !L.stairs.some(r => mvrIn(r, x, z));
  function mvrHouse(L) { // 墙、门框、楼梯、外墙：一个模型（一次画完，还有描边）
    const n = 'mvr_lv' + L.lv, Q = MVR_TH[L.D.th], W = 0xfff8ea, wood = 0xb9794a, B = L.bd; if (WKP[n]) return n;
    WKP[n] = { s: [B.x1 - B.x0, 5, B.z1 - B.z0], solid: 1, ao: 0, f: b => {
      const T = 0.18; for (const w of L.walls) {
        if (w.door) { const ax = w.ax === 'x', h = w.h + 0.16; for (const e of [w.a, w.b]) { b.box(ax ? 0.14 : 0.3, h, ax ? 0.3 : 0.14, wood, { x: ax ? e : w.p, z: ax ? w.p : e, y: w.y, b: 0.03 }); b.box(ax ? 0.2 : 0.36, 0.07, ax ? 0.36 : 0.2, 0xe0a468, { x: ax ? e : w.p, z: ax ? w.p : e, y: w.y + h - 0.02, b: 0.02 }); } continue; }
        const ax = w.ax === 'x', cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2, len = (ax ? w.x1 - w.x0 : w.z1 - w.z0) + (w.k === 'wall' ? T * 0.98 : 0), bx = (l, h, t, c, o) => b.box(ax ? l : t, h, ax ? t : l, c, { ...o, x: cx + (ax ? o.u || 0 : 0), z: cz + (ax ? 0 : o.u || 0) });
        if (w.k === 'rail') { const m = Math.max(1, Math.round(len / 0.42)); bx(len, 0.09, 0.13, W, { y: w.y + w.h - 0.09, b: 0.03 }); bx(len, 0.06, 0.09, W, { y: w.y + 0.12, b: 0.02 }); for (let i = 0; i <= m; i++) { const u = -len / 2 + len * i / m, big = i === 0 || i === m; bx(big ? 0.15 : 0.06, w.h + (big ? 0.1 : -0.06), big ? 0.15 : 0.06, big ? Q.c : W, { y: w.y, u, b: big ? 0.03 : 0.015, ol: big ? 1 : 0.5 }); } continue; }
        const back = ax && mvrOut(L, cx, cz - 0.6), h = back ? 2.05 : w.h; bx(len, h, T, Q.w, { y: w.y, b: 0.02 }); bx(len + 0.01, 0.42, T + 0.05, Q.w2, { y: w.y, b: 0.015, ol: 0.4 }); bx(len + 0.01, 0.05, T + 0.08, W, { y: w.y + 0.41, b: 0.015, ol: 0 }); bx(len + 0.03, 0.09, T + 0.09, Q.c, { y: w.y + h - 0.03, b: 0.025 });
        if (back) { const m = Math.max(1, Math.round(len / 2.7)); for (let i = 0; i < m; i++) { const u = -len / 2 + len * (i + 0.5) / m, x = cx + u, z = w.z1, y = w.y + 0.82, k = (i + L.lv) % 3; if (k < 2) { b.box(1.02, 0.94, 0.07, W, { x, y, z, b: 0.03 }); b.box(0.84, 0.76, 0.03, 0xa9e2f5, { x, y: y + 0.09, z: z + 0.035, b: 0.01, ol: 0, e: 0.25 }); b.box(0.05, 0.78, 0.04, W, { x, y: y + 0.08, z: z + 0.045, b: 0.01, ol: 0 }); b.box(0.86, 0.05, 0.04, W, { x, y: y + 0.44, z: z + 0.045, b: 0.01, ol: 0 }); b.box(1.16, 0.07, 0.17, W, { x, y: y - 0.05, z: z + 0.05, b: 0.02 }); for (const e of [-1, 1]) b.box(0.22, 0.98, 0.07, Q.f, { x: x + e * 0.5, y: y - 0.01, z: z + 0.09, b: 0.035, ol: 0.7 }); b.cyl(0.025, 0.025, 1.36, wood, { x: x + 0.68, y: y + 0.98, z: z + 0.09, rz: 1.5708, n: 7, ol: 0.6 }); }
          else { b.box(0.92, 0.06, 0.2, wood, { x, y: y + 0.24, z: z + 0.09, b: 0.02 }); b.cyl(0.07, 0.05, 0.12, 0xe8734f, { x: x - 0.26, y: y + 0.3, z: z + 0.1, n: 9, ol: 0.6 }); b.puff(0.11, 0x57b368, { x: x - 0.26, y: y + 0.5, z: z + 0.1, k: 0.03, ol: 0.6 }); for (let j = 0; j < 4; j++) b.box(0.05, 0.2 + (j % 2) * 0.05, 0.13, [0xe8553f, 0xffc94d, 0x4d8fe0, 0x57b368][j], { x: x + j * 0.07, y: y + 0.3, z: z + 0.09, b: 0.008, ol: 0.4 }); } } }
      }
      for (const q of L.blocks) { const w = q.x1 - q.x0, d = q.z1 - q.z0, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, h = q.y1 - q.y0;
        if (q.k === 'hedge') { b.box(w, 0.25, d, wood, { x: cx, z: cz, b: 0.03 }); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) b.puff(0.38, [0x57b368, 0x3f9e58, 0x7cc553][(i + j) % 3], { x: cx + (i % 2 ? 0.17 : -0.17), z: q.z0 + 0.2 + (d - 0.4) * i / 6, y: 0.5 + j * 0.95, k: 0.08, ol: 0.8 }); continue; }
        const br = q.k === 'brick', c = br ? 0xc9829a : Q.f; b.box(w - 0.02, h - 0.03, d - 0.02, c, { x: cx, z: cz, y: q.y0, b: 0.03 }); if (br) { for (let i = 0; i < 26; i++) b.box(0.42, 0.13, 0.03, [0xb8708a, 0xdc9ab0][i % 2], { x: q.x0 + 0.35 + b.r() * Math.max(0.01, w - 0.7), y: 0.15 + Math.floor(b.r() * (h / 0.24 - 1)) * 0.24, z: q.z1 - 0.005, b: 0.01, ol: 0 }); b.box(w + 0.06, 0.12, d + 0.02, 0xb9b2dd, { x: cx, z: cz, y: h - 0.1, b: 0.03 }); b.box(w + 0.1, 0.17, 0.14, W, { x: cx, z: q.z1, y: h - 0.13, b: 0.03 }); for (let i = 1; i * 0.6 < d; i++) b.box(w - 0.1, 0.02, 0.05, 0xa099cc, { x: cx, z: q.z0 + i * 0.6, y: h + 0.02, b: 0.005, ol: 0 }); continue; }
        b.box(w + 0.05, 0.3, d + 0.05, Q.c, { x: cx, z: cz, y: 0, b: 0.03 }); b.box(w + 0.07, 0.16, d + 0.07, W, { x: cx, z: cz, y: h - 0.2, b: 0.03 });
        if (mvrOut(L, cx, q.z1 + 0.5)) { const m = Math.max(1, Math.round(w / 2.4)); for (let i = 0; i < m; i++) { const x = q.x0 + w * (i + 0.5) / m, z = q.z1; b.box(0.98, 1.1, 0.08, W, { x, y: 0.72, z, b: 0.03 }); b.box(0.8, 0.92, 0.04, i % 2 ? 0xffe3a0 : 0xa9e2f5, { x, y: 0.81, z: z + 0.035, b: 0.01, ol: 0, e: 0.25 }); b.box(0.05, 0.92, 0.04, W, { x, y: 0.81, z: z + 0.05, ol: 0, b: 0.01 }); b.box(1.1, 0.16, 0.24, wood, { x, y: 0.56, z: z + 0.08, b: 0.03 }); for (let j = 0; j < 4; j++) b.puff(0.12, [0xff8fae, 0xffd257, 0x57b368, 0xff8f5a][(i + j) % 4], { x: x - 0.36 + j * 0.24, y: 0.78, z: z + 0.1, k: 0.03, ol: 0.6 }); } } }
      for (const s of L.stairs) { const m = Math.round((s.z1 - s.z0) / 0.38), w = s.x1 - s.x0, cx = (s.x0 + s.x1) / 2; for (let i = 0; i < m; i++) { const k = (i + 0.5) / m, y = s.ya + (s.yb - s.ya) * k, z = s.z0 + (s.z1 - s.z0) * k; b.box(w - 0.1, y + 0.02, 0.39, i % 2 ? 0xe5b076 : 0xd9a062, { x: cx, z, b: 0.02, ol: 0.6 }); b.box(w - 0.6, 0.015, 0.37, Q.w2, { x: cx, z, y: y + 0.02, b: 0.005, ol: 0 }); } const sl = Math.atan2(s.ya - s.yb, s.z1 - s.z0), ln = Math.hypot(s.ya - s.yb, s.z1 - s.z0); for (const x of [s.x0, s.x1]) { b.at({ x, z: (s.z0 + s.z1) / 2, y: (s.ya + s.yb) / 2 + 0.62, rx: sl }, () => b.box(0.12, 0.1, ln, W, { b: 0.03 })); for (let i = 0; i <= 5; i++) { const k = i / 5, y = s.ya + (s.yb - s.ya) * k; b.box(0.08, 0.72, 0.08, Q.c, { x, y, z: s.z0 + (s.z1 - s.z0) * k, b: 0.02 }); } } }
      if (L.mv && L.mv.k === 'lift') { const m = L.mv; for (const x of [m.x0 + 0.02, m.x1 - 0.02]) for (const z of [m.z0 + 0.14, m.z1 - 0.1]) b.box(0.16, m.Y + 1.35, 0.16, 0x7d74a8, { x, z, y: 0, b: 0.03 }); }
      if (L.water) for (const r of L.rooms) for (let x = r.x0 + 0.3; x < r.x1; x += 1.9) for (let z = r.z0 + 0.3; z < r.z1; z += 1.9) b.cyl(0.13, 0.15, 0.9, 0x8a5236, { x, z, y: -1.05, n: 8 });
    } }; WK_PROPS[n] = { size: WKP[n].s, solid: true, ns: 1 }; return n;
  }
  function mvrPaint(L, y) { // 同一层的地板画成一张大图：木板、瓷砖、地毯、墙边的影子、门槛
    const R = L.rooms.filter(r => r.y === y), x0 = Math.min(...R.map(r => r.x0)), z0 = Math.min(...R.map(r => r.z0)), x1 = Math.max(...R.map(r => r.x1)), z1 = Math.max(...R.map(r => r.z1)), px = Math.min(80, 1024 / Math.max(x1 - x0, z1 - z0)), cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * px); cv.height = Math.ceil((z1 - z0) * px); const c = cv.getContext('2d'); let sd = 7 + L.lv * 13; const rn = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), pk = a => a[Math.floor(rn() * a.length)];
    const X = x => (x - x0) * px, Z = z => (z - z0) * px, rr = (x, z, w, d, r) => { c.beginPath(); c.roundRect ? c.roundRect(X(x), Z(z), w * px, d * px, r * px) : c.rect(X(x), Z(z), w * px, d * px); };
    const rug = (x, z, w, d, a, b2, e) => { c.save(); c.shadowColor = 'rgba(42,27,61,.35)'; c.shadowBlur = 0.12 * px; c.shadowOffsetY = 0.04 * px; c.fillStyle = a; rr(x, z, w, d, 0.16); c.fill(); c.restore(); c.strokeStyle = b2; c.lineWidth = 0.09 * px; rr(x + 0.15, z + 0.15, w - 0.3, d - 0.3, 0.1); c.stroke(); c.fillStyle = e; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const u = x + 0.5 + (w - 1) * i / 4, v = z + 0.45 + (d - 0.9) * j / 2; c.beginPath(); c.moveTo(X(u), Z(v - 0.11)); c.lineTo(X(u + 0.11), Z(v)); c.lineTo(X(u), Z(v + 0.11)); c.lineTo(X(u - 0.11), Z(v)); c.fill(); } };
    for (const r of R) { const w = r.x1 - r.x0, d = r.z1 - r.z0; c.save(); c.beginPath(); c.rect(X(r.x0), Z(r.z0), w * px, d * px); c.clip();
      const planks = (C, gap, vert, ln) => { const bw = 0.3, A = vert ? w : d, BB = vert ? d : w; c.fillStyle = gap; c.fillRect(X(r.x0), Z(r.z0), w * px, d * px); for (let i = 0; i * bw < A; i++) { let u = -rn() * 1.5; while (u < BB) { const l = 1.2 + rn() * 1.3, g = 0.022; c.fillStyle = pk(C); if (vert) c.fillRect(X(r.x0 + i * bw) + g * px / 2, Z(r.z0 + u) + g * px / 2, (bw - g) * px, (l - g) * px); else c.fillRect(X(r.x0 + u) + g * px / 2, Z(r.z0 + i * bw) + g * px / 2, (l - g) * px, (bw - g) * px); c.strokeStyle = ln; c.lineWidth = 1; for (let k = 0; k < 2; k++) { const q = (0.25 + rn() * 0.5) * bw, s = u + rn() * l * 0.5; c.beginPath(); if (vert) { c.moveTo(X(r.x0 + i * bw + q), Z(r.z0 + s)); c.lineTo(X(r.x0 + i * bw + q), Z(r.z0 + s + l * 0.35)); } else { c.moveTo(X(r.x0 + s), Z(r.z0 + i * bw + q)); c.lineTo(X(r.x0 + s + l * 0.35), Z(r.z0 + i * bw + q)); } c.stroke(); } u += l; } } };
      const tiles = (a, b2, s, gr) => { c.fillStyle = gr; c.fillRect(X(r.x0), Z(r.z0), w * px, d * px); for (let i = 0; i * s < w; i++) for (let j = 0; j * s < d; j++) { c.fillStyle = (i + j) % 2 ? a : b2; c.fillRect(X(r.x0 + i * s) + 1, Z(r.z0 + j * s) + 1, s * px - 2, s * px - 2); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(X(r.x0 + i * s) + 2, Z(r.z0 + j * s) + 2, s * px - 5, s * px * 0.16); } };
      if (r.tex === 'wood') planks(['#eebd84', '#e8b278', '#f3c790', '#e2a96e'], '#b87f50', 0, 'rgba(140,84,48,.28)'); else if (r.tex === 'studio') { planks(['#f0d3aa', '#ecca9c', '#f5dcb8', '#e6c092'], '#bb9468', 0, 'rgba(150,110,70,.25)'); for (let i = 0; i < 34; i++) { c.fillStyle = pk(['#ff8fae', '#6fc3f0', '#ffd257', '#7bd08a', '#b98ae8']); const q = r.x0 + rn() * w, v = r.z0 + rn() * d; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(X(q + (rn() - 0.5) * 0.4), Z(v + (rn() - 0.5) * 0.4), (0.03 + rn() * 0.08) * px, 0, 7); c.fill(); } } }
      else if (r.tex === 'deck') planks(['#d6a878', '#cd9d6c', '#deb488', '#c69463'], '#7d5238', d > w * 1.2 ? 0 : 1, 'rgba(110,66,40,.3)'); else if (r.tex === 'carpet') { c.fillStyle = L.D.th === 'candy' ? '#f7b6cd' : '#e79a8c'; c.fillRect(X(r.x0), Z(r.z0), w * px, d * px); c.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i * 0.5 < w; i++) for (let j = 0; j * 0.5 < d; j++) { c.beginPath(); c.arc(X(r.x0 + i * 0.5 + (j % 2) * 0.25 + 0.12), Z(r.z0 + j * 0.5 + 0.2), 0.06 * px, 0, 7); c.fill(); } }
      else if (r.tex === 'tile') tiles('#f7efe2', '#d5e6ea', 0.5, '#b9c6cc'); else if (r.tex === 'kitchen') tiles('#fbf3df', '#a8dccb', 0.5, '#9cbfb2'); else if (r.tex === 'aqua') tiles('#b9e6f2', '#9ed8ea', 0.5, '#7fbfd6'); else { tiles('#e8e2f0', '#dcd4e8', 0.8, '#b9b0cc'); c.fillStyle = 'rgba(120,100,160,.35)'; for (let i = 0; i < w * d * 9; i++) c.fillRect(X(r.x0 + rn() * w), Z(r.z0 + rn() * d), 2 + rn() * 3, 2 + rn() * 2); }
      c.restore(); }
    if (y > 0 || !L.rooms.some(r => r.y > 0)) for (const q of L.rug || []) rug(...q);
    if (L.N && !y) mvnPaint(c, L, X, Z, px);
    for (const w of L.wets) { c.save(); c.globalAlpha = 0.6; for (let i = 0; i < 16; i++) { const x = w.x0 + rn() * (w.x1 - w.x0), z = w.z0 + rn() * (w.z1 - w.z0), q = 0.35 + rn() * 0.7; c.fillStyle = 'rgba(80,170,215,.55)'; c.beginPath(); c.ellipse(X(x), Z(z), q * px, q * 0.6 * px, rn(), 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(X(x - q * 0.3), Z(z - q * 0.2), q * 0.3 * px, q * 0.1 * px, -0.3, 0, 7); c.fill(); } c.restore(); }
    c.save(); c.shadowColor = 'rgba(58,28,92,.62)'; c.shadowBlur = 0.42 * px; c.shadowOffsetX = 9999; c.fillStyle = '#000'; for (const w of L.walls) if (!w.door && w.y === y && w.k === 'wall') c.fillRect(X(w.x0) - 9999, Z(w.z0) - 0.04 * px, (w.x1 - w.x0) * px, (w.z1 - w.z0 + 0.1) * px); c.restore();
    for (const w of L.walls) if (w.door && w.y === y) { const l = w.b - w.a; c.fillStyle = '#b9794a'; if (w.ax === 'x') c.fillRect(X(w.a), Z(w.p - 0.12), l * px, 0.24 * px); else c.fillRect(X(w.p - 0.12), Z(w.a), 0.24 * px, l * px); }
    if (L.chute && y > 0) { const q = L.chute; c.save(); c.globalAlpha = 0.9; c.fillStyle = '#ffd257'; for (let i = 0; i < 3; i++) { const z = q.z - 0.95 + i * 0.36; c.beginPath(); c.moveTo(X(q.x - 0.5), Z(z)); c.lineTo(X(q.x), Z(z + 0.28)); c.lineTo(X(q.x + 0.5), Z(z)); c.lineTo(X(q.x + 0.5), Z(z + 0.13)); c.lineTo(X(q.x), Z(z + 0.41)); c.lineTo(X(q.x - 0.5), Z(z + 0.13)); c.fill(); } c.restore(); }
    return { cv, x0, z0, x1, z1, R };
  }
  function mvr3Init() {
    const h = mvr; if (!h || h.r3 || h.mk3) return; if (window.__mvrNo3d || typeof wkWorld !== 'function') { h.no3d = 1; return; } let rd; try { rd = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { h.no3d = 1; return; }
    try {
      rd.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); rd.domElement.className = 'mvr3d'; const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.5, 240); h.mk3 = { n: -1, g: null, r: { renderer: rd, scene, cam, ch: {} } }; chxPrep(h.G.ids, 0, [1]); /* 人的模型先请旁边的线做 */ // 还没做好：放在 h.mk3，h.r3 是空的，先看 2D
    } catch (e) { console.warn('mvr3d', e); h.no3d = 1; }
  }
  function* mvr3AllG(r) { if (!r.fx) { mvrModels(); mvnModels(); yield; yield* wkPreG(); wkI(); yield; r.fx = wkFx(r.scene); yield; } yield* mvr3LevelG(); }
  function mvr3Step(h) { // 每一格做十几毫秒，做好才换成 3D（以前一次做完，慢的手机整个停一下）。跟着游戏的画格走，离开就停
    const q = h.mk3; let d = 0; h.r3 = q.r; try { if (q.n !== h.lvN) { q.n = h.lvN; q.g = mvr3AllG(q.r); } d = wkSlice(q.g); } catch (e) { console.warn('mvr3d', e); h.mk3 = null; mvr3Free(); h.no3d = 1; return; }
    if (!d) { h.r3 = null; return; } h.mk3 = null; const cv = $('#mvrCv'); if (cv) cv.insertBefore(q.r.renderer.domElement, cv.firstChild);
  }
  function mvr3Clear(r) { for (const id in r.ch) r.ch[id].dispose(); r.ch = {}; (r.free || []).forEach(f => { try { f(); } catch {} }); r.free = []; if (r.W) r.W.dispose(); r.W = null; if (r.G) r.scene.remove(r.G); r.G = null; if (r.fx) r.fx.clear(); }
  // ── 换关不停一下：「搬完了」那张卡还开着的时候，隔一格做一点下一关的场景（同一张 3D 画布、另一个场景），按下一关只是换掉 h.r3。按得很快就把剩下的当场做完 ──
  function mvrNxIn(h, f) { // 做的时候 h.L、h.it、h.r3… 先借给新的，做完还回去
    const q = h.nx, o = { L: h.L, it: h.it, gi: h.gi, cam: h.cam, r3: h.r3 }, u = wkUGet(); Object.assign(h, { L: q.L, it: q.it, gi: q.gi, r3: q.r }); if (q.u) wkUPut(q.u); try { return f(q); } finally { q.u = wkUGet(); wkUPut(u); Object.assign(h, o); }
  }
  function mvrNxStep(h, G) {
    const lv = mvrL(G) + 1, r = h.r3; if (!r || h.endT < 0.6 || mvrIx(G) + 1 >= mvrLs(G).length || (G.nt && !(mvrRs(G)[G.nl] || {}).all) || (h.nxF = !h.nxF)) return; const n = mvrNextIds(S).length, q = h.nx;
    if (!q || q.lv !== lv || q.n !== n) { mvrNxOff(h); const L = mvrBuild(lv, n), it = L.items.map(o => ({ k: o.k })); h.nx = { lv, n, L, it, gi: it.map(o => o.k).lastIndexOf('gramps'), g: null, u: null, done: false, r: { renderer: r.renderer, scene: new THREE.Scene(), cam: r.cam, ch: {}, w: r.w, h: r.h } }; return; }
    if (q.done || q.bad) return; try { mvrNxIn(h, q => { if (!q.g) q.g = mvr3AllG(q.r); q.done = wkSlice(q.g, 8); }); } catch (e) { console.warn('mvr3d', e); mvrNxOff(h); h.nx = { lv, n, bad: 1 }; }
  }
  function mvr3End(r) { mvr3Clear(r); if (r.fx) r.fx.dispose(); r.fx = null; }
  function mvrNxGo(h) { const q = h.nx, o = h.r3; h.nx = null; mvr3End(o); q.r.w = o.w; q.r.h = o.h; h.r3 = q.r; wkUPut(q.u); if (!q.done) wkRun(q.g); }
  function mvrNxOff(h) { const q = h.nx; if (!q) return; h.nx = null; if (q.r) mvr3End(q.r); }
  function mvr3Again(h) { // 同一关再搬一次：房子、地、树都一样，不用重做。只把摔坏的胶布拿掉、合成一份的拆掉、人放开手（位置每一格都照 h.it、h.p 放）
    const r = h.r3; for (const b of r.bt || []) if (b.s) { r.G.remove(b.s); b.s.dispose(); b.s = null; } r.bt = null; r.btF = 0; r.fx.clear(); r.dv = 0;
    for (const g of r.it) { if (g.dm) { g.remove(g.children[g.children.length - 1]); g.children[0].rotation.z = 0; g.dm = 0; } g.bq = undefined; g.bs = undefined; } if (r.dr) for (const q of r.dr) q.scale.y = 1; for (const id in r.ch) { const c = r.ch[id]; c.up = 0; c.ya = null; c.was = false; c.dst = c.tt = 0; c.fz = false; }
  }
  function mvr3Free() { const h = mvr, r = h && h.r3; if (!r) return; mvrNxOff(h); h.r3 = null; try { mvr3Clear(r); if (r.fx) r.fx.dispose(); if (r.renderer.domElement.parentNode) r.renderer.domElement.remove(); r.renderer.dispose(); r.renderer.forceContextLoss && r.renderer.forceContextLoss(); } catch {} }
  function mvr3Man(r, id) { const o = (r.ch[id] = chx3(id, { h: 1.5, fwd: 'x', ring: pcolor(id) })); r.G.add(o.g); return o; }
  function mvr3Level() { wkRun(mvr3LevelG()); } // 换关：整个场景重新拼，一次做完
  function* mvr3LevelG() {
    const h = mvr, r = h.r3, L = h.L, T = THREE; if (!r) return; if (L.N) mvnModels(); mvr3Clear(r); r.nt = null; const th = mvrTheme(L.D.th), G = (r.G = new T.Group()), B = L.bd, own = m => { r.free.push(() => m.traverse(q => { if (q.geometry) q.geometry.dispose(); })); return m; }; r.scene.add(G);
    r.W = wkWorld(r.scene, r.renderer, th, { seed: L.lv + 3, shadowR: 12, clouds: false }); const E = (r.E = wkThin(r.W.q)); /* 手机慢就用省一半的模型 */ const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, dec = (L.dec || []).filter(q => WKP[q[0]]), sx = B.x1 - B.x0 + 14, sz = B.z1 - B.z0 + 14; yield;
    if (L.water) { const g = new T.PlaneGeometry(90, 90, 40, 40), n = g.attributes.position.count, d = new Float32Array(n * 2); g.rotateX(-Math.PI / 2); for (let i = 0; i < n; i++) { d[i * 2] = 0.34; d[i * 2 + 1] = -12; } g.setAttribute('aD', new T.BufferAttribute(d, 2)); const m = wkWaterMat(th); m.uniforms.uT = WKX.u.uT; const w = new T.Mesh(g, m); w.position.set(cx, -0.42, cz); G.add(w); r.free.push(() => { g.dispose(); m.dispose(); }); const bd = new T.Mesh(new T.PlaneGeometry(120, 120), wkMat(0x2f9fc0)); bd.rotation.x = -Math.PI / 2; bd.position.set(cx, -1.2, cz); G.add(own(bd)); }
    else { const st = dec.map(q => { const P = WK_PROPS[q[0]], f = P.foot || [P.size[0], P.size[2]], s = q[4] || 1; return { x: q[1] - cx, z: q[2] - cz, ry: (q[3] || 0) * Math.PI / 180, w: f[0] * s, d: f[1] * s, round: P.rd }; }), tk = L.truck, tm = tk.P(3.4, 0), T2 = !!tk.ux; st.push({ x: tm[0] - cx, z: tm[1] - cz, ry: -tk.a, w: 6, d: 2.8, a: 0.7 }); for (const q of [...L.rooms.filter(q => !q.y), ...L.blocks]) st.push({ x: (q.x0 + q.x1) / 2 - cx, z: (q.z0 + q.z1) / 2 - cz, w: q.x1 - q.x0 + 0.25, d: q.z1 - q.z0 + 0.25, a: 0.7 });
      const g = yield* wkGroundG(th, { shape: 'rect', w: sx, d: sz, seed: L.lv + 5, ...(L.N ? { tufts: 0.55 } : {}), stamps: st, keep: [...L.rooms, ...L.blocks, ...L.stairs, { x0: tm[0] - (T2 ? 3.4 : 1.6), x1: tm[0] + (T2 ? 3.4 : 1.6), z0: tm[1] - (T2 ? 1.6 : 3.4), z1: tm[1] + (T2 ? 1.6 : 3.4) }].map(q => ({ x: (q.x0 + q.x1) / 2 - cx, z: (q.z0 + q.z1) / 2 - cz, w: q.x1 - q.x0 + 0.3, d: q.z1 - q.z0 + 0.3 })), paths: (L.path || []).map(p => ({ pts: p.map(q => [q[0] - cx, q[1] - cz]), w: 3, k: L.D.th === 'city' ? 'road' : 'dirt' })) }); g.position.set(cx, -0.02, cz); G.add(g); r.gd = g; { const gr = g.children.find(m => m.name === 'wkgr'); if (gr) hidThinGround(gr, 7); } /* 平的地：颜色一样的格子合起来，看起来一样 */ r.free.push(() => { r.gd = null; g.dispose && g.dispose(); }); }
    yield; const hs = yield* wkSetG([[mvrHouse(L), 0, 0, 0, { seed: 1 }]], { lamps: 0, chunk: 0, lods: [0, 0.5] }); G.add(hs); r.free.push(() => hs.dispose()); const cl = dec.filter(q => q[0] === 'laundry').map((q, i) => [q[0], q[1], q[2], (q[3] || 0) * Math.PI / 180, { seed: 1 + i }]); r.cl = null; if (cl.length) { const c = (r.cl = wkSet(cl, { lamps: 0, chunk: 0, lods: [0] })); G.add(c); r.free.push(() => c.dispose()); } /* 晾的衣服太薄，描边会盖住颜色 → 分开画、不描边 */ const set = yield* wkSetG([...dec.filter(q => q[0] !== 'laundry').map((q, i) => [q[0], q[1], q[2], (q[3] || 0) * Math.PI / 180, { s: q[4] || 1, seed: 1 + i % 5, y: L.water && /stilt|boat|rock/.test(q[0]) ? -0.5 : 0 }])], { lamps: th.lamps || 0, chunk: 8 }); G.add(set); r.hs = hs; r.set = set; r.free.push(() => set.dispose()); r.W.lights = set.userData.wk.lights;
    for (const y of [...new Set(L.rooms.map(q => q.y))]) { yield; const p = mvrPaint(L, y), t = new T.CanvasTexture(p.cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const pos = [], uv = [], ix = []; p.R.forEach((q, i) => { for (const [x, z] of [[q.x0, q.z0], [q.x1, q.z0], [q.x1, q.z1], [q.x0, q.z1]]) { pos.push(x, y + 0.012, z); uv.push((x - p.x0) / (p.x1 - p.x0), 1 - (z - p.z0) / (p.z1 - p.z0)); } ix.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.MeshToonMaterial({ map: t }), mm = new T.Mesh(g, m); mm.receiveShadow = true; G.add(mm); r.free.push(() => { g.dispose(); t.dispose(); m.dispose(); }); }
    const add = (n, o) => { const lv = n === 'mvr_truck' || n === 'mvr_boat' ? [0, 0, 0.5] : [0, 0.5, 0.5], q = { ...(o || {}), lod: E.lod(lv) }, p = E.add(wkProp(n, q), n, q, lv); G.add(p); r.free.push(() => p.dispose()); return p; }; r.tk = add(L.truck.kind === 'boat' ? 'mvr_boat' : 'mvr_truck'); r.tk.rotation.y = -L.truck.a; r.it = []; for (let i = 0; i < h.it.length; i++) { yield; const g = mvrProp3(h.it[i].k, i + L.lv, E); G.add(g); r.free.push(() => g.dispose()); r.it.push(g); } { const b = wkBlob(1, 0.42), m = (r.bl = new THREE.InstancedMesh(b.geometry, b.material, h.it.length)); m.frustumCulled = false; m.renderOrder = 2; m.name = 'wkblob'; G.add(m); r.free.push(() => m.dispose()); r.bm = new THREE.Matrix4(); } /* 小东西的影子：全部一次画完，丢出去也看得到会掉在哪里 */ r.rb = L.robot ? add('mvr_robot') : null; r.gp = null; if (h.gi >= 0) { r.gp = chx3('uncle', { h: 1.35, ring: false, shadow: false }); r.gp.set('sleep'); G.add(r.gp.g); r.free.push(() => r.gp && r.gp.dispose()); }
    if (L.mv && L.mv.k === 'lift') { const m = L.mv, w = m.x1 - m.x0, d = m.z1 - m.z0, cx2 = (m.x0 + m.x1) / 2, cz2 = (m.z0 + m.z1) / 2, reg = (n, s, f) => { if (!WKP[n]) { WKP[n] = { s, solid: 1, ao: 0, f }; WK_PROPS[n] = { size: s, solid: true, ns: 1 }; } return n; };
      r.lf = add(reg('mvr_lift', [w, 1.1, d], b => { b.box(w - 0.1, 0.1, d - 0.1, 0x7d74a8, { y: -0.1, b: 0.02 }); b.box(w - 0.4, 0.02, d - 0.4, 0xe3dcf5, { y: 0, b: 0.005, ol: 0 }); for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) b.box(0.24, 0.02, 0.13, 0xffc94d, { x: i * 0.44, y: 0.005, z: s * (d / 2 - 0.13), b: 0.005, ol: 0 }); for (const s of [-1, 1]) { for (const y of [0.5, 0.92]) b.box(0.07, 0.07, d - 0.2, 0xffc94d, { x: s * (w / 2 - 0.12), y, b: 0.025 }); for (const z of [-0.45, 0, 0.45]) b.box(0.07, 0.95, 0.07, 0xf0a030, { x: s * (w / 2 - 0.12), y: 0, z: z * (d - 0.4), b: 0.025 }); } }), { halo: false }); r.lf.position.set(cx2, 0, cz2);
      r.lamp = new T.Mesh(new T.SphereGeometry(0.11, 12, 8), wkMat(0x7bd08a)); r.lamp.position.set(w / 2 - 0.12, 1.12, -d / 2 + 0.25); r.lf.add(r.lamp); r.free.push(() => r.lamp.geometry.dispose()); r.lampM = [wkMat(0x7bd08a), wkMat(0xff5a4a)];
      const dn = reg('mvr_ldoor', [w, 1.1, 0.1], b => { for (let i = 0; i < 9; i++) b.box(w / 9 - 0.04, 1.05, 0.09, i % 2 ? 0xffc94d : 0x5a4f8f, { x: -w / 2 + (i + 0.5) * w / 9, y: 0.02, b: 0.02, ol: 0.6 }); }); r.dr = ['up', 'dn'].map(k => { const q = add(dn, { halo: false }); q.position.set(cx2, k === 'up' ? m.Y : 0, k === 'up' ? m.z0 : m.z1); return q; }); } else r.lf = r.dr = null;
    if (L.N) yield* mvn3G(h, r, L, add);
    if (L.rain) { const N = 420, g = new T.BufferGeometry(), a = new Float32Array(N * 6); r.rnS = Array.from({ length: N }, () => [Math.random() * 26 - 13, Math.random(), Math.random() * 26 - 13, 0.8 + Math.random() * 0.5]); g.setAttribute('position', new T.BufferAttribute(a, 3)); const m = new T.LineBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.6 }); r.rn = new T.LineSegments(g, m); r.rn.frustumCulled = false; G.add(r.rn); r.free.push(() => { g.dispose(); m.dispose(); }); } else r.rn = null;
    for (const id of h.G.ids) { yield; mvr3Man(r, id); } h.cam = null; r.dv = 0; r.L = L; r.n = h.G.n || h.G.ids.length; if (h.mk3) yield* wkFirstG(r.renderer, r.scene, r.cam, r.gd, () => mvr3Pre(h, r)); else yield* wkGpuG(r.renderer, r.scene, r.cam, r.gd);
  }
  function mvr3Pre(h, r) { // 第一格 3D 以前先摆好一次（wkFirstG）
    const cv = $('#mvrCv'), W = cv && cv.clientWidth, H = cv && cv.clientHeight; if (!W || !H || !h.cam) return; const fx = h.fx; h.fx = []; try { mvr3Draw(h, h.G, 0, performance.now(), W, H); } finally { h.fx = fx; } r.sf = r.ln = 0;
  }
  // 人在哪里画：抬大东西的人跟着东西的修正一起移，手才不会离开
  function mvrAt(h, id) { const p = h.p[id], it = mvrLift(h, id), b = it && MVR_K[it.k].big && it.st < 3; const A = MVR_AT; A.x = p.x + (b ? it.ox : 0); A.z = p.z + (b ? it.oz : 0); A.y = p.y; A.a = p.a; return A; }
  function mvrAct(h, G, id, p, c, dt) { // 现在该做什么动作、什么表情
    const it = mvrLift(h, id), K = it && MVR_K[it.k], v = p.mv || 0, say = h.say[id], now = performance.now(); if (c.was && !it && p.st <= 0 && c.wasS && h.it[c.wasI] && h.it[c.wasI].st === 3) { c.set('throw', { once: true, then: 'idle' }); c.tt = 0.45; } c.was = !!it; c.wasS = K && !K.big; c.wasI = it ? h.cl[id].i : -1;
    if (G.ph !== 'play') { const r = mvrRs(G)[mvrIx(G)], n = r ? mvrStars(r) : 2; c.set(n ? (G.ids.indexOf(id) % 3 === 1 ? 'dance1' : 'cheer') : 'cry'); c.face(n ? 'happy' : 'hurt', 0.4); return; }
    if (p.st > 0) { c.set(p.air ? 'fall' : 'down'); c.face('hurt', 0.2); return; } if (p.air) { c.set('fall'); c.face('scared', 0.2); return; }
    if (K && K.big) { const alone = it.by.length < K.need, front = Math.cos(p.a) * p.vx + Math.sin(p.a) * p.vz, sv = Math.hypot(it.vx, it.vz); if (alone && K.w > 1.2) c.set(sv > 0.12 || Math.hypot(p.ux, p.uz) > 0.2 ? (front > -0.05 ? 'push' : 'pull') : 'carry', { speed: sv }); else c.set(sv > 0.25 ? 'carrywalk' : 'carry', { speed: sv }); if (alone) c.face('focus', 0.3); return; }
    if (K) { c.set(v > 0.3 ? 'carrywalk' : 'carry', { speed: v }); if (K.fr) c.face('focus', 0.3); return; }
    if ((c.tt = (c.tt || 0) - dt) > 0) return; if (h.t < 0) { c.set(h.t > -1.1 ? 'cheer' : 'wave'); return; } if (say && say.until > now && v < 0.3) { c.set('point'); return; } if (h.fz > 0) { c.set('idle'); c.face('scared', 0.3); return; }
    c.set(v > 2.6 ? 'run' : v > 0.25 ? 'walk' : 'idle', { speed: v }); if (v > 3.4 && (c.dst = (c.dst || 0) - dt) < 0 && h.r3) { c.dst = 0.24; h.r3.fx.dust(p.x, p.y, p.z, { n: 2 }); }
  }
  function mvrDraw(G, raw, now) {
    const h = mvr, cv = $('#mvrCv'); if (!cv) return; const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const dpr = Math.min(2, window.devicePixelRatio || 1), c = h.canvas; if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    const L = h.L, end = G.ph !== 'play', T = L.truck, m = h.inG ? mvrAt(h, me.id) : { x: L.sp[0], z: L.sp[1], y: L.sp[2] || 0 }, tp = T.P(1.4, 0); // 镜头：跟着我；开始时先看车在哪里；看成绩时看车
    let tx = m.x, tz = m.z, ty = m.y; if (end || !h.inG) { tx = tp[0]; tz = tp[1]; ty = 0; } else if (h.t < 0) { const k = clamp(1 - (h.t + MVR.INTRO) / 1.9, 0, 1); tx += (tp[0] - tx) * k; tz += (tp[1] - tz) * k; } { const B = (L.vb = L.vb || (() => { const q = [...L.rooms, ...L.stairs, T.bed], f = (k, a) => Math[a](...q.map(o => o[k])); return { x0: f('x0', 'min'), x1: f('x1', 'max'), z0: f('z0', 'min'), z1: f('z1', 'max') }; })()), ld = W > H, c1 = (v, a, b) => (a > b ? (a + b) / 2 : clamp(v, a, b)); if (h.inG && !end) { tx = clamp(c1(tx, B.x0 + (ld ? 6 : 3), B.x1 - (ld ? 6 : 3)), tx - 2.2, tx + 2.2); tz = clamp(c1(tz, B.z0 + (ld ? 2.6 : 4.6), B.z1 - (ld ? 2 : 3.6)), tz - (ld ? 1.2 : 2.4), tz + (ld ? 1.2 : 2.6)); } } if (!h.cam) h.cam = { x: tx, z: tz, y: ty }; if (h.N) { mvnVis(h); if (h.nLk && !end) { const B = L.vb; tx = (B.x0 + B.x1) / 2; tz = (B.z0 + B.z1) / 2 - 1; } } const k = 1 - Math.exp(-raw * (end ? 2.5 : 6)); h.cam.x += (tx - h.cam.x) * k; h.cam.z += (tz - h.cam.z) * k; h.cam.y += (ty - h.cam.y) * k;
    let P; if (h.r3) { try { P = mvr3Draw(h, G, raw, now, W, H); } catch (e) { console.warn('mvr3d', e); mvr3Free(); h.no3d = 1; } } if (!P) P = mvr2Draw(h, G, x, W, H); if (h.N) mvnDark(h, G, x, W, H, P); mvrOver(h, G, x, W, H, P, now);
  }
  function mvrBatch(h, r, ox, bob, oz, go) { // 放着不动的小东西合成一份来画（家里一份、车上一份）：一有人拿走就重新合
    const B = r.bt || (r.bt = [{ k: '' }, { k: '' }]); if (!r.btF) { r.btF = 1; r.free.push(() => { B.forEach(b => b.s && b.s.dispose()); r.bt = null; r.btF = 0; }); }
    const L = r.btL || (r.btL = [[], []]); L[0].length = 0; L[1].length = 0;
    for (let i = 0; i < h.it.length; i++) { const it = h.it[i], g = r.it[i]; if (!g.bk || it.dm || it.k === 'cat' || (it.st !== 0 && it.st !== 4) || it.by.length || Math.abs(it.ox) + Math.abs(it.oz) > 0.01) { g.bs = 0; continue; } const q = it.x * 7 + it.z * 13 + it.y * 31 + it.a + it.st * 97; if (q !== g.bq) { g.bq = q; g.bs = h.t; } if (g.bs !== 0 && (h.t - g.bs > 0.9 || h.t < 0)) L[it.st === 4 ? 1 : 0].push(i); }
    for (let j = 0; j < 2; j++) { const b = B[j], l = L[j]; let same = !!b.l && b.l.length === l.length, miss = false; if (b.l) for (let n = 0; n < b.l.length; n++) { const i = b.l[n]; if (same && (l[n] !== i || b.qs[n] !== r.it[i].bq)) same = false; if (!miss && !l.includes(i)) miss = true; }
      if (!same && (miss || !b.at || h.t - b.at > 0.5 || h.t < b.at)) { if (b.s) { r.G.remove(b.s); b.s.dispose(); b.s = null; } b.l = l.slice(); b.qs = b.l.map(i => r.it[i].bq); b.at = h.t || 0.01; if (b.l.length > 1) { b.s = wkSet(b.l.map(i => { const it = h.it[i], q = r.it[i].bk; return [q[0], it.x, it.z, -it.a, { y: it.y, s: q[1], seed: q[2] }]; }), { lamps: 0, chunk: 0, lods: [r.W.q === 'high' ? 0 : 0.5], shadow: false }); r.G.add(b.s); if (r.fk) b.s.lod(r.fk, r.W.Q); } }
      if (b.s) { b.s.position.set(j ? ox : 0, j ? bob : 0, j ? oz : 0); b.s.visible = !j || go < 60; for (let n = 0; n < b.l.length; n++) if (l.includes(b.l[n])) r.it[b.l[n]].visible = false; } }
  }
  function mvr3Draw(h, G, raw, now, W, H) {
    const r = h.r3, L = h.L, dt = raw * (h.speed || 1), T = L.truck, end = G.ph !== 'play', land = W > H, asp = W / H, rd = r.renderer, cam = r.cam; if (r.w !== W || r.h !== H) { r.w = W; r.h = H; rd.setSize(W, H, false); cam.aspect = asp; }
    if (typeof wkAuto === 'function' && !window.__mvrKeep3d && wkAuto(r.W, rd, raw) === '2d') { fx.toast && fx.toast('手机有点慢，换成平面画面'); mvr3Free(); h.no3d = 1; return null; } if (r.E) r.E.tick(r.W.q);
    const wv = land ? 16.5 : 8.8, tn = Math.tan(cam.fov * Math.PI / 360), D = Math.max(wv / (2 * tn * asp), land ? 11 : 12) * (end ? 0.86 : 1) * (h.zk = (h.zk || 1) + ((h.N && h.nLk && !end ? (land ? 1.25 : 1.75) : 1) - (h.zk || 1)) * Math.min(1, dt * 4)), el = 0.89, sh = h.shake * h.shake * 0.5, sy = land ? 0.4 : 1.7, c = h.cam, qx = c.x + (Math.random() - 0.5) * sh, qz = c.z + sy + (Math.random() - 0.5) * sh; cam.position.set(qx, c.y + Math.sin(el) * D, qz + Math.cos(el) * D); cam.lookAt(qx, c.y + 0.4, qz); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); r.W.focus(c.x, c.z + 1); if (r.W.reshadow && (r.sf = (r.sf || 0) + 1) % 2) r.W.reshadow(); r.W.tick(dt, cam); if (r.set.lod && (r.ln = (r.ln || 0) + 1) % 8 === 1) { const v = r.lv || (r.lv = new THREE.Vector3()), fk = r.fk || (r.fk = { position: v }); v.set(qx, c.y + 0.4, qz).lerp(cam.position, 0.55); fk.projectionMatrix = cam.projectionMatrix; fk.matrixWorldInverse = cam.matrixWorldInverse; r.set.lod(fk, r.W.Q); r.hs.lod(fk, r.W.Q); if (r.bt) for (const b of r.bt) if (b.s) b.s.lod(fk, r.W.Q); if (r.cl) { v.y += 60; r.cl.lod(fk, r.W.Q); } } /* 画面里的都算近：直着拿镜头远，不要变成粗的 */
    r.dv = end && (mvrRs(G)[mvrIx(G)] || {}).all ? Math.max(0, h.endT - 1.5) : 0; const go = r.dv * r.dv * 1.6, ox = h.bx + T.ux * go, oz = h.bz + T.uz * go, lb = h.popT > -5 ? Math.max(0, 1 - (h.t - h.popT) / 0.35) : 0, boat = T.kind === 'boat', bob = boat ? Math.sin(now / 700) * 0.05 : 0; r.tk.position.set(T.x + ox, bob - Math.sin(lb * 9) * lb * 0.05, T.z + oz); r.tk.rotation.z = boat ? Math.sin(now / 900) * 0.012 : 0; r.tk.visible = go < 60; if (go > 0 && go < 40 && !boat && (r.sm = (r.sm || 0) - dt) < 0) { r.sm = 0.09; const q = T.P(0.6 + go, 0.5); r.fx.dust(q[0], 0.3, q[1], { n: 3 }); }
    h.it.forEach((it, i) => { const g = r.it[i], K = MVR_K[it.k], ld = it.st === 4; g.visible = it.st !== 5 && !(ld && go > 60); const held = it.st === 1 || (K.big && it.by.length), up = (it.up = (it.up || 0) + ((K.big && it.by.length >= Math.min(2, K.need) ? 0.3 : K.big && held ? 0.05 : 0) - (it.up || 0)) * Math.min(1, dt * 9)), wob = K.big && held ? Math.sin(now / 95) * Math.min(1, Math.hypot(it.vx, it.vz) / 2) * 0.025 : 0, s = ld && it.lt != null ? 1 + Math.max(0, 0.22 - (h.t - it.lt)) * 0.7 : 1; g.position.set(it.x + it.ox + (ld ? ox : 0), it.y + it.oy + up + (ld ? bob : 0), it.z + it.oz + (ld ? oz : 0)); g.rotation.set(it.st === 3 && !K.big && it.tv ? it.ft * 7 : 0, -(it.a + (it.oa || 0)), wob, 'YXZ'); g.scale.set(s, 2 - s, s);
      if (it.dm && !g.dm) { g.dm = 1; const q = wkProp('mvr_plaster', { halo: false }); q.position.y = K.h * 0.96; q.scale.setScalar(K.big ? 1.6 : 1); g.add(q); r.free.push(() => q.dispose()); g.children[0].rotation.z = 0.09; } });
    h.it.forEach((it, i) => { const g = r.it[i], K = MVR_K[it.k], f = it.st === 4 ? it.y : mvrFloor(h, it.x, it.z), s = K.big || !g.visible || f < -0.4 ? 0 : (K.r + 0.13) * clamp(1.15 - (g.position.y - f) * 0.16, 0.55, 1.15), M = r.bm; M.makeScale(s, 1, s); M.setPosition(g.position.x, f + 0.02, g.position.z); r.bl.setMatrixAt(i, M); }); r.bl.instanceMatrix.needsUpdate = true;
    mvrBatch(h, r, ox, bob, oz, go);
    if (r.gp) { const it = h.it[h.gi], g = r.gp.g, l = it.st === 4; g.position.set(it.x + it.ox + (l ? ox : 0), it.y + it.oy + (it.up || 0) + 0.3, it.z + it.oz + (l ? oz : 0)); g.rotation.y = -(it.a + (it.oa || 0)); r.gp.set(h.fz > 0 ? 'sit' : 'sleep'); r.gp.face(h.fz > 0 ? 'angry' : null, 0.4); r.gp.tick(dt); g.visible = r.it[h.gi].visible; }
    if (r.rb && h.rb) { r.rb.position.set(h.rb.x, 0.01, h.rb.z); r.rb.rotation.y = -h.rb.a; } if (r.lf) { const m = L.mv, p = h.mv.p * m.Y; r.lf.position.y = p + (h.mv.ov ? Math.sin(now / 30) * 0.02 : 0); r.lamp.material = r.lampM[h.mv.ov && Math.floor(now / 160) % 2 ? 1 : 0]; r.dr.forEach((q, i) => { const o = mvrOpen(h, i ? 'dn' : 'up') ? 0.06 : 1; q.scale.y += (o - q.scale.y) * Math.min(1, dt * 12); }); }
    for (const id in r.ch) if (!G.ids.includes(id)) { r.G.remove(r.ch[id].g); r.ch[id].dispose(); delete r.ch[id]; }
    for (const id of G.ids) { const p = h.p[id]; if (!p) continue; const ch = r.ch[id] || mvr3Man(r, id), q = mvrAt(h, id); mvrAct(h, G, id, p, ch, dt); let up = 0; if (h.cl[id] && !(h.cl[id].i >= 0 && MVR_K[h.it[h.cl[id].i].k].big)) for (const o of h.it) { const K = MVR_K[o.k]; if (!K.big || o.st > 2 || Math.abs(o.y - q.y) > 0.6) continue; const dx = q.x - o.x - o.ox, dz = q.z - o.z - o.oz, c = Math.cos(o.a), s = Math.sin(o.a); if (Math.abs(dx * c + dz * s) < K.hl + 0.04 && Math.abs(-dx * s + dz * c) < K.hw + 0.04) up = Math.max(up, Math.min(K.h, 1.1) * 0.85); } ch.up = (ch.up || 0) + (up - (ch.up || 0)) * Math.min(1, dt * 11); /* 爬过大东西：站在上面 */ ch.g.position.set(q.x, q.y + ch.up, q.z); let a = q.a; if (end) a += mvrAng(Math.PI / 2 - a) * Math.min(1, h.endT * 2); ch.ya = ch.ya == null ? a : ch.ya + mvrAng(a - ch.ya) * Math.min(1, dt * 14); ch.g.rotation.y = -ch.ya; ch.floor(mvrFloor(h, q.x, q.z)); if (h.fz > 0 && !ch.fz) ch.flash('#ffffff', 0.2); ch.fz = h.fz > 0; ch.g.visible = !p.hd; ch.tick(dt); }
    if (h.N) mvn3Draw(h, r, G, dt, now);
    if (r.rn) { const kk = h.t < 0 ? 0.18 : mvrRainK(h.t), n = Math.round(r.rnS.length * (0.25 + 0.75 * clamp(kk, 0, 1))), a = r.rn.geometry.attributes.position; for (let i = 0; i < n; i++) { const s = r.rnS[i]; s[1] -= dt * s[3] * 1.5; const X = c.x + s[0], Z = c.z + s[2]; let y = s[1] * 9; if (y < 0) { s[1] = 1; y = 9; } if (y < 2.6 && L.roofs.some(q => mvrIn(q, X, Z))) y = -5; a.setXYZ(i * 2, X, y, Z); a.setXYZ(i * 2 + 1, X - 0.05, y + 0.38, Z); } a.needsUpdate = true; r.rn.geometry.setDrawRange(0, n * 2); r.rn.material.opacity = 0.3 + 0.45 * kk; }
    for (const f of h.fx) if (!f.dn) { f.dn = 1; const F = r.fx, p = { x: f.x, y: f.y, z: f.z }; if (f.k === 'dust') F.dust(p, { n: Math.round(6 * f.a) }); else if (f.k === 'bump') { F.hit({ x: f.x, y: f.y + 0.5, z: f.z }); F.dust(p, { n: 3 }); } else if (f.k === 'splash') F.splash({ x: f.x, y: -0.4, z: f.z }, { s: 1.5 }); else if (f.k === 'slip') F.splash(p, { s: 0.6 }); else if (f.k === 'boing') F.ring(p); else if (f.k === 'catch') F.spark(p); else if (f.k === 'load') { F.spark(p, { n: 7 }); F.dust(p, { n: 4 }); } else if (f.k === 'crack') { F.hit(p, { c: 0xff7b6b }); F.smoke(p, { n: 5, s: 0.6 }); } else if (f.k === 'wake') F.hit(p, { c: 0xff7b6b }); } r.fx.tick(dt);
    if (!end) r.cf = 0; else if (!r.cf && h.endT > 0.3 && (mvrRs(G)[mvrIx(G)] || {}).all) { r.cf = 1; const q = T.P(2, 0); r.fx.confetti(q[0], 1.4, q[1]); }
    rd.render(r.scene, cam); const v = r.v || (r.v = new THREE.Vector3()); return Object.assign((X, y, Z) => { v.set(X, y, Z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z < 1]; }, { k: H / (2 * tn * D), el: Math.sin(el) });
  }
  function mvr2Draw(h, G, x, W, H) { // 平面版：手机太慢 / 没有 WebGL 时，从正上面看
    const L = h.L, s = W > H ? Math.min(W / 13.5, H / 7.6) : W / 8.6, Q = MVR_TH[L.D.th], c = h.cam, cy = H * (W > H ? 0.46 : 0.42), P = Object.assign((X, y, Z) => [W / 2 + (X - c.x) * s, cy + (Z - c.z) * s - (y - c.y) * s * 0.22, true], { k: s, el: 1 }), box = (a, b, w, d, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, d, r || 0) : x.rect(a, b, w, d); }, R = (q, f, r) => { const a = P(q.x0, q.y || 0, q.z0), b = P(q.x1, q.y || 0, q.z1); x.fillStyle = f; box(a[0], a[1], b[0] - a[0], b[1] - a[1], r); x.fill(); };
    x.fillStyle = h.N ? '#5f8f74' : L.water ? '#4fbcd4' : L.D.th === 'city' ? '#a49dc0' : '#9bd070'; x.fillRect(0, 0, W, H); for (const q of L.blocks) R({ ...q, y: q.k === 'base' ? q.y1 : 0 }, mvrHx(q.k === 'hedge' ? 0x57b368 : Q.f)); const FL = { wood: '#eebd84', carpet: '#e79a8c', tile: '#e4ecee', kitchen: '#cdebdc', studio: '#f0d3aa', deck: '#d6a878', aqua: '#aadfee', lobby: '#e2dbee' }; for (const q of L.rooms) R(q, FL[q.tex]); for (const q of L.wets) R(q, 'rgba(80,170,215,.4)', 14); for (const q of L.stairs) for (let i = 0; i < 12; i++) R({ x0: q.x0, x1: q.x1, z0: q.z0 + (q.z1 - q.z0) * i / 12, z1: q.z0 + (q.z1 - q.z0) * (i + 1) / 12, y: q.ya + (q.yb - q.ya) * i / 12 }, i % 2 ? '#e5b076' : '#d9a062');
    if (L.mv && L.mv.k === 'lift') R({ ...L.mv, y: h.mv.p * L.mv.Y }, h.mv.ov ? '#ff9a8c' : '#cfc6ea', 6); const T = L.truck, bx = (u0, v0, u1, v1, f, r) => { const p = T.P(u0, v0), q = T.P(u1, v1); R({ x0: Math.min(p[0], q[0]) + h.bx, x1: Math.max(p[0], q[0]) + h.bx, z0: Math.min(p[1], q[1]) + h.bz, z1: Math.max(p[1], q[1]) + h.bz }, f, r); }; bx(0, -1.1, 0.95, 1.1, '#c98a4e'); bx(0.85, -1.4, 4.7, 1.4, T.kind === 'boat' ? '#3fa7d6' : '#ffc23d', 8); bx(1, -1.2, 4.6, 1.2, '#e5b076', 4); bx(4.7, -1.3, 6.3, 1.3, '#f28a2e', 14);
    if (h.N) mvn2Draw(h, x, P, s); for (const w of L.walls) if (!w.door) R(w, w.k === 'rail' ? '#fff8ea' : mvrHx(Q.c), 3); if (h.rb) { const a = P(h.rb.x, 0, h.rb.z); x.fillStyle = '#f4f1fb'; x.strokeStyle = '#2a1b3d'; x.lineWidth = 2; x.beginPath(); x.arc(a[0], a[1], 0.3 * s, 0, 7); x.fill(); x.stroke(); }
    const C2 = { sofa: '#2fa7a0', bed: '#4d8fe0', matt: '#dcecff', fridge: '#9fe0d0', washer: '#fdf8ee', shelf: '#c98a4e', desk: '#e8b87c', table: '#e8b87c', clock: '#c98a4e', piano: '#b79ad6', gramps: '#ef8a6a', cattree: '#f0d7b0', engine: '#ff8f7a', statue: '#f6f1ea' }, EM = { box: '📦', carton: '📦', suitcase: '🧳', basket: '🧺', teddy: '🧸', books: '📚', pot: '🍲', stool: '🪑', fan: '🌀', duck: '🦆', tv: '📺', lamp: '💡', plant: '🪴', vase: '🏺', guitar: '🎸', painting: '🖼️', radio: '📻', teapot: '🫖', fishbowl: '🐠', violin: '🎻', metro: '⏲️', cat: '🐱' };
    const one = it => { if (it.st === 5) return; const K = MVR_K[it.k], l = it.st === 4, a = P(it.x + it.ox + (l ? h.bx : 0), it.y + it.oy, it.z + it.oz + (l ? h.bz : 0)); x.save(); x.translate(a[0], a[1]); x.textAlign = 'center'; x.textBaseline = 'middle'; if (K.big) { x.rotate(it.a + (it.oa || 0)); x.fillStyle = C2[it.k]; x.strokeStyle = '#2a1b3d'; x.lineWidth = 2; box(-K.hl * s, -K.hw * s, K.hl * 2 * s, K.hw * 2 * s, 6); x.fill(); x.stroke(); x.rotate(-(it.a + (it.oa || 0))); x.fillStyle = '#2a1b3d'; x.font = `800 ${Math.round(s * 0.27)}px sans-serif`; x.fillText(it.k === 'gramps' ? '阿公💤' : K.n, 0, 0); } else { x.font = `${Math.round(s * 0.55)}px sans-serif`; x.fillStyle = '#2a1b3d'; x.fillText(EM[it.k] || '📦', 0, 0); } if (it.dm) { x.font = `${Math.round(s * 0.3)}px sans-serif`; x.fillText('💔', s * 0.25, -s * 0.2); } x.restore(); };
    for (const it of h.it) if (!it.by.length) one(it); for (const id of G.ids) { const q = mvrAt(h, id), p = h.p[id], a = P(q.x, q.y, q.z), it = mvrLift(h, id); if (p.hd) continue; if (chx2(x, id, a[0], a[1] + 0.2 * s, 1.15 * s, { wk: 2, anim: G.ph !== 'play' ? 'cheer' : p.st > 0 ? 'down' : it ? (p.mv > 0.3 ? 'carrywalk' : 'carry') : p.mv > 0.3 ? 'run' : 'idle', t: performance.now() / 1000, dir: Math.cos(q.a) < 0 ? -1 : 1, ring: pcolor(id) }) === false) { x.fillStyle = pcolor(id); x.beginPath(); x.arc(a[0], a[1] - 0.2 * s, 0.32 * s, 0, 7); x.fill(); } /* Worker 还没画好：先画他的颜色 */ } for (const it of h.it) if (it.by.length) one(it); return P;
  }
  function mvrOver(h, G, x, W, H, P, now) { // 盖在上面的字和圈（3D、平面都用）
    const L = h.L, T = L.truck, play = G.ph === 'play', my = h.inG && play ? mvrLift(h, me.id) : null, f = (n, w) => `${w || 800} ${n}px "Arial Rounded MT Bold","Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif`, txt = (s, X, Y, n, c) => { x.font = f(n, 900); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = n * 0.28; x.strokeStyle = '#2a1b3d'; x.strokeText(s, X, Y); x.fillStyle = c || '#fff'; x.fillText(s, X, Y); }, rr = (a, b, w, d, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, d, r) : x.rect(a, b, w, d); }, pill = (s, X, Y, n, bg, fg) => { x.font = f(n); const w = x.measureText(s).width + n * 1.1, hh = n * 1.75; x.fillStyle = bg; rr(X - w / 2, Y - hh / 2, w, hh, hh / 2); x.fill(); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, X, Y + 1); }, ring = (X, y, Z, r, c, w, fill) => { const a = P(X, y, Z); if (!a[2]) return; x.beginPath(); x.ellipse(a[0], a[1], r * P.k, r * P.k * P.el, 0, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
    if (h.N) mvnOver(h, G, x, W, H, P, now, { txt, pill, ring, f });
    if (mvrPour(h)) { x.fillStyle = 'rgba(40,60,120,.2)'; x.fillRect(0, 0, W, H); } if (!play) return; const pl = 0.5 + 0.5 * Math.sin(now / 180);
    // 可以抓的那个：亮圈；正在抬、还缺人的：空的那一头亮圈 + 「还差 1 个」
    if (h.inG && !my && h.near) { const o = h.it[h.near.i], K = o && MVR_K[o.k]; if (K && K.big) { const q = mvrSpot(o, h.near.h || 0, 0.2); ring(q.x, o.y + 0.02, q.z, 0.24 + pl * 0.05, '#ffd34a', 4, 'rgba(255,211,74,.35)'); } else if (K) ring(o.x, o.y + 0.02, o.z, K.r + 0.12 + pl * 0.05, '#ffd34a', 4); }
    h.it.forEach(it => { const K = MVR_K[it.k]; if (!K.big || !it.by.length || it.st > 2) return; const miss = K.need - it.by.length, a = P(it.x + it.ox, it.y + K.h + 0.75, it.z + it.oz); if (miss > 0) { if (a[2] && a[1] > -90 && a[0] > -30 && a[0] < W + 30) pill(it.by.includes(me.id) ? `很重，还差 ${miss} 个` : `来帮忙！还差 ${miss} 个`, clamp(a[0], 58, W - 58), Math.max(a[1], W > H ? 50 : 98), 12, 'rgba(255,143,90,.95)', '#2a1b3d'); if (h.inG && !my) { const used = it.by.map(id => h.cl[id].h); mvrHands(K).slice(0, 4).forEach((_, j) => { if (used.includes(j)) return; const q = mvrSpot(it, j, 0.25); ring(q.x, it.y + 0.02, q.z, 0.2 + pl * 0.07, '#ff8f5a', 4, 'rgba(255,143,90,.3)'); }); } } });
    if (my && !MVR_K[my.k].big && h.chg != null) { const q = mvrTossV(my, mvrPow(h)), me3 = h.me, v = [Math.cos(me3.a) * q[0] + me3.vx * 0.25, q[1], Math.sin(me3.a) * q[0] + me3.vz * 0.25]; let X = my.x, y = my.y + 0.2, Z = my.z, vy = v[1]; for (let i = 0; i < 40; i++) { const d = 0.045; X += v[0] * d; Z += v[2] * d; vy -= MVR.G * d; y += vy * d; const fl = mvrFloor(h, X, Z); if (y <= fl) { ring(X, fl + 0.02, Z, 0.34, '#fff', 3, 'rgba(255,255,255,.35)'); break; } const a = P(X, y, Z); if (i % 2 === 0 && a[2]) { x.fillStyle = '#fff'; x.strokeStyle = '#2a1b3d'; x.lineWidth = 1.5; x.beginPath(); x.arc(a[0], a[1], 4, 0, 7); x.fill(); x.stroke(); } } }
    // 抬大东西时：我正在往哪边推
    if (my && MVR_K[my.k].big && Math.hypot(h.in.x, h.in.z) > 0.2) { const q = mvrAt(h, me.id), a = P(q.x + h.in.x * 0.55, q.y + 0.03, q.z + h.in.z * 0.55), b = P(q.x + h.in.x * 1.05, q.y + 0.03, q.z + h.in.z * 1.05); x.save(); x.translate(b[0], b[1]); x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); x.fillStyle = '#ffd34a'; x.strokeStyle = '#2a1b3d'; x.lineWidth = 2; x.beginPath(); x.moveTo(11, 0); x.lineTo(-6, 10); x.lineTo(-2, 0); x.lineTo(-6, -10); x.closePath(); x.fill(); x.stroke(); x.restore(); }
    const bb = []; for (const id of G.ids) { const q = mvrAt(h, id), a = P(q.x, q.y + 2.3, q.z), s = h.say[id]; if (!a[2]) continue; if (id !== me.id && a[0] > 0 && a[0] < W && a[1] > 0 && a[1] < H) { x.globalAlpha = isBot(id) ? 0.75 : 1; txt(pname(id).slice(0, 6), a[0], a[1], 11); x.globalAlpha = 1; } if (s && s.until > now) { const X = clamp(a[0], a[0] < 0 || a[0] > W || a[1] < 40 ? 80 : 46, W - (a[0] < 0 || a[0] > W || a[1] < 40 ? 80 : 46)), top = W > H ? 118 : 150; let Y = clamp(a[1] - 24, top, H - (W > H ? 100 : 230)); for (let n = 0; n < 6 && bb.some(q => Math.abs(q[0] - X) < 92 && Math.abs(q[1] - Y) < 42); n++) Y += Y - 44 < top ? 44 * (n + 1) : -44; bb.push([X, Y]); const k = Math.min(1, (1700 - (s.until - now)) / 110); x.save(); x.translate(X, Y); x.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); x.font = f(17, 900); const ax = a[0] - X, ay = a[1] - Y, off = a[0] < 0 || a[0] > W || a[1] < top - 70 || a[1] > H, side = off && Math.abs(ax) > Math.abs(ay), dn = !off || ay > 0, say = off && id !== me.id ? pname(id).slice(0, 6) + '：' + s.s : s.s; if (off) x.font = f(14, 900); const w = x.measureText(say).width + 24; /* 人在画面外：写名字，尖角指向那个人 */ x.fillStyle = '#fffaf0'; x.strokeStyle = '#2a1b3d'; x.lineWidth = 3; rr(-w / 2, -17, w, 34, 14); x.fill(); x.stroke(); x.save(); if (side) { x.translate((ax > 0 ? 1 : -1) * (w / 2 - 17), 0); x.rotate(ax > 0 ? -Math.PI / 2 : Math.PI / 2); } else if (!dn) x.rotate(Math.PI); x.beginPath(); x.moveTo(-7, 16); x.lineTo(0, 27); x.lineTo(7, 16); x.fill(); x.stroke(); x.fillRect(-7, 12, 14, 5); x.restore(); x.fillStyle = '#3a2550'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(say, 0, 1); x.restore(); } }
    const TX = { bump: ['咚！', '#ffd34a'], crack: ['啪！', '#ff9a8c'], catch: ['接住！', '#8ff0a8'], slip: ['手滑！', '#9fdcff'], boing: ['弹！', '#ffb3d0'], wake: ['！！', '#ff7b6b'] }; for (const e of h.fx) { const t = TX[e.k]; if (!t || e.t > 0.7 || (e.k === 'bump' && e.a < 0.8)) continue; const a = P(e.x, e.y + 1.1 + e.t * 0.8, e.z); if (!a[2]) continue; x.globalAlpha = e.t > 0.45 ? (0.7 - e.t) / 0.25 : 1; txt(t[0], a[0], a[1], (e.k === 'bump' ? 18 : 21) * (e.t < 0.1 ? 0.6 + e.t * 7 : 1.3 - Math.min(0.3, (e.t - 0.1) * 2)), t[1]); x.globalAlpha = 1; }
    // 车在画面外：边上的箭头
    if (h.t > 0 && h.inG) { const q = T.P(2, 0), a = P(q[0] + h.bx, 0.6, q[1] + h.bz), bot = W > H ? H - 100 : H - 250, top = W > H ? 60 : 108; if (a[0] < 10 || a[0] > W - 10 || a[1] < top || a[1] > bot) { const Y = clamp(a[1], top + 14, bot), lo = W > H && Y > H - 150, X = clamp(a[0], lo ? 160 : 32, W - (lo ? 130 : 32)); /* 横屏：不要跑到摇杆和按钮下面 */ x.fillStyle = 'rgba(255,250,240,.95)'; x.strokeStyle = '#2a1b3d'; x.lineWidth = 3; x.beginPath(); x.arc(X, Y, 19, 0, 7); x.fill(); x.stroke(); x.save(); x.translate(X, Y); x.rotate(Math.atan2(a[1] - Y, a[0] - X)); x.fillStyle = '#ffcf4a'; x.beginPath(); x.moveTo(33, 0); x.lineTo(21, 9); x.lineTo(21, -9); x.closePath(); x.fill(); x.stroke(); x.restore(); x.font = f(19); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2a1b3d'; x.fillText(T.kind === 'boat' ? '⛵' : '🚚', X, Y + 1); } }
  }
