  // ═════════ 🪢 绑在一起：关卡 + 新机关（2027-01-02 加）═════════
  // 48 关 = 6 章 × 8 关。每关 = 一串机关（seg），照人数变大（n）。机关的位置全部是「共同时间 bnd.t 的函数」，所以每部手机看到的一样，不用另外送。
  //  · L.haz：会伤人的东西。k = spk 刺 / lav 岩浆（不动）、saw 上下的锯、pat 来回的锯、jet 喷火、cr 压扁机、pen 摆锤、bal 滚石、rise 往上追的岩浆、wall 从后面追来的。soft = 碰到只会弹开（第一次教的时候用）。
  //    自己的手机判自己有没有碰到（缩小一圈，宁可放过）。
  //  · L.tiles 会碎的板、L.belts 输送带、L.springs 弹床、L.fans 往上吹的风、L.crates 大箱子（房主的位置为准）、L.multi 要同时站的板、L.movers 的 v = 上下的升降台。
  //  · '~' 开头的频道 = 掉下去会复位的（一起升的台、追人的岩浆），on[ch] 存的是开始的时间。
  //  · seg.cp === 0 = 这里不存档。seg.py = 往上爬的那种（脚比 py 高就算过了）。
  const BND_CH = [
    { n: '甘榜山路', i: '🌴', c: '#4fae5a', s: '学会踩头、吞人、走碎板' },
    { n: '锡矿工厂', i: '⚙️', c: '#e0a030', s: '输送带、压扁机、大箱子' },
    { n: '火山口', i: '🌋', c: '#ff6b3d', s: '喷火、弹床、岩浆追上来' },
    { n: '夜森林', i: '🌙', c: '#7b6bd6', s: '关灯、电锯、分两路走' },
    { n: '云上天梯', i: '☁️', c: '#3aa6c9', s: '短绳子，全部混在一起' },
    { n: '半夜游乐园', i: '🎡', c: '#e0559a', s: '🦉 木头人。最难的都在这里' },
  ];
  // par = 限时（4 个人），t = 开始那一句，h = 卡住时的提示
  const BND_L2 = [
    { n: '绑在一起', goal: '全部人走进 🚪。试试 😋 吞掉旁边的人！', h: '◀ ▶ 走，⬆ 跳。坑要跑起来再跳' },
    { n: '踩头上墙', goal: '墙太高：一个人当垫脚，其他人踩头上去', h: '最下面的人按住 ⬆ 就会沿着绳子爬上去' },
    { n: '吞了再吐', goal: '😋 吞队友 → 按住拖着瞄准 → 放手吐过去', h: '吐过去的人站稳，其他人跳起来按住 ⬆ 就被拉过去' },
    { n: '刺刺的路', goal: '地上有刺，碰到全队重来。喊「一二三跳」', h: '小岛很窄：前面的人先跳走，后面才有位' },
    { n: '胖子压板', goal: '🔴 要胖子（吞了人）才压得下，🟢 要有人站着', h: '🟢 门后面还有一块板：过去的人站上去，让最后一个过' },
    { n: '会碎的桥', goal: '木板踩了一下就碎！不要停，一起冲', h: '板碎了等 2 秒会长回来。靠近一点再一起跑' },
    { n: '等船过河', goal: '船靠岸一起上，下船还有碎板和刺', h: '最后一个上船的人喊「上了」' },
    { n: '山路大考', goal: '钥匙、大坑、逆风、碎板，全部来一次', h: '钥匙在上面：把队友往上吐' },
    { n: '倒着走的带', goal: '输送带会把你送去刺那边，一直走不要停', h: '带上跳比较远还是比较近？逆着走就早一点跳' },
    { n: '压扁机', goal: '灯变红就会压下来。抬起来才冲过去', h: '不用一次全部过：绳子够长，分两批' },
    { n: '推大箱子', goal: '人够多才推得动。推进坑里就变成桥', h: '全部人贴着箱子按住 ▶，数字够了就会动' },
    { n: '一起升', goal: '全部人站上升降台，它才会动', h: '台上挤一点，少一个都不会升' },
    { n: '同时站', goal: '每一块板都有人站，门才开', h: '有人要留在后面那块，不用怕，门开了就一直开' },
    { n: '三秒门', goal: '踩了板，门只开几秒。大家先靠近再踩', h: '最后面的人去踩，踩了马上跑' },
    { n: '夜班', goal: '箱子、压扁机、输送带，一直做到放工', h: '压扁机旁边有安全的空位，可以停一下' },
    { n: '工厂大考', goal: '一条龙走到底，存档点很少', h: '走得慢没关系，不要有人自己先冲' },
    { n: '喷火口', goal: '火停的时候才过。红光 = 马上要喷', h: '两个火口中间有位置站' },
    { n: '弹床', goal: '弹床弹很高，弹起来往右飞上去', h: '按住 ▶ 走上弹床就会飞上去' },
    { n: '岩浆追上来', goal: '全部人进去，门就关，岩浆往上涨。快爬！', h: '先上去的人站稳，下面的按住 ⬆ 爬绳子' },
    { n: '岩浆河', goal: '船在岩浆上，掉下去就熟了', h: '船上靠中间站' },
    { n: '快逃', goal: '后面有大石头滚来！一直跑，不要回头', h: '看到坑就跳，绳子会拉后面的人' },
    { n: '碎板烧烤', goal: '碎板下面是岩浆，旁边还会喷火', h: '等火刚停，全部人一起冲' },
    { n: '火山烟囱', goal: '烟囱很高，岩浆更快。踩头、弹床都要用', h: '踩头那层：最下面的人等大家上去再爬绳子' },
    { n: '火山大考', goal: '逃命、烟囱、喷火，一口气走完', h: '存档点前先等齐人' },
    { n: '关灯', goal: '只有一个人有灯。跟着他，听他讲', h: '过了存档点，灯会换人拿' },
    { n: '电锯树林', goal: '电锯上上下下，升上去就从下面过', h: '看准一支过一支' },
    { n: '转转大锤', goal: '大锤一直转，会把人打飞。转上去才过', h: '打飞了也不用怕，按住 ⬆ 爬回来' },
    { n: '分开走', goal: '绳子剪断！🔴 走上面，🔵 走下面，互相开门', h: '你站的板是帮对面开门的，等他们全部过了才走' },
    { n: '巡逻的锯', goal: '锯子在地上跑来跑去，跳过去', h: '它来的时候跳，不要跟它同方向跑' },
    { n: '摸黑碎桥', goal: '关灯 + 碎板 + 电锯。拿灯的人喊', h: '拿灯的走中间，大家看得最多' },
    { n: '两条命路', goal: '又剪断了！这次两条路都有机关', h: '上面的人看得到下面，帮他们喊' },
    { n: '森林大考', goal: '关灯、分路、大锤、电锯，全部来', h: '慢慢来，这关没有人一次过' },
    { n: '短绳子', goal: '绳子变短了！要贴着走、贴着跳', h: '喊「一二三」一起跳，不然会被拉回来' },
    { n: '吹上天', goal: '风会把瘦的人吹上去，胖子吹不动', h: '不要吞人，走进风里就会飞' },
    { n: '天梯', goal: '一层一层往上，掉下去就从头爬', h: '升降台来了才站上去' },
    { n: '短绳大锤', goal: '短绳子 + 大锤 + 碎板', h: '两个两个过，不要全部挤在一起' },
    { n: '天空分路', goal: '分两路，还要跟时间赛跑', h: '先讲好谁按哪一块板' },
    { n: '黑烟囱', goal: '关灯，岩浆还在涨。拿灯的人先上', h: '拿灯的人不要冲太快，下面看不到' },
    { n: '长征', goal: '很长很长，存档点离得远', h: '累了就在存档点休息一下' },
    { n: '最后一步', goal: '学过的全部都在这里。走完就是传说', h: '你们已经走到这里了，一定可以' },
    { n: '木头人', goal: '🦉 睁眼 = 不要动！闭眼才可以走', h: '地上变红就放手。被绳子拉动不算' },
    { n: '鬼屋', goal: '关灯 + 木头人 + 电锯。拿灯的人喊「停」', h: '拿灯的人看得到猫头鹰，他喊停大家就停' },
    { n: '碰碰锤', goal: '大锤一个接一个，打飞了就爬回来', h: '大锤转上去那一下才走，一次两个人' },
    { n: '云霄飞车', goal: '大石头追三次，一次比一次快', h: '前面的人一直跳，不要等；绳子会拉后面的人' },
    { n: '三条岔路', goal: '绳子剪断三次。互相开门，不要丢下谁', h: '过了门先不要跑，看对面的人过了没有' },
    { n: '鬼塔', goal: '关灯爬三座塔，岩浆越来越快', h: '踩头那层最花时间：下面的人先站好' },
    { n: '通宵', goal: '最长的一关，慢慢来，不要急', h: '每过一个存档点，休息一下再走' },
    { n: '打烊', goal: '最后一关！走出去，你们就是传说', h: '你们已经走到这里了，一定可以' },
  ];

  // ───── 关卡 ─────
  function bndBuild2(lv, n) {
    const L = { v: 2, solids: [], plates: [], doors: [], movers: [], winds: [], signs: [], segs: [], haz: [], tiles: [], belts: [], springs: [], fans: [], crates: [], multi: [], splits: [], decos: [], key: null, exit: null, spawn: null, kill: 0, rk: 1, dark: 0, ch: Math.floor(lv / 8), coin: null };
    let x = 0, fy = 0, minF = 0, maxF = 0, uid = 0; const pad = 92 + 13 * n, BOT = 1300;
    const S = (o) => (L.solids.push(o), o), ground = (a, y, w) => S({ x: a, y, w, h: BOT - y });
    const flat = len => { ground(x, fy, len); x += len; }, lift = h => { fy -= h; minF = Math.min(minF, fy); maxF = Math.max(maxF, fy); };
    const sign = (t, dx = 0, dy = 0) => L.signs.push({ x: x + dx, y: fy + dy, t }), seg = o => { L.segs.push(o); return o; }, hz = o => { L.haz.push(o); return o; }, nc = o => (o.cp = 0, o);
    const gate = (o, H = 170) => { L.doors.push({ x, y: fy - H, w: 26, h: H, open: 0, ...o }); S({ x: x - 6, y: fy - 900, w: 38, h: 900 - H, frame: 1 }); return L.doors.length - 1; };
    const big = n >= 6 ? 1 : 0, few = n <= 3 ? 1 : 0;
    S({ x: -400, y: -2600, w: 400, h: 2600 + BOT, edge: 1 }); L.spawn = { x: 70, y: 0 }; flat(pad + 90);
    const P = {
      hop(h) { lift(h); flat(140); }, down(h) { lift(-h); flat(140); }, pit(w) { x += w; flat(150); }, rest(w) { flat(w || 60); },
      // 刺 / 岩浆坑：ws = 每个坑多宽，isl = 中间的小岛多宽
      spk(ws, isl = 56, k = 'spk', o = {}) { isl += Math.max(0, n - 4) * 9; flat(pad); if (o.sign) sign(o.sign, -100); const a = x; ws.forEach((w, j) => { hz({ k, x, y: fy + 24, w, h: 60 }); S({ x, y: fy + 62, w, h: BOT - fy - 62, low: 1 }); x += w; if (j < ws.length - 1) flat(isl); }); seg({ k: 'run', wx: a - 24, x0: a - pad, x1: x + 14, ax: x + 40, ay: fy, ...o }); flat(pad + 20); },
      stack(h = 112, o = {}) { flat(pad); if (o.sign) sign(o.sign, -110); const wx = x; lift(h); seg({ k: 'stack', bx: wx - 17, rx: wx - 17, h, x0: wx - pad, x1: wx + 22, ax: wx + 52, ay: fy, ...o }); flat(pad + 60); },
      tossUp(o = {}) { flat(pad + 30); if (o.sign) sign(o.sign, -150); const wx = x; lift(150); seg({ k: 'toss', fx: wx - 70, aim: { dx: 112, up: 192 }, rx: wx - 30, x0: wx - pad, x1: wx + 20, ax: wx + 50, ay: fy, ...o }); flat(pad + 60); },
      tossGap(o = {}) { flat(pad + 20); if (o.sign) sign(o.sign, -120); const e = x; x += 185; if (o.lav) { hz({ k: 'lav', x: e, y: fy + 120, w: 185, h: 60 }); S({ x: e, y: fy + 160, w: 185, h: BOT - fy - 160, low: 1 }); } seg({ k: 'toss', fx: e - 22, aim: { dx: 122, up: 52 }, rx: e - 20, x0: e - pad, x1: e + 185 + 14, ax: e + 185 + 46, ay: fy, ...o }); flat(pad + 60); },
      heavy(o = {}) { flat(pad); if (o.sign) sign(o.sign, -70); const hp = x + 34, ch = 'h' + uid++; flat(130); L.plates.push({ x: hp, y: fy, w: 60, heavy: 1, ch }); const di = gate({ ch, latch: 1 }); seg({ k: 'heavy', hp, di, x0: hp - pad, x1: x + 36, ax: x + 70, ay: fy, ...o }); flat(pad + 90); },
      plate(o = {}) { flat(pad); if (o.sign) sign(o.sign, -60); const p1 = x - 50, ch = 'p' + uid++; L.plates.push({ x: p1, y: fy, w: 52, ch }); flat(40); const dx = x, di = gate({ ch }); if (o.haz) hz({ k: 'saw', x: dx + 62, y0: fy - 190, y1: fy - 16, r: 20, T: 2.7, ph: 0 }); flat(o.haz ? 170 : 110); const p2 = dx + 26 + (o.haz ? 130 : 70); L.plates.push({ x: p2, y: fy, w: 52, ch }); seg({ k: 'plate', p1, p2, dx, di, ch, x0: p1 - pad, x1: dx + 36, ax: p2 + 52, ay: fy, ...o }); flat(pad + 90); },
      wind(o = {}) { flat(pad); if (o.sign) sign(o.sign, -90); const w0 = x; flat(130); L.winds.push({ x: w0, y: fy - 300, w: 130, h: 300 }); seg({ k: 'wind', w0, w1: w0 + 130, rx: w0 - 24, x0: w0 - pad, x1: w0 + 142, ax: w0 + 172, ay: fy, ...o }); flat(pad + 80); },
      ride(o = {}) { flat(pad + 40); if (o.sign) sign(o.sign, -100); const ea = x, mw = 104 + 16 * n, wp = mw + (o.far || 330); L.movers.push({ x0: ea, x1: ea + wp - mw, y: fy, w: mw, h: 22, pause: 3, spd: o.spd || 120, x: ea, dx: 0, dy: 0 }); if (o.lav) { hz({ k: 'lav', x: ea, y: fy + 84, w: wp, h: 60 }); S({ x: ea, y: fy + 124, w: wp, h: BOT - fy - 124, low: 1 }); } if (o.jets) for (let j = 0; j < o.jets; j++) hz({ k: 'jet', x: ea + mw + 70 + j * 130, y: fy + 84, w: 30, h: 210, T: 3.4, on: 1.1, ph: j * 1.3, off: 1 }); x += wp; seg({ k: 'ride', mi: L.movers.length - 1, ea, eb: x, x0: ea - pad, x1: x + 12, ax: x + 44, ay: fy, ...o }); flat(pad + 70); },
      key(o = {}) { flat(pad + 60); if (o.sign) sign(o.sign, -150); const fx = x - 110; L.key = { x: fx + 70, y: fy - 190 }; flat(70); const di = gate({ ch: 'lock', latch: 1, lock: 1 }); seg({ k: 'key', fx, aim: { dx: 70, up: 176 }, di, x0: fx - pad, x1: x + 36, ax: x + 70, ay: fy, ...o }); flat(pad + 90); },
      // 会碎的板：cnt 块，gp = 中间的缝。lav = 下面是岩浆；safe = 下面是浅浅的地，掉了自己跳上来
      crumb(cnt, o = {}) { flat(pad); if (o.sign) sign(o.sign, -100); const a = x, w = o.w || 62, gp = o.gp || 0, tot = cnt * w + (cnt - 1) * gp; for (let j = 0; j < cnt; j++) L.tiles.push({ x: a + j * (w + gp), y: fy, w, h: 18, life: (o.life || 0.62) + 0.07 * n, back: 2.2, c: 0, gone: 0 }); if (o.safe) S({ x: a, y: fy + 66, w: tot, h: BOT - fy - 66, low: 1 }); if (o.lav) { hz({ k: 'lav', x: a, y: fy + 110, w: tot, h: 60 }); S({ x: a, y: fy + 150, w: tot, h: BOT - fy - 150, low: 1 }); } if (o.jet) for (let j = 0; j < o.jet; j++) hz({ k: 'jet', x: a + tot * (j + 1) / (o.jet + 1), y: fy + 100, w: 30, h: 230, T: 3.6, on: 1, ph: j * 0.5, off: 1 }); if (o.saw) hz({ k: 'saw', x: a + tot / 2, y0: fy - 170, y1: fy - 22, r: 24, T: 3, ph: 0 }); x += tot; seg({ k: 'crumb', wx: a - 22, x0: a - pad, x1: x + 14, ax: x + 40, ay: fy, tl: tot, ...o }); flat(pad + 20); },
      belt(w, v, ws = 0, o = {}) { flat(pad); if (o.sign) sign(o.sign, -100); const a = x, sp = () => { hz({ k: 'spk', x, y: fy + 24, w: ws, h: 60 }); S({ x, y: fy + 62, w: ws, h: BOT - fy - 62, low: 1 }); x += ws; }; if (ws && v < 0) sp(); L.belts.push({ x, y: fy, w, v }); flat(w); if (ws && v > 0) sp(); seg({ k: 'run', wx: a - 24, x0: a - pad, x1: x + 14, ax: x + 40, ay: fy, ...o }); flat(pad + 20); },
      haz(w, f, o = {}) { flat(pad); if (o.sign) sign(o.sign, -100); const a = x; if (o.bridge) { S({ x: a, y: fy, w, h: 26, thin: 1 }); x += w; } else flat(w); f(a, fy); seg({ k: 'run', wx: a - 24, x0: a - pad, x1: x + 14, ax: x + 40, ay: fy, ...o }); flat(pad + 20); },
      spring(h = 175, o = {}) { flat(pad); if (o.sign) sign(o.sign, -100); const sx = x - 46; L.springs.push({ x: sx, y: fy, w: 60, v: Math.sqrt(2 * BND.G * (h + 52)) }); const wx = x; lift(h); seg({ k: 'spring', sx, rx: sx, h, x0: wx - pad, x1: wx + 22, ax: wx + 52, ay: fy, ...o }); flat(pad + 50); },
      fan(h = 230, o = {}) { flat(pad); if (o.sign) sign(o.sign, -100); const a = x, w = 110; flat(w); L.fans.push({ x: a, y: fy - h - 90, w, h: h + 90 }); const wx = x; lift(h); seg({ k: 'fan', fx: a + w / 2, wx: a - 30, h, x0: a - pad, x1: wx + 22, ax: wx + 52, ay: fy, ...o }); flat(pad + 50); },
      crate(o = {}) { flat(pad + 20); if (o.sign) sign(o.sign, -110); const w = 190, h = 104, c0 = x + 20, run = o.run || 170; flat(20 + w + run - 8); const px = x; x += w + 6; const ch = 'c' + uid++; L.crates.push({ x: c0, x0: c0, x1: px + 3, y: fy, w, h, need: Math.max(2, Math.ceil(n * 0.6)), ch, sink: 0, k: 0 }); seg({ k: 'crate', ci: L.crates.length - 1, x0: c0 - pad, x1: x + 14, ax: x + 40, ay: fy, ch, ...o }); flat(pad + 20); },
      allUp(h = 210, o = {}) { flat(pad); if (o.sign) sign(o.sign, -100); const w = 96 + 16 * n, a = x, ch = '~l' + uid++; flat(w); L.movers.push({ v: 1, x: a, x0: a, x1: a, y0: fy - 4, y1: fy - h, y: fy - 4, w: w - 2, h: 16, spd: 95, pause: 4, ch, all: 1, dx: 0, dy: 0, ow: 1 }); if (o.haz) o.haz(a, w, fy, h); const wx = x; lift(h); seg({ k: 'lift', mi: L.movers.length - 1, a, w, h, ch, x0: a - pad, x1: wx + 20, ax: wx + 50, ay: fy, ...o }); flat(pad + 50); },
      multi(o = {}) { const K = Math.min(o.m || 4, n), ch = 'm' + uid++, ps = []; flat(pad - 40); if (o.sign) sign(o.sign, -60); const a = x; for (let j = 0; j < K; j++) { const up = o.up && j % 2 ? 62 : 0; flat(34); if (up) { ground(x, fy - up, 72); x += 72; } else flat(72); if (o.haz && j) { const q = x - 72 - 17; const TT = o.hT || 2.9; if (o.haz === 'jet') hz({ k: 'jet', x: q, y: fy, w: 24, h: 190, T: TT, on: 1, ph: -j * 0.5 }); else if (o.haz === 'cr') hz({ k: 'cr', x: q, y: fy, w: 30, T: TT, ph: -j * 0.5, up: 175 }); else hz({ k: 'saw', x: q, y0: fy - 200, y1: fy - 14, r: 17, T: TT, ph: -j * 0.18 }); } ps.push(L.plates.length); L.plates.push({ x: x - 36, y: fy - up, w: 50, ch: ch + '_' + j, mu: 1 }); } flat(60); L.multi.push({ ps, ch }); const di = gate({ ch, latch: 1, many: K }); seg({ k: 'multi', ps, di, ch, x0: a - 40, x1: x + 36, ax: x + 66, ay: fy, ...o }); flat(pad + 80); },
      rush(len, o = {}) { const ch = 'r' + uid++; flat(pad); if (o.sign) sign(o.sign, -60); const px = x - 40; L.plates.push({ x: px, y: fy, w: 56, ch, rush: 1 }); const a = x; if (o.f) o.f(a, fy, len, P); else flat(len); const di = gate({ ch, hold: (o.T || 1.5) + len / 200 + 0.1 * n, rush: 1 }); seg({ k: 'rush', px, di, a, x0: px - pad, x1: x + 36, ax: x + 64, ay: fy, ...o }); flat(pad + 70); },
      // 剪断绳子分两路：🔴（前一半的人）走上面，🔵 走下面，互相踩板开门
      split(o = {}) { flat(pad + 40); sign('✂️ 🔴上 🔵下', -140); const sx = x - 52, U = 170; L.springs.push({ x: sx, y: fy, w: 60, v: Math.sqrt(2 * BND.G * (U + 52)) }); const xg = x, top = fy - U, len = o.len || 860; L.sp = L.sp || 0; const ids = [0, 1, 2].map(j => 's' + uid + '_' + j); uid++;
        S({ x: xg, y: fy - 146, w: 18, h: 146, only: 1 }); S({ x: xg, y: top - 1400, w: 18, h: 1400, only: 0 }); S({ x: xg, y: top, w: len, h: 24, thin: 1 });
        const door = (dx, lo, ch) => { L.doors.push({ x: xg + dx, y: lo ? fy - 146 : top - 170, w: 26, h: lo ? 146 : 170, open: 0, ch }); if (!lo) S({ x: xg + dx - 6, y: top - 560, w: 38, h: 390, frame: 1 }); return L.doors.length - 1; }, plate = (dx, lo, ch) => { L.plates.push({ x: xg + dx, y: lo ? fy : top, w: 52, ch, sp: 1 }); return xg + dx; };
        flat(len); const f = len / 860, it = [{ g: 0, px: plate(150 * f, 0, ids[0]), di: door(230 * f, 1, ids[0]) }, { g: 1, px: plate(400 * f, 1, ids[1]), di: door(480 * f, 0, ids[1]) }, { g: 0, px: plate(650 * f, 0, ids[2]), di: door(730 * f, 1, ids[2]) }]; if (o.f) o.f(xg, fy, top, len, f);
        seg({ k: 'split', sx, xg, xe: xg + len, top, it, U, x0: xg - pad, x1: xg + len + 46, ax: xg + len + 70, ay: fy, cut: 1, ...o }); flat(pad + 110 + 10 * n); },
      // 往上爬：hs = 每一层怎样上（hop 跳 / stack 踩头 / spring 弹床 / lift 升降台），chase = 岩浆涨多快
      tower(hs, o = {}) { flat(pad); if (o.sign) sign(o.sign, -100); const ch = '~c' + uid++, W = o.W || 330 + 14 * n, X = x; if (o.chase) { L.doors.push({ x: X, y: fy - 170, w: 26, h: 170, open: 1, ch, shut: 1 }); } const HT = hs.reduce((s, k) => s + { hop: 80, stack: 118, spring: 165, lift: 200 }[k], 0) + 80; S({ x: X - 6, y: fy - HT - 300, w: 38, h: HT + 130, frame: 1 });
        seg({ k: 'run', wx: X - 30, x0: X - pad, x1: X + 36, ax: X + 74, ay: fy, c: 60 }); const base = fy; ground(X, fy, W); let y = fy, side = 0; const pw = 176 + 9 * n, PL = (s, yy) => ({ a: s ? X + W - pw : X + 32, b: s ? X + W : X + 32 + pw, y: yy }); let prev = { a: X + 32, b: X + W, y: fy };
        hs.forEach((how, j) => { const last = j === hs.length - 1, h = { hop: 80, stack: 118, spring: 165, lift: 200 }[how]; side = last ? 1 : j % 2 ? 1 : 0; y -= h; const p = PL(side, y); S({ x: p.a, y, w: p.b - p.a, h: 16, ow: 1, plank: 1 }); const oa = Math.max(p.a, prev.a), ob = Math.min(p.b, prev.b), jx = (oa + ob) / 2; const spx = jx + ((prev.a + prev.b) / 2 > jx ? 52 : -52); if (how === 'spring') L.springs.push({ x: spx, y: prev.y, w: 56, v: Math.sqrt(2 * BND.G * (h + 44)) }); let mi = -1; if (how === 'lift') { const lw = 90 + 8 * n; L.movers.push({ v: 1, x: jx - lw / 2, y0: prev.y - 4, y1: y - 2, y: prev.y - 4, w: lw, h: 14, spd: 80, pause: 1.6, dx: 0, dy: 0, ow: 1 }); mi = L.movers.length - 1; }
          if (how === 'spring' && j) { const q = L.segs[L.segs.length - 1]; q.ax = jx; q.c = 24; } // 等人的地方不要站在弹床上
          const s = seg({ k: 'up', how, jx, spx, mi, py: y, xr: X + W + 8, x0: X, x1: X + W, ax: (p.a + p.b) / 2, c: pw - 70, ay: y, cp: 0, h, pa: prev.a, pb: prev.b }); if (o.cps && o.cps.includes(j)) delete s.cp; if (o.saw && o.saw.includes(j)) hz({ k: 'pat', x0: p.a + 26, x1: p.b - 26, y: y - 10, r: 17, spd: 90, ph: 0 }); prev = p; });
        if (o.chase) hz({ k: 'rise', x: X + 26, w: W - 26, y0: fy + (n < 4 ? 120 : 60), y1: y + 30, v: o.chase * (n === 2 ? 0.75 : n === 3 ? 0.85 : 1), ch, dl: 1.2, tx: X + 40, bot: fy }); x = X + W; lift(base - y + 80); L.segs[L.segs.length - 1].top = fy; seg({ k: 'run', wx: x - 40, x0: x - 60, x1: x + 20, ax: x + 50, ay: fy }); flat(pad + 60); L.tower = 1; void HT; },
      // 后面有东西追：f 里面摆路
      chase(v, f, o = {}) { flat(pad); if (o.sign) sign(o.sign, -100); const ch = '~c' + uid++, X = x; seg({ k: 'run', wx: X - 30, x0: X - pad, x1: X + 10, ax: X + 40, ay: fy, c: 60 }); flat(pad + 60); const H = hz({ k: 'wall', x0: X - 420, x1: 0, v, ch, dl: 1, tx: X + 30, y: fy, kind: o.kind || 'rock' }); f(); flat(60); const g = x; flat(60); H.x1 = g - 40; seg({ k: 'chase', x0: X, x1: g + 20, ax: g + 50, ay: fy, h: H }); flat(pad); },
      // 🦉 木头人：猫头鹰睁眼的时候，自己站在地上走 = 被抓到（被绳子拉动不算）。f 里面摆路
      eye(f, o = {}) { flat(pad); if (o.sign) sign(o.sign, -110); const a = x, y = fy; f(); hz({ k: 'eye', x0: a, x1: x, y, T: o.T || 4.6, on: o.on || 1.4, ph: 0, soft: o.soft }); seg({ k: 'run', wx: x - 20, x0: a - 20, x1: x + 14, ax: x + 44, ay: fy }); flat(pad + 20); },
      coin(dx, up) { if (!L.coin) L.coin = { x: x + dx, y: fy - up }; },
      exit() { flat(50); const w = 120 + 14 * n; L.exit = { x, y: fy - 150, w, h: 150 }; seg({ k: 'exit', x0: x - 80, x1: 1e9, ex: x + w / 2, ax: x + 20, ay: fy }); flat(w + 90); },
    };
    // 机关的小工具：在 a 开始的一段地上摆
    const saw = (X, T = 2.6, ph = 0, r = 26, o = {}) => hz({ k: 'saw', x: X, y0: fy - 190, y1: fy - r * 0.7, r, T, ph, ...o }), pat = (a, b, spd = 110, ph = 0, o = {}) => hz({ k: 'pat', x0: a, x1: b, y: fy - 11, r: 19, spd, ph, ...o });
    const jet = (X, T = 3, on = 1.1, ph = 0, o = {}) => hz({ k: 'jet', x: X, y: fy, w: 34, h: 190, T, on, ph, ...o }), cr = (X, T = 2.8, ph = 0, o = {}) => hz({ k: 'cr', x: X, y: fy, w: o.w || 74, T, ph, up: 175, ...o }), pen = (X, T = 2.4, ph = 0, o = {}) => hz({ k: 'pen', x: X, R: 88, r: 20, dir: -1, T, ph, ...o, y: fy - (o.R || 88) - (o.r || 20) + 2 });
    const SP1 = (X, y, top, len, f) => { hz({ k: 'saw', x: X + 580 * f, y0: y - 124, y1: y - 14, r: 19, T: 2.2, ph: 0 }); hz({ k: 'jet', x: X + 310 * f, y: top, w: 30, h: 130, T: 2.3, on: 1, ph: 0 }); }, SP2 = (X, y, top, len, f) => { hz({ k: 'jet', x: X + 580 * f, y, w: 30, h: 120, T: 2.3, on: 1, ph: 0 }); hz({ k: 'saw', x: X + 310 * f, y0: top - 150, y1: top - 16, r: 22, T: 2.2, ph: 0 }); hz({ k: 'pat', x0: X + 790 * f, x1: X + 900 * f, y: top - 11, r: 17, spd: 85, ph: 0 }); };
    const LV = [
      // ── 第 1 章 甘榜山路 ──
      () => { sign('◀ ▶ 走　⬆ 跳', -150); P.hop(44); sign('😋 吞 / 吐', -90); P.pit(92); P.down(44); P.coin(-60, 150); P.exit(); L.gag = 1; },
      () => { P.stack(112, { sign: '🧍⬆🧍' }); P.pit(100); P.coin(-70, 170); P.stack(); P.hop(60); P.exit(); },
      () => { P.tossUp({ sign: '😋➡🤮⬆' }); P.hop(40); P.tossGap({ sign: '🤮➡' }); P.coin(-90, 172); P.exit(); },
      () => { P.spk([80], 60, 'spk', { sign: '⚠️ 刺！' }); P.spk([96, 100], 74); P.stack(); P.coin(-60, 172); P.spk([110, 100, 110], 60); P.exit(); },
      () => { P.heavy({ sign: '🔴 = 胖子' }); P.spk([100, 96], 60); P.plate({ sign: '🟢 站着' }); P.stack(); P.coin(-90, 172); P.plate(); P.spk([104, 100, 104], 58); P.plate({ cp: 0 }); P.exit(); },
      () => { P.crumb(2, { sign: '踩了会碎！', safe: 1 }); P.crumb(3); P.stack(); P.crumb(4, { w: 58 }); P.coin(-90, 172); P.crumb(3, { gp: 76, w: 56 }); P.spk([104, 100], 60); P.crumb(5, { w: 58, cp: 0 }); P.exit(); },
      () => { P.ride({ sign: '⛵ 等船' }); P.spk([104, 100], 56); P.ride({ far: 380, spd: 150, cp: 0 }); P.crumb(4); P.coin(-80, 172); P.plate(); P.spk([104, 100, 104], 56); P.ride({ far: 380, spd: 150, cp: 0 }); P.exit(); },
      () => { P.key({ sign: '🤮⬆🔑' }); P.tossGap(); P.spk([108, 100, 108], 54, 'spk', { cp: 0 }); P.wind({ sign: '🌬️ 胖子不怕' }); P.coin(-90, 172); P.crumb(4, { gp: 0, cp: 0 }); P.stack(); P.ride({ far: 360, spd: 140 }); P.plate(); P.spk([106, 104, 106], 54); P.crumb(5, { w: 58, cp: 0 }); P.exit(); },
      // ── 第 2 章 锡矿工厂 ──
      () => { P.belt(220, -90, 0, { sign: '◀◀ 逆着走' }); P.belt(200, 130, 96, { sign: '▶▶ 小心前面' }); P.belt(240, -120, 0, { cp: 0 }); P.spk([104, 100], 60); P.coin(-80, 172); P.belt(170, 150, 104); P.stack(); P.belt(230, -120, 0, { cp: 0 }); P.spk([108, 104], 54, 'spk', { cp: 0 }); P.belt(200, 140, 106); P.crumb(4, { cp: 0 }); P.spk([106, 104, 106], 54); P.exit(); },
      () => { P.haz(90, a => cr(a + 45, 3, 0, { soft: 1 }), { sign: '试试：只会弹开' }); P.haz(90, a => cr(a + 45, 2.8)); P.haz(176, a => { cr(a + 44, 2.8); cr(a + 132, 2.8, 0.5); }); P.coin(-80, 172); P.belt(190, -90, 0, { cp: 0 }); P.haz(176, a => { cr(a + 44, 2.8); cr(a + 132, 2.8, -0.45); }); P.spk([106, 104], 54); P.haz(320, a => { cr(a + 44, 3.3); cr(a + 160, 3.3, -0.6); cr(a + 276, 3.3, -1.2); }); P.belt(200, 140, 104, { cp: 0 }); P.haz(176, a => { cr(a + 44, 2.6); cr(a + 132, 2.6, -0.4); }, { cp: 0 }); P.stack(); P.spk([106, 104, 106], 54); P.exit(); },
      () => { P.crate({ sign: '🫷 一起推' }); P.spk([104, 104], 56); P.crate({ run: 240, cp: 0 }); P.coin(-80, 172); P.haz(90, a => cr(a + 45, 2.5)); P.stack(); P.crate({ run: 220 }); P.haz(176, a => { cr(a + 44, 2.5); cr(a + 132, 2.5, 1.2); }, { cp: 0 }); P.multi({ m: 4, haz: 'cr', hT: 3.2 }); P.haz(176, a => { cr(a + 44, 2.6); cr(a + 132, 2.6, -0.4); }, { cp: 0 }); P.crate({ run: 240, cp: 0 }); P.spk([106, 104, 106], 54); P.exit(); },
      () => { P.allUp(200, { sign: '全部人站上来' }); P.haz(176, a => { cr(a + 44, 2.6); cr(a + 132, 2.6, 1.3); }); P.allUp(230, { cp: 0 }); P.coin(-80, 172); P.crumb(4); P.allUp(210); P.spk([108, 104], 54); P.multi({ m: 4, haz: 'cr', hT: 3 }); P.allUp(210, { cp: 0 }); P.belt(200, 140, 104); P.spk([106, 104, 106], 54); P.haz(176, a => { cr(a + 44, 2.6); cr(a + 132, 2.6, -0.4); }, { cp: 0 }); P.exit(); },
      () => { P.multi({ m: 3, sign: '👣 每块都要人' }); P.belt(200, 130, 100); P.multi({ m: 4, up: 1 }); P.coin(-80, 172); P.haz(90, a => cr(a + 45, 2.4), { cp: 0 }); P.heavy(); P.multi({ m: 5, up: 1 }); P.multi({ m: 5, haz: 'cr', hT: 2.7 }); P.belt(200, -110, 0, { cp: 0 }); P.multi({ m: 5, haz: 'cr', hT: 2.5 }); P.spk([106, 104, 106], 54); P.haz(176, a => { cr(a + 44, 2.6); cr(a + 132, 2.6, -0.4); }, { cp: 0 }); P.exit(); },
      () => { P.rush(200, { sign: '⏱ 踩了就跑' }); P.rush(330, { f: (a, y) => { flat(110); hz({ k: 'spk', x, y: fy + 24, w: 100, h: 60 }); S({ x, y: fy + 62, w: 100, h: BOT - fy - 62, low: 1 }); x += 100; flat(120); } }); P.coin(-80, 172); P.crate(); P.rush(300, { T: 2, f: () => { const a = x; flat(300); L.belts.push({ x: a + 20, y: fy, w: 200, v: -70 }); } }); P.belt(210, 140, 104); P.rush(330, { T: 1.6, cp: 0, f: () => { flat(110); hz({ k: 'spk', x, y: fy + 24, w: 104, h: 60 }); S({ x, y: fy + 62, w: 104, h: BOT - fy - 62, low: 1 }); x += 104; flat(116); } }); P.multi({ m: 4, haz: 'cr', hT: 2.9 }); P.rush(330, { T: 1.5, cp: 0, f: () => { flat(110); hz({ k: 'spk', x, y: fy + 24, w: 104, h: 60 }); S({ x, y: fy + 62, w: 104, h: BOT - fy - 62, low: 1 }); x += 104; flat(116); } }); P.haz(176, a => { cr(a + 44, 2.6); cr(a + 132, 2.6, -0.4); }, { cp: 0 }); P.spk([106, 104, 106], 54); P.exit(); },
      () => { P.crate(); P.haz(176, a => { cr(a + 44, 2.5); cr(a + 132, 2.5, 1.25); }, { cp: 0 }); P.allUp(220); P.belt(230, -110, 0, { cp: 0 }); P.multi({ m: 4, up: 1 }); P.coin(-80, 172); P.spk([108, 106, 108], 52, 'spk', { cp: 0 }); P.rush(260); P.multi({ m: 5, haz: 'cr', hT: 2.5 }); P.belt(200, 150, 108, { cp: 0 }); P.haz(176, a => { cr(a + 44, 2.6); cr(a + 132, 2.6, -0.4); }, { cp: 0 }); P.exit(); },
      () => { P.belt(180, 150, 108, { cp: 0 }); P.haz(176, a => { cr(a + 44, 2.3); cr(a + 132, 2.3, 1.1); }, { cp: 0 }); P.crate(); P.multi({ m: 5, haz: 'cr', hT: 2.5 }); P.allUp(230, { cp: 0 }); P.crumb(4, { cp: 0 }); P.stack(); P.coin(-80, 172); P.rush(260, { cp: 0 }); P.ride({ far: 380, spd: 160, cp: 0 }); P.haz(90, a => cr(a + 45, 2.1)); P.multi({ m: 5, haz: 'cr', hT: 2.4, cp: 0 }); P.spk([106, 104, 106], 54); P.haz(176, a => { cr(a + 44, 2.6); cr(a + 132, 2.6, -0.4); }, { cp: 0 }); P.exit(); },
      // ── 第 3 章 火山口 ──
      () => { P.haz(90, a => jet(a + 45, 3, 1.1, 0, { soft: 1 }), { sign: '试试：只会弹开' }); P.haz(90, a => jet(a + 45, 2.8, 1.1)); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, 1.4); }); P.coin(-80, 172); P.spk([104, 104], 56, 'lav', { cp: 0 }); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, -0.45); }); P.stack(); P.haz(290, a => { jet(a + 40, 3.3, 1); jet(a + 145, 3.3, 1, -0.5); jet(a + 250, 3.3, 1, -1); }); P.spk([108, 104, 108], 56, 'lav'); P.exit(); },
      () => { P.spring(170, { sign: '🟦 弹上去' }); P.spk([106, 100], 54, 'lav'); P.spring(190); P.coin(-80, 172); P.haz(90, a => jet(a + 45, 2.5, 1.1), { cp: 0 }); P.crumb(4, { lav: 1 }); P.spring(200); P.spk([110, 104, 108], 52, 'lav'); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, -0.45); }); P.spring(210, { cp: 0 }); P.crumb(3, { lav: 1, gp: 76, w: 56, cp: 0 }); P.multi({ m: 4, haz: 'jet' }); P.exit(); },
      () => { P.tower(['hop', 'hop', 'hop', 'hop'], { chase: 16, sign: '🌋 快爬' }); P.coin(-80, 172); P.spk([108, 104], 54, 'lav'); P.tower(['hop', 'stack', 'hop', 'hop'], { chase: 17 }); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, -0.45); }, { cp: 0 }); P.tower(['stack', 'hop', 'hop', 'stack', 'hop'], { chase: 18 }); P.multi({ m: 5, haz: 'jet' }); P.exit(); },
      () => { P.ride({ lav: 1, sign: '🛶 不要掉下去' }); P.haz(176, a => { jet(a + 40, 2.6, 1); jet(a + 136, 2.6, 1, 1.3); }); P.ride({ lav: 1, far: 400, spd: 150, cp: 0 }); P.spk([104, 100, 104], 58, 'lav'); P.coin(-80, 172); P.tossGap({ lav: 1 }); P.ride({ lav: 1, far: 420, spd: 170 }); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, -0.45); }, { cp: 0 }); P.crumb(4, { lav: 1, cp: 0 }); P.spk([110, 106, 110], 50, 'lav'); P.exit(); },
      () => { P.chase(112, () => { flat(200); P.pit(96); P.hop(60); P.pit(100); P.down(60); P.pit(104); flat(120); }, { sign: '🪨 快跑！' }); P.multi({ m: 4, haz: 'jet' }); P.coin(-80, 172); P.stack(); P.chase(122, () => { flat(160); P.hop(70); P.pit(104); flat(60); P.pit(104); P.down(70); P.hop(66); P.pit(100); flat(140); P.pit(106); P.down(66); }); P.spk([108, 106, 108], 52, 'lav'); P.chase(128, () => { flat(160); P.pit(104); P.pit(106); P.hop(72); P.pit(106); P.hop(66); P.down(70); P.pit(104); P.down(68); P.pit(108); flat(110); }); P.multi({ m: 5, haz: 'jet' }); P.spk([110, 106], 52, 'lav', { cp: 0 }); P.exit(); },
      () => { P.crumb(3, { lav: 1 }); P.crumb(4, { lav: 1, jet: 1 }); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, -0.45); }, { cp: 0 }); P.crumb(3, { lav: 1, gp: 76, w: 56 }); P.coin(-80, 172); P.heavy(); P.crumb(4, { lav: 1, jet: 1, cp: 0 }); P.spring(190); P.haz(264, a => { jet(a + 40, 3.3, 1); jet(a + 132, 3.3, 1, -0.45); jet(a + 224, 3.3, 1, -0.9); }); P.crumb(4, { lav: 1, gp: 0, cp: 0 }); P.ride({ lav: 1, far: 400, spd: 165 }); P.multi({ m: 5, haz: 'jet', hT: 2.7 }); P.haz(176, a => { jet(a + 40, 2.7, 1); jet(a + 136, 2.7, 1, -0.45); }, { cp: 0 }); P.exit(); },
      () => { P.tower(['hop', 'spring', 'hop', 'stack', 'hop'], { chase: 18 }); P.coin(-80, 172); P.haz(90, a => jet(a + 45, 2.9, 1), { cp: 0 }); P.spk([108, 104, 108], 52, 'lav'); P.tower(['stack', 'hop', 'spring', 'hop', 'stack', 'hop'], { chase: 19 }); P.multi({ m: 5, haz: 'jet', hT: 2.7 }); P.spk([108, 104, 108], 54, 'lav'); P.haz(176, a => { jet(a + 40, 2.7, 1); jet(a + 136, 2.7, 1, -0.45); }, { cp: 0 }); P.exit(); },
      () => { P.chase(124, () => { flat(160); P.pit(104); P.hop(70); P.pit(104); P.down(70); P.pit(106); flat(100); }, { cp: 0 }); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, -0.45); }, { cp: 0 }); P.multi({ m: 5, haz: 'jet' }); P.coin(-80, 172); P.ride({ lav: 1, far: 420, spd: 170, cp: 0 }); P.crumb(4, { lav: 1, jet: 1, cp: 0 }); P.tower(['hop', 'stack', 'spring', 'hop', 'hop'], { chase: 20 }); P.spk([110, 106, 110], 50, 'lav', { cp: 0 }); P.tossGap({ lav: 1 }); P.exit(); },
      // ── 第 4 章 夜森林 ──
      () => { L.dark = 1; P.spk([90], 60, 'spk', { sign: '🔦 跟着灯' }); P.pit(100); P.stack(); P.spk([104, 100, 104], 56); P.coin(-80, 172); P.plate(); P.crumb(4, { cp: 0 }); P.spk([106, 100], 54); P.ride({ far: 360, spd: 150 }); P.crumb(3, { gp: 76, w: 56, cp: 0 }); P.haz(90, a => jet(a + 45, 2.5, 1.1)); P.spk([108, 106, 108], 52, 'spk', { cp: 0 }); P.plate({ haz: 1 }); P.exit(); },
      () => { P.haz(80, a => saw(a + 40, 2.8, 0, 24, { soft: 1 }), { sign: '试试：只会弹开' }); P.haz(80, a => saw(a + 40, 2.6)); P.haz(180, a => { saw(a + 40, 2.6); saw(a + 140, 2.6, 0.5); }); P.coin(-80, 172); P.spk([106, 104], 54, 'spk', { cp: 0 }); P.haz(180, a => { saw(a + 30, 2.3); saw(a + 90, 2.3, -0.13); saw(a + 150, 2.3, -0.26); }); P.stack(); P.crumb(4, { saw: 1 }); P.haz(180, a => { saw(a + 30, 2.3); saw(a + 90, 2.3, -0.13); saw(a + 150, 2.3, -0.26); }, { cp: 0 }); P.spk([108, 104, 108], 52, 'spk', { cp: 0 }); P.exit(); },
      () => { P.haz(180, a => pen(a + 90, 3), { sign: '🔨 会打飞' }); P.haz(180, a => pen(a + 90, 2.8), { bridge: 1 }); P.plate({ haz: 1 }); P.stack(); P.coin(-80, 172); P.haz(180, a => pen(a + 90, 2.3), { bridge: 1, cp: 0 }); P.crumb(4); P.haz(180, a => { pen(a + 48, 2.4, 0, { R: 44, r: 15 }); pen(a + 142, 2.4, 0.5, { R: 44, r: 15 }); }, { bridge: 1 }); P.belt(200, 130, 104); P.haz(180, a => pen(a + 90, 2.1), { bridge: 1, cp: 0 }); P.haz(180, a => { saw(a + 40, 2.5); saw(a + 140, 2.5, -0.2); }, { cp: 0 }); P.multi({ m: 4, haz: 'saw', hT: 2.8 }); P.plate({ haz: 1, cp: 0 }); P.haz(180, a => { saw(a + 30, 2.4); saw(a + 90, 2.4, -0.13); saw(a + 150, 2.4, -0.26); }, { cp: 0 }); P.spk([106, 104, 106], 54); P.exit(); },
      () => { P.split(); P.spk([106, 104, 106], 54); P.coin(-80, 172); P.stack(); P.split({ f: (X, y, top, len, f) => { hz({ k: 'jet', x: X + 580 * f, y, w: 30, h: 120, T: 2.8, on: 1.1, ph: 0 }); hz({ k: 'jet', x: X + 310 * f, y: top, w: 30, h: 130, T: 2.8, on: 1.1, ph: 1 }); } }); P.haz(180, a => pen(a + 90, 2.3), { bridge: 1 }); P.crumb(4, { cp: 0 }); P.haz(190, a => pat(a + 20, a + 170, 125), { cp: 0 }); P.multi({ m: 5, haz: 'saw', hT: 2.8 }); P.plate({ haz: 1, cp: 0 }); P.haz(180, a => { saw(a + 30, 2.4); saw(a + 90, 2.4, -0.13); saw(a + 150, 2.4, -0.26); }, { cp: 0 }); P.exit(); },
      () => { P.haz(190, a => pat(a + 24, a + 166, 95, 0, { soft: 1 }), { sign: '试试：跳过去' }); P.haz(190, a => pat(a + 20, a + 170, 105)); P.spk([106, 100], 54); P.coin(-80, 172); P.haz(180, a => { pat(a + 20, a + 160, 120); }, { cp: 0 }); P.belt(200, -90); P.haz(190, a => { pat(a + 20, a + 170, 130); saw(a + 95, 2.4, 0, 20); }); P.crumb(4, { saw: 1 }); P.haz(190, a => { pat(a + 20, a + 170, 120); }, { cp: 0 }); P.spk([104, 102, 104], 58); P.multi({ m: 5, haz: 'saw', hT: 2.9 }); P.exit(); },
      () => { L.dark = 1; P.crumb(4); P.haz(180, a => { saw(a + 40, 2.6); saw(a + 140, 2.6, 0.5); }); P.crumb(4, { saw: 1, cp: 0 }); P.coin(-80, 172); P.tossGap(); P.haz(190, a => pat(a + 20, a + 170, 110)); P.crumb(3, { gp: 76, w: 56, cp: 0 }); P.spk([106, 102], 54); P.haz(180, a => pen(a + 90, 2.3), { bridge: 1 }); P.belt(200, 130, 104, { cp: 0 }); P.haz(180, a => { saw(a + 30, 2.3); saw(a + 90, 2.3, -0.13); saw(a + 150, 2.3, -0.26); }, { cp: 0 }); P.exit(); },
      () => { P.split({ len: 980, f: (X, y, top, len, f) => { hz({ k: 'saw', x: X + 290 * f, y0: y - 124, y1: y - 14, r: 19, T: 2.6, ph: 0 }); hz({ k: 'saw', x: X + 310 * f, y0: top - 150, y1: top - 16, r: 22, T: 2.6, ph: 0.4 }); hz({ k: 'jet', x: X + 580 * f, y, w: 30, h: 120, T: 2.6, on: 1, ph: 0 }); } }); P.coin(-80, 172); P.haz(180, a => pen(a + 90, 2.4), { bridge: 1 }); P.split({ len: 980, cp: 0, f: (X, y, top, len, f) => { hz({ k: 'pat', x0: X + 525 * f, x1: X + 625 * f, y: y - 11, r: 17, spd: 80, ph: 0 }); hz({ k: 'jet', x: X + 800 * f, y: top, w: 30, h: 130, T: 2.6, on: 1, ph: 0 }); hz({ k: 'saw', x: X + 310 * f, y0: top - 150, y1: top - 16, r: 22, T: 2.3, ph: 0 }); } }); P.stack(); P.haz(190, a => { pat(a + 20, a + 170, 105); saw(a + 95, 3, 0.3, 18); }); P.crumb(4, { saw: 1, cp: 0 }); P.tossGap({ cp: 0 }); P.multi({ m: 5, haz: 'saw', hT: 3.2 }); P.plate({ haz: 1, cp: 0 }); P.haz(180, a => { saw(a + 30, 2.4); saw(a + 90, 2.4, -0.13); saw(a + 150, 2.4, -0.26); }, { cp: 0 }); P.exit(); },
      () => { L.dark = 1; P.haz(180, a => { saw(a + 40, 2.5); saw(a + 140, 2.5, -0.2); }, { cp: 0 }); P.split({ len: 980, f: (X, y, top, len, f) => { hz({ k: 'saw', x: X + 580 * f, y0: y - 124, y1: y - 14, r: 19, T: 2.4, ph: 0 }); hz({ k: 'jet', x: X + 310 * f, y: top, w: 30, h: 130, T: 2.6, on: 1, ph: 0 }); } }); P.haz(180, a => pen(a + 90, 2.3), { bridge: 1, cp: 0 }); P.crumb(4, { saw: 1, cp: 0 }); P.coin(-80, 172); P.multi({ m: 5, haz: 'saw', hT: 2.7 }); P.haz(190, a => pat(a + 20, a + 170, 125), { cp: 0 }); P.tossGap({ cp: 0 }); P.chase(120, () => { flat(160); P.pit(104); P.hop(66); P.pit(104); P.down(66); flat(100); }); P.plate({ haz: 1 }); P.haz(180, a => { saw(a + 30, 2.4); saw(a + 90, 2.4, -0.13); saw(a + 150, 2.4, -0.26); }, { cp: 0 }); P.spk([106, 104, 106], 54); P.exit(); },
      // ── 第 5 章 云上天梯 ──
      () => { L.rk = 0.62; P.spk([96], 60, 'spk', { sign: '🪢 绳子变短' }); P.stack(); P.spk([98, 96, 98], 66); P.coin(-80, 170); P.crumb(3, { cp: 0 }); P.plate(); P.haz(150, a => { saw(a + 30, 2.6); saw(a + 120, 2.6, 0.5); }); P.spk([104, 100], 58, 'spk', { cp: 0 }); P.haz(150, a => pen(a + 75, 2.3, 0, { R: 50, r: 16 }), { bridge: 1 }); P.spk([100, 98, 100], 66); P.haz(150, a => { saw(a + 30, 2.7); saw(a + 120, 2.7, -0.2); }, { cp: 0 }); P.stack(); P.multi({ m: 5, haz: 'jet', hT: 2.9 }); P.exit(); },
      () => { P.fan(220, { sign: '💨 吹上去' }); P.spk([106, 104], 54); P.wind(); P.fan(230, { cp: 0 }); P.coin(-80, 172); P.haz(180, a => pen(a + 90, 2.5), { bridge: 1 }); P.wind({ cp: 0 }); P.fan(240); P.crumb(4); P.haz(190, a => { pat(a + 20, a + 170, 105); saw(a + 95, 3, 0.3, 18); }); P.fan(240, { cp: 0 }); P.crumb(3, { gp: 76, w: 56, cp: 0 }); P.spk([108, 106, 110], 50, 'spk', { cp: 0 }); P.multi({ m: 5, haz: 'saw', hT: 2.6 }); P.plate({ haz: 1, cp: 0 }); P.haz(190, a => pat(a + 20, a + 170, 125)); P.exit(); },
      () => { P.tower(['hop', 'lift', 'hop', 'stack', 'hop', 'spring', 'hop', 'lift', 'hop'], { cps: [3], sign: '🪜 一层一层' }); P.multi({ m: 5, haz: 'jet', hT: 2.5 }); P.spk([108, 106], 54, 'spk', { cp: 0 }); P.coin(-80, 172); P.haz(180, a => pen(a + 90, 2.3), { bridge: 1 }); P.multi({ m: 5, haz: 'saw', hT: 3 }); P.tower(['stack', 'hop', 'lift', 'stack', 'hop', 'spring', 'hop'], { chase: 13 }); P.plate({ haz: 1 }); P.multi({ m: 5, haz: 'jet', hT: 2.7, cp: 0 }); P.haz(180, a => { saw(a + 30, 2.4); saw(a + 90, 2.4, -0.13); saw(a + 150, 2.4, -0.26); }, { cp: 0 }); P.spk([108, 106, 108], 54); P.exit(); },
      () => { L.rk = 0.74; P.haz(150, a => pen(a + 75, 2.5, 0, { R: 50, r: 16 }), { bridge: 1 }); P.crumb(3, { cp: 0 }); P.stack(); P.haz(150, a => pen(a + 75, 2.1, 0, { R: 50, r: 16 }), { bridge: 1, cp: 0 }); P.coin(-80, 170); P.spk([100, 100, 100], 58); P.crumb(3, { saw: 1 }); P.multi({ m: 5, haz: 'saw', hT: 2.9 }); P.haz(150, a => pen(a + 75, 2, 0, { R: 50, r: 16 }), { bridge: 1 }); P.haz(150, a => { saw(a + 30, 2.2); saw(a + 120, 2.2, 0.5); }, { cp: 0 }); P.spk([104, 102, 104], 56, 'spk', { cp: 0 }); P.haz(150, a => pen(a + 75, 1.9, 0, { R: 50, r: 16 }), { bridge: 1, cp: 0 }); P.multi({ m: 5, haz: 'jet', hT: 2.6 }); P.plate({ haz: 1 }); P.exit(); },
      () => { P.split({ len: 980, f: (X, y, top, len, f) => { hz({ k: 'jet', x: X + 580 * f, y, w: 30, h: 120, T: 2.4, on: 1, ph: 0 }); hz({ k: 'pat', x0: X + 240 * f, x1: X + 360 * f, y: top - 11, r: 17, spd: 85, ph: 0 }); } }); P.rush(330, { T: 1.5, f: () => { flat(110); hz({ k: 'spk', x, y: fy + 24, w: 104, h: 60 }); S({ x, y: fy + 62, w: 104, h: BOT - fy - 62, low: 1 }); x += 104; flat(116); } }); P.plate({ haz: 1, cp: 0 }); P.coin(-80, 172); P.fan(230, { cp: 0 }); P.split({ len: 980, cp: 0, f: (X, y, top, len, f) => { hz({ k: 'saw', x: X + 580 * f, y0: y - 124, y1: y - 14, r: 19, T: 2.2, ph: 0 }); hz({ k: 'jet', x: X + 310 * f, y: top, w: 30, h: 130, T: 2.3, on: 1, ph: 0 }); } }); P.allUp(230); P.haz(180, a => pen(a + 90, 2.2), { bridge: 1, cp: 0 }); P.crumb(4, { saw: 1, cp: 0 }); P.chase(126, () => { flat(160); P.pit(104); P.hop(70); P.pit(106); P.down(70); P.pit(104); flat(100); }); P.multi({ m: 5, haz: 'saw', hT: 2.6 }); P.plate({ haz: 1 }); P.haz(180, a => { saw(a + 30, 2.4); saw(a + 90, 2.4, -0.13); saw(a + 150, 2.4, -0.26); }, { cp: 0 }); P.haz(190, a => pat(a + 20, a + 170, 125)); P.spk([108, 106, 108], 54, 'spk', { cp: 0 }); P.exit(); },
      () => { L.dark = 1; P.tower(['hop', 'hop', 'stack', 'hop', 'spring'], { chase: 15 }); P.coin(-80, 172); P.spk([106, 106], 52, 'lav'); P.tower(['stack', 'hop', 'spring', 'stack', 'hop', 'hop'], { chase: 17 }); P.multi({ m: 5, haz: 'jet', hT: 2.5 }); P.haz(190, a => pat(a + 20, a + 170, 120), { cp: 0 }); P.spk([108, 106, 110], 50, 'lav', { cp: 0 }); P.tower(['hop', 'stack', 'hop', 'spring', 'hop', 'stack'], { chase: 18 }); P.multi({ m: 5, haz: 'saw', hT: 2.7 }); P.haz(190, a => pat(a + 20, a + 170, 125), { cp: 0 }); P.exit(); },
      () => { P.belt(190, 150, 108, { cp: 0 }); P.haz(176, a => { cr(a + 44, 2.3); cr(a + 132, 2.3, 1.1); }, { cp: 0 }); P.crate({ cp: 0 }); P.chase(124, () => { flat(160); P.pit(104); P.hop(70); P.pit(106); P.down(70); flat(100); }); P.key({ cp: 0 }); P.haz(180, a => { saw(a + 30, 2.3); saw(a + 90, 2.3, -0.13); saw(a + 150, 2.3, -0.26); }, { cp: 0 }); P.ride({ lav: 1, far: 420, spd: 170, cp: 0 }); P.split({ len: 980 }); P.coin(-80, 172); P.fan(230, { cp: 0 }); P.crumb(4, { lav: 1, jet: 1, cp: 0 }); P.multi({ m: 5, haz: 'jet', hT: 2.5 }); P.plate({ haz: 1, cp: 0 }); P.tower(['hop', 'stack', 'spring', 'hop'], { chase: 18 }); P.haz(180, a => pen(a + 90, 2.2), { bridge: 1, cp: 0 }); P.tossGap({ cp: 0 }); P.rush(280, { T: 1.6, cp: 0 }); P.multi({ m: 5, haz: 'saw', hT: 2.6 }); P.haz(180, a => { saw(a + 30, 2.4); saw(a + 90, 2.4, -0.13); saw(a + 150, 2.4, -0.26); }, { cp: 0 }); P.spk([108, 106, 108], 54); P.exit(); },
      () => { L.rk = 0.8; P.spk([102, 100, 102], 62, 'lav'); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, -0.45); }, { cp: 0 }); P.stack(112, { cp: 0 }); P.haz(180, a => pen(a + 90, 2.1), { bridge: 1 }); P.allUp(220, { cp: 0 }); P.crumb(4, { lav: 1, cp: 0 }); P.haz(190, a => { pat(a + 20, a + 170, 130); saw(a + 95, 2.4, 0, 20); }, { cp: 0 }); P.multi({ m: 5, haz: 'saw', hT: 2.9 }); P.split({ len: 980, cp: 0, f: (X, y, top, len, f) => { hz({ k: 'saw', x: X + 580 * f, y0: y - 124, y1: y - 14, r: 19, T: 2.2, ph: 0 }); hz({ k: 'jet', x: X + 310 * f, y: top, w: 30, h: 130, T: 2.3, on: 1, ph: 0 }); } }); P.coin(-80, 172); P.chase(128, () => { flat(160); P.pit(104); P.hop(70); P.pit(106); P.down(70); P.pit(104); flat(100); }, { cp: 0 }); P.tower(['hop', 'stack', 'spring', 'hop', 'stack', 'hop'], { chase: 19 }); P.plate({ haz: 1 }); P.multi({ m: 5, haz: 'jet', hT: 2.6, cp: 0 }); P.exit(); },
      // ── 第 6 章 半夜游乐园 ──
      () => { P.eye(() => { flat(560); }, { soft: 1, sign: '试试：只会弹开' }); P.eye(() => { P.spk([96, 92], 56 + 9 * n); }); P.coin(-80, 172); P.stack(); P.eye(() => { P.belt(230, -80, 0); P.pit(96); }); P.crumb(4); P.eye(() => { P.spk([102, 100], 60 + 11 * n, 'spk', { cp: 0 }); flat(160); P.hop(60); }, { T: 4.3, on: 1.5 }); P.haz(180, a => pen(a + 90, 2.3), { bridge: 1, cp: 0 }); P.multi({ m: 5, haz: 'jet', hT: 2.6 }); P.eye(() => { P.hop(60); P.pit(100); P.down(60); P.spk([102], 60, 'spk', { cp: 0 }); flat(140); }, { T: 4.2, on: 1.5 }); P.haz(180, a => { saw(a + 30, 2.4); saw(a + 90, 2.4, -0.13); saw(a + 150, 2.4, -0.26); }, { cp: 0 }); P.exit(); },
      () => { L.dark = 1; P.eye(() => { P.spk([100, 96], 64); flat(200); }); P.haz(180, a => { saw(a + 40, 2.5); saw(a + 140, 2.5, -0.2); }, { cp: 0 }); P.crumb(4, { saw: 1 }); P.coin(-80, 172); P.haz(190, a => pat(a + 20, a + 170, 125), { cp: 0 }); P.eye(() => { P.belt(230, -90, 0); P.pit(100); P.hop(60); flat(160); }, { T: 4.3, on: 1.5 }); P.tossGap(); P.haz(176, a => { cr(a + 44, 2.4); cr(a + 132, 2.4, 1.2); }, { cp: 0 }); P.crumb(3, { gp: 76, w: 56, cp: 0 }); P.multi({ m: 5, haz: 'saw', hT: 2.7 }); P.eye(() => { P.spk([98], 60); flat(170); P.pit(98); }, { T: 4.2, on: 1.5 }); P.haz(176, a => { jet(a + 40, 2.7, 1); jet(a + 136, 2.7, 1, -0.45); }, { cp: 0 }); P.exit(); },
      () => { P.haz(180, a => { pen(a + 48, 2.4, 0, { R: 44, r: 15 }); pen(a + 142, 2.4, 0.5, { R: 44, r: 15 }); }, { bridge: 1 }); P.belt(210, 140, 106, { cp: 0 }); P.haz(180, a => pen(a + 90, 2), { bridge: 1, cp: 0 }); P.crate(); P.coin(-80, 172); P.haz(180, a => pen(a + 90, 2.1), { bridge: 1 }); P.haz(190, a => { pat(a + 20, a + 170, 105); saw(a + 95, 3, 0.3, 18); }); P.eye(() => { P.spk([104, 100], 60 + 9 * n, 'spk', { cp: 0 }); flat(120); }); P.allUp(220); P.haz(180, a => { pen(a + 48, 2.4, 0, { R: 44, r: 15 }); pen(a + 142, 2.4, 0.5, { R: 44, r: 15 }); }, { bridge: 1, cp: 0 }); P.multi({ m: 5, haz: 'saw', hT: 2.6 }); P.plate({ haz: 1, cp: 0 }); P.haz(180, a => pen(a + 90, 2), { bridge: 1, cp: 0 }); P.multi({ m: 5, haz: 'jet', hT: 2.5 }); P.eye(() => { P.hop(60); P.pit(98); P.down(60); flat(160); }, { T: 4.2, on: 1.5 }); P.exit(); },
      () => { P.chase(128, () => { flat(160); P.pit(104); P.hop(70); P.pit(106); P.hop(70); P.down(70); P.pit(104); P.down(70); P.pit(106); flat(100); }, { sign: '🎢 来了！' }); P.spring(200); P.spk([110, 106, 110], 50, 'lav', { cp: 0 }); P.coin(-80, 172); P.chase(131, () => { flat(160); P.pit(106); P.pit(104); P.pit(106); P.hop(72); P.pit(106); P.down(72); flat(60); P.pit(108); flat(100); }); P.crumb(4, { lav: 1, jet: 1 }); P.multi({ m: 5, haz: 'saw', hT: 2.7 }); P.ride({ lav: 1, far: 420, spd: 175, cp: 0 }); P.chase(133, () => { flat(160); P.hop(72); P.pit(106); P.hop(66); P.pit(104); P.down(70); P.pit(108); P.down(68); P.pit(106); flat(100); }); P.multi({ m: 5, haz: 'jet', hT: 2.5 }); P.chase(133, () => { flat(160); P.pit(106); P.hop(70); P.hop(66); P.pit(106); P.down(68); P.pit(106); P.down(68); flat(60); P.pit(108); flat(100); }); P.plate({ haz: 1 }); P.haz(180, a => { saw(a + 30, 2.4); saw(a + 90, 2.4, -0.13); saw(a + 150, 2.4, -0.26); }, { cp: 0 }); P.exit(); },
      () => { P.split({ len: 980, f: SP1 }); P.multi({ m: 5, haz: 'jet', hT: 2.5 }); P.eye(() => { P.spk([102, 100], 62 + 8 * n, 'spk', { cp: 0 }); flat(160); }); P.coin(-80, 172); P.split({ len: 980, f: SP2 }); P.rush(330, { T: 1.6, cp: 0, f: () => { flat(110); hz({ k: 'spk', x, y: fy + 24, w: 104, h: 60 }); S({ x, y: fy + 62, w: 104, h: BOT - fy - 62, low: 1 }); x += 104; flat(116); } }); P.key(); P.split({ len: 980, cp: 0, f: SP1 }); P.multi({ m: 5, haz: 'saw', hT: 2.7 }); P.haz(190, a => pat(a + 20, a + 170, 125), { cp: 0 }); P.exit(); },
      () => { L.dark = 1; P.tower(['hop', 'stack', 'hop', 'spring', 'hop'], { chase: 17 }); P.spk([108, 106], 52, 'lav', { cp: 0 }); P.coin(-80, 172); P.tower(['stack', 'spring', 'hop', 'stack', 'hop', 'hop'], { chase: 18 }); P.multi({ m: 5, haz: 'saw', hT: 2.6 }); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, -0.45); }, { cp: 0 }); P.tower(['hop', 'hop', 'stack', 'spring', 'hop', 'stack', 'hop'], { chase: 19 }); P.multi({ m: 5, haz: 'jet', hT: 2.5 }); P.spk([108, 106, 108], 54, 'lav'); P.haz(190, a => pat(a + 20, a + 170, 125), { cp: 0 }); P.exit(); },
      () => { P.eye(() => { P.spk([104, 100], 60, 'spk', { cp: 0 }); flat(120); }); P.haz(176, a => { cr(a + 44, 2.3); cr(a + 132, 2.3, 1.1); }, { cp: 0 }); P.crate({ cp: 0 }); P.crumb(4, { saw: 1, cp: 0 }); P.chase(128, () => { flat(160); P.pit(104); P.hop(70); P.pit(106); P.down(70); P.pit(106); flat(100); }); P.fan(230, { cp: 0 }); P.haz(180, a => pen(a + 90, 2.1), { bridge: 1, cp: 0 }); P.split({ len: 980, f: SP2 }); P.coin(-80, 172); P.ride({ lav: 1, far: 420, spd: 175, cp: 0 }); P.haz(176, a => { jet(a + 40, 2.8, 1); jet(a + 136, 2.8, 1, -0.45); }, { cp: 0 }); P.tower(['hop', 'stack', 'spring', 'hop'], { chase: 18 }); P.eye(() => { P.belt(220, -90, 0, { cp: 0 }); P.pit(100); }, { T: 4.3, on: 1.5 }); P.multi({ m: 5, haz: 'saw', hT: 2.6 }); P.plate({ haz: 1, cp: 0 }); P.haz(190, a => { pat(a + 20, a + 170, 105); saw(a + 95, 3, 0.3, 18); }, { cp: 0 }); P.tossGap({ cp: 0 }); P.rush(300, { T: 1.6, cp: 0 }); P.exit(); },
      () => { L.rk = 0.8; P.eye(() => { P.spk([104, 102, 104], 58, 'spk', { cp: 0 }); flat(120); }, { T: 4.2, on: 1.5 }); P.haz(180, a => { pen(a + 48, 2.4, 0, { R: 44, r: 15 }); pen(a + 142, 2.4, 0.5, { R: 44, r: 15 }); }, { bridge: 1, cp: 0 }); P.crumb(4, { lav: 1, cp: 0 }); P.allUp(220, { cp: 0 }); P.belt(200, 140, 104, { cp: 0 }); P.split({ len: 980, f: SP1 }); P.haz(176, a => { cr(a + 44, 2.2); cr(a + 132, 2.2, 1.1); }, { cp: 0 }); P.stack(112, { cp: 0 }); P.chase(130, () => { flat(160); P.pit(104); P.hop(70); P.pit(106); P.hop(66); P.pit(104); P.down(70); P.down(66); P.pit(106); flat(100); }); P.coin(-80, 172); P.crate({ cp: 0 }); P.haz(190, a => { pat(a + 20, a + 170, 105); saw(a + 95, 3, 0.3, 18); }, { cp: 0 }); P.multi({ m: 5, haz: 'jet', hT: 2.5 }); P.plate({ haz: 1, cp: 0 }); P.tower(['stack', 'hop', 'spring', 'hop', 'stack', 'hop'], { chase: 20 }); P.eye(() => { flat(200); P.spk([106, 104], 58, 'spk', { cp: 0 }); flat(200); }, { T: 4, on: 1.5 }); P.exit(); },
    ];
    LV[lv] ? LV[lv]() : P.exit();
    S({ x, y: -2600, w: 400, h: 2600 + BOT, edge: 1 });
    for (const H of L.haz) bndEnv(H); L.W = x; L.top = minF; L.kill = maxF + BND.DEPTH; L.dyn = L.haz.filter(H => H.k !== 'spk' && H.k !== 'lav' && H.k !== 'rise' && H.k !== 'wall' && H.k !== 'eye'); L.eyes = L.haz.filter(H => H.k === 'eye'); return L;
  }
  const BND_BUILT = 48; // 现在有几关（测试证明过得到的才放进来）

  // ───── 会伤人的东西：时间 t 的时候在哪里。o = 用完就丢的小盒子 {c 圆, x, y, r | w, h, on 2 = 会死 1 = 快要来 0 = 没事}─────
  const bndMod = (a, b) => ((a % b) + b) % b;
  function bndHz(H, t, o) {
    o.c = 0; o.on = 2;
    if (H.k === 'spk' || H.k === 'lav') { o.x = H.x; o.y = H.y; o.w = H.w; o.h = H.h; }
    else if (H.k === 'saw') { o.c = 1; o.x = H.x; o.y = (H.y0 + H.y1) / 2 - Math.cos((t / H.T + H.ph) * 6.2832) * (H.y1 - H.y0) / 2; o.r = H.r; }
    else if (H.k === 'pat') { const d = H.x1 - H.x0, p = bndMod(t * H.spd + H.ph * d, 2 * d); o.c = 1; o.x = H.x0 + (p < d ? p : 2 * d - p); o.y = H.y; o.r = H.r; o.dir = p < d ? 1 : -1; }
    else if (H.k === 'jet') { const p = bndMod(t + H.ph, H.T); o.on = p < H.on ? 2 : p > H.T - 0.65 ? 1 : 0; o.x = H.x - H.w / 2; o.y = H.y - H.h; o.w = H.w; o.h = H.h; o.p = p; }
    else if (H.k === 'cr') { const p = bndMod(t + H.ph, H.T), q = p < 0.12 ? p / 0.12 : p < 0.5 ? 1 : p < 1.15 ? 1 - (p - 0.5) / 0.65 : 0, low = H.up * (1 - q); o.on = q > 0.02 ? 2 : p > H.T - 0.6 ? 1 : 0; o.x = H.x - H.w / 2; o.w = H.w; o.y = H.y - low - 60; o.h = 60; o.q = q; }
    else if (H.k === 'pen') { const a = (t / H.T + H.ph) * 6.2832 * H.dir; o.c = 1; o.x = H.x + Math.sin(a) * H.R; o.y = H.y + Math.cos(a) * H.R; o.r = H.r; o.a = a; o.dir = Math.cos(a) > 0 ? H.dir : -H.dir; }
    else if (H.k === 'eye') { const p = bndMod(t + H.ph, H.T); o.on = p < H.on ? 2 : p > H.T - 0.9 ? 1 : 0; o.p = p; o.x = H.x0; o.w = H.x1 - H.x0; o.y = H.y - 260; o.h = 300; }
    else if (H.k === 'rise') { const t0 = bnd.onC && bnd.onC[H.ch], y = t0 ? Math.max(H.y1, H.y0 - H.v * Math.max(0, t - t0 - H.dl)) : H.y0; o.x = H.x; o.w = H.w; o.y = y; o.h = H.bot + 60 - y; o.on = t0 ? 2 : 0; }
    else if (H.k === 'wall') { const t0 = bnd.onC && bnd.onC[H.ch], X = t0 ? Math.min(H.x1, H.x0 + H.v * Math.max(0, t - t0 - H.dl)) : H.x0; o.x = X - 300; o.w = 300; o.y = H.y - 700; o.h = 1200; o.on = t0 ? 2 : 0; }
    return o;
  }
  function bndEnv(H) { // 这个东西会去到的范围（左右、上下）
    if (H.k === 'saw') { H.e0 = H.x - H.r; H.e1 = H.x + H.r; H.f0 = H.y0 - H.r; H.f1 = H.y1 + H.r; }
    else if (H.k === 'eye') { H.e0 = H.x0; H.e1 = H.x1; H.f0 = H.y - 260; H.f1 = H.y; }
    else if (H.k === 'pat') { H.e0 = H.x0 - H.r; H.e1 = H.x1 + H.r; H.f0 = H.y - H.r; H.f1 = H.y + H.r; }
    else if (H.k === 'pen') { const q = Math.acos(Math.max(0, 1 - 42 / H.R)), d = Math.sin(q) * H.R; H.e0 = H.x - d - H.r; H.e1 = H.x + d + H.r; H.f0 = H.y - H.R - H.r; H.f1 = H.y + H.R + H.r; }
    else if (H.k === 'cr') { H.e0 = H.x - H.w / 2; H.e1 = H.x + H.w / 2; H.f0 = H.y - H.up - 60; H.f1 = H.y; }
    else if (H.k === 'jet') { H.e0 = H.x - H.w / 2; H.e1 = H.x + H.w / 2; H.f0 = H.y - H.h; H.f1 = H.y; }
    else { H.e0 = H.x || 0; H.e1 = (H.x || 0) + (H.w || 0); H.f0 = H.y; H.f1 = H.y + (H.h || 0); }
  }
  const bndHO = { c: 0, x: 0, y: 0, r: 0, w: 0, h: 0, on: 0 };
  function bndTouch(H, t, x, y, hw, hh) { // 身体 (x, y, hw, hh) 有没有碰到
    if (H.k === 'eye') return false; const o = bndHz(H, t, bndHO); if (o.on !== 2) return false;
    if (o.c) { const dx = Math.max(0, Math.abs(x - o.x) - hw), dy = Math.max(0, Math.abs(y - o.y) - hh); return dx * dx + dy * dy < o.r * o.r; }
    return x + hw > o.x && x - hw < o.x + o.w && y + hh > o.y && y - hh < o.y + o.h;
  }

  const bndAboard = (M, o) => !!(o.g && o.x > M.x + 4 && o.x < M.x + M.w - 4 && (o.on || Math.abs(o.y + o.hh - M.y) < 9)), bndUpTop = (M, o) => o.x > M.x + M.w - 4 && o.y + o.hh < M.y1 + 30; // 在升降台上 / 已经先上去了的（不然一个人先爬上去，升降台就永远不会动）
  // ───── 每一步：机关动一动（全部手机各自算）─────
  function bndWorld(G, h) {
    const L = bnd.L, on = (bnd.onC = bndOn(G)), t = bnd.t; if (!L.v) return;
    const roots = G.ids.filter(id => bnd.root[id] === id && bnd.b[id] && !bnd.b[id].dead).map(id => bnd.b[id]);
    bnd.cut = null; for (let j = 0; j < L.segs.length; j++) if (L.segs[j].cut && bnd.done === j) { bnd.cut = bndHalf(G); if (!bnd.cutP || bnd.cutP !== j + 1) { bnd.cutP = j + 1; if (t > 1) { sfx.whoosh(); bnd.msg = { h: '✂️ 绳子剪断了！<small>🔴 走上面　🔵 走下面</small>', until: performance.now() + 2200 }; } } }
    for (const T of L.tiles) { if (T.gone) { if (t > T.gone) { T.gone = 0; T.c = 0; } continue; } if (T.c > 0 || roots.some(o => o.g && Math.abs(o.y + o.hh - T.y) < 5 && o.x + o.hw - 3 > T.x && o.x - o.hw + 3 < T.x + T.w)) { if (!T.c) sfx.tick(); T.c += h; if (T.c > T.life) { T.gone = t + T.back; bndFx('crk', T.x + T.w / 2, T.y); } } }
    for (const M of L.movers) if (M.all && !on[M.ch] && roots.length && roots.every(o => bndAboard(M, o) || bndUpTop(M, o)) && roots.some(o => bndAboard(M, o)) && roots.some(o => bndMine(o.id))) bndEvent({ k: 'on', ch: M.ch, t, q: bnd.rs });
    for (const H of L.haz) if ((H.k === 'rise' || H.k === 'wall') && !on[H.ch] && roots.length && roots.every(o => o.x > H.tx) && roots.some(o => bndMine(o.id))) bndEvent({ k: 'on', ch: H.ch, t, q: bnd.rs });
    for (const C of L.crates) {
      if (on[C.ch]) { C.x = C.x1; C.sink = Math.min(1, C.sink + h * 3.2); continue; }
      let k = 0; for (const o of roots) if (o.g && o.inp && o.face > 0 && o.x < C.x && C.x - o.x < o.hw + 24 && o.y + o.hh > C.y - C.h) k += bnd.mass[o.id] || 1; C.k = k;
      if (k >= C.need) { C.x = Math.min(C.x1, C.x + 64 * Math.min(1.5, k / C.need) * h); if (C.x >= C.x1 - 0.5 && (bnd.local || role === 'host')) bndEvent({ k: 'on', ch: C.ch }); }
    }
    for (const m of L.multi) if (!on[m.ch] && m.ps.every(i => L.plates[i].dn) && roots.some(o => bndMine(o.id))) bndEvent({ k: 'on', ch: m.ch });
  }
  const bndHalf = G => Math.ceil(G.ids.length / 2), bndGrp = (G, id) => (G.ids.indexOf(id) < bndHalf(G) ? 0 : 1); // 🔴 = 0、🔵 = 1
  function bndExtraSol(out) { const L = bnd.L; if (!L.v) return out; for (const T of L.tiles) if (!T.gone) out.push({ x: T.x, y: T.y, w: T.w, h: T.h, ow: 1 }); for (const C of L.crates) out.push({ x: C.x, y: C.y - C.h * (1 - C.sink), w: C.w, h: C.h + 30 }); return out; }
  const bndWhy = { spk: '被刺到', lav: '掉进岩浆', saw: '撞到电锯', pat: '被锯子追到', jet: '被火烤熟', cr: '被压扁', pen: '被大锤打飞', rise: '被岩浆追上', wall: '被石头碾过', fall: '掉下去' };
  function bndUnstick(G, b, h) { // 保险：真的卡进墙里 → 回到刚才站的地方；绳子隔壁的人还在很远（网络慢、刚重来）→ 先不拉，2.5 秒还是很远就去他旁边
    let inS = false; for (const s of bnd.sol) if (!s.ow && s.only == null && !s.edge && b.x > s.x + 2 && b.x < s.x + s.w - 2 && b.y > s.y + 2 && b.y < s.y + s.h - 2 && !bndThru(s, b)) { inS = true; break; }
    if (!inS) { b.stT = 0; if (b.g && !b.on && b.onM < 0) { b.sfX = b.x; b.sfY = b.y; b.sfR = bnd.rs; } }
    else if ((b.stT = (b.stT || 0) + h) > 0.3 && b.sfR === bnd.rs) { b.x = b.sfX; b.y = b.sfY - 2; b.vx = b.vy = 0; b.stT = 0; }
    const i = G.ids.indexOf(b.id); let far = null; for (const o of bndLinks(b)) if (!o.dead && o.g && G.ids.indexOf(o.id) < i && Math.hypot(o.x - b.x, o.y - b.y) > bnd.RM + 260) far = o;
    if (!far) b.farT = 0; else if ((b.farT = (b.farT || 0) + h) > 2.5) { b.farT = 0; b.x = far.x; b.y = far.y - 4; b.vx = b.vy = 0; b.on = null; }
  }
  function bndLost(G, b, h) { // 剪断绳子那一段：万一走错路（🔴 在下面 / 🔵 在上面）→ 1 秒后送回分路口，不会卡死
    const L = bnd.L; if (!bnd.cut) { b.lost = 0; return; } const sg = L.segs[bnd.done]; if (!sg || !sg.cut || b.in) return; const feet = b.y + b.hh, g = bndGrp(G, b.id), bad = b.x > sg.xg + 26 && b.x < sg.xe - 20 && (g === 0 ? feet > sg.top + 40 : feet < sg.top + 8 && b.g);
    b.lost = bad ? (b.lost || 0) + h : 0; if (b.lost > 1) { b.lost = 0; Object.assign(b, { x: sg.xg - 90, y: sg.ay - 40, vx: 0, vy: 0, on: null, onM: -1, reel: null, inv: 1, g: false }); b.px = b.x; b.py = b.y; if (b.id === me.id) bndSay(b.id, '走错路了'); }
  }
  // 测试用：会讲话但会失误的人。每秒 0.4 次发呆 0.15–0.45 秒；看机关的时间会看错（±0.12 秒左右，每秒换一次）；每 5 次跳有 1 次按晚 0.05–0.2 秒
  function bndSlop(b, h) { if (!(b.errT > bnd.t)) { b.errT = bnd.t + 1; b.err = (Math.random() + Math.random() + Math.random() - 1.5) * 0.24; } return b.lag > bnd.t || (Math.random() < 0.4 * h && (b.lag = bnd.t + 0.15 + Math.random() * 0.3) > 0); }
  function bndLate(b) { const c = b.ctl; if (b.late) { if (bnd.t >= b.late) { c.jp = 1; b.late = 0; b.lateOk = bnd.t + 0.1; } else c.jp = 0; } else if (c.jp && !(b.lateOk > bnd.t) && Math.random() < 0.2) { c.jp = 0; b.late = bnd.t + 0.05 + Math.random() * 0.15; } }
  const bndEye = (b, out) => { const E = bnd.L.eyes; if (E) for (const H of E) if (b.x > H.x0 - (out || 0) && b.x < H.x1) return H; return null; }; // 我在不在猫头鹰看得到的地方
  function bndCaught(b, h) { // 睁眼 0.35 秒后还自己在地上走（或刚跳起来）= 被抓到。回那只猫头鹰
    const H = bndEye(b); if (!H) { b.eyN = 0; return null; } const o = bndHz(H, bnd.t, bndHO); if (o.on !== 2 || o.p < 0.35) { b.eyN = 0; return null; }
    if ((b.g && b.ctl.mx && Math.abs(b.vx) > 60) || (!b.g && b.vy < -480 && !(b.fly > 0))) b.eyN = (b.eyN || 0) + h; return b.eyN > 0.13 ? H : null;
  }
  function bndEyeAI(b) { // 电脑：快睁眼就停手，时间不够就不跳
    const H = bndEye(b, 30); if (!H) return; const o = bndHz(H, bnd.t + (bnd.slop ? b.err || 0 : 0), bndHO), left = o.p < H.on ? 0 : H.T - o.p, c = b.ctl; if (left < 0.16) { c.mx = 0; c.jp = 0; c.jh = 0; } else if (left < 0.85 && b.g) { c.jp = 0; if (left < 0.4) c.mx = 0; else { const f = b.y + b.hh, d = c.mx; if (d && !bndSolid(b.x + d * 26, f + 5)) c.mx = 0; } }
  }
  function bndHurt(G, b, h) { // 我算的身体有没有碰到会伤人的东西
    const L = bnd.L; if (!L.haz || b.inv > 0 || b.in || b.dead) return; const hw = b.hw - 4, hh = b.hh - 4, safe = bnd.hum && isBot(b.id) && !bnd.strict; // 有真人的时候：电脑不会害死大家，只会弹开
    const ey = bndCaught(b, h); if (ey) { b.eyN = 0; if (ey.soft || safe) { b.vx = -b.face * 220; b.vy = -260; b.fly = 0.3; b.g = false; b.on = null; b.onM = -1; b.inv = 0.6; bndFx('hit', b.x, b.y); if (b.id === me.id) { fx.vib(60); bndSay(b.id, '不可以动！'); } return; } b.dead = 1; b.fellAt = performance.now(); bndFx('die', b.x, b.y); bndEvent({ k: 'fall', id: b.id, q: bnd.rs, w: 'eye' }); return; }
    for (const H of L.haz) { if (b.x + 40 < H.e0 || b.x - 40 > H.e1) { if (H.k !== 'wall') continue; } if (!bndTouch(H, bnd.t, b.x, b.y, hw, hh)) continue;
      if (H.soft || H.k === 'pen' || (safe && H.k !== 'lav' && H.k !== 'rise')) { const d = H.k === 'pen' ? bndHO.dir : b.x < (H.e0 + H.e1) / 2 ? -1 : 1; b.vx = d * (H.k === 'pen' ? 430 : 300); b.vy = -300; b.fly = 0.4; b.g = false; b.on = null; b.onM = -1; b.inv = 0.6; b.reel = null; bndFx('hit', b.x, b.y); sfx.whoosh(); if (b.id === me.id) { fx.vib(60); if (H.soft) bndSay(b.id, '哎哟！'); } return; }
      b.dead = 1; b.fellAt = performance.now(); bndFx('die', b.x, b.y); bndEvent({ k: 'fall', id: b.id, q: bnd.rs, w: H.k }); return; }
  }

  // ───── 电脑：会算的走法（前面有会动的机关时用）─────
  // 试一下：往 d 走、jT 秒后跳，会不会碰到东西。走出 zb（或撑满 hor 秒）= 安全
  function bndTry(b, d, jT, zb, hor, sol, hzs) {
    const fat = b.hh > 20, v = d * BND.SPD * (fat ? 0.8 : 1), dt = 1 / 30, J = BND.JUMP * (fat ? 0.82 : 1); let x = b.x, y = b.y, vy = b.vy, g = b.g, jumped = 0, vx = b.g ? v : b.vx;
    const at = (px, py) => { for (const s of sol) if (px > s.x && px < s.x + s.w && py > s.y && py < s.y + s.h) return s; return null; };
    for (let T = dt; T <= hor; T += dt) {
      vx += clamp(v - vx, -1200 * dt, 1200 * dt); if (g) vx = v;
      if (g && jT != null && !jumped && T > jT) { vy = -J; g = false; jumped = 1; }
      let bv = 0; if (g) for (const B of bnd.L.belts) if (x > B.x && x < B.x + B.w && Math.abs(y + b.hh - B.y) < 4) bv = B.v;
      const nx = x + (vx + bv) * dt, feet = y + b.hh, w = at(nx + Math.sign(vx || 1) * b.hw, feet - 5); if (w && !w.ow) { if (g && d && feet - w.y <= (fat ? 50 : 82) && !jumped) { vy = -J; g = false; jumped = 1; } } else x = nx;
      if (!g) { vy += BND.G * dt; y += vy * dt; if (vy > 0) { const s = at(x, y + b.hh); if (s && y + b.hh - s.y < vy * dt + 10) { y = s.y - b.hh; g = true; vy = 0; } } else { const s = at(x, y - b.hh); if (s && !s.ow) vy = 0; } }
      else if (!at(x + Math.sign(v) * 12, feet + 5)) { if (d && !at(x + d * 20, feet + 60)) { vy = -J; g = false; jumped = 1; } else if (!at(x, feet + 5)) g = false; }
      for (const H of hzs) { const tt = bnd.t + T + (bnd.slop ? b.err || 0 : 0); if (H.e1 < x - 60 || H.e0 > x + 60) continue; if (bndTouch(H, tt, x, y, b.hw + 2, b.hh + 1) || bndTouch(H, tt + 0.07, x, y, b.hw, b.hh) || bndTouch(H, tt - 0.07, x, y, b.hw, b.hh)) return false; }
      if (d && zb != null && (x - zb) * d > 0 && g) return true;
    }
    return zb == null || d === 0;
  }
  function bndZone(b, d, feet) { // 前面（或我在里面）那一段会动的机关：{a, b}
    let Z = null; const L = bnd.L; if (!L.dyn || !L.dyn.length) return null; const hs = L.dyn.filter(H => H.f1 > feet - 130 && H.f0 < feet + 10 && H.e1 > b.x - 420 && H.e0 < b.x + 420 && !(H.off && 0)).sort((p, q) => p.e0 - q.e0); if (!hs.length) return null;
    const zs = []; for (const H of hs) { const q = zs[zs.length - 1]; if (q && H.e0 - q.b < 46) { q.b = Math.max(q.b, H.e1); q.h.push(H); } else zs.push({ a: H.e0, b: H.e1, h: [H] }); }
    for (const q of zs) { const inn = b.x + b.hw > q.a + 8 && b.x - b.hw < q.b - 8; if (inn) return { ...q, inn: 1 }; if (d > 0 ? q.a > b.x : q.b < b.x) { const gap = d > 0 ? q.a - b.x - b.hw : b.x - b.hw - q.b; if (!Z || gap < Z.gap) Z = { ...q, inn: 0, gap }; } }
    return Z;
  }
  const BND_JT = [null, 0, 0.08, 0.16, 0.25, 0.35, 0.5, 0.65];
  function bndDodge(G, b, d, tx) { // 回 null = 前面没有会动的机关；不然自己按好按钮，回 1
    const feet = b.y + b.hh, Z = bndZone(b, d, feet), A = b.ais, c = b.ctl; if (!Z || (!Z.inn && Z.gap > 26)) return null; if (!Z.inn && (d > 0 ? tx < Z.a - b.hw : tx > Z.b + b.hw)) return null;
    if (A.dT > bnd.t && A.dO) { c.mx = A.dO.mx; return 1; } // 每 0.05 秒想一次
    A.dT = bnd.t + 0.045; const sol = bnd.sol.filter(s => s.x < b.x + 460 && s.x + s.w > b.x - 460), hzs = bnd.L.haz.filter(H => H.k !== 'wall' && H.k !== 'rise' && H.e1 > b.x - 460 && H.e0 < b.x + 460), headed = G.ids.some(id => { const o = bnd.b[id]; return o && o.on === b.id && !o.in && !o.dead; }), JT = headed ? [null] : BND_JT, zb = d > 0 ? Z.b + b.hw + 8 : Z.a - b.hw - 8, pick = (mx, j) => { A.dO = { mx }; c.mx = mx; if (j === 0 && b.g) { c.jp = 1; A.jcd = 0.25; } return 1; };
    if (!Z.inn) { // 还在外面：整段走得过才进去；后面的人太远 → 绳子会拉住，先等
      if (!b.g) { if (A.cm > bnd.t) return null; c.mx = b.vx * d > 50 ? -d : 0; return 1; } if (b.on || headed) { A.dO = { mx: 0 }; c.mx = 0; return 1; } for (const o of bndLinks(b)) if ((b.x - o.x) * d > ((bnd.L.rk || 1) < 1 ? 46 : 0) && Math.abs(zb - o.x) > bnd.RM - 16) { A.dO = { mx: 0 }; c.mx = 0; return 1; }
      for (const j of JT) if (bndTry(b, d, j, zb, 2.6, sol, hzs)) { A.cm = bnd.t + 1.2; return pick(d, j); } return pick(0);
    }
    for (const j of JT) if (bndTry(b, d, j, zb, 2.6, sol, hzs)) return pick(d, j);
    for (const j of JT) if (bndTry(b, 0, j, null, 0.8, sol, hzs)) return pick(0, j);
    for (const j of JT) if (bndTry(b, -d, j, d > 0 ? Z.a - b.hw - 6 : Z.b + b.hw + 6, 1.6, sol, hzs)) return pick(-d, j);
    for (const s of [d, -d, 0]) for (const j of JT) if (bndTry(b, s, j, null, 0.4, sol, hzs)) return pick(s, j); return pick(d, 0);
  }
  const bndPast = (sg, o) => (sg.py != null ? o.y + o.hh <= sg.py + 8 || o.x > sg.xr : o.x > sg.x1); // 这个人过了这一段没有

  // ───── 电脑：新机关 ─────（回 true = 这一格处理好了）
  function bndAI2(G, b, h, E) {
    const { sg, k, i, n, go, after, roots, here, lead, kid, spitDef, T } = E, L = bnd.L, c = b.ctl, A = b.ais, past = o => bndPast(sg, o), hum = bnd.hum && !roots.some(past) && !lead;
    if (sg.k === 'run' || sg.k === 'chase') { if (kid && b.g) { spitDef(); if (sg.k === 'run') return true; } if (hum && sg.k === 'run') { go(sg.wx - 20 - i * 6, 6); return true; } go(after(k), 6); return true; }
    if (sg.k === 'crumb') { // 先靠拢，再一起冲
      if (kid && b.g) { spitDef(); return true; } const inn = o => o.x > sg.wx + 16 && o.x < sg.x1; if (inn(b) || (!b.g && b.x > sg.wx)) { go(after(k), 6); return true; }
      const ready = L.tiles.every(t => t.x < sg.wx || t.x > sg.x1 || (!t.gone && !t.c)), close = here.length >= roots.length && here.every(o => Math.abs(o.x - sg.wx) < 60 + 12 * n), gone = roots.some(past) || here.some(o => inn(o));
      const sawOk = !L.dyn.some(H => H.e0 > sg.wx && H.e1 < sg.x1) || bndTry(b, 1, null, sg.x1, 3, bnd.sol.filter(s => s.x < b.x + 600 && s.x + s.w > b.x - 300), L.dyn);
      const t0 = L.tiles.find(t => t.x > sg.wx && t.x < sg.x1); if (roots.some(o => !bndIsAI(o.id) && o !== b && inn(o) && o.x - b.x < 190) && (!t0 || (!t0.gone && t0.c < 0.45))) { go(after(k), 6); return true; } // 真人冲了，电脑马上跟着冲
      if (!hum && ((ready && close && sawOk) || (gone && ready && sawOk) || (gone && here.some(o => o !== b && inn(o) && o.x - b.x < 120)))) { go(after(k), 6); return true; }
      go(sg.wx - 4 - i * 5, 5); return true;
    }
    if (sg.k === 'spring') { if (kid && b.g) { spitDef(); return true; } if (!b.g) { c.mx = b.x < sg.sx - 30 && b.vy > 0 ? 1 : b.y + b.hh < sg.ay + 30 || b.x > sg.sx + 10 ? 1 : 0; return true; } if (hum) { go(sg.sx - 70 - i * 6, 6); return true; } go(sg.sx, 4); return true; }
    if (sg.k === 'fan') { if (kid && b.g) { spitDef(); return true; } const F = b.x > sg.fx - 50; if (hum && b.g) { go(sg.wx - 20 - i * 6, 6); return true; } if (!F) { go(sg.fx, 6); return true; } c.mx = b.y + b.hh < sg.ay - 6 ? 1 : b.x > sg.fx + 14 ? -1 : b.x < sg.fx - 14 ? 1 : 0; return true; }
    if (sg.k === 'crate') { const C = L.crates[sg.ci]; if (kid) { spitDef(); return true; } if (bndOn(G)[C.ch]) { go(after(k), 6); return true; } if (hum) { go(C.x - 70 - i * 6, 6); return true; } if (b.x > C.x) { go(C.x - 40, 6); return true; } if (b.x < C.x - b.hw - 30) go(C.x - b.hw - 20, 5); else c.mx = 1; return true; }
    if (sg.k === 'lift') { const M = L.movers[sg.mi]; if (kid) { spitDef(); return true; } if (!b.g && b.x > M.x + M.w - 4 && b.y + b.hh > sg.ay + 12) { c.jh = 1; c.mx = Math.abs(b.vy) < 40 ? -1 : 0; return true; } const top = M.y <= M.y1 + 2, onIt = b.g && Math.abs(b.y + b.hh - M.y) < 9 && b.x > M.x - 6 && b.x < M.x + M.w + 6, slot = M.x + M.w / 2 + (i - (n - 1) / 2) * Math.min(14, (M.w - 50) / n); if (top && (onIt || b.y + b.hh < sg.ay + 12)) { go(after(k), 6); return true; } const moving = bndOn(G)[M.ch] && M.y < M.y0 - 3; if (moving && !onIt && b.x > M.x - 4 && b.y + b.hh > M.y + 10) { go(M.x - 24 - i * 5, 6); return true; } if (hum) { go(sg.a - 30 - i * 6, 6); return true; } go(slot, 4); return true; }
    if (sg.k === 'multi') {
      if (kid) { spitDef(); return true; } if (bndOn(G)[sg.ch]) { go(after(k), 6); return true; }
      const free = sg.ps.map(j => L.plates[j]).filter(p => !roots.some(o => !bndIsAI(o.id) && o.g && Math.abs(o.x - p.x) < 30 && Math.abs(o.y + o.hh - p.y) < 10)), ais = roots.filter(o => bndIsAI(o.id)).sort((p, q) => G.ids.indexOf(p.id) - G.ids.indexOf(q.id)), me2 = ais.indexOf(b), N = ais.length, take = free.slice().reverse()[me2]; void N; // 第一个人去最远那块（绳子照次序排，才不会缠在一起）
      if (take) go(take.x, 5); else go(sg.x0 + 10 - i * 4, 8); return true;
    }
    if (sg.k === 'rush') {
      const D = L.doors[sg.di]; if (kid) { spitDef(); return true; } const close = here.length >= roots.length && here.every(o => Math.abs(o.x - sg.px) < 70 + 8 * n);
      if (D.open > 0.5 && (D.tm > 0.6 || b.x > D.x - 60)) { go(after(k), 6); return true; } const q = here.filter(o => bndIsAI(o.id)), last = q[0]; if (b.x > sg.a + 30 && D.open < 0.5) { go(roots.some(past) ? D.x - 30 : sg.px + 40, 6); if (!(roots.some(past) && b !== last)) go(sg.px, 5); return true; }
      if (b === last && !hum && (close || roots.some(past))) { go(sg.px, 4); return true; } go(sg.px - 52 - i * 4, 5); return true;
    }
    if (sg.k === 'split') return bndAISplit(G, b, E);
    if (sg.k === 'up') return bndAIUp(G, b, h, E);
    return false;
  }
  function bndAISplit(G, b, E) {
    const { sg, k, i, go, after, roots, hereAll, kid, spitDef } = E, L = bnd.L, c = b.ctl, g = bndGrp(G, b.id), mine = roots.filter(o => bndGrp(G, o.id) === g), feet = b.y + b.hh; if (kid) { spitDef(); return true; } void hereAll;
    if (g === 0 && b.x < sg.xg + 24 && feet > sg.top + 6) { if (!b.g) { c.mx = feet < sg.top + 24 || b.x < sg.sx - 20 ? 1 : 0; return true; } go(sg.sx, 4); return true; }
    if (b.x > sg.xe - 4) { go(after(k), 6); return true; }
    for (const q of sg.it) { const D = L.doors[q.di]; if (q.g === g) { const wait = roots.some(o => bndGrp(G, o.id) !== g && o.x < D.x + 34); if (wait) { const hold = mine.filter(o => o.x < sg.xe - 4).sort((p, r) => G.ids.indexOf(p.id) - G.ids.indexOf(r.id))[0]; if (hold === b) go(q.px, 5); else go(q.px - 40 - (i % 4) * 8, 6); return true; } } else if (b.x < D.x + 30 && D.open < 0.8) { go(D.x - 40 - (i % 4) * 9, 6); return true; } }
    go(after(k), 6); return true;
  }
  function bndAIUp(G, b, h, E) {
    const { sg, i, go, roots, here, kid, spitDef, T } = E, L = bnd.L, c = b.ctl, A = b.ais, past = o => bndPast(sg, o); if (kid) { spitDef(); return true; } const feet = b.y + b.hh, solo = roots.length < 2;
    const anc = bndLinks(b).find(o => o.g && past(o) && o.y < b.y - 30), air = () => { const d = sg.jx - b.x; c.mx = Math.abs(d) < 10 ? 0 : d > 0 ? 1 : -1; };
    if (sg.how !== 'stack' && bndLinks(b).some(o => o.y + o.hh > sg.ay + sg.h + 34)) { if (!b.g) air(); else go(sg.jx + ((i % 3) - 1) * 8, 4); return true; } // 绳子那边的人还在下面：等他上来才上下一层
    if (sg.how === 'hop') { if (!b.g) { air(); return true; } if (go(sg.jx + ((i % 3) - 1) * 12, 9) && !(A.jcd > 0)) { c.jp = 1; A.jcd = 0.35; } return true; }
    if (sg.how === 'spring') { if (!b.g) { air(); return true; } go(sg.spx, 4); return true; }
    if (sg.how === 'lift') { const M = L.movers[sg.mi]; if (!b.g) { air(); return true; } const onIt = Math.abs(feet - M.y) < 9 && b.x > M.x - 4 && b.x < M.x + M.w + 4; if (onIt) { if (M.y <= M.y1 + 1 && !(A.jcd > 0)) { c.jp = 1; A.jcd = 0.4; } return true; } if (M.y > M.y0 - 3 || M.y < feet - 60) { go(M.y > M.y0 - 3 ? sg.jx + (i - 2) * 6 : (sg.jx > (sg.pa + sg.pb) / 2 ? M.x - 24 : M.x + M.w + 24), 6); } return true; }
    // stack：一个垫脚，其他人踩头上去；有人上去了就按住跳爬绳子
    if (anc) { c.jh = 1; c.mx = Math.abs(anc.x - b.x) < 8 ? 0 : anc.x > b.x ? 1 : -1; if (b.g && !(A.jcd > 0) && Math.hypot(anc.x - b.x, anc.y - b.y) < bnd.RM + 20) { c.jp = 1; A.jcd = 0.5; } return true; }
    const base = roots.find(o => o.g && !o.on && Math.abs(o.x - sg.jx) < 15 && Math.abs(o.y + o.hh - (sg.ay + sg.h)) < 8), dir = sg.jx > (sg.pa + sg.pb) / 2 ? 1 : -1; void solo; void T;
    if (base && base !== b) { if (b.on === base.id) { c.mx = 0; if (!(A.jcd > 0)) { c.jp = 1; A.jcd = 0.3; A.up = 0.7; } return true; } if (A.up > 0) { A.up -= h; air(); return true; } const dx = base.x - b.x, ad = Math.abs(dx); if (!b.g) { c.mx = clamp(dx / 10, -1, 1); c.mx = Math.abs(dx) < 4 ? 0 : Math.sign(dx); return true; } if (ad > 60 && ad < 112) { c.mx = Math.sign(dx); if (!(A.jcd > 0)) { c.jp = 1; A.jcd = 0.3; } } else go(base.x - dir * 88, 8); return true; }
    if (base === b) return true; const first = here.filter(o => bndIsAI(o.id))[0]; if (first === b) go(sg.jx, 3); else go(sg.jx - dir * (88 + (i % 3) * 4), 7); return true;
  }

  // ───── 进度：每部手机自己记（第二天、换房主、重开网页都在），房主开局时放进 st.g.pg 给大家合在一起 ─────
  // best[第几关] = [星星的位（1 过关、2 限时、4 芒果、8 没人掉下去）, 最快几秒, 掉过几次]；at = 下一关要打哪里
  const bndLvs = g => (g && g.v ? BND_L2 : BND_LV), bndCnt = g => (g && g.v ? BND_BUILT : BND_LV.length);
  const bndProg = () => { const p = store.get('pg.bnd2', null) || {}; return { best: p.best || {}, at: +p.at || 0 }; };
  const bndSc = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), bndStarT = (b, o = '☆') => '⭐'.repeat(bndSc(b)) + o.repeat(3 - bndSc(b));
  function bndMerge(src, at) { // 把别人 / 这一局的进度合进自己的，只会变好
    const p = bndProg(); let ch = 0; for (const k in src || {}) { const a = src[k], b = p.best[k]; if (!Array.isArray(a) || !(+k >= 0 && +k < 60)) continue; const c = b ? [b[0] | a[0], a[1] && b[1] ? Math.min(a[1], b[1]) : a[1] || b[1], Math.max(a[2] || 0, b[2] || 0)] : [a[0] | 0, +a[1] || 0, a[2] | 0]; if (!b || c.join() !== b.join()) { p.best[k] = c; ch = 1; } }
    if (at != null && at !== p.at) { p.at = at; ch = 1; } if (ch) store.set('pg.bnd2', p); return p;
  }
  function bndNote(G) { // 过关 / 跳过：每部手机都记（这一局里每一关只记一次）
    if (!G.v) return; const r = (G.res || [])[G.lv], k = bndKey(G) + G.ph; if (bnd && bnd.noteK === k) return; if (bnd) bnd.noteK = k;
    if (G.pg && (!bnd || bnd.pgK !== G.seed)) { if (bnd) bnd.pgK = G.seed; const old = bndProg(); bndMerge(G.pg, null); if (bnd && !bnd.local && role !== 'host') { const more = {}; for (const q in old.best) if (!G.pg[q] || (G.pg[q][0] | old.best[q][0]) !== G.pg[q][0]) more[q] = old.best[q]; if (Object.keys(more).length) bcast({ t: 'bndp', id: me.id, b: more }); } }
    if (G.ph === 'clear' && r && !r.skip) bndMerge({ [G.lv]: [r.b || 1, r.t, r.f || 0] }, Math.min(BND_BUILT - 1, G.lv + 1)); else if (G.ph === 'play' && G.lv !== bndProg().at) bndMerge(null, G.lv);
  }
  const bndNextAt = () => { const p = bndProg(); return clamp(p.at, 0, BND_BUILT - 1); };
  function bndMap(sel, attr) { // 选关：一章一排，打过的有星星，现在这关会亮
    const p = bndProg(), at = bndNextAt(); let s = 0, d = 0; for (let j = 0; j < BND_BUILT; j++) { const b = p.best[j]; if (b) { s += bndSc(b[0]); if (b[0] & 1) d++; } }
    return `<div class="bnd-map"><div class="bnd-sum"><b>过了 ${d}/${BND_BUILT} 关</b><span>⭐ ${s}/${BND_BUILT * 3}</span></div>${BND_CH.map((c, k) => { const from = k * 8; if (from >= BND_BUILT) return ''; let cs = 0; const cell = BND_L2.slice(from, Math.min(from + 8, BND_BUILT)).map((l, j) => { const i = from + j, b = p.best[i], on = b && b[0] & 1; if (b) cs += bndSc(b[0]); return `<button ${attr(i)} class="${[on ? 'ok' : i > at ? 'far' : '', i === sel ? 'on' : '', i === at ? 'at' : ''].join(' ')}" aria-label="第 ${i + 1} 关 ${l.n}"><b>${i + 1}</b><i>${on ? '★'.repeat(bndSc(b[0])) + '<u>' + '★'.repeat(3 - bndSc(b[0])) + '</u>' : i === at ? '在这里' : '　'}</i>${b && b[0] & 8 ? '<em>👑</em>' : ''}</button>`; }).join(''); return `<div class="bnd-ch" style="--c:${c.c}"><div class="bnd-cht"><span>${c.i}</span><b>第 ${k + 1} 章 ${c.n}</b><small>${c.s}</small><i>${cs}/24</i></div><div class="bnd-chg">${cell}</div></div>`; }).join('')}</div>`;
  }
  const BND_DIE = {
    fall: ['{n} 踩空了，大家一起陪葬', '{n} 去看看下面有什么', '{n}：我以为那边有路', '{n} 又飞走了'], spk: ['{n} 坐到刺上面了', '{n} 的屁股多了几个洞', '{n} 说：刺刺的很舒服'], lav: ['{n} 去泡温泉了', '{n} 变成炸鸡了', '{n} 熟了，可以吃了'],
    saw: ['{n} 被剪了头发（和头）', '{n} 跟电锯打招呼', '{n} 一分为二'], pat: ['{n} 被锯子亲了一下', '{n} 忘记跳'], jet: ['{n} 被烤到七分熟', '{n} 是今晚的烧烤'], cr: ['{n} 变成一张纸', '{n} 扁了，可以寄出去', '{n} 被盖章了'], rise: ['{n} 爬太慢，被岩浆追上', '{n} 留下来泡温泉'], wall: ['{n} 被大石头压过', '{n} 跑得比石头慢'], pen: ['{n} 被当保龄球打飞'], eye: ['{n} 动了！猫头鹰看到了', '{n} 说：我没有动，是风', '{n} 不会玩木头人'],
  };
  function bndDeadMsg(G) { const d = G.ld; if (!G.v || !d) return '掉下去了！<small>全队回到存档点</small>'; const a = BND_DIE[d.w] || BND_DIE.fall, s = a[((G.rs || 0) * 7 + (G.lv || 0)) % a.length].replace('{n}', esc(pname(d.id).slice(0, 6))); return `${s}<small>${d.n > 2 ? `这关第 ${d.n} 次了 · ` : ''}全队回到存档点</small>`; }
  // 谁拿灯：真人轮流，过一个存档点换一个
  const bndLamp = G => { const hs = G.ids.filter(id => !isBot(id)), a = hs.length ? hs : G.ids; return a[(G.cp || 0) % a.length]; };
  const BND_PAR = [30, 30, 30, 35, 65, 50, 95, 125, 100, 85, 130, 110, 125, 105, 110, 180, 85, 130, 110, 150, 220, 145, 125, 155, 165, 85, 150, 155, 125, 100, 165, 200, 145, 230, 240, 185, 240, 170, 305, 280, 250, 205, 235, 280, 215, 180, 385, 395]; // 限时 = 电脑不失误走完的时间 × 2.4（第 17 关起 × 3）
  function bndNextCh(d) { bndWant = { lv: d, at: Date.now() }; lobby.start(); }
  let bndWant = null;
