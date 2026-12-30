  // ═════════ 🍳 手忙脚乱（全部人合作）═════════
  // 每个人手机上有几个机关，还会收到一张单（例如「咖喱锅 调到 3」）。但那个机关多半在别人的手机上，所以要大声喊。
  // 做对 +1；超时或乱按（没人要的）= 全队扣一条命。通关模式：每关有时间限制，要在时间内做够数量，越后面越难念、越多种机关、越快。
  // 第 2 关开始每关有突发事件（第 6 关开始两次）：煤气 / 跳电 / 老鼠 / 鱼丸 / 油烟，全队一起做。做到 +❤️，做不到 -❤️。
  // 房主的手机当裁判：谁按了什么用广播告诉房主，房主对答案、发新单。画面：一关只画一次骨架，数字和灯自己换（cwPaint），手指拉到一半不会被换掉。
  // 改 g 的规则（cwOrder cwSetup cwHitG cwMissG cwBadG cwEvNew cwEvDone cwAway）不碰画面，test/crew_sim.js 拿去算过关率。
  const CW_SP = s => s.split('|').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; });
  const CW_NAMES = CW_SP('🫖 拉茶机|🍛 咖喱锅|🫓 Roti 铁板|🧊 冰块桶|🦖 Milo 恐龙|🥥 椰浆饭锅|🍢 沙爹炭火|🍳 煎蛋锅|🌀 吊扇|💰 收银机|🦟 蚊香|❄️ 冷气|📢 大喇叭|⚽ 电视球赛|🌶️ 辣椒酱|🍜 炒粿条锅|🍲 肉骨茶煲|🍖 叉烧炉|🫘 豆浆机|🧽 洗碗槽|💨 抽油烟机|💡 霓虹招牌|🛵 外卖铃|📻 收音机|🐠 鱼缸|🍗 炸鸡油锅|🥟 蒸笼|☕ 咖啡乌|🧋 奶茶摇摇杯|🍯 糖浆|🔥 煤气桶|📶 WiFi|📦 打包机|🥢 筷子桶|🪙 小费箱|🪰 灭蚊灯|🎤 卡拉 OK|🍧 刨冰机|♨️ 烧水壶|🍞 烤面包机|🔔 门铃|🪤 捕鼠器|🔋 发电机|🍵 老板的茶|🌴 椰子机|🎋 榨蔗机|🪑 塑胶椅|🧻 厕纸架|🕰️ 老板的钟|🩴 老板娘的拖鞋|🐈 店里的猫|🍌 香蕉堆|🎰 抽奖机|🧯 灭火筒|🪣 拖地水桶|🍤 炸虾篮|🥚 半生熟蛋|🍦 雪糕车|🧄 蒜头槌|🎂 蛋糕柜');
  // 难念的名字（第 3 关开始混进来）
  const CW_HARD = CW_SP('🦁 四十四只石狮子|💩 黑化肥发灰|🐟 红鲤鱼绿鲤鱼|🍇 吃葡萄不吐皮|🦚 粉红凤凰飞|🐄 牛郎恋刘娘|🪛 螺丝刀扭螺丝|🍝 炸酱面拌面酱|💂 八百标兵奔北坡|🚕 司机四十四|✈️ 灰飞机飞灰|🐂 六十六头牛|📜 石室诗士|🪵 扁担宽板凳长|🍶 九十九只酒|👵 刘奶奶买榴莲|🔟 十四是十四|🏀 蓝教练女教练|🦢 鹅过河河渡鹅|📯 喇嘛和哑巴|🧆 炖冻豆腐|🍚 施氏食狮|🧈 老六捞牛油|🐦 飞鸟飞鸟非飞鸟|🐑 羊扬长洋杨|🍋 柳林牛奶榴莲|🧱 墙上强抢羌枪|🎣 老鱼卤鱼卤老鱼');
  // 听错双胞胎（第 2 关开始）：两个一定同时出现，而且在不同人的手机上
  const CW_TWIN = [CW_SP('🧋 奶茶|🍮 奶盖'), CW_SP('🍚 炒饭|🍝 炒面'), CW_SP('🪑 四号桌|🍽️ 十号桌'), CW_SP('🔢 十四号桌|💯 四十号桌'), CW_SP('🥣 豆花|🌱 豆芽'), CW_SP('🧄 蒜头|🧮 算盘'), CW_SP('🍵 姜茶|🍶 酱茶'), CW_SP('🍟 薯条|🐭 鼠条'), CW_SP('🍗 鸡腿|🦵 机腿'), CW_SP('🧁 蛋糕|🥚 蛋羹'), CW_SP('🍋 柠檬茶|🍴 柠檬叉'), CW_SP('🍪 虾饼|🦐 虾饺'), CW_SP('🥘 糖水|🍲 汤水'), CW_SP('🥬 白菜|🥗 拌菜'), CW_SP('🍬 薄荷糖|🍺 薄荷汤'), CW_SP('🐥 小鸡|📱 小机'), CW_SP('🧅 洋葱|🐏 羊充'), CW_SP('🍶 白醋|🧂 白粗盐')];
  const CW_DIR = ['上', '右', '下', '左'], CW_DIRI = ['⬆', '➡', '⬇', '⬅'], CW_COL = ['红', '黄', '蓝', '绿'], CW_COLC = ['#e5483b', '#f2c230', '#2f7fe0', '#3cb562'], CW_KN = ['关', '小', '中', '大', '爆'], CW_PAD = [1, 4, 7, 9];
  const CW_TYPES1 = ['btn', 'sw', 'dial', 'dir'], CW_TYPES2 = ['color', 'slide', 'pull'], CW_TYPES3 = ['hold', 'tap3', 'knob'], CW_TYPES4 = ['stir', 'pad'];
  const CW_LIVES = 5, CW_STAGE_T = 60, CW_CAP = 8; // CW_CAP：有人断线，机关分过来以后一个人最多几个
  const CW_ONCE = { btn: 1, hold: 1, tap3: 1, pull: 1, stir: 1, duo: 1 }, cwOnce = t => !!CW_ONCE[t]; // 按了就算，没有「状态」
  const cwPick = a => a[Math.floor(Math.random() * a.length)];
  const cwPadT = v => String(v).split('').join('-');
  const cwText = (c, v) => ({
    btn: `${['拍一下', '按', '敲一下'][c.k % 3]}【${c.name}】`, sw: `${v ? '打开' : '关掉'}【${c.name}】`, dial: `【${c.name}】调到 ${v}`, slide: `把【${c.name}】拉到 ${v}`,
    dir: `把【${c.name}】转到「${CW_DIR[v]}」`, color: `把【${c.name}】换成${CW_COL[v]}色`, hold: `按住【${c.name}】不要放`, tap3: `连按【${c.name}】三下`,
    pull: `拉一下【${c.name}】的绳子`, knob: `【${c.name}】开到「${CW_KN[v]}」`, stir: `搅拌【${c.name}】三圈`, pad: `【${c.name}】打 ${cwPadT(v)}`, duo: `两个人一起按住【${c.name}】`,
  }[c.type]);
  // 同一件事，朋友会乱七八糟地讲（意思一样，不会骗人）
  const CW_SAY = {
    btn: ['快！拍【X】！', '【X】！给它一巴掌！', '谁有【X】？按下去啊！', '【X】【X】【X】！按！', '帮我戳一下【X】'],
    sw1: ['【X】怎么没开？打开！', '不要让【X】关着！', '开【X】！开！！', '【X】醒一醒，打开'], sw0: ['【X】吵死了，关掉！', '不要让【X】开着！', '电费很贵，关掉【X】', '关【X】！关！！'],
    dial: ['【X】要 V！是 V！', '【X】：V V V！', '谁碰了【X】？调回 V！'], slide: ['【X】拉去 V，不要多不要少', '【X】给我 V！', '【X】推到 V 就好'],
    dir: ['【X】往「V」！「V」啦！', '【X】歪了，转去「V」', '【X】指着「V」就对了'], color: ['【X】要V色，不是别的色！', '【X】涂成V色！快！', '老板讲【X】一定要V色'],
    hold: ['【X】要跑掉了，按住它！', '抱紧【X】不要放手！', '压住【X】！压住！'], tap3: ['【X】：啪！啪！啪！', '【X】打三下，刚刚好三下', '敲敲敲【X】'],
    pull: ['【X】！拉下来！用力！', '扯【X】的绳子！', '【X】的绳子谁在顾？拉！'], knob: ['【X】火要「V」！', '【X】扭去「V」！', '【X】不是「V」会死人的！'],
    stir: ['【X】要黏锅了，转圈圈！', '【X】搅！搅！搅！', '快转【X】，转到头晕'], pad: ['【X】密码 V！', '【X】：V，再讲一次，V！', '帮我在【X】按 V'],
    duo: ['【X】太重了！两个人一起按住！', '【X】要两只手：你和我一起！', '找伴！一起按住【X】！'],
  };
  // 要想一下的讲法（第 3 关开始）
  const CW_RID = { dial: { 1: ['太阳有几个，就调几', '你有几个鼻子，就调几'], 2: ['你有几只耳朵，就调几', '一双筷子有几枝，就调几'], 3: ['红绿灯有几个颜色，就调几', '三角形有几个角，就调几'] }, slide: { 0: ['光头有几根头发，就拉到几', '鱼有几只脚，就拉到几'], 1: ['一只手有几个拇指，就拉到几'], 2: ['脚踏车有几个轮，就拉到几'], 3: ['三轮车有几个轮，就拉到几'], 4: ['猫有几只脚，就拉到几', '一张桌子几只脚，就拉到几'] }, color: { 0: ['番茄的颜色', '关公的脸的颜色'], 1: ['香蕉的颜色', '柠檬的颜色'], 2: ['大海的颜色', '晴天的颜色'], 3: ['青蛙的颜色', '西瓜皮的颜色'] }, dir: { 0: ['天花板那边', '头顶那边'], 2: ['地板那边', '脚底那边'], 3: ['「右」的对面'], 1: ['「左」的对面'] } };
  // 单子上面那一行：平常是厨房的吵闹声；🎭 的是「要这样喊」
  const CW_SH = ['客人在拍桌子了', '老板站在你后面', '三号桌要走人了', '锅子冒烟了', '这张单等了半小时', '阿姨在骂了', '美食博主在拍片', '隔壁桌的小孩在哭', '老板娘看着你', '外卖员在按喇叭', '卫生局来了', '有人投诉了', '丈母娘坐第一桌', '不要发呆', '你在滑手机吗', '厨师辞职了'];
  const CW_ACT = ['捏着鼻子喊', '用唱的喊', '学机器人讲', '装成阿嬷喊', '学新闻主播念', '一边笑一边喊', '很温柔地讲', '用最帅的声音喊', '学小孩撒娇', '像在吵架一样喊', '学导航的声音讲', '讲两次，第二次加倍大声'];
  // 每关一个小任务（做到多一颗星）。w1 乱按几次 · m1 超时几次 · skb 最长连对 · ho 谁帮过忙
  const CW_MS = [['没有人乱按', g => !g.w1], ['没有一张单超时', g => !g.m1], ['剩 10 秒以上过关', g => (g.left || 0) >= 10], ['突发事件全部做到', g => g.evOk > 0 && !g.evBad], ['连对 8 个不断', g => g.skb >= 8], ['每个人都有帮到忙', g => cwHere(g).every(id => (g.ho || {})[id])]];
  // 菜单收集：过第几关就收到第几道；三颗星 = 金色的
  const CW_DISH = CW_SP('🍳 太阳蛋|🍜 炒粿条|🫓 飞天煎饼|🍢 沙爹一把|🍛 咖喱鱼头|🍧 彩虹刨冰|🥟 一口一个虾饺|🍲 老板的肉骨茶|🦞 龙虾（假的）|🍗 整只飞鸡|🍣 会动的寿司|🎂 三层生日蛋糕|🐉 龙须糖龙|🌋 火山汤|🌌 银河奶茶|👑 米其林十二星');
  const CW_EGG = [['red', '🔴', '不要按的红按钮'], ['gold', '🧧', '财神爷点的单'], ['ten', '🔥', '连对 10 个'], ['last', '⏱️', '最后一秒才做到'], ['ball', '🍡', '鱼丸一次就刚刚好'], ['cat', '🐱', '把店里的猫摸到舒服']];
  // 突发事件。d = 几秒，oil 的时候单子照样来，其他的先停单、停钟
  const CWE = { gas: { i: '💨', n: '煤气漏了！', s: '全部人一起按住。叫你放才可以放', d: 24 }, fuse: { i: '⚡', n: '跳电了！', s: '看得到顺序的人喊，有开关的人按', d: 32 }, rat: { i: '🐀', n: '有老鼠！', s: '跑到谁的手机，就喊谁打它', d: 24 }, ball: { i: '🍡', n: 'VIP 要鱼丸！', s: '只有一个人看得到数目，叫大家停', d: 30 }, oil: { i: '🛢️', n: '油喷到脸了！', s: '快把屏幕擦干净，单子还在来', d: 16 } };
  const CW_FN = ['鸡', '机', '鱼', '雨', '羊', '象'], CW_FI = ['🐔', '✈️', '🐟', '🌧️', '🐑', '🐘'], CW_IN = 2300; // 开关的图；CW_IN = 突发事件的大字放几毫秒
  const cwHere = g => { const a = g.humans.filter(id => !coGone(g, id)); return a.length ? a : g.humans; };
  const cwKey = v => CW_COL[Math.floor(v / 10)] + '色' + CW_FN[v % 10];

  const cwOff = (g, c) => { const x = g.ctl[c]; return !x || !!x.off || !!(x.p && g.ctl[x.p] && g.ctl[x.p].off); }; // 收起来的（没有人看得到），两个人按的那种要两边都在
  function cwOrder(g, id) { // 给一个人发新单：随便挑一个机关，要它变成跟现在不一样的样子
    const busy = new Set(Object.values(g.ord).filter(Boolean).flatMap(o => [o.cid, (g.ctl[o.cid] || {}).p])), all = Object.keys(g.ctl).filter(c => !busy.has(c) && !cwOff(g, c));
    const other = all.filter(c => g.ctl[c].own !== id), pool = other.length && Math.random() < 0.85 ? other : all; // 多半是别人手机上的机关
    const cid = cwPick(pool), c = g.ctl[cid]; if (!c) return;
    const cur = g.vals[cid], not = L => cwPick(L.filter(v => v !== cur)), n4 = [0, 1, 2, 3], n5 = [0, 1, 2, 3, 4];
    const val = cwOnce(c.type) ? 1 : c.type === 'sw' ? (cur ? 0 : 1) : c.type === 'dial' ? not([1, 2, 3]) : c.type === 'pad' ? not([0, 1, 2, 3, 4, 5].map(() => +(cwPick(CW_PAD) + '' + cwPick(CW_PAD) + cwPick(CW_PAD)))) || 147 : not(c.type === 'slide' || c.type === 'knob' ? n5 : n4);
    g.seq = (g.seq || 0) + 1; const s = cwLv(g), o = { n: g.seq, cid, val, tx: cwText(c, val), dur: Math.round(cwDur(g) * (c.type === 'duo' ? 1.35 : c.type === 'pad' || c.type === 'stir' ? 1.12 : 1) * 10) / 10 };
    const rid = s >= 3 && Math.random() < 0.24 && CW_RID[c.type] && CW_RID[c.type][val];
    if (rid) o.tx = c.type === 'color' ? `把【${c.name}】换成「${cwPick(rid)}」` : c.type === 'dir' ? `把【${c.name}】转到「${cwPick(rid).replace(/[「」]/g, '')}」` : `【${c.name}】：${cwPick(rid)}`;
    else if (Math.random() < (s === 1 ? 0.25 : 0.6)) { const L = CW_SAY[c.type === 'sw' ? 'sw' + val : c.type], v = c.type === 'dir' ? CW_DIR[val] : c.type === 'color' ? CW_COL[val] : c.type === 'knob' ? CW_KN[val] : c.type === 'pad' ? cwPadT(val) : val; o.tx = cwPick(L).replace(/【X】/g, '\u0001').replace(/V/g, v).replace(/\u0001/g, '【' + c.name + '】'); }
    if (s >= 2 && Math.random() < 0.2) { o.sh = cwPick(CW_ACT); o.a = 1; } else o.sh = cwPick(CW_SH);
    if (s >= 2 && Math.random() < 0.07) o.g = 1; // 财神爷点的：做到 +❤️
    g.ord[id] = o;
  }
  const cwLv = g => (g.mode === 'stage' ? g.stage : 3 + Math.floor((g.lvl || 0) / 2)); // 自由模式：慢慢变难
  const cwDur = g => { const n = cwHere(g).length; return g.mode === 'stage' ? Math.max(6, 15.5 - (g.stage - 1) * 0.95 + Math.min(3, (n - 2) * 0.45)) : Math.max(6, 14 - g.lvl * 0.8 + Math.min(3, (n - 2) * 0.45)); };
  const cwPer = g => (g.mode === 'stage' ? Math.min(6, 3 + g.stage) : 6);
  const cwNeed = (s, n = 4) => Math.round((7 + s * 1.5) * (1 + Math.min(10, Math.max(0, n - 2)) * 0.33)); // 人多单子也多
  function cwSetup(g) { // 发机关：越后面每人越多机关、越多种、越难念。同一关里名字不会重复（以前绕口令会有两个一样的，按错那个就扣命）
    const st = g.mode === 'stage', s = st ? g.stage : 4, per = cwPer(g), who = g.ids.filter(id => !coGone(g, id)), on = who.length ? who : g.ids, n = on.length;
    const types = [...CW_TYPES1, ...(s >= 2 ? CW_TYPES2 : []), ...(s >= 3 ? CW_TYPES3 : []), ...(s >= 4 ? CW_TYPES4 : [])], K = n * per;
    const tw = n > 1 ? shuffle(CW_TWIN).slice(0, s < 2 ? 0 : Math.min(CW_TWIN.length, Math.ceil((s - 1) * 0.7 * Math.max(1, n / 3)), Math.floor(K / 4))) : [], left = Math.max(0, K - tw.length * 2), hn = s < 3 ? 0 : Math.min(CW_HARD.length, Math.round(left * Math.min(0.6, 0.15 + (s - 3) * 0.1)));
    const nm = [...tw.flat(), ...shuffle([...shuffle(CW_HARD).slice(0, hn), ...shuffle(CW_NAMES).slice(0, Math.max(0, left - hn))])]; { const used = new Set(nm.map(x => x[1])); for (const x of [...CW_NAMES, ...CW_HARD, ...CW_TWIN.flat()]) if (nm.length < K && !used.has(x[1])) { used.add(x[1]); nm.push(x); } }
    const ctl = {}, panel = {}, vals = {}, ts = {}; g.ids.forEach(id => { panel[id] = []; ts[id] = shuffle(types); }); let k = 0; g.cn = g.cn || 0;
    for (let j = 0; j < per; j++) for (const id of on) { const x = nm[k % nm.length], type = ts[id][j % types.length], cid = 'c' + g.cn++; ctl[cid] = { own: id, name: x[1], e: x[0], type, k }; vals[cid] = type === 'dial' ? 1 : 0; panel[id].push(cid); k++; } // 编号一直往上：上一关的不会算到这一关
    if (s >= 4 && n > 1) { const w = shuffle(on); for (let i = 0; i + 1 < w.length && i < (n > 5 ? 4 : 2); i += 2) { const a = panel[w[i]][per - 1], b = panel[w[i + 1]][per - 1]; ctl[a].type = ctl[b].type = 'duo'; ctl[b].name = ctl[a].name; ctl[b].e = ctl[a].e; ctl[a].p = b; ctl[b].p = a; vals[a] = vals[b] = 0; } } // 两个人一起按的：两部手机各一颗，同一个名字
    g.ids.forEach(id => { panel[id] = shuffle(panel[id]); });
    const need = st ? cwNeed(g.stage, cwHere(g).length + g.ids.filter(isBot).length * 0.5) : 0, H = cwHere(g);
    Object.assign(g, { ctl, panel, vals, ord: {}, got: 0, lvl: 0, need, st0: rNow() + 1500, tl: st ? CW_STAGE_T : 0, ev: null, evr: null, evAt: !st ? [8] : s < 2 ? [] : s < 6 ? [Math.round(need * 0.45)] : [Math.round(need * 0.3), Math.round(need * 0.68)], evOk: 0, evBad: 0, w1: 0, m1: 0, sk: 0, skb: 0, ho: {}, left: 0, star: null, mv: null, red: s >= 3 && H.length > 1 ? cwPick(H) : null, redN: null });
    const ms = CW_MS.map((x, i) => i).filter(i => i !== g.ms && !(i === 3 && !g.evAt.length)); g.ms = st ? cwPick(ms) : null;
    H.forEach(id => cwOrder(g, id));
  }
  // ── 改分数的三种：做对、超时、乱按
  function cwHitG(g, id, by, part) { // part = 用了几成时间
    const o = g.ord[id]; if (!o) return; const c = g.ctl[o.cid] || {}; g.score += 1; g.got = (g.got || 0) + 1; g.okBy = g.okBy || {}; g.sh = g.sh || {}; g.ho = g.ho || {};
    const w = [by]; if (c.type === 'duo' && g.ctl[c.p] && g.ctl[c.p].own !== by) w.push(g.ctl[c.p].own); for (const p of w) if (!isBot(p)) { g.okBy[p] = (g.okBy[p] || 0) + 1; g.ho[p] = 1; } g.sh[id] = (g.sh[id] || 0) + 1;
    g.sk = (g.sk || 0) + 1; g.skb = Math.max(g.skb || 0, g.sk); if (g.sk >= 10) cwEgg(g, 'ten'); if (part > 0.9) cwEgg(g, 'last'); if (o.g) { cwEgg(g, 'gold'); if (g.lives < CW_LIVES) g.lives += 1; }
    g.last = { tx: cwText(c, o.val), by, for: id, ok: true, n: o.n, ...(o.g ? { g: 1 } : {}) }; if (g.got % Math.max(4, g.humans.length * 2) === 0) g.lvl += 1; delete g.ord[id]; cwOrder(g, id);
  }
  function cwMissG(g, id) { const o = g.ord[id]; if (!o) return; const c = g.ctl[o.cid] || {}; g.last = { tx: cwText(c, o.val), for: id, own: c.own, ok: false, n: o.n }; g.sk = 0; g.m1 = (g.m1 || 0) + 1; if (c.own && !isBot(c.own)) { g.deaf = g.deaf || {}; g.deaf[c.own] = (g.deaf[c.own] || 0) + 1; } g.lives -= 1; delete g.ord[id]; if (g.lives > 0) cwOrder(g, id); }
  function cwBadG(g, by, cid, val) { g.err = g.err || {}; g.err[by] = (g.err[by] || 0) + 1; g.sk = 0; g.w1 = (g.w1 || 0) + 1; g.oops = { by, tx: cwText(g.ctl[cid], val), n: (g.oops ? g.oops.n : 0) + 1 }; g.lives -= 1; }
  function cwEgg(g, k) { g.egg = g.egg || {}; if (!g.egg[k]) g.egg[k] = (g.seq || 0) + 1; }
  // ── 突发事件：开始、结束（改 g）
  function cwEvNew(g, k) {
    if (!k) { if (!g.evq || !g.evq.length) g.evq = shuffle(Object.keys(CWE)); k = g.evq.shift(); } const H = shuffle(cwHere(g)), s = cwLv(g), e = { k, n: (g.evn = (g.evn || 0) + 1), at: rNow() + CW_IN, d: CWE[k].d };
    if (k === 'fuse') { e.r = H.slice(0, H.length > 3 ? 2 : 1); const P = H.length > 1 ? H.filter(id => !e.r.includes(id)) : H, all = shuffle(CW_COL.flatMap((c, i) => CW_FN.map((f, j) => i * 10 + j))), per = P.length > 6 ? 2 : P.length > 2 ? 3 : 4; e.t = []; for (let j = 0; j < per; j++) for (const id of P) if (all.length) e.t.push([id, all.pop()]); e.q = shuffle(e.t.map(x => x[1])).slice(0, clamp(3 + Math.floor(s / 2), 4, 6)); }
    if (k === 'rat') e.need = 5 + Math.min(5, Math.ceil(H.length / 2) + Math.floor(s / 3)); if (k === 'ball') { e.eye = H[0]; e.T = 7 + Math.min(16, H.length * 2) + Math.floor(Math.random() * 5); }
    g.ev = e; g.evP = rNow(); if (k !== 'oil') g.ord = {}; else for (const id in g.ord) if (g.ord[id]) g.ord[id].dur += 6;
  }
  function cwEvDone(g, ok) {
    const e = g.ev; if (!e) return; g.ev = null; let r = ''; if (e.k !== 'oil') g.st0 += rNow() - g.evP;
    if (ok) { g.evOk = (g.evOk || 0) + 1; if (g.lives < CW_LIVES) { g.lives += 1; r = 'l'; } else { g.got += 2; g.score += 2; r = 'g'; } } else { g.evBad = (g.evBad || 0) + 1; if (e.k !== 'oil') { g.lives -= 1; r = 'x'; } }
    g.evr = { k: e.k, ok: ok ? 1 : 0, n: e.n, r }; if (g.lives > 0) for (const id of cwHere(g)) if (!g.ord[id]) cwOrder(g, id);
  }
  // 有人断线 / 回来：他的机关分给在的人（最多 CW_CAP 个，放不下的先收起来，不会有单子要它）；他回来就拿回去
  function cwAway(g, gone, here, was) {
    const put = (c, id) => { const o = g.ctl[c].own; if (g.panel[o]) g.panel[o] = g.panel[o].filter(x => x !== c); g.ctl[c].own = id; (g.panel[id] = g.panel[id] || []).push(c); }, low = () => here.slice().sort((a, b) => (g.panel[a] || []).length - (g.panel[b] || []).length)[0], ch = [];
    for (const c in g.ctl) { const x = g.ctl[c]; if (x.h && !gone(x.h)) { put(c, x.h); ch.push(x.h); delete x.h; delete x.off; } }
    for (const c in g.ctl) { const x = g.ctl[c]; if (!gone(x.own)) continue; const t = low(); if (!x.h) x.h = x.own; if (t && g.panel[t].length < CW_CAP) { ch.push(x.h); put(c, t); delete x.off; } else x.off = 1; }
    for (const id of here) if (was(id)) while ((g.panel[id] || []).length < 3) { const t = here.slice().sort((a, b) => g.panel[b].length - g.panel[a].length)[0]; if (g.panel[t].length <= 3) break; put(g.panel[t][g.panel[t].length - 1], id); } // 这一关开始的时候他不在，手上是空的：从最多的人那里拿几个
    const L = g.humans.filter(id => gone(id) && !was(id)), B = here.filter(was); g.mv = { n: (g.mv ? g.mv.n : 0) + 1, off: L, on: B };
    for (const id of g.humans) { const o = g.ord[id]; if (gone(id) || (o && cwOff(g, o.cid))) delete g.ord[id]; else if (o && L.length) o.dur += 4; }
    const e = g.ev; if (e && e.k === 'fuse') { let r = e.r.filter(id => !gone(id)); if (!r.length) r = [here[0]]; e.r = r; const P = here.length > r.length ? here.filter(id => !r.includes(id)) : here; let i = 0; for (const t of e.t) if (gone(t[0])) t[0] = P[i++ % P.length]; } if (e && e.k === 'ball' && gone(e.eye)) e.eye = here[0]; if (g.red && gone(g.red)) g.red = here[0];
    if (!e || e.k === 'oil') for (const id of here) if (!g.ord[id]) cwOrder(g, id);
  }

  // ── 联机：我按了 → 房主对答案
  let cw = null;
  function cwStop() { if (cw) { clearInterval(cw.iv); cw = null; } }
  const cwRun = () => S && S.phase === 'play' && S.game === 'crew' && S.g && S.g.ph === 'run' ? S.g : null;
  function cwAct(cid, val) { // 我按了我的机关
    if (!cw) return; if (!cwOnce(S.g.ctl[cid].type)) { cw.my[cid] = val; cw.myAt[cid] = performance.now(); } sfx.tap(); fx.vib(15);
    if (role === 'host') { cwHost(cid, val, me.id); return; }
    const m = { t: 'cw', c: cid, v: val, by: me.id, n: ++cw.an }; bcast(m);
    if (S.g.ak) cw.pend.push({ m, at: performance.now(), k: 0 }); // 房主是新版（会回「收到」）才补发
  }
  const cwWait = () => Math.max(900, netGap() * 2.2 + 400); // 一来一回最久要多久（人多的时候消息是排队打包发的）
  function cwResend(now) { // 没收到「收到」：再发，最多 2 次
    for (const p of cw.pend) if (now - p.at > cwWait()) { p.at = now; p.k++; p.m.r = p.k; bcast(p.m); }
    cw.pend = cw.pend.filter(p => p.k < 2 || now - p.at < cwWait());
  }
  function cwEnd(st, g) { // 命没了 / 做够了：每次改完分数都看一下
    if (g.ph !== 'run') return; if (g.lives <= 0) return cwOver(st, g, 'life'); if (g.mode === 'stage' && g.got >= g.need && !(g.ev && g.ev.k !== 'oil')) cwClear(st, g);
  }
  const cwDex = st => (st.crewDex = st.crewDex || { d: {}, e: {} });
  function cwSaveEgg(st, g) { const D = cwDex(st); for (const k in g.egg || {}) if (!D.e[k]) { D.e[k] = 1; g.eggNew = [...(g.eggNew || []), k]; } }
  function cwClear(st, g) {
    g.ph = 'clear'; g.ord = {}; g.ev = null; g.left = Math.max(0, Math.round(g.tl - (rNow() - g.st0) / 1000)); st.crewBest = Math.max(st.crewBest || 0, g.stage);
    const ms = g.ms != null && !!CW_MS[g.ms][1](g), n = 1 + (g.lives >= 4 ? 1 : 0) + (ms ? 1 : 0), D = cwDex(st), k = Math.min(g.stage, CW_DISH.length); g.star = { n, ms: ms ? 1 : 0, nw: !D.d[k] ? 1 : D.d[k] < 3 && n === 3 ? 2 : 0 }; D.d[k] = Math.max(D.d[k] || 0, n); g.stars = (g.stars || 0) + n; cwSaveEgg(st, g);
    if (g.ids.length > 1) awardTeam(st, g.ids, 1);
  }
  function cwOver(st, g, why) {
    g.ph = 'over'; g.why = why; g.ord = {}; g.ev = null; cwSaveEgg(st, g);
    st.crewBest = Math.max(st.crewBest || 0, g.mode === 'stage' ? g.stage - 1 : 0);
    if (!g.aw && g.ids.length > 1 && (g.mode === 'stage' ? g.stage > 1 : g.score >= 8)) { g.aw = 1; awardTeam(st, g.ids, g.mode === 'stage' ? Math.min(3, g.stage - 1) : g.score >= 30 ? 3 : g.score >= 16 ? 2 : 1); }
  }
  const cwPart = (s, id) => { const o = s.ord[id], q = cw.seen[id]; return o && q && q.n === o.n ? (performance.now() - q.at) / (o.dur * 1000) : 0; };
  function cwHost(cid, val, by, late) { // 裁判：有人按了机关（late = 这一条是补发的）
    const s = cwRun(); if (!cw || !s || !s.ctl[cid] || (s.ev && s.ev.k !== 'oil')) return; // 突发事件的时候没有单子，按到也不算乱按
    if (!cwOnce(s.ctl[cid].type)) cw.vals[cid] = val;
    const hit = Object.entries(s.ord).filter(([, o]) => o && (o.cid === cid || (s.ctl[cid].type === 'duo' && s.ctl[cid].p === o.cid)) && o.val === val && !cw.doneN.has(o.n)), vals = g => { for (const c in cw.vals) if (c in g.vals) g.vals[c] = cw.vals[c]; };
    if (!hit.length) { // 乱按：没有人要这个 → 全队扣一条命，记在犯错榜（同一个人 1.2 秒内只扣一次，免得手滑连按）
      if (isBot(by) || coGone(s, by) || s.ctl[cid].type === 'duo') return;
      const now = rNow(); if (late /* 补发的到的时候单子已经换了：不是他乱按，不扣命 */ || now - (cw.errAt[by] || 0) < 1200 || now - (cw.evEnd || 0) < 900 /* 突发事件刚完，手还按着 */) { save(st => { if (st.g.ph !== 'run') return false; vals(st.g); }); return; }
      cw.errAt[by] = now; save(st => { const g = st.g; if (g.ph !== 'run' || !g.ctl[cid]) return false; vals(g); cwBadG(g, by, cid, val); cwEnd(st, g); });
      return;
    }
    hit.forEach(([, o]) => cw.doneN.add(o.n)); const pt = Object.fromEntries(hit.map(([id]) => [id, cwPart(s, id)]));
    saveSure(st => { const g = st.g; if (g.ph !== 'run') return false; let ok = false; vals(g); for (const [id, o] of hit) if (g.ord[id] && g.ord[id].n === o.n) { ok = true; cwHitG(g, id, by, pt[id]); } if (ok) cwEnd(st, g); return ok ? undefined : false; }, () => role === 'host'); /* 断网就再试：doneN 记了就不会再叫第二次，没存到的话这张单会永远卡着 */
  }
  function cwHold(cid, on) { if (role === 'host') cwHeld(cid, on); else bcast({ t: 'cwh', c: cid, o: on ? 1 : 0, by: me.id }); } // 两个人一起按的那种：按着的时候一直讲
  function cwHeld(cid, on) { if (cw) cw.hold[cid] = on ? performance.now() : 0; }
  // 突发事件：我做了什么（a：h 按住 / 放开 · k 开关 · r 打老鼠 · b 丢鱼丸 · s 出菜 · o 擦干净了）
  function cwDo(a, v) { const g = cwRun(); if (!g || !g.ev || rNow() < g.ev.at) return; const m = { t: 'cwe', n: g.ev.n, a, v, by: me.id }; if (role === 'host') cwDid(m); else bcast(m); }
  function cwE(e) { if (!cw.E || cw.E.n !== e.n) cw.E = { n: e.n, h: {}, dn: {}, p: 0, f: 0, i: 0, b: 0, c: 0, w: 0, sp: 0, hits: 0, j: 0, id: null, at: 0 }; return cw.E; }
  function cwDid(m) {
    const g = cwRun(), e = g && g.ev; if (!cw || !e || m.n !== e.n || role !== 'host' || rNow() < e.at || !g.humans.includes(m.by)) return; const E = cwE(e), now = performance.now(), v = m.v; if (E.fin) return;
    if (m.a === 'h') { E.h[m.by] = v ? now : 0; if (!v && !E.f && E.p > 0.25) { E.p = 0; E.who = m.by; E.b++; } }
    if (m.a === 'k' && e.k === 'fuse' && e.t.some(t => t[0] === m.by && t[1] === v)) { if (e.q[E.i] === v) { E.i++; E.g = [m.by, v]; if (E.i >= e.q.length) E.ok = 1; } else if (now - (E.bt || 0) > 500) { E.bt = now; E.b++; E.who = m.by; E.i = Math.max(0, E.i - 1); } }
    if (m.a === 'r' && e.k === 'rat' && v === E.j && E.id === m.by) { E.hits++; E.who = m.by; if (E.hits >= e.need) E.ok = 1; else cwHop(g, E, now); }
    if (m.a === 'b' && e.k === 'ball' && now > E.w) { E.c++; if (E.c > e.T) { E.sp++; E.w = now + 1500; E.who = m.by; } }
    if (m.a === 's' && e.k === 'ball' && m.by === e.eye && now > E.w) { if (E.c === e.T) { E.ok = 1; if (!E.sp && !E.b) E.egg = 1; } else { E.b++; E.w = now + 900; } }
    if (m.a === 'o') E.dn[m.by] = 1; cwEvOut(e, E, now, 1);
  }
  function cwHop(g, E, now) { const H = cwHere(g), L = H.filter(id => id !== E.id); E.id = cwPick(L.length ? L : H); E.j++; E.at = now; }
  function cwEvOut(e, E, now, hot) { // 讲给大家听：现在做到哪里（不存房间，掉一条下一条就补上）
    if (now - (E.o || 0) < (hot ? 90 : 450)) return; E.o = now; const v = { n: e.n, p: Math.round(E.p * 100) / 100, f: E.f, h: Object.keys(E.h).filter(id => now - E.h[id] < 1000), i: E.i, b: E.b, c: E.c, sp: E.sp, w: E.w > now ? 1 : 0, hits: E.hits, j: E.j, id: E.id, who: E.who || null, dn: Object.keys(E.dn) }; cw.v = v; bcast({ t: 'cwv', v }); cwEvPaint();
  }
  function cwEvTick(s, now, dt) { // 房主：突发事件走到哪里
    const e = s.ev, E = cwE(e), t = (rNow() - e.at) / 1000, H = cwHere(s); if (t < 0) return; let hot = 0;
    if (!E.ok) {
      if (e.k === 'gas') { const on = H.filter(id => now - (E.h[id] || -1e9) < 1000); if (!E.f) { if (on.length === H.length) { E.p += dt / 2.6; hot = 1; if (E.p >= 1) { E.f = 1; E.ft = now; } } else if (E.p > 0) { E.p = Math.max(0, E.p - dt); hot = 1; } } else if (!on.length) E.ok = 1; else if (now - E.ft > 2600) { E.f = 0; E.p = 0; E.b++; E.who = on[0]; } }
      if (e.k === 'rat' && (!E.id || coGone(s, E.id) || now - E.at > 2600)) { cwHop(s, E, now); hot = 1; }
      if (e.k === 'ball' && E.w && now > E.w) { E.w = 0; if (E.c > e.T) E.c = 0; hot = 1; }
      if (e.k === 'oil' && H.every(id => E.dn[id])) E.ok = 1;
    }
    cwEvOut(e, E, now, hot || E.ok);
    if ((E.ok || t > e.d) && now - (E.fin || -1e9) > 2500) { E.fin = now; const ok = !!E.ok, eg = E.egg; save(st => { const g = st.g; if (g.ph !== 'run' || !g.ev || g.ev.n !== e.n) return false; if (eg) cwEgg(g, 'ball'); cwEvDone(g, ok); cwEnd(st, g); }); }
  }
  function cwTick() {
    const s = S && S.phase === 'play' && S.game === 'crew' && S.g; if (!cw || !s) return; const now = performance.now(), dt = Math.min(0.3, (now - (cw.tk || now)) / 1000); cw.tk = now;
    if (cw.pend.length) { if (s.ph === 'run') cwResend(now); else cw.pend = []; }
    if (s.ph === 'run') { if (!cw.up && now - cw.born > 400 && $('#cwLv')) { cw.up = cw.html; cw.pc = {}; } for (const c in cw.hd) if (now - cw.hd[c] > 300) { cw.hd[c] = now; cwHold(c, 1); } if (cw.gas && now - cw.gas > 350) { cw.gas = now; cwDo('h', 1); } const O = cw.oil; if (O && O.ok && s.ev && s.ev.n === O.n && !(cw.v && cw.v.n === O.n && cw.v.dn.includes(me.id)) && now - (O.at || 0) > 900) { O.at = now; cwDo('o', 1); } /* 擦干净了但房主没收到：再讲 */ cwPaint(); }
    if (role !== 'host' || s.ph !== 'run') return;
    if (s.ev) { cwEvTick(s, now, dt); if (s.ev.k !== 'oil') { cw.evEnd = rNow(); return; } }
    if (s.mode === 'stage' && rNow() - s.st0 > s.tl * 1000 && now - (cw.timeUp || -1e9) > 2500) { cw.timeUp = now; save(st => { const g = st.g; if (g.ph !== 'run' || g.st0 !== s.st0) return false; cwOver(st, g, 'time'); }); return; }
    if (!s.ev && s.evAt && s.evAt.length && s.got >= s.evAt[0] && now - (cw.evT || -1e9) > 2500) { cw.evT = now; save(st => { const g = st.g; if (g.ph !== 'run' || g.ev || !g.evAt.length || g.got < g.evAt[0]) return false; const a = g.evAt.shift(); if (g.mode !== 'stage') g.evAt = [a + 10 + g.humans.length * 2]; cwEvNew(g); }); return; }
    for (const id of s.humans) { // 计时；超时扣命。电脑的机关由房主帮忙按
      const od = s.ord[id]; if (!od) continue;
      if (!cw.seen[id] || cw.seen[id].n !== od.n) cw.seen[id] = { n: od.n, at: now, bot: 1800 + Math.random() * 2600 };
      const el = now - cw.seen[id].at, c = s.ctl[od.cid]; if (!c) continue; const auto = o => (isBot(o) || coGone(s, o)) && el > cw.seen[id].bot, held = x => auto(s.ctl[x].own) || now - (cw.hold[x] || -1e9) < 1000;
      if (c.type === 'duo' ? held(od.cid) && held(c.p) : auto(c.own)) { if (!cw.doneN.has(od.n)) cwHost(od.cid, od.val, c.own); continue; } // 机关在电脑 / 不在的人那边：房主帮按
      if (el > od.dur * 1000 + 400 && !cw.doneN.has(od.n)) { cw.doneN.add(od.n); saveSure(st => { const g = st.g; if (g.ph !== 'run' || !g.ord[id] || g.ord[id].n !== od.n) return false; for (const x in cw.vals) if (x in g.vals) g.vals[x] = cw.vals[x]; cwMissG(g, id); cwEnd(st, g); }, () => role === 'host'); }
    }
  }
  function cwSecret(k) { if (role === 'host') cwSecIn(k, me.id); else bcast({ t: 'cwx', k, by: me.id }); } // 🤫 小彩蛋
  function cwSecIn(k, by) {
    if (!cwRun()) return; save(st => { const g = st.g; if (g.ph !== 'run') return false; if (k === 'red') { if (g.red !== by || g.redN) return false; g.redN = { by, n: (g.seq || 0) + 1 }; cwEgg(g, 'red'); } else if (k === 'cat') { if (g.catN) return false; g.catN = { by }; cwEgg(g, 'cat'); if (g.lives < CW_LIVES) g.lives += 1; } else return false; });
  }

  // ── 画面：骨架（cwHTML）只在换关、换机关、突发事件的时候重画；灯、数字、单子由 cwPaint 换
  const CW_SVG = {
    pot: '<svg viewBox="0 0 100 100"><defs><radialGradient id="cwPo" cx=".4" cy=".35"><stop offset="0" stop-color="#ffcf7a"/><stop offset=".6" stop-color="#e8862e"/><stop offset="1" stop-color="#a94a12"/></radialGradient><linearGradient id="cwPr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f8ff"/><stop offset=".5" stop-color="#8f9dbd"/><stop offset="1" stop-color="#4a5777"/></linearGradient></defs><circle cx="50" cy="50" r="48" fill="url(#cwPr)"/><circle cx="50" cy="50" r="40" fill="#3a1a0a"/><circle cx="50" cy="51" r="38" fill="url(#cwPo)"/><circle cx="36" cy="60" r="6" fill="#ffe2a0"/><circle cx="62" cy="36" r="5" fill="#d2443a"/><circle cx="66" cy="64" r="6" fill="#5fae4e"/><path d="M30 40q12-12 26-8" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
    spoon: '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="20" rx="11" ry="14" fill="#7a4a22"/><ellipse cx="48" cy="17" rx="7" ry="9" fill="#a9743e"/><rect x="46" y="30" width="8" height="34" rx="4" fill="#8f5a2c"/><circle cx="50" cy="50" r="5" fill="#5c3516"/></svg>',
    rat: '<svg viewBox="0 0 160 110"><defs><radialGradient id="cwRt" cx=".45" cy=".25"><stop offset="0" stop-color="#b9a7c4"/><stop offset=".6" stop-color="#7d6a8c"/><stop offset="1" stop-color="#4a3a5a"/></radialGradient></defs><path class="tail" d="M118 78q26 4 30-14t-14-22" stroke="#e79aa6" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="82" cy="70" rx="46" ry="31" fill="url(#cwRt)" stroke="#2a1b3d" stroke-width="4"/><circle cx="58" cy="32" r="17" fill="url(#cwRt)" stroke="#2a1b3d" stroke-width="4"/><circle cx="58" cy="33" r="9" fill="#f0a9b4"/><circle cx="26" cy="38" r="14" fill="url(#cwRt)" stroke="#2a1b3d" stroke-width="4"/><circle cx="27" cy="39" r="7" fill="#f0a9b4"/><ellipse cx="38" cy="62" rx="30" ry="25" fill="url(#cwRt)" stroke="#2a1b3d" stroke-width="4"/><ellipse cx="30" cy="57" rx="7" ry="9" fill="#fff"/><ellipse cx="50" cy="55" rx="7" ry="9" fill="#fff"/><circle cx="29" cy="59" r="4" fill="#1d1230"/><circle cx="48" cy="57" r="4" fill="#1d1230"/><ellipse cx="14" cy="68" rx="7" ry="5.5" fill="#ff7f93"/><path d="M24 76q8 7 18 1" stroke="#2a1b3d" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M28 78v8h7v-8" fill="#fff" stroke="#2a1b3d" stroke-width="2"/><g class="feet" fill="#e79aa6" stroke="#2a1b3d" stroke-width="3"><ellipse cx="60" cy="100" rx="11" ry="6"/><ellipse cx="104" cy="100" rx="11" ry="6"/></g></svg>',
    bowl: '<svg viewBox="0 0 200 130"><defs><linearGradient id="cwBw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#b9c9ee"/></linearGradient></defs><ellipse cx="100" cy="118" rx="60" ry="9" fill="rgba(0,0,0,.35)"/><path d="M8 44h184q-6 66-62 72H70Q14 110 8 44z" fill="url(#cwBw)" stroke="#2a1b3d" stroke-width="4"/><path d="M22 66q78 22 156 0l-3 12q-75 20-150 0z" fill="#d2443a"/><ellipse cx="100" cy="44" rx="92" ry="22" fill="#e9eefb" stroke="#2a1b3d" stroke-width="4"/><ellipse cx="100" cy="46" rx="80" ry="16" fill="#e0a04a"/></svg>',
    ball: '<svg viewBox="0 0 60 60"><defs><radialGradient id="cwGl" cx=".38" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f3dcc0"/><stop offset="1" stop-color="#c79b6d"/></radialGradient></defs><circle cx="30" cy="30" r="26" fill="url(#cwGl)" stroke="#5c3516" stroke-width="3"/><path d="M22 34q4-10 8 0t8 0" stroke="#e8708a" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
    valve: '<svg viewBox="-8 -8 216 216"><defs><radialGradient id="cwVa" cx=".38" cy=".3"><stop offset="0" stop-color="#ff9d7a"/><stop offset=".55" stop-color="#d93a2b"/><stop offset="1" stop-color="#7a130d"/></radialGradient></defs><circle cx="100" cy="100" r="88" fill="none" stroke="#5a0f0a" stroke-width="30"/><circle cx="100" cy="97" r="88" fill="none" stroke="url(#cwVa)" stroke-width="26"/><g stroke="#c22f22" stroke-width="20" stroke-linecap="round"><path d="M100 100V24M100 100l66 38M100 100l-66 38"/></g><circle cx="100" cy="100" r="30" fill="url(#cwVa)" stroke="#5a0f0a" stroke-width="5"/><path d="M36 66a72 72 0 0 1 44-36" stroke="#ffd6c8" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/></svg>',
  };
  function cwCtl(g, cid) {
    const c = g.ctl[cid], v = 0, w = c.type === 'btn' ? `<button class="cw-btn nohold" data-cw="${cid}" data-v="1"><u>按</u></button>`
      : c.type === 'sw' ? `<button class="cw-sw nohold" data-cw="${cid}" data-v="1"><i></i><span>关着</span></button>`
      : c.type === 'dial' ? `<div class="cw-dial">${[1, 2, 3].map(n => `<button class="nohold" data-cw="${cid}" data-v="${n}">${n}</button>`).join('')}</div>`
      : c.type === 'dir' ? `<div class="cw-dir">${[0, 1, 2, 3].map(n => `<button class="nohold d${n}" data-cw="${cid}" data-v="${n}">${CW_DIRI[n]}</button>`).join('')}</div>`
      : c.type === 'color' ? `<div class="cw-col">${[0, 1, 2, 3].map(n => `<button class="nohold" style="--c:${CW_COLC[n]}" data-cw="${cid}" data-v="${n}">${CW_COL[n]}</button>`).join('')}</div>`
      : c.type === 'slide' ? `<div class="cw-sl"><input type="range" min="0" max="4" step="1" value="${v}" data-cws="${cid}" aria-label="${esc(c.name)}"><span>${[0, 1, 2, 3, 4].map(n => `<i data-cwn="${cid}" data-v="${n}">${n}</i>`).join('')}</span></div>`
      : c.type === 'hold' ? `<button class="cw-hold nohold" data-cwh="${cid}"><i></i><span>按住</span></button>`
      : c.type === 'pull' ? `<div class="cw-pull" data-cwp="${cid}"><s></s><button class="nohold" data-cwd="${cid}">往下拉</button></div>`
      : c.type === 'knob' ? `<div class="cw-knob" data-cwk="${cid}">${CW_KN.map((t, n) => `<i class="k${n}" data-cwn="${cid}" data-v="${n}">${t}</i>`).join('')}<button class="nohold" data-cwd="${cid}" aria-label="${esc(c.name)}"><u></u></button></div>`
      : c.type === 'stir' ? `<div class="cw-stir">${CW_SVG.pot}<button class="nohold" data-cwd="${cid}" aria-label="${esc(c.name)}">${CW_SVG.spoon}</button><small data-cwn="${cid}">转圈圈</small></div>`
      : c.type === 'pad' ? `<div class="cw-pad"><em data-cwn="${cid}">- - -</em>${CW_PAD.map(n => `<button class="nohold" data-cwq="${cid}" data-v="${n}">${n}</button>`).join('')}</div>`
      : c.type === 'duo' ? `<button class="cw-duo nohold" data-cwu="${cid}"><i></i><span>🤝 两个人一起按</span></button>`
      : `<button class="cw-btn t3 nohold" data-cwt="${cid}"><u>连按</u><small data-cwn="${cid}">○○○</small></button>`;
    return `<div class="cw-c t-${c.type}${c.h ? ' lent' : ''}" data-cwc="${cid}"><b><i>${c.e || ''}</i>${esc(c.name)}</b>${w}</div>`;
  }
  const cwPips = g => `${'❤️'.repeat(Math.max(0, g.lives))}${'🖤'.repeat(Math.max(0, CW_LIVES - g.lives))}`, cwLeft = g => Math.min(g.tl, Math.max(0, Math.ceil(g.tl - ((g.ev && g.ev.k !== 'oil' ? g.evP : rNow()) - g.st0) / 1000)));
  const cwBtnSvg = (id, svg, tx) => `<button class="cw-big nohold" id="${id}">${svg}<b>${tx}</b></button>`;
  function cwEvHTML(g, you) { // 突发事件那一整块
    const e = g.ev, k = CWE[e.k], H = cwHere(g), inG = H.includes(you); let b = '';
    const who = `<div class="cw-who">${H.map(id => `<span data-cww="${esc(id)}">${avatar(id)}<small>${esc(pname(id).slice(0, 5))}</small></span>`).join('')}</div>`;
    if (e.k === 'gas') b = `${inG ? cwBtnSvg('cwGas', CW_SVG.valve, '按住！') : ''}<div class="cw-ring"><i id="cwGasP"></i></div>${who}`;
    if (e.k === 'fuse') { const rd = e.r.includes(you), my = e.t.filter(t => t[0] === you), tile = v => `<i class="cw-fi" style="--c:${CW_COLC[Math.floor(v / 10)]}">${CW_FI[v % 10]}</i>`;
      b = `${rd ? `<div class="cw-seq">${e.q.map((v, i) => { const mine = e.r.length < 2 || e.r.indexOf(you) === i % e.r.length; return `<span data-cwi="${i}">${mine ? `${tile(v)}<b>${cwKey(v)}</b>` : `<i class="cw-fi q">?</i><b>${esc(pname(e.r[i % e.r.length]).slice(0, 5))}看得到</b>`}</span>`; }).join('')}</div>` : ''}${my.length ? `<div class="cw-fuse n${my.length}">${my.map(t => `<button class="nohold" data-cwf="${t[1]}" style="--c:${CW_COLC[Math.floor(t[1] / 10)]}">${tile(t[1])}<b>${cwKey(t[1])}</b></button>`).join('')}</div>` : ''}${!rd ? `<p class="cw-tip">顺序在 <b>${e.r.map(id => esc(pname(id))).join('、')}</b> 手上，听到就按</p>` : `<p class="cw-tip">照顺序喊出来！「鸡」是动物，「机」是飞机</p>`}`; }
    if (e.k === 'rat') b = `<div class="cw-field"><button class="cw-rat nohold" id="cwRat" hidden>${CW_SVG.rat}</button><div class="cw-far" id="cwFar"></div></div>${who}`;
    if (e.k === 'ball') { const eye = e.eye === you, solo = H.length < 2; b = `<div class="cw-bowl">${CW_SVG.bowl}<div class="cw-bl" id="cwBl"></div>${eye ? `<div class="cw-num"><b id="cwNum">0</b><small>要刚刚好 ${e.T} 颗</small></div>` : ''}</div>${!eye || solo ? cwBtnSvg('cwDrop', CW_SVG.ball, '丢一颗') : ''}${eye ? '<button class="btn gold big" id="cwServe">刚刚好了，出菜！</button>' : ''}<p class="cw-tip">${eye ? '只有你看得到数目！叫大家丢，也叫大家停' : `听 <b>${esc(pname(e.eye))}</b> 喊，叫停就停`}</p>`; }
    return `<div class="cw-ev k-${e.k}" id="cwEv"><div class="cw-evh"><i>${k.i}</i><div><b>${k.n}</b><small>${k.s}</small></div></div><div class="cw-bar"><i id="cwEvB"></i></div><div class="cw-evt" id="cwEvT"></div>${b}</div>`;
  }
  const cwShelf = (D, now) => { D = D || { d: {}, e: {} }; const n = Object.keys(D.d).length, gd = Object.values(D.d).filter(x => x >= 3).length, en = Object.keys(D.e).length; return `<div class="cw-shelf"><small>📖 菜单 ${n}/${CW_DISH.length}${gd ? `（金 ${gd}）` : ''}　🥚 彩蛋 ${en}/${CW_EGG.length}</small><div>${CW_DISH.map((x, i) => `<i class="${D.d[i + 1] ? (D.d[i + 1] >= 3 ? 'g' : 'y') : ''}${now === i + 1 ? ' now' : ''}">${D.d[i + 1] ? x[0] : '?'}</i>`).join('')}${CW_EGG.map(x => `<i class="e ${D.e[x[0]] ? 'y' : ''}">${D.e[x[0]] ? x[1] : '🥚'}</i>`).join('')}</div></div>`; };
  function cwAwards(g) { // 每人一个好笑的奖，同一个人不会全部拿走
    const top = o => Object.entries(o || {}).filter(x => g.ids.includes(x[0])).sort((a, b) => b[1] - a[1]), L = [['👂', '耳朵最灵', '帮忙', top(g.okBy)], ['📢', '大声公', '喊到', top(g.sh)], ['🙈', '乱按王', '乱按', top(g.err)], ['💤', '神游奖', '没听到', top(g.deaf)]], used = {};
    return `<div class="cw-aw">${L.map(([i, n, w, l]) => { const p = l.find(x => !used[x[0]] && x[1] >= (l[0] || [0, 0])[1] * 0.75) || l[0]; if (p) used[p[0]] = 1; return `<div><i>${i}</i><span><small>${n}</small>${p ? `<b>${esc(pname(p[0]))}</b><em>${w} ${p[1]} 次</em>` : '<b>没有人</b>'}</span></div>`; }).join('')}</div>`;
  }
  const cwCast = (g, bad) => `<div class="cw-cast ${bad ? 'bad' : ''}">${bad ? '<span class="boss"><canvas data-cwm="🐯"></canvas></span>' : ''}${g.ids.slice(0, 8).map((id, i) => `<span style="--i:${i}"><canvas data-cwm="${esc(id)}"></canvas></span>`).join('')}</div>`;
  const CW_BOSS = ['明天不用来了，你们全部。', '我请的是厨师，不是啦啦队。', '客人说很好吃，然后跑了。', '厨房还在吗？在哪里？', '这个月薪水换新的锅。', '你们刚才是在煮，还是在打架？', '我开的是餐厅，不是游乐场。', '消防局的人说认识你们。'], CW_BYE = { time: ['⏰ 打烊了！', '单子还没做完，客人走光了'], life: ['💥 厨房炸了！', '命用完了'] };
  const cwNext = s => (s === 2 ? '下一关多了颜色、拉杆、拉绳，还有突发事件 🚨' : s === 3 ? '下一关多了按住、连按、转盘，名字变绕口令 😵' : s === 4 ? '下一关要搅锅、打密码、两个人一起按 🤝' : s === 5 ? '下一关多了更急的单子，绕口令也更多' : s === 6 ? '下一关突发事件来两次 🚨🚨' : '下一关单子更急、更难念');
  function cwDraw() { // 结算画面的人：画一张，跳是 CSS
    const L = $$('[data-cwm]'), r = Math.min(2, window.devicePixelRatio || 1), bad = !!$('.cw-cast.bad'); let n = 0;
    const one = () => { const c = L[n++]; if (!c || !c.isConnected || !c.getContext) return; const who = c.dataset.cwm, boss = who === '🐯' && bad; c.width = 110 * r; c.height = 124 * r; const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); const a = [x, who, 55, 118, boss ? 104 : bad ? 84 : 88, bad ? { anim: 'idle', t: 0.4, view: 'front', mood: boss ? 'angry' : n % 2 ? 'hurt' : 'scared' } : { anim: 'cheer', t: 0.25, view: 'front', mood: 'happy' }];
      try { chxBudT = performance.now(); chxBud = 99; chx2Soon(...a, () => { if (c.isConnected) chx2(...a); }); } catch (err) { console.warn('cwDraw', err); } setTimeout(one, 16); }; setTimeout(one, 30);
  }
  // 现在这一刻的灯、数字、单子。只换有变的
  const cwSet = (id, k, v) => { const e = typeof id === 'string' ? $('#' + id) : id; if (!e) return null; const c = e._cw || (e._cw = {}); if (c[k] === v) return null; c[k] = v; if (k === 't') e.textContent = v; else if (k === 'h') e.innerHTML = v; else if (k === 'c') e.className = v; else if (k === 'hid') e.hidden = v; else e.style[k] = v; return e; };
  const cwAnim = (e, k, o) => { try { if (e && e.animate) e.animate(k, o); } catch {} }, cwPop = [{ transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(-6deg)' }, { transform: 'scale(1)' }], cwNo = [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }];
  function cwPaintC(cid, c, v) {
    const on = q => $$(q).forEach(b => b.classList.toggle('on', +b.dataset.v === v));
    if (c.type === 'sw') { const b = $(`[data-cw="${cid}"]`); if (b) { b.classList.toggle('on', !!v); b.dataset.v = v ? 0 : 1; const t = b.querySelector('span'); if (t) t.textContent = v ? '开着' : '关着'; } }
    else if (c.type === 'dial' || c.type === 'dir' || c.type === 'color') on(`[data-cw="${cid}"]`);
    else if (c.type === 'slide') { const r = $(`[data-cws="${cid}"]`); if (r && +r.value !== v) r.value = v; on(`[data-cwn="${cid}"]`); }
    else if (c.type === 'knob') { on(`[data-cwn="${cid}"]`); const b = $(`[data-cwd="${cid}"]`); if (b) b.style.transform = `rotate(${(v - 2) * 60}deg)`; }
    else if (c.type === 'pad') { const e = $(`[data-cwn="${cid}"]`); if (e) e.textContent = v ? cwPadT(v) : '- - -'; }
  }
  function cwPaint() {
    const g = cwRun(); if (!g || !cw.up) return; const K = cw.key, me1 = me.id, inG = g.ids.includes(me1), o = g.ord[me1], now = performance.now(), ev = g.ev;
    cwSet('cwLv', 't', cwPips(g)); cwSet('cwGot', 't', g.mode === 'stage' ? `第 ${g.stage} 关　${Math.min(g.got, g.need)}/${g.need}` : g.score + ' 分'); if (g.mode === 'stage') { const l = cwLeft(g); cwSet('cwTime', 't', `⏱ ${l}s`); cwSet('cwTime', 'c', 'cw-time' + (l <= 10 && !ev ? ' hot' : '')); if (l <= 5 && l > 0 && !ev && fx.once(K + ':t' + g.st0 + ':' + l)) sfx.tick(); cwSet('cwPg', 'transform', `scaleX(${clamp(g.got / g.need, 0, 1)})`); } else cwSet('cwTime', 't', `速度 ${g.lvl + 1}`);
    const flip = !!g.redN && fx.t(K + ':red:' + g.redN.n) < 4200; cw.flip = flip; cwSet('cwMain', 'c', `smain crew crew2${flip ? ' flip' : ''}${g.lives <= 1 ? ' dying' : ''}${ev && ev.k !== 'oil' ? ' evon' : ''}`);
    // 我的单
    const age = o ? fx.t(K + ':o:' + o.n) / 1000 : 0; if ($('#cwOT')) { if (cw.on !== (o ? o.n : 0)) { cw.on = o ? o.n : 0; cw.od = 0; cwSet('cwSh', 't', !o ? (inG ? '等下一张单…' : '这局你在旁边看') : o.g ? '🧧 财神爷点的单，做到 +❤️' : o.a ? `🎭 ${o.sh}：` : `📣 ${o.sh}！`); cwSet('cwTk', 'c', 'cw-tk' + (o && o.g ? ' gold' : '') + (o && o.a ? ' act' : '')); cwSet('cwOT', 'h', o ? esc(o.tx).replace(/【(.+?)】/g, '<em>$1</em>') : inG ? '先帮别人' : ''); if (o) cwAnim($('#cwTk'), [{ transform: 'translateY(-14px) rotate(-2deg)', opacity: 0.2 }, { transform: 'translateY(3px) rotate(.6deg)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' }); }
      if (o && cw.od !== o.dur) { cw.od = o.dur; const b = $('#cwBar'); if (b) b.style.animation = `cwbar${o.n % 2 ? 'a' : 'b'} ${o.dur}s linear ${-Math.min(age, o.dur).toFixed(2)}s both`; } if (!o && cw.od !== -1) { cw.od = -1; const b = $('#cwBar'); if (b) b.style.animation = 'none'; }
      if (o && age > o.dur * 0.72 && now - (cw.beep || 0) > 450) { cw.beep = now; sfx.tick(); } }
    // 一行话：乱按 > 提示 > 谁做了什么
    const L = g.last, OO = g.oops, own = o && g.ctl[o.cid] ? g.ctl[o.cid].own : null, two = o && g.ctl[o.cid] && g.ctl[o.cid].p && g.ctl[g.ctl[o.cid].p] ? g.ctl[g.ctl[o.cid].p].own : null; let m = '看到单子就大声喊出来，听到就帮忙按', mc = '';
    if (OO && fx.t(K + ':x:' + OO.n) < 2500) { m = `🙈 ${pname(OO.by)} 乱按：${OO.tx}　-❤️`; mc = ' no'; } else if (o && own && age > o.dur * 0.7) { m = `💡 在 ${[...new Set([own, two].filter(Boolean))].map(x => (x === me1 ? '你自己' : pname(x))).join(' 和 ')} 的手机上：${cwText(g.ctl[o.cid], o.val)}`; mc = ' hint'; }
    else if (L && fx.t(K + ':l:' + L.n + L.ok) < 4000) { m = L.ok ? `${L.g ? '🧧 +❤️' : '✓'} ${pname(L.by)} 做了：${L.tx}` : `✗ 太慢了 -❤️${L.own ? `（在${L.own === me1 ? '你' : pname(L.own)}这边）` : ''}：${L.tx}`; mc = L.ok ? ' ok' : ' no'; } else if (g.sk >= 5) { m = `🔥 连对 ${g.sk} 个！不要停`; mc = ' fire'; } else if (g.ms != null && !(g.stage === 1 && (g.got || 0) < 2)) m = `⭐ 这关的任务：${CW_MS[g.ms][0]}`;
    cwSet('cwMsg', 't', m); cwSet('cwMsg', 'c', 'cw-last' + mc);
    // 我的机关
    if (inG) for (const cid of g.panel[me1] || []) { const c = g.ctl[cid]; if (!c) continue; if (cw.my[cid] != null && (g.vals[cid] === cw.my[cid] || now - cw.myAt[cid] > 4000)) delete cw.my[cid]; /* 4 秒还没记下来 = 那一下没有算，画回房间记的 */ const v = cw.my[cid] != null ? cw.my[cid] : g.vals[cid]; if (cw.pc[cid] !== v && cw.drag !== cid) { cw.pc[cid] = v; cwPaintC(cid, c, v); } if (c.type === 'tap3') { const t = cw.taps[cid], n = t && now - t.at < 1200 ? t.n : 0; cwSet($(`[data-cwn="${cid}"]`), 't', '●'.repeat(n).padEnd(3, '○')); } }
    const glow = new Set(); for (const x of Object.values(g.ord)) if (x && fx.t(K + ':o:' + x.n) / 1000 > x.dur * 0.78) { glow.add(x.cid); if (g.ctl[x.cid] && g.ctl[x.cid].p) glow.add(g.ctl[x.cid].p); } const gk = [...glow].join(); if (gk !== cw.gk) { cw.gk = gk; $$('[data-cwc]').forEach(e => e.classList.toggle('glow', glow.has(e.dataset.cwc))); }
    if (ev) cwEvPaint();
    // 声音和动作：每件事只来一次
    const face = id => $$('[data-cwa]').find(e => e.dataset.cwa === id);
    if (L && fx.once(K + ':ls:' + L.n + L.ok)) { if (L.ok) { sfx.ok(); if (L.for === me1) fx.vib(30); cwAnim(face(L.by), cwPop, { duration: 420 }); if (L.g) { sfx.big(); fx.big('🧧 +❤️'); } else if (g.sk && g.sk % 5 === 0) { sfx.win(); fx.big(`🔥 连对 ${g.sk}`); } } else { sfx.err(); fx.shake('.crew2 .cw-panel,#cwEv'); fx.flash(); cwAnim(face(L.own), cwNo, { duration: 300, iterations: 2 }); } }
    if (o && fx.once(K + ':os:' + o.n)) sfx.pop(); if (OO && fx.once(K + ':xs:' + OO.n)) { sfx.err(); fx.flash(); cwAnim(face(OO.by), cwNo, { duration: 260, iterations: 3 }); if (OO.by === me1) fx.vib([60, 40, 60]); }
    if (g.redN && fx.once(K + ':rs:' + g.redN.n)) { sfx.fart(1); setTimeout(() => sfx.fart(0.8), 420); fx.vib([80, 40, 160]); fx.big('🙃'); fx.toast(`${pname(g.redN.by)} 按了「不要按」！全部人倒过来 4 秒`, 4200); }
    if (g.catN && fx.once(K + ':cat')) { sfx.eat(); fx.toast(`🐱 ${pname(g.catN.by)} 把店里的猫摸到很舒服：喵～ 送你们 ❤️`, 3600); }
    if (g.mv && g.mv.n && fx.once(K + ':mv:' + g.stage + ':' + g.mv.n)) { const a = g.mv.off.map(pname).join('、'), b = g.mv.on.map(pname).join('、'); if (a) fx.toast(`📡 ${a} 断线，机关分给大家了`); else if (b) fx.toast(`👋 ${b} 回来了，机关还给他们`); }
    const R = g.evr; if (R && fx.once(K + ':er:' + R.n)) { const t = CWE[R.k]; if (R.ok) { sfx.big(); fx.confetti(40); fx.big(R.r === 'l' ? `${t.i} 搞定 +❤️` : `${t.i} 搞定 +2`); } else if (R.k === 'oil') fx.toast('🛢️ 油自己流掉了…下次擦快一点'); else { sfx.boom(); fx.shake('.crew2 .cw-panel,#cwEv'); fx.flash(); fx.big(`${t.i} 没搞定 -❤️`); } }
  }
  function cwEvPaint() {
    const g = cwRun(), e = g && g.ev; if (!e || !cw.up) return; const K = cw.key + ':ev:' + e.n, t = (rNow() - e.at) / 1000, v = cw.v && cw.v.n === e.n ? cw.v : { h: [], dn: [], p: 0, i: 0, b: 0, c: 0, sp: 0, hits: 0, j: 0 }, k = CWE[e.k], nm = id => (id === me.id ? '你' : pname(id));
    if (fx.once(K)) { sfx.drum(); setTimeout(() => sfx.drum(), 260); setTimeout(() => sfx.err(), 520); fx.vib([90, 50, 90]); if (e.k === 'oil') fx.banner(`${k.i} ${k.n}<br><small>${k.s}</small>`, 1900); } if (e.k === 'oil') { cwOil(g, e, t); return; }
    cwSet('cwEv', 'c', `cw-ev k-${e.k}${t < 0 ? ' pre' : ''}`); if (t >= 0 && cw.eb !== e.n) { cw.eb = e.n; const b = $('#cwEvB'); if (b) b.style.animation = `cwbara ${e.d}s linear ${(-t).toFixed(2)}s both`; sfx.go(); } if (v.b && fx.once(K + ':b' + v.b)) { sfx.err(); fx.shake('#cwEv'); } let s = '';
    if (e.k === 'gas') { cwSet('cwGasP', 'transform', `scaleX(${v.f ? 1 : clamp(v.p, 0, 1)})`); const H = new Set(v.h); $$('[data-cww]').forEach(x => x.classList.toggle('on', H.has(x.dataset.cww) !== !!v.f)); const b = $('#cwGas'); if (b) { b.classList.toggle('let', !!v.f); cwSet(b.querySelector('b'), 't', v.f ? '放手！！' : '按住！'); } if (v.f && fx.once(K + ':f' + v.b)) { sfx.go(); fx.vib([40, 30, 40]); fx.big('放手！！'); } const no = cwHere(g).filter(id => !H.has(id)); s = v.f ? `谁还抓着：${v.h.map(nm).join('、') || '没有人'}` : v.b && !v.p && v.who && !v.h.length ? `${nm(v.who)} 搞砸了，重来！` : no.length ? `还没按：${no.map(nm).join('、')}` : '不要放…不要放…'; }
    if (e.k === 'fuse') { $$('[data-cwi]').forEach(x => { const i = +x.dataset.cwi; x.classList.toggle('ok', i < v.i); x.classList.toggle('now', i === v.i); }); const dn = new Set(e.q.slice(0, v.i)); $$('[data-cwf]').forEach(x => x.classList.toggle('on', dn.has(+x.dataset.cwf))); if (v.i && fx.once(K + ':i' + v.i + ':' + v.b)) sfx.ok(); s = v.b && v.who && fx.t(K + ':bw' + v.b) < 1800 ? `⚡ ${nm(v.who)} 按错，退一格！` : `接好 ${v.i}/${e.q.length}`; }
    if (e.k === 'rat') { const my = v.id === me.id && t >= 0 && cw.rh !== v.j; cwSet('cwRat', 'hid', !my); if (my && cw.rj !== v.j) { cw.rj = v.j; const b = $('#cwRat'); if (b) b.style.animation = `cwrat${v.j % 3} 2.4s linear both`; sfx.whoosh(); fx.vib(60); } cwSet('cwFar', 't', !v.id || t < 0 ? '听到吱吱声…' : v.id === me.id ? '' : `在 ${pname(v.id)} 那边！快喊！`); $$('[data-cww]').forEach(x => x.classList.toggle('on', x.dataset.cww === v.id)); if (v.hits && fx.once(K + ':h' + v.hits)) { sfx.hit(); if (v.who === me.id) fx.vib(40); } s = `打到 ${v.hits}/${e.need} 下${v.hits ? `　👏 ${nm(v.who)}` : ''}`; }
    if (e.k === 'ball') { cwSet('cwNum', 't', String(v.c)); cwSet('cwNum', 'c', v.c === e.T ? 'yes' : v.c > e.T ? 'no' : ''); const n = Math.min(16, v.w && v.c > e.T ? 16 : Math.round(v.c / e.T * 14)); cwSet('cwBl', 'h', Array.from({ length: n }, (_, i) => `<i style="left:${14 + (i * 37) % 70}%;bottom:${Math.floor(i / 5) * 15}px">${CW_SVG.ball}</i>`).join('')); if (v.sp && fx.once(K + ':sp' + v.sp)) { sfx.boom(); fx.shake('#cwEv'); fx.big('满出来了！'); } s = v.w && v.c > e.T ? `${nm(v.who)} 多丢一颗！整碗倒掉重来` : e.eye === me.id ? (v.c === e.T ? '停！！刚刚好！快出菜' : `还差 ${Math.max(0, e.T - v.c)} 颗`) : v.w ? '还没够！老板瞪你们' : v.sp ? '这次听好才丢' : '一颗一颗丢，不要乱来'; }
    cwSet('cwEvT', 't', t < 0 ? '准备…' : s);
  }
  // 🛢️ 油：盖住机关的一块画布，手指擦掉。擦了八成就算干净
  function cwOil(g, e, t) {
    const c = $('#cwOil'); if (!c) return; if (!cw.oil || cw.oil.n !== e.n) cw.oil = { n: e.n, s: new Set(), L: [], ok: 0 }; const O = cw.oil; if (O.ok || !cwHere(g).includes(me.id)) { cwSet(c, 'c', 'gone'); return; } cwSet('cwMsg', 't', '🧽 快擦！机关在油下面'); cwSet('cwMsg', 'c', 'cw-last hint'); if (c._n === e.n || !c.getContext) return;
    c._n = e.n; const r = Math.min(2, window.devicePixelRatio || 1), W = c.clientWidth || 360, H = c.clientHeight || 400, x = c.getContext('2d'); c.width = W * r; c.height = H * r; if (!x || !x.createRadialGradient) return; x.setTransform(r, 0, 0, r, 0, 0); let sd = e.n * 97 + 5; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#8a5a16'; x.fillRect(0, 0, W, H); for (let i = 0; i < 46; i++) { const a = R() * W, b = R() * H, q = 26 + R() * 70, d = x.createRadialGradient(a - q * 0.3, b - q * 0.35, q * 0.06, a, b, q); d.addColorStop(0, 'rgba(255,226,140,.85)'); d.addColorStop(0.35, 'rgba(214,146,38,.75)'); d.addColorStop(0.9, 'rgba(112,64,10,.55)'); d.addColorStop(1, 'rgba(90,48,6,0)'); x.fillStyle = d; x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(255,244,205,.8)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(R() * W, R() * H, 2 + R() * 7, 1.5 + R() * 3, R() * 3, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 74; for (const l of O.L) cwRub(x, l);
  }
  const cwRub = (x, l) => { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2] + 0.1, l[3]); x.stroke(); };
  function cwWipe(c, x0, y0, x1, y1) {
    const O = cw && cw.oil; if (!O || O.ok) return; const W = c.clientWidth || 360, H = c.clientHeight || 400, l = [x0, y0, x1, y1]; O.L.push(l); if (c.getContext) { const x = c.getContext('2d'); if (x && x.stroke) cwRub(x, l); }
    for (let k = 0; k <= 4; k++) { const a = x0 + (x1 - x0) * k / 4, b = y0 + (y1 - y0) * k / 4; for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) if (Math.hypot((i + 0.5) * W / 8 - a, (j + 0.5) * H / 10 - b) < 46) O.s.add(i * 10 + j); }
    if (O.s.size >= 62) { O.ok = 1; cwSet(c, 'c', 'gone'); sfx.win(); fx.vib(40); cwDo('o', 1); }
  }
  // 手指：按下、拉、放开。画面不会在中间换掉，所以直接挂在按钮上
  function cwBind(g) {
    const run = () => cwRun(), EL = (q, f) => $$(q).forEach(f), P = e => { const r = e.currentTarget && e.currentTarget.getBoundingClientRect ? e.currentTarget.getBoundingClientRect() : { left: 0, top: 0, width: 80, height: 80 }; return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; }, sq = b => cwAnim(b, [{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 130 }), cap = (b, e) => { try { b.setPointerCapture(e.pointerId); } catch {} }, typ = cid => (S.g.ctl[cid] || {}).type;
    EL('[data-cw]', b => (b.onpointerdown = e => { e.preventDefault(); if (!run()) return; const cid = b.dataset.cw; cwAct(cid, +b.dataset.v); if (typ(cid) === 'btn') sq(b); cwPaint(); }));
    EL('[data-cws]', r => { r.oninput = () => { $$(`[data-cwn="${r.dataset.cws}"]`).forEach(x => x.classList.toggle('on', +x.dataset.v === +r.value)); }; r.onchange = () => { if (run()) cwAct(r.dataset.cws, +r.value); r.blur(); cwPaint(); }; });
    EL('[data-cwh]', b => { let T = 0; const up = () => { clearTimeout(T); b.classList.remove('holding'); }; // 按住 1.5 秒才算
      b.onpointerdown = e => { e.preventDefault(); if (!run()) return; cap(b, e); b.classList.add('holding'); sfx.tap(); clearTimeout(T); T = setTimeout(() => { b.classList.remove('holding'); if (cw && run()) { cwAct(b.dataset.cwh, 1); fx.vib(40); } }, 1500); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; });
    EL('[data-cwt]', b => (b.onpointerdown = e => { // 1.2 秒内连按三下才算
      e.preventDefault(); if (!run()) return; const cid = b.dataset.cwt, now = performance.now(), t = cw.taps[cid] && now - cw.taps[cid].at < 1200 ? cw.taps[cid] : { n: 0 }; t.n += 1; t.at = now; cw.taps[cid] = t; sfx.tap(); sq(b); if (t.n >= 3) { cw.taps[cid] = null; cwAct(cid, 1); } cwPaint(); }));
    EL('[data-cwq]', b => (b.onpointerdown = e => { // 三个数字打完才算；停 4 秒没打就清掉
      e.preventDefault(); if (!run()) return; const cid = b.dataset.cwq, now = performance.now(), q = cw.pad && cw.pad.c === cid && now - cw.pad.at < 4000 ? cw.pad : { c: cid, s: '' }; q.s += b.dataset.v; q.at = now; cw.pad = q; sfx.tap(); sq(b); const d = $(`[data-cwn="${cid}"]`); if (d) d.textContent = q.s.split('').join('-') + ' -'.repeat(3 - q.s.length); if (q.s.length >= 3) { cw.pad = null; cwAct(cid, +q.s); cwPaint(); } }));
    EL('[data-cwu]', b => { const cid = b.dataset.cwu, up = () => { if (!cw || !cw.hd[cid]) return; delete cw.hd[cid]; b.classList.remove('holding'); cwHold(cid, 0); }; b.onpointerdown = e => { e.preventDefault(); if (!run()) return; cap(b, e); cw.hd[cid] = performance.now(); b.classList.add('holding'); sfx.tap(); fx.vib(15); cwHold(cid, 1); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; });
    EL('[data-cwd]', b => { const cid = b.dataset.cwd, k = g.ctl[cid].type; let on = 0, x0 = 0, y0 = 0, a0 = 0, sum = 0, lap = 0, v = 0; // 要拉、要转的
      const ang = e => { const r = b.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }, sg = () => (cw && cw.flip ? -1 : 1), notch = e => { const a = (ang(e) + (cw && cw.flip ? Math.PI : 0)) * 180 / Math.PI + 90, d = ((a + 540) % 360) - 180; return clamp(Math.round(d / 60), -2, 2) + 2; };
      const see = n => { b.style.transform = `rotate(${(n - 2) * 60}deg)`; $$(`[data-cwn="${cid}"]`).forEach(x => x.classList.toggle('on', +x.dataset.v === n)); };
      b.onpointerdown = e => { e.preventDefault(); if (!run()) return; cap(b, e); on = 1; cw.drag = cid; x0 = e.clientX; y0 = e.clientY; sum = lap = 0; b.classList.add('drag'); sfx.tap(); if (k === 'knob') v = cw.my[cid] != null ? cw.my[cid] : S.g.vals[cid]; if (k === 'stir') a0 = ang(e); };
      b.onpointermove = e => { if (!on || !cw) return; if (k === 'pull') { const d = clamp((e.clientY - y0) * sg(), 0, 58); b.style.transform = `translateY(${d}px)`; if (d > 40 && on === 1) { on = 2; sfx.rope(); fx.vib(30); cwAct(cid, 1); } }
        if (k === 'knob' && Math.hypot(e.clientX - x0, e.clientY - y0) > 6) { const n = notch(e); if (n !== v) { v = n; see(n); sfx.tick(); fx.vib(8); } }
        if (k === 'stir') { const a = ang(e); let d = a - a0; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); a0 = a; if (Math.abs(d) > 1.4) return; sum += d; b.style.transform = `rotate(${sum}rad)`; const n = Math.floor(Math.abs(sum) / (Math.PI * 2)); if (n !== lap && on === 1) { lap = n; sfx.eat(); fx.vib(15); const s = $(`[data-cwn="${cid}"]`); if (s) s.textContent = n >= 3 ? '好了！' : `${n}/3 圈`; if (n >= 3) { on = 2; cwAct(cid, 1); } } } };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (!on || !cw) return; const w = on; on = 0; cw.drag = null; b.classList.remove('drag'); if (k === 'pull') b.style.transform = ''; if (k === 'stir') { b.style.transform = ''; const s = $(`[data-cwn="${cid}"]`); if (s) setTimeout(() => { if (!on && s.isConnected) s.textContent = '转圈圈'; }, 700); } if (k === 'knob' && w) { const was = cw.my[cid] != null ? cw.my[cid] : S.g.vals[cid]; if (v !== was && run()) cwAct(cid, v); delete cw.pc[cid]; cwPaint(); } }; });
    // 突发事件
    { const b = $('#cwGas'); if (b) { const up = () => { if (!cw || !cw.gas) return; cw.gas = 0; b.classList.remove('holding'); cwDo('h', 0); }; b.onpointerdown = e => { e.preventDefault(); cap(b, e); cw.gas = performance.now(); b.classList.add('holding'); sfx.tap(); cwDo('h', 1); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; } }
    EL('[data-cwf]', b => (b.onpointerdown = e => { e.preventDefault(); sfx.tap(); fx.vib(15); sq(b); cwDo('k', +b.dataset.cwf); }));
    { const b = $('#cwRat'); if (b) b.onpointerdown = e => { e.preventDefault(); const v = cw && cw.v; if (!v || v.id !== me.id) return; cw.rh = v.j; cwSet(b, 'hid', true); sfx.hit(); fx.vib(40); cwDo('r', v.j); }; }
    { const b = $('#cwDrop'); if (b) b.onpointerdown = e => { e.preventDefault(); sfx.pop(); fx.vib(12); sq(b); cwDo('b', 1); }; } on('cwServe', () => { sfx.tap(); cwDo('s', 1); });
    { const c = $('#cwOil'); if (c) { let p = null; const at = e => { const r = c.getBoundingClientRect(); return cw && cw.flip ? [r.right - e.clientX, r.bottom - e.clientY] : [e.clientX - r.left, e.clientY - r.top]; }; c.onpointerdown = e => { e.preventDefault(); cap(c, e); p = at(e); cwWipe(c, ...p, ...p); sfx.whoosh(); }; c.onpointermove = e => { if (!p) return; const q = at(e); cwWipe(c, ...p, ...q); p = q; }; c.onpointerup = c.onpointercancel = () => (p = null); } }
    { const b = $('#cwRed'); if (b) b.onpointerdown = e => { e.preventDefault(); if (!run() || S.g.redN) return; sq(b); cwSecret('red'); }; } { const b = $('#cwCat'); if (b) b.onpointerdown = e => { e.preventDefault(); if (!run()) return; cw.cat = (cw.cat || 0) + 1; sfx.pop(); cwAnim(b, cwPop, { duration: 260 }); if (cw.cat === 10) cwSecret('cat'); }; }
  }
  function cwFx(V, g, K) { // 过关、失败：只来一次
    if (g.ph === 'clear' && fx.once(K + ':clr:' + g.stage + ':' + (g.try || 0))) { sfx.big(); fx.confetti(); const n = g.star ? g.star.n : 0; for (let i = 0; i < n; i++) setTimeout(() => sfx.chip(), 500 + i * 260); if (g.star && g.star.nw) setTimeout(() => sfx.win(), 1400); }
    if (g.ph === 'over' && fx.once(K + ':over:' + g.stage + ':' + (g.try || 0))) { sfx.boom(); fx.shake(); fx.flash('rgba(255,120,30,.55)'); setTimeout(() => sfx.lose(), 700); }
    if ((g.eggNew || []).length && g.ph !== 'run') for (const k of g.eggNew) if (fx.once(K + ':egg:' + k)) { const x = CW_EGG.find(q => q[0] === k); setTimeout(() => { fx.toast(`🥚 找到彩蛋：${x[1]} ${x[2]}`, 3000); sfx.win(); }, 1500); }
  }
  Object.assign(GAMES.crew, {
    how: '每个人有几个机关（按钮、开关、拉绳、转盘、搅锅…），还会收到一张单。但要按的机关多半在别人手机上，所以要大声喊！做对 +1；超时或乱按（没人要的）全队扣一条命，快没时间才会提示在谁那边。第 2 关开始有突发事件：煤气漏了大家一起按住、跳电照顺序接、打老鼠、鱼丸要刚刚好、油喷到脸要擦掉，做到 +❤️，做不到 -❤️。每关有一个小任务，做到多一颗星；过关收一道菜。输了可以从同一关再来。',
    settings(V) { const o = gopt(V, 'crew'), stg = o.mode === 'stage'; return `<label>玩法</label><div class="seg"><button class="${stg ? 'on' : ''}" data-opt="crew:mode:stage">🏁 通关模式</button><button class="${!stg ? 'on' : ''}" data-opt="crew:mode:free">♾️ 一直玩到命没了</button></div><p class="hint">${stg ? `每关 ${CW_STAGE_T} 秒内要做够数量，人多单子也多。越后面机关越多种、名字越难念，还有突发事件。${V.crewBest ? `最远过到第 ${V.crewBest} 关。` : ''}` : '一直玩，越来越快，看全队撑到几分。'}乱按和超时都扣命（${CW_LIVES} 条）。</p>${V.crewDex ? cwShelf(V.crewDex) : ''}`; },
    start(st, ids) {
      const stage = gopt(st, 'crew').mode !== 'free', g = { ids, humans: ids.filter(id => !isBot(id)), ord: {}, lives: CW_LIVES, score: 0, lvl: 0, seq: 0, ph: 'run', last: null, err: {}, okBy: {}, got: 0, mode: stage ? 'stage' : 'free', stage: 1, t0: rNow(), ak: 1, try: 0 };
      cwSetup(g); return g;
    },
    acts: {
      nextStage() { save(st => { const g = st.g; if (g.ph !== 'clear') return false; g.stage += 1; g.try = 0; cwSetup(g); g.ph = 'run'; g.lives = CW_LIVES; g.last = null; g.oops = null; g.eggNew = []; }); },
      retry() { save(st => { const g = st.g; if (g.ph !== 'over' || g.mode !== 'stage') return false; g.try = (g.try || 0) + 1; cwSetup(g); g.ph = 'run'; g.lives = CW_LIVES; g.last = null; g.oops = null; g.eggNew = []; }); }, // 从输的那一关再来，不用从第 1 关开始
    },
    stop: cwStop,
    view(st) { return st.g; },
    onMsg(m) {
      if (!cw) return; if (m.t === 'cwk' && m.by === me.id) cw.pend = cw.pend.filter(p => p.m.n !== m.n); // 房主收到了
      if (m.t === 'cwv' && role !== 'host') { cw.v = m.v; cwEvPaint(); return; } if (role !== 'host') return;
      if (m.t === 'cwe') return cwDid(m); if (m.t === 'cwh') return cwHeld(m.c, m.o); if (m.t === 'cwx') return cwSecIn(m.k, m.by); if (m.t !== 'cw') return;
      if (m.n != null) { const k = m.by + ':' + m.n, dup = cw.got.has(k); cw.got.add(k); bcast({ t: 'cwk', by: m.by, n: m.n }); if (dup) return; } // 同一次按只算一次；每次都回「收到」
      cwHost(m.c, m.v, m.by, m.r > 0);
    },
    render(V) {
      const g = V.g, isHost = role === 'host', inGame = g.ids.includes(V.you), K = `crew:${V.gid}`, stg = g.mode === 'stage';
      if (!cw || cw.key !== K) { cwStop(); cw = { key: K, my: {}, myAt: {}, born: performance.now(), vals: {}, doneN: new Set(), seen: {}, errAt: {}, taps: {}, an: Math.floor(Math.random() * 1e6) * 1000, pend: [], got: new Set(), hold: {}, hd: {}, pc: {} }; cw.iv = setInterval(cwTick, 100); }
      let body, bar, cls = ''; const wait = t => `<div class="wait">${t}</div>`, lob = '<button class="btn big" id="cwLobby">回大厅</button>';
      if (g.ph === 'clear') {
        const st = g.star || { n: 1 }, d = CW_DISH[Math.min(g.stage, CW_DISH.length) - 1], ms = g.ms != null ? CW_MS[g.ms][0] : ''; cls = ' cw-fin';
        body = `<div class="cw-end"><div class="cw-t"><h3>第 ${g.stage} 关 过了！</h3><div class="cw-stars">${[1, 2, 3].map(i => `<i class="${st.n >= i ? 'on' : ''}" style="--i:${i}">★</i>`).join('')}</div><p>还剩 ${g.left || 0} 秒${ms ? `　${st.ms ? '✅' : '⬜'} ${ms}` : ''}</p></div>
          <div class="cw-dish ${st.n >= 3 ? 'g' : ''}"><i>${d[0]}</i><span><small>${st.nw === 1 ? '收到新菜' : st.nw === 2 ? '变成金色的' : '今天的招牌'}</small><b>${d[1]}</b></span></div>${cwCast(g)}${cwAwards(g)}${cwShelf(V.crewDex, Math.min(g.stage, CW_DISH.length))}<p class="cw-nx">${cwNext(g.stage + 1)}</p></div>`;
        bar = isHost ? `<div class="row2"><button class="btn gold big" id="cwNext">第 ${g.stage + 1} 关 ▶</button>${lob}</div>` : wait('等房主开下一关');
      } else if (g.ph === 'over') {
        const w = CW_BYE[g.why === 'time' ? 'time' : 'life']; cls = ' cw-fin lost';
        body = `<div class="cw-end"><div class="cw-t"><h3>${w[0]}</h3><p>${stg ? `第 ${g.stage} 关做了 <b>${g.got || 0}/${g.need}</b>，${w[1]}${V.crewBest ? `。最远过到第 ${V.crewBest} 关` : ''}` : `你们一起撑到 <b>${g.score}</b> 分（速度 ${g.lvl + 1}）`}</p></div><div class="cw-say">${CW_BOSS[(V.gid * 7 + g.stage * 3 + (g.try || 0)) % CW_BOSS.length]}</div>${cwCast(g, 1)}${cwAwards(g)}${cwShelf(V.crewDex)}</div>`;
        bar = isHost ? `<div class="row2">${stg ? `<button class="btn gold big" id="cwRetry">第 ${g.stage} 关再来</button>${g.stage > 1 ? '<button class="btn big" id="cwAgain">从头来</button>' : ''}` : '<button class="btn gold big" id="cwAgain">再来一次</button>'}${lob}</div>` : wait('等房主再开');
      } else {
        const p = inGame ? g.panel[V.you] || [] : [], ev = g.ev, big = ev && ev.k !== 'oil';
        body = `<div class="cw-h"><span class="lives" id="cwLv"></span><b id="cwGot"></b><span id="cwTime" class="cw-time"></span></div>${stg ? '<div class="cw-pgb"><i id="cwPg"></i></div>' : ''}${big ? cwEvHTML(g, V.you) : `<div class="cw-row">${g.ids.map(id => `<span data-cwa="${esc(id)}">${avatar(id, 'sm')}</span>`).join('')}<button id="cwCat" class="nohold" aria-label="店里的猫">🐱</button></div>
          <div class="cw-tk" id="cwTk"><small id="cwSh"></small><b id="cwOT"></b><div class="cw-bar"><i id="cwBar"></i></div></div><div class="cw-last" id="cwMsg"></div><div class="cw-panel n${p.length || 4}">${p.map(c => cwCtl(g, c)).join('')}${ev && p.length ? '<canvas id="cwOil"></canvas>' : ''}</div>`}`;
        bar = g.red === V.you && !big ? `<button class="cw-red nohold" id="cwRed"><i></i><span>千万不要按这个</span></button>` : big ? '' : wait('听到别人喊就帮忙按。乱按会扣命 🙈');
      }
      const html = `<div class="smain crew crew2${cls}" id="cwMain">${body}</div>${bar ? `<div class="bar">${bar}</div>` : ''}`; cw.html = html; if (cw.up === html) cwPaint(); else cw.up = '';
      return {
        html,
        bind() {
          if (g.ph === 'run') { cw.up = html; cw.pc = {}; cw.gk = ''; cw.on = cw.od = cw.eb = cw.rj = null; cw.drag = null; for (const c in cw.hd) { delete cw.hd[c]; cwHold(c, 0); } cwBind(g); cwPaint(); }
          else { on('cwAgain', lobby.start); on('cwLobby', lobby.toLobby); on('cwNext', GAMES.crew.acts.nextStage); on('cwRetry', GAMES.crew.acts.retry); cwDraw(); }
          cwFx(V, g, K); cwTick();
        },
      };
    },
  });
