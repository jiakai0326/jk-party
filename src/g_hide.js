  // ═════════ 🪑 变变变躲猫猫（2026-12-23 加）═════════
  // 3D 第三人称。一边躲（变成旁边的任何东西，混在真的里面），一边抓（到处戳可疑的东西）。2–10 人，不够电脑补。
  //  · 一局 = 🙈 躲 20 秒（抓的人闭眼，镜头绕着地图看，记住东西的位置）→ 🔎 抓 120 秒 → 🎬 精彩回放 + 这局成绩，然后换人抓。打 3 局看总分。
  //  · 躲的人：🪄 变（看着谁就变成谁）、📢 出声（越靠近抓的人分越多；太久不出声会自己憋不住）、💨 分身（原地留一个假的，自己冒烟跑掉）、↻ 转方向。
  //  · 变成什么都是戳两下才被抓（还没变 = 一下）；越大的东西每秒分越多。第一下 → 冲刺几秒赶快跑。被抓到 = 变成抓的人（没有人在旁边等）。
  //  · 抓的人：👉 戳（戳错用掉一格手指，很快长回来；戳到分身会被彩带炸晕）、冷 / 热 / 很烫（离最近躲的人多远，分身也会让它变热）。最后 25 秒大家都憋不住。
  //  · 2026-12-29 砍过规则：拿掉 📡 听一听、↻ 转、大中小不同的血；加冷热。第一次玩的人来抓，以前平均 60 到 80 秒才抓到第一个（test/hide_sim.js）。
  // 公平：躲的人变的东西跟真的东西是**同一个 InstancedMesh 里的一格**（同一份形状、材质、影子），所以画出来一模一样；站定以后位置只有一个数字、收到一样的就不动，不会抖。
  // 同步：每部手机算自己的身体（'hidm'，POS_T），房主多算电脑和掉线的人（'hidb'）。戳到 / 抓到 / 分数由房主算（'hidp' 请求 → 'hidh' 结果），每 0.4 秒一个快照（'hids'）。
  //  阶段（躲 / 抓 / 回放）、谁被抓、分数存 st.g。地图照 g.seed + 第几局算出来，不用传。只有自己 + 电脑时完全不上网（hidLocal）。
  const HID = { HIDE: 20, REV: 11, R: 0.3, SPD: 4.5, SEEK: 4.7, HOP: 3, SLIDE: 0.8, FLEE: 5.6, FLEE_T: 2.6, JUMP: 7, G: 20, STEP: 0.3, COPY: 2.6, POKE: 2.2, POKE_CD: 0.5, FING: 5, FING_T: 2.6,
    HEAT: [8.5, 4.2], TRICK_CD: 28, DASH_T: 3, TAUNT_CD: 6, FORCE: 24, RUSH: 25, INV: 1.5, SEND: 80, SNAP: 400, CELL: 0.4,
    RATE: [0.5, 0.8, 1.1], HP: 2, WIN: 30, CATCH: 35, POKED: 10, FOOL: 10 };
  // 可以变的东西。n 名字、e 2D 用、z 大小（0 小 1 中 2 大）、w h d 尺寸（有 wk.js 就照它的）、v 有几种颜色、no = 不能变（太大）、soft = 走得过去
  const HID_P = {
    chair: { n: '椅子', e: '🪑', z: 1, w: 0.47, h: 0.95, d: 0.53, v: 3 }, stool: { n: '矮凳', e: '🟤', z: 0, w: 0.41, h: 0.48, d: 0.4, v: 3 }, armchair: { n: '单人沙发', e: '🛋️', z: 2, w: 0.93, h: 0.88, d: 0.99, v: 2 },
    sofa: { n: '沙发', e: '🛋️', z: 2, w: 2.02, h: 0.83, d: 0.93, v: 2 }, coffeetable: { n: '茶几', e: '🟫', z: 1, w: 1.08, h: 0.5, d: 0.58, v: 2, top: 0.417 }, table: { n: '饭桌', e: '🟫', z: 2, w: 1.7, h: 0.75, d: 0.95, v: 1, no: 1 },
    bed: { n: '床', e: '🛏️', z: 2, w: 1.7, h: 1.05, d: 2.1, v: 2, no: 1 }, wardrobe: { n: '衣柜', e: '🚪', z: 2, w: 1.22, h: 2.02, d: 0.63, v: 2 }, bookshelf: { n: '书架', e: '📚', z: 2, w: 1, h: 1.8, d: 0.37, v: 2 },
    tv: { n: '电视', e: '📺', z: 2, w: 1.53, h: 1.23, d: 0.5, v: 1 }, desk: { n: '书桌', e: '🟫', z: 2, w: 1.3, h: 1.11, d: 0.65, v: 1, no: 1 }, lampfloor: { n: '落地灯', e: '💡', z: 1, w: 0.3, h: 1.55, d: 0.3, v: 2 },
    plant: { n: '盆栽', e: '🪴', z: 1, w: 0.4, h: 1.12, d: 0.4, v: 3 }, vase: { n: '花瓶', e: '🏺', z: 0, w: 0.22, h: 0.59, d: 0.22, v: 3 }, ricecooker: { n: '电饭锅', e: '🍚', z: 0, w: 0.36, h: 0.33, d: 0.36, v: 3 },
    kettle: { n: '水壶', e: '🫖', z: 0, w: 0.35, h: 0.33, d: 0.24, v: 2 }, fridge: { n: '冰箱', e: '🧊', z: 2, w: 0.78, h: 1.8, d: 0.74, v: 2 }, stove: { n: '炉子', e: '🔥', z: 2, w: 0.8, h: 1.12, d: 0.65, v: 1 },
    counter: { n: '厨房柜', e: '⬜', z: 2, w: 1, h: 0.89, d: 0.67, v: 1 }, washer: { n: '洗衣机', e: '🌀', z: 2, w: 0.66, h: 0.89, d: 0.66, v: 2 }, toilet: { n: '马桶', e: '🚽', z: 1, w: 0.46, h: 0.8, d: 0.7, v: 1 },
    bathtub: { n: '浴缸', e: '🛁', z: 2, w: 1.7, h: 0.89, d: 0.8, v: 1, no: 1 }, basket: { n: '洗衣篮', e: '🧺', z: 1, w: 0.5, h: 0.62, d: 0.42, v: 2 }, bin: { n: '垃圾桶', e: '🗑️', z: 0, w: 0.34, h: 0.47, d: 0.36, v: 3 },
    box: { n: '纸箱', e: '📦', z: 1, w: 0.57, h: 0.52, d: 0.55, v: 2 }, suitcase: { n: '行李箱', e: '🧳', z: 1, w: 0.46, h: 0.9, d: 0.28, v: 3 }, fan: { n: '风扇', e: '🌀', z: 1, w: 0.4, h: 1.2, d: 0.4, v: 2 },
    teddy: { n: '布娃娃', e: '🧸', z: 0, w: 0.5, h: 0.56, d: 0.44, v: 3 }, ball: { n: '皮球', e: '⚽', z: 0, w: 0.36, h: 0.36, d: 0.36, v: 3 }, toyblocks: { n: '积木', e: '🧱', z: 0, w: 0.48, h: 0.4, d: 0.42, v: 2 },
    shoes: { n: '拖鞋', e: '👟', z: 0, w: 0.29, h: 0.11, d: 0.29, v: 3, soft: 1 }, umbrellastand: { n: '雨伞架', e: '☂️', z: 1, w: 0.3, h: 0.84, d: 0.3, v: 2 }, pillow: { n: '抱枕', e: '🟪', z: 0, w: 0.46, h: 0.2, d: 0.42, v: 3 }, waterjug: { n: '大水桶', e: '💧', z: 1, w: 0.34, h: 1.08, d: 0.44, v: 1 },
    stall: { n: '摊子', e: '🏮', z: 2, w: 2.7, h: 3.19, d: 1.5, v: 6, no: 1 }, plasticstool: { n: '塑料凳', e: '🔴', z: 0, w: 0.38, h: 0.47, d: 0.38, v: 3 }, foldtable: { n: '折叠桌', e: '⬜', z: 1, w: 1.2, h: 0.97, d: 0.8, v: 2, top: 0.745, o: v => (v > 1 ? { v: 'empty' } : {}) },
    cone: { n: '三角锥', e: '🔺', z: 0, w: 0.4, h: 0.67, d: 0.4, v: 1 }, crate: { n: '木箱', e: '🟫', z: 1, w: 0.72, h: 0.66, d: 0.72, v: 2, top: 0.66 }, barrel: { n: '铁桶', e: '🛢️', z: 1, w: 0.59, h: 0.88, d: 0.58, v: 3 }, gastank: { n: '煤气桶', e: '🟢', z: 1, w: 0.38, h: 0.7, d: 0.38, v: 2 },
    coolerbox: { n: '冰桶', e: '🧊', z: 1, w: 0.8, h: 0.56, d: 0.52, v: 3 }, trashcan: { n: '大垃圾桶', e: '🗑️', z: 1, w: 0.54, h: 0.98, d: 0.53, v: 2 }, sack: { n: '米袋', e: '🌾', z: 0, w: 0.59, h: 0.68, d: 0.47, v: 2 }, steamer: { n: '蒸笼', e: '🥟', z: 0, w: 0.46, h: 0.66, d: 0.46, v: 1 },
    lanternstand: { n: '灯笼架', e: '🏮', z: 1, w: 0.8, h: 2.39, d: 0.5, v: 2 }, signboard: { n: '招牌', e: '🪧', z: 1, w: 0.6, h: 0.97, d: 0.49, v: 4 }, scooter: { n: '摩托车', e: '🛵', z: 2, w: 0.7, h: 1.15, d: 2, v: 3 }, cart: { n: '推车', e: '🛒', z: 2, w: 1.2, h: 1.99, d: 0.85, v: 2 },
    bench: { n: '长凳', e: '🟫', z: 1, w: 1.5, h: 0.81, d: 0.45, v: 1 }, vendingmachine: { n: '贩卖机', e: '🥤', z: 2, w: 0.98, h: 1.88, d: 0.82, v: 2 }, planter: { n: '花盆', e: '🌼', z: 1, w: 0.6, h: 1.02, d: 0.6, v: 2 }, bucket: { n: '水桶', e: '🪣', z: 0, w: 0.36, h: 0.33, d: 0.41, v: 3 },
    clawmachine: { n: '夹娃娃机', e: '🕹️', z: 2, w: 0.9, h: 1.89, d: 1.02, v: 2 }, fruitbox: { n: '水果箱', e: '🍊', z: 0, w: 0.7, h: 0.46, d: 0.52, v: 3 },
    clock: { n: '老爷钟', e: '🕰️', z: 1, w: 0.58, h: 1.93, d: 0.34, v: 2 }, books: { n: '一叠书', e: '📚', z: 0, w: 0.42, h: 0.37, d: 0.33, v: 2 }, statue: { n: '石像', e: '🗿', z: 1, w: 0.6, h: 1.59, d: 0.6, v: 1 }, guitar: { n: '吉他', e: '🎸', z: 0, w: 0.38, h: 1.05, d: 0.3, v: 2 }, cattree: { n: '猫爬架', e: '🐱', z: 2, w: 0.84, h: 1.75, d: 0.84, v: 1 }, pot: { n: '汤锅', e: '🍲', z: 0, w: 0.36, h: 0.34, d: 0.36, v: 2 },
    radio: { n: '收音机', e: '📻', z: 0, w: 0.44, h: 0.42, d: 0.22, v: 1 }, fishbowl: { n: '金鱼缸', e: '🐟', z: 0, w: 0.46, h: 0.4, d: 0.45, v: 1 }, balloonstand: { n: '气球架', e: '🎈', z: 1, w: 0.5, h: 2.32, d: 0.5, v: 1 }, sink: { n: '洗碗槽', e: '🚰', z: 2, w: 1, h: 1.2, d: 0.67, v: 1 }, piano: { n: '钢琴', e: '🎹', z: 2, w: 1.5, h: 1.21, d: 0.64, v: 1, no: 1 }, tableround: { n: '圆桌', e: '🟤', z: 2, w: 1.2, h: 0.76, d: 1.2, v: 1, no: 1 },
    // 吉隆坡 KLCC
    redchair: { n: '塑料椅', e: '🪑', z: 1, w: 0.52, h: 0.86, d: 0.54, v: 3 }, durianbasket: { n: '一篮榴莲', e: '🧺', z: 1, w: 0.74, h: 0.79, d: 0.74, v: 2 }, bollard: { n: '路墩', e: '💡', z: 0, w: 0.34, h: 0.92, d: 0.34, v: 2 }, streetsign: { n: '路牌', e: '🪧', z: 1, w: 1.24, h: 1.22, d: 0.2, v: 3 },
    planterbox: { n: '长花槽', e: '🌺', z: 1, w: 1.32, h: 0.92, d: 0.54, v: 2 }, flagstand: { n: '国旗', e: '🇲🇾', z: 0, w: 0.4, h: 1.78, d: 0.4, v: 1 }, bush: { n: '草丛', e: '🌳', z: 1, w: 1.5, h: 0.91, d: 1.2, v: 2, o: v => (v ? { v: 'flower' } : {}) }, mailbox: { n: '信箱', e: '📮', z: 0, w: 0.35, h: 1.17, d: 0.48, v: 1, o: () => ({ color: 0xe4402f }) }, hydrant: { n: '消防栓', e: '🧯', z: 0, w: 0.48, h: 0.83, d: 0.44, v: 1 },
    car: { n: '德士', e: '🚕', z: 2, w: 2.03, h: 1.46, d: 3.82, v: 1, no: 1, o: () => ({ v: 0 }) },
  };
  let hid = null;
  POS_T.add('hidm'); POS_T.add('hidb'); POS_T.add('hids');

  // ───── 小工具 ─────
  const hidG = () => S && S.phase === 'play' && S.game === 'hide' && S.g;
  const hidLocal = G => { G = G || hidG(); return !!G && role === 'host' && G.ids.every(id => id === me.id || isBot(id)) && S.players.every(p => p.id === me.id || p.bot || isBot(p.id)); }; // 房间里只有我 + 电脑：不用网络
  function hidSave(fn) { // 一个人玩：直接改自己手机的状态（不碰服务器）；有别人：照常 save
    if (!hidLocal()) return save(fn);
    const next = JSON.parse(JSON.stringify(S)); if (fn(next) === false) return Promise.resolve(false);
    S = next; render(); return Promise.resolve(true);
  }
  const hidSend = m => { if (!hidLocal()) bcast(m); };
  function hidNow(m) { if (hidLocal()) return; bcast(m); try { if (outTimer) clearTimeout(outTimer); netFlush(); } catch {} } // 戳 / 出声 / 分身：不排队，马上送
  const hidName = id => (id === me.id ? '你' : pname(id));
  const hidDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const hidWrap = a => { while (a > Math.PI) a -= 6.28319; while (a < -Math.PI) a += 6.28319; return a; };
  const hidDim = {}, hidVi = {}; // k -> [宽, 高, 深]：碰撞用脚下的大小（foot）；hidVis = 看起来的大小（叶子、招牌会伸出去）
  function hidSize(k) {
    if (hidDim[k]) return hidDim[k]; const P = HID_P[k]; let s = [P.w, P.h, P.d];
    try { const W = typeof WK_PROPS !== 'undefined' && WK_PROPS[k]; if (W && W.size) { const f = W.foot || [W.size[0], W.size[2]]; s = [f[0], W.size[1], f[1]]; } } catch {}
    return (hidDim[k] = s);
  }
  function hidVis(k) { if (hidVi[k]) return hidVi[k]; let s = hidSize(k); try { const W = typeof WK_PROPS !== 'undefined' && WK_PROPS[k]; if (W && W.size) s = [Math.max(s[0], W.size[0]), s[1], Math.max(s[2], W.size[2])]; } catch {} return (hidVi[k] = s); }
  // 角色：这一局一开始抓的人，或者已经被抓到的人
  const hidIsSeek = (G, id) => (G.sk[G.rn] || []).includes(id) || !!(G.got || {})[id] || !!(hid && hid.got[id]);
  const hidHiders = G => G.ids.filter(id => !hidIsSeek(G, id)), hidSeekers = G => G.ids.filter(id => hidIsSeek(G, id));
  const hidHpOf = (id, b) => { const h = hid, hurt = h.hurt[id] || 0; return Math.max(1, (b && b.p >= 0 ? HID.HP : 1) - hurt); };
  const hidRate = b => (b.p >= 0 ? HID.RATE[HID_P[hid.M.props[b.p].k].z] : 0.25);

  // ───── 碰撞：全部是会转的长方块（x z 半宽 半深 角度 底 顶）+ 圆的人 ─────
  const hidCol = (x, z, w, d, a, y0, y1, o) => ({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(a), s: Math.sin(a), y0, y1, rr: Math.hypot(w, d) / 2, ...o });
  function hidPropCol(k, x, y, z, a, o) { const s = hidSize(k); return hidCol(x, z, s[0], s[2], a, y, y + s[1], o); }
  const HID_NB = []; // 推开、找地板每一格都要用：同一个清单重复用，不一直丢新的给手机清
  function hidNear(M, x, z, r, to) { // 附近的固定东西（2 米一格）
    const out = to || [], q = ++M.mark; out.length = 0; for (let i = Math.floor((x - r) / 2); i <= Math.floor((x + r) / 2); i++) for (let j = Math.floor((z - r) / 2); j <= Math.floor((z + r) / 2); j++) { const L = M.hash.get(i * 4096 + j); if (L) for (let n = 0; n < L.length; n++) { const c = L[n]; if (c.mk !== q) { c.mk = q; out.push(c); } } }
    return out;
  }
  function hidHash(M) { M.hash = new Map(); M.mark = 0; for (const c of M.col) { const r = c.rr + 0.05; for (let i = Math.floor((c.x - r) / 2); i <= Math.floor((c.x + r) / 2); i++) for (let j = Math.floor((c.z - r) / 2); j <= Math.floor((c.z + r) / 2); j++) { const k = i * 4096 + j; let L = M.hash.get(k); if (!L) M.hash.set(k, (L = [])); L.push(c); } } }
  function hidOut(c, x, z, r) { // 圆碰到方块：要推多少才出来
    const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > c.rr + r || Math.abs(dz) > c.rr + r) return null;
    const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, qx = clamp(lx, -c.hw, c.hw), qz = clamp(lz, -c.hd, c.hd); let nx = lx - qx, nz = lz - qz, d = Math.hypot(nx, nz), k;
    if (d >= r) return null;
    if (d > 1e-5) { k = (r - d) / d; nx *= k; nz *= k; }
    else { const ex = c.hw - Math.abs(lx), ez = c.hd - Math.abs(lz); if (ex < ez) { nx = (lx < 0 ? -1 : 1) * (ex + r); nz = 0; } else { nx = 0; nz = (lz < 0 ? -1 : 1) * (ez + r); } }
    return [nx * c.c + nz * c.s, -nx * c.s + nz * c.c];
  }
  const hidEdge = (c, x, z) => { const dx = x - c.x, dz = z - c.z, lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c; return Math.hypot(Math.max(0, Math.abs(lx) - c.hw), Math.max(0, Math.abs(lz) - c.hd)); }; // 离方块边边多远
  const hidHit = { t: 1, x: 0, z: 0, nx: 0, nz: 0 }; // 上一次 hidSeg 碰到的那一面（朝向起点）；nx nz 都是 0 = 碰到的是顶
  function hidSeg(M, x0, y0, z0, x1, y1, z1, tall, dyn, near) { // 一条线第一次碰到「高的东西 / 墙」在哪里（0–1，1 = 没挡）
    let best = 1; hidHit.t = 1; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, L = Math.hypot(x1 - x0, z1 - z0) / 2 + 0.5, list = near || (L > 6 ? M.col : hidNear(M, mx, mz, L));
    const X0 = Math.min(x0, x1), X1 = Math.max(x0, x1), Z0 = Math.min(z0, z1), Z1 = Math.max(z0, z1), test = c => {
      const cr = c.rr + 0.01; if (c.x + cr < X0 || c.x - cr > X1 || c.z + cr < Z0 || c.z - cr > Z1 || c.y1 - c.y0 < 0.01 || (tall && !c.wall && !c.cam && (c.y1 < tall || c.y0 > 0.3))) return;
      const ox = (x0 - c.x) * c.c - (z0 - c.z) * c.s, oz = (x0 - c.x) * c.s + (z0 - c.z) * c.c, dx = (x1 - x0) * c.c - (z1 - z0) * c.s, dz = (x1 - x0) * c.s + (z1 - z0) * c.c; let a = 0, b = best, an = -1, as = 0;
      for (let n = 0; n < 3; n++) { const o = n === 0 ? ox : n === 1 ? oz : y0, d = n === 0 ? dx : n === 1 ? dz : y1 - y0, lo = n === 0 ? -c.hw : n === 1 ? -c.hd : c.y0, hi = n === 0 ? c.hw : n === 1 ? c.hd : c.y1; if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return; continue; } let t0 = (lo - o) / d, t1 = (hi - o) / d; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; } if (t0 > a) { a = t0; an = n; as = d > 0 ? -1 : 1; } b = Math.min(b, t1); if (a > b) return; }
      if (tall && a === 0 && best > 0) return; if (a < best) { best = a; hidHit.t = a; hidHit.x = x0 + (x1 - x0) * a; hidHit.z = z0 + (z1 - z0) * a; hidHit.nx = an === 0 ? c.c * as : an === 1 ? c.s * as : 0; hidHit.nz = an === 0 ? -c.s * as : an === 1 ? c.c * as : 0; } // 起点已经在里面（贴着架子站）：不算挡
    };
    for (let i = 0; i < list.length; i++) test(list[i]); if (dyn) for (let i = 0; i < dyn.length; i++) test(dyn[i]); return best;
  }
  const hidLOS = (a, b) => hidSeg(hid.M, a.x, a.y + 1.3, a.z, b.x, b.y + 0.35, b.z, 1.5) > 0.97; // 看不看得到（墙、高柜子会挡）

  const hidWallsBy = (x, z, r) => hidNear(hid.M, x, z, r).filter(c => c.wall);
  function hidWallOff(b, c, W) { // 我和这个东西中间隔着一道墙吗（最近的边边和正中间都被挡才算；站在墙头上的不算）
    if (!W.length) return false; const L = W.filter(w => w.y1 > c.y0 + 0.2); if (!L.length) return false; const dx = b.x - c.x, dz = b.z - c.z, u = clamp(dx * c.c - dz * c.s, -c.hw, c.hw), v = clamp(dx * c.s + dz * c.c, -c.hd, c.hd), y0 = b.y + 1.1, y1 = clamp(y0, c.y0 + 0.02, Math.max(c.y0 + 0.02, c.y1 - 0.02));
    return hidSeg(hid.M, b.x, y0, b.z, c.x + u * c.c + v * c.s, y1, c.z - u * c.s + v * c.c, 0, null, L) < 1 && hidSeg(hid.M, b.x, y0, b.z, c.x, y1, c.z, 0, null, L) < 1;
  }

  // ───── 找路（电脑用）：0.4 米一格 + A* ─────
  function hidNav(M) {
    const C = HID.CELL, nx = Math.ceil((M.x1 - M.x0) / C), nz = Math.ceil((M.z1 - M.z0) / C), ok = new Uint8Array(nx * nz); M.nav = { nx, nz, ok };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = M.x0 + (i + 0.5) * C, z = M.z0 + (j + 0.5) * C; ok[j * nx + i] = hidNear(M, x, z, 0.35).some(c => c.y0 < 1.4 && c.y1 > HID.STEP && hidOut(c, x, z, 0.3)) ? 0 : 1; }
    // 只留从出生点走得到的
    const seen = new Uint8Array(nx * nz), s = hidCell(M, M.spS.x, M.spS.z), q = s >= 0 ? [s] : []; if (s >= 0) seen[s] = 1; let n = 0;
    while (q.length) { const k = q.pop(); n++; const i = k % nx, j = (k - i) / nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, w = v * nx + u; if (u >= 0 && v >= 0 && u < nx && v < nz && ok[w] && !seen[w]) { seen[w] = 1; q.push(w); } } }
    M.nav.open = ok.reduce((a, b) => a + b, 0); M.nav.ok = seen; M.nav.reach = n;
  }
  function hidCell(M, x, z) { // 最近的走得到的格子
    const { nx, nz, ok } = M.nav, C = HID.CELL, ci = clamp(Math.floor((x - M.x0) / C), 0, nx - 1), cj = clamp(Math.floor((z - M.z0) / C), 0, nz - 1); let best = -1, bd = 1e9;
    for (let r = 0; r < 9; r++) { for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= nx || j >= nz || !ok[j * nx + i]) continue; const d = (M.x0 + (i + 0.5) * C - x) ** 2 + (M.z0 + (j + 0.5) * C - z) ** 2; if (d < bd) { bd = d; best = j * nx + i; } } if (best >= 0) return best; }
    return best;
  }
  function hidPath(M, x0, z0, x1, z1) {
    const { nx, nz, ok } = M.nav, C = HID.CELL, s = hidCell(M, x0, z0), e = hidCell(M, x1, z1); if (s < 0 || e < 0) return [];
    const g = new Float32Array(nx * nz).fill(1e9), from = new Int32Array(nx * nz).fill(-1), ex = e % nx, ez = (e - ex) / nx, H = [], F = new Float32Array(nx * nz), hh = k => { const i = k % nx, j = (k - i) / nx, a = Math.abs(i - ex), b = Math.abs(j - ez); return Math.max(a, b) + 0.41 * Math.min(a, b); };
    const push = k => { let i = H.push(k) - 1; while (i > 0) { const p = (i - 1) >> 1; if (F[H[p]] <= F[H[i]]) break; const t = H[p]; H[p] = H[i]; H[i] = t; i = p; } };
    const pop = () => { const r = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < H.length && F[H[a]] < F[H[m]]) m = a; if (b < H.length && F[H[b]] < F[H[m]]) m = b; if (m === i) break; const t = H[m]; H[m] = H[i]; H[i] = t; i = m; } } return r; };
    g[s] = 0; F[s] = hh(s); push(s); let n = 0;
    while (H.length && n++ < 12000) {
      const k = pop(); if (k === e) break; const i = k % nx, j = (k - i) / nx;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const u = i + a, v = j + b, w = v * nx + u; if (u < 0 || v < 0 || u >= nx || v >= nz || !ok[w]) continue; if (a && b && (!ok[j * nx + u] || !ok[v * nx + i])) continue; const c = g[k] + (a && b ? 1.41 : 1); if (c < g[w] - 1e-4) { g[w] = c; F[w] = c + hh(w); from[w] = k; push(w); } }
    }
    if (g[e] > 1e8) return []; const P = []; for (let k = e; k >= 0; k = from[k]) { const i = k % nx, j = (k - i) / nx; P.push([M.x0 + (i + 0.5) * C, M.z0 + (j + 0.5) * C]); } P.reverse();
    const free = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(d / 0.2); for (let q = 1; q < m; q++) { const x = a[0] + (b[0] - a[0]) * q / m, z = a[1] + (b[1] - a[1]) * q / m, i = Math.floor((x - M.x0) / C), j = Math.floor((z - M.z0) / C); if (!ok[j * nx + i]) return false; } return true; };
    const out = []; let at = 0; while (at < P.length - 1) { let to = Math.min(P.length - 1, at + 14); while (to > at + 1 && !free(P[at], P[to])) to--; out.push(P[to]); at = to; } return out;
  }

  // ───── 地图：照种子搭（每部手机一样）。先摆一个一个小场景，再沿着墙加杂物 ─────
  function hidMap(kind, seed) {
    const R = rng32((seed ^ (kind === 'house' ? 0x51ab : kind === 'klcc' ? 0x6c1c : 0x9c3d)) >>> 0), M = { kind, seed, props: [], col: [], walls: [], wl: [], rooms: [], doors: [], deco: [], wins: [], x0: 0, x1: 0, z0: 0, z1: 0, spS: { x: 0, z: 0 }, spH: [] };
    const pick = a => a[Math.floor(R() * a.length)], rr = (a, b) => a + (b - a) * R(), Q = Math.PI / 2;
    const B = {
      R, pick, rr, Q, M,
      room(n, x0, z0, x1, z1, fl) { const r = { n, x0, z0, x1, z1, fl, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }; M.rooms.push(r); return r; },
      wall(x0, z0, x1, z1, h, gaps, o) { // 一道墙，gaps = [[从头算几米, 宽]]：门洞
        const hz = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = hz ? x1 - x0 : z1 - z0, t = (o && o.t) || 0.2; let at = 0; M.wl.push({ x0, z0, hz, L, h, gaps: gaps || [], ...o });
        const seg = (a, b) => { if (b - a < 0.05) return; const m = (a + b) / 2, w = { x: hz ? x0 + m : x0, z: hz ? z0 : z0 + m, w: hz ? b - a : t, d: hz ? t : b - a, h, hz, ...o }; M.walls.push(w); M.col.push(hidCol(w.x, w.z, w.w + 0.02, w.d + 0.02, 0, 0, (o && o.ch) || h, { wall: h > 1.6 ? 1 : 0, solid: 1 })); };
        for (const [p, w] of (gaps || []).slice().sort((a, b) => a[0] - b[0])) { seg(at, p - w / 2); const q = { x: hz ? x0 + p : x0, z: hz ? z0 : z0 + p, w, hz, h }; M.doors.push(q); if (h > 2.2) M.col.push(hidCol(q.x, q.z, hz ? w : t, hz ? t : w, 0, 2.08, h, { wall: 1, solid: 1 })); at = p + w / 2; } seg(at, L);
      },
      put(k, x, z, a = 0, o = {}) { // 放一个东西；o.y = 放在多高、o.v = 哪一种颜色
        const v = o.v != null ? o.v : Math.floor(R() * HID_P[k].v), p = { k, v, x: +x.toFixed(2), y: +(o.y || 0).toFixed(3), z: +z.toFixed(2), a: +a.toFixed(3), i: M.props.length }; M.props.push(p); if (k === 'stall') M.col.push(hidCol(p.x + 0.16 * Math.sin(p.a), p.z + 0.16 * Math.cos(p.a), 3, 2.25, p.a, 2, 3.1, { cam: 1 })); if (!HID_P[k].soft) { p.c = hidPropCol(k, p.x, p.y, p.z, p.a, { i: p.i, solid: 1 }); M.col.push(p.c); } return p;
      },
      on(base, k, lx, lz, a = 0, o = {}) { const c = Math.cos(base.a), s = Math.sin(base.a); return B.put(k, base.x + lx * c + lz * s, base.z - lx * s + lz * c, base.a + a, { ...o, y: base.y + (HID_P[base.k].top || hidSize(base.k)[1]) }); }, // 放在另一个东西上面
      free(k, x, z, a, gap = 0.72, y = 0) { // 这里放得下吗：跟别的东西要嘛贴着、要嘛留一条走得过的路；门口不放
        const s = hidSize(k), n = hidPropCol(k, x, y, z, a), pts = []; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) pts.push([x + u * n.hw * n.c + v * n.hd * n.s, z - u * n.hw * n.s + v * n.hd * n.c]);
        if (pts.some(p => p[0] < M.x0 || p[0] > M.x1 || p[1] < M.z0 || p[1] > M.z1)) return false;
        for (const d of M.doors) if (Math.abs(x - d.x) < (d.hz ? d.w / 2 : 0.85) + n.rr * 0.8 && Math.abs(z - d.z) < (d.hz ? 0.85 : d.w / 2) + n.rr * 0.8) return false;
        for (const q of M.keep || []) if (Math.hypot(x - q[0], z - q[1]) < q[2] + n.rr) return false;
        for (const c of M.col) { if (c.y0 > y + s[1] || c.y1 < y + 0.02) continue; const fx = c.x - x, fz = c.z - z, fr = c.rr + n.rr + gap + 0.3; if (fx * fx + fz * fz > fr * fr) continue; /* 离很远：不用细算，结果一样（以前这里占起地图的一大半时间） */ let e = 9; for (const p of pts) e = Math.min(e, hidEdge(c, p[0], p[1])); const cr = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([u, v]) => [c.x + u * c.hw * c.c + v * c.hd * c.s, c.z - u * c.hw * c.s + v * c.hd * c.c]); for (const p of cr) e = Math.min(e, hidEdge(n, p[0], p[1])); if (e < 0.015 || (e > 0.16 && e < gap)) return false; }
        return true;
      },
      wallspot(rm, k) { // 靠着房间某一面墙的位置，背对墙
        const s = hidVis(k), g = 0.13 + s[2] / 2, sd = Math.floor(R() * 4), W = rm.x1 - rm.x0 - s[0] - 0.3, D = rm.z1 - rm.z0 - s[0] - 0.3, u = rr(-0.5, 0.5);
        return sd === 0 ? [rm.x + u * W, rm.z0 + g, 0] : sd === 1 ? [rm.x + u * W, rm.z1 - g, Math.PI] : sd === 2 ? [rm.x0 + g, rm.z + u * D, Q] : [rm.x1 - g, rm.z + u * D, -Q];
      },
      clutter(rm, list, n) { // 杂物：大部分靠墙，有时贴着旁边的东西
        let put = 0; for (let t = 0; t < n * 14 && put < n; t++) { const k = pick(list), near = R() < 0.25; let x, z, a; if (near) { const p = pick(M.props.filter(q => q.y === 0 && q.x > rm.x0 && q.x < rm.x1 && q.z > rm.z0 && q.z < rm.z1)); if (!p) continue; const s = hidVis(k), q = hidVis(p.k), sd = R() < 0.5 ? 1 : -1; x = p.x + sd * (q[0] / 2 + s[0] / 2 + 0.06) * Math.cos(p.a); z = p.z - sd * (q[0] / 2 + s[0] / 2 + 0.06) * Math.sin(p.a); a = p.a; } else [x, z, a] = B.wallspot(rm, k); if (x < rm.x0 || x > rm.x1 || z < rm.z0 || z > rm.z1 || !B.free(k, x, z, a)) continue; const q = B.put(k, x, z, a + (HID_P[k].z ? 0 : rr(-0.4, 0.4))); put++; if (k === 'box' && R() < 0.4) B.on(q, 'box', 0.03, 0, rr(-0.3, 0.3)); }
      },
      deco(k, x, z, a = 0, o = {}) { M.deco.push([k, +x.toFixed(2), +z.toFixed(2), +a.toFixed(3), o]); if (o.col) M.col.push(hidCol(x, z, o.col, o.col, a, 0, 3, { solid: 1 })); if (k === 'parasol') M.col.push(hidCol(x, z, 1.7, 1.7, a, 1.9, 2.45, { cam: 1 })); }, // 只是看的（不能变）
      hang(rm, list, n) { // 墙上挂的画、时钟：不挡门、不挡窗、不挂在高家具后面
        for (let t = 0, put = 0; t < n * 12 && put < n; t++) { const sd = Math.floor(R() * 4), u = rr(-0.42, 0.42), hz = sd < 2, x = hz ? rm.x + u * (rm.x1 - rm.x0) : sd === 2 ? rm.x0 + 0.13 : rm.x1 - 0.13, z = hz ? (sd ? rm.z1 - 0.13 : rm.z0 + 0.13) : rm.z + u * (rm.z1 - rm.z0); if (M.doors.some(d => Math.hypot(d.x - x, d.z - z) < d.w / 2 + 0.55) || M.wins.some(w => Math.hypot(w[0] - x, w[1] - z) < 1.35) || M.deco.some(d => Math.hypot(d[1] - x, d[2] - z) < 0.9) || M.props.some(p => p.y + hidSize(p.k)[1] > 1.35 && Math.hypot(p.x - x, p.z - z) < 0.9) || !M.wl.some(w => (w.h > 2 && (w.hz ? Math.abs(w.z0 - z) < 0.2 && x > w.x0 && x < w.x0 + w.L : Math.abs(w.x0 - x) < 0.2 && z > w.z0 && z < w.z0 + w.L)))) continue; B.deco(pick(list), x, z, sd === 0 ? 0 : sd === 1 ? Math.PI : sd === 2 ? Q : -Q, { y: rr(1.4, 1.55), seed: 1 + Math.floor(R() * 3) }); put++; }
      },
      loose(rm, list, n) { for (let t = 0, put = 0; t < n * 12 && put < n; t++) { const k = pick(list), x = rr(rm.x0 + 0.5, rm.x1 - 0.5), z = rr(rm.z0 + 0.5, rm.z1 - 0.5), a = rr(0, 6.28); if (!B.free(k, x, z, a, 0.7)) continue; B.put(k, x, z, a); put++; } }, // 随便丢在地上的小东西
    };
    if (kind === 'house') hidHouse(M, B); else if (kind === 'klcc') hidKlcc(M, B); else hidMarket(M, B);
    hidHash(M); hidNav(M); return M;
  }
  function hidHouse(M, B) { // 一间住着人的家：客厅、厨房、睡房、小孩房、厕所、走廊、阳台
    const { put, on, R, rr, Q, pick } = B, H = 2.5; Object.assign(M, { x0: -11, x1: 11, z0: -8, z1: 10.4 });
    const bed = B.room('睡房', -11, -8, -3.4, -1.5, 'carpet'), bath = B.room('厕所', -3.4, -8, 0.8, -1.5, 'tile'), kid = B.room('小孩房', 0.8, -8, 11, -1.5, 'mat'), hall = B.room('走廊', -11, -1.5, 11, 0.3, 'wood'), live = B.room('客厅', -11, 0.3, 1.6, 8, 'wood'), kit = B.room('厨房', 1.6, 0.3, 11, 8, 'kitchen'), bal = B.room('阳台', -11, 8, 11, 10.4, 'deck');
    M.keep = [[-7.5, -0.6, 0.6], [-1, -0.6, 0.6], [6, -0.6, 0.6], [-4.5, 5.6, 0.5]];
    B.wall(-11, -8, 11, -8, H, null, { out: 1 }); B.wall(-11, -8, -11, 8, H, null, { out: 1 }); B.wall(11, -8, 11, 8, H, null, { out: 1 });
    B.wall(-11, 8, 11, 8, H, [[4.4, 2.6], [19.6, 1.5]], { out: 1 }); B.wall(-11, 10.4, 11, 10.4, 1.05, null, { rail: 1, ch: 9 }); B.wall(-11, 8, -11, 10.4, 1.05, null, { rail: 1, ch: 9 }); B.wall(11, 8, 11, 10.4, 1.05, null, { rail: 1, ch: 9 });
    B.wall(-11, -1.5, 11, -1.5, H, [[4.2, 1.4], [9.7, 1.1], [13, 1.3], [17, 1.4]]); B.wall(-3.4, -8, -3.4, -1.5, H, [[4.6, 1.2]]); B.wall(0.8, -8, 0.8, -1.5, H); B.wall(-11, 0.3, 11, 0.3, H, [[3, 1.5], [9.6, 2.6], [18.2, 1.5]]); B.wall(1.6, 0.3, 1.6, 8, H, [[4.7, 2.6]]);
    Object.assign(bed, { w: ['panel', 0xcdbdf0] }); Object.assign(bath, { w: ['tile', 0xcfeaf2] }); Object.assign(kid, { w: ['paper', 0xffe08a] }); Object.assign(hall, { w: ['panel', 0xbfe0d2] }); Object.assign(live, { w: ['paper', 0xffd9b8] }); Object.assign(kit, { w: ['tile', 0xffe9c9] });
    M.wins = [[-7.4, -8, 1.5], [-1.2, -8, 1], [3.1, -8, 1.4], [7.4, -8, 1.4], [-11, 2.4, 1.4], [11, 4.6, 1.5], [11, -4.4, 1.4], [-9.2, 8, 1.3], [-1.4, 8, 1.6], [5, 8, 1.5]]; // 窗 [x, z, 宽]
    // 客厅
    const sofa = put('sofa', -7.4, 4.9, Math.PI), ct = put('coffeetable', -7.4, 3.4, 0), tv = put('tv', -7.4, 0.72, 0); on(ct, pick(['vase', 'fishbowl', 'teddy']), -0.02, -0.12); B.deco('rug', -7.4, 3.5, 0, { w: 4.4, d: 2.7, seed: 1 }); put('clock', -10.72, 4.4, Q); if (R() < 0.7) put('cattree', -3.1, 0.95, 0);
    put('armchair', -9.7, 3.5, Q + rr(-0.15, 0.15)); if (R() < 0.6) put('armchair', -5.1, 3.4, -Q + rr(-0.15, 0.15)); else { put('stool', -5.5, 3.1, 0); put('stool', -5.45, 3.75, 0); }
    put('lampfloor', -5.9, 5.2, 0); put('plant', -10.55, 0.85, 0); put('plant', -5.9, 0.85, 0); put('fan', -9.2, 0.75, 0.3);
    put('bookshelf', -10.72, 5.6, Q); put('bookshelf', -10.72, 6.68, Q); put('vase', -10.7, 7.5, 0); put('pillow', -8.7, 3.6 + rr(0, 0.3), 0.4); put('pillow', -6.2, 2.6, 1.1);
    for (let i = 0; i < 3; i++) if (R() < 0.8) put('shoes', -3.9 + i * 0.5, 7.7, Math.PI + rr(-0.3, 0.3)); put('umbrellastand', -4.55, 7.65, 0);
    put('piano', -8.6, 7.55, Math.PI); put('stool', -8.6, 6.75, 0); on(M.props[M.props.length - 2], pick(['vase', 'radio']), 0.4, 0);
    // 饭桌（客厅右边）
    const dt = put('table', -1.4, 5.2, 0); on(dt, 'ricecooker', -0.5, 0.05); B.deco('rug', -1.4, 5.2, 0, { w: 3, d: 2.4, seed: 2 }); on(dt, pick(['kettle', 'vase']), 0.35, -0.1); if (R() < 0.7) on(dt, 'vase', 0, 0.15); for (const [x, z, a] of [[-0.45, -0.85, 0], [0.45, -0.85, 0], [-0.45, 0.85, Math.PI], [0.45, 0.85, Math.PI]]) if (R() < 0.85) put('chair', -1.4 + x, 5.2 + z, a + rr(-0.2, 0.2)); if (R() < 0.6) put('chair', 0.02, 5.2, -Q);
    B.clutter(live, ['plant', 'plant', 'box', 'basket', 'chair', 'stool', 'fan', 'vase', 'books', 'guitar', 'lampfloor', 'radio', 'teddy'], 14); B.loose({ x0: -10, x1: 1, z0: 1, z1: 7.4 }, ['pillow', 'books', 'ball', 'stool', 'teddy', 'pillow', 'plant'], 6); B.hang(live, ['wallclock'], 1); B.hang(live, ['painting'], 5);
    // 厨房
    put('fridge', 2.15, 7.45, Math.PI); const cv = Math.floor(R() * 3); for (let i = 0; i < 3; i++) { const c = put(i === 2 ? 'sink' : 'counter', 3.4 + i * 1.02 + (i > 1 ? 0.84 : 0), 7.55, Math.PI, { v: cv }); if (i < 2) on(c, pick(['ricecooker', 'kettle', 'pot']), rr(-0.2, 0.2), 0.05, rr(-0.3, 0.3)); if (i === 1) put('stove', 5.33, 7.55, Math.PI); }
    for (let i = 0; i < 4; i++) { const c = put('counter', 10.57, 6.6 - i * 1.02, -Q, { v: cv }); if (R() < 0.75) on(c, pick(['ricecooker', 'pot', 'kettle', 'fishbowl', 'radio']), rr(-0.25, 0.25), 0, rr(-0.3, 0.3)); }
    const isl = put('table', 5.2, 3.7, 0); B.deco('rug', 8.4, 5.5, 0, { w: 2.9, d: 2.6, seed: 2 }); const rt = put('tableround', 8.4, 5.5, 0); on(rt, pick(['vase', 'fishbowl']), 0, 0); for (const [x, z, a] of [[0, -0.92, 0], [0, 0.92, Math.PI], [-0.92, 0, Q], [0.92, 0, -Q]]) if (R() < 0.85) put('chair', 8.4 + x, 5.5 + z, a + rr(-0.2, 0.2)); on(isl, 'pot', rr(-0.6, -0.3), 0.1); on(isl, 'ricecooker', rr(0.4, 0.6), 0.1); on(isl, 'kettle', 0.1, -0.2); for (const [x, a] of [[-0.55, 0], [0.55, 0]]) { put('stool', 5.2 + x, 2.85, a); if (R() < 0.8) put('stool', 5.2 + x, 4.55, a); }
    put('waterjug', 10.6, 2.35, -Q); put('bin', 2.0, 0.85, 0); put('washer', 10.5, 0.85, -Q); B.clutter(kit, ['box', 'stool', 'bin', 'basket', 'waterjug', 'chair', 'plant', 'sack', 'bucket', 'coolerbox'], 13); B.loose({ x0: 2.4, x1: 10, z0: 1, z1: 7 }, ['stool', 'basket', 'box', 'bucket', 'sack'], 4); B.hang(kit, ['wallclock'], 1); B.hang(kit, ['painting'], 2);
    // 睡房
    put('bed', -7.4, -6.85, 0); const nd = put('stool', -8.65, -7.55, 0), nd2 = put('stool', -6.15, -7.55, 0); on(nd, 'vase', 0, 0); if (R() < 0.6) on(nd2, 'teddy', 0, 0); put('wardrobe', -10.6, -5.2, Q); if (R() < 0.7) put('wardrobe', -10.6, -3.95, Q); put('lampfloor', -5.6, -7.5, 0); put('suitcase', -4.0, -7.6, 0); put('suitcase', -4.55, -7.6, 0); put('pillow', -6.9, -5.1, 0.7); put('armchair', -4.1, -5.6, -Q); B.deco('rug', -7.4, -5, 0, { w: 3.4, d: 2.2, seed: 3 }); put('guitar', -10.6, -7.4, 0.6);
    B.clutter(bed, ['basket', 'suitcase', 'box', 'chair', 'plant', 'fan', 'books', 'bin', 'stool', 'umbrellastand'], 10); B.hang(bed, ['painting'], 4);
    // 厕所
    put('bathtub', -1.3, -7.5, 0); put('toilet', 0.35, -5.4, -Q); put('washer', -2.98, -7.4, Q); if (R() < 0.6) put('washer', -2.98, -6.6, Q); put('basket', -2.95, -5.85, Q); put('basket', 0.4, -7.5, 0); B.clutter(bath, ['bucket', 'bin', 'basket', 'stool', 'plant'], 4);
    // 小孩房
    put('bed', 9.85, -6.85, 0); put('desk', 1.55, -5.4, Q); put('chair', 2.3, -5.4, -Q); put('bookshelf', 4.4, -7.75, 0); put('bookshelf', 5.5, -7.75, 0); const ks = put('coffeetable', 6.2, -4.6, 0); B.deco('rug', 6.2, -4.4, 0, { w: 4, d: 2.8, seed: 2 }); on(ks, 'teddy', 0, -0.05, 0.3); for (let i = 0; i < 3; i++) put('stool', 5.7 + i * 0.5, -3.75 - (i === 1 ? 0 : 0.05), 0);
    B.clutter(kid, ['box', 'toyblocks', 'teddy', 'books', 'chair', 'basket', 'ball', 'lampfloor', 'plant', 'guitar', 'cattree'], 11); B.hang(kid, ['painting'], 4); B.loose({ x0: 2.8, x1: 9, z0: -6.8, z1: -2.2 }, ['ball', 'toyblocks', 'teddy', 'pillow', 'books'], 8);
    // 走廊、阳台
    if (R() < 0.8) put('washer', 10.5, 9.7, -Q);
    B.clutter(hall, ['shoes', 'plant', 'umbrellastand', 'box', 'vase', 'suitcase', 'books', 'bin', 'umbrellastand', 'shoes'], 14); B.hang(hall, ['painting'], 5); B.clutter(bal, ['plant', 'plant', 'planter', 'bucket', 'basket', 'chair', 'stool', 'box', 'waterjug'], 17);
    // 外面的院子（隔着矮墙看得到）
    for (const [k, x, z, s] of [['tree', -15, -4, 1.1], ['tree', -14.4, 5, 1], ['tree', 15.2, -6, 1], ['tree', 14.8, 7.5, 1.15], ['tree', -6, 15.4, 1.1], ['tree', 7.5, 15.6, 1], ['tree', -10, -12.4, 1], ['tree', 3, -13, 1.1], ['bush', -3, 12.4, 1], ['bush', 1.5, 12.8, 1.1], ['bush', 11.5, 13, 1], ['bush', -11.5, 12.6, 1], ['bush', 13, 1, 1], ['bush', -13, 1, 1], ['flowers', -7, 12, 1], ['flowers', -5.8, 12.4, 1], ['flowers', 4.6, 12.2, 1], ['flowers', 8.6, 12.2, 1]]) B.deco(k, x, z, rr(0, 6), { s, seed: 1 + Math.floor(R() * 3) }); for (let i = 0; i < 14; i++) B.deco('fence', -14 + i * 2.05, 14, 0);
    M.spS = { x: -1.4, z: 2.2 }; M.spH = [[-7.4, 2.2], [3.6, 2.2], [8, 2.4], [-7.6, -4], [6.5, -5.8], [-1.2, -4], [-3, 9.2], [4, 9.2], [-9, 7.2], [8.8, 3.6]];
  }
  function hidMarket(M, B) { // 夜市：中间一条街，两排摊子，后巷放货，前面坐着吃
    const { put, on, R, rr, Q, pick } = B; Object.assign(M, { x0: -15, x1: 15, z0: -10.5, z1: 10.5 });
    const back = B.room('后巷', -15, -10.5, 15, -6.4, 'alley'), st = B.room('大街', -15, -6.4, 15, 4.6, 'street'), eat = B.room('座位区', -15, 4.6, 9, 10.5, 'plaza'), park = B.room('停车', 9, 4.6, 15, 10.5, 'street');
    const nm = { ch: 9 }; B.wall(-15, -10.5, 15, -10.5, 3.6, null, { shop: 1, ...nm }); B.wall(-15, 10.5, 15, 10.5, 3, null, { shop: 2, ...nm }); B.wall(-15, -10.5, -15, 10.5, 3, null, { shop: 3, ...nm }); B.wall(15, -10.5, 15, 10.5, 3, null, { shop: 3, ...nm });
    M.keep = [[0, 0, 1.3], [-9, 0, 0.7], [9, 0, 0.7]];
    // 北边一排摊子（面向大街 +z），每摊前后都有自己的东西
    [-12, -7.2, -2.4, 2.4, 7.2, 12].forEach((x, i) => {
      const s = put('stall', x, -5.1, 0, { v: i }); for (const u of [-1, 1]) if (R() < 0.75) put(pick(['gastank', 'gastank', 'coolerbox', 'bucket', 'sack']), x + u * 0.75, -6.35, rr(-0.2, 0.2));
      if (R() < 0.8) put('signboard', x + (R() < 0.5 ? -1.78 : 1.78), -4.1, rr(-0.3, 0.3)); const n = 1 + Math.floor(R() * 3); for (let q = 0; q < n; q++) put(i % 2 ? 'plasticstool' : pick(['plasticstool', 'fruitbox']), x - 0.6 + q * 0.6, -3.85, rr(-0.3, 0.3));
    });
    // 南边一排（面向大街 -z），少一点，留路去座位区
    [-11, -5.6, 0.2, 6].forEach((x, i) => { put('stall', x, 3.7, Math.PI, { v: (i + 3) % 6 }); if (R() < 0.8) put('signboard', x + 1.78, 2.75, Math.PI + rr(-0.3, 0.3)); for (const u of [-1, 0, 1]) if (R() < 0.6) put(pick(['steamer', 'fruitbox', 'sack', 'bucket', 'gastank', 'coolerbox']), x + u * 0.8, 4.95, rr(-0.3, 0.3)); });
    // 街中间：灯笼架、三角锥、推车、长凳
    [-12, -6, 6, 12].forEach(x => put('lanternstand', x, -0.6 + rr(-0.3, 0.3), 0)); [[-10.2, 0.6], [-4, -1.2], [4.1, 0.7], [10.4, -1.1]].forEach(([x, z], i) => { const q = i % 2 ? put('bench', x, z, 0) : put('cart', x, z, Q); if (i % 2 && R() < 0.5) put('planter', x + 1.25, z, 0); void q; });
    for (const [x, z] of [[-14.2, -2.4], [-14.2, 1.6], [14.2, -2.4], [14.2, 1.8]]) { put('cone', x, z, 0); put('cone', x + (x < 0 ? 0.7 : -0.7), z + 0.1, 0); }
    put('vendingmachine', -14.45, -0.6, Q); put('vendingmachine', -14.45, 0.5, Q); put('clawmachine', 14.4, -0.7, -Q); put('clawmachine', 14.4, 0.35, -Q);
    // 座位区：折叠桌 + 塑料凳
    for (const [x, z] of [[-12.4, 7], [-9.2, 8.4], [-6, 6.9], [-2.8, 8.5], [0.4, 7], [3.6, 8.4], [6.8, 6.9]]) { const e = R() < 0.4, t = put('foldtable', x + rr(-0.2, 0.2), z, 0, e ? { v: 2 } : {}); if (e) on(t, pick(['steamer', 'kettle', 'pot']), rr(-0.25, 0.25), 0); for (const [u, v] of [[-0.85, 0], [0.85, 0], [0, -0.66], [0, 0.66]]) if (R() < 0.8) { const q = put('plasticstool', t.x + u + rr(-0.06, 0.06), t.z + v + rr(-0.06, 0.06), rr(0, 1)); if (R() < 0.08) on(q, 'plasticstool', 0, 0, 0, { v: q.v }); } }
    // 停车：一排摩托
    for (let i = 0; i < 4; i++) if (R() < 0.85) put('scooter', 10.6 + i * 1.05, 9.3, Math.PI + 0.12); put('trashcan', 9.7, 5.5, 0); put('trashcan', 14.4, 6.4, -Q); put('lanternstand', 9.7, 8.2, 0);
    B.clutter(back, ['crate', 'crate', 'barrel', 'gastank', 'trashcan', 'sack', 'box', 'coolerbox', 'bucket', 'fruitbox', 'plasticstool'], 26); B.clutter(eat, ['plasticstool', 'planter', 'planter', 'coolerbox', 'trashcan', 'crate', 'bench', 'fruitbox'], 13); B.clutter(park, ['cone', 'crate', 'barrel', 'planter', 'box'], 6); B.clutter(st, ['planter', 'barrel', 'crate', 'plasticstool'], 6); B.loose({ x0: -14, x1: 14, z0: -3.2, z1: 2.4 }, ['plasticstool', 'cone', 'fruitbox', 'bucket', 'crate', 'coolerbox', 'barrel'], 14);
    for (const p of M.props.filter(q => q.k === 'crate' && q.y === 0)) if (R() < 0.4) on(p, pick(['crate', 'fruitbox']), 0.02, 0, rr(-0.2, 0.2));
    for (const [x, z] of [[-9.2, 5.6], [-3, 5.9], [3.4, 5.8]]) B.deco('parasol', x, z, 0, { col: 0.5, seed: 1 + Math.floor(R() * 3) }); put('balloonstand', 8.3, 8.9, 0); if (B.free('balloonstand', -14.2, 5.4, 0)) put('balloonstand', -14.2, 5.4, 0);
    // 四周的店屋、路灯、灯串、电线
    for (let i = 0; i < 7; i++) { const x = -14.1 + i * 4.7; B.deco('shophouse', x, -12.75, 0, { seed: 1 + i }); B.deco('shophouse', x, 12.75, Math.PI, { seed: 4 + i }); } for (let i = 0; i < 4; i++) { const z = -7.6 + i * 4.75; B.deco('shophouse', -17.25, z, Q, { seed: 2 + i }); B.deco('shophouse', 17.25, z, -Q, { seed: 5 + i }); }
    for (const [x, z, a] of [[-14.3, -3.9, -0.5], [14.3, -3.9, Math.PI + 0.5], [-4.9, 9.9, 0], [8.7, 4.9, Q]]) B.deco('lamppost', x, z, a, { col: 0.4 }); for (const x of [-14.4, 14.4]) B.deco('powerpole', x, -9.9, 0, { col: 0.4 }); for (let i = 0; i < 3; i++) B.deco('wires', -9.6 + i * 9.6, -9.9, 0, { y: 6.2, len: 9.6 });
    for (const x of [-10.5, -3.5, 3.5, 10.5]) B.deco('bulbs', x, x % 2 ? -0.9 : -0.3, 0.06 * (x > 0 ? 1 : -1), { y: 4.7, len: 7 }); for (const x of [-10.8, -3, 4.8]) B.deco('bulbs', x, 7.6, 0, { y: 4.5, len: 7.8 }); for (const [x, z] of [[-7.6, 0.5], [6.9, -1.9]]) B.deco('manhole', x, z); for (let i = 0; i < 12; i++) B.deco('kerb', -14 + i * 2, 5.62, 0);
    M.spS = { x: 0, z: 0 }; M.spH = [[-9, -1.6], [-9, 1.4], [9, -1.8], [9, 1.6], [-12.5, 5.9], [0, -8], [-9, -8], [9, -8], [12, 7], [-4.4, 6.9]];
  }

  // 🏙️ 吉隆坡 KLCC：北边是湖和双塔，中间星形广场和喷泉，西边嘛嘛档和公园，东边榴莲档，南边德士站。
  // 双塔、湖、嘛嘛档、榴莲档、棕榈树是勾勾乐那一套（my.js），整片合成几块画；会挡人的在这里放碰撞，画的在 hidKlScene，两边位置要一样。
  const HID_KL = { fount: [0, -1.5], durian: [10.6, -9.3], palms: [[-14.1, -5.6], [-9.3, -3.4], [-13.2, 0.1], [-7.4, -9.4], [7, -7.3], [14.2, 2.2], [7.9, 1.9], [-7.3, 3.6]] };
  function hidKlcc(M, B) {
    const { put, on, R, rr, Q, pick } = B, wl = { ch: 9 }, C = (x, z, w, d, a, y1, o, y0 = 0) => M.col.push(hidCol(x, z, w, d, a, y0, y1, { solid: 1, ...o })); Object.assign(M, { x0: -15, x1: 15, z0: -10.5, z1: 10.5 });
    const lake = B.room('湖边', -15, -10.5, 15, -6.9, 'deck'), sq = B.room('双塔广场', -8, -6.9, 8, 6.8, 'plaza'), mk = B.room('嘛嘛档', -15, 0.8, -8, 6.8, 'check'), gr = B.room('公园', -15, -6.9, -8, 0.8, 'grass'), du = B.room('榴莲街', 8, -6.9, 15, 6.8, 'mat'), rd = B.room('德士站', -15, 6.8, 15, 10.5, 'street');
    B.wall(-15, -10.5, 15, -10.5, 1, null, wl); B.wall(-15, 10.5, 15, 10.5, 1, null, wl); B.wall(-15, -10.5, -15, 10.5, 1, null, wl); B.wall(15, -10.5, 15, 10.5, 1, null, wl); const [fx, fz] = HID_KL.fount, [dx, dz] = HID_KL.durian;
    for (const a of [0, Q / 2]) C(fx, fz, 2.85, 2.85, a, 1.7); C(dx, dz - 0.3, 5, 1.8, 0, 2.6); C(dx + 3.4, dz - 0.1, 2, 2.2, 0, 1.6); C(dx, dz - 0.1, 5.4, 3.2, 0, 3.6, { cam: 1, solid: 0 }, 2.85); for (const [x, z] of HID_KL.palms) C(x, z, 0.5, 0.5, 0, 3);
    M.keep = [[0, 3.6, 1.3], [-9.6, 7.3, 0.6], [6.6, 3.4, 0.6]];
    // 摊子：沙爹、拉茶面向广场，水果摊在榴莲档旁边，椰浆饭在湖边
    for (const [x, z, a, v] of [[-4.9, 5.7, Math.PI, 0], [4.9, 5.7, Math.PI, 1], [13.6, -2.6, -Q, 2], [-12, -8.7, 0, 5]]) { put('stall', x, z, a, { v }); const c = Math.cos(a), s = Math.sin(a), at = (u, w) => [x + u * c + w * s, z - u * s + w * c]; for (const u of [-1, 1]) if (R() < 0.8) put(pick(['gastank', 'coolerbox', 'bucket', 'sack']), ...at(u * 0.8, -1.2), a + rr(-0.2, 0.2)); put('signboard', ...at(R() < 0.5 ? -1.78 : 1.78, 0.95), a + rr(-0.3, 0.3)); const n = 1 + Math.floor(R() * 3); for (let q = 0; q < n; q++) put(v === 2 ? pick(['durianbasket', 'fruitbox']) : 'plasticstool', ...at(-0.75 + q * 0.75, 1.3), a + rr(-0.3, 0.3)); }
    // 湖边：一排长凳对着双塔，中间是长花槽和小路灯
    [-8.9, -5.4, -1.8, 1.8, 5.4].forEach((x, i) => { put('bench', x, -9.55, Math.PI); if (R() < 0.85) put(i % 2 ? 'flagstand' : 'bollard', x + 1.12, -9.6, 0); }); [-3.6, 0, 3.6].forEach(x => { if (R() < 0.8) put('planterbox', x, -7.75, 0); });
    // 广场：喷泉外面一圈花槽 / 长凳（中间留路），四个角是路墩
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Q / 2, x = fx + Math.sin(a) * 4.7, z = fz + Math.cos(a) * 4.7; if (R() < 0.9) put(i % 2 ? 'bench' : 'planterbox', x, z, i % 2 ? a + Math.PI : a); } for (const [x, z] of [[-7.4, -5.9], [7.4, -5.2], [-2.6, 6.2], [2.6, 6.2]]) for (const u of [0, 0.85]) if (R() < 0.85) put('bollard', x + (x < 0 ? u : -u), z, 0);
    // 嘛嘛档的桌椅：折叠桌 + 塑料椅 / 塑料凳；东边也有几张
    [[-13.2, 2.1], [-9.9, 2.9], [-13.2, 5.3], [9.7, 4.9], [12.9, 4.6], [10.6, 0.9]].forEach(([x, z], i) => { const e = R() < 0.35, t = put('foldtable', x + rr(-0.15, 0.15), z, 0, e ? { v: 2 } : {}); if (e) on(t, pick(['steamer', 'kettle', 'pot']), rr(-0.25, 0.25), 0); for (const [u, v, a] of [[-0.98, 0, Q], [0.98, 0, -Q], [-0.28, -0.78, 0], [0.28, 0.78, Math.PI]]) if (R() < 0.8) put(i % 3 === 2 ? 'plasticstool' : 'redchair', t.x + u + rr(-0.05, 0.05), t.z + v + rr(-0.05, 0.05), a + rr(-0.25, 0.25)); });
    // 榴莲档前面：一篮一篮的榴莲
    for (let i = 0; i < 5; i++) if (R() < 0.85) put('durianbasket', dx - 1.9 + i * 0.95, dz + 1.45 + rr(-0.08, 0.08), rr(0, 3)); put('streetsign', 7.2, -6.3, -0.3, { v: 1 });
    // 德士站：三辆德士排队，摩托车，路牌、三角锥、信箱、垃圾桶
    for (const x of [2.7, 7.7, 12.7]) put('car', x, 9.05, Q); for (let i = 0; i < 4; i++) if (R() < 0.85) put('scooter', -13.8 + i * 1.05, 9.35, Math.PI + 0.12); for (const x of [-7.9, -0.6]) { put('cone', x, 9.6, 0); put('cone', x, 8.4, 0); }
    put('streetsign', -6.6, 7.35, 0, { v: 0 }); put('streetsign', 8.2, 7.1, 0, { v: 2 }); put('mailbox', -9.1, 7.2, Math.PI); put('hydrant', 9.4, 7.1, 0); put('trashcan', -1.2, 7.2, 0); put('trashcan', 14.4, 0.4, -Q); put('trashcan', -14.4, -7.3, Q); put('vendingmachine', 14.4, 7.3, -Q); put('flagstand', -3.3, 7.2, 0); put('flagstand', 1.4, 7.2, 0);
    // 公园：草丛最多；其他地方照房间放杂物
    for (const [x, z] of [[-13.6, -3.6], [-11.4, -5.5], [-11.5, -1.9], [-13.7, -1.3], [-9.4, -0.6], [-11, 0.2], [-6.4, -4.4], [6.6, -3.2], [-6.3, 0.4], [6.3, 4.4], [13.9, -5], [-12.6, 7.4]]) { const X = x + rr(-0.35, 0.35), Z = z + rr(-0.3, 0.3), a = rr(0, 6.28); if (R() < 0.85 && B.free('bush', X, Z, a)) put('bush', X, Z, a); } B.loose({ x0: -14.8, x1: -8.2, z0: -6.8, z1: 0.6 }, ['planter', 'bench', 'bollard'], 5); B.clutter(lake, ['planterbox', 'planter', 'planter', 'bollard', 'flagstand', 'trashcan', 'coolerbox', 'crate'], 12); B.clutter(mk, ['redchair', 'plasticstool', 'crate', 'gastank', 'coolerbox', 'sack', 'planter'], 5); B.clutter(du, ['durianbasket', 'durianbasket', 'crate', 'crate', 'fruitbox', 'sack', 'barrel', 'planter'], 9); B.loose({ x0: -14.6, x1: 14.6, z0: 6.9, z1: 10.3 }, ['cone', 'cone', 'crate', 'planter', 'box', 'barrel', 'suitcase'], 7);
    B.loose({ x0: -7.4, x1: 7.4, z0: -6.4, z1: 4.6 }, ['bollard', 'planter', 'plasticstool', 'suitcase', 'cone', 'flagstand', 'ball'], 11); B.loose({ x0: 8.4, x1: 14.6, z0: -7, z1: 6.4 }, ['durianbasket', 'plasticstool', 'crate', 'redchair'], 7);
    for (const p of M.props.filter(q => q.k === 'crate' && q.y === 0)) if (R() < 0.4) on(p, pick(['crate', 'fruitbox']), 0.02, 0, rr(-0.2, 0.2));
    for (const [x, z] of [[11.4, 2.7]]) B.deco('parasol', x, z, 0, { col: 0.5, seed: 1 }); for (const [x, z, a] of [[-8.3, -6.5, -0.6], [8.5, -5.6, Math.PI + 0.6], [-7.9, 7.1, Q], [6.4, 7.1, Q]]) B.deco('lamppost', x, z, a, { col: 0.4, v: 'plain' });
    for (const [x, z, l] of [[-11.5, 4.2, 6.6], [11.4, 4.6, 6.6]]) B.deco('bulbs', x, z, 0, { y: 4.4, len: l });
    M.spS = { x: 0, z: 3.6 }; M.spH = [[-9.4, -6], [-6, 1.6], [6, 1.4], [9.2, -3.4], [-10.8, 7.8], [0, 8.2], [-4.6, -7], [4.6, -8.2], [10.2, 7.4], [-7.6, 5.4]]; hidOpen(M);
  }
  function hidOpen(M) { // 每个角落都要走得到：被杂物围住的空地，拿走围着它的一样东西，直到全部通
    const C = HID.CELL, nx = Math.ceil((M.x1 - M.x0) / C), nz = Math.ceil((M.z1 - M.z0) / C), hit = c => c.y0 < 1.4 && c.y1 > HID.STEP, blk = new Uint8Array(nx * nz), X = i => M.x0 + (i + 0.5) * C, Z = j => M.z0 + (j + 0.5) * C, mark = (c, d) => { if (!hit(c)) return; const r = c.rr + 0.3; for (let j = Math.max(0, Math.floor((c.z - r - M.z0) / C)); j <= Math.min(nz - 1, Math.floor((c.z + r - M.z0) / C)); j++) for (let i = Math.max(0, Math.floor((c.x - r - M.x0) / C)); i <= Math.min(nx - 1, Math.floor((c.x + r - M.x0) / C)); i++) if (hidOut(c, X(i), Z(j), 0.3)) blk[j * nx + i] += d; };
    for (const c of M.col) mark(c, 1); const gone = new Set(), can = M.props.filter(p => p.c && p.y === 0 && !HID_P[p.k].no);
    for (let t = 0; t < 40; t++) {
      const seen = new Int16Array(nx * nz), fill = (k, id) => { const q = [k]; seen[k] = id; let n = 0; while (q.length) { const e = q.pop(), i = e % nx, j = (e - i) / nx; n++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, w = v * nx + u; if (u >= 0 && v >= 0 && u < nx && v < nz && !blk[w] && !seen[w]) { seen[w] = id; q.push(w); } } } return n; };
      fill(Math.floor((M.spS.z - M.z0) / C) * nx + Math.floor((M.spS.x - M.x0) / C), 1); let id = 1, best = null; const bad = []; for (let k = 0; k < nx * nz; k++) if (!blk[k] && !seen[k]) { const n = fill(k, ++id); if (n > 1) bad.push(id); }
      if (!bad.length) { for (const p of can) { if (gone.has(p)) continue; const c = p.c, r = c.rr + 1.2; let ok = 0; for (let j = Math.max(0, Math.floor((c.z - r - M.z0) / C)); j <= Math.min(nz - 1, Math.floor((c.z + r - M.z0) / C)) && !ok; j++) for (let i = Math.max(0, Math.floor((c.x - r - M.x0) / C)); i <= Math.min(nx - 1, Math.floor((c.x + r - M.x0) / C)); i++) if (seen[j * nx + i] === 1 && hidEdge(c, X(i), Z(j)) < 1.1) { ok = 1; break; } if (!ok) { gone.add(p); for (const q of M.props) if (q.y > 0 && Math.hypot(q.x - p.x, q.z - p.z) < c.rr * 0.7) gone.add(q); } } break; } // 站在旁边也戳不到的东西：不放
      for (const p of can) { if (gone.has(p)) continue; const c = p.c, r = c.rr + 0.75, S = new Set(); for (let j = Math.max(0, Math.floor((c.z - r - M.z0) / C)); j <= Math.min(nz - 1, Math.floor((c.z + r - M.z0) / C)); j++) for (let i = Math.max(0, Math.floor((c.x - r - M.x0) / C)); i <= Math.min(nx - 1, Math.floor((c.x + r - M.x0) / C)); i++) { const e = seen[j * nx + i]; if ((e === 1 || bad.includes(e)) && hidEdge(c, X(i), Z(j)) < 0.75) S.add(e); } if (S.size < 2) continue; const v = (S.has(1) ? 100 : 0) + S.size * 10 - c.rr; if (!best || v > best.v) best = { v, p }; }
      if (!best) break; gone.add(best.p); mark(best.p.c, -1); for (const q of M.props) if (q.y > 0 && Math.hypot(q.x - best.p.x, q.z - best.p.z) < best.p.c.rr * 0.7) gone.add(q);
    }
    if (gone.size) { const G = new Set([...gone].map(p => p.c)); M.col = M.col.filter(c => !G.has(c)); M.props = M.props.filter(p => !gone.has(p)); M.props.forEach((p, i) => { p.i = i; if (p.c) p.c.i = i; }); }
  }
  const HID_KL_TH = { n: '吉隆坡傍晚', sky: ['#1f2a6e', '#6a4fa6', '#f28f8a', '#ffc98a'], fog: ['#7a5a98', 30, 150], sun: { c: '#ffd2a8', i: 1.35, d: [-0.55, 0.72, 0.42], disc: 1 }, hemi: ['#b4a8ff', '#e08a92', 1.5], rim: '#ffc0a0', rimK: 0.45, stars: 1, cloud: ['#f0a0a0', '#5a4290', 0.8], ncloud: 7,
    far: [['city', '#8a62a4', 17, 1], ['city', '#6b4a90', 11, 2], ['city', '#4c3878', 6.5, 3]], ground: { k: 'asphalt', a: '#6d6494', b: '#5c5484', c: '#7a70a0', edge: '#453e6c' }, path: { a: '#8d83a8', b: '#756b93', c: '#a79dc0', e: '#4a4469' }, glow: 1, lamps: 0.45 };
  function hidKlPaint(c, U, V, px) { // 整片地：花岗岩广场、湖（有双塔的倒影）、草地、红跑道、八角星、嘛嘛档的瓷砖、马路和德士格、双塔的影子
    const R = myRnd(11), box = (q, x, z, w, d) => { c.fillStyle = q; c.fillRect(U(x), V(z), w * px, d * px); }, el = (x, z, a, b) => { c.beginPath(); c.ellipse(U(x), V(z), a * px, b * px, 0, 0, 7); }, line = (q, w, P) => { c.strokeStyle = q; c.lineWidth = w * px; c.beginPath(); P.forEach(([x, z], i) => (i ? c.lineTo(U(x), V(z)) : c.moveTo(U(x), V(z)))); c.stroke(); }, [fx, fz] = HID_KL.fount;
    const tiles = (x0, z0, x1, z1, s, A) => { for (let z = z0, j = 0; z < z1 - 0.01; z += s, j++) for (let x = x0, i = 0; x < x1 - 0.01; x += s, i++) box(A[(i + j) % 2 + (R() < 0.12 ? 2 : 0)], x, z, Math.min(s, x1 - x) + 0.02, Math.min(s, z1 - z) + 0.02); }; c.lineCap = 'butt'; c.lineJoin = 'miter';
    tiles(-23, -18.6, 23, 18.6, 1, ['#9c94b8', '#a59dc1', '#928aae', '#aea6c8']); c.strokeStyle = 'rgba(60,48,104,.22)'; c.lineWidth = 0.035 * px; for (let x = -23; x <= 23; x++) { c.beginPath(); c.moveTo(U(x), V(-18.6)); c.lineTo(U(x), V(18.6)); c.stroke(); } for (let z = -18.6; z <= 18.6; z++) { c.beginPath(); c.moveTo(U(-23), V(z)); c.lineTo(U(23), V(z)); c.stroke(); }
    // 草地
    const grass = f => { c.save(); f(); c.clip(); box('#5c9c5e', -23, -19, 46, 38); for (let i = 0; i < 5200; i++) { const x = -23 + R() * 46, z = -19 + R() * 38; c.fillStyle = ['rgba(150,214,110,.5)', 'rgba(38,104,78,.35)', 'rgba(190,230,130,.35)'][i % 3]; c.fillRect(U(x), V(z), 0.05 * px, (0.1 + R() * 0.14) * px); } c.restore(); c.strokeStyle = '#f1ece2'; c.lineWidth = 0.16 * px; c.stroke(); }, rr = (x, z, w, d, r) => { c.beginPath(); c.roundRect(U(x), V(z), w * px, d * px, r * px); };
    grass(() => rr(-22, -7.2, 14.2, 7.9, 1.6)); grass(() => rr(14.9, -7, 8, 13.6, 1.2)); grass(() => rr(-22, 11.8, 44, 6, 1)); grass(() => rr(-22, 7.4, 6.6, 3.6, 1));
    // 红跑道
    const tr = (w, q, a = 10.4, b = 5.5) => { el(fx, fz, a, b); c.strokeStyle = q; c.lineWidth = w * px; c.stroke(); }; tr(2.1, '#f4efe4'); tr(1.9, '#c2584a'); tr(0.05, 'rgba(255,244,230,.8)', 10.7, 5.8); tr(0.05, 'rgba(255,244,230,.8)', 10.1, 5.2);
    // 嘛嘛档：红白瓷砖；榴莲街：帆布
    tiles(-15.6, 0.95, -8.2, 6.75, 0.55, ['#d98f6e', '#f0dcb8', '#cf8463', '#e6d0aa']); c.strokeStyle = '#7a3f4a'; c.lineWidth = 0.12 * px; c.strokeRect(U(-15.6), V(0.95), 7.4 * px, 5.8 * px); tiles(8.4, -9, 14.6, -6.6, 0.6, ['#4f8f86', '#5a9c92', '#47857c', '#66a89c']); c.strokeStyle = '#f2d080'; c.lineWidth = 0.1 * px; c.strokeRect(U(8.4), V(-9), 6.2 * px, 2.4 * px);
    for (let i = 0; i < 60; i++) { c.save(); c.translate(U(8.3 + R() * 6.4), V(-9 + R() * 9)); c.rotate(R() * 6); c.fillStyle = i % 2 ? 'rgba(206,190,90,.75)' : 'rgba(110,130,60,.7)'; c.fillRect(0, 0, 0.13 * px, 0.06 * px); c.restore(); }
    // 八角星（双塔从上面看的形状）
    c.fillStyle = '#f4efe4'; el(fx, fz, 3.75, 3.75); c.fill(); c.fillStyle = '#33477f'; el(fx, fz, 3.6, 3.6); c.fill(); for (const [r, f, s, w] of [[3.3, 'rgba(242,182,50,.4)', '#f6ecd6', 0.12], [2.35, 'rgba(120,214,236,.45)', '#f2b632', 0.1]]) for (const a of [0, 0.7854]) { c.save(); c.translate(U(fx), V(fz)); c.rotate(a); const q = r * 0.7071 * px; c.fillStyle = f; c.strokeStyle = s; c.lineWidth = w * px; c.fillRect(-q, -q, q * 2, q * 2); c.strokeRect(-q, -q, q * 2, q * 2); c.restore(); } for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.3927; c.fillStyle = '#ffe9a0'; el(fx + Math.cos(a) * 2.95, fz + Math.sin(a) * 2.95, 0.16, 0.16); c.fill(); }
    // 马路：路肩、双黄线、斑马线、德士格
    box('#544d7a', -23, 7.75, 46, 3.6); for (let i = 0; i < 900; i++) box(i % 2 ? 'rgba(170,160,210,.16)' : 'rgba(24,16,60,.18)', -23 + R() * 46, 7.75 + R() * 3.55, 0.06, 0.05); for (let i = 0; i < 46; i++) box(i % 2 ? '#2f2950' : '#f4efe6', -23 + i, 7.55, 1, 0.22); line('#ffce4a', 0.07, [[-23, 7.98], [23, 7.98]]); for (let i = 0; i < 5; i++) box('rgba(250,246,238,.92)', -5.6 + i * 0.95, 7.95, 0.52, 3.2);
    for (const x of [2.7, 7.7, 12.7]) { c.strokeStyle = '#ffd75a'; c.lineWidth = 0.09 * px; c.strokeRect(U(x - 2.25), V(8.15), 4.5 * px, 2.1 * px); c.fillStyle = 'rgba(255,215,90,.95)'; c.font = `900 ${0.62 * px}px Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TEKSI', U(x), V(9.2)); }
    c.fillStyle = 'rgba(255,250,240,.9)'; c.font = `900 ${1.15 * px}px "Arial Rounded MT Bold",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KLCC', U(0), V(fz + 5.52));
    // 湖：水纹、岸边、双塔的倒影、彩灯
    const L = c.createLinearGradient(0, V(-17), 0, V(-10.7)); L.addColorStop(0, '#2b7fb4'); L.addColorStop(1, '#57c3d8'); c.fillStyle = '#f4efe4'; rr(-21, -17.4, 42, 6.95, 1.6); c.fill(); c.fillStyle = '#2f3f78'; rr(-20.85, -17.25, 41.7, 6.65, 1.5); c.fill(); c.save(); c.fillStyle = L; rr(-20.7, -17.1, 41.4, 6.35, 1.4); c.fill(); c.clip();
    for (const e of [-1, 1]) for (let z = -17; z < -10.8; z += 0.17) { const t = (z + 17) / 6.2, w = 1.5 * (1 - t * 0.55); box(`rgba(246,246,255,${0.62 - t * 0.25})`, e * 4.3 - w + (R() - 0.5) * 0.35, z, w * 2, 0.1); if (R() < 0.5) box('rgba(255,226,140,.6)', e * 4.3 - w * 0.6 + (R() - 0.5) * 0.4, z, w, 0.07); } for (let x = -3; x < 3; x += 0.3) box('rgba(240,244,255,.5)', x, -14.4 + (R() - 0.5) * 0.1, 0.24, 0.16);
    for (const [x, q] of [[-9.5, '255,120,215'], [0, '110,216,255'], [9.5, '255,210,80']]) { const g = c.createRadialGradient(U(x), V(-13.4), 0, U(x), V(-13.4), 3.6 * px); g.addColorStop(0, `rgba(${q},.6)`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(U(x - 4), V(-17.4), 8 * px, 8 * px); }
    for (let i = 0; i < 260; i++) { const x = -21 + R() * 42, z = -17 + R() * 6.3, l = 0.3 + R() * 0.8; c.strokeStyle = i % 3 ? 'rgba(230,250,255,.42)' : 'rgba(24,74,140,.3)'; c.lineWidth = 0.05 * px; c.beginPath(); c.moveTo(U(x), V(z)); c.quadraticCurveTo(U(x + l / 2), V(z - 0.1), U(x + l), V(z)); c.stroke(); } c.restore();
    // 双塔长长的影子：塔身一层一层缩进去、尖顶、中间的天桥
    { const Z = y => -10.4 + y * 1.38, P = [[1.15, 0], [1.15, 5.2], [1, 5.25], [1, 6.4], [0.84, 6.45], [0.84, 7.3], [0.66, 7.35], [0.66, 8], [0.46, 8.05], [0.46, 8.5], [0.25, 8.95], [0.05, 11.2]], k = 1.25; c.fillStyle = 'rgba(36,24,86,.27)'; c.beginPath(); for (const e of [-1, 1]) { P.forEach(([r, y], i) => { const X = U(e * 3.9 - r * k), Y = V(Z(y)); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); P.slice().reverse().forEach(([r, y]) => c.lineTo(U(e * 3.9 + r * k), V(Z(y)))); c.closePath(); } c.fill(); c.fillRect(U(-3.9 + 1.15 * k), V(Z(4.2)), (7.8 - 2.3 * k) * px, 0.55 * px); for (const e of [-1, 1]) line('rgba(36,24,86,.27)', 0.14, [[e * 2.4, Z(2.9)], [e * 0.3, Z(4.2)]]); }
    // 棕榈树的影子
    for (const [x, z] of HID_KL.palms) { c.fillStyle = 'rgba(30,22,74,.3)'; for (let i = 0; i < 8; i++) { const a = i * 0.785 + x; c.save(); c.translate(U(x + 0.7), V(z + 0.5)); c.rotate(a); c.beginPath(); c.ellipse(0.95 * px, 0, 0.95 * px, 0.2 * px, 0, 0, 7); c.fill(); c.restore(); } line('rgba(30,22,74,.3)', 0.2, [[x, z], [x + 0.7, z + 0.5]]); }
  }
  function hidKlScene(sc, r) { // 看的东西：双塔 + 商场、喷泉、栏杆、国旗、嘛嘛档、榴莲档、棕榈树、对面的楼。一种材质，分几块，看不到的不画
    const mat = myMat() /* 要先画好贴图，下面才找得到每一格 */, b = myB(), rd = myRnd(23), Q = Math.PI / 2, O = (k, x, z, ry = 0, s = 1, y = 0) => b.obj(x, z, ry, y, s).tag(k), palm = (k, x, z, s = 0.85) => { O(k, x, z, 0, s); MYP.palm(b, rd); };
    O('N', 0, -21.6, -Q, 1.75); MYP.ktwin(b); for (const e of [-1, 1]) { O('N', e * 4.29, -21.6, 0, 1.75); b.lathe([[1.36, 0], [1.36, 0.62], [1.12, 0.72]], 8, 0xffffff, { uv: 'qg', e: 0.85, a: 0.3927 }); } // 塔脚亮着的大堂
    const bld = (k, x, z, ry, w, h, d, c, uv = 'qt') => { O(k, x, z, ry); b.box(w, h, d, c, { f: 'FLRT', uv, all: 1, e: 0.5, ct: 0x5a5288 }); }; bld('N', -17, -25, 0.25, 7, 13, 5, 0xc0b0ea); bld('N', 17.5, -25, -0.25, 7, 11, 5, 0xf0c0d0); bld('N', -26, -27, 0.4, 6, 9, 5, 0xa8b8f0); bld('N', 27, -26, -0.4, 6, 14, 5, 0xb8c8f8);
    for (const x of [-11.5, 11.5]) { palm('N', x, -18.4, 1); palm('N', x * 1.35, -18.6, 1.1); }
    // 湖边栏杆 + 国旗
    O('P', 0, -10.72); b.box(30.6, 0.07, 0.09, 0xf2b632, { y: 0.92, f: 'FKT' }); b.box(30.6, 0.05, 0.05, 0xe8ecf4, { y: 0.5, f: 'FKT' }); for (let i = 0; i <= 12; i++) b.box(0.13, 0.98, 0.13, 0x2c3a6e, { x: -15.3 + i * 2.55, f: 'FKLRT', ct: 0xf2b632 }); for (const x of [-12.75, -7.65, 7.65, 12.75]) { O('P', x, -10.95, 0.35); MYP.kflag(b, 4.2, 1.25); }
    // 喷泉（会上下动）
    for (const [x, hs, cs] of [[-9.5, [1.1, 1.9, 2.7, 1.9, 1.1], [0xff7ad0, 0xffd24a, 0x6ad8ff]], [0, [1.3, 2.2, 3.1, 2.2, 1.3], [0x6ad8ff, 0xffffff, 0x6ad8ff]], [9.5, [1.1, 1.9, 2.7, 1.9, 1.1], [0xffd24a, 0xff7ad0, 0x6ad8ff]]]) { O('J', x, -13.5, Q, 1); MYP.kjets(b, hs, cs); }
    // 中间：星形喷泉和小双塔；榴莲档；场内的棕榈树
    O('C', ...HID_KL.fount); MYP.Hfount(b); O('E', ...HID_KL.durian); MYP.durian(b, rd); HID_KL.palms.forEach(([x, z]) => palm(x < -5 ? 'W' : 'E', x, z, 0.8));
    // 西边：嘛嘛档；东边：LRT 牌、楼；南边：对面的楼和树
    O('W', -19.2, 4.1, Q); MYP.mamak(b); bld('W', -27, 3, Q, 14, 10, 5, 0xd8b8e8); bld('W', -24, -8, Q, 8, 7, 5, 0xb0c4f4); for (const z of [-8.4, -4.6, -1.4]) palm('W', -17.4 - (z < -4 ? 0 : 1), z, 0.9);
    O('E', 16.4, 3.4, -Q, 1.15); MYP.Hlrt(b); bld('E', 24, -5, -Q, 9, 12, 5, 0xc4b4f0); bld('E', 24, 6, -Q, 10, 8, 5, 0xf0c8b8); for (const z of [-7.5, -3, 6.8]) palm('E', 17.6, z, 0.9); for (const z of [-5, 0]) { O('E', 16.1, z, Q); MYP.hedge(b, 3.4); }
    [[-19, 9, 12], [-9.5, 8, 9], [0, 9, 13], [10, 8, 8], [19.5, 9, 11]].forEach(([x, w, h], i) => bld('S', x, 20, Math.PI, w, h, 5, [0xb4c0f6, 0xf2c6b6, 0xc6b6f0, 0xf4d6a8, 0xb0d0ea][i])); for (const x of [-15, -8.5, -2, 4.5, 11]) palm('S', x, 12.8, 0.9); for (const x of [-11.6, -4.9, 1.8, 8.4]) { O('S', x, 12.3); MYP.hedge(b, 3.6); }
    const ms = b.done(o => o.k, mat); r.cg.push(mat, mat.map); for (const m of ms) { const g = m.geometry; r.cg.push(g); g.computeBoundingBox(); m.name = 'wkct'; /* 挡住镜头时跟别的东西一起切；不能叫 'wk'，换画质时会被换掉材质变成全黑 */ m.frustumCulled = false; sc.add(m); const bx = g.boundingBox.clone(); if (m.k === 'J') { bx.max.y += 0.8; r.jet = m; } hidUnit(bx, [m]); }
  }

  // ───── 身体 ─────
  const hidBody = (id, x, z) => ({ id, x, y: 0, z, a: 0, vx: 0, vz: 0, vy: 0, g: 1, p: -1, mv: 0, air: 0, walk: 0, dash: 0, flee: 0, stun: 0, slow: 0, sq: 0, lastA: 0, act: '', actT: 0, fing: HID.FING, ft: 0, pcd: 0, tcd: 0, trcd: 0, fz: 0, seen: performance.now(), sent: 0, sk: '', ai: null });
  const hidPropOf = b => (b.p >= 0 ? hid.M.props[b.p] : null);
  const hidOwn = id => { const h = hid; if (id === me.id) return h.inG; if (role !== 'host') return false; if (isBot(id)) return true; const b = h.b[id]; return !online.has(id) && (!b || performance.now() - b.seen > 4000); }; // 我这部手机算的身体（房主多算电脑、掉线的人）
  function hidCirc(b) { // 用几个圆代表现在的身体（变成长的东西就排几个）
    if (b.p < 0) return [[0, 0, HID.R]]; const s = hidSize(hidPropOf(b).k), w = s[0], d = s[2], r = clamp(Math.min(w, d) / 2, 0.16, 0.6), L = Math.max(w, d) / 2 - r; if (L < 0.12) return [[0, 0, r]];
    const n = Math.max(2, Math.ceil(L / r) + 1), c = Math.cos(b.a), si = Math.sin(b.a), out = []; for (let i = 0; i < n; i++) { const t = -L + 2 * L * i / (n - 1); out.push(w > d ? [t * c, -t * si, r] : [t * si, t * c, r]); } return out;
  }
  const hidTall = b => (b.p >= 0 ? hidSize(hidPropOf(b).k)[1] : 1.6);
  function hidDyn(skip, all) { // 变成东西的人、假的分身：跟真的一样会挡路。自己刚留下的分身：走出来以前不挡（以前会被它推进墙里、推到隔壁房间）
    const h = hid, out = []; for (const id in h.b) { const b = h.b[id]; if (id === skip || b.p < 0) continue; const q = hidPropOf(b); if (HID_P[q.k].soft) continue; out.push(hidPropCol(q.k, b.x, b.y, b.z, b.a, { e: id, solid: 1 })); }
    for (const d of h.dec) { const q = h.M.props[d.p]; if (HID_P[q.k].soft) continue; const c = hidPropCol(q.k, d.x, d.y, d.z, d.a, { dk: d.k, solid: 1 }); if (d.id === skip && !d.out && !all) { const b = h.b[skip]; if (b && hidOut(c, b.x, b.z, HID.R)) continue; d.out = 1; } out.push(c); } return out;
  }
  function hidPush(b, dyn) { // 推出墙和家具
    const M = hid.M, T = hidTall(b), cs = hidCirc(b); let hit = 0;
    for (let it = 0; it < 3; it++) { let any = 0; for (const [ox, oz, r] of cs) { const L = hidNear(M, b.x + ox, b.z + oz, r + 0.1, HID_NB), n = L.length, m = dyn ? dyn.length : 0; for (let i = 0; i < n + m; i++) { const c = i < n ? L[i] : dyn[i - n]; if (b.y >= c.y1 - HID.STEP || b.y + T <= c.y0 + 0.02) continue; const o = hidOut(c, b.x + ox, b.z + oz, r); if (o) { b.x += o[0]; b.z += o[1]; any = hit = 1; } } } if (!any) break; }
    b.x = clamp(b.x, M.x0 + 0.3, M.x1 - 0.3); b.z = clamp(b.z, M.z0 + 0.3, M.z1 - 0.3); return hit;
  }
  function hidFloor(b, dyn) { let y = 0; for (const [ox, oz, r] of hidCirc(b)) { const x = b.x + ox, z = b.z + oz, L = hidNear(hid.M, x, z, r, HID_NB), n = L.length, m = dyn ? dyn.length : 0; for (let i = 0; i < n + m; i++) { const c = i < n ? L[i] : dyn[i - n]; if (c.y1 <= b.y + HID.STEP && c.y1 > y && hidEdge(c, x, z) < r * 0.55) y = c.y1; } } return y; }
  function hidFits(b) { const L = hidNear(hid.M, b.x, b.z, 2).concat(hidDyn(b.id, 1)), T = hidTall(b); for (const [ox, oz, r] of hidCirc(b)) for (const c of L) if (b.y < c.y1 - HID.STEP && b.y + T > c.y0 + 0.02) { const o = hidOut(c, b.x + ox, b.z + oz, r); if (o && Math.hypot(o[0], o[1]) > 0.09) return false; } return true; }
  const HID_CD = ['dash', 'flee', 'stun', 'slow', 'pcd', 'tcd', 'trcd', 'actT'];
  function hidRoomy(b) { // 薄的东西（书架）塞在缝里，变回人放不下：站去最近走得出去的地方（同一间房）
    const M = hid.M; if (b.y > 0.3 || !hidNear(M, b.x, b.z, 0.5).some(c => { if (b.y >= c.y1 - HID.STEP || b.y + 1.6 <= c.y0 + 0.02) return false; const o = hidOut(c, b.x, b.z, HID.R); return o && Math.hypot(o[0], o[1]) > 0.09; })) return;
    const N = M.nav, C = HID.CELL, W = hidWallsBy(b.x, b.z, 1.8), ci = Math.floor((b.x - M.x0) / C), cj = Math.floor((b.z - M.z0) / C); let bd = 1.6, to = null;
    for (let j = Math.max(0, cj - 4); j <= Math.min(N.nz - 1, cj + 4); j++) for (let i = Math.max(0, ci - 4); i <= Math.min(N.nx - 1, ci + 4); i++) { if (!N.ok[j * N.nx + i]) continue; const x = M.x0 + (i + 0.5) * C, z = M.z0 + (j + 0.5) * C, d = Math.hypot(x - b.x, z - b.z); if (d < bd && hidSeg(M, x, 0.5, z, b.x, 0.5, b.z, 0, null, W) > 0.98) { bd = d; to = [x, z]; } } if (to) [b.x, b.z] = to;
  }
  function hidMove(G, b, c, dt) { // c = { x, z 方向（长度 0–1）, jump, rot }
    const seek = hidIsSeek(G, b.id), rush = seek && hidLeft(G) < HID.RUSH; let mag = Math.min(1, Math.hypot(c.x, c.z)), sp;
    for (const k of HID_CD) b[k] = Math.max(0, b[k] - dt); if (!b.actT) b.act = '';
    if (seek) { if (b.fing < HID.FING) { b.ft += dt * (rush ? 2.5 : 1); if (b.ft >= HID.FING_T) { b.ft = 0; b.fing++; } } sp = HID.SEEK * (rush ? 1.1 : 1); } else if (b.p >= 0) sp = b.flee > 0 ? HID.FLEE : mag < 0.6 ? HID.SLIDE / Math.max(mag, 0.3) : HID.HOP; else sp = b.dash > 0 ? HID.SPD * 1.4 : HID.SPD;
    if (b.stun > 0 || G.ph === 'rev' || (seek && G.ph === 'hide')) mag = 0; if (b.slow > 0) sp *= 0.45; if (mag < 0.12) mag = 0;
    const k = mag ? sp * mag / Math.hypot(c.x, c.z) : 0, tx = k ? c.x * k : 0, tz = k ? c.z * k : 0, ac = Math.min(1, dt * (b.g ? 14 : 5)); b.vx += (tx - b.vx) * ac; b.vz += (tz - b.vz) * ac; if (!mag && Math.hypot(b.vx, b.vz) < 0.15) b.vx = b.vz = 0;
    if (c.rot && b.p >= 0 && !b.stun) b.a = hidWrap(b.a + c.rot * dt * 1.6);
    if (c.jump && b.g && !b.stun && G.ph !== 'rev' && !(seek && G.ph === 'hide')) { b.vy = b.p >= 0 ? HID.JUMP * 0.88 : HID.JUMP; b.g = 0; b.sq = 1; if (b.id === me.id) hidSnd('jump'); }
    const fresh = b.p < 0 && b.pp >= 0, moving = b.vx || b.vz || !b.g || c.rot || b.p !== b.pp; b.pp = b.p; b.mv = Math.hypot(b.vx, b.vz); b.sq = Math.max(0, b.sq - dt * 4);
    if (moving) { const dyn = hidDyn(b.id); const x0 = b.x, z0 = b.z; b.x += b.vx * dt; b.z += b.vz * dt; b.bump = hidPush(b, dyn); if (b.bump) { const W = hidWallsBy(b.x, b.z, 0.8), t = W.length ? hidSeg(hid.M, x0, b.y + 0.5, z0, b.x, b.y + 0.5, b.z, 0, null, W) : 1; if (t > 0 && t < 1) { b.x = x0; b.z = z0; } } // 被别的东西挤：不可以挤过墙
      if (fresh) hidRoomy(b);      const f = hidFloor(b, dyn); if (b.g) { if (f < b.y - 0.02) b.g = 0; else b.y = f; } if (!b.g) { b.vy -= HID.G * dt; b.y += b.vy * dt; if (b.vy <= 0 && b.y <= f) { if (b.vy < -4) { b.sq = 1; if (b.id === me.id) hidSnd('land'); } b.y = f; b.vy = 0; b.g = 1; } } }
    if (b.p < 0 && b.mv > 0.4) { const w = Math.atan2(b.vx, b.vz); b.a = hidWrap(b.a + hidWrap(w - b.a) * Math.min(1, dt * 12)); } b.walk += b.mv * dt; b.air = b.g ? 0 : 1;
  }
  const hidPut = b => { b.x = +b.x.toFixed(2); b.y = +b.y.toFixed(3); b.z = +b.z.toFixed(2); b.a = +b.a.toFixed(3); }; // 停下来：位置定在传给别人的那个数字，两边一模一样
  function hidNet(b, x, y, z, a, p, f) { // 网络来的位置：从现在滑过去，滑到就停死（收到一样的不重来 → 不会抖）
    const now = performance.now(), gap = now - b.seen; b.seen = now; if (p !== b.p) { const o = b.p; b.p = p; if (hid.live) hidPoof(b, o, p); } b.fl = f;
    if (b.tx === x && b.ty === y && b.tz === z && b.ta === a) return; const far = b.tx == null || Math.hypot(x - b.x, z - b.z) > 7;
    Object.assign(b, { fx: far ? x : b.x, fy: far ? y : b.y, z0: far ? z : b.z /* 不可以叫 fz：那是「多久没出声」 */, fa: far ? a : b.a, tx: x, ty: y, tz: z, ta: a, t0: now, dur: far ? 1 : clamp(gap < 1600 ? gap * 1.08 : 160, 70, 1500) }); b.nsp = far ? 0 : Math.hypot(x - b.fx, z - b.z0) / b.dur * 1000;
  }
  function hidGlide(b, now, dt) {
    if (b.tx == null) return; const k = clamp((now - b.t0) / b.dur, 0, 1); if (k >= 1) { b.x = b.tx; b.y = b.ty; b.z = b.tz; b.a = b.ta; b.mv = 0; b.air = 0; if (b.fl & 2 && now - b.t0 < b.dur + 400) b.mv = b.nsp; return; }
    b.x = b.fx + (b.tx - b.fx) * k; b.y = b.fy + (b.ty - b.fy) * k; b.z = b.z0 + (b.tz - b.z0) * k; b.a = b.fa + hidWrap(b.ta - b.fa) * k; b.mv = b.nsp; b.air = b.fl & 1; b.walk += b.mv * dt;
  }

  // ───── 瞄准（对着哪个东西）、变、戳、出声、分身、听 ─────
  const hidCenter = c => [c.x, (c.y0 + c.y1) / 2, c.z];
  function hidLookAt(b, reach, props, dir) { // 从身体伸手够得到、而且最靠近看的方向的东西。dir = [x,y,z, dx,dy,dz]（镜头）或没有（照面向）
    const h = hid, out = { s: 9 }, W = hidWallsBy(b.x, b.z, reach + 0.3), up = props ? 2.3 : 3.6; /* 戳：爬到墙头、摊子顶上的也够得到 */ const D = dir || [b.x, b.y + 1.2, b.z, Math.sin(b.a), -0.25, Math.cos(b.a)];
    const cur = props && b.p >= 0 ? hidPropOf(b) : null, chk = (c, t) => { if (props) { const K = h.M.props[t.i]; if (!K || HID_P[K.k].no || (cur && cur.k === K.k && cur.v === K.v)) return; } if (Math.abs(c.x - b.x) > c.rr + reach || Math.abs(c.z - b.z) > c.rr + reach) return; const e = hidEdge(c, b.x, b.z); if (e > reach || c.y0 > b.y + up || c.y1 < b.y - 1) return; const p = hidCenter(c), v = [p[0] - D[0], p[1] - D[1], p[2] - D[2]], L = Math.hypot(...v) || 1, cos = (v[0] * D[3] + v[1] * D[4] + v[2] * D[5]) / L, ang = Math.acos(clamp(cos, -1, 1)); let s = Math.max(0, ang - Math.min(0.35, Math.min(c.rr, 0.7) / L * 0.7)), near = 0; if (dir && b.p < 0 && e < reach) { /* 人面对着的也算：走到椅子前面，镜头还没转过来也对得到 */ const wx = c.x - b.x, wz = c.z - b.z, q = Math.abs(hidWrap(Math.atan2(wx, wz) - b.a)), f = Math.max(0, q - Math.atan2(Math.min(c.rr, 0.7), Math.hypot(wx, wz) + 0.01) * 0.8); if (f < 0.6) { near = 1; s = Math.min(s, f * 0.7 + 0.04); } } s += e * 0.2 - (c.y0 > b.y + 2.3 ? 0.8 : 0); /* 那么高的地方没有真的东西：先算它，不会被下面的摊子抢走 */ if (!near && ang > (!dir ? 1.4 : props ? 1.25 : 0.75) && e > 0.35) return; if (s < out.s && !hidWallOff(b, c, W)) Object.assign(out, t, { s, c }); };
    for (const c of hidNear(h.M, b.x, b.z, reach + 1.2)) if (c.i != null) chk(c, { i: c.i, id: null, dk: null });
    for (const p of h.M.softs || (h.M.softs = h.M.props.filter(p => HID_P[p.k].soft))) if (Math.abs(p.x - b.x) < reach + 1 && Math.abs(p.z - b.z) < reach + 1) chk(hidPropCol(p.k, p.x, p.y, p.z, p.a), { i: p.i, id: null, dk: null });
    for (const id in h.b) { const o = h.b[id]; if (o === b || (o.p < 0 && (props || hidIsSeek(hidG(), id)))) continue; const q = hidPropOf(o); chk(q ? hidPropCol(q.k, o.x, o.y, o.z, o.a) : hidCol(o.x, o.z, 0.6, 0.6, 0, o.y, o.y + 1.6), { i: o.p, id, dk: null }); }
    for (const d of h.dec) { const q = h.M.props[d.p]; chk(hidPropCol(q.k, d.x, d.y, d.z, d.a), { i: d.p, id: null, dk: d.k }); }
    return out.c ? out : null;
  }
  function hidCopy(G, b, i, quiet) { // 变成 i 那个东西
    const P = hid.M.props[i]; if (!P || HID_P[P.k].no || hidIsSeek(G, b.id) || b.stun > 0) return false; const o = b.p, a = b.a, x = b.x, z = b.z, y = b.y; b.p = i; b.a = P.a; b.vx = b.vz = 0; hidPush(b, hidDyn(b.id, 1));
    if (!hidFits(b) || Math.hypot(b.x - x, b.z - z) > 1.1) { b.p = o; b.a = a; b.x = x; b.z = z; b.y = y; if (!quiet && b.id === me.id) { hidMsg('这里太挤，放不下', 'bad'); sfx.err(); } return false; }
    b.y = Math.max(b.y, hidFloor(b, null)); b.dash = 0; b.pp = -2; hidPoof(b, o, i); b.sent = 0; return true;
  }
  function hidPoke(G, b, t) { // 抓的人戳一下
    const h = hid; if (b.pcd > 0 || b.stun > 0 || G.ph !== 'seek') return false; if (b.fing <= 0) { if (b.id === me.id) { hidMsg('手指累了，等一下', 'bad'); sfx.err(); b.pcd = 0.3; } return false; }
    b.pcd = HID.POKE_CD; b.act = 'poke'; b.actT = 0.32; if (!t) { hidSnd('swing', b.x, b.z); hidNow({ t: 'hidp', by: b.id }); return true; }
    b.a = Math.atan2(t.c.x - b.x, t.c.z - b.z); const m = { t: 'hidp', by: b.id, n: ++h.pn }; if (t.dk) m.d = t.dk; else if (t.id) m.id = t.id; else m.i = t.i;
    if (m.i != null || m.d) { b.fing--; b.slow = m.d ? 0 : 0.3; if (m.d) b.stun = 1.5; } else { b.fing = HID.FING; b.ft = 0; b.slow = 0.55; }
    hidOnPoke(G, m); hidNow(m); return true;
  }
  function hidOnPoke(G, m) { // 每部手机都看得到：谁戳了什么
    const h = hid, b = h.b[m.by]; m.ok = 0; if (!b) return; if (m.by !== me.id) { b.act = 'poke'; b.actT = 0.32; } hidSnd('swing', b.x, b.z);
    if (m.i != null) { const p = h.M.props[m.i]; if (!p) return; h.wob[m.i] = 0.0001; hidFx('no', p.x, p.y + hidSize(p.k)[1] * 0.7, p.z); hidSnd('knock', p.x, p.z); if (m.by === me.id) { hidMsg(HID_WR[h.pn % HID_WR.length].replace('#', HID_P[p.k].n), 'bad'); fx.vib(30); } else if (isBot(m.by) && Math.random() < 0.5) hidSay(m.by, pickOne(['咦，是真的', '看错了…', '哎呀'])); }
    else if (m.d) { const i = h.dec.findIndex(d => d.k === m.d); if (i >= 0) { const d = h.dec[i]; h.dec.splice(i, 1); h.gone[m.d] = h.t; m.ok = 1; hidFx('confetti', d.x, d.y + 0.6, d.z); hidSnd('boing', d.x, d.z); if (m.by === me.id) { hidMsg('假的！中计了', 'bad'); fx.vib([40, 40, 90]); } if (d.id === me.id) hidMsg(`😂 ${hidName(m.by)} 戳到你的分身`, 'ok'); } }
    else if (m.id) { const v = h.b[m.id]; if (v && !(h.inv[m.id] > h.t)) { h.inv[m.id] = h.t + HID.INV; hidFx('hit', v.x, v.y + 0.5, v.z); hidSnd('hit', v.x, v.z); v.sq = 1; v.act = 'hurt'; v.actT = 0.4; if (hidOwn(m.id)) { v.flee = HID.FLEE_T; v.fz = 0; if (v.ai) v.ai.hit = 1; } if (m.id === me.id) { fx.vib([60, 30, 60]); h.shake = 0.35; } if (m.by === me.id) { fx.vib(60); h.shake = 0.2; } m.ok = 1; } }
    if (role === 'host') hidHostPoke(G, m);
  }
  const HID_WR = ['这个#是真的！', '戳错了，#好痛', '真的是#啦', '#：干嘛戳我？'], pickOne = a => a[Math.floor(Math.random() * a.length)];
  const HID_TN = ['喵～', '咯咯咯', '嘟嘟嘟', '噗——', '啦啦啦', '嘘～嘘～'];
  const hidNearSeek = (G, b) => { let d = 99, who = null; for (const id of hidSeekers(G)) { const o = hid.b[id]; if (!o) continue; const q = hidDist(o, b); if (q < d) { d = q; who = id; } } return [d, who]; };
  const hidTauntPts = d => Math.round(clamp(24 - d * 1.5, 3, 22));
  function hidTaunt(G, b, forced) { // 出声：越近分越多；憋不住的没有分
    const h = hid; if (G.ph !== 'seek' || hidIsSeek(G, b.id) || (!forced && b.tcd > 0)) return false; b.tcd = HID.TAUNT_CD; b.fz = 0; const m = { t: 'hidt', id: b.id, k: forced ? 6 : Math.floor(Math.random() * HID_TN.length), f: forced ? 1 : 0, x: +b.x.toFixed(1), z: +b.z.toFixed(1) };
    hidOnTaunt(G, m); hidNow(m); return true;
  }
  function hidOnTaunt(G, m) {
    const h = hid, b = h.b[m.id]; if (!b) return; hidSnd('t' + m.k, m.x, m.z); b.act = 'taunt'; b.actT = 0.5; const seek = hidIsSeek(G, me.id), d = hidDist(h.me, m); if (seek && G.ph === 'seek') { h.heard = h.heard.filter(q => h.t - q.t < 2.4).slice(-4); h.heard.push({ x: m.x, z: m.z, t: h.t, f: m.f }); }
    if (m.id === me.id) { if (m.f) hidMsg('😣 憋不住了，发出声音！', 'bad'); else hidMsg(`📢 ${HID_TN[m.k]} +${hidTauntPts(hidNearSeek(G, b)[0])}`, 'ok'); } else if (!seek && d < 12) hidSay(m.id, m.f ? '憋不住…' : HID_TN[m.k], 1);
    if (role === 'host') { hidStat(m.id).tn++; const q = hidNearSeek(G, { x: m.x, z: m.z })[0]; if (!m.f) { const n = hidTauntPts(q); hidPts(m.id, n); hidStat(m.id).tp += n; if (q < (hidStat(m.id).tc || 99)) hidStat(m.id).tc = +q.toFixed(1); if (q < 3.5) hidMark(G, 'taunt', m.id, hidNearSeek(G, b)[1], 40 - q * 6); } for (const id of hidSeekers(G)) { const s = h.b[id]; if (s && s.ai) { const e = hidDist(s, m); if (e < 26) s.ai.ear = { x: m.x, z: m.z, d: e, t: h.t }; } } }
  }
  function hidTrick(G, b) { // 分身：原地留一个假的，自己变回人冒烟跑
    const h = hid; if (b.trcd > 0 || b.stun > 0 || hidIsSeek(G, b.id) || G.ph !== 'seek') return false; b.trcd = HID.TRICK_CD; const m = { t: 'hidd', id: b.id, p: b.p, x: +b.x.toFixed(2), y: +b.y.toFixed(3), z: +b.z.toFixed(2), a: +b.a.toFixed(3), k: b.id.slice(-4) + ':' + Math.random().toString(36).slice(2, 7) /* 不用 1、2、3：重开网页会从头数，两个分身撞名字 */ }; b.p = -1; b.dash = HID.DASH_T; b.flee = 0; b.fz = 0; hidOnTrick(G, m); hidNow(m); return true;
  }
  function hidOnTrick(G, m) { const h = hid, b = h.b[m.id]; if (m.re && (h.gone[m.k] != null || h.dec.some(d => d.k === m.k))) return; if (m.p >= 0 && h.M.props[m.p]) { h.dec.push({ k: m.k, id: m.id, p: m.p, x: m.x, y: m.y, z: m.z, a: m.a, at: h.t }); if (m.re) return; /* 补送的：只补东西，不再冒烟 */ if (h.dec.length > 14) h.dec.shift(); } h.inv[m.id] = h.t + 1; hidFx('smoke', m.x, m.y + 0.4, m.z); hidSnd('poof', m.x, m.z); if (b && b.id !== me.id) b.p = -1; if (m.id === me.id) hidMsg('💨 留下分身，快跑去变别的！', 'ok'); if (role === 'host') { hidStat(m.id).tr++; const [d, s] = hidNearSeek(G, m); if (d < 5) hidMark(G, 'trick', m.id, s, 62 - d * 4); } }
  function hidDecSync(G, L) { // 房主每两秒报一次场上有哪些分身：断过网、重开过网页的手机照这个补（刚丢的、刚戳破的 3 秒内不动，消息可能还在路上）
    const h = hid, K = {}; for (const r of L) { if (!Array.isArray(r) || !h.M.props[r[2]]) continue; K[r[0]] = 1; if (!(h.t - h.gone[r[0]] < 3) && !h.dec.some(d => d.k === r[0])) h.dec.push({ k: r[0], id: r[1], p: r[2], x: +r[3] || 0, y: +r[4] || 0, z: +r[5] || 0, a: +r[6] || 0, at: h.t }); }
    h.dec = h.dec.filter(d => { if (K[d.k] || Math.abs(h.t - d.at) < 3) return true; if (d.id !== me.id || d.re) return false; d.re = 1; d.at = h.t; hidNow({ t: 'hidd', re: 1, id: d.id, p: d.p, x: d.x, y: d.y, z: d.z, a: d.a, k: d.k }); return true; }); // 我丢的、房主没收到：再送一次
  }
  function hidHeat(G) { // 抓的人：离最近的躲的人（或分身）多远 → 0 冷 1 热 2 很烫。边界留半米，不会一直跳
    const h = hid, b = h.me; let d = 99; for (const id of hidHiders(G)) { const o = h.b[id]; if (o) d = Math.min(d, hidDist(o, b)); } for (const o of h.dec) d = Math.min(d, hidDist(o, b));
    const H = h.heat || 0, E = HID.HEAT; return (h.heat = d < E[1] + (H > 1 ? 0.5 : 0) ? 2 : d < E[0] + (H > 0 ? 0.5 : 0) ? 1 : 0);
  }

  // ───── 房主：时间、戳到了谁、分数、精彩时刻 ─────
  const hidLeft = G => (G.ph === 'seek' ? G.T - hid.t : 999);
  const hidStat = id => hid.stat[id] || (hid.stat[id] = { tn: 0, tp: 0, tc: 0, tr: 0, wr: 0, ct: 0, nr: 0, sv: 0, near: 0, pass: 0, in: {}, k: '', hits: 0 });
  const hidPts = (id, n) => { hid.sc[id] = (hid.sc[id] || 0) + n; };
  function hidMark(G, k, id, by, w) { const h = hid; if (by && (!h.best || w > h.best.w)) h.best = { k, id, by, t: +h.t.toFixed(1), w }; } // 精彩时刻：留最好的那个
  function hidHostPoke(G, m) {
    const h = hid; if (G.ph !== 'seek') return; const s = hidStat(m.by); if (m.i != null) { s.wr++; return; } if (m.d) { const own = m.ok /* 分身真的还在才算：两个人同一秒戳同一个，只算一次 */ && G.ids.find(id => m.d.startsWith(id.slice(-4) + ':')); if (own) { hidPts(own, HID.FOOL); hidStat(own).fool = (hidStat(own).fool || 0) + 1; hidMark(G, 'fool', own, m.by, 75); } return; }
    if (!m.id || !m.ok || hidIsSeek(G, m.id) || !hidIsSeek(G, m.by)) return; const v = h.b[m.id], a = h.b[m.by]; if (!v || !a || hidDist(v, a) > 7) return;
    const hp = hidHpOf(m.id, v) - 1; h.hurt[m.id] = (h.hurt[m.id] || 0) + 1; hidPts(m.by, HID.POKED); const r = { t: 'hidh', id: m.id, by: m.by, hp, h: h.hurt[m.id], q: +h.t.toFixed(1) }; if (hp <= 0) { hidPts(m.by, HID.CATCH); s.ct++; const st = hidStat(m.id); st.sv = h.t; if (v.p >= 0) st.k = h.M.props[v.p].k; hidMark(G, 'got', m.id, m.by, 20 + st.near * 1.2); } else { hidStat(m.id).hits++; hidMark(G, 'flee', m.id, m.by, 50 + h.hurt[m.id] * 6); }
    hidOnHit(G, r); hidNow(r);
    if (hp <= 0) { const rn = G.rn, id = m.id; hidSave(st => { const g = st.g; if (!g || st.game !== 'hide' || g.rn !== rn || g.ph !== 'seek' || (g.got || {})[id]) return false; g.got = { ...(g.got || {}), [id]: { by: r.by, t: r.q } }; }); }
  }
  function hidOnHit(G, m) { // 房主说：戳到了 / 抓到了
    const h = hid, v = h.b[m.id]; h.hurt[m.id] = m.h; if (!v) return; if (m.hp > 0) { if (m.id === me.id) hidMsg('😱 被戳到了！再一下就被抓，快跑！', 'bad'); else if (m.by === me.id) hidMsg(`👉 戳到 ${hidName(m.id)} 了！追上去再戳一下`, 'ok'); return; }
    if (h.got[m.id]) return; h.got[m.id] = 1; const nm = HID_P[(hidPropOf(v) || {}).k]; if (hidOwn(m.id)) { v.p = -1; v.flee = v.dash = 0; v.stun = 1.8; v.fing = HID.FING; v.ai = null; v.sent = 0; } else v.p = -1; v.act = 'got'; v.actT = 1.6; hidFx('caught', v.x, v.y + 0.7, v.z); hidSnd('got', v.x, v.z);
    const left = hidHiders(G).length; hidFeed(`👉 ${m.by ? `<b>${esc(hidName(m.by))}</b> 抓到 ` : '抓到 '}<b>${esc(hidName(m.id))}</b>${nm ? `（${nm.n}）` : ''}`); if (m.id === me.id) { h.big = { h: '被抓到了！', s: '现在你也是抓的人，去把他们全部找出来', t: h.t, bad: 1 }; fx.vib([90, 40, 160]); sfx.die(); } else if (m.by === me.id) { h.big = { h: `抓到${hidName(m.id)}！`, s: left ? `还剩 ${left} 个` : '全部抓到了！', t: h.t }; sfx.win(); fx.vib(90); }
  }
  function hidAdv(p) { const h = hid; h.adv = 1e15; Promise.resolve(p).catch(() => false).then(ok => { if (hid === h && !ok) { h.adv = 0; h.advAt = performance.now() + 1500; } }); }
  function hidHost(G, dt) {
    const h = hid, now = performance.now(); h.ht += dt;
    const go = now > (h.adv || 0) && now > (h.advAt || 0); // 换阶段只按一次；存不进去 1.5 秒后再试
    if (G.ph === 'hide' && h.t > 9 && h.t < HID.HIDE - 3.2 && !h.botsOff) { h.rdy = hidHiders(G).every(id => h.b[id] && h.b[id].p >= 0 && h.b[id].mv < 0.1) ? (h.rdy || 0) + dt : 0; if (h.rdy > 2.5) { h.t = HID.HIDE - 3; h.rdy = 0; } } // 全部人都躲好、站着不动：直接数 3 2 1（别人的手机跟着报时跳）
    if (G.ph === 'hide' && h.t >= HID.HIDE && go) hidAdv(hidPhase('seek'));
    else if (G.ph === 'seek') {
      const L = hidHiders(G); while (h.ht >= 0.25) { h.ht -= 0.25; for (const id of L) { const b = h.b[id]; if (!b) continue; const s = hidStat(id); hidPts(id, hidRate(b) * 0.25); s.sv = h.t; if (b.p >= 0) s.k = h.M.props[b.p].k; for (const q of hidSeekers(G)) { const o = h.b[q]; if (!o) continue; const d = hidDist(o, b); if (d < 2.4 && b.p >= 0 && b.mv < 0.2) { s.near += 0.25; if (!s.in[q]) { s.in[q] = 1; s.pass++; } if (d < 1.5) hidMark(G, 'near', id, q, Math.min(58, 18 + s.near * 2.4)); } else if (d > 4) s.in[q] = 0; } } }
      if ((h.t >= G.T || !L.length) && go) hidAdv(hidRoundEnd(G, L));
    } else if (G.ph === 'rev' && h.t >= HID.REV && go) hidAdv(hidNext());
    if (!hidLocal(G)) {
      if (now - h.snap > HID.SNAP) { h.snap = now; const m = { t: 'hids', rn: G.rn, ph: G.ph, e: +h.t.toFixed(2), v: G.ids.map(id => [h.hurt[id] || 0, Math.round(h.sc[id] || 0), h.got[id] ? 1 : 0]) }; if (G.ph === 'seek' && (h.sn = (h.sn || 0) + 1) % 5 < 2) m.d = h.dec.map(d => [d.k, d.id, d.p, d.x, d.y, d.z, d.a]); bcast(m); }
      if (now - h.bsent > 100) { const L = []; G.ids.forEach((id, i) => { if (id !== me.id && hidOwn(id)) L.push([i, ...hidArr(h.b[id])]); }); const q = L.join('|'); if (L.length && (q !== h.bsk || now - h.bsent > 1500)) { h.bsent = now; h.bsk = q; bcast({ t: 'hidb', id: 'b', rn: G.rn, b: L }); } } // 全部电脑一起送（排队只留最新，不能只送动了的）
    }
  }
  const hidArr = b => [+b.x.toFixed(2), +b.y.toFixed(3), +b.z.toFixed(2), +b.a.toFixed(3), b.p, (b.g ? 0 : 1) + (b.mv > 0.3 ? 2 : 0) + (b.flee > 0 || b.dash > 0 ? 4 : 0)];
  function hidPhase(ph) { const rn = hidG().rn; return hidSave(st => { const g = st.g; if (!g || st.game !== 'hide' || g.rn !== rn || g.ph === ph) return false; g.ph = ph; }); }
  function hidRoundEnd(G, L) { // 这一局结束：加分、挑精彩时刻、写一句一句的趣事
    const h = hid; if (h.fin && h.fin.rn === G.rn) return hidSave(h.fin.fn); /* 上次没存进去：同一份成绩再存一次，不会加两次分 */ const left = Math.max(0, G.T - h.t), rs = {}, first = G.sk[G.rn] || []; for (const id of L) hidPts(id, HID.WIN); if (!L.length) for (const id of first) hidPts(id, Math.round(left * 0.3)); for (const id of G.ids) rs[id] = Math.round(h.sc[id] || 0);
    const hs = G.ids.filter(id => !first.includes(id)), top = (f, L2) => { let b = null; for (const id of L2) { const v = f(hidStat(id), id); if (v > 0 && (!b || v > b[1])) b = [id, v]; } return b; }, F = [], nm = k => (HID_P[k] ? HID_P[k].n : '人');
    const sp = top(s => (s.pass >= 2 ? s.pass : 0), hs); if (sp) F.push(['🏆', '最会躲', sp[0], `变成${nm(hidStat(sp[0]).k)}，抓的人从旁边走过 ${sp[1]} 次都没发现`]);
    const lv = top(s => s.sv, hs); if (lv && !(sp && sp[0] === lv[0])) F.push(['⏱️', '撑最久', lv[0], `躲了 ${Math.round(lv[1])} 秒${L.includes(lv[0]) ? '，到最后都没被抓' : ''}`]);
    const fl = top(s => s.hits * 2 + (s.fool || 0), hs); if (fl) F.push(['💨', '最惊险', fl[0], hidStat(fl[0]).fool ? '用分身骗到抓的人' : `被戳了 ${hidStat(fl[0]).hits} 下还逃得掉`]);
    const tn = top(s => (s.tc && s.tc < 8 ? 9 - s.tc : 0), hs); if (tn) F.push(['📢', '最大胆', tn[0], `在抓的人旁边 ${hidStat(tn[0]).tc} 米出声`]);
    const ct = top(s => s.ct, G.ids); if (ct) F.push(['🔎', '神探', ct[0], `抓到 ${ct[1]} 个人`]); const wr = top(s => (s.wr >= 3 ? s.wr : 0), G.ids); if (wr) F.push(['🪑', '最爱戳家具', wr[0], `戳错了 ${wr[1]} 次`]);
    const rn = G.rn, best = h.best && { k: h.best.k, id: h.best.id, by: h.best.by, t: h.best.t }, live = L.slice(), fn = st => { const g = st.g; if (!g || st.game !== 'hide' || g.rn !== rn || g.ph !== 'seek') return false; g.ph = 'rev'; g.rs = rs; g.live = live; for (const id of g.ids) g.sc[id] = (g.sc[id] || 0) + (rs[id] || 0); g.hl = best || null; g.facts = F.slice(0, 4); g.all = (g.all || []).concat(F.map(f => [...f, rn])); }; h.fin = { rn, fn }; return hidSave(fn);
  }
  function hidNext() { const rn = hidG().rn; return hidSave(st => { const g = st.g; if (!g || st.game !== 'hide' || g.rn !== rn || g.ph !== 'rev') return false; g.got = {}; g.hl = null; if (rn + 1 < g.n) { g.rn = rn + 1; g.ph = 'hide'; g.facts = []; return; } g.ph = 'over'; g.rank = g.ids.slice().sort((a, b) => (g.sc[b] || 0) - (g.sc[a] || 0)); const kd = {}, who = {}; g.facts = shuffle(g.all || []).filter(f => !kd[f[1]] && (kd[f[1]] = 1)); g.facts.forEach(f => (who[f[2]] = 0)); { const L = g.facts, out = []; while (L.length && out.length < 5) { L.sort((a, b) => who[a[2]] - who[b[2]]); const f = L.shift(); who[f[2]]++; out.push(f); } g.facts = out; } award(st, g.rank); }); }

  // ───── 电脑 ─────
  const HID_AI = [{ sus: 0, err: 0.5, w: 0.45, brave: 0.5, hot: 0.3 }, { sus: 0.004, err: 0.4, w: 1.1, brave: 0.75, hot: 0.85 }, { sus: 0.025, err: 0.3, w: 1.1, brave: 1, hot: 0.9 }];
  function hidGo(b, x, z, near) { // 走去那里：回传要按的方向；到了回传 null
    const A = b.ai, M = hid.M; if (Math.hypot(x - b.x, z - b.z) < (near || 0.25)) { A.path = null; return null; }
    if (!A.path || Math.hypot(A.px - x, A.pz - z) > 0.5) { A.path = hidPath(M, b.x, b.z, x, z); A.px = x; A.pz = z; A.stk = 0; A.lx = b.x; A.lz = b.z; A.lt = hid.t; A.end = 0; }
    while (A.path.length && Math.hypot(A.path[0][0] - b.x, A.path[0][1] - b.z) < 0.22) A.path.shift(); let tx = x, tz = z; if (A.path.length) [tx, tz] = A.path[0];
    if (hid.t - A.lt > 0.7) { const d = Math.hypot(b.x - A.lx, b.z - A.lz); A.lx = b.x; A.lz = b.z; A.lt = hid.t; if (d < 0.18) { A.stk++; A.side = Math.random() < 0.5 ? 1 : -1; A.sdT = 0.45; if (A.stk === 2) A.jump = 1; if (A.stk > 3) { A.path = null; A.fail = 1; return null; } } else A.stk = 0; }
    let dx = tx - b.x, dz = tz - b.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; if (A.sdT > 0) { A.sdT -= hid.dt; const q = dx; dx = dx * 0.4 - dz * A.side; dz = dz * 0.4 + q * A.side; } return { x: dx, z: dz };
  }
  function hidSpot(G, b, far) { // 电脑找一个躲的地方 + 变什么：旁边最好有一样的东西，不要在路中间，离抓的人远一点
    const M = hid.M, P = M.props.filter(p => p.y === 0 && !HID_P[p.k].no && !HID_P[p.k].soft && p.k !== 'shoes'); let best = null; const S0 = G.ph === 'hide' ? [M.spS] : hidSeekers(G).map(id => hid.b[id]).filter(Boolean);
    for (let t = 0; t < 26; t++) {
      const src = pickOne(P), z = HID_P[src.k].z; if (Math.random() < [0.45, 0.1, 0.35][z]) continue; const s = hidSize(src.k), sib = Math.random() < 0.7 ? pickOne(P.filter(p => p.k === src.k)) : pickOne(P), q = hidSize(sib.k), sd = Math.random() < 0.5 ? 1 : -1, off = q[0] / 2 + s[0] / 2 + 0.1 + Math.random() * 0.25, x = sib.x + sd * off * Math.cos(sib.a), zz = sib.z - sd * off * Math.sin(sib.a); if (x < M.x0 + 0.4 || x > M.x1 - 0.4 || zz < M.z0 + 0.4 || zz > M.z1 - 0.4) continue;
      const T = { id: b.id, x, y: 0, z: zz, a: sib.a, p: src.i }; if (!hidFits(T)) continue; const cell = hidCell(M, x, zz), i = cell % M.nav.nx, j = (cell - i) / M.nav.nx, d = Math.hypot(M.x0 + (i + 0.5) * HID.CELL - x, M.z0 + (j + 0.5) * HID.CELL - zz); if (cell < 0 || d > 0.85 || hidSeg(M, x, 0.4, zz, M.x0 + (i + 0.5) * HID.CELL, 0.4, M.z0 + (j + 0.5) * HID.CELL, 1.6) < 1) continue;
      let sc = Math.random() * 3 + (sib.k === src.k ? 2.5 : 0) - Math.hypot(x - b.x, zz - b.z) * (far ? 0.02 : 0.12); for (const o of S0) sc += Math.min(12, Math.hypot(o.x - x, o.z - zz)) * (far ? 0.4 : 0.18); if (d > 0.5) sc -= 1; if (!best || sc > best.sc) best = { sc, x, z: zz, a: sib.a, k: src.k, src: src.i };
    }
    if (!best) return null; const same = P.filter(p => p.k === best.k).sort((p, q) => hidDist(p, b) - hidDist(q, b)); best.src = same[0].i; best.v = same[0].v; return best;
  }
  function hidBotHide(G, b, dt) {
    const h = hid, A = b.ai, D = HID_AI[G.diff], c = { x: 0, z: 0, jump: 0, rot: 0 }; const [nd] = hidNearSeek(G, b); if (G.ph === 'rev') return c;
    if (!A.on) { A.on = 1; if (b.p >= 0 && !A.spot && !A.set) { A.set = 1; A.tn = 6 + Math.random() * 14; A.mvT = 30 + Math.random() * 40; } } // 接手断线 / 锁屏的人（或换了房主）：已经躲好的就站着，不要自己走出去
    if (A.hit) { A.hit = 0; A.run = 1; A.spot = hidSpot(G, b, 1); A.path = null; if (b.trcd <= 0 && b.p >= 0 && Math.random() < 0.65) hidTrick(G, b); }
    if (A.spot && !h.M.props[A.spot.src]) A.spot = null; if (!A.spot && (!A.set || b.p < 0)) { A.set = 0; A.spot = hidSpot(G, b, 0); // 被戳出来以后没找到地方：再找，不能当作「已经躲好」（以前会拿 props[-1]，整场卡死）
      if (!A.spot) return c; }
    if (A.spot) {
      if (A.run && nd < 4 && b.p < 0 && G.ph === 'seek' && !b.dash) { /* 被追着：先跑 */ }
      const s = h.M.props[A.spot.src]; if (b.p < 0) { const e = hidGo(b, s.x, s.z, Math.min(2, HID.COPY - 0.4) + s.c.rr * 0.5); if (e) { if (A.jump) { A.jump = 0; c.jump = 1; } return Object.assign(c, e); } if (hidCopy(G, b, A.spot.src, 1)) A.path = null; else if (A.fail || (A.miss = (A.miss || 0) + 1) > 20) { A.fail = 0; A.miss = 0; A.spot = null; } return c; }
      const e = hidGo(b, A.spot.x, A.spot.z, 0.12); if (e) { if (A.jump) { A.jump = 0; c.jump = 1; } return Object.assign(c, e); }
      const da = hidWrap(A.spot.a - b.a); if (Math.abs(da) > 0.06 && !A.fail) { c.rot = clamp(da * 4, -1, 1); if ((A.rt = (A.rt || 0) + dt) < 2.5) return c; } A.rt = 0; A.fail = 0; A.spot = null; A.set = 1; A.run = 0; A.tn = 6 + Math.random() * 14; A.mvT = 30 + Math.random() * 40; return c;
    }
    if (G.ph !== 'seek') return c; A.tn -= dt; A.mvT -= dt;
    if (A.tn <= 0) { if (b.fz > HID.FORCE - 6 || (nd > 3.2 && Math.random() < D.brave) || Math.random() < 0.15) { hidTaunt(G, b, 0); A.tn = 9 + Math.random() * 14; } else A.tn = 2 + Math.random() * 3; }
    if (A.mvT <= 0) { A.mvT = 25 + Math.random() * 30; if (nd > 8 && Math.random() < 0.5) { A.set = 0; A.spot = hidSpot(G, b, 1); if (A.spot) { if (b.p >= 0) A.spot.src = b.p; if (hidDist(A.spot, b) > 7) { A.spot = null; A.set = 1; } } else A.set = 1; } }
    return c;
  }
  const hidRoam = (G, b) => { const M = hid.M, A = b.ai; let best = null; for (let i = 0; i < 9; i++) { const r = pickOne(M.rooms), x = r.x0 + 0.8 + Math.random() * (r.x1 - r.x0 - 1.6), z = r.z0 + 0.7 + Math.random() * (r.z1 - r.z0 - 1.4), s = Math.random() * 5 + Math.min(8, Math.hypot(x - b.x, z - b.z)) * 0.5 - (A.seen || []).reduce((n, q) => n + (Math.hypot(q[0] - x, q[1] - z) < 4 ? 2.5 : 0), 0); if (!best || s > best.s) best = { x, z, s }; } A.seen = (A.seen || []).concat([[best.x, best.z]]).slice(-6); return best; };
  function hidBotSeek(G, b, dt) {
    const h = hid, A = b.ai, D = HID_AI[G.diff], c = { x: 0, z: 0, jump: 0, rot: 0 }; if (G.ph !== 'seek' || b.stun > 0) return c; A.sus = A.sus || {}; A.lk = (A.lk || 0) - dt;
    if (A.lk <= 0) { // 看四周：会动的、出声的最可疑；站着不动的只有一点点怀疑
      A.lk = 0.25; for (const id of hidHiders(G)) { const o = h.b[id]; if (!o) continue; const d = hidDist(o, b); if (d > 9 || !hidLOS(b, o)) { A.sus[id] = Math.max(0, (A.sus[id] || 0) - 0.02); continue; } let q = 0; if (o.p < 0) q = 0.6; else if (o.mv > 1.2) q = (0.14 + 0.05 * D.w) * (1 - d / 12); else if (o.mv > 0.2) q = 0.07; if (o.act === 'taunt' && d < 6) q += 0.14; if (d < 3) q += D.sus * 0.25; A.sus[id] = Math.min(1.4, (A.sus[id] || 0) + q); if (A.sus[id] >= 1 && !A.tg) { A.tg = { id }; A.path = null; hidSay(b.id, pickOne(['在那里！', '你别跑！', '抓到你了！', '动了！']), 1); } }
    }
    A.fk = (A.fk == null ? 3 + Math.random() * 4 : A.fk) - dt;
    if (A.ear && !A.tg) { const e = A.ear, r = (1 + e.d * D.err) * Math.random(), a = Math.random() * 6.28; A.ear = null; if (e.d < 22) { A.goal = { x: e.x + Math.cos(a) * r, z: e.z + Math.sin(a) * r, chk: 1 }; A.path = null; if (Math.random() < 0.5) hidSay(b.id, pickOne(['我听到了！', '那边有声音…', '谁在叫？'])); } }
    if (!A.tg && A.fk <= 0) { A.fk = (8 + Math.random() * 8) / (0.6 + 0.4 * D.w); const L = h.M.props.filter(p => !HID_P[p.k].no && hidDist(p, b) < 3 && p.y < 1.4); if (L.length && b.fing > 1) { A.tg = { i: pickOne(L).i }; A.path = null; if (Math.random() < 0.5) hidSay(b.id, pickOne(['这个怪怪的…', '是你吧？', '咦…'])); } }
    if (A.tg) {
      const t = A.tg, o = t.id ? h.b[t.id] : h.M.props[t.i]; A.tt = (A.tt || 0) + dt; if (!o || A.tt > 9 || (t.id && hidIsSeek(G, t.id))) { A.tg = null; A.tt = 0; if (t.id) A.sus[t.id] = 0; return c; }
      const col = t.id ? (o.p >= 0 ? hidPropCol(hidPropOf(o).k, o.x, o.y, o.z, o.a) : hidCol(o.x, o.z, 0.6, 0.6, 0, o.y, o.y + 1.6)) : o.c || hidPropCol(o.k, o.x, o.y, o.z, o.a), e = hidEdge(col, b.x, b.z);
      const off = e < 2.2 && hidWallOff(b, col, hidWallsBy(b.x, b.z, 2.5)); // 隔着墙：戳不到，要绕过去
      if (e < 1.25 && !off) { b.a = hidWrap(b.a + hidWrap(Math.atan2(o.x - b.x, o.z - b.z) - b.a) * Math.min(1, dt * 10)); A.th = (A.th || 0) + dt; if (A.th > (t.id ? 0.18 : 0.5) && b.pcd <= 0 && b.fing > 0) { A.th = 0; hidPoke(G, b, { ...(t.id ? { id: t.id } : { i: t.i }), c: col }); if (!t.id || h.hurt[t.id] == null) { A.tg = null; A.tt = 0; } } return c; }
      const g = hidGo(b, o.x, o.z, 0.5); if (!g) { A.fail = 0; if (e > 2 || off) { A.tg = null; A.tt = 0; if (t.id) A.sus[t.id] = 0.3; } return c; } if (A.jump) { A.jump = 0; c.jump = 1; } return Object.assign(c, g);
    }
    if (!A.goal) A.goal = { ...hidRoam(G, b), chk: Math.random() < 0.35 ? 1 : 0 };
    const g = hidGo(b, A.goal.x, A.goal.z, 0.6); if (g) { if (A.jump) { A.jump = 0; c.jump = 1; } const w = A.goal.chk > 1 ? 1 : 0.8; return Object.assign(c, { x: g.x * w, z: g.z * w }); }
    if (!A.goal.hot) { A.goal.hot = 1; if (hidHiders(G).concat(h.dec).some(q => hidDist(q.k ? q : h.b[q], b) < HID.HEAT[1]) && Math.random() < D.hot) A.goal.chk = 2; } // 电脑也看得到「很烫」：会停下来多戳两下
    if (A.goal.chk > 0 && b.fing > 0) { // 到了可疑的地方：挑旁边的东西戳（真的假的都有机会，假的多一点点）
      const L = []; for (const p of h.M.props) if (!HID_P[p.k].no && hidDist(p, b) < 2.6 && p.y < 1.5) L.push([{ i: p.i }, 1]); for (const id of hidHiders(G)) { const o = h.b[id]; if (o && hidDist(o, b) < 2.8) L.push([{ id }, D.w]); } for (const d of h.dec) if (hidDist(d, b) < 2.6 && Math.random() < 0.3) { /* 分身：电脑不会特别去戳 */ }
      A.goal.chk--; if (L.length) { let r = Math.random() * L.reduce((n, q) => n + q[1], 0); for (const q of L) if ((r -= q[1]) <= 0) { A.tg = q[0]; break; } A.path = null; return c; }
    }
    A.look = (A.look || 0) + dt; b.a = hidWrap(b.a + dt * 1.6); if (A.look > 0.5 + (A.lw || 0)) { A.look = 0; A.lw = Math.random() * 0.8; A.goal = null; } return c;
  }

  // ───── 每一格 ─────
  function hidMe(G, dt, now) {
    const h = hid, b = h.me, k = h.keys; let jx = (k.d ? 1 : 0) - (k.a ? 1 : 0), jy = (k.s ? 1 : 0) - (k.w ? 1 : 0); if (h.joy) { jx = h.joy.x; jy = h.joy.y; } const m = Math.hypot(jx, jy); if (m > 1) { jx /= m; jy /= m; }
    const s = Math.sin(h.yaw), c = Math.cos(h.yaw), ctl = h.auto ? hidThink(G, b, dt) : { x: -s * jy - c * jx, z: -c * jy + s * jx, jump: h.jq, rot: k.r ? 1 : 0 }; h.jq = 0; hidMove(G, b, ctl, dt);
    if (!h.auto && m > 0.3 && b.p < 0 && now - h.lookAt > 1300) h.yaw = hidWrap(h.yaw - (jx / Math.max(1, m)) * dt * 0.95); // 走路时镜头慢慢转去走的方向（不用一直拖）
    const seek = hidIsSeek(G, me.id), y = h.yaw, p = h.pit, dir = [h.cam[0], h.cam[1], h.cam[2], Math.sin(y) * Math.cos(p - 0.12), -Math.sin(p - 0.12), Math.cos(y) * Math.cos(p - 0.12)]; if (now - (h.tgAt || 0) < 48 && b.p === h.tgP) return; h.tgAt = now; h.tgP = b.p; h.tg = G.ph === 'rev' || (seek && G.ph === 'hide') || b.stun > 0 ? null : hidLookAt(b, seek ? HID.POKE : HID.COPY, !seek, dir);
  }
  const hidThink = (G, b, dt) => { if (!b.ai) b.ai = {}; try { return hidIsSeek(G, b.id) ? hidBotSeek(G, b, dt) : hidBotHide(G, b, dt); } catch (e) { b.ai = {}; if (!hid.aerr) { hid.aerr = 1; console.error(e); } return { x: 0, z: 0, jump: 0, rot: 0 }; } }; // 一个电脑想错了只重想，不能让整场停住
  function hidKeep(G, now, q) { // 每 0.9 秒记在自己手机：重新整理接得上。房主连时间、分数一起记（旁边看的人当房主也要，不然一重开时间就从头来）
    const h = hid, H = role === 'host'; if (now - (h.kept || 0) < 900) return; h.kept = now; rel.put('hide:' + h.key + G.rn, () => ({ k: h.key + G.rn, at: Date.now(), b: q && q.slice(0, 5), c: Math.round(h.me.trcd), pk: h.pk, t: +h.t.toFixed(1), sc: H ? h.sc : null, hu: H ? h.hurt : null, dc: H ? h.dec : null, bs: H ? G.ids.filter(i => i !== me.id && h.b[i]).map(i => [i, ...hidArr(h.b[i]).slice(0, 5)]) : null }), 1); /* 用 rel：关掉分页、从链接再开也接得上 */
  }
  function hidStep(G, dt, now) {
    const h = hid; h.t += dt; h.dt = dt; if (G.ph === 'over') return;
    for (const id of G.ids) {
      const b = h.b[id]; if (!b) continue; const own = hidOwn(id); if (own) { b.tx = null; if (id === me.id) hidMe(G, dt, now); else hidMove(G, b, h.botsOff ? { x: 0, z: 0 } : hidThink(G, b, dt), dt); if (!b.vx && !b.vz && b.g && !b.rest) { hidPut(b); b.rest = 1; } else if (b.vx || b.vz || !b.g) b.rest = 0;
        if (G.ph === 'seek' && !hidIsSeek(G, id)) { b.fz += dt; if (b.fz > (hidLeft(G) < HID.RUSH ? 9 : HID.FORCE) && !h.noForce) hidTaunt(G, b, 1); } }
      else { b.actT = Math.max(0, b.actT - dt); if (!b.actT) b.act = ''; b.sq = Math.max(0, b.sq - dt * 4); hidGlide(b, now, dt); }
      if (G.ph !== 'rev' && b.mv > (b.p >= 0 ? 0.95 : 1.2) && !b.air) { const L = b.p >= 0 ? 0.92 : 1.5; if (b.stp == null) b.stp = b.walk - L; if (b.walk - b.stp >= L) { b.stp = b.walk; if (id === me.id) hidSnd(b.p >= 0 ? 'hop' : 'step', b.x, b.z, 0.45); else if (now - (h.stAt || 0) > 45) { h.stAt = now; hidSnd(b.p >= 0 ? 'hop' : 'step', b.x, b.z); } } } // 脚步：自己的小声，别人的听远近。变成东西慢慢推 = 没有声音
    }
    if (h.inG && !hidLocal(G)) { const b = h.me, q = hidArr(b), s = q.join(); if ((s !== b.sk && now - b.sent > HID.SEND) || now - b.sent > 1500) { b.sk = s; b.sent = now; bcast({ t: 'hidm', id: me.id, rn: G.rn, b: q }); hidKeep(G, now, q); } } else if (role === 'host' && !hidLocal(G)) hidKeep(G, now, null); // 站着不动：1.5 秒才报一次平安（数字一样，别人那边不会动）
    if (role === 'host') hidHost(G, dt); else if (h.off) { const k = clamp(h.off, -dt, dt * 2); h.t += k; h.off -= k; if (Math.abs(h.off) < 0.02) h.off = 0; }
    if (G.ph === 'seek' && h.t - h.rt >= 0.1) { h.rt = h.t; const f = { t: h.t, b: {}, d: h.dec.length ? h.dec.map(d => ({ ...d })) : null }; for (const id of G.ids) { const b = h.b[id]; if (b) f.b[id] = [b.x, b.y, b.z, b.a, b.p, b.mv, b.act]; } h.rec.push(f); }
    for (const i in h.wob) if ((h.wob[i] += dt) > 0.6) { delete h.wob[i]; h.wobEnd.push(+i); }
    h.shake = Math.max(0, h.shake - dt);
  }
  function hidMiss(G, s) { // 房主锁屏 / 切出去几秒：别人的时间一直在走，回来就补上那几秒和躲的人的分（以前大家的时间会往回跳）。一个人玩照旧：锁屏就是暂停
    const h = hid; if (role !== 'host' || hidLocal(G) || G.ph === 'over') return; const n = G.ph === 'seek' ? clamp(G.T - h.t, 0, s) : 0; h.t += s;
    if (n) for (const id of hidHiders(G)) { const b = h.b[id]; if (b) { hidPts(id, hidRate(b) * n); hidStat(id).sv = Math.min(G.T, h.t); } }
  }
  function hidFrame() {
    const G = hidG(), h = hid; if (!G || !h) return; const now = performance.now(), gap = Math.max(now - h.last, h.hidAt ? Date.now() - h.hidAt : 0) / 1000, raw = Math.min(0.5, (now - h.last) / 1000), dt = Math.min(0.12, raw); h.last = now; h.hidAt = 0;
    if (h.pk !== G.rn + G.ph) { const q = h.pk == null; hidEnter(G); if (q) return; /* 刚开场：排地图已经用了一格，下一格才画，不要挤在一起 */ } else if (gap > 1.5) hidMiss(G, gap - dt); if (h.mk3) hid3Step(h);
    if (G.ph !== 'over') for (let r = h.fast || 1; r > 0 && hid === h && hidG() && h.pk === hidG().rn + hidG().ph; r--) { const n = Math.ceil(dt / 0.034); for (let i = 0; i < n && hidG() && h.pk === hidG().rn + hidG().ph; i++) hidStep(hidG(), dt / n, now); } // 换阶段的那一格：剩下的几步不跑，等 hidEnter 归零（以前慢的手机会把躲的 20 秒也算成分）
    if (hid !== h || !hidG() || h.noDraw) return; hidDraw(hidG(), dt, raw); if (now - h.hud > 90) { h.hud = now; hidHud(hidG()); }
  }
  function hidCover() { // 两格至少隔几毫秒：平常 10（120Hz 的手机隔一格画，不会白白发烫）、成绩卡盖着 50、总成绩盖满画面 = 画两格就停（-1）
    const h = hid, G = hidG(); if (!G || h.pk !== G.rn + G.ph) return 0; if (G.ph === 'over') return h.r3 && (h.ov = (h.ov || 0) + 1) > 3 ? -1 : 50; return G.ph === 'rev' && h.t > hidRpLen() ? 50 : 10;
  }
  function hidEnter(G) { // 换阶段 / 换局
    const h = hid, first = h.pk == null, old = h.pk; const pt = h.pt || (h.pt = {}); if (old) pt[old] = h.t; h.pk = G.rn + G.ph; h.adv = 0; h.off = 0; h.t = 0; h.ht = 0; h.big = null; h.heard = []; h.tg = null;
    if (h.rn !== G.rn || !h.M) { h.rn = G.rn; hidRound(G); } if (pt[h.pk] != null) { h.t = pt[h.pk]; h.hud = 0; return; } /* 存不进去退回来 / 重新整理：时间接着走，不重来 */ const seek = hidIsSeek(G, me.id);
    if (G.ph === 'hide') { h.big = h.inG ? { h: seek ? '🔎 这局你来抓' : '🙈 这局你要躲', s: seek ? '先闭眼。等下找出谁是假的家具' : '走到东西旁边，按 🪄 变成它，站着别动', t: 0 } : null; sfx.go(); }
    if (G.ph === 'seek') { for (const id of G.ids) { const b = h.b[id]; b.fz = 0; if (b.ai && !hidIsSeek(G, id) && b.p < 0) b.ai.spot = null; } h.rec = []; h.rt = -1; h.big = h.inG ? { h: seek ? '👀 开始抓！' : '🤫 他们来了', s: seek ? '跟着冷热找，觉得哪个怪就按 👉 戳' : '别动。按 📢 出声拿分，他们越近分越多', t: 0 } : null; hidSnd('start'); if (h.inG && seek) h.yaw = h.M.yaw0 || 0; if (h.inG && !seek && h.me.p < 0) hidMsg('快！走到东西旁边按 🪄 变', 'bad'); }
    if (G.ph === 'rev') { h.rp = null; h.msgs = []; h.feed = []; h.says = {}; h.md = h.fd = 1; if (G.hl && h.rec.length) { const t0 = Math.max(h.rec[0].t, G.hl.t - 2.6), t1 = Math.min(h.rec[h.rec.length - 1].t, G.hl.t + 1.6); if (t1 - t0 > 1.2) h.rp = { t0, t1 }; } (G.live || []).includes(me.id) || (seek && !(G.live || []).length) ? sfx.big() : sfx.go(); if ((G.live || []).includes(me.id) && fx.once('hidlv' + h.key + G.rn)) fx.confetti(40); }
    h.hud = 0; void first; void old;
  }
  function hidRound(G) { // 新的一局：搭地图、每个人回出生点
    const h = hid, kind = G.maps[G.rn], ms = (G.seed + G.rn * 7919) >>> 0, nx = h.nx, pre = !!(nx && nx.g && h.r3 && nx.rn === G.rn && nx.M.kind === kind && nx.M.seed === ms); if (!pre) hidNxOff(h); h.M = pre ? nx.M : hidMap(kind, ms); Object.assign(h, { b: {}, got: {}, hurt: {}, inv: {}, sc: {}, stat: {}, dec: [], gone: {}, wob: {}, wobEnd: [], best: null, rec: [], rt: -1, says: {}, msgs: [], feed: [], live: 0, mapN: h.mapN + 1, pn: 0 }); for (const id in G.got || {}) h.got[id] = 1;
    let si = 0, hi = 0; const sp = shuffleSeed(h.M.spH, ms); G.ids.forEach(id => { const sk = (G.sk[G.rn] || []).includes(id), n = sk ? si++ : hi++, a = n * 2.1, p = sk ? [h.M.spS.x + Math.cos(a) * (si > 1 ? 0.9 : 0), h.M.spS.z + Math.sin(a) * (si > 1 ? 0.7 : 0)] : [sp[n % sp.length][0] + (n >= sp.length ? 0.6 : 0), sp[n % sp.length][1]]; const b = (h.b[id] = hidBody(id, p[0], p[1])); hidPush(b, null); { const c = hidCell(h.M, b.x, b.z), i = c % h.M.nav.nx, cx = h.M.x0 + (i + 0.5) * HID.CELL, cz = h.M.z0 + ((c - i) / h.M.nav.nx + 0.5) * HID.CELL; if (c >= 0 && Math.hypot(cx - b.x, cz - b.z) > 0.5) { b.x = cx; b.z = cz; } } /* 出生点刚好被家具围住：站去最近走得出去的地方 */ hidPut(b); b.a = 0; });
    if ((h.inG || role === 'host') && !hidLocal(G) && G.ph !== 'rev') try { const q = rel.get('hide:' + h.key + G.rn), b = h.b[me.id]; if (q && q.k === h.key + G.rn && Date.now() - q.at < 60000) { if (b && q.b) { [b.x, b.y, b.z, b.a, b.p] = q.b; if (!h.M.props[b.p] || hidIsSeek(G, me.id)) b.p = -1; /* 刚被抓就重开：已经是抓的人，不可以还是衣柜 */ b.trcd = q.c || 0; b.pp = b.p; } if (role === 'host' && q.pk === h.pk) { h.pt[q.pk] = q.t || 0; h.sc = q.sc || {}; h.hurt = q.hu || {}; h.dec = (q.dc || []).filter(d => h.M.props[d.p]); } if (role === 'host') for (const w of q.bs || []) { const o = h.b[w[0]]; if (!o) continue; [o.x, o.y, o.z, o.a, o.p] = w.slice(1); if (!h.M.props[o.p] || hidIsSeek(G, w[0])) o.p = -1; o.pp = o.p; } } } catch {} // 玩到一半重新整理：站回原来的地方、还是那个东西
    h.me = h.b[me.id] || hidBody(me.id, h.M.spS.x, h.M.spS.z); h.yaw = Math.atan2(-h.me.x, -h.me.z) || 0; h.pit = hidPit(h.M); h.live = 1; if (h.r3) { if (pre) hidNxGo(h); else hid3Map(); }
  }
  const shuffleSeed = (a, s) => { const r = rng32(s ^ 77); a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };

  // ───── 声音：照位置决定左右、远近、隔着墙闷闷的、在背后闷一点（躲的人出声、跑步、抓的人走近，都听得出在哪一边）─────
  // 电话喇叭放不出 200Hz 以下：每一种都要有中音，不然等于没有（2026-12-29：以前的心跳只有 62Hz，躲着的那两分钟几乎整段没声音）
  const HID_NEAR = { step: 9, hop: 10, swing: 12 }, HID_WALL = { knock: 1, hit: 1, got: 1, boing: 1, poof: 1 }, HID_LITE = { step: 1, hop: 1, warm: 1, hot: 1, swing: 1 }; // 多远以外不放 / 隔墙要闷 / 走后路（普通 <audio>）时不放，太密
  function hidSnd(k, x, z, g0) { // x z 不写 = 就在自己身上（倒数、心跳）
    const h = hid; if (!h || !h.me) return; const b = h.me; if (x == null) { x = b.x; z = b.z; } const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d > (HID_NEAR[k] || 99) || (HID_LITE[k] && sfx.info().wav)) return;
    h.ask = (h.ask || 0) + 1; const B0 = sfx.bus(); if (!B0) return; const o = { m: B0.out }, c = B0.c, t = c.currentTime, g = c.createGain(), ta = k.length === 2 && k[0] === 't'; g.gain.value = Math.max(ta ? 0.28 : 0, (k === 'step' || k === 'hop' ? 0.8 / (1 + Math.pow(d / 3.5, 2)) : 1 / (1 + Math.pow(d / 7, 1.4)))) * (g0 || 1) * (ta ? 1.5 : 1);
    if (d > 0.6) { const back = dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw) < -0.3 * d, wall = (ta || HID_WALL[k]) && h.M && hidSeg(h.M, b.x, b.y + 1.3, b.z, x, 0.6, z, 1.5) < 0.97; if (back || wall) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = wall ? 1100 : 2600; f.connect(o.m); o.m = f; } }
    if (c.createStereoPanner) { const p = c.createStereoPanner(), r = -dx * Math.cos(h.yaw) + dz * Math.sin(h.yaw); p.pan.value = d > 0.6 ? clamp(r / d, -1, 1) * 0.85 : 0; g.connect(p); p.connect(o.m); } else g.connect(o.m);
    const T = (f, to, at, len, vol, type, vib) => { const q = c.createOscillator(), a = c.createGain(); q.type = type || 'sine'; q.frequency.setValueAtTime(f, t + at); if (to) q.frequency.exponentialRampToValueAtTime(to, t + at + len); if (vib) { const l = c.createOscillator(), m = c.createGain(); l.frequency.value = vib; m.gain.value = f * 0.12; l.connect(m); m.connect(q.frequency); l.start(t + at); l.stop(t + at + len); } a.gain.setValueAtTime(0.0001, t + at); a.gain.exponentialRampToValueAtTime(vol, t + at + 0.012); a.gain.setValueAtTime(vol, t + at + len * 0.55); a.gain.exponentialRampToValueAtTime(0.0001, t + at + len); q.connect(a); a.connect(g); q.start(t + at); q.stop(t + at + len + 0.02); };
    const N = (at, len, vol, f, to, type) => { if (h.nbC !== c) { const n = c.sampleRate >> 1, B = c.createBuffer(1, n, c.sampleRate), D = B.getChannelData(0); for (let i = 0; i < n; i++) D[i] = Math.random() * 2 - 1; h.nbC = c; h.nb = B; } /* 沙沙声只做一次，大家共用（走路很密，不可以每一步做一份） */ const s = c.createBufferSource(), l = c.createBiquadFilter(), a = c.createGain(); s.buffer = h.nb; l.type = type || 'bandpass'; l.frequency.setValueAtTime(f, t + at); if (to) l.frequency.exponentialRampToValueAtTime(to, t + at + len); a.gain.setValueAtTime(vol, t + at); a.gain.exponentialRampToValueAtTime(0.0001, t + at + len); s.connect(l); l.connect(a); a.connect(g); s.start(t + at, Math.random() * Math.max(0, 0.49 - len), len + 0.02); };
    if (k === 't0') { T(520, 980, 0, 0.22, 0.2, 'triangle', 7); T(980, 430, 0.2, 0.42, 0.22, 'triangle', 6); }
    else if (k === 't1') [820, 760, 860, 700, 640].forEach((f, i) => T(f, f * 1.18, i * 0.1, 0.08, 0.2, 'triangle'));
    else if (k === 't2') [0, 0.16, 0.32].forEach(a => { T(392, 370, a, 0.12, 0.14, 'square'); T(494, 466, a, 0.12, 0.08, 'square'); });
    else if (k === 't3') { T(105, 58, 0, 0.5, 0.26, 'sawtooth', 24); N(0, 0.45, 0.2, 320, 120, 'lowpass'); }
    else if (k === 't4') [523, 659, 784, 659].forEach((f, i) => T(f, 0, i * 0.13, 0.13, 0.2, 'triangle', 6));
    else if (k === 't5') { T(1250, 2150, 0, 0.2, 0.12, 'sine'); T(1500, 2100, 0.26, 0.14, 0.12, 'sine'); T(2100, 1150, 0.4, 0.26, 0.12, 'sine'); }
    else if (k === 't6') { T(280, 900, 0, 0.09, 0.26, 'triangle'); N(0.02, 0.06, 0.16, 1200); T(300, 1000, 0.34, 0.09, 0.2, 'triangle'); }
    else if (k === 'knock') { T(210, 120, 0, 0.07, 0.3); N(0, 0.04, 0.3, 1500); T(190, 110, 0.11, 0.07, 0.22); }
    else if (k === 'boing') { T(160, 620, 0, 0.45, 0.24, 'triangle', 16); [1318, 1568, 2093].forEach((f, i) => T(f, 0, 0.1 + i * 0.06, 0.12, 0.09, 'triangle')); }
    else if (k === 'hit') { N(0, 0.09, 0.5, 900, 300); T(320, 90, 0, 0.14, 0.32, 'square'); }
    else if (k === 'got') { N(0, 0.12, 0.45, 700, 200); [784, 659, 523, 1047].forEach((f, i) => T(f, 0, 0.08 + i * 0.09, 0.12, 0.17, 'triangle')); }
    else if (k === 'poof') { N(0, 0.28, 0.42, 900, 260, 'lowpass'); T(300, 760, 0.02, 0.16, 0.14); }
    else if (k === 'beat') { T(165, 72, 0, 0.12, 0.42, 'triangle'); T(330, 150, 0, 0.07, 0.12, 'triangle'); T(140, 64, 0.17, 0.12, 0.3, 'triangle'); T(280, 130, 0.17, 0.06, 0.08, 'triangle'); }
    else if (k === 'step') { const q = 0.9 + Math.random() * 0.25; N(0, 0.055, 0.34, 820 * q, 420); T(210 * q, 110, 0, 0.05, 0.13, 'triangle'); }
    else if (k === 'hop') { T(330, 170, 0, 0.07, 0.26, 'triangle'); N(0, 0.035, 0.2, 1100); }
    else if (k === 'jump') { T(300, 640, 0, 0.1, 0.12, 'triangle'); }
    else if (k === 'land') { T(230, 100, 0, 0.08, 0.24, 'triangle'); N(0, 0.05, 0.22, 600); }
    else if (k === 'swing') { N(0, 0.13, 0.3, 700, 2600); }
    else if (k === 'aim') { T(1180, 0, 0, 0.04, 0.05, 'triangle'); }
    else if (k === 'warm') { T(640, 0, 0, 0.04, 0.1, 'triangle'); }
    else if (k === 'hot') { T(980, 0, 0, 0.035, 0.15, 'triangle'); T(1240, 0, 0.085, 0.035, 0.13, 'triangle'); }
    else if (k === 'up') { T(700, 1450, 0, 0.17, 0.13, 'triangle'); }
    else if (k === 'count') { T(720, 0, 0, 0.07, 0.17, 'triangle'); N(0, 0.02, 0.1, 2400); }
    else if (k === 'last') { T(1080, 0, 0, 0.09, 0.2, 'triangle'); T(1620, 0, 0, 0.05, 0.06, 'triangle'); }
    else if (k === 'start') { T(2300, 2480, 0, 0.13, 0.13, 'sine', 30); T(2300, 2560, 0.2, 0.42, 0.16, 'sine', 32); }
    else if (k === 'alarm') [880, 660, 880, 660].forEach((f, i) => T(f, 0, i * 0.15, 0.12, 0.12, 'triangle'));
    else if (k === 'turn0') { T(520, 1250, 0.03, 0.08, 0.16, 'triangle'); } // 变成小的：啵
    else if (k === 'turn1') { T(300, 520, 0.03, 0.09, 0.18, 'triangle'); T(240, 160, 0.13, 0.07, 0.2, 'triangle'); }
    else if (k === 'turn2') { T(240, 110, 0.05, 0.16, 0.34, 'triangle'); N(0.05, 0.07, 0.3, 480); } // 变成大的：咚
  }

  // 游戏一直想出声，可是手机的声音没有在走：自己记一行（走 snd.js 的 sndLog，没有名字）。三秒看一次，连着三次都没走才算；一场最多一行，放得出来就不记
  function hidEar(now) {
    const h = hid; if (h.earOff || now - (h.earAt || 0) < 3000) return; h.earAt = now; const a = sfx.info(), n = h.ask || 0, o = h.ear, u = navigator.userActivation; h.ask = 0; h.ear = a; if (a.muted || document.hidden || !n || !o || (u && !u.hasBeenActive)) { h.earN = 0; return; } // 自己关掉的、切出去的、还没碰过画面的：不算
    const dead = a.wav ? a.wn > o.wn && a.wok === o.wok : a.st !== 'running' || (a.ct === o.ct && a.made === o.made); h.earN = dead ? (h.earN || 0) + 1 : 0; if (h.earN >= 3) { h.earOff = 1; sndLog(`躲猫猫放不出声音（${h.r3 ? '3D' : '2D'} · 三秒想放 ${n} 个）`); }
  }

  // ───── 提示 / 泡泡 / 小字 ─────
  const hidMsg = (t, c) => { const h = hid; h.msgs = h.msgs.filter(m => m.h !== t); h.msgs.unshift({ h: t, c: c || '', at: performance.now() }); h.msgs.length = Math.min(2, h.msgs.length); h.md = 1; };
  const hidFeed = t => { const h = hid; h.feed.unshift({ h: t, at: performance.now() }); h.feed.length = Math.min(3, h.feed.length); h.fd = 1; };
  const hidSay = (id, s, f) => { const h = hid, q = h.says[id]; if (!f && q && performance.now() < q.until) return; h.says[id] = { s, until: performance.now() + 1700 }; };
  function hidPoof(b, from, to) { const h = hid; if (!h.live) return; b.sq = 1; hidFx(to >= 0 ? 'poof' : 'smoke', b.x, b.y + 0.4, b.z); hidSnd('poof', b.x, b.z); if (to >= 0) hidSnd('turn' + HID_P[h.M.props[to].k].z, b.x, b.z); }
  function hidFx(k, x, y, z) { const h = hid; if (!h || h.noDraw) return; h.pops.push({ k, x, y, z, t: 0 }); if (h.pops.length > 24) h.pops.shift(); if (h.r3) hid3Fx(k, x, y, z); }

  // ───── HUD（DOM，0.1 秒更新一次；按钮一直在，只换样子，不重画）─────
  function hidHud(G) {
    const cv = $('#hidCv'); if (!cv) return; const h = hid, now = performance.now(), b = h.me, seek = hidIsSeek(G, me.id), over = G.ph === 'over', hideP = G.ph === 'hide', rev = G.ph === 'rev', blind = seek && hideP, dis = !seek && b.p >= 0, play = h.inG && !over && !rev && !blind;
    const set = (q, f) => { const e = $(q); if (e) f(e); }, txt = (q, s) => set(q, e => { if (e.textContent !== s) e.textContent = s; }), htm = (q, s) => set(q, e => { if (e._h !== s) { e._h = s; e.innerHTML = s; } }), cls = (e, c, v) => { if (e.classList.contains(c) !== !!v) e.classList.toggle(c, !!v); };
    cls(cv, 'nopad', !play); cls(cv, 'blind', blind && !over); cls(cv, 'rev', rev); cls(cv, 'seek', seek); cls(cv, 'dis', dis);
    const tl = hideP ? HID.HIDE - h.t : G.ph === 'seek' ? G.T - h.t : 0, left = hidHiders(G).length;
    txt('#hidTime', rev ? '🎬' : `${Math.floor(Math.max(0, Math.ceil(tl)) / 60)}:${String(Math.max(0, Math.ceil(tl)) % 60).padStart(2, '0')}`); txt('#hidSub', hideP ? (seek ? '他们在躲' : '快躲好') : rev ? ((G.live || []).length ? '时间到' : '全部抓到了') : `还有 ${left} 个没找到`); set('#hidMid', e => cls(e, 'hot', G.ph === 'seek' && tl < HID.RUSH)); txt('#hidRn', `第 ${G.rn + 1} / ${G.n} 局`);
    if (h.inG) {
      const P = hidPropOf(b), z = P ? HID_P[P.k].z : 0, hp = P ? hidHpOf(me.id, b) : 1, mx = P ? HID.HP : 1; txt('#hidRole', seek ? '🔎 你在抓' : P ? `${HID_P[P.k].n}` : '🙈 你在躲');
      htm('#hidBar', seek ? Array.from({ length: HID.FING }, (_, i) => `<i class="f ${i < b.fing ? 'on' : ''}"></i>`).join('') + '<em>戳错少一格</em>' : Array.from({ length: mx }, (_, i) => `<i class="h ${i < hp ? 'on' : ''}"></i>`).join('') + `<em>${P ? '每秒 ' + HID.RATE[z] + ' 分' : '还没变'}</em>`);
      txt('#hidPts', `${Math.round((G.ph === 'seek' || rev ? h.sc[me.id] || 0 : 0) + (rev ? 0 : 0))}`); const t = h.tg, tn = t && t.i >= 0 ? HID_P[h.M.props[t.i].k].n : '';
      const btn = (q, ic, lb, cd, no, go) => set(q, e => { const s = `<span>${ic}</span><small>${lb}</small>`; if (e._h !== s) { e._h = s; e.innerHTML = s; } e.style.setProperty('--cd', clamp(cd, 0, 1).toFixed(3)); cls(e, 'no', no); cls(e, 'go', go); });
      let tip = '', tc = ''; if (seek) { btn('#hidMain', '👉', b.fing ? '戳' : '手指累了', b.fing ? b.pcd / HID.POKE_CD : 1 - b.ft / HID.FING_T, !b.fing, !!t && b.fing > 0);
        const H = G.ph === 'seek' ? hidHeat(G) : 0; if (G.ph === 'seek') { if (H > (h.h0 || 0)) hidSnd('up', null, null, H > 1 ? 1 : 0.6); else if (H && now - (h.hb || 0) > (H > 1 ? 620 : 1500)) { h.hb = now; hidSnd(H > 1 ? 'hot' : 'warm'); } } h.h0 = H; cv.style.setProperty('--dg', H > 1 && b.stun <= 0 ? '0.6' : '0'); tip = G.ph !== 'seek' || b.stun > 0 ? '' : ['🧊 冷，这附近没有人', '🌤️ 热了，有人在附近', b.fing ? '🔥 很烫！就在你旁边' : '🔥 很烫！等手指长回来'][H]; tc = 'h' + H; }
      else {
        const F = hidLeft(G) < HID.RUSH ? 9 : HID.FORCE, fl = F - b.fz, pt = hidTauntPts(hidNearSeek(G, b)[0]);
        if (dis) btn('#hidMain', '📢', hideP ? '等他们来' : b.tcd > 0 ? Math.ceil(b.tcd) + 's' : fl < 7 ? `憋不住 ${Math.ceil(fl)}` : `出声 +${pt}`, hideP ? 1 : b.tcd / HID.TAUNT_CD, hideP || b.tcd > 0, !hideP && b.tcd <= 0 && (fl < 7 || pt > 12)); else btn('#hidMain', '🪄', t ? '变成' + tn : '走近东西', 0, !t, !!t);
        btn('#hidS1', '🪄', '换' + tn, 0, !t, false); cls(cv, 'sw', dis && !!t); if (!dis && t && !h.aim0) hidSnd('aim'); h.aim0 = !!t; tip = !dis ? (t ? `按 🪄 变成${tn}` : '走到椅子、箱子旁边') : hideP ? '躲好了，站着别动' : b.flee > 0 ? '快跑！躲去别的地方' : h.t < 9 ? '别动。按 📢 出声拿分' : ''; tc = !dis && t ? 'go' : '';
        btn('#hidS2', '💨', b.trcd > 0 ? Math.ceil(b.trcd) + 's' : '分身', b.trcd / HID.TRICK_CD, b.trcd > 0 || hideP, b.trcd <= 0 && b.flee > 0);
        const d = hidNearSeek(G, b)[0], dg = G.ph === 'seek' ? clamp((6 - d) / 4.5, 0, 1) : 0; cv.style.setProperty('--dg', dg.toFixed(2)); if (dg > 0.08 && now - (h.beat || 0) > 1050 - dg * 560) { h.beat = now; hidSnd('beat', null, null, 0.45 + dg * 0.55); }
      }
      if (!play) tip = ''; txt('#hidTip', tip); set('#hidTip', e => { const c = 'hid-tip' + (tip ? ' on ' : ' ') + tc; if (e.className !== c) e.className = c; });
    }
    htm('#hidWho', G.ids.map(id => { const s = hidIsSeek(G, id), g = h.got[id]; return `<span class="${s ? (g ? 'g' : 's') : 'h'}${id === me.id ? ' me' : ''}">${avatar(id, 'xs')}<i>${s ? (g ? '✕' : '🔎') : ''}</i></span>`; }).join(''));
    if (h.msgs.some(m => now - m.at > 2600)) { h.msgs = h.msgs.filter(m => now - m.at <= 2600); h.md = 1; } if (h.md) { h.md = 0; set('#hidMsg', e => (e.innerHTML = h.msgs.map(m => `<div class="${m.c}">${esc(m.h)}</div>`).join(''))); }
    if (h.feed.some(m => now - m.at > 5000)) { h.feed = h.feed.filter(m => now - m.at <= 5000); h.fd = 1; } if (h.fd) { h.fd = 0; set('#hidFeed', e => (e.innerHTML = h.feed.map(m => `<div>${m.h}</div>`).join(''))); }
    let big = ''; if (blind && !over) { const n = Math.ceil(tl); big = `<h4>${n}</h4><p>闭着眼睛数数…<br>记住东西的位置，等下找多出来的！</p>`; } else if (h.big && h.t - h.big.t < 2.6 && !rev) big = `<h5 class="${h.big.bad ? 'bad' : ''}">${esc(h.big.h)}</h5><p>${esc(h.big.s)}</p>`; else if (hideP && !seek && tl < 5.2 && h.inG) big = `<h4>${Math.max(1, Math.ceil(tl))}</h4><p>${b.p < 0 ? '还没变！快按 🪄' : '不要动了…'}</p>`; else if (!h.inG && !over) big = '<p>你在旁边看，下一次开始就有你</p>'; htm('#hidBig', big); set('#hidBig', e => cls(e, 'on', !!big));
    if (G.ph === 'seek' && tl <= 10 && tl > 0 && fx.once('hidc' + h.key + G.rn + Math.ceil(tl))) hidSnd(tl <= 5 ? 'last' : 'count'); if (G.ph === 'seek' && tl < HID.RUSH && tl > HID.RUSH - 1 && fx.once('hidr' + h.key + G.rn)) { hidMsg('⏰ 最后 25 秒！躲的人快憋不住了', 'bad'); hidSnd('alarm'); } if (hideP && (tl <= 5 || blind) && tl > 0 && fx.once('hidh' + h.key + G.rn + Math.ceil(tl))) hidSnd(tl <= 3 ? 'last' : 'count', null, null, tl <= 5 ? 1 : 0.4);
    if (rev) { const rl = hidRpLen(), card = h.t > rl; htm('#hidCap', !card && G.hl ? `<b>🎬 精彩回放</b><span>${esc(hidHlText(G.hl))}</span>` : ''); htm('#hidCard', card ? hidCardHTML(G) : ''); set('#hidCard', e => cls(e, 'on', card)); } else { htm('#hidCap', ''); htm('#hidCard', ''); set('#hidCard', e => cls(e, 'on', false)); }
    if (h.sk0 !== h.pk) h.sk0 = h.pk; if (!over) hidEar(now);
  }
  const hidRpLen = () => (hid.rp ? (hid.rp.t1 - hid.rp.t0) / 0.8 + 0.9 : 1.6);
  const hidHlText = q => { const a = hidName(q.id), b = q.by ? hidName(q.by) : ''; return { near: `${b}就站在${a}旁边，完全没发现`, flee: `${a}被${b}戳到，还是逃掉了`, trick: `${a}在${b}面前丢下分身跑掉`, fool: `${b}戳到${a}的假分身`, taunt: `${a}在${b}旁边出声，真大胆`, got: `${b}找到${a}的那一下` }[q.k] || ''; };
  function hidCardHTML(G) {
    const L = G.ids.slice().sort((a, b) => ((G.rs || {})[b] || 0) - ((G.rs || {})[a] || 0)), nx = G.sk[G.rn + 1], live = G.live || [];
    return `<h3>${live.length ? `🙈 躲的人赢！${live.length} 个没被找到` : '🔎 全部抓到了！'}</h3><div class="hid-rows">${L.slice(0, 6).map(id => `<div class="${id === me.id ? 'me' : ''}">${avatar(id, 'xs')}<span class="nm">${esc(hidName(id))}</span><i>${(G.sk[G.rn] || []).includes(id) ? '🔎' : live.includes(id) ? '🙈' : '✕'}</i><b>+${(G.rs || {})[id] || 0}</b></div>`).join('')}</div>${(G.facts || []).slice(0, 2).map(f => `<p>${f[0]} <b>${esc(hidName(f[2]))}</b> ${esc(f[3])}</p>`).join('')}<div class="hid-nx">${nx ? `下一局 ${nx.includes(me.id) ? '<b>你来抓！</b>' : `${nx.map(id => esc(hidName(id))).join('、')} 来抓`}` : '看总成绩…'}</div>`;
  }

  // ───── 画：3D（或 2D 俯视）+ 上面一层字 ─────
  function hidPose(G) { // 这一格每个人画在哪里：平常 = 现在；回放 = 录下来的那几秒
    const h = hid; if (G.ph === 'rev' && h.rp && h.t < hidRpLen() - 0.3) { const t = h.rp.t0 + Math.min(h.rp.t1 - h.rp.t0, h.t * 0.8), R = h.rec; let i = Math.min(R.length - 2, Math.max(0, h.rpi || 0)); while (i > 0 && R[i].t > t) i--; while (i < R.length - 2 && R[i + 1].t <= t) i++; h.rpi = i; const A = R[i], B = R[i + 1], k = clamp((t - A.t) / Math.max(0.01, B.t - A.t), 0, 1), out = {}; for (const id in A.b) { const a = A.b[id], b = B.b[id] || a; out[id] = { id, x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, a: a[3] + hidWrap(b[3] - a[3]) * k, p: a[4], mv: a[5], act: a[6], walk: (h.b[id] || {}).walk || 0, sq: 0, air: 0, rp: 1 }; } return { b: out, d: A.d || [], rp: t }; }
    return { b: h.b, d: h.dec, rp: 0 };
  }
  function hidDraw(G, dt, raw) {
    const h = hid, cv = h.canvas, ctx = cv.getContext('2d'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (h.r3 && h.r3.world && wkAuto(h.r3.world, h.r3.renderer, h.slow ? 0 : raw) === '2d') hid3Off(); // 太卡：自动降画质，最低还卡才换 2D
    const pose = hidPose(G), P = h.r3 ? hid3Draw(G, dt, pose, W, H) : hid2Draw(ctx, G, pose, W, H); for (const p of h.pops) p.t += dt; if (h.pops.length && h.pops[0].t >= 0.6) h.pops.shift(); if (P) hidOverlay(ctx, G, pose, P, W, H);
  }
  const hidSprs = new Map(); // 每句字、每个表情只画一次，存成小图，之后每格只贴图（写字很贵：占过三成）
  function hidSpr(t, f, c, bg) {
    const K = t + '|' + f + '|' + c + '|' + (bg || ''), o = hidSprs.get(K); if (o) return o; if (hidSprs.size > 90) hidSprs.delete(hidSprs.keys().next().value);
    const D = 2, cv = document.createElement('canvas'), x = cv.getContext('2d'), F = `${c ? 800 : 400} ${f}px sans-serif`; x.font = F; const w = Math.ceil(x.measureText(t).width + f * 0.9) + 2, hh = Math.ceil(f * 1.6) + 2; cv.width = w * D; cv.height = hh * D; x.scale(D, D); x.font = F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    if (bg) { x.fillStyle = bg; x.beginPath(); const q = f * 0.75; x.roundRect ? x.roundRect(1, hh / 2 - q, w - 2, q * 2, q) : x.rect(1, hh / 2 - q, w - 2, q * 2); x.fill(); } else if (c) { x.strokeStyle = 'rgba(42,27,61,.85)'; x.lineWidth = f * 0.24; x.strokeText(t, w / 2, hh / 2); }
    x.fillStyle = c || '#000'; x.fillText(t, w / 2, hh / 2 + 0.5); const q = { cv, w, h: hh }; hidSprs.set(K, q); return q;
  }
  function hidOverlay(ctx, G, pose, P, W, H) {
    const h = hid, now = performance.now(), seek = hidIsSeek(G, me.id), rev = G.ph === 'rev', blind = seek && G.ph === 'hide' && h.inG; let un = 0; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const used = h.lbx || (h.lbx = []), top = 108, lab = (s, x, y, f, c, bg) => { const q = hidSpr(s, Math.round(f), c, bg); if (bg) x = clamp(x, q.w / 2 + 4, W - q.w / 2 - 4); if (y < top + q.h / 2 && y > -60) y = top + q.h / 2; /* 不盖到上面的头像 */ for (let i = 0; i < un; i += 4) if (Math.abs(used[i] - x) < (used[i + 2] + q.w) / 2 && Math.abs(used[i + 1] - y) < (used[i + 3] + q.h) / 2) return; /* 叠到的不写 */ used[un] = x; used[un + 1] = y; used[un + 2] = q.w; used[un + 3] = q.h * 0.8; un += 4; ctx.drawImage(q.cv, x - q.w / 2, y - q.h / 2, q.w, q.h); }, emo = (s, x, y, f) => { const q = hidSpr(s, 24, ''), k = f / 24; ctx.drawImage(q.cv, x - q.w * k / 2, y - q.h * k / 2, q.w * k, q.h * k); };
    if (!blind) for (const id of G.ids) { // 名字：抓的人大家看得到；躲的人还没变之前只有躲的人看得到；变了 → 只有自己看得到一个小箭头
      const b = pose.b[id]; if (!b) continue; const sk = hidIsSeek(G, id), T = b.p >= 0 ? hidSize(h.M.props[b.p].k)[1] : 1.75, p = P(b.x, b.y + T + 0.22, b.z); if (p.z > 1) continue; const f = clamp(p.k || 13, 10, 15);
      if (rev) { if (pose.rp ? G.hl && (id === G.hl.id || id === G.hl.by) : (G.live || []).includes(id)) lab(hidName(id), p.x, p.y - 4, 13, '#fff', pose.rp && id === G.hl.id ? 'rgba(214,82,124,.92)' : 'rgba(30,24,48,.8)'); continue; }
      if (id === me.id) { if (b.p >= 0) { const y = p.y - 5 + Math.sin(now / 260) * 3; ctx.fillStyle = '#ffd76a'; ctx.strokeStyle = 'rgba(42,27,61,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, y + 7); ctx.lineTo(p.x - 7, y - 3); ctx.lineTo(p.x + 7, y - 3); ctx.closePath(); ctx.stroke(); ctx.fill(); } }
      else if ((sk || (!seek && b.p < 0)) && !(h.big && h.t - h.big.t < 2.6)) lab(pname(id), p.x, p.y, f, sk ? '#ffd2c4' : '#d9f2ff');
      const s = h.says[id]; if (s && now < s.until && (sk || !seek || b.p < 0)) lab(s.s, p.x, p.y - 20, 12.5, '#2a1b3d', 'rgba(255,250,236,.95)');
    }
    const bigOn = h.big && h.t - h.big.t < 2.6; /* 中间有大字时不写东西的名字，不然叠在一起 */ const t = h.tg; if (t && t.c && !rev && !blind) { const c = t.c, y = c.y1 + 0.16, p = P(c.x, y, c.z); if (p.z < 1) { { let ok = 1; ctx.beginPath(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = u * (c.hw + 0.07), e = v * (c.hd + 0.07), q = P(c.x + a * c.c + e * c.s, Math.max(0, c.y0) + 0.03, c.z - a * c.s + e * c.c); if (q.z > 1) { ok = 0; break; } u === -1 && v === -1 ? ctx.moveTo(q.x, q.y) : ctx.lineTo(q.x, q.y); } if (ok) { ctx.closePath(); ctx.lineWidth = 3; ctx.strokeStyle = seek ? '#ffb05a' : '#ffe38a'; ctx.stroke(); ctx.fillStyle = 'rgba(255,214,106,.16)'; ctx.fill(); } } /* 脚下画一个框：看得出现在对着哪一个 */ const K = t.i >= 0 && h.M.props[t.i] ? HID_P[h.M.props[t.i].k] : null, bob = Math.sin(now / 160) * 3; if (seek) { ctx.save(); ctx.translate(p.x, p.y - 12 + bob); ctx.rotate(Math.PI / 2); emo('👉', 0, 0, 24); ctx.restore(); if (K && !bigOn) lab(K.n + '？', p.x, p.y - 36, 13, '#fff', 'rgba(30,24,48,.78)'); } else if (K) { emo('🪄', p.x, p.y - 10 + bob, 24); if (h.me.p < 0 && !bigOn) lab(K.n + ['', '', ' · 分多'][K.z], p.x, p.y - 34, 13, '#fff', 'rgba(30,24,48,.78)'); } } }
    if (seek && G.ph === 'seek') for (const q of h.heard) { const a = h.t - q.t; if (a > 2.2) continue; const dx = q.x - h.me.x, dz = q.z - h.me.z, d = Math.hypot(dx, dz), an = Math.atan2(-dx * Math.cos(h.yaw) + dz * Math.sin(h.yaw), dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw)), R = Math.min(W, H) * 0.34, cx = W / 2, cy = H * (H > W ? 0.46 : 0.5), al = clamp((2.2 - a) / 0.8, 0, 1), wd = d < 5 ? 0.42 : d < 11 ? 0.3 : 0.2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx, cy, R + i * 9 + (a * 22) % 9, an - Math.PI / 2 - wd, an - Math.PI / 2 + wd); ctx.lineWidth = 5 - i; ctx.strokeStyle = `rgba(255,${d < 6 ? 120 : 214},${d < 6 ? 90 : 106},${al * (0.95 - i * 0.27)})`; ctx.stroke(); } ctx.globalAlpha = al; lab(d < 5 ? '📢 很近！' : d < 11 ? '📢 那边' : '📢 远远的', cx + Math.sin(an) * (R - 24), cy - Math.cos(an) * (R - 24), 13, '#fff', 'rgba(30,24,48,.75)'); ctx.globalAlpha = 1; }
    if (!h.r3 || h.pops.length) for (const q of h.pops) { if (h.r3 && q.k !== 'no' && q.k !== 'hit') continue; const p = P(q.x, q.y, q.z), k = q.t / 0.6; if (p.z > 1 || k >= 1) continue; ctx.globalAlpha = 1 - k; emo({ no: '❌', hit: '💥', poof: '✨', smoke: '💨', confetti: '🎉', caught: '💫' }[q.k] || '✨', p.x, p.y - 26 * k, 20 + 14 * k); ctx.globalAlpha = 1; }
  }
  function hid2Draw(ctx, G, pose, W, H) { // 2D 俯视（3D 载不到 / 太卡）：真的和变的用同一个函数画
    const h = hid, M = h.M, rev = G.ph === 'rev', blind = hidIsSeek(G, me.id) && G.ph === 'hide', f = rev && G.hl && pose.b[G.hl.id] ? pose.b[G.hl.id] : h.me, s = blind || !h.inG ? Math.min(W / (M.x1 - M.x0 + 1), H / (M.z1 - M.z0 + 1)) : Math.min(W, H) / 11, X0 = blind || !h.inG ? (M.x0 + M.x1) / 2 : f.x, Z0 = blind || !h.inG ? (M.z0 + M.z1) / 2 : f.z, X = x => W / 2 + (x - X0) * s, Y = z => H * 0.46 + (z - Z0) * s;
    h.d2 = 1; if (!blind && h.inG) { h.yaw = Math.PI; h.pit = 0.9; } h.cam = [f.x, f.y + 6, f.z]; const FL = { wood: '#c99a66', tile: '#a9cfd6', mat: '#d9b3c9', check: '#e6d7b4', deck: '#b98556', alley: '#4b4766', street: '#5d5878', plaza: '#6a5f86', grass: '#4f8a58' };
    ctx.fillStyle = M.kind === 'house' ? '#3a2f4f' : '#1d1836'; ctx.fillRect(0, 0, W, H); for (const r of M.rooms) { ctx.fillStyle = FL[r.fl] || '#776'; ctx.fillRect(X(r.x0), Y(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s); }
    const L = M.props.map(p => [p, p.x, p.y, p.z, p.a, h.wob[p.i] || 0]); for (const id in pose.b) { const b = pose.b[id]; if (b.p >= 0 && !(blind)) L.push([M.props[b.p], b.x, b.y, b.z, b.a, 0]); } for (const d of pose.d) L.push([M.props[d.p], d.x, d.y, d.z, d.a, 0]); L.sort((a, b) => a[2] - b[2]);
    for (const [p, x, y, z, a, w] of L) { const px = X(x), py = Y(z); if (px < -60 || py < -60 || px > W + 60 || py > H + 60) continue; const q = hidSize(p.k), hu = (p.k.charCodeAt(0) * 47 + p.k.charCodeAt(1) * 91 + p.v * 70) % 360; ctx.save(); ctx.translate(px, py); ctx.rotate(-a + (w ? Math.sin(w * 40) * 0.14 : 0)); ctx.fillStyle = `hsl(${hu},38%,${46 + y * 12}%)`; ctx.strokeStyle = '#2a1b3d'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-q[0] / 2 * s, -q[2] / 2 * s, q[0] * s, q[2] * s, 4) : ctx.rect(-q[0] / 2 * s, -q[2] / 2 * s, q[0] * s, q[2] * s); ctx.fill(); ctx.stroke(); ctx.restore(); ctx.font = `${Math.max(9, Math.min(q[0], q[2], 0.9) * s * 0.8)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(HID_P[p.k].e, px, py); }
    ctx.fillStyle = M.kind === 'house' ? '#f3e6d2' : '#2f2a4e'; for (const w of M.walls) ctx.fillRect(X(w.x - w.w / 2), Y(w.z - w.d / 2), w.w * s, w.d * s);
    if (!blind) for (const id in pose.b) { const b = pose.b[id]; if (b.p >= 0) continue; const px = X(b.x), py = Y(b.z); ctx.fillStyle = 'rgba(42,27,61,.35)'; ctx.beginPath(); ctx.ellipse(px, py, s * 0.34, s * 0.2, 0, 0, 7); ctx.fill(); if (chx2(ctx, id, px, py + 2, s * 1.5, { wk: 2, even: true, anim: b.act === 'poke' ? 'punch' : b.mv > 0.4 ? 'run' : 'idle', t: performance.now() / 1000, dir: Math.sin(b.a) < 0 ? -1 : 1, view: 'side' }) === false) { /* Worker 还没画好：先画他的颜色 */ ctx.fillStyle = pcolor(id); ctx.beginPath(); ctx.arc(px, py - s * 0.4, s * 0.34, 0, 7); ctx.fill(); } }
    return (x, y, z) => ({ x: X(x), y: Y(z) - y * s * 0.7, z: 0, k: 13 });
  }

  // ───── 3D ─────
  function hid3Off() { const h = hid; if (!h || !h.r3) return; hid3Quit(h); h.no3d = 1; fx.toast('手机有点卡，换成 2D 画面（比较顺）'); }
  function hid3Init() {
    const h = hid; if (!h || h.r3 || h.mk3 || h.no3d || !window.THREE) return; const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { h.no3d = 1; return; }
    renderer.domElement.className = 'hid3d';
    h.mk3 = { M: null, g: null, r: { renderer, cam: new T.PerspectiveCamera(58, 1, 0.1, 160), W: 0, Hh: 0, v: new T.Vector3(), m: new T.Matrix4(), o: new T.Object3D(), pl: {} } }; const G = hidG(); if (G) chxPrep(G.ids, 0, [1]); /* 人的模型先请旁边的线做 */ // 还没做好：放在 h.mk3，h.r3 是空的，先看 2D
  }
  function hid3Step(h) { // 每一格做十几毫秒，做好才换成 3D（以前一次做完，慢的手机整个停一下）。跟着游戏的画格走，离开就停
    const q = h.mk3; let d = 0; h.r3 = q.r; try { if (q.M !== h.M) { hidBackOn(); hid3Drop(); q.M = h.M; q.g = hid3MapG(); } d = wkSlice(q.g); } catch (e) { console.error(e); hidBackOn(); hid3Quit(h); h.mk3 = null; h.no3d = 1; return; }
    if (!d) { h.r3 = null; return; } h.mk3 = null; const cv = $('#hidCv'); if (cv) cv.insertBefore(q.r.renderer.domElement, cv.firstChild);
  }
  // ── 换局不停一下：成绩卡盖着的那几秒一秒只画 20 格，空着的格子拿来先做下一局的场景（同一张 3D 画布、另一个场景），换过去只是换掉 h.r3。来不及做完就把剩下的当场做完 ──
  function hidNxIn(h, f) { // 做的时候 hid.M、hid.r3 先借给新的，做完还回去
    const q = h.nx, M = h.M, r = h.r3, u = wkUGet(); h.M = q.M; h.r3 = q.r; if (q.u) wkUPut(q.u); try { return f(q); } finally { q.u = wkUGet(); wkUPut(u); h.M = M; h.r3 = r; }
  }
  function hidNxStep() {
    const h = hid, G = hidG(); if (!G || !h.r3 || h.mk3 || G.ph !== 'rev' || h.pk !== G.rn + G.ph || h.t < hidRpLen() + 0.35 || !(G.rn + 1 < G.n)) return; const rn = G.rn + 1, r = h.r3, q = h.nx; h.nxAt = performance.now();
    if (!q || q.rn !== rn) { hidNxOff(h); h.nx = { rn, M: hidMap(G.maps[rn], (G.seed + rn * 7919) >>> 0), g: null, u: null, done: false, r: { renderer: r.renderer, cam: r.cam, W: r.W, Hh: r.Hh, v: r.v, m: r.m, o: r.o, foam: r.foam, sky: r.sky, pl: {} } }; return; }
    if (q.done || q.bad) return; try { hidNxIn(h, q => { if (!q.g) q.g = hid3MapG(); q.done = wkSlice(q.g); }); } catch (e) { console.error(e); hidNxOff(h); h.nx = { rn, bad: 1 }; }
  }
  function hidNxGo(h) { const q = h.nx, o = h.r3; h.nx = null; hid3Drop(); q.r.W = o.W; q.r.Hh = o.Hh; h.r3 = q.r; wkUPut(q.u); if (!q.done) wkRun(q.g); }
  function hidNxOff(h) { const q = h.nx; if (!q) return; if (q.r && q.g) { hidBackOn(); hidNxIn(h, hid3Drop); } h.nx = null; }
  function hid3Quit(h) { hidNxOff(h); hid3Drop(); try { h.r3.renderer.dispose(); h.r3.renderer.forceContextLoss(); h.r3.renderer.domElement.remove(); } catch {} h.r3 = null; }
  function hid3Drop() { // 拆掉旧的场景
    const r = hid.r3; if (!r || !r.scene) return; for (const id in r.pl) { try { r.pl[id].b && r.pl[id].b.geometry.dispose(); r.pl[id].o.dispose(); } catch {} } r.pl = {}; for (const id in r.gh || {}) hidGhostClear(r.gh[id]); r.gh = {}; if (r.set) hidGeoOff(r.set); for (const G of r.own || []) G.dispose(); for (const g of r.cg || []) g.dispose(); r.own = []; r.cg = []; r.un = []; r.far = null; try { r.fx && r.fx.dispose(); r.world && r.world.dispose(); } catch {}
    r.scene = r.world = r.fx = r.set = null; r.ch = {}; r.raw = {};
  }
  // ── 东西怎么画 ──
  // 真的东西一块一块合成（7 米一块，三种精细度）；变成东西的人 = 只有一个东西的「一块」。两边走同一段代码（hidBake）：
  // 同样的形状、同样的位置算法、同样的灯、同样的精细度（跟他站的那一块一样）→ 站定以后画出来一个点都不差。
  const HID_CH = 7;
  // 自己的画质表（2026-12-24 减过：以前一格 20 万个三角形，手机会烫）。地图的墙、树不用最细的、不描边；可以变的东西才描边。d0 d1 = 多近用细 / 中，ol = 描边到几米，max = 东西一共最多几个三角形
  const HID_Q = { high: { d0: 4.5, d1: 11, ol: 7, max: 20000 }, medium: { d0: 0, d1: 5.5, ol: 4.5, max: 11000 }, low: { d0: 0, d1: 4, ol: 0, max: 9000 } }, hidFix = p => p.k === 'stall'; // 摊子有灯，留在地图里画
  function hidRaw(k, v, l) { const r = hid.r3, K = k + '|' + v + '|' + l; return r.raw[K] || (r.raw[K] = wkRaw(k, { seed: v + 1, ...(HID_P[k].o ? HID_P[k].o(v) : {}) }, l)); }
  function hidMat(x, y, z, a, tilt, sy, sx) { const o = hid.r3.o; o.position.set(x, y, z); o.rotation.set(0, a, tilt || 0); o.scale.set(sx || 1, sy || 1, sx || 1); o.updateMatrix(); return o.matrix; }
  function hidBake(L, l) { // L: [{k, v, x, y, z, a}] → [主体, 玻璃] 两份形状
    const r = hid.r3, W = r.world, lamp = W.th.lamps || 0, T = L.map(p => { const q = hidRaw(p.k, p.v, l), R = Math.max(0, ...q.t.map(t => (t ? t.r || 1.5 : 0))) + 0.01; return { q, m: hidMat(p.x, p.y, p.z, p.a).elements.slice(), li: lamp ? W.lights.filter(e => (e.x - p.x) ** 2 + (e.y - p.y) ** 2 + (e.z - p.z) ** 2 < (e.r + R) ** 2) : null }; });
    return [0, 1].map(i => wkGeo(wkMerge(T.filter(a => a.q.t[i]).map(a => ({ t: a.q.t[i], m: a.m, s: 1, li: a.li })), lamp)));
  }
  function hidHalos(L) { const W = hid.r3.world, out = []; for (const p of L) { const q = hidRaw(p.k, p.v, 1); if (q.halos.length) { const m = hidMat(p.x, p.y, p.z, p.a), v = hid.r3.v; for (const h of q.halos) { v.set(h.x, h.y, h.z).applyMatrix4(m); out.push({ x: v.x, y: v.y, z: v.z, c: h.c, s: h.s, k: h.k * (W.th.lamps || 0) }); } } } return wkHaloMesh(out); }
  function hidStamps(L) { const s = []; for (const p of L) { const q = WK_PROPS[p.k]; if (q.ns || p.y > 0.3) continue; const f = q.foot || [q.size[0], q.size[2]]; s.push({ x: p.x, z: p.z, ry: p.a, w: f[0], d: f[1], y: 0.016 }); } return s.length ? wkFloors([], { stamps: s }) : null; }
  // 房子照房间切（一间再切成大约 5 米一格）：墙后面的房间整块不用画。夜市没有墙，照格子切
  function hidCell2(x, z) {
    const M = hid.M, R = M.kind === 'house' ? M.rooms : null, o = hidCell2.o || (hidCell2.o = { K: '', x0: 0, x1: 0, z0: 0, z1: 0 }); let n = -1; if (R) for (let i = 0; i < R.length; i++) if (x > R[i].x0 && x <= R[i].x1 && z > R[i].z0 && z <= R[i].z1) { n = i; break; }
    if (n < 0) { const i = Math.round(x / HID_CH), j = Math.round(z / HID_CH); o.K = i + ',' + j; o.x0 = i * HID_CH - HID_CH / 2; o.x1 = o.x0 + HID_CH; o.z0 = j * HID_CH - HID_CH / 2; o.z1 = o.z0 + HID_CH; return o; }
    const q = R[n], nx = Math.max(1, Math.round((q.x1 - q.x0) / 5.4)), nz = Math.max(1, Math.round((q.z1 - q.z0) / 5.4)), sx = (q.x1 - q.x0) / nx, sz = (q.z1 - q.z0) / nz, i = Math.min(nx - 1, Math.floor((x - q.x0) / sx)), j = Math.min(nz - 1, Math.floor((z - q.z0) / sz));
    o.K = 'r' + n + ',' + i + ',' + j; o.x0 = q.x0 + i * sx; o.x1 = o.x0 + sx; o.z0 = q.z0 + j * sz; o.z1 = o.z0 + sz; return o;
  }
  const hidGeoOff = G => G.traverse(o => { if (o.geometry && o.name !== 'wkol' && o.name !== 'wkcast') o.geometry.dispose(); });
  function hidCh(x, z) { // 这个位置属于哪一块（没有东西的块也有，变成东西的人站在那里也照它的精细度）
    const r = hid.r3, q = hidCell2(x, z); return r.ch[q.K] || (r.ch[q.K] = { L: [], v: [], lod: -1, l: 1, ol: false, d: 0, G: new THREE.Group(), x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, no: ++r.nch, vis: true, bx: null });
  }
  function hidChMake(C, l) { const g = hidBake(C.L, l); if (g[1]) g[1].dispose(); g[1] = null; const r = wkMeshes(g, { shadow: false }, C.G); r.tris = g.reduce((a, q) => a + (q ? q.index.count / 3 : 0), 0); r.at = C.L.map(() => null); let a = 0, b = 0; C.L.forEach((p, i) => { const t = hidRaw(p.k, p.v, l).t, n0 = t[0] ? t[0].i.length : 0, n1 = t[1] ? t[1].i.length : 0; r.at[i] = [a, n0, b, n1]; a += n0; b += n1; }); C.v[l] = r; hidRng(r); hidSoftSet(C, l); for (const o of [r.m, r.g, r.o]) if (o) o.visible = false; C.dirty = 1; for (const p of C.L) if (p.off) hidHole(C, r, p, 1); return r; }
  function hidChFill(C) { hidChMake(C, 1); hidChMake(C, 2); C.cast = new THREE.Mesh(hidShell(C.v[2].m.geometry), WKX.toon); C.cast.castShadow = true; C.cast.visible = false; C.cast.name = 'wkcast'; C.G.add(C.cast); C.lod = -1; } // 一块：中、粗两种先做，影子用简单的
  // 透明的（玻璃、灯的光晕）也一样：每一块一份，真的 + 站定的变的一起照位置排，不然叠在一起的地方颜色会差一点点
  const hidSoftSort = L => L.sort((a, b) => a.x - b.x || a.z - b.z || a.y - b.y || a.a - b.a || (a.k < b.k ? -1 : 1));
  function hidSoftSet(C, only) {
    const r = hid.r3, L = C.L.filter(p => !p.off && p !== r.sno); for (const id in r.gh) { const g = r.gh[id]; if (g.rs && g.rc === C) L.push(g.b); } hidSoftSort(L); const ord = 0.0001 * C.no;
    C.v.forEach((v, l) => { if (!v || (only != null && only !== l)) return; if (v.g) { C.G.remove(v.g); v.g.geometry.dispose(); v.g = null; } const q = L.filter(p => hidRaw(p.k, p.v, l).t[1]); if (!q.length) return; const g = hidBake(q, l); if (g[0]) g[0].dispose(); v.g = new THREE.Mesh(g[1], WKX.glass); v.g.renderOrder = 6 + ord; v.g.name = 'wkglass'; v.g.visible = C.l === l; C.G.add(v.g); C.dirty = 1; });
    if (only != null && C.h !== undefined) return; if (C.h) { C.G.remove(C.h); C.h.geometry.dispose(); } C.h = hidHalos(L); if (C.h) { C.h.renderOrder = 20 + ord; C.G.add(C.h); } C.sd = 0;
  }
  function hidStampSet() { // 停着的东西（真的 + 变的）的软影子全部放同一份、照位置排：两个影子叠在一起时，看不出哪个是后来的
    const r = hid.r3, L = hid.M.props.filter(p => !hidFix(p) && !p.off && p !== r.sno); for (const id in r.gh) if (r.gh[id].rs) L.push(r.gh[id].b); L.sort((a, b) => a.x - b.x || a.z - b.z || a.a - b.a || (a.k < b.k ? -1 : 1));
    if (r.st) { r.set.remove(r.st); hidGeoOff(r.st); } r.st = hidStamps(L); if (r.st) r.set.add(r.st); r.sd = 0; for (const C of Object.values(r.ch)) if (C.sd) hidSoftSet(C);
  }
  function hidHole(C, r, p, off) { // 被戳到在抖的那个：先从大块里拿掉，另外画一个会动的
    const q = r.at[p.ci], T = [[r.m, q[0], q[1]]]; T.forEach(([m, a, n], k) => { if (!m || !n) return; const ix = m.geometry.index; if (off) { (p.sv = p.sv || {})[C.v.indexOf(r) + '|' + k] = ix.array.slice(a, a + n); ix.array.fill(ix.array[a], a, a + n); } else { const s = p.sv && p.sv[C.v.indexOf(r) + '|' + k]; if (s) ix.array.set(s, a); } ix.needsUpdate = true; });
  }
  function hidOff(p, off) { if (!!p.off === !!off || p.ci == null) return; const C = hidCh(p.x, p.z); for (const r of C.v) if (r) hidHole(C, r, p, off); p.off = off; hid.r3.sd = C.sd = 1; if (!off) p.sv = null; }
  function hidLod(cam, force) { // 每一块现在画多细（近的细、远的粗；太多三角形就整体放宽）
    const r = hid.r3, p = cam.position, cs = Object.values(r.ch); const D = HID_Q[r.world.q] || HID_Q.medium, max = D.max, top = hid.M.kind === 'house' ? 0.1 : 0.26; // top：最细就到这里（跟以前打的时候一样细），不会因为转头看到的东西少就突然变细又变粗
    for (const C of cs) { C.d = Math.hypot(Math.max(C.x0 - p.x, 0, p.x - C.x1), Math.max(C.z0 - p.z, 0, p.z - C.z1), Math.max(p.y - 2, 0)); }
    const lv = (C, k) => (C.d + 3 < D.d0 * k ? 0 : C.d < D.d1 * k ? 1 : 2), sum = k => cs.reduce((a, C) => { if (!C.vis || !C.L.length) return a; const l = lv(C, k), v = C.v[l]; return a + (v ? v.tris : C.v[1].tris * 2.2) * (C.d < D.ol * k ? 2 : 1); }, 0);
    if (!r.kf && (sum(r.K) > max || r.K > top || (r.K < top && sum(r.K) < max * 0.6))) /* kf：测试比图时锁住 */ r.K = [0.26, 0.18, 0.1, 0.02].find(k => k <= top && sum(k) <= max * 0.92) || 0.02;
    for (const C of cs) { let l = lv(C, r.K); C.want = l; if (C.L.length && !C.v[l]) l = 1; const ol = C.d < D.ol * r.K, key = l * 2 + (ol ? 1 : 0); if (key === C.lod && !force) continue; C.lod = key; C.l = l; C.ol = ol; C.v.forEach((v, i) => { if (!v) return; const on = i === l; if (v.m) v.m.visible = on; if (v.g) v.g.visible = on; if (v.o) v.o.visible = on && ol; }); }
  }
  function hidRoomLod(cam) { const r = hid.r3, p = cam.position, hi = r.world.q === 'high'; for (const C of r.rs) { const b = C.box, d = Math.hypot(Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.z - p.z, 0, p.z - b.max.z)), l = hi && d < (C.lod === 0 ? 3.5 : 3) ? 0 : 1; if (l === C.lod) continue; C.lod = l; C.v.forEach((v, i) => { for (const o of [v.m, v.g]) if (o) o.visible = i === l; }); } } // 自己这间房的墙（窗帘、门框）用中等的，别间用简单的
  function hidMore(ms) { const t0 = performance.now(), W = Object.values(hid.r3.ch).filter(C => C.L.length && C.want === 0 && !C.v[0]).sort((a, b) => a.d - b.d); for (const C of W) { while ((C.pre = C.pre || 0) < C.L.length) { hidRaw(C.L[C.pre].k, C.L[C.pre].v, 0); C.pre++; if (performance.now() - t0 > ms) return; } hidChMake(C, 0); C.lod = -1; if (performance.now() - t0 > ms) return; } } // 最细的慢慢补，不卡
  // 会动的东西（变成东西的人、分身、在抖的）：停下来就照现在的位置重新烤；动的时候只是搬动，偶尔重烤一次（灯光才跟得上）
  function hidGhost(id, p, x, y, z, a, tilt, sy, sx) {
    const r = hid.r3, now = performance.now(); let g = r.gh[id]; if (g && (g.k !== p.k || g.v !== p.v)) { hidGhostOff(id); g = null; }
    if (!g) { g = r.gh[id] = { k: p.k, v: p.v, G: new THREE.Group(), t: 0 }; g.G.matrixAutoUpdate = false; r.scene.add(g.G); }
    g.on = r.fn; const C = hidCh(x, z), still = !tilt && (sy == null || sy === 1) && (sx == null || sx === 1), same = g.x === x && g.y === y && g.z === z && g.a === a; g.sn = same && still ? (g.sn || 0) + 1 : 0; g.x = x; g.y = y; g.z = z; g.a = a; const B = g.b, at = B && B.x === x && B.y === y && B.z === z && B.a === a;
    if (!B || B.l !== C.l || (!at && (g.sn > 0 || now - g.t > 260))) { hidGhostClear(g); g.t = now; const L = [{ k: p.k, v: p.v, x, y, z, a }], q = hidBake(L, C.l), m = wkMeshes(q, { shadow: false }, g.G); g.b = { k: p.k, v: p.v, x, y, z, a, l: C.l, inv: hidMat(x, y, z, a).clone().invert() }; g.m = m; const h = hidHalos(L), s = hidStamps(L); if (h) g.G.add(h); if (s) g.G.add(s); g.s = [s, h, m.g]; if (r.world.q !== 'low') { const c = hidBake(L, 2); if (c[1]) c[1].dispose(); if (c[0]) { g.cg = c[0]; g.c = new THREE.Mesh(c[0], WKX.toon); g.c.castShadow = true; g.c.visible = false; g.c.name = 'wkcast'; } } }
    if (g.m.o) g.m.o.visible = C.ol; const rest = at || (g.b.x === x && g.b.y === y && g.b.z === z && g.b.a === a); if (rest && still) g.G.matrix.identity(); else g.G.matrix.multiplyMatrices(hidMat(x, y, z, a, tilt, sy, sx), g.b.inv); g.G.matrixWorldNeedsUpdate = true;
    { const rs = !!(rest && still && g.sn > 0); if (rs !== !!g.rs || (rs && g.rc !== C)) { if (g.rc) g.rc.sd = 1; g.rs = rs; g.rc = rs ? C : null; C.sd = r.sd = 1; } if (g.s) g.s.forEach((q, i) => { if (q) q.visible = !rs || (i > 0 && !C.L.length); }); } // 整块没有真东西：玻璃和光晕留在自己身上
    if (g.c) { const show = r.world.q === 'high' || (rest && still); if (show !== !!g.c.parent) { if (show) g.G.add(g.c); else g.G.remove(g.c); r.world.reshadow(); } }
  }
  function hidGhostClear(g) { hidGeoOff(g.G); if (g.cg) g.cg.dispose(); g.G.clear(); g.c = g.cg = g.s = null; }
  function hidGhostOff(id) { const r = hid.r3, g = r.gh[id]; if (!g) return; const had = g.c; hidGhostClear(g); r.scene.remove(g.G); delete r.gh[id]; if (g.rs) { r.sd = 1; if (g.rc) g.rc.sd = 1; } if (had) r.world.reshadow(); }
  // ── 看不到的不画（2026-12-25）── 一块 = 一个「单位」：不在镜头里、或者整块被墙挡住，就叫显卡跳过（用 layers，不碰 visible，所以换精细度、画影子都不受影响）
  // 被墙挡住 = 从镜头往前面扫一排线，每条线记住「还看得到的高低范围」：过一面墙，只剩墙顶上面 + 门洞 / 窗里面。门洞算宽一点、看过的多留 0.4 秒，转头走路都不会忽然冒出来
  function hidOcc(M) { // 会挡住视线的墙：[横的?, 位置, 从, 到, 高, [[从, 到, 底, 顶]…]]
    if (M.kind !== 'house') return []; return M.wl.filter(w => !w.rail).map(w => { const a = w.hz ? w.x0 : w.z0, at = w.hz ? w.z0 : w.x0, g = w.gaps.map(q => [a + q[0] - q[1] / 2 - 0.3, a + q[0] + q[1] / 2 + 0.3, -1, 2.2]); for (const q of M.wins) if (Math.abs((w.hz ? q[1] : q[0]) - at) < 0.1) { const c = w.hz ? q[0] : q[1]; if (c > a && c < a + w.L) g.push([c - q[2] / 2 - 0.3, c + q[2] / 2 + 0.3, 0.95, 2.2]); } return { hz: w.hz, at, a, b: a + w.L, h: w.h - 0.03, g }; });
  }
  function hidUnit(box, ms, C, k) { const r = hid.r3, sd = WKX.u.uSunD.value, h = Math.max(0, box.max.y - box.min.y) / Math.max(0.3, sd.y), sb = box.clone(); sb.expandByPoint(r.v.set(box.min.x - sd.x * h, box.min.y, box.min.z - sd.z * h)).expandByPoint(r.v.set(box.max.x - sd.x * h, box.min.y, box.max.z - sd.z * h)); const u = { box, sb, ms, C, on: true, co: true, seen: -99, k: k || 0 }; if (C) C.u = u; r.un.push(u); return u; } // ms = 固定几个 mesh；C = 有几种精细度的一块（C.v）
  const HID_S = new Float32Array(20 * 4), HID_O = new Int16Array(16), HID_T = new Float32Array(16);
  function hidSee(cam) { // 哪几块没被墙完全挡住
    const h = hid, r = h.r3, U = r.un, W = r.oc, q = h.cq || {}, e = cam.matrixWorld.elements, X = e[12], Y = e[13], Z = e[14], fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1, ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * cam.aspect, sp = Math.abs(e[9]), fwd = fl - ty * sp, half = Math.min(Math.PI, (fwd < 0.05 ? Math.PI : Math.atan2(tx, fwd)) + 0.32), N = Math.min(150, Math.ceil(half * 2 / 0.03)), y0 = Math.atan2(fx, fz);
    const cl = q.on || (q.y != null && q.y < 3.5), nx = q.nx || q.nz ? q.nx : q.s || 0, nz = q.nx || q.nz ? q.nz : q.c || 0, c0 = -((q.hx || 0) * nx + (q.hz || 0) * nz), c2 = -((q.px || 0) * (q.s || 0) + (q.pz || 0) * (q.c || 0)), S = HID_S, fn = r.fn; let left = 0; for (const u of U) if (u.seen !== fn) left++;
    for (let i = 0; i <= N && left; i++) {
      const a = y0 - half + half * 2 * i / N, dx = Math.sin(a), dz = Math.cos(a); let n = 0; // 这条线碰到的墙，近的先
      for (let k = 0; k < W.length; k++) { const w = W[k], d = w.hz ? dz : dx; if (Math.abs(d) < 1e-4) continue; const t = (w.at - (w.hz ? Z : X)) / d; if (t < 0.02 || t > 60) continue; const p = w.hz ? X + dx * t : Z + dz * t; if (p < w.a || p > w.b) continue; if (cl) { const px = X + dx * t, pz = Z + dz * t; if (px * nx + pz * nz + c0 < 0.05 && px * q.s + pz * q.c + c2 < 0.05) continue; } let j = n++; while (j > 0 && HID_T[j - 1] > t) { HID_T[j] = HID_T[j - 1]; HID_O[j] = HID_O[j - 1]; j--; } HID_T[j] = t; HID_O[j] = k; if (n > 15) break; }
      let ov = -1e9, lo = 1, hi = 0; S[0] = 0.01; S[1] = ov; S[2] = lo; S[3] = hi; let m = 1; // 每一段：[从多远, 墙顶上面看得到的最低斜度, 门洞里看得到的斜度 从, 到]
      for (let j = 0; j < n; j++) { const t = HID_T[j], w = W[HID_O[j]], p = w.hz ? X + dx * t : Z + dz * t, top = (w.h - Y) / t; let l2 = 1e9, h2 = -1e9; for (let k = 0; k < w.g.length; k++) { const g = w.g[k]; if (p < g[0] || p > g[1]) continue; const s0 = (g[2] - Y) / t, s1 = (g[3] - Y) / t, a0 = Math.max(s0, ov); if (a0 < s1) { l2 = Math.min(l2, a0); h2 = Math.max(h2, s1); } if (hi > lo) { const b0 = Math.max(s0, lo), b1 = Math.min(s1, hi); if (b0 < b1) { l2 = Math.min(l2, b0); h2 = Math.max(h2, b1); } } } if (hi > lo && hi > top) { l2 = Math.min(l2, Math.max(lo, top)); h2 = Math.max(h2, hi); } ov = Math.max(ov, top); if (h2 > l2) { lo = l2; hi = h2; } else { lo = 1; hi = 0; } const o = m++ * 4; S[o] = t; S[o + 1] = ov; S[o + 2] = lo; S[o + 3] = hi; }
      for (let k = 0; k < U.length; k++) {
        const u = U[k]; if (u.seen === fn) continue; const b = u.box, ex = Math.min(u.k, (b.max.x - b.min.x) * 0.4), ez = Math.min(u.k, (b.max.z - b.min.z) * 0.4); let t0 = 0.01, t1 = 1e3; // u.k：墙本身的单位往里缩一点，隔壁间的墙才不会算进来
        if (Math.abs(dx) < 1e-5) { if (X < b.min.x || X > b.max.x) continue; } else { const p = (b.min.x + ex - X) / dx, v = (b.max.x - ex - X) / dx; t0 = Math.max(t0, Math.min(p, v)); t1 = Math.min(t1, Math.max(p, v)); } if (Math.abs(dz) < 1e-5) { if (Z < b.min.z || Z > b.max.z) continue; } else { const p = (b.min.z + ez - Z) / dz, v = (b.max.z - ez - Z) / dz; t0 = Math.max(t0, Math.min(p, v)); t1 = Math.min(t1, Math.max(p, v)); } if (t0 > t1) continue;
        for (let j = 0; j < m; j++) { const A = Math.max(t0, S[j * 4]), B = Math.min(t1, j < m - 1 ? S[j * 4 + 4] : 1e3); if (A > B) continue; const tp = b.max.y - Y, bt = b.min.y - Y, sT = tp > 0 ? tp / A : tp / B, sB = bt > 0 ? bt / B : bt / A; if (sT > S[j * 4 + 1] || (S[j * 4 + 3] > S[j * 4 + 2] && S[j * 4 + 3] > sB && S[j * 4 + 2] < sT)) { u.seen = fn; left--; break; } }
      }
    }
  }
  function hidMask(u) { const m = u.on ? 1 : 0; if (u.ms) for (const o of u.ms) o.layers.mask = m; if (u.C) for (const v of u.C.v) if (v) { if (v.m) v.m.layers.mask = m; if (v.g) v.g.layers.mask = m; if (v.o) v.o.layers.mask = m; } }
  function hidCull(cam) { // 每一格：镜头照不到的不画；墙挡住的每几格算一次
    const r = hid.r3, U = r.un, hi = r.world.q === 'high', q = hid.cq || {}, e = cam.matrixWorld.elements, L = r.ls || (r.ls = { f: -99, x: 0, z: 0, a: 0, on: 0 }), a = Math.atan2(-e[8], -e[10]); let da = Math.abs(a - L.a); if (da > Math.PI) da = 6.28319 - da;
    r.fr.setFromProjectionMatrix(r.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (r.oc.length && (r.fn - L.f > 3 || da > 0.12 || Math.abs(e[12] - L.x) + Math.abs(e[14] - L.z) > 0.3 || L.on !== q.on)) { L.f = r.fn; L.x = e[12]; L.z = e[14]; L.a = a; L.on = q.on; hidSee(cam); }
    for (let i = 0; i < U.length; i++) { const u = U[i], cs = u.C && (u.C.cm || u.C.cast); if (cs && cs.layers) { const co = r.nc || !hi || ((!r.oc.length || r.fn - u.seen < 24) && r.fr.intersectsBox(u.sb)); if (co !== u.co) { u.co = co; cs.layers.mask = co ? 1 : 0; } } /* 高画质影子一直重画：影子掉不进画面的就不画 */ const on = r.nc || ((!r.oc.length || r.fn - u.seen < 24) && r.fr.intersectsBox(u.box)); /* nc：测试用，全部都画 */ if (on !== u.on || (u.C && u.C.dirty)) { u.on = on; if (u.C) { u.C.vis = on; u.C.dirty = 0; } hidMask(u); } if (on && u.C) for (const v of u.C.v) if (v && v.rg && v.m.visible) hidRngSet(v, r.fr.planes, r.nc); }
    if (r.far) { const f = r.far, n = f.n, hv = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect / 0.8) + 0.26; if (hv > f.hv || hv < f.hv - 0.3) hidFarSet(f, hv + 0.08); const k = ((Math.round(a / 6.283185 * n) % n) + n) % n; if (k !== f.k) { f.k = k; f.g.setDrawRange(f.at[k], f.at[k + 1] - f.at[k]); } }
  }
  // 远处的城市 / 山是绕一圈的：只画镜头前面那一段。先分好 16 个方向，每个方向一段连着的三角形（先后次序不变）
  function hidFarSet(f, hv) {
    const n = f.n, ix = f.ix, P = f.g.attributes.position, out = [], A = new Float32Array(ix.length / 3); f.hv = hv; f.k = -1; f.at = [0]; for (let i = 0; i < A.length; i++) { let x = 0, z = 0; for (let k = 0; k < 3; k++) { x += P.getX(ix[i * 3 + k]); z += P.getZ(ix[i * 3 + k]); } A[i] = Math.atan2(x, z); }
    for (let s = 0; s < n; s++) { const c = s / n * 6.283185; for (let i = 0; i < A.length; i++) { let d = Math.abs(A[i] - c); if (d > Math.PI) d = 6.283185 - d; if (d < hv + Math.PI / n) out.push(ix[i * 3], ix[i * 3 + 1], ix[i * 3 + 2]); } f.at.push(out.length); }
    f.g.dispose(); f.g.setIndex(out); // 先还掉再换：只换 setIndex 的话，旧的那份会一直留在显卡里（转一次横直多 0.4 MB，整晚都不还）
  }
  // 平的格子（地上、地板）：顶点颜色跟旁边连成一条直线的那几排拿掉，画出来一样。P = 格子的起点，nx nz = 几排，zi = 1：z 在里面那一圈
  function hidThin(g, b0, nx, nz, zi, tol, out) {
    const c = g.attributes.aC.array, l = g.attributes.aL.array, p = g.attributes.position.array, id = (i, j) => b0 + (zi ? i * nz + j : j * nx + i), pick = (N, M, at, ax) => { const keep = [0]; let a = 0; while (a < N - 1) { let b = a + 1; for (let e = a + 2; e < N; e++) { let ok = true; for (let k = a + 1; k < e && ok; k++) for (let m = 0; m < M && ok; m++) { const A = at(a, m), B = at(e, m), C = at(k, m), t = (p[C * 3 + ax] - p[A * 3 + ax]) / (p[B * 3 + ax] - p[A * 3 + ax]); if (Math.abs(p[C * 3 + 1] - p[A * 3 + 1]) > 1e-4 || Math.abs(p[B * 3 + 1] - p[A * 3 + 1]) > 1e-4) ok = false; for (let q = 0; q < 3 && ok; q++) if (Math.abs(c[C * 4 + q] - c[A * 4 + q] - (c[B * 4 + q] - c[A * 4 + q]) * t) > tol || Math.abs(l[C * 4 + q] - l[A * 4 + q] - (l[B * 4 + q] - l[A * 4 + q]) * t) > tol) ok = false; } if (!ok) break; b = e; } keep.push(b); a = b; } return keep; };
    const X = pick(nx, nz, (a, m) => id(a, m), 0), Z = pick(nz, nx, (a, m) => id(m, a), 2); for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const a = id(X[i], Z[j]), b = id(X[i], Z[j + 1]), d = id(X[i + 1], Z[j + 1]), e = id(X[i + 1], Z[j]); out.push(a, b, d, a, d, e); }
  }
  function hidThinGround(m, tol) { const g = m.geometry, p = g.attributes.position.array, n = p.length / 3; let nx = 1; while (nx < n && p[nx * 3 + 2] === p[2]) nx++; if (n % nx) return; const o = []; hidThin(g, 0, nx, n / nx, 0, tol, o); g.setIndex(o); }
  function hidThinFloors(fl, rooms) { for (const m of fl.children) { if (m.name !== 'wkfl') continue; const g = m.geometry, p = g.attributes.position.array, ix = g.index.array, o = [], N = p.length / 3, nm = g.attributes.normal.array; let b0 = 0, bad = 0; for (const q of rooms) { if (q.fl !== m.userData.fl) continue; let nz = 1; while (b0 + nz < N && p[(b0 + nz) * 3] === p[b0 * 3]) nz++; let nx = 1; while (b0 + nx * nz < N && p[(b0 + nx * nz) * 3 + 2] === p[b0 * 3 + 2] && nm[(b0 + nx * nz) * 4 + 1] === 127) nx++; if (Math.abs(p[b0 * 3] - q.x0) > 0.01 || nx < 2 || nz < 2) { bad = 1; break; } hidThin(g, b0, nx, nz, 1, 1, o); b0 += nx * nz + 16; } if (bad) continue; for (let i = 0; i < ix.length; i += 3) if (nm[ix[i] * 4 + 1] !== 127) o.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(o); } }
  const HID_NBK = new Map(), hidBackOn = () => { for (const [t, i] of HID_NBK) t.i = i; HID_NBK.clear(); }; // 形状是全部游戏共用的：我们的地图搭好就还回去
  function hidNoBack(k, o, D) { for (const l of [1, 2]) { const q = wkRaw(k, o, l), t = q.t[0]; if (!t || HID_NBK.has(t)) continue; HID_NBK.set(t, t.i); const out = []; for (let i = 0; i < t.i.length; i += 3) { let b = 0; for (let e = 0; e < 3; e++) { const v = t.i[i + e]; if (t.n[v * 4 + 2] < -120 && t.p[v * 3 + 2] < D) b++; } if (b < 3) out.push(t.i[i], t.i[i + 1], t.i[i + 2]); } t.i = new Uint32Array(out); } } // 贴着另一面墙的背面、店屋的后面：永远看不到，不要
  // 布景（树、店屋、篱笆）朝外面的那一半：镜头永远在场地里，从哪里看都看不到 → 不要。影子还是用完整的
  function hidTrim(C, bx) {
    const r = hid.r3, X = [bx.min.x, bx.max.x], Y = [bx.min.y, bx.max.y], Z = [bx.min.z, bx.max.z]; let full = null; C.v.forEach((v, l) => {
      if (!v || !v.m) return; const g = v.m.geometry, p = g.attributes.position.array, ix = g.index, a = ix.array, out = new a.constructor(a.length); let n = 0;
      for (let i = 0; i < a.length; i += 3) { const A = a[i] * 3, B = a[i + 1] * 3, D = a[i + 2] * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[D] - p[A], vy = p[D + 1] - p[A + 1], vz = p[D + 2] - p[A + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * (X[nx > 0 ? 1 : 0] - p[A]) + ny * (Y[ny > 0 ? 1 : 0] - p[A + 1]) + nz * (Z[nz > 0 ? 1 : 0] - p[A + 2]) <= 0) continue; out[n++] = a[i]; out[n++] = a[i + 1]; out[n++] = a[i + 2]; }
      if (l === C.v.length - 1 && C.cm) { full = hidShell(g); C.cm.geometry = full; if (C.cast) C.cast[0] = C.cast[1] = full; }
      hidLine(p, out, n); g.setIndex(new THREE.BufferAttribute(out.slice(0, n), 1)); hidRng(v); v.tris = n / 3 + (v.g ? v.g.geometry.index.count / 3 : 0);
    });
  }
  function hidLine(p, ix, n) { // 三角形照长的那一边排好（每 0.7 米一排），镜头只照到一半的时候就只画那一段
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { const x = p[ix[i] * 3], z = p[ix[i] * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const k = x1 - x0 > z1 - z0 ? 0 : 2, m = k ? z0 : x0, N = Math.ceil(Math.max(x1 - x0, z1 - z0) / 0.7) + 1, B = Array.from({ length: N }, () => []);
    for (let i = 0; i < n; i += 3) B[Math.floor(((p[ix[i] * 3 + k] + p[ix[i + 1] * 3 + k] + p[ix[i + 2] * 3 + k]) / 3 - m) / 0.7)].push(ix[i], ix[i + 1], ix[i + 2]); let j = 0; for (const b of B) for (const v of b) ix[j++] = v;
  }
  const HID_RT = 32; // 每 32 个三角形包一个球
  function hidRng(v) { if (!v || !v.m) return; const g = v.m.geometry, p = g.attributes.position.array, a = g.index.array, st = HID_RT * 3, n = Math.ceil(a.length / st), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let j = i * st; j < Math.min(a.length, i * st + st); j++) { const q = a[j] * 3; x0 = Math.min(x0, p[q]); x1 = Math.max(x1, p[q]); y0 = Math.min(y0, p[q + 1]); y1 = Math.max(y1, p[q + 1]); z0 = Math.min(z0, p[q + 2]); z1 = Math.max(z1, p[q + 2]); } b.set([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 0.06], i * 4); } v.rg = { b, n, st, a: 0, z: n }; }
  function hidRngSet(v, P, all) { // 一块里面只画头一个照得到的到最后一个照得到的
    const R = v.rg, b = R.b, see = i => { for (let k = 0; k < 4; k++) { const q = P[k], o = q.normal; if (o.x * b[i * 4] + o.y * b[i * 4 + 1] + o.z * b[i * 4 + 2] + q.constant < -b[i * 4 + 3]) return false; } return true; }; let s = 0, e = R.n; if (!all) { while (s < e && !see(s)) s++; while (e > s && !see(e - 1)) e--; } if (s !== R.a || e !== R.z) { R.a = s; R.z = e; v.m.geometry.setDrawRange(s * R.st, (e - s) * R.st); }
  }
  // 影子用的那份：共用同样的点，但是自己一份「画哪一段」，镜头的裁切才不会切到影子
  function hidShell(g) { const r = hid.r3, f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(g.index); if (!g.boundingSphere) g.computeBoundingSphere(); f.boundingSphere = g.boundingSphere; f.boundingBox = g.boundingBox; r.cg.push(f); return f; }
  function* hidRoomSets(L) { // 房子里不会动的（墙、画、地毯）照房间分组，院子外面一圈照 12 米一格：每组自己决定画不画
    const r = hid.r3, B = {}, sc = r.world.map; for (const it of L) { const q = it.q, nx = q ? Math.max(1, Math.round((q.x1 - q.x0) / 7.5)) : 1, K = q ? q.n + clamp(Math.floor((it[1] - q.x0) / (q.x1 - q.x0) * nx), 0, nx - 1) : 'o' + (Math.abs(it[1]) > 10.9 ? Math.sign(it[1]) : 'z' + Math.round(it[2])) + (Math.abs(it[1]) > 10.9 ? '' : Math.round(it[1] / 9)); (B[K] || (B[K] = [])).push(it); }
    for (const K in B) { const G = yield* hidOwnSet(B[K], { chunk: 0, lods: [1, 2] }, 0.16); for (const C of G.chunks) { if (C.cast) C.cm.geometry = C.cast[1]; r.rs.push(C); } }
  }
  function* hidOwnSet(L, o, k) { const r = hid.r3, G = yield* wkSetG(L, { lamps: 0, seed: 1, ...o }); r.world.map.add(G); r.own.push(G); for (const C of G.chunks) { C.v.forEach(v => { if (v.o) { G.remove(v.o); v.o = null; } }); hidUnit(C.box, null, C, k); } return G; }
  function hid3Map() { wkRun(hid3MapG()); } // 起这一局的场景：一次做完（换局）
  function* hid3MapG() { // 一步一步做（开始、再来一局：hid3Step 一格做一点）
    const h = hid, r = h.r3, T = THREE, M = h.M; if (!r || !M) return; hid3Drop(); const sc = (r.scene = new T.Scene()), hs = M.kind === 'house', kl = M.kind === 'klcc', w = M.x1 - M.x0, d = M.z1 - M.z0; Object.assign(r, { jet: null, ch: {}, gh: {}, raw: {}, K: 1, fn: 0, nch: 0, un: [], own: [], blt: null, rs: [], cg: [], oc: hidOcc(M), ls: null, far: null, fr: new T.Frustum(), bx: new T.Box3(), set: new T.Group() }); sc.add(r.set);
    const inn = q => hs && /^(rug|painting|wallclock)$/.test(q[0]), items = M.props.filter(hidFix).map(p => [p.k, p.x, p.z, p.a, { y: p.y, seed: p.v + 1, ...(p.k === 'stall' ? { v: ['sate', 'teh', 'buah', 'mainan', 'apam', 'nasi'][p.v % 6] } : {}) }]).concat(M.deco.filter(q => !inn(q)).map(q => [q[0], q[1], q[2], q[3], { seed: 1, ...q[4] }])), gd = hs ? { w: 48, d: 44, tufts: 0.3 } : kl ? { w: 36, d: 27, litter: 0, paint: hidKlPaint } : { w: 44, d: 36, paths: [{ pts: [[-20, -0.9], [20, -0.9]], w: 7.4, k: 'road' }] }, bo = { seed: M.seed % 997, beltN: hs ? 0.34 : 0.45, ground: gd, ...(hs ? { floors: M.rooms.map(q => ({ x: q.x, z: q.z, w: q.x1 - q.x0, d: q.z1 - q.z0, k: q.fl })) } : {}) };
    yield* wkPreG(); wkI(); yield; for (let i = 0; i < items.length; i++) { const it = items[i]; if (it[4].seed == null) it[4].seed = 1 + i % 5; if (it[0] === 'shophouse') { hidNoBack('shophouse', it[4], 9); yield; } }
    yield; r.world = yield* wkMapG(sc, r.renderer, hs ? 'house' : kl ? HID_KL_TH : 'market', { ...bo, size: Math.max(w, d), items, belt: hs || kl ? false : undefined }); hidBackOn(); yield; if (kl) { myMat(); yield; hidKlScene(sc, r); yield; }
    if (hs) { const at = q => M.rooms.find(o => q[1] > o.x0 && q[1] <= o.x1 && q[2] > o.z0 && q[2] <= o.z1), W = hidWalls(M); for (let i = 0; i < W.length; i++) { const it = W[i]; it[4].seed = 1 + i % 5; if (it[4].h > 1.5) { hidNoBack('wall', it[4], -(it[4].d || 0.16) / 2 + 0.002); yield; } } yield* hidRoomSets(W.concat(M.deco.filter(inn).map(q => { const it = [q[0], q[1], q[2], q[3], { seed: 1, ...q[4] }]; it.q = at(q); return it; }))); hidBackOn(); yield; r.blt = yield* hidOwnSet(wkBelt('house', bo), { chunk: 11, lods: [2] }, 0); yield; }
    const eg = hs ? 6 : 1.5, eye = new T.Box3(new T.Vector3(M.x0 - eg, 0.5, M.z0 - eg), new T.Vector3(M.x1 + eg, 14, M.z1 + eg)); // 镜头可能在的地方
    { const W = r.world, gr = W.ground.children.find(m => m.name === 'wkgr'); if (gr) hidThinGround(gr, hs ? 1 : 7); yield; if (W.floors) hidThinFloors(W.floors, M.rooms); for (const C of W.set.chunks) { yield; if (C.cast) { C.cast[0] = C.cast[1]; C.cm.geometry = C.cast[1]; } hidTrim(C, eye); hidUnit(C.box, null, C); } for (const G of r.own) for (const C of G.chunks) { yield; hidTrim(C, eye); } for (const m of W.ground.children) if (m.children.length || m.name === 'wktuft') m.traverse(o => { if (o.name !== 'wktuft') return; o.computeBoundingBox(); hidUnit(o.boundingBox, [o]); });
      const sky = W.g.children[0], far = W.g.children.find(m => m.isMesh && m.renderOrder === -998); if (sky && sky.geometry.type === 'SphereGeometry') { sky.geometry.dispose(); sky.geometry = r.sky || (r.sky = new T.SphereGeometry(10, 12, 8)); } if (far) r.far = { g: far.geometry, ix: far.geometry.index.array.slice(), n: 16, hv: 0, k: -1, at: [] }; }
    r.cm = null; r.cw = 1; r.ci = 0; r.renderer.localClippingEnabled = true; const cut = () => { r.cm = null; r.cw = 1; r.ci = 0; r.world.Q = { ...r.world.Q, tri: r.world.Q.tri * 0.4, d0: -1, d1: r.world.q === 'high' ? 3 : -1, ol: 0 }; for (const C of Object.values(r.ch)) C.lod = -1; for (const C of r.rs) C.lod = -1; r.world.ground.traverse(o => { if (o.name === 'wktuft') o.count = Math.min(o.count, Math.ceil(o.instanceMatrix.count * 0.5)); }); for (const id in r.gh) r.gh[id].b && (r.gh[id].b.l = -1); }; r.world.hooks.push(cut); cut(); r.fx = wkFx(sc);
    for (const p of M.props) { p.off = 0; p.sv = null; p.ci = null; if (hidFix(p)) continue; const C = hidCh(p.x, p.z); C.L.push(p); } yield; for (const C of Object.values(r.ch)) { if (!C.L.length) continue; yield; const ax = C.x1 - C.x0 > C.z1 - C.z0 ? 'x' : 'z'; C.L.sort((a, b) => a[ax] - b[ax]); C.L.forEach((p, i) => (p.ci = i)); for (const l of [1, 2]) for (const p of C.L) { hidRaw(p.k, p.v, l); yield; } /* 东西先一样一样做好，下面合起来就很快 */ r.set.add(C.G); hidChFill(C); C.bx = new T.Box3(new T.Vector3(C.x0 - 0.05, 0, C.z0 - 0.05), new T.Vector3(C.x1 + 0.05, 2.5, C.z1 + 0.05)); for (const v of C.v) if (v) for (const o of [v.m, v.g]) if (o) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); C.bx.union(o.geometry.boundingBox); } hidUnit(C.bx, null, C, 0.12); } r.st = r.sno = null; hidStampSet();
    r.world.map.updateMatrixWorld(true); sc.matrixAutoUpdate = r.world.map.matrixWorldAutoUpdate = r.set.matrixWorldAutoUpdate = false; /* 地图和东西不会动（位置都烤进去了）：不用每一格重算几百个 */ if (!r.foam) r.foam = hidFoam(); const G = hidG(); if (G) for (const id of G.ids) { yield; hid3Man(id); } if (h.mk3) yield* wkFirstG(r.renderer, sc, r.cam, r.world.ground, () => hid3Pre(h, r)); else yield* wkGpuG(r.renderer, sc, r.cam, r.world.ground); // 人先全部做好，打的时候才不会卡
  }
  function hid3Pre(h, r) { // 第一格 3D 以前先摆好一次（wkFirstG）：看哪里、换画质都还回去，等下真的画才算
    const G = hidG(), cv = h.canvas, W = cv.clientWidth, H = cv.clientHeight; if (!G || !W || !H) return; const { d2, pit, yaw, cf } = h; wkAuto(r.world, r.renderer, 0); hid3Draw(G, 0, hidPose(G), W, H); Object.assign(h, { d2, pit, yaw, cf }); r.cm = null; r.cw = 1; r.ci = 0;
  }
  function hidWalls(M) { // 房子的墙：每一面照它朝着的那间房贴墙纸；门洞、窗都开好
    const out = [], at = (x, z) => M.rooms.find(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1);
    for (const w of M.wl) {
      if (w.rail) { for (let a = 0; a < w.L - 0.1; a += w.L / Math.ceil(w.L / 5.6)) { const l = w.L / Math.ceil(w.L / 5.6), m = a + l / 2; out.push(['wall', w.hz ? w.x0 + m : w.x0, w.hz ? w.z0 : w.z0 + m, w.hz ? 0 : Math.PI / 2, { len: l, h: 0.92, d: 0.16, v: 'panel', color: 0xfff1dc }]); } continue; }
      const P = (t, s) => (w.hz ? [w.x0 + t, w.z0 + s] : [w.x0 + s, w.z0 + t]), hole = w.gaps.map(g => ({ p: g[0], w: g[1], h: 2.08, y: 0, k: 'arch' })).concat(M.wins.filter(q => (w.hz ? Math.abs(q[1] - w.z0) < 0.1 && q[0] > w.x0 && q[0] < w.x0 + w.L : Math.abs(q[0] - w.x0) < 0.1 && q[1] > w.z0 && q[1] < w.z0 + w.L)).map(q => ({ p: w.hz ? q[0] - w.x0 : q[1] - w.z0, w: q[2], y: 1.05, h: 1.02, k: 'window' })));
      for (const s of [-1, 1]) {
        const cuts = [0, w.L]; for (const q of M.rooms) for (const e of w.hz ? [q.x0, q.x1] : [q.z0, q.z1]) { const t = e - (w.hz ? w.x0 : w.z0); if (t > 0.1 && t < w.L - 0.1 && !hole.some(o => Math.abs(o.p - t) < o.w / 2 + 0.1)) cuts.push(t); } cuts.sort((a, b) => a - b); const cs = []; cuts.forEach((c, i) => { const p = cs[cs.length - 1]; if (p != null && c - p < 0.05) return; if (p != null && c - p > 8) { const n = Math.ceil((c - p) / 7); for (let j = 1; j < n; j++) { let t = p + (c - p) * j / n; for (const o of hole) if (Math.abs(o.p - t) < o.w / 2 + 0.25) t = o.p + (t < o.p ? -1 : 1) * (o.w / 2 + 0.25); if (t - cs[cs.length - 1] > 0.6 && c - t > 0.6) cs.push(t); } } cs.push(c); });
        for (let i = 0; i < cs.length - 1; i++) { const a = cs[i], b = cs[i + 1], m = (a + b) / 2, [cx, cz] = P(m, s * 0.05), q0 = P(m, s * 0.4), rm = at(q0[0], q0[1]), st = (rm && rm.w) || ['plain', 0xffe6c8], ry = w.hz ? (s > 0 ? 0 : Math.PI) : s > 0 ? Math.PI / 2 : -Math.PI / 2, dir = w.hz ? s : -s; const it = ['wall', cx, cz, ry, { len: b - a, h: w.h, d: 0.1, v: st[0], color: st[1], holes: hole.filter(o => o.p > a && o.p < b).map(o => ({ x: dir * (o.p - m), w: o.w, y: o.y, h: o.h, k: o.k, ...(o.k === 'window' && !(rm && rm.w) ? { cur: 0, sill: 0 } : { sill: 0 }) })) }]; it.q = rm; out.push(it); }
      }
    } return out;
  }
  function hid3Fx(k, x, y, z) { const f = hid.r3.fx; if (!f) return; const go = (n, ...a) => { try { if (f[n]) f[n](...a); } catch {} }; if (k === 'poof' || k === 'smoke') go('smoke', x, y, z); else if (k === 'confetti') { go('confetti', x, y, z); go('smoke', x, y, z); } else if (k === 'hit') go('hit', x, y, z); else if (k === 'caught') { go('confetti', x, y, z); go('spark', x, y, z); } else if (k === 'no') go('dust', x, y, z); }
  function hidFoam() { // 抓的人手上的大海绵手指
    const T = THREE, g = new T.Group(), m = wkMat('#ffcf3f'), w = wkMat('#ff7a59'), L = [], add = (geo, mat, x, y, z, sx, sy, sz) => { const o = new T.Object3D(); o.geo = geo; o.position.set(x, y, z); o.scale.set(sx, sy, sz); if (mat === m) L.push(o); else L.w = o; return o; }; const s = new T.SphereGeometry(1, 8, 5), s2 = new T.SphereGeometry(1, 6, 4), c = new T.CapsuleGeometry(0.5, 1, 2, 7);
    add(s, m, 0, 0.02, 0.1, 0.13, 0.15, 0.15); const f = add(c, m, 0, 0.09, 0.33, 0.1, 0.17, 0.1); f.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) add(s2, m, 0, 0.02 - i * 0.055, 0.22, 0.075, 0.04, 0.07); add(s2, m, 0.1, 0.05, 0.13, 0.04, 0.045, 0.08); add(new T.CylinderGeometry(0.11, 0.13, 0.09, 10), w, 0, 0, -0.03, 1, 1, 1).rotation.x = Math.PI / 2;
    const one = (os, mat) => { const p = [], n = [], ix = []; for (const o of os) { o.updateMatrix(); const q = o.geo.clone().applyMatrix4(o.matrix), v0 = p.length / 3; p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); for (const i of q.index.array) ix.push(i + v0); q.dispose(); o.geo.dispose(); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setIndex(ix); g.add(new T.Mesh(G, mat)); }; one(L, m); one([L.w], w); return g; // 每种颜色合成一个：一只手 2 次绘制（以前 8 次）
  }
  function hid3Man(id) { const h = hid, r = h.r3, o = chx3(id, { h: 1.6, ring: true, even: true }), f = r.foam.clone(), b = wkBlob(0.36); r.scene.add(o.g, b); if (o.hr) o.hr.add(f); f.visible = o.g.visible = b.visible = false; return (r.pl[id] = { o, f, b }); }
  const hidClipOn = (r, q) => { // 切掉镜头和人中间的东西；没挡住的时候完全关掉（不多花力气）。r.cw > 0 = 先把「会切的」那一版材质编好（真的被挡住时才不会停一下）：一格只编一种，一次全部编会停很久
    const warm = q && !(q.y < 3.5) && r.cw > 0; if (!q || !(q.y < 3.5 || warm)) return 0; const T = THREE, P = r.cp || (r.cp = [new T.Plane(new T.Vector3(), 0), new T.Plane(new T.Vector3(0, -1, 0), 0), new T.Plane(new T.Vector3(), 0)]), fx = q.nx || q.nz ? q.nx : q.s || 0, fz = q.nx || q.nz ? q.nz : q.c || 0; // 照挡住的那一面墙切：墙这边的东西（包括自己）一点都不会切到
    P[0].normal.set(fx, 0, fz); P[0].constant = -((q.hx || 0) * fx + (q.hz || 0) * fz); P[1].constant = q.y; P[2].normal.set(q.s || 0, 0, q.c || 0); P[2].constant = -((q.px || 0) * (q.s || 0) + (q.pz || 0) * (q.c || 0)); if (!r.cm) { r.cm = new Set(); r.scene.traverse(o => { if (o.isMesh && /^wk(ol|ct|glass)?$/.test(o.name)) for (const m of [].concat(o.material)) r.cm.add(m); }); }
    if (warm) { let i = 0; const k = r.ci++; for (const m of r.cm) if (i++ === k) { m.clippingPlanes = P; m.clipIntersection = true; } if (r.ci >= r.cm.size) r.cw = 0; return 1; }
    for (const m of r.cm) { m.clippingPlanes = P; m.clipIntersection = true; } return 1;
  }, hidClipOff = r => { for (const m of r.cm) { m.clippingPlanes = null; m.clipIntersection = false; } }; // 材质是大家共用的：画完一定还原
  const hidPit = M => (M.kind === 'klcc' ? 0.27 : 0.42); // KLCC 一开场镜头低一点，看得到双塔
  function hid3Cam(G, dt, pose) {
    const h = hid, r = h.r3, cam = r.cam, M = h.M, blind = hidIsSeek(G, me.id) && G.ph === 'hide', port = cam.aspect < 1; let fx0, fy, fz, yaw = h.yaw, pit = h.pit, D = port ? 5.2 : 4.4, hd = 1.35; const now = performance.now() / 1000;
    if (blind || !h.inG || G.ph === 'over') { const t = now * 0.16, R = M.kind === 'house' ? 5 : 7.5; fx0 = Math.cos(t) * R; fz = Math.sin(t) * R * 0.45 + (M.z0 + M.z1) / 2; fy = 0; yaw = -t + Math.PI * 0.9; pit = 1.02; D = port ? 13 : 10; hd = 0; }
    else if (G.ph === 'rev') { const q = pose.rp ? G.hl.id : (G.live || [])[Math.floor(Math.max(0, h.t - 1) / 2.4) % Math.max(1, (G.live || []).length)] || me.id, b = pose.b[q] || h.me, c = pose.rp && G.hl.by && pose.b[G.hl.by]; fx0 = b.x; fz = b.z; fy = b.y; if (c && Math.hypot(c.x - b.x, c.z - b.z) < 6) { fx0 = (b.x + c.x) / 2; fz = (b.z + c.z) / 2; } yaw = 0.6 + h.t * 0.22; pit = 0.5; D = port ? 5.2 : 4.4; hd = 0.7; }
    else { const b = h.me; fx0 = b.x; fz = b.z; fy = b.y; if (b.p >= 0) { const s = hidSize(hidPropOf(b).k); hd = Math.min(1.5, s[1] * 0.6 + 0.55); D *= s[1] < 0.6 ? 0.82 : s[1] > 1.5 ? 1.15 : 1; } }
    const c = h.cf || (h.cf = { x: fx0, y: fy, z: fz, hd, D, yaw, pit }), jump = Math.hypot(c.x - fx0, c.z - fz) > 6, k = jump ? 1 : 1 - Math.exp(-dt * 14), k2 = jump ? 1 : 1 - Math.exp(-dt * 6); c.x += (fx0 - c.x) * k; c.y += (fy - c.y) * k2; c.z += (fz - c.z) * k; c.hd += (hd - c.hd) * k2;
    // 后面有墙 / 高的东西挡住：镜头不动，把人后面那一段切掉（沉下去），地板留着。这样永远看得到自己，也看不到墙另一边
    const y0 = c.y + c.hd, free = blind || !h.inG || G.ph === 'over', q = h.cq || (h.cq = { at: 0, on: 0, hit: 0, y: 3.6 }), nw = performance.now(), b = h.me;
    if (free) { q.on = 0; q.at = 0; } else if (nw - q.at > 80 || jump) {
      q.at = nw; const cp = Math.cos(pit) * (c.D + 0.4), S = Math.sin(yaw), C = Math.cos(yaw), Y = y0 + Math.sin(pit) * (c.D + 0.4), X = c.x - S * cp, Z = c.z - C * cp, near = hidNear(M, c.x, c.z, c.D + 0.9), tall = hidDyn(me.id).filter(k => k.y1 - k.y0 > 1.5); let t = 1;
      for (let i = -1; i < 2 && t === 1; i++) for (const y of [y0, c.y + 0.3]) { const u = hidSeg(M, c.x, y, c.z, X + C * [0, -1, 1][i + 1] * 0.7, Y, Z - S * [0, -1, 1][i + 1] * 0.7, 1.5, tall, near); if (u < t) { t = u; q.nx = hidHit.nx; q.nz = hidHit.nz; const o = b && b.p >= 0 ? 0.04 : 0.17; /* 人的时候连墙上的窗帘一起切；变成东西贴着墙就不能切到自己 */ q.hx = hidHit.x + q.nx * o; q.hz = hidHit.z + q.nz * o; } } if (t < 1) { q.on = 1; q.hit = nw; } else if (nw - q.hit > 350) q.on = 0;
    }
    q.y += ((q.on ? 0.05 : 3.6) - q.y) * (jump ? 1 : 1 - Math.exp(-dt * (q.on ? 16 : 9)));
    if (b && b.p >= 0 && G.ph !== 'rev') { const z = hidSize(hidPropOf(b).k); q.r = Math.hypot(z[0], z[2]) / 2 + 0.1; } else q.r = G.ph === 'rev' ? 1.2 : 0.42; q.s = Math.sin(yaw); q.c = Math.cos(yaw); q.px = c.x + q.s * 1.1; q.pz = c.z + q.c * 1.1; if (!q.nx && !q.nz) { q.hx = c.x - q.s * q.r; q.hz = c.z - q.c * q.r; }
    const cp = Math.cos(pit), dx = -Math.sin(yaw) * cp, dy = Math.sin(pit), dz = -Math.cos(yaw) * cp; c.D += (D - c.D) * k2; const s = h.shake > 0 ? h.shake * 0.12 : 0;
    cam.position.set(c.x + dx * c.D + (Math.random() - 0.5) * s, y0 + dy * c.D + (Math.random() - 0.5) * s, c.z + dz * c.D); const up = 0.12; cam.lookAt(cam.position.x + Math.sin(yaw) * Math.cos(pit - up), cam.position.y - Math.sin(pit - up), cam.position.z + Math.cos(yaw) * Math.cos(pit - up)); h.cam = [cam.position.x, cam.position.y, cam.position.z];
  }
  const hidAnim = (G, id, b, seek) => (G.ph === 'rev' && !b.rp ? ((G.live || []).includes(id) || (seek && !(G.live || []).length) ? 'cheer' : (G.got || {})[id] ? 'cry' : 'shrug') : b.act === 'poke' ? 'punch' : b.act === 'got' ? 'hit' : b.stun > 0 ? 'hit' : b.air ? (b.vy > 0 ? 'jump' : 'fall') : b.mv > 3.6 ? 'run' : b.mv > 0.35 ? 'walk' : 'idle');
  function hid3Draw(G, dt, pose, W, H) {
    const h = hid, r = h.r3, cam = r.cam, M = h.M, now = performance.now() / 1000; if (r.W !== W || r.Hh !== H) { r.W = W; r.Hh = H; r.renderer.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 62 : 52; cam.updateProjectionMatrix(); }
    const blind = hidIsSeek(G, me.id) && G.ph === 'hide' && h.inG; if (h.d2) { h.d2 = 0; h.pit = hidPit(M); h.yaw = Math.atan2(-h.me.x, -h.me.z) || 0; h.cf = null; } /* 3D 还没载好时先看 2D：换过来镜头要摆回正常 */ hid3Cam(G, dt, pose);
    if (r.jet) { const e = r.jet.matrixWorld.elements; e[5] = 1 + 0.16 * Math.sin(now * 2.1) + 0.08 * Math.sin(now * 5.3); } r.fn++; cam.updateMatrixWorld(); hidCull(cam); if (r.fn % 6 === 1) { hidLod(cam); hidRoomLod(cam); hidMore(4); } const dyn = (id, p, x, y, z, a, tl, sy, sx) => hidGhost(id, p, x, y, z, a, tl, sy, sx);
    for (const i of h.wobEnd) hidOff(M.props[i], 0); h.wobEnd = []; for (const i in h.wob) { const p = M.props[i], t = h.wob[i], e = Math.max(0, 1 - t / 0.6); if (p.ci == null) continue; hidOff(p, 1); dyn('w' + i, p, p.x, p.y, p.z, p.a, Math.sin(t * 42) * 0.13 * e, 1 + Math.sin(t * 30) * 0.06 * e, 1); }
    const men = G.ids.filter(id => pose.b[id] && pose.b[id].p < 0).length;
    for (const id of G.ids) {
      const b = pose.b[id]; if (!b) continue; const seek = b.rp ? (G.sk[G.rn] || []).includes(id) || ((G.got || {})[id] && G.got[id].t < pose.rp) : hidIsSeek(G, id), hd = !seek && blind; let m = r.pl[id];
      if (b.p >= 0) { if (m) m.o.g.visible = m.b.visible = m.o.g.matrixWorldAutoUpdate = false; /* 看不到的人骨头也不用算 */ if (hd) continue; const mv = b.mv > 0.95 ? 1 : 0, hop = mv ? Math.abs(Math.sin(b.walk * 3.4)) : 0, w = b.act === 'taunt' ? Math.sin(b.actT * 46) * 0.09 : b.act === 'hurt' ? Math.sin(b.actT * 60) * 0.16 : 0, q = b.sq > 0 ? Math.sin(b.sq * Math.PI * 2) * 0.16 * b.sq : 0; dyn(id, M.props[b.p], b.x, b.y + hop * 0.13, b.z, b.a, w + (mv ? Math.sin(b.walk * 3.4) * 0.07 : 0), 1 + q, 1 - q * 0.6); continue; }
      if (!m) m = hid3Man(id); const o = m.o; o.g.visible = !hd && Math.hypot(b.x - cam.position.x, b.y + 1 - cam.position.y, b.z - cam.position.z) > (id === me.id ? 0.95 : Math.min(2.2, h.cf.D * 0.45)); o.g.matrixWorldAutoUpdate = o.g.visible; m.b.visible = !hd && r.world.blob; if (hd) continue; m.b.position.set(b.x, (b.air ? 0 : b.y) + 0.024, b.z); const dc = Math.hypot(b.x - cam.position.x, b.z - cam.position.z), lo = r.world.q === 'low' || men > 4 || dc > 7.5 ? 1 : 0; if (m.lo !== lo) { m.lo = lo; o.lod(lo); } o.g.position.set(b.x, b.y, b.z); o.g.rotation.y = b.a; m.f.visible = seek; const an = hidAnim(G, id, b, seek); o.set(an, an === 'run' || an === 'walk' ? { speed: b.mv } : an === 'punch' ? { speed: 1.5 } : undefined); const md = b.act === 'got' || b.stun > 0 ? 'ko' : seek ? (b.act === 'poke' ? 'angry' : 'focus') : G.ph === 'seek' ? 'scared' : 'happy'; if (m.md !== md) { m.md = md; o.face(md, 0); } o.tick(dt);
    }
    if (!blind) for (const d of pose.d) dyn('d' + d.x.toFixed(2) + ',' + d.z.toFixed(2), M.props[d.p], d.x, d.y, d.z, d.a, 0, 1, 1); for (const id in r.gh) if (r.gh[id].on !== r.fn) hidGhostOff(id); if (r.sd) hidStampSet();
    r.world.focus(h.cf.x, h.cf.z); r.world.tick(dt, cam); r.fx.tick(dt); if (r.world.q === 'high' && r.world.sun) { const sh = r.world.sun.shadow; sh.autoUpdate = false; if (r.fn & 1) sh.needsUpdate = true; } /* 影子隔一格算一次就够 */ const cl = hidClipOn(r, h.cq); try { r.renderer.render(r.scene, cam); } finally { if (cl) hidClipOff(r); } const v = r.v;
    return (x, y, z) => { v.set(x, y, z); const d = v.distanceTo(cam.position); v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z, k: 90 / d }; };
  }

  // ───── 样式（只在这个文件，用 JS 放进去）─────
  (() => { const s = document.createElement('style'); s.textContent = `
#hidCv{overflow:hidden;background:#1d1836;user-select:none;-webkit-user-select:none;touch-action:none;--dg:0;--sk:#ff7a59;--hd:#ffcf5a}
#hidCv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#hidCv canvas.hid2d{z-index:2;pointer-events:none}#hidCv canvas.hid3d{z-index:1}
#hidCv::after{content:'';position:absolute;inset:0;z-index:3;pointer-events:none;opacity:var(--dg);background:radial-gradient(ellipse at 50% 48%,transparent 46%,rgba(214,52,92,.62) 108%);transition:opacity .15s}
#hidCv.rev::before,#hidCv.blind::before{content:'';position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(rgba(20,12,34,.88) 0 7%,transparent 7% 93%,rgba(20,12,34,.88) 93%)}
.hid-hud{position:absolute;inset:0;z-index:4;pointer-events:none;font-variant-numeric:tabular-nums;color:#fff8ea}
.hid-top{position:absolute;left:calc(8px + env(safe-area-inset-left));right:calc(8px + env(safe-area-inset-right));top:calc(8px + env(safe-area-inset-top));display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:6px}
.hid-me,.hid-mid,.hid-sc{background:rgba(36,24,58,.8);border-radius:14px;padding:6px 10px;line-height:1.15;box-shadow:0 3px 0 rgba(20,12,34,.55)}
.hid-me{justify-self:start;min-width:88px}.hid-me b{font-size:15px;white-space:nowrap}
.hid-me>div{display:flex;align-items:center;flex-wrap:wrap;gap:3px;margin-top:4px;max-width:112px}.hid-me em{flex-basis:100%;font-style:normal;font-size:10.5px;opacity:.82;white-space:nowrap}
.hid-me i{width:15px;height:15px;opacity:.26}
.hid-me i.on{opacity:1}
.hid-me i.h{background:var(--sk);-webkit-mask:var(--ht) center/contain no-repeat;mask:var(--ht) center/contain no-repeat;--ht:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7-10 13z'/%3E%3C/svg%3E")}
.hid-me i.f{width:9px;height:17px;border-radius:5px 5px 3px 3px;background:var(--hd)}
.hid-mid{text-align:center;min-width:92px}.hid-mid b{display:block;font:900 25px/1.05 var(--fd)}.hid-mid span{font-size:11px;white-space:nowrap}
.hid-mid.hot{background:#b72f52;animation:hidHot .5s ease-in-out infinite alternate}
.hid-sc{justify-self:end;text-align:right}.hid-sc b{font:900 20px/1 var(--fd);color:var(--hd);margin-right:3px}.hid-sc small{font-size:10.5px;opacity:.85}.hid-sc small:first-child{display:block;margin-bottom:2px;white-space:nowrap}
.hid-who{position:absolute;left:50%;transform:translateX(-50%);top:calc(78px + env(safe-area-inset-top));display:flex;justify-content:center;gap:4px}
.hid-who span{position:relative;border-radius:50%;line-height:0;box-shadow:0 0 0 2px rgba(255,255,255,.25)}.hid-who span.me{box-shadow:0 0 0 2px var(--hd)}.hid-who span.s,.hid-who span.g{opacity:.62}
.hid-who i{position:absolute;right:-4px;bottom:-4px;font:800 10px/1 sans-serif;font-style:normal;text-shadow:0 1px 2px #000}
.hid-msg{position:absolute;left:50%;top:calc(153px + env(safe-area-inset-top));transform:translateX(-50%);width:min(330px,90%);display:flex;flex-direction:column;align-items:center;gap:4px}
.hid-msg div{max-width:100%;box-sizing:border-box;padding:6px 13px;border-radius:12px;background:rgba(36,24,58,.88);font-size:13px;line-height:1.35;font-weight:700;text-align:center;animation:hidIn .2s ease-out both}
.hid-msg div.ok{background:#25734f}.hid-msg div.bad{background:#a92e4d}
.hid-feed{position:absolute;left:calc(8px + env(safe-area-inset-left));top:calc(224px + env(safe-area-inset-top));display:flex;flex-direction:column;align-items:flex-start;gap:3px;font-size:11.5px}.hid-feed div{padding:3px 9px;border-radius:9px;background:rgba(36,24,58,.7);max-width:210px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hid-big{position:absolute;left:50%;top:36%;transform:translate(-50%,-50%);width:min(320px,82%);text-align:center;display:none;text-shadow:0 2px 0 #2a1b3d,0 0 14px rgba(42,27,61,.9)}.hid-big.on{display:block}
.hid-big h4{margin:0;font:900 74px/1 var(--fd);color:var(--hd)}.hid-big h5{margin:0;font:900 30px/1.15 var(--fd);color:var(--hd)}.hid-big h5.bad{color:#ff9a86}.hid-big p{margin:6px 0 0;font-size:14px;line-height:1.45;font-weight:700}
.hid-cap{position:absolute;left:0;right:0;bottom:calc(10% + env(safe-area-inset-bottom));text-align:center;text-shadow:0 2px 0 #2a1b3d,0 0 10px #2a1b3d}.hid-cap b{display:block;font:900 19px/1.3 var(--fd);color:var(--hd)}.hid-cap span{font-size:15px;font-weight:800}
.hid-card{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);width:min(340px,90%);max-height:78%;overflow:hidden;box-sizing:border-box;padding:14px 16px;border-radius:20px;background:#fff6e4;color:#3a2850;display:none;box-shadow:0 6px 0 rgba(42,27,61,.75)}.hid-card.on{display:block;animation:hidUp .28s cubic-bezier(.2,.9,.3,1.2) both}
.hid-card h3{margin:0 0 8px;font:900 18px/1.25 var(--fd);text-align:center}.hid-rows>div{display:flex;align-items:center;gap:8px;padding:3px 7px;border-radius:9px;font-size:13.5px}.hid-rows>div.me{background:#ffe0a0}.hid-rows .nm{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.hid-rows i{font-style:normal;font-size:12px}.hid-rows b{min-width:42px;text-align:right}
.hid-card p{margin:7px 0 0;font-size:12.5px;line-height:1.4}.hid-nx{margin-top:9px;padding-top:8px;border-top:2px dashed #dcc9a8;text-align:center;font-size:13.5px}.hid-nx b{color:#c23a5c}
.hid-look{position:absolute;inset:0;z-index:4;touch-action:none}
.hid-pad{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;justify-content:space-between;align-items:flex-end;padding:0 calc(12px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));pointer-events:none}
#hidCv.nopad :is(.hid-pad,.hid-jz){display:none}
.hid-jz{position:absolute;left:0;bottom:0;width:48%;height:46%;z-index:4;touch-action:none}
.hid-tip{position:absolute;left:50%;top:calc(112px + env(safe-area-inset-top));transform:translateX(-50%);display:none;padding:8px 16px;border-radius:999px;background:rgba(13,23,56,.82);font-size:15px;font-weight:800;line-height:1.2;white-space:nowrap}.hid-tip.on{display:block}.hid-tip.go{background:#c4376a}.hid-tip.h0{background:rgba(38,86,150,.9)}.hid-tip.h1{background:#b8690f}.hid-tip.h2{background:#c8321f}
.hid-joy{pointer-events:auto;position:relative;width:128px;height:128px;border-radius:50%;background:rgba(36,24,58,.38);box-shadow:inset 0 0 0 3px rgba(255,248,234,.32);touch-action:none}
.hid-joy b{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:#fff3d9;box-shadow:0 4px 0 #c7a878;pointer-events:none}.hid-joy:not(.on) b{transition:transform .12s ease-out}
.hid-btns{position:relative;width:192px;height:196px}
.hid-b{pointer-events:auto;position:absolute;width:62px;height:62px;padding:0;border:0;border-radius:50%;background:#4a3470;box-shadow:0 4px 0 #271a40;color:#fff8ea;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:inherit;line-height:1;overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent}
.hid-b span{font-size:23px;position:relative;z-index:1}.hid-b small{font-size:11px;font-weight:800;position:relative;z-index:1;white-space:nowrap}
.hid-b::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(20,12,34,.6) calc(var(--cd,0)*1turn),transparent 0)}
.hid-b.on{transform:translateY(3px);box-shadow:0 1px 0 #271a40}.hid-b.no{opacity:.5}
.hid-b.mn{right:0;bottom:0;width:98px;height:98px;background:#d6527c;box-shadow:0 5px 0 #83274a}.hid-b.mn span{font-size:36px}.hid-b.mn small{font-size:12px}
.hid-b.mn.go{animation:hidGo .7s ease-in-out infinite alternate}#hidCv.seek .hid-b.mn{background:#e07a2c;box-shadow:0 5px 0 #8a4312}
.hid-b.jp{right:106px;bottom:4px}.hid-b.s2{right:86px;bottom:84px}.hid-b.s1{right:12px;bottom:114px}
.hid-b.s2.go{background:#2b8a5e;animation:hidGo .4s ease-in-out infinite alternate}
#hidCv:not(.dis) .hid-b.s2,#hidCv:not(.sw) .hid-b.s1{display:none}
#hidCv.seek::after{background:radial-gradient(ellipse at 50% 48%,transparent 52%,rgba(255,112,36,.6) 112%)}
.hid-fx{display:flex;flex-direction:column;gap:6px;margin-top:10px}.hid-fx>div{display:flex;gap:10px;align-items:center;padding:8px 11px;border-radius:13px;background:rgba(255,255,255,.07);text-align:left}.hid-fx>div>span{font-size:22px}.hid-fx p{margin:0;font-size:13px;line-height:1.4}.hid-fx small{display:block;color:var(--gold2);font-weight:800}
@keyframes hidHot{to{background:#e0476c}}@keyframes hidGo{to{transform:scale(1.06)}}@keyframes hidIn{from{opacity:0;transform:translateY(-6px)}}@keyframes hidUp{from{opacity:0;transform:translate(-50%,-38%)}}
@media (orientation:landscape) and (max-height:560px){.hid-msg{top:calc(108px + env(safe-area-inset-top))}.hid-feed{top:calc(84px + env(safe-area-inset-top))}.hid-feed div{max-width:158px}.hid-big{top:44%}.hid-big h4{font-size:52px}.hid-big h5{font-size:25px}.hid-card{top:50%;width:min(480px,72%);max-height:92%;padding:9px 16px}.hid-card h3{margin-bottom:4px;font-size:16px}.hid-rows{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.hid-card p{margin-top:4px}.hid-nx{margin-top:6px;padding-top:5px}.hid-joy{width:112px;height:112px}.hid-jz{width:44%;height:62%}.hid-tip{top:auto;bottom:calc(14px + env(safe-area-inset-bottom));font-size:14px;padding:7px 14px}.hid-pad{padding-bottom:calc(10px + env(safe-area-inset-bottom))}.hid-cap{bottom:calc(8% + env(safe-area-inset-bottom))}}
@media (prefers-reduced-motion:reduce){#hidCv *{animation-duration:.01s!important;animation-iteration-count:1!important}}
`; document.head.appendChild(s); })();

  // ───── 开始 / 结束 / 登记 ─────
  function hidStop() { const h = hid; if (!h) return; cancelAnimationFrame(h.raf); window.removeEventListener('keydown', h.kd); window.removeEventListener('keyup', h.ku); window.removeEventListener('pointerup', h.pu); window.removeEventListener('pointercancel', h.pu); document.removeEventListener('visibilitychange', h.vc); if (h.mk3) { h.r3 = h.mk3.r; h.mk3 = null; hidBackOn(); } if (h.r3) hid3Quit(h); hid = null; }
  function hidMain() { const G = hidG(), h = hid; if (!G || !h || !h.inG || G.ph === 'rev' || G.ph === 'over') return; const b = h.me; if (hidIsSeek(G, me.id)) { if (G.ph === 'seek') hidPoke(G, b, h.tg); } else if (b.p < 0) hidSwap(); else if (G.ph === 'hide') hidMsg('等他们睁眼才可以出声拿分', ''); else if (b.tcd <= 0) hidTaunt(G, b, 0); }
  function hidSwap() { const G = hidG(), h = hid; if (!h.tg || h.tg.i < 0) { hidMsg('走近一点，对着想变的东西', ''); sfx.tap(); return; } if (hidCopy(G, h.me, h.tg.i)) { const K = HID_P[h.M.props[h.tg.i].k]; hidMsg(`✨ 变成${K.n}！站着别动`, 'ok'); fx.vib(30); h.tg = null; } }
  const hidS1 = () => { const G = hidG(), h = hid; if (G && h && h.inG && !hidIsSeek(G, me.id) && h.me.p >= 0) hidSwap(); };
  const hidS2 = () => { const G = hidG(), h = hid; if (G && h && h.inG && !hidIsSeek(G, me.id)) hidTrick(G, h.me); };
  function hidSetup(V) {
    const g = V.g, key = V.gid + ':' + g.seed; if (hid && hid.key === key) return hid; hidStop();
    const h = hid = { key, canvas: document.createElement('canvas'), M: null, rn: -1, pk: null, t: 0, ht: 0, b: {}, me: null, got: {}, hurt: {}, inv: {}, sc: {}, stat: {}, dec: [], wob: {}, wobEnd: [], says: {}, msgs: [], feed: [], pops: [], heard: [], rec: [], yaw: 0, pit: 0.42, cam: [0, 3, 0], keys: {}, joy: null, jq: 0, lookAt: 0, last: performance.now(), hud: 0, snap: 0, bsent: 0, shake: 0, pn: 0, mapN: 0, inG: g.ids.includes(me.id), live: 0, dt: 0, q: 2 };
    h.canvas.className = 'hid2d'; const MV = { w: 1, a: 1, s: 1, d: 1, r: 1 };
    h.kd = e => { const k = (e.key || '').toLowerCase(); if (/^(input|textarea)$/i.test((e.target || {}).tagName || '')) return; if (MV[k]) h.keys[k] = 1; if (e.repeat) return; if (k === ' ') { e.preventDefault(); h.jq = 1; } if (k === 'e' || k === 'enter') hidMain(); if (k === 'q') hidS1(); if (k === 'f') hidS2(); }; h.ku = e => { delete h.keys[(e.key || '').toLowerCase()]; };
    h.pu = e => { if (!hid) return; if (h.jp === e.pointerId) { h.jp = null; h.joy = null; const j = $('#hidJoy'), k = $('#hidKnob'); if (j) j.classList.remove('on'); if (k) k.style.transform = ''; if (j) j.style.transform = ''; } if (h.lp === e.pointerId) h.lp = null; };
    window.addEventListener('keydown', h.kd); window.addEventListener('keyup', h.ku); window.addEventListener('pointerup', h.pu); window.addEventListener('pointercancel', h.pu); h.vc = () => { if (document.hidden) h.hidAt = h.hidAt || Date.now(); }; document.addEventListener('visibilitychange', h.vc); // 有的手机锁屏时 performance.now 也停：自己记几点
    const loop = () => { if (!hid || hid.key !== key) return; const n = performance.now(), cov = hidCover(); if (cov < 0 || n - (hid.tk || 0) < cov) { if (cov > 20) hidNxStep(); hid.raf = requestAnimationFrame(loop); return; } hid.tk = n; hid.slow = cov > 20; if (cov > 20 && n - (hid.nxAt || 0) > 45) hidNxStep(); /* 画一格就超过 50 毫秒的手机没有空格子：画之前做一点 */ try { hidFrame(); } catch (e) { if (!hid || !hid.err) console.error(e); if (hid) hid.err = 1; } if (hid && hid.key === key) hid.raf = requestAnimationFrame(loop); }; h.raf = requestAnimationFrame(loop);
    if (!window.__hidNo3d) cmLoad3().then(ok => { if (hid && hid.key === key) { if (ok) { if (!hid.M && hidG()) hidEnter(hidG()); hid3Init(); } else hid.no3d = 1; } }); else h.no3d = 1; return h;
  }
  const HID_MAPS = { mix: '轮流换', house: '🏠 家里', market: '🏮 夜市', klcc: '🏙️ 吉隆坡 KLCC' }, HID_MK = ['house', 'market', 'klcc'];
  GAMES.hide = {
    icon: '🪑', name: '躲猫猫', sub: '变成椅子、电饭锅、三角锥，混在真的里面不要被戳到', tags: ['动作', '派对'], color: '#d6527c', min: 1, max: 10, chips: false, full: true, fresh: 3,
    how: '🙈 躲的人：走到椅子、箱子旁边按 🪄 变成它，然后站着别动。📢 出声可以拿分，抓的人越近分越多。被戳一下还能跑，戳两下就被抓。💨 分身 = 原地留一个假的，自己跑掉。🔎 抓的人：画面会说冷、热、很烫，越烫就越近；觉得哪个怪就按 👉 戳，也可以听声音找。被抓到就变成抓的人，一起找。每局换人抓，最后看总分。',
    defaults: { map: 'mix', n: 3, T: 90, fill: 6, diff: 1 },
    settings(V) {
      const o = gopt(V, 'hide'), seg = (k, L, v) => `<div class="seg">${L.map(([a, t]) => `<button class="${String(v) === String(a) ? 'on' : ''}" data-opt="hide:${k}:${a}">${t}</button>`).join('')}</div>`;
      return `<label>地图</label>${seg('map', Object.entries(HID_MAPS), HID_MAPS[o.map] ? o.map : 'mix')}<label>打几局（每局换人抓）</label>${seg('n', [[2, '2 局'], [3, '3 局'], [5, '5 局']], +o.n)}<label>一局抓多久</label>${seg('T', [[60, '1 分钟'], [90, '90 秒'], [120, '2 分钟']], +o.T)}<label>电脑补到几个人</label>${seg('fill', [[1, '不补'], [4, '4'], [6, '6'], [8, '8']], +o.fill)}<label>电脑多厉害</label>${seg('diff', [[0, '😌 迷糊'], [1, '😤 普通'], [2, '🦅 眼尖']], +o.diff)}<p class="hint">一个人也能玩，电脑会躲也会抓，不用网络。</p>`;
    },
    start(st, ids) {
      ids = ids.slice(0, 10); const o = gopt(st, 'hide'), fill = [1, 4, 6, 8].includes(+o.fill) ? +o.fill : 6, n = [2, 3, 5].includes(+o.n) ? +o.n : 3; let k = 0; const used = new Set(st.players.map(p => p.name)), bot = () => { const id = 'bot' + Math.random().toString(36).slice(2, 9); do k++; while (used.has('电脑 ' + k)); used.add('电脑 ' + k); st.players.push({ id, name: '电脑 ' + k, chips: st.startChips || 100, bot: true }); return id; };
      while (ids.length < Math.max(2, fill) && ids.length < 10) ids.push(bot()); const seed = Math.floor(Math.random() * 1e9), m0 = HID_MK.includes(o.map) ? o.map : null, f = Math.floor(Math.random() * HID_MK.length), maps = Array.from({ length: n }, (_, i) => m0 || HID_MK[(i + f) % HID_MK.length]);
      return { ids, seed, n, T: [60, 90, 120, 150].includes(+o.T) ? +o.T : 90, diff: [0, 1, 2].includes(+o.diff) ? +o.diff : 1, maps, sk: hidRoles(ids, n), rn: 0, ph: 'hide', got: {}, sc: Object.fromEntries(ids.map(id => [id, 0])), rs: {}, live: [], hl: null, facts: [], all: [], rank: [], t0: Date.now() };
    },
    view: st => st.g, stop: hidStop,
    onMsg(m) {
      const h = hid, G = hidG(); if (!h || !G || !h.M || G.ph === 'over') return; const host = role === 'host';
      if (m.t === 'hidm') { if (m.rn !== G.rn || h.rn !== G.rn || m.id === me.id || !G.ids.includes(m.id) || !Array.isArray(m.b)) return; const b = h.b[m.id]; if (b) { const P = h.M.props[m.b[4]]; hidNet(b, +m.b[0] || 0, +m.b[1] || 0, +m.b[2] || 0, +m.b[3] || 0, P && !hidIsSeek(G, m.id) ? m.b[4] : -1, m.b[5] | 0); } }
      else if (m.t === 'hidb') { if (host || m.rn !== G.rn || h.rn !== G.rn) return; for (const r of m.b || []) { const id = G.ids[r[0]], b = h.b[id]; if (!b || id === me.id) continue; hidNet(b, r[1], r[2], r[3], r[4], h.M.props[r[5]] && !hidIsSeek(G, id) ? r[5] : -1, r[6] | 0); } }
      else if (m.t === 'hids') { if (host || m.rn !== G.rn || m.ph !== G.ph || h.pk !== G.rn + G.ph) return; h.snapAt = performance.now(); const d = m.e - h.t; if (Math.abs(d) > 2.5) { h.t = m.e; h.off = 0; } else h.off = Math.abs(d) > 0.12 ? d : 0; (m.v || []).forEach((v, i) => { const id = G.ids[i]; h.hurt[id] = v[0]; h.sc[id] = v[1]; if (v[2] && G.ph === 'seek' && !h.got[id]) hidOnHit(G, { id, by: ((G.got || {})[id] || {}).by || '', hp: 0, h: v[0] }); }); if (G.ph === 'seek' && Array.isArray(m.d)) hidDecSync(G, m.d); } // 断网时漏掉「抓到了」：在这里补，自己被抓一样要讲
      else if (m.t === 'hidp') { if (m.by !== me.id && h.b[m.by] && G.ph === 'seek') hidOnPoke(G, m); }
      else if (m.t === 'hidh') { if (!host && h.b[m.id]) hidOnHit(G, m); }
      else if (m.t === 'hidt') { if (m.id !== me.id && G.ph === 'seek') hidOnTaunt(G, m); }
      else if (m.t === 'hidd') { if (m.id !== me.id && G.ph === 'seek') hidOnTrick(G, m); }
    },
    render(V) {
      const g = V.g, inG = g.ids.includes(V.you), done = g.ph === 'over';
      const end = done ? `<div class="endcard hid-end"><h3>${g.rank[0] === V.you ? '🎉 你是第一名！' : `🏆 ${esc(pname(g.rank[0]))} 赢了`}</h3><p class="sub">打了 ${g.n} 局 · 总分</p>${g.rank.map((id, i) => `<div class="erow ${id === V.you ? 'me' : ''}" style="--i:${i}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span>${avatar(id, 'sm')}<span>${esc(pname(id))}</span><b>${g.sc[id] || 0} 分</b></div>`).join('')}<div class="hid-fx">${(g.facts || []).map(f => `<div><span>${f[0]}</span><p><small>${f[1]}</small><b>${esc(pname(f[2]))}</b> ${esc(f[3])}</p></div>`).join('')}</div><div style="flex:1"></div>${role === 'host' ? '<button class="btn gold big" id="hidAgain">再来一局</button><button class="btn" id="hidLobby">回大厅</button>' : '<div class="wait">等房主</div>'}</div>` : '';
      const pad = inG && !done ? '<div class="hid-look" id="hidLook"></div><div class="hid-jz" id="hidJz"></div><div class="hid-pad" id="hidPad"><div class="hid-joy" id="hidJoy"><b id="hidKnob"></b></div><div class="hid-btns"><button class="hid-b jp" id="hidJump"><span>⬆️</span><small>跳</small></button><button class="hid-b s2" id="hidS2"></button><button class="hid-b s1" id="hidS1"></button><button class="hid-b mn" id="hidMain"></button></div></div>' : '';
      const hud = done ? '' : `<div class="hid-hud"><div class="hid-top">${inG ? '<div class="hid-me" id="hidMe"><b id="hidRole"></b><div id="hidBar"></div></div>' : '<div></div>'}<div class="hid-mid" id="hidMid"><b id="hidTime"></b><span id="hidSub"></span></div>${inG ? '<div class="hid-sc" id="hidSc"><small id="hidRn"></small><b id="hidPts">0</b><small>分</small></div>' : '<div></div>'}</div><div class="hid-who" id="hidWho"></div><div class="hid-msg" id="hidMsg"></div><div class="hid-feed" id="hidFeed"></div><div class="hid-big" id="hidBig"></div>${inG ? '<div class="hid-tip" id="hidTip"></div>' : ''}<div class="hid-cap" id="hidCap"></div><div class="hid-card" id="hidCard"></div></div>`;
      return {
        html: `<div class="cv nopad" id="hidCv">${pad}${hud}${end}</div>`,
        bind() {
          const s = hidSetup(V), cv = $('#hidCv'); if (cv) { cv.insertBefore(s.canvas, cv.firstChild); if (s.r3) cv.insertBefore(s.r3.renderer.domElement, cv.firstChild); } s.md = s.fd = 1; s.hud = 0; on('hidAgain', lobby.start); on('hidLobby', lobby.toLobby);
          const j = $('#hidJoy'); if (j) { const z = $('#hidJz'), mv = e => { const b = j.getBoundingClientRect(), R = b.width * 0.34, dx = e.clientX - b.left - b.width / 2, dy = e.clientY - b.top - b.height / 2, d = Math.hypot(dx, dy), k = Math.min(1, R / (d || 1)); $('#hidKnob').style.transform = `translate(${dx * k}px,${dy * k}px)`; s.joy = d > 5 ? { x: dx / d * Math.min(1, d / R), y: dy / d * Math.min(1, d / R) } : { x: 0, y: 0 }; }; const dn = (e, o) => { e.preventDefault(); if (s.jp != null) return; try { o.setPointerCapture(e.pointerId); } catch {} s.jp = e.pointerId; j.classList.add('on'); mv(e); }; j.onpointerdown = e => dn(e, j);
            z.onpointerdown = e => { if (s.jp == null) { const b = j.getBoundingClientRect(), r = b.width / 2; j.style.transform = `translate(${Math.max(r + 4, e.clientX) - b.left - r}px,${Math.min(innerHeight - r - 4, e.clientY) - b.top - r}px)`; } dn(e, z); }; /* 左下角随便哪里按下去，摇杆就跑到手指下面（不用低头找） */ j.onpointermove = z.onpointermove = e => { if (s.jp === e.pointerId) mv(e); }; }
          const L = $('#hidLook'); if (L) { L.onpointerdown = e => { e.preventDefault(); try { L.setPointerCapture(e.pointerId); } catch {} s.lp = e.pointerId; s.lx = e.clientX; s.ly = e.clientY; }; L.onpointermove = e => { if (s.lp !== e.pointerId) return; s.yaw = hidWrap(s.yaw - (e.clientX - s.lx) * 0.0085); s.pit = clamp(s.pit + (e.clientY - s.ly) * 0.005, 0.02, 1.15); s.lx = e.clientX; s.ly = e.clientY; s.lookAt = performance.now(); }; }
          const tap = (q, f) => { const b = $(q); if (b) b.onpointerdown = e => { e.preventDefault(); f(e); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 130); }; }; tap('#hidMain', hidMain); tap('#hidS1', hidS1); tap('#hidS2', hidS2); tap('#hidJump', () => { s.jq = 1; });
          if (done && fx.once('hidDone:' + g.seed)) { if (g.rank[0] === V.you) { sfx.big(); fx.confetti(); } else sfx.win(); }
        },
      };
    },
  };
  function hidRoles(ids, n) { // 每一局谁抓：真人轮流（一个人玩 = 先躲、第二局抓），剩下的给电脑
    const N = ids.length, per = N <= 4 ? 1 : N <= 7 ? 2 : 3, H = shuffle(ids.filter(id => !isBot(id))), B = shuffle(ids.filter(isBot)), R = Array.from({ length: n }, () => []), used = {}; H.forEach((id, i) => { for (let q = 0; q < n; q++) { const r = (i + 1 + q) % n; if (R[r].length < per) { R[r].push(id); used[id] = 1; break; } } });
    for (const r of R) while (r.length < per) { const L = B.concat(H).filter(id => !r.includes(id)).sort((a, b) => (used[a] || 0) - (used[b] || 0)); const id = L[0]; used[id] = (used[id] || 0) + 1; r.push(id); } return R;
  }
